"""Trực thăng dựng bằng Blender, dùng chung đồ nghề của vat.py. Gốc ở mặt đất giữa thân, y dọc thân. Kính tách riêng để dùng vật liệu bóng.
Dùng: python bay.py <tank/assets/bay.json | thư mục chụp thử> [tên...]"""
import vat; from vat import *; from vat import DEN
S1, S2 = (255, 255, 128), (206, 206, 103)  # phần có sơn: xanh dương bằng nửa đỏ, game nhận ra rồi thay bằng màu rằn ri (js/bayhinh.js)
THEP, XAM, KIN = (74, 76, 72), (52, 54, 52), (255, 255, 255)
def cat(w, zb, zt, v=.3):  # mặt cắt thân vát cạnh
    h = zt - zb; return [(w * .4, zb), (w * .84, zb + h * .07), (w, zb + h * v), (w, zb + h * .66), (w * .82, zt - h * .07), (w * .38, zt)]
def tron_(y, x0, z0, r, rz=None, n=20): rz = rz or r; return [(x0 + math.cos(2 * pi * i / n) * r, y, z0 + math.sin(2 * pi * i / n) * rz) for i in range(n)]
def ongvo(ds, mau, n=20):  # vỏ tròn xoay lệch tâm: [(y, x, z, r, rz)]
    v = [p for y, x, z, r, rz in ds for p in tron_(y, x, z, r, rz, n)]; f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(ds) - 1) for j in range(n)]; f += [tuple(range(n))[::-1], tuple(range((len(ds) - 1) * n, len(ds) * n))]; o = luoi(v, f, mau, True); q = o.modifiers.new('e', 'EDGE_SPLIT'); q.split_angle = .7; return o
def tam(ps, t, mau, vat_=.02):  # tấm dày t theo x, viền là [(y,z)]
    n = len(ps); return luoi([(x, a, b) for x in (-t / 2, t / 2) for a, b in ps], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mau, vat=vat_)
def canhngang(x0, x1, y0, y1, z0, z1, d0, d1, mau):  # cánh: gốc dày d0, mút dày d1
    c = [(0, 0), (.18, .5), (.5, .42), (1, .06), (1, -.06), (.5, -.42), (.18, -.5)]; v = [(x0, y0[0] + (y0[1] - y0[0]) * a, z0 + b * d0) for a, b in c] + [(x1, y1[0] + (y1[1] - y1[0]) * a, z1 + b * d1) for a, b in c]; n = len(c); return luoi(v, [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], mau)
def ropod(x, y, z, r, L):  # bệ rốc két 19 ống
    ong((x, y - L / 2, z), (x, y + L / 2, z), r, S2, 20); ong((x, y - L / 2 - .12, z), (x, y - L / 2, z), r * .72, XAM, 16, r); ong((x, y + L / 2, z), (x, y + L / 2 + .012, z), r * .95, THEP, 20)
    for k, R in ((1, 0), (6, .42), (12, .77)): [ong((x + math.cos(a) * r * R, y + L / 2, z + math.sin(a) * r * R), (x + math.cos(a) * r * R, y + L / 2 + .02, z + math.sin(a) * r * R), r * .15, (8, 8, 8), 8) for a in [2 * pi * i / k for i in range(k)]]
def tenlua(x, y, z):
    ong((x, y - .75, z), (x, y + .6, z), .088, (62, 66, 50), 12); ong((x, y + .6, z), (x, y + .76, z), .088, (20, 22, 24), 12, .03); ong((x, y + .28, z), (x, y + .33, z), .091, (190, 160, 40), 12)
    for a in (.785, 2.356): [hop(x, y - .62 + k, z - .17, .012, .2, .34, (50, 54, 42)).__setattr__('matrix_world', Matrix.Translation((x, y - .62 + k, z)) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((0, 0, -.17))) for k in (0, .9)]
def khung(ps, r=.022, mau=S2):
    for a, b in zip(ps, ps[1:]): ong(a, b, r, mau, 6)
