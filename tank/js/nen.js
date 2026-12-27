// Nền chung: thông số xe, cài đặt, lưu trữ, hàm toán nhỏ.
export const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1 && innerWidth < 1100;
const tam = {}; // trình duyệt chặn lưu trữ thì giữ tạm trong phiên
export const doc = k => { try { const v = localStorage.getItem('tank.' + k); return v ? JSON.parse(v) : tam[k]; } catch { return tam[k]; } };
export const ghi = (k, v) => { tam[k] = v; try { localStorage.setItem('tank.' + k, JSON.stringify(v)); } catch { /* bị chặn */ } };
export const cd = { ten: '', nhay: 1, tro: 1, am: .6, loi: 1, hinh: touch ? 'vua' : 'dep', trai: false, daoY: false, lai: 'than', theoXe: 1, giuNoi: 0, ...doc('caidat') }; if (!cd.b2) { /* bản mới đổi kiểu lái mặc định cho dễ */ cd.b2 = 1; cd.lai = 'than'; cd.theoXe = 1; }
export const luuCd = () => ghi('caidat', cd);
export const kep = (v, a, b) => v < a ? a : v > b ? b : v, tron = (a, b, t) => a + (b - a) * t, PI = Math.PI;
export const goc = a => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
export const toi = (v, d, m) => v < d ? Math.min(d, v + m) : Math.max(d, v - m); // tiến dần tới đích
export const toiGoc = (v, d, m) => { const e = goc(d - v); return Math.abs(e) <= m ? d : goc(v + Math.sign(e) * m); };
export const muot = (a, b, x) => { x = kep((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const ngau = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const bam = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const nhieu = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return tron(tron(bam(a, b), bam(a + 1, b), p), tron(bam(a, b + 1), bam(a + 1, b + 1), p), q); };
export const fbm = (x, y, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * nhieu(x, y); x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= .5; } return s; };

/* Xe hiện đại. that: số liệu công bố (tấn, km/h, cỡ pháo, nước, tổ lái). Máu, giáp, xuyên, nạp là chỉ số cân bằng cho game, không phải số liệu quân sự.
   giap: [trước, hông, sau]; aps: hệ phòng vệ chủ động bắn chặn được đạn nổ lõm; loi: lội nước tốt; lui: chạy lùi nhanh */
const KMH = .78 / 3.6; // bản đồ nhỏ nên tốc độ thu lại 0,78 lần
export const XE = {
  t90m: { ten: 'T-90M Proryv', loai: 'Tăng chủ lực', ta: 'Thấp, giáp phản ứng nổ dày phía trước, pháo 125 mm nạp tự động. Lùi rất chậm.', that: [46.5, 60, '125 mm', 'Nga', 3], hp: 1500, ga: 4.6, xoay: .72, thap: .72, than: [620, 105, 50], thapG: [680, 135, 55], xuyen: 635, st: 330, nap: 6.8, tan: .0036, chum: 1.9, nhin: 180, ha: -.09, ngua: .24, L: 6.86, W: 3.7, lui: .28 },
  leo2: { ten: 'Leopard 2A7V', loai: 'Tăng chủ lực', ta: 'Pháo L55A1 bắn chụm và xuyên khỏe nhất nhóm. Đấu tầm xa rất tốt.', that: [66.5, 63, '120 mm L55A1', 'Đức', 4], hp: 1600, ga: 4.4, xoay: .7, thap: .8, than: [630, 95, 50], thapG: [715, 125, 58], xuyen: 700, st: 320, nap: 6.3, tan: .0029, chum: 1.7, nhin: 190, ha: -.15, ngua: .33, L: 7.7, W: 3.77 },
  abrams: { ten: 'M1A2 SEPv3 Abrams', loai: 'Tăng chủ lực', ta: 'Giáp tháp rất dày, động cơ tua-bin bốc nhanh. Lì đòn ở tuyến đầu.', that: [66.8, 67, '120 mm M256', 'Mỹ', 4], hp: 1680, ga: 5, xoay: .7, thap: .82, than: [620, 95, 48], thapG: [740, 125, 52], xuyen: 665, st: 325, nap: 6.4, tan: .0033, chum: 1.8, nhin: 185, ha: -.17, ngua: .33, L: 7.93, W: 3.66 },
  k2: { ten: 'K2 Black Panther', loai: 'Tăng chủ lực', ta: 'Nạp đạn tự động, nhanh nhẹn, cân bằng. Hợp cho trận đầu tiên.', that: [55, 70, '120 mm L55', 'Hàn Quốc', 3], hp: 1450, ga: 5.6, xoay: .8, thap: .85, than: [585, 92, 50], thapG: [655, 125, 55], xuyen: 665, st: 305, nap: 5.4, tan: .0031, chum: 1.6, nhin: 190, ha: -.17, ngua: .4, L: 7.5, W: 3.6, aps: 1 },
  type10: { ten: 'Type 10', loai: 'Tăng chủ lực', ta: 'Nhẹ nhất nhóm chủ lực, chạy lùi nhanh như chạy tới. Bắn rồi rút rất hay.', that: [44, 70, '120 mm', 'Nhật Bản', 3], hp: 1350, ga: 6.2, xoay: .86, thap: .86, than: [550, 85, 45], thapG: [615, 115, 50], xuyen: 650, st: 300, nap: 5, tan: .0031, chum: 1.6, nhin: 190, ha: -.15, ngua: .3, L: 7.2, W: 3.24, lui: .95 },
  merkava: { ten: 'Merkava Mk 4M', loai: 'Tăng chủ lực', ta: 'Động cơ đặt trước che cho tổ lái, có Trophy bắn chặn đạn nổ lõm. Máu dày nhất.', that: [65, 64, '120 mm MG253', 'Israel', 4], hp: 1780, ga: 4.3, xoay: .66, thap: .74, than: [590, 120, 75], thapG: [700, 160, 72], xuyen: 645, st: 320, nap: 6.7, tan: .0034, chum: 1.9, nhin: 185, ha: -.12, ngua: .33, L: 7.6, W: 3.72, aps: 1 },
  t14: { ten: 'T-14 Armata', loai: 'Tăng chủ lực', ta: 'Tháp pháo không người, thân trước rất dày. Giấu thân thì tháp lại là chỗ yếu.', that: [55, 80, '125 mm 2A82', 'Nga', 3], hp: 1580, ga: 5.2, xoay: .74, thap: .74, than: [720, 115, 55], thapG: [540, 100, 48], xuyen: 695, st: 345, nap: 6.5, tan: .0033, chum: 1.8, nhin: 190, ha: -.12, ngua: .28, L: 8.2, W: 3.6, aps: 1 },
  type15: { ten: 'Type 15', loai: 'Tăng hạng nhẹ', ta: 'Pháo 105 mm bắn nhanh, leo dốc khỏe, nhìn xa. Vòng sườn và chỉ điểm cho đội.', that: [36, 70, '105 mm', 'Trung Quốc', 3], hp: 1150, ga: 7.2, xoay: .98, thap: .95, than: [320, 60, 40], thapG: [370, 85, 42], xuyen: 560, st: 230, nap: 4.4, tan: .0034, chum: 1.4, nhin: 215, ha: -.12, ngua: .32, L: 7, W: 3.3 },
  sprut: { ten: 'Sprut-SDM1', loai: 'Pháo diệt tăng', ta: 'Pháo của xe 46 tấn trên thân 18 tấn, lội sông không chậm lại. Giáp như giấy, đừng để ai thấy.', that: [18, 70, '125 mm', 'Nga', 3], hp: 880, ga: 7.8, xoay: 1, thap: .8, than: [85, 32, 22], thapG: [105, 40, 25], xuyen: 655, st: 345, nap: 6.6, tan: .0035, chum: 1.7, nhin: 205, ha: -.09, ngua: .26, L: 7.07, W: 3.15, loi: 1 },
  xetai: { ten: 'Xe tải', loai: 'Xe tiếp vận', ta: '', that: [16, 30, '', '', 2], hp: 3200, ga: 3, xoay: .9, thap: 0, than: [60, 40, 40], thapG: [40, 40, 40], xuyen: 0, st: 0, nap: 9, tan: 1, chum: 1, nhin: 60, ha: 0, ngua: 0, L: 7.4, W: 2.7, loi: 1, trum: 1, tai: 1 },
  cauphao: { ten: 'Cầu phao', loai: 'Mục tiêu', ta: '', that: [400, 0, '', '', 0], hp: 3000, ga: 0, xoay: 0, thap: 0, than: [90, 90, 90], thapG: [60, 60, 60], xuyen: 0, st: 0, nap: 9, tan: 1, chum: 1, nhin: 0, ha: 0, ngua: 0, L: 26, W: 7, trum: 1, tinh: 1 },
  khodan: { ten: 'Kho đạn', loai: 'Mục tiêu', ta: '', that: [400, 0, '', '', 0], hp: 3000, ga: 0, xoay: 0, thap: 0, than: [90, 90, 90], thapG: [60, 60, 60], xuyen: 0, st: 0, nap: 9, tan: 1, chum: 1, nhin: 0, ha: 0, ngua: 0, L: 11, W: 8, trum: 1, tinh: 1 },
  thietlong: { ten: 'Thiết Long', loai: 'Trùm', ta: 'Pháo đài hai nòng, hư cấu.', that: [140, 40, '2 × 140 mm', '', 6], hp: 6200, ga: 2, xoay: .36, thap: .4, than: [760, 190, 85], thapG: [800, 200, 90], xuyen: 720, st: 400, nap: 8, bang: [2, .9], tan: .0045, chum: 2.2, nhin: 230, ha: -.1, ngua: .28, L: 9.6, W: 4.9, trum: 1, aps: 1 },
};
for (const x of Object.values(XE)) { x.v = x.that[1] * KMH; x.nang = x.that[0]; x.dan = 560; x.lui ??= .45; }
export const kmh = v => Math.abs(v) / KMH;
export const LOAI = Object.keys(XE).filter(k => !XE[k].trum);
export const NANG = { sung: ['Súng', 'Sức xuyên và sát thương +5%'], giap: ['Giáp', 'Máu +6%, giáp dày +3%'], may: ['Máy', 'Tốc độ và lực kéo +6%'], nap: ['Nạp đạn', 'Nạp nhanh hơn 5%'] };
export const NANGL = { sung: ['Súng', 'Sát thương +6%'], tay: ['Tay súng', 'Bắn chụm hơn 9%, thay đạn nhanh hơn 8%'], giap: ['Áo giáp', 'Máu +8, giáp lúc ra trận dày thêm 15'], suc: ['Thể lực', 'Chạy nhanh hơn 4%, băng bó nhanh hơn 12%'], tui: ['Ba lô', 'Thêm băng gạc, lựu đạn, đạn. Bậc 3 có sẵn mũ và kính 4x'] };
export const giaNang = c => [400, 900, 1800][c];
export const thongSo = (loai, n = {}) => { const x = { ...XE[loai] }; if (!x.trum) x.hp = Math.round(x.hp * 1.2 / 10) * 10; const g = n.sung || 0, a = n.giap || 0, m = n.may || 0, p = n.nap || 0; x.xuyen *= 1 + .05 * g; x.st *= 1 + .05 * g; x.hp = Math.round(x.hp * (1 + .06 * a)); x.than = x.than.map(v => v * (1 + .03 * a)); x.thapG = x.thapG.map(v => v * (1 + .03 * a)); x.v *= 1 + .06 * m; x.ga *= 1 + .08 * m; x.nap *= 1 - .05 * p; return x; };
export const SON = { nato: ['Rằn ri NATO', '#5c6b45', '#2f3329', '#6d5138'], cat: ['Vàng cát', '#a89268'], nga: ['Xanh rêu', '#56603f'], xam: ['Xám đô thị', '#747a7c', '#565c60', '#8b8f8e'], rung: ['Rằn ri nhiệt đới', '#66733f', '#3c4a2a', '#8d8354'], samac: ['Rằn ri sa mạc', '#ab9468', '#83694a', '#c0ae86'],
  /* mở theo cấp bậc: số cuối là cấp cần có */ bien: ['Xanh biển', '#4c6a7d', '#33485a', '#8296a1', 2], tuyet: ['Rằn ri tuyết', '#d5d8d6', '#a3aaac', '#80878a', 3], dat: ['Đất đỏ', '#8d5337', '#5b3a2a', '#a97c55', 5], den: ['Đen than', '#2d2f31', '#1c1d1f', '#45484a', 7], ho: ['Vằn hổ', '#b27a2c', '#2b2620', '#c79a4b', 9], vang: ['Vàng đồng', '#c69a3a', '#a37c28', '#e0bd62', 11] };

/* Các loại đạn. toc: hệ số tốc độ bay; xu: hệ số xuyên; st: sát thương khi xuyên; st0: khi không xuyên; nha: phá công trình; R, stR: nổ lan; so: số viên mỗi mạng (0 là không giới hạn).
   Đạn xung điện là hư cấu cho vui; các loại còn lại dựa trên loại đạn có thật nhưng chỉ số là cân bằng game. */
export const DAN = {
  ap: { ten: 'Xuyên giáp', ta: 'Khoan giáp dày, bay nhanh', toc: 1, xu: 1, st: 1, st0: 0, nha: .75, R: 0, stR: 0, so: 0, mau: '#ffd9a0' },
  he: { ten: 'Nổ lõm', ta: 'Đau hơn, hợp bắn hông và giáp mỏng', toc: .7, xu: .85, st: 1.22, st0: .4, nha: 1.5, R: 5.5, stR: .3, so: 0, mau: '#ffb060' },
  no: { ten: 'Nổ mạnh', ta: 'Nổ lan rộng, đứt xích, sập nhà', toc: .62, xu: .3, st: 1.2, st0: .5, nha: 3.2, R: 9, stR: .45, so: 6, mau: '#ff8a4a' },
  chay: { ten: 'Đạn cháy', ta: 'Trúng là bốc cháy, mất máu dần', toc: .65, xu: .55, st: .7, st0: .22, nha: 1.2, R: 6, stR: .12, so: 4, mau: '#ff6a30' },
  ten: { ten: 'Tên lửa', ta: 'Khóa địch rồi bắn, tự đuổi, đánh nóc', toc: .24, xu: 1, st: 1.45, st0: .5, nha: 2, R: 5, stR: .25, so: 2, mau: '#ffe9b0' },
  xung: { ten: 'Xung điện', ta: 'Làm tê liệt 4 giây, ít sát thương', toc: .75, xu: 0, st: .2, st0: .2, nha: .4, R: 5, stR: .08, so: 2, mau: '#7fd0ff' },
};
export const LOAI_DAN = Object.keys(DAN), khoDan = () => Object.fromEntries(LOAI_DAN.map(k => [k, DAN[k].so || Infinity])), tocDan = l => l === 'ten' ? 1 : DAN[l].toc;
