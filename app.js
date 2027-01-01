import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const D = window.MV_DATA;
const canvas = document.getElementById('stage');
const audio = document.getElementById('audio');
const lyricStage = document.getElementById('lyric-stage');
const lyricTag = document.getElementById('lyric-tag');
const lyricMain = document.getElementById('lyric-main');
const lyricSub = document.getElementById('lyric-sub');
const startScreen = document.getElementById('start-screen');
const endScreen = document.getElementById('end-screen');
const btnStart = document.getElementById('btn-start');
const btnReplay = document.getElementById('btn-replay');
const btnPlay = document.getElementById('btn-play');
const btnMute = document.getElementById('btn-mute');
const btnFs = document.getElementById('btn-fs');
const iconPlay = document.getElementById('icon-play');
const iconPause = document.getElementById('icon-pause');
const iconVol = document.getElementById('icon-vol');
const iconMuted = document.getElementById('icon-muted');
const seekBar = document.getElementById('seek-bar');
const seekFill = document.getElementById('seek-fill');
const timeNow = document.getElementById('time-now');
const timeTotal = document.getElementById('time-total');

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// --- Soft Clay Three.js Studio Setup (Zero Harsh Bloom, Real Soft Shadows) ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#161b33');
scene.fog = new THREE.Fog('#1b2240', 18, 42);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(9.5, 6.2, 13.5);

// Soft three-point clay studio lighting
const hemiLight = new THREE.HemisphereLight('#fff4e6', '#2a2245', 0.85);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight('#ffe2c2', 1.75);
keyLight.position.set(8, 13, 9);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 36;
keyLight.shadow.camera.left = -10;
keyLight.shadow.camera.right = 10;
keyLight.shadow.camera.top = 10;
keyLight.shadow.camera.bottom = -10;
keyLight.shadow.bias = -0.0005;
keyLight.shadow.radius = 4;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight('#c4b5fd', 0.72);
rimLight.position.set(-9, 6, -8);
scene.add(rimLight);

const warmFill = new THREE.PointLight('#ffb77a', 1.4, 20, 1.5);
warmFill.position.set(0, 3.2, 2);
scene.add(warmFill);

// Matte Polymer Clay Material Factory (velvety matte, zero plastic specular)
function clay(color, emissive = null, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.94,
    metalness: 0.0,
    ...(emissive ? { emissive, emissiveIntensity } : {}),
  });
}

function addShadow(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function makeClayCloud(scale = 1, color = '#f4ede8') {
  const g = new THREE.Group();
  const mat = clay(color);
  const puffs = [[0, 0, 0, 0.9], [-0.75, -0.12, 0.08, 0.68], [0.78, -0.1, -0.05, 0.72], [0.25, 0.32, 0.12, 0.62], [-0.32, 0.25, -0.1, 0.56]];
  for (const [x, y, z, r] of puffs) {
    const m = addShadow(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mat), true, true);
    m.position.set(x, y, z);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

function makeIslandBase(radius = 6.2, topColor = '#28304d', rimColor = '#3a4468') {
  const g = new THREE.Group();
  const base = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.88, 1.1, 48), clay(topColor)), false, true);
  base.position.y = -0.55;
  const lip = addShadow(new THREE.Mesh(new THREE.TorusGeometry(radius, 0.26, 16, 64), clay(rimColor)), false, true);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = -0.05;
  g.add(base, lip);
  return g;
}

// --- DIORAMA 1: Miniature Soft Clay Thành Đô Island ---
const cityGroup = new THREE.Group();
cityGroup.add(makeIslandBase(6.6, '#262d47', '#384166'));

const rCity = rng(202703);
const bPalette = ['#394263', '#49456b', '#56496b', '#334866', '#5e4b63'];
const winMat = clay('#fff3c4', '#ffd07a', 0.9);
const bCoords = [
  [-3.8, -2.2, 1.5, 3.6, 1.5], [-2.0, -3.2, 1.6, 4.4, 1.6], [2.2, -3.0, 1.7, 4.1, 1.6],
  [3.9, -1.8, 1.5, 3.3, 1.5], [-4.2, 0.4, 1.4, 2.7, 1.4], [4.1, 0.7, 1.5, 2.9, 1.5],
  [-3.0, 2.5, 1.5, 2.4, 1.4], [3.1, 2.6, 1.4, 2.3, 1.4], [-1.0, -4.4, 1.5, 3.1, 1.4],
  [1.1, -4.3, 1.5, 3.4, 1.4],
];
bCoords.forEach(([x, z, w, h, d], idx) => {
  const b = addShadow(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, 0.22), clay(bPalette[idx % bPalette.length])));
  b.position.set(x, h / 2, z);
  cityGroup.add(b);
  // Warm rounded pill windows on front face
  const rows = Math.max(2, Math.floor(h / 0.9));
  for (let r = 0; r < rows; r++) {
    for (let c = -1; c <= 1; c += 2) {
      if (rCity() < 0.25) continue;
      const win = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.36, 0.08, 2, 0.06), winMat);
      win.position.set(x + c * (w * 0.23), 0.75 + r * 0.75, z + d / 2 + 0.01);
      cityGroup.add(win);
    }
  }
});

