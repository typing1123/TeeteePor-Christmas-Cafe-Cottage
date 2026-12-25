// Furnishing of the café: one builder per zone. Each returns its group and the
// point where its tag hangs on the cord.
import * as THREE from 'three';
import { mesh, rbox, std, phys, basic, tex, canvas, group, station, lathe, rnd, contactShadow, V } from './util.js';
import * as T from './textures.js';
import { place, topOf } from './models.js';
import * as VT from './vintage.js';
import { ROOM } from './room.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import helvetiker from 'three/examples/fonts/helvetiker_bold.typeface.json';
const FONT = new FontLoader().parse(helvetiker);

const { W, D, H } = ROOM;
const X0 = -W / 2,
  Z0 = -D / 2;

// ---------- shared bits ----------
function balloonMat(p, c) {
  if (c === 'chrome') return std(p.soft2, { metalness: 1, roughness: 0.12, envMapIntensity: 1.4 });
  if (c === 'pearl')
    return phys(0xfdfbf7, { roughness: 0.25, iridescence: 1, iridescenceIOR: 1.6, sheen: 0.4, clearcoat: 1 });
  return phys(c, { roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });
}
const bGeo = new THREE.SphereGeometry(1, touchRoom ? 16 : 28, touchRoom ? 10 : 20);
function balloon(p, parent, x, y, z, r, c) {
  const b = mesh(bGeo, balloonMat(p, c), x, y, z);
  b.scale.set(r, r * 1.1, r);
  b.userData.kind = 'balloon';
  parent.add(b);
  return b;
}

function flowers(p, parent, x, y, z, n = 9, spread = 0.11, seed = 1) {
  const R = rnd(seed);
  const g = group(parent, x, y, z);
  const petal = new THREE.SphereGeometry(1, touchRoom ? 6 : 10, touchRoom ? 4 : 8);
  const cols = p.flowers;
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2,
      rr = R() * spread,
      h = 0.12 + R() * 0.12;
    const fx = Math.cos(a) * rr,
      fz = Math.sin(a) * rr;
    const stem = mesh(new THREE.CylinderGeometry(0.004, 0.004, h, 4), std('#6f9a6a'), fx / 2, h / 2, fz / 2);
    stem.rotation.z = -fx * 2;
    stem.rotation.x = fz * 2;
    g.add(stem);
    const col = cols[i % cols.length];
    const bloom = new THREE.Group();
    bloom.position.set(fx, h, fz);
    g.add(bloom);
    for (let k = 0; k < 6; k++) {
      const pa = (k / 6) * Math.PI * 2;
      const pm = mesh(petal, std(col, { roughness: 0.6 }), Math.cos(pa) * 0.022, 0, Math.sin(pa) * 0.022);
      pm.scale.set(0.022, 0.012, 0.016);
      pm.rotation.y = -pa;
      bloom.add(pm);
    }
    bloom
      .add(mesh(petal, std(p.third), 0, 0.006, 0))
      .children.at(-1)
      .scale.setScalar(0.011);
    const leaf = mesh(petal, std('#86b48a'), fx * 0.6, h * 0.5, fz * 0.6);
    leaf.scale.set(0.03, 0.006, 0.012);
    leaf.rotation.y = a;
    g.add(leaf);
  }
  return g;
}

function framedPhoto(parent, x, y, z, ry, w, h, i, frameCol = '#ffffff', gold = false) {
  const g = group(parent, x, y, z, ry);
  const fm = gold ? std('#d8b878', { metalness: 0.8, roughness: 0.3 }) : std(frameCol, { roughness: 0.4 });
  g.add(mesh(rbox(w + 0.08, h + 0.08, 0.035, 0.012), fm, 0, 0, 0));
  g.add(
    mesh(
      new THREE.PlaneGeometry(w, h),
      std(0xffffff, { map: tex(T.photo(256, Math.round((256 * h) / w), i)), roughness: 0.5 }),
      0,
      0,
      0.019,
    ),
  );
  return g;
}

function catenary(a, b, sag, n = 24) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      q = a.clone().lerp(b, t);
    q.y -= Math.sin(t * Math.PI) * sag;
    pts.push(q);
  }
  return pts;
}

const touchRoom = matchMedia('(pointer: coarse)').matches;

export function bear(p, parent, x, y, z, s = 1) {
  const g = group(parent, x, y, z, 0);
  g.scale.setScalar(s);
  const fur = phys('#f6ead8', {
    roughness: 0.95,
    sheen: 1,
    sheenColor: new THREE.Color('#ffffff'),
    sheenRoughness: 0.6,
  });
  const ball = (r, px, py, pz, m = fur, sx = 1, sy = 1, sz = 1) => {
    const b = mesh(new THREE.SphereGeometry(r, 24, 18), m, px, py, pz);
    b.scale.set(sx, sy, sz);
    g.add(b);
    return b;
  };
  ball(0.11, 0, 0.1, 0, fur, 1, 1.05, 0.9);
  ball(0.085, 0, 0.27, 0.01);
  for (const k of [-1, 1]) {
    ball(0.032, k * 0.065, 0.34, 0);
    ball(0.04, k * 0.1, 0.14, 0.05, fur, 0.8, 1.2, 0.8);
    ball(0.045, k * 0.06, 0.02, 0.08, fur, 0.9, 0.8, 1.2);
  }
  ball(0.035, 0, 0.25, 0.075, phys('#fffaf2', { roughness: 0.9 }), 1, 0.8, 0.8);
  const dark = std('#2a2626', { roughness: 0.3 });
  ball(0.011, 0, 0.26, 0.105, dark);
  for (const k of [-1, 1]) ball(0.009, k * 0.032, 0.29, 0.08, dark);
  const ribbon = VT.ribbonMaterial(p);
  ball(0.016, 0, 0.19, 0.08, ribbon);
  for (const k of [-1, 1]) {
    const l = mesh(new THREE.TorusGeometry(0.025, 0.009, 8, 14), ribbon, k * 0.025, 0.19, 0.078);
    l.scale.set(1, 0.6, 0.5);
    g.add(l);
  }
  return g;
}

