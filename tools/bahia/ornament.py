"""The ornament of the Bahia, drawn by rule: glazed tile, carved plaster, painted cedar. python ornament.py <out folder> [name ...]   K=.5 for half the size
Every pattern is constructed (stars by polygons in contact and by star polygons, leaves by curves). Photographs were looked at for the kinds, the colours and the proportions; none of their pixels is in here."""
import sys, os, json, math, cv2, numpy as np, skia
from draw import *
K = float(os.environ.get('K', 1)); OUT = sys.argv[1] if len(sys.argv) > 1 else '.'; ALL = {}
def make(f): ALL[f.__name__] = f; return f
WHITE, CREAM, BLACK, GREEN, BLUE, OCHRE, TURQ, RED = '#e6e0cf', '#dccfae', '#1c1a1d', '#1f5a3a', '#26488c', '#c58a22', '#3f8f86', '#8c2c1e'

# ---------------------------------------------------------------- glazed tile
def zellij(s, polys, colour, seed, gap=.0011, dome=.0011, grout='#a89c86'):
    """cut pieces of glazed tile, each with its own tone, tilt and slightly worn edge, set in lime"""
    r = np.random.default_rng(seed); s.paint(np.ones_like(s.z), grout); s.z[:] = 0; by = {}
    for p in polys:
        k = colour(p); k and by.setdefault(k, []).append(p)
    gx, gy = np.meshgrid(np.arange(s.W) / s.ppm, (s.H - 1 - np.arange(s.H)) / s.ppm)
    tone = np.ones_like(s.z); cid = np.zeros((s.H, s.W, 4), np.float32)
    L = [(k, p, r.random(3)) for k, ps in by.items() for p in ps]
    seen = {}
    def tint(c):
        for k, p, q in L:
            key = (round(p.centroid.x / s.w * 900) % 900, round(p.centroid.y / s.h * 900) % 900); v = seen.setdefault(key, q); g = p.buffer(-gap / 2, join_style=2)
            for h in (g.geoms if hasattr(g, 'geoms') else [g]):
                if not h.is_empty: c.drawPath(path(ring(h)), skia.Paint(AntiAlias=False, Color4f=skia.Color4f(float(v[0]), float(v[1]), float(v[2]), 1)))
    cid = s.ink(tint, aa=False); on = cid[..., 3] > .5
    for k, ps in by.items():
        def d(c):
            for p in ps:
                g = p.buffer(-gap / 2, join_style=2)
                for h in (g.geoms if hasattr(g, 'geoms') else [g]):
                    if not h.is_empty: c.drawPath(path(ring(h)), fill(c))
        s.paint(s.mask(d), k)
    v = cid[..., :3]; n1, n2 = noise(s.z.shape, 60, seed + 3, 3), noise(s.z.shape, 9, seed + 4, 3)
    s.c *= np.where(on, np.exp((v[..., 0] - .5) * .34 + n1 * .05 + n2 * .05), 1.)[..., None]; s.c *= np.where(on[..., None], np.exp((v[..., 1:2] - .5) * np.float32([.12, .02, -.14])), 1.)
    d = s.dist(on.astype(np.float32)); edge = np.clip(d / .0022, 0, 1); s.z = np.where(on, dome * (1 - (1 - edge) ** 2) + (v[..., 1] - .5) * .0007 + ((v[..., 1] - .5) * np.sin(gx * 60 + v[..., 0] * 9) + (v[..., 2] - .5) * np.sin(gy * 60 + v[..., 0] * 7)) * .0004 + n2 * .00009, 0)
    worn = (np.clip(1 - d / .0016, 0, 1) * (n1 > .9) * on)[..., None]; s.c = s.c * (1 - worn * .7) + np.float32(lin(hexa('#a8795a'))) * worn * .7   # chipped glaze shows the clay
    s.c *= np.where(on, 1, .75 + .1 * n1)[..., None]; return s

@make
def z_khatam():
    """dado: eight-pointed stars and their crosses, the plainest and commonest of all"""
    a = .098; n = 4; s = Sheet(a * n, a * n, 1024 * K); q = []; h = a / 2; B = box(-a, -a, a * (n + 1), a * (n + 1)); lines = []
    P = []
    for i in range(-1, n + 1):
        for j in range(-1, n + 1): P.append(Polygon(star(i * a + h, j * a + h, h, 8, h * .7654, math.pi / 8 * 0)))
    rest = B.difference(unary_union([p.buffer(1e-5, join_style=2) for p in P])); P += [g for g in rest.geoms if g.area < a * a]
    def col(p):
        i, j = round((p.centroid.x - h) / a, 2), round((p.centroid.y - h) / a, 2)
        if abs(i - round(i)) < .2 and abs(j - round(j)) < .2: return [WHITE, GREEN, WHITE, BLUE][(round(i) + 2 * round(j)) % 4] if (round(i) + round(j)) % 2 else [OCHRE, BLACK][round(i) % 2 ^ (round(j) // 2) % 2]
        return CREAM
    return zellij(s, P, col, 5)

def octo(a, n, ang, delta=0.):
    """stars and rosettes over octagons and squares; a: distance between octagons"""
    e = a * (math.sqrt(2) - 1); L = []
    for i in range(-1, n + 1):
        for j in range(-1, n + 1):
            x, y = (i + .5) * a, (j + .5) * a; L += contact(ngon(x, y, a / 2 / math.cos(math.pi / 8), 8, math.pi / 8), ang, delta); L += contact(ngon(x + a / 2, y + a / 2, e / math.sqrt(2), 4, 0), ang, delta)
    return L

def rosette(cx, cy, R, n, turn=0., ks=(5, 6, 7)):
    L = []
    for k in ks: L += chords(cx, cy, R, n, k, turn)
    return L

@make
def z_sixteen():
    """panels: rosettes of sixteen petals with stars of eight between them"""
    a = .56; s = Sheet(a, a, 1536 * K); B = box(-.02, -.02, a + .02, a + .02); L = []
    R = a / 2; c = (a / 2, a / 2)
    for o in ((0, 0), (a, 0), (0, a), (a, a)): L += chords(*o, R * .60, 8, 3, 0) + chords(*o, R * .60, 8, 2, 0)[:0]
    D = Point(*c).buffer(R * 1.0, 64); C = [ (Polygon(ngon(*c, R, 16, math.pi / 16 * 0))) ]
    inner = cells(chords(*c, R, 16, 7) + chords(*c, R, 16, 6) + chords(*c, R, 16, 5), C[0])
    core = [p for p in inner if p.contains(Point(*c))][0]; r0 = math.sqrt(core.area / math.pi); eye = Polygon(star(*c, r0 * .93, 16, r0 * .62)); hub = Polygon(star(*c, r0 * .46, 8)); inner = [p for p in inner if p is not core] + [core.difference(eye), eye.difference(hub), hub]
    outer = []
    for o in ((0, 0), (a, 0), (0, a), (a, a)):
        S = Polygon(star(*o, R * .62, 8, None, 0)); S2 = Polygon(star(*o, R * .36, 8, None, math.pi / 8)); outer += [g for g in [S2, S.difference(S2)]]
    rest = box(-R, -R, a + R, a + R).intersection(box(0, 0, a, a)).difference(unary_union(C + [o for o in outer]))
    P = inner + outer
    def split(p): return [p]
    if hasattr(rest, 'geoms'): P += [g for g in rest.geoms if g.area > 1e-6]
    elif not rest.is_empty: P.append(rest)
    P += []
    def col(p):
        if p.equals(inner[-1]): return OCHRE
        if p.equals(inner[-2]): return WHITE
        if p.equals(inner[-3]): return GREEN
        x, y = p.representative_point().x, p.representative_point().y; d = math.hypot(p.centroid.x - c[0], p.centroid.y - c[1]) / R; A = p.area / (a * a) * 1e4
        for o in ((0, 0), (a, 0), (0, a), (a, a)):
            q = math.hypot(x - o[0], y - o[1])
            if d > .98 or q < R * .62:
                if p.equals(outer[0]): pass
                if p.contains(Point(*o)) or (p.distance(Point(*o)) < 1e-6): return OCHRE
                if q < R * .62 and d > .95: return WHITE
        if d > .97: return GREEN
        t = round(d, 2); return zcol(t, A)
    ringz = sorted({round(math.hypot(p.centroid.x - c[0], p.centroid.y - c[1]) / R, 2) for p in inner}); pal = [BLACK, WHITE, BLUE, WHITE, OCHRE, WHITE, GREEN, WHITE, BLACK, WHITE, BLUE, WHITE, GREEN, WHITE, BLACK, WHITE]
    def zcol(t, A): i = min(range(len(ringz)), key=lambda k: abs(ringz[k] - t)); return pal[i % len(pal)]
    return zellij(s, P, col, 7, gap=.0009)

@make
def z_floor():
    """floors: small squares on the diagonal, white and green with black"""
    a = .052; n = 8; d = a * math.sqrt(2); s = Sheet(d * n / 2, d * n / 2, 1024 * K); P = []; m = {}
    for i in range(-2, n + 2):
        for j in range(-2, n + 2):
            x, y = i * d / 2, j * d / 2
            if (i + j) % 2 == 0: p = Polygon([(x + d / 2, y), (x, y + d / 2), (x - d / 2, y), (x, y - d / 2)]); P.append(p); m[(round(x, 4), round(y, 4))] = (i % n, j % n)
    def col(p): i, j = m[(round(p.centroid.x, 4), round(p.centroid.y, 4))]; u, v = (i + j) // 2 % 4, (i - j) // 2 % 4; return GREEN if u == 0 and v % 2 == 0 else BLACK if u == 2 and v % 2 == 1 else WHITE
    return zellij(s, P, col, 11, gap=.0016, dome=.0009)

@make
def z_merlon():
    """the stepped crest that ends a dado: black on white"""
    a = .085; h = .115; s = Sheet(a * 4, h, 1024 * K); P = []; u = a / 6
    for i in range(-1, 5):
        x = i * a; M = Polygon([(x + u * p, h * q) for p, q in ((0, .0), (6, .0), (6, .14), (5, .14), (5, .34), (4.1, .34), (4.1, .54), (3.4, .54), (3, .72), (2.6, .54), (1.9, .54), (1.9, .34), (1, .34), (1, .14), (0, .14))]); P.append(M)
    up = [Polygon([(x, h - y) for x, y in ring(p)][::-1]) for p in P]; rest = box(-a, 0, a * 5, h * .86).difference(unary_union(P)); W = [g for g in (rest.geoms if hasattr(rest, 'geoms') else [rest])]; band = [box(i * a / 2, h * .87, (i + 1) * a / 2, h * .995) for i in range(-1, 10)]
    ids = {id(p) for p in P}
    return zellij(s, P + W + band, lambda p: BLACK if id(p) in ids else GREEN if p.centroid.y > h * .86 else WHITE, 13)

@make
def z_strip():
    """a plain running band of small lozenges, for edges of floors and basins"""
    a = .06; s = Sheet(a * 8, a, 1024 * K); P = []
    for i in range(-1, 9): x = i * a; P += [Polygon([(x, a / 2), (x + a / 2, a * .04), (x + a, a / 2), (x + a / 2, a * .96)]), Polygon([(x + a / 2, a * .04), (x + a * 1.5, a * .04), (x + a, a / 2)]), Polygon([(x + a / 2, a * .96), (x + a * 1.5, a * .96), (x + a, a / 2)])]
    return zellij(s, P, lambda p: (BLUE if round(p.centroid.x / a - .5) % 2 else BLACK) if abs(p.centroid.y - a / 2) < .003 else WHITE, 17)

# ---------------------------------------------------------------- carved plaster
GROUND_ = '#bb9a7c'
def plaster(s, seed, tone='#f3eee4', grime=.9, wide=.0021):
    n = noise(s.z.shape, 70, seed, 3); q = max(1, int(round(wide * s.ppm))); s.z = blur(cv2.dilate(np.pad(s.z, 12, mode='wrap'), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * q + 1, 2 * q + 1)))[12:-12, 12:-12], .8); top = np.percentile(s.z, 97) + 1e-9; t = np.clip((s.z / top - .10) / .22, 0, 1)[..., None]; t = t * t * (3 - 2 * t); s.z += n * .00012; s.c = np.float32(lin(hexa(GROUND_))) * (1 - t) + np.float32(lin(hexa(tone))) * t; s.hollow(grime * .72); s.age(seed + 1, .035, .01); return s
def line_(s, m, col='#3b5ca8', k=.8): s.paint(m * np.clip(1.15 - .3 * noise(s.z.shape, 12, 5), .25, 1), col, k); return s
def leaf(x, y, l, a, w=.34, bend=.35):
    """half a palmette: a leaf that curls to one side"""
    c, q = math.cos(a), math.sin(a); f = lambda u, v: (x + u * l * c - v * l * q, y + u * l * q + v * l * c)
    A = bez(f(0, 0), f(.25, w * .9), f(.7, w * 1.05 + bend * .2), f(1, bend)); B = bez(f(1, bend), f(.72, w * .15), f(.35, -w * .55), f(0, 0)); return np.vstack([A, B])
def scroll(x, y, r, a, turns=1.15, sgn=1, n=46):
    t = np.linspace(0, 1, n); R = r * (1 - .80 * t); T = a + sgn * t * turns * TAU; return np.stack([x + R * np.cos(T), y + R * np.sin(T)], 1)

