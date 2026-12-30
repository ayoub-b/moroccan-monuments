"""The ornament of the Bahia, drawn by rule: glazed tile, carved plaster, painted cedar. python ornament.py <out folder> [name ...]   K=.5 for half the size
Every pattern is constructed (stars by polygons in contact and by star polygons, leaves by curves). Photographs were looked at for the kinds, the colours and the proportions; none of their pixels is in here."""
import sys, os, json, math, numpy as np, skia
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
def plaster(s, seed, tone='#d8cdb9', grime=.9):
    n = noise(s.z.shape, 70, seed, 3); s.z += n * .00012; s.paint(np.ones_like(s.z), tone); s.hollow(grime); s.age(seed + 1, .05, .02); return s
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
    s.raise_(s.mask(lambda c: [c.drawPath(path(p, False), pen(.0082)) for p in A]), .0088, .0035); return plaster(s, 27)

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
    s.z -= ground * .0022; s.raise_(lo, .0090, .0040); s.raise_(le, .0110, .0060); s.z -= vn * .0022 * (le > .5); s.raise_(he, .0140, .0050); s.z -= (hi > .5) * .0035; plaster(s, 31, '#dccfba'); r = noise(s.z.shape, 14, 3); q = lambda P: s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in P])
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
def c_star():
    """the ceiling of rays: twenty-four points, lines of gold on red cedar"""
    a = 1.24; s = Sheet(a, a, 2048 * K, '#8a3a18'); m = a / 2; R = m * .985; n = 24; C = Polygon(ngon(m, m, R, n)); I = cells(chords(m, m, R, n, 11) + chords(m, m, R, n, 8), C); q = []
    for o in ((0, 0), (a, 0), (0, a), (a, a)): q += chords(*o, m * .62, 12, 5) + chords(*o, m * .62, 12, 4)
    cor = []; sq = box(0, 0, a, a).difference(C)
    for g in (sq.geoms if hasattr(sq, 'geoms') else [sq]): cor += cells(q, g)
    dist_ = lambda p: math.hypot(p.centroid.x - m, p.centroid.y - m) / R; ringz = sorted({round(dist_(p), 2) for p in I}); pal = ['#9c3a18', '#7a2514', '#24502f', '#a4461c', '#6e2013', '#b05a1e', '#7a2514', '#24502f', '#953516', '#6e2013', '#a4461c', '#24502f', '#7a2514']
    I.sort(key=lambda p: -Polygon(p.exterior).area)
    def d(c):
        for p in I: k = min(range(len(ringz)), key=lambda i: abs(ringz[i] - dist_(p))); c.drawPath(path(ring(p)), fill(c, pal[k % len(pal)]))
        for i, p in enumerate(cor): c.drawPath(path(ring(p)), fill(c, ['#a84a1c', '#7c2a16', '#c56a22', '#2e5a34', '#963a1a'][int(p.area * 1e6) % 5]))
    s.lay(s.ink(d, False)); L = [ring(p) for p in I + cor]
    ln = s.mask(lambda c: [c.drawPath(path(p), pen(.0038)) for p in L], False); s.paint(ln, '#d0903a'); s.paint(s.mask(lambda c: [c.drawPath(path(p), pen(.0016)) for p in L], False), '#5b1f10', .9)
    def drops(c):
        for p in I + cor:
            if p.area > 1.6e-4: x, y = p.centroid.x, p.centroid.y; t = math.atan2(y - m, x - m); l = min(.030, math.sqrt(p.area) * .8); foliage(c, x - math.cos(t) * l / 2, y - math.sin(t) * l / 2, l, t, ['#dba85a', '#c9772c', '#e6cf9a'][int(p.area * 1e7) % 3], 0., .34)
    s.lay(s.ink(drops, False)); s.raise_(ln, .0035, .002); s.lay(s.ink(lambda c: flower(c, m, m, .060, '#c9822c', n=24, eye='#7c2a16'), False)); return boards(s, 43, 4)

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

