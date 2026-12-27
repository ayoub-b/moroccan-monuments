"""Contact sheet with the file names. python3 sheet.py out.jpg columns width height a.jpg b.jpg ..."""
import sys
from PIL import Image, ImageDraw
o, c, w, h = sys.argv[1], *map(int, sys.argv[2:5]); f = sys.argv[5:]; S = Image.new('RGB', (c * w, -(-len(f) // c) * h)); d = ImageDraw.Draw(S)
for i, x in enumerate(f):
    m = Image.open(x).convert('RGB'); m.thumbnail((w - 4, h - 18)); S.paste(m, (i % c * w, i // c * h + 16)); d.text((i % c * w + 3, i // c * h + 2), x.split('/')[-1], fill=(255, 255, 0))
S.save(o, quality=88)
