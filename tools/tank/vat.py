"""Mô hình phố và bến sông dựng bằng Blender, nướng bóng khe vào màu đỉnh, xuất gọn cho game.
Dùng: python vat.py <tank/assets/vat.json> [tên...]   (có tên và đích là thư mục thì chụp thử ra <tên>.png; đích là .json thì chỉ thay các tên đó). Trong game: x phải, y lên, z tới trước."""
import bpy, sys, math, json, base64, random, numpy as np
from mathutils import Vector, Matrix; from mathutils.bvhtree import BVHTree
pi = math.pi; MAU = []
def moi():
    bpy.ops.wm.read_factory_settings(use_empty=True); MAU.clear()
def gan(o, mau, muot=False):
    if tuple(mau) not in MAU: MAU.append(tuple(mau))
    k = 'c%d' % MAU.index(tuple(mau)); m = bpy.data.materials.get(k) or bpy.data.materials.new(k); m.diffuse_color = (*[(c / 255) ** 2.2 for c in mau], 1); o.data.materials.clear(); o.data.materials.append(m)
    if muot: o.data.shade_smooth()
    return o
def luoi(v, f, mau, muot=False, vat=0, seg=1):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in v], [], f); me.validate(); o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); gan(o, mau, muot)
    if vat: q = o.modifiers.new('b', 'BEVEL'); q.width = vat; q.segments = seg; q.limit_method = 'ANGLE'
    return o
def hop(x, y, z, w, l, h, mau, vat=0, xoay=0):  # tâm x,y đáy z; y = dọc xe
    v = [(a * w / 2, b * l / 2, c * h) for a in (-1, 1) for b in (-1, 1) for c in (0, 1)]; o = luoi(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mau, vat=vat); o.location = (x, y, z); o.rotation_euler[2] = xoay; return o
def ong(a, b, r, mau, n=8, r2=None):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.cross(Vector((.13, .3, .9))).normalized(); w = d.cross(u); r2 = r if r2 is None else r2; v = [p + (u * math.cos(t) + w * math.sin(t)) * q for p, q in ((a, r), (b, r2)) for t in [2 * pi * i / n for i in range(n)]]; return luoi(v, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))], mau, n > 6)
def cau_(x, y, z, r, mau, s=(1, 1, 1), n=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=n + 1, radius=r, location=(x, y, z)); o = bpy.context.object; o.scale = s; return gan(o, mau, True)
def loft(tr, mau, muot=True, sub=0, chon=None):  # tr: [(y, [(x,z)...nửa phải từ dưới lên])], tự đối xứng
    v, f, n = [], [], len(tr[0][1]) * 2
    for y, p in tr: v += [(a, y, c) for a, c in p] + [(-a, y, c) for a, c in reversed(p)]
    for i in range(len(tr) - 1):
        for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    f += [tuple(range(n))[::-1], tuple(range((len(tr) - 1) * n, len(tr) * n))]; o = luoi(v, f, mau, muot)
    if sub: q = o.modifiers.new('s', 'SUBSURF'); q.levels = sub
    return o
KINH, LOP, NHUA, CROM = (26, 34, 40), (24, 24, 25), (40, 41, 43), (196, 200, 204)
def banh(x, y, r, w=.2, mam=CROM):
    s = 1 if x > 0 else -1; ong((x - s * w, y, r), (x, y, r), r, LOP, 20); ong((x - s * .02, y, r), (x + s * .012, y, r), r * .66, mam, 14); ong((x, y, r), (x + s * .022, y, r), r * .2, (90, 92, 94), 8); [hop(x + s * .014, y, 0, .012, r * .16, r * 1.1, (60, 62, 64)).__setattr__('matrix_world', Matrix.Translation((x + s * .014, y, r)) @ Matrix.Rotation(a * pi / 5 * 2, 4, 'X') @ Matrix.Translation((0, 0, r * .42)) @ Matrix.Diagonal((1, 1, .36, 1))) for a in range(5)]
def xehoi(tr, kc, ban, cua, nen=(255, 255, 255)):
    loft([(y, [(w * .82, zb), (w * .97, zb + .1), (w, (zb + zt) / 2), (w * .98, zt - .1), (w * .86, zt - .01), (w * .4, zt + .02)]) for y, w, zb, zt in tr], nen, sub=1)
    loft([(y, [(w * 1.12, .9), (w, zt - .1), (w * .9, zt - .02), (w * .4, zt)]) for y, w, zt in kc], KINH); y0, y1 = kc[1][0], kc[-2][0]; w = kc[2][1]; zt = kc[2][2]
    loft([(y0 + .05, [(w * .93, zt - .045), (w * .9, zt - .005), (w * .4, zt + .012)]), ((y0 + y1) / 2, [(w * .98, zt - .05), (w * .93, zt + .012), (w * .4, zt + .035)]), (y1, [(w * .95, zt - .06), (w * .91, zt - .01), (w * .4, zt + .01)])], nen)
    for s in (-1, 1):
        for i, y in enumerate(cua): ong((s * w * 1.145, y, .93), (s * w * .99, y - .02, zt - .06), .034, nen if i % 2 == 0 else NHUA, 6)
        ong((s * w * 1.1, kc[0][0] + .06, .97), (s * w * .96, y0 + .04, zt - .04), .036, nen, 6); ong((s * w * 1.1, kc[-1][0] - .08, 1.), (s * w * .95, y1, zt - .06), .045, nen, 6); hop(s * (w * 1.12 + .13), kc[0][0] + .28, .96, .16, .1, .13, nen, .03)
        for y in ban: ong((s * .6, y, .33), (s * (tr[3][1] + .004), y, .33), .4, (16, 16, 17), 22); banh(s * (tr[3][1] + .02), y, .325)
        for y in cua[:2]: hop(s * (tr[4][1] + .004), y + .35, .8, .02, .16, .03, CROM, .006)