// Sculpted Clay Chengdu Pagoda (Centerpiece)
const pagoda = new THREE.Group();
const pBodyMat = clay('#543d57');
const pRoofMat = clay('#d97762');
const pGlowMat = clay('#ffe8a3', '#ffb84d', 1.1);
for (let t = 0; t < 3; t++) {
  const s = 1 - t * 0.22;
  const body = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.75 * s, 0.85 * s, 0.95, 24), pBodyMat));
  body.position.y = 0.5 + t * 1.15;
  const roof = addShadow(new THREE.Mesh(new THREE.ConeGeometry(1.55 * s, 0.52, 24), pRoofMat));
  roof.position.y = 1.05 + t * 1.15;
  const eave = addShadow(new THREE.Mesh(new THREE.TorusGeometry(1.48 * s, 0.1, 12, 32), pRoofMat));
  eave.rotation.x = Math.PI / 2;
  eave.position.y = 0.82 + t * 1.15;
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.78 * s, 0.78 * s, 0.22, 24), pGlowMat);
  glow.position.y = 0.55 + t * 1.15;
  pagoda.add(body, roof, eave, glow);
}
const spire = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), clay('#fcd34d', '#fbbf24', 0.4)));
spire.position.y = 3.9;
pagoda.add(spire);
pagoda.position.set(0, 0, -0.6);
cityGroup.add(pagoda);

// Soft rounded clay trees ("Hàng cây đã thưa dần")
[[-2.1, 0.9], [2.1, 1.1], [-1.3, 3.2], [1.6, 3.1]].forEach(([x, z], i) => {
  const trunk = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.9, 12), clay('#7c5848')));
  trunk.position.set(x, 0.45, z);
  const crown = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.55 + (i % 2) * 0.1, 18, 16), clay(i % 2 ? '#5a8f7b' : '#4a7c7a')));
  crown.position.set(x, 1.15, z);
  cityGroup.add(trunk, crown);
});

// Soft drifting clay clouds above city
const cityClouds = [makeClayCloud(0.85, '#e6dff0'), makeClayCloud(0.7, '#d9d5eb')];
cityClouds[0].position.set(-3.6, 5.4, -2.5);
cityClouds[1].position.set(3.8, 5.0, -3.2);
cityGroup.add(...cityClouds);

// Plump clay sun (sets during Verse 1, rises during Sunrise Finale)
const claySun = new THREE.Mesh(new THREE.SphereGeometry(2.3, 32, 24), clay('#ffb48a', '#ff8c61', 0.55));
claySun.position.set(0, 4.5, -9.5);
cityGroup.add(claySun);

// Gentle clay raindrops (stay inside island radius, never in camera face!)
const clayDrops = [];
const dropGeo = new THREE.CapsuleGeometry(0.045, 0.18, 6, 10);
const dropMat = clay('#a5d8ff', '#7dd3fc', 0.25);
for (let i = 0; i < 48; i++) {
  const m = new THREE.Mesh(dropGeo, dropMat);
  const a = rCity() * TAU;
  const rad = 0.6 + rCity() * 5.2;
  m.position.set(Math.cos(a) * rad, rCity() * 7.5, Math.sin(a) * rad);
  m.userData.spd = 3.2 + rCity() * 2.2;
  cityGroup.add(m);
  clayDrops.push(m);
}
cityGroup.position.y = -0.65;
scene.add(cityGroup);

// --- DIORAMA 2: REAL Hand-Sculpted 3D Clay Heart (Two Plump Halves!) ---
const heartGroup = new THREE.Group();
heartGroup.add(makeIslandBase(4.4, '#2d1e3d', '#432c59'));

