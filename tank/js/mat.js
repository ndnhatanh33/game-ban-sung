// Mặt đất phản ứng với trận đánh: cỏ rạp dưới xích xe và chân người, đất ướt và vũng nước khi mưa.
import * as THREE from 'three'; import { D } from './dia.js'; import { THAP, CAO } from './hinh.js';
const M = 512, W2 = 480, O = W2 / M, r = (a, b) => a + Math.random() * (b - a);
/* ---- cỏ rạp: một ảnh 512x512 phủ cả bản đồ, mỗi ô gần một mét; 255 là rạp sát đất ---- */
const B = new Uint8Array(M * M), T_ = new Float32Array(M * M), sot = new Set(); export const anhRap = new THREE.DataTexture(B, M, M, THREE.RedFormat); anhRap.minFilter = anhRap.magFilter = THREE.LinearFilter; anhRap.unpackAlignment = 1; anhRap.needsUpdate = true;
export const RAP = { value: anhRap }, UOT = { value: 0 }, TROI_UOT = { value: new THREE.Color() }, GIOT = { value: 0 };
export const GL_RAP = `#ifdef USE_INSTANCING
 { vec2 rq=instanceMatrix[3].xz; float rk=texture2D(anhRap,rq/480.+.5).r; if(rk>.02){ float ra=fract(sin(dot(rq,vec2(12.9,78.2)))*437.5)*6.283, ry=max(0.,transformed.y); transformed.y*=1.-rk*.82; transformed.xz+=vec2(cos(ra),sin(ra))*ry*rk*.75; } }
#endif
`;
let doiRap = false, lucRap = 0, lucPhai = 0;
const dan = (x, z, R, k, t) => { const a = (x + 240) / O - .5, b = (z + 240) / O - .5, q = R / O; for (let j = Math.max(0, Math.ceil(b - q)); j <= Math.min(M - 1, b + q); j++) for (let i = Math.max(0, Math.ceil(a - q)); i <= Math.min(M - 1, a + q); i++) { const e = Math.hypot(i - a, j - b) / q; if (e > 1) continue; const c = j * M + i, v = k * Math.min(1, (1 - e) * 2.5); if (v >= B[c] - 2) { if (v > B[c] + 2) { B[c] = v; doiRap = true; } T_[c] = t; sot.add(c); } } };
export function xoaRap() { B.fill(0); sot.clear(); anhRap.needsUpdate = true; }
export function buocRap(T, cam) { const t = T.t; if (Math.abs(t - lucRap) < .09) return; lucRap = t; const gan = (o, q) => Math.abs(o.x - cam.position.x) < q && Math.abs(o.z - cam.position.z) < q;
  for (const x of T.xe) if (!x.vang && !x.X.tinh && gan(x, 110)) { const s = Math.sin(x.ry), c = Math.cos(x.ry), w = x.X.W * .5, n = x.X.L * .38; for (const k of [-1, -.33, .33, 1]) dan(x.x + s * n * k, x.z + c * n * k, w + .55, 255, t); }
  for (const x of T.xc) if (gan(x, 90)) { const s = Math.sin(x.ry), c = Math.cos(x.ry), n = x.K.L * .32; for (const k of [-1, 0, 1]) dan(x.x + s * n * k, x.z + c * n * k, x.K.W * .5 + .4, 235, t); }
  for (const l of T.linh) if (!l.xe && !l.cg && !l.vang && gan(l, 45)) dan(l.x, l.z, l.tu === 2 || !l.song ? 1.25 : 1, l.tu === 2 || !l.song ? 215 : 150, t);
  /* cỏ đứng dậy dần: dấu chân vài giây, vệt xích gần một phút */
  if (t - lucPhai > .25 || t < lucPhai) { lucPhai = t; for (const c of sot) { const g = t - T_[c]; if (g < (B[c] > 220 ? 30 : 1.5) && g >= 0) continue; B[c] = Math.max(0, B[c] - (B[c] > 130 ? 5 : 9)); doiRap = true; if (!B[c]) sot.delete(c); } }
  if (doiRap) { doiRap = false; anhRap.needsUpdate = true; } }
