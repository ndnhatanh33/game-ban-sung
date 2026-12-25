// Màn 1: một con phố Sài Gòn đêm mưa. Đường chạy theo trục -z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, prim } from './models.js';

let seed = 7;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb = true, rep) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };

export const GATE_Z = -98, END_Z = -150, START_Z = 6;
export const colliders = [];      // hộp va chạm {x0,x1,z0,z1,y0,h}
export const lamps = [];          // nguồn sáng, main.js chọn cái gần nhất để bật đèn thật
export const alleys = [];         // điểm zombie chui ra
export const gate = { open: 0, box: null, mesh: null };
export const generator = new THREE.Vector3(6.6, 0, -88);
export const supplies = [];
const solid = (x, z, w, d, h, y0 = 0) => { const b = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, y0 }; colliders.push(b); return b; };

/* ---------- texture vẽ bằng canvas ---------- */
function noise(g, w, h, n, a, dark = '0,0,0', light = '255,255,255') {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() < .5 ? dark : light},${R() * a})`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
}
function asphalt() {
  const [c, g] = canvas(1024, 1024), [b, q] = canvas(1024, 1024);
  g.fillStyle = '#3a3c3b'; g.fillRect(0, 0, 1024, 1024); q.fillStyle = '#b4b4b4'; q.fillRect(0, 0, 1024, 1024);
  noise(g, 1024, 1024, 26000, .22);
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${R() < .5 ? '20,21,21' : '74,75,72'},.35)`; g.fillRect(R() * 1024, R() * 1024, rr(60, 260), rr(60, 200)); }
  for (let i = 0; i < 26; i++) { // vết nứt
    g.strokeStyle = 'rgba(8,8,8,.65)'; g.lineWidth = rr(1, 2.6); g.beginPath(); let x = R() * 1024, y = R() * 1024; g.moveTo(x, y);
    for (let k = 0; k < 9; k++) g.lineTo(x += rr(-45, 45), y += rr(-45, 45)); g.stroke();
  }
  for (let i = 0; i < 34; i++) { // vũng nước = vùng nhẵn
    const x = R() * 1024, y = R() * 1024, r = rr(40, 150);
    for (const [ox, oy] of [[0, 0], [1024, 0], [-1024, 0], [0, 1024], [0, -1024]]) {
      const G = q.createRadialGradient(x + ox, y + oy, r * .35, x + ox, y + oy, r); G.addColorStop(0, 'rgba(20,20,20,.95)'); G.addColorStop(1, 'rgba(20,20,20,0)');
      q.fillStyle = G; q.fillRect(0, 0, 1024, 1024);
      const D = g.createRadialGradient(x + ox, y + oy, r * .3, x + ox, y + oy, r); D.addColorStop(0, 'rgba(8,10,10,.55)'); D.addColorStop(1, 'rgba(8,10,10,0)'); g.fillStyle = D; g.fillRect(0, 0, 1024, 1024);
    }
  }
  noise(q, 1024, 1024, 9000, .25);
  return [c, b];
}
function facade(i) {
  const W = 512, H = 1024, [c, g] = canvas(W, H), [e, q] = canvas(W, H);
  const wall = ['#8a7f5f', '#6f7d76', '#8c6a55', '#7b7a72', '#93825a', '#5e7180', '#84614f', '#77806a'][i % 8];
  g.fillStyle = wall; g.fillRect(0, 0, W, H); q.fillStyle = '#000'; q.fillRect(0, 0, W, H);
  noise(g, W, H, 7000, .13);
  for (let k = 0; k < 46; k++) { const x = R() * W, y = R() * H * .8, G = g.createLinearGradient(0, y, 0, y + 260); G.addColorStop(0, 'rgba(18,20,16,.38)'); G.addColorStop(1, 'rgba(18,20,16,0)'); g.fillStyle = G; g.fillRect(x, y, rr(4, 34), 260); }
  const fl = 4, fh = H / fl;
  for (let f = 0; f < fl - 1; f++) {
    const y = f * fh; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y + fh - 14, W, 14); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y + fh - 20, W, 6);
    const n = 2 + (i % 2), ww = W / n;
    for (let k = 0; k < n; k++) {
      const x = k * ww + ww * .16, w = ww * .68, yy = y + 50, h = 160, lit = R() < .2;
      g.fillStyle = '#23251f'; g.fillRect(x - 9, yy - 9, w + 18, h + 18);
      const col = lit ? pick(['#d99b4a', '#c9b98a', '#7fa79c']) : '#12181a';
      g.fillStyle = lit ? col : '#151c1e'; g.fillRect(x, yy, w, h);
      if (lit) { q.fillStyle = col; q.fillRect(x, yy, w, h); q.fillStyle = 'rgba(0,0,0,.55)'; q.fillRect(x, yy, w * rr(.2, .5), h); }
      else { g.fillStyle = 'rgba(130,160,165,.1)'; g.beginPath(); g.moveTo(x, yy + h); g.lineTo(x + w * .6, yy); g.lineTo(x + w * .85, yy); g.lineTo(x + w * .25, yy + h); g.fill(); }
      for (const z of [g, q]) { z.fillStyle = z === g ? '#2b2a23' : '#000'; for (let b = 1; b < 7; b++) z.fillRect(x + w * b / 7 - 2, yy, 4, h); z.fillRect(x, yy + h * .3, w, 6); }
    }
  }
  const y = H - fh, lit = i % 4 === 1; // tầng trệt: cửa cuốn hoặc cửa hàng còn sáng
  g.fillStyle = '#1b1a16'; g.fillRect(18, y + 26, W - 36, fh - 26);
  if (lit) {
    const G = g.createLinearGradient(0, y, 0, H); G.addColorStop(0, '#e2c98c'); G.addColorStop(1, '#5d4c2b'); g.fillStyle = G; g.fillRect(30, y + 40, W - 60, fh - 40);
    q.drawImage(c, 30, y + 40, W - 60, fh - 40, 30, y + 40, W - 60, fh - 40); q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(30, y + 40, W - 60, fh);
    for (const z of [g, q]) { z.fillStyle = z === g ? '#2a2118' : '#090603'; for (let s = 0; s < 3; s++) { z.fillRect(40, y + 90 + s * 52, W - 80, 7); for (let b = 0; b < 17; b++) if (R() < .75) z.fillRect(46 + b * 25, y + 90 + s * 52 - rr(14, 34), 16, 34); } z.fillRect(W / 2 - 5, y + 40, 10, fh); }
  } else {
    g.fillStyle = pick(['#5b6460', '#4d5a66', '#6a5b4a', '#55614d']); g.fillRect(30, y + 40, W - 60, fh - 40);
    for (let k = 0; k < 28; k++) { g.fillStyle = k % 2 ? 'rgba(0,0,0,.28)' : 'rgba(255,255,255,.07)'; g.fillRect(30, y + 40 + k * 8, W - 60, 4); }
    g.font = '700 34px "Saira Condensed",sans-serif'; g.fillStyle = 'rgba(150,20,14,.85)';
    if (i % 3 === 0) { g.save(); g.translate(80, y + 170); g.rotate(-.06); g.font = '700 58px "Saira Condensed",sans-serif'; g.fillText(['ĐỪNG VÀO', 'CÒN SỐNG', 'CHẠY RA BẾN XE'][i % 9 / 3 | 0], 0, 0, 340); g.restore(); }
    else { g.fillStyle = 'rgba(20,20,20,.5)'; g.fillText('KHOAN CẮT BÊ TÔNG', 60, y + 210); }
  }
  return { map: tex(c), em: tex(e) };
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

