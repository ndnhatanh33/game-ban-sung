"""Người lính cho Đại chiến Tank, dựng bằng Blender trên cơ thể mẫu CC0 của MakeHuman.
Áo quần, khăn cổ được mô phỏng vải thật để có nếp nhăn, rồi in chi tiết của bản dày lên texture của bản nhẹ (màu + pháp tuyến).
Dùng: python linh.py <makehuman/data> <tank/assets/linh.json> <tank/assets/t> [thư mục ảnh thử]
Trong game: y lên, z trước mặt, tay phải ở phía x âm.
NU=1 python linh.py <data> <tank/assets/linh_nu.json> ...: dựng bản nữ (dáng, mặt, tóc riêng; cùng đồ mang và cùng chiều cao để hai bên công bằng).
GON=1: bộ đồ gọn, không ba lô (nữ: áo ba lỗ, quần jean, mũ lưỡi trai, kính phi công; nam: sơ mi xắn tay, áo giáp nâu, quần jean, mũ sắt có tấm che mặt), ra linh_gon.json hoặc linh_nu_gon.json."""
import sys, os, json, base64, math, random, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector; from mathutils.bvhtree import BVHTree; from mathutils.kdtree import KDTree
D, RA, TX = sys.argv[1:4]; TH = sys.argv[4] if len(sys.argv) > 4 else None; NU = bool(os.environ.get('NU')); GON = bool(os.environ.get('GON')); ANH = 'linh' + ('_nu' if NU else '') + ('_gon' if GON else '')
XUONG = ['hips', 'bung', 'nguc', 'co', 'dau', 'Rvai', 'Rua', 'Rfa', 'Rha', 'Lvai', 'Lua', 'Lfa', 'Lha', 'Rth', 'Rsn', 'Rft', 'Rng', 'Lth', 'Lsn', 'Lft', 'Lng']; X = {b: i for i, b in enumerate(XUONG)}
# ---------- cơ thể mẫu ----------
V0, F, G, g, VT, FT = [], [], [], '', [], {}
for l in open(f'{D}/3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V0.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f': F.append([int(q.split('/')[0]) - 1 for q in p[1:]]); G.append(g); FT[tuple(F[-1])] = [int(q.split('/')[1]) - 1 for q in p[1:]]
V = np.array(V0); NV = len(V)
def dich(n):
    d = np.zeros((NV, 3))
    for l in open(f'{D}/targets/{n}.target'):
        if l[0] != '#' and l.strip(): a = l.split(); d[int(a[0])] = [float(x) for x in a[1:4]]
    return d
if NU: V += .78 * dich('macrodetails/asian-female-young') + .22 * dich('macrodetails/caucasian-female-young') + .35 * dich('macrodetails/universal-female-young-maxmuscle-averageweight') + .65 * dich('macrodetails/universal-female-young-averagemuscle-averageweight') + .5 * dich('macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions') + .55 * dich('breast/female-young-averagemuscle-averageweight-mincup-maxfirmness') + .75 * sum(dich(f'eyes/{k}-eye-height{q}-decr') for k in 'lr' for q in (1, 2, 3))
else: V += .5 * dich('macrodetails/asian-male-young') + .5 * dich('macrodetails/caucasian-male-young') + .55 * dich('macrodetails/universal-male-young-maxmuscle-averageweight') + .45 * dich('macrodetails/universal-male-young-averagemuscle-averageweight')
SK = json.load(open(f'{D}/rigs/default.mhskel')); WJ = json.load(open(f'{D}/rigs/default_weights.mhw'))['weights']; B = SK['bones']
than = np.unique([i for f, q in zip(F, G) if q == 'body' for i in f]); y0, y1 = V[than, 1].min(), V[than, 1].max(); K = 1.76 / (y1 - y0); V = (V - [0, y0, 0]) * K
JO = {k: V[v].mean(0) for k, v in SK['joints'].items()}; dau = lambda b: JO[B[b]['head']]
cha = {k: b['parent'] for k, b in B.items()}
def tho(b):
    while b:
        s = b[-1]
        if b == 'head': return 'dau'
        if b.startswith('neck'): return 'co'
        if b.startswith('wrist'): return s + 'ha'
        if b.startswith('upperarm'): return s + 'ua'
        if b.startswith('lowerarm'): return s + 'fa'
        if b.startswith(('clavicle', 'shoulder')): return s + 'vai'
        if b.startswith('toe'): return s + 'ng'
        if b.startswith('foot'): return s + 'ft'
        if b.startswith('upperleg'): return s + 'th'
        if b.startswith('lowerleg'): return s + 'sn'
        if b.startswith(('spine02', 'spine01')): return 'nguc'
        if b.startswith(('spine04', 'spine03')): return 'bung'
        if b in ('root', 'spine05') or b.startswith('pelvis'): return 'hips'
        b = cha.get(b)
    return 'hips'
W = np.zeros((NV, len(XUONG))); FW = {}
for b, ds in WJ.items():
    for i, w in ds: W[int(i), X[tho(b)]] += w
    if b.startswith('finger'): FW[b] = ds
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
# khép ngón tay lại như đang cầm báng súng
def quay(P, o, tr, a):
    tr = tr / np.linalg.norm(tr); q = P - o; return o + q * math.cos(a) + np.cross(tr, q) * math.sin(a) + np.outer(q @ tr, tr) * (1 - math.cos(a))
for s in 'RL':
    ngang = dau(f'finger2-1.{s}') - dau(f'finger5-1.{s}'); doc = dau(f'finger3-1.{s}') - dau(f'wrist.{s}'); lot = np.cross(ngang, doc) * (1 if s == 'R' else -1)
    for f in range(5, 0, -1):
        for k in (1, 2, 3):
            b = f'finger{f}-{k}.{s}'; goc_ = ([.35, .5, .5] if f == 1 else [.95, 1.15, .8])[k - 1]; tr = -ngang if s == 'R' else ngang
            if f == 1: tr = np.cross(dau(f'finger1-2.{s}') - dau(f'finger1-1.{s}'), ngang * -1); tr = tr if s == 'R' else tr
            w = np.zeros(NV)
            for q in range(k, 4):
                for i, z in FW.get(f'finger{f}-{q}.{s}', []): w[int(i)] += z
            idx = np.where(w > 0)[0]; o = dau(b); V[idx] += (quay(V[idx], o, tr, goc_ * (1 if s == 'R' else -1)) - V[idx]) * np.minimum(1, w[idx])[:, None]
            for q in range(k + 1, 4):
                for t in ('head', 'tail'): j = B[f'finger{f}-{q}.{s}'][t]; JO[j] = quay(JO[j][None], o, tr, goc_ * (1 if s == 'R' else -1))[0]
TIM = {'hips': (dau('upperleg01.R') + dau('upperleg01.L')) / 2 + [0, .02, 0], 'bung': dau('spine04'), 'nguc': dau('spine02'), 'co': dau('neck01'), 'dau': dau('head')}
for s in 'RL': TIM.update({s + 'ua': dau(f'upperarm01.{s}'), s + 'fa': dau(f'lowerarm01.{s}'), s + 'ha': dau(f'wrist.{s}'), s + 'th': dau(f'upperleg01.{s}'), s + 'sn': dau(f'lowerleg01.{s}'), s + 'ft': dau(f'foot.{s}'), s + 'ng': dau(f'toe2-1.{s}'), s + 'vai': dau(f'clavicle.{s}')})
cuoi = lambda s: JO[B[f'finger3-3.{s}']['tail']]
TAY = {s: dau(f'finger3-1.{s}') * .35 + cuoi(s) * .5 + dau(f'finger1-2.{s}') * .15 for s in 'RL'}; NGON = {s: dau(f'finger2-1.{s}') - dau(f'finger5-1.{s}') for s in 'RL'}; DOC = {s: dau(f'finger3-1.{s}') - dau(f'wrist.{s}') for s in 'RL'}

# ---------- vùng trên cơ thể ----------
FB = [f for f, q in zip(F, G) if q == 'body']
def phap(P):
    N = np.zeros_like(P)
    for f in FB: n = np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]); N[f] += n
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
N = phap(V); hs = lambda i: np.modf(np.abs(np.sin(i[..., 0] * 127.1 + i[..., 1] * 311.7 + i[..., 2] * 74.7) * 43758.5))[0]
def nh(P):
    i = np.floor(P); t = P - i; t = t * t * (3 - 2 * t); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + hs(i + [a, b, c]) * np.prod(np.where([a, b, c], t, 1 - t), axis=1)
    return r
fbm = lambda P: (nh(P) - .5) + (nh(P * 2.1 + 9) - .5) * .5 + (nh(P * 4.3 + 31) - .5) * .25
mx = W.argmax(1); la = lambda *b: np.isin(mx, [X[q] for q in b]); y = V[:, 1]; cam_ = V[than][(np.abs(V[than, 0]) < .02) & (V[than, 1] > TIM['co'][1] + .03)]; DA, KHAN, AO, QUAN, GIAY, GANG = 1, 2, 3, 4, 5, 6
cy = V[than, 1].max(); yc = cy - .215; so = V[than][V[than, 1] > cy - .1]; h0 = np.array([0, cy - .085, (so[:, 2].min() + so[:, 2].max()) / 2])
vung = np.full(NV, AO); vung[la('dau', 'co')] = DA; vung[la('hips', 'Rth', 'Lth', 'Rsn', 'Lsn')] = QUAN; vung[la('bung') & (y < 1.0)] = QUAN; vung[la('Rha', 'Lha')] = GANG; vung[la('Rft', 'Lft', 'Rng', 'Lng') | (y < .19)] = GIAY
thap = TIM['co'][1] - .02
T = lambda p: (-p[0], p[2], p[1]); Tn = lambda P: np.stack([-P[:, 0], P[:, 2], P[:, 1]], 1); sc = lambda: bpy.context.scene
def moi(): bpy.ops.wm.read_factory_settings(use_empty=True)
def luoi(P, f, ten='o', muot=True):
    me = bpy.data.meshes.new(ten); me.from_pydata([tuple(p) for p in P], [], [tuple(int(i) for i in q) for q in f]); me.validate(); o = bpy.data.objects.new(ten, me); sc().collection.objects.link(o)
    if muot: me.shade_smooth()
    return o
def uv_(o, f):  # dùng luôn bản trải UV có sẵn của MakeHuman, ít mảnh vụn
    u = o.data.uv_layers.new(name='uv').data; k = 0
    for q in f:
        for t in FT[tuple(q)]: u[k].uv = VT[t]; k += 1
    return o
