// Props taken from the mint-chocolate reference collage: suitcase turntable,
// stacked trunks, cassette, rotary phone, alarm clock, wall clock, twine-tied
// books, framed prints — plus the crystal chandelier over the cake.
import * as THREE from 'three';
import { mesh, rbox, std, phys, basic, tex, canvas, group, lathe, rnd, V } from './util.js';
import * as T from './textures.js';

const chrome = () => std('#eef1f2', { metalness: 1, roughness: 0.14 });
const brass = () => std('#dccaa6', { metalness: 1, roughness: 0.3 }); // champagne gold, reads less yellow under warm light
const enamel = (c) => phys(c, { roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 });

// ---------------------------------------------------------------- textures
export function polkaRibbon(p) {
  const c = canvas(128, 32),
    g = c.getContext('2d');
  g.fillStyle = p.ribbonBase || p.wainscot;
  g.fillRect(0, 0, 128, 32);
  g.fillStyle = p.accent;
  g.fillRect(0, 0, 128, 3);
  g.fillRect(0, 29, 128, 3);
  for (let x = 6; x < 128; x += 16)
    for (const y of [10, 22]) {
      g.beginPath();
      g.arc(x + (y === 22 ? 8 : 0), y, 2.6, 0, 7);
      g.fill();
    }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}
export function gingham(p, a = p.accent, b = p.soft2, size = 256, cell = 32) {
  const c = canvas(size, size),
    g = c.getContext('2d');
  g.fillStyle = b;
  g.fillRect(0, 0, size, size);
  g.fillStyle = a;
  g.globalAlpha = 0.42;
  for (let x = 0; x < size; x += cell * 2) g.fillRect(x, 0, cell, size);
  for (let y = 0; y < size; y += cell * 2) g.fillRect(0, y, size, cell);
  g.globalAlpha = 1;
  return c;
}
// 70s mod pattern: concentric rings on a grid (the brown/teal tile in the collage)
export function modPattern(p, size = 512) {
  const c = canvas(size, size),
    g = c.getContext('2d'),
    s = size / 4;
  g.fillStyle = p.soft2;
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const cx = i * s + s / 2,
        cy = j * s + s / 2;
      const ring = [p.accent, p.soft2, '#5fb3a4', p.soft2, p.accent];
      ring.forEach((col, k) => {
        g.fillStyle = col;
        g.beginPath();
        g.arc(cx, cy, s * 0.46 * (1 - k * 0.19), 0, 7);
        g.fill();
      });
    }
  return c;
}
// height canvas → tangent-space normal map
export function normalFrom(h, strength = 2) {
  const w = h.width,
    H = h.height,
    src = h.getContext('2d').getImageData(0, 0, w, H).data;
  const out = canvas(w, H),
    og = out.getContext('2d'),
    d = og.createImageData(w, H);
  const at = (x, y) => src[(((y + H) % H) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength,
        dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1),
        i = (y * w + x) * 4;
      d.data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
      d.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255;
      d.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      d.data[i + 3] = 255;
    }
  og.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(out);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// pressed-tin rosettes (the embossed mint ceiling tile)
export function tinHeight(size = 256) {
  const c = canvas(size, size),
    g = c.getContext('2d'),
    s = size / 2;
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  g.filter = 'blur(2px)';
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      const cx = i * s + s / 2,
        cy = j * s + s / 2;
      g.strokeStyle = '#fff';
      g.lineWidth = 5;
      g.strokeRect(cx - s * 0.44, cy - s * 0.44, s * 0.88, s * 0.88);
      g.fillStyle = '#ccc';
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * s * 0.16, cy + Math.sin(a) * s * 0.16, s * 0.11, s * 0.05, a, 0, 7);
        g.fill();
      }
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(cx, cy, s * 0.07, 0, 7);
      g.fill();
      for (const [dx, dy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        g.beginPath();
        g.arc(cx + dx * s * 0.34, cy + dy * s * 0.34, s * 0.035, 0, 7);
        g.fill();
      }
    }
  return c;
}

export function ribbonMaterial(p) {
  return p.extras.dotBow ? std(0xffffff, { map: polkaRibbon(p), roughness: 0.45 }) : std(p.accent, { roughness: 0.35 });
}

