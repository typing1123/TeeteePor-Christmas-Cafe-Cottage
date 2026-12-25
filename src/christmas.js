// Hand-built holiday dressing for TeeteePor's Christmas cottage. Everything is
// procedural geometry, so the theme adds no external models or network assets.
import * as THREE from 'three';
import { mesh, rbox, std, phys, basic, group, V, canvas, tex } from './util.js';
import { buildBokBear } from './bokbear.js';

const coarse = () => matchMedia('(pointer: coarse)').matches;

function wreath(p, radius = 0.245) {
  const g = new THREE.Group();
  const low = coarse();
  const greens = [std('#154c3b', { roughness: 0.82 }), std('#247058', { roughness: 0.78 }), std('#2c8064', { roughness: 0.74 })];
  g.add(mesh(new THREE.TorusGeometry(radius, 0.052, 10, low ? 28 : 44), greens[0]));

  // Overlapping, slightly fanned pine needles give the ring a full, hand-tied silhouette.
  const needle = new THREE.ConeGeometry(0.036, 0.13, 6);
  const count = low ? 30 : 42;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const rr = radius + 0.04 + (i % 3) * 0.008;
    const leaf = mesh(needle, greens[1 + (i % 3 === 0 ? 1 : 0)], Math.cos(a) * rr, Math.sin(a) * rr, 0.018 + (i % 2) * 0.018);
    leaf.rotation.z = a - Math.PI / 2 + (i % 2 ? 0.24 : -0.24);
    leaf.scale.set(0.86, 0.9 + (i % 3) * 0.08, 0.62);
    g.add(leaf);
  }

  // Glossy cranberry clusters tucked into the greenery.
  const berryGeo = new THREE.SphereGeometry(0.025, low ? 7 : 11, low ? 5 : 8);
  const berry = phys('#c52239', { roughness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.16 });
  for (const a of [0.32, 1.12, 1.92, 2.74, 3.72, 4.62, 5.5]) {
    for (let k = 0; k < 3; k++) {
      const aa = a + (k - 1) * 0.09;
      g.add(mesh(berryGeo, berry, Math.cos(aa) * (radius + 0.018 + (k === 1 ? 0.013 : 0)), Math.sin(aa) * (radius + 0.018) + (k - 1) * 0.018, 0.083));
    }
  }

  // A velvet-ribbon bow and trailing tails at the bottom.
  const red = phys(p.accent, { roughness: 0.37, sheen: 0.45, sheenColor: new THREE.Color('#ffb6a8') });
  const bow = group(g, 0, -radius - 0.012, 0.112);
  for (const s of [-1, 1]) {
    const loop = mesh(new THREE.TorusGeometry(0.068, 0.023, 9, 22), red, s * 0.056, 0.005, 0);
    loop.scale.set(1.12, 0.68, 0.48);
    loop.rotation.z = s * 0.32;
    bow.add(loop);
    const tail = mesh(rbox(0.046, 0.18, 0.018, 0.008), red, s * 0.05, -0.094, -0.002);
    tail.rotation.z = s * 0.31;
    bow.add(tail);
  }
  bow.add(mesh(new THREE.SphereGeometry(0.035, 12, 9), red, 0, 0.006, 0.019));
  bow.add(mesh(new THREE.SphereGeometry(0.012, 10, 8), std(p.soft, { metalness: 0.65, roughness: 0.24 }), 0, 0.006, 0.052));
  return g;
}

