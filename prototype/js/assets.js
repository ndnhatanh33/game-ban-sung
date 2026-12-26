// Vật liệu và đồ vật chụp thật từ Poly Haven (CC0). Model lưu dạng JSON gọn, ảnh để riêng.
import * as THREE from 'three';
import { vl, THAP, KHUC } from './hinh.js';
const T = 'assets/t/', M = 'assets/m/', loader = new THREE.TextureLoader();
export const img = {}, geo = {};
const load = (url, srgb) => new Promise((ok, no) => loader.load(url, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; ok(t); }, undefined, () => no(new Error(url))));
const f32 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
export const WALLS = ['worn_plaster_wall', 'yellow_plaster', 'blue_plaster_weathered', 'worn_mossy_plasterwall', 'damaged_plaster'], SHUT = ['rusty_metal_shutter', 'painted_metal_shutter', 'worn_shutter', 'rusted_shutter'];
export async function loadAll(progress, them = {}) { // them: { tex: [vân], models: [đồ vật], bo: [thứ của màn 1 không cần] }
  const tex = [...[...WALLS, ...SHUT, 'asphalt_04', 'square_brick_paving', 'rusty_corrugated_iron', ...(them.tex || [])].flatMap(n => [n + '_c', n + '_n']), 'concrete_wall_006_c'];
  const models = ['covered_car', 'portable_generator', 'exterior_aircon_unit', 'concrete_road_barrier_02', 'trashbag', 'plastic_monobloc_chair_01', 'cardboard_box_01', 'old_tyre', 'service_pistol', 'medical_box', 'power_box_01', ...(them.models || [])];
  let done = 0; const all = tex.length + models.length, tick = () => progress(++done / all);
  await Promise.all([...tex.map(async n => { img[n] = await load(T + n + '.jpg', n.endsWith('_c')); tick(); }),
    ...models.map(async n => {
      const r = await fetch(M + n + '.json'); if (!r.ok) throw new Error(n); const j = await r.json();
      geo[n] = await Promise.all(j.prims.map(async p => {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(f32(p.pos)), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(f32(p.nor)), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f32(p.uv)), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(f32(THAP && p.idxl || p.idx)), 1)); g.applyMatrix4(new THREE.Matrix4().fromArray(p.m));
        const get = async (f, s) => { if (!f) return null; const t = await load(M + f, s); t.flipY = false; return t; }, [map, normalMap, orm] = await Promise.all([get(p.map, true), get(p.nm), get(p.orm)]);
        return { g, m: vl({ ...(p.la ? { alphaTest: .4 } : {}), map, normalMap, roughnessMap: orm, metalnessMap: orm, metalness: orm ? 1 : 0, roughness: .85, side: p.ds ? THREE.DoubleSide : THREE.FrontSide }) };
      })); tick();
    })]);
}
/* gom các bản sao thành InstancedMesh */
const queue = {};
export const put = (name, x, y, z, ry = 0, s = 1, rx = 0, rz = 0, tint) => (queue[name] ||= []).push([new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)), tint]);
export function flush(scene) {
  for (const n in queue) { const mau = queue[n].some(q => q[1]), khuc = {}; for (const q of queue[n]) (khuc[Math.floor(q[0].elements[14] / KHUC)] ||= []).push(q);
    for (const { g, m } of geo[n]) for (const k in khuc) { const l = khuc[k], im = new THREE.InstancedMesh(g, m, l.length); l.forEach(([mx, c], i) => { im.setMatrixAt(i, mx); if (mau) im.setColorAt(i, new THREE.Color(c || 0xffffff)); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.userData.khuc = 1; scene.add(im); } }
}
export const size = n => { const b = new THREE.Box3(); for (const { g } of geo[n]) { g.computeBoundingBox(); b.union(g.boundingBox); } return b; };
