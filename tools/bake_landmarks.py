"""public/data/landmarks.json: what stands round the Hassan Tower. Lines and outlines come from Overture Maps / OpenStreetMap (ODbL, data/raw/*.json from fetch_overture.py).
Coordinates are viewer coordinates (x = u, z = -v) in whole decimetres; deck heights are decimetres above the esplanade (sea = -320).
Hassan II bridge: spans, deck widths, rifts and levels after the general drawing in the 2013 Aga Khan Award on-site review (Archnet): 21-26-31-36-76-36-31-26-21-21 m,
14.5 + 11.1 + 14.5 m with 3 m rifts, deck at +13.86 m in midstream and +12.96 m 136 m either side. Where a height is not published it is estimated and marked est."""
import sys, numpy as np; sys.path.insert(0, 'tools')
from frame import *
from shapely.geometry import LineString, Polygon, Point
from shapely.ops import unary_union, substring
I, B, W, R = (raw(k) for k in ('infra', 'building', 'water', 'segment'))
near = np.fromfile('data/raw/near.bin', '<i2').reshape(512, 512) / 100; far = np.fromfile('data/raw/far.bin', '<i2').reshape(1000, 1000) / 10
def bil(A, half, u, v):
    n = len(A); x = min(n - 1.001, max(0, (u + half) / (2 * half) * n - .5)); y = min(n - 1.001, max(0, (half - v) / (2 * half) * n - .5)); i, j = int(x), int(y); a, b = x - i, y - j
    return (A[j, i] * (1 - a) + A[j, i + 1] * a) * (1 - b) + (A[j + 1, i] * (1 - a) + A[j + 1, i + 1] * a) * b
def ground(u, v): return float(bil(near, 512, u, v) if max(abs(u), abs(v)) < 480 else bil(far, 10000, u, v))
river = unary_union([Polygon(o['ring'], o.get('holes', [])).buffer(0) for o in W if o.get('class') in ('river', 'ocean') and 'ring' in o])
wet = lambda u, v: river.contains(Point(u, v))
D = lambda *p: [int(round(q * 10)) for q in p]
XZ = lambda P: [c for u, v in P for c in D(u, -v)]
out = dict(walls=[], towers=[], decks=[], arches=[], piers=[], gates=[], minarets=[], pontoons=[], boats=[], yachts=[])

# ---- city walls: the mapped line follows the outside of the towers; square bumps become solid towers and the wall runs straight behind them
def split(P):
    P = [np.array(p) for p in P]; keep, tw, i = [], [], 0
    while i < len(P):
        if i + 3 < len(P):
            a, b, c, d = P[i:i + 4]; e, f, g = b - a, c - b, d - c; le, lf, lg = map(np.linalg.norm, (e, f, g))
            if .8 < le < 16 and .8 < lg < 16 and 2 < lf < 16 and np.dot(e, g) < -.6 * le * lg and abs(np.dot(e, f)) < .5 * le * lf and np.linalg.norm(d - a) < 18:
                w = d - a; n = (e / le - g / lg); n /= np.linalg.norm(n); t = np.array([a - n * 1.4, b, c, d - n * 1.4]); tw.append(t); keep.append(a); i += 3; continue
        keep.append(P[i]); i += 1
    return keep, tw
near_line = lambda p, a, b: abs(np.dot(p - a, np.array([-(b - a)[1], (b - a)[0]])) / np.linalg.norm(b - a))
# kind: 0 Almohad, 1 kasbah, 2 Andalusian, 3 Sale, 4 Chellah, 18 aqueduct.  (thickness, height above ground); 8-10 m x 2.5 m published for the Almohad wall (Discover Islamic Art), the rest est.
SPEC = {0: (2.5, 8.5), 1: (2.5, 8.5), 2: (1.6, 5.2), 3: (1.9, 6.6), 4: (1.6, 6.8), 18: (1.6, 6.5)}
def kind(o, c):
    u, v = c
    if 'Chellah' in o.get('name', ''): return 4
    if -880 < u < -620 and 1000 < v < 1440: return 1
    if o['class'] == 'aqueduct' or (u > 700 and v > 1790 and (u > 1000 or v > 2180)): return 18
    if u > -20: return 3
    if u > -1560 and v > 340: return 2
    return 0
