// Lồng tiếng: gói mp3 (câu chung, rồi câu của từng màn) tải nền sau khi vào màn hình chính. Khoá là "người|câu".
const D = 'assets/giong/', goi = {}, da = {}; let doDai = {}, dang = null;
fetch(D + 'dai.json').then(r => r.json()).then(j => { doDai = j; }).catch(() => {});
export const dai = (who, text) => doDai[`${who || ''}|${text}`] || 0;
export async function taiGiong(man = 1) { for (const f of ['chung', ...(man === 1 ? ['mo', 'man'] : ['m' + man])]) try { Object.assign(goi, await (await fetch(D + f + '.json')).json()); } catch (e) { console.warn('Không tải được lời thoại', f, e); } }
export function im(s) { if (dang) { try { dang.stop(); } catch { /* đã hết */ } dang = null; } s.nhuong(false); }
export async function phat(s, who, text) {
  im(s); const k = `${who || ''}|${text}`; if (!s.c || !goi[k]) return; const lan = phat.lan = (phat.lan || 0) + 1;
  try { const b = da[k] ||= await s.c.decodeAudioData(Uint8Array.from(atob(goi[k]), c => c.charCodeAt(0)).buffer); if (lan !== phat.lan) return; const n = s.c.createBufferSource(); n.buffer = b; n.connect(s.gv); n.start(); dang = n; s.nhuong(true); n.onended = () => { if (dang === n) { dang = null; s.nhuong(false); } }; phat.dem = (phat.dem || 0) + 1; } catch { delete da[k]; }
}