// =================================================================
// wish: lace-draped table, two-tier cake, cherries, candles, rug
// =================================================================
export function cakeZone(p, root, name) {
  const g = group(root, 0, 0, -0.45);
  // scalloped rug
  const sh = new THREE.Shape();
  const RR = 1.05,
    NS = 28;
  for (let i = 0; i <= NS * 8; i++) {
    const a = (i / (NS * 8)) * Math.PI * 2,
      r = RR + Math.abs(Math.sin((a * NS) / 2)) * 0.06;
    i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const rc = p.extras.modRug ? VT.modPattern(p) : canvas(512, 512),
    rg = rc.getContext('2d');
  if (!p.extras.modRug) {
    rg.fillStyle = p.soft;
    rg.fillRect(0, 0, 512, 512);
  }
  rg.strokeStyle = '#ffffff';
  rg.lineWidth = 6;
  for (const r of [230, 200, 120]) {
    rg.beginPath();
    rg.arc(256, 256, r, 0, 7);
    rg.stroke();
  }
  rg.fillStyle = p.accent;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    rg.beginPath();
    rg.arc(256 + Math.cos(a) * 215, 256 + Math.sin(a) * 215, 7, 0, 7);
    rg.fill();
  }
  const rug = mesh(new THREE.ShapeGeometry(sh, 4), std(0xffffff, { map: tex(rc), roughness: 0.95 }), 0, 0.006, 0, {
    cast: false,
  });
  rug.rotation.x = -Math.PI / 2;
  g.add(rug);
  const uv = rug.geometry.attributes.uv,
    ps = rug.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / (2 * RR + 0.2) + 0.5, ps.getY(i) / (2 * RR + 0.2) + 0.5);

  // table + cloth (cloth = lathe with a wavy hem) + lace overlay
  const cloth = lathe(
    [
      [0, 0.78],
      [0.6, 0.78],
      [0.63, 0.765],
      [0.66, 0.6],
      [0.7, 0.3],
      [0.74, 0.02],
      [0.735, 0.0],
    ],
    96,
  );
  const cp = cloth.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i),
      z = cp.getZ(i),
      y = cp.getY(i),
      a = Math.atan2(z, x);
    if (y < 0.7) {
      const k = (0.7 - y) / 0.7,
        w = 1 + Math.sin(a * 22) * 0.04 * k;
      cp.setX(i, x * w);
      cp.setZ(i, z * w);
    }
  }
  cloth.computeVertexNormals();
  g.add(
    mesh(
      cloth,
      phys(0xffffff, { roughness: 0.8, sheen: 1, sheenColor: new THREE.Color(p.mintPale), side: THREE.DoubleSide }),
    ),
  );
  const lace = lathe(
    [
      [0.62, 0.785],
      [0.66, 0.77],
      [0.7, 0.55],
      [0.73, 0.42],
    ],
    96,
  );
  const lp = lace.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const a = Math.atan2(lp.getZ(i), lp.getX(i)),
      y = lp.getY(i);
    if (y < 0.7) {
      const w = 1.02 + Math.sin(a * 22) * 0.03;
      lp.setX(i, lp.getX(i) * w);
      lp.setZ(i, lp.getZ(i) * w);
    }
  }
  const laceA = T.laceAlpha(512, 256, { base: 40 });
  laceA.wrapS = THREE.RepeatWrapping;
  laceA.repeat.set(8, 1);
  g.add(
    mesh(
      lace,
      std(0xffffff, { alphaMap: laceA, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
      0,
      0,
      0,
      { cast: false },
    ),
  );
  const band = mesh(new THREE.TorusGeometry(0.635, 0.012, 8, 96), std(p.accent, { roughness: 0.35 }), 0, 0.77, 0);
  band.rotation.x = Math.PI / 2;
  g.add(band);
  for (const s of [-1, 1]) {
    // bows at the front of the cloth
    const bx = s * 0.5,
      bz = 0.42;
    const knot = mesh(new THREE.SphereGeometry(0.025, 12, 10), std(p.accent), bx, 0.74, bz);
    g.add(knot);
    for (const k of [-1, 1]) {
      const l = mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 16), VT.ribbonMaterial(p), bx + k * 0.045, 0.745, bz);
      l.scale.set(1, 0.6, 0.5);
      l.lookAt(0, 0.745, 0);
      l.rotateY(Math.PI / 2);
      g.add(l);
    }
  }
  g.add(contactShadow(1.9, 1.9, 0.28));

  // Vintage two-tier cake with piped icing.
  // tall pale sage-blue tiers, cream double swags with pearl dots, pink + cream
  // shell borders, glossy maraschino cherries, on a tall white cake stand
  const cake = group(g, 0, 0.78, 0);
  const xmas = Boolean(p.extras?.christmas);
  const FROST = xmas ? '#d9b58a' : '#b8cfcc',
    CREAM = xmas ? '#fff5d9' : '#f6eedb',
    PINK = xmas ? '#b32135' : '#eaa6b1',
    CHERRY = xmas ? '#b5122b' : '#c4122f';
  const frost = phys(FROST, { roughness: 0.62, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') });
  const creamM = phys(CREAM, { roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') });
  const pinkM = phys(PINK, { roughness: 0.5, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') });
  const pearlM = phys('#ffffff', { roughness: 0.18, clearcoat: 1, iridescence: 0.5 });
  const porcelain = phys('#fbfbf8', { roughness: 0.18, clearcoat: 1 });
  // tall pedestal stand
  cake.add(
    mesh(
      lathe(
        [
          [0, 0],
          [0.13, 0],
          [0.12, 0.012],
          [0.06, 0.05],
          [0.04, 0.14],
          [0.05, 0.16],
          [0.36, 0.165],
          [0.37, 0.18],
          [0, 0.185],
        ],
        64,
      ),
      porcelain,
    ),
  );
  cake.add(mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.012, 64), std('#ffffff', { roughness: 0.6 }), 0, 0.191, 0)); // cake board
  const B0 = 0.197,
    R1 = 0.27,
    H1 = 0.27,
    R2 = 0.18,
    H2 = 0.23;
  const y1 = B0 + H1,
    y2 = y1 + H2;
  cake.add(mesh(new THREE.CylinderGeometry(R1, R1, H1, 72), frost, 0, B0 + H1 / 2, 0));
  cake.add(mesh(new THREE.CylinderGeometry(R2, R2, H2, 72), frost, 0, y1 + H2 / 2, 0));
  // piped shell border: tilted teardrop blobs around a ring
  const shellGeo = new THREE.SphereGeometry(1, touchRoom ? 8 : 12, touchRoom ? 5 : 8);
  function shells(r, y, n, size, mat, lift = 0) {
    const im = new THREE.InstancedMesh(shellGeo, mat, n),
      m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      e.set(0, -a, 0.55);
      q.setFromEuler(e);
      m4.compose(V(Math.cos(a) * r, y + lift, Math.sin(a) * r), q, V(size * 1.5, size * 0.85, size));
      im.setMatrixAt(i, m4);
    }
    im.castShadow = true;
    cake.add(im);
  }
  shells(R1 + 0.006, B0 + 0.012, 46, 0.02, creamM); // base, cream
  shells(R1 + 0.0, B0 + 0.038, 46, 0.018, pinkM); // base, pink on top
  shells(R2 + 0.03, y1 + 0.012, 40, 0.017, creamM); // ledge under the top tier
  shells(R2 - 0.005, y2 + 0.006, 34, 0.017, pinkM); // top edge, pink
  shells(R2 - 0.035, y2 + 0.018, 28, 0.014, creamM); // top edge, inner cream ring
  shells(R1 - 0.012, y1 + 0.004, 44, 0.014, pinkM); // bottom tier top edge, pink
  // double / triple swags of piped cream beads hanging between pearl dots
  const bead = new THREE.SphereGeometry(1, touchRoom ? 6 : 8, touchRoom ? 4 : 6);
  function swags(r, top, n, drops, beadR) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2,
        a1 = ((i + 1) / n) * Math.PI * 2;
      drops.forEach(([sag, off]) => {
        for (let k = 0; k <= 22; k++) {
          const t = k / 22,
            a = a0 + (a1 - a0) * t,
            yy = top - off - Math.sin(t * Math.PI) * sag;
          pts.push(V(Math.cos(a) * (r + 0.004), yy, Math.sin(a) * (r + 0.004)));
        }
      });
    }
    const im = new THREE.InstancedMesh(bead, creamM, pts.length),
      m4 = new THREE.Matrix4();
    pts.forEach((p2, i) => {
      m4.compose(p2, new THREE.Quaternion(), V(beadR, beadR, beadR));
      im.setMatrixAt(i, m4);
    });
    im.castShadow = true;
    cake.add(im);
    const pm = new THREE.InstancedMesh(bead, pearlM, n),
      m5 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      m5.compose(
        V(Math.cos(a) * (r + 0.01), top - 0.004, Math.sin(a) * (r + 0.01)),
        new THREE.Quaternion(),
        V(0.011, 0.011, 0.011),
      );
      pm.setMatrixAt(i, m5);
    }
    cake.add(pm);
  }
  swags(
    R1,
    y1 - 0.03,
    8,
    [
      [0.035, 0],
      [0.05, 0.012],
      [0.062, 0.026],
    ],
    0.0068,
  );
  swags(
    R2,
    y2 - 0.03,
    7,
    [
      [0.03, 0],
      [0.042, 0.012],
    ],
    0.006,
  );
  // glossy maraschino cherries with long stems
  const cherryM = phys(CHERRY, { roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 });
  const stemM = std('#7a2a2a', { roughness: 0.5 });
  const cherry = (x, y, z, lean) => {
    const c = mesh(new THREE.SphereGeometry(0.024, 20, 16), cherryM, x, y + 0.022, z);
    c.scale.set(1, 0.92, 1);
    cake.add(c);
    const curve = new THREE.CatmullRomCurve3([
      V(x, y + 0.042, z),
      V(x + lean * 0.012, y + 0.075, z),
      V(x + lean * 0.03, y + 0.1, z + 0.005),
    ]);
    cake.add(mesh(new THREE.TubeGeometry(curve, 10, 0.0017, 5), stemM));
  };
  [
    [0.12, 0.3],
    [-0.1, 2.3],
    [0.0, -0.05],
    [0.09, -2.0],
  ].forEach(([r, a], i) => cherry(Math.cos(a) * r, y2 + 0.008, Math.sin(a) * r, i % 2 ? -1 : 1));
  for (let i = 0; i < 5; i++) {
    const a = 0.4 + i * 1.25;
    cherry(Math.cos(a) * (R2 + 0.045), y1 + 0.02, Math.sin(a) * (R2 + 0.045), i % 2 ? 1 : -1);
  }
  // slim birthday candles (cream with pink stripes) between the cherries
  const cc = canvas(32, 128),
    cg = cc.getContext('2d');
  cg.fillStyle = CREAM;
  cg.fillRect(0, 0, 32, 128);
  cg.strokeStyle = PINK;
  cg.lineWidth = 7;
  for (let y = -32; y < 160; y += 22) {
    cg.beginPath();
    cg.moveTo(0, y);
    cg.lineTo(32, y + 20);
    cg.stroke();
  }
  const candleM = std(0xffffff, { map: tex(cc), roughness: 0.6 });
  const fc = canvas(64, 128),
    fg = fc.getContext('2d'),
    frg = fg.createRadialGradient(32, 80, 0, 32, 70, 60);
  frg.addColorStop(0, 'rgba(255,255,240,1)');
  frg.addColorStop(0.2, 'rgba(255,240,180,1)');
  frg.addColorStop(0.5, 'rgba(255,170,80,.6)');
  frg.addColorStop(1, 'rgba(255,140,60,0)');
  fg.fillStyle = frg;
  fg.beginPath();
  fg.ellipse(32, 72, 20, 52, 0, 0, 7);
  fg.fill();
  const flameMat = new THREE.SpriteMaterial({
    map: tex(fc),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    color: new THREE.Color(2.2, 2.0, 1.6),
  });
  const flames = [];
  const cpos = [
    [-0.07, 0.07],
    [0.06, 0.08],
    [-0.03, -0.1],
    [0.1, -0.04],
    [-0.11, -0.02],
  ];
  cpos.forEach(([x, z]) => {
    cake.add(mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.1, 12), candleM, x, y2 + 0.05, z));
    cake.add(mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.016, 4), std('#333'), x, y2 + 0.108, z));
    const f = new THREE.Sprite(flameMat);
    f.scale.set(0.035, 0.07, 1);
    f.position.set(x, y2 + 0.132, z);
    cake.add(f);
    flames.push(f);
  });
  const candleLight = new THREE.PointLight(0xffc98a, 0, 2.5, 2);
  candleLight.position.set(0, y2 + 0.25, 0);
  cake.add(candleLight);

  // two cake plates + forks
  for (const s of [-1, 1]) {
    const pl = mesh(
      lathe(
        [
          [0, 0],
          [0.07, 0],
          [0.085, 0.012],
          [0.09, 0.014],
        ],
        32,
      ),
      phys('#ffffff', { roughness: 0.15, clearcoat: 1 }),
      s * 0.42,
      0.785,
      0.22,
    );
    g.add(pl);
    const fk = mesh(
      rbox(0.008, 0.004, 0.11, 0.002),
      std('#e8e8e8', { metalness: 1, roughness: 0.25 }),
      s * 0.42 + 0.1 * s,
      0.79,
      0.22,
    );
    g.add(fk);
  }
  station(g, 'wish');
  return { group: g, cake, flames, candleLight, anchor: V(0.35, 2.05, -0.45) };
}

