// Thêm danh sách tam giác rút gọn (idxl) cho điện thoại vào model đã đóng gói. Dùng: node lod.mjs <thư mục assets>   (cần: npm i meshoptimizer)
import fs from 'fs'; import { MeshoptSimplifier as S } from 'meshoptimizer'; await S.ready;
const A = process.argv[2], dec = (s, T) => { const b = Buffer.from(s, 'base64'); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, enc = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const rut = (idx, pos, at, st, w, t, e, khoa) => S.simplifyWithAttributes(new Uint32Array(idx), pos, 3, at, st, w, null, Math.floor(t) * 3, e, khoa)[0];
for (const f of fs.readdirSync(A + '/nv').filter(f => f.endsWith('.json'))) {
  const p = `${A}/nv/${f}`, j = JSON.parse(fs.readFileSync(p)), chinh = /^(nam|han|khoa|minh)\./.test(f);
  for (const k of ['main', 'hair']) { const m = j[k]; if (!m) continue; const q = dec(m.pos, Uint16Array), n = q.length / 3, P = new Float32Array(q.length), N = dec(m.nor, Int8Array), U = dec(m.uv, Uint16Array), at = new Float32Array(n * 5), idx = dec(m.idx, Uint16Array);
    for (let i = 0; i < q.length; i++) P[i] = m.lo[i % 3] + q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3]); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) at[i * 5 + c] = N[i * 3 + c] / 127; at[i * 5 + 3] = U[i * 2] / 65535; at[i * 5 + 4] = U[i * 2 + 1] / 65535; }
    const dau = [], than = []; for (let i = 0; i < idx.length; i += 3) (P[idx[i] * 3 + 1] > j.info.eye - .13 ? dau : than).push(idx[i], idx[i + 1], idx[i + 2]); const T = k === 'hair' ? idx.length / 3 * .5 : chinh ? 5200 : 3000;
    const r = k === 'hair' ? rut(idx, P, at, 5, [.3, .3, .3, .6, .6], T, .05, ['LockBorder']) : [...rut(dau, P, at, 5, [.4, .4, .4, .6, .6], T * .42, .05, ['LockBorder']), ...rut(than, P, at, 5, [.4, .4, .4, .6, .6], T * .58, .05, ['LockBorder'])];
    m.idxl = enc(new Uint16Array(r)); console.log(f, k, idx.length / 3, '->', r.length / 3); }
  fs.writeFileSync(p, JSON.stringify(j));
}
for (const [n, t] of [['exterior_aircon_unit', .22], ['covered_car', .35], ['trashbag', .4], ['plastic_monobloc_chair_01', .4], ['old_tyre', .4], ['service_pistol', .3], ['portable_generator', .4], ['power_box_01', .3], ['medical_box', .4]]) {
  const p = `${A}/m/${n}.json`, j = JSON.parse(fs.readFileSync(p)); for (const q of j.prims) { const P = dec(q.pos, Float32Array), N = dec(q.nor, Float32Array), U = dec(q.uv, Float32Array), idx = dec(q.idx, Uint32Array), c = P.length / 3, at = new Float32Array(c * 5); for (let i = 0; i < c; i++) { at.set(N.subarray(i * 3, i * 3 + 3), i * 5); at.set(U.subarray(i * 2, i * 2 + 2), i * 5 + 3); }
    const r = rut(idx, P, at, 5, [.2, .2, .2, .3, .3], idx.length / 3 * t, .12, []); q.idxl = enc(new Uint32Array(r)); console.log(n, idx.length / 3, '->', r.length / 3); } fs.writeFileSync(p, JSON.stringify(j));
}
