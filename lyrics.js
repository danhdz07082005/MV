// Frame-studied Kinetic Code MV Timeline for "Thành Đô" (GUrbane - Drill, 202s)
// Modeled directly on the 11 visual scenes of @trinhhaoit's IT MV (NO flat karaoke subtitles!)
window.MV_DATA = {
  duration: 202,

  // type: 'codeRain' | 'mirrorTitle' | 'asciiEye' | 'portalCity' | 'umbrella' | 'echoTunnel' | 'asciiHeart' | 'ecg' | 'shatter' | 'rainbow' | 'sunrise'
  scenes: [
    // 0:00–0:15.1 — Intro Hook: Full-width Code over Rainy City + Glass Water Droplets + Glitch Alert
    {
      s: 0.0, e: 15.1, type: 'codeRain', glitchAt: 11.4,
      alert: 'Cảnh báo: một màu cô đơn sắp tràn bộ nhớ',
      counterLine: 3, counterUnit: 'ký ức',
      lines: [
        [{ t: '// 02:17, thành đô vẫn mưa', c: '#7ea2c9' }],
        [{ t: 'const ', c: '#e879f9' }, { t: 'em ', c: '#f8fafc' }, { t: '= ', c: '#94a3b8' }, { t: 'await ', c: '#e879f9' }, { t: 'tìmEm', c: '#38bdf8' }, { t: '(thànhĐô)', c: '#fde047' }],
        [{ t: 'while ', c: '#e879f9' }, { t: '(', c: '#f8fafc' }, { t: 'ngày.thiếuBóngEm', c: '#fde047' }, { t: ') {', c: '#f8fafc' }],
        [{ t: '  anh.nhớEm++  ', c: '#fb7185' }, { t: '// ', c: '#64748b' }],
      ],
    },
    // 0:15.1–0:22.0 — Giant Glowing Mirror Reflection
    { s: 15.1, e: 22.0, type: 'mirrorTitle', titles: [
      { t: 15.1, text: 'KHÓA TRÁI CON TIM' },
      { t: 18.8, text: 'VẸN NGUYÊN VỚI EM' },
    ]},
    // 0:22.0–0:29.0 — Ultra-Dense ASCII Eye with Sunset City Pupil
    { s: 22.0, e: 29.0, type: 'asciiEye' },

    // 0:29.0–0:38.6 — Verse 1A: Rainy City + Glowing Water Portal + Bottom Code
    {
      s: 29.0, e: 38.6, type: 'portalCity',
      code: [
        { t: 29.1, l1: 'thànhĐô.khácXưaNhiều = true', l2: 'em.cũngVậy()' },
        { t: 32.5, l1: 'hàngCây.thưaDần()', l2: 'anh.vẫnĐây // chờ em' },
        { t: 35.8, l1: 'hoàngHôn.tắt()', l2: 'đêm.xuốngSắc()' },
      ],
    },
    // 0:38.6–0:56.3 — Verse 1B: Glowing Orange Umbrella + Sleek Silhouettes + Left Code
    {
      s: 38.6, e: 56.3, type: 'umbrella',
      code: [
        { t: 38.6, l1: 'if (mưa.giăngKínLối)', l2: '  anh.cheÔ(kýỨc)' },
        { t: 42.7, l1: 'const điềuGiữKín = []', l2: 'await kểChoEmNghe()' },
        { t: 46.5, l1: '// chuyện hợp rồi lại tan', l2: 'thánhNhân.đãi(kẻKhùKhờ) // false' },
        { t: 51.8, l1: 'if (đẹpNhưÝThơ)', l2: '  return giấcMơ.củaAnh' },
      ],
    },

    // 0:56.3–1:09.9 — Hook 1A: Outlined Neon Echo Tunnel
    {
      s: 56.3, e: 69.9, type: 'echoTunnel',
      titles: [
        { t: 56.3, gold: 'NGÀY', rest: ' DÀI NHƯ ĐÊM' },
        { t: 59.4, gold: 'CHƯA', rest: ' THỂ QUÊN' },
        { t: 62.0, gold: 'CÔ', rest: ' ĐƠN' },
      ],
    },
    // 1:09.9–1:22.5 — Hook 1B: Ultra-Dense ASCII Heart with Glowing Inner Core
    { s: 69.9, e: 82.5, type: 'asciiHeart', cracked: false },

    // 1:22.5–1:31.2 — Drop / Break: Medical ECG Monitor (72 -> 0 Flatline)
    {
      s: 82.5, e: 91.2, type: 'ecg', crashAt: 87.0,
      cmd: '> chạy lại trái tim',
      err: 'Lỗi: thiếu một người',
    },

    // 1:31.2–1:47.3 — Verse 2A: Rainy City + Code Poetry (People say let go)
    {
      s: 91.2, e: 107.3, type: 'codeRain', glitchAt: 104.2,
      alert: 'Cảnh báo: không thể buông bỏ chấp niệm',
      counterLine: 3, counterUnit: 'đêm',
      lines: [
        [{ t: '// họ luôn muốn anh vui', c: '#7ea2c9' }],
        [{ t: 'if ', c: '#e879f9' }, { t: '(chỉLà === ', c: '#f8fafc' }, { t: '"yêu đương"', c: '#fde047' }, { t: ') ', c: '#f8fafc' }, { t: 'buôngBỏ', c: '#38bdf8' }, { t: '()', c: '#f8fafc' }],
        [{ t: 'const ', c: '#e879f9' }, { t: 'nặngHơnYêu ', c: '#f8fafc' }, { t: '= ', c: '#94a3b8' }, { t: '"THƯƠNG"', c: '#fb7185' }],
        [{ t: '  lòng.dễBuông = false // ', c: '#38bdf8' }],
      ],
    },
    // 1:47.3–1:51.2 — Verse 2B: Dot-Matrix Particle Shatter "NẶNG HƠN CẢ YÊU"
    { s: 107.3, e: 111.2, type: 'shatter', titles: [
      { t: 107.3, text: 'NẶNG HƠN CẢ YÊU' },
      { t: 109.2, text: 'LÀ THƯƠNG' },
    ]},

    // 1:51.2–2:00.6 — Hook 2A: Outlined Echo Tunnel
    {
      s: 111.2, e: 120.6, type: 'echoTunnel',
      titles: [
        { t: 111.2, gold: 'NGÀY', rest: ' DÀI NHƯ ĐÊM' },
        { t: 114.5, gold: 'CHƯA', rest: ' THỂ QUÊN' },
        { t: 118.0, gold: 'TRĂM', rest: ' NGÀN SẮC MÀU' },
      ],
    },
    // 2:00.6–2:08.3 — Hook 2B: Dot-Matrix Particle Shatter
    {
      s: 120.6, e: 128.3, type: 'shatter',
      titles: [
        { t: 120.6, text: 'MỘT MÀU CÔ ĐƠN' },
        { t: 124.8, text: 'KHÓA TRÁI TIM' },
      ],
    },
    // 2:08.3–2:20.0 — Hook 2C: Pulsing ASCII Heart
    { s: 128.3, e: 140.0, type: 'asciiHeart', cracked: true },

    // 2:20.0–2:46.0 — Bridge: Curved Rainbow Text Arcs over City + Water Reflection
    {
      s: 140.0, e: 166.0, type: 'rainbow',
      arcWord: 'giấc mơ ',
      code: [
        { t: 140.0, l1: 'if (aiĐó.yêuEm(cảThếGiới))', l2: '  anh.anLòng(gạtĐiMơMộng)' },
        { t: 148.9, l1: 'anh.bướcRa(tróiBuộcLâuNay)', l2: '// liệu em có nhớ những ấm áp?' },
        { t: 154.9, l1: 'when (nắng.trongVòngTay)', l2: '  ngắmNhìn(trờiMây, sauNày)' },
        { t: 160.0, l1: 'if (chỉMỗiAnh.giữLấy)', l2: '  giấcMơ.củaEm = "đã khác rồi"' },
      ],
    },

    // 2:46.0–2:58.0 — Outro Hook A: Giant Mirror Reflection
    {
      s: 166.0, e: 178.0, type: 'mirrorTitle',
      titles: [
        { t: 166.0, text: 'DÀI NHƯ ĐÊM' },
        { t: 171.1, text: 'THIẾU VẮNG BÓNG EM' },
        { t: 174.6, text: 'CHƯA THỂ QUÊN' },
      ],
    },
    // 2:58.0–3:05.0 — Outro Hook B: ASCII Eye
    { s: 178.0, e: 185.0, type: 'asciiEye' },
    // 3:05.0–3:16.5 — Outro Hook C: Warm Glowing ASCII Heart (Healed)
    { s: 185.0, e: 196.5, type: 'asciiHeart', cracked: false },

    // 3:16.5–3:22.0 — Sunrise Finale + Eyelid Blink-Out
    { s: 196.5, e: 202.0, type: 'sunrise', title: 'THÀNH ĐÔ', cursorText: 'em' },
  ],
};