@make
def s_sebka():
    """walls and spandrels: a net of ogee straps, and in every mesh a palmette on a ground of scrolls"""
    a, b = .30, .42; s = Sheet(a, b, 1152 * K); strap, low, mid = [], [], []
    def og(cx, cy):
        for sx in (-1, 1):
            for sy in (-1, 1): strap.append([(cx + sx * u, cy + sy * v) for u, v in np.vstack([bez((0, b / 2), (.020, b * .43), (.028, b * .385), (.050, b * .36), 14), bez((.050, b * .36), (.095, b * .33), (.075, b * .235), (a * .335, b * .215), 14), bez((a * .335, b * .215), (a * .47, b * .19), (a * .40, b * .06), (a / 2, 0), 14)])])
    M = [(0, 0), (a, 0), (0, b), (a, b), (a / 2, b / 2)]
    for m in M: og(*m)
    for cx, cy in M:
        for g in (-1, 1):
            f = lambda P: np.array([((cx + g * (x - 0)), cy + y) for x, y in P])
            low += [f(scroll(.052, -.040, .036, math.pi, 1.25, -1)), f(scroll(.040, .062, .030, -math.pi / 2, 1.2, 1)), f(scroll(.030, -.118, .024, math.pi, 1.2, -1)), f(bez((0, -.19), (.0, -.12), (.02, -.09), (.016, -.04))), f(bez((.016, -.04), (.01, .0), (.03, .02), (.040, .032))), f(scroll(.098, .012, .022, 0, 1.1, 1))]
            mid += [f(leaf(0, -.022, .098, math.pi / 2 - .30, .34, -.32)), f(leaf(.006, -.030, .080, math.pi / 2 - 1.05, .30, .42)), f(leaf(.004, -.062, .060, -.10, .30, .38)), f(leaf(.0, .088, .052, math.pi / 2 - .5, .35, -.3)), f(leaf(.082, .030, .036, 1.1, .4, .3)), f(leaf(.078, -.050, .040, -.9, .4, -.35)), f(leaf(.0, -.098, .046, -1.0, .36, .3))]
    lo = s.mask(lambda c: [c.drawPath(path(p, False), pen(.0062)) for p in low]); mi = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in mid]); up = s.mask(lambda c: [c.drawPath(path(p, False), pen(.0150)) for p in strap]); groove = s.mask(lambda c: [c.drawPath(path(p, False), pen(.0030)) for p in strap])
    vein = s.mask(lambda c: [c.drawPath(path(p[4:20] * .55 + p[44:28:-1] * .45, False), pen(.0016)) for p in mid])
    s.raise_(lo, .0060, .0030); s.raise_(mi, .0105, .0060); s.z -= vein * .0026 * (mi > .5) * (up < .5); s.raise_(up, .0155, .0032); s.z -= groove * .0022
    return plaster(s, 21)

@make
def s_strap():
    """broad friezes: interlaced straps round eight-pointed stars, with a boss in every star"""
    a = .26; s = Sheet(a, a, 1024 * K); L = octo(a, 1, math.radians(67.5)); L = [(p, q) for p, q in L]; w = .0125
    up = s.mask(lambda c: [c.drawPath(path([p, q], False), pen(w)) for p, q in L]); gr = s.mask(lambda c: [c.drawPath(path([p, q], False), pen(.0026)) for p, q in L])
    hub = [(a / 2, a / 2), (0, 0), (a, 0), (0, a), (a, a)]; tr = []
    for x, y in hub[:1]:
        for i in range(8): t = TAU * i / 8 + math.pi / 8; tr += [scroll(x + math.cos(t) * .098, y + math.sin(t) * .098, .014, t + math.pi, 1.1, g) for g in (-1, 1)]
    lo = s.mask(lambda c: [c.drawPath(path(p, False), pen(.0036)) for p in tr] + [c.drawPath(path(star(*h, .030, 8)), pen(.004)) for h in hub]); s.raise_(lo, .0045, .0018)
    s.raise_(up, .0115, .0034); s.z -= gr * .0026
    b = s.mask(lambda c: [c.drawCircle(x, y, .0205 if i == 0 else .017, fill(c)) for i, (x, y) in enumerate(hub)]); s.raise_(b, .0165, .0190); return plaster(s, 25)

@make
def s_band():
    """a running band between two beads: knots, and a blank field where the palace has writing"""
    a, h = .48, .15; s = Sheet(a, h, 1024 * K); x0, x1 = .012, h - .012; L = []
    edge = lambda c: [c.drawRect(skia.Rect(-1, y - .004, 2, y + .004), fill(c)) for y in (.006, h - .006, .030, h - .030)]
    s.raise_(s.mask(edge), .010, .004); beads = s.mask(lambda c: [c.drawCircle(i * a / 30 + a / 60, y, .0052, fill(c)) for i in range(-1, 31) for y in (.018, h - .018)]); s.raise_(beads, .009, .0052)
    A = []
    for cx in (a * .25, a * .75):
        for g in (-1, 1):
            for v in (-1, 1): A += [np.array([(cx + g * x, h / 2 + v * y) for x, y in P]) for P in (bez((.0, .036), (.045, .036), (.045, 0), (.075, 0)), bez((0, .012), (.03, .012), (.05, .036), (.118, .034)), scroll(.090, .020, .013, -math.pi / 2, 1.1, 1))]
    s.raise_(s.mask(lambda c: [c.drawPath(path(p, False), pen(.0082)) for p in A]), .0088, .0035); plaster(s, 27); return line_(s, s.mask(lambda c: [c.drawRect(skia.Rect(-1, y - .0032, 2, y + .0032), fill(c)) for y in (.030, h - .030)]))

@make
def s_lace():
    """borders of arches: a pierced net of lozenges"""
    a = .12; s = Sheet(a * 2, a, 768 * K); L = []; n = 4; d = a / n
    for i in range(-n, 3 * n + 1): L += [((i * d, 0), ((i + n) * d, a)), ((i * d, 0), ((i - n) * d, a))]
    s.raise_(s.mask(lambda c: [c.drawPath(path(l, False), pen(.0062)) for l in L]), .0085, .003); k = s.mask(lambda c: [c.drawPath(path(star(i * d, j * d, .0088, 8)), fill(c)) for i in range(-1, 2 * n + 1) for j in range(0, n + 1)]); s.raise_(k, .0105, .004); return plaster(s, 29, grime=1.1)

@make
def s_painted():
    """spandrels in colour: palmettes in red, green and blue among carved stems"""
    a, b = .40, .46; s = Sheet(a, b, 1280 * K); st, lv, hp, hq = [], [], [], []
    heart = lambda x, y, r: np.vstack([bez((x, y - r), (x + r * 1.3, y - r * .1), (x + r * .9, y + r), (x, y + r * .45)), bez((x, y + r * .45), (x - r * .9, y + r), (x - r * 1.3, y - r * .1), (x, y - r))])
    palm = lambda x, y, r: np.vstack([bez((x, y - r * 1.1), (x + r * 1.1, y - r * .7), (x + r * .55, y + r * .35), (x, y + r * 1.35)), bez((x, y + r * 1.35), (x - r * .55, y + r * .35), (x - r * 1.1, y - r * .7), (x, y - r * 1.1))])
    for cx, cy in ((a / 2, b / 2), (0, 0), (a, 0), (0, b), (a, b)):
        for g in (-1, 1):
            f = lambda P: np.array([(cx + g * x, cy + y) for x, y in P])
            st += [f(bez((0, -.135), (.085, -.125), (.115, -.045), (.060, -.012))), f(bez((.060, -.012), (.005, .020), (.050, .075), (.0, .115))), f(scroll(.094, .060, .030, -math.pi / 2, 1.2, 1)), f(bez((.082, -.075), (.125, -.055), (.125, .01), (.094, .030))), f(scroll(.150, -.020, .024, math.pi, 1.2, -1)), f(bez((.110, .0), (.115, -.02), (.12, -.02), (.126, -.02))), f(scroll(.036, -.080, .022, math.pi / 2, 1.2, 1)), f(scroll(.045, .125, .024, -math.pi / 2, 1.2, 1)), f(scroll(.128, -.120, .026, math.pi / 2, 1.2, -1)), f(scroll(.150, .118, .022, 0, 1.2, 1))]
            lv += [f(leaf(.012, -.105, .060, 1.0, .34, .3)), f(leaf(.088, -.040, .052, 2.0, .38, -.3)), f(leaf(.026, .050, .058, .3, .36, .35)), f(leaf(.110, -.080, .048, -.5, .38, .3)), f(leaf(.070, .095, .052, .9, .36, -.3)), f(leaf(.125, .035, .050, .7, .36, .3)), f(leaf(.0, .120, .052, .9, .3, .35)), f(leaf(.160, .055, .044, 1.9, .4, .3)), f(leaf(.060, -.170, .044, .2, .4, -.3))]
            hp.append(palm(cx + g * .150, cy - .072 * 0 + .085 * 0 - .075, .022)); hq.append(palm(cx + g * .150, cy - .074, .014))
        hp.append(palm(cx, cy - .040, .040)); hq.append(palm(cx, cy - .040, .028))
    ground = s.mask(lambda c: [c.drawCircle((i + .5 * (j % 2)) * a / 36, j * b / 42, .0021, fill(c)) for i in range(37) for j in range(43)]); lo = s.mask(lambda c: [c.drawPath(path(p, False), pen(.0092)) for p in st]); le = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in lv]); he = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in hp]); hi = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in hq]); vn = s.mask(lambda c: [c.drawPath(path(p[4:20] * .55 + p[44:28:-1] * .45, False), pen(.0018)) for p in lv])
    s.z -= ground * .0022; s.raise_(lo, .0090, .0040); s.raise_(le, .0110, .0060); s.z -= vn * .0022 * (le > .5); s.raise_(he, .0140, .0050); s.z -= (hi > .5) * .0035; plaster(s, 31, '#e9e1d1'); r = noise(s.z.shape, 14, 3); q = lambda P: s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in P])
    w = np.clip(1.25 - .35 * r, .3, 1); s.paint(q([p for i, p in enumerate(hq) if i % 3 == 2]) * w, '#8f2a26', .9); s.paint(q([p for i, p in enumerate(hq) if i % 3 != 2]) * w, '#2f4f9d', .85); s.paint(q([p[3:-3] for i, p in enumerate(lv) if i % 9 in (1, 5)]) * w, '#27604a', .85); s.paint(ground * (lo < .5) * (le < .5) * (he < .5), '#7d705e', .5); return s

# ---------------------------------------------------------------- painted cedar
W_, R_, G_, B_, Y_, D_, O_ = '#e9e1cd', '#8f221c', '#2f5338', '#4f74c0', '#d39a26', '#33211f', '#b9611c'
def boards(s, seed, n=3, along='x', crack=1.):
    """cedar under paint: joints between boards, long grain, hair cracks, wear down to the wood, lamp soot"""
    H, W = s.z.shape; g = noise((H, W), (90, 5) if along == 'x' else (5, 90), seed, 4); w = noise((H, W), 7, seed + 1, 5); f = noise((H, W), 60, seed + 2, 3)
    s.z += g * .00010; s.c *= np.exp(.045 * g + .05 * w)[..., None]
    if n:
        for i in range(n):
            k = int((i + .5) / n * (H if along == 'x' else W)); t = max(1, int(.0011 * s.ppm)); sl = (slice(k, k + t), slice(None)) if along == 'x' else (slice(None), slice(k, k + t)); s.c[sl] *= .25; s.z[sl] -= .002
    m = np.clip((w * .6 + f * .55 + g * .35 - 1.75) * 2.2, 0, 1) * crack; s.c = s.c * (1 - m[..., None] * .8) + np.float32(lin(hexa('#8a5630'))) * m[..., None] * .8; return s
def flower(c, x, y, r, col, eye=R_, n=8, turn=0., line=D_, kind=0):
    lw = r * .07
    if kind == 1:   # a daisy with pointed petals
        for i in range(n):
            t = turn + TAU * i / n; P = np.vstack([bez((x, y), (x + r * .55 * math.cos(t - .42), y + r * .55 * math.sin(t - .42)), (x + r * .9 * math.cos(t - .16), y + r * .9 * math.sin(t - .16)), (x + r * math.cos(t), y + r * math.sin(t)), 8), bez((x + r * math.cos(t), y + r * math.sin(t)), (x + r * .9 * math.cos(t + .16), y + r * .9 * math.sin(t + .16)), (x + r * .55 * math.cos(t + .42), y + r * .55 * math.sin(t + .42)), (x, y), 8)]); c.drawPath(path(P), fill(c, col)); c.drawPath(path(P), pen(lw, line))
    else:
        for i in range(n):
            t = turn + TAU * i / n; q = r * .30 * (8 / n) ** .7; c.drawCircle(x + (r - q) * math.cos(t), y + (r - q) * math.sin(t), q, fill(c, col)); c.drawCircle(x + (r - q) * math.cos(t), y + (r - q) * math.sin(t), q, pen(lw, line))
        c.drawCircle(x, y, r * .70, fill(c, col))
        for i in range(n): t = turn + TAU * (i + .5) / n; c.drawPath(path([(x + r * .3 * math.cos(t), y + r * .3 * math.sin(t)), (x + r * .68 * math.cos(t), y + r * .68 * math.sin(t))], False), pen(lw * .8, line))
    c.drawCircle(x, y, r * .27, fill(c, eye)); c.drawCircle(x, y, r * .27, pen(lw, line)); c.drawCircle(x, y, r * .10, fill(c, Y_ if eye != Y_ else R_))
def foliage(c, x, y, l, a, col=G_, bend=.35, w=.34, eye=None):
    P = leaf(x, y, l, a, w, bend); c.drawPath(path(P), fill(c, col)); c.drawPath(path(P), pen(l * .035, D_)); M = P[4:22] * .5 + P[44:26:-1] * .5; c.drawPath(path(M, False), pen(l * .03, D_ if not eye else eye))
