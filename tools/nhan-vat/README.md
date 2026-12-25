# Dựng nhân vật từ ảnh

Chạy bằng CPU, không cần dịch vụ ngoài. Ảnh gốc không nằm trong repo.

1. `ANH_GOC=<thư mục ảnh cảnh> python tach.py <thư mục ảnh> <tên>`: cắt từng người khỏi ảnh cảnh, chỉnh về tư thế đứng dang tay. Toạ độ khớp nằm trong `nguoi.py`.
2. `python ghep_nguoi.py <thư mục ảnh>`: ghép tạm Khoa và Minh (chưa có ảnh riêng).
3. `python tu_anh.py <thư mục data của MakeHuman> <thư mục ảnh> <thư mục ra> <tên>`: nắn cơ thể mẫu cho khớp hình dáng, phủ ảnh lên.
4. `node dong_goi.mjs <thư mục ra> ../../prototype/assets/nv`: giảm tam giác, nén.

Cần: Python có numpy, scipy, opencv-python, Pillow; Node có `meshoptimizer`; mã nguồn [MakeHuman](https://github.com/makehumancommunity/makehuman).

Cơ thể mẫu lấy từ dữ liệu của MakeHuman, phát hành theo CC0.
