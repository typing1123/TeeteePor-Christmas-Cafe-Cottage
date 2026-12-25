// Reuse decoded pictures in both room textures and interactive stations.
(function () {
  const C = window.CONTENT;
  const imgs = {};
  const HUES = {
    hero: ['#cfeee6', '#f2e3d3'],
    c: ['#d7f0ea', '#efe1d2'],
    f: ['#e5f4ef', '#e8d8c6'],
  };

  function load() {
    const jobs = Object.entries(C.photos)
      .filter(([, v]) => v.src)
      .map(
        ([k, { src }]) =>
          new Promise((res) => {
            const im = new Image();
            im.onload = () => {
              imgs[k] = im;
              res();
            };
            im.onerror = () => {
              console.warn('photo missing', src);
              res();
            };
            im.src = src;
          }),
      );
    return Promise.all(jobs);
  }

  function placeholder(g, w, h, slot) {
    const hue = HUES[slot] || HUES[slot[0]] || HUES.c;
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, hue[0]);
    gr.addColorStop(1, hue[1]);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // soft silhouette so it still reads as "a photo of someone"
    const cx = w / 2,
      cy = h * 0.46,
      r = Math.min(w, h) * 0.17;
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.beginPath();
    g.ellipse(cx, cy, r * 0.82, r, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(cx - r * 2.1, h);
    g.quadraticCurveTo(cx, cy + r * 0.9, cx + r * 2.1, h);
    g.fill();
    // label
    const fs = Math.max(10, Math.round(Math.min(w, h) * 0.075));
    g.font = `600 ${fs}px -apple-system, "PingFang SC", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const label = '照片位 · ' + slot;
    const tw = g.measureText(label).width + fs * 1.2;
    g.fillStyle = 'rgba(91,58,41,.78)';
    roundRect(g, cx - tw / 2, h * 0.08, tw, fs * 1.7, fs * 0.85);
    g.fill();
    g.fillStyle = '#fbf6ee';
    g.fillText(label, cx, h * 0.08 + fs * 0.88);
    g.strokeStyle = 'rgba(91,58,41,.35)';
    g.setLineDash([fs * 0.5, fs * 0.4]);
    g.lineWidth = Math.max(1, fs * 0.12);
    g.strokeRect(fs * 0.4, fs * 0.4, w - fs * 0.8, h - fs * 0.8);
    g.setLineDash([]);
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function draw(g, slot, x, y, w, h) {
    const im = imgs[slot];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    if (im) {
      const s = Math.max(w / im.width, h / im.height),
        iw = im.width * s,
        ih = im.height * s;
      g.drawImage(im, (w - iw) / 2, (h - ih) / 2, iw, ih);
    } else placeholder(g, w, h, slot);
    g.restore();
  }

  function canvas(slot, w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), slot, 0, 0, w, h);
    return c;
  }

  // CSS background for 2D stations
  function css(slot, w = 300, h = 380) {
    if (imgs[slot]) {
      const src = C.photos[slot].src;
      return 'url(' + JSON.stringify(src) + ') center/cover no-repeat';
    }
    return `url(${canvas(slot, w, h).toDataURL()}) center/cover`;
  }

  window.Photos = { load, canvas, draw, css, has: (s) => !!imgs[s] };
})();