// ---------------------------------------------------------------- trunks
export function trunk(p, parent, x, y, z, w, h, d, ry = 0) {
  const g = group(parent, x, y, z, ry);
  const body = enamel(p.vintage),
    metal = chrome();
  g.add(mesh(rbox(w, h, d, 0.025), body, 0, h / 2, 0));
  const seam = h * 0.66;
  g.add(mesh(rbox(w + 0.006, 0.014, d + 0.006, 0.005), std(p.vintageDeep, { roughness: 0.4 }), 0, seam, 0));
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const cap = mesh(rbox(0.045, h + 0.004, 0.045, 0.012), metal, sx * (w / 2 - 0.016), h / 2, sz * (d / 2 - 0.016));
      g.add(cap);
    }
  for (const sx of [-0.3, 0.3]) {
    // latches
    const l = group(g, sx * w, seam, d / 2 + 0.004);
    l.add(mesh(rbox(0.05, 0.07, 0.01, 0.004), metal, 0, 0, 0));
    l.add(mesh(new THREE.TorusGeometry(0.012, 0.004, 6, 12, Math.PI), metal, 0, -0.03, 0.006));
  }
  const hasp = group(g, 0, seam, d / 2 + 0.004);
  hasp.add(mesh(rbox(0.06, 0.05, 0.01, 0.004), metal, 0, 0, 0));
  hasp.add(mesh(new THREE.TorusGeometry(0.018, 0.004, 6, 14), metal, 0, -0.04, 0.008));
  const handle = mesh(new THREE.TorusGeometry(0.05, 0.008, 8, 20, Math.PI), metal, 0, h + 0.004, 0);
  g.add(handle);
  return g;
}

// ---------------------------------------------------------------- suitcase turntable
export function turntable(p, parent, x, y, z, ry = 0) {
  const g = group(parent, x, y, z, ry);
  const w = 0.4,
    d = 0.3,
    h = 0.11;
  const case_ = phys(p.vintage, { roughness: 0.55, sheen: 0.3 });
  g.add(mesh(rbox(w, h, d, 0.022), case_, 0, h / 2, 0));
  g.add(mesh(rbox(w + 0.004, 0.008, d + 0.004, 0.003), chrome(), 0, h - 0.004, 0));
  // wood deck
  const wc = canvas(256, 192),
    wg = wc.getContext('2d'),
    R = rnd(3);
  wg.fillStyle = '#c99a63';
  wg.fillRect(0, 0, 256, 192);
  for (let i = 0; i < 90; i++) {
    wg.strokeStyle = `rgba(${120 + R() * 40},${70 + R() * 30},30,${0.15 + R() * 0.2})`;
    wg.lineWidth = 1 + R() * 2;
    wg.beginPath();
    const yy = R() * 192;
    wg.moveTo(0, yy);
    wg.bezierCurveTo(80, yy + R() * 6 - 3, 170, yy + R() * 6 - 3, 256, yy);
    wg.stroke();
  }
  g
    .add(
      mesh(
        new THREE.PlaneGeometry(w - 0.03, d - 0.03),
        std(0xffffff, { map: tex(wc), roughness: 0.45 }),
        0,
        h + 0.001,
        0,
      ),
    )
    .children.at(-1).rotation.x = -Math.PI / 2;
  // platter + record
  const pl = group(g, -0.06, h + 0.004, 0);
  pl.add(mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.008, 48), std('#2a2a2c', { roughness: 0.5 }), 0, 0, 0));
  const rc = canvas(256, 256),
    rg = rc.getContext('2d');
  rg.fillStyle = '#121213';
  rg.beginPath();
  rg.arc(128, 128, 128, 0, 7);
  rg.fill();
  for (let r = 40; r < 126; r += 2.2) {
    rg.strokeStyle = `rgba(255,255,255,${0.03 + (r % 7) * 0.006})`;
    rg.lineWidth = 0.8;
    rg.beginPath();
    rg.arc(128, 128, r, 0, 7);
    rg.stroke();
  }
  rg.fillStyle = p.accent;
  rg.beginPath();
  rg.arc(128, 128, 38, 0, 7);
  rg.fill();
  rg.fillStyle = p.soft2;
  rg.font = `20px ${T.SCRIPT}`;
  rg.textAlign = 'center';
  rg.fillText('birthday', 128, 124);
  rg.font = '10px Georgia';
  rg.fillText('SIDE A · 33⅓', 128, 142);
  const rec = mesh(
    new THREE.CylinderGeometry(0.112, 0.112, 0.003, 64),
    [
      std('#121213', { roughness: 0.3 }),
      std(0xffffff, { map: tex(rc), roughness: 0.28, metalness: 0.1 }),
      std('#121213'),
    ],
    0,
    0.006,
    0,
  );
  pl.add(rec);
  pl.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.02, 8), chrome(), 0, 0.012, 0));
  // tonearm
  const ta = group(g, 0.12, h, -0.08);
  ta.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.025, 20), chrome(), 0, 0.012, 0));
  const arm = new THREE.CatmullRomCurve3([
    V(0, 0.03, 0),
    V(-0.04, 0.034, 0.05),
    V(-0.11, 0.03, 0.1),
    V(-0.13, 0.025, 0.115),
  ]);
  ta.add(mesh(new THREE.TubeGeometry(arm, 24, 0.0045, 8), chrome(), 0, 0, 0));
  ta.add(mesh(rbox(0.02, 0.008, 0.03, 0.003), std('#1d1d1f'), -0.135, 0.022, 0.12));
  ta
    .add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.02, 12), std('#1d1d1f'), 0.012, 0.03, -0.022))
    .children.at(-1).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++)
    g.add(
      mesh(
        new THREE.CylinderGeometry(0.011, 0.012, 0.014, 16),
        std(i ? '#1d1d1f' : '#e9e6df', { roughness: 0.35 }),
        0.1 + i * 0.03,
        h + 0.008,
        0.1,
      ),
    );
  // speaker grilles + latches + handle on the front
  const gc = canvas(64, 64),
    gg = gc.getContext('2d');
  gg.fillStyle = '#d9dcdc';
  gg.fillRect(0, 0, 64, 64);
  gg.fillStyle = '#7d8486';
  for (let yy = 4; yy < 64; yy += 6)
    for (let xx = 4; xx < 64; xx += 6) {
      gg.beginPath();
      gg.arc(xx, yy, 1.4, 0, 7);
      gg.fill();
    }
  const grille = std(0xffffff, { map: tex(gc), metalness: 0.6, roughness: 0.4 });
  for (const sx of [-1, 1])
    g.add(mesh(new THREE.PlaneGeometry(0.07, 0.05), grille, sx * 0.15, h * 0.48, d / 2 + 0.0015));
  for (const sx of [-0.06, 0.06]) g.add(mesh(rbox(0.025, 0.03, 0.008, 0.003), chrome(), sx, h * 0.62, d / 2 + 0.004));
  g
    .add(mesh(new THREE.TorusGeometry(0.03, 0.006, 8, 16, Math.PI), std('#e9e6df'), 0, h * 0.28, d / 2 + 0.008))
    .children.at(-1).rotation.z = Math.PI;
  // open lid, leaning back
  const lid = group(g, 0, h, -d / 2);
  lid.rotation.x = -1.65;
  lid.add(mesh(rbox(w, 0.035, d, 0.02), case_, 0, 0.0175, d / 2));
  const lc = canvas(256, 192),
    lg = lc.getContext('2d');
  lg.fillStyle = p.vintage;
  lg.fillRect(0, 0, 256, 192);
  lg.font = `30px ${T.SCRIPT}`;
  lg.fillStyle = p.accentDeep;
  lg.textAlign = 'center';
  lg.fillText('Vintage Collection', 128, 104);
  const ln = mesh(
    new THREE.PlaneGeometry(w - 0.03, d - 0.03),
    std(0xffffff, { map: tex(lc), roughness: 0.6 }),
    0,
    -0.0005,
    d / 2,
  );
  ln.rotation.x = Math.PI / 2;
  lid.add(ln);
  return { group: g, record: pl };
}

