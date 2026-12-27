"""Súng cầm tay cho lính, dựng theo kích thước ngoài đời bằng Blender. Cạnh vát có màu thép mòn riêng, bóng khe nướng vào màu đỉnh.
Dùng: python sung.py <tank/assets/linh.json> [thư mục ảnh thử]
Gốc ở lòng bàn tay phải; trong Blender: nòng theo +y, z lên. t: chỗ tay trái, n: đầu nòng."""
import sys, os, json, base64, math, random, numpy as np
import bpy, bmesh
from mathutils import Vector, Matrix; from mathutils.bvhtree import BVHTree
RA = sys.argv[1]; TH = sys.argv[2] if len(sys.argv) > 2 else None; pi = math.pi
# tên: (màu, màu cạnh mòn, nhám, kim loại)
CH = {'den': ((38, 39, 41), (92, 94, 97), .42, .75), 'thep': ((62, 64, 67), (128, 130, 133), .34, .9), 'nhua': ((30, 31, 32), (52, 53, 54), .68, 0), 'go': ((116, 66, 32), (150, 96, 54), .5, 0), 'oliu': ((74, 80, 52), (112, 114, 86), .6, .25), 'dan': ((176, 132, 62), (206, 166, 92), .3, .9), 'dong': ((150, 82, 48), (170, 104, 64), .35, .85), 'kinh': ((20, 34, 46), (40, 56, 70), .08, .4), 'cao': ((22, 22, 22), (30, 30, 30), .9, 0), 'cat': ((126, 112, 80), (150, 136, 102), .7, .1), 'sang': ((150, 152, 154), (190, 192, 194), .28, .95)}
KEY = list(CH)
def moi():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for k in KEY:
        for h in ('', '_v'): m = bpy.data.materials.new(k + h); m.use_nodes = True; c, v, r, q = CH[k]; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*[(a / 255) ** 2.2 for a in (v if h else c)], 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = q
def luoi(v, f, ch, vat=.0015, seg=1, goc=.6):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in v], [], [tuple(q) for q in f]); me.validate(); o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); me.materials.append(bpy.data.materials[ch]); me.materials.append(bpy.data.materials[ch + '_v'])
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); me.shade_smooth()
    if vat: q = o.modifiers.new('b', 'BEVEL'); q.width = vat; q.segments = seg; q.limit_method = 'ANGLE'; q.angle_limit = goc; q.material = 1; q.harden_normals = True
    return o
def pro(ds, w, ch, x=0, vat=.0018, seg=1, thon=1.):  # tấm cắt theo dáng nhìn ngang (y, z), dày w
    n = len(ds); return luoi([(x - w / 2, a, b) for a, b in ds] + [(x + w / 2 * thon, a, b) for a, b in ds], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], ch, vat, seg)
def hop(x, y, z, w, l, h, ch, vat=.0015, nga=0, seg=1): o = pro([(-l / 2, -h / 2), (l / 2, -h / 2), (l / 2, h / 2), (-l / 2, h / 2)], w, ch, 0, vat, seg); o.location = (x, y, z); o.rotation_euler[0] = nga; return o
def tien(ds, ch, n=14, x=0, z=0, vat=.0012, lat=1):  # khối tiện quanh trục nòng: [(y, bán kính)]
    v = [(x + math.cos(g) * r, a, z + math.sin(g) * r * lat) for a, r in ds for g in [2 * pi * i / n for i in range(n)]]; m = len(ds); return luoi(v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)] + [tuple(range(n)), tuple(range((m - 1) * n, m * n))], ch, vat, 1, .75)
def ong(a, b, r, ch, n=8, r2=None, vat=0):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.cross(Vector((.13, .3, .9))).normalized(); w = d.cross(u); r2 = r if r2 is None else r2; return luoi([p + (u * math.cos(t) + w * math.sin(t)) * q for p, q in ((a, r), (b, r2)) for t in [2 * pi * i / n for i in range(n)]], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))], ch, vat, 1, .75)
def cong(ds, r, ch, n=6):  # ống uốn theo các điểm
    for a, b in zip(ds, ds[1:]): ong(a, b, r, ch, n)
