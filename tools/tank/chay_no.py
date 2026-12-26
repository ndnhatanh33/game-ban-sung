"""Mô phỏng chất khí 3D (nổ, lửa) rồi dựng thành chuỗi khung hình cho game.
Kênh: R = độ đặc, G = lửa phát sáng, B = độ sáng khói (đã nhân độ đặc).
Dùng: python chay_no.py no|lua|dat|khoi|nong|ghep  <thư mục tạm> [tệp ra]"""
import sys, numpy as np
from scipy import fft, ndimage as nd
from PIL import Image
viec, tam = sys.argv[1], sys.argv[2]; rng = np.random.default_rng(7)
def on(shape, s, seed):  # nhiễu mượt chồng lớp
    g = np.random.default_rng(seed); o = np.zeros(shape, np.float32); a = 1.
    while s >= 1.2: q = nd.gaussian_filter(g.standard_normal(shape).astype(np.float32), s, mode='wrap'); o += a * q / q.std(); s /= 2; a *= .62
    return o / o.std()
class Khi:
    def __init__(s, X, Y, Z):
        s.n = (X, Y, Z); s.u = np.zeros((3, X, Y, Z), np.float32); s.T = np.zeros(s.n, np.float32); s.d = s.T.copy(); s.F = s.T.copy(); s.ix = np.stack(np.meshgrid(*map(np.arange, s.n), indexing='ij')).astype(np.float32)
        k = [fft.fftfreq(X) * 2 * np.pi, fft.fftfreq(Y) * 2 * np.pi, fft.rfftfreq(Z) * 2 * np.pi]; s.K = np.stack(np.meshgrid(*k, indexing='ij')).astype(np.float32); s.k2 = (s.K ** 2).sum(0); s.k2[0, 0, 0] = 1
        e = np.ones(s.n, np.float32)
        for i, m in enumerate(s.n):
            q = np.minimum(np.arange(m), m - 1 - np.arange(m)) / 7.; w = np.clip(q, 0, 1); sh = [1, 1, 1]; sh[i] = m
            if i == 1: w[:m // 2] = 1
            e *= w.reshape(sh).astype(np.float32)
        s.e = e
    def chieu(s, div=None):
        U = np.stack([fft.rfftn(c, workers=2) for c in s.u]); D = 1j * (s.K * U).sum(0)
        if div is not None: D -= fft.rfftn(div, workers=2)
        p = -D / s.k2; U -= 1j * s.K * p
        for i in range(3): s.u[i] = fft.irfftn(U[i], s.n, workers=2)
    def dua(s, dt):
        c = s.ix - dt * s.u; lay = lambda f, o=1: nd.map_coordinates(f, c, order=o, mode='nearest', prefilter=o > 1)
        nc = s.ix + dt * s.u
        def mac(f):  # MacCormack giữ chi tiết
            a = lay(f); b = nd.map_coordinates(a, nc, order=1, mode='nearest'); r = a + .5 * (f - b); return np.clip(r, nd.minimum_filter(a, 3), nd.maximum_filter(a, 3))
        s.T, s.d, s.F = mac(s.T), mac(s.d), mac(s.F); s.u = np.stack([lay(v) for v in s.u])
    def xoay(s, eps):
        g = lambda f, a: (np.roll(f, -1, a) - np.roll(f, 1, a)) * .5; u = s.u; w = np.stack([g(u[2], 1) - g(u[1], 2), g(u[0], 2) - g(u[2], 0), g(u[1], 0) - g(u[0], 1)]); m = np.sqrt((w ** 2).sum(0)); N = np.stack([g(m, 0), g(m, 1), g(m, 2)]); N /= np.sqrt((N ** 2).sum(0)) + 1e-4; s.u += eps * np.cross(N, w, axis=0)
    def san(s): s.u[1][:, :3] = np.maximum(s.u[1][:, :3], 0)
def ve(d, T, kd, sang=.055, cong=1.):  # nhìn dọc trục z, nắng chếch từ trên trái
    sh = np.exp(-sang * np.cumsum(d[:, ::-1], 1)[:, ::-1]); s2 = np.exp(-sang * 1.1 * np.cumsum(d, 0)); s3 = np.exp(-sang * .8 * np.cumsum(d, 2)); L = .5 * sh + .28 * s2 + .22 * s3
    a = 1 - np.exp(-kd * d); tr = np.cumprod(1 - a, 2); tr = np.concatenate([np.ones(tr.shape[:2] + (1,), tr.dtype), tr[:, :, :-1]], 2); S = (tr * a * L).sum(2); A = (tr * a).sum(2); em = np.clip(T, 0, None) ** 2.2 * cong; E = (tr * em).sum(2); return A, 1 - np.exp(-E), S
def luu(L, o):  # L: list (A,E,S) mảng [x,y]
    np.save(f'{tam}/{o}.npy', np.stack([np.stack([q.T[::-1] for q in f], -1) for f in L]).astype(np.float32))
if viec == 'no':
    bien = int(sys.argv[3]) if len(sys.argv) > 3 else 0; X, Y, Z = 120, 128, 96; k = Khi(X, Y, Z); x, y, z = k.ix; cx, cz = X / 2, Z / 2; nh = on(k.n, 8, 1 + bien); nh2 = on(k.n, 4, 2 + bien); out = []; r = np.sqrt((x - cx) ** 2 + (y - 10) ** 2 + (z - cz) ** 2); G = np.random.default_rng(5 + bien); tui = np.full(k.n, 99., np.float32)
    for _ in range(24): a, b = _ * 2.4 + G.uniform(-.3, .3), G.uniform(.05, 1.5); q = G.uniform(3, 17); c = (cx + np.cos(a) * np.sin(b) * q * 1.25, 9 + np.cos(b) * q, cz + np.sin(a) * np.sin(b) * q); tui = np.minimum(tui, np.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) - G.uniform(4.5, 8))
    m = np.clip((nh * 1.7 - tui) / 1.6, 0, 1); k.T = m * (1.35 + .3 * nh2); k.F = m * np.clip(1.25 + .8 * nh, .1, 3); k.d = m * np.clip(.9 - .7 * nh2, .1, 3); vr = np.exp(-(r / 24) ** 2) * np.clip(1 + .75 * nh, 0, 3)
    for i, (a, c) in enumerate(((x, cx), (y, 6), (z, cz))): k.u[i] = (a - c) / (r + 1) * vr * 7.5
    n = 0
    for f in range(64):
        for _ in range(1 if f < 34 else 2):
            dt = .6 if n < 10 else .95; div = np.clip(k.F, 0, 1) * np.clip(k.T, 0, 1.4) * max(0, .46 - n * .032); k.chieu(div * k.e); k.san(); k.dua(dt); chay = np.minimum(k.F, .05 * dt * (k.T > .2)); k.F -= chay; k.T += chay * 2.6; k.d += chay * 2.6; k.T *= np.exp(-dt * (.05 + .05 * (k.T < .75) + .05 * np.clip(nh2, 0, 2) * (n < 30))); k.T = np.clip(k.T, 0, 1.8); k.d *= np.exp(-dt * .005); k.u[1] += dt * (.075 * k.T - .004 * k.d); k.u *= np.exp(-dt * (.09 if n < 14 else .02)); k.xoay(.34 * dt); k.u *= k.e; k.T *= k.e; k.d *= k.e; n += 1
        out.append(ve(k.d, k.T, .2, .055, .05)); print(f, round(float(k.T.max()), 2), round(float(np.abs(k.u).max()), 2), flush=True)
    luu([[np.pad(c, ((4, 4), (0, 0))) for c in q] for q in out], 'no' + str(bien))