function motorbike(x, z, ry, color, fallen) {
  const p = prim, d = 0x141414, l = [];
  const wheel = zz => l.push(part(new THREE.TorusGeometry(.25, .055, 7, 16), d, [0, .3, zz], [0, Math.PI / 2, 0]), part(p.cyl, 0x77797a, [0, .3, zz], [0, 0, Math.PI / 2], [.09, .08, .09]));
  wheel(-.62); wheel(.6);
  l.push(part(p.sph, color, [0, .62, .42], [.12, 0, 0], [.14, .16, .38]), part(p.box, color, [0, .42, 0], [0, 0, 0], [.2, .16, .5]),
    part(p.sph, color, [0, .72, -.48], [.35, 0, 0], [.17, .34, .13]), part(p.box, d, [0, .8, .3], [.04, 0, 0], [.24, .09, .66]),
    part(p.cyl, 0x8a8c8d, [0, .62, -.58], [-.35, 0, 0], [.025, .7, .025]), part(p.cyl, d, [0, 1, -.42], [0, 0, Math.PI / 2], [.018, .62, .018]),
    part(p.sph, 0xd8d4c4, [0, .9, -.56], [0, 0, 0], [.09, .08, .06]), part(p.box, 0x9c1a14, [0, .72, .8], [0, 0, 0], [.14, .06, .04]),
    part(p.cyl, 0x77797a, [.14, .32, .45], [Math.PI / 2, 0, 0], [.045, .5, .045]), part(p.box, color, [0, .5, -.68], [-.4, 0, 0], [.13, .03, .3]));
  place(l, 'props', x, z, ry, fallen ? .12 : 0, fallen ? 1.35 : -.12);
  if (!fallen) { const s = Math.abs(Math.sin(ry)) > .7; solid(x, z, s ? 1.6 : .7, s ? .7 : 1.6, 1); }
}
function car(x, z, ry, color, taxi) {
  const p = prim, d = 0x101112, gl = 0x1a2326, l = [];
  l.push(part(p.box, color, [0, .58, 0], [0, 0, 0], [1.72, .42, 4.2]), part(p.box, color, [0, .74, -1.45], [.06, 0, 0], [1.62, .16, 1.2]), part(p.box, color, [0, .78, 1.6], [0, 0, 0], [1.62, .16, .95]),
    part(new THREE.CylinderGeometry(.86, 1.14, .56, 4, 1), gl, [0, 1.1, .2], [0, Math.PI / 4, 0], [1, 1, 1]).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 1.45)),
    part(p.box, color, [0, 1.4, .29], [0, 0, 0], [1.2, .06, 1.72]), part(p.box, d, [0, .4, -2.1], [0, 0, 0], [1.7, .2, .12]), part(p.box, d, [0, .4, 2.1], [0, 0, 0], [1.7, .2, .12]),
    part(p.box, 0xe8e0c8, [-.62, .64, -2.1], [0, 0, 0], [.36, .13, .05]), part(p.box, 0xe8e0c8, [.62, .64, -2.1], [0, 0, 0], [.36, .13, .05]),
    part(p.box, 0x8c1410, [-.64, .68, 2.1], [0, 0, 0], [.34, .13, .05]), part(p.box, 0x8c1410, [.64, .68, 2.1], [0, 0, 0], [.34, .13, .05]));
  for (const sx of [-1, 1]) for (const zz of [-1.35, 1.3]) l.push(part(p.cyl, d, [sx * .8, .33, zz], [0, 0, Math.PI / 2], [.33, .2, .33]), part(p.cyl, 0x8b8e90, [sx * .905, .33, zz], [0, 0, Math.PI / 2], [.18, .02, .18]));
  if (taxi) l.push(part(p.box, 0xf0e2a0, [0, 1.5, .25], [0, 0, 0], [.5, .16, .18]));
  place(l, 'props', x, z, ry);
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)); solid(x, z, 1.75 * c + 4.2 * s, 1.75 * s + 4.2 * c, 1.35);
}
function tree(x, z) {
  C('props', 0x3b3227, x, 2, z, .17, 4.2, [0, 0, rr(-.05, .05)]); solid(x, z, .5, .5, 6);
  for (let i = 0; i < 9; i++) put('leaf', part(new THREE.IcosahedronGeometry(1, 1), pick([0x24351f, 0x2c3f22, 0x1d2d1c]), [x + rr(-1.3, 1.3), rr(4, 6), z + rr(-1.4, 1.4)], [R() * 3, R() * 3, 0], [rr(.7, 1.3), rr(.5, .9), rr(.7, 1.3)]));
  B('props', 0x5e5b52, x, .12, z, 1.1, .24, 1.1);
}
function foodCart(x, z, ry) {
  const p = prim, l = [part(p.box, 0x9ea3a2, [0, .78, 0], [0, 0, 0], [1.5, .6, .75]), part(p.box, 0x38474a, [0, 1.35, -.1], [0, 0, 0], [1.44, .5, .5]), part(p.box, 0xb23a25, [0, 2.12, 0], [.1, 0, 0], [2, .05, 1.5]),
    ...[-.7, .7].map(a => part(p.cyl, 0x8a8c8d, [a, 1.5, .3], [0, 0, 0], [.02, 1.3, .02])), ...[-.55, .55].map(a => part(new THREE.TorusGeometry(.24, .035, 6, 14), 0x151515, [a, .28, .4]))];
  place(l, 'props', x, z, ry); solid(x, z, 1.6, 1.4, 1.5);
  for (let i = 0; i < 6; i++) { const sx = x + rr(-2, 2), sz = z + rr(1.3, 2.8); put('props', part(new THREE.CylinderGeometry(.13, .19, .28, 8), pick([0xa92a22, 0x23579a, 0x2c7a49]), [sx, .14, sz], [R() < .4 ? 1.5 : 0, R() * 3, 0])); }
}