def oto():
    xehoi([(-1.98, .6, .42, .66), (-1.92, .74, .3, .8), (-1.6, .83, .24, .93), (-.9, .86, .2, .98), (0, .87, .2, .97), (.8, .86, .2, .95), (1.5, .81, .22, .84), (1.86, .72, .28, .74), (1.95, .58, .36, .64)], [(1.02, .64, .96), (.38, .62, 1.42), (-.3, .63, 1.49), (-1.15, .62, 1.45), (-1.75, .62, 1.0)], (-1.22, 1.22), (.3, -.45, -1.12))
    for s in (-1, 1): hop(s * .56, 1.78, .6, .34, .2, .13, (232, 238, 240), .05, s * -.4); hop(s * .62, -1.87, .72, .2, .16, .22, (150, 22, 18), .05, s * .3)
    hop(0, 1.9, .36, .9, .12, .16, NHUA, .03); hop(0, 1.955, .5, .46, .02, .1, (240, 240, 236)); hop(0, -1.955, .56, .46, .04, .1, (240, 240, 236)); hop(0, -1.93, .3, 1.1, .1, .12, NHUA, .03)
def oto7():
    xehoi([(-2.2, .7, .42, .8), (-2.15, .8, .34, .95), (-1.8, .86, .3, 1.02), (-.9, .89, .27, 1.05), (0, .9, .27, 1.04), (.9, .89, .27, 1.02), (1.65, .85, .3, .96), (2.08, .77, .34, .84), (2.18, .64, .42, .7)], [(1.12, .68, 1.03), (.55, .67, 1.62), (-.3, .68, 1.72), (-1.85, .67, 1.68), (-2.14, .68, 1.05)], (-1.35, 1.38), (.5, -.42, -1.28))
    for s in (-1, 1): hop(s * .6, 2., .7, .36, .2, .14, (232, 238, 240), .05, s * -.4); hop(s * .74, -2.12, .8, .16, .14, .42, (150, 22, 18), .04); ong((s * .52, -1.7, 1.77), (s * .52, .3, 1.8), .02, NHUA, 6)
    hop(0, 2.13, .44, 1, .12, .26, NHUA, .03); hop(0, 2.2, .56, .46, .02, .1, (240, 240, 236)); hop(0, -2.2, .7, .46, .04, .1, (240, 240, 236)); hop(0, -2.17, .36, 1.4, .1, .14, NHUA, .03)
def tai():  # xe tải nhỏ thùng bạt
    hop(0, 1.55, .62, 1.66, 1.35, .62, (255, 255, 255), .1); loft([(.95, [(.8, 1.2), (.76, 2.02), (.4, 2.06)]), (1.5, [(.8, 1.2), (.75, 2.04), (.4, 2.08)]), (2.1, [(.8, 1.2), (.7, 1.98), (.4, 2.)]), (2.24, [(.78, 1.2), (.66, 1.3), (.4, 1.3)])], (255, 255, 255)); hop(0, 2.18, 1.3, 1.36, .1, .58, KINH, .02).rotation_euler[0] = .16; [hop(s * .785, 1.62, 1.28, .04, .74, .55, KINH, .02) for s in (-1, 1)]; hop(0, -.75, .62, 1.0, 5.2, .16, (52, 54, 56)); hop(0, -1.1, .78, 1.9, 3.7, .5, (70, 110, 150), .02); hop(0, -1.1, 1.28, 1.86, 3.64, 1.15, (96, 112, 86), .12)
    for i in range(5): hop(0, -2.8 + i * .85, 1.28, 1.9, .05, 1.17, (78, 92, 70), .02)
    for s in (-1, 1): banh(s * .84, 1.45, .38); banh(s * .9, -1.7, .38, .34); hop(s * .58, 2.23, .74, .28, .06, .18, (236, 240, 240), .03); hop(s * .8, -2.96, .8, .18, .04, .14, (160, 24, 20)); ong((s * .84, 2.2, 1.35), (s * 1.02, 2.3, 1.6), .015, NHUA, 5); hop(s * 1.03, 2.3, 1.5, .1, .05, .3, NHUA, .02)
    hop(0, 2.24, .5, 1.5, .1, .16, NHUA, .03)
