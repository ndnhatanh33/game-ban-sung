"""Dựng mặt tiền nhà phố Việt Nam bằng Blender (bpy, Cycles) rồi chụp thẳng thành tấm ảnh dùng chung cho game.
Mỗi ô 5,2 x 3,45 m là mô hình thật: cửa lùi vào tường, chớp nghiêng, cửa cuốn, lan can, hàng quán có chiều sâu.
Dùng: python mat_tien.py <thư mục tạm> <phần> <tổng>   rồi   python mat_tien.py --ghep <thư mục tạm> <tank/assets/t>
Alpha: 1 = tường (nhuộm màu sơn), 0.75 = giữ màu, 0.5 = kính. Ảnh thứ hai là hướng mặt (normal)."""
import sys, os, random, math
W, H, COT, HANG = 5.2, 3.45, 4, 12
if sys.argv[1] == '--ghep':
    import numpy as np; from PIL import Image
    T, O = sys.argv[2:4]; A = np.zeros((4096, 2048, 4), np.uint8); N = np.full((4096, 2048, 3), 128, np.uint8)
    for i in range(COT * HANG):
        c, m, n = [np.asarray(Image.open(f'{T}/{i:02d}_{k}.png').convert('RGB')) for k in 'cmn']; y, x = i // COT * 340, i % COT * 512; mk = m[..., 0].astype(int); al = np.where(mk > 200, 255, np.where(mk > 70, 191, 128)); A[y:y + 340, x:x + 512, :3] = c; A[y:y + 340, x:x + 512, 3] = al; N[y:y + 340, x:x + 512] = n
    a, b = Image.fromarray(A), Image.fromarray(N); a.save(O + '/pho.webp', quality=84, method=6, exact=True); b.resize((1024, 2048), Image.LANCZOS).save(O + '/pho_n.webp', quality=84, method=6); a.resize((1024, 2048), Image.LANCZOS).save(O + '/pho_nho.webp', quality=84, method=6, exact=True); b.resize((512, 1024), Image.LANCZOS).save(O + '/pho_n_nho.webp', quality=84, method=6); a.convert('RGB').resize((1024, 2048)).save(T + '/xem.png'); sys.exit()
import bpy; from mathutils import Vector
T, phan, tong = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
def moi():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 40; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.render.threads_mode = 'FIXED'; s.render.threads = 2; s.render.resolution_x, s.render.resolution_y = 512, 340; s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.93, .96, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .78
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); c.data.type = 'ORTHO'; c.data.ortho_scale = W; c.location = (W / 2, -20, H / 2); c.rotation_euler = (math.pi / 2, 0, 0); s.camera = c; c.data.clip_end = 60
    l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); s.collection.objects.link(l); l.data.energy = 1.05; l.data.angle = .9; l.rotation_euler = (math.radians(38), math.radians(-14), 0); return s