@make
def c_door():
    """a painted leaf of a door: stars within stars on dark cedar"""
    a = .34; s = Sheet(a, a, 1024 * K, '#5a2c18'); L = octo(a, 1, math.radians(60)) ; B = box(-a, -a, 2 * a, 2 * a); P = [p for p in cells(L, B)]; dd = lambda p: round(p.area * 1e5); ks = sorted({dd(p) for p in P if box(-.01, -.01, a + .01, a + .01).contains(p.centroid)}); pal = ['#8c2f1a', '#2f5338', '#a8541f', '#5e2616', '#8f3a1a', '#2f5338']
    L = [(tuple(np.add(p, (i * a, j * a))), tuple(np.add(q, (i * a, j * a)))) for p, q in L for i in (0,) for j in (0,)]
    s.lay(s.ink(lambda c: [c.drawPath(path(ring(p)), fill(c, pal[min(range(len(ks)), key=lambda i: abs(ks[i] - dd(p))) % 6])) for p in P], False)); up = s.mask(lambda c: [c.drawPath(path([p, q], False), pen(.0105)) for p, q in L]); s.paint(up, '#8e4d22'); s.paint(s.mask(lambda c: [c.drawPath(path([p, q], False), pen(.0034)) for p, q in L]), '#d8a348', .85); s.raise_(up, .006, .002)
    s.lay(s.ink(lambda c: [flower(c, x, y, r, Y_, n=8, eye=R_) for x, y, r in ((a / 2, a / 2, .036), (0, 0, .020), (a, 0, .020), (0, a, .020), (a, a, .020))])); s.hollow(.6); return boards(s, 59, 3, 'y')

@make
def w_cedar():
    a = .9; s = Sheet(a, a, 1024 * K, '#6b4023'); g = noise(s.z.shape, (3, 70), 61, 5); f = noise(s.z.shape, (8, 220), 62, 3); s.z = g * .0003 + f * .00012; s.c *= np.exp(.13 * g + .08 * f)[..., None]; boards(s, 63, 5, 'y', 0); return s.age(64, .08, .03)

# ---------------------------------------------------------------- the quiet surfaces between
@make
def p_tadelakt():
    """walls: lime plaster rubbed with a stone, clouded, hair-cracked"""
    a = 2.4; s = Sheet(a, a, 1024 * K, '#efebe1'); n, m, f = noise(s.z.shape, 3, 71, 6), noise(s.z.shape, 22, 72, 4), noise(s.z.shape, (30, 12), 73, 4); s.z = n * .0012 + m * .00035 + f * .00012; s.c *= np.exp(.035 * n + .025 * m)[..., None] * np.exp(np.stack([.012 * n, 0 * n, -.022 * n], -1)); r = np.random.default_rng(74); cr = []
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
def z_blue():
    """the low dado of the great rooms: a net of white straps round small stars, blue, black, green and honey"""
    a = .150; n = 2; s = Sheet(a * n, a * n, 1280 * K); L = octo(a, n, math.radians(67.5)); B = box(-a, -a, a * (n + 1), a * (n + 1)); w = .0052; up = unary_union([LineString(l).buffer(w / 2, cap_style=2, join_style=2) for l in L]).intersection(B); C = [g for g in B.difference(up).geoms if g.area > 2e-6]; e = a * (math.sqrt(2) - 1)
    near = lambda x, y, ox, oy: math.hypot((x - ox) - round((x - ox) / a) * a, (y - oy) - round((y - oy) / a) * a)
    def col(p):
        x, y = p.centroid.x, p.centroid.y; i, j = int(math.floor(x / a)), int(math.floor(y / a))
        if near(x, y, a / 2, a / 2) < .006: return [BLUE, BLACK][(i + j) % 2]
        if near(x, y, 0, 0) < .006: return OCHRE
        return [BLUE, GREEN, BLUE, BLACK][(int(round((x + y) / a * 4)) + 8) % 4] if p.area < 4e-4 else WHITE
    straps = [g for g in (up.geoms if hasattr(up, 'geoms') else [up])]; cut = []
    for g in straps:   # the straps are cut into short pieces, as a tiler does
        for i in range(-2, 2 * n + 2):
            for j in range(-2, 2 * n + 2): q = g.intersection(box(i * a / 2, j * a / 2, (i + 1) * a / 2, (j + 1) * a / 2)); cut += [h for h in (q.geoms if hasattr(q, 'geoms') else [q]) if h.geom_type == 'Polygon' and h.area > 1e-7]
    ids = {id(p) for p in cut}; return zellij(s, C + cut, lambda p: WHITE if id(p) in ids else col(p), 19, gap=.0007, dome=.0008)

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
    t = s.ink(tone, aa=False); C = np.float32(lin(hexa('#d3cabb'))) * np.exp((t[..., :1] - .5) * .34 + .05 * u[..., None] - .22 * vein[..., None]) * np.exp((t[..., 1:2] - .4) * np.float32([.07, 0, -.13])); s.c = s.c * (1 - m[..., None]) + C * m[..., None]; edge = np.clip(s.dist(m) / .003, 0, 1); s.z = np.where(m > .5, .0012 * edge + (t[..., 2] - .5) * .0007 + u * .00018 + f * .00005, s.z); return s.age(99, .03, .015, 2)