def moto():
    W = (255, 255, 255); Y = [(.62, .27), (-.6, .27)]
    for y, r in Y: bpy.ops.mesh.primitive_torus_add(major_radius=r - .035, minor_radius=.042, major_segments=22, minor_segments=7, location=(0, y, r), rotation=(0, pi / 2, 0)); gan(bpy.context.object, LOP, True); ong((-.05, y, r), (.05, y, r), .06, CROM, 10); [ong((0, y, r), (0, y + math.cos(a) * .22, r + math.sin(a) * .22), .009, CROM, 4) for a in [i * pi / 4 for i in range(8)]]
    [ong((s * .06, .62, .27), (s * .055, .44, .8), .02, CROM, 7) for s in (-1, 1)]; ong((0, .45, .78), (0, .38, 1.0), .03, NHUA, 8); ong((-.33, .32, 1.03), (.33, .32, 1.03), .014, NHUA, 6); [ong((s * .22, .325, 1.03), (s * .34, .31, 1.03), .02, LOP, 7) for s in (-1, 1)]
    loft([(.3, [(.06, .55), (.11, .7), (.1, .95), (.05, 1.04)]), (.42, [(.1, .5), (.17, .66), (.13, .95), (.05, 1.08)]), (.52, [(.05, .52), (.09, .68), (.08, .96), (.03, 1.06)])], W, sub=1); [loft([(.12, [(.02, .3), (.03, .5), (.02, .62)]), (.36, [(.02, .34), (.03, .6), (.02, .78)]), (.44, [(.01, .42), (.02, .6), (.01, .74)])], W, sub=1).__setattr__('location', (s * .17, 0, 0)) for s in (-1, 1)]
    loft([(-.86, [(.03, .68), (.05, .74), (.03, .78)]), (-.6, [(.09, .52), (.13, .66), (.08, .76)]), (-.2, [(.1, .42), (.14, .56), (.08, .72)]), (.1, [(.07, .36), (.1, .46), (.05, .52)])], W, sub=1); loft([(-.84, [(.07, .76), (.1, .81), (.05, .84)]), (-.5, [(.11, .73), (.14, .79), (.06, .82)]), (-.12, [(.09, .7), (.12, .74), (.05, .76)]), (.02, [(.05, .68), (.07, .7), (.03, .71)])], (30, 28, 28), sub=1)
    hop(0, 0, .22, .2, .42, .22, (74, 76, 78), .05); ong((.13, -.1, .25), (.15, -.82, .36), .045, CROM, 10); hop(0, .5, .9, .16, .1, .13, (238, 240, 238), .04); hop(0, -.88, .66, .13, .06, .08, (176, 24, 20), .02); hop(0, -.92, .5, .18, .02, .13, (240, 240, 236)); [ong((s * .28, .36, 1.03), (s * .34, .36, 1.18), .008, NHUA, 5) for s in (-1, 1)]; [cau_(s * .35, .36, 1.2, .05, NHUA, (1, .3, .7), 0) for s in (-1, 1)]; loft([(.84, [(.03, .5), (.05, .54), (.03, .57)]), (.62, [(.04, .54), (.07, .58), (.04, .61)]), (.4, [(.04, .46), (.06, .5), (.04, .53)])], W, sub=1)
def ghe():  # ghe gỗ mui vòm
    G = (112, 74, 44); st = [(-4.6, .35, .95), (-3.8, .85, .72), (-2, 1.15, .6), (0, 1.22, .55), (2, 1.12, .62), (3.8, .75, .85), (4.9, .12, 1.35)]; loft([(y, [(w * .45, -.35), (w * .9, 0), (w, h)]) for y, w, h in st], G); loft([(y, [(w * .8, h - .04), (w * .4, h + .01)]) for y, w, h in st[1:-1]], (134, 96, 60)); st2 = [(a, 1.02 * math.cos(a), 1.12 * math.sin(a)) for a in [pi * i / 10 for i in range(11)]]
    for y0, y1 in ((-2.8, .6),): v = [(c, y, .55 + s) for y in (y0, y1) for _, c, s in st2] + [(c * .95, y, .5 + s) for y in (y0, y1) for _, c, s in st2]; luoi(v, [(i, i + 1, 12 + i, 11 + i) for i in range(10)] + [(22 + i, 33 + i, 34 + i, 23 + i) for i in range(10)], (150, 126, 84), True); [ong((c1, y, .56 + s1), (c2, y, .56 + s2), .03, (92, 66, 40), 5) for y in (y0, -1.1, y1) for (_, c1, s1), (_, c2, s2) in zip(st2, st2[1:])]
    ong((.3, -4.2, .8), (.1, -5.8, .1), .035, (60, 60, 60), 6); hop(.2, -4., .7, .4, .55, .4, (150, 40, 32), .05); [cau_(.35 * math.cos(i * 2.4), 1.6 + .3 * i, .86, .22, c) for i, c in enumerate(((74, 120, 44), (210, 150, 40), (84, 130, 50), (196, 74, 40), (70, 116, 44)))]
def thuyen():  # du thuyền nhà hàng ba tầng
    T, D = (244, 242, 234), (186, 40, 34); st = [(-17, 3.2, 1.7), (-14, 3.8, 1.5), (0, 4, 1.4), (10, 3.7, 1.5), (15, 2.3, 1.9), (19, .3, 2.7)]; loft([(y, [(w * .6, -.6), (w * .95, .1), (w, h)]) for y, w, h in st], (30, 74, 120)); loft([(y, [(w * 1.01, h - .3), (w * 1.02, h), (w * .4, h + .02)]) for y, w, h in st], T)
    for t, (y0, y1, w) in enumerate(((-15.5, 11, 6.6), (-15, 8.5, 6.4), (-14, 5, 6))):
        z = 1.5 + t * 2.7; L = y1 - y0; hop(0, (y0 + y1) / 2, z, w - .5, L - .6, 2.4, T); hop(0, (y0 + y1) / 2, z + .75, w - .42, L - .52, 1.25, (58, 82, 96)); n = int(L / 1.7); [hop(s * (w / 2 - .22), y0 + .4 + i * (L - .8) / n, z, .1, .16, 2.4, T) for i in range(n + 1) for s in (-1, 1)]; [hop(x, y, z, .16, .1, 2.4, T) for x in (-2, -.7, .7, 2) for y in (y0 + .28, y1 - .28)]; hop(0, (y0 + y1) / 2, z + 2.45, w + .5, L + 1, .16, D if t == 2 else T, .05); [ong((s * (w / 2 + .1), y0, z + q), (s * (w / 2 + .1), y1, z + q), .03, (216, 170, 70), 5) for s in (-1, 1) for q in (.5, .95)]; [ong((s * (w / 2 + .1), y0 + i * L / n, z), (s * (w / 2 + .1), y0 + i * L / n, z + 2.4), .04, T, 5) for i in range(0, n + 1, 2) for s in (-1, 1)]
    v = [(-3.6, -15, 9.75), (3.6, -15, 9.75), (3.6, 6, 9.75), (-3.6, 6, 9.75), (0, -12.5, 11.4), (0, 3.6, 11.4)]; luoi(v, [(1, 2, 5, 4), (3, 0, 4, 5), (0, 1, 4), (2, 3, 5)], D); [hop(0, 9.2, 1.6, 3.2, 2.4, 2.1, T, .2) for i in (0,)]; hop(0, 9.3, 2.5, 3.24, 2.44, .75, KINH, .1)
