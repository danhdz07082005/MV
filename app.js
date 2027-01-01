(() => {
  'use strict';

  const D = window.MV_DATA;
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d', { alpha: false });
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

  const TOKENS = ['e', 'm', 'a', 'n', 'h', '0', '1', '*', '+', ':', '/'];
  const BARS = 72;
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  // Seeded deterministic PRNG for skyline/ASCII layout
  const rng = (seed) => () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let W = 0, H = 0, dpr = 1;
  let buildings = [], rain = [], drops = [], eyePts = [], heartPts = [], particles = [];
  let audioCtx = null, analyser = null, freqData = null, useSynthBeat = false;
  let bass = 0, mid = 0, started = false, ended = false, lastCodeKey = '';
  let lastBurstIdx = -1, prevTime = 0, animFrame = 0;

  // --- Audio & Web Audio API setup ---
  function initAudio() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return;
    }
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
      // Fallback for restricted/file:// contexts
      useSynthBeat = true;
    }
  }

  function sampleAudio(t) {
    if (!useSynthBeat && analyser && freqData && !audio.paused) {
      analyser.getByteFrequencyData(freqData);
      let b = 0, m = 0;
      for (let i = 0; i < 10; i++) b += freqData[i];
      for (let i = 10; i < 40; i++) m += freqData[i];
      const rawB = b / (10 * 255);
      const rawM = m / (30 * 255);
      if (rawB + rawM > 0.01) {
        bass = lerp(bass, rawB, 0.35);
        mid = lerp(mid, rawM, 0.25);
        return;
      }
    }
    // Synthetic drill-like pulse fallback when muted/paused/blocked
    const phase = (t * 2.25) % 1;
    bass = Math.pow(1 - phase, 4) * (audio.paused ? 0.18 : 0.62);
    mid = 0.25 + 0.15 * Math.sin(t * 3.1);
  }

  // --- Procedural geometry builders ---
  function buildScene() {
    const r = rng(202701);
    const horizon = H * 0.67;

    buildings = [];
    for (let x = -20; x < W + 40; ) {
      const bw = 28 + r() * 68;
      const bh = 60 + Math.pow(r(), 1.25) * (H * 0.42);
      const layer = r() < 0.45 ? 0 : 1;
      const isPagoda = x > W * 0.66 && x < W * 0.8 && buildings.every((b) => !b.pagoda);
      const wins = [];
      const cols = Math.max(2, Math.floor((bw - 10) / 11));
      const rows = Math.max(3, Math.floor((bh - 16) / 14));
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          if (r() < 0.36) {
            wins.push({
              ox: 6 + cx * ((bw - 12) / cols),
              oy: 10 + cy * 14,
              w: 4 + r() * 3,
              h: 5 + r() * 3,
              warm: r() < 0.72,
              tw: r() * TAU,
            });
          }
        }
      }
      buildings.push({ x, w: bw, h: isPagoda ? H * 0.34 : bh, y: horizon, layer, pagoda: isPagoda, wins });
      x += bw - (r() * 14);
    }
    buildings.sort((a, b) => a.layer - b.layer);

    rain = Array.from({ length: Math.min(200, Math.floor((W * H) / 7000)) }, () => ({
      x: r() * W,
      y: r() * H,
      len: 14 + r() * 26,
      spd: 460 + r() * 440,
      a: 0.14 + r() * 0.32,
    }));

    drops = Array.from({ length: 16 }, () => ({
      x: r() * W,
      y: r() * H * 0.9,
      r: 3 + r() * 9,
      a: 0.16 + r() * 0.25,
      vy: 4 + r() * 12,
    }));

    // ASCII Eye point cloud (normalized [-1, 1])
    eyePts = [];
    for (let gy = -14; gy <= 14; gy++) {
      for (let gx = -28; gx <= 28; gx++) {
        const nx = gx / 26;
        const ny = gy / 13;
        const curve = 1 - nx * nx;
        if (curve <= 0) continue;
        const ay = Math.abs(ny);
        const rim = curve * 0.92;
        if (ay > rim) continue;
        const dist = Math.hypot(nx * 1.45, ny * 1.05);
        eyePts.push({
          nx, ny, dist,
          tok: TOKENS[(Math.abs(gx * 7 + gy * 13)) % TOKENS.length],
          edge: rim - ay < 0.18,
          iris: dist < 0.44 && dist > 0.16,
          pupil: dist <= 0.16,
          ph: r() * TAU,
        });
      }
    }

    // ASCII Heart point cloud (implicit heart curve, crisp non-overlapping grid)
    heartPts = [];
    for (let gy = -12; gy <= 12; gy++) {
      for (let gx = -16; gx <= 16; gx++) {
        const x = (gx / 13) * 1.25;
        const y = -(gy / 11) * 1.25 + 0.12;
        const eq = Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y;
        if (eq > 0.0) continue;
        const d = Math.hypot(x, y);
        heartPts.push({
          x: gx / 15,
          y: gy / 12,
          d,
          tok: TOKENS[(Math.abs(gx * 5 + gy * 11)) % TOKENS.length],
          edge: eq > -0.28,
          crack: Math.abs(x - Math.sin(y * 7) * 0.07) < 0.055 && y > -0.6 && y < 0.55,
          ph: r() * TAU,
        });
      }
    }

    // Fixed particle pool
    particles = Array.from({ length: 160 }, () => ({
      x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, s: 2, c: '#fde047',
    }));
  }

  function burst(cx, cy, count, palette) {
    let spawned = 0;
    for (const p of particles) {
      if (p.life > 0) continue;
      const a = Math.random() * TAU;
      const sp = 90 + Math.random() * 340;
      p.x = cx + (Math.random() - 0.5) * 160;
      p.y = cy + (Math.random() - 0.5) * 32;
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp - 40;
      p.life = 0.7 + Math.random() * 1.1;
      p.max = p.life;
      p.s = 1.6 + Math.random() * 3.2;
      p.c = palette[spawned % palette.length];
      if (++spawned >= count) break;
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildScene();
  }

  // --- Shared visual helpers ---
  function drawSky(t, mode) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (mode === 'sunrise') {
      g.addColorStop(0, '#2c1654');
      g.addColorStop(0.45, '#be4b82');
      g.addColorStop(0.7, '#fdba74');
      g.addColorStop(1, '#1a1026');
    } else if (mode === 'rainbow') {
      const p = clamp((t - 140) / 26);
      g.addColorStop(0, p > 0.5 ? '#1b2754' : '#09142b');
      g.addColorStop(0.5, '#2b3161');
      g.addColorStop(0.72, '#ea8956');
      g.addColorStop(1, '#0b1021');
    } else if (mode === 'heart' || mode === 'shatter') {
      g.addColorStop(0, '#120520');
      g.addColorStop(0.58, '#320b4f');
      g.addColorStop(1, '#090310');
    } else if (mode === 'ecg') {
      g.addColorStop(0, '#050b12');
      g.addColorStop(1, '#07111a');
    } else if (mode === 'echo') {
      g.addColorStop(0, '#05070e');
      g.addColorStop(0.55, '#0b1328');
      g.addColorStop(1, '#04060c');
    } else {
      g.addColorStop(0, '#060c1b');
      g.addColorStop(0.58, '#102242');
      g.addColorStop(0.72, '#162d50');
      g.addColorStop(1, '#050912');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawCity(t, warmGlow = 0) {
    const horizon = H * 0.67;

    // Subtle atmospheric horizon glow (full viewport rect avoids hard clip edge)
    const hg = ctx.createRadialGradient(W * 0.5, horizon, 10, W * 0.5, horizon, W * 0.62);
    hg.addColorStop(0, warmGlow > 0.2 ? `rgba(253,186,116,${0.25 + warmGlow * 0.35})` : 'rgba(56,189,248,0.12)');
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, W, H);

    // Buildings & pagoda silhouette
    for (const b of buildings) {
      const top = horizon - b.h;
      ctx.fillStyle = b.layer === 0 ? '#0b152c' : '#050b18';
      ctx.fillRect(b.x, top, b.w, b.h + 2);

      if (b.pagoda) {
        // Curved Chengdu-inspired pagoda tiers
        for (let k = 0; k < 4; k++) {
          const ty = top + k * 28;
          const tw = b.w + 26 - k * 4;
          ctx.beginPath();
          ctx.moveTo(b.x + b.w / 2 - tw / 2, ty + 8);
          ctx.quadraticCurveTo(b.x + b.w / 2, ty - 14, b.x + b.w / 2 + tw / 2, ty + 8);
          ctx.lineTo(b.x + b.w / 2 + tw / 2 - 6, ty + 14);
          ctx.lineTo(b.x + b.w / 2 - tw / 2 + 6, ty + 14);
          ctx.closePath();
          ctx.fillStyle = '#070e1d';
          ctx.fill();
          ctx.fillStyle = 'rgba(251,191,36,0.55)';
          ctx.fillRect(b.x + b.w / 2 - 14, ty + 14, 28, 3);
        }
      }

      for (const w of b.wins) {
        const flick = 0.45 + 0.55 * Math.sin(t * 1.4 + w.tw);
        if (flick < 0.35) continue;
        ctx.fillStyle = w.warm
          ? `rgba(253,210,120,${(b.layer ? 0.55 : 0.28) * flick})`
          : `rgba(125,211,252,${(b.layer ? 0.42 : 0.22) * flick})`;
        ctx.fillRect(b.x + w.ox, top + w.oy, w.w, w.h);
      }
    }

    // Water reflection band
    const wg = ctx.createLinearGradient(0, horizon, 0, H);
    wg.addColorStop(0, warmGlow > 0.2 ? 'rgba(251,146,60,0.2)' : 'rgba(15,35,68,0.65)');
    wg.addColorStop(1, 'rgba(3,6,14,0.96)');
    ctx.fillStyle = wg;
    ctx.fillRect(0, horizon, W, H - horizon);

    // Shimmering vertical light streaks in water
    ctx.globalAlpha = 0.26;
    for (let i = 0; i < buildings.length; i += 2) {
      const b = buildings[i];
      const ry = horizon + 6;
      const rh = Math.min(b.h * 0.55, H - horizon - 20);
      const shim = Math.sin(t * 2.2 + i) * 3;
      ctx.fillStyle = warmGlow > 0.2 ? '#fbbf24' : '#60a5fa';
      ctx.fillRect(b.x + b.w * 0.35 + shim, ry, 2, rh * 0.35);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(b.x + b.w * 0.65 - shim, ry + 8, 1.5, rh * 0.22);
    }
    ctx.globalAlpha = 1;
  }

  function drawRain(dt, intensity = 1) {
    ctx.strokeStyle = 'rgba(186,230,253,0.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (const r of rain) {
      r.x -= r.spd * 0.16 * dt;
      r.y += r.spd * dt;
      if (r.y > H + 30 || r.x < -30) {
        r.x = Math.random() * (W + 160);
        r.y = -20 - Math.random() * 80;
      }
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.len * 0.16 * intensity, r.y + r.len * intensity);
    }
    ctx.stroke();
  }

  function drawDrops(dt) {
    for (const d of drops) {
      d.y += d.vy * dt * 0.25;
      if (d.y > H + 20) d.y = -10;
      const g = ctx.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.3, 0.5, d.x, d.y, d.r);
      g.addColorStop(0, `rgba(224,242,254,${d.a})`);
      g.addColorStop(0.7, `rgba(56,189,248,${d.a * 0.25})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, TAU);
      ctx.fill();
    }
  }

  function drawSilhouettePair(cx, footY, scale, umbrella = false, warm = false) {
    ctx.save();
    ctx.translate(cx, footY);
    ctx.scale(scale, scale);

    if (umbrella) {
      // Glowing amber cone of light
      const cone = ctx.createRadialGradient(0, -108, 8, 0, -52, 130);
      cone.addColorStop(0, 'rgba(253,224,71,0.45)');
      cone.addColorStop(0.55, 'rgba(245,158,11,0.16)');
      cone.addColorStop(1, 'rgba(245,158,11,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(-12, -108);
      ctx.lineTo(-108, 12);
      ctx.lineTo(108, 12);
      ctx.lineTo(12, -108);
      ctx.closePath();
      ctx.fill();
    }

    const drawPerson = (px, h) => {
      ctx.fillStyle = '#070b14';
      ctx.strokeStyle = warm ? 'rgba(255,244,214,0.8)' : 'rgba(226,232,240,0.68)';
      ctx.lineWidth = 1.6;
      // Body coat
      ctx.beginPath();
      ctx.moveTo(px - 10, -h * 0.7);
      ctx.lineTo(px + 10, -h * 0.7);
      ctx.lineTo(px + 14, 0);
      ctx.lineTo(px - 14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Head
      ctx.beginPath();
      ctx.arc(px, -h * 0.86, 10.5, 0, TAU);
      ctx.fill();
      ctx.stroke();
    };

    if (umbrella) {
      drawPerson(-6, 74);
      // Umbrella handle
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, -54);
      ctx.lineTo(4, -124);
      ctx.stroke();
      // Glowing golden canopy
      const ug = ctx.createLinearGradient(0, -138, 0, -96);
      ug.addColorStop(0, '#fef08a');
      ug.addColorStop(1, '#f59e0b');
      ctx.fillStyle = ug;
      ctx.beginPath();
      ctx.arc(2, -96, 56, Math.PI, 0, false);
      ctx.quadraticCurveTo(2, -106, -54, -96);
      ctx.closePath();
      ctx.fill();
    } else {
      drawPerson(-17, 76);
      drawPerson(17, 68);
    }
    ctx.restore();
  }

  function drawAsciiEye(t) {
    const cx = W * 0.5, cy = H * 0.48;
    const rx = Math.min(W * 0.36, 360);
    const ry = rx * 0.48;
    const pulse = 1 + bass * 0.08;

    // Warm sunset iris glow
    const ig = ctx.createRadialGradient(cx, cy, 4, cx, cy, ry * 0.75);
    ig.addColorStop(0, '#fff7ed');
    ig.addColorStop(0.35, '#fb923c');
    ig.addColorStop(0.7, 'rgba(236,72,153,0.45)');
    ig.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.arc(cx, cy, ry * 0.78 * pulse, 0, TAU);
    ctx.fill();

    ctx.font = `600 ${Math.max(9, Math.round(W / 120))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const pt of eyePts) {
      const px = cx + pt.nx * rx * pulse;
      const py = cy + pt.ny * ry * pulse;
      const wave = 0.65 + 0.35 * Math.sin(t * 3 + pt.ph);
      if (pt.pupil) {
        ctx.fillStyle = `rgba(12,6,20,${0.9})`;
      } else if (pt.iris) {
        ctx.fillStyle = `rgba(253,224,71,${0.55 + wave * 0.4})`;
      } else if (pt.edge) {
        ctx.fillStyle = `rgba(56,189,248,${0.48 + wave * 0.4})`;
      } else {
        ctx.fillStyle = pt.nx < 0
          ? `rgba(244,114,182,${0.3 + wave * 0.45})`
          : `rgba(96,165,250,${0.3 + wave * 0.45})`;
      }
      ctx.fillText(pt.tok, px, py);
    }
  }

  function drawAsciiHeart(t, cracked = true) {
    const cx = W * 0.5, cy = H * 0.36;
    const sc = Math.min(W, H) * 0.23 * (1 + bass * 0.12);

    const hg = ctx.createRadialGradient(cx, cy, 8, cx, cy, sc * 1.4);
    hg.addColorStop(0, 'rgba(236,72,153,0.44)');
    hg.addColorStop(0.6, 'rgba(126,34,206,0.16)');
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(cx, cy, sc * 1.4, 0, TAU);
    ctx.fill();

    ctx.font = `700 ${Math.max(11, Math.round(sc / 14))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const pt of heartPts) {
      const split = cracked && pt.crack ? Math.sin(t * 9 + pt.ph) * 5 : 0;
      const px = cx + pt.x * sc + split;
      const py = cy + pt.y * sc;
      const wave = 0.58 + 0.42 * Math.sin(t * 4 + pt.ph);
      if (cracked && pt.crack) {
        ctx.fillStyle = `rgba(255,255,255,${0.85 * wave})`;
      } else if (pt.edge) {
        ctx.fillStyle = `rgba(244,114,182,${0.65 + wave * 0.35})`;
      } else {
        ctx.fillStyle = pt.d < 0.45
          ? `rgba(253,186,116,${0.48 + wave * 0.4})`
          : `rgba(219,39,119,${0.32 + wave * 0.45})`;
      }
      ctx.fillText(pt.tok, px, py);
    }
  }

  function drawECG(t) {
    // Blueprint grid
    ctx.strokeStyle = 'rgba(34,197,94,0.08)';
    ctx.lineWidth = 1;
    const step = 36;
    ctx.beginPath();
    for (let x = 0; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 0; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();

    const crashed = t >= 87.0;
    const color = crashed ? '#ef4444' : '#22c55e';
    const cy = H * 0.47;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x < W; x += 4) {
      const p = ((x / W) * 4 - t * 1.4) % 1;
      const k = p < 0 ? p + 1 : p;
      let amp = 0;
      if (!crashed) {
        if (k > 0.42 && k < 0.46) amp = -28;
        else if (k >= 0.46 && k < 0.5) amp = 96;
        else if (k >= 0.5 && k < 0.54) amp = -132;
        else if (k >= 0.54 && k < 0.58) amp = 32;
      } else {
        amp = Math.sin(x * 0.12 + t * 18) * 1.6;
      }
      const y = cy + amp * (0.85 + bass * 0.25);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // BPM readout
    ctx.fillStyle = color;
    ctx.font = `700 ${Math.round(Math.min(W * 0.08, 64))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(crashed ? '00' : '72', W - 40, H * 0.24);
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(226,232,240,0.72)';
    ctx.fillText('BPM', W - 40, H * 0.24 + 24);
    ctx.restore();
  }

  function drawRainbowArcs(t) {
    const cx = W * 0.5, cy = H * 0.63;
    const baseR = Math.min(W * 0.44, H * 0.52);
    const words = '  giấc mơ  ·  thành đô  ·  ký ức  ·  ';
    const colors = ['#fde047', '#fb923c', '#f472b6'];

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    colors.forEach((col, row) => {
      const r = baseR - row * 28;
      ctx.font = `700 ${16 - row}px "JetBrains Mono", monospace`;
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.72 + 0.24 * Math.sin(t * 2 + row);
      const count = 42;
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1);
        const ang = Math.PI + u * Math.PI;
        const ch = words[(i + Math.floor(t * 4) + row * 5) % words.length];
        ctx.save();
        ctx.translate(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
        ctx.rotate(ang + Math.PI / 2);
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      }
    });
    ctx.restore();
  }

  function drawEchoRings(t) {
    const cx = W * 0.5, cy = H * 0.48;
    const maxR = Math.hypot(W, H) * 0.58;
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const p = ((t * 0.35 + i / 6) % 1);
      const rad = 40 + p * maxR;
      ctx.strokeStyle = i % 2 === 0
        ? `rgba(56,189,248,${(1 - p) * (0.28 + bass * 0.32)})`
        : `rgba(244,63,94,${(1 - p) * (0.24 + bass * 0.28)})`;
      ctx.lineWidth = 1.6 + bass * 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles(dt) {
    for (const p of particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      const a = clamp(p.life / p.max);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s * (0.4 + a * 0.6), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSpectrum() {
    const barW = Math.min(8, (W - 60) / BARS * 0.62);
    const gap = Math.min(13, (W - 60) / BARS);
    const totalW = BARS * gap;
    const x0 = (W - totalW) / 2;
    const baseY = H - 64;

    for (let i = 0; i < BARS; i++) {
      let v;
      if (!useSynthBeat && freqData && !audio.paused) {
        const idx = Math.floor((i / BARS) * (freqData.length * 0.62));
        v = freqData[idx] / 255;
      } else {
        v = 0.14 + 0.32 * Math.abs(Math.sin(performance.now() * 0.004 + i * 0.28)) * (0.5 + bass);
      }
      const h = Math.max(2, v * 46);
      ctx.fillStyle = i % 3 === 0
        ? `rgba(253,224,71,${0.32 + v * 0.65})`
        : `rgba(186,230,253,${0.25 + v * 0.55})`;
      ctx.fillRect(x0 + i * gap, baseY - h, barW, h);
    }
  }

  function drawLyric(t, mode) {
    if (mode === 'sunrise') {
      // Finale title
      const p = easeOut((t - 197.0) / 1.4);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const sz = Math.round(clamp(W * 0.095, 40, 108));
      ctx.font = `900 ${sz}px "Be Vietnam Pro", sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText('THÀNH ĐÔ', W * 0.5, H * 0.42);
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(255,247,237,0.82)';
      ctx.fillText('GUrbane  ·  Ký ức vấn vương về em vơi đầy', W * 0.5, H * 0.42 + sz * 0.65);
      ctx.restore();
      return;
    }

    const line = D.lyrics.find((l) => t >= l.t && t < l.e);
    if (!line) return;

    const dur = Math.max(0.4, line.e - line.t);
    const local = t - line.t;
    const enter = easeOut(local / 0.36);
    const exit = clamp((line.e - t) / 0.28);
    const alpha = Math.min(enter, exit);
    const slideY = (1 - enter) * 20;

    const cy = mode === 'intro' ? H * 0.72
      : mode === 'umbrella' ? H * 0.24
      : mode === 'heart' ? H * 0.74
      : mode === 'ecg' ? H * 0.68
      : H * 0.52;
    const isHero = line.style === 'hero';
    const maxW = W * 0.86;
    let sz = isHero ? clamp(W * 0.052, 26, 56) : clamp(W * 0.038, 20, 40);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${isHero ? 900 : 700} ${Math.round(sz)}px "Be Vietnam Pro", sans-serif`;

    // Shrink smoothly if text exceeds viewport width
    while (ctx.measureText(line.text).width > maxW && sz > 17) {
      sz -= 1.5;
      ctx.font = `${isHero ? 900 : 700} ${Math.round(sz)}px "Be Vietnam Pro", sans-serif`;
    }

    const y = cy + slideY;
    const scale = isHero ? (1 + bass * 0.045) : 1;
    ctx.translate(W * 0.5, y);
    ctx.scale(scale, scale);

    // Chromatic ghost on hero beat hits
    if (isHero && bass > 0.35) {
      const off = (bass - 0.3) * 10;
      ctx.globalAlpha = alpha * 0.48;
      ctx.fillStyle = '#f43f5e';
      ctx.fillText(line.text, -off, 0);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(line.text, off, 0);
    }

    // Soft readability halo
    ctx.globalAlpha = alpha * 0.42;
    ctx.fillStyle = '#040812';
    ctx.fillText(line.text, 0, 3);

    // Main text
    ctx.globalAlpha = alpha;
    ctx.fillStyle = mode === 'ecg' && t >= 87 ? '#fecaca' : (isHero ? '#ffffff' : '#f5f1ec');
    ctx.fillText(line.text, 0, 0);

    // Mirror floor reflection on echo / hero scenes
    if (isHero && (mode === 'echo' || mode === 'intro' || mode === 'shatter')) {
      ctx.save();
      ctx.scale(1, -0.58);
      ctx.globalAlpha = alpha * 0.16;
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText(line.text, 0, -sz * 2.1);
      ctx.restore();
    }

    // Sub-lyric line
    if (line.sub) {
      const subP = easeOut((local - Math.min(0.45, dur * 0.2)) / 0.35);
      ctx.globalAlpha = alpha * subP * 0.88;
      ctx.font = `500 ${Math.round(clamp(sz * 0.56, 15, 26))}px "Be Vietnam Pro", sans-serif`;
      ctx.fillStyle = mode === 'rainbow' ? '#fde68a' : '#bae6fd';
      ctx.fillText(line.sub, 0, sz * 1.12);
    }
    ctx.restore();
  }

  function drawBlink(t) {
    let close = 0;
    if (t < 1.3) close = 1 - easeOut(t / 1.3);
    else if (t > 199.3) close = easeOut((t - 199.3) / 2.6);
    if (close <= 0.005) return;

    const gap = (1 - close) * H * 0.55;
    ctx.fillStyle = '#03050a';
    // Upper eyelid
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H * 0.5 - gap * 0.55);
    ctx.quadraticCurveTo(W * 0.5, H * 0.5 - gap * 1.35, 0, H * 0.5 - gap * 0.55);
    ctx.closePath();
    ctx.fill();
    // Lower eyelid
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(W, H);
    ctx.lineTo(W, H * 0.5 + gap * 0.55);
    ctx.quadraticCurveTo(W * 0.5, H * 0.5 + gap * 1.35, 0, H * 0.5 + gap * 0.55);
    ctx.closePath();
    ctx.fill();
  }

  function updateCodeCard(t) {
    const blk = D.codeBlocks.find((b) => t >= b.start && t <= b.end);
    if (!blk) {
      codeCard.classList.remove('visible', 'glitch');
      lastCodeKey = '';
      return;
    }
    codeCard.classList.add('visible');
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

  // --- Main loop ---
  function frame(now) {
    const dt = clamp((now - (prevTime || now)) / 1000, 0.001, 0.05);
    prevTime = now;

    const t = started ? (audio.currentTime || 0) : ((now * 0.0005) % 10);
    const scene = D.scenes.find((s) => t >= s.start && t < s.end) || D.scenes[D.scenes.length - 1];
    const mode = started ? scene.mode : 'intro';

    sampleAudio(t);
    drawSky(t, mode);

    if (mode === 'intro' || mode === 'rain') {
      drawCity(t, 0);
      drawRain(dt, 1);
      drawDrops(dt);
    } else if (mode === 'umbrella') {
      drawCity(t, 0.08);
      drawSilhouettePair(W * 0.5, H * 0.69, clamp(H / 560, 0.85, 1.35), true, true);
      drawRain(dt, 1.15);
    } else if (mode === 'echo') {
      drawEchoRings(t);
      drawRain(dt, 0.5);
    } else if (mode === 'eye') {
      drawAsciiEye(t);
    } else if (mode === 'ecg') {
      drawECG(t);
    } else if (mode === 'heart') {
      drawAsciiHeart(t, t < 185);
    } else if (mode === 'shatter') {
      drawEchoRings(t);
      const bi = Math.floor(t * 2);
      if (bi !== lastBurstIdx && started && !audio.paused && bass > 0.34) {
        lastBurstIdx = bi;
        burst(W * 0.5, H * 0.5, 22, ['#f472b6', '#fde047', '#ffffff', '#38bdf8']);
      }
    } else if (mode === 'rainbow') {
      drawCity(t, 0.6);
      drawRainbowArcs(t);
      drawSilhouettePair(W * 0.5, H * 0.7, clamp(H / 620, 0.8, 1.2), false, true);
    } else if (mode === 'sunrise') {
      drawCity(t, 1);
      drawSilhouettePair(W * 0.5, H * 0.7, clamp(H / 580, 0.85, 1.28), false, true);
    }

    drawParticles(dt);

    if (started) {
      updateCodeCard(t);
      drawSpectrum();
      drawLyric(t, mode);
      drawBlink(t);

      // HUD progress
      const dur = audio.duration || D.duration;
      const pct = clamp(t / dur) * 100;
      seekFill.style.width = `${pct}%`;
      seekBar.setAttribute('aria-valuenow', Math.floor(t));
      timeNow.textContent = fmtTime(t);
      timeTotal.textContent = fmtTime(dur);
    }

    animFrame = requestAnimationFrame(frame);
  }

  // --- Controls ---
  function syncPlayUI() {
    const p = audio.paused;
    document.body.classList.toggle('paused', p);
    iconPlay.hidden = !p;
    iconPause.hidden = p;
  }

  async function startMV(fromStart = false) {
    initAudio();
    if (fromStart) {
      audio.currentTime = 0;
      ended = false;
      lastBurstIdx = -1;
    }
    started = true;
    startScreen.classList.add('hidden');
    endScreen.classList.add('hidden');
    try {
      await audio.play();
    } catch {
      // Browser blocked autoplay; user can click play
    }
    syncPlayUI();
  }

  function togglePlay() {
    if (!started) return startMV(false);
    initAudio();
    if (audio.paused) {
      endScreen.classList.add('hidden');
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
    syncPlayUI();
  }

  function toggleMute() {
    audio.muted = !audio.muted;
    iconVol.hidden = audio.muted;
    iconMuted.hidden = !audio.muted;
  }

  function toggleFs() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  seekBar.addEventListener('click', (e) => {
    const rect = seekBar.getBoundingClientRect();
    const frac = clamp((e.clientX - rect.left) / rect.width);
    const dur = audio.duration || D.duration;
    audio.currentTime = frac * dur;
    if (!started) startMV(false);
  });

  btnStart.addEventListener('click', () => startMV(true));
  btnReplay.addEventListener('click', () => startMV(true));
  btnPlay.addEventListener('click', togglePlay);
  btnMute.addEventListener('click', toggleMute);
  btnFs.addEventListener('click', toggleFs);

  audio.addEventListener('play', syncPlayUI);
  audio.addEventListener('pause', syncPlayUI);
  audio.addEventListener('ended', () => {
    ended = true;
    syncPlayUI();
    endScreen.classList.remove('hidden');
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'm' || e.key === 'M') toggleMute();
    else if (e.key === 'f' || e.key === 'F') toggleFs();
  });

  window.addEventListener('resize', resize);
  resize();
  syncPlayUI();
  animFrame = requestAnimationFrame(frame);

  window.addEventListener('beforeunload', () => cancelAnimationFrame(animFrame));
})();
