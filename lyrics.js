// Timeline & lyrics aligned to audio.m4a (Thành Đô Drill - GUrbane, 202s)
window.MV_DATA = {
  duration: 202,

  // Visual scenes keyed by start time (seconds)
  scenes: [
    { start: 0,    end: 29.0,  mode: 'intro',    label: 'INTRO · HOOK' },
    { start: 29.0, end: 56.3,  mode: 'umbrella', label: 'VERSE 1' },
    { start: 56.3, end: 64.5,  mode: 'echo',     label: 'HOOK 1' },
    { start: 64.5, end: 69.9,  mode: 'eye',      label: 'MEMORY EYE' },
    { start: 69.9, end: 82.5,  mode: 'echo',     label: 'HOOK 1' },
    { start: 82.5, end: 91.2,  mode: 'ecg',      label: 'HEARTBEAT' },
    { start: 91.2, end: 111.2, mode: 'rain',     label: 'VERSE 2' },
    { start: 111.2, end: 124.8, mode: 'heart',   label: 'HOOK 2' },
    { start: 124.8, end: 140.0, mode: 'shatter', label: 'HOOK 2 · DROP' },
    { start: 140.0, end: 166.0, mode: 'rainbow', label: 'BRIDGE' },
    { start: 166.0, end: 184.8, mode: 'echo',    label: 'OUTRO HOOK' },
    { start: 184.8, end: 197.0, mode: 'heart',   label: 'OUTRO HOOK' },
    { start: 197.0, end: 202.0, mode: 'sunrise', label: 'FINALE' },
  ],

  // Code card poetic snippets (shown during intro & verse 2)
  codeBlocks: [
    {
      start: 0.4,
      end: 15.0,
      glitchAt: 11.4,
      alertText: '⚠ Cảnh báo: nỗi nhớ sắp tràn bộ nhớ',
      lines: [
        '<span class="tok-com">// 02:17, thành đô vẫn mưa</span>',
        '<span class="tok-kw">const</span> em = <span class="tok-kw">await</span> <span class="tok-fn">tìmEm</span>(<span class="tok-str">"ký ức"</span>);',
        '<span class="tok-kw">while</span> (đêm.dài) { anh.<span class="tok-fn">nhớEm</span>++; }',
        '<span class="tok-com">// status: cô_đơn = true</span>',
      ],
    },
    {
      start: 91.4,
      end: 110.8,
      glitchAt: 107.2,
      alertText: '⚠ Lỗi: không thể buông bỏ chấp niệm',
      lines: [
        '<span class="tok-com">// mọi người bảo: buông đi</span>',
        '<span class="tok-kw">if</span> (chỉLà === <span class="tok-str">"yêu"</span>) <span class="tok-kw">return</span> quên();',
        '<span class="tok-kw">const</span> nặngHơnYêu = <span class="tok-str">"thương"</span>;',
        '<span class="tok-fn">console.log</span>(lòng.<span class="tok-fn">buông</span>()); <span class="tok-com">// false</span>',
      ],
    },
  ],

  // style: 'hero' | 'normal' | 'split' | 'soft'
  lyrics: [
    // --- INTRO HOOK (0.0 – 29.0s) ---
    { t: 0.2,   e: 5.5,   text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm', style: 'hero' },
    { t: 5.5,   e: 10.2,  text: 'Chừng nào vẫn còn ai nhắc đến tên', sub: 'thì anh còn chưa thể quên', style: 'split' },
    { t: 10.2,  e: 15.0,  text: 'Một mình chơ vơ giữa trăm ngàn sắc màu', sub: 'cớ sao anh chỉ một màu cô đơn', style: 'hero' },
    { t: 15.1,  e: 20.5,  text: 'Là tại anh luôn khóa trái con tim mình', sub: 'không để ai bước đến', style: 'split' },
    { t: 20.5,  e: 24.4,  text: 'Vì chấp niệm trong lòng anh', sub: 'từ lâu vẹn nguyên với em', style: 'soft' },
    { t: 24.4,  e: 29.0,  text: 'Sâu trong vô thức anh ngỡ em nơi này', sub: 'ký ức vấn vương về em vơi đầy', style: 'hero' },

    // --- VERSE 1 (29.0 – 56.3s) ---
    { t: 29.1,  e: 31.5,  text: 'Thành đô khác xưa nhiều', style: 'soft' },
    { t: 31.5,  e: 32.5,  text: 'Em cũng vậy', style: 'soft' },
    { t: 32.5,  e: 34.9,  text: 'Hàng cây đã thưa dần', style: 'normal' },
    { t: 34.9,  e: 36.1,  text: 'Anh vẫn đây', style: 'normal' },
    { t: 36.1,  e: 37.7,  text: 'Chờ em đến hoàng hôn cũng tắt', style: 'normal' },
    { t: 37.7,  e: 38.6,  text: 'Đêm xuống sắc', style: 'split' },
    { t: 38.6,  e: 42.7,  text: 'Những cơn mưa buồn giăng kín lối anh đi', style: 'normal' },
    { t: 42.7,  e: 44.4,  text: 'Thật nhiều điều anh luôn giữ kín', style: 'normal' },
    { t: 44.4,  e: 46.5,  text: 'Đợi một ngày được kể cho em nghe', style: 'normal' },
    { t: 46.5,  e: 49.6,  text: 'Chuyện tại nơi ta sinh ra, việc mình làm', sub: 'chuyện hợp rồi lại tan', style: 'split' },
    { t: 49.6,  e: 51.8,  text: 'Thánh nhân đâu đãi kẻ khù khờ', style: 'hero' },
    { t: 51.8,  e: 56.3,  text: 'Vì nếu thế anh đã có chuyện tình', sub: 'đẹp như ý thơ mà anh thường mộng mơ', style: 'soft' },

    // --- HOOK 1 (56.3 – 82.5s) ---
    { t: 56.3,  e: 59.4,  text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm', style: 'hero' },
    { t: 59.4,  e: 61.6,  text: 'Chừng nào vẫn còn ai nhắc đến tên', sub: 'thì anh còn chưa thể quên', style: 'split' },
    { t: 61.6,  e: 65.5,  text: 'Một mình chơ vơ giữa trăm ngàn sắc màu', sub: 'cớ sao anh chỉ một màu cô đơn', style: 'hero' },
    { t: 69.9,  e: 73.4,  text: 'Là tại anh luôn khóa trái con tim mình', sub: 'không để ai bước đến', style: 'hero' },
    { t: 73.4,  e: 77.5,  text: 'Vì chấp niệm trong lòng anh', sub: 'từ lâu vẹn nguyên với em', style: 'split' },
    { t: 77.5,  e: 79.4,  text: 'Sâu trong vô thức anh ngỡ em đang nơi này', style: 'normal' },
    { t: 79.4,  e: 82.5,  text: 'Ký ức vấn vương về em vơi đầy', style: 'hero' },

    // --- DROP / ECG (82.5 – 91.2s) ---
    { t: 83.2,  e: 87.0,  text: '> chạy lại trái tim...', style: 'soft' },
    { t: 87.0,  e: 91.0,  text: 'LỖI: thiếu một người', style: 'hero' },

    // --- VERSE 2 (91.2 – 111.2s) ---
    { t: 91.2,  e: 100.8, text: 'Có nhiều người cạnh anh họ luôn muốn anh vui', style: 'normal' },
    { t: 100.8, e: 104.2, text: 'Nói anh buông bỏ thôi', sub: 'tìm cho mình ai kề bên mỗi tối', style: 'split' },
    { t: 104.2, e: 107.3, text: 'Mà mấy đâu ai biết được', sub: 'chẳng đơn giản là chuyện yêu đương', style: 'normal' },
    { t: 107.3, e: 109.0, text: 'Nặng hơn cả yêu là thương', style: 'hero' },
    { t: 109.0, e: 111.2, text: 'Lòng có thể nào dễ buông', style: 'soft' },

    // --- HOOK 2 (111.2 – 140.0s) ---
    { t: 111.2, e: 114.5, text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm', style: 'hero' },
    { t: 114.5, e: 118.0, text: 'Chừng nào vẫn còn ai nhắc đến tên', sub: 'thì anh còn chưa thể quên', style: 'split' },
    { t: 118.0, e: 120.6, text: 'Một mình chơ vơ giữa trăm ngàn sắc màu', style: 'hero' },
    { t: 120.6, e: 124.8, text: 'Cớ sao anh chỉ một màu cô đơn', style: 'hero' },
    { t: 124.8, e: 128.3, text: 'Là tại anh luôn khóa trái con tim mình', sub: 'không để ai bước đến', style: 'hero' },
    { t: 128.3, e: 132.3, text: 'Vì chấp niệm trong lòng anh', sub: 'từ lâu vẹn nguyên với em', style: 'split' },
    { t: 132.3, e: 134.3, text: 'Sâu trong vô thức anh ngỡ em đang nơi này', style: 'normal' },
    { t: 134.3, e: 140.0, text: 'Ký ức vấn vương về em vơi đầy', style: 'hero' },

    // --- BRIDGE (140.0 – 166.0s) ---
    { t: 140.0, e: 143.0, text: 'Chắc có khi anh phải trông thấy', sub: 'ai đến bên cạnh em', style: 'soft' },
    { t: 143.0, e: 146.0, text: 'Yêu rất yêu và cho rằng em là cả thế giới', style: 'normal' },
    { t: 146.0, e: 147.4, text: 'Thì anh mới an lòng', style: 'soft' },
    { t: 147.4, e: 148.9, text: 'Gạt đi hết mơ mộng', style: 'soft' },
    { t: 148.9, e: 152.5, text: 'Rồi mới tự tin bước ra khỏi trói buộc mình lâu nay', style: 'split' },
    { t: 152.5, e: 154.9, text: 'Liệu em có nhớ những ấm áp', style: 'soft' },
    { t: 154.9, e: 159.8, text: 'Khi nắng trong vòng tay ngắm nhìn trời mây', sub: 'nguyện sẽ cùng nhau đắp xây sau này', style: 'normal' },
    { t: 159.8, e: 161.6, text: 'Hay chỉ mỗi anh giữ lấy thôi', style: 'soft' },
    { t: 161.6, e: 166.0, text: 'Còn giấc mơ của em giờ đã khác rồi', style: 'hero' },

    // --- OUTRO HOOK (166.0 – 197.0s) ---
    { t: 166.0, e: 171.1, text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm... dài như đêm', style: 'hero' },
    { t: 171.1, e: 174.6, text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm', style: 'hero' },
    { t: 174.6, e: 178.0, text: 'Chừng nào vẫn còn ai nhắc đến tên', sub: 'thì anh còn chưa thể quên', style: 'split' },
    { t: 178.0, e: 180.6, text: 'Một mình chơ vơ giữa trăm ngàn sắc màu', style: 'hero' },
    { t: 180.6, e: 184.8, text: 'Cớ sao anh chỉ một màu cô đơn', style: 'hero' },
    { t: 184.8, e: 188.3, text: 'Là tại anh luôn khóa trái con tim mình', sub: 'không để ai bước đến', style: 'hero' },
    { t: 188.3, e: 192.2, text: 'Vì chấp niệm trong lòng anh', sub: 'từ lâu vẹn nguyên với em', style: 'split' },
    { t: 192.2, e: 194.2, text: 'Sâu trong vô thức anh ngỡ em đang nơi này', style: 'normal' },
    { t: 194.2, e: 197.2, text: 'Ký ức vấn vương về em vơi đầy', style: 'hero' },
  ],
};
