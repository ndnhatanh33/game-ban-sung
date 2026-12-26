"""6 biến thể zombie: đổi màu vải, tóc, da và thêm vết máu trên ảnh phủ đã dựng. Chạy: bien_the.py <thu>"""
import sys, cv2, numpy as np
D = sys.argv[1]; so = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1); rng = np.random.default_rng(5)
def nhieu(n, s): return cv2.GaussianBlur(cv2.resize(rng.random((n, n)).astype(np.float32), (R, R), interpolation=cv2.INTER_CUBIC), (0, 0), s)
def global_x(q): global X_; X_ = (q - 96) / 1.152
def nap(n):
    global R
    a = cv2.imread(f'{D}/{n}_c.jpg').astype(np.float32) / 255; R = a.shape[0]; m = np.load(f'{D}/{n}_map.npz'); p = m['p'].astype(np.float32); fix = lambda q: cv2.resize(q.astype(np.float32), (R, R)); global_x(fix(p[..., 0])); y = (fix(p[..., 1]) / 1.152); hd = fix(m['h']); h = cv2.cvtColor((a * 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32); return a, y, hd, h[..., 0], h[..., 1] / 255, h[..., 2] / 255
def nhuom(a, m, rgb, giu=.0, tuong=1.):  # nhuộm vùng m sang màu rgb, giữ nếp sáng tối
    m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6)[..., None]; l = a.mean(2, keepdims=True); l = np.clip((l - .3) * tuong + .3, 0, 1); t = l * np.array(rgb[::-1], np.float32) * 2; return a * (1 - m) + (t * (1 - giu) + a * giu) * m
def da(a, rgb, k=1.): g = a.mean(2, keepdims=True); return np.clip(a * (1 - .5 * k) + g * .5 * k, 0, 1) * np.array(rgb[::-1], np.float32)
def mau(a, vung, k):  # vệt máu loang
    n = nhieu(26, 3) * .6 + nhieu(90, 1.5) * .4; m = (so(n, .635, .70) * vung * k)[..., None]; return a * (1 - m) + a * np.array([.13, .11, .45]) * m
def luu(n, k, a): cv2.imwrite(f'{D}/{n}_c_{k}.jpg', (np.clip(a, 0, 1) * 255).astype(np.uint8), [1, 84]); print(n, k)
def toc(n, k, f):
    q = cv2.imread(f'{D}/{n}_h.webp', cv2.IMREAD_UNCHANGED).astype(np.float32); q[..., :3] = np.clip(f(q[..., :3] / 255), 0, 1) * 255; cv2.imwrite(f'{D}/{n}_h_{k}.webp', q.astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84])
bac = lambda a: np.clip(a.mean(2, keepdims=True) * 2.4 + .17, 0, .8) * np.array([.95, .97, 1.])
# cô gái tóc bạc, áo trắng lấm máu: tiếng hú gọi bầy
a, y, hd, h, s, v = nap('nu'); L = a.max(2); t = so(.30 - L, 0, .08) * (hd > .3); t2 = so(.2 - L, 0, .05) * (y < 520) * (hd <= .3); a = da(a, (.93, 1.02, 1.08)); m = cv2.GaussianBlur(np.maximum(t, t2).astype(np.float32), (0, 0), 1.5)[..., None]; a0 = a * (1 - m) + bac(a) * m
ao = so(.33 - s, 0, .08) * (hd < .1) * (y > 400) * (y < 1100) * so(L, .1, .16); a0 = nhuom(a0, ao, (.92, .9, .84), 0, 1.25) * 1.05; luu('nu', 'bac', mau(a0, (y > 380) & (y < 1250), .85)); toc('nu', 'bac', bac)
# ông đội nón lá, áo chàm: rình trong tối
a, y, hd, h, s, v = nap('ong'); L = a.max(2); ao = so(.36 - s, 0, .06) * (hd < .1) * (y > 440) * so(L, .1, .15); a0 = nhuom(da(a, (.9, 1.0, .9)), ao, (.17, .21, .27), .12); luu('ong', 'la', a0)
# công nhân áo cam, mũ đỏ: đầu bọc thép
a, y, hd, h, s, v = nap('cn'); ao = so(h, 22, 26) * so(48 - h, 0, 5) * so(s, .3, .42) * (hd < .3); a0 = nhuom(da(a, (1, .94, .9), .3), ao, (.92, .40, .09)); mu = so(.25 - s, 0, .07) * (hd > .6) * so(a.max(2), .24, .34) * ((y < 236) | (y < 372) * (np.abs(X_ - 667) > 82)); luu('cn', 'cam', nhuom(a0, mu * 1., (.5, .10, .08), 0, .9))
# y tá áo trắng: kích động cả bầy
a, y, hd, h, s, v = nap('yta'); ao = so(h, 70, 78) * so(108 - h, 0, 6) * so(s, .14, .22) * (hd < .3); a0 = nhuom(da(a, (.95, 1.03, .92)), ao, (1.02, .98, .9), 0, 1.15); luu('yta', 'trang', mau(a0, (hd < .3) & (y > 420), .9))
# vệ sĩ đồ đen: húc
a, y, hd, h, s, v = nap('bv'); ao = so(h, 12, 15) * so(32 - h, 0, 4) * so(s, .26, .36) * (hd < .1) * (y > 400) * (y < 1010) * so(a[..., 1] / (a[..., 2] + 1e-3), .76, .82); luu('bv', 'den', nhuom(da(a, (.86, .93, 1.0)), ao, (.13, .14, .17), 0))
# người chết đuối: bò trườn
a, y, hd, h, s, v = nap('bo'); n = so(nhieu(14, 6), .45, .62)[..., None]; a0 = da(a, (.8, .95, .82)); a0 = a0 * (1 - n * .5) + a0 * np.array([.5, .72, .62]) * n * .5; luu('bo', 'bun', a0); toc('bo', 'bun', lambda q: q * np.array([.8, 1.0, .85]))
