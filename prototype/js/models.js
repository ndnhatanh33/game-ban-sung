// Nhân vật, zombie và súng: dựng hoàn toàn bằng code, không dùng model có bản quyền.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { img, geo as real } from './assets.js';

const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
const col = new THREE.Color();

// Một khối: {g: geometry, c: màu, p: vị trí, r: xoay, s: tỉ lệ}
export function part(g, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  const geo = g.clone();
  geo.deleteAttribute('uv');
  tmpM.compose(new THREE.Vector3(...p), tmpQ.setFromEuler(tmpE.set(...r)), new THREE.Vector3(...s));
  geo.applyMatrix4(tmpM);
  col.set(c);
  const n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
const sph = new THREE.SphereGeometry(1, 14, 10), box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 12), cone = new THREE.ConeGeometry(1, 1, 10);
const caps = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
const taper = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 14, 3);
export const prim = { sph, box, cyl, cone, caps, taper };

// Vật liệu dùng chung, thêm viền sáng để nhân vật tách khỏi nền tối
export const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.02 });
bodyMat.onBeforeCompile = s => { // phủ vân bẩn chụp thật theo 3 trục để da và vải không trơn như nhựa
  s.uniforms.grime = { value: img.worn_mossy_plasterwall_c }; s.vertexShader = 'varying vec3 oP,oN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position;oN=abs(normal);');
  s.fragmentShader = 'uniform sampler2D grime;varying vec3 oP,oN;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec3 tw=oN/(oN.x+oN.y+oN.z);vec3 gr=texture2D(grime,oP.zy*2.3).rgb*tw.x+texture2D(grime,oP.xz*2.3).rgb*tw.y+texture2D(grime,oP.xy*2.3).rgb*tw.z;float gl=dot(gr,vec3(.333));diffuseColor.rgb*=.35+gl*1.7;');
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
    `outgoingLight += (diffuseColor.rgb*.25+vec3(.018,.026,.028))*pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.)*.75;
     #include <opaque_fragment>`);
};
export const gunMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.45 });
const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd98a });

const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function weather(geo, blood, seed) {
  const p = geo.attributes.position, c = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = 0.78 + 0.3 * hash(Math.round(x * 14), Math.round(y * 14) + seed, Math.round(z * 14));
    let r = c.getX(i) * d, g = c.getY(i) * d, b = c.getZ(i) * d;
    if (blood && hash(Math.round(x * 8) + seed, Math.round(y * 8), Math.round(z * 8)) < blood * (z < 0 ? 1.4 : 0.5)) {
      r = r * 0.3 + 0.06; g *= 0.16; b *= 0.15;
    }
    c.setXYZ(i, r, g, b);
  }
  return geo;
}

