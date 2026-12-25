// The soundtrack is served alongside the room. Capture and music share one
// audio context on devices that revoke the previous route after a mic prompt.
export function initMusic(config) {
  if (!config?.src) return { start() {}, duck() {} };
  const audio = document.createElement('audio');
  audio.id = 'cafe-bgm';
  audio.preload = 'none';
  audio.loop = config.loop !== false;
  document.body.append(audio);

  const controls = document.createElement('div');
  controls.id = 'cafe-sound';
  controls.innerHTML =
    '<button id="music-toggle" type="button" aria-label="Play music" aria-pressed="false">♫ Music</button><details><summary aria-label="Music credits">ⓘ</summary><div class="music-credit"></div></details>';
  document.body.append(controls);
  const button = controls.querySelector('button');
  const credit = controls.querySelector('.music-credit');
  const track = document.createElement('b');
  track.textContent = config.title || 'Background music';
  credit.append(track);
  function creditLink(label, href) {
    if (!label) return;
    credit.append(document.createElement('br'));
    if (!href || !/^https?:\/\//i.test(href)) {
      credit.append(label);
      return;
    }
    const link = document.createElement('a');
    link.textContent = label;
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    credit.append(link);
  }
  creditLink(config.artist || 'Source', config.source);
  // Duration is display metadata only; playback level lives in config.volume.
  if (config.duration) credit.append(' · ' + config.duration);
  creditLink(config.license, config.licenseUrl);
  const level = Number.isFinite(config.volume) ? Math.min(1, Math.max(0, config.volume)) : 0.58;
  const mutedPreview = new URLSearchParams(location.search).get('mute') === '1';
  const ducks = new Set();
  let context,
    gain,
    started = false,
    wanted = false,
    blocked = false,
    ended = false,
    attempt = 0;
  function graph() {
    if (!context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        try {
          context = new AudioContextClass();
          gain = context.createGain();
          context.createMediaElementSource(audio).connect(gain);
          gain.connect(context.destination);
          audio.volume = 1;
        } catch {
          gain = null;
        }
      }
    }
    if (context && context.state !== 'running') context.resume().catch(() => {});
  }
  function adjust() {
    const target =
      !wanted || document.hidden
        ? 0
        : ducks.size
          ? level * (ducks.size === 1 && ducks.has('mic') ? 0.55 : 0.14)
          : level;
    if (gain) gain.gain.setTargetAtTime(target, context.currentTime, 0.13);
    else audio.volume = target;
  }
  function display() {
    const active = wanted && !audio.paused;
    button.textContent = blocked ? '♫ Tap to retry' : ended ? '♫ Replay' : active ? '♫ Music on' : started ? '♫ Muted' : '♫ Music';
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', active ? 'Mute music' : ended ? 'Replay music' : 'Play music');
  }
  function play() {
    if (mutedPreview || !wanted || document.hidden) return;
    const id = ++attempt;
    if (!audio.hasAttribute('src')) audio.src = config.src;
    blocked = false;
    ended = false;
    graph();
    adjust();
    audio
      .play()
      .then(display)
      .catch((error) => {
        if (id !== attempt || error.name === 'AbortError') return;
        blocked = true;
        wanted = false;
        display();
      });
  }
  function start() {
    if (started || mutedPreview) return;
    started = wanted = true;
    play();
  }
  button.onclick = () => {
    if (mutedPreview) return;
    started = true;
    if (wanted) {
      wanted = false;
      attempt++;
      audio.pause();
      adjust();
      display();
    } else {
      if (ended) audio.currentTime = 0;
      wanted = true;
      play();
    }
  };
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('#ib')) start();
    },
    true,
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      attempt++;
      audio.pause();
      adjust();
    } else play();
  });
  document.addEventListener(
    'play',
    (e) => {
      if (e.target instanceof HTMLAudioElement && e.target !== audio) {
        ducks.add(e.target);
        adjust();
      }
    },
    true,
  );
  for (const event of ['pause', 'ended', 'error']) {
    document.addEventListener(
      event,
      (e) => {
        if (ducks.delete(e.target)) adjust();
      },
      true,
    );
  }
  audio.addEventListener('ended', () => {
    ended = true;
    wanted = false;
    adjust();
    display();
  });
  return {
    start,
    getRunningContext: () => (context?.state === 'running' ? context : null),
    duck(key, on) {
      if (on) ducks.add(key);
      else ducks.delete(key);
      if (wanted && key === 'mic') play();
      adjust();
    },
  };
}
