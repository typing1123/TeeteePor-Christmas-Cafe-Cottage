// Bokbear — a little Three.js plush commissioned for TeeteePor's Christmas
// cottage. The model is built entirely from procedural geometry and painted
// canvas details; it does not depend on an external 3D model or texture server.
import * as THREE from 'three';
import { mesh, phys, basic, group, canvas, tex } from './util.js';

const coarse = () => matchMedia('(pointer: coarse)').matches;

function plushGradient(stops) {
  const c = canvas(16, 192);
  const g = c.getContext('2d');
  const gradient = g.createLinearGradient(0, 0, 0, 192);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  g.fillStyle = gradient;
  g.fillRect(0, 0, 16, 192);
  return tex(c);
}

function plush(map, extra = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map,
    roughness: 0.67,
    metalness: 0,
    sheen: 0.42,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color('#fff5e5'),
    clearcoat: 0.05,
    ...extra,
  });
}

function crownTexture() {
  const c = canvas(256, 128);
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 128);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 70px Arial, Helvetica, sans-serif';
  g.fillStyle = '#754615';
  g.shadowColor = 'rgba(255,232,169,.55)';
  g.shadowBlur = 2;
  g.shadowOffsetY = 0;
  g.fillText('TTP', 128, 68, 220);
  return tex(c);
}