cent = []
for o in I:
    if o['class'] not in ('city_wall', 'aqueduct') or 'pt' in o: continue
    P = o.get('ring') or o['line']; m = np.mean(P, 0)
    if np.hypot(*m) > 3600: continue
    k0 = kind(o, m); keep, tw = split(P)
    if m[0] < -240 and len(P) == 36: keep, tw = split(P)
    # cut the medina circuit where it changes character: Almohad curtain on the west, lower wall elsewhere
    run, last = [], None
    for a, b in zip(keep, keep[1:]):
        k = k0 if k0 in (4, 18, 3) else kind(o, (a + b) / 2)
        if k != last or not run: 
            if len(run) > 1: out['walls'].append([last, run])
            run = [a]; last = k
        run.append(b)
    if len(run) > 1: out['walls'].append([last, run])
    for t in tw: cent.append(t.mean(0)); out['towers'].append([kind(o, t.mean(0)) if k0 not in (4, 18, 3) else k0, t])
n0 = len(out['towers'])
SKIPT = ('Tour Hassan', 'Porte Bab Septa', 'Bab Rouah', 'Borj Khanzira', 'Bab Ain Jenna')
for o in I:
    if o['class'] in ('defensive', 'watchtower') and 'ring' in o and o.get('name', '') not in SKIPT:
        P = np.array(o['ring'][:-1]); c = P.mean(0)
        if np.hypot(*c) > 3000 or c[0] < -2200 or min([9e9] + [np.hypot(*(c - q)) for q in cent]) < 6: continue
        cent.append(c); out['towers'].append([kind(o, c), P])
def thin(P, e): return list(LineString(P).simplify(e).coords)
WL = 0; walls = []
for k, P in out['walls']:
    d = np.hypot(*np.mean(P, 0)); P = thin(P, .4 if d < 1700 else .9); L = LineString(P).length
    if L < 5: continue
    WL += L; walls.append([k] + XZ(P))
print('walls', len(walls), round(WL), 'm; towers', n0, '+', len(out['towers']) - n0, {k: sum(1 for t in out['towers'] if t[0] == k) for k in SPEC})
out['spec'] = {str(k): v for k, v in SPEC.items()}
out['towers'] = [[k] + XZ(t) for k, t in out['towers']]; out['walls'] = walls

# ---- roads: walk on from the end of a line along the mapped network, straightest way first
SEG = [(o.get('class'), np.array(o['line'])) for o in R if 'line' in o and o.get('class') in ('trunk', 'primary', 'secondary', 'tertiary', 'standard_gauge', 'tram')]
ends = {}
for c, l in SEG:
    for i in range(len(l)):                                                # from every vertex, both ways
        for a in (l[i:], l[:i + 1][::-1]):
            if len(a) > 1: ends.setdefault((round(a[0][0]), round(a[0][1])), []).append((c, a))
def walk(P, dist, cl):
    P = [np.array(p) for p in P]; left = dist
    while left > 0:
        e = P[-1]; d = e - P[-2]; d /= np.linalg.norm(d); best = None
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                for c, a in ends.get((round(e[0]) + i, round(e[1]) + j), []):
                    if c not in cl: continue
                    f = a[1] - a[0]; q = np.dot(f, d) / np.linalg.norm(f)
                    if q > .8 and (best is None or q > best[0]): best = (q, a)
        if best is None: P.append(e + d * left); break
        for p in best[1][1:]:
            l = np.linalg.norm(p - P[-1])
            if l < .5: continue
            if l >= left: P.append(P[-1] + (p - P[-1]) / l * left); left = 0; break
            P.append(p); left -= l
    return P
