# Thu lời tổ lái cho game tank bằng Supertonic 3 (MIT) chạy trên máy, chấm độ rõ bằng máy nhận dạng tiếng Việt.
# Dùng: python thu_giong.py <cau.json> <thư mục tạm> <phần i> <tổng>   rồi   python thu_giong.py --goi <cau.json> <thư mục tạm> <tank/assets/giong/lai.json>
# Cần lib.py của tools/giong, chạy trong thư mục có model (dl/). cau.json: [[khoá, vai, câu], ...]
import sys, json, os, base64, subprocess, numpy as np
from scipy.signal import butter, sosfilt
VAI = {'truong': (8, 1.24, -1.2), 'phao': (6, 1.32, .5), 'lai': (7, 1.28, 0), 'dai': (9, 1.2, -.6)}
L = json.load(open(sys.argv[2 if sys.argv[1] == '--goi' else 1]))
if sys.argv[1] == '--goi':
    T, O = sys.argv[3], sys.argv[4]; g = {}
    for k, v, c in L: subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{T}/{k}.wav', '-ac', '1', '-ar', '24000', '-b:a', '40k', '-map_metadata', '-1', f'{T}/{k}.mp3'], check=True); g[k] = base64.b64encode(open(f'{T}/{k}.mp3', 'rb').read()).decode()
    json.dump(g, open(O, 'w')); s = [json.load(open(f'{T}/{k}.txt')) for k, _, _ in L]; print(len(g), 'câu', os.path.getsize(O) // 1024, 'KB; sai lớn nhất', max(s), 'câu sai trên 10%:', [L[i][2] for i, e in enumerate(s) if e > .1]); sys.exit()
from lib import tts, noi, asr, nghe, cer; import soxr, soundfile as sf
T, i, n = sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); t, a = tts(1), asr(); bang = lambda x, r, p, q, m=2: sosfilt(butter(m, [p, q], 'band', fs=r, output='sos'), x)
for k, v, c in L[i::n]:
    if os.path.exists(f'{T}/{k}.txt'): continue
    sid, sp, nang = VAI[v]; q = 2**((nang + .6) / 12); ds = []
    for j in range(6):
        x, r = noi(t, c, sid, sp * 1.05 / q * (1 + [0, .04, -.03, .07, -.07, -.12][j]), 12); ds.append((cer(c, nghe(a, x, r)), j, x, r))
        if j >= 1 and min(d[0] for d in ds) < .02: break
    e, _, x, r = min(ds, key=lambda d: d[:2]); y = soxr.resample(x, r * q, r); h = np.where(np.abs(y) > .015)[0]; y = y[max(0, h[0] - 400):h[-1] + 2600]
    y = y + .6 * bang(y, r, 1800, 4200, 1); y = np.tanh(y / np.abs(y).max() * 2.1); y = bang(y, r, 260 if v != 'dai' else 420, 4200 if v != 'dai' else 3000, 2)  # ép tiếng và lọc như nghe qua mũ liên lạc
    g = np.random.default_rng(len(c)); y = y / np.sqrt((y**2).mean()) * .16 + g.standard_normal(len(y)) * (.0045 if v != 'dai' else .009); b = int(.05 * r); y = np.concatenate([g.standard_normal(b) * .03 * np.hanning(b), y, g.standard_normal(b) * .035 * np.hanning(b)]); sf.write(f'{T}/{k}.wav', np.clip(y, -.95, .95).astype('float32'), r); json.dump(round(e, 3), open(f'{T}/{k}.txt', 'w'))
print('xong', i)
