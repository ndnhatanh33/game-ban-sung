// Động tác của người và zombie, súng và đồ mang theo.
import * as THREE from 'three';
import { vl, THAP, KHUC } from './hinh.js';
import { buoc } from './buoc.js';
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
export const bodyMat = vl({ vertexColors: true, roughness: 0.72, metalness: 0.02 });
bodyMat.onBeforeCompile = s => { // phủ vân bẩn chụp thật theo 3 trục để da và vải không trơn như nhựa
  s.uniforms.grime = { value: img.worn_mossy_plasterwall_c }; s.vertexShader = 'varying vec3 oP,oN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position;oN=abs(normal);');
  s.fragmentShader = 'uniform sampler2D grime;varying vec3 oP,oN;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec3 tw=oN/(oN.x+oN.y+oN.z);vec3 gr=texture2D(grime,oP.zy*2.3).rgb*tw.x+texture2D(grime,oP.xz*2.3).rgb*tw.y+texture2D(grime,oP.xy*2.3).rgb*tw.z;float gl=dot(gr,vec3(.333));diffuseColor.rgb*=.35+gl*1.7;');
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
    `outgoingLight += (diffuseColor.rgb*.25+vec3(.018,.026,.028))*pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.)*.75;
     #include <opaque_fragment>`);
};
export const gunMat = vl({ vertexColors: true, roughness: 0.4, metalness: 0.5, envMapIntensity: 5 }, 'sung');

const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

