import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const D = window.MV_DATA;
const stage = document.getElementById('stage');
const overlay = document.getElementById('overlay');
const octx = overlay.getContext('2d');
const audio = document.getElementById('audio');
const startScreen = document.getElementById('start-screen');
const endScreen = document.getElementById('end-screen');
const codeCard = document.getElementById('code-card');
const codeBody = document.getElementById('code-body');
const codeAlert = document.getElementById('code-alert');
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
const PCOUNT = 4400;
const BARS = 72;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// --- Three.js Renderer + HDR Bloom ---
const renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#040814');
scene.fog = new THREE.FogExp2('#081229', 0.022);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(0, 3, 20);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.42, 0.42, 0.58);
composer.addPass(bloomPass);

// --- 1. Unified 4,400-Glyph GPU Morphing Point Cloud ---
function makeGlyphAtlas() {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 64;
  const g = c.getContext('2d');
  const glyphs = ['e', 'm', 'a', 'n', 'h', '0', '1', '*', '+', '·'];
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  glyphs.forEach((ch, i) => {
    const cx = i * 64 + 32;
    const rad = g.createRadialGradient(cx, 32, 2, cx, 32, 28);
    rad.addColorStop(0, 'rgba(255,255,255,0.38)');
    rad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rad;
    g.fillRect(i * 64, 0, 64, 64);
    g.fillStyle = '#ffffff';
    g.font = i === 9 ? '900 44px "JetBrains Mono", monospace' : '700 36px "JetBrains Mono", monospace';
    g.fillText(ch, cx, 34);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

const rP = rng(202702);
const shapesPos = Array.from({ length: 6 }, () => new Float32Array(PCOUNT * 3));
const shapesCol = Array.from({ length: 6 }, () => new Float32Array(PCOUNT * 3));
const aGlyph = new Float32Array(PCOUNT);
const aRand = new Float32Array(PCOUNT);

for (let i = 0; i < PCOUNT; i++) {
  const i3 = i * 3;
  aGlyph[i] = Math.floor(rP() * 10);
  aRand[i] = rP();

  // 0: City night bokeh & stardust
  shapesPos[0][i3] = (rP() - 0.5) * 46;
  shapesPos[0][i3 + 1] = rP() * 18 - 1;
  shapesPos[0][i3 + 2] = (rP() - 0.5) * 52 - 6;
  const c0 = rP();
  const col0 = c0 < 0.35 ? [1.0, 0.78, 0.35] : c0 < 0.7 ? [0.28, 0.78, 1.0] : [0.96, 0.42, 0.72];
  shapesCol[0].set(col0, i3);

  // 1: 3D Parametric Memory Eye (concave almond + sunset iris + black pupil void)
  const u = (rP() - 0.5) * 2; // [-1, 1]
  const vLim = (1 - u * u) * 0.92;
  const v = (rP() - 0.5) * 2 * vLim;
  const dist = Math.hypot(u * 1.4, v * 1.05);
  const ex = u * 9.5;
  const ey = v * 4.8;
  const ez = -Math.cos(clamp(dist, 0, 1.3) * 1.1) * 2.4 + (rP() - 0.5) * 0.35;
  // Push pupil particles to iris ring so pupil stays a deep dark portal
  if (dist < 0.22) {
    const ang = rP() * TAU;
    const rr = 0.24 + rP() * 0.22;
    shapesPos[1][i3] = Math.cos(ang) * rr * 6.8;
    shapesPos[1][i3 + 1] = Math.sin(ang) * rr * 4.4;
    shapesPos[1][i3 + 2] = -1.6 + (rP() - 0.5) * 0.3;
    shapesCol[1].set([1.0, 0.72, 0.28], i3);
  } else {
    shapesPos[1][i3] = ex;
    shapesPos[1][i3 + 1] = ey;
    shapesPos[1][i3 + 2] = ez;
    if (dist < 0.48) shapesCol[1].set([1.0, 0.52, 0.25], i3);
    else if (vLim - Math.abs(v) < 0.14) shapesCol[1].set([0.25, 0.85, 1.0], i3);
    else shapesCol[1].set(u < 0 ? [0.96, 0.42, 0.72] : [0.42, 0.65, 1.0], i3);
  }

  // 2: 3D Volumetric Cracked Heart
  const ht = rP() * TAU;
  const shell = Math.pow(rP(), 0.38);
  const hx = 16 * Math.pow(Math.sin(ht), 3) * 0.28 * shell;
  const hy = (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) * 0.28 * shell + 0.8;
  const hz = (rP() - 0.5) * 3.8 * (1 - shell * 0.55);
  const isCrack = Math.abs(hx - Math.sin(hy * 1.4) * 0.35) < 0.24 && hy > -2.5 && hy < 3.2;
  shapesPos[2][i3] = hx + (isCrack ? (hx > 0 ? 0.22 : -0.22) : 0);
  shapesPos[2][i3 + 1] = hy;
  shapesPos[2][i3 + 2] = hz;
  if (isCrack) shapesCol[2].set([1.0, 0.98, 1.0], i3);
  else if (shell < 0.55) shapesCol[2].set([1.0, 0.68, 0.42], i3);
  else shapesCol[2].set([0.96, 0.24, 0.58], i3);

  // 3: 360° Stardust Shatter Storm
  const phi = Math.acos(2 * rP() - 1);
  const theta = rP() * TAU;
  const rad3 = 4 + Math.pow(rP(), 0.7) * 19;
  shapesPos[3][i3] = rad3 * Math.sin(phi) * Math.cos(theta);
  shapesPos[3][i3 + 1] = rad3 * Math.cos(phi) * 0.7 + 1.0;
  shapesPos[3][i3 + 2] = rad3 * Math.sin(phi) * Math.sin(theta);
  const c3 = rP();
  shapesCol[3].set(c3 < 0.33 ? [0.96, 0.44, 0.72] : c3 < 0.66 ? [0.22, 0.78, 1.0] : [1.0, 0.86, 0.38], i3);

  // 4: 3D Curved 5-Band Spectrum Rainbow Arch over Thành Đô
  const band = i % 5;
  const ang4 = Math.PI * (0.08 + rP() * 0.84);
  const r4 = 14.2 - band * 0.85 + (rP() - 0.5) * 0.3;
  shapesPos[4][i3] = Math.cos(ang4) * r4;
  shapesPos[4][i3 + 1] = Math.sin(ang4) * r4 * 0.82 - 1.2;
  shapesPos[4][i3 + 2] = -9.5 + (rP() - 0.5) * 1.6 - band * 0.4;
  const rCols = [[0.96, 0.28, 0.42], [1.0, 0.56, 0.22], [1.0, 0.86, 0.28], [0.22, 0.78, 1.0], [0.68, 0.42, 0.98]];
  shapesCol[4].set(rCols[band], i3);

  // 5: Reformed Warm Golden Heart (Unbroken)
  shapesPos[5][i3] = hx;
  shapesPos[5][i3 + 1] = hy;
  shapesPos[5][i3 + 2] = hz;
  shapesCol[5].set(shell < 0.55 ? [1.0, 0.94, 0.72] : [1.0, 0.66, 0.24], i3);
}

const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(shapesPos[0]), 3));
pGeo.setAttribute('aTarget', new THREE.BufferAttribute(new Float32Array(shapesPos[0]), 3));
pGeo.setAttribute('aColA', new THREE.BufferAttribute(new Float32Array(shapesCol[0]), 3));
pGeo.setAttribute('aColB', new THREE.BufferAttribute(new Float32Array(shapesCol[0]), 3));
pGeo.setAttribute('aGlyph', new THREE.BufferAttribute(aGlyph, 1));
pGeo.setAttribute('aRand', new THREE.BufferAttribute(aRand, 1));

const pMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uAtlas: { value: makeGlyphAtlas() },
    uMorph: { value: 1 },
    uTime: { value: 0 },
    uBass: { value: 0 },
    uDesat: { value: 0 },
    uDissolve: { value: 0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
  },
  vertexShader: `
    attribute vec3 aTarget;
    attribute vec3 aColA;
    attribute vec3 aColB;
    attribute float aGlyph;
    attribute float aRand;
    uniform float uMorph, uTime, uBass, uDissolve, uPixelRatio;
    varying vec3 vCol;
    varying float vGlyph, vAlpha;
    void main() {
      vec3 p = mix(position, aTarget, uMorph);
      float w = sin(uTime * 1.8 + aRand * 6.2831);
      p.y += w * 0.14 + uDissolve * (4.0 + aRand * 10.0);
      p.x += cos(uTime * 1.3 + aRand * 6.2831) * (0.08 + uDissolve * 2.2);
      p *= 1.0 + uBass * 0.08;
      vCol = mix(aColA, aColB, uMorph);
      vGlyph = aGlyph;
      vAlpha = (0.58 + 0.42 * abs(w)) * (1.0 - uDissolve * 0.82);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = clamp((105.0 + aRand * 75.0 + uBass * 42.0) * uPixelRatio / max(1.8, -mv.z), 2.5, 30.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D uAtlas;
    uniform float uDesat;
    varying vec3 vCol;
    varying float vGlyph, vAlpha;
    void main() {
      vec2 uv = vec2((vGlyph + gl_PointCoord.x) / 10.0, 1.0 - gl_PointCoord.y);
      vec4 tex = texture2D(uAtlas, uv);
      if (tex.a < 0.08) discard;
      float lum = dot(vCol, vec3(0.299, 0.587, 0.114));
      vec3 col = mix(vCol, vec3(lum * 0.72, lum * 0.92, lum * 1.15), uDesat);
      gl_FragColor = vec4(col * 0.76, tex.a * vAlpha * 0.62);
    }
  `,
});
const particleCloud = new THREE.Points(pGeo, pMat);
scene.add(particleCloud);