// =================================================================
// angel: photo zone — arch backdrop, neon, organic balloon garland, armchair
// =================================================================
export function photoZone(p, root, name) {
  const g = group(root, X0 + 1.15, 0, Z0 + 0.95, Math.PI / 4);
  // freestanding arch backdrop (extruded) on two feet
  const aw = 1.5,
    ah = 2.25,
    sh = new THREE.Shape();
  sh.moveTo(-aw / 2, 0);
  sh.lineTo(-aw / 2, ah - aw / 2);
  sh.absarc(0, ah - aw / 2, aw / 2, Math.PI, 0, true);
  sh.lineTo(aw / 2, 0);
  sh.lineTo(-aw / 2, 0);
  const arch = mesh(
    new THREE.ExtrudeGeometry(sh, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 3,
      curveSegments: 48,
    }),
    std(p.archPanel, { roughness: 0.85 }),
    0,
    0.12,
    0.02,
  );
  g.add(arch);
  // neon sign
  const nm = basic(0xffffff, {
    map: T.neon('Photo Booth', p.neon),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  nm.color.setScalar(2.2);
  const nn = mesh(new THREE.PlaneGeometry(1.36, 0.34), nm, 0, 1.75, 0.1, { cast: false, receive: false });
  g.add(nn);
  const neonLight = new THREE.PointLight(p.neon, 1.2, 2.2, 2);
  neonLight.position.set(0, 1.75, 0.4);
  g.add(neonLight);
  // organic balloon garland following the arch
  const R = rnd(7);
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60,
      a = Math.PI * (1 - t);
    const x = Math.cos(a) * (aw / 2 + 0.08),
      y = 0.12 + (ah - aw / 2) + Math.sin(a) * (aw / 2 + 0.08);
    pts.push(
      t < 0.2
        ? V(-aw / 2 - 0.08, 0.12 + (t / 0.2) * (ah - aw / 2), 0)
        : t > 0.8
          ? V(aw / 2 + 0.08, 0.12 + ((1 - t) / 0.2) * (ah - aw / 2), 0)
          : V(x, y, 0),
    );
  }
  const curve = new THREE.CatmullRomCurve3([
    V(-aw / 2 - 0.1, 0.1, 0.12),
    V(-aw / 2 - 0.12, 1.2, 0.12),
    V(-aw / 2 + 0.05, 2.15, 0.12),
    V(0, ah + 0.18, 0.12),
    V(aw / 2 - 0.05, 2.15, 0.12),
    V(aw / 2 + 0.12, 1.2, 0.12),
    V(aw / 2 + 0.16, 0.35, 0.12),
  ]);
  const balloons = [];
  for (let i = 0; i < 120; i++) {
    const t = R(),
      c = curve.getPointAt(t);
    const big = R() < 0.25,
      r = big ? 0.13 + R() * 0.06 : 0.05 + R() * 0.06;
    const off = V((R() - 0.5) * 0.22, (R() - 0.5) * 0.22, 0);
    const bz = 0.08 + r * 0.9 + R() * 0.1; // resting on the panel, never through it
    balloons.push(
      balloon(
        p,
        g,
        c.x + off.x,
        Math.max(r * 1.1, c.y + off.y),
        bz,
        r,
        p.balloons[Math.floor(R() * p.balloons.length)],
      ),
    );
  }
  // a few loose balloons on the floor
  [
    [0.65, 1.42],
    [0.45, 1.6],
  ].forEach(([x, z], i) => {
    const r = 0.09 + (i % 2) * 0.025;
    balloon(p, g, x, r * 1.1, z, r, p.balloons[i % p.balloons.length]);
  });
  // armchair + pillows
  const chair = place('ArmChair_01', g, { x: 0, y: 0, z: 0.75, ry: 0, s: 1, paint: p.armchair });
  // pillows sized to sit between the arms and lean on the back (they used to poke through the left arm)
  const pillows = place('throw_pillows_01', g, { x: 0.0, y: 0.44, z: 0.52, s: 0.6, paint: p.pillow });
  if (p.extras.gingham) {
    const gt = tex(VT.gingham(p, p.accent, p.soft2, 256, 16));
    gt.wrapS = gt.wrapT = THREE.RepeatWrapping;
    gt.repeat.set(3, 3);
    pillows.traverse((m) => {
      if (m.isMesh) {
        m.material.map = gt;
        m.material.color.set('#ffffff');
        m.material.needsUpdate = true;
      }
    });
  }
  g.add(contactShadow(1.2, 1.1, 0.3, 0, 0.75));
  // foil fringe curtain under the neon (sways a little)
  const NF = 64,
    foil = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.018, 1.25, 0.002),
      std(p.foil, { metalness: 1, roughness: 0.18, envMapIntensity: 1.5 }),
      NF,
    );
  const foilSeed = [];
  for (let i = 0; i < NF; i++) foilSeed.push([-0.62 + (i / (NF - 1)) * 1.24, Math.random() * 6]);
  foil.position.set(0, 0.8, 0.095);
  g.add(foil);
  // ring light on a tripod
  const rl = group(g, -0.95, 0, 0.75, 0.5);
  const leg = std('#2b2f33', { roughness: 0.4, metalness: 0.6 });
  for (let i = 0; i < 3; i++) {
    const l = mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.62, 6),
      leg,
      Math.cos(i * 2.1) * 0.12,
      0.28,
      Math.sin(i * 2.1) * 0.12,
    );
    l.rotation.z = Math.cos(i * 2.1) * 0.4;
    l.rotation.x = -Math.sin(i * 2.1) * 0.4;
    rl.add(l);
  }
  rl.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.05, 8), leg, 0, 1.05, 0));
  const ringM = basic(0xffffff);
  ringM.color.setScalar(2.4);
  rl.add(mesh(new THREE.TorusGeometry(0.2, 0.022, 12, 48), ringM, 0, 1.62, 0, { cast: false }));
  rl.add(mesh(rbox(0.07, 0.13, 0.012, 0.008), std('#1d1d1f', { roughness: 0.2 }), 0, 1.62, 0.01));
  // lightbox letter sign on a white plinth
  const lbx = group(g, 1.25, 0, 0.85, -0.45);
  lbx.add(mesh(rbox(0.5, 0.62, 0.42, 0.02), std('#ffffff', { roughness: 0.4 }), 0, 0.31, 0));
  const lc = canvas(512, 360),
    lgx = lc.getContext('2d');
  lgx.fillStyle = '#ffffff';
  lgx.fillRect(0, 0, 512, 360);
  lgx.textAlign = 'center';
  if (p.extras?.christmas) {
    // TeeteePor's holiday lightbox: evergreen on top, cranberry below.
    lgx.font = `700 76px "Arial Black", Arial, sans-serif`;
    lgx.fillStyle = '#174f3e';
    lgx.fillText('MERRY', 256, 146, 468);
    lgx.fillStyle = p.accent;
    lgx.fillText('CHRISTMAS', 256, 278, 468);
    // A tiny gilded star between the words echoes the tree topper.
    lgx.fillStyle = p.soft;
    lgx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5,
        rr = k % 2 ? 5 : 12;
      const x = 256 + Math.cos(a) * rr,
        y = 197 + Math.sin(a) * rr;
      k ? lgx.lineTo(x, y) : lgx.moveTo(x, y);
    }
    lgx.closePath();
    lgx.fill();
  } else {
    lgx.font = `700 64px "Arial Black", Arial, sans-serif`;
    [
      ['HAPPY', '#1c1c1c'],
      ['B  DAY', p.accent],
      [name.toUpperCase(), '#1c1c1c'],
    ].forEach(([t, c], i) => {
      lgx.fillStyle = c;
      lgx.fillText(t, 256, 92 + i * 112, 468);
    });
    // the heart in B♥DAY, drawn (Arial Black has no heart glyph)
    {
      const hx = 256 - 52,
        hy = 182;
      lgx.fillStyle = p.accent;
      lgx.beginPath();
      lgx.moveTo(hx, hy + 22);
      lgx.bezierCurveTo(hx - 30, hy, hx - 18, hy - 22, hx, hy - 8);
      lgx.bezierCurveTo(hx + 18, hy - 22, hx + 30, hy, hx, hy + 22);
      lgx.fill();
    }
    lgx.strokeStyle = 'rgba(0,0,0,.15)';
    lgx.lineWidth = 3;
    for (const y of [120, 232]) {
      lgx.beginPath();
      lgx.moveTo(20, y);
      lgx.lineTo(492, y);
      lgx.stroke();
    }
  }
  const lbm = basic(0xffffff, { map: tex(lc) });
  lbm.color.setScalar(1.12);
  lbm.polygonOffset = true;
  lbm.polygonOffsetFactor = -1;
  lbm.polygonOffsetUnits = -1;
  lbx.add(mesh(rbox(0.5, 0.37, 0.09, 0.02), std('#111', { roughness: 0.3 }), 0, 0.81, 0));
  lbx.add(mesh(new THREE.PlaneGeometry(0.46, 0.33), lbm, 0, 0.81, 0.051, { cast: false }));
  // plush bear on the armchair
  bear(p, g, 0.06, 0.45, 0.8, 0.85);
  // photo booth board: where every polaroid she takes gets clipped (replaces the standee)
  const bb = group(g, -1.15, 0, 1.35, -0.185);
  const wood = std('#efe4d2', { roughness: 0.6 });
  for (const s2 of [-1, 1]) {
    const l = mesh(rbox(0.035, 1.6, 0.035, 0.01), wood, s2 * 0.36, 0.805, 0.02);
    l.rotation.z = s2 * -0.04;
    bb.add(l);
  }
  const bl = mesh(rbox(0.035, 1.5, 0.035, 0.01), wood, 0, 0.75, -0.3);
  bl.rotation.x = 0.22;
  bb.add(bl);
  const bw = 0.82,
    bh = 1.08,
    ash = new THREE.Shape();
  ash.moveTo(-bw / 2, 0);
  ash.lineTo(-bw / 2, bh - bw / 2);
  ash.absarc(0, bh - bw / 2, bw / 2, Math.PI, 0, true);
  ash.lineTo(bw / 2, 0);
  ash.lineTo(-bw / 2, 0);
  bb.add(
    mesh(
      new THREE.ExtrudeGeometry(ash, {
        depth: 0.03,
        bevelEnabled: true,
        bevelSize: 0.012,
        bevelThickness: 0.01,
        bevelSegments: 3,
        curveSegments: 40,
      }),
      std(p.accent, { roughness: 0.55 }),
      0,
      0.5,
      0.02,
    ),
  );
  const fcv = canvas(512, 680),
    fgx = fcv.getContext('2d');
  fgx.fillStyle = '#fbf6ee';
  fgx.fillRect(0, 0, 512, 680);
  fgx.fillStyle = 'rgba(143,212,197,.55)';
  for (let y = 14; y < 680; y += 30)
    for (let x = 14 + ((y / 30) % 2) * 15; x < 512; x += 30) {
      fgx.beginPath();
      fgx.arc(x, y, 4, 0, 7);
      fgx.fill();
    }
  fgx.fillStyle = 'rgba(251,246,238,.85)';
  fgx.fillRect(90, 40, 332, 120);
  fgx.font = `76px ${T.AFTERGLOW}`;
  fgx.fillStyle = p.accent;
  fgx.textAlign = 'center';
  fgx.fillText('PhotoBooth', 256, 110, 320);
  fgx.font = `600 22px ${T.CN}`;
  fgx.fillText(p.extras?.christmas ? `${name}'s Photo Wall` : `${name} 的拍立得照片墙`, 256, 146, 308);
  const front = new THREE.Shape();
  const fw2 = bw - 0.06,
    fh2 = bh - 0.06;
  front.moveTo(-fw2 / 2, 0);
  front.lineTo(-fw2 / 2, fh2 - fw2 / 2);
  front.absarc(0, fh2 - fw2 / 2, fw2 / 2, Math.PI, 0, true);
  front.lineTo(fw2 / 2, 0);
  front.lineTo(-fw2 / 2, 0);
  const fgeo = new THREE.ShapeGeometry(front, 40),
    fuv = fgeo.attributes.uv,
    fps = fgeo.attributes.position;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fps.getX(i) / fw2 + 0.5, fps.getY(i) / fh2);
  bb.add(mesh(fgeo, std(0xffffff, { map: tex(fcv), roughness: 0.85 }), 0, 0.53, 0.063, { cast: false }));
  // two twine lines with little clips, 3 polaroid slots each
  const empty = canvas(240, 292),
    eg = empty.getContext('2d');
  eg.fillStyle = '#fdfcf8';
  eg.fillRect(0, 0, 240, 292);
  eg.setLineDash([10, 8]);
  eg.strokeStyle = 'rgba(91,58,41,.35)';
  eg.lineWidth = 3;
  eg.strokeRect(20, 20, 200, 200);
  eg.setLineDash([]);
  eg.fillStyle = 'rgba(91,58,41,.45)';
  eg.font = `600 20px ${T.CN}`;
  eg.textAlign = 'center';
  eg.fillText(p.extras?.christmas ? 'Your photo here' : '等你来拍', 120, 128);
  const emptyTex = tex(empty),
    slots = [];
  const jute = new THREE.LineBasicMaterial({ color: 0xc9a77a });
  [
    [1.3, 0.05],
    [0.9, 0.05],
  ].forEach(([y]) => {
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      pts.push(V(-0.34 + t * 0.68, y - Math.sin(t * Math.PI) * 0.03, 0.075));
    }
    bb.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), jute));
    for (let i = 0; i < 3; i++) {
      const x = -0.22 + i * 0.22,
        sag = Math.sin(((x + 0.34) / 0.68) * Math.PI) * 0.03;
      const ph = mesh(
        new THREE.PlaneGeometry(0.19, 0.231),
        std(0xffffff, { map: emptyTex, roughness: 0.6 }),
        x,
        y - sag - 0.125,
        0.08,
        { cast: false },
      );
      ph.rotation.z = (i - 1) * 0.05;
      bb.add(ph);
      slots.push(ph);
      bb.add(mesh(rbox(0.016, 0.04, 0.012, 0.004), std('#d9c3a5', { roughness: 0.6 }), x, y - sag - 0.005, 0.085));
    }
  });
  bb.add(contactShadow(0.9, 0.5, 0.28, 0, -0.08));
  const booth = {
    group: bb,
    slots,
    set(list) {
      slots.forEach((s2, i) => {
        s2.material.map = list[i] || emptyTex;
        s2.material.needsUpdate = true;
      });
    },
  };
  // heart foil balloons
  const hs = new THREE.Shape();
  hs.moveTo(0, -0.12);
  hs.bezierCurveTo(-0.2, 0.02, -0.12, 0.17, 0, 0.08);
  hs.bezierCurveTo(0.12, 0.17, 0.2, 0.02, 0, -0.12);
  const heartGeo = new THREE.ExtrudeGeometry(hs, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    bevelSegments: 6,
    curveSegments: 24,
  });
  heartGeo.center();
  const hearts = [];
  for (const [x, y, z, c] of [
    [-1.05, 2.55, 0.5, p.accent],
    [-0.75, 2.75, 0.75, 'chrome'],
    [1.1, 2.6, 0.7, p.accent],
  ]) {
    const h = mesh(
      heartGeo,
      c === 'chrome' ? std(p.soft, { metalness: 1, roughness: 0.15 }) : std(c, { metalness: 0.85, roughness: 0.2 }),
      x,
      y,
      z,
    );
    g.add(h);
    hearts.push({ h, y });
    g.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([V(x, y - 0.14, z), V(x + 0.05, y - 0.9, z + 0.05), V(x, y - 1.6, z)]),
        new THREE.LineBasicMaterial({ color: 0xffffff }),
      ),
    );
  }
  station(g, 'angel');
  for (const s of [-1, 1]) g.add(mesh(rbox(0.12, 0.05, 0.4, 0.015), std(0xffffff), s * 0.6, 0.025, 0.05));
  return { group: g, neon: nm, neonLight, hearts, foil, foilSeed, booth, anchor: V(-2.05, 3.05, -1.25) };
}