/* Mặt hướng về -z. Trả về geometry theo từng khớp để dùng lại cho nhiều cá thể. */
function buildSet(o) {
  const z = o.zombie, S = o.skin, sh = o.shirt, pa = o.pants, w = o.wide || 1, arm = o.sleeves ? sh : S;
  const f = (list, blood = o.blood || 0) => weather(mergeGeometries(list), blood, o.seed || 1);
  const torso = [
    part(taper(.2 * w, .155 * w, .4), sh, [0, .27, 0], [0, 0, 0], [1, 1, .64]),
    part(caps(.07, .285 * w), sh, [0, .45, 0], [0, 0, Math.PI / 2], [1, 1, 1.05]),
    part(sph, sh, [0, .33, -.045], [0, 0, 0], [.17 * w, .14, .1]),
    part(caps(.055, .09), S, [0, .54, .005]),
    part(taper(.158 * w, .165 * w, .13), pa, [0, .05, 0], [0, 0, 0], [1, 1, .72]),
    part(taper(.163 * w, .163 * w, .035), 0x17130f, [0, .105, 0], [0, 0, 0], [1, 1, .7]),
  ];
  if (o.belly) torso.push(part(sph, sh, [0, .2, -.06], [0, 0, 0], [.25, .24, .23]));
  if (o.vest) torso.push(
    part(taper(.212 * w, .178 * w, .35), o.vest, [0, .28, 0], [0, 0, 0], [1, 1, .74]), part(sph, o.vest, [0, .33, -.055], [0, 0, 0], [.178 * w, .15, .115]),
    part(box, 0x1b1c18, [-.09, .2, -.16], [0, 0, 0], [.08, .1, .04]),
    part(box, 0x1b1c18, [.01, .2, -.165], [0, 0, 0], [.08, .1, .04]),
    part(box, 0x1b1c18, [.11, .2, -.155], [0, 0, 0], [.08, .1, .04]));
  if (o.pack) torso.push(
    part(caps(.12, .16), o.pack, [0, .3, .17], [0, 0, 0], [1.15, 1, .72]),
    part(box, o.pack, [0, .19, .26], [0, 0, 0], [.18, .13, .06]),
    part(cyl, 0x8b7f62, [0, .53, .17], [0, 0, Math.PI / 2], [.05, .3, .05]),
    part(box, 0x23211c, [-.12, .36, -.11], [.15, 0, .05], [.035, .26, .03]),
    part(box, 0x23211c, [.12, .36, -.11], [.15, 0, -.05], [.035, .26, .03]));
  if (o.collar) torso.push(part(taper(.075, .095, .05), sh, [0, .515, 0]));
  if (o.scarf) torso.push(part(new THREE.TorusGeometry(.075, .035, 8, 14), o.scarf, [0, .53, -.01], [Math.PI / 2 - .2, 0, 0]));

  const dark = 0x0d0a08, H = o.hair;
  const head = [
    part(sph, S, [0, .13, .005], [0, 0, 0], [.092, .118, .108]),
    part(sph, S, [0, .062, -.028], [0, 0, 0], [.066, .055, .072]),
    part(cone, S, [0, .115, -.112], [-.5, 0, 0], [.017, .045, .02]),
    part(sph, S, [-.092, .12, .01], [0, 0, 0], [.014, .03, .02]),
    part(sph, S, [.092, .12, .01], [0, 0, 0], [.014, .03, .02]),
    part(sph, z ? 0x2a1512 : 0xe9e2d6, [-.036, .137, -.092], [0, 0, 0], [.018, .012, .012]),
    part(sph, z ? 0x2a1512 : 0xe9e2d6, [.036, .137, -.092], [0, 0, 0], [.018, .012, .012]),
  ];
  if (!z) head.push(
    part(sph, dark, [-.036, .137, -.102], [0, 0, 0], [.008, .009, .006]),
    part(sph, dark, [.036, .137, -.102], [0, 0, 0], [.008, .009, .006]),
    part(box, H, [-.037, .162, -.098], [0, 0, .08], [.036, .008, .012]),
    part(box, H, [.037, .162, -.098], [0, 0, -.08], [.036, .008, .012]),
    part(box, o.lips || 0x8a5146, [0, .066, -.1], [0, 0, 0], [.036, .009, .01]));
  else head.push(
    part(sph, 0x1d0504, [0, .055, -.083], [0, 0, 0], [.036, .03, .025]),
    part(box, 0xb9ad86, [0, .072, -.105], [0, 0, 0], [.045, .008, .006]),
    part(sph, 0x4a0c0a, [.05, .09, -.075], [0, 0, 0], [.03, .035, .02]));
  if (H !== undefined && !o.bald) head.push(
    part(sph, H, [0, .165, .022], [-.15, 0, 0], [.102, .1, .114]),
    part(sph, H, [0, .11, .05], [0, 0, 0], [.097, .1, .078]),
    part(sph, H, [-.03, .222, -.05], [.4, .3, .2], [.07, .025, .05]));
  if (o.ponytail) head.push(
    part(sph, o.ponytail, [0, .185, .125], [0, 0, 0], [.03, .03, .03]),
    part(caps(.035, .22), H, [0, .06, .165], [-.22, 0, 0]),
    part(cone, H, [0, -.09, .195], [Math.PI - .15, 0, 0], [.034, .12, .034]),
    part(caps(.014, .1), H, [-.085, .1, -.045]), part(caps(.014, .1), H, [.085, .1, -.045]));
  if (o.cap) head.push(
    part(new THREE.SphereGeometry(1, 14, 8, 0, 6.3, 0, 1.5), o.cap, [0, .165, .01], [0, 0, 0], [.112, .1, .122]),
    part(cyl, o.cap, [0, .175, -.12], [.12, 0, 0], [.075, .01, .075]));
  if (o.helmet) head.push(
    part(new THREE.SphereGeometry(1, 16, 10, 0, 6.3, 0, 1.75), o.helmet, [0, .15, .015], [0, 0, 0], [.13, .13, .14]),
    part(taper(.132, .135, .015), 0x15130f, [0, .135, .015], [0, 0, 0], [1, 1, 1.07]));
  if (o.non) head.push(part(cone, 0xb29a62, [0, .26, 0], [0, 0, 0], [.27, .17, .27])); // nón lá
  if (o.beard) head.push(part(sph, o.beard, [0, .045, -.045], [0, 0, 0], [.062, .042, .062]));
  if (o.glasses) head.push(
    part(new THREE.TorusGeometry(.024, .004, 6, 14), 0x111111, [-.037, .137, -.112]),
    part(new THREE.TorusGeometry(.024, .004, 6, 14), 0x111111, [.037, .137, -.112]));

  const mk = side => ({
    ua: f([part(caps(.052 * w, .2), sh, [0, -.13, 0])]),
    fa: f([part(caps(.043 * w, .18), arm, [0, -.11, 0]), part(sph, o.glove || S, [0, -.265, 0], [0, 0, 0], [.036, .055, .045]),
      ...(z ? [-1, 0, 1].map(i => part(caps(.009, .05), S, [i * .02, -.33, -.015], [.4, 0, 0])) : [])]),
    th: f([part(taper(.092 * w, .068, .44), pa, [0, -.2, 0]), ...(o.pad && side < 0 ? [part(box, 0x1b1c18, [-.085, -.16, 0], [0, 0, 0], [.03, .16, .1])] : [])]),
    sn: f([part(taper(.066, .046, .4), z && o.torn ? S : pa, [0, -.21, .004]), part(sph, pa, [0, -.01, 0], [0, 0, 0], [.067, .06, .067]),
      part(box, o.shoe || 0x1c1814, [0, -.425, -.045], [0, 0, 0], [.09, .075, .23]), part(sph, o.shoe || 0x1c1814, [0, -.425, -.15], [0, 0, 0], [.045, .037, .05])]),
  });
  return {
    torso: f(torso, (o.blood || 0) * 1.3), head: f(head, (o.blood || 0) * .7), L: mk(-1), R: mk(1),
    eyes: z ? mergeGeometries([part(sph, 0xffffff, [-.036, .137, -.1], [0, 0, 0], [.008, .007, .006]), part(sph, 0xffffff, [.036, .137, -.1], [0, 0, 0], [.008, .007, .006])]) : null,
  };
}

