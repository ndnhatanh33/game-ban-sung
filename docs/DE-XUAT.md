# Đề xuất làm game "Chuyến xe cuối"

Tên game, cốt truyện và nhân vật là đề xuất, đổi được. Tên và hình riêng, không dùng tài sản của Left 4 Dead.

## 1. Chọn nền tảng: làm trên web

| | Web (Three.js) | Godot 4 | Unreal 5 |
|---|---|---|---|
| Hân vào chơi | Mở link | Cài game, mở Steam | Cài game nặng |
| Dùng lại code của `online-quiz-game` | Có | Không | Không |
| Trần đồ hoạ | Khá, tuỳ chất lượng model | Khá hơn | Cao nhất |
| Chơi bằng trình duyệt điện thoại | Có, cần trợ ngắm | Hạn chế | Không, UE5 không còn xuất ra web |

**Chọn web**, vì điện thoại là máy chính và PC cũng chơi bằng trình duyệt.

Yêu cầu hình: tả thực, tối, rùng rợn; người và zombie phải giống thật.

- **Môi trường:** dùng ảnh chụp vật liệu và đồ vật quét 3D của Poly Haven (CC0). Đã có trong bản thử.
- **Người và zombie:** dựng từ ảnh mẫu, phủ lên cơ thể 3D của MakeHuman (CC0), cách làm ở [tools/nhan-vat](../tools/nhan-vat/README.md). Hiện có 4 nhân vật chơi, 9 zombie dựng từ ảnh và 7 biến thể.
  - Bốn nhân vật chính và 9 zombie gốc đều dựng từ đủ ba góc ảnh: trước, lưng, ngang.
  - Biến thể dùng lại cơ thể con gốc, đổi quần áo, da, tóc, mũ, nên vẫn còn nét giống.
  - Không làm zombie trẻ em, không làm cảnh bắn trẻ em.
- **Giấy phép:** repo này công khai, không đưa file model gốc của Mixamo hay Fab lên đây khi chưa rõ điều khoản cho phép.

## 2. Phần mạng: cái gì lấy từ `online-quiz-game`

| Phần | Kết luận |
|---|---|
| Mời bằng link, mã phòng, mã hoá (`src/p2p.ts`) | Dùng lại |
| Tìm nhau qua MQTT, nối thẳng WebRTC | Dùng lại |
| Mic (`src/voice.ts`) | Dùng lại, thêm giữ phím để nói và đèn báo ai đang nói |
| Chat | Dùng lại hàm lọc chữ và cách lưu tin, làm lại giao diện trong trận |
| Đồng bộ trạng thái (`presence`, `src/sync.ts`) | **Viết mới** |
| Chạy tiếp qua MQTT khi không nối thẳng được | **Không dùng cho lúc bắn**, thay bằng TURN |

Vì sao phải viết mới phần đồng bộ: game đố vui gửi cả trạng thái dạng JSON qua kênh có thứ tự, mỗi máy tự giữ phần của mình. Game bắn súng cần vị trí của khoảng 30 zombie nhiều lần mỗi giây, và mọi máy phải thấy cùng một con zombie.

Thiết kế mới:

1. **Một máy làm chủ trận** (máy tạo phòng): chạy zombie, bot, đạo diễn AI và tính sát thương.
2. **Hai kênh WebRTC**: kênh nhanh, cho phép rơi gói (vị trí, khoảng 15 đến 20 lần mỗi giây, dạng nhị phân) và kênh chắc chắn (sát thương, nhặt đồ, nhiệm vụ, chat).
3. **Máy khách** đi và bắn ngay trên máy mình, zombie được làm mượt giữa hai gói tin.
4. **Ai chưa vào thì bot thay chỗ.** Người vào giữa trận lấy lại chỗ của bot.
5. **Máy chủ trận rớt** thì máy khác nhận tiếp từ trạng thái gần nhất.
6. **TURN dự phòng** khi hai mạng không nối thẳng được, thường gặp ở 4G. Cloudflare Realtime TURN miễn phí 1.000 GB đầu mỗi tháng, sau đó 0,05 USD/GB (dùng chung hạn mức với SFU). Cần thêm một hàm nhỏ cấp mật khẩu tạm, vì không được để khoá trong mã nguồn trang.

