"""The site frame. Origin: centre of the tower. u: along the mosque's width, roughly east; v: from the qibla wall to the tower, roughly north.
The mosque is turned 24.3 degrees from true north. In the viewer x = u, z = -v, y up, y = 0 is the esplanade (32 m above the sea)."""
import json, math, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LON, LAT = -6.8229, 34.0241
KX, KY = 111320 * math.cos(math.radians(LAT)), 110922
TURN = math.radians(24.3); C, S = math.cos(TURN), math.sin(TURN)
TE, TN = 10.35, 3.72
BASE = 32.0
def site(p):
    e, n = p[0] - TE, p[1] - TN
    return (e * C + n * S, -e * S + n * C)
def lonlat(u, v):
    return LON + (TE + u * C - v * S) / KX, LAT + (TN + u * S + v * C) / KY
def raw(kind):
    o = json.load(open(f'{ROOT}/data/raw/{kind}.json'))
    for r in o:
        for k in ('ring', 'line'):
            if k in r: r[k] = [site(p) for p in r[k]]
        if 'holes' in r: r['holes'] = [[site(p) for p in h] for h in r['holes']]
        if 'pt' in r: r['pt'] = site(r['pt'])
    return o