// ---------------------------------------------------------------- cassette
export function cassette(p, parent, x, y, z, rx = 0, ry = 0, label = 'HAPPY BIRTHDAY') {
  const g = group(parent, x, y, z, ry);
  g.rotation.order = 'YXZ';
  g.rotation.x = rx; // heading first, then tilt
  g.add(
    mesh(
      rbox(0.1, 0.064, 0.012, 0.004),
      phys('#ffffff', { transmission: 0.7, roughness: 0.15, thickness: 0.01, transparent: true }),
      0,
      0,
      0,
      { cast: false },
    ),
  );
  const c = canvas(256, 120),
    cg = c.getContext('2d');
  cg.fillStyle = p.vintage;
  cg.fillRect(0, 0, 256, 120);
  cg.fillStyle = '#2f3b37';
  cg.font = '600 22px Arial, sans-serif';
  cg.fillText(label, 14, 34, 204);
  cg.beginPath();
  cg.arc(236, 26, 6, 0, 7);
  cg.fill();
  cg.fillStyle = '#ffffff';
  cg.fillRect(60, 58, 136, 36);
  for (const cx of [90, 166]) {
    cg.fillStyle = '#e9ecec';
    cg.beginPath();
    cg.arc(cx, 76, 15, 0, 7);
    cg.fill();
    cg.fillStyle = '#5b5f61';
    cg.beginPath();
    cg.arc(cx, 76, 6, 0, 7);
    cg.fill();
  }
  g.add(mesh(new THREE.PlaneGeometry(0.088, 0.04), std(0xffffff, { map: tex(c), roughness: 0.5 }), 0, 0.006, 0.0062));
  return g;
}