def sen(x, y, z, r, tang=3, mau=((236, 120, 160), (246, 168, 192), (250, 206, 216))):
    for t in range(tang):
        n = 9 - t; q = r * (1 - t * .22); ng = .5 + t * .42
        for i in range(n):
            a = 2 * pi * (i + t * .5) / n; d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-math.sin(a), math.cos(a), 0)); v = []; 
            for k in range(6): u = k / 5; w = math.sin(pi * min(1, u * .82 + .1)) ** .8 * q * .34 * (0.02 if k == 5 else 1); c = d * (q * (.18 + math.cos(ng) * u * (1.1 - .25 * u))) + Vector((0, 0, q * math.sin(ng) * (u * 1.1) + q * .28 * u * u)); v += [c - s * w - d * -.0, c - d * w * .0 + Vector((0, 0, -w * .3)), c + s * w]
            luoi([Vector((x, y, z)) + p for p in v], [(k * 3 + j, k * 3 + j + 1, k * 3 + j + 4, k * 3 + j + 3) for k in range(5) for j in range(2)], mau[t % 3], True)
    ong((x, y, z), (x, y, z + r * .42), r * .16, (226, 190, 70), 12, r * .24)
def densen():
    ong((0, 0, 0), (0, 0, .35), .24, (90, 96, 96), 12, .16); ong((0, 0, .3), (0, 0, 4.2), .07, (48, 84, 70), 10, .05); [ong((0, 0, 3.6), (s * .8, 0, 4.0), .03, (48, 84, 70), 6) for s in (-1, 1)]; [ong((s * .8, 0, 3.98), (s * .8, 0, 4.1), .05, (60, 120, 80), 8, .14) for s in (-1, 1)]; [sen(q, 0, z, r, 2) for q, z, r in ((-.8, 4.08, .34), (.8, 4.08, .34), (0, 4.2, .42))]
def cotdien():
    B = (150, 146, 138); ong((0, 0, 0), (0, 0, 8.6), .17, B, 10, .11); [hop(0, -.02, z, 2 if z > 8 else 1.5, .1, .1, (96, 92, 86)) for z in (8.2, 7.2)]; [ong((x, -.02, z), (x, -.02, z + .2), .05, (86, 50, 38), 7) for z in (8.3,) for x in (-.9, -.35, .35, .9)]; hop(.34, 0, 5.6, .42, .34, .62, (190, 192, 188), .03); hop(-.3, 0, 4.9, .3, .26, .44, (70, 74, 76), .03); hop(0, .2, 6.4, .24, .16, 1.0, (52, 54, 56)); [cau_(.26 * math.cos(i * 1.9), .2 + .12 * math.sin(i * 1.9), 6.2 + i * .09, .16, (34, 34, 36), (1, .6, .5), 0) for i in range(6)]
def bienben():  # bệ chữ lớn ở công viên
    hop(0, 0, 0, 13.5, 1.8, .5, (176, 172, 164), .05); hop(0, 0, .5, 12.8, 1.2, .35, (196, 192, 184), .05); c = bpy.data.curves.new('t', 'FONT'); c.body = 'BẾN NINH KIỀU'; c.size = 1.85; c.extrude = .16; c.bevel_depth = .03; c.align_x = 'CENTER'; c.resolution_u = 3; c.font = bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'); o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); o.location = (0, 0, .95); o.rotation_euler = (pi / 2, 0, pi); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); q = bpy.data.objects.new('t2', me); q.matrix_world = o.matrix_world @ Matrix.Diagonal((12 / o.dimensions.x, 1, 1, 1)); bpy.data.objects.remove(o); bpy.context.scene.collection.objects.link(q); gan(q, (214, 40, 34))
def cau():  # cầu đi bộ dáng chữ S, hai cụm sen
    P = []; n = 48; L = 200
    for i in range(n + 1): t = i / n; P.append(Vector((math.sin(t * 2 * pi) * 17, (t - .5) * L, 1.2 + 6.4 * math.sin(pi * t) ** .8)))
    def dai(dx0, dx1, z0, z1, mau):
        v = []; 
        for i, p in enumerate(P): d = (P[min(n, i + 1)] - P[max(0, i - 1)]).normalized(); s = Vector((d.y, -d.x, 0)); v += [p + s * dx0 + Vector((0, 0, z0)), p + s * dx1 + Vector((0, 0, z0)), p + s * dx1 + Vector((0, 0, z1)), p + s * dx0 + Vector((0, 0, z1))]
        luoi(v, [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(n) for j in range(4)], mau)
    T = (238, 238, 232); dai(-3.6, 3.6, -.9, 0, T); dai(-3.2, 3.2, 0, .06, (170, 120, 96)); [dai(s * 3.45 - .06, s * 3.45 + .06, z, z + .1, (200, 206, 208)) for s in (-1, 1) for z in (.55, 1.1)]
    for i, p in enumerate(P):
        d = (P[min(n, i + 1)] - P[max(0, i - 1)]).normalized(); s = Vector((d.y, -d.x, 0)); [ong(p + s * k * 3.45, p + s * k * 3.45 + Vector((0, 0, 1.15)), .05, (200, 206, 208), 5) for k in (-1, 1)]
        if i % 6 == 3: ong((p.x, p.y, -5), (p.x, p.y, p.z - .8), 1., (206, 204, 196), 14, .8); hop(p.x, p.y, p.z - 1.9, 6, 1.6, 1.1, T, .2)
    [sen(P[i].x, P[i].y, P[i].z + 1.4, 6.6, 3) or ong((P[i].x, P[i].y, P[i].z), (P[i].x, P[i].y, P[i].z + 1.5), 1.6, (96, 160, 90), 14, 2.2) for i in (15, 33)]
