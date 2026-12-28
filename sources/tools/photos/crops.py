"""Crops side by side, to compare a render with a photograph. python3 crops.py out.jpg height a.jpg:x0,y0,x1,y1 b.png ..."""
import sys
from PIL import Image
out=sys.argv[1];H=int(sys.argv[2]);ims=[]
for a in sys.argv[3:]:
  p=a.split(':');im=Image.open(p[0]).convert('RGB')
  if len(p)>1: im=im.crop(tuple(map(int,p[1].split(','))))
  ims.append(im.resize((max(1,int(im.width*H/im.height)),H),3))
S=Image.new('RGB',(sum(i.width+8 for i in ims),H));x=0
for i in ims:S.paste(i,(x,0));x+=i.width+8
S.save(out);print(S.size)