// Động tác dùng chung cho nhân vật dựng bằng khối và nhân vật có xương
const tr = (a, b, k) => a + (b - a) * k;
export class Motion {
  hy = .92;
  dai = [.33, .4, .08]; // đùi, cẳng chân, cổ chân tới đất
  legs(speed, dt, o) { return buoc(this, speed, dt, o); }
  // Tư thế cầm súng. lx, lz: hướng đi trong hệ của người (phải, trước); xoay: tốc độ quay người
  aim(speed, dt, pitch, t, o = {}) {
    const { reload = 0, crouch = 0, kick = 0 } = o; this.tilt.rotation.set(0, 0, 0); this.tilt.position.set(0, 0, 0);
    const S = this.legs(speed, dt, { cui: crouch, nen: o.nen, tren: o.tren, roi: o.roi, truoc: o.truoc, lx: o.lx, lz: o.lz, xoay: o.xoay }), h = this.hips.rotation, tren = o.tren || 0, nen = o.nen || 0, tho = Math.sin(t * (1.7 + S.run * 3)), nhun = Math.cos(Math.PI * 4 * S.ph) * S.a, k = 1 - Math.exp(-10 * dt);
    S.ngh = (S.ngh || 0) + ((o.lx || 0) * S.a * .07 - (S.ngh || 0)) * k; S.up = (S.up || 0) + ((o.lz === undefined ? 1 : o.lz) * S.a - (S.up || 0)) * k; S.gi = (S.gi || 0) + (kick - (S.gi || 0)) * (1 - Math.exp(-30 * dt));
    this.spine.rotation.set(-.07 + pitch * .5 - S.up * (.04 + S.run * .12) - (crouch * (.3 - S.quy * .16) + nen * .3 + tren * .1 * (1 - (o.roi || 0))) + tho * .012 + nhun * .02 + S.gi * .035, -.28 - h.y * .92 - S.xo * .55, -h.z * .8 - S.ngh + Math.sin(t * .9) * .006);
    this.head.rotation.set(pitch * .45 + .04 + S.up * S.run * .1 + crouch * (.24 - S.quy * .12) + nen * .22 + tren * .06 - nhun * .015, .28 + S.xo * .5, S.ngh * .8 - Math.sin(t * .9) * .006);
    this.R.ua.rotation.set(.35, .1, .18); this.R.fa.rotation.set(1.42 + kick * .15, .5, 0); this.L.ua.rotation.set(.88 - reload * .5, -.12, -.12); this.L.fa.rotation.set(.75 + reload * .7, -.62, 0);
    this.nga = S.up * (.03 + S.run * .1) + tren * .1 - nen * .16; this.lac = S.a * (.4 + S.run); this.pha = S.ph; // súng nhún theo bước
  }
  idle(t) {
    this.legs(0, .016); this.tilt.rotation.set(0, 0, 0); this.tilt.position.set(0, 0, 0);
    this.spine.rotation.set(Math.sin(t * 1.5) * .015, 0, 0); this.head.rotation.set(0, Math.sin(t * .4) * .25, 0);
  }
  downed(t) { // ngã, ngồi bệt chờ cứu
    this.thaHong(-.2); this.hips.position.y = .2; this.tilt.rotation.set(0, 0, 0);
    this.spine.rotation.set(.35 + Math.sin(t * 2) * .03, -.2, 0); this.head.rotation.set(-.3, 0, 0);
    for (const [l, k] of [[this.L, 1], [this.R, .6]]) { l.th.rotation.x = 1.45 * k + .3; l.sn.rotation.x = -.5 / k * .6; }
    this.L.ua.rotation.set(-.7, 0, -.3); this.L.fa.rotation.set(.1, 0, 0); this.R.ua.rotation.set(1, 0, .1); this.R.fa.rotation.set(.5, .3, 0);
  }
  zombie(speed, dt, t, seed, attack, stagger) {
    const q = this.kieu ||= { lech: hash(seed, 1, 9) < .55 ? (hash(seed, 2, 9) < .5 ? -1 : 1) * (.25 + hash(seed, 3, 9) * .75) : 0, vai: (hash(seed, 4, 9) - .5) * .3, co: (hash(seed, 5, 9) - .5) * .7, tay: hash(seed, 6, 9), gu: hash(seed, 7, 9) * .22 };
    this.tilt.rotation.set(0, 0, 0); this.tilt.position.set(0, 0, 0); const S = this.legs(speed, dt, { lech: q.lech * (1 - Math.min(1, speed / 6) * .6) }), run = S.run, h = this.hips.rotation, w = Math.sin(t * 1.1 + seed), w2 = Math.sin(t * 1.9 + seed * 2.3), nh = Math.cos(Math.PI * 4 * S.ph) * S.a, si = Math.sin(Math.PI * 2 * S.ph), co = Math.cos(Math.PI * 2 * S.ph);
    // thân trễ sau hông nửa nhịp, đầu trễ sau thân: nhìn như thịt nặng chứ không phải khớp máy
    S.th = (S.th || 0) + (h.z * 1.6 + si * .05 * S.a - (S.th || 0)) * (1 - Math.exp(-7 * dt)); S.dd = (S.dd || 0) + (S.th - (S.dd || 0)) * (1 - Math.exp(-5 * dt)); S.st = (S.st || 0) + (stagger - (S.st || 0)) * (1 - Math.exp(-20 * dt)); const at = attack > 0 ? Math.sin(Math.min(1, attack * 1.15) * Math.PI) : 0, vung = attack > 0 ? Math.sin(Math.max(0, attack - .15) * Math.PI) : 0;
    this.spine.rotation.set(-.1 - q.gu - run * .26 - at * .3 + S.st * .75 + w * .04 + nh * .035, -h.y * .5 - S.xo * 1.1 + w * .09 + vung * .35, q.vai + w2 * .035 - S.th * 1.5);
    this.head.rotation.set(.14 + q.gu * .9 + run * .24 + w2 * .06 - S.st * .4 - nh * .05, Math.sin(seed * 3) * .25 * (1 - run) + w * .12 + S.xo * .8, q.co * (1 - run * .5) + S.dd * 2.2);
    const voi = Math.max(run, q.tay > .6 ? .75 : 0), up = tr(.08, 1.15, voi) + at * 1.05, sw = tr(.34, .5, run) * S.a; // tay thõng đung đưa lúc lê, vươn ra lúc lao tới
    this.R.ua.rotation.set(up + co * sw * (1 - voi * .45) + w * .06, .1, .1 + w2 * .05 + run * .12 * si); this.L.ua.rotation.set(up * .86 - co * sw * (1 - voi * .45) + w2 * .07 - vung * .3, -.1, -.1 - w * .05 + run * .12 * si);
    this.R.fa.rotation.set(tr(.22, .55, voi) + Math.max(0, co) * sw * .6 + w * .1 - vung * .35, .2, 0); this.L.fa.rotation.set(tr(.28, .7, voi) + Math.max(0, -co) * sw * .6 - w * .12, -.2, 0);
  }
  // Dáng thấp: k = 1 chạy bốn chi, k = 2 bò sát đất
  thaHong(b) { this.hips.rotation.set(0, 0, 0); this.hips.position.x = 0; for (const l of [this.L, this.R]) { l.th.rotation.set(0, 0, 0); if (l.ft) l.ft.rotation.set(b, 0, 0); } }
  thap(k, speed, dt, t, seed, attack, stagger) {
    this.thaHong(k === 2 ? -.9 : -.35);
    this.phase += dt * (3 + speed * (k === 2 ? 1.7 : 1.9)) * Math.min(1, speed * 2 + .1); const p = this.phase, a = Math.min(1, speed / 3), s = Math.sin(p), c = Math.cos(p), at = attack > 0 ? Math.sin(attack * Math.PI) : 0, w = Math.sin(t * 1.4 + seed);
    if (k === 2) {
      this.tilt.rotation.set(-1.44, 0, s * .1 * a); this.tilt.position.set(0, .2, .95); this.hips.position.y = this.hy; this.spine.rotation.set(.26 + stagger * .3, 0, s * .16 * a); this.head.rotation.set(.95, w * .2, w * .12);
      this.R.ua.rotation.set(2.35 + s * .55 * a + at * .5, 0, .35); this.L.ua.rotation.set(2.35 - s * .55 * a, 0, -.35); this.R.fa.rotation.set(.75 - s * .5 * a, 0, 0); this.L.fa.rotation.set(.75 + s * .5 * a, 0, 0);
      this.R.th.rotation.set(-.05 - s * .25 * a, 0, .12); this.L.th.rotation.set(-.05 + s * .25 * a, 0, -.12); this.R.sn.rotation.x = -.2 - Math.max(0, s) * .5 * a; this.L.sn.rotation.x = -.2 - Math.max(0, -s) * .5 * a;
    } else {
      this.tilt.rotation.set(-.95, 0, 0); this.tilt.position.set(0, .3 + Math.abs(s) * .05 * a, .42); this.hips.position.y = this.hy - .32; this.spine.rotation.set(-.12 + c * .12 * a + stagger * .5, 0, s * .08); this.head.rotation.set(.95, w * .15, w * .2);
      this.R.ua.rotation.set(1.25 + s * .7 * a + at * 1.2, 0, .12); this.L.ua.rotation.set(1.25 + Math.sin(p + .7) * .7 * a + at * 1.2, 0, -.12); this.R.fa.rotation.set(.35, 0, 0); this.L.fa.rotation.set(.35, 0, 0);
      this.R.th.rotation.set(1.7 - s * .55 * a, 0, .1); this.L.th.rotation.set(1.7 - Math.sin(p + .7) * .55 * a, 0, -.1); this.R.sn.rotation.x = -1.5 + s * .4 * a; this.L.sn.rotation.x = -1.5 + Math.sin(p + .7) * .4 * a;
    }
  }
  hu(t) { // ngửa cổ hú
    this.legs(0, 0); const w = Math.sin(t * 9) * .02; this.spine.rotation.set(.28 + w, 0, 0); this.head.rotation.set(.62, 0, w); this.R.ua.rotation.set(-.35, 0, .75); this.L.ua.rotation.set(-.35, 0, -.75); this.R.fa.rotation.set(.9, 0, 0); this.L.fa.rotation.set(.9, 0, 0);
  }
  limp(k, seed) { // chết: khớp buông dần
    const r = n => (hash(seed, n, 1) - .5) * 2, q = (g, x, y, z) => { g.rotation.x += (x - g.rotation.x) * k; g.rotation.y += (y - g.rotation.y) * k; g.rotation.z += (z - g.rotation.z) * k; };
    q(this.spine, r(1) * .25, r(2) * .4, r(3) * .25); q(this.head, r(4) * .6, r(5) * .8, r(6) * .4);
    q(this.R.ua, 1.2 + r(7) * 1.5, 0, 1 + r(8) * .6); q(this.L.ua, 1.2 + r(9) * 1.5, 0, -1 + r(10) * .6);
    q(this.R.fa, .4 + r(11) * .3, 0, 0); q(this.L.fa, .5 + r(12) * .4, 0, 0);
    q(this.R.th, .3 + r(13) * .4, 0, .18); q(this.L.th, .2 + r(14) * .4, 0, -.18); q(this.R.sn, -.5 + r(15) * .4, 0, 0); q(this.L.sn, -.3 + r(16) * .3, 0, 0);
  }
}