// =================================================================
// card: benefits table (특전) under the fabric banner (현수막)
// =================================================================
export function benefitsZone(p, root, name) {
  const g = group(root, X0 + 0.42, 0, 0.85, Math.PI / 2);
  // table with skirt
  const tw = 1.5,
    td = 0.6,
    th = 0.76;
  g.add(mesh(rbox(tw, 0.04, td, 0.015), std('#ffffff', { roughness: 0.4 }), 0, th, 0));
  const skc = canvas(512, 128),
    skg = skc.getContext('2d');
  skg.fillStyle = '#ffffff';
  skg.fillRect(0, 0, 512, 128);
  if (p.extras.gingham) {
    skg.fillStyle = p.soft2;
    skg.fillRect(0, 0, 512, 128);
    skg.globalAlpha = 0.45;
    skg.fillStyle = p.accent;
    for (let x = 0; x < 512; x += 32) skg.fillRect(x, 0, 16, 128);
    for (let y = 0; y < 128; y += 32) skg.fillRect(0, y, 512, 16);
    skg.globalAlpha = 1;
  } else
    for (let x = 0; x < 512; x += 32) {
      skg.fillStyle = (x / 32) % 2 ? '#ffffff' : p.soft2;
      skg.fillRect(x, 0, 32, 128);
    }
  skg.fillStyle = p.accent;
  for (let x = 0; x < 512; x += 32) {
    skg.beginPath();
    skg.arc(x + 16, 0, 16, 0, Math.PI);
    skg.fill();
  }
  const skirtG = new THREE.PlaneGeometry(tw, th - 0.02, 60, 1),
    sp = skirtG.attributes.position;
  for (let i = 0; i < sp.count; i++) sp.setZ(i, Math.sin(sp.getX(i) * 40) * 0.012);
  skirtG.computeVertexNormals();
  g.add(
    mesh(
      skirtG,
      std(0xffffff, { map: tex(skc, { rep: [3, 1] }), side: THREE.DoubleSide, roughness: 0.85 }),
      0,
      (th - 0.02) / 2,
      td / 2 + 0.012,
    ),
  );
  for (const s of [-1, 1])
    g
      .add(
        mesh(
          new THREE.PlaneGeometry(td, th - 0.02),
          std(p.soft2, { side: THREE.DoubleSide }),
          (s * tw) / 2,
          (th - 0.02) / 2,
          0,
        ),
      )
      .children.at(-1).rotation.y = Math.PI / 2;
  g.add(contactShadow(1.7, 0.75, 0.3, 0, 0));
  // acrylic stands with photocards
  const acr = phys(0xffffff, { transmission: 0.9, roughness: 0.05, thickness: 0.01, ior: 1.45, transparent: true });
  for (let i = 0; i < 4; i++) {
    const x = -0.62 + i * 0.26,
      z = -0.14;
    const s = group(g, x, th + 0.02, z, (i - 1.5) * 0.06);
    s.add(mesh(rbox(0.14, 0.012, 0.07, 0.004), acr, 0, 0.006, 0));
    s.add(mesh(rbox(0.12, 0.17, 0.006, 0.003), acr, 0, 0.095, 0.01));
    s.add(
      mesh(
        new THREE.PlaneGeometry(0.1, 0.145),
        std(0xffffff, { map: T.photocard(i, name), roughness: 0.3, metalness: 0.15 }),
        0,
        0.095,
        0.0145,
      ),
    );
  }
  // stacks of cup sleeves, benefit envelopes, sticker sheets
  const sl = T.sleeve(p, name);
  for (let k = 0; k < 6; k++) {
    const s = mesh(
      rbox(0.22, 0.006, 0.07, 0.002),
      std(0xffffff, { map: sl, roughness: 0.5 }),
      -0.55 + (k % 2) * 0.004,
      th + 0.023 + k * 0.007,
      0.15,
    );
    s.rotation.y = 0.08 + k * 0.02;
    g.add(s);
  }
  const envM = std('#fffdf8', { roughness: 0.7 }),
    sealM = std(p.accent, { roughness: 0.3, metalness: 0.2 });
  for (let k = 0; k < 4; k++) {
    const e = group(g, 0.2 + k * 0.008, th + 0.024 + k * 0.009, 0.15, -0.06 + k * 0.03);
    e.add(mesh(rbox(0.16, 0.008, 0.11, 0.003), envM, 0, 0, 0));
    e.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 20), sealM, 0, 0.006, 0.02));
  }
  const stc = canvas(256, 320),
    stg = stc.getContext('2d');
  stg.fillStyle = '#ffffff';
  stg.fillRect(0, 0, 256, 320);
  for (let i = 0; i < 12; i++) {
    stg.fillStyle = [p.accent, p.aqua, p.soft, p.third][i % 4];
    const x = 40 + (i % 3) * 80,
      y = 50 + Math.floor(i / 3) * 70;
    stg.beginPath();
    stg.arc(x, y, 26, 0, 7);
    stg.fill();
    stg.fillStyle = '#fff';
    stg.font = `28px ${T.SCRIPT}`;
    stg.textAlign = 'center';
    stg.fillText('♡', x, y + 9);
  }
  g
    .add(mesh(rbox(0.15, 0.004, 0.19, 0.002), std(0xffffff, { map: tex(stc), roughness: 0.4 }), 0.44, th + 0.024, 0.15))
    .children.at(-1).rotation.y = -0.1;
  // pin badges
  for (let i = 0; i < 3; i++) {
    const b = group(g, -0.36 + i * 0.07, th + 0.03, 0.17 + (i % 2) * 0.03);
    b.rotation.x = -Math.PI / 2 + 0.15;
    b
      .add(
        mesh(
          new THREE.CylinderGeometry(0.028, 0.03, 0.008, 28),
          std(p.accent, { metalness: 0.5, roughness: 0.3 }),
          0,
          0,
          0,
        ),
      )
      .children.at(-1).rotation.x = Math.PI / 2;
    b.add(
      mesh(
        new THREE.CircleGeometry(0.025, 28),
        std(0xffffff, { map: tex(T.photo(96, 96, 'c' + (i + 1))), roughness: 0.25, metalness: 0.1 }),
        0,
        0,
        0.0045,
      ),
    );
  }
  // lucky draw box
  const lb = group(g, 0.53, th + 0.02, -0.1, -0.2);
  const lbc = canvas(256, 256),
    lbg = lbc.getContext('2d');
  lbg.fillStyle = '#ffffff';
  lbg.fillRect(0, 0, 256, 256);
  lbg.fillStyle = p.accent;
  lbg.font = `600 34px ${T.CN}`;
  lbg.textAlign = 'center';
  lbg.fillText('LUCKY DRAW', 128, 200);
  lbg.beginPath();
  lbg.moveTo(128, 150);
  lbg.bezierCurveTo(60, 100, 90, 40, 128, 75);
  lbg.bezierCurveTo(166, 40, 196, 100, 128, 150);
  lbg.fill();
  lb.add(
    mesh(
      rbox(0.22, 0.22, 0.22, 0.02),
      [std(p.soft2), std(p.soft2), std('#fff'), std('#fff'), std(0xffffff, { map: tex(lbc) }), std(p.soft2)],
      0,
      0.11,
      0,
    ),
  );
  lb.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.004, 24), std('#333'), 0, 0.222, 0));
  // little sign on an easel
  const sgn = group(g, -0.04, th + 0.02, 0.12, 0.05);
  sgn
    .add(
      mesh(
        new THREE.PlaneGeometry(0.26, 0.15),
        std(0xffffff, { map: T.boardSign(p, 'benefit', p.extras?.christmas ? 'A little perk · one for each guest' : '生咖特典 · 一人一份') }),
        0,
        0.1,
        0,
      ),
    )
    .children.at(-1).rotation.x = -0.25;
  sgn
    .add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 4), std('#c9a87a'), 0, 0.09, -0.04))
    .children.at(-1).rotation.x = 0.4;
  // fabric banner on the wall above (slight sag)
  const bw = 2.1,
    bh = 0.7,
    bg = new THREE.PlaneGeometry(bw, bh, 30, 6),
    bp = bg.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i),
      y = bp.getY(i);
    bp.setZ(i, Math.cos((x / bw) * Math.PI) * 0.02 + Math.sin(x * 9 + y * 3) * 0.004);
    bp.setY(i, y - Math.cos((x / bw) * Math.PI) * 0.025 * (0.5 - y / bh));
  }
  bg.computeVertexNormals();
  g.add(
    mesh(
      bg,
      std(0xffffff, { map: T.banner(p, name, window.CONTENT.date), roughness: 0.85, side: THREE.DoubleSide }),
      0,
      1.95,
      -0.36,
    ),
  );
  for (const s of [-1, 1])
    g.add(
      mesh(
        new THREE.SphereGeometry(0.018, 10, 8),
        std(p.accent, { metalness: 0.6, roughness: 0.3 }),
        s * (bw / 2 - 0.04),
        2.28,
        -0.34,
      ),
    );
  // Helvetiker supplies the embossed letters; other scripts use a foil-printed sign.
  const word = name.toUpperCase().trim();
  const glyphs = Array.from(word);
  if (word && glyphs.length <= 12 && glyphs.every((ch) => ch === ' ' || FONT.data.glyphs[ch]?.o)) {
    const sign = group(g, 0, 2.4, -0.36);
    const foil = std(p.foil, { metalness: 1, roughness: 0.2, envMapIntensity: 1.6 });
    let x = 0;
    for (const ch of glyphs) {
      if (ch === ' ') {
        x += 0.14;
        continue;
      }
      const letter = new TextGeometry(ch, {
        font: FONT,
        size: 0.25,
        depth: 0.03,
        curveSegments: 8,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.022,
        bevelSegments: 5,
      });
      letter.computeBoundingBox();
      const bounds = letter.boundingBox;
      const m = mesh(letter, foil, x - bounds.min.x, 0, 0);
      m.rotation.z = (sign.children.length % 2 ? 1 : -1) * 0.05;
      sign.add(m);
      x += bounds.max.x - bounds.min.x + 0.05;
    }
    const width = x - 0.05;
    sign.children.forEach((m) => { m.position.x -= width / 2; });
    sign.scale.setScalar(Math.min(1, bw / width));
  } else if (word) {
    const map = T.foilName(word, p);
    const aspect = map.image.width / map.image.height;
    const height = Math.min(0.37, bw / aspect);
    g.add(mesh(new THREE.PlaneGeometry(height * aspect, height),
      std(0xffffff, { map, transparent: true, alphaTest: 0.08, roughness: 0.36 }), 0, 2.54, -0.345));
  }
  // pretty wall frames either side of the banner
  if (p.extras.vintage) {
    VT.print(g, -1.32, 1.78, -0.4, 0, 0.36, 0.5, VT.drawRomanticize(p)); // above the turntable corner
  } else {
    framedPhoto(g, -1.32, 1.75, -0.38, 0, 0.32, 0.42, 3, '#ffffff', true);
    framedPhoto(g, 1.32, 1.75, -0.38, 0, 0.32, 0.42, 4, '#ffffff', true);
  }
  place('rubber_duck_toy', g, { x: 0.64, y: th + 0.02, z: 0.17, ry: -0.6, s: 0.55, sit: true });
  station(g, 'card');
  return { group: g, anchor: V(X0 + 0.7, 1.8, 0.55) };
}