// ---------------------------------------------------------------- rotary phone
export function rotaryPhone(p, parent, x, y, z, ry = 0) {
  const g = group(parent, x, y, z, ry);
  const body = enamel(p.vintage);
  const base = lathe(
    [
      [0, 0],
      [0.1, 0],
      [0.105, 0.01],
      [0.095, 0.05],
      [0.07, 0.085],
      [0.0, 0.09],
    ],
    4,
  );
  base.rotateY(Math.PI / 4);
  base.scale(1.05, 1, 0.95);
  g.add(mesh(base, body, 0, 0, 0));
  // dial
  const dial = group(g, 0, 0.07, 0.045);
  dial.rotation.x = -0.55;
  const dc = canvas(128, 128),
    dg = dc.getContext('2d');
  dg.fillStyle = '#fbfbf8';
  dg.beginPath();
  dg.arc(64, 64, 64, 0, 7);
  dg.fill();
  dg.font = 'bold 11px Arial';
  dg.fillStyle = '#333';
  dg.textAlign = 'center';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI * 0.35 - i * 0.5;
    dg.fillText(String((i + 1) % 10), 64 + Math.cos(a) * 44, 68 + Math.sin(a) * 44);
  }
  dg.fillStyle = p.vintage;
  dg.beginPath();
  dg.arc(64, 64, 20, 0, 7);
  dg.fill();
  dial.add(mesh(new THREE.CircleGeometry(0.045, 40), std(0xffffff, { map: tex(dc), roughness: 0.4 }), 0, 0, 0));
  const ring = mesh(
    new THREE.TorusGeometry(0.04, 0.008, 10, 40),
    phys('#f7fbfa', { roughness: 0.15, clearcoat: 1, transmission: 0.4, thickness: 0.01 }),
    0,
    0,
    0.004,
  );
  dial.add(ring);
  dial.add(mesh(rbox(0.006, 0.02, 0.006, 0.002), chrome(), 0.03, -0.035, 0.008));
  // handset on the cradle
  const hs = new THREE.CatmullRomCurve3([V(-0.1, 0.0, 0), V(-0.06, 0.025, 0), V(0.06, 0.025, 0), V(0.1, 0.0, 0)]);
  const hand = group(g, 0, 0.1, -0.025);
  hand.add(mesh(new THREE.TubeGeometry(hs, 24, 0.014, 10), body, 0, 0, 0));
  for (const sx of [-1, 1]) {
    const cup = mesh(new THREE.CylinderGeometry(0.03, 0.024, 0.03, 20), body, sx * 0.1, -0.008, 0);
    hand.add(cup);
  }
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.03, 0.025, 0.04, 0.01), body, sx * 0.07, 0.085, -0.025));
  // coiled cord
  const coil = [];
  for (let i = 0; i <= 160; i++) {
    const t = i / 160,
      a = t * Math.PI * 2 * 14;
    coil.push(V(-0.11 - t * 0.04 + Math.cos(a) * 0.006, 0.08 - t * 0.075 + Math.sin(a) * 0.006, -0.02 + t * 0.05));
  }
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 320, 0.0022, 5), body, 0, 0, 0));
  return g;
}

