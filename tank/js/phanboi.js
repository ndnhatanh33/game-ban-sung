// Bắn đồng đội: mất máu thật, cảnh báo, khiển trách; cố tình bắn tiếp thì bị coi là phản bội và chính quân mình bắn hạ.
// Chỉ xét người chơi. Bot không gây hại cho nhau. Máy giữ trận tính điểm, các máy khác nhận kết quả qua tin 'pb'.
export const PB = { trach: 1, phan: 2, cho: 3, nguoi: .02, lau: 45 }; // điểm bị khiển trách, điểm bị coi là phản bội (hạ thêm một người thì chỉ cần 0,8), giây cho dừng tay, điểm nguội mỗi giây, giây bị truy
export const luatPb = {
  laPhan(e) { return !!e?.ng && this.pb?.[e.ng]?.m === 3; },
  /* e có phải là mục tiêu của x không: quân địch, hoặc kẻ phản bội cùng phe (trừ khi ngồi chung xe) */
  thuCua(e, x) { return e.doi !== x.doi || (e !== x && this.laPhan(e) && !(x.cg && e.cg === x.cg)); },
  /* A gây hại cho quân mình: d là điểm lỗi, chet là có người chết */
  toi(A, B, d, chet) { if (!this.chu || !A?.ng || A === B || A.doi !== B.doi || this.laPhan(B) || this.truyen || this.het) return; const o = (this.pb ||= {})[A.ng] ||= { p: 0, m: 0, luc: -99, ha: 0 }; if (o.m === 3) return; if (o.m === 2) { if (this.t - o.luc < PB.cho) return; if (chet) o.ha++; }
    o.p += Math.min(1, d) + (chet ? .4 : 0); if (o.m === 2) { if (o.p >= PB.phan || (o.ha && o.p >= .8)) this.phatPb(A.ng, 3, A); } else if (o.p >= PB.trach) this.phatPb(A.ng, 2, A); else if (!o.m) this.phatPb(A.ng, 1, A); },
  phatPb(ng, m, A) { const x = { k: 'pb', ng, m, a: A?.id ?? null }; this.nhanPb(x); this.bao('gui', x); },
  nhanPb(x) { const o = (this.pb ||= {})[x.ng] ||= { p: 0, m: 0, luc: -99, ha: 0 }, cu = o.m; o.m = x.m; o.luc = this.t; if (x.m > 1) { o.p = 0; o.ha = 0; } if (!x.m) o.p = 0; if (x.m > 0) this.bao('pb', this.ai(x.a), x.m); else if (cu === 3) this.bao('pb', this.ai(x.a), 0); },
  buocPb(dt) { if (!this.chu || !this.pb) return; for (const ng in this.pb) { const o = this.pb[ng]; if (o.m === 3) { /* bị hạ hoặc trốn thoát đủ lâu thì xóa tội */ const l = this.linh.find(q => q.ng === ng), t = this.xe.find(q => q.ng === ng), A = l && !l.xe ? l : t || l; if (!A?.song || this.t - o.luc > PB.lau) this.phatPb(ng, 0, A); } else if (o.m || o.p) { o.p = Math.max(0, o.p - PB.nguoi * dt); if (!o.p && this.t - o.luc > 40) { o.m = 0; o.ha = 0; } } } },
};