def vl(ten, mau, mk=.75, ro=.7, kl=0, tuong=False, phat=0, van=0):
    k = bpy.data.materials.get(ten)
    if k: return k
    m = bpy.data.materials.new(ten); m['mk'] = mk; m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*[(c / 255) ** 2.2 for c in mau], 1); b.inputs['Roughness'].default_value = ro; b.inputs['Metallic'].default_value = kl
    if phat: b.inputs['Emission Color'].default_value = b.inputs['Base Color'].default_value; b.inputs['Emission Strength'].default_value = phat
    if tuong or van:
        g = nt.nodes.new('ShaderNodeNewGeometry'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (2.6, 2.6, .3) if tuong else (3, 3, 3); mp.inputs['Location'].default_value = (random.random() * 90, 0, random.random() * 90); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.4; n.inputs['Detail'].default_value = 9; r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .34; r.color_ramp.elements[1].position = .62; d = .74 if tuong else 1 - van; r.color_ramp.elements[0].color = (d, d * .97, d * .92, 1); r.color_ramp.elements[1].color = (1, 1, 1, 1)
        x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; nt.links.new(g.outputs['Position'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs[0]); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], x.inputs[6]); x.inputs[7].default_value = b.inputs['Base Color'].default_value; nt.links.new(x.outputs[2], b.inputs['Base Color'])
        n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 26; n2.inputs['Detail'].default_value = 6; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .22; bp.inputs['Distance'].default_value = .02; nt.links.new(g.outputs['Position'], n2.inputs[0]); nt.links.new(n2.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    return m
def hop(x0, x1, y0, y1, z0, z1, m, xoay=0, vat=0):
    v = [(a, b, c) for a in (x0, x1) for b in (y0, y1) for c in (z0, z1)]; f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    if xoay: cy, cz = (y0 + y1) / 2, (z0 + z1) / 2; c, s = math.cos(xoay), math.sin(xoay); v = [(a, cy + (b - cy) * c - (d - cz) * s, cz + (b - cy) * s + (d - cz) * c) for a, b, d in v]
    me = bpy.data.meshes.new('h'); me.from_pydata(v, [], f); o = bpy.data.objects.new('h', me); me.materials.append(m); bpy.context.scene.collection.objects.link(o)
    if vat: q = o.modifiers.new('b', 'BEVEL'); q.width = vat; q.segments = 2
    return o
def tru(x, y, z, r, h, m, truc='Z', n=20):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=h, location=(x, y, z), rotation=(0, math.pi / 2, 0) if truc == 'X' else (math.pi / 2, 0, 0) if truc == 'Y' else (0, 0, 0)); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def tuong(lo, m, day=.22):  # tường có lỗ cửa: lo = [(x0,x1,z0,z1)]
    xs = sorted({0, W, *[a for l in lo for a in l[:2]]})
    for a, b in zip(xs, xs[1:]):
        z = 0
        for l in sorted([l for l in lo if l[0] <= a + 1e-6 and l[1] >= b - 1e-6], key=lambda l: l[2]):
            if l[2] > z: hop(a, b, 0, day, z, l[2], m)
            z = l[3]
        if z < H: hop(a, b, 0, day, z, H, m)
def chu(s, x, z, co, m, day=.03, rong=None):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = co; c.extrude = day; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.font = bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', check_existing=True); o = bpy.data.objects.new('t', c); o.location = (x, -.34, z); o.rotation_euler = (math.pi / 2, 0, 0); c.materials.append(m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
    if rong and o.dimensions.x > rong: o.scale.x = rong / o.dimensions.x
def ngau(k): return random.choice(k)
KH = lambda: vl('kinh', (50, 66, 76), .5, .12, 0, van=.45)
def cua(x0, x1, z0, z1, kieu, mk, canh=2, vien=True, chop=None):
    tr = vl('vien', (240, 238, 230), .75, .8); y = .13
    if vien: [hop(a, b, -.05, .05, c, d, tr, vat=.01) for a, b, c, d in ((x0 - .1, x0, z0 - .02, z1 - .001), (x1, x1 + .1, z0 - .02, z1 - .001), )]; hop(x0 - .13, x1 + .13, -.07, .05, z1, z1 + .13, tr, vat=.01); z0 > .2 and hop(x0 - .16, x1 + .16, -.13, .06, z0 - .1, z0, tr, vat=.012)
    if kieu == 'vom': [hop(x0 + (x1 - x0) * i / 12 - .02, x0 + (x1 - x0) * (i + 1) / 12 + .02, -.05, .05, z1 + math.sin((i + .5) / 12 * math.pi) * .28, z1 + math.sin((i + .5) / 12 * math.pi) * .28 + .1, tr) for i in range(12)]
    w = (x1 - x0) / canh; hop(x0, x1, y + .05, y + .07, z0, z1, KH()); rem = ngau([None, (226, 214, 190), (196, 206, 216), (214, 180, 160)])
    if rem and not chop: r = vl('rem', rem, .5, .9); [hop(x0 + (x1 - x0) * (i / 16), x0 + (x1 - x0) * (i + .8) / 16, y + .02 + .015 * (i % 2), y + .045, z0, z1, r) for i in range(16) if i < 5 or i > 10]
    for i in range(canh):
        a, b = x0 + w * i, x0 + w * (i + 1); d = .055
        for q in ((a, a + d, z0, z1), (b - d, b, z0, z1), (a, b, z0, z0 + d), (a, b, z1 - d, z1)): hop(q[0], q[1], y - .05, y + .02, q[2], q[3], mk, vat=.008)
        if chop:
            z = z0 + .09
            while z < z1 - .08: hop(a + .05, b - .05, y - .035, y - .015, z, z + .075, chop, -.6); z += .062
            hop(a, b, y - .05, y + .02, (z0 + z1) / 2 - .03, (z0 + z1) / 2 + .03, mk)
        else: hop(a, b, y - .03, y + .02, z0 + (z1 - z0) * .72, z0 + (z1 - z0) * .72 + .04, mk)