def xeday():  # xe đẩy bán hàng có dù
    hop(0, 0, .45, 1.5, .75, .5, (206, 208, 206), .02); hop(0, 0, .95, 1.6, .85, .05, (190, 194, 196)); hop(0, .28, 1., 1.4, .06, .55, (150, 180, 186), .01); [hop(x, 0, 1., .3, .4, .22, c, .04) for x, c in ((-.5, (226, 180, 60)), (-.1, (200, 70, 40)), (.3, (230, 226, 210)))]; [ong((s * .62, .42, .22), (s * .62, .36, .22), .22, LOP, 14) for s in (-1, 1)]; [hop(s * .7, -.3, 0, .05, .05, .5, NHUA) for s in (-1, 1)]; ong((.5, -.2, .9), (.5, -.2, 2.55), .025, CROM, 6); n = 8; v = [(.5, -.2, 2.7)] + [(.5 + math.cos(i * pi / 4) * 1.35, -.2 + math.sin(i * pi / 4) * 1.35, 2.25) for i in range(n)]; [luoi([v[0], v[1 + i], v[1 + (i + 1) % n]], [(0, 1, 2)], ((206, 44, 36), (244, 240, 230))[i % 2]) for i in range(n)]
    for i, (x, y) in enumerate(((1.6, -.9), (2.2, -.3), (1.5, -1.6))): c = ((196, 40, 34), (36, 92, 170), (196, 40, 34))[i]; ong((x, y, .26), (x, y, .3), .16, c, 12); [ong((x + a, y + b, 0), (x + a * .8, y + b * .8, .27), .018, c, 4) for a in (-.12, .12) for b in (-.12, .12)]
def lancan():  # lan can bờ kè, khúc 3 m
    [hop(x, 0, 0, .24, .24, 1.02, (222, 218, 206), .02) or hop(x, 0, 1.02, .32, .32, .1, (236, 232, 222), .02) for x in (-1.5,)]; [ong((-1.5, 0, z), (1.5, 0, z), .035, (176, 184, 188), 6) for z in (.35, .62, .9)]; hop(0, 0, 0, 3, .2, .16, (206, 202, 192))
def bang():  # ghế đá công viên
    [hop(s * .62, 0, 0, .14, .42, .42, (170, 166, 156), .02) for s in (-1, 1)]; hop(0, 0, .42, 1.7, .5, .09, (206, 200, 188), .02); hop(0, -.24, .5, 1.7, .08, .46, (206, 200, 188), .02); hop(0, -.195, .6, 1.2, .012, .24, (176, 54, 44))
def it(ti):  # bản nhẹ cho xe ở xa: bỏ chi tiết vụn rồi giảm tam giác
    bpy.context.view_layer.update()
    for o in list(bpy.context.scene.objects):
        if max(o.dimensions) < .3: bpy.data.objects.remove(o); continue
        for m in list(o.modifiers): m.type == 'BEVEL' and o.modifiers.remove(m)
        if len(o.data.polygons) > 12: q = o.modifiers.new('d', 'DECIMATE'); q.ratio = ti
def oto_it(): oto(); it(.24)
def oto7_it(): oto7(); it(.24)
def tai_it(): tai(); it(.35)
def moto_it(): moto(); it(.16)
def lop(r, w):  # một bánh rời, tâm ở gốc, trục ngang x
    ong((-w / 2, 0, 0), (w / 2, 0, 0), r, LOP, 22); [ong((s * w / 2, 0, 0), (s * (w / 2 + .012), 0, 0), r * .92, (34, 34, 35), 22, r * .84) for s in (-1, 1)]; [ong((s * (w / 2 + .004), 0, 0), (s * (w / 2 + .02), 0, 0), r * .58, (235, 235, 232), 16, r * .54) for s in (-1, 1)]; [ong((s * (w / 2), 0, 0), (s * (w / 2 + .05), 0, 0), r * .2, (120, 122, 120), 10) for s in (-1, 1)]
    for i in range(18): a = i * pi / 9; o = hop(0, 0, 0, w * .98, r * .13, r * .06, (18, 18, 19)); o.location = (0, math.cos(a) * r * .985, math.sin(a) * r * .985); o.rotation_euler = (a - pi / 2, 0, 0)
    for s in (-1, 1):
        for i in range(6): a = i * pi / 3; ong((s * (w / 2 + .01), math.cos(a) * r * .36, math.sin(a) * r * .36), (s * (w / 2 + .04), math.cos(a) * r * .36, math.sin(a) * r * .36), r * .05, (90, 92, 90), 6)