// --- 2. 3D Thành Đô Skyline (InstancedMesh + Procedural Window Shader) + Mirror Water Floor ---
const cityGroup = new THREE.Group();
const rC = rng(998877);
const BCOUNT = 110;
const bGeo = new THREE.BoxGeometry(1, 1, 1);
const bMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uWarm: { value: 0 } },
  vertexShader: `
    varying vec2 vUv;
    varying float vH;
    varying vec3 vN;
    void main() {
      vUv = uv;
      vN = normal;
      vec4 wp = instanceMatrix * vec4(position, 1.0);
      vH = wp.y;
      gl_Position = projectionMatrix * modelViewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime, uWarm;
    varying vec2 vUv;
    varying float vH;
    varying vec3 vN;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() {
      vec3 base = mix(vec3(0.025, 0.045, 0.095), vec3(0.08, 0.04, 0.08), uWarm);
      if (abs(vN.y) < 0.5) {
        vec2 grid = vec2(6.0, 14.0);
        vec2 id = floor(vUv * grid);
        vec2 f = fract(vUv * grid);
        float h = hash(id + floor(vH));
        float win = step(0.24, f.x) * step(f.x, 0.76) * step(0.22, f.y) * step(f.y, 0.78);
        float lit = step(0.58, h) * (0.55 + 0.45 * sin(uTime * 1.4 + h * 18.0));
        vec3 wCol = h > 0.78 ? vec3(0.38, 0.84, 1.0) : vec3(1.0, 0.76, 0.36);
        base += wCol * win * lit * 1.15;
      }
      gl_FragColor = vec4(base, 1.0);
    }
  `,
});
const buildings = new THREE.InstancedMesh(bGeo, bMat, BCOUNT);
const dummy = new THREE.Object3D();
for (let i = 0; i < BCOUNT; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const x = side * (6.2 + rC() * 24);
  const z = -65 + rC() * 92;
  const w = 1.8 + rC() * 3.8;
  const h = 4 + Math.pow(rC(), 1.3) * 20;
  const d = 2.0 + rC() * 3.8;
  dummy.position.set(x, h / 2 - 2.6, z);
  dummy.scale.set(w, h, d);
  dummy.updateMatrix();
  buildings.setMatrixAt(i, dummy.matrix);
}
cityGroup.add(buildings);

