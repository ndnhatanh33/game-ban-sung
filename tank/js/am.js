// Âm thanh tổng hợp bằng WebAudio và giọng tổ lái (mp3 nhỏ trong assets/giong).
import { cd, kep } from './nen.js';
export const am = { c: null, x: 0, z: 0, ry: 0, goi: {}, da: {} };
let G, GF, GV, RV, nhieuB, may, gio, nhacT = 0;
export function moAm() { if (am.c) { if (am.c.state === 'suspended') am.c.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = am.c = new AC(); G = c.createGain(); const nen = c.createDynamicsCompressor(); nen.threshold.value = -14; nen.ratio.value = 6; G.connect(nen).connect(c.destination); GF = c.createGain(); GF.connect(G); GV = c.createGain(); GV.connect(G); nhieuB = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = nhieuB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  RV = c.createConvolver(); const n = c.sampleRate * 1.7 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const x = b.getChannelData(k); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 5.5) * .4; } RV.buffer = b; RV.connect(GF); chinhAm();
  /* máy nổ của xe mình */ may = { o: c.createOscillator(), o2: c.createOscillator(), n: c.createBufferSource(), f: c.createBiquadFilter(), g: c.createGain(), xg: c.createGain(), xf: c.createBiquadFilter() }; may.o.type = 'sawtooth'; may.o2.type = 'square'; may.n.buffer = nhieuB; may.n.loop = true; may.f.type = 'lowpass'; may.f.frequency.value = 220; may.g.gain.value = 0; const h = c.createGain(); h.gain.value = .3; may.o.connect(may.f); may.o2.connect(h).connect(may.f); may.f.connect(may.g).connect(GF); may.xf.type = 'bandpass'; may.xf.frequency.value = 900; may.xf.Q.value = .8; may.xg.gain.value = 0; may.n.connect(may.xf).connect(may.xg).connect(GF); may.o.start(); may.o2.start(); may.n.start();
  gio = c.createBufferSource(); gio.buffer = nhieuB; gio.loop = true; const gf = c.createBiquadFilter(); gf.type = 'lowpass'; gf.frequency.value = 380; const gg = c.createGain(); gg.gain.value = .02; gio.connect(gf).connect(gg).connect(GF); gio.start(); }
