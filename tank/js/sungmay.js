// Súng máy điều khiển từ xa trên nóc xe: bắn theo chỗ ngắm, không chờ tháp pháo. Không khoan được giáp xe tăng.
// Dùng để kích nổ phuy xăng, phá vật nhẹ, bắn mìn, bắn trực thăng, và làm rối kính ngắm xe địch.
import * as THREE from 'three'; import { D } from './dia.js'; import { laTruc } from './khongquan.js';
const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), c = new THREE.Vector3(), TAM = 240, r = () => (Math.random() - .5) * 2;
export const MG = { nong: 5.5, nguoi: 3.2, kinh: 14 }; // giây bắn liền thì quá nhiệt, giây chờ nguội, số viên trúng tháp để vỡ kính ngắm
export const luatMg = {
  goc3(t) { return a.set(t.x, t.y + t.h.cao + .4, t.z); },
  /* trực thăng địch gần hướng ngắm thì súng tự bám theo */
  mgTruc(t, p) { this.goc3(t); d.set(p.x - a.x, p.y - a.y, p.z - a.z).normalize(); let k = null, g0 = .15; for (const q of this.bay) { if (!laTruc(q) || q.doi === t.doi) continue; const v = this.choTruc(q); c.set(v.x - a.x, v.y - a.y, v.z - a.z); if (c.length() > TAM) continue; const g = d.angleTo(c); if (g < g0) { g0 = g; k = v; } } return k; },
  /* ngắm vào xe địch thì súng nâng lên tháp pháo, nơi có kính ngắm */
  mgKinh(t, p) { for (const x of this.xe) if (x.song && !x.vang && !x.X.trum && x.doi !== t.doi && Math.hypot(x.x - p.x, x.z - p.z) < 5 && Math.abs(p.y - x.y) < 5) return { x: x.x, y: x.y + x.h.thapO[1] + x.h.tc * .55, z: x.z }; return null; },
  /* lính địch gần hướng ngắm: súng bám vào người */
  mgNguoi(t, p) { if (!this.linh.length) return null; this.goc3(t); d.set(p.x - a.x, p.y - a.y, p.z - a.z).normalize(); let k = null, g0 = .035; for (const l of this.linh) { if (!l.song || l.xe || l.vang || l.doi === t.doi || this.t > l.thay[t.doi]) continue; c.set(l.x - a.x, l.y + [1.05, .7, .22][l.tu] - a.y, l.z - a.z); if (c.length() > 170) continue; const g = d.angleTo(c); if (g < g0) { g0 = g; k = { x: a.x + c.x, y: a.y + c.y, z: a.z + c.z }; } } return k; },
  voKinh(b, a) { const x = this.lay(b); if (!x?.song) return; x.hu[3] = 20; x.kinhV = 0; this.bao('voKinh', x, this.ai(a)); },
  buocMg(dt) { if (this.chu) for (const x of this.xe) if (x.kinhV > 0) x.kinhV = Math.max(0, x.kinhV - dt * 1.5); for (const t of this.xe) { if (t.vang || t.X.tinh || t.X.tai) continue; t.mgNong ??= 0; if (this.cuaToi(t)) { const ban = t.song && t.mgBan && t.mgDich && !t.mgKhoa && !(t.te > 0) && this.nghiDau <= 0; if (ban) { const p = this.mgTruc(t, t.mgDich) || (t.ng ? this.mgNguoi(t, t.mgDich) : null) || !t.mgNg && this.mgKinh(t, t.mgDich) || t.mgDich; t.mg = [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1)]; t.mgNong = Math.min(1, t.mgNong + dt / MG.nong); if (t.mgNong >= 1) t.mgKhoa = true; } else { t.mg = null; t.mgNong = Math.max(0, t.mgNong - dt / MG.nguoi); if (t.mgNong <= 0) t.mgKhoa = false; } } else if (!t.song || (t.net?.tuoi ?? 9) > 1) t.mg = null;
      if (!t.mg) continue; t.mgLuc = Math.min(.2, (t.mgLuc || 0) + dt); if (t.mgLuc >= .1) { t.mgLuc -= .1; this.vienMg(t); } } },
  vienMg(t) { const n = t.mgSo = (t.mgSo || 0) + 1; this.goc3(t); d.set(...t.mg).sub(a); const xa = d.length() || 1; d.divideScalar(xa); const s = .005 + (t.mgNong || 0) * .006; d.x += r() * s; d.y += r() * s; d.z += r() * s; d.normalize(); const p0 = a.clone(), h = d.clone(); b.copy(a).addScaledVector(d, TAM); const e = b.clone(), x = this.trungXe(p0, e, t), g = D.tia(p0, e, true); let k = 1, loai = 'xa'; if (g) { k = g.t; loai = g.o ? 'vat' : 'dat'; } if (x && x.t < k) { k = x.t; loai = 'xe'; } const cg = this.xc.length ? this.trungCg(p0, e) : null; if (cg && cg.t < k) { k = cg.t; loai = 'co'; }
    const ng = this.linh.length ? this.trungLinh(p0, e, null, t.ng ? undefined : 1 - t.doi) : null; if (ng && ng.t < k) { k = ng.t; loai = 'nguoi'; if (this.chu) this.quyetLinh({ a: t.id, b: ng.l.id, st: Math.round((t.ng ? 28 : 13) * (ng.dau ? 1.8 : 1)), vi: 'mg' }); }
    if (loai === 'co' && this.chu) this.banCg(cg, t, 'x12', t.ng ? 40 : 18);
    if (this.bay.length) { const q = this.trungTruc(p0, h, k * TAM, t.doi, 3); if (q) { k = q.u / TAM; loai = 'truc'; if (this.chu) this.banTruc(q.q.i, t.ng ? 8 : .6, t.id); } }
    const p = p0.clone().addScaledVector(h, k * TAM); this.bao('mg', t, p0.addScaledVector(h, .9), p, h, loai === 'co' ? 'xe' : loai, n);
    if (loai === 'xe') { const u = x.xe; if (u.song && u.doi !== t.doi) { if (this.cuaToi(u) && u.tan < 3.4) u.tan += .3; u.thay[t.doi] = Math.max(u.thay[t.doi], this.t + 2); if (this.chu && !u.X.trum && x.vung === 'thap' && !(u.hu[3] > 0) && (u.kinhV = (u.kinhV || 0) + 1) >= MG.kinh) { this.voKinh(u.id, t.id); this.bao('gui', { k: 'voKinh', b: u.id, a: t.id }); } } }
    if (!this.chu) return; if (loai === 'vat' && g.o.ben && !g.o.sap && n % 2 === 0 && (g.o.benM || g.o.ben) <= 130) this.banVat(g.o, 14, Math.atan2(h.x, h.z), t.id);
    if (loai === 'dat' || loai === 'vat') for (const m of this.min) if (m.doi !== t.doi && Math.hypot(m.x - p.x, m.z - p.z) < 1.8) { this.noMin(m.id); this.bao('gui', { k: 'noMin', i: m.id }); break; } },
};
