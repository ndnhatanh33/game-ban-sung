# Đại chiến Tank

Game bắn tank 3D chạy trên trình duyệt (điện thoại ngang màn hình và máy tính), chơi một mình với bot hoặc cùng bạn bè.

- 18 xe tăng (4 xe của Việt Nam), 11 bản đồ (có Rừng Trường Sơn, Cao Su Tây Nguyên, Rừng Tràm U Minh, Thành Cổ), 4 kiểu chơi (Trận đội, Hỗn chiến, Thủ căn cứ, Nhiệm vụ), mỗi phe 1 đến 10 xe, cùng phe hoặc khác phe.
- Xe cán lính: nằm gọn dưới xe đang chạy thì chết, quẹt mép thì bị thương và văng ra. Bot lính biết né xe, quân nhà dạt ra nhường đường rồi nấp sau xe tăng mà bắn. Người chơi cán quân mình bị tính lỗi như bắn nhầm (`js/ne.js`).
- Sáu loại đạn: xuyên giáp, nổ lõm, nổ mạnh, đạn cháy, tên lửa tự dẫn, xung điện (loại cuối là hư cấu). Bấm nút Đạn hoặc phím 1 đến 6; bốn loại sau có số viên, nhặt thùng tiếp tế để đầy lại.
- Tháp pháo xoay theo tay, tới đúng chỗ ngắm rồi mới bắn. Đạn nổ ngay khi chạm nhà, xe, cây, cột, tường chứ không xuyên qua; nhà thủng rồi sập, xe hơi và phuy xăng nổ dây chuyền.
- Khóa mục tiêu, gọi pháo kích (nạp dần khi gây sát thương), thùng tiếp tế thả dù, bắn vào hông và đuôi xe đau hơn.
- Lính bộ binh (`js/linh.js`, bot ở `js/linhbot.js`, người chơi điều khiển ở `js/choilinh.js`): mỗi phe 0, 5, 10, 15 hoặc 20 lính bot đi theo xe, chọn ra trận bằng Lính hoặc Tank trong gara. Súng ngắn, tiểu liên, trung liên, đại liên (ngồi hoặc nằm mới bắn được), bazooka chống tăng. Đứng, ngồi, nằm; lại sát xe đội mình thì lên lái, bấm Xuống để ra khỏi xe.
- Quân nhu (`js/quan.js`): đồ nằm trong nhà và ngoài đường, đổi súng dưới đất, áo giáp, mũ, kính 4x, băng gạc, túi cứu thương, lựu đạn nổ và khói, thùng tiếp tế, nhảy và leo. Máy giữ trận quyết ai nhặt được món nào.
- Nhà vào được: nhà ngói và khoảng nửa số nhà phố có `phong` (từng mảng tường, cửa, chỗ nấp, chỗ để đồ). Đạn, người đi bộ, máy quay và bot đều dùng chung các mảng này.
- Xe của lính (`js/cogioi.js`, hình ở `js/cogioihinh.js`, bot lái ở `js/linhbot.js`): mỗi phe có xe máy, jeep gắn đại liên 12,7 mm, xe tải chở lính, xe thiết giáp 8 bánh có pháo 30 mm; xe máy, ô tô đậu ngoài phố Ninh Kiều cũng lấy chạy được. Một người lái, người ngồi sau bắn súng của mình hoặc súng trên xe. Lên xe chưa có người lái thì bot sang lái và tự ra trận. Phím: F lên, xuống; E đổi ghế.
- Nâng cấp lính bằng bạc: súng, tay súng, áo giáp, thể lực, ba lô (`NANGL` trong `js/nen.js`).
- Phím khi làm lính: WASD chạy, Space nhảy hoặc leo, chuột phải ngắm, lăn chuột đổi mức kính, E nhặt súng, 4 băng bó, giữ 5 hoặc 6 để ngắm rồi thả để ném, F lên xe.
- Hình lính (`js/linhhinh.js`): dáng đi chạy lấy từ người thật rồi trộn theo tốc độ và hướng, chân bám đất, tay bám súng, ngã theo vật lý. Ba bộ đồ Việt Nam (bộ đội, bà ba, đặc công) dựng lúc chạy từ bộ tác chiến. Súng không cầm trên tay đeo sau lưng (`deoLung`).
- Phím trên máy tính: WASD lái, chuột ngắm và bắn, E khóa mục tiêu, X mở bảng yểm trợ rồi bấm 1 đến 4, L đổi Tự lái hoặc Bot lái, B kỹ năng xe, N gọi hỗ trợ, C tự chạy thẳng, giữ Tab hoặc nút giữa chuột là súng máy.
- Luật xuyên (`phaGiap` trong `js/danh.js`): đã xuyên giáp xe tăng thì lệch dưới 35 độ, trúng đuôi, trúng nóc hay trúng tên lửa là nổ ngay; lệch hơn thì mất hơn nửa máu, hỏng một bộ phận trong 30 giây (động cơ, bộ xoay tháp, kíp nạp; bấm Sửa để chữa), phát xuyên thứ hai chắc chắn nổ. Đạn xuyên giáp không khoan qua được thì mảng giáp đó nứt, còn 75% độ dày (`NUT`), nên thẻ báo "Nứt giáp, phát 2 nổ"; trúng quá xiên thì nảy và không nứt. Khiên của T-90M và Merkava vẫn giảm hoặc chặn được. Mục Sát thương lúc chọn trận: Mô phỏng áp dụng cho mọi xe, Dễ thở thì đạn của bot tính máu thường. Trùm, xe tải, cầu, kho đạn tính máu thường.
- Khóa mục tiêu thì pháo thủ tự ngắm chỗ giáp yếu nhất đang lộ (bụng xe, thân, giữa tháp), hàm `choNgam`.
- Súng máy trên nóc (`js/sungmay.js`): bắn liền khoảng 5,5 giây thì quá nhiệt, không khoan được giáp xe tăng nhưng khoảng 14 viên trúng tháp thì vỡ kính ngắm địch 20 giây (bắn thưa và lệch) và lộ vị trí địch, kích nổ phuy xăng và mìn, bắn rơi trực thăng.
- Báo trước khi bắn (`js/danh.js`): thẻ trên xe địch cho biết có xuyên không và mất bao nhiêu máu, chữ dưới tâm ngắm và màu nút bắn cho biết bắn được chưa. Xanh là ăn chắc, vàng là hên xui, đỏ là phí đạn, xám là đang nạp hoặc nòng chưa tới. Tính theo cùng công thức với luật sát thương trong `tran.js`, sửa một bên thì sửa cả bên kia.
- Mỗi xe một kỹ năng riêng (bảng `KY` trong `js/them.js`). Hạ liền 2, 4, 6 xe trong một mạng thì được mìn, trực thăng, ném bom.
- Yểm trợ trên không (`js/khongquan.js`): pháo kích, trực thăng chở lính thả 8 người bằng dây, trực thăng tấn công, hai máy bay ném bom. Người chơi trả bằng điểm yểm trợ (`YEM`), chỉ huy bot của cả hai phe cũng gọi. Trực thăng bị bắn rơi được.
- Trực thăng chiến đấu lái được (`js/trucbay.js`, là xe `truc` trong `js/cogioi.js`): chọn Trực thăng trong gara hoặc leo lên chiếc đậu ở căn cứ, lên là tự cất cánh. Kiểu lái Dễ (mặc định, `cd.bayDe`): cần đẩy đâu bay đó, mũi quay theo chỗ ngắm, buông cần thì đứng yên; đổi sang Tự quay mũi trong Cài đặt. Nút Lên, Hạ, Khóa, Tên lửa, và đổi pháo mũi với rốc két. Phím: W S A D, Space lên, C hạ, R khóa, T tên lửa, Q đổi vũ khí. Xuống giữa trời thì tuột dây.
- Khóa mục tiêu và trợ ngắm cho mọi súng gắn trên xe của lính: `js/khoamt.js`. Hình trực thăng: `js/bayhinh.js`, mô hình dựng bằng `tools/tank/bay.py` ra `assets/bay.json`.
- Tự lái hoặc Bot lái: nút vô lăng bên trái (phím L). Xe tăng bật Bot lái thì máy lo đường, đụng vào cần lái là giành lại. Xe của lính bật Bot lái thì người chơi sang ghế súng, một bot lên cầm lái.
- Người chơi bị hạ nằm chờ 30 giây (Hỗn chiến 9 giây), đồng đội đứng trong vòng 9 m khoảng 3,5 giây là sửa xong tại chỗ.
- Nhiệm vụ: bốn chặng nối nhau, hộ tống đoàn xe, phá cầu phao (bản đồ có sông) hoặc kho đạn, giữ cứ điểm, hạ trùm. Cả đội có 4 xe dự phòng.
- Thời tiết: trời đẹp, mưa (đường trơn), sương mù, ban đêm có pháo sáng; đổi tầm nhìn của cả hai phe.
- Cấp bậc, nhiệm vụ ngày, huy hiệu và sơn mở theo cấp: `js/hoso.js`, lưu trong trình duyệt của từng máy.
- Voice (`js/tieng.js`): ưu tiên WebRTC nối thẳng, rồi qua TURN nếu có khai báo, cuối cùng là ADPCM 12 kHz mã hóa đi qua hai máy trung chuyển MQTT nhanh nhất mà cả hai máy cùng nối được. Máy nghe báo lại `nghe` khi thật sự nghe được đường nối thẳng, chưa báo thì máy nói vẫn gửi đường dự phòng.
- Chống vọng: tiếng dự phòng phát qua một cặp WebRTC nội bộ để Chrome khử vọng được; đang nghe bạn nói thì mic chỉ mở khi mình nói to; tiếng tới trùng với tiếng mình vừa nói (`giongVong`) thì tắt. Trong Cài đặt có chế độ Giữ để nói (máy tính giữ phím V).
- TURN: tạo secret `TURN` trong Settings > Secrets and variables > Actions, dán nguyên mảng `iceServers` của nhà cung cấp. Thử riêng đường này bằng cách thêm `?turn=chi` vào địa chỉ.
- Chạy thử: `python3 -m http.server` trong thư mục này rồi mở `http://localhost:8000`.
- Chơi chung: trên trang GitHub Pages, ai mở game cũng hiện trong mục Chơi cùng bạn, một người mở phòng, người kia bấm Vào. Vẫn vào được bằng mã 6 ký tự hoặc link. Nối thẳng bằng WebRTC, tìm nhau qua MQTT công cộng (gói tin mã hoá bằng mã phòng, trên trang GitHub Pages trộn thêm khóa từ mật khẩu). Cần mở từ một trang web thật (https), khung xem thử có thể chặn.
- Điều khiển trên điện thoại: chạm rồi nhả tại chỗ mới là bấm nút, kéo từ nút là ngắm. Đẩy cần lên là chạy tới, kéo xuống là lùi, sang ngang là quay tại chỗ, lệch tay ít xe vẫn đi thẳng. Không có địch trong tầm thì máy quay nhìn theo đầu xe, có địch thì nòng giữ nguyên hướng. Muốn lái theo hướng nhìn thì đổi trong Cài đặt.
- Bắn trúng đồng đội vẫn mất máu, người bắn bị trừ điểm sát thương, hạ nhầm thì phe địch được điểm.
- Mất mạng giữa trận: quá 4 giây thì bot lái tạm, có mạng lại thì trả xe. Chủ phòng rớt, tắt màn hình hoặc sang app khác thì máy còn lại giữ trận. Hai máy cùng thành chủ phòng khi đứt mạng thì gặp lại chọn một, ưu tiên trận chạy lâu hơn (`soatMang`, `phanXu` trong `main.js`).

