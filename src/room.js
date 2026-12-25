// The café shell: checker floor, panelled walls, the lace bay window, string
// lights and the pennant garland.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mesh, rbox, std, phys, basic, tex, canvas, V } from './util.js';
import * as T from './textures.js';
import { ribbonMaterial, normalFrom } from './vintage.js';

export const ROOM = { W: 7, D: 5, H: 3.2 };
const { W, D, H } = ROOM;
const X0 = -W / 2,
  Z0 = -D / 2;

// windows on the back wall: centre x and width
export const WINDOWS = [
  [-2.25, 1.35],
  [0, 1.75],
  [2.25, 1.35],
];
const SILL = 0.85,
  WTOP = 2.75;

function merged(parts, mat, opts) {
  const geos = parts.map(([geo, x, y, z, ry = 0]) => {
    const g = geo.clone();
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return g;
  });
  return mesh(mergeGeometries(geos), mat, 0, 0, 0, opts);
}

export function buildRoom(root, p) {
  const room = new THREE.Group();
  root.add(room);
  const anim = [];

  // ---------- materials ----------
  const wpTex = tex(T.wallpaper(p), { rep: [W / 0.9, (H - 1) / 0.9] });
  const ph = canvas(256, 256),
    phg = ph.getContext('2d');
  for (let i = 0; i < 9000; i++) {
    const v = 100 + Math.random() * 80;
    phg.fillStyle = `rgb(${v},${v},${v})`;
    phg.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1);
  }
  const paperN = normalFrom(ph, 1.2);
  paperN.repeat.set(6, 4);
  const wallMat = std(0xffffff, {
    map: wpTex,
    roughness: 0.85,
    normalMap: paperN,
    normalScale: new THREE.Vector2(0.35, 0.35),
  });
  const wpSide = wpTex.clone();
  wpSide.repeat.set(D / 0.9, (H - 1) / 0.9);
  wpSide.needsUpdate = true;
  const wallMatSide = std(0xffffff, {
    map: wpSide,
    roughness: 0.85,
    normalMap: paperN,
    normalScale: new THREE.Vector2(0.35, 0.35),
  });
  const mint = std(p.mint, { roughness: 0.55 });
  const mintDeep = std(p.mintDeep, { roughness: 0.5 });
  const trim = std(p.trim, { roughness: 0.45 });

  // ---------- floor ----------
  const ft = tex(T.floorTiles(p), { rep: [W / 4, D / 4] });
  const fr = tex(T.floorRough(), { rep: [W / 1, D / 1], srgb: false });
  // grout recess as a normal map (tiles 0.5 m, 8 per texture like floorTiles)
  const gh = canvas(512, 512),
    ghg = gh.getContext('2d');
  ghg.fillStyle = '#fff';
  ghg.fillRect(0, 0, 512, 512);
  ghg.fillStyle = '#000';
  for (let i = 0; i <= 8; i++) {
    ghg.fillRect(i * 64 - 2, 0, 4, 512);
    ghg.fillRect(0, i * 64 - 2, 512, 4);
  }
  ghg.filter = 'blur(1.5px)';
  ghg.drawImage(gh, 0, 0);
  const fn = normalFrom(gh, 4);
  fn.repeat.set(W / 4, D / 4);
  const floor = mesh(
    new THREE.PlaneGeometry(W, D),
    std(0xffffff, {
      map: ft,
      normalMap: fn,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.92,
      envMapIntensity: 0.25,
    }) /* matte tiles: no mirror sheen */,
    0,
    0,
    0,
    { cast: false },
  );
  floor.rotation.x = -Math.PI / 2;
  room.add(floor);
  room.add(mesh(rbox(W + 0.34, 0.3, D + 0.34, 0.06), trim, 0, -0.151, 0.0, { cast: false }));
  room.add(mesh(rbox(W + 0.2, 0.08, D + 0.2, 0.03), mintDeep, 0, -0.33, 0, { cast: false }));

  // ---------- side walls ----------
  const T_ = 0.16;
  for (const side of [-1, 1]) {
    const x = side * (W / 2 + T_ / 2);
    room.add(
      mesh(new THREE.BoxGeometry(T_, H, D + T_ * 2), [wallMatSide, wallMatSide, trim, trim, trim, trim], x, H / 2, 0, {
        cast: false,
      }),
    );
    const ix = side * (W / 2) - side * 0.02;
    // wainscot board + moldings
    const parts = [],
      trims = [];
    parts.push([new THREE.BoxGeometry(0.04, 1.0, D), ix, 0.5, 0]);
    const pw = D / 5;
    for (let i = 0; i < 5; i++) {
      const cz = Z0 + pw * (i + 0.5);
      const fw = pw - 0.2,
        fh = 0.56,
        fy = 0.52;
      trims.push([rbox(0.04, 0.035, fw, 0.012), ix - side * 0.03, fy + fh / 2, cz]);
      trims.push([rbox(0.04, 0.035, fw, 0.012), ix - side * 0.03, fy - fh / 2, cz]);
      trims.push([rbox(0.04, fh, 0.035, 0.012), ix - side * 0.03, fy, cz - fw / 2]);
      trims.push([rbox(0.04, fh, 0.035, 0.012), ix - side * 0.03, fy, cz + fw / 2]);
    }
    trims.push([rbox(0.07, 0.06, D, 0.02), ix - side * 0.03, 1.0, 0]); // chair rail
    trims.push([rbox(0.05, 0.13, D, 0.015), ix - side * 0.03, 0.065, 0]); // baseboard
    trims.push([rbox(0.09, 0.09, D, 0.03), ix - side * 0.04, H - 0.05, 0]); // crown
    room.add(merged(parts, mint, { cast: false }));
    room.add(merged(trims, trim, { cast: false }));
  }

  // ---------- back wall with the bay of three windows ----------
  const bz = Z0 - T_ / 2;
  const segs = [],
    wains = [];
  let cursor = X0 - T_;
  const edges = WINDOWS.map(([cx, w]) => [cx - w / 2 - 0.12, cx + w / 2 + 0.12]);
  for (const [a, b] of edges) {
    segs.push([cursor, a]);
    cursor = b;
  }
  segs.push([cursor, -X0 + T_]);
  for (const [a, b] of segs) {
    room.add(
      mesh(new THREE.BoxGeometry(b - a, H, T_), [trim, trim, trim, trim, wallMat, trim], (a + b) / 2, H / 2, bz, {
        cast: false,
      }),
    );
  }
  for (const [a, b] of edges) {
    room.add(mesh(new THREE.BoxGeometry(b - a, SILL, T_), wallMat, (a + b) / 2, SILL / 2, bz, { cast: false }));
    room.add(
      mesh(new THREE.BoxGeometry(b - a, H - WTOP, T_), wallMat, (a + b) / 2, WTOP + (H - WTOP) / 2, bz, {
        cast: false,
      }),
    );
  }
  // back wainscot + rail + base
  wains.push([new THREE.BoxGeometry(W, SILL, 0.04), 0, SILL / 2, Z0 + 0.02]);
  room.add(merged(wains, mint, { cast: false }));
  const btr = [];
  btr.push([rbox(W, 0.13, 0.05, 0.015), 0, 0.065, Z0 + 0.05]);
  btr.push([rbox(W, 0.09, 0.09, 0.03), 0, H - 0.05, Z0 + 0.04]);
  for (let i = 0; i < 7; i++) {
    const cx = X0 + (W / 7) * (i + 0.5),
      fw = W / 7 - 0.2;
    btr.push([rbox(fw, 0.035, 0.04, 0.012), cx, 0.66, Z0 + 0.05]);
    btr.push([rbox(fw, 0.035, 0.04, 0.012), cx, 0.2, Z0 + 0.05]);
    btr.push([rbox(0.035, 0.46, 0.04, 0.012), cx - fw / 2, 0.43, Z0 + 0.05]);
    btr.push([rbox(0.035, 0.46, 0.04, 0.012), cx + fw / 2, 0.43, Z0 + 0.05]);
  }
  room.add(merged(btr, trim, { cast: false }));

  // outside light behind the glass (over-exposed; blooms)
  const out = basic(0xffffff, { map: T.outside(p) });
  out.color.setScalar(1.18);
  room.add(mesh(new THREE.PlaneGeometry(W + 2, 3.2), out, 0, 1.75, Z0 - 0.9, { cast: false, receive: false }));

  const frameMat = std(p.frame, { roughness: 0.45 });
  const lace = T.laceAlpha(512, 1024);
  const laceMat = std(0xffffff, {
    alphaMap: lace,
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.9,
    depthWrite: false,
  });
  const laceSide = T.laceAlpha(512, 1024, { base: 150 });
  const drapeMat = std(0xffffff, {
    alphaMap: laceSide,
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.9,
    depthWrite: false,
  });
  const ribbon = ribbonMaterial(p);
  const glass = phys(0xffffff, { transparent: true, opacity: 0.08, roughness: 0.05, depthWrite: false });

  for (const [cx, w] of WINDOWS) {
    const h = WTOP - SILL,
      cy = SILL + h / 2,
      z = Z0 - 0.02;
    const fp = [];
    fp.push([rbox(w + 0.16, 0.1, 0.12, 0.03), cx, WTOP + 0.02, z]);
    fp.push([rbox(0.1, h + 0.1, 0.12, 0.03), cx - w / 2 - 0.03, cy, z]);
    fp.push([rbox(0.1, h + 0.1, 0.12, 0.03), cx + w / 2 + 0.03, cy, z]);
    const n = w > 1.5 ? 3 : 2;
    for (let i = 1; i < n; i++) fp.push([rbox(0.045, h, 0.06, 0.015), cx - w / 2 + (w * i) / n, cy, z]);
    const tr = WTOP - 0.5;
    fp.push([rbox(w, 0.05, 0.06, 0.015), cx, tr, z]);
    room.add(merged(fp, frameMat));
    // arched tracery in the transom
    for (let i = 0; i < n; i++) {
      const ax = cx - w / 2 + (w * (i + 0.5)) / n,
        r = Math.min(w / n, 0.5) * 0.36;
      const arc = mesh(new THREE.TorusGeometry(r, 0.016, 8, 24, Math.PI), frameMat, ax, tr + 0.03, z);
      room.add(arc);
      const c1 = mesh(
        new THREE.TorusGeometry(r * 0.32, 0.012, 6, 16, Math.PI * 1.6),
        frameMat,
        ax - r * 1.05,
        tr + r * 0.6,
        z,
      );
      room.add(c1);
      const c2 = c1.clone();
      c2.position.x = ax + r * 1.05;
      c2.rotation.z = Math.PI * 0.4;
      room.add(c2);
    }
    // sill
    room.add(mesh(rbox(w + 0.4, 0.06, 0.32, 0.02), trim, cx, SILL + 0.01, Z0 + 0.08));
    room.add(mesh(new THREE.PlaneGeometry(w, h), glass, cx, cy, z - 0.03, { cast: false, receive: false }));
    // lace panel with soft folds
    const lg = new THREE.PlaneGeometry(w * 0.98, h * 0.98, 48, 1);
    const pos = lg.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 18) * 0.018);
    lg.computeVertexNormals();
    const lp = mesh(lg, laceMat, cx, cy, z + 0.05, { cast: false });
    lp.renderOrder = 2;
    room.add(lp);
    // gathered side drapes with ribbon tie-backs
    for (const s of [-1, 1]) {
      const dw = 0.42,
        dg = new THREE.PlaneGeometry(dw, h + 0.25, 24, 24),
        dp = dg.attributes.position;
      const tie = 0.5; // relative height of the tie-back
      for (let i = 0; i < dp.count; i++) {
        const u = dp.getX(i) / dw + 0.5,
          v = dp.getY(i) / (h + 0.25) + 0.5;
        const pinch = 1 - 0.62 * Math.exp(-((v - tie) ** 2) / 0.02);
        const xEdge = s < 0 ? 0 : 1;
        const nx = xEdge + (u - xEdge) * pinch;
        dp.setX(i, (nx - 0.5) * dw);
        dp.setZ(i, Math.sin(u * Math.PI * 5) * 0.035 * pinch + 0.04 * (1 - pinch));
      }
      dg.computeVertexNormals();
      const dx = cx + s * (w / 2 - dw / 2 + 0.06);
      const dm = mesh(dg, drapeMat, dx, cy + 0.08, z + 0.12, { cast: false });
      dm.renderOrder = 3;
      room.add(dm);
      const bx = s < 0 ? dx - dw / 2 + 0.06 : dx + dw / 2 - 0.06,
        by = SILL + h * tie + 0.12;
      const knot = mesh(new THREE.SphereGeometry(0.03, 12, 10), ribbon, bx, by, z + 0.17);
      room.add(knot);
      for (const k of [-1, 1]) {
        const loop = mesh(new THREE.TorusGeometry(0.05, 0.016, 8, 16), ribbon, bx + k * 0.05, by + 0.01, z + 0.17);
        loop.scale.set(1, 0.6, 0.5);
        loop.rotation.z = k * 0.3;
        room.add(loop);
        const tail = mesh(rbox(0.03, 0.16, 0.008, 0.004), ribbon, bx + k * 0.025, by - 0.09, z + 0.17);
        tail.rotation.z = k * 0.25;
        room.add(tail);
      }
    }
  }
  // "Blue Angel Café" decal on the centre transom glass
  function addWindowDecal() {
    const dc = mesh(
      new THREE.PlaneGeometry(1.4, 0.35),
      basic(0xffffff, { map: T.decal(window.CONTENT.cafe), transparent: true, depthWrite: false }),
      0,
      WTOP - 0.25,
      Z0 + 0.03,
      { cast: false, receive: false },
    );
    dc.renderOrder = 4;
    room.add(dc);
  }

  // ---------- string lights along the top of the walls ----------
  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.022, 10, 8);
  const bulbMat = basic(0xffffff);
  bulbMat.color.setRGB(3.0, 2.7, 2.35);
  const wireMat = new THREE.LineBasicMaterial({ color: 0xd8e6e2 });
  const strand = (a, b, sag, n) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        pnt = a.clone().lerp(b, t);
      pnt.y -= Math.sin(t * Math.PI) * sag;
      pts.push(pnt);
    }
    room.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    pts.forEach((pt, i) => {
      if (i % 2 === 0) bulbs.push(pt.clone().add(V(0, -0.03, 0)));
    });
  };
  const y = H - 0.18;
  for (let i = 0; i < 4; i++) strand(V(X0 + 0.06, y, Z0 + i * 1.25), V(X0 + 0.06, y, Z0 + (i + 1) * 1.25), 0.22, 14);
  for (let i = 0; i < 4; i++) strand(V(-X0 - 0.06, y, Z0 + i * 1.25), V(-X0 - 0.06, y, Z0 + (i + 1) * 1.25), 0.22, 14);
  for (let i = 0; i < 5; i++) strand(V(X0 + i * 1.4, y, Z0 + 0.08), V(X0 + (i + 1) * 1.4, y, Z0 + 0.08), 0.2, 14);
  const bulbIM = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbs.length);
  const m4 = new THREE.Matrix4();
  bulbs.forEach((b, i) => {
    m4.makeTranslation(b.x, b.y, b.z);
    bulbIM.setMatrixAt(i, m4);
  });
  room.add(bulbIM);

  // ---------- pennant garland: MERRY CHRISTMAS for the holiday cottage ----------
  const xmas = Boolean(p.extras?.christmas);
  const word = xmas ? 'MERRY CHRISTMAS' : 'HAPPY BIRTHDAY';
  const flags = new THREE.Group();
  room.add(flags);
  const cols = xmas
    ? [
        [p.accent, '#fff4d4'],
        ['#fff4d4', p.accent],
        ['#174f3e', '#ffe6a0'],
        [p.soft, '#642030'],
      ]
    : [
        [p.accent, '#ffffff'],
        ['#ffffff', p.accent],
        [p.mint, '#ffffff'],
        [p.soft, p.accentDeep],
      ];
  const n = word.length;
  const ga = V(-2.9, 2.98, -2.15),
    gb = V(2.9, 2.98, -2.15);
  const gpts = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      pnt = ga.clone().lerp(gb, t);
    pnt.y -= Math.sin(t * Math.PI) * 0.32;
    gpts.push(pnt);
    if (word[i] === ' ') continue;
    const [bg, fg] = cols[i % cols.length];
    const f = mesh(
      new THREE.PlaneGeometry(0.26, 0.33),
      std(0xffffff, { map: T.letterFlag(word[i], bg, fg), side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }),
      pnt.x,
      pnt.y - 0.16,
      pnt.z,
    );
    f.rotation.z = (t - 0.5) * -0.25;
    flags.add(f);
  }
  const gl = [ga, ...gpts, gb];
  flags.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3(gl).getPoints(60)),
      new THREE.LineBasicMaterial({ color: 0xffffff }),
    ),
  );

  // ceiling beam for the chandelier
  room.add(mesh(rbox(W + 0.3, 0.12, 0.16, 0.03), trim, 0, H + 0.02, -0.5));

  return { room, anim, bulbs: bulbIM, bulbMat, addWindowDecal };
}
