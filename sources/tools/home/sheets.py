# From photographs to the files of the front page. python3 sources/tools/home/sheets.py <photos> <cat frames> <home folder>
import sys, glob, os; from PIL import Image; import numpy as np
big, cat, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True)
if os.path.isdir(cat):
    n = len(glob.glob(cat + '/cat-*-k.png')); w, h = 320, 480; S = Image.new('RGBA', (w * n, h))
    for i in range(n):
        k, l = (np.asarray(Image.open(f'{cat}/cat-{i}-{c}.png').convert('RGB'), float) / 255 for c in 'kw'); a = np.clip(1 - (l - k).mean(2), 0, 1)
        # premultiplied while it is made smaller, so that no dark or light rim appears round the hairs
        im = [np.asarray(Image.fromarray(x.astype('float32'), 'F').resize((w, h), Image.LANCZOS)) for x in (k[..., 0], k[..., 1], k[..., 2], a)]; A = np.clip(im[3], 0, 1); rgb = np.stack([np.clip(c / np.maximum(A, .004), 0, 1) for c in im[:3]], 2)
        S.paste(Image.fromarray((np.dstack([rgb, A]) * 255 + .5).astype('uint8'), 'RGBA'), (i * w, 0))
    S.save(out + '/cat.webp', quality=86, alpha_quality=90, method=6); print('cat', n, os.path.getsize(out + '/cat.webp') // 1000, 'kB')
for f in sorted(glob.glob(big + '/*.png')):
    k = os.path.basename(f)[:-4]; i = Image.open(f)
    if k.endswith('-cut'):   # the outline of the tower; the foot is not needed, the name stands in the sky
        a = np.where(np.asarray(i.convert('L')) > 40, 255, 0).astype('uint8'); m = Image.fromarray(a).resize((i.width, i.height)); o = Image.new('RGBA', i.size, (255, 255, 255, 0)); o.putalpha(m); o.resize((1200, 900), Image.LANCZOS).save(f'{out}/{k}.webp', lossless=True, method=6)
    else:
        i = i.convert('RGB'); i.save(f'{out}/{k}.webp', quality=80, method=6); i.resize((1000, 750), Image.LANCZOS).save(f'{out}/{k}-s.webp', quality=78, method=6)
    print(k, os.path.getsize(f'{out}/{k}.webp') // 1000, 'kB')
