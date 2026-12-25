import cv2, numpy as np
def cut(f, hard=False):  # tách người khỏi nền xám
    a = cv2.imread(f); h, w = a.shape[:2]; s = 4; sm = cv2.resize(a, (w // s, h // s), interpolation=cv2.INTER_AREA).astype(np.float32); H, Wd = sm.shape[:2]; yy, xx = np.mgrid[0:H, 0:Wd]; u, v = xx / Wd - .5, yy / H - .5
    B = np.stack([u ** i * v ** j for i in range(5) for j in range(6 - i)], -1); m = (np.abs(u) > .4) | (v < -.465); lab = cv2.cvtColor(sm.astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
    for _ in range(8):
        k = np.linalg.lstsq(B[m], lab[m], rcond=None)[0]; e = lab - B @ k; d = np.sqrt((e[..., 0] * .6) ** 2 + (e[..., 1] * 2.2) ** 2 + (e[..., 2] * 2.2) ** 2); m = (d < 7) & ((np.abs(u) > .17) | (v < -.4) | (v > .1) & (np.abs(u) < .03) | m)
    gm = np.where(d > 26, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8); gm[d > 60] = cv2.GC_FGD; gm[d < 5] = cv2.GC_BGD; gm[(np.abs(u) > .4)] = 0; gm[v < -.465] = 0; gm[v > .474] = 0
    cv2.grabCut(cv2.resize(a, (Wd, H), interpolation=cv2.INTER_AREA), gm, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); mk = ((gm & 1) > 0).astype(np.uint8)
    if hard: mk = cv2.morphologyEx(((d > 13) & (np.abs(u) < .4) & (np.abs(v) < .47)).astype(np.uint8) | (mk & (d > 9)), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    mk = cv2.morphologyEx(mk, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, lb, st, _ = cv2.connectedComponentsWithStats(mk); mk = (lb == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    inv = 1 - mk; n, lb, st, _ = cv2.connectedComponentsWithStats(inv)
    for i in range(1, n):
        if st[i, 4] < 60: mk[lb == i] = 1
    return a, (cv2.GaussianBlur(cv2.resize(mk * 255, (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), 3) > 127).astype(np.uint8)
