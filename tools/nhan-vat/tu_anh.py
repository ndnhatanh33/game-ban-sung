"""Dựng nhân vật 3D từ hai ảnh trước và sau: nắn cơ thể CC0 của MakeHuman theo dáng trong ảnh rồi phủ ảnh lên.
Dùng: python3 tu_anh.py <makehuman/data> <thư mục ảnh> <thư mục ra> <tên>     (ảnh: <tên>_f.png, <tên>_b.png)
Bước sau: node dong_goi.mjs
"""
import sys, os, json, zlib, base64
import numpy as np
import cv2, scipy.sparse as sp, scipy.sparse.linalg as sla
from scipy.spatial import cKDTree
from PIL import Image
D, IMG, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
BONES = ['hips', 'spine', 'head', 'Rua', 'Rfa', 'Lua', 'Lfa', 'Rth', 'Rsn', 'Lth', 'Lsn']

# ---------- đọc dữ liệu ----------
V0, VT, F, FT, G, g = [], [], [], [], [], ''
for l in open(f'{D}/3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V0.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f':
        c = [q.split('/') for q in p[1:]]; F.append([int(q[0]) - 1 for q in c]); FT.append([int(q[1]) - 1 for q in c]); G.append(g)
V0, VT, F, FT, G = np.array(V0), np.array(VT), np.array(F), np.array(FT), np.array(G)
SK = json.load(open(f'{D}/rigs/default.mhskel')); WJ = json.load(open(f'{D}/rigs/default_weights.mhw'))['weights']
NV = len(V0)
def target(n):
    d = np.zeros((NV, 3))
    for l in open(f'{D}/targets/{n}.target'):
        if l[0] != '#' and l.strip(): a = l.split(); d[int(a[0])] = [float(x) for x in a[1:4]]
    return d
FINE = list(WJ); W = np.zeros((NV, len(FINE)))
for j, b in enumerate(FINE):
    for i, w in WJ[b]: W[int(i), j] = w
W /= np.maximum(W.sum(1, keepdims=True), 1e-9); FI = {b: j for j, b in enumerate(FINE)}
parent = {k: b['parent'] for k, b in SK['bones'].items()}
def coarse(b):
    while b:
        s = b[-1]
        if b.startswith(('neck02', 'neck03')) or b == 'head': return 'head'
        if b.startswith('upperarm'): return s + 'ua'
        if b.startswith('lowerarm'): return s + 'fa'
        if b.startswith('upperleg'): return s + 'th'
        if b.startswith('lowerleg'): return s + 'sn'
        if b.startswith(('spine04', 'spine03', 'spine02', 'spine01', 'neck01')): return 'spine'
        if b in ('root', 'spine05') or b.startswith('pelvis'): return 'hips'
        b = parent.get(b)
    return 'hips'
CW = np.zeros((NV, len(BONES)))
for b, j in FI.items(): CW[:, BONES.index(coarse(b))] += W[:, j]
def under(root, b):
    while b:
        if b == root: return True
        b = parent.get(b)
    return False

# ---------- nhiễu 3 chiều ----------
def noise(P, f, seed=0):
    p = P * f + seed * 17.13 + 500; i = np.floor(p).astype(np.int64); t = p - i; t = t * t * (3 - 2 * t); r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                n = (i[..., 0] + dx) * 374761393 + (i[..., 1] + dy) * 668265263 + (i[..., 2] + dz) * 2147483647 + seed * 1274126177; n = (n ^ (n >> 13)) * 1274126177 & 0xffffffff; n = (n ^ (n >> 16)) & 0xffff
                r = r + n / 65535 * np.abs(1 - dx - t[..., 0]) * np.abs(1 - dy - t[..., 1]) * np.abs(1 - dz - t[..., 2])
    return r
fbm = lambda P, f, s=0, o=4: sum(noise(P, f * 2 ** k, s + k) / 2 ** k for k in range(o)) / sum(1 / 2 ** k for k in range(o))
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a + 1e-12), 0, 1))
def rot(axis, a):
    x, y, z = axis / np.linalg.norm(axis); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])
def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); c = np.cross(a, b); return rot(c, np.arccos(np.clip(a @ b, -1, 1))) if np.linalg.norm(c) > 1e-6 else np.eye(3)
def normals(V, faces):
    n = np.zeros_like(V); a = np.cross(V[faces[:, 2]] - V[faces[:, 0]], V[faces[:, 3]] - V[faces[:, 1]])
    for k in range(4): np.add.at(n, faces[:, k], a)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
BF = np.where(G == 'body')[0]
E = np.concatenate([F[BF][:, [k, (k + 1) % 4]] for k in range(4)]); E = np.concatenate([E, E[:, ::-1]]); DEG = np.bincount(E[:, 0], minlength=NV)
def smooth(X, n, mask=None):
    for _ in range(n):
        a = np.zeros_like(X); np.add.at(a, E[:, 0], X[E[:, 1]]); a = a / np.maximum(DEG, 1).reshape(-1, *[1] * (X.ndim - 1)); a[DEG == 0] = X[DEG == 0]; X = a if mask is None else np.where(mask, a, X)
    return X

def mui_giay(Q, chon, V, Y):
    from collections import Counter
    out = np.zeros_like(Y); Q = Q[chon[Q].all(1)]; n = Q.shape[1]; ed = np.concatenate([np.c_[Q[:, k], Q[:, (k + 1) % n]] for k in range(n)]); ed = ed[ed[:, 0] != ed[:, 1]]
    ids = np.unique(Q); loc = np.full(len(Y), -1); loc[ids] = np.arange(len(ids)); m = len(ids)
    nc, lab = connected_components(sp.coo_matrix((np.ones(len(ed)), (loc[ed[:, 0]], loc[ed[:, 1]])), (m, m)), directed=False); g = np.bincount(lab).argmax(); ed = ed[lab[loc[ed[:, 0]]] == g]
    cnt = Counter(tuple(sorted(e)) for e in ed.tolist()); nx = {a: b for a, b in ed.tolist() if cnt[tuple(sorted((a, b)))] == 1}; best = []
    while nx:
        a = next(iter(nx)); L = []
        while a in nx: L.append(a); a = nx.pop(a)
        if len(L) > len(best): best = L
    L = np.array(best); ids = ids[lab == g]; m = len(ids); loc[:] = -1; loc[ids] = np.arange(m)
    lo, hi = Y[L].min(0), Y[L].max(0); ce = (lo + hi) / 2; ce[1] = Y[ids, 1].min() + np.ptp(Y[ids, 1]) * .4; ce[2] = lo[2] + np.ptp(Y[ids, 2]) * .12; hu = ConvexHull(Y[ids]); eq = hu.equations; cv = Y[ids][hu.vertices].mean(0)
    while (eq[:, :3] @ ce + eq[:, 3]).max() > -2: ce = ce * .9 + cv * .1   # tâm phải nằm trong khối lồi
    an = np.unwrap(np.arctan2(Y[L, 1] - ce[1], Y[L, 0] - ce[0])); sg = np.sign(an[-1] - an[0]); arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Y[L], axis=0), axis=1))]; arc = arc / (arc[-1] + np.linalg.norm(Y[L[0]] - Y[L[-1]])) * 2 * np.pi * sg; arc += np.median(an - arc)
    U = np.zeros((m, 2)); bl = loc[L]; U[bl] = np.c_[np.cos(arc), np.sin(arc)]; inn = np.ones(m, bool); inn[bl] = 0; e = np.array([k for k in cnt]); a, b = loc[e[:, 0]], loc[e[:, 1]]; tl = np.linalg.norm(V[e[:, 0]] - V[e[:, 1]], axis=1); w = np.ones(len(e))
    for _ in range(40):   # tăng dần trọng số cạnh bị giãn để tam giác đều nhau; trọng số dương nên không bao giờ gập
        A = sp.coo_matrix((np.r_[w, w], (np.r_[a, b], np.r_[b, a])), (m, m)).tocsr(); Lp = sp.diags(np.asarray(A.sum(1)).ravel()) - A
        U[inn] = spsolve(Lp[inn][:, inn].tocsc(), A[inn][:, bl] @ U[bl]); r = np.linalg.norm(U[a] - U[b], axis=1) / tl; w = np.clip(w * (r / np.median(r)) ** .5, 1e-3, 1e3)
    rho = np.linalg.norm(U, axis=1); th = rho * np.pi / 2; d = np.c_[U / np.maximum(rho, 1e-9)[:, None] * np.sin(th)[:, None], np.cos(th)]
    nd = d @ eq[:, :3].T; r = np.where(nd > 1e-6, -(eq[:, :3] @ ce + eq[:, 3]) / np.maximum(nd, 1e-6), 1e9).min(1); w = np.clip((1 - rho) / .2, 0, 1)[:, None]; out[ids] = (ce + d * r[:, None] - Y[ids]) * w; assert np.abs(out).max() < 2 * np.ptp(Y[ids], axis=0).max(), 'mũi giày văng xa'; return out

from moc import C
from moc_zb import C as CZ
C.update(CZ)
import scipy.sparse as sp; from scipy.sparse.linalg import spsolve; from scipy.sparse.csgraph import connected_components
from scipy.spatial import ConvexHull
for q in sys.argv[4:]:
    if q not in C and os.path.exists(f'{IMG}/{q}.json'): C[q] = json.load(open(f'{IMG}/{q}.json'))   # người tách bằng tach.py
def cut(f, hard=False):  # tách rồi bỏ các vùng khai trong 'bo'
    a, m = cut0(f, hard); n, k = os.path.basename(f)[:-4].rsplit('_', 1)
    for q in C.get(n, {}).get('them', {}).get(k, []): cv2.fillPoly(m, [np.array(q, np.int32)], 1)
    for q in C.get(n, {}).get('bo', {}).get(k, []): cv2.fillPoly(m, [np.array(q, np.int32)], 0)
    return a, m