def stem(c, P, w=.0045, col='#4b3530'): c.drawPath(path(P, False), pen(w, col))

@make
def c_floral():
    """a coffer: a tree of flowers on white, the same left and right"""
    a = .62; s = Sheet(a, a, 1280 * K, W_); m = a / 2; r = np.random.default_rng(3)
    def d(c):
        c.drawRect(skia.Rect(0, 0, a, a), fill(c, O_)); c.drawRect(skia.Rect(.022, .022, a - .022, a - .022), fill(c, W_)); c.drawRect(skia.Rect(.030, .030, a - .030, a - .030), pen(.002, D_))
        for g in (-1, 1):
            f = lambda P: np.array([(m + g * x * .93, .02 + y * .94) for x, y in P]); fl = lambda x, y, r, *q, **k: flower(c, m + g * x * .93, .02 + y * .94, r * .98, *q, **k)
            def lf(x, y, l, t, col=G_, b=.35, **k): foliage(c, m + g * x * .93, .02 + y * .94, l * 1.08, t if g > 0 else math.pi - t, col, b * g, .40 * g, **k)
            stem(c, f(bez((.004, .045), (.02, .17), (.23, .18), (.262, .34))), .006); stem(c, f(bez((.262, .34), (.275, .44), (.20, .50), (.075, .47))), .0045); stem(c, f(bez((.03, .13), (.07, .25), (.06, .36), (.13, .43)))); stem(c, f(bez((.10, .185), (.20, .15), (.24, .12), (.262, .075))), .0035); stem(c, f(bez((.0, .05), (.002, .2), (-.002, .4), (.0, .52))))
            stem(c, f(bez((.2, .235), (.17, .3), (.19, .33), (.182, .34))), .0035)
            for x, y, l, t, b in ((.03, .095, .085, .35, .4), (.10, .165, .10, 1.35, -.35), (.165, .20, .085, .25, .35), (.245, .275, .07, 2.3, .3), (.262, .36, .075, .9, .3), (.235, .43, .08, 2.6, -.3), (.15, .485, .07, -1.0, .3), (.05, .28, .075, 1.0, .35), (.062, .345, .07, 2.4, -.35), (.10, .41, .065, -.1, .35), (.20, .13, .06, .9, .3), (.012, .21, .065, .95, .35), (.012, .40, .06, .6, .35), (.09, .235, .06, .1, -.3)): lf(x, y, l, t, G_ if (x * 100) % 2 < 1.4 else '#3d6b3c', b)
            fl(.262, .062, .030, B_, n=6); fl(.262, .165, .034, Y_, n=6); fl(.255, .505, .036, B_, n=7, kind=1); fl(.132, .432, .036, Y_, n=8); fl(.150, .080, .040, W_, eye=R_, n=9, kind=1); fl(.182, .345, .030, B_, n=6, kind=1); fl(.240, .395, .034, W_, n=8, kind=1); fl(.125, .545, .036, W_, n=8, kind=1); fl(.075, .30, .020, R_, eye=Y_, n=6)
            P = f(np.vstack([bez((.085, .365), (.02, .30), (.045, .20), (.10, .205)), bez((.10, .205), (.125, .22), (.095, .28), (.085, .365))])); c.drawPath(path(P), fill(c, W_)); c.drawPath(path(P), pen(.0022, D_)); c.drawPath(path(f(bez((.085, .35), (.05, .30), (.06, .25), (.09, .215))), False), pen(.004, R_))
        flower(c, m, .43, .050, B_, n=10); flower(c, m, .325, .033, B_, n=7); flower(c, m, .165, .036, Y_, n=7); flower(c, m, .535, .040, Y_, n=10, kind=1)
    s.lay(s.ink(d, False)); e = s.mask(lambda c: c.drawRect(skia.Rect(.022, .022, a - .022, a - .022), fill(c)), False); s.z -= e * .010; s.z = blur(s.z, 2); return boards(s, 41, 3)

@make
def c_beam():
    """the painted beams: along each a chain of lozenges and stars. u runs along the beam, v across it"""
    L, w = .96, .30; s = Sheet(L, w, 1536 * K, R_); b = .155   # v 0..b: the beam's face; b..w: the board between two beams, sunk
    def band(c, y, h, k):
        c.drawRect(skia.Rect(-.1, y, L + .1, y + h), fill(c, W_)); n = 12; e = L / n
        for i in range(-1, n + 1):
            x = (i + .5) * e; c.drawPath(path([(x - e * .42, y + h / 2), (x - e * .22, y + h * .86), (x + e * .22, y + h * .86), (x + e * .42, y + h / 2), (x + e * .22, y + h * .14), (x - e * .22, y + h * .14)]), fill(c, [R_, G_][(i + k) % 2])); c.drawPath(path(star(x, y + h / 2, h * .36, 8)), fill(c, Y_ if (i + k) % 2 else W_)); c.drawPath(path(star(x, y + h / 2, h * .36, 8)), pen(.0009, D_)); c.drawCircle(x + e / 2, y + h / 2, h * .16, fill(c, B_))
        for q in (y, y + h): c.drawPath(path([(-.1, q), (L + .1, q)], False), pen(.0024, D_, 'butt'))
    def d(c):
        band(c, .0, .032, 0); band(c, b - .032, .032, 1); y0, y1 = .036, b - .036; ym = (y0 + y1) / 2; h = y1 - y0
        for i in range(-1, 3):
            x = i * L / 2; c.drawRect(skia.Rect(x, y0, x + L / 2, y1), fill(c, G_)); X0, X1 = x + .085, x + L / 2 - .014
            c.drawRoundRect(skia.Rect(X0, y0 + .004, X1, y1 - .004), h / 2.2, h / 2.2, fill(c, W_)); c.drawRoundRect(skia.Rect(X0 + .005, y0 + .009, X1 - .005, y1 - .009), h / 2.4, h / 2.4, fill(c, D_)); n = 5
            t = np.linspace(X0 + .02, X1 - .02, 60); stem(c, np.stack([t, ym + np.sin((t - X0) / (X1 - X0) * n * math.pi) * h * .20], 1), .0028, '#7fa06a')
            for k in range(n): fx = X0 + (k + .5) / n * (X1 - X0); flower(c, fx, ym, h * .27, [W_, Y_, B_, Y_, W_][k], eye=R_, n=7); foliage(c, fx + .026, ym - .012 * (-1) ** k, .026, .9 * (-1) ** k, '#5f8a4c', .3)
            cx = x + .038; c.drawRect(skia.Rect(x + .006, y0 + .003, x + .070, y1 - .003), fill(c, R_)); c.drawPath(path(star(cx, ym, h * .46, 8)), fill(c, W_)); c.drawPath(path(star(cx, ym, h * .36, 8)), fill(c, B_)); flower(c, cx, ym, h * .20, Y_, n=8)
        yb, wb = b + .012, w - b - .024; c.drawRect(skia.Rect(-.1, b, L + .1, w), fill(c, '#6e1a16'))
        for i in range(-1, 9):
            x = (i + .5) * L / 8; q = b + (w - b) / 2; k = i % 2; flower(c, x, q, .034, [Y_, W_][k], n=8, eye=G_); [foliage(c, x + sx * .034, q, .042, (0 if sx > 0 else math.pi) + .5 * sx * sy, G_ if k else '#6d8a3e', .3 * sx * sy, .34) for sx in (-1, 1) for sy in (-1, 1)]
    s.lay(s.ink(d)); gy = (s.H - 1 - np.arange(s.H))[:, None] / s.ppm * np.ones((1, s.W)); return boards(s, 47, 0)

@make
def c_cornice():
    """the frieze under a ceiling: vases and palmettes on red between two blue lines"""
    a, h = .52, .26; s = Sheet(a, h, 1280 * K, R_)
    def d(c):
        c.drawRect(skia.Rect(-.1, 0, a + .1, h), fill(c, '#7d1f19'))
        for y, w, k in ((0, .016, B_), (.016, .010, W_), (h - .016, .016, B_), (h - .026, .010, W_)): c.drawRect(skia.Rect(-.1, y, a + .1, y + w), fill(c, k))
        for i in range(-1, 3):
            x = (i + .5) * a / 2; y = .040; P = np.vstack([bez((x - .018, y), (x - .05, y + .03), (x - .034, y + .062), (x - .014, y + .070)), bez((x + .014, y + .070), (x + .034, y + .062), (x + .05, y + .03), (x + .018, y))]); c.drawPath(path(P), fill(c, Y_)); c.drawPath(path(P), pen(.0022, D_)); c.drawRect(skia.Rect(x - .022, y + .068, x + .022, y + .078), fill(c, W_)); flower(c, x, y + .034, .015, B_, n=6)
            for g in (-1, 1):
                stem(c, np.array([(x + g * u, v) for u, v in bez((0, .115), (.02, .17), (.09, .20), (.115, .12))]), .003, '#86a05f'); stem(c, np.array([(x + g * u, v) for u, v in bez((0, .115), (.03, .13), (.05, .10), (.07, .075))]), .0025, '#86a05f'); flower(c, x + g * .072, .072, .017, W_, n=7); flower(c, x + g * .062, .180, .019, Y_, n=8, kind=1)
                for u, v, l, t in ((.02, .15, .036, 1.0), (.09, .172, .036, .2), (.105, .14, .032, -1.2), (.05, .112, .030, .5)): foliage(c, x + g * u, v, l, t if g > 0 else math.pi - t, G_ if l > .033 else '#6d8a3e', .3 * g, .34 * g)
            flower(c, x, .185, .030, W_, n=9); X = x + a / 4; P = np.vstack([bez((X, .045), (X + .045, .09), (X + .03, .15), (X, .215)), bez((X, .215), (X - .03, .15), (X - .045, .09), (X, .045))]); c.drawPath(path(P), fill(c, G_)); c.drawPath(path(P), pen(.0024, Y_)); flower(c, X, .105, .020, R_, eye=Y_, n=6)
    s.lay(s.ink(d)); return boards(s, 53, 0)

def bloom(c, x, y, r, n, t0, pal, ln='#dcae58', lw=.0048):
    """a great star: petals round an eye, darts between them"""
    for i in range(n):
        t = t0 + TAU * (i + .5) / n; P = [(x + r * q * math.cos(t + d), y + r * q * math.sin(t + d)) for q, d in ((.66, 0), (.86, -.5 * math.pi / n), (1.04, 0), (.86, .5 * math.pi / n))]; c.drawPath(path(P), fill(c, pal[-1])); c.drawPath(path(P), pen(lw, ln))
    for i in range(n):
        t = t0 + TAU * i / n; w = math.pi / n; P = [(x + r * q * math.cos(t + d * w), y + r * q * math.sin(t + d * w)) for q, d in ((.36, 0), (.50, -.62), (.80, -.60), (1., 0), (.80, .60), (.50, .62))]; c.drawPath(path(P), fill(c, pal[i % (len(pal) - 1)])); c.drawPath(path(P), pen(lw, ln)); Q = [(x + r * q * math.cos(t + d * w), y + r * q * math.sin(t + d * w)) for q, d in ((.52, 0), (.60, -.26), (.76, -.26), (.88, 0), (.76, .26), (.60, .26))]; c.drawPath(path(Q), pen(lw * .6, ln))
    for q, k, inn in ((.40, pal[-1], .78), (.27, '#34493b', .74), (.15, '#b8742a', .7)): P = star(x, y, r * q, n, r * q * inn, t0); c.drawPath(path(P), fill(c, k)); c.drawPath(path(P), pen(lw * .8, ln))
@make
def c_door():
    """a painted leaf of a door: one great star of sixteen points fills the panel, quarters of others stand in its corners, small stars between; a border of flowers runs round it"""
    a = .92; s = Sheet(a, a, 1536 * K, '#5c2a1a'); m = a / 2; e = .085; R = m - e; ln = '#dcae58'
    def d(c):
        c.drawRect(skia.Rect(e, e, a - e, a - e), fill(c, '#7a2f1c')); c.save(); c.clipRect(skia.Rect(e, e, a - e, a - e))
        for i in range(16): t = TAU * (i + .5) / 16; c.drawPath(path([(m + R * .8 * math.cos(t), m + R * .8 * math.sin(t)), (m + R * 1.6 * math.cos(t), m + R * 1.6 * math.sin(t))], False), pen(.0048, ln))
        for x, y in ((e, e), (a - e, e), (e, a - e), (a - e, a - e)): bloom(c, x, y, R * .60, 16, 0, ['#34493b', '#a9521f', '#2c3f4c', '#6b2a1a'])
        bloom(c, m, m, R * .97, 16, 0, ['#a9521f', '#34493b', '#a9521f', '#2c3f4c', '#7a3a1e'])
        for i in range(8): t = TAU * (i + .5) / 8; q = R * (1.20 if i % 1 == 0 else 1); x, y = m + q * math.cos(t), m + q * math.sin(t); P = star(x, y, .036, 8); c.drawPath(path(P), fill(c, '#c07a2a')); c.drawPath(path(P), pen(.004, ln)); flower(c, x, y, .014, '#d8cdb0', n=6)
        c.restore()
        for x0, y0, x1, y1 in ((e - .008, e - .008, a - e + .008, e + .004), (e - .008, a - e - .004, a - e + .008, a - e + .008), (e - .008, e, e + .004, a - e), (a - e - .004, e, a - e + .008, a - e)): c.drawRect(skia.Rect(x0, y0, x1, y1), fill(c, '#c9912f'))
        for i in range(11):
            u = e / 2 + (a - e) * i / 11
            for x, y in ((u, e / 2), (a - u, a - e / 2), (e / 2, a - u), (a - e / 2, u)): [foliage(c, x, y, .040, t_, G_ if i % 2 else '#6d7a3a', .3, .4) for t_ in (.5, 2.4, 4.2)]; flower(c, x, y, .021, ['#b8452c', '#c98f36', '#d8cdb0'][i % 3], n=7, eye=Y_ if i % 3 == 0 else R_)
    s.lay(s.ink(d, False)); g = s.c @ np.float32([.3, .6, .1]); s.z = blur((g > .22).astype(np.float32), 1.2) * .003; s.hollow(.5); boards(s, 59, 3, 'y', .8); y = (s.c @ np.float32([.3, .6, .1]))[..., None]; s.c = (s.c * .70 + y * np.float32([1.12, .98, .72]) * .30) * .88; return s.age(60, .09, .03, 3)   # smoked and rubbed: old red, olive, dull gold

