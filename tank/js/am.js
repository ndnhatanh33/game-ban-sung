// Âm thanh tổng hợp bằng WebAudio và giọng tổ lái (mp3 nhỏ trong assets/giong).
import { cd, kep, touch } from './nen.js';
export const am = { c: null, x: 0, z: 0, ry: 0, goi: {}, da: {} };
let G, GF, GV, RV, nhieuB, may, gio, soi, nhacT = 0, cx = null, ghi = null, daRung = 0;
const taoNhieu = c => { nhieuB = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = nhieuB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; };
export function moAm() { if (am.c) { if (am.c.state !== 'running') am.c.resume().catch(() => {}); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = am.c = cx = new AC(); if (!nhieuB || nhieuB.sampleRate !== c.sampleRate) { taoNhieu(c); KHO.clear(); } dungDay(c); dungKho(); }
/* dây tiếng: mọi thứ vào GF (tiếng game) hoặc GV (giọng nói), qua bộ nén rồi ra loa */
function dungDay(c) { try { G?.disconnect(); for (const n of [may?.o, may?.o2, may?.n, gio]) n?.stop(); } catch { /* dây cũ đã hỏng */ } for (const k in nenA) delete nenA[k]; DK.length = 0; G = c.createGain(); const nen = c.createDynamicsCompressor(); nen.threshold.value = -11; nen.ratio.value = 5; nen.release.value = .14; G.connect(nen).connect(c.destination); soi = c.createAnalyser(); soi.fftSize = 256; nen.connect(soi); GF = c.createGain(); GF.connect(G); GV = c.createGain(); GV.connect(G);
  RV = c.createConvolver(); const n = c.sampleRate * (touch ? 1.3 : 2.4) | 0, b = c.createBuffer(touch ? 1 : 2, n, c.sampleRate); for (let k = 0; k < b.numberOfChannels; k++) { const x = b.getChannelData(k); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 5.5) * .4; } RV.buffer = b; RV.connect(GF); chinhAm();
  /* máy nổ của xe mình */ may = { o: c.createOscillator(), o2: c.createOscillator(), n: c.createBufferSource(), f: c.createBiquadFilter(), g: c.createGain(), xg: c.createGain(), xf: c.createBiquadFilter() }; may.o.type = 'sawtooth'; may.o2.type = 'square'; may.n.buffer = nhieuB; may.n.loop = true; may.f.type = 'lowpass'; may.f.frequency.value = 220; may.g.gain.value = 0; const h = c.createGain(); h.gain.value = .3; may.o.connect(may.f); may.o2.connect(h).connect(may.f); may.f.connect(may.g).connect(GF); may.xf.type = 'bandpass'; may.xf.frequency.value = 900; may.xf.Q.value = .8; may.xg.gain.value = 0; may.n.connect(may.xf).connect(may.xg).connect(GF); may.o.start(); may.o2.start(); may.n.start();
  gio = c.createBufferSource(); gio.buffer = nhieuB; gio.loop = true; const gf = c.createBiquadFilter(); gf.type = 'lowpass'; gf.frequency.value = 380; const gg = c.createGain(); gg.gain.value = .02; gio.connect(gf).connect(gg).connect(GF); gio.start(); }
