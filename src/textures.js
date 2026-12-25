// Canvas-painted textures: lace, wallpaper, floor, outside light, and all the
// printed café goods (banner, menu, sleeves, photocards, polaroids, notes).
import { canvas, tex, rnd } from './util.js';

export const SCRIPT = '"Princess Sofia", "PingFang SC", "Microsoft YaHei", cursive';
export const AFTERGLOW = '"Afterglow", "Princess Sofia", cursive';
export const CN = '-apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';

// white-on-black lace, for alphaMap: sheer base + rosettes + dotted net + scalloped hem
export function laceAlpha(w = 512, h = 1024, { hem = true, base = 70 } = {}) {
  const c = canvas(w, h),
    g = c.getContext('2d');
  g.fillStyle = `rgb(${base},${base},${base})`;
  g.fillRect(0, 0, w, h);
  const cell = 64;
  g.fillStyle = '#fff';
  g.strokeStyle = '#fff';
  for (let y = 0; y < h + cell; y += cell) {
    for (let x = 0; x < w + cell; x += cell) {
      const ox = ((Math.floor(y / cell) % 2) * cell) / 2;
      const cx = x + ox,
        cy = y;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        g.beginPath();
        g.arc(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 4.2, 0, 7);
        g.fill();
      }
      g.beginPath();
      g.arc(cx, cy, 3.4, 0, 7);
      g.fill();
      g.lineWidth = 1.6;
      for (const [dx, dy] of [
        [1, 1],
        [-1, 1],
      ]) {
        for (let i = 2; i < 7; i++) {
          g.beginPath();
          g.arc(cx + dx * i * 4.6, cy + dy * i * 4.6, 1.3, 0, 7);
          g.fill();
        }
      }
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(cx + cell / 4, cy + cell / 2, 6, 3, 0.6, 0, 7);
      g.stroke();
    }
  }
  if (hem) {
    g.fillStyle = '#000';
    g.fillRect(0, h - 20, w, 20);
    g.fillStyle = '#fff';
    for (let x = 0; x < w; x += 24) {
      g.beginPath();
      g.arc(x + 12, h - 30, 12, 0, Math.PI);
      g.fill();
    }
    for (let x = 0; x < w; x += 24) {
      g.fillStyle = '#000';
      g.beginPath();
      g.arc(x + 12, h - 30, 4, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
    }
  }
  return tex(c, { srgb: false });
}

