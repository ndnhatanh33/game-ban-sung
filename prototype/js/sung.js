// Bảng thông số súng. dmg: sát thương mỗi viên, rate: giây giữa hai phát, rl: thời gian nạp, sp: độ toả, on: bán kính tiếng nổ mà zombie nghe thấy (m)
export const GUNS = {
  rifle: { ten: 'Súng trường', ta: 'Cân bằng, bắn xa tốt', mag: 40, res: 240, max: 360, dmg: 34, rate: .098, rl: 2, kick: .010, sp: .006, no: .13, vien: 1, xuyen: 2, on: 34, zoom: 26, ngam: .084, dau: 4, xa: 99 },
  smg: { ten: 'Tiểu liên', ta: 'Bắn rất nhanh, ít ồn', mag: 36, res: 324, max: 468, dmg: 22, rate: .066, rl: 1.55, kick: .006, sp: .011, no: .08, vien: 1, xuyen: 1, on: 20, zoom: 16, ngam: .092, dau: 3.4, xa: 24 },
  shotgun: { ten: 'Súng săn', ta: 'Dọn cả đám ở gần', mag: 8, res: 48, max: 72, dmg: 17, rate: .62, rl: 2.7, kick: .03, sp: .05, no: .35, vien: 9, xuyen: 2, on: 40, zoom: 12, ngam: .074, dau: 2, xa: 11 },
  dmr: { ten: 'Súng tỉa', ta: 'Xuyên hàng, trúng đầu là gục', mag: 12, res: 72, max: 108, dmg: 95, rate: .34, rl: 2.3, kick: .022, sp: .0015, no: .3, vien: 1, xuyen: 4, on: 42, zoom: 52, ngam: .086, kinh: 1, dau: 4, xa: 99 },
  lmg: { ten: 'Súng máy', ta: 'Băng 100 viên, nặng và ồn', mag: 100, res: 200, max: 300, dmg: 37, rate: .088, rl: 4, kick: .013, sp: .013, no: .07, vien: 1, xuyen: 2, on: 46, zoom: 16, ngam: .09, dau: 3.4, xa: 99, cham: .84 },
  pistol: { ten: 'Súng lục', ta: 'Đạn không giới hạn', mag: 15, res: 1, max: 1, dmg: 30, rate: .17, rl: 1.3, kick: .014, sp: .004, no: .16, vien: 1, xuyen: 1, on: 22, zoom: 24, ngam: .1, dau: 4, xa: 30 },
};
// Súng nằm sẵn dọc phố: [x, z]
export const CHO_SUNG = [[-7.9, -8.5], [7.9, -20.4], [-7.9, -33.5], [6.9, -45.6], [-7.8, -62.5], [7.9, -78], [-7.8, -93.2]];
export const CHO_DO = [['thuoc', 7.9, -12.5], ['tui', -7.9, -26], ['thuoc', -7.8, -44.5], ['bom', 7.9, -55], ['tui', 7.8, -73], ['thuoc', -7.9, -81.5], ['bom', -6.6, -94.6], ['thuoc', 7.6, -104], ['tui', -7.7, -119]];