MUI = [(4.02, .36, 1.9, 1.95, 2.0), (3.35, .46, 1.94, 2.3, 2.62), (2.5, .5, 1.98, 2.36, 2.74), (2.42, .5, 2.0, 2.5, 3.06), (1.6, .53, 2.05, 2.6, 3.2), (.72, .54, 2.1, 2.62, 3.16)]
def tancong():
    loft([(4.45, cat(.3, 1.28, 1.72)), (4.2, cat(.42, 1.12, 1.92)), (3.5, cat(.5, .98, 2.06)), (2.4, cat(.56, .92, 2.16)), (1.1, cat(.62, .9, 2.4)), (.5, cat(.64, .9, 2.86)), (-.7, cat(.66, .9, 3.0)), (-2.1, cat(.6, 1.0, 2.9)), (-3.1, cat(.43, 1.36, 2.66)), (-4.6, cat(.29, 1.74, 2.54)), (-6.5, cat(.21, 2.0, 2.5)), (-7.7, cat(.16, 2.12, 2.48))], S1, sub=1)
    # khung buồng lái
    for y, w, a, b, c in MUI:
        khung([(-w, y, a), (-w * .95, y, b), (-w * .62, y, c), (w * .62, y, c), (w * .95, y, b), (w, y, a)], .026)
    for s in (-1, 1):
        for i in (1, 2): khung([(s * w * (1 if i == 1 else .62), y, a if i == 1 else c) for y, w, a, b, c in MUI], .03)
        khung([(s * .2, y, c + .004) for y, w, a, b, c in MUI[:3]], .016)
        # má hông chứa điện tử
        o = loft([(3.75, [(.05, .98), (.1, 1.06), (.1, 1.4), (.05, 1.5)]), (3.3, [(.1, .9), (.24, 1.0), (.24, 1.56), (.1, 1.66)]), (1.2, [(.1, .9), (.26, 1.0), (.26, 1.6), (.1, 1.72)]), (.5, [(.05, .94), (.1, 1.04), (.1, 1.5), (.05, 1.6)])], S1, muot=False); o.location[0] = s * .52
        [hop(s * .785, 2.9 - i * .72, 1.08, .014, .6, .44, S2, .006) for i in range(3)]; hop(s * .8, 1.9, 1.64, .1, 1.6, .03, XAM)
        # động cơ: cửa hút, vỏ, ống xả loe ra ngoài
        ongvo([(.72, s * .98, 2.56, .28, .3), (.55, s * .98, 2.56, .35, .38), (-.2, s * .99, 2.56, .4, .42), (-1.3, s * .98, 2.56, .39, .4), (-1.75, s * .96, 2.55, .32, .33)], S1); ong((s * .98, .7, 2.56), (s * .98, .735, 2.56), .245, (14, 14, 14), 18); ongvo([(.72, s * .98, 2.56, .1, .1), (.98, s * .98, 2.56, .02, .02)], XAM, 12)
        hop(s * .68, -.5, 2.3, .3, 1.9, .5, S1, .05); hop(s * 1.385, -.55, 2.38, .02, 1.1, .36, S2, .008); [hop(s * 1.39, -.15 - i * .13, 2.44, .02, .05, .22, XAM) for i in range(5)]
        for i in range(3): q = hop(s * 1.06, -1.72 - i * .27, 2.36 + i * .02, .36, .2, .42, THEP, .03); q.rotation_euler[2] = -s * .5; q = hop(s * 1.24, -1.78 - i * .27, 2.41 + i * .02, .05, .14, .3, (12, 11, 10)); q.rotation_euler[2] = -s * .5
        # cánh phụ và vũ khí
        canhngang(s * .58, s * 2.62, (.62, -.5), (.42, -.4), 1.78, 1.7, .2, .12, S1); ong((s * 2.62, .46, 1.7), (s * 2.62, -.46, 1.7), .06, S2, 10)
        for x in (1.45, 2.3): tam([(.38, 1.66), (.3, 1.4), (-.34, 1.4), (-.46, 1.66)], .11, S2).location[0] = s * x
        ropod(s * 2.3, .02, 1.16, .245, 1.75); hop(s * 1.45, 0, 1.3, .36, .9, .1, XAM, .02); hop(s * 1.45, 0, .86, .07, .9, .46, XAM, .01); [tenlua(s * 1.45 + a, 0, z) for a in (-.17, .17) for z in (1.18, .86)]
        # càng trước
        ong((s * .52, 1.55, 1.15), (s * 1.0, 1.05, .46), .075, S2, 10); ong((s * .56, .95, 1.5), (s * .98, 1.05, .52), .05, THEP, 8); ong((s * .9, 1.05, .37), (s * 1.02, 1.05, .37), .05, THEP, 8); banh(s * 1.16, 1.05, .37, .22, S2)
        # cánh đuôi ngang, đèn, dải sáng đội hình, bậc leo, tay nắm
        canhngang(s * .1, s * 1.72, (-7.2, -8.15), (-7.42, -8.1), 2.1, 2.1, .1, .06, S1); hop(s * 2.66, .0, 1.68, .04, .1, .06, (200, 30, 20) if s > 0 else (30, 170, 60)); hop(s * .245, -5.3, 2.2, .02, .7, .05, (176, 190, 120)); hop(s * .655, -1.4, 1.9, .02, .5, .05, (176, 190, 120)); hop(s * .665, -.9, 1.15, .02, .9, .55, S2, .006); hop(s * .6, -2.1, 1.35, .05, .6, .5, S2, .006)
        ong((s * .62, 1.9, 1.96), (s * .62, 1.5, 1.98), .014, DEN, 6); [hop(s * .74, 1.25 - i * .3, .82 - i * .0, .16, .12, .03, DEN) for i in range(2)]; hop(s * .36, -3.6, 1.62, .12, .5, .26, XAM, .02); [hop(s * (.425), -3.44 - i * .12, 1.66 + k * .09, .01, .08, .06, (14, 14, 14)) for i in range(4) for k in range(2)]
    # mũi: cụm kính ngắm
    ong((-.36, 4.5, 1.34), (.36, 4.5, 1.34), .25, S2, 20); ong((-.12, 4.45, 1.34), (.12, 4.45, 1.34), .262, XAM, 20); [hop(s * .24, 4.735, 1.23, .17, .03, .2, (20, 40, 52), .01) for s in (-1, 1)]; ong((0, 4.25, 1.7), (0, 4.25, 1.96), .16, S2, 16, .13); cau_(0, 4.28, 1.98, .16, XAM); hop(0, 4.42, 1.94, .14, .04, .1, (20, 40, 52))
    # lưng, trục rô to
    loft([(1.0, cat(.2, 2.9, 3.2)), (.6, cat(.42, 2.8, 3.42)), (-.7, cat(.42, 2.8, 3.5)), (-1.9, cat(.22, 2.7, 3.16))], S1, sub=1); ong((0, 0, 3.3), (0, 0, 3.72), .24, XAM, 16, .15); ong((0, 0, 3.7), (0, 0, 4.3), .11, THEP, 12)
    loft([(-1.8, cat(.16, 2.8, 3.06)), (-3.4, cat(.13, 2.5, 2.78)), (-7.0, cat(.09, 2.4, 2.6))], S2, sub=1)
    # đuôi đứng, bệ rô to đuôi, càng sau
    tam([(-6.75, 2.3), (-7.45, 3.0), (-8.15, 4.3), (-8.72, 4.3), (-8.3, 2.9), (-7.95, 2.1)], .17, S1, .05); tam([(-8.2, 2.95), (-8.62, 4.2), (-8.8, 4.2), (-8.42, 2.95)], .07, S2, .01); ong((0, -8.05, 3.62), (-.42, -8.05, 3.62), .13, XAM, 12, .09); hop(0, -8.66, 4.3, .05, .1, .08, (200, 30, 20))
    ong((0, -6.9, 2.2), (0, -7.25, .42), .06, S2, 10); ong((0, -7.5, 2.1), (0, -7.25, .5), .04, THEP, 8); [ong((s * .1, -7.25, .24), (s * .1, -7.25, .5), .025, S2, 6) for s in (-1, 1)]; ong((-.07, -7.25, .24), (.07, -7.25, .24), .24, LOP, 18); ong((-.085, -7.25, .24), (.085, -7.25, .24), .13, S2, 12)
    # râu, dao cắt dây, bụng
    tam([(3.1, 2.74), (2.9, 3.0), (2.82, 3.0), (2.84, 2.74)], .03, DEN, 0); ong((0, -4.3, 2.6), (0, -4.5, 3.05), .018, DEN, 6); tam([(-2.6, 1.15), (-2.7, .85), (-2.95, .85), (-3.0, 1.25)], .04, S2, .01); hop(0, -.3, .86, .8, 1.4, .06, S2, .02); hop(0, 1.4, .87, .6, .9, .05, XAM, .02)