def songsat(x0, x1, z0, z1, m):
    n = int((x1 - x0) / .13); [tru(x0 + (x1 - x0) * i / n, -.02, (z0 + z1) / 2, .011, z1 - z0, m, n=6) for i in range(n + 1)]; [hop(x0, x1, -.035, -.01, z, z + .025, m) for z in (z0, (z0 + z1) / 2, z1 - .02)]
def lancan(m, kieu, z0=0):
    hop(0, W, -.5, .02, z0 - .05, z0 + .1, vl('san', (226, 222, 212), .75, .9), vat=.015); hop(0, W, -.48, -.42, z0 + .92, z0 + .98, m, vat=.01); hop(0, W, -.47, -.43, z0 + .18, z0 + .21, m)
    if kieu == 0: [tru(.05 + i * .13, -.45, z0 + .55, .012, .76, m, n=8) for i in range(40)]
    elif kieu == 1:
        for i in range(14): x = .1 + i * .385; tru(x, -.45, z0 + .55, .014, .76, m, n=8); bpy.ops.mesh.primitive_torus_add(major_radius=.12, minor_radius=.012, location=(x + .19, -.45, z0 + .72), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(m); bpy.ops.mesh.primitive_torus_add(major_radius=.08, minor_radius=.01, location=(x + .19, -.45, z0 + .42), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(m)
    elif kieu == 2: [tru(.12 + i * .2, -.45, z0 + .55, .055 + .02 * (i % 1), .74, vl('contien', (236, 230, 216), .75, .8), n=14) for i in range(26)]
    else: hop(.02, W - .02, -.455, -.445, z0 + .2, z0 + .92, vl('kinhlc', (90, 120, 126), .5, .1))
def dieuhoa(x, z):
    a = vl('dh', (222, 222, 214), .75, .5); hop(x, x + .74, -.36, -.06, z, z + .5, a, vat=.02); tru(x + .28, -.365, z + .25, .2, .02, vl('dh2', (52, 54, 56), .75, .6), 'Y'); [tru(x + .28, -.38, z + .25, q, .012, a, 'Y') for q in (.05,)]; [hop(x + .1, x + .46, -.385, -.375, z + .07 + i * .045, z + .078 + i * .045, a) for i in range(9)]; hop(x + .05, x + .69, -.36, 0, z - .05, z - .02, vl('gia', (90, 90, 90), .75))
def chaucay(x, z):
    hop(x, x + .5, -.4, -.2, z, z + .2, vl('chau', (156, 84, 56), .75, .9), vat=.01); g = vl('la', (58, 104, 40), .75, .7)
    for _ in range(46): a = x + random.uniform(0, .5); b = z + .18 + random.random() ** 1.5 * .42; o = hop(a - .05, a + .05, -.32, -.315, b - .025, b + .025, g); o.rotation_euler = (0, 0, 0)
def cuacuon(x0, x1, z1, c):
    m = vl('cuon', c, .75, .5, .3, van=.3); z = 0
    while z < z1: hop(x0, x1, .1 + (.012 if int(z / .085) % 2 else 0), .14, z, z + .082, m, -.12, vat=.006); z += .085
    [hop(a, a + .07, .02, .14, 0, z1, vl('ray', (120, 122, 122), .75, .5, .5)) for a in (x0, x1 - .07)]
def tiem(x0, x1, z1, am=(255, 226, 180), manh=1.):
    t = vl('trongtiem', (214, 200, 178), .75, .9); hop(x0 - .3, x1 + .3, 2.5, 2.6, 0, H, t); [hop(a, b, .22, 2.6, 0, H, t) for a, b in ((x0 - .4, x0 - .3), (x1 + .3, x1 + .4))]; hop(x0 - .3, x1 + .3, .22, 2.6, z1 + .1, z1 + .2, t); hop(x0 - .3, x1 + .3, 0, 2.6, -.06, 0, vl('gach', (176, 164, 150), .75, .4)); d = vl('den', am, .75, phat=7 * manh); [hop(x0 + (x1 - x0) * q - .5, x0 + (x1 - x0) * q + .5, 1, 1.08, z1 + .02, z1 + .06, d) for q in (.27, .73)]
def bien(s, nen, c, z0=2.62, z1=3.3, hop_=True):
    m = vl('bien', nen, .75, .45); hop(.06, W - .06, -.3, .02, z0, z1, m, vat=.02); v = vl('bienv', [int(q * .55) for q in nen], .75, .4); [hop(.04, W - .04, -.32, -.28, a, a + .04, v) for a in (z0, z1 - .04)]; chu(s, W / 2, (z0 + z1) / 2, .46, vl('chu', c, .75, .4), rong=W - .7)
NHUA = [(196, 40, 34), (36, 92, 170), (30, 130, 80), (226, 160, 30)]
def ghe(x, y, m): tru(x, y, .21, .15, .05, m); [tru(x + a, y + b, .1, .014, .2, m, n=6) for a in (-.1, .1) for b in (-.1, .1)]
def ban(x, y):
    i = vl('inox', (190, 194, 196), .75, .25, .8); hop(x - .42, x + .42, y - .3, y + .3, .7, .73, i, vat=.01); [tru(x + a, y + b, .35, .018, .7, i, n=8) for a in (-.36, .36) for b in (-.24, .24)]; g = vl('ghe' + str(int(x * 9) % 4), NHUA[int(x * 9) % 4]); [ghe(x + a, y + b, g) for a, b in ((-.62, -.1), (.62, .05), (-.1, -.55), (.25, -.5))]; tru(x, y, .8, .05, .16, vl('ong', (200, 60, 40)))
def ke(x0, x1, y, tang=5, z1=2.2):
    k = vl('ke', (150, 152, 150), .75, .6); mm = [vl('hg%d' % i, c, .75, .6) for i, c in enumerate([(206, 50, 38), (236, 184, 44), (44, 110, 176), (70, 150, 70), (238, 234, 222), (180, 98, 44), (120, 50, 130), (30, 150, 160)])]
    for t in range(tang):
        z = .15 + t * z1 / tang; hop(x0, x1, y - .2, y + .2, z - .03, z, k); x = x0 + .03
        while x < x1 - .12: w = random.uniform(.07, .2); h = random.uniform(.14, z1 / tang - .1); hop(x, x + w - .012, y - .19, y - .02, z, z + h, ngau(mm), vat=.008); x += w
    [hop(a, a + .04, y - .2, y + .2, 0, z1 + .1, k) for a in (x0 - .04, x1)]
def nen_t(): return vl('tuong', (226, 224, 218), 1, .9, tuong=True)
def go(x0, x1, z1, c):
    m = vl('go', c, .75, .6, van=.35); n = max(2, round((x1 - x0) / .62)); w = (x1 - x0) / n
    for i in range(n): a = x0 + i * w; y = .1 + .04 * (i % 2); hop(a + .01, a + w - .01, y, y + .05, 0, z1, m, vat=.008); [hop(a + .09, a + w - .09, y - .02, y + .01, p, q, m, vat=.02) for p, q in ((.15, .95), (1.1, z1 - .2))]
sat, tr, gom, nau = (64, 66, 68), (236, 236, 230), (46, 92, 70), (112, 68, 42)
def quan(s, nen, c, ben, trong_):
    def f(): t = nen_t(); tuong([(.3, W - .3, 0, 2.55)], t); tiem(.3, W - .3, 2.55); bien(s, nen, c); trong_(); ben and [hop(a, a + .3, -.04, .2, 0, 2.6, vl('op', ben, .75, .3, van=.2)) for a in (0, W - .3)]
    return f
def dong(s, nen, c, k):
    def f(): tuong([(.35, W - .35, 0, 2.5)], nen_t()); (cuacuon(.35, W - .35, 2.5, k) if k else go(.35, W - .35, 2.5, nau)); s and bien(s, nen, c)
    return f
def kinhtiem(s, nen, c, o=None):
    def f():
        tuong([(.25, W - .25, 0, 2.55)], nen_t()); tiem(.25, W - .25, 2.55, (255, 246, 226), 1.2); bien(s, nen, c); k = vl('nhom', (206, 208, 208), .75, .3, .6); [hop(x, x + .06, .06, .14, 0, 2.55, k) for x in (.25, 1.4, 2.1, 3.04, 3.74, W - .31)]; hop(.25, W - .25, .06, .14, 2.05, 2.12, k); (ke(.5, 1.9, 1.5, 5, 1.9), ke(3.3, 4.7, 1.5, 5, 1.9)) if o not in ('sanh', 'aodai') else [(tru(a, 1.1, 1.55, .13, .7, vl('ma%d' % i, c, .75, .7)), tru(a, 1.1, .75, .2, 1.1, vl('ma%d' % i, c)), tru(a, 1.1, 2.03, .09, .2, vl('dau', (226, 200, 176)))) for i, (a, c) in enumerate(((.7, (196, 40, 60)), (1.2, (240, 240, 236)), (1.7, (70, 120, 190)), (3.5, (226, 180, 60)), (4, (150, 60, 140)), (4.5, (60, 150, 110))))] if o == 'aodai' else [(hop(a, a + 1.1, 1.3, 1.9, 0, .42, vl('sf', (92, 52, 40), .75, .6), vat=.06), hop(a, a + 1.1, 1.75, 1.95, .3, .85, vl('sf', (92, 52, 40)), vat=.06), tru(a + .55, 2.2, 1.3, .16, .4, vl('chup', (255, 226, 170), .75, phat=3))) for a in (.6, 3.4)]; hop(2.1, 3.1, 1.2, 1.7, 0, 1, vl('quay', (232, 232, 226)), vat=.02)
        if o == 'thuoc': g = vl('cong', (30, 160, 90), .75, phat=1.2); hop(.5, 1.15, -.06, .02, 1.45, 1.65, g); hop(.72, .93, -.06, .02, 1.23, 1.87, g)
    return f
def quan_an(n=3): return lambda: ([ban(x, y) for x, y in ((1.1, .9), (2.6, 1.3), (4.1, .8))][:n], ke(.5, 1.5, 2.3, 4, 1.7), hop(3.3, 4.7, 1.9, 2.3, 0, 1, vl('quay', (206, 190, 160), .75, .4)))
def tang(kieu, k=None, lc=None, dh=False, cay=False):
    def f():
        t = nen_t(); mk = vl('khung', k[0], .75, .5); ch = vl('chop', k[1], .75, .6) if k[1] else None; g = lc is not None
        d = {'hai': [(.65, 2.05, .85, 2.7), (3.15, 4.55, .85, 2.7)], 'cua3': [(.45, 1.45, .8, 2.6), (1.95, 3.25, .1, 2.6), (3.75, 4.75, .8, 2.6)], 'rong': [(.5, 4.7, .85, 2.75)], 'vom': [(.7, 1.9, .1, 2.45), (3.3, 4.5, .1, 2.45)], 'mot': [(1.5, 3.7, .1, 2.65)], 'lech': [(.5, 2.3, .8, 2.7), (3.1, 4.6, .1, 2.6)], 'bon': [(.35, 1.3, .9, 2.65), (1.5, 2.45, .9, 2.65), (2.75, 3.7, .9, 2.65), (3.9, 4.85, .9, 2.65)]}[kieu]
        tuong([(a, b, c, e + (0 if kieu != 'vom' else 0)) for a, b, c, e in d], t); [cua(*q, 'vom' if kieu == 'vom' else '', mk, 5 if kieu == 'rong' else 4 if kieu == 'mot' else 2, True, ch) for q in d]
        if k[2:]: [songsat(a, b, c, e, vl('sat', sat, .75, .5, .4)) for a, b, c, e in d if c > .5]
        hop(0, W, -.12, .02, H - .16, H, vl('phao', (232, 229, 220), .75, .9), vat=.02)
        if g: lancan(vl('lc' + str(lc[0]), lc[1], .75, .45, .3), lc[0])
        if dh: dieuhoa(2.24 if kieu in ('hai', 'vom') else 4.3, 1.55 if kieu != 'rong' else .15)
        if cay: [chaucay(x, .1) for x in random.sample([.2, .9, 1.7, 2.5, 3.3, 4.2], 3)]
        if random.random() < .4 and g: [hop(x, x + .34, -.3, -.29, 1.25, 1.85, vl('do%d' % i, ngau([(210, 60, 60), (60, 110, 190), (240, 240, 235), (230, 190, 60)]), .75, .9)) for i, x in enumerate((2.3, 2.72, 3.1))]; hop(2.1, 3.7, -.3, -.29, 1.86, 1.875, vl('day', (90, 90, 90)))
    return f
def hoi(k):
    def f():
        t = nen_t()
        if k == 0: tuong([], t); [hop(x, x + .06, -.05, 0, 0, H, vl('ongn', (206, 204, 196), .75, .5)) for x in (4.7,)]
        elif k == 1: tuong([(2.1, 3, 1.2, 2.2)], t); cua(2.1, 3, 1.2, 2.2, '', vl('khung', tr), 2); songsat(2.1, 3, 1.2, 2.2, vl('sat', sat)); dieuhoa(3.6, 1.2)
        elif k == 2: tuong([(.6, 1.7, 1, 2.4), (3.4, 4.5, 1, 2.4)], t); [cua(a, a + 1.1, 1, 2.4, '', vl('khung', tr), 2) for a in (.6, 3.4)]
        else: tuong([], vl('gachtho', (176, 104, 76), .75, .95, van=.4)); [hop(x + (.11 if int(z / .1) % 2 else 0), x + .205 + (.11 if int(z / .1) % 2 else 0), -.012, .01, z, z + .085, vl('g%d' % ngau(range(5)), ngau([(178, 98, 70), (160, 86, 62), (190, 112, 82), (150, 90, 70), (170, 106, 84)]), .75, .95)) for z in [i * .1 for i in range(35)] for x in [i * .22 - .1 for i in range(25)]]
    return f
def mai(k):
    def f():
        if k == 0: m = vl('ton', (150, 160, 166), .75, .4, .4, van=.4); [hop(i * .13, i * .13 + .07, -.03, 0, 0, H, m, vat=.02) for i in range(41)]; hop(0, W, 0, .1, 0, H, m)
        elif k == 1:
            for j in range(12):
                for i in range(23): c = ngau([(168, 74, 48), (182, 84, 54), (150, 64, 44), (176, 92, 64)]); tru(i * .235 + .06, -.02 - .03, j * .3 + .16, .1, .34, vl('ngoi%s' % c[0], c, .75, .85, van=.3), n=10).rotation_euler[0] = .14
            hop(0, W, .03, .1, 0, H, vl('nm', (110, 50, 34), .75))
        else: hop(0, W, 0, .1, 0, H, vl('sanmai', (186, 180, 168), .75, .95, van=.45))
    return f
def xa_():
    t = nen_t(); lo = [(x + .25, x + 1.1, z + .28, z + .98) for x in (0, 1.3, 2.6, 3.9) for z in (0, 1.15, 2.3)]; tuong(lo, t); [hop(a, b, .1, .14, c, d, KH()) for a, b, c, d in lo]; [hop(0, W, -.08, 0, z - .03, z + .05, vl('phao', (232, 229, 220), .75)) for z in (0, 1.15, 2.3)]
S = [quan('CƠM TẤM', (196, 40, 30), (255, 238, 170), None, quan_an()), quan('TẠP HÓA', (30, 96, 160), (255, 255, 255), None, lambda: (ke(.5, 2.2, 1, 6), ke(2.9, 4.7, .8, 6), ke(2.2, 2.9, 2.3, 6))), quan('CÀ PHÊ', (70, 44, 28), (244, 220, 168), (110, 74, 48), quan_an()), kinhtiem('NHÀ THUỐC', (24, 134, 86), (255, 255, 255), 'thuoc'),
     quan('HỦ TIẾU', (232, 176, 44), (140, 24, 18), None, quan_an()), kinhtiem('KHÁCH SẠN', (112, 24, 42), (250, 222, 150), 'sanh'), dong('', None, None, (62, 112, 92)), dong('', None, None, None),
     quan('BÁNH XÈO', (216, 96, 24), (255, 250, 220), None, quan_an()), quan('LẨU MẮM', (150, 26, 26), (255, 226, 120), None, quan_an()), quan('NEM NƯỚNG', (34, 104, 62), (255, 240, 180), None, quan_an(2)), kinhtiem('TIỆM VÀNG', (190, 20, 26), (255, 214, 80)), dong('SỬA XE', (28, 60, 120), (255, 220, 60), (130, 146, 154)), kinhtiem('ĐIỆN THOẠI', (240, 190, 30), (30, 30, 34), 'sanh'), kinhtiem('ÁO DÀI', (170, 60, 110), (255, 240, 244), 'aodai'), dong('CHO THUÊ', (236, 236, 230), (190, 30, 30), (148, 150, 148)),
     tang('hai', (gom, gom), None), tang('cua3', (tr, None), (0, sat), cay=True), tang('rong', (sat, None), None, dh=True), tang('vom', (nau, (122, 74, 44)), (2, tr)), tang('mot', (tr, None), (1, tr), cay=True), tang('lech', ((120, 124, 126), None), (0, (190, 192, 194)), dh=True), tang('bon', (tr, None), None), tang('hai', ((36, 84, 128), (44, 100, 150)), (0, sat)),
     tang('rong', ((206, 208, 208), None), (3, (200, 202, 204))), tang('cua3', (nau, (134, 82, 50)), (1, sat)), tang('hai', (tr, None, 1), None, dh=True), tang('mot', (nau, None), (2, tr), cay=True), tang('lech', (gom, (60, 122, 92)), (1, (40, 44, 46))), tang('bon', (sat, None, 1), None, dh=True), tang('vom', (tr, (214, 226, 220)), (0, tr)), tang('rong', ((40, 70, 96), None), (0, (220, 222, 222)), cay=True),
     xa_, hoi(0), hoi(1), hoi(2), mai(2), mai(0), mai(1), hoi(3), tang('hai', ((150, 110, 60), None, 1), (0, (40, 60, 90))), tang('mot', (sat, None), (3, sat), dh=True), tang('cua3', ((206, 208, 208), None), None, dh=True), tang('vom', (gom, gom), (1, (46, 48, 48))), kinhtiem('SIÊU THỊ', (20, 120, 70), (255, 255, 255)), quan('PHỞ BÒ', (160, 30, 26), (255, 240, 200), None, quan_an()), quan('BÁNH MÌ', (242, 196, 60), (150, 36, 20), None, lambda: (ke(.6, 2, 1.6), ban(3.4, 1))), dong('', None, None, (40, 84, 140))]
assert len(S) == COT * HANG, len(S)
def mask_mat(m):
    e = bpy.data.materials.new('e'); e.use_nodes = True; n = e.node_tree.nodes; n.clear(); q = n.new('ShaderNodeEmission'); o = n.new('ShaderNodeOutputMaterial'); v = m.get('mk', .75); v = {1: 1., .75: .5, .5: .1}[v]; q.inputs[0].default_value = (v, v, v, 1); e.node_tree.links.new(q.outputs[0], o.inputs[0]); return e
def norm_mat():
    e = bpy.data.materials.new('n'); e.use_nodes = True; t = e.node_tree; n = t.nodes; n.clear(); g = n.new('ShaderNodeNewGeometry'); s = n.new('ShaderNodeSeparateXYZ'); c = n.new('ShaderNodeCombineXYZ'); a = n.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); ng = n.new('ShaderNodeMath'); ng.operation = 'MULTIPLY'; ng.inputs[1].default_value = -1; q = n.new('ShaderNodeEmission'); o = n.new('ShaderNodeOutputMaterial'); L = t.links.new; L(g.outputs['Normal'], s.inputs[0]); L(s.outputs[0], c.inputs[0]); L(s.outputs[2], c.inputs[1]); L(s.outputs[1], ng.inputs[0]); L(ng.outputs[0], c.inputs[2]); L(c.outputs[0], a.inputs[0]); L(a.outputs[0], q.inputs[0]); L(q.outputs[0], o.inputs[0]); return e
for i in range(phan, len(S), tong):
    if os.path.exists(f'{T}/{i:02d}_n.png'): continue
    random.seed(100 + i); s = moi(); S[i](); s.render.filepath = f'{T}/{i:02d}_c.png'; bpy.ops.render.render(write_still=True)
    s.view_settings.view_transform = 'Raw'; s.cycles.use_denoising = False; s.cycles.samples = 4; obs = [o for o in s.objects if o.type in ('MESH', 'FONT')]; goc = {m.name: mask_mat(m) for m in list(bpy.data.materials)}; luu = {}
    for o in obs: luu[o.name] = o.data.materials[0].name; o.data.materials[0] = goc[luu[o.name]]
    s.render.filepath = f'{T}/{i:02d}_m.png'; bpy.ops.render.render(write_still=True); nm = norm_mat(); s.cycles.samples = 12
    for o in obs: o.data.materials[0] = nm
    s.render.filepath = f'{T}/{i:02d}_n.png'; bpy.ops.render.render(write_still=True)