def offset(P, o):                                                         # + is to the right
    if not o: return P
    g = LineString(P).simplify(.05).offset_curve(-o, join_style=1); return list((g if g.geom_type == 'LineString' else max(g.geoms, key=lambda q: q.length)).coords)
def resample(P, step):
    L = LineString(P); n = max(1, round(L.length / step)); return [L.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)], L.length
def smooth(y, k=2, n=4):
    y = np.array(y, float)
    for _ in range(n): z = y.copy(); z[k:-k] = np.convolve(y, np.ones(2 * k + 1) / (2 * k + 1), 'valid'); y = z
    return y
VIA = [o for o in I if 'Pont Hassan II' in o.get('name', '') and 'line' in o]
seg = lambda a, b: next(o['line'] for o in VIA + [q for q in I if q['class'] == 'bridge' and 'line' in q] if np.hypot(o['line'][0][0] - a[0], o['line'][0][1] - a[1]) < 2.5 and np.hypot(o['line'][-1][0] - b[0], o['line'][-1][1] - b[1]) < 2.5)
Bl = seg((889, 763), (502, 338)) + seg((502, 338), (351, 67))[1:] + seg((351, 67), (152, 44))[1:]; Bl = [np.array(p) for p in Bl[::-1]]
Al = seg((146, 39), (379, 91)) + seg((379, 91), (516, 336))[1:] + seg((516, 336), (896, 755))[1:]; Al = [np.array(p) for p in Al]
Al = walk(Al[::-1], 55, ('trunk',))[::-1]; Bl = walk(Bl[::-1], 55, ('trunk',))[::-1]
T1 = seg((515, 534), (162, 56)); T2 = seg((159, 54), (519, 533)); tl = LineString(T2)
Cl = [(np.array(p) + np.array(tl.interpolate(tl.project(Point(p))).coords[0])) / 2 for p in T1[::-1]]; Cl = [np.array((58, 159.)), np.array((111.5, 104.))] + Cl
Al, Bl, Cl = (offset(P, o) for P, o in ((Al, .4), (Bl, -1.6), (Cl, .7)))
# axis: P5 stands at the quay on the Sale side
bl = LineString(Bl); s_axis = [s for s in np.arange(0, bl.length, .5) if wet(*bl.interpolate(s).coords[0])]; s5 = max(s_axis) + 1
t0 = np.array(bl.interpolate(s5).coords[0]); ax = np.array([126, 224.]) / 257; nx = np.array([ax[1], -ax[0]]); SK = -.174
P5 = 0; PIER = [-190, -169, -143, -112, -76, 0, 36, 67, 93, 114, 135]      # P0 .. P10, metres from P5 along the axis
print('P5 at', t0.round(), 'P0 at', (t0 - ax * 190).round())
def deckline(P, w, name, z0, z1, kinds):
    Q, L = resample(P, 7); Y, M, WW = [], [], []
    for u, v in Q:
        q = np.array((u, v)) - t0; a = float(q @ ax); g = ground(u, v)
        Y.append(a)
    s = np.linspace(0, L, len(Q)); a = np.array(Y); i0 = int(np.argmin(np.abs(a + 190) + (np.array([v for _, v in Q]) < 85) * 999)); mid = np.abs(a + 38)
    s0 = s[i0]; sr = s - s0; y = np.where(sr > 0, 13.86 - .9 * np.minimum(1, mid / 136) ** 1.5 - 32, 0)
    y[sr <= 0] = np.interp(sr[sr <= 0], [-s0, -s0 * .72, -150, 0], [z0, z0 - 1.2, -18.3, -19.04])
    se = 325 if name != 'C' else 300; e = sr > se; y[e] = np.interp(sr[e], [se, sr[-1]], [y[~e][-1], z1])
    y = smooth(y, 2, 2); g = np.array([ground(*p) for p in Q]); y = np.maximum(y, g + .15); y[0], y[-1] = g[0] + .15, g[-1] + .15
    mode = []                                                                 # 0 on the ground, 1 bank, 2 free over arches or frames
    for j, (u, v) in enumerate(Q):
        h = y[j] - g[j]; free = sr[j] >= -1 or (163 < u < 268 and v < 60)
        mode.append(0 if h < .5 else 2 if free and h > 2.2 else 1)
    ww = [w if sr[j] < 330 or name == 'C' else max(10.2, w - (sr[j] - 330) * .06) for j in range(len(Q))]
    out['decks'].append(dict(n=name, k=kinds, p=[c for (u, v), h, m, q in zip(Q, y, mode, ww) for c in (*D(u, -v, h), m, *D(q))]))
    return LineString(Q), s, y, s0
