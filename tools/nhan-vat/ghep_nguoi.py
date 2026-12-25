"""Ghép tạm Khoa và Minh từ các phần đã có (đầu nhân vật nam + quần áo người khác, đã xoá máu). Dùng: python3 ghep_nguoi.py <thư mục ảnh>"""
import sys, json, numpy as np, cv2
from tu_anh_cut import cut
from moc import C
D = sys.argv[1]; H, W, CX = 2304, 1728, 864; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); B = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
def fill(c, bad, s=26):  # thay màu vùng dính máu bằng màu lân cận, giữ nếp vải
    w = 1 - bad; m = B(c * w[..., None], s) / (B(w, s)[..., None] + 1e-3); l = c.mean(2); d = np.clip((l + 12) / (B(l, 12) + 12), .7, 1.25)[..., None]; k = B(bad, 2)[..., None]; return c * (1 - k) + m * d * k
def clean(c, m, face):
    b, g, r = [B(c[..., i], 1.2) for i in range(3)]; red = ((r > g * 1.32 + 6) & (m > 0)).astype(np.float32); arm = (np.abs(xx - CX) > 262) & (yy > 640) & (yy < 1330); skin = np.array([112., 146, 192]); red[arm] = 0; red = cv2.dilate(red, np.ones((9, 9))); c = fill(c, red)
    isk = arm & (r > g * 1.1) & (r > b * 1.18); k = B(cv2.morphologyEx(isk.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((31, 31), np.uint8)) * (m > 0), 4)[..., None]; l = B(c.mean(2), 5); ref = B(l * (m > 0), 60) / (B(m, 60) + 1e-3); return c * (1 - k) + skin * np.clip((l + 60) / (ref + 60), .62, 1.25)[..., None] * k
nf, nm = cut(f'{D}/nam_f.png'); nb, nbm = cut(f'{D}/nam_b.png'); N = C['nam']; nf = nf.astype(np.float32)
def head(sc, ey):  # đưa đầu nhân vật nam về đúng chỗ
    M = np.float32([[sc, 0, CX - 866 * sc], [0, sc, ey - 266 * sc]]); return cv2.warpAffine(nf, M, (W, H), borderMode=cv2.BORDER_REPLICATE), cv2.warpAffine(nm.astype(np.float32), M, (W, H)), lambda p: [float(CX + (p[0] - 866) * sc), float(ey + (p[1] - 266) * sc)]
def khau_trang(c, f, sc, mau, hw):
    y0, y1 = f((866, 296))[1], f((866, 430))[1]; u = (xx - CX) / hw; top = y0 + 16 * u ** 2 * sc + 10 * np.exp(-(u / .16) ** 2) * -1; bot = y1 - 40 * np.abs(u) ** 2.4 * sc; a = np.clip((yy - top) / 3 + .5, 0, 1) * np.clip((bot - yy) / 3 + .5, 0, 1) * np.clip((1 - np.abs(u)) * 30, 0, 1); t = (yy - top) / np.maximum(bot - top, 1); sh = 1.08 - .42 * np.abs(u) ** 2 - .18 * t + .05 * np.sin(t * 6.28 * 3.5) * (np.abs(u) < .8) + .13 * np.exp(-((u) / .2) ** 2) * (t < .45); rg = np.random.default_rng(2); sh += B(rg.normal(size=(H, W)), 1.2) * .06; edge = 1 - .3 * np.exp(-((yy - top) / 4) ** 2) - .3 * np.exp(-((bot - yy) / 5) ** 2); a = a[..., None]; return c * (1 - a) + (np.array(mau, float) * (sh * edge)[..., None]) * a
def xuat(n, c, bk, m, f, o):
    m = (B(m, 3) > .5).astype(np.uint8); g = lambda a: np.where(m[..., None] > 0, a, 215).clip(0, 255).astype(np.uint8); cv2.imwrite(f'{D}/{n}_f.png', g(c)); cv2.imwrite(f'{D}/{n}_b.png', g(bk)[:, ::-1]); cv2.imwrite(f'{D}/{n}_m.png', m * 255); L = {k: [f(p) for p in N[k]] for k in ('eye', 'wing', 'mouth', 'lip')}; o.update(L, nose=f(N['nose']), chin=f(N['chin']), z=0, tris=12000, tex=1024, sang=1.2, wei='average'); o.pop('open', None); json.dump(o, open(f'{D}/{n}.json', 'w')); print(n)
