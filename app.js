(() => {
  'use strict';

  const D = window.MV_DATA;
  const cv = document.getElementById('stage');
  const g = cv.getContext('2d', { alpha: false });
  const buf = document.createElement('canvas');
  const bg = buf.getContext('2d', { alpha: false });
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

  const AMBER = '#F2B84B', RED = '#D93829', TAU = Math.PI * 2, TR = 0.65;
  let W = 1280, H = 720, P = false, SC = 1;
  let audioCtx = null, analyser = null, freqData = null, useSynth = false;
  let bass = 0, started = false, freezeT = null;

  const params = new URLSearchParams(window.location.search);
  if (params.has('t')) {
    freezeT = parseFloat(params.get('t')) || 0;
    started = true;
    startScreen.classList.add('hidden');
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rw = Math.max(1, window.innerWidth), rh = Math.max(1, window.innerHeight);
    cv.width = buf.width = Math.round(rw * dpr);
    cv.height = buf.height = Math.round(rh * dpr);
    const a = rw / rh;
    P = a < 1;
    if (P) { W = 500; H = 500 / a; }
    else { H = 720; W = 720 * a; }
    SC = cv.width / W;
  }
  window.addEventListener('resize', resize);

  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => x * x * (3 - 2 * x);
  const lerp = (a, b, k) => a + (b - a) * k;
  const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const mix = (c1, c2, k) => {
    const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const a = h(c1), b = h(c2);
    return '#' + a.map((v, i) => Math.round(lerp(v, b[i], k)).toString(16).padStart(2, '0')).join('');
  };
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // --- Web Audio API FFT (40–90Hz Sub-bass 808) ---
  function initAudio() {
    if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { useSynth = true; return; }
    try {
      audioCtx = new AC();
      const src = audioCtx.createMediaElementSource(audio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.68;
      src.connect(analyser);
      analyser.connect(audioCtx.destination);
      freqData = new Uint8Array(analyser.frequencyBinCount);
    } catch { useSynth = true; }
  }

  function sampleBass(t) {
    if (!useSynth && analyser && freqData && !audio.paused && freezeT === null) {
      analyser.getByteFrequencyData(freqData);
      const hz = audioCtx.sampleRate / analyser.fftSize;
      let s = 0, n = 0;
      for (let i = Math.floor(40 / hz); i <= Math.ceil(90 / hz); i++) { s += freqData[i]; n++; }
      const raw = n ? s / n / 255 : 0;
      if (raw > 0.01) { bass = lerp(bass, clamp((raw - 0.52) * 2.3), 0.35); return; }
    }
    const ph = (t * 0.72) % 1;
    bass = Math.pow(clamp(1 - ph * 5.5), 3) * 0.65;
  }

  // --- 6 Indie-Film Atmospheric & Architectural Helpers (Zero Chinese Text!) ---
  function sky(c, top, bot) {
    const q = c.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, top); q.addColorStop(1, bot);
    c.fillStyle = q; c.fillRect(0, 0, W, H);
  }

  function glow(c, x, y, r, col, a) {
    if (a <= 0.005 || r <= 1) return;
    const q = c.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, col); q.addColorStop(1, col + '00');
    c.save(); c.globalAlpha *= a; c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
  }

  // Upgrade #4: Soft drifting rim-lit clouds
  function clouds(c, t, yBase, fillCol, rimCol, alpha = 0.35) {
    c.save(); c.globalAlpha *= alpha;
    for (let i = 0; i < 6; i++) {
      const span = W + 420;
      const cx = ((rnd(i + 20) * span - t * (10 + (i % 3) * 7)) % span + span) % span - 210;
      const cy = yBase + (i % 3) * 44;
      const rw = 110 + rnd(i + 40) * 120, rh = 24 + rnd(i + 60) * 22;
      c.fillStyle = rimCol;
      c.beginPath(); c.ellipse(cx, cy - 3, rw * 0.96, rh * 0.92, 0, 0, TAU); c.fill();
      c.fillStyle = fillCol;
      c.beginPath();
      c.ellipse(cx, cy, rw, rh, 0, 0, TAU);
      c.ellipse(cx - rw * 0.45, cy + 5, rw * 0.55, rh * 0.72, 0, 0, TAU);
      c.ellipse(cx + rw * 0.48, cy + 6, rw * 0.5, rh * 0.68, 0, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  // Upgrade #2: Multi-style architecture (modern spire, curved eaves, warm twinkling windows)
  function city(c, base, scroll, col, win, hs, t = 0) {
    const bw = 72;
    for (let i = -1; i < W / bw + 2; i++) {
      const k = i + Math.floor(scroll / bw);
      const x = i * bw - ((scroll % bw) + bw) % bw;
      const h = (65 + rnd(k) * 175) * hs;
      const top = base - h;
      c.fillStyle = col;
      c.fillRect(x, top, bw - 5, h + 2);
      // Varied roofline silhouettes (no plain flat rectangles!)
      const style = Math.abs(k) % 4;
      if (style === 0) {
        // Curved traditional tiled eave
        c.beginPath();
        c.moveTo(x - 6, top + 3); c.quadraticCurveTo(x + (bw - 5) / 2, top - 16, x + bw + 1, top + 3);
        c.closePath(); c.fill();
      } else if (style === 1) {
        // Modern antenna spire
        c.fillRect(x + (bw - 5) * 0.46, top - 24 * hs, 2.5, 24 * hs);
        if (Math.sin(t * 3 + k) > 0.2) { c.fillStyle = RED; c.fillRect(x + (bw - 5) * 0.46 - 1, top - 26 * hs, 4.5, 4.5); c.fillStyle = col; }
      } else if (style === 2) {
        // Stepped crown
        c.fillRect(x + 10, top - 12, bw - 25, 12);
      }
      // Twinkling warm/cool windows
      for (let j = 0; j < 10; j++) {
        if (rnd(k * 13 + j) > 0.6) {
          const flick = 0.55 + 0.45 * Math.sin(t * 1.4 + k * 2 + j);
          c.fillStyle = win;
          c.globalAlpha = flick;
          c.fillRect(x + 9 + (j % 3) * 18, top + 14 + Math.floor(j / 3) * 20, 6, 8);
        }
      }
      c.globalAlpha = 1;
    }
  }

  // Lantern-framed glowing wooden streetlamp sign (ZERO Chinese characters!)
  function lanternSign(c, x, y, a, t = 0) {
    c.save(); c.globalAlpha *= a;
    const sway = Math.sin(t * 1.8 + x) * 3;
    glow(c, x + sway, y + 26, 78, RED, 0.34);
    glow(c, x + sway, y + 66, 56, AMBER, 0.24);
    c.strokeStyle = '#3a2220'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x + sway, y + 12); c.stroke();
    // Double glowing red/amber lanterns
    c.fillStyle = RED; c.beginPath(); c.ellipse(x + sway, y + 26, 13, 17, 0, 0, TAU); c.fill();
    c.strokeStyle = AMBER; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = AMBER; c.beginPath(); c.ellipse(x + sway * 1.2, y + 62, 10, 13, 0, 0, TAU); c.fill();
    c.restore();
  }

  function anshun(c, y, col, t = 0) {
    const cx = W * 0.62, w = Math.min(430, W * 0.76);
    c.fillStyle = col; c.fillRect(cx - w / 2, y, w, 16);
    for (let i = 0; i < 3; i++) {
      const ax = cx - w / 3 + i * w / 3;
      c.save(); c.beginPath(); c.rect(ax - w / 6, y + 16, w / 3, 46);
      c.moveTo(ax + w * 0.12, y + 62); c.arc(ax, y + 62, w * 0.12, 0, Math.PI, true);
      c.fill('evenodd'); c.restore();
    }
    const roof = (x, yy, rw) => {
      c.beginPath(); c.moveTo(x - rw / 2 - 14, yy);
      c.quadraticCurveTo(x - rw / 3, yy - 6, x - rw / 4, yy - 24);
      c.lineTo(x + rw / 4, yy - 24);
      c.quadraticCurveTo(x + rw / 3, yy - 6, x + rw / 2 + 14, yy);
      c.fill();
      c.fillRect(x - rw / 2 + 8, yy, 4, y - yy);
      c.fillRect(x + rw / 2 - 12, yy, 4, y - yy);
    };
    roof(cx, y - 40, w * 0.3); roof(cx - w * 0.3, y - 26, w * 0.22); roof(cx + w * 0.3, y - 26, w * 0.22);
    for (let i = 0; i < 7; i++) glow(c, cx - w / 2 + w * (i + 0.5) / 7, y - 10, 18 + Math.sin(t * 2 + i) * 2, RED, 0.82);
  }

  // Upgrade #1: Volumetric streetlamp cones, drifting ground mist & soft bokeh
  function streetAtmosphere(c, y, t, warm = 0) {
    c.save();
    // Volumetric slanted light cones
    const lampCount = P ? 2 : 4;
    for (let i = 0; i < lampCount; i++) {
      const lx = (i + 0.55) * (W / lampCount);
      const topY = y - 230;
      c.strokeStyle = 'rgba(30,48,64,0.65)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(lx, y); c.lineTo(lx, topY); c.lineTo(lx + 18, topY); c.stroke();
      const cone = c.createLinearGradient(lx + 18, topY, lx + 18, y + 30);
      cone.addColorStop(0, warm > 0.4 ? 'rgba(255,220,145,0.22)' : 'rgba(210,234,255,0.14)');
      cone.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = cone;
      c.beginPath();
      c.moveTo(lx + 12, topY + 4); c.lineTo(lx + 24, topY + 4);
      c.lineTo(lx + 95, y + 25); c.lineTo(lx - 55, y + 25);
      c.closePath(); c.fill();
      glow(c, lx + 18, topY + 4, 28, warm > 0.4 ? AMBER : '#cde8ff', 0.65);
    }
    // Soft drifting mist ribbon along horizon
    const mist = c.createLinearGradient(0, y - 70, 0, y + 35);
    mist.addColorStop(0, 'rgba(180,210,235,0)');
    mist.addColorStop(0.55, warm > 0.4 ? 'rgba(255,220,175,0.11)' : 'rgba(155,195,225,0.09)');
    mist.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = mist; c.fillRect(0, y - 70, W, 105);
    // Floating soft bokeh orbs
    for (let i = 0; i < 14; i++) {
      const bx = ((rnd(i + 71) * W + t * (10 + (i % 3) * 6)) % (W + 80)) - 40;
      const by = H * 0.16 + rnd(i + 91) * (y - H * 0.18);
      const br = (12 + rnd(i + 111) * 26) * (1 + bass * 0.12);
      const col = i % 3 === 0 ? AMBER : (i % 3 === 1 ? RED : '#8ec5fc');
      glow(c, bx, by, br, col, 0.14);
    }
    c.restore();
  }

  // Upgrade #2: Shimmering horizontal water reflections
  function street(c, y, t, col) {
    c.fillStyle = col; c.fillRect(0, y, W, H - y);
    for (let i = 0; i < 24; i++) {
      const bx = rnd(i) * W, bw = 4 + rnd(i + 5) * 10;
      const colStr = i % 4 === 0 ? RED : (i % 3 === 0 ? AMBER : '#7fa6c4');
      const maxH = (H - y) * (0.42 + rnd(i + 9) * 0.55);
      c.fillStyle = colStr;
      for (let dy = 0; dy < maxH; dy += 7) {
        const shim = Math.sin(dy * 0.18 + t * 3.4 + i) * (2 + dy * 0.03);
        c.globalAlpha = (1 - dy / maxH) * 0.24;
        c.fillRect(bx + shim, y + dy, bw + dy * 0.06, 3.5);
      }
    }
    c.globalAlpha = 1;
  }

  function rail(c, y, col) {
    c.strokeStyle = col; c.lineWidth = 7;
    c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.moveTo(0, y + 74); c.lineTo(W, y + 74); c.stroke();
    c.lineWidth = 4; c.beginPath();
    for (let x = 20; x < W; x += 46) { c.moveTo(x, y); c.lineTo(x, y + 110); }
    c.stroke();
  }

  // Upgrade #3: Rain streaks + Ground splash rings
  function rain(c, t, a, n = 135, spdScale = 1, groundY = null) {
    if (a <= 0.01) return;
    c.save(); c.strokeStyle = '#bfd8ee'; c.lineCap = 'round';
    for (let d = 0; d < 2; d++) {
      c.globalAlpha = a * (d ? 0.5 : 0.22);
      c.lineWidth = d ? 1.4 : 0.8;
      const sp = (d ? 740 : 500) * spdScale, len = d ? 20 : 11;
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const y = ((rnd(i + d * 500) * H + t * sp) % (H + 40) + H + 40) % (H + 40) - 20;
        const x = ((rnd(i * 3 + d) * (W + 100) - t * 68 * spdScale) % (W + 100) + W + 100) % (W + 100) - 50;
        c.moveTo(x, y); c.lineTo(x - len * 0.1, y + len);
      }
      c.stroke();
    }
    if (groundY !== null) {
      c.lineWidth = 1.1;
      for (let i = 0; i < 22; i++) {
        const life = (t * (1.2 + rnd(i) * 0.9) * Math.max(0.15, spdScale) + rnd(i + 30)) % 1;
        const sx = rnd(i + 80) * W, sy = groundY + rnd(i + 95) * 42;
        c.globalAlpha = a * (1 - life) * 0.45;
        c.beginPath(); c.ellipse(sx, sy, 3 + life * 16, 1.2 + life * 4.2, 0, 0, TAU); c.stroke();
      }
    }
    c.restore();
  }

  // --- Upgrade #5: Expressive Silhouette Characters (2-Phase Wind + Dual Rim-Light + Ground Shadow) ---
  function ribbon(c, x, y, t, k = 1) {
    c.save(); c.translate(x, y); c.strokeStyle = AMBER; c.fillStyle = AMBER; c.lineCap = 'round';
    for (let r = 0; r < 2; r++) {
      let px = 0, py = 0;
      for (let i = 1; i <= 4; i++) {
        const wind = Math.sin(t * 3.8 + i * 0.9 + r * 2) + 0.4 * Math.sin(t * 7.2 + i * 1.4);
        const nx = px + (9 + r * 2) * k;
        const ny = py + ((r ? 8 : 4) + wind * 4.2) * k;
        c.lineWidth = (6 - i) * k;
        c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke();
        px = nx; py = ny;
      }
    }
    c.beginPath(); c.arc(0, 0, 3.5 * k, 0, TAU); c.fill();
    c.restore();
  }

  function person(c, x, y, s, o) {
    const { t = 0, walk = 0, girl = false, wet = 0, fill = '#0a1118', rim = '#bfe0ff', warmRim = AMBER, turn = 0, alpha = 1, armR = null, armL = null } = o;
    c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha *= alpha;
    // Soft ground contact shadow
    c.fillStyle = 'rgba(0,0,0,0.42)';
    c.beginPath(); c.ellipse(0, 2, 34, 7, 0, 0, TAU); c.fill();

    const bob = walk ? Math.abs(Math.sin(walk)) * 5 : Math.sin(t * 1.8) * 1.6;
    c.translate(0, -bob);
    c.fillStyle = fill; c.strokeStyle = rim; c.lineWidth = 1.6; c.lineJoin = 'round'; c.lineCap = 'round';
    const draw = () => { c.fill(); c.stroke(); };

    // Legs
    for (const d of [-1, 1]) {
      const lift = walk ? Math.max(0, Math.sin(walk) * d) * 20 : 0;
      c.beginPath();
      c.moveTo(d * 3, -125); c.lineTo(d * 27, -125);
      c.lineTo(d * (girl ? 17 : 22), -8 - lift); c.lineTo(d * (girl ? 24 : 30), -lift); c.lineTo(d * 7, -lift);
      c.closePath(); draw();
    }
    // Two-phase flowing coat hem
    const f = (Math.sin(t * 2.5 + (girl ? 1 : 0)) + 0.4 * Math.sin(t * 5.2 + (girl ? 2 : 0))) * 4.5;
    const sw = girl ? 34 : 47, hem = girl ? -92 : -82;
    c.beginPath();
    c.moveTo(-13, -250);
    c.bezierCurveTo(-sw, -246, -sw - 3, -230, -sw + 4, -200);
    c.bezierCurveTo(-sw + 12, -160, -34, -130, (girl ? -48 : -42) + f, hem);
    c.quadraticCurveTo(0, hem + 8, (girl ? 48 : 42) + f, hem);
    c.bezierCurveTo(34, -130, sw - 12, -160, sw - 4, -200);
    c.bezierCurveTo(sw + 3, -230, sw, -246, 13, -250);
    c.closePath(); draw();

    // Subtle warm right-side dual rim-light accent
    c.save(); c.strokeStyle = warmRim; c.globalAlpha *= 0.35; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(13, -250); c.bezierCurveTo(sw, -246, sw + 3, -230, sw - 4, -200); c.stroke();
    c.restore();

    // Arms
    for (const d of [-1, 1]) {
      const h = d > 0 ? armR : armL;
      const sx = d * (sw - 8), sy = -233;
      const hx = h ? h[0] : d * (sw + 4) + (walk ? Math.sin(walk) * d * 6 : 0);
      const hy = h ? h[1] : -145;
      const ex = (sx + hx) / 2 + d * 14, ey = (sy + hy) / 2 + (h ? 22 : 0);
      for (const [col, w] of [[rim, girl ? 15 : 19], [fill, girl ? 12 : 16]]) {
        c.strokeStyle = col; c.lineWidth = w;
        c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(ex, ey, hx, hy); c.stroke();
      }
      c.strokeStyle = rim; c.lineWidth = 1.5;
    }

    // Neck, head & two-phase flowing hair
    c.fillRect(-9, -262, 18, 16);
    c.save(); c.translate(turn * 9, -278); c.rotate(turn * 0.12);
    c.beginPath(); c.ellipse(0, 0, 21, 25, 0, 0, TAU); draw();
    if (Math.abs(turn) > 0.2) {
      c.beginPath(); c.moveTo(turn * 18, -6); c.lineTo(turn * 28, 4); c.lineTo(turn * 17, 8); c.fill(); c.stroke();
    }
    const h = (Math.sin(t * 2.8) + 0.4 * Math.sin(t * 5.6)) * 4.5 + (walk ? 7 : 0);
    c.beginPath();
    if (girl) {
      c.moveTo(-23, -4); c.bezierCurveTo(-24, -36, 24, -36, 23, -4);
      c.quadraticCurveTo(27, 22, 33 + h, 38); c.quadraticCurveTo(8, 30, 0, 36);
      c.quadraticCurveTo(-18, 30, -30 + h * 0.6, 40); c.quadraticCurveTo(-26, 18, -23, -4);
    } else {
      c.moveTo(-22, 2); c.bezierCurveTo(-27, -34, 14, -42, 23, -16);
      c.quadraticCurveTo(28 + h * 0.5, -12, 25 + h * 0.4, -6); c.lineTo(22, 8); c.quadraticCurveTo(0, 18, -22, 2);
    }
    draw();
    if (girl) {
      c.strokeStyle = AMBER; c.lineWidth = 5;
      c.beginPath(); c.moveTo(-20, -14); c.quadraticCurveTo(0, -24, 21, -14); c.stroke();
      ribbon(c, 21, -14, t, 0.8);
    }
    c.restore();

    // Wet left shoulder sheen & sliding droplets
    if (wet > 0) {
      c.save(); c.globalAlpha *= wet;
      c.beginPath(); c.moveTo(-14, -249); c.bezierCurveTo(-sw, -245, -sw - 2, -228, -sw + 5, -196);
      c.quadraticCurveTo(-30, -188, -12, -214); c.closePath();
      c.fillStyle = '#2f6d99'; c.fill();
      c.strokeStyle = '#d8f1ff'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(-16, -248); c.bezierCurveTo(-sw, -245, -sw - 2, -228, -sw + 5, -198); c.stroke();
      c.fillStyle = '#d8f1ff';
      for (let i = 0; i < 5; i++) {
        const k = (t * 0.9 + rnd(i)) % 1;
        c.beginPath(); c.arc(-sw + 5 + rnd(i + 3) * 22, -238 + k * 75, 1.8, 0, TAU); c.fill();
      }
      c.restore();
    }
    c.restore();
  }

  // Upgrade #3: Transparent umbrella with bouncing rain micro-splashes + dual-tone sheen
  function umbrella(c, hx, hy, s, ang, open, t, o = {}) {
    c.save(); c.translate(hx, hy); c.scale(s, s); c.rotate(ang); c.lineCap = 'round';
    c.strokeStyle = '#d6eaff'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, 22); c.lineTo(0, -200); c.stroke();
    const R = lerp(13, 118, open), base = lerp(-55, -150, open), top = -212;
    const cg = c.createLinearGradient(-R, top, R, base);
    cg.addColorStop(0, 'rgba(180,225,255,0.22)');
    cg.addColorStop(0.5, 'rgba(200,230,255,0.14)');
    cg.addColorStop(1, 'rgba(242,184,75,0.14)');
    c.fillStyle = cg; c.strokeStyle = '#e4f3ff'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(-R, base);
    c.bezierCurveTo(-R * 0.9, top + 6, -R * 0.4, top, 0, top);
    c.bezierCurveTo(R * 0.4, top, R * 0.9, top + 6, R, base);
    for (let i = 4; i >= 0; i--) {
      const a = -R + i * R * 0.4;
      c.quadraticCurveTo(a + R * 0.2, base - 12 * open, a, base);
    }
    c.fill(); c.stroke();
    c.globalAlpha *= 0.55; c.lineWidth = 1;
    for (const k of [-0.6, -0.2, 0.2, 0.6]) {
      c.beginPath(); c.moveTo(0, top); c.quadraticCurveTo(R * k, top + 14, R * k, base - 4); c.stroke();
    }
    c.globalAlpha = 0.9; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-R * 0.68, base - 18 * open); c.quadraticCurveTo(-R * 0.5, top + 14, -R * 0.1, top + 7); c.stroke();
    c.globalAlpha = 1;
    // Bouncing micro-splashes along top dome when open in rain!
    if (open > 0.7 && o.rainHit !== false) {
      c.fillStyle = 'rgba(225,244,255,0.82)';
      for (let i = 0; i < 7; i++) {
        const u = (i + 0.5) / 7;
        const bx = lerp(-R * 0.8, R * 0.8, u);
        const by = top + Math.pow((u - 0.5) * 2, 2) * (base - top) * 0.72;
        const jump = Math.abs(Math.sin(t * 7.5 + i * 2.1)) * 9;
        c.beginPath(); c.arc(bx, by - jump - 2, 1.7, 0, TAU); c.fill();
      }
    }
    if (o.drip) {
      for (let i = 0; i < 7; i++) {
        const k = (t * 1.3 + i / 7) % 1;
        c.fillStyle = '#d8f1ff';
        c.beginPath(); c.ellipse(-R + 3 + rnd(i) * 8, base + k * k * 95, 2, 3.8, -ang, 0, TAU); c.fill();
      }
    }
    if (o.ghost > 0) {
      c.globalAlpha = o.ghost; glow(c, R * 0.42, base - 30, 40, AMBER, 0.6 * o.ghost);
      c.fillStyle = AMBER; c.beginPath(); c.arc(R * 0.42, base - 38, 11, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(R * 0.42 - 13, base - 38); c.quadraticCurveTo(R * 0.42 - 16, base - 14, R * 0.42 - 20, base - 12);
      c.lineTo(R * 0.42 + 20, base - 12); c.quadraticCurveTo(R * 0.42 + 15, base - 22, R * 0.42 + 13, base - 38); c.fill();
      c.beginPath(); c.ellipse(R * 0.42, base - 6, 24, 9, 0, Math.PI, 0); c.fill();
      c.globalAlpha = 1;
    }
    if (o.ribbon) ribbon(c, 0, -12, t);
    c.restore();
  }

  function hero(c, x, y, s, o) {
    const { t, tilt = 0, open = 0, wet = 0 } = o;
    const hx = lerp(52, 28, open), hy = lerp(-140, -190, open);
    person(c, x, y, s, { ...o, armR: [hx, hy] });
    umbrella(c, x + hx * s, y + hy * s, s, open ? tilt : 0.06, open, t, { ribbon: true, drip: open > 0.9 && wet > 0, ghost: o.ghost || 0, rainHit: o.rainHit });
  }

  function lock(c, cx, cy, k, shut, rust = 0, crack = 0) {
    c.save(); c.translate(cx, cy); c.scale(k, k); c.lineCap = 'round';
    c.strokeStyle = mix('#b8894a', '#6e4526', rust); c.lineWidth = 13;
    c.save(); c.translate(0, lerp(-30, 0, shut));
    c.beginPath(); c.moveTo(-30, 24); c.lineTo(-30, -18); c.arc(0, -18, 30, Math.PI, 0); c.lineTo(30, lerp(-6, 24, shut)); c.stroke();
    c.restore();
    const q = c.createLinearGradient(-48, 0, 48, 80);
    q.addColorStop(0, mix('#d2a45c', '#7a4d2a', rust));
    q.addColorStop(0.5, mix('#8a6330', '#54331b', rust));
    q.addColorStop(1, '#3b2614');
    c.fillStyle = q; c.beginPath(); c.roundRect(-48, 8, 96, 82, 12); c.fill();
    c.strokeStyle = '#f1d49c'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#21170c'; c.beginPath(); c.arc(0, 40, 8, 0, TAU); c.fill(); c.fillRect(-3, 44, 6, 20);
    if (rust > 0) {
      for (let i = 0; i < Math.floor(14 * rust); i++) {
        c.fillStyle = `rgba(92,46,20,${0.35 + rnd(i) * 0.45})`;
        c.beginPath(); c.arc(-38 + rnd(i + 3) * 76, 14 + rnd(i + 9) * 68, 3 + rnd(i + 1) * 5, 0, TAU); c.fill();
      }
    }
    if (crack > 0) {
      c.strokeStyle = `rgba(255,244,200,${crack})`; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(-4, 8); c.lineTo(6, 30); c.lineTo(-8, 52); c.lineTo(4, 78); c.stroke();
      glow(c, 0, 44, 70 * crack, AMBER, 0.55 * crack);
    }
    c.restore();
  }

  function key(c, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k);
    glow(c, 14, 0, 46, AMBER, 0.48);
    c.strokeStyle = '#f5cb78'; c.lineWidth = 6.5; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.moveTo(12, 0); c.lineTo(54, 0);
    c.moveTo(40, 0); c.lineTo(40, 12); c.moveTo(52, 0); c.lineTo(52, 10); c.stroke();
    c.restore();
  }

  function hand(c, x, y, k, fist) {
    c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = 'round'; c.lineJoin = 'round';
    const part = (w, pts) => {
      for (const [col, lw] of [['#bfe0ff', w + 3], ['#0a1118', w]]) {
        c.strokeStyle = col; c.lineWidth = lw;
        c.beginPath(); c.moveTo(pts[0], pts[1]); c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); c.stroke();
      }
    };
    part(84, [110, 300, 60, 160, 20, 60]);
    for (let i = 0; i < 4; i++) {
      const bx = -18 + i * 22;
      part(21, [bx, 60, lerp(bx - 34, bx - 8, fist), lerp(10, 0, fist), lerp(bx - 48, bx - 12, fist), lerp(-34, 48, fist)]);
    }
    part(26, [34, 90, lerp(-30, -55, fist), 90, lerp(-50, -16, fist), lerp(30, 56, fist)]);
    c.restore();
  }

  const GY = () => H * (P ? 0.9 : 0.93);
  const MX = () => P ? W * 0.43 : W * 0.31;
  const MS = () => P ? 1.12 : 1.15;

  // === 20 AUDIO-LOCKED SCENES ===
  function s1(c, t) { // 0.0 – 5.3: Frozen moon/sun, racing city streaks, motionless hero
    sky(c, '#0B141C', '#2b4154');
    clouds(c, t, H * 0.22, '#172736', '#4c6d85', 0.35);
    const sy = H * 0.45 - t * 0.4;
    glow(c, W * 0.74, sy, 140, '#c9d6df', 0.38);
    c.fillStyle = '#aebdc8'; c.beginPath(); c.arc(W * 0.74, sy, 34, 0, TAU); c.fill();
    city(c, H * 0.66, 40, '#1b2d3d', '#587892', 1.15, t);
    city(c, H * 0.72, 300, '#122231', '#88a7be', 0.8, t);
    lanternSign(c, W * (P ? 0.82 : 0.56), H * 0.45, 0.9, t);
    c.fillStyle = '#09121a'; c.fillRect(0, H * 0.72, W, H);
    for (let i = 0; i < 32; i++) {
      const d = i % 2 ? 1 : -1, y = H * 0.74 + (i % 6) * H * 0.026;
      const x = ((rnd(i) * W * 2 + d * t * (850 + rnd(i + 1) * 650)) % (W + 400) + W + 400) % (W + 400) - 200;
      const q = c.createLinearGradient(x, 0, x - d * 150, 0);
      const col = d > 0 ? '#eaf4ff' : RED;
      q.addColorStop(0, col); q.addColorStop(1, col + '00');
      c.strokeStyle = q; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - d * 150, y); c.stroke();
    }
    const x = MX(), y = GY(), s = MS();
    c.fillStyle = '#0c1721'; c.fillRect(0, y, W, H - y);
    hero(c, x, y, s, { t, open: 0, rainHit: false });
    rail(c, y - 150 * s, '#1f374a');
  }

  function s2(c, t) { // 5.3 – 8.2: Hear name, open & tilt umbrella, amber ghost on dome
    sky(c, '#0B141C', '#1d3244'); city(c, H * 0.7, 90, '#132230', '#4d6c85', 1.2, t);
    lanternSign(c, W * 0.86, H * 0.22, 0.85, t);
    const y = GY(), s = MS(), x = MX();
    street(c, y - 35, t, '#0b1620');
    streetAtmosphere(c, y - 35, t, 0);
    const open = ease(seg(t, 5.9, 6.7)), tilt = ease(seg(t, 6.5, 7.5)) * 0.39, turn = ease(seg(t, 5.6, 6.1)) * (1 - seg(t, 7.0, 7.6));
    const u = seg(t, 5.3, 8.2);
    for (let i = 0; i < 2; i++) person(c, lerp(-180, W + 160, u) + i * 78, y - 22, s * 0.85, { t: t + i, walk: t * 7 + i * 2, fill: '#16273a', rim: '#5c7d99', alpha: 0.82 });
    hero(c, x, y, s, { t, open, tilt, turn, wet: seg(t, 7.0, 8.1), ghost: seg(t, 6.8, 7.4) * (1 - seg(t, 7.9, 8.2)) * 0.88 });
    rain(c, t, seg(t, 5.3, 6.1), 135, 1, y - 26);
  }

  function s3(c, t) { // 8.2 – 15.1: Bustling colorful crosswalk vs lone monochrome isolation
    sky(c, '#1a1330', '#3b2140'); city(c, H * 0.62, 200, '#1c1a35', '#d98b5a', 1.2, t);
    lanternSign(c, W * 0.1, H * 0.2, 0.9, t); lanternSign(c, W * 0.9, H * 0.26, 0.9, t);
    const y = GY(), s = MS(), x = MX();
    for (let i = 0; i < 9; i++) {
      const lx = (i + 0.5) * W / 9;
      c.fillStyle = RED; glow(c, lx, H * 0.17 + Math.sin(i) * 8, 34, '#ff5a3c', 0.7);
      c.beginPath(); c.ellipse(lx, H * 0.17 + Math.sin(i) * 8, 11, 14, 0, 0, TAU); c.fill();
    }
    street(c, y - 60, t, '#170f22');
    streetAtmosphere(c, y - 60, t, 0.35);
    c.fillStyle = 'rgba(230,230,240,.16)'; for (let i = -2; i < 14; i++) c.fillRect(i * W / 11, y - 18, W / 22, 26);
    const cols = ['#d93829', AMBER, '#2aa6a0', '#a457c9', '#e2688f', '#3f7ee0'];
    const r = lerp(0, 260 * s, ease(seg(t, 10.6, 12.2)));
    const crowd = (front) => {
      for (let i = front ? 1 : 0; i < 12; i += 2) {
        const d = i % 4 < 2 ? 1 : -1, sp = 230 + rnd(i) * 190;
        const px = ((rnd(i + 7) * W * 1.5 + d * t * sp) % (W + 300) + W + 300) % (W + 300) - 150;
        const grey = clamp(1 - (Math.abs(px - x) - r * 0.55) / (r * 0.5 || 1)) * (r > 0);
        for (let k = 2; k >= 0; k--) person(c, px - d * k * 22, y + (front ? 22 : -48), s * (front ? 0.95 : 0.74), { t: t + i, walk: t * 9 + i, fill: mix(cols[i % 6], '#1c2c3a', grey), rim: mix('#ffd9c4', '#49657b', grey), alpha: k ? 0.16 : 0.9 });
      }
    };
    crowd(false);
    c.save(); const q = c.createRadialGradient(x, y - 180 * s, r * 0.35, x, y - 180 * s, r + 1);
    q.addColorStop(0, 'rgba(22,40,56,.92)'); q.addColorStop(1, 'rgba(22,40,56,0)');
    c.fillStyle = q; c.fillRect(0, 0, W, H); c.restore();
    hero(c, x, y, s, { t, open: 1, tilt: 0.39, wet: 1 });
    rain(c, t, 0.8, 135, 1, y - 35);
    c.save(); c.globalAlpha = 0.24; crowd(true); c.restore();
  }

  function s4(c, t) { // 15.1 – 18.6: Snap padlock shut RIGHT on "khóa chặt" (15.8s) + hold key!
    sky(c, '#0B141C', '#162635'); anshun(c, H * 0.3, '#13212e', t); street(c, H * 0.76, t, '#08121a');
    const cx = W * 0.44, cy = H * (P ? 0.52 : 0.48), k = P ? 1.3 : 1.45;
    const shut = ease(seg(t, 15.7, 16.0)), fist = ease(seg(t, 17.2, 18.0));
    c.save(); c.translate(Math.sin(t * 90) * 3 * (t > 15.95 && t < 16.25), 0);
    rail(c, cy - 14 * k, '#2c485f');
    lock(c, cx, cy, k, shut);
    if (t < 16.8) {
      const a = seg(t, 15.1, 15.65), b = seg(t, 16.25, 16.8);
      hand(c, cx + 30 * k, cy + lerp(300, 72, ease(a)) * k + b * 220, k, 0.75);
    } else {
      const up = ease(seg(t, 16.8, 17.3)), hy = cy + lerp(340, 128, up) * k;
      hand(c, cx + 10 * k, hy, k, fist);
      key(c, cx + lerp(-24, -46, fist) * k, hy + lerp(44, 58, fist) * k, k * 1.05);
    }
    c.restore();
    const fl = t >= 15.95 ? 1 - seg(t, 15.95, 16.6) : 0;
    if (fl > 0) glow(c, cx, cy + 20, 260 * (1.2 - fl), '#e8f6ff', fl);
    c.save(); c.globalAlpha = 0.4 * seg(t, 15.9, 17.1); c.fillStyle = '#000'; c.translate(W / 2, H / 2); c.rotate(0.18);
    for (let x = -W; x < W; x += 115) c.fillRect(x, -H, 32, H * 2); c.restore();
    rain(c, t, 0.75, 130, 1, H * 0.78);
  }

  function s5(c, t) { // 18.6 – 22.3: Amber ribbon glows into warm memory wash
    sky(c, '#0B141C', '#162635'); anshun(c, H * 0.48, '#14222f', t);
    const y = GY(), s = MS(), x = MX(); street(c, y - 35, t, '#08121a');
    streetAtmosphere(c, y - 35, t, 0.25);
    const k = ease(seg(t, 18.6, 22.3));
    hero(c, x, y, s, { t, open: 1, tilt: 0.39, wet: 1 });
    rail(c, y - 150 * s, '#1f374a'); rain(c, t, 0.8, 130, 1, y - 26);
    const rx = x + (28 + Math.sin(0.39) * -12) * s, ry = y - (190 + 11) * s;
    glow(c, rx, ry, 60 + k * k * Math.max(W, H) * 1.5, AMBER, 0.15 + k * 0.85);
    c.fillStyle = `rgba(255,232,188,${seg(t, 21.5, 22.3)})`; c.fillRect(0, 0, W, H);
  }

  function s6(c, t) { // 22.3 – 29.0: Warm amber first-rain memory (aligned to "Sâu trong vô thức")
    sky(c, '#5a3a38', '#d99a5b');
    clouds(c, t, H * 0.24, '#b87654', '#ffe2b0', 0.48);
    glow(c, W * 0.75, H * 0.3, 320, '#ffe3ae', 0.7);
    city(c, H * 0.7, t * 28, '#7a4a3a', '#ffd690', 1, t);
    const y = GY(), s = MS() * 0.96;
    c.fillStyle = '#4a2d2a'; c.fillRect(0, y - 45, W, H);
    c.fillStyle = 'rgba(255,225,180,.35)'; for (let i = 0; i < 9; i++) c.fillRect(W * 0.08, y - 40 + i * i * 2.2, W * 0.84, 3 + i * 1.3);
    const take = ease(seg(t, 23.4, 24.4)), push = ease(seg(t, 25.4, 26.0)) * (1 - ease(seg(t, 26.3, 27.1)));
    const run = t < 27.6 ? t * 9.5 : 0;
    const x = (P ? W * 0.34 : W * 0.28) + seg(t, 22.3, 29) * W * 0.07, gx = x + (P ? 105 : 116) * s;
    const tilt = lerp(0.1, lerp(0.39, 0.03, push), take);
    const R = { fill: '#33201f', rim: '#ffd99a' };
    const mine = 1 - take, hHer = [-46, -188], hHim = [28, -190];
    const hx = lerp(gx + hHer[0] * s, x + hHim[0] * s, take), hy = y + lerp(hHer[1], hHim[1], take) * s;
    person(c, gx, y, s * 0.94, { t, walk: run, girl: true, ...R, armL: mine > 0.5 ? [-65, -165] : null, armR: mine > 0.5 ? hHer : null });
    person(c, x, y, s, { t, walk: run, ...R, armR: take > 0.5 ? hHim : [60, -170], wet: seg(t, 24.0, 25.2) });
    umbrella(c, hx, hy, s, tilt, 1, t, { drip: take > 0.9, ribbon: true });
    rain(c, t, 0.55, 110, 1, y - 35);
    c.fillStyle = `rgba(255,232,188,${1 - seg(t, 22.3, 23.1)})`; c.fillRect(0, 0, W, H);
  }

  function s7(c, t) { // 29.0 – 36.0: Thành Đô đổi thay & hàng cây thu thưa dần
    const p = seg(t, 29, 36.0);
    sky(c, mix('#2b2038', '#141e30', p), mix('#a85d4c', '#2a3d52', p));
    clouds(c, t, H * 0.24, mix('#59374a', '#1b2a3e', p), '#f2b880', 0.4 * (1 - p * 0.4));
    city(c, H * 0.72, 120 + t * 18, mix('#2c1d30', '#132230', p), '#d99a55', 0.65 + p * 0.65, t);
    const y = GY(), s = MS(), x = MX(); street(c, y - 35, t, '#0b1620');
    streetAtmosphere(c, y - 35, t, 0.45 * (1 - p));
    const cam = (t - 29) * 110;
    for (let i = 0; i < 14; i++) {
      const tx = i * 165 + i * i * 16 - cam;
      if (tx < -100 || tx > W + 120) continue;
      c.strokeStyle = '#0e1722'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(tx, y - 24); c.lineTo(tx, y - 210);
      c.moveTo(tx, y - 130); c.lineTo(tx - 38, y - 175);
      c.moveTo(tx, y - 150); c.lineTo(tx + 34, y - 190); c.stroke();
    }
    for (let i = 0; i < 24; i++) {
      const lx = ((rnd(i) * W - t * (55 + rnd(i + 2) * 45)) % W + W) % W;
      const ly = ((rnd(i + 5) * H + t * (28 + rnd(i + 3) * 35)) % (H * 0.85));
      c.fillStyle = i % 2 ? '#e07a38' : AMBER; c.globalAlpha = 0.72;
      c.beginPath(); c.ellipse(lx, ly, 5, 2.5, t * 2 + i, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    hero(c, x, y, s, { t, open: 1, tilt: 0.39, wet: 0.6, rainHit: false });
  }

  function s8(c, t) { // 36.0 – 42.8: Hoàng hôn tắt -> đêm mưa giăng kín lối
    const p = ease(seg(t, 36.0, 40.0));
    sky(c, mix('#2a1d35', '#09121c', p), mix('#d47c52', '#17283a', p));
    clouds(c, t, H * 0.25, '#1a2436', '#f2a872', 0.38 * (1 - p * 0.5));
    const sy = lerp(H * 0.56, H * 0.78, p);
    glow(c, W * 0.65, sy, 160, '#f5a264', 0.6 * (1 - p));
    city(c, H * 0.72, 240 + t * 22, '#0f1c29', '#e2a65a', 1.15, t);
    lanternSign(c, W * 0.84, H * 0.24, 0.4 + p * 0.6, t);
    const y = GY(), s = MS(), x = MX(); street(c, y - 35, t, '#0a141e');
    streetAtmosphere(c, y - 35, t, 0.2);
    hero(c, x, y, s, { t, walk: t * 5.2, open: 1, tilt: 0.39, wet: 1 });
    rain(c, t, 0.3 + p * 0.68, 135, 1, y - 28);
  }

  function s9(c, t) { // 42.8 – 56.3: Sân ga Thành Đô + tàu chạy ("hợp rồi lại tan" 48.5s) + vé THÀNH ĐÔ
    sky(c, '#0B141C', '#18293a'); city(c, H * 0.68, 400, '#101d2b', '#4d6c85', 1.0, t);
    const y = GY(), s = MS() * 0.96;
    street(c, y - 45, t, '#0a141d');
    streetAtmosphere(c, y - 45, t, 0.15);
    const tx = lerp(-W * 0.6, W * 0.08, ease(seg(t, 42.8, 46.5)));
    c.fillStyle = '#0e1924'; c.strokeStyle = '#3c5a72'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(tx, y - 280, W * 0.85, 220, 12); c.fill(); c.stroke();
    for (let i = 0; i < 6; i++) {
      c.fillStyle = 'rgba(242,196,110,0.45)';
      c.fillRect(tx + 40 + i * 130, y - 230, 86, 68);
    }
    if (t < 49.0) {
      const fadeG = 1 - seg(t, 48.0, 49.0);
      person(c, MX() + 115 * s, y - 16, s * 0.92, { t, girl: true, alpha: fadeG, rim: '#ffd99a' });
    }
    hero(c, MX(), y, s, { t, open: 1, tilt: 0.39, wet: 1 });
    // Train headlight sweep right on "chuyện hợp rồi lại tan" (48.4–50.2s)
    if (t > 48.4 && t < 50.2) {
      const sw = seg(t, 48.4, 50.2);
      const sx = lerp(-240, W + 240, sw);
      const q = c.createLinearGradient(sx - 200, 0, sx + 200, 0);
      q.addColorStop(0, 'rgba(255,250,235,0)'); q.addColorStop(0.5, `rgba(255,250,235,${(1 - sw) * 0.85})`); q.addColorStop(1, 'rgba(255,250,235,0)');
      c.fillStyle = q; c.fillRect(sx - 200, 0, 400, H);
    }
    // Vietnamese ticket — ZERO Chinese characters!
    if (t > 50.0) {
      const ta = seg(t, 50.0, 51.0) * (1 - seg(t, 55.2, 56.3));
      c.save(); c.globalAlpha = ta; c.translate(W * 0.72, H * 0.68); c.rotate(-0.08);
      c.fillStyle = '#e8dcc0'; c.beginPath(); c.roundRect(-78, -34, 156, 68, 6); c.fill();
      c.strokeStyle = 'rgba(60,42,22,0.35)'; c.setLineDash([4, 4]);
      c.beginPath(); c.moveTo(-78, -8); c.lineTo(78, -8); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#3c2a16'; c.font = '700 17px "Be Vietnam Pro", sans-serif'; c.textAlign = 'center';
      c.fillText('THÀNH ĐÔ · 02:17', 0, 14); c.restore();
    }
    rain(c, t, 0.75, 130, 1, y - 35);
  }

  function s10(c, t) { // 56.3 – 70.0: Hook 1A bustling crosswalk + brief short-haired passerby
    s3(c, t);
    const y = GY(), s = MS();
    const gx = lerp(W + 80, -120, seg(t, 60.0, 68.0));
    person(c, gx, y - 14, s * 0.9, { t, walk: t * 8, girl: true, rim: '#ffd99a', alpha: 0.78 });
  }

  function s11(c, t) { // 70.0 – 82.8: Hook 1B rusted padlock trembling on 808
    sky(c, '#081018', '#142333'); anshun(c, H * 0.32, '#101d29', t); street(c, H * 0.78, t, '#071018');
    const cx = W * 0.44, cy = H * 0.5, k = P ? 1.4 : 1.65;
    const rust = ease(seg(t, 70.0, 81.5));
    c.save(); c.translate(Math.sin(t * 70) * bass * 6, Math.cos(t * 60) * bass * 4);
    rail(c, cy - 14 * k, '#253d52');
    lock(c, cx, cy, k, 1, rust, 0);
    c.restore();
    rain(c, t, 0.85, 130, 1, H * 0.8);
  }

  function s12(c, t) { // 82.8 – 98.5: 15.7s Piano Solo + Rain on Jinjiang River + REAL THUNDER FLASH at 97.2s!
    const thunder = t >= 97.1 && t < 97.8 ? (1 - seg(t, 97.1, 97.8)) : 0;
    sky(c, mix('#071018', '#2a3d52', thunder * 0.7), mix('#132436', '#6b8aa6', thunder * 0.6));
    clouds(c, t, H * 0.18, '#0f1c29', '#3b5770', 0.4);
    anshun(c, H * 0.36, '#0e1b26', t);
    const wy = H * 0.62;
    street(c, wy, t, '#08131d');
    const x = MX(), s = MS() * 0.92;
    // Slow meditative piano reflection; nudges umbrella slightly at 95.5s, thunder shatters reflection at 97.2s!
    const nudge = Math.sin(seg(t, 95.2, 97.0) * Math.PI) * 0.22;
    const tilt = 0.39 - nudge;
    hero(c, x, wy + 12, s, { t, open: 1, tilt, wet: 1 });
    c.save(); c.globalAlpha = 0.44; c.translate(0, wy * 2 + 24); c.scale(1, -0.82);
    hero(c, x, wy + 12, s, { t, open: 1, tilt, wet: 0, rainHit: false });
    c.restore();
    // Poetic slow rain during piano solo, accelerating on thunder crack at 97.2s
    const rSpd = t < 97.1 ? lerp(0.55, 0.14, ease(seg(t, 92.0, 96.8))) : 1.35;
    rain(c, t, 0.85, 130, rSpd, wy + 25);
    if (t >= 97.1) {
      const rp = seg(t, 97.1, 98.5);
      for (let i = 0; i < 3; i++) {
        const rr = rp * 300 - i * 48;
        if (rr <= 0) continue;
        c.strokeStyle = `rgba(215,240,255,${(1 - rp) * 0.85})`; c.lineWidth = 2.6 - i * 0.6;
        c.beginPath(); c.ellipse(x + 60, wy + 95, rr, rr * 0.3, 0, 0, TAU); c.stroke();
      }
    }
    if (thunder > 0.05) {
      c.fillStyle = `rgba(225,242,255,${thunder * 0.28})`;
      c.fillRect(0, 0, W, H);
    }
  }

  function s13(c, t) { // 98.5 – 107.2: Verse 2A Chengdu warm tea-house with friends (EXACT vocal start!)
    sky(c, '#0c141d', '#1c2530'); city(c, H * 0.68, 520, '#121d28', '#d99a55', 1.0, t);
    const y = GY(), s = MS() * 0.96, x = MX();
    glow(c, x - 40, y - 260 * s, 220, AMBER, 0.45);
    lanternSign(c, x - 42, y - 310 * s, 0.95, t);
    street(c, y - 35, t, '#0b141c');
    streetAtmosphere(c, y - 35, t, 0.5);
    person(c, x - 95 * s, y - 10, s * 0.88, { t: t + 1, fill: '#151f2b', rim: '#f0c67d', alpha: 0.78 });
    person(c, x + 98 * s, y - 10, s * 0.88, { t: t + 2, fill: '#151f2b', rim: '#f0c67d', alpha: 0.78 });
    hero(c, x, y, s, { t, open: 0, wet: 0.35, rainHit: false });
    rain(c, t, 0.65, 120, 1, y - 28);
  }

  function s14(c, t) { // 107.2 – 111.2: "Nặng hơn cả yêu là THƯƠNG" (golden ripple right on 108.4s!)
    sky(c, '#291c22', '#704938'); glow(c, W * 0.4, H * 0.45, 290, AMBER, 0.48);
    const y = GY(), s = MS() * 0.98, x = MX();
    street(c, y - 35, t, '#1d1418');
    person(c, x + 95 * s, y + 18, s * 0.88, { t, girl: true, fill: '#26181a', rim: '#ffd99a' });
    hero(c, x, y, s, { t, open: 1, tilt: 0.42, wet: 1, fill: '#211518', rim: '#ffd99a' });
    rain(c, t, 0.55, 110, 0.25, y - 25);
    const rp = seg(t, 108.3, 111.0);
    if (rp > 0) {
      c.strokeStyle = `rgba(242,184,75,${(1 - rp) * 0.92})`; c.lineWidth = 3;
      c.beginPath(); c.ellipse(x + 20, y - 8, rp * 360, rp * 88, 0, 0, TAU); c.stroke();
    }
  }

  function s15(c, t) { // 111.2 – 124.8: Hook 2A Dutch Angle turbulence
    c.save();
    c.translate(W / 2, H / 2); c.rotate(0.058 + Math.sin(t * 2) * 0.01); c.translate(-W / 2, -H / 2);
    s3(c, t);
    rain(c, t, 0.95, 150, 1.35);
    glow(c, W * 0.82, H * 0.28, 70, RED, 0.72 + bass * 0.28);
    c.fillStyle = RED; c.beginPath(); c.arc(W * 0.82, H * 0.28, 12, 0, TAU); c.fill();
    c.restore();
  }

  function s16(c, t) { // 124.8 – 140.1: Hook 2B cracked padlock glowing amber inside
    sky(c, '#070d14', '#131d2b'); anshun(c, H * 0.32, '#0d1824', t); street(c, H * 0.78, t, '#060c12');
    const cx = W * 0.44, cy = H * 0.5, k = P ? 1.45 : 1.7;
    const crack = ease(seg(t, 126.0, 136.5));
    c.save(); c.translate(Math.sin(t * 85) * bass * 8, Math.cos(t * 75) * bass * 6);
    rail(c, cy - 14 * k, '#223647');
    lock(c, cx, cy, k, 1, 0.9, crack);
    c.restore();
    rain(c, t, 0.95, 145, 1.2, H * 0.8);
  }

  function s17(c, t) { // 140.1 – 152.6: Bridge A red crosswalk -> straighten umbrella at 148.8s!
    sky(c, '#0B141C', '#1b2d3e'); city(c, H * 0.65, 620, '#12212f', '#52738c', 1.1, t);
    const y = GY(), s = MS(), x = MX(); street(c, y - 45, t, '#0a141d');
    streetAtmosphere(c, y - 45, t, 0.2);
    glow(c, W * 0.52, H * 0.24, 58, RED, 0.85);
    c.fillStyle = RED; c.beginPath(); c.arc(W * 0.52, H * 0.24, 10, 0, TAU); c.fill();
    const coupleAlpha = 1 - seg(t, 147.2, 148.6);
    if (coupleAlpha > 0.02) {
      const rx = W * 0.74, ry = y - 48, rs = s * 0.78;
      person(c, rx + 62 * rs, ry, rs * 0.94, { t, girl: true, rim: '#ffd99a', alpha: coupleAlpha });
      hero(c, rx, ry, rs, { t, open: 1, tilt: 0.36, wet: 0, rim: '#bfe0ff', alpha: coupleAlpha });
    }
    if (t > 145.5 && t < 149.4) {
      for (let i = 0; i < 6; i++) {
        const cx = ((t * 1100 + i * 310) % (W + 400)) - 200;
        const q = c.createLinearGradient(cx, 0, cx - 220, 0);
        q.addColorStop(0, i % 2 ? '#fff4d6' : RED); q.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = q; c.fillRect(cx - 220, y - 65 + (i % 3) * 16, 220, 4);
      }
    }
    const straighten = ease(seg(t, 148.8, 151.6));
    hero(c, x, y, s, { t, open: 1, tilt: lerp(0.39, 0, straighten), wet: 1 - straighten * 0.4 });
    if (t > 148.0 && t < 151.6) {
      const kp = seg(t, 148.0, 150.4);
      key(c, x + 48 * s, lerp(y - 110 * s, y - 10, ease(kp)), 0.75);
    }
    rain(c, t, 0.75, 130, 1, y - 35);
  }

  function s18(c, t) { // 152.6 – 166.0: Bridge B sunset clouds reflected in puddle -> green light at 161.5s!
    const green = t >= 161.5;
    sky(c, mix('#121e30', '#1a2c3e', seg(t, 152.6, 166)), mix('#2b3b4e', '#594b58', seg(t, 152.6, 166)));
    clouds(c, t, H * 0.22, '#4d3c52', '#f5b884', 0.52);
    city(c, H * 0.65, 640, '#162433', '#7f9cb2', 1.1, t);
    const y = GY(), s = MS(), x = MX(); street(c, y - 45, t, '#0c1620');
    const sigCol = green ? '#34d399' : RED;
    glow(c, W * 0.52, H * 0.24, 58, sigCol, 0.85);
    c.fillStyle = sigCol; c.beginPath(); c.arc(W * 0.52, H * 0.24, 10, 0, TAU); c.fill();
    // Puddle reflecting warm sunset sky & clouds ("ngắm nhìn trời mây")
    const refA = (1 - seg(t, 161.5, 164.0)) * 0.82;
    if (refA > 0.02) {
      c.save(); c.globalAlpha = refA;
      glow(c, W * 0.58, y - 8, 190, AMBER, 0.65);
      c.fillStyle = '#6e453c'; c.beginPath(); c.ellipse(W * 0.58, y - 4, 165, 36, 0, 0, TAU); c.fill();
      c.fillStyle = '#ffd9a8'; c.beginPath(); c.ellipse(W * 0.58, y - 8, 85, 14, 0, 0, TAU); c.fill();
      c.restore();
    }
    if (green) {
      const rp = seg(t, 161.5, 165.4);
      c.strokeStyle = `rgba(186,230,253,${(1 - rp) * 0.78})`; c.lineWidth = 2;
      c.beginPath(); c.ellipse(W * 0.58, y - 4, rp * 250, rp * 58, 0, 0, TAU); c.stroke();
    }
    hero(c, x, y, s, { t, open: 1, tilt: 0, wet: 0.45 });
    rain(c, t, 0.52, 110, 1, y - 35);
  }

  function s19(c, t) { // 166.0 – 198.0: Outro Hook — cross street, rain clears, fold umbrella, dawn clouds rise
    const dawn = ease(seg(t, 174.0, 197.0));
    sky(c, mix('#0d1926', '#283B52', dawn), mix('#1e3144', '#E8B892', dawn));
    clouds(c, t, H * 0.24, mix('#1a2b3d', '#8c6978', dawn), mix('#5a7a96', '#ffe4be', dawn), 0.45);
    if (dawn > 0.2) glow(c, W * 0.62, H * 0.56, 320, '#ffdcb0', dawn * 0.72);
    city(c, H * 0.68, 700 + (t - 166) * 16, mix('#122130', '#3d3952', dawn), '#f2cb8a', 1.0, t);
    anshun(c, H * 0.5, mix('#142333', '#493f5a', dawn), t);
    const y = GY(), s = MS(), x = lerp(MX(), W * 0.48, ease(seg(t, 171.2, 197.5)));
    street(c, y - 40, t, mix('#0b1620', '#2b2d40', dawn));
    c.fillStyle = 'rgba(255,245,230,.18)';
    for (let i = 0; i < 10; i++) c.fillRect(i * W / 9, y - 16, W / 18, 22);
    const open = 1 - ease(seg(t, 184.5, 189.5));
    const walk = t > 171.2 ? t * 4.8 : 0;
    hero(c, x, y, s, { t, walk, open, tilt: 0, wet: clamp(0.5 - dawn * 0.45), rim: mix('#bfe0ff', '#ffe2b8', dawn), rainHit: dawn < 0.7 });
    rain(c, t, clamp(0.55 - dawn * 0.65), 115, 1, y - 32);
  }

  function s20(c, t) { // 198.0 – 202.0: Golden Dawn Finale + Title Card
    sky(c, '#283B52', '#E8B892');
    clouds(c, t, H * 0.22, '#9e7682', '#fff0d6', 0.5);
    glow(c, W * 0.5, H * 0.52, 360, '#fff0d4', 0.78);
    city(c, H * 0.7, 1210 + (t - 198) * 10, '#3d3952', '#f2cb8a', 0.95, t);
    anshun(c, H * 0.52, '#493f5a', t);
    const y = GY(), s = MS() * 0.95;
    street(c, y - 38, t, '#2b2d40');
    hero(c, W * 0.5, y, s, { t, walk: t * 4.2, open: 0, tilt: 0, wet: 0, rim: '#ffe2b8', rainHit: false });

    const a = ease(seg(t, 198.0, 199.2)) * (1 - seg(t, 200.8, 202.0));
    c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fff9ef'; c.font = `800 ${P ? 46 : 74}px "Be Vietnam Pro", sans-serif`;
    c.fillText('THÀNH ĐÔ', W * 0.5, H * 0.3);
    c.fillStyle = AMBER; c.font = `600 ${P ? 14 : 18}px "JetBrains Mono", monospace`;
    c.fillText('GURBANE  ·  KÝ ỨC VẸN NGUYÊN', W * 0.5, H * 0.3 + (P ? 44 : 58));
    c.restore();
  }

  // --- Rule of Thirds Kinetic Lyrics (Exact sub-line `sa` timing — NEVER early!) ---
  function drawLyrics(t) {
    const c = D.lyrics.find((l) => t >= l.a && t < l.b);
    if (!c) return;
    const size = P ? 25 : 34;
    const maxW = P ? W * 0.86 : W * 0.4;
    const cx = P ? W * 0.5 : W * 0.73;
    const cy = P ? H * 0.14 : H * 0.38;

    g.save();
    g.font = `700 ${size}px "Be Vietnam Pro", sans-serif`;
    g.textBaseline = 'middle'; g.textAlign = 'left';
    const words = c.text.split(/\s+/), rows = [[]];
    for (const w of words) {
      const r = rows[rows.length - 1];
      if (r.length && g.measureText([...r, w].join(' ')).width > maxW) rows.push([w]);
      else r.push(w);
    }
    const mainEnd = c.sa || c.b;
    const dur = Math.max(0.4, (mainEnd - c.a) * 0.82);
    let n = 0;
    const fadeOut = 1 - seg(t, c.b - 0.22, c.b);
    rows.forEach((r, ri) => {
      let x = cx - g.measureText(r.join(' ')).width / 2;
      for (const w of r) {
        const k = ease(seg(t, c.a + dur * n / words.length, c.a + dur * n / words.length + 0.22));
        const y = cy + ri * size * 1.35 - (1 - k) * 6 - bass * 4 * k;
        g.globalAlpha = lerp(0.18, 1, k) * fadeOut;
        g.fillStyle = 'rgba(5,9,13,0.65)'; g.fillText(w, x + 2, y + 2);
        g.fillStyle = (c.accent && w.toUpperCase() === 'THƯƠNG') ? AMBER : '#f1f7fd';
        g.fillText(w, x, y);
        x += g.measureText(w + ' ').width;
        n++;
      }
    });
    if (c.sub) {
      const sa = c.sa || (c.a + (c.b - c.a) * 0.5);
      if (t >= sa - 0.08) {
        const sk = ease(seg(t, sa, sa + 0.34));
        g.textAlign = 'center';
        g.font = `italic 400 ${P ? 17 : 22}px "Be Vietnam Pro", sans-serif`;
        g.globalAlpha = sk * fadeOut * 0.94;
        const sy = cy + rows.length * size * 1.35 + 8 - (1 - sk) * 7;
        g.fillStyle = 'rgba(5,9,13,0.65)'; g.fillText(c.sub, cx + 1.5, sy + 1.5);
        g.fillStyle = AMBER; g.fillText(c.sub, cx, sy);
      }
    }
    g.restore();
  }

  // --- Exact Audio-Verified Scene Timeline ---
  const SCENES = [
    [0.0, s1], [5.3, s2], [8.2, s3], [15.1, s4], [18.6, s5], [22.3, s6],
    [29.0, s7], [36.0, s8], [42.8, s9], [56.3, s10], [70.0, s11],
    [82.8, s12], [98.5, s13], [107.2, s14], [111.2, s15], [124.8, s16],
    [140.1, s17], [152.6, s18], [166.0, s19], [198.0, s20],
  ];

  // Upgrade #6: True Dual-Canvas Smooth Crossfade (ZERO harsh 0.3s black blinks!)
  function renderWithZoom(targetCtx, fn, sStart, sEnd, t) {
    targetCtx.setTransform(SC, 0, 0, SC, 0, 0);
    targetCtx.save();
    const z = 1 + 0.03 * seg(t, sStart, sEnd) + bass * 0.008;
    targetCtx.translate(W / 2, H / 2); targetCtx.scale(z, z); targetCtx.translate(-W / 2, -H / 2);
    fn(targetCtx, t);
    targetCtx.restore();
  }

  function render(t) {
    let i = SCENES.length - 1;
    while (i > 0 && t < SCENES[i][0]) i--;
    const sStart = SCENES[i][0];
    const sEnd = SCENES[i + 1] ? SCENES[i + 1][0] : D.duration;
    const d = t - sStart;

    if (i > 0 && i !== 5 && d < TR) {
      // Silky 0.65s true crossfade from previous scene into current scene!
      const prevStart = SCENES[i - 1][0];
      renderWithZoom(g, SCENES[i - 1][1], prevStart, sStart, t);
      renderWithZoom(bg, SCENES[i][1], sStart, sEnd, t);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.save();
      g.globalAlpha = ease(d / TR);
      g.drawImage(buf, 0, 0);
      g.restore();
      g.setTransform(SC, 0, 0, SC, 0, 0);
    } else {
      renderWithZoom(g, SCENES[i][1], sStart, sEnd, t);
    }

    if (started) drawLyrics(t);

    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.max(W, H) * 0.78);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
  }

  function loop(now) {
    requestAnimationFrame(loop);
    const t = freezeT !== null ? freezeT : (started ? (audio.currentTime || 0) : ((now * 0.0003) % 5));
    sampleBass(t);
    render(t);
    if (started) {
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

  resize();
  syncPlayUI();
  requestAnimationFrame(loop);
})();
