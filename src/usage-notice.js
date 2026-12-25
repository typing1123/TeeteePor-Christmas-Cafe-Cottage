// First-visit usage notice, remembered per browser. The full notice is shown
// before entering the cottage; afterwards only a small footer entry remains.
(function () {
  const VERSION = '1',
    STORAGE_KEY = 'teeteePor-christmas-cafe-usage-notice';
  let accepted = false;
  try {
    accepted = localStorage.getItem(STORAGE_KEY) === VERSION;
  } catch (_) {}

  const gate = document.createElement('div');
  gate.id = 'usage-gate';
  gate.hidden = true;
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.setAttribute('aria-labelledby', 'usage-title');
  gate.innerHTML = `
    <div class="usage-card">
      <div class="usage-ornament" aria-hidden="true"><span></span><b>✦</b><span></span></div>
      <div class="usage-kicker">Before You Enter</div>
      <h2 id="usage-title">Usage Notice</h2>
      <div class="usage-copy">
        <p>This is a fan-made, <strong>non-commercial</strong> Christmas keepsake created to celebrate TeeteePor. Please enjoy and share the experience as it is.</p>
        <p>Do not sell, rent, rebrand, or use this website or its contents for commercial purposes. Do not misuse, alter, or redistribute third-party photos, music, fonts, trademarks, or other materials. All rights remain with their respective owners.</p>
        <p>Photos and notes you add stay only in your browser and are not uploaded to this site. Please keep every message warm and respectful.</p>
      </div>
      <button type="button" id="usage-enter">I Understand · Enter the Cottage</button>
      <small class="usage-foot">Fan-made · Non-commercial · Made with care for TeeteePor</small>
    </div>`;
  document.body.append(gate);

  const chip = document.createElement('button');
  chip.id = 'usage-chip';
  chip.type = 'button';
  chip.textContent = 'ⓘ USAGE NOTICE';
  chip.setAttribute('aria-haspopup', 'dialog');
  chip.setAttribute('aria-controls', 'usage-gate');
  chip.setAttribute('aria-expanded', 'false');
  const hint = document.getElementById('hint');
  if (hint?.nextSibling) hint.parentNode.insertBefore(chip, hint.nextSibling);
  else document.body.append(chip);

  const enter = gate.querySelector('#usage-enter'),
    title = gate.querySelector('#usage-title');
  function show(reopen) {
    gate.hidden = false;
    document.body.classList.add('usage-locked');
    enter.textContent = reopen ? 'Back to the Cottage' : 'I Understand · Enter the Cottage';
    chip.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => {
      gate.classList.add('show');
      enter.focus({ preventScroll: true });
    });
  }
  function close() {
    gate.classList.remove('show');
    document.body.classList.remove('usage-locked');
    chip.setAttribute('aria-expanded', 'false');
    setTimeout(() => {
      gate.hidden = true;
    }, 260);
  }
  function accept() {
    accepted = true;
    try {
      localStorage.setItem(STORAGE_KEY, VERSION);
    } catch (_) {}
    close();
    document.body.classList.add('usage-accepted', 'usage-ready');
    // This click is also a user gesture, so it can start the background music
    // before browsers apply their autoplay restrictions.
    window.cafeSound?.start?.();
  }
  enter.addEventListener('click', () => {
    if (!accepted) accept();
    else close();
  });
  chip.addEventListener('click', () => show(true));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && accepted && !gate.hidden) {
      e.preventDefault();
      close();
    }
  });
  gate.addEventListener('click', (e) => {
    if (accepted && e.target === gate) close();
  });

  if (accepted) {
    document.body.classList.add('usage-accepted', 'usage-ready');
  } else show(false);
})();

