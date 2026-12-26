# Thu nhỏ ảnh đi kèm do-vat.mjs. Dùng: python do-vat.py anh.json <prototype/assets/m> <thư mục alpha>
import json,sys,os
from PIL import Image
from concurrent.futures import ThreadPoolExecutor as E
A,OUT,AL=sys.argv[1:4]
def lam(x):
    src,ten,co,loai,goc=x;im=Image.open(src).convert('RGB').resize((co,co) if loai in'ca' else (co//2,co//2),Image.LANCZOS)
    if loai=='a' and os.path.exists(f'{AL}/{goc}.png'): im.putalpha(Image.open(f'{AL}/{goc}.png').convert('L').resize(im.size,Image.LANCZOS));im.save(f'{OUT}/{ten}','WEBP',quality=80)
    elif loai=='a': im.save(f'{OUT}/{ten}','WEBP',quality=80)
    else: im.save(f'{OUT}/{ten}',quality=78 if loai=='c' else 74,optimize=True)
with E(4) as e: list(e.map(lam,json.load(open(A))))