// striped wallpaper with tiny florets
export function wallpaper(p) {
  const c = canvas(256, 256),
    g = c.getContext('2d'),
    R = rnd(4);
  g.fillStyle = p.wall;
  g.fillRect(0, 0, 256, 256);
  if (p.wallpaper === 'christmas') {
    // Tiny gilded snowflakes on cranberry paper: a cozy, hand-printed holiday wallpaper.
    g.strokeStyle = p.wallLine;
    g.fillStyle = p.wallLine;
    g.lineCap = 'round';
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const x = 32 + col * 64 + (row % 2) * 32;
        const y = 32 + row * 64;
        g.save();
        g.translate(x % 256, y);
        g.globalAlpha = 0.72;
        g.lineWidth = 1.8;
        for (let k = 0; k < 6; k++) {
          g.save();
          g.rotate((k * Math.PI) / 3);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, -8);
          g.moveTo(0, -4.2);
          g.lineTo(-2.2, -6.2);
          g.moveTo(0, -4.2);
          g.lineTo(2.2, -6.2);
          g.stroke();
          g.restore();
        }
        g.globalAlpha = 0.9;
        g.beginPath();
        g.arc(0, 0, 1.65, 0, 7);
        g.fill();
        g.restore();
      }
    }
    g.globalAlpha = 1;
  } else if (p.wallpaper === 'pinstripe') {
    // thin dark pinstripes like the bedding reference, a lighter hairline between
    for (let x = 0; x < 256; x += 16) {
      g.fillStyle = p.wallLine;
      g.globalAlpha = 0.55;
      g.fillRect(x, 0, 2, 256);
    }
    g.globalAlpha = 0.5;
    g.fillStyle = '#ffffff';
    for (let x = 8; x < 256; x += 16) g.fillRect(x, 0, 1, 256);
    g.globalAlpha = 1;
  } else if (p.wallpaper === 'polka') {
    for (let y = 0; y < 256; y += 64)
      for (let x = 0; x < 256; x += 64) {
        for (const [dx, dy] of [
          [16, 16],
          [48, 48],
        ]) {
          g.fillStyle = p.wallLine;
          g.beginPath();
          g.arc(x + dx, y + dy, 5, 0, 7);
          g.fill();
        }
      }
  } else {
    g.fillStyle = p.wallLine;
    g.globalAlpha = 0.38;
    for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 26, 256);
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,.55)';
    for (let x = 0; x < 256; x += 64) g.fillRect(x + 26, 0, 2, 256);
    for (let y = 16; y < 256; y += 64)
      for (let x = 45; x < 256; x += 64) {
        const yy = y + ((x / 64) % 2) * 32;
        g.fillStyle = 'rgba(255,255,255,.9)';
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          g.beginPath();
          g.arc(x + Math.cos(a) * 3.5, yy + Math.sin(a) * 3.5, 2.4, 0, 7);
          g.fill();
        }
        g.fillStyle = p.soft;
        g.beginPath();
        g.arc(x, yy, 1.8, 0, 7);
        g.fill();
      }
  }
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(90,110,100,${R() * 0.05})`;
    g.fillRect(R() * 256, R() * 256, 2, 2);
  }
  return c;
}

export function floorTiles(p) {
  const n = 8,
    s = 128,
    c = canvas(n * s, n * s),
    g = c.getContext('2d');
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? p.floorA : p.floorB;
      g.fillRect(i * s, j * s, s, s);
    }
  const R = rnd(9);
  for (let k = 0; k < 2200; k++) {
    g.fillStyle = `rgba(80,120,110,${R() * 0.04})`;
    g.fillRect(R() * c.width, R() * c.height, 1 + R() * 3, 1 + R() * 3);
  }
  g.strokeStyle = 'rgba(150,180,172,.9)';
  g.lineWidth = 3;
  for (let i = 0; i <= n; i++) {
    g.beginPath();
    g.moveTo(i * s, 0);
    g.lineTo(i * s, c.height);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i * s);
    g.lineTo(c.width, i * s);
    g.stroke();
  }
  return c;
}

// slightly rough/polished variation for the floor
export function floorRough() {
  const c = canvas(256, 256),
    g = c.getContext('2d'),
    R = rnd(3);
  g.fillStyle = 'rgb(90,90,90)';
  g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 900; k++) {
    const v = 70 + R() * 80;
    g.fillStyle = `rgba(${v},${v},${v},.5)`;
    g.fillRect(R() * 256, R() * 256, 4 + R() * 20, 2 + R() * 6);
  }
  g.strokeStyle = 'rgb(200,200,200)';
  g.lineWidth = 3;
  for (let i = 0; i <= 2; i++) {
    g.beginPath();
    g.moveTo(i * 128, 0);
    g.lineTo(i * 128, 256);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i * 128);
    g.lineTo(256, i * 128);
    g.stroke();
  }
  return c;
}

// bright garden seen through the lace (over-exposed on purpose)
export function outside(p) {
  const c = canvas(512, 512),
    g = c.getContext('2d'),
    R = rnd(12);
  if (p?.extras?.christmas) {
    // Snow-light beyond the lace: icy daylight, soft pine silhouettes and drifting flakes.
    const sky = g.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#f8fdff');
    sky.addColorStop(0.52, '#e5f3f1');
    sky.addColorStop(1, '#c5ded7');
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9; i++) {
      const x = 25 + i * 61;
      const h = 150 + ((i * 47) % 120);
      g.fillStyle = `rgba(${37 + (i % 3) * 8},${94 + (i % 4) * 9},${78 + (i % 3) * 7},${0.11 + (i % 3) * 0.035})`;
      for (let tier = 0; tier < 3; tier++) {
        const w = 54 - tier * 13;
        g.beginPath();
        g.moveTo(x, 505 - h - tier * 34);
        g.lineTo(x - w, 505 - tier * 35);
        g.lineTo(x + w, 505 - tier * 35);
        g.closePath();
        g.fill();
      }
    }
    g.filter = 'blur(12px)';
    g.fillStyle = 'rgba(255,255,255,.65)';
    for (let i = 0; i < 18; i++) g.fillRect(0, 390 + R() * 110, 512, 12 + R() * 24);
    g.filter = 'none';
    for (let i = 0; i < 54; i++) {
      g.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.65})`;
      g.beginPath();
      g.arc(R() * 512, R() * 430, 0.8 + R() * 2.1, 0, 7);
      g.fill();
    }
    return tex(c);
  }
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.55, '#f1f8f4');
  gr.addColorStop(1, '#d3e8dc');
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 512);
  g.filter = 'blur(14px)';
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(${140 + R() * 50},${185 + R() * 40},${150 + R() * 40},${0.25 + R() * 0.3})`;
    g.beginPath();
    g.ellipse(R() * 512, 300 + R() * 220, 40 + R() * 90, 30 + R() * 70, 0, 0, 7);
    g.fill();
  }
  g.filter = 'none';
  return tex(c);
}

function portrait(g, x, y, w, h, hues, seed = 1) {
  const R = rnd(seed);
  const gr = g.createLinearGradient(x, y, x + w, y + h);
  gr.addColorStop(0, hues[0]);
  gr.addColorStop(1, hues[1]);
  g.fillStyle = gr;
  g.fillRect(x, y, w, h);
  // soft light leak
  const lk = g.createRadialGradient(x + w * 0.8, y + h * 0.15, 0, x + w * 0.8, y + h * 0.15, w * 0.7);
  lk.addColorStop(0, 'rgba(255,255,255,.7)');
  lk.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = lk;
  g.fillRect(x, y, w, h);
  // hair + head + shoulders
  const cx = x + w * (0.46 + R() * 0.08),
    hy = y + h * 0.42,
    hr = w * 0.17;
  g.fillStyle = 'rgba(70,60,70,.55)';
  g.beginPath();
  g.ellipse(cx, hy + hr * 0.25, hr * 1.25, hr * 1.55, 0, 0, 7);
  g.fill();
  g.fillStyle = 'rgba(255,236,226,.95)';
  g.beginPath();
  g.ellipse(cx, hy + hr * 0.1, hr * 0.82, hr * 0.98, 0, 0, 7);
  g.fill();
  g.fillStyle = 'rgba(70,60,70,.6)';
  g.beginPath();
  g.ellipse(cx, hy - hr * 0.55, hr * 0.95, hr * 0.55, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)';
  g.beginPath();
  g.moveTo(x + w * 0.12, y + h);
  g.quadraticCurveTo(cx, hy + hr * 1.3, x + w * 0.88, y + h);
  g.fill();
  g.fillStyle = 'rgba(240,150,160,.35)';
  g.beginPath();
  g.arc(cx - hr * 0.42, hy + hr * 0.3, hr * 0.16, 0, 7);
  g.arc(cx + hr * 0.42, hy + hr * 0.3, hr * 0.16, 0, 7);
  g.fill();
}

const HUES = [
  ['#cdeff3', '#f6d3e2'],
  ['#dfe7ff', '#cff2e8'],
  ['#ffe3ec', '#d8f1f4'],
  ['#fff4d6', '#cfe9f5'],
  ['#e9ddff', '#d5f5ec'],
  ['#d6f3ee', '#ffd9e4'],
];

const PH = () => window.Photos,
  CT = () => window.CONTENT;
const slotOf = (value) => {
  if (typeof value === 'string') return value;
  const cards = CT().cards;
  return cards.length ? cards[value % cards.length]?.photo : null;
};
function blankCardCanvas(w, h) {
  const c = canvas(w, h),
    g = c.getContext('2d');
  g.fillStyle = '#fff8e7';
  g.fillRect(0, 0, w, h);
  const cell = Math.max(14, Math.round(w / 10)),
    radius = Math.max(1.2, cell * 0.09);
  g.fillStyle = 'rgba(216,174,88,.5)';
  for (let y = cell / 2; y < h; y += cell)
    for (let x = cell / 2; x < w; x += cell) {
      g.beginPath();
      g.arc(x, y, radius, 0, 7);
      g.fill();
    }
  g.strokeStyle = '#d8ae58';
  g.lineWidth = Math.max(2, w * 0.014);
  g.strokeRect(g.lineWidth, g.lineWidth, w - g.lineWidth * 2, h - g.lineWidth * 2);
  return c;
}
export function photo(w, h, i = 0, label = '') {
  const slot = slotOf(i);
  return PH() && slot && CT().photos?.[slot] ? PH().canvas(slot, w, h) : blankCardCanvas(w, h);
}

export function polaroid(photoSlot) {
  const c = canvas(360, 288),
    g = c.getContext('2d');
  g.fillStyle = '#fdfdfb';
  g.fillRect(0, 0, 360, 288);
  PH().draw(g, photoSlot, 16, 16, 328, 218);
  return tex(c);
}

export function angelPhoto() {
  const c = canvas(400, 480),
    g = c.getContext('2d');
  PH().draw(g, 'hero', 0, 0, 400, 480);
  const v = g.createRadialGradient(200, 240, 150, 200, 240, 300);
  v.addColorStop(0, 'rgba(255,255,255,0)');
  v.addColorStop(1, 'rgba(255,255,255,.75)');
  g.fillStyle = v;
  g.fillRect(0, 0, 400, 480);
  return tex(c);
}

// glowing neon script, drawn as coloured glow + white-hot core
export function neon(text, color, w = 1024, h = 256) {
  const c = canvas(w, h),
    g = c.getContext('2d');
  let fs = h * 0.62;
  g.font = `${fs}px ${SCRIPT}`;
  while (g.measureText(text).width > w * 0.92 && fs > 20) {
    fs -= 4;
    g.font = `${fs}px ${SCRIPT}`;
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.shadowColor = color;
  g.shadowBlur = 28;
  g.strokeStyle = color;
  g.lineWidth = 10;
  g.strokeText(text, w / 2, h * 0.55);
  g.shadowBlur = 10;
  g.lineWidth = 6;
  g.strokeText(text, w / 2, h * 0.55);
  g.shadowBlur = 0;
  g.strokeStyle = '#fff';
  g.lineWidth = 2.6;
  g.strokeText(text, w / 2, h * 0.55);
  return tex(c);
}

// fabric banner 현수막: photo + name + date
export function banner(p, name, date) {
  const c = canvas(1200, 400),
    g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 1200, 0);
  gr.addColorStop(0, p.soft2);
  gr.addColorStop(1, '#ffffff');
  g.fillStyle = gr;
  g.fillRect(0, 0, 1200, 400);
  PH().draw(g, CT().photos.banner ? 'banner' : 'hero', 30, 30, 300, 340);
  g.strokeStyle = '#fff';
  g.lineWidth = 10;
  g.strokeRect(30, 30, 300, 340);
  g.fillStyle = p.accent;
  g.font = `140px ${p.extras?.christmas ? AFTERGLOW : SCRIPT}`;
  g.textAlign = 'center';
  g.fillText(p.extras?.christmas ? 'Merry Christmas' : `Happy ${name} Day`, 760, 200, 780);
  g.font = `600 34px ${CN}`;
  g.fillStyle = p.accentDeep;
  g.fillText(p.extras?.christmas ? 'MERRY CHRISTMAS TO TEETEEPOR' : `${date}  ·  ${CT().cafe.toUpperCase()}  ·  生日快乐`, 760, 290, 780);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = i % 2 ? p.accent : p.aqua;
    g.beginPath();
    g.arc(380 + Math.random() * 790, 40 + Math.random() * 330, 2 + Math.random() * 3, 0, 7);
    g.fill();
  }
  g.fillStyle = p.accent;
  g.fillRect(0, 0, 1200, 14);
  g.fillRect(0, 386, 1200, 14);
  return tex(c);
}

export function menuBoard(p, name) {
  const c = canvas(512, 720),
    g = c.getContext('2d');
  const xmas = Boolean(p.extras?.christmas);
  g.fillStyle = xmas ? '#123f34' : '#2f3b37';
  g.fillRect(0, 0, 512, 720);
  const R = rnd(5);
  for (let i = 0; i < 600; i++) {
    g.fillStyle = `rgba(255,255,255,${R() * 0.05})`;
    g.fillRect(R() * 512, R() * 720, 6 + R() * 30, 1 + R() * 3);
  }
  g.textAlign = 'center';
  g.fillStyle = xmas ? '#ffe7a3' : '#f4fbf9';
  g.font = `74px ${SCRIPT}`;
  g.fillText('Menu', 256, 100);
  g.font = `500 22px ${CN}`;
  g.fillStyle = xmas ? '#f6d77e' : '#bfeee6';
  g.fillText(xmas ? `${name} · Christmas Birthday Menu` : `${name} 生日限定`, 256, 140, 446);
  const items = xmas
    ? [
        [`${name} Cocoa`, 'warm cocoa · toasted marshmallows'],
        ['Spiced Cider', 'apple · cinnamon · clove'],
        ['Snowflake Latte', 'vanilla · steamed milk'],
        ['Christmas Cake', 'one wish per slice · for every table'],
      ]
    : [
        [`${name} Latte`, '薄荷拿铁'],
        ['Mint Choco Cream', '薄荷巧克力奶霜'],
        ['Wish Ade', '许愿气泡水'],
        ['Birthday Cake', '许愿蛋糕 · 每桌一块'],
      ];
  items.forEach(([en, zh], i) => {
    const y = 230 + i * 110;
    g.font = `48px ${SCRIPT}`;
    g.fillStyle = '#ffffff';
    g.fillText(en, 256, y, 446);
    g.font = `400 22px ${CN}`;
    g.fillStyle = xmas ? '#f8e7bb' : '#d8efe9';
    g.fillText(zh, 256, y + 34);
  });
  g.strokeStyle = xmas ? '#e8bd5c' : p.soft;
  g.lineWidth = 3;
  g.setLineDash([8, 8]);
  g.strokeRect(22, 22, 468, 676);
  g.font = `40px ${SCRIPT}`;
  g.fillStyle = xmas ? '#e8bd5c' : p.soft;
  g.fillText(xmas ? '✦  ♥  ✦' : '♡ ♡ ♡', 256, 680);
  return tex(c);
}

export function sleeve(p, name) {
  const c = canvas(512, 128),
    g = c.getContext('2d');
  g.fillStyle = p.accent;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 10, 512, 4);
  g.fillRect(0, 114, 512, 4);
  g.font = `66px ${SCRIPT}`;
  g.textAlign = 'center';
  g.fillStyle = '#ffffff';
  g.fillText(name, 128, 84, 230);
  g.fillText(name, 384, 84, 230);
  g.fillStyle = p.soft;
  for (let x = 20; x < 512; x += 64) {
    g.beginPath();
    g.arc(x + (236 % 64), 64, 4, 0, 7);
    g.fill();
  }
  return tex(c);
}

export function photocard(i, name) {
  const slot = slotOf(i);
  if (!(PH() && slot && CT().photos?.[slot])) return tex(blankCardCanvas(220, 320));
  const c = canvas(220, 320),
    g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 220, 320);
  PH().draw(g, slot, 8, 8, 204, 304);
  g.font = `40px ${SCRIPT}`;
  g.fillStyle = '#fff';
  g.shadowColor = 'rgba(0,0,0,.25)';
  g.shadowBlur = 6;
  g.fillText(name, 18, 296, 184);
  return tex(c);
}

export function stickyBoard(p) {
  const c = canvas(640, 800),
    g = c.getContext('2d'),
    R = rnd(8);
  g.fillStyle = '#e4cfa9';
  g.fillRect(0, 0, 640, 800);
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = `rgba(${120 + R() * 60},${90 + R() * 40},${50},${R() * 0.25})`;
    g.fillRect(R() * 640, R() * 800, 2, 2);
  }
  g.font = `64px ${SCRIPT}`;
  g.fillStyle = p.accentDeep;
  g.textAlign = 'center';
  g.fillText('guest book', 320, 84);
  const cols = ['#fff6b8', p.soft, '#c9f1f4', '#e6dcff', '#ffffff', p.soft2];
  const notes = CT().guestbook;
  const columns = Math.max(1, Math.ceil(Math.sqrt(notes.length / 2)));
  const cellW = 600 / columns,
    cellH = 660 / Math.max(1, Math.ceil(notes.length / columns));
  const scale = Math.min(cellW / 270, cellH / 155);
  notes.forEach(({ from, text }, i) => {
    const x = 20 + ((i % columns) + 0.5) * cellW,
      y = 112 + (Math.floor(i / columns) + 0.5) * cellH;
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.rotate((R() - 0.5) * 0.08);
    g.shadowColor = 'rgba(0,0,0,.2)';
    g.shadowBlur = 8;
    g.shadowOffsetY = 3;
    g.fillStyle = cols[i % cols.length];
    g.fillRect(-118, -62, 236, 124);
    g.shadowColor = 'transparent';
    g.fillStyle = i % 3 ? p.accent : p.aqua;
    g.beginPath();
    g.arc(0, -51, 5, 0, 7);
    g.fill();
    g.textAlign = 'left';
    g.fillStyle = '#465752';
    g.font = `600 26px ${CN}`;
    g.fillText(from, -99, -14, 198);
    const firstSentence = text.trim().match(/^[^。！？\n]*[。！？]?/u)[0];
    const chars = Array.from(firstSentence);
    const excerpt = chars.length > 20 ? chars.slice(0, 19).concat('…') : chars;
    g.font = `20px "Cafe WenKai", "Kaiti SC", ${CN}`;
    g.fillText(excerpt.slice(0, 10).join(''), -99, 17, 198);
    g.fillText(excerpt.slice(10).join(''), -99, 43, 198);
    g.restore();
  });
  return tex(c);
}

export function decal(text, w = 1024, h = 256) {
  const c = canvas(w, h),
    g = c.getContext('2d');
  g.font = `${h * 0.55}px ${SCRIPT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255,255,255,.95)';
  g.shadowColor = 'rgba(255,255,255,.8)';
  g.shadowBlur = 6;
  g.fillText(text, w / 2, h / 2, w * 0.94);
  return tex(c);
}

