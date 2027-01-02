// Trí nhớ của bot: hết thấy địch thì chỉ còn nhớ chỗ thấy lần cuối, tới đó lục soát; nghe súng nổ thì đoán được áng chừng.
import { D, CAN } from './dia.js'; import { kep } from './nen.js';
const xa = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), lech = k => (Math.random() * 2 - 1) * k;
export const luatNho = {
  buocNho() { const t = this.t; if (this.nhoLuc > t && this.nhoLuc < t + 1) return; this.nhoLuc = t + .3; const N = this.nho ||= [new Map(), new Map()], gap = this.gapLuc ||= [t, t]; for (const doi of [0, 1]) { const m = N[doi], minh = [...this.xe, ...this.linh].filter(x => x.doi === doi && x.song && !x.vang && !x.xe); let gan = null, d0 = 1e9;
      for (const e of [...this.xe, ...this.linh]) { if (e.doi === doi) continue; if (!e.song || e.vang || e.xe) { m.delete(e.id); continue; } const o = m.get(e.id); if (e.thay[doi] > t) { m.set(e.id, { x: e.x, z: e.z, t, thay: 1 }); gap[doi] = t; continue; } if (o) o.thay = 0;
        /* nghe tiếng súng: lính nghe trong 130 m, pháo tăng 230 m; càng xa đoán càng lệch */ const tam = e.linh ? 130 : 230; if (t - e.banLuc < .6 && (!o || t - o.t > 3)) { let g = 1e9; for (const x of minh) g = Math.min(g, xa(x, e)); if (g < tam) { m.set(e.id, { x: e.x + lech(3 + g * .12), z: e.z + lech(3 + g * .12), t, thay: 0 }); gap[doi] = Math.max(gap[doi], t - 15); } }
        if (minh.length) { const q = xa(minh[0], e); if (q < d0 && !e.X?.tinh) { d0 = q; gan = e; } } }
      for (const [id, o] of m) if (t - o.t > 50 || (o.den && t - o.den > 13)) m.delete(id);
      /* lâu quá không ai chạm trán: trinh sát báo về một khu vực, trận khỏi đứng hình */ if (!m.size && gan && t > 60 && t - gap[doi] > 30) { m.set(gan.id, { x: kep(gan.x + lech(32), -215, 215), z: kep(gan.z + lech(32), -215, 215), t, thay: 0 }); gap[doi] = t - 8; } } },
  /* chỗ nên tới để tìm địch: gần và mới thì ưu tiên. i: số thứ tự, để cả tổ tỏa ra lục soát chứ không dồn một điểm */
  noiNho(l, i, rong = 1) { const m = this.nho?.[l.doi]; if (!m?.size) return null; let k = null, d0 = 1e9; for (const o of m.values()) { const q = xa(o, l) + (this.t - o.t) * 1.6 + (o.den ? 25 : 0); if (q < d0) { d0 = q; k = o; } } if (!k.thay && xa(k, l) < 15 * rong) k.den ||= this.t; const a = i * 2.4 + (k.den ? (this.t - k.den) * .3 : 0), R = (k.thay ? 0 : k.den ? 6 + (i % 4) * 4 : (i % 4) * 2.5) * rong, x = kep(k.x + Math.cos(a) * R, -225, 225), z = kep(k.z + Math.sin(a) * R, -225, 225); return D.cao(x, z) < D.nuoc - .6 ? [k.x, k.z] : [x, z]; },
  /* chưa biết địch ở đâu: đi tuần dần về phía địch, mỗi người một hướng */
  tuanTra(l, i) { if (this.cau.kieu === 'thu') return [0, CAN[1 - l.doi][1]]; const s = l.doi ? -1 : 1, n = Math.floor(this.t / 24); return [((i * 3 + n * 2) % 7 - 3) * 30, s * (-15 + ((i + n) % 5) * 38)]; },
};