function makeHeartHalf(side) {
  const s = new THREE.Shape();
  s.moveTo(0, -1.55);
  s.bezierCurveTo(side * 1.9, -0.45, side * 2.2, 1.35, side * 1.05, 1.65);
  s.bezierCurveTo(side * 0.45, 1.82, side * 0.08, 1.35, 0, 0.85);
  s.lineTo(0, -1.55);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.55,
    bevelEnabled: true,
    bevelThickness: 0.52,
    bevelSize: 0.38,
    bevelSegments: 14,
    curveSegments: 32,
  });
  geo.translate(0, 0, -0.275);
  return geo;
}

const heartMat = clay('#f47296', '#db2777', 0.14);
const heartLeft = addShadow(new THREE.Mesh(makeHeartHalf(-1), heartMat));
const heartRight = addShadow(new THREE.Mesh(makeHeartHalf(1), heartMat));
const heartHolder = new THREE.Group();
heartHolder.add(heartLeft, heartRight);
heartHolder.position.y = 1.65;

// Warm glowing clay core revealed when heart splits in Hook 2
const heartCore = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 20), clay('#fde68a', '#f59e0b', 1.35));
heartCore.position.y = 1.65;

// Soft orbiting clay beads (minimal, clean)
const heartBeads = [];
const beadColors = ['#fbcfe8', '#fde68a', '#c4b5fd'];
for (let i = 0; i < 6; i++) {
  const b = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), clay(beadColors[i % 3])));
  heartGroup.add(b);
  heartBeads.push(b);
}
heartGroup.add(heartHolder, heartCore);
heartGroup.position.y = -0.75;
scene.add(heartGroup);

// --- DIORAMA 3: Cozy Golden Clay Umbrella on Soft Puddle ---
const umbrellaGroup = new THREE.Group();
umbrellaGroup.add(makeIslandBase(4.8, '#23314f', '#34476e'));

const puddle = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.08, 48), new THREE.MeshStandardMaterial({ color: '#3b527a', roughness: 0.35, metalness: 0.05 })), false, true);
puddle.position.y = 0.04;
umbrellaGroup.add(puddle);

const uRig = new THREE.Group();
const uCanopy = addShadow(new THREE.Mesh(new THREE.SphereGeometry(2.35, 36, 20, 0, TAU, 0, Math.PI * 0.48), clay('#fbbf24', '#f59e0b', 0.12)));
uCanopy.position.y = 2.0;
const uRim = addShadow(new THREE.Mesh(new THREE.TorusGeometry(2.32, 0.12, 14, 48), clay('#fde68a')));
uRim.rotation.x = Math.PI / 2;
uRim.position.y = 2.15;
const uTip = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), clay('#fde68a')));
uTip.position.y = 4.4;

// Curved J-handle via TubeGeometry
const handleCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 4.3, 0),
  new THREE.Vector3(0, 1.3, 0),
  new THREE.Vector3(0.18, 0.85, 0),
  new THREE.Vector3(0.55, 0.92, 0),
]);
const uHandle = addShadow(new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 28, 0.085, 12, false), clay('#8d5b4c')));
const uHandleCap = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), clay('#8d5b4c')));
uHandleCap.position.set(0.55, 0.92, 0);
const uLantern = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 16), clay('#fff3c4', '#fbbf24', 1.3));
uLantern.position.set(0.52, 1.72, 0.42);
uRig.add(uCanopy, uRim, uTip, uHandle, uHandleCap, uLantern);
umbrellaGroup.add(uRig);

// Soft puddle ripple rings
const uRipples = [0, 1, 2].map(() => {
  const r = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 10, 48), clay('#93c5fd', '#60a5fa', 0.25));
  r.rotation.x = Math.PI / 2;
  r.position.y = 0.1;
  umbrellaGroup.add(r);
  return r;
});
umbrellaGroup.position.y = -0.8;
scene.add(umbrellaGroup);

// --- DIORAMA 4: Floating Warm Clay Lanterns & Crescent Moon ---
const lanternsGroup = new THREE.Group();
const moon = addShadow(new THREE.Mesh(new THREE.SphereGeometry(1.5, 28, 24), clay('#fef3c7', '#fde68a', 0.35)));
moon.position.set(-3.8, 2.0, -4.5);
lanternsGroup.add(moon, makeClayCloud(0.95, '#d8d5eb'));
lanternsGroup.children[1].position.set(-2.8, 1.2, -3.5);