def banhxe(): lop(.42, .26)
def banhto(): lop(.56, .38)
S1, S2, DEN = (255, 255, 255), (206, 206, 200), (30, 31, 31)
def ghengoi(x, y, z, w=.5): hop(x, y, z, w, .46, .12, (58, 60, 50), .03); q = hop(x, y - .24, z + .08, w, .1, .52, (58, 60, 50), .03); q.rotation_euler[0] = .16
def dai127(z=0, y=0):  # súng máy nặng 12,7 mm, nòng hướng +y, trục xoay ở gốc
    hop(0, y - .1, z - .08, .13, .62, .17, DEN, .015); ong((0, y + .2, z), (0, y + 1.28, z), .021, DEN, 10); ong((0, y + .2, z), (0, y + .62, z), .036, (46, 47, 46), 10); [ong((0, y + .26 + i * .07, z), (0, y + .29 + i * .07, z), .043, DEN, 10) for i in range(5)]; ong((0, y + 1.24, z), (0, y + 1.4, z), .034, DEN, 10); [ong((s * .05, y - .4, z + .02), (s * .09, y - .53, z + .05), .016, DEN, 6) for s in (-1, 1)]; hop(.17, y - .02, z - .14, .18, .32, .22, (92, 98, 70), .015); hop(.09, y, z + .03, .1, .1, .03, (176, 146, 70)); hop(0, y - .05, z - .22, .08, .2, .16, DEN)
def jeep():  # xe trinh sát mui trần, trụ súng giữa xe
    hop(0, -.1, .42, 1.5, 4.0, .16, (48, 50, 46)); loft([(2.02, [(.6, .62), (.78, .74), (.76, 1.0), (.4, 1.05)]), (1.7, [(.66, .58), (.86, .7), (.84, 1.06), (.4, 1.12)]), (.72, [(.7, .56), (.9, .68), (.9, 1.12), (.4, 1.2)])], S1); hop(0, 2.03, .6, 1.1, .06, .4, (52, 54, 50)); [hop(-.42 + i * .14, 2.07, .64, .05, .02, .32, DEN) for i in range(7)]; [ong((s * .62, 1.98, .86), (s * .62, 2.07, .86), .1, (236, 238, 226), 14) for s in (-1, 1)]; hop(0, 2.14, .5, 1.72, .12, .2, S2, .03); ong((-.5, 2.2, .56), (.5, 2.2, .56), .03, (110, 84, 52), 8)
    for s in (-1, 1):
        hop(s * .87, -.35, .56, .08, 2.1, .52, S1, .02); hop(s * .87, -1.72, .56, .08, .72, .7, S1, .02); hop(s * .92, 1.28, 1.0, .34, 1.15, .06, S2, .02); hop(s * .92, -1.32, 1.0, .34, 1.1, .06, S2, .02); hop(s * .98, .3, .5, .2, .9, .05, (48, 50, 46)); ong((s * .84, .66, 1.1), (s * .78, .52, 1.66), .025, DEN, 7); hop(s * 1.06, .72, 1.24, .14, .04, .2, DEN, .02); hop(s * .86, -2.06, .74, .14, .04, .12, (166, 26, 20)); ong((s * .8, -1.15, 1.05), (s * .8, -1.15, 1.32), .02, DEN, 6)
    hop(0, .68, .6, 1.64, .1, .52, S2, .02); q = hop(0, .6, 1.12, 1.58, .03, .5, (120, 142, 150)); q.rotation_euler[0] = .2; ong((-.79, .5, 1.66), (.79, .5, 1.66), .022, DEN, 7); ong((-.79, .67, 1.12), (.79, .67, 1.12), .022, DEN, 7); hop(0, -.55, .54, 1.62, 2.6, .05, (70, 72, 62)); hop(0, -2.04, .56, 1.7, .06, .5, S1, .02); ong((0, -2.12, .92), (0, -2.3, .92), .38, LOP, 20); ong((0, -2.3, .92), (0, -2.32, .92), .2, S2, 14)
    ghengoi(.42, .02, .62); ghengoi(-.42, .02, .62); ghengoi(0, -1.72, .62, 1.3); ong((-.42, .5, 1.02), (-.42, .42, 1.06), .17, DEN, 18); ong((0, -.78, .56), (0, -.78, 1.5), .05, (60, 62, 58), 10); [ong((s * .3, -.78, .58), (0, -.78, 1.0), .025, (60, 62, 58), 6) for s in (-1, 1)]; hop(-.6, -1.25, .6, .3, .5, .3, (84, 90, 64), .02); ong((-.76, -1.95, 1.2), (-.76, -2.05, 2.6), .008, DEN, 5)
