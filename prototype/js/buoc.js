// Bước chân: đường cong hông, gối, cổ chân lấy theo dáng đi và chạy của người. Pha 0 là lúc gót chạm đất.
// Độ cao hông tính ngược từ chân trụ nên bàn chân không trượt, không lún.
const TAU = Math.PI * 2, R = Math.PI / 180, g = (p, m, w) => { let d = Math.abs(p - m); d = Math.min(d, 1 - d); return Math.exp(-d * d / (2 * w * w)); }, tr = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const hong = (p, r) => tr(9 + 22 * Math.cos(TAU * (p - .93)), 22 + 36 * Math.cos(TAU * (p - .84)), r);
const goi = (p, r) => tr(5 + 13 * g(p, .13, .06) + 55 * g(p, .72, .085), 16 + 24 * g(p, .15, .08) + 84 * g(p, .66, .115), r);
const ban = (p, r) => tr(16 * g(p, 0, .04) - 52 * g(p, .63, .07) + 10 * g(p, .9, .06), 6 * g(p, 0, .05) - 62 * g(p, .5, .1) - 20 * g(p, .7, .1), r); // góc bàn chân so với mặt đất
const sai = v => .62 + .5 * v; // độ dài một chu kỳ hai bước, mét
export function buoc(m, v, dt, o = {}) {
  const S = m.S ||= { ph: Math.random(), v: 0, qx: 0, lui: 1, cao: m.hy, ng: 0, vt: 0, gt: 0 }, kd = k => 1 - Math.exp(-k * dt); S.v += (v - S.v) * kd(11); const sp = S.v, cui0 = o.cui || 0, nen = o.nen || 0, len = o.tren || 0, roi = o.roi || 0, cui = Math.min(1.1, cui0 + nen * .62), run = ss(2.3, 4.6, sp) * (1 - cui * .6);
  // hướng đi so với hướng nhìn: hông xoay theo hướng đi, đi lùi thì đảo pha
  let q = 0, lui = 1; if (sp > .3 && o.lx !== undefined) { const f = o.lz, s = o.lx; lui = f < -.25 ? -1 : 1; q = Math.atan2(-s * lui, Math.max(.35, Math.abs(f))); q = Math.max(-1, Math.min(1, q * .85)); }
  S.qx += (q - S.qx) * kd(9); S.lui += (lui - S.lui) * kd(12); S.ph = (S.ph + dt * sp / sai(sp) * S.lui + 1) % 1;
  const xq = o.xoay || 0; S.vt += (Math.min(1, Math.abs(xq) / 3) * (sp < .4 ? 1 : 0) - S.vt) * kd(8); if (S.vt > .05) S.ph = (S.ph + dt * S.vt * 1.3) % 1; // xoay tại chỗ thì nhấc chân
  const a = Math.max(ss(0, 1.3, sp) * (sp < 1.6 ? .62 + .24 * sp : 1), S.vt * .3), L = o.lech || 0; let y = -9, d2 = 0; const quy = cui0 * (1 - Math.min(1, a * 1.6)) * (1 - len), khom = cui * (1 - quy); // quỳ một gối khi ngồi yên, khom người khi vừa ngồi vừa đi
  for (const [l, off, k] of [[m.L, 0, -1], [m.R, .5, 1]]) {
    let p = (S.ph + off) % 1; const que = L * k > 0 ? Math.abs(L) : 0; if (que) p = (p + .05 * Math.sin(TAU * p) + 1) % 1; // chân què: bước ngắn, kéo lê
    const am = a * (1 - que * .55), tr_ = l === m.L; let th = hong(p, run) * am + khom * 60 + (1 - a) * 1.5, kn = goi(p, run) * am * (1 - que * .6) + khom * 94 + 3, ft = ban(p, run) * am * (que ? .5 : 1) - que * 16 * g(p, .75, .16) * a - khom * a * 8;
    if (quy > .001) { th = tr(th, tr_ ? 84 : -4, quy); kn = tr(kn, tr_ ? 88 : 96, quy); ft = tr(ft, tr_ ? 0 : -58, quy); } // chân trái chống, gối phải sát đất
    if (len > .001) { const dau = o.truoc === (tr_ ? 1 : 0), da = Math.min(1, a), T1 = tr(dau ? 44 + 26 * da : 30 - 44 * da, dau ? 34 : 14 - 8 * da, roi), K1 = tr(dau ? 78 : 66 - 6 * da, dau ? 34 : 26, roi); th = tr(th, T1 + cui0 * 34, len); kn = tr(kn, K1 + cui0 * 40, len); ft = tr(ft, tr(-38, -14, roi), len); } // đạp đất, co chân trước, rồi duỗi ra đón đất
    l.th.rotation.set(th * R, 0, k * (.02 + (1 - a) * .035 + khom * .1 + quy * .06)); l.sn.rotation.set(-kn * R, 0, 0); const gc = (kn - th + ft) * R; if (l.ft) l.ft.rotation.set(Math.max(-.95, Math.min(.75, gc)), l === m.L ? .1 : -.1, 0);
    const t = th * R, n = t - kn * R, fw = l.ft ? n + Math.max(-.95, Math.min(.75, gc)) : n, A = m.dai[0], B = m.dai[1], H = m.dai[2]; const co = A * Math.cos(t) + B * Math.cos(n), got = co + H * Math.cos(fw) - .05 * Math.sin(fw), mui = co + H * Math.cos(fw) - .15 * Math.sin(fw); y = Math.max(y, got, mui, A * Math.cos(t) + .055); if (p < .6) d2 = k * Math.sin(p / .6 * Math.PI);
  }
  const bay = run * .055 * Math.max(0, Math.sin(TAU * (2 * S.ph + .02))), cao = y + bay; S.cao += ((len ? tr(cao, m.hy - .05 - cui0 * .3, len) : cao) - S.cao) * kd(sp > .2 || cui || len ? 26 : 12); m.hips.position.y = S.cao;
  S.gt += (d2 * a - S.gt) * kd(14); const xo = Math.cos(TAU * S.ph) * a * tr(.09, .16, run); // chuyển trọng tâm sang chân trụ, xoay chậu
  m.hips.position.x = S.gt * tr(.022, .012, run) * (1 + Math.abs(L)); m.hips.rotation.set(-run * .05, S.qx + xo, -S.gt * .045 - L * Math.max(0, Math.sin(TAU * S.ph)) * .07);
  S.run = run; S.quy = quy; S.a = a * (1 - len); S.xo = xo; return S;
}
