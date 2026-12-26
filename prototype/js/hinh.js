// Mức hình ảnh. "muot" cho điện thoại: vật liệu nhẹ, không đổ bóng động, không hậu kỳ, model ít tam giác.
import * as THREE from 'three';
import { cd } from './caidat.js';
import { gan } from './sang.js';
export const THAP = cd.hinh === 'muot', VUA = cd.hinh === 'vua';
const BO = ['roughness', 'metalness', 'roughnessMap', 'metalnessMap', 'envMapIntensity'];
export function vl(p, kieu) { const nham = kieu === 'duong' && p.roughnessMap, m = tho(p, kieu); if (nham) m.userData.nham = nham; return p.transparent && !p.alphaTest && kieu !== 'nguoi' ? m : gan(m, kieu); }
function tho(p, kieu) { // kieu: 'nguoi' giữ normal map, 'duong' giữ ánh nước
  if (!THAP) return new THREE.MeshStandardMaterial(p); const q = { ...p }; for (const k of BO) delete q[k]; for (const k in q) if (q[k] == null) delete q[k]; if (kieu !== 'nguoi' && kieu !== 'duong') delete q.normalMap, delete q.normalScale; // mức Mượt: bỏ vân nổi ở nhà cửa
  return kieu === 'duong' ? new THREE.MeshPhongMaterial({ ...q, specular: 0x1a2022, shininess: 40 }) : new THREE.MeshLambertMaterial(q);
}
export const KHUC = 24; // đồ vật gom theo từng khúc phố dài 24 m để bỏ khúc ngoài khung nhìn