function gift(p, parent, x, z, w, h, d, wrap, ribbon, ry = 0) {
  const g = group(parent, x, 0, z, ry);
  const boxMat = phys(wrap, { roughness: 0.48, sheen: 0.3 });
  const ribbonMat = phys(ribbon, { roughness: 0.3, metalness: ribbon === '#efc65d' ? 0.45 : 0.08, clearcoat: 0.55 });
  g.add(mesh(rbox(w, h, d, 0.018), boxMat, 0, h / 2, 0));
  // Two slim cross-bands make the ribbon visible on the front, back and lid.
  g.add(mesh(rbox(w + 0.012, h + 0.01, 0.042, 0.006), ribbonMat, 0, h / 2, 0));
  g.add(mesh(rbox(0.042, h + 0.014, d + 0.012, 0.006), ribbonMat, 0, h / 2, 0));
  const bow = group(g, 0, h + 0.016, 0);
  for (const s of [-1, 1]) {
    const loop = mesh(new THREE.TorusGeometry(0.036, 0.014, 8, 16), ribbonMat, s * 0.031, 0.006, 0);
    loop.scale.set(1.1, 0.65, 0.75);
    loop.rotation.y = s * 0.42;
    bow.add(loop);
  }
  bow.add(mesh(new THREE.SphereGeometry(0.021, 10, 8), ribbonMat, 0, 0.006, 0));
  return g;
}