def diem(o): a = np.zeros(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def dat(o, P): o.data.vertices.foreach_set('co', np.asarray(P, float).ravel()); o.data.update()
def phapo(o): a = np.zeros(len(o.data.vertices) * 3); o.data.vertices.foreach_get('normal', a); return a.reshape(-1, 3)
def chot(o):  # áp mọi modifier
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q = bpy.data.objects.new(o.name, me); q.matrix_world = o.matrix_world; sc().collection.objects.link(q); bpy.data.objects.remove(o); me.shade_smooth(); return q
def chia(o, n=1, muot=True):
    q = o.modifiers.new('s', 'SUBSURF'); q.levels = n; q.subdivision_type = 'CATMULL_CLARK' if muot else 'SIMPLE'; return chot(o)
def giam(o, tam):
    o.data.calc_loop_triangles(); q = o.modifiers.new('d', 'DECIMATE'); q.ratio = min(1, tam / len(o.data.loop_triangles)); return chot(o)
def chep(o, ten='c'): q = bpy.data.objects.new(ten, o.data.copy()); q.matrix_world = o.matrix_world; sc().collection.objects.link(q); return q
def to(o, mau):  # mau: một màu, hoặc mảng màu từng đỉnh (0..255)
    n = len(o.data.vertices); C = np.ones((n, 4)); C[:, :3] = (np.asarray(mau, float) / 255) ** 2.2; a = o.data.attributes.get('mau') or o.data.attributes.new('mau', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', C.ravel()); return o
MON = []  # (thấp, cao, xương, vải rằn ri, độ nhám, kim loại)
NHOM, TAG = '', []  # nhóm món đồ bật tắt được: 'g' áo giáp của bộ gọn, 't0' 't1' 't2' ba kiểu tóc
def them(th, ca, x, ran=0., nham=.85, kim=0., ho=.02): TAG.append(NHOM); MON.append((th, ca, x, ran, nham, kim, ho)); return th
moi()
# ---------- mô phỏng vải: may rộng hơn người rồi thả cho rủ xuống, ôm vào cơ thể ----------
def vung_(ds): return [f for f in FB if all(vung[i] in ds for i in f)]
def tu(f, P): ii = sorted({i for q in f for i in q}); m = {i: k for k, i in enumerate(ii)}; return [m, ii, [[m[i] for i in q] for q in f]]
nguoi = luoi(Tn(V), [q for q in FB if all(vung[i] not in (GIAY,) for i in q)], 'nguoi'); nguoi.modifiers.new('c', 'COLLISION'); nguoi.collision.thickness_outer = .004; nguoi.collision.cloth_friction = 12
def vai_(f, phong, rong, ghim, khung=32, ten='vai'):
    m, ii, ff = tu(f, V); P = V[ii] + N[ii] * phong[ii][:, None]; o = uv_(luoi(Tn(P), ff, ten), f); o = chia(o, 1); Q = diem(o); g = o.vertex_groups.new(name='ghim'); w = np.clip(ghim(np.stack([-Q[:, 0], Q[:, 2], Q[:, 1]], 1)), 0, 1)
    for i in np.where(w > .01)[0]: g.add([int(i)], float(w[i]), 'REPLACE')
    c = o.modifiers.new('v', 'CLOTH'); s = c.settings; s.quality = 6; s.mass = .25; s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 8; s.bending_stiffness = .35; s.air_damping = 2; s.vertex_group_mass = 'ghim'; s.pin_stiffness = 1; s.shrink_min = s.shrink_max = -rong; c.collision_settings.distance_min = .004; c.collision_settings.collision_quality = 3; c.point_cache.frame_end = khung
    for k in range(1, khung + 1): sc().frame_set(k)
    o = chot(o); sc().frame_set(1); print(ten, len(o.data.vertices), 'đỉnh', flush=True); return o
xa_ = lambda P, b, r: np.exp(-(np.linalg.norm(P - TIM[b], axis=1) / r) ** 2)
fa = vung_((AO,)) + [f for f in FB if any(vung[i] == AO for i in f) and any(vung[i] == QUAN for i in f)]
def ghim_ao(P): return np.maximum.reduce([np.clip((P[:, 1] - (thap - .035)) / .02, 0, 1) * (np.abs(P[:, 0]) < .13), xa_(P, 'Rha', .045) * 1.6, xa_(P, 'Lha', .045) * 1.6, np.clip((1.0 - P[:, 1]) / .02, 0, 1) * (np.abs(P[:, 0]) < .2)])
ao = vai_(fa, np.full(NV, .007 if GON else .013), .035 if GON else .15, ghim_ao, ten='áo')
fq = vung_((QUAN,)) + [f for f in FB if any(vung[i] == QUAN for i in f) and any(vung[i] == GIAY for i in f)]
def ghim_quan(P): return np.maximum(np.clip((P[:, 1] - .955) / .03, 0, 1), np.clip((.215 - P[:, 1]) / .02, 0, 1))
quan = vai_(fq, (.009 if GON else .016) + (.046 if NU else .044 if GON else .03) * np.exp(-((y - .25) / .06) ** 2), .055 if GON else .1, ghim_quan, ten='quần')
VAI, VAI2 = (236, 236, 236), (214, 214, 214)
def may(o, tam, x=None, mn=.0016, jean=0):  # bản dày: thêm thớ vải và đường may; bản nhẹ: giảm tam giác từ chính nó
    ca = chia(chep(o), 1); P = diem(ca); n = phapo(ca); G = np.stack([-P[:, 0], P[:, 2], P[:, 1]], 1); d = fbm(G * [55, 38, 55]) * mn; M = np.tile(np.array(VAI, float), (len(P), 1)); M *= (1 + fbm(G * 14) * .12)[:, None]
    for b, r in (('Rsn', .1), ('Lsn', .1), ('Rfa', .075), ('Lfa', .075)):  # miếng vá gối, khuỷu
        q = (np.linalg.norm((G - TIM[b] - [0, 0, .07 if 'sn' in b else -.05]) * [1, .8, 1], axis=1) - r) * 1000; d += .0016 / (1 + np.exp(q * .5)); M *= (1 - .13 * np.exp(-(q / 4) ** 2))[:, None]
    if jean:  # vải jean: xanh chàm, bạc ở đùi và gối, đường chỉ dọc ống
        M = np.tile(np.array([62, 76, 92.]), (len(P), 1)); bac = np.zeros(len(P))
        for b in 'RL': bac += np.exp(-((G[:, 0] - TIM[b + 'th'][0]) / .045) ** 2) * np.exp(-((G[:, 1] - .68) / .16) ** 2) * (n[:, 1] < -.2) + .7 * np.exp(-((np.linalg.norm((G - TIM[b + 'sn'] - [0, 0, .05]), axis=1)) / .06) ** 2)
        M = M * (1 + .62 * np.clip(bac, 0, 1))[:, None] * (1 + fbm(G * [40, 14, 40]) * .3 + (nh(G * [900, 260, 900]) - .5) * .16)[:, None]
        for b in 'RL': k = np.abs(G[:, 2] - TIM[b + 'sn'][2] * .5 - TIM[b + 'th'][2] * .5) * 1000; q = (np.sign(TIM[b + 'th'][0]) * (G[:, 0] - TIM[b + 'th'][0]) > .02); M[q] *= (1 - .3 * np.exp(-(k / 2.2) ** 2))[q][:, None]
    dat(ca, P + n * d[:, None]); to(ca, np.clip(M, 0, 255)); return them(giam(o, tam), ca, x, 0. if jean else 1., .8 if jean else .92)
def doc_tay(P):  # 0 ở vai, 1 ở khuỷu, 2 ở cổ tay; âm là không thuộc tay
    r = np.full(len(P), -1.)
    for s, k in (('R', -1), ('L', 1)):
        a, b, c = TIM[s + 'ua'], TIM[s + 'fa'], TIM[s + 'ha']; o = P[:, 0] * k > abs(a[0]) * .8; u = ((P - a) @ (b - a)) / ((b - a) @ (b - a)); v = ((P - b) @ (c - b)) / ((c - b) @ (c - b)); xa1 = np.linalg.norm(P - a - np.clip(u, 0, 1)[:, None] * (b - a), axis=1); xa2 = np.linalg.norm(P - b - np.clip(v, 0, 1)[:, None] * (c - b), axis=1); r = np.where(o & (np.minimum(xa1, xa2) < .1), np.where(v > 0, 1 + v, np.minimum(u, 1)), r)
    return r
may(ao, 1700); may(quan, 1650, jean=GON); bpy.data.objects.remove(nguoi)
GIAP = 'g' if GON else ''  # bộ gọn: áo giáp là nhóm riêng, mặc hay không tùy chọn
CB = (.1, .092) if NU else (.088, .08); cz_ = lambda z: np.where(z > 0, CB[1], .058); tam_co = TIM['co'] + [0, 0, .004]; kA0 = BVHTree.FromPolygons([(-v.co[0], v.co[2], v.co[1]) for v in MON[0][1].data.vertices], [tuple(q.vertices) for q in MON[0][1].data.polygons]) if GON else None
VIEN = []
if GON:  # cổ khoét tròn; nam xắn tay quá khuỷu, nữ áo ba lỗ cắt bằng mặt phẳng nghiêng qua vai
    for lan, o in enumerate(MON[0][:2]):
        b = bmesh.new(); b.from_mesh(o.data)
        if NU:
            for k in (-1, 1):
                p1, p2 = np.array([.112 * k, TIM['Rua'][1] + .05]), np.array([.158 * k, TIM['Rua'][1] - .115]); d = p2 - p1; n_ = np.array([-d[1], d[0]]) * k; n_ = n_ / np.linalg.norm(n_) * 1.; n_ = n_ if n_[0] * k > 0 else -n_
                bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=T((p1[0], p1[1], 0)), plane_no=T((n_[0], n_[1], 0)), clear_outer=True)
                if lan: b.edges.ensure_lookup_table(); VIEN.append((k, np.array([[-v.co[0], v.co[2], v.co[1]] for v in b.verts if v.is_boundary and abs(np.dot(np.array([-v.co[0], v.co[2]]) - p1, n_)) < 1e-4]), n_))
        b.verts.index_update(); P = np.array([[-v.co[0], v.co[2], v.co[1]] for v in b.verts]); t = doc_tay(P); co_ = (P[:, 1] > tam_co[1] - .12) & (((P[:, 0] - tam_co[0]) / CB[0]) ** 2 + ((P[:, 2] - tam_co[2]) / cz_(P[:, 2] - tam_co[2])) ** 2 < 1); bmesh.ops.delete(b, geom=[f for f in b.faces if (not NU and max(t[v.index] for v in f.verts) > .98) or all(co_[v.index] for v in f.verts)], context='FACES'); b.to_mesh(o.data); b.free()
    MON[0] = (*MON[0][:3], .4, .95, 0., .02)
# ---------- da mặt, khăn ống, găng ----------
da_co = (y > thap - .13) & (np.hypot((V[:, 0] - tam_co[0]) / CB[0], (V[:, 2] - tam_co[2]) / CB[1]) < 1.25) if GON else np.zeros(NV, bool)
fm = [f for f in FB if all((vung[i] == DA or da_co[i]) and (y[i] < h0[1] + (.05 if GON else .02)) and y[i] > (thap - .13 if GON else yc - .05) for i in f)]; m, ii, ff = tu(fm, V); o = uv_(luoi(Tn(V[ii]), ff, 'mặt'), fm); ca = chia(chep(o), 1); Q = diem(ca); G_ = np.stack([-Q[:, 0], Q[:, 2], Q[:, 1]], 1); da = np.tile(np.array([176, 128, 98.]), (len(Q), 1)); r = G_ - h0
mat_ = lambda c, s: np.exp(-(((G_ - c) / s) ** 2).sum(1))
mz = V[than][(np.abs(V[than, 0]) < .012) & (V[than, 1] > yc + .02) & (V[than, 1] < h0[1])]; muiz = mz[mz[:, 2].argmax()]; ym = muiz[1] - .036
if not NU:
    da *= (1 + fbm(G_ * 60) * .07)[:, None]; da = da * (1 - .16 * (mat_([0, ym - .012, muiz[2] - .02], [.055, .03, .06]) + .8 * mat_([0, muiz[1] - .06, muiz[2] - .03], [.07, .03, .08])) * (.7 + .6 * nh(G_ * 420)))[:, None]  # râu lún phún
    da = da * (1 - .3 * mat_([0, ym, muiz[2] - .012], [.024, .004, .03]))[:, None] * [1, .93, .93] + np.array([8, -2, -2]) * (mat_([.045, muiz[1] + .008, muiz[2] - .03], [.02, .018, .03]) + mat_([-.045, muiz[1] + .008, muiz[2] - .03], [.02, .018, .03]))[:, None];
else:  # da sáng mịn, môi, má, lông mày, viền mi; mắt là khối riêng ở dưới
    da = np.tile(np.array([212, 152, 116.]), (len(Q), 1)) * (1 + fbm(G_ * 60) * .03)[:, None]; mt = {k: V[[i for f, q in zip(F, G) if q == f'helper-{k}-eye' for i in f]].mean(0) for k in 'lr'}; trc = np.clip((G_[:, 2] - muiz[2] + .075) / .02, 0, 1)
    tr_ = lambda M, c, w: M * (1 - w[:, None]) + np.array(c, float) * w[:, None]
    moi_ = np.exp(-(((G_[:, 0]) / .021) ** 4) - ((G_[:, 1] - ym) / .0072) ** 2) * trc; da = tr_(da, (152, 52, 54), np.clip(moi_ * 1.25, 0, .85)); da *= (1 - .22 * np.exp(-((G_[:, 0]) / .021) ** 4 - ((G_[:, 1] - ym) / .0013) ** 2) * trc)[:, None]
    for k, c in mt.items():
        dx, dy = (G_[:, 0] - c[0]) * np.sign(c[0]), G_[:, 1] - c[1]
        ma = np.exp(-((dx - .012) / .017) ** 2 - ((dy + .032) / .013) ** 2) * trc; da = da + np.array([12, -5, -3]) * ma[:, None]
        may_y = .0205 + .0035 * np.clip(dx / .02, -1, .5) - .07 * np.clip(dx - .008, 0, 1); w = np.exp(-((dy - may_y) / .002) ** 2) * (dx > -.017) * (dx < .024) * trc; da = tr_(da, (52, 36, 30), np.clip(w * 1.1, 0, .82))
        rr = np.hypot(dx / .0165, dy / .0072); w = 0 * rr + np.exp(-((rr - 1.0) / .22) ** 2) * np.where(dy > -.0005, 1, .14) * trc; da = tr_(da, (60, 38, 34), np.clip(w, 0, .75))
# trong khoang miệng (điểm nằm sau mặt trước hơn 5 mm): tối màu, khỏi thành vệt quanh môi
kM = BVHTree.FromPolygons([tuple(q) for q in G_], [tuple(q.vertices) for q in ca.data.polygons])
for i_ in np.where((np.abs(G_[:, 0]) < .034) & (np.abs(G_[:, 1] - ym) < .03))[0]:
    q = kM.ray_cast(Vector((G_[i_, 0], G_[i_, 1], G_[i_, 2] + .3)), Vector((0, 0, -1)), .4)
    if q[0] and q[0][2] - G_[i_, 2] > .005: da[i_] = (112, 52, 48)
if GON:  # chân tóc: gáy và hai bên thái dương
    w = np.clip((h0[2] + (.012 if NU else .03) - G_[:, 2]) / .014, 0, 1) * np.clip((G_[:, 1] - (h0[1] - (.075 if NU else .045))) / .012, 0, 1); da = da * (1 - w[:, None] * .93) + np.array([34, 27, 24]) * (w * .93 * (.8 + .4 * nh(G_ * [500, 90, 500])))[:, None]
to(ca, np.clip(da, 20, 240)); them(giam(o, 2400 if NU else 760), ca, None, 0, .62)
if GON:  # cánh tay trần
    tt = doc_tay(V); fc = [f for f in FB if any(vung[i] == AO for i in f) and (min(tt[i] for i in f) > (.2 if NU else .5) or (NU and min(y[i] for i in f) > TIM['Rua'][1] - .15)) and not all(da_co[i] for i in f)]
    for s, k in (('R', -1), ('L', 1)):
        fs = [f for f in fc if V[f[0], 0] * k > 0]; m, ii, ff = tu(fs, V); o = uv_(luoi(Tn(V[ii]), ff, 'tay'), fs); ca = chia(chep(o), 1); Q = diem(ca); G_ = np.stack([-Q[:, 0], Q[:, 2], Q[:, 1]], 1); to(ca, np.clip((np.array([212, 152, 116.]) if NU else np.array([176, 128, 98.])) * (1 + fbm(G_ * 45) * .05)[:, None], 0, 255)); them(giam(o, 760 if NU else 360), ca, None, 0, .62, ho=.008)
fg = [f for f in FB if any(vung[i] == GANG for i in f)]
for s, k in (('R', -1), ('L', 1)):
    fs = [f for f in fg if V[f[0], 0] * k > 0]; m, ii, ff = tu(fs, V); o = uv_(luoi(Tn(V[ii] + N[ii] * .0035), ff, 'găng'), fs); ca = chia(chep(o), 1); Q = diem(ca); G_ = np.stack([-Q[:, 0], Q[:, 2], Q[:, 1]], 1); dat(ca, Q + phapo(ca) * (fbm(G_ * 130) * .0016)[:, None]); u = (G_ - TIM[s + 'ha']) @ DOC[s] / np.linalg.norm(DOC[s]); M = np.where((u > .03)[:, None], [58, 57, 50], [44, 43, 38.]) * (1 + fbm(G_ * 90) * .3)[:, None]; M = np.where((u > .108)[:, None] & GON, (np.array([212, 152, 116.]) if NU else np.array([172, 124, 95.])) * (1 + fbm(G_ * 90) * .1)[:, None], M); to(ca, np.clip(M, 0, 255)); them(giam(o, 520), ca, None, 0, .8, ho=.006)
# ---------- khối mềm: túi, tấm giáp, ba lô ----------
OLIU, KHAKI, DEN, DAY = (92, 93, 66), (120, 108, 76), (36, 35, 32), (70, 70, 50)
if GON: OLIU, KHAKI, DAY = (88, 66, 47), (104, 78, 55), (52, 40, 31)
def luoi_hop(n):
    v, f, kho = [], [], {}
    for a in range(3):
        for s in (-1, 1):
            b, c = (a + 1) % 3, (a + 2) % 3
            def d_(i, j):
                p = [0, 0, 0]; p[a] = s; p[b] = 2 * i / n - 1; p[c] = 2 * j / n - 1; k = tuple(round(q, 5) for q in p)
                if k not in kho: kho[k] = len(v); v.append(p)
                return kho[k]
            for i in range(n):
                for j in range(n): q = (d_(i, j), d_(i + 1, j), d_(i + 1, j + 1), d_(i, j + 1)); f.append(q if s > 0 else q[::-1])
    return np.array(v, float), f
def khoi(c, w, h, d, mau, x='nguc', k=5, uon=0., nep=.004, molle=0, day=(), ran=0., tho=4, min_=44, xoay=0., nham=.9, vien=1, nap=0, phong=0., kim=0.):
    """hộp mềm bo góc: uon = cong theo thân, molle = số hàng dây đai, day = các dây ngang (tỉ lệ cao), nap = nắp túi"""
    def dung(n, ct):
        v, f = luoi_hop(n); u = v.copy(); r = (np.abs(v) ** k).sum(1) ** (1 / k); p = v / r[:, None] if k < 40 else v; q = p * [w / 2, h / 2, d / 2]; tr = u[:, 2] > .99
        if phong: q[:, 2] += np.sign(q[:, 2]) * phong * (1 - u[:, 0] ** 2) * (1 - u[:, 1] ** 2)
        M = np.tile(np.array(mau, float), (len(v), 1))
        if ct:
            g = q + np.array(c); e = np.zeros(len(v)); nn = q / np.maximum(np.linalg.norm(q / [w, h, d], axis=1, keepdims=True), 1e-6) / np.array([w, h, d]) ** 2 * 1.; nn = p ** (min(k, 9) - 1 if k % 2 == 0 else 3) if False else np.sign(p) * np.abs(p) ** (k - 1) / [w, h, d]; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
            e += fbm(g * [42, 30, 42]) * nep + fbm(g * 130) * nep * .18; ms = np.maximum(np.abs(u[:, 0]) * w, 0); bi = np.minimum((1 - np.abs(u[:, 0])) * w / 2, (1 - np.abs(u[:, 1])) * h / 2) * 1000
            if vien: e[tr] += (.0016 * np.exp(-((bi - 3) / 1.6) ** 2) - .0014 * np.exp(-((bi - 6.5) / 1.1) ** 2))[tr]; M[tr] *= (1 - .22 * np.exp(-((bi - 6.5) / 1.2) ** 2))[tr][:, None]
            if molle:
                t = (u[:, 1] + 1) / 2 * molle; fr = np.abs(t - np.floor(t) - .5); o_ = (fr < .33) & (np.abs(u[:, 0]) < .9) & tr; e[o_] += .0028; mui = np.abs(((q[:, 0] / .038) % 1) - .5) < .06; e[o_ & mui] -= .0022; M[o_] = M[o_] * .5 + np.array(DAY) * .5; M[o_ & mui] *= .72
            for t0 in day: o_ = np.abs((u[:, 1] + 1) / 2 - t0) * h < .011; e[o_] += .003; M[o_] = np.array(DAY) * (.9 + .2 * nh(g[o_] * 900))[:, None]; kh = o_ & (np.abs(u[:, 0]) * w / 2 < .013) & tr; e[kh] += .004; M[kh] = DEN
            if nap: o_ = tr & (u[:, 1] > 1 - 2 * nap); e[o_] += .004; b_ = np.abs(u[:, 1] - (1 - 2 * nap)) * h * 500 < 3; M[tr & b_] *= .55; kh = tr & (np.abs(u[:, 0]) * w / 2 < .008) & (u[:, 1] < 1 - nap) & (u[:, 1] > .2 - nap); e[kh] += .003; M[kh] = DAY
            q = q + nn * e[:, None]; M *= (1 + fbm(g * 26) * .2)[:, None]
        if xoay: a = math.cos(xoay), math.sin(xoay); q = np.stack([q[:, 0] * a[0] + q[:, 2] * a[1], q[:, 1], -q[:, 0] * a[1] + q[:, 2] * a[0]], 1)
        q[:, 2] -= uon * (q[:, 0] ** 2) * np.sign(c[2] - TIM['nguc'][2] * 0 + 1e-9) * (1 if c[2] > 0 else 1); return to(luoi(Tn(q + np.array(c)), [a[::-1] for a in f] if True else f, 'khối'), np.clip(M, 0, 255))
    th, ca = dung(tho, 0), dung(min_, 1); return them(th, ca, x, ran, nham, kim, .014)
def lat(o):  # quay mặt ra ngoài
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); o.data.shade_smooth()
PA = diem(MON[0][1]); PA = np.stack([-PA[:, 0], PA[:, 2], PA[:, 1]], 1); PQ = diem(MON[1][1]); PQ = np.stack([-PQ[:, 0], PQ[:, 2], PQ[:, 1]], 1); kA = BVHTree.FromPolygons([tuple(p) for p in PA], [tuple(q.vertices) for q in MON[0][1].data.polygons])
def cham(p, d, xa=.6): r = kA.ray_cast(Vector(p) - Vector(d) * xa, Vector(d), xa * 2); return np.array(r[0]) if r[0] else None  # chiếu lên mặt áo từ ngoài vào
zt = lambda yy, x=0: cham((x, yy, 0), (0, 0, -1))[2]; zs = lambda yy, x=0: cham((x, yy, 0), (0, 0, 1))[2]
z1, z2 = zt(1.22, .05), zs(1.24, .05)
if NU: z1 = max(zt(q, a) + 1.6 * a * a for q in (1.12, 1.17, 1.22, 1.27, 1.32) for a in (.03, .07, .1)) - .008
NHOM = GIAP; khoi((0, 1.225, z1 + .014), .27, .31, .042, OLIU, uon=1.6, molle=6, nep=.0025, tho=6, min_=70); khoi((0, 1.24, z2 - .014), .28, .33, .04, OLIU, uon=-1.6, molle=0, nep=.0025, tho=5); NHOM = ''
def vong(y0, y1, day_, mau, x, n=28, tang=3, ran=0., gon=None, P=PA, molle=0, nham=.9, nhan=0, loc=.2):  # đai quấn quanh thân
    def dung(n, t, ct):
        v, C = [], []; muot_ = lambda k: [sum(k[(i + d) % len(k)] * w for d, w in ((-2, .1), (-1, .25), (0, .3), (1, .25), (2, .1))) for i in range(len(k))]
        for i in range(t + 1):
            yy = y0 + (y1 - y0) * i / t; Q = P[(np.abs(P[:, 1] - yy) < .018) & (np.abs(P[:, 0]) < .26)]; Q = Q[np.abs(Q[:, 0]) < (np.percentile(np.abs(Q[:, 0]), 99.5) if gon is None else gon)]; c = np.array([0, (Q[:, 2].min() + Q[:, 2].max()) / 2]); an = np.arctan2(Q[:, 2] - c[1], Q[:, 0]); R_ = np.hypot(Q[:, 0], Q[:, 2] - c[1])
            NG_ = 24; RR = []
            for j in range(NG_): e = np.abs((an - j / NG_ * 2 * math.pi + math.pi) % (2 * math.pi) - math.pi); w = e < loc; RR.append(np.percentile(R_[w], 92) if w.any() else (RR[-1] if RR else .12))
            RR = muot_(RR)
            for j in range(n):
                a = j / n * 2 * math.pi; r = np.interp(j / n * NG_, np.arange(NG_ + 1), RR + RR[:1]) + day_; m = np.array(mau, float)
                if ct:
                    t_ = i / t; r += .0012 * math.sin(a * 60 + i) * 0 + (.0015 if .06 < t_ < .94 else -.001)
                    if nhan: r += nhan * (math.sin(t_ * 17 + 2.2 * math.sin(a * 2 + 1) + math.sin(a * 5) * .7) + .5 * math.sin(t_ * 34 + 3 * math.sin(a * 3)))
                    if molle: f_ = abs((t_ * molle) % 1 - .5); r += .0028 if f_ < .33 else 0; mu = abs((a * r / .038) % 1 - .5) < .07 and f_ < .33; r -= .002 if mu else 0; m = m * (.78 if mu else .92 if f_ < .33 else 1)
                v.append((r * math.cos(a), yy, c[1] + r * math.sin(a))); C.append(m)
        v = np.array(v); R2 = v.copy()
        o = luoi(Tn(v), [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(t) for j in range(n)], 'đai'); to(o, np.array(C)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .008; q.offset = -1; o = chot(o); lat(o); return o
    return them(dung(n, 1 if tang == 3 else tang, 0), dung(n * 8, 28, 1), x, ran, nham, 0, .012)
NHOM = GIAP; vong(1.07, 1.2, .004, OLIU, None, 24, 2, molle=3, gon=.178); NHOM = ''
CO_ = V[(la('co') | la('dau') | (y > thap - .05)) & (y < yc + .05) & (np.abs(V[:, 0]) < .1)]; GON or vong(thap - .045, yc - .004, .006, (80, 82, 60), None, 20, 5, P=CO_, nhan=.0013, loc=.3, nham=.95)
vong(.945, .995, .006, DEN, 'hips', 22, 3, P=np.concatenate([PA[PA[:, 1] < 1.02], PQ[PQ[:, 1] > .92]]), molle=1)
def day_(ds, r, mau, x, day=.004, kim=0., nham=.9, seg=10):  # dây đai dẹt chạy theo đường cong
    ds = np.array(ds, float); t0 = np.arange(len(ds)); n0 = None
    def dung(n, ct):
        t = np.linspace(0, len(ds) - 1, n + 1); i = np.clip(t.astype(int), 0, len(ds) - 2); u = (t - i)[:, None]; g = lambda k: ds[np.clip(i + k, 0, len(ds) - 1)]; p = .5 * (2 * g(0) + (g(1) - g(-1)) * u + (2 * g(-1) - 5 * g(0) + 4 * g(1) - g(2)) * u ** 2 + (3 * g(0) - g(-1) - 3 * g(1) + g(2)) * u ** 3); tt = np.gradient(p[:, :3], axis=0); tt /= np.linalg.norm(tt, axis=1, keepdims=True); nn = p[:, 3:6]; nn = nn - (nn * tt).sum(1, keepdims=True) * tt; nn /= np.linalg.norm(nn, axis=1, keepdims=True); s = np.cross(tt, nn); m = 9 if ct else 1; v, C = [], []
        for j in range(n + 1):
            for k_ in range(m + 1): a = k_ / m * 2 - 1; e = day * (1.0 if not ct else (1.25 if .62 < abs(a) < .86 else 1.) * (.94 + .06 * (j % 2))); v.append(p[j, :3] + s[j] * a * r + nn[j] * e); C.append(np.array(mau) * (.82 if ct and .62 < abs(a) < .86 else 1))
            for k_ in range(m + 1): a = 1 - k_ / m * 2; v.append(p[j, :3] + s[j] * a * r - nn[j] * day * .6); C.append(mau)
        q = 2 * (m + 1); f = [(j * q + a, j * q + (a + 1) % q, (j + 1) * q + (a + 1) % q, (j + 1) * q + a) for j in range(n) for a in range(q)] + [tuple(range(q)), tuple(range(n * q, n * q + q))]; o = to(luoi(Tn(np.array(v)), f, 'dây'), np.array(C, float)); lat(o); return o
    return them(dung(seg, 0), dung(seg * 14, 1), x, 0, nham, kim, .008)
if GON:  # viền cổ tròn và viền tay áo
    def vien_(ds, r_): day_(ds, r_, VAI2, None, .0035, seg=len(ds) - 1); MON[-1] = (*MON[-1][:3], .4, .95, 0., .008)
    ds = []
    for a in np.linspace(0, 2 * math.pi, 19):
        q = next(h for h in (kA0.ray_cast(Vector((tam_co[0] + math.cos(a) * CB[0] * f_, tam_co[1] + .2, tam_co[2] + math.sin(a) * float(cz_(math.sin(a))) * f_)), Vector((0, -1, 0)), .8) for f_ in (1.02, 1.1, 1.2, 1.3, 1.45, .95, .88, .8, .7)) if h[0] and h[0][1] > tam_co[1] - .11); n_ = np.array(q[1]); n_ = n_ if n_[1] > 0 else -n_; ds.append([*(np.array(q[0]) + n_ * .001), *n_])
    vien_(ds, .008); CO_V = np.array(ds)[:-1, :3]; CO_G = np.arctan2(CO_V[:, 2] - tam_co[2], CO_V[:, 0] - tam_co[0]); CO_R = np.hypot(CO_V[:, 2] - tam_co[2], CO_V[:, 0] - tam_co[0])
    for k, P_, n_ in VIEN:  # viền nách áo ba lỗ
        P_ = P_[P_[:, 1] < TIM['Rua'][1] + .12]; c_ = (P_.min(0) + P_.max(0)) / 2; g_ = np.arctan2(P_[:, 1] - c_[1], P_[:, 2] - c_[2]); ds = []
        for a in np.linspace(0, 2 * math.pi, 17):
            w_ = np.argsort(np.abs((g_ - a + math.pi) % (2 * math.pi) - math.pi))[:3]; q_ = P_[w_].mean(0); h_ = q_ - c_; h_ /= np.linalg.norm(h_); ds.append([*(q_ + h_ * .001), *h_])
        vien_(ds, .006)
    for s in '' if NU else 'RL':
        a_, b_ = TIM[s + 'ua'], TIM[s + 'fa']; d = (b_ - a_) / np.linalg.norm(b_ - a_); o_ = a_ + (b_ - a_) * .93; u_ = np.cross(d, [0, 0, 1.]); u_ /= np.linalg.norm(u_); w_ = np.cross(d, u_); ds = []
        for a in np.linspace(0, 2 * math.pi, 13):
            k_ = u_ * math.cos(a) + w_ * math.sin(a); q = kA0.ray_cast(Vector(o_ + k_ * .14), Vector(-k_), .14); ds.append([*(np.array(q[0]) + k_ * .0015 if q[0] else o_ + k_ * .055), *k_])
        vien_(ds, .024); MON[-1][0].modifiers.clear()
NHOM = GIAP
for s in (-1, 1):  # quai vai từ tấm trước vòng qua vai ra tấm sau
    ds = []
    for a in np.linspace(-.25, 3.4, 17 if GON else 9):
        d = np.array([0, -math.sin(a) if False else -max(0, math.sin(a)) * 1., -math.cos(a)]); g = (s * .083, 1.33 + 0 * a, TIM['nguc'][2] - .0); h = cham(np.array(g) + [s * .008 * math.sin(max(0, a)), 0, 0], d / np.linalg.norm(d))
        if h is not None: ds.append([*(h - d * .012), *(-d)])
    day_(ds, .025, OLIU, None, .006, seg=16 if GON else 10)
for x, m_ in ((-.09, KHAKI), (-.03, KHAKI), (.03, KHAKI)): khoi((x, 1.105, z1 + .052 - x * x * 1.6), .056, .125, .038, m_, day=(), nap=.3, nep=.0025, tho=3)
khoi((.092, 1.13, z1 + .046), .056, .165, .036, DEN, k=8, nep=.001, tho=2, vien=0, nham=.5); khoi((.0, 1.29, z1 + .046), .13, .075, .02, KHAKI, nap=.35, uon=1.6, nep=.002, tho=3); khoi((-.168, 1.1, z1 - .055), .05, .15, .075, KHAKI, nap=.3, tho=3, xoay=-1.); khoi((.172, 1.1, z1 - .06), .05, .14, .085, OLIU, nap=.3, tho=3, xoay=1.)
NHOM = ''
def tru(a, b, r, mau, x, r2=None, n=10, nham=.5, kim=0., ho=.006, tac=None):  # ống tròn, bản dày bo cạnh
    a, b = np.array(a, float), np.array(b, float); d = (b - a) / np.linalg.norm(b - a); u = np.cross(d, [.13, .3, .9]); u /= np.linalg.norm(u); w = np.cross(d, u); r2 = r if r2 is None else r2; L = np.linalg.norm(b - a)
    def dung(n, tr, ct):
        v, C = [], []
        for t, q in tr:
            for j in range(n): g = j / n * 2 * math.pi; q_ = q + (tac(t, g) if ct and tac else 0); v.append(a + d * t * L + (u * math.cos(g) + w * math.sin(g)) * q_); C.append(np.array(mau) * (.75 if ct and tac and tac(t, g) < -.0005 else 1))
        m = len(tr); f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)] + [tuple(range(n)), tuple(range((m - 1) * n, m * n))]; o = to(luoi(Tn(np.array(v)), f, 'ống'), np.array(C, float)); lat(o); return o
    bo = min(r, r2, L / 2) * .3; ph = dung(n, [(0, r), (1, r2)], 0) if bo < .004 else dung(n, [(0, r - bo), (bo / L, r), (1 - bo / L, r2), (1, r2 - bo)], 0); return them(ph, dung(n * 5, [(0, r - bo)] + [(t, r + (r2 - r) * t) for t in np.linspace(bo / L, 1 - bo / L, 40)] + [(1, r2 - bo)], 1), x, 0, nham, kim, ho)