def bang_(y0, z0, L, w, d, ch, cong_=0., nga=0., n=7, gan=True):  # băng đạn cong
    P = []; g = -pi / 2 + nga; p = np.array([y0, z0])
    for i in range(n + 1): t = np.array([math.cos(g), math.sin(g)]); q = np.array([-t[1], t[0]]); P.append((p + q * d / 2, p - q * d / 2)); p = p + t * L / n; g += cong_ / n
    o = pro([tuple(a) for a, _ in P] + [tuple(b) for _, b in P[::-1]], w, ch, 0, .003, 2)
    if gan: [pro([tuple(P[i][0] * (1 - k) + P[i][1] * k) for i in range(1, n)] + [tuple(P[i][0] * (1 - k - .1) + P[i][1] * (k + .1)) for i in range(n - 1, 0, -1)], w + .002, ch, 0, .0008) for k in (.25, .62)]
    a, b = P[-1]; m = (a + b) / 2; pro([tuple(a * 1.06 - m * .06), tuple(b * 1.06 - m * .06), tuple(b * 1.06 - m * .06 + t * .012), tuple(a * 1.06 - m * .06 + t * .012)], w + .005, ch, 0, .002)
def cam(ch, y=0., nga=-.32, w=.031, L=.108, d=.046):  # báng tay: có rãnh ngón và vân
    s, c = math.sin(nga), math.cos(nga); T = lambda a, b: (y + a * c - b * -s * -1 if False else y + a + b * -s, b); pro([T(*p) for p in ((.023, .005), (.021, -.02), (.026, -.032), (.02, -.05), (.024, -.064), (.018, -.08), (.024, -L), (-.022, -L - .002), (-.026, -.08), (-.027, -.04), (-.022, -.012), (-.03, .005))], w, ch, 0, .006, 3); [hop(s_ * w / 2, *T(-.004, -.055), .002, .026, .06, ch, .0008, nga) for s_ in (-1, 1)]
def coso(y, z, ch='den', L=.056, H=.034):  # vòng cò và cò
    P = [(y + L * .5, z), (y + L * .5, z - H * .75), (y + L * .36, z - H), (y - L * .36, z - H), (y - L * .5, z - H * .8), (y - L * .5, z)]; Q = [(y + L * .5 - .003, z), (y + L * .5 - .0035, z - H * .7), (y + L * .32, z - H + .003), (y - L * .32, z - H + .003), (y - L * .5 + .003, z - H * .75), (y - L * .5 + .003, z)]
    for i in range(5): luoi([(s * .005, *p) for s in (-1, 1) for p in (P[i], P[i + 1], Q[i + 1], Q[i])], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (3, 0, 4, 7)], ch, 0)
    pro([(y + .003, z), (y + .008, z - .012), (y + .013, z - .024), (y + .008, z - .025), (y + .0, z - .012), (y - .004, z)], .006, 'thep', 0, .001)
def ray(y0, y1, z, w=.021, ch='den'):  # ray gắn kính, có răng
    hop(0, (y0 + y1) / 2, z, w * .72, y1 - y0, .005, ch, .0006); n = int((y1 - y0) / .0105); [hop(0, y0 + (i + .5) * (y1 - y0) / n, z + .004, w, .0055, .0042, ch, .0007) for i in range(n)]
def cham(y, z):  # kính điểm đỏ
    hop(0, y, z + .008, .028, .046, .012, 'den', .002); o = tien([(-.034, .019), (-.03, .021), (-.018, .0205), (-.016, .019), (.016, .019), (.018, .0205), (.032, .021), (.036, .0195)], 'den', 18, 0, z + .036); o.location[1] = y; [ong((0, y + s * .0365, z + .036), (0, y + s * .037, z + .036), .0172, 'kinh', 16) for s in (-1, 1)]; ong((0, y, z + .054), (0, y, z + .062), .008, 'den', 10, vat=.001); ong((-.018, y, z + .036), (-.028, y, z + .036), .008, 'den', 10, vat=.001)
