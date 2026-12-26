// Cài đặt người chơi: độ nhạy, trợ ngắm, tự bắn, rung, cỡ và vị trí nút, giọng đọc. Lưu trong máy.
const $ = s => document.querySelector(s), touch = matchMedia('(pointer:coarse)').matches;
const doc = k => { try { return JSON.parse(localStorage.getItem('cxc.' + k)); } catch { return null; } }, ghi = (k, v) => { try { localStorage.setItem('cxc.' + k, JSON.stringify(v)); } catch { /* không lưu được thì thôi */ } };
export const cd = { nhay: 1, ngam: 1, tro: 1, tuBan: false, rung: true, nut: 1, am: .5, loi: 1, diu: true, sang: 1, hinh: touch ? 'muot' : 'dep', trai: false, ...doc('caidat') };
if (!(cd.v >= 2)) { cd.v = 2; cd.tuBan = touch; } // từ bản nút mới, điện thoại tự bắn sẵn; ai không thích thì tắt trong Cài đặt
const nut = doc('nut2') || {}, huongMan = () => innerWidth < innerHeight ? 'doc' : 'ngang';
export function apNut() { // đặt lại cỡ và chỗ các nút cảm ứng theo ý người chơi
  document.documentElement.style.setProperty('--nut', cd.nut); document.body.classList.toggle('trai', !!cd.trai); const m = nut[huongMan()] || {};
  for (const b of document.querySelectorAll('#touch [data-t]')) { const p = m[b.dataset.t]; b.style.translate = p ? `${p[0] * innerWidth}px ${p[1] * innerHeight}px` : ''; }
}
export const rung = ms => { if (cd.rung && touch) try { navigator.vibrate?.(ms); } catch { /* máy không cho rung */ } };
export function khoiTao(doi) {
  const keo = (k, t, a, b, s, chi) => chi === 'touch' && !touch ? '' : `<label><span>${t}</span><input type="range" min="${a}" max="${b}" step="${s}" data-k="${k}" value="${+cd[k]}"><output></output></label>`, bat = (k, t, ta, chi) => chi === 'touch' && !touch ? '' : `<div class="hang" id="cd-${k}"><span>${t}<small>${ta}</small></span><button data-k="${k}" aria-pressed="${!!cd[k]}"></button></div>`;
  $('#caidat .than').innerHTML = keo('sang', 'Độ sáng', .6, 2, .05) + `<div class="hang"><span>Hình ảnh<small>Đổi xong game tự mở lại. Máy giật thì chọn Mượt</small></span><div class="seg">${[['muot', 'Mượt'], ['vua', 'Vừa'], ['dep', 'Đẹp']].map(h => `<button data-hinh="${h[0]}" aria-pressed="${cd.hinh === h[0]}">${h[1]}</button>`).join('')}</div></div>` + keo('nhay', 'Độ nhạy khi nhìn', .3, 2.5, .05) + keo('ngam', 'Độ nhạy khi ngắm', .3, 2, .05) + keo('tro', touch ? 'Trợ ngắm' : 'Trợ ngắm (tay cầm)', 0, 1.6, .1) + keo('am', 'Âm lượng', 0, 1, .05) + keo('loi', 'Âm lượng lời thoại', 0, 1.5, .05) + keo('nut', 'Cỡ nút', .8, 1.3, .05, 'touch')
    + bat('tuBan', 'Tự bắn', 'Tâm ngắm đè lên zombie đang lao tới thì súng tự nổ', 'touch') + bat('trai', 'Nút bắn bên trái', 'Thêm một nút bắn cho ngón cái trái', 'touch') + bat('rung', 'Rung máy', 'Rung nhẹ khi trúng đòn và né đẹp', 'touch') + bat('diu', 'Dịu mắt', 'Giảm chớp lửa súng, rung hình và nhiễu hạt')
    + (touch ? '<button id="xepnut">Xếp lại chỗ các nút</button>' : '');
  const ve = () => { for (const i of document.querySelectorAll('#caidat input')) i.nextElementSibling.textContent = Math.round(i.value * 100) + '%'; for (const b of document.querySelectorAll('#caidat .hang [data-k]')) { b.setAttribute('aria-pressed', !!cd[b.dataset.k]); b.textContent = cd[b.dataset.k] ? 'Bật' : 'Tắt'; } }, luu = () => { ghi('caidat', cd); ve(); apNut(); doi(); };
  for (const i of document.querySelectorAll('#caidat input')) i.oninput = () => { cd[i.dataset.k] = +i.value; luu(); };
  for (const b of document.querySelectorAll('#caidat [data-hinh]')) b.onclick = () => { if (cd.hinh !== b.dataset.hinh) { cd.hinh = b.dataset.hinh; ghi('caidat', cd); location.reload(); } };
  for (const b of document.querySelectorAll('#caidat .hang [data-k]')) b.onclick = () => { cd[b.dataset.k] = !cd[b.dataset.k]; luu(); };
  for (const id of ['#mocd', '#mocd2']) $(id).onclick = () => { $('#caidat').hidden = false; }; $('#dongcd').onclick = () => { $('#caidat').hidden = true; };
  if (touch) { // kéo nút tới chỗ vừa tay, lưu riêng cho dọc và ngang
    let cu, keoB = null, x0, y0, g; const T = $('#touch');
    $('#xepnut').onclick = () => { cu = [$('#hud').hidden, T.hidden]; $('#caidat').hidden = true; $('#hud').hidden = T.hidden = false; document.body.classList.add('xep'); };
    T.addEventListener('pointerdown', e => { if (!document.body.classList.contains('xep')) return; e.stopPropagation(); e.preventDefault(); const b = e.target.closest('[data-t]'); if (!b) return; keoB = b; const m = nut[huongMan()] ||= {}; g = m[b.dataset.t] || [0, 0]; x0 = e.clientX; y0 = e.clientY; const r = b.getBoundingClientRect(); keoB.gh = [-r.left, innerWidth - r.right, -r.top, innerHeight - r.bottom]; }, true);
    addEventListener('pointermove', e => { if (!keoB) return; const [a, b, c, d] = keoB.gh, dx = Math.max(a, Math.min(b, e.clientX - x0)), dy = Math.max(c, Math.min(d, e.clientY - y0)); nut[huongMan()][keoB.dataset.t] = [g[0] + dx / innerWidth, g[1] + dy / innerHeight]; apNut(); });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (keoB) { keoB = null; ghi('nut2', nut); } });
    $('#xepxong').onclick = () => { document.body.classList.remove('xep'); [$('#hud').hidden, T.hidden] = cu; $('#caidat').hidden = false; }; $('#xeplai').onclick = () => { delete nut[huongMan()]; ghi('nut2', nut); apNut(); };
  }
  addEventListener('resize', apNut); luu();
}