/* Canh tiếng, gọi mỗi giây: bị hệ điều hành tạm dừng thì mở lại; đồng hồ tiếng đứng im thì dựng máy tiếng mới; dây tiếng hỏng số thì nối lại dây */
let tCu = -1, dung_ = 0; const SO = new Float32Array(256);
export function canhAm() { const c = am.c; if (!c || document.hidden) { dung_ = 0; return; } if (c.state !== 'running') c.resume().catch(() => {}); if (c.currentTime === tCu) dung_++; else dung_ = 0; tCu = c.currentTime; if (dung_ >= 4) { dung_ = 0; am.lai = (am.lai || 0) + 1; am.khiHong?.(); am.c = null; am.thu = null; dang = null; uu = 0; c.close?.().catch(() => {}); moAm(); return; } if (soi) { soi.getFloatTimeDomainData(SO); if (!Number.isFinite(SO[0] + SO[128] + SO[255])) { am.lai = (am.lai || 0) + 1; dungDay(c); } } }
export const chinhAm = () => { if (!am.c) return; GF.gain.value = cd.am * nh; GV.gain.value = cd.loi * 1.25 * nh; };
/* bạn chơi đang nói thì vặn nhỏ tiếng game cho dễ nghe */
let nh = 1; export const nhuong = k => { if (nh === k || !am.c) return; nh = k; const t = am.c.currentTime; GF.gain.setTargetAtTime(cd.am * k, t, .15); GV.gain.setTargetAtTime(cd.loi * 1.25 * k, t, .15); };
export function mayNo(chay, v, ga, xoay, kieu) { if (!may) return; const t = am.c.currentTime, k = kep(v / (kieu ? 25 : 16), 0, 1), so = kieu ? (k * 3.2) % 1 : 0, /* xe bánh lốp: tiếng máy lên xuống theo số */ f = kieu ? (30 + (k > .02 ? 12 + k * 22 + so * 20 : 0) + Math.abs(ga) * 8) * { moto: 2.5, oto: 1.7, oto7: 1.6, jeep: 1.55, tai: 1.25, camion: 1.1, boc: 1.05 }[kieu] : 27 + k * 30 + Math.abs(ga) * 11 + Math.abs(xoay) * 5; may.o.frequency.setTargetAtTime(f, t, .16); may.o2.frequency.setTargetAtTime(f * .5, t, .16); may.f.frequency.setTargetAtTime((170 + k * 260 + Math.abs(ga) * 130) * (kieu === 'moto' ? 2.6 : kieu ? 1.5 : 1), t, .2); may.g.gain.setTargetAtTime(chay ? (.1 + k * .07 + Math.abs(ga) * .04) * (kieu === 'moto' ? .5 : kieu ? .75 : 1) : 0, t, .2); may.xg.gain.setTargetAtTime(chay ? (k * (kieu ? .022 : .05) + Math.abs(xoay) * (kieu ? 0 : .018)) : 0, t, .12); may.xf.frequency.setTargetAtTime(700 + k * 900, t, .2); }
const cho = (x, z, to = 1) => { if (ghi) { ghi.to = to; const g = cx.createGain(); g.connect(cx.destination); return [g, ghi.d, 0]; } const dx = x - am.x, dz = z - am.z, d = Math.hypot(dx, dz), p = am.c.createStereoPanner ? am.c.createStereoPanner() : am.c.createGain(), g = am.c.createGain(); if (p.pan && d > 2) p.pan.value = kep(Math.sin(Math.atan2(dx, dz) - am.ry) * -.75 * Math.min(1, d / 25), -.8, .8); g.gain.value = to / (1 + (d / 34) ** 1.35); g.connect(p).connect(GF); const r = am.c.createGain(); r.gain.value = Math.min(.5, .1 + d / 260); g.connect(r).connect(RV); return [g, d, am.c.currentTime + Math.min(.7, d / 420)]; };
const xi = (r, t, d, to, f0, f1, loai = 'lowpass', q = .7) => { const c = cx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = nhieuB; n.loop = true; f.type = loai; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(to, t + .003); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(f).connect(g).connect(r); n.start(t, Math.random()); n.stop(t + d + .02); };
const tu = (r, t, d, to, f0, f1, k = 'sine') => { const c = cx, o = c.createOscillator(), g = c.createGain(); o.type = k; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(15, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(to, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(r); o.start(t); o.stop(t + d + .02); };
const mep = (r, k) => { const w = cx.createWaveShaper(), g = cx.createGain(); if (!mep[k]) { const a = mep[k] = new Float32Array(513); for (let i = 0; i < 513; i++) a[i] = Math.tanh((i / 256 - 1) * k) / Math.tanh(k); } w.curve = mep[k]; g.gain.value = .85; w.connect(g).connect(r); return w; };
/* ---- kho tiếng dựng sẵn: mỗi tiếng tính một lần, sau đó chỉ phát lại, nên trận đông vẫn nhẹ ---- */
const KHO = new Map(), DK = [], CHO = []; let dangDung = false;
async function dungKho() { if (dangDung) return; dangDung = true; const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; try { while (CHO.length && OC) { const [k, dai, d, ve] = CHO.shift(); if (KHO.get(k)?.b) continue; const sr = nhieuB.sampleRate, o = new OC(1, Math.ceil(sr * dai), sr), t = cx; ghi = { d, to: 1 }; cx = o; let to; try { ve(); to = ghi.to; } finally { cx = t; ghi = null; } const b = await new Promise((ok, loi) => { o.oncomplete = e => ok(e.renderedBuffer); const p = o.startRendering(); p?.then?.(ok, loi); }); KHO.set(k, { b, to }); } } catch (e) { console.warn('kho tiếng', e); } dangDung = false; }
am.dangPhat = () => DK.length; am.soi = () => G;
const TOIDA = touch ? 18 : 34;
/* k: tên tiếng, dai: giây, minh: tiếng của mình (luôn được kêu). Đầy chỗ thì bỏ tiếng nhỏ nhất */
function phat(k, dai, x, z, minh, dx, ve) { const c = am.c; if (!c) return; const K = KHO.get(k); if (!K?.b) { if (!K) { KHO.set(k, {}); CHO.push([k, dai, dx, ve]); dungKho(); } if (minh || DK.length < 6) ve(); return; } const t = c.currentTime, d = Math.hypot(x - am.x, z - am.z), L = minh ? 9 : K.to * Math.min(2, dai) / (1 + (d / 34) ** 1.35); if (!Number.isFinite(d)) return; for (let i = DK.length; i--;) if (DK[i].het < t) DK.splice(i, 1); if (!minh) { if (L < .02 || t - (K.luc ?? -9) < .035) return; K.luc = t; } if (DK.length >= TOIDA) { let n = 0; for (let i = 1; i < DK.length; i++) if (DK[i].L < DK[n].L) n = i; if (DK[n].L >= L) return; const o = DK[n]; DK.splice(n, 1); try { o.g.gain.setTargetAtTime(0, t, .012); o.n.stop(t + .06); } catch { /* vừa hết */ } }
  const [g, , luc] = cho(x, z, K.to), n = c.createBufferSource(); n.buffer = K.b; n.playbackRate.value = .95 + Math.random() * .1; n.connect(g); n.onended = () => g.disconnect(); n.start(luc); DK.push({ n, g, L, het: luc + dai * .8 }); }
const bac = (v, l) => l.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a);
export const S = {
  ban(x, z, to, minh) { const k = bac(to, [180, 320, 480, 640]), xa = !minh && Math.hypot(x - am.x, z - am.z) > 90; phat('ban' + k + (minh ? 'm' : xa ? 'x' : ''), 2, x, z, minh, xa ? 100 : 20, () => G0.ban(x, z, k, minh)); },
  no(x, z, to = 1) { const k = bac(to, [.55, .8, 1, 1.4]); phat('no' + k, 1.6 * k + .5, x, z, 0, 20, () => G0.no(x, z, k)); },
  noXe(x, z) { phat('noXe', 3.4, x, z, 0, 20, () => G0.noXe(x, z)); },
  mg(x, z, minh) { phat('mg' + (minh ? 'm' : ''), .12, x, z, minh, 20, () => G0.mg(x, z, minh)); },
  sung(k, x, z, minh) { const xa = !minh && Math.hypot(x - am.x, z - am.z) >= 60; phat('s' + k + (minh ? 'm' : xa ? 'x' : ''), .32, x, z, minh, xa ? 80 : 20, () => G0.sung(k, x, z, minh)); },
  /* tiếng động tác tay, bước chân: nhỏ, chỉ nghe khi ở gần */
  dongTac(k, x, z, minh) { const d = Math.hypot(x - am.x, z - am.z); if (d < 26) phat('t' + k, .3, x, z, minh, 6, () => G0.dongTac(k, x, z)); },
  rut(x, z) { phat('rut', 1.2, x, z, 0, 20, () => G0.rut(x, z)); }, nay2(x, z) { if (Math.hypot(x - am.x, z - am.z) < 40) phat('nay2', .1, x, z, 0, 5, () => G0.nay2(x, z)); },
  xuyen(x, z) { phat('xuyen', .6, x, z, 0, 20, () => G0.xuyen(x, z)); }, nay(x, z) { phat('nay', .65, x, z, 0, 20, () => G0.nay(x, z)); }, va(x, z) { phat('va', .3, x, z, 0, 20, () => G0.va(x, z)); }, rit(x, z) { phat('rit', 1.2, x, z, 0, 20, () => G0.rit(x, z)); },
  vo(x, z, to = 1, go) { const k = bac(to, [.4, 1, 1.7]); phat('vo' + k + (go ? 'g' : ''), .4 * k + .3, x, z, 0, 20, () => G0.vo(x, z, k, go)); },
};
const G0 = {
  /* tiếng nổ nhiều lớp: tiếng đanh, thân nổ bị nén méo, cú dằn trầm, rồi tiếng dội xa dần */
  ban(x, z, to, minh) { if (!am.c) return; const [r, d, t] = cho(x, z, minh ? 1.2 : 1.35), k = to / 300, m = mep(r, 3.2); xi(r, t, .035, 1.4, 9000, 3000, 'highpass'); xi(m, t, .3 + k * .12, .9, d > 90 ? 800 : 3400, 120); tu(m, t, .42, .8, 150 - k * 22, 34); tu(r, t, .75 + k * .25, 1.5, 78, 24); xi(r, t + .03, 1.1, .5, 700, 60); for (const [e, g] of [[.24, .22], [.47, .14], [.8, .09]]) xi(r, t + e, .9, g, 520, 70); if (minh) { tu(r, t + .16, .16, .3, 210, 90, 'triangle'); xi(r, t + .55, .05, .35, 3800, 1700, 'bandpass', 5); } },
  no(x, z, to = 1) { if (!am.c) return; const [r, , t] = cho(x, z, 1.25 * to), m = mep(r, 3.6); xi(r, t, .04, 1, 7000, 2200, 'highpass'); xi(m, t, .5 * to, .9, 2600, 80); tu(m, t, .4 * to, .7, 120, 30); tu(r, t, .9 * to, 1.3, 70, 21); xi(r, t + .06, 1.5 * to, .45, 900, 55); for (let i = 0; i < 9 * to; i++) xi(r, t + .35 + Math.random() * 1.1, .05, .1 + Math.random() * .1, 2600, 700, 'bandpass', 4); },
  noXe(x, z) { if (!am.c) return; const [r, , t] = cho(x, z, 1.8), m = mep(r, 4.5); xi(r, t, .05, 1.2, 8000, 2000, 'highpass'); xi(m, t, 1.2, 1, 2900, 50); tu(m, t, .8, .8, 110, 24); tu(r, t, 1.9, 1.6, 62, 17); xi(m, t + .17, .9, .7, 1900, 60); tu(r, t + .17, 1.2, 1, 84, 22); xi(r, t + .4, 2.9, .5, 620, 45); xi(r, t + .5, 2.8, .16, 2400, 700, 'bandpass', .6); for (let i = 0; i < 18; i++) xi(r, t + .5 + Math.random() * 2.2, .05 + Math.random() * .06, .12 + Math.random() * .14, 3600, 900, 'bandpass', 4); },
  mg(x, z, minh) { if (!am.c) return; const [r, , t] = cho(x, z, minh ? .5 : .42); xi(r, t, .035, .9, 5200, 1500, 'bandpass', .8); xi(r, t, .07, .7, 1500, 260); tu(r, t, .05, .5, 190, 70, 'triangle'); },
  /* súng cầm tay: k = ngan, tieu, trung, dai */
  sung(k, x, z, minh) { if (!am.c) return; const [r, d, t] = cho(x, z, (minh ? .62 : .5) * ({ dai: 1.5, trung: 1.1, ngan: .9, truong: 1, tia: 1.7, hoa: 1.5, ak: 1.12, svd: 1.5 }[k] || .85)), [f, q, b] = { ngan: [4200, .07, 210], tieu: [5600, .055, 240], trung: [4300, .08, 170], dai: [2900, .13, 115], truong: [4700, .075, 190], tia: [3100, .16, 125], hoa: [1900, .17, 95], ak: [3700, .09, 155], svd: [3300, .14, 135] }[k] || [4500, .06, 200]; xi(r, t, .02, 1, 8200, 2800, 'highpass'); xi(r, t, q, 1.1, f, 380); tu(r, t, q * 1.1, .8, b, b * .35, 'triangle'); if (minh || d < 60) xi(r, t + .03, .22, .16, 900, 160); },
  bang() { if (!am.c) return; const [r, , t] = cho(am.x, am.z, .5); xi(r, t, .16, .4, 5200, 1700, 'bandpass', 2); xi(r, t + .22, .2, .35, 3900, 1300, 'bandpass', 2); },
  nhay() { if (!am.c) return; const [r, , t] = cho(am.x, am.z, .5); xi(r, t, .13, .4, 2200, 500, 'bandpass', 1.4); tu(r, t, .09, .25, 170, 90); },
  nay2(x, z) { if (!am.c) return; const [r, d, t] = cho(x, z, .4); if (d < 40) { tu(r, t, .05, .5, 900, 420, 'triangle'); xi(r, t, .04, .3, 3000, 1200, 'bandpass', 3); } },
  napS() { if (!am.c) return; const [r, , t] = cho(am.x, am.z, .5); xi(r, t, .04, .6, 3200, 1500, 'bandpass', 3); xi(r, t + .24, .05, .8, 2400, 900, 'bandpass', 3); tu(r, t + .24, .05, .3, 320, 160, 'triangle'); },
  rut(x, z) { if (!am.c) return; const [r, , t] = cho(x, z, 1.1); xi(r, t, .06, 1, 6000, 1800, 'highpass'); xi(r, t, .55, 1.1, 2600, 260); tu(r, t, .3, .9, 120, 36); xi(r, t + .05, 1.1, .5, 1500, 300, 'bandpass', .7); },
  dongTac(k, x, z) { if (!am.c) return; const o = { ra: .4, vao: .5, khoa: .5, vien: .38, bom: .55, chot: .4, nem: .4, danh: .7, buoc: .13, chay: .2 }[k] || .4, [r, , t] = cho(x, z, o), b = 'bandpass'; if (k === 'ra') { xi(r, t, .035, .7, 3000, 1500, b, 3); xi(r, t + .05, .09, .4, 1500, 700, b, 2); } else if (k === 'vao') { xi(r, t, .03, .5, 2200, 1200, b, 3); xi(r, t + .05, .05, 1, 2600, 900, b, 3); tu(r, t + .05, .05, .4, 300, 150, 'triangle'); } else if (k === 'khoa' || k === 'bom') { const e = k === 'bom' ? .13 : .1; xi(r, t, .05, .8, 2600, 1300, b, 3); xi(r, t + e, .05, 1, 3400, 1000, b, 3); tu(r, t + e, .06, .35, 340, 140, 'triangle'); } else if (k === 'vien') { xi(r, t, .03, .8, 2400, 1000, b, 3); tu(r, t, .04, .3, 420, 200, 'triangle'); } else if (k === 'chot') { tu(r, t, .09, .35, 3100, 2600, 'triangle'); xi(r, t + .03, .04, .6, 4600, 2400, b, 4); } else if (k === 'nem') xi(r, t, .16, .8, 900, 2300, b, 1.2); else if (k === 'danh') { xi(r, t, .1, .5, 800, 1800, b, 1.2); xi(r, t + .1, .08, 1, 900, 200); tu(r, t + .1, .1, .9, 150, 55); } else { xi(r, t, .07, 1, 700, 160); tu(r, t, .06, .6, 95, 45); xi(r, t + .03, .06, .3, 2600, 1200, b, 1); } },
  trungNg(dau) { if (!am.c) return; const g = am.c.createGain(); g.gain.value = .2; g.connect(GF); const t = am.c.currentTime; tu(g, t, .05, .8, dau ? 1900 : 1150, dau ? 1500 : 800, 'square'); if (dau) tu(g, t + .05, .08, .6, 2500, 2300, 'triangle'); },
  xuyen(x, z) { if (!am.c) return; const [r, , t] = cho(x, z, 1.2); xi(r, t, .06, 1, 5200, 2100, 'bandpass', 1); tu(r, t, .22, .7, 240, 60, 'triangle'); xi(r, t + .02, .5, .6, 1300, 90); },
  nay(x, z) { if (!am.c) return; const [r, , t] = cho(x, z, 1.1); xi(r, t, .05, .8, 6800, 3600, 'bandpass', 2); for (const [f, k] of [[1750, .3], [2630, .22], [3890, .12]]) tu(r, t, .55, k, f, f * .93); tu(r, t + .04, .5, .12, 3300, 850); },
  vo(x, z, to = 1, go) { if (!am.c) return; const [r, , t] = cho(x, z, .9 * to); xi(r, t, .3 * to + .1, .8, go ? 2300 : 1200, 160); for (let i = 0; i < 4 + to * 4; i++) xi(r, t + Math.random() * .35 * to, .07, .35, go ? 2600 : 1500, 500, 'bandpass', 3); },
  va(x, z) { if (!am.c) return; const [r, , t] = cho(x, z, .8); tu(r, t, .25, .9, 105, 42); xi(r, t, .2, .5, 900, 130); },
  nap() { if (!am.c) return; const [r, , t] = cho(am.x, am.z, .55); xi(r, t, .05, .7, 2700, 900, 'bandpass', 3); xi(r, t + .13, .09, .9, 1500, 340, 'bandpass', 2); tu(r, t + .13, .12, .5, 190, 80); },
  bam(f = 900) { if (!am.c) return; const g = am.c.createGain(); g.gain.value = .1; g.connect(GF); tu(g, am.c.currentTime, .06, .6, f, f * .8, 'triangle'); },
  trungMinh() { if (!am.c) return; const [r, , t] = cho(am.x, am.z, 1.2); tu(r, t, .35, 1.1, 74, 34); xi(r, t, .16, .9, 2100, 400, 'bandpass', 1); },
  phao() { if (!am.c) return; const g = am.c.createGain(); g.gain.value = .22; g.connect(GF); g.connect(RV); const t = am.c.currentTime; [[196, 0], [262, .16], [330, .32], [392, .5]].forEach(([f, d]) => { tu(g, t + d, .8, .5, f, f, 'triangle'); tu(g, t + d, .8, .16, f * 2, f * 2); }); },
  rit(x, z) { if (!am.c) return; const [r, , t] = cho(x, z, 1.1); tu(r, t, 1.1, .22, 2300, 620); xi(r, t, 1.1, .3, 3600, 900, 'bandpass', 3); },
  thuong(n = 1) { if (!am.c) return; const g = am.c.createGain(); g.gain.value = .2; g.connect(GF); const t = am.c.currentTime; for (let i = 0; i < Math.min(5, n + 1); i++) tu(g, t + i * .09, .35, .5, 392 * 1.189 ** (i * 2), 392 * 1.189 ** (i * 2), 'triangle'); },
  khoa() { if (!am.c) return; const g = am.c.createGain(); g.gain.value = .12; g.connect(GF); const t = am.c.currentTime; tu(g, t, .05, .7, 1250, 1250, 'square'); tu(g, t + .08, .07, .7, 1680, 1680, 'square'); },
  thua() { if (!am.c) return; const g = am.c.createGain(); g.gain.value = .22; g.connect(GF); g.connect(RV); const t = am.c.currentTime; [[262, 0], [233, .3], [196, .6], [147, .95]].forEach(([f, d]) => tu(g, t + d, 1.1, .5, f, f * .985, 'triangle')); },
};
for (const k in G0) S[k] ||= G0[k];
/* dựng trước những tiếng hay gặp ngay khi mở tiếng */
for (const k of ['truong', 'tieu', 'trung', 'dai', 'ngan', 'tia', 'hoa', 'ak', 'svd']) for (const [h, d, m] of [['m', 20, 1], ['', 20, 0], ['x', 80, 0]]) { KHO.set('s' + k + h, {}); CHO.push(['s' + k + h, .32, d, () => G0.sung(k, 0, 0, m)]); }
for (const m of [1, 0]) CHO.push(['mg' + (m ? 'm' : ''), .12, 20, () => G0.mg(0, 0, m)]); for (const k of [.55, .8, 1, 1.4]) CHO.push(['no' + k, 1.6 * k + .5, 20, () => G0.no(0, 0, k)]); CHO.push(['noXe', 3.4, 20, () => G0.noXe(0, 0)]); for (const k of [180, 320, 480, 640]) for (const [h, d, m] of [['m', 20, 1], ['', 20, 0], ['x', 100, 0]]) CHO.push(['ban' + k + h, 2, d, () => G0.ban(0, 0, k, m)]);
/* tiếng nền kéo dài: mưa, cánh quạt trực thăng */
const nenA = {}; export function nenTieng(k, to) { if (!am.c) return; let n = nenA[k]; if (!n) { if (to <= 0) return; const c = am.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = nhieuB; s.loop = true; f.type = k === 'mua' ? 'highpass' : 'lowpass'; f.frequency.value = k === 'mua' ? 1800 : 260; g.gain.value = 0; s.connect(f); if (k === 'truc') { const o = c.createOscillator(), h = c.createGain(), b = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 13; h.gain.value = .5; b.gain.value = .5; o.connect(h).connect(b.gain); f.connect(b).connect(g); o.start(); } else f.connect(g); g.connect(GF); s.start(); n = nenA[k] = g; } n.gain.setTargetAtTime(Math.max(0, to), am.c.currentTime, .25); }
/* giọng tổ lái */
let dang = null, uu = 0; const nghi = {};
export async function taiGiong() { try { am.goi = await (await fetch('assets/giong/lai.json')).json(); } catch (e) { console.warn('Không tải được giọng nói', e); } }
/* k: tên nhóm câu; bac: câu gấp hơn được cắt câu thường */
export async function noi(k, bac = 1, dan = 6, so) { const l = CAU[k]; if (!l || !am.c) return null; const t = performance.now() / 1000; if (nghi[k] && t - nghi[k] < dan) return null; if (dang && bac <= uu) return null; nghi[k] = t; const i = so ?? Math.floor(Math.random() * l.length), key = k + i, b64 = am.goi[key]; noi.chu?.(l[i][1], l[i][0]); if (!b64 || !cd.loi) return l[i][1]; if (dang) { try { dang.stop(); } catch { /* đã hết */ } } uu = bac; try { const b = am.da[key] ||= await am.c.decodeAudioData(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer), n = am.c.createBufferSource(); n.buffer = b; n.connect(GV); n.start(); dang = n; n.onended = () => { if (dang === n) { dang = null; uu = 0; } }; } catch { delete am.da[key]; } return l[i][1]; }
/* [vai, câu]; vai: truong = trưởng xe, phao = pháo thủ, lai = lái xe, dai = chỉ huy qua bộ đàm */
export const CAU = {
  vao: [['dai', 'Tất cả các xe, xung phong!'], ['dai', 'Tiến lên! Tiến lên! Bám sát nhau!'], ['truong', 'Nổ máy! Tiến lên anh em ơi!']],
  xuyen: [['phao', 'Xuyên rồi! Xuyên rồi!'], ['phao', 'Trúng! Trúng rồi!'], ['phao', 'Thủng giáp nó rồi!'], ['truong', 'Đẹp lắm! Nạp nhanh! Bắn tiếp!']],
  nay: [['phao', 'Nảy đạn! Nảy đạn rồi!'], ['phao', 'Giáp nó dày quá! Không ăn thua!'], ['truong', 'Đánh vào sườn! Vào sườn nó!']],
  chan: [['phao', 'Nó chặn đạn rồi! Đổi đạn mau!']],
  diet: [['truong', 'Hạ nó rồi! Tiếp tục!'], ['phao', 'Cháy rồi! Nó cháy rồi!'], ['truong', 'Nổ tung rồi! Tìm thằng tiếp theo!']],
  trung: [['truong', 'Trúng đạn! Trúng đạn rồi!'], ['lai', 'Thủng giáp rồi! Lùi lại! Lùi lại!'], ['truong', 'Nó bắn mình! Bắn trả ngay!']],
  banNham: [['dai', 'Bắn nhầm rồi! Quân mình đây!'], ['dai', 'Dừng lại! Đừng bắn nữa! Đồng đội mà!'], ['dai', 'Trời ơi! Sao lại bắn tôi!']],
  khienTrach: [['dai', 'Dừng tay ngay! Còn bắn quân mình nữa là tôi xử!']],
  phanBoi: [['dai', 'Nó phản bội rồi! Bắn hạ nó ngay!']],
  biNham: [['truong', 'Ai bắn mình vậy! Quân ta mà!'], ['lai', 'Đồng đội bắn trúng mình rồi! Dừng tay!']],
  minhNay: [['lai', 'Nảy ra rồi! Giáp còn chịu được!'], ['truong', 'Không sao! Giữ vững! Bắn tiếp!']],
  dut: [['lai', 'Đứt xích! Đứt xích rồi!'], ['lai', 'Kẹt xích rồi! Sửa nhanh! Nhanh lên!']],
  chay: [['truong', 'Cháy! Cháy rồi! Dập lửa ngay!'], ['lai', 'Cháy khoang máy! Dập lửa mau!']],
  yeu: [['truong', 'Xe sắp nổ rồi! Tìm chỗ nấp! Mau!']],
  suaXong: [['lai', 'Sửa xong rồi! Chạy đi! Chạy đi!']],
  chet: [['truong', 'Bỏ xe! Bỏ xe! Nhảy ra ngay!'], ['dai', 'Mất một xe rồi! Mất một xe!']],
  thay: [['truong', 'Địch kìa! Bắn! Bắn!'], ['phao', 'Thấy nó rồi! Ngay trước mặt!']],
  biThay: [['truong', 'Lộ rồi! Chạy ngay! Đổi vị trí!']],
  mat1: [['dai', 'Đồng đội trúng đạn! Yểm trợ mau!']],
  theo: [['dai', 'Rõ! Theo sát anh đây!']],
  giu: [['dai', 'Rõ! Tất cả về giữ căn cứ!']],
  tap: [['dai', 'Rõ! Dồn hết hỏa lực vào nó!']],
  chiem: [['dai', 'Đang chiếm căn cứ! Giữ chặt! Giữ chặt!']],
  biChiem: [['dai', 'Mất căn cứ bây giờ! Quay về ngay!']],
  khoi: [['truong', 'Thả khói! Thả khói mau!']],
  dot: [['dai', 'Chúng nó tới rồi! Chuẩn bị bắn!'], ['dai', 'Lại tới nữa! Vào vị trí! Nhanh!']],
  trum: [['dai', 'Thiết Long tới! Tất cả bắn vào sườn nó!']],
  nghi: [['dai', 'Đẩy lùi được rồi! Sửa xe nhanh lên!']],
  thang: [['dai', 'Thắng rồi! Thắng rồi anh em ơi!'], ['dai', 'Trận này của chúng ta! Hoan hô!']],
  thua: [['dai', 'Rút lui! Tất cả rút lui ngay!']],
  nut: [['lai', 'Ủi nữa! Ủi nữa đi! Sắp đổ rồi!']],
  sap: [['lai', 'Sập rồi! Xông qua! Xông qua!']],
  loi: [['lai', 'Nước sâu quá! Đạp hết ga đi!']],
  phaoKich: [['dai', 'Pháo binh bắn! Nằm xuống! Nằm xuống!'], ['truong', 'Gọi pháo binh! Dội xuống đó cho tôi!']],
  coPhao: [['dai', 'Pháo binh sẵn sàng! Cho tọa độ đi!']],
  thung: [['dai', 'Hàng tiếp tế thả dù! Ra lấy mau!']],
  nhat: [['lai', 'Lấy được đồ rồi! Đi tiếp!']],
  lien2: [['truong', 'Hai xe rồi! Đánh tiếp! Đánh tiếp!']],
  lien3: [['truong', 'Ba xe liền! Không ai cản nổi mình!']],
  napXong: [['phao', 'Nạp xong! Bắn đi!'], ['phao', 'Đạn lên nòng! Bắn!']],
  ky: [['truong', 'Bật giáp phản ứng! Cứ bắn đi!'], ['phao', 'Ngắm kỹ rồi! Phát này ăn chắc!'], ['lai', 'Sửa xe tại trận! Nhanh tay lên!'], ['phao', 'Nạp nhanh! Nạp nhanh! Bắn liên tục!'], ['lai', 'Đạp hết ga! Chạy! Chạy!'], ['truong', 'Bật lá chắn! Nấp sau tôi!'], ['phao', 'Nạp đạn mạnh! Bắn nát nó đi!'], ['truong', 'Thả máy bay trinh sát! Thấy hết rồi!'], ['truong', 'Phủ lưới ngụy trang! Đừng bắn vội!']],
  guc: [['dai', 'Xe đồng đội hỏng rồi! Chạy tới cứu ngay!']], cuuToi: [['truong', 'Xe hỏng rồi! Cứu chúng tôi với!']], cuuXong: [['lai', 'Sửa được rồi! Chạy tiếp thôi!']],
  coThuong: [['dai', 'Hỗ trợ sẵn sàng! Gọi ngay đi!']], truc: [['dai', 'Trực thăng tới đây! Cúi đầu xuống!']], bom: [['dai', 'Máy bay ném bom tới! Tránh ra xa!']], min: [['lai', 'Rải mìn rồi! Dụ nó vào đi!']],
  nvMot: [['dai', 'Bảo vệ đoàn xe! Đi sát vào!']], nvHai: [['dai', 'Bắn sập nó cho tôi! Bắn đi!']], nvBa: [['dai', 'Giữ chặt chỗ này! Không được lùi!']], nvXong: [['dai', 'Xong nhiệm vụ! Tiến lên tiếp!']], matTai: [['dai', 'Mất một xe tải rồi! Giữ mấy xe còn lại!']], phaoSang: [['phao', 'Pháo sáng kìa! Thấy địch rồi!']],
  cuoi: [['dai', 'Chỉ còn một thằng! Kết liễu nó đi!']],
};