// =================================================================
// dream: gacha machine
// =================================================================
export function gachaZone(p, root) {
  const g = group(root, -1.95, 0, 1.7, 0.45);
  const body = std(p.accent, { roughness: 0.25, metalness: 0.05 });
  const white = std('#ffffff', { roughness: 0.3 });
  const chromeM = std('#e9eef0', { metalness: 1, roughness: 0.18 });
  g.add(mesh(rbox(0.56, 0.72, 0.5, 0.06), body, 0, 0.42, 0));
  g.add(mesh(rbox(0.6, 0.06, 0.54, 0.025), white, 0, 0.06, 0));
  g.add(mesh(rbox(0.6, 0.05, 0.54, 0.025), white, 0, 0.8, 0));
  // front plate, knob, coin slot, chute
  g.add(mesh(rbox(0.36, 0.26, 0.02, 0.02), white, 0, 0.55, 0.255));
  const knob = group(g, 0, 0.55, 0.275);
  knob.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 32), chromeM, 0, 0, 0)).children.at(-1).rotation.x =
    Math.PI / 2;
  knob.add(mesh(rbox(0.16, 0.035, 0.035, 0.012), chromeM, 0, 0, 0.025));
  g.add(mesh(rbox(0.05, 0.012, 0.01, 0.004), std('#333'), 0.12, 0.63, 0.267));
  g.add(mesh(rbox(0.2, 0.13, 0.03, 0.02), std('#3b3b40', { roughness: 0.6 }), 0, 0.22, 0.25));
  g.add(mesh(rbox(0.19, 0.06, 0.01, 0.01), white, 0, 0.255, 0.27)).children.at(-1).rotation.x = -0.5;
  const lc = canvas(256, 64),
    lg = lc.getContext('2d');
  lg.fillStyle = '#fff';
  lg.fillRect(0, 0, 256, 64);
  lg.font = `46px ${T.AFTERGLOW}`;
  lg.fillStyle = p.accent;
  lg.textAlign = 'center';
  lg.fillText('LuckyDream', 128, 46, 240);
  g.add(mesh(new THREE.PlaneGeometry(0.34, 0.085), std(0xffffff, { map: tex(lc) }), 0, 0.72, 0.252));
  // glass globe + capsules
  const globe = mesh(
    new THREE.SphereGeometry(0.3, 48, 32),
    phys(0xffffff, { transmission: 1, roughness: 0.02, thickness: 0.05, ior: 1.4, transparent: true }),
    0,
    1.12,
    0,
    { cast: false },
  );
  g.add(globe);
  const R = rnd(3),
    capTop = new THREE.SphereGeometry(0.052, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    capBot = new THREE.SphereGeometry(0.052, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const cols = [p.accent, p.soft, '#bdeff3', p.third, '#ffffff', p.mint];
  const clear = phys('#ffffff', { roughness: 0.1, transmission: 0.6, thickness: 0.02, transparent: true });
  for (let i = 0; i < 34; i++) {
    const v = V(R() - 0.5, R() * 0.55 - 0.5, R() - 0.5)
      .normalize()
      .multiplyScalar(0.05 + R() * 0.18);
    const cap = group(g, v.x, 1.1 + v.y, v.z);
    cap.rotation.set(R() * 6, R() * 6, R() * 6);
    cap.add(mesh(capTop, phys(cols[i % cols.length], { roughness: 0.2, clearcoat: 1 })));
    cap.add(mesh(capBot, clear));
  }
  g.add(
    mesh(
      lathe(
        [
          [0, 0],
          [0.13, 0],
          [0.13, 0.04],
          [0.08, 0.07],
          [0, 0.08],
        ],
        40,
      ),
      body,
      0,
      1.4,
      0,
    ),
  );
  g.add(mesh(new THREE.SphereGeometry(0.03, 16, 12), white, 0, 1.49, 0));
  g.add(contactShadow(0.9, 0.8, 0.35, 0, 0));
  station(g, 'dream');
  return { group: g, knob, anchor: V(-1.7, 1.65, 1.8) };
}

// =================================================================
// film: polaroid garland + retro TV slideshow on the right wall
// =================================================================
export function filmZone(p, root, name) {
  // right wall, middle third (world z 0.15 … 1.45)
  const g = group(root, -X0 - 0.02, 0, 0.8, -Math.PI / 2);
  const clipM = std('#d9c3a5', { roughness: 0.6 });
  const frames = window.CONTENT.film.frames;
  const split = Math.ceil(frames.length / 2);
  for (const [y, sag, row] of [
    [2.46, 0.13, frames.slice(0, split)],
    [1.9, 0.11, frames.slice(split)],
  ]) {
    const pts = catenary(V(-0.62, y, 0.05), V(0.62, y, 0.05), sag, 24);
    g.add(
      new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff })),
    );
    for (const [i, frame] of row.entries()) {
      const pt = pts[Math.round(((i + 0.5) / row.length) * (pts.length - 1))];
      const ph = mesh(
        new THREE.PlaneGeometry(0.4, 0.32),
        std(0xffffff, { map: T.polaroid(frame.photo), roughness: 0.5, side: THREE.DoubleSide }),
        pt.x,
        pt.y - 0.17,
        0.06,
      );
      ph.rotation.z = (i % 2 ? 1 : -1) * 0.06;
      g.add(ph);
      g.add(mesh(rbox(0.018, 0.045, 0.012, 0.004), clipM, pt.x, pt.y - 0.01, 0.065));
    }
  }
  // side table + procedural retro TV with live slideshow
  const tbl = place('side_table_01', g, { x: 0, y: 0, z: 0.3, ry: 0, s: 1, sit: true });
  const ty = Math.max(0.45, topOf(tbl));
  const tv = group(g, 0, ty, 0.3);
  const shell = std(p.wall, { roughness: 0.35 });
  tv.add(mesh(rbox(0.42, 0.33, 0.32, 0.05), shell, 0, 0.18, 0));
  tv.add(mesh(rbox(0.32, 0.25, 0.02, 0.035), std('#20262a', { roughness: 0.3 }), -0.035, 0.19, 0.155));
  const slide = T.slideCanvas();
  T.drawSlide(slide, 0, name);
  const slideTex = tex(slide);
  const scr = basic(0xffffff, { map: slideTex });
  scr.color.setScalar(1.15);
  tv.add(mesh(rbox(0.29, 0.21, 0.01, 0.03), scr, -0.035, 0.19, 0.166, { cast: false }));
  for (const yy of [0.25, 0.16])
    tv
      .add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 16), std(p.accent, { roughness: 0.3 }), 0.165, yy, 0.16))
      .children.at(-1).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    const a = mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.28, 6),
      std('#e0e6e6', { metalness: 1, roughness: 0.2 }),
      s * 0.07,
      0.46,
      -0.05,
    );
    a.rotation.z = s * -0.5;
    tv.add(a);
  }
  // film strip on the wall, left of the polaroids
  const fc = canvas(128, 512),
    fg = fc.getContext('2d');
  fg.fillStyle = '#272c2e';
  fg.fillRect(0, 0, 128, 512);
  for (let y = 6; y < 512; y += 18) {
    fg.fillStyle = '#eef';
    fg.fillRect(8, y, 10, 8);
    fg.fillRect(110, y, 10, 8);
  }
  for (let i = 0; i < 4; i++) fg.drawImage(T.photo(88, 110, 'f' + (i + 1)), 20, 10 + i * 124);
  const strip = mesh(
    new THREE.PlaneGeometry(0.195, 0.78),
    std(0xffffff, { map: tex(fc), roughness: 0.3, side: THREE.DoubleSide }),
    -0.82,
    1.5,
    0.02,
  );
  strip.rotation.z = -0.06;
  g.add(strip);
  g.add(contactShadow(0.6, 0.6, 0.3, 0, 0.3));
  station(g, 'film');
  return { group: g, slide, slideTex, anchor: V(-X0 - 0.4, 2.65, 0.8) };
}

