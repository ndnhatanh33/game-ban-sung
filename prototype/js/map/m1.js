// Màn 1: Phố đêm. Cảnh phố dựng trong world.js, ở đây là nhiệm vụ và thoại.
import { MO_DAU, DOC_DUONG, MAY_PHAT, CAM_CU, KET, VE } from '../truyen.js';
import { CHO_SUNG, CHO_DO } from '../sung.js';
export default {
  so: 1, CAN: {}, gio0: 133, tre: 180, dem: ['mua', 'giong', 'suong'], rong: 8, zmin: -158, zmax: 5, kho: q => q,
  suong: { mau: 0x18242a, nen: 0x141d20 }, trang: .75, menu: [0, 0],
  vao: [[0, 2.5], [-1.6, 3.6], [1.7, 4], [.6, 5.4]], rai: [...Array(13)].map((_, i) => [6, -14 - i * 5.5]), nup: true,
  CHO_SUNG, CHO_DO, VE, veTen: 'Vé xe 47', veDan: 'Sáu tấm vé rơi trên phố, của những người không kịp lên xe.', veNoi: ['nam', 'Vé xe của ba tôi. Họ định lên chuyến đó… Nhặt theo đi, ba sẽ muốn biết tên từng người.'],
  moDau: MO_DAU, doc: DOC_DUONG, ket: KET,
  buoc: [
    { id: 'street', kieu: 'den', im: 1, b: 'Đi dọc phố tới bến xe', z: -76, moc: [0, -98] },
    { id: 'gen', kieu: 'diem', tha: 1, b: 'Bật máy phát điện để mở cổng', noi: MAY_PHAT, diem: [{ x: 6.6, z: -88, viec: 'bật máy phát', giay: 2.2, may: 1, y: 2.2 }], no: 1 },
    { id: 'power', kieu: 'cu', giay: 50, b: 'Cầm cự tới khi cổng mở', noiMoc: CAM_CU, ram: 1, tru: { luc: .5, hem: 1, loi: [[.5, 'khoa', 'Trời đất… cái gì to vậy?'], [2.1, 'nam', 'Đứng xa ra! Nó sắp húc!']] }, mo: 'cong',
      phim: () => [{ d: 3.8, a: [2.2, 1.6, -86], b: [1.2, 1.5, -90], na: [0, 3.4, -98], nb: [-1.6, 1.8, -128], fov: 46, cong: 1, loi: [[.5, 'nam', 'Đèn xe còn sáng. Ba ơi, con tới rồi!']] }], bao: 'Cổng đã mở, chạy!' },
    { id: 'run', kieu: 'den', cuoi: 1, b: 'Chạy ra xe khách!', z: -147, moc: [-1, -149] },
  ],
  san: [0, -44], choSan: [[-6.3, .5], [7.9, -44], [3.4, -92.5]],
  thang: ['Xe 47 rời bến', 'Hết màn 1. Phía trước là đèo sương mù, và một ngọn hải đăng vẫn sáng.'], thua: '3 giờ sáng. Đèn xe ở bến vẫn chờ. Đi sát nhau, tắt đèn pin khi cần lẻn qua, và để dành bom dụ lúc bị vây.',
};
