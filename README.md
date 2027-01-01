# Thành Đô — Kinetic Code MV

Web MV tương tác cho ca khúc **Thành Đô (GUrbane)** — thuần HTML5 Canvas, CSS, Web Audio API, không cần build step.

## Tính năng
- Nhấn **BẮT ĐẦU** để chạy đồng thời nhạc (`audio.m4a`) và hình ảnh theo nhịp.
- Các cảnh chuyển động theo timeline bài hát: thành phố mưa + thẻ code glitch, bóng người dưới ô vàng, chữ kinetic phản chiếu, mắt ASCII, nhịp tim ECG, trái tim ASCII, cầu vồng chữ cong, bình minh kết thúc.
- Phím tắt: `Space` (phát/tạm dừng), `M` (tắt/bật tiếng), `F` (toàn màn hình).

## Chạy cục bộ
```bash
python -m http.server 8000
```
Mở `http://localhost:8000`.