// =================================================================
// echo: heart post-it guest wall (right wall, front third) + guest book table
// =================================================================
export function guestZone(p, root) {
  const g = group(root, -X0 - 0.02, 0, 1.95, -Math.PI / 2);
  const board = group(g, 0, 1.6, 0.025);
  board.add(mesh(rbox(0.9, 1.0, 0.03, 0.015), std('#ffffff', { roughness: 0.5 }), 0, 0, 0));
  board.add(
    mesh(new THREE.PlaneGeometry(0.84, 0.94), std(0xffffff, { map: T.stickyBoard(p), roughness: 0.9 }), 0, 0, 0.017),
  );
  // pen holder hanging under the board
  board.add(
    mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.1, 20, 1, true),
      std(p.accent, { roughness: 0.4, side: THREE.DoubleSide }),
      0.36,
      -0.58,
      0.05,
    ),
  );
  for (let i = 0; i < 3; i++) {
    const pen = mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.14, 8),
      std(['#ffffff', p.accent, p.soft][i]),
      0.35 + i * 0.012,
      -0.52,
      0.05,
    );
    pen.rotation.z = (i - 1) * 0.15;
    board.add(pen);
  }
  // small round table in front with an open guest book and a sleeved coffee
  const t = group(g, -0.05, 0, 0.5, 0);
  t.add(mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 40), std(p.trim, { roughness: 0.35 }), 0, 0.68, 0));
  t.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.66, 12), std(p.desk), 0, 0.34, 0));
  t.add(mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.02, 32), std(p.desk), 0, 0.01, 0));
  const book = group(t, -0.04, 0.7, 0.02, 0.2);
  for (const s of [-1, 1]) {
    const cv = mesh(rbox(0.16, 0.01, 0.22, 0.004), std(p.accent, { roughness: 0.5 }), s * 0.082, 0, 0);
    cv.rotation.z = s * 0.06;
    book.add(cv);
    const pc = canvas(128, 176),
      pg = pc.getContext('2d');
    pg.fillStyle = '#fffdf6';
    pg.fillRect(0, 0, 128, 176);
    pg.strokeStyle = 'rgba(120,140,150,.35)';
    for (let y = 26; y < 176; y += 14) {
      pg.beginPath();
      pg.moveTo(10, y);
      pg.lineTo(118, y);
      pg.stroke();
    }
    pg.fillStyle = 'rgba(80,90,100,.7)';
    pg.font = `20px ${T.SCRIPT}`;
    pg.fillText(s < 0 ? 'Happy birthday!' : 'love you ♡', 12, 48);
    const pgm = mesh(rbox(0.15, 0.012, 0.21, 0.003), std(0xffffff, { map: tex(pc) }), s * 0.078, 0.008, 0);
    pgm.rotation.z = s * 0.06;
    book.add(pgm);
  }
  cup(p, t, 0.14, 0.695, -0.1);
  t.add(contactShadow(0.6, 0.6, 0.3, 0, 0));
  station(g, 'echo');
  return { group: g, anchor: V(-X0 - 0.45, 2.45, 1.95) };
}

