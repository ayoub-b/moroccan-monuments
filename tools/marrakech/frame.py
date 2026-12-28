"""The site frame of the Koutoubia. Origin: centre of the minaret. u: along the qibla wall, roughly east; v: from the qibla wall to the ruins of the first mosque, roughly north.
The present mosque is turned 21.4 degrees from true north, the first one, whose qibla wall still stands as the north wall of the present one, 28.0. In the viewer x = u, z = -v, y up, y = 0 is the esplanade."""
import json, math, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LON, LAT = -7.99359, 31.62412
KX, KY = 111320 * math.cos(math.radians(LAT)), 110870
TURN = math.radians(21.4); C, S = math.cos(TURN), math.sin(TURN)
TE, TN = 29.3, -3.7
RAW = f'{ROOT}/data/raw/marrakech'
def site(p):
    e, n = p[0] - TE, p[1] - TN
    return (e * C + n * S, -e * S + n * C)
def lonlat(u, v):
    return LON + (TE + u * C - v * S) / KX, LAT + (TN + u * S + v * C) / KY
def raw(kind):
    """map data with x = u and y = v, in metres"""
    p = f'{RAW}/{kind}.json'; o = json.load(open(p if os.path.exists(p) else f'{ROOT}/sources/data/marrakech/{kind}.json'))
    for r in o:
        for k in ('ring', 'line'):
            if k in r: r[k] = [site(p) for p in r[k]]
        if 'holes' in r: r['holes'] = [[site(p) for p in h] for h in r['holes']]
        if 'pt' in r: r['pt'] = site(r['pt'])
    return o
