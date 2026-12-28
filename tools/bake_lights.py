"""Street lamps strung along the mapped roads, for the city at night. Positions are spaced by rule, not surveyed. lights.json: [x, y, z, kind] in decimetres, as steps."""
import json, math, sys; sys.path.insert(0, 'tools'); import numpy as np
from frame import raw
near = np.fromfile('data/raw/near.bin', '<i2').reshape(512, 512) / 100; far = np.fromfile('data/raw/far.bin', '<i2').reshape(1000, 1000) / 10
def H(x, y): return near[int(min(511, max(0, (512 - y) / 2))), int(min(511, max(0, (x + 512) / 2)))] if max(abs(x), abs(y)) < 505 else far[int(min(999, max(0, (10000 - y) / 20))), int(min(999, max(0, (x + 10000) / 20)))]
STEP = {'trunk': 34, 'primary': 34, 'secondary': 34, 'tertiary': 36, 'residential': 46, 'unclassified': 48, 'pedestrian': 40, 'living_street': 46}; out = []; seen = set()
rows = raw('segment'); from collections import Counter; print(len(rows), {k: v for k, v in rows[0].items() if k != 'line'}, Counter(r.get('class') for r in rows).most_common(12))
for r in rows:
    k = r.get('class'); s = STEP.get(k)
    if not s: continue
    L, left, side = r['line'], s * .5, 1; w = {'trunk': 9, 'primary': 7, 'secondary': 6, 'tertiary': 5}.get(k, 3.5)
    for (x0, y0), (x1, y1) in zip(L, L[1:]):
        l = math.hypot(x1 - x0, y1 - y0)
        while left < l:
            t = left / l; nx, ny = -(y1 - y0) / l, (x1 - x0) / l; x, y = x0 + (x1 - x0) * t + nx * w * side, y0 + (y1 - y0) * t + ny * w * side; left += s; side = -side
            if math.hypot(x, y) > 3400 or (-85 < x < 90 and -225 < y < 6) or H(x, y) < -31.3 or (int(x / 14), int(y / 14)) in seen: continue
            seen.add((int(x / 14), int(y / 14))); out.append((x, max(H(x, y), -31) + (9 if w > 4 else 6), -y, 0 if w > 4 else 1))
        left -= l
out.sort(key=lambda p: (p[0] // 200, p[2])); q = np.round(np.array(out) * [10, 10, 10, 1]).astype(int); q[:, :3] = np.diff(q[:, :3], axis=0, prepend=[[0, 0, 0]]); json.dump(q.ravel().tolist(), open('public/data/lights.json', 'w'), separators=(',', ':')); print(len(out), 'lamps')
