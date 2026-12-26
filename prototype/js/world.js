// Bộ đồ nghề dựng cảnh dùng chung cho mọi màn, phố Sài Gòn của màn 1, và phần tìm đường, va chạm.
// Màn 2 đến 5 nằm trong js/map/, gọi các hàm trong K. Màn nào cũng đi theo trục -z, trong ô x -23..23, z -166..10.
import * as THREE from 'three';
import { vl, THAP, KHUC } from './hinh.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, prim } from './models.js';
import { img, put as prop, flush, WALLS, SHUT } from './assets.js';
import { U as SANG, SO_DEN } from './sang.js';

let seed = 7;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb = true, rep) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };

export let GATE_Z = -98, END_Z = -150, START_Z = 6, be = x => Math.abs(x) > 7 ? .09 : 0, trongNha = () => false; // be: độ cao mặt nền để đặt đồ, trongNha: chỗ có mái thì không mưa
export const colliders = [];      // hộp va chạm {x0,x1,z0,z1,y0,h}
export const lamps = [];          // nguồn sáng, main.js chọn cái gần nhất để bật đèn thật
export const alleys = [];         // điểm zombie chui ra
export const gate = { id: 'cong', open: 0, cao: 4.6, box: null, mesh: null }, gates = [gate];
export const generator = new THREE.Vector3(6.6, 0, -88);
export const supplies = [], luaCho = [];
export const dungDuoc = [];       // đồ vật người chơi bật hoặc bắn nổ được: [loại, x, z]
const solid = (x, z, w, d, h, y0 = 0) => { const b = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, y0 }; colliders.push(b); return b; };

/* ---------- texture vẽ bằng canvas ---------- */
function noise(g, w, h, n, a, dark = '0,0,0', light = '255,255,255') {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() < .5 ? dark : light},${R() * a})`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
}
function asphalt() {
  const [c, g] = canvas(1024, 1024), [b, q] = canvas(1024, 1024);
  g.drawImage(img.asphalt_04_c.image, 0, 0, 1024, 1024); g.fillStyle = THAP ? 'rgba(12,14,14,.2)' : 'rgba(12,14,14,.35)'; g.fillRect(0, 0, 1024, 1024); q.fillStyle = '#b4b4b4'; q.fillRect(0, 0, 1024, 1024);
  
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${R() < .5 ? '20,21,21' : '74,75,72'},.16)`; g.fillRect(R() * 1024, R() * 1024, rr(60, 260), rr(60, 200)); }
  for (let i = 0; i < 26; i++) { // vết nứt
    g.strokeStyle = 'rgba(8,8,8,.65)'; g.lineWidth = rr(1, 2.6); g.beginPath(); let x = R() * 1024, y = R() * 1024; g.moveTo(x, y);
    for (let k = 0; k < 9; k++) g.lineTo(x += rr(-45, 45), y += rr(-45, 45)); g.stroke();
  }
  for (let i = 0; i < 34; i++) { // vũng nước = vùng nhẵn
    const x = R() * 1024, y = R() * 1024, r = rr(40, 150);
    for (const [ox, oy] of [[0, 0], [1024, 0], [-1024, 0], [0, 1024], [0, -1024]]) {
      const G = q.createRadialGradient(x + ox, y + oy, r * .35, x + ox, y + oy, r); G.addColorStop(0, 'rgba(20,20,20,.95)'); G.addColorStop(1, 'rgba(20,20,20,0)');
      q.fillStyle = G; q.fillRect(0, 0, 1024, 1024);
      const D = g.createRadialGradient(x + ox, y + oy, r * .3, x + ox, y + oy, r); D.addColorStop(0, THAP ? 'rgba(8,10,10,.26)' : 'rgba(8,10,10,.45)'); D.addColorStop(1, 'rgba(8,10,10,0)'); g.fillStyle = D; g.fillRect(0, 0, 1024, 1024);
    }
  }
  noise(q, 1024, 1024, 9000, .25);
  return [c, b];
}
function facade(i) {
  const W = 512, H = 1024, [c, g] = canvas(W, H), [e, q] = canvas(W, H), [nc, n] = canvas(W, H), [rc, ro] = canvas(W, H);
  const wall = WALLS[i % 5], sh = SHUT[i % 4]; q.fillStyle = '#000'; q.fillRect(0, 0, W, H); ro.fillStyle = '#d8d8d8'; ro.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 340) for (let x = 0; x < W; x += 340) { g.drawImage(img[wall + '_c'].image, x, y, 341, 341); n.drawImage(img[wall + '_n'].image, x, y, 341, 341); }
  g.fillStyle = 'rgba(30,30,24,.25)'; g.fillRect(0, 0, W, H);
  const run = (x, y, w, h, a) => { const G = g.createLinearGradient(0, y, 0, y + h); G.addColorStop(0, `rgba(9,10,7,${a})`); G.addColorStop(1, 'rgba(9,10,7,0)'); g.fillStyle = G; g.fillRect(x, y, w, h); };
  for (let k = 0; k < 60; k++) run(R() * W, R() * H * .8, rr(2, 26), rr(90, 300), rr(.1, .42)); // vệt ố nước mưa
  const fl = 4, fh = H / fl, flat = (x, y, w, h) => { n.fillStyle = '#8080ff'; n.fillRect(x, y, w, h); };
  for (let f = 0; f < fl - 1; f++) {
    const y = f * fh; run(0, y + fh - 14, W, 90, .75); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, y + fh - 12, W, 12); n.fillStyle = '#80c0ff'; n.fillRect(0, y + fh - 20, W, 7); n.fillStyle = '#8040ff'; n.fillRect(0, y + fh - 8, W, 6);
    const m = 2 + (i % 2), ww = W / m;
    for (let k = 0; k < m; k++) {
      const x = k * ww + ww * .16, w = ww * .68, yy = y + 50, h = 160, lit = R() < .035;
      flat(x - 9, yy - 9, w + 18, h + 18); g.fillStyle = '#1b1a15'; g.fillRect(x - 9, yy - 9, w + 18, h + 18); ro.fillStyle = '#383838'; ro.fillRect(x, yy, w, h);
      if (R() < .45) { g.save(); g.beginPath(); g.rect(x, yy, w, h); g.clip(); g.drawImage(img[SHUT[(k + i + f) % 4] + '_c'].image, x, yy, 256, 256); n.drawImage(img[SHUT[(k + i + f) % 4] + '_n'].image, 0, 0, 512 * w / 256, 512 * h / 256, x, yy, w, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, yy, w, h); g.restore(); ro.fillStyle = '#a0a0a0'; ro.fillRect(x, yy, w, h); }
      else {
        const G = g.createLinearGradient(0, yy, 0, yy + h); G.addColorStop(0, lit ? '#8f6a33' : '#0b0e0f'); G.addColorStop(1, lit ? '#3d2a12' : '#050607'); g.fillStyle = G; g.fillRect(x, yy, w, h);
        if (lit) { q.drawImage(c, x, yy, w, h, x, yy, w, h); q.fillStyle = '#000'; q.beginPath(); q.arc(x + w * .55, yy + h * .45, 11, 0, 7); q.fill(); q.fillRect(x + w * .55 - 20, yy + h * .45 + 12, 40, h); } // bóng người đứng sau cửa sổ
        else if (R() < .4) { g.strokeStyle = 'rgba(120,135,135,.28)'; const a = x + rr(.2, .8) * w, b = yy + rr(.2, .8) * h; for (let z = 0; z < 7; z++) { g.beginPath(); g.moveTo(a, b); g.lineTo(a + rr(-60, 60), b + rr(-70, 70)); g.stroke(); } }
        for (const z of [g, q]) { z.fillStyle = z === g ? '#231d15' : '#000'; for (let b = 1; b < 7; b++) z.fillRect(x + w * b / 7 - 2, yy, 4, h); z.fillRect(x, yy + h * .3, w, 5); }
      }
      run(x - 4, yy + h + 9, w + 8, 70, .6);
    }
  }
  const y = H - fh; g.fillStyle = '#0b0a08'; g.fillRect(18, y + 26, W - 36, fh - 26); // tầng trệt: cửa cuốn, có nhà hé cửa tối om
  g.save(); g.beginPath(); g.rect(30, y + 40, W - 60, fh - 40); g.clip(); for (let x = 30; x < W; x += 256) { g.drawImage(img[sh + '_c'].image, x, y + 40, 256, 256); n.drawImage(img[sh + '_n'].image, x, y + 40, 256, 256); } g.restore();
  ro.fillStyle = '#8c8c8c'; ro.fillRect(30, y + 40, W - 60, fh); if (i % 3 === 1) { g.fillStyle = '#020202'; g.fillRect(30, H - 78, W - 60, 78); flat(30, H - 78, W - 60, 78); }
  run(30, y + 40, W - 60, 80, .8); { const G = g.createLinearGradient(0, H - 90, 0, H); G.addColorStop(0, 'rgba(8,8,6,0)'); G.addColorStop(1, 'rgba(8,8,6,.8)'); g.fillStyle = G; g.fillRect(0, H - 90, W, 90); }
  if (i % 3 !== 1) { // chữ sơn và dấu tay máu
    g.save(); g.translate(70, y + 150); g.rotate(rr(-.09, .04)); g.fillStyle = 'rgba(92,8,5,.88)'; g.font = '700 60px "Saira Condensed",sans-serif'; const s = ['ĐỪNG VÀO', 'CÒN SỐNG: 0', 'CHẠY RA BẾN XE', 'ĐỪNG GÂY TIẾNG ĐỘNG', 'MẸ ƠI', 'HẾT THUỐC RỒI'][i % 6]; g.fillText(s, 0, 0, 360); for (let k = 0; k < 9; k++) g.fillRect(rr(0, 250), 0, rr(1.5, 4), rr(10, 75)); g.restore();
    for (let k = 0; k < 4; k++) { const hx = rr(60, 430), hy = rr(y + 120, H - 40); g.fillStyle = 'rgba(70,6,4,.8)'; g.beginPath(); g.ellipse(hx, hy, 9, 11, 0, 0, 7); g.fill(); for (let j = 0; j < 4; j++) g.fillRect(hx - 9 + j * 5.4, hy - 26, 3.6, 18); g.fillRect(hx - 5, hy, 10, rr(20, 60)); }
  }
  return { map: tex(c), em: tex(e), nm: tex(nc, false), rm: tex(rc, false) };
}
function signTex(text, bg, fg, vertical) {
  const [c, g] = canvas(vertical ? 160 : 640, vertical ? 640 : 160);
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 7; g.strokeRect(11, 11, c.width - 22, c.height - 22);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (vertical) { const w = text.split(' '), h = 560 / w.length; w.forEach((s, i) => { g.font = `800 ${Math.min(76, h * .7)}px "Saira Condensed",sans-serif`; g.fillText(s, 80, 40 + h * (i + .5), 130); }); }
  else { g.font = '800 96px "Saira Condensed",sans-serif'; g.fillText(text, 320, 86, 580); }
  return tex(c);
}