if viec == 'lua':
    X, Y, Z = 72, 144, 72; k = Khi(X, Y, Z); x, y, z = k.ix; out = []; 
    for f in range(100):
        for _ in range(2):
            t = (f * 2 + _) * .5; q = on((X, 1, Z), 5, 100 + f // 3)[:, 0]; r = np.sqrt((x - X / 2 - 3 * np.sin(t * .23)) ** 2 + (z - Z / 2) ** 2); m = np.clip((13 + q[:, None] * 4.5 - r) / 3, 0, 1) * (y < 11) * (y > 4); k.T = np.maximum(k.T, m * 1.25); k.F = np.maximum(k.F, m * .8); k.chieu(np.clip(k.T, 0, 1) * .035 * k.e); k.san(); k.dua(.9); chay = np.minimum(k.F, .05 * (k.T > .2)); k.F -= chay; k.T += chay * 1.5; k.d += chay * 1.5; k.T *= np.exp(-.9 * (.05 + .06 * (k.T < .6))); k.T = np.clip(k.T, 0, 1.6); k.d *= .965; k.u[1] += .1 * k.T; k.u *= .985; k.xoay(.26); k.u *= k.e; k.T *= k.e; k.d *= k.e
        if f >= 60: out.append(ve(k.d, k.T, .05, .05, .11))
    o = [np.stack(q) for q in out]; L = [o[i] * (1 if i >= 8 else i / 8) + (o[32 + i] * (1 - i / 8) if i < 8 else 0) for i in range(32)]; luu(L, 'lua')
if viec == 'khoi':
    out = []
    for i in range(8):
        n = 128; g = np.stack(np.meshgrid(*[np.linspace(-1, 1, n)] * 3, indexing='ij')); a = on((n,) * 3, 17, 40 + i); b = on((n,) * 3, 7, 60 + i); r = np.sqrt((g ** 2).sum(0)); b = 1 - np.abs(b) * .75; d = np.clip((.55 + a * .085 + b * .11 - r) * 7, 0, 1) * np.clip((.97 - r) * 6, 0, 1); out.append(ve(d.astype(np.float32), d * 0, .16, .06))
    luu(out, 'khoi')
if viec == 'dat':
    N = 26000; J = 17; a = rng.uniform(0, 2 * np.pi, J); ng = rng.uniform(.03, .85, J); vj = rng.uniform(.6, 1.18, J) * (1.12 - ng * .75); j = rng.integers(0, J, N); w = rng.beta(1.3, 1.5, N); a = a[j] + rng.normal(0, .1, N); ng = ng[j] + rng.normal(0, .035, N); v = vj[j] * (.25 + .75 * w); V = np.stack([np.cos(a) * np.sin(ng), np.cos(ng), np.sin(a) * np.sin(ng)]) * v; c = rng.normal(0, .014, (3, N)); S = 256; out = []; nb = [on((S, S), 9, 200 + q) for q in range(2)]; to = rng.random(N)
    for f in range(16):
        t = (f + .6) / 16 * 1.45; e = 1 - np.exp(-t * 1.5); P = c * (1 + 7 * t) + V * e * 1.12; P[1] = P[1] - .27 * t * t * (.6 + to); ok = P[1] > -.01; im = np.zeros((S, S), np.float32); sh = im.copy(); px = ((P[0] * .47 + .5) * S); py = ((P[1] * .86 + .05) * S); I = (px[ok].astype(int).clip(0, S - 1), py[ok].astype(int).clip(0, S - 1)); np.add.at(im, I, 1); np.add.at(sh, I, .55 + .45 * np.clip(.5 - P[0][ok] * 1.2 + P[2][ok], 0, 1))
        s1 = .9 + 2.2 * t; s2 = 4 + 7 * t; f1 = nd.gaussian_filter(im, s1); f2 = nd.gaussian_filter(im, s2); g1 = nd.gaussian_filter(sh, s1) / (f1 + 1e-3); dd = f1 * .8 + f2 * .42 * (1 + .45 * nb[0]); fade = 1 if f < 8 else ((16 - f) / 8.5) ** .8; A = (1 - np.exp(-dd * .8)) * fade; xx = np.linspace(-1, 1, S)[:, None]; yy = np.linspace(0, 1, S)[None]; A *= np.clip((1 - np.abs(xx)) * 9, 0, 1) * np.clip((1 - yy) * 12, 0, 1) * np.clip(yy * 22, 0, 1); lum = np.clip(g1 * (.6 + .4 * np.exp(-f2 * .8)) * (.8 + .5 * yy), 0, 1); out.append((A, A * 0, A * lum))
    luu(out, 'dat')
if viec == 'nong':  # lửa đầu nòng nhìn ngang, gốc ở mép trái
    out = []
    for i in range(4):
        W, H = 512, 256; x, y = np.meshgrid(np.linspace(0, 1, W), np.linspace(-1, 1, H), indexing='ij'); n = on((W, H), 26, 300 + i); n2 = on((W, H), 11, 330 + i); wd = .62 * np.sin(np.clip(x * 1.12, 0, 1) ** .55 * np.pi) ** .9 * (1 - x * .35); e = np.abs(y + n * .06 * x) / (wd * (1 + n * .2 + n2 * .1) + .01); E = np.clip(1.15 - e, 0, 1) ** 1.3 * np.clip((.98 - x + n * .06) * 3.2, 0, 1) * np.clip(x * 30, 0, 1)
        q = np.clip(1 - np.abs(np.abs(y) - x * 2.4) / .13, 0, 1) * np.clip((.3 - x) * 6, 0, 1) * np.clip(1 + n2 * .4, 0, 1); E = np.clip(E * 1.25 + q * .8, 0, 1) * np.clip((1 - np.abs(y)) * 8, 0, 1); A = np.clip(E * .55, 0, 1); out.append((A, E, A * .5))
    luu(out, 'nong')
if viec == 'ghep':
    A = np.zeros((4096, 2048, 3), np.float32)
    def dat(ten, x0, y0, w, h, cot):
        for i, f in enumerate(np.load(f'{tam}/{ten}.npy')):
            q = np.stack([nd.zoom(f[..., c], (h / f.shape[0], w / f.shape[1]), order=1 if f.shape[0] >= h else 3) for c in range(3)], -1); A[y0 + i // cot * h:y0 + i // cot * h + h, x0 + i % cot * w:x0 + i % cot * w + w] = np.clip(q, 0, 1)
    dat('no' + (sys.argv[4] if len(sys.argv) > 4 else '0'), 0, 0, 256, 256, 8); dat('lua', 0, 2048, 128, 256, 8); dat('dat', 1024, 2048, 256, 256, 4); dat('khoi', 0, 3072, 256, 256, 8); dat('nong', 0, 3328, 512, 256, 4)
    n = 512; y, x = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n), indexing='ij'); r = np.hypot(x, y); a = np.arctan2(y, x); y0 = 3584
    g = np.clip(1 - r, 0, 1); A[y0:, :512, 1] = (g ** 2.6) * .85  # quầng sáng
    q = on((n, n), 40, 9); q2 = on((n, n), 8, 10); R = np.clip(1 - np.abs(r - .82 - q * .012) / .1, 0, 1) ** 1.5 * (.7 + .2 * q2); A[y0:, 512:1024, 0] = np.clip(R, 0, 1); A[y0:, 512:1024, 2] = np.clip(R * .8, 0, 1)
    tia = on((1, 720), 6, 11)[0]; tia2 = on((1, 720), 2, 12)[0]; ti = np.interp((a + np.pi) / (2 * np.pi) * 720, np.arange(720), tia + tia2 * .6); bk = .5 + ti * .05
    for i in range(2):  # vết cháy xém đất, và lỗ đạn trên tường
        nn = on((n, n), 22, 20 + i); 
        if i == 0: v = np.clip((bk + .32 - r + nn * .05) / .5, 0, 1) ** 1.3 * (.72 + .26 * nn); lm = .10 + .28 * np.clip(r * 1.6 - .2, 0, 1) + .1 * np.clip(1 - np.abs(r - .3) / .1, 0, 1)
        else: v = np.maximum(np.clip((.3 + ti * .03 + nn * .03 - r) * 14, 0, 1), np.clip((bk * 1.5 - r) / .7, 0, 1) ** 2 * .6); v = np.maximum(v, np.clip((ti - 1.6) * 2, 0, 1) * np.clip((.75 - r) * 3, 0, 1) * .5); lm = np.where(r < .27 + ti * .03, .05, np.where(r < .36 + ti * .03, .75, .16))
        v = np.clip(v, 0, 1) * np.clip((1 - r) * 9, 0, 1); A[y0:, 1024 + i * 512:1536 + i * 512, 0] = v; A[y0:, 1024 + i * 512:1536 + i * 512, 2] = v * lm
    im = Image.fromarray((np.clip(A, 0, 1) * 255 + .5).astype(np.uint8)); im.save(sys.argv[3] + '.webp', quality=88, method=6); im.resize((1024, 2048), Image.LANCZOS).save(sys.argv[3] + '_nho.webp', quality=88, method=6)
