// Bản chơi thử "Chuyến xe cuối": vòng lặp game, điều khiển, bot, zombie, đạo diễn AI, HUD.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { loadHumans, Rig } from './human.js';
import { makeGun, makeBomb, makeThuoc } from './models.js';
import { GUNS } from './sung.js';
import { LOAI, BAY, DANG, NHAC, chonLoai } from './bay.js';
import * as TR from './truyen.js';
import { cd, khoiTao, apNut, rung } from './caidat.js';
import { taiGiong, dai, phat, im } from './giong.js';
import { THAP, VUA } from './hinh.js';
import * as W from './world.js';
import { taoChoi } from './choi.js';
import { U as SANG, SO_DEN, taiSang, chep } from './sang.js';
import * as A from './assets.js';
import { FX, Sound } from './fx.js';

const $ = s => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const turn = (a, b, k, dt) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * (1 - Math.exp(-k * dt)); };
const touch = matchMedia('(pointer:coarse)').matches;
await Promise.race([Promise.all([700, 800].map(w => document.fonts.load(w + ' 40px "Saira Condensed"', 'PHỞ ĐÊM'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});

const store = { get(k) { try { return localStorage.getItem('cxc.' + k); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem('cxc.' + k) : localStorage.setItem('cxc.' + k, v); } catch { /* trình duyệt chặn lưu thì thôi */ } }, doc(k) { try { return JSON.parse(this.get(k)); } catch { return null; } } };
const MAN = clamp(Math.round(+store.get('man')) || 1, 1, 5), BAN = (await import(`./map/m${MAN}.js`)).default; // màn đang mở, đổi màn thì nạp lại trang cho nhẹ bộ nhớ
let CHE = ['cu', 'giao', 'trum'].includes(store.get('che')) ? store.get('che') : 'truyen';
const HUM = ['nam', 'han', 'khoa', 'minh', ...BAY, 'kl'];
// Bốn vai: chức danh, năng lực. Tên do người chơi tự đặt ở màn hình chính, lưu trong máy.
const BASE = { dmg: 1, head: 1, spd: 1, mag: 1, hoi: 65, sung: 'rifle', rl: 1, rev: 1, gen: 1, kit: 1, bomb: 0 };
const ROLE = {
  nam: { name: 'Nam', role: 'Xung kích', text: 'Súng dài mạnh hơn 20%, băng đạn thêm 25%', ...BASE, dmg: 1.2, mag: 1.25 },
  han: { name: 'Hân', role: 'Trinh sát', text: 'Chạy nhanh hơn 15%, bắn trúng đầu mạnh hơn 50%', ...BASE, sung: 'dmr', spd: 1.15, head: 1.5 },
  khoa: { name: 'Khoa', role: 'Thợ máy', text: 'Bật máy nhanh gấp đôi, nạp đạn nhanh hơn 25%, thêm 1 bom dụ', ...BASE, sung: 'shotgun', gen: .5, rl: .75, bomb: 1 },
  minh: { name: 'Minh', role: 'Quân y', text: 'Cứu đồng đội nhanh gấp đôi, mang 2 túi, băng bó hồi đầy máu', ...BASE, sung: 'smg', hoi: 100, rev: .5, kit: 2 },
};
const names = Object.fromEntries(Object.keys(ROLE).map(k => [k, (store.get('ten.' + k) || ROLE[k].name).slice(0, 14)])), esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
await Promise.all([taiSang(MAN), A.loadAll(v => { $('#play').textContent = `Đang tải ${Math.round(v * 100)}%`; }, BAN.CAN), loadHumans(HUM)]).catch(e => { $('#play').textContent = 'Không tải được, thử mở lại trang'; throw e; });
const human = k => new Rig(k);
/* ---------- dựng hình ---------- */
const canvas = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: THAP, powerPreference: 'high-performance', preserveDrawingBuffer: false });
renderer.shadowMap.enabled = !THAP; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THAP ? THREE.CustomToneMapping : THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = (THAP ? 1.75 : 1.45) * cd.sang;
const scene = new THREE.Scene(); scene.background = new THREE.Color(BAN.suong.nen); scene.fog = new THREE.FogExp2(BAN.suong.mau, .026);
const cam = new THREE.PerspectiveCamera(74, 1, .04, 400); scene.add(cam);
const world = W.buildWorld(scene, BAN); W.bakeGrid();
{ // phản chiếu môi trường cho mặt đường ướt
  const s = new THREE.Scene(), add = (c, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); s.add(m); };
  s.background = new THREE.Color(0x0b1110); for (let i = 0; i < 7; i++) { add(new THREE.Color(0xff9a45).multiplyScalar(7), 5, 5, -24 + i * 8, .8, .3, .8); add(new THREE.Color([0xb02a20, 0x2f8d63, 0x9a3b80, 0xc9a13d][i % 4]).multiplyScalar(2), -8, 3, -22 + i * 7, .4, 2.4, 1); }
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, .02).texture; scene.environmentIntensity = THAP ? .1 : .13; p.dispose();
}
scene.add(new THREE.HemisphereLight(...(BAN.vom || [0x9fb9c6, 0x39362f, 1.15])));
const moon = new THREE.DirectionalLight(0xa4c4d8, BAN.trang); moon.castShadow = !THAP && !VUA; moon.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 70 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .03; scene.add(moon, moon.target);
const flash = new THREE.SpotLight(0xf6efdc, 34, 50, .5, .85, 1.05); flash.castShadow = !THAP; flash.shadow.mapSize.set(touch ? 512 : 1024, touch ? 512 : 1024); flash.shadow.camera.near = .6; flash.shadow.bias = -.002; { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); const G = g.createRadialGradient(128, 128, 0, 128, 128, 126); for (const [a, v] of [[0, 255], [.28, 235], [.36, 120], [.5, 105], [.56, 150], [.62, 70], [1, 0]]) G.addColorStop(a, `rgb(${v},${v},${v})`); g.fillStyle = G; g.fillRect(0, 0, 256, 256); flash.map = new THREE.CanvasTexture(c); } flash.position.set(.15, -.12, .1); flash.target.position.set(0, 0, -10); cam.add(flash, flash.target);
const muzzle = new THREE.PointLight(0xffb45e, 0, THAP ? 22 : 13, 1.8); scene.add(muzzle); let muzzleT = 0;
const boomL = THAP ? muzzle : new THREE.PointLight(0xff8a35, 0, 34, 1.6); scene.add(boomL);
let diu = cd.diu; // dịu mắt: chớp lửa súng nhẹ, ít rung, ít nhiễu hạt
if (THAP) { // trời mây tính một lần vào ảnh khối, khỏi tính lại từng điểm ảnh mỗi khung hình
  const rt = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false }), cc = new THREE.CubeCamera(1, 400, rt), sc = new THREE.Scene(), cu = world.sky.material, tm_ = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; scene.remove(world.sky); world.sky.position.set(0, 0, 0); sc.add(world.sky); cc.update(renderer, sc); renderer.toneMapping = tm_; scene.add(world.sky);
  world.sky.material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { k: { value: rt.texture } }, vertexShader: cu.vertexShader, fragmentShader: `varying vec3 p;uniform samplerCube k;void main(){gl_FragColor=vec4(textureCube(k,vec3(p.x,p.y,p.z)).rgb,1.);\n${BAN.troi ? '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n' : ''}}` }); world.sky.renderOrder = 5; world.sky.material.depthTest = true;
}
const denM = new THREE.Color(); // đèn soi bóng xuống đường ướt: chọn các đèn gần, đổi êm
const soi = [...Array(SO_DEN)].map(() => ({ s: null, v: 0 }));
function updateLamps(dt) {
  const c = cam.position, near = W.lamps.map(s => ({ s, d: Math.hypot(s.x - c.x, s.z - c.z) - Math.min(26, s.i * .25) })).sort((a, b) => a.d - b.d).slice(0, SO_DEN).map(o => o.s);
  soi.forEach((p, i) => { if (p.s && !near.includes(p.s)) { p.v -= dt * 2; if (p.v <= 0) p.s = null; } else if (p.s) p.v = Math.min(1, p.v + dt * 2); if (!p.s) { const s = near.find(n => !soi.some(q => q.s === n)); if (s) { p.s = s; p.v = 0; } } if (p.s) { SANG.uDen.value[i].set(p.s.x, p.s.y, p.s.z, Math.max(0, p.v)); SANG.uMau.value[i].copy(denM.set(p.s.c)).multiplyScalar(p.s.i * .05); } else SANG.uDen.value[i].w = 0; });
}
const fx = new FX(scene), snd = new Sound();

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: touch ? 0 : 4 }));
composer.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .26, .6, 1); composer.addPass(bloom); composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, nh: { value: .012 }, hurt: { value: 0 }, asp: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,hurt,nh;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 c=u-.5;float r=dot(c,c);vec3 k=vec3(texture2D(tDiffuse,u+c*r*.005).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-c*r*.005).b);
  float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,.72-hurt*.5);k=mix(k*vec3(.9,1.02,1.02),k*vec3(1.05,1.,.93),smoothstep(.08,.6,l));k=k*1.1-.006;
  k*=1.-r*(1.35+hurt*.6);k+=(h(floor(u*900.)+floor(t*12.)*.017)-.5)*nh;gl_FragColor=vec4(k,1.);}` }); composer.addPass(grade);
const PRX = Math.min(devicePixelRatio, THAP ? 2 : 1.75), PRN = Math.min(PRX, .8); let tranPR = PRX, pr = Math.min(PRX, THAP ? 1.1 : 1.5); // độ nét: tự hạ khi máy đuối, tự nâng khi dư sức
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); if (!THAP) { composer.setPixelRatio(pr); composer.setSize(w, h); } cam.aspect = w / h; cam.updateProjectionMatrix(); fx.pts.material.uniforms.h.value = h * pr; }
addEventListener('resize', resize);

/* ---------- nhân vật ---------- */
const DIF = [{ hp: 45, dmg: 3, horde: 9, max: 17 }, { hp: 55, dmg: 5.5, horde: 13, max: 22 }, { hp: 65, dmg: 9, horde: 17, max: 27 }];
let dif = 1, third = false, D = DIF[1];
const game = { on: false, t: 0, over: false, paused: false };
const GP = { R: [.015, -.075, .1], L: [-.045, -.09, .085], rr: 0, lr: 0 };
class Survivor {
  constructor(key) { Object.assign(this, { key, pos: V(), vel: V(), yaw: 0, pitch: 0 }); this.body = human(key); this.cay = {}; this.cam_(ROLE[key].sung); scene.add(this.body.root); }
  cam_(k) { // đổi cây súng đang cầm trên người
    if (this.gun) this.gun.visible = false; this.loai = k; const g = this.gun = this.cay[k] ||= Object.assign(makeGun(k), {}); if (!g.parent) { g.position.set(.1, this.body.R.ua.position.y - .13, k === 'pistol' ? -.42 : -.3); g.rotation.set(0, .28, 0); if (k === 'pistol') g.userData.grip = GP; this.body.spine.add(g); } g.visible = true; this.body.gun = g;
  }
  get perk() { return ROLE[this.key]; }
  get name() { return names[this.key]; }
  reset(x, z) { this.pos.set(x, 0, z); this.cam_(this.perk.sung); this.vel.set(0, 0, 0); this.yaw = 0; this.pitch = 0; Object.assign(this, { hp: 100, down: false, bleed: 0, rev: 0, kills: 0, heads: 0, shots: 0, hits: 0, cd: 0, mag: magB(this), rl: 0, thuoc: 1, cham: 0, cuu: 0, target: null, talk: 0, kick: 0, retarget: 0, medkit: this.perk.kit }); }
  hurt(n) { if (this.hp <= 0 && !this.down) return; if (this === P) n *= nang.giap; if (this.down) n *= .5; this.hp -= n; if (this === P) { snd.hurt(); hurtV = Math.min(1, hurtV + .55); director.stress += n * .02; punch.x += .012; if (healT > 0) healT = 0; rung(n > 12 ? 90 : 45); } if (this.hp <= 0) { if (!this.down) { this.down = true; this.hp = 100; this.bleed = 45; this.rev = 0; const f = bots.find(b => !b.down && !b.gone); if (this !== P || f) say(this === P ? f.key : this.key, TR.HO[this === P ? 'cuu' : 'guc'][0], 0, true); } else this.dead(); } }
  dead() { this.hp = 0; this.gone = true; }
}
const P = new Survivor('nam'), bots = ['han', 'khoa', 'minh'].map(k => new Survivor(k)), team = [P, ...bots], bySrc = {};
const magB = s => Math.max(1, Math.round(GUNS[s.perk.sung].mag * s.perk.mag)), link = () => { for (const s of team) bySrc[s.key] = s; }; link();
function choose(k) { // người chơi nhận vai k, vai cũ giao lại cho máy
  const b = bots.find(b => b.key === k); if (b) for (const f of ['key', 'body', 'gun', 'cay', 'loai']) [P[f], b[f]] = [b[f], P[f]];
  link(); armsOf(k); store.set('vai', k);
}
const eye = s => V(s.pos.x, s.pos.y + (s.down ? .6 : s === P ? eyeH : 1.58), s.pos.z);
const fp = { root: new THREE.Group() }; const armSet = {}, fpOff = V(); let fpArms;
{ for (const k in GUNS) { fp[k] = makeGun(k); fp[k].material = chep(fp[k].material); fp[k].material.color.multiplyScalar(THAP ? 1.5 : k === 'pistol' ? 1.25 : 1.7); fp[k].material.envMapIntensity = 2.2; fp[k].userData.grip = k === 'pistol' ? GP : { R: [.03, -.115, .2], L: [-.05, k === 'smg' ? -.11 : -.09, k === 'shotgun' ? -.14 : -.1], rr: 0, lr: 0 }; fp.root.add(fp[k]); } fp.root.traverse(o => { o.castShadow = false; o.frustumCulled = false; }); cam.add(fp.root); armsOf('nam'); }
function armsOf(k) { // hai tay của vai đang chơi ở góc nhìn thứ nhất
  if (fpArms) fpArms.root.visible = false; if (!(fpArms = armSet[k])) { fpArms = armSet[k] = new Rig(k, { arms: true }); fpArms.root.traverse(o => { o.castShadow = false; o.frustumCulled = false; }); fp.root.add(fpArms.root); }
  const p = fpArms.set.info.piv; fpArms.root.visible = true; fpArms.root.position.set(0, -p.Rua[1] - .2, -.02 - p.Rua[2]); fpOff.set(...p.spine).add(fpArms.root.position);
}
const star = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float a=atan(u.y,u.x),r=length(u)*2.;float s=max(0.,1.-r/(.45+.4*abs(sin(a*2.5+1.))));gl_FragColor=vec4(vec3(1.5,.9,.36)*s*s*1.6,1.);}' })); star.visible = false; scene.add(star);

/* ---------- zombie ---------- */
const zs = [], POOL = [], up3 = V(0, 1, 0);
function spawn(x, z, o = {}) {
  const kind = o.brute ? 'kl' : o.kind || chonLoai(BAN.kho(clamp((W.START_Z - P.pos.z) / (W.START_Z - W.END_Z), 0, 1)), zs, dif), T = LOAI[kind]; let q = POOL.find(p => !p.used && p.kind === kind); if (!q) { q = { body: new Rig(kind), kind, brute: kind === 'kl' }; scene.add(q.body.root); POOL.push(q); }
  const size = (T.to || 1) * (o.brute ? 1.02 : rnd(.96, 1.04)) * (o.to || 1), sc = size * q.body.set.info.eye / 1.56, hp = (o.brute ? 1500 + dif * 500 : D.hp * T.hp) * (o.mau || 1); // sc: tỉ lệ vùng trúng đạn
  q.body.root.scale.setScalar(size); q.body.head.scale.setScalar(1); q.body.root.visible = true; q.body.tilt.rotation.set(0, 0, 0); q.body.tilt.position.set(0, 0, 0);
  Object.assign(q, { used: true, T, nl: T.nl, dang: DANG[T.dang || 0], pos: V(x, 0, z), vel: V(), sc, yaw: o.yaw ?? Math.random() * 6.3, hp, full: hp, state: o.aggro ? 'chase' : 'idle', speed: rnd(...T.spd) * (DEM[dem].nhanh || 1), v: 0, seed: Math.random() * 100, atk: 0, st: 0, dead: 0, air: null, cd: 0, wander: rnd(1, 4), gT: rnd(1, 8), dir: V(), vai: [0, -1, 1][zs.length % 3], sT: Math.random() * .3, wakeT: 0, xem: 0, tg: null, tT: 0, lung: 0, lc: rnd(1, 3), dien: 0, buff: 0, mu: T.mu || 0, huT: rnd(3, 6), hu: 0, huc: 0, hT: T.nl === 'vo' ? .2 : rnd(1.5, 4), lay: 0, vy: 0, rinh: T.nl === 'rinh', nhac: 0, ho: 0, old: null, chk: 0, pool: 0, go: false, los: false });
  zs.push(q); return q;
}
function kill(z, dir, power, by, head, blast) { if (z.brute) botNoi('to');
  z.dead = .001; z.state = 'dead'; if (by) { by.kills++; if (head) by.heads++; if (by === P && nang.hut) P.hp = Math.min(100, P.hp + nang.hut); }
  const k = blast ? 1 : clamp(power / 80, .2, .6); z.air = V(dir.x * 5 * k + z.vel.x * .3, blast ? 5 + Math.random() * 3 : 1.3 * k, dir.z * 5 * k + z.vel.z * .3); if (blast) z.air.multiplyScalar(1.3);
  const rel = z.yaw - Math.atan2(-dir.x, -dir.z); z.fall = z.T.dang ? -1 : Math.cos(rel) < 0 ? 1 : -1; z.spin = rnd(-1, 1) * (blast ? 5 : 1.2);
  if (head && !z.brute && !z.T.mu) { z.body.head.scale.setScalar(.001); for (let i = 0; i < 3; i++) fx.blood(headPos(z), dir, 9); }
  if (z.brute || z.T.toi === 1) director.stress = Math.max(0, director.stress - .2); if (Math.random() < .5) snd.growl(.25);
}
const headPos = z => { const l = z.dang.f * (z.T.dang ? 1 : z.state === 'chase' ? 1 : .5); return V(z.pos.x - Math.sin(z.yaw) * l * z.sc, z.pos.y + (z.dang.h + (!z.T.dang && z.state !== 'chase' ? .1 : 0)) * z.sc, z.pos.z - Math.cos(z.yaw) * l * z.sc); };
const xa = (z, p) => Math.hypot(p.x - z.pos.x, p.z - z.pos.z), gan = (z, p, r) => clamp(1 - xa(z, p) / r, 0, 1);
function wake(z, lan = true) { // phát hiện mồi, gọi các con đứng gần
  if (z.dead || z.state === 'chase') return; z.state = 'chase'; z.wakeT = 0; z.xem = 0; snd.growl(gan(z, P.pos, 25)); if (!lan) return;
  for (const o of zs) if (o !== z && o.state === 'idle' && !o.rinh && !o.wakeT && xa(o, z.pos) < 9) o.wakeT = rnd(.25, 1.1);
}
function noise(p, r) { // tiếng động: gần thì lao tới, xa thì mò đến xem. Đang có sấm thì gần như không nghe thấy
  if (sam.on > 0) r *= .15;
  for (const z of zs) { if (z.state !== 'idle' || z.rinh) continue; const d = xa(z, p), q = r * z.T.tai; if (d > q) continue; if (d < q * .5) { if (!z.wakeT) z.wakeT = rnd(.15, .8); } else { z.xem = rnd(5, 9); z.xx = p.x + rnd(-3, 3); z.xz = p.z + rnd(-3, 3); } }
}
function goi(p, r) { // tiếng kêu lạ: chỉ mò tới xem, chưa phát hiện ra mình
  for (const z of zs) { if (z.state !== 'idle' || (z.rinh && z.nl === 'rinh') || xa(z, p) > r) continue; z.rinh = false; z.xem = rnd(5, 8); z.xx = p.x + rnd(-1.8, 1.8); z.xz = p.z + rnd(-1.8, 1.8); }
}
const moiGan = (z, d) => { // nguồn tiếng đang dụ được con này
  if (z.brute || z.nl === 'rinh') return null; let b = null, bq = 1e9; if (bomb.live) { const q = xa(z, bomb.pos); if (q < 26) { b = bomb.pos; bq = q; } }
  if (d > 3.2) for (const v of vat) if (v.keu > 0) { const q = xa(z, v.pos); if (q < v.r && q < bq) { b = v.pos; bq = q; } } return b && { pos: b, q: bq };
};
const thay = (z, s) => { const o = headPos(z), e = eye(s).sub(o), l = e.length(); return l < .5 || W.rayBoxes(o, e.divideScalar(l), l).t >= l - .15; };
function nhinThay(z, s) { // tầm nhìn: cúi thì khó thấy, bật đèn pin thì thấy từ xa
  const dx = s.pos.x - z.pos.x, dz = s.pos.z - z.pos.z, d = Math.hypot(dx, dz), t = z.T.mat * DEM[dem].nhin * (z.xem > 0 && vat.some(v => v.keu > 0 && xa(z, v.pos) < v.r) ? .45 : 1) * ((s.crouch || 0) > .5 ? .55 : 1) * (s === P && flash.visible ? 1.35 : 1); if (d > t) return false;
  if (d > (s !== P ? .8 : s.crouch > .5 ? .3 : Math.hypot(s.vel.x, s.vel.z) > 5 ? 3.2 : 1.1) && (-Math.sin(z.yaw) * dx - Math.cos(z.yaw) * dz) / d < -.15) return false; return thay(z, s);
}
function hitZ(z, dmg, dir, by, head, pt) {
  if (z.dead) return; if (head && z.mu > 0) { z.mu--; dmg *= .22; fx.spark(pt || headPos(z), [-dir.x, .4, -dir.z]); snd.noise(.2, .1, 3400, 'highpass'); if (!z.mu && by === P) rieng('mu'); }
  if (z.ho > game.t) dmg *= 2; z.hp -= dmg; wake(z); z.rinh = false; if (z.nl !== 'tru' && !z.brute) { z.st = Math.min(1, z.st + (z.huc > 0 ? .1 : .5)); if (z.huc <= 0) z.vel.addScaledVector(dir, 1.1); } if (z.hu > 0 && dmg > 15) { z.hu = 0; z.huT = 9; z.lay = 1; }
  if (z.nl === 'dien' && !z.dien && z.hp > 0) { z.dien = 1; snd.gam(gan(z, P.pos, 30)); }
  fx.blood(pt || headPos(z), dir, 7); if (by) by.hits++; if (Math.random() < .4) fx.decal(V(z.pos.x + dir.x * rnd(.3, 1.4), .015, z.pos.z + dir.z * rnd(.3, 1.4)), [0, 1, 0], .7);
  if (z.hp <= 0) { kill(z, dir, dmg, by, head); return true; }
}
function rayZ(o, d, max) { // trả về các zombie bị xuyên, gần trước
  const out = [], hp = V(), a = V();
  for (const z of zs) { if (z.dead) continue; const s = z.sc, G = z.dang; a.set(z.pos.x - o.x, 0, z.pos.z - o.z); if (a.x * d.x + a.z * d.z < -1) continue; hp.copy(headPos(z)).sub(o); let t = hp.dot(d);
    if (t > 0 && t < max && hp.lengthSq() - t * t < ((z.T.dang ? .2 : .17) * s) ** 2) { out.push({ z, t, head: true }); continue; }
    const dh = Math.hypot(d.x, d.z) || 1e-6; t = (a.x * d.x + a.z * d.z) / (dh * dh); if (t <= 0 || t > max) continue; const y = o.y + d.y * t - z.pos.y, px = d.x * t - a.x, pz = d.z * t - a.z; if (y > (z.T.dang ? -.12 : .02) && y < G.b * s && Math.hypot(px, pz) < (z.T.dang || y > .85 * s ? G.r : .22) * s * (z.brute || z.nl === 'tru' || z.nl === 'huc' ? 1.3 : 1)) out.push({ z, t, head: false }); }
  return out.sort((a, b) => a.t - b.t);
}
const flowS = new W.Flow(), flowP = new W.Flow(); let flowT = 0;
function chonMoi(z) { // mỗi con cân nhắc mồi: gần, ồn, yếu; bớt dồn vào người đã gục
  let best = null, bq = 1e9; for (const s of team) { if (s.gone) continue; const d = xa(z, s.pos), q = (z.nl === 'yeu' ? 4 + s.hp * .16 + d * .35 : d) + (s.down ? 5 : 0) - (s === z.tg ? 1.5 : 0) - (s === P && fireT > 0 ? 2 : 0); if (q < bq) { bq = q; best = s; } } return best;
}
function neTrung(z) { if (z.ho > game.t) return; z.lay = z.brute ? .9 : 1.5; z.ho = game.t + 1.6; z.huc = 0; z.atk = 0; neDep++; neC = Math.min(neC, .15); alert('Né đẹp!'); snd.tone(.16, .25, 700, 1300, 'triangle'); rung(25); }
function don(z, s, dmg, day = 0) { // trúng đòn
  if (s === P && neT > 0) { // né đúng lúc: con đánh hụt lảo đảo, ăn đòn gấp đôi
    neTrung(z); return;
  }
  if (s === P) { huongT = 1.3; huongP = z.pos; } s.hurt(dmg * choi.gat()); if (day) { s.vel.set(z.dir.x * day, 0, z.dir.z * day); s.vy = 2.6; if (s === P) shake = Math.max(shake, .5); } if (z.nl === 'chop') s.cham = 1.6;
}
function updateZ(z, dt) {
  const b = z.body, r = b.root, T = z.T, dang = T.dang || 0;
  if (z.dead) {
    z.dead += dt; if (z.air) { z.air.y -= 11 * dt; z.pos.addScaledVector(z.air, dt); W.resolve(z.pos, .3, z.pos.y); if (z.pos.y <= 0) { z.pos.y = 0; z.air.y = 0; z.air.x *= .82; z.air.z *= .82; if (!z.pool) { z.pool = 1; fx.decal(z.pos, [0, 1, 0], 1.7); } } }
    b.limp(1 - Math.exp(-dt * 9), z.seed); b.tilt.rotation.x = damp(b.tilt.rotation.x, 1.52 * z.fall, 7, dt); b.tilt.position.y = damp(b.tilt.position.y, .13, 7, dt); b.tilt.position.z = damp(b.tilt.position.z, dang ? .9 : 0, 7, dt); z.yaw += z.spin * dt * Math.max(0, 1 - z.dead); r.position.copy(z.pos); r.rotation.y = z.yaw;
    if (z.dead > 11) r.position.y -= (z.dead - 11) * .3; return z.dead < 13;
  }
  z.st = Math.max(0, z.st - dt * 2.4); z.cd -= dt; z.lc -= dt; z.hT -= dt; z.huT -= dt; z.lay = Math.max(0, z.lay - dt); z.buff = Math.max(0, z.buff - dt); z.sT -= dt; let want = 0, tele = false; const cam_ = z.sT < 0; if (cam_) z.sT = .28;
  if ((z.tT -= dt) < 0 || !z.tg || z.tg.gone) { z.tT = .5; z.tg = chonMoi(z); } const s = z.tg; if (!s) { dang ? b.thap(dang, 0, dt, game.t, z.seed, 0, 0) : b.zombie(0, dt, game.t, z.seed, 0, 0); return true; } let d = xa(z, s.pos);
  if (z.state === 'idle') {
    if (z.wakeT > 0 && (z.wakeT -= dt) <= 0) wake(z, false);
    if (z.rinh) { const c = team.filter(q => !q.gone).sort((a, b) => xa(z, a.pos) - xa(z, b.pos))[0], q = xa(z, c.pos); if (cam_ && (q < 5.5 || (q < T.mat + 5 && c === P && !dangNhin(z)) && q < 10) && thay(z, c)) { z.rinh = false; z.lao = 1; wake(z); } else z.yaw = turn(z.yaw, Math.atan2(z.pos.x - c.pos.x, z.pos.z - c.pos.z), 1, dt); }
    else {
      if (cam_) for (const q of team) if (!q.gone && nhinThay(z, q)) { z.tg = q; z.wakeT ||= rnd(.05, .35); break; }
      if (z.xem > 0) { z.xem -= dt; const q = Math.hypot(z.xx - z.pos.x, z.xz - z.pos.z); if (q > 1) { want = 1.7; z.dir.set((z.xx - z.pos.x) / q, 0, (z.xz - z.pos.z) / q); z.yaw = turn(z.yaw, Math.atan2(-z.dir.x, -z.dir.z), 5, dt); } else z.yaw += Math.sin(game.t * 1.4 + z.seed) * dt * 1.2; }
      else { z.wander -= dt; if (z.wander < 0) { z.wander = rnd(2, 6); z.go = Math.random() < .5; z.aim = Math.random() * 6.3; } if (z.go) { want = .55; z.yaw = turn(z.yaw, z.aim, 2, dt); z.dir.set(-Math.sin(z.yaw), 0, -Math.cos(z.yaw)); } }
    }
  } else {
    if (cam_) { z.los = d < 24 && thay(z, s); if (!z.nhac && z.los && xa(z, P.pos) < 20 && NHAC[z.kind]) { z.nhac = 1; const [w, c] = NHAC[z.kind]; once('l-' + z.kind, () => { const n = bySrc[w]; say(n === P || n.gone || n.down ? bots.find(q => !q.gone && !q.down)?.key || w : w, c, 2.8, true); }); } }
    let tx = s.pos, bomDu = false; { const m = moiGan(z, d); if (m) { tx = m.pos; bomDu = true; d = m.q + 1.2; } }
    let sp = z.speed * (1 + z.dien * .85) * (z.buff > 0 ? 1.22 : 1) * (z.brute && z.hp < z.full * .5 ? 1.35 : 1); if (z.nl === 'len') sp *= d > 5 && s === P && dangNhin(z) ? .62 : 1.3;
    z.dir.set(tx.x - z.pos.x, 0, tx.z - z.pos.z).normalize(); const thang = z.los && d < 9;
    if (!thang && d > 2.5 && !bomDu) { const o = V(z.pos.x, 0, z.pos.z); if (flowS.dir(z.pos.x, z.pos.z, o)) { z.dir.x = o.x; z.dir.z = o.z; } }
    if (!bomDu) { // toả hai cánh khi còn xa, đứng vây quanh khi đã gần
      const sr = z.nl === 'len' ? 1.15 : z.nl === 'bay' || z.canh > 0 ? 1 : .55; if (z.canh > 0) z.canh -= dt; if (z.vai && d > 3.5) z.dir.applyAxisAngle(up3, z.vai * sr * clamp((d - 3.5) / 7, 0, 1)); if (z.nl === 'ne' && d > 4) z.dir.applyAxisAngle(up3, Math.sin(game.t * 5.2 + z.seed) * .75);
    }
    const reach = z.brute ? 1.95 : dang ? 1.35 : 1.2; want = d < reach * .78 ? 0 : sp * (1 - z.st * .8); if (z.lay > 0) want = 0;
    // năng lực riêng
    if (z.nl === 'kich' && cam_) { for (const o of zs) if (o !== z && !o.dead && xa(o, z.pos) < 8) { o.buff = .6; o.hp = Math.min(o.full, o.hp + o.full * .03); } if (d > 5 && d < 11) want *= .35; }
    if (z.nl === 'bay' && cam_) for (const o of zs) if (o !== z && !o.dead && o.vai && xa(o, z.pos) < 12) o.canh = .8;
    if (z.nl === 'hu') { if (z.hu > 0) { z.hu -= dt; want = 0; tele = true; if (z.hu <= 0) { director.queue += 5 + dif * 2; z.huT = rnd(18, 26); alert('Nó hú gọi bầy!'); } } else if (z.huT < 0 && z.los && d < 17 && !bomDu) { z.hu = 1.8; snd.hu(.4 + gan(z, P.pos, 30)); } else if (d < 9 && z.los) { z.dir.multiplyScalar(-1); want = sp * .8; } else if (d < 13) want = 0; }
    if (z.nl === 'huc') { const k = z.brute ? 9 : 5;
      if (z.lui > 0) { z.lui -= dt; want = 0; tele = true; z.yaw = turn(z.yaw, Math.atan2(z.pos.x - s.pos.x, z.pos.z - s.pos.z), 7, dt); if (z.lui <= 0) { z.huc = 1.25; z.hd = V(s.pos.x - z.pos.x, 0, s.pos.z - z.pos.z).normalize(); z.trung = false; } }
      else if (z.huc > 0) { z.huc -= dt; z.dir.copy(z.hd); want = z.v = z.brute ? 8.5 : 10.5; if (!z.trung) for (const q of team) if (!q.gone && !q.down && xa(z, q.pos) < 1.35) { z.trung = true; don(z, q, D.dmg * T.dmg * (z.brute ? 3.2 : 2), 9); z.huc = Math.min(z.huc, .15); } }
      else if (z.hT < 0 && z.los && d > 4.5 && d < 13 && !bomDu) { z.lui = .85; z.hT = rnd(k, k + 5); snd.gam(.4 + gan(z, P.pos, 26)); } }
    if (z.nl === 'vo' && z.pos.y <= 0 && z.hT < 0 && z.los && d > 3 && d < 7.2 && !bomDu) { z.hT = rnd(3.5, 6); z.vy = 4.3; z.nhay = 1; z.trung = false; z.vel.set(0, 0, 0); z.nd = V(s.pos.x - z.pos.x, 0, s.pos.z - z.pos.z).multiplyScalar(1.45); snd.growl(.5 + gan(z, P.pos, 20)); }
    if (z.nhay) { z.vy -= 13 * dt; z.pos.y += z.vy * dt; z.dir.copy(z.nd).normalize(); want = z.v = z.nd.length(); if (!z.trung) for (const q of team) if (!q.gone && xa(z, q.pos) < 1.05 && Math.abs(q.pos.y - z.pos.y) < 1.6) { z.trung = true; don(z, q, D.dmg * T.dmg * 1.4, 3); q.cham = .8; } if (z.pos.y <= 0) { z.pos.y = 0; z.vy = 0; z.nhay = 0; z.v = 1; z.lay = .35; } }
    // lao người ở cự ly gần rồi đánh
    if (!z.nhay && !(z.huc > 0) && !(z.lui > 0) && z.lc < 0 && d > 1.7 && d < 3.6 && z.st < .3 && !bomDu && z.nl !== 'hu') { z.lung = .3; z.lc = rnd(2, 4.2); } if (z.lung > 0) { z.lung -= dt; want = Math.max(want, 6.4); z.v = damp(z.v, want, 14, dt); }
    if (!(z.lui > 0)) z.yaw = turn(z.yaw, z.nl === 'hu' && z.los ? Math.atan2(z.pos.x - s.pos.x, z.pos.z - s.pos.z) : Math.atan2(-z.dir.x, -z.dir.z), 9, dt);
    if (!bomDu && d < reach && z.cd <= 0 && z.atk <= 0 && z.lay <= 0 && !(z.huc > 0) && !z.nhay && Math.abs(s.pos.y - z.pos.y) < 1.9) { z.atk = .001; z.cd = z.brute ? 1.4 : rnd(.75, 1); z.did = false; }
    z.gT -= dt; if (z.gT < 0) { z.gT = rnd(3, 9); if (z.nl !== 'len') snd.growl(gan(z, P.pos, 28) * (z.brute ? 2 : 1)); }
    if (z.atk > 0) { z.atk += dt * (z.brute ? 1.5 : 2.2); if (!z.did && z.atk > .5) { z.did = true; if (d < (z.brute ? 2.4 : 1.55)) { don(z, s, z.brute ? 22 : D.dmg * T.dmg * (z.lao ? 3 : 1), z.brute ? 10 : 0); z.lao = 0; } } if (z.atk >= 1) z.atk = 0; }
  }
  z.v = damp(z.v, want, z.huc > 0 || z.nhay ? 30 : 6, dt); z.vel.multiplyScalar(Math.exp(-6 * dt)); z.pos.x += (z.dir.x * z.v + z.vel.x) * dt; z.pos.z += (z.dir.z * z.v + z.vel.z) * dt;
  if (z.state === 'chase' && d > 12) { z.chk += dt; if (z.chk > 4) { const m = z.old ? Math.hypot(z.old.x - z.pos.x, z.old.z - z.pos.z) : 9; z.old = z.pos.clone(); z.chk = 0; if (m < .8 && !z.brute && z.nl !== 'hu') return false; } } else { z.chk = 0; z.old = null; } // kẹt lâu ở xa: thu hồi
  for (const o of zs) if (o !== z && !o.dead) { const dx = z.pos.x - o.pos.x, dz = z.pos.z - o.pos.z, q = dx * dx + dz * dz, m = z.brute || o.brute ? 1 : .64; if (q < m * m && q > 1e-5) { const l = Math.sqrt(q), k = (m - l) * .4 * (z.brute || z.huc > 0 ? .1 : 1); z.pos.x += dx / l * k; z.pos.z += dz / l * k; } }
  const y0 = z.pos.y; if (W.resolve(z.pos, z.brute ? .5 : .3, y0) && z.huc > 0 && z.huc < 1.1) { z.huc = 0; z.v = 0; z.lay = z.brute ? .8 : 1.9; shake = Math.max(shake, .25 * gan(z, P.pos, 14)); snd.noise(.5 * gan(z, P.pos, 26), .25, 420); }
  if (z.hu > 0 || z.lui > 0) b.hu(game.t); else if (dang) b.thap(dang, z.v, dt, game.t, z.seed, z.nhay ? .5 : z.atk, z.st + z.lay * .5); else b.zombie(z.rinh ? 0 : z.v, dt, z.rinh ? 0 : game.t, z.seed, z.atk, Math.min(1, z.st + z.lay)); b.tilt.position.y += dang ? 0 : 0; r.position.copy(z.pos); r.rotation.y = z.yaw; return true;
}
const dangNhin = z => { const dx = z.pos.x - P.pos.x, dz = z.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1; return (-Math.sin(P.yaw) * dx - Math.cos(P.yaw) * dz) / d > .72; };

/* ---------- đêm nay: mỗi trận một kiểu trời, sấm che được tiếng súng ---------- */
const DEM = { mua: { ten: 'Đêm mưa', ta: 'Sấm che được tiếng súng', sam: [24, 36], nhin: 1, suong: .024 }, giong: { ten: 'Đêm giông', ta: 'Sấm dồn dập, zombie chạy nhanh hơn', sam: [12, 20], nhin: 1, suong: .024, nhanh: 1.08 }, suong: { ten: 'Đêm sương', ta: 'Chúng khó thấy bạn, và bạn cũng vậy', sam: [30, 44], nhin: .6, suong: .046 },
  deo: { ten: 'Sương đèo', ta: 'Dày đặc, nghe tiếng trước khi thấy bóng', sam: [70, 110], nhin: .62, suong: .043, mua: 0 }, nha: { ten: 'Khách sạn mất điện', ta: 'Mưa ngoài cửa kính, trong này im lắng', sam: [40, 60], nhin: .85, suong: .02 }, song: { ten: 'Đêm trên sông', ta: 'Nước lớn, gió nhẹ, tiếng động đi rất xa', sam: [90, 140], nhin: 1.05, suong: .021, mua: 0 }, bien: { ten: 'Trước bình minh', ta: 'Gió biển lớn, trời sắp sáng', sam: [90, 140], nhin: 1.1, suong: .017, mua: 0 } };
let dem = BAN.dem[0]; const sam = { t: 20, on: 0 };
function updateSam(dt) {
  if (sam.on > 0) { if ((sam.on -= dt) <= 0) sam.t = rnd(...DEM[dem].sam); return; } const c = sam.t; sam.t -= dt; if (c > 3 && sam.t <= 3) snd.sam(.22, 2.6);
  if (sam.t <= 0) { sam.on = 5; snd.sam(.95, 5.5); if (stage.im && MAN === 1) once('sam', () => rieng('samno')); }
}
const phut = () => BAN.gio0 + game.t * (BAN.nhip || 7) / 60, gioChu = () => { const m = Math.floor(phut()); return `${Math.floor(m / 60)} giờ ${String(m % 60).padStart(2, '0')}`; };

/* ---------- đồ vật trên phố dùng được: xe máy chống trộm, loa phường, bình gas ---------- */
const vat = [], VAT = { xe: { r: 24, keu: 14, y: .6, b: .75, hp: 150 }, loa: { r: 46, keu: 20, y: 3.7, b: .7, hp: 1e9 }, gas: { r: 0, keu: 0, y: .42, b: .32, hp: 20 } }, vongVat = new THREE.MeshBasicMaterial({ color: 0xe07a3a, transparent: true, opacity: .5, depthWrite: false });
{ const g = new THREE.CylinderGeometry(.17, .17, .52, 14), n = new THREE.CylinderGeometry(.09, .09, .12, 10), m = new THREE.MeshStandardMaterial({ color: 0x2f62a8, roughness: .45, metalness: .3 }), k = new THREE.MeshStandardMaterial({ color: 0xb9bcbc, roughness: .4, metalness: .6 });
  for (const [loai, x, z] of W.dungDuoc) { const v = { loai, ...VAT[loai], hp0: VAT[loai].hp, t: VAT[loai].keu, keu: 0, cho: 0, dung: false, bt: 0, pos: V(x, 0, z) }; v.g = new THREE.Group();
    if (loai === 'gas') { const a = new THREE.Mesh(g, m), b = new THREE.Mesh(n, k); a.position.y = .3; b.position.y = .62; a.castShadow = true; v.g.add(a, b); } else { const o = new THREE.Mesh(new THREE.RingGeometry(loai === 'loa' ? .34 : .95, loai === 'loa' ? .42 : 1.02, 32).rotateX(-Math.PI / 2), vongVat); o.position.y = .03; v.g.add(o); }
    v.g.position.set(x, W.be(x, z), z); scene.add(v.g); vat.push(v); } }
function batVat(v, cho = 0) { if (v.dung || v.loai === 'gas') return; v.dung = true; v.g.visible = false; if (cho) v.cho = cho; else v.keu = v.t; }
function banVat(v, dmg) { v.hp -= dmg; if (v.hp <= 0 && !v.no) { v.no = true; v.dung = true; v.keu = v.cho = 0; v.g.visible = false; noTung(v.pos.clone().setY(.4), v.loai === 'gas' ? 7.5 : 6.5, v.loai === 'gas' ? 480 : 380, 5); } else batVat(v); }
function updateVat(dt) {
  for (const v of vat) { if (v.cho > 0 && (v.cho -= dt) <= 0) v.keu = v.t; if (v.keu <= 0) continue; v.keu -= dt; v.bt -= dt; if (v.bt > 0) continue; const g = gan(P, v.pos, 60) * .8 + .1; snd.p = huongTai(v.pos);
    if (v.loai === 'loa') { v.bt = .42; const i = Math.round((v.t - v.keu) / .42); if (i < 5) snd.tone(.3 * g, .4, [523, 659, 784, 659, 1046][i], [523, 659, 784, 659, 1046][i], 'triangle'); else if (i > 18) snd.loa(.12 * g); if (i === 5) once('loa', () => { rieng('loa'); say(...TR.RIENG.loa2); }); }
    else { v.bt = .3; v.i = !v.i; snd.tone(.2 * g, .26, v.i ? 980 : 720, v.i ? 760 : 960, 'square'); } snd.p = 0; goi(v.pos, v.r); }
}
const huongTai = p => { const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz); return d < .5 ? 0 : clamp((dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / d, -1, 1) * .75; }; // âm thanh lệch tai theo hướng

/* ---------- hiệu lệnh cho đồng đội ---------- */
const lenh = { z: null, t: 0, giu: null }, dauH = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); g.rotate(Math.PI / 4); g.strokeStyle = '#ffb35c'; g.lineWidth = 7; g.strokeRect(-15, -15, 30, 30); const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, depthWrite: false, transparent: true, fog: false, sizeAttenuation: false })); q.scale.setScalar(.035); q.visible = false; q.renderOrder = 9; scene.add(q); return q; })();
const chon = a => a[Math.floor(Math.random() * a.length)], rieng = k => say(...TR.RIENG[k], 0, true), hoT = {};
const botNoi = (k, b) => { if (!b) { const l = bots.filter(q => !q.gone && !q.down); b = chon(l); } if (b && !((hoT[k] || 0) > game.t)) { hoT[k] = game.t + (k === 'nap' ? 26 : 1); say(b.key, chon(TR.HO[k]), 0, true); } };
function hieu() { // chỉ vào zombie: cả đội dồn lửa. Chỉ chỗ khác: giữ vị trí / đi theo
  if (P.gone) return; const { o, d } = aimRay(); if (third) o.addScaledVector(d, 2.2); const w = W.rayBoxes(o, d, 45).t; let h = rayZ(o, d, w)[0]?.z; if (!h) { let g = .06; for (const z of zs) { if (z.dead) continue; const e = headPos(z).sub(o), l = e.length(); if (l > w + 1) continue; const a = e.angleTo(d); if (a < g && thay(z, P)) { g = a; h = z; } } }
  snd.click(2600); if (h) { lenh.z = h; lenh.t = 7; botNoi('don'); return; }
  lenh.giu = lenh.giu ? null : P.pos.clone(); lenh.yaw = P.yaw; botNoi(lenh.giu ? 'giu' : 'di');
}

/* ---------- đạo diễn AI: dồn dần → cao trào → cho nghỉ ---------- */
const director = {
  reset() { Object.assign(this, { phase: 'build', stress: 0, t: 0, next: 17, trickle: 2, queue: 0, qT: 0 }); },
  spot(min, max, ahead) { for (let k = 0; k < 30; k++) { const c = W.alleys.length && Math.random() < .35 ? W.alleys[Math.floor(Math.random() * W.alleys.length)] : { x: rnd(-BAN.rong, BAN.rong), z: P.pos.z + (ahead ? -1 : Math.random() < .7 ? -1 : 1) * rnd(min, max) }, d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z); if (d < min || d > max + 6 || c.z > BAN.zmax || c.z < BAN.zmin || flowS.at(c.x, c.z) > 500) continue; const f = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), dot = ((c.x - P.pos.x) * f.x + (c.z - P.pos.z) * f.z) / d; if (dot > .5 && d < 34 && !(MAN === 1 && Math.abs(c.x) > 12) && W.rayBoxes(V(c.x, 1.4, c.z), V(P.pos.x - c.x, 0, P.pos.z - c.z).normalize(), d).t > d - .5) continue; if (team.some(s => Math.hypot(s.pos.x - c.x, s.pos.z - c.z) < 12)) continue; return c; } },
  horde(n) { this.queue += n; canhT = 0; alert('Chúng đang kéo đến!'); snd.horde(); botNoi('dot'); },
  update(dt) {
    const live = zs.filter(z => !z.dead).length, hp = team.reduce((a, s) => a + (s.gone || s.down ? 0 : s.hp), 0) / 400; this.t += dt; this.stress = Math.max(0, this.stress - dt * .035);
    if (this.queue > 0 && (this.qT -= dt) < 0 && live < D.max) { this.qT = rnd(.12, .4); const c = this.spot(16, 40); if (c) { const q = spawn(c.x + rnd(-.8, .8), c.z + rnd(-.8, .8), { aggro: true }); q.rinh = false; this.queue--; } }
    if (stage.kieu === 'choi') { choi.daoDien(dt, live); return; } if (stage.kieu === 'cu') { if (this.queue < 3 && live < D.max * .8) this.queue += 4; return; }
    if (stage.tha) { if ((this.trickle -= dt) < 0 && live < 7) { this.trickle = rnd(4, 8); const c = this.spot(18, 34); if (c) spawn(c.x, c.z, { aggro: Math.random() < .5 }); } return; }
    if (this.phase === 'build') { this.trickle -= dt; if (this.trickle < 0 && live < 11 + dif * 2) { this.trickle = rnd(2, 4.5); const c = this.spot(24, 46, true); if (c) { const san = Math.random() < .3 + dif * .12, n = san ? 2 + Math.floor(Math.random() * (2 + dif)) : 1; for (let i = 0; i < n; i++) spawn(c.x + rnd(-1.2, 1.2), c.z + rnd(-1.2, 1.2), { aggro: san }); } } if (this.t > this.next || this.stress > 1.2) { this.phase = 'peak'; this.t = 0; this.horde(Math.round(D.horde * (.5 + hp * .6))); } }
    else if (this.phase === 'peak') { if ((this.queue <= 0 && live < 4) || this.t > 42) { this.phase = 'relax'; this.t = 0; this.stress = 0; } }
    else if (this.t > (hp < .5 ? 16 : 8)) { this.phase = 'build'; this.t = 0; this.next = rnd(20, 36) * (BAN.tre && phut() > BAN.tre ? .55 : 1); }
  },
};

/* ---------- nhiệm vụ, thoại ---------- */
let stage; const lines = [], BUOC = BAN.buoc, luaChon = {};
const kc = (x, z) => Math.hypot(P.pos.x - x, P.pos.z - z), conMoc = () => stage.diem.filter(d => !stage.xong.has(d)).sort((a, b) => kc(a.x, a.z) - kc(b.x, b.z)); // điểm cần tới, gần trước
function dich_() { // chỗ cần đến lúc này, để vẽ mốc chỉ đường
  if (stage.kieu === 'choi') return choi.dich(); if (stage.kieu === 'den') return stage.moc; if (stage.kieu === 'diem') { const d = conMoc()[0]; return d && [d.x, d.z, d.y]; } if (stage.kieu === 'cu' && stage.tam && kc(...stage.tam) > stage.tam[2]) return stage.tam; return null;
}
function mucTieu() { // dòng nhiệm vụ trên đầu màn hình
  if (stage.kieu === 'choi') return choi.muc(); const q = { b: stage.b };
  if (stage.kieu === 'den') q.s = `Còn ${Math.max(0, Math.round(kc(...stage.moc)))} m`;
  else if (stage.kieu === 'diem') { const l = conMoc(), n = stage.can || stage.diem.length; q.s = (n > 1 ? `${stage.xong.size}/${n} · ` : '') + (l[0] ? `cách ${Math.round(kc(l[0].x, l[0].z))} m` : ''); if (n > 1) q.p = stage.xong.size / n; }
  else if (stage.kieu === 'cu') { const xa_ = stage.tam && kc(...stage.tam) > stage.tam[2]; q.s = xa_ ? 'Quay lại đây, đứng xa thì không tính giờ' : `Còn ${Math.ceil(stage.left)} giây`; q.p = 1 - stage.left / stage.giay; } return q;
}
const moc3 = []; // đồ của nhiệm vụ đặt trên đất: can xăng, thùng thuốc...
function setStage(id, x = {}) {
  const i = BUOC.findIndex(b => b.id === id); stage = { ...BUOC[i], id, i, xong: new Set(), left: BUOC[i]?.giay, ...x }; for (const m of moc3) scene.remove(m.g); moc3.length = 0;
  for (const d of stage.diem || []) if (d.do || !d.an) { const g = new THREE.Group(); if (d.do) for (const { g: q, m } of A.geo[d.do]) { const o = new THREE.Mesh(q, m); o.scale.setScalar(d.to || 1); g.add(o); } const v = new THREE.Mesh(vongG, vongM.sung); v.scale.setScalar(2.2); v.position.y = .03; g.add(v); g.position.set(d.x, d.cao || W.be(d.x, d.z), d.z); g.rotation.y = d.ry || 0; scene.add(g); moc3.push({ d, g }); }
}
function moCua(id, ngay) { const g = W.gates.find(q => q.id === id); if (!g) return; g.mo = true; g.box.on = false; if (ngay) { g.open = 1; g.mesh.position.y = g.cao; } W.bakeGrid(); }
function vaoBuoc(i) { // sang nhiệm vụ kế
  const b = BUOC[i]; if (!b) { ketMan(); return; } setStage(b.id); if (b.noi) { lines.length = 0; noi(b.noi(ten)); } if (b.ram && game.t > 1) { director.horde(D.horde); if (b.no !== 0) noise(P.pos, 60); } if (b.bao0) alert(b.bao0);
  if (b.kieu === 'chon') hoi(b.cau, b.lua, k => { luaChon[b.id] = k; store.set('lua' + MAN, k); const l = b.lua.find(q => q.k === k); if (l.noi) noi(l.noi); xongBuoc(); }); else luu();
}
function xongBuoc() { const b = stage; if (b.dang) return; b.dang = true; const di = () => { if (b.mo) moCua(b.mo); if (b.bao) alert(b.bao); if (b.sauNoi) noi(b.sauNoi(ten, luaChon)); if (b.don) director.queue = D.horde; vaoBuoc(b.i + 1); }; if (b.phim) { if (b.don !== 0 && b.kieu === 'cu') snd.engine(); phim(b.phim(P, luaChon), di); } else di(); }
const ten = k => names[k] || TR.TEN[k] || '';
const doDai = (w, c) => { const g = dai(w, c); return g ? g + .12 : 1.5 + c.length * .055; };
function say(who, text, d, gap) { if (gap && lines.length > 2) return; const l = { who, text, d: d || doDai(who, text) }; if (gap) lines.unshift(l); else lines.push(l); }
const noi = ds => ds.forEach(([w, c]) => say(w, c));
let sayT = 0; const saidAt = {};
const once = (k, f) => { if (!saidAt[k]) { saidAt[k] = 1; f(); } };
function phuDe(l) { const el = $('#sub'); if (!l) { im(snd); el.textContent = ''; el.className = ''; return; } el.className = l.who === 'ba' ? 'radio' : ''; el.innerHTML = (l.who ? `<b>${esc(ten(l.who))}:</b> ` : '') + esc(l.text); if (l.who === 'ba') snd.radio(); phat(snd, l.who, l.text); if (bySrc[l.who]) bySrc[l.who].talk = l.d; }
function story(dt) {
  sayT -= dt; if (sayT <= 0) { const l = lines.shift(); if (l) sayT = l.d; phuDe(l); }
  for (const g of W.gates) if (g.mo && g.open < 1) { g.open = Math.min(1, g.open + dt * .5); g.mesh.position.y = g.open * g.cao; }
  choi.goKet(); if (stage.kieu === 'choi') { choi.nhip(dt); return; }
  const z = P.pos.z; if (stage.kieu === 'den' || stage.kieu === 'diem') BAN.doc(ten).forEach(([m, ds, id], i) => { if (game.t > 1.5 && (id === undefined ? MAN > 1 || stage.im : stage.id === id) && (Array.isArray(m) ? kc(m[0], m[1]) < m[2] : z < m + .6) && !zs.some(q => q.state === 'chase' && xa(q, P.pos) < 9)) once('d' + i, () => noi(ds)); });
  if (BAN.tre && phut() >= BAN.tre && !stage.cuoi) once('tre', () => { rieng('tre'); alert('Đã 3 giờ sáng'); });
  if (stage.kieu === 'den' && !P.down && (stage.z !== undefined ? z < stage.z : kc(stage.toi[0], stage.toi[1]) < stage.toi[2])) xongBuoc();
  else if (stage.kieu === 'den' && z < (stage.luuZ ??= z) - 26) { stage.luuZ = z; luu(); }
  if (stage.kieu === 'cu' && !stage.dang) { if (!stage.tam || kc(...stage.tam) <= stage.tam[2]) stage.left -= dt; stage.noiMoc?.(ten).forEach(([m, ds], i) => { if (stage.left <= stage.giay * m) once('c' + stage.id + i, () => noi(ds)); });
    if (stage.tru && stage.left < stage.giay * stage.tru.luc) once('boss' + stage.id, () => traTrum(stage.tru)); if (stage.left <= 0) xongBuoc(); }
}
function traTrum(t) { // cảnh trùm xuất hiện
  const c = t.hem ? W.alleys.filter(a => a.z > W.GATE_Z).sort((a, b) => a.z - b.z)[0] : { x: t.x, z: t.z }, x = t.hem ? Math.sign(c.x) * 11.5 : c.x, k = spawn(x, c.z, t.loai ? { kind: t.loai, aggro: true, mau: t.mau || 5, to: t.to || 1.25 } : { brute: true, aggro: true }); k.tg = P; k.hT = 6; snd.gam(1.4); snd.horde(); const h = V(t.hem ? -Math.sign(x) : P.pos.x - x, 0, t.hem ? .25 : P.pos.z - c.z).normalize(); k.yaw = Math.atan2(-h.x, -h.z); for (const o of zs) if (o !== k && xa(o, k.pos) < 6) { o.pos.addScaledVector(h, -3); o.rinh = false; }
  phim([{ d: 3.6, a: [x + h.x * 6.2, 1.1, c.z + h.z * 6.2 + .5], b: [x + h.x * 5, 1, c.z + h.z * 5], na: [x, 1.7, c.z], nb: [x + h.x, 1.8, c.z + h.z], fov: 46, gam: k, loi: t.loi }], () => alert(t.ten || 'Gã khổng lồ!'));
}
/* ---------- hỏi người chơi: rẽ nhánh cốt truyện, chọn nâng cấp ---------- */
let hoiCho = null;
function hoi(cau, lua, xong) { game.paused = true; fireDown = aimDown = false; for (const k in keys) keys[k] = false; document.exitPointerLock?.(); hoiCho = { lua, xong }; $('#hoi h2').textContent = cau; $('#hoi .ds').innerHTML = lua.map((l, i) => `<button data-i="${i}"><b>${l.t}</b><span>${l.ta}</span></button>`).join(''); $('#hoi').hidden = false; for (const b of document.querySelectorAll('#hoi [data-i]')) b.onclick = () => traLoi(+b.dataset.i); }
function traLoi(i) { const h = hoiCho; if (!h || !h.lua[i]) return; hoiCho = null; $('#hoi').hidden = true; game.paused = false; lock(); h.xong(h.lua[i].k); }
/* ---------- điểm lưu ---------- */
function luu() {
  if (CHE !== 'truyen' || !game.on || game.over || P.down || P.gone || !stage) return; const d = { v: 1, man: MAN, buoc: stage.id, xong: stage.diem ? stage.diem.map((q, i) => stage.xong.has(q) ? i : -1).filter(i => i >= 0) : [], x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1), yaw: +P.yaw.toFixed(2), t: Math.round(game.t), dif, dem, vai: P.key, doi: team.map(s => [s.key, Math.round(s.hp), s.medkit, s.thuoc, s.gone ? 1 : 0, s.kills, s.heads, s.shots, s.hits]), sung: { cur: gun.cur, a: gun.a, b: gun.b, o: Object.fromEntries([gun.a, gun.b].filter(Boolean).map(k => [k, gun[k]])) }, bombs, roi: roi.map(m => [m.loai, m.k, m.x, m.z, m.on ? 1 : 0]), ve: [...veNhat], chon: { ...luaChon }, noi: Object.keys(saidAt), len: haLen, ne: neDep };
  store.set('luu', JSON.stringify(d)); $('#luu').className = 'hien'; clearTimeout(luu.t); luu.t = setTimeout(() => { $('#luu').className = ''; }, 1700);
}
function napLuu(d) { // dựng lại trận từ điểm lưu
  dif = d.dif; choose(d.vai); reset(d); game.t = d.t; Object.assign(luaChon, d.chon); const i = Math.max(0, BUOC.findIndex(b => b.id === d.buoc)); for (let k = 0; k < i; k++) if (BUOC[k].mo) moCua(BUOC[k].mo, true); setStage(BUOC[i].id); for (const k of d.xong) { stage.xong.add(stage.diem[k]); anMoc(stage.diem[k]); }
  for (const k of d.noi) if (!/^(c|boss)/.test(k)) saidAt[k] = 1; for (const [k, hp, m, th, g, a, b, c, e] of d.doi) { const s = bySrc[k]; Object.assign(s, { hp: Math.max(g ? 50 : 60, hp), medkit: m, thuoc: th, kills: a, heads: b, shots: c, hits: e }); } Object.assign(gun, { cur: d.sung.a, a: d.sung.a, b: d.sung.b }); for (const k in d.sung.o) gun[k] = { ...d.sung.o[k], res: Math.max(d.sung.o[k].res, GUNS[k].mag * 2) }; P.cam_(gun.cur); bombs = d.bombs; for (const v of d.ve) veNhat.add(v); haLen = d.len; neDep = d.ne;
  team.forEach((s, j) => { s.pos.set(d.x + [0, -1.3, 1.3, .4][j], 0, d.z + [0, 1, 1.2, 2][j]); W.resolve(s.pos, .32); s.yaw = d.yaw; }); for (let k = zs.length - 1; k >= 0; k--) if (kc(zs[k].pos.x, zs[k].pos.z) < 15) { zs[k].used = false; zs[k].body.root.visible = false; zs.splice(k, 1); }
  flowS.build(team.map(s => s.pos)); flowP.build([P.pos]); alert('Chơi tiếp từ điểm lưu');
}
const anMoc = d => { const m = moc3.find(q => q.d === d); if (m) m.g.visible = false; };
/* ---------- cảnh dẫn: máy quay chạy theo kịch bản, bấm Bỏ qua bất cứ lúc nào ---------- */
const film = { on: false, i: 0, t: 0, ds: [], xong: null, tat: null }, dien = k => { film.dv ||= {}; return film.dv[k] ||= (() => { const r_ = new Rig(k); scene.add(r_.root); return r_; })(); };
function phim(ds, xong, nhac) { ds.forEach(c => { let t = 0; for (const l of c.loi || []) { l[0] = Math.max(Math.min(l[0], t + .7), t); t = l[0] + doDai(l[1], l[2]) + .05; } if (t) c.d = Math.max(Math.min(c.d, t + 1.3), t + .5); }); film.sang = flash.visible; flash.visible = true; Object.assign(film, { on: true, i: -1, t: 0, ds, xong, tat: nhac !== undefined ? snd.nhac(nhac) : null }); fireDown = aimDown = false; for (const k in keys) keys[k] = false; tm.x = tm.y = look.x = look.y = 0; document.body.classList.add('phim'); sayT = 0; phuDe(null); canhSau(); }
const denXe = W.lamps.find(l => l.i === 130) || {};
function canhSau() {
  const c = film.ds[++film.i]; film.t = 0; film.l = 0; denXe.i = c?.xe && MAN === 1 ? 20 : 130; if (c?.dat) team.forEach((s, i) => { const q = c.dat[i]; if (q) { s.down = false; s.pos.set(q[0], q[3] || 0, q[1]); s.yaw = q[2]; } }); c?.lam?.(); if (film.dv) for (const k in film.dv) film.dv[k].root.visible = false;
  if (!c) { film.on = false; flash.visible = film.sang; film.tat?.(); document.body.classList.remove('phim'); phuDe(null); $('#den').style.opacity = 0; last = performance.now(); team.forEach(s => { s.body.root.visible = true; }); const f = film.xong; film.xong = null; f?.(); return; }
  if (c.xe) team.forEach((s, i) => { s.pos.set([.1, .95, 1.75, -.65][i], 0, [-147.4, -148.3, -147.1, -148.6][i]); s.yaw = [.75, .9, .8, .6][i]; }); if (c.xe) { const n = bySrc.nam; if (n !== team[0]) { const o = team[0]; [n.pos.x, n.pos.z, o.pos.x, o.pos.z] = [o.pos.x, o.pos.z, n.pos.x, n.pos.z]; } }
}
const ve = V(), vf = V();
function phimTick(dt) {
  const c = film.ds[film.i]; film.t += dt; const k = clamp(film.t / c.d, 0, 1), e = k * k * (3 - 2 * k), dai = c.d > 5; cam.position.lerpVectors(ve.set(...c.a), vf.set(...c.b), e); cam.lookAt(ve.set(...c.na).lerp(vf.set(...c.nb), e)); const hep = innerWidth < innerHeight ? 1.45 : 1, fov = Math.min(80, c.fov * hep); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  $('#den').style.opacity = dai ? clamp(1 - film.t / .9, 0, 1) + clamp(1 - (c.d - film.t) / .9, 0, 1) : 0; fp.root.visible = false; const l = c.loi?.[film.l]; if (l && film.t >= l[0]) { film.l++; phuDe({ who: l[1], text: l[2], d: 3 }); }
  team.forEach((s, i) => { s.body.root.visible = true; s.body.root.position.copy(s.pos); s.body.root.rotation.y = s.yaw; s.gun.visible = !s.down; if (s.pos.distanceToSquared(ve.copy(cam.position).setY(s.pos.y)) < (c.d < 5 ? 9 : .5)) s.body.root.visible = false; if (s.down) s.body.downed(T); else { s.body.aim(0, dt, c.xe ? -.5 : -.3, T + i * 1.7, {}); s.body.head.rotation.x += c.xe && s.key === 'nam' ? -.12 : .1; } });
  for (const z of zs) { if (z.dead) continue; const b = z.body, d = z.T.dang || 0; if (z === c.gam) { b.hu(T); z.yaw = turn(z.yaw, Math.atan2(z.pos.x, 0) || 1.57, 2, dt); } else { const v = c.bay && !z.rinh ? .5 : 0; if (v) { z.pos.x += -Math.sin(z.yaw) * v * dt; z.pos.z += -Math.cos(z.yaw) * v * dt; W.resolve(z.pos, .3); } d ? b.thap(d, v, dt, T, z.seed, 0, 0) : b.zombie(v, dt, T, z.seed, 0, 0); } b.root.position.copy(z.pos); b.root.rotation.y = z.yaw; }
  if (c.cong) { W.gate.open = Math.max(W.gate.open, k * .9); W.gate.mesh.position.y = W.gate.open * 4.6; }
  for (const [k, x, z, yaw, vay, di] of c.vai || []) { const b = dien(k), q = di || 0; b.root.visible = true; b.root.position.set(x - Math.sin(yaw) * q * film.t, 0, z - Math.cos(yaw) * q * film.t); b.root.rotation.y = yaw; if (q) b.zombie(q, dt, 0, 3, 0, 0), b.R.ua.rotation.set(0, 0, .1), b.L.ua.rotation.set(0, 0, -.1); else b.idle(T); if (vay && film.t > vay) { b.R.ua.rotation.set(2.5 * clamp((film.t - vay) / 1.6, 0, 1), 0, .12); b.R.fa.rotation.set(.5 + Math.sin(T * 1.6) * .12, 0, 0); } }
  if (c.bong) { const b = dien('ong'); b.root.visible = true; b.root.position.set(0, 0, -124); b.root.rotation.y = 0; b.idle(T); b.R.ua.rotation.set(film.t > 3.4 ? 2.5 * clamp((film.t - 3.4) / 1.6, 0, 1) : 0, 0, .12); b.R.fa.rotation.set(film.t > 3.4 ? .5 + Math.sin(T * 1.6) * .12 : .1, 0, 0); b.L.ua.rotation.set(0, 0, -.08); b.head.rotation.set(0, 0, .05); }
  if (film.t >= c.d) canhSau();
}
const boQua = () => { if (!film.on) return; film.i = film.ds.length; canhSau(); };
function ketMan() { for (const z of zs) { z.used = false; z.body.root.visible = false; } zs.length = 0; director.queue = 0; lines.length = 0; hurtV = 0; team.forEach(s => { s.down = false; if (s.gone) s.gone = false; }); phim(BAN.ket(ten, BAN.tre && phut() > BAN.tre, veNhat.size, BAN.VE.length, { ...luaChon, truoc: store.get('lua4') }), () => finish(true), true); }
function interact() { // vật đang nhìn tới để bấm E
  if (stage.kieu === 'choi') { const q = choi.dung(); if (q) return q; }
  if (stage.kieu === 'diem') { const d = conMoc()[0]; if (d && kc(d.x, d.z) < (d.r || 2.2)) return { k: 'diem' + stage.diem.indexOf(d), text: 'Giữ để ' + d.viec, time: (d.giay || .8) * (d.may ? P.perk.gen : d.y_te ? P.perk.rev : 1), run: () => { stage.xong.add(d); anMoc(d); snd.click(900); if (d.no || stage.no) { snd.engine(); noise(P.pos, 60); } if (d.mo) moCua(d.mo); if (d.noi) noi(d.noi); if (d.bao) alert(d.bao); if (d.den) W.lamps.push(d.den); if (d.don) director.horde(Math.round(D.horde * d.don)); if (stage.xong.size >= (stage.can || stage.diem.length)) xongBuoc(); else luu(); } }; }
  const f = bots.find(s => s.down && !s.gone && s.pos.distanceTo(P.pos) < 1.9); if (f) return { k: 'rev' + f.key, text: `Giữ để kéo ${esc(f.name)} dậy`, time: 2.6 * P.perk.rev, run: () => revive(f) };
  if (stage.kieu !== 'cu') { const z = zs.find(z => !z.dead && z.state === 'idle' && !z.brute && !z.rinh && xa(z, P.pos) < 1.75 && (-Math.sin(P.yaw) * (z.pos.x - P.pos.x) - Math.cos(P.yaw) * (z.pos.z - P.pos.z)) > .3 && (-Math.sin(z.yaw) * (P.pos.x - z.pos.x) - Math.cos(z.yaw) * (P.pos.z - z.pos.z)) < .5); if (z) return { k: 'len', text: 'Giữ để hạ lén', time: .4, run: () => { const d = V(z.pos.x - P.pos.x, 0, z.pos.z - P.pos.z).normalize(); fx.blood(headPos(z), d, 8); snd.noise(.14, .14, 800); kill(z, d, 30, P); haLen++; shoveT = .4; rung(30); once('len', () => rieng('len')); } }; }
  const m = roi.filter(o => o.on && o.loai === 'sung' && Math.hypot(o.x - P.pos.x, o.z - P.pos.z) < 1.7 && gun.a !== o.k && gun.b !== o.k).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0];
  if (m) return { k: 'n' + m.id, text: `Giữ để ${gun.b ? 'đổi lấy' : 'nhặt'} ${GUNS[m.k].ten} <small>${GUNS[m.k].ta}</small>`, time: .3, run: () => nhatSung(m) };
  const w = P.medkit > 0 && bots.filter(q => !q.down && !q.gone && q.hp < 70 && q.pos.distanceTo(P.pos) < 1.9).sort((a, b) => a.hp - b.hp)[0]; if (w) return { k: 'bang' + w.key, text: `Giữ để băng bó cho ${esc(w.name)}`, time: 2.4, run: () => { P.medkit--; w.hp = Math.min(100, w.hp + P.perk.hoi); snd.rip(); botNoi('on', w); } };
  const u = vat.find(v => !v.dung && v.loai !== 'gas' && Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) < (v.loai === 'loa' ? 1.6 : 1.9)); if (u) return u.loai === 'loa' ? { k: 'loa', text: 'Giữ để bật loa phường <small>dụ cả khu phố 20 giây</small>', time: 1, run: () => { batVat(u, 3); snd.click(1300); } } : { k: 'xe', text: 'Giữ để bật chống trộm <small>dụ zombie, bắn thêm thì nổ</small>', time: .6, run: () => { batVat(u, 2.5); snd.beep(); } };
}
/* ---------- đi ngang là tự nhặt: đạn, thuốc, bom, vé, thùng tiếp tế ---------- */
let nhatT = 0;
function tuNhat(dt) {
  if ((nhatT -= dt) > 0 || P.down) return; nhatT = .12;
  for (const m of roi) { if (!m.on || Math.hypot(m.x - P.pos.x, m.z - P.pos.z) > 1.5) continue;
    if (m.loai === 've') { lay(m); veNhat.add(m.k); veGop(m.k); alert(BAN.VE[m.k][0]); say(BAN.VE[m.k][4], BAN.VE[m.k][1]); if (veNhat.size === 1 && m.k < BAN.VE.length - 1 && BAN.veNoi) say(...BAN.veNoi); luu(); }
    else if (m.loai === 'sung') { if ((gun.a === m.k || gun.b === m.k) && gun[m.k].res < GUNS[m.k].max) { gun[m.k].res = GUNS[m.k].max; lay(m); alert('Đầy đạn ' + GUNS[m.k].ten.toLowerCase()); } }
    else if (m.loai === 'tui' ? P.medkit < P.perk.kit + 1 : m.loai === 'thuoc' ? P.thuoc < 3 : bombs < 3 + P.perk.bomb) { if (m.loai === 'tui') P.medkit++; else if (m.loai === 'thuoc') P.thuoc++; else bombs++; lay(m); alert('Nhặt được ' + DO[m.loai]); } }
  if (W.supplies.some(s => s.distanceTo(P.pos) < 1.7) && ([gun.a, gun.b].some(k => k && gun[k].res < GUNS[k].max * .98) || bombs < 2 + P.perk.bomb || P.medkit < P.perk.kit || P.thuoc < 1)) { for (const k of [gun.a, gun.b]) if (k) gun[k].res = GUNS[k].max; bombs = Math.max(bombs, 2 + P.perk.bomb); P.medkit = Math.max(P.medkit, P.perk.kit); P.thuoc = Math.max(P.thuoc, 1); for (const b of bots) b.medkit = Math.max(b.medkit, b.perk.kit); snd.click(900); alert('Đã lấy đầy đạn và đồ'); }
}
/* ---------- đồ nằm dọc phố ---------- */
const roi = [], DO = { tui: 'túi cứu thương', thuoc: 'thuốc giảm đau', bom: 'bom dụ' }, veNhat = new Set(), KV = MAN > 1 ? 've' + MAN : 've', veCu = new Set((store.get(KV) || '').split(',').filter(Boolean).map(Number)), veGop = i => { veCu.add(i); store.set(KV, [...veCu].join(',')); }, vongG = new THREE.RingGeometry(.3, .36, 28).rotateX(-Math.PI / 2), vongM = { sung: new THREE.MeshBasicMaterial({ color: 0xd8b26a, transparent: true, opacity: .5, depthWrite: false }), do: new THREE.MeshBasicMaterial({ color: 0x86c08e, transparent: true, opacity: .5, depthWrite: false }) };
const lay = m => { m.on = false; m.g.visible = false; snd.click(900); };
const veG = new THREE.BoxGeometry(.3, .012, .16), veM = new THREE.MeshStandardMaterial({ color: 0xf3e3b4, emissive: 0xf3d9a0, emissiveIntensity: .55, roughness: .8 });
function taoRoi(loai, k, x, z) { const g = new THREE.Group(), q = loai === 've' ? new THREE.Mesh(veG, veM) : loai === 'sung' ? makeGun(k) : loai === 'thuoc' ? makeThuoc() : loai === 'bom' ? makeBomb() : new THREE.Mesh(A.geo.medical_box[0].g, A.geo.medical_box[0].m); q.castShadow = false; if (loai === 'sung') { q.rotation.set(0, .9, Math.PI / 2 - .12); q.position.y = .05; } else if (loai === 've') { q.position.y = .06; q.rotation.y = .5; } else if (loai === 'tui') q.scale.setScalar(1.1); else if (loai === 'bom') { q.rotation.z = Math.PI / 2; q.position.y = .05; } else q.scale.setScalar(1.6); g.add(q, new THREE.Mesh(vongG, vongM[loai === 'sung' ? 'sung' : 'do'])); g.children[1].position.y = .012; const p = V(x, 0, z); W.resolve(p, .45); g.position.set(p.x, W.floorAt(p.x, p.z, .3) || W.be(p.x, p.z) + .01, p.z); scene.add(g); const m = { id: roi.length, loai, k, x: p.x, z: p.z, g, on: true }; roi.push(m); return m; }
function baySung(d) { for (const m of roi) scene.remove(m.g); roi.length = 0; if (d?.roi) { for (const [l, k, x, z, on] of d.roi) { const m = taoRoi(l, k, x, z); m.on = !!on; m.g.visible = !!on; } return; } const ds = Object.keys(GUNS).filter(k => k !== 'pistol' && k !== P.perk.sung).sort(() => Math.random() - .5); BAN.CHO_SUNG.forEach(([x, z], i) => taoRoi('sung', ds[i % ds.length], x, z)); BAN.CHO_DO.forEach(([l, x, z]) => taoRoi(l, null, x, z)); if (CHE === 'truyen') BAN.VE.forEach((v, i) => taoRoi('ve', i, v[2], v[3])); }
function nhatSung(m) { const k = m.k; lay(m); const bo = gun.b ? (gun.cur === 'pistol' ? gun.a : gun.cur) : null; if (!gun.b) gun.b = k; else { if (gun.a === bo) gun.a = k; else gun.b = k; const n = taoRoi('sung', bo, m.x, m.z); n.dan = { ...gun[bo] }; } gun[k] = m.dan ? { ...m.dan } : { mag: magOf(k), res: GUNS[k].res }; gun.cur = 'pistol'; doSwap(k); }
const revive = s => { s.down = false; s.hp = 30; s.rev = 0; };

/* ---------- súng ---------- */
const gun = { cur: 'rifle', a: 'rifle', b: null }; let fireT = 0, lua = 1, canhT = 0, thuocT = 0; let bombs = 1, cool = 0, reload = 0, reloadMax = 1, spread = 0, ads = 0, kick = 0, shoveT = 0, swap = 0, useT = 0, useK = '', healT = 0, hurtV = 0, shake = 0, step = 0, bob = 0, eyeH = 1.62, vy = 0; const punch = V(), sway = V();
const spec = GUNS, magOf = k => k === 'pistol' ? GUNS.pistol.mag : Math.round(GUNS[k].mag * P.perk.mag);
const bomb = { live: false, pos: V(), v: V(), t: 0, m: makeBomb() }; bomb.m.visible = false; scene.add(bomb.m);
const aimRay = () => { const d = V(0, 0, -1).applyQuaternion(cam.quaternion); return { o: cam.position.clone(), d }; };
function flashAt(p, s) { muzzle.position.copy(p).addScaledVector(V(0, 0, -1).applyQuaternion(cam.quaternion), 1.3); muzzle.intensity = Math.max(muzzle.intensity, (diu ? 7 : 20) * s); muzzleT = .06; lua = s; star.position.copy(p); star.quaternion.copy(cam.quaternion); star.rotateZ(Math.random() * 6); star.scale.setScalar((diu ? .17 : .26) * s * (third || s < 1 ? 1.5 : 1)); star.visible = true; }
function fire() {
  const k0 = gun.cur, g = gun[k0], s = spec[k0]; if (reload > 0 && k0 === 'shotgun' && g.mag > 0) reload = 0; if (cool > 0 || reload > 0 || swap > .4 || shoveT > .1 || healT > 0 || thuocT > 0) return; if (g.mag <= 0) { doReload(); return; }
  g.mag--; cool = s.rate * nang.rate; fireT = 1.2; P.shots++; snd.shot(1, k0); const { o, d: d0 } = aimRay(), sp = s.sp * (1 - ads * (k0 === 'shotgun' ? .3 : .6)) + spread * .03 * (1 - ads * .5); if (third) o.addScaledVector(d0, 2.2); noise(P.pos, s.on);
  const src = third ? P.gun : fp[k0], m = src.localToWorld(src.userData.muzzle.clone()); let trung = false;
  for (let n = 0; n < s.vien; n++) {
    const d = d0.clone(); d.x += rnd(-sp, sp); d.y += rnd(-sp, sp); d.z += rnd(-sp, sp); d.normalize(); const w = W.rayBoxes(o, d, 120), hits = rayZ(o, d, w.t).slice(0, s.xuyen + nang.xuyen); let end = w.t, done = 0;
    for (const h of hits) { const p = o.clone().addScaledVector(d, h.t), xa_ = h.t > s.xa ? clamp(1.5 - .5 * h.t / s.xa, .3, 1) : 1, k = hitZ(h.z, s.dmg * xa_ * (k0 === 'pistol' ? 1 : P.perk.dmg) * nang.dmg * (h.head ? s.dau * P.perk.head * nang.dau : 1) * (done++ ? .65 : 1), d, trung ? null : P, h.head, p); if (k && trung) { P.kills++; if (h.head) P.heads++; } trung = true; if (n < 3) snd.hit(h.head); mark(k || (markT > 0 && $('#mark').className === 'k')); if (hits.length >= s.xuyen + nang.xuyen) end = h.t; if (k0 === 'shotgun' && !h.z.dead && h.t < 6 && !h.z.brute && h.z.nl !== 'tru') h.z.vel.addScaledVector(d, .9); }
    if (n === 0) for (const v of vat) { if (v.no) continue; const c = V(v.pos.x, v.y, v.pos.z).sub(o), t = c.dot(d); if (t > 0 && t < Math.min(end, w.t) + 1.2 && c.lengthSq() - t * t < v.b * v.b) { banVat(v, s.dmg * s.vien); break; } }
    const e = o.clone().addScaledVector(d, end); if (!hits.length && w.n) fx.spark(e, w.n); if (s.vien > 1 ? n % 3 === 0 : Math.random() < .5) fx.tracer(m, e);
  }
  flashAt(m, k0 === 'shotgun' || k0 === 'dmr' ? 1.15 : 1); fx.smoke(m, V()); fx.casing(src.localToWorld(V(.04, .03, 0)), V(1, 0, 0).applyQuaternion(cam.quaternion));
  kick = 1; P.kick = 1; spread = Math.min(1, spread + s.no); punch.x += s.kick * (1 - ads * .35); punch.y += rnd(-.5, .5) * s.kick;
}
function doReload() { const g = gun[gun.cur], s = spec[gun.cur]; if (reload > 0 || healT > 0 || g.mag >= magOf(gun.cur)) return; if (g.res <= 0) { if (gun.cur !== 'pistol') { const k = [gun.a, gun.b].find(q => q && q !== gun.cur && gun[q].mag + gun[q].res > 0) || 'pistol'; doSwap(k); } return; } reload = reloadMax = (gun.cur === 'shotgun' ? .46 : s.rl) * P.perk.rl * nang.rl; snd.click(); if (gun.cur !== 'shotgun') setTimeout(() => snd.click(1100), reload * 700); }
function doSwap(k) { if (!k || gun.cur === k) return; gun.cur = k; P.cam_(k); swap = 1; reload = 0; snd.click(2200); }
function shove() { if (shoveT > 0) return; shoveT = .55; snd.noise(.25, .15, 700); const f = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); for (const z of zs) { if (z.dead) continue; const dx = z.pos.x - P.pos.x, dz = z.pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 2.1 && (dx * f.x + dz * f.z) / d > .2 && !z.brute) { const nang = z.nl === 'tru' || z.nl === 'huc'; z.st = 1; z.atk = 0; z.cd = nang ? .4 : 1; z.lung = 0; z.vel.set(dx / d * (nang ? 2.5 : 9), 0, dz / d * (nang ? 2.5 : 9)); hitZ(z, 8, f, P, false); } } }
function noTung(p, r, dmg, dau = 0) { // nổ: trả về số con bị hạ, kéo theo bình gas và xe gần đó
  snd.p = huongTai(p); snd.boom(); snd.p = 0; noise(p, 45); fx.boom(p); boomL.position.copy(p).add(V(0, 1.2, 0)); boomL.intensity = diu ? 160 : 480; shake = clamp(1.3 - p.distanceTo(P.pos) / 22, .1, 1); fx.decal(p.clone().setY(.03), [0, 1, 0], 3); let n = 0;
  for (const z of zs) { if (z.dead) continue; const d = Math.hypot(z.pos.x - p.x, z.pos.z - p.z); if (d < r) { const k = V(z.pos.x - p.x, 0, z.pos.z - p.z).normalize(); z.hp -= dmg * (1 - d / (r * 1.2)); wake(z, false); fx.blood(headPos(z), k, 8); if (z.hp <= 0) { kill(z, k, 100, P, false, true); n++; } } }
  if (dau) for (const q of team) { const d = q.pos.distanceTo(p); if (!q.gone && d < dau && !(q === P && neT > 0)) q.hurt((q === P ? 34 : 14) * (1 - d / dau) + 4); }
  for (const v of vat) if (!v.no && v.loai !== 'loa' && Math.hypot(v.pos.x - p.x, v.pos.z - p.z) < r * .7) banVat(v, 999); return n;
}
function throwBomb() { if (bombs < 1 || bomb.live) return; bombs--; const { d } = aimRay(); bomb.live = true; bomb.t = 5; bomb.bt = 0; bomb.pos.copy(eye(P)).addScaledVector(d, .5); bomb.v.copy(d).multiplyScalar(13).add(V(0, 3.5, 0)); bomb.m.visible = true; }
function updateBomb(dt) { if (!bomb.live) return; const b = bomb, o = b.pos.clone(); b.v.y -= 12 * dt; b.pos.addScaledVector(b.v, dt); if (b.pos.y < .05) { b.pos.y = .05; b.v.y *= -.4; b.v.x *= .7; b.v.z *= .7; } if (W.resolve(b.pos, .08, b.pos.y)) { b.v.x = (b.pos.x - o.x) * -8; b.v.z = (b.pos.z - o.z) * -8; } b.m.position.copy(b.pos); b.m.rotation.x += dt * b.v.length() * 1.4; b.t -= dt; b.bt -= dt; if (b.bt < 0) { b.bt = .08 + b.t * .1; snd.beep(); }
  if (b.t <= 0) { b.live = false; b.m.visible = false; const n = noTung(b.pos, 7.5, 420); if (n > 5) botNoi('bom'); } }

/* ---------- người chơi ---------- */
const keys = {}, look = { x: 0, y: 0 }, tm = { x: 0, y: 0 }; let fireDown = false, aimDown = false;
let neT = 0, neC = 0, neDep = 0, haLen = 0, huongT = 0, huongP = null, dich = null, dichT = 0, tuNo = false; const neH = V(), pad = { x: 0, y: 0, co: false, chay: false, b: [] };
function ne() { // lướt né: theo hướng đang đi, đứng yên thì lùi
  if (neC > 0 || P.down || P.gone) return; let mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + tm.x + pad.x, mz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0) + tm.y + pad.y; const l = Math.hypot(mx, mz); if (l < .2) { mx = 0; mz = 1; } else { mx /= l; mz /= l; }
  const c = Math.cos(P.yaw), n = Math.sin(P.yaw); neH.set(mx * c + mz * n, 0, -mx * n + mz * c); neT = .3; neC = 1.5; P.cham = 0; healT = 0; snd.noise(.16, .22, 900, 'bandpass', 380);
  for (const z of zs) if (!z.dead && z.tg === P && ((z.atk > 0 && !z.did && xa(z, P.pos) < 2.4) || ((z.huc > 0 || z.nhay) && !z.trung && xa(z, P.pos) < 4.5))) neTrung(z); // con đang vung tay hay lao tới
}
const bi = r => zs.some(z => !z.dead && z.state === 'chase' && xa(z, P.pos) < r && ((z.atk > 0 && !z.did) || z.huc > 0 || z.nhay || z.lui > 0)); // có con sắp đánh trúng
function thoat() { if (bi(4.5) || neC > 0 || Math.hypot(tm.x, tm.y) > .25 || !zs.some(z => !z.dead && xa(z, P.pos) < 2.2)) ne(); else shove(); }
function ngamGiup(dt) { // tìm zombie gần tâm nhất để trợ ngắm cho cảm ứng và tay cầm
  dich = null; tuNo = false; if (!(touch || pad.co) || (!cd.tro && !cd.tuBan) || P.down) return 1; const o = eye(P); let g = .13; for (const z of zs) { if (z.dead) continue; const p = headPos(z), d = xa(z, P.pos); if (d > 34 || d < .6) continue; p.y -= (z.T.dang ? .05 : .22) * z.sc; const dy = turn(0, Math.atan2(-(p.x - o.x), -(p.z - o.z)) - P.yaw, 1, 1e9), dp = Math.atan2(p.y - o.y, Math.hypot(p.x - o.x, p.z - o.z)) - P.pitch, a = Math.hypot(dy, dp * .8) + (z.state === 'idle' ? .04 : 0); if (a < g + .5 / d) { g = a - .5 / d; dich = { z, dy, dp, d, a: Math.hypot(dy, dp) }; } }
  if (!dich) return 1; if (dich.z !== ngamGiup.z || (dichT -= dt) < 0) { ngamGiup.z = dich.z; dichT = .15; ngamGiup.los = thay(dich.z, P); } if (!ngamGiup.los) { dich = null; return 1; }
  const cua = .03 + .32 / dich.d; if (cd.tro && dich.a < .13 + .5 / dich.d) { const k = Math.min(1, (fireDown || aimDown ? 4.2 : 1.1) * cd.tro * dt); P.yaw += dich.dy * k; P.pitch += dich.dp * k * .8; }
  tuNo = cd.tuBan && touch && dich.z.state === 'chase' && dich.a < cua && dich.d < Math.min(30, GUNS[gun.cur].xa + 6); return dich.a < cua * 1.6 ? 1 - .42 * Math.min(1, cd.tro) : 1;
}
// Nhảy và ngồi: nhún lấy đà, bay, tiếp đất rồi mới đứng thẳng. nen: độ nhún 0..1, tren: đang trên không, roi: đang rơi xuống
const mem = x => x * x * (3 - 2 * x);
function ngoi(s, muon, dt) { const c = s.cT || 0, k = muon ? 1 : 0, ds = dt / (muon ? .26 : .32); s.cT = c < k ? Math.min(k, c + ds) : Math.max(k, c - ds); s.crouch = mem(s.cT); }
function than(s, dt, dat, v) { const n = s.nh ||= { nen: 0, nv: 0, tren: 0, roi: 0, truoc: 0 }; n.nv += (-n.nen * 210 - n.nv * 21) * dt; n.nen = clamp(n.nen + n.nv * dt, -.12, 1); n.tren = damp(n.tren, dat ? 0 : 1, dat ? 22 : 16, dt); n.roi = damp(n.roi, v < .6 ? 1 : 0, 9, dt); return n; }
let daT = 0;
const dich2 = V(), giat = { x: 0, y: 0, dap: 0, v: 0, fov: 0, xa: 2.5 };
function updateP(dt) {
  if (P.gone) { finish(false); return; }
  neC -= dt; neT -= dt; const s = (1 - ads * .45) * (ads > .5 ? cd.ngam : cd.nhay) * ngamGiup(dt); const kn = touch || pad.co ? 1 - Math.exp(-42 * dt) : 1, qx = look.x * kn, qy = look.y * kn; look.x -= qx; look.y -= qy; P.yaw -= qx * s; P.pitch = clamp(P.pitch - qy * s, -1.45, 1.4); const td = .016 / Math.max(dt, .004); sway.x = damp(sway.x, clamp(qx * td * 1.3, -.07, .07), 9, dt); sway.y = damp(sway.y, clamp(qy * td * 1.3, -.07, .07), 9, dt);
  ngoi(P, keys.KeyC && !P.down, dt); eyeH = 1.62 - P.crouch * .52;
  let mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + tm.x + pad.x, mz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0) + tm.y + pad.y; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const chay = tm.y < -.8 || (pad.chay && pad.y < -.5); P.cham -= dt; fireT -= dt; if ((canhT -= dt) < 0) { canhT = .5; const v_ = Math.hypot(P.vel.x, P.vel.z); if (v_ > 5) noise(P.pos, 11); else if (v_ > 2 && P.crouch < .5) noise(P.pos, 6); }
  let sp = P.down ? 0 : (P.nhanh = damp(P.nhanh || 4.7, (keys.ShiftLeft || chay) && l > .1 ? 6.3 : 4.7, 5, dt)) * (spec[gun.cur].cham || 1) * (P.cham > 0 ? .55 : 1) * P.perk.spd * nang.spd * (stage.kieu === 'choi' ? choi.nang() : 1) * (1 - P.crouch * .5) * (1 - ads * .4) * (P.hp < 35 ? .8 : 1); if (healT > 0 || useT > 0) sp *= .25; if (P.nh?.nen > .25) sp *= .72;
  const c = Math.cos(P.yaw), n = Math.sin(P.yaw), tx = (mx * c + mz * n) * sp, tz = (-mx * n + mz * c) * sp, gnd = W.floorAt(P.pos.x, P.pos.z, P.pos.y), on = P.pos.y <= gnd + .01, ka = on ? l > .1 ? 11 : 15 : 2.5; dich2.x = damp(dich2.x, tx, on ? 26 : 9, dt); dich2.z = damp(dich2.z, tz, on ? 26 : 9, dt); P.vel.x = damp(P.vel.x, dich2.x, ka, dt); P.vel.z = damp(P.vel.z, dich2.z, ka, dt); // hai tầng: vào đà và hãm đều êm, không giật cục
  if (neT > 0) { P.vel.x = neH.x * 10.5; P.vel.z = neH.z * 10.5; }
  if (P.vy) { vy = P.vy; P.vy = 0; } if (on && keys.Space && !P.down && daT <= 0) { keys.Space = false; if (P.crouch > .5) keys.KeyC = false; else { daT = .075; P.nh && (P.nh.nv = 11); } } if (daT > 0 && (daT -= dt) <= 0 && on) { vy = 5; P.nh && (P.nh.truoc = 1 - P.nh.truoc, P.nh.nv = -4); snd.step(); } vy -= (vy > 0 ? 14 : 17.5) * dt; P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt; P.pos.y += vy * dt; W.resolve(P.pos, .32, P.pos.y); if (P.pos.y <= gnd) { if (vy < -2.2) { P.nh.nv = Math.min(14, -vy * 2.5); snd.step(); snd.step(); } P.pos.y = gnd; vy = 0; } than(P, dt, P.pos.y <= gnd + .02 && vy <= 0, vy); if (neT > 0) P.nh.nen = Math.max(P.nh.nen, .5 * Math.sin(neT / .3 * Math.PI));
  for (const z of zs) if (!z.dead) { const dx = P.pos.x - z.pos.x, dz = P.pos.z - z.pos.z, d = Math.hypot(dx, dz), m = z.brute ? .95 : .55; if (d < m && d > .01) { P.pos.x += dx / d * (m - d) * .5; P.pos.z += dz / d * (m - d) * .5; } }
  const v = Math.hypot(P.vel.x, P.vel.z); if (on && v > 1) { bob += dt * v * Math.PI * 4 / (.62 + .5 * v); step -= dt * v; if (step < 0) { step = .31 + .25 * v; snd.step(); } }
  cool -= dt; shoveT -= dt; swap = Math.max(0, swap - dt * 3.2); kick = Math.max(0, kick - dt * 11); P.kick = kick; spread = clamp(spread - dt * 1.6, 0, 1); ads = damp(ads, aimDown && !P.down && reload <= 0 ? 1 : 0, 14, dt);
  const e = Math.exp(-9 * dt); punch.x *= e; punch.y *= e; if (reload > 0 && (reload -= dt) <= 0) { const g = gun[gun.cur], k = Math.min(gun.cur === 'shotgun' ? 1 : magOf(gun.cur) - g.mag, g.res); g.mag += k; if (gun.cur !== 'pistol') g.res -= k; if (gun.cur === 'lmg') snd.click(700); if (gun.cur === 'shotgun' && !fireDown) doReload(); }
  if (P.down && gun.cur !== 'pistol') doSwap('pistol'); if (fireDown || tuNo) { fire(); if (/pistol|dmr|shotgun/.test(gun.cur) && !touch) fireDown = false; }
  if (healT > 0 && (healT -= dt) <= 0) { P.hp = Math.min(100, P.hp + P.perk.hoi); P.medkit--; snd.click(900); } if (thuocT > 0 && (thuocT -= dt) <= 0) { P.hp = Math.min(100, P.hp + 25); P.thuoc--; }
  tuNhat(dt); const it = !P.down && interact(); if (touch && keys.KeyE && (!it || (useK && useK !== it.k && useT > 0) || Math.hypot(tm.x, tm.y) > .5 || fireDown)) keys.KeyE = false; if (it) { if (keys.KeyE) { if (useK !== it.k) { useK = it.k; useT = 0; } useT += dt; if (useT >= it.time) { it.run(); useT = 0; keys.KeyE = false; } } else useT = 0; } else useT = 0; ui.tip = it; ui.prog = healT > 0 ? 1 - healT / 2.5 : thuocT > 0 ? 1 - thuocT / .9 : useT > 0 ? useT / it.time : 0;
  if (P.down) { P.bleed -= dt; if (P.bleed <= 0 || bots.every(b => b.down || b.gone)) P.gone = true; }
}
const camP = V(); let cy = 1.62;
function updateCam(dt) {
  const t = game.t, ex = eye(P); cy = damp(cy, ex.y - P.pos.y, 14, dt); ex.y = P.pos.y + cy; shake = Math.max(0, shake - dt * 1.4); const sh = shake * shake * (diu ? .022 : .06), v = giat.v = damp(giat.v, Math.min(1, Math.hypot(P.vel.x, P.vel.z) / 5), 7, dt); giat.x = damp(giat.x, punch.x, 30, dt); giat.y = damp(giat.y, punch.y, 30, dt); giat.dap = damp(giat.dap, 0, 8, dt); ex.y -= (P.nh?.nen || 0) * .19;
  cam.rotation.set(P.pitch + giat.x + Math.sin(t * 27) * sh, P.yaw + giat.y + Math.cos(t * 23) * sh, (P.down ? .16 : 0) - (neT > 0 ? Math.sin(neT / .3 * Math.PI) * (diu ? .02 : .05) * (neH.x * Math.cos(P.yaw) - neH.z * Math.sin(P.yaw)) : 0) + Math.sin(bob * .5) * .004 * v, 'YXZ');
  if (third) { const f = V(0, 0, -1).applyQuaternion(cam.quaternion), r = V(1, 0, 0).applyQuaternion(cam.quaternion), back = 2.5 - ads * 1.1, off = r.clone().multiplyScalar(.62 - ads * .06).addScaledVector(f, -back).add(V(0, .16, 0)), l = off.length(); off.divideScalar(l); const h = W.rayBoxes(ex, off, l + .2); const xa_ = Math.max(.35, Math.min(l, h.t - .2)); giat.xa = xa_ < giat.xa ? damp(giat.xa, xa_, 30, dt) : damp(giat.xa, xa_, 5, dt); camP.copy(ex).addScaledVector(off, Math.min(giat.xa, Math.max(.35, h.t - .1))); cam.position.copy(camP); }
  else { cam.position.copy(ex); cam.position.y += Math.sin(bob) * .011 * v; cam.position.x += Math.cos(bob * .5) * .009 * v * Math.cos(P.yaw); cam.position.z -= Math.cos(bob * .5) * .009 * v * Math.sin(P.yaw); }
  for (const b of bots) b.body.root.visible = Math.hypot(b.pos.x - cam.position.x, b.pos.z - cam.position.z) > (third ? 1.25 : .5); // đồng đội không che camera
  giat.fov = damp(giat.fov, P.nhanh > 5.4 && v > .7 ? 5 : 0, 5, dt); const fov = (third ? 66 : 74) + giat.fov - ads * (third ? 16 + (gun.cur === 'dmr' ? 12 : 0) : spec[gun.cur].zoom) + (innerWidth < innerHeight ? 12 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  fp.root.visible = !third && healT <= 0 && thuocT <= 0 && !(ads > .82 && spec[gun.cur].kinh); const pis = gun.cur === 'pistol', G = spec[gun.cur]; for (const k in GUNS) fp[k].visible = k === gun.cur; const m = fp[gun.cur], rl = reload > 0 ? Math.sin(clamp(1 - reload / reloadMax, 0, 1) * Math.PI) : 0, sv = shoveT > .2 ? Math.sin((shoveT - .2) / .35 * Math.PI) : 0, run = (keys.ShiftLeft || P.nhanh > 5.6) && v > .5 && !fireDown ? 1 : 0;
  updateCam.r = damp(updateCam.r || 0, run, 9, dt); const R = updateCam.r, h = 1 - ads;
  m.position.set((pis ? .15 : .16) * h + sway.x * .5 + Math.cos(bob * .5) * .011 * v * h - sv * .1 - R * .05, (pis ? -.15 : -.165) * h - ads * G.ngam - sway.y * .4 + Math.abs(Math.sin(bob * .5)) * -.012 * v * h - rl * .13 - swap * .3 - R * .03 + Math.sin(t * 1.6) * .002, (pis ? -.42 - ads * .2 : -.36) + kick * (gun.cur === 'shotgun' || gun.cur === 'dmr' ? .075 : .04) - sv * .16);
  { const n = P.nh, d = P.crouch - (updateCam.c ?? 0), q = updateCam.g = damp(updateCam.g || 0, clamp(d / Math.max(dt, .004) * .012, -.05, .05), 14, dt); updateCam.c = P.crouch; if (n) { const bay_ = updateCam.b = damp(updateCam.b || 0, n.tren ? clamp(vy * .009, -.05, .045) : 0, 12, dt); m.position.y -= bay_ + n.nen * .05 + Math.abs(q); m.position.z += n.nen * .03; updateCam.x = -bay_ * 1.4 - n.nen * .12 - q * 1.2; } }
  m.rotation.set((updateCam.x || 0) + kick * .035 + rl * .5 - swap * .7 - R * .25 + sway.y * .8, .035 * h + sway.x * .9 + sv * .9 + R * .55, rl * .45 - sway.x * .8 + sv * .5);
  if (fp.root.visible) fpArms.hold(m, fpOff, rl);
}

/* ---------- đồng đội máy ---------- */
const BOT = { rifle: [1, .014], smg: [.62, .018], shotgun: [3, .026], dmr: [2.6, .006], lmg: [.9, .016], pistol: [1.4, .016] }; // nhịp bắn (kèm sát thương), độ lệch theo khoảng cách
const RB = BAN.rongBot || BAN.rong + 1, slot = [[-2.3, -.9], [3, -1.2], [-3.4, 1.2]];
function huong(s, v, dt) { // hướng đi trong hệ của người và tốc độ quay, cho dáng bước
  const l = Math.hypot(v.x, v.z) || 1, c = Math.cos(s.yaw), n = Math.sin(s.yaw), q = turn(0, s.yaw - (s.yawCu ?? s.yaw), 1, 1e9) / Math.max(dt, .001); s.yawCu = s.yaw; return { lx: (v.x * c - v.z * n) / l, lz: -(v.x * n + v.z * c) / l, xoay: q };
}
function updateBot(b, i, dt) {
  if (!!keys.KeyC !== !!b.cN) { b.cC = (b.cC ?? .12 + i * .13) - dt; if (b.cC < 0) { b.cN = !!keys.KeyC; b.cC = undefined; } } ngoi(b, b.cN && Math.hypot(b.vel.x, b.vel.z) < 3.4 && !b.down, dt); const im = stage.im && fireT <= 0 && director.phase !== 'peak'; // chưa lộ thì không bắn con đang đứng yên
  if (b.gone) { b.body.downed(0); b.body.tilt.rotation.z = 1.4; return; } b.talk -= dt; b.cd -= dt; b.kick = Math.max(0, b.kick - dt * 9); b.body.root.position.copy(b.pos);
  if (b.down) { b.bleed -= dt; if (b.bleed < 0) b.dead(); b.gun.visible = false; b.body.downed(game.t); b.body.root.rotation.y = b.yaw; const h = bots.find(o => o !== b && !o.down && !o.gone && o.pos.distanceTo(b.pos) < 1.8); if (h) { b.rev += dt; if (b.rev > 4 * h.perk.rev) revive(b); } return; }
  b.gun.visible = true; if (b.rl > 0 && (b.rl -= dt) <= 0) b.mag = magB(b); b.cham -= dt;
  if ((b.retarget -= dt) < 0) { b.retarget = .25; b.target = null; let bd = 27; for (const z of zs) { if (z.dead || (im && z.state === 'idle' && z !== lenh.z)) continue; const d = Math.hypot(z.pos.x - b.pos.x, z.pos.z - b.pos.z), q = (z === lenh.z && d < 26 ? -30 : 0) + (z.state === 'chase' ? d : d + 9) - (z.T.toi === 1 && z.state === 'chase' ? 6 : 0); if (q < bd) { const o = eye(b), e = headPos(z).sub(o), l = e.length(); if (W.rayBoxes(o, e.divideScalar(l), l).t >= l - .1) { bd = q; b.target = z; } } } }
  const yen = !zs.some(z => !z.dead && z.state === 'chase' && z.pos.distanceTo(b.pos) < 7), help = team.find(s => s !== b && s.down && !s.gone && (s === P || i === 0)) || (b.medkit && yen && (b.key === 'minh' || !bots.some(o => o !== b && o.key === 'minh' && o.medkit && !o.down && !o.gone)) ? team.find(s => s !== b && !s.down && !s.gone && s.hp < 45) : null), c = Math.cos(P.yaw), n = Math.sin(P.yaw), g = help ? { x: help.pos.x + (i - 1) * .5, z: help.pos.z + .9 } : lenh.giu ? { x: clamp(lenh.giu.x + slot[i][0] * Math.cos(lenh.yaw) + slot[i][1] * Math.sin(lenh.yaw), -RB, RB), z: lenh.giu.z - slot[i][0] * Math.sin(lenh.yaw) + slot[i][1] * Math.cos(lenh.yaw) } : { x: clamp(P.pos.x + slot[i][0] * c + slot[i][1] * n, -RB, RB), z: P.pos.z - slot[i][0] * n + slot[i][1] * c };
  let dx = g.x - b.pos.x, dz = g.z - b.pos.z, d = Math.hypot(dx, dz), v = 0; const dir = V(dx / (d || 1), 0, dz / (d || 1)); if (d > (help ? 1 : b.moving ? .5 : 1.7)) { b.moving = true; v = clamp(d * 1.6, 1.6, 5.6 * b.perk.spd) * (b.cham > 0 ? .55 : 1); if ((d > 5 || flowP.at(b.pos.x, b.pos.z) > d * 1.5 + 4) && !help && !lenh.giu) { const o = V(); if (flowP.dir(b.pos.x, b.pos.z, o)) { dir.x = o.x; dir.z = o.z; } } } else b.moving = false;
  if (d > 40 && !lenh.giu) { b.pos.set(P.pos.x, 0, P.pos.z + 1); }
  if (help && d < 1.6) { v = 0; if (help.down) { help.rev += dt; if (help.rev > 3.5 * b.perk.rev) revive(help); } else { b.cuu += dt; if (b.cuu > 2.2) { b.cuu = 0; b.medkit--; help.hp = Math.min(100, help.hp + b.perk.hoi); snd.rip(); botNoi('bang', b); } } } else b.cuu = 0;
  b.vel.x = damp(b.vel.x, dir.x * v, 9, dt); b.vel.z = damp(b.vel.z, dir.z * v, 9, dt); b.pos.x += b.vel.x * dt; b.pos.z += b.vel.z * dt; for (const o of team) if (o !== b) { const x = b.pos.x - o.pos.x, z = b.pos.z - o.pos.z, q = Math.hypot(x, z); if (q < .8 && q > .01) { b.pos.x += x / q * (.8 - q) * .3; b.pos.z += z / q * (.8 - q) * .3; } } W.resolve(b.pos, .3);
  const sp = Math.hypot(b.vel.x, b.vel.z), t = b.target; let yaw = sp > 1 ? Math.atan2(-b.vel.x, -b.vel.z) : P.yaw + (i === 2 ? 2.6 : i === 0 ? .6 : -.6), pit = 0;
  if (t && !t.dead) { const e = headPos(t), o = eye(b); yaw = Math.atan2(-(e.x - o.x), -(e.z - o.z)); pit = Math.atan2(e.y - .3 - o.y, Math.hypot(e.x - o.x, e.z - o.z));
    if (b.cd <= 0 && b.rl <= 0 && Math.abs(Math.sin((yaw - b.yaw) / 2)) < .12) { const G = BOT[b.loai]; b.cd = (rnd(.13, .3) + (Math.random() < .12 ? .7 : 0)) * G[0]; b.mag--; if (b.mag % 3 === 0) noise(b.pos, GUNS[b.loai].on * .6); if (b.mag <= 0) { b.rl = 2.2 * b.perk.rl; if (!lines.length) botNoi('nap', b); } b.kick = 1; b.shots++; const m = b.gun.localToWorld(b.gun.userData.muzzle.clone()), dd = e.clone().sub(m), L = dd.length(); dd.divideScalar(L); const dp = b.pos.distanceTo(P.pos); snd.shot(.3 * clamp(1 - dp / 30, .1, 1), b.loai); if (Math.random() < .8 - L * G[1]) { const hd = Math.random() < .13; hitZ(t, (hd ? 90 * b.perk.head : 17) * b.perk.dmg * G[0], V(dd.x, 0, dd.z).normalize(), b, hd, e.clone().add(V(0, hd ? 0 : -.35, 0))); } fx.tracer(m, e); if (muzzleT <= 0) flashAt(m, diu ? .5 : .7); } }
  b.yaw = turn(b.yaw, yaw, 10, dt); b.pitch = damp(b.pitch, pit, 10, dt); b.body.root.rotation.y = b.yaw; b.body.aim(sp, dt, b.pitch, game.t + i, { ...huong(b, b.vel, dt), reload: b.rl > 0 ? 1 : 0, kick: b.kick, crouch: b.crouch });
  if (b.hp < 40 && b.medkit && yen) { b.medkit--; b.hp = Math.min(100, b.hp + b.perk.hoi); botNoi('tu', b); }
}

/* ---------- HUD ---------- */
const ui = { tip: null, prog: 0 }; let markT = 0, alertT = 0;
function mark(k) { const m = $('#mark'); m.className = k ? 'k' : ''; markT = k ? .28 : .14; }
function alert(s) { $('#alert').textContent = s; alertT = 2.6; }
const portraits = {}, cache = {};
{ // ảnh đại diện chụp từ chính model 3D
  const s = new THREE.Scene(); s.background = new THREE.Color(0x2b3832); s.add(new THREE.HemisphereLight(0xaec4c0, 0x3a2c1e, 2.4)); const k = new THREE.DirectionalLight(0xffb26a, 4); k.position.set(-2, 1.5, -2); s.add(k); const c = new THREE.PerspectiveCamera(17, 1.6, .1, 10), old = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(256, 160, false);
  for (const o of team) { const b = human(o.key), y = b.set?.info.eye || 1.6; b.idle(0); b.head.rotation.y = -.12; s.add(b.root); c.position.set(-.35, y + .04, -1.6); c.lookAt(0, y - .02, 0); renderer.render(s, c); portraits[o.key] = canvas.toDataURL('image/jpeg', .85); s.remove(b.root); } renderer.setPixelRatio(old);
}
const anhSung = {}; if (touch) { // hình súng chụp ngang từ model cho thanh vũ khí
  const s = new THREE.Scene(); s.add(new THREE.AmbientLight(0xffffff, 6)); const k = new THREE.DirectionalLight(0xffffff, 9); k.position.set(2, 3, 0); s.add(k); const c = new THREE.OrthographicCamera(-1, 1, .4, -.4, .01, 10), old = renderer.getPixelRatio(), W2 = 160, H2 = 64; c.position.set(3, 0, 0); c.lookAt(0, 0, 0); renderer.setPixelRatio(1); renderer.setSize(W2, H2, false); renderer.setClearColor(0, 0);
  for (const g_ in GUNS) { const m = makeGun(g_); m.rotation.set(0, 0, 0); s.add(m); m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m), q = b.getCenter(V()), z = b.getSize(V()), w = Math.max(z.z / 2, z.y / 2 * W2 / H2) * 1.06; c.left = -w; c.right = w; c.top = w * H2 / W2; c.bottom = -c.top; c.position.set(3, q.y, q.z); c.updateProjectionMatrix(); renderer.render(s, c); const d = document.createElement('canvas'); d.width = W2; d.height = H2; d.getContext('2d').drawImage(canvas, 0, 0); anhSung[g_] = d.toDataURL(); s.remove(m); } renderer.setPixelRatio(old);
}
function teamHud() { for (const k in cache) delete cache[k]; $('#team').innerHTML = team.map(s => `<div class="pl ${s === P ? 'me' : ''}" id="pl-${s.key}"><img alt="" src="${portraits[s.key]}"><u></u><div><span>${esc(s.name)}</span><span></span></div><i></i></div>`).join(''); }
$('#party').innerHTML = Object.entries(ROLE).map(([k, r]) => `<div class="mate" data-k="${k}"><button aria-pressed="false" aria-label="Chọn vai ${r.role}"><img alt="" src="${portraits[k]}"></button><div><input maxlength="14" value="${esc(names[k])}" aria-label="Tên của ${r.role}" autocomplete="off" spellcheck="false"><b>${r.role}</b><em></em><span>${r.text}</span></div></div>`).join('');
const cards = () => { for (const e of document.querySelectorAll('.mate')) { const me = e.dataset.k === P.key; e.classList.toggle('on', me); e.querySelector('button').setAttribute('aria-pressed', me); e.querySelector('em').textContent = me ? 'Bạn chơi' : 'Máy chơi'; } };
for (const e of document.querySelectorAll('.mate')) {
  const k = e.dataset.k, q = e.querySelector('input'); e.addEventListener('click', ev => { if (ev.target === q || P.key === k) return; choose(k); cards(); menuScene(); });
  q.addEventListener('input', () => { names[k] = q.value.trim() || ROLE[k].name; store.set('ten.' + k, q.value.trim()); }); q.addEventListener('blur', () => { q.value = names[k]; }); q.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') q.blur(); });
}
/* màn hình chính: chọn cách chơi, chọn bản đồ, chơi tiếp từ điểm lưu */
const CACH = { truyen: ['Cốt truyện', 'Năm màn nối tiếp, có điểm lưu'], cu: ['Cầm cự', 'Từng đợt mạnh dần, sau mỗi đợt chọn một nâng cấp'], giao: ['Giao thuốc', 'Nhặt thùng thuốc, chạy tới chỗ hẹn trước khi hết giờ'], trum: ['Săn trùm', 'Năm con trùm liên tiếp, tính thời gian'] };
let chonMan = MAN;
function veMenu() { $('#menu').classList.toggle('truyen', CHE === 'truyen');
  const L = store.doc('luu'), xong = +store.get('xong') || 0, ky = store.doc('kyluc') || {}; $('#cach').innerHTML = Object.entries(CACH).map(([k, v]) => `<button data-che="${k}" aria-pressed="${k === CHE}">${v[0]}</button>`).join(''); $('#cachTa').textContent = CACH[CHE][1];
  $('#chapters').innerHTML = TR.CHUONG.map((c, i) => { const m = i + 1, k = ky[CHE + m]; return `<li><button data-man="${m}" aria-pressed="${m === chonMan}"><b>${m}. ${c[0]}</b><span>${CHE === 'truyen' ? c[1] : k ? 'Kỷ lục: ' + (CHE === 'trum' ? `${Math.floor(k / 60)} phút ${k % 60} giây` : CHE === 'cu' ? k + ' đợt' : k + ' thùng') : 'Chưa có kỷ lục'}</span>${CHE === 'truyen' && m <= xong ? '<i>Đã qua</i>' : ''}</button></li>`; }).join('');
  const co = L && CHE === 'truyen'; $('#tiep').hidden = !co; if (co) $('#tiep').innerHTML = `Chơi tiếp<small>Màn ${L.man}: ${TR.CHUONG[L.man - 1][0]}</small>`; $('#play').textContent = chonMan !== MAN ? `Mở màn ${chonMan}` : co ? 'Chơi từ đầu màn' : 'Vào trận'; $('#play').classList.toggle('phu', !!co);
  for (const b of document.querySelectorAll('[data-che]')) b.onclick = () => { CHE = b.dataset.che; store.set('che', CHE); veMenu(); }; for (const b of document.querySelectorAll('[data-man]')) b.onclick = () => { chonMan = +b.dataset.man; veMenu(); };
}
$('#play').onclick = () => { if (chonMan !== MAN) { store.set('man', chonMan); store.set('ngay', 'moi'); location.reload(); } else start(); };
$('#tiep').onclick = () => { const L = store.doc('luu'); if (L.man !== MAN) { store.set('man', L.man); store.set('ngay', 'luu'); location.reload(); } else start(L); };
{ // vừa đổi màn xong: cả màn hình là một nút vào trận, vì trình duyệt chỉ cho bật tiếng sau một cú chạm
  const n = store.get('ngay'); store.set('ngay', null); $('.lead').textContent = BAN.lead || $('.lead').textContent; if (n) { $('#cho h2').textContent = `Màn ${MAN}: ${TR.CHUONG[MAN - 1][0]}`; $('#cho p').textContent = TR.CHUONG[MAN - 1][1]; $('#cho').hidden = false; $('#cho').onclick = () => { $('#cho').hidden = true; if (n === 'luu') start(store.doc('luu')); else start(n === 'mang' ? { mang: 1 } : undefined); }; } }
$('#dsveTen').textContent = BAN.veTen; $('#dsveTa').textContent = BAN.veDan;
$('#keys').innerHTML = (touch ? [['Trái', 'kéo để đi, đẩy hết lên là chạy'], ['Phải', 'kéo để nhìn, tâm chạm zombie là súng tự nổ'], ['Né', 'sáng cam là sắp bị đánh, bấm ngay'], ['Dùng', 'hiện ra khi cần, chạm một lần là tự làm xong'], ['Ba chấm', 'đèn pin, góc nhìn, hiệu lệnh cho đội']] : [['WASD', 'đi, Shift chạy, Space nhảy, C cúi'], ['Chuột', 'trái bắn, phải ngắm, lăn đổi súng'], ['1 2 3', 'hai súng dài, súng lục'], ['R F G', 'nạp đạn, đẩy lùi, ném bom dụ'], ['E', 'giữ để nhặt đồ, băng bó, cứu bạn'], ['H / Z', 'tự băng bó / uống giảm đau'], ['Q', 'né, đúng lúc thì con đó lảo đảo'], ['X', 'chỉ zombie để cả đội bắn, hoặc giữ chỗ'], ['L / V / T', 'đèn pin / góc nhìn / chat']]).map(k => `<b>${k[0]}</b><span>${k[1]}</span>`).join('');
{ // sổ tay: ảnh chụp từ model, chỉ số thật dùng trong trận
  const vach = (t, v) => `<div><span>${t}</span><i><em style="width:${Math.round(clamp(v, .06, 1) * 100)}%"></em></i></div>`; let xong = false;
  $('#motay').onclick = () => { $('#sotay').hidden = false; $('#dsve').innerHTML = BAN.VE.map((v, i) => veCu.has(i) ? `<article><b>${v[0]}</b><p>${v[1]}</p></article>` : `<article class="chua"><b>Số ${i + 1}</b><p>Chưa tìm thấy.</p></article>`).join(''); if (xong) return; xong = true;
    const s = new THREE.Scene(); s.background = new THREE.Color(0x222d28); s.add(new THREE.HemisphereLight(0xb8cac6, 0x3a2c1e, 2.2)); const k = new THREE.DirectionalLight(0xffd0a0, 3.2); k.position.set(-2, 2, -2.4); s.add(k); const c = new THREE.PerspectiveCamera(24, 1, .1, 20), od = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(224, 224, false);
    $('#ds').innerHTML = [...BAY, 'kl'].map(q => { const Z = LOAI[q], b = new Rig(q), y = b.set.info.eye; b.root.scale.setScalar(Z.to || 1); if (Z.dang) { b.thap(Z.dang, .4, 0, 1, 2, 0, 0); b.root.rotation.y = .7; c.position.set(0, .8, -4.6); c.lookAt(.1, .55, 0); } else { b.zombie(.6, 0, 1, 2, 0, 0); b.root.rotation.y = -.35; c.position.set(0, y * .98, -2.5 * y / 1.56); c.lookAt(0, y * .8, 0); } s.add(b.root); renderer.render(s, c); const u = canvas.toDataURL('image/jpeg', .82); s.remove(b.root); return `<article><img alt="" src="${u}"><div><h3>${Z.ten}</h3><p>${Z.tinh}</p>${vach('Máu', q === 'kl' ? 1 : Z.hp / 3.6)}${vach('Sức đánh', q === 'kl' ? 1 : Z.dmg / 2.3)}${vach('Tốc độ', (Z.spd[1] * (Z.nl === 'dien' ? 1.85 : 1) - 2) / 4.9)}${vach('Giác quan', q === 'kl' ? 1 : (Z.mat / 24 + Z.tai) / 2.4)}</div></article>`; }).join(''); renderer.setPixelRatio(od); resize(); };
  $('#dong').onclick = () => { $('#sotay').hidden = true; };
}
const nutDiu = () => { diu = cd.diu; snd.am = cd.am; snd.loi = cd.loi; if (!game.paused && game.on) snd.mute(false); grade.uniforms.nh.value = diu ? .008 : .035; bloom.strength = diu ? .2 : .4; renderer.toneMappingExposure = (THAP ? 1.75 : 1.45) * cd.sang; }; khoiTao(nutDiu);
const set = (sel, prop, v) => { const k = sel + prop; if (cache[k] === v) return; cache[k] = v; const e = $(sel); if (prop.startsWith('s:')) e.style.setProperty(prop.slice(2), v); else e[prop] = v; };
const mocV = V(); let hudT = 0, cangV = 0; // cangV: độ căng của trận, điều khiển nhạc nền
function hud(dt) { // chữ và thanh máu cập nhật 12 lần/giây cho nhẹ máy; tâm ngắm thì theo từng khung hình
  const v = Math.hypot(P.vel.x, P.vel.z); set('#cross', 's:--g', (5 + v * 1.4 + spread * 16).toFixed(0) + 'px'); { const k = !third && spec[gun.cur].kinh; set('#cross', 's:opacity', ads > .5 && !third ? 0 : .85); set('#cham', 's:opacity', ads > .75 && !k ? 1 : 0); set('#kinh', 's:opacity', ads > .82 && k ? 1 : 0); } markT -= dt; set('#mark', 's:opacity', markT > 0 ? 1 : 0);
  { const q = dich_(), e = $('#moc'); if (!q || P.gone) set('#moc', 's:display', 'none'); else { const l = kc(q[0], q[1]); mocV.set(q[0], (q[2] && q.length > 2 && q[2] < 6 && stage.kieu === 'diem' ? q[2] : 1.7), q[1]).project(cam); const sau = mocV.z > 1; let x = mocV.x, y = mocV.y; if (sau) { x = -x; y = -1; } const mx = 1 - 60 / innerWidth, my = .62; if (sau || Math.abs(x) > mx || Math.abs(y) > my) { const k = Math.max(Math.abs(x) / mx, Math.abs(y) / my, .001); x /= k; y /= k; } e.style.transform = `translate(${((x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - y) / 2 * innerHeight).toFixed(1)}px)`; set('#moc', 's:display', l < 2.6 || ads > .3 ? 'none' : 'block'); set('#moc span', 'textContent', Math.round(l) + ' m'); } }
  snd.cang(cangV);
  if ((hudT += dt) < .08) return; dt = hudT; hudT = 0;
  { let n = 0, g = 0; for (const z of zs) if (!z.dead && z.state === 'chase') { const d = xa(z, P.pos); if (d < 26) { n++; if (d < 7) g++; } } const x = clamp(.12 + n * .055 + g * .07 + director.queue * .02 + (director.phase === 'peak' ? .2 : 0) + (stage.kieu === 'cu' ? .3 : stage.cuoi ? .4 : 0) + (P.hp < 30 || P.down ? .2 : 0), 0, 1); cangV = damp(cangV, x, x > cangV ? 1.6 : .35, dt); }
  for (const s of team) { const id = '#pl-' + s.key, h = Math.max(0, Math.ceil(s.gone ? 0 : s.down ? s.bleed * 2.2 : s.hp)); set(id, 'className', `pl${s === P ? ' me' : ''}${s.down ? ' down low' : h < 30 ? ' low' : h < 60 ? ' mid' : ''}${s.talk > 0 ? ' talk' : ''}`); set(id + ' div span:last-child', 'textContent', h); set(id + ' i', 's:transform', `scaleX(${clamp(h / 100, 0, 1)})`); }
  const S = mucTieu(); set('#obj b', 'textContent', P.down ? 'Bạn đã gục, chờ đồng đội kéo dậy' : S.b); set('#obj span', 'textContent', S.s || ''); { const lo = zs.some(z => !z.dead && z.state === 'chase'), xem = zs.some(z => !z.dead && z.state === 'idle' && (z.xem > 0 || z.wakeT > 0) && xa(z, P.pos) < 26); set('#dem', 'textContent', `${gioChu()} · ${sam.on > 0 ? 'Đang sấm, bắn không ai nghe' : sam.t < 3 ? 'Sắp có sấm…' : lo ? 'Chúng thấy bạn rồi' : xem ? 'Có con đang mò tới' : 'Chưa con nào thấy bạn'}`); set('#dem', 'className', sam.on > 0 ? 'sam' : lo ? 'lo' : xem ? 'xem' : ''); }
  huongT -= dt; set('#huong', 's:opacity', huongT > 0 ? Math.min(1, huongT).toFixed(2) : 0); if (huongT > 0 && huongP) $('#huong').style.rotate = (Math.atan2((huongP.x - P.pos.x) * Math.cos(P.yaw) - (huongP.z - P.pos.z) * Math.sin(P.yaw), -((huongP.x - P.pos.x) * Math.sin(P.yaw) + (huongP.z - P.pos.z) * Math.cos(P.yaw)))).toFixed(2) + 'rad'; set('#obj i', 's:display', S.p !== undefined ? 'block' : 'none'); if (S.p !== undefined) set('#obj em', 's:width', (S.p * 100).toFixed(1) + '%');
  const g = gun[gun.cur]; set('.ammo b', 'textContent', reload > 0 ? '…' : g.mag); set('.ammo span', 'textContent', gun.cur === 'pistol' ? '∞' : g.res);
  set('.sung', 'textContent', GUNS[gun.cur].ten); if (touch) {
    const so = (k, v) => set(`[data-t=${k}] em`, 'textContent', v || ''), bat = (k, v, tat) => set(`[data-t=${k}]`, 'className', v ? 'bat' : tat ? 'tat' : ''); so('heal', P.medkit + P.thuoc); set('[data-t=heal]', 'className', P.medkit + P.thuoc && P.hp < 75 && !P.down && healT <= 0 && thuocT <= 0 ? 'hien' : ''); bat('den', flash.visible); bat('ngam', aimDown); bat('hieu', lenh.giu); bat('cui', keys.KeyC); set('[data-t=ne]', 'className', neC > 0 ? 'tat' : bi(5) ? 'gap' : ''); { const q = gun[gun.cur]; set('[data-t=reload]', 'className', reload <= 0 && q.mag < magOf(gun.cur) * .45 && (q.res > 0 || gun.cur === 'pistol') ? 'hien' : ''); } set('[data-t=use]', 's:display', ui.tip ? 'flex' : 'none'); set('#stick', 'className', keys.ShiftLeft || tm.y < -.8 ? 'chay' : '');
    set('#vk', 'innerHTML', [gun.a, gun.b, 'pistol'].map(k => k ? `<button data-vk="${k}" class="${k === gun.cur ? 'on' : ''}" aria-label="${GUNS[k].ten}"><img alt="" src="${anhSung[k]}"><span>${k === gun.cur && reload > 0 ? '…' : gun[k].mag}<small>${k === 'pistol' ? '∞' : gun[k].res}</small></span></button>` : '<div>Trống</div>').join('') + `<button data-vk="bom" class="${bombs ? '' : 'het'}" aria-label="Bom dụ"><svg viewBox="0 0 24 24"><path d="M8.5 9.5h7V12a5.5 5.500 0 11-7 0zM10 9.500V6h4l4 3.500"/></svg><span>${bombs}</span></button>`); set('#mau i', 's:transform', `scaleX(${clamp((P.down ? P.bleed / 45 : P.hp / 100), 0, 1).toFixed(2)})`); set('#mau', 'className', P.hp < 30 || P.down ? 'low' : P.hp < 60 ? 'mid' : ''); set('#mau span', 'textContent', Math.max(0, Math.ceil(P.down ? P.bleed : P.hp))); }
  set('.slots', 'innerHTML', [[gun.a, GUNS[gun.a].ten, '1'], [gun.b || '-', gun.b ? GUNS[gun.b].ten : 'Chưa có súng thứ hai', '2'], ['pistol', 'Súng lục', '3'], ['b', `Bom dụ ×${bombs}`, 'G'], ['h', `Túi cứu thương ×${P.medkit}`, 'H'], ['z', `Thuốc giảm đau ×${P.thuoc}`, 'Z'], ['l', `Đèn pin ${flash.visible ? 'bật' : 'tắt'}`, 'L']].map(a => `<div class="${a[0] === gun.cur ? 'on' : ''}">${a[1]}<kbd>${a[2]}</kbd></div>`).join(''));
  set('#tip', 'innerHTML', ui.tip ? `${touch ? ui.tip.text.replace('Giữ để', 'Chạm Dùng để') : `<kbd>E</kbd>${ui.tip.text}`}` : ''); set('#prog', 's:display', ui.prog > 0 ? 'block' : 'none'); set('#prog i', 's:width', (ui.prog * 100).toFixed(0) + '%');
  alertT -= dt; set('#alert', 's:opacity', alertT > 0 ? 1 : 0);
  hurtV = Math.max(0, hurtV - dt * .9); set('#hurt', 's:opacity', Math.max(hurtV * (diu ? .5 : .85), P.hp < 30 || P.down ? .38 : 0).toFixed(2)); grade.uniforms.hurt.value = damp(grade.uniforms.hurt.value, P.down ? .8 : P.hp < 30 ? .5 : 0, 3, dt);
}
function chatLine(who, text) { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = who + ': '; d.append(b, text); $('#log').append(d); while ($('#log').children.length > 5) $('#log').firstChild.remove(); setTimeout(() => d.remove(), 14000); }
const sayBox = $('#say'); sayBox.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { const s = sayBox.value.trim(); if (s && e.key === 'Enter') { chatLine(P.name, s); setTimeout(() => { if (!game.on || bots[0].gone) return; const c = chon(TR.HO.chat); chatLine(bots[0].name, c); say(bots[0].key, c, 0, true); }, 1200); } sayBox.value = ''; sayBox.hidden = true; sayBox.blur(); lock(); } });

/* ---------- trạng thái trận ---------- */
let lanChoi = 0; const NANG0 = { dmg: 1, spd: 1, rl: 1, xuyen: 0, giap: 1, hut: 0, dau: 1, rate: 1 }, nang = { ...NANG0 }; // nâng cấp nhặt được trong chế độ Cầm cự
function reset(d) {
  Object.assign(nang, NANG0); choi.dep(); for (const k in luaChon) delete luaChon[k]; for (const g of W.gates) { g.open = 0; g.mo = false; g.box.on = true; g.mesh.position.y = 0; }
  dem = d?.dem || (lanChoi++ ? BAN.dem[Math.floor(Math.random() * BAN.dem.length)] : BAN.dem[0]); scene.fog.density = DEM[dem].suong; sam.on = 0; sam.t = 20; veNhat.clear(); neT = neC = neDep = haLen = huongT = 0; lenh.z = lenh.giu = null; keys.KeyC = false; for (const v of vat) { v.hp = v.hp0; v.keu = v.cho = 0; v.dung = v.no = false; v.g.visible = true; }
  D = { ...DIF[dif] }; if (THAP) D.max = Math.round(D.max * .8); for (const z of zs) { z.used = false; z.body.root.visible = false; } zs.length = 0; team.forEach((s, i) => { s.gone = false; s.reset(...BAN.vao[i]); s.yaw = BAN.huong || 0; }); { const k = P.perk.sung; Object.assign(gun, { cur: k, a: k, b: null, pistol: { mag: 15, res: 999 } }); gun[k] = { mag: magOf(k), res: GUNS[k].res }; } baySung(d); thuocT = fireT = 0; flash.visible = true; bombs = 1 + P.perk.bomb; reload = healT = useT = vy = hurtV = shake = 0; bomb.live = false; bomb.m.visible = false; lines.length = 0; sayT = 0; for (const k in saidAt) delete saidAt[k]; W.bakeGrid(); director.reset(); setStage(BUOC[0].id); game.t = 0; game.over = false; flowS.build(team.map(s => s.pos)); flowP.build([P.pos]);
  if (CHE === 'truyen') for (const [x, z, n] of BAN.rai) { const p = BAN.nup ? V(rnd(-x, x), 0, z) : V(x + rnd(-.8, .8), 0, z + rnd(-.8, .8)); W.resolve(p, .5); spawn(p.x, p.z); }
  if (BAN.nup && CHE === 'truyen') for (const a of W.alleys) if (a.z > W.GATE_Z && Math.random() < .55) { const q = spawn(Math.sign(a.x) * 10.6, a.z - .6, { kind: 'ong:la' }); q.yaw = Math.sign(a.x) * Math.PI / 2; }
}
let daXem = false; const baoDem = () => alert(`${DEM[dem].ten}: ${DEM[dem].ta.toLowerCase()}`);
function start(d) { if (touch) try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); } catch { /* ứng dụng không cho toàn màn hình */ }
  snd.start(); snd.mute(false); teamHud(); if (d?.v) napLuu(d); else { reset(); if (d?.mang) nhanMang(); } game.on = true; film.on = false; document.body.classList.remove('phim'); game.paused = false; document.body.className = ''; $('#hud').hidden = false; $('#over').hidden = $('#pause').hidden = true; $('#touch').hidden = !touch; lock(); if (CHE !== 'truyen') { choi.vao(CHE); return; } if (d?.v) return; if (!daXem) { daXem = true; phim(BAN.moDau(ten), () => { baoDem(); luu(); }, false); } else { baoDem(); luu(); } }
function nhanMang() { const m = store.doc('mang'); if (!m) return; for (const k in m.o) gun[k] = { ...m.o[k], res: GUNS[k].max }; gun.a = m.a; gun.b = m.b; gun.cur = m.a; P.cam_(m.a); bombs = Math.max(bombs, m.bombs); P.thuoc = Math.max(1, m.thuoc); }
function finish(win) { if (game.over) return; game.over = true; fireDown = false; document.exitPointerLock?.(); const C = CHE !== 'truyen' && choi.tong(); $('#over h2').textContent = C ? C.h : win ? BAN.thang[0] : 'Cả đội không qua khỏi'; $('#over p').textContent = C ? C.p : win ? BAN.thang[1] : BAN.thua; const L = store.doc('luu'), con = !win && !C && L?.man === MAN; $('#lai').hidden = !con; $('#sang').hidden = !(win && !C && MAN < 5); $('#sang').textContent = `Sang màn ${MAN + 1}: ${TR.CHUONG[MAN]?.[0]}`; $('#again').textContent = C ? 'Chơi lại' : 'Chơi lại từ đầu màn'; if (win && !C) { store.set('xong', Math.max(MAN, +store.get('xong') || 0)); store.set('luu', null); store.set('mang', JSON.stringify({ a: gun.a, b: gun.b, o: Object.fromEntries([gun.a, gun.b].filter(Boolean).map(k => [k, gun[k]])), bombs, thuoc: P.thuoc })); } $('#kq').innerHTML = [...(C ? C.o : [['Tới lúc', gioChu()], [BAN.veTen, `${veNhat.size}/${BAN.VE.length}`]]), ['Hạ lén', haLen], ['Né đẹp', neDep], ['Trời', DEM[dem].ten]].map(a => `<div><b>${a[1]}</b><span>${a[0]}</span></div>`).join(''); $('#over table').innerHTML = '<tr><th>Người chơi</th><th>Hạ</th><th>Trúng đầu</th><th>Chính xác</th></tr>' + team.map(s => `<tr><td>${esc(s.name)}</td><td>${s.kills}</td><td>${s.heads}</td><td>${s.shots ? Math.min(100, Math.round(s.hits / s.shots * 100)) : 0}%</td></tr>`).join(''); $('#over').hidden = false; }
function toMenu() { if (film.on) { film.xong = null; boQua(); } game.on = false; flash.visible = true; game.paused = false; document.exitPointerLock?.(); document.body.className = 'menu'; $('#hud').hidden = $('#over').hidden = $('#pause').hidden = true; $('#over').hidden = true; $('#pause').hidden = true; $('#hurt').style.opacity = 0; delete cache['#hurts:opacity']; grade.uniforms.hurt.value = 0; menuScene(); veMenu(); }
function menuScene() { for (const z of zs) { z.used = false; z.body.root.visible = false; } zs.length = 0; snd.mute(true); const at = [[.55, -11.2, .25], [1.55, -11.9, .1], [-.35, -12.3, -.1], [2.45, -12.6, .35]]; team.forEach((s, i) => { s.down = s.gone = false; s.pos.set(at[i][0] + BAN.menu[0], BAN.menu[2] || 0, at[i][1] + BAN.menu[1]); s.yaw = Math.PI + at[i][2]; s.cam_(s.perk.sung); s.body.root.visible = true; }); for (const m of roi) m.g.visible = false; dauH.visible = false; for (const m of moc3) m.g.visible = false; $('#hoi').hidden = true; hoiCho = null; scene.fog.density = DEM[BAN.dem[0]].suong; }
let locked = false, noLock = touch;
function lock() { if (touch) return; try { const p = canvas.requestPointerLock(); p?.catch?.(() => { noLock = true; }); } catch { noLock = true; } }
document.addEventListener('pointerlockerror', () => { noLock = true; });
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (was && !locked && game.on && !game.over && !film.on && sayBox.hidden && !hoiCho) { game.paused = true; $('#pause').hidden = false; fireDown = aimDown = false; } });
$('#again').onclick = () => start(); $('#lai').onclick = () => start(store.doc('luu')); $('#sang').onclick = () => { store.set('man', MAN + 1); store.set('ngay', 'mang'); location.reload(); }; $('#tomenu').onclick = $('#quit').onclick = toMenu; $('#resume').onclick = () => { game.paused = false; $('#pause').hidden = true; lock(); };
for (const b of document.querySelectorAll('[data-cam]')) b.onclick = () => { third = b.dataset.cam === '3'; camBtns(); }; for (const b of document.querySelectorAll('[data-dif]')) b.onclick = () => { dif = +b.dataset.dif; for (const o of document.querySelectorAll('[data-dif]')) o.setAttribute('aria-pressed', o === b); };
const camBtns = () => { for (const o of document.querySelectorAll('[data-cam]')) o.setAttribute('aria-pressed', (o.dataset.cam === '3') === third); };
const active = () => game.on && !game.over && !game.paused && !film.on, tamDung = () => { game.paused = true; $('#pause').hidden = false; fireDown = aimDown = false; }; $('#boqua').onclick = () => { boQua(); if (game.on && !game.over) lock(); }; if (!touch) $('#boqua').textContent = 'Bỏ qua: phím Space';
const vuKhi = () => [gun.a, gun.b, 'pistol'].filter(Boolean), doiSung = n => { if (P.down) return; const v = vuKhi(); doSwap(v[(v.indexOf(gun.cur) + n + v.length) % v.length]); };
const mauNhanh = () => { if (P.thuoc && (P.hp > 55 || !P.medkit)) act.KeyZ(); else act.KeyH(); };
const act = { KeyQ: ne, KeyX: hieu, KeyR: doReload, KeyF: shove, KeyV: () => { third = !third; camBtns(); }, Digit1: () => !P.down && doSwap(gun.a), Digit2: () => !P.down && doSwap(gun.b), Digit3: () => doSwap('pistol'), KeyZ: () => { if (P.thuoc && P.hp < 100 && !P.down && thuocT <= 0 && healT <= 0) { thuocT = .9; snd.click(2400); } }, KeyG: throwBomb, KeyL: () => { flash.visible = !flash.visible; snd.click(3000); }, KeyH: () => { if (P.medkit && P.hp < 90 && !P.down && healT <= 0) { healT = 2.5; reload = 0; snd.rip(); } }, KeyT: () => { sayBox.hidden = false; for (const k in keys) keys[k] = false; fireDown = false; document.exitPointerLock?.(); sayBox.focus(); } };
addEventListener('keydown', e => { if (hoiCho && /^Digit[1-3]$/.test(e.code)) { traLoi(+e.code[5] - 1); return; } if (film.on) { if (/^(Space|Enter|Escape)$/.test(e.code) && !e.repeat) { e.preventDefault(); boQua(); } return; } if (!active()) return; if (/^(Space|Tab|Key|Digit|Alt)/.test(e.code) && !e.metaKey) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; act[e.code]?.(); if (e.code === 'Escape' && noLock) tamDung(); });
addEventListener('wheel', e => { if (active() && !touch) doiSung(e.deltaY > 0 ? 1 : -1); }, { passive: true });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; fireDown = aimDown = false; });
canvas.addEventListener('mousedown', e => { if (!active() || touch) return; if (!locked && !noLock) return lock(); if (e.button === 0) fireDown = true; if (e.button === 2) aimDown = true; }); addEventListener('mouseup', e => { if (e.button === 0) fireDown = false; if (e.button === 2) aimDown = false; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => { if (active() && (locked || noLock) && !touch) { look.x += clamp(e.movementX, -200, 200) * .0022; look.y += clamp(e.movementY, -200, 200) * .0022; } });
{ let sid = null, lid = null, sx, sy, lx, ly, lt = 0, khoa = false; const kn = $('#stick i'); // cảm ứng
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !active()) return; if (e.clientX < innerWidth * .42 && sid === null) { khoa = false; keys.ShiftLeft = false; sid = e.pointerId; sx = e.clientX; sy = e.clientY; const st = $('#stick'), h = st.offsetWidth / 2; st.style.cssText = `left:${clamp(sx, h, innerWidth) - h}px;top:${clamp(sy, h, innerHeight - h) - h}px;bottom:auto`; } else if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  addEventListener('pointermove', e => { if (e.pointerId === sid) { let dx = (e.clientX - sx) / 48, dy = (e.clientY - sy) / 48; const l = Math.hypot(dx, dy); khoa = dy < -1.65 && Math.abs(dx) < 1.1; const k = l < .1 ? 0 : Math.pow(Math.min(1, (l - .1) / .8), 1.15) / l; tm.x = dx * k; tm.y = dy * k; $('#khoa').className = khoa ? 'on' : ''; kn.style.transform = `translate(${tm.x * 34}px,${tm.y * 34}px)`; } else if (e.pointerId === lid) { const dx = e.clientX - lx, dy = e.clientY - ly, g = Math.max(4, e.timeStamp - lt), k = .0046 + .0042 * clamp(Math.hypot(dx, dy) / g / 1.6, 0, 1); look.x += dx * k; look.y += dy * k * .85; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; } });
  const up = e => { if (e.pointerId === sid) { sid = null; tm.x = 0; tm.y = khoa ? -1 : 0; keys.ShiftLeft = khoa; kn.style.transform = ''; $('#stick').style.cssText = ''; } if (e.pointerId === lid) lid = null; if (e.type === 'pointercancel') { fireDown = false; keys.KeyE = false; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const them = $('#touch'), map = { reload: doReload, them: () => them.classList.toggle('mo'), cam: act.KeyV, heal: mauNhanh, hieu, ne: thoat, den: act.KeyL, ngam: () => { aimDown = !aimDown; }, cui: () => { keys.KeyC = !keys.KeyC; }, dung: tamDung }; for (const b of document.querySelectorAll('#touch [data-t]')) { const k = b.dataset.t; b.addEventListener('pointerdown', e => { e.preventDefault(); if (!active()) return; b.setPointerCapture?.(e.pointerId); if (/^(fire|ngam|jump|cui|ne|reload|use|heal)$/.test(k) && lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } if (k === 'fire' || k === 'fire2') fireDown = true; else if (k === 'jump') keys.Space = true; else if (k === 'use') keys.KeyE = !keys.KeyE; else map[k](); }); const off = () => { if (k === 'fire' || k === 'fire2') fireDown = false; if (k === 'jump') keys.Space = false; }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); }
  $('#vk').addEventListener('pointerdown', e => { const b = e.target.closest('[data-vk]'); e.preventDefault(); if (!b || !active()) return; const k = b.dataset.vk; if (k === 'bom') throwBomb(); else if (k === gun.cur) doReload(); else if (!P.down) doSwap(k); }); }

/* ---------- tay cầm ---------- */
function tayCam(dt) {
  const g = navigator.getGamepads && [...navigator.getGamepads()].find(q => q?.connected && q.mapping === 'standard'); if (!g) { pad.x = pad.y = 0; return; } const z = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, B = g.buttons.map(b => b.pressed || b.value > .4), xg = i => B[i] && !pad.b[i], xl = i => !B[i] && pad.b[i];
  if (B.some(Boolean) || g.axes.some(a => Math.abs(a) > .3)) pad.co = true; if (film.on) { if (xg(0)) boQua(); } else if (active()) {
    pad.x = z(g.axes[0]); pad.y = z(g.axes[1]); const a = z(g.axes[2]), b = z(g.axes[3]); look.x += a * Math.abs(a) * 3.4 * dt; look.y += b * Math.abs(b) * 2.3 * dt;
    if (xg(7)) fireDown = true; if (xl(7)) fireDown = false; if (xg(6)) aimDown = true; if (xl(6)) aimDown = false; if (xg(0)) keys.Space = true; if (xl(0)) keys.Space = false; if (xg(1)) ne(); if (xg(2)) { if (ui.tip) keys.KeyE = true; else doReload(); } if (xl(2)) keys.KeyE = false; if (xg(3)) doiSung(1); if (xg(4)) throwBomb(); if (xg(5)) shove(); if (xg(10)) pad.chay = !pad.chay; if (!pad.y) pad.chay = false; if (xg(11)) keys.KeyC = !keys.KeyC; if (xg(12)) act.KeyL(); if (xg(13)) mauNhanh(); if (xg(14)) hieu(); if (xg(15)) act.KeyV(); if (xg(9)) tamDung(); }
  else { pad.x = pad.y = 0; if (xg(9) && game.paused) $('#resume').click(); } pad.b = B;
}

const choi = taoChoi({ moCua, THREE, V, W, A, P, bots, team, zs, scene, D: () => D, dif: () => dif, BAN, MAN, spawn, director, alert, snd, store, finish, hoi, nang, gun, GUNS, kc, rnd, clamp, game, setStage, flow: flowS, vongG, vongM, noi, them: () => { bombs = Math.min(3, bombs + 1); P.medkit = Math.min(P.perk.kit + 1, P.medkit + 1); P.thuoc = Math.min(3, P.thuoc + 1); for (const k of [gun.a, gun.b]) if (k) gun[k].res = GUNS[k].max; for (const b of bots) { b.medkit = 1; if (b.gone) { b.gone = false; b.body.tilt.rotation.z = 0; b.pos.copy(P.pos); revive(b); } } } });
/* ---------- vòng lặp ---------- */
function sim(dt) {
  game.t += dt; if ((flowT -= dt) < 0) { flowT = .35; flowS.build(team.filter(s => !s.gone).map(s => s.pos)); flowP.build([P.pos]); }
  updateP(dt); bots.forEach((b, i) => { snd.p = huongTai(b.pos); updateBot(b, i, dt); }); snd.p = 0; updateBomb(dt); updateVat(dt); updateSam(dt); if (lenh.z && ((lenh.t -= dt) < 0 || lenh.z.dead || !lenh.z.used)) lenh.z = null; if (lenh.giu && lenh.giu.distanceTo(P.pos) > 24) { lenh.giu = null; botNoi('theo'); } dauH.visible = !!lenh.z; if (lenh.z) dauH.position.copy(headPos(lenh.z)).y += .5; for (let i = zs.length - 1; i >= 0; i--) { const z = zs[i]; snd.p = huongTai(z.pos); const con = updateZ(z, dt); snd.p = 0; if (!con || (!z.dead && z.pos.z - P.pos.z > 55)) { z.used = false; z.body.root.visible = false; zs.splice(i, 1); } } director.update(dt); story(dt); P.talk -= dt;
  P.body.root.visible = third; if (third) { P.body.root.position.copy(P.pos); P.body.root.rotation.y = P.yaw; P.gun.visible = !P.down; if (P.down) P.body.downed(game.t); else P.body.aim(Math.hypot(P.vel.x, P.vel.z), dt, P.pitch, game.t, { ...huong(P, P.vel, dt), reload: reload > 0 ? 1 : 0, crouch: P.crouch, kick, ...P.nh }); }
}
/* ---------- lửa trong thùng phuy: ngọn lửa cuộn chậm, không nhấp nháy ---------- */
const ngonLua = (() => { const n = W.luaCho.length, g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1.15, 1.9).translate(0, .85, 0)); g.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(W.luaCho.flat()), 3)); g.instanceCount = n; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
  vertexShader: 'attribute vec3 o;varying vec2 u;varying float s;void main(){u=uv;s=o.x*3.7+o.z;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec4 m=viewMatrix*vec4(o+r*position.x+vec3(0.,position.y,0.),1.);gl_Position=projectionMatrix*m;}',
  fragmentShader: 'varying vec2 u;varying float s;uniform float t;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}void main(){float y=u.y,x=(u.x-.5)*2.;float w=n(vec2(x*2.+s,y*2.6-t*1.5))*.6+n(vec2(x*4.5+s,y*5.-t*2.4))*.4;x+=(w-.5)*y*1.1;float b=1.-abs(x)*(1.6+y*1.8);float f=smoothstep(0.,.6,b)*smoothstep(1.,.12,y+(1.-w)*.55)*smoothstep(0.,.07,y);vec3 c=mix(vec3(.75,.12,.02),vec3(1.5,.72,.2),smoothstep(.15,.8,f));vec3 q=c*f*1.25;gl_FragColor=vec4(q+vec3(.5,.16,.04)*.14*max(0.,1.-length(vec2((u.x-.5)*2.,(y-.3)*1.5))),1.);}' })); m.frustumCulled = false; scene.add(m); return m; })();

/* ---------- bỏ vẽ thứ ngoài khung hình, bóng tròn dưới chân ---------- */
const khuc = [], fru = new THREE.Frustum(), fm = new THREE.Matrix4(), cau = new THREE.Sphere(new THREE.Vector3(), 1.6); scene.traverse(o => { if (o.userData.khuc) { if (!o.boundingSphere && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); khuc.push([o, (o.boundingSphere || o.geometry.boundingSphere).center.z]); } });
const bong = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), G = g.createRadialGradient(32, 32, 4, 32, 32, 31); G.addColorStop(0, 'rgba(0,0,0,.75)'); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 48); m.frustumCulled = false; m.visible = THAP; scene.add(m); return m; })(), bm = new THREE.Matrix4();
function catBot() {
  cam.updateMatrixWorld(); fru.setFromProjectionMatrix(fm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const xaM = THAP ? 66 : 110; for (const [o, z] of khuc) o.visible = Math.abs(z - cam.position.z) < xaM + 12; let n = 0;
  const xet = (b, p, to) => { cau.center.set(p.x, p.y + .9, p.z); cau.radius = 1.6 * (to || 1); const thayDuoc = b.tilt.visible = fru.intersectsSphere(cau) && cau.center.distanceToSquared(cam.position) < 75 * 75; if (THAP && thayDuoc && b.root.visible && n < 48) { bm.makeScale(to || 1, 1, to || 1); bm.setPosition(p.x, W.be(p.x, p.z) + .025, p.z); bong.setMatrixAt(n++, bm); } };
  for (const z of zs) xet(z.body, z.pos, z.brute ? 1.5 : 1); for (const q of team) xet(q.body, q.pos); if (THAP) { bong.count = n; bong.instanceMatrix.needsUpdate = true; }
}
function lamNong() { // dựng sẵn zombie, đưa hết ảnh và shader lên GPU trước khi vào trận để không khựng giữa chừng
  for (const k of [...BAY, 'kl']) for (let i = 0; i < (k === 'kl' ? 1 : LOAI[k].toi ? 1 : 3); i++) { const q = { body: new Rig(k), kind: k, brute: k === 'kl', used: false }; q.body.root.visible = false; scene.add(q.body.root); POOL.push(q); }
  for (const s of team) for (const k in GUNS) if (k !== s.loai) { const c = s.loai; s.cam_(k); s.cam_(c); }
  const an = []; scene.traverse(o => { if (!o.visible) { an.push(o); o.visible = true; } if (o.material) for (const m of [].concat(o.material)) for (const t of [m.map, m.normalMap, m.emissiveMap, m.alphaMap, m.roughnessMap]) if (t?.image) renderer.initTexture(t); });
  renderer.setSize(64, 64, false); if (THAP) renderer.render(scene, cam); else { composer.setSize(64, 64); composer.render(.016); } for (const o of an) o.visible = false; for (const z of POOL) z.body.root.visible = false; resize();
}
let last = performance.now(), T = 0, slow = 0, frames = 0;
let chieu = 1; // như mắt điều tiết: thứ gì đứng sát trước đèn pin thì đèn dịu lại từ từ, không cháy trắng
function dieuTiet(dt) { let d = 9; for (const z of [...zs, ...bots]) { const x = z.pos.x - P.pos.x, y = z.pos.z - P.pos.z, l = Math.hypot(x, y); if (l < d && (-x * Math.sin(P.yaw) - y * Math.cos(P.yaw)) > l * .86) d = l; } chieu = damp(chieu, clamp(d / 9, .14, 1), 6, dt); }
function frame(dt) {
  T += dt; tayCam(dt); if (game.on) { if (film.on) { if (!game.paused) phimTick(dt); } else if (!game.paused && !game.over) { const n = Math.ceil(dt / .034); for (let i = 0; i < n && !game.over; i++) sim(dt / n); updateCam(dt); dieuTiet(dt); hud(dt); } }
  else { const wide = innerWidth > 820; cam.fov = wide ? 38 : 50; cam.updateProjectionMatrix(); const [mx, mz] = BAN.menu; cam.position.set((wide ? .3 + Math.sin(T * .16) * .22 : 1.05) + mx, 1.42, (wide ? -6 : -5.2) + mz); cam.lookAt((wide ? .75 : 1.05) + mx, wide ? 1.12 : .55, -12 + mz); fp.root.visible = false; team.forEach((s, i) => { s.body.root.position.copy(s.pos); s.body.root.rotation.y = s.yaw; s.body.aim(0, dt, -.28, T + i * 1.7, {}); s.body.head.rotation.x = .12; }); }
  muzzleT -= dt; if (muzzleT <= 0) { muzzle.intensity *= Math.exp(-(diu ? 9 : 22) * dt); star.visible = false; } boomL.intensity *= Math.exp(-4 * dt); flash.position.z = game.on ? (third ? -3 : -1) : .1; flash.angle = film.on ? .85 : .5; flash.intensity = film.on ? (film.ds[film.i]?.den || 45) * .6 : game.on ? (third ? 190 : 150) * chieu : 40;
  const c = game.on ? P.pos : V(BAN.menu[0], 0, BAN.menu[1] - 11); moon.position.set(c.x - 9, 26, c.z + 11); moon.target.position.copy(c); world.sky.position.copy(cam.position); updateLamps(dt, T); fx.update(game.paused ? 0 : dt, cam, T); W.tNuoc.value = T; BAN.moi?.(T, game.on ? stage?.i ?? 9 : 3, film.on && game.on ? film : null); { const m = DEM[dem].mua !== 0 && !W.trongNha(cam.position.x, cam.position.z); fx.rain.visible = fx.sp.visible = m; snd.nenAm?.(DEM[dem].mua === 0 ? 0 : m ? 1 : .35, BAN.am); } ngonLua.material.uniforms.t.value = T; grade.uniforms.t.value = T;
  catBot(); if (THAP) renderer.render(scene, cam); else composer.render(dt);
}
let deu = 1 / 60, no = 0; // nhịp khung hình đều: san bớt dao động của đồng hồ, không trôi giờ
function loop(now) { const dt = Math.min(.1, (now - last) / 1000); last = now; if (!window.__hold) { deu += (dt - deu) * (Math.abs(dt - deu) > .02 ? .6 : .15); no += dt - deu; const bu = clamp(no * .1, -deu * .3, deu * .3); no -= bu; if (Math.abs(no) > .1) no = 0; frame(clamp(deu + bu, .001, .1)); if (++frames > 40 && !document.hidden) { slow = damp(slow, Math.min(dt, .08), 1.4, dt); if (slow > .0215 && pr > PRN + .02) { pr = tranPR = Math.max(PRN, pr * .86); slow = .018; frames = 0; resize(); } else if (slow < .0172 && pr < tranPR - .01 && frames > 300) { pr = Math.min(tranPR, pr * 1.12); frames = 0; resize(); } } } requestAnimationFrame(loop); }
resize(); { const k = store.get('vai'); if (ROLE[k]) choose(k); } cards(); teamHud(); menuScene(); lamNong(); taiGiong(MAN); slow = .016; $('#play').disabled = false; veMenu(); requestAnimationFrame(loop);
window.__game = { phim, thay, dich: () => dich_(), kill, toMenu, luu, napLuu, get stageI() { return stage?.i; }, xongBuoc, vaoBuoc, moCua, hoi, traLoi, BAN, choi, nang, luaChon, store, set che(v) { CHE = v; }, conMoc: () => conMoc(), than, ngoi, frame, choose, names, get bombs() { return bombs; }, P, bots, zs, keys, game, W, start, spawn, finish, director, setStage, get stage() { return stage; }, film, boQua, flash, renderer_: renderer, THAP, scene, GUNS, LOAI, gunState: () => ({ reload, healT, thuocT, bombs }), noise, wake, roi, vat, sam, lenh, cd, act, hieu, ne, story, noTung, banVat, veNhat, updateP, tm, pad, cam, get ne_() { return { neT, neC, neDep, haLen }; }, get tuNo() { return tuNo; }, SANG, set dem(v) { dem = v; }, get dem() { return dem; }, gioChu, get daXem() { return daXem; }, set daXem(v) { daXem = v; }, set third(v) { third = v; }, set fire(v) { fireDown = v; }, set aim(v) { aimDown = v; }, renderer, gun, throwBomb, setPR(v) { pr = v; resize(); } };
