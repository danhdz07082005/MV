(() => {
  'use strict';

  const D = window.MV_DATA;
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d', { alpha: false });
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
  const BARS = 84;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  let W = 0, H = 0, dpr = 1;
  let cityLayers = [], rain = [], drops = [], shatterPts = [], sparks = [];
  let eyeCanvas = null, heartCanvas = null;
  let audioCtx = null, analyser = null, freqData = null, useSynthBeat = false;
  let bass = 0, started = false, freezeT = null, prevNow = 0;

  // Support freeze-frame QA via ?t=SECONDS&pause=1
  const params = new URLSearchParams(window.location.search);
  if (params.has('t')) {
    freezeT = parseFloat(params.get('t')) || 0;
    started = true;
    startScreen.classList.add('hidden');
  }

  // --- Web Audio API ---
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
      if (raw > 0.01) { bass = lerp(bass, raw, 0.3); return; }
    }
    const ph = (t * 2.25) % 1;
    bass = Math.pow(1 - ph, 3.5) * 0.65;
  }

  // --- Offscreen Pre-baked High-Density ASCII Art (60fps!) ---
  function bakeAsciiEye() {
    eyeCanvas = document.createElement('canvas');
    eyeCanvas.width = Math.max(1, Math.floor(W));
    eyeCanvas.height = Math.max(1, Math.floor(H));
    const g = eyeCanvas.getContext('2d');
    const cx = W * 0.5, cy = H * 0.48;
    const rx = Math.min(W * 0.44, H * 0.78);
    const ry = rx * 0.5;
    const irisR = ry * 0.72;
    const pupilR = ry * 0.27;
    const toks = ['em=', 'cơ', '[i]', 'ng=', 'anh', 'ký', 'ức', '()', '{}', '01', '::', '=>'];
    const stepX = Math.max(10, Math.round(W / 92));
    const stepY = Math.max(9, Math.round(H / 64));

    g.font = `600 ${Math.max(8, Math.round(stepY * 0.88))}px "JetBrains Mono", monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    let k = 0;
    for (let y = stepY; y < H - 30; y += stepY) {
      for (let x = stepX; x < W - stepX; x += stepX) {
        const dx = x - cx, dy = y - cy;
        const nx = dx / rx, ny = dy / ry;
        const d = Math.hypot(dx, dy);
        if (d < pupilR * 1.04) continue;
        const lidCurve = (1 - nx * nx) * 1.02;
        const inEye = Math.abs(nx) < 1.02 && Math.abs(ny) < lidCurve;
        const tok = toks[(k++ * 7 + Math.floor(x / 19)) % toks.length];

        if (d < irisR) {
          const u = (d - pupilR) / (irisR - pupilR);
          const ang = Math.atan2(dy, dx);
          const hue = (ang / TAU + 1) % 1;
          if (u < 0.25) g.fillStyle = `rgba(255,210,165,${0.75 + (1 - u) * 0.25})`;
          else if (hue < 0.35) g.fillStyle = `rgba(244,114,182,${0.55 + (1 - u) * 0.4})`;
          else if (hue < 0.68) g.fillStyle = `rgba(125,211,252,${0.55 + (1 - u) * 0.4})`;
          else g.fillStyle = `rgba(192,132,252,${0.55 + (1 - u) * 0.4})`;
          g.fillText(tok, x, y);
        } else if (inEye) {
          const rim = Math.abs(lidCurve - Math.abs(ny));
          if (rim < 0.14) g.fillStyle = 'rgba(186,230,253,0.72)';
          else g.fillStyle = 'rgba(71,105,155,0.28)';
          g.fillText(tok, x, y);
        } else if (Math.abs(ny) < lidCurve + 0.32 && Math.abs(nx) < 1.18) {
          // Subtle outer eyelash texture
          if ((x + y) % 3 !== 0) continue;
          g.fillStyle = 'rgba(148,185,235,0.22)';
          g.fillText(tok, x, y);
        }
      }
    }
  }

  function heartPath(g, cx, cy, s) {
    g.beginPath();
    g.moveTo(cx, cy + s * 0.88);
    g.bezierCurveTo(cx - s * 1.35, cy + s * 0.1, cx - s * 1.25, cy - s * 0.95, cx, cy - s * 0.34);
    g.bezierCurveTo(cx + s * 1.25, cy - s * 0.95, cx + s * 1.35, cy + s * 0.1, cx, cy + s * 0.88);
    g.closePath();
  }

  function bakeAsciiHeart() {
    heartCanvas = document.createElement('canvas');
    heartCanvas.width = Math.max(1, Math.floor(W));
    heartCanvas.height = Math.max(1, Math.floor(H));
    const g = heartCanvas.getContext('2d');
    const cx = W * 0.5, cy = H * 0.48;
    const sc = Math.min(W, H) * 0.33;
    const toks = ['e', 'm', 'a', 'n', 'h', '0', '1', '+', ':', '*', '·'];
    const step = Math.max(7, Math.round(Math.min(W, H) / 86));

    g.font = `700 ${Math.max(7, Math.round(step * 0.95))}px "JetBrains Mono", monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    let k = 0;
    for (let y = cy - sc * 1.15; y <= cy + sc * 1.15; y += step) {
      for (let x = cx - sc * 1.3; x <= cx + sc * 1.3; x += step) {
        const hx = (x - cx) / (sc * 0.92);
        const hy = -(y - cy) / (sc * 0.92) + 0.12;
        const eq = Math.pow(hx * hx + hy * hy - 1, 3) - hx * hx * hy * hy * hy;
        if (eq > 0) continue;
        const d = Math.hypot(hx, hy);
        if (d < 0.34) continue;
        const tok = toks[(k++ * 5) % toks.length];
        if (eq > -0.16) g.fillStyle = 'rgba(255,228,236,0.92)';
        else if (d < 0.58) g.fillStyle = 'rgba(253,186,116,0.82)';
        else g.fillStyle = 'rgba(244,114,182,0.75)';
        g.fillText(tok, x, y);
      }
    }
  }

  function buildAssets() {
    const r = rng(202705);
    const horizon = H * 0.68;

    // 3-layer detailed city skyline
    cityLayers = [0, 1, 2].map((layer) => {
      const list = [];
      let x = -15;
      while (x < W + 30) {
        const bw = (layer === 0 ? 34 : layer === 1 ? 42 : 52) + r() * 44;
        const bh = (layer === 0 ? H * 0.28 : layer === 1 ? H * 0.22 : H * 0.16) * (0.45 + r() * 0.85);
        const wins = [];
        const cols = Math.max(2, Math.floor((bw - 8) / 8));
        const rows = Math.max(3, Math.floor((bh - 10) / 10));
        for (let ry = 0; ry < rows; ry++) {
          for (let cx = 0; cx < cols; cx++) {
            if (r() < (layer === 2 ? 0.42 : 0.3)) {
              wins.push({
                ox: 5 + cx * ((bw - 10) / cols),
                oy: 6 + ry * 10,
                w: 3 + (r() < 0.3 ? 1.5 : 0),
                h: 4.5,
                warm: r() < 0.72,
                tw: r() * TAU,
              });
            }
          }
        }
        list.push({ x, w: bw, h: bh, y: horizon, wins });
        x += bw - (4 + r() * 10);
      }
      return list;
    });

    rain = Array.from({ length: 180 }, () => ({
      x: r() * W, y: r() * H, len: 14 + r() * 24, spd: 520 + r() * 420,
    }));

    drops = Array.from({ length: 14 }, () => ({
      x: W * (0.06 + r() * 0.88), y: H * (0.08 + r() * 0.75), r: 6 + r() * 14, vy: 2 + r() * 6,
    }));

    shatterPts = Array.from({ length: 240 }, () => ({
      x: W * (0.2 + r() * 0.6), y: H * (0.44 + r() * 0.38),
      vx: (r() - 0.5) * 28, vy: 18 + r() * 52, s: 1.2 + r() * 2.4,
      c: r() < 0.55 ? '#f9a8d4' : '#ffffff', ph: r() * TAU,
    }));

    sparks = Array.from({ length: 65 }, () => ({
      ang: r() * TAU, rad: 0.1 + r() * 0.9, y: r(), spd: 0.4 + r() * 0.8, s: 1.2 + r() * 2.2,
    }));

    bakeAsciiEye();
    bakeAsciiHeart();
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildAssets();
  }

  // --- Shared Art Primitives (Faithful to the 11 TikTok Frames) ---
  function drawCity(t, palette = 'night') {
    const horizon = H * 0.68;
    const isSunrise = palette === 'sunrise';
    const isDusk = palette === 'dusk';

    const layerCols = isSunrise
      ? ['#9d6b99', '#774c82', '#4c3264']
      : isDusk
      ? ['#24335c', '#182444', '#0e172f']
      : ['#162442', '#0f1b33', '#091020'];

    cityLayers.forEach((layer, li) => {
      for (const b of layer) {
        const top = horizon - b.h;
        ctx.fillStyle = layerCols[li];
        ctx.fillRect(b.x, top, b.w, b.h + 1);
        for (const w of b.wins) {
          const flick = 0.5 + 0.5 * Math.sin(t * 1.3 + w.tw);
          if (flick < 0.25) continue;
          ctx.fillStyle = w.warm
            ? `rgba(255,228,168,${(0.32 + li * 0.22) * flick})`
            : `rgba(147,210,255,${(0.24 + li * 0.16) * flick})`;
          ctx.fillRect(b.x + w.ox, top + w.oy, w.w, w.h);
        }
      }
    });

    // Water reflection band
    const wg = ctx.createLinearGradient(0, horizon, 0, H);
    if (isSunrise) {
      wg.addColorStop(0, 'rgba(244,174,158,0.45)');
      wg.addColorStop(0.5, 'rgba(84,54,104,0.75)');
      wg.addColorStop(1, 'rgba(24,18,38,0.96)');
    } else if (isDusk) {
      wg.addColorStop(0, 'rgba(42,60,104,0.65)');
      wg.addColorStop(1, 'rgba(8,14,28,0.96)');
    } else {
      wg.addColorStop(0, 'rgba(18,34,66,0.7)');
      wg.addColorStop(1, 'rgba(4,8,18,0.98)');
    }
    ctx.fillStyle = wg;
    ctx.fillRect(0, horizon, W, H - horizon);

    // Reflected shimmering window columns in water
    const fg = cityLayers[2];
    for (let i = 0; i < fg.length; i++) {
      const b = fg[i];
      for (let wi = 0; wi < b.wins.length; wi += 3) {
        const w = b.wins[wi];
        const ry = horizon + (b.h - w.oy) * 0.55;
        if (ry > H - 24) continue;
        const shim = Math.sin(t * 2.4 + w.tw) * 2.5;
        ctx.fillStyle = w.warm ? 'rgba(255,220,150,0.22)' : 'rgba(125,211,252,0.16)';
        ctx.fillRect(b.x + w.ox + shim, ry, w.w * 1.4, 2.5);
      }
    }
  }

  function drawRain(dt, alpha = 0.36) {
    ctx.strokeStyle = `rgba(186,230,253,${alpha})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const r of rain) {
      r.x -= r.spd * 0.14 * dt;
      r.y += r.spd * dt;
      if (r.y > H + 20 || r.x < -20) { r.x = Math.random() * (W + 140); r.y = -20; }
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.len * 0.14, r.y + r.len);
    }
    ctx.stroke();
  }

  // Realistic refractive glass lens water droplets (Frame 00:05)
  function drawGlassDrops(dt) {
    for (const d of drops) {
      d.y += d.vy * dt * 0.2;
      if (d.y > H + 24) d.y = -18;
      ctx.save();
      const g = ctx.createRadialGradient(d.x - d.r * 0.28, d.y - d.r * 0.28, d.r * 0.1, d.x, d.y, d.r);
      g.addColorStop(0, 'rgba(255,255,255,0.48)');
      g.addColorStop(0.55, 'rgba(148,205,255,0.16)');
      g.addColorStop(0.88, 'rgba(10,20,40,0.42)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, TAU);
      ctx.fill();
      // Crisp specular highlight arc
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * 0.72, Math.PI * 1.12, Math.PI * 1.52);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Sleek rounded anime/flat-illustration couple silhouette (Frames 00:12 & 00:28)
  function drawCouple(cx, footY, scale, holdingUmbrella = false) {
    ctx.save();
    ctx.translate(cx, footY);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#0a0f1c';
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 1.35;

    // Boy (left) — rounded jacket torso & slim legs
    ctx.beginPath();
    ctx.roundRect(-34, -84, 30, 52, [12, 12, 5, 5]);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-25, -32); ctx.lineTo(-25, 0);
    ctx.moveTo(-13, -32); ctx.lineTo(-13, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-19, -98, 12.5, 0, TAU);
    ctx.fill(); ctx.stroke();

    if (holdingUmbrella) {
      // Extended arm holding umbrella handle
      ctx.beginPath();
      ctx.moveTo(-5, -72);
      ctx.lineTo(4, -86);
      ctx.stroke();
    }

    // Girl (right) — graceful long hair + A-line dress
    ctx.beginPath();
    ctx.moveTo(14, -84);
    ctx.quadraticCurveTo(22, -88, 30, -84);
    ctx.lineTo(38, -26);
    ctx.quadraticCurveTo(22, -22, 6, -26);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(17, -25); ctx.lineTo(17, 0);
    ctx.moveTo(27, -25); ctx.lineTo(27, 0);
    ctx.stroke();
    // Hair & head silhouette
    ctx.beginPath();
    ctx.arc(22, -94, 11.5, 0, TAU);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // --- 11 Dedicated Scene Renderers ---

  // S1: Full-width Frosted Code Editor over Rainy City + Lens Droplets (Frame 00:05)
  function renderCodeRain(sc, t, dt) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#070f21'); bg.addColorStop(0.68, '#132445'); bg.addColorStop(1, '#050a16');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    drawCity(t, 'night');
    drawRain(dt, 0.35);

    const local = t - sc.s;
    const isGlitch = t >= sc.glitchAt;
    const cardW = Math.min(W * 0.84, 860);
    const cardH = Math.min(H * 0.56, 360);
    const x0 = (W - cardW) / 2;
    const y0 = (H - cardH) / 2 - 14;
    const gx = isGlitch ? (Math.sin(t * 70) * 3) : 0;

    ctx.save();
    ctx.translate(gx, 0);
    // Frosted card
    ctx.fillStyle = 'rgba(7, 15, 32, 0.68)';
    ctx.strokeStyle = isGlitch ? 'rgba(248, 113, 113, 0.78)' : 'rgba(125, 211, 252, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x0, y0, cardW, cardH, 14);
    ctx.fill(); ctx.stroke();

    // Monospace syntax-highlighted lines typing progressively
    const fz = Math.round(clamp(cardW / 32, 14, 27));
    ctx.font = `600 ${fz}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'middle';
    const totalChars = sc.lines.reduce((acc, ln) => acc + ln.reduce((a, p) => a + p.t.length, 0), 0);
    const visibleChars = Math.floor(clamp(local / 8.5) * (totalChars + 12));
    const countVal = Math.floor(1240 + Math.pow(clamp(local / (sc.e - sc.s)), 1.6) * 64000).toLocaleString('vi-VN');

    let consumed = 0;
    const lineGap = cardH * 0.19;
    sc.lines.forEach((parts, li) => {
      const ly = y0 + cardH * 0.17 + li * lineGap;
      const lx = x0 + 26;
      ctx.fillStyle = 'rgba(148,163,184,0.45)';
      ctx.fillText(String(li + 1), lx, ly);

      let curX = lx + fz * 1.8;
      for (const p of parts) {
        const rem = visibleChars - consumed;
        consumed += p.t.length;
        if (rem <= 0) break;
        const txt = p.t.slice(0, rem);
        if (isGlitch) {
          ctx.fillStyle = 'rgba(244,63,94,0.55)'; ctx.fillText(txt, curX - 2.5, ly);
          ctx.fillStyle = 'rgba(56,189,248,0.55)'; ctx.fillText(txt, curX + 2.5, ly);
        }
        ctx.fillStyle = p.c;
        ctx.fillText(txt, curX, ly);
        curX += ctx.measureText(txt).width;
      }
      if (li === sc.counterLine && visibleChars >= consumed) {
        const cStr = `${countVal} ${sc.counterUnit}`;
        ctx.fillStyle = '#4ade80';
        ctx.fillText(cStr, curX, ly);
        curX += ctx.measureText(cStr).width;
      }
      if (visibleChars <= consumed && visibleChars > consumed - parts.reduce((a, p) => a + p.t.length, 0)) {
        if (Math.floor(t * 2.5) % 2 === 0) {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(curX + 4, ly - fz * 0.55, 3, fz * 1.1);
        }
      }
    });

    // Full-width red alert banner (Frame 00:05)
    if (isGlitch) {
      const ah = Math.max(36, fz * 1.65);
      const ay = y0 + cardH - ah - 14;
      ctx.fillStyle = 'rgba(205, 32, 32, 0.88)';
      ctx.beginPath();
      ctx.roundRect(x0 + 18, ay, cardW - 36, ah, 7);
      ctx.fill();
      ctx.fillStyle = '#fff5f5';
      ctx.font = `700 ${Math.round(fz * 0.78)}px "JetBrains Mono", monospace`;
      ctx.fillText(sc.alert, x0 + 34, ay + ah / 2);
    }
    ctx.restore();

    drawGlassDrops(dt);
  }

  // S2: Giant Glowing Title + Soft Mirror Reflection (Frame 00:07)
  function renderMirrorTitle(sc, t) {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.48, 20, W * 0.5, H * 0.48, W * 0.7);
    bg.addColorStop(0, '#132242'); bg.addColorStop(1, '#040812');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const item = [...sc.titles].reverse().find((x) => t >= x.t) || sc.titles[0];
    let sz = Math.round(clamp(W * 0.095, 34, 112));
    ctx.font = `900 ${sz}px "Be Vietnam Pro", sans-serif`;
    while (ctx.measureText(item.text).width > W * 0.88 && sz > 24) {
      sz -= 3;
      ctx.font = `900 ${sz}px "Be Vietnam Pro", sans-serif`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cy = H * 0.45;
    // Soft bloom halo layers (no expensive shadowBlur!)
    ctx.fillStyle = 'rgba(125,211,252,0.18)';
    for (const [ox, oy] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) ctx.fillText(item.text, W * 0.5 + ox, cy + oy);
    ctx.fillStyle = '#f8fbff';
    ctx.fillText(item.text, W * 0.5, cy);

    // Inverted soft water reflection
    ctx.save();
    ctx.translate(W * 0.5, cy + sz * 0.92);
    ctx.scale(1, -0.82);
    const rg = ctx.createLinearGradient(0, -sz * 0.5, 0, sz * 0.5);
    rg.addColorStop(0, 'rgba(186,230,253,0.02)');
    rg.addColorStop(1, 'rgba(186,230,253,0.38)');
    ctx.fillStyle = rg;
    ctx.fillText(item.text, 0, 0);
    ctx.restore();
  }

  // S3: Ultra-Dense ASCII Eye + Sunset Cityscape Portal in Pupil (Frame 00:08)
  function renderAsciiEye(t) {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.48, 20, W * 0.5, H * 0.48, W * 0.72);
    bg.addColorStop(0, '#141736'); bg.addColorStop(1, '#050814');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const pulse = 1 + bass * 0.045;
    ctx.save();
    ctx.translate(W * 0.5, H * 0.48);
    ctx.scale(pulse, pulse);
    ctx.drawImage(eyeCanvas, -W * 0.5, -H * 0.48);

    // Circular sunset portal inside the pupil
    const r = Math.min(W * 0.44, H * 0.78) * 0.5 * 0.27;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.clip();
    const pg = ctx.createLinearGradient(0, -r, 0, r);
    pg.addColorStop(0, '#fb923c'); pg.addColorStop(0.55, '#f97316'); pg.addColorStop(0.7, '#1e293b'); pg.addColorStop(1, '#060a14');
    ctx.fillStyle = pg;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    // Tiny sun & skyline inside pupil
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.18, r * 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0b1120';
    for (let i = -5; i <= 5; i++) ctx.fillRect(i * (r * 0.22), r * (0.05 + (Math.abs(i) % 3) * 0.08), r * 0.18, r);
    drawCouple(0, r * 0.72, r / 120, false);
    ctx.restore();
  }

  // S4: Rainy City + Glowing Elliptical Water Portal + Bottom Code (Frame 00:09)
  function renderPortalCity(sc, t, dt) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#081226'); bg.addColorStop(0.68, '#193058'); bg.addColorStop(1, '#060b16');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    drawCity(t, 'night');
    drawRain(dt, 0.38);

    // Glowing elliptical portal on water
    const px = W * 0.5, py = H * 0.77;
    const rx = Math.min(W * 0.22, 220), ry = rx * 0.32;
    const pg = ctx.createRadialGradient(px, py, 6, px, py, rx * 1.15);
    pg.addColorStop(0, 'rgba(254,240,138,0.68)');
    pg.addColorStop(0.45, 'rgba(56,189,248,0.38)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(px, py, rx * 1.2, ry * 1.5, 0, 0, TAU); ctx.fill();

    for (let i = 0; i < 3; i++) {
      const p = ((t * 0.55 + i / 3) % 1);
      ctx.strokeStyle = `rgba(224,242,254,${(1 - p) * 0.78})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(px, py, rx * (0.35 + p * 0.85), ry * (0.35 + p * 0.85), 0, 0, TAU);
      ctx.stroke();
    }
    // Rising golden sparks from portal
    for (const sp of sparks) {
      const yProg = (sp.y + t * sp.spd * 0.5) % 1;
      const sx = px + Math.cos(sp.ang + t) * rx * 0.65 * sp.rad * (1 - yProg * 0.3);
      const sy = py - yProg * H * 0.26;
      ctx.fillStyle = `rgba(254,240,138,${(1 - yProg) * 0.85})`;
      ctx.beginPath(); ctx.arc(sx, sy, sp.s, 0, TAU); ctx.fill();
    }

    // Floating monospace code at top-left
    const item = [...sc.code].reverse().find((x) => t >= x.t) || sc.code[0];
    drawFloatingCode(item.l1, item.l2, W * 0.08, H * 0.2, t - item.t);
  }

  // S5: Glowing Orange Umbrella + Sleek Couple + Left Code (Frame 00:12)
  function renderUmbrella(sc, t, dt) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#071124'); bg.addColorStop(0.68, '#142748'); bg.addColorStop(1, '#050914');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    drawCity(t, 'night');

    const ux = W * 0.64, uy = H * 0.79;
    const scU = clamp(H / 540, 0.78, 1.35);

    // Warm golden spotlight cone under umbrella
    const cone = ctx.createRadialGradient(ux, uy - 145 * scU, 10, ux, uy - 60 * scU, 190 * scU);
    cone.addColorStop(0, 'rgba(253,224,71,0.52)');
    cone.addColorStop(0.5, 'rgba(249,115,22,0.22)');
    cone.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(ux - 95 * scU, uy - 125 * scU);
    ctx.lineTo(ux + 95 * scU, uy - 125 * scU);
    ctx.lineTo(ux + 150 * scU, uy + 20 * scU);
    ctx.lineTo(ux - 150 * scU, uy + 20 * scU);
    ctx.closePath();
    ctx.fill();

    // Umbrella handle
    ctx.strokeStyle = 'rgba(254,240,138,0.88)';
    ctx.lineWidth = 2.4 * scU;
    ctx.beginPath();
    ctx.moveTo(ux + 4 * scU, uy - 86 * scU);
    ctx.lineTo(ux + 4 * scU, uy - 175 * scU);
    ctx.stroke();

    // Glowing orange umbrella dome
    const ug = ctx.createLinearGradient(ux, uy - 210 * scU, ux, uy - 125 * scU);
    ug.addColorStop(0, '#fde047'); ug.addColorStop(0.45, '#fb923c'); ug.addColorStop(1, '#ea580c');
    ctx.fillStyle = ug;
    ctx.beginPath();
    ctx.ellipse(ux + 4 * scU, uy - 124 * scU, 118 * scU, 64 * scU, 0, Math.PI, 0, false);
    ctx.quadraticCurveTo(ux + 4 * scU, uy - 138 * scU, ux - 114 * scU, uy - 124 * scU);
    ctx.closePath();
    ctx.fill();

    // Tiny sparkling raindrop splashes bouncing off top of umbrella
    for (let i = 0; i < 18; i++) {
      const ang = Math.PI + (i / 17) * Math.PI;
      const bx = ux + 4 * scU + Math.cos(ang) * 114 * scU;
      const by = uy - 124 * scU + Math.sin(ang) * 62 * scU - Math.abs(Math.sin(t * 7 + i * 2.3)) * 10;
      ctx.fillStyle = 'rgba(254,240,138,0.82)';
      ctx.beginPath(); ctx.arc(bx, by, 1.8, 0, TAU); ctx.fill();
    }

    drawCouple(ux, uy, scU, true);
    drawRain(dt, 0.34);

    // Left-aligned floating code (Frame 00:12)
    const item = [...sc.code].reverse().find((x) => t >= x.t) || sc.code[0];
    drawFloatingCode(item.l1, item.l2, W * 0.06, H * 0.48, t - item.t);
  }

  // S6: Outlined Neon Echo Tunnel (Frame 00:10)
  function renderEchoTunnel(sc, t) {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.48, 20, W * 0.5, H * 0.48, W * 0.72);
    bg.addColorStop(0, '#141738'); bg.addColorStop(1, '#040610');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const item = [...sc.titles].reverse().find((x) => t >= x.t) || sc.titles[0];
    const full = item.gold + item.rest;
    const cx = W * 0.5, cy = H * 0.48;

    // Radiating thin neon rings
    for (let i = 0; i < 7; i++) {
      const p = ((t * 0.45 + i / 7) % 1);
      const rad = 35 + p * Math.hypot(W, H) * 0.48;
      ctx.strokeStyle = i % 2 ? `rgba(56,189,248,${(1 - p) * 0.52})` : `rgba(251,113,133,${(1 - p) * 0.46})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, TAU); ctx.stroke();
    }

    let sz = Math.round(clamp(W * 0.088, 32, 96));
    ctx.font = `900 ${sz}px "Be Vietnam Pro", sans-serif`;
    while (ctx.measureText(full).width > W * 0.84 && sz > 24) {
      sz -= 3;
      ctx.font = `900 ${sz}px "Be Vietnam Pro", sans-serif`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Layered outlined wireframe echoes
    const scales = [2.15, 1.68, 1.3, 1.0];
    scales.forEach((scF, idx) => {
      const s = scF * (1 + bass * 0.06);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.lineWidth = idx === 3 ? 2.2 : 1.4;
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(56,189,248,0.58)' : 'rgba(251,113,133,0.62)';
      ctx.strokeText(full, 0, 0);
      ctx.restore();
    });

    // Solid warm-gold highlight on the leading keyword (like "EM" in Frame 00:10)
    const fullW = ctx.measureText(full).width;
    const goldW = ctx.measureText(item.gold).width;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047';
    ctx.fillText(item.gold, cx - fullW / 2, cy);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillText(item.rest, cx - fullW / 2 + goldW, cy);
  }

  // S7: Ultra-Dense ASCII Heart + Glowing Solid Inner Heart (Frame 00:21)
  function renderAsciiHeart(sc, t) {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.48, 20, W * 0.5, H * 0.48, W * 0.65);
    bg.addColorStop(0, '#361042'); bg.addColorStop(0.55, '#1d0828'); bg.addColorStop(1, '#090310');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const cx = W * 0.5, cy = H * 0.48;
    const scH = Math.min(W, H) * 0.33;
    const pulse = 1 + bass * 0.07 + Math.sin(t * 2.4) * 0.02;

    // Outer expanding faint heart echo
    const rp = (t * 0.5) % 1;
    ctx.save();
    heartPath(ctx, cx, cy, scH * (1.05 + rp * 0.45));
    ctx.strokeStyle = `rgba(244,114,182,${(1 - rp) * 0.32})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Pre-baked micro-ASCII heart
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    ctx.drawImage(heartCanvas, -cx, -cy);

    // Smooth glowing peach-to-pink solid inner heart (Frame 00:21)
    heartPath(ctx, 0, 0, scH * 0.34);
    const hg = ctx.createLinearGradient(0, -scH * 0.3, 0, scH * 0.3);
    hg.addColorStop(0, '#fde68a'); hg.addColorStop(0.5, '#fb7185'); hg.addColorStop(1, '#ec4899');
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // S8: Crisp Medical ECG Monitor (Frames 00:19–00:20)
  function renderECG(sc, t) {
    const crashed = t >= sc.crashAt;
    const col = crashed ? '#f87171' : '#4ade80';
    const glow = crashed ? 'rgba(239,68,68,0.16)' : 'rgba(34,197,94,0.14)';

    ctx.fillStyle = '#070a0f';
    ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, W * 0.6);
    rg.addColorStop(0, glow); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);

    // Dual-scale dark medical grid
    const minor = 18, major = 90;
    ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < W; x += minor) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 0; y < H; y += minor) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    for (let x = 0; x < W; x += major) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 0; y < H; y += major) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();

    // Glowing P-Q-R-S-T trace with bright leading dot
    const cy = H * 0.52;
    const prog = crashed ? 0.94 : clamp((t - sc.s) / (sc.crashAt - sc.s) * 0.85 + 0.15);
    const endX = W * prog;
    let tipY = cy;

    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let x = 0; x <= endX; x += 3) {
      const u = x / W;
      let amp = 0;
      const beatZone = crashed ? (u < 0.55) : true;
      if (beatZone) {
        const k = ((u * 4.2) % 1);
        if (k > 0.36 && k < 0.4) amp = -22;
        else if (k >= 0.4 && k < 0.43) amp = 30;
        else if (k >= 0.43 && k < 0.47) amp = -115;
        else if (k >= 0.47 && k < 0.5) amp = 45;
        else if (k >= 0.54 && k < 0.6) amp = -18;
      }
      const y = cy + amp * (crashed && u > 0.45 ? 0.5 : 1);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      tipY = y;
    }
    ctx.stroke();

    // Leading bright dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(endX, tipY, 4.2, 0, TAU); ctx.fill();

    // Top-left command, top-right BPM, bottom-left error
    const fz = Math.round(clamp(W * 0.025, 16, 28));
    ctx.font = `700 ${fz}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    const cmdChars = Math.floor(clamp((t - sc.s) / 2.2) * sc.cmd.length);
    ctx.fillText(sc.cmd.slice(0, cmdChars), W * 0.09, H * 0.25);

    ctx.textAlign = 'right';
    ctx.font = `900 ${Math.round(clamp(W * 0.075, 44, 86))}px "JetBrains Mono", monospace`;
    ctx.fillStyle = col;
    ctx.fillText(crashed ? '0' : '72', W * 0.91, H * 0.25);

    if (crashed) {
      ctx.textAlign = 'left';
      ctx.font = `700 ${Math.round(fz * 1.1)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#fca5a5';
      const errChars = Math.floor(clamp((t - sc.crashAt) / 1.4) * sc.err.length);
      ctx.fillText(sc.err.slice(0, errChars), W * 0.09, H * 0.74);
    }
  }

  // S9: Dotted Matrix / Particle Shatter Hero Typography (Frame 00:24)
  function renderShatter(sc, t, dt) {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.45, W * 0.65);
    bg.addColorStop(0, '#2a1238'); bg.addColorStop(1, '#080614');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const item = [...sc.titles].reverse().find((x) => t >= x.t) || sc.titles[0];
    let sz = Math.round(clamp(W * 0.095, 36, 110));
    ctx.font = `900 ${sz}px "Be Vietnam Pro", sans-serif`;
    while (ctx.measureText(item.text).width > W * 0.86 && sz > 26) {
      sz -= 3;
      ctx.font = `900 ${sz}px "Be Vietnam Pro", sans-serif`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cy = H * 0.41;
    // Soft pink glow halo + bold text with subtle horizontal raster scanlines (dot-matrix feel)
    ctx.fillStyle = 'rgba(244,114,182,0.28)';
    for (const [ox, oy] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) ctx.fillText(item.text, W * 0.5 + ox, cy + oy);
    const tg = ctx.createLinearGradient(0, cy - sz * 0.5, 0, cy + sz * 0.5);
    tg.addColorStop(0, '#fff5f7'); tg.addColorStop(0.55, '#fda4af'); tg.addColorStop(1, '#f472b6');
    ctx.fillStyle = tg;
    ctx.fillText(item.text, W * 0.5, cy);

    // Subtle dot-matrix grid overlay across the title band
    ctx.fillStyle = 'rgba(18, 8, 28, 0.32)';
    for (let y = cy - sz * 0.6; y < cy + sz * 0.6; y += 5) ctx.fillRect(0, y, W, 1.5);

    // Showering pink/white particles underneath
    for (const p of shatterPts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > H - 40) { p.y = cy + sz * 0.25; p.x = W * (0.2 + Math.random() * 0.6); }
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 4 + p.ph));
      ctx.globalAlpha = a;
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y, p.s, p.s);
    }
    ctx.globalAlpha = 1;
  }

  // S11: Curved Concentric Rainbow Text Arcs over City + Water Reflection (Frame 00:17)
  function renderRainbow(sc, t, dt) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#13203d'); bg.addColorStop(0.45, '#3b3c63'); bg.addColorStop(0.68, '#b57b6a'); bg.addColorStop(1, '#091020');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const cx = W * 0.5, horizon = H * 0.68;
    const baseR = Math.min(W * 0.38, H * 0.56);
    const cols = ['#ef4444', '#fb923c', '#facc15', '#fde68a'];
    const phrase = sc.arcWord.repeat(12);

    // Draw curved rainbow text arcs behind the city skyline
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    cols.forEach((col, band) => {
      const r = baseR - band * 20;
      ctx.font = `700 ${15 - band}px "Be Vietnam Pro", sans-serif`;
      ctx.fillStyle = col;
      const count = 48;
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1);
        const ang = Math.PI + u * Math.PI;
        const ch = phrase[(i + Math.floor(t * 3) + band * 4) % phrase.length];
        ctx.save();
        ctx.translate(cx + Math.cos(ang) * r, horizon + Math.sin(ang) * r);
        ctx.rotate(ang + Math.PI / 2);
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      }
    });
    ctx.restore();

    drawCity(t, 'dusk');

    // Soft rainbow glow reflected in the water below horizon (Frame 00:17!)
    ctx.save();
    ctx.globalAlpha = 0.24;
    cols.forEach((col, band) => {
      const r = baseR - band * 20;
      ctx.strokeStyle = col;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(cx, horizon, r, r * 0.42, 0, 0, Math.PI, false);
      ctx.stroke();
    });
    ctx.restore();

    drawRain(dt, 0.2);

    // Bottom centered floating code over the water (Frame 00:17)
    const item = [...sc.code].reverse().find((x) => t >= x.t) || sc.code[0];
    drawFloatingCode(item.l1, item.l2, W * 0.5, H * 0.79, t - item.t, true);
  }

  // S13: Warm Golden-Pink Sunrise Finale + Eyelid Blink-Out (Frame 00:28–00:29)
  function renderSunrise(sc, t) {
    const horizon = H * 0.68;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#5a6fa8'); bg.addColorStop(0.32, '#c89bb5'); bg.addColorStop(0.62, '#fdd4a0'); bg.addColorStop(1, '#3b244e');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Glowing sunrise sun behind skyline
    const sunR = Math.min(W, H) * 0.28;
    const sg = ctx.createRadialGradient(W * 0.5, horizon - 18, sunR * 0.15, W * 0.5, horizon - 18, sunR * 1.4);
    sg.addColorStop(0, '#fffbeb'); sg.addColorStop(0.45, 'rgba(254,215,170,0.75)'); sg.addColorStop(1, 'rgba(254,215,170,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(W * 0.5, horizon - 18, sunR * 1.4, 0, TAU); ctx.fill();

    // Soft diagonal sunbeams
    ctx.save();
    ctx.fillStyle = 'rgba(255,247,237,0.09)';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(W * 0.5, horizon - 18);
      ctx.lineTo(W * 0.5 + i * W * 0.24 - 40, 0);
      ctx.lineTo(W * 0.5 + i * W * 0.24 + 40, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawCity(t, 'sunrise');
    drawCouple(W * 0.5, horizon + 44 * clamp(H / 540, 0.75, 1.25), clamp(H / 580, 0.72, 1.2), false);

    // HUGE glowing white headline (Frame 00:28)
    const sz = Math.round(clamp(W * 0.1, 40, 118));
    ctx.font = `900 ${sz}px "Be Vietnam Pro", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,247,237,0.32)';
    ctx.fillText(sc.title, W * 0.5, H * 0.31 + 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sc.title, W * 0.5, H * 0.31);

    // Tiny glowing monospace cursor at bottom center ("em|")
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sc.cursorText + (Math.floor(t * 2.5) % 2 ? '|' : ' '), W * 0.5, H - 78);
  }

  function drawFloatingCode(l1, l2, x, y, localT, centered = false) {
    const fz = Math.round(clamp(W * 0.022, 14, 24));
    ctx.save();
    ctx.font = `700 ${fz}px "JetBrains Mono", monospace`;
    ctx.textAlign = centered ? 'center' : 'left';
    ctx.textBaseline = 'middle';
    const total = l1.length + l2.length;
    const shown = Math.floor(clamp(localT / 1.8) * (total + 4));
    const s1 = l1.slice(0, shown);
    const s2 = shown > l1.length ? l2.slice(0, shown - l1.length) : '';
    const cur = Math.floor(localT * 2.5) % 2 === 0 ? '|' : '';

    // Soft readability shadow
    ctx.fillStyle = 'rgba(4,8,18,0.65)';
    ctx.fillText(s1, x + 2, y + 2);
    if (s2) ctx.fillText(s2 + cur, x + 2, y + fz * 1.55 + 2);

    ctx.fillStyle = '#e0f2fe';
    ctx.fillText(s1 + (shown <= l1.length ? cur : ''), x, y);
    if (s2) {
      ctx.fillStyle = '#fde68a';
      ctx.fillText(s2 + cur, x, y + fz * 1.55);
    }
    ctx.restore();
  }

  // Crisp 84-bar thin warm-gold/white bottom audio visualizer (present across TikTok frames!)
  function drawSpectrum(t) {
    const gap = Math.min(12, (W - 32) / BARS);
    const bw = Math.max(3, gap * 0.62);
    const x0 = (W - BARS * gap) / 2;
    const baseY = H - 46;
    for (let i = 0; i < BARS; i++) {
      let v;
      if (!useSynthBeat && freqData && !audio.paused && freezeT === null) {
        v = freqData[Math.floor((i / BARS) * (freqData.length * 0.6))] / 255;
      } else {
        v = 0.16 + 0.42 * Math.abs(Math.sin(t * 4.2 + i * 0.32)) * (0.55 + bass);
      }
      const h = Math.max(2, v * 26);
      ctx.fillStyle = i % 3 === 0 ? `rgba(253,210,120,${0.48 + v * 0.5})` : `rgba(241,245,249,${0.36 + v * 0.55})`;
      ctx.fillRect(x0 + i * gap, baseY - h, bw, h);
    }
  }

  // Eyelid blink opening (0–1.2s) & closing (199.4–202s)
  function drawBlink(t) {
    let close = 0;
    if (t < 1.2) close = 1 - easeOut(t / 1.2);
    else if (t > 199.4) close = easeOut((t - 199.4) / 2.5);
    if (close <= 0.005) return;
    const gap = (1 - close) * H * 0.56;
    ctx.fillStyle = '#02040a';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H * 0.5 - gap * 0.55);
    ctx.quadraticCurveTo(W * 0.5, H * 0.5 - gap * 1.35, 0, H * 0.5 - gap * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(W, H); ctx.lineTo(W, H * 0.5 + gap * 0.55);
    ctx.quadraticCurveTo(W * 0.5, H * 0.5 + gap * 1.35, 0, H * 0.5 + gap * 0.55);
    ctx.closePath(); ctx.fill();
  }

  // --- Main Loop ---
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = freezeT !== null ? 0.016 : clamp((now - (prevNow || now)) / 1000, 0.001, 0.05);
    prevNow = now;

    const t = freezeT !== null ? freezeT : (started ? (audio.currentTime || 0) : ((now * 0.0004) % 10));
    sampleAudio(t);

    const sc = D.scenes.find((s) => t >= s.s && t < s.e) || D.scenes[D.scenes.length - 1];
    switch (sc.type) {
      case 'codeRain':    renderCodeRain(sc, t, dt); break;
      case 'mirrorTitle': renderMirrorTitle(sc, t); break;
      case 'asciiEye':    renderAsciiEye(t); break;
      case 'portalCity':  renderPortalCity(sc, t, dt); break;
      case 'umbrella':    renderUmbrella(sc, t, dt); break;
      case 'echoTunnel':  renderEchoTunnel(sc, t); break;
      case 'asciiHeart':  renderAsciiHeart(sc, t); break;
      case 'ecg':         renderECG(sc, t); break;
      case 'shatter':     renderShatter(sc, t, dt); break;
      case 'rainbow':     renderRainbow(sc, t, dt); break;
      case 'sunrise':     renderSunrise(sc, t); break;
    }

    if (started) {
      if (sc.type !== 'codeRain') drawSpectrum(t);
      drawBlink(t);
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