const lanternList = [];
const lBodyGeo = new THREE.SphereGeometry(0.46, 20, 16);
const lCapGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.12, 16);
const lColors = ['#fb923c', '#fbbf24', '#f472b6', '#fca5a5'];
for (let i = 0; i < 14; i++) {
  const lg = new THREE.Group();
  const col = lColors[i % lColors.length];
  const body = addShadow(new THREE.Mesh(lBodyGeo, clay(col, col, 0.42)));
  body.scale.set(0.85, 1.18, 0.85);
  const topCap = new THREE.Mesh(lCapGeo, clay('#5c3d35'));
  topCap.position.y = 0.52;
  const botCap = topCap.clone();
  botCap.position.y = -0.52;
  lg.add(body, topCap, botCap);
  lg.position.set((rCity() - 0.5) * 11, (rCity() - 0.2) * 7, (rCity() - 0.5) * 8);
  lg.userData = { spd: 0.45 + rCity() * 0.55, ph: rCity() * TAU };
  lanternsGroup.add(lg);
  lanternList.push(lg);
}
scene.add(lanternsGroup);

// --- DIORAMA 5: Minimal Sculpted Clay ECG Pulse Tube ---
const ecgGroup = new THREE.Group();
ecgGroup.add(makeIslandBase(4.8, '#1a2836', '#283d52'));

const pulsePts = [
  [-3.8, 1.6, 0], [-2.0, 1.6, 0], [-1.5, 2.0, 0], [-1.1, 1.2, 0],
  [-0.5, 3.2, 0], [0.1, 0.4, 0], [0.7, 2.1, 0], [1.2, 1.6, 0], [3.8, 1.6, 0],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));
const ecgPulseMesh = addShadow(new THREE.Mesh(
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pulsePts), 72, 0.14, 14, false),
  clay('#4ade80', '#22c55e', 0.45)
));
const ecgFlatMesh = addShadow(new THREE.Mesh(
  new THREE.CapsuleGeometry(0.13, 7.2, 10, 16),
  clay('#fb7185', '#ef4444', 0.55)
));
ecgFlatMesh.rotation.z = Math.PI / 2;
ecgFlatMesh.position.y = 1.6;
ecgGroup.add(ecgPulseMesh, ecgFlatMesh);
scene.add(ecgGroup);

// --- DIORAMA 6: 5-Band Matte Pastel Clay Rainbow + Fluffy Clouds ---
const rainbowGroup = new THREE.Group();
rainbowGroup.add(makeIslandBase(5.8, '#3b325c', '#52467a'));

const rbRig = new THREE.Group();
const rbColors = ['#fb7185', '#fdba74', '#fde68a', '#7dd3fc', '#c4b5fd'];
rbColors.forEach((col, i) => {
  const arc = addShadow(new THREE.Mesh(
    new THREE.TorusGeometry(3.8 - i * 0.36, 0.19, 18, 64, Math.PI),
    clay(col, col, 0.1)
  ));
  rbRig.add(arc);
});
rbRig.position.y = 0.6;
rainbowGroup.add(rbRig);

const leftCloud = makeClayCloud(1.35, '#fff8f2');
leftCloud.position.set(-3.3, 0.85, 0.3);
const rightCloud = makeClayCloud(1.35, '#fff8f2');
rightCloud.position.set(3.3, 0.85, 0.3);
rainbowGroup.add(leftCloud, rightCloud);
scene.add(rainbowGroup);

// --- Web Audio API gentle breath pulse ---
let audioCtx = null, analyser = null, freqData = null, useSynthBeat = false;
let bass = 0, started = false, lastLyricKey = '';

function initAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { useSynthBeat = true; return; }
  try {
    audioCtx = new AC();
    const src = audioCtx.createMediaElementSource(audio);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.85;
    src.connect(analyser);
    analyser.connect(audioCtx.destination);
    freqData = new Uint8Array(analyser.frequencyBinCount);
  } catch {
    useSynthBeat = true;
  }
}

function sampleAudio(t) {
  if (!useSynthBeat && analyser && freqData && !audio.paused) {
    analyser.getByteFrequencyData(freqData);
    let b = 0;
    for (let i = 0; i < 8; i++) b += freqData[i];
    const raw = b / (8 * 255);
    if (raw > 0.01) { bass = lerp(bass, raw, 0.15); return; }
  }
  bass = 0.25 + 0.2 * Math.sin(t * 2.8);
}