Hạn chế: người giữ máy chủ trận có độ trễ thấp hơn người còn lại. Chống gian lận gần như không có, chấp nhận được khi chơi với người quen.

## 3. Cơ chế tham khảo

| Cơ chế | Trong game | Bản chơi thử |
|---|---|---|
| Đạo diễn AI: dồn dần, cao trào, cho nghỉ | Đợt zombie tuỳ máu và áp lực của đội | Có |
| Đồng đội gục, kéo dậy | Gục còn bắn được súng lục | Có |
| Đẩy zombie, bom dụ zombie | Phím F và G | Có |
| Mất đầu, văng xác theo hướng đạn | Bản thật dùng ragdoll của Rapier | Bản đơn giản |
| Giật súng, tâm nở, ngắm, nạp đạn | | Có |
| Zombie có tính cách riêng | Máu, tốc độ, giác quan, năng lực khác nhau, xem Sổ tay zombie trong game | 15 loại và 1 khổng lồ |
| Zombie nghe tiếng động, thấy đèn pin, vòng hai bên | Tiếng súng to thì gọi zombie ở xa hơn | Có |
| Nhiều súng | 5 súng dài và súng lục, nhặt dọc phố | Có |
| Đèn pin, túi cứu thương, thuốc giảm đau | Băng bó được cho đồng đội, bot cũng băng lại cho mình | Có |
| Cảnh dẫn truyện | Mở đầu, khổng lồ xuất hiện, mở cổng, kết màn | Có, lồng tiếng |
| Chế độ dịu mắt | Giảm chớp lửa súng, rung và nhiễu hạt | Có, bật sẵn |
| Sấm che tiếng súng | Lúc trời đang sấm, zombie gần như không nghe thấy súng | Có |
| Phố là vũ khí | Bật chống trộm xe máy hoặc loa phường để dụ zombie, bắn nổ xe và bình gas | Có |
| Hạ lén, né đẹp | Hạ zombie từ sau lưng không gây tiếng động; né đúng lúc bị đánh thì con đó lảo đảo, ăn đòn gấp đôi | Có |
| Hiệu lệnh cho đồng đội | Chỉ một con để cả đội bắn, hoặc bảo đội giữ chỗ | Có |
| Đồng hồ thật, vé xe 47 | Trận bắt đầu lúc 2 giờ 13, quá 3 giờ zombie dồn dập hơn; sáu tấm vé trên phố đổi lời kết | Có |
| Mỗi đêm một kiểu trời | Mưa, giông, sương, từ trận thứ hai chọn ngẫu nhiên | Có |
| Trợ ngắm, tự bắn, tay cầm, dời nút | Chỉnh trong Cài đặt | Có |
| Điểm lưu | Tự lưu ở đầu mỗi nhiệm vụ, mỗi món đồ tìm được và mỗi chặng đường; thua hoặc thoát ra thì chơi tiếp từ đó, súng mang sang màn sau | Có |
| Chơi nhanh, không theo truyện | Cầm cự (chống từng đợt, chọn nâng cấp), Giao thuốc (chạy đua thời gian), Săn trùm (5 con khổng lồ); chơi được trên cả năm bản đồ, có lưu kỷ lục | Có |
| Lựa chọn trong truyện | Đưa thuốc cho ghe nào, ai ở lại giữ đèn; đổi lời kết | Có |
| Ngắm qua ống kính | Kính chấm đỏ nhìn xuyên được, súng bắn tỉa có ống ngắm phóng to | Có |

## 4. Cốt truyện 5 màn

Đêm thứ ba. Chú Tư, ba của Nam, giữ chiếc xe khách số 47 nổ máy ở bến liên tỉnh, đợi con tới 3 giờ sáng. Bốn người băng qua phố theo giọng chú trên bộ đàm. Khi họ tới nơi, xe còn sáng đèn mà không có người lái. Mỗi người chọn một vai và tự đặt tên:

| Vai | Tên mặc định | Năng lực |
|---|---|---|
| Xung kích | Nam | Súng dài mạnh hơn 20%, băng đạn thêm 25% |
| Trinh sát | Hân | Chạy nhanh hơn 15%, bắn trúng đầu mạnh hơn 50% |
| Thợ máy | Khoa | Bật máy nhanh gấp đôi, nạp đạn nhanh hơn 25%, thêm 1 bom dụ |
| Quân y | Minh | Cứu đồng đội nhanh gấp đôi, mang 2 túi, băng bó hồi đầy máu |

1. **Phố đêm:** tìm chú Tư và chuyến xe cuối.
2. **Đèo sương mù:** xe hỏng giữa đèo, trong băng cassette còn giọng của ba.
3. **Khách sạn trên đồi:** Hân quay lại tìm mười hai người khách.
4. **Chợ nổi:** đủ thuốc cho một ghe, mà có hai ghe đang chờ Minh.
5. **Hải đăng:** thắp đèn gọi tàu, và ai sẽ ở lại giữ đèn.

Cả năm màn đã chơi được từ đầu tới cuối trong bản chơi thử, mỗi màn có cảnh dẫn, năm món đồ kể chuyện và một trận cầm cự riêng.

## 5. Thứ tự làm

1. **Nối mạng trước:** hai người cùng đi, bắn, thấy cùng zombie, chat và mic trong màn 1. Rủi ro lớn nhất nằm ở đây.
2. **Màn 2 đến 5, lồng tiếng Việt, điểm lưu, chơi nhanh:** đã xong bản đầu, xem [tools/giong](../tools/giong/README.md).
3. **Chơi thử trên điện thoại thật**, chỉnh độ khó và nút bấm theo góp ý.
4. **Tối ưu và phát hành** lên GitHub Pages như `online-quiz-game`.

## 6. Bản chơi thử đã kiểm tra gì

- Trình duyệt tự động chơi hết năm màn, máy chơi thử đứng bắn, không né: mức Dễ thắng cả năm màn; mức Vừa thắng cả năm màn, riêng màn 5 thắng 2 trên 3 lượt; mức Khó mới thắng màn 3.
- Chơi nhanh: Cầm cự trên bốn bản đồ, Giao thuốc và Săn trùm trên ba bản đồ chạy trọn. Độ khó đã tăng sau khi máy chơi thử thắng quá dễ.
- Điểm lưu: lưu rồi nạp lại ở mọi bước của cả năm màn, đúng vị trí, máu và đạn.
- Lồng tiếng: 382 câu đều có tiếng và giải mã được. Trong 187 câu của màn 2 đến 5, máy nhận dạng nghe đúng từng chữ 168 câu, còn lại lệch vài chữ.
- Kính ngắm cả 6 súng; súng, đèn pin, băng bó, bot cứu người, năng lực zombie; sấm, dụ, hạ lén, né; chuột, phím, chat, thua, chơi lại.
- Các nút cảm ứng không chồng nhau trên điện thoại giả lập, dọc và ngang.
- Ánh sáng từng màn tính sẵn vào `prototype/assets/anh-sang*.webp`; đổi đồ vật hoặc đèn thì chạy lại `tools/anh-sang.js`.

**Chưa kiểm tra:** tốc độ khung hình trên máy có card đồ hoạ thật, cảm giác bắn bằng tay người, âm thanh, thao tác cảm ứng trên điện thoại thật; chưa có người nghe duyệt giọng.

## Nguồn

- Valve, [The AI Systems of Left 4 Dead](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf) và [Replayable Cooperative Game Design](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf). Phần nhịp ba pha lấy qua kết quả tìm kiếm, chưa đọc hết hai tài liệu này.
- Cloudflare, [giá Realtime TURN](https://developers.cloudflare.com/realtime/pricing/) (qua kết quả tìm kiếm, 25/12/2026).
- [Poly Haven](https://polyhaven.com/license), CC0: ảnh vật liệu và đồ vật trong `prototype/assets/`.
- [MakeHuman](https://github.com/makehumancommunity/makehuman), dữ liệu cơ thể CC0: nền của các nhân vật trong `prototype/assets/nv/`.
- [Supertonic 3](https://github.com/supertone-inc/supertonic), giấy phép MIT: giọng đọc trong `prototype/assets/giong/`, tạo bằng máy, không phải diễn viên.
- [Three.js](https://threejs.org), giấy phép MIT, bản sao ở `prototype/vendor/LICENSE`.
