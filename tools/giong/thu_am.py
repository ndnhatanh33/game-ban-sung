# Thu lời thoại bằng Supertonic 3 (MIT) chạy trên máy, chấm độ rõ bằng máy nhận dạng tiếng Việt, hoà âm rồi đóng gói mp3.
# Dùng: python thu_am.py <loi.json> <thư mục tạm> <phần i> <tổng số phần>      rồi: python thu_am.py --goi <loi.json> <thư mục tạm> <assets/giong>
# Cần lib.py (nạp model), numpy, scipy, soxr, soundfile, ffmpeg.
import sys, json, os, hashlib, base64, subprocess, numpy as np
from scipy.signal import butter, sosfilt
# vai: [giọng, tốc độ, nâng/hạ cao độ (nửa cung, đổi cả màu giọng), hiệu ứng]
VAI = {'nam': (8, 1.24, -.4, ''), 'han': (3, 1.26, 0, ''), 'khoa': (6, 1.28, -.6, ''), 'minh': (7, 1.22, 0, ''), 'ba': (9, 1.14, -1.2, 'dam'), '': (4, 1.1, -1, ''), 'loa': (0, .9, 0, 'loa'),
       'sau': (2, .98, -2.6, 'ky'), 'vy': (1, 1.12, 3.2, 'ky'), 'loc': (5, 1.05, -1.2, 'ky'), 'bay': (6, 1.1, 1.4, 'ky'), 'la': (4, 1.0, .5, 'ky'), 'hd': (3, 1.02, 2.6, 'dam'),
       'bahoa': (2, 1.08, -1.5, ''), 'tuan': (6, 1.18, .6, ''), 'be': (1, 1.12, 3.2, ''), 'bep': (5, 1.14, 0, ''), 'phuoc': (9, 1.08, -.5, ''), 'lan': (1, 1.2, .4, 'dam'), 'tam': (5, 1.16, -1.3, 'dam'), 'co': (2, 1.08, .6, '')}
# sắc thái: [hệ số tốc độ, thẻ mở đầu, nâng cao độ, độ lớn dB, chọn bản: +1 cao và nhấn mạnh, -1 trầm và đều]
SAC = {'thuong': (1, '', 0, 0, 0), 'la': (1.12, '', 1.4, 2.5, 1), 'dau': (1.08, '<breath> ', 1.1, 1.5, 1), 'gap': (1.05, '', .6, 1, 1), 'thi': (1.0, '', -.3, -2.5, -1), 'tham': (.95, '', -.4, -4, -1), 'am': (.96, '', 0, -1, 0), 'buon': (.92, '<breath> ', -.5, -2, -1), 'nghen': (.88, '<breath> ', -.3, -1.5, -1), 'tram': (.96, '', -.2, -1, -1), 'dam': (.96, '', 0, 0, 0), 'ke': (.96, '', 0, 0, -1)}
DON = {'la': 1.14, 'gap': 1.14, 'dau': 1.08, 'thi': 1.06, 'ke': 1.12, 'thuong': 1.1}  # dồn nhịp lúc đóng gói, giữ nguyên cao độ
DOC = [('3 giờ 40 phút', 'ba giờ bốn mươi phút'), ('4 giờ 5 phút', 'bốn giờ năm phút'), ('4 giờ 45 phút', 'bốn giờ bốn mươi lăm phút'), ('5 giờ 20 phút', 'năm giờ hai mươi phút'), ('204', 'hai không bốn'), ('2 giờ 13 phút', 'hai giờ mười ba phút'), ('3 giờ', 'ba giờ'), ('47', 'bốn mươi bảy')]
ten = lambda w, c: hashlib.md5(f'{w}|{c}'.encode()).hexdigest()[:12]
bang = lambda x, r, a, b, n=3: sosfilt(butter(n, [a, b], 'band', fs=r, output='sos'), x)
def vang(x, r, tre, tat, to):  # vang bằng nhiễu tắt dần
    g = np.random.default_rng(4); h = g.standard_normal(int(r * tre)) * np.exp(-np.arange(int(r * tre)) / r / tat); h = bang(h, r, 250, 4200, 2); n = len(x) + len(h); w = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h, n), n); w *= to * np.sqrt((x**2).mean()) / (np.sqrt((w**2).mean()) + 1e-9); w[:len(x)] += x; return w
def cat(x, r):
    e = np.sqrt(np.convolve(x**2, np.ones(int(.02 * r)) / int(.02 * r), 'same')); k = np.where(e > .012)[0]; return x[max(0, k[0] - int(.03 * r)):k[-1] + int(.09 * r)] if len(k) else x
def don(x, r, lang):  # rút ngắn khoảng lặng giữa câu cho lời dồn dập
    w = int(.01 * r); n = len(x) // w; e = np.sqrt((x[:n * w].reshape(n, w)**2).mean(1)); im = e < .014; o = []; k = 0; cho = int(lang * 100)
    for i in range(n):
        k = k + 1 if im[i] else 0
        if k <= cho: o.append(x[i * w:(i + 1) * w])
    return np.concatenate(o + [x[n * w:]])