def oc(x, y, z, r=.0035, ch='thep'): ong((x, y, z), (x + (.0014 if x > 0 else -.0014), y, z), r, ch, 7)
def ngan():
    pro([(-.052, .032), (.128, .032), (.13, .036), (.13, .054), (.126, .058), (-.05, .058), (-.054, .054)], .0255, 'den', 0, .0032, 2); [hop(s * .0128, -.036 + i * .0055, .045, .0012, .0026, .021, 'thep', .0004) for s in (-1, 1) for i in range(6)]; hop(.0085, .034, .0545, .0112, .034, .0085, 'sang', .0008); pro([(-.048, .014), (-.034, .032), (.125, .032), (.125, .018), (.044, .016), (.04, .008), (-.02, .004)], .024, 'nhua', 0, .003, 2); tien([(.128, .0075), (.1325, .0075), (.1325, .0048), (.1295, .0048)], 'sang', 12, 0, .046, 0)
    cam('nhua', -.018, -.3, .029, .098, .046); coso(.028, .014, 'nhua', .058, .034); hop(0, .118, .0605, .0035, .008, .005, 'den', .0008); hop(0, -.042, .0605, .02, .008, .006, 'den', .001); [hop(s * .006, -.0465, .0615, .003, .001, .003, 'sang', 0) for s in (-1, 1)]; pro([(.066, .003), (.122, .003), (.122, .016), (.066, .016)], .022, 'den', 0, .002); ong((0, .122, .0095), (0, .1245, .0095), .008, 'kinh', 10); hop(0, .003, -.099, .031, .046, .009, 'nhua', .002, .3); return (0, .012, -.034), (0, .134, .046)
def tieu():
    tien([(-.075, .021), (-.07, .0225), (.2, .0225), (.205, .0205)], 'den', 16, 0, .058); pro([(-.075, .05), (-.078, .034), (-.05, .02), (.04, .018), (.062, .026), (.096, .024), (.098, .056)], .03, 'den', 0, .003, 2); hop(.0215, .055, .06, .0035, .052, .018, 'sang', .001); [hop(s * .0155, .012, .038, .0016, .1, .003, 'thep', .0006) for s in (-1, 1)]
    pro([(.1, .03), (.108, .022), (.265, .022), (.282, .032), (.282, .074), (.1, .074)], .044, 'nhua', 0, .009, 3); [hop(s * .0225, .13 + i * .021, .048, .0016, .009, .034, 'cao', .0006) for s in (-1, 1) for i in range(7)]; tien([(.28, .0085), (.33, .0085), (.332, .0125), (.352, .0125), (.354, .0095), (.372, .0095), (.374, .0075)], 'den', 14, 0, .058); tien([(.2, .0105), (.3, .0105), (.304, .009)], 'den', 12, 0, .088)
    ong((-.012, .285, .088), (-.034, .285, .092), .005, 'den', 8, vat=.001); [pro([(.292, .07), (.312, .07), (.308, .108), (.296, .108)], .004, 'den', s * .011, .001) for s in (-1, 1)]; hop(0, .302, .098, .0025, .003, .016, 'thep', .0004); tien([(.296, .0148), (.308, .0148), (.308, .0125), (.296, .0125)], 'den', 14, 0, .098, 0)
    bang_(.079, .03, .215, .024, .036, 'den', .46, .12); cam('nhua', -.022, -.3, .031, .1); coso(.03, .019, 'nhua', .056, .034); ong((-.0165, -.012, .03), (.0165, -.012, .03), .005, 'thep', 9, vat=.0008)
    [ong((s * .0165, -.07, .046), (s * .0165, -.275, .04), .0048, 'thep', 8) for s in (-1, 1)]; pro([(-.285, .066), (-.272, .068), (-.268, .03), (-.276, -.04), (-.292, -.044), (-.296, .03)], .036, 'nhua', 0, .005, 2); pro([(-.297, .058), (-.294, .058), (-.29, -.038), (-.295, -.038)], .034, 'cao', 0, .001); hop(0, -.078, .052, .036, .014, .04, 'den', .003); ray(-.03, .11, .084); cham(.045, .09); [oc(s * .0155, a, b) for s in (-1, 1) for a, b in ((-.045, .034), (.075, .034), (.088, .05))]; cong([(.02, -.075, .03), (.03, -.05, -.02), (.028, .06, -.05), (.024, .2, -.02), (.02, .26, .03)], .0045, 'oliu', 4); return (0, .19, .02), (0, .378, .058)
