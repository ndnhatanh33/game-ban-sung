// Hiệu ứng: mưa, máu, tia lửa, vệt đạn, vỏ đạn, vết máu, nổ + âm thanh tổng hợp bằng WebAudio
import * as THREE from 'three';
import { vl, THAP, KHUC } from './hinh.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class FX {
  constructor(scene) {
    this.scene = scene;
    /* hạt */
    const N = this.N = 900, g = new THREE.BufferGeometry(); this.p = [...Array(N)].map(() => ({ l: 0 })); this.i = 0;
    this.pos = new Float32Array(N * 3).fill(-99); this.col = new Float32Array(N * 4); this.size = new Float32Array(N);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('c', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('s', new THREE.BufferAttribute(this.size, 1));
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 800 } },
      vertexShader: 'attribute vec4 c;attribute float s;varying vec4 k;uniform float h;void main(){k=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(s*h/-m.z,260.);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying vec4 k;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(k.rgb,k.a*smoothstep(.5,.2,d));}' }));
    this.pts.frustumCulled = false; scene.add(this.pts);
    /* mưa */
    const rn = THAP ? 800 : 2600, rp = new Float32Array(rn * 6), re = new Float32Array(rn * 2);
    for (let i = 0; i < rn; i++) { const x = Math.random() * 30, y = Math.random() * 14, z = Math.random() * 30; rp.set([x, y, z, x, y, z], i * 6); re[i * 2 + 1] = 1; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('e', new THREE.BufferAttribute(re, 1));
    this.rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: V(0, 0, 0) } },
      vertexShader: 'attribute float e;uniform float t;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y-=t*17.;p.x+=t*1.2;p=mod(p-c+vec3(15.,0.,15.),vec3(30.,14.,30.))+c-vec3(15.,0.,15.);p.y=mod(position.y-t*17.,14.);p.y+=e*.42;p.x-=e*.03;vec4 m=modelViewMatrix*vec4(p,1.);a=smoothstep(.6,3.,-m.z)*(1.-e*.7)*smoothstep(26.,5.,-m.z);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(vec3(.5,.56,.55)*a*.26,1.);}' })); this.rain.frustumCulled = false; scene.add(this.rain);
    /* gợn mưa trên mặt đường */
    const sn = THAP ? 60 : 240; this.sp = new THREE.InstancedMesh(new THREE.RingGeometry(.75, 1, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8fa09c, transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending }), sn);
    this.sp.frustumCulled = false; this.sd = [...Array(sn)].map(() => ({ x: 0, z: 0, t: Math.random() })); scene.add(this.sp);
    /* vệt đạn */
    this.tr = [...Array(16)].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(.018, .018, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd9a0).multiplyScalar(1.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return { m, l: 0 }; }); this.ti = 0;
    /* vết máu */
    const bc = document.createElement('canvas'); bc.width = bc.height = 128; const q = bc.getContext('2d'); q.fillStyle = '#fff';
    for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, r = Math.pow(Math.random(), 1.6) * 56, s = Math.max(1.5, 17 - r * .28) * (.4 + Math.random() * .8); q.beginPath(); q.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, s, 0, 7); q.fill(); }
    this.dn = 160; this.di = 0; this.dec = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), vl({ color: 0x3a0605, alphaMap: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false, roughness: .18, polygonOffset: true, polygonOffsetFactor: -3 }), this.dn);
    this.dec.frustumCulled = false; this.m = new THREE.Matrix4(); for (let i = 0; i < this.dn; i++) this.dec.setMatrixAt(i, this.m.makeScale(0, 0, 0)); scene.add(this.dec);
    /* vỏ đạn */
    this.cn = 50; this.ci = 0; this.cs = [...Array(this.cn)].map(() => ({ p: V(0, -9, 0), v: V(0, 0, 0), r: V(0, 0, 0), l: 0 }));
    this.cas = new THREE.InstancedMesh(new THREE.CylinderGeometry(.006, .006, .036, 6), vl({ color: 0xc69a3d, metalness: .8, roughness: .3 }), this.cn); this.cas.frustumCulled = false; scene.add(this.cas);
    this.o = new THREE.Object3D();
  }
  one(x, y, z, vx, vy, vz, r, g, b, a, s, l, grav = 9, grow = 0) { const p = this.p[this.i], i = this.i; this.i = (i + 1) % this.N; Object.assign(p, { vx, vy, vz, a, s, l, L: l, grav, grow }); this.pos.set([x, y, z], i * 3); this.col.set([r, g, b, a], i * 4); }
  blood(p, d, n = 10) { for (let i = 0; i < n; i++) { const k = .3 + Math.random() * .7; this.one(p.x, p.y, p.z, d.x * 3 * k + (Math.random() - .5) * 2.6, Math.random() * 2.4, d.z * 3 * k + (Math.random() - .5) * 2.6, .24 * k, .012, .01, .95, .03 + Math.random() * .07, .5 + Math.random() * .3); } this.one(p.x, p.y, p.z, d.x, .3, d.z, .2, .01, .01, .45, .3, .3, 0, 1.4); }
  spark(p, n) { for (let i = 0; i < 5; i++) this.one(p.x, p.y, p.z, n[0] * 3 + (Math.random() - .5) * 4, n[1] * 3 + Math.random() * 2, n[2] * 3 + (Math.random() - .5) * 4, 1.4, .8, .35, .9, .022, .25); this.one(p.x, p.y, p.z, n[0], .4 + n[1], n[2], .2, .2, .18, .4, .16, .6, -.3, .8); }
  smoke(p, d) { this.one(p.x, p.y, p.z, d.x, .5, d.z, .24, .24, .22, .16, .09, .5, -.6, .9); }
  boom(p) { for (let i = 0; i < 70; i++) { const a = Math.random() * 6.3, e = Math.random(), s = 2 + Math.random() * 9; this.one(p.x, p.y + .2, p.z, Math.cos(a) * s * (1 - e * .5), e * 8, Math.sin(a) * s * (1 - e * .5), 1.5, .75 * Math.random() + .25, .1, .75, .16 + Math.random() * .5, .3 + Math.random() * .4, 6, .6); } for (let i = 0; i < 26; i++) this.one(p.x + Math.random() * 2 - 1, p.y + .4, p.z + Math.random() * 2 - 1, Math.random() * 4 - 2, 1 + Math.random() * 2, Math.random() * 4 - 2, .07, .07, .065, .55, .9, 1.6, -.4, 1.5); }
  tracer(a, b) { const t = this.tr[this.ti++ % 16], l = a.distanceTo(b); t.m.position.copy(a).lerp(b, .5); t.m.lookAt(b); t.m.scale.set(1, 1, l); t.m.visible = true; t.l = .055; }
  casing(p, r) { const c = this.cs[this.ci++ % this.cn]; c.p.copy(p); c.v.copy(r).multiplyScalar(1.6 + Math.random()).add(V(0, 1.6 + Math.random(), 0)); c.l = 6; }
  decal(p, n = [0, 1, 0], s = 1) { const o = this.o; o.position.set(p.x + n[0] * .012, p.y + n[1] * .02, p.z + n[2] * .012); o.lookAt(o.position.x + n[0], o.position.y + n[1], o.position.z + n[2]); o.rotateZ(Math.random() * 6); o.scale.setScalar(s * (.7 + Math.random() * .6)); o.updateMatrix(); this.dec.setMatrixAt(this.di++ % this.dn, o.matrix); this.dec.instanceMatrix.needsUpdate = true; }
  update(dt, cam, t) {
    for (let i = 0; i < this.N; i++) { const p = this.p[i]; if (p.l <= 0) { this.size[i] = 0; continue; } p.l -= dt; p.vy -= p.grav * dt; const k = i * 3; this.pos[k] += p.vx * dt; this.pos[k + 1] = Math.max(.02, this.pos[k + 1] + p.vy * dt); this.pos[k + 2] += p.vz * dt; this.col[i * 4 + 3] = p.a * Math.max(0, p.l / p.L); p.s += p.grow * dt; this.size[i] = p.s; }
    const a = this.pts.geometry.attributes; a.position.needsUpdate = a.c.needsUpdate = a.s.needsUpdate = true;
    this.rain.material.uniforms.t.value = t % 1000; this.rain.material.uniforms.c.value.copy(cam.position);
    const o = this.o; o.rotation.set(0, 0, 0);
    this.sd.forEach((s, i) => { s.t += dt * 2.6; if (s.t > 1) { s.t = Math.random() * .3; const r = Math.sqrt(Math.random()) * 13, q = Math.random() * 6.3; s.x = cam.position.x + Math.cos(q) * r; s.z = cam.position.z + Math.sin(q) * r; } o.position.set(s.x, Math.abs(s.x) > 7 ? .1 : .015, s.z); o.scale.setScalar(.02 + s.t * .1); o.updateMatrix(); this.sp.setMatrixAt(i, o.matrix); }); this.sp.instanceMatrix.needsUpdate = true;
    for (const q of this.tr) if (q.l > 0) { q.l -= dt; q.m.material.opacity = Math.max(0, q.l / .055) * .4; if (q.l <= 0) q.m.visible = false; }
    this.cs.forEach((c, i) => { if (c.l > 0) { c.l -= dt; c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < .02) { c.p.y = .02; c.v.y *= -.35; c.v.x *= .5; c.v.z *= .5; } else { c.r.x += dt * 20; c.r.z += dt * 13; } } o.position.copy(c.p); o.rotation.set(c.r.x, 0, c.r.z); o.scale.setScalar(c.l > 0 ? 1 : 0); o.updateMatrix(); this.cas.setMatrixAt(i, o.matrix); }); this.cas.instanceMatrix.needsUpdate = true;
  }
}

