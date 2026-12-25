import * as THREE from 'three';

// Real-time transmission renders the room into another framebuffer before
// drawing glass. For this miniature, reflections and a clear shell give the
// acrylic, chandelier and gacha globe their highlights in one scene pass.
function lightweightGlass(material) {
  if (material.transmission > 0) {
    const transmission = material.transmission;
    material.transmission = 0;
    if (material.transparent || transmission >= 0.4) {
      material.transparent = true;
      material.opacity = Math.max(0.16, 1 - transmission * 0.9);
      material.depthWrite = false;
    }
    material.needsUpdate = true;
  }
  if (material.transparent) material.forceSinglePass = true;
}
const maps = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'alphaMap',
  'aoMap',
  'envMap',
  'emissiveMap',
  'clearcoatMap',
  'sheenColorMap',
  'iridescenceMap',
  'bumpMap',
  'displacementMap',
];
const properties = [
  'type',
  'side',
  'roughness',
  'metalness',
  'envMapIntensity',
  'clearcoat',
  'clearcoatRoughness',
  'ior',
  'iridescence',
  'iridescenceIOR',
  'sheen',
  'sheenRoughness',
  'specularIntensity',
  'emissiveIntensity',
  'flatShading',
  'depthWrite',
  'depthTest',
  'toneMapped',
  'fog',
  'polygonOffset',
  'polygonOffsetFactor',
  'polygonOffsetUnits',
];
function materialKey(mat) {
  return properties
    .map((k) => mat[k])
    .concat(['emissive', 'sheenColor', 'specularColor'].map((k) => mat[k] && mat[k].getHex()))
    .join('/');
}

// Batch only stationary, untextured meshes. Transforms are relative to the
// owning station, and the resulting meshes keep the furniture hit-test id.
export function optimizeStaticGroup(group, moving = []) {
  const exclude = new Set(moving.filter(Boolean)),
    batches = new Map();
  group.traverse((o) => {
    if (o.isMesh) {
      if (Array.isArray(o.material)) o.material.forEach(lightweightGlass);
      else lightweightGlass(o.material);
    }
  });
  group.updateWorldMatrix(true, true);
  const inverse = group.matrixWorld.clone().invert();
  function visit(o) {
    if (exclude.has(o)) return;
    if (o.isMesh) {
      const mat = o.material;
      if (Array.isArray(mat)) return;
      if (
        !o.isInstancedMesh &&
        !o.children.length &&
        o.visible &&
        !mat.transparent &&
        !mat.vertexColors &&
        mat.color &&
        !maps.some((k) => mat[k]) &&
        o.geometry.attributes.normal
      ) {
        const key = [o.userData.st || '', o.castShadow, o.receiveShadow, o.renderOrder, materialKey(mat)].join('|');
        if (!batches.has(key)) batches.set(key, []);
        batches.get(key).push(o);
      }
    }
    o.children.forEach(visit);
  }
  visit(group);
  for (const objects of batches.values()) {
    if (objects.length < 3) continue;
    let vertices = 0,
      indices = 0;
    for (const o of objects) {
      const g = o.geometry;
      vertices += g.attributes.position.count;
      indices += g.index ? g.index.count : g.attributes.position.count;
    }
    const pos = new Float32Array(vertices * 3),
      normal = new Float32Array(vertices * 3),
      color = new Uint8Array(vertices * 3);
    const index = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    const transform = new THREE.Matrix4(),
      normals = new THREE.Matrix3(),
      v = new THREE.Vector3();
    let base = 0,
      at = 0;
    for (const o of objects) {
      transform.multiplyMatrices(inverse, o.matrixWorld);
      normals.getNormalMatrix(transform);
      const g = o.geometry,
        p = g.attributes.position,
        n = g.attributes.normal,
        c = o.material.color;
      const red = Math.round(c.r * 255),
        green = Math.round(c.g * 255),
        blue = Math.round(c.b * 255);
      for (let k = 0; k < p.count; k++) {
        const i = (base + k) * 3;
        v.fromBufferAttribute(p, k).applyMatrix4(transform).toArray(pos, i);
        v.fromBufferAttribute(n, k).applyNormalMatrix(normals).toArray(normal, i);
        color[i] = red;
        color[i + 1] = green;
        color[i + 2] = blue;
      }
      if (g.index) {
        for (let k = 0; k < g.index.count; k++) index[at++] = base + g.index.getX(k);
      } else {
        for (let k = 0; k < p.count; k++) index[at++] = base + k;
      }
      base += p.count;
      o.removeFromParent();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    g.setAttribute('color', new THREE.BufferAttribute(color, 3, true));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingSphere();
    const first = objects[0],
      mat = first.material.clone();
    mat.color.set(0xffffff);
    mat.vertexColors = true;
    const mesh = new THREE.Mesh(g, mat);
    mesh.userData.st = first.userData.st;
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    mesh.renderOrder = first.renderOrder;
    group.add(mesh);
  }
}