def trung():
    pro([(-.14, .008), (-.14, .078), (.215, .078), (.22, .07), (.22, .022), (.19, .012), (.03, .006)], .048, 'den', 0, .003, 2); pro([(-.1, .078), (-.094, .098), (.13, .1), (.175, .086), (.18, .078)], .054, 'den', 0, .004, 2); [hop(s * .02, .03, .1, .006, .17, .004, 'thep', .001) for s in (-1, 1)]; hop(.0255, .1, .055, .003, .07, .026, 'sang', .001); hop(-.03, .105, .074, .02, .075, .012, 'den', .002)
    tien([(.22, .015), (.26, .0145), (.27, .0125), (.6, .0105), (.602, .012), (.63, .012), (.632, .0098), (.69, .0098), (.692, .0135), (.7, .0148), (.752, .013), (.754, .0095)], 'den', 14, 0, .058); [hop(math.cos(a) * .0135, .725, .058 + math.sin(a) * .0135, .003, .036, .003, 'cao', 0) for a in (0, pi / 3, 2 * pi / 3, pi, 4 * pi / 3, 5 * pi / 3)]; tien([(.2, .013), (.24, .0145), (.52, .0145), (.53, .0115), (.565, .0115)], 'den', 12, 0, .026); hop(0, .56, .042, .02, .034, .05, 'den', .004)
    pro([(.215, .006), (.225, -.004), (.42, .0), (.435, .012), (.435, .05), (.215, .05)], .05, 'nhua', 0, .008, 3); [hop(s * .0255, .245 + i * .024, .03, .0018, .011, .026, 'cao', .0006) for s in (-1, 1) for i in range(7)]; pro([(.24, .076), (.43, .072), (.43, .078), (.24, .083)], .03, 'den', 0, .002); [hop(0, .255 + i * .022, .081, .02, .009, .003, 'cao', 0) for i in range(8)]
    [cong([(s * .012, .5, .03), (s * .02, .42, -.002), (s * .024, .29, -.012)], .0055, 'thep', 7) for s in (-1, 1)]; [hop(s * .024, .283, -.012, .014, .022, .01, 'cao', .002) for s in (-1, 1)]; pro([(.575, .066), (.6, .066), (.594, .104), (.584, .104)], .005, 'den', 0, .001); [pro([(.578, .078), (.6, .078), (.598, .108), (.582, .108)], .0025, 'den', s * .01, .0008) for s in (-1, 1)]
    cong([(.012, .23, .085), (.026, .235, .125), (.022, .35, .13)], .005, 'thep', 7); tien([(.24, .011), (.35, .011)], 'nhua', 10, .022, .13)
    bx = hop(-.012, .1, -.056, .078, .155, .118, 'oliu', .006, 0, 2); [hop(-.012, .1, -.056 + d, .08, .157, .006, 'oliu', .002) for d in (-.04, .035)]; hop(-.012, .02, -.03, .03, .006, .03, 'thep', .001); [ong((-.052 + .012 * math.sin(a * 2.6), .078 + (i % 3) * 0, .012 + i * .0092), (-.052 + .012 * math.sin(a * 2.6), .13, .012 + i * .0092), .0044, 'dan', 7, .0026) for i, a in enumerate(np.linspace(0, 1, 7))]; [ong((-.052 + .012 * math.sin(a * 2.6), .13, .012 + i * .0092), (-.052 + .012 * math.sin(a * 2.6), .15, .012 + i * .0092), .0027, 'dong', 6, .0008) for i, a in enumerate(np.linspace(0, 1, 7))]
    cam('nhua', -.02, -.3, .032, .104); coso(.032, .007, 'den'); pro([(-.138, .074), (-.2, .068), (-.262, .072), (-.368, .078), (-.374, .072), (-.372, -.046), (-.352, -.052), (-.3, -.03), (-.235, .004), (-.14, .012)], .036, 'nhua', 0, .008, 3); pro([(-.384, .072), (-.373, .074), (-.371, -.048), (-.381, -.044)], .035, 'cao', 0, .002); pro([(-.32, .052), (-.24, .05), (-.24, .03), (-.32, .008)], .038, 'cao', 0, .002); ray(-.085, .1, .101); cham(.0, .107); [oc(s * .0245, a, b, .004) for s in (-1, 1) for a, b in ((-.12, .022), (-.12, .06), (.0, .022), (.19, .06), (.06, .06))]; return (0, .33, -.004), (0, .758, .058)
