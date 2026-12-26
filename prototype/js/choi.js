// Chơi nhanh, không theo cốt truyện, chạy được trên cả năm bản đồ:
// cu: cầm cự từng đợt, giao: giao thuốc tính giờ, trum: hạ năm con trùm. c là các hàm của main.js.
export const NANG = [
  ['dmg', 'Đạn nặng', 'Sát thương súng tăng 20%', n => { n.dmg *= 1.2; }], ['rl', 'Tay nhanh', 'Thay đạn nhanh hơn 25%', n => { n.rl *= .75; }], ['spd', 'Giày nhẹ', 'Chạy nhanh hơn 8%', n => { n.spd *= 1.08; }], ['giap', 'Áo dày', 'Bớt 18% sát thương phải chịu', n => { n.giap *= .82; }],
  ['hut', 'Liều adrenaline', 'Mỗi con hạ được hồi 2 máu', n => { n.hut += 2; }], ['dau', 'Mắt tinh', 'Bắn trúng đầu mạnh hơn 30%', n => { n.dau *= 1.3; }], ['xuyen', 'Đạn xuyên', 'Đạn xuyên thêm một con', n => { n.xuyen += 1; }], ['rate', 'Cò nhạy', 'Bắn nhanh hơn 12%', n => { n.rate *= .88; }],
];
const TRUM = [['bv', 'Bảo vệ khổng lồ', 4, 1.22], ['bo', 'Mẹ của bầy vồ mồi', 9, 1.35], ['bv:den', 'Vệ sĩ đầu đàn', 5, 1.22], ['cn:cam', 'Đốc công', 11, 1.3], ['kl', 'Gã khổng lồ', 1, 1]];
const giay = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function taoChoi(c) {
  const { P, team, zs, director, W, rnd, kc } = c; let q = null; const vong = new c.THREE.Mesh(c.vongG, c.vongM.sung), thung = new c.THREE.Group(); vong.scale.setScalar(3); vong.visible = thung.visible = false; c.scene.add(vong, thung);
  const song = () => zs.filter(z => !z.dead).length;
  const tim = (a, b, bo) => { let tot = null, d0 = 1e9; for (let k = 0; k < 400; k++) { const x = rnd(-c.BAN.rong, c.BAN.rong), z = rnd(c.BAN.zmin + 6, c.BAN.zmax - 3), d = c.flow.at(x, z); if (d > 60000 || W.floorAt(x, z, 3) > .3) continue; const p = c.V(x, 0, z); W.resolve(p, .6); if (Math.hypot(p.x - x, p.z - z) > .05 || (bo && Math.hypot(x - bo[0], z - bo[1]) < 12)) continue; const l = d < a ? a - d : d > b ? d - b : 0; if (l < d0) { d0 = l; tot = [x, z]; } if (!l) break; } return tot || [P.pos.x, P.pos.z]; }; // chỗ trống đi bộ tới được, cách a đến b mét đường đi
  const dat = (g, p) => { g.position.set(p[0], W.be(...p) + .03, p[1]); g.visible = true; };
  const hoiNang = xong => { const ds = [...NANG].sort(() => Math.random() - .5).slice(0, 3); c.hoi('Chọn một nâng cấp', ds.map(d => ({ k: d[0], t: d[1], ta: d[2] })), k => { NANG.find(d => d[0] === k)[3](c.nang); xong(); }); };
  function dot() { q.dot++; q.nghi = 0; q.con = Math.round((7 + q.dot * 6 + (q.dot > 8 ? (q.dot - 8) * 6 : 0)) * [.8, 1, 1.25][c.dif()]); q.tT = 0; if (q.dot % 5 === 0) q.trum = 1; c.alert(`Đợt ${q.dot}`); c.snd.horde(); }
  function giaoMoi() { q.o = tim(18, 40, q.d); q.mang = false; dat(vong, q.o); dat(thung, q.o); }
  function sinhTrum() { const [k, ten, mau, to] = TRUM[q.i], s = tim(16, 30), z = c.spawn(s[0], s[1], k === 'kl' ? { brute: true, aggro: true, mau: c.D().hp / 55 * 2.2 } : { kind: k, aggro: true, mau: mau * 5, to }); z.rinh = false; z.tg = P; q.z = z; c.alert(ten); c.snd.gam(1.4); c.snd.horde(); }
  // Con nào 4 giây không nhích được và còn ở xa thì cho hiện lại ở chỗ khác, để đợt không bị treo
  let tK = 0; function goKet() { if (c.game.t < tK && tK - c.game.t < 5) return; tK = c.game.t + 4; for (const z of zs) { if (z.dead || z.state !== 'chase') continue; const d = kc(z.pos.x, z.pos.z), o = z.kX; if (o && z.kT === z.seed && d > 5 && !(z.los && d < 24) && Math.hypot(z.pos.x - o[0], z.pos.z - o[1]) < 1 && !team.some(s => !s.gone && s.pos.distanceTo(z.pos) < 4)) { const s = director.spot(14, 34); if (s) z.pos.set(s.x, 0, s.z); } z.kX = [z.pos.x, z.pos.z]; z.kT = z.seed; } }
  const gat = () => !q ? 1 : q.loai === 'cu' ? 1 + Math.max(0, q.dot - 2) * .07 : 1 + (q.loai === 'trum' ? q.i : Math.min(14, q.giao)) * .09; // đòn đánh nặng dần
  return {
    gat, goKet,
    vao(loai) {
      for (const g of W.gates) c.moCua(g.id, true); const [sx, sz] = c.BAN.san; team.forEach((s, i) => { s.pos.set(sx + [0, -1.4, 1.4, .3][i], 0, sz + [0, 1, 1.2, 2][i]); W.resolve(s.pos, .32); }); c.flow.build(team.map(s => s.pos));
      c.setStage('', { kieu: 'choi' }); q = { loai, dot: 0, nghi: 8, i: 0, giao: 0, het: 80, cho: 5, t0: 0, tT: 3 }; for (const k of team) k.medkit = Math.max(1, k.medkit);
      if (!thung.children.length) for (const { g, m } of c.A.geo.medical_box || []) { const o = new c.THREE.Mesh(g, m); o.scale.setScalar(1.25); thung.add(o); }
      if (loai === 'giao') { giaoMoi(); c.alert('Nhặt thùng thuốc rồi chạy tới chỗ hẹn'); } else c.alert(loai === 'cu' ? 'Chuẩn bị, đợt đầu sắp tới' : 'Năm con trùm đang tới');
    },
    dep() { q = null; vong.visible = thung.visible = false; },
    daoDien(dt, live) {
      if (!q) return; if ((q.tT -= dt) > 0) return; const them = (a, b, o) => { const s = director.spot(a, b); if (s) c.spawn(s.x + rnd(-.8, .8), s.z + rnd(-.8, .8), { aggro: true, ...o }).rinh = false; return s; };
      if (q.loai === 'cu') { q.tT = Math.max(.15, .7 - q.dot * .03); if (q.nghi > 0) return; if (q.trum && them(16, 36, { brute: true, mau: 1 + q.dot * .06 })) { q.trum = 0; c.snd.gam(1.3); } else if (q.con > 0 && live < c.D().max + Math.min(6, q.dot >> 1) && them(16, 42, { mau: 1 + Math.max(0, q.dot - 2) * .08 })) q.con--; }
      else { const max = q.loai === 'giao' ? 7 + Math.min(10, q.giao * 1.5) + c.dif() * 2 : 4 + q.i + c.dif() * 2; q.tT = rnd(.8, 2.2); if (live < max && (q.loai === 'giao' || q.z)) them(16, 38); }
    },
    nhip(dt) {
      if (!q) return; q.t0 += dt; vong.rotation.y += dt;
      if (q.loai === 'cu') { if (q.nghi > 0) { if ((q.nghi -= dt) <= 0) dot(); } else if (q.con <= 0 && !q.trum && song() <= 0) { q.nghi = 15; c.them(); c.snd.click(900); hoiNang(() => c.alert(`Qua đợt ${q.dot}. Đã phát thêm đạn, thuốc, bom`)); } }
      else if (q.loai === 'giao') { q.het -= dt; if (q.het <= 0) { c.finish(false); return; } if (q.mang && !P.down && kc(...q.d) < 2.4) { q.giao++; const thuong = Math.max(11, 42 - q.giao * 2); q.het += thuong; c.them(); c.snd.click(1300); c.alert(`Đã giao ${q.giao} thùng, thêm ${thuong} giây`); giaoMoi(); } }
      else { if (!q.z) { if ((q.cho -= dt) <= 0) sinhTrum(); } else if (q.z.dead || !q.z.used) { q.z = null; q.i++; q.cho = 9; if (q.i >= TRUM.length) { q.thang = 1; c.finish(true); return; } c.them(); hoiNang(() => c.alert('Con tiếp theo sắp tới')); } }
    },
    dich() { if (!q) return null; if (q.loai === 'giao') return q.mang ? q.d : q.o; if (q.loai === 'trum' && q.z) return [q.z.pos.x, q.z.pos.z]; return null; },
    dung() { if (q?.loai === 'giao' && !q.mang && kc(...q.o) < 2) return { k: 'thung', text: 'Giữ để nhặt thùng thuốc', time: .5, run: () => { q.mang = true; thung.visible = false; q.d = tim(34, 62, q.o); dat(vong, q.d); c.snd.click(700); c.alert('Mang tới chỗ hẹn'); } }; return null; },
    nang: () => q?.mang ? .9 : 1,
    muc() {
      if (!q) return { b: '', s: '' }; if (q.loai === 'cu') return q.nghi > 0 ? { b: q.dot ? `Đã qua đợt ${q.dot}` : 'Chuẩn bị', s: `Đợt ${q.dot + 1} sau ${Math.ceil(q.nghi)} giây` } : { b: `Cầm cự, đợt ${q.dot}`, s: `Còn ${q.con + song() + (q.trum || 0)} con` };
      if (q.loai === 'giao') return { b: q.mang ? 'Mang thùng thuốc tới chỗ hẹn' : 'Nhặt thùng thuốc', s: `Còn ${Math.ceil(q.het)} giây · đã giao ${q.giao} · cách ${Math.round(kc(...(q.mang ? q.d : q.o)))} m`, p: Math.min(1, q.het / 80) };
      return q.z ? { b: `Trùm ${q.i + 1}/${TRUM.length}: ${TRUM[q.i][1]}`, s: giay(q.t0), p: Math.max(0, q.z.hp / q.z.full) } : { b: 'Chuẩn bị', s: `Trùm ${q.i + 1} sau ${Math.max(0, Math.ceil(q.cho))} giây` };
    },
    tong() {
      if (!q) return null; if (q.ket) return q.ket; const ky = c.store.doc('kyluc') || {}, k = q.loai + c.MAN, cu = ky[k]; let h, v, o;
      if (q.loai === 'cu') { v = q.nghi > 0 ? q.dot : Math.max(0, q.dot - 1); h = `Trụ được ${v} đợt`; o = [['Đợt đã qua', v], ['Thời gian', giay(q.t0)]]; } else if (q.loai === 'giao') { v = q.giao; h = q.het <= 0 ? `Hết giờ, giao được ${v} thùng` : `Giao được ${v} thùng`; o = [['Thùng đã giao', v], ['Thời gian', giay(q.t0)]]; }
      else { v = q.thang ? Math.round(q.t0) : 0; h = q.thang ? 'Hạ cả năm con trùm' : `Hạ được ${q.i} trên ${TRUM.length} con trùm`; o = [['Thời gian', giay(q.t0)]]; }
      const moi = v > 0 && (!cu || (q.loai === 'trum' ? v < cu : v > cu)); if (moi) { ky[k] = v; c.store.set('kyluc', JSON.stringify(ky)); } const x = n => q.loai === 'trum' ? giay(n) : n; return q.ket = { h, p: moi ? 'Kỷ lục mới trên bản đồ này.' : cu ? `Kỷ lục trên bản đồ này: ${x(cu)}` : 'Chưa có kỷ lục trên bản đồ này, thử lại nhé.', o };
    },
    get q() { return q; }, tim,
  };
}
