#!/bin/bash
# six.sh '?shot&cam=..' ... : render views in two browsers at once, one contact sheet in WORK/v
ROOT=$(cd "${REPO:-$(dirname "$0")/../../..}" && pwd); WORK=${WORK:-$ROOT/shots}
S=$WORK/v; mkdir -p "$S"; rm -f "$S"/v*.png; cd "$ROOT"; A=(); B=(); i=0; for q in "$@"; do i=$((i+1)); if ((i%2)); then A+=("v$i" "$q"); else B+=("v$i" "$q"); fi; done
export W=${W:-1000} H=${H:-640} WAIT=70000
PORT=5191 timeout 150 node tools/shot.mjs "$S" "${A[@]}" & [ ${#B[@]} -gt 0 ] && PORT=5192 timeout 150 node tools/shot.mjs "$S" "${B[@]}" & wait
python3 -I - "$S" <<'P'
import sys,glob
from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'/v*.png')); im=[Image.open(p).convert('RGB') for p in f]; w,h=im[0].size; r=(len(im)+1)//2; s=Image.new('RGB',(2*w,r*h))
for i,p in enumerate(im): s.paste(p,((i%2)*w,(i//2)*h))
s.save(sys.argv[1]+'/sheet.jpg',quality=88)
P