// Động tác dùng chung cho nhân vật dựng bằng khối và nhân vật có xương
export class Motion {
  hy = .92;
  legs(speed, dt, amp = 1) {
    this.phase += dt * (3.2 + speed * 1.55) * Math.min(1, speed * 2);
    const a = Math.min(1, speed / 4.5) * .85 * amp + (speed > .1 ? .18 : 0), p = this.phase;
    for (const [l, o] of [[this.L, 0], [this.R, Math.PI]]) {
      const s = Math.sin(p + o);
      l.th.rotation.x = s * a; l.sn.rotation.x = -Math.max(0, Math.cos(p + o)) * a * 1.5 - .06;
    }
    this.hips.position.y = this.hy - a * .045 + Math.abs(Math.cos(p)) * a * .05;
  }
  // Tư thế cầm súng
  aim(speed, dt, pitch, t, { reload = 0, crouch = 0, kick = 0 } = {}) {
    this.tilt.rotation.set(0, 0, 0); this.tilt.position.set(0, 0, 0);
    this.legs(speed, dt);
    if (crouch) { this.hips.position.y -= .34 * crouch; for (const l of [this.L, this.R]) { l.th.rotation.x += .95 * crouch; l.sn.rotation.x -= 1.5 * crouch; } }
    const br = Math.sin(t * 1.8) * .012;
    this.spine.rotation.set(-.1 + pitch * .55 - speed * .012 + br - crouch * .15, -.28, 0);
    this.head.rotation.set(pitch * .4 + .06, .28, 0);
    this.R.ua.rotation.set(.35, .1, .18); this.R.fa.rotation.set(1.42 + kick * .15, .5, 0);
    this.L.ua.rotation.set(.88 - reload * .5, -.12, -.12); this.L.fa.rotation.set(.75 + reload * .7, -.62, 0);
  }
  idle(t) {
    this.legs(0, 0); this.tilt.rotation.set(0, 0, 0); this.tilt.position.set(0, 0, 0);
    this.spine.rotation.set(Math.sin(t * 1.5) * .015, 0, 0); this.head.rotation.set(0, Math.sin(t * .4) * .25, 0);
  }
  downed(t) { // ngã, ngồi bệt chờ cứu
    this.hips.position.y = .2; this.tilt.rotation.set(0, 0, 0);
    this.spine.rotation.set(.35 + Math.sin(t * 2) * .03, -.2, 0); this.head.rotation.set(-.3, 0, 0);
    for (const [l, k] of [[this.L, 1], [this.R, .6]]) { l.th.rotation.x = 1.45 * k + .3; l.sn.rotation.x = -.5 / k * .6; }
    this.L.ua.rotation.set(-.7, 0, -.3); this.L.fa.rotation.set(.1, 0, 0); this.R.ua.rotation.set(1, 0, .1); this.R.fa.rotation.set(.5, .3, 0);
  }
  zombie(speed, dt, t, seed, attack, stagger) {
    this.legs(speed, dt, .9);
    const w = Math.sin(t * 1.3 + seed), run = Math.min(1, speed / 4);
    this.spine.rotation.set(-.22 - run * .3 + stagger * .7 + w * .05, w * .12, Math.sin(seed * 7) * .14 + w * .05);
    this.head.rotation.set(.2 + run * .25, Math.sin(seed * 3) * .3 * (1 - run), Math.sin(seed * 5) * .35 + Math.sin(t * 6 + seed) * .06);
    const up = .25 + run * 1.05, at = attack > 0 ? Math.sin(attack * Math.PI) * 1.1 : 0, s = Math.sin(this.phase) * .3;
    this.R.ua.rotation.set(up + s + at, .1, .12 + w * .05); this.L.ua.rotation.set(up * .85 - s + at * .8, -.1, -.12);
    this.R.fa.rotation.set(.45 + w * .15 + run * .2, .2, 0); this.L.fa.rotation.set(.65 - w * .15, -.2, 0);
  }
  limp(k, seed) { // chết: khớp buông dần
    const r = n => (hash(seed, n, 1) - .5) * 2, q = (g, x, y, z) => { g.rotation.x += (x - g.rotation.x) * k; g.rotation.y += (y - g.rotation.y) * k; g.rotation.z += (z - g.rotation.z) * k; };
    q(this.spine, r(1) * .25, r(2) * .4, r(3) * .25); q(this.head, r(4) * .6, r(5) * .8, r(6) * .4);
    q(this.R.ua, 1.2 + r(7) * 1.5, 0, 1 + r(8) * .6); q(this.L.ua, 1.2 + r(9) * 1.5, 0, -1 + r(10) * .6);
    q(this.R.fa, .4 + r(11) * .3, 0, 0); q(this.L.fa, .5 + r(12) * .4, 0, 0);
    q(this.R.th, .3 + r(13) * .4, 0, .18); q(this.L.th, .2 + r(14) * .4, 0, -.18); q(this.R.sn, -.5 + r(15) * .4, 0, 0); q(this.L.sn, -.3 + r(16) * .3, 0, 0);
  }
}

