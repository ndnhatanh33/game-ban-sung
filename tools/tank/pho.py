# Vẽ tấm mặt tiền nhà phố (4 cột x 6 hàng) và thu nhỏ ảnh nhựa đường, vỉa hè, xi măng từ Poly Haven (CC0).
# Dùng: python pho.py <thư mục chứa t/> <tank/assets/t>. Kênh alpha: 1 = tường (nhuộm màu sơn), 0.75 = giữ màu, 0.5 = kính bóng.
import sys, os, json, random, urllib.request, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
S, O = sys.argv[1], sys.argv[2]; R = random.Random(12); T, H = 512, 340
def lay(k, m):
    p = f'{S}/t/{k}_{m}.jpg'
    if not os.path.exists(p):
        g = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'curl/8'}), timeout=90).read(); f = json.loads(g(f'https://api.polyhaven.com/files/{k}')); open(p, 'wb').write(g(f[m]['1k']['jpg']['url']))
    return Image.open(p).convert('RGB')
def chinh(im, tb, n, k=1): a = np.asarray(im.resize((n, n), Image.LANCZOS)).astype(float); a = a / a.reshape(-1, 3).mean(0); a = 1 + (a - 1) * k; return Image.fromarray(np.clip(a * np.array(tb) * 255, 0, 255).astype('uint8'))
chinh(lay('asphalt_02', 'Diffuse'), (.27, .27, .28), 1024, .9).save(f'{O}/nhua.webp', quality=78); lay('asphalt_02', 'nor_gl').resize((512, 512), Image.LANCZOS).save(f'{O}/nhua_n.webp', quality=82)
chinh(lay('concrete_pavers_02', 'Diffuse'), (.52, .47, .42), 1024).save(f'{O}/viahe.webp', quality=78); chinh(lay('concrete_floor_worn_001', 'Diffuse'), (.47, .46, .43), 512).save(f'{O}/ximang.webp', quality=78)
A = Image.new('RGBA', (T * 4, 2048), (255, 255, 255, 255)); v = np.asarray(lay('white_plaster_02', 'Diffuse').resize((1024, 1024))).astype(float); v = v / v.mean() * 222
F = lambda n: ImageFont.truetype([p for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf') if os.path.exists(p)][0], n)
def nen(ban=1):
    x, y = R.randrange(500), R.randrange(600); a = v[y:y + H, x:x + T].copy(); n = np.random.default_rng(R.randrange(9999)); w = np.repeat(n.random(33), 16)[:T]; w = np.convolve(np.pad(w, 12, 'edge'), np.ones(25) / 25, 'valid')[:T]; yy = np.linspace(0, 1, H)[:, None]; a *= (1 - .3 * ban * np.clip(w[None, :] - .45, 0, 1) * (1 - yy) * 1.6)[..., None]; a *= (1 - .16 * ban * np.clip(yy - .75, 0, 1) * 4)[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')).convert('RGBA'); return im, ImageDraw.Draw(im)
G, K = 128, 191
def bong(im, x0, y0, x1, y1): # bóng đổ mềm trong ô cửa
    q = Image.new('L', im.size, 0); ImageDraw.Draw(q).rectangle((x0 - 5, y0 - 3, x1 + 5, y1 + 9), fill=120); q = q.filter(ImageFilter.GaussianBlur(6)); d = Image.new('RGBA', im.size, (20, 18, 16, 255)); a = im.getchannel('A'); im.paste(Image.composite(d, im, q)); im.putalpha(a)
def kinh(d, x0, y0, x1, y1, rem=None):
    for y in range(y0, y1): t = (y - y0) / max(1, y1 - y0); d.line((x0, y, x1, y), fill=(int(48 + 46 * (1 - t)), int(62 + 52 * (1 - t)), int(72 + 58 * (1 - t)), G))
    if rem: w = (x1 - x0) // 3; [d.rectangle((a, y0, a + w, y1), fill=rem + (G,)) for a in (x0, x1 - w)]
def cuaso(im, d, x0, y0, x1, y1, khung, canh=2, chop=None, bao=True, rem=None):
    bong(im, x0, y0, x1, y1)
    if bao: d.rectangle((x0 - 8, y0 - 8, x1 + 8, y1 + 8), fill=(236, 234, 228, 255)); d.rectangle((x0 - 14, y1 + 8, x1 + 14, y1 + 15), fill=(214, 211, 204, 255))
    kinh(d, x0, y0, x1, y1, rem); w = (x1 - x0) / canh
    for i in range(canh):
        a, b = int(x0 + w * i), int(x0 + w * (i + 1)); d.rectangle((a, y0, b, y1), outline=khung + (K,), width=6)
        if chop:
            d.rectangle((a + 5, y0 + 5, b - 5, y1 - 5), fill=chop + (K,))
            for y in range(y0 + 9, y1 - 7, 8): d.line((a + 9, y, b - 9, y), fill=tuple(int(c * .6) for c in chop) + (K,), width=3)
        else: d.line((a, y0 + (y1 - y0) // 4, b, y0 + (y1 - y0) // 4), fill=khung + (K,), width=4)
def lan(d, y, mau=(70, 72, 74), kieu=0):
    d.rectangle((0, y, T, y + 5), fill=mau + (K,)); d.rectangle((0, H - 10, T, H - 4), fill=mau + (K,))
    for x in range(4, T, 16 if kieu == 0 else 32):
        d.line((x, y, x, H - 6), fill=mau + (K,), width=4)
        if kieu: d.ellipse((x + 4, y + 18, x + 26, y + 40), outline=mau + (K,), width=4)
def dieuhoa(d, x, y): d.rectangle((x, y, x + 62, y + 44), fill=(222, 222, 216, K), outline=(150, 150, 146, K), width=2); d.ellipse((x + 5, y + 5, x + 39, y + 39), fill=(96, 98, 98, K)); d.ellipse((x + 16, y + 16, x + 28, y + 28), fill=(170, 170, 166, K))
def bien(im, d, chu, nen_, mau, y0=6, y1=74, co=48): d.rectangle((6, y0, T - 6, y1), fill=nen_ + (K,)); d.rectangle((6, y0, T - 6, y1), outline=tuple(int(c * .7) for c in nen_) + (K,), width=4); f = F(co); b = d.textbbox((0, 0), chu, font=f); d.text(((T - b[2]) / 2, (y0 + y1 - b[3] - b[1]) / 2), chu, font=f, fill=mau + (K,))
def cuacuon(d, x0, x1, y0, c):
    for y in range(y0, H, 9): d.rectangle((x0, y, x1, y + 6), fill=c + (K,)); d.rectangle((x0, y + 6, x1, y + 9), fill=tuple(int(a * .62) for a in c) + (K,))
    d.rectangle((x0, y0, x1, H), outline=(90, 90, 88, K), width=5)
def trong(d, x0, y0, x1, sang=(255, 226, 170)):
    for y in range(y0, H): t = (y - y0) / (H - y0); d.line((x0, y, x1, y), fill=tuple(int(c * (.30 - .17 * t)) for c in sang) + (K,))
    for i in range(4): x = x0 + (x1 - x0) * (i + .5) / 4; d.rectangle((x - 22, y0 + 12, x + 22, y0 + 17), fill=(255, 244, 214, K))
def ban(d, x, c): d.rectangle((x, H - 78, x + 74, H - 70), fill=c + (K,)); d.line((x + 10, H - 70, x + 6, H - 4), fill=(60, 60, 60, K), width=5); d.line((x + 64, H - 70, x + 68, H - 4), fill=(60, 60, 60, K), width=5); [d.rectangle((x + e, H - 44, x + e + 24, H - 4), fill=(186, 44, 36, K)) for e in (-30, 80)]
def ke(d, x0, x1, y0):
    for y in range(y0, H - 40, 42):
        x = x0
        while x < x1 - 14: w = R.randint(12, 26); h = R.randint(18, 34); d.rectangle((x, y + 38 - h, x + w - 2, y + 38), fill=R.choice([(196, 60, 44), (226, 176, 48), (60, 120, 170), (88, 150, 74), (230, 226, 214), (170, 96, 50)]) + (K,)); x += w
        d.rectangle((x0, y + 38, x1, y + 42), fill=(120, 110, 100, K))
o = []
def xong(im): o.append(im)
im, d = nen(); bien(im, d, 'CƠM TẤM', (190, 44, 34), (255, 236, 170)); cuacuon(d, 40, T - 40, 86, (126, 142, 150)); xong(im)
im, d = nen(); bien(im, d, 'TẠP HÓA', (28, 92, 150), (255, 255, 255)); trong(d, 24, 86, T - 24); ke(d, 40, 200, 110); ke(d, 312, T - 40, 110); xong(im)
im, d = nen(); bien(im, d, 'CÀ PHÊ', (66, 42, 28), (240, 214, 160)); trong(d, 24, 86, T - 24, (255, 214, 150)); ban(d, 90, (150, 100, 60)); ban(d, 320, (150, 100, 60)); xong(im)
im, d = nen(); bien(im, d, 'NHÀ THUỐC', (24, 128, 84), (255, 255, 255)); kinh(d, 24, 86, T - 24, H - 6); [d.rectangle((x, 86, x + 7, H), fill=(214, 216, 214, K)) for x in (20, 176, 330, T - 28)]; d.rectangle((T // 2 - 14, 150, T // 2 + 14, 230), fill=(40, 170, 100, K)); d.rectangle((T // 2 - 40, 176, T // 2 + 40, 204), fill=(40, 170, 100, K)); xong(im)
im, d = nen(); bien(im, d, 'HỦ TIẾU', (226, 168, 40), (120, 26, 20)); trong(d, 24, 86, T - 24); ban(d, 70, (176, 178, 180)); ban(d, 220, (176, 178, 180)); ban(d, 370, (176, 178, 180)); xong(im)
im, d = nen(); bien(im, d, 'KHÁCH SẠN', (110, 24, 40), (250, 220, 150)); kinh(d, 24, 86, T - 24, H - 4); [d.rectangle((x, 86, x + 9, H), fill=(170, 140, 84, K)) for x in (20, 130, 251, 372, T - 30)]; xong(im)
im, d = nen(); cuacuon(d, 30, 300, 60, (64, 104, 96)); cuaso(im, d, 350, 90, 470, 230, (90, 62, 40), 2, None, True, (206, 190, 160)); d.rectangle((346, 86, 474, 234), outline=(60, 60, 60, K), width=3); [d.line((x, 88, x, 232), fill=(60, 60, 60, K), width=3) for x in range(358, 474, 14)]; xong(im)
im, d = nen(); [d.rectangle((30 + i * 57, 50, 30 + i * 57 + 53, H), fill=((92, 70, 48) if i % 2 else (106, 80, 54)) + (K,), outline=(56, 40, 26, K), width=4) for i in range(8)]; [d.rectangle((40 + i * 57, 70, 72 + i * 57, 170), fill=(70, 84, 90, G)) for i in range(8)]; xong(im)
g, tr, nau, den = (64, 104, 92), (228, 228, 222), (110, 74, 46), (58, 60, 62)
for i in range(11):
    im, d = nen(); d.rectangle((0, 0, T, 12), fill=(238, 236, 230, 255)); d.rectangle((0, 12, T, 17), fill=(170, 166, 158, 255))
    if i % 11 == 0: cuaso(im, d, 70, 60, 210, 220, g, 2, g); cuaso(im, d, 300, 60, 440, 220, g, 2, g)
    elif i == 1: cuaso(im, d, 150, 50, 362, 330, tr, 4, None, True, (222, 212, 190)); lan(d, 226)
    elif i == 2: cuaso(im, d, 60, 60, 190, 330, nau, 2, nau); cuaso(im, d, 260, 60, 450, 215, nau, 2, None); lan(d, 230, (84, 60, 44), 1)
    elif i == 3: cuaso(im, d, 40, 60, T - 40, 230, den, 5, None, False); dieuhoa(d, 230, 262)
    elif i == 4: [cuaso(im, d, x, 80, x + 96, 230, tr, 1, None, True, (214, 200, 176)) for x in (50, 208, 366)]
    elif i == 5: cuaso(im, d, 80, 56, 240, 330, tr, 2, None); dieuhoa(d, 330, 150); lan(d, 236, (214, 214, 208))
    elif i == 6: cuaso(im, d, 180, 70, 332, 220, (52, 86, 120), 2, (72, 112, 148)); dieuhoa(d, 60, 130)
    elif i == 7: [d.pieslice((x, 40, x + 130, 170), 180, 360, fill=(236, 234, 228, 255)) for x in (60, 322)]; cuaso(im, d, 74, 100, 176, 330, nau, 2, nau); cuaso(im, d, 336, 100, 438, 330, nau, 2, nau); lan(d, 236, (236, 232, 222), 1)
    elif i == 8: cuaso(im, d, 24, 40, T - 24, 330, (150, 156, 160), 4, None, False, None)
    elif i == 9: cuaso(im, d, 60, 70, 200, 200, g, 2, None, True, (190, 120, 100)); cuaso(im, d, 290, 50, 450, 330, g, 2, g); lan(d, 232, (64, 90, 80))
    else: cuaso(im, d, 120, 80, 392, 220, nau, 3, None); [d.line((x, 80, x, 220), fill=(70, 70, 70, K), width=3) for x in range(130, 392, 16)]
    xong(im)
im, d = nen() # 19: mặt nhiều tầng cho nhà ở xa
for y in range(4): [ (d.rectangle((x, 22 + y * 82, x + 62, 74 + y * 82), fill=(74, 88, 98, G)), d.rectangle((x, 22 + y * 82, x + 62, 74 + y * 82), outline=(216, 214, 206, 255), width=5)) for x in (26, 130, 234, 338, 430)]; d.rectangle((0, 82 * y + 4, T, 82 * y + 10), fill=(196, 192, 184, 255))
xong(im); im, d = nen(1.5); xong(im); im, d = nen(1.5); cuaso(im, d, 330, 90, 400, 160, den, 1, None, False); xong(im)
im, d = nen(.7); d.rectangle((0, 0, T, 14), fill=(240, 238, 232, 255)); [cuaso(im, d, x, 70, x + 118, 250, tr, 2, None, False) for x in (28, 197, 366)]; [d.rectangle((x, 14, x + 16, H), fill=(240, 238, 232, 255)) for x in (0, 164, 333, T - 16)]; xong(im)
im = lay('concrete_floor_worn_001', 'Diffuse').resize((T, H)).convert('RGBA'); xong(im)
for i, im in enumerate(o): A.paste(im, (i % 4 * T, i // 4 * H))
A.save(f'{O}/pho.webp', quality=82, exact=True); print(len(o), {k: os.path.getsize(f'{O}/{k}.webp') // 1024 for k in ('pho', 'nhua', 'nhua_n', 'viahe', 'ximang')}); A.convert('RGB').resize((1024, 1024)).save(f'{S}/pho_xem.jpg')
