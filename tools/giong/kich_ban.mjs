// In ra mọi câu cần lồng tiếng: [gói, người, câu, sắc thái]. Dùng: node kich_ban.mjs <thư mục js> > loi.json
import fs from 'fs'; import os from 'os'; import path from 'path';
const A = process.argv[2], T = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-')); for (const f of ['truyen', 'bay']) fs.writeFileSync(`${T}/${f}.mjs`, fs.readFileSync(`${A}/${f}.js`, 'utf8'));
const TR = await import(T + '/truyen.mjs'), { NHAC } = await import(T + '/bay.mjs'), ten = () => '', o = new Map(), them = (g, w, c, s) => { const k = `${w || ''}|${c}`; if (!o.has(k)) o.set(k, [g, w || '', c, s]); };
const phim = (g, ds, s) => ds.forEach(c => (c.loi || []).forEach(l => them(g, l[1], l[2], s(l[1], l[2]))));
phim('mo', TR.MO_DAU(ten), (w, c) => w ? 'gap' : 'ke'); const buon = (w, c) => w === 'hd' || !w ? 'ke' : c === 'Ba…' ? 'nghen' : w === 'ba' || w === 'nam' ? 'buon' : 'tram';
for (const [t, v] of [[0, 0], [1, 6], [0, 3]]) phim('man', TR.KET(ten, t, v), buon);
const la = /^(Đừng! Ba|Chạy rồi|Ba! Ba ơi|Chúng bu|Cổng sắp|Ba khoá)/, no = c => la.test(c) ? 'la' : /Ba không tắt|Khoan\. Quán/.test(c) ? 'thuong' : /^Suỵt|^Tắt đèn|Nồi nước/.test(c) ? 'thi' : 'gap';
for (const [, ds] of TR.DOC_DUONG(ten)) for (const [w, c] of ds) them('man', w, c, no(c)); for (const [w, c] of TR.MAY_PHAT(ten)) them('man', w, c, 'gap'); for (const [, ds] of TR.CAM_CU(ten)) for (const [w, c] of ds) them('man', w, c, no(c)); for (const [w, c] of TR.CONG_MO(ten)) them('man', w, c, 'la');
for (const v of TR.VE) them('man', v[4], v[1], v[4] === 'nam' ? 'buon' : 'thuong'); for (const k in TR.RIENG) them('man', ...TR.RIENG[k], { mu: 'la', len: 'thi', samno: 'la', loa2: 'la', tre: 'la' }[k] || 'thuong');
const BON = ['nam', 'han', 'khoa', 'minh'], HOK = { guc: 'dau', cuu: 'la', don: 'la', dot: 'la', nap: 'la', to: 'la', bom: 'la', theo: 'la', on: 'gap', bang: 'gap' };
for (const w of BON) { for (const k in TR.HO) for (const c of TR.HO[k]) them('man', w, c, HOK[k] || 'gap'); for (const k in NHAC) them('man', w, NHAC[k][1], /^ong:la/.test(k) ? 'thi' : 'la'); }
fs.rmSync(T, { recursive: true }); console.log(JSON.stringify([...o.values()], null, 0));
