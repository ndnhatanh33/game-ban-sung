# Dựng nhân vật từ ảnh

Chạy bằng CPU, không cần dịch vụ ngoài. Ảnh gốc không nằm trong repo.

1. Có đủ ba góc ảnh: `python chuan.py <trước> <lưng> <ngang> <thư mục ảnh> <tên>`, rồi ghi mốc đo vào `moc.py` (nhân vật chơi) hoặc `moc_zb.py` (zombie).
2. Chỉ có ảnh cảnh: `ANH_GOC=<thư mục ảnh cảnh> python tach.py <thư mục ảnh> <tên>`: cắt từng người khỏi ảnh cảnh, chỉnh về tư thế đứng dang tay. Toạ độ khớp nằm trong `nguoi.py`.
3. `python tu_anh.py <thư mục data của MakeHuman> <thư mục ảnh> <thư mục ra> <tên>`: nắn cơ thể mẫu cho khớp hình dáng, phủ ảnh lên. Người có ảnh ngang: khối mặt giữ giải phẫu tự nhiên và chỉ nắn mềm, đuôi tóc là khối riêng.
4. `node dong_goi.mjs <thư mục ra> ../../prototype/assets/nv`: giảm tam giác, nén.
5. `bien_the.py`: tô lại ảnh của zombie gốc thành biến thể (`<tên>_c_<biến thể>.jpg`).

Cần: Python có numpy, scipy, opencv-python, Pillow; Node có `meshoptimizer`; mã nguồn [MakeHuman](https://github.com/makehumancommunity/makehuman).

Cơ thể mẫu lấy từ dữ liệu của MakeHuman, phát hành theo CC0.