def kinhloft(M, co=.965):
    loft([(y, [(w * co, a), (w * .95 * co, b), (w * .62 * co, c * .996), (w * .3, c * .998)]) for y, w, a, b, c in M], KIN, muot=False)
def tancongk(): kinhloft(MUI)
def tancongs():  # pháo mũi, gốc ở trục quay dưới bụng
    ong((0, 0, .02), (0, 0, .2), .24, XAM, 18, .3); [hop(s * .17, .05, -.3, .05, .36, .4, THEP, .02) for s in (-1, 1)]; hop(0, .0, -.24, .26, .74, .22, XAM, .03); ong((0, .3, -.13), (0, 1.5, -.13), .038, DEN, 12); ong((0, .3, -.13), (0, .75, -.13), .065, THEP, 12); ong((0, 1.46, -.13), (0, 1.66, -.13), .06, DEN, 12); hop(.2, -.18, -.16, .16, .3, .14, THEP, .03)
def la(L, c0, c1, z0, zv, n=9, mau=(34, 36, 36)):  # một lá cánh quạt dọc trục x, hơi võng, mút vát
    v, f = [], []; P = [(-.28, 0), (-.1, .5), (.25, .42), (.72, .02), (.25, -.3), (-.1, -.38)]
    for i in range(n + 1):
        t = i / n; x = L * (.1 + .9 * t); c = c0 if t < .9 else c0 + (c1 - c0) * (t - .9) / .1; lui = 0 if t < .9 else (t - .9) * 3.2; d = .075 - .03 * t; a = .16 - .15 * t; z = z0 - zv * t * t
        for p, q in P: yy = -p * c; zz = q * d; v.append((x, yy * math.cos(a) - zz * math.sin(a) - lui, z + yy * math.sin(a) + zz * math.cos(a)))
    k = len(P)
    for i in range(n): f += [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for j in range(k)]
    f += [tuple(range(k))[::-1], tuple(range(n * k, n * k + k))]; return luoi(v, f, mau, True)