def jeepsung(): dai127(); hop(0, .22, -.12, .7, .025, .46, (150, 152, 144), .01); hop(0, .22, .2, .12, .03, .14, DEN)
def camion():  # xe tải quân sự chở lính, thùng trần có ghế hai bên
    hop(0, -.4, .74, .96, 6.6, .22, (46, 48, 44)); loft([(3.2, [(.8, .86), (1.02, 1.0), (1.0, 1.52), (.5, 1.6)]), (2.75, [(.82, .84), (1.08, .98), (1.06, 1.62), (.5, 1.7)]), (2.0, [(.84, .84), (1.1, .98), (1.1, 1.7), (.5, 1.76)])], S1, muot=False); loft([(2.02, [(.86, .84), (1.1, .98), (1.08, 1.72), (.5, 1.76)]), (1.86, [(.86, .84), (1.1, .98), (.98, 2.42), (.5, 2.5)]), (.72, [(.86, .84), (1.1, .98), (.98, 2.42), (.5, 2.5)])], S1, muot=False); q = hop(0, 2.045, 1.79, 1.74, .05, .54, KINH, .02); q.rotation_euler[0] = .225; hop(0, .7, 1.85, 1.3, .03, .4, KINH)
    for s in (-1, 1): q = hop(s * 1.045, 1.38, 1.74, .03, .8, .52, KINH, .02); q.rotation_euler[1] = -s * .13; hop(s * 1.09, 1.34, .98, .03, 1.02, .02, DEN); hop(s * 1.12, .98, 1.5, .03, .14, .04, DEN); hop(s * 1.02, 2.42, 1.02, .46, 1.3, .07, S2, .02); ong((s * .8, 3.16, 1.24), (s * .8, 3.26, 1.24), .12, (236, 238, 226), 14); hop(s * 1.2, 2.0, 1.72, .08, .04, .4, DEN, .02); hop(s * 1.0, 1.4, .6, .3, .7, .06, (52, 54, 50)); hop(s * .85, .4, .72, .5, .5, .46, (66, 70, 56), .04)
    hop(0, 3.2, .98, 1.05, .08, .5, (48, 50, 46)); [hop(0, 3.25, 1.02 + i * .09, 1.0, .03, .035, S2) for i in range(5)]; hop(0, 3.4, .72, 2.2, .16, .26, S2, .03); hop(0, -1.62, 1.12, 2.3, 4.3, .1, (92, 82, 62))
    for s in (-1, 1):
        [hop(s * 1.15, -1.62, 1.22 + k * .22, .06, 4.3, .17, S1, .01) for k in range(3)]; [hop(s * 1.19, .4 - i * 1.02, 1.1, .05, .1, .86, S2, .01) for i in range(5)]; hop(s * .92, -1.62, 1.5, .42, 4.1, .06, (112, 90, 58), .01); [hop(s * .78, .3 - i * 1.28, 1.2, .06, .08, .32, (56, 58, 50)) for i in range(4)]
    hop(0, .5, 1.2, 2.3, .07, .66, S1, .01); hop(0, -3.77, 1.2, 2.3, .07, .5, S1, .01); [hop(s * 1.0, -3.84, .92, .2, .05, .12, (166, 26, 20)) for s in (-1, 1)]
    for y in (.44, -3.7): [ong((s * 1.13, y, 1.8), (s * 1.13, y, 1.92), .025, (56, 58, 50), 6) for s in (-1, 1)]
def boc():  # xe thiết giáp 8 bánh
    loft([(3.72, [(.7, .9), (.98, 1.1), (.9, 1.22), (.5, 1.24)]), (2.55, [(.82, .62), (1.32, 1.12), (1.14, 1.72), (.6, 1.78)]), (1.5, [(.86, .6), (1.36, 1.14), (1.12, 2.02), (.6, 2.06)]), (-3.35, [(.86, .6), (1.36, 1.14), (1.12, 2.02), (.6, 2.06)]), (-3.62, [(.8, .74), (1.24, 1.16), (1.04, 1.96), (.6, 2.0)])], S1, muot=False)
    hop(0, 3.28, 1.18, 1.7, .9, .05, S2, .02).rotation_euler[0] = -.36
    for s in (-1, 1):
        hop(s * 1.3, -.1, 1.16, .34, 6.9, .06, S2, .02); [hop(s * 1.24, 2.35 - i * 1.3, 1.34, .03, .92, .5, S2, .015).__setattr__('rotation_euler', (0, -s * .27, 0)) for i in range(5)]; hop(s * .92, 3.36, 1.36, .24, .16, .18, (52, 54, 50), .02); ong((s * .92, 3.44, 1.45), (s * .92, 3.47, 1.45), .07, (236, 238, 226), 12); hop(s * 1.12, -3.66, 1.3, .16, .05, .14, (166, 26, 20)); ong((s * .5, 1.9, 1.96), (s * .5, 1.9, 2.02), .3, S2, 16); [hop(s * .5 + a, 2.22, 1.9, .16, .08, .12, KINH, .01) for a in (-.2, 0, .2)]; hop(s * .62, -2.45, 2.04, .5, 1.5, .05, S2, .02); hop(s * 1.02, -2.45, 2.06, .05, 1.5, .34, S2, .01).rotation_euler[1] = s * .5; ong((s * 1.2, .8, 1.95), (s * 1.24, -.9, 1.95), .035, (90, 72, 48), 6); hop(s * .98, -1.2, 1.9, .16, .9, .16, (96, 100, 74), .03)
    hop(0, -2.45, 1.98, 1.72, 1.6, .06, (40, 41, 38)); hop(0, -3.66, .92, 1.1, .06, .96, S2, .03); [hop(s * .5, 1.0, 2.02, .44, .34, .1, DEN, .02) for s in (-1, 1)]; [ong((a, 3.6, 1.0), (a, 3.78, .92), .05, (60, 62, 58), 8) for a in (-.6, .6)]; ong((-.95, .3, 2.0), (-1.0, .1, 3.9), .012, DEN, 5)
def boctham():  # tháp pháo của xe thiết giáp, gốc ở mặt nóc
    loft([(.95, [(.4, .02), (.62, .08), (.5, .46), (.24, .5)]), (.5, [(.6, 0), (.86, .08), (.66, .56), (.3, .6)]), (-.6, [(.62, 0), (.88, .08), (.68, .58), (.3, .62)]), (-1.05, [(.5, .04), (.7, .12), (.56, .5), (.26, .54)])], S1, muot=False); ong((0, 0, -.04), (0, 0, .05), .84, (52, 54, 50), 24); hop(.36, -.1, .58, .34, .42, .3, (56, 58, 54), .03); hop(.36, .12, .64, .22, .02, .18, KINH); ong((-.32, -.25, .58), (-.32, -.25, .66), .27, S2, 16); [ong((s * .74, .35 - i * .16, .3), (s * .94, .5 - i * .16, .42), .045, (60, 62, 56), 8) for s in (-1, 1) for i in range(3)]
