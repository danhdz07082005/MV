(() => {
  'use strict';

  const D = window.MV_DATA;
  let cv = document.getElementById('stage');
  // Offscreen 2D buffers: sceneA = composed frame, sceneB = crossfade target
  const sceneA = document.createElement('canvas');
  const g = sceneA.getContext('2d', { alpha: false });
  const sceneB = document.createElement('canvas');
  const bg = sceneB.getContext('2d', { alpha: false });

  // Mobile/in-app browsers (iOS Safari, Android WebView, Zalo/Messenger) suffer from WebGL2
  // texImage2D(2DCanvas) context loss & half-viewport clipping — use direct 2D on mobile, WebGL2 on desktop!
  const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);

  let gl = null, glProg = null, glTex = null, glUni = null, fallback2d = null;
  function switchTo2DFallback() {
    gl = null; glProg = null; glTex = null; glUni = null;
    // HTML5 spec forbids calling getContext('2d') on a canvas that already acquired 'webgl2'; swap element!
    const fresh = cv.cloneNode(false);
    cv.parentNode.replaceChild(fresh, cv);
    cv = fresh;
    fallback2d = cv.getContext('2d', { alpha: false });
  }

  function initGL() {
    if (isMobile) { fallback2d = cv.getContext('2d', { alpha: false }); return; }
    gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!gl) { fallback2d = cv.getContext('2d', { alpha: false }); return; }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); switchTo2DFallback(); resize(); });

    const vsSrc = `#version 300 es
      in vec2 aPos;
      out vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }`;
    const fsSrc = `#version 300 es
      precision mediump float;
      uniform sampler2D uTex;
      uniform vec2 uRes;
      uniform float uTime;
      uniform float uBass;
      in vec2 vUv;
      out vec4 fragColor;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec2 px = 1.0 / uRes;
        vec2 dc = vUv - 0.5;
        float r2 = dot(dc, dc);

        vec2 ca = dc * (0.001 + uBass * 0.0055) * r2;
        vec3 base = vec3(
          texture(uTex, clamp(vUv + ca, 0.0, 1.0)).r,
          texture(uTex, vUv).g,
          texture(uTex, clamp(vUv - ca, 0.0, 1.0)).b
        );

        vec3 bloom = vec3(0.0);
        vec2 dirs[8];
        dirs[0] = vec2(1.0, 0.0); dirs[1] = vec2(-1.0, 0.0);
        dirs[2] = vec2(0.0, 1.0); dirs[3] = vec2(0.0, -1.0);
        dirs[4] = vec2(0.707, 0.707); dirs[5] = vec2(-0.707, 0.707);
        dirs[6] = vec2(0.707, -0.707); dirs[7] = vec2(-0.707, -0.707);
        for (int i = 0; i < 8; i++) {
          vec3 s1 = texture(uTex, clamp(vUv + dirs[i] * px * 3.5, 0.0, 1.0)).rgb;
          vec3 s2 = texture(uTex, clamp(vUv + dirs[i] * px * 9.5, 0.0, 1.0)).rgb;
          float b1 = max(0.0, dot(s1, vec3(0.299, 0.587, 0.114)) - 0.46);
          float b2 = max(0.0, dot(s2, vec3(0.299, 0.587, 0.114)) - 0.52);
          bloom += s1 * b1 * 0.095 + s2 * b2 * 0.065;
        }
        vec3 flare = vec3(0.0);
        for (int k = 1; k <= 3; k++) {
          float fk = float(k);
          vec3 fl = texture(uTex, clamp(vUv + vec2(fk * 14.0 * px.x, 0.0), 0.0, 1.0)).rgb;
          vec3 fr = texture(uTex, clamp(vUv - vec2(fk * 14.0 * px.x, 0.0), 0.0, 1.0)).rgb;
          flare += max(vec3(0.0), fl - 0.72) * (0.14 / fk) + max(vec3(0.0), fr - 0.72) * (0.14 / fk);
        }

        vec3 col = base + bloom * vec3(1.18, 1.02, 0.92) + flare * vec3(1.1, 0.96, 0.85);
        col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);
        col *= 1.0 - r2 * 0.42;
        float grain = (hash(vUv * uRes + fract(uTime * 23.7)) - 0.5) * 0.024;
        col = clamp(col + grain, 0.0, 1.0);
        fragColor = vec4(col, 1.0);
      }`;
    const mk = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
      return sh;
    };
    const vs = mk(gl.VERTEX_SHADER, vsSrc), fs = mk(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) { switchTo2DFallback(); return; }
    glProg = gl.createProgram();
    gl.attachShader(glProg, vs); gl.attachShader(glProg, fs); gl.linkProgram(glProg);
    if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) { switchTo2DFallback(); return; }
    gl.useProgram(glProg);
    // Explicit VBO fullscreen quad for full driver compatibility
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(glProg, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    glTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, glTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(glProg, 'uTex'), 0);
    glUni = {
      res: gl.getUniformLocation(glProg, 'uRes'),
      time: gl.getUniformLocation(glProg, 'uTime'),
      bass: gl.getUniformLocation(glProg, 'uBass'),
    };
  }
  initGL();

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
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);
    const vv = window.visualViewport;
    const rw = Math.max(1, Math.round(vv ? vv.width : (document.documentElement.clientWidth || window.innerWidth)));
    const rh = Math.max(1, Math.round(vv ? vv.height : (document.documentElement.clientHeight || window.innerHeight)));
    const pw = Math.round(rw * dpr), ph = Math.round(rh * dpr);
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = sceneA.width = sceneB.width = pw;
      cv.height = sceneA.height = sceneB.height = ph;
    }
    if (gl) gl.viewport(0, 0, cv.width, cv.height);
    const a = rw / rh;
    P = a < 1;
    if (P) { W = 500; H = 500 / a; }
    else { H = 720; W = 720 * a; }
    SC = cv.width / W;
  }
  function scheduleResize() {
    resize();
    setTimeout(resize, 150);
    setTimeout(resize, 400);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', scheduleResize);
  if (screen.orientation && screen.orientation.addEventListener) {
    screen.orientation.addEventListener('change', scheduleResize);
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', resize);
  }

  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => x * x * (3 - 2 * x);
  const easeIn = (x) => x * x * x;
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

  // --- Cinematic Atmosphere & Architecture Helpers (Zero Chinese Text!) ---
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

  // Makoto Shinkai diagonal crepuscular god-rays
  function godRays(c, ox, oy, col, alpha, t) {
    if (alpha <= 0.01) return;
    c.save(); c.globalAlpha *= alpha;
    for (let i = 0; i < 5; i++) {
      const ang = 0.28 + i * 0.14 + Math.sin(t * 0.35 + i) * 0.02;
      const w1 = 22 + i * 10, w2 = 120 + i * 38, len = Math.max(W, H) * 1.15;
      const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
      const q = c.createLinearGradient(ox, oy, ox + dx * len, oy + dy * len);
      q.addColorStop(0, col); q.addColorStop(0.55, col + '44'); q.addColorStop(1, col + '00');
      c.fillStyle = q;
      c.beginPath();
      c.moveTo(ox - nx * w1, oy - ny * w1); c.lineTo(ox + nx * w1, oy + ny * w1);
      c.lineTo(ox + dx * len + nx * w2, oy + dy * len + ny * w2);
      c.lineTo(ox + dx * len - nx * w2, oy + dy * len - ny * w2);
      c.closePath(); c.fill();
    }
    c.restore();
  }

  // Foreground out-of-focus lens bokeh for 3D cinema depth
  function fgBokeh(c, t, alpha, warm = false) {
    if (alpha <= 0.01) return;
    c.save(); c.globalAlpha *= alpha;
    for (let i = 0; i < 5; i++) {
      const side = i % 2 ? 1 : -1;
      const bx = side > 0 ? W * (0.82 + rnd(i) * 0.2) : W * (rnd(i + 4) * 0.18);
      const by = H * (0.14 + rnd(i + 8) * 0.72) + Math.sin(t * 0.8 + i) * 14;
      const br = 36 + rnd(i + 12) * 44;
      const col = warm ? (i % 2 ? AMBER : '#ffe5b8') : (i % 3 === 0 ? AMBER : (i % 3 === 1 ? RED : '#9ed2ff'));
      glow(c, bx, by, br, col, 0.26);
    }
    c.restore();
  }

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

  function city(c, base, scroll, col, win, hs, t = 0) {
    const bw = 72;
    for (let i = -1; i < W / bw + 2; i++) {
      const k = i + Math.floor(scroll / bw);
      const x = i * bw - ((scroll % bw) + bw) % bw;
      const h = (65 + rnd(k) * 175) * hs;
      const top = base - h;
      c.fillStyle = col;
      c.fillRect(x, top, bw - 5, h + 2);
      const style = Math.abs(k) % 4;
      if (style === 0) {
        c.beginPath();
        c.moveTo(x - 6, top + 3); c.quadraticCurveTo(x + (bw - 5) / 2, top - 16, x + bw + 1, top + 3);
        c.closePath(); c.fill();
      } else if (style === 1) {
        c.fillRect(x + (bw - 5) * 0.46, top - 24 * hs, 2.5, 24 * hs);
        if (Math.sin(t * 3 + k) > 0.2) { c.fillStyle = RED; c.fillRect(x + (bw - 5) * 0.46 - 1, top - 26 * hs, 4.5, 4.5); c.fillStyle = col; }
      } else if (style === 2) {
        c.fillRect(x + 10, top - 12, bw - 25, 12);
      }
      for (let j = 0; j < 10; j++) {
        if (rnd(k * 13 + j) > 0.6) {
          c.fillStyle = win;
          c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 1.4 + k * 2 + j);
          c.fillRect(x + 9 + (j % 3) * 18, top + 14 + Math.floor(j / 3) * 20, 6, 8);
        }
      }
      c.globalAlpha = 1;
    }
  }

  // Grounded traditional ribbed red silk lantern mounted on curved wooden eave bracket (replaces floating bell!)
  function eaveLantern(c, x, y, side, a, t = 0) {
    c.save(); c.globalAlpha *= a;
    const sway = Math.sin(t * 1.9 + x) * 3.5;
    const lx = x + side * 46, ly = y + 32;
    // Wooden eaves & bracket anchored to edge
    c.strokeStyle = '#18141a'; c.fillStyle = '#18141a'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x - side * 12, y - 6); c.quadraticCurveTo(x + side * 24, y - 2, lx + side * 10, y - 10); c.stroke();
    c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(x, y + 18); c.lineTo(x + side * 28, y - 3); c.stroke();
    // Hanging cord
    c.strokeStyle = '#3a2220'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(lx, y - 7); c.lineTo(lx + sway, ly - 15); c.stroke();
    // Warm crimson/amber halo
    glow(c, lx + sway, ly, 76, RED, 0.42);
    glow(c, lx + sway, ly, 36, AMBER, 0.34);
    // Horizontal ribbed silk lantern body
    const cx = lx + sway;
    const q = c.createRadialGradient(cx, ly, 2, cx, ly, 20);
    q.addColorStop(0, '#ffcf70'); q.addColorStop(0.45, RED); q.addColorStop(1, '#7a1510');
    c.fillStyle = q;
    c.beginPath(); c.ellipse(cx, ly, 19, 15, 0, 0, TAU); c.fill();
    // Vertical bamboo ribs
    c.strokeStyle = 'rgba(70,12,8,0.6)'; c.lineWidth = 1;
    for (const rx of [-9, 0, 9]) {
      c.beginPath(); c.ellipse(cx, ly, Math.abs(rx) || 2, 15, 0, 0, TAU); c.stroke();
    }
    // Black lacquer top & bottom caps + swaying red tassel
    c.fillStyle = '#160d0c';
    c.fillRect(cx - 8, ly - 17, 16, 4);
    c.fillRect(cx - 7, ly + 13, 14, 4);
    c.strokeStyle = RED; c.lineWidth = 2;
    c.beginPath(); c.moveTo(cx, ly + 17); c.quadraticCurveTo(cx + sway * 0.9, ly + 28, cx + sway * 1.4, ly + 38); c.stroke();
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
    for (let i = 0; i < 7; i++) glow(c, cx - w / 2 + w * (i + 0.5) / 7, y - 10, 20 + Math.sin(t * 2 + i) * 2, RED, 0.85);
  }

  function streetAtmosphere(c, y, t, warm = 0) {
    c.save();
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
      glow(c, lx + 18, topY + 4, 30, warm > 0.4 ? AMBER : '#cde8ff', 0.72);
    }
    const mist = c.createLinearGradient(0, y - 70, 0, y + 35);
    mist.addColorStop(0, 'rgba(180,210,235,0)');
    mist.addColorStop(0.55, warm > 0.4 ? 'rgba(255,220,175,0.12)' : 'rgba(155,195,225,0.1)');
    mist.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = mist; c.fillRect(0, y - 70, W, 105);
    for (let i = 0; i < 14; i++) {
      const bx = ((rnd(i + 71) * W + t * (10 + (i % 3) * 6)) % (W + 80)) - 40;
      const by = H * 0.16 + rnd(i + 91) * (y - H * 0.18);
      const br = (12 + rnd(i + 111) * 26) * (1 + bass * 0.12);
      const col = i % 3 === 0 ? AMBER : (i % 3 === 1 ? RED : '#8ec5fc');
      glow(c, bx, by, br, col, 0.15);
    }
    c.restore();
  }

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

  // --- Expressive Silhouette Characters ---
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
    c.fillStyle = 'rgba(0,0,0,0.42)';
    c.beginPath(); c.ellipse(0, 2, 34, 7, 0, 0, TAU); c.fill();

    const bob = walk ? Math.abs(Math.sin(walk)) * 5 : Math.sin(t * 1.8) * 1.6;
    c.translate(0, -bob);
    c.fillStyle = fill; c.strokeStyle = rim; c.lineWidth = 1.6; c.lineJoin = 'round'; c.lineCap = 'round';
    const draw = () => { c.fill(); c.stroke(); };

    for (const d of [-1, 1]) {
      const lift = walk ? Math.max(0, Math.sin(walk) * d) * 20 : 0;
      c.beginPath();
      c.moveTo(d * 3, -125); c.lineTo(d * 27, -125);
      c.lineTo(d * (girl ? 17 : 22), -8 - lift); c.lineTo(d * (girl ? 24 : 30), -lift); c.lineTo(d * 7, -lift);
      c.closePath(); draw();
    }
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

    c.save(); c.strokeStyle = warmRim; c.globalAlpha *= 0.35; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(13, -250); c.bezierCurveTo(sw, -246, sw + 3, -230, sw - 4, -200); c.stroke();
    c.restore();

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
    if (open > 0.7 && o.rainHit !== false) {
      c.fillStyle = 'rgba(225,244,255,0.85)';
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
      c.globalAlpha = o.ghost; glow(c, R * 0.42, base - 30, 42, AMBER, 0.65 * o.ghost);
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
    umbrella(c, x + hx * s, y + hy * s, s, open ? tilt : 0.06, open, t, {
      ribbon: true,
      drip: open > 0.9 && wet > 0 && o.rainHit !== false,
      ghost: o.ghost || 0,
      rainHit: o.rainHit,
    });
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
      glow(c, 0, 44, 75 * crack, AMBER, 0.65 * crack);
    }
    c.restore();
  }

  function key(c, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k);
    glow(c, 14, 0, 48, AMBER, 0.55);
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

  // Makoto Shinkai streamlined aerodynamic train & catenary station (replaces ugly square box!)
  function drawBulletTrain(c, tx, trackY, speedBlur, t) {
    c.save();
    const carH = 114, carW = 340, gap = 10, topY = trackY - carH - 18;
    // Steel rails & sleepers
    c.fillStyle = '#070f17'; c.fillRect(0, trackY - 8, W, 16);
    c.strokeStyle = 'rgba(145,180,210,0.38)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, trackY - 5); c.lineTo(W, trackY - 5); c.moveTo(0, trackY + 3); c.lineTo(W, trackY + 3); c.stroke();

    // Draw 3 streamlined connected carriages + tapered aerodynamic lead nose on the right
    for (let car = 0; car < 3; car++) {
      const cx = tx + car * (carW + gap);
      const isLead = car === 2;
      // Undercarriage & bogies
      c.fillStyle = '#070d14';
      c.fillRect(cx + 24, trackY - 20, carW - 48, 14);
      for (const bx of [cx + 52, cx + carW - 96]) {
        c.fillStyle = '#111e2b'; c.fillRect(bx, trackY - 18, 44, 10);
        c.fillStyle = '#25394d';
        c.beginPath(); c.arc(bx + 10, trackY - 7, 7, 0, TAU); c.arc(bx + 34, trackY - 7, 7, 0, TAU); c.fill();
      }
      // Sleek body silhouette
      const bodyGrad = c.createLinearGradient(0, topY, 0, trackY - 18);
      bodyGrad.addColorStop(0, '#1e3042'); bodyGrad.addColorStop(0.5, '#12202e'); bodyGrad.addColorStop(1, '#091119');
      c.fillStyle = bodyGrad; c.strokeStyle = 'rgba(165,205,235,0.45)'; c.lineWidth = 1.6;
      c.beginPath();
      if (isLead) {
        c.moveTo(cx, topY);
        c.lineTo(cx + carW - 90, topY);
        c.bezierCurveTo(cx + carW - 22, topY + 6, cx + carW + 26, topY + 58, cx + carW + 32, trackY - 26);
        c.lineTo(cx + carW + 18, trackY - 18);
        c.lineTo(cx, trackY - 18);
      } else {
        c.roundRect(cx, topY, carW, carH, [10, 10, 4, 4]);
      }
      c.closePath(); c.fill(); c.stroke();

      // Gangway connector between cars
      if (!isLead) { c.fillStyle = '#070d14'; c.fillRect(cx + carW, topY + 12, gap, carH - 22); }

      // Crimson-amber accent livery stripe
      c.fillStyle = RED;
      c.fillRect(cx + 4, trackY - 38, isLead ? carW - 14 : carW - 8, 4.5);
      c.fillStyle = AMBER;
      c.fillRect(cx + 4, trackY - 33, isLead ? carW - 24 : carW - 8, 2);

      // Continuous panoramic warm-lit windows with silhouettes & motion-blur streaks
      const winCount = isLead ? 3 : 4;
      const wW = 60, wH = 38, wY = topY + 26;
      for (let w = 0; w < winCount; w++) {
        const wx = cx + 22 + w * 76;
        const wg = c.createLinearGradient(wx, wY, wx, wY + wH);
        wg.addColorStop(0, '#ffe8b0'); wg.addColorStop(1, '#d99142');
        c.fillStyle = wg;
        c.beginPath(); c.roundRect(wx, wY, wW + speedBlur * 95, wH, 6); c.fill();
        // Subtle seated passenger silhouette inside window
        if (speedBlur < 0.4 && rnd(car * 11 + w) > 0.35) {
          c.fillStyle = 'rgba(20,24,34,0.55)';
          c.beginPath(); c.arc(wx + 24, wY + 22, 6, 0, TAU); c.fill();
          c.fillRect(wx + 15, wY + 28, 18, 10);
        }
        // Diagonal glass reflection
        c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(wx + 10, wY + wH - 3); c.lineTo(wx + 24, wY + 3); c.stroke();
        glow(c, wx + wW * 0.5, wY + wH * 0.5, 48, AMBER, 0.22);
      }

      // Lead nose cockpit windshield & glowing warm headlight cone
      if (isLead) {
        c.fillStyle = '#091522';
        c.beginPath();
        c.moveTo(cx + carW - 76, topY + 18);
        c.quadraticCurveTo(cx + carW - 24, topY + 22, cx + carW - 8, topY + 52);
        c.lineTo(cx + carW - 62, topY + 52); c.closePath(); c.fill();
        const hx = cx + carW + 20, hy = trackY - 34;
        glow(c, hx, hy, 55, '#fff3d6', 0.9);
        const beam = c.createLinearGradient(hx, hy, hx + 320, hy + 20);
        beam.addColorStop(0, 'rgba(255,245,215,0.42)'); beam.addColorStop(1, 'rgba(255,245,215,0)');
        c.fillStyle = beam;
        c.beginPath(); c.moveTo(hx, hy - 8); c.lineTo(hx + 320, hy - 48); c.lineTo(hx + 320, hy + 56); c.lineTo(hx, hy + 8); c.closePath(); c.fill();
      }
      // Roof pantograph on middle car
      if (car === 1) {
        c.strokeStyle = '#6c8ba6'; c.lineWidth = 2;
        c.beginPath();
        c.moveTo(cx + 150, topY); c.lineTo(cx + 175, topY - 22); c.lineTo(cx + 155, topY - 44);
        c.moveTo(cx + 135, topY - 44); c.lineTo(cx + 175, topY - 44); c.stroke();
      }
    }
    c.restore();
  }

  const GY = () => H * (P ? 0.9 : 0.93);
  const MX = () => P ? W * 0.43 : W * 0.31;
  const MS = () => P ? 1.12 : 1.15;

  // === 20 AUDIO-LOCKED SCENES ===
  function s1(c, t) { // 0.0 – 5.3: Wide Establishing Overpass — Grounded Anshun Bridge (NO floating bell!)
    sky(c, '#09121b', '#263c50');
    clouds(c, t, H * 0.2, '#162635', '#4c6d85', 0.38);
    const sy = H * 0.34 - t * 0.4;
    glow(c, W * 0.76, sy, 165, '#d2e2ed', 0.42);
    c.fillStyle = '#c4d5e0'; c.beginPath(); c.arc(W * 0.76, sy, 30, 0, TAU); c.fill();
    city(c, H * 0.65, 40, '#182938', '#587892', 1.1, t);
    anshun(c, H * 0.54, '#111f2c', t);
    city(c, H * 0.73, 300, '#0f1d2b', '#88a7be', 0.72, t);
    c.fillStyle = '#081018'; c.fillRect(0, H * 0.73, W, H);
    for (let i = 0; i < 32; i++) {
      const d = i % 2 ? 1 : -1, y = H * 0.75 + (i % 6) * H * 0.025;
      const x = ((rnd(i) * W * 2 + d * t * (850 + rnd(i + 1) * 650)) % (W + 400) + W + 400) % (W + 400) - 200;
      const q = c.createLinearGradient(x, 0, x - d * 150, 0);
      const col = d > 0 ? '#eaf4ff' : RED;
      q.addColorStop(0, col); q.addColorStop(1, col + '00');
      c.strokeStyle = q; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - d * 150, y); c.stroke();
    }
    const x = MX(), y = GY(), s = MS() * 0.9;
    c.fillStyle = '#0b1620'; c.fillRect(0, y, W, H - y);
    hero(c, x, y, s, { t, open: 0, rainHit: false });
    rail(c, y - 140 * s, '#1f374a');
    fgBokeh(c, t, 0.55, false);
  }

  function s2(c, t) { // 5.3 – 8.2: Hear name, open & tilt umbrella (NO floating bell!)
    sky(c, '#0a131c', '#1c3144'); city(c, H * 0.7, 90, '#12212f', '#4d6c85', 1.2, t);
    const y = GY(), s = MS(), x = MX();
    street(c, y - 35, t, '#0b1620');
    streetAtmosphere(c, y - 35, t, 0);
    const open = ease(seg(t, 5.9, 6.7)), tilt = ease(seg(t, 6.5, 7.5)) * 0.39, turn = ease(seg(t, 5.6, 6.1)) * (1 - seg(t, 7.0, 7.6));
    const u = seg(t, 5.3, 8.2);
    for (let i = 0; i < 2; i++) person(c, lerp(-180, W + 160, u) + i * 78, y - 22, s * 0.85, { t: t + i, walk: t * 7 + i * 2, fill: '#16273a', rim: '#5c7d99', alpha: 0.82 });
    hero(c, x, y, s, { t, open, tilt, turn, wet: seg(t, 7.0, 8.1), ghost: seg(t, 6.8, 7.4) * (1 - seg(t, 7.9, 8.2)) * 0.88 });
    rain(c, t, seg(t, 5.3, 6.1), 135, 1, y - 26);
    fgBokeh(c, t, 0.4, false);
  }

  function s3(c, t) { // 8.2 – 15.1: Bustling colorful crosswalk vs lone monochrome isolation
    sky(c, '#1a1330', '#3b2140'); city(c, H * 0.62, 200, '#1c1a35', '#d98b5a', 1.2, t);
    eaveLantern(c, 0, H * 0.22, 1, 0.92, t);
    eaveLantern(c, W, H * 0.26, -1, 0.92, t);
    const y = GY(), s = MS(), x = MX();
    for (let i = 0; i < 7; i++) {
      const lx = (i + 1) * W / 8;
      glow(c, lx, H * 0.16 + Math.sin(i) * 8, 36, '#ff5a3c', 0.65);
      c.fillStyle = RED; c.beginPath(); c.ellipse(lx, H * 0.16 + Math.sin(i) * 8, 11, 9, 0, 0, TAU); c.fill();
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

  function s4(c, t) { // 15.1 – 18.6: Snap padlock shut RIGHT on "khóa chặt" (15.8s) + hold key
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

  function s5(c, t) { // 18.6 – 22.3: Intimate push-in on amber ribbon blooming into warm memory
    sky(c, '#0B141C', '#162635'); anshun(c, H * 0.48, '#14222f', t);
    const y = GY(), s = MS(), x = MX(); street(c, y - 35, t, '#08121a');
    streetAtmosphere(c, y - 35, t, 0.25);
    const k = ease(seg(t, 18.6, 22.3));
    hero(c, x, y, s, { t, open: 1, tilt: 0.39, wet: 1 });
    rail(c, y - 150 * s, '#1f374a'); rain(c, t, 0.8, 130, 1, y - 26);
    const rx = x + (28 + Math.sin(0.39) * -12) * s, ry = y - (190 + 11) * s;
    glow(c, rx, ry, 60 + k * k * Math.max(W, H) * 1.5, AMBER, 0.18 + k * 0.85);
    c.fillStyle = `rgba(255,232,188,${seg(t, 21.5, 22.3)})`; c.fillRect(0, 0, W, H);
  }

  function s6(c, t) { // 22.3 – 29.0: Warm amber Shinkai memory with god-rays
    sky(c, '#5a3a38', '#d99a5b');
    clouds(c, t, H * 0.24, '#b87654', '#ffe2b0', 0.48);
    glow(c, W * 0.75, H * 0.28, 340, '#ffe3ae', 0.75);
    godRays(c, W * 0.75, H * 0.22, '#ffe3ae', 0.22, t);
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
    fgBokeh(c, t, 0.5, true);
    c.fillStyle = `rgba(255,232,188,${1 - seg(t, 22.3, 23.1)})`; c.fillRect(0, 0, W, H);
  }

  function s7(c, t) { // 29.0 – 36.0: 100% DRY Autumn Twilight — Folded umbrella, zero rain, bare thinning trees!
    const p = seg(t, 29, 36.0);
    sky(c, mix('#30203a', '#172034', p), mix('#c46c50', '#38465c', p));
    clouds(c, t, H * 0.24, mix('#6b3f52', '#223045', p), '#f5c289', 0.45 * (1 - p * 0.35));
    glow(c, W * 0.72, H * 0.52, 220, '#f7b277', 0.52 * (1 - p * 0.5));
    city(c, H * 0.72, 120 + t * 18, mix('#2c1d30', '#132230', p), '#d99a55', 0.65 + p * 0.65, t);
    const y = GY(), s = MS(), x = MX();
    // Dry twilight sidewalk (muted warm-cool pavement, no rain ripples)
    c.fillStyle = mix('#1b1621', '#0e1620', p); c.fillRect(0, y - 35, W, H - (y - 35));
    streetAtmosphere(c, y - 35, t, 0.55 * (1 - p));
    const cam = (t - 29) * 110;
    for (let i = 0; i < 14; i++) {
      const tx = i * 165 + i * i * 16 - cam;
      if (tx < -100 || tx > W + 120) continue;
      c.strokeStyle = '#0e1722'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(tx, y - 24); c.lineTo(tx, y - 210);
      c.moveTo(tx, y - 130); c.lineTo(tx - 38, y - 175);
      c.moveTo(tx, y - 150); c.lineTo(tx + 34, y - 190); c.stroke();
    }
    for (let i = 0; i < 28; i++) {
      const lx = ((rnd(i) * W - t * (55 + rnd(i + 2) * 45)) % W + W) % W;
      const ly = ((rnd(i + 5) * H + t * (28 + rnd(i + 3) * 35)) % (H * 0.85));
      c.fillStyle = i % 2 ? '#e07a38' : AMBER; c.globalAlpha = 0.78;
      c.beginPath(); c.ellipse(lx, ly, 5.5, 2.6, t * 2 + i, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    // DRY: folded umbrella, zero wet shoulder, zero rain!
    hero(c, x, y, s, { t, walk: t * 3.8, open: 0, tilt: 0, wet: 0, rainHit: false, rim: mix('#ffd9a8', '#bfe0ff', p) });
  }

  function s8(c, t) { // 36.0 – 42.8: Dry sunset fades (36–38.3s) -> Rain starts & opens umbrella RIGHT on 38.5s!
    const p = ease(seg(t, 36.0, 39.2));
    sky(c, mix('#2b1e36', '#09121c', p), mix('#d47c52', '#17283a', p));
    clouds(c, t, H * 0.25, '#1a2436', '#f2a872', 0.38 * (1 - p * 0.5));
    const sy = lerp(H * 0.56, H * 0.78, p);
    glow(c, W * 0.65, sy, 165, '#f5a264', 0.62 * (1 - p));
    city(c, H * 0.72, 240 + t * 22, '#0f1c29', '#e2a65a', 1.15, t);
    eaveLantern(c, W, H * 0.24, -1, 0.35 + p * 0.65, t);
    const y = GY(), s = MS(), x = MX();
    street(c, y - 35, t, '#0a141e');
    streetAtmosphere(c, y - 35, t, 0.22 * (1 - p));
    // Exact beat-synced weather & umbrella choreography:
    const rainA = ease(seg(t, 38.2, 39.2)) * 0.88;
    const open = ease(seg(t, 38.5, 39.4));
    const tilt = ease(seg(t, 39.2, 40.2)) * 0.39;
    const wet = ease(seg(t, 39.6, 41.2));
    hero(c, x, y, s, { t, walk: t * 5.0, open, tilt, wet, rainHit: rainA > 0.1 });
    rain(c, t, rainA, 135, 1, y - 28);
  }

  function s9(c, t) { // 42.8 – 56.3: Makoto Shinkai Rainy Station + Sleek Aerodynamic Train + "hợp rồi lại tan" (48.5s)
    sky(c, '#08101a', '#17283a');
    city(c, H * 0.62, 400, '#0f1c2a', '#4d6c85', 0.9, t);
    const y = GY(), s = MS() * 0.92;
    const trackY = y - 62;

    // Overhead catenary wires & railway masts
    c.strokeStyle = 'rgba(130,165,195,0.34)'; c.lineWidth = 1.4;
    for (let i = 0; i < 2; i++) {
      const wy = trackY - 178 - i * 16;
      c.beginPath(); c.moveTo(0, wy); c.quadraticCurveTo(W * 0.5, wy + 22, W, wy); c.stroke();
    }
    // Electric catenary spark right on "tan" (48.8–49.4s)!
    if (t > 48.8 && t < 49.45) {
      const sp = 1 - seg(t, 48.8, 49.45);
      glow(c, W * 0.56, trackY - 174, 85 * sp, '#9be8ff', sp * 0.95);
    }

    // Train motion: arrives smoothly (42.8–45.5), pauses (45.5–47.8), accelerates out on "hợp rồi lại tan" (47.8–51.5)!
    let tx = -W * 0.12;
    let speedBlur = 0;
    if (t < 45.5) {
      tx = lerp(-W * 0.72, -W * 0.12, ease(seg(t, 42.8, 45.5)));
      speedBlur = (1 - seg(t, 42.8, 45.2)) * 0.35;
    } else if (t >= 47.8) {
      const dep = easeIn(seg(t, 47.8, 51.6));
      tx = lerp(-W * 0.12, W * 1.45, dep);
      speedBlur = clamp(dep * 1.6, 0, 1);
    }
    if (tx < W * 1.35) drawBulletTrain(c, tx, trackY, speedBlur, t);

    // Station platform canopy, steel pillars & overhead glowing LED clock
    const canopyY = y - 285;
    c.fillStyle = '#0c1622';
    c.beginPath(); c.moveTo(0, canopyY - 22); c.lineTo(W, canopyY + 6); c.lineTo(W, canopyY + 20); c.lineTo(0, canopyY - 2); c.closePath(); c.fill();
    c.strokeStyle = '#2d4860'; c.lineWidth = 2; c.stroke();
    for (const px of [W * 0.12, W * 0.88]) {
      c.fillStyle = '#101d2b'; c.fillRect(px - 6, canopyY, 12, y - canopyY - 30);
      glow(c, px, canopyY + 22, 42, '#d6ebff', 0.38);
    }
    // Overhead platform LED indicator (Vietnamese, zero Chinese!)
    c.fillStyle = '#0a141e'; c.strokeStyle = '#385770'; c.lineWidth = 1.5;
    c.beginPath(); c.roundRect(W * 0.5 - 64, canopyY + 22, 128, 28, 4); c.fill(); c.stroke();
    c.fillStyle = AMBER; c.font = '600 13px "JetBrains Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('GA THÀNH ĐÔ · 02:17', W * 0.5, canopyY + 36);

    // Wet platform foreground + yellow safety tactile line
    street(c, y - 48, t, '#0b1620');
    c.fillStyle = 'rgba(242,184,75,0.45)'; c.fillRect(0, y - 46, W, 3.5);

    if (t < 48.6) {
      const fadeG = 1 - seg(t, 47.6, 48.6);
      person(c, MX() + 112 * s, y - 12, s * 0.92, { t, girl: true, alpha: fadeG, rim: '#ffd99a' });
    }
    hero(c, MX(), y, s, { t, open: 1, tilt: 0.39, wet: 1 });

    // Vietnamese ticket after train departs
    if (t > 50.6) {
      const ta = seg(t, 50.6, 51.4) * (1 - seg(t, 55.2, 56.3));
      c.save(); c.globalAlpha = ta; c.translate(W * 0.72, H * 0.72); c.rotate(-0.07);
      c.fillStyle = '#e8dcc0'; c.beginPath(); c.roundRect(-80, -34, 160, 68, 6); c.fill();
      c.strokeStyle = 'rgba(60,42,22,0.35)'; c.setLineDash([4, 4]);
      c.beginPath(); c.moveTo(-80, -8); c.lineTo(80, -8); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#3c2a16'; c.font = '700 16px "Be Vietnam Pro", sans-serif'; c.textAlign = 'center';
      c.fillText('THÀNH ĐÔ · 02:17', 0, 14); c.restore();
    }
    rain(c, t, 0.78, 130, 1, y - 35);
    fgBokeh(c, t, 0.45, false);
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

  function s12(c, t) { // 82.8 – 98.5: Wide Meditative Piano Solo + Jinjiang River Reflection + Thunder at 97.2s
    const thunder = t >= 97.1 && t < 97.8 ? (1 - seg(t, 97.1, 97.8)) : 0;
    sky(c, mix('#071018', '#2a3d52', thunder * 0.7), mix('#132436', '#6b8aa6', thunder * 0.6));
    clouds(c, t, H * 0.18, '#0f1c29', '#3b5770', 0.42);
    anshun(c, H * 0.36, '#0e1b26', t);
    const wy = H * 0.62;
    street(c, wy, t, '#08131d');
    const x = MX(), s = MS() * 0.84;
    const nudge = Math.sin(seg(t, 95.2, 97.0) * Math.PI) * 0.22;
    const tilt = 0.39 - nudge;
    hero(c, x, wy + 12, s, { t, open: 1, tilt, wet: 1 });
    c.save(); c.globalAlpha = 0.46; c.translate(0, wy * 2 + 24); c.scale(1, -0.82);
    hero(c, x, wy + 12, s, { t, open: 1, tilt, wet: 0, rainHit: false });
    c.restore();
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
      c.fillStyle = `rgba(225,242,255,${thunder * 0.32})`;
      c.fillRect(0, 0, W, H);
    }
  }

  function s13(c, t) { // 98.5 – 107.2: Verse 2A Chengdu warm tea-house with friends
    sky(c, '#0c141d', '#1c2530'); city(c, H * 0.68, 520, '#121d28', '#d99a55', 1.0, t);
    const y = GY(), s = MS() * 0.96, x = MX();
    glow(c, x - 40, y - 260 * s, 230, AMBER, 0.48);
    eaveLantern(c, 0, H * 0.24, 1, 0.95, t);
    street(c, y - 35, t, '#0b141c');
    streetAtmosphere(c, y - 35, t, 0.55);
    person(c, x - 95 * s, y - 10, s * 0.88, { t: t + 1, fill: '#151f2b', rim: '#f0c67d', alpha: 0.78 });
    person(c, x + 98 * s, y - 10, s * 0.88, { t: t + 2, fill: '#151f2b', rim: '#f0c67d', alpha: 0.78 });
    hero(c, x, y, s, { t, open: 0, wet: 0.3, rainHit: false });
    rain(c, t, 0.62, 115, 1, y - 28);
    fgBokeh(c, t, 0.45, true);
  }

  function s14(c, t) { // 107.2 – 111.2: Emotional Close-Up "Nặng hơn cả yêu là THƯƠNG"
    sky(c, '#291c22', '#704938'); glow(c, W * 0.4, H * 0.45, 310, AMBER, 0.55);
    const y = GY(), s = MS() * 1.08, x = MX();
    street(c, y - 35, t, '#1d1418');
    person(c, x + 92 * s, y + 18, s * 0.88, { t, girl: true, fill: '#26181a', rim: '#ffd99a' });
    hero(c, x, y, s, { t, open: 1, tilt: 0.42, wet: 1, fill: '#211518', rim: '#ffd99a' });
    rain(c, t, 0.55, 110, 0.25, y - 25);
    const rp = seg(t, 108.3, 111.0);
    if (rp > 0) {
      c.strokeStyle = `rgba(242,184,75,${(1 - rp) * 0.95})`; c.lineWidth = 3.2;
      c.beginPath(); c.ellipse(x + 20, y - 8, rp * 380, rp * 92, 0, 0, TAU); c.stroke();
    }
    fgBokeh(c, t, 0.55, true);
  }

  function s15(c, t) { // 111.2 – 124.8: Hook 2A Dutch Angle turbulence
    c.save();
    c.translate(W / 2, H / 2); c.rotate(0.058 + Math.sin(t * 2) * 0.01); c.translate(-W / 2, -H / 2);
    s3(c, t);
    rain(c, t, 0.95, 150, 1.35);
    glow(c, W * 0.82, H * 0.28, 70, RED, 0.75 + bass * 0.25);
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

  function s17(c, t) { // 140.1 – 152.6: Bridge A red crosswalk -> straighten umbrella at 148.8s
    sky(c, '#0B141C', '#1b2d3e'); city(c, H * 0.65, 620, '#12212f', '#52738c', 1.1, t);
    const y = GY(), s = MS(), x = MX(); street(c, y - 45, t, '#0a141d');
    streetAtmosphere(c, y - 45, t, 0.2);
    glow(c, W * 0.52, H * 0.24, 62, RED, 0.88);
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

  function s18(c, t) { // 152.6 – 166.0: Bridge B sunset clouds + god-rays reflected in puddle -> green light at 161.5s
    const green = t >= 161.5;
    sky(c, mix('#121e30', '#1a2c3e', seg(t, 152.6, 166)), mix('#2b3b4e', '#594b58', seg(t, 152.6, 166)));
    clouds(c, t, H * 0.22, '#4d3c52', '#f5b884', 0.52);
    godRays(c, W * 0.72, H * 0.18, '#f5c289', 0.18, t);
    city(c, H * 0.65, 640, '#162433', '#7f9cb2', 1.1, t);
    const y = GY(), s = MS(), x = MX(); street(c, y - 45, t, '#0c1620');
    const sigCol = green ? '#34d399' : RED;
    glow(c, W * 0.52, H * 0.24, 62, sigCol, 0.88);
    c.fillStyle = sigCol; c.beginPath(); c.arc(W * 0.52, H * 0.24, 10, 0, TAU); c.fill();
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
    rain(c, t, 0.5, 105, 1, y - 35);
  }

  function s19(c, t) { // 166.0 – 198.0: Outro Hook — cross street, rain clears, fold umbrella, dawn god-rays rise
    const dawn = ease(seg(t, 174.0, 197.0));
    sky(c, mix('#0d1926', '#283B52', dawn), mix('#1e3144', '#E8B892', dawn));
    clouds(c, t, H * 0.24, mix('#1a2b3d', '#8c6978', dawn), mix('#5a7a96', '#ffe4be', dawn), 0.45);
    if (dawn > 0.2) {
      glow(c, W * 0.62, H * 0.54, 340, '#ffdcb0', dawn * 0.75);
      godRays(c, W * 0.62, H * 0.48, '#ffe2b8', dawn * 0.24, t);
    }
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

  function s20(c, t) { // 198.0 – 202.0: Golden Dawn Finale + God-Rays + Title Card
    sky(c, '#283B52', '#E8B892');
    clouds(c, t, H * 0.22, '#9e7682', '#fff0d6', 0.5);
    glow(c, W * 0.5, H * 0.5, 380, '#fff0d4', 0.82);
    godRays(c, W * 0.5, H * 0.45, '#fff0d4', 0.26, t);
    city(c, H * 0.7, 1210 + (t - 198) * 10, '#3d3952', '#f2cb8a', 0.95, t);
    anshun(c, H * 0.52, '#493f5a', t);
    const y = GY(), s = MS() * 0.92;
    street(c, y - 38, t, '#2b2d40');
    hero(c, W * 0.5, y, s, { t, walk: t * 4.2, open: 0, tilt: 0, wet: 0, rim: '#ffe2b8', rainHit: false });
    fgBokeh(c, t, 0.5, true);

    const a = ease(seg(t, 198.0, 199.2)) * (1 - seg(t, 200.8, 202.0));
    c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fff9ef'; c.font = `800 ${P ? 46 : 76}px "Be Vietnam Pro", sans-serif`;
    c.fillText('THÀNH ĐÔ', W * 0.5, H * 0.3);
    c.fillStyle = AMBER; c.font = `600 ${P ? 14 : 18}px "JetBrains Mono", monospace`;
    c.fillText('GURBANE  ·  KÝ ỨC VẸN NGUYÊN', W * 0.5, H * 0.3 + (P ? 44 : 58));
    c.restore();
  }

  // --- Integrated Indie-Film Kinetic Lyrics (rendered BEFORE WebGL2 bloom so text glows organically!) ---
  function drawLyrics(t) {
    const c = D.lyrics.find((l) => t >= l.a && t < l.b);
    if (!c) return;
    const isAccent = Boolean(c.accent);
    const size = P ? (isAccent ? 28 : 25) : (isAccent ? 42 : 34);
    const maxW = P ? W * 0.86 : (isAccent ? W * 0.44 : W * 0.4);
    const cx = P ? W * 0.5 : (isAccent ? W * 0.72 : W * 0.73);
    const cy = P ? H * 0.14 : (isAccent ? H * 0.34 : H * 0.38);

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

    // Subtle cinema hairline ornament on accent moments
    if (isAccent) {
      const lineK = ease(seg(t, c.a, c.a + 0.4)) * fadeOut;
      g.strokeStyle = AMBER; g.globalAlpha = lineK * 0.65; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(cx - 70 * lineK, cy - size * 0.9); g.lineTo(cx + 70 * lineK, cy - size * 0.9); c && g.stroke();
    }

    rows.forEach((r, ri) => {
      let x = cx - g.measureText(r.join(' ')).width / 2;
      for (const w of r) {
        const k = ease(seg(t, c.a + dur * n / words.length, c.a + dur * n / words.length + 0.22));
        const y = cy + ri * size * 1.35 - (1 - k) * 6 - bass * 4 * k;
        g.globalAlpha = lerp(0.18, 1, k) * fadeOut;
        g.fillStyle = 'rgba(5,9,13,0.68)'; g.fillText(w, x + 2, y + 2);
        g.fillStyle = (isAccent && (w.toUpperCase() === 'THƯƠNG' || w.toUpperCase() === 'KHÁC')) ? AMBER : '#f1f7fd';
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
        g.fillStyle = 'rgba(5,9,13,0.68)'; g.fillText(c.sub, cx + 1.5, sy + 1.5);
        g.fillStyle = AMBER; g.fillText(c.sub, cx, sy);
      }
    }
    g.restore();
  }

  // --- Exact Audio-Verified Scene Timeline + Dynamic Cinema Camera Framing ---
  // Each scene: [start, renderFn, { z0, z1, px, py }]
  const SCENES = [
    [0.0,   s1,  { z0: 0.96, z1: 1.03, px: -10, py: 0 }],
    [5.3,   s2,  { z0: 1.00, z1: 1.06, px: 12,  py: 0 }],
    [8.2,   s3,  { z0: 1.00, z1: 1.04, px: -14, py: 0 }],
    [15.1,  s4,  { z0: 1.02, z1: 1.08, px: 0,   py: 0 }],
    [18.6,  s5,  { z0: 1.02, z1: 1.14, px: 18,  py: -8 }],
    [22.3,  s6,  { z0: 1.00, z1: 1.05, px: -16, py: 0 }],
    [29.0,  s7,  { z0: 0.98, z1: 1.04, px: -18, py: 0 }],
    [36.0,  s8,  { z0: 1.00, z1: 1.06, px: 10,  py: 0 }],
    [42.8,  s9,  { z0: 0.97, z1: 1.03, px: -14, py: 0 }],
    [56.3,  s10, { z0: 1.00, z1: 1.05, px: 12,  py: 0 }],
    [70.0,  s11, { z0: 1.02, z1: 1.08, px: 0,   py: 0 }],
    [82.8,  s12, { z0: 0.96, z1: 1.04, px: -12, py: 0 }],
    [98.5,  s13, { z0: 1.00, z1: 1.06, px: 10,  py: 0 }],
    [107.2, s14, { z0: 1.04, z1: 1.12, px: 12,  py: -10 }],
    [111.2, s15, { z0: 1.02, z1: 1.07, px: -10, py: 0 }],
    [124.8, s16, { z0: 1.03, z1: 1.10, px: 0,   py: 0 }],
    [140.1, s17, { z0: 1.00, z1: 1.08, px: 14,  py: 0 }],
    [152.6, s18, { z0: 1.00, z1: 1.05, px: -10, py: 0 }],
    [166.0, s19, { z0: 0.98, z1: 1.04, px: -14, py: 0 }],
    [198.0, s20, { z0: 1.00, z1: 1.05, px: 0,   py: -6 }],
  ];

  function renderWithCam(targetCtx, entry, sEnd, t) {
    const [sStart, fn, cam] = entry;
    const p = seg(t, sStart, sEnd);
    targetCtx.setTransform(SC, 0, 0, SC, 0, 0);
    targetCtx.save();
    const z = lerp(cam.z0, cam.z1, p) + bass * 0.009;
    const ox = lerp(-cam.px, cam.px, p);
    const oy = lerp(0, cam.py, p);
    targetCtx.translate(W / 2 + ox, H / 2 + oy);
    targetCtx.scale(z, z);
    targetCtx.translate(-W / 2, -H / 2);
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
      renderWithCam(g, SCENES[i - 1], sStart, t);
      renderWithCam(bg, SCENES[i], sEnd, t);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.save();
      g.globalAlpha = ease(d / TR);
      g.drawImage(sceneB, 0, 0);
      g.restore();
      g.setTransform(SC, 0, 0, SC, 0, 0);
    } else {
      renderWithCam(g, SCENES[i], sEnd, t);
    }

    if (started) drawLyrics(t);

    // Output through WebGL2 optical cinema shader (desktop) or direct 2D canvas (mobile / fallback)
    if (gl && glProg) {
      gl.viewport(0, 0, cv.width, cv.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, glTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sceneA);
      gl.uniform2f(glUni.res, cv.width, cv.height);
      gl.uniform1f(glUni.time, t);
      gl.uniform1f(glUni.bass, bass);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else if (fallback2d) {
      // Soft cinema vignette on 2D mobile/fallback path
      const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.max(W, H) * 0.78);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.45)');
      g.fillStyle = v; g.fillRect(0, 0, W, H);
      fallback2d.drawImage(sceneA, 0, 0, cv.width, cv.height);
    }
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
    resize();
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