# ba lô: túi chính phồng, nắp, hai túi con, cuộn bạt, dây ép, bộ đàm; bộ gọn chỉ có túi nước nhỏ sau lưng
bz = z2 - .03
if GON: NHOM = GIAP; khoi((0, 1.25, bz - .03), .17, .26, .05, KHAKI, k=4, nep=.003, tho=4, phong=.006, molle=3); tru((.1, 1.36, bz), (.112, 1.6, bz - .01), .0035, DEN, 'nguc', .0025, 5); NHOM = ''
else:
    khoi((0, 1.2, bz - .085), .29, .4, .15, KHAKI, k=4, nep=.011, day=(.3, .68), tho=7, min_=80, phong=.018); khoi((0, 1.135, bz - .178), .225, .19, .06, OLIU, k=4, nep=.006, molle=3, nap=.28, tho=5, phong=.008); khoi((0, 1.4, bz - .085), .26, .075, .165, OLIU, k=4, nep=.006, tho=5, phong=.01)
    for s in (-1, 1): khoi((s * .168, 1.13, bz - .08), .06, .17, .1, OLIU, k=4, nep=.006, tho=4, nap=.25); day_([(s * .09, 1.44, bz - .14, 0, 1, -.4), (s * .09, 1.36, bz - .2, 0, .3, -1), (s * .09, 1.2, bz - .216, 0, 0, -1), (s * .09, 1.04, bz - .2, 0, -.2, -1), (s * .09, .985, bz - .1, 0, -1, -.3)], .011, DAY, 'nguc', seg=8)
    tru((-.17, .955, bz - .1), (.17, .955, bz - .1), .05, (98, 100, 72), 'nguc', n=14, nham=.95, tac=lambda t, g: .003 * math.sin(g * 3 + t * 30) + (-.006 if min(abs(t - .22), abs(t - .78)) < .035 else 0)); tru((.12, 1.4, bz - .03), (.135, 1.86, bz - .05), .004, DEN, 'nguc', .0025, 5)