def dai():
    pro([(-.13, .004), (-.13, .118), (.32, .118), (.33, .108), (.33, .012), (.32, .004)], .078, 'den', 0, .004, 2); pro([(-.04, .118), (-.034, .134), (.18, .134), (.196, .118)], .07, 'den', 0, .004, 2); hop(0, .07, .138, .02, .17, .006, 'thep', .002); [hop(s * .04, .1, .05, .003, .32, .008, 'thep', .001) for s in (-1, 1)]; [oc(s * .0395, a, b, .006) for s in (-1, 1) for a in (-.11, -.02, .09, .2, .3) for b in (.02, .1)]
    tien([(.33, .036), (.336, .038), (.35, .038), (.352, .031), (.56, .031), (.562, .035), (.578, .035), (.58, .026)], 'den', 18, 0, .062); [hop(math.cos(a) * .031, .375 + i * .03, .062 + math.sin(a) * .031, .012 if abs(math.sin(a)) > .5 else .003, .016, .003 if abs(math.sin(a)) > .5 else .012, 'cao', 0) for i in range(6) for a in [k * pi / 3 + (i % 2) * pi / 6 for k in range(6)]]
    tien([(.56, .0215), (.7, .0205), (1.08, .0165), (1.09, .0165), (1.092, .021), (1.1, .0235), (1.19, .0235), (1.2, .02), (1.2, .009), (1.19, .009)], 'thep', 16, 0, .062, .001); [hop(s * .0225, 1.12 + i * .024, .062, .004, .012, .02, 'cao', 0) for s in (-1, 1) for i in range(3)]; cong([(0, .5, .1), (.0, .49, .15), (0, .6, .155), (0, .6, .1)], .006, 'thep', 7); tien([(.5, .013), (.59, .013)], 'go', 10, 0, .154)
    hop(0, -.137, .062, .09, .016, .112, 'den', .004); [cong([(s * .046, -.14, .112), (s * .052, -.215, .108), (s * .052, -.215, .016), (s * .046, -.14, .012)], .007, 'thep', 8) for s in (-1, 1)]; [luoi_tay(s * .052, -.215) for s in (-1, 1)]; pro([(-.146, .072), (-.17, .086), (-.174, .08), (-.15, .05)], .03, 'thep', 0, .002); hop(.052, .13, .07, .024, .03, .014, 'thep', .003); ong((.06, .13, .07), (.095, .13, .07), .0065, 'thep', 9, vat=.001); tien([(.075, .012), (.076, .012)], 'cao', 8, .09, .07)
    hop(-.112, .13, -.036, .1, .3, .17, 'oliu', .005, 0, 2); [hop(-.112, .13, -.036 + d, .103, .303, .007, 'oliu', .002) for d in (-.055, .0, .055)]; hop(-.112, -.022, .03, .04, .006, .04, 'thep', .001); hop(-.06, .13, .07, .05, .11, .012, 'thep', .002)
    for i in range(7): x = -.052 - i * .0165; z = .082 - .0055 * (i - 1) ** 2 * .35; ong((x, .072, z), (x, .155, z), .0082, 'dan', 9, .0068); ong((x, .155, z), (x, .186, z), .0062, 'dong', 8, .0012); hop(x, .1, z, .017, .012, .017, 'den', .001)
    pro([(-.02, .134), (.0, .19), (.012, .19), (.02, .134)], .006, 'den', .012, .001); pro([(-.02, .134), (.0, .19), (.012, .19), (.02, .134)], .006, 'den', -.012, .001); hop(0, .06, .16, .04, .1, .016, 'den', .003); o = tien([(-.07, .024), (-.06, .027), (.06, .027), (.07, .031), (.09, .031)], 'den', 18, 0, .196); o.location[1] = .06; [ong((0, .06 + a, .196), (0, .06 + a + .001, .196), r, 'kinh', 16) for a, r in ((-.0705, .02), (.0905, .027))]; return (.052, -.215, .06), (0, 1.205, .062)