// Stylized Rim-Lit Chengdu Pagoda at horizon
const pagoda = new THREE.Group();
for (let t = 0; t < 4; t++) {
  const rRoof = 2.8 - t * 0.48;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(rRoof, 0.75, 6),
    new THREE.MeshBasicMaterial({ color: '#0b1020' })
  );
  roof.position.y = t * 1.45;
  pagoda.add(roof);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(rRoof * 0.88, 0.045, 6, 24),
    new THREE.MeshBasicMaterial({ color: '#fbbf24' })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = t * 1.45 - 0.35;
  pagoda.add(rim);
}
pagoda.position.set(0, -1.6, -42);
cityGroup.add(pagoda);

// Wet Mirror Water Floor Shader
const floorMat = new THREE.ShaderMaterial({
  transparent: true,
  uniforms: { uTime: { value: 0 }, uWarm: { value: 0 }, uBass: { value: 0 } },
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vW;
    void main() {
      vUv = uv;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vW = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime, uWarm, uBass;
    varying vec2 vUv;
    varying vec3 vW;
    void main() {
      float dist = length(vW.xz) * 0.028;
      float rip = sin(vW.z * 2.2 - uTime * 3.5 + sin(vW.x * 1.6)) * 0.5 + 0.5;
      float streak = exp(-abs(vW.x) * 0.22) * (0.35 + 0.65 * rip);
      vec3 cCool = vec3(0.14, 0.45, 0.85);
      vec3 cWarm = vec3(1.0, 0.55, 0.24);
      vec3 col = mix(cCool, cWarm, uWarm) * streak * (0.45 + uBass * 0.45);
      float ring = smoothstep(0.06, 0.0, abs(fract(length(vW.xz) * 0.18 - uTime * 0.5) - 0.5)) * exp(-dist * 1.8);
      col += vec3(0.55, 0.85, 1.0) * ring * 0.35;
      gl_FragColor = vec4(col, clamp(0.88 - dist * 0.7, 0.0, 0.85));
    }
  `,
});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -2.6;
scene.add(floor);
scene.add(cityGroup);

// Sun / Sunrise sphere
const sunGroup = new THREE.Group();
const sunMesh = new THREE.Mesh(
  new THREE.SphereGeometry(5.5, 28, 28),
  new THREE.MeshBasicMaterial({ color: '#fdba74' })
);
sunGroup.add(sunMesh);
sunGroup.position.set(0, 6, -56);
scene.add(sunGroup);

// --- 3. 3D GPU Rain (InstancedMesh) ---
const RCOUNT = 420;
const rainGeo = new THREE.PlaneGeometry(0.032, 1.45);
const rainMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.55 } },
  vertexShader: `
    uniform float uTime;
    varying float vA;
    void main() {
      vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      float spd = 16.0 + fract(instPos.x * 13.7) * 14.0;
      float y = mod(instPos.y - uTime * spd + 14.0, 28.0) - 4.0;
      vec3 pos = vec3(instPos.x + (y * 0.08), y, instPos.z) + position;
      vA = 0.25 + 0.55 * (1.0 - abs(position.y));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uOpacity;
    varying float vA;
    void main() { gl_FragColor = vec4(0.68, 0.88, 1.0, vA * uOpacity); }
  `,
});
const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, RCOUNT);
for (let i = 0; i < RCOUNT; i++) {
  dummy.position.set((rC() - 0.5) * 40, rC() * 26, (rC() - 0.5) * 44);
  dummy.scale.set(1, 1, 1);
  dummy.updateMatrix();
  rainMesh.setMatrixAt(i, dummy.matrix);
}
scene.add(rainMesh);

// --- 4. Artistic 3D Props: Lock Cage, Glowing Amber Umbrella, Sonic Rings, 3D ECG ---
// 4a. Lock Cage (Shot 02 & 08)
const cageGroup = new THREE.Group();
const cageWire = new THREE.Mesh(
  new THREE.IcosahedronGeometry(2.5, 1),
  new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.65 })
);
const cageCore = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.95, 2),
  new THREE.MeshBasicMaterial({ color: '#f43f5e' })
);
const cageBand1 = new THREE.Mesh(
  new THREE.TorusGeometry(3.4, 0.04, 8, 64),
  new THREE.MeshBasicMaterial({ color: '#fbbf24' })
);
const cageBand2 = cageBand1.clone();
cageBand2.rotation.x = Math.PI / 2;
cageGroup.add(cageWire, cageCore, cageBand1, cageBand2);
cageGroup.position.set(0, 1.8, 0);
scene.add(cageGroup);

// 4b. Sculptural Glowing Amber Umbrella (Shot 04 — NO ugly stick figures!)
const umbrellaGroup = new THREE.Group();
const canopyMat = new THREE.ShaderMaterial({
  transparent: true,
  side: THREE.DoubleSide,
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    varying vec3 vN, vV;
    void main() {
      vN = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vV = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragmentShader: `
    varying vec3 vN, vV;
    void main() {
      float fres = pow(1.0 - abs(dot(vN, vV)), 2.2);
      vec3 col = mix(vec3(0.82, 0.42, 0.06), vec3(1.0, 0.86, 0.42), fres);
      gl_FragColor = vec4(col * 0.88, 0.48 + fres * 0.42);
    }
  `,
});
const canopy = new THREE.Mesh(new THREE.SphereGeometry(2.8, 32, 16, 0, TAU, 0, Math.PI * 0.46), canopyMat);
canopy.position.y = 2.4;
const canopyRim = new THREE.Mesh(
  new THREE.TorusGeometry(2.78, 0.045, 8, 48),
  new THREE.MeshBasicMaterial({ color: '#fef08a' })
);
canopyRim.rotation.x = Math.PI / 2;
canopyRim.position.y = 2.72;
const shaft = new THREE.Mesh(
  new THREE.CylinderGeometry(0.045, 0.045, 4.6, 8),
  new THREE.MeshBasicMaterial({ color: '#fde68a' })
);
shaft.position.y = 2.5;
const lightCone = new THREE.Mesh(
  new THREE.ConeGeometry(4.2, 6.2, 32, 1, true),
  new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.07, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
);
lightCone.position.y = 0.2;
umbrellaGroup.add(canopy, canopyRim, shaft, lightCone);
umbrellaGroup.position.set(0, -0.4, 0);
scene.add(umbrellaGroup);

// 4c. Sonic 808 Bass Rings (Shot 05, 06, 08, 12, 13, 15A)
const ringsGroup = new THREE.Group();
const sonicRings = [];
for (let i = 0; i < 10; i++) {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(3.2 + (i % 3) * 0.9, 0.045, 8, 64),
    new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#38bdf8' : '#f43f5e', transparent: true, opacity: 0.72 })
  );
  m.position.z = -i * 5.2;
  ringsGroup.add(m);
  sonicRings.push(m);
}
scene.add(ringsGroup);

// 4d. 3D Perspective ECG Monitor (Shot 09)
const ecgGroup = new THREE.Group();
const ecgGrid = new THREE.GridHelper(32, 32, '#14532d', '#0b2e1b');
ecgGrid.position.y = -2.2;
ecgGroup.add(ecgGrid);

const ECG_PTS = 140;
const ecgPos = new Float32Array(ECG_PTS * 3);
const ecgGeo = new THREE.BufferGeometry();
ecgGeo.setAttribute('position', new THREE.BufferAttribute(ecgPos, 3));
const ecgMat = new THREE.LineBasicMaterial({ color: '#22c55e' });
const ecgLine = new THREE.Line(ecgGeo, ecgMat);
ecgGroup.add(ecgLine);

// Floating BPM readout texture
const bpmCanvas = document.createElement('canvas');
bpmCanvas.width = 512; bpmCanvas.height = 256;
const bpmCtx = bpmCanvas.getContext('2d');
const bpmTex = new THREE.CanvasTexture(bpmCanvas);
const bpmPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(4.2, 2.1),
  new THREE.MeshBasicMaterial({ map: bpmTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
);
bpmPlane.position.set(5.4, 3.0, -1.5);
ecgGroup.add(bpmPlane);
let lastBpmState = '';
function drawBpm(crashed) {
  const st = crashed ? '00' : '72';
  if (st === lastBpmState) return;
  lastBpmState = st;
  bpmCtx.clearRect(0, 0, 512, 256);
  bpmCtx.textAlign = 'right';
  bpmCtx.fillStyle = crashed ? '#ef4444' : '#22c55e';
  bpmCtx.font = '700 132px "JetBrains Mono", monospace';
  bpmCtx.fillText(st, 480, 145);
  bpmCtx.fillStyle = 'rgba(226,232,240,0.8)';
  bpmCtx.font = '600 32px "JetBrains Mono", monospace';
  bpmCtx.fillText(crashed ? 'BPM · FLATLINE' : 'BPM · ONLINE', 480, 200);
  bpmTex.needsUpdate = true;
}
scene.add(ecgGroup);

// --- 5. Diegetic 3D Kinetic Typography (Hi-DPI CanvasTexture + Chromatic/Bend Shader) ---
const txtCanvas = document.createElement('canvas');
txtCanvas.width = 2048; txtCanvas.height = 512;
const tctx = txtCanvas.getContext('2d');
const txtTex = new THREE.CanvasTexture(txtCanvas);
txtTex.minFilter = THREE.LinearFilter;

const txtMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  uniforms: {
    uMap: { value: txtTex },
    uAlpha: { value: 0 },
    uChroma: { value: 0 },
    uBend: { value: 0 },
    uRipple: { value: 0 },
    uTime: { value: 0 },
  },
  vertexShader: `
    uniform float uBend;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec3 p = position;
      if (uBend > 0.01) {
        float ang = p.x * 0.16 * uBend;
        float r = 6.2;
        p.x = sin(ang) * r;
        p.z += (cos(ang) - 1.0) * r * uBend;
      }
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D uMap;
    uniform float uAlpha, uChroma, uRipple, uTime;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv;
      if (uRipple > 0.01) {
        uv.x += sin(uv.y * 34.0 - uTime * 5.0) * 0.008 * uRipple;
      }
      vec4 base = texture2D(uMap, uv);
      float r = texture2D(uMap, uv + vec2(uChroma, 0.0)).r;
      float b = texture2D(uMap, uv - vec2(uChroma, 0.0)).b;
      vec3 col = mix(base.rgb, vec3(r, base.g, b), step(0.001, uChroma));
      float a = max(base.a, max(texture2D(uMap, uv + vec2(uChroma, 0.0)).a, texture2D(uMap, uv - vec2(uChroma, 0.0)).a) * 0.7);
      if (a < 0.02) discard;
      gl_FragColor = vec4(col * 0.96, a * uAlpha);
    }
  `,
});
const lyricPlane = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.5, 28, 1), txtMat);
scene.add(lyricPlane);

const mirrorMat = txtMat.clone();
mirrorMat.uniforms = {
  uMap: { value: txtTex },
  uAlpha: { value: 0 },
  uChroma: { value: 0.004 },
  uBend: { value: 0 },
  uRipple: { value: 1 },
  uTime: { value: 0 },
};
const mirrorPlane = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.5, 16, 1), mirrorMat);
mirrorPlane.scale.y = -0.7;
scene.add(mirrorPlane);

let lastLyricKey = '';
function paintLyricTexture(line, accentHex) {
  const key = `${line.t}:${line.text}`;
  if (key === lastLyricKey) return;
  lastLyricKey = key;
  tctx.clearRect(0, 0, 2048, 512);
  tctx.textAlign = 'center';
  tctx.textBaseline = 'middle';

  const isCode = line.mode === 'ecg';
  const mainY = line.sub ? 205 : 256;
  let sz = line.mode === 'hero' || line.mode === 'gravity' ? 128 : 96;
  const fam = isCode ? '"JetBrains Mono", monospace' : '"Be Vietnam Pro", sans-serif';
  tctx.font = `900 ${sz}px ${fam}`;
  while (tctx.measureText(line.text).width > 1860 && sz > 46) {
    sz -= 4;
    tctx.font = `900 ${sz}px ${fam}`;
  }

  // Subtle dark depth rim for legibility against bright particles
  tctx.lineWidth = 10;
  tctx.strokeStyle = 'rgba(4, 8, 20, 0.55)';
  tctx.strokeText(line.text, 1024, mainY);

  tctx.fillStyle = isCode ? accentHex : '#ffffff';
  tctx.fillText(line.text, 1024, mainY);

  if (line.sub) {
    tctx.font = '500 54px "Be Vietnam Pro", sans-serif';
    tctx.fillStyle = accentHex;
    tctx.strokeText(line.sub, 1024, 338);
    tctx.fillText(line.sub, 1024, 338);
  }
  txtTex.needsUpdate = true;
}

// --- Web Audio API Beat & Spectrum ---
let audioCtx = null, analyser = null, freqData = null, useSynthBeat = false;
let bass = 0, started = false, lastCodeKey = '';
let curMorphIdx = 0, targetMorphIdx = 0, morphProg = 1;
let lastShotId = '';

function initAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { useSynthBeat = true; return; }
  try {
    audioCtx = new AC();
    const src = audioCtx.createMediaElementSource(audio);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;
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
    for (let i = 0; i < 10; i++) b += freqData[i];
    const raw = b / (10 * 255);
    if (raw > 0.01) { bass = lerp(bass, raw, 0.35); return; }
  }
  const phase = (t * 2.25) % 1;
  bass = Math.pow(1 - phase, 4) * (audio.paused ? 0.16 : 0.65);
}

function setMorphTarget(idx) {
  if (idx === targetMorphIdx) return;
  // Snapshot current interpolated state into position & aColA
  const posA = pGeo.attributes.position.array;
  const posB = pGeo.attributes.aTarget.array;
  const colA = pGeo.attributes.aColA.array;
  const colB = pGeo.attributes.aColB.array;
  for (let i = 0; i < posA.length; i++) {
    posA[i] = lerp(posA[i], posB[i], morphProg);
    colA[i] = lerp(colA[i], colB[i], morphProg);
  }
  posB.set(shapesPos[idx]);
  colB.set(shapesCol[idx]);
  pGeo.attributes.position.needsUpdate = true;
  pGeo.attributes.aTarget.needsUpdate = true;
  pGeo.attributes.aColA.needsUpdate = true;
  pGeo.attributes.aColB.needsUpdate = true;
  curMorphIdx = targetMorphIdx;
  targetMorphIdx = idx;
  morphProg = 0;
}

function updateCodeCard(t) {
  const blk = D.codeBlocks.find((b) => t >= b.start && t <= b.end);
  if (!blk) {
    codeCard.classList.remove('visible', 'glitch', 'right');
    lastCodeKey = '';
    return;
  }
  codeCard.classList.add('visible');
  codeCard.classList.toggle('right', blk.side === 'right');
  const isGlitch = t >= blk.glitchAt;
  codeCard.classList.toggle('glitch', isGlitch);
  if (isGlitch) codeAlert.textContent = blk.alertText;
  const progress = clamp((t - blk.start) / 6.5);
  const nLines = Math.max(1, Math.ceil(progress * blk.lines.length));
  const key = `${blk.start}:${nLines}`;
  if (key === lastCodeKey) return;
  lastCodeKey = key;
  codeBody.innerHTML = blk.lines
    .slice(0, nLines)
    .map((ln, idx) => `<span class="tok-ln">${idx + 1}</span>${ln}${idx === nLines - 1 ? '<span class="tok-cur"></span>' : ''}`)
    .join('\n');
}

// --- 2D Overlay: Thin Bottom Spectrum + Eyelid Blink ---
function resizeOverlay() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  overlay.width = Math.floor(window.innerWidth * dpr);
  overlay.height = Math.floor(window.innerHeight * dpr);
  octx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawOverlay(t) {
  const W = window.innerWidth, H = window.innerHeight;
  octx.clearRect(0, 0, W, H);
  if (!started) return;

  // 72-bar thin spectrum above HUD
  const gap = Math.min(13, (W - 60) / BARS);
  const barW = Math.min(7, gap * 0.58);
  const x0 = (W - BARS * gap) / 2;
  const baseY = H - 62;
  for (let i = 0; i < BARS; i++) {
    let v;
    if (!useSynthBeat && freqData && !audio.paused) {
      v = freqData[Math.floor((i / BARS) * (freqData.length * 0.62))] / 255;
    } else {
      v = 0.14 + 0.34 * Math.abs(Math.sin(t * 4.5 + i * 0.28)) * (0.5 + bass);
    }
    const h = Math.max(2, v * 44);
    octx.fillStyle = i % 3 === 0 ? `rgba(253,224,71,${0.32 + v * 0.65})` : `rgba(186,230,253,${0.25 + v * 0.55})`;
    octx.fillRect(x0 + i * gap, baseY - h, barW, h);
  }

  // Eyelid blink bookends (0–1.3s open, 199.3–202s close)
  let close = 0;
  if (t < 1.3) close = 1 - easeOut(t / 1.3);
  else if (t > 199.3) close = easeOut((t - 199.3) / 2.6);
  if (close <= 0.005) return;
  const gapY = (1 - close) * H * 0.56;
  octx.fillStyle = '#02040a';
  octx.beginPath();
  octx.moveTo(0, 0); octx.lineTo(W, 0); octx.lineTo(W, H * 0.5 - gapY * 0.55);
  octx.quadraticCurveTo(W * 0.5, H * 0.5 - gapY * 1.35, 0, H * 0.5 - gapY * 0.55);
  octx.closePath(); octx.fill();
  octx.beginPath();
  octx.moveTo(0, H); octx.lineTo(W, H); octx.lineTo(W, H * 0.5 + gapY * 0.55);
  octx.quadraticCurveTo(W * 0.5, H * 0.5 + gapY * 1.35, 0, H * 0.5 + gapY * 0.55);
  octx.closePath(); octx.fill();
}

// --- Main Render Loop ---
const tmpBg = new THREE.Color();
const tmpFog = new THREE.Color();
const camTarget = new THREE.Vector3();
let prevNow = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = clamp((now - (prevNow || now)) / 1000, 0.001, 0.05);
  prevNow = now;

  const t = started ? (audio.currentTime || 0) : ((now * 0.0005) % 12);
  sampleAudio(t);

  const shot = D.shots.find((s) => t >= s.s && t < s.e) || D.shots[D.shots.length - 1];
  const sDur = Math.max(0.5, shot.e - shot.s);
  const sp = clamp((t - shot.s) / sDur);

  // Hard cut detection
  if (shot.id !== lastShotId) {
    lastShotId = shot.id;
    camera.fov = shot.fov;
    camera.updateProjectionMatrix();
    setMorphTarget(shot.morph);
  }

  // Smooth morph on GPU
  morphProg = Math.min(1, morphProg + dt * 1.35);
  pMat.uniforms.uMorph.value = easeOut(morphProg);
  pMat.uniforms.uTime.value = t;
  pMat.uniforms.uBass.value = bass;
  // Desaturate city bokeh to lone ice-blue during "một màu cô đơn" (11.4–15.1s)
  pMat.uniforms.uDesat.value = (t >= 11.4 && t < 15.1) ? easeOut((t - 11.4) / 0.8) : 0;
  // Dissolve rainbow into rising golden fireflies at "giấc mơ của em giờ đã khác rồi" (161.6–166s)
  pMat.uniforms.uDissolve.value = (t >= 161.6 && t < 166.0) ? easeOut((t - 161.6) / 3.8) : 0;

  // Background, fog, bloom mood (calibrated HDR threshold avoids white washout)
  tmpBg.set(shot.bg); tmpFog.set(shot.fog);
  scene.background.lerp(tmpBg, 0.08);
  scene.fog.color.lerp(tmpFog, 0.08);
  bloomPass.strength = lerp(bloomPass.strength, shot.bloom * 0.34 + bass * 0.14, 0.12);
  particleCloud.visible = !shot.ecg;

  // Authored 3D camera path + 808 bass shake
  const sh = shot.shake * bass;
  camera.position.set(
    lerp(shot.camA[0], shot.camB[0], sp) + (Math.sin(t * 47) * sh),
    lerp(shot.camA[1], shot.camB[1], sp) + (Math.cos(t * 53) * sh * 0.7),
    lerp(shot.camA[2], shot.camB[2], sp)
  );
  camTarget.set(shot.look[0], shot.look[1], shot.look[2]);
  camera.lookAt(camTarget);

  // Toggle & animate 3D scene props per shot
  cityGroup.visible = !!shot.city;
  floor.visible = !!(shot.city || shot.cage || shot.umbrella);
  const warmSunset = shot.id === 'street' ? clamp(1 - sp * 1.15) : (shot.sun || 0);
  bMat.uniforms.uTime.value = t;
  bMat.uniforms.uWarm.value = warmSunset;
  floorMat.uniforms.uTime.value = t;
  floorMat.uniforms.uWarm.value = warmSunset;
  floorMat.uniforms.uBass.value = bass;

  sunGroup.visible = !!shot.sun;
  if (sunGroup.visible) {
    sunGroup.position.y = shot.id === 'street' ? lerp(9.5, -5.5, sp) : lerp(-2.5, 8.5, sp);
    sunMesh.material.color.set(shot.id === 'street' ? '#fb923c' : '#fde047');
  }

  rainMesh.visible = !!shot.rain;
  rainMat.uniforms.uTime.value = t;
  rainMat.uniforms.uOpacity.value = (shot.rain || 0) * 0.45;

  cageGroup.visible = !!shot.cage;
  if (cageGroup.visible) {
    cageWire.rotation.set(t * 0.35, t * 0.55, 0);
    cageBand1.rotation.z = t * 0.7;
    cageBand2.rotation.y = -t * 0.6;
    const cs = 1 + bass * 0.32;
    cageCore.scale.set(cs, cs, cs);
  }

  umbrellaGroup.visible = !!shot.umbrella;
  if (umbrellaGroup.visible) {
    umbrellaGroup.rotation.y = t * 0.45;
    umbrellaGroup.position.y = -0.4 + Math.sin(t * 1.6) * 0.25;
  }

  ringsGroup.visible = !!shot.rings;
  if (ringsGroup.visible) {
    sonicRings.forEach((m, i) => {
      m.position.z = ((t * 14 + i * 5.2) % 52) - 40;
      const sc = 1 + bass * 0.22;
      m.scale.set(sc, sc, 1);
    });
  }

  ecgGroup.visible = !!shot.ecg;
  if (ecgGroup.visible) {
    const crashed = t >= 87.0;
    ecgMat.color.set(crashed ? '#ef4444' : '#22c55e');
    bpmPlane.position.x = 3.0 * clamp(camera.aspect / 1.35, 0.68, 1.35);
    drawBpm(crashed);
    for (let i = 0; i < ECG_PTS; i++) {
      const u = i / (ECG_PTS - 1);
      const x = (u - 0.5) * 20;
      const k = ((u * 3.5 - t * 1.35) % 1 + 1) % 1;
      let y = 0;
      if (!crashed) {
        if (k > 0.42 && k < 0.46) y = -0.6;
        else if (k >= 0.46 && k < 0.5) y = 2.6;
        else if (k >= 0.5 && k < 0.54) y = -3.2;
        else if (k >= 0.54 && k < 0.58) y = 0.8;
      } else {
        y = Math.sin(i * 0.6 + t * 24) * 0.04;
      }
      ecgPos[i * 3] = x;
      ecgPos[i * 3 + 1] = y * (0.85 + bass * 0.25);
      ecgPos[i * 3 + 2] = 0;
    }
    ecgGeo.attributes.position.needsUpdate = true;
  }

  // Rotate particle cloud gracefully on Heart / Eye / Shatter shots
  if (shot.morph === 2 || shot.morph === 5) {
    particleCloud.rotation.y = Math.sin(t * 0.6) * 0.45;
    particleCloud.position.y = 0.55;
  } else if (shot.morph === 3) {
    particleCloud.rotation.y = t * 0.14;
    particleCloud.position.y = 0;
  } else {
    particleCloud.rotation.y = 0;
    particleCloud.position.y = 0;
  }

  // --- Diegetic 3D Kinetic Typography positioning ---
  const line = started ? D.lyrics.find((l) => t >= l.t && t < l.e) : null;
  if (line) {
    const accent = line.mode === 'ecg' ? (t >= 87 ? '#f87171' : '#4ade80')
      : line.mode === 'sky' ? '#fde68a'
      : line.mode === 'gravity' ? '#f472b6'
      : '#7dd3fc';
    paintLyricTexture(line, accent);

    const enter = easeOut((t - line.t) / 0.35);
    const exit = clamp((line.e - t) / 0.25);
    const alpha = Math.min(enter, exit);
    txtMat.uniforms.uAlpha.value = alpha;
    txtMat.uniforms.uTime.value = t;
    txtMat.uniforms.uChroma.value = (line.mode === 'hero' || line.mode === 'ecg') && shot.id !== 'sunrise' ? bass * 0.01 : 0;
    txtMat.uniforms.uBend.value = (line.mode === 'orbit' || line.mode === 'ribbon') ? 0.85 : 0;

    lyricPlane.visible = true;
    lyricPlane.rotation.set(0, 0, 0);
    const aspectScale = clamp(camera.aspect / 1.55, 0.56, 1.0);
    const s = (0.82 + enter * 0.18) * aspectScale * (line.mode === 'hero' ? (1 + bass * 0.04) : 1);
    lyricPlane.scale.set(s, s, 1);

    if (line.mode === 'stagger') {
      lyricPlane.position.set(1.8 * aspectScale, 1.4, 4.5);
      lyricPlane.rotation.y = -0.18;
    } else if (line.mode === 'portal-l') {
      lyricPlane.position.set(-1.8 * aspectScale, 2.2, camera.position.z - 12);
      lyricPlane.rotation.y = 0.22;
    } else if (line.mode === 'portal-r') {
      lyricPlane.position.set(1.8 * aspectScale, 2.2, camera.position.z - 12);
      lyricPlane.rotation.y = -0.22;
    } else if (line.mode === 'umbrella') {
      lyricPlane.position.set(0, -0.55, 3.2);
      lyricPlane.lookAt(camera.position);
    } else if (line.mode === 'orbit' || line.mode === 'ribbon') {
      lyricPlane.position.set(0, line.mode === 'ribbon' ? -2.05 : -1.55, 2.8);
      lyricPlane.rotation.y = Math.sin(t * 0.9) * 0.25;
    } else if (line.mode === 'mirror') {
      lyricPlane.position.set(0, 1.4, 2.0);
    } else if (line.mode === 'ecg') {
      lyricPlane.position.set(0, -1.6, 1.6);
      lyricPlane.lookAt(camera.position);
    } else if (line.mode === 'gravity') {
      lyricPlane.position.set(0, 0.4 - (1 - enter) * 0.5, 3.2);
    } else if (line.mode === 'sky') {
      lyricPlane.position.set(0, 3.6, -2.5);
    } else {
      // hero monolith facing camera cleanly
      lyricPlane.position.set(0, shot.id === 'sunrise' ? 4.4 : 1.2, 3.2);
      lyricPlane.lookAt(camera.position);
    }

    // Water-ripple reflection underneath on mirror / hero / intro shots
    const showMirror = line.mode === 'mirror' || line.mode === 'hero';
    mirrorPlane.visible = showMirror && shot.id !== 'sunrise';
    if (mirrorPlane.visible) {
      mirrorPlane.position.set(lyricPlane.position.x, -2.35, lyricPlane.position.z);
      mirrorPlane.rotation.copy(lyricPlane.rotation);
      mirrorMat.uniforms.uAlpha.value = alpha * 0.28;
      mirrorMat.uniforms.uTime.value = t;
    }
  } else {
    lyricPlane.visible = false;
    mirrorPlane.visible = false;
  }

  composer.render();

  if (started) {
    updateCodeCard(t);
    const dur = audio.duration || D.duration;
    seekFill.style.width = `${clamp(t / dur) * 100}%`;
    seekBar.setAttribute('aria-valuenow', Math.floor(t));
    timeNow.textContent = fmtTime(t);
    timeTotal.textContent = fmtTime(dur);
  }
  drawOverlay(t);
}

// --- Controls ---
function syncPlayUI() {
  const p = audio.paused;
  document.body.classList.toggle('paused', p);
  // SVGElement lacks HTMLElement.hidden; toggle the DOM attribute directly
  iconPlay.toggleAttribute('hidden', !p);
  iconPause.toggleAttribute('hidden', p);
}

async function startMV(fromStart = false) {
  initAudio();
  if (fromStart) { audio.currentTime = 0; lastShotId = ''; }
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
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.setSize(window.innerWidth / 2, window.innerHeight / 2);
  resizeOverlay();
});

resizeOverlay();
syncPlayUI();
requestAnimationFrame(animate);
