// Bản chơi thử "Chuyến xe cuối": vòng lặp game, điều khiển, bot, zombie, đạo diễn AI, HUD.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { loadHumans, Rig } from './human.js';
import { makeRifle, makePistol, makeBomb } from './models.js';
import * as W from './world.js';
import * as A from './assets.js';
import { FX, Sound } from './fx.js';

const $ = s => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const turn = (a, b, k, dt) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * (1 - Math.exp(-k * dt)); };
const touch = matchMedia('(pointer:coarse)').matches;
await Promise.race([Promise.all([700, 800].map(w => document.fonts.load(w + ' 40px "Saira Condensed"', 'PHỞ ĐÊM'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});

const ZK = ['vp', 'nu', 'ong', 'chay', 'cn', 'yta', 'bv', 'vp:b'], HUM = ['nam', 'han', 'khoa', 'minh', ...ZK, 'kl'];
// Bốn vai: chức danh, năng lực. Tên do người chơi tự đặt ở màn hình chính, lưu trong máy.
const BASE = { dmg: 1, head: 1, spd: 1, mag: 40, rl: 1, rev: 1, gen: 1, kit: 1, bomb: 0 };
const ROLE = {
  nam: { name: 'Nam', role: 'Xung kích', text: 'Súng trường mạnh hơn 20%, băng 50 viên', ...BASE, dmg: 1.2, mag: 50 },
  han: { name: 'Hân', role: 'Trinh sát', text: 'Chạy nhanh hơn 15%, bắn trúng đầu mạnh hơn 50%', ...BASE, spd: 1.15, head: 1.5 },
  khoa: { name: 'Khoa', role: 'Thợ máy', text: 'Bật máy nhanh gấp đôi, nạp đạn nhanh hơn 25%, thêm 1 bom dụ', ...BASE, gen: .5, rl: .75, bomb: 1 },
  minh: { name: 'Minh', role: 'Quân y', text: 'Cứu đồng đội nhanh gấp đôi, mang 2 túi cứu thương', ...BASE, rev: .5, kit: 2 },
};
const store = { get(k) { try { return localStorage.getItem('cxc.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('cxc.' + k, v); } catch { /* trình duyệt chặn lưu thì thôi */ } } };
const names = Object.fromEntries(Object.keys(ROLE).map(k => [k, (store.get('ten.' + k) || ROLE[k].name).slice(0, 14)])), esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
await Promise.all([A.loadAll(v => { $('#play').textContent = `Đang tải ${Math.round(v * 100)}%`; }), loadHumans(HUM)]).catch(e => { $('#play').textContent = 'Không tải được, thử mở lại trang'; throw e; });
const human = k => new Rig(k);
/* ---------- dựng hình ---------- */
const canvas = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050706); scene.fog = new THREE.FogExp2(0x080c0b, .036);
const cam = new THREE.PerspectiveCamera(74, 1, .04, 400); scene.add(cam);
const world = W.buildWorld(scene); W.bakeGrid();
{ // phản chiếu môi trường cho mặt đường ướt
  const s = new THREE.Scene(), add = (c, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); s.add(m); };
  s.background = new THREE.Color(0x0b1110); for (let i = 0; i < 7; i++) { add(new THREE.Color(0xff9a45).multiplyScalar(7), 5, 5, -24 + i * 8, .8, .3, .8); add(new THREE.Color([0xb02a20, 0x2f8d63, 0x9a3b80, 0xc9a13d][i % 4]).multiplyScalar(2), -8, 3, -22 + i * 7, .4, 2.4, 1); }
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(s, .02).texture; scene.environmentIntensity = .13; p.dispose();
}
scene.add(new THREE.HemisphereLight(0x7d979a, 0x2a261f, .62));
const moon = new THREE.DirectionalLight(0x8fb0ba, .62); moon.castShadow = true; moon.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 70 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .03; scene.add(moon, moon.target);
const flash = new THREE.SpotLight(0xf6efdc, 34, 46, .46, .8, 1.05); flash.castShadow = true; flash.shadow.mapSize.set(touch ? 512 : 1024, touch ? 512 : 1024); flash.shadow.camera.near = .6; flash.shadow.bias = -.002; { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); const G = g.createRadialGradient(128, 128, 0, 128, 128, 126); for (const [a, v] of [[0, 255], [.28, 235], [.36, 120], [.5, 105], [.56, 150], [.62, 70], [1, 0]]) G.addColorStop(a, `rgb(${v},${v},${v})`); g.fillStyle = G; g.fillRect(0, 0, 256, 256); flash.map = new THREE.CanvasTexture(c); } flash.position.set(.15, -.12, .1); flash.target.position.set(0, 0, -10); cam.add(flash, flash.target);
const muzzle = new THREE.PointLight(0xffb45e, 0, 13, 1.8); scene.add(muzzle); let muzzleT = 0;
const boomL = new THREE.PointLight(0xff8a35, 0, 34, 1.6); scene.add(boomL);
const pool = [...Array(touch ? 5 : 8)].map(() => { const l = new THREE.PointLight(0xffffff, 0, 10, 1.7); scene.add(l); return { l, src: null, v: 0 }; });
function updateLamps(dt, t) {
  const c = game.on ? P.pos : cam.position, near = W.lamps.map(s => ({ s, d: Math.hypot(s.x - c.x, s.z - c.z) - (s.main ? 9 : 0) })).sort((a, b) => a.d - b.d).slice(0, pool.length).map(o => o.s);
  for (const p of pool) { if (p.src && !near.includes(p.src)) { p.v -= dt * 3; if (p.v <= 0) p.src = null; } else if (p.src) p.v = Math.min(1, p.v + dt * 2); if (!p.src) { const s = near.find(n => !pool.some(q => q.src === n)); if (s) { p.src = s; p.v = 0; p.l.position.set(s.x, s.y, s.z); p.l.color.set(s.c); p.l.distance = s.r; } }
    const s = p.src; p.l.intensity = s ? s.i * Math.max(0, p.v) * (s.fl && Math.sin(t * 13 + s.z) * Math.sin(t * 7.3) > .55 ? .15 : 1) : 0; }
}
const fx = new FX(scene), snd = new Sound();

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: touch ? 0 : 4 }));
composer.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .6, .92); composer.addPass(bloom); composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, hurt: { value: 0 }, asp: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,hurt;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 c=u-.5;float r=dot(c,c);vec3 k=vec3(texture2D(tDiffuse,u+c*r*.005).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-c*r*.005).b);
  float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,.72-hurt*.5);k=mix(k*vec3(.9,1.02,1.02),k*vec3(1.05,1.,.93),smoothstep(.08,.6,l));k=k*1.1-.006;
  k*=1.-r*(1.35+hurt*.6);k+=(h(u*900.+fract(t))-.5)*.05;gl_FragColor=vec4(k,1.);}` }); composer.addPass(grade);
let pr = Math.min(devicePixelRatio, touch ? 1.25 : 1.5);
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); fx.pts.material.uniforms.h.value = h * pr; }
addEventListener('resize', resize);

/* ---------- nhân vật ---------- */
const DIF = [{ hp: 45, dmg: 3, horde: 9, max: 17 }, { hp: 55, dmg: 6, horde: 14, max: 24 }, { hp: 65, dmg: 10, horde: 19, max: 30 }];
let dif = 1, third = false, D = DIF[1];
const game = { on: false, t: 0, over: false, paused: false };
class Survivor {
  constructor(key) { Object.assign(this, { key, pos: V(), vel: V(), yaw: 0, pitch: 0 }); this.body = human(key); this.gun = makeRifle(); const real = this.body instanceof Rig; if (real) this.body.gun = this.gun; this.gun.position.set(real ? .1 : .12, real ? this.body.R.ua.position.y - .13 : .3, real ? -.3 : -.33); this.gun.rotation.set(0, .28, 0); this.body.spine.add(this.gun); scene.add(this.body.root); }
  get perk() { return ROLE[this.key]; }
  get name() { return names[this.key]; }
  reset(x, z) { this.pos.set(x, 0, z); this.vel.set(0, 0, 0); this.yaw = 0; this.pitch = 0; Object.assign(this, { hp: 100, down: false, bleed: 0, rev: 0, kills: 0, heads: 0, shots: 0, hits: 0, cd: 0, mag: this.perk.mag, rl: 0, target: null, talk: 0, kick: 0, retarget: 0, medkit: this.perk.kit }); }
  hurt(n) { if (this.hp <= 0 && !this.down) return; this.hp -= n; if (this === P) { snd.hurt(); hurtV = 1; director.stress += n * .02; punch.x += .02; } if (this.hp <= 0) { if (!this.down) { this.down = true; this.hp = 100; this.bleed = 45; this.rev = 0; const f = bots.find(b => !b.down && !b.gone); if (this !== P || f) say(this === P ? f.key : this.key, this === P ? 'Cố lên, tôi tới cứu đây!' : 'Tôi gục rồi, kéo tôi dậy với!'); } else this.dead(); } }
  dead() { this.hp = 0; this.gone = true; }
}
const P = new Survivor('nam'), bots = ['han', 'khoa', 'minh'].map(k => new Survivor(k)), team = [P, ...bots], bySrc = {};
const link = () => { for (const s of team) bySrc[s.key] = s; }; link();
function choose(k) { // người chơi nhận vai k, vai cũ giao lại cho máy
  const b = bots.find(b => b.key === k); if (b) for (const f of ['key', 'body', 'gun']) [P[f], b[f]] = [b[f], P[f]];
  link(); armsOf(k); store.set('vai', k);
}
const eye = s => V(s.pos.x, s.pos.y + (s.down ? .6 : s === P ? eyeH : 1.58), s.pos.z);
const fp = { rifle: makeRifle(), pistol: makePistol(), root: new THREE.Group() }; const armSet = {}, fpOff = V(); let fpArms;
{ fp.pistol.userData.grip = { R: [.015, -.075, .1], L: [-.045, -.09, .085], rr: 0, lr: 0 }; fp.rifle.userData.grip = { R: [.03, -.115, .2], L: [-.05, -.09, -.1], rr: 0, lr: 0 }; fp.root.add(fp.rifle, fp.pistol); fp.root.traverse(o => { o.castShadow = false; o.frustumCulled = false; }); cam.add(fp.root); armsOf('nam'); }
function armsOf(k) { // hai tay của vai đang chơi ở góc nhìn thứ nhất
  if (fpArms) fpArms.root.visible = false; if (!(fpArms = armSet[k])) { fpArms = armSet[k] = new Rig(k, { arms: true }); fpArms.root.traverse(o => { o.castShadow = false; o.frustumCulled = false; }); fp.root.add(fpArms.root); }
  const p = fpArms.set.info.piv; fpArms.root.visible = true; fpArms.root.position.set(0, -p.Rua[1] - .2, -.02 - p.Rua[2]); fpOff.set(...p.spine).add(fpArms.root.position);
}
const star = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float a=atan(u.y,u.x),r=length(u)*2.;float s=max(0.,1.-r/(.45+.4*abs(sin(a*2.5+1.))));gl_FragColor=vec4(vec3(3.,1.7,.6)*s*s*2.,1.);}' })); star.visible = false; scene.add(star);

/* ---------- zombie ---------- */
const zs = [], POOL = [];
function spawn(x, z, o = {}) {
  const kind = o.brute ? 'kl' : ZK[Math.floor(Math.random() * ZK.length)]; let q = POOL.find(p => !p.used && p.kind === kind && !!p.brute === !!o.brute); if (!q) { q = { body: new Rig(kind), kind, brute: !!o.brute }; scene.add(q.body.root); POOL.push(q); }
  const size = o.brute ? 1.02 : rnd(.95, 1.05), sc = size * q.body.set.info.eye / 1.56; // sc: tỉ lệ vùng trúng đạn
  q.body.root.scale.setScalar(size); q.body.head.scale.setScalar(1); q.body.root.visible = true; q.body.tilt.rotation.set(0, 0, 0);
  Object.assign(q, { used: true, pos: V(x, 0, z), vel: V(), sc, yaw: Math.random() * 6.3, hp: o.brute ? 1500 + dif * 500 : D.hp, state: o.aggro ? 'chase' : 'idle', speed: o.brute ? 3.3 : rnd(3.5, 5.3), v: 0, seed: Math.random() * 100, atk: 0, st: 0, dead: 0, air: null, cd: 0, wander: rnd(1, 4), gT: rnd(1, 8), dir: V(), bias: rnd(-.6, .6) });
  zs.push(q); return q;
}
function kill(z, dir, power, by, head, blast) {
  z.dead = .001; z.state = 'dead'; if (by) { by.kills++; if (head) by.heads++; }
  const k = blast ? 1 : clamp(power / 80, .2, .6); z.air = V(dir.x * 5 * k + z.vel.x * .3, blast ? 5 + Math.random() * 3 : 1.3 * k, dir.z * 5 * k + z.vel.z * .3); if (blast) z.air.multiplyScalar(1.3);
  const rel = z.yaw - Math.atan2(-dir.x, -dir.z); z.fall = Math.cos(rel) < 0 ? 1 : -1; z.spin = rnd(-1, 1) * (blast ? 5 : 1.2);
  if (head && !z.brute) { z.body.head.scale.setScalar(.001); for (let i = 0; i < 3; i++) fx.blood(headPos(z), dir, 9); }
  if (Math.random() < .5) snd.growl(.25);
}
const headPos = z => { const l = z.state === 'chase' ? .26 : .12; return V(z.pos.x - Math.sin(z.yaw) * l * z.sc, z.pos.y + (z.state === 'chase' ? 1.5 : 1.6) * z.sc, z.pos.z - Math.cos(z.yaw) * l * z.sc); };
function hitZ(z, dmg, dir, by, head, pt) {
  if (z.dead) return; z.hp -= dmg; if (z.state === 'idle') z.state = 'chase'; if (!z.brute) { z.st = Math.min(1, z.st + .55); z.vel.addScaledVector(dir, 1.1); }
  fx.blood(pt || headPos(z), dir, 7); if (by) by.hits++; if (Math.random() < .4) fx.decal(V(z.pos.x + dir.x * rnd(.3, 1.4), .015, z.pos.z + dir.z * rnd(.3, 1.4)), [0, 1, 0], .7);
  if (z.hp <= 0) { kill(z, dir, dmg, by, head); return true; }
}
function rayZ(o, d, max) { // trả về các zombie bị xuyên, gần trước
  const out = [], hp = V(), a = V();
  for (const z of zs) { if (z.dead) continue; const s = z.sc; a.set(z.pos.x - o.x, 0, z.pos.z - o.z); if (a.x * d.x + a.z * d.z < -1) continue; hp.copy(headPos(z)).sub(o); let t = hp.dot(d);
    if (t > 0 && t < max && hp.lengthSq() - t * t < (.17 * s) ** 2) { out.push({ z, t, head: true }); continue; }
    const dh = Math.hypot(d.x, d.z) || 1e-6; t = (a.x * d.x + a.z * d.z) / (dh * dh); if (t <= 0 || t > max) continue; const y = o.y + d.y * t - z.pos.y, px = d.x * t - a.x, pz = d.z * t - a.z; if (y > .02 && y < 1.5 * s && Math.hypot(px, pz) < (y > .85 * s ? .31 : .22) * s * (z.brute ? 1.35 : 1)) out.push({ z, t, head: false }); }
  return out.sort((a, b) => a.t - b.t);
}
const flowS = new W.Flow(), flowP = new W.Flow(); let flowT = 0;
function updateZ(z, dt) {
  const b = z.body, r = b.root;
  if (z.dead) {
    z.dead += dt; if (z.air) { z.air.y -= 11 * dt; z.pos.addScaledVector(z.air, dt); W.resolve(z.pos, .3, z.pos.y); if (z.pos.y <= 0) { z.pos.y = 0; z.air.y = 0; z.air.x *= .82; z.air.z *= .82; if (!z.pool) { z.pool = 1; fx.decal(z.pos, [0, 1, 0], 1.7); } } }
    b.limp(1 - Math.exp(-dt * 9), z.seed); b.tilt.rotation.x = damp(b.tilt.rotation.x, 1.52 * z.fall, 7, dt); b.tilt.position.y = damp(b.tilt.position.y, .13, 7, dt); z.yaw += z.spin * dt * Math.max(0, 1 - z.dead); r.position.copy(z.pos); r.rotation.y = z.yaw;
    if (z.dead > 11) r.position.y -= (z.dead - 11) * .3; return z.dead < 13;
  }
  z.pool = 0; z.st = Math.max(0, z.st - dt * 2.4); z.cd -= dt; let want = 0; const near = team.filter(s => !s.gone).map(s => ({ s, d: Math.hypot(s.pos.x - z.pos.x, s.pos.z - z.pos.z) })).sort((a, b) => a.d - b.d)[0];
  if (!near) { b.zombie(0, dt, game.t, z.seed, 0, 0); return true; }
  if (z.state === 'idle') { z.wander -= dt; if (z.wander < 0) { z.wander = rnd(2, 6); z.go = Math.random() < .5; z.aim = Math.random() * 6.3; } if (z.go) { want = .55; z.yaw = turn(z.yaw, z.aim, 2, dt); z.dir.set(-Math.sin(z.yaw), 0, -Math.cos(z.yaw)); } if (near.d < 10 || (near.d < 16 && P.crouch < .5 && Math.random() < dt * .5)) { z.state = 'chase'; snd.growl(clamp(1 - near.d / 25, 0, 1)); } }
  else {
    let tx = near.s.pos, d = near.d; if (bomb.live) { const q = Math.hypot(bomb.pos.x - z.pos.x, bomb.pos.z - z.pos.z); if (q < 26 && !z.brute) { tx = bomb.pos; d = q + 1.2; } }
    z.dir.set(tx.x - z.pos.x, 0, tx.z - z.pos.z).normalize(); if (d > 3.5 && tx !== bomb.pos) { const o = V(z.pos.x, 0, z.pos.z); if (flowS.dir(z.pos.x, z.pos.z, o)) { z.dir.x = o.x; z.dir.z = o.z; const c = z.bias * .5; z.dir.applyAxisAngle(V(0, 1, 0), c); } }
    z.yaw = turn(z.yaw, Math.atan2(-z.dir.x, -z.dir.z), 9, dt); const reach = z.brute ? 1.9 : 1.15; want = d < reach * .8 ? 0 : z.speed * (1 - z.st * .8);
    if (tx !== bomb.pos && d < reach && z.cd <= 0 && z.atk <= 0 && Math.abs(near.s.pos.y - z.pos.y) < 1.9) { z.atk = .001; z.cd = z.brute ? 1.5 : 1; z.did = false; }
    z.gT -= dt; if (z.gT < 0) { z.gT = rnd(3, 9); snd.growl(clamp(1 - Math.hypot(P.pos.x - z.pos.x, P.pos.z - z.pos.z) / 28, 0, 1) * (z.brute ? 2 : 1)); }
  }
  if (z.atk > 0) { z.atk += dt * (z.brute ? 1.5 : 2.1); if (!z.did && z.atk > .5) { z.did = true; if (near.d < (z.brute ? 2.4 : 1.45)) { near.s.hurt(z.brute ? 24 : D.dmg); if (z.brute) { near.s.vel.set(z.dir.x * 11, 0, z.dir.z * 11); near.s.vy = 3; if (near.s === P) shake = .6; } } } if (z.atk >= 1) z.atk = 0; }
  z.v = damp(z.v, want, 6, dt); z.vel.multiplyScalar(Math.exp(-6 * dt)); z.pos.x += (z.dir.x * z.v + z.vel.x) * dt; z.pos.z += (z.dir.z * z.v + z.vel.z) * dt;
  if (z.state === 'chase' && near.d > 12) { z.chk = (z.chk || 0) + dt; if (z.chk > 4) { const m = z.old ? Math.hypot(z.old.x - z.pos.x, z.old.z - z.pos.z) : 9; z.old = z.pos.clone(); z.chk = 0; if (m < .8 && !z.brute) return false; } } else { z.chk = 0; z.old = null; } // kẹt lâu ở xa: thu hồi
  for (const o of zs) if (o !== z && !o.dead) { const dx = z.pos.x - o.pos.x, dz = z.pos.z - o.pos.z, q = dx * dx + dz * dz, m = z.brute || o.brute ? 1 : .62; if (q < m * m && q > 1e-5) { const l = Math.sqrt(q), k = (m - l) * .4 * (z.brute ? .1 : 1); z.pos.x += dx / l * k; z.pos.z += dz / l * k; } }
  W.resolve(z.pos, z.brute ? .5 : .3); b.zombie(z.v, dt, game.t, z.seed, z.atk, z.st); r.position.copy(z.pos); r.rotation.y = z.yaw; return true;
}

/* ---------- đạo diễn AI: dồn dần → cao trào → cho nghỉ ---------- */
const director = {
  reset() { Object.assign(this, { phase: 'build', stress: 0, t: 0, next: 26, trickle: 2, queue: 0, qT: 0 }); },
  spot(min, max, ahead) { for (let k = 0; k < 30; k++) { const c = Math.random() < .35 ? W.alleys[Math.floor(Math.random() * W.alleys.length)] : { x: rnd(-8, 8), z: P.pos.z + (ahead ? -1 : Math.random() < .7 ? -1 : 1) * rnd(min, max) }, d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z); if (d < min || d > max + 6 || c.z > 5 || c.z < -158 || flowS.at(c.x, c.z) > 500) continue; const f = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), dot = ((c.x - P.pos.x) * f.x + (c.z - P.pos.z) * f.z) / d; if (dot > .5 && d < 34 && !(Math.abs(c.x) > 12)) continue; if (team.some(s => Math.hypot(s.pos.x - c.x, s.pos.z - c.z) < 12)) continue; return c; } },
  horde(n) { this.queue += n; alert('Chúng đang kéo đến!'); snd.horde(); },
  update(dt) {
    const live = zs.filter(z => !z.dead).length, hp = team.reduce((a, s) => a + (s.gone || s.down ? 0 : s.hp), 0) / 400; this.t += dt; this.stress = Math.max(0, this.stress - dt * .035);
    if (this.queue > 0 && (this.qT -= dt) < 0 && live < D.max) { this.qT = rnd(.12, .4); const c = this.spot(16, 40); if (c) { spawn(c.x + rnd(-.8, .8), c.z + rnd(-.8, .8), { aggro: true }); this.queue--; } }
    if (stage.id === 'power') { if (this.queue < 3 && live < D.max * .8) this.queue += 4; return; }
    if (stage.id === 'gen') return;
    if (this.phase === 'build') { this.trickle -= dt; if (this.trickle < 0 && live < 9) { this.trickle = rnd(2, 5); const c = this.spot(24, 46, true); if (c) spawn(c.x, c.z); } if (this.t > this.next || this.stress > 1.2) { this.phase = 'peak'; this.t = 0; this.horde(Math.round(D.horde * (.5 + hp * .6))); } }
    else if (this.phase === 'peak') { if ((this.queue <= 0 && live < 4) || this.t > 50) { this.phase = 'relax'; this.t = 0; this.stress = 0; } }
    else if (this.t > (hp < .5 ? 18 : 10)) { this.phase = 'build'; this.t = 0; this.next = rnd(28, 48); }
  },
};

/* ---------- nhiệm vụ, thoại ---------- */
let stage; const lines = [];
const STG = {
  street: { b: 'Đi dọc phố tới bến xe', s: () => `Còn ${Math.max(0, Math.round(P.pos.z - W.GATE_Z))} m` },
  gen: { b: 'Bật máy phát điện để mở cổng', s: () => `Cách ${Math.round(Math.hypot(P.pos.x - W.generator.x, P.pos.z - W.generator.z))} m` },
  power: { b: 'Cầm cự tới khi cổng mở', s: () => `Còn ${Math.ceil(stage.left)} giây`, p: () => 1 - stage.left / stage.max },
  run: { b: 'Chạy ra xe khách!', s: () => `Còn ${Math.max(0, Math.round(P.pos.z - W.END_Z))} m` },
};
function setStage(id, x = {}) { stage = { id, ...x }; }
function say(who, text, d = 3.4) { lines.push({ who, text, d }); }
let sayT = 0; const saidAt = {};
const once = (k, f) => { if (!saidAt[k]) { saidAt[k] = 1; f(); } };
function story(dt) {
  sayT -= dt; if (sayT <= 0) { const l = lines.shift(), el = $('#sub'); if (l) { sayT = l.d; el.innerHTML = `<b>${esc(bySrc[l.who].name)}:</b> ${l.text}`; bySrc[l.who].talk = l.d; } else el.textContent = ''; }
  const z = P.pos.z;
  if (game.t > 1) once('a', () => { say('han', 'Xe cuối rời bến sau ít phút nữa. Đi sát nhau nhé.'); say('khoa', 'Tắt điện cả phố rồi. Cổng bến chắc cũng kẹt.'); });
  if (z < -30) once('b', () => say('minh', 'Coi chừng mấy con hẻm, tụi nó hay núp trong đó.'));
  if (z < -55) once('c', () => say('han', 'Tuần trước mình còn dẫn khách đi ăn đêm ở đây…'));
  if (z < -76 && stage.id === 'street') { setStage('gen'); say('khoa', 'Máy phát kia kìa! Bật nó lên là cổng chạy. Mà ồn lắm đấy.'); }
  if (stage.id === 'power') { stage.left -= dt; if (stage.left < stage.max * .55) once('boss', () => { const c = W.alleys.filter(a => a.z > W.GATE_Z).sort((a, b) => a.z - b.z)[0]; spawn(Math.sign(c.x) * 12, c.z, { brute: true, aggro: true }); alert('Có con khổng lồ!'); snd.horde(); shake = .4; say('khoa', 'Trời ơi cái con gì to vậy! Bắn vào đầu nó!'); });
    if (stage.left <= 0) { setStage('run'); W.gate.box.on = false; W.bakeGrid(); director.queue = D.horde; alert('Cổng đã mở!'); snd.engine(); say('han', 'Cổng mở rồi, chạy thôi!'); } }
  if (stage.id === 'run') { W.gate.open = Math.min(1, W.gate.open + dt * .5); W.gate.mesh.position.y = W.gate.open * 4.6; if (z < W.END_Z + 3 && !P.down) finish(true); }
}
function interact() { // vật đang nhìn tới để bấm E
  const d = Math.hypot(P.pos.x - W.generator.x, P.pos.z - W.generator.z); if (stage.id === 'gen' && d < 2.2) return { k: 'gen', text: 'Giữ để bật máy phát', time: 2.2 * P.perk.gen, run: () => { snd.engine(); setStage('power', { left: 50, max: 50 }); director.horde(D.horde); say('khoa', 'Chạy rồi! Giữ vững, cổng mở từ từ thôi!'); } };
  const f = bots.find(s => s.down && !s.gone && s.pos.distanceTo(P.pos) < 1.9); if (f) return { k: 'rev' + f.key, text: `Giữ để kéo ${esc(f.name)} dậy`, time: 2.6 * P.perk.rev, run: () => revive(f) };
  const c = W.supplies.findIndex(s => s.distanceTo(P.pos) < 1.8); if (c >= 0 && (gun.rifle.res < 360 || bombs < 2 + P.perk.bomb || P.medkit < P.perk.kit)) return { k: 'sup' + c, text: 'Giữ để lấy đạn và đồ', time: .6, run: () => { gun.rifle.res = 360; bombs = 2 + P.perk.bomb; P.medkit = P.perk.kit; snd.click(900); } };
}
const revive = s => { s.down = false; s.hp = 30; s.rev = 0; };

/* ---------- súng ---------- */
const gun = { cur: 'rifle' }; let bombs = 1, cool = 0, reload = 0, reloadMax = 1, spread = 0, ads = 0, kick = 0, shoveT = 0, swap = 0, useT = 0, useK = '', healT = 0, hurtV = 0, shake = 0, step = 0, bob = 0, eyeH = 1.62, vy = 0; const punch = V(), sway = V();
const spec = { rifle: { mag: 40, dmg: 34, rate: .098, rl: 2, kick: .012, sp: .006 }, pistol: { mag: 15, dmg: 30, rate: .17, rl: 1.4, kick: .017, sp: .004 } };
const magOf = k => k === 'rifle' ? P.perk.mag : spec[k].mag;
const bomb = { live: false, pos: V(), v: V(), t: 0, m: makeBomb() }; bomb.m.visible = false; scene.add(bomb.m);
const aimRay = () => { const d = V(0, 0, -1).applyQuaternion(cam.quaternion); return { o: cam.position.clone(), d }; };
function flashAt(p, s) { muzzle.position.copy(p).addScaledVector(V(0, 0, -1).applyQuaternion(cam.quaternion), 1.3); muzzle.intensity = 24 * s; muzzleT = .05; star.position.copy(p); star.quaternion.copy(cam.quaternion); star.rotateZ(Math.random() * 6); star.scale.setScalar(.26 * s * (third || s < 1 ? 1.7 : 1)); star.visible = true; }
function fire() {
  const g = gun[gun.cur], s = spec[gun.cur]; if (cool > 0 || reload > 0 || swap > .4 || shoveT > .1 || healT > 0) return; if (g.mag <= 0) { doReload(); return; }
  g.mag--; cool = s.rate; P.shots++; snd.shot(1, gun.cur === 'pistol'); const { o, d } = aimRay(), sp = s.sp * (1 - ads * .6) + spread * .035 * (1 - ads * .5); d.x += rnd(-sp, sp); d.y += rnd(-sp, sp); d.z += rnd(-sp, sp); d.normalize();
  if (third) o.addScaledVector(d, 2.2); const w = W.rayBoxes(o, d, 120), hits = rayZ(o, d, w.t).slice(0, 2); let end = w.t, done = 0;
  for (const h of hits) { const p = o.clone().addScaledVector(d, h.t), k = hitZ(h.z, s.dmg * (gun.cur === 'rifle' ? P.perk.dmg : 1) * (h.head ? 4 * P.perk.head : 1) * (done++ ? .6 : 1), d, P, h.head, p); snd.hit(h.head); mark(k); end = Math.max(h.t, hits.length > 1 ? h.t : 0); }
  const m = (third ? P.gun : fp[gun.cur]).localToWorld((third ? P.gun : fp[gun.cur]).userData.muzzle.clone()), e = o.clone().addScaledVector(d, end);
  if (!hits.length && w.n) { fx.spark(e, w.n); } if (Math.random() < .7) fx.tracer(m, e); flashAt(m, 1); fx.smoke(m, V()); fx.casing((third ? P.gun : fp[gun.cur]).localToWorld(V(.04, .03, 0)), V(1, 0, 0).applyQuaternion(cam.quaternion));
  kick = 1; P.kick = 1; spread = Math.min(1, spread + .13); punch.x += s.kick * (1 - ads * .35); punch.y += rnd(-.5, .5) * s.kick; for (const z of zs) if (z.state === 'idle' && Math.hypot(z.pos.x - P.pos.x, z.pos.z - P.pos.z) < 20 && Math.random() < .12) z.state = 'chase';
}
function doReload() { const g = gun[gun.cur], s = spec[gun.cur]; if (reload > 0 || g.mag >= magOf(gun.cur) || g.res <= 0) return; reload = reloadMax = s.rl * P.perk.rl; snd.click(); setTimeout(() => snd.click(1100), reload * 700); }
function doSwap(k) { if (gun.cur === k) return; gun.cur = k; swap = 1; reload = 0; snd.click(2200); }
function shove() { if (shoveT > 0) return; shoveT = .55; snd.noise(.25, .15, 700); const f = V(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); for (const z of zs) { if (z.dead) continue; const dx = z.pos.x - P.pos.x, dz = z.pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 2.1 && (dx * f.x + dz * f.z) / d > .2 && !z.brute) { z.st = 1; z.atk = 0; z.cd = 1; z.vel.set(dx / d * 9, 0, dz / d * 9); hitZ(z, 8, f, P, false); } } }
function throwBomb() { if (bombs < 1 || bomb.live) return; bombs--; const { d } = aimRay(); bomb.live = true; bomb.t = 5; bomb.bt = 0; bomb.pos.copy(eye(P)).addScaledVector(d, .5); bomb.v.copy(d).multiplyScalar(13).add(V(0, 3.5, 0)); bomb.m.visible = true; }
function updateBomb(dt) { if (!bomb.live) return; const b = bomb, o = b.pos.clone(); b.v.y -= 12 * dt; b.pos.addScaledVector(b.v, dt); if (b.pos.y < .05) { b.pos.y = .05; b.v.y *= -.4; b.v.x *= .7; b.v.z *= .7; } if (W.resolve(b.pos, .08, b.pos.y)) { b.v.x = (b.pos.x - o.x) * -8; b.v.z = (b.pos.z - o.z) * -8; } b.m.position.copy(b.pos); b.m.rotation.x += dt * b.v.length() * 1.4; b.t -= dt; b.bt -= dt; if (b.bt < 0) { b.bt = .08 + b.t * .1; snd.beep(); }
  if (b.t <= 0) { b.live = false; b.m.visible = false; snd.boom(); fx.boom(b.pos); boomL.position.copy(b.pos).add(V(0, 1.2, 0)); boomL.intensity = 700; shake = clamp(1.3 - b.pos.distanceTo(P.pos) / 22, .1, 1); fx.decal(b.pos, [0, 1, 0], 3); let n = 0; for (const z of zs) { if (z.dead) continue; const d = Math.hypot(z.pos.x - b.pos.x, z.pos.z - b.pos.z); if (d < 7.5) { const k = V(z.pos.x - b.pos.x, 0, z.pos.z - b.pos.z).normalize(); z.hp -= 420 * (1 - d / 9); fx.blood(headPos(z), k, 8); if (z.hp <= 0) { kill(z, k, 100, P, false, true); n++; } } } if (n > 5) say('khoa', `Đẹp! ${n} con một quả!`); } }

/* ---------- người chơi ---------- */
const keys = {}, look = { x: 0, y: 0 }, tm = { x: 0, y: 0 }; let fireDown = false, aimDown = false;
function updateP(dt) {
  if (P.gone) { finish(false); return; }
  const s = 1 - ads * .45; P.yaw -= look.x * s; P.pitch = clamp(P.pitch - look.y * s, -1.45, 1.4); sway.x = damp(sway.x, clamp(look.x * 1.6, -.08, .08), 12, dt); sway.y = damp(sway.y, clamp(look.y * 1.6, -.08, .08), 12, dt); look.x = look.y = 0;
  P.crouch = damp(P.crouch || 0, keys.ControlLeft || keys.KeyC ? 1 : 0, 12, dt); eyeH = 1.62 - P.crouch * .55;
  let mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + tm.x, mz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0) + tm.y; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  let sp = P.down ? 0 : (keys.ShiftLeft ? 6.1 : 4.7) * P.perk.spd * (1 - P.crouch * .5) * (1 - ads * .4) * (P.hp < 35 ? .8 : 1); if (healT > 0 || useT > 0) sp = 0;
  const c = Math.cos(P.yaw), n = Math.sin(P.yaw), tx = (mx * c + mz * n) * sp, tz = (-mx * n + mz * c) * sp, gnd = W.floorAt(P.pos.x, P.pos.z, P.pos.y), on = P.pos.y <= gnd + .01; P.vel.x = damp(P.vel.x, tx, on ? 13 : 2.5, dt); P.vel.z = damp(P.vel.z, tz, on ? 13 : 2.5, dt);
  if (P.vy) { vy = P.vy; P.vy = 0; } if (on && keys.Space && !P.down) { vy = 4.7; keys.Space = false; } vy -= 13 * dt; P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt; P.pos.y += vy * dt; W.resolve(P.pos, .32, P.pos.y); if (P.pos.y <= gnd) { P.pos.y = gnd; vy = 0; }
  for (const z of zs) if (!z.dead) { const dx = P.pos.x - z.pos.x, dz = P.pos.z - z.pos.z, d = Math.hypot(dx, dz), m = z.brute ? .95 : .55; if (d < m && d > .01) { P.pos.x += dx / d * (m - d) * .5; P.pos.z += dz / d * (m - d) * .5; } }
  const v = Math.hypot(P.vel.x, P.vel.z); if (on && v > 1) { bob += dt * v * 1.7; step -= dt * v; if (step < 0) { step = 2.1; snd.step(); } }
  cool -= dt; shoveT -= dt; swap = Math.max(0, swap - dt * 3.2); kick = Math.max(0, kick - dt * 11); P.kick = kick; spread = clamp(spread - dt * 1.6, 0, 1); ads = damp(ads, aimDown && !P.down && reload <= 0 ? 1 : 0, 14, dt);
  const e = Math.exp(-9 * dt); punch.x *= e; punch.y *= e; if (reload > 0 && (reload -= dt) <= 0) { const g = gun[gun.cur], k = Math.min(magOf(gun.cur) - g.mag, g.res); g.mag += k; if (gun.cur !== 'pistol') g.res -= k; }
  if (P.down && gun.cur !== 'pistol') doSwap('pistol'); if (fireDown) { fire(); if (gun.cur === 'pistol' && !touch) fireDown = false; }
  if (healT > 0 && (healT -= dt) <= 0) { P.hp = Math.min(100, P.hp + 65); P.medkit--; }
  const it = !P.down && interact(); if (it) { if (keys.KeyE) { if (useK !== it.k) { useK = it.k; useT = 0; } useT += dt; if (useT >= it.time) { it.run(); useT = 0; keys.KeyE = false; } } else useT = 0; } else useT = 0; ui.tip = it; ui.prog = healT > 0 ? 1 - healT / 2.5 : useT > 0 ? useT / it.time : 0;
  if (P.down) { P.bleed -= dt; if (P.bleed <= 0 || bots.every(b => b.down || b.gone)) P.gone = true; }
}
const camP = V(); let cy = 1.62;
function updateCam(dt) {
  const t = game.t, ex = eye(P); cy = damp(cy, ex.y - P.pos.y, 14, dt); ex.y = P.pos.y + cy; shake = Math.max(0, shake - dt * 1.4); const sh = shake * shake * .07, v = Math.min(1, Math.hypot(P.vel.x, P.vel.z) / 5);
  cam.rotation.set(P.pitch + punch.x + Math.sin(t * 41) * sh, P.yaw + punch.y + Math.cos(t * 37) * sh, (P.down ? .16 : 0) + Math.sin(bob * .5) * .004 * v, 'YXZ');
  if (third) { const f = V(0, 0, -1).applyQuaternion(cam.quaternion), r = V(1, 0, 0).applyQuaternion(cam.quaternion), back = 2.5 - ads * 1.1, off = r.clone().multiplyScalar(.62 - ads * .06).addScaledVector(f, -back).add(V(0, .16, 0)), l = off.length(); off.divideScalar(l); const h = W.rayBoxes(ex, off, l + .2); camP.copy(ex).addScaledVector(off, Math.max(.35, Math.min(l, h.t - .2))); cam.position.copy(camP); }
  else { cam.position.copy(ex); cam.position.y += Math.sin(bob) * .022 * v; }
  for (const b of bots) b.body.root.visible = Math.hypot(b.pos.x - cam.position.x, b.pos.z - cam.position.z) > (third ? 1.25 : .5); // đồng đội không che camera
  const fov = (third ? 66 : 74) - ads * (third ? 16 : 24) + (innerWidth < innerHeight ? 12 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  fp.root.visible = !third && healT <= 0; const pis = gun.cur === 'pistol'; fp.rifle.visible = !pis; fp.pistol.visible = pis; const m = fp[gun.cur], rl = reload > 0 ? Math.sin(clamp(1 - reload / reloadMax, 0, 1) * Math.PI) : 0, sv = shoveT > .2 ? Math.sin((shoveT - .2) / .35 * Math.PI) : 0, run = keys.ShiftLeft && v > .5 && !fireDown ? 1 : 0;
  updateCam.r = damp(updateCam.r || 0, run, 9, dt); const R = updateCam.r, h = 1 - ads;
  m.position.set((pis ? .15 : .16) * h + sway.x * .5 + Math.cos(bob * .5) * .011 * v * h - sv * .1 - R * .05, (pis ? -.15 : -.165) - ads * -(pis ? .1 : .088) - sway.y * .4 + Math.abs(Math.sin(bob * .5)) * -.012 * v * h - rl * .13 - swap * .3 - R * .03 + Math.sin(t * 1.6) * .002, (pis ? -.42 : -.36) + kick * .045 - sv * .16);
  m.rotation.set(kick * .035 + rl * .5 - swap * .7 - R * .25 + sway.y * .8, .035 * h + sway.x * .9 + sv * .9 + R * .55, rl * .45 - sway.x * .8 + sv * .5);
  if (fp.root.visible) fpArms.hold(m, fpOff, rl);
}

/* ---------- đồng đội máy ---------- */
const slot = [[-2.3, -.9], [3, -1.2], [-3.4, 1.2]];
function updateBot(b, i, dt) {
  if (b.gone) { b.body.downed(0); b.body.tilt.rotation.z = 1.4; return; } b.talk -= dt; b.cd -= dt; b.kick = Math.max(0, b.kick - dt * 9); b.body.root.position.copy(b.pos);
  if (b.down) { b.bleed -= dt; if (b.bleed < 0) b.dead(); b.gun.visible = false; b.body.downed(game.t); b.body.root.rotation.y = b.yaw; const h = bots.find(o => o !== b && !o.down && !o.gone && o.pos.distanceTo(b.pos) < 1.8); if (h) { b.rev += dt; if (b.rev > 4 * h.perk.rev) revive(b); } return; }
  b.gun.visible = true; if (b.rl > 0 && (b.rl -= dt) <= 0) b.mag = b.perk.mag;
  if ((b.retarget -= dt) < 0) { b.retarget = .25; b.target = null; let bd = 27; for (const z of zs) { if (z.dead) continue; const d = Math.hypot(z.pos.x - b.pos.x, z.pos.z - b.pos.z), q = z.state === 'chase' ? d : d + 9; if (q < bd) { const o = eye(b), e = headPos(z).sub(o), l = e.length(); if (W.rayBoxes(o, e.divideScalar(l), l).t >= l - .1) { bd = q; b.target = z; } } } }
  const help = team.find(s => s !== b && s.down && !s.gone && (s === P || i === 0)), c = Math.cos(P.yaw), n = Math.sin(P.yaw), g = help ? { x: help.pos.x + (i - 1) * .5, z: help.pos.z + .9 } : { x: clamp(P.pos.x + slot[i][0] * c + slot[i][1] * n, -9, 9), z: P.pos.z - slot[i][0] * n + slot[i][1] * c };
  let dx = g.x - b.pos.x, dz = g.z - b.pos.z, d = Math.hypot(dx, dz), v = 0; const dir = V(dx / (d || 1), 0, dz / (d || 1)); if (d > (help ? 1 : b.moving ? .5 : 1.7)) { b.moving = true; v = clamp(d * 1.6, 1.6, 5.6 * b.perk.spd); if (d > 5 && !help) { const o = V(); if (flowP.dir(b.pos.x, b.pos.z, o)) { dir.x = o.x; dir.z = o.z; } } } else b.moving = false;
  if (d > 40) { b.pos.set(P.pos.x, 0, P.pos.z + 1); }
  if (help && d < 1.6) { help.rev += dt; v = 0; if (help.rev > 3.5 * b.perk.rev) revive(help); }
  b.vel.x = damp(b.vel.x, dir.x * v, 9, dt); b.vel.z = damp(b.vel.z, dir.z * v, 9, dt); b.pos.x += b.vel.x * dt; b.pos.z += b.vel.z * dt; for (const o of team) if (o !== b) { const x = b.pos.x - o.pos.x, z = b.pos.z - o.pos.z, q = Math.hypot(x, z); if (q < .8 && q > .01) { b.pos.x += x / q * (.8 - q) * .3; b.pos.z += z / q * (.8 - q) * .3; } } W.resolve(b.pos, .3);
  const sp = Math.hypot(b.vel.x, b.vel.z), t = b.target; let yaw = sp > 1 ? Math.atan2(-b.vel.x, -b.vel.z) : P.yaw + (i === 2 ? 2.6 : i === 0 ? .6 : -.6), pit = 0;
  if (t && !t.dead) { const e = headPos(t), o = eye(b); yaw = Math.atan2(-(e.x - o.x), -(e.z - o.z)); pit = Math.atan2(e.y - .3 - o.y, Math.hypot(e.x - o.x, e.z - o.z));
    if (b.cd <= 0 && b.rl <= 0 && Math.abs(Math.sin((yaw - b.yaw) / 2)) < .12) { b.cd = rnd(.13, .3) + (Math.random() < .12 ? .7 : 0); b.mag--; if (b.mag <= 0) b.rl = 2.2 * b.perk.rl; b.kick = 1; b.shots++; const m = b.gun.localToWorld(b.gun.userData.muzzle.clone()), dd = e.clone().sub(m), L = dd.length(); dd.divideScalar(L); const dp = b.pos.distanceTo(P.pos); snd.shot(.3 * clamp(1 - dp / 30, .1, 1)); if (Math.random() < .8 - L * .014) { const hd = Math.random() < .13; hitZ(t, (hd ? 90 * b.perk.head : 17) * b.perk.dmg, V(dd.x, 0, dd.z).normalize(), b, hd, e.clone().add(V(0, hd ? 0 : -.35, 0))); } fx.tracer(m, e); if (muzzleT <= 0) flashAt(m, .7); } }
  b.yaw = turn(b.yaw, yaw, 10, dt); b.pitch = damp(b.pitch, pit, 10, dt); b.body.root.rotation.y = b.yaw; b.body.aim(sp, dt, b.pitch, game.t + i, { reload: b.rl > 0 ? 1 : 0, kick: b.kick });
  if (b.hp < 40 && b.medkit && !zs.some(z => !z.dead && z.pos.distanceTo(b.pos) < 9)) { b.medkit--; b.hp = 80; say(b.key, 'Băng bó chút, xong rồi.'); }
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
function teamHud() { for (const k in cache) delete cache[k]; $('#team').innerHTML = team.map(s => `<div class="pl ${s === P ? 'me' : ''}" id="pl-${s.key}"><img alt="" src="${portraits[s.key]}"><u></u><div><span>${esc(s.name)}</span><span></span></div><i></i></div>`).join(''); }
$('#party').innerHTML = Object.entries(ROLE).map(([k, r]) => `<div class="mate" data-k="${k}"><button aria-pressed="false" aria-label="Chọn vai ${r.role}"><img alt="" src="${portraits[k]}"></button><div><input maxlength="14" value="${esc(names[k])}" aria-label="Tên của ${r.role}" autocomplete="off" spellcheck="false"><b>${r.role}</b><em></em><span>${r.text}</span></div></div>`).join('');
const cards = () => { for (const e of document.querySelectorAll('.mate')) { const me = e.dataset.k === P.key; e.classList.toggle('on', me); e.querySelector('button').setAttribute('aria-pressed', me); e.querySelector('em').textContent = me ? 'Bạn chơi' : 'Máy chơi'; } };
for (const e of document.querySelectorAll('.mate')) {
  const k = e.dataset.k, q = e.querySelector('input'); e.addEventListener('click', ev => { if (ev.target === q || P.key === k) return; choose(k); cards(); menuScene(); });
  q.addEventListener('input', () => { names[k] = q.value.trim() || ROLE[k].name; store.set('ten.' + k, q.value.trim()); }); q.addEventListener('blur', () => { q.value = names[k]; }); q.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') q.blur(); });
}
$('#chapters').innerHTML = [['Phố đêm', 'Bật điện, mở cổng bến xe (chơi thử được)'], ['Đèo sương mù', 'Đẩy xe hỏng qua hầm, giữ đuốc sáng'], ['Khách sạn trên đồi', 'Tìm đội cứu hộ mất tích ở tầng 7'], ['Chợ nổi', 'Gom xăng giữa các ghe trong đêm lũ'], ['Hải đăng', 'Thắp đèn gọi tàu, cầm cự tới bình minh']].map(c => `<li><b>${c[0]}</b><span>${c[1]}</span></li>`).join('');
$('#keys').innerHTML = (touch ? [['Trái', 'kéo để đi'], ['Phải', 'kéo để nhìn'], ['1/3', 'đổi góc nhìn']] : [['WASD', 'đi, Shift chạy, Space nhảy, C cúi'], ['Chuột', 'trái bắn, phải ngắm'], ['V', 'đổi góc nhìn 1 và 3'], ['R / F', 'nạp đạn / đẩy zombie'], ['1 2 G', 'súng trường, súng lục, ném bom dụ'], ['E / H', 'tương tác, cứu bạn / hồi máu'], ['T / L', 'chat / đèn pin']]).map(k => `<b>${k[0]}</b><span>${k[1]}</span>`).join('');
const set = (sel, prop, v) => { const k = sel + prop; if (cache[k] === v) return; cache[k] = v; const e = $(sel); if (prop.startsWith('s:')) e.style.setProperty(prop.slice(2), v); else e[prop] = v; };
function hud(dt) {
  for (const s of team) { const id = '#pl-' + s.key, h = Math.max(0, Math.ceil(s.gone ? 0 : s.down ? s.bleed * 2.2 : s.hp)); set(id, 'className', `pl${s === P ? ' me' : ''}${s.down ? ' down low' : h < 30 ? ' low' : h < 60 ? ' mid' : ''}${s.talk > 0 ? ' talk' : ''}`); set(id + ' div span:last-child', 'textContent', h); set(id + ' i', 's:transform', `scaleX(${clamp(h / 100, 0, 1)})`); }
  const S = STG[stage.id]; set('#obj b', 'textContent', P.down ? 'Bạn đã gục, chờ đồng đội kéo dậy' : S.b); set('#obj span', 'textContent', S.s()); set('#obj i', 's:display', S.p ? 'block' : 'none'); if (S.p) set('#obj em', 's:width', (S.p() * 100).toFixed(1) + '%');
  const g = gun[gun.cur]; set('.ammo b', 'textContent', reload > 0 ? '…' : g.mag); set('.ammo span', 'textContent', gun.cur === 'pistol' ? '∞' : g.res);
  set('.slots', 'innerHTML', [['rifle', 'Súng trường', '1'], ['pistol', 'Súng lục', '2'], ['b', `Bom dụ ×${bombs}`, 'G'], ['h', `Túi cứu thương ×${P.medkit}`, 'H']].map(a => `<div class="${a[0] === gun.cur ? 'on' : ''}">${a[1]}<kbd>${a[2]}</kbd></div>`).join(''));
  set('#tip', 'innerHTML', ui.tip ? `<kbd>${touch ? 'Dùng' : 'E'}</kbd>${ui.tip.text}` : ''); set('#prog', 's:display', ui.prog > 0 ? 'block' : 'none'); set('#prog i', 's:width', (ui.prog * 100).toFixed(0) + '%');
  const v = Math.hypot(P.vel.x, P.vel.z); set('#cross', 's:--g', (5 + v * 1.4 + spread * 16).toFixed(0) + 'px'); set('#cross', 's:opacity', ads > .5 && !third ? 0 : .85); markT -= dt; set('#mark', 's:opacity', markT > 0 ? 1 : 0); alertT -= dt; set('#alert', 's:opacity', alertT > 0 ? 1 : 0);
  hurtV = Math.max(0, hurtV - dt * 1.6); set('#hurt', 's:opacity', Math.max(hurtV * .9, P.hp < 30 || P.down ? .5 : 0).toFixed(2)); grade.uniforms.hurt.value = damp(grade.uniforms.hurt.value, P.down ? .8 : P.hp < 30 ? .5 : 0, 3, dt);
}
function chatLine(who, text) { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = who + ': '; d.append(b, text); $('#log').append(d); while ($('#log').children.length > 5) $('#log').firstChild.remove(); setTimeout(() => d.remove(), 14000); }
const sayBox = $('#say'); sayBox.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { const s = sayBox.value.trim(); if (s && e.key === 'Enter') { chatLine(P.name, s); setTimeout(() => chatLine(bots[0].name, ['Ok, theo bạn nè', 'Rồi rồi, nghe!', 'Để mình canh phía sau cho'][Math.floor(Math.random() * 3)]), 1200); } sayBox.value = ''; sayBox.hidden = true; sayBox.blur(); lock(); } });

/* ---------- trạng thái trận ---------- */
function reset() {
  D = DIF[dif]; for (const z of zs) { z.used = false; z.body.root.visible = false; } zs.length = 0; team.forEach((s, i) => { s.gone = false; s.reset([0, -1.6, 1.7, .6][i], [2.5, 3.6, 4, 5.4][i]); }); Object.assign(gun, { cur: 'rifle', rifle: { mag: P.perk.mag, res: 240 }, pistol: { mag: 15, res: 1 } }); bombs = 1 + P.perk.bomb; reload = healT = useT = vy = hurtV = shake = 0; bomb.live = false; bomb.m.visible = false; lines.length = 0; sayT = 0; for (const k in saidAt) delete saidAt[k]; W.gate.open = 0; W.gate.box.on = true; W.gate.mesh.position.y = 0; W.bakeGrid(); director.reset(); setStage('street'); game.t = 0; game.over = false; flowS.build(team.map(s => s.pos)); flowP.build([P.pos]);
  for (let i = 0; i < 13; i++) { const z = -14 - i * 5.5; const p = V(rnd(-6, 6), 0, z); W.resolve(p, .5); spawn(p.x, p.z); }
}
function start() { snd.start(); snd.mute(false); teamHud(); reset(); game.on = true; game.paused = false; document.body.className = ''; $('#hud').hidden = false; $('#over').hidden = $('#pause').hidden = true; $('#touch').hidden = !touch; lock(); }
function finish(win) { if (game.over) return; game.over = true; fireDown = false; document.exitPointerLock?.(); $('#over h2').textContent = win ? 'Lên xe rồi!' : 'Cả đội không qua khỏi'; $('#over p').textContent = win ? 'Hết màn 1. Xe rời thành phố, hướng về phía đèo sương mù.' : 'Thử giữ đội hình gần nhau và dùng bom dụ khi bị vây.'; $('#over table').innerHTML = '<tr><th>Người chơi</th><th>Hạ</th><th>Trúng đầu</th><th>Chính xác</th></tr>' + team.map(s => `<tr><td>${esc(s.name)}</td><td>${s.kills}</td><td>${s.heads}</td><td>${s.shots ? Math.min(100, Math.round(s.hits / s.shots * 100)) : 0}%</td></tr>`).join(''); $('#over').hidden = false; }
function toMenu() { game.on = false; game.paused = false; document.exitPointerLock?.(); document.body.className = 'menu'; $('#hud').hidden = $('#over').hidden = $('#pause').hidden = true; $('#over').hidden = true; $('#pause').hidden = true; $('#hurt').style.opacity = 0; delete cache['#hurts:opacity']; grade.uniforms.hurt.value = 0; menuScene(); }
function menuScene() { for (const z of zs) { z.used = false; z.body.root.visible = false; } zs.length = 0; snd.mute(true); const at = [[.55, -11.2, .25], [1.55, -11.9, .1], [-.35, -12.3, -.1], [2.45, -12.6, .35]]; team.forEach((s, i) => { s.down = s.gone = false; s.pos.set(at[i][0], 0, at[i][1]); s.yaw = Math.PI + at[i][2]; s.body.root.visible = true; s.gun.visible = true; }); }
let locked = false, noLock = touch;
function lock() { if (touch) return; try { const p = canvas.requestPointerLock(); p?.catch?.(() => { noLock = true; }); } catch { noLock = true; } }
document.addEventListener('pointerlockerror', () => { noLock = true; });
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (was && !locked && game.on && !game.over && sayBox.hidden) { game.paused = true; $('#pause').hidden = false; fireDown = aimDown = false; } });
$('#play').onclick = start; $('#again').onclick = start; $('#tomenu').onclick = $('#quit').onclick = toMenu; $('#resume').onclick = () => { game.paused = false; $('#pause').hidden = true; lock(); };
for (const b of document.querySelectorAll('[data-cam]')) b.onclick = () => { third = b.dataset.cam === '3'; camBtns(); }; for (const b of document.querySelectorAll('[data-dif]')) b.onclick = () => { dif = +b.dataset.dif; for (const o of document.querySelectorAll('[data-dif]')) o.setAttribute('aria-pressed', o === b); };
const camBtns = () => { for (const o of document.querySelectorAll('[data-cam]')) o.setAttribute('aria-pressed', (o.dataset.cam === '3') === third); };
const active = () => game.on && !game.over && !game.paused;
const act = { KeyR: doReload, KeyF: shove, KeyV: () => { third = !third; camBtns(); }, Digit1: () => !P.down && doSwap('rifle'), Digit2: () => doSwap('pistol'), KeyG: throwBomb, KeyL: () => { flash.visible = !flash.visible; snd.click(3000); }, KeyH: () => { if (P.medkit && P.hp < 90 && !P.down && healT <= 0) healT = 2.5; }, KeyT: () => { sayBox.hidden = false; for (const k in keys) keys[k] = false; fireDown = false; document.exitPointerLock?.(); sayBox.focus(); } };
addEventListener('keydown', e => { if (!active()) return; if (/^(Space|Tab|Key|Digit|Control)/.test(e.code) && !e.metaKey) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; act[e.code]?.(); if (e.code === 'Escape' && noLock) { game.paused = true; $('#pause').hidden = false; } });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; fireDown = aimDown = false; });
canvas.addEventListener('mousedown', e => { if (!active() || touch) return; if (!locked && !noLock) return lock(); if (e.button === 0) fireDown = true; if (e.button === 2) aimDown = true; }); addEventListener('mouseup', e => { if (e.button === 0) fireDown = false; if (e.button === 2) aimDown = false; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => { if (active() && (locked || noLock) && !touch) { look.x += clamp(e.movementX, -200, 200) * .0022; look.y += clamp(e.movementY, -200, 200) * .0022; } });
{ let sid = null, lid = null, sx, sy, lx, ly; const kn = $('#stick i'); // cảm ứng
  canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !active()) return; if (e.clientX < innerWidth * .45 && sid === null) { sid = e.pointerId; sx = e.clientX; sy = e.clientY; } else if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  addEventListener('pointermove', e => { if (e.pointerId === sid) { tm.x = clamp((e.clientX - sx) / 48, -1, 1); tm.y = clamp((e.clientY - sy) / 48, -1, 1); kn.style.transform = `translate(${tm.x * 34}px,${tm.y * 34}px)`; } else if (e.pointerId === lid) { look.x += (e.clientX - lx) * .006; look.y += (e.clientY - ly) * .006; lx = e.clientX; ly = e.clientY; } });
  const up = e => { if (e.pointerId === sid) { sid = null; tm.x = tm.y = 0; kn.style.transform = ''; } if (e.pointerId === lid) lid = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const map = { reload: doReload, shove, cam: act.KeyV, swap: () => doSwap(gun.cur === 'rifle' ? 'pistol' : 'rifle'), heal: act.KeyH }; for (const b of document.querySelectorAll('#touch button')) { const k = b.dataset.t; b.addEventListener('pointerdown', e => { e.preventDefault(); if (!active()) return; if (k === 'fire') { fireDown = true; lid = e.pointerId; lx = e.clientX; ly = e.clientY; } else if (k === 'jump') keys.Space = true; else if (k === 'use') keys.KeyE = true; else map[k](); }); const off = () => { if (k === 'fire') fireDown = false; if (k === 'use') keys.KeyE = false; if (k === 'jump') keys.Space = false; }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); } }

/* ---------- vòng lặp ---------- */
function sim(dt) {
  game.t += dt; if ((flowT -= dt) < 0) { flowT = .35; flowS.build(team.filter(s => !s.gone).map(s => s.pos)); flowP.build([P.pos]); }
  updateP(dt); bots.forEach((b, i) => updateBot(b, i, dt)); updateBomb(dt); for (let i = zs.length - 1; i >= 0; i--) { const z = zs[i]; if (!updateZ(z, dt) || (!z.dead && z.pos.z - P.pos.z > 55)) { z.used = false; z.body.root.visible = false; zs.splice(i, 1); } } director.update(dt); story(dt); P.talk -= dt;
  P.body.root.visible = third; if (third) { P.body.root.position.copy(P.pos); P.body.root.rotation.y = P.yaw; P.gun.visible = !P.down; if (P.down) P.body.downed(game.t); else P.body.aim(Math.hypot(P.vel.x, P.vel.z), dt, P.pitch, game.t, { reload: reload > 0 ? 1 : 0, crouch: P.crouch, kick }); }
}
let last = performance.now(), T = 0, slow = 0, frames = 0;
function frame(dt) {
  T += dt; if (game.on) { if (!game.paused && !game.over) { const n = Math.ceil(dt / .034); for (let i = 0; i < n && !game.over; i++) sim(dt / n); updateCam(dt); hud(dt); } }
  else { const wide = innerWidth > 820; cam.fov = wide ? 38 : 50; cam.updateProjectionMatrix(); cam.position.set(wide ? .3 + Math.sin(T * .16) * .22 : 1.05, 1.42, wide ? -6 : -5.2); cam.lookAt(wide ? .75 : 1.05, wide ? 1.12 : .55, -12); fp.root.visible = false; team.forEach((s, i) => { s.body.root.position.copy(s.pos); s.body.root.rotation.y = s.yaw; s.body.aim(0, dt, -.28, T + i * 1.7, {}); s.body.head.rotation.x = .12; }); }
  muzzleT -= dt; if (muzzleT <= 0) { muzzle.intensity = 0; star.visible = false; } boomL.intensity *= Math.exp(-7 * dt); flash.position.z = game.on ? (third ? -3 : -1) : .1; flash.intensity = game.on ? (third ? 85 : 62) * (T % 23 > 22.6 && Math.sin(T * 70) > 0 ? .1 : 1) : 60;
  const c = game.on ? P.pos : V(0, 0, -11); moon.position.set(c.x - 9, 26, c.z + 11); moon.target.position.copy(c); world.sky.position.copy(cam.position); updateLamps(dt, T); fx.update(game.paused ? 0 : dt, cam, T); grade.uniforms.t.value = T;
  composer.render(dt);
}
function loop(now) { const dt = Math.min(.1, (now - last) / 1000); last = now; if (!window.__hold) { frame(dt); if (++frames > 60 && !document.hidden) { slow = damp(slow, dt, 1, dt); if (slow > .026 && pr > .7) { pr = Math.max(.65, pr * .85); slow = .016; resize(); } } } requestAnimationFrame(loop); }
resize(); { const k = store.get('vai'); if (ROLE[k]) choose(k); } cards(); teamHud(); menuScene(); slow = .016; $('#play').disabled = false; $('#play').textContent = 'Vào trận'; requestAnimationFrame(loop);
window.__game = { frame, choose, names, get bombs() { return bombs; }, P, bots, zs, keys, game, W, start, spawn, finish, director, setStage, get stage() { return stage; }, set third(v) { third = v; }, set fire(v) { fireDown = v; }, set aim(v) { aimDown = v; }, renderer, gun, throwBomb, setPR(v) { pr = v; resize(); } };