def xoayquanh(ds, goc_, truc='Z'):
    for o in ds: o.matrix_world = Matrix.Rotation(goc_, 4, truc) @ Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)
def quat(R, n, c, zv):
    ong((0, 0, -.12), (0, 0, .1), .3, THEP, 18, .26); ong((0, 0, .1), (0, 0, .26), .2, XAM, 16, .1)
    for i in range(n):
        ds = [la(R, c, c * .5, 0, zv), ong((.2, 0, 0), (R * .13, 0, 0), .085, THEP, 10), hop(R * .11, 0, -.06, .34, .3, .12, XAM, .03), ong((.22, .24, -.16), (R * .1, .2, -.02), .026, THEP, 6), hop(R * .965, -.06, -zv * .93 - .012, .16, c * .8, .05, (190, 160, 50))]; xoayquanh(ds, 2 * pi * i / n)
def tancongc(): quat(7.1, 4, .56, .2)
def quatduoi(R, n, c):  # quay quanh trục x
    ong((-.1, 0, 0), (.1, 0, 0), .13, THEP, 12)
    for i in range(n):
        o = la(R, c, c * .8, 0, 0, 3); p = hop(R * .93, -.02, -.03, .12, c * .9, .06, (190, 160, 50)); xoayquanh([o, p], -pi / 2, 'Y')
        for q in (o, p): q.matrix_world = Matrix.Rotation(2 * pi * i / n, 4, 'X') @ q.matrix_world