// takeaway cup with a printed sleeve and a lid
export function cup(p, parent, x, y, z, s = 1) {
  const g = group(parent, x, y, z);
  g.scale.setScalar(s);
  g.add(
    mesh(
      new THREE.CylinderGeometry(0.042, 0.032, 0.13, 24),
      phys('#ffffff', { roughness: 0.3, clearcoat: 0.5 }),
      0,
      0.065,
      0,
    ),
  );
  g.add(
    mesh(
      new THREE.CylinderGeometry(0.0445, 0.039, 0.055, 24, 1, true),
      std(0xffffff, { map: T.sleeve(p, ''), roughness: 0.6 }),
      0,
      0.07,
      0,
    ),
  );
  g.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 24), std('#ffffff', { roughness: 0.4 }), 0, 0.136, 0));
  return g;
}

// =================================================================
// love: writing desk with a sealed letter + red pillar mailbox
// =================================================================
export function letterZone(p, root) {
  const g = group(root, 2.3, 0, -1.85, 0);
  // the cabinet model is 1.7 m wide and taller than the sill — scaled to a writing-desk size
  const desk = place('vintage_wooden_drawer_01', g, { x: 0, y: 0, z: 0, ry: 0, s: 0.75, sit: true, paint: p.desk });
  const top = Math.max(0.5, topOf(desk));
  const out = {};
  const env = group(g, 0.04, top, 0.12, 0.15);
  env.add(mesh(rbox(0.24, 0.006, 0.16, 0.002), std('#fffaf0', { roughness: 0.7 }), 0, 0.003, 0));
  const flap = new THREE.Shape();
  flap.moveTo(-0.12, 0);
  flap.lineTo(0.12, 0);
  flap.lineTo(0, -0.09);
  flap.closePath();
  const fl = mesh(new THREE.ShapeGeometry(flap), std('#f6efe2', { side: THREE.DoubleSide }), 0, 0.0065, -0.08);
  fl.rotation.x = -Math.PI / 2;
  env.add(fl);
  env.add(
    mesh(
      new THREE.CylinderGeometry(0.022, 0.024, 0.006, 24),
      std(p.accentDeep, { roughness: 0.35, metalness: 0.1 }),
      0,
      0.009,
      0.005,
    ),
  );
  const paper = mesh(rbox(0.21, 0.003, 0.28, 0.001), std('#ffffff', { roughness: 0.8 }), 0.32, top + 0.002, 0.1);
  paper.rotation.y = -0.25;
  g.add(paper);
  const pen = mesh(
    new THREE.CylinderGeometry(0.005, 0.004, 0.15, 10),
    std('#1e2a36', { roughness: 0.3, metalness: 0.4 }),
    0.36,
    top + 0.008,
    0.14,
  );
  pen.rotation.z = Math.PI / 2;
  pen.rotation.y = 0.9;
  g.add(pen);
  place('ceramic_vase_03', g, { x: -0.5, y: top, z: -0.16, s: 0.55, sit: true });
  flowers(p, g, -0.5, top + 0.12, -0.16, 8, 0.07, 5);
  if (p.extras.vintage) {
    VT.rotaryPhone(p, g, -0.24, top, -0.04, 0.35);
    const bs = VT.bookStack(p, g, 0.36, top, -0.2, -0.1, 2, false, 3);
    out.alarm = VT.alarmClock(p, g, 0.36, topOf(bs), -0.2, -0.2);
  } else framedPhoto(g, 0.02, top + 0.13, -0.15, -0.1, 0.14, 0.18, 1, '#ffffff', true).rotation.x = -0.1;
  // pillar mailbox
  const mb = group(g, -0.92, 0, 0.18, 0.3);
  const red = std(p.accent, { roughness: 0.3, metalness: 0.1 });
  mb.add(
    mesh(
      lathe(
        [
          [0, 0],
          [0.2, 0],
          [0.2, 0.06],
          [0.17, 0.08],
          [0.17, 0.95],
          [0.19, 0.98],
          [0.19, 1.02],
          [0, 1.02],
        ],
        40,
      ),
      red,
      0,
      0,
      0,
    ),
  );
  mb.add(mesh(new THREE.SphereGeometry(0.19, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 1.02, 0));
  mb.add(mesh(rbox(0.16, 0.025, 0.04, 0.01), std('#1d1d1f'), 0, 0.82, 0.16));
  const plc = canvas(256, 128),
    plg = plc.getContext('2d');
  plg.fillStyle = '#fff';
  plg.fillRect(0, 0, 256, 128);
  plg.font = `70px ${T.SCRIPT}`;
  plg.fillStyle = p.accentDeep;
  plg.textAlign = 'center';
  plg.fillText('letters', 128, 86);
  mb
    .add(
      mesh(
        new THREE.CylinderGeometry(0.172, 0.172, 0.12, 32, 1, true, -0.5, 1),
        std(0xffffff, { map: tex(plc) }),
        0,
        0.62,
        0,
      ),
    )
    .children.at(-1).rotation.y = Math.PI / 2 - Math.PI / 2;
  mb.add(contactShadow(0.6, 0.6, 0.35, 0, 0));
  g.add(contactShadow(1.3, 0.8, 0.3, 0, 0));
  station(g, 'love');
  return { group: g, ...out, anchor: V(1.85, 1.8, -1.6) };
}

// =================================================================
// decor: drinks counter, café table, menu board, chandelier, plants, balloons
// =================================================================
export function cakeChandelier(p, root) {
  return VT.chandelier(p, root, 0, H - 0.02, -0.45, VT.ribbonMaterial(p));
}

export function decor(p, root, name) {
  const out = { floaters: [] };
  // drinks counter along the right wall
  const c = group(root, -X0 - 0.36, 0, -0.78, -Math.PI / 2);
  const cw = 1.3,
    chh = 0.95;
  const panel = canvas(512, 256),
    pg = panel.getContext('2d');
  pg.fillStyle = '#ffffff';
  pg.fillRect(0, 0, 512, 256);
  pg.strokeStyle = p.mint;
  pg.lineWidth = 6;
  for (let x = 16; x < 512; x += 100) pg.strokeRect(x, 30, 84, 196);
  pg.fillStyle = p.accent;
  pg.fillRect(0, 0, 512, 10);
  let front = std(0xffffff, { map: tex(panel) });
  if (p.extras.tin) {
    const nm = VT.normalFrom(VT.tinHeight(), 3);
    nm.repeat.set(3, 2);
    front = std(p.vintage, {
      normalMap: nm,
      normalScale: new THREE.Vector2(0.9, 0.9),
      metalness: 0.35,
      roughness: 0.38,
    });
  }
  c.add(
    mesh(
      rbox(cw, chh, 0.55, 0.03),
      [std('#fff'), std('#fff'), std('#fff'), std('#fff'), front, std('#fff')],
      0,
      chh / 2,
      0,
    ),
  );
  c.add(
    mesh(rbox(cw + 0.08, 0.05, 0.62, 0.02), phys('#f7f4f0', { roughness: 0.2, clearcoat: 0.8 }), 0, chh + 0.025, 0),
  );
  place('CashRegister_01', c, { x: -0.38, y: chh + 0.05, z: -0.05, ry: 0, s: 0.8, sit: true });
  // cup tower (컵홀더 cups stacked 4-3-2-1)
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 4 - row; i++) cup(p, c, -0.05 + (i + row / 2) * 0.095, chh + 0.05 + row * 0.142, 0.1);
  // cake display cloche
  const cl = group(c, 0.5, chh + 0.05, -0.08);
  cl.add(
    mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.015, 40),
      phys('#ffffff', { roughness: 0.1, clearcoat: 1 }),
      0,
      0.008,
      0,
    ),
  );
  cl.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 40), phys('#fffaf4', { roughness: 0.5 }), 0, 0.06, 0));
  cl.add(mesh(new THREE.SphereGeometry(0.018, 12, 10), phys(p.accent, { clearcoat: 1, roughness: 0.15 }), 0, 0.115, 0));
  cl.add(
    mesh(
      new THREE.SphereGeometry(0.14, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      phys('#ffffff', { transmission: 1, roughness: 0.03, thickness: 0.01, transparent: true }),
      0,
      0.015,
      0,
      { cast: false },
    ),
  );
  c.add(contactShadow(1.5, 0.66, 0.3, 0, 0.02));
  // menu board hanging above the counter
  if (p.extras.vintage) out.wallClock = VT.wallClock(p, c, -0.6, 2.18, -0.3, 0);
  const mbd = group(c, 0, 1.85, -0.31);
  mbd.add(mesh(rbox(0.62, 0.84, 0.04, 0.015), std('#c9a87a', { roughness: 0.6 }), 0, 0, 0));
  mbd.add(
    mesh(
      new THREE.PlaneGeometry(0.56, 0.78),
      std(0xffffff, { map: T.menuBoard(p, name), roughness: 0.95 }),
      0,
      0,
      0.021,
    ),
  );

  // café table with two chairs, cups and a bud vase
  const ct = group(root, 1.45, 0, 0.75, 0);
  place('round_wooden_table_02', ct, { x: 0, y: 0, z: 0, s: 0.9, sit: true, paint: p.trim });
  place('gallinera_chair', ct, { x: -0.55, y: 0, z: 0.05, ry: Math.PI / 2, s: 1, sit: true, paint: p.chair });
  place('gallinera_chair', ct, { x: 0.15, y: 0, z: 0.6, ry: Math.PI + 0.2, s: 1, sit: true, paint: p.chair });
  const tt = Math.max(0.6, topOf(ct.children[0]));
  cup(p, ct, -0.12, tt, 0.05);
  cup(p, ct, 0.1, tt, 0.12);
  place('ceramic_vase_01', ct, { x: 0.02, y: tt, z: -0.12, s: 0.45, sit: true });
  flowers(p, ct, 0.02, tt + 0.13, -0.12, 6, 0.05, 9);
  ct.add(contactShadow(1.5, 1.4, 0.25, -0.1, 0.2));

  // plants and a vase of flowers on the window sills
  if (p.extras.vintage) {
    // vintage corner from the collage: stacked mint trunks, suitcase turntable, mixtapes
    const vc = group(root, X0 + 0.29, 0, 2.02, Math.PI / 2);
    VT.trunk(p, vc, 0, 0, 0, 0.62, 0.3, 0.4);
    VT.trunk(p, vc, 0.02, 0.3, 0.01, 0.52, 0.25, 0.36, 0.06);
    out.turntable = VT.turntable(p, vc, 0.0, 0.55, 0.02, -0.04);
    VT.cassette(p, vc, -0.2, 0.034, 0.27, -1.2, 0.2, 'HAPPY BIRTHDAY');
    VT.cassette(p, vc, 0.12, 0.007, 0.33, -Math.PI / 2, -0.5, `FOR ${name.toUpperCase()} ♡`);
    vc.add(contactShadow(0.9, 0.7, 0.35, 0, 0.05));
    place('potted_plant_04', root, { x: -X0 - 0.3, y: 0, z: 2.3, s: 1.3, sit: true });
    VT.bookStack(p, root, 2.04, 0.89, Z0 + 0.1, 0.1, 4, true, 1);
    VT.bookStack(p, root, 0.25, 0.89, Z0 + 0.1, -0.08, 3, true, 2);
  } else place('potted_plant_04', root, { x: X0 + 0.35, y: 0, z: 2.15, s: 1.4, sit: true });
  place('potted_plant_04', root, { x: -X0 - 0.4, y: 0, z: -2.1, s: 1.2, sit: true });
  for (const [x, s] of [
    [-2.25, 1],
    [2.25, 3],
  ]) {
    place('ceramic_vase_01', root, { x, y: 0.88, z: Z0 + 0.1, s: 0.6, sit: true });
    flowers(p, root, x, 1.05, Z0 + 0.1, 10, 0.08, s);
  }

  // floating balloons near the ceiling: fixed spots clear of the lamp, garland, hearts and walls
  [
    [-1.55, 2.8, -0.85],
    [-0.85, 2.95, 0.65],
    [0.95, 2.85, -1.15],
    [1.75, 2.92, 0.15],
    [-2.0, 2.72, 1.25],
    [2.2, 2.8, 1.15],
    [0.35, 3.0, 1.15],
    [-0.35, 2.85, -1.35],
  ].forEach(([x, y, z], i) => {
    const r = 0.16 + (i % 3) * 0.02;
    const b = balloon(p, root, x, y, z, r, p.balloons[i % p.balloons.length]);
    if (p.extras.christmas) {
      // Turn the floating balloons into glossy baubles hung from the cottage ceiling.
      b.add(
        mesh(
          new THREE.CylinderGeometry(0.23, 0.23, 0.2, 14),
          std('#e8b94d', { metalness: 0.78, roughness: 0.24 }),
          0,
          1.035,
          0,
          { cast: false },
        ),
      );
      const top = y + r * 1.16;
      root.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([V(x, top, z), V(x + (i % 2 ? 0.025 : -0.02), 3.18, z + 0.01)]),
          new THREE.LineBasicMaterial({ color: p.soft, transparent: true, opacity: 0.9 }),
        ),
      );
    } else {
      b.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([V(0, -1, 0), V(0.1, -3.5, 0.05), V(-0.05, -6, 0)]),
          new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }),
        ),
      );
    }
    out.floaters.push({ o: b, y, ph: i * 0.8 });
  });

  // palette extras from the references
  if (p.extras.disco) out.disco = VT.discoBall(p, root, 1.45, 2.48, 0.75, H);
  if (p.extras.pearls) {
    // pearl swags around the cake table (mint-core collage)
    const pg2 = new THREE.SphereGeometry(1, touchRoom ? 6 : 10, touchRoom ? 4 : 8),
      pm = phys('#fffdf8', { roughness: 0.18, clearcoat: 1, iridescence: 0.7 });
    const n = 10,
      per = 18,
      im = new THREE.InstancedMesh(pg2, pm, n * per),
      m4 = new THREE.Matrix4();
    for (let sw = 0; sw < n; sw++)
      for (let k = 0; k < per; k++) {
        const t = k / (per - 1),
          a = ((sw + t) / n) * Math.PI * 2,
          r = 0.665,
          y = 0.765 - Math.sin(t * Math.PI) * 0.1;
        m4.compose(V(Math.cos(a) * r, y, Math.sin(a) * r - 0.45), new THREE.Quaternion(), V(0.011, 0.011, 0.011));
        im.setMatrixAt(sw * per + k, m4);
      }
    root.add(im);
  }
  if (p.extras.grapes) {
    // green grapes on the café table (lavender bedding photo)
    const gp = group(root, 1.45 + 0.2, tt + 0.002, 0.75 - 0.08);
    gp.add(
      mesh(
        lathe(
          [
            [0, 0],
            [0.07, 0],
            [0.085, 0.01],
          ],
          24,
        ),
        phys('#ffffff', { roughness: 0.15, clearcoat: 1 }),
        0,
        0.005,
        0,
      ),
    );
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        rr = 0.012 + (i % 4) * 0.012;
      gp.add(
        mesh(
          new THREE.SphereGeometry(0.014, 12, 10),
          phys('#a9cf6a', { roughness: 0.25, clearcoat: 1, transmission: 0.2 }),
          Math.cos(a) * rr,
          0.025 + Math.floor(i / 7) * 0.02,
          Math.sin(a) * rr,
        ),
      );
    }
  }

  return out;
}