@make
def c_red():
    """the high ceiling of the council chamber: medallions and running stems of flowers on red cedar, board by board"""
    a, h = 1.10, 1.10; s = Sheet(a, h, 1792 * K, '#a8481f'); r = np.random.default_rng(7); G2 = '#3a5a34'
    med = lambda x, y, w, q: np.vstack([bez((x - w, y), (x - w * .55, y + q * .15), (x - w * .55, y + q), (x, y + q)), bez((x, y + q), (x + w * .55, y + q), (x + w * .55, y + q * .15), (x + w, y)), bez((x + w, y), (x + w * .55, y - q * .15), (x + w * .55, y - q), (x, y - q)), bez((x, y - q), (x - w * .55, y - q), (x - w * .55, y - q * .15), (x - w, y))])
    def d(c):
        for cx, cy in ((a * .25, h * .25), (a * .75, h * .75)):
            for k, (u, w) in enumerate((('#c9772c', 1.), ('#8a2c16', .93), (Y_, .80), ('#a03c1c', .74))): c.drawPath(path(med(cx, cy, .235 * w, .150 * w)), fill(c, u))
            flower(c, cx, cy, .050, W_, n=10, eye=Y_); [flower(c, cx + g * .085, cy, .026, Y_, n=8, eye=R_) for g in (-1, 1)]; [foliage(c, cx + g * .05, cy + v * .012, .062, (0 if g > 0 else math.pi) + g * v * .75, G2, .3 * g * v, .34) for g in (-1, 1) for v in (-1, 1)]; [flower(c, cx, cy + v * .083, .020, B_, n=6) for v in (-1, 1)]
        for cx, cy in ((a * .75, h * .25), (a * .25, h * .75)):
            for g in (-1, 1):
                for v in (-1, 1):
                    f = lambda P: np.array([(cx + g * x, cy + v * y) for x, y in P]); stem(c, f(bez((.0, .02), (.06, .11), (.17, .09), (.20, .0))), .0036, '#5f7a3c'); stem(c, f(bez((.045, .075), (.03, .15), (.10, .20), (.16, .185))), .0030, '#5f7a3c'); stem(c, f(bez((.17, .075), (.21, .12), (.25, .11), (.255, .06))), .0026, '#5f7a3c')
                    for x, y, l, t, b in ((.055, .085, .050, 1.9, .3), (.11, .088, .052, .9, -.3), (.165, .068, .046, .2, .35), (.06, .150, .046, 2.6, .3), (.11, .190, .048, 1.2, -.3), (.215, .110, .040, 1.0, .3), (.02, .045, .046, .2, .3), (.195, .03, .040, 2.6, -.3)): foliage(c, cx + g * x, cy + v * y, l, (t if g > 0 else math.pi - t) * v, G2 if x < .1 else '#6b7f35', b * g * v, .36)
                    flower(c, cx + g * .165, cy + v * .185, .027, ['#d9b45a', W_][g > 0], n=8, eye=R_); flower(c, cx + g * .255, cy + v * .052, .022, '#d98a3a', n=6, eye=W_); flower(c, cx + g * .10, cy + v * .022, .021, B_, n=6, eye=Y_); flower(c, cx + g * .035, cy + v * .205, .018, W_, n=6, eye=Y_, kind=1)
            flower(c, cx, cy, .040, Y_, n=10, eye=G2)
        q = np.random.default_rng(12)
        for i in range(22):
            for j in range(5):
                for b in (0, 1):
                    x, y = (i + .5) * a / 22, h * (b * .5 + .045 + j * .1025); inn = min(math.hypot((x - cx) / .27, (y - cy) / .17) for cx, cy in ((a * .25, h * .25), (a * .75, h * .75), (a * 1.25, h * .25), (-a * .25, h * .75)))
                    if inn < 1 or (.0 < abs((x / a) % 1 - (.75 if b == 0 else .25)) < .20): continue
                    [flower(c, x, y, .013, [Y_, W_, '#d98a3a', B_][int(q.integers(4))], n=6, eye=R_), [foliage(c, x + g * .011, y, .024, (0 if g > 0 else math.pi) + g * .5, G2, .3 * g, .4) for g in (-1, 1)]]
        for y in (0, h / 2): [c.drawRect(skia.Rect(-.1, y - q, a + .1, y + q), fill(c, k)) for q, k in ((.017, '#4c1a10'), (.013, '#c9822c'), (.0055, '#4c1a10'))]; [c.drawCircle(i * a / 24, y, .0034, fill(c, W_)) for i in range(-1, 26)]
    s.lay(s.ink(d)); H, W = s.z.shape; j = (np.abs(((np.arange(H) + .5) / H * 4) % 1 - .5) > .4965)[:, None] * np.ones((1, W)); boards(s, 101, 0, crack=1.15); s.c *= (1 - .7 * j)[..., None]; s.z -= j * .002; return s.age(102, .07, .03, 3)