def bocnong():  # pháo 30 mm, gốc ở tai máng
    hop(0, .05, -.12, .3, .4, .26, (60, 62, 58), .03); ong((0, .2, 0), (0, 2.35, 0), .034, DEN, 12); ong((0, .2, 0), (0, .85, 0), .06, (60, 62, 58), 12); ong((0, 2.3, 0), (0, 2.52, 0), .055, DEN, 12); ong((.17, .2, -.02), (.17, .85, -.02), .02, DEN, 8)
def banhxe_it(): ong((-.13, 0, 0), (.13, 0, 0), .42, LOP, 10); ong((-.14, 0, 0), (.14, 0, 0), .24, (235, 235, 232), 8)
def banhto_it(): ong((-.19, 0, 0), (.19, 0, 0), .56, LOP, 10); ong((-.2, 0, 0), (.2, 0, 0), .32, (235, 235, 232), 8)
DS = {f.__name__: f for f in (oto, oto7, tai, moto, ghe, thuyen, densen, cotdien, bienben, cau, xeday, lancan, bang, oto_it, oto7_it, tai_it, moto_it, banhxe, banhto, jeep, jeepsung, camion, boc, boctham, bocnong, banhxe_it, banhto_it)}
def xuat():
    dg = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update(); V, N, C, G = [], [], [], []
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH': continue
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); m = o.matrix_world; nm = m.to_3x3().inverted_safe().transposed(); cl = MAU[int(o.data.materials[0].name[1:].split('.')[0])]; cn = me.corner_normals
        for t in me.loop_triangles:
            for l in t.loops: V.append(m @ me.vertices[me.loops[l].vertex_index].co); q = nm @ cn[l].vector; q.normalize(); N.append(q); C.append(cl)
        e.to_mesh_clear()
    P = [tuple(v) for v in V]; bv = BVHTree.FromPolygons(P, [(i, i + 1, i + 2) for i in range(0, len(P), 3)]); lon = max(max(abs(c) for c in p) for p in P); xa = min(2.2, lon * .7); rnd = random.Random(4); H = []
    while len(H) < 40: q = Vector([rnd.uniform(-1, 1) for _ in range(3)]); .1 < q.length < 1 and H.append(q.normalized())
    kho, I, O = {}, [], []; ao = {}
    for p, n, c in zip(P, N, C):
        k = (*[round(a, 3) for a in p], *[round(a, 1) for a in n], c)
        if k not in kho:
            h = 0; b = Vector(p) + n * .012
            for q in H:
                if q.dot(n) < 0: q = -q
                if bv.ray_cast(b, q, xa)[0] is not None: h += 1
                elif q.z < 0 and lon < 8 and p[2] < .9: h += .5
            kho[k] = len(O); O.append((p, n, [a * (.3 + .7 * (1 - h / 40) ** 1.1) for a in c]))
        I.append(kho[k])
    b64 = lambda a: base64.b64encode(a.tobytes()).decode(); T = lambda p: (-p[0], p[2], p[1])  # Blender (x,y,z lên) -> game (x, y lên, z trước), lật x để giữ chiều tay
    p = np.array([T(o[0]) for o in O], np.float32); s = float(np.abs(p).max()) / 32767; I = np.array(I).reshape(-1, 3); return {'s': s, 'n': len(O), 'p': b64((p / s).round().astype(np.int16)), 'm': b64((np.array([T(o[1]) for o in O]) * 127).round().astype(np.int8)), 'c': b64(np.clip([o[2] for o in O], 0, 255).round().astype(np.uint8)), 'i': b64(I.astype(np.uint32 if len(O) > 65535 else np.uint16).reshape(-1))}
if __name__ == '__main__':
    ra = {}
    for k in (sys.argv[2:] or DS):
        random.seed(3); moi(); DS[k](); ra[k] = xuat(); print('VAT', k, ra[k]['n'], 'đỉnh', len(base64.b64decode(ra[k]['i'])) // (6 if ra[k]['n'] < 65536 else 12), 'tam giác', flush=True)
        if len(sys.argv) > 2 and not sys.argv[1].endswith('.json'):
            s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 16; s.render.threads_mode = 'FIXED'; s.render.threads = 2; s.render.resolution_x, s.render.resolution_y = 640, 400; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 1.; w.node_tree.nodes['Background'].inputs[0].default_value = (.6, .75, .95, 1)
            for m in bpy.data.materials: m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = m.diffuse_color; m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .35
            P = [o.matrix_world @ Vector(c) for o in s.objects if o.type == 'MESH' for c in o.bound_box]; lo, hi = [Vector([f(p[i] for p in P) for i in range(3)]) for f in (min, max)]; g = (lo + hi) / 2; R = (hi - lo).length; c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); c.location = g + Vector((.75, 1, .42)).normalized() * R * 1.25; c.rotation_euler = (g - c.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = c; c.data.clip_end = 2000; l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); s.collection.objects.link(l); l.data.energy = 3; l.rotation_euler = (.6, .5, 0); s.render.filepath = f'{sys.argv[1]}/{k}.png'; bpy.ops.render.render(write_still=True)
    if len(sys.argv) <= 2: json.dump(ra, open(sys.argv[1], 'w'))
    elif sys.argv[1].endswith('.json'): c = json.load(open(sys.argv[1])); c.update(ra); json.dump(c, open(sys.argv[1], 'w'))
