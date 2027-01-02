// Khóa mục tiêu và trợ ngắm khi dùng súng trên xe (trực thăng, jeep, xe thiết giáp). Mục tiêu: { k: loại, o: đối tượng, id }.
import * as THREE from 'three'; import { kep, goc, tron } from './nen.js'; import { TU } from './linh.js'; import { laTruc } from './khongquan.js'; import { D } from './dia.js';
const a = new THREE.Vector3(), d = new THREE.Vector3(), b = new THREE.Vector3();
/* điểm giữa mục tiêu, kèm vận tốc để đón đầu */
export function viTri(T, m, p, v) { const o = m.o; if (m.k === 'truc') { const q = T.choTruc(o); v?.set(0, 0, 0); return p.set(q.x, q.y, q.z); } const h = m.k === 'xe' ? o.h.cao * .6 : m.k === 'cg' ? (o.K.bay ? 2.1 : 1.1) : TU[o.tu || 0].tam, hd = m.k === 'linh' ? o.hd || 0 : o.ry, w = o.v || 0; v?.set(Math.sin(hd) * w, 0, Math.cos(hd) * w); return p.set(o.x, o.y + h, o.z); }
export const conMt = (T, m) => m.k === 'truc' ? T.bay.includes(m.o) && !m.o.roi : m.o.song && !m.o.vang && (m.k !== 'linh' || (!m.o.xe && !m.o.cg));
export const thayMt = (T, m, doi) => m.k === 'truc' ? true : m.k === 'cg' ? m.o.K.bay && m.o.y > D.cao(m.o.x, m.o.z) + 5 || T.nguoiCg(m.o).some(l => l.thay[doi] > T.t) : m.o.thay[doi] > T.t;
export function dsMuc(T, doi) { const ds = []; for (const o of T.xe) if (o.song && !o.vang && o.doi !== doi) ds.push({ k: 'xe', o, id: o.id, ten: o.ten }); for (const o of T.xc) if (o.song) { const n = T.nguoiCg(o)[0]; if (n && n.doi !== doi) ds.push({ k: 'cg', o, id: o.id, ten: o.K.ten }); } for (const o of T.linh) if (o.song && !o.vang && !o.xe && !o.cg && o.doi !== doi) ds.push({ k: 'linh', o, id: o.id, ten: 'Lính' }); for (const o of T.bay) if (laTruc(o) && !o.roi && o.doi !== doi) ds.push({ k: 'truc', o, id: o.i, ten: 'Trực thăng' }); return ds.filter(m => thayMt(T, m, doi)); }
/* chọn cái gần tâm màn hình nhất, xe được ưu tiên hơn lính */
export function chonMuc(T, l, cam, rong = 9, bo = null) { cam.getWorldDirection(d); let g = null, d0 = 1e9; for (const m of dsMuc(T, l.doi)) { if (bo && m.o === bo.o) continue; viTri(T, m, a).sub(cam.position); const L = a.length(), e = d.angleTo(a); if (L > 330 || e > rong) continue; const s = e * 110 + L * .14 + (m.k === 'linh' ? 16 : 0); if (s < d0) { d0 = s; g = m; } } return g; }
/* trợ ngắm: hút vào mục tiêu nằm sát tâm */
export function hutMuc(T, l, cam, goc0) { cam.getWorldDirection(d); let g = null, d0 = 1; for (const m of dsMuc(T, l.doi)) { viTri(T, m, a).sub(cam.position); const L = a.length(); if (L > 330) continue; const e = d.angleTo(a) / (goc0 + (m.k === 'linh' ? .7 : 2.2) / L); if (e < d0) { d0 = e; g = m; } } return g; }
/* điểm phải bắn vào: đón đầu theo tốc độ đạn (0 là tới ngay) */
export function diemBan(T, m, tu, dan, p) { viTri(T, m, p, b); if (dan) p.addScaledVector(b, kep(p.distanceTo(tu) / dan, 0, 2.5)); return p; }
/* quay máy nhìn theo mục tiêu đang khóa */
export function nhinTheoMuc(C, T, m, dt) { viTri(T, m, a); const dx = a.x - C.tx, dz = a.z - C.tz, k = 1 - Math.exp(-dt * 7); C.y = goc(C.y + goc(Math.atan2(dx, dz) - C.y) * k); C.p = tron(C.p, kep(Math.atan2(C.ty - a.y, Math.hypot(dx, dz)), -1.05, 1.05), k); }
