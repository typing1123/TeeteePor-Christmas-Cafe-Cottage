// Three.js petits fours and hot drinks arranged around the birthday cake.
// All are real scene geometry: ceramic, sponge, cream, fruit and glass are
// modelled locally and pick up the cottage's own warm lights and shadows.
import * as THREE from 'three';
import { mesh, rbox, std, phys, group, lathe, canvas, tex } from './util.js';

function stripeTexture() {
  const c = canvas(32, 128);
  const g = c.getContext('2d');
  g.fillStyle = '#fffaf0';
  g.fillRect(0, 0, 32, 128);
  g.strokeStyle = '#c32640';
  g.lineWidth = 11;
  g.lineCap = 'butt';
  for (let y = -140; y < 160; y += 38) {
    g.beginPath();
    g.moveTo(-10, y);
    g.lineTo(42, y + 52);
    g.stroke();
  }
  return tex(c);
}

export function buildTableTreats(p) {
  const g = new THREE.Group();
  g.name = 'Cake-side treats';
  g.position.y = 0.786;
  // Sized as individual café portions: large enough to read beside the main
  // cake from the wide room view, while keeping their real positions on the cloth.
  g.scale.setScalar(1.55);
  const coarse = matchMedia('(pointer: coarse)').matches,
    seg = coarse ? 18 : 32;
  const porcelain = phys('#fffaf0', { roughness: 0.17, clearcoat: 1, clearcoatRoughness: 0.12 });
  const gold = std('#e5b64d', { metalness: 0.72, roughness: 0.23 });
  const cream = phys('#fff5dd', { roughness: 0.43, sheen: 0.55, sheenColor: new THREE.Color('#fffdf3') });
  const blushCream = phys('#ffd6d2', { roughness: 0.46, sheen: 0.5, sheenColor: new THREE.Color('#fff5ee') });
  const berry = phys('#c51f38', { roughness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.12 });
  const leaf = std('#2d7a59', { roughness: 0.68 });
  const round = new THREE.SphereGeometry(1, coarse ? 12 : 24, coarse ? 8 : 16);
  const ball = (parent, mat, x, y, z, sx, sy = sx, sz = sx) => {
    const b = mesh(round, mat, x, y, z);
    b.scale.set(sx, sy, sz);
    parent.add(b);
    return b;
  };

  function saucer(x, z, r, rim = gold) {
    const dish = lathe(
      [
        [0, 0.002],
        [r * 0.52, 0.002],
        [r * 0.86, 0.008],
        [r, 0.016],
        [r * 0.98, 0.022],
        [r * 0.68, 0.013],
        [0, 0.012],
      ],
      seg,
    );
    g.add(mesh(dish, porcelain, x, 0, z));
    const ring = mesh(new THREE.TorusGeometry(r * 0.89, 0.0034, 8, seg + 6), rim, x, 0.018, z);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
  }

  // ---------------------------------------------------------------- strawberry layer cake
  {
    const x = -0.445 / 1.55,
      z = -0.165 / 1.55;
    saucer(x, z, 0.086);
    const cake = group(g, x, 0.018, z, 0);
    const sponge = std('#efbd78', { roughness: 0.82 });
    cake.add(mesh(new THREE.CylinderGeometry(0.061, 0.064, 0.045, seg), sponge, 0, 0.0225, 0));
    cake.add(mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.014, seg), cream, 0, 0.052, 0));
    cake.add(mesh(new THREE.CylinderGeometry(0.058, 0.06, 0.036, seg), sponge, 0, 0.077, 0));
    ball(cake, cream, 0, 0.101, 0, 0.061, 0.026, 0.061);
    // Piped strawberry-cream rosettes around the crown.
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.15;
      ball(cake, i % 2 ? blushCream : cream, Math.cos(a) * 0.037, 0.119, Math.sin(a) * 0.037, 0.0185, 0.016, 0.0185);
    }
    // Glossy strawberry with tiny seeds and a three-leaf cap.
    ball(cake, berry, 0, 0.137, 0, 0.021, 0.028, 0.021);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const l = ball(cake, leaf, Math.cos(a) * 0.012, 0.158, Math.sin(a) * 0.012, 0.015, 0.004, 0.007);
      l.rotation.y = -a;
      l.rotation.z = 0.18;
    }
    const seedMat = std('#ffe6a3', { roughness: 0.48 });
    for (const [sx, sy, sz] of [[-0.009, 0.145, 0.019], [0.009, 0.142, 0.019], [-0.004, 0.155, 0.018], [0.006, 0.128, 0.02], [-0.014, 0.131, 0.017]]) ball(cake, seedMat, sx, sy, sz, 0.0018);
    // A ring of bright strawberry glaze pearls.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ball(cake, berry, Math.cos(a) * 0.061, 0.091, Math.sin(a) * 0.061, 0.0068);
    }
  }

  // ---------------------------------------------------------------- red velvet cupcake cake
  {
    const x = 0.445 / 1.55,
      z = -0.165 / 1.55;
    saucer(x, z, 0.086);
    const cake = group(g, x, 0.018, z, 0);
    const velvet = std('#a9253d', { roughness: 0.76 });
    const wrapper = phys('#1d6650', { roughness: 0.4, sheen: 0.32, sheenColor: new THREE.Color('#b7e2cf') });
    cake.add(mesh(new THREE.CylinderGeometry(0.057, 0.046, 0.056, seg), wrapper, 0, 0.028, 0));
    const rim = mesh(new THREE.TorusGeometry(0.0565, 0.003, 7, seg), gold, 0, 0.056, 0);
    rim.rotation.x = Math.PI / 2;
    cake.add(rim);
    cake.add(mesh(new THREE.CylinderGeometry(0.053, 0.054, 0.054, seg), velvet, 0, 0.084, 0));
    ball(cake, cream, 0, 0.113, 0, 0.056, 0.027, 0.056);
    // Soft cream drips over the crimson sponge.
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2;
      const long = i % 3 === 0;
      ball(cake, cream, Math.cos(a) * 0.054, long ? 0.097 : 0.103, Math.sin(a) * 0.054, 0.009, long ? 0.017 : 0.011, 0.009);
    }
    ball(cake, berry, -0.019, 0.134, 0.006, 0.019, 0.02, 0.019);
    ball(cake, berry, 0.02, 0.136, -0.008, 0.017, 0.018, 0.017);
    ball(cake, berry, 0.001, 0.148, 0.008, 0.016, 0.017, 0.016);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.4;
      const l = ball(cake, leaf, Math.cos(a) * 0.018, 0.155, Math.sin(a) * 0.018 - 0.004, 0.013, 0.0035, 0.006);
      l.rotation.y = -a;
      l.rotation.z = -0.12;
    }
  }

  function snowflake(parent, z, color = '#ffe7a1') {
    const mat = std(color, { metalness: 0.42, roughness: 0.31, emissive: '#6c4100', emissiveIntensity: 0.12 });
    for (const a of [0, Math.PI / 3, -Math.PI / 3]) {
      const bar = mesh(rbox(0.0052, 0.03, 0.0036, 0.0015), mat, 0, 0.047, z);
      bar.rotation.z = a;
      parent.add(bar);
    }
  }

  // ---------------------------------------------------------------- red mug of hot cocoa
  {
    const x = -0.49 / 1.55,
      z = 0.085 / 1.55;
    saucer(x, z, 0.07);
    const cup = group(g, x, 0.019, z, 0);
    const red = phys('#b4243c', { roughness: 0.29, clearcoat: 0.68, clearcoatRoughness: 0.2 });
    cup.add(mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.08, seg), red, 0, 0.042, 0));
    const lip = mesh(new THREE.TorusGeometry(0.044, 0.0042, 8, seg), gold, 0, 0.083, 0);
    lip.rotation.x = Math.PI / 2;
    cup.add(lip);
    const handle = mesh(new THREE.TorusGeometry(0.027, 0.0085, coarse ? 7 : 10, coarse ? 14 : 24), red, -0.052, 0.045, 0);
    handle.scale.set(0.9, 1.05, 1);
    cup.add(handle);
    cup.add(mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.006, seg), phys('#673522', { roughness: 0.22, clearcoat: 0.5 }), 0, 0.078, 0));
    snowflake(cup, 0.046);
    // Whipped cream spiral.
    ball(cup, cream, 0, 0.089, 0, 0.032, 0.021, 0.032);
    ball(cup, cream, -0.004, 0.101, 0.003, 0.023, 0.018, 0.023);
    ball(cup, blushCream, 0.003, 0.113, 0.001, 0.013, 0.014, 0.013);
    const marshmallow = phys('#fff9e9', { roughness: 0.52 });
    const pinkMallow = phys('#f6c8cb', { roughness: 0.52 });
    const m1 = mesh(rbox(0.019, 0.012, 0.014, 0.005), marshmallow, -0.022, 0.089, 0.022);
    m1.rotation.y = 0.35;
    cup.add(m1);
    const m2 = mesh(rbox(0.018, 0.012, 0.014, 0.005), pinkMallow, 0.017, 0.09, 0.022);
    m2.rotation.y = -0.28;
    cup.add(m2);
  }

  // ---------------------------------------------------------------- mint cream in a green mug
  {
    const x = 0.49 / 1.55,
      z = 0.085 / 1.55;
    saucer(x, z, 0.07);
    const cup = group(g, x, 0.019, z, 0);
    const green = phys('#1e6b54', { roughness: 0.29, clearcoat: 0.66, clearcoatRoughness: 0.2 });
    cup.add(mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.08, seg), green, 0, 0.042, 0));
    const lip = mesh(new THREE.TorusGeometry(0.044, 0.0042, 8, seg), gold, 0, 0.083, 0);
    lip.rotation.x = Math.PI / 2;
    cup.add(lip);
    const handle = mesh(new THREE.TorusGeometry(0.027, 0.0085, coarse ? 7 : 10, coarse ? 14 : 24), green, 0.052, 0.045, 0);
    handle.scale.set(0.9, 1.05, 1);
    cup.add(handle);
    cup.add(mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.006, seg), phys('#b7d5a1', { roughness: 0.26, clearcoat: 0.45 }), 0, 0.078, 0));
    snowflake(cup, 0.046, '#fff0bd');
    // Taller vanilla cream swirl with a peppermint stick.
    ball(cup, cream, 0, 0.089, 0, 0.031, 0.022, 0.031);
    ball(cup, cream, 0.004, 0.102, -0.002, 0.024, 0.02, 0.024);
    ball(cup, blushCream, -0.003, 0.115, 0.002, 0.016, 0.016, 0.016);
    ball(cup, cream, 0.003, 0.126, 0, 0.009, 0.012, 0.009);
    const candy = mesh(new THREE.CylinderGeometry(0.0048, 0.0048, 0.112, 10), std(0xffffff, { map: stripeTexture(), roughness: 0.42 }), 0.022, 0.119, -0.0040);
    candy.rotation.z = -0.27;
    cup.add(candy);
    const sprinkles = [std('#cf2840', { roughness: 0.4 }), gold, std('#fffaf0', { roughness: 0.45 })];
    for (let i = 0; i < 8; i++) {
      const a = i * 2.35;
      const dot = ball(cup, sprinkles[i % 3], Math.cos(a) * 0.018, 0.116 + (i % 3) * 0.004, Math.sin(a) * 0.019, 0.0028, 0.0028, 0.0055);
      dot.rotation.y = -a;
    }
  }
  return g;
}
