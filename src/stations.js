// The stations on the cord. Every one is a finished interaction; all words and
// photos come from content.js (window.CONTENT) so they can be swapped later.
(function () {
  const C = window.CONTENT;
  const NAME = C.name;
  const BUILD = {};
  // Templates contain fixed markup. Keep names, messages and captions as plain text.
  const escapeText = (value) =>
    String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');

  const LIST = [
    { id: 'wish', en: 'WISH', zh: 'Make a Wish' },
    { id: 'angel', en: 'ANGEL', zh: 'Photo Booth' },
    { id: 'card', en: 'CARD', zh: 'Photocards' },
    { id: 'dream', en: 'DREAM', zh: 'Lucky Capsules' },
    { id: 'film', en: 'FILM', zh: 'Memory Roll' },
    { id: 'echo', en: 'ECHO', zh: 'Guestbook' },
    { id: 'love', en: 'LOVE', zh: 'A Letter' },
  ];

  let ov,
    panel,
    body,
    fxCanvas,
    current = null,
    cleanup = null,
    opts = {};
  function ensureShell() {
    if (ov) return;
    ov = document.createElement('div');
    ov.className = 'ov';
    ov.innerHTML = `<div class="ov-bg"></div><div class="ov-panel"><header class="ov-header"><button class="ov-close">← Back to the cottage</button><div class="ov-kicker"></div></header><canvas class="fx" aria-hidden="true"></canvas><div class="ov-body"></div></div>`;
    document.body.appendChild(ov);
    panel = ov.querySelector('.ov-panel');
    body = ov.querySelector('.ov-body');
    fxCanvas = ov.querySelector('.fx');
    ov.querySelector('.ov-close').onclick = () => close();
    ov.querySelector('.ov-bg').onclick = () => close();
  }
  function open(id, o = {}) {
    ensureShell();
    opts = o;
    const st = LIST.find((s) => s.id === id);
    if (!st) return;
    current = st;
    ov.querySelector('.ov-kicker').textContent = `${st.en} · ${st.zh}`;
    if (cleanup) {
      cleanup();
      cleanup = null;
    }
    body.innerHTML = '';
    ov.dataset.station = id;
    ov.classList.add('open');
    cleanup = BUILD[id](body, st) || null;
    body.scrollTop = 0;
  }
  function close(done) {
    if (!ov) return;
    ov.classList.remove('open');
    if (cleanup) {
      cleanup();
      cleanup = null;
    }
    const st = current;
    current = null;
    if (done && opts.onDone) opts.onDone(st.id);
    if (opts.onClose) opts.onClose(st && st.id, !!done);
  }
  const btn = (label, cb, ghost) => {
    const b = document.createElement('button');
    b.className = 'btn' + (ghost ? ' ghost' : '');
    b.textContent = label;
    b.onclick = cb;
    return b;
  };
  const nextBtn = (label = 'Next stop →') => btn(label, () => close(true));
  const $ = (el, s) => el.querySelector(s);

  // ---------------- sparkle burst ----------------
  function burst(x, y, n = 70) {
    const c = fxCanvas,
      dpr = Math.min(2, devicePixelRatio || 1);
    c.width = Math.round(panel.clientWidth * dpr);
    c.height = Math.round(panel.clientHeight * dpr);
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    const cols = ['#5b3a29', '#a6dccf', '#ffffff', '#d8b9a0', '#5fb3a4'],
      P = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2,
        v = 2 + Math.random() * 6;
      P.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 2,
        s: 2 + Math.random() * 5,
        l: 1,
        star: Math.random() > 0.5,
        c: cols[i % 5],
      });
    }
    let raf;
    const step = () => {
      g.clearRect(0, 0, c.width, c.height);
      let alive = 0;
      for (const p of P) {
        if (p.l <= 0) continue;
        alive++;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
        p.vx *= 0.985;
        p.l -= 0.012;
        g.globalAlpha = Math.max(0, p.l);
        g.fillStyle = p.c;
        if (p.star) {
          g.beginPath();
          for (let k = 0; k < 8; k++) {
            const rr = k % 2 ? p.s * 0.35 : p.s,
              a = (k * Math.PI) / 4;
            g.lineTo(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr);
          }
          g.fill();
        } else {
          g.fillRect(p.x, p.y, p.s * 0.7, p.s);
        }
      }
      if (alive) raf = requestAnimationFrame(step);
      else g.clearRect(0, 0, c.width, c.height);
    };
    step();
    return () => {
      cancelAnimationFrame(raf);
      g.clearRect(0, 0, c.width, c.height);
    };
  }
  const centerOf = (el) => {
    const a = el.getBoundingClientRect(),
      p = fxCanvas.getBoundingClientRect();
    return [a.left - p.left + a.width / 2, a.top - p.top + a.height / 2];
  };

  // =================================================================
  // angel · polaroid booth with stickers → hangs in the window frame
  // =================================================================
  const STICKERS = [
    {
      n: 'Halo',
      svg: `<svg viewBox="0 0 100 100"><defs><linearGradient id="hg" x1="0" x2="1"><stop offset="0" stop-color="#f6dfa4"/><stop offset=".5" stop-color="#fff6d8"/><stop offset="1" stop-color="#d9b36a"/></linearGradient></defs><ellipse cx="50" cy="50" rx="40" ry="13" fill="none" stroke="url(#hg)" stroke-width="9"/><ellipse cx="50" cy="50" rx="40" ry="13" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/></svg>`,
    },
    {
      n: 'Wings',
      svg: `<svg viewBox="0 0 100 100"><g fill="#fff" stroke="#b9a99a" stroke-width="1.6"><path d="M48 52 C 36 30, 18 22, 4 24 C 9 30, 2 33, 8 38 C 2 42, 10 46, 12 49 C 8 54, 16 57, 20 59 C 20 65, 30 66, 34 66 C 40 66, 46 60, 48 52 Z"/><path d="M52 52 C 64 30, 82 22, 96 24 C 91 30, 98 33, 92 38 C 98 42, 90 46, 88 49 C 92 54, 84 57, 80 59 C 80 65, 70 66, 66 66 C 60 66, 54 60, 52 52 Z"/></g><g fill="none" stroke="#d8cbbd" stroke-width="1.2"><path d="M44 54 C 32 44, 20 38, 10 36"/><path d="M42 58 C 32 52, 24 50, 16 50"/><path d="M56 54 C 68 44, 80 38, 90 36"/><path d="M58 58 C 68 52, 76 50, 84 50"/></g></svg>`,
    },
    {
      n: 'Bow',
      svg: `<svg viewBox="0 0 100 100"><defs><pattern id="pd" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#a6dccf"/><circle cx="5" cy="5" r="1.8" fill="#5b3a29"/></pattern></defs><g stroke="#5b3a29" stroke-width="2.4" fill="url(#pd)"><path d="M50 50 C 30 26, 10 30, 12 50 C 14 70, 32 70, 50 50 Z"/><path d="M50 50 C 70 26, 90 30, 88 50 C 86 70, 68 70, 50 50 Z"/><path d="M46 54 L 34 88 L 44 84 L 50 92 L 52 56 Z"/><path d="M54 54 L 66 88 L 56 84 L 50 92 L 48 56 Z"/></g><circle cx="50" cy="50" r="8" fill="#5b3a29"/></svg>`,
    },
    {
      n: 'Heart',
      svg: `<svg viewBox="0 0 100 100"><path d="M50 86 C 14 62, 6 38, 20 24 C 32 12, 46 18, 50 30 C 54 18, 68 12, 80 24 C 94 38, 86 62, 50 86 Z" fill="#5b3a29"/><path d="M30 30 C 26 34, 26 40, 28 44" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".55"/></svg>`,
    },
    {
      n: 'Star',
      svg: `<svg viewBox="0 0 100 100"><path d="M50 6 L 62 36 L 94 38 L 69 58 L 78 90 L 50 72 L 22 90 L 31 58 L 6 38 L 38 36 Z" fill="#fff6dc" stroke="#5b3a29" stroke-width="4" stroke-linejoin="round"/></svg>`,
    },
    {
      n: 'Crown',
      svg: `<svg viewBox="0 0 100 100"><path d="M12 74 L 8 30 L 32 50 L 50 18 L 68 50 L 92 30 L 88 74 Z" fill="#f2d593" stroke="#a8823f" stroke-width="3" stroke-linejoin="round"/><rect x="12" y="74" width="76" height="10" rx="3" fill="#e5c27a" stroke="#a8823f" stroke-width="3"/><circle cx="50" cy="56" r="6" fill="#8fd4c5"/><circle cx="28" cy="62" r="4.5" fill="#8fd4c5"/><circle cx="72" cy="62" r="4.5" fill="#8fd4c5"/></svg>`,
    },
    {
      n: 'Cake',
      svg: `<svg viewBox="0 0 100 100"><path d="M14 46 L 86 34 L 86 82 L 14 86 Z" fill="#eef8f3" stroke="#5b3a29" stroke-width="3"/><path d="M14 46 L 86 34 L 86 46 C 80 54, 76 44, 70 52 C 64 60, 60 46, 52 54 C 44 62, 40 50, 32 58 C 26 64, 20 52, 14 58 Z" fill="#5b3a29"/><circle cx="62" cy="30" r="7" fill="#3b2418"/><path d="M66 24 C 70 16, 76 18, 74 22" stroke="#4f9a6a" stroke-width="3" fill="none"/></svg>`,
    },
    {
      n: 'Sparkles',
      svg: `<svg viewBox="0 0 100 100"><g fill="#fff8e6" stroke="#d9b36a" stroke-width="2"><path d="M30 10 C 33 28, 36 31, 52 34 C 36 37, 33 40, 30 58 C 27 40, 24 37, 8 34 C 24 31, 27 28, 30 10 Z"/><path d="M72 44 C 74 56, 76 58, 88 60 C 76 62, 74 64, 72 76 C 70 64, 68 62, 56 60 C 68 58, 70 56, 72 44 Z"/></g><circle cx="78" cy="22" r="5" fill="#a6dccf"/></svg>`,
    },
  ];
  const svgImage = (svg) => {
    const im = new Image();
    im.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
    return im;
  };

  // ---- instant-film looks
  const FILMS = {
    p600: { name: 'Polaroid 600' },
    mint: { name: 'Mint Film' },
    bw: { name: 'Cream B&W' },
  };
  // gradeInto(src, dst, key): soft lens + per-pixel film grade + vignette + grain + leak.
  // The viewfinder runs this every frame on a small canvas and the shutter runs it
  // at full size, so what you see in the finder is what comes out of the camera.
  const SOFT = document.createElement('canvas');
  function gradeInto(src, dst, key) {
    const S = src.width;
    if (dst.width !== S) {
      dst.width = dst.height = S;
    }
    const g = dst.getContext('2d', { willReadFrequently: true });
    if (SOFT.width !== S / 2) {
      SOFT.width = SOFT.height = S / 2;
    }
    SOFT.getContext('2d').drawImage(src, 0, 0, S / 2, S / 2);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.drawImage(src, 0, 0);
    g.globalAlpha = 0.45;
    g.imageSmoothingQuality = 'high';
    g.drawImage(SOFT, 0, 0, S, S);
    g.globalAlpha = 1;
    const im = g.getImageData(0, 0, S, S),
      d = im.data,
      mint = key === 'mint',
      bw = key === 'bw';
    for (let i = 0, px = 0, py = 0; i < d.length; i += 4) {
      let r = d[i] / 255,
        gg = d[i + 1] / 255,
        b = d[i + 2] / 255;
      let lum = 0.299 * r + 0.587 * gg + 0.114 * b;
      if (bw) {
        let l = 0.06 + lum * 0.9;
        l = (l - 0.5) * 1.06 + 0.5;
        r = l * 1.03 + 0.012;
        gg = l;
        b = l * 0.93;
      } else {
        r = 0.06 + r * 0.89;
        gg = (mint ? 0.075 : 0.05) + gg * 0.9;
        b = (mint ? 0.075 : 0.07) + b * 0.86;
        lum = 0.299 * r + 0.587 * gg + 0.114 * b;
        const sh = (1 - lum) * (1 - lum),
          hi = lum * lum;
        if (mint) {
          r += -sh * 0.045 + hi * 0.02;
          gg += sh * 0.03 + hi * 0.035;
          b += sh * 0.035 + hi * 0.005;
        } else {
          r += hi * 0.085 - sh * 0.025;
          gg += hi * 0.04 + sh * 0.02;
          b += -hi * 0.07 + sh * 0.045;
        }
        const sat = mint ? 0.78 : 0.86;
        lum = 0.299 * r + 0.587 * gg + 0.114 * b;
        r = lum + (r - lum) * sat;
        gg = lum + (gg - lum) * sat;
        b = lum + (b - lum) * sat;
      }
      const dx = px / S - 0.5,
        dy = py / S - 0.5,
        dist = Math.sqrt(dx * dx + dy * dy) / 0.707;
      const v = 1 - 0.32 * Math.pow(Math.min(1, Math.max(0, (dist - 0.55) / 0.45)), 1.6),
        n = (Math.random() - 0.5) * 0.07;
      d[i] = (r * v + n) * 255;
      d[i + 1] = (gg * v + n) * 255;
      d[i + 2] = (b * v + n) * 255;
      if (++px === S) {
        px = 0;
        py++;
      }
    }
    g.putImageData(im, 0, 0);
    if (!bw) {
      // light leak in the top-left corner
      g.globalCompositeOperation = 'screen';
      const lk = g.createRadialGradient(0, 0, 0, 0, 0, S * 0.55);
      lk.addColorStop(0, mint ? 'rgba(160,255,225,.45)' : 'rgba(255,150,105,.62)');
      lk.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = lk;
      g.fillRect(0, 0, S, S);
      g.globalCompositeOperation = 'source-over';
    }
    return dst;
  }
  // little synth sounds for the countdown + shutter
  let actx;
  function beep(f = 880, dur = 0.08, vol = 0.12, type = 'sine') {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(),
        gn = actx.createGain();
      o.type = type;
      o.frequency.value = f;
      gn.gain.setValueAtTime(vol, actx.currentTime);
      gn.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(gn).connect(actx.destination);
      o.start();
      o.stop(actx.currentTime + dur);
    } catch (e) {
      /* no audio */
    }
  }
  function shutterSound() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const n = actx.createBufferSource(),
        buf = actx.createBuffer(1, actx.sampleRate * 0.12, actx.sampleRate),
        ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (actx.sampleRate * 0.02));
      n.buffer = buf;
      const gn = actx.createGain();
      gn.gain.value = 0.35;
      n.connect(gn).connect(actx.destination);
      n.start();
      setTimeout(() => beep(140, 0.6, 0.05, 'sawtooth'), 160); // the motor pushing the print out
    } catch (e) {
      /* no audio */
    }
  }

  BUILD.angel = (el) => {
    let film = 'p600',
      uploadImg = null,
      uploadUrl = '',
      stopBurst;
    let closed = false;
    const timers = [];
    const MAX_UPLOAD_BYTES = 30 * 1024 * 1024;
    let uploadToken = 0;
    el.innerHTML = `
      <p class="st-line">${escapeText(C.angel.title)}</p>
      <div class="booth3">
        <div class="upload-side">
          <div class="camera3 upload-only">
            <span class="brand">${escapeText(NAME)}</span>
            <i class="flashwin"></i>
            <div class="vf" id="vf">
              <div class="upload-art" aria-hidden="true">📷</div>
              <strong>Upload a photo</strong>
              <span id="upload-status">Choose a portrait from this device</span>
            </div>
            <span class="lensdot">upload only · JPG / PNG / WEBP · max 30 MB</span>
          </div>
          <div class="chips" id="chips">${Object.entries(FILMS)
            .map(([k, f]) => `<button type="button" data-k="${k}" class="${k === film ? 'on' : ''}">${f.name}</button>`)
            .join('')}</div>
          <div class="acts" id="acts"><button class="btn" id="pick" type="button">📁 Upload a photo</button></div>
          <input class="hidden-file" type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.avif,image/jpeg,image/png,image/webp,image/gif,image/avif" id="file">
        </div>
        <div class="out3">
          <div class="slot"></div>
          <div class="pola3" id="pola"><div class="shot" id="shot"></div><div class="cap">${escapeText(C.angel.caption)}</div></div>
          <div class="empty-hint" id="print-hint">Your portrait will appear here.<br>Upload a photo from this device to begin.</div>
          <div class="tray3" id="tray">${STICKERS.map((s, i) => `<button type="button" data-i="${i}" title="${s.n}">${s.svg}</button>`).join('')}</div>
          <div class="acts2" id="acts2"></div>
        </div>
      </div>
      <div class="wall-manager" id="wall-manager" hidden>
        <div class="wall-manager-head"><b>Saved on the photo wall</b><small id="wall-count"></small></div>
        <div class="wall-strip" id="wall-strip"></div>
        <small class="wall-manager-note">Delete removes a photo from this browser only.</small>
        <small class="wall-status" id="wall-status" role="status" aria-live="polite"></small>
      </div>
      <small class="st-sub" id="tip">Upload a photo from this device, then choose a film look above.</small>`;
    const pola = $(el, '#pola'),
      shot = $(el, '#shot'),
      tray = $(el, '#tray'),
      acts2 = $(el, '#acts2'),
      tip = $(el, '#tip'),
      hint = $(el, '#print-hint'),
      file = $(el, '#file'),
      status = $(el, '#upload-status'),
      vf = $(el, '#vf'),
      wallManager = $(el, '#wall-manager'),
      wallStrip = $(el, '#wall-strip'),
      wallCount = $(el, '#wall-count'),
      wallStatus = $(el, '#wall-status');
    function renderWall(message = '') {
      const photos = typeof opts.getSavedPhotos === 'function' ? opts.getSavedPhotos() : [];
      wallManager.hidden = photos.length === 0;
      wallStrip.textContent = '';
      wallCount.textContent = photos.length ? `${photos.length} / 6` : '';
      wallStatus.textContent = message;
      photos.forEach((src, index) => {
        const item = document.createElement('div');
        item.className = 'wall-item';
        const img = document.createElement('img');
        img.src = src;
        img.alt = `Saved photo ${index + 1} of ${photos.length}`;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'photo-delete';
        remove.textContent = 'Delete';
        remove.title = `Delete saved photo ${index + 1}`;
        remove.setAttribute('aria-label', `Delete saved photo ${index + 1} from the photo wall`);
        remove.onclick = () => {
          const before = photos.length;
          if (typeof opts.onDeletePhoto === 'function') opts.onDeletePhoto(index);
          const left = typeof opts.getSavedPhotos === 'function' ? opts.getSavedPhotos().length : 0;
          if (left < before) {
            tip.textContent = left ? 'Photo deleted. The photo wall has been updated.' : 'Last photo deleted. Your photo wall is clear.';
            renderWall(left ? 'Photo deleted.' : 'All saved photos deleted.');
          } else {
            wallStatus.textContent = 'That photo could not be deleted. Please try again.';
          }
        };
        item.append(img, remove);
        wallStrip.appendChild(item);
      });
    }
    renderWall();
    const flash = document.createElement('div');
    flash.className = 'flash';
    document.body.appendChild(flash);
    const setFilm = (k) => {
      film = k;
      $(el, '#chips')
        .querySelectorAll('button')
        .forEach((b) => b.classList.toggle('on', b.dataset.k === k));
      if (uploadImg) pola.dataset.film = k;
    };
    $(el, '#chips')
      .querySelectorAll('button')
      .forEach((b) => (b.onclick = () => {
        setFilm(b.dataset.k);
      }));
    setFilm(film);
    $(el, '#pick').onclick = () => file.click();
    function clearTimers() {
      timers.forEach(clearTimeout);
      timers.length = 0;
    }
    function reset(message) {
      uploadToken++;
      clearTimers();
      if (uploadUrl) URL.revokeObjectURL(uploadUrl);
      uploadImg = null;
      uploadUrl = '';
      shot.textContent = '';
      delete pola.dataset.film;
      pola.classList.remove('out', 'dev');
      tray.classList.remove('on');
      acts2.textContent = '';
      hint.style.display = '';
      vf.classList.remove('upload-error');
      status.textContent = 'Choose a portrait from this device';
      tip.textContent = message;
    }
    file.onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      e.target.value = '';
      const fail = (message) => {
        status.textContent = message;
        tip.textContent = message;
        vf.classList.add('upload-error');
      };
      const supported = /^image\/(jpeg|png|webp|gif|avif)$/i.test(f.type) || /\.(jpe?g|png|webp|gif|avif)$/i.test(f.name);
      if (!supported) {
        fail('Unsupported file. Choose a JPG, PNG, WebP, GIF or AVIF photo.');
        return;
      }
      if (f.size > MAX_UPLOAD_BYTES) {
        fail(`This photo is ${(f.size / 1024 / 1024).toFixed(1)} MB. Please choose one under 30 MB.`);
        return;
      }
      const token = ++uploadToken;
      vf.classList.remove('upload-error');
      clearTimers();
      if (uploadUrl) URL.revokeObjectURL(uploadUrl);
      uploadUrl = URL.createObjectURL(f);
      shot.textContent = '';
      const im = new Image();
      uploadImg = im;
      im.className = 'upload-preview';
      im.alt = 'Uploaded portrait preview';
      im.decoding = 'async';
      im.onerror = () => {
        if (closed || token !== uploadToken) return;
        uploadImg = null;
        shot.textContent = '';
        pola.classList.remove('out', 'dev');
        hint.style.display = '';
        tray.classList.remove('on');
        acts2.textContent = '';
        fail('Could not display this photo. Please use a JPG, PNG, WebP, GIF or AVIF under 30 MB.');
      };
      im.onload = () => {
        if (closed || token !== uploadToken) return;
        status.textContent = 'Photo ready — choose a film look below';
        tip.textContent = 'Drag a sticker onto the photo to move it, tap it to resize, or double-tap to remove it.';
        flash.classList.remove('go');
        void flash.offsetWidth;
        flash.classList.add('go');
        tray.classList.add('on');
        acts2.innerHTML = '';
        acts2.appendChild(btn('Hang on photo wall', hang));
        acts2.appendChild(btn('Download polaroid', save, true));
        const discard = btn('Discard photo', () => reset('Photo discarded. Upload another when you are ready.'), true);
        discard.classList.add('photo-discard');
        acts2.appendChild(discard);
        acts2.appendChild(btn('Upload another', () => reset('Choose another photo from this device.'), true));
      };
      status.textContent = 'Uploading photo…';
      tip.textContent = 'Showing your photo as fast as this browser can decode it…';
      im.src = uploadUrl;
      shot.appendChild(im);
      hint.style.display = 'none';
      acts2.textContent = '';
      tray.classList.remove('on');
      pola.dataset.film = film;
      pola.classList.remove('out', 'dev');
      void pola.offsetWidth;
      timers.push(setTimeout(() => pola.classList.add('out', 'dev'), 20));
    };
    const sizes = [64, 88, 48];
    function addSticker(i, x, y) {
      const s = document.createElement('div');
      s.className = 'stk';
      s.innerHTML = STICKERS[i].svg;
      s.dataset.i = i;
      s.dataset.sz = 0;
      s.dataset.rot = ((Math.random() - 0.5) * 24).toFixed(1);
      s.style.width = s.style.height = sizes[0] + 'px';
      s.style.left = x - 32 + 'px';
      s.style.top = y - 32 + 'px';
      s.style.transform = `rotate(${s.dataset.rot}deg)`;
      shot.appendChild(s);
      bindMove(s);
    }
    function bindMove(s) {
      let d = null;
      s.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        d = { x: e.clientX, y: e.clientY, l: s.offsetLeft, t: s.offsetTop, m: 0 };
        s.setPointerCapture(e.pointerId);
      });
      s.addEventListener('pointermove', (e) => {
        if (!d) return;
        const dx = e.clientX - d.x,
          dy = e.clientY - d.y;
        d.m = Math.max(d.m, Math.abs(dx) + Math.abs(dy));
        s.style.left = d.l + dx + 'px';
        s.style.top = d.t + dy + 'px';
      });
      s.addEventListener('pointerup', () => {
        if (d && d.m < 4) {
          const z = (+s.dataset.sz + 1) % sizes.length,
            old = s.offsetWidth,
            nw = sizes[z];
          s.dataset.sz = z;
          s.style.width = s.style.height = nw + 'px';
          s.style.left = s.offsetLeft - (nw - old) / 2 + 'px';
          s.style.top = s.offsetTop - (nw - old) / 2 + 'px';
        }
        d = null;
      });
      s.addEventListener('dblclick', () => s.remove());
    }
    tray.querySelectorAll('button').forEach((b) =>
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const i = +b.dataset.i,
          ghost = document.createElement('div');
        ghost.className = 'stk';
        ghost.innerHTML = STICKERS[i].svg;
        Object.assign(ghost.style, {
          position: 'fixed',
          zIndex: 70,
          pointerEvents: 'none',
          width: '64px',
          height: '64px',
          left: e.clientX - 32 + 'px',
          top: e.clientY - 32 + 'px',
        });
        document.body.appendChild(ghost);
        const mv = (ev) => {
          ghost.style.left = ev.clientX - 32 + 'px';
          ghost.style.top = ev.clientY - 32 + 'px';
        };
        const up = (ev) => {
          removeEventListener('pointermove', mv);
          removeEventListener('pointerup', up);
          ghost.remove();
          const r = shot.getBoundingClientRect();
          if (ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom)
            addSticker(i, ev.clientX - r.left, ev.clientY - r.top);
        };
        addEventListener('pointermove', mv);
        addEventListener('pointerup', up);
      }),
    );
    async function compose() {
      if (!uploadImg || !uploadImg.naturalWidth) {
        tip.textContent = 'Your photo is still loading. Please try again in a moment.';
        return null;
      }
      const W = 600,
        H = 730,
        c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d'),
        P = 536,
        k = P / shot.clientWidth;
      g.fillStyle = '#fdfcf8';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 1800; i++) {
        g.fillStyle = `rgba(120,100,80,${Math.random() * 0.05})`;
        g.fillRect(Math.random() * W, Math.random() * H, 2, 2);
      }
      const sw = uploadImg.naturalWidth,
        sh = uploadImg.naturalHeight,
        side = Math.min(sw, sh),
        sx = (sw - side) / 2,
        sy = (sh - side) / 2;
      g.save();
      g.filter =
        film === 'bw'
          ? 'grayscale(1) sepia(0.12) contrast(0.97) brightness(1.04)'
          : film === 'mint'
            ? 'sepia(0.14) hue-rotate(72deg) saturate(0.8) contrast(0.94) brightness(1.04)'
            : 'sepia(0.12) saturate(0.9) contrast(0.95) brightness(1.03)';
      g.drawImage(uploadImg, sx, sy, side, side, 32, 32, P, P);
      g.restore();
      for (const s of shot.querySelectorAll('.stk')) {
        const im = svgImage(STICKERS[s.dataset.i].svg);
        if (!im.complete)
          await new Promise((resolve) => {
            im.onload = im.onerror = resolve;
          });
        if (!im.naturalWidth) continue;
        const w = s.offsetWidth * k,
          rot = ((+s.dataset.rot || 0) * Math.PI) / 180;
        g.save();
        g.beginPath();
        g.rect(32, 32, P, P);
        g.clip();
        g.translate(32 + (s.offsetLeft + s.offsetWidth / 2) * k, 32 + (s.offsetTop + s.offsetHeight / 2) * k);
        g.rotate(rot);
        g.drawImage(im, -w / 2, -w / 2, w, w);
        g.restore();
      }
      g.font = '54px "Princess Sofia", cursive';
      g.fillStyle = '#5b3a29';
      g.textAlign = 'center';
      g.fillText(C.angel.caption, W / 2, H - 58);
      return c;
    }
    let hanging = false;
    async function hang() {
      if (hanging) return;
      hanging = true;
      tip.textContent = 'Hanging your portrait…';
      try {
        const c = await compose();
        if (!c || closed) return;
        if (opts.onPhoto) opts.onPhoto(c);
        renderWall();
        tip.textContent = 'All hung! This portrait is now on your browser’s photo wall.';
        acts2.innerHTML = '';
        acts2.appendChild(btn('See it on the photo wall →', () => close(true)));
        acts2.appendChild(btn('Upload another', () => reset('Choose another photo from this device.'), true));
        const [x, y] = centerOf(pola);
        stopBurst = burst(x, y, 70);
      } catch (error) {
        console.warn('Could not hang portrait', error);
        tip.textContent = 'Could not hang this photo. Please try Upload another once.';
      } finally {
        hanging = false;
      }
    }
    async function save() {
      const image = await compose();
      if (!image) return;
      image.toBlob((blob) => {
        if (!blob || closed) return;
        const link = document.createElement('a');
        link.download = NAME + '-polaroid.png';
        link.href = URL.createObjectURL(blob);
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      }, 'image/png');
    }
    return () => {
      closed = true;
      clearTimers();
      if (uploadUrl) URL.revokeObjectURL(uploadUrl);
      flash.remove();
      if (stopBurst) stopBurst();
    };
  };

  // =================================================================
  // card · benefit photocards in polka sleeves
  // =================================================================
  BUILD.card = (el) => {
    const CARDS = C.cards;
    let idx = 0,
      stopBurst,
      sleeveTimer;
    el.innerHTML = `
      <p class="st-line">Cottage Perks · Open A Photocard</p>
      <div class="pc-zone" id="zone"></div>
      <small class="st-sub" id="cs">Tap the sleeve to unwrap it</small>
      <div class="pc-shelf" id="shelf">${CARDS.map(() => '<i class="empty"></i>').join('')}</div>
      <div class="st-actions" id="ca"></div>`;
    const zone = $(el, '#zone'),
      cs = $(el, '#cs'),
      ca = $(el, '#ca'),
      shelf = $(el, '#shelf');
    const coarse = matchMedia('(pointer: coarse)').matches;
    function deal() {
      const c = CARDS[idx],
        bg = Photos.css(c.photo, 200, 292);
      zone.innerHTML = `
        <div class="pc" id="pc" role="button" tabindex="-1" aria-label="Flip the photocard" aria-pressed="false"><div class="pc-tilt"><div class="pc-inner">
          <div class="pc-face pc-front"><div class="ph"></div><span class="no">No.${escapeText(c.no)}</span><div class="holo"></div></div>
          <div class="pc-face pc-back"><div class="script">${escapeText(C.cafe).replace("TeeteePor's ", "TeeteePor's<br>")}</div><p>${escapeText(c.text)}</p></div>
        </div></div></div>
        <button class="sleeve" id="sl" aria-label="Open sleeve ${idx + 1}"><span class="tear"></span><span class="lbl"><span class="big-script">${escapeText(NAME)}</span><span class="sleeve-no">Christmas benefit · No.${escapeText(c.no)}</span></span></button>`;
      const pc = $(zone, '#pc'),
        sl = $(zone, '#sl'),
        inner = $(pc, '.pc-inner');
      $(pc, '.pc-front .ph').style.background = bg;
      sl.onclick = () => {
        sl.disabled = true;
        sl.classList.add('opened');
        pc.tabIndex = 0;
        sleeveTimer = setTimeout(() => pc.classList.add('out'), 120);
        cs.textContent = coarse ? 'Tap to flip · drag the card to see it shimmer' : 'Tap to flip · move your mouse to see it shimmer';
      };
      let flipped = false,
        drag = null,
        ignoreClick = false;
      pc.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          ignoreClick = false;
          pc.click();
        }
      };
      pc.onclick = () => {
        if (ignoreClick || !pc.classList.contains('out')) return;
        flipped = !flipped;
        inner.style.transform = flipped ? 'rotateY(180deg)' : '';
        pc.setAttribute('aria-pressed', String(flipped));
        if (flipped && !ca.children.length) {
          const last = idx === CARDS.length - 1;
          ca.appendChild(
            btn(last ? 'Tuck it in — collection complete' : 'Keep it · open another', () => {
              const slot = shelf.children[idx];
              slot.className = '';
              slot.style.background = bg;
              ca.innerHTML = '';
              idx++;
              if (idx < CARDS.length) {
                deal();
                cs.textContent = 'Tap the sleeve to unwrap it';
              } else {
                zone.classList.add('collected');
                zone.innerHTML = '<div class="big-script">complete!</div>';
                cs.textContent = `All ${CARDS.length} photocards tucked safely away.`;
                ca.appendChild(nextBtn());
                const [x, y] = centerOf(zone);
                stopBurst = burst(x, y, 80);
              }
            }),
          );
        }
      };
      const tilt = $(pc, '.pc-tilt');
      function shine(e, rect) {
        const unit = (coord, start, length) => Math.max(-1, Math.min(1, ((coord - start) / length - 0.5) * 2.8));
        const x = unit(e.clientX, rect.left, rect.width),
          y = unit(e.clientY, rect.top, rect.height);
        tilt.style.transform = `rotateY(${x * 15}deg) rotateX(${-y * 12}deg)`;
        pc.style.setProperty('--hx', 50 + x * 48 + '%');
        pc.style.setProperty('--hy', 50 + y * 48 + '%');
      }
      pc.onpointerdown = (e) => {
        if (!pc.classList.contains('out') || drag || e.button !== 0) return;
        ignoreClick = false;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, rect: pc.getBoundingClientRect() };
        pc.setPointerCapture(e.pointerId);
        pc.classList.add('tracking');
        shine(e, drag.rect);
      };
      pc.onpointermove = (e) => {
        if (drag && drag.id === e.pointerId) {
          if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) ignoreClick = true;
          shine(e, drag.rect);
        } else if (!drag && e.pointerType === 'mouse' && pc.classList.contains('out')) {
          pc.classList.add('tracking');
          shine(e, pc.getBoundingClientRect());
        }
      };
      function settle() {
        pc.classList.remove('tracking');
        tilt.style.transform = '';
      }
      function end(e) {
        if (drag && e.pointerId === drag.id) {
          drag = null;
          settle();
        }
      }
      pc.onpointerup = end;
      pc.onpointercancel = end;
      pc.onlostpointercapture = end;
      pc.onpointerleave = () => {
        if (!drag) settle();
      };
    }
    if (CARDS.length) deal();
    else {
      cs.textContent = 'The card rack is empty for now. Head to the next stop.';
      ca.appendChild(nextBtn());
    }
    return () => {
      clearTimeout(sleeveTimer);
      if (stopBurst) stopBurst();
    };
  };

  // =================================================================
  // dream · turn the gacha, open the capsule, scratch the wish coupon
  // =================================================================
  const GACHA = `<svg viewBox="0 0 240 300">
    <circle cx="120" cy="92" r="86" fill="rgba(255,244,214,.72)" stroke="#781524" stroke-width="4"/>
    <g class="dome-caps">${[
      [70, 120],
      [100, 136],
      [134, 130],
      [166, 118],
      [86, 92],
      [122, 100],
      [156, 86],
      [104, 64],
      [140, 58],
      [72, 62],
    ]
      .map(
        ([x, y], i) =>
          `<g><circle cx="${x}" cy="${y}" r="17" fill="${['#a82034', '#1f6650', '#edc45e', '#fff5d9', '#6b2130'][i % 5]}"/><path d="M${x - 17} ${y} a17 17 0 0 0 34 0 Z" fill="#fff8e7" opacity=".72"/><circle cx="${x - 6}" cy="${y - 7}" r="4" fill="#fff" opacity=".65"/></g>`,
      )
      .join('')}</g>
    <ellipse cx="96" cy="44" rx="34" ry="14" fill="#fff" opacity=".45" transform="rotate(-25 96 44)"/>
    <rect x="34" y="170" width="172" height="124" rx="18" fill="#8f2032"/><rect x="50" y="184" width="140" height="58" rx="10" fill="#fff5d9"/>
    <text x="120" y="222" text-anchor="middle" font-family="Afterglow, cursive" font-size="28" fill="#781524">LuckyDream</text>
    <rect x="94" y="252" width="52" height="34" rx="8" fill="#143f34"/><rect x="96" y="254" width="48" height="10" rx="4" fill="#edc45e"/>
    <g class="knob"><circle cx="180" cy="266" r="20" fill="#edc45e" stroke="#fff5d9" stroke-width="4"/><rect x="164" y="262" width="32" height="8" rx="4" fill="#fff5d9"/></g>
    <rect x="30" y="164" width="180" height="12" rx="6" fill="#154838"/></svg>`;
  BUILD.dream = (el) => {
    const CP = C.coupons;
    let ci = 0,
      rot = 0,
      busy = false,
      stopBurst;
    const timers = [];
    el.innerHTML = `
      <p class="st-line">Give The Capsule Machine A Turn For A Little Luck</p>
      <div class="gacha-stage" id="stage">
        <div class="gacha" id="gacha">${GACHA}</div>
        <div class="capsule" id="cap"><div class="top"></div><div class="bot"></div></div>
        <div class="coupon" id="cp"></div>
      </div>
      <small class="st-sub" id="ds">Tap the knob at the lower right to turn it</small>
      <div class="wallet" id="wallet">${CP.map(() => '<i class="empty">·</i>').join('')}</div>
      <div class="st-actions" id="da"></div>`;
    const gacha = $(el, '#gacha'),
      knob = $(gacha, '.knob'),
      cap = $(el, '#cap'),
      cp = $(el, '#cp'),
      ds = $(el, '#ds'),
      da = $(el, '#da'),
      wallet = $(el, '#wallet');
    if (!CP.length) {
      ds.textContent = 'The capsule machine is restocking today. Head to the next stop.';
      da.appendChild(nextBtn());
    }
    function turn() {
      if (busy || ci >= CP.length) return;
      busy = true;
      rot += 360;
      knob.style.transform = `rotate(${rot}deg)`;
      gacha.classList.remove('shake');
      void gacha.offsetWidth;
      gacha.classList.add('shake');
      ds.textContent = 'Click, clack…';
      timers.push(
        setTimeout(() => {
          cap.className = 'capsule drop';
          ds.textContent = 'A capsule dropped! Tap to open it';
        }, 1100),
      );
    }
    gacha.addEventListener('click', turn);
    cap.onclick = () => {
      if (!cap.classList.contains('drop') || cap.classList.contains('open')) return;
      cap.classList.add('open');
      gacha.classList.add('dim');
      const c = CP[ci];
      cp.innerHTML = `<div><div class="k">LUCKY DREAM · No.0${ci + 1}</div><div class="t">for ${escapeText(NAME)}</div><div class="n">Scratch the coating<br>to claim your luck<br>Valid for: a lifetime</div></div>
        <div class="scr"><div class="prize" aria-hidden="true"><em>${escapeText(c.icon)}</em><b>${escapeText(c.title)}</b><span>${escapeText(c.desc)}</span></div><canvas role="button" tabindex="0" aria-label="Scratch the coating, or press Enter to reveal"></canvas></div>`;
      setupScratch($(cp, 'canvas'));
      timers.push(
        setTimeout(() => {
          cp.classList.add('show');
          ds.textContent = 'Use your finger or mouse to scratch the coating';
        }, 350),
      );
    };
    function setupScratch(cv) {
      const width = cv.clientWidth,
        height = cv.clientHeight,
        dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(height * dpr);
      const g = cv.getContext('2d');
      g.scale(cv.width / width, cv.height / height);
      const gr = g.createLinearGradient(0, 0, width, height);
      gr.addColorStop(0, '#d9eeea');
      gr.addColorStop(0.35, '#f7fdfb');
      gr.addColorStop(0.55, '#c6e6df');
      gr.addColorStop(1, '#e9f6f3');
      g.fillStyle = gr;
      g.fillRect(0, 0, width, height);
      g.fillStyle = 'rgba(91,58,41,.8)';
      for (let y = 8, row = 0; y < height; y += 16, row++) {
        for (let x = 8 + (row % 2) * 8; x < width; x += 16) {
          g.beginPath();
          g.arc(x, y, 1.6, 0, 7);
          g.fill();
        }
      }
      g.fillStyle = '#5b3a29';
      g.font = '500 14px ' + getComputedStyle(cv).getPropertyValue('--cn');
      g.textAlign = 'center';
      g.fillText('Scratch here', width / 2, height / 2 + 4);
      const radius = 16,
        prize = $(cp, '.prize');
      g.globalCompositeOperation = 'destination-out';
      g.lineCap = 'round';
      g.lineWidth = 2 * radius;
      // Track a small grid of evenly spaced sample points without reading GPU pixels on touchmove.
      const samples = [];
      for (let y = 0; y < 12; y++)
        for (let x = 0; x < 16; x++)
          samples.push({ x: ((x + 0.5) * width) / 16, y: ((y + 0.5) * height) / 12, cleared: false });
      let cleared = 0,
        pointer = null,
        last = null,
        done = false;
      function reveal() {
        if (done) return;
        done = true;
        prize.style.visibility = 'visible';
        prize.removeAttribute('aria-hidden');
        cv.style.opacity = '0';
        cv.tabIndex = -1;
        revealed();
      }
      function stroke(e) {
        const r = cv.getBoundingClientRect(),
          x = ((e.clientX - r.left) * width) / r.width,
          y = ((e.clientY - r.top) * height) / r.height;
        const from = last || { x, y },
          dx = x - from.x,
          dy = y - from.y,
          length2 = dx * dx + dy * dy;
        g.beginPath();
        g.moveTo(from.x, from.y);
        g.lineTo(x, y);
        g.stroke();
        g.beginPath();
        g.arc(x, y, radius, 0, Math.PI * 2);
        g.fill();
        last = { x, y };
        for (const point of samples) {
          if (point.cleared) continue;
          const distance =
            length2 && Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / length2));
          const nearX = point.x - from.x - distance * dx,
            nearY = point.y - from.y - distance * dy;
          if (nearX * nearX + nearY * nearY <= radius * radius) {
            point.cleared = true;
            cleared++;
          }
        }
        if (cleared >= samples.length / 2) reveal();
      }
      cv.onpointerdown = (e) => {
        if (done || pointer !== null || e.button !== 0) return;
        pointer = e.pointerId;
        last = null;
        cv.setPointerCapture(pointer);
        stroke(e);
        prize.style.visibility = 'visible';
      };
      cv.onpointermove = (e) => {
        if (!done && e.pointerId === pointer) stroke(e);
      };
      cv.onpointerup =
        cv.onpointercancel =
        cv.onlostpointercapture =
          (e) => {
            if (e.pointerId === pointer) pointer = null;
          };
      cv.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          reveal();
        }
      };
    }
    function revealed() {
      ds.textContent = `You got: ${CP[ci].title}!`;
      da.innerHTML = '';
      da.appendChild(
        btn('Tuck in coupon wallet', () => {
          const w = wallet.children[ci];
          w.className = '';
          w.textContent = CP[ci].icon + ' ' + CP[ci].title;
          cp.classList.remove('show');
          cap.className = 'capsule';
          gacha.classList.remove('dim');
          da.innerHTML = '';
          ci++;
          busy = false;
          if (ci < CP.length) ds.textContent = `${CP.length - ci} more capsule${CP.length - ci > 1 ? 's' : ''} — give it another turn`;
          else {
            ds.textContent = 'Take all that luck with you. Your coupons are ready whenever you are!';
            da.appendChild(nextBtn());
            const [x, y] = centerOf(wallet);
            stopBurst = burst(x, y, 70);
          }
        }),
      );
    }
    return () => {
      timers.forEach(clearTimeout);
      if (stopBurst) stopBurst();
    };
  };

  // =================================================================
  // film · pull the roll out of the canister, one memory per frame
  // =================================================================
  const CANISTER = `<svg viewBox="0 0 92 150"><defs>
      <linearGradient id="filmIvory" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8e3"/><stop offset="1" stop-color="#e6d6a6"/></linearGradient>
      <linearGradient id="filmPine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34765f"/><stop offset="1" stop-color="#235b48"/></linearGradient>
      <linearGradient id="filmRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b43c4c"/><stop offset="1" stop-color="#9f2b3e"/></linearGradient>
    </defs>
    <rect x="30" y="2" width="32" height="14" rx="3" fill="url(#filmIvory)"/><rect x="7" y="13" width="78" height="124" rx="14" fill="url(#filmIvory)"/>
    <rect x="11" y="18" width="70" height="114" rx="10" fill="url(#filmPine)"/>
    <rect x="8" y="40" width="76" height="70" fill="url(#filmRed)"/><text x="46" y="68" text-anchor="middle" font-family="Rany, sans-serif" font-size="13" fill="#fff5d9">${escapeText(NAME.toUpperCase())}</text><text x="46" y="94" text-anchor="middle" font-family="Georgia" font-size="13" fill="#f3dfb0">200 · 36</text>
    <rect x="7" y="132" width="78" height="13" rx="5" fill="url(#filmIvory)"/><rect x="80" y="58" width="12" height="40" rx="3" fill="#1d5042"/></svg>`;
  BUILD.film = (el) => {
    const F = C.film.frames,
      FW = 220,
      LEADER = 70;
    el.innerHTML = `
      <p class="st-line">This Roll Holds Little Pieces Of Our Everyday</p>
      <div class="film-stage" id="fs">
        <div class="canister">${CANISTER}</div>
        <div class="strip-win" id="win"><div class="strip" id="strip">
          <div class="leader"></div>
          ${F.map((_, i) => `<div class="fr ph" data-index="${i}" title="Click to enlarge memory ${i + 1}"></div>`).join('')}
          <div class="fr empty">${escapeText(C.film.last)}</div>
        </div></div>
        <div class="pull-hint" id="ph">Press and pull the film to the right →</div>
      </div>
      <div class="film-cap" id="cap" hidden><time></time><p></p></div>
      <div class="film-dots" id="dots">${F.map(() => '<i></i>').join('')}<i></i></div>
      <div class="st-actions" id="fa"></div>
      <div class="film-lightbox" id="film-lightbox" hidden role="dialog" aria-modal="true" aria-labelledby="film-lb-title">
        <div class="film-lb-shell">
          <div class="film-lb-top"><span id="film-lb-title">Memory 01 / 05</span><button type="button" class="film-lb-close" id="film-lb-close" aria-label="Close enlarged photo">×</button></div>
          <div class="film-lb-stage">
            <button type="button" class="film-lb-nav prev" id="film-lb-prev" aria-label="Previous memory">‹</button>
            <div class="film-lb-paper"><img id="film-lb-img" alt="" /></div>
            <button type="button" class="film-lb-nav next" id="film-lb-next" aria-label="Next memory">›</button>
          </div>
          <p class="film-lb-note" id="film-lb-note">Press ← or → to browse · Esc or click outside to close</p>
        </div>
      </div>`;
    const win = $(el, '#win'),
      strip = $(el, '#strip'),
      cap = $(el, '#cap'),
      dots = $(el, '#dots'),
      fa = $(el, '#fa'),
      ph = $(el, '#ph'),
      lightbox = $(el, '#film-lightbox'),
      lbImg = $(el, '#film-lb-img'),
      lbTitle = $(el, '#film-lb-title'),
      lbNote = $(el, '#film-lb-note'),
      lbClose = $(el, '#film-lb-close'),
      lbPrev = $(el, '#film-lb-prev'),
      lbNext = $(el, '#film-lb-next');
    strip.querySelectorAll('.fr.ph').forEach((frame, i) => {
      frame.style.background = Photos.css(F[i].photo, 300, 208);
    });
    const total = LEADER + FW * (F.length + 1);
    let L = 40,
      shown = -1,
      done = false;
    const place = (anim) => {
      strip.style.transition = anim ? 'left .45s cubic-bezier(.2,.9,.2,1)' : 'none';
      strip.style.left = L - total + 'px';
    };
    place(false);
    function update() {
      const k = Math.min(F.length + 1, Math.floor((L - LEADER + 24) / FW)); // frames fully out
      if (k >= 1 && k - 1 !== shown) {
        shown = k - 1;
        const frame = F[shown];
        cap.querySelector('time').textContent = frame?.date || '';
        cap.querySelector('p').textContent = frame?.text || '';
        cap.hidden = !frame?.date && !frame?.text;
        [...dots.children].forEach((d, i) => d.classList.toggle('on', i <= shown));
      }
      if (!done && shown >= F.length) {
        done = true;
        fa.appendChild(nextBtn());
        ph.style.display = 'none';
      }
    }
    let drag = null,
      lightboxIndex = 0,
      lastFocus = null,
      hideTimer = 0;
    function showLightbox(index) {
      lightboxIndex = (index + F.length) % F.length;
      const frame = F[lightboxIndex],
        pad = (n) => String(n).padStart(2, '0');
      clearTimeout(hideTimer);
      lbImg.src = C.photos?.[frame.photo]?.src || '';
      lbImg.alt = `Memory roll photo ${lightboxIndex + 1} of ${F.length}`;
      lbTitle.textContent = `Memory ${pad(lightboxIndex + 1)} / ${pad(F.length)}`;
      lbNote.textContent = frame.text || (frame.date ? `${frame.date} · Press ← or → to browse · Esc to close` : 'Press ← or → to browse · Esc or click outside to close');
      if (lightbox.hidden) {
        lastFocus = document.activeElement;
        lightbox.hidden = false;
        requestAnimationFrame(() => lightbox.classList.add('show'));
      }
      document.body.classList.add('film-lightbox-open');
      lbClose.focus({ preventScroll: true });
    }
    function hideLightbox() {
      if (lightbox.hidden) return;
      lightbox.classList.remove('show');
      document.body.classList.remove('film-lightbox-open');
      hideTimer = setTimeout(() => {
        lightbox.hidden = true;
        lbImg.removeAttribute('src');
      }, 220);
      lastFocus?.focus?.({ preventScroll: true });
    }
    lbClose.onclick = (e) => {
      e.stopPropagation();
      hideLightbox();
    };
    lbPrev.onclick = (e) => {
      e.stopPropagation();
      showLightbox(lightboxIndex - 1);
    };
    lbNext.onclick = (e) => {
      e.stopPropagation();
      showLightbox(lightboxIndex + 1);
    };
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) hideLightbox();
    });
    lightbox.addEventListener('keydown', (e) => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        hideLightbox();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        showLightbox(lightboxIndex - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        showLightbox(lightboxIndex + 1);
      }
    });
    win.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const frame = e.target.closest('.fr.ph');
      drag = { x: e.clientX, L, id: e.pointerId, moved: false, frame: frame ? Number(frame.dataset.index) : -1 };
      win.setPointerCapture(e.pointerId);
      ph.style.opacity = 0;
    });
    win.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.abs(e.clientX - drag.x) > 6) {
        drag.moved = true;
        win.classList.add('dragging');
      }
      if (drag.moved) {
        L = Math.max(40, Math.min(total, drag.L + (e.clientX - drag.x)));
        place(false);
        update();
      }
    });
    const end = (e) => {
      if (!drag) return;
      const clicked = !drag.moved && e.type === 'pointerup' ? drag.frame : -1;
      drag = null;
      win.classList.remove('dragging');
      L = Math.max(40, Math.min(total, LEADER + Math.round((L - LEADER) / FW) * FW));
      place(true);
      update();
      if (clicked >= 0) showLightbox(clicked);
    };
    win.addEventListener('pointerup', end);
    win.addEventListener('pointercancel', end);
    fa.appendChild(
      btn(
        'Pull out one frame',
        () => {
          ph.style.opacity = 0;
          const currentFrame = Math.max(0, Math.round((L - LEADER) / FW));
          L = Math.min(total, LEADER + (currentFrame + 1) * FW);
          place(true);
          update();
        },
        true,
      ),
    );
    return () => {
      clearTimeout(hideTimer);
      document.body.classList.remove('film-lightbox-open');
    };
  };

  // =================================================================
  // echo · public guestbook
  // =================================================================
  const NOTE_COLORS = ['#fff3d1', '#ffe4a1', '#dcebd9'];
  const NOTE_STYLES = {
    rose: { label: 'Rose', color: '#f9d8ce' },
    butter: { label: 'Butter', color: '#ffe4a1' },
    mint: { label: 'Mint', color: '#dcebd9' },
    heart: { label: 'Heart', color: '#ffe4a1' },
  };
  BUILD.echo = (el) => {
    const guestStore = window.CafeGuestData,
      memory = [];
    const normalize = (note) => (typeof note === 'string' ? { title: '', text: note, style: 'rose' } : note || { title: '', text: '', style: 'rose' });
    const store = {
      getNotes() {
        try {
          return (guestStore?.getNotes?.() || memory).map(normalize);
        } catch (_) {
          return memory.map(normalize);
        }
      },
      addNote(note) {
        if (guestStore?.addNote) return guestStore.addNote(note);
        memory.push(normalize(note));
        return true;
      },
      updateNote(index, note) {
        if (guestStore?.updateNote) return guestStore.updateNote(index, note);
        if (memory[index]) memory[index] = normalize(note);
        return true;
      },
      removeNote(index) {
        if (guestStore?.removeNote) return guestStore.removeNote(index);
        memory.splice(index, 1);
        return true;
      },
    };
    let closed = false,
      audio = null,
      draftOpen = false,
      draftStyle = 'rose',
      activeEditor = null;
    el.innerHTML = `
      <p class="st-line">Little Notes Everyone Wrote For You</p>
      <div class="wall" id="wall"></div>
      <dialog class="note-full" id="full" aria-labelledby="note-author" aria-describedby="note-message">
        <div class="card"><b id="note-author"></b><p id="note-message"></p><div class="st-actions"></div></div>
      </dialog>
      <div class="note-style-bar" id="style-bar" role="group" aria-label="Note paper style">
        <span>Note style</span>
        ${Object.entries(NOTE_STYLES).map(([id, s]) => `<button type="button" data-style="${id}" style="--swatch:${s.color}" aria-pressed="false"><i></i>${s.label}</button>`).join('')}
      </div>
      <small class="st-sub" id="eh">Edit the title and message on the colored note. Click outside to save, or press × to delete it.</small>
      <div class="st-actions" id="ea"></div>`;
    const wall = $(el, '#wall'),
      full = $(el, '#full'),
      ea = $(el, '#ea'),
      hint = $(el, '#eh'),
      styleBar = $(el, '#style-bar');
    full.onclose = () => {
      audio?.pause();
      audio = null;
    };
    function updateStyleButtons(style) {
      styleBar.querySelectorAll('button').forEach((b) => {
        const on = b.dataset.style === style;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
    function addPreset(n, index) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'note note-preset' + (index === 1 ? ' heart' : '');
      b.style.setProperty('--paper-color', NOTE_COLORS[index % NOTE_COLORS.length]);
      b.style.setProperty('--paper-angle', (((index * 37) % 9) - 4) * 0.5 + 'deg');
      if (b.classList.contains('heart')) {
        b.innerHTML =
          '<svg class="heart-paper" viewBox="0 0 118 104" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M59 103 C 42 91 2 70 2 36 C 2 8 34 -9 59 17 C 84 -9 116 8 116 36 C 116 68 79 91 59 103 Z"/></svg>';
      }
      b.setAttribute('aria-haspopup', 'dialog');
      const author = document.createElement('b'),
        message = document.createElement('span');
      author.textContent = n.from;
      message.textContent = n.text;
      b.append(author, message);
      if (n.audio) {
        const mic = document.createElement('i');
        mic.className = 'mic';
        mic.textContent = '🎙';
        b.append(mic);
      }
      b.onclick = () => {
        activeEditor = null;
        updateStyleButtons(draftStyle);
        b.classList.add('read');
        $(full, '#note-author').textContent = n.from;
        $(full, '#note-message').textContent = n.text;
        const acts = $(full, '.st-actions');
        acts.textContent = '';
        if (n.audio)
          acts.appendChild(
            btn(
              '▶ Play voice note',
              () => {
                audio?.pause();
                audio = new Audio(n.audio);
                audio.play();
              },
              true,
            ),
          );
        acts.appendChild(btn('Fold it up', () => full.close()));
        b.focus({ preventScroll: true });
        full.showModal();
      };
      wall.appendChild(b);
    }
    C.guestbook.forEach(addPreset);
    function addEditable(note, index, draft = false) {
      const b = document.createElement('div'),
        pos = wall.querySelectorAll('.note').length;
      let currentStyle = NOTE_STYLES[note.style] ? note.style : draft ? draftStyle : 'rose',
        ignoreCommit = false;
      b.className = 'note note-editable';
      b.dataset.style = currentStyle;
      b.style.setProperty('--paper-angle', (((pos * 37) % 9) - 4) * 0.5 + 'deg');
      const title = document.createElement('b'),
        message = document.createElement('span'),
        remove = document.createElement('button');
      title.className = 'note-title';
      title.contentEditable = 'true';
      title.spellcheck = false;
      title.setAttribute('role', 'textbox');
      title.setAttribute('aria-label', 'Note title, maximum 32 characters');
      title.dataset.placeholder = 'Write a title…';
      title.textContent = note.title || '';
      message.className = 'note-text';
      message.contentEditable = 'true';
      message.spellcheck = false;
      message.setAttribute('role', 'textbox');
      message.setAttribute('aria-label', 'Note message, maximum 80 characters');
      message.dataset.placeholder = 'Write your note…';
      message.textContent = note.text || '';
      remove.type = 'button';
      remove.className = 'note-delete';
      remove.textContent = '×';
      remove.title = draft ? 'Clear draft' : 'Delete this note';
      remove.setAttribute('aria-label', draft ? 'Clear draft note' : 'Delete this note');
      remove.addEventListener('pointerdown', (e) => e.preventDefault());
      const heartMarkup =
        '<svg class="heart-paper" viewBox="0 0 118 104" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M59 103 C 42 91 2 70 2 36 C 2 8 34 -9 59 17 C 84 -9 116 8 116 36 C 116 68 79 91 59 103 Z"/></svg>';
      function setStyle(style) {
        currentStyle = NOTE_STYLES[style] ? style : 'rose';
        b.dataset.style = currentStyle;
        b.style.setProperty('--paper-color', NOTE_STYLES[currentStyle].color);
        const isHeart = currentStyle === 'heart';
        b.classList.toggle('heart', isHeart);
        let heart = b.querySelector('.heart-paper');
        if (isHeart && !heart) {
          b.insertAdjacentHTML('afterbegin', heartMarkup);
          heart = b.firstElementChild;
        } else if (!isHeart && heart) heart.remove();
        if (draft) draftStyle = currentStyle;
        updateStyleButtons(currentStyle);
      }
      const clean = (node) => node.innerText.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
      const data = () => ({ title: clean(title).slice(0, 32), text: clean(message).slice(0, 80), style: currentStyle });
      function limit(node, max) {
        let value = clean(node);
        if (value.length > max) {
          value = value.slice(0, max);
          node.textContent = value;
          const range = document.createRange();
          range.selectNodeContents(node);
          range.collapse(false);
          const selection = getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
        }
        hint.textContent = `Title ${clean(title).length}/32 · Message ${clean(message).length}/80 · Click outside to save`;
      }
      title.addEventListener('input', () => limit(title, 32));
      message.addEventListener('input', () => limit(message, 80));
      title.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          message.focus();
        }
      });
      message.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          message.blur();
        }
      });
      function commit() {
        if (closed || ignoreCommit || !b.isConnected) return;
        const value = data();
        if (index === null) {
          if (value.title || value.text) {
            draftStyle = currentStyle;
            store.addNote(value);
            draftOpen = false;
            renderCustoms();
            hint.textContent = 'Note saved on this device. Click its title or message to edit, or press × to delete it.';
          } else {
            draftStyle = currentStyle;
            hint.textContent = 'Write a title, message, or both. Choose a paper style above, then click outside to save.';
          }
        } else if (!value.title && !value.text) {
          store.removeNote(index);
          renderCustoms();
          hint.textContent = 'Empty note removed.';
        } else {
          store.updateNote(index, value);
          hint.textContent = 'Note updated on this device.';
        }
      }
      const editor = {
        getStyle: () => currentStyle,
        setStyle,
        focus: () => title.focus(),
        isDraft: draft,
      };
      b.__editor = editor;
      b.addEventListener('focusin', () => {
        activeEditor = editor;
        updateStyleButtons(currentStyle);
        hint.textContent = 'Editing note title and message · Click outside to save · × deletes it';
      });
      b.addEventListener('focusout', () => {
        if (ignoreCommit) return;
        setTimeout(() => {
          if (!closed && b.isConnected && !b.contains(document.activeElement)) commit();
        }, 0);
      });
      remove.onclick = (e) => {
        e.stopPropagation();
        ignoreCommit = true;
        if (index !== null) {
          store.removeNote(index);
          hint.textContent = 'Note deleted.';
        } else {
          draftOpen = false;
          draftStyle = currentStyle;
          hint.textContent = 'Draft cleared.';
        }
        renderCustoms();
      };
      b.append(title, message, remove);
      setStyle(currentStyle);
      return b;
    }
    function renderCustoms() {
      wall.querySelectorAll('.note-editable').forEach((n) => n.remove());
      activeEditor = null;
      const notes = store.getNotes();
      notes.forEach((note, index) => wall.appendChild(addEditable(note, index)));
      if (!notes.length || draftOpen) {
        const draft = addEditable({ title: '', text: '', style: draftStyle }, null, true);
        wall.appendChild(draft);
        activeEditor = draft.__editor;
        updateStyleButtons(draftStyle);
      } else updateStyleButtons(draftStyle);
    }
    styleBar.addEventListener('click', (e) => {
      const button = e.target.closest('button[data-style]');
      if (!button) return;
      const style = button.dataset.style;
      if (activeEditor) activeEditor.setStyle(style);
      else {
        draftStyle = style;
        updateStyleButtons(style);
      }
      if (activeEditor?.isDraft || !activeEditor) hint.textContent = 'Paper style selected. Write a title and message, then click outside to save.';
    });
    renderCustoms();
    ea.appendChild(
      btn(
        'Write a note too',
        () => {
          draftOpen = true;
          renderCustoms();
          const draft = wall.querySelector('.note-editable:last-child');
          draft?.__editor?.focus();
        },
        true,
      ),
    );
    ea.appendChild(nextBtn());
    return () => {
      closed = true;
      audio?.pause();
      if (full.open) full.close();
    };
  };

  // =================================================================
  // love · break the seal, open the envelope, read the letter → finale
  // =================================================================
  BUILD.love = (el) => {
    const Lt = C.letter;
    const timers = [];
    el.innerHTML = `
      <p class="st-line" id="ll">One Last Thing: A Letter Written Just For You</p>
      <div class="letter-stage">
        <div class="envelope" id="env"><div class="body"></div><div class="flap"></div><div class="to">To ${escapeText(NAME)}</div><div class="seal" id="seal" title="Break the wax seal"></div></div>
        <div class="paper" id="paper"><div class="to">${escapeText(Lt.to)}</div>${Lt.body.map((p) => `<p>${escapeText(p)}</p>`).join('')}<div class="sign"><span class="sign-name">${escapeText(Lt.from)}</span><span class="sign-date">${escapeText(Lt.date)}</span></div></div>
      </div>
      <small class="st-sub" id="ls">Tap the wax seal</small>
      <div class="st-actions" id="la"></div>`;
    const env = $(el, '#env'),
      seal = $(el, '#seal'),
      paper = $(el, '#paper'),
      ls = $(el, '#ls'),
      la = $(el, '#la');
    seal.onclick = () => {
      if (seal.classList.contains('broken')) return;
      seal.classList.add('broken');
      ls.textContent = '';
      timers.push(setTimeout(() => env.classList.add('open'), 400));
      timers.push(
        setTimeout(() => {
          env.classList.add('gone');
          env.style.position = 'absolute';
          paper.style.display = 'block';
          void paper.offsetWidth;
          paper.classList.add('show');
          $(el, '#ll').textContent = '';
        }, 1400),
      );
      const ps = [...paper.querySelectorAll('p')];
      ps.forEach((p, i) => timers.push(setTimeout(() => p.classList.add('on'), 2300 + i * 1500)));
      timers.push(
        setTimeout(
          () => {
            $(paper, '.sign').classList.add('on');
            la.appendChild(btn('Light up the whole cottage', () => close(true)));
          },
          2300 + ps.length * 1500,
        ),
      );
    };
    return () => timers.forEach(clearTimeout);
  };

  function cakeSVG() {
    const candles = [118, 150, 182]
      .map(
        (x, i) => `
      <g class="candle">
        <rect x="${x - 4}" y="66" width="8" height="42" rx="3" fill="url(#cdl)"/>
        <line x1="${x}" y1="66" x2="${x}" y2="60" stroke="#6b7c7a" stroke-width="1.4"/>
        <g class="flame" data-i="${i}">
          <ellipse cx="${x}" cy="48" rx="13" ry="16" fill="url(#halo)"/>
          <path d="M${x} 34 C ${x + 7} 44, ${x + 6} 58, ${x} 60 C ${x - 6} 58, ${x - 7} 44, ${x} 34 Z" fill="url(#fl)"/>
        </g>
      </g>`,
      )
      .join('');
    const pearls = (n) => Array.from({ length: n }, (_, i) => i);
    return `<svg viewBox="0 0 300 300" aria-label="Birthday cake">
      <defs>
        <linearGradient id="tier" x1="0" x2="1"><stop offset="0" stop-color="#e3f1ee"/><stop offset=".35" stop-color="#ffffff"/><stop offset="1" stop-color="#d8ebe7"/></linearGradient>
        <linearGradient id="cdl" x1="0" x2="1"><stop offset="0" stop-color="#bff3f6"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#9fe3ea"/></linearGradient>
        <radialGradient id="fl" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#fff3b8"/><stop offset="1" stop-color="#ffb36b" stop-opacity=".2"/></radialGradient>
        <radialGradient id="halo"><stop offset="0" stop-color="#fff6cc" stop-opacity=".9"/><stop offset="1" stop-color="#fff6cc" stop-opacity="0"/></radialGradient>
        <pattern id="lacep" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="2.4" fill="none" stroke="#bcd7d2" stroke-width="1"/><circle cx="0" cy="0" r="1.2" fill="#cfe3df"/><circle cx="16" cy="16" r="1.2" fill="#cfe3df"/></pattern>
      </defs>
      <ellipse cx="150" cy="268" rx="128" ry="16" fill="rgba(110,160,150,.18)"/>
      <ellipse cx="150" cy="258" rx="124" ry="15" fill="#f4fbfa" stroke="#ffffff" stroke-width="2"/>
      <rect x="52" y="172" width="196" height="84" rx="8" fill="url(#tier)"/>
      <rect x="52" y="200" width="196" height="34" fill="url(#lacep)" opacity=".9"/>
      <ellipse cx="150" cy="172" rx="98" ry="15" fill="#fbfffe"/>
      <path d="M52 174 q8 18 16 0 q8 22 16 0 q8 14 16 0 q8 24 16 0 q8 16 16 0 q8 20 16 0 q8 14 16 0 q8 22 16 0 q8 16 16 0 q8 20 16 0 q8 14 16 0 q8 18 16 0 q2 6 4 0 Z" fill="#a9eef3" opacity=".9"/>
      ${pearls(14)
        .map((i) => `<circle cx="${60 + i * 13.5}" cy="254" r="4.2" fill="#ffffff" stroke="#cfe6e2"/>`)
        .join('')}
      <rect x="88" y="108" width="124" height="66" rx="7" fill="url(#tier)"/>
      <ellipse cx="150" cy="108" rx="62" ry="11" fill="#fbfffe"/>
      <path d="M88 110 q7 14 14 0 q7 18 14 0 q7 12 14 0 q7 18 14 0 q7 12 14 0 q7 16 14 0 q7 12 14 0 q7 18 14 0 q5 10 12 0 Z" fill="#a9eef3" opacity=".9"/>
      ${pearls(9)
        .map((i) => `<circle cx="${95 + i * 13.8}" cy="172" r="3.4" fill="#ffffff" stroke="#cfe6e2"/>`)
        .join('')}
      <text x="150" y="152" text-anchor="middle" font-family="Princess Sofia, cursive" font-size="20" fill="#7fd9e1">${escapeText(NAME.slice(0, 10))}</text>
      ${candles}
    </svg>`;
  }

  BUILD.wish = (el) => {
    el.innerHTML = `
      <p class="st-line" id="wl">${escapeText(C.wish.line)}</p>
      <div class="cake-wrap" id="cake">${cakeSVG()}</div>
      <div class="mic-meter" id="mm"><i></i></div>
      <small class="st-sub" id="ws">Take your time — then tap below</small>
      <div class="st-actions" id="wa"><button class="btn" id="wb">I made a wish</button></div>`;
    const flames = [...el.querySelectorAll('.flame')];
    const svg = el.querySelector('svg');
    let phase = 0,
      blow = 0,
      holding = false,
      raf,
      mic,
      stopBurst;
    let previous = performance.now();
    const strength = new Array(flames.length).fill(1);
    const wl = el.querySelector('#wl'),
      ws = el.querySelector('#ws'),
      wa = el.querySelector('#wa');
    el.querySelector('#wb').onclick = () => {
      phase = 1;
      wl.textContent = 'Now blow out the candles';
      wa.innerHTML = '<button type="button" class="btn" id="mic">Blow with microphone</button>';
      mic = window.bindCandleMicrophone(el.querySelector('#mic'), ws, el.querySelector('#mm'));
    };
    const cake = el.querySelector('#cake');
    cake.addEventListener('pointerdown', (e) => {
      if (phase !== 1) return;
      holding = true;
      if (cake.setPointerCapture) cake.setPointerCapture(e.pointerId);
    });
    const up = () => {
      holding = false;
    };
    window.addEventListener('pointerup', up);
    cake.addEventListener('pointercancel', up);
    cake.addEventListener('lostpointercapture', up);
    const whenHidden = () => {
      if (document.hidden) up();
    };
    document.addEventListener('visibilitychange', whenHidden);
    function puff(x) {
      for (let k = 0; k < 4; k++) {
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('cx', x + (Math.random() - 0.5) * 6);
        c.setAttribute('cy', 56 - k * 4);
        c.setAttribute('r', 4 + Math.random() * 3);
        c.setAttribute('class', 'smoke');
        c.style.setProperty('--dx', (Math.random() - 0.5) * 30 + 'px');
        c.style.animationDelay = k * 0.12 + 's';
        svg.appendChild(c);
        setTimeout(() => c.remove(), 2200);
      }
    }
    function loop(now) {
      const step = Math.min(3, Math.max(0, (now - previous) / (1000 / 60)));
      previous = now;
      if (phase === 1) {
        const lvl = mic ? mic.level() : 0;
        const push = (holding ? 0.022 : 0) + (lvl > 0.09 ? lvl * 0.18 : 0);
        blow = push > 0 ? Math.min(1.4, blow + push * step) : Math.max(0, blow - 0.01 * step);
        flames.forEach((f, i) => {
          if (strength[i] <= 0) return;
          const target = 1 - blow * (0.8 + i * 0.12) + (push > 0 ? (Math.random() - 0.5) * 0.25 : 0);
          strength[i] += (target - strength[i]) * 0.25;
          f.style.setProperty('--f', Math.max(0.15, strength[i]).toFixed(2));
          if (strength[i] < 0.12) {
            strength[i] = 0;
            f.classList.add('out');
            puff([118, 150, 182][i]);
          }
        });
        if (strength.every((v) => v <= 0)) finish();
      }
      if (phase < 2) raf = requestAnimationFrame(loop);
    }
    function finish() {
      phase = 2;
      if (mic) {
        mic.dispose();
        mic = null;
      }
      el.querySelector('#mm').style.display = 'none';
      wl.innerHTML = '<span class="glow-title big-glow">wish granted</span>';
      ws.textContent = C.wish.after;
      wa.innerHTML = '';
      wa.appendChild(nextBtn());
      const [x, y] = centerOf(cake);
      stopBurst = burst(x, y - 60, 90);
    }
    loop(previous);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointerup', up);
      document.removeEventListener('visibilitychange', whenHidden);
      if (mic) mic.dispose();
      if (stopBurst) stopBurst();
    };
  };

  window.Stations = { LIST, open, close, NAME };
})();