/* ---------- gom geometry theo vật liệu để ít draw call ---------- */
const batch = {}, put = (k, g) => (batch[k] ||= []).push(g);
const B = (k, c, x, y, z, w, h, d, r = [0, 0, 0]) => put(k, part(prim.box, c, [x, y, z], r, [w, h, d]));
const C = (k, c, x, y, z, r, h, rot = [0, 0, 0]) => put(k, part(prim.cyl, c, [x, y, z], rot, [r, h, r]));
const place = (list, k, x, z, ry, y = 0, rz = 0) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, rz, 'YXZ')).setPosition(x, y, z); for (const g of list) { g.applyMatrix4(m); put(k, g); } };

const tam = (pts, w, c, bv = .02) => { const sh = new THREE.Shape(); sh.moveTo(-pts[0][0], pts[0][1]); sh.splineThru(pts.slice(1).concat([pts[0]]).map(([z, y]) => new THREE.Vector2(-z, y))); const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.002, w - bv * 2), bevelEnabled: true, bevelThickness: bv, bevelSize: bv * .7, bevelSegments: THAP ? 1 : 2, curveSegments: THAP ? 1 : 3 }); g.translate(0, 0, -(w - bv * 2) / 2); g.rotateY(Math.PI / 2); return part(g, c); };
const ong2 = (a, b, r, c) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, p.distanceTo(q), THAP ? 5 : 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize())); g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); return part(g, c); };
function motorbike(x, z, ry, color, fallen) { // xe số kiểu phổ thông: yếm, yên dài, ống xả, tay lái
  const p = prim, d = 0x101112, cr = 0x6f7374, l = []; color = new THREE.Color(color).lerp(new THREE.Color(0x3b3833), .42).getHex(); const toi = new THREE.Color(color).multiplyScalar(.55).getHex();
  for (const zz of [-.62, .6]) l.push(part(new THREE.TorusGeometry(.262, .036, THAP ? 4 : 7, THAP ? 14 : 20), d, [0, .3, zz], [0, Math.PI / 2, 0]), part(new THREE.TorusGeometry(.225, .012, THAP ? 3 : 5, THAP ? 14 : 20), cr, [0, .3, zz], [0, Math.PI / 2, 0]), part(p.cyl, cr, [0, .3, zz], [0, 0, Math.PI / 2], [.045, .13, .045]), ...[0, 1, 2, 3, 4].map(k => part(p.box, cr, [0, .3, zz], [k * Math.PI / 5, 0, 0], [.008, .44, .008])));
  l.push(tam([[-.52, .92], [-.4, .9], [-.28, .55], [-.12, .36], [.1, .33], [.1, .4], [-.08, .46], [-.2, .62], [-.34, .96], [-.46, 1.0]], .3, color, .03), tam([[-.3, .52], [-.05, .5], [.3, .62], [.74, .74], [.8, .7], [.62, .56], [.3, .44], [0, .4]], .2, color, .03), tam([[-.05, .7], [.1, .745], [.45, .77], [.84, .83], [.84, .79], [.4, .7], [.05, .66]], .235, 0x17150f, .025), tam([[-.12, .44], [.18, .46], [.24, .26], [.05, .2], [-.12, .26]], .2, 0x34383a, .02),
    tam([[-.9, .5], [-.7, .62], [-.48, .57], [-.5, .535], [-.7, .575], [-.87, .47]], .12, color, .012), tam([[.5, .66], [.78, .7], [.93, .5], [.89, .48], [.74, .64], [.52, .6]], .13, toi, .01), tam([[-.64, .98], [-.5, 1.06], [-.4, 1.0], [-.46, .9], [-.6, .88]], .2, color, .03), part(p.sph, 0xa7a49a, [0, .965, -.6], [0, 0, 0], [.07, .06, .045]), part(p.box, 0x5c0f0b, [0, .75, .86], [-.2, 0, 0], [.13, .05, .03]),
    ong2([-.31, 1.04, -.36], [-.09, 1.0, -.47], .014, d), ong2([.31, 1.04, -.36], [.09, 1.0, -.47], .014, d), ong2([-.3, 1.05, -.37], [-.26, 1.21, -.42], .006, cr), ong2([.3, 1.05, -.37], [.26, 1.21, -.42], .006, cr), part(p.sph, d, [-.26, 1.24, -.42], [0, 0, 0], [.055, .035, .012]), part(p.sph, d, [.26, 1.24, -.42], [0, 0, 0], [.055, .035, .012]),
    ong2([.07, .3, -.62], [.07, .82, -.45], .02, cr), ong2([-.07, .3, -.62], [-.07, .82, -.45], .02, cr), ong2([.12, .24, .02], [.14, .28, .3], .018, cr), ong2([.14, .28, .28], [.15, .36, .82], .04, 0x54585a), ong2([.1, .3, .6], [.1, .62, .5], .024, 0x2b2d2e), ong2([-.1, .3, .6], [-.1, .62, .5], .024, 0x2b2d2e), ong2([-.09, .25, .05], [-.09, .3, .6], .02, 0x34383a), ong2([0, .2, .1], [-.2, .03, .16], .01, cr), part(p.box, 0xc9c3b0, [0, .56, .9], [-.25, 0, 0], [.17, .13, .006]), ong2([-.16, .24, 0], [.16, .24, 0], .012, d));
  place(l, 'props', x, z, ry, fallen ? .12 : 0, fallen ? 1.35 : -.12);
  if (!fallen) { const s = Math.abs(Math.sin(ry)) > .7; solid(x, z, s ? 1.6 : .7, s ? .7 : 1.6, 1); if (!dungDuoc.some(o => Math.hypot(o[1] - x, o[2] - z) < 4)) dungDuoc.push(['xe', x, z]); }
}
function car(x, z, ry, color) {
  prop('covered_car', x, 0, z, ry, 1, 0, 0, new THREE.Color(color).lerp(new THREE.Color(0x8a8a84), .55).getHex());
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)); solid(x, z, 1.8 * c + 4.3 * s, 1.8 * s + 4.3 * c, 1.35);
}
function tree(x, z) { // cây chết trụi lá
  const grow = (p, d, len, r, n) => { const e = p.clone().addScaledVector(d, len), g = new THREE.CylinderGeometry(r * .68, r, len, n > 2 ? 8 : 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)); g.translate((p.x + e.x) / 2, (p.y + e.y) / 2, (p.z + e.z) / 2); put('props', part(g, 0x2a241d)); if (n) for (let k = 0; k < (n > 3 ? 3 : 2); k++) grow(e, d.clone().add(new THREE.Vector3(rr(-.75, .75), rr(-.1, .5), rr(-.75, .75))).normalize(), len * rr(.62, .85), r * .64, n - 1); };
  grow(new THREE.Vector3(x, 0, z), new THREE.Vector3(rr(-.08, .08), 1, rr(-.08, .08)).normalize(), 2.6, .17, 5); solid(x, z, .5, .5, 6); B('props', 0x4c4942, x, .12, z, 1.1, .24, 1.1);
}
function foodCart(x, z, ry) {
  const p = prim, l = [part(p.box, 0x9ea3a2, [0, .78, 0], [0, 0, 0], [1.5, .6, .75]), part(p.box, 0x38474a, [0, 1.35, -.1], [0, 0, 0], [1.44, .5, .5]), part(p.box, 0xb23a25, [0, 2.12, 0], [.1, 0, 0], [2, .05, 1.5]),
    ...[-.7, .7].map(a => part(p.cyl, 0x8a8c8d, [a, 1.5, .3], [0, 0, 0], [.02, 1.3, .02])), ...[-.55, .55].map(a => part(new THREE.TorusGeometry(.24, .035, 6, 14), 0x151515, [a, .28, .4]))];
  place(l, 'props', x, z, ry); solid(x, z, 1.6, 1.4, 1.5); dungDuoc.push(['gas', x - Math.sign(x) * 1.05, z + .75]);
  for (let i = 0; i < 4; i++) { const f = R() < .5; prop('plastic_monobloc_chair_01', x + rr(-1.6, 1.2), f ? .3 : .08, z + rr(1.4, 3), R() * 6, 1, f ? 1.5 : 0, 0, pick([0xb03a30, 0x3a68a0, 0xbdbdb4])); }
}

