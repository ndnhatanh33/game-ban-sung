// Nơi lưu: localStorage; nếu trình duyệt chặn thì giữ tạm trong window.name, còn sống qua lần nạp lại trang để đổi màn được
let o = null; try { localStorage.setItem('cxc.thu', '1'); localStorage.removeItem('cxc.thu'); } catch { try { o = JSON.parse(window.name); } catch { /* chưa có gì */ } if (!o || typeof o !== 'object' || !o.cxc) o = { cxc: 1 }; }
export const tam = !!o; // true: chỉ nhớ trong thẻ này
export const doc = k => { if (o) return o[k] ?? null; try { return localStorage.getItem('cxc.' + k); } catch { return null; } };
export const ghi = (k, v) => { if (o) { if (v === null) delete o[k]; else o[k] = String(v); window.name = JSON.stringify(o); return; } try { v === null ? localStorage.removeItem('cxc.' + k) : localStorage.setItem('cxc.' + k, v); } catch { /* hết chỗ thì thôi */ } };
