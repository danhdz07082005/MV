// 15-Shot 3D Director's Cut Storyboard & Diegetic Lyrics for "Thành Đô" (GUrbane - Drill, 202s)
window.MV_DATA = {
  duration: 202,

  // Each shot defines hard-cut 3D camera choreography, particle morph target, active 3D props, and bloom/fog mood
  // morph: 0=bokeh, 1=eye, 2=heart, 3=shatter, 4=rainbow, 5=goldHeart
  shots: [
    // SHOT 01: 02:17 AM Hologram Code + Rainy Bokeh City
    { s: 0,     e: 15.1,  id: 'intro',     morph: 0, city: 1, rain: 1, bg: '#040814', fog: '#081229', bloom: 0.95, fov: 50,
      camA: [-4.5, 4.2, 22], camB: [2.2, 3.0, 15], look: [0, 2.2, -6], shake: 0.08 },
    // SHOT 02: Wireframe Lock Cage + Low-Angle Mirror Water
    { s: 15.1,  e: 29.0,  id: 'cage',      morph: 0, cage: 1, rain: 0.5, bg: '#040610', fog: '#080e24', bloom: 1.25, fov: 46,
      camA: [0, 1.4, 15.5], camB: [4.2, 2.2, 10.5], look: [0, 2.0, 0], shake: 0.14 },
    // SHOT 03: Verse 1 — Street Fly-Through (Sunset -> Night)
    { s: 29.0,  e: 38.6,  id: 'street',    morph: 0, city: 1, rain: 0.4, sun: 1, bg: '#1e1022', fog: '#2d1522', bloom: 1.1, fov: 56,
      camA: [0, 2.8, 28], camB: [0, 2.4, -14], look: [0, 2.5, -40], shake: 0.05 },
    // SHOT 04: Floating Glowing Amber Umbrella in 3D Rain (High-angle Isometric)
    { s: 38.6,  e: 49.6,  id: 'umbrella',  morph: 0, city: 0.6, rain: 1.5, umbrella: 1, bg: '#050b18', fog: '#0a162c', bloom: 1.2, fov: 48,
      camA: [7.5, 7.2, 12.5], camB: [-5.5, 4.5, 11.0], look: [0, 1.8, 0], shake: 0.04 },
    // SHOT 05: Pre-Hook Build-Up — Gold Ink & Implosion
    { s: 49.6,  e: 56.3,  id: 'prehook',   morph: 3, rings: 0.6, bg: '#0d071c', fog: '#140a2b', bloom: 1.35, fov: 50,
      camA: [0, 1.2, 16], camB: [0, 0.5, 8.5], look: [0, 0.5, 0], shake: 0.16 },
    // SHOT 06: Hook 1 — 808 Sonic Tunnel & Monolith Text
    { s: 56.3,  e: 64.5,  id: 'tunnel',    morph: 3, rings: 1, rain: 0.6, bg: '#03050c', fog: '#070b1a', bloom: 1.45, fov: 62,
      camA: [0, 0, 18], camB: [0, 0.4, 9], look: [0, 0, -20], shake: 0.42 },
    // SHOT 07: Extreme Macro — 3D ASCII Memory Eye (Fly THROUGH Pupil!)
    { s: 64.5,  e: 69.9,  id: 'eye',       morph: 1, bg: '#050614', fog: '#090a22', bloom: 1.35, fov: 48,
      camA: [0, 0, 15.5], camB: [0, 0, 2.2], look: [0, 0, 0], shake: 0.12 },
    // SHOT 08: Inside Unconscious — Memory Vortex Orbit
    { s: 69.9,  e: 82.5,  id: 'vortex',    morph: 0, cage: 0.8, rings: 0.8, bg: '#060816', fog: '#0a1026', bloom: 1.25, fov: 54,
      camA: [-9, 2.8, 12], camB: [9, 1.4, 11], look: [0, 0.8, 0], shake: 0.25 },
    // SHOT 09: 3D Perspective ECG Heartbeat Crash (72 BPM -> 00 BPM Flatline)
    { s: 82.5,  e: 91.2,  id: 'ecg',       morph: 0, ecg: 1, bg: '#03090e', fog: '#040d14', bloom: 1.5, fov: 48,
      camA: [-2.5, 3.4, 13], camB: [1.8, 2.0, 10.5], look: [0, 0.2, 0], shake: 0.22 },
    // SHOT 10: Verse 2 — Rainy Window & Obsession Code Card
    { s: 91.2,  e: 107.3, id: 'verse2',    morph: 0, city: 1, rain: 1.2, bg: '#070c1c', fog: '#121536', bloom: 0.95, fov: 48,
      camA: [-6, 5.0, 19], camB: [-2.5, 3.8, 14], look: [2.5, 2.5, -5], shake: 0.04 },
    // SHOT 11: Gravity of "THƯƠNG" (Minimalist Void Push-in)
    { s: 107.3, e: 111.2, id: 'gravity',   morph: 2, bg: '#0a0414', fog: '#130724', bloom: 1.4, fov: 44,
      camA: [0, 0.6, 15], camB: [0, 0.2, 10.5], look: [0, 0.2, 0], shake: 0.12 },
    // SHOT 12: Hook 2 — 3D Volumetric Cracked Particle Heart (Orbit)
    { s: 111.2, e: 124.8, id: 'heart',     morph: 2, rings: 0.5, bg: '#10031c', fog: '#200738', bloom: 1.5, fov: 50,
      camA: [-9.5, 2.2, 12.5], camB: [9.5, 1.0, 12.5], look: [0, 0.4, 0], shake: 0.34 },
    // SHOT 13: Shatter Drop — Heart Explodes into 360° Stardust Storm
    { s: 124.8, e: 140.0, id: 'shatter',   morph: 3, rings: 1, bg: '#0d0418', fog: '#1c0830', bloom: 1.55, fov: 58,
      camA: [0, 0.5, 17], camB: [6, 3.2, 9.5], look: [0, 0, 0], shake: 0.38 },
    // SHOT 14: Bridge — 3D Curved Lyric Rainbow over Clearing Thành Đô
    { s: 140.0, e: 166.0, id: 'rainbow',   morph: 4, city: 0.9, sun: 0.7, bg: '#161432', fog: '#3a2242', bloom: 1.25, fov: 52,
      camA: [0, 1.8, 22], camB: [0, 6.2, 16], look: [0, 4.2, -10], shake: 0.04 },
    // SHOT 15A: Outro Hook Echo Pull-Back
    { s: 166.0, e: 184.8, id: 'outroEcho', morph: 3, rings: 0.9, rain: 0.6, bg: '#050714', fog: '#0b0e24', bloom: 1.35, fov: 56,
      camA: [0, 1.0, 10], camB: [0, 2.4, 19], look: [0, 0.8, 0], shake: 0.28 },
    // SHOT 15B: Reformed Warm Golden Heart (Healed)
    { s: 184.8, e: 197.0, id: 'goldHeart', morph: 5, bg: '#120918', fog: '#241226', bloom: 1.4, fov: 48,
      camA: [7.5, 1.6, 13], camB: [-6.5, 1.8, 13], look: [0, 0.4, 0], shake: 0.14 },
    // SHOT 15C: Golden Sunrise & Eyelid Close Finale
    { s: 197.0, e: 202.0, id: 'sunrise',   morph: 4, city: 1, sun: 1.2, bg: '#281346', fog: '#94436a', bloom: 1.45, fov: 50,
      camA: [0, 3.0, 21], camB: [0, 4.5, 16], look: [0, 3.4, -12], shake: 0.02 },
  ],

  codeBlocks: [
    {
      start: 0.4, end: 15.0, glitchAt: 11.4, side: 'left',
      alertText: '⚠ Cảnh báo: nỗi nhớ sắp tràn bộ nhớ',
      lines: [
        '<span class="tok-com">// 02:17, thành đô vẫn mưa</span>',
        '<span class="tok-kw">const</span> em = <span class="tok-kw">await</span> <span class="tok-fn">tìmEm</span>(<span class="tok-str">"ký ức"</span>);',
        '<span class="tok-kw">while</span> (đêm.dài) { anh.<span class="tok-fn">nhớEm</span>++; }',
        '<span class="tok-com">// status: một_màu_cô_đơn = true</span>',
      ],
    },
    {
      start: 91.5, end: 107.2, glitchAt: 104.2, side: 'right',
      alertText: '⚠ Lỗi: không thể buông bỏ chấp niệm',
      lines: [
        '<span class="tok-com">// mọi người bảo: buông đi</span>',
        '<span class="tok-kw">if</span> (chỉLà === <span class="tok-str">"yêu"</span>) <span class="tok-kw">return</span> quên();',
        '<span class="tok-kw">const</span> nặngHơnYêu = <span class="tok-str">"thương"</span>;',
        '<span class="tok-fn">console.log</span>(lòng.<span class="tok-fn">buông</span>()); <span class="tok-com">// false</span>',
      ],
    },
  ],

  // Diegetic 3D placement modes (NO flat karaoke subtitles!):
  // 'stagger' | 'hero' | 'orbit' | 'mirror' | 'portal-l' | 'portal-r' | 'umbrella' | 'ecg' | 'gravity' | 'ribbon' | 'sky'
  lyrics: [
    // SHOT 01: Intro Hook
    { t: 0.4,   e: 5.5,   text: 'NGÀY CÒN DÀI NHƯ ĐÊM', sub: 'ngày nào mà còn thiếu vắng bóng em', mode: 'stagger' },
    { t: 5.5,   e: 10.2,  text: 'ANH CÒN CHƯA THỂ QUÊN', sub: 'chừng nào vẫn còn ai nhắc đến tên', mode: 'stagger' },
    { t: 10.2,  e: 15.0,  text: 'MỘT MÀU CÔ ĐƠN', sub: 'một mình chơ vơ giữa trăm ngàn sắc màu', mode: 'hero' },

    // SHOT 02: Lock Cage + Mirror Water
    { t: 15.1,  e: 20.5,  text: 'KHÓA TRÁI CON TIM MÌNH', sub: 'không để ai bước đến', mode: 'orbit' },
    { t: 20.5,  e: 24.4,  text: 'VẸN NGUYÊN VỚI EM', sub: 'chấp niệm trong lòng anh từ lâu', mode: 'mirror' },
    { t: 24.4,  e: 29.0,  text: 'SÂU TRONG VÔ THỨC', sub: 'ký ức vấn vương về em vơi đầy', mode: 'mirror' },

    // SHOT 03: Verse 1 Street Portals
    { t: 29.1,  e: 31.5,  text: 'Thành đô khác xưa nhiều', mode: 'portal-l' },
    { t: 31.5,  e: 32.6,  text: 'Em cũng vậy', mode: 'portal-r' },
    { t: 32.6,  e: 34.9,  text: 'Hàng cây đã thưa dần', mode: 'portal-l' },
    { t: 34.9,  e: 36.1,  text: 'Anh vẫn đây', mode: 'hero' },
    { t: 36.1,  e: 38.6,  text: 'HOÀNG HÔN CŨNG TẮT', sub: 'đêm xuống sắc', mode: 'mirror' },

    // SHOT 04: Floating Amber Umbrella
    { t: 38.6,  e: 42.7,  text: 'Những cơn mưa buồn', sub: 'giăng kín lối anh đi', mode: 'umbrella' },
    { t: 42.7,  e: 46.5,  text: 'Thật nhiều điều anh luôn giữ kín', sub: 'đợi một ngày được kể cho em nghe', mode: 'umbrella' },
    { t: 46.5,  e: 49.6,  text: 'HỢP RỒI LẠI TAN', sub: 'chuyện tại nơi ta sinh ra, việc mình làm', mode: 'orbit' },

    // SHOT 05: Pre-Hook
    { t: 49.6,  e: 51.8,  text: 'THÁNH NHÂN ĐÂU ĐÃI KẺ KHÙ KHỜ', mode: 'hero' },
    { t: 51.8,  e: 56.3,  text: 'CHUYỆN TÌNH ĐẸP NHƯ Ý THƠ', sub: 'mà anh thường mộng mơ', mode: 'mirror' },

    // SHOT 06: Hook 1 Tunnel
    { t: 56.3,  e: 59.4,  text: 'NGÀY CÒN DÀI NHƯ ĐÊM', sub: 'thiếu vắng bóng em', mode: 'hero' },
    { t: 59.4,  e: 61.6,  text: 'CHƯA THỂ QUÊN', sub: 'vẫn còn ai nhắc đến tên', mode: 'hero' },
    { t: 61.6,  e: 64.5,  text: 'MỘT MÀU CÔ ĐƠN', sub: 'giữa không gian trăm ngàn sắc màu', mode: 'hero' },

    // SHOT 07: Memory Eye (64.5–69.9 pure visual fly-through!)

    // SHOT 08: Inside Unconscious
    { t: 69.9,  e: 73.4,  text: 'KHÓA TRÁI CON TIM MÌNH', sub: 'không để ai bước đến', mode: 'orbit' },
    { t: 73.4,  e: 77.5,  text: 'CHẤP NIỆM TRONG LÒNG ANH', sub: 'từ lâu vẹn nguyên với em', mode: 'ribbon' },
    { t: 77.5,  e: 79.4,  text: 'SÂU TRONG VÔ THỨC', sub: 'anh ngỡ em đang nơi này', mode: 'mirror' },
    { t: 79.4,  e: 82.5,  text: 'KÝ ỨC VẤN VƯƠNG', sub: 'về em vơi đầy', mode: 'hero' },

    // SHOT 09: ECG Monitor
    { t: 83.2,  e: 87.0,  text: '> chạy lại trái tim...', mode: 'ecg' },
    { t: 87.0,  e: 91.0,  text: '[ LỖI: THIẾU MỘT NGƯỜI ]', mode: 'ecg' },

    // SHOT 10: Verse 2 Window
    { t: 91.4,  e: 100.8, text: 'Có nhiều người cạnh anh', sub: 'họ luôn muốn anh vui', mode: 'portal-l' },
    { t: 100.8, e: 104.2, text: 'Nói anh buông bỏ thôi', sub: 'tìm cho mình ai kề bên mỗi tối', mode: 'portal-l' },
    { t: 104.2, e: 107.3, text: 'Chẳng đơn giản là yêu đương', sub: 'mà mấy đâu ai biết được', mode: 'portal-l' },

    // SHOT 11: Gravity of "THƯƠNG"
    { t: 107.3, e: 109.0, text: 'NẶNG HƠN CẢ YÊU LÀ THƯƠNG', mode: 'gravity' },
    { t: 109.0, e: 111.2, text: 'Lòng có thể nào dễ buông', mode: 'gravity' },

    // SHOT 12: Hook 2 — 3D Cracked Particle Heart
    { t: 111.2, e: 114.5, text: 'NGÀY CÒN DÀI NHƯ ĐÊM', sub: 'thiếu vắng bóng em', mode: 'ribbon' },
    { t: 114.5, e: 118.0, text: 'ANH CÒN CHƯA THỂ QUÊN', sub: 'khi vẫn còn ai nhắc đến tên', mode: 'ribbon' },
    { t: 118.0, e: 120.6, text: 'TRĂM NGÀN SẮC MÀU', sub: 'một mình chơ vơ', mode: 'orbit' },
    { t: 120.6, e: 124.8, text: 'MỘT MÀU CÔ ĐƠN', mode: 'hero' },

    // SHOT 13: Shatter Drop
    { t: 124.8, e: 128.3, text: 'KHÓA TRÁI CON TIM MÌNH', sub: 'không để ai bước đến', mode: 'hero' },
    { t: 128.3, e: 132.3, text: 'VẸN NGUYÊN VỚI EM', sub: 'chấp niệm trong lòng anh từ lâu', mode: 'orbit' },
    { t: 132.3, e: 134.3, text: 'SÂU TRONG VÔ THỨC', sub: 'anh ngỡ em đang nơi này', mode: 'ribbon' },
    { t: 134.3, e: 140.0, text: 'KÝ ỨC VẤN VƯƠNG VƠI ĐẦY', mode: 'hero' },

    // SHOT 14: Bridge — 3D Rainbow Sky
    { t: 140.0, e: 143.0, text: 'Trông thấy ai đến bên cạnh em', mode: 'sky' },
    { t: 143.0, e: 146.0, text: 'Yêu em như cả thế giới', mode: 'sky' },
    { t: 146.0, e: 148.9, text: 'Thì anh mới an lòng', sub: 'gạt đi hết mơ mộng', mode: 'sky' },
    { t: 148.9, e: 152.5, text: 'Bước ra khỏi trói buộc lâu nay', mode: 'sky' },
    { t: 152.5, e: 154.9, text: 'Liệu em có nhớ những ấm áp', mode: 'sky' },
    { t: 154.9, e: 159.8, text: 'Nắng trong vòng tay, ngắm nhìn trời mây', sub: 'nguyện sẽ cùng nhau đắp xây sau này', mode: 'sky' },
    { t: 159.8, e: 161.6, text: 'Hay chỉ mỗi anh giữ lấy thôi', mode: 'sky' },
    { t: 161.6, e: 166.0, text: 'GIẤC MƠ CỦA EM GIỜ ĐÃ KHÁC RỒI', mode: 'hero' },

    // SHOT 15A: Outro Hook Echo
    { t: 166.0, e: 171.1, text: 'DÀI NHƯ ĐÊM...', sub: 'ngày nào mà còn thiếu vắng bóng em', mode: 'mirror' },
    { t: 171.1, e: 174.6, text: 'NGÀY CÒN DÀI NHƯ ĐÊM', mode: 'hero' },
    { t: 174.6, e: 178.0, text: 'ANH CÒN CHƯA THỂ QUÊN', sub: 'vẫn còn ai nhắc đến tên', mode: 'orbit' },
    { t: 178.0, e: 180.6, text: 'TRĂM NGÀN SẮC MÀU', mode: 'hero' },
    { t: 180.6, e: 184.8, text: 'CHỈ MỘT MÀU CÔ ĐƠN', mode: 'mirror' },

    // SHOT 15B: Reformed Golden Heart
    { t: 184.8, e: 188.3, text: 'KHÓA TRÁI CON TIM MÌNH', sub: 'không để ai bước đến', mode: 'ribbon' },
    { t: 188.3, e: 192.2, text: 'VẸN NGUYÊN VỚI EM', sub: 'chấp niệm trong lòng anh', mode: 'orbit' },
    { t: 192.2, e: 197.0, text: 'KÝ ỨC VẤN VƯƠNG VỀ EM VƠI ĐẦY', sub: 'sâu trong vô thức anh ngỡ em nơi này', mode: 'mirror' },

    // SHOT 15C: Sunrise Finale
    { t: 197.0, e: 202.0, text: 'THÀNH ĐÔ', sub: 'GUrbane  ·  ký_ức.length === ∞', mode: 'hero' },
  ],
};