/* ---- mặt đất khi mưa: sẫm lại, chỗ bằng đọng vũng soi màu trời, giọt rơi gợn vòng ---- */
export const GL_UOT = `if(uot>0.){ vec2 up=vW.xz; float ua=sin(up.x*.37+1.3*sin(up.y*.29))*sin(up.y*.33+1.1*sin(up.x*.23+2.)), ub=sin(up.x*.9+up.y*.5)*sin(up.y*1.1-up.x*.4); float bang=smoothstep(.965,.992,normalize(vNg).y), vung=smoothstep(.5,.62,ua+ub*.2+(w.y+w.z)*.2-.1)*bang*uot*(1.-w.w); outgoingLight*=mix(1.,.72,uot);
 vec3 uv=normalize(vViewPosition); float uu=clamp(dot(uv,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)),0.,1.), uf=.1+.36*pow(1.-uu,2.), ud=length(vViewPosition), gon=0.;
 if(vung>.02&&ud<32.){ for(int i=0;i<2;i++){ vec2 gp=up*(1.3+.5*float(i))+float(i)*7.3, go=floor(gp); float gh=fract(sin(dot(go,vec2(12.98,78.23)))*43758.5), gt=fract(giot*1.15+gh), ge=length(fract(gp)-.5-.22*vec2(cos(gh*40.),sin(gh*40.))); gon+=(1.-gt)*smoothstep(.055,0.,abs(ge-gt*.36)); } gon*=smoothstep(32.,16.,ud); }
 outgoingLight=mix(outgoingLight,outgoingLight*.55*(1.-uf)+troiUot*(uf+gon*.35),vung); outgoingLight+=troiUot*uf*.1*(1.-vung)*uot*(w.y+w.z); }
`;
export function datThoi(thoi, mau) { UOT.value = thoi === 'mua' ? 1 : 0; TROI_UOT.value.copy(mau).multiplyScalar(.95); }
/* ---- giọt mưa chạm đất bắn tung ---- */
export class GiotBan { constructor(sc) { const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = -Math.PI * (.12 + .76 * i / 8), d = i % 2 ? 24 : 17; x.globalAlpha = .9 - .3 * (i % 2); x.lineWidth = 2; x.beginPath(); x.moveTo(32 + Math.cos(a) * 7, 31 + Math.sin(a) * 5); x.lineTo(32 + Math.cos(a) * d, 31 + Math.sin(a) * d); x.stroke(); } const g = new THREE.PlaneGeometry(1, .5); g.translate(0, .25, 0); this.n = THAP ? 50 : CAO ? 170 : 110; this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xcdd9e2, transparent: true, opacity: .5, depthWrite: false }), this.n); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 3; sc.add(this.m); this.d = Array.from({ length: this.n }, () => [0, 0, 0, Math.random(), 1]); this.a = new THREE.Matrix4(); }
  buoc(co, cam, dt) { const { m, a } = this; m.visible = co; if (!co) return; GIOT.value = (GIOT.value + dt) % 100; const e = cam.matrixWorld.elements, fx = -e[8], fz = -e[10], L = Math.hypot(fx, fz) || 1, rx = fz / L, rz = -fx / L; this.d.forEach((q, i) => { q[3] += dt * 5; if (q[3] >= 1) { const d = r(1.5, 20), u = r(-.9, .9) * d; q[0] = cam.position.x + fx / L * d - rx * u; q[2] = cam.position.z + fz / L * d - rz * u; q[3] = r(0, .3); if (D.nhaTai(q[0], q[2])) q[1] = -99; else q[1] = Math.max(D.nuoc, D.cao(q[0], q[2])) + .02; q[4] = r(.14, .3); } const s = q[4] * (.45 + q[3] * .8), h = s * (1 - q[3] * q[3]) * 1.3; a.set(rx * s, 0, fx / L * s, q[0], 0, h, 0, q[1], rz * s, 0, fz / L * s, q[2], 0, 0, 0, 1); m.setMatrixAt(i, a); }); m.instanceMatrix.needsUpdate = true; } }
