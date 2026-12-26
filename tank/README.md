# Đại chiến Tank

Game bắn tank 3D chạy trên trình duyệt (điện thoại ngang màn hình và máy tính), chơi một mình với bot hoặc cùng bạn bè.

- 9 xe tăng hiện đại, 7 bản đồ, 3 kiểu chơi (Trận đội, Hỗn chiến, Thủ căn cứ), mỗi phe 1 đến 10 xe, cùng phe hoặc khác phe.
- Tháp pháo xoay theo tay, tới đúng chỗ ngắm rồi mới bắn. Nhà, tường, cây, xe hơi đều phá được.
- Khóa mục tiêu, gọi pháo kích (nạp dần khi gây sát thương), thùng tiếp tế thả dù, bắn vào hông và đuôi xe đau hơn.
- Phím trên máy tính: WASD lái, chuột ngắm và bắn, E khóa mục tiêu, X pháo kích, C tự chạy thẳng.
- Chạy thử: `python3 -m http.server` trong thư mục này rồi mở `http://localhost:8000`.
- Chơi chung: nối thẳng bằng WebRTC, tìm nhau qua MQTT công cộng (gói tin mã hoá bằng mã phòng trong link). Cần mở từ một trang web thật (https), khung xem thử có thể chặn.

Tấn, tốc độ, cỡ pháo lấy từ số công bố. Máu, giáp, sức xuyên và nạp đạn là chỉ số cân bằng của game.

## Dựng lại tài nguyên
Mặt tiền nhà, lá cây và đồ vật trên phố dựng bằng Blender (module `bpy`): `tools/tank/mat_tien.py`, `la.py`, `vat.py`. Lửa khói: `chay_no.py`. Giọng hô: `thu_giong.py`.

## Nguồn
- Three.js r180 (MIT). Vật liệu và bầu trời: Poly Haven (CC0). Giọng nói: Supertonic 3 (MIT).
- Bản đồ Bến Ninh Kiều: © OpenStreetMap contributors, giấy phép ODbL 1.0 (https://www.openstreetmap.org/copyright). Dữ liệu đã chuyển đổi nằm ở `assets/ban/ninhkieu.json`, tạo bằng `tools/tank/ninhkieu.py`. Mặt tiền và nhiều dãy nhà phố là phần game tự dựng thêm.