def luoi_tay(x, y): o = tien([(-.034, .013), (-.03, .0155), (.0, .0165), (.03, .0155), (.034, .013)], 'nhua', 12, 0, 0); o.rotation_euler[0] = pi / 2; o.location = (x, y, .062); return o
def gia():
    tien([(-.02, .05), (.02, .05)], 'den', 16, 0, 0).rotation_euler[0] = pi / 2; ong((0, 0, -.1), (0, 0, .0), .024, 'thep', 14, vat=.002); hop(0, 0, -.1, .09, .09, .03, 'den', .006); [hop(s * .046, 0, .016, .01, .07, .07, 'den', .003) for s in (-1, 1)]
    for p in ((-.42, .5, -.47), (.42, .5, -.47), (0, -.64, -.47)):
        a, b = Vector((p[0] * .08, p[1] * .08, -.1)), Vector(p); m = a.lerp(b, .55); ong(a, m, .021, 'oliu', 12, vat=.002); ong(m, b, .0155, 'thep', 12); ong(m - (b - a).normalized() * .015, m + (b - a).normalized() * .015, .027, 'den', 12, vat=.003); q = pro([(-.045, 0), (.05, 0), (.03, .02), (-.03, .02)], .07, 'den', 0, .003); q.location = b; q.rotation_euler[2] = math.atan2(-p[0], p[1])
    cong([(-.2, .24, -.275), (.2, .24, -.275)], .007, 'thep', 7); ong((0, -.1, -.13), (0, -.04, -.03), .008, 'thep', 8); return (0, 0, 0), (0, 0, 0)
def ba():
    tien([(-.62, .046), (-.616, .048), (-.6, .046), (-.52, .03), (-.47, .0255), (-.4, .031), (-.34, .031), (-.31, .0225), (.33, .0225), (.332, .025), (.35, .025), (.352, .0225), (.355, .0205), (.352, .0195)], 'oliu', 18, 0, .085); tien([(-.6165, .044), (-.6175, .044), (-.6, .03)], 'cao', 16, 0, .085, 0)
    tien([(-.245, .027), (-.235, .0335), (-.09, .035), (.03, .0345), (.05, .0335), (.058, .027)], 'go', 18, 0, .085, .002); [tien([(a, .0355), (a + .012, .0355)], 'den', 18, 0, .085) for a in (-.225, .03)]; [hop(s * .0335, -.09, .085, .002, .12, .003, 'cao', 0) for s in (-1, 1)]
    pro([(-.045, .062), (-.05, .03), (-.03, .014), (.045, .014), (.06, .03), (.055, .062)], .028, 'den', 0, .004, 2); cam('go', -.012, -.26, .03, .104); coso(.03, .015, 'den', .058, .036); pro([(-.2, .056), (-.19, .056), (-.15, .056), (-.152, .034), (-.158, -.05), (-.196, -.052), (-.198, .034)], .028, 'go', 0, .006, 3); hop(0, -.055, .034, .012, .014, .018, 'thep', .002, .4)
    pro([(.12, .105), (.145, .105), (.14, .17), (.128, .17)], .008, 'den', 0, .001); hop(0, .134, .172, .02, .006, .016, 'den', .001); pro([(-.02, .105), (.0, .105), (-.004, .165), (-.016, .165)], .022, 'den', 0, .001)
    hop(.036, .0, .105, .02, .07, .05, 'den', .003); pro([(-.055, .125), (.07, .125), (.075, .14), (.075, .175), (.03, .188), (-.05, .18), (-.06, .165)], .042, 'den', .052, .005, 2); tien([(-.1, .017), (-.095, .0195), (-.05, .0175)], 'cao', 14, .052, .155); ong((.052, -.1005, .155), (.052, -.101, .155), .013, 'kinh', 12); ong((.052, .075, .158), (.052, .078, .158), .016, 'kinh', 14); ong((.072, .02, .15), (.084, .02, .15), .009, 'den', 10, vat=.001); cong([(.0, .3, .06), (.02, .2, -.02), (.025, .02, -.09), (.02, -.2, -.05), (0, -.36, .05)], .0055, 'oliu', 4); return (0, -.176, -.008), (0, .355, .085)
def qua():
    tien([(-.02, .0185), (.13, .0185), (.14, .02), (.15, .028), (.21, .0425), (.225, .0435), (.29, .0435), (.3, .042), (.36, .029), (.42, .016), (.428, .011), (.45, .0105), (.462, .006), (.463, .001)], 'oliu', 20, 0, 0, .0012); [tien([(a, .0442), (a + .006, .0442)], c, 20, 0, 0, .0006) for a, c in ((.226, 'thep'), (.284, 'cat'))]; tien([(.428, .0112), (.45, .0108), (.463, .006)], 'sang', 12); [hop(math.cos(a) * .024, .02, math.sin(a) * .024, .012 if abs(math.cos(a)) > .5 else .002, .06, .002 if abs(math.cos(a)) > .5 else .012, 'thep', .0004) for a in (0, pi / 2, pi, 3 * pi / 2)]; return (0, 0, 0), (0, 0, 0)
