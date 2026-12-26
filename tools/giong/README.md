# Lồng tiếng

Giọng do máy đọc (Supertonic 3, giấy phép MIT), chạy ngay trên máy, không gửi lời thoại ra ngoài.

1. `node kich_ban.mjs ../../prototype/js > loi.json`: lấy mọi câu thoại từ mã nguồn game.
2. `python thu_am.py loi.json tam 0 1`: thu từng câu. Mỗi câu đọc nhiều lần, một máy nhận dạng tiếng Việt chấm độ rõ, giữ bản rõ và đúng sắc thái nhất. Chia việc: `0 4`, `1 4`, `2 4`, `3 4` chạy song song.
3. `python thu_am.py --goi loi.json tam ../../prototype/assets/giong`: đóng gói.

Cần: `sherpa-onnx numpy scipy soxr soundfile`, `ffmpeg`, và trong thư mục `dl/` hai model của [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx/releases): `sherpa-onnx-supertonic-3-tts-int8-2026-05-11`, `sherpa-onnx-zipformer-vi-30M-int8-2026-02-09`.

Đổi giọng một vai: sửa bảng `VAI` trong `thu_am.py`. Đổi lời: sửa câu trong `prototype/js/truyen.js` (màn 1, câu chung) hoặc `prototype/js/map/m2.js` tới `m5.js` rồi chạy lại ba bước; câu nào không có tiếng thì game chỉ hiện phụ đề.