export class Body extends Motion {
  constructor(set, scale = 1) {
    super();
    const M = (g, mat = bodyMat) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; return m; };
    const G = (parent, x, y, zz, order) => { const g = new THREE.Group(); g.position.set(x, y, zz); if (order) g.rotation.order = order; parent.add(g); return g; };
    this.root = new THREE.Group(); this.root.scale.setScalar(scale); this.scale = scale;
    this.tilt = G(this.root, 0, 0, 0);
    this.hips = G(this.tilt, 0, .92, 0);
    this.spine = G(this.hips, 0, 0, 0, 'YXZ'); this.spine.add(M(set.torso));
    this.head = G(this.spine, 0, .565, 0, 'YXZ'); this.head.add(M(set.head));
    if (set.eyes) this.head.add(new THREE.Mesh(set.eyes, eyeMat));
    const limb = (k, sx) => {
      const ua = G(this.spine, .225 * sx, .455, 0, 'YXZ'); ua.add(M(set[k].ua));
      const fa = G(ua, 0, -.28, 0, 'YXZ'); fa.add(M(set[k].fa));
      const th = G(this.hips, .088 * sx, 0, 0); th.add(M(set[k].th));
      const sn = G(th, 0, -.42, 0); sn.add(M(set[k].sn));
      return { ua, fa, th, sn };
    };
    this.R = limb('R', 1); this.L = limb('L', -1);
    this.phase = Math.random() * 6;
  }
  setSet(set) {
    this.spine.children[0].geometry = set.torso; this.head.children[0].geometry = set.head;
    for (const k of 'LR') for (const j of ['ua', 'fa', 'th', 'sn']) this[k][j].children[0].geometry = set[k][j];
  }
}

