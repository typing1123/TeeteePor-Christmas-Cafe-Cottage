// Measure the microphone locally. No recorded audio or playback connection is created.
window.bindCandleMicrophone = function (button, hint, meter) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const meterBar = meter.firstElementChild;
  const fallback = 'You can also press and hold the cake to blow.';
  let ownsContext = false;
  const bytes = new Uint8Array(1024);
  let context,
    stream,
    analyser,
    source,
    pending = false,
    revision = 0,
    floor = 0.008;
  let disposed = false,
    hasDucked = false,
    pageLeft = false;
  let previousAudioType = null,
    cancelRecovery = null;
  button.type = 'button';
  button.classList.remove('ghost');
  button.textContent = 'Blow with microphone';
  hint.textContent = 'Tap the button and blow toward your device, or press and hold the cake.';
  hint.setAttribute('aria-live', 'polite');
  button.setAttribute('aria-pressed', 'false');

  function stopTracks(media) {
    if (!media || typeof media.getTracks !== 'function') return;
    media.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
  }

  function prepareAudioSession(force) {
    // WebKit can reject microphone input while its audio route is playback-only.
    // Keep the default automatic routing unless WebKit reports a conflicting state.
    try {
      const session = navigator.audioSession;
      if (!session || typeof session.type !== 'string' || session.type === 'play-and-record') return;
      const previous = session.type;
      if (previous === 'auto' && !force) return;
      session.type = 'play-and-record';
      previousAudioType = previous;
    } catch (_) {
      /* Some hosts manage the audio route themselves. */
    }
  }

  function release() {
    revision++;
    pending = false;
    if (cancelRecovery) {
      cancelRecovery();
      cancelRecovery = null;
    }
    stopTracks(stream);
    if (source) {
      try {
        source.disconnect();
      } catch (_) {
        /* WebKit may have detached the input already. */
      }
    }
    if (context) {
      context.removeEventListener && context.removeEventListener('statechange', showState);
      if (ownsContext && context.state !== 'closed') {
        try {
          Promise.resolve(context.close()).catch(() => {});
        } catch (_) {
          /* already closed */
        }
      }
    }
    if (previousAudioType !== null) {
      try {
        const session = navigator.audioSession;
        if (session && session.type === 'play-and-record') session.type = previousAudioType;
      } catch (_) {
        /* The host may already have reclaimed the session. */
      }
      previousAudioType = null;
    }
    if (hasDucked && window.cafeSound) window.cafeSound.duck('mic', false);
    hasDucked = ownsContext = false;
    context = stream = analyser = source = null;
    meter.style.display = 'none';
    meterBar.style.width = '0';
    button.disabled = false;
    button.setAttribute('aria-pressed', 'false');
    button.textContent = 'Blow with microphone';
  }

  function errorDetails(error) {
    return error && typeof error === 'object'
      ? [error.name, error.message, error.errMsg, error.code].join(' ')
      : String(error || '');
  }

  function isInvalidState(details) {
    return /invalid[\s_-]*state|not fully active|audio.?session category.*not compatible/i.test(details);
  }

  function captureError(error) {
    const details = errorDetails(error);
    if (isInvalidState(details)) {
      if (/audio.?session|play.and.record|audio capture/i.test(details)) {
        return 'Sound input is still not ready. Please close and reopen this page (M9).';
      }
        return 'The page is not quite ready. Tap the microphone again, or close and reopen it (M8).';
    }
    if (/securityerror|permissions.policy|not allowed in this (document|context)|insecure/i.test(details)) {
    return 'This page is not allowed to use the microphone (M1).';
    }
    if (/notallowed|permission|not.authori[sz]ed|denied|拒绝|未授权|权限/i.test(details)) {
      return 'Microphone access was not granted. Check your browser’s microphone permission, then try again (M2).';
    }
    if (/notreadable|trackstart|busy|占用/i.test(details)) return 'The microphone is busy. Please try again in a moment (M3).';
    if (/notfound|devicesnotfound/i.test(details)) return 'No microphone is available right now (M4).';
    if (/not.?support|不支持/i.test(details)) return 'This page does not support microphone access (M5).';
    if (/abort|interrupted|中断/i.test(details)) return 'The microphone request was interrupted. Please tap again (M6).';
    const name = error && error.name;
    const code = error && error.code;
    // Show only a short technical exception name or numeric code, never a host's raw message.
    let detail = '';
    if (typeof name === 'string' && /^[A-Za-z]{2,24}Error$/.test(name)) detail = ' · ' + name;
    else if (typeof code === 'number' && isFinite(code)) detail = ' · ' + code;
    return 'Microphone requested, but it could not start on this page (M7' + detail + ').';
  }

  function showState() {
    if (!context || !stream || disposed) return;
    const listening = context.state === 'running';
    button.setAttribute('aria-pressed', String(listening));
    button.textContent = listening ? 'Turn microphone off' : 'Tap to continue';
    hint.textContent = listening ? 'Blow toward your microphone, or press and hold the cake.' : 'Microphone allowed. Tap to continue, or press and hold the cake.';
    meter.style.display = listening ? 'block' : 'none';
  }

  function resumeAudio(isRetry) {
    const request = revision;
    showState();
    if (context.state === 'running') return;
    // WebKit may wait for a second tap after the permission sheet. Avoid waiting on that promise.
    function failed() {
      if (request !== revision) return;
      if (isRetry) {
        release();
        hint.textContent = 'Microphone allowed, but sound detection could not start (A2). ' + fallback;
      } else showState();
    }
    try {
      Promise.resolve(context.resume()).then(() => {
        if (request === revision) showState();
      }, failed);
    } catch (_) {
      failed();
    }
  }

  async function enable() {
    if (disposed || pending || pageLeft || document.hidden) return;
    if (stream) {
      if (context.state !== 'running') return resumeAudio(true);
      release();
      hint.textContent = 'Microphone is off. Turn it on again, or press and hold the cake to blow.';
      return;
    }
    const policy = document.permissionsPolicy || document.featurePolicy;
    if (policy && policy.allowsFeature && !policy.allowsFeature('microphone')) {
      hint.textContent = 'This page does not offer microphone access (M1). ' + fallback;
      return;
    }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      hint.textContent = 'No microphone input is available on this page (M0). ' + fallback;
      return;
    }
    const request = ++revision;
    pending = true;
    button.disabled = true;
    button.textContent = 'Asking for microphone…';
    hint.textContent = 'If your device asks for microphone access, please tap Allow.';
    let granted;
    try {
      // Request capture in the tap itself, before constructing or resuming any audio engine.
      prepareAudioSession(false);
      try {
        granted = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (firstError) {
        if (request !== revision) return;
        if (!isInvalidState(errorDetails(firstError)) || document.hidden) throw firstError;
        // A reopened WebView can briefly be visible before the native capture route is ready.
        // Retry only this state, once per tap, and only if the same page stays in front.
        prepareAudioSession(true);
        hint.textContent = 'Waiting for sound input to come back…';
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, 500);
          cancelRecovery = () => {
            clearTimeout(timer);
            resolve();
          };
        });
        if (request !== revision) return;
        cancelRecovery = null;
        if (document.hidden || pageLeft) throw firstError;
        granted = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
    } catch (error) {
      if (request === revision) {
        release();
        hint.textContent = captureError(error) + fallback;
      }
      return;
    }
    if (request !== revision) {
      stopTracks(granted);
      return;
    }
    stream = granted;
    pending = false;
    button.disabled = false;
    if (document.hidden) {
      release();
      hint.textContent = 'Microphone allowed. Return to the cake and tap again to blow.';
      return;
    }
    const track = stream && typeof stream.getAudioTracks === 'function' && stream.getAudioTracks()[0];
    if (!track || track.readyState === 'ended') {
      release();
      hint.textContent = 'The request returned, but there is no available sound input (A0). ' + fallback;
      return;
    }
    try {
      const sound = window.cafeSound;
      context = sound && sound.getRunningContext && sound.getRunningContext();
      if (!context) {
        context = new Audio();
        ownsContext = true;
      }
      analyser = context.createAnalyser();
      analyser.fftSize = bytes.length;
      source = context.createMediaStreamSource(stream);
      source.connect(analyser);
      floor = 0.008;
      if (sound) {
        sound.duck('mic', true);
        hasDucked = true;
      }
      track.onended = () => {
        if (request !== revision) return;
        release();
      hint.textContent = 'Microphone disconnected. Turn it on again, or press and hold the cake to blow.';
      };
      if (context.addEventListener) context.addEventListener('statechange', showState);
      resumeAudio(false);
    } catch (_) {
      release();
      hint.textContent = 'Microphone allowed, but sound detection could not start (A1). ' + fallback;
    }
  }

  function interrupt() {
    if (!pending && !stream) return;
    release();
    hint.textContent = 'Microphone paused. Tap to start again, or press and hold the cake to blow.';
  }
  // A system permission sheet can briefly hide the page before resolving the request.
  function whenHidden() {
    if (document.hidden && (stream || cancelRecovery)) interrupt();
  }
  function whenLeaving() {
    pageLeft = true;
    interrupt();
  }
  function whenReturning() {
    pageLeft = false;
  }
  button.addEventListener('click', enable);
  document.addEventListener('visibilitychange', whenHidden);
  window.addEventListener('pagehide', whenLeaving);
  window.addEventListener('pageshow', whenReturning);

  return {
    level() {
      if (!analyser || context.state !== 'running') return 0;
      analyser.getByteTimeDomainData(bytes);
      let energy = 0;
      for (const sample of bytes) energy += Math.pow((sample - 128) / 128, 2);
      const rms = Math.sqrt(energy / bytes.length);
      if (rms < 0.035) floor += (rms - floor) * 0.015;
      const breath = Math.max(0, rms - Math.max(0.012, floor * 1.65));
      const level = Math.min(1, breath * 4);
      meterBar.style.width = Math.round(Math.min(1, level * 2) * 100) + '%';
      return level;
    },
    dispose() {
      disposed = true;
      release();
      button.removeEventListener('click', enable);
      document.removeEventListener('visibilitychange', whenHidden);
      window.removeEventListener('pagehide', whenLeaving);
      window.removeEventListener('pageshow', whenReturning);
    },
  };
};