khoi((-.2, .87, .005), .05, .17, .1, OLIU, 'Rth', nap=.3, tho=3, k=5); khoi((.2, .9, .01), .05, .12, .09, KHAKI, 'hips', nap=.35, tho=3); khoi((0, .945, zs(1.02) - .035), .17, .1, .06, OLIU, 'hips', nap=.3, tho=4)
hz = lambda b, k: TIM[b] + [k, 0, 0]
khoi((-.205, .74, -.005), .036, .15, .075, DEN, 'Rth', k=8, vien=0, nep=.0008, nham=.55, tho=2)
# đệm gối: nhựa cứng cong theo gối
NHOM = GIAP
for s, k in (('R', -1), ('L', 1)):
    c = TIM[s + 'sn']; Q = PQ[(np.abs(PQ[:, 1] - c[1]) < .03) & (np.abs(PQ[:, 0] - c[0]) < .05)]; khoi((c[0], c[1] + .0, Q[:, 2].max() - .004), .125, .17, .036, (62, 62, 48), s + 'sn', k=3, uon=5, nep=.0008, tho=5, vien=1, nham=.6)
    for dy in (-.045, .05): R_ = PQ[(np.abs(PQ[:, 1] - c[1] - dy) < .012) & (np.abs(PQ[:, 0] - c[0]) < .13)]; m_ = R_.mean(0); a = np.arctan2(R_[:, 2] - m_[2], R_[:, 0] - m_[0]); r_ = np.hypot(R_[:, 0] - m_[0], R_[:, 2] - m_[2]); day_([(m_[0] + math.cos(g) * rr, c[1] + dy, m_[2] + math.sin(g) * rr, math.cos(g), 0, math.sin(g)) for g in np.linspace(math.pi * .85, 2 * math.pi + .15 * math.pi, 9) for rr in [np.percentile(r_[np.abs((a - g + math.pi) % (2 * math.pi) - math.pi) < .4], 90) + .002]], .011, DEN, s + 'sn', .002, seg=9)
