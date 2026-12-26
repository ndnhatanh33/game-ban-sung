// Ánh sáng tính sẵn: ảnh assets/anh-sang.webp gồm 5 ô ngang (mặt đất, ngang người, trên cao, hướng sáng, độ thoáng), phủ x -23..23, z -166..10.
// Mọi vật liệu đọc chung ảnh này nên cả phố có đủ đèn, bóng đổ và góc tối mà không tốn thêm đèn thật.
import * as THREE from 'three';
import { cd } from './caidat.js';
export const VUNG = { x: -23, z: -166, w: 46, d: 176 }, NHE = cd.hinh === 'muot', SO_DEN = NHE ? 4 : 8;
export const U = { uAnh: { value: null }, uMua: { value: 0 }, uDen: { value: [...Array(SO_DEN)].map(() => new THREE.Vector4(0, -99, 0, 1)) }, uMau: { value: [...Array(SO_DEN)].map(() => new THREE.Color(0)) }, uTroi: { value: new THREE.Color(.05, .068, .076) } };
export async function taiSang(man = 1) { const t = await new THREE.TextureLoader().loadAsync(`assets/anh-sang${man > 1 ? '-' + man : ''}.webp`).catch(() => null); if (t) { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = false; } else { const d = new Uint8Array(4 * 5).fill(90); U.uAnh.value = new THREE.DataTexture(d, 5, 1); U.uAnh.value.needsUpdate = true; return; } U.uAnh.value = t; }
const VS = 'varying vec3 vWP;\n', FS = `varying vec3 vWP;uniform sampler2D uAnh;uniform float uMua;uniform vec4 uDen[${SO_DEN}];uniform vec3 uMau[${SO_DEN}];uniform vec3 uTroi;
vec3 oA(float k,vec2 p){vec2 u=clamp((p-vec2(${VUNG.x}.,${VUNG.z}.))/vec2(${VUNG.w}.,${VUNG.d}.),vec2(.004),vec2(.996));return texture2D(uAnh,vec2((k+u.x)/5.,u.y)).rgb;}
vec3 mA(float k,vec2 p){vec3 c=oA(k,p);return c*c*6.;}
`;
// Súng: thép sơn sần, trầy ở mép, vân bám bẩn, tính theo toạ độ của chính khẩu súng
const NHIEU = `float hS(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float nS(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hS(i),hS(i+vec3(1,0,0)),f.x),mix(hS(i+vec3(0,1,0)),hS(i+vec3(1,1,0)),f.x),f.y),mix(mix(hS(i+vec3(0,0,1)),hS(i+vec3(1,0,1)),f.x),mix(hS(i+vec3(0,1,1)),hS(i+vec3(1,1,1)),f.x),f.y),f.z);}
`, SUNG = 'varying vec3 vOP,vON;' + NHIEU, SUNG_MAU = NHE ? `{float a=nS(vOP*vec3(120.,120.,34.));diffuseColor.rgb*=.7+.5*a;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.165,.155),smoothstep(.72,.9,a)*.45);}` : `{float a=nS(vOP*vec3(60.,60.,26.)),b=nS(vOP*190.),c=nS(vOP*vec3(420.,420.,40.));float tray=smoothstep(.62,.8,a*.6+b*.4)*smoothstep(.45,.75,c);diffuseColor.rgb*=.72+.5*a*b+.1*c;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.165,.155),tray*.55);roughnessFactor=clamp(roughnessFactor+(.35*(b-.5))-tray*.18,.16,1.);}`;
// kieu: 'duong' mặt đường ướt, 'nguoi' da và áo ướt, còn lại là nhà cửa đồ đạc
export function gan(m, kieu) {
  const cu = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    cu?.call(m, s, r); Object.assign(s.uniforms, U); s.vertexShader = VS + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
{vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
vWP=(modelMatrix*wq).xyz;${kieu === 'sung' ? 'vOP=position;vON=normal;' : ''}}`); if (kieu === 'sung') { s.vertexShader = 'varying vec3 vOP,vON;\n' + s.vertexShader; s.fragmentShader = SUNG + s.fragmentShader.replace(NHE ? '#include <color_fragment>' : '#include <roughnessmap_fragment>', c => `${c}\n${SUNG_MAU}`); }
    s.fragmentShader = FS + s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
{vec3 nW=inverseTransformDirection(normal,viewMatrix);vec2 q=vWP.xz+nW.xz*.35;float h=vWP.y;
${kieu === 'duong' ? 'vec3 lm=mA(0.,q);' : NHE ? 'vec3 lm=mix(mA(1.,q),mA(2.,q),clamp((h-1.2)/3.8,0.,1.));' : 'vec3 a1=mA(1.,q),lm=h<1.2?mix(mA(0.,q),a1,clamp(h/1.2,0.,1.)):mix(a1,mA(2.,q),clamp((h-1.2)/3.8,0.,1.));'}vec3 th=oA(4.,q);${kieu === 'duong' ? 'thoang=th.g;' : ''}
float ao=mix(th.r,th.g,clamp(h/1.6,0.,1.));ao=mix(ao,1.,clamp((h-4.)/7.,0.,.75));
${kieu === 'duong' ? 'float hd=1.;' : 'vec3 dW=normalize(oA(3.,q)*2.-1.+vec3(0.,.001,0.));dW=normalize(mix(dW,vec3(dW.x,-.25,dW.z),clamp((h-4.)/4.,0.,1.)));float hd=.22+.78*clamp(dot(nW,dW)*.75+.25,0.,1.);'}
${kieu === 'nguoi' ? 'ao=.35+.65*ao;' : ''}
reflectedLight.indirectDiffuse*=ao;reflectedLight.directDiffuse+=diffuseColor.rgb*lm*hd*RECIPROCAL_PI;}`)
      .replace('#include <opaque_fragment>', `${kieu === 'duong' ? `{vec3 nW=inverseTransformDirection(normal,viewMatrix),V=normalize(cameraPosition-vWP);float vung=1.;
#if defined(USE_MAP)
vung=1.-smoothstep(.12,.62,texture2D(uNham,vMapUv).r);
#endif
nW=normalize(mix(nW,vec3(0.,1.,0.),.45+.5*vung));vec3 sp=vec3(0.);float mu=mix(26.,420.,vung*vung),ck=(mu+8.)*.016;
for(int i=0;i<${SO_DEN};i++){vec3 L=uDen[i].xyz-vWP;float d=length(L);L/=d;float nh=max(dot(nW,normalize(L+V)),0.);sp+=uMau[i]*pow(nh,mu)*ck*max(L.y,.05)*uDen[i].w/(1.+d*d*.035);}
float fr=pow(1.-max(dot(nW,V),0.),4.);outgoingLight+=sp*(.10+.9*fr)*(.35+.9*vung)+uTroi*fr*(.5+1.6*vung)*thoang;}` : ''}
${kieu === 'nguoi' ? '{float w=pow(max(dot(normalize(normal+vec3(0.,.18,0.)),normalize(vViewPosition)),0.),22.);outgoingLight+=(outgoingLight*1.3+vec3(.004))*w*.55;}' : ''}
#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', NHE ? '#include <fog_fragment>' : `#ifdef USE_FOG
float fF=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);vec3 fC=fogColor+mA(2.,vWP.xz)*.05*exp(-max(vWP.y-3.,0.)*.12);gl_FragColor.rgb=mix(gl_FragColor.rgb,fC,fF);
#endif`);
    if (!kieu && !NHE && !m.map) s.fragmentShader = NHIEU + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{float a=nS(vWP*vec3(1.1,.28,1.1)),b=nS(vWP*vec3(5.,1.1,5.)),c=nS(vWP*22.);diffuseColor.rgb*=.55+.5*a+.28*b*a+.18*c;diffuseColor.rgb*=mix(.6,1.,smoothstep(0.,1.6,vWP.y+a));}`); // tường, sắt không có ảnh vân: vệt ố nước, chân tường bẩn
    if (kieu === 'duong') { s.uniforms.uNham = { value: m.userData.nham }; s.fragmentShader = 'uniform sampler2D uNham;float thoang;\n' + s.fragmentShader; }
  }; const k = 'sang-' + (kieu || ''), kk = m.customProgramCacheKey?.bind(m); m.customProgramCacheKey = () => k + (cu ? cu.toString().length : '') + (kk ? '' : ''); return m;
}
// Màu phim cho mức Mượt (không có hậu kỳ): ACES rồi tách màu xanh lạnh vùng tối, cam ấm vùng sáng
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\([^}]*\}/, `vec3 CustomToneMapping( vec3 color ) {
vec3 k=ACESFilmicToneMapping(color);float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,.86);k*=mix(vec3(.86,1.02,1.1),vec3(1.06,1.,.92),smoothstep(.02,.45,l));return clamp(k*1.06-.004,0.,1.); }`);
export const chep = m => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return c; }; // clone() của Three không chép phần shader gắn thêm