export function buildBokBear() {
  const low = coarse();
  const bear = new THREE.Group();
  bear.name = 'Bokbear';
  bear.userData.kind = 'mascot';
  const blobGeo = new THREE.SphereGeometry(1, low ? 18 : 36, low ? 12 : 24);
  const add = (parent, mat, x, y, z, sx, sy, sz, rz = 0, rx = 0, opts = {}) => {
    const b = mesh(blobGeo, mat, x, y, z, opts);
    b.scale.set(sx, sy, sz);
    b.rotation.z = rz;
    b.rotation.x = rx;
    parent.add(b);
    return b;
  };

  // Ivory plush with warm apricot extremities, following the 3D character sheet.
  const cream = plushGradient([[0, '#fffaf0'], [0.54, '#fff7e8'], [1, '#ffe7c9']]);
  const ears = plushGradient([[0, '#fff9ea'], [0.3, '#ffe9ce'], [0.63, '#f9bb82'], [1, '#ed8e50']]);
  const bodyCream = plushGradient([[0, '#fffaf0'], [0.45, '#fff4e2'], [0.8, '#ffe3c5'], [1, '#f7c99c']]);
  const handPeach = plushGradient([[0, '#ffe2be'], [0.46, '#f9b97c'], [1, '#ed8e50']]);
  const footPeach = plushGradient([[0, '#ffdab1'], [0.48, '#f9b478'], [1, '#ed8e50']]);
  const headMat = plush(cream);
  const earMat = plush(ears);
  const bodyMat = plush(bodyCream);
  const limbMat = plush(handPeach, { sheen: 0.48 });
  const footMat = plush(footPeach);

  // Feet and legs first; the round tummy overlaps them like a sewn plush.
  add(bear, footMat, -0.091, 0.086, 0.025, 0.076, 0.087, 0.083);
  add(bear, footMat, 0.091, 0.086, 0.025, 0.076, 0.087, 0.083);
  add(bear, bodyMat, 0, 0.252, 0.0, 0.147, 0.165, 0.116);

  // Stubby arms hang at either side, tilted inward where they meet the collar.
  add(bear, limbMat, -0.163, 0.282, 0.025, 0.058, 0.112, 0.065, -0.17);
  add(bear, limbMat, 0.163, 0.282, 0.025, 0.058, 0.112, 0.065, 0.17);

  // Big ivory head framed by long, floppy ears that fade to apricot at their tips.
  add(bear, earMat, -0.246, 0.551, -0.018, 0.097, 0.148, 0.075, -0.3);
  add(bear, earMat, 0.246, 0.551, -0.018, 0.097, 0.148, 0.075, 0.3);
  add(bear, headMat, 0, 0.504, 0.0, 0.236, 0.201, 0.184);

  // Rosy cheeks.
  const blush = phys('#f48f99', { roughness: 0.82, sheen: 0.3, transparent: true, opacity: 0.58, depthWrite: false });
  add(bear, blush, -0.126, 0.459, 0.146, 0.036, 0.025, 0.008, 0, 0, { cast: false });
  add(bear, blush, 0.126, 0.459, 0.146, 0.036, 0.025, 0.008, 0, 0, { cast: false });

  // Glossy oval eyes with layered catchlights.
  const eyeMat = phys('#4a2a20', { roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.06 });
  const shine = basic('#ffffff');
  for (const s of [-1, 1]) {
    add(bear, eyeMat, s * 0.083, 0.525, 0.171, 0.031, 0.042, 0.019, s * -0.04, 0, { cast: false });
    add(bear, shine, s * 0.083 - 0.009, 0.539, 0.19, 0.0105, 0.0125, 0.004, 0, 0, { cast: false, receive: false });
    add(bear, shine, s * 0.083 + 0.011, 0.513, 0.189, 0.0042, 0.005, 0.0025, 0, 0, { cast: false, receive: false });
  }

  // Tiny raised brows drawn with thin partial tori.
  const browMat = phys('#79584b', { roughness: 0.6 });
  for (const s of [-1, 1]) {
    const brow = mesh(new THREE.TorusGeometry(0.021, 0.0034, 6, low ? 8 : 14, Math.PI), browMat, s * 0.078, 0.579, 0.159, { cast: false });
    brow.rotation.z = s * -0.08;
    bear.add(brow);
  }

  // Cream muzzle, cocoa nose and the little stitched teddy smile.
  const muzzleMat = phys('#fff8e8', { roughness: 0.78, sheen: 0.35, sheenColor: new THREE.Color('#fff4d8') });
  add(bear, muzzleMat, 0, 0.477, 0.169, 0.072, 0.052, 0.039, 0, 0, { cast: false });
  const cocoa = phys('#422b27', { roughness: 0.22, clearcoat: 0.6 });
  add(bear, cocoa, 0, 0.494, 0.204, 0.026, 0.0185, 0.0135, 0, 0, { cast: false });
  const stitch = phys('#4a302b', { roughness: 0.5 });
  const mouthPath = (pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0.207))), 12, 0.0034, 5, false);
  bear.add(mesh(mouthPath([[0, 0.48], [0, 0.474], [0, 0.463]]), stitch, 0, 0, 0, { cast: false }));
  bear.add(mesh(mouthPath([[0, 0.463], [-0.014, 0.454], [-0.028, 0.453], [-0.041, 0.463]]), stitch, 0, 0, 0, { cast: false }));
  bear.add(mesh(mouthPath([[0, 0.463], [0.014, 0.454], [0.028, 0.453], [0.041, 0.463]]), stitch, 0, 0, 0, { cast: false }));

  // A soft string of ivory pearls around the neck.
  const pearlMat = phys('#fffaf0', { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 0.3, sheen: 0.3 });
  const pearlGeo = new THREE.SphereGeometry(1, low ? 8 : 14, low ? 6 : 10);
  const pearl = (parent, x, y, z, r) => {
    const p = mesh(pearlGeo, pearlMat, x, y, z);
    p.scale.setScalar(r);
    parent.add(p);
    return p;
  };
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const rr = 0.0205 + (i % 3 === 0 ? 0.0028 : 0);
    pearl(bear, Math.sin(a) * 0.159, 0.35 + Math.sin(a * 2) * 0.004, Math.cos(a) * 0.109 + 0.006, rr);
  }

  // Sky-blue ruffled capelet draped from the throat over both shoulders.
  const cape = group(bear, 0, 0.344, 0.143, 0);
  const capeShape = new THREE.Shape();
  capeShape.moveTo(0, 0.012);
  capeShape.bezierCurveTo(-0.04, 0.024, -0.12, 0.012, -0.19, -0.02);
  capeShape.bezierCurveTo(-0.218, -0.033, -0.234, -0.063, -0.218, -0.087);
  capeShape.bezierCurveTo(-0.205, -0.108, -0.172, -0.102, -0.15, -0.084);
  capeShape.bezierCurveTo(-0.121, -0.061, -0.094, -0.047, -0.066, -0.045);
  capeShape.bezierCurveTo(-0.041, -0.043, -0.019, -0.031, 0, -0.012);
  capeShape.closePath();
  const capeGeo = new THREE.ExtrudeGeometry(capeShape, {
    depth: 0.019,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: low ? 2 : 5,
    curveSegments: low ? 14 : 28,
  });
  const satin = phys('#78d2f3', { roughness: 0.37, sheen: 0.62, sheenColor: new THREE.Color('#e0f9ff'), sheenRoughness: 0.42, clearcoat: 0.28, clearcoatRoughness: 0.4 });
  const leftCape = mesh(capeGeo, satin, 0, 0, 0);
  cape.add(leftCape);
  const rightCape = leftCape.clone();
  rightCape.scale.x = -1;
  cape.add(rightCape);

  // Icy white embroidered snow dots and a scalloped pearl lace hem.
  const frostDot = phys('#f3fbff', { roughness: 0.34, sheen: 0.4 });
  for (const s of [-1, 1]) {
    for (const [x, y, r] of [
      [0.052, 0.001, 0.0045], [0.081, -0.008, 0.0053], [0.111, -0.005, 0.0047],
      [0.142, -0.018, 0.0056], [0.173, -0.034, 0.005], [0.196, -0.052, 0.0042],
      [0.066, -0.024, 0.0046], [0.119, -0.03, 0.0044], [0.154, -0.047, 0.0044],
    ]) {
      const dot = mesh(pearlGeo, frostDot, s * x, y, 0.033, { cast: false });
      dot.scale.setScalar(r);
      cape.add(dot);
    }
    for (const [x, y, z, r] of [
      [0.018, -0.026, 0.032, 0.0125], [0.046, -0.04, 0.033, 0.0148], [0.076, -0.05, 0.034, 0.0155],
      [0.106, -0.056, 0.034, 0.017], [0.137, -0.065, 0.034, 0.0175], [0.168, -0.079, 0.033, 0.017],
      [0.195, -0.089, 0.032, 0.016], [0.214, -0.082, 0.031, 0.0135],
    ])
      pearl(cape, s * x, y, z, r);
  }

  // Ornate golden snowflake brooch fastening the cape.
  const brooch = group(cape, 0, -0.004, 0.039, 0);
  const goldMat = phys('#e6ad3e', { roughness: 0.24, metalness: 0.7, clearcoat: 0.38, sheen: 0.35, sheenColor: new THREE.Color('#fff0b5'), emissive: '#6b3b00', emissiveIntensity: 0.2 });
  const rayGeo = new THREE.OctahedronGeometry(1, 0);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const long = k % 2 === 0;
    const ray = mesh(rayGeo, goldMat, Math.cos(a) * (long ? 0.027 : 0.022), Math.sin(a) * (long ? 0.027 : 0.022), 0.001, { cast: false });
    ray.scale.set(long ? 0.009 : 0.0065, long ? 0.032 : 0.022, long ? 0.007 : 0.0055);
    ray.rotation.z = a - Math.PI / 2;
    brooch.add(ray);
  }
  add(brooch, goldMat, 0, 0, 0.006, 0.023, 0.023, 0.013, 0, 0, { cast: false });
  pearl(brooch, 0, 0, 0.018, 0.009);

  // Golden paper crown with raised bevels and the customer's TTP lettering.
  const crown = group(bear, 0.066, 0.704, 0.086, 0);
  crown.rotation.z = -0.135;
  crown.rotation.x = -0.04;
  crown.scale.setScalar(1.08);
  const crownShape = new THREE.Shape();
  crownShape.moveTo(-0.067, -0.032);
  crownShape.lineTo(-0.083, 0.037);
  crownShape.lineTo(-0.035, 0.007);
  crownShape.lineTo(0.0, 0.052);
  crownShape.lineTo(0.035, 0.007);
  crownShape.lineTo(0.083, 0.037);
  crownShape.lineTo(0.067, -0.032);
  crownShape.closePath();
  const crownGeo = new THREE.ExtrudeGeometry(crownShape, { depth: 0.025, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: low ? 2 : 4, curveSegments: 8 });
  const crownMat = phys('#efc15b', { roughness: 0.31, metalness: 0.34, clearcoat: 0.52, sheen: 0.32, sheenColor: new THREE.Color('#ffe7a3'), emissive: '#5b3300', emissiveIntensity: 0.14 });
  crown.add(mesh(crownGeo, crownMat, 0, 0, 0));
  const lettering = mesh(
    new THREE.PlaneGeometry(0.103, 0.052),
    basic(0xffffff, { map: crownTexture(), transparent: true, depthWrite: false }),
    0,
    -0.002,
    0.033,
    { cast: false, receive: false },
  );
  crown.add(lettering);

  return bear;
}
