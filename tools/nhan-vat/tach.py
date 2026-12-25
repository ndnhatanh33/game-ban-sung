"""Tách một người trong ảnh cảnh, nắn về thế chữ A chính diện rồi ghi <tên>_f.png, _b.png, _m.png và mốc cho tu_anh.py.
Dùng: python3 tach.py <thư mục ra> <tên>... ; mốc nguồn khai trong nguoi.py"""
import sys, json, numpy as np, cv2
from PIL import Image
from nguoi import P, SRC
OUT = sys.argv[1]; Wd, Hh, CX = 1728, 2304, 864
T0 = dict(neck=455, hip=(768, 1225), sh=(668, 560), el=(470, 805), wr=(300, 1042), tip=(246, 1262), kn=(708, 1650), an=(682, 2075), toe=(640, 2215))
yy, xx = np.mgrid[0:Hh, 0:Wd].astype(np.float32)
def seg(p, a, b):  # khoảng cách và vị trí dọc theo đoạn ab
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d @ d); tc = np.clip(t, 0, 1); return np.hypot(p[0] - a[0] - tc * d[0], p[1] - a[1] - tc * d[1]), tc
def caps(p, pts, r): return np.minimum.reduce([(lambda d, t: d / (r[i] + (r[i + 1] - r[i]) * t))(*seg(p, pts[i], pts[i + 1])) for i in range(len(pts) - 1)])
def build(n):
    o = P[n]; src = cv2.cvtColor(np.array(Image.open(SRC[o['src']]).convert('RGB')), cv2.COLOR_RGB2BGR); x0, y0, x1, y1 = o['box']; src = va(src, o.get('va')); S = src[y0:y1, x0:x1]; off = np.array([x0, y0]); k = o['k']; T = {**T0, **o.get('T', {})}
    sy, sx = np.mgrid[y0:y1, x0:x1].astype(np.float32); R = np.array(o['rows'], float); f = lambda v, c: np.interp(v, R[:, 0], R[:, c])
    # ---- tách nền: vùng chắc chắn quanh xương, phần còn lại để GrabCut quyết ----
    lim = [(o['arm' + s], o['ra']) for s in 'LR' if 'arm' + s in o] + [(o['leg' + s], o['rl']) for s in 'LR' if 'leg' + s in o]; inn = np.zeros(S.shape[:2], bool); al = inn.copy()
    for pts, r in lim: d = caps((sx, sy), pts, r); inn |= caps((sx, sy), pts[:3], r[:3]) < .5; inn |= caps((sx, sy), [pts[2], (np.array(pts[2]) + pts[3]) / 2], [r[2] * .4] * 2) < 1; inn |= caps((sx, sy), pts[2:], [r[2] * .45, r[3] * .22]) < 1; al |= d < o.get('noi', 1.22) - (.2 if n == 'han' and r is o['ra'] else 0)
    tl, tr = f(sy, 1), f(sy, 2); ins = (sy > R[0, 0]) & (sy < R[-1, 0]); inn |= ins & (sx > tl + 8) & (sx < tr - 8); al |= (sy > R[0, 0] - 30) & (sy < R[-1, 0] + 12) & (sx > tl - 14) & (sx < tr + 14)
    hx, hy, hw, hh_ = o['dau']; e = ((sx - hx) / hw) ** 2 + ((sy - hy) / hh_) ** 2; inn |= e < .55; al |= e < 1.15
    nk = o['neck']; al |= caps((sx, sy), [o['chin'], nk], (o['co'], o['co'] * 1.3)) < 1; inn |= caps((sx, sy), [o['chin'], nk], (o['co'], o['co'])) < .6
    g = np.where(inn, 1, np.where(al, 3, 0)).astype(np.uint8); cv2.grabCut(S, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK); M = (g & 1).astype(np.uint8); M = cv2.morphologyEx(M, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); M = cv2.morphologyEx(M, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    # ---- phép biến đổi ngược: điểm trên khung chữ A -> điểm trong ảnh nguồn ----
    maps, ws = [], []
    vh = T['neck'], T['hip'][1]; vs = np.interp(yy, [vh[0], T['sh'][1], vh[1]], [nk[1], o['shy'], o['hipy']]) + np.where(yy > vh[1], (yy - vh[1]) / k, 0) + np.where(yy < vh[0], (yy - vh[0]) / k, 0); kx = o.get('kx', k)
    maps.append((f(vs, 1) / 2 + f(vs, 2) / 2 + (xx - CX) / kx, vs)); d, _ = seg((xx, yy), (CX, T['sh'][1] + 70), (CX, vh[1] - 40)); ws.append(d / (k * (R[:, 2] - R[:, 1]).mean() * .36))
    def limb(a, b, p, q, w, r):  # khúc xương đích ab, nguồn pq
        a, b, p, q = [np.array(v, float) for v in (a, b, p, q)]; L, l = np.linalg.norm(b - a), np.linalg.norm(q - p); u, v = (b - a) / L, (q - p) / l; al_ = ((xx - a[0]) * u[0] + (yy - a[1]) * u[1]); pe = (-(xx - a[0]) * u[1] + (yy - a[1]) * u[0]) / k * o.get('kl', 1); al_ = al_ * l / L; al_ = np.where(al_ < 0, al_ * L / l / k, np.where(al_ > l, l + (al_ - l) * L / l / k, al_))
        maps.append((p[0] + v[0] * al_ - v[1] * pe, p[1] + v[1] * al_ + v[0] * pe)); dd, _ = seg((xx, yy), a, b); ws.append(dd / (r * k))
    mir = lambda p, s: p if s == 'L' else (2 * CX - p[0], p[1]); cap = np.full((Hh, Wd), 9.)
    for s in 'LR':
        for nm, js, rr in (('arm', ('sh', 'el', 'wr', 'tip'), o['ra']), ('leg', ('hip', 'kn', 'an', 'toe'), o['rl'])):
            if nm + s not in o: continue
            tp = [mir(T[j], s) for j in js]; sp = o[nm + s]
            for i in range(3): limb(tp[i], tp[i + 1], sp[i], sp[i + 1], None, rr[i] * .8)
            cap = np.minimum(cap, caps((xx, yy), tp, [q * k * 1.3 for q in rr]))
    # đầu
    eL, eR = np.array(o['eye'], float); em = (eL + eR) / 2 if 'mid' not in o else np.array([o['mid'][1][0], (eL[1] + eR[1]) / 2]); an = np.arctan2(*(eR - eL)[::-1]) if 'mid' not in o else 0; kh = o.get('kh', k); ey = o.get('ey', 262); c_, s_ = np.cos(an), np.sin(an); X_, Y_ = (xx - CX) / kh, (yy - ey) / kh
    if 'mid' in o:  # mặt quay nghiêng: lấy nửa mặt gần ống kính, soi gương quanh sống mũi
        m = np.array(o['mid'], float); ys = em[1] + Y_; c0 = np.interp(ys, m[:, 1], m[:, 0]); ax = np.abs(X_ * kh); ds = np.interp(ax, *np.array(o['nua'], float).T) * np.interp(ys, *np.array(o['dinh'], float).T); maps.append((c0 + o['gan'] * ds, ys))
    else: maps.append((em[0] + X_ * c_ - Y_ * s_, em[1] + X_ * s_ + Y_ * c_))
    ct = ey + (o['chin'][1] - em[1]) * kh; d, _ = seg((xx, yy), (CX, ey - 80), (CX, ct - 50)); ws.append(d / (hw * kh * .55))
    w = np.stack([1 / (np.maximum(q, 0) + .12) ** 7 for q in ws]); w /= w.sum(0); mx = sum(a * b[0] for a, b in zip(w, maps)); my = sum(a * b[1] for a, b in zip(w, maps))
    mx, my = cv2.GaussianBlur(mx, (0, 0), 6).astype(np.float32) - x0, cv2.GaussianBlur(my, (0, 0), 6).astype(np.float32) - y0
    col = cv2.remap(S, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); mk = cv2.remap(cv2.GaussianBlur(M * 255., (0, 0), .8).astype(np.float32), mx, my, cv2.INTER_LINEAR, borderValue=0) / 255
    vv = vs; tw = (np.interp(vv, R[:, 0], R[:, 2] - R[:, 1]) / 2 + 6) * kx; ct_ = (np.abs(xx - CX) < tw) & (yy > np.interp(np.abs(xx - CX), [o['co'] * k, CX - T['sh'][0] + 40], [T['neck'] - 15, T['sh'][1] - o.get('vai', 75)])) & (yy < T['hip'][1] + o.get('vay', 110)); hd = ((xx - CX) / (hw * kh * 1.15)) ** 2 + ((yy - (ey + (hy - em[1]) * kh)) / (hh_ * kh * 1.1)) ** 2 < 1; hd &= (yy < ct - o.get('hamy', 40)) | (np.abs(xx - CX) < o.get('ham', 74)); nc = (np.abs(xx - CX) < o['co'] * kh * 1.05) & (yy > ct - 60) & (yy < T['neck'] + 60)
    if 'mid' in o:
        hx_, hy_ = (maps[-1][0] - x0).astype(np.float32), (maps[-1][1] - y0).astype(np.float32); ch_ = cv2.remap(S, hx_, hy_, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); mh = cv2.remap(M.astype(np.float32), hx_, hy_, cv2.INTER_LINEAR)
        rw = np.interp(yy, *np.array(o['dang'], float).T); a0 = np.clip((rw - np.abs(xx - CX)) / 5 + .5, 0, 1); a_ = a0 * np.clip((ct + 4 - yy) / 8, 0, 1); col = col * (1 - a_[..., None]) + ch_ * a_[..., None]; mk = np.where(yy < ct + 4, a0, mk); hb = np.median(src[int(o['toc'][1]):int(o['toc'][3]), int(o['toc'][0]):int(o['toc'][2])].reshape(-1, 3), 0); q_ = (cv2.GaussianBlur((mh < .6).astype(np.float32), (0, 0), 3) * (yy < ey + 60) * 1.6).clip(0, 1)[..., None]; col = col * (1 - q_) + hb * q_
    mk = mk * (yy < 2226) * (ct_ | hd | nc | (cap < 1))
    # ---- chọn bên: tay chân bị che lấy từ bên kia ----
    fl = lambda a: a[:, ::-1]; ap = np.clip((np.abs(xx - CX) - (CX - T['sh'][0]) * o.get('ga', .8)) / 40 + .5, 0, 1) * (yy < T['hip'][1] + 60) * (yy > T['neck'] - 10); lg = np.clip((yy - T['hip'][1] + 40) / 80, 0, 1); lf = np.clip((CX - xx) / 16 + .5, 0, 1)
    use = np.zeros((Hh, Wd), np.float32)
    for q, a_ in ((o['tay'], ap), (o['chan'], lg)): use = np.maximum(use, a_ * (lf if q == 'R' else 1 - lf)) if q else use
    use = np.where((yy > T['hip'][1] - 40) & (np.abs(xx - CX) > CX - T['wr'][0] - 130) & (yy < T['tip'][1] + 90), (lf if o['tay'] == 'R' else 1 - lf), use)
    if 'than' in o: a_, b_ = o['than']; use = np.maximum(use, np.clip((xx - CX - 30) / 24 + .5, 0, 1) * np.clip((vs - a_) * k / 40, 0, 1) * (yy < T['hip'][1] + 60) * (np.abs(xx - CX) < 280))
    u3 = use[..., None]; col = col * (1 - u3) + fl(col) * u3; mk = mk * (1 - use) + fl(mk) * use
    # bàn tay mượn của người khác khi bị che khuất
    if 'muon' in o:
        q, fr = o['muon']; b, bm = MASKS(q)
        for s in 'LR': j = [mir(T[x], s) for x in ('el', 'wr', 'tip')]; a = np.array(j[0]) + (np.array(j[1]) - j[0]) * fr; d, t = seg((xx, yy), a, j[2]); u = np.array(j[2]) - a; al_ = ((xx - a[0]) * u[0] + (yy - a[1]) * u[1]) / np.linalg.norm(u); z = (np.clip(al_ / 8, 0, 1) * (np.hypot(xx - a[0], yy - a[1]) < 420) * (np.abs(xx - CX) > 300)); mk = mk * (1 - z) + bm * z; z = z[..., None]; col = col * (1 - z) + b * z
    m8 = (mk > .5).astype(np.uint8); nl, lb, st, _ = cv2.connectedComponentsWithStats(m8); m8 = (lb == 1 + np.argmax(st[1:, 4])).astype(np.uint8); nl, lb, st, _ = cv2.connectedComponentsWithStats(1 - m8)
    for i in range(1, nl):
        if st[i, 4] < 2500: m8[lb == i] = 1
    m8 = (cv2.GaussianBlur(m8 * 255., (0, 0), 5) > 127).astype(np.uint8); F_ = np.where(m8[..., None] > 0, col, 215).clip(0, 255).astype(np.uint8)
    # ---- mặt sau: tóc thay cho mặt, vải thân lấy từ dải bên hông ----
    B = col.copy(); hs = np.array(o['toc'], float)  # ô tóc trong ảnh nguồn (x0,y0,x1,y1)
    pt = src[int(hs[1]):int(hs[3]), int(hs[0]):int(hs[2])].reshape(-1, 3).astype(float); base = np.median(pt, 0); rg = np.random.default_rng(3); amp = o.get('soi', .34)
    st1 = cv2.GaussianBlur(rg.normal(size=(900, 900)).astype(np.float32), (0, 0), sigmaX=1.6, sigmaY=50); st2 = cv2.GaussianBlur(rg.normal(size=(900, 900)).astype(np.float32), (0, 0), sigmaX=9, sigmaY=70); st_ = (st1 / st1.std() + st2 / st2.std()) * .5; tile = base * (1 + amp * st_[..., None]).clip(.35, 2.2); hz = B[0:900, 414:1314]; nap = ct + o.get('gay', 0); z = np.clip((nap - yy[0:900, 414:1314]) / 30, 0, 1)[..., None]; B[0:900, 414:1314] = hz * (1 - z) + tile * z
    skin = np.median(col[int(ct - 25):int(ct - 5), CX - 25:CX + 25].reshape(-1, 3), 0); z = (np.clip((yy - nap) / 30, 0, 1) * np.clip((T['neck'] + 12 - yy) / 14, 0, 1))[..., None]; nk_ = B[..., :] * .4 + skin * .5; B = B * (1 - z) + nk_ * z
    if o.get('lung', 1):
        h_ = tw * .94; a = np.abs(xx - CX) / h_; lo, hi = o.get('dai', (.5, .92)); tt = np.abs(((a * h_ / ((hi - lo) * h_)) % 2) - 1); xs = CX + o.get('ben', 1) * (lo + (hi - lo) * tt) * h_; b = cv2.remap(col.astype(np.float32), xs.astype(np.float32), np.maximum(yy, T['neck'] + o.get('lungy', 60)), cv2.INTER_LINEAR); b = cv2.GaussianBlur(b, (0, 0), sigmaX=150, sigmaY=10) + .5 * (b - cv2.GaussianBlur(b, (0, 0), 16)) + (cv2.GaussianBlur(rg.normal(size=(Hh, Wd)).astype(np.float32), (0, 0), sigmaX=9, sigmaY=34) * 160)[..., None]; z = (np.clip((1 - a) * 8, 0, 1) * np.clip((yy - T['neck'] - 5) / 12, 0, 1) * np.clip((T['hip'][1] - 60 - yy) / 40, 0, 1))[..., None]; B = B * (1 - z) + b * z
    B_ = np.where(m8[..., None] > 0, B, 215).clip(0, 255).astype(np.uint8)[:, ::-1]
    cv2.imwrite(f'{OUT}/{n}_f.png', F_); cv2.imwrite(f'{OUT}/{n}_b.png', B_); cv2.imwrite(f'{OUT}/{n}_m.png', m8 * 255)
    def fw(p):  # điểm nguồn trên mặt -> khung chữ A
        if 'mid' in o: q = p[1]; c0 = np.interp(q, np.array(o['mid'])[:, 1], np.array(o['mid'])[:, 0]); t = np.array(o['nua'], float).T; return [float(CX - np.sign(1) * np.interp(abs(p[0] - c0), t[1], t[0])), float(ey + (q - em[1]) * kh)]
        d = np.array(p, float) - em; return [float(CX + (d[0] * c_ + d[1] * s_) * kh), float(ey + (-d[0] * s_ + d[1] * c_) * kh)]
    L = {j: [fw(p) for p in o[j]] for j in ('eye', 'wing', 'mouth', 'lip')}
    if 'mid' in o:
        for j in ('eye', 'wing', 'mouth'): a = L[j][0 if o['gan'] < 0 else 1]; L[j] = [[CX - abs(CX - a[0]), a[1]], [CX + abs(CX - a[0]), a[1]]]
        for a in L['lip']: a[0] = CX
    ch, no = fw(o['chin']), fw(o['nose'])
    if 'mid' in o: ch[0] = no[0] = CX
    hf = o.get('ma', 76); C = dict(cx=CX, neck=[CX, T['neck']], **{j: list(T[j]) for j in ('hip', 'sh', 'el', 'wr', 'tip', 'kn', 'an', 'toe')}, **L, nose=no, chin=ch, eyew=o['eyew'] * kh, side=[CX - hf, CX + hf], mask=1, sex=o['sex'], old=o.get('old', 0), wei=o.get('wei', 'average'), mus=o.get('mus', 'average'), h=o['h'], tris=o.get('tris', 6500), tex=o.get('tex', 1024), z=o.get('z', 1)); C.update(o.get('them', {})); json.dump(C, open(f'{OUT}/{n}.json', 'w')); print(n, 'xong', flush=True)
def va(a, b):  # xoá vật thừa (bàn tay trước bụng)
    if not b: return a
    a = a.copy(); x0, y0, x1, y1, dy = b; m = np.zeros(a.shape[:2], np.float32); m[y0:y1, x0:x1] = 1; m = cv2.GaussianBlur(m, (0, 0), 3)[..., None]; return (a * (1 - m) + np.roll(a, dy, 0) * m).astype(np.uint8)
def MASKS(q):
    if q == 'vp': from tu_anh_cut import cut; a, m = cut(f'{OUT}/vp_f.png'); return a.astype(float), m.astype(float)
    return cv2.imread(f'{OUT}/{q}_f.png').astype(float), (cv2.imread(f'{OUT}/{q}_m.png', 0) > 127).astype(float)
for n in sys.argv[2:]: build(n)