// Original illustrated idol photocards for the tree. These are placeholders in
// the template's flat-illustration style; real photos can replace them later.
function idolCardTexture(index) {
  const looks = [
    { bg: '#f5cdd4', outfit: '#a9223b', hair: '#2e2529', skin: '#f3bf9f', style: 'bob', accent: '#ffe39a' },
    { bg: '#cfe5eb', outfit: '#234d64', hair: '#4b332d', skin: '#efb894', style: 'buns', accent: '#f9d77e' },
    { bg: '#f6dca4', outfit: '#1f6a54', hair: '#9b5b43', skin: '#f6c5a6', style: 'long', accent: '#c9364d' },
    { bg: '#d7ebd9', outfit: '#7c2132', hair: '#252a32', skin: '#eeb595', style: 'short', accent: '#f5cd69' },
    { bg: '#e2d5ef', outfit: '#d09a38', hair: '#3f2b2c', skin: '#f2bea0', style: 'bun', accent: '#fff3bd' },
    { bg: '#f8d5c4', outfit: '#23604f', hair: '#332628', skin: '#f4c09d', style: 'bob', accent: '#f6cf6d' },
  ];
  const look = looks[index % looks.length];
  const c = canvas(192, 248);
  const g = c.getContext('2d');
  const round = (x, y, w, h, r) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  g.fillStyle = '#fffaf0';
  g.fillRect(0, 0, 192, 248);
  g.strokeStyle = '#d2a54c';
  g.lineWidth = 4;
  round(4, 4, 184, 240, 14);
  g.stroke();

  // Portrait window with a few tiny sparkles behind the idol.
  g.save();
  round(15, 15, 162, 172, 10);
  g.clip();
  g.fillStyle = look.bg;
  g.fillRect(15, 15, 162, 172);
  g.fillStyle = 'rgba(255,255,255,.48)';
  for (const [x, y, r] of [[38, 42, 2.3], [151, 62, 2], [43, 127, 1.8], [148, 139, 2.4], [127, 35, 1.5]]) {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }

  // Back hair shapes.
  g.fillStyle = look.hair;
  if (look.style === 'bob') {
    g.beginPath();
    g.ellipse(96, 101, 52, 58, 0, 0, 7);
    g.fill();
  } else if (look.style === 'buns') {
    g.beginPath();
    g.arc(59, 64, 20, 0, 7);
    g.arc(133, 64, 20, 0, 7);
    g.fill();
    g.beginPath();
    g.ellipse(96, 99, 48, 53, 0, 0, 7);
    g.fill();
  } else if (look.style === 'bun') {
    g.beginPath();
    g.arc(124, 56, 22, 0, 7);
    g.fill();
    g.beginPath();
    g.ellipse(96, 99, 48, 53, 0, 0, 7);
    g.fill();
  } else if (look.style === 'long') {
    round(49, 67, 94, 118, 44);
    g.fill();
  } else {
    g.beginPath();
    g.ellipse(96, 93, 47, 47, 0, 0, 7);
    g.fill();
  }

  // Shoulders and outfit.
  g.fillStyle = look.outfit;
  g.beginPath();
  g.moveTo(24, 190);
  g.quadraticCurveTo(39, 157, 78, 148);
  g.lineTo(114, 148);
  g.quadraticCurveTo(155, 158, 170, 190);
  g.closePath();
  g.fill();
  g.strokeStyle = '#39272b';
  g.lineWidth = 2.4;
  g.stroke();
  g.strokeStyle = look.accent;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(74, 151);
  g.quadraticCurveTo(96, 169, 118, 151);
  g.stroke();

  // Neck and ears.
  g.fillStyle = look.skin;
  g.strokeStyle = '#4a2e2d';
  g.lineWidth = 2.4;
  round(82, 123, 28, 34, 10);
  g.fill();
  g.stroke();
  for (const x of [59, 133]) {
    g.beginPath();
    g.ellipse(x, 105, 7, 10, 0, 0, 7);
    g.fill();
    g.stroke();
  }

  // Face.
  g.beginPath();
  g.ellipse(96, 100, 38, 44, 0, 0, 7);
  g.fillStyle = look.skin;
  g.fill();
  g.strokeStyle = '#4a2e2d';
  g.lineWidth = 2.4;
  g.stroke();

  // Side-swept fringe over the forehead.
  g.fillStyle = look.hair;
  g.beginPath();
  g.moveTo(59, 101);
  g.quadraticCurveTo(57, 64, 93, 56);
  g.quadraticCurveTo(132, 58, 135, 102);
  g.quadraticCurveTo(119, 83, 104, 76);
  g.quadraticCurveTo(94, 94, 59, 101);
  g.closePath();
  g.fill();
  if (look.style === 'long' || look.style === 'bob') {
    g.beginPath();
    g.moveTo(61, 99);
    g.quadraticCurveTo(51, 134, 66, 157);
    g.quadraticCurveTo(75, 127, 68, 103);
    g.fill();
  }
  g.strokeStyle = 'rgba(255,255,255,.18)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(78, 74);
  g.quadraticCurveTo(100, 62, 119, 78);
  g.stroke();

  // Bright eyes, blush and a small smile.
  g.fillStyle = '#2d2024';
  for (const x of [81, 111]) {
    g.beginPath();
    g.ellipse(x, 102, 4.2, 5.4, 0, 0, 7);
    g.fill();
  }
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(79.8, 100.2, 1.4, 0, 7);
  g.arc(109.8, 100.2, 1.4, 0, 7);
  g.fill();
  g.strokeStyle = '#6b3c38';
  g.lineWidth = 2;
  g.lineCap = 'round';
  for (const x of [81, 111]) {
    g.beginPath();
    g.moveTo(x - 7, 92);
    g.quadraticCurveTo(x, 89, x + 7, 92);
    g.stroke();
  }
  g.fillStyle = 'rgba(232,120,132,.38)';
  g.beginPath();
  g.ellipse(72, 114, 9, 5, 0, 0, 7);
  g.ellipse(120, 114, 9, 5, 0, 0, 7);
  g.fill();
  g.strokeStyle = '#a34e59';
  g.lineWidth = 2.3;
  g.beginPath();
  g.moveTo(88, 122);
  g.quadraticCurveTo(96, 130, 105, 122);
  g.stroke();

  // A tiny star hair clip or earring for each look.
  g.fillStyle = look.accent;
  g.beginPath();
  g.arc(128, 85, 4.2, 0, 7);
  g.fill();
  g.restore();

  // Gilded mark in the instant-photo border.
  g.fillStyle = '#c99636';
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? 4 : 9;
    const x = 96 + Math.cos(a) * rr;
    const y = 213 + Math.sin(a) * rr;
    k ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.closePath();
  g.fill();
  return tex(c);
}