@make
def w_cedar():
    a = .9; s = Sheet(a, a, 1024 * K, '#64452c'); g = noise(s.z.shape, (3, 70), 61, 5); f = noise(s.z.shape, (8, 220), 62, 3); s.z = g * .0003 + f * .00012; s.c *= np.exp(.13 * g + .08 * f)[..., None]; boards(s, 63, 5, 'y', 0); return s.age(64, .08, .03)

# ---------------------------------------------------------------- the quiet surfaces between
@make
def p_tadelakt():
    """walls: lime plaster rubbed with a stone, clouded, hair-cracked"""
    a = 2.4; s = Sheet(a, a, 1024 * K, '#efebe1'); n, m, f = noise(s.z.shape, 3, 71, 6), noise(s.z.shape, 22, 72, 4), noise(s.z.shape, (30, 12), 73, 4); s.z = n * .0012 + m * .00035 + f * .00012; s.c *= np.exp(.008 * n + .010 * m)[..., None]; r = np.random.default_rng(74); cr = []
    for i in range(22):
        x, y = r.random(2) * a; t = r.random() * TAU; P = [(x, y)]
        for k in range(26): t += r.normal() * .5; x += math.cos(t) * .02; y += math.sin(t) * .02; P.append((x, y))
        cr.append(P)
    k = s.mask(lambda c: [c.drawPath(path(p, False), pen(.0016)) for p in cr]); s.c *= (1 - .22 * k)[..., None]; s.z -= k * .0006; return s

@make
def f_marble():
    """floors of the courts: slabs of white marble, worn, each with its own veins"""
    a = 2.4; n = 4; s = Sheet(a, a, 1536 * K, '#cfcac0'); r = np.random.default_rng(81); q = s.W // n; e = a / n; H, W = s.z.shape
    v, u, w = noise((H, W), 4, 82, 6), noise((H, W), 9, 83, 6), noise((H, W), 60, 84, 3)
    for i in range(n):
        for j in range(n):
            sl = (slice(j * q, (j + 1) * q), slice(i * q, (i + 1) * q)); t = r.random(); vv = np.roll(np.rot90(v, r.integers(4)), r.integers(0, W, 2), (0, 1))[sl]; vein = np.exp(-(vv * 7) ** 2) * (.35 + .65 * (np.roll(u, 99 * i + 31 * j, 0)[sl] > 0)); base = (1 + (t - .5) * .16) * (1 - .20 * vein) * np.exp(.03 * u[sl]); s.c[sl] *= base[..., None] * np.exp(np.float32([.02, 0, -.03]) * (r.random() - .3)); s.z[sl] = (r.random() - .5) * .0010 + r.normal() * .0006 * np.linspace(-1, 1, q)[:, None] + r.normal() * .0006 * np.linspace(-1, 1, q)[None]
    j = s.mask(lambda c: [c.drawPath(path(p, False), pen(.004)) for i in range(n + 1) for p in ([(i * e, 0), (i * e, a)], [(0, i * e), (a, i * e)])]); s.c = s.c * (1 - j[..., None] * .75) + np.float32(lin(hexa('#6e6353'))) * j[..., None] * .75; s.z -= j * .002; s.z += w * .00007 + u * .0002; return s.age(85, .03, .02, 2)

@make
def f_bejmat():
    """floors of rooms and galleries: narrow bricks of fired clay, herringbone, with glazed ones among them"""
    b, l = .052, .156; m = 6; a = b * m; s = Sheet(a * math.sqrt(1), a, 1024 * K, '#8f8068'); P = []; ids = {}
    for i in range(-8, 14):
        for j in range(-8, 14):
            k = (i - j) % 6
            if k == 0: P.append(box(i * b, j * b, i * b + l, j * b + b))
            if k == 5: P.append(box(i * b, j * b, i * b + b, j * b + l))
    r = np.random.default_rng(5); T = ['#a8623c', '#b0704a', '#9c5636', '#b67a54', '#a25c3a']
    zellij(s, P, lambda p: T[(round(p.centroid.x / b * 2) % 12 * 7 + round(p.centroid.y / b * 2) % 12 * 5) % 5], 87, gap=.0032, dome=.0012, grout='#8d7f69'); return s.age(88, .05, .03)

@make
def r_tile():
    """roofs: half-round tiles of green glaze, row over row"""
    a, l = .60, .60; n, m = 5, 3; s = Sheet(a, l, 1024 * K, '#6d7a62'); x = (np.arange(s.W) + .5) / s.ppm; y = (s.H - .5 - np.arange(s.H)) / s.ppm; X, Y = np.meshgrid(x, y); r = np.random.default_rng(91); u = X / a * n; i = np.floor(u); f = (u - i) * 2 - 1; hump = np.sqrt(np.clip(1 - (f / .62) ** 2, 0, 1)); sh = r.random(n) * .3; v = Y / l * m + sh[i.astype(int)] * 0 + .5 * 0; j = np.floor(v); g = v - j; dish = .30 * (f ** 2) * (np.abs(f) > .62)
    s.z = (hump * (.052 - .012 * g) + (np.abs(f) > .62) * (.010 * (1 - g) + dish * .02)).astype(np.float32); t = r.random((m, n)); k = t[j.astype(int) % m, i.astype(int) % n]; q = noise(s.z.shape, 14, 92, 4); s.c *= np.exp((k - .5) * .7 + q * .10)[..., None] * np.exp(np.stack([(k - .5) * .5 + q * .06, 0 * k, (k - .6) * .5], -1)); lip = np.clip(1 - g / .05, 0, 1) * (hump > .05); s.c = s.c * (1 - lip[..., None] * .5) + np.float32(lin(hexa('#8a6a4a'))) * lip[..., None] * .5; low = (hump < .05)[..., None]; s.c = np.where(low, s.c * .45 + np.float32(lin(hexa('#5b4a38'))) * .25, s.c); return s.hollow(.5, (.008, .02))

@make
def z_crest():
    """the crest of the blue dado: pointed teeth of blue on white over a band"""
    a = .062; h = .135; n = 6; s = Sheet(a * n, h, 1280 * K); P = [Polygon([(i * a + a * .06, h * .30), (i * a + a * .94, h * .30), (i * a + a * .80, h * .44), (i * a + a * .66, h * .50), (i * a + a * .70, h * .60), (i * a + a * .5, h * .97), (i * a + a * .30, h * .60), (i * a + a * .34, h * .50), (i * a + a * .20, h * .44)]) for i in range(-1, n + 1)]; ids = {id(p) for p in P}
    R = box(-a, h * .30, a * (n + 1), h * .995).difference(unary_union(P)); W = [g for i in range(-1, n + 1) for g in [R.intersection(box(i * a, 0, (i + 1) * a, h))] for g in (g.geoms if hasattr(g, 'geoms') else [g]) if g.area > 1e-7]; b = a / 2; band = [Polygon([(i * b, h * .15), (i * b + b / 2, h * .03), (i * b + b, h * .15), (i * b + b / 2, h * .27)]) for i in range(-1, 2 * n + 1)]; bd = {id(p): i for i, p in enumerate(band)}; T = box(-a, 0, a * (n + 1), h * .295).difference(unary_union(band)); W += [g for i in range(-1, 2 * n + 1) for q in [T.intersection(box(i * b, 0, (i + 1) * b, h))] for g in (q.geoms if hasattr(q, 'geoms') else [q]) if g.area > 1e-7]
    return zellij(s, P + W + band, lambda p: BLUE if id(p) in ids else [OCHRE, GREEN, BLACK][bd[id(p)] % 3] if id(p) in bd else WHITE, 23, gap=.0008)

@make
def f_lozenge():
    """the floor of the council chamber and the courts: pale slabs laid on the diagonal between double strips of small dark tile"""
    e, w = .40, .085; a = e + w; d = a * math.sqrt(2); s = Sheet(d, d, 1536 * K, '#cfc6b6'); R = lambda x, y: ((x - y) / math.sqrt(2), (x + y) / math.sqrt(2)); r = np.random.default_rng(93); slabs, bits = [], []
    for i in range(-3, 5):
        for j in range(-3, 5):
            x, y = i * a, j * a; slabs.append(Polygon([R(x + w / 2, y + w / 2), R(x + a - w / 2, y + w / 2), R(x + a - w / 2, y + a - w / 2), R(x + w / 2, y + a - w / 2)])); q = w / 4
            for k in range(-2, 2):
                for t in range(int(round(a / q))): bits.append((Polygon([R(x + t * q - w / 2, y + k * q), R(x + t * q + q - w / 2, y + k * q), R(x + t * q + q - w / 2, y + k * q + q), R(x + t * q - w / 2, y + k * q + q)]), (t + k) % 2 or k in (-2, 1) and t % 2)); t >= 4 and bits.append((Polygon([R(x + k * q, y + t * q - w / 2), R(x + k * q + q, y + t * q - w / 2), R(x + k * q + q, y + t * q + q - w / 2), R(x + k * q, y + t * q + q - w / 2)]), (t + k) % 2))
    D = {id(p): b for p, b in bits}; zellij(s, [p for p, b in bits], lambda p: ('#2a2a30' if D[id(p)] else '#a39a86'), 95, gap=.0010, dome=.0006, grout='#5a5146')
    m = s.mask(lambda c: [c.drawPath(path(ring(p)), fill(c)) for p in slabs]); v, u, f = noise(s.z.shape, 3, 96, 6), noise(s.z.shape, 11, 97, 5), noise(s.z.shape, 60, 98, 3); vein = np.exp(-(v * 6) ** 2) * np.clip(u + .3, 0, 1); seen = {}
    def tone(c):
        for p in slabs: k = (round(p.centroid.x / d * 90) % 90, round(p.centroid.y / d * 90) % 90); q = seen.setdefault(k, r.random(3)); c.drawPath(path(ring(p)), skia.Paint(AntiAlias=False, Color4f=skia.Color4f(float(q[0]), float(q[1]), float(q[2]), 1)))
    t = s.ink(tone, aa=False); C = np.float32(lin(hexa('#dcd9d2'))) * np.exp((t[..., :1] - .5) * .34 + .05 * u[..., None] - .22 * vein[..., None]) * np.exp((t[..., 1:2] - .4) * np.float32([.07, 0, -.13])); s.c = s.c * (1 - m[..., None]) + C * m[..., None]; edge = np.clip(s.dist(m) / .003, 0, 1); s.z = np.where(m > .5, .0012 * edge + (t[..., 2] - .5) * .0007 + u * .00018 + f * .00005, s.z); return s.age(99, .03, .015, 2)

def holed(s, m, relief=.012):
    """what is not covered by m is open: marked by height 0, everything else stands above"""
    d = np.clip(s.dist(m) / .006, 0, 1); s.z = np.where(m > .5, .5 * relief + .5 * relief * d, 0); s.open = True; return s

@make
def w_lattice():
    """turned wood set diagonally: the arches and the rail over the posts of the great court. White; the colour comes with the piece"""
    a = .20; n = 2; s = Sheet(a, a, 640 * K, '#e9e6de'); d = a / n; L = [((i * d, -.01), ((i + n) * d + .01, a + .0)) for i in range(-n - 1, n + 2)] + [((i * d, 0), ((i - n) * d, a)) for i in range(-1, 2 * n + 2)]; m = s.mask(lambda c: [c.drawPath(path(l, False), pen(.0082)) for l in L] + [c.drawCircle(i * d / 2, j * d / 2, .0085, fill(c)) for i in range(-1, 2 * n + 2) for j in range(-1, 2 * n + 2) if (i + j) % 2 == 0]); holed(s, m); return s.age(111, .06, .01)

@make
def g_iron():
    """window grilles: scrolls of wrought iron, painted yellow"""
    a = .17; s = Sheet(a, a, 640 * K, '#c79a1e'); L = []
    for g in (-1, 1):
        for v in (-1, 1): t = np.linspace(0, 2.35 * TAU, 80); r = .0375 * (1 - t / (2.75 * TAU)); L.append(np.stack([a / 2 + g * (.0425 - r * np.cos(t)), a / 2 + v * (.0425 - r * np.sin(t))], 1))
    m = s.mask(lambda c: [c.drawPath(path(p, False), pen(.0070)) for p in L] + [c.drawPath(path([(x, -.1), (x, a + .1)], False), pen(.0085, cap='butt')) for x in (0, a)] + [c.drawPath(path([(-.1, y), (a + .1, y)], False), pen(.0085, cap='butt')) for y in (0, a)] + [c.drawCircle(a / 2, a / 2, .007, fill(c))]); holed(s, m, .007); return s.age(113, .08, .02)

@make
def m_brass():
    """lanterns: pierced brass"""
    a = .12; s = Sheet(a, a, 384 * K, '#a87a34'); m = s.mask(lambda c: [c.drawPath(path(star((i + .5) * a / 3, (j + .5) * a / 3, .011, 8)), fill(c)) for i in range(3) for j in range(3)]); s.z -= m * .002; s.paint(m, '#3a2610', .8); return s.age(117, .16, .05, 6)

