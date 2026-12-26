# Chuẩn bị ảnh cho game tank: vật liệu và bầu trời Poly Haven (CC0) thu nhỏ, cùng tấm lá cây tự vẽ.
# Dùng: python anh.py <thư mục có t/ và h/ tải từ Poly Haven> <tank/assets/t>
import sys, os, math, random, numpy as np
from PIL import Image, ImageDraw, ImageFilter
S, O = sys.argv[1], sys.argv[2]
def doc(k, m, n): return Image.open(f'{S}/t/{k}_{m}.jpg').convert('RGB').resize((n, n), Image.LANCZOS)
def mau(im, sat=1, sang=1, tb=None):
    a = np.asarray(im).astype(float) / 255; g = a.mean(2, keepdims=True); a = g + (a - g) * sat
    if tb is not None: a = a * (np.array(tb) / a.reshape(-1, 3).mean(0))
    return Image.fromarray((np.clip(a * sang, 0, 1) * 255).astype('uint8'))
mau(doc('leafy_grass', 'Diffuse', 1024), 1, 1, (.375, .415, .205)).save(f'{O}/co.webp', quality=80)
mau(doc('red_dirt_mud_01', 'Diffuse', 1024), .85, 1, (.50, .37, .26)).save(f'{O}/dat.webp', quality=80)
mau(doc('brown_mud_03', 'Diffuse', 512), 1.1, 1, (.33, .27, .20)).save(f'{O}/bun.webp', quality=80)
mau(doc('rock_face_03', 'Diffuse', 1024), .7, 1, (.50, .47, .42)).save(f'{O}/da.webp', quality=80)
for k, n in (('leafy_grass', 'co'), ('red_dirt_mud_01', 'dat'), ('rock_face_03', 'da')): doc(k, 'nor_gl', 512).save(f'{O}/{n}_n.webp', quality=84)
doc('clay_roof_tiles_02', 'Diffuse', 512).save(f'{O}/ngoi.webp', quality=82); doc('clay_roof_tiles_02', 'nor_gl', 512).save(f'{O}/ngoi_n.webp', quality=84)
doc('yellow_plaster', 'Diffuse', 512).save(f'{O}/tuong.webp', quality=82); doc('yellow_plaster', 'nor_gl', 512).save(f'{O}/tuong_n.webp', quality=84)
# thép sơn: bỏ màu, giữ vết xước và vết bẩn để nhân với màu sơn trong game
g = np.asarray(doc('green_metal_rust', 'Diffuse', 512)).astype(float).mean(2); g = g / g.mean(); p = np.asarray(doc('metal_plate_02', 'Diffuse', 512)).astype(float).mean(2); p = p / p.mean()
t = np.clip(.80 * (g * .55 + p * .45), 0, 1); Image.fromarray((np.repeat(t[..., None], 3, 2) * 255).astype('uint8')).save(f'{O}/thep.webp', quality=84)
doc('green_metal_rust', 'nor_gl', 512).save(f'{O}/thep_n.webp', quality=84)
Image.MAX_IMAGE_PIXELS = None
for k, n in (('kloofendal_48d_partly_cloudy_puresky', 'troi1'), ('wasteland_clouds_puresky', 'troi2'), ('table_mountain_1_puresky', 'troi3')): Image.open(f'{S}/h/{k}.jpg').convert('RGB').resize((4096, 2048), Image.LANCZOS).crop((0, 0, 4096, 1120)).save(f'{O}/{n}.webp', quality=78); Image.open(f'{S}/h/{k}.jpg').convert('RGB').resize((1024, 512), Image.LANCZOS).save(f'{O}/{n}_nho.webp', quality=80)
# --- tấm lá: 4 cột x 2 hàng, ô 512
R = random.Random(7); N = 512; K = 2; A = Image.new('RGBA', (N * 4, N * 2), (0, 0, 0, 0))
def o(): im = Image.new('RGBA', (N * K, N * K), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def la(d, x, y, g, dai, rong, c, cong=0, gan=True):
    L, P, T = [], [], []; n = 12; cx, cy, a = x, y, g
    for i in range(n + 1):
        t = i / n; w = rong * math.sin(math.pi * min(1, t * .92 + .08))**.8 * (1 - t * .35) if i < n else 0; L.append((cx + math.sin(a) * w, cy + math.cos(a) * w)); P.append((cx - math.sin(a) * w, cy - math.cos(a) * w)); T.append((cx, cy)); a += cong / n; cx += math.cos(a) * dai / n; cy -= math.sin(a) * dai / n
    d.polygon(L + T[::-1], fill=c + (255,)); d.polygon(P + T[::-1], fill=tuple(int(v * .84) for v in c) + (255,))
    if gan: d.line(T, fill=tuple(min(255, int(v * 1.18)) for v in c) + (255,), width=max(1, int(rong * .12)))
def xanh(b=1, v=.18, tone=(88, 116, 44)): f = b * (1 + R.uniform(-v, v)); return tuple(int(max(0, min(255, c * f * (1 + R.uniform(-.06, .06))))) for c in tone)
def dat(im, i): A.paste(im.resize((N, N), Image.LANCZOS), (i % 4 * N, i // 4 * N))
M = N * K
im, d = o()  # 0 cỏ
for k in range(150): x = R.gauss(.5, .17) * M; la(d, x, M, math.pi / 2 + (.5 - x / M) * -1.1 + R.gauss(0, .16), R.uniform(.35, .85) * M, R.uniform(4, 8), xanh(.75 + k / 330, .2, (112, 124, 54)), R.uniform(-.7, .7), False)
dat(im, 0); im, d = o()  # 1 lúa
for k in range(130): x = R.gauss(.5, .15) * M; la(d, x, M, math.pi / 2 + (.5 - x / M) * -.7 + R.gauss(0, .1), R.uniform(.6, .92) * M, R.uniform(5, 8), xanh(.8 + k / 330, .15, (122, 142, 48)), R.uniform(-.5, .5), False)
dat(im, 1); im, d = o()  # 2 tre
for k in range(9): a = R.uniform(-.3, math.pi + .3) ; x, y = M * .5, M * .9; 
for c in range(7):
    a = math.pi * (.12 + .76 * c / 6) + R.uniform(-.08, .08); x, y = M * .5, M * .97; l = M * R.uniform(.62, .84)
    for s in range(15): 
        t = s / 14; px, py = x + math.cos(a) * l * t, y - math.sin(a) * l * t + t * t * 60
        if s: d.line([q, (px, py)], fill=(120, 118, 60, 255), width=5)
        q = (px, py)
        if s > 2:
            for z in (-1, 1): la(d, px, py, a + z * R.uniform(.35, .95) - .1, R.uniform(120, 200), R.uniform(9, 14), xanh(.8 + t * .35, .16, (104, 130, 46)), -z * .4)
dat(im, 2); im, d = o()  # 3 cành lá rộng
for c in range(9):
    a = math.pi * (.02 + .96 * c / 8) + R.uniform(-.1, .1); l = M * R.uniform(.5, .8); q = (M * .5, M * .97)
    for s in range(1, 11):
        t = s / 10; p = (M * .5 + math.cos(a) * l * t, M * .97 - math.sin(a) * l * t); d.line([q, p], fill=(92, 78, 52, 255), width=int(12 - 9 * t)); q = p
for k in range(230):
    a = R.uniform(0, math.pi); r = M * .8 * math.sqrt(R.uniform(.03, 1)); la(d, M * .5 + math.cos(a) * r * .56, M * .9 - math.sin(a) * r, a + R.gauss(0, .6), R.uniform(80, 130), R.uniform(24, 36), xanh(.62 + k / 480, .2, (84, 112, 42)), R.uniform(-.4, .4))
dat(im, 3); im, d = o()  # 4 tàu dừa, cuống ở đáy
for s in range(66):
    t = s / 65; y = M * (.99 - .95 * t); w = M * .46 * math.sin(math.pi * min(1, t * .85 + .13))**.7
    for z in (-1, 1): la(d, M / 2, y, math.pi / 2 - z * (1.15 - t * .75) + R.gauss(0, .05), w * R.uniform(.88, 1.06), 9, xanh(.85, .16, (110, 126, 50)), -z * .35, False)
d.line([(M / 2, M), (M / 2, M * .06)], fill=(168, 160, 88, 255), width=12); dat(im, 4); im, d = o()  # 5 lá chuối
la(d, M / 2, M * .99, math.pi / 2, M * .96, M * .2, (122, 146, 54), 0); mat = im.getchannel('A').copy()
for s in range(70):
    t = s / 69; y = M * (.95 - .86 * t)
    for z in (-1, 1): d.line([(M / 2, y), (M / 2 + z * M * .23, y - 70)], fill=xanh(.8, .12, (110, 136, 50)) + (255,), width=3)
    if R.random() < .2: z = R.choice((-1, 1)); d.polygon([(M / 2 + z * M * R.uniform(.05, .12), y), (M / 2 + z * M * .3, y - 60), (M / 2 + z * M * .3, y - 60 - R.uniform(8, 26))], fill=(0, 0, 0, 0))
im.putalpha(Image.fromarray(np.minimum(np.asarray(im.getchannel('A')), np.asarray(mat)))); d = ImageDraw.Draw(im); d.line([(M / 2, M), (M / 2, M * .05)], fill=(190, 190, 110, 255), width=18); dat(im, 5); im, d = o()  # 6 bụi
for k in range(420): a = R.uniform(-.1, math.pi + .1); r = M * .46 * math.sqrt(R.uniform(.02, 1)); la(d, M * .5 + math.cos(a) * r, M * .97 - math.sin(a) * r * 1.75, a + R.gauss(0, .7), R.uniform(50, 95), R.uniform(12, 21), xanh(.55 + k / 800, .22, (92, 112, 46)), R.uniform(-.4, .4))
dat(im, 6); im, d = o()  # 7 chè
for k in range(520): a = R.uniform(0, math.pi); r = M * .47 * math.sqrt(R.uniform(.02, 1)); la(d, M * .5 + math.cos(a) * r, M * .99 - math.sin(a) * r * 1.3, math.pi / 2 + R.gauss(0, .6), R.uniform(50, 85), R.uniform(11, 18), xanh(.5 + k / 800, .16, (86, 124, 40)), R.uniform(-.3, .3))
dat(im, 7)
a = np.asarray(A).astype(float); al = a[..., 3:] / 255; rgb = a[..., :3] * al; w = al.copy()  # loang màu ra vùng trong suốt để mép lá không viền đen
for r in (4, 16, 60):
    f = lambda q: np.asarray(Image.fromarray(np.clip(q, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float); wb = f(w[..., 0] * 255) / 255; cb = np.stack([f(rgb[..., i]) for i in range(3)], -1); m = w[..., 0] < .5; rgb[m] = cb[m] / np.maximum(wb[m], .004)[..., None]; w[m] = (wb[m] > .004)[..., None]
Image.fromarray(np.concatenate([np.clip(np.where(al > .5, a[..., :3], rgb), 0, 255), a[..., 3:]], -1).astype('uint8'), 'RGBA').save(f'{O}/la.webp', quality=82, alpha_quality=90, exact=True)