Tấn, tốc độ, cỡ pháo lấy từ số công bố. Máu, giáp, sức xuyên và nạp đạn là chỉ số cân bằng của game.

## Bản GitHub Pages (có mật khẩu)
- `.github/workflows/pages.yml` chạy khi nhánh `main` thay đổi, dựng trang bằng `tools/tank/trang.mjs` (màn nhập mật khẩu: `tools/tank/cong.html`).
- Mật khẩu lấy từ Actions secret `GAME_PASSWORD` (ít nhất 10 ký tự), không ghi trong repo. Đổi mật khẩu: sửa secret rồi chạy lại workflow.
- Cài được về màn hình chính (biểu tượng và file khai báo ở `tools/tank/site/`), vẫn cần mạng để tải.
- Mã game trên trang được mã hóa; hình và âm thanh thì không. Repo công khai nên ai cũng đọc được mã nguồn trong repo.

## Dựng lại tài nguyên
Mặt tiền nhà, lá cây và đồ vật trên phố dựng bằng Blender (module `bpy`): `tools/tank/mat_tien.py`, `la.py`, `vat.py`. Lửa khói: `chay_no.py`. Giọng hô: `thu_giong.py`. Lính: `linh.py` (mặc quần áo bằng mô phỏng vải rồi in ra ảnh), `sung.py` (súng), `dang.py` (dáng đi chạy).

