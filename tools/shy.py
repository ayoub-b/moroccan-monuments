"""Mapped centre lines of the streets west and south of the esplanade, moved a little away from houses that stand closer than half a carriageway and two metres of pavement (never more than 1.8 m).
Used by bake_quay.py (cars) and bake_street.py (kerbs), so that both agree."""
import numpy as np
from shapely.geometry import LineString, Polygon, Point, box
from shapely.ops import unary_union, nearest_points
TOWN, NEED = unary_union([box(-345, -295, -105, 345), box(-105, -295, 62, -226)]), 5.7
ROADS = ('primary', 'secondary', 'tertiary', 'residential', 'living_street', 'service', 'unclassified')
def shy(S, B):
    H = unary_union([Polygon(o['ring']).buffer(0) for o in B if 'ring' in o and Polygon(o['ring']).area > 60 and Polygon(o['ring']).intersects(TOWN)]); near = H.buffer(NEED)
    def move(p):
        q = np.array(p, float)
        for k in range(12):
            P = Point(q); d = P.distance(H)
            if d >= NEED or d < .05: break
            a = nearest_points(H, P)[0]; q = q + (q - (a.x, a.y)) / d * (NEED - d) * .6 * .8 ** k
        s = q - p; l = np.hypot(*s); return tuple(p + s * min(1, 1.8 / l)) if l > .01 and TOWN.contains(Point(p)) else tuple(p)
    for o in S:
        if o.get('class') not in ROADS or 'line' not in o or len(o['line']) < 2: continue
        l = LineString(o['line'])
        if not l.intersects(near) or not l.intersects(TOWN): continue
        n = sorted({0., l.length} | {round(l.project(Point(c)), 3) for c in l.coords} | set(np.arange(3., l.length - 1, 3.))); o['line'] = [tuple(map(float, move(np.array(l.interpolate(s).coords[0])))) for s in n]
    return S
