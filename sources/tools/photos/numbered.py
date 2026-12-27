"""Contact sheet with the first two letters of each name. python3 numbered.py out.jpg columns width a.png b.png ..."""
import sys
from PIL import Image, ImageDraw
out,cols,w,*f=sys.argv[1:]; cols=int(cols); w=int(w); im=[Image.open(p).convert('RGB') for p in f]; h=int(w*im[0].size[1]/im[0].size[0]); s=Image.new('RGB',(cols*w,((len(im)+cols-1)//cols)*h))
for i,a in enumerate(im):
    a=a.resize((w,h)); ImageDraw.Draw(a).text((8,6),f[i].split('/')[-1][:2],fill='white'); s.paste(a,((i%cols)*w,(i//cols)*h))
s.save(out,quality=88)