const TREE_PHOTO_FILES = [
  'photos/christmas-polaroid-01.jpg',
  'photos/christmas-polaroid-02.jpg',
  'photos/christmas-polaroid-03.jpg',
  'photos/christmas-polaroid-04.jpg',
  'photos/christmas-polaroid-05.jpg',
];

// Frame any photo as a landscape, white-bordered instant print. Replacing
// one of the five source JPGs in photos/ is all that is needed to update the tree.
function instantPhotoTexture(image, p) {
  const W = 360,
    H = 288,
    pad = 16,
    photoW = W - pad * 2,
    photoH = 218;
  const c = canvas(W, H),
    g = c.getContext('2d');
  g.fillStyle = '#fffaf0';
  g.fillRect(0, 0, W, H);
  // Subtle paper tooth on the thick white border.
  let seed = 19;
  for (let i = 0; i < 680; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    g.fillStyle = `rgba(145,118,82,${(seed / 4294967296) * 0.055})`;
    g.fillRect((seed >>> 8) % W, (seed >>> 16) % H, 1.2, 1.2);
  }
  g.strokeStyle = '#e5d7ba';
  g.lineWidth = 2;
  g.strokeRect(1, 1, W - 2, H - 2);
  // Any source aspect is centre-cropped to a 3:2 landscape window without distortion.
  const scale = Math.max(photoW / image.naturalWidth, photoH / image.naturalHeight);
  const sw = photoW / scale,
    sh = photoH / scale;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, pad, pad, photoW, photoH);
  g.strokeStyle = 'rgba(114,73,40,.16)';
  g.lineWidth = 2;
  g.strokeRect(pad - 0.5, pad - 0.5, photoW + 1, photoH + 1);
  g.fillStyle = p.accentDeep || '#781524';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'italic 500 22px Georgia, serif';
  g.fillText('TeeteePor · XMAS', W / 2, H - 27, W - 36);
  return tex(c);
}

function hangIdolCards(tree, p) {
  // Five real photo files become white-bordered Polaroid charms on the boughs.
  // Rows from top to bottom: 01 alone, then 02–03, then a left-shifted 04–05.
  const cards = [
    [0.0, 1.13, 0.43, -1],
    [-0.2, 0.83, 0.43, -3],
    [0.2, 0.83, 0.43, 3],
    [0.14, 0.53, 0.43, 4],
    [-0.235, 0.53, 0.43, -4],
  ];
  const w = 0.252,
    h = 0.2016;
  // Transparent materials deliberately keep each charm out of the mobile
  // static-geometry batch, because every holder is animated after a tree tap.
  const gold = phys(p.soft, { metalness: 0.62, roughness: 0.26, transparent: true, opacity: 1 });
  const animations = [];
  cards.forEach(([x, y, z, tilt], i) => {
    const holder = group(tree, x, y, z, 0);
    // Keep the little prints nearly front-facing to the visitor while still
    // fanning slightly outward from the tree's centre line.
    holder.rotation.y = Math.atan2(x, z) * 0.26;
    holder.rotation.z = (tilt * Math.PI) / 180;
    const photoMat = std(0xfffaf0, { roughness: 0.44, metalness: 0.02, side: THREE.DoubleSide, transparent: true, opacity: 1 });
    holder.add(mesh(new THREE.PlaneGeometry(w, h), photoMat, 0, 0, 0, { cast: false }));
    // Gold clip and a hair-thin glossy hanger.
    holder.add(mesh(rbox(0.026, 0.013, 0.012, 0.004), gold, 0, h / 2 + 0.003, 0.008, { cast: false }));
    holder.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([V(0, h / 2 + 0.012, 0), V(0.004, h / 2 + 0.09, -0.012)]),
        new THREE.LineBasicMaterial({ color: p.soft, transparent: true, opacity: 0.95 }),
      ),
    );
    holder.add(mesh(new THREE.SphereGeometry(0.01, 8, 6), gold, 0.004, h / 2 + 0.09, -0.012, { cast: false }));
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const frame = instantPhotoTexture(img, p);
      photoMat.map = frame;
      photoMat.color.set('#ffffff');
      photoMat.needsUpdate = true;
    };
    img.onerror = () => console.warn('Christmas Polaroid photo missing:', TREE_PHOTO_FILES[i]);
    img.src = TREE_PHOTO_FILES[i];
    animations.push({ holder, x, y, z, yaw: holder.rotation.y, tilt: holder.rotation.z, phase: i * 0.72 });
  });
  return animations;
}

