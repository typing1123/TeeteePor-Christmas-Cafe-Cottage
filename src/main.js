import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getPalette } from './palette.js';
import { V, canvas, tex, easeOutBack, easeInOut, easeOut, clamp01 } from './util.js';
import { buildRoom } from './room.js';
import { buildChristmas } from './christmas.js';
import { buildTableTreats } from './tableside.js';
import { loadModels } from './models.js';
import * as Z from './props.js';
import * as T from './textures.js';
import { initMusic } from './music.js';
import { bindTourControls, createTourTags } from './tour-controls.js';
import { optimizeStaticGroup } from './mobile-scene.js';
function roomFallback(error) {
  console.warn('Room unavailable', error.message);
  window.dispatchEvent(new CustomEvent('cafe-no-webgl', { detail: { message: error.message } }));
}
async function startRoom() {
  const Q = new URLSearchParams(location.search);
  const S = window.Stations;
  const C = window.CONTENT;
  const sound = initMusic(C.bgm);
  window.cafeSound = sound;
  const NAME = S.NAME;
  const skipIntro = Boolean(Q.get('skip'));
  const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
  const load = document.getElementById('loading'),
    loadBar = document.getElementById('loadbar');
  loadBar.style.width = '12%';
  const lettering = Promise.all([
    document.fonts?.load('80px "Princess Sofia"'),
    document.fonts?.load('80px "Afterglow"'),
    document.fonts?.load('22px "Rany"'),
  ]).catch(() => {});
  await nextPaint();
  const pal = getPalette();
  const $ = (id) => document.getElementById(id);

  // ---------------------------------------------------------------- renderer
  const cvs = $('gl');
  const mobile = matchMedia('(pointer: coarse)').matches;
  const webgl = cvs.getContext('webgl2', {
    alpha: false,
    antialias: true,
    depth: true,
    stencil: false,
    powerPreference: 'high-performance',
  });
  if (!webgl) throw new Error('WebGL2 unavailable');
  const renderer = new THREE.WebGLRenderer({ canvas: cvs, context: webgl, antialias: true });
  let active = true;
  window.addEventListener(
    'cafe-no-webgl',
    () => {
      active = false;
    },
    { once: true },
  );
  cvs.addEventListener(
    'webglcontextlost',
    function (e) {
      e.preventDefault();
      active = false;
      stopMic();
      roomFallback(new Error('WebGL context lost'));
    },
    { once: true },
  );
  const slowDevice = mobile && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;
  let quality = slowDevice ? 0 : 1,
    sampleCount = 0,
    sampleTime = 0,
    stableWindows = 0;
  function pixelRatio() {
    const limit = mobile ? [1, 1.5, 2][quality] : 1.7;
    const pixels = mobile && quality === 0 ? 1000000 : 1950000;
    return Math.min(devicePixelRatio || 1, limit, Math.sqrt(pixels / Math.max(1, innerWidth * innerHeight)));
  }
  renderer.setPixelRatio(pixelRatio());
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  if (mobile) {
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
  }
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const BG = new THREE.Color(pal.bg);
  for (const [k2, v2] of Object.entries(pal.glow)) document.documentElement.style.setProperty('--g-' + k2, v2);
  scene.background = BG;
  scene.fog = new THREE.Fog(BG, 14, 34);
  // warm but not yellow — three strengths to compare (?warm=0|1|2), 1 is the default
  const WARMS = [
    { env: '#fff7f0', hemi: '#fff3ea', sun: '#fff0e2', fill: '#fff5ee', bulb: [3.0, 2.75, 2.45], chand: '#ffeee2' },
    { env: '#ffeedf', hemi: '#ffe6d0', sun: '#ffdcbc', fill: '#ffeadb', bulb: [3.0, 2.6, 2.15], chand: '#ffe2c8' },
    { env: '#ffe2c2', hemi: '#ffd9b4', sun: '#ffc990', fill: '#ffdcbc', bulb: [3.0, 2.4, 1.75], chand: '#ffd3a0' },
  ];
  const WARM = WARMS[1];
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  envScene.traverse((o) => {
    if (o.material) {
      o.material = o.material.clone();
      o.material.color.multiply(new THREE.Color(WARM.env));
    }
  });
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  scene.environmentIntensity = 0.4;
  envScene.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.14, 65);
  const useBloom = !mobile && Boolean(webgl.getExtension('EXT_color_buffer_float'));
  const composer = useBloom ? new EffectComposer(renderer) : null;
  if (composer) {
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.38, 0.5, 1.02);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  // ---------------------------------------------------------------- lights
  const hemi = new THREE.HemisphereLight(WARM.hemi, 0xbcd8cc, 0.6);
  const sun = new THREE.DirectionalLight(WARM.sun, 1.65);
  sun.position.set(1.2, 6, -6.5);
  sun.target.position.set(0, 0, 0.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 1, far: 18 });
  const fill = new THREE.DirectionalLight(WARM.fill, 0.35);
  fill.position.set(-2, 4, 7);
  scene.add(hemi, sun, sun.target, fill);
  const LIGHT0 = { hemi: 0.6, sun: 1.65, fill: 0.35 };

  // ---------------------------------------------------------------- build
  const root = new THREE.Group();
  scene.add(root);
  loadBar.style.width = '35%';
  await nextPaint();
  const R = buildRoom(root, pal);
  const holiday = buildChristmas(R.room, pal);
  R.bulbMat.color.setRGB(...WARM.bulb);
  R.room.userData.isRoom = true;
  Promise.resolve(lettering).then(R.addWindowDecal);

  if (mobile) optimizeStaticGroup(R.room);
  const cakeZ = Z.cakeZone(pal, root, NAME);
  cakeZ.group.add(buildTableTreats(pal));
  const chandelier = Z.cakeChandelier(pal, root);
  chandelier.light.color.set(WARM.chand);
  if (mobile) {
    optimizeStaticGroup(cakeZ.group);
    optimizeStaticGroup(chandelier.group);
  }
  const zones = { wish: cakeZ };
  const furnishings = new THREE.Group();
  let deco,
    roomIsReady = false;
  loadBar.style.width = '55%';

  async function furnishRoom() {
    await Promise.all([
      loadModels((f) => {
        if (skipIntro) loadBar.style.width = 55 + 30 * f + '%';
      }),
      window.Photos.load().then(() => Z.windowPortrait(pal, root)),
      lettering,
    ]);
    zones.angel = Z.photoZone(pal, furnishings, NAME);
    zones.card = Z.benefitsZone(pal, furnishings, NAME);
    await nextPaint();
    zones.dream = Z.gachaZone(pal, furnishings);
    zones.film = Z.filmZone(pal, furnishings, NAME);
    zones.echo = Z.guestZone(pal, furnishings);
    zones.love = Z.letterZone(pal, furnishings);
    await nextPaint();
    deco = Z.decor(pal, furnishings, NAME);
    for (const [id, zone] of Object.entries(zones)) zone.group.userData.label = id;
    if (mobile) {
      const moving = [
        ...deco.floaters.map((f) => f.o),
        ...zones.angel.hearts.map((h) => h.h),
        zones.angel.booth.group,
        zones.dream.knob,
        deco.turntable && deco.turntable.record,
        deco.wallClock && deco.wallClock.group,
        zones.love.alarm && zones.love.alarm.group,
      ];
      for (const key of ['angel', 'card', 'dream', 'film', 'echo', 'love']) {
        optimizeStaticGroup(zones[key].group, moving);
        await nextPaint();
      }
      optimizeStaticGroup(furnishings, moving.concat(Object.values(zones).map((z) => z.group)));
    }
    buildCord();
    loadPolaroids();
    roomIsReady = true;
    resize();
  }

  // ---------------------------------------------------------------- polaroid wall
  let polaroids = [],
    photoRevision = 0;
  async function loadPolaroids() {
    const revision = photoRevision;

    const urls = window.CafeGuestData.getPhotos();
    const saved = await Promise.all(
      urls.slice(0, 6).map(
        (url) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onerror = () => resolve(null);
            img.onload = () => {
              const t = new THREE.Texture(img);
              t.colorSpace = THREE.SRGBColorSpace;
              t.needsUpdate = true;
              resolve({ t, url });
            };
            img.src = url;
          }),
      ),
    );
    const photos = saved.filter(Boolean);
    if (photoRevision !== revision) {
      for (const p of photos) p.t.dispose();
      return;
    }
    polaroids = photos;
    zones.angel.booth.set(photos.map((p) => p.t));
  }
  function addPolaroid(c) {
    photoRevision++;
    const s = canvas(300, 365);
    s.getContext('2d').drawImage(c, 0, 0, 300, 365);
    polaroids.unshift({ t: tex(s), url: s.toDataURL('image/jpeg', 0.85) });
    if (polaroids.length > 6) polaroids.pop().t.dispose();
    zones.angel.booth.set(polaroids.map((p) => p.t));
    window.CafeGuestData.setPhotos(polaroids.map((p) => p.url));
    return polaroids[0].url;
  }
  function removePolaroid(index) {
    if (!Number.isInteger(index) || index < 0 || index >= polaroids.length) return false;
    const [removed] = polaroids.splice(index, 1);
    zones.angel.booth.set(polaroids.map((p) => p.t));
    window.CafeGuestData.setPhotos(polaroids.map((p) => p.url));
    removed.t.dispose();
    return true;
  }
  function boothGoal() {
    const b = zones.angel.booth.group,
      at = b.localToWorld(V(0, 1.05, 0)),
      eye = b.localToWorld(V(0.15, 1.2, 1.7));
    const d = eye.sub(at);
    return { yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / d.length()), dist: d.length(), target: at };
  }

  // ---------------------------------------------------------------- cord
  const order = S.LIST.map((s) => s.id);
  const A = (id) => zones[id].anchor;
  const SEG = mobile ? 320 : 800,
    RAD = mobile ? 5 : 8,
    IDX = RAD * 6;
  const setDraw = (m, u) => m.geometry.setDrawRange(0, Math.floor(clamp01(u) * SEG) * IDX);
  const U = {};
  let curve, cord, lit;
  function buildCord() {
    const cordPts = [
      V(0, 1.6, -0.45),
      V(0.2, 1.85, -0.5),
      A('wish'),
      V(-0.5, 2.5, -0.8),
      V(-1.2, 3.0, -1.15),
      A('angel'),
      V(-2.7, 2.6, -0.4),
      A('card'),
      V(-2.6, 1.45, 1.35),
      A('dream'),
      V(-0.4, 1.3, 2.25),
      V(1.0, 1.7, 1.6),
      V(2.4, 2.3, 0.6),
      A('film'),
      V(2.85, 2.5, 1.4),
      A('echo'),
      V(2.3, 1.9, 1.3),
      V(2.1, 2.1, -0.6),
      A('love'),
      V(1.55, 1.4, -1.45),
      V(1.43, 0.84, -1.5),
    ];
    curve = new THREE.CatmullRomCurve3(cordPts, false, 'catmullrom', 0.5);
    const cordMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5), transparent: true });
    cord = new THREE.Mesh(new THREE.TubeGeometry(curve, SEG, 0.011, RAD, false), cordMat);
    const litMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.lit).multiplyScalar(2.4) });
    lit = new THREE.Mesh(new THREE.TubeGeometry(curve, SEG, 0.017, RAD, false), litMat);
    scene.add(cord, lit);
    setDraw(cord, 0);
    setDraw(lit, 0);
    for (const id of order) {
      const a = A(id);
      let best = 1e9,
        bu = 0;
      for (let u = 0; u <= 1; u += 0.001) {
        const d = curve.getPointAt(u).distanceToSquared(a);
        if (d < best) {
          best = d;
          bu = u;
        }
      }
      U[id] = bu;
    }
  }
  const sc = canvas(64, 64),
    sg = sc.getContext('2d'),
    srg = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
  srg.addColorStop(0, 'rgba(255,255,255,1)');
  srg.addColorStop(0.3, 'rgba(190,252,255,.9)');
  srg.addColorStop(1, 'rgba(120,235,242,0)');
  sg.fillStyle = srg;
  sg.fillRect(0, 0, 64, 64);
  const spark = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex(sc),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      color: new THREE.Color(2, 2, 2),
    }),
  );
  spark.scale.set(0.3, 0.3, 1);
  spark.visible = false;
  scene.add(spark);

  // ---------------------------------------------------------------- sparkles
  const NSP = mobile ? 110 : 260,
    spGeo = new THREE.BufferGeometry(),
    spPos = new Float32Array(NSP * 3),
    spSeed = [];
  for (let i = 0; i < NSP; i++) {
    const near = i < 90;
    const x = near ? (Math.random() - 0.5) * 1.6 : (Math.random() - 0.5) * 6.6,
      y = near ? 1.0 + Math.random() * 1.1 : 0.3 + Math.random() * 2.7,
      z = near ? -0.45 + (Math.random() - 0.5) * 1.4 : (Math.random() - 0.5) * 4.6;
    spPos.set([x, y, z], i * 3);
    spSeed.push([x, y, z, Math.random() * 6]);
  }
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const spc = canvas(32, 32),
    spx = spc.getContext('2d'),
    spg = spx.createRadialGradient(16, 16, 0, 16, 16, 16);
  spg.addColorStop(0, 'rgba(255,255,255,1)');
  spg.addColorStop(0.35, 'rgba(220,255,255,.6)');
  spg.addColorStop(1, 'rgba(200,250,255,0)');
  spx.fillStyle = spg;
  spx.fillRect(0, 0, 32, 32);
  const spMat = new THREE.PointsMaterial({
    size: 0.035,
    map: tex(spc),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: new THREE.Color(1.6, 1.6, 1.6),
    opacity: 0.9,
  });
  spGeo.setDrawRange(0, mobile ? 55 : 90);
  const sparkles = new THREE.Points(spGeo, spMat);
  scene.add(sparkles);

  // ---------------------------------------------------------------- tags
  const tagWrap = $('tags'),
    tags = {};
  S.LIST.forEach((s) => {
    const t = document.createElement('div');
    t.className = 'tag';
    t.tabIndex = 0;
    t.dataset.station = s.id;
    t.setAttribute('role', 'button');
    t.setAttribute('aria-label', s.zh);
    t.innerHTML = `${s.en}<small>${s.zh}</small>`;
    t.onclick = () => go(s.id);
    t.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        go(s.id);
      }
    };
    tagWrap.appendChild(t);
    tags[s.id] = t;
  });
  const done = new Set();
  done.add('wish');
  let litU = 0,
    litTarget = 0;
  function progress() {
    litTarget = 0;
    for (const id of order) if (done.has(id)) litTarget = Math.max(litTarget, U[id]);
    const next = order.find((id) => !done.has(id));
    for (const id of order) {
      tags[id].classList.toggle('done', done.has(id));
      tags[id].classList.toggle('next', id === next);
    }
    $('hint').textContent =
      done.size === order.length
        ? C.finale
        : `${done.size} / ${order.length} lit · Next: ${S.LIST.find((s) => s.id === next).zh}`;
    if (mobile && done.size === 1) $('hint').textContent += ' · drag to turn · pinch to zoom';
    if (done.size === order.length && !finaleDone) finale();
  }

  // ---------------------------------------------------------------- camera rig
  let portrait = false;
  const home = { yaw: 0, pitch: 0.36, dist: 10.2, target: V(0, 1.15, 0) };
  const INTRO = () => ({
    yaw: 0,
    pitch: 0.26,
    dist: portrait ? 2.8 : 2.25,
    target: V(0, portrait ? 1.18 : 1.28, -0.45),
  });
  const cam = { yaw: 0, pitch: 0.26, dist: 2.15, target: V(0, 1.36, -0.45) };
  let goal = { yaw: 0, pitch: 0.26, dist: 2.15, target: V(0, 1.36, -0.45) };
  let mode = 'intro',
    focus = null,
    k = 0.06,
    showBooth = false;
  const photoCam = { active: false, x: 0, y: 1.48, z: 2.02, yaw: 0, pitch: 0, forward: 0, strafe: 0 };
  window.CafePhotoView = {
    ready: () => roomIsReady,
    isActive: () => photoCam.active,
    enter() {
      if (!roomIsReady || photoCam.active) return false;
      Object.assign(photoCam, { active: true, x: 0, y: 1.48, z: 2.02, yaw: 0, pitch: 0, forward: 0, strafe: 0 });
      camera.fov = portrait ? 68 : 62;
      camera.updateProjectionMatrix();
      return true;
    },
    exit() {
      photoCam.active = false;
      photoCam.forward = photoCam.strafe = 0;
      camera.fov = portrait ? 52 : 36;
      camera.updateProjectionMatrix();
    },
    input(forward, strafe) {
      photoCam.forward = Math.max(-1, Math.min(1, Number(forward) || 0));
      photoCam.strafe = Math.max(-1, Math.min(1, Number(strafe) || 0));
    },
    look(dx, dy) {
      if (!photoCam.active) return;
      photoCam.yaw -= (Number(dx) || 0) * 0.003;
      photoCam.pitch = Math.max(-0.82, Math.min(0.82, photoCam.pitch - (Number(dy) || 0) * 0.0024));
    },
    capture() {
      if (!photoCam.active) return Promise.reject(new Error('Camera is not active'));
      if (composer) composer.render();
      else renderer.render(scene, camera);
      return new Promise((resolve) => cvs.toBlob((blob) => resolve(blob), 'image/png'));
    },
  };
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    portrait = w / h < 0.9;
    const ratio = pixelRatio();
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    if (composer) {
      composer.setPixelRatio(ratio);
      composer.setSize(w, h);
    }

    camera.aspect = w / h;
    camera.fov = portrait ? 52 : 36;
    camera.updateProjectionMatrix();
    home.dist = portrait ? 11.8 : 10.2;
    home.pitch = portrait ? 0.7 : 0.36;
    home.target.set(0, portrait ? 1.25 : 1.15, portrait ? 0.3 : 0);
    if (roomIsReady && (portrait || w < 800)) {
      // Fit the screen-space station labels at the default tour angle before the visitor drags.
      const halfWidth = Math.max(1, w / 2 - 50),
        tan = Math.tan((camera.fov * Math.PI) / 360);
      for (const zone of Object.values(zones)) {
        const a = zone.anchor;
        const depth = (a.y - home.target.y) * Math.sin(home.pitch) + (a.z - home.target.z) * Math.cos(home.pitch);
        const projected = (Math.abs(a.x - home.target.x) * h) / (2 * tan * halfWidth);
        home.dist = Math.max(home.dist, depth + projected + 0.4);
      }
    }
    if (mode === 'explore' && !focus) goal = { ...home, target: home.target.clone() };
    if (mode === 'intro') {
      goal = INTRO();
      Object.assign(cam, INTRO());
    }
  }
  addEventListener('resize', resize);
  resize();
  const goHome = (speed = 0.06) => {
    focus = null;
    k = speed;
    goal = { ...home, target: home.target.clone() };
  };

  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  function zoomCamera(requested, start, end) {
    const dist = Math.max(home.dist * 0.36, Math.min(home.dist * 1.1, requested));
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const x = (((start.x - innerWidth / 2) * start.dist - (end.x - innerWidth / 2) * dist) * 2 * tan) / innerHeight;
    const y = (((innerHeight / 2 - start.y) * start.dist - (innerHeight / 2 - end.y) * dist) * 2 * tan) / innerHeight;
    const sy = Math.sin(goal.yaw),
      cy = Math.cos(goal.yaw),
      sp = Math.sin(goal.pitch),
      cp = Math.cos(goal.pitch);
    const radius = Math.min(3, Math.max(0, home.dist - dist) * 0.7);
    function within(value, center) {
      return Math.max(center - radius, Math.min(center + radius, value));
    }
    goal.target.set(
      within(start.target.x + x * cy - y * sy * sp, home.target.x),
      within(start.target.y + y * cp, home.target.y),
      within(start.target.z - x * sy - y * cy * sp, home.target.z),
    );
    goal.dist = dist;
  }
  bindTourControls(cvs, tagWrap, {
    goal: () => goal,
    mode: () => (photoCam.active ? 'photo' : mode),
    exploring: () => mode === 'explore' && !focus && !photoCam.active,
    zoom: zoomCamera,
    hold: blowHold,
    tap: pickStation,
  });
  function pickStation(e) {
    if (photoCam.active || mode !== 'explore' || (focus && focus !== 'booth')) return;
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(root.children, true);
    const first = hits.find((h) => h.object.userData.st || h.object.userData.xmasTree);
    if (first?.object.userData.xmasTree) {
      holiday?.flutter();
      return;
    }
    const hit = hits.find((h) => h.object.userData.st);
    if (focus === 'booth' && (!hit || hit.object.userData.st === 'angel')) {
      goHome();
      progress();
      return;
    }
    if (hit) go(hit.object.userData.st);
  }
  // camera framing for one zone: look at it from the room's open front side, never through a wall
  function focusGoal(id) {
    const a0 = A(id),
      tgt = V(a0.x, id === 'card' ? 1.6 : Math.min(1.45, Math.max(0.95, a0.y - 0.55)), a0.z);
    const EYE = { card: V(0.8, 2.0, 1.0) };
    const eye = (EYE[id] || V(0, 1.95, 3.1)).clone(),
      dir = eye.sub(tgt);
    const d = Math.min(dir.length(), portrait ? 4.8 : 3.7);
    dir.normalize();
    return { yaw: Math.atan2(dir.x, dir.z), pitch: Math.asin(dir.y), dist: d, target: tgt };
  }
  function go(id) {
    if (!active || !order.includes(id)) return;
    if (mode !== 'explore') return;
    if (id === 'wish') return rewish();
    focus = id;
    k = 0.06;
    goal = focusGoal(id);
    const u0 = litU,
      u1 = U[id],
      t0 = performance.now();
    spark.visible = true;
    const run = () => {
      const t = Math.min(1, (performance.now() - t0) / 1000),
        e = easeOut(t);
      spark.position.copy(curve.getPointAt(u0 + (u1 - u0) * e));
      if (t < 1) requestAnimationFrame(run);
      else {
        if (!active) return;
        spark.visible = false;
        S.open(id, {
          onDone: (sid) => {
            done.add(sid);
            progress();
          },
          onPhoto: (c) => {
            addPolaroid(c);
            showBooth = true;
          },
          getSavedPhotos: () => polaroids.map((p) => p.url),
          onDeletePhoto: (index) => {
            removePolaroid(index);
            showBooth = polaroids.length > 0;
          },
          onClose: () => {
            if (showBooth) {
              showBooth = false;
              focus = 'booth';
              k = 0.05;
              goal = boothGoal();
              $('hint').textContent = 'Your portrait is on the photo-booth wall · tap an empty spot to return';
            } else goHome();
          },
        });
      }
    };
    run();
  }

  // ---------------------------------------------------------------- intro: cake → blow → room
  const introUI = $('intro'),
    line = $('iline'),
    sub = $('isub'),
    act = $('iact');
  const flames = cakeZ.flames,
    strength = flames.map(() => 0);
  let blowing = false,
    holding = false,
    blowAmt = 0,
    candleMic;
  const smoke = [];
  const smc = canvas(64, 64),
    smg = smc.getContext('2d'),
    smr = smg.createRadialGradient(32, 32, 0, 32, 32, 32);
  smr.addColorStop(0, 'rgba(235,240,240,.8)');
  smr.addColorStop(1, 'rgba(235,240,240,0)');
  smg.fillStyle = smr;
  smg.fillRect(0, 0, 64, 64);
  const smokeMat = new THREE.SpriteMaterial({ map: tex(smc), transparent: true, depthWrite: false, opacity: 0.6 });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) holding = false;
  });
  function blowHold(on) {
    holding = on && blowing;
  }
  function stopMic() {
    if (candleMic) candleMic.dispose();
    candleMic = null;
  }
  function wishUI(again) {
    stopMic();
    introUI.classList.add('show');
    line.textContent = again ? 'Make another wish?' : C.wish.line;
    sub.textContent = 'Take your time — then tap below';
    act.innerHTML = '<button class="btn" id="ib">I made a wish</button>';
    $('ib').onclick = () => {
      blowing = true;
      blowAmt = 0;
      line.textContent = 'Now blow out the candles';
      act.innerHTML = '<button class="btn ghost" id="im">🎤 Blow with microphone</button>';
      stopMic();
      candleMic = window.bindCandleMicrophone($('im'), sub, $('imeter'));
    };
  }
  function lightCandles(delay = 0) {
    flames.forEach((f, i) => {
      const wait = delay + i * 160;
      strength[i] = wait ? 0 : 1;
      if (wait)
        setTimeout(() => {
          strength[i] = 1;
        }, wait);
    });
  }
  let afterBlow = null;
  function updateBlow(dt) {
    const target = strength.some((v) => v > 0) ? 1 : 0;
    cakeZ.candleLight.intensity += ((target ? 1.4 : 0) - cakeZ.candleLight.intensity) * 0.1;
    flames.forEach((f, i) => {
      const s = strength[i],
        fl = 1 + Math.sin(performance.now() / 55 + i * 2) * 0.07;
      f.scale.set(0.035 * s * fl, (0.07 * s) / fl, 1);
      f.visible = s > 0.02;
    });
    if (!blowing) return;
    const lvl = candleMic ? candleMic.level() : 0;
    const push = (holding ? 0.02 : 0) + (lvl > 0.09 ? lvl * 0.16 : 0);
    blowAmt = push > 0 ? Math.min(1.5, blowAmt + push * dt * 60) : Math.max(0, blowAmt - 0.012 * dt * 60);
    flames.forEach((f, i) => {
      if (strength[i] <= 0) return;
      const tgt = 1 - blowAmt * (0.75 + i * 0.1) + (push > 0 ? (Math.random() - 0.5) * 0.25 : 0);
      strength[i] += (tgt - strength[i]) * 0.25;
      if (strength[i] < 0.1) {
        strength[i] = 0;
        for (let n = 0; n < 5; n++) {
          const sp = new THREE.Sprite(smokeMat.clone());
          sp.position.copy(f.getWorldPosition(V()));
          sp.scale.setScalar(0.03);
          scene.add(sp);
          smoke.push({ sp, t: -n * 0.12, vx: (Math.random() - 0.5) * 0.05 });
        }
      }
    });
    if (strength.every((v) => v <= 0)) {
      blowing = false;
      holding = false;
      stopMic();
      line.innerHTML = '<span class="glow-title wg">wish granted</span>';
      sub.textContent = C.wish.after;
      act.innerHTML = '';
      setTimeout(() => afterBlow(), 1500);
    }
  }
  function updateSmoke(dt) {
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i];
      s.t += dt;
      if (s.t < 0) continue;
      s.sp.position.y += dt * 0.12;
      s.sp.position.x += s.vx * dt;
      s.sp.scale.setScalar(0.03 + s.t * 0.09);
      s.sp.material.opacity = Math.max(0, 0.6 - s.t * 0.35);
      if (s.t > 1.8) {
        scene.remove(s.sp);
        s.sp.material.dispose();
        smoke.splice(i, 1);
      }
    }
  }

  // things that pop in after the wish, sorted outward from the cake
  function zoomOut() {
    root.add(furnishings);
    renderer.shadowMap.needsUpdate = true;
    mode = 'reveal';
    k = 0.022;
    goal = { ...home, target: home.target.clone() };
    setTimeout(() => {
      if (active) startExplore();
    }, 2600);
  }
  function startExplore() {
    mode = 'explore';
    k = 0.06;
    spGeo.setDrawRange(0, NSP);
    $('title').classList.add('show');
    cord.visible = lit.visible = true;
    const t0 = performance.now();
    const grow = () => {
      const t = clamp01((performance.now() - t0) / 2600),
        e = easeInOut(t);
      setDraw(cord, e);
      for (const id of order) if (U[id] <= e + 0.01) tags[id].classList.add('show');
      if (t < 1) requestAnimationFrame(grow);
      else {
        progress();
        $('hint').classList.add('show');
        renderer.shadowMap.autoUpdate = false;
        renderer.shadowMap.needsUpdate = true;
      }
    };
    grow();
  }
  function rewish() {
    focus = 'wish';
    k = 0.05;
    spGeo.setDrawRange(0, mobile ? 55 : 90);
    $('title').classList.remove('show');
    tagWrap.style.opacity = 0;
    goal = INTRO();
    lightCandles(500);
    setTimeout(() => wishUI(true), 900);
    afterBlow = () => {
      introUI.classList.remove('show');
      spGeo.setDrawRange(0, NSP);
      goHome();
      $('title').classList.add('show');
      tagWrap.style.opacity = 1;
    };
  }
  // ---------------------------------------------------------------- finale
  let finaleDone = false,
    confetti = null;
  function finale() {
    finaleDone = true;
    const n = 260,
      geo = new THREE.PlaneGeometry(0.035, 0.05),
      cols = [pal.accent, pal.soft, '#ffffff', pal.aqua, pal.third];
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: false });
    confetti = { im: new THREE.InstancedMesh(geo, mat, n), p: [] };
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      confetti.p.push({
        x: (Math.random() - 0.5) * 6.5,
        y: 3.4 + Math.random() * 2.5,
        z: (Math.random() - 0.5) * 4.6,
        r: Math.random() * 6,
        v: 0.5 + Math.random() * 0.6,
        s: Math.random() * 3,
      });
      confetti.im.setColorAt(i, c.set(cols[i % cols.length]));
    }
    scene.add(confetti.im);
    const t0 = performance.now();
    const pulse = () => {
      const t = (performance.now() - t0) / 1000;
      R.bulbMat.color
        .setRGB(...WARM.bulb)
        .multiplyScalar(1 + Math.max(0, Math.sin(t * 5)) * 0.8 * Math.max(0, 1 - t / 6));
      if (t < 6) requestAnimationFrame(pulse);
    };
    pulse();
    $('title').classList.add('finale');
  }
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e3 = new THREE.Euler();
  function updateConfetti(dt) {
    if (!confetti) return;
    confetti.p.forEach((p, i) => {
      p.y -= p.v * dt;
      p.r += dt * 3;
      if (p.y < 0.02) {
        p.y = 0.02;
        p.v = 0;
      }
      e3.set(p.r, p.r * 0.7 + p.s, 0);
      q.setFromEuler(e3);
      m4.compose(V(p.x + Math.sin(p.r + p.s) * 0.05, p.y, p.z), q, V(1, 1, 1));
      confetti.im.setMatrixAt(i, m4);
    });
    confetti.im.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- loop
  const v = new THREE.Vector3();
  let last = performance.now(),
    slideT = 0,
    slideI = 0,
    frameN = 0;
  function updateRoom(t, dt) {
    litU += (litTarget - litU) * 0.04;
    setDraw(lit, litU);
    cord.material.opacity += ((focus ? 0.3 : 1) - cord.material.opacity) * 0.08;
    for (const f of deco.floaters) f.o.position.y = f.y + Math.sin(t * 0.8 + f.ph) * 0.05;
    if (deco.turntable) deco.turntable.record.rotation.y = -t * 3.5;
    holiday?.update(t);
    if (frameN % 10 === 0) {
      const now = new Date();
      deco.wallClock && deco.wallClock.set(now);
      zones.love.alarm && zones.love.alarm.set(now);
    }
    for (const h of zones.angel.hearts) {
      h.h.position.y = h.y + Math.sin(t * 0.9 + h.y) * 0.04;
      h.h.rotation.y = Math.sin(t * 0.5 + h.y) * 0.4;
    }
    {
      const z = zones.angel;
      for (let i = 0; i < z.foilSeed.length; i++) {
        const [fx, ph] = z.foilSeed[i];
        m4.compose(
          V(fx, 0, 0),
          q.setFromEuler(e3.set(0, Math.sin(t * 1.4 + ph) * 0.6, Math.sin(t * 0.9 + ph) * 0.02)),
          V(1, 1, 1),
        );
        z.foil.setMatrixAt(i, m4);
      }
      z.foil.instanceMatrix.needsUpdate = true;
    }
    zones.angel.neon.color.setScalar(2.0 + Math.sin(t * 2.2) * 0.08);
    slideT += dt;
    if (slideT > 3.2) {
      slideT = 0;
      slideI++;
      T.drawSlide(zones.film.slide, slideI, NAME);
      zones.film.slideTex.needsUpdate = true;
    }
  }
  let suspended = false;
  let overlay = null;
  function resumeRoom() {
    if (suspended && active && !document.hidden && !(overlay && overlay.classList.contains('open'))) {
      suspended = false;
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }
  document.addEventListener('visibilitychange', resumeRoom);
  function frame(now) {
    if (!active) return;
    if (!overlay) {
      overlay = document.querySelector('.ov');
      if (overlay) new MutationObserver(resumeRoom).observe(overlay, { attributes: true, attributeFilter: ['class'] });
    }
    if (document.hidden || (overlay && overlay.classList.contains('open'))) {
      suspended = true;
      return;
    }
    const elapsed = now - last;
    if (mobile && mode === 'explore' && !focus && elapsed > 0 && elapsed < 250) {
      sampleCount++;
      sampleTime += elapsed;
      if (sampleCount >= 100) {
        const avg = sampleTime / sampleCount;
        let next = quality;
        stableWindows = avg < 24 ? stableWindows + 1 : 0;
        if (avg > 41 && quality > 0) next--;
        if (stableWindows >= 2 && quality < (slowDevice ? 1 : 2)) {
          next++;
          stableWindows = 0;
        }
        if (next !== quality) {
          quality = next;
          renderer.setPixelRatio(pixelRatio());
        }
        sampleCount = 0;
        sampleTime = 0;
      }
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    const smoothing = 1 - Math.pow(1 - k, Math.max(0.1, Math.min(6, elapsed / 16.67)));
    cam.yaw +=
      (goal.yaw + (mode === 'explore' && !focus && !mobile ? Math.sin(t * 0.22) * 0.05 : 0) - cam.yaw) * smoothing;
    cam.pitch += (goal.pitch - cam.pitch) * smoothing;
    cam.dist += (goal.dist - cam.dist) * smoothing;
    cam.target.lerp(goal.target, smoothing);
    camera.position.set(
      cam.target.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist,
      cam.target.y + Math.sin(cam.pitch) * cam.dist,
      cam.target.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist,
    );
    camera.lookAt(cam.target);

    if (photoCam.active) {
      const speed = 1.42,
        sy = Math.sin(photoCam.yaw),
        cy = Math.cos(photoCam.yaw);
      photoCam.x += (-sy * photoCam.forward + cy * photoCam.strafe) * speed * dt;
      photoCam.z += (-cy * photoCam.forward - sy * photoCam.strafe) * speed * dt;
      photoCam.x = Math.max(-2.7, Math.min(2.7, photoCam.x));
      photoCam.z = Math.max(-2.02, Math.min(2.08, photoCam.z));
      const cp = Math.cos(photoCam.pitch);
      camera.position.set(photoCam.x, photoCam.y, photoCam.z);
      camera.lookAt(photoCam.x - Math.sin(photoCam.yaw) * cp, photoCam.y + Math.sin(photoCam.pitch), photoCam.z - Math.cos(photoCam.yaw) * cp);
      const fov = portrait ? 68 : 62;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }

    updateBlow(dt);
    updateSmoke(dt);
    updateConfetti(dt);
    chandelier.group.rotation.y = Math.sin(t * 0.35) * 0.06;
    chandelier.light.intensity = 2.3 * (1 + Math.sin(t * 7.3) * 0.015);
    chandelier.twinkle(t);
    if (mode !== 'intro') updateRoom(t, dt);
    for (let i = 0; i < NSP; i++) {
      const s0 = spSeed[i];
      spPos[i * 3] = s0[0] + Math.sin(t * 0.3 + s0[3]) * 0.08;
      spPos[i * 3 + 1] = s0[1] + Math.sin(t * 0.5 + s0[3] * 2) * 0.06;
    }
    spGeo.attributes.position.needsUpdate = true;
    spMat.opacity = 0.55 + Math.sin(t * 1.3) * 0.15;
    frameN++;

    if (composer) composer.render();
    else renderer.render(scene, camera);

    if (mode === 'explore') positionTags();
    requestAnimationFrame(frame);
  }
  const layoutTags = createTourTags(tags, order, (id) => v.copy(A(id)), camera);
  function positionTags() {
    layoutTags(mobile || innerWidth < 640, focus);
  }
  // ---------------------------------------------------------------- start
  $('tt').textContent = `${C.greeting || 'Happy Birthday'} ${NAME}`;
  $('tsub').textContent = `${C.cafe} · `;
  const openToday = document.createElement('span');
  openToday.className = 'open-today';
  openToday.textContent = 'open today only';
  $('tsub').appendChild(openToday);
  $('ik').textContent = `Today only · ${C.cafe}`;
  // Only the cake, its light and the shell are needed for the first interaction.
  if (!skipIntro) {
    lightCandles();
    frame(performance.now());
    wishUI(false);
    loadBar.style.width = '100%';
    load.classList.add('hide');
  }
  const roomReady = furnishRoom();
  afterBlow = async () => {
    if (!roomIsReady) sub.textContent = 'Lighting the little corners of the cottage…';
    try {
      await roomReady;
    } catch (_) {
      return;
    }
    if (!active) return;
    introUI.classList.remove('show');
    zoomOut();
  };
  await roomReady;
  if (skipIntro) {
    root.add(furnishings);
    cam.yaw = home.yaw;
    cam.pitch = home.pitch;
    cam.dist = home.dist;
    cam.target.copy(home.target);
    goal = { ...home, target: home.target.clone() };
    startExplore();
    frame(performance.now());
    loadBar.style.width = '100%';
    load.classList.add('hide');
    const firstStation = Q.get('station');
    if (order.includes(firstStation)) setTimeout(() => go(firstStation), 500);
  }
}
startRoom().catch(roomFallback);
