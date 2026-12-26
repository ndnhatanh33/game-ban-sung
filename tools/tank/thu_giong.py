# Lời tổ lái cho Đại chiến Tank: Supertonic 3 (MIT) đọc, WORLD (pyworld) đổi sang giọng hét, máy nhận dạng tiếng Việt chấm độ rõ.
# Dùng: python thu_giong.py <cau.json> <thư mục tạm> <phần i> <tổng>   rồi   python thu_giong.py --goi <cau.json> <thư mục tạm> <tank/assets/giong/lai.json>
# Cần lib.py của tools/giong, chạy trong thư mục có model (dl/). cau.json: [[khoá, vai, câu], ...]
import sys, json, os, base64, subprocess, warnings, numpy as np
from scipy.signal import butter, sosfilt, lfilter
warnings.filterwarnings('ignore')
# giọng, tốc độ, nâng cao độ (nửa cung), kéo khẩu độ miệng (formant), độ khàn
VAI = {'truong': (8, 1.32, 4.6, 1.05, 1.), 'phao': (6, 1.42, 5.4, 1.08, .8), 'lai': (7, 1.38, 5., 1.06, .9), 'dai': (9, 1.3, 4., 1.04, .9)}
L = json.load(open(sys.argv[2 if sys.argv[1] == '--goi' else 1]))
if sys.argv[1] == '--goi':
    T, O = sys.argv[3], sys.argv[4]; g = {}
    for k, v, c in L: subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{T}/{k}.wav', '-ac', '1', '-ar', '24000', '-b:a', '40k', '-map_metadata', '-1', f'{T}/{k}.mp3'], check=True); g[k] = base64.b64encode(open(f'{T}/{k}.mp3', 'rb').read()).decode()
    json.dump(g, open(O, 'w')); s = [json.load(open(f'{T}/{k}.txt')) for k, _, _ in L]; print(len(g), 'câu', os.path.getsize(O) // 1024, 'KB; sai lớn nhất', max(s), 'câu sai trên 10%:', [(L[i][2], e) for i, e in enumerate(s) if e > .1]); sys.exit()
from lib import tts, noi, asr, nghe, cer; import soxr, soundfile as sf, pyworld as pw
T, i, n = sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); t, a = tts(1), asr(); bang = lambda x, r, p, q, m=2: sosfilt(butter(m, [p, q], 'band', fs=r, output='sos'), x)
def het(x, r, nang, fm, khan, seed):
    x = x.astype(np.float64); f, tt = pw.harvest(x, r, f0_floor=70, f0_ceil=420); sp = pw.cheaptrick(x, f, tt, r); ap = pw.d4c(x, f, tt, r); g = np.random.default_rng(seed); v = f > 0; lf = np.log(np.where(v, f, 1)); m = lf[v].mean(); N = len(f); k = np.linspace(0, 1, N)
    cung = nang / 12 * np.log(2) + .10 * np.sin(k * np.pi) ; run = np.convolve(g.standard_normal(N + 8), np.ones(4) / 4, 'same')[4:4 + N] * .022 * khan; f2 = np.where(v, np.exp(m + (lf - m) * 1.28 + cung + run), 0)  # cao vọt, nhấn mạnh hơn, giữ nguyên hình dấu thanh
    fq = np.linspace(0, r / 2, sp.shape[1]); d = np.interp(fq / fm, fq, np.arange(len(fq))); i0 = d.astype(int); w = d - i0; i1 = np.minimum(i0 + 1, len(fq) - 1); sp = sp[:, i0] * (1 - w) + sp[:, i1] * w
    db = 9 * np.exp(-(np.log2(np.maximum(fq, 50) / 2700) / 1.0) ** 2) + 4 * np.exp(-(np.log2(np.maximum(fq, 50) / 1000) / .7) ** 2) - 7 * np.clip((260 - fq) / 260, 0, 1); sp = sp * 10 ** (db / 10)  # gằn: dồn năng lượng lên 1–4 kHz
    ap = np.clip(ap + .16 * khan * np.clip((fq - 900) / 3500, 0, 1), 0, 1); y = pw.synthesize(np.ascontiguousarray(f2), np.ascontiguousarray(sp), np.ascontiguousarray(ap), r); y = y[:len(x)]
    p = np.cumsum(np.interp(np.arange(len(y)) / r, tt, f2)) / r; y *= 1 + .30 * khan * np.sin(np.pi * p) * np.interp(np.arange(len(y)) / r, tt, v.astype(float))  # khàn: rung ở nửa tần số thanh
    e = np.sqrt(sosfilt(butter(1, 9, fs=r, output='sos'), y * y).clip(1e-9)); return y / (e + .12 * e.max()) ** .55  # nén: hét thì âm nào cũng to
for k, v, c in L[i::n]:
    if os.path.exists(f'{T}/{k}.txt'): continue
    sid, sp, nang, fm, kh = VAI[v]; ds = []
    for j in range(7):
        x, r = noi(t, c, sid, sp * (1 + [0, .05, -.05, .09, -.1, -.14, -.18][j]), 12); q = np.where(np.abs(x) > .015)[0]; x = x[max(0, q[0] - 300):q[-1] + 1800]; y = het(x, r, nang - (j > 3) * 1.2, fm, kh * (.6 if j > 3 else 1), j); y /= np.abs(y).max(); ds.append((cer(c, nghe(a, y * .7, r)), j, y, r))
        if min(d[0] for d in ds) < .02: break
    e, _, y, r = min(ds, key=lambda d: d[:2]); y = np.tanh(y * 2.9); d = int(.021 * r); b = np.zeros(d + 1); b[0] = 1; b[d] = -.32; y = lfilter([1], b, y)  # vỡ tiếng và vang trong khoang thép
    y = bang(y, r, 300 if v != 'dai' else 480, 5200 if v != 'dai' else 3300, 2); g = np.random.default_rng(len(c)); y = np.tanh(y / np.sqrt((y**2).mean()) * .33) * .8 + g.standard_normal(len(y)) * (.004 if v != 'dai' else .012); b = int(.045 * r); y = np.concatenate([g.standard_normal(b) * .05 * np.hanning(b), y, g.standard_normal(b) * .06 * np.hanning(b)]); sf.write(f'{T}/{k}.wav', np.clip(y, -.96, .96).astype('float32'), r); json.dump(round(e, 3), open(f'{T}/{k}.txt', 'w'))
print('xong', i)