NHOM = ''
# ---------- mũ ----------
def mu(n, tg, ct):
    v, C = [], []
    for i in range(tg + 1):
        t = i / tg * 1.86
        for j in range(n):
            a = j / n * 2 * math.pi; sa, ca_ = math.sin(a), math.cos(a); hc = 0; tt = t / 1.86; w = max(0, (tt - .8) / .2); hc = w * (-.03 * max(0, -sa) - .012 * abs(ca_) ** 6 + .018 * max(0, sa) + .03 * abs(ca_) ** 3 * 0)
            r = math.sin(t) if t < 1.57 else 1 + (t - 1.57) * .1; p = np.array([h0[0] + .121 * r * ca_, h0[1] + .01 + .128 * math.cos(t) + hc, h0[2] - .006 + .148 * r * sa]); v.append(p); C.append(VAI)
    v = np.array(v); C = np.array(C, float)
    if ct:
        c = np.array([h0[0], h0[1], h0[2]]); d = (v - c); d /= np.linalg.norm(d, axis=1, keepdims=True); t = np.repeat(np.arange(tg + 1) / tg, n); a = np.tile(np.arange(n) / n * 2 * math.pi, tg + 1); e = fbm(v * [30, 24, 30]) * .0045 + fbm(v * 95) * .0012
        for g in (math.pi / 2 - .62, math.pi / 2 + .62, -math.pi / 2 - .62, -math.pi / 2 + .62): k = np.abs((a - g + math.pi) % (2 * math.pi) - math.pi) * np.sin(np.minimum(t * 1.86, 1.57)) * 130; e += .0012 * np.exp(-((k - 3) / 1.6) ** 2) - .0016 * np.exp(-(k / 1.2) ** 2); C *= (1 - .25 * np.exp(-(k / 1.6) ** 2))[:, None]
        e += .003 * (t > .955); C[t > .955] *= .8; v = v + d * e[:, None]
    o = to(luoi(Tn(v), [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(tg) for j in range(n)], 'mũ'), C); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); o.data.shade_smooth(); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .01; q.offset = -1; o = chot(o); return o
hy, hz_ = h0[1], h0[2]
def luoitrai(n, tg, ct):  # mũ lưỡi trai: chóp ôm đầu sáu múi, vành cong che trán
    v, C = [], []
    for i in range(tg + 1):
        t = i / tg * 1.57
        for j in range(n):
            a = j / n * 2 * math.pi; sa, ca_ = math.sin(a), math.cos(a); e = 0; m_ = np.array(VAI, float)
            if ct: g = abs((a / (math.pi / 3) + .5) % 1 - .5) * math.sin(t) * 120; e = -.0012 * math.exp(-(g / 1.3) ** 2); m_ = m_ * (1 - .22 * math.exp(-(g / 1.5) ** 2)) * (.86 if i / tg > .93 else 1)
            r = math.sin(t) ** .82; v.append([(.0905 + e) * r * ca_, hy + .034 + (.083 + e) * math.cos(t) ** .9 - .012 * max(0, -sa) * (t / 1.57) ** 3, hz_ - .004 + (.112 + e) * r * sa]); C.append(m_)
    o = to(luoi(Tn(np.array(v)), [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(tg) for j in range(n)], 'mũ'), np.array(C)); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); o.data.shade_smooth(); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .004; q.offset = -1; return chot(o)
def vanh_(n, tg, ct):
    v = []
    for i in range(tg + 1):
        for j in range(n + 1): u = j / n * 2 - 1; a = u * 1.12; k = i / tg; x0, z0 = .0905 * math.sin(a), .112 * math.cos(a); v.append([x0 * (1 - .1 * k), hy + .034 - .02 * k - .022 * (u * u) * (.35 + .65 * k), hz_ - .006 + z0 + k * .072 * math.sqrt(max(0, 1 - u * u * .96))])
    v = np.array(v); C = np.tile(np.array(VAI, float), (len(v), 1))
    if ct: k = np.repeat(np.arange(tg + 1) / tg, n + 1); C *= (1 - .16 * (np.abs((k * 6) % 1 - .5) < .1))[:, None]
    o = to(luoi(Tn(v), [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(tg) for j in range(n)], 'vành'), C); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .004; q.offset = 0; o = chot(o); lat(o); return o
def musat(n, tg, ct):  # mũ sắt trùm kín tai và gáy, hở mặt
    v, C = [], []
    for i in range(tg + 1):
        t = i / tg * 2.02
        for j in range(n):
            a = j / n * 2 * math.pi; sa, ca_ = math.sin(a), math.cos(a); w = max(0, (t - 1.3) / .72); tr = max(0, min(1, (sa + .1) / .75)); y_ = math.cos(t) * .133 - w * (.052 * (1 - tr) - .062 * tr); r = math.sin(min(t, 1.57)) - max(0, t - 1.57) * .1; v.append([.118 * r * ca_, hy + .012 + y_, hz_ - .006 + .146 * r * sa]); C.append(np.array([58, 60, 56.]))
    v = np.array(v); C = np.array(C)
    if ct:
        t = np.repeat(np.arange(tg + 1) / tg, n); a = np.tile(np.arange(n) / n * 2 * math.pi, tg + 1); d = v - [0, hy, hz_]; d /= np.linalg.norm(d, axis=1, keepdims=True); e = .0035 * np.exp(-(v[:, 0] / .012) ** 4) * (t < .7) - .0014 * (np.abs(t - .93) < .008); xu = fbm(v * 60); C *= (1 + xu * .35)[:, None]; C[xu > .3] = C[xu > .3] * .5 + np.array([104, 96, 84]) * .5; v = v + d * e[:, None]
    o = to(luoi(Tn(v), [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(tg) for j in range(n)], 'mũ'), C); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); o.data.shade_smooth(); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .009; q.offset = -1; return chot(o)