export const survivorSets = {
  ban: buildSet({ skin: 0xc48f68, shirt: 0x34505a, pants: 0x3a3a35, hair: 0x14100d, vest: 0x4a4a37, sleeves: 1, glove: 0x1d1c1a, pad: 1, pack: 0x4b3a26, seed: 3 }),
  han: buildSet({ skin: 0xdcae88, shirt: 0xa8342c, pants: 0x2a3342, hair: 0x1b110c, ponytail: 0xd8a531, scarf: 0xd8b46a, pack: 0x37443a, lips: 0xa84a45, shoe: 0xb9b2a4, sleeves: 1, pad: 1, seed: 5, wide: .88 }),
  khoa: buildSet({ skin: 0xa8744e, shirt: 0xb7a88a, pants: 0x4b4231, hair: 0x15110e, cap: 0x2e4a37, beard: 0x1c1511, vest: 0x6a4d2a, seed: 8, wide: 1.1 }),
  minh: buildSet({ skin: 0xcb9871, shirt: 0x4c5a3a, pants: 0x262a2c, hair: 0x15110e, helmet: 0x5d6a45, glasses: 1, sleeves: 1, pack: 0x5a4f35, seed: 11 }),
};
const zs = [0x5f6a50, 0x6b6850, 0x525f52, 0x6d6049, 0x5a614c];
export const zombieSets = [
  { shirt: 0x9a9a8c, pants: 0x34363c, sleeves: 1 }, { shirt: 0x6b2f2a, pants: 0x3a3528, torn: 1 },
  { shirt: 0x3c5a6b, pants: 0x4d4637, cap: 0x7a3b22 }, { shirt: 0x9a7a35, pants: 0x2b2e33, belly: 1, bald: 1, wide: 1.12 },
  { shirt: 0x46603f, pants: 0x5a5344, non: 1, torn: 1 }, { shirt: 0x2f7065, pants: 0x222428, helmet: 0x7c2622, sleeves: 1 },
  { shirt: 0x77506b, pants: 0x3d3a44, ponytail: 0x883333, torn: 1 }, { shirt: 0xb8b2a0, pants: 0xaaa38e, bald: 1 },
].map(o => ({ ...o, shirt: new THREE.Color(o.shirt).lerp(new THREE.Color(0x3a372c), .5).getHex(), pants: new THREE.Color(o.pants).lerp(new THREE.Color(0x24211b), .4).getHex() })).map((o, i) => buildSet({ zombie: 1, skin: zs[i % 5], hair: 0x17130f, blood: .13, seed: 20 + i * 7, ...o }));
export const bruteSet = buildSet({ zombie: 1, skin: 0x8d6f62, shirt: 0x3e3a32, pants: 0x2a2723, bald: 1, wide: 1.75, belly: 1, blood: .14, torn: 1, seed: 77 });