function christmasTree(p) {
  const low = coarse();
  // The tree now stands directly behind the cake table, so the birthday wish
  // happens beneath its branches and the card charms can be seen up close.
  const tree = group(null, 0.72, 0, -1.62, 0);
  const seg = low ? 14 : 28;

  // Red enamel cache-pot with a gilded lip and dark soil.
  const potMat = phys('#a82034', { roughness: 0.35, clearcoat: 0.65, clearcoatRoughness: 0.25 });
  const gold = std('#e4b64d', { metalness: 0.7, roughness: 0.25 });
  tree.add(mesh(new THREE.CylinderGeometry(0.185, 0.145, 0.22, seg), potMat, 0, 0.11, 0));
  tree.add(mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.035, seg), gold, 0, 0.213, 0));
  tree.add(mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.012, seg), std('#372a23', { roughness: 0.95 }), 0, 0.234, 0, { cast: false }));
  tree.add(mesh(new THREE.CylinderGeometry(0.042, 0.058, 0.23, low ? 8 : 14), std('#714532', { roughness: 0.9 }), 0, 0.315, 0));

  // Layered pine tiers in deep evergreen shades, softened by hundreds of
  // instanced needle tufts so the silhouette feels bushy rather than geometric.
  const tiers = [
    { r: 0.405, h: 0.65, y: 0.57, c: '#0d4032', light: '#145541' },
    { r: 0.335, h: 0.58, y: 0.805, c: '#11503e', light: '#1a624d' },
    { r: 0.265, h: 0.52, y: 1.03, c: '#155d48', light: '#20725a' },
    { r: 0.188, h: 0.44, y: 1.225, c: '#196a52', light: '#278267' },
  ];
  tiers.forEach((t) => {
    const m = mesh(new THREE.ConeGeometry(t.r, t.h, seg, low ? 1 : 3), std(t.c, { roughness: 0.8 }), 0, t.y, 0);
    tree.add(m);
  });

  // Dense pine-needle sprays fan out from each branch collar. Instancing keeps
  // this lush detail cheap enough for the mobile scene.
  const tuftGeo = new THREE.ConeGeometry(0.052, 0.205, low ? 5 : 7);
  const up = V(0, 1, 0);
  tiers.forEach((t, ti) => {
    const bottom = t.y - t.h / 2;
    const bands = [
      [0.105, ti === 0 ? 30 : 28, 1.12, -0.31],
      [0.31, 24, 0.96, -0.15],
      [0.53, ti === 3 ? 15 : 19, 0.82, -0.03],
    ];
    const total = bands.reduce((sum, b) => sum + b[1], 0);
    const tufts = new THREE.InstancedMesh(tuftGeo, std(t.light, { roughness: 0.84, flatShading: true }), total);
    const dummy = new THREE.Object3D();
    let at = 0;
    bands.forEach(([frac, count, size, droop], bi) => {
      for (let j = 0; j < count; j++) {
        const f = Math.min(0.7, frac + (((j * 7 + ti * 3) % 5) - 2) * 0.012);
        const y = bottom + t.h * f;
        const surface = t.r * (1 - f);
        const a = (j / count) * Math.PI * 2 + ti * 0.47 + bi * 0.73;
        const dir = V(Math.sin(a), droop, Math.cos(a)).normalize();
        dummy.position.set(Math.sin(a) * surface, y, Math.cos(a) * surface).addScaledVector(dir, 0.052);
        dummy.quaternion.setFromUnitVectors(up, dir);
        const s = size * (0.9 + ((j * 5 + ti) % 4) * 0.055);
        dummy.scale.set(s * (0.88 + (j % 3) * 0.08), s * (0.95 + (j % 4) * 0.04), s * 0.58);
        dummy.updateMatrix();
        tufts.setMatrixAt(at++, dummy.matrix);
      }
    });
    tufts.castShadow = true;
    tufts.receiveShadow = true;
    tree.add(tufts);
  });

  // A generous scattering of ruby and champagne-gold baubles, from small
  // berries to larger statement balls, like a collected heirloom collection.
  const colors = ['#c0203a', p.soft, '#d6ad62', '#a91b30'];
  const mats = colors.map(
    (c, i) =>
      phys(c, {
        roughness: i === 1 || i === 2 ? 0.21 : 0.14,
        metalness: i === 1 ? 0.62 : i === 2 ? 0.38 : 0.07,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
      }),
  );
  const bulb = new THREE.SphereGeometry(1, low ? 7 : 12, low ? 5 : 9);
  const lightMat = basic('#fff1a8');
  tiers.forEach((t, ti) => {
    const count = [17, 14, 11, 8][ti];
    const bottom = t.y - t.h / 2;
    for (let i = 0; i < count; i++) {
      const f = 0.165 + (((i * 5 + ti * 2) % 9) / 9) * 0.25;
      const y = bottom + t.h * f;
      const rr = t.r * (1 - f) + 0.02;
      const a = (i / count) * Math.PI * 2 + ti * 0.41 + (i % 3) * 0.085;
      const base = [0.031, 0.028, 0.024, 0.02][ti];
      const size = base * (i % 5 === 0 ? 1.28 : i % 3 === 0 ? 0.78 : 1);
      const b = mesh(bulb, mats[(i + ti) % mats.length], Math.sin(a) * rr, y, Math.cos(a) * rr);
      b.scale.setScalar(size);
      tree.add(b);
      // Tiny brass caps make every bauble read as a hung ornament.
      const cap = mesh(new THREE.CylinderGeometry(size * 0.28, size * 0.28, size * 0.24, low ? 5 : 8), gold, Math.sin(a) * rr, y + size * 0.98, Math.cos(a) * rr, { cast: false });
      tree.add(cap);
    }
  });

  // Warm fairy lights thread around every tier.
  const light = new THREE.SphereGeometry(0.0125, 7, 5);
  tiers.forEach((t, ti) => {
    const count = [18, 15, 12, 9][ti];
    const bottom = t.y - t.h / 2;
    for (let i = 0; i < count; i++) {
      const f = 0.38 + ((i % 3) - 1) * 0.032;
      const y = bottom + t.h * f;
      const rr = t.r * (1 - f) + 0.017;
      const a = (i / count) * Math.PI * 2 + ti * 0.52;
      tree.add(mesh(light, lightMat, Math.sin(a) * rr, y + (i % 2 ? 0.016 : -0.016), Math.cos(a) * rr, { cast: false, receive: false }));
    }
  });

  // Fine gold bead garlands spiral around each bough, echoing the reference tree.
  const beadGeo = new THREE.SphereGeometry(0.0105, low ? 5 : 8, low ? 4 : 6);
  const beadMat = std('#f1c45a', { metalness: 0.66, roughness: 0.27, emissive: '#6d4500', emissiveIntensity: 0.38 });
  const paths = [
    [0, 0.075, 0.72, 0.25, 1.36, 100],
    [1, 0.07, 0.73, 2.18, 1.22, 88],
    [2, 0.08, 0.74, 4.05, 1.12, 76],
    [3, 0.06, 0.72, 1.25, 0.92, 60],
  ];
  const beadCount = paths.reduce((sum, path) => sum + path[5], 0);
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, beadCount);
  const dummy = new THREE.Object3D();
  let beadAt = 0;
  paths.forEach(([ti, f0, f1, a0, turns, count]) => {
    const t = tiers[ti];
    const bottom = t.y - t.h / 2;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const f = f0 + (f1 - f0) * u;
      const rr = t.r * (1 - f) + 0.022;
      const a = a0 + turns * Math.PI * 2 * u;
      const sag = Math.sin(u * Math.PI * 10) * 0.012;
      dummy.position.set(Math.sin(a) * rr, bottom + t.h * f + sag, Math.cos(a) * rr);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(0.86 + (i % 3) * 0.1);
      dummy.updateMatrix();
      beads.setMatrixAt(beadAt++, dummy.matrix);
    }
  });
  tree.add(beads);

  // Two small velvet bows catch the light among the baubles.
  const velvet = phys('#b51d35', { roughness: 0.34, sheen: 0.55, sheenColor: new THREE.Color('#ffb4aa') });
  for (const [bx, by, bz, byaw, bs] of [
    [0.195, 0.43, 0.185, 0.72, 0.95],
    [-0.074, 0.82, 0.207, -0.3, 0.78],
  ]) {
    const bow = group(tree, bx, by, bz, byaw);
    bow.scale.setScalar(bs);
    for (const s of [-1, 1]) {
      const loop = mesh(new THREE.TorusGeometry(0.046, 0.018, 8, 18), velvet, s * 0.041, 0.006, 0);
      loop.scale.set(1.15, 0.68, 0.48);
      loop.rotation.z = s * 0.3;
      bow.add(loop);
      const tail = mesh(rbox(0.03, 0.125, 0.012, 0.005), velvet, s * 0.035, -0.06, -0.004);
      tail.rotation.z = s * 0.31;
      bow.add(tail);
    }
    bow.add(mesh(new THREE.SphereGeometry(0.026, 10, 8), velvet, 0, 0.006, 0.014));
  }

  // A dimensional golden star for the topper.
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rr = i % 2 ? 0.042 : 0.098;
    i ? shape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : shape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  shape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.028, bevelEnabled: true, bevelSize: 0.009, bevelThickness: 0.009, bevelSegments: 2 });
  starGeo.center();
  const star = mesh(starGeo, std('#ffd36a', { metalness: 0.55, roughness: 0.24, emissive: '#8a5300', emissiveIntensity: 0.34 }), 0, 1.485, 0.015);
  tree.add(star);
  const sideStar = star.clone();
  sideStar.rotation.y = Math.PI / 2;
  tree.add(sideStar);

  tree.userData.photoAnimations = hangIdolCards(tree, p);

  // A generous cluster of scarlet parcels with gold and olive-gold ribbons,
  // gathered around the base just like a Christmas-morning pile.
  gift(p, tree, -0.26, 0.11, 0.19, 0.145, 0.17, '#b32136', '#efc65d', 0.22);
  gift(p, tree, 0.24, 0.08, 0.17, 0.13, 0.15, '#c92a3f', '#b79a46', -0.24);
  gift(p, tree, 0.0, 0.255, 0.15, 0.115, 0.135, '#a81c31', '#efc65d', 0.06);
  gift(p, tree, -0.335, 0.205, 0.145, 0.12, 0.13, '#c93c48', '#efc65d', -0.17);
  gift(p, tree, 0.325, 0.2, 0.17, 0.13, 0.145, '#a51b30', '#b79a46', 0.2);
  gift(p, tree, 0.13, 0.33, 0.125, 0.105, 0.12, '#c62a3e', '#efc65d', -0.12);
  return tree;
}