def holed(s, m, relief=.012):
    """what is not covered by m is open: marked by height 0, everything else stands above"""
    d = np.clip(s.dist(m) / .006, 0, 1); s.z = np.where(m > .5, .5 * relief + .5 * relief * d, 0); s.open = True; return s

@make
def w_lattice():
    """turned wood set diagonally: the arches and the rail over the posts of the great court. White; the colour comes with the piece"""
    a = .20; n = 2; s = Sheet(a, a, 640 * K, '#e9e6de'); d = a / n; L = [((i * d, -.01), ((i + n) * d + .01, a + .0)) for i in range(-n - 1, n + 2)] + [((i * d, 0), ((i - n) * d, a)) for i in range(-1, 2 * n + 2)]; m = s.mask(lambda c: [c.drawPath(path(l, False), pen(.0185)) for l in L] + [c.drawCircle(i * d / 2, j * d / 2, .0165, fill(c)) for i in range(-1, 2 * n + 2) for j in range(-1, 2 * n + 2) if (i + j) % 2 == 0]); holed(s, m); return s.age(111, .06, .01)

@make
def g_iron():
    """window grilles: scrolls of wrought iron, painted yellow"""
    a = .17; s = Sheet(a, a, 640 * K, '#c79a1e'); L = []
    for g in (-1, 1):
        for v in (-1, 1): t = np.linspace(0, 2.35 * TAU, 80); r = .0375 * (1 - t / (2.75 * TAU)); L.append(np.stack([a / 2 + g * (.0425 - r * np.cos(t)), a / 2 + v * (.0425 - r * np.sin(t))], 1))
    m = s.mask(lambda c: [c.drawPath(path(p, False), pen(.0070)) for p in L] + [c.drawPath(path([(x, -.1), (x, a + .1)], False), pen(.0085, cap='butt')) for x in (0, a)] + [c.drawPath(path([(-.1, y), (a + .1, y)], False), pen(.0085, cap='butt')) for y in (0, a)] + [c.drawCircle(a / 2, a / 2, .007, fill(c))]); holed(s, m, .007); return s.age(113, .08, .02)

@make
def m_glass():
    """coloured panes in a net of plaster, over the doors"""
    a = .30; s = Sheet(a, a, 768 * K, '#d8cdb9'); C = ['#c2261d', '#1f4fc0', '#1d8a45', '#e0a51c', '#c2261d', '#1f4fc0']; P = []
    for i in range(3):
        for j in range(3): x, y = (i + .5) * a / 3, (j + .5) * a / 3; P.append((star(x, y, a / 6 * .84, 8), C[(i + 2 * j) % 4])); P.append((ngon(x + a / 6, y + a / 6, a / 6 * .32, 4, math.pi / 4), C[(i + j + 1) % 4]))
    m = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p, k in P]); [s.paint(s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p, k in P if k == q]), q) for q in set(C)]; s.z = np.where(m > .5, 0, .012 * np.clip(s.dist(1 - m) / .006, 0, 1)); return s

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
    a = 1.6; s = Sheet(a, a, 768 * K, '#7a5238'); n, m = noise(s.z.shape, 8, 131, 6), noise(s.z.shape, 60, 132, 3); s.z = n * .006 + m * .0025; s.c *= np.exp(.14 * n + .10 * m)[..., None]; return s.hollow(.6)

