// Original "Thành Đô" (GUrbane - Drill, 202s) Visual Storyboard & 55 Exact Synced Kinetic Lyrics
window.MV_DATA = {
  duration: 202,

  // 12 seamlessly blended scenes (ZERO hard cuts — each transitions via whipZoom | lightLeak | iris | crossfade)
  scenes: [
    { s: 0.0,   e: 15.1,  type: 'bokehCity',    tr: 'iris',      desatAt: 11.2 }, // Intro Hook A: 1000 colors -> 1 lonely color
    { s: 15.1,  e: 29.0,  type: 'astrolabe',    tr: 'lightLeak', vortexAt: 24.4 }, // Intro Hook B: Locked Heart Astrolabe
    { s: 29.0,  e: 42.7,  type: 'avenue',       tr: 'crossfade' },                 // Verse 1A: Parallax Thành Đô Avenue, thinning trees, sunset -> night rain
    { s: 42.7,  e: 56.3,  type: 'letters',      tr: 'whipZoom',  scatterAt: 48.0 }, // Verse 1B: Unspoken glowing letters -> "hợp rồi lại tan"
    { s: 56.3,  e: 69.9,  type: 'corridor',     tr: 'iris' },                      // Hook 1A: 3D Light Corridor Drill Drop
    { s: 69.9,  e: 82.5,  type: 'astrolabe',    tr: 'whipZoom',  vortexAt: 77.5 }, // Hook 1B: Astrolabe Lock + Memory Vortex
    { s: 82.5,  e: 91.2,  type: 'waterfront',   tr: 'lightLeak', dropAt: 87.0 },   // Instrumental Drop: Midnight Thành Đô Waterfront Waveform + Bullet-Time Rain
    { s: 91.2,  e: 111.2, type: 'gravity',      tr: 'whipZoom',  slamAt: 107.3 },  // Verse 2: Rainy Window -> Gravity Slam "NẶNG HƠN CẢ YÊU LÀ THƯƠNG"
    { s: 111.2, e: 124.8, type: 'bokehCity',    tr: 'iris',      desatAt: 120.6 }, // Hook 2A: Multicolor Bokeh -> Radial Desat
    { s: 124.8, e: 140.0, type: 'astrolabe',    tr: 'lightLeak', vortexAt: 132.3 }, // Hook 2B: Astrolabe Climax
    { s: 140.0, e: 166.0, type: 'splitHorizon', tr: 'crossfade', splitAt: 161.6 }, // Bridge: Clearing Sunset Clouds -> Diverging Horizon Paths
    { s: 166.0, e: 202.0, type: 'dawnCrane',    tr: 'crossfade', finaleAt: 197.0 }, // Outro & Dawn Finale
  ],

  // ALL 55 sung lines of Thành Đô aligned to audio.m4a (202s)
  // style: 'slice' | 'punch' | 'gravity' | 'float'
  lyrics: [
    // --- INTRO HOOK (0.0 – 29.0s) ---
    { t: 0.2,   e: 5.5,   text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm', style: 'float' },
    { t: 5.5,   e: 10.2,  text: 'Chừng nào vẫn còn ai nhắc đến tên', sub: 'thì anh còn chưa thể quên', style: 'slice' },
    { t: 10.2,  e: 15.0,  text: 'Một mình chơ vơ giữa trăm ngàn sắc màu', sub: 'cớ sao anh chỉ một màu cô đơn', style: 'punch' },
    { t: 15.1,  e: 20.5,  text: 'Là tại anh luôn khóa trái con tim mình', sub: 'không để ai bước đến', style: 'punch' },
    { t: 20.5,  e: 24.4,  text: 'Vì chấp niệm trong lòng anh', sub: 'từ lâu vẹn nguyên với em', style: 'float' },
    { t: 24.4,  e: 29.0,  text: 'Sâu trong vô thức anh ngỡ em nơi này', sub: 'ký ức vấn vương về em vơi đầy', style: 'float' },

    // --- VERSE 1 (29.0 – 56.3s) ---
    { t: 29.1,  e: 31.5,  text: 'Thành đô khác xưa nhiều', style: 'slice' },
    { t: 31.5,  e: 32.6,  text: 'Em cũng vậy', style: 'slice' },
    { t: 32.6,  e: 34.9,  text: 'Hàng cây đã thưa dần', style: 'slice' },
    { t: 34.9,  e: 36.1,  text: 'Anh vẫn đây', style: 'punch' },
    { t: 36.1,  e: 37.7,  text: 'Chờ em đến hoàng hôn cũng tắt', style: 'slice' },
    { t: 37.7,  e: 38.6,  text: 'Đêm xuống sắc', style: 'punch' },
    { t: 38.6,  e: 42.7,  text: 'Những cơn mưa buồn giăng kín lối anh đi', style: 'float' },
    { t: 42.7,  e: 44.4,  text: 'Thật nhiều điều anh luôn giữ kín', style: 'slice' },
    { t: 44.4,  e: 46.5,  text: 'Đợi một ngày được kể cho em nghe', style: 'float' },
    { t: 46.5,  e: 49.6,  text: 'Chuyện tại nơi ta sinh ra, việc mình làm', sub: 'chuyện hợp rồi lại tan', style: 'slice' },
    { t: 49.6,  e: 51.8,  text: 'Thánh nhân đâu đãi kẻ khù khờ', style: 'punch' },
    { t: 51.8,  e: 56.3,  text: 'Vì nếu thế anh đã có chuyện tình', sub: 'đẹp như ý thơ mà anh thường mộng mơ', style: 'float' },

    // --- HOOK 1 (56.3 – 82.5s) ---
    { t: 56.3,  e: 59.4,  text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm', style: 'punch' },
    { t: 59.4,  e: 61.6,  text: 'Chừng nào vẫn còn ai nhắc đến tên', sub: 'thì anh còn chưa thể quên', style: 'slice' },
    { t: 61.6,  e: 66.5,  text: 'Một mình chơ vơ giữa trăm ngàn sắc màu', sub: 'cớ sao anh chỉ một màu cô đơn', style: 'punch' },
    { t: 69.9,  e: 73.4,  text: 'Là tại anh luôn khóa trái con tim mình', sub: 'không để ai bước đến', style: 'punch' },
    { t: 73.4,  e: 77.5,  text: 'Vì chấp niệm trong lòng anh', sub: 'từ lâu vẹn nguyên với em', style: 'slice' },
    { t: 77.5,  e: 79.4,  text: 'Sâu trong vô thức anh ngỡ em đang nơi này', style: 'float' },
    { t: 79.4,  e: 82.5,  text: 'Ký ức vấn vương về em vơi đầy', style: 'punch' },

    // --- VERSE 2 (91.2 – 111.2s) ---
    { t: 91.2,  e: 100.8, text: 'Có nhiều người cạnh anh họ luôn muốn anh vui', style: 'float' },
    { t: 100.8, e: 104.2, text: 'Nói anh buông bỏ thôi', sub: 'tìm cho mình ai kề bên mỗi tối', style: 'slice' },
    { t: 104.2, e: 107.3, text: 'Mà mấy đâu ai biết được', sub: 'chẳng đơn giản là chuyện yêu đương', style: 'slice' },
    { t: 107.3, e: 109.2, text: 'Nặng hơn cả yêu là THƯƠNG', style: 'gravity' },
    { t: 109.2, e: 111.2, text: 'Lòng có thể nào dễ buông', style: 'float' },

    // --- HOOK 2 (111.2 – 140.0s) ---
    { t: 111.2, e: 114.5, text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm', style: 'punch' },
    { t: 114.5, e: 118.0, text: 'Chừng nào vẫn còn ai nhắc đến tên', sub: 'thì anh còn chưa thể quên', style: 'slice' },
    { t: 118.0, e: 120.6, text: 'Một mình chơ vơ giữa trăm ngàn sắc màu', style: 'slice' },
    { t: 120.6, e: 124.8, text: 'Cớ sao anh chỉ một màu cô đơn', style: 'punch' },
    { t: 124.8, e: 128.3, text: 'Là tại anh luôn khóa trái con tim mình', sub: 'không để ai bước đến', style: 'punch' },
    { t: 128.3, e: 132.3, text: 'Vì chấp niệm trong lòng anh', sub: 'từ lâu vẹn nguyên với em', style: 'slice' },
    { t: 132.3, e: 134.3, text: 'Sâu trong vô thức anh ngỡ em đang nơi này', style: 'float' },
    { t: 134.3, e: 140.0, text: 'Ký ức vấn vương về em vơi đầy', style: 'punch' },

    // --- BRIDGE (140.0 – 166.0s) ---
    { t: 140.0, e: 143.0, text: 'Chắc có khi anh phải trông thấy', sub: 'ai đến bên cạnh em', style: 'float' },
    { t: 143.0, e: 146.0, text: 'Yêu rất yêu và cho rằng em là cả thế giới', style: 'float' },
    { t: 146.0, e: 147.4, text: 'Thì anh mới an lòng', style: 'slice' },
    { t: 147.4, e: 148.9, text: 'Gạt đi hết mơ mộng', style: 'slice' },
    { t: 148.9, e: 152.5, text: 'Rồi mới tự tin bước ra khỏi trói buộc mình lâu nay', style: 'float' },
    { t: 152.5, e: 154.9, text: 'Liệu em có nhớ những ấm áp', style: 'float' },
    { t: 154.9, e: 159.8, text: 'Khi nắng trong vòng tay ngắm nhìn trời mây', sub: 'nguyện sẽ cùng nhau đắp xây sau này', style: 'float' },
    { t: 159.8, e: 161.6, text: 'Hay chỉ mỗi anh giữ lấy thôi', style: 'slice' },
    { t: 161.6, e: 166.0, text: 'Còn giấc mơ của em giờ đã khác rồi', style: 'punch' },

    // --- OUTRO HOOK (166.0 – 197.0s) ---
    { t: 166.0, e: 171.1, text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm... dài như đêm', style: 'float' },
    { t: 171.1, e: 174.6, text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm', style: 'punch' },
    { t: 174.6, e: 178.0, text: 'Chừng nào vẫn còn ai nhắc đến tên', sub: 'thì anh còn chưa thể quên', style: 'slice' },
    { t: 178.0, e: 180.6, text: 'Một mình chơ vơ giữa trăm ngàn sắc màu', style: 'slice' },
    { t: 180.6, e: 184.8, text: 'Cớ sao anh chỉ một màu cô đơn', style: 'punch' },
    { t: 184.8, e: 188.3, text: 'Là tại anh luôn khóa trái con tim mình', sub: 'không để ai bước đến', style: 'punch' },
    { t: 188.3, e: 192.2, text: 'Vì chấp niệm trong lòng anh', sub: 'từ lâu vẹn nguyên với em', style: 'float' },
    { t: 192.2, e: 194.2, text: 'Sâu trong vô thức anh ngỡ em đang nơi này', style: 'float' },
    { t: 194.2, e: 197.0, text: 'Ký ức vấn vương về em vơi đầy', style: 'punch' },
  ],
};