DK = {n: deckline(P, w, n, z0, z1, k) for n, P, w, z0, z1, k in (('C', Cl, 14.5, -11.5, ground(516, 533), 'tram'), ('B', Bl, 11.1, -13.6, -26, 'road3'), ('A', Al, 14.5, -13.6, -26, 'road3w'))}
run = seg((159, 54), (519, 533)); run = walk([np.array(p) for p in run], 215, ('tram',)); run = walk(run[::-1], 85, ('tram',))[::-1]; Q, _ = resample(run, 6); cd = np.array(out['decks'][0]['p']).reshape(-1, 5)
def tramy(u, v): d = np.hypot(cd[:, 0] / 10 - u, cd[:, 1] / 10 + v); i = int(d.argmin()); return max(cd[i, 2] / 10 if d[i] < 6 else -99, ground(u, v) + .15)
ty = smooth([tramy(*p) for p in Q], 2, 2); out['tram'] = [c for (u, v), y in zip(Q, ty) for c in D(u, -v, y)]      # Sidi Makhlouf stop to Bab Lamrissa stop
# arches: on the channel side a long curved half-arch, on the other a straight raking strut
for n, (L, s, y, s0) in DK.items():
    c = t0 - ax * 38; sm = L.project(Point(c)); off = float((np.array(L.interpolate(sm).coords[0]) - c) @ nx); sh = SK * off * -1
    pr = [sm + 38 + p + sh for p in PIER]; out['arches'].append(dict(d=n, s=D(*pr)))
for o in I:
    if o['class'] == 'bridge_support' : g = o.get('ring') or o['line']; out['piers'].append(XZ(g[:-1] if g[0] == g[-1] else g))
# ---- the other bridges: short spans on close piers (on-site review); deck level est.
def bridge(names, off, w, k, top, ext, step, cl, emb=2.):
    P = next(o['line'] for o in I if o['class'] in ('bridge', 'viaduct') and 'line' in o and all(np.hypot(o['line'][i][0] - q[0], o['line'][i][1] - q[1]) < 3 for i, q in ((0, names[0]), (-1, names[1]))))
    P = [np.array(p) for p in P]; a = walk(P, ext, cl); b = walk(a[::-1], ext, cl)[::-1]; L = LineString(b); s0 = L.project(Point(P[0])); s1 = L.project(Point(P[-1])); b = offset(b, off); Q, l = resample(b, 13 if k != 'arcade' else 9); s = np.linspace(0, l, len(Q)); g = np.array([ground(*p) for p in Q])
    y = np.full(len(Q), float(top)); f = lambda d: 0 if d <= 0 else d
    for j in range(len(Q)):
        d = max(s0 - 6 - s[j], s[j] - s1 - 6, 0); G = g[-1] if s[j] > s1 else g[0]
        if k != 'rail' and d > 0: E = (l - s1 - 8) if s[j] > s1 else (s0 - 8); t = min(1, d / max(E, 1)); y[j] = top + (G + .15 - top) * t
    y = smooth(y, 1, 2); y = np.maximum(y, g + .15); md = [0 if y[j] - g[j] < .35 else 2 if s0 - 7 < s[j] < s1 + 7 else 1 for j in range(len(Q))]
    out['decks'].append(dict(n='', k=k, step=step, p=[c for (u, v), h, m in zip(Q, y, md) for c in (*D(u, -v, h), m, *D(w))]))