// --- Clean Kinetic Typography Updater ---
function updateLyrics(t, shot) {
  if (!started) { lyricStage.classList.remove('show'); return; }
  const line = D.lyrics.find((l) => t >= l.t && t < l.e);
  if (!line) {
    if (lastLyricKey !== '') {
      lastLyricKey = '';
      lyricStage.classList.remove('show');
    }
    return;
  }
  const key = `${line.t}:${line.text}`;
  if (key === lastLyricKey) return;
  lastLyricKey = key;

  lyricStage.classList.remove('show');
  // Force quick reflow so smooth entrance replays cleanly on each line
  void lyricStage.offsetWidth;
  lyricStage.className = `lyric-stage pos-${line.pos || 'top'}${line.hero ? ' hero' : ''} show`;
  lyricTag.textContent = shot.tag || '';
  lyricMain.textContent = line.text;
  lyricSub.textContent = line.sub || '';
}

// --- Main Smooth 60fps Loop (ZERO Camera Shake!) ---
const tmpBg = new THREE.Color();
const tmpFog = new THREE.Color();
const tmpKey = new THREE.Color();
const desiredPos = new THREE.Vector3();
const currentLook = new THREE.Vector3(0, 1.8, 0);
const desiredLook = new THREE.Vector3();
let prevNow = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = clamp((now - (prevNow || now)) / 1000, 0.001, 0.05);
  prevNow = now;

  const t = started ? (audio.currentTime || 0) : ((now * 0.00035) % 14);
  sampleAudio(t);

  const shot = D.shots.find((s) => t >= s.s && t < s.e) || D.shots[D.shots.length - 1];
  const sp = clamp((t - shot.s) / Math.max(0.5, shot.e - shot.s));

  // Smooth atmosphere & lighting transitions
  const damp = 1 - Math.exp(-3.2 * dt);
  tmpBg.set(shot.bg); tmpFog.set(shot.fog); tmpKey.set(shot.keyCol);
  scene.background.lerp(tmpBg, damp);
  scene.fog.color.lerp(tmpFog, damp);
  keyLight.color.lerp(tmpKey, damp);

  // Ultra-smooth gliding camera (ZERO shake!)
  desiredPos.set(
    lerp(shot.camA[0], shot.camB[0], sp),
    lerp(shot.camA[1], shot.camB[1], sp) + Math.sin(t * 0.7) * 0.12,
    lerp(shot.camA[2], shot.camB[2], sp)
  );
  desiredLook.set(shot.look[0], shot.look[1], shot.look[2]);
  camera.position.lerp(desiredPos, 1 - Math.exp(-2.8 * dt));
  currentLook.lerp(desiredLook, 1 - Math.exp(-3.2 * dt));
  camera.lookAt(currentLook);

  // Show active clay diorama
  const mode = shot.diorama;
  cityGroup.visible = (mode === 'city' || mode === 'sunrise');
  heartGroup.visible = (mode === 'heart');
  umbrellaGroup.visible = (mode === 'umbrella');
  lanternsGroup.visible = (mode === 'lanterns');
  ecgGroup.visible = (mode === 'ecg');
  rainbowGroup.visible = (mode === 'rainbow');

  if (cityGroup.visible) {
    cityGroup.rotation.y = Math.sin(t * 0.15) * 0.12;
    cityClouds[0].position.x = -3.6 + Math.sin(t * 0.25) * 0.6;
    cityClouds[1].position.x = 3.8 + Math.cos(t * 0.22) * 0.6;
    claySun.visible = !!shot.sun;
    if (claySun.visible) {
      claySun.position.y = mode === 'sunrise' ? lerp(1.5, 4.8, sp) : lerp(5.2, 0.2, sp);
    }
    const showRain = !!shot.rain;
    for (const d of clayDrops) {
      d.visible = showRain;
      if (!showRain) continue;
      d.position.y -= d.userData.spd * dt;
      if (d.position.y < 0.2) d.position.y = 7.6;
    }
  }

  if (heartGroup.visible) {
    const breath = 1 + bass * 0.09 + Math.sin(t * 2.2) * 0.03;
    heartHolder.scale.setScalar(breath);
    heartHolder.rotation.y = Math.sin(t * 0.55) * 0.42;
    const gap = lerp(heartRight.position.x, (shot.split || 0) * 0.78, damp);
    heartLeft.position.x = -gap;
    heartRight.position.x = gap;
    heartLeft.rotation.z = gap * 0.18;
    heartRight.rotation.z = -gap * 0.18;
    heartMat.color.lerp(new THREE.Color(shot.gold ? '#fbbf24' : '#f47296'), damp);
    heartCore.visible = gap > 0.06;
    heartCore.scale.setScalar(0.8 + bass * 0.35);
    heartBeads.forEach((b, i) => {
      const a = t * 0.65 + (i / 6) * TAU;
      b.position.set(Math.cos(a) * 3.1, 1.8 + Math.sin(t * 1.4 + i) * 0.45, Math.sin(a) * 2.4);
    });
  }

  if (umbrellaGroup.visible) {
    uRig.position.y = Math.sin(t * 1.3) * 0.16;
    uRig.rotation.y = t * 0.28;
    uRipples.forEach((r, i) => {
      const p = (t * 0.45 + i / 3) % 1;
      const sc = 0.5 + p * 2.4;
      r.scale.set(sc, sc, 1);
      r.material.opacity = 1 - p;
      r.material.transparent = true;
    });
  }

  if (lanternsGroup.visible) {
    for (const lg of lanternList) {
      lg.position.y += lg.userData.spd * dt;
      lg.position.x += Math.sin(t * 0.8 + lg.userData.ph) * 0.18 * dt;
      if (lg.position.y > 6.8) lg.position.y = -1.6;
    }
  }

  if (ecgGroup.visible) {
    const crashed = t >= 87.0;
    ecgPulseMesh.visible = !crashed;
    ecgFlatMesh.visible = crashed;
    if (!crashed) ecgPulseMesh.scale.y = 0.92 + bass * 0.18;
  }

  if (rainbowGroup.visible) {
    const fadeDream = t >= 161.6 ? clamp((t - 161.6) / 4.0) : 0;
    rbRig.position.y = 0.6 + fadeDream * 3.5;
    rbRig.scale.setScalar(1 - fadeDream * 0.35);
    leftCloud.position.y = 0.85 + Math.sin(t * 0.9) * 0.1;
    rightCloud.position.y = 0.85 + Math.cos(t * 0.9) * 0.1;
  }

  renderer.render(scene, camera);

  if (started) {
    updateLyrics(t, shot);
    const dur = audio.duration || D.duration;
    seekFill.style.width = `${clamp(t / dur) * 100}%`;
    seekBar.setAttribute('aria-valuenow', Math.floor(t));
    timeNow.textContent = fmtTime(t);
    timeTotal.textContent = fmtTime(dur);
  }
}

