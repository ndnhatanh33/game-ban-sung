// Màn 2: Đèo sương mù. Vách đá bên trái, vực bên phải, xe 47 chết máy ở đầu đường.
import { nhieu, phong, troiSuong, thong, bui, bong, sangRuc } from './chung.js';
const cx = z => 4.6 * Math.sin(z / 24), TR_ = z => 5.6 + 6.6 * phong(z, -86, 12) + 4.6 * phong(z, -119, 10) + 1.2 * nhieu(z * .2, 3), PH = z => 5.4 + 4.6 * phong(z, -30, 13) + 1.5 * phong(z, -58, 10);
const P = (d, z) => [cx(z) + d, z];
const SUONG = { mau: 0x4a5a62, nen: 0x4a5a62 };
export default {
  so: 2, END_Z: -124, START_Z: -4, zmin: -124, zmax: 0, rong: 15, suong: SUONG, vom: [0xb4c8d2, 0x4b4a42, 1.75], trang: 1.1, gio0: 220, nhip: 5, dem: ['deo'], am: 'rung',
  CAN: { tex: ['rock_face', 'forest_leaves_02', 'brown_mud_leaves_01', 'wood_plank_wall', 'weathered_planks', 'worn_tile_floor'], models: ['boulder_01', 'namaqualand_boulder_02', 'namaqualand_boulder_05', 'fern_02', 'grass_medium_01', 'dead_tree_trunk', 'dead_tree_trunk_02', 'tree_stump_01', 'rock_face_02', 'metal_jerrycan', 'WoodenChair_01', 'round_wooden_table_01', 'wooden_crate_02', 'wicker_basket_01', 'brass_pot_01', 'wooden_lantern_01', 'vintage_suitcase', 'Barrel_01', 'cassette_player'] },
  troi: troiSuong(SUONG.mau, .5), kho: q => .16 + q * .5,
  vao: [P(-1.2, -5.2), P(-2.6, -4.2), P(.4, -4.4), P(-3.4, -5.6)], menu: [cx(-24), -12.5], san: P(1.5, -31),
  rai: [-17, -22, -27, -34, -39, -43, -50, -62, -67, -72, -79, -84, -90, -95, -102, -108, -115].map((z, i) => [...P([-3, 2.4, 5, -2, 3, -4][i % 6], z)]),
  CHO_SUNG: [P(-4.6, -12), P(7.4, -31), P(-4.4, -48), P(3.8, -70), P(-9.6, -83), P(4.2, -104), P(-7.6, -121)],
  CHO_DO: [['thuoc', ...P(-4.6, -20)], ['bom', ...P(6.6, -26)], ['tui', ...P(-4.5, -42)], ['thuoc', ...P(5.2, -61)], ['tui', ...P(-9, -88.5)], ['thuoc', ...P(4, -94)], ['bom', ...P(-4.6, -108)], ['thuoc', ...P(-8, -117)]],
  veTen: 'Đoạn băng', veDan: 'Năm mảnh băng cassette rơi khỏi xe, văng dọc theo đèo. Giọng ba của Nam còn trong đó.', veNoi: ['nam', 'Giọng của ba… Cuộn băng đứt ra nhiều khúc. Thấy khúc nào thì nhặt giùm tôi.'],
  VE: [['Mặt A, đoạn 1', 'Hồi con sinh ra, ba đang chạy chuyến đèo. Ba về trễ một ngày. Ba nhớ hoài.', ...P(4.6, -17), 'ba'], ['Mặt A, đoạn 2', 'Khúc cua này, có lần ba dừng xe cả tiếng cho con ngắm mây. Con nói mây giống bánh bao.', ...P(8.6, -34), 'ba'], ['Mặt A, đoạn 3', 'Con nói không muốn lái xe như ba. Ba giận. Mà ba giận sai.', ...P(-4.7, -65), 'ba'], ['Mặt B, đoạn 1', 'Số hai cứng là tại hồi tập lái con nghiến hộp số. Ba không sửa. Để vậy cho nhớ.', ...P(-10.4, -91), 'ba'], ['Mặt B, đoạn 2', 'Hết băng rồi. Về tới nhà thì bấm còi hai tiếng, ba nghe là ba biết.', ...P(3.6, -121), 'ba']],
  lead: 'Xe 47 chết máy giữa đèo. Sương dày tới mức nghe tiếng chúng trước khi thấy bóng.',
  moDau: () => [
    { d: 7.5, a: [cx(-40) + 3, 7, -40], b: [cx(-30) + 1, 4.6, -29], na: [cx(-4), 1.2, 0], nb: [cx(-2) - .5, 1.4, 1], fov: 44, loi: [[.6, null, 'Đèo sương mù, 3 giờ 40 phút sáng.'], [3.6, null, 'Xe 47 leo được nửa đèo thì tắt máy.']] },
    { d: 9.5, a: [cx(-9) - .8, 1.5, -10.4], b: [cx(-9) + .6, 1.52, -10], na: [cx(-5) - 1.4, 1.42, -5], nb: [cx(-5) - 1.3, 1.44, -5], fov: 42, dat: [[...P(-1.2, -5.2), .1], [...P(-2.5, -4.6), .2], [...P(.2, -4.8), -.1], [...P(-3.7, -5.4), .3]], loi: [[.5, 'khoa', 'Đứt dây cu-roa, bình điện cạn, xăng còn chút đáy. Đủ ba món đó thì tôi cho nó chạy lại!'], [5.2, 'han', 'Phía trên có xe tải lật, có quán trà, cuối đường là cái miếu. Tôi dẫn khách qua đây hoài!']] },
    { d: 10, a: [cx(-9) + 1.5, 1.6, -7.8], b: [cx(-9) + 1.1, 1.58, -7.5], na: [cx(-5) - 1.2, 1.5, -5.2], nb: [cx(-5) - 1.2, 1.52, -5.2], fov: 30, loi: [[.5, 'nam', 'Trong hộc xe có cuộn băng. Chữ của ba.'], [3.3, 'ba', 'Con trai, con nghe được cuộn này thì chắc xe lại hư rồi. Đừng đá nó, nó chỉ nghe người nói nhẹ thôi.']] },
    { d: 6, a: [cx(-14), 2.2, -9], b: [cx(-18), 2, -15], na: [cx(-40), 1.5, -40], nb: [cx(-45), 1.6, -45], fov: 50, loi: [[.4, 'minh', 'Sương dày quá, nghe tiếng mà bắn! Đi mau, xe nằm đây là chúng kéo tới đó!']] },
  ],
  doc: () => [
    [-15, [['han', 'Đi sát vách đá! Bên phải là vực, rớt xuống là hết đường lên!'], ['minh', 'Suỵt. Có tiếng thở. Phía trước, nhiều lắm!']], 'do'],
    [-29, [['nam', 'Chỗ này ba từng dừng xe cho tôi ngắm mây.'], ['han', 'Mai mốt sáng trời, mình quay lại ngắm tiếp. Giờ thì chạy đi!']], 'do'],
    [-47, [['khoa', 'Xe tải lật kìa! Bình điện của nó còn xài được, che cho tôi!']], 'do'],
    [-76, [['han', 'Quán trà cô Út. Cô ấy chưa bao giờ tắt đèn, để người đi đêm còn biết chỗ ghé.'], ['minh', 'Đèn còn sáng. Mà không thấy ai hết.']], 'do'],
    [-107, [['minh', 'Nhang trong miếu còn cháy. Ai đó vừa ở đây!'], ['nam', 'Vậy là phía trên còn người sống. Nhanh lên!']], 'do'],
    [[...P(0, -56), 9], [['khoa', 'Sau lưng! Chúng bám theo mình từ dưới vực lên!'], ['nam', 'Đừng dừng lại! Về xe!']], 've'],
  ],
  buoc: [
    { id: 'do', kieu: 'diem', im: 1, b: 'Tìm ba món để sửa xe', bao0: 'Đi lên đèo, tìm ba món để sửa xe', diem: [
      { x: P(3.1, -56.6)[0], z: -56.6, viec: 'tháo bình điện', do: 'power_box_01', to: 1.2, cao: .3, giay: 2, may: 1, don: .8, noi: [['khoa', 'Được rồi, bình điện đây! Nặng dữ. Còn xăng với dây cu-roa!']] },
      { x: P(-9.4, -85.5)[0], z: -85.5, viec: 'lấy can xăng', do: 'metal_jerrycan', to: 1.25, giay: 1, don: .8, noi: [['han', 'Còn nguyên một can xăng! Cô Út ơi, con mượn, mai mốt con trả!']] },
      { x: P(-6.6, -118.5)[0], z: -118.5, viec: 'gỡ dây cu-roa', do: 'old_tyre', to: .8, cao: .3, giay: 1.6, may: 1, noi: [['khoa', 'Dây cu-roa đây, vừa khít luôn! Ai để sẵn trước miếu vậy trời?']] }], bao: 'Đủ đồ rồi, chạy về xe!', don: 1 },
    { id: 've', kieu: 'den', b: 'Mang đồ về xe 47', toi: [...P(-2, -7), 5], moc: [...P(-1.5, -4)], no: 1 },
    { id: 'sua', kieu: 'cu', giay: 60, tam: [...P(0, -9), 15], b: 'Giữ xe cho Khoa sửa máy', ram: 1, noi: () => [['khoa', 'Cho tôi một phút! Đừng để con nào lại gần cái đầu xe!']],
      noiMoc: () => [[.75, [['minh', 'Đông quá! Chúng leo từ dưới vực lên kìa!']]], [.3, [['khoa', 'Dây vô rồi! Còn siết ốc nữa thôi!'], ['nam', 'Ba ơi, phụ con một tay đi mà!']]], [.1, [['khoa', 'Nổ đi, nổ đi! Lên xe hết!']]]],
      tru: { luc: .55, ...{ x: P(1, -30)[0], z: -30 }, loai: 'bv:den', mau: 5, to: 1.24, ten: 'Vệ sĩ đầu đàn!', loi: [[.4, 'minh', 'Cái bóng kia… đâu phải tảng đá!'], [2.2, 'nam', 'Tản ra! Đừng đứng trước mặt nó!']] }, bao: 'Máy nổ rồi, lên xe!' },
    { id: 'len', kieu: 'den', cuoi: 1, b: 'Lên xe 47!', toi: [...P(-1.6, -3.4), 2.6], moc: P(-1.5, -2.6) },
  ],
  ket: (t, tre, ve) => [
    { d: 9, a: [cx(-8) - 1.2, 1.5, -8.4], b: [cx(-8) - .7, 1.5, -8], na: [cx(-5) - 1.1, 1.5, -4.6], nb: [cx(-5) - 1.1, 1.52, -4.6], fov: 34, dat: [[...P(-1.1, -4.6), .1], [...P(-2.6, -3.8), .3], [...P(.5, -3.9), -.2], [...P(-3.4, -4.4), .4]], loi: [[.5, 'khoa', 'Nghe chưa? Nổ giòn chưa! Tôi nói rồi mà!'], [3.5, 'nam', 'Ba nói đúng. Nó chỉ nghe người nói nhẹ thôi.'], [6.6, 'han', 'Khách sạn ngay trên đỉnh đèo. Mười hai người của tôi ở đó.']] },
    { d: 10, a: [cx(-20), 3, -21], b: [cx(-26), 6, -30], na: [cx(-4), 1.4, 0], nb: [cx(-4), 1.6, 0], fov: 42, loi: ve >= 5 ? [[.6, 'ba', 'Về tới nhà thì bấm còi hai tiếng, ba nghe là ba biết.'], [5, null, 'Nam bấm còi hai tiếng. Chưa tới nhà, nhưng vẫn bấm.']] : [[.6, null, 'Sương còn dày, nhưng đèn xe đã sáng.'], [4.2, null, 'Trong máy hát, cuộn băng đứt vẫn chạy, chỗ nghe được, chỗ không.']] },
  ],
  thang: ['Xe 47 lại lăn bánh', 'Hết màn 2. Trên đỉnh đèo, khách sạn vẫn còn một ô cửa sáng đèn.'], thua: 'Sương nuốt mất tiếng súng. Đi sát vách đá, dụ chúng vào chỗ hẹp, và nhớ giữ bom dụ cho lúc Khoa sửa xe.',
  dung(K) {
    const { luoi, solid, hop, B, C, prop, put, part, prim, rr, R, crate, phuy, xeKhach, lamps, alleys, dungDuoc, THREE } = K, Z = u => 14 - u * 152;
    // nền: đường nhựa, lề đất, vách đá, rừng trên cao, sườn vực
    luoi('asphalt_04', 4, 100, (u, v) => { const z = Z(v), x = cx(z) + (u - .5) * 7.4; return [x, 0, z, x, z]; }, { c: 0xb9bdba, s: 4 });
    luoi('brown_mud_leaves_01', 10, 100, (u, v) => { const z = Z(v), a = cx(z) - TR_(z) - 4.5, b = cx(z) + PH(z) + .7, x = a + (b - a) * u; return [x, -.035 + .05 * (Math.abs(x - cx(z)) > 4.2 ? nhieu(x, z) : 0), z, x, z]; }, { s: 2.6 });
    luoi('rock_face', 110, 9, (u, v) => { const z = Z(u), h = v * 10.5, x = cx(z) - TR_(z) - .5 - v * v * 3.2 - 1.9 * nhieu(z * .33, h * .4) - .8 * nhieu(z * 1.1, h * 1.2 + 9) + .5; return [x, h - .1, z, z + nhieu(z, h), h]; }, { s: 5, c: K.THAP ? 0xa9c4d4 : 0x8a9aa2 });
    luoi('forest_leaves_02', 40, 6, (u, v) => { const z = Z(u), x = cx(z) - TR_(z) - 4.2 - v * 34; return [x, 10.1 + v * 13 + 2 * nhieu(z * .1, v * 5), z, x, z]; }, { s: 4 });
    luoi('forest_leaves_02', 60, 9, (u, v) => { const z = Z(u), x = cx(z) + PH(z) + .55 + v * 46; return [x, -.02 - (v ** .72) * 34 + 2.4 * nhieu(z * .15, v * 9) * Math.min(1, v * 4), z, x, z]; }, { s: 4 });
    for (let z = 12; z > -128; z -= 2) { solid(cx(z) - TR_(z) - 2.1, z, 3.6, 2.05, 9); solid(cx(z) + PH(z) + 2.2, z, 3.6, 2.05, 1.12); }
    // lan can, cọc phản quang, vạch sơn
    for (let z = 11; z > -127; z -= 3) { const a = cx(z) + PH(z), b = cx(z - 3) + PH(z - 3), ry = Math.atan2(a - b, 3), L = Math.hypot(a - b, 3) + .06, mat = nhieu(z, 5) < .13; if (!mat) { for (const y of [.62, .8]) put('metal', part(prim.box, 0x596064, [(a + b) / 2, y, z - 1.5], [y > .7 ? .0 : 0, ry, 0], [.05, .13, L])); put('metal', part(prim.box, 0x4a5054, [(a + b) / 2 - .03, .71, z - 1.5], [0, ry, 0], [.03, .1, L])); } B('metal', 0x6e726e, a + .08, .4, z, .1, .85, .12); B('props', 0xffb26a, a - .01, .8, z, .02, .07, .07); }
    for (let z = 8; z > -126; z -= 4.6) if (nhieu(z, 2) > .15) put('paint', part(prim.box, 0xb39a45, [cx(z), .006, z], [0, Math.atan2(cx(z) - cx(z - 2), 2), 0], [.13, .012, 2.1])); for (const s of [-1, 1]) for (let z = 10; z > -126; z -= 3) put('paint', part(prim.box, 0xa9aaa3, [cx(z - 1.5) + s * 3.35, .005, z - 1.5], [0, Math.atan2(cx(z) - cx(z - 3), 3), 0], [.1, .01, 3.05]));
    // xe 47 chết máy, hai đầu đường bị chặn
    const bx = cx(1) + .7; xeKhach(bx, 2.6, Math.PI, true); lamps.push({ x: bx, y: 1.5, z: -5.5, c: 0xffefc4, i: 95, r: 22, main: 1 }); for (const x of [-3, -1.2, .6, 2.4]) prop('concrete_road_barrier_02', cx(9) + x, 0, 9.4, 0, 1); solid(cx(9), 9.8, 24, 1, 3);
    for (let i = 0; i < 26; i++) { const x = cx(-126) + rr(-11, 7), s = rr(1.2, 2.9); prop(['boulder_01', 'namaqualand_boulder_02'][i % 2], x, rr(-.3, 1.6) * (i % 3 ? .4 : 1), -126.5 - rr(0, 4.5), R() * 6, s); } solid(cx(-126), -128, 34, 3.4, 4);
    // đá, cây, dương xỉ dọc đường
    for (let z = 5; z > -124; z -= 1.25) { const l = cx(z) - TR_(z) + rr(.1, .7), r = cx(z) + PH(z) - rr(.3, .8); prop(R() < .55 ? 'fern_02' : 'grass_medium_01', l, 0, z, R() * 6, rr(1.6, 3.2)); if (R() < .8) prop('grass_medium_01', r, 0, z + .5, R() * 6, rr(1.6, 2.8)); if (R() < .16) prop('namaqualand_boulder_05', l + .1, -.05, z, R() * 6, rr(.6, 1.3)); }
    const da = (d, z, s, k = 'boulder_01') => { const [x] = P(d, z); prop(k, x, 0, z, d + z, s); solid(x, z, 1.15 * s, 1.5 * s, .85 * s); }; da(-3.9, -21, 1.3); da(3.4, -38, 1.1); da(-3.5, -44, 1.5); da(3.2, -74, 1.2); da(-1.4, -98, 1.4); da(3.7, -109, 1.3); da(-3.3, -34, 1, 'namaqualand_boulder_02');
    for (const [d, z, ry] of [[1.2, -24.5, .5], [-2.4, -69, -.4], [2, -101.5, .9]]) { const [x] = P(d, z); prop('dead_tree_trunk_02', x, .3, z, ry, 1.1); solid(x, z, 3.6, 1, .72); }
    // xe tải lật
    { const z = -56, x = cx(z) - 1.6, xa = [x, 1.25, z]; hop('rusty_corrugated_iron', ...xa, 5.6, 2.4, 2.3, { ry: .32, s: 1.6, c: 0x8d9fa8 }); const cab = new THREE.Group(); const g = [part(prim.box, 0x3d5c6b, [3.75, 1.1, 0], [0, 0, 0], [1.7, 2.1, 2.1]), part(prim.box, 0x0b1012, [4.5, 1.15, 0], [0, 0, 0], [.25, 1.5, 1.0]), part(prim.box, 0x202426, [3.6, 1.1, 1.08], [0, 0, 0], [.9, 1.3, .06]), ...[-2, -.6, 3.4].flatMap(a => [.35, 1.95].map(y => part(prim.cyl, 0x111212, [a, y, -1.28], [Math.PI / 2, 0, 0], [.47, .3, .47]))), part(prim.box, 0x2a2a28, [.8, 1.15, -1.2], [0, 0, 0], [7.4, .5, .16])]; K.place(g, 'props', x, z, .32); solid(x, z, 5.8, 3.4, 2.5); solid(x + 3.5, z - 1.1, 2, 2.2, 2.2);
      for (let i = 0; i < 7; i++) prop(i % 2 ? 'wooden_crate_02' : 'cardboard_box_01', x + rr(-3, 3.6), 0, z + rr(2.6, 4.6), R() * 6, rr(1, 1.4)); bong(K, x + 4.7, .75, z - .6, 0xffd9a0, 42, 13, .1, { main: 1 }); dungDuoc.push(['xe', x + 1, z - 2.6]); phuy(...P(4.6, -63)); }
    // chỗ ngắm mây
    { const z = -30, x = cx(z) + 7; hop('worn_tile_floor', x, .06, z, 6, .12, 11, { s: 1.6 }); for (const k of [-3, 0, 3]) { hop('weathered_planks', x + 1, .48, z + k, .5, .08, 1.9, { s: 1.2, doc: 1 }); B('props', 0x55544e, x + 1, .24, z + k - .7, .4, .44, .14); B('props', 0x55544e, x + 1, .24, z + k + .7, .4, .44, .14); solid(x + 1, z + k, .6, 1.9, .5); } C('metal', 0x50585a, x - 2.4, 2.1, z - 4.8, .05, 4.2); bong(K, x - 2.4, 4.2, z - 4.8, 0xffb566, 80, 19, .12, { main: 1 }); motor(x - .4, z + 4.4); phuy(...P(-3.8, -27.5)); }
    function motor(x, z) { K.motorbike(x, z, .5, 0x7a2a22); }
    // quán trà cô Út
    { const z = -86, x = cx(z) - 9, w = 6.4, d = 6.6; hop('weathered_planks', x, .05, z, w, .14, d, { s: 2.2 }); hop('wood_plank_wall', x - w / 2, 1.4, z, .12, 2.7, d, { s: 2.4, cung: 1 }); hop('wood_plank_wall', x, 1.4, z - d / 2, w, 2.7, .12, { s: 2.4, cung: 1 }); hop('wood_plank_wall', x - 1.9, 1.4, z + d / 2, 2.6, 2.7, .12, { s: 2.4, cung: 1 }); for (const [a, b] of [[w / 2, d / 2], [w / 2, -d / 2], [w / 2, 0]]) { hop('weathered_planks', x + a, 1.35, z + b, .16, 2.7, .16, { s: 1 }); solid(x + a, z + b, .2, .2, 2.7); }
      hop('rusty_corrugated_iron', x + .3, 2.95, z, w + 1.6, .06, d + 1.4, { rz: -.09, s: 2 }); solid(x, z, w, d, 3, 2.7); const c = K.signTex('TRÀ NÓNG', '#5a2417', '#f0d9a4'); const bg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .72), K.vl({ map: c, roughness: .7 })); bg.position.set(x + w / 2 + .78, 2.55, z); bg.rotation.y = Math.PI / 2; bg.receiveShadow = true; K.scene.add(bg);
      for (const [a, b] of [[.9, 1.6], [.9, -1.7]]) { prop('round_wooden_table_01', x + a, .12, z + b, 0, .8); solid(x + a, z + b, 1, 1, .85); for (const q of [0, 2.2, 4.1]) prop('plastic_monobloc_chair_01', x + a + Math.sin(q) * 1, .12, z + b + Math.cos(q) * 1, q, 1, 0, 0, 0x9c3b30); prop('brass_pot_01', x + a, .92, z + b, 1, .7); }
      hop('wood_plank_wall', x - 1.9, .6, z + .6, .7, 1.1, 3.2, { s: 1.5, cung: 1 }); prop('wicker_basket_01', x - 1.9, 1.16, z + 1.4, 1, 1.3); prop('brass_pot_01', x - 1.9, 1.16, z + .3, 0, 1); prop('cassette_player', x - 1.9, 1.28, z - .4, 1.2, 1.6); prop('wooden_lantern_01', x + .9, 1.78, z - 1.7 + .1, 0, .01); for (const [a, b] of [[w / 2, 2.6], [w / 2, -2.6], [0, 0]]) { C('props', 0x2a211a, x + a, 2.62, z + b, .012, .4); bong(K, x + a, 2.3, z + b, 0xff9a45, a ? 26 : 34, 12, .16, { main: !a }); } }
    // miếu cuối đường
    { const z = -119, x = cx(z) - 8.6; hop('worn_tile_floor', x, .15, z, 4.6, .3, 5, { s: 1.4, cung: 0 }); solid(x - .6, z, 3, 3.4, 3); hop('damaged_plaster', x - 1.4, 1.5, z, .2, 2.6, 3.4, { s: 2, c: 0xc98a6a }); for (const s of [-1, 1]) { hop('damaged_plaster', x - .6, 1.5, z + s * 1.6, 1.8, 2.6, .2, { s: 2, c: 0xc98a6a }); C('props', 0x7d2118, x + .7, 1.5, z + s * 1.55, .13, 2.5); }
      for (const [w, y, c] of [[4.6, 2.95, 0x5e2a1e], [3.4, 3.35, 0x6b3022], [1.5, 3.72, 0x7a3a28]]) B('wall', c, x - .4, y, z, w * .72, .32, w); for (const s of [-1, 1]) put('wall', part(prim.box, 0x5e2a1e, [x - .4, 3.2, z + s * 2.35], [s * .5, 0, 0], [3.1, .14, .8])); hop('wood_plank_wall', x - .6, .75, z, .9, .9, 2.2, { s: 1.2, c: 0xa05a44 }); prop('brass_pot_01', x - .5, 1.2, z, 0, .9); for (const s of [-.7, .7]) { C('props', 0xb8281c, x - .4, 1.32, z + s, .03, .22); bong(K, x - .4, 1.47, z + s, 0xff6a30, 14, 9, .035, { main: s > 0 }); } for (let i = 0; i < 5; i++) C('props', 0x8a5a3a, x - .48 + rr(-.05, .05), 1.6, z + rr(-.06, .06), .005, .4, [rr(-.1, .1), 0, rr(-.1, .1)]); bong(K, x + 1.2, 2.5, z, 0xff4a22, 24, 12, .14); }
    crate(...P(-4.2, -25.5)); crate(...P(-7.6, -90.5)); crate(...P(-4.1, -112)); crate(...P(-4.4, -8.5)); phuy(...P(3.9, -45)); phuy(...P(-3.9, -73.5)); phuy(...P(4.2, -98)); phuy(...P(3.4, -116)); phuy(...P(-4.4, -15)); for (const p of [P(4.3, -20), P(-4.4, -52), P(4.4, -88), P(-4, -104)]) dungDuoc.push(['gas', ...p]);
    for (const p of [P(8, -24), P(8, -37), P(-4.6, -66), P(-11, -81), P(5, -106), P(-8, -122), P(5, -50), P(4.8, -80)]) alleys.push({ x: p[0], z: p[1] });
    // rừng thông trên vách, dưới vực, và lau sậy
    const cay = []; for (let i = 0; i < (K.THAP ? 110 : 210); i++) { const z = 14 - R() * 150; if (i % 5 < 2) { const v = R() ** 1.3; cay.push([cx(z) - TR_(z) - 5 - v * 28, 9.6 + v * 11, z, rr(.8, 1.35)]); } else { const v = .1 + R() * .55; cay.push([cx(z) + PH(z) + v * 46, -(v ** .72) * 34 - .5, z, rr(1, 1.7)]); } } thong(K, cay);
    const c = []; for (let i = 0; i < 130; i++) { const z = 8 - R() * 134, t = R() < .4; c.push([t ? cx(z) - TR_(z) + rr(0, .5) : cx(z) + PH(z) + rr(.5, 1.6), t ? 0 : -.35, z, rr(.6, 1.15)]); } bui(K, c);
  },
};