road = ('trunk', 'primary', 'secondary', 'tertiary'); rail = ('standard_gauge',)
bridge(((1035, -1025), (1213, -1068)), 1, 11.5, 'road2', -23.5, 130, 21, road); bridge(((1215, -1057), (1038, -1015)), 1, 11.5, 'road2', -23.5, 130, 21, road)
bridge(((1041, -849), (1253, -876)), 1, 10.5, 'road2', -23.2, 130, 21, road); bridge(((1255, -868), (1042, -841)), 1, 10.5, 'road2', -23.2, 130, 21, road)
bridge(((940, -1159), (1127, -1273)), 0, 10.5, 'rail', -22.0, 420, 24, rail); bridge(((912 + 192, -1302), (912, -1163)), 3.5, 13.5, 'rail', -21.5, 420, 32, rail)
bridge(((211, -2353), (6, -2303)), 0, 11.5, 'road2', -22.5, 150, 25, road); bridge(((4, -2314), (209, -2365)), 0, 11.5, 'road2', -22.5, 150, 25, road)
bridge(((962, 673), (932, 517)), 2.0, 11, 'arcade', ground(945, 600) + 9, 60, 9, rail + road)
bridge(((1039, 18), (1087, -62)), 1.3, 9, 'arcade', ground(1063, -22) + 8, 50, 9, rail + road)

# ---- gates standing in a wall: middle, direction along the wall, opening
WALLS = [(k, LineString([(p[i] / 10, -p[i + 1] / 10) for i in range(0, len(p), 2)])) for k, *p in out['walls'] if k != 18]
def gate(name, u, v, w=7., h=2., span=3., style='plain'):
    k, L = min(WALLS, key=lambda q: q[1].distance(Point(u, v))); s = L.project(Point(u, v)); a, b = (np.array(L.interpolate(max(0, min(L.length, s + q))).coords[0]) for q in (-3, 3)); c = np.array(L.interpolate(s).coords[0]); t = (b - a) / np.linalg.norm(b - a)
    out['gates'].append(dict(n=name, k=k, p=D(c[0], -c[1]), t=[round(float(t[0]), 3), round(float(-t[1]), 3)], w=w, h=h, o=span, style=style))
for n, u, v, w, h, s in (('Bab Chellah', -865, 392, 9, 3, 3.6), ('Bab Mellah', -637, 388, 8, 2.4, 3.6), ('Bab Bouiba', -1267, 405, 9, 2.6, 3.8), ('Bab Diouana', -287, 378, 8, 2.2, 3.6), ('Bab Laalou', -1484, 1006, 13, 2.5, 3.8), ('', -1530, 728, 7, 1, 3.2), ('', -1544, 652, 7, 1, 3.2), ('Petite porte', -830, 1138, 6, 1.2, 2.6), ('', -761, 1107, 5, 1, 2.2), ('Bab Maalga', 150, 1671, 9, 2, 3.4), ("Porte de l'arsenal", 523, 886, 13, 3, 3.4), ('Bab Zaer', -1476, -1790, 10, 2, 4)): gate(n, u, v, w, h, s)
# gates and forts with a mapped outline: block over the outline
def outline(name, k): 
    o = next(o for o in (I + B if k == 'i' else B + I) if name in o.get('name', '') and 'ring' in o); p = Polygon(o['ring']).buffer(0); return p
def block(name, ring, h, k, arch, twin=0, **e): out.setdefault('blocks', []).append(dict(n=name, r=XZ(list(ring.exterior.coords)[:-1]), h=h, k=k, a=arch, tw=twin, **e))
for nm, src, h, k, a in (('Bab El Had', 'b', 12, 0, 4), ('Bab Rouah', 'b', 13, 0, 5), ('Bab Lamrissa', 'b', 13, 3, 5), ('Bab Lakhmiss', 'b', 12, 3, 4), ('Porte Bab Septa', 'i', 10, 3, 4), ('Borj Mellah', 'b', 8, 3, 0), ('Borj Khanzira', 'b', 7, 1, 0), ('Borj Sidi Makhlouf', 'b', 8, 0, 0)):
    block(nm, outline(nm, src).buffer(.45, join_style=2).simplify(.3), h, k, a)

