# Dựng dữ liệu bản đồ Bến Ninh Kiều cho game từ OpenStreetMap (© những người đóng góp OpenStreetMap, giấy phép ODbL).
# Dùng: python ninhkieu.py nk.osm tank/assets/ban/ninhkieu.json   (nk.osm tải từ api.openstreetmap.org, bbox 105.782,10.028,105.794,10.040)
# Đường, sông, công viên, hồ và công trình là dữ liệu thật; nhà phố dọc đường được lấp thêm vì OSM chưa vẽ hết.
import sys, json, math, random, xml.etree.ElementTree as E
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, linemerge
from shapely import affinity, STRtree
R = random.Random(33); LA, LO = 10.03352, 105.7878; W = 240; r = E.parse(sys.argv[1]).getroot()
tg = lambda e: {t.get('k'): t.get('v') for t in e.findall('tag')}
P = lambda a, b: ((b - LO) * 111320 * math.cos(math.radians(LA)), -(a - LA) * 110574)
N = {n.get('id'): P(float(n.get('lat')), float(n.get('lon'))) for n in r.findall('node')}; Wy = {}
for w in r.findall('way'):
    p = [N[x.get('ref')] for x in w.findall('nd') if x.get('ref') in N]
    if len(p) > 1: Wy[w.get('id')] = (tg(w), p)
bien = box(-W, -W, W, W); xa = box(-700, -700, 900, 700); G = lambda p: Polygon(p).buffer(0)
nuoc = [G(p) for t, p in Wy.values() if t.get('natural') == 'water' and len(p) > 3]
for rel in r.findall('relation'):
    if tg(rel).get('natural') == 'water': # sông Hậu: ghép các đoạn bờ ngoài
        ls = [LineString(Wy[m.get('ref')][1]) for m in rel.findall('member') if m.get('ref') in Wy and m.get('role') == 'outer']
        g = linemerge(ls) if ls else None
        for l in ([] if g is None else getattr(g, 'geoms', [g])): 
            if l.is_ring: nuoc.append(G(l.coords))
nuoc = unary_union(nuoc).intersection(xa); vien = unary_union([G(p) for t, p in Wy.values() if t.get('leisure') == 'park' and len(p) > 3])
RONG = {'primary': 11, 'tertiary': 11, 'residential': 9, 'service': 5.5, 'unclassified': 6}; duong = [(t['highway'], LineString(p), t.get('name', '')) for t, p in Wy.values() if t.get('highway') in RONG and t.get('bridge') != 'yes']
Mat = unary_union([l.buffer(RONG[k] / 2, cap_style=2 if k == 'service' else 1) for k, l, _ in duong]); dai = Mat.buffer(1.2)
san = unary_union([Point(0, s * 188).buffer(24) for s in (-1, 1)]); nha = []; ngoai = []
def chu_nhat(cx, cz, w, d, a): return affinity.translate(affinity.rotate(box(-w, -d, w, d), a, (0, 0), use_radians=True), cx, cz)
def them(cx, cz, w, d, a, t, k, xa_=False): (ngoai if xa_ else nha).append([round(cx, 1), round(cz, 1), round(w, 2), round(d, 2), round(-a, 3), t, k])
osm = 0; da = []
for t, p in Wy.values():
    if 'building' not in t or len(p) < 4: continue
    g = G(p); c = g.centroid
    if g.area < 25: continue
    m = list(g.minimum_rotated_rectangle.exterior.coords)[:4]; e1, e2 = [(m[i + 1][0] - m[i][0], m[i + 1][1] - m[i][1]) for i in (0, 1)]; L1, L2 = math.hypot(*e1), math.hypot(*e2); a = math.atan2(e1[1], e1[0]); n1, n2 = max(1, round(L1 / 13)), max(1, round(L2 / 13)); tang = int(float(t.get('building:levels', 0))) or (5 if g.area > 4000 else 4 if g.area > 1100 else 3 if g.area > 350 else 2); trong = abs(c.x) < W - 6 and abs(c.y) < W - 6; co = 0
    if not trong and max(abs(c.x), abs(c.y)) < W + 14: continue
    for i in range(n1):
        for j in range(n2):
            u, v = (i + .5) / n1, (j + .5) / n2; x = m[0][0] + e1[0] * u + e2[0] * v; z = m[0][1] + e1[1] * u + e2[1] * v; q = chu_nhat(x, z, L1 / n1 / 2, L2 / n2 / 2, a)
            if q.intersection(g).area < q.area * .5 or q.intersection(san).area > 1 or q.intersection(Mat).area > q.area * .12 or (trong and max(abs(x), abs(z)) > W - 4): continue
            cho = 'cho' if t.get('name') in ('Chợ Cần Thơ', 'Chợ Cổ Bến Phà') else 'cq'; them(x, z, L1 / n1 / 2, L2 / n2 / 2, a, 1 if cho == 'cho' else tang, cho, not trong); da.append(q); co = 1
    osm += co and trong
# nhà ống dọc hai bên đường
for k, l, _ in sorted(duong, key=lambda x: -RONG[x[0]]):
    if k in ('service',): continue
    s = 2.0
    while s < l.length - 2:
        w = R.choice([5, 5.5, 5.5, 6]); a0, a1 = l.interpolate(s), l.interpolate(min(l.length, s + .5)); h = math.atan2(a1.y - a0.y, a1.x - a0.x); s += w * 2 + .15
        for ben in (-1, 1):
            d = R.choice([6.5, 7, 7.5]); o = RONG[k] / 2 + 3.6 + d; x, z = a0.x - math.sin(h) * o * ben, a0.y + math.cos(h) * o * ben; q = chu_nhat(x, z, w, d, h); trong = max(abs(x), abs(z)) < W - 9
            if not trong and max(abs(x), abs(z)) < W + 12 or max(abs(x), abs(z)) > 520: continue
            if q.intersects(dai) or q.intersects(vien) or q.intersects(nuoc) or q.intersects(san) or R.random() < .07: continue
            if any(True for b in da if abs(b.centroid.x - x) < 26 and abs(b.centroid.y - z) < 26 and b.intersection(q).area > 1.2): continue
            t = R.choices([2, 3, 4, 5], [3, 5, 4, 1])[0]; a = h if ben < 0 else h + math.pi; them(x, z, w, d, a, t, 'pho', not trong); da.append(q)
def vong(g, n=.4): return [[[round(x, 1), round(y, 1)] for x, y in q.exterior.simplify(n).coords] for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and q.area > 20]
D = {'nguon': '© OpenStreetMap contributors, ODbL', 'duong': [[RONG[k], [[round(x, 1), round(y, 1)] for x, y in l.simplify(.3).coords], k[0], n] for k, l, n in duong if l.intersects(box(-300, -300, 300, 300))], 'nuoc': vong(nuoc, 1), 'vien': vong(vien.intersection(box(-300, -300, 300, 300))), 'nha': nha, 'ngoai': ngoai}
json.dump(D, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':')); print('công trình thật:', osm, 'khối:', len(nha), 'ngoài:', len(ngoai), 'phố:', sum(n[6] == 'pho' for n in nha), len(json.dumps(D)) // 1024, 'KB')
