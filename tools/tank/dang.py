"""Dáng đi, chạy, khom của lính lấy từ người thật: kho CMU Graphics Lab Motion Capture (mocap.cs.cmu.edu, dùng tự do), bản BVH của Bruce Hahne.
Dùng: python dang.py <cmu-mocap/data> <tank/assets/dang.json>. Mỗi dáng cắt đúng một vòng bước, nối liền, phase 0 là lúc bàn chân phải chạm đất."""
import sys, json, base64, numpy as np
D, RA = sys.argv[1], sys.argv[2]; N = 32
def rot(ax, a):
    c, s, o, z = np.cos(a), np.sin(a), np.ones_like(a), np.zeros_like(a); M = {'X': [o, z, z, z, c, -s, z, s, c], 'Y': [c, z, s, z, o, z, -s, z, c], 'Z': [c, -s, z, s, c, z, z, z, o]}[ax]; return np.stack(M, -1).reshape(a.shape + (3, 3))
def doc(p):
    L = open(p, errors='ignore').read().split('MOTION'); st, J = [], []
    for l in L[0].splitlines():
        w = l.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT'): J.append({'n': w[1], 'c': st[-1] if st else -1}); cur = len(J) - 1
        elif w[0] == 'End': cur = None
        elif w[0] == '{': st.append(cur)
        elif w[0] == '}': st.pop()
        elif w[0] == 'OFFSET' and st[-1] is not None: J[st[-1]]['o'] = np.array([float(x) for x in w[1:4]])
        elif w[0] == 'CHANNELS': J[st[-1]]['ch'] = w[2:]
    m = L[1].strip().splitlines(); dt = float(m[1].split()[-1]); X = np.array([[float(q) for q in x.split()] for x in m[2:] if x.strip()]); R, P, k = {}, {}, 0
    for j in J:
        r = np.tile(np.eye(3), (len(X), 1, 1)); o = np.tile(j['o'], (len(X), 1))
        for c in j['ch']:
            if 'pos' in c: o[:, 'XYZ'.index(c[0])] = X[:, k]
            else: r = r @ rot(c[0], np.radians(X[:, k]))
            k += 1
        if j['c'] >= 0: q = J[j['c']]['n']; R[j['n']] = R[q] @ r; P[j['n']] = P[q] + np.einsum('nij,nj->ni', R[q], o)
        else: R[j['n']], P[j['n']] = r, o
    return R, P, dt
def tich(M):  # ma trận -> quaternion (x, y, z, w), giữ liền dấu
    K = np.zeros((len(M), 4, 4)); m = M
    for i, a in enumerate(m):
        t = np.trace(a); K[i] = [[2 * a[0, 0] - t, a[0, 1] + a[1, 0], a[0, 2] + a[2, 0], a[2, 1] - a[1, 2]], [0, 2 * a[1, 1] - t, a[1, 2] + a[2, 1], a[0, 2] - a[2, 0]], [0, 0, 2 * a[2, 2] - t, a[1, 0] - a[0, 1]], [0, 0, 0, t]]; K[i] = np.triu(K[i]) + np.triu(K[i], 1).T
    q = np.linalg.eigh(K)[1][:, :, -1]; q[q[:, 3] < 0] *= -1
    for i in range(1, len(q)):
        if q[i] @ q[i - 1] < 0: q[i] *= -1
    return q
