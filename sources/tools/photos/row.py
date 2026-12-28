"""Pictures side by side at one height. python3 row.py out.jpg height a.jpg b.jpg ..."""
import sys
from PIL import Image
out,h,*n=sys.argv[1:];h=int(h)
im=[Image.open(x).convert('RGB') for x in n];im=[i.resize((int(i.width*h/i.height),h)) for i in im]
s=Image.new('RGB',(sum(i.width for i in im),h));x=0
for i in im:s.paste(i,(x,0));x+=i.width
s.save(out,quality=88);print(out,s.size)