o = next(o for o in I if o['class'] == 'city_wall' and len(o.get('line', [])) == 152); K = [p for p in o['line'] if -868 < p[0] < -839 and 1204 < p[1] < 1251]; print('Bab Oudaia', np.round(K).tolist())
ku = sorted(K, key=lambda p: p[1]); out['oudaia'] = XZ([(-864.8, 1245.0), (-855.2, 1207.4), (-841.2, 1210.6), (-851.6, 1248.2)])      # the mapped bastion of the great gate
out['chellah'] = dict(gate=D(-826.6, 1741.4), t=[round(float(q), 3) for q in (lambda d: d / np.linalg.norm(d))(np.array([-823. + 830, 1746 - 1737.]))], minaret=D(-583, 1834.5), small=D(-607, 1840.5), zawiya=XZ([(-618.5, -1852.5), (-579.5, -1832.5), (-566, -1861), (-604.5, -1881.5)]))   # corners from the 1 m satellite picture
# ---- minarets: (name, where, side, height to the parapet, lantern height, colour).  Mapped point or outline when there is one, else the corner of the mapped mosque away from the qibla
def corner(name=None, at=None, inset=3.2):
    o = min((o for o in B if (name and name in o.get('name', '')) or (at and Point(at).distance(Point(np.mean(o['ring'], 0))) < 12)), key=lambda o: 0 if name else Point(at).distance(Point(np.mean(o['ring'], 0))))
    r = np.array(Polygon(o['ring']).minimum_rotated_rectangle.exterior.coords)[:4]; e = r @ np.array([-C - S, C - S]) if False else r @ np.array([-.93, .35]); i = int(np.argmax(e)); a, b, c = r[i], r[i - 1], r[(i + 1) % 4]; f = lambda q: (q - a) / np.linalg.norm(q - a)
    return a + (f(b) + f(c)) * inset, float(np.arctan2(*(f(b)[::-1]))), o
MIN = [('Grande Mosquée, Rabat', (-824.5, 601), 7.0, 28, 5.5, 5, 1), ('Moulay Slimane', (-1235, 505), 5.2, 22, 5, 5, 1), ('Souika', (-1368, 547), 4.2, 17, 4, 6, 1), ('Al Qoubba', (-1275, 777), 4.2, 17, 4, 6, 1), ('Grande Mosquée, Salé', (380, 1819), 8.4, 32, 5, 5, 1),
       ('Mosquée Al Atiqa', None, 5.0, 21, 5.2, 5, 0), ('Mosquée As-Sounna', 'مسجد السنة', 7.5, 38, 8, 17, 0), ('Mosquée Moulina', 'Mosquée Moulina', 5, 24, 5, 17, 0), ('Mosquée Sidi Kacem', 'Mosquée Sidi Kacem', 4, 15, 3.6, 6, 0), ('Jama Loubira', 'Jama Loubira', 3.4, 14, 3, 6, 0), ('Mosquée Chouhada', 'Mosquée Chouhada', 5, 23, 5, 17, 0), ('Mosquée Sidi Lghandour', 'Sidi Lghandour', 4, 17, 4, 6, 0),
       ('Sheikh Zayed', 'Sheikh Zayed', 5.4, 27, 6, 17, 0), ('Réda', 'Mosquée Réda', 4.6, 21, 4, 6, 0), ('Lalla Chahba', 'Lalla Chahba', 3.8, 14, 3.5, 6, 0), ('Palestine', 'Mosqué Palestine', 5, 24, 5, 17, 0), ('Ramadan', 'Mosquée Ramadan', 5, 24, 5, 17, 0), ('Mosquée Hakam', 'Mosquée Hakam', 4.6, 21, 4, 17, 0), ('Mosquée Al Feth', 'مسجد الفتح', 5, 22, 5, 17, 0), ('Attazi', 'Mosquée Attazi', 4.8, 22, 4, 17, 0), ('Cimetière Chouhada', 'مقبرة الشهداء', 4.8, 21, 4.5, 6, 0), ('', (-1153, -2068), 5, 23, 5, 17, 2), ('', (-2564, -96), 4.6, 20, 4, 17, 2)]