// Printed in the browser's font, so a nickname can contain Han characters or emoji.
export function foilName(word, p) {
  const c = canvas(1, 192);
  const g = c.getContext('2d');
  const font = `700 138px ${CN}`;
  g.font = font;
  c.width = Math.min(2048, Math.ceil(g.measureText(word).width) + 32);
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const shine = g.createLinearGradient(0, 28, 0, 160);
  shine.addColorStop(0, '#fff');
  shine.addColorStop(0.32, p.foil);
  shine.addColorStop(0.52, '#fff');
  shine.addColorStop(0.57, p.accentDeep);
  shine.addColorStop(1, p.foil);
  g.lineWidth = 3;
  g.strokeStyle = p.accentDeep;
  g.strokeText(word, c.width / 2, 99, c.width - 18);
  g.fillStyle = shine;
  g.fillText(word, c.width / 2, 99, c.width - 18);
  return tex(c);
}

export function letterFlag(ch, bg, fg) {
  const c = canvas(128, 160),
    g = c.getContext('2d');
  g.fillStyle = bg;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(128, 0);
  g.lineTo(64, 160);
  g.closePath();
  g.fill();
  g.font = `700 54px Georgia, serif`;
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.fillText(ch, 64, 70);
  return tex(c);
}

export function boardSign(p, title, sub) {
  const c = canvas(512, 300),
    g = c.getContext('2d');
  g.fillStyle = '#fffdf9';
  g.fillRect(0, 0, 512, 300);
  g.strokeStyle = p.accent;
  g.lineWidth = 8;
  g.strokeRect(14, 14, 484, 272);
  g.font = `86px ${SCRIPT}`;
  g.fillStyle = p.accent;
  g.textAlign = 'center';
  g.fillText(title, 256, 150);
  g.font = `500 26px ${CN}`;
  g.fillStyle = '#5b6766';
  g.fillText(sub, 256, 220);
  return tex(c);
}

// TV slideshow frame: drawn every few seconds
export function slideCanvas() {
  return canvas(512, 384);
}
export function drawSlide(c, i, name) {
  const g = c.getContext('2d');
  const frames = CT().film.frames;
  const index = frames.length ? i % frames.length : 0;
  PH().draw(g, frames[index]?.photo || 'film', 0, 0, 512, 384);
  g.fillStyle = 'rgba(0,0,0,.25)';
  g.fillRect(0, 330, 512, 54);
  g.font = `34px ${SCRIPT}`;
  g.fillStyle = '#fff';
  g.textAlign = 'left';
  g.fillText(`${name} · memory ${index + 1}`, 20, 368, 472);
  g.fillStyle = '#ff4d6d';
  g.beginPath();
  g.arc(486, 26, 9, 0, 7);
  g.fill();
  g.font = `600 16px ${CN}`;
  g.fillStyle = '#fff';
  g.fillText('REC', 432, 32);
}
