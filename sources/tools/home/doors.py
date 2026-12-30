"""Photographs of the doors for the page: python3 sources/tools/home/doors.py <folder of doors.mjs> home/pictures"""
import sys, glob, os
from PIL import Image
for f in sorted(glob.glob(sys.argv[1] + '/*.png')):
    o = f'{sys.argv[2]}/door-{os.path.basename(f)[:-4]}.webp'; Image.open(f).convert('RGB').save(o, quality=74, method=6); print(o, os.path.getsize(o) >> 10, 'KB')
