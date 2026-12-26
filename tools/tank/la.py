"""Dựng chùm lá bằng Blender rồi chụp thành thẻ lá cho cây trong game (thay các ô 3, 4, 6, 7 của la.webp).
Dùng: python la.py <thư mục tạm> <o>   rồi   python la.py --ghep <thư mục tạm> <tank/assets/t/la.webp>"""
import sys, math, random
if sys.argv[1] == '--ghep':
    import numpy as np; from PIL import Image; from scipy import ndimage as nd
    T, O = sys.argv[2:4]; g = np.asarray(Image.open(O).convert('RGBA')).copy()
    for o in (3, 4, 6, 7):
        a = np.asarray(Image.open(f'{T}/la{o}.png').convert('RGBA')).copy(); m = a[..., 3] < 40; i = nd.distance_transform_edt(m, return_distances=False, return_indices=True); a[..., :3] = a[..., :3][tuple(i)]; y, x = o // 4 * 512, o % 4 * 512; g[y:y + 512, x:x + 512] = a
    Image.fromarray(g).save(O, quality=86, method=6, exact=True); sys.exit()
import bpy; from mathutils import Vector, Matrix
T, o = sys.argv[1], int(sys.argv[2]); random.seed(o * 7 + 1); r = random.uniform
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = False; s.render.film_transparent = True; s.render.threads_mode = 'FIXED'; s.render.threads = 2; s.render.resolution_x = s.render.resolution_y = 512; s.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.9, .97, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .85
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); c.data.type = 'ORTHO'; c.data.ortho_scale = 1; c.location = (0, -5, .5); c.rotation_euler = (math.pi / 2, 0, 0); s.camera = c
l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); s.collection.objects.link(l); l.data.energy = 2.3; l.data.angle = .3; l.rotation_euler = (math.radians(42), math.radians(-18), 0)
BANG = {3: [(74, 112, 40), (92, 130, 48), (58, 94, 34), (112, 144, 56), (84, 116, 36)], 4: [(98, 128, 44), (82, 114, 38), (120, 142, 54), (70, 100, 34), (140, 146, 62)], 6: [(62, 98, 40), (78, 112, 44), (52, 84, 36), (98, 130, 52), (128, 140, 58)], 7: [(76, 122, 44), (94, 140, 52), (64, 104, 38), (120, 158, 62), (84, 126, 44)]}[o]
M = []
for i, q in enumerate(BANG + [(96, 78, 56)]):
    m = bpy.data.materials.new('m%d' % i); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*[(v / 255) ** 2.2 for v in q], 1); b.inputs['Roughness'].default_value = .5; M.append(m)
    if i < 5: n = m.node_tree; t = n.nodes.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (*[(v / 255) ** 2.2 * 1.5 for v in (q[0] + 24, q[1] + 26, q[2])], 1); x = n.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value = .36; n.links.new(b.outputs[0], x.inputs[1]); n.links.new(t.outputs[0], x.inputs[2]); n.links.new(x.outputs[0], n.nodes['Material Output'].inputs[0])
Vt, F, Fm = [], [], []
def la(p, d, up, L, W, m, cong=.25):
    d = d.normalized(); sd = d.cross(up).normalized(); n = sd.cross(d).normalized(); k = len(Vt); g = [(0, 0), (.3, .82), (.62, .95), (1, 0)]
    for t, ww in g:
        q = p + d * L * t - n * L * cong * t * t
        if ww == 0: Vt.append(q)
        else: Vt.extend((q - sd * W * ww * .5 + n * W * .16, q, q + sd * W * ww * .5 + n * W * .16))
    a = [(0, 1, 2), (0, 2, 3), (1, 4, 5, 2), (2, 5, 6, 3), (4, 7, 5), (5, 7, 6)]; F.extend([tuple(k + e for e in f) for f in a]); Fm.extend([m] * 6)
def que(a, b, r0):
    d = (b - a).normalized(); u = d.cross(Vector((.3, 1, .2))).normalized(); v = d.cross(u); k = len(Vt); [Vt.append(p + (u * math.cos(t) + v * math.sin(t)) * q) for p, q in ((a, r0), (b, r0 * .55)) for t in (0, 2.1, 4.2)]; F.extend([(k + i, k + (i + 1) % 3, k + 3 + (i + 1) % 3, k + 3 + i) for i in range(3)]); Fm.extend([5] * 3)
def nh(p, d, L, bac, sl, co):  # cành nhỏ dần, lá mọc so le ở đầu cành
    n = 5; q = p
    for i in range(n):
        d = (d + Vector((r(-.2, .2), r(-.2, .2), r(-.06, .16)))).normalized(); e = q + d * L / n; que(q, e, .0045 * bac)
        if bac > 1:
            for _ in range(2 if i else 1): z = (d + Vector((r(-1, 1), r(-1, 1), r(-.35, .6))) * .95).normalized(); nh(e, z, L * r(.4, .62), bac - 1, sl, co)
        if bac == 1 or i == n - 1:
            for _ in range(sl): z = (d * r(.2, 1) + Vector((r(-1, 1), r(-1, 1), r(-.5, .8)))).normalized(); la(e, z, Vector((r(-.4, .4), r(-.8, .1), 1)), co * r(.7, 1.25), co * r(.36, .48), random.choices(range(5), (4, 4, 3, 2, 2))[0])
        q = e
if o == 3: [nh(Vector((0, 0, .02)), Vector((a, r(-.3, .3), 1)), .5, 3, 3, .06) for a in (-1.15, -.55, 0, .55, 1.15)]
if o == 6: [nh(Vector((a * .16, 0, 0)), Vector((a, r(-.3, .3), 1.1)), .46, 3, 3, .055) for a in (-1.4, -.9, -.4, 0, .4, .9, 1.4)]
if o == 7: [nh(Vector((a * .2, 0, 0)), Vector((a, r(-.3, .3), 1.2)), .36, 3, 3, .055) for a in (-1.5, -1, -.5, 0, .5, 1, 1.5)]
if o == 4:
    for i in range(75):
        t = i / 75; z = .02 + t * .95; L = .46 * math.sin(math.pi * min(1, .16 + t * .8)) ** .7 * (1 if t < .8 else 1 - (t - .8) * 2.4)
        for sg in (-1, 1): d = Vector((sg, -.25 + r(-.12, .12), .35 + t * .75 + r(-.06, .06))); la(Vector((0, 0, z)), d, Vector((0, -1, .3 * sg)), L * r(.9, 1.06), .017, random.choice((0, 0, 1, 1, 2, 3, 4)), .28 * r(.4, 1.5) * (1 if random.random() < .5 else -1))
    que(Vector((0, -.004, 0)), Vector((0, -.004, .97)), .009)
me = bpy.data.meshes.new('l'); me.from_pydata(Vt, [], F); [me.materials.append(m) for m in M]; me.polygons.foreach_set('material_index', Fm); ob = bpy.data.objects.new('l', me); s.collection.objects.link(ob)
if o != 4:  # co lại cho vừa khung
    x = [v.x for v in Vt]; z = [v.z for v in Vt]; k = .96 / (max(x) - min(x)); kz = min(k * 1.75, .97 / max(z)); ob.scale = (k, k, kz); ob.location = (-(max(x) + min(x)) / 2 * k * .5, 0, 0)
s.render.filepath = f'{T}/la{o}.png'; bpy.ops.render.render(write_still=True); print('LA', o, len(F))