const GUARD = [1, 1, 1];
let SC; // cảnh đang dựng
export const crate = (x, z) => { B('props', 0x3f4a33, x, .35, z, 1.1, .7, .7); B('props', 0xd4c9a2, x, .45, z + .36, .5, .18, .01); prop('medical_box', x - .2, .7, z, .3, 1.2); lamps.push({ x, y: 1.5, z: z + .3, c: 0xbfe0c8, i: 4, r: 5, main: 1 }); solid(x, z, 1.1, .7, .75); supplies.push(new THREE.Vector3(x, 0, z)); };
export function phuy(x, z) { // thùng phuy đốt lửa
    put('props', part(new THREE.CylinderGeometry(.3, .29, .86, 16, 1, true), 0x4a2c1c, [x, .43, z])); for (const y of [.02, .3, .58, .86]) put('props', part(new THREE.TorusGeometry(.3, .016, 5, 18), 0x3a2418, [x, y, z], [Math.PI / 2, 0, 0])); put('props', part(new THREE.CylinderGeometry(.28, .28, .03, 14), 0x120a06, [x, .7, z])); solid(x, z, .62, .62, .9);
    lamps.push({ x, y: 1.35, z, c: 0xff7628, i: 62, r: 15, lua: 1 }); luaCho.push([x, .74, z]);
}
export function loa(x, z) { // loa phường trên cột
    const h = -Math.sign(x); B('metal', 0x7b8080, x, 2.1, z, .09, 4.2, .09); B('metal', 0x59655f, x + h * .08, 1.35, z, .16, .34, .26);
    for (const d of [-1, 1]) put('metal', part(new THREE.ConeGeometry(.27, .5, 16, 1, true), 0xb4b8b2, [x, 3.75, z + d * .3], [d * Math.PI / -2, 0, 0]), ); solid(x, z, .2, .2, 4); dungDuoc.push(['loa', x, z]);
}
export const guard = (z, xs) => { for (const x of xs) { prop('concrete_road_barrier_02', x, 0, z, rr(-.12, .12), GUARD); solid(x, z, 1.8, .6, .85); } };
// Xe khách 47, đầu xe quay về +z trong hệ của nó
export function xeKhach(x, z, ry = 0, den = true) {
  const l = [], p = prim;
  l.push(part(p.box, 0xb8452a, [0, 1.35, 0], [0, 0, 0], [2.5, 1.5, 9.5]), part(p.box, 0xd9d2bd, [0, 2.75, 0], [0, 0, 0], [2.5, 1.35, 9.5]), part(p.box, 0x182023, [0, 2.6, 0], [0, 0, 0], [2.54, .85, 8.9]), part(p.box, 0x182023, [0, 2.4, 4.76], [0, 0, 0], [2.2, 1.2, .04]), part(p.box, 0x2a2c2c, [0, 3.5, -.3], [0, 0, 0], [2, .2, 6]));
  for (const x of [-1, 1]) for (const z of [-3, 3]) l.push(part(p.cyl, 0x111111, [x * 1.15, .5, z], [0, 0, Math.PI / 2], [.5, .35, .5]));
  place(l, 'props', x, z, ry); { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)); solid(x, z, 2.7 * c + 9.6 * s, 2.7 * s + 9.6 * c, 3.5); }
  if (!den) return;
  const hl = new THREE.Mesh(mergeGeometries([-1, 1].map(s => { const g = new THREE.BoxGeometry(.4, .22, .05); g.translate(s * .85, .95, 4.79); g.rotateY(ry); g.translate(x, 0, z); return g; })), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0c8).multiplyScalar(3) })); SC.add(hl);
  { const [c, g] = canvas(64, 64), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,240,205,.9)'); q.addColorStop(.25, 'rgba(255,226,170,.32)'); q.addColorStop(1, 'rgba(255,215,150,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); // quầng đèn xe nhìn thấy từ xa, xuyên sương
    for (const k of [-1, 1]) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(c), fog: false, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(x + Math.cos(ry) * k * .85 + Math.sin(ry) * 4.95, .95, z - Math.sin(ry) * k * .85 + Math.cos(ry) * 4.95); sp.scale.setScalar(1.5); SC.add(sp); } }
}