// ---------------------------------------------------------------- clocks
function clockFace(p, size, peach, brand) {
  const c = canvas(size, size),
    g = c.getContext('2d'),
    m = size / 2;
  const gr = g.createRadialGradient(m, m, 0, m, m, m);
  gr.addColorStop(0, peach ? '#fff1dd' : '#ffffff');
  gr.addColorStop(1, peach ? '#f2cf9f' : '#eef4f2');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(m, m, m, 0, 7);
  g.fill();
  g.fillStyle = '#3a2a22';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `600 ${size * 0.11}px Georgia, serif`;
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    g.fillText(String(i), m + Math.cos(a) * m * 0.74, m + Math.sin(a) * m * 0.74);
  }
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    g.fillRect(m + Math.cos(a) * m * 0.9 - 1, m + Math.sin(a) * m * 0.9 - 1, i % 5 ? 2 : 4, i % 5 ? 2 : 4);
  }
  if (brand) {
    g.font = `${size * 0.07}px Georgia, serif`;
    g.fillText(brand, m, m * 0.62, size * 0.5);
  }
  return tex(c);
}
function hands(parent, r, z) {
  const hm = std('#2b211c', { roughness: 0.4, metalness: 0.3 });
  const h = mesh(rbox(r * 0.07, r * 0.5, 0.003, 0.001), hm, 0, 0, z);
  h.geometry.translate(0, r * 0.22, 0);
  const m = mesh(rbox(r * 0.05, r * 0.75, 0.003, 0.001), hm, 0, 0, z + 0.002);
  m.geometry.translate(0, r * 0.34, 0);
  parent.add(h, m);
  const set = (d) => {
    const hh = (d.getHours() % 12) + d.getMinutes() / 60,
      mm = d.getMinutes() + d.getSeconds() / 60;
    h.rotation.z = (-hh / 12) * Math.PI * 2;
    m.rotation.z = (-mm / 60) * Math.PI * 2;
  };
  set(new Date());
  return set;
}
export function alarmClock(p, parent, x, y, z, ry = 0) {
  const g = group(parent, x, y, z, ry);
  const body = enamel(p.vintage),
    r = 0.065;
  const face = group(g, 0, r + 0.02, 0);
  face.add(mesh(new THREE.CylinderGeometry(r, r, 0.045, 40), body, 0, 0, 0)).children.at(-1).rotation.x = Math.PI / 2;
  face.add(
    mesh(
      new THREE.CircleGeometry(r * 0.86, 40),
      std(0xffffff, { map: clockFace(p, 256, true, window.CONTENT.name.toUpperCase()), roughness: 0.5 }),
      0,
      0,
      0.0232,
    ),
  );
  face.add(mesh(new THREE.TorusGeometry(r * 0.9, 0.006, 10, 40), chrome(), 0, 0, 0.024));
  face
    .add(
      mesh(
        new THREE.SphereGeometry(r * 0.88, 32, 12, 0, Math.PI * 2, 0, 0.5),
        phys('#ffffff', { transmission: 1, roughness: 0.02, thickness: 0.005, transparent: true }),
        0,
        0,
        0.0,
        { cast: false },
      ),
    )
    .children.at(-1).rotation.x = Math.PI / 2;
  const set = hands(face, r * 0.8, 0.026);
  for (const sx of [-1, 1]) {
    face
      .add(
        mesh(
          new THREE.SphereGeometry(0.028, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          chrome(),
          sx * 0.04,
          r + 0.006,
          0,
        ),
      )
      .children.at(-1).rotation.z = -sx * 0.5;
    g.add(mesh(new THREE.SphereGeometry(0.01, 10, 8), chrome(), sx * 0.04, 0.008, 0));
  }
  face.add(mesh(new THREE.TorusGeometry(0.02, 0.004, 6, 12, Math.PI), chrome(), 0, r + 0.01, -0.01));
  return { group: g, set };
}
export function wallClock(p, parent, x, y, z, ry = 0) {
  const g = group(parent, x, y, z, ry),
    r = 0.16;
  g.add(mesh(new THREE.TorusGeometry(r, 0.026, 16, 48), enamel(p.vintage), 0, 0, 0.02));
  g.add(mesh(new THREE.CylinderGeometry(r, r, 0.03, 48), enamel(p.vintage), 0, 0, 0)).children.at(-1).rotation.x =
    Math.PI / 2;
  g.add(
    mesh(
      new THREE.CircleGeometry(r * 0.98, 48),
      std(0xffffff, { map: clockFace(p, 256, false), roughness: 0.5 }),
      0,
      0,
      0.0155,
    ),
  );
  const set = hands(g, r * 0.85, 0.018);
  const sec = mesh(rbox(0.003, r * 0.85, 0.002, 0.001), std(p.accent), 0, 0, 0.024);
  sec.geometry.translate(0, r * 0.3, 0);
  g.add(sec);
  g.add(
    mesh(
      new THREE.CircleGeometry(r, 48),
      phys('#ffffff', { transmission: 1, roughness: 0.03, thickness: 0.004, transparent: true }),
      0,
      0,
      0.03,
      { cast: false },
    ),
  );
  return {
    group: g,
    set: (d) => {
      set(d);
      sec.rotation.z = (-(d.getSeconds() + d.getMilliseconds() / 1000) / 60) * Math.PI * 2;
    },
  };
}

// ---------------------------------------------------------------- books tied with twine
const TITLES = [
  'A Voyage to the Moon',
  'The White and the Gold',
  'Twelve to Twelve',
  'The Town House',
  'Mint Chocolate',
  'Little Women',
  'Pioneers',
  'Romanticize',
];
export function bookStack(p, parent, x, y, z, ry = 0, n = 4, twine = true, seed = 1) {
  const g = group(parent, x, y, z, ry),
    R = rnd(seed);
  const cols = ['#5fb3a4', '#7cc7b8', '#4a9d90', '#9fd9cb', '#3d8679', '#b6e3d8'];
  let yy = 0,
    maxW = 0;
  for (let i = 0; i < n; i++) {
    const w = 0.2 + R() * 0.06,
      d = 0.14 + R() * 0.03,
      t = 0.025 + R() * 0.02,
      col = cols[(i + seed) % cols.length];
    const sc = canvas(256, 40),
      sg = sc.getContext('2d');
    sg.fillStyle = col;
    sg.fillRect(0, 0, 256, 40);
    sg.fillStyle = 'rgba(255,255,255,.85)';
    sg.fillRect(0, 4, 256, 2);
    sg.fillRect(0, 34, 256, 2);
    sg.font = '600 15px Georgia, serif';
    sg.fillStyle = '#f7f3e6';
    sg.textBaseline = 'middle';
    sg.fillText(TITLES[(i * 3 + seed) % TITLES.length], 12, 21);
    const cover = std(col, { roughness: 0.7 }),
      pages = std('#f3ead6', { roughness: 0.9 });
    const b = mesh(
      rbox(w, t, d, 0.003),
      [pages, cover, cover, cover, std(0xffffff, { map: tex(sc), roughness: 0.65 }), pages],
      (R() - 0.5) * 0.02,
      yy + t / 2,
      0,
    );
    b.rotation.y = (R() - 0.5) * 0.12;
    g.add(b);
    yy += t;
    maxW = Math.max(maxW, w);
  }
  if (twine) {
    const jute = std('#c9a77a', { roughness: 0.95 });
    g.add(mesh(rbox(0.008, yy + 0.008, 0.17, 0.003), jute, 0.03, yy / 2, 0));
    g.add(mesh(rbox(maxW + 0.008, yy + 0.008, 0.008, 0.003), jute, 0, yy / 2, 0));
    g.add(mesh(new THREE.TorusGeometry(0.012, 0.004, 6, 12), jute, 0.03, yy + 0.008, 0.012));
  }
  return g;
}

// ---------------------------------------------------------------- framed prints
export function print(parent, x, y, z, ry, w, h, draw, frameCol = '#5b3a29') {
  const g = group(parent, x, y, z, ry);
  g.add(mesh(rbox(w + 0.05, h + 0.05, 0.025, 0.008), std(frameCol, { roughness: 0.5 }), 0, 0, 0));
  g.add(mesh(new THREE.PlaneGeometry(w + 0.02, h + 0.02), std('#fbf8f2', { roughness: 0.9 }), 0, 0, 0.0127));
  const c = canvas(Math.round((400 * w) / h), 400);
  draw(c.getContext('2d'), c.width, c.height);
  g.add(
    mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), std(0xffffff, { map: tex(c), roughness: 0.7 }), 0, 0, 0.0132),
  );
  g.add(
    mesh(
      new THREE.PlaneGeometry(w + 0.03, h + 0.03),
      phys('#ffffff', { transparent: true, opacity: 0.08, roughness: 0.05 }),
      0,
      0,
      0.014,
      { cast: false },
    ),
  );
  return g;
}
export const drawRomanticize = (p) => (g, w, h) => {
  g.fillStyle = p.accent;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#8fd4c5';
  for (let y = 10; y < h; y += 26)
    for (let x = 10 + ((y / 26) % 2) * 13; x < w; x += 26) {
      g.beginPath();
      g.arc(x, y, 5.5, 0, 7);
      g.fill();
    }
  g.fillStyle = p.soft2;
  g.fillRect(w * 0.08, h * 0.2, w * 0.84, h * 0.6);
  g.fillStyle = p.accent;
  g.font = `600 ${h * 0.12}px Georgia, serif`;
  g.textAlign = 'left';
  ['romanticize', 'your', 'life.'].forEach((t, i) => g.fillText(t, w * 0.13, h * (0.37 + i * 0.16)));
};
export const drawPantone = (p) => (g, w, h) => {
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#d7e8d2';
  g.fillRect(0, 0, w, h * 0.68);
  g.fillStyle = '#1d1d1f';
  g.font = `800 ${h * 0.075}px Arial, sans-serif`;
  g.fillText('COLOR STUDY', w * 0.08, h * 0.78);
  g.font = `600 ${h * 0.055}px Arial, sans-serif`;
  g.fillText('9561 C', w * 0.08, h * 0.86);
  g.fillText('# D7E8D2', w * 0.08, h * 0.93);
  g.fillStyle = p.accent;
  g.font = `${h * 0.1}px ${T.SCRIPT}`;
  g.textAlign = 'center';
  g.fillText('Mint Chocolate', w / 2, h * 0.38);
};