@make
def w_paint():
    """painted wood: brushed, chipped at places. White; the colour comes with the piece"""
    a = .8; s = Sheet(a, a, 640 * K, '#efece4'); boards(s, 121, 0, 'y', .5); return s.age(122, .06, .015)

@make
def e_soil():
    a = 1.6; s = Sheet(a, a, 768 * K, '#5d4532'); n, m = noise(s.z.shape, 8, 131, 6), noise(s.z.shape, 60, 132, 3); s.z = n * .006 + m * .0025; s.c *= np.exp(.14 * n + .10 * m)[..., None]; return s.hollow(.6)

@make
def f_blue():
    """the floor of the gallery: white and deep blue, eight-pointed, small, polished by feet"""
    a = .092; n = 4; s = Sheet(a * n, a * n, 1024 * K); P = []; h = a / 2; B = box(-a, -a, a * (n + 1), a * (n + 1))
    for i in range(-1, n + 1):
        for j in range(-1, n + 1): P.append(Polygon(star(i * a + h, j * a + h, h, 8, h * .7654)))
    ids = {id(p) for p in P}; P += [g for g in B.difference(unary_union([p.buffer(1e-5, join_style=2) for p in P])).geoms if g.area < a * a]
    return zellij(s, P, lambda p: '#1d2f5c' if id(p) in ids else WHITE, 141, gap=.0012, dome=.0007)

