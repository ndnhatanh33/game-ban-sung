// Kịch bản: mở đầu, thoại dọc đường, đoạn kết. who: nam, han, khoa, minh, ba (bộ đàm), null (lời dẫn). t(k) là tên người chơi đã đặt cho vai k.
export const TEN = { ba: 'Chú Tư, xe 47' };
export const MO_DAU = t => [
  { d: 8, a: [-2, 9.5, -4], b: [-1, 7, -24], na: [0, 2, -50], nb: [0, 2.5, -80], fov: 46, loi: [[.8, null, 'Sài Gòn, 2 giờ 13 phút sáng.'], [4.2, null, 'Đêm thứ ba kể từ khi thành phố ngừng trả lời.']] },
  { d: 9, a: [3.4, .55, -15], b: [1.8, .7, -19], na: [-1.5, 1.4, -34], nb: [-1.2, 1.5, -40], fov: 38, bay: 1, loi: [[.6, 'ba', 'Xe 47 gọi. Tôi còn ở bến liên tỉnh, máy vẫn nổ.'], [4.6, 'ba', 'Ai còn nghe được thì tới đây. Tôi đợi tới 3 giờ.']] },
  { d: 7.5, a: [-3.6, 1.7, -84], b: [-1.6, 2.1, -88], na: [.5, 4.6, -98], nb: [0, 5, -98], fov: 44, loi: [[.6, 'ba', `${t('nam')}, ba biết con đang nghe.`], [3.8, 'ba', 'Ba chạy tuyến này ba mươi năm, chưa bỏ lại khách nào. Càng không bỏ con.']] },
  { d: 9, a: [-1.7, 1.52, -.4], b: [1.5, 1.56, -.9], na: [.05, 1.42, 4], nb: [-.1, 1.44, 4], fov: 40, doi: 1, den: 13, loi: [[.5, 'nam', 'Ba tôi chưa bao giờ trễ chuyến.'], [3.2, 'han', 'Vậy tối nay mình cũng không được trễ.'], [6, 'khoa', 'Hết con phố này là tới. Đi sát nhau vào.']] },
];
// Thoại theo quãng đường: z nhỏ hơn mốc thì nói
export const DOC_DUONG = t => [
  [2, [['minh', 'Mưa lớn át tiếng chân. Đi nhẹ thôi, chúng nghe rõ lắm.'], ['khoa', 'Tắt đèn pin thì chúng khó thấy mình hơn. Mà mình cũng khó thấy chúng.']]],
  [-17, [['han', 'Quán phở này tối thứ sáu nào tôi cũng dẫn khách tới. Cô chủ hay cho thêm trứng.'], ['minh', 'Cô ấy thoát được không?'], ['han', 'Nồi nước lèo còn ấm. Tôi không dám nhìn vào trong.']]],
  [-34, [['ba', `${t('nam')} nè, hồi nhỏ con hay ngủ gục ở ghế đầu. Ba vẫn để cái gối ở đó.`], ['nam', 'Ba đừng nói nhiều, tốn pin.'], ['ba', 'Ừ. Ba chỉ muốn nghe con cằn nhằn thôi.']]],
  [-52, [['minh', 'Đêm đầu tiên tôi rời bệnh viện, trong phòng vẫn còn mười một người thở máy.'], ['khoa', 'Từ hôm đó anh kéo tụi tôi dậy bao nhiêu lần rồi? Đếm từ đó đi.']]],
  [-67, [['han', 'Đoàn khách cuối của tôi còn kẹt trên khách sạn ở đèo. Mười hai người. Tôi hứa sẽ quay lại.'], ['nam', 'Xe ba tôi bốn mươi lăm chỗ. Đủ hết.']]],
];
export const MAY_PHAT = t => [['khoa', 'Máy phát đây rồi. Nổ lên là cổng chạy, mà cả phố cũng nghe thấy.'], ['ba', 'Ba nghe tiếng tụi con rồi. Gần lắm rồi đó.']];
export const CAM_CU = t => [[1, [['khoa', 'Chạy rồi! Cổng lên từ từ thôi, giữ vững!']]], [.72, [['ba', 'Có mấy đứa bu ngoài đầu xe. Ba xuống dọn đường một chút.'], ['nam', 'Ba! Ở yên trong xe đi!']]], [.2, [['nam', 'Ba? Ba trả lời con đi.'], ['han', `Sắp mở rồi, ${t('nam')}. Mình tới liền mà.`]]]];
export const CONG_MO = t => [['nam', 'Đèn xe còn sáng. Ba ơi, con tới rồi!']];
export const KET = t => [
  { d: 7.5, a: [3.4, 1.7, -142.6], b: [2.5, 1.6, -144.4], na: [-1.6, 1.45, -149.6], nb: [-1.8, 1.5, -150], fov: 44, xe: 1, den: 16, loi: [[.6, 'khoa', 'Máy còn nổ, đèn còn sáng. Sao không có ai?'], [4, 'han', `${t('nam')}… trên vô lăng có tờ giấy.`]] },
  { d: 13, a: [-1.5, 1.42, -148.7], b: [-1.05, 1.46, -148.45], na: [.1, 1.5, -147.4], nb: [.1, 1.52, -147.4], fov: 30, xe: 1, den: 5, loi: [[.6, 'ba', 'Con trai. Lúc xuống dọn đường, ba bị cắn rồi.'], [4, 'ba', 'Ba không dám ngồi chung xe với tụi con.'], [7.4, 'ba', 'Dầu còn nửa bình. Số hai hơi cứng, nhớ đạp côn cho hết.'], [10.6, 'ba', 'Chở mọi người đi nghe con.']] },
  { d: 10.5, a: [.6, 1.75, -141], b: [.3, 2.1, -147.5], na: [0, 1.5, -124], nb: [0, 1.5, -124], fov: 25, bong: 1, den: 210, loi: [[1, 'nam', 'Ba…'], [3.6, 'ba', 'Đừng quay lại. Ba xuống trước một trạm thôi mà.'], [7.6, 'nam', 'Mọi người lên xe đi. Tôi lái.']] },
  { d: 9.5, a: [0, 5, -128], b: [0, 10, -114], na: [0, 2, -150], nb: [0, 9, -165], fov: 48, loi: [[.6, null, 'Xe 47 rời bến lúc 2 giờ 58 phút. Lần đầu tiên trong ba mươi năm, nó chạy không có chú Tư.'], [5.4, null, 'Đâu đó trên sóng, một giọng lạ lặp đi lặp lại: “Hải đăng vẫn sáng. Tàu đợi tới bình minh.”']] },
];
export const CHUONG = [
  ['Phố đêm', 'Tìm chú Tư và chuyến xe cuối (chơi được)'], ['Đèo sương mù', 'Xe hỏng giữa đèo, trong băng cassette còn giọng của ba'], ['Khách sạn trên đồi', 'Hân quay lại tìm mười hai người khách'], ['Chợ nổi', 'Đủ thuốc cho một ghe, mà có hai ghe đang chờ Minh'], ['Hải đăng', 'Thắp đèn gọi tàu, và ai sẽ ở lại giữ đèn'],
];