T = lambda p: (-p[0], p[2], p[1]); b64 = lambda a: base64.b64encode(a.tobytes()).decode()
def goi(ti=1):
    dg = bpy.context.evaluated_depsgraph_get(); O, I, kho = [], [], {}
    for o in [q for q in bpy.context.scene.objects if q.type == 'MESH']:
        if ti < 1:
            if max(o.dimensions) < .05: continue
            o.modifiers.clear(); q = o.modifiers.new('d', 'DECIMATE'); q.decimate_type = 'DISSOLVE'; q.angle_limit = .5; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); m = o.matrix_world; nm = m.to_3x3().inverted_safe().transposed(); cn = me.corner_normals; ms = [KEY.index(x.name.split('_')[0]) * 2 + x.name.endswith('_v') for x in o.data.materials]
        for t in me.loop_triangles:
            for l in t.loops:
                p = m @ me.vertices[me.loops[l].vertex_index].co; n = nm @ cn[l].vector; n.normalize(); c = ms[min(t.material_index, 1)]; k = (*[round(a, 5) for a in p], *[round(a, 1) for a in n], c)
                if k not in kho: kho[k] = len(O); O.append((p.copy(), n.copy(), c))
                I.append(kho[k])
        e.to_mesh_clear()
    bv = BVHTree.FromPolygons([o[0] for o in O], [tuple(I[i:i + 3]) for i in range(0, len(I), 3)]); rnd = random.Random(4); H = []; xa = .06
    while len(H) < 40: q = Vector([rnd.uniform(-1, 1) for _ in range(3)]); .1 < q.length < 1 and H.append(q.normalized())
    p = np.array([T(o[0]) for o in O]); s = float(np.abs(p).max()) / 32767; C = []
    for q, n, c in O:
        h = 0
        for d in H:
            if d.dot(n) < 0: d = -d
            r = bv.ray_cast(q + n * .0012, d, xa)
            if r[0] is not None: h += 1 - r[3] / xa * .6
        a = CH[KEY[c >> 1]]; k = .32 + .68 * (1 - h / 40) ** 1.1; C.append([*[v * k for v in a[c & 1]], 0])
    v = [[0, CH[KEY[c >> 1]][2] * 255, CH[KEY[c >> 1]][3] * 255, 255] for *_, c in O]
    return {'s': s, 'n': len(O), 'p': b64((p / s).round().astype(np.int16)), 'm': b64((np.array([T(o[1]) for o in O]) * 127).round().astype(np.int8)), 'i': b64(np.array(I, np.uint16)), 'c': b64(np.clip(C, 0, 255).round().astype(np.uint8)), 'v': b64(np.array(v).round().astype(np.uint8))}, len(I) // 3
def anh(ten):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 16; s.render.threads_mode = 'FIXED'; s.render.threads = 2; s.render.resolution_x, s.render.resolution_y = 760, 380; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .8, .95, 1); Q = [o.matrix_world @ Vector(c) for o in s.objects if o.type == 'MESH' for c in o.bound_box]; lo, hi = [Vector([f(p[i] for p in Q) for i in range(3)]) for f in (min, max)]; g = (lo + hi) / 2; R = (hi - lo).length; l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); s.collection.objects.link(l); l.data.energy = 4; l.rotation_euler = (.6, .7, 0)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); c.location = g + Vector((1, -.35, .35)).normalized() * R * 1.45; c.rotation_euler = (g - c.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = c; s.render.filepath = f'{TH}/s_{ten}.png'; bpy.ops.render.render(write_still=True)
KQ = {}
for f in (ngan, tieu, trung, dai, gia, ba, qua):
    moi(); t, n = f(); bpy.context.view_layer.update(); g, a = goi(); TH and anh(f.__name__); g2, b = goi(.5); KQ[f.__name__] = {**g, 'it': g2, 't': T(t), 'n': T(n)}; print('SÚNG', f.__name__, g['n'], a, 'tam giác, nhẹ', b, flush=True)
ra = json.load(open(RA)) if os.path.exists(RA) else {}; ra['sung'] = KQ; json.dump(ra, open(RA, 'w')); print(os.path.getsize(RA) // 1024, 'KB')
