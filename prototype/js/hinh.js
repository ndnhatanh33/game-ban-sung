// Mức hình ảnh. "muot" cho điện thoại: vật liệu nhẹ, không đổ bóng động, không hậu kỳ, model ít tam giác.
import * as THREE from 'three';
import { cd } from './caidat.js';
export const THAP = cd.hinh === 'muot', VUA = cd.hinh === 'vua';
const BO = ['roughness', 'metalness', 'roughnessMap', 'metalnessMap', 'envMapIntensity'];
export function vl(p, kieu) { // kieu: 'nguoi' giữ normal map, 'duong' giữ ánh nước
  if (!THAP) return new THREE.MeshStandardMaterial(p); const q = { ...p }; for (const k of BO) delete q[k]; for (const k in q) if (q[k] == null) delete q[k]; if (kieu !== 'nguoi' && kieu !== 'duong') delete q.normalMap, delete q.normalScale;
  return kieu === 'duong' ? new THREE.MeshPhongMaterial({ ...q, specular: 0x3a4244, shininess: 46 }) : new THREE.MeshLambertMaterial(q);
}
export const KHUC = 24; // đồ vật gom theo từng khúc phố dài 24 m để bỏ khúc ngoài khung nhìn
