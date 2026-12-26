// Bầy zombie: mỗi loài có máu, sức đánh, tốc độ, giác quan và tính cách riêng.
// hp, dmg là hệ số nhân theo độ khó. spd: khoảng tốc độ m/s. mat, tai: tầm nhìn (m) và hệ số tai. tao: tần suất xuất hiện, tu: từ quãng nào của phố (0 đầu phố, 1 bến xe).
export const LOAI = {
  vp: { ten: 'Nhân viên tăng ca', tinh: 'Đi theo đám đông, thấy ai gần là lao tới.', hp: 1, dmg: 1, spd: [3.8, 4.8], mat: 17, tai: 1, tao: 10, tu: 0 },
  'vp:b': { ten: 'Kẻ mất ngủ', tinh: 'Ngủ gật lúc đứng, nhưng tai cực thính. Một tiếng súng là tỉnh.', hp: .9, dmg: 1, spd: [4.4, 5.2], mat: 9, tai: 1.7, tao: 8, tu: 0 },
  nu: { ten: 'Cô gái đi đêm', tinh: 'Rón rén vòng ra sau lưng. Bạn càng không nhìn, nó càng nhanh.', nl: 'len', hp: .85, dmg: 1.1, spd: [4.4, 5.2], mat: 20, tai: 1, tao: 8, tu: 0 },
  ong: { ten: 'Ông cụ nóng tính', tinh: 'Chậm chạp cho tới khi bị thương, rồi nổi điên.', nl: 'dien', hp: 1.3, dmg: 1.2, spd: [2.5, 3.1], mat: 12, tai: .7, tao: 8, tu: 0 },
  yta: { ten: 'Y tá ca đêm', tinh: 'Đánh hơi thấy máu, luôn nhắm người yếu nhất đội.', nl: 'yeu', hp: 1, dmg: 1.1, spd: [4.2, 5], mat: 18, tai: 1.1, tao: 7, tu: .08 },
  cn: { ten: 'Công nhân đội mũ', tinh: 'Mũ bảo hiểm đỡ được 3 phát vào đầu. Bắn thân trước.', nl: 'mu', mu: 3, hp: 1.35, dmg: 1.2, spd: [3.6, 4.4], mat: 16, tai: .8, tao: 7, tu: .1 },
  chay: { ten: 'Vận động viên', tinh: 'Nhanh nhất bầy, chạy zíc zắc để né đạn.', nl: 'ne', hp: .7, dmg: .9, spd: [6.1, 6.9], mat: 24, tai: 1.2, tao: 6, tu: .14 },
  bo: { ten: 'Kẻ vồ mồi', tinh: 'Chạy bằng bốn chi, nhảy vồ từ xa 7 m.', nl: 'vo', dang: 1, hp: .75, dmg: 1.6, spd: [4.8, 5.4], mat: 20, tai: 1.1, tao: 4, tu: .18, toi: 2 },
  bv: { ten: 'Bảo vệ to xác', tinh: 'Trâu bò, đẩy không lùi, đòn rất nặng.', nl: 'tru', hp: 3.4, dmg: 2.1, spd: [2.9, 3.4], mat: 14, tai: .8, tao: 4, tu: .2, toi: 3, to: 1.05 },
  'ong:la': { ten: 'Ông nón lá', tinh: 'Đứng im trong góc tối. Đòn đầu tiên đau gấp ba.', nl: 'rinh', hp: 1, dmg: 1.1, spd: [5, 5.6], mat: 7, tai: .25, tao: 4, tu: .12, toi: 3 },
  'cn:cam': { ten: 'Tổ trưởng áo cam', tinh: 'Dắt cả nhóm toả ra hai bên để bao vây bạn.', nl: 'bay', mu: 3, hp: 1.6, dmg: 1.2, spd: [4, 4.6], mat: 20, tai: 1.2, tao: 4, tu: .25, toi: 2 },
  'yta:trang': { ten: 'Y tá áo trắng', tinh: 'Con nào đứng gần nó đều nhanh hơn và tự lành vết thương.', nl: 'kich', hp: 1.4, dmg: .8, spd: [3.6, 4.2], mat: 16, tai: 1, tao: 3, tu: .3, toi: 1 },
  'nu:bac': { ten: 'Người hú tóc bạc', tinh: 'Nhát đòn, đứng xa và hú gọi cả bầy. Bắn trúng là câm.', nl: 'hu', hp: 1, dmg: .7, spd: [4.6, 5.2], mat: 24, tai: 1.3, tao: 3, tu: .24, toi: 1 },
  'bv:den': { ten: 'Vệ sĩ áo đen', tinh: 'Gầm lên rồi húc thẳng. Né sang bên, nó đâm vào tường là choáng.', nl: 'huc', hp: 3, dmg: 1.8, spd: [3.2, 3.7], mat: 20, tai: 1, tao: 3, tu: .35, toi: 1, to: 1.06 },
  'bo:bun': { ten: 'Người dưới cống', tinh: 'Bò sát đất, khó thấy. Bị nó chộp chân là chậm lại.', nl: 'chop', dang: 2, hp: 1.1, dmg: .9, spd: [3.2, 3.9], mat: 12, tai: 1.2, tao: 4, tu: .2, toi: 3 },
  kl: { ten: 'Gã khổng lồ', tinh: 'Một cú vung hất văng cả người. Dưới nửa máu thì phát cuồng.', nl: 'huc', dang: 0, dmg: 1, spd: [3.3, 3.3], mat: 60, tai: 2, tao: 0, tu: 9 },
};
export const BAY = Object.keys(LOAI).filter(k => k !== 'kl');
// Vùng trúng đạn theo dáng: 0 đứng, 1 chạy bốn chi, 2 bò sát đất. đầu cao, đầu lùi trước, thân cao, bán kính thân
export const DANG = [{ h: 1.5, f: .26, b: 1.5, r: .31 }, { h: .92, f: .62, b: .95, r: .42 }, { h: .36, f: .82, b: .5, r: .5 }];
// Chọn loài theo quãng đường đã đi, số con đặc biệt đang sống và độ khó
export function chonLoai(quang, song, kho) {
  const dem = {}; for (const z of song) if (!z.dead) dem[z.kind] = (dem[z.kind] || 0) + 1;
  let tong = 0; const ds = BAY.filter(k => LOAI[k].tu <= quang + .02 && (dem[k] || 0) < (LOAI[k].toi || 5) + (LOAI[k].toi ? 0 : kho)).map(k => { const w = LOAI[k].tao * (LOAI[k].toi ? .7 + kho * .3 : 1); tong += w; return [k, w]; });
  let r = Math.random() * tong; for (const [k, w] of ds) if ((r -= w) <= 0) return k; return 'vp';
}
// Câu nhắc của đồng đội khi gặp loài đặc biệt lần đầu
export const NHAC = {
  cn: ['khoa', 'Con đội mũ kia đỡ đạn đấy, bắn vào thân!'], chay: ['han', 'Con áo thể thao chạy nhanh lắm, coi chừng!'], bo: ['han', 'Nó bò bốn chân! Sắp nhảy đó, bắn đi!'], bv: ['nam', 'Con bảo vệ này lì đòn, dồn lửa vào nó!'],
  'ong:la': ['minh', 'Cái nón lá trong góc kia… nó đang đứng rình mình.'], 'cn:cam': ['han', 'Con áo cam đang dắt cả đám đi vòng hai bên!'], 'yta:trang': ['minh', 'Hạ cô y tá áo trắng trước, mấy con gần đó đang lành lại!'], 'nu:bac': ['khoa', 'Con tóc bạc sắp hú! Bắn nó, nhanh!'], 'bv:den': ['nam', 'Nó sắp húc! Né sang bên!'], 'bo:bun': ['minh', 'Dưới chân! Có con bò sát đất!'], ong: ['minh', 'Đừng bắn nửa vời, ông cụ này bị thương là hoá điên.'], yta: ['minh', 'Cô y tá nhắm người bị thương đấy, che cho nhau.'],
};
