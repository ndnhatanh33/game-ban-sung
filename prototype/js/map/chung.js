// Thứ dùng chung cho màn 2 đến 5: cây vẽ bằng canvas, bầu trời theo màu sương, nhiễu, hàng rào.
import * as THREE from 'three';
const bam = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const nhieu = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (bam(i, j) * (1 - u) + bam(i + 1, j) * u) * (1 - v) + (bam(i, j + 1) * (1 - u) + bam(i + 1, j + 1) * u) * v; };
export const phong = (z, c, r) => { const t = Math.max(0, 1 - Math.abs(z - c) / r); return t * t * (3 - 2 * t); }; // chỗ phình ra quanh c
// Bầu trời: bỏ ánh cam và bóng nhà của thành phố, chân trời tan vào màu sương. them: đoạn GLSL sửa màu c theo hướng d
export const troiSuong = (mau, cao = .3, them = '') => { const c = new THREE.Color(mau), v = `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; return [['c+=vec3(.16,.055,.018)*exp(-h*6.)*(.35+.65*max(0.,-d.z))*(.6+.4*m);', them], ['if(d.y<k&&d.y>-.02)c*=.32;', `c=mix(${v},c,smoothstep(0.,${cao.toFixed(3)},d.y));`]]; };
const ghep = (K, ds) => K.mergeGeometries(ds.map(g => { g = g.index ? g.toNonIndexed() : g; for (const n in g.attributes) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); return g; }));
function trai(K, g, m, ds, nhan = 1) { // rải bản sao theo khúc đường để khúc khuất khỏi vẽ. ds: [x, y, z, cỡ, xoay, nghiêng]
  const khuc = {}; for (const d of ds) (khuc[Math.floor(d[2] / 30)] ||= []).push(d); const o = new THREE.Object3D();
  for (const k in khuc) { const im = new THREE.InstancedMesh(g, m, khuc[k].length); khuc[k].forEach(([x, y, z, s, ry = x * 7 + z, rz = 0], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.scale.setScalar(s * nhan); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color().setHSL(.3, .1, .62 + .3 * bam(x, z))); }); im.computeBoundingSphere(); im.castShadow = false; im.receiveShadow = false; im.userData.khuc = 1; K.scene.add(im); }
}
const go = (K, c) => K.vl({ color: c, roughness: .95 });
export function thong(K, ds) { // thông: ba tấm lá bắt chéo, cao 10 m ở cỡ 1
  const [c, g] = K.canvas(256, 512), r = K.R; g.clearRect(0, 0, 256, 512); g.lineCap = 'round'; g.strokeStyle = '#2b2119'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 512); g.lineTo(128, 18); g.stroke();
  for (let y = 10; y < 455; y += 7) { const w = 8 + (y / 455) ** .8 * 108 * (.72 + r() * .4); for (const s of [-1, 1]) { const L = w * (.7 + r() * .4), sa = L * (.22 + r() * .16); g.strokeStyle = '#241c14'; g.lineWidth = 2; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * L * .5, y + sa * .3, 128 + s * L, y + sa); g.stroke();
    for (let t = .08; t < 1; t += 5 / L) { const x = 128 + s * L * t, yy = y + sa * (t * t * .7 + t * .3), n = 6 + r() * 9 * (1 - t * .4), v = 26 + r() * 40; g.strokeStyle = `rgb(${v * .62 | 0},${v | 0},${v * .6 | 0})`; g.lineWidth = 1.7; for (const e of [-1, .3, 1]) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + s * n * .7, yy + e * n * .55 + n * .35); g.stroke(); } } } }
  const t = K.tex(c), m = K.vl({ map: t, alphaTest: .42, side: THREE.DoubleSide, roughness: .9 }), la = [0, 1, 2].map(k => new THREE.PlaneGeometry(5, 10).translate(0, 5, 0).rotateY(k * Math.PI / 3)); trai(K, ghep(K, la), m, ds); trai(K, new THREE.CylinderGeometry(.1, .2, 3, 6).translate(0, 1.4, 0), go(K, 0x2f251b), ds);
}
export function dua(K, ds) { // dừa: thân cong, tàu lá rũ, cao khoảng 7 m
  const [c, g] = K.canvas(128, 512), r = K.R; g.strokeStyle = '#4a4a26'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 508); g.stroke(); for (let y = 6; y < 500; y += 5) for (const s of [-1, 1]) { const w = 60 * Math.sin(Math.PI * Math.min(1, .16 + y / 560)) * (.85 + r() * .2), v = 44 + r() * 40; g.strokeStyle = `rgb(${v * .72 | 0},${v | 0},${v * .42 | 0})`; g.lineWidth = 3.4; g.beginPath(); g.moveTo(64, y); g.lineTo(64 + s * w, y + 22 + r() * 8); g.stroke(); }
  const la = []; for (let k = 0; k < 11; k++) { const p = new THREE.PlaneGeometry(1.15, 3.7, 2, 6), a = p.attributes.position, nga = .5 + (k % 3) * .38; for (let i = 0; i < a.count; i++) { const t = (1.85 - a.getY(i)) / 3.7, x = a.getX(i); a.setXYZ(i, x, Math.sin(1.15 - t * nga * 2.4) * t * 1.55 - Math.abs(x) * .45, t * 3.2 * Math.cos(t * nga * .55)); } p.computeVertexNormals(); p.rotateY(k * 2.4); la.push(p.translate(.85, 7, 0)); }
  trai(K, ghep(K, la), K.vl({ map: K.tex(c), alphaTest: .4, side: THREE.DoubleSide, roughness: .8 }), ds); const o = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -.4, 0), new THREE.Vector3(-.25, 3.6, 0), new THREE.Vector3(.85, 7.05, 0)); trai(K, new THREE.TubeGeometry(o, 7, .15, 7), go(K, 0x6a5c49), ds);
}
export function bui(K, ds) { // lau sậy, cỏ cao: hai tấm chéo
  const [c, g] = K.canvas(256, 256), r = K.R; g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = 40 + r() * 176, v = 50 + r() * 60, d = (r() - .5) * 90, h = 100 + r() * 140; g.strokeStyle = `rgb(${v * .85 | 0},${v * .92 | 0},${v * .52 | 0})`; g.lineWidth = 2 + r() * 2.4; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + d * .2, 256 - h * .6, x + d, 256 - h); g.stroke(); }
  trai(K, ghep(K, [0, 1].map(k => new THREE.PlaneGeometry(1.8, 1.3).translate(0, .62, 0).rotateY(k * 1.5))), K.vl({ map: K.tex(c), alphaTest: .4, side: THREE.DoubleSide, roughness: .9 }), ds);
}
// Vật tự sáng (đèn lồng, bóng đèn, ô cửa có điện)
export const sangRuc = (K, g, mau, k = 1) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(mau).multiplyScalar(k) })); m.receiveShadow = false; K.scene.add(m); return m; };
export const bong = (K, x, y, z, mau, i, r, co = .09, them = {}) => { const m = sangRuc(K, new THREE.SphereGeometry(co, 10, 8).translate(x, y, z), mau, 1.6); K.lamps.push({ x, y: y - .05, z, c: mau, i, r, mesh: m, ...them }); };
// Chặn mọi ô không nằm trong các mảng đi được (nước, mép bè). mang: [[x0, x1, z0, z1]] số nguyên
export function chanNgoai(K, mang, cao = .95) {
  const o = (x, z) => mang.some(m => x > m[0] && x < m[1] && z > m[2] && z < m[3]); let mo = new Map(); const xong = (k, z) => { const [a, b, z0] = mo.get(k); K.solid((a + b) / 2, (z0 + z) / 2, b - a, z - z0, cao); mo.delete(k); };
  for (let z = -166; z < 11; z++) { const nay = new Set(); if (z < 10) for (let x = -23; x < 23; x++) if (!o(x + .5, z + .5)) { const a = x; while (x < 23 && !o(x + .5, z + .5)) x++; nay.add(a + ',' + x); } for (const k of [...mo.keys()]) if (!nay.has(k)) xong(k, z); for (const k of nay) if (!mo.has(k)) { const [a, b] = k.split(',').map(Number); mo.set(k, [a, b, z]); } }
}
// Ghe gỗ miền Tây: thân cong, mũi sơn đỏ có mắt, mui vòm. Gốc ở giữa ghe, mũi quay về -z
export function ghe(K, x, z, ry, L = 8, W = 2.4, o = {}) {
  const { THREE } = K, m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, o.y ?? -.55, z), w = t => W / 2 * Math.pow(Math.sin(Math.PI * Math.min(.985, Math.max(.05, .06 + t * .9))), .55), cao = t => .55 + 1.05 * Math.pow(Math.abs(t - .5) * 2, 3), p = new THREE.Vector3(), diem = (a, b, c) => { p.set(a, b, c).applyMatrix4(m); return [p.x, p.y, p.z]; };
  for (const s of [-1, 1]) K.luoi('weathered_planks', 14, 3, (u, v) => { const a = w(u) * (.55 + .45 * v ** .6), y = -.3 + v * (cao(u) + .3); return [...diem(s * a, y, (u - .5) * L), u * L, v * 1.4]; }, { s: 1.6, c: o.c || 0x9a8468 });
  K.luoi('weathered_planks', 10, 1, (u, v) => { const t = .06 + u * .88; return [...diem((v - .5) * 2 * w(t) * .96, .3 + (cao(t) - .55) * .7, (t - .5) * L), t * L, v * W]; }, { s: 1.6, c: 0x8a7a66 });
  const vt = [[-1, 0], [1, 0]].map(([s]) => [K.part(K.prim.sph, 0xd8d2c2, [s * w(.1) * .97, .95, -.4 * L], [0, 0, 0], [.06, .17, .24]), K.part(K.prim.sph, 0x0c0c0c, [s * (w(.1) * .97 + .04), .95, -.4 * L], [0, 0, 0], [.04, .09, .12]), K.part(K.prim.box, 0x8f2418, [s * w(.05) * .8, 1.28, -.455 * L], [0, s * .5, 0], [.07, .36, 1])]).flat(); if (o.mat !== 0) K.place(vt, 'props', x, z, ry, o.y ?? -.55);
  if (o.mui !== 0) K.luoi('rusty_corrugated_iron', 8, 6, (u, v) => { const q = Math.PI * u, r = w(.5) * .98; return [...diem(-Math.cos(q) * r, .55 + Math.sin(q) * 1.45, (v - .42) * L * .5), u * 3.4, v * L * .5]; }, { s: 1.5, c: o.mc || 0xa8a294 });
}