def tancongd(): quatduoi(1.35, 4, .24)
MUIV = [(6.12, .55, 1.72, 1.9, 2.0), (5.75, .86, 1.74, 2.2, 2.55), (5.0, 1.06, 1.78, 2.42, 3.02), (4.3, 1.14, 1.9, 2.5, 3.14)]
def vantai():
    loft([(6.45, cat(.42, 1.05, 1.62)), (6.1, cat(.72, .84, 1.86)), (5.2, cat(1.04, .66, 2.1)), (4.5, cat(1.16, .6, 2.9)), (3.7, cat(1.24, .58, 3.18)), (0, cat(1.26, .56, 3.22)), (-3.2, cat(1.24, .6, 3.2)), (-4.4, cat(1.0, 1.0, 3.12)), (-5.4, cat(.58, 1.75, 3.0)), (-6.6, cat(.36, 2.2, 2.9)), (-10.2, cat(.2, 2.55, 2.96))], S1, sub=1)
    for y, w, a, b, c in MUIV: khung([(-w, y, a), (-w * .95, y, b), (-w * .62, y, c), (w * .62, y, c), (w * .95, y, b), (w, y, a)], .03)
    khung([(0, y, c + .005) for y, w, a, b, c in MUIV], .028)
    for s in (-1, 1):
        for i in (1, 2): khung([(s * w * (1 if i == 1 else .62), y, a if i == 1 else c) for y, w, a, b, c in MUIV], .03)
        hop(s * 1.225, 2.15, .84, .1, 1.5, 1.86, (12, 13, 13), .01); [hop(s * 1.27, 2.15 + k * .8, .8, .05, .08, 1.94, S2) for k in (-1, 1)]; hop(s * 1.28, .5, .86, .06, 1.56, 1.84, S1, .04); hop(s * 1.315, .5, 1.85, .012, .62, .5, (18, 26, 30), .03); hop(s * 1.3, 1.4, 2.76, .07, 3.3, .06, XAM); hop(s * 1.3, 1.9, .74, .07, 3.6, .05, XAM); hop(s * 1.26, 3.55, 1.1, .03, .8, 1.5, S2, .02); hop(s * 1.275, 3.6, 1.95, .02, .5, .5, (18, 26, 30), .03)
        [ong((s * 1.235, y, 2.15), (s * 1.262, y, 2.15), .27, S2, 18) for y in (-.95, -1.8, -2.65)]; [ong((s * 1.25, y, 2.15), (s * 1.272, y, 2.15), .21, (18, 26, 30), 18) for y in (-.95, -1.8, -2.65)]
        ongvo([(2.0, s * .5, 3.5, .3, .3), (1.8, s * .5, 3.5, .39, .38), (.6, s * .52, 3.5, .43, .42), (-1.2, s * .52, 3.48, .42, .4), (-1.9, s * .56, 3.42, .32, .3)], S1); ong((s * .5, 1.98, 3.5), (s * .5, 2.02, 3.5), .27, (14, 14, 14), 18); ongvo([(1.99, s * .5, 3.5, .26, .26), (2.3, s * .5, 3.5, .16, .16), (2.42, s * .5, 3.5, .03, .03)], S2, 16); q = ong((s * .9, -1.3, 3.5), (s * 1.16, -1.62, 3.52), .24, THEP, 16); ong((s * 1.15, -1.61, 3.52), (s * 1.175, -1.64, 3.522), .2, (10, 10, 10), 16)
        ongvo([(.4, s * 1.55, 1.02, .12, .14), (.1, s * 1.55, 1.02, .34, .36), (-2.9, s * 1.55, 1.02, .34, .36), (-3.3, s * 1.55, 1.02, .12, .14)], S1); [ong((s * 1.55, y, 1.02), (s * 1.55, y + .05, 1.02), .352, S2, 20) for y in (-.5, -2.3)]
        ong((s * 1.1, -1.6, .9), (s * 1.78, -1.75, .44), .07, S2, 10); ong((s * 1.2, -1.6, 2.2), (s * 1.74, -1.75, .6), .055, THEP, 8); banh(s * 1.95, -1.75, .43, .28, S2); banh(s * .27, 4.5, .3, .18, S2)
        canhngang(s * .15, s * 1.7, (-8.5, -9.3), (-8.65, -9.25), 2.72, 2.72, .12, .07, S1); hop(s * .3, -6.9, 2.5, .02, 1.0, .06, (176, 190, 120)); hop(s * 1.28, -3.2, 2.5, .02, .8, .06, (176, 190, 120)); hop(s * 1.68, 1.2, 1.0, .05, .08, .06, (200, 30, 20) if s > 0 else (30, 170, 60)); hop(s * .5, -4.9, 1.7, .1, .5, .3, XAM, .02)
        canhngang(s * 1.1, s * 2.5, (.75, -.25), (.55, -.2), 1.75, 1.62, .16, .1, S1); tam([(.5, 1.6), (.44, 1.36), (-.16, 1.36), (-.26, 1.6)], .1, S2).location[0] = s * 2.2; ropod(s * 2.2, .1, 1.12, .24, 1.6)
    loft([(2.1, cat(.14, 3.0, 3.5)), (1.0, cat(.3, 3.0, 3.86)), (-.8, cat(.5, 3.0, 4.02)), (-2.4, cat(.5, 3.0, 3.9)), (-3.6, cat(.22, 3.0, 3.34))], S1, sub=1); ong((0, 0, 3.8), (0, 0, 4.4), .28, XAM, 16, .18); ong((0, 0, 4.3), (0, 0, 5.0), .14, THEP, 12)
    ong((0, 4.5, 1.0), (0, 4.5, .3), .06, THEP, 8); ong((-.3, 4.5, .3), (.3, 4.5, .3), .05, THEP, 8); hop(0, 6.3, .86, .3, .2, .16, XAM, .03); ong((.5, 6.3, 1.3), (.5, 7.1, 1.34), .018, DEN, 6); ong((0, -2, 3.9), (0, -2.3, 4.4), .018, DEN, 6); loft([(-3.3, cat(.18, 3.1, 3.4)), (-6, cat(.13, 2.85, 3.08)), (-9.8, cat(.1, 2.85, 3.06))], S2, sub=1)
    tam([(-9.3, 2.6), (-10.1, 3.3), (-10.9, 4.9), (-11.5, 4.9), (-11.0, 3.3), (-10.6, 2.5)], .2, S1, .05); ong((0, -10.75, 4.45), (.44, -10.75, 4.45), .15, XAM, 12, .1); ong((0, -9.9, 2.5), (0, -10.4, 1.9), .03, THEP, 6); hop(0, -4.5, 1.1, 1.4, .05, .9, S2, .02).rotation_euler[0] = -.9