export class Sound {
  start() {
    if (this.c) { this.c.resume(); return; }
    try { this.c = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const c = this.c; this.out = c.createGain(); this.out.gain.value = this.am; const k = c.createDynamicsCompressor(); this.out.connect(k); k.connect(c.destination); this.gv = c.createGain(); this.gv.gain.value = this.loi; this.gv.connect(c.destination);
    const n = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const r = c.createBufferSource(); r.buffer = n; r.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .3; const g = this.mua = c.createGain(); g.gain.value = .05; r.connect(f).connect(g).connect(this.out); r.start();
    for (const [q, v] of [[55, .05], [58.3, .04], [82, .018]]) { const o = c.createOscillator(), h = c.createGain(); o.type = 'sawtooth'; o.frequency.value = q; const lp = c.createBiquadFilter(); lp.frequency.value = 190; h.gain.value = v; o.connect(lp).connect(h).connect(this.out); o.start(); }
  }
  am = .5; loi = 1; p = 0; // âm lượng chung, độ lệch tai trái phải của tiếng sắp phát
  mute(m) { if (!this.c) return; this.out.gain.value = m ? 0 : this.am; this.gv.gain.value = m ? 0 : this.loi; m ? this.c.suspend() : this.c.resume(); }
  nhuong(x) { if (this.c && this.c.state === 'running') this.out.gain.setTargetAtTime(this.am * (x ? .5 : 1), this.c.currentTime, x ? .08 : .35); } // nhỏ tiếng nền khi có người nói
  ra() { if (!this.p || !this.c.createStereoPanner) return this.out; const n = this.c.createStereoPanner(); n.pan.value = this.p; n.connect(this.out); return n; }
  // Tiếng nền theo màn: mưa to nhỏ (k), sóng biển, nước vỗ mạn ghe, dế và gió rừng
  nenAm(k, loai) {
    const c = this.c; if (!c || c.state !== 'running') return; const N = this.nen ||= {}; if (k !== N.k) { this.mua?.gain.setTargetAtTime(.004 + .046 * k, c.currentTime, .3); N.k = k; }
    if (loai && !N.f) { const s = c.createBufferSource(), f = N.f = c.createBiquadFilter(), g = N.g = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = 'lowpass'; f.frequency.value = { bien: 650, song: 420, rung: 300 }[loai] || 160; g.gain.value = .02; s.connect(f).connect(g).connect(this.out); s.start(); N.t = 0; }
    if (!loai || c.currentTime < N.t) return; const t = c.currentTime, r = Math.random();
    if (loai === 'bien') { N.g.gain.setTargetAtTime(.2 + r * .1, t, 1.1); N.g.gain.setTargetAtTime(.035, t + 2.4, 1.3); N.t = t + 6 + r * 3; }
    else if (loai === 'song') { N.g.gain.setTargetAtTime(.05 + r * .04, t, .5); this.noise(.05 + r * .05, .28, 500 + r * 500, 'bandpass', 240); N.t = t + 1.2 + r * 2.4; }
    else if (loai === 'rung') { N.g.gain.setTargetAtTime(.04 + r * .09, t, 1.6); if (r < .6) for (let i = 0; i < 3; i++) setTimeout(() => this.tone(.012, .05, 4300, 4200), i * 85); N.t = t + 1.5 + r * 3; }
    else { N.g.gain.setTargetAtTime(.05 + r * .04, t, 2); if (r < .12) this.tone(.035, .9, 210 + r * 600, 150, 'triangle'); N.t = t + 3 + r * 4; }
  }
  sam(v, d) { this.noise(v, d, 260, 'lowpass', 60); this.noise(v * .7, d * .6, 130, 'lowpass', 45); this.tone(v * .3, d * .5, 52, 28); }
  loa(v) { const f = 420 + Math.random() * 500; this.tone(v * .5, .3, f, f * (.8 + Math.random() * .4), 'sawtooth'); this.noise(v * .5, .3, 1500, 'bandpass', 900); }
  noise(vol, dur, freq, type = 'lowpass', to) { if (!this.c || vol < .004) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(this.ra()); s.start(t, Math.random()); s.stop(t + dur); }
  tone(vol, dur, f0, f1, type = 'sine') { if (!this.c || vol < .004) return; const c = this.c, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(this.ra()); o.start(); o.stop(t + dur); }
  shot(v = 1, k = 'rifle') { const [f, d, t, b, du] = { rifle: [5200, .22, 155, .8, .6], smg: [6000, .13, 200, .5, .3], shotgun: [3000, .36, 92, 1.05, .9], dmr: [4300, .34, 112, 1, 1.1], lmg: [4000, .25, 128, .85, .6], pistol: [3800, .16, 210, .75, .5] }[k]; this.noise(b * v, d, f, 'lowpass', 320); this.tone(b * .75 * v, .11 + (b > .9 ? .08 : 0), t, 42); this.noise(.13 * b * v, du, 900, 'lowpass', 150); }
  hit(head) { this.noise(.22, .07, head ? 2600 : 900); if (head) this.tone(.12, .09, 900, 300, 'triangle'); }
  growl(v) { const f = 70 + Math.random() * 60; this.tone(.22 * v, .5 + Math.random() * .5, f * 1.7, f, 'sawtooth'); this.noise(.13 * v, .5, 700, 'bandpass', 260); }
  hurt() { this.tone(.25, .2, 190, 90, 'square'); this.noise(.3, .12, 600); }
  click(f = 1700) { this.noise(.22, .04, f, 'highpass'); }
  step() { this.noise(.06, .08, 480); }
  beep() { this.tone(.2, .07, 1500, 1500, 'square'); }
  boom() { this.noise(1.2, 1.3, 1500, 'lowpass', 50); this.tone(1, .7, 90, 25); }
  hu(v) { this.tone(.3 * v, 1.7, 420, 980, 'sawtooth'); this.tone(.22 * v, 1.9, 633, 1180, 'triangle'); this.noise(.16 * v, 1.6, 2400, 'bandpass', 1300); }
  gam(v) { this.tone(.34 * v, .9, 120, 52, 'sawtooth'); this.noise(.24 * v, .9, 520, 'bandpass', 150); }
  radio() { this.noise(.1, .16, 2600, 'bandpass'); this.tone(.05, .09, 1250, 1250); }
  rip() { this.noise(.16, .22, 2600, 'bandpass', 900); }
  // Đoạn nhạc piano chậm cho cảnh dẫn, trả về hàm tắt
  nhac(buon) {
    if (!this.c) return () => {}; const c = this.c, g = c.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(.34, c.currentTime + 2.5); g.connect(this.out);
    const nd = buon ? [[45, 57, 64, 72, 71, 64], [41, 57, 65, 69, 67, 65], [48, 55, 64, 67, 69, 64], [43, 59, 62, 67, 66, 62]] : [[45, 57, 64, 69, 64, 60], [45, 57, 62, 69, 65, 62], [41, 57, 60, 65, 64, 60], [40, 56, 59, 64, 62, 59]]; let i = 0;
    const not = (m, t, v, d) => { const f = 440 * 2 ** ((m - 69) / 12); for (const [k, a] of [[1, 1], [2.003, .32], [3.01, .1]]) { const o = c.createOscillator(), h = c.createGain(); o.frequency.value = f * k; h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(v * a, t + .012); h.gain.exponentialRampToValueAtTime(.0008, t + d / k ** .5); o.connect(h).connect(g); o.start(t); o.stop(t + d); } };
    const o = () => { const n = nd[i++ % 4], t = c.currentTime + .05; not(n[0], t, .3, 4.6); n.slice(1).forEach((m, k) => not(m, t + k * .7, .16 - k * .012, 3)); }; o(); const h = setInterval(o, 4200);
    return () => { clearInterval(h); g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + 1.6); setTimeout(() => g.disconnect(), 2200); };
  }
  // Nhạc căng thẳng chạy theo tình hình: 0 yên, .2 có tim đập, .4 thêm trống, .6 thêm đàn dây dồn, .8 trống kép và tiếng gõ. Gọi mỗi khung hình.
  cang(x) {
    const c = this.c; if (!c || c.state !== 'running') return; const N = this.nh ||= (() => { const g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = .75; f.connect(g).connect(this.out); return { t: 0, i: 0, f, x: 0 }; })();
    N.x = x; if (N.t < c.currentTime) N.t = c.currentTime + .06; N.f.frequency.setTargetAtTime(420 + 2600 * x * x, c.currentTime, .5);
    const danh = (t, v, a, b, d, k = 'sine') => { const o = c.createOscillator(), g = c.createGain(); o.type = k; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(N.f); o.start(t); o.stop(t + d + .02); }, go = (t, v, f, d) => { const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q).connect(g).connect(N.f); s.start(t, Math.random()); s.stop(t + d); };
    while (N.t < c.currentTime + .14) {
      const i = N.i++ % 16, t = N.t, X = N.x, buoc = 60 / (92 + 62 * X) / 4; N.t += buoc; if (X < .08) continue;
      if (X < .45 && (i % 8 === 0 || i % 8 === 2)) danh(t, i % 8 ? .3 : .5, 66, 38, .2); // tim đập
      if (X >= .38) { if ([0, 6, 10].includes(i % 16) || (X > .75 && [3, 8, 13, 14, 15].includes(i))) { danh(t, .55 * (i ? .7 : 1), 118, 40, .3); go(t, .25, 260, .09); } }
      if (X >= .55) { const n = [33, 33, 34, 33, 33, 36, 34, 33, 33, 33, 34, 33, 39, 38, 36, 34][i] + (Math.floor(N.i / 64) % 2 ? 3 : 0), f = 440 * 2 ** ((n + 12 - 69) / 12); danh(t, .085 * X, f, f * .995, buoc * .95, 'sawtooth'); danh(t, .06 * X, f * 2.01, f * 2, buoc * .8, 'sawtooth'); }
      if (X > .78 && i % 2) go(t, .1, 5200, .04);
    }
  }
  horde() { for (const f of [98, 103.8, 146.8]) this.tone(.22, 2.6, f, f * .94, 'sawtooth'); }
  engine() { this.tone(.35, 2.2, 30, 78, 'sawtooth'); }
}