export function buildWorld(scene) {
  /* đường và vỉa hè */
  const [ac, ar] = asphalt();
  const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 190), new THREE.MeshStandardMaterial({ map: tex(ac, true, [1.6, 21]), roughnessMap: tex(ar, false, [1.6, 21]), bumpMap: tex(ac, false, [1.6, 21]), bumpScale: 1.2, roughness: .95, metalness: .12 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -75); road.receiveShadow = true; scene.add(road);
  const [pc, pg] = canvas(512, 512); pg.fillStyle = '#6d675b'; pg.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { pg.fillStyle = `hsl(${rr(18, 45)},${rr(6, 16)}%,${rr(27, 39)}%)`; pg.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } noise(pg, 512, 512, 7000, .2);
  const pave = new THREE.MeshStandardMaterial({ map: tex(pc, true, [6, 60]), roughness: .55, bumpMap: tex(pc, false, [6, 60]), bumpScale: 1 });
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
        lamps.push({ x: s * 13, y: 3.4, z: z - 1.6, c: 0x9fd6b0, i: 14, r: 12, fl: 1 }); B('props', 0x343a35, s * 15, .5, z - 2.7, 1, 1, .7); solid(s * 15, z - 2.7, 1, .7, 1); z -= 3.2; gaps[s] = gaps[s].filter(g => g !== gap); continue; }
      const next = gaps[s].find(g => g < z), w = Math.min(rr(4.4, 5.8), next !== undefined && z - next - 1.5 < 7 ? Math.max(3.4, z - next) : 9), h = rr(9.5, 14), i = Math.floor(R() * 9), cz = z - w / 2;
      B('wall', pick([0x5d5a4c, 0x54605c, 0x6a5749, 0x57564f]), s * 15, h / 2, cz, 10, h, w - .02); solid(s * 15.2, cz, 10.4, w, h);
      const pl = new THREE.PlaneGeometry(w - .04, h); pl.rotateY(-s * Math.PI / 2); pl.translate(s * 9.98, h / 2, cz); fg[i].push(pl);
      const fh = h / 4;
      for (let f = 1; f < 4; f++) { // ban công, cục nóng, dây phơi
        if (R() < .7) { const y = f * fh; B('wall', 0x6f6a5a, s * 9.6, y + .05, cz, .9, .14, w * .84); for (let k = 0; k < 9; k++) B('metal', 0x2f3431, s * 9.2, y + .5, cz - w * .4 + k * w * .1, .03, .85, .03); B('metal', 0x2f3431, s * 9.2, y + .93, cz, .05, .05, w * .84);
          if (R() < .5) for (let k = 0; k < 4; k++) put('leaf', part(new THREE.IcosahedronGeometry(1, 0), 0x2f4726, [s * 9.35, y + .35, cz + rr(-w * .35, w * .35)], [R(), R(), 0], [.22, .28, .22])); }
        if (R() < .5) { const zz = cz + rr(-w * .3, w * .3); B('wall', 0xa09e92, s * 9.75, f * fh + fh * .75, zz, .36, .5, .75); C('metal', 0x24282a, s * 9.56, f * fh + fh * .75, zz, .18, .02, [0, 0, Math.PI / 2]); }
      }
      if (R() < .75) put('metal', part(prim.box, pick([0x4b6b5d, 0x7a3b2c, 0x41586c, 0x75705f]), [s * 9.15, fh * .98, cz], [0, 0, s * .2], [1.9, .05, w * .92])); // mái tôn
      if (si < 30 && R() < .8) {
        const [t, bg, fgc] = signs[si++ % signs.length], vert = R() < .5, on = R() < .72, T = signTex(t, bg, fgc, vert);
        const m = new THREE.MeshStandardMaterial({ map: T, emissive: 0xffffff, emissiveMap: T, emissiveIntensity: on ? 1.15 : .06, roughness: .4 });
        const mesh = new THREE.Mesh(vert ? new THREE.BoxGeometry(.8, 3.1, .16) : new THREE.BoxGeometry(.16, .95, w * .8), m);
        mesh.position.set(s * (vert ? 9.2 : 9.75), vert ? fh * 1.95 : fh * 1.28, vert ? cz + w * .36 : cz); scene.add(mesh);
        if (on) lamps.push({ x: s * 8, y: vert ? 5 : 3.6, z: cz, c: new THREE.Color(bg).lerp(new THREE.Color(fgc), .45).offsetHSL(0, .25, 0).getHex(), i: 26, r: 13, mesh, fl: R() < .3 ? 1 : 0 });
      }
      z -= w;
    }
  }
  fac.forEach((f, i) => { if (!fg[i].length) return; const m = new THREE.Mesh(mergeGeometries(fg[i]), new THREE.MeshStandardMaterial({ map: f.map, emissiveMap: f.em, emissive: 0xffffff, emissiveIntensity: .75, roughness: .85 })); m.receiveShadow = true; scene.add(m); });

  /* cột đèn và dây điện chằng chịt */
  const wires = [], coneG = [], poles = { '-1': [], '1': [] };
  for (let z = 2, k = 0; z > -158; z -= 17, k++) for (const s of [-1, 1]) {
    const x = s * 7.7, zz = z - (s > 0 ? 8 : 0); C('wall', 0x6c6a62, x, 4.2, zz, .13, 8.4); solid(x, zz, .32, .32, 9); poles[s].push(zz);
    B('metal', 0x3c3f3d, x, 7.3, zz, 1.4, .09, .09); B('metal', 0x3c3f3d, x, 6.7, zz, 1.1, .09, .09); if (k % 2) C('metal', 0x4c5350, x + s * .35, 6, zz, .26, .7);
    if ((k + (s > 0 ? 1 : 0)) % 2 === 0) {
      B('metal', 0x3c3f3d, x - s * .9, 7.9, zz, 1.9, .06, .06); const lx = x - s * 1.8;
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(.5, .07, .2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb869).multiplyScalar(2.4) })); bulb.position.set(lx, 7.82, zz); scene.add(bulb);
      lamps.push({ x: lx, y: 7.3, z: zz, c: 0xffa04d, i: 150, r: 24, mesh: bulb, fl: k % 3 === 1 ? 1 : 0, main: 1 });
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
  for (const [x, z, a, f] of [[-8.2, -3, 1.4], [-8.3, -4.1, 1.5], [-8.2, -5.2, 1.6], [2, -9, .7, 1], [8.3, -16, 1.6], [8.3, -17.2, 1.5], [-2.7, -21, 2.2, 1], [8.4, -34, 1.5], [8.4, -35.1, 1.62], [8.3, -36.2, 1.5], [.5, -31, 1, 1], [-8.3, -47, 1.5], [-8.4, -48.1, 1.6], [-2, -52, .3, 1], [1.2, -63, 2, 1], [-8.3, -58, 1.5], [-8.3, -59.1, 1.6], [-1, -90, 2.5, 1], [.8, -104, .4, 1], [8.4, -106, 1.5], [-8.3, -115, 1.5], [1.4, -128, 2.3, 1]]) motorbike(x, z, a, pick(mc), f);
  for (const [x, z] of [[-8.3, -11], [8.2, -29], [-8.3, -40], [8.2, -69], [-8.3, -84], [8.2, -127]]) tree(x, z);
  foodCart(8.3, -22, -1.57); foodCart(-8.2, -53, 1.57); foodCart(8.2, -61, -1.4);
  for (let i = 0; i < 46; i++) { const s = pick([-1, 1]), z = rr(-150, 0), x = s * rr(7.4, 9.2); if (R() < .5) put('props', part(prim.sph, pick([0x15171a, 0x1c2a22, 0x2a2622]), [x, .2, z], [0, R() * 3, 0], [.32, .26, .3])); else B('props', pick([0x6b5638, 0x7a6547]), x, .2, z, .5, .4, .4, [0, R() * 3, 0]); }
  for (let i = 0; i < 70; i++) B('paint', pick([0x8d8a7c, 0x6d6a5e, 0x9a927a]), rr(-6.5, 6.5), .012, rr(-150, 4), rr(.12, .3), .004, rr(.15, .35), [0, R() * 3, 0]); // giấy rác
  const guard = (z, xs) => { for (const x of xs) { B('props', 0x8e8b80, x, .4, z, 1.7, .8, .4, [0, rr(-.12, .12), 0]); B('props', 0xa33a1c, x, .62, z + .21, 1.5, .16, .02); solid(x, z, 1.8, .6, .85); } };
  guard(-47, [-5.8, -4, 4.6]); guard(-72, [5.6, 3.7]); guard(-116, [-5.8, -3.9, 5.6]);

  /* hai đầu phố */
  B('metal', 0x454b47, 0, 2.2, START_Z + 5.5, 20, 4.4, .3); solid(0, START_Z + 5.5, 21, .4, 5);
  for (let i = 0; i < 20; i++) B('metal', i % 2 ? 0x39403c : 0x525954, -9.5 + i, 2.2, START_Z + 5.32, .5, 4.4, .06);
  B('wall', 0x44423a, 0, 4, -163, 22, 8, .5); solid(0, -163, 22, 1, 8);

  /* trạm phát điện + cổng */
  const gx = generator.x, gz = generator.z;
  B('metal', 0xa8781f, gx + .6, .75, gz, 1.3, 1.2, 2.4); B('metal', 0x1f2321, gx + .6, 1.42, gz, 1.36, .14, 2.46); B('metal', 0x1f2321, gx - .07, .85, gz - .4, .04, .6, .8); B('metal', 0xb01f16, gx - .1, 1.05, gz + .55, .05, .2, .2); C('metal', 0x35302a, gx + .9, 1.9, gz + .8, .07, 1); solid(gx + .6, gz, 1.4, 2.5, 1.5);
  for (const s of [-1, 1]) { B('wall', 0x6d6a5e, s * 8.6, 2.4, GATE_Z, 2.9, 4.8, .8); solid(s * 8.6, GATE_Z, 2.9, .8, 5); }
  B('metal', 0x3a403d, 0, 5, GATE_Z, 15, .5, .5);
  const gl = []; for (let i = 0; i < 25; i++) gl.push(part(prim.box, 0x6e2f22, [-7 + i * .585, 2.4, 0], [0, 0, 0], [.09, 4.7, .09])); for (const y of [.35, 1.7, 3.1, 4.5]) gl.push(part(prim.box, 0x57261c, [0, y, 0], [0, 0, 0], [14.2, .13, .07]));
  gate.mesh = new THREE.Mesh(mergeGeometries(gl), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .4 })); gate.mesh.position.z = GATE_Z; gate.mesh.castShadow = true; scene.add(gate.mesh);
  gate.box = solid(0, GATE_Z, 14.4, .5, 5);
  const T = signTex('BẾN XE LIÊN TỈNH', '#0d3f66', '#ffffff'), bs = new THREE.Mesh(new THREE.BoxGeometry(8, 1.5, .2), new THREE.MeshStandardMaterial({ map: T, emissive: 0xffffff, emissiveMap: T, emissiveIntensity: .7 })); bs.position.set(0, 6.1, GATE_Z); scene.add(bs);

  /* xe khách giải cứu */
  const bz = END_Z - 5, l = [], p = prim;
  l.push(part(p.box, 0xb8452a, [0, 1.35, 0], [0, 0, 0], [2.5, 1.5, 9.5]), part(p.box, 0xd9d2bd, [0, 2.75, 0], [0, 0, 0], [2.5, 1.35, 9.5]), part(p.box, 0x182023, [0, 2.6, 0], [0, 0, 0], [2.54, .85, 8.9]), part(p.box, 0x182023, [0, 2.4, 4.76], [0, 0, 0], [2.2, 1.2, .04]), part(p.box, 0x2a2c2c, [0, 3.5, -.3], [0, 0, 0], [2, .2, 6]));
  for (const x of [-1, 1]) for (const z of [-3, 3]) l.push(part(p.cyl, 0x111111, [x * 1.15, .5, z], [0, 0, Math.PI / 2], [.5, .35, .5]));
  place(l, 'props', -2.6, bz, 0); solid(-2.6, bz, 2.7, 9.6, 3.5);
  const hl = new THREE.Mesh(mergeGeometries([-1, 1].map(s => { const g = new THREE.BoxGeometry(.4, .22, .05); g.translate(-2.6 + s * .85, .95, bz + 4.79); return g; })), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0c8).multiplyScalar(3) })); scene.add(hl);
  lamps.push({ x: -2.6, y: 1.6, z: bz + 7, c: 0xffefc4, i: 130, r: 24, main: 1 });

  /* đồ tiếp tế */
  const crate = (x, z) => { B('props', 0x3f4a33, x, .35, z, 1.1, .7, .7); B('props', 0xd4c9a2, x, .45, z + .36, .5, .18, .01); B('props', 0x9f1c17, x - .2, .82, z, .34, .22, .26); solid(x, z, 1.1, .7, .75); supplies.push(new THREE.Vector3(x, 0, z)); };
  crate(-6.3, .5); crate(7.9, -44); crate(3.4, -92.5);

  const mats = { props: { roughness: .5, metalness: .12 }, wall: { roughness: .9 }, metal: { roughness: .45, metalness: .5 }, leaf: { roughness: .8, flatShading: true }, paint: { roughness: .6 } };
  for (const k in batch) { const list = batch[k].map(g => g.index ? g.toNonIndexed() : g); const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ vertexColors: true, ...mats[k] })); m.castShadow = k !== 'paint' && k !== 'wall'; m.receiveShadow = true; scene.add(m); }

  /* bầu trời */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 c=mix(vec3(.052,.062,.055),vec3(.008,.014,.018),smoothstep(0.,.55,h));c+=vec3(.16,.06,.02)*exp(-h*7.)*max(0.,-d.z)*.7;gl_FragColor=vec4(c,1.);}' }));
  scene.add(sky); return { sky };
}

