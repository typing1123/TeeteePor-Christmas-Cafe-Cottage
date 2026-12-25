// The canvas and its HTML station tags share gestures. Pinching across a tag
// must not activate it when either finger lifts.
export function bindTourControls(canvas, tagWrap, tour) {
  const contacts = new Map();
  let drag,
    pinch,
    wasGesture = false,
    ignoreClicksUntil = 0;
  function pair() {
    const [a, b] = Array.from(contacts.values());
    return { span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  function single() {
    const [p] = contacts.values();
    drag = { mode: tour.mode(), x: p.x, y: p.y, yaw: tour.goal().yaw, pitch: tour.goal().pitch };
  }
  function relevant(el) {
    return el === canvas || tagWrap.contains(el);
  }
  function down(e) {
    if (!relevant(e.target) || e.button !== 0 || contacts.size >= 2) return;
    const capture = e.target.closest('.tag') || canvas;
    contacts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    capture.setPointerCapture(e.pointerId);
    if (contacts.size === 1) {
      wasGesture = false;
      single();
      tour.hold(capture === canvas);
    } else {
      const p = pair();
      pinch = { ...p, dist: tour.goal().dist, target: tour.goal().target.clone() };
      wasGesture = true;
      tour.hold(false);
    }
  }
  function move(e) {
    const p = contacts.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pinch) {
      if (tour.exploring()) {
        const now = pair();
        tour.zoom((pinch.dist * pinch.span) / now.span, pinch, now);
      }
    } else if (drag) {
      const dx = p.x - drag.x,
        dy = p.y - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) wasGesture = true;
      if (tour.exploring() && wasGesture) {
        const goal = tour.goal();
        goal.yaw = Math.max(-0.75, Math.min(0.75, drag.yaw - dx * 0.004));
        goal.pitch = Math.max(0.12, Math.min(0.9, drag.pitch + dy * 0.003));
      }
    }
  }
  function finish(e, cancelled) {
    if (!contacts.delete(e.pointerId)) return;
    tour.hold(false);
    if (cancelled) wasGesture = true;
    if (wasGesture) ignoreClicksUntil = performance.now() + 420;
    if (!contacts.size && !wasGesture && drag && drag.mode === 'explore' && e.target === canvas) tour.tap(e);
    pinch = null;
    drag = null;
    if (contacts.size === 1) single();
  }
  window.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', (e) => finish(e, false));
  window.addEventListener('pointercancel', (e) => finish(e, true));
  window.addEventListener('lostpointercapture', (e) => finish(e, true));
  window.addEventListener('blur', () => {
    contacts.clear();
    drag = null;
    pinch = null;
    tour.hold(false);
  });
  tagWrap.addEventListener(
    'click',
    (e) => {
      if (e.detail && performance.now() < ignoreClicksUntil) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
  tagWrap.style.touchAction = 'none';
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!tour.exploring()) return;
      e.preventDefault();
      const g = tour.goal(),
        p = { x: e.clientX, y: e.clientY, dist: g.dist, target: g.target.clone() };
      const step = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      tour.zoom(g.dist * Math.exp(Math.max(-1, Math.min(1, step * 0.0015))), p, p);
    },
    { passive: false },
  );
}

// Keep each glass tag near its furniture. Prefer its real projected position,
// then look above/below it for the closest free position. Only the camera
// projection is read each frame; HTML dimensions are measured on resize.
export function createTourTags(tags, order, project, camera) {
  const placements = order.map((id) => ({ id, el: tags[id], width: 0, height: 0, last: '', visible: null }));
  const used = [];
  let dirty = true,
    upper = 0,
    lower = 0;
  function measure() {
    for (const p of placements) {
      p.width = p.el.offsetWidth;
      p.height = p.el.offsetHeight;
    }
    const title = document.getElementById('title').getBoundingClientRect();
    const hint = document.getElementById('hint').getBoundingClientRect();
    upper = Math.max(12, Math.min(innerHeight * 0.42, title.bottom + 10));
    lower = Math.min(innerHeight - 12, hint.height ? hint.top - 10 : innerHeight - 28);
    dirty = false;
  }
  const invalidate = () => {
    dirty = true;
  };
  window.addEventListener('resize', invalidate);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(invalidate);
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(invalidate);
    for (const p of placements) observer.observe(p.el);
    observer.observe(document.getElementById('title'));
    observer.observe(document.getElementById('hint'));
  }
  function intersects(x, y, p) {
    return used.some(
      (b) => Math.abs(x - b.x) < (b.width + p.width) / 2 + 5 && Math.abs(y - b.y) < (b.height + p.height) / 2 + 5,
    );
  }
  return function positionTags(compact, focus) {
    if (dirty) measure();
    const W = innerWidth,
      H = innerHeight;
    used.length = 0;
    for (const p of placements) {
      const v = project(p.id).project(camera);
      let x = (v.x + 1) * 0.5 * W,
        y = (1 - v.y) * 0.5 * H;
      const vis = !focus && v.z >= -1 && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      if (vis !== p.visible) {
        p.el.style.visibility = vis ? '' : 'hidden';
        p.visible = vis;
      }
      if (!vis) continue;
      if (compact) {
        const minY = upper + p.height / 2,
          maxY = lower - p.height / 2;
        x = Math.max(p.width / 2 + 7, Math.min(W - p.width / 2 - 8, x));
        y = Math.max(minY, Math.min(maxY, y));
        if (intersects(x, y, p)) {
          const center = y;
          for (let step = 4; step < H; step += 4) {
            if (center - step >= minY && !intersects(x, center - step, p)) {
              y = center - step;
              break;
            }
            if (center + step <= maxY && !intersects(x, center + step, p)) {
              y = center + step;
              break;
            }
          }
        }
        p.x = x;
        p.y = y;
        used.push(p);
      }
      const css = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)';
      if (css !== p.last) {
        p.el.style.transform = css;
        p.last = css;
      }
    }
  };
}
