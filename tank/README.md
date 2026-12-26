# Đại chiến Tank

Game bắn tank 3D chạy trên trình duyệt (điện thoại ngang màn hình và máy tính), chơi một mình với bot hoặc cùng bạn bè.

- 9 xe tăng hiện đại, 7 bản đồ, 3 kiểu chơi (Trận đội, Hỗn chiến, Thủ căn cứ), mỗi phe 1 đến 10 xe, cùng phe hoặc khác phe.
- Sáu loại đạn: xuyên giáp, nổ lõm, nổ mạnh, đạn cháy, tên lửa tự dẫn, xung điện (loại cuối là hư cấu). Bấm nút Đạn hoặc phím 1 đến 6; bốn loại sau có số viên, nhặt thùng tiếp tế để đầy lại.
- Tháp pháo xoay theo tay, tới đúng chỗ ngắm rồi mới bắn. Đạn nổ ngay khi chạm nhà, xe, cây, cột, tường chứ không xuyên qua; nhà thủng rồi sập, xe hơi và phuy xăng nổ dây chuyền.
- Khóa mục tiêu, gọi pháo kích (nạp dần khi gây sát thương), thùng tiếp tế thả dù, bắn vào hông và đuôi xe đau hơn.
- Phím trên máy tính: WASD lái, chuột ngắm và bắn, E khóa mục tiêu, X pháo kích, C tự chạy thẳng.
- Chạy thử: `python3 -m http.server` trong thư mục này rồi mở `http://localhost:8000`.
- Chơi chung: trên trang GitHub Pages, ai mở game cũng hiện trong mục Chơi cùng bạn, một người mở phòng, người kia bấm Vào. Vẫn vào được bằng mã 6 ký tự hoặc link. Nối thẳng bằng WebRTC, tìm nhau qua MQTT công cộng (gói tin mã hoá bằng mã phòng, trên trang GitHub Pages trộn thêm khóa từ mật khẩu). Cần mở từ một trang web thật (https), khung xem thử có thể chặn.
- Điều khiển trên điện thoại: chạm rồi nhả tại chỗ mới là bấm nút, kéo từ nút là ngắm. Mũi tên trên vòng cần lái và dưới đất chỉ đầu xe. Khi giao chiến xe tự chọn chạy tới hoặc lùi, bên nào ít phải quay thân hơn. Kiểu lái đổi trong Cài đặt.
- Bắn trúng đồng đội vẫn mất máu, người bắn bị trừ điểm sát thương, hạ nhầm thì phe địch được điểm.
- Mất mạng giữa trận: quá 4 giây thì bot lái tạm, có mạng lại thì trả xe. Chủ phòng rớt, tắt màn hình hoặc sang app khác thì máy còn lại giữ trận. Hai máy cùng thành chủ phòng khi đứt mạng thì gặp lại chọn một, ưu tiên trận chạy lâu hơn (`soatMang`, `phanXu` trong `main.js`).

Tấn, tốc độ, cỡ pháo lấy từ số công bố. Máu, giáp, sức xuyên và nạp đạn là chỉ số cân bằng của game.

## Bản GitHub Pages (có mật khẩu)
- `.github/workflows/pages.yml` chạy khi nhánh `main` thay đổi, dựng trang bằng `tools/tank/trang.mjs` (màn nhập mật khẩu: `tools/tank/cong.html`).
- Mật khẩu lấy từ Actions secret `GAME_PASSWORD` (ít nhất 10 ký tự), không ghi trong repo. Đổi mật khẩu: sửa secret rồi chạy lại workflow.
- Cài được về màn hình chính (biểu tượng và file khai báo ở `tools/tank/site/`), vẫn cần mạng để tải.
- Mã game trên trang được mã hóa; hình và âm thanh thì không. Repo công khai nên ai cũng đọc được mã nguồn trong repo.

## Dựng lại tài nguyên
Mặt tiền nhà, lá cây và đồ vật trên phố dựng bằng Blender (module `bpy`): `tools/tank/mat_tien.py`, `la.py`, `vat.py`. Lửa khói: `chay_no.py`. Giọng hô: `thu_giong.py`.

## Nguồn
- Three.js r180 (MIT). Vật liệu và bầu trời: Poly Haven (CC0). Giọng nói: Supertonic 3 (MIT).
- Bản đồ Bến Ninh Kiều: © OpenStreetMap contributors, giấy phép ODbL 1.0 (https://www.openstreetmap.org/copyright). Dữ liệu đã chuyển đổi nằm ở `assets/ban/ninhkieu.json`, tạo bằng `tools/tank/ninhkieu.py`. Mặt tiền và nhiều dãy nhà phố là phần game tự dựng thêm.