export const chinhAm = () => { if (!am.c) return; GF.gain.value = cd.am; GV.gain.value = cd.loi * 1.25; };
export function mayNo(chay, v, ga, xoay) { if (!may) return; const t = am.c.currentTime, k = kep(v / 16, 0, 1), f = 27 + k * 30 + Math.abs(ga) * 11 + Math.abs(xoay) * 5; may.o.frequency.setTargetAtTime(f, t, .16); may.o2.frequency.setTargetAtTime(f * .5, t, .16); may.f.frequency.setTargetAtTime(170 + k * 260 + Math.abs(ga) * 130, t, .2); may.g.gain.setTargetAtTime(chay ? .1 + k * .07 + Math.abs(ga) * .04 : 0, t, .2); may.xg.gain.setTargetAtTime(chay ? (k * .05 + Math.abs(xoay) * .018) : 0, t, .12); may.xf.frequency.setTargetAtTime(700 + k * 900, t, .2); }
const cho = (x, z, to = 1) => { const dx = x - am.x, dz = z - am.z, d = Math.hypot(dx, dz), p = am.c.createStereoPanner ? am.c.createStereoPanner() : am.c.createGain(), g = am.c.createGain(); if (p.pan && d > 2) p.pan.value = kep(Math.sin(Math.atan2(dx, dz) - am.ry) * -.75 * Math.min(1, d / 25), -.8, .8); g.gain.value = to / (1 + (d / 34) ** 1.35); g.connect(p).connect(GF); const r = am.c.createGain(); r.gain.value = Math.min(.5, .1 + d / 260); g.connect(r).connect(RV); return [g, d, am.c.currentTime + Math.min(.7, d / 420)]; };
const xi = (r, t, d, to, f0, f1, loai = 'lowpass', q = .7) => { const c = am.c, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = nhieuB; n.loop = true; f.type = loai; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(to, t + .003); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(f).connect(g).connect(r); n.start(t, Math.random()); n.stop(t + d + .02); };
const tu = (r, t, d, to, f0, f1, k = 'sine') => { const c = am.c, o = c.createOscillator(), g = c.createGain(); o.type = k; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(15, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(to, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(r); o.start(t); o.stop(t + d + .02); };
export const S = {
  ban(x, z, to, minh) { if (!am.c) return; const [r, d, t] = cho(x, z, minh ? 1.15 : 1.3), k = to / 300; xi(r, t, .09, 1.1, 7000, 1800, 'lowpass'); xi(r, t, .55 + k * .25, 1.2, d > 90 ? 700 : 2600, 70); tu(r, t, .5 + k * .2, 1.4, 118 - k * 18, 30); xi(r, t + .05, 1.5, .28, 420, 60); },
  no(x, z, to = 1) { if (!am.c) return; const [r, , t] = cho(x, z, 1.1 * to); xi(r, t, .7 * to, 1, 1700, 60); tu(r, t, .5 * to, 1, 92, 26); xi(r, t + .1, .8, .18, 3200, 600, 'bandpass'); },
  noXe(x, z) { if (!am.c) return; const [r, , t] = cho(x, z, 1.7); xi(r, t, 1.8, 1.3, 2300, 45); tu(r, t, 1.1, 1.5, 84, 20); xi(r, t + .25, 1.5, .5, 900, 60); for (let i = 0; i < 5; i++) xi(r, t + .4 + i * .13, .1, .14, 3400, 1300, 'bandpass', 5); },
  xuyen(x, z) { if (!am.c) return; const [r, , t] = cho(x, z, 1.2); xi(r, t, .06, 1, 5200, 2100, 'bandpass', 1); tu(r, t, .22, .7, 240, 60, 'triangle'); xi(r, t + .02, .5, .6, 1300, 90); },
  nay(x, z) { if (!am.c) return; const [r, , t] = cho(x, z, 1.1); xi(r, t, .05, .8, 6800, 3600, 'bandpass', 2); for (const [f, k] of [[1750, .3], [2630, .22], [3890, .12]]) tu(r, t, .55, k, f, f * .93); tu(r, t + .04, .5, .12, 3300, 850); },
  vo(x, z, to = 1, go) { if (!am.c) return; const [r, , t] = cho(x, z, .9 * to); xi(r, t, .3 * to + .1, .8, go ? 2300 : 1200, 160); for (let i = 0; i < 4 + to * 4; i++) xi(r, t + Math.random() * .35 * to, .07, .35, go ? 2600 : 1500, 500, 'bandpass', 3); },
  va(x, z) { if (!am.c) return; const [r, , t] = cho(x, z, .8); tu(r, t, .25, .9, 105, 42); xi(r, t, .2, .5, 900, 130); },
  nap() { if (!am.c) return; const [r, , t] = cho(am.x, am.z, .55); xi(r, t, .05, .7, 2700, 900, 'bandpass', 3); xi(r, t + .13, .09, .9, 1500, 340, 'bandpass', 2); tu(r, t + .13, .12, .5, 190, 80); },
  bam(f = 900) { if (!am.c) return; const g = am.c.createGain(); g.gain.value = .1; g.connect(GF); tu(g, am.c.currentTime, .06, .6, f, f * .8, 'triangle'); },
  trungMinh() { if (!am.c) return; const [r, , t] = cho(am.x, am.z, 1.2); tu(r, t, .35, 1.1, 74, 34); xi(r, t, .16, .9, 2100, 400, 'bandpass', 1); },
  phao() { if (!am.c) return; const g = am.c.createGain(); g.gain.value = .22; g.connect(GF); g.connect(RV); const t = am.c.currentTime; [[196, 0], [262, .16], [330, .32], [392, .5]].forEach(([f, d]) => { tu(g, t + d, .8, .5, f, f, 'triangle'); tu(g, t + d, .8, .16, f * 2, f * 2); }); },
  thua() { if (!am.c) return; const g = am.c.createGain(); g.gain.value = .22; g.connect(GF); g.connect(RV); const t = am.c.currentTime; [[262, 0], [233, .3], [196, .6], [147, .95]].forEach(([f, d]) => tu(g, t + d, 1.1, .5, f, f * .985, 'triangle')); },
};
/* giọng tổ lái */
let dang = null, uu = 0; const nghi = {};
export async function taiGiong() { try { am.goi = await (await fetch('assets/giong/lai.json')).json(); } catch (e) { console.warn('Không tải được giọng nói', e); } }
/* k: tên nhóm câu; bac: câu gấp hơn được cắt câu thường */
export async function noi(k, bac = 1, dan = 6) { const l = CAU[k]; if (!l || !am.c) return null; const t = performance.now() / 1000; if (nghi[k] && t - nghi[k] < dan) return null; if (dang && bac <= uu) return null; nghi[k] = t; const i = Math.floor(Math.random() * l.length), key = k + i, b64 = am.goi[key]; noi.chu?.(l[i][1], l[i][0]); if (!b64 || !cd.loi) return l[i][1]; if (dang) { try { dang.stop(); } catch { /* đã hết */ } } uu = bac; try { const b = am.da[key] ||= await am.c.decodeAudioData(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer), n = am.c.createBufferSource(); n.buffer = b; n.connect(GV); n.start(); dang = n; n.onended = () => { if (dang === n) { dang = null; uu = 0; } }; } catch { delete am.da[key]; } return l[i][1]; }
/* [vai, câu]; vai: truong = trưởng xe, phao = pháo thủ, lai = lái xe, dai = chỉ huy qua bộ đàm */
export const CAU = {
  vao: [['dai', 'Tất cả các xe, xuất kích!'], ['dai', 'Vào vị trí. Giữ đội hình, yểm trợ cho nhau!'], ['truong', 'Nổ máy! Anh em, lên đường!']],
  xuyen: [['phao', 'Xuyên giáp!'], ['phao', 'Trúng rồi! Trúng rồi!'], ['phao', 'Xuyên thủng rồi!'], ['truong', 'Đẹp lắm! Nạp tiếp đi!']],
  nay: [['phao', 'Nảy đạn rồi!'], ['phao', 'Không xuyên được, giáp nó dày quá!'], ['truong', 'Bắn vào sườn nó! Đừng bắn chính diện!']],
  chan: [['phao', 'Nó chặn được đạn! Đổi sang đạn xuyên đi!']],
  diet: [['truong', 'Hạ được nó rồi!'], ['phao', 'Cháy rồi! Nó cháy rồi!'], ['truong', 'Tốt lắm! Tìm mục tiêu tiếp theo!']],
  trung: [['truong', 'Mình trúng đạn!'], ['lai', 'Nó bắn thủng rồi! Lùi lại không?'], ['truong', 'Trúng rồi! Tổ lái còn đủ không?']],
  minhNay: [['lai', 'Nảy đạn! Giáp mình chịu được!'], ['truong', 'Không sao! Giữ vững!']],
  dut: [['lai', 'Đứt xích rồi! Xe không chạy được!'], ['lai', 'Kẹt xích! Sửa nhanh lên!']],
  chay: [['truong', 'Cháy! Dập lửa ngay!'], ['lai', 'Khoang máy cháy rồi!']],
  yeu: [['truong', 'Xe sắp không chịu nổi nữa! Tìm chỗ nấp!']],
  suaXong: [['lai', 'Sửa xong rồi, chạy được!']],
  chet: [['truong', 'Bỏ xe! Bỏ xe!'], ['dai', 'Mất một xe rồi!']],
  thay: [['truong', 'Phát hiện địch!'], ['phao', 'Thấy mục tiêu rồi!']],
  biThay: [['truong', 'Địch thấy mình rồi! Đổi vị trí!']],
  mat1: [['dai', 'Xe đồng đội bị hạ!']],
  theo: [['dai', 'Rõ! Chúng tôi theo sau anh!']],
  giu: [['dai', 'Rõ! Rút về giữ căn cứ!']],
  tap: [['dai', 'Rõ! Tập trung hỏa lực vào mục tiêu đó!']],
  chiem: [['dai', 'Đang chiếm căn cứ địch! Giữ chặt ở đó!']],
  biChiem: [['dai', 'Căn cứ đang bị chiếm! Quay về ngay!']],
  khoi: [['truong', 'Thả khói!']],
  dot: [['dai', 'Đợt tấn công mới! Chuẩn bị chiến đấu!'], ['dai', 'Chúng lại tới nữa! Vào vị trí!']],
  trum: [['dai', 'Cẩn thận! Thiết Long tới rồi! Đánh vào sườn nó!']],
  nghi: [['dai', 'Đẩy lùi được rồi! Tranh thủ sửa xe đi!']],
  thang: [['dai', 'Chiến thắng! Làm tốt lắm, anh em!'], ['dai', 'Trận này là của chúng ta!']],
  thua: [['dai', 'Rút lui! Tất cả rút lui!']],
  nut: [['lai', 'Ủi thêm phát nữa là đổ!']],
  sap: [['lai', 'Đổ rồi! Đi qua được rồi!']],
  loi: [['lai', 'Đang lội sông, xe chạy chậm lắm!']],
};
