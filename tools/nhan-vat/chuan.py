"""Đưa bộ 3 ảnh trước/lưng/ngang về khung 1728 x 2304. Dùng: python chuan.py <trước> <lưng> <ngang> <thư mục ảnh> <tên>"""
import sys, cv2, numpy as np
f, b, s, D, n = sys.argv[1:]
for k, p in zip('fbs', (f, b, s)):
    a = cv2.imread(p); h, w = a.shape[:2]; r = 2304 / h; a = cv2.resize(a, (round(w * r), 2304), interpolation=cv2.INTER_CUBIC); l = (1728 - a.shape[1]) // 2
    cv2.imwrite(f'{D}/{n}_{k}.png', cv2.copyMakeBorder(a, 0, 0, l, 1728 - a.shape[1] - l, cv2.BORDER_REPLICATE))