def cut0(f, hard=False):  # tách người khỏi nền xám
    fm = f[:-6] + '_m.png'
    if os.path.exists(fm): m = (cv2.imread(fm, 0) > 127).astype(np.uint8); return cv2.imread(f), (m[:, ::-1].copy() if f.endswith('_b.png') else m)
    a = cv2.imread(f); h, w = a.shape[:2]; s = 4; sm = cv2.resize(a, (w // s, h // s), interpolation=cv2.INTER_AREA).astype(np.float32); H, Wd = sm.shape[:2]; yy, xx = np.mgrid[0:H, 0:Wd]; u, v = xx / Wd - .5, yy / H - .5
    B = np.stack([u ** i * v ** j for i in range(5) for j in range(6 - i)], -1); m = (np.abs(u) > .4) | (v < -.465); lab = cv2.cvtColor(sm.astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
    for _ in range(8):
        k = np.linalg.lstsq(B[m], lab[m], rcond=None)[0]; e = lab - B @ k; d = np.sqrt((e[..., 0] * .6) ** 2 + (e[..., 1] * 2.2) ** 2 + (e[..., 2] * 2.2) ** 2); m = (d < 7) & ((np.abs(u) > .17) | (v < -.4) | (v > .1) & (np.abs(u) < .03) | m)
    gm = np.where(d > 26, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8); gm[d > 60] = cv2.GC_FGD; gm[d < 5] = cv2.GC_BGD; gm[(np.abs(u) > .4)] = 0; gm[v < -.465] = 0; gm[v > .474] = 0
    cv2.grabCut(cv2.resize(a, (Wd, H), interpolation=cv2.INTER_AREA), gm, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); mk = ((gm & 1) > 0).astype(np.uint8)
    if hard: mk = cv2.morphologyEx(((d > 13) & (np.abs(u) < .4) & (np.abs(v) < .47)).astype(np.uint8) | (mk & (d > 9)), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    mk = cv2.morphologyEx(mk, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, lb, st, _ = cv2.connectedComponentsWithStats(mk); mk = (lb == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    inv = 1 - mk; n, lb, st, _ = cv2.connectedComponentsWithStats(inv)
    for i in range(1, n):
        if st[i, 4] < 60: mk[lb == i] = 1
    return a, (cv2.GaussianBlur(cv2.resize(mk * 255, (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), 3) > 127).astype(np.uint8)
def spread(a, mk, er):  # tràn màu của người ra ngoài viền để không dính nền xám
    c = cv2.erode(mk, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * er + 1,) * 2)); _, lb = cv2.distanceTransformWithLabels(1 - c, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(c); ln = lb[ys, xs]; ix = np.zeros((lb.max() + 1, 2), int); ix[ln] = np.stack([ys, xs], 1); q = ix[lb]; o = a[q[..., 0], q[..., 1]]; b = cv2.GaussianBlur(o, (0, 0), 3); return np.where(c[..., None] > 0, a, b)
if __name__ == '__main__' and sys.argv[4] == 'cat':
    for n in sys.argv[5:]:
        o = []
        for s in 'fbs': a, m = cut(f'{IMG}/{n}_{s}.png'); g = a.copy(); g[m == 0] = (200, 40, 200); o.append(cv2.resize(g, None, fx=.42, fy=.42, interpolation=cv2.INTER_AREA))
        cv2.imwrite(f'{OUT}/{n}_cat.png', np.hstack(o))
def sach_da(a, vung):  # xoá sợi tóc, vết loé mảnh trên da rồi trả lại chút hạt da
    for q in vung:
        m = np.zeros(a.shape[:2], np.uint8); cv2.fillPoly(m, [np.array(q, np.int32)], 1); K = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)); b = cv2.morphologyEx(cv2.morphologyEx(a, cv2.MORPH_CLOSE, K), cv2.MORPH_OPEN, K); b = cv2.GaussianBlur(b, (0, 0), 5).astype(np.float32) + cv2.GaussianBlur(np.random.default_rng(5).normal(0, 1, a.shape[:2]).astype(np.float32), (0, 0), .9)[..., None] * 5
        w = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 5)[..., None]; a = np.clip(a * (1 - w) + b * w, 0, 255).astype(np.uint8)
    return a
def xoa_kinh(o, a, mat):
    m = np.zeros(a.shape[:2], np.uint8); L = lambda *p: cv2.polylines(m, [np.array(p, np.int32)], False, 1, 7)
    if mat == 'f':
        for x0, x1 in o['kinh']['tron']: y0, y1 = o['kinh']['cao']; cv2.rectangle(m, (x0, y0), (x1, y1), 1, 7); cv2.rectangle(m, (x0 + 3, y0 + 3), (x1 - 3, y1 - 3), 1, 5)
        (a0, a1), (b0, b1) = o['kinh']['tron']; y = o['kinh']['cau']; L((a1, y), (b0, y)); L((a1 - 2, y), (a1 - 4, y + 16)); L((b0 + 2, y), (b0 + 4, y + 16)); L((a0 - 22, y), (a0, y)); L((b1, y), (b1 + 22, y))
        for ex, ey in o['eye']: cv2.ellipse(m, (ex, ey), (26, 11), 0, 0, 360, 0, -1)
    else: L((o['sx'] - 28, o['kinh']['cau'] + 1), (o['ear'] - 8, o['kinh']['cau'] + 1))
    return cv2.inpaint(a, m, 5, cv2.INPAINT_TELEA)
def gong_kinh(o, u0, vs):  # các đường gọng, toạ độ ảnh trước + độ sâu
    k = o['kinh']; y0, y1 = k['cao']; c = o['cx']; iv = lambda v: float(np.interp(v, vs(np.arange(0, 700.)), np.arange(0, 700.))); D = lambda x: u0 - (k['sau'] + (abs(x - c) / 92) ** 2 * 36); R = []
    for x0, x1 in k['tron']: q = [(x0 + 7, y0), (x1 - 7, y0), (x1, y0 + 8), (x1 - 3, y1 - 8), (x1 - 12, y1), (x0 + 12, y1), (x0 + 3, y1 - 8), (x0, y0 + 8), (x0 + 7, y0)]; R.append([(x, -y, D(x)) for x, y in q])
    (a0, a1), (b0, b1) = k['tron']; y = k['cau']; R.append([(a1, -y, D(a1)), (c, -y + 3, D(c) + 1), (b0, -y, D(b0))])
    for s, x in ((-1, a0), (1, b1)): R.append([(x, -y, D(x)), (x + s * 17, -y, D(x + s * 17) - 2), (c + s * 101, -y - 1, u0 - o['ear'] + 30), (c + s * 103, -y - 4, u0 - o['ear'] - 4), (c + s * 101, -y - 26, u0 - o['ear'] - 14)])
    return [np.array(q, float) for q in R]
# đỉnh lưới trên đường giữa mặt: chân tóc, trán, trán dưới, giữa mày, gốc mũi, sống mũi, đầu mũi, nhân trung, môi trên, khe miệng, môi dưới, rãnh cằm, cằm, đáy cằm
MOC_NGHIENG = [983, 244, 237, 227, 126, 5062, 5054, 342, 466, 474, 495, 724, 5211, 747]


def dau_mem(o, name, V, X, sg, head, ear, lk, eyes, isb, u0, vs):
    """Khối đầu: giữ giải phẫu tự nhiên của MakeHuman, chỉ nắn mềm (RBF có làm trơn) theo tỉ lệ đo được. X (khớp từng điểm ảnh) chỉ dùng để phủ ảnh."""
    from scipy.interpolate import RBFInterpolator
    R_, t, k, _ = sg; G = np.c_[V[:, :2] @ R_.T + t, V[:, 2] * k]; hd = isb & (head > .8); cx = o['cx']; ch, ey = o['chin'][1], o['eye'][0][1]; ye = -X[:, 1]; rng = np.random.default_rng(2)
    so = hd & ~ear & ((ye < ey - 62) | (X[:, 2] < u0 - o['ear'] - 14)); co = isb & (head > .25) & (head <= .8); ha = hd & ~ear & (np.abs(X[:, 0] - cx) > 62) & (ye > ey + 20) & (X[:, 2] < u0 - o['ear'] + 75) & ~so
    def lay(m, n): i = np.where(m)[0]; return rng.choice(i, min(n, len(i)), replace=False)
    iv = lambda v: np.interp(v, vs(np.arange(0, 900.)), np.arange(0, 900.)); X = X.copy()
    if o.get('nghieng'):  # đường viền mặt đo ở ảnh ngang: dời cả bề mặt trước theo độ lệch ở đường giữa
        from scipy.interpolate import PchipInterpolator
        co_ = [i for i, q in enumerate(o['nghieng']) if q]; mn = np.array(MOC_NGHIENG)[co_]; ng = np.array([o['nghieng'][i] for i in co_], float); Tm = np.c_[iv(ng[:, 1]), u0 - ng[:, 0]]; gz = PchipInterpolator(-G[mn, 1], Tm[:, 1] - G[mn, 2]); yy = np.clip(-G[:, 1], -G[mn[0], 1], -G[mn[-1], 1]); ngang = np.abs(X[:, 0] - cx); wg = np.clip((105 - ngang) / 50, 0, 1); wg = wg * wg * (3 - 2 * wg)
        mt = hd & ~ear & (ye > iv(ng[0, 1])) & (X[:, 2] > u0 - o['ear'] + 40); X[mt, 2] = (X[:, 2] * (1 - wg) + (G[:, 2] + gz(yy)) * wg)[mt]; so &= ~(mt & (wg > .02))
    P, T, S = [], [], []; them = lambda i, w: (P.append(G[i]), T.append(X[i]), S.append(np.full(len(i), w)))
    them(lay(so, 260), .02); them(lay(co, 90), .05); them(lay(ha, 60), .25); them(lay(ear & isb, 24), .1)
    f_ = [i for i in lk if min(np.hypot(X[i, 0] - e[0], -X[i, 1] - e[1]) for e in o['eye']) > o['eyew'] * .9]; them(np.array(f_), .06)
    giua = hd & (np.abs(X[:, 0] - cx) < 5) & (X[:, 2] > u0 - o['ear'] + 90) & (ye > ey - 62) & (np.abs(ye - o['mouth'][0][1]) > 14); them(lay(giua, 16), .12)
    for ids, p in zip(eyes, o['eye']):  # con ngươi nằm đúng độ sâu đo ở ảnh ngang (o['mat'])
        n_ = ids[G[ids, 2] >= np.percentile(G[ids, 2], 97)]; q = G[n_].mean(0); d_ = np.array([p[0], -p[1], G[n_, 2].mean() + float(gz(-q[1]))])
        for off in ((0, 0), (-24, 0), (24, 0)): P.append((q + [off[0], 0, -abs(off[0]) * .45])[None]); T.append((d_ + [off[0], 0, -abs(off[0]) * .45])[None]); S.append(np.array([.01]))
    P, T, S = np.concatenate(P) / 100, np.concatenate(T) / 100, np.concatenate(S); f = RBFInterpolator(P, T - P, kernel='linear', smoothing=S * float(o.get('mem', 6)), degree=1); al = isb & (head > .02); ee = np.concatenate(eyes); Y = X.copy(); w = smooth(np.clip((head - .1) / .5, 0, 1) * isb, 2); g = np.where(al)[0]
    N_ = G + f(G / 100) * 100
    if o.get('nghieng'):  # phần lệch còn lại: bù trơn theo chiều cao, tắt dần sang hai bên
        for _ in range(2):
            du = np.c_[Tm[:, 1] - N_[mn, 2], -Tm[:, 0] - N_[mn, 1]]; pc = PchipInterpolator(-G[mn, 1], du); yy = -G[:, 1]; out = np.clip(1 - np.maximum(-G[mn[0], 1] - yy, yy + G[mn[-1], 1]) / 40, 0, 1); b = pc(np.clip(yy, -G[mn[0], 1], -G[mn[-1], 1])) * (np.exp(-(ngang / 48) ** 2) * out * (N_[:, 2] > u0 - o['ear'] + 30))[:, None]
            for ids in eyes: b[ids] = b[ids[np.argmax(N_[ids, 2])]]  # nhãn cầu đi cùng mí, không méo
            N_[:, 2] += b[:, 0]
        print(name, 'mắt sâu', [round(float(u0 - N_[e, 2].max())) for e in eyes], 'đo ở ảnh', o['mat'], 'viền ngang lệch', np.round(np.abs(N_[mn, 2] - Tm[:, 1]).mean(), 2), 'lớn nhất', np.round(np.abs(N_[mn, 2] - Tm[:, 1]).max(), 2), 'px')
    N_ = N_[g]; Y[g] = X[g] * (1 - w[g, None]) + N_ * w[g, None]; Y[ee] = G[ee] + f(G[ee] / 100) * 100; d = np.linalg.norm((Y - X)[hd], axis=1); print(name, 'mặt mềm: lệch so với bản ép TB', round(float(d.mean()), 1), 'lớn nhất', round(float(d.max()), 1), 'px')
    if os.environ.get('SET'): import pickle; pickle.dump(dict(goc=G, cuoi=Y, f=F[BF], head=head, u0=u0, o=o, X=X, eyes=eyes, vs=vs(np.arange(0,900.))), open(f'{OUT}/{name}.pkl', 'wb'))
    return Y
mc_ = lambda o: np.array([(a + b) / 2 for a, b in zip(*o['mouth'])]) * [1, -1]
def an_tai(Y, ear, hd, n, cx):
    """Ép vành tai sát mặt tóc hoặc mũ khi ảnh thật không thấy tai."""
    from scipy.interpolate import RBFInterpolator
    Y = Y.copy(); lat = np.abs(Y[:, 0] - cx)
    for sg in (1, -1):
        e = ear & ((Y[:, 0] - cx) * sg > 0); q = hd & ~ear & ((Y[:, 0] - cx) * sg > 0) & (n[:, 0] * sg > .45); d, _ = cKDTree(Y[e][:, 1:]).query(Y[:, 1:]); r = np.where(q & (d < 45))[0]; f = RBFInterpolator(Y[r][:, 1:] / 100, lat[r], kernel='thin_plate_spline', smoothing=.2, degree=1)
        g = np.where(e)[0]; Y[g, 0] = cx + sg * np.minimum(lat[g], np.minimum(f(Y[g][:, 1:] / 100), lat[r].max()))
    return Y

def lam_toc(o, name, X, u0, vs, aF, aB):
    """Tóc: khối đuôi tóc phồng theo ảnh ngang, cộng các tấm trong suốt cho lọn tóc rìa. Bảng ảnh gồm 4 ô: rìa ngang, ngang, lưng, rìa trước."""
    aS = cv2.imread(f'{IMG}/{name}_s.png'); H_, W_ = aS.shape[:2]; cx, ey_, ch = o['cx'], o['eye'][0][1], o['chin'][1]; C0, R0, PW, PH = 640, 60, 512, 560; f_ = F[BF]
    def khoi(q):
        m = np.zeros((H_, W_), np.uint8)
        for f in f_[(X[f_][:, :, 1] > -(o['neck'][1] + 260)).all(1)]: cv2.fillConvexPoly(m, np.round(q[f] * 16).astype(np.int32), 1, cv2.LINE_8, 4)
        return m
    def mat_(a, m, giu=None):  # độ đặc của tóc đen trên nền sáng
        L = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32); hs = cv2.cvtColor(a, cv2.COLOR_BGR2HSV); bg = np.median(L[R0:R0 + 200, 200:500]); dark = np.clip((bg - 12 - L) / (bg - 75), 0, 1); skin = (hs[..., 1] > 75) & (L > (62 if giu is None or not o.get('nau') else np.where(giu > 0, 118, 62))); dark[cv2.dilate(skin.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] = 0; trong = cv2.dilate(m, np.ones((5, 5), np.uint8)) > 0; trong = trong if giu is None else np.where(giu > 0, cv2.erode(m, np.ones((15, 15), np.uint8)) > 0, trong); dark[trong] = 0; return dark
    yy, xx = np.mgrid[0:H_, 0:W_]; du = np.zeros((H_, W_), np.uint8)
    if o.get('duoi'): cv2.fillPoly(du, [np.array(o['duoi'], np.int32)], 1)
    vung = du > 0; al = mat_(aS, khoi(np.stack([u0 - X[:, 2], vs(-X[:, 1])], 1)), du) * vung
    vt = (yy < ey_ - 20) | bool(o.get('loa')) & (np.abs(xx - cx) > 62) & (yy < ch + 30); af = mat_(aF, khoi(X[:, :2] * [1, -1])) * vt
    def dac(a, m):  # tràn màu tóc ra ngoài viền
        L = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY); return spread(a, ((L < 95) & (m > 0)).astype(np.uint8), 1)
    g_ = lambda a, x=C0: a[R0:R0 + PH, x:x + PW]; hs_ = np.ones((H_, W_), np.uint8); vs_ = (yy < ey_ - 45) | (xx > o['ear']) & (yy < ch - 70) | vung; cl = [g_(dac(aS, vs_)), g_(dac(aS, vs_)), g_(dac(aB, yy < ch + 160), cx - PW // 2), g_(dac(aF, vt), cx - PW // 2)]; A_ = [g_(al) * 255, np.full((PH, PW), 255.), np.full((PH, PW), 255.), g_(af, cx - PW // 2) * 255]
    im_ = np.dstack([np.hstack(cl), np.hstack(A_).astype(np.uint8)]); Image.fromarray(cv2.cvtColor(im_.astype(np.uint8), cv2.COLOR_BGRA2RGBA)).save(f'{OUT}/{name}_h.webp', quality=86, exact=True)
    vv = np.arange(0, 700.); iv = lambda v: np.interp(v, vs(vv), vv); uv = lambda p, u, v: np.stack([(p * PW + np.clip(u, 2, PW - 2)) / (4 * PW), 1 - np.clip(v - R0, 2, PH - 2) / PH], 1); P_, U_, I_ = [], [], []; add = lambda p, u, i: (I_.append(np.asarray(i) + sum(map(len, P_))), P_.append(p), U_.append(u))
    def tam(pan, pos):  # lưới phẳng 8 x 8
        dq = np.array(o['duoi']); a, b = np.meshgrid(np.linspace(max(2, dq[:, 0].min() - C0 - 6), min(PW - 24, dq[:, 0].max() - C0 + 6), 9), np.linspace(max(R0 + 2, dq[:, 1].min() - 6), min(R0 + PH - 24, dq[:, 1].max() + 6), 9)); a, b = a.ravel(), b.ravel(); q = [[j * 9 + i, j * 9 + i + 1, j * 9 + i + 10, j * 9 + i + 9] for j in range(8) for i in range(8)]; q = np.array(q); add(pos(a, b), uv(pan, a, b), np.r_[q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    for k in (0,): tam(0, lambda a, b: np.stack([np.full(len(a), cx + k * 1.), -(iv(b) + abs(k) * .16), u0 - (a + C0) + np.sign(a + C0 - o['ear']) * abs(k) * .16], 1))
    if 0: tam(3, lambda a, b: np.stack([a + cx - PW // 2, -b, np.full(len(a), u0 - o['ear'] + 14.)], 1))
    if o.get('duoi'):
        m = cv2.morphologyEx(((al > .45) & (du > 0)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((13, 13), np.uint8)); n, lb, st, _ = cv2.connectedComponentsWithStats(m); m = (lb == 1 + np.argmax(st[1:, 4])).astype(np.uint8); ST = 4 if m.sum() < 9000 else 6; m = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))  # khối nhỏ hơn viền để sợi tóc rìa lộ ra
        s_ = m[::ST, ::ST]; ix = -np.ones(s_.shape, int); ins = s_ > 0; ix[ins] = np.arange(ins.sum()); ys, xs = np.where(ins); n = len(ys); rw, cl_ = [], []
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)): q = ix[ys + dy, xs + dx]; k = q >= 0; rw.append(np.where(k)[0]); cl_.append(q[k])
        rw, cl_ = np.concatenate(rw), np.concatenate(cl_); f = spsolve((sp.diags(np.full(n, 4.)) - sp.coo_matrix((np.ones(len(rw)), (rw, cl_)), shape=(n, n))).tocsc(), np.full(n, 4.)); h = np.sqrt(np.maximum(f, 0)) * ST
        h = cv2.GaussianBlur((lambda q: (q.__setitem__(ins, h), q)[1])(np.zeros(s_.shape)), (0, 0), 1.2)[ins]
        full = np.zeros(s_.shape); full[ins] = h; ring = cv2.dilate(s_, np.ones((3, 3), np.uint8)) > 0; ix = -np.ones(s_.shape, int); ix[ring] = np.arange(ring.sum()); ys, xs = np.where(ring); hh = full[ys, xs]; u, v = xs * ST * 1., ys * ST * 1.; q = []
        my, mx = np.where(m); ng = hh <= 0; d_, i_ = cKDTree(np.c_[mx, my]).query(np.c_[u[ng], v[ng]]); u[ng], v[ng] = mx[i_], my[i_]   # đỉnh mép bám đúng viền tóc
        for y in range(s_.shape[0] - 1):
            for x in range(s_.shape[1] - 1):
                c = [ix[y, x], ix[y, x + 1], ix[y + 1, x + 1], ix[y + 1, x]]
                if min(c) >= 0 and s_[y:y + 2, x:x + 2].any(): q += [[c[0], c[1], c[2]], [c[0], c[2], c[3]]]
        q = np.array(q)
        for sg in (1, -1):
            p = np.stack([cx + sg * hh, -iv(v), u0 - u], 1); nn = np.cross(p[q[:, 1]] - p[q[:, 0]], p[q[:, 2]] - p[q[:, 0]]); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; ngc = 1 if (nn[:, 0] * sg).sum() > 0 else -1; back = (np.abs(nn[:, 0]) < .55) & (p[q][:, :, 2].mean(1) < np.median(p[:, 2]) + 10)
            for sel, U in ((~back, uv(1, u - C0, v)), (back, uv(2, p[:, 0] - cx + PW // 2, -p[:, 1]))):
                if sel.any(): w, i = np.unique(q[sel], return_inverse=True); add(p[w], U[w], i.reshape(-1, 3)[:, ::ngc])
    P_, U_, I_ = np.concatenate(P_), np.concatenate(U_), np.concatenate(I_); nv = np.zeros_like(P_); key = np.unique(np.round(P_, 2), axis=0, return_inverse=True)[1].ravel(); nk = np.zeros((key.max() + 1, 3)); fn = np.cross(P_[I_[:, 1]] - P_[I_[:, 0]], P_[I_[:, 2]] - P_[I_[:, 0]])
    for k in range(3): np.add.at(nk, key[I_[:, k]], fn)
    nv = nk[key]; nv /= np.linalg.norm(nv, axis=1, keepdims=True) + 1e-9; nv[:81] = [0, .75, -.65]; print(name, 'tóc', len(I_), 'tam giác'); return P_, nv, U_, I_
def build(name):
    o = C[name]; rng = np.random.default_rng(1); V = V0.copy(); old = o['old']
    for age, k in (('young', 1 - old), ('old', old)):
        if k: V += k * target(f'macrodetails/asian-{o["sex"]}-{age}') + k * target(f'macrodetails/universal-{o["sex"]}-{age}-{o["mus"]}muscle-{o["wei"]}weight')
    if o.get('open'): V += o['open'] * target('expression/units/asian/mouth-open')
    lips = [np.linalg.norm(target(f'mouth/mouth-{u}lip-volume-incr'), axis=1) for u in ('upper', 'lower')]
    aF, mF = cut(f'{IMG}/{name}_f.png'); aB, mB = cut(f'{IMG}/{name}_b.png'); Hh, Ww = mF.shape; aF = xoa_kinh(o, aF, 'f') if o.get('kinh') else aF; aF = sach_da(aF, o.get('da', {}).get('f', []) + [[(2 * o['cx'] - x, y) for x, y in q] for q in o.get('da', {}).get('f', [])])
    for a_, m_ in ((aF, mF), (aB, mB)):  # bỏ bóng nền sáng dính quanh giày
        if o.get('mask') or o.get('giaysang'): continue
        g_ = cv2.GaussianBlur(a_, (0, 0), 1.5).astype(int); y_ = o['an'][1] - 60; m_[y_:][(g_[y_:].min(2) > 104) & (np.ptp(g_[y_:], 2) < 22)] = 0; m_[y_:] = cv2.morphologyEx(m_[y_:], cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    # ảnh sau: lật ngang rồi chỉnh cho khớp ảnh trước
    aB, mB = aB[:, ::-1].copy(), mB[:, ::-1].copy(); bx = lambda m: (lambda r: (r[0], r[1], r[0] + r[2], r[1] + r[3]))(cv2.boundingRect(m)); fa_, ba_ = bx(mF), bx(mB); T = np.array([[(fa_[2] - fa_[0]) / (ba_[2] - ba_[0]), 0, 0], [0, (fa_[3] - fa_[1]) / (ba_[3] - ba_[1]), 0]], float); T[0, 2] = fa_[0] - ba_[0] * T[0, 0]; T[1, 2] = fa_[1] - ba_[1] * T[1, 1]
    aB, mB = cv2.warpAffine(aB, T, (Ww, Hh), borderMode=cv2.BORDER_REPLICATE), cv2.warpAffine(mB, T, (Ww, Hh)); u_m = cv2.erode(mB, np.ones((13, 13), np.uint8)); u_m[o['hip'][1] - 320:] = 0; u_m[:o['neck'][1]] = 0; 
    def sure(a, m, het=False):  # bỏ điểm giống nền sáng nằm gần viền
        g = cv2.GaussianBlur(a, (0, 0), 1).astype(int); bg = np.median(a[60:200, 60:200].reshape(-1, 3), 0) if not o.get('mask') else np.array([215, 215, 215]); near = cv2.erode(m, np.ones((61, 61), np.uint8)) == 0
        k = m & ~((np.abs(g - bg).max(2) < o.get('nen', 100)) & (np.ptp(g, 2) < 20) & ((near | het) if not o.get('non') else cv2.erode(m, np.ones((13, 13), np.uint8)) == 0)).astype(np.uint8); y_ = o['eye'][0][1] - 20
        if (not o.get('z') or o.get('nghieng')) and not o.get('mu'): k[:y_][(g[:y_].min(2) > 92) & (np.ptp(g[:y_], 2) < 26)] = 0   # nền lọt qua kẽ tóc
        return cv2.erode(k, np.ones((5, 5), np.uint8))
    kF, kB = sure(aF, mF), sure(aB, mB); mF = mF | u_m; sF, sB = spread(aF, kF, 3), spread(aB, kB, 4)
    # ---- xương thô và phép biến hình cho từng khúc ----
    hw = {s: W[:, [FI[b] for b in FINE if under(f'wrist.{s}', b)]].sum(1) for s in 'LR'}; fw = {s: W[:, [FI[b] for b in FINE if under(f'foot.{s}', b)]].sum(1) for s in 'LR'}; c = {b: CW[:, i] for i, b in enumerate(BONES)}
    # khép ngón cái, co ngón tay cho giống ảnh
    Jn = lambda n, e='head': V[SK['joints'][SK['bones'][n][e]]].mean(0); M = {b: np.eye(4) for b in SK['bones']}; H0 = {b: (Jn(b), Jn(b, 'tail')) for b in M}; Xp = lambda b, p: (M[b] @ np.append(p, 1))[:3]
    def apply(root, Rm, piv):
        A = np.eye(4); A[:3, :3] = Rm; A[:3, 3] = piv - Rm @ piv
        for b in M:
            if under(root, b): M[b] = A @ M[b]
    for s in 'LR':
        q = lambda b, e=0: Xp(b, H0[b][e]); pw = q(f'wrist.{s}'); fd = q(f'finger3-1.{s}') - pw; ax = q(f'finger2-1.{s}') - q(f'finger5-1.{s}'); palm = np.cross(fd, ax); palm *= np.sign(palm @ (q(f'finger1-3.{s}') - q(f'finger2-1.{s}'))) or 1; palm /= np.linalg.norm(palm)
        b = f'finger1-1.{s}'; d = q(f'finger1-3.{s}', 1) - q(b); fd /= np.linalg.norm(fd); g = fd * 1. + palm * .38 + ax / np.linalg.norm(ax) * .3; apply(b, between(d, g), q(b))
        for f in range(2, 6):
            for k in range(1, 4): b = f'finger{f}-{k}.{s}'; d = q(b, 1) - q(b); apply(b, rot(np.cross(d, palm), [.35, .5, .4][k - 1] + .06 * (f - 2)), q(b))
    for s in 'LR':  # đưa cả cánh tay về một mặt phẳng, nếu không cẳng tay bị tính dài hơn thật
        for b, e_ in ((f'upperarm01.{s}', f'lowerarm01.{s}'), (f'lowerarm01.{s}', f'wrist.{s}'), (f'wrist.{s}', f'finger3-1.{s}')):
            d = Xp(e_, H0[e_][0]) - Xp(b, H0[b][0]); apply(b, between(d, d * [1, 1, 0]), Xp(b, H0[b][0]))
    A = np.stack([M[b] for b in FINE]); has = W.sum(1) > .5; V = np.where(has[:, None], np.einsum('ij,jkl,il->ik', W, A, np.c_[V, np.ones(NV)])[:, :3], V)
    body = np.unique(F[BF]); isb = np.zeros(NV, bool); isb[body] = 1; head = c['head']; hand = hw['L'] + hw['R']; foot = fw['L'] + fw['R']; clothm = isb & (head < .02) & (hand < .02) & (foot < .5) & (W.sum(1) > .5)
    J = lambda n, e='head', X=None: V[SK['joints'][SK['bones'][n][e]]].mean(0); jt = {k: J(k) for k in SK['bones']}
    for it in range(30): V = smooth(V, 1, clothm[:, None])   # xoá chi tiết cơ thể dưới lớp vải
    ey = [V[np.unique(F[G == f'helper-{s}-eye'])].mean(0) for s in 'rl']   # mắt phải của nhân vật nằm bên trái ảnh
    cx = o['cx']; P = lambda p, s: np.array([p[0] if s == 'R' else 2 * cx - p[0], -p[1]], float); mid = lambda a, b: (a + b) / 2
    def sim(a, b, p, q):  # ab (3 chiều) -> pq (2 chiều)
        u, v = (b - a)[:2], q - p; s = np.linalg.norm(v) / np.linalg.norm(u); t = np.arctan2(v[1], v[0]) - np.arctan2(u[1], u[0]); R_ = s * np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]); return R_, p - R_ @ a[:2], s, a[2]
    segs = []; hipm = mid(jt['upperleg01.L'], jt['upperleg01.R']); hI = np.array([cx, -o['hip'][1]]); S0 = sim(hipm, jt['neck01'], hI, np.array([o['neck'][0], -o['neck'][1]])); segs.append((c['hips'] + c['spine'], S0)); segs.append((head, sim(mid(*ey), jt['neck01'], mid(*[np.array([e[0], -e[1]], float) for e in o['eye']]), np.array([o['neck'][0], -o['neck'][1]]))))
    for s in 'LR':
        ft = jt[f'finger3-3.{s}']; toe = jt[f'toe1-1.{s}'] if f'toe1-1.{s}' in jt else jt[f'foot.{s}']; a_ = [(f'upperarm01.{s}', f'lowerarm01.{s}', 'sh', 'el', c[s + 'ua']), (f'lowerarm01.{s}', f'wrist.{s}', 'el', 'wr', c[s + 'fa'] - hw[s]), (f'upperleg01.{s}', f'lowerleg01.{s}', 'hip', 'kn', c[s + 'th']), (f'lowerleg01.{s}', f'foot.{s}', 'kn', 'an', c[s + 'sn'] - fw[s])]
        for b0, b1, p, q, w in a_: segs.append((w, sim(jt[b0], jt[b1], P(o[p], s), P(o[q], s))))
        segs.append((hw[s], sim(jt[f'wrist.{s}'], jt[f'finger3-3.{s}'], P(o['wr'], s), P(o['tip'], s) * [1, 1] + np.array([0, 22]))))
        A = segs[-2][1]; dn = np.array([0, -1.]); an = P(o['an'], s); segs.append((fw[s], (S0[2] * np.eye(2), an - S0[2] * jt[f'foot.{s}'][:2], S0[2], 0)))
    ws = np.stack([w for w, _ in segs], 1).clip(0); nob = ws.sum(1) < .3; ws[nob] = 0; ws[nob, 1] = 1; ws /= ws.sum(1, keepdims=True)
    X = np.zeros((NV, 3)); zref = {}
    for i, (_, (R_, t, s, z0)) in enumerate(segs): X[:, :2] += ws[:, i:i + 1] * (V[:, :2] @ R_.T + t); X[:, 2] += ws[:, i] * V[:, 2] * S0[2] * (1 if i != 1 else s / S0[2])
    X[:, 2] += (ws[:, 1] * (jt['neck01'][2] * (S0[2] - segs[1][1][2])))
    # co ngón tay
    fN = lambda X: normals(X, F[BF])
    # ---- khớp mốc khuôn mặt ----
    LM = {}; hd = isb & (head > .8); x0 = np.abs(V[:, 0]) < .06; put = lambda m, p, k: LM.setdefault(int(np.where(m)[0][np.argmax(k[m])]), np.array([p[0], -p[1]], float))
    for e, p in zip(ey, o['eye']):
        r = np.linalg.norm(V[:, :2] - e[:2], axis=1); er = V[np.unique(F[G == 'helper-l-eye'])]; er = (er[:, 0].max() - er[:, 0].min()) / 2; k = o['eyew'] / 2 / (er * 1.02)
        for i in np.where(hd & (r < er * 1.7) & (V[:, 2] > e[2]))[0]: q = (V[i, :2] - e[:2]) * k; LM[int(i)] = np.array([p[0] + q[0], -p[1] + q[1]])
    mth = V[:, 1][lips[1] > lips[1].max() * .5].mean(); eyy = ey[0][1]; nz_ = hd & x0 & (V[:, 1] < eyy - .1) & (V[:, 1] > mth + .1); put(nz_, o['nose'], V[:, 2]); tip = V[np.where(nz_)[0][np.argmax(V[nz_][:, 2])]]
    w_ = hd & (np.abs(V[:, 1] - tip[1] + .02) < .12) & (V[:, 2] > tip[2] - .3) & (np.abs(V[:, 0]) < .3)
    for q, sg in zip(o['wing'], (-1, 1)): put(w_, q, V[:, 0] * sg)
    lp = hd & ((lips[0] > lips[0].max() * .15) | (lips[1] > lips[1].max() * .15))
    for q, sg in zip(o['mouth'], (-1, 1)): put(lp, q, V[:, 0] * sg)
    put(hd & x0 & (lips[0] > lips[0].max() * .15) & (V[:, 2] > tip[2] - .5), o['lip'][0], V[:, 1]); put(hd & x0 & (lips[1] > lips[1].max() * .15) & (V[:, 2] > tip[2] - .6), o['lip'][1], -V[:, 1]); put(hd & x0 & (V[:, 1] < mth - .1) & (V[:, 1] > mth - .9), o['chin'], V[:, 2] * .8 - V[:, 1])
    # ---- nắn theo viền ảnh ----
    idx = body; loc = -np.ones(NV, int); loc[idx] = np.arange(len(idx)); e = E[isb[E[:, 0]]]; A_ = sp.coo_matrix((np.ones(len(e)), (loc[e[:, 0]], loc[e[:, 1]])), shape=(len(idx),) * 2).tocsr(); A_.data[:] = 1; Lp = sp.diags(np.asarray(A_.sum(1)).ravel()) - A_; nL = sp.diags(1 / np.maximum(np.asarray(A_.sum(1)).ravel(), 1)) @ Lp
    def solve(con, val, w, al, be): 
        Cw = sp.coo_matrix((w, (con, con)), shape=Lp.shape).tocsr(); r = np.zeros((len(idx), val.shape[1])); np.add.at(r, con, val * w[:, None]); return sla.splu((Cw + al * nL.T @ nL + be * Lp + 1e-7 * sp.eye(len(idx))).tocsc()).solve(r)
    def contour(m, st):
        P_, N_ = [], []
        for k in cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0]:
            k = k[:, 0].astype(float)
            if len(k) < 60: continue
            pad = np.r_[k[-9:], k, k[:9]]; g = np.stack([np.convolve(pad[:, i], np.ones(9) / 9, 'same')[9:-9] for i in (0, 1)], 1); t = np.roll(g, -4, 0) - np.roll(g, 4, 0); n = np.stack([t[:, 1], -t[:, 0]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
            q = (k[::st] + n[::st] * 3).astype(int); q[:, 0] = q[:, 0].clip(0, Ww - 1); q[:, 1] = q[:, 1].clip(0, Hh - 1); f = m[q[:, 1], q[:, 0]] > 0; nn = n[::st].copy(); nn[f] *= -1; P_.append(k[::st]); N_.append(nn)
        return np.concatenate(P_), np.concatenate(N_)
    def sil(X):
        m = np.zeros((Hh, Ww), np.uint8); q = np.round(np.stack([X[:, 0], -X[:, 1]], 1) * 16).astype(np.int32)
        for f in F[BF]: cv2.fillConvexPoly(m, q[f], 1, cv2.LINE_8, 4)
        return m
    cP, cN = contour(mF, 2); tr = cKDTree(np.c_[cP, cN * 45]); Xs = X.copy(); lk = np.array(list(LM)); lv = np.array([LM[k] for k in lk]); foot = fw['L'] + fw['R']; grow = np.zeros(NV); gw = np.zeros(NV)
    ITER = 9
    for it in range(ITER):
        m = sil(X); mP, mN = contour(m, 4); n = fN(X); cand = idx[(np.abs(n[idx, 2]) < .75) & (hand[idx] < (.5 if it < 4 else 2)) & (foot[idx] < .3)]; vt = cKDTree(np.c_[X[cand, 0], -X[cand, 1]]); d, i = vt.query(mP); ok = d < 9; d2, j = tr.query(np.c_[mP, mN * 45]); ok &= (mP[:, 1] < fa_[3] - 190) | (np.abs(mP[:, 0] - cx) < 0) | (foot[cand[i]] < .02); ok &= (d2 < o.get('xa', 75) if it < 4 else d2 < 45) & ((mN * cN[j]).sum(1) > .4)
        vi = cand[i[ok]]; dl = (cP[j[ok]] - mP[ok]) * [1, -1]; t_ = it / (ITER - 1); w = np.where(hand[vi] > .5, .35, 1.); con = np.r_[loc[vi], loc[lk]]; val = np.r_[dl, lv - X[lk, :2]]; fv = np.where(isb & (foot > .6))[0]; con = np.r_[con, loc[fv]]; val = np.r_[val, np.zeros((len(fv), 2))]; D_ = solve(con, val, np.r_[w, np.full(len(lk), 6.), np.full(len(fv), .5)], 60 * (1 - t_) + 1.5, .6 * (1 - t_) + .02); X[idx, :2] += D_
        print(name, it, 'lệch viền TB', round(float(np.abs(dl).mean()), 1), 'khớp', int(ok.sum()), '/', len(ok), 'chồng', round(float((m & mF).sum() / (m | mF).sum()), 3), flush=True)
    # ---- độ dày trước sau: phồng theo mức nở của viền ----
    n = fN(Xs); q = idx[(np.abs(n[idx, 2]) < .35) & (hand[idx] < .3)]; g = ((X[q, :2] - Xs[q, :2]) * n[q, :2]).sum(1); g = np.clip(g, -14, 34); fz = np.where(hd & (n[:, 2] > .5) & (V[:, 1] < eyy + .55))[0]; con = np.r_[loc[q], loc[fz]]; m_ = solve(con, np.r_[g, np.zeros(len(fz))][:, None], np.r_[np.full(len(q), .3), np.full(len(fz), 5.)], .5, 1.)[:, 0]; X[idx, 2] += n[idx, 2] * m_
    ear = sum(np.linalg.norm(target(f'ears/{q}-ear-scale-incr'), axis=1) for q in 'lr'); ear = ear > ear.max() * .22
    # ---- ảnh ngang: chỉnh độ dày đầu và thân theo đường viền nhìn ngang (mặt quay sang trái ảnh) ----
    side_img = os.path.exists(f'{IMG}/{name}_s.png'); Xz_ = X.copy()
    if side_img:
        aS, mS = cut(f'{IMG}/{name}_s.png', True); aS = xoa_kinh(o, aS, 's') if o.get('kinh') else aS; aS = sach_da(aS, o.get('da', {}).get('s', [])); sS = spread(aS, sure(aS, mS, True), 5); (e_v, c_v) = o['sv']; ka = (c_v - e_v) / (o['chin'][1] - o['eye'][0][1]); kd = (o['sole'] - c_v) / (fa_[3] - o['chin'][1]); vs = lambda v: np.where(v < o['chin'][1], e_v + (v - o['eye'][0][1]) * ka, c_v + (v - o['chin'][1]) * kd)
        rows = np.arange(100, o['hip'][1] - 40, 6); tor = c['hips'] + c['spine']; dat = []
        for v in rows:
            hdr = v < o['chin'][1] - 6; g = isb & (np.abs(-X[:, 1] - v) < 9) & ((head > .6) if hdr else (tor > .8)) & (np.abs(X[:, 0] - cx) < (70 if hdr else 110 if v < o['hip'][1] - 330 else 400))
            l = np.where(mS[int(vs(v))])[0]
            if g.sum() < 4 or len(l) < 9 or (not hdr and v < o['neck'][1] + 70): continue
            dat.append((v, X[g, 2].max(), X[g, 2].min(), l[0], min(l[-1], o['back'] if hdr else 1e9), hdr))
        print(name, 'hàng', len(dat)); dat = np.array(dat, float); hh = dat[:, 5] > 0
        for m_ in (hh, ~hh):
            for q in range(1, 5): p_ = np.pad(dat[m_, q], 3, 'edge'); dat[m_, q] = np.convolve(p_, np.array([1, 2, 3, 4, 3, 2, 1]) / 16, 'same')[3:-3]
        u0 = np.median((dat[hh, 3] + dat[hh, 4] + dat[hh, 1] + dat[hh, 2]) / 2); dz = np.zeros(NV); wt_ = np.zeros(NV); print(name, 'dày đầu ảnh/lưới', round(float(((dat[hh, 4] - dat[hh, 3]) / (dat[hh, 1] - dat[hh, 2])).mean()), 2), 'thân', round(float(((dat[~hh, 4] - dat[~hh, 3]) / (dat[~hh, 1] - dat[~hh, 2])).mean()), 2))
        for m_, sel in ((hh, hd & (-X[:, 1] < o['chin'][1] - 6)), (~hh, isb & (tor > .9) & (-X[:, 1] > o['neck'][1] + 70) & (-X[:, 1] < o['hip'][1] - 60))):
            v_ = -X[:, 1]; I_ = [np.interp(v_, dat[m_, 0], dat[m_, q]) for q in range(5)]; t_ = np.clip((X[:, 2] - I_[2]) / (I_[1] - I_[2]), 0, 1); I_[4] = I_[4] - (0 if m_ is hh else 14); I_[3] = I_[3] + (0 if m_ is hh else 34 * np.clip((v_ - o['neck'][1]) / 300, 0, 1)); zn = (u0 - I_[4]) * (1 - t_) + (u0 - I_[3]) * t_
            if m_ is hh:  # giữ tai đúng chỗ như ảnh ngang
                ez = X[ear, 2].mean(); te = np.clip((ez - I_[2]) / (I_[1] - I_[2]), .2, .7); ze = u0 - o['ear']; zn = np.where(t_ < te, (u0 - I_[4]) + (ze - (u0 - I_[4])) * t_ / te, ze + ((u0 - I_[3]) - ze) * (t_ - te) / (1 - te))
            d_ = np.clip(zn - X[:, 2], -130, 130); dz[sel] = d_[sel]; wt_[sel] = 1 if m_ is hh else .5
        nk = isb & (head + tor > .7) & (np.abs(X[:, 0] - cx) < 60) & (fN(X)[:, 2] < -.2) & (-X[:, 1] > o['chin'][1] - 6) & (-X[:, 1] < o['neck'][1] + 70)   # gáy: ôm sát ảnh ngang
        for i in np.where(nk)[0]:
            l = np.where(mS[int(vs(-X[i, 1]))])[0]; dz[i] = np.clip(u0 - l[-1] - X[i, 2], -90, 90); wt_[i] = 5
        LG = np.array(o['leg'], float) * 1.152; leg_ = c['Lth'] + c['Rth'] + c['Lsn'] + c['Rsn']
        for s in 'LR':
            sd = isb & (leg_ > .75) & (foot < .4) & ((X[:, 0] > cx) == (s == 'L')); v_ = vs(-X[:, 1]); yy_ = X[sd, 1]; o_ = np.argsort(yy_); b_ = np.linspace(yy_.min(), yy_.max(), 25); lo_, hi_ = [], []
            for y_ in b_: k = np.abs(yy_ - y_) < 22; z_ = X[sd, 2][k]; lo_.append(np.percentile(z_, 2)); hi_.append(np.percentile(z_, 98))
            t_ = (X[:, 2] - np.interp(X[:, 1], b_, lo_)) / np.maximum(np.interp(X[:, 1], b_, hi_) - np.interp(X[:, 1], b_, lo_), 1); f_, k_ = np.interp(v_, LG[:, 0], LG[:, 1]), np.interp(v_, LG[:, 0], LG[:, 2]); dz[sd] = np.clip((u0 - k_) * (1 - t_) + (u0 - f_) * t_ - X[:, 2], -130, 130)[sd]; wt_[sd] = 1
        q = np.where(wt_ > 0)[0]; dd = solve(loc[q], dz[q][:, None], wt_[q], 3., .05)[:, 0]; X[idx, 2] += dd
        if o.get('nghieng') and o.get('z') and o['sex'] == 'female':  # ngực phẳng tự nhiên dưới lớp áo
            g = isb & (tor > .55) & (fN(X)[:, 2] > -.1) & (-X[:, 1] > o['neck'][1] + 50) & (-X[:, 1] < o['hip'][1] - 120); X[:, 2] = smooth(X[:, 2:], 22, g[:, None])[:, 0]
        if os.environ.get('DO'):
            for i in range(0, len(dat), 6): v = dat[i, 0]; g = isb & (np.abs(-X[:, 1] - v) < 9) & (head + tor > .8); g2 = g & (np.abs(X[:, 0] - cx) > 110); print(int(v), 'cũ', dat[i, 1:3].round(), 'ảnh', (u0 - dat[i, 3:5]).round(), 'mới', X[g & ~g2, 2].max().round(), X[g & ~g2, 2].min().round(), 'hông', (X[g2, 2].max().round(), X[g2, 2].min().round()) if g2.any() else '')
    if side_img and os.environ.get('NGANG'):  # so khối đầu với ảnh ngang
        q_ = np.stack([u0 - X[:, 2], vs(-X[:, 1])], 1); mm = np.zeros((Hh, Ww), np.uint8)
        for f in F[BF][(head[F[BF]].min(1) > .3) | (tor[F[BF]].min(1) > .5)]: cv2.fillConvexPoly(mm, np.round(q_[f] * 16).astype(np.int32), 1, cv2.LINE_8, 4)
        g = cv2.imread(f'{IMG}/{name}_s.png'); ed = cv2.morphologyEx(mm, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)); es_ = cv2.morphologyEx(mS, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)); g[es_ > 0] = (0, 220, 0); g[ed > 0] = (0, 0, 255); cv2.imwrite(f'{OUT}/{name}_ngang.png', g[60:760, 600:1200])
    toc = lam_toc(o, name, X, u0, vs, aF, aB) if o.get('duoi') else None
    # mắt đi theo mí mắt
    et = cKDTree(Xs[idx]); mv = np.zeros((NV, 3))
    eyes = [np.unique(F[G == f'helper-{s}-eye']) for s in 'rl']
    for ids, p in zip(eyes, o['eye']): ce = X[ids].mean(0); near = idx[np.linalg.norm(Xs[idx] - Xs[ids].mean(0), axis=1) < o['eyew'] * .75]; r = (X[ids, 0].max() - X[ids, 0].min()) / 2; k = o['eyew'] / 2 / r * .98; X[ids] = (X[ids] - ce) * k + [p[0], -p[1], ce[2] + (X[near, 2] - Xs[near, 2]).mean()]
    I = X[:, :2] * [1, -1]   # toạ độ ảnh của từng đỉnh, giữ lại để phủ ảnh
    Y = X.copy()
    if side_img and (not o.get('z') or o.get('nghieng')): Y = dau_mem(o, name, V, X, segs[1][1], head, ear, lk, eyes, isb, u0, vs); Yd = Y.copy()
    if side_img and (not o.get('z') or o.get('nghieng')):  # toạ độ phủ ảnh trước của mặt: theo khối mềm, chỉnh trơn để mắt mũi miệng trúng đúng nét trong ảnh
        from scipy.interpolate import RBFInterpolator
        hx = np.where(isb & (head > .02))[0]; vien = np.random.default_rng(4).choice(np.where(hd & ~ear & (np.abs(X[:, 0] - cx) > 78) | hd & (-X[:, 1] < o['eye'][0][1] - 75))[0], 160, replace=False); pi = np.r_[lk, vien]; pt_ = np.r_[lv, X[vien, :2]]; _, u1 = np.unique(np.round(Y[pi, :2], 1), axis=0, return_index=True); pi, pt_ = pi[u1], pt_[u1]
        fr_ = RBFInterpolator(Y[pi, :2] / 100, pt_ - Y[pi, :2], kernel='thin_plate_spline', smoothing=.002, degree=1); mi = np.clip((X[hx, 2] - (u0 - o['ear'])) / 30, 0, 1) * np.clip((head[hx] - .5) / .4, 0, 1); I2 = (Y[hx, :2] + fr_(Y[hx, :2] / 100)) * [1, -1]; I[hx] = I[hx] * (1 - mi[:, None]) + I2 * mi[:, None]
        print(name, 'mốc mặt lệch', round(float(np.linalg.norm(I[lk] * [1, -1] - lv, axis=1).mean()), 2), 'px')
    if o.get('open'):  # khoét lỗ miệng gọn theo elip, mép kéo về đúng đường viền môi
        em = np.array([(o['mouth'][0][0] + o['mouth'][1][0]) / 2, -(o['lip'][0][1] + o['lip'][1][1]) / 2]); rm = np.array([(o['mouth'][1][0] - o['mouth'][0][0]) / 2 * 1.06, (o['lip'][1][1] - o['lip'][0][1]) / 2 * .98]); el = lambda p: np.linalg.norm((p[:, :2] - em) / rm, axis=1)
        FB = F[BF]; P_ = I * [1, -1]; fr0 = X[lp & (np.abs(X[:, 0] - mc_(o)[0]) < 14)][:, 2].max(); lo_m = (el(P_[FB].mean(1)) < 1.0) & (X[FB].mean(1)[:, 2] > fr0 - 120); keep_m = ~lo_m
        bd_ = np.intersect1d(FB[lo_m], FB[keep_m]); ee_ = el(P_[bd_]); g_ = bd_[(ee_ > .5) & (ee_ < 1.6)]; dv = (P_[g_] - em) / el(P_[g_])[:, None] + em - P_[g_]; Y[g_, :2] += dv; I[g_] += dv * [1, -1]
    # giày: nặn theo khuôn, ảnh chiếu xiên từ trên xuống cho khớp mũi giày trong ảnh
    Ib = I.copy(); gy = -(fa_[3] - 20.); u_ = 1.7 / (fa_[3] - fa_[1] - 20)   # mét trên điểm ảnh
    for s in 'LR':
        an, toe = P(o['an'], s), P(o['toe'], s); sd = isb & ((X[:, 0] > cx) == (s == 'L')); f = sd & (fw[s] > .55); vz, vy, vx = V[:, 2], V[:, 1], V[:, 0]; t = np.clip((vz - vz[f].min()) / (vz[f].max() - vz[f].min()), 0, 1); an_y = an[1] - gy; L = (o.get('giay', .285) if not o.get('mask') else .158 * o['h']) / u_; za = X[sd & (fw[s] > .2) & (fw[s] < .7), 2].mean(); z_ = za - .27 * L + t * L; cxl = an[0] + (toe[0] - an[0]) * np.clip((t - .27) / .73, -.4, 1) * 1.05
        ax_ = np.polyfit(vz[f], vx[f], 1); lat = vx - np.polyval(ax_, vz); y0 = vy[f].min(); hgt = np.maximum(vy - y0, 0); tb = np.linspace(0, 1, 21); hm = np.array([hgt[f][np.abs(t[f] - q) < .05].max(initial=.1) for q in tb]); wm = np.array([np.abs(lat[f][np.abs(t[f] - q) < .05]).max(initial=.1) for q in tb]); hr = np.clip(hgt / np.interp(t, tb, hm), 0, 1.6); th_ = np.arctan2(hr * 1.5 - .4, lat / np.interp(t, tb, wm)); hw_ = np.interp(t, [0, .06, .3, .5, .72, .9, .97, 1], [.022, .036, .038, .040, .053, .048, .036, .018]) / u_; hh = np.interp(t, [0, .1, .32, .48, .72, .92, 1], [.105, .12, .13, .105, .082, .07, .05]) / u_; so = .026 / u_
        sp_ = lambda a, e_: np.sign(a) * np.abs(a) ** e_; up = np.sin(th_) > 0; nx = cxl + hw_ * sp_(np.cos(th_), np.where(up, .8, .3)); ny = gy + np.where(up, so + (hh - so) * sp_(np.sin(th_), .85), so + so * sp_(np.sin(th_), .3)); k = np.clip((fw[s] - .25) / .5, 0, 1) * sd * np.clip((hh * 1.5 - (X[:, 1] - gy)) / (hh * .35) + (t > .4) * 3, 0, 1); k = smooth(k, 2)
        Y = Y * (1 - k[:, None]) + np.stack([nx, ny, z_], 1) * k[:, None]; e_ = np.percentile(z_[f], 99) - za; sh = (gy - (-fa_[3] + 4)) / e_; q = np.stack([nx, -(ny - np.maximum(z_ - za, 0) * sh)], 1); I = I * (1 - k[:, None]) + q * k[:, None]; q = np.stack([nx, -ny - 6], 1); Ib = Ib * (1 - k[:, None]) + q * k[:, None]
    for s in 'LR':  # mũi giày: trải phẳng vùng ngón chân rồi bọc lên khối lồi, không còn khe ngón
        f = isb & (fw[s] > .55) & ((X[:, 0] > cx) == (s == 'L')); vz = V[:, 2]; t = (vz - vz[f].min()) / np.ptp(vz[f]); e_ = mui_giay(F[BF], f & (t > .45), V, Y)
        Y += e_; I += np.c_[e_[:, 0], -e_[:, 1]]; Ib += np.c_[e_[:, 0], -e_[:, 1]]
    lo, sc = Y[idx, 1].min(), o['h'] / (Y[idx, 1].max() - Y[idx, 1].min())
    jn = {}  # khớp ở toạ độ mới
    zj = lambda p, r=40: (lambda q: (q[:, 2].min() + q[:, 2].max()) / 2 if len(q) else 0)(X[idx][np.linalg.norm(X[idx, :2] - p, axis=1) < r])
    for s in 'LR':
        for k in ('sh', 'el', 'wr', 'hip', 'kn', 'an'): p = P(o[k], s); jn[s + k] = np.array([*p, zj(p)])
    p = np.array([o['neck'][0], -o['neck'][1] + 18.]); jn['neck'] = np.array([*p, zj(p)]); p = np.array([cx, -o['hip'][1] + 95.]); jn['spine'] = np.array([*p, zj(p)]); jn['hips'] = np.array([cx, -o['hip'][1], jn['Lhip'][2]])
    # ---- hạ tay thẳng xuống làm tư thế nghỉ ----
    smX = smooth(np.where(foot[:, None] > .3, Y, X), 18); n1 = fN(smX); mc = np.array([*[(a + b) / 2 for a, b in zip(*o['mouth'])]]) * [1, -1]; inm = hd & (np.linalg.norm(X[:, :2] - mc, axis=1) < 60) & (X[:, 2] > np.percentile(X[hd, 2], 45)); n1 = smooth(n1, 14); n1 /= np.maximum(np.linalg.norm(n1, axis=1, keepdims=True), 1e-6); n1[inm] = [0, 0, 1]; arm_ = c['Lua'] + c['Rua'] + c['Lfa'] + c['Rfa']; bd = (c['hips'] + c['spine']) * 150 + (c['Lth'] + c['Rth']) * 105 + (c['Lsn'] + c['Rsn']) * 75 + arm_ * 48 - (hw['L'] + hw['R']) * 26 - foot * 60; bd = smooth(np.clip(bd, 0, 150), 4)
    for s in 'LR':
        sg = 1 if s == 'L' else -1; wa = np.clip(c[s + 'ua'] + c[s + 'fa'], 0, 1); a, b, w = jn[s + 'sh'], jn[s + 'el'], jn[s + 'wr']; R1 = between(b - a, np.array([sg * .17, -1, 0])); R2 = between(R1 @ (w - b), np.array([sg * .06, -1, .06])); b2 = a + R1 @ (b - a); q1 = (Y - a) @ R1.T + a; q2 = (q1 - b2) @ R2.T + b2; wf = c[s + 'fa'][:, None]; wu = c[s + 'ua'][:, None]; Y = Y * (1 - wf - wu) + q1 * wu + q2 * wf; jn[s + 'el'] = b2; jn[s + 'wr'] = b2 + R2 @ (R1 @ (w - b))
    tU, tV, tW = np.zeros(NV), np.zeros(NV), np.zeros(NV)
    if side_img and o.get('tay'):  # mặt ngoài cánh tay lấy từ ảnh ngang (tay buông), dò theo vai - khuỷu - cổ tay
        TA = np.array(o['tay'], float); nY = fN(smooth(Y, 3))
        for s, sg in (('L', 1), ('R', -1)):
            wa = np.clip(c[s + 'ua'] + c[s + 'fa'] - hw[s], 0, 1); g = isb & (wa > .6); y_ = -Y[:, 1]; hs_ = [-jn[s + k][1] for k in ('sh', 'el', 'wr')]; v_ = np.interp(y_, [hs_[0] - 100, *hs_, hs_[2] + 60], [o['tayc'][0] - 100, *o['tayc'], o['tayc'][2] + 60]); b_ = np.linspace(hs_[0] - 10, hs_[2] + 10, 24); lo_, hi_ = [], []
            for q in b_: z_ = Y[g & (np.abs(y_ - q) < max(22, np.sort(np.abs(y_[g] - q))[12])), 2]; lo_.append(np.percentile(z_, 3)); hi_.append(np.percentile(z_, 97))
            t_ = np.clip((np.interp(y_, b_, hi_) - Y[:, 2]) / (np.interp(y_, b_, hi_) - np.interp(y_, b_, lo_)), .03, .97); f_, k_ = np.interp(v_, TA[:, 0], TA[:, 1]), np.interp(v_, TA[:, 0], TA[:, 2]); m_ = isb & ((X[:, 0] > cx) == (s == 'L'))
            tU[m_] = (f_ + t_ * (k_ - f_))[m_]; tV[m_] = v_[m_]; tW[m_] = (np.clip((nY[:, 0] * sg - .3) / .3, 0, 1) * np.clip(wa * 1.6 - .5, 0, 1) * np.clip((y_ - hs_[0] + (80 if o.get('z') else 25)) / 50, 0, 1) * np.clip((hs_[2] + 12 - y_) / 24, 0, 1))[m_]
        tW = smooth(tW, 1)
    z0 = jn['hips'][2]; fix = lambda p: (p - np.array([cx, lo, z0])) * sc * np.array([-1, 1, -1]); Y = an_tai(Y, ear, hd, fN(Y), cx) if o.get('antai') else Y; Q = fix(Y); jn = {k: fix(v) for k, v in jn.items()}; N = normals(Q, F[BF])
    if (not o.get('z') or o.get('nghieng')):  # hướng bề mặt của mặt: trộn với khối bầu trơn, ảnh chụp đã có sẵn bóng của mũi má
        wn = smooth(np.where(isb & (head > .6) & ~ear, 1., 0.), 3); hc_ = Q[isb & (head > .8)]; ce = (hc_.min(0) + hc_.max(0)) / 2; ra_ = np.ptp(hc_, axis=0) / 2; el_ = (Q - ce) / ra_ ** 2; el_ /= np.linalg.norm(el_, axis=1, keepdims=True) + 1e-9; Ns = smooth(N, 10); Ns /= np.linalg.norm(Ns, axis=1, keepdims=True) + 1e-9; mx_ = Ns * .5 + el_ * .5; N = N * (1 - wn[:, None] * .5) + mx_ * wn[:, None] * .5; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    # ---- phủ ảnh ----
    R = o['tex']; mp = np.zeros((R, R, 2), np.float32); mb = mp.copy(); nm = np.zeros((R, R, 3), np.float32); reg = np.zeros((R, R), bool); hdm = np.zeros((R, R), np.float32); zt = hdm.copy(); bdt = hdm.copy(); sdt = hdm.copy(); lgt = hdm.copy(); zs_ = hdm.copy(); inner = np.zeros((R, R), np.float32)
    zt_ = Yd[:, 2] if side_img and (not o.get('z') or o.get('nghieng')) else X[:, 2]
    tmp_ = np.zeros((R, R, 3), np.float32); tat = np.stack([tU, tV, tW], 1); use = np.where(~(lips[0][F[BF]].min(1) > 1e9))[0]; earz = np.percentile(X[ear, 2], 80); sdv = smooth(np.where(isb & (head > .35) & (-X[:, 1] < o['chin'][1] + o.get('ha', -15 if o.get('duoi') or o.get('nen') and (not o.get('z') or o.get('nghieng')) else 25)), 1., 0.), 2); frv = smooth(np.where(isb & (head > .5) & ~ear, np.clip((X[:, 2] - earz) / 8 + 1, 0, 1), 0.), 3); lgv = smooth(np.where(foot > .1, 0, np.clip(c['Lth'] + c['Rth'] + c['Lsn'] + c['Rsn'], 0, 1)), 3) if side_img else np.zeros(NV); hf = np.clip(head, 0, 1) * np.where(ear, .55, 1)
    Ft, Tt = F[BF], VT[FT[BF]] * [R, -R] + [0, R]
    for fi in range(len(Ft)):
        for tri in ((0, 1, 2), (0, 2, 3)):
            q = Tt[fi][list(tri)]; ia = Ft[fi][list(tri)]; x_0, y_0 = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0); x_1, y_1 = np.minimum(np.ceil(q.max(0)).astype(int) + 2, R); xx, yy = np.meshgrid(np.arange(x_0, x_1) + .5, np.arange(y_0, y_1) + .5); d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
            if abs(d) < 1e-9: continue
            l0 = ((q[1, 1] - q[2, 1]) * (xx - q[2, 0]) + (q[2, 0] - q[1, 0]) * (yy - q[2, 1])) / d; l1 = ((q[2, 1] - q[0, 1]) * (xx - q[2, 0]) + (q[0, 0] - q[2, 0]) * (yy - q[2, 1])) / d; l2 = 1 - l0 - l1; ok = (l0 > -.1) & (l1 > -.1) & (l2 > -.1)
            if ok.any(): L = np.stack([l0[ok], l1[ok], l2[ok]], 1); iy, ix = yy[ok].astype(int), xx[ok].astype(int); mp[iy, ix] = L @ I[ia]; mb[iy, ix] = L @ Ib[ia]; nm[iy, ix] = L @ n1[ia]; hdm[iy, ix] = L @ hf[ia]; zt[iy, ix] = L @ frv[ia]; sdt[iy, ix] = L @ sdv[ia]; bdt[iy, ix] = L @ bd[ia]; lgt[iy, ix] = L @ lgv[ia]; zs_[iy, ix] = L @ zt_[ia]; tmp_[iy, ix] = L @ tat[ia]; reg[iy, ix] = 1
    nm /= np.maximum(np.linalg.norm(nm, axis=2, keepdims=True), 1e-6); side = 1 - np.abs(nm[..., 2]); off = 9 * side ** 3 + bdt * np.clip(.55 - np.abs(nm[..., 2]), 0, 1) * np.clip(1 - hdm * 2, 0, 1) + 26 * side ** 1.5 * np.clip(hdm * 2 - 1, 0, 1); ofs = np.stack([nm[..., 0], -nm[..., 1]], -1) * off[..., None]; mq, mr = mp - ofs, mb - ofs; fr = np.clip(zt * 1.6 - .3, 0, 1); yk = fr * np.clip((mp[..., 1] - o['eye'][0][1] + 61) / 30, 0, 1) * np.clip((o['chin'][1] - 15 - mp[..., 1]) / 20, 0, 1)
    ria = np.zeros((R, R), bool)
    for sg, x0_ in zip((1, -1), o['side']): d_ = (x0_ - mq[..., 0]) * sg; ria |= (d_ > -7) & (yk > .15); soft = np.where(d_ > -12, -12 * np.exp(-(d_ + 12) / 12) , d_); mq[..., 0] += (x0_ - sg * soft - mq[..., 0]) * yk
    sm_ = lambda a, mq=mq: cv2.remap(a, mq[..., 0].astype(np.float32), mq[..., 1].astype(np.float32), cv2.INTER_AREA if 0 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    wF = np.maximum(np.clip((nm[..., 2] + .12) / .24, 0, 1), fr)[..., None]; pre = lambda a: cv2.GaussianBlur(a, (0, 0), .8) if R < 2000 else a; col = sm_(pre(sF)) * wF + sm_(pre(sB), mr) * (1 - wF)
    if side_img:  # hai bên đầu lấy từ ảnh ngang
        us = (u0 - zs_).astype(np.float32); vt_ = vs(mp[..., 1]).astype(np.float32); ox_ = (nm[..., 0] * np.sign(mp[..., 0] - cx)) > 0; wS = np.clip((np.abs(nm[..., 0]) - .08) / .2, 0, 1) * np.clip(sdt * 1.5 - .4, 0, 1) * np.clip((us - o['sx']) / (45 if o.get('nen') and (not o.get('z') or o.get('nghieng')) else 16), 0, 1); wS = np.maximum(wS, np.clip((np.abs(nm[..., 0]) - .62) / .2, 0, 1) * ox_ * np.clip(lgt * 2 - 1, 0, 1) * np.clip((vt_ - o['leg'][1][0] * 1.152) / 60, 0, 1)); wS = cv2.GaussianBlur(wS * reg, (0, 0), 2)[..., None]; rS = lambda a: cv2.remap(a, us, vt_, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); col = col * (1 - wS) + rS(pre(sS)) * wS
        wT = cv2.GaussianBlur(tmp_[..., 2] * reg, (0, 0), 1.5)[..., None]; rT = lambda a: cv2.remap(a, tmp_[..., 0], tmp_[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); col = col * (1 - wT) + rT(pre(sS)) * wT
        if R > 1100:  # dải thái dương ảnh trước bị kéo giãn: hoà màu trơn giữa ảnh trước và ảnh ngang
            yc_ = o['chin'][1] - (mp[..., 0] - cx) ** 2 * .009; ham = (hdm > .45) & (mp[..., 1] > yc_ - 9) & (mp[..., 1] < o['chin'][1] + 26) & (np.abs(mp[..., 0] - cx) < 62) & (mp[..., 1] > o['mouth'][0][1] + 26)  # gầm cằm: ảnh trước lẫn bóng cổ
            h_ = reg & (wS[..., 0] < .97) & (ria | ham); h_ = cv2.dilate(h_.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & reg; ys, xs = np.where(h_); n = len(ys); print(name, 'hoà thái dương', n)
            if n:
                ix = -np.ones((R, R), int); ix[ys, xs] = np.arange(n); B_ = np.zeros((n, 3)); dg = np.zeros(n); rw, cl = [], []; lo_c = cv2.GaussianBlur(col.astype(np.float32), (0, 0), 2)
                for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): y2, x2 = ys + dy, xs + dx; k = reg[y2, x2]; dg += k; i2 = ix[y2, x2]; u = k & (i2 >= 0); rw.append(np.where(u)[0]); cl.append(i2[u]); w = k & (i2 < 0); B_[w] += lo_c[y2[w], x2[w]]
                rw, cl = np.concatenate(rw), np.concatenate(cl); A2 = sla.splu((sp.diags(dg + 1e-6) - sp.coo_matrix((np.ones(len(rw)), (rw, cl)), shape=(n, n))).tocsc()); hat = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, (R, R)).astype(np.float32), (0, 0), 1.1) * 9; col[ys, xs] = A2.solve(B_) + hat[ys, xs][:, None]
    col = np.clip(col, 0, 255) * o.get('sang', 1.35 if o.get('mask') else 1); col = np.where(col > 200, 200 + 55 * (1 - np.exp(-(col - 200) / 55)), col)
    col = col[..., ::-1] / 255.
    lum = lambda a: cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32); hp = lambda a: (lambda g: np.clip(cv2.GaussianBlur(g, (0, 0), 1.2) - cv2.GaussianBlur(g, (0, 0), 14), -34, 34))(lum(a)); height = sm_(hp(sF)) * wF[..., 0] + sm_(hp(sB), mr) * (1 - wF[..., 0])
    if side_img: height = height * (1 - wS[..., 0]) + rS(hp(sS)) * wS[..., 0]; height = height * (1 - wT[..., 0]) + rT(hp(sS)) * wT[..., 0]
    red = np.clip((col[..., 0] - np.maximum(col[..., 1], col[..., 2]) * 1.9) * 7, 0, 1); rough = np.where((hdm > .5) & (col.max(2) > .3), .62, .88) - .42 * red * (1 if o.get('z') else .4)
    def dil(a, n=10):
        a = a.copy(); f = reg.copy()
        for _ in range(n):
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): g_ = np.roll(f, (dy, dx), (0, 1)); w = g_ & ~f; a[w] = np.roll(a, (dy, dx), (0, 1))[w]; f = f | w
        return a
    if o.get('nghieng') and o.get('z'): os.makedirs(OUT, exist_ok=True); np.savez_compressed(f'{OUT}/{name}_map.npz', p=mp.astype(np.float16), h=hdm.astype(np.float16), r=reg)
    os.makedirs(OUT, exist_ok=True); im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)); im(dil(col)).save(f'{OUT}/{name}_c.jpg', quality=88); im(dil(rough)).convert('RGB').resize((512, 512)).save(f'{OUT}/{name}_r.jpg', quality=78)
    hsv = cv2.cvtColor((np.clip(col, 0, 1) * 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32); hh_, sa, va = hsv[..., 0], hsv[..., 1] / 255, hsv[..., 2] / 255; soft = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
    for k, (kind, tint, mul) in o.get('mau', {}).items():  # đổi màu áo để có nhiều phiên bản
        m_ = soft(va, .38, .5) * soft(.30 - sa, 0, .07) if kind == 'ao' else soft(hh_, 17, 20) * soft(58 - hh_, 0, 5) * soft(sa, .08, .14); m_ = cv2.GaussianBlur((m_ * (hdm < .15)).astype(np.float32), (0, 0), 1.2)[..., None]; g_ = col.mean(2, keepdims=True); im(dil(col * (1 - m_) + g_ * np.array(tint) * mul * m_)).resize((1024, 1024)).save(f'{OUT}/{name}_c_{k}.jpg', quality=84)
    h = dil(height * np.where(hdm > .5, .45 if o.get('z') else .14, 1)) * .03 * (R / 1024) ** .5; gx, gy = np.roll(h, -1, 1) - np.roll(h, 1, 1), np.roll(h, 1, 0) - np.roll(h, -1, 0); nn = np.stack([-gx, -gy, np.ones_like(h)], 2); nn /= np.linalg.norm(nn, axis=2, keepdims=True); im(nn * .5 + .5).resize((1024, 1024)).save(f'{OUT}/{name}_n.jpg', quality=84)
    ec = np.array([(o['eye'][0][0] + o['eye'][1][0]) / 2, (o['eye'][0][1] + o['eye'][1][1]) / 2]); bxs = [int(ec[0] - 80), int(ec[1] - 40), int(ec[0] + 80), int(ec[1] + 200)]; em_ = aF[bxs[1]:bxs[3], bxs[0]:bxs[2], ::-1].astype(np.float32); em_[90:] *= .82 if o.get('z') else 1; Image.fromarray(em_.astype(np.uint8)).resize((512, 768), Image.LANCZOS).save(f'{OUT}/{name}_e.jpg', quality=90)
    # ---- xuất ----
    def pack(faces, fts, nrm, w, uv):
        key = np.stack([faces.ravel(), fts.ravel()], 1); u, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(faces.shape); return dict(pos=Q[u[:, 0]], nor=nrm[u[:, 0]], uv=uv(u), wt=w[u[:, 0]], idx=np.concatenate([inv[:, [0, 1, 2]], inv[:, [0, 2, 3]]]))
    keep = np.ones(len(BF), bool)
    if o.get('open'):  # bỏ khoang miệng, thay bằng tấm răng lấy từ ảnh
        keep = keep_m; Z_ = Yd if side_img else X; fc_ = fN(Z_); fr0 = Z_[lp & (np.abs(X[:, 0] - mc[0]) < 14)][:, 2].max(); vv_ = hd & (fc_[:, 2] > .15) & (el(I * [1, -1]) > .97) & (el(I * [1, -1]) < 2.2) & (Z_[:, 2] > fr0 - 75); print(name, 'khoét miệng', int((~keep).sum()), 'mặt')
    main = pack(F[BF][keep], FT[BF][keep], N, CW, lambda u: VT[u[:, 1]]); H1 = np.zeros((NV, len(BONES))); H1[:, 2] = 1; es = np.isin(G, ['helper-l-eye', 'helper-r-eye']); misc = pack(F[es], FT[es], normals(Q, F[es]), H1, lambda u: np.stack([(I[u[:, 0], 0] - bxs[0]) / 160, 1 - (I[u[:, 0], 1] - bxs[1]) / 240], 1))
    if o.get('open'):
        from scipy.interpolate import RBFInterpolator as RB_
        na, nr = 28, 7; ra_ = np.r_[0, np.linspace(.2, 1.03, nr)]; th = np.arange(na) / na * 2 * np.pi; pg = np.r_[[em], *[em + rm * r * np.stack([np.cos(th), np.sin(th)], 1) for r in ra_[1:]]]; rr = np.r_[0, np.repeat(ra_[1:], na)]
        q0 = np.c_[(I * [1, -1])[vv_], Z_[vv_, 2]]; dx_ = (Z_[vv_, :2] - q0[:, :2]).mean(0); f0 = RB_(q0[:, :2] / 100, q0[:, 2], kernel='thin_plate_spline', smoothing=.02, neighbors=min(60, len(q0))); z_ = np.minimum(f0(pg / 100), fr0 + 2) - 3 - 60 * np.clip(rr - 1, 0, 1) - 6 * np.abs(pg[:, 0] - em[0]) / rm[0] - 30 * np.clip(1 - rr ** 2, 0, 1) ** .6; p_ = np.c_[pg, z_]; b_ = len(misc['pos']); np_ = len(p_)
        tr_ = [[0, 1 + k, 1 + (k + 1) % na] for k in range(na)]; q_ = []
        for r in range(nr - 1):
            for k in range(na): a, b = 1 + r * na + k, 1 + r * na + (k + 1) % na; tr_ += [[a, a + na, b + na], [a, b + na, b]]
        tr_ = np.array(tr_) + b_
        misc = dict(pos=np.r_[misc['pos'], fix(p_ + [*dx_, 0])], nor=np.r_[misc['nor'], np.tile([0, 0, -1.], (np_, 1))], uv=np.r_[misc['uv'], np.stack([(p_[:, 0] - bxs[0]) / 160, 1 - (-p_[:, 1] - bxs[1]) / 240], 1)], wt=np.r_[misc['wt'], np.tile(np.eye(len(BONES))[2], (np_, 1))], idx=np.r_[misc['idx'], tr_])
    piv = dict(hips=jn['hips'], spine=jn['spine'], head=jn['neck'], **{s + b: jn[s + k] for s in 'LR' for b, k in (('ua', 'sh'), ('fa', 'el'), ('th', 'hip'), ('sn', 'kn'))}); fe = Q[np.concatenate(eyes), 1].mean(); q = Q[idx][Q[idx, 1] > fe]
    info = dict(bones=BONES, piv={b: [round(float(x), 4) for x in piv[b]] for b in BONES}, wr=[round(float(x), 4) for x in jn['Rwr']], eye=round(float(fe), 4), hc=[0, round(float(fe) + .015, 4), round(float((q[:, 2].min() + q[:, 2].max()) / 2), 4)], z=o.get('z', 0), tris=o['tris'])
    b64 = lambda a, t: base64.b64encode(np.asarray(a, t).tobytes()).decode()
    def out(d): t4 = np.argsort(-d['wt'], 1)[:, :4]; w4 = np.take_along_axis(d['wt'], t4, 1); w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-9); return dict(pos=b64(d['pos'], 'f4'), nor=b64(d['nor'], 'f4'), uv=b64(d['uv'], 'f4'), si=b64(t4, 'u1'), sw=b64(w4, 'f4'), idx=b64(d['idx'], 'u4'))
    dt = dict(info=info, main=out(main), misc=out(misc))
    if o.get('kinh'): info['kinh'] = [[[round(float(x), 4) for x in p] for p in fix(q)] for q in gong_kinh(o, u0, vs)]
    if toc: pt, nt, ut, it_ = toc; dt['hair'] = out(dict(pos=fix(pt), nor=nt * [-1, 1, -1], uv=ut, wt=np.tile(np.eye(len(BONES))[2], (len(pt), 1)), idx=it_))
    json.dump(dt, open(f'{OUT}/{name}.json', 'w')); m = sil(np.c_[I[:, 0], -I[:, 1], X[:, 2]]); g = aF.copy(); g[(m > 0) & (mF == 0)] = (0, 0, 255); g[(m == 0) & (mF > 0)] = (255, 0, 0); cv2.imwrite(f'{OUT}/{name}_khop.png', cv2.resize(g, None, fx=.4, fy=.4)); print(name, 'xong')
if __name__ == '__main__' and sys.argv[4] != 'cat': build(sys.argv[4])