// ---------------------------------------------------------------- crystal chandelier
export function chandelier(p, parent, x, yTop, z, ribbonMat) {
  const g = group(parent, x, 0, z);
  g.userData.drop = true;
  const metal = brass();
  const crystal = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.15,
    roughness: 0.02,
    transmission: 0.8,
    thickness: 0.05,
    ior: 2.2,
    dispersion: 5,
    iridescence: 0.45,
    clearcoat: 1,
    specularIntensity: 1,
    envMapIntensity: 3,
    transparent: true,
  });
  const sparkles = [];
  const cy = yTop - 0.62; // body centre
  // chain from the beam
  for (let i = 0; i < 6; i++) {
    const l = mesh(new THREE.TorusGeometry(0.018, 0.004, 6, 12), metal, 0, yTop - 0.03 - i * 0.032, 0);
    l.rotation.y = i % 2 ? Math.PI / 2 : 0;
    g.add(l);
  }
  g
    .add(
      mesh(
        lathe(
          [
            [0, 0],
            [0.06, 0],
            [0.05, 0.02],
            [0.012, 0.04],
            [0, 0.04],
          ],
          24,
        ),
        metal,
        0,
        yTop - 0.04,
        0,
      ),
    )
    .children.at(-1).rotation.x = Math.PI;
  // central column
  g.add(
    mesh(
      lathe(
        [
          [0, -0.2],
          [0.03, -0.19],
          [0.05, -0.15],
          [0.025, -0.1],
          [0.022, 0.0],
          [0.045, 0.04],
          [0.02, 0.09],
          [0.016, 0.2],
          [0, 0.22],
        ],
        32,
      ),
      metal,
      0,
      cy,
      0,
    ),
  );
  g.add(mesh(new THREE.SphereGeometry(0.06, 32, 20), crystal, 0, cy - 0.05, 0, { cast: false }));
  // bow on top (polka ribbon like the collage)
  const bow = group(g, 0, cy + 0.24, 0.015);
  bow.add(mesh(new THREE.SphereGeometry(0.018, 12, 10), ribbonMat));
  for (const k of [-1, 1]) {
    const lp = mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 18), ribbonMat, k * 0.035, 0, 0);
    lp.scale.set(1, 0.6, 0.45);
    bow.add(lp);
    const tl = mesh(rbox(0.018, 0.07, 0.004, 0.002), ribbonMat, k * 0.014, -0.045, 0);
    tl.rotation.z = k * 0.3;
    bow.add(tl);
  }
  // six S-curved arms with candle bulbs and hanging crystals
  const arms = 6,
    R = 0.3,
    bulbs = [];
  const flameM = basic(0xffffff);
  flameM.color.setRGB(2.6, 2.42, 2.2);
  const drop = lathe(
    [
      [0, 0],
      [0.012, -0.012],
      [0.016, -0.03],
      [0.01, -0.05],
      [0, -0.062],
    ],
    6,
  );
  const bead = new THREE.SphereGeometry(0.007, 8, 6);
  const beadsIM = new THREE.InstancedMesh(bead, crystal, arms * 14 + arms * 3),
    m4 = new THREE.Matrix4();
  let bi = 0;
  const tip = (a) => V(Math.cos(a) * R, cy + 0.02, Math.sin(a) * R);
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * Math.PI * 2;
    const c = new THREE.CatmullRomCurve3([
      V(Math.cos(a) * 0.03, cy - 0.12, Math.sin(a) * 0.03),
      V(Math.cos(a) * 0.16, cy - 0.17, Math.sin(a) * 0.16),
      V(Math.cos(a) * 0.27, cy - 0.1, Math.sin(a) * 0.27),
      tip(a).add(V(0, -0.03, 0)),
    ]);
    g.add(mesh(new THREE.TubeGeometry(c, 24, 0.008, 8), metal));
    const t0 = tip(a);
    g.add(
      mesh(
        lathe(
          [
            [0, 0],
            [0.038, 0.005],
            [0.042, 0.015],
            [0.012, 0.012],
          ],
          24,
        ),
        metal,
        t0.x,
        t0.y - 0.03,
        t0.z,
      ),
    );
    g.add(
      mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.06, 12),
        std('#fbf6ec', { roughness: 0.5 }),
        t0.x,
        t0.y + 0.015,
        t0.z,
      ),
    );
    const b = mesh(
      lathe(
        [
          [0, 0],
          [0.012, 0.012],
          [0.008, 0.035],
          [0, 0.05],
        ],
        12,
      ),
      flameM,
      t0.x,
      t0.y + 0.045,
      t0.z,
      { cast: false },
    );
    g.add(b);
    bulbs.push(b);
    // prism drops under each cup
    g.add(mesh(drop, crystal, t0.x, t0.y - 0.06, t0.z, { cast: false }));
    for (let k = 0; k < 3; k++) {
      m4.makeTranslation(t0.x, t0.y - 0.04 - k * 0.012, t0.z);
      beadsIM.setMatrixAt(bi++, m4);
    }
    // bead swag to the next arm, with two prisms hanging from it
    const t1 = tip(a + (Math.PI * 2) / arms);
    for (let k = 1; k <= 14; k++) {
      const u = k / 15,
        q = t0.clone().lerp(t1, u);
      q.y -= Math.sin(u * Math.PI) * 0.09 + 0.03;
      m4.makeTranslation(q.x, q.y, q.z);
      beadsIM.setMatrixAt(bi++, m4);
      if (k === 5 || k === 10) {
        const pd = mesh(drop, crystal, q.x, q.y - 0.008, q.z, { cast: false });
        pd.scale.setScalar(0.75);
        g.add(pd);
        sparkles.push(V(q.x, q.y - 0.03, q.z));
      }
    }
    sparkles.push(V(t0.x, t0.y - 0.09, t0.z));
  }
  beadsIM.count = bi;
  g.add(beadsIM);
  // lower tier of long crystals
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const d2 = mesh(drop, crystal, Math.cos(a) * 0.1, cy - 0.16, Math.sin(a) * 0.1, { cast: false });
    d2.scale.set(0.8, 1.4, 0.8);
    g.add(d2);
  }
  // a ring of small drops under the column collar
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const d3 = mesh(drop, crystal, Math.cos(a) * 0.05, cy + 0.03, Math.sin(a) * 0.05, { cast: false });
    d3.scale.setScalar(0.6);
    g.add(d3);
  }
  // twinkles: tiny star sprites that catch the light on the crystals
  const sc = canvas(64, 64),
    sg = sc.getContext('2d');
  const rg = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.15, 'rgba(255,250,240,.9)');
  rg.addColorStop(1, 'rgba(255,250,240,0)');
  sg.fillStyle = rg;
  sg.fillRect(0, 0, 64, 64);
  sg.fillStyle = 'rgba(255,255,255,.9)';
  sg.fillRect(31, 2, 2, 60);
  sg.fillRect(2, 31, 60, 2);
  const stex = tex(sc),
    tw = [];
  for (const pos of sparkles) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: stex,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        color: new THREE.Color(2.2, 2.1, 2.0),
      }),
    );
    sp.position.copy(pos);
    sp.scale.setScalar(0.05);
    g.add(sp);
    tw.push({ sp, ph: Math.random() * 6, sp0: 0.6 + Math.random() * 1.2 });
  }
  const light = new THREE.PointLight(0xffeadb, 2.3, 6, 2);
  light.position.set(0, cy - 0.05, 0);
  g.add(light);
  // slow, soft glints — no blinking
  const twinkle = (t) => {
    for (const s of tw) {
      const v = 0.5 + 0.5 * Math.sin(t * 0.6 * s.sp0 + s.ph);
      s.sp.material.opacity = 0.18 + 0.22 * v;
      s.sp.scale.setScalar(0.035);
    }
  };
  return { group: g, bulbs, light, twinkle, bottomY: cy - 0.25 };
}