def chemat(n, tg, ct):  # tấm che mặt cong, khe nhìn hẹp
    v, C = [], []
    for i in range(tg + 1):
        for j in range(n + 1):
            u = j / n * 2 - 1; a = u * 1.3; k = i / tg; v.append([.124 * math.sin(a), hy + .042 - .088 * k + .02 * k * u * u, hz_ - .004 + (.154 + .01 * math.sin(k * math.pi)) * math.cos(a)]); m_ = np.array([50, 51, 49.])
            if ct and .4 < k < .6 and abs(u) < .72: m_ = np.array([10, 11, 13.])
            if ct and (k < .07 or k > .93 or abs(u) > .95): m_ = m_ * .7
            C.append(m_)
    v = np.array(v); C = np.array(C)
    if ct: C *= (1 + fbm(v * 70) * .3)[:, None]
    o = to(luoi(Tn(v), [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(tg) for j in range(n)], 'che'), C); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .006; q.offset = 0; o = chot(o); lat(o); return o
if GON and not NU:
    them(musat(20, 10, 0), musat(180, 100, 1), 'dau', 0., .5, .35); them(chemat(14, 3, 0), chemat(110, 50, 1), 'dau', 0., .42, .35)
    for s in (-1, 1): tru((s * .113, hy + .03, hz_ + .03), (s * .131, hy + .03, hz_ + .03), .02, (44, 45, 44), 'dau', n=9, nham=.45, kim=.4)
    day_([(-.1, hy - .05, hz_ + .03, -1, 0, .3), (-.07, yc + .012, hz_ + .06, -.6, -.6, .3), (0, yc - .004, hz_ + .078, 0, -1, .3), (.07, yc + .012, hz_ + .06, .6, -.6, .3), (.1, hy - .05, hz_ + .03, 1, 0, .3)], .008, (60, 46, 34), 'dau', .0025, seg=10)
elif GON:
    them(luoitrai(18, 7, 0), luoitrai(180, 60, 1), 'dau', .4, .92); them(vanh_(12, 3, 0), vanh_(80, 30, 1), 'dau', .4, .92); khoi((0, hy + .073, hz_ + .1), .042, .026, .006, (196, 176, 140), 'dau', k=3, vien=1, nep=0, tho=3)
else: them(mu(20, 9, 0), mu(160, 90, 1), 'dau', 1., .9)
if not GON:
    khoi((0, hy + .035, hz_ + .143), .042, .05, .014, DEN, 'dau', k=8, vien=0, nep=0, nham=.45, tho=2); khoi((0, hy + .07, hz_ - .135), .05, .05, .02, OLIU, 'dau', nap=.4, tho=2, nep=.001); khoi((0, hy + .015, hz_ - .157), .085, .05, .026, DEN, 'dau', k=6, nep=.001, tho=2)
    for s in (-1, 1):
        khoi((s * .123, hy + .018, hz_ + .01), .012, .024, .15, DEN, 'dau', k=9, vien=0, nep=0, tho=2, nham=.5)
        khoi((s * .1, hy - .042, hz_ - .012), .036, .088, .064, (74, 76, 56), 'dau', k=4, nep=.0006, tho=4, nham=.6)  # tai nghe
        day_([(s * .1, hy - .02, hz_ + .035, s, 0, .4), (s * .084, hy - .075, hz_ + .055, s, 0, .5), (s * .05, yc + .008, hz_ + .078, s * .5, -.6, .4), (0, yc - .004, hz_ + .083, 0, -1, .3)], .0065, DEN, 'dau', .0022, seg=6)