export function windowPortrait(p, root) {
  // angel photo frame hanging in the centre window (the cord starts here)
  const af = group(root, 0, 1.74, Z0 + 0.22);
  const hc = canvas(256, 256),
    hg = hc.getContext('2d'),
    hgr = hg.createRadialGradient(128, 128, 70, 128, 128, 128);
  hgr.addColorStop(0, 'rgba(255,255,255,1)');
  hgr.addColorStop(1, 'rgba(255,255,255,0)');
  hg.fillStyle = hgr;
  hg.fillRect(0, 0, 256, 256);
  const halo = basic(0xffffff, { map: tex(hc), transparent: true, depthWrite: false });
  halo.color.setScalar(1.3);
  af.add(mesh(new THREE.PlaneGeometry(1.0, 1.15), halo, 0, 0, -0.01, { cast: false, receive: false }));
  af.add(mesh(rbox(0.6, 0.72, 0.03, 0.01), std('#ffffff', { roughness: 0.3 }), 0, 0, 0));
  const portrait = mesh(new THREE.PlaneGeometry(0.54, 0.65), basic(0xffffff, { map: T.angelPhoto() }), 0, 0, 0.016, {
    cast: false,
  });
  af.add(portrait);
  for (const s of [-1, 1])
    af.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([V(s * 0.25, 0.36, 0), V(0, 0.97, 0)]),
        new THREE.LineBasicMaterial({ color: p.accent }),
      ),
    );
  const bow = group(af, 0, 0.38, 0.02);
  const bowM = VT.ribbonMaterial(p);
  bow.add(mesh(new THREE.SphereGeometry(0.025, 12, 10), bowM));
  for (const k of [-1, 1]) {
    const l = mesh(new THREE.TorusGeometry(0.05, 0.016, 8, 16), bowM, k * 0.05, 0, 0);
    l.scale.set(1, 0.6, 0.5);
    bow.add(l);
  }
  af.scale.setScalar(1.5);
  station(af, 'angel');
}
