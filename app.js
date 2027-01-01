(() => {
  'use strict';

  const D = window.MV_DATA;
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d', { alpha: false });
  const buf = document.createElement('canvas');
  const bctx = buf.getContext('2d', { alpha: false });
  const audio = document.getElementById('audio');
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
  const TR = 0.85; // Seamless dual-scene transition duration (seconds)
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const easeInOut = (x) => { const c = clamp(x); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2; };
  const easeOutBack = (x) => { const c = clamp(x) - 1; return 1 + 2.5 * c * c * c + 1.5 * c * c; };
  const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const lerpRGB = (a, b, k) => `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;

  let W = 0, H = 0, dpr = 1;
  let bokehs = [], rain = [], leaves = [], letterShards = [], vortexPts = [], clouds = [], skyline = [];
  let audioCtx = null, analyser = null, freqData = null, useSynth = false;
  let kickEnv = 0, snareEnv = 0, prevSub = 0, started = false, freezeT = null, prevNow = 0;

  const params = new URLSearchParams(window.location.search);
  if (params.has('t')) {
    freezeT = parseFloat(params.get('t')) || 0;
    started = true;
    startScreen.classList.add('hidden');
  }

  // --- Dual-Band Beat Engine (808 Kick Transient + Snare Flash) ---
  function initAudio() {
    if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { useSynth = true; return; }
    try {
      audioCtx = new AC();
      const src = audioCtx.createMediaElementSource(audio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      src.connect(analyser);
      analyser.connect(audioCtx.destination);
      freqData = new Uint8Array(analyser.frequencyBinCount);
    } catch { useSynth = true; }
  }

  function sampleBeat(t, dt) {
    const decayK = Math.exp(-7.5 * dt);
    const decayS = Math.exp(-11 * dt);
    if (!useSynth && analyser && freqData && !audio.paused && freezeT === null) {
      analyser.getByteFrequencyData(freqData);
      let sub = 0, mid = 0;
      for (let i = 1; i <= 5; i++) sub += freqData[i];
      for (let i = 18; i <= 42; i++) mid += freqData[i];
      sub /= 5 * 255;
      mid /= 25 * 255;
      if (sub + mid > 0.015) {
        const delta = sub - prevSub;
        prevSub = lerp(prevSub, sub, 0.35);
        kickEnv = Math.max(kickEnv * decayK, delta > 0.045 ? clamp(sub * 1.25) : sub * 0.45);
        snareEnv = Math.max(snareEnv * decayS, mid > 0.48 ? mid : 0);
        return;
      }
    }
    // Drill-like syncopated fallback (kick on 0 & 0.62, snare on 0.5)
    const bar = (t * 0.72) % 1;
    const k1 = Math.pow(clamp(1 - bar * 5.5), 3);
    const k2 = Math.pow(clamp(1 - Math.abs(bar - 0.62) * 7), 3);
    const sn = Math.pow(clamp(1 - Math.abs(bar - 0.5) * 9), 3);
    kickEnv = Math.max(kickEnv * decayK, Math.max(k1, k2) * 0.72);
    snareEnv = Math.max(snareEnv * decayS, sn * 0.6);
  }

  // --- Procedural World Pools ---
  function buildPools() {
    const r = rng(202708);
    const palette = ['#38bdf8', '#f472b6', '#fbbf24', '#34d399', '#fb7185', '#a78bfa'];

    bokehs = Array.from({ length: 130 }, () => ({
      x: (r() - 0.5) * 2.2, y: (r() - 0.5) * 1.5, z: 0.1 + r() * 1.9,
      r: 8 + r() * 36, spd: 0.16 + r() * 0.34, col: palette[Math.floor(r() * palette.length)], ph: r() * TAU,
    }));

    rain = Array.from({ length: 160 }, () => ({
      x: r() * W, y: r() * H, len: 14 + r() * 26, spd: 480 + r() * 440, depth: 0.4 + r() * 0.6,
    }));

    leaves = Array.from({ length: 42 }, () => ({
      x: r() * W, y: r() * H, vx: -55 - r() * 75, vy: 22 + r() * 44,
      rot: r() * TAU, vrot: (r() - 0.5) * 3.5, s: 4 + r() * 6,
      col: r() < 0.5 ? '#f59e0b' : '#ea580c', ph: r() * TAU,
    }));

    letterShards = Array.from({ length: 44 }, (_, i) => ({
      ang: (i / 44) * TAU, rad: 40 + r() * Math.min(W, H) * 0.28,
      sx: (r() - 0.5) * W * 1.3, sy: (r() - 0.5) * H * 1.1,
      w: 22 + r() * 30, h: 14 + r() * 22, rot: (r() - 0.5) * 1.4, ph: r() * TAU,
    }));

    vortexPts = Array.from({ length: 160 }, () => ({
      ang: r() * TAU, rad: 0.15 + r() * 0.95, spd: 0.45 + r() * 0.9,
      s: 1.4 + r() * 2.6, col: r() < 0.55 ? '#fde68a' : '#7dd3fc',
    }));

    clouds = Array.from({ length: 16 }, () => ({
      x: r() * W * 1.4, y: H * (0.08 + r() * 0.44), w: 160 + r() * 240, h: 36 + r() * 48,
      spd: 14 + r() * 24, a: 0.12 + r() * 0.18,
    }));

    skyline = Array.from({ length: 34 }, (_, i) => ({
      x: (i / 34) * W * 1.6, w: 32 + r() * 58, h: H * (0.12 + r() * 0.22),
      wins: Math.floor(4 + r() * 14), seed: r() * 100,
    }));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = buf.width = Math.floor(W * dpr);
    canvas.height = buf.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildPools();
  }

  // --- Shared Particle Stepper (Runs ONCE per frame — prevents 2x speed spike during transitions!) ---
  function stepParticles(t, dt, rainSpeed = 1) {
    for (const r of rain) {
      r.x -= r.spd * 0.15 * dt * rainSpeed;
      r.y += r.spd * dt * rainSpeed;
      if (r.y > H + 30) { r.y = -20; r.x = Math.random() * (W + 160); }
      if (r.x < -30) r.x = W + 30;
    }
    const horizon = H * 0.68;
    for (const lf of leaves) {
      lf.x += lf.vx * dt;
      lf.y += (lf.vy + Math.sin(t * 2.5 + lf.ph) * 20) * dt;
      lf.rot += lf.vrot * dt;
      if (lf.x < -20 || lf.y > H + 20) { lf.x = W + 20; lf.y = Math.random() * horizon; }
    }
  }

  function drawRainLayer(g, alpha = 0.32) {
    g.strokeStyle = `rgba(196,228,255,${alpha})`;
    g.lineWidth = 1.1;
    g.beginPath();
    for (const r of rain) {
      g.moveTo(r.x, r.y);
      g.lineTo(r.x - r.len * 0.15 * r.depth, r.y + r.len * r.depth);
    }
    g.stroke();
  }

  // --- 9 Original Fluid Animated Worlds of "Thành Đô" ---

  // 1. Multicolor Bokeh City -> Radial Desaturation ("Một màu cô đơn")
  function renderBokehCity(g, sc, t, dt) {
    const desat = sc.desatAt && t >= sc.desatAt ? easeOut((t - sc.desatAt) / 1.8) : 0;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, desat > 0.5 ? '#060a14' : '#0b0a1f');
    bg.addColorStop(0.66, desat > 0.5 ? '#101b30' : '#1b1738');
    bg.addColorStop(1, '#05070f');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    const cx = W * 0.5, cy = H * 0.56;
    // Perspective rushing multicolor bokeh & light streaks
    for (const b of bokehs) {
      const z = ((b.z - t * b.spd) % 2 + 2) % 2 + 0.15;
      const sx = cx + (b.x * W * 0.5) / z;
      const sy = cy + (b.y * H * 0.45) / z;
      const sr = (b.r / z) * (0.7 + kickEnv * 0.25);
      if (sx < -sr || sx > W + sr || sy < -sr || sy > H + sr) continue;

      const distNorm = Math.hypot(sx - cx, sy - cy) / (W * 0.65);
      const isMono = desat > 0 && distNorm < desat * 1.35;
      const col = isMono ? '#94a3b8' : b.col;
      const a = clamp((1 - z / 2.15) * (isMono ? 0.22 : 0.48));
      const rg = g.createRadialGradient(sx, sy, 0, sx, sy, sr);
      rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = a;
      g.fillStyle = rg;
      g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;

    // Slow-drifting distant Thành Đô horizon silhouette + wet floor reflection
    const horizon = H * 0.72;
    const driftX = (t * 16) % (W * 0.6);
    g.fillStyle = '#070b16';
    for (const b of skyline) {
      const bx = ((b.x - driftX) % (W * 1.6) + W * 1.6) % (W * 1.6) - 80;
      g.fillRect(bx, horizon - b.h * 0.65, b.w, b.h * 0.65 + 2);
    }
    // Radial desaturation wave ring
    if (desat > 0.01 && desat < 0.99) {
      g.strokeStyle = `rgba(186,230,253,${(1 - desat) * 0.75})`;
      g.lineWidth = 3;
      g.beginPath(); g.arc(cx, cy, desat * Math.hypot(W, H) * 0.65, 0, TAU); g.stroke();
    }
    drawRainLayer(g, 0.28);
  }

  // 2. Astronomical Clockwork Lock (Astrolabe) + Swirling Memory Vortex ("Khóa trái con tim")
  function renderAstrolabe(g, sc, t) {
    const cx = W * 0.5, cy = H * 0.48;
    const bg = g.createRadialGradient(cx, cy, 15, cx, cy, W * 0.72);
    bg.addColorStop(0, '#1e1530'); bg.addColorStop(0.55, '#0c0d1f'); bg.addColorStop(1, '#04050c');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    const baseR = Math.min(W, H) * 0.34;
    const recoil = 1 + kickEnv * 0.1;

    // Swirling memory dust vortex intensifies at vortexAt ("Sâu trong vô thức / Ký ức vấn vương")
    const vBoost = sc.vortexAt && t >= sc.vortexAt ? easeOut((t - sc.vortexAt) / 1.4) : 0.25;
    for (const p of vortexPts) {
      const ang = p.ang + t * p.spd * (0.6 + vBoost * 1.4);
      const rad = baseR * (0.35 + p.rad * (0.85 + vBoost * 0.65));
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad * 0.72;
      g.globalAlpha = (0.22 + vBoost * 0.58) * (0.5 + 0.5 * Math.sin(t * 3 + p.ang));
      g.fillStyle = p.col;
      g.beginPath(); g.arc(px, py, p.s * (0.8 + kickEnv * 0.5), 0, TAU); g.fill();
    }
    g.globalAlpha = 1;

    // 4 counter-rotating astronomical lock rings with fine clockwork degree ticks
    const rings = [
      { r: baseR * 1.05, spd: 0.22, col: 'rgba(251,191,36,0.52)', ticks: 48, dash: [14, 10] },
      { r: baseR * 0.84, spd: -0.34, col: 'rgba(125,211,252,0.45)', ticks: 36, dash: [24, 14] },
      { r: baseR * 0.64, spd: 0.48, col: 'rgba(251,113,133,0.55)', ticks: 24, dash: [8, 8] },
      { r: baseR * 0.44, spd: -0.62, col: 'rgba(253,224,71,0.72)', ticks: 16, dash: [] },
    ];
    g.save();
    g.translate(cx, cy);
    g.scale(recoil, recoil);
    for (const rg of rings) {
      g.save();
      g.rotate(t * rg.spd + kickEnv * 0.08 * Math.sign(rg.spd));
      g.strokeStyle = rg.col;
      g.lineWidth = 1.6;
      g.setLineDash(rg.dash);
      g.beginPath(); g.arc(0, 0, rg.r, 0, TAU); g.stroke();
      g.setLineDash([]);
      // Fine degree ticks
      for (let i = 0; i < rg.ticks; i++) {
        const a = (i / rg.ticks) * TAU;
        const len = i % 4 === 0 ? 10 : 4;
        g.beginPath();
        g.moveTo(Math.cos(a) * (rg.r - len), Math.sin(a) * (rg.r - len));
        g.lineTo(Math.cos(a) * rg.r, Math.sin(a) * rg.r);
        g.stroke();
      }
      g.restore();
    }

    // Pulsing amber-rose locked core + shockwave ring on 808 kick
    const cg = g.createRadialGradient(0, 0, 2, 0, 0, baseR * 0.42);
    cg.addColorStop(0, '#fffbeb'); cg.addColorStop(0.32, '#f59e0b'); cg.addColorStop(0.68, 'rgba(244,63,94,0.4)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = cg;
    g.beginPath(); g.arc(0, 0, baseR * (0.36 + kickEnv * 0.14), 0, TAU); g.fill();

    if (kickEnv > 0.25) {
      g.strokeStyle = `rgba(253,224,71,${kickEnv * 0.65})`;
      g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, baseR * (0.45 + (1 - kickEnv) * 0.9), 0, TAU); g.stroke();
    }
    g.restore();
  }

  // 3. 4-Layer Parallax Thành Đô Avenue: True World-Space Thinning Autumn Trees + Smooth RGB Dusk -> Night
  function renderAvenue(g, sc, t) {
    const p = clamp((t - sc.s) / (sc.e - sc.s));
    const night = easeInOut((p - 0.3) / 0.5);
    const horizon = H * 0.68;

    // Silky RGB color interpolation (ZERO 1-frame snap flash!)
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, lerpRGB([44, 24, 54], [7, 13, 30], night));
    sky.addColorStop(0.55, lerpRGB([143, 63, 74], [20, 34, 61], night));
    sky.addColorStop(1, lerpRGB([232, 139, 82], [24, 43, 74], night));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);

    const sunY = lerp(horizon - H * 0.18, horizon + 60, easeOut(p * 1.35));
    if (sunY < horizon + 55) {
      const sg = g.createRadialGradient(W * 0.5, sunY, 10, W * 0.5, sunY, 160);
      sg.addColorStop(0, `rgba(255,236,195,${1 - night})`);
      sg.addColorStop(0.45, `rgba(249,115,22,${(1 - night) * 0.55})`);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sg;
      g.beginPath(); g.arc(W * 0.5, sunY, 160, 0, TAU); g.fill();
    }

    const d1 = (t * 24) % (W * 1.6);
    g.fillStyle = lerpRGB([36, 24, 51], [12, 21, 40], night);
    for (const b of skyline) {
      const bx = ((b.x - d1) % (W * 1.6) + W * 1.6) % (W * 1.6) - 80;
      g.fillRect(bx, horizon - b.h * 0.85, b.w, b.h * 0.85 + 2);
    }

    const road = g.createLinearGradient(0, horizon, 0, H);
    road.addColorStop(0, lerpRGB([44, 28, 48], [14, 27, 51], night));
    road.addColorStop(1, '#050811');
    g.fillStyle = road; g.fillRect(0, horizon, W, H - horizon);

    // True world-space widening boulevard trees (ZERO modulo phase jitter!)
    const camDist = (t - sc.s) * 95;
    const treeCol = lerpRGB([28, 18, 38], [8, 14, 28], night);
    const lampOn = clamp(night * 1.45);
    for (let i = 0; i < 18; i++) {
      const wx = i * 155 + i * i * 14;
      const x = wx - camDist;
      if (x < -140 || x > W + 180) continue;

      g.strokeStyle = treeCol;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x, horizon + 8); g.lineTo(x - 6, horizon - 110);
      g.moveTo(x - 4, horizon - 62); g.lineTo(x - 36, horizon - 96);
      g.moveTo(x - 5, horizon - 78); g.lineTo(x + 28, horizon - 112);
      g.stroke();

      const lx = x + 95;
      g.strokeStyle = '#1e293b'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(lx, horizon + 10); g.lineTo(lx, horizon - 118); g.lineTo(lx + 16, horizon - 118); g.stroke();
      if (lampOn > 0.05) {
        const lg = g.createRadialGradient(lx + 16, horizon - 114, 2, lx + 16, horizon - 40, 125);
        lg.addColorStop(0, `rgba(254,240,138,${0.85 * lampOn})`);
        lg.addColorStop(0.35, `rgba(251,146,60,${0.25 * lampOn})`);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = lg;
        g.beginPath(); g.arc(lx + 16, horizon - 90, 125, 0, TAU); g.fill();
        g.fillStyle = `rgba(253,210,120,${0.18 * lampOn})`;
        g.fillRect(lx + 8, horizon + 4, 16, H - horizon - 20);
      }
    }

    for (const lf of leaves) {
      g.save();
      g.translate(lf.x, lf.y); g.rotate(lf.rot);
      g.fillStyle = lf.col; g.globalAlpha = 0.72 * (1 - night * 0.45);
      g.beginPath(); g.ellipse(0, 0, lf.s, lf.s * 0.45, 0, 0, TAU); g.fill();
      g.restore();
    }
    g.globalAlpha = 1;

    if (night > 0.25) drawRainLayer(g, (night - 0.25) * 0.55);
  }

  // 4. Floating Glowing Memory Letters -> Tear Apart ("Chuyện hợp rồi lại tan")
  function renderLetters(g, sc, t, dt) {
    const bg = g.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, W * 0.7);
    bg.addColorStop(0, '#18213d'); bg.addColorStop(1, '#060914');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    const scatter = sc.scatterAt && t >= sc.scatterAt ? easeOut((t - sc.scatterAt) / 2.2) : 0;
    const cx = W * 0.5, cy = H * 0.5;

    for (const sh of letterShards) {
      const orbitA = sh.ang + t * 0.35;
      const ox = cx + Math.cos(orbitA) * sh.rad;
      const oy = cy + Math.sin(orbitA) * sh.rad * 0.58;
      const x = lerp(ox, cx + sh.sx * (1 + scatter * 0.4), scatter);
      const y = lerp(oy, cy + sh.sy - scatter * 90, scatter);
      const rot = sh.rot + t * (0.4 + scatter * 2.2);

      g.save();
      g.translate(x, y); g.rotate(rot);
      g.globalAlpha = (1 - scatter * 0.45) * (0.45 + 0.45 * Math.sin(t * 2 + sh.ph));
      // Glowing translucent letter page
      g.fillStyle = 'rgba(254,243,199,0.22)';
      g.strokeStyle = 'rgba(253,224,71,0.68)';
      g.lineWidth = 1.2;
      g.fillRect(-sh.w / 2, -sh.h / 2, sh.w, sh.h);
      g.strokeRect(-sh.w / 2, -sh.h / 2, sh.w, sh.h);
      // Tiny ink lines on page
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.fillRect(-sh.w * 0.32, -sh.h * 0.18, sh.w * 0.64, 1.5);
      g.fillRect(-sh.w * 0.32, sh.h * 0.12, sh.w * 0.44, 1.5);
      g.restore();
    }
    g.globalAlpha = 1;
    drawRainLayer(g, 0.25);
  }

  // 5. 3D Vanishing-Point Architectural Light Corridor (Hook 1A Drill Drop)
  function renderCorridor(g, sc, t) {
    const cx = W * 0.5, cy = H * 0.5;
    const bg = g.createRadialGradient(cx, cy, 10, cx, cy, W * 0.72);
    bg.addColorStop(0, '#181838'); bg.addColorStop(1, '#04050c');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // Perspective racing rectangular frames
    const frames = 14;
    for (let i = 0; i < frames; i++) {
      const z = ((i / frames - t * (0.52 + kickEnv * 0.18)) % 1 + 1) % 1;
      const scale = Math.pow(z, 2.3) * 1.65;
      const fw = W * scale, fh = H * scale;
      const a = clamp(z * 1.2) * (1 - clamp((z - 0.85) * 6));
      g.strokeStyle = i % 2 === 0
        ? `rgba(56,189,248,${a * (0.45 + kickEnv * 0.45)})`
        : `rgba(251,191,36,${a * (0.42 + snareEnv * 0.45)})`;
      g.lineWidth = 1.2 + z * 2.4;
      g.strokeRect(cx - fw / 2, cy - fh / 2, fw, fh);
    }

    // Converging perspective floor rails
    g.strokeStyle = `rgba(244,114,182,${0.2 + kickEnv * 0.35})`;
    g.lineWidth = 1.5;
    for (let k = -3; k <= 3; k++) {
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + k * W * 0.32, H);
      g.stroke();
    }
  }

  // 6. Midnight Thành Đô Waterfront Drill Drop (Replaces Medical ECG!)
  function renderWaterfront(g, sc, t, dt) {
    const horizon = H * 0.56;
    const dropped = t >= sc.dropAt;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#050814'); bg.addColorStop(0.56, dropped ? '#1d1433' : '#0f1b36'); bg.addColorStop(1, '#04060d');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    drawRainLayer(g, 0.36);

    // Real-time flowing audio waveform ribbon across the dark Thành Đô river (always alive with harmonic floor)
    g.save();
    g.strokeStyle = dropped ? '#fb7185' : '#38bdf8';
    g.lineWidth = 3;
    g.beginPath();
    const pts = 96;
    for (let i = 0; i <= pts; i++) {
      const u = i / pts;
      const x = u * W;
      const env = Math.sin(u * Math.PI);
      const rawBin = freqData ? freqData[Math.floor(u * 48)] / 255 : 0;
      const bin = Math.max(rawBin, 0.26 + 0.3 * Math.abs(Math.sin(t * 5.2 + u * 16)));
      const amp = (20 + bin * 125 * (0.65 + kickEnv)) * env;
      const y = horizon + Math.sin(u * 22 - t * 6) * amp * 0.45 - amp * 0.35;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();

    // Mirrored soft river waveform reflection
    g.globalAlpha = 0.35;
    g.strokeStyle = '#fde68a';
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i <= pts; i++) {
      const u = i / pts;
      const x = u * W;
      const env = Math.sin(u * Math.PI);
      const rawBin = freqData ? freqData[Math.floor(u * 48)] / 255 : 0;
      const bin = Math.max(rawBin, 0.26 + 0.3 * Math.abs(Math.sin(t * 5.2 + u * 16)));
      const amp = (15 + bin * 90 * (0.65 + kickEnv)) * env;
      const y = horizon + amp * 0.42;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    g.restore();

    // Drop impact shockwave at 87.0s
    if (dropped && t < sc.dropAt + 1.4) {
      const dp = (t - sc.dropAt) / 1.4;
      g.strokeStyle = `rgba(253,224,71,${(1 - dp) * 0.85})`;
      g.lineWidth = 4 * (1 - dp);
      g.beginPath(); g.arc(W * 0.5, horizon, dp * W * 0.55, 0, TAU); g.stroke();
    }
  }

  // 7. Rainy Window Bokeh -> Gravity Slam ("Nặng hơn cả yêu là THƯƠNG")
  function renderGravity(g, sc, t, dt) {
    const slammed = t >= sc.slamAt;
    const slamP = slammed ? clamp((t - sc.slamAt) / 1.6) : 0;
    const bg = g.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, W * 0.72);
    bg.addColorStop(0, slammed ? '#2b132b' : '#121b33');
    bg.addColorStop(1, '#05070f');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // Warm blurred bokeh drifting slowly behind rainy window
    for (let i = 0; i < 48; i++) {
      const b = bokehs[i];
      const bx = ((b.x * W + W + t * 22 * (i % 2 ? 1 : -1)) % (W + 120)) - 60;
      const by = H * 0.5 + b.y * H * 0.45;
      const rg = g.createRadialGradient(bx, by, 0, bx, by, b.r * 1.4);
      rg.addColorStop(0, b.col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = slammed ? 0.16 : 0.28;
      g.fillStyle = rg;
      g.beginPath(); g.arc(bx, by, b.r * 1.4, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;

    drawRainLayer(g, 0.3);

    // Golden gravity shockwave ring expanding from center on slam!
    if (slammed) {
      const e = easeOut(slamP);
      g.strokeStyle = `rgba(253,224,71,${(1 - e) * 0.85})`;
      g.lineWidth = 4 * (1 - e) + 1;
      g.beginPath(); g.ellipse(W * 0.5, H * 0.56, e * W * 0.52, e * H * 0.2, 0, 0, TAU); g.stroke();
    }
  }

  // 8. Bridge: Clearing Sunset Clouds -> Diverging Horizon Paths ("Giấc mơ của em giờ đã khác rồi")
  function renderSplitHorizon(g, sc, t) {
    const horizon = H * 0.66;
    const sp = sc.splitAt && t >= sc.splitAt ? easeInOut((t - sc.splitAt) / 3.2) : 0;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1e244d'); bg.addColorStop(0.45, '#7c4d7a'); bg.addColorStop(0.66, '#f6a87c'); bg.addColorStop(1, '#121326');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // Parallax drifting sunset clouds
    for (const c of clouds) {
      const cx = ((c.x - t * c.spd) % (W * 1.4) + W * 1.4) % (W * 1.4) - c.w;
      const cg = g.createRadialGradient(cx + c.w * 0.5, c.y, 6, cx + c.w * 0.5, c.y, c.w * 0.55);
      cg.addColorStop(0, `rgba(255,232,205,${c.a})`); cg.addColorStop(1, 'rgba(255,200,165,0)');
      g.fillStyle = cg;
      g.beginPath(); g.ellipse(cx + c.w * 0.5, c.y, c.w * 0.55, c.h * 0.6, 0, 0, TAU); g.fill();
    }

    // Horizon light-road that splits into TWO diverging paths at 161.6s!
    const spread = sp * W * 0.24;
    // Path 1: Warm golden dawn receding right
    const p1 = g.createLinearGradient(W * 0.5 + spread, horizon, W * 0.5 + spread * 1.6, H);
    p1.addColorStop(0, 'rgba(254,240,138,0.85)'); p1.addColorStop(1, 'rgba(251,146,60,0.08)');
    g.fillStyle = p1;
    g.beginPath();
    g.moveTo(W * 0.5 + spread - 10, horizon); g.lineTo(W * 0.5 + spread + 10, horizon);
    g.lineTo(W * 0.5 + spread * 1.8 + 85, H); g.lineTo(W * 0.5 + spread * 1.8 - 85, H);
    g.closePath(); g.fill();

    // Path 2: Cool indigo mist receding left (only emerges as dreams diverge)
    if (sp > 0.02) {
      const p2 = g.createLinearGradient(W * 0.5 - spread, horizon, W * 0.5 - spread * 1.6, H);
      p2.addColorStop(0, `rgba(125,211,252,${0.65 * sp})`); p2.addColorStop(1, 'rgba(56,189,248,0.05)');
      g.fillStyle = p2;
      g.beginPath();
      g.moveTo(W * 0.5 - spread - 10, horizon); g.lineTo(W * 0.5 - spread + 10, horizon);
      g.lineTo(W * 0.5 - spread * 1.8 + 85, H); g.lineTo(W * 0.5 - spread * 1.8 - 85, H);
      g.closePath(); g.fill();
    }
  }

  // 9. Outro & Misty Dawn Crane-Up Finale
  function renderDawnCrane(g, sc, t) {
    const p = clamp((t - sc.s) / (sc.e - sc.s));
    const horizon = lerp(H * 0.65, H * 0.82, easeInOut(p)); // Smooth crane-up!
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2a3763'); bg.addColorStop(0.45, '#b888a6'); bg.addColorStop(0.75, '#fdd4a0'); bg.addColorStop(1, '#1e1933');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    const sunR = Math.min(W, H) * 0.34;
    const sg = g.createRadialGradient(W * 0.5, horizon - 20, 10, W * 0.5, horizon - 20, sunR * 1.4);
    sg.addColorStop(0, '#fffbeb'); sg.addColorStop(0.45, 'rgba(254,215,170,0.65)'); sg.addColorStop(1, 'rgba(254,215,170,0)');
    g.fillStyle = sg; g.beginPath(); g.arc(W * 0.5, horizon - 20, sunR * 1.4, 0, TAU); g.fill();

    // Soft distant skyline sinking smoothly as camera cranes upward
    g.fillStyle = 'rgba(54,36,76,0.72)';
    for (const b of skyline) {
      const bx = ((b.x - t * 10) % (W * 1.6) + W * 1.6) % (W * 1.6) - 80;
      g.fillRect(bx, horizon - b.h * 0.55, b.w, b.h * 0.55 + H);
    }

    // Finale Title Card (197.0–202.0s)
    if (t >= sc.finaleAt) {
      const fp = easeOut((t - sc.finaleAt) / 1.5);
      const fadeOut = clamp((202 - t) / 1.8);
      g.save();
      g.globalAlpha = fp * fadeOut;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const sz = Math.round(clamp(W * 0.095, 38, 112));
      g.font = `900 ${sz}px "Be Vietnam Pro", sans-serif`;
      g.fillStyle = '#ffffff';
      g.fillText('THÀNH ĐÔ', W * 0.5, H * 0.42 - (1 - fp) * 18);
      g.font = '600 15px "JetBrains Mono", monospace';
      g.fillStyle = 'rgba(255,247,237,0.86)';
      g.fillText('GURBANE  ·  KÝ ỨC VẸN NGUYÊN', W * 0.5, H * 0.42 + sz * 0.65);
      g.restore();
    }
  }

  function renderSceneTo(g, sc, t, dt) {
    switch (sc.type) {
      case 'bokehCity':    renderBokehCity(g, sc, t, dt); break;
      case 'astrolabe':    renderAstrolabe(g, sc, t); break;
      case 'avenue':       renderAvenue(g, sc, t, dt); break;
      case 'letters':      renderLetters(g, sc, t, dt); break;
      case 'corridor':     renderCorridor(g, sc, t); break;
      case 'waterfront':   renderWaterfront(g, sc, t, dt); break;
      case 'gravity':      renderGravity(g, sc, t, dt); break;
      case 'splitHorizon': renderSplitHorizon(g, sc, t); break;
      case 'dawnCrane':    renderDawnCrane(g, sc, t); break;
    }
  }

  // --- JIZURA-Inspired Kinetic Lyric Engine (100% Synced, Continuous Drift, Word-by-Word Reveal) ---
  function drawKineticLyric(t) {
    const line = D.lyrics.find((l) => t >= l.t && t < l.e);
    if (!line) return;

    const dur = Math.max(0.5, line.e - line.t);
    const local = t - line.t;
    const u = clamp(local / dur);
    const enter = easeOut(local / 0.34);
    const exit = clamp((line.e - t) / 0.28);
    const alpha = Math.min(enter, exit);

    const isPunch = line.style === 'punch';
    const isGravity = line.style === 'gravity';
    const isSlice = line.style === 'slice';

    let sz = isGravity ? clamp(W * 0.06, 28, 66) : isPunch ? clamp(W * 0.052, 24, 58) : clamp(W * 0.04, 20, 44);
    ctx.save();
    ctx.font = `${isPunch || isGravity ? 900 : 700} ${Math.round(sz)}px "Be Vietnam Pro", sans-serif`;
    while (ctx.measureText(line.text).width > W * 0.86 && sz > 18) {
      sz -= 2;
      ctx.font = `${isPunch || isGravity ? 900 : 700} ${Math.round(sz)}px "Be Vietnam Pro", sans-serif`;
    }

    const cx = W * 0.5;
    const cy = H * 0.5;
    // Continuous micro-drift so lyrics NEVER sit static for even 1 frame!
    let scale = lerp(0.96, 1.04, u);
    let dy = 0;
    if (isPunch) scale = lerp(1.36, 1.0, easeOutBack(local / 0.32)) * (1 + u * 0.04 + kickEnv * 0.03);
    else if (isGravity) dy = -(1 - easeOut(local / 0.22)) * 90;
    else if (line.style === 'float') dy = (1 - enter) * 18 - u * 12;

    ctx.translate(cx, cy + dy);
    ctx.scale(scale, scale);

    // Scope slice mask strictly around main line so line.sub & Vietnamese accents are NEVER clipped!
    ctx.save();
    if (isSlice && enter < 0.99) {
      ctx.beginPath();
      ctx.rect(-W * 0.5, -sz * 0.9, W, sz * 1.85 * enter);
      ctx.clip();
    }

    // Brief RGB chromatic split on punch/snare
    const chroma = isPunch && local < 0.24 ? (1 - local / 0.24) * 5 + snareEnv * 3 : 0;
    const words = line.text.split(' ');
    const fullW = ctx.measureText(line.text).width;
    let curX = -fullW / 2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // Word-by-word illumination & micro-spring synchronized to phrase progress `u`
    words.forEach((word, wi) => {
      const token = word + (wi < words.length - 1 ? ' ' : '');
      const wW = ctx.measureText(token).width;
      const isHeavyWord = isGravity && word.toUpperCase() === 'THƯƠNG';
      const wStart = (wi / words.length) * 0.65;
      const wProg = isHeavyWord ? easeOutBack((local - 0.16) / 0.28) : easeOut((u - wStart) / 0.28);
      const wy = isHeavyWord ? -(1 - clamp(wProg)) * 75 : (1 - wProg) * (isSlice ? 22 : 10);
      const wa = alpha * (0.28 + 0.72 * clamp(wProg));

      if (chroma > 0.3) {
        ctx.globalAlpha = wa * 0.55;
        ctx.fillStyle = '#38bdf8'; ctx.fillText(token, curX - chroma, wy);
        ctx.fillStyle = '#fb7185'; ctx.fillText(token, curX + chroma, wy);
      }

      ctx.globalAlpha = wa * 0.5;
      ctx.fillStyle = '#040710';
      ctx.fillText(token, curX, wy + 3);

      ctx.globalAlpha = wa;
      if (isHeavyWord) {
        ctx.save();
        ctx.translate(curX + wW * 0.5, wy);
        ctx.scale(1.18, 1.18);
        ctx.fillStyle = '#fde047';
        ctx.fillText(token, -wW * 0.5, 0);
        ctx.restore();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillText(token, curX, wy);
      }
      curX += wW;
    });
    ctx.restore();

    // Sub-lyric with staggered entrance
    if (line.sub) {
      const subP = easeOut((local - Math.min(0.4, dur * 0.18)) / 0.36);
      ctx.textAlign = 'center';
      ctx.font = `italic 500 ${Math.round(clamp(sz * 0.52, 15, 24))}px "Be Vietnam Pro", sans-serif`;
      ctx.globalAlpha = alpha * subP * 0.9;
      ctx.fillStyle = '#040710';
      ctx.fillText(line.sub, 0, sz * 1.05 + 2 + (1 - subP) * 12);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(line.sub, 0, sz * 1.05 + (1 - subP) * 12);
    }
    ctx.restore();
  }

  // Subtle thin audio ribbon at bottom
  function drawSpectrum(t) {
    const bars = 68;
    const gap = Math.min(11, (W - 40) / bars);
    const bw = Math.max(2.5, gap * 0.55);
    const x0 = (W - bars * gap) / 2;
    const baseY = H - 52;
    for (let i = 0; i < bars; i++) {
      const v = (!useSynth && freqData && !audio.paused && freezeT === null)
        ? freqData[Math.floor((i / bars) * (freqData.length * 0.58))] / 255
        : (0.14 + 0.36 * Math.abs(Math.sin(t * 4 + i * 0.3)) * (0.5 + kickEnv));
      const h = Math.max(2, v * 26);
      ctx.fillStyle = i % 3 === 0 ? `rgba(253,224,71,${0.36 + v * 0.55})` : `rgba(248,250,252,${0.25 + v * 0.55})`;
      ctx.fillRect(x0 + i * gap, baseY - h, bw, h);
    }
  }

  // --- Main Render Loop with Continuous Camera Breathing & Seamless Dual-Scene Transitions ---
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = freezeT !== null ? 0.016 : clamp((now - (prevNow || now)) / 1000, 0.001, 0.05);
    prevNow = now;

    const t = freezeT !== null ? freezeT : (started ? (audio.currentTime || 0) : ((now * 0.0004) % 10));
    sampleBeat(t, dt);

    const idx = Math.max(0, D.scenes.findIndex((s) => t >= s.s && t < s.e));
    const sc = D.scenes[idx] || D.scenes[D.scenes.length - 1];
    const nextSc = D.scenes[idx + 1];
    const inTrans = nextSc && (sc.e - t) < TR;

    // Step particles ONCE per frame with scene-aware bullet-time speed
    let rainSpd = 1;
    if (sc.type === 'waterfront') rainSpd = t < sc.dropAt && t > sc.dropAt - 1.5 ? 0.08 : (t >= sc.dropAt ? 1.55 : 0.75);
    else if (sc.type === 'gravity' && t >= sc.slamAt && t < sc.slamAt + 1.0) rainSpd = 0.1;
    stepParticles(t, dt, rainSpd);

    // Continuous smooth organic camera breathing + 808 kick zoom-punch + Gravity Slam recoil
    ctx.save();
    const slamRecoil = (t >= 107.48 && t < 108.4) ? Math.exp(-(t - 107.48) * 9) * Math.sin(t * 55) * 9 : 0;
    const camScale = 1.038 + kickEnv * 0.025;
    const camX = Math.sin(t * 0.85) * 6 + Math.cos(t * 0.5) * 4;
    const camY = Math.cos(t * 0.72) * 5 + slamRecoil;
    const camRot = Math.sin(t * 0.45) * 0.0045;
    ctx.translate(W * 0.5 + camX, H * 0.5 + camY);
    ctx.rotate(camRot);
    ctx.scale(camScale, camScale);
    ctx.translate(-W * 0.5, -H * 0.5);

    if (!inTrans) {
      renderSceneTo(ctx, sc, t, dt);
    } else {
      // Seamless full-bleed dual-scene transition compositor!
      const tp = easeInOut(1 - (sc.e - t) / TR);
      renderSceneTo(ctx, sc, t, dt);
      renderSceneTo(bctx, nextSc, t, dt);

      if (sc.tr === 'whipZoom') {
        ctx.save();
        ctx.globalAlpha = tp;
        // Incoming scene zooms IN from >= 1.0 so it ALWAYS fills 100% of the viewport (no floating box!)
        const scIn = lerp(1.26, 1.0, tp);
        ctx.translate(W * 0.5, H * 0.5); ctx.scale(scIn, scIn);
        ctx.drawImage(buf, 0, 0, buf.width, buf.height, -W * 0.5, -H * 0.5, W, H);
        ctx.restore();
      } else if (sc.tr === 'iris') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.5, tp * Math.hypot(W, H) * 0.65, 0, TAU);
        ctx.clip();
        ctx.drawImage(buf, 0, 0, buf.width, buf.height, 0, 0, W, H);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = tp;
        ctx.drawImage(buf, 0, 0, buf.width, buf.height, 0, 0, W, H);
        ctx.restore();
        if (sc.tr === 'lightLeak') {
          const lx = lerp(-W * 0.3, W * 1.3, tp);
          const lg = ctx.createRadialGradient(lx, H * 0.5, 10, lx, H * 0.5, W * 0.45);
          lg.addColorStop(0, `rgba(253,224,71,${Math.sin(tp * Math.PI) * 0.72})`);
          lg.addColorStop(0.5, `rgba(251,146,60,${Math.sin(tp * Math.PI) * 0.35})`);
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
        }
      }
    }
    ctx.restore();

    if (started) {
      drawKineticLyric(t);
      drawSpectrum(t);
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
    freezeT = null;
    initAudio();
    if (fromStart) audio.currentTime = 0;
    started = true;
    startScreen.classList.add('hidden');
    endScreen.classList.add('hidden');
    try { await audio.play(); } catch {}
    syncPlayUI();
  }

  function togglePlay() {
    if (!started || freezeT !== null) return startMV(false);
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
    freezeT = null;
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

  window.addEventListener('resize', resize);
  resize();
  syncPlayUI();
  requestAnimationFrame(frame);
})();