if not GON: tru((-.105, hy - .06, hz_ + .01), (-.045, ym + .0, muiz[2] + .012), .0032, DEN, 'dau', n=5); khoi((-.034, ym, muiz[2] + .012), .022, .014, .014, DEN, 'dau', k=4, vien=0, tho=2)
# kính bảo hộ ôm mặt
def kinh(n, tg, ct):
    v = []
    for i in range(tg + 1):
        for j in range(n + 1): a = (j / n * 2 - 1); g = a * 1.18; q = i / tg; cao = .042 - .016 * abs(a) ** 2 + (.006 * math.exp(-(a / .16) ** 2) * -1 if q < .5 else 0); v.append((.078 * math.sin(g), muiz[1] + .042 + (q - .5) * cao + (.012 * math.exp(-(a / .16) ** 2) if q < .5 else 0), muiz[2] - .088 + .083 * math.cos(g)))
    o = to(luoi(Tn(np.array(v)), [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(tg) for j in range(n)], 'kính'), (22, 24, 26)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .004; q.offset = 0; o = chot(o); lat(o); return o
if NU:
    TOC = np.array([38, 27, 23.])
    def lon(ds, day, ct, dep=.7, n=9, xoan=0):  # lọn tóc: ống dẹt thuôn theo đường cong, bản dày có sợi
        ds = np.array(ds, float); m = 60 if ct else len(ds) * 2; t = np.linspace(0, len(ds) - 1, m + 1); i = np.clip(t.astype(int), 0, len(ds) - 2); u = (t - i)[:, None]; g = lambda k: ds[np.clip(i + k, 0, len(ds) - 1)]; p = .5 * (2 * g(0) + (g(1) - g(-1)) * u + (2 * g(-1) - 5 * g(0) + 4 * g(1) - g(2)) * u ** 2 + (3 * g(0) - g(-1) - 3 * g(1) + g(2)) * u ** 3); tt = np.gradient(p[:, :3], axis=0); tt /= np.linalg.norm(tt, axis=1, keepdims=True); s_ = np.cross(tt, [0, .2, 1.]); s_[np.linalg.norm(s_, axis=1) < .05] = [1, 0, 0]; s_ = np.where((s_[:, :1] < 0), -s_, s_); s_ /= np.linalg.norm(s_, axis=1, keepdims=True); w = np.cross(tt, s_); n_ = 72 if ct else n; v, C = [], []
        for j in range(m + 1):
            for k_ in range(n_):
                a = k_ / n_ * 2 * math.pi; r = p[j, 3] * day; x = r; c_ = 1.
                if ct: f = math.sin(a * 9 + j * .22 * (1 + xoan)) * .5 + math.sin(a * 23 + j * .1) * .3; x = r * (1 + .07 * f); c_ = 1 + .28 * f
                v.append(p[j, :3] + s_[j] * math.cos(a) * x + w[j] * math.sin(a) * x * dep); C.append(TOC * c_)
        o = to(luoi(Tn(np.array(v)), [(j * n_ + a, j * n_ + (a + 1) % n_, (j + 1) * n_ + (a + 1) % n_, (j + 1) * n_ + a) for j in range(m) for a in range(n_)] + [tuple(range(n_)), tuple(range(m * n_, m * n_ + n_))], 'tóc'), np.clip(np.array(C), 0, 255)); lat(o); return o
    def toc(ds, day, x='dau', dep=.7, n=9): them(lon(ds, day, 0, dep, n), lon(ds, day, 1, dep), x, 0, .5, 0, .012)
    # tóc ôm gáy dưới vành mũ, đuôi tóc buộc thấp vắt trên ba lô, hai lọn trước tai
    def gay():  # tóc ôm gáy và hai lọn trước tai
        toc([(-.078, hy - .03, hz_ - .055, .55), (-.05, hy - .055, hz_ - .098, 1), (0, hy - .066, hz_ - .115, 1.1), (.05, hy - .055, hz_ - .098, 1), (.078, hy - .03, hz_ - .055, .55)], .036, dep=.55)
        if GON: toc([(-.074, hy + .012, hz_ - .05, .7), (-.045, hy - .004, hz_ - .092, 1), (0, hy - .01, hz_ - .106, 1.1), (.045, hy - .004, hz_ - .092, 1), (.074, hy + .012, hz_ - .05, .7)], .034, dep=.5)
        for s in (-1, 1): toc([(s * (.076 if GON else .07), hy, hz_ + (.046 if GON else .072), .5), (s * (.079 if GON else .0745), hy - .03, hz_ + (.044 if GON else .064), .8), (s * .077, hy - .058, hz_ + (.046 if GON else .056), .7), (s * .071, hy - (.085 if GON else .1), hz_ + .054, .15)], .0105, dep=.6, n=6)
    dy = .03 if GON else 0; NHOM = 't0'; gay()  # đuôi ngựa
    toc([(0, hy - .05 + dy, hz_ - .115, .6), (0, hy - .055 + dy, hz_ - .15, 1.05), (0, hy - .085 + dy, hz_ - .192, 1.35), (.004, hy - .145 + dy, hz_ - .215, 1.35), (.008, hy - .21 + dy, hz_ - .22, 1.05), (.012, hy - .27 + dy, hz_ - .212, .6), (.014, hy - .31 + dy, hz_ - .2, .15)], .026, dep=.75, n=10); tru((0, hy - .056 + dy, hz_ - .138), (0, hy - .066 + dy, hz_ - .152), .024, (150, 44, 40), 'dau', n=9, nham=.9)
    NHOM = 't1'; gay()  # tết bím dài
    ds = [(0, hy - .05, hz_ - .118, .7)]
    for q in range(17): t = q / 16; ds.append((.005 * (-1) ** (q // 2), hy - .06 - .3 * t, hz_ - .15 - .062 * math.sin(min(1, t * 2.2) * 1.57), (1.2 if q % 2 else .82) * (1 - .35 * t)))
    toc(ds, .0215, dep=.8, n=8); tru((.005, hy - .355, hz_ - .212), (.005, hy - .372, hz_ - .212), .013, (150, 44, 40), 'dau', n=7, nham=.9); toc([(.005, hy - .368, hz_ - .212, .8), (.005, hy - .39, hz_ - .212, 1.1), (.004, hy - .42, hz_ - .208, .2)], .012, n=6)
    NHOM = 't2'  # xõa ngang vai, uốn nhẹ
    for x, z, q, l in ((-.07, -.05, 1, .2), (.07, -.05, 1, .2), (-.045, -.088, 1.15, .23), (.045, -.088, 1.15, .23), (0, -.1, 1.25, .24), (-.084, -.012, .85, .185), (.084, -.012, .85, .185), (-.084, .03, .55, .15), (.084, .03, .55, .15)):
        r_ = math.hypot(x, z); n_ = np.array([x, z]) / r_; ds = [(x * .9, hy + .034, hz_ + z * .9, .55 * q)]
        for t, ra_ in ((.25, .004), (.5, .01), (.75, .016), (.92, .01), (1, .0)): w_ = .006 * math.sin(t * 7 + x * 30); ds.append((x + n_[0] * ra_ + w_, hy + .034 - l * t, hz_ + z + n_[1] * ra_ + w_ * .5, q * (1 if t < .8 else .8 if t < 1 else .3)))
        toc(ds, .025, dep=.6, n=7)
    NHOM = ''
    if not GON: toc([(-.052, hy + .034, hz_ + .098, .4), (-.03, hy + .022, hz_ + .112, 1), (.004, hy + .026, hz_ + .118, .9), (.04, hy + .036, hz_ + .104, .3)], .011, dep=.4, n=6)
    # kính bảo hộ đẩy lên vành mũ
    kn = [] if GON else [kinh(12, 2, 0), kinh(80, 16, 1)]
    for o in kn: P = diem(o); P[:, 2] += hy + .055 - (muiz[1] + .042); P[:, 1] = (P[:, 1] - (muiz[2] - .088)) * 1.0 + hz_ + .085; P[:, 0] *= 1.08; dat(o, P)
    if kn: them(*kn, 'dau', 0, .12, .1)
if NU and GON:  # kính phi công: hai tròng giọt nước, gọng mảnh
    def trong(n, m, ct, s):
        v, C = [(0, 0)], []; g = lambda a: (.0265 * math.cos(a) * (1 - .1 * math.sin(a)) , .0215 * math.sin(a) - .004 * (math.sin(a) < 0) * abs(math.cos(a)) * (1 if math.cos(a) * s < 0 else -.6))
        v += [(g(j / n * 2 * math.pi)[0] * i / m, g(j / n * 2 * math.pi)[1] * i / m) for i in range(1, m + 1) for j in range(n)]; v = np.array(v); x = v[:, 0] + s * .0335; y_ = v[:, 1] + muiz[1] + .036; z = muiz[2] - .012 - 5.2 * x ** 2 - .05 * np.abs(v[:, 1]); k = (v[:, 1] / .022 + 1) / 2
        o = to(luoi(Tn(np.stack([x, y_, z], 1)), [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)] + [(1 + i * n + j, 1 + (i + 1) * n + j, 1 + (i + 1) * n + (j + 1) % n, 1 + i * n + (j + 1) % n) for i in range(m - 1) for j in range(n)], 'tròng'), np.array([52, 34, 26.]) * (1.35 - .8 * k)[:, None] if ct else (40, 28, 22)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .003; q.offset = 0; o = chot(o); lat(o); return o
    for s in (-1, 1):
        them(trong(12, 1, 0, s), trong(90, 12, 1, s), 'dau', 0, .08, .2, .006); tru((s * .059, muiz[1] + .046, muiz[2] - .03), (s * .079, hy - .008, hz_ + .01), .0018, (150, 128, 86), 'dau', n=4, nham=.3, kim=.8)
        P_ = diem(MON[-2][1]); P_ = np.stack([-P_[:, 0], P_[:, 2], P_[:, 1]], 1); c_ = P_.mean(0); an_ = np.arctan2(P_[:, 1] - c_[1], P_[:, 0] - c_[0]); rr_ = np.hypot(P_[:, 1] - c_[1], P_[:, 0] - c_[0]); ds = []
        for a in np.linspace(0, 2 * math.pi, 13): w_ = np.abs((an_ - a + math.pi) % (2 * math.pi) - math.pi) < .12; i_ = np.where(w_)[0][rr_[w_].argmax()]; ds.append([P_[i_][0], P_[i_][1], P_[i_][2] + .001, math.cos(a), math.sin(a), 0])
        day_(ds, .0016, (156, 134, 90), 'dau', .0014, kim=.8, nham=.3, seg=12)
    tru((-.009, muiz[1] + .045, muiz[2] - .012), (.009, muiz[1] + .045, muiz[2] - .012), .0016, (156, 134, 90), 'dau', n=4, nham=.3, kim=.8)
elif GON: pass
elif NU:  # kính râm thể thao
    kn = [kinh(14, 2, 0), kinh(90, 16, 1)]
    for o in kn: P = diem(o); P[:, 2] = (P[:, 2] - muiz[1] - .042) * .74 + muiz[1] + .036; P[:, 1] -= .004; P[:, 0] *= .92; dat(o, P)
    them(*kn, 'dau', 0, .1, .15)
    for s in (-1, 1): tru((s * .066, muiz[1] + .038, muiz[2] - .06), (s * .078, hy - .01, hz_ + .0), .0025, DEN, 'dau', n=5)
else:
    them(kinh(12, 2, 0), kinh(80, 16, 1), 'dau', 0, .12, .1)
    for s in (-1, 1): tru((s * .072, muiz[1] + .046, muiz[2] - .06), (s * .084, hy - .038, hz_ + .0), .003, DEN, 'dau', n=5)
# ---------- giày ----------
NAU = (104, 84, 58)
for s, k in (('R', -1), ('L', 1)):
    c = TIM[s + 'ft']; xo = k * .1; TR = [(.0, .052, .05, .148), (.024, .052, .053, .153), (.028, .052, .049, .147), (.055, .05, .048, .142), (.078, .036, .046, .118), (.1, .014, .044, .087), (.13, -.002, .047, .067), (.18, -.012, .053, .065), (.235, -.018, .058, .068), (.262, -.018, .056, .066)]
    if NU: TR = [(a, b, c_ * w, d_ * w) for a, b, c_, d_ in TR for w in [1 - .2 * min(1, max(0, (a - .1) / .08))]]
    def dung(n, sub, ct):
        yy = np.array([q[0] for q in TR]); t = yy if not sub else np.unique(np.concatenate([np.linspace(0, .262, sub), yy])); v, C = [], []
        for h in t:
            zz, rx, rz = [np.interp(h, yy, [q[i] for q in TR]) for i in (1, 2, 3)]
            for j in range(n):
                a = j / n * 2 * math.pi; sa, ca_ = math.sin(a), math.cos(a); e = 0; m_ = np.array(NAU, float); L = lambda q: np.sign(q) * abs(q) ** .85; bx = 1 - .12 * max(0, -sa) * (h < .08)
                if ct:
                    if h < .026: m_ = np.array([46, 42, 37.]); e = -.004 if (a * 9 / math.pi) % 1 < .35 and h < .018 else 0
                    elif sa > .72 and .085 < h < .25: m_ *= .62; e = -.002
                    elif sa > .7 and h < .06: e = .0015; m_ *= .9
                    if .028 < h < .034: m_ *= .6
                p = [c[0] + L(ca_) * (rx * bx + e) + xo * (zz + rz * sa), h, c[2] + zz + L(sa) * (rz + e)]; v.append(p); C.append(m_)
        v = np.array(v); C = np.array(C)
        if ct: h = v[:, 1]; w = (h > .03); d = v - [c[0], 0, c[2] + .02]; d[:, 1] = 0; d /= np.linalg.norm(d, axis=1, keepdims=True); v = v + d * ((np.sin(h * 330 + fbm(v * 24) * 6) * .5 * np.exp(-((h - .12) / .035) ** 2) * .0035 + fbm(v * [60, 40, 60]) * .003) * w)[:, None]; C *= (1 + fbm(v * 70) * .28)[:, None]
        m = len(t); o = to(luoi(Tn(v), [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)] + [tuple(range(n)), tuple(range((m - 1) * n, m * n))], 'giày'), np.clip(C, 0, 255)); lat(o)
        return o
    ca = dung(150, 70, 1)
    if True:  # dây giày nằm trong bản dày
        ds = [ca]
        for j in range(6):
            h = .092 + j * .028; zz = np.interp(h, [q[0] for q in TR], [q[1] + q[3] for q in TR]) + .001; a, b = np.array([c[0] - .024 + xo * zz, h, c[2] + zz - .004]), np.array([c[0] + .024 + xo * zz, h + .012, c[2] + zz - .006]); n = 10; d = (b - a) / np.linalg.norm(b - a); u = np.cross(d, [0, 1, .1]); u /= np.linalg.norm(u); w = np.cross(d, u); ds.append(to(luoi(Tn(np.array([p + (u * math.cos(g) + w * math.sin(g)) * .0032 for p in (a, b) for g in np.arange(n) / n * 2 * math.pi])), [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))], 'dây giày'), (50, 44, 34))); lat(ds[-1])
        with bpy.context.temp_override(active_object=ca, selected_editable_objects=ds): bpy.ops.object.join()
    them(dung(14, 0, 0), ca, 'giay' + s, 0, .75, 0, .012)
for o in MON:
    for q in o[:2]:
        if q.name.startswith(('khối',)): lat(q)
# ---------- trải UV, in chi tiết ----------
print('món', len(MON), 'bản dày', sum(len(o[1].data.polygons) for o in MON), 'mặt', flush=True)
CO = 1024; vl = bpy.data.materials.new('v'); vl.use_nodes = True; nt = vl.node_tree; nt.nodes.clear(); ra_ = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'mau'; nt.links.new(at.outputs['Color'], em.inputs['Color']); nt.links.new(em.outputs[0], ra_.inputs[0])
vt = bpy.data.materials.new('t'); vt.use_nodes = True; an = vt.node_tree.nodes.new('ShaderNodeTexImage'); vt.node_tree.nodes.active = an
bpy.ops.object.select_all(action='DESELECT')
COUV = ('áo', 'quần', 'mặt', 'găng', 'tay')
for th, ca, *_ in MON: ca.data.materials.clear(); ca.data.materials.append(vl); th.data.materials.clear(); th.data.materials.append(vt); th.data.uv_layers.new(name='uv') if not th.data.uv_layers else None; th.select_set(True)
bpy.context.view_layer.objects.active = MON[0][0]; bpy.ops.object.select_all(action='DESELECT'); [o[0].select_set(o[0].name.split('.')[0] not in COUV) for o in MON]; bpy.context.view_layer.objects.active = [o[0] for o in MON if o[0].select_get()][0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=.004, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT'); [o[0].select_set(True) for o in MON]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
for o in MON:  # mặt cần nét hơn, tóc thì không cần nhiều điểm ảnh
    k = {'mặt': 2.3, 'tóc': .62}.get(o[0].name.split('.')[0], 1) if NU else 1
    if k != 1: u = o[0].data.uv_layers[0].data; a = np.zeros(len(u) * 2); u.foreach_get('uv', a); u.foreach_set('uv', (a * k))
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.004, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
NHANH = os.environ.get('NHANH') or os.environ.get('CHIXUAT');  # CHIXUAT=1: chỉ xuất lại lưới, giữ ảnh đã in
sc().render.engine = 'CYCLES'; sc().cycles.device = 'CPU'; sc().render.bake.margin = 6; sc().render.threads_mode = 'FIXED'; sc().render.threads = 4; sc().world = bpy.data.worlds.new('w'); sc().world.light_settings.distance = .22
def in_(loai, mau, mua):
    im = bpy.data.images.new(loai, CO, CO, float_buffer=False, is_data=loai != 'EMIT'); im.generated_color = mau; an.image = im; sc().cycles.samples = mua; bpy.context.view_layer.update()
    for (th, ca, x, ran, nham, kim, ho), g_ in zip(MON, TAG):
        ten_ = th.name.split('.')[0]; sc().cycles.samples = 160 if mua > 1 and ten_ in ('mặt', 'tay') else mua
        if os.environ.get('THU') and ten_ not in ('mặt', 'tay', 'găng', 'áo'): continue
        bpy.ops.object.select_all(action='DESELECT'); ca.select_set(True); th.select_set(True); bpy.context.view_layer.objects.active = th
        for o, h_ in zip(MON, TAG): o[0].hide_render = o[0] is not th; o[1].hide_render = o[1] is not ca and (loai != 'AO' or (h_ != '' and h_ != g_))
        bpy.ops.object.bake(type=loai, use_selected_to_active=True, cage_extrusion=ho, max_ray_distance=ho * 2.4, use_clear=False, margin=6)
    a = np.zeros(CO * CO * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(CO, CO, 4)[::-1, :, :3].copy()
import time; t0 = time.time()
if NHANH: in_ = lambda *a: np.ones((8, 8, 3))
mau = in_('EMIT', (.5, .5, .5, 1), 1); npt = in_('NORMAL', (.5, .5, 1, 1), 1); ao_ = in_('AO', (1, 1, 1, 1), 24)[:, :, :1]; print('in xong %.0fs' % (time.time() - t0), flush=True)
if not NHANH:  # mặt trong của miệng ở lưới thưa: tô phẳng màu tối, khỏi thành vệt sáng ở khe môi
    from PIL import Image as Im_, ImageDraw
    o = [o[0] for o in MON if o[0].name.split('.')[0] == 'mặt'][0]; me = o.data; me.calc_loop_triangles(); gl = diem(o); gl = np.stack([-gl[:, 0], gl[:, 2], gl[:, 1]], 1); kL = BVHTree.FromPolygons([tuple(q) for q in gl], [tuple(q.vertices) for q in me.loop_triangles]); uv = me.uv_layers[0].data; mk = Im_.new('L', (CO, CO)); ve_ = ImageDraw.Draw(mk); nt = 0
    for t in me.loop_triangles:
        c = gl[list(t.vertices)].mean(0)
        if abs(c[0]) > .036 or abs(c[1] - ym) > .035: continue
        q = kL.ray_cast(Vector((c[0], c[1], c[2] + .3)), Vector((0, 0, -1)), .4)
        if q[0] and q[0][2] - c[2] > .0012: ve_.polygon([(uv[l].uv[0] * CO, (1 - uv[l].uv[1]) * CO) for l in t.loops], fill=255, outline=255); nt += 1
    k_ = np.asarray(mk) > 0; mau[k_] = (.36, .15, .14); npt[k_] = (.5, .5, 1); ao_[k_] = 1; print('trong miệng', nt, 'mặt', int(k_.sum()), 'điểm', flush=True)
    # loang màu ra chỗ trống quanh mỗi mảnh để khi thu nhỏ ảnh không lem nền xám vào đường nối
    co_ = np.abs(mau - .5).max(2) > .004; mau *= .3 + .7 * ao_ ** 1.1; ao_ = np.ones_like(ao_); n0 = npt.copy()
    for _ in range(40):
        tg = np.zeros((CO, CO, 6), np.float32); dm = np.zeros((CO, CO, 1), np.float32); hv = np.concatenate([mau, npt], 2) * co_[..., None]
        for tr in (0, 1):
            for d in (1, -1): tg += np.roll(hv, d, tr); dm += np.roll(co_, d, tr)[..., None]
        moi = ~co_ & (dm[..., 0] > 0); tg /= np.maximum(dm, 1); mau[moi] = tg[moi][:, :3]; npt[moi] = tg[moi][:, 3:]; co_ |= moi
from PIL import Image
if not os.environ.get('CHIXUAT'):
    m2 = np.where(mau <= .0031308, mau * 12.92, 1.055 * np.maximum(mau, 1e-6) ** (1 / 2.4) - .055) if mau.max() <= 1 and False else mau
    Image.fromarray((np.clip(m2 * (.3 + .7 * ao_ ** 1.1), 0, 1) * 255).round().astype(np.uint8)).save(f'{TX}/{ANH}.webp', quality=86, method=6); Image.fromarray((np.clip(npt, 0, 1) * 255).round().astype(np.uint8)).save(f'{TX}/{ANH}_n.webp', quality=88, method=6)
# ---------- xuất ----------
kd = KDTree(len(than)); [kd.insert(tuple(V[i]), int(i)) for i in than]; kd.balance()
def xuong(p, x):
    if x in X: return [(X[x], 1.)]
    if x and x.startswith('giay'):
        s = x[4]; a = np.clip((p[1] - TIM[s + 'ft'][1] + .02) / .07, 0, 1); b = np.clip((p[2] - TIM[s + 'ng'][2] + .03) / .05, 0, 1) * (1 - a); return [(X[s + 'ft'], 1 - a - b), (X[s + 'sn'], a), (X[s + 'ng'], b)]
    w = np.zeros(len(XUONG))
    for c, i, d in kd.find_n(tuple(p), 6): w += W[i] / (d + .006)
    w /= w.sum(); j = np.argsort(-w)[:4]; return [(int(a), w[a]) for a in j if w[a] > .015]
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
def goi_(ti):
    O, I, kho, NH = [], [], {}, []
    for k_ in sorted(range(len(MON)), key=lambda k: TAG[k]):
        th, ca, x, ran, nham, kim, ho = MON[k_]
        if not NH or NH[-1][0] != TAG[k_]: NH.append([TAG[k_], len(I), 0])
        me = th.data; n0 = len(me.polygons)
        if ti < 1:
            if max(th.dimensions) < .1: continue
            q = th.modifiers.new('d', 'DECIMATE'); q.ratio = max(ti, min(1, 14 / max(1, n0))); me = bpy.data.meshes.new_from_object(th.evaluated_get(bpy.context.evaluated_depsgraph_get())); th.modifiers.clear()
        me.calc_loop_triangles(); uv = me.uv_layers[0].data; cn = me.corner_normals
        ten_ = th.name.split('.')[0]
        for t in me.loop_triangles:
            keo = {}
            if GON and ten_ == 'áo':  # vải thừa trồi trong cổ áo (bị bóng tối của viền cổ in vào): kéo về nằm dưới viền, lấy màu vải ngay bên dưới
                for l in t.loops:
                    a_ = T(me.vertices[me.loops[l].vertex_index].co); g_ = math.atan2(a_[2] - tam_co[2], a_[0] - tam_co[0]); w_ = np.abs((CO_G - g_ + math.pi) % (2 * math.pi) - math.pi); b_ = np.argsort(w_)[:2]; w_ = 1 / (w_[b_] + 1e-4); w_ /= w_.sum(); y_ = (CO_V[b_, 1] * w_).sum(); r_ = (CO_R[b_] * w_).sum()
                    if a_[1] > y_ - .03 and math.hypot(a_[0] - tam_co[0], a_[2] - tam_co[2]) < r_ + .004: keo[l] = Vector((-(tam_co[0] + math.cos(g_) * r_), tam_co[2] + math.sin(g_) * r_, y_ - .003))
                if len(keo) == 3: continue
                con = [l for l in t.loops if l not in keo]; keo = {l: (q, min(con, key=lambda m: (me.vertices[me.loops[m].vertex_index].co - me.vertices[me.loops[l].vertex_index].co).length)) for l, q in keo.items()}
            for l in t.loops:
                p = me.vertices[me.loops[l].vertex_index].co; n = cn[l].vector
                if ten_ == 'mặt':  # khe môi: pháp tuyến hướng ra trước, khỏi lóe sáng
                    a_ = T(p); f_ = (1 - abs(a_[1] - ym) / .006) * 2 if abs(a_[0]) < .03 and a_[2] > muiz[2] - .06 else 0
                    if f_ > 0: n = (Vector(n) * max(.25, 1 - f_) + Vector((0, 1, 0)) * min(1, f_)).normalized()
                if l in keo: p, l = keo[l]
                u = uv[l].uv; k = (k_, *[round(a, 4) for a in p], *[round(a, 1) for a in n], round(u[0], 4), round(u[1], 4))
                if k not in kho: kho[k] = len(O); O.append((T(p), T(n), tuple(u), k_))
                I.append(kho[k]); NH[-1][2] += 1
    p = np.array([o[0] for o in O]); s = float(np.abs(p).max()) / 32767; si = np.zeros((len(O), 4), np.uint8); sw = np.zeros((len(O), 4), np.uint8)
    for a, o in enumerate(O):
        ds = xuong(o[0], MON[o[3]][2]); t = sum(w for _, w in ds); q = [round(w / t * 255) for _, w in ds]; q[int(np.argmax(q))] += 255 - sum(q)
        for b, ((j, _), w) in enumerate(zip(ds, q)): si[a, b] = j; sw[a, b] = w
    print('LÍNH', len(O), 'đỉnh', len(I) // 3, 'tam giác', flush=True)
    return {'nh': NH, 's': s, 'n': len(O), 'p': b64((p / s).round().astype(np.int16)), 'm': b64((np.array([o[1] for o in O]) * 127).round().astype(np.int8)), 'i': b64(np.array(I, np.uint16)), 'u': b64((np.clip([o[2] for o in O], 0, 1) * np.array(65535.)).round().astype(np.uint16)), 'v': b64(np.array([[MON[o[3]][3] * 255, MON[o[3]][4] * 255, MON[o[3]][5] * 255, 255] for o in O]).round().astype(np.uint8)), 'si': b64(si), 'sw': b64(sw)}
ra = json.load(open(RA)) if os.path.exists(RA) else {}
ra['nguoi'] = goi_(1); ra['nhe'] = goi_(.24); ra['xuong'] = XUONG; ra['tim'] = {k: [round(float(a), 4) for a in v] for k, v in TIM.items()}; ra['tay'] = {k: [round(float(a), 4) for a in v] for k, v in TAY.items()}; ra['cao'] = 1.76
for k, Q in (('ngon', NGON), ('doc', DOC)): ra[k] = {s: [round(float(a), 4) for a in v / np.linalg.norm(v)] for s, v in Q.items()}
json.dump(ra, open(RA, 'w')); print(os.path.getsize(RA) // 1024, 'KB', os.path.getsize(f'{TX}/{ANH}.webp') // 1024, os.path.getsize(f'{TX}/{ANH}_n.webp') // 1024)
if TH:
    s = sc(); s.cycles.samples = 14; s.render.resolution_x, s.render.resolution_y = 620, 900; s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (.6, .72, .9, 1); b = vl.node_tree.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = .8; vl.node_tree.links.new(at.outputs['Color'], b.inputs['Base Color']); vl.node_tree.links.new(b.outputs[0], ra_.inputs[0]); l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); s.collection.objects.link(l); l.data.energy = 3.2; l.rotation_euler = (.7, .5, .3)
    for o, g_ in zip(MON, TAG): o[0].hide_render = True; o[1].hide_render = g_[:1] == 't' and g_ != os.environ.get('TOC_', 't0') or g_ == 'g' and NU and not os.environ.get('CO_GIAP')
    for i, (k, g, R) in enumerate((((.7, 1, .15), (0, 0, .92), 3.1), ((-.6, -1, .2), (0, 0, .92), 3.1), ((-.2, 1, .03), (0, 0, 1.58), .62), ((.5, -1, .3), (0, 0, 1.25), 1.5))): c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); g = Vector(g); c.location = g + Vector(k).normalized() * R; c.rotation_euler = (g - c.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = c; s.render.filepath = f'{TH}/n{i}.png'; bpy.ops.render.render(write_still=True)
