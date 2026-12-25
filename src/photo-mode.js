// First-person camera controls layered over the existing Three.js room.
(function () {
  const api = () => window.CafePhotoView;
  const button = document.createElement('button');
  button.id = 'cafe-photo';
  button.type = 'button';
  button.textContent = '📷 Camera';
  button.title = 'Preparing first-person camera…';
  button.setAttribute('aria-pressed', 'false');
  button.disabled = true;
  document.body.append(button);

  const hud = document.createElement('div');
  hud.id = 'photo-hud';
  hud.hidden = true;
  hud.innerHTML = `
    <div class="photo-frame" aria-hidden="true">
      <i class="photo-corner tl"></i><i class="photo-corner tr"></i>
      <i class="photo-corner bl"></i><i class="photo-corner br"></i>
    </div>
    <div class="photo-caption-top">First-Person Photo Mode · Drag to look around · Walk with WASD, arrows or the buttons below</div>
    <div class="photo-preview" id="photo-preview" hidden><span>Last shot</span><img id="photo-preview-img" alt="Last photo taken in the cottage" /></div>
    <div class="photo-status" id="photo-status" role="status" aria-live="polite">Top-right button takes the photo · Esc closes the camera</div>
    <div class="photo-controls">
      <div class="photo-dpad" role="group" aria-label="Walk controls">
        <button type="button" data-move="forward" aria-label="Walk forward">▲</button>
        <button type="button" data-move="left" aria-label="Step left">◀</button>
        <button type="button" data-move="back" aria-label="Walk backward">▼</button>
        <button type="button" data-move="right" aria-label="Step right">▶</button>
      </div>
      <div class="photo-actions">
        <button type="button" id="photo-download" disabled>⬇ Download PNG</button>
        <button type="button" id="photo-exit">Close Camera</button>
      </div>
    </div>`;
  document.body.append(hud);
  const preview = hud.querySelector('#photo-preview'),
    previewImg = hud.querySelector('#photo-preview-img'),
    status = hud.querySelector('#photo-status'),
    download = hud.querySelector('#photo-download'),
    exitButton = hud.querySelector('#photo-exit');
  let active = false,
    busy = false,
    lastUrl = '',
    drag = null;
  const heldKeys = new Set(),
    heldPad = new Set();
  const keyMoves = {
    KeyW: 'forward',
    ArrowUp: 'forward',
    KeyS: 'back',
    ArrowDown: 'back',
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
  };
  const waitReady = setInterval(() => {
    if (!api()?.ready?.()) return;
    clearInterval(waitReady);
    button.disabled = false;
    button.title = 'Open first-person photo mode';
  }, 200);
  function syncMovement() {
    const held = new Set([...heldKeys, ...heldPad]);
    api()?.input?.((held.has('forward') ? 1 : 0) - (held.has('back') ? 1 : 0), (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0));
  }
  function clearMovement() {
    heldKeys.clear();
    heldPad.clear();
    syncMovement();
    drag = null;
  }
  function enter() {
    if (active || !api()?.enter?.()) return;
    active = true;
    button.textContent = '📸 Capture';
    button.title = 'Take a photo';
    button.setAttribute('aria-pressed', 'true');
    hud.hidden = false;
    document.body.classList.add('photo-mode');
    status.textContent = lastUrl ? 'Camera ready · Top-right button takes another photo · Download PNG is available' : 'Top-right button takes the photo · Esc closes the camera';
  }
  function exit() {
    if (!active) return;
    active = false;
    busy = false;
    clearMovement();
    api()?.exit?.();
    button.textContent = '📷 Camera';
    button.title = 'Open first-person photo mode';
    button.setAttribute('aria-pressed', 'false');
    button.disabled = false;
    hud.hidden = true;
    document.body.classList.remove('photo-mode');
  }
  async function shoot() {
    if (!active || busy) return;
    busy = true;
    button.disabled = true;
    button.textContent = '📸 Taking photo…';
    hud.classList.remove('flash');
    void hud.offsetWidth;
    hud.classList.add('flash');
    try {
      const blob = await api().capture();
      if (!blob) throw new Error('No image data');
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      lastUrl = URL.createObjectURL(blob);
      previewImg.src = lastUrl;
      preview.hidden = false;
      download.disabled = false;
      status.textContent = 'Photo captured · Choose Download PNG to save it to this device';
    } catch (error) {
      console.warn('Photo capture failed', error);
      status.textContent = 'Could not take the photo. Please try again.';
    } finally {
      busy = false;
      if (active) {
        button.disabled = false;
        button.textContent = '📸 Capture';
      }
      setTimeout(() => hud.classList.remove('flash'), 420);
    }
  }
  button.addEventListener('click', () => {
    if (active) shoot();
    else enter();
  });
  exitButton.addEventListener('click', exit);
  download.addEventListener('click', () => {
    if (!lastUrl || download.disabled) return;
    const link = document.createElement('a');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    link.download = `TeeteePor-Christmas-Cottage-${stamp}.png`;
    link.href = lastUrl;
    document.body.append(link);
    link.click();
    link.remove();
    status.textContent = 'Download started · You can take another photo or close the camera';
  });
  window.addEventListener('keydown', (e) => {
    if (!active) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      exit();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      shoot();
      return;
    }
    const move = keyMoves[e.code];
    if (!move) return;
    e.preventDefault();
    heldKeys.add(move);
    syncMovement();
  });
  window.addEventListener('keyup', (e) => {
    if (!active) return;
    const move = keyMoves[e.code];
    if (!move) return;
    heldKeys.delete(move);
    syncMovement();
  });
  window.addEventListener('blur', clearMovement);
  hud.querySelectorAll('.photo-dpad button').forEach((pad) => {
    const move = pad.dataset.move;
    const stop = () => {
      heldPad.delete(move);
      syncMovement();
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pad.setPointerCapture(e.pointerId);
      heldPad.add(move);
      syncMovement();
    });
    pad.addEventListener('pointerup', stop);
    pad.addEventListener('pointercancel', stop);
    pad.addEventListener('lostpointercapture', stop);
  });
  const cvs = document.getElementById('gl');
  cvs.addEventListener('pointerdown', (e) => {
    if (!active || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    cvs.setPointerCapture(e.pointerId);
    cvs.classList.add('photo-dragging');
  });
  cvs.addEventListener('pointermove', (e) => {
    if (!active || !drag || e.pointerId !== drag.id) return;
    api()?.look?.(e.clientX - drag.x, e.clientY - drag.y);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  const stopDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    drag = null;
    cvs.classList.remove('photo-dragging');
  };
  cvs.addEventListener('pointerup', stopDrag);
  cvs.addEventListener('pointercancel', stopDrag);
  cvs.addEventListener('lostpointercapture', stopDrag);
  window.addEventListener('pagehide', () => {
    if (lastUrl) URL.revokeObjectURL(lastUrl);
  });
})();