// --- Controls ---
function syncPlayUI() {
  const p = audio.paused;
  document.body.classList.toggle('paused', p);
  iconPlay.toggleAttribute('hidden', !p);
  iconPause.toggleAttribute('hidden', p);
}

async function startMV(fromStart = false) {
  initAudio();
  if (fromStart) { audio.currentTime = 0; lastLyricKey = ''; }
  started = true;
  startScreen.classList.add('hidden');
  endScreen.classList.add('hidden');
  try { await audio.play(); } catch {}
  syncPlayUI();
}

function togglePlay() {
  if (!started) return startMV(false);
  initAudio();
  if (audio.paused) { endScreen.classList.add('hidden'); audio.play().catch(() => {}); }
  else audio.pause();
  syncPlayUI();
}

function toggleMute() {
  audio.muted = !audio.muted;
  iconVol.toggleAttribute('hidden', audio.muted);
  iconMuted.toggleAttribute('hidden', !audio.muted);
}

function toggleFs() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
}

seekBar.addEventListener('click', (e) => {
  const rect = seekBar.getBoundingClientRect();
  audio.currentTime = clamp((e.clientX - rect.left) / rect.width) * (audio.duration || D.duration);
  if (!started) startMV(false);
});

btnStart.addEventListener('click', () => startMV(true));
btnReplay.addEventListener('click', () => startMV(true));
btnPlay.addEventListener('click', togglePlay);
btnMute.addEventListener('click', toggleMute);
btnFs.addEventListener('click', toggleFs);
audio.addEventListener('play', syncPlayUI);
audio.addEventListener('pause', syncPlayUI);
audio.addEventListener('ended', () => { syncPlayUI(); endScreen.classList.remove('hidden'); });
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  else if (e.key === 'm' || e.key === 'M') toggleMute();
  else if (e.key === 'f' || e.key === 'F') toggleFs();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

syncPlayUI();
requestAnimationFrame(animate);