// Tấm cắt theo hình nhìn ngang (z, y), vát cạnh để bắt sáng như kim loại thật
const slab = (pts, w, bv = .004) => {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))), g = new THREE.ExtrudeGeometry(sh, { depth: w - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 2, steps: 1 });
  g.translate(0, 0, -(w - bv * 2) / 2); g.rotateY(Math.PI / 2); return g.toNonIndexed();
};
const flat = l => mergeGeometries(l.map(g => g.index ? g.toNonIndexed() : g));
let rifleGeo;
export function makeRifle() { // súng trường ngắn kiểu quân dụng: thân hợp kim, ốp nhựa đen, ống ngắm chấm đỏ
  const st = 0x34373a, dk = 0x1b1d1f, pl = 0x24262a, wear = 0x55585a, tan = 0x6b5c44;
  rifleGeo ||= flat([
    part(slab([[-.09, .036], [.13, .036], [.135, .012], [.13, -.004], [-.09, -.004]], .04), st), // thân trên
    part(slab([[-.085, -.002], [.128, -.002], [.128, -.03], [.075, -.036], [.02, -.034], [-.02, -.052], [-.085, -.048]], .034), dk), // thân dưới
    ...[...Array(13)].map((_, i) => part(slab([[-.33 + i * .036, .038], [-.314 + i * .036, .038], [-.314 + i * .036, .048], [-.33 + i * .036, .048]], .021, .0015), dk)), // ray
    part(slab([[-.335, .032], [-.092, .034], [-.092, -.026], [-.335, -.02]], .05, .009), pl), // ốp tay
    ...[-1, 1].flatMap(k => [...Array(5)].map((_, i) => part(cyl, 0x08090a, [k * .0245, .006, -.3 + i * .043], [0, 0, Math.PI / 2], [.006, .004, .014]))),
    part(cyl, wear, [0, .008, -.4], [Math.PI / 2, 0, 0], [.0085, .16, .0085]), part(cyl, dk, [0, .008, -.5], [Math.PI / 2, 0, 0], [.0125, .06, .0125]), part(cyl, dk, [0, .008, -.462], [Math.PI / 2, 0, 0], [.0145, .012, .0145]),
    part(slab([[-.352, .03], [-.338, .03], [-.34, .072], [-.35, .072]], .007, .001), dk), // đầu ruồi
    part(slab([[.06, -.034], [.098, -.034], [.135, -.135], [.092, -.142]], .03, .007), pl), // tay cầm
    part(slab([[-.078, -.045], [-.022, -.045], [-.03, -.1], [-.052, -.19], [-.108, -.176], [-.086, -.1]], .024, .004), wear), // băng đạn
    part(slab([[-.018, -.06], [.066, -.056], [.066, -.05], [-.012, -.053]], .01, .001), dk), part(slab([[.014, -.034], [.022, -.034], [.018, -.054], [.012, -.052]], .006, .001), wear), // vòng cò, cò
    part(cyl, st, [0, .01, .2], [Math.PI / 2, 0, 0], [.014, .16, .014]), part(slab([[.185, .03], [.325, .03], [.332, -.095], [.31, -.1], [.285, -.03], [.185, -.012]], .032, .006), pl), // báng
    part(slab([[.327, .032], [.338, .03], [.344, -.096], [.333, -.1]], .034, .002), 0x0d0e0f),
    part(slab([[-.03, .046], [.05, .046], [.045, .058], [-.025, .058]], .026, .002), dk), part(cyl, dk, [0, .077, .01], [Math.PI / 2, 0, 0], [.021, .062, .021]), part(cyl, 0x2b0d0a, [0, .077, .0415], [Math.PI / 2, 0, 0], [.0165, .001, .0165]), part(cyl, 0x1a2a38, [0, .077, -.0215], [Math.PI / 2, 0, 0], [.0165, .001, .0165]), // ống ngắm
    part(slab([[-.02, .024], [.035, .024], [.035, .008], [-.02, .008]], .0425, .001), wear), part(cyl, wear, [.03, .022, .1], [0, 0, Math.PI / 2], [.005, .02, .005]), // cửa vỏ đạn
    part(cyl, dk, [.036, .004, -.3], [Math.PI / 2, 0, 0], [.013, .085, .013]), part(cyl, 0xc9c6b4, [.036, .004, -.3435], [Math.PI / 2, 0, 0], [.0105, .001, .0105]), // đèn pin
    ...[0, 1, 2].map(i => part(cyl, tan, [0, .003, -.135 - i * .013], [Math.PI / 2, 0, 0], [.0295, .012, .035])), // quấn vải
  ]);
  const m = new THREE.Mesh(rifleGeo, gunMat); m.castShadow = true; m.userData.muzzle = new THREE.Vector3(0, .008, -.54); return m;
}
export function makePistol() {
  const { g, m } = real.service_pistol[0], c = g.clone(); c.computeBoundingBox(); const b = c.boundingBox, z = b.getSize(new THREE.Vector3()), o = b.getCenter(new THREE.Vector3());
  c.translate(-o.x, -b.max.y, -o.z); if (z.x > z.z) c.rotateY(PISTOL_YAW); c.scale(1.05, 1.05, 1.05); c.translate(0, .04, -.03);
  const me = new THREE.Mesh(c, m); me.castShadow = true; me.userData.muzzle = new THREE.Vector3(0, .022, -.16); return me;
}
const PISTOL_YAW = Math.PI / 2;
export function makeBomb() {
  return new THREE.Mesh(mergeGeometries([
    part(cyl, 0x6c6f70, [0, 0, 0], [0, 0, 0], [.032, .2, .032]), part(cyl, 0x3a3c3d, [0, .1, 0], [0, 0, 0], [.038, .03, .038]),
    part(cyl, 0x3a3c3d, [0, -.1, 0], [0, 0, 0], [.038, .03, .038]), part(box, 0x9b1c14, [0, .02, -.036], [0, 0, 0], [.04, .06, .02]),
  ]), gunMat);
}
// Hai cánh tay trong góc nhìn thứ nhất
export function makeArms(sleeve, glove) {
  const a = (x, z, ry, rx) => [
    part(caps(.043, .3), sleeve, [x[0], x[1], x[2] + .22], [Math.PI / 2 - rx, 0, ry]),
    part(sph, glove, [x[0], x[1] + .02, z], [0, 0, 0], [.04, .042, .055]),
  ];
  const mk = l => { const m = new THREE.Mesh(mergeGeometries(l), bodyMat); return m; };
  return {
    right: mk([part(caps(.045, .34), sleeve, [.05, -.13, .33], [Math.PI / 2 + .25, 0, 0]), part(sph, glove, [.006, -.08, .1], [0, 0, 0], [.037, .05, .045]),
      ...[0, 1, 2].map(i => part(caps(.011, .035), glove, [-.022, -.06 - i * .022, .075], [Math.PI / 2, 0, .3]))]),
    left: mk([part(caps(.043, .36), sleeve, [-.12, -.135, .06], [Math.PI / 2 + .35, .5, 0]), part(sph, glove, [-.02, -.04, -.19], [0, 0, 0], [.045, .036, .055]),
      ...[0, 1, 2, 3].map(i => part(caps(.011, .04), glove, [.026, -.018, -.225 + i * .024], [0, 0, -.35]))]),
  };
}
