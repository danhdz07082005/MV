(() => {
  'use strict';

  const D = window.MV_DATA;
  const cv = document.getElementById('stage');
  const g = cv.getContext('2d', { alpha: false });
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

  const AMBER = '#F2B84B', RED = '#D93829', TAU = Math.PI * 2;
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
    cv.width = Math.round(rw * dpr);
    cv.height = Math.round(rh * dpr);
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

  // --- Artistic Chengdu World Primitives (Modeled on #3 Craft) ---
  function sky(top, bot) {
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, top); q.addColorStop(1, bot);
    g.fillStyle = q; g.fillRect(0, 0, W, H);
  }

  function glow(x, y, r, col, a) {
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, col); q.addColorStop(1, col + '00');
    g.save(); g.globalAlpha *= a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
  }

  function city(base, scroll, col, win, hs) {
    const bw = 70;
    for (let i = -1; i < W / bw + 2; i++) {
      const k = i + Math.floor(scroll / bw);
      const x = i * bw - ((scroll % bw) + bw) % bw;
      const h = (60 + rnd(k) * 170) * hs;
      g.fillStyle = col; g.fillRect(x, base - h, bw - 6, h);
      g.fillStyle = win;
      for (let j = 0; j < 9; j++) {
        if (rnd(k * 13 + j) > 0.62) g.fillRect(x + 10 + (j % 3) * 17, base - h + 14 + Math.floor(j / 3) * 22, 6, 8);
      }
    }
  }

  function sign(x, y, a) {
    g.save(); g.globalAlpha *= a;
    glow(x, y + 40, 90, RED, 0.35);
    g.fillStyle = '#1a0d10'; g.fillRect(x - 24, y - 8, 48, 100);
    g.strokeStyle = RED; g.lineWidth = 2; g.strokeRect(x - 24, y - 8, 48, 100);
    g.fillStyle = '#ff8275'; g.font = '700 30px "Be Vietnam Pro", serif';
    g.textAlign = 'center'; g.textBaseline = 'top';
    g.fillText('成', x, y + 6); g.fillText('都', x, y + 48);
    g.restore();
  }

  function anshun(y, col) {
    const cx = W * 0.62, w = Math.min(420, W * 0.75);
    g.fillStyle = col; g.fillRect(cx - w / 2, y, w, 16);
    for (let i = 0; i < 3; i++) {
      const ax = cx - w / 3 + i * w / 3;
      g.save(); g.beginPath(); g.rect(ax - w / 6, y + 16, w / 3, 46);
      g.moveTo(ax + w * 0.12, y + 62); g.arc(ax, y + 62, w * 0.12, 0, Math.PI, true);
      g.fill('evenodd'); g.restore();
    }
    const roof = (x, yy, rw) => {
      g.beginPath(); g.moveTo(x - rw / 2 - 14, yy);
      g.quadraticCurveTo(x - rw / 3, yy - 6, x - rw / 4, yy - 24);
      g.lineTo(x + rw / 4, yy - 24);
      g.quadraticCurveTo(x + rw / 3, yy - 6, x + rw / 2 + 14, yy);
      g.fill();
      g.fillRect(x - rw / 2 + 8, yy, 4, y - yy);
      g.fillRect(x + rw / 2 - 12, yy, 4, y - yy);
    };
    roof(cx, y - 40, w * 0.3); roof(cx - w * 0.3, y - 26, w * 0.22); roof(cx + w * 0.3, y - 26, w * 0.22);
    for (let i = 0; i < 7; i++) glow(cx - w / 2 + w * (i + 0.5) / 7, y - 10, 16, RED, 0.8);
  }

  function street(y, t, col) {
    g.fillStyle = col; g.fillRect(0, y, W, H - y);
    for (let i = 0; i < 24; i++) {
      const x = rnd(i) * W, w = 3 + rnd(i + 5) * 9;
      const q = g.createLinearGradient(0, y, 0, H);
      const c = i % 4 ? '#7fa6c4' : RED;
      q.addColorStop(0, c + '55'); q.addColorStop(1, c + '00');
      g.fillStyle = q;
      g.fillRect(x + Math.sin(t * 1.7 + i) * 3, y, w, (H - y) * (0.4 + rnd(i + 9) * 0.6));
    }
  }

  function rail(y, col) {
    g.strokeStyle = col; g.lineWidth = 7;
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.moveTo(0, y + 74); g.lineTo(W, y + 74); g.stroke();
    g.lineWidth = 4; g.beginPath();
    for (let x = 20; x < W; x += 46) { g.moveTo(x, y); g.lineTo(x, y + 110); }
    g.stroke();
  }

  function rain(t, a, n = 135, spdScale = 1) {
    if (a <= 0.01) return;
    g.save(); g.strokeStyle = '#bfd8ee'; g.lineCap = 'round';
    for (let d = 0; d < 2; d++) {
      g.globalAlpha *= a * (d ? 0.5 : 0.22);
      g.lineWidth = d ? 1.4 : 0.8;
      const sp = (d ? 740 : 500) * spdScale, len = d ? 20 : 11;
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const y = ((rnd(i + d * 500) * H + t * sp) % (H + 40) + H + 40) % (H + 40) - 20;
        const x = ((rnd(i * 3 + d) * (W + 100) - t * 68 * spdScale) % (W + 100) + W + 100) % (W + 100) - 50;
        g.moveTo(x, y); g.lineTo(x - len * 0.1, y + len);
      }
      g.stroke();
    }
    g.restore();
  }

  // --- Articulated Rim-Lit Silhouette Characters & Transparent Umbrella ---
  function ribbon(x, y, t, k = 1) {
    g.save(); g.translate(x, y); g.strokeStyle = AMBER; g.fillStyle = AMBER; g.lineCap = 'round';
    for (let r = 0; r < 2; r++) {
      let px = 0, py = 0;
      for (let i = 1; i <= 4; i++) {
        const nx = px + (9 + r * 2) * k;
        const ny = py + ((r ? 8 : 4) + Math.sin(t * 4 + i * 0.9 + r * 2) * 5) * k;
        g.lineWidth = (6 - i) * k;
        g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
        px = nx; py = ny;
      }
    }
    g.beginPath(); g.arc(0, 0, 3.5 * k, 0, TAU); g.fill();
    g.restore();
  }

  function person(x, y, s, o) {
    const { t = 0, walk = 0, girl = false, wet = 0, fill = '#0a1118', rim = '#bfe0ff', turn = 0, alpha = 1, armR = null, armL = null } = o;
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha *= alpha;
    const bob = walk ? Math.abs(Math.sin(walk)) * 5 : Math.sin(t * 1.8) * 1.5;
    g.translate(0, -bob);
    g.fillStyle = fill; g.strokeStyle = rim; g.lineWidth = 1.5; g.lineJoin = 'round'; g.lineCap = 'round';
    const draw = () => { g.fill(); g.stroke(); };

    // Legs
    for (const d of [-1, 1]) {
      const lift = walk ? Math.max(0, Math.sin(walk) * d) * 20 : 0;
      g.beginPath();
      g.moveTo(d * 3, -125); g.lineTo(d * 27, -125);
      g.lineTo(d * (girl ? 17 : 22), -8 - lift); g.lineTo(d * (girl ? 24 : 30), -lift); g.lineTo(d * 7, -lift);
      g.closePath(); draw();
    }
    // Coat
    const f = Math.sin(t * 2.4 + (girl ? 1 : 0)) * 5, sw = girl ? 34 : 47, hem = girl ? -92 : -82;
    g.beginPath();
    g.moveTo(-13, -250);
    g.bezierCurveTo(-sw, -246, -sw - 3, -230, -sw + 4, -200);
    g.bezierCurveTo(-sw + 12, -160, -34, -130, (girl ? -48 : -42) + f, hem);
    g.quadraticCurveTo(0, hem + 8, (girl ? 48 : 42) + f, hem);
    g.bezierCurveTo(34, -130, sw - 12, -160, sw - 4, -200);
    g.bezierCurveTo(sw + 3, -230, sw, -246, 13, -250);
    g.closePath(); draw();

    // Arms
    for (const d of [-1, 1]) {
      const h = d > 0 ? armR : armL;
      const sx = d * (sw - 8), sy = -233;
      const hx = h ? h[0] : d * (sw + 4) + (walk ? Math.sin(walk) * d * 6 : 0);
      const hy = h ? h[1] : -145;
      const ex = (sx + hx) / 2 + d * 14, ey = (sy + hy) / 2 + (h ? 22 : 0);
      for (const [c, w] of [[rim, girl ? 15 : 19], [fill, girl ? 12 : 16]]) {
        g.strokeStyle = c; g.lineWidth = w;
        g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(ex, ey, hx, hy); g.stroke();
      }
      g.strokeStyle = rim; g.lineWidth = 1.5;
    }

    // Neck, head & flowing hair
    g.fillRect(-9, -262, 18, 16);
    g.save(); g.translate(turn * 9, -278); g.rotate(turn * 0.12);
    g.beginPath(); g.ellipse(0, 0, 21, 25, 0, 0, TAU); draw();
    if (Math.abs(turn) > 0.2) {
      g.beginPath(); g.moveTo(turn * 18, -6); g.lineTo(turn * 28, 4); g.lineTo(turn * 17, 8); g.fill(); g.stroke();
    }
    const h = Math.sin(t * 3) * 5 + (walk ? 7 : 0);
    g.beginPath();
    if (girl) {
      g.moveTo(-23, -4); g.bezierCurveTo(-24, -36, 24, -36, 23, -4);
      g.quadraticCurveTo(27, 22, 33 + h, 38); g.quadraticCurveTo(8, 30, 0, 36);
      g.quadraticCurveTo(-18, 30, -30 + h * 0.6, 40); g.quadraticCurveTo(-26, 18, -23, -4);
    } else {
      g.moveTo(-22, 2); g.bezierCurveTo(-27, -34, 14, -42, 23, -16);
      g.quadraticCurveTo(28 + h * 0.5, -12, 25 + h * 0.4, -6); g.lineTo(22, 8); g.quadraticCurveTo(0, 18, -22, 2);
    }
    draw();
    if (girl) {
      g.strokeStyle = AMBER; g.lineWidth = 5;
      g.beginPath(); g.moveTo(-20, -14); g.quadraticCurveTo(0, -24, 21, -14); g.stroke();
      ribbon(21, -14, t, 0.8);
    }
    g.restore();

    // Wet left shoulder sheen & droplets
    if (wet > 0) {
      g.save(); g.globalAlpha *= wet;
      g.beginPath(); g.moveTo(-14, -249); g.bezierCurveTo(-sw, -245, -sw - 2, -228, -sw + 5, -196);
      g.quadraticCurveTo(-30, -188, -12, -214); g.closePath();
      g.fillStyle = '#2f6d99'; g.fill();
      g.strokeStyle = '#d8f1ff'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(-16, -248); g.bezierCurveTo(-sw, -245, -sw - 2, -228, -sw + 5, -198); g.stroke();
      g.fillStyle = '#d8f1ff';
      for (let i = 0; i < 5; i++) {
        const k = (t * 0.9 + rnd(i)) % 1;
        g.beginPath(); g.arc(-sw + 5 + rnd(i + 3) * 22, -238 + k * 75, 1.8, 0, TAU); g.fill();
      }
      g.restore();
    }
    g.restore();
  }

  function umbrella(hx, hy, s, ang, open, t, o = {}) {
    g.save(); g.translate(hx, hy); g.scale(s, s); g.rotate(ang); g.lineCap = 'round';
    g.strokeStyle = '#d6eaff'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 22); g.lineTo(0, -200); g.stroke();
    const R = lerp(13, 118, open), base = lerp(-55, -150, open), top = -212;
    g.fillStyle = 'rgba(200,230,255,0.16)'; g.strokeStyle = '#e4f3ff'; g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(-R, base);
    g.bezierCurveTo(-R * 0.9, top + 6, -R * 0.4, top, 0, top);
    g.bezierCurveTo(R * 0.4, top, R * 0.9, top + 6, R, base);
    for (let i = 4; i >= 0; i--) {
      const a = -R + i * R * 0.4;
      g.quadraticCurveTo(a + R * 0.2, base - 12 * open, a, base);
    }
    g.fill(); g.stroke();
    g.globalAlpha *= 0.55; g.lineWidth = 1;
    for (const k of [-0.6, -0.2, 0.2, 0.6]) {
      g.beginPath(); g.moveTo(0, top); g.quadraticCurveTo(R * k, top + 14, R * k, base - 4); g.stroke();
    }
    g.globalAlpha = 0.9; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-R * 0.68, base - 18 * open); g.quadraticCurveTo(-R * 0.5, top + 14, -R * 0.1, top + 7); g.stroke();
    g.globalAlpha = 1;
    if (o.drip) {
      for (let i = 0; i < 7; i++) {
        const k = (t * 1.3 + i / 7) % 1;
        g.fillStyle = '#d8f1ff';
        g.beginPath(); g.ellipse(-R + 3 + rnd(i) * 8, base + k * k * 95, 2, 3.8, -ang, 0, TAU); g.fill();
      }
    }
    if (o.ghost > 0) {
      g.globalAlpha = o.ghost; glow(R * 0.42, base - 30, 40, AMBER, 0.6 * o.ghost);
      g.fillStyle = AMBER; g.beginPath(); g.arc(R * 0.42, base - 38, 11, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(R * 0.42 - 13, base - 38); g.quadraticCurveTo(R * 0.42 - 16, base - 14, R * 0.42 - 20, base - 12);
      g.lineTo(R * 0.42 + 20, base - 12); g.quadraticCurveTo(R * 0.42 + 15, base - 22, R * 0.42 + 13, base - 38); g.fill();
      g.beginPath(); g.ellipse(R * 0.42, base - 6, 24, 9, 0, Math.PI, 0); g.fill();
      g.globalAlpha = 1;
    }
    if (o.ribbon) ribbon(0, -12, t);
    g.restore();
  }

  function hero(x, y, s, o) {
    const { t, tilt = 0, open = 0, wet = 0 } = o;
    const hx = lerp(52, 28, open), hy = lerp(-140, -190, open);
    person(x, y, s, { ...o, armR: [hx, hy] });
    umbrella(x + hx * s, y + hy * s, s, open ? tilt : 0.06, open, t, { ribbon: true, drip: open > 0.9 && wet > 0, ghost: o.ghost || 0 });
  }

  function lock(cx, cy, k, shut, rust = 0, crack = 0) {
    g.save(); g.translate(cx, cy); g.scale(k, k); g.lineCap = 'round';
    g.strokeStyle = mix('#b8894a', '#6e4526', rust); g.lineWidth = 13;
    g.save(); g.translate(0, lerp(-30, 0, shut));
    g.beginPath(); g.moveTo(-30, 24); g.lineTo(-30, -18); g.arc(0, -18, 30, Math.PI, 0); g.lineTo(30, lerp(-6, 24, shut)); g.stroke();
    g.restore();
    const q = g.createLinearGradient(-48, 0, 48, 80);
    q.addColorStop(0, mix('#d2a45c', '#7a4d2a', rust));
    q.addColorStop(0.5, mix('#8a6330', '#54331b', rust));
    q.addColorStop(1, '#3b2614');
    g.fillStyle = q; g.beginPath(); g.roundRect(-48, 8, 96, 82, 12); g.fill();
    g.strokeStyle = '#f1d49c'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#21170c'; g.beginPath(); g.arc(0, 40, 8, 0, TAU); g.fill(); g.fillRect(-3, 44, 6, 20);
    if (rust > 0) {
      for (let i = 0; i < Math.floor(14 * rust); i++) {
        g.fillStyle = `rgba(92,46,20,${0.35 + rnd(i) * 0.45})`;
        g.beginPath(); g.arc(-38 + rnd(i + 3) * 76, 14 + rnd(i + 9) * 68, 3 + rnd(i + 1) * 5, 0, TAU); g.fill();
      }
    }
    if (crack > 0) {
      g.strokeStyle = `rgba(255,244,200,${crack})`; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(-4, 8); g.lineTo(6, 30); g.lineTo(-8, 52); g.lineTo(4, 78); g.stroke();
      glow(0, 44, 70 * crack, AMBER, 0.55 * crack);
    }
    g.restore();
  }

  function key(x, y, k) {
    g.save(); g.translate(x, y); g.scale(k, k);
    glow(14, 0, 46, AMBER, 0.45);
    g.strokeStyle = '#f5cb78'; g.lineWidth = 6.5; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.moveTo(12, 0); g.lineTo(54, 0);
    g.moveTo(40, 0); g.lineTo(40, 12); g.moveTo(52, 0); g.lineTo(52, 10); g.stroke();
    g.restore();
  }

  function hand(x, y, k, fist) {
    g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round';
    const part = (w, pts) => {
      for (const [c, lw] of [['#bfe0ff', w + 3], ['#0a1118', w]]) {
        g.strokeStyle = c; g.lineWidth = lw;
        g.beginPath(); g.moveTo(pts[0], pts[1]); g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); g.stroke();
      }
    };
    part(84, [110, 300, 60, 160, 20, 60]);
    for (let i = 0; i < 4; i++) {
      const bx = -18 + i * 22;
      part(21, [bx, 60, lerp(bx - 34, bx - 8, fist), lerp(10, 0, fist), lerp(bx - 48, bx - 12, fist), lerp(-34, 48, fist)]);
    }
    part(26, [34, 90, lerp(-30, -55, fist), 90, lerp(-50, -16, fist), lerp(30, 56, fist)]);
    g.restore();
  }

  // --- Shared Coordinates ---
  const GY = () => H * (P ? 0.9 : 0.93);
  const MX = () => P ? W * 0.43 : W * 0.31;
  const MS = () => P ? 1.12 : 1.15;

  // === ACT I: INTRO HOOK (0:00 – 0:29, Faithful to #3's Artistry) ===
  function s1(t) {
    sky('#0B141C', '#2b4154');
    const sy = H * 0.47 - t * 0.5;
    glow(W * 0.74, sy, 130, '#c9d6df', 0.35);
    g.fillStyle = '#aebdc8'; g.beginPath(); g.arc(W * 0.74, sy, 34, 0, TAU); g.fill();
    city(H * 0.66, 40, '#1b2d3d', '#46637a', 1.15);
    city(H * 0.72, 300, '#122231', '#6f8da4', 0.8);
    sign(W * (P ? 0.82 : 0.57), H * 0.47, 1);
    g.fillStyle = '#09121a'; g.fillRect(0, H * 0.72, W, H);
    for (let i = 0; i < 32; i++) {
      const d = i % 2 ? 1 : -1, y = H * 0.74 + (i % 6) * H * 0.026;
      const x = ((rnd(i) * W * 2 + d * t * (850 + rnd(i + 1) * 650)) % (W + 400) + W + 400) % (W + 400) - 200;
      const q = g.createLinearGradient(x, 0, x - d * 150, 0);
      const c = d > 0 ? '#eaf4ff' : RED;
      q.addColorStop(0, c); q.addColorStop(1, c + '00');
      g.strokeStyle = q; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - d * 150, y); g.stroke();
    }
    const x = MX(), y = GY(), s = MS();
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.beginPath(); g.moveTo(x - 25, y); g.lineTo(x + 30, y); g.lineTo(x + 230 + t * 8, H); g.lineTo(x + 110 + t * 8, H); g.fill();
    g.fillStyle = '#0c1721'; g.fillRect(0, y, W, H - y);
    hero(x, y, s, { t, open: 0 });
    rail(y - 150 * s, '#1f374a');
  }

  function s2(t) {
    sky('#0B141C', '#1d3244'); city(H * 0.7, 90, '#132230', '#3f5a70', 1.2); sign(W * 0.86, H * 0.22, 0.8);
    const y = GY(), s = MS(), x = MX(); street(y - 30, t, '#0b1620');
    const open = ease(seg(t, 7, 7.9)), tilt = ease(seg(t, 7.7, 8.9)) * 0.39, turn = ease(seg(t, 6.4, 6.9)) * (1 - seg(t, 8, 8.6));
    const u = seg(t, 5.5, 9.2);
    for (let i = 0; i < 2; i++) person(lerp(-220, W + 180, u) + i * 80, y - 22, s * 0.86, { t: t + i, walk: t * 7 + i * 2, fill: '#16273a', rim: '#5c7d99', alpha: 0.85 });
    const wa = seg(t, 5.9, 6.4) * (1 - seg(t, 7.2, 7.8));
    if (wa > 0) {
      g.save(); g.globalAlpha = wa; g.strokeStyle = '#dff1ff'; g.lineWidth = 2; g.beginPath();
      const sx = x - 190, ex = x - 190 + 380 * seg(t, 5.9, 7.4);
      for (let px = sx; px < ex; px += 4) {
        const yy = y - 285 * s + Math.sin(px * 0.09 + t * 14) * 13 * Math.sin(Math.PI * (px - sx) / 380);
        px === sx ? g.moveTo(px, yy) : g.lineTo(px, yy);
      }
      g.stroke(); g.restore();
    }
    hero(x, y, s, { t, open, tilt, turn, wet: seg(t, 8.6, 10), ghost: seg(t, 8.6, 9.2) * (1 - seg(t, 9.8, 10.2)) * 0.85 });
    rain(t, seg(t, 5.5, 6.8));
  }

  function s3(t) {
    sky('#1a1330', '#3b2140'); city(H * 0.62, 200, '#1c1a35', '#d98b5a', 1.2); sign(W * 0.1, H * 0.2, 1); sign(W * 0.9, H * 0.28, 1);
    const y = GY(), s = MS(), x = MX();
    for (let i = 0; i < 9; i++) {
      const lx = (i + 0.5) * W / 9;
      g.fillStyle = RED; glow(lx, H * 0.17 + Math.sin(i) * 8, 34, '#ff5a3c', 0.7);
      g.beginPath(); g.ellipse(lx, H * 0.17 + Math.sin(i) * 8, 11, 14, 0, 0, TAU); g.fill();
    }
    street(y - 60, t, '#170f22');
    g.fillStyle = 'rgba(230,230,240,.16)'; for (let i = -2; i < 14; i++) g.fillRect(i * W / 11, y - 18, W / 22, 26);
    const cols = ['#d93829', AMBER, '#2aa6a0', '#a457c9', '#e2688f', '#3f7ee0'];
    const r = lerp(0, 250 * s, ease(seg(t, 10.6, 12.2)));
    const crowd = (front) => {
      for (let i = front ? 1 : 0; i < 12; i += 2) {
        const d = i % 4 < 2 ? 1 : -1, sp = 230 + rnd(i) * 190;
        const px = ((rnd(i + 7) * W * 1.5 + d * t * sp) % (W + 300) + W + 300) % (W + 300) - 150;
        const grey = clamp(1 - (Math.abs(px - x) - r * 0.55) / (r * 0.5 || 1)) * (r > 0);
        for (let k = 2; k >= 0; k--) person(px - d * k * 22, y + (front ? 22 : -48), s * (front ? 0.95 : 0.74), { t: t + i, walk: t * 9 + i, fill: mix(cols[i % 6], '#1c2c3a', grey), rim: mix('#ffd9c4', '#49657b', grey), alpha: k ? 0.16 : 0.9 });
      }
    };
    crowd(false);
    g.save(); const q = g.createRadialGradient(x, y - 180 * s, r * 0.35, x, y - 180 * s, r + 1);
    q.addColorStop(0, 'rgba(22,40,56,.93)'); q.addColorStop(1, 'rgba(22,40,56,0)');
    g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore();
    hero(x, y, s, { t, open: 1, tilt: 0.39, wet: 1 });
    rain(t, 0.8);
    g.save(); g.globalAlpha = 0.25; crowd(true); g.restore();
  }

  function s4(t) {
    sky('#0B141C', '#162635'); anshun(H * 0.3, '#13212e'); street(H * 0.76, t, '#08121a');
    const cx = W * 0.44, cy = H * (P ? 0.52 : 0.48), k = P ? 1.3 : 1.45, shut = ease(seg(t, 16.9, 17.15)), fist = ease(seg(t, 18.2, 19));
    g.save(); g.translate(Math.sin(t * 90) * 3 * (t > 17.1 && t < 17.4), 0);
    rail(cy - 14 * k, '#2c485f');
    lock(cx, cy, k, shut);
    if (t < 17.9) {
      const a = seg(t, 15.4, 16.6), b = seg(t, 17.35, 17.9);
      hand(cx + 30 * k, cy + lerp(300, 72, ease(a)) * k + b * 220, k, 0.75);
    } else {
      const up = ease(seg(t, 17.9, 18.35)), hy = cy + lerp(340, 128, up) * k;
      hand(cx + 10 * k, hy, k, fist);
      // Key drawn prominently on top so it reads clearly on mobile!
      key(cx + lerp(-24, -46, fist) * k, hy + lerp(44, 58, fist) * k, k * 1.05);
    }
    g.restore();
    const fl = t >= 17.15 ? 1 - seg(t, 17.15, 17.9) : 0;
    if (fl > 0) glow(cx, cy + 20, 260 * (1.2 - fl), '#e8f6ff', fl);
    g.save(); g.globalAlpha = 0.42 * seg(t, 17.1, 18.4); g.fillStyle = '#000'; g.translate(W / 2, H / 2); g.rotate(0.18);
    for (let x = -W; x < W; x += 115) g.fillRect(x, -H, 32, H * 2); g.restore();
    rain(t, 0.75);
  }

  function s5(t) {
    sky('#0B141C', '#162635'); anshun(H * 0.48, '#14222f');
    const y = GY(), s = MS(), x = MX(); street(y - 30, t, '#08121a');
    const k = ease(seg(t, 20.5, 24.4));
    hero(x, y, s, { t, open: 1, tilt: 0.39, wet: 1 });
    rail(y - 150 * s, '#1f374a'); rain(t, 0.8);
    const rx = x + (28 + Math.sin(0.39) * -12) * s, ry = y - (190 + 11) * s;
    glow(rx, ry, 60 + k * k * Math.max(W, H) * 1.5, AMBER, 0.15 + k * 0.85);
    g.fillStyle = `rgba(255,232,188,${seg(t, 23.5, 24.4)})`; g.fillRect(0, 0, W, H);
  }

  function s6(t) {
    sky('#5a3a38', '#d99a5b'); glow(W * 0.75, H * 0.3, 320, '#ffe3ae', 0.7); city(H * 0.7, t * 30, '#7a4a3a', '#ffd690', 1);
    const y = GY(), s = MS() * 0.96;
    g.fillStyle = '#4a2d2a'; g.fillRect(0, y - 45, W, H);
    g.fillStyle = 'rgba(255,225,180,.35)'; for (let i = 0; i < 9; i++) g.fillRect(W * 0.08, y - 40 + i * i * 2.2, W * 0.84, 3 + i * 1.3);
    const take = ease(seg(t, 25.3, 26)), push = ease(seg(t, 26.6, 27.1)) * (1 - ease(seg(t, 27.3, 27.9)));
    const run = t < 27.9 ? t * 10 : 0;
    const x = (P ? W * 0.34 : W * 0.28) + seg(t, 24.4, 29) * W * 0.07, gx = x + (P ? 105 : 116) * s;
    const tilt = lerp(0.1, lerp(0.39, 0.03, push), take);
    const R = { fill: '#33201f', rim: '#ffd99a' };
    const mine = 1 - take, hHer = [-46, -188], hHim = [28, -190];
    const hx = lerp(gx + hHer[0] * s, x + hHim[0] * s, take), hy = y + lerp(hHer[1], hHim[1], take) * s;
    person(gx, y, s * 0.94, { t, walk: run, girl: true, ...R, armL: mine > 0.5 ? [-65, -165] : null, armR: mine > 0.5 ? hHer : null });
    person(x, y, s, { t, walk: run, ...R, armR: take > 0.5 ? hHim : [60, -170], wet: seg(t, 25.8, 26.6) });
    umbrella(hx, hy, s, tilt, 1, t, { drip: take > 0.9, ribbon: true });
    rain(t, 0.55);
    if (t > 24.7 && t < 26.4) {
      g.save(); g.globalAlpha = seg(t, 24.7, 25) * (1 - seg(t, 26, 26.4));
      g.fillStyle = '#fff3da'; g.font = 'italic 20px "Be Vietnam Pro", sans-serif'; g.textAlign = 'center';
      g.fillText('“Nhanh lên, ướt hết rồi!”', gx + 20 * s, y - 340 * s); g.restore();
    }
    g.fillStyle = `rgba(255,232,188,${1 - seg(t, 24.4, 25.1)})`; g.fillRect(0, 0, W, H);
  }

  // === ACT II: VERSE 1 & HOOK 1 (0:29 – 1:22) ===
  function s7(t) { // Thành Đô đổi thay & hàng cây thưa dần (29.0 – 36.1)
    const p = seg(t, 29, 36.1);
    sky(mix('#2b2038', '#141e30', p), mix('#a85d4c', '#2a3d52', p));
    city(H * 0.72, 120 + t * 18, mix('#2c1d30', '#132230', p), '#d99a55', 0.65 + p * 0.65);
    const y = GY(), s = MS(), x = MX(); street(y - 30, t, '#0b1620');
    // World-space thinning autumn trees
    const cam = (t - 29) * 110;
    for (let i = 0; i < 14; i++) {
      const tx = i * 165 + i * i * 16 - cam;
      if (tx < -100 || tx > W + 120) continue;
      g.strokeStyle = '#0e1722'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(tx, y - 24); g.lineTo(tx, y - 210);
      g.moveTo(tx, y - 130); g.lineTo(tx - 38, y - 175);
      g.moveTo(tx, y - 150); g.lineTo(tx + 34, y - 190); g.stroke();
    }
    // Falling autumn leaves
    for (let i = 0; i < 24; i++) {
      const lx = ((rnd(i) * W - t * (55 + rnd(i + 2) * 45)) % W + W) % W;
      const ly = ((rnd(i + 5) * H + t * (28 + rnd(i + 3) * 35)) % (H * 0.85));
      g.fillStyle = i % 2 ? '#e07a38' : AMBER; g.globalAlpha = 0.7;
      g.beginPath(); g.ellipse(lx, ly, 5, 2.5, t * 2 + i, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    hero(x, y, s, { t, open: 1, tilt: 0.39, wet: 0.6 });
  }

  function s8(t) { // Hoàng hôn tắt -> đêm mưa (36.1 – 42.7)
    const p = ease(seg(t, 36.1, 40.5));
    sky(mix('#2a1d35', '#09121c', p), mix('#d47c52', '#17283a', p));
    const sy = lerp(H * 0.56, H * 0.78, p);
    glow(W * 0.65, sy, 160, '#f5a264', 0.6 * (1 - p));
    city(H * 0.72, 240 + t * 22, '#0f1c29', '#e2a65a', 1.15);
    sign(W * 0.84, H * 0.25, 0.4 + p * 0.6);
    const y = GY(), s = MS(), x = MX(); street(y - 30, t, '#0a141e');
    hero(x, y, s, { t, walk: t * 5.2, open: 1, tilt: 0.39, wet: 1 });
    rain(t, 0.3 + p * 0.65);
  }

  function s9(t) { // Sân ga Thành Đô: nguồn gốc chiếc ô + tấm vé 成都 (42.7 – 56.3)
    sky('#0B141C', '#18293a'); city(H * 0.68, 400, '#101d2b', '#4d6c85', 1.0);
    const y = GY(), s = MS() * 0.96, p = seg(t, 42.7, 56.3);
    street(y - 45, t, '#0a141d');
    // Train silhouette arriving & doors closing at 48.0s
    const tx = lerp(-W * 0.6, W * 0.08, ease(seg(t, 42.7, 46.2)));
    g.fillStyle = '#0e1924'; g.strokeStyle = '#3c5a72'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(tx, y - 280, W * 0.85, 220, 12); g.fill(); g.stroke();
    for (let i = 0; i < 6; i++) {
      g.fillStyle = 'rgba(242,196,110,0.45)';
      g.fillRect(tx + 40 + i * 130, y - 230, 86, 68);
    }
    // Girl boarding at 44–48s, leaving the umbrella in his hand
    if (t < 48.5) {
      const fadeG = 1 - seg(t, 47.4, 48.5);
      person(MX() + 115 * s, y - 16, s * 0.92, { t, girl: true, alpha: fadeG, rim: '#ffd99a' });
    }
    hero(MX(), y, s, { t, open: 1, tilt: 0.39, wet: 1 });
    // White train headlight sweep across screen at 48.0–49.8s ("hợp rồi lại tan")
    if (t > 47.8 && t < 50.0) {
      const sw = seg(t, 47.8, 50.0);
      const sx = lerp(-240, W + 240, sw);
      const q = g.createLinearGradient(sx - 200, 0, sx + 200, 0);
      q.addColorStop(0, 'rgba(255,250,235,0)'); q.addColorStop(0.5, `rgba(255,250,235,${(1 - sw) * 0.85})`); q.addColorStop(1, 'rgba(255,250,235,0)');
      g.fillStyle = q; g.fillRect(sx - 200, 0, 400, H);
    }
    // Ticket 成都 softly visible after 49.6s
    if (t > 49.6) {
      const ta = seg(t, 49.6, 50.6) * (1 - seg(t, 55.2, 56.3));
      g.save(); g.globalAlpha = ta; g.translate(W * 0.72, H * 0.68); g.rotate(-0.08);
      g.fillStyle = '#e8dcc0'; g.beginPath(); g.roundRect(-64, -34, 128, 68, 6); g.fill();
      g.fillStyle = '#3c2a16'; g.font = '700 22px "Be Vietnam Pro", sans-serif'; g.textAlign = 'center';
      g.fillText('成都 · 02:17', 0, 6); g.restore();
    }
    rain(t, 0.75);
  }

  function s10(t) { // Hook 1A: Ngã tư động + nhầm bóng tóc ngang vai (56.3 – 69.9)
    s3(t);
    const y = GY(), s = MS();
    const gx = lerp(W + 80, -120, seg(t, 59.0, 66.0));
    person(gx, y - 14, s * 0.9, { t, walk: t * 8, girl: true, rim: '#ffd99a', alpha: 0.75 });
  }

  function s11(t) { // Hook 1B: Ổ khóa rỉ sét trên Cầu An Thuận (69.9 – 82.5)
    sky('#081018', '#142333'); anshun(H * 0.32, '#101d29'); street(H * 0.78, t, '#071018');
    const cx = W * 0.44, cy = H * 0.5, k = P ? 1.4 : 1.65;
    const rust = ease(seg(t, 69.9, 81.0));
    g.save(); g.translate(Math.sin(t * 70) * bass * 6, Math.cos(t * 60) * bass * 4);
    rail(cy - 14 * k, '#253d52');
    lock(cx, cy, k, 1, rust, 0);
    g.restore();
    rain(t, 0.85);
  }

  // === ACT II-B: DROP 1:27, VERSE 2, HOOK 2 (1:22 – 2:20) ===
  function s12(t) { // Cầu An Thuận / Sông Cẩm Giang Bullet-Time Drop at 87.0s (82.5 – 91.2)
    sky('#071018', '#132436'); anshun(H * 0.36, '#0e1b26');
    const wy = H * 0.62;
    street(wy, t, '#08131d');
    const x = MX(), s = MS() * 0.92;
    // Slight nudge straight right before 87.0s then stops!
    const nudge = Math.sin(seg(t, 85.2, 86.8) * Math.PI) * 0.22;
    const tilt = 0.39 - nudge;
    hero(x, wy + 12, s, { t, open: 1, tilt, wet: 1 });
    // Inverted water reflection showing the tilted umbrella!
    g.save(); g.globalAlpha = 0.42; g.translate(0, wy * 2 + 24); g.scale(1, -0.82);
    hero(x, wy + 12, s, { t, open: 1, tilt, wet: 0 });
    g.restore();
    // Bullet-time rain slows down right before 87.0s!
    const rSpd = t < 87.0 ? lerp(0.8, 0.06, ease(seg(t, 83.5, 86.8))) : 1.3;
    rain(t, 0.85, 135, rSpd);
    // Exact 1:27 (87.0s) ripple shattering the reflection!
    if (t >= 87.0) {
      const rp = seg(t, 87.0, 90.5);
      for (let i = 0; i < 3; i++) {
        const rr = (rp * 280 - i * 45);
        if (rr <= 0) continue;
        g.strokeStyle = `rgba(200,234,255,${(1 - rp) * 0.8})`; g.lineWidth = 2.5 - i * 0.6;
        g.beginPath(); g.ellipse(x + 60, wy + 95, rr, rr * 0.3, 0, 0, TAU); g.stroke();
      }
    }
  }

  function s13(t) { // Quán trà hè phố Thành Đô với bạn bè (91.2 – 107.3)
    sky('#0c141d', '#1c2530'); city(H * 0.68, 520, '#121d28', '#d99a55', 1.0);
    const y = GY(), s = MS() * 0.96, x = MX();
    // Warm glowing tea-house lantern & window frame
    glow(x - 40, y - 260 * s, 210, AMBER, 0.42);
    g.fillStyle = RED; g.beginPath(); g.ellipse(x - 40, y - 290 * s, 14, 18, 0, 0, TAU); g.fill();
    street(y - 30, t, '#0b141c');
    // Two friends seated / standing softly beside him
    person(x - 95 * s, y - 10, s * 0.88, { t: t + 1, fill: '#151f2b', rim: '#f0c67d', alpha: 0.78 });
    person(x + 98 * s, y - 10, s * 0.88, { t: t + 2, fill: '#151f2b', rim: '#f0c67d', alpha: 0.78 });
    hero(x, y, s, { t, open: 0, wet: 0.35 });
    rain(t, 0.65);
  }

  function s14(t) { // "Nặng hơn cả yêu là THƯƠNG" (107.3 – 111.2)
    sky('#291c22', '#704938'); glow(W * 0.4, H * 0.45, 280, AMBER, 0.45);
    const y = GY(), s = MS() * 0.98, x = MX();
    street(y - 35, t, '#1d1418');
    // Brief warm memory: she leans resting under shelter while he shields her, left shoulder soaked
    person(x + 95 * s, y + 18, s * 0.88, { t, girl: true, fill: '#26181a', rim: '#ffd99a' });
    hero(x, y, s, { t, open: 1, tilt: 0.42, wet: 1, fill: '#211518', rim: '#ffd99a' });
    rain(t, 0.55, 110, 0.25);
    // Heavy golden shockwave ripple right on "THƯƠNG"
    const rp = seg(t, 107.6, 110.6);
    if (rp > 0) {
      g.strokeStyle = `rgba(242,184,75,${(1 - rp) * 0.9})`; g.lineWidth = 3;
      g.beginPath(); g.ellipse(x + 20, y - 8, rp * 340, rp * 85, 0, 0, TAU); g.stroke();
    }
  }

  function s15(t) { // Hook 2A: Đỉnh điểm nhiễu loạn — Dutch Angle (111.2 – 124.8)
    g.save();
    g.translate(W / 2, H / 2); g.rotate(0.062 + Math.sin(t * 2) * 0.01); g.translate(-W / 2, -H / 2);
    s3(t);
    rain(t, 1.0, 160, 1.35);
    // Red traffic light glowing ominously ahead
    glow(W * 0.82, H * 0.28, 70, RED, 0.7 + bass * 0.3);
    g.fillStyle = RED; g.beginPath(); g.arc(W * 0.82, H * 0.28, 12, 0, TAU); g.fill();
    g.restore();
  }

  function s16(t) { // Hook 2B: Ổ khóa rạn nứt sáng rực (124.8 – 140.0)
    sky('#070d14', '#131d2b'); anshun(H * 0.32, '#0d1824'); street(H * 0.78, t, '#060c12');
    const cx = W * 0.44, cy = H * 0.5, k = P ? 1.45 : 1.7;
    const crack = ease(seg(t, 126.0, 136.0));
    g.save(); g.translate(Math.sin(t * 85) * bass * 8, Math.cos(t * 75) * bass * 6);
    rail(cy - 14 * k, '#223647');
    lock(cx, cy, k, 1, 0.9, crack);
    g.restore();
    rain(t, 0.95, 150, 1.2);
  }

  // === ACT III: BRIDGE & OUTRO (2:20 – 3:22) ===
  function s17(t) { // Ngã tư đèn đỏ -> Tự mở khóa & Dựng thẳng ô 0° trong mưa! (140.0 – 152.5)
    sky('#0B141C', '#1b2d3e'); city(H * 0.65, 620, '#12212f', '#52738c', 1.1);
    const y = GY(), s = MS(), x = MX(); street(y - 45, t, '#0a141d');
    // Red traffic signal
    glow(W * 0.52, H * 0.24, 58, RED, 0.85);
    g.fillStyle = RED; g.beginPath(); g.arc(W * 0.52, H * 0.24, 10, 0, TAU); g.fill();
    // Across the street: new man tilting umbrella to shield her dry & peaceful
    const coupleAlpha = 1 - seg(t, 147.2, 148.6);
    if (coupleAlpha > 0.02) {
      const rx = W * 0.74, ry = y - 48, rs = s * 0.78;
      person(rx + 62 * rs, ry, rs * 0.94, { t, girl: true, rim: '#ffd99a', alpha: coupleAlpha });
      hero(rx, ry, rs, { t, open: 1, tilt: 0.36, wet: 0, rim: '#bfe0ff', alpha: coupleAlpha });
    }
    // Cars streaking between them at 146–149s
    if (t > 145.5 && t < 149.5) {
      for (let i = 0; i < 6; i++) {
        const cx = ((t * 1100 + i * 310) % (W + 400)) - 200;
        const q = g.createLinearGradient(cx, 0, cx - 220, 0);
        q.addColorStop(0, i % 2 ? '#fff4d6' : RED); q.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = q; g.fillRect(cx - 220, y - 65 + (i % 3) * 16, 220, 4);
      }
    }
    // At 148.9s ("Rồi mới tự tin bước ra khỏi trói buộc"), he raises umbrella from 0.39 -> 0.0 straight!
    const straighten = ease(seg(t, 148.9, 151.6));
    const tilt = lerp(0.39, 0, straighten);
    hero(x, y, s, { t, open: 1, tilt, wet: 1 - straighten * 0.4 });
    // Brass key dropping into puddle at 148.5–150.5s
    if (t > 148.0 && t < 151.5) {
      const kp = seg(t, 148.0, 150.5);
      key(x + 48 * s, lerp(y - 110 * s, y - 10, ease(kp)), 0.75);
    }
    rain(t, 0.75);
  }

  function s18(t) { // Bridge B: Ảo ảnh vũng nước & Đèn chuyển xanh (152.5 – 166.0)
    const green = t >= 161.6;
    sky(mix('#121e30', '#1a2c3e', seg(t, 152.5, 166)), mix('#2b3b4e', '#4d4854', seg(t, 152.5, 166)));
    city(H * 0.65, 640, '#162433', '#7f9cb2', 1.1);
    const y = GY(), s = MS(), x = MX(); street(y - 45, t, '#0c1620');
    // Traffic light turns GREEN at 161.6s ("Còn giấc mơ của em giờ đã khác rồi")
    const sigCol = green ? '#34d399' : RED;
    glow(W * 0.52, H * 0.24, 58, sigCol, 0.85);
    g.fillStyle = sigCol; g.beginPath(); g.arc(W * 0.52, H * 0.24, 10, 0, TAU); g.fill();
    // Warm puddle reflection of the two sitting under sunset clouds
    const refA = (1 - seg(t, 161.6, 164.0)) * 0.78;
    if (refA > 0.02) {
      g.save(); g.globalAlpha = refA;
      glow(W * 0.58, y - 8, 180, AMBER, 0.65);
      g.fillStyle = '#5a3a38'; g.beginPath(); g.ellipse(W * 0.58, y - 4, 160, 34, 0, 0, TAU); g.fill();
      g.restore();
    }
    if (green) {
      const rp = seg(t, 161.6, 165.5);
      g.strokeStyle = `rgba(186,230,253,${(1 - rp) * 0.75})`; g.lineWidth = 2;
      g.beginPath(); g.ellipse(W * 0.58, y - 4, rp * 240, rp * 55, 0, 0, TAU); g.stroke();
    }
    hero(x, y, s, { t, open: 1, tilt: 0, wet: 0.45 });
    rain(t, 0.55);
  }

  function s19(t) { // Outro Hook: Bước qua vạch sang đường, mưa ngớt, khép ô, ruy-băng vàng còn nguyên (166.0 – 197.0)
    const dawn = ease(seg(t, 174.0, 196.0));
    sky(mix('#0d1926', '#283B52', dawn), mix('#1e3144', '#E8B892', dawn));
    if (dawn > 0.2) glow(W * 0.62, H * 0.56, 300, '#ffdcb0', dawn * 0.72);
    city(H * 0.68, 700 + (t - 166) * 16, mix('#122130', '#3d3952', dawn), '#f2cb8a', 1.0);
    anshun(H * 0.5, mix('#142333', '#493f5a', dawn));
    const y = GY(), s = MS(), x = lerp(MX(), W * 0.46, ease(seg(t, 171.0, 196.0)));
    street(y - 40, t, mix('#0b1620', '#2b2d40', dawn));
    g.fillStyle = 'rgba(255,245,230,.18)';
    for (let i = 0; i < 10; i++) g.fillRect(i * W / 9, y - 16, W / 18, 22);
    // Rain eases after 180s; he smoothly folds umbrella from 184–189s while amber ribbon stays fluttering!
    const open = 1 - ease(seg(t, 184.0, 189.0));
    const walk = t > 171.0 ? t * 4.8 : 0;
    hero(x, y, s, { t, walk, open, tilt: 0, wet: clamp(0.5 - dawn * 0.45), rim: mix('#bfe0ff', '#ffe2b8', dawn) });
    rain(t, clamp(0.55 - dawn * 0.6));
  }

  function s20(t) { // Finale: Bình minh Thành Đô + Tiêu đề (197.0 – 202.0)
    sky('#283B52', '#E8B892');
    glow(W * 0.5, H * 0.52, 360, '#fff0d4', 0.75);
    city(H * 0.7, 1180 + (t - 197) * 10, '#3d3952', '#f2cb8a', 0.95);
    anshun(H * 0.52, '#493f5a');
    const y = GY(), s = MS() * 0.95;
    street(y - 38, t, '#2b2d40');
    hero(W * 0.5, y, s, { t, walk: t * 4.2, open: 0, tilt: 0, wet: 0, rim: '#ffe2b8' });

    const a = ease(seg(t, 197.2, 198.6)) * (1 - seg(t, 200.6, 202.0));
    g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff9ef'; g.font = `800 ${P ? 46 : 74}px "Be Vietnam Pro", sans-serif`;
    g.fillText('THÀNH ĐÔ', W * 0.5, H * 0.3);
    g.fillStyle = AMBER; g.font = `600 ${P ? 14 : 18}px "JetBrains Mono", monospace`;
    g.fillText('GURBANE  ·  KÝ ỨC VẸN NGUYÊN', W * 0.5, H * 0.3 + (P ? 44 : 58));
    g.restore();
  }

  // --- Rule of Thirds Kinetic Lyrics (Zero Overlap with Hero!) ---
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
    const dur = (c.b - c.a) * 0.75;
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
      const sk = ease(seg(t, c.a + Math.min(0.45, (c.b - c.a) * 0.2), c.a + Math.min(0.85, (c.b - c.a) * 0.45)));
      g.textAlign = 'center';
      g.font = `italic 400 ${P ? 17 : 22}px "Be Vietnam Pro", sans-serif`;
      g.globalAlpha = sk * fadeOut * 0.92;
      const sy = cy + rows.length * size * 1.35 + 8 - (1 - sk) * 6;
      g.fillStyle = 'rgba(5,9,13,0.65)'; g.fillText(c.sub, cx + 1.5, sy + 1.5);
      g.fillStyle = AMBER; g.fillText(c.sub, cx, sy);
    }
    g.restore();
  }

  // --- Scene Timeline ---
  const SCENES = [
    [0, s1], [5.5, s2], [10.2, s3], [15.1, s4], [20.5, s5], [24.4, s6],
    [29.0, s7], [36.1, s8], [42.7, s9], [56.3, s10], [69.9, s11],
    [82.5, s12], [91.2, s13], [107.3, s14], [111.2, s15], [124.8, s16],
    [140.0, s17], [152.5, s18], [166.0, s19], [197.0, s20],
  ];

  function render(t) {
    g.setTransform(SC, 0, 0, SC, 0, 0);
    let i = SCENES.length - 1;
    while (i > 0 && t < SCENES[i][0]) i--;
    const sStart = SCENES[i][0];
    const sEnd = SCENES[i + 1] ? SCENES[i + 1][0] : D.duration;

    g.save();
    const z = 1 + 0.032 * seg(t, sStart, sEnd) + bass * 0.008;
    g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
    SCENES[i][1](t);
    g.restore();

    // Smooth dark dissolve between cuts (except warm flash at s5->s6)
    const d = t - sStart;
    if (i > 0 && i !== 5 && d < 0.3) {
      g.fillStyle = `rgba(5,9,13,${1 - d / 0.3})`;
      g.fillRect(0, 0, W, H);
    }

    if (started) drawLyrics(t);

    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.max(W, H) * 0.78);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.52)');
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