## Nguồn
- Three.js r180 (MIT). Vật liệu và bầu trời: Poly Haven (CC0). Giọng nói: Supertonic 3 (MIT). Thân người gốc: MakeHuman (CC0).
- Dáng đi chạy: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."
- Bản đồ Bến Ninh Kiều: © OpenStreetMap contributors, giấy phép ODbL 1.0 (https://www.openstreetmap.org/copyright). Dữ liệu đã chuyển đổi nằm ở `assets/ban/ninhkieu.json`, tạo bằng `tools/tank/ninhkieu.py`. Mặt tiền và nhiều dãy nhà phố là phần game tự dựng thêm.
- Ánh sáng (`js/anhsang.js`): bóng nắng hai tầng (gần vẽ liên tục, xa vẽ sẵn cả bản đồ một lần, nhà sập thì vẽ lại), viền bóng mềm dần theo độ cao vật chắn, bóng mây trôi, sương bắt nắng, nắng xuyên lá, tia nắng ở mức Rất đẹp. Shader sửa trên three r180, nâng bản three thì phải kiểm lại.
- Âm thanh thật hơn (`js/am.js`, `am.chan` trong main.js): tiếng bị nhà, đồi che thì đục và nhỏ; bước chân khác nhau theo mặt đất; đạn pháo, đạn súng xẹt qua tai; máy nổ xe khác đổi tông khi tới gần và chạy xa (Doppler).
- Mặt đất phản ứng (`js/mat.js`): cỏ, lúa rạp theo vệt xích và dấu chân rồi đứng dậy dần; trời mưa đất sẫm, đọng vũng, giọt bắn tung, đứng trong nhà không bị mưa.
- Trí nhớ của bot (`js/nho.js`): mất dấu địch thì tới chỗ thấy lần cuối lục soát, nghe súng đoán áng chừng; không còn tự biết chỗ địch.
- Màn hình bìa (`js/bia.js`): ảnh bìa, ảnh bản đồ cỡ lớn (`assets/bia.webp`, `assets/ban/to/`) và logo app đều chụp từ engine của game rồi chỉnh màu. Chữ Saira Stencil One, giấy phép OFL (`assets/chu/OFL.txt`).