# ---------------------------------------------------------------- fine tile
@make
def z_net():
    """the field of the dadoes: small stars, dark, with white crosses between them; honey only now and then"""
    a = .050; n = 8; s = Sheet(a * n, a * n, 1536 * K); h = a / 2; P, m = [], {}; B = box(-a, -a, a * (n + 1), a * (n + 1))
    for i in range(-1, n + 1):
        for j in range(-1, n + 1): p = Polygon(star(i * a + h, j * a + h, h, 8, h * .7654)); P.append(p); m[id(p)] = (i % n, j % n)
    P2 = [g for g in B.difference(unary_union([p.buffer(1e-5, join_style=2) for p in P])).geoms if g.area < a * a]
    def col(p):
        if id(p) not in m: return WHITE
        i, j = m[id(p)]; return OCHRE if (i % 4, j % 4) == (2, 2) else [BLACK, BLUE, BLACK, GREEN][(i + 2 * (j % 2)) % 4] if (i + j) % 2 == 0 else [BLUE, BLACK][(i // 2 + j // 2) % 2]
    return zellij(s, P + P2, col, 211, gap=.0008, dome=.0008)

@make
def z_lozenge():
    """the other field: narrow lozenges, blue and white, a black row now and then"""
    a, b, n = .044, .066, 8; s = Sheet(a * n, b * n, 1200 * K); P, m = [], {}
    for i in range(-2, 2 * n + 3):
        for j in range(-2, 2 * n + 3):
            if (i + j) % 2: continue
            x, y = i * a / 2, j * b / 2; p = Polygon([(x + a / 2, y), (x, y + b / 2), (x - a / 2, y), (x, y - b / 2)]); P.append(p); m[id(p)] = (i, j)
    return zellij(s, P, lambda p: WHITE if m[id(p)][1] % 2 else [BLUE, BLUE, BLACK, BLUE][(m[id(p)][1] // 2) % 4], 213, gap=.0008, dome=.0008)

@make
def z_cobalt():
    """the plain blue line under and over a dado"""
    a = .15; s = Sheet(a * 2, .05, 1024 * K); return zellij(s, [box(i * a, .0006, (i + 1) * a, .0494) for i in range(-1, 3)], lambda p: '#1f3f96', 215, gap=.0012)

@make
def f_green():
    """the floor of the gallery: lozenges of dark green and blue with thin white lines between them"""
    a, b, n = .112, .112, 5; s = Sheet(a * n, b * n, 1536 * K); P, m = [], {}; k = .80
    for i in range(-2, 2 * n + 3):
        for j in range(-2, 2 * n + 3):
            if (i + j) % 2: continue
            x, y = i * a / 2, j * b / 2; p = Polygon([(x + a / 2 * k, y), (x, y + b / 2 * k), (x - a / 2 * k, y), (x, y - b / 2 * k)]); P.append(p); m[id(p)] = (i, j)
    q = a / math.sqrt(8) ; w = a / math.sqrt(2) * (1 - k); W = []
    for i in range(-2, 2 * n + 3):   # the white strips: one long side to every lozenge, the crossing goes with one of them
        for j in range(-2, 2 * n + 3):
            if (i + j) % 2: continue
            x, y = i * a / 2 + a / 4, j * b / 2 + b / 4; l = a / math.sqrt(2); u = np.array((1, -1)) / math.sqrt(2); v = np.array((1, 1)) / math.sqrt(2)
            for e, f_, g in ((u, v, l * k), (v, u, l * (2 - k))):
                c_ = np.array((x, y)) if e is u else np.array((x, y - b / 2)); W.append(Polygon([c_ + e * g / 2 + f_ * w / 2, c_ - e * g / 2 + f_ * w / 2, c_ - e * g / 2 - f_ * w / 2, c_ + e * g / 2 - f_ * w / 2]))
    ids = {id(p) for p in W}
    return zellij(s, W + P, lambda p: '#ece6d6' if id(p) in ids else ['#17443c', '#1f5246', '#1c3f5c'][[0, 1, 0, 2, 0][(m[id(p)][0] // 2 * 2 + m[id(p)][1]) % 5]], 217, gap=.0010, dome=.0007)

# ---------------------------------------------------------------- plaster: hem, frieze, niches
@make
def s_hem():
    """the band above the tiles that climbs round every door: a running stem with half palmettes between two rows of beads"""
    a, h = .48, .24; s = Sheet(a, h, 1200 * K); m = h / 2; st, lv = [], []
    for i in range(-1, 5):
        x = i * a / 4; g = 1 if i % 2 == 0 else -1; st += [bez((x, m), (x + .03, m + g * .085), (x + .09, m + g * .085), (x + .12, m)), scroll(x + .060, m + g * .012, .040, math.pi / 2 * g + .4, 1.25, g)]
        lv += [leaf(x + .012, m + g * .030, .062, g * 2.05, .34, .3 * g), leaf(x + .060, m + g * .060, .050, g * .6, .36, -.3 * g), leaf(x + .098, m + g * .034, .056, g * .95, .34, .32 * g), leaf(x + .030, m - g * .012, .050, -g * .7, .36, -.3 * g), leaf(x + .085, m - g * .040, .046, -g * 1.9, .38, .3 * g)]
    s.raise_(s.mask(lambda c: [c.drawRect(skia.Rect(-1, y - .0045, 2, y + .0045), fill(c)) for y in (.006, h - .006, .030, h - .030)]), .011, .004); s.raise_(s.mask(lambda c: [c.drawCircle(i * a / 30 + a / 60, y, .0050, fill(c)) for i in range(-1, 31) for y in (.018, h - .018)]), .010, .005)
    s.raise_(s.mask(lambda c: [c.drawPath(path(p, False), pen(.0105)) for p in st]), .0100, .0038); le = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in lv]); vn = s.mask(lambda c: [c.drawPath(path(p[4:20] * .55 + p[44:28:-1] * .45, False), pen(.0016)) for p in lv]); s.raise_(le, .0125, .006); s.z -= vn * .0024 * (le > .5); plaster(s, 221); return line_(s, s.mask(lambda c: [c.drawRect(skia.Rect(-1, y - .0032, 2, y + .0032), fill(c)) for y in (.030, h - .030)]))

@make
def s_frieze():
    """the frieze under a ceiling: a net of small stars, and in it round medallions of leaves"""
    a, h = .96, .60; s = Sheet(a, h, 1536 * K); e = .12; L = [(tuple(np.add(p, (i * e, j * e))), tuple(np.add(q, (i * e, j * e)))) for p, q in octo(e, 1, math.radians(67.5)) for i in range(-1, 9) for j in range(-1, 6)]; hub = [(a * .25, h / 2), (a * .75, h / 2)]
    disc = s.mask(lambda c: [c.drawCircle(x, y, .155, fill(c)) for x, y in hub]); up = s.mask(lambda c: [c.drawPath(path([p, q], False), pen(.0070)) for p, q in L]) * (disc < .5); s.raise_(up, .0100, .0028); dots = s.mask(lambda c: [c.drawCircle((i + .5) * e, (j + .5) * e, .011, fill(c)) for i in range(-1, 9) for j in range(-1, 6)] + [c.drawCircle(i * e, j * e, .008, fill(c)) for i in range(-1, 9) for j in range(-1, 6)]) * (disc < .5); s.raise_(dots, .0120, .007)
    s.raise_(s.mask(lambda c: [c.drawCircle(x, y, r, pen(w)) for x, y in hub for r, w in ((.150, .011), (.128, .006), (.040, .007))]), .0135, .0036); lv = [leaf(x + .045 * math.cos(t), y + .045 * math.sin(t), .078, t + g * .42, .34, g * .34) for x, y in hub for t in (TAU * i / 8 for i in range(8)) for g in (-1, 1)]; le = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in lv]); s.raise_(le, .0130, .006); s.raise_(s.mask(lambda c: [c.drawPath(path(star(x, y, .030, 8)), fill(c)) for x, y in hub]), .0145, .008); plaster(s, 223, wide=.0017); return line_(s, s.mask(lambda c: [c.drawCircle(x, y, .128, pen(.0055)) for x, y in hub]))

@make
def s_nook():
    """the other frieze: a row of blind arches filled with leaves"""
    a, h = .84, .62; s = Sheet(a, h, 1536 * K); n = 3; w = a / n; fr, lv, st = [], [], []
    for i in range(-1, n + 1):
        x = (i + .5) * w; r = w * .40; A = np.vstack([[(x - r, .045), (x - r, .33)], bez((x - r, .33), (x - r * 1.05, .47), (x - r * .4, .53), (x, .565)), bez((x, .565), (x + r * .4, .53), (x + r * 1.05, .47), (x + r, .33)), [(x + r, .33), (x + r, .045)]]); fr.append(A)
        for g in (-1, 1):
            f = lambda P: np.array([(x + g * u, v) for u, v in P]); st += [f(bez((0, .07), (.055, .13), (.055, .21), (.004, .26))), f(bez((.004, .26), (.05, .32), (.05, .39), (.0, .45))), f(scroll(.060, .120, .024, -math.pi / 2, 1.2, 1)), f(scroll(.055, .315, .022, -math.pi / 2, 1.2, 1))]
            lv += [f(leaf(.008, .085, .062, 1.0, .34, .3)), f(leaf(.040, .175, .056, .3, .36, .3)), f(leaf(.010, .215, .060, 1.1, .34, -.3)), f(leaf(.040, .350, .050, .5, .36, .3)), f(leaf(.006, .285, .060, 1.0, .34, .3)), f(leaf(.0, .420, .080, 1.2, .30, .34)), f(leaf(w / 2 - .008, .470, .075, 2.0, .34, .3)), f(leaf(w / 2 - .006, .555, .046, 2.7, .36, -.3))]
    e = .07; N_ = [(tuple(np.add(p, (i * e, j * e))), tuple(np.add(q, (i * e, j * e)))) for p, q in octo(e, 1, math.radians(67.5)) for i in range(-1, 13) for j in range(-1, 10)]; s.raise_(s.mask(lambda c: [c.drawPath(path([p, q], False), pen(.0048)) for p, q in N_]), .0062, .002); s.raise_(s.mask(lambda c: [c.drawPath(path(p, False), pen(.0070)) for p in st]), .0085, .003); le = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in lv]); s.raise_(le, .0115, .006); s.raise_(s.mask(lambda c: [c.drawPath(path(p, False), pen(.0150)) for p in fr] + [c.drawRect(skia.Rect(-1, y - .009, 2, y + .009), fill(c)) for y in (.014, h - .014)]), .0165, .0036); s.z -= s.mask(lambda c: [c.drawPath(path(p, False), pen(.0030)) for p in fr]) * .003; plaster(s, 225)
    s.paint(s.mask(lambda c: [c.drawPath(path(p, False), pen(.0064)) for p in fr]) * .85, '#3553a0'); return s

@make
def w_strap():
    """old dark cedar over the small garden: boards with a raised net of square straps that climb in steps"""
    a, h = 1.20, 1.12; s = Sheet(a, h, 1024 * K, '#4a2b1a'); g = noise(s.z.shape, (3, 70), 261, 5); f = noise(s.z.shape, (8, 220), 262, 3); s.z = g * .0003 + f * .00012; s.c *= np.exp(.16 * g + .10 * f)[..., None]; boards(s, 263, 6, 0, .8); L = []; m = a / 2; u = .14
    for j in range(2):
        y = j * h / 2
        for X in (0, m): 
            o = X + (m / 2 if j else 0); L += [[(o + g_ * x, y + v) for x, v in ((0, .50), (.07, .50), (.07, .50 - u), (.07 + u * .8, .50 - u), (.07 + u * .8, .50 - 2 * u), (.24, .50 - 2 * u), (.24, .06), (m / 2, .06))] for g_ in (-1, 1)] + [[(o - .07, y + .10), (o + .07, y + .10), (o + .07, y + .24), (o - .07, y + .24), (o - .07, y + .10)]]
        L.append([(-.1, y + .03), (a + .1, y + .03)])
    s.raise_(s.mask(lambda c: [c.drawPath(path(p, False), pen(.030, cap='butt')) for p in L]), .018, .004); q = s.mask(lambda c: [c.drawPath(path(p, False), pen(.0045, cap='butt')) for p in L]); s.z -= q * .005; t = s.z / s.z.max(); s.c *= (.72 + .62 * np.clip(t, 0, 1))[..., None]; s.hollow(.9); return s.age(264, .10, .03)

@make
def w_spindle():
    """a close row of turned balusters under the eave"""
    a, h = .33, .55; s = Sheet(a, h, 1400 * K, '#1d100a'); P = []; pr = [(.030, 0), (.030, .07), (.014, .08), (.014, .10), (.024, .12), (.030, .16), (.026, .21), (.012, .27), (.010, .30), (.020, .32), (.012, .34), (.018, .38), (.022, .42), (.012, .45), (.030, .46), (.030, .55)]
    for i in range(-1, 4): x = (i + .5) * a / 3; P.append([(x + w, y) for w, y in pr] + [(x - w, y) for w, y in pr[::-1]])
    m = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in P] + [c.drawRect(skia.Rect(-1, y0, 2, y1), fill(c)) for y0, y1 in ((-.01, .035), (h - .035, h + .01))]); s.raise_(m, .022, .016); g = noise(s.z.shape, (6, 90), 271, 4); s.c = s.c * (1 - m[..., None]) + np.float32(lin(hexa('#6a4128'))) * np.exp(.16 * g)[..., None] * m[..., None]; s.hollow(1.0); return s.age(272, .08, .02)

@make
def m_studs():
    """a band of brass across a great door: two rows of round nails"""
    a = .12; s = Sheet(a, a, 1024 * K, '#8f6c33'); s.raise_(s.mask(lambda c: [c.drawRect(skia.Rect(-1, .008, 2, a - .008), fill(c))]), .002, .001); s.raise_(s.mask(lambda c: [c.drawCircle((i + .5) * a / 2, y, .014, fill(c)) for i in range(-1, 3) for y in (.034, a - .034)]), .010, .013); s.hollow(1.1); return s.age(281, .22, .05, 6)

@make
def f_chevron():
    """the floor of the white court: zigzags of green and white, each stroke of its own piece of tile"""
    n, w, h, k = 4, .15, .078, 9; a, b = n * w, k * 2 * h; s = Sheet(a, b, 1408 * K); up = .105; P = []; C = {}
    for i in range(-1, n + 1):
        for j in range(-4, 2 * k + 4):
            y = j * h; y0, y1 = (y, y + up) if i % 2 == 0 else (y + up, y); p = Polygon([(i * w, y0), ((i + 1) * w, y1), ((i + 1) * w, y1 + h), (i * w, y0 + h)]); P.append(p); C[id(p)] = j % 2
    return zellij(s, P, lambda p: '#d5d3c8' if C[id(p)] else '#1c6e55', 291, gap=.0022, dome=.0010, grout='#8d8672')

@make
def w_carve():
    """the carved cedar under the eaves: the same net of palmettes, in dark old wood"""
    s = s_sebka(); z = s.z / max(s.z.max(), 1e-9); g = noise(s.z.shape, (60, 4), 227, 4); n = noise(s.z.shape, 6, 228, 4); s.c = np.float32(lin(hexa('#2a180e'))) * (1 - z[..., None]) + np.float32(lin(hexa('#7d5130'))) * z[..., None]; s.c *= np.exp(.10 * g + .08 * n)[..., None]; s.hollow(.8); return s

# ---------------------------------------------------------------- painted cedar, large drawing
SLATE = '#2b4150'
def meadow(c, inside, bx, seed, n, size, cols, leaves=(G_, '#6d8a3e', '#3f6a48'), line='#5f7a3c', mirror=None, gap=1.02, lw=.0032):
    """flowers strewn so that they nearly touch, joined by stems, with leaves filling what is left. mirror: x about which it is repeated"""
    r = np.random.default_rng(seed); x0, y0, x1, y1 = bx; F = []; two = lambda f: (f(1), mirror is not None and f(-1)); X = lambda x, g: x if g > 0 else 2 * mirror - x
    for k in range(n * 30):
        q = size[0] + (size[1] - size[0]) * r.random() ** 1.6 * (1 if k < n * 12 else .4); x, y = x0 + r.random() * (x1 - x0), y0 + r.random() * (y1 - y0)
        if mirror is not None and x < mirror + q * .9 and x > mirror + q * .12: continue
        if mirror is not None and x < mirror: continue
        if inside(x, y) < q * 1.15 or any(math.hypot(x - u, y - v) < (q + w) * gap + .010 for u, v, w, *_ in F): continue
        F.append((x, y, q, int(r.integers(len(cols))), int(r.integers(6, 11)), int(r.random() < .3), r.random() * TAU))
        if len(F) >= n: break
    for i, (x, y, q, *_) in enumerate(F[1:], 1):
        u, v, w = min((f[:3] for f in F[:i]), key=lambda f: math.hypot(f[0] - x, f[1] - y)); d = math.hypot(u - x, v - y); px, py = -(v - y) / d, (u - x) / d; b = .3 * d * (1 if i % 2 else -1)
        two(lambda g: stem(c, np.array([(X(a, g), b_) for a, b_ in bez((x, y), (x + (u - x) * .3 + px * b, y + (v - y) * .3 + py * b), (x + (u - x) * .7 + px * b, y + (v - y) * .7 + py * b), (u, v))]), lw, line))
    for i, (x, y, q, *_) in enumerate(F):
        for j in range(4): t = r.random() * TAU; l = q * (1.5 + .9 * r.random()); (inside(x + math.cos(t) * (q + l * .7), y + math.sin(t) * (q + l * .7)) > .004) and two(lambda g: foliage(c, X(x + math.cos(t) * q * .7, g), y + math.sin(t) * q * .7, l, t if g > 0 else math.pi - t, leaves[(i + j) % len(leaves)], .3 * g * (1 if j % 2 else -1), .36))
    for x, y, q, k, m, kd, t in F: two(lambda g: flower(c, X(x, g), y, q, cols[k], n=m + 2 * kd, kind=kd, turn=t if g > 0 else math.pi - t, eye=R_ if cols[k] not in (R_, '#c4553a') else Y_))

@make
def c_cart():
    """the slopes of a great ceiling: lobed panels of red with a dark oval in the middle, and between them vines on cream"""
    a, h = 1.30, 2.40; s = Sheet(a, h, 1536 * K, '#aeb48c'); m, n = a / 2, h / 2; e = .115
    def lob(k, w=0.):   # the outline of the red panel: straight sides that swell in lobes
        P = []; W, H = m - e - w, n - .095 - w
        for t in np.linspace(0, TAU, 240, endpoint=False):
            x, y = math.cos(t), math.sin(t); q = (abs(x) ** 7 + abs(y) ** 7) ** (-1 / 7); P.append((m + W * x * q * (1 + .030 * math.cos(t * 20)), n + H * y * q * (1 + .030 * math.cos(t * 20))))
        return P
    Lp = Polygon(lob(0)); oval = lambda k: [(m + .150 * k * math.cos(t) * (1 + .05 * math.cos(t * 12)), n + .40 * k * math.sin(t) * (1 + .05 * math.cos(t * 12))) for t in np.linspace(0, TAU, 160, endpoint=False)]; Ov = Polygon(oval(1.32)); r = np.random.default_rng(5)
    def d(c):
        out = lambda x, y: -Lp.exterior.distance(Point(x, y)) if Lp.contains(Point(x, y)) else min(Lp.exterior.distance(Point(x, y)) - .012, .2)
        # vines in the borders
        for q in (0, a): stem(c, np.array([(q + .040 * math.sin(y / h * TAU * 2), y) for y in np.linspace(-.1, h + .1, 90)]), .0055, '#3b5a34')
        for q in (0, h): stem(c, np.array([(x, q + .034 * math.sin(x / a * TAU * 2)) for x in np.linspace(-.1, a + .1, 90)]), .0055, '#3b5a34')
        for i in range(48):
            y = (i + .5) * h / 48; x = .040 * math.sin(y / h * TAU * 2); g = 1 if i % 2 else -1; foliage(c, x, y, .068, (0 if g > 0 else math.pi) + g * .7, ['#2f5338', '#4f7240'][i % 4 // 2], .3 * g, .40); foliage(c, a + x, y, .068, (0 if g > 0 else math.pi) + g * .7, ['#2f5338', '#4f7240'][i % 4 // 2], .3 * g, .40); i % 3 == 0 and [flower(c, q + x - g * .042, y, .0175, [B_, '#b8392a', '#7a4a94'][i // 3 % 3], n=6, eye=Y_) for q in (0, a)]
        for i in range(26):
            x = (i + .5) * a / 26; y = .034 * math.sin(x / a * TAU * 2); g = 1 if i % 2 else -1; [foliage(c, x, q + y, .056, g * (math.pi / 2 - .5), ['#2f5338', '#4f7240'][i % 4 // 2], .3 * g, .40) for q in (0, h)]; i % 3 == 1 and [flower(c, x, q + y - g * .036, .0155, ['#b8392a', B_, '#7a4a94'][i // 3 % 3], n=6, eye=Y_) for q in (0, h)]
        for w, k in ((-.014, D_), (-.006, '#cf8f2a'), (.016, '#7a1f14'), (.022, '#b5461f')): c.drawPath(path(lob(0, w)), fill(c, k))
        ins = lambda x, y: min(Lp.exterior.distance(Point(x, y)) - .026, Ov.exterior.distance(Point(x, y)) - .004) if Lp.contains(Point(x, y)) and not Ov.contains(Point(x, y)) else -1
        meadow(c, ins, (m, e, a - e, h - .08), 41, 96, (.017, .042), [W_, Y_, B_, '#e2b06a', '#7c1f18', '#c9d0dc'], leaves=('#24462f', '#4f6f36', '#6d7a34'), line='#3f5a30', mirror=m)
        for k, u in ((1.34, '#5a1a12'), (1.28, '#d9a033'), (1.12, '#5a1a12'), (1.07, '#cfd3dc'), (1.0, '#33264a')): c.drawPath(path(oval(k)), fill(c, u))
        for g in (-1, 1):
            for v in (-1, 1):
                f = lambda P: np.array([(m + g * x, n + v * y) for x, y in P])
                for P in (scroll(.040, .050, .032, math.pi, 1.4, -1), scroll(.090, .030, .026, 0, 1.3, 1), scroll(.052, .125, .028, math.pi, 1.3, -1), bez((0, .0), (.02, .06), (.0, .13), (.0, .19)), bez((.012, .16), (.04, .17), (.05, .15), (.076, .14)), bez((.02, .01), (.05, .0), (.08, .0), (.12, .004)), scroll(.022, .175, .014, 0, 1.2, 1)): stem(c, f(P), .0052, '#dfe0e6')
        for v in (-1, 1): [flower(c, m, n + v * y, q, k, n=8, eye=R_) for y, q, k in ((.600, .046, W_), (.720, .034, Y_), (.82, .026, B_), (.90, .030, W_))]; [foliage(c, m, n + v * .55, .08, v * (math.pi / 2) + g * .9, '#24462f', .3 * g, .4) for g in (-1, 1)]
    s.lay(s.ink(d)); H = s.z.shape[0]; j = (np.abs(((np.arange(H) + .5) / H * 9) % 1 - .5) > .4968)[:, None] * np.ones((1, s.W)); boards(s, 231, 0, crack=.8); s.c *= (1 - .55 * j)[..., None]; s.z -= j * .002; return s.age(232, .06, .03, 3)

@make
def c_vine():
    """a border of the great ceilings: pale volutes on dark green between lines of red and cream"""
    a, h = .52, .22; s = Sheet(a, h, 1280 * K, '#22392c')
    def d(c):
        for y, w, k in ((0, .014, '#8f221c'), (.014, .008, W_), (h - .014, .014, '#8f221c'), (h - .022, .008, W_), (.022, .004, Y_), (h - .026, .004, Y_)): c.drawRect(skia.Rect(-.1, y, a + .1, y + w), fill(c, k))
        for i in range(-1, 5):
            x = (i + .5) * a / 4; g = 1 if i % 2 else -1; y = h / 2
            for w, k in ((.0165, '#7f8f6a'), (.0115, '#e3dfc4')): stem(c, np.array([(x + g * u, v) for u, v in np.vstack([scroll(-.004, y + .034, .036, -math.pi / 2, 1.15, 1)[::-1], scroll(.004, y - .034, .036, math.pi / 2, 1.15, 1)])]), w, k)
            flower(c, x + a / 8, y + .046, .015, ['#b8392a', B_][i % 2], n=6, eye=Y_); flower(c, x + a / 8, y - .046, .015, [Y_, W_][i % 2], n=6); [foliage(c, x + a / 8, y, .040, t, '#5f8a4c', .3, .4) for t in (math.pi / 2, -math.pi / 2)]
    s.lay(s.ink(d)); return boards(s, 235, 0)

@make
def c_arches():
    """a register of the cedar cornice: little arches with a bouquet in each, a line of lozenges below"""
    a, h = .69, .36; s = Sheet(a, h, 1536 * K, '#7d1f19'); n = 3; w = a / n
    def d(c):
        for y, q, k in ((0, .010, D_), (.010, .030, W_), (.040, .006, D_), (h - .020, .020, '#2f5338'), (h - .026, .006, Y_)): c.drawRect(skia.Rect(-.1, y, a + .1, y + q), fill(c, k))
        for i in range(-1, 24): x = i * a / 22; c.drawPath(path([(x, .025), (x + a / 44, .037), (x + a / 22, .025), (x + a / 44, .013)]), fill(c, [R_, G_, B_][i % 3] if i % 22 else R_))
        for i in range(-1, n + 1):
            x = (i + .5) * w; r = w * .40; A = lambda q: np.vstack([[(x - r + q, .052 + q), (x - r + q, .19)], bez((x - r + q, .19), (x - r * 1.0 + q, .27), (x - r * .35, .30 - q), (x, .322 - q)), bez((x, .322 - q), (x + r * .35, .30 - q), (x + r * 1.0 - q, .27), (x + r - q, .19)), [(x + r - q, .052 + q)]]); [c.drawPath(path(A(q)), fill(c, k)) for q, k in ((0, D_), (.004, '#e3d9bd'), (.013, D_), (.016, ['#28402f', '#2b3f5c', '#28402f'][i % 3]))]
            for g in (-1, 1): stem(c, np.array([(x + g * u, v) for u, v in bez((0, .075), (.03, .12), (.06, .14), (.052, .19))]), .0030, '#86a05f'); flower(c, x + g * .050, .200, .019, W_, n=8); flower(c, x + g * .046, .118, .016, Y_, n=7); foliage(c, x + g * .015, .10, .045, .9 if g > 0 else math.pi - .9, '#5f8a4c', .3 * g, .36); foliage(c, x + g * .02, .185, .040, .3 if g > 0 else math.pi - .3, '#5f8a4c', .3 * g, .36); foliage(c, x + g * (w / 2 - .004), .255, .050, math.pi - 1.0 if g > 0 else 1.0, '#c9822c', .3 * g, .40)
            flower(c, x, .160, .026, '#c4553a', n=9, eye=Y_); flower(c, x, .245, .021, B_, n=8); stem(c, np.array([(x, .06), (x, .14)]), .0032, '#86a05f'); flower(c, x + w / 2, .305, .016, W_, n=7)
    s.lay(s.ink(d)); s.z = blur(s.mask(lambda c: [c.drawRect(skia.Rect(-.1, .052, a + .1, .30), fill(c))]), 3) * -.004; return boards(s, 237, 0)

@make
def c_muq():
    """the cornice of cells round a star ceiling, painted facet by facet"""
    a, h = .48, .40; s = Sheet(a, h, 1280 * K, '#6e2417'); n = 4; w = a / n; t = h / 3; up = []
    def cell(c, x, y, k):
        r = w * .5; b = y + t * 1.02; L = [(x - r, y), (x, y), (x, y + t * .55), (x - r * .55, y + t * .80), (x - r, y + t * .45)]; R = [(2 * x - p, q) for p, q in L]; [c.drawPath(path(P), fill(c, q)) for P, q in ((L, '#d9d2c0'), (R, '#5a4a44'))]; c.drawPath(path([(x - r * .55, y + t * .80), (x, y + t * .55), (x + r * .55, y + t * .80), (x, b)]), fill(c, ['#a8421f', '#b9611c'][k % 2])); c.drawPath(path([(x - r, y + t * .45), (x - r * .55, y + t * .80), (x, b), (x - r, b)]), fill(c, '#2b2a30')); c.drawPath(path([(x + r, y + t * .45), (x + r * .55, y + t * .80), (x, b), (x + r, b)]), fill(c, '#33405a'))
        [c.drawPath(path(P, k2), pen(.0022, D_)) for P, k2 in ((L, True), (R, True))]; c.drawCircle(x, y + t * .82, .0065, fill(c, Y_))
    def d(c):
        for j in range(3): [cell(c, (i + (.5 if j % 2 else 0)) * w, j * t, i + j) for i in range(-1, n + 2)]
    s.lay(s.ink(d, True)); y = (s.H - 1 - np.arange(s.H))[:, None] / s.ppm * np.ones((1, s.W)); s.z = ((y / t) % 1) * -.012 + .012; return boards(s, 239, 0)

@make
def c_octo():
    """an eighth of the great star ceiling: its point is the middle of the octagon (top), its foot the side. Eight stars of sixteen points in a ring, small stars between them, flowers in what is left"""
    A, w, h = 2.5, 2.10, 2.5; s = Sheet(w, h, 2304 * K, '#a5441d'); O = np.array((w / 2, h)); rho = A / (1 + math.sin(math.pi / 8)) * .985; R = rho * math.sin(math.pi / 8) * .985; at = lambda q, t: O + q * np.array((math.sin(t), -math.cos(t)))
    def petal(c, x, y, r0, r1, t, wd, k, line='#ecd9a6', lw=.0095):
        u, v = np.array((math.sin(t), -math.cos(t))), np.array((math.cos(t), math.sin(t))); p = np.array((x, y)); P = [p + u * r0, p + u * (r0 + (r1 - r0) * .22) + v * wd * .62, p + u * (r0 + (r1 - r0) * .68) + v * wd, p + u * r1, p + u * (r0 + (r1 - r0) * .68) - v * wd, p + u * (r0 + (r1 - r0) * .22) - v * wd * .62]; c.drawPath(path(P), fill(c, k)); c.drawPath(path(P), pen(lw + .005, D_)); c.drawPath(path(P), pen(lw, line)); m = p + u * (r0 + (r1 - r0) * .56); flower(c, m[0], m[1], wd * .46, [W_, Y_][k == SLATE], n=6, eye=R_)
    def great(c, x, y, r, n, t0, pal):
        for i in range(n): t = t0 + TAU * (i + .5) / n; u = np.array((math.sin(t), -math.cos(t))); p = np.array((x, y)); c.drawPath(path([p + u * r * .70, p + np.array((math.sin(t - .13), -math.cos(t - .13))) * r * .87, p + u * r * 1.02, p + np.array((math.sin(t + .13), -math.cos(t + .13))) * r * .87]), fill(c, '#d99a2a')); c.drawPath(path([p + u * r * .70, p + np.array((math.sin(t - .13), -math.cos(t - .13))) * r * .87, p + u * r * 1.02, p + np.array((math.sin(t + .13), -math.cos(t + .13))) * r * .87]), pen(.005, D_))
        for i in range(n): petal(c, x, y, r * .40, r, t0 + TAU * i / n, r * math.sin(math.pi / n) * .70, pal[i % len(pal)])
        for q, k, l in ((.44, '#7a1f14', '#ecd9a6'), (.29, SLATE, '#ecd9a6'), (.17, '#d99a2a', D_)): P = [(x + r * q * (1 if j % 2 == 0 else .74) * math.sin(t0 + math.pi * j / n), y - r * q * (1 if j % 2 == 0 else .74) * math.cos(t0 + math.pi * j / n)) for j in range(2 * n)]; c.drawPath(path(P), fill(c, k)); c.drawPath(path(P), pen(.0075, l))
        flower(c, x, y, r * .10, W_, n=8)
    def d(c):
        r = np.random.default_rng(9); F = []   # flowers of the ground, drawn alike in every eighth
        for k in range(9000):
            q, t = .60 + (A * 1.09 - .60) * math.sqrt(r.random()), r.random() * math.pi / 8; z = .013 + .017 * r.random(); x, y = q * math.sin(t), q * math.cos(t)
            if q * math.cos(t) > A - .15 or math.hypot(x, y - rho) < R * 1.05 + z or q < 1.13 + z or x < z * .9 and x > .002 or q * math.sin(math.pi / 8 - t) < z * .9 or any(math.hypot(x - u, y - v) < z + e + .012 for u, v, e, _ in F): continue
            F.append((x, y, z, int(r.integers(5))))
        for k in range(-3, 4):
            for g in (-1, 1):
                T = k * math.pi / 4; rt = lambda x, y: O + np.array((x * g * math.cos(T) + y * math.sin(T), -(y * math.cos(T) - x * g * math.sin(T))))
                for x, y, z, i in F: p = rt(x, y); [foliage(c, p[0], p[1], z * 2.3, t0 + i, ['#24462f', '#5d7a34'][i % 2], .3, .4) for t0 in (0, 2.1, 4.2)]
                for x, y, z, i in F: p = rt(x, y); flower(c, p[0], p[1], z, [W_, Y_, B_, '#e2b06a', '#7c1f18'][i], n=7, eye=R_ if i != 4 else Y_)
        for k in range(-3, 4):   # rays that tie the stars together
            p = at(rho, k * math.pi / 4); [c.drawPath(path([p + R * .98 * np.array((math.sin(t), -math.cos(t))), p + R * 1.24 * np.array((math.sin(t), -math.cos(t)))], False), pen(.0085, '#ecd9a6')) for t in (k * math.pi / 4 + TAU * i / 16 for i in range(16))]
        for k in range(-3, 4): T = k * math.pi / 4; p = at(rho, T); great(c, p[0], p[1], R, 16, T, [SLATE, '#8f221c', '#2f5338', '#8f221c'])
        for k in range(-4, 4):
            T = (k + .5) * math.pi / 4
            for q, z in ((A * 1.0824 * .905, .165), (rho * .70, .105)): p = at(q, T); P = star(p[0], p[1], z, 8, turn=T); c.drawPath(path(P), fill(c, SLATE)); c.drawPath(path(P), pen(.013, D_)); c.drawPath(path(P), pen(.0085, '#ecd9a6')); flower(c, p[0], p[1], z * .52, Y_, n=8)
        for i in range(24): petal(c, O[0], O[1], .66, 1.10, TAU * i / 24, .070, [SLATE, '#8f221c', '#c9772c'][i % 3])
        for q, k, l in ((1.125, D_, .020), (1.125, '#d99a2a', .012), (.64, D_, .05), (.64, '#ecd9a6', .034)): c.drawCircle(O[0], O[1], q, pen(l, k))
        great(c, O[0], O[1], .60, 16, 0, ['#8f221c', SLATE, '#8f221c', '#2f5338'])
        for y, q, k in ((0, .030, D_), (.030, .070, '#7d1f19'), (.100, .012, '#ecd9a6'), (.112, .006, D_)): c.drawRect(skia.Rect(-.1, y, w + .1, y + q), fill(c, k))
        for i in range(-13, 14): flower(c, w / 2 + i * .0797, .065, .024, [Y_, W_, B_][i % 3], n=8)
    s.lay(s.ink(d, False)); boards(s, 241, 0, crack=.5); s.c *= 1.05; return s.age(242, .05, .02, 3)

@make
def c_coffer():
    """a coffer: flowers on slate round an eight-pointed star, the same in every quarter"""
    a = .80; s = Sheet(a, a, 1536 * K, SLATE); m = a / 2
    def d(c):
        for q, k in ((0, '#7a2414'), (.028, '#d99a2a'), (.036, D_), (.042, '#e3d9bd'), (.050, D_), (.054, SLATE)): c.drawRect(skia.Rect(q, q, a - q, a - q), fill(c, k))
        ins = lambda x, y: min(min(x, y, a - x, a - y) - .062, math.hypot(x - m, y - m) - .165)
        meadow(c, ins, (m, .06, a - .06, a - .06), 71, 34, (.016, .040), [W_, Y_, '#c4553a', '#e2b06a', B_, '#b8392a'], leaves=('#5f8a4c', '#86a05f', '#3f6a48'), line='#86a05f', mirror=m)
        for z, k, l in ((.160, '#8f221c', '#ecd9a6'), (.105, '#c9772c', D_), (.070, SLATE, '#ecd9a6')): P = star(m, m, z, 8); c.drawPath(path(P), fill(c, k)); c.drawPath(path(P), pen(.007, l))
        [flower(c, m + .118 * math.cos(t), m + .118 * math.sin(t), .015, Y_, n=6) for t in (TAU * i / 8 for i in range(8))]; flower(c, m, m, .046, W_, n=10)
    s.lay(s.ink(d, False)); e = s.mask(lambda c: c.drawRect(skia.Rect(.054, .054, a - .054, a - .054), fill(c)), False); s.z = blur(-e * .006, 2); return boards(s, 243, 4)

@make
def c_bouquet():
    """the panels of doors and shutters: a dense almond of flowers on slate, on an ornate foot, in a frame with curled corners"""
    a = .50; h = .80; s = Sheet(a, h, 1280 * K, '#6e3a20'); m = a / 2; al = lambda y: .186 * max(0, math.sin(math.pi * min(1, max(0, (y - .165) / .575)) ** .86)) ** .80
    def fr(q): e = .045; return [(q + e, q), (a - q - e, q), (a - q - e, q + e * .5), (a - q, q + e), (a - q, h - q - e), (a - q - e, h - q - e * .5), (a - q - e, h - q), (q + e, h - q), (q + e, h - q - e * .5), (q, h - q - e), (q, q + e), (q + e, q + e * .5)]
    O1, CO, PB, CR = '#c08a34', '#b8553c', '#7f93ae', '#ddd2b8'
    def d(c):
        for q, k in ((.018, '#a8442e'), (.030, '#b98a3a'), (.036, '#374447')): c.drawPath(path(fr(q)), fill(c, k))
        for g in (-1, 1):
            for v in (-1, 1): [c.drawPath(path([(m + g * x, h / 2 + v * y) for x, y in P], False), pen(.0048, CO)) for P in (scroll(m - .072, h / 2 - .062, .020, 0, 1.2, 1), bez((m - .092, h / 2 - .062), (m - .10, h / 2 - .10), (m - .07, h / 2 - .12), (m - .055, h / 2 - .16)), bez((m - .072, h / 2 - .042), (m - .11, h / 2 - .045), (m - .14, h / 2 - .06), (m - .165, h / 2 - .052)))]
        ins = lambda x, y: al(y) - abs(x - m)
        # a fringe of ochre leaves round the almond, then flowers so close that the ground hardly shows
        for i in range(46):
            y = .175 + .56 * i / 45; w = al(y)
            for g in (-1, 1): foliage(c, m + g * max(0, w - .014), y, .034, (.55 if i % 2 else 1.1) if g > 0 else math.pi - (.55 if i % 2 else 1.1), O1 if i % 3 else '#8d8a45', .35 * g, .40)
        meadow(c, ins, (m, .165, a - .04, .745), 81, 26, (.017, .027), [CR, CO, O1, PB, '#cf8f74', CO], leaves=(O1, '#7f8a4c', '#4d6d5c'), line=O1, mirror=m, gap=1.0)
        meadow(c, ins, (m, .165, a - .04, .745), 83, 60, (.007, .013), [CR, O1, CO, PB], leaves=('#7f8a4c', O1), line='#7f8a4c', mirror=m, gap=1.6, lw=.0018)
        for y, r, k, n in ((.255, .024, CO, 9), (.340, .030, CR, 10), (.435, .040, CO, 12), (.530, .030, PB, 10), (.610, .024, CR, 9), (.675, .018, CO, 8), (.728, .013, O1, 7)): flower(c, m, y, r, k, n=n, eye=Y_ if k == CO else R_)
        L = np.vstack([bez((0, .058), (.030, .060), (.034, .078), (.014, .088)), bez((.014, .088), (.052, .096), (.056, .140), (.026, .152)), bez((.026, .152), (.044, .164), (.046, .182), (.030, .186)), bez((.030, .186), (.02, .176), (.01, .176), (0, .178))]); P = np.vstack([L * (1, 1) + (m, 0), (L * (-1, 1) + (m, 0))[::-1]]); c.drawPath(path(P), fill(c, O1)); c.drawPath(path(P), pen(.0030, CR)); Q = (P - (m, .122)) * (.55, .5) + (m, .122); c.drawPath(path(Q), fill(c, CO)); c.drawPath(path(Q), pen(.0022, CR)); flower(c, m, .122, .011, CR, n=6)
    s.lay(s.ink(d, False)); e = s.mask(lambda c: c.drawPath(path(fr(.036)), fill(c)), False); s.z = blur(-e * .006, 2); boards(s, 251, 2, 'y', 1.0); return s.age(252, .08, .025, 3)

@make
def m_glass():
    """coloured panes that touch: rings of petals round an eye, held by dark joints"""
    a = .30; b = a * math.sqrt(3) / 2 * 2; s = Sheet(a, b, 896 * K, '#241d18'); C = ['#9c0b0a', '#0c2a96', '#0a5a2c', '#cf7206']; P = []
    for i in range(-1, 3):
        for j in range(-1, 4):
            x, y = (i + .5 * (j % 2)) * a, j * b / 2; k = (i * 2 + j) % 4 if False else (j % 2) * 2
            P.append((ngon(x, y, .034, 16), C[3])); P += [([(x + q * math.cos(t + d), y + q * math.sin(t + d)) for q, d in ((.038, -.47), (.084, -.50), (.112, -.26), (.120, 0), (.112, .26), (.084, .50), (.038, .47))], C[k + n % 2]) for n in range(6) for t in (math.pi / 6 + n * math.pi / 3,)]
            P += [(ngon(x + .1732 * math.cos(t), y + .1732 * math.sin(t), .054, 6, t), [C[1], C[3], C[0]][(n + j) % 3]) for n in range(6) for t in (n * math.pi / 3 + math.pi / 6,) if n < 2] + [(ngon(x + a / 2 * math.cos(n * math.pi / 3), y + a / 2 * math.sin(n * math.pi / 3), .031, 4, n * math.pi / 3), C[(n + 2) % 3]) for n in range(3)]
    r = np.random.default_rng(12); dim = lambda k: '#' + ''.join(f'{int(min(255, max(0, v * 255 * q)) + .5):02x}' for v, q in zip(hexa(k), np.full(3, .62 + .5 * r.random()))); s.lay(s.ink(lambda c: [c.drawPath(path(p), fill(c, dim(k))) for p, k in P], False)); s.lay(s.ink(lambda c: [c.drawPath(path(p), fill(c, k)) for p, k in P]) * np.float32([1, 1, 1, .45])); s.c *= np.exp(.10 * noise(s.z.shape, 30, 7, 3))[..., None]; m = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p, k in P]); s.z = np.where(m > .5, 0, .010 * np.clip(s.dist(1 - m) / .004, 0, 1)); return s

def lune(w=1.38, h=.74, n=64):
    """the half round over a door, foot in the middle of its base"""
    return [(w / 2 * math.cos(q) * (1 - .02 * math.sin(2 * q) ** 2), h * math.sin(q) ** .94) for q in np.linspace(0, math.pi, n)]
def fan(n, net_, seed):
    """a half round of petals that open from the middle of the sill"""
    w, h = 1.38, .74; s = Sheet(w, h, 1792 * K); m = w / 2; O = Polygon([(m + x, y) for x, y in lune()]); pet, inn, st, lv = [], [], [], []; reach = lambda t: 1 / math.sqrt((math.cos(t) / (w / 2)) ** 2 + (math.sin(t) / h) ** 2)
    for i in range(n):
        t = math.pi * (i + .5) / n; R = reach(t) - .062; u = np.array((math.cos(t), math.sin(t))); v = np.array((-u[1], u[0])); hw = R * math.tan(math.pi / n / 2) * .86; f = lambda a, b: np.array((m, .0)) + u * a + v * b; e = R - hw * 1.02
        for q, L in ((0, pet), (.024 if net_ else .016, inn)): k = hw - q; A = [f(.150 + q * 2.6, 0)] + [f(e * .97, -k)] + [f(e + k * math.sin(x) * 1.02, -k * math.cos(x)) for x in np.linspace(.06, math.pi - .06, 24)] + [f(e * .97, k)]; L.append(np.array(A))
        for g in (-1, 1): p = f(R * .985, g * hw * 1.02); lv += [leaf(p[0], p[1], .060, t + g * .5, .36, -.3 * g), leaf(p[0], p[1], .046, t + g * 1.25, .38, .3 * g)]
    L = [(tuple(np.add(p, (i * .075, j * .075))), tuple(np.add(q, (i * .075, j * .075)))) for p, q in octo(.075, 1, math.radians(67.5)) for i in range(-1, 20) for j in range(-1, 11)]
    inside = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in inn], False); net = s.mask(lambda c: [c.drawPath(path([p, q], False), pen(.0062)) for p, q in L], False); s.raise_(net * (inside > .5), .0095, .003); dots = s.mask(lambda c: [c.drawCircle((i + .5) * .075, (j + .5) * .075, .0085, fill(c)) for i in range(-1, 20) for j in range(-1, 11)], False); s.raise_(dots * (inside > .5), .0110, .005)
    if not net_: s.z *= 0; lv += [leaf(m + math.cos(t) * q, math.sin(t) * q, l, t + g * b, .34, g * .3) for t in (math.pi * (i + .5) / n for i in range(n)) for g in (-1, 1) for q, l, b in ((.22, .075, .16), (.30, .085, .34), (.40, .085, .30), (.40, .10, .12)) if q + l < reach(t) - .05]; lv += [np.array(star(m + math.cos(t) * (reach(t) - .125), math.sin(t) * (reach(t) - .125), .030, 8, turn=t)) for t in (math.pi * (i + .5) / n for i in range(n))]
    s.raise_(s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in lv], False), .012, .006); s.raise_(s.mask(lambda c: [c.drawPath(path(p), pen(.013)) for p in pet], False), .0165, .0040); s.raise_(s.mask(lambda c: [c.drawPath(path(p), pen(.0050)) for p in inn], False), .0130, .0025)
    rim = np.array(O.exterior.coords); s.raise_(s.mask(lambda c: [c.drawPath(path([(m + (x - m) * q, y * q) for x, y in rim], False), pen(z)) for q, z in ((.985, .020), (.945, .008))], False), .0165, .005); beads = s.mask(lambda c: [c.drawCircle(m + (w / 2 * .965) * math.cos(q), h * .965 * math.sin(q) ** .94, .0058, fill(c)) for q in np.linspace(.02, math.pi - .02, 86)], False); s.raise_(beads, .013, .0055)
    s.raise_(s.mask(lambda c: [c.drawCircle(m, 0, r, pen(z)) for r, z in ((.125, .016), (.085, .007))], False), .0165, .004); s.raise_(s.mask(lambda c: [c.drawPath(path(leaf(m + .015 * g, .01, .062, math.pi / 2 - g * q, .34, .3 * g)), fill(c)) for g in (-1, 1) for q in (.25, .95)], False), .013, .006); plaster(s, seed, wide=.0009)
    return line_(s, s.mask(lambda c: [c.drawPath(path([(m + (x - m) * .945, y * .945) for x, y in rim], False), pen(.0062))], False))

