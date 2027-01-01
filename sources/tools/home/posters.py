"""The posters as the page uses them: python3 sources/tools/home/posters.py <folder of posters.mjs> home/pictures
poster-<place>.webp is the photograph, poster-<place>-cut.webp a mask: clear where the sky is, so that what stands in front of it can move by itself."""
import sys, glob, os
from PIL import Image, ImageEnhance
W, H = 720, 1080
ONE = ('bahia', 'chellah')   # one picture, no mask: FLAT in home/home.js
for f in sorted(glob.glob(sys.argv[1] + '/*-a.png')):
    n = os.path.basename(f).rsplit('-', 2)[0]; o = f'{sys.argv[2]}/poster-{n}'; c = Image.open(f[:-6] + '.png').convert('RGB').resize((W, H), Image.LANCZOS); c = ImageEnhance.Contrast(c).enhance(1.04)
    c.save(o + '.webp', quality=76, method=6); a = Image.open(f).convert('L').resize((W, H), Image.LANCZOS).point(lambda v: 0 if v < 6 else 255 if v > 249 else v)
    if n not in ONE: m = Image.new('RGBA', (W, H), (255, 255, 255, 0)); m.putalpha(a); m.save(o + '-cut.webp', quality=10, alpha_quality=70, method=6)
    print(n, [os.path.getsize(p) >> 10 for p in glob.glob(o + '*.webp') if os.path.basename(p) in (f'poster-{n}.webp', f'poster-{n}-cut.webp')], 'KB')