// ---------------------------------------------------------------- disco ball with tiles
export function discoBall(p, parent, x, y, z, ceiling) {
  const g = group(parent, x, 0, z);
  g.userData.drop = true;
  g.add(
    mesh(
      new THREE.CylinderGeometry(0.003, 0.003, ceiling - y - 0.17, 4),
      std('#dddddd'),
      0,
      (ceiling + y + 0.17) / 2,
      0,
      { cast: false },
    ),
  );
  const c = canvas(512, 256),
    cg = c.getContext('2d');
  cg.fillStyle = '#e8f6f2';
  cg.fillRect(0, 0, 512, 256);
  cg.fillStyle = '#5e6a68';
  for (let x2 = 0; x2 < 512; x2 += 512 / 48) cg.fillRect(x2, 0, 1.5, 256);
  for (let y2 = 0; y2 < 256; y2 += 256 / 26) cg.fillRect(0, y2, 512, 1.5);
  const ball = mesh(
    new THREE.SphereGeometry(0.17, 48, 26),
    std(0xffffff, { map: tex(c), metalness: 1, roughness: 0.05, flatShading: true, envMapIntensity: 2.4 }),
    0,
    y,
    0,
  );
  g.add(ball);
  g.add(mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.02, 12), chrome(), 0, y + 0.175, 0));
  return ball;
}