@make
def s_fan():
    """over a door: a fan of seven petals, each filled with a net of its own, and leaves in what is left"""
    return fan(7, True, 231)

@make
def s_shell():
    """over a door, the other kind: eleven narrow petals with a stem of leaves in each"""
    return fan(11, False, 233)

@make
def z_mesh():
    """another field for a dado: small white octagons and black squares, parted into diamonds by lines of cobalt"""
    a, n = .045, 10; s = Sheet(a * n, a * n, 1536 * K); P, m = [], {}; c = a * (1 - 1 / math.sqrt(2)) * .98
    for i in range(-1, n + 1):
        for j in range(-1, n + 1):
            x, y = i * a, j * a; p = Polygon([(x + c, y), (x + a - c, y), (x + a, y + c), (x + a, y + a - c), (x + a - c, y + a), (x + c, y + a), (x, y + a - c), (x, y + c)]); q = Polygon([(x + c, y), (x, y + c), (x - c, y), (x, y - c)]); P += [p, q]; m[id(p)] = (0, i % n, j % n); m[id(q)] = (1, i % n, j % n)
    def col(p):
        k, i, j = m[id(p)]
        if k: return OCHRE if (i, j) in ((0, 5), (5, 0)) else BLACK
        u, v = (i + j) % n, (i - j) % n
        return BLUE if u == 0 or v == 0 else GREEN if (i, j) in ((5, 0), (0, 5)) else WHITE
    return zellij(s, P, col, 219, gap=.0008, dome=.0008)