def het(x, r):  # hét: thêm độ gắt vùng 2-4 kHz và ép tiếng
    p = bang(x, r, 1800, 4200, 1); x = x + .7 * p; return np.tanh(x / (np.abs(x).max() + 1e-9) * 2.2) * .5
def hoa(x, r, fx, db):
    x = x - x.mean(); x = sosfilt(butter(2, 75, 'high', fs=r, output='sos'), x)
    if fx == 'dam': x = bang(x, r, 330, 3300); x = np.tanh(x / (np.abs(x).max() + 1e-9) * 3.2); x = bang(x, r, 280, 3600, 2); x += np.random.default_rng(2).standard_normal(len(x)) * .012
    if fx == 'loa': x = bang(x, r, 420, 3000); x = np.tanh(x / (np.abs(x).max() + 1e-9) * 4); x = np.concatenate([x, np.zeros(int(.5 * r))]); d = int(.19 * r); y = x.copy(); y[d:] += .5 * x[:-d]; y[2 * d:] += .25 * x[:-2 * d]; x = vang(y, r, .9, .25, .3)
    if fx == 'ky': x = vang(x, r, 1.1, .35, .28)
    e = np.sqrt((x[np.abs(x) > .02 * np.abs(x).max()]**2).mean()); x = x / e * 10**((-17 + db) / 20); x = np.where(np.abs(x) > .7, np.sign(x) * (.7 + .28 * np.tanh((np.abs(x) - .7) / .28)), x); f = int(.012 * r); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); return x
if sys.argv[1] == '--goi':
    L, T, O = json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4]; g, d = {}, {}
    for goi, w, c, s in L:
        n = DON.get(s, 1) if len(c.split()) > 5 else 1.03; f = f'{T}/{ten(w, c)}'; subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f + '.wav', '-af', f'atempo={n}', '-ac', '1', '-ar', '32000', '-b:a', '48k', '-map_metadata', '-1', f + '-n.mp3'], check=True)
        b = open(f'{f}-n.mp3', 'rb').read(); g.setdefault(goi, {})[f'{w}|{c}'] = base64.b64encode(b).decode(); d[f'{w}|{c}'] = round(json.load(open(f + '.json'))['dai'] / n, 2)
    for k, v in g.items(): json.dump(v, open(f'{O}/{k}.json', 'w'), ensure_ascii=False)
    json.dump(d, open(f'{O}/dai.json', 'w'), ensure_ascii=False); print({k: round(os.path.getsize(f'{O}/{k}.json') / 1e6, 2) for k in g}, 'tổng', round(sum(d.values())), 'giây'); sys.exit()
from lib import tts, noi, asr, nghe, cer, f0; import soxr, soundfile as sf
L, T, i, n = json.load(open(sys.argv[1])), sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); os.makedirs(T, exist_ok=True); t, a = tts(1), asr()
for goi, w, c, s in L[i::n]:
    f = f'{T}/{ten(w, c)}'
    if os.path.exists(f + '.json'): continue
    v, S = VAI[w], SAC[s]; nang = v[2] + S[2]; q = 2**(nang / 12); doc = c
    for x, y in DOC: doc = doc.replace(x, y)
    ds = []
    for k in range(8):
        the = S[1] if k < 4 else ''; x, r = noi(t, the + doc, v[0], v[1] * S[0] / q * (1 + [0, .03, -.02, .05, 0, -.05, -.09, -.13][k]), 12); x = cat(x, r); e = cer(doc, nghe(a, x, r)); m, rong = f0(x, r); ds.append((e * 6 - S[4] * (m / 200 + rong / 300) * .9, e, k, x, m, rong))
        if k >= 2 and sum(z[1] < .04 for z in ds) >= 3: break
    _, e, k, x, m, rong = min(ds, key=lambda z: z[:3]); y = soxr.resample(x, r * q, r) if abs(nang) > .05 else x; e2 = cer(doc, nghe(a, y, r)); y = don(y, r, {'buon': .3, 'nghen': .34, 'tram': .22, 'ke': .22}.get(s, .1)); y = hoa(het(y, r) if s in ('la', 'dau') else y, r, v[3], S[3]); sf.write(f + '.wav', y, r)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f + '.wav', '-ac', '1', '-ar', '32000', '-b:a', '48k', '-map_metadata', '-1', f + '.mp3'], check=True); json.dump({'dai': round(len(y) / r, 2), 'sai': e2, 'cao': round(float(m * q)), 'rong': round(float(rong)), 'lan': len(ds), 'w': w, 'c': c, 's': s, 'nghe': nghe(a, y, r)}, open(f + '.json', 'w'), ensure_ascii=False)
print('xong', i)
