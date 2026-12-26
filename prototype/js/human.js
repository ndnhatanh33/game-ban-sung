// Nạp người và zombie có xương (dựng từ ảnh trên cơ thể MakeHuman CC0, xem tools/). API giống lớp Body cũ.
import * as THREE from 'three';
import { vl, THAP, KHUC } from './hinh.js';
import { chep } from './sang.js';
import { Motion } from './models.js';
const DIR = 'assets/nv/', TL = new THREE.TextureLoader(), sets = {};
// điện thoại: thu ảnh của zombie còn một nửa cạnh để đỡ tốn bộ nhớ đồ hoạ
const gon = THAP, chinh = /^(nam|han|khoa|minh)_/;
const nho = (t, u) => { if (!gon || chinh.test(u) || t.image.width < 1000) return; const c = document.createElement('canvas'); c.width = t.image.width >> 1; c.height = t.image.height >> 1; c.getContext('2d').drawImage(t.image, 0, 0, c.width, c.height); t.image = c; };
const tex = (u, srgb) => new Promise((ok, no) => TL.load(DIR + u, t => { nho(t, u); t.flipY = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, () => no(new Error(u))));
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const rim = m => { const cu = m.onBeforeCompile; m.customProgramCacheKey = () => 'nguoi-vien'; m.onBeforeCompile = (s, r) => { cu.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += (diffuseColor.rgb*.5+vec3(.012,.018,.02))*pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.)*.35;\n#include <opaque_fragment>'); }; return m; };
// Tách bàn chân khỏi cẳng chân: thêm hai xương cổ chân, trọng số chuyển dần quanh mắt cá
function chan(g, i) {
  const P = g.attributes.position.array, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, B = i.bones; if (!B.includes('Rft')) { B.push('Rft', 'Lft'); for (const k of ['R', 'L']) { const s = B.indexOf(k + 'sn'), c = i.piv[k + 'sn'][1] * .19; let x = 0, z = 0, n = 0; for (let v = 0; v < P.length / 3; v++) if (I[v * 4] === s && Math.abs(P[v * 3 + 1] - c) < .035) { x += P[v * 3]; z += P[v * 3 + 2]; n++; } i.piv[k + 'ft'] = n ? [x / n, c, z / n] : [i.piv[k + 'sn'][0], c, 0]; } }
  for (const k of ['R', 'L']) { const s = B.indexOf(k + 'sn'), f = B.indexOf(k + 'ft'), y = i.piv[k + 'ft'][1]; for (let v = 0; v < P.length / 3; v++) for (let j = 0; j < 4; j++) { const q = v * 4 + j; if (I[q] !== s || !W[q]) continue; let a = (y + .03 - P[v * 3 + 1]) / .06; a = Math.max(0, Math.min(1, a)); a = a * a * (3 - 2 * a); if (a > .98) I[q] = f; else if (a > .02) for (let e = 0; e < 4; e++) if (!W[v * 4 + e]) { const t = Math.round(W[q] * a); W[v * 4 + e] = t; I[v * 4 + e] = f; W[q] -= t; break; } } }
}
function geom(d, info) {
  const g = new THREE.BufferGeometry(), q = new Uint16Array(bytes(d.pos)), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = d.lo[i % 3] + q[i] / 65535 * (d.hi[i % 3] - d.lo[i % 3]);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(d.nor)), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bytes(d.uv)), 2, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bytes(d.si)), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(bytes(d.sw)), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(THAP && d.idxl || d.idx)), 1)); if (info) chan(g, info); return g;
}
const HK = new Set(['nu:bac', 'bo:bun']); // biến thể có ảnh tóc riêng
// list: ['vp', 'vp:a'] nghĩa là nhân vật vp và bản đổi màu a của nó
export async function loadHumans(list, tick = () => {}) {
  const base = [...new Set(list.map(n => n.split(':')[0]))];
  await Promise.all(base.map(async n => {
    const [j, c, r, b, e] = await Promise.all([fetch(DIR + n + '.json').then(r => { if (!r.ok) throw new Error(n); return r.json(); }), tex(n + '_c.jpg', true), tex(n + '_r.jpg'), tex(n + '_n.jpg'), tex(n + '_e.jpg', true)]);
    const mk = map => rim(vl({ map, color: 0xb4b4b4, roughnessMap: r, normalMap: b, roughness: 1, side: THREE.DoubleSide }, 'nguoi'));
    sets[n] = { info: j.info, main: geom(j.main, j.info), misc: geom(j.misc, j.info), mat: mk(c), eye: vl({ map: e, roughness: .3, emissive: j.info.z ? 0xffffff : 0, emissiveMap: j.info.z ? e : null, emissiveIntensity: .05 }) };
    if (j.hair) { sets[n].hair = geom(j.hair); sets[n].hmat = vl({ map: await tex(n + '_h.webp', true), color: 0xb4b4b4, roughness: .7, alphaTest: .1, transparent: true, side: THREE.DoubleSide }, 'nguoi'); }
    await Promise.all(list.filter(q => q.startsWith(n + ':')).map(async q => { const k = q.split(':')[1]; sets[q] = { ...sets[n], mat: mk(await tex(`${n}_c_${k}.jpg`, true)), la: k === 'la' }; if (HK.has(q)) { sets[q].hmat = chep(sets[n].hmat); sets[q].hmat.map = await tex(`${n}_h_${k}.webp`, true); } })); tick();
  }));
}
const PAR = { spine: 'hips', head: 'spine', Rua: 'spine', Lua: 'spine', Rfa: 'Rua', Lfa: 'Lua', Rth: 'hips', Lth: 'hips', Rsn: 'Rth', Lsn: 'Lth', Rft: 'Rsn', Lft: 'Lsn' };
function armsOnly(s) { // chỉ giữ hai cánh tay cho góc nhìn thứ nhất
  if (s.arms) return s.arms; const g = s.main.clone(), I = g.index.array, si = g.attributes.skinIndex.array, w = g.attributes.skinWeight.array, ok = new Set(['Rua', 'Rfa', 'Lua', 'Lfa'].map(b => s.info.bones.indexOf(b))), arm = v => { let a = 0; for (let k = 0; k < 4; k++) if (ok.has(si[v * 4 + k])) a += w[v * 4 + k]; return a > 150; }, out = [];
  for (let i = 0; i < I.length; i += 3) if (arm(I[i]) && arm(I[i + 1]) && arm(I[i + 2])) out.push(I[i], I[i + 1], I[i + 2]); g.setIndex(out); return s.arms = g;
}
// Nón lá cho ông áo chàm
let nonGeo, nonMat;
function nonLa() {
  if (!nonGeo) { nonGeo = new THREE.ConeGeometry(.235, .165, 28, 1, true); const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#a8946a'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 128; i++) { g.fillStyle = `rgba(${i % 2 ? '60,45,25' : '225,208,165'},${.08 + Math.random() * .22})`; g.fillRect(i * 2, 0, 1 + Math.random(), 64); } g.fillStyle = 'rgba(70,52,30,.55)'; for (let i = 1; i < 8; i++) g.fillRect(0, i * 8, 256, 1); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; nonMat = vl({ map: t, color: 0x9a9a9a, roughness: .85, side: THREE.DoubleSide }); }
  const m = new THREE.Mesh(nonGeo, nonMat); m.castShadow = true; return m;
}
// Kính của Minh: gọng là ống mảnh, tròng là tấm trong mờ
function glasses(i, o) {
  const g = new THREE.Group(), gm = vl({ color: 0x4a4642, metalness: .8, roughness: .35 }), lens = vl({ color: 0xbfd4dc, transparent: true, opacity: .1, roughness: .05, metalness: .3, side: THREE.DoubleSide, depthWrite: false });
  i.kinh.forEach((q, k) => { const p = q.map(v => new THREE.Vector3(v[0] - o[0], v[1] - o[1], v[2] - o[2])), c = new THREE.CatmullRomCurve3(k < 2 ? p.slice(0, -1) : p, k < 2, 'catmullrom', .25); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, k < 2 ? 40 : 16, .0008, 5, k < 2), gm)); if (k < 2) { const f = new THREE.BufferGeometry().setFromPoints(p.slice(0, -1)); f.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 7]); f.computeVertexNormals(); g.add(new THREE.Mesh(f, lens)); } });
  return g;
}
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), el = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
export class Rig extends Motion {
  constructor(name, { arms = false } = {}) {
    super(); const s = this.set = sets[name], pv = s.info.piv, B = {}; this.name = name; this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.root.add(this.tilt);
    const list = s.info.bones.map(n => { const b = B[n] = new THREE.Bone(); b.name = n; b.rotation.order = /th|sn/.test(n) ? 'XYZ' : 'YXZ'; return b; });
    for (const n of s.info.bones) { const p = pv[n], q = PAR[n] ? pv[PAR[n]] : [0, 0, 0]; B[n].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); (PAR[n] ? B[PAR[n]] : this.tilt).add(B[n]); }
    this.root.updateMatrixWorld(true); const sk = new THREE.Skeleton(list), add = (g, m) => { const k = new THREE.SkinnedMesh(g, m); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; this.tilt.add(k); k.bind(sk, k.matrixWorld); return k; };
    if (arms) add(armsOnly(s), s.mat); else { add(s.main, s.mat); add(s.misc, s.eye).castShadow = false; if (s.hair) add(s.hair, s.hmat); if (s.info.kinh) B.head.add(glasses(s.info, pv.head)); if (s.la) { const m = nonLa(); m.position.set(0, s.info.eye + .112 - pv.head[1], .012 - pv.head[2]); m.rotation.x = .1; B.head.add(m); } }
    this.hips = B.hips; this.spine = B.spine; this.head = B.head; this.R = { ua: B.Rua, fa: B.Rfa, th: B.Rth, sn: B.Rsn, ft: B.Rft }; this.L = { ua: B.Lua, fa: B.Lfa, th: B.Lth, sn: B.Lsn, ft: B.Lft }; this.hy = pv.hips[1]; this.phase = Math.random() * 6; this.dai = [pv.hips[1] - pv.Rsn[1], pv.Rsn[1] - pv.Rft[1], pv.Rft[1]];
    const w = s.info.wr; this.R.wr = new THREE.Vector3(w[0] - pv.Rfa[0], w[1] - pv.Rfa[1], w[2] - pv.Rfa[2]); this.L.wr = this.R.wr.clone(); this.L.wr.x *= -1;
  }
  // Đưa cổ tay tới điểm t (toạ độ của khúc lưng): tính khuỷu tay theo hai khúc xương
  reach(k, t, pole, roll = 0) {
    const a = this[k], S = a.ua.position, A = a.fa.position.length(), C = a.wr.length(); v1.copy(t).sub(S); let d = v1.length(); v1.divideScalar(d); d = Math.min(d, (A + C) * .995);
    const x = (A * A - C * C + d * d) / (2 * d), h = Math.sqrt(Math.max(0, A * A - x * x)); v2.copy(pole).addScaledVector(v1, -pole.dot(v1)).normalize(); el.copy(v1).multiplyScalar(x).addScaledVector(v2, h);
    a.ua.quaternion.setFromUnitVectors(v3.copy(a.fa.position).normalize(), v2.copy(el).normalize()); v1.multiplyScalar(d).sub(el).normalize().applyQuaternion(q1.copy(a.ua.quaternion).invert());
    a.fa.quaternion.setFromUnitVectors(v3.copy(a.wr).normalize(), v1); if (roll) a.fa.quaternion.multiply(q2.setFromAxisAngle(v3, roll));
  }
  hold(gun, off, rl = 0) { // hai tay ôm súng; off: gốc của khúc lưng trong hệ toạ độ chứa súng
    const G = gun.userData.grip || GRIP; v0.set(...G.R).applyQuaternion(gun.quaternion).add(gun.position).sub(off); this.reach('R', v0, PR, G.rr);
    v0.set(G.L[0], G.L[1] - rl * .14, G.L[2] + rl * .1).applyQuaternion(gun.quaternion).add(gun.position).sub(off); this.reach('L', v0, PL, G.lr);
  }
  aim(speed, dt, pitch, t, o = {}) { super.aim(speed, dt, pitch, t, o); if (this.gun) { const g = this.gun; const gx = g.userData.goc ||= [g.position.clone(), g.rotation.clone()]; const s = Math.sin(Math.PI * 2 * this.pha) * this.lac, c = Math.cos(Math.PI * 4 * this.pha) * this.lac; g.position.copy(gx[0]); g.position.x += s * .014; g.position.y -= c * .012; g.rotation.copy(gx[1]); g.rotation.z += s * .05; g.rotation.x += c * .02 + this.nga; } if (this.gun) this.hold(this.gun, ZERO, o.reload ? .6 + Math.sin(t * 7) * .4 : 0); }
}
const v0 = new THREE.Vector3(), ZERO = new THREE.Vector3(), PR = new THREE.Vector3(.75, -1, .2), PL = new THREE.Vector3(-.6, -1, .1), GRIP = { R: [.02, -.1, .185], L: [-.045, -.085, -.12], rr: 0, lr: 0 };