@make
def c_floral2():
    """a third coffer: a wreath on a green ground, with a tulip to every corner"""
    a = .62; s = Sheet(a, a, 1280 * K, '#24423a'); m = a / 2
    def d(c):
        for q, k in ((0, '#7a2414'), (.018, '#d99a2a'), (.026, D_), (.030, '#24423a')): c.drawRect(skia.Rect(q, q, a - q, a - q), fill(c, k))
        ins = lambda x, y: min(min(x, y, a - x, a - y) - .038, .262 - math.hypot(x - m, y - m), math.hypot(x - m, y - m) - .080)
        meadow(c, ins, (m, .04, a - .04, a - .04), 91, 30, (.016, .034), [W_, '#d9a27a', '#c4553a', Y_, W_], leaves=('#86a05f', '#5f8a4c'), line='#86a05f', mirror=m)
        for i in range(4):
            t = math.pi / 4 + i * math.pi / 2; u = np.array((math.cos(t), math.sin(t))); v = np.array((-u[1], u[0])); o = np.array((m, m)) + u * .315
            for g in (-1, 1): foliage(c, *o, .085, t + math.pi + g * .9, '#86a05f', .3 * g, .36)
            for g, k in ((-1, '#c4553a'), (1, '#c4553a'), (0, Y_)): P = np.vstack([bez(o, o + u * .02 + v * (.030 * g + .016), o + u * .055 + v * (.030 * g + .012), o + u * .080 + v * .022 * g), bez(o + u * .080 + v * .022 * g, o + u * .055 + v * (.030 * g - .012), o + u * .02 + v * (.030 * g - .016), o)]); c.drawPath(path(P), fill(c, k)); c.drawPath(path(P), pen(.002, D_))
        flower(c, m, m, .070, W_, n=12); flower(c, m, m, .040, '#c4553a', n=8, eye=Y_)
    s.lay(s.ink(d, False)); e = s.mask(lambda c: c.drawRect(skia.Rect(.030, .030, a - .030, a - .030), fill(c)), False); s.z = blur(-e * .008, 2); return boards(s, 247, 3)

@make
def c_stripe():
    """the ceiling of the gallery: boards in stripes of white, blue and red, beams white with a red edge"""
    a, h = .96, .30; s = Sheet(a, h, 1024 * K, '#f0ebdd')
    def d(c):
        for y, w, k in ((0, .014, '#b02a1c'), (.140, .014, '#b02a1c'), (.156, .028, '#1f4fae'), (.192, .032, '#b02a1c'), (.230, .014, '#d98a1e'), (.252, .034, '#1f4fae')): c.drawRect(skia.Rect(-.1, y, a + .1, y + w), fill(c, k))
        for i in range(-1, 9): x = (i + .5) * a / 8; flower(c, x, .078, .026, ['#a83224', '#2f5fb0'][i % 2], n=8, eye=Y_); [foliage(c, x + g * .026, .078, .036, (0 if g > 0 else math.pi) + .3 * g, G_, .3 * g, .4) for g in (-1, 1)]
    s.lay(s.ink(d)); return boards(s, 261, 0)

if __name__ == '__main__':
    import time; os.makedirs(OUT, exist_ok=True); f = OUT + '/sheets.json'; J = json.load(open(f)) if os.path.exists(f) else {}
    for n in sys.argv[2:] or ALL: t = time.time(); s = ALL[n](); J[n] = s.save(f'{OUT}/{n}'); print(n, J[n], round(time.time() - t, 1), 's', flush=True)
    J = {**(json.load(open(f)) if os.path.exists(f) else {}), **{k: J[k] for k in (sys.argv[2:] or ALL)}}; json.dump(J, open(f, 'w'))