/* ---------- tìm đường: bản đồ hướng (flow field) ô 1m ---------- */
const GX = 46, GZ = 176, OX = -23, OZ = -166;
const blocked = new Uint8Array(GX * GZ);
export function bakeGrid() {
  blocked.fill(0);
  for (const b of colliders) if (b.on !== false && b.h > .6) for (let z = Math.floor(b.z0 - .3 - OZ); z <= b.z1 + .3 - OZ; z++) for (let x = Math.floor(b.x0 - .3 - OX); x <= b.x1 + .3 - OX; x++) {
    if (x < 0 || z < 0 || x >= GX || z >= GZ) continue; const cx = x + .5 + OX, cz = z + .5 + OZ; if (cx > b.x0 - .3 && cx < b.x1 + .3 && cz > b.z0 - .3 && cz < b.z1 + .3) blocked[z * GX + x] = 1;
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
    if (b.on === false || y >= b.h - .05 || p.x < b.x0 - r || p.x > b.x1 + r || p.z < b.z0 - r || p.z > b.z1 + r) continue;
    const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d >= r) continue; hit = true;
    if (d > 1e-5) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
    else { const e = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], m = e.indexOf(Math.min(...e)); if (m === 0) p.x = b.x0 - r; else if (m === 1) p.x = b.x1 + r; else if (m === 2) p.z = b.z0 - r; else p.z = b.z1 + r; }
  }
  return hit;
}
export function floorAt(x, z, y, r = .2) { let f = 0; for (const b of colliders) if (b.on !== false && b.h <= y + .3 && b.h > f && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) f = b.h; return f; }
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