@make
def f_blue():
    """the floor of the gallery: white and deep blue, eight-pointed, small, polished by feet"""
    a = .092; n = 4; s = Sheet(a * n, a * n, 1024 * K); P = []; h = a / 2; B = box(-a, -a, a * (n + 1), a * (n + 1))
    for i in range(-1, n + 1):
        for j in range(-1, n + 1): P.append(Polygon(star(i * a + h, j * a + h, h, 8, h * .7654)))
    ids = {id(p) for p in P}; P += [g for g in B.difference(unary_union([p.buffer(1e-5, join_style=2) for p in P])).geoms if g.area < a * a]
    return zellij(s, P, lambda p: '#1d2f5c' if id(p) in ids else WHITE, 141, gap=.0012, dome=.0007)

@make
def c_bouquet():
    """the painted panels of doors and shutters: a bouquet on dark green"""
    a = .46; h = .92; s = Sheet(a, h, 896 * K, '#26352f'); m = a / 2; r = np.random.default_rng(5)
    def d(c):
        c.drawRect(skia.Rect(0, 0, a, h), fill(c, '#7a3218')); c.drawRoundRect(skia.Rect(.030, .030, a - .030, h - .030), .03, .03, fill(c, Y_)); c.drawRoundRect(skia.Rect(.037, .037, a - .037, h - .037), .03, .03, fill(c, '#26352f'))
        for g in (-1, 1):
            f = lambda P: np.array([(m + g * x, y) for x, y in P])
            for P in (((0, .13), (.02, .3), (.13, .28), (.12, .44)), ((0, .2), (.03, .42), (.15, .46), (.10, .60)), ((0, .3), (.02, .55), (.09, .6), (.045, .73)), ((0, .16), (.05, .22), (.09, .22), (.105, .30))): stem(c, f(bez(*P)), .0030, '#a9893f')
            for i in range(26): y = .24 + .56 * r.random(); w = .155 * math.sin(math.pi * min(1, (y - .20) / .62)) ** .8; x = w * (.12 + .88 * r.random()); foliage(c, m + g * x, y, .034, (r.random() * 2.4 - .5) if g > 0 else math.pi - (r.random() * 2.4 - .5), ['#5d7a3c', '#7f8a3c', '#3f6a48'][i % 3], .3 * g, .36)
            for x, y, q, k, kd in ((.12, .44, .030, '#c4553a', 0), (.10, .60, .026, W_, 1), (.05, .72, .023, '#d98a3a', 0), (.07, .37, .024, B_, 0), (.105, .30, .020, W_, 0), (.065, .52, .026, Y_, 0), (.145, .52, .017, B_, 1), (.035, .64, .018, B_, 0), (.045, .25, .018, '#c4553a', 1)): flower(c, m + g * x, y, q, k, n=8, eye=R_ if k != '#c4553a' else Y_, kind=kd)
        flower(c, m, .45, .036, W_, n=10, eye=R_); flower(c, m, .58, .027, '#c4553a', n=8, eye=Y_); flower(c, m, .32, .026, Y_, n=8); flower(c, m, .80, .022, B_, n=8, kind=1); P = np.vstack([bez((m - .022, .07), (m - .05, .10), (m - .04, .15), (m - .015, .165)), bez((m + .015, .165), (m + .04, .15), (m + .05, .10), (m + .022, .07))]); c.drawPath(path(P), fill(c, Y_)); c.drawPath(path(P), pen(.002, D_))
    s.lay(s.ink(d, False)); return boards(s, 151, 2, 'y')

if __name__ == '__main__':
    import time; os.makedirs(OUT, exist_ok=True); f = OUT + '/sheets.json'; J = json.load(open(f)) if os.path.exists(f) else {}
    for n in sys.argv[2:] or ALL: t = time.time(); s = ALL[n](); J[n] = s.save(f'{OUT}/{n}'); print(n, J[n], round(time.time() - t, 1), 's', flush=True)
    J = {**(json.load(open(f)) if os.path.exists(f) else {}), **{k: J[k] for k in (sys.argv[2:] or ALL)}}; json.dump(J, open(f, 'w'))
