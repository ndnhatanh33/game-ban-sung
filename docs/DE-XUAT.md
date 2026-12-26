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
- **Người và zombie:** dựng từ ảnh mẫu, phủ lên cơ thể 3D của MakeHuman (CC0), cách làm ở [tools/nhan-vat](../tools/nhan-vat/README.md). Hiện có 4 nhân vật chơi và 8 loại zombie.
  - Nhân vật nam và zombie văn phòng có đủ ảnh trước, sau, ngang.
  - Bốn nhân vật chính đã dựng từ đủ ba góc ảnh: trước, lưng, ngang.
  - 8 trong 9 loại zombie mới có ảnh phía trước, nên lưng và hai bên là phỏng đoán.
  - Chưa làm con bò dưới đất. Bỏ zombie trẻ em, không làm cảnh bắn trẻ em.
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
| Zombie đặc biệt | 4 đến 5 loại, thiết kế riêng | 1 loại khổng lồ |
| Phòng an toàn, lưu tiến trình | Cuối mỗi màn | Chưa |

## 4. Cốt truyện 5 màn

Bốn người lỡ chuyến di tản tìm đường ra biển. Mỗi người chọn một vai và tự đặt tên:

| Vai | Tên mặc định | Năng lực |
|---|---|---|
| Xung kích | Nam | Súng trường mạnh hơn 20%, băng 50 viên |
| Trinh sát | Hân | Chạy nhanh hơn 15%, bắn trúng đầu mạnh hơn 50% |
| Thợ máy | Khoa | Bật máy nhanh gấp đôi, nạp đạn nhanh hơn 25%, thêm 1 bom dụ |
| Quân y | Minh | Cứu đồng đội nhanh gấp đôi, mang 2 túi cứu thương |

1. **Phố đêm** (Sài Gòn): bật máy phát điện, mở cổng, lên xe khách.
2. **Đèo sương mù:** xe hỏng trong hầm, vừa đẩy xe vừa giữ đuốc sáng.
3. **Khách sạn trên đồi:** tìm đội cứu hộ ở tầng 7. Đội biết được tàu chỉ quay lại nếu hải đăng sáng.
4. **Chợ nổi:** gom xăng giữa các ghe trong đêm lũ.
5. **Hải đăng:** thắp đèn, cầm cự tới bình minh. Ai lên được tàu quyết định đoạn kết.

## 5. Thứ tự làm

1. **Nối mạng trước:** hai người cùng đi, bắn, thấy cùng zombie, chat và mic trong màn 1. Rủi ro lớn nhất nằm ở đây.
2. **Hình thật:** dựng lại 8 zombie khi có đủ ba góc ảnh, làm động tác tự nhiên hơn, thêm con bò dưới đất.
3. **Đủ cơ chế:** thêm súng, zombie đặc biệt, ragdoll, phòng an toàn.
4. **Màn 2 đến 5**, làm xong màn nào chơi được màn đó.
5. **Tối ưu và phát hành** lên GitHub Pages như `online-quiz-game`.

## 6. Bản chơi thử đã kiểm tra gì

- Trình duyệt tự động chơi trọn màn 1, tới được xe khách.
- Chuột, bàn phím, chat, thua, chơi lại, về màn hình chính.
- Bố cục trên điện thoại dọc và ngang.

**Chưa kiểm tra:** tốc độ khung hình trên máy có card đồ hoạ thật, cảm giác bắn bằng tay người, âm thanh, thao tác cảm ứng trên điện thoại thật.

## Nguồn

- Valve, [The AI Systems of Left 4 Dead](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf) và [Replayable Cooperative Game Design](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf). Phần nhịp ba pha lấy qua kết quả tìm kiếm, chưa đọc hết hai tài liệu này.
- Cloudflare, [giá Realtime TURN](https://developers.cloudflare.com/realtime/pricing/) (qua kết quả tìm kiếm, 25/12/2026).
- [Poly Haven](https://polyhaven.com/license), CC0: ảnh vật liệu và đồ vật trong `prototype/assets/`.
- [MakeHuman](https://github.com/makehumancommunity/makehuman), dữ liệu cơ thể CC0: nền của các nhân vật trong `prototype/assets/nv/`.
- [Three.js](https://threejs.org), giấy phép MIT, bản sao ở `prototype/vendor/LICENSE`.