// Tấm cắt theo hình nhìn ngang (z, y), vát cạnh để bắt sáng như kim loại thật
const slab = (pts, w, bv = .004) => {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))), g = new THREE.ExtrudeGeometry(sh, { depth: w - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 2, steps: 1 });
  g.translate(0, 0, -(w - bv * 2) / 2); g.rotateY(Math.PI / 2); return g;
};
const flat = l => mergeGeometries(l.map(g => g.index ? g.toNonIndexed() : g));
const ongRong = (r, r2, l, c, y, z) => part(new THREE.LatheGeometry([[r2, -l / 2], [r, -l / 2], [r, l / 2], [r2, l / 2], [r2, -l / 2]].map(q => new THREE.Vector2(...q)), 20), c, [0, y, z], [Math.PI / 2, 0, 0]);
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
    part(slab([[-.03, .046], [.05, .046], [.045, .058], [-.025, .058]], .026, .002), dk), ongRong(.0285, .0245, .05, dk, .084, .01), ongRong(.0305, .0245, .008, wear, .084, -.014), part(slab([[-.012, .054], [.034, .054], [.034, .06], [-.012, .06]], .02, .001), dk), part(cyl, dk, [.031, .084, .012], [0, 0, Math.PI / 2], [.007, .009, .007]), // kính chấm đỏ: ống rỗng, nhìn xuyên qua được
    part(slab([[-.02, .024], [.035, .024], [.035, .008], [-.02, .008]], .0425, .001), wear), part(cyl, wear, [.03, .022, .1], [0, 0, Math.PI / 2], [.005, .02, .005]), // cửa vỏ đạn
    part(cyl, dk, [.036, .004, -.3], [Math.PI / 2, 0, 0], [.013, .085, .013]), part(cyl, 0xc9c6b4, [.036, .004, -.3435], [Math.PI / 2, 0, 0], [.0105, .001, .0105]), // đèn pin
    ...[0, 1, 2].map(i => part(cyl, tan, [0, .003, -.135 - i * .013], [Math.PI / 2, 0, 0], [.0295, .012, .035])), // quấn vải
  ]);
  const m = new THREE.Mesh(rifleGeo, gunMat); m.castShadow = true; m.userData.muzzle = new THREE.Vector3(0, .008, -.54); return m;
}
// Các súng còn lại dùng chung chỗ đặt tay với súng trường để hai tay luôn cầm khớp
const ST = 0x34373a, DK = 0x1b1d1f, PL = 0x24262a, WE = 0x55585a, GO = 0x5a3a22, GO2 = 0x6e4a2c, OD = 0x3f4434;
const ong = (r, l, z, y, c, x = 0) => part(cyl, c, [x, y, z], [Math.PI / 2, 0, 0], [r, l, r]), vong = part(slab([[-.018, -.06], [.066, -.056], [.066, -.05], [-.012, -.053]], .01, .001), DK), co = part(slab([[.014, -.034], [.022, -.034], [.018, -.054], [.012, -.052]], .006, .001), WE);
const ray = (z0, n, y) => [...Array(n)].map((_, i) => part(slab([[z0 + i * .03, y], [z0 + .014 + i * .03, y], [z0 + .014 + i * .03, y + .009], [z0 + i * .03, y + .009]], .02, .0015), DK));
const tay = c => part(slab([[.06, -.034], [.098, -.034], [.135, -.135], [.092, -.142]], .03, .007), c);
const HINH = {
  smg: () => [part(slab([[-.2, .034], [.12, .034], [.12, -.032], [-.2, -.028]], .044, .006), PL), ...ray(-.19, 9, .034), ong(.011, .09, -.24, .008, DK), ong(.018, .1, -.27, .008, ST), tay(PL), vong, co,
    part(slab([[-.062, -.03], [-.026, -.03], [-.02, -.215], [-.056, -.218]], .024, .004), WE), part(slab([[-.19, -.026], [-.14, -.026], [-.146, -.1], [-.176, -.1]], .03, .006), DK),
    ong(.006, .17, .2, .02, WE, .014), ong(.006, .17, .2, .02, WE, -.014), part(slab([[.28, .04], [.294, .04], [.3, -.09], [.284, -.09]], .036, .004), DK), part(slab([[-.03, .042], [.02, .042], [.02, .082], [.012, .082], [.012, .05], [-.022, .05], [-.022, .082], [-.03, .082]], .03, .002), DK)],
  shotgun: () => [part(slab([[-.1, .034], [.13, .03], [.13, -.036], [-.1, -.036]], .044, .007), DK), ong(.013, .46, -.32, .02, ST), ong(.012, .38, -.28, -.012, DK), ong(.016, .02, -.47, -.012, WE), ong(.016, .02, -.54, .02, WE),
    part(slab([[-.31, .008], [-.11, .008], [-.11, -.034], [-.31, -.034]], .046, .012), GO), ...[...Array(7)].map((_, i) => part(slab([[-.295 + i * .026, .006], [-.287 + i * .026, .006], [-.287 + i * .026, -.032], [-.295 + i * .026, -.032]], .049, .001), 0x38230f)),
    part(slab([[.1, .024], [.18, .008], [.34, .006], [.345, -.1], [.315, -.108], [.2, -.05], [.13, -.12], [.092, -.13], [.07, -.034]], .036, .009), GO2), part(slab([[.343, .008], [.354, .006], [.359, -.1], [.348, -.104]], .038, .002), 0x0d0e0f), vong, co,
    ...[0, 1, 2, 3].map(i => part(cyl, i % 2 ? 0xa33020 : 0x8f2a1c, [-.027, .004, -.06 + i * .03], [0, 0, 0], [.009, .046, .009])), part(sph, 0xd8b04a, [0, .05, -.54], [0, 0, 0], [.004, .004, .004]), part(slab([[-.02, .03], [.05, .03], [.05, .005], [-.02, .005]], .0465, .001), WE)],
  dmr: () => [part(slab([[-.12, .034], [.15, .034], [.15, -.03], [-.12, -.03]], .042, .005), ST), ...ray(-.1, 8, .034), part(slab([[-.36, .026], [-.12, .03], [-.12, -.03], [-.36, -.018]], .046, .01), OD), ong(.009, .3, -.5, .008, ST), ong(.015, .09, -.67, .008, DK),
    part(slab([[-.07, -.028], [-.012, -.028], [-.02, -.11], [-.078, -.106]], .026, .004), DK), tay(OD), vong, co, part(slab([[.15, .03], [.34, .022], [.352, -.1], [.32, -.106], [.24, -.045], [.15, -.022]], .036, .008), OD), part(slab([[.17, .046], [.29, .046], [.29, .03], [.17, .03]], .03, .005), PL), part(slab([[.35, .024], [.362, .022], [.372, -.1], [.36, -.104]], .038, .002), 0x0d0e0f),
    ong(.016, .2, -.01, .086, DK), ong(.024, .06, -.13, .086, DK), ong(.021, .05, .1, .086, DK), ong(.0205, .001, -.161, .086, 0x24405a), ong(.0175, .001, .126, .086, 0x101a22), part(cyl, DK, [0, .11, -.02], [0, 0, 0], [.009, .018, .009]), part(box, DK, [0, .055, -.06], [0, 0, 0], [.016, .03, .02]), part(box, DK, [0, .055, .05], [0, 0, 0], [.016, .03, .02]),
    ong(.004, .2, -.42, -.03, WE, .016), ong(.004, .2, -.42, -.03, WE, -.016), part(cyl, WE, [.03, .02, .06], [0, 0, Math.PI / 2 - .3], [.005, .04, .005]), part(sph, DK, [.052, .013, .06], [0, 0, 0], [.009, .009, .009])],
  lmg: () => [part(slab([[-.16, .04], [.16, .04], [.16, -.04], [-.16, -.04]], .06, .006), OD), part(slab([[-.13, .056], [.08, .056], [.1, .04], [-.14, .04]], .056, .004), DK), ong(.012, .4, -.42, .012, ST), ong(.018, .07, -.62, .012, DK), ong(.009, .26, -.33, -.022, DK), part(slab([[-.33, .0], [-.16, .006], [-.16, -.044], [-.33, -.038]], .056, .01), PL),
    part(slab([[-.1, -.036], [.02, -.036], [.02, -.15], [-.1, -.15]], .1, .008), OD), part(slab([[-.1, -.06], [.02, -.06], [.02, -.066], [-.1, -.066]], .103, .001), DK), ...[...Array(7)].map((_, i) => part(cyl, 0xc69a3d, [-.034 - i * .0035, .034 - i * .011, -.04], [Math.PI / 2, 0, 0], [.0055, .05, .0055])), tay(PL), vong, co,
    part(slab([[.16, .03], [.34, .026], [.35, -.09], [.32, -.1], [.27, -.036], [.16, -.026]], .04, .008), PL), ong(.006, .26, -.46, -.032, WE, .02), ong(.006, .26, -.46, -.032, WE, -.02), part(slab([[-.2, .052], [-.1, .052], [-.1, .088], [-.112, .088], [-.112, .064], [-.188, .064], [-.188, .088], [-.2, .088]], .012, .002), DK), part(slab([[-.6, .024], [-.59, .024], [-.59, .078], [-.6, .078]], .006, .001), DK), part(slab([[.05, .056], [.062, .056], [.062, .078], [.05, .078]], .022, .001), DK)],
};
const NONG = { smg: [.008, -.33], shotgun: [.02, -.56], dmr: [.008, -.72], lmg: [.012, -.66] }, kho = {};
export function makeGun(k) {
  if (k === 'rifle') return makeRifle(); if (k === 'pistol') return makePistol();
  const m = new THREE.Mesh(kho[k] ||= flat(HINH[k]()), gunMat); m.castShadow = true; m.userData.muzzle = new THREE.Vector3(0, ...NONG[k]); return m;
}
export function makeThuoc() { return new THREE.Mesh(mergeGeometries([part(cyl, 0xc8702a, [0, .05, 0], [0, 0, 0], [.035, .09, .035]), part(cyl, 0xe8e6dc, [0, .108, 0], [0, 0, 0], [.037, .026, .037]), part(cyl, 0xe8e6dc, [0, .052, 0], [0, 0, 0], [.0356, .045, .0356])]), gunMat); }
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
