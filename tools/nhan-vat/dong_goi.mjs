// Giảm tam giác và lượng tử hoá nhân vật cho nhẹ. Dùng: node dong_goi.mjs <thư mục vào> <thư mục ra>   (cần: npm i meshoptimizer)
import fs from 'fs'; import { MeshoptSimplifier as S } from 'meshoptimizer'; await S.ready;
const [, , IN, OUT] = process.argv; fs.mkdirSync(OUT, { recursive: true });
const dec = (s, T) => { const b = Buffer.from(s, 'base64'); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, enc = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
for (const f of fs.readdirSync(IN).filter(f => f.endsWith('.json'))) {
  const j = JSON.parse(fs.readFileSync(`${IN}/${f}`)), out = { info: j.info }, want = j.info.tris;
  for (const k of ['main', 'misc', 'hair']) { const m = j[k]; if (!m) continue; const pos = dec(m.pos, Float32Array), nor = dec(m.nor, Float32Array), uv = dec(m.uv, Float32Array), si = dec(m.si, Uint8Array), sw = dec(m.sw, Float32Array); let idx = dec(m.idx, Uint32Array);
    const n = pos.length / 3; if (k !== 'hair') { // mặt và bàn tay giữ chi tiết hơn: phóng to vị trí ảo ở vùng đầu khi tính sai số
      const p2 = pos.slice(); for (let i = 0; i < n; i++) if (pos[i * 3 + 1] > j.info.eye - .11) for (let c = 0; c < 3; c++) p2[i * 3 + c] = j.info.hc[c] + (pos[i * 3 + c] - j.info.hc[c]) * 1; const a = new Float32Array(n * 5); for (let i = 0; i < n; i++) { a.set(nor.subarray(i * 3, i * 3 + 3), i * 5); a.set(uv.subarray(i * 2, i * 2 + 2), i * 5 + 3); }
      const head = [], rest = []; for (let i = 0; i < idx.length; i += 3) (pos[idx[i] * 3 + 1] > j.info.eye - .13 ? head : rest).push(idx[i], idx[i + 1], idx[i + 2]);
      const go = (l, t) => S.simplifyWithAttributes(new Uint32Array(l), p2, 3, a, 5, [.4, .4, .4, .6, .6], null, Math.floor(t) * 3, .05, ['LockBorder'])[0];
      idx = k === 'main' ? new Uint32Array([...go(head, want * .42), ...go(rest, want * .58)]) : idx; }
    const map = new Map(), ni = new Uint16Array(idx.length); idx.forEach((v, i) => { if (!map.has(v)) map.set(v, map.size); ni[i] = map.get(v); }); const c = map.size, P = new Uint16Array(c * 3), N = new Int8Array(c * 3), U = new Uint16Array(c * 2), I = new Uint8Array(c * 4), Wt = new Uint8Array(c * 4), lo = [9, 9, 9], hi = [-9, -9, -9];
    for (const v of map.keys()) for (let q = 0; q < 3; q++) { lo[q] = Math.min(lo[q], pos[v * 3 + q]); hi[q] = Math.max(hi[q], pos[v * 3 + q]); }
    for (const [v, i] of map) { for (let q = 0; q < 3; q++) { P[i * 3 + q] = Math.round((pos[v * 3 + q] - lo[q]) / (hi[q] - lo[q]) * 65535); N[i * 3 + q] = Math.round(nor[v * 3 + q] * 127); } for (let q = 0; q < 2; q++) U[i * 2 + q] = Math.round(Math.min(1, Math.max(0, uv[v * 2 + q])) * 65535); let s = 0; for (let q = 0; q < 4; q++) { I[i * 4 + q] = si[v * 4 + q]; s += Wt[i * 4 + q] = Math.round(sw[v * 4 + q] * 255); } Wt[i * 4] += 255 - s; }
    out[k] = { lo, hi, pos: enc(P), nor: enc(N), uv: enc(U), si: enc(I), sw: enc(Wt), idx: enc(ni) }; console.log(f, k, dec(m.idx, Uint32Array).length / 3, '->', ni.length / 3); }
  fs.writeFileSync(`${OUT}/${f}`, JSON.stringify(out)); for (const g of fs.readdirSync(IN)) if (g.startsWith(f.replace('.json', '_')) && /\.(jpg|webp)$/.test(g)) fs.copyFileSync(`${IN}/${g}`, `${OUT}/${g}`);
}