CHAN = .84; muot = lambda v, w: np.stack([np.convolve(np.pad(v[:, i], w // 2, 'edge'), np.ones(w) / w, 'valid')[:len(v)] for i in range(v.shape[1])], 1)
VONG = {'di': (.9, 1.3), 'chay': (.6, .95), 'phong': (.55, .9), 'lui': (1, 1.9), 'trai': (.7, 2.4), 'phai': (.7, 2.4), 'khom': (.9, 1.6), 'khomlui': (.9, 1.7)}
# tên: (đoạn, góc di chuyển so với hướng người, tốc độ tối thiểu)
DS = {'di': ('002/02_01', 0, .9), 'chay': ('016/16_35', 0, 2.3), 'phong': ('016/16_45', 0, 3.4), 'lui': ('136/136_25', 180, .45), 'trai': ('113/113_18', 90, .25), 'phai': ('113/113_18', -90, .25), 'khom': ('136/136_10', 0, .7), 'khomlui': ('136/136_11', 180, .6)}
KQ = {}
for ten, (f, huong, vmin) in DS.items():
    R, P, dt = doc(f'{D}/{f}.bvh'); K = CHAN / (np.linalg.norm(P['LeftLeg'][0] - P['LeftUpLeg'][0]) + np.linalg.norm(P['LeftFoot'][0] - P['LeftLeg'][0])); P = {k: v * K for k, v in P.items()}; n = len(P['Hips'])
    ben = P['LeftUpLeg'] - P['RightUpLeg']; yaw = np.unwrap(np.arctan2(-ben[:, 2], ben[:, 0])); H = P['Hips']; best = None
    san = min(np.percentile(P['LeftToeBase'][:, 1], 2), np.percentile(P['RightToeBase'][:, 1], 2))
    vm = muot(np.gradient(H, axis=0) / dt, int(.35 / dt) | 1); di = np.arctan2(vm[:, 0], vm[:, 2]); sp = np.hypot(vm[:, 0], vm[:, 2]); lech = np.degrees((di - yaw - np.radians(huong) + np.pi) % (2 * np.pi) - np.pi); du = np.stack([np.sin(di), np.cos(di)], 1); s = ((P['RightFoot'] - P['LeftFoot'])[:, [0, 2]] * du).sum(1)
    G = np.concatenate([Rk.reshape(n, 9) for Rk in (R[k] for k in ('Hips', 'Spine1', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot'))] + [H[:, 1:2] * 2, sp[:, None] * .7], 1); G = np.concatenate([G, np.gradient(G, axis=0) / dt * .06], 1); ok = (sp > vmin) & (np.abs(lech) < 55); dem = np.concatenate([[0], np.cumsum(~ok)]); lo, hi = VONG[ten]
    for a in range(0, n - int(lo / dt), 2):
        b = np.arange(a + int(lo / dt), min(n - 1, a + int(hi / dt)))
        b = b[dem[b] == dem[a]]
        if not len(b): continue
        e = np.linalg.norm(G[b] - G[a], axis=1); i = e.argmin(); c = b[i]; d = e[i] + 2.5 * abs(np.radians(lech[a:c].mean())) + 1.2 * sp[a:c].std()
        if best is None or d < best[0]: best = (d, a, c)
    if best is None: print(ten, 'KHÔNG tìm được vòng', round(float(sp.max()), 2)); continue
    d, a, b = best; kh = H[b] - H[a]; hd = np.arctan2(kh[0], kh[2]) - np.radians(huong); X = rot('Y', np.array(-hd)); I = np.linspace(a, b, N + 1); T = (b - a) * dt; dai = np.hypot(kh[0], kh[2])
    lay = lambda v: np.stack([np.interp(I, np.arange(n), v[:, i]) for i in range(v.shape[1])], 1); vong = lambda v: (v - np.linspace(0, 1, N + 1)[:, None] * (v[-1] - v[0]))[:N]
    goc0 = H[a] + (I[:, None] - a) / (b - a) * kh; goc0[:, 1] = san; P2 = {k: (lay(v) - goc0) @ X.T for k, v in P.items()}; o = {}
    def qn(k, sua=None):
        i = np.round(I).astype(int); M = X @ R[k][i]
        if sua is not None: M = M @ sua
        q = tich(M); q = vong(q) if q[0] @ q[-1] > 0 else q[:N]; return q / np.linalg.norm(q, axis=1, keepdims=True)
    o['hong'] = vong(P2['Hips']); tam = o['hong'].mean(0); o['hong'][:, 0] -= tam[0]; o['hong'][:, 2] -= tam[2]
    for k, m in (('hips', 'Hips'), ('bung', 'Spine'), ('nguc', 'Spine1'), ('dau', 'Head'), ('Rvai', 'RightShoulder'), ('Lvai', 'LeftShoulder')): o[k] = qn(m)
    for c, C in (('R', 'Right'), ('L', 'Left')):
        an = vong(P2[C + 'Foot']); an[:, [0, 2]] -= tam[[0, 2]]; o[c + 'co'] = an; g = vong(P2[C + 'Leg']); g[:, [0, 2]] -= tam[[0, 2]]; h = vong(P2[C + 'UpLeg']); h[:, [0, 2]] -= tam[[0, 2]]
        t = an - h; t /= np.linalg.norm(t, axis=1, keepdims=True); cu = g - h; cu -= (cu * t).sum(1, keepdims=True) * t; o[c + 'goi'] = cu / np.maximum(np.linalg.norm(cu, axis=1, keepdims=True), 1e-6)
        # bàn chân phẳng khi đang trụ: lấy lúc cổ chân thấp và chậm nhất so với đất làm mốc
        i = np.round(I).astype(int)[:N]; ve = np.linalg.norm(np.gradient(P[C + 'Foot'], axis=0)[i], axis=1); m = i[np.argsort(ve)[:5]]; F = X @ R[C + 'Foot']; mu = F[m].mean(0); u, _, vt = np.linalg.svd(mu); mu = u @ vt; z = mu @ np.array([0, 0, 1.]); ya = np.arctan2((X @ R[C + 'Foot'][m].mean(0))[0, 2], (X @ R[C + 'Foot'][m].mean(0))[2, 2]); o[c + 'ban'] = qn(C + 'Foot', mu.T @ rot('Y', np.array(ya)))
        o[c + 'co'][:, 1] += .098 - np.interp(np.round(I)[:N][np.argsort(ve)[:5]], np.arange(n), P[C + 'Foot'][:, 1]).mean() + san
    # xoay vòng cho phase 0 đúng lúc chân phải vươn xa nhất
    k0 = int(((o['Rco'] - o['Lco'])[:, [0, 2]] @ [np.sin(np.radians(huong)), np.cos(np.radians(huong))]).argmax()); o = {k: np.roll(v, -k0, 0) for k, v in o.items()}
    lch = lambda k: np.abs(np.diff(np.vstack([o[k], o[k][:1]]), axis=0)).max(); print(f"{ten:8s} vòng {T:.2f}s dài {dai:.2f}m tốc độ {dai / T:.2f} hông {o['hong'][:, 1].mean():.2f} cổ chân {o['Rco'][:, 1].min():.2f}..{o['Rco'][:, 1].max():.2f} ngang R{o['Rco'][:, 0].mean():.2f} L{o['Lco'][:, 0].mean():.2f} giật {lch('hips'):.2f} {lch('Rco'):.2f} sai {d:.1f}")
    M = np.concatenate([o[k] for k in ('hong', 'hips', 'bung', 'nguc', 'dau', 'Rvai', 'Lvai', 'Rco', 'Rgoi', 'Rban', 'Lco', 'Lgoi', 'Lban')], 1); KQ[ten] = {'dai': round(float(dai), 3), 'v': round(float(dai / T), 2), 'd': base64.b64encode((np.clip(M / 1.4, -1, 1) * 32767).round().astype(np.int16).tobytes()).decode()}
KQ['cot'] = int(M.shape[1]); KQ['n'] = N; json.dump(KQ, open(RA, 'w')); print(M.shape, len(json.dumps(KQ)) // 1024, 'KB')