function seatBokBear(bear) {
  const parts = [...bear.children],
    feet = parts.filter((part) => part.isMesh && Math.abs(part.position.y - 0.086) < 0.002 && Math.abs(part.position.z - 0.025) < 0.002),
    arms = parts.filter((part) => part.isMesh && Math.abs(part.position.y - 0.282) < 0.002 && Math.abs(Math.abs(part.position.x) - 0.163) < 0.002);
  const upper = new THREE.Group();
  bear.add(upper);
  for (const part of parts) if (!feet.includes(part)) upper.attach(part);
  for (const foot of feet) {
    const side = Math.sign(foot.position.x) || 1;
    foot.position.set(side * 0.105, 0.086, 0.1);
    foot.rotation.x = 1.12;
  }
  for (const arm of arms) {
    const side = Math.sign(arm.position.x) || 1;
    arm.position.set(side * 0.172, 0.244, 0.08);
    arm.rotation.x = -0.55;
  }
  upper.position.y = -0.075;
  upper.rotation.x = 0.035;
  bear.userData.pose = 'sitting';
}

export function buildChristmas(parent, p) {
  if (!p?.extras?.christmas) return;
  // Two hand-tied wreaths hang in front of the bright winter windows.
  for (const s of [-1, 1]) {
    const hanger = group(parent, s * 1.205, 2.34, -2.205, 0);
    hanger.add(mesh(rbox(0.032, 0.46, 0.012, 0.005), phys('#a82034', { roughness: 0.45, sheen: 0.35 }), 0, 0.405, -0.018));
    const w = wreath(p);
    hanger.add(w);
  }
  const tree = christmasTree(p);
  tree.scale.setScalar(1.5);
  const animations = tree.userData.photoAnimations;
  // An invisible raycast target makes the whole cone easy to tap on glass.
  const hitArea = mesh(
    new THREE.ConeGeometry(0.51, 1.58, 14),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
    0,
    0.805,
    0,
    { cast: false, receive: false },
  );
  hitArea.userData.xmasTree = true;
  tree.add(hitArea);
  parent.add(tree);

  // Bokbear sits beside the tree and cake, facing the arriving guest.
  const bokbear = buildBokBear();
  seatBokBear(bokbear);
  bokbear.position.set(1.8, 0, -1.02);
  bokbear.rotation.y = -0.16;
  bokbear.scale.setScalar(1.5);
  parent.add(bokbear);

  // Each click sends a wave of fluttering Polaroids down the five branches.
  let burstStart = -Infinity,
    lastTime = 0;
  const duration = 3.1;
  const settle = (c) => {
    c.holder.position.set(c.x, c.y, c.z);
    c.holder.rotation.set(0, c.yaw, c.tilt);
  };
  return {
    flutter() {
      burstStart = lastTime;
    },
    update(t) {
      lastTime = t;
      const age = t - burstStart;
      if (age < 0 || age > duration + animations.length * 0.12 + 0.1) return;
      animations.forEach((c, i) => {
        const u = age - i * 0.11;
        if (u <= 0 || u >= duration) {
          settle(c);
          return;
        }
        const attack = 1 - Math.exp(-u * 8),
          release = Math.min(1, Math.max(0, (duration - u) / 0.7)),
          env = attack * Math.exp(-u * 1.05) * release,
          ph = c.phase;
        c.holder.rotation.x = Math.sin(u * 8.1 + ph) * 0.16 * env;
        c.holder.rotation.y = c.yaw + Math.sin(u * 7.3 + ph * 0.8) * 0.31 * env;
        c.holder.rotation.z = c.tilt + (Math.sin(u * 10.2 + ph) * 0.22 + Math.sin(u * 16.4 + ph * 0.4) * 0.055) * env;
        c.holder.position.x = c.x + Math.sin(u * 6.2 + ph * 0.7) * 0.017 * env;
        c.holder.position.y = c.y + (Math.sin(u * 7.8 + ph) * 0.018 + 0.012) * env;
        c.holder.position.z = c.z + Math.cos(u * 7.4 + ph) * 0.018 * env;
      });
    },
  };
}