/* ---------- khối có vân ảnh, lát theo mét thật nên khối to nhỏ gì vân cũng đều ---------- */
const lop = {}, lm = {};
const gom = (t, g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c ?? 0xffffff); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); (lop[t] ||= []).push(g.index ? g.toNonIndexed() : g); };
export function hop(t, x, y, z, w, h, d, o = {}) { // o: s cỡ vân (m), c màu nhuộm, cung có va chạm, ry xoay, rx, rz, n: nhám/nhẵn theo lm
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, s = o.s || 2; for (let i = 0; i < p.count; i++) { const a = p.getX(i) + x, b = p.getY(i) + y, c = p.getZ(i) + z; if (Math.abs(n.getX(i)) > .5) u.setXY(i, c / s, b / s); else if (Math.abs(n.getY(i)) > .5) o.doc ? u.setXY(i, c / s, a / s) : u.setXY(i, a / s, c / s); else u.setXY(i, a / s, b / s); }
  if (o.rx || o.ry || o.rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'))); g.translate(x, y, z); gom(t, g, o.c); if (o.cung) solid(x, z, w, d, y + h / 2, y - h / 2);
}
export function luoi(t, nu, nv, f, o = {}) { // mặt cong bất kỳ: f(u, v) trả về [x, y, z, U, V] mét
  const P = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); P.push(q[0], q[1], q[2]); U.push(q[3] / (o.s || 4), q[4] / (o.s || 4)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); gom(t, o.lat ? lat(g) : g, o.c);
}
const lat = g => { const i = g.index.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; g.computeVertexNormals(); return g; };
export const nham = (t, o) => { lm[t] = o; }; // đổi độ nhám của một loại vân
/* ---------- cửa mở được theo nhiệm vụ ---------- */
export function cua(id, x, z, w, h, d, ve, cao = 0) { const m = new THREE.Mesh(mergeGeometries(ve.map(g => g.index ? g.toNonIndexed() : g)), vl({ vertexColors: true, roughness: .6, metalness: .3 })); m.position.set(x, 0, z); m.castShadow = true; m.receiveShadow = true; SC.add(m); const g = { id, open: 0, cao: cao || h, box: solid(x, z, w, d, h), mesh: m }; gates.push(g); return g; }
/* ---------- mặt nước đêm: sóng lăn tăn, bắt ánh đèn gần đó ---------- */
export const tNuoc = { value: 0 };
export function nuoc(x0, x1, z0, z1, y, mau = 0x0a1a1c, sang = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { t: tNuoc, uDen: SANG.uDen, uMau: SANG.uMau, c: { value: new THREE.Color(mau) }, tr: { value: SANG.uTroi.value }, fc: { value: SC.fog.color }, fd: { value: SC.fog.density }, sg: { value: sang } },
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w;uniform float t,fd,sg;uniform vec3 c,tr,fc;uniform vec4 uDen[${SO_DEN}];uniform vec3 uMau[${SO_DEN}];
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float s(vec2 p){return n(p*.55+vec2(t*.22,t*.1))*.6+n(p*1.7+vec2(-t*.35,t*.28))*.28+n(p*4.6+vec2(t*.5,-t*.6))*.12;}
void main(){vec2 p=w.xz;float d=distance(cameraPosition,w),e=.06,a=s(p);vec3 N=normalize(vec3(-(s(p+vec2(e,0.))-a)/e*.34,1.,-(s(p+vec2(0.,e))-a)/e*.34));N=normalize(mix(N,vec3(0.,1.,0.),clamp(d/70.,0.,.75)));vec3 V=normalize(cameraPosition-w);float f=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 o=c*(.5+.7*a)+tr*f*1.35*sg;
for(int i=0;i<${SO_DEN};i++){vec3 L=uDen[i].xyz-w;float l=length(L);L/=l;float k=max(dot(N,normalize(L+V)),0.);o+=uMau[i]*pow(k,140.)*1.5*uDen[i].w/(1.+l*l*.02);}
float g=1.-exp(-fd*fd*d*d);gl_FragColor=vec4(mix(o,fc,g),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); SC.add(m); return m;
}
export const K = { THREE, vl, THAP, img, prop, part, prim, canvas, tex, signTex, B, C, put, place, solid, rr, pick, R, car, motorbike, foodCart, tree, tam, ong2, lamps, alleys, supplies, luaCho, dungDuoc, gates, hop, luoi, nham, cua, nuoc, mergeGeometries, get scene() { return SC; } };
Object.assign(K, { crate, phuy, loa, guard, xeKhach });
export function buildWorld(scene, BAN) {
  SC = scene; for (const n in lop) delete lop[n]; if (BAN.dung) { GATE_Z = BAN.GATE_Z ?? -999; END_Z = BAN.END_Z; START_Z = BAN.START_Z; be = BAN.be || (() => 0); trongNha = BAN.trongNha || (() => false); gates.length = 0; BAN.dung(K); } else pho(scene);
  gopHet(scene); flush(scene); return { sky: troi(scene, BAN.troi) };
}
function pho(scene) {
  /* đường và vỉa hè */
  const [ac, ar] = asphalt(), an = img.asphalt_04_n; an.repeat.set(5, 68);
  const bn = img.square_brick_paving_n, bc = img.square_brick_paving_c; bn.repeat.set(9, 86); bc.repeat.set(9, 86);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 190), vl({ map: tex(ac, true, [1.6, 21]), roughnessMap: tex(ar, false, [1.6, 21]), normalMap: an, normalScale: new THREE.Vector2(.55, .55), roughness: .95, metalness: .12 }, 'duong'));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -75); road.receiveShadow = true; scene.add(road);
  const pave = vl({ map: bc, normalMap: bn, color: 0xb9b9b0, roughness: .5 }), tin = [];
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(20, .14, 190), pave); m.position.set(s * 17, .02, -75); m.receiveShadow = true; scene.add(m);
    B('props', 0x77736a, s * 7.05, .05, -75, .22, .16, 190);
  }
  for (let z = 4; z > -160; z -= 6) B('paint', 0xa9a58f, 0, .006, z, .14, .008, 2.8);
  for (let i = -6; i <= 6; i += 1.1) B('paint', 0xaeaa98, i, .007, -44, .55, .008, 3.4);
  for (const z of [-20, -64, -110]) { C('props', 0x2a2a28, 2.4, .008, z, .42, .02); }

  /* nhà ống */
  const fac = [...Array(9)].map((_, i) => facade(i)), fg = fac.map(() => []);
  const signs = [['PHỞ ĐÊM', '#7d1512', '#ffe9b0'], ['NHÀ THUỐC', '#0e5b3c', '#e8fff0'], ['KARAOKE', '#4d1140', '#ff9ad2'], ['SỬA XE', '#123a5e', '#ffd84a'], ['CÀ PHÊ', '#3b2212', '#ffcf87'], ['BÁNH MÌ', '#8a4a10', '#fff1c4'],
    ['KHÁCH SẠN', '#611313', '#ffd0b0'], ['TIỆM VÀNG', '#7a5a08', '#fff3b0'], ['HỚT TÓC', '#17455a', '#dff6ff'], ['TẠP HÓA', '#16502f', '#fff'], ['CƠM TẤM', '#7a2410', '#ffe2a0'], ['VÉ XE ĐÊM', '#113e6b', '#fff']];
  const gaps = { '-1': [-30, -74, -122], '1': [-50, -112, -138] };
  let si = 0;
  for (const s of [-1, 1]) {
    let z = 12;
    while (z > -162) {
      const gap = gaps[s].find(g => z <= g + 3 && z > g - 3);
      if (gap !== undefined) { alleys.push({ x: s * 19, z: z - 1.6 }); B('wall', 0x3a3a33, s * 21.2, 3, z - 1.6, .4, 6, 3.4); solid(s * 21.2, z - 1.6, .4, 3.4, 6);
        lamps.push({ x: s * 13, y: 3.4, z: z - 1.6, c: 0x9fd6b0, i: 5, r: 9 }); B('props', 0x343a35, s * 15, .5, z - 2.7, 1, 1, .7); solid(s * 15, z - 2.7, 1, .7, 1); z -= 3.2; gaps[s] = gaps[s].filter(g => g !== gap); continue; }
      const next = gaps[s].find(g => g < z), w = Math.min(rr(4.4, 5.8), next !== undefined && z - next - 1.5 < 7 ? Math.max(3.4, z - next) : 9), h = rr(9.5, 14), i = Math.floor(R() * 9), cz = z - w / 2;
      B('wall', pick([0x5d5a4c, 0x54605c, 0x6a5749, 0x57564f]), s * 15, h / 2, cz, 10, h, w - .02); solid(s * 15.2, cz, 10.4, w, h);
      const pl = new THREE.PlaneGeometry(w - .04, h); pl.rotateY(-s * Math.PI / 2); pl.translate(s * 9.98, h / 2, cz); fg[i].push(pl);
      const fh = h / 4;
      for (let f = 1; f < 4; f++) { // ban công, cục nóng, dây phơi
        if (R() < .7) { const y = f * fh; B('wall', 0x6f6a5a, s * 9.6, y + .05, cz, .9, .14, w * .84); for (let k = 0; k < 9; k++) B('metal', 0x2f3431, s * 9.2, y + .5, cz - w * .4 + k * w * .1, .03, .85, .03); B('metal', 0x2f3431, s * 9.2, y + .93, cz, .05, .05, w * .84);
          if (R() < .5) for (let k = 0; k < 4; k++) put('leaf', part(new THREE.IcosahedronGeometry(1, 0), 0x2f4726, [s * 9.35, y + .35, cz + rr(-w * .35, w * .35)], [R(), R(), 0], [.22, .28, .22])); }
        if (R() < .5) { const zz = cz + rr(-w * .3, w * .3); prop('exterior_aircon_unit', s * 9.7, f * fh + fh * .6, zz, -s * Math.PI / 2); }
      }
      if (R() < .75) { const t = new THREE.BoxGeometry(1.9, .04, w * .92); const u = t.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getY(k) * 3, u.getX(k)); t.rotateZ(s * rr(.14, .32)); t.rotateX(rr(-.03, .03)); t.translate(s * 9.15, fh * .98, cz); tin.push(t); } // mái tôn
      if (si < 30 && R() < .8) {
        const [t, bg, fgc] = signs[si++ % signs.length], vert = R() < .5, on = R() < .3, T = signTex(t, bg, fgc, vert);
        const m = vl({ map: T, emissive: 0xffffff, emissiveMap: T, emissiveIntensity: on ? .8 : 0, color: 0x8a8a80, roughness: .5 });
        const mesh = new THREE.Mesh(vert ? new THREE.BoxGeometry(.8, 3.1, .16) : new THREE.BoxGeometry(.16, .95, w * .8), m);
        mesh.position.set(s * (vert ? 9.2 : 9.75), vert ? fh * 1.95 : fh * 1.28, vert ? cz + w * .36 : cz); scene.add(mesh);
        if (on) lamps.push({ x: s * 8, y: vert ? 5 : 3.6, z: cz, c: new THREE.Color(bg).lerp(new THREE.Color(fgc), .45).offsetHSL(0, .25, 0).getHex(), i: 15, r: 11, mesh: (R(), mesh) });
      }
      z -= w;
    }
  }
  fac.forEach((f, i) => { if (!fg[i].length) return; const m = new THREE.Mesh(mergeGeometries(fg[i]), vl({ map: f.map, normalMap: f.nm, roughnessMap: f.rm, normalScale: new THREE.Vector2(1.3, 1.3), emissiveMap: f.em, emissive: 0xffffff, emissiveIntensity: .8, roughness: 1 })); m.receiveShadow = true; scene.add(m); });

  { const m = new THREE.Mesh(mergeGeometries(tin), vl({ map: img.rusty_corrugated_iron_c, normalMap: img.rusty_corrugated_iron_n, roughness: .6, metalness: .25, color: 0xa39c90 })); m.castShadow = m.receiveShadow = true; scene.add(m); }

  /* cột đèn và dây điện chằng chịt */
  const wires = [], coneG = [], poles = { '-1': [], '1': [] };
  for (let z = 2, k = 0; z > -158; z -= 17, k++) for (const s of [-1, 1]) {
    const x = s * 7.7, zz = z - (s > 0 ? 8 : 0); C('wall', 0x4a4842, x, 4.2, zz, .13, 8.4); solid(x, zz, .32, .32, 9); poles[s].push(zz);
    B('metal', 0x3c3f3d, x, 7.3, zz, 1.4, .09, .09); B('metal', 0x3c3f3d, x, 6.7, zz, 1.1, .09, .09); if (k % 2) C('metal', 0x4c5350, x + s * .35, 6, zz, .26, .7);
    if ((k + (s > 0 ? 1 : 0)) % 2 === 0) {
      B('metal', 0x3c3f3d, x - s * .9, 7.9, zz, 1.9, .06, .06); const lx = x - s * 1.8;
      const live = k % 4 === 2 || (s > 0 && k === 1); if (!live) continue; const bulb = new THREE.Mesh(new THREE.BoxGeometry(.5, .07, .2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb869).multiplyScalar(2.4) })); bulb.position.set(lx, 7.82, zz); scene.add(bulb);
      lamps.push({ x: lx, y: 7.3, z: zz, c: 0xffa04d, i: 95, r: 21, mesh: bulb, main: 1 });
      const cg = new THREE.ConeGeometry(3.6, 7.7, 20, 1, true); cg.translate(lx, 3.95, zz); coneG.push(cg);
    }
  }
  for (const s of [-1, 1]) for (let i = 1; i < poles[s].length; i++) for (let w = 0; w < 7; w++) {
    const a = poles[s][i - 1], b = poles[s][i], x = s * 7.7 + rr(-.6, .6), y = rr(6.5, 7.4), sag = rr(.3, 1.3), P = [];
    for (let k = 0; k <= 10; k++) { const t = k / 10; P.push(new THREE.Vector3(x, y - sag * 4 * t * (1 - t), a + (b - a) * t)); } for (let k = 0; k < 10; k++) wires.push(P[k], P[k + 1]);
    if (w < 2) { const z0 = a + rr(-6, 6), Q = []; for (let k = 0; k <= 10; k++) { const t = k / 10; Q.push(new THREE.Vector3(s * 7.7 - s * 15.4 * t, 7 - 2.4 * t * (1 - t), z0 + 3 * t)); } if (s > 0) for (let k = 0; k < 10; k++) wires.push(Q[k], Q[k + 1]); }
  }
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wires), new THREE.LineBasicMaterial({ color: 0x050606 })));
  const cones = new THREE.Mesh(mergeGeometries(coneG), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying float h;varying vec3 n,v;varying float d;void main(){h=uv.y;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;d=length(m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying float h;varying vec3 n,v;varying float d;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(vec3(1.,.6,.28)*f*h*h*.2*exp(-d*.018),1.);}' })); scene.add(cones);

  /* đồ vật trên phố */
  car(-3.6, -14, .35, 0x2c7a57, 1); car(3.8, -25, 2.9, 0xb9b6ab); car(-1.2, -39, 1.25, 0x7a2720); car(4.1, -57, .12, 0xc9c5b8, 1); car(-4.3, -66, 2.6, 0x31404f); car(2.4, -80, 1.9, 0x54585a); car(-3.9, -108, .4, 0x2c7a57, 1); car(3.6, -121, 2.7, 0x7d7a70); car(-2.2, -134, 1.1, 0x5c1d1a);
  const mc = [0x8e1f1a, 0x1f3e6b, 0xc9c6bb, 0x202224, 0x2a5a4a];
  for (const [x, z, a, f] of [[-8.2, -3, 1.4], [-8.3, -4.1, 1.5], [-8.2, -5.2, 1.6], [-5.6, -3.4, .7, 1], [8.3, -16, 1.6], [8.3, -17.2, 1.5], [-2.7, -21, 2.2, 1], [8.4, -34, 1.5], [8.4, -35.1, 1.62], [8.3, -36.2, 1.5], [.5, -31, 1, 1], [-8.3, -47, 1.5], [-8.4, -48.1, 1.6], [-2, -52, .3, 1], [1.2, -63, 2, 1], [-8.3, -58, 1.5], [-8.3, -59.1, 1.6], [-1, -90, 2.5, 1], [.8, -104, .4, 1], [8.4, -106, 1.5], [-8.3, -115, 1.5], [1.4, -128, 2.3, 1]]) motorbike(x, z, a, pick(mc), f);
  for (const [x, z] of [[-8.3, -11], [8.2, -29], [-8.3, -40], [8.2, -69], [-8.3, -84], [8.2, -127]]) tree(x, z);
  foodCart(8.3, -22, -1.57); foodCart(-8.2, -53, 1.57); foodCart(8.2, -61, -1.4);
  for (let i = 0; i < 95; i++) { const s = pick([-1, 1]), z = rr(-152, 2), x = s * rr(7.3, 9.3), k = R(); if (k < .5) prop('trashbag', x, .08, z, R() * 6, rr(.8, 1.4)); else if (k < .75) prop('cardboard_box_01', x, .08, z, R() * 6, rr(.8, 1.5)); else if (k < .88) prop('old_tyre', x, .08, z, R() * 6, 1); else prop('plastic_monobloc_chair_01', x, R() < .5 ? .3 : .08, z, R() * 6, 1, R() < .5 ? 1.5 : 0, 0, pick([0xb03a30, 0x3a68a0, 0xc8c8be])); }
  for (let i = 0; i < 70; i++) B('paint', pick([0x8d8a7c, 0x6d6a5e, 0x9a927a]), rr(-6.5, 6.5), .012, rr(-150, 4), rr(.12, .3), .004, rr(.15, .35), [0, R() * 3, 0]); // giấy rác
  guard(-47, [-5.8, -4, 4.6]); guard(-72, [5.6, 3.7]); guard(-116, [-5.8, -3.9, 5.6]);

  /* hai đầu phố */
  B('metal', 0x454b47, 0, 2.2, START_Z + 5.5, 20, 4.4, .3); solid(0, START_Z + 5.5, 21, .4, 5);
  for (let i = 0; i < 20; i++) B('metal', i % 2 ? 0x39403c : 0x525954, -9.5 + i, 2.2, START_Z + 5.32, .5, 4.4, .06);
  B('wall', 0x44423a, 0, 4, -163, 22, 8, .5); solid(0, -163, 22, 1, 8);

  /* trạm phát điện + cổng */
  const gx = generator.x, gz = generator.z;
prop('portable_generator', gx + .5, 0, gz, -Math.PI / 2, 2.1); prop('power_box_01', gx + 1.6, 1.2, gz + 1.6, -Math.PI / 2, 1.4); lamps.push({ x: gx - .4, y: 1.7, z: gz, c: 0xff2a14, i: 7, r: 7, main: 1 }); solid(gx + .6, gz, 1.4, 2.5, 1.5);
  for (const s of [-1, 1]) { B('wall', 0x6d6a5e, s * 8.6, 2.4, GATE_Z, 2.9, 4.8, .8); solid(s * 8.6, GATE_Z, 2.9, .8, 5); }
  B('metal', 0x3a403d, 0, 5, GATE_Z, 15, .5, .5);
  const gl = []; for (let i = 0; i < 25; i++) gl.push(part(prim.box, 0x6e2f22, [-7 + i * .585, 2.4, 0], [0, 0, 0], [.09, 4.7, .09])); for (const y of [.35, 1.7, 3.1, 4.5]) gl.push(part(prim.box, 0x57261c, [0, y, 0], [0, 0, 0], [14.2, .13, .07]));
  gate.mesh = new THREE.Mesh(mergeGeometries(gl), vl({ vertexColors: true, roughness: .5, metalness: .4 })); gate.mesh.position.z = GATE_Z; gate.mesh.castShadow = true; scene.add(gate.mesh);
  gate.box = solid(0, GATE_Z, 14.4, .5, 5);
  const T = signTex('BẾN XE LIÊN TỈNH', '#0d3f66', '#ffffff'), bs = new THREE.Mesh(new THREE.BoxGeometry(8, 1.5, .2), vl({ map: T, emissive: 0xffffff, emissiveMap: T, emissiveIntensity: .7 })); bs.position.set(0, 6.1, GATE_Z); scene.add(bs);

  /* xe khách giải cứu */
  const bz = END_Z - 5; xeKhach(-2.6, bz);
  lamps.push({ x: -2.6, y: 1.6, z: bz + 7, c: 0xffefc4, i: 130, r: 24, main: 1 });

  /* thùng phuy đốt lửa */
  for (const [x, z] of [[-5.9, -8.5], [6.2, -31.5], [-6.1, -49.5], [5.9, -65], [-5.6, -92.5], [6, -113.5], [4.6, -140]]) phuy(x, z);

  /* đồ tiếp tế */
  crate(-6.3, .5); crate(7.9, -44); crate(3.4, -92.5);

  /* loa phường */
  for (const [x, z] of [[-7.3, -29.5], [7.3, -51], [-7.3, -77], [7.3, -110]]) loa(x, z);
  for (const [x, z] of [[-8.4, -70], [7.6, -84.5], [-7.6, -88], [7.8, -124]]) dungDuoc.push(['gas', x, z]);
}
function gopHet(scene) {
  const mats = { props: { roughness: .5, metalness: .12 }, wall: { roughness: .9 }, metal: { roughness: .45, metalness: .5 }, leaf: { roughness: .8, flatShading: true }, paint: { roughness: .6 } };
  for (const k in batch) { const list = batch[k].map(g => g.index ? g.toNonIndexed() : g); const khuc = {}, vk = vl({ vertexColors: true, ...mats[k] }); for (const g of list) { g.computeBoundingBox(); const b = g.boundingBox; (khuc[b.max.z - b.min.z > KHUC ? 'dai' : Math.floor((b.min.z + b.max.z) / 2 / KHUC)] ||= []).push(g); } for (const q in khuc) { const m = new THREE.Mesh(mergeGeometries(khuc[q]), vk); m.castShadow = k !== 'paint' && k !== 'wall'; m.receiveShadow = true; m.userData.khuc = q !== 'dai'; scene.add(m); } }
  for (const t in lop) { const khuc = {}; for (const g of lop[t]) { g.computeBoundingBox(); const b = g.boundingBox; (khuc[b.max.z - b.min.z > KHUC * 1.5 ? 'dai' : Math.floor((b.min.z + b.max.z) / 2 / KHUC)] ||= []).push(g); } const m0 = vl({ map: img[t + '_c'], normalMap: img[t + '_n'], vertexColors: true, roughness: .85, side: THREE.DoubleSide, ...lm[t] }); for (const q in khuc) { const m = new THREE.Mesh(mergeGeometries(khuc[q]), m0); m.castShadow = m.receiveShadow = true; m.userData.khuc = q !== 'dai'; scene.add(m); } }
}
function troi(scene, T) {
  /* bầu trời */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec2 q=d.xz/(h+.16)*1.1;float m=n2(q)*.5+n2(q*2.1+3.)*.27+n2(q*4.3+7.)*.15+n2(q*8.7)*.08;m=smoothstep(.34,.74,m);
vec3 c=mix(vec3(.052,.07,.08),vec3(.016,.024,.034),smoothstep(0.,.6,h));c=mix(c*.55,c*1.9+vec3(.01,.012,.012),m*smoothstep(0.,.18,h));float tr=pow(max(dot(d,normalize(vec3(-.42,.5,-.75))),0.),9.);c+=vec3(.10,.12,.13)*tr*(.25+m);
c+=vec3(.16,.055,.018)*exp(-h*6.)*(.35+.65*max(0.,-d.z))*(.6+.4*m);float a=atan(d.x,-d.z)*13.,k=.045+.085*h2(vec2(floor(a),1.))*step(.25,h2(vec2(floor(a),5.)));if(d.y<k&&d.y>-.02)c*=.32;gl_FragColor=vec4(c,1.);}` }));
  if (T) for (const [a, b] of T) { if (!sky.material.fragmentShader.includes(a)) throw new Error('troi: ' + a); sky.material.fragmentShader = sky.material.fragmentShader.replace(a, b); } scene.add(sky); return sky;
}

/* ---------- tìm đường: bản đồ hướng (flow field) ô 1m ---------- */
const GX = 46, GZ = 176, OX = -23, OZ = -166;
const blocked = new Uint8Array(GX * GZ);
export function bakeGrid() {
  blocked.fill(0);
  for (const b of colliders) if (b.on !== false && b.h > .6 && !(b.y0 > 1.6)) { // tường mỏng nằm đúng ranh hai ô vẫn phải chặn, nên nới tới tâm ô
    const ex = Math.max(.3, .51 - (b.x1 - b.x0) / 2), ez = Math.max(.3, .51 - (b.z1 - b.z0) / 2);
    for (let z = Math.max(0, Math.floor(b.z0 - ez - OZ)); z <= b.z1 + ez - OZ && z < GZ; z++) for (let x = Math.max(0, Math.floor(b.x0 - ex - OX)); x <= b.x1 + ex - OX && x < GX; x++) { const cx = x + .5 + OX, cz = z + .5 + OZ; if (cx > b.x0 - ex && cx < b.x1 + ex && cz > b.z0 - ez && cz < b.z1 + ez) blocked[z * GX + x] = 1; }
  }
}
export const cell = (x, z) => { const i = Math.floor(x - OX), j = Math.floor(z - OZ); return i < 0 || j < 0 || i >= GX || j >= GZ ? -1 : j * GX + i; };
export class Flow {
  constructor() { this.d = new Uint16Array(GX * GZ); this.q = new Int32Array(GX * GZ); }
  build(pts) {
    const { d, q } = this; d.fill(65535); let h = 0, t = 0;
    for (const p of pts) { const c = cell(p.x, p.z); if (c >= 0 && d[c]) { d[c] = 0; q[t++] = c; } }
    // đứng sát xe thì ô của người chơi bị coi là vật cản: gieo thêm các ô trống xung quanh để zombie vẫn tìm được đường
    for (const p of pts) for (let i = -1.5; i <= 1.5; i++) for (let j = -1.5; j <= 1.5; j++) { const c = cell(p.x + i, p.z + j); if (c >= 0 && !blocked[c] && d[c] > 1) { d[c] = 1; q[t++] = c; } }
    while (h < t) { const c = q[h++], x = c % GX, n = d[c] + 1; for (const [k, ok] of [[c - 1, x > 0], [c + 1, x < GX - 1], [c - GX, c >= GX], [c + GX, c < GX * (GZ - 1)]]) if (ok && !blocked[k] && d[k] > n) { d[k] = n; q[t++] = k; } }
  }
  at(x, z) { const c = cell(x, z); return c < 0 ? 65535 : this.d[c]; }
  dir(x, z, out) { // hướng xuống dốc khoảng cách, xét 8 ô quanh
    let best = this.at(x, z), bx = 0, bz = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; if (i && j && (this.at(x + i, z) === 65535 || this.at(x, z + j) === 65535)) continue; const v = this.at(x + i, z + j) + (i && j ? .4 : 0); if (v < best) { best = v; bx = i; bz = j; } }
    if (!bx && !bz) return false; const cx = Math.floor(x) + .5 + bx - x, cz = Math.floor(z) + .5 + bz - z, l = Math.hypot(cx, cz) || 1; out.x = cx / l; out.z = cz / l; return true;
  }
}
/* đẩy hình tròn ra khỏi hộp; trả về true nếu có chạm */
export function resolve(p, r, y = 0) {
  let hit = false;
  for (const b of colliders) {
    if (b.on === false || y >= b.h - .05 || b.y0 > y + 1.65 || p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r) continue;
    const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d >= r) continue; hit = true;
    if (d > 1e-5) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
    else { const e = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], m = e.indexOf(Math.min(...e)); if (m === 0) p.x = b.x0 - r; else if (m === 1) p.x = b.x1 + r; else if (m === 2) p.z = b.z0 - r; else p.z = b.z1 + r; }
  }
  return hit;
}
export function floorAt(x, z, y, r = .2) { let f = 0; for (const b of colliders) if (b.on !== false && b.h <= y + .3 && !(b.y0 > 1.6) && b.h > f && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) f = b.h; return f; }
/* tia bắn với hộp, trả về {t, nx, ny, nz} */
export function rayBoxes(o, d, max) {
  let best = max, n = null;
  if (d.y < 0) { const t = -o.y / d.y; if (t < best) { best = t; n = [0, 1, 0]; } }
  for (const b of colliders) {
    if (b.on === false) continue; let t0 = 0, t1 = best, a = -1, s = 0;
    for (const [k, lo, hi] of [['x', b.x0, b.x1], ['y', b.y0, b.h], ['z', b.z0, b.z1]]) {
      if (Math.abs(d[k]) < 1e-7) { if (o[k] < lo || o[k] > hi) { t1 = -1; break; } continue; }
      let u = (lo - o[k]) / d[k], v = (hi - o[k]) / d[k], g = -1; if (u > v) { [u, v] = [v, u]; g = 1; } if (u > t0) { t0 = u; a = k; s = g; } if (v < t1) t1 = v; if (t0 > t1) break;
    }
    if (t0 <= t1 && a !== -1 && t0 < best) { best = t0; n = [a === 'x' ? s : 0, a === 'y' ? s : 0, a === 'z' ? s : 0]; }
  }
  return { t: best, n };
}