rd = lambda n: (cv2.imread(f'{D}/{n}_f.png').astype(np.float32), cv2.imread(f'{D}/{n}_b.png')[:, ::-1].astype(np.float32), (cv2.imread(f'{D}/{n}_m.png', 0) > 127).astype(np.float32), json.load(open(f'{D}/{n}.json')))
# Khoa: thợ máy, mũ bảo hiểm, áo phản quang, khẩu trang vải
c, bk, m, o = rd('cn'); c0 = c.copy(); c = clean(c, m, 0); bk = clean(bk, m, 0); hz = B(((yy < 262 - 24) | (np.abs(xx - CX) > 66)) & (yy < 440), 1)[..., None]; c = c * (1 - hz) + c0 * hz; sc = .84; h, hm, f = head(sc, 264)
a = B((((xx - CX) / 64) ** 2 + ((yy - 316) / 84) ** 2 < 1) & (yy > 240), 3) * hm; c = c * (1 - a[..., None]) + h * a[..., None]; nk = (B((np.abs(xx - CX) < 62) & (yy > 385) & (yy < 520), 5) * (c.max(2) > 0) * (c0[..., 2] > c0[..., 1] * 1.12))[..., None]; c = c * (1 - nk) + np.array([96., 128, 172]) * (.92 - .4 * (np.abs(xx - CX) / 66).clip(0, 1) ** 2 - .25 * np.clip((450 - yy) / 50, 0, 1))[..., None] * nk; c = khau_trang(c, f, sc, (70, 62, 58), 70); o.update(h=1.72, eyew=42 * sc, sex='male', mus='max'); xuat('khoa', c, bk, m, f, o)
# Minh: y tá, đồ xanh, mũ phẫu thuật, khẩu trang y tế
c, bk, m, o = rd('yta'); v = np.clip((yy - 425) / 6, 0, 1)
def rong(a, k=1.09, bd=cv2.BORDER_REPLICATE): t = np.clip(1 - (np.abs(xx - CX) - 170) / 120, 0, 1) * ((yy > 470) & (yy < 1200)); mx = CX + (xx - CX) / (1 + (k - 1) * B(t, 14)); return cv2.remap(a, mx.astype(np.float32), yy, cv2.INTER_LINEAR, borderMode=bd)
c, bk, m = rong(clean(c, m, 0)), rong(clean(bk, m, 0)), rong(m); sc = .97; h, hm, f = head(sc, 268); ys = f((0, 425))[1]; ha = hm * ((yy < ys - 6) | ((np.abs(xx - CX) < 54) & (yy < ys + 42))) * ((yy < f((0, 330))[1]) | (np.abs(xx - CX) < 80)); body = m * (yy > ys + 4)
def xanh(c, mir):  # chỉ giữ vải xanh, vá hết chỗ rách và máu
    if mir: t = np.clip((xx - CX) / 6 + .5, 0, 1)[..., None] * ((yy > 430) & (yy < 1215) & (np.abs(xx - CX) < 250))[..., None]; c = c * (1 - t) + c[:, ::-1] * t
    f_ = [B(c[..., i], 2) for i in range(3)]; vung = (yy > 430) & (yy < 2050) & ~((np.abs(xx - CX) > 330) & (yy > 700)); da = (f_[2] > 135) & (f_[2] > f_[0] * 1.35) & (yy < 640) & (np.abs(xx - CX) < 105) if mir else np.zeros((H, W), bool); return fill(c, cv2.dilate(((f_[2] > f_[0] * .86) & vung & ~da).astype(np.float32), np.ones((7, 7))) * (1 - B(da, 2)), 34)
c, bk = xanh(c, 1), xanh(bk, 0)
a = B(ha, 2)[..., None]; c = c * (1 - a) + h * a; m = np.maximum(ha, body); nk = B((c[..., 2] > c[..., 1] * 1.05) & (yy > ys) & (yy < 640) & (np.abs(xx - CX) < 110), 4)[..., None]; c = c * (1 - nk) + np.array([104., 138, 184]) * (.95 - .35 * (np.abs(xx - CX) / 80).clip(0, 1) ** 2 - .25 * np.clip((ys + 50 - yy) / 60, 0, 1))[..., None] * nk
line = f((0, 196))[1] + ((xx - CX) / 92) ** 2 * 52; cap = B((yy < line) & (ha > 0), 1.5)[..., None]; rg = np.random.default_rng(5); sh = 1.05 - .5 * ((xx - CX) / 105) ** 2 + B(rg.normal(size=(H, W)), 9) * 1.6 - .3 * np.exp(-((line - yy) / 5) ** 2); cc = np.array([128., 120, 58]) * sh[..., None]; c = c * (1 - cap) + cc * cap; hb = B(yy < f((0, 330))[1], 1)[..., None]; bk = bk * (1 - hb) + cc * hb
c = khau_trang(c, f, sc, (206, 196, 176), 78); o.update(h=1.77, eyew=42 * sc, sex='male', side=[790, 942]); xuat('minh', c, bk, m, f, o)
