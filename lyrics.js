// Soft 3D Clay Diorama Storyboard & Lyrics for "Thành Đô" (GUrbane - Drill, 202s)
window.MV_DATA = {
  duration: 202,

  // Smooth gliding camera shots (ZERO shake!).
  // diorama: 'city' | 'heart' | 'umbrella' | 'lanterns' | 'ecg' | 'rainbow' | 'sunrise'
  shots: [
    // Intro Hook: Cozy clay Thành Đô night island
    { s: 0,     e: 15.1,  diorama: 'city',     tag: 'THÀNH ĐÔ · ĐÊM MƯA',     bg: '#161b33', fog: '#1b2240', keyCol: '#ffe2c2', rain: 1,
      camA: [9.5, 6.2, 13.5], camB: [5.0, 5.2, 11.5], look: [0, 1.8, 0] },
    // Intro Hook 2: Plump 3D Clay Heart floating calmly
    { s: 15.1,  e: 29.0,  diorama: 'heart',    tag: 'CHẤP NIỆM',              bg: '#1f162e', fog: '#271c3a', keyCol: '#ffd6e0', split: 0,
      camA: [-4.5, 2.2, 10.5], camB: [4.0, 1.8, 9.8], look: [0, 1.2, 0] },
    // Verse 1A: Sunset fading to night over clay Thành Đô
    { s: 29.0,  e: 38.6,  diorama: 'city',     tag: 'HOÀNG HÔN CŨNG TẮT',     bg: '#34223d', fog: '#462c47', keyCol: '#ffb88c', sun: 1, rain: 0.4,
      camA: [-9.0, 5.5, 13.5], camB: [-2.0, 4.4, 11.0], look: [0, 2.0, -1] },
    // Verse 1B: Golden Clay Umbrella in soft rain
    { s: 38.6,  e: 56.3,  diorama: 'umbrella', tag: 'NHỮNG CƠN MƯA BUỒN',     bg: '#152038', fog: '#1c2b48', keyCol: '#ffe8b6', rain: 1,
      camA: [6.2, 4.8, 9.5], camB: [-5.5, 3.8, 9.5], look: [0, 1.6, 0] },
    // Hook 1: Floating warm clay lanterns in night sky
    { s: 56.3,  e: 82.5,  diorama: 'lanterns', tag: 'MỘT MÀU CÔ ĐƠN',         bg: '#13162b', fog: '#1b1f3b', keyCol: '#ffd996',
      camA: [0, 1.5, 12.0], camB: [3.2, 3.5, 10.5], look: [0, 2.2, 0] },
    // Drop / Break: Minimal sculpted clay ECG & heart
    { s: 82.5,  e: 91.2,  diorama: 'ecg',      tag: 'NHỊP TIM',               bg: '#121c26', fog: '#162430', keyCol: '#bbf7d0',
      camA: [-2.0, 2.4, 10.5], camB: [2.0, 2.0, 9.8], look: [0, 1.0, 0] },
    // Verse 2A: Cozy clay city window night
    { s: 91.2,  e: 107.3, diorama: 'city',     tag: 'KÝ ỨC',                  bg: '#171a30', fog: '#1e2240', keyCol: '#d8e4ff', rain: 0.7,
      camA: [8.0, 5.6, 12.5], camB: [2.5, 4.6, 10.5], look: [0, 2.0, 0] },
    // Verse 2B: "Nặng hơn cả yêu là thương" — quiet clay heart close-up
    { s: 107.3, e: 111.2, diorama: 'heart',    tag: '',                       bg: '#23162d', fog: '#2d1c3a', keyCol: '#fecdd3', split: 0.15,
      camA: [0, 1.4, 9.2], camB: [0, 1.2, 7.6], look: [0, 1.2, 0] },
    // Hook 2: Split 3D Clay Heart drifting apart with warm inner core
    { s: 111.2, e: 140.0, diorama: 'heart',    tag: 'VẸN NGUYÊN VỚI EM',      bg: '#26142e', fog: '#331b3d', keyCol: '#fbcfe8', split: 1,
      camA: [-5.5, 2.0, 10.5], camB: [5.5, 2.4, 10.0], look: [0, 1.2, 0] },
    // Bridge: 5-Band Pastel Clay Rainbow & Fluffy Clay Clouds
    { s: 140.0, e: 166.0, diorama: 'rainbow',  tag: 'GIẤC MƠ ĐÃ KHÁC',        bg: '#2c2447', fog: '#46335c', keyCol: '#fde68a',
      camA: [-4.0, 3.2, 13.5], camB: [4.2, 4.2, 12.2], look: [0, 2.2, 0] },
    // Outro Hook A: Floating lanterns reprise
    { s: 166.0, e: 184.8, diorama: 'lanterns', tag: 'DÀI NHƯ ĐÊM',            bg: '#171730', fog: '#212142', keyCol: '#fde68a',
      camA: [-3.5, 2.5, 11.5], camB: [3.5, 3.2, 11.5], look: [0, 2.0, 0] },
    // Outro Hook B: Reunited warm golden clay heart
    { s: 184.8, e: 197.0, diorama: 'heart',    tag: 'VẸN NGUYÊN',             bg: '#2b1c2e', fog: '#3d2840', keyCol: '#fde68a', split: 0, gold: 1,
      camA: [4.5, 1.8, 9.6], camB: [-3.8, 1.6, 9.2], look: [0, 1.2, 0] },
    // Finale: Pastel Peach-Lavender Clay Sunrise over Thành Đô
    { s: 197.0, e: 202.0, diorama: 'sunrise',  tag: 'GURBANE',                bg: '#52325c', fog: '#8c5576', keyCol: '#ffedd5', sun: 1,
      camA: [0, 4.4, 13.5], camB: [0, 4.8, 11.2], look: [0, 2.4, 0] },
  ],

  // pos: 'top' | 'bottom' | 'center'
  lyrics: [
    // INTRO HOOK
    { t: 0.4,   e: 5.5,   text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm', pos: 'top' },
    { t: 5.5,   e: 10.2,  text: 'Chừng nào vẫn còn ai nhắc đến tên', sub: 'thì anh còn chưa thể quên', pos: 'top' },
    { t: 10.2,  e: 15.0,  text: 'Giữa trăm ngàn sắc màu', sub: 'cớ sao anh chỉ một màu cô đơn', pos: 'top' },
    { t: 15.1,  e: 20.5,  text: 'Khóa trái con tim mình', sub: 'không để ai bước đến', pos: 'top' },
    { t: 20.5,  e: 24.4,  text: 'Chấp niệm trong lòng anh', sub: 'từ lâu vẹn nguyên với em', pos: 'top' },
    { t: 24.4,  e: 29.0,  text: 'Sâu trong vô thức anh ngỡ em nơi này', sub: 'ký ức vấn vương về em vơi đầy', pos: 'top' },

    // VERSE 1
    { t: 29.1,  e: 31.5,  text: 'Thành đô khác xưa nhiều', pos: 'top' },
    { t: 31.5,  e: 32.6,  text: 'Em cũng vậy', pos: 'top' },
    { t: 32.6,  e: 34.9,  text: 'Hàng cây đã thưa dần', pos: 'top' },
    { t: 34.9,  e: 36.1,  text: 'Anh vẫn đây', pos: 'top' },
    { t: 36.1,  e: 38.6,  text: 'Chờ em đến hoàng hôn cũng tắt', sub: 'đêm xuống sắc', pos: 'top' },
    { t: 38.6,  e: 42.7,  text: 'Những cơn mưa buồn', sub: 'giăng kín lối anh đi', pos: 'top' },
    { t: 42.7,  e: 46.5,  text: 'Thật nhiều điều anh luôn giữ kín', sub: 'đợi một ngày được kể cho em nghe', pos: 'top' },
    { t: 46.5,  e: 49.6,  text: 'Chuyện tại nơi ta sinh ra, việc mình làm', sub: 'chuyện hợp rồi lại tan', pos: 'top' },
    { t: 49.6,  e: 51.8,  text: 'Thánh nhân đâu đãi kẻ khù khờ', pos: 'top', hero: true },
    { t: 51.8,  e: 56.3,  text: 'Vì nếu thế anh đã có chuyện tình', sub: 'đẹp như ý thơ mà anh thường mộng mơ', pos: 'top' },

    // HOOK 1
    { t: 56.3,  e: 59.4,  text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm', pos: 'top' },
    { t: 59.4,  e: 61.6,  text: 'Chừng nào vẫn còn ai nhắc đến tên', sub: 'thì anh còn chưa thể quên', pos: 'top' },
    { t: 61.6,  e: 66.0,  text: 'Một mình chơ vơ giữa trăm ngàn sắc màu', sub: 'cớ sao anh chỉ một màu cô đơn', pos: 'top' },
    { t: 69.9,  e: 73.4,  text: 'Là tại anh luôn khóa trái con tim mình', sub: 'không để ai bước đến', pos: 'top' },
    { t: 73.4,  e: 77.5,  text: 'Vì chấp niệm trong lòng anh', sub: 'từ lâu vẹn nguyên với em', pos: 'top' },
    { t: 77.5,  e: 79.4,  text: 'Sâu trong vô thức anh ngỡ em đang nơi này', pos: 'top' },
    { t: 79.4,  e: 82.5,  text: 'Ký ức vấn vương về em vơi đầy', pos: 'top' },

    // ECG DROP
    { t: 83.2,  e: 87.0,  text: '72 BPM · Đang tìm lại nhịp tim...', pos: 'top' },
    { t: 87.0,  e: 91.0,  text: '00 BPM · Thiếu một người', pos: 'top', hero: true },

    // VERSE 2
    { t: 91.4,  e: 100.8, text: 'Có nhiều người cạnh anh họ luôn muốn anh vui', pos: 'top' },
    { t: 100.8, e: 104.2, text: 'Nói anh buông bỏ thôi', sub: 'tìm cho mình ai kề bên mỗi tối', pos: 'top' },
    { t: 104.2, e: 107.3, text: 'Mà mấy đâu ai biết được', sub: 'chẳng đơn giản là chuyện yêu đương', pos: 'top' },
    { t: 107.3, e: 109.0, text: 'Nặng hơn cả yêu là thương', pos: 'top', hero: true },
    { t: 109.0, e: 111.2, text: 'Lòng có thể nào dễ buông', pos: 'top' },

    // HOOK 2
    { t: 111.2, e: 114.5, text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm', pos: 'top' },
    { t: 114.5, e: 118.0, text: 'Chừng nào vẫn còn ai nhắc đến tên', sub: 'thì anh còn chưa thể quên', pos: 'top' },
    { t: 118.0, e: 120.6, text: 'Một mình chơ vơ giữa trăm ngàn sắc màu', pos: 'top' },
    { t: 120.6, e: 124.8, text: 'Cớ sao anh chỉ một màu cô đơn', pos: 'top', hero: true },
    { t: 124.8, e: 128.3, text: 'Là tại anh luôn khóa trái con tim mình', sub: 'không để ai bước đến', pos: 'top' },
    { t: 128.3, e: 132.3, text: 'Vì chấp niệm trong lòng anh', sub: 'từ lâu vẹn nguyên với em', pos: 'top' },
    { t: 132.3, e: 134.3, text: 'Sâu trong vô thức anh ngỡ em đang nơi này', pos: 'top' },
    { t: 134.3, e: 140.0, text: 'Ký ức vấn vương về em vơi đầy', pos: 'top' },

    // BRIDGE
    { t: 140.0, e: 143.0, text: 'Chắc có khi anh phải trông thấy', sub: 'ai đến bên cạnh em', pos: 'top' },
    { t: 143.0, e: 146.0, text: 'Yêu rất yêu và cho rằng em là cả thế giới', pos: 'top' },
    { t: 146.0, e: 148.9, text: 'Thì anh mới an lòng', sub: 'gạt đi hết mơ mộng', pos: 'top' },
    { t: 148.9, e: 152.5, text: 'Bước ra khỏi trói buộc mình lâu nay', pos: 'top' },
    { t: 152.5, e: 154.9, text: 'Liệu em có nhớ những ấm áp', pos: 'top' },
    { t: 154.9, e: 159.8, text: 'Khi nắng trong vòng tay ngắm nhìn trời mây', sub: 'nguyện sẽ cùng nhau đắp xây sau này', pos: 'top' },
    { t: 159.8, e: 161.6, text: 'Hay chỉ mỗi anh giữ lấy thôi', pos: 'top' },
    { t: 161.6, e: 166.0, text: 'Còn giấc mơ của em giờ đã khác rồi', pos: 'top', hero: true },

    // OUTRO HOOK
    { t: 166.0, e: 171.1, text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm... dài như đêm', pos: 'top' },
    { t: 171.1, e: 174.6, text: 'Ngày nào mà còn thiếu vắng bóng em', sub: 'thì ngày còn dài như đêm', pos: 'top' },
    { t: 174.6, e: 178.0, text: 'Chừng nào vẫn còn ai nhắc đến tên', sub: 'thì anh còn chưa thể quên', pos: 'top' },
    { t: 178.0, e: 180.6, text: 'Một mình chơ vơ giữa trăm ngàn sắc màu', pos: 'top' },
    { t: 180.6, e: 184.8, text: 'Cớ sao anh chỉ một màu cô đơn', pos: 'top' },
    { t: 184.8, e: 188.3, text: 'Là tại anh luôn khóa trái con tim mình', sub: 'không để ai bước đến', pos: 'top' },
    { t: 188.3, e: 192.2, text: 'Vì chấp niệm trong lòng anh', sub: 'từ lâu vẹn nguyên với em', pos: 'top' },
    { t: 192.2, e: 197.0, text: 'Ký ức vấn vương về em vơi đầy', sub: 'sâu trong vô thức anh ngỡ em đang nơi này', pos: 'top' },

    // FINALE
    { t: 197.0, e: 202.0, text: 'THÀNH ĐÔ', sub: 'Ký ức vấn vương về em vơi đầy', pos: 'top', hero: true },
  ],
};