def vantaik(): kinhloft(MUIV, .975)
def vantaic(): quat(9.6, 5, .62, .34)
def vantaid(): quatduoi(1.8, 3, .3)
if __name__ == '__main__':
    vat.DS = {f.__name__: f for f in (tancong, tancongk, tancongs, tancongc, tancongd, vantai, vantaik, vantaic, vantaid)}; ten = sys.argv[2:] or list(vat.DS); ra = {}
    for k in ten:
        random.seed(3); moi()
        for n in ([k, k + 'k', k + 'c'] if not sys.argv[1].endswith('.json') and k in ('tancong', 'vantai') else [k]):
            cu = set(bpy.context.scene.objects); vat.DS[n]()
            if n.endswith('c') and n != k: [setattr(o, 'location', o.location + Vector((0, 0, 4.3 if k == 'tancong' else 5))) for o in bpy.context.scene.objects if o not in cu]
        if sys.argv[1].endswith('.json'): ra[k] = xuat(); print(k, ra[k]['n'], 'đỉnh', len(base64.b64decode(ra[k]['i'])) // (6 if ra[k]['n'] < 65536 else 12), 'tam giác', flush=True); continue
        s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 12; s.render.threads_mode = 'FIXED'; s.render.threads = 2; s.render.resolution_x, s.render.resolution_y = 900, 520; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.6, .75, .95, 1)
        for m in bpy.data.materials: m.use_nodes = True; c = m.diffuse_color; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = [a * b for a, b in zip(c, (.11, .14, .07, 1))] if abs(c[2] / max(c[0], .001) - .22) < .05 and abs(c[0] - c[1]) < .01 else c; m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .5
        for i, (d, R) in enumerate((((.75, 1, .35), 15), ((-.9, -.8, .45), 17), ((1, .05, .05), 16))):
            g = Vector((0, -1 if i != 2 else -1.7, 2)); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); c.location = g + Vector(d).normalized() * R * (1.25 if k == 'vantai' else 1); c.rotation_euler = (g - c.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = c
            if not i: l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); s.collection.objects.link(l); l.data.energy = 3; l.rotation_euler = (.6, .5, 0)
            s.render.filepath = f'{sys.argv[1]}/{k}{i}.png'; bpy.ops.render.render(write_still=True)
    if ra:
        import os; c = json.load(open(sys.argv[1])) if os.path.exists(sys.argv[1]) else {}; c.update(ra); json.dump(c, open(sys.argv[1], 'w'))