for n, w, side, h, l, k, mapped in MIN:
    if n == 'Mosquée Al Atiqa': p, a = (-762.5, 1296.), .1
    elif mapped == 1: p, a = w, {'Grande Mosquée, Rabat': 0.06}.get(n, 0.); o = min(B, key=lambda o: Point(w).distance(Polygon(o['ring']))); r = np.array(Polygon(o['ring']).minimum_rotated_rectangle.exterior.coords); d = r[1] - r[0]; a = float(np.arctan2(d[1], d[0]))
    elif mapped == 2: p, a, _ = corner(at=w)
    else: p, a, _ = corner(name=w)
    out['minarets'].append(dict(n=n, p=D(p[0], -p[1]), a=round(a, 3), s=side, h=h, l=l, k=k, m=int(mapped == 1)))
o = next(o for o in B if 'Cathédrale' in o.get('name', '')); out['cathedral'] = XZ(o['ring'][:-1])

# ---- hints for the generic city: footprints that are modelled here (centres), and quarters of low houses [ring, most metres, lowest base level or null]
chr_ = Polygon(next(o['ring'] for o in I if 'Chellah' in o.get('name', '') and 'ring' in o)); kas = Polygon(next(o['line'] for o in I if o['class'] == 'city_wall' and len(o.get('line', [])) == 152)); NM = ('Bab El Had', 'Bab Rouah', 'Bab Lamrissa', 'Bab Lakhmiss', 'Borj Mellah', 'Borj Khanzira', 'Borj Sidi Makhlouf', 'Bab Maalga')
sk = [Polygon(o['ring']).centroid.coords[0] for o in B if any(n in o.get('name', '') for n in NM) or chr_.buffer(2).contains(Polygon(o['ring']).centroid) or np.hypot(np.mean(o['ring'], 0)[0] + 659, np.mean(o['ring'], 0)[1] - 1232) < 6]
out['skip'] = [D(u, -v) for u, v in sk]
loop = lambda *q: XZ(q); med = Polygon(max((o['line'] for o in I if 'Médina' in o.get('name', '') and 'line' in o), key=len)); sal = Polygon([(228, 1417), (388, 1183), (572, 770), (1105, 1120), (700, 2190), (560, 2480), (0, 2200)])
out['low'] = [[XZ(kas.simplify(2).exterior.coords), 7.2, 1], [XZ(med.simplify(4).exterior.coords), 10.4, 0], [XZ(sal.exterior.coords), 10.4, 0]]
# ---- trees inside the kasbah wall: the beds of the Andalusian garden are the green of the baked ground picture; the trees themselves and those of the cafe terrace are invented. [x, z, kind 0 orange tree 1 cypress 2 round crown, size]
from PIL import Image
gm = np.asarray(Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data', 'ground_mid.webp')).convert('RGB')).astype(float); gr_ = np.random.default_rng(31); gs = []
for _ in range(9000):
    u, v = gr_.uniform(-815, -742), gr_.uniform(1040, 1142); px, py = int((u + 1228) / 2456 * gm.shape[1]), int((1228 - v) / 2456 * gm.shape[0]); c = gm[py - 1:py + 2, px - 1:px + 2].mean((0, 1)); q = gr_.random(); k = 1 if q < .16 else 2 if q < .24 else 0
    if c[1] < max(c[0], c[2]) + 8 or min(l.distance(Point(u, v)) for _, l in WALLS) < 3.5 or any(np.hypot(u - a, v - b) < (4.3 if k == n == 0 else 3.4) for a, b, n in gs) or any(Polygon(o['ring']).distance(Point(u, v)) < 2.4 for o in B if np.hypot(o['ring'][0][0] - u, o['ring'][0][1] - v) < 90): continue
    gs.append((u, v, k)); out.setdefault('garden', []).append([*D(u, -v), k, int(gr_.uniform(80, 125))])
print('garden trees', len(gs))
# ---- river life. Boats sit off the mapped piers and quays and never on land; positions of single boats are invented
rng = np.random.default_rng(12); used = []
def put(kind, u, v, a, r, m=2.2):
    p = Point(u, v)
    if not river.buffer(-m).contains(p) or any((u - x) ** 2 + (v - y) ** 2 < (r + q) ** 2 for x, y, q in used): return False
    used.append((u, v, r)); out[kind].append([*D(u, -v), int(a * 1000) % 6283]); return True
pier = [o for o in I if o['class'] == 'pier' and np.hypot(*np.mean(o.get('ring') or o['line'], 0)) < 1300]
for o in pier:
    P = o.get('ring') or o['line']; out['pontoons'].append([int('ring' in o)] + XZ(P[:-1] if 'ring' in o else P)); used += [(*LineString(P).interpolate(q).coords[0], 1.) for q in np.arange(0, LineString(P).length, 3)]
for o in pier:                                                            # marina: berths both sides, some empty
    if 'line' in o and min(p[0] for p in o['line']) > 200 and max(p[0] for p in o['line']) < 460 and np.mean(o['line'], 0)[1] > 440:
        L = LineString(o['line']); d = np.subtract(o['line'][-1], o['line'][0]) / L.length; n = np.array([-d[1], d[0]])
        for s in np.arange(5, L.length - 2, 4.6):
            for q in (-1, 1):
                if rng.random() < (.58 if L.coords[0][0] > 262 else .22): p = np.array(L.interpolate(s).coords[0]) + n * q * 6.8; put('yachts', *p, np.arctan2(n[1] * q, n[0] * q) + rng.normal(0, .04), 1.5, 1.)
bank = river.boundary
def along(u0, v0, u1, v1, n, off, spread):                               # rowing boats lying off a bank between two points
    a, b = bank.project(Point(u0, v0)), bank.project(Point(u1, v1)); k = tries = 0
    while k < n and tries < 400:
        tries += 1; s = a + (b - a) * rng.random(); p = np.array(bank.interpolate(s).coords[0]); q = np.array(bank.interpolate(s + 1).coords[0]) - p; m = np.array([-q[1], q[0]]); m = m if river.contains(Point(p + m * 3)) else -m; r = off + rng.random() ** 1.6 * spread
        k += put('boats', *(p + m * r), np.arctan2(q[1], q[0]) + rng.normal(0, .5), 3.1)
bank = river.simplify(.1).boundary; bank = max(bank.geoms, key=lambda g: g.length) if bank.geom_type != 'LineString' else bank
along(-420, 610, -250, 520, 16, 7, 8); along(-60, 340, 60, 285, 12, 7, 7); along(120, 255, 250, 200, 7, 7, 8); along(-470, 770, -330, 760, 12, 7, 9); along(-150, 600, 90, 420, 9, 7, 9); along(610, 235, 780, 160, 20, 5, 26); along(840, 80, 960, -60, 8, 4, 9)
out['cross'] = [XZ([(-235, 612), (-262, 556)]), XZ([(96, 300), (140, 366)])]       # the ferry landings mapped on either bank
json.dump(out, open('public/data/landmarks.json', 'w'), ensure_ascii=False, separators=(',', ':'), default=float)
print({k: len(v) for k, v in out.items()}, os.path.getsize('public/data/landmarks.json') // 1024, 'KB')
