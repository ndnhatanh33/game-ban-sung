// Mức hình ảnh và ảnh vật liệu.
import * as THREE from 'three'; import { cd } from './nen.js';
export const THAP = cd.hinh === 'muot', CAO = cd.hinh === 'dep' || cd.hinh === 'rat', RAT = cd.hinh === 'rat';
const ld = new THREE.TextureLoader(), T = 'assets/t/', kho = {};
export const anh = (n, mau = true, lap = true) => kho[n] ||= new Promise((ok, no) => ld.load(T + n + '.webp', t => { if (mau) t.colorSpace = THREE.SRGBColorSpace; if (lap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = CAO ? 8 : 4; ok(t); }, undefined, () => no(new Error('Không tải được ' + n))));
export const HINH = {};
/* ánh lửa hắt lên mặt đất và cỏ: 4 nguồn, mỗi nguồn x, z, bán kính, độ sáng */
export const LUA_DAT = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) }, GL_LUA = 'uniform vec4 luaDat[4]; vec3 anhLua(vec2 p){ float s=0.; for(int i=0;i<4;i++){ vec4 k=luaDat[i]; vec2 e=(p-k.xy)/k.z; float g=max(0.,1.-dot(e,e)); s+=g*g*g*k.w; } return vec3(1.,.36,.09)*s; }\n';
export async function taiAnh(tien) { const M = ['co', 'dat', 'bun', 'da', 'ngoi', 'tuong', 'thep', 'la'], N = ['co_n', 'dat_n', 'da_n', 'ngoi_n', 'tuong_n', 'thep_n']; let x = 0; await Promise.all([...M.map(n => [n, true]), ...N.map(n => [n, false])].map(async ([n, m]) => { HINH[n] = await anh(n, m, n !== 'la'); tien(++x / 15); }).concat(anh(CAO ? 'no' : 'no_nho', false, false).then(t => { t.anisotropy = 1; HINH.no = t; tien(++x / 15); }))); }
/* ghép nhiều hình cùng vật liệu; mỗi đỉnh có màu */
export function gop(ds) { let n = 0, m = 0; for (const g of ds) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3).fill(1), I = new Uint32Array(m); let a = 0, b = 0;
  for (const g of ds) { const k = g.attributes.position.count; P.set(g.attributes.position.array, a * 3); N.set(g.attributes.normal.array, a * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, a * 2); if (g.attributes.color) C.set(g.attributes.color.array, a * 3); if (g.index) for (let i = 0; i < g.index.count; i++) I[b++] = g.index.array[i] + a; else for (let i = 0; i < k; i++) I[b++] = i + a; a += k; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.BufferAttribute(U, 2)); o.setAttribute('color', new THREE.BufferAttribute(C, 3)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o; }
const c0 = new THREE.Color();
export function to(g, mau) { c0.set(mau); const n = g.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set([c0.r, c0.g, c0.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }
/* trải ảnh theo mặt chiếu hộp, u = mét / t */
export function uvHop(g, t = 1) { g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position.array, n = P.length / 3, U = new Float32Array(n * 2); for (let i = 0; i < n; i += 3) { const a = i * 3, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2], x = Math.abs(uy * vz - uz * vy), y = Math.abs(uz * vx - ux * vz), z = Math.abs(ux * vy - uy * vx); for (let k = 0; k < 3; k++) { const q = a + k * 3; U.set(y >= x && y >= z ? [P[q] / t, P[q + 2] / t] : x > z ? [P[q + 2] / t, P[q + 1] / t] : [P[q] / t, P[q + 1] / t], (i + k) * 2); } } g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return g; }
