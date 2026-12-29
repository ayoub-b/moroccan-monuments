"""The carving of the two faces of Bab Rouah as pictures of heights, for tools/bake_rouah.py. Each order of the outer face lies a good hand behind the one before it, and every lobe is a hollow of its own. Half of each face; the shader mirrors it. Everything is drawn here from the geometry seen in photographs
(radii, number of lobes, kinds of motif); the leaves and scrolls are of our own making, and the bands that hold writing in reality carry a plain scroll.
fine: height of the surface against the plane it lies on, -70..+35 mm. deep: how far it lies behind the foremost plane, 0..1.02 m. ao: how much sky it sees."""
import math, io, base64, sys, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur, zoom
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union
from shapely import affinity
PI, K, S = math.pi, 160, 2                                      # points to the metre in the finished picture; drawn S times finer
LO, HI = -.070, .035
class Sheet:
    def __init__(s, w, y0, y1): s.w, s.y0, s.y1, s.k = w, y0, y1, K * S; s.n = (round((y1 - y0) * s.k), round(w * s.k)); s.h = np.zeros(s.n, 'f4'); yy, xx = np.mgrid[0:s.n[0], 0:s.n[1]].astype('f4'); s.x = (xx + .5) / s.k; s.y = y1 - (yy + .5) / s.k
    def mask(s, g):
        im = Image.new('1', (s.n[1], s.n[0])); d = ImageDraw.Draw(im); q = lambda r: [((x) * s.k, (s.y1 - y) * s.k) for x, y in r.coords]
        for p in getattr(g, 'geoms', [g]):
            if p.is_empty or p.geom_type != 'Polygon': continue
            d.polygon(q(p.exterior), fill=1)
            if p.interiors:
                hole = Image.new('1', im.size); dd = ImageDraw.Draw(hole)
                for r in p.interiors: dd.polygon(q(r), fill=1)
                # what lies inside a hole is left as it was drawn before only if nothing else covers it: parts are disjoint, so clearing is right
                im = Image.fromarray(np.asarray(im) & ~np.asarray(hole)); d = ImageDraw.Draw(im)
        return np.asarray(im)
    def inside(s, m): return edt(m) / s.k                       # distance from the edge, metres
    def to(s, m): return edt(~m) / s.k
def up(d, r): t = np.clip(d / r, 0, 1); return np.sqrt(np.clip(t * (2 - t), 0, 1))              # rounded shoulder
def lines(L, w, cap=1): return unary_union([LineString(p).buffer(w, cap_style=cap, quad_segs=4) for p in L])
def polar(r, a, yc): return (r * math.sin(a), yc + r * math.cos(a))                              # a from the crown, clockwise
def weave(sh, A, B, w, gap, r, H, wide=None):
    """two families of strands that pass over and under each other in turn. A, B: polylines; returns the height above the ground, and where there is any strand"""
    la, lb = [LineString(p) for p in A], [LineString(p) for p in B]; over = {0: [], 1: []}
    for fam, (P, Qs) in enumerate(((la, lb), (lb, la))):
        for i, l in enumerate(P):
            at = []
            for j, m in enumerate(Qs):
                if l.distance(m) > 1e-9: continue
                x = l.intersection(m)
                for p in getattr(x, 'geoms', [x]):
                    if p.geom_type == 'Point': at.append(l.project(p))
            at = sorted(at); 
            for n, t in enumerate(at):
                if (n + i + fam) % 2: continue
                a = (at[n - 1] + t) / 2 if n else t - 3 * w; b = (at[n + 1] + t) / 2 if n + 1 < len(at) else t + 3 * w
                from shapely.ops import substring
                q = substring(l, max(0, max(a, t - 4 * w)), min(l.length, min(b, t + 4 * w)))
                if q.length > 1e-6: over[fam].append(q)
    ma, mb = sh.mask(lines(A, w)), sh.mask(lines(B, w)); ha, hb = up(sh.inside(ma), r) * H, up(sh.inside(mb), r) * H
    ca = sh.mask(unary_union([q.buffer(w + gap, cap_style=2) for q in over[0]])) if over[0] else np.zeros(sh.n, bool); cb = sh.mask(unary_union([q.buffer(w + gap, cap_style=2) for q in over[1]])) if over[1] else np.zeros(sh.n, bool)
    return np.maximum(np.where(cb, 0, ha), np.where(ca, 0, hb)), ma | mb
# ---- leaves: a half palmette, curved, with a small counter-lobe at its root; returned as (outline, midrib)
def leaf(x, y, a, l, w, curl=.5):
    n = 14; mid, L, R = [], [], []; px, py = x, y
    for i in range(n + 1):
        t = i / n; b = a + curl * t * t * 1.6; q = w * math.sin(PI * min(1, t ** .75 * .96 + .04)) ** .8 * (1 - .25 * t); mid.append((px, py)); nx, ny = math.cos(b), -math.sin(b); L.append((px - nx * q * .62, py - ny * q * .62)); R.append((px + nx * q, py + ny * q)); px += math.sin(b) * l / n; py += math.cos(b) * l / n
    return Polygon(L + R[::-1]).buffer(0), mid
def palmette(x, y, a, l, side=1):
    g, m = leaf(x, y, a, l, l * .20, .55 * side); g2, m2 = leaf(x, y, a - side * 1.15, l * .42, l * .13, -1.1 * side); return [g, g2], [m[1:-2], m2[1:-2]]
def scroll(x, y, R, d, a0, turns=.95, n=3):
    """a stem rolling inwards round a split leaf that fills the middle, with a few leaves on its inner side"""
    stem, G, M = [], [], []; f = lambda t: (R * (.97 - .52 * t ** 1.1), a0 + d * t * turns * 2 * PI)
    for i in range(49): r, a = f(i / 48); stem.append((x + r * math.sin(a), y + r * math.cos(a)))
    r, a = f(1); b = a + d * (PI / 2 + .55); X, Y = x + r * math.sin(a), y + r * math.cos(a)
    for c, l, w, q in ((0, 1.02, .25, .75), (-.95, .62, .17, -.9)): g, m = leaf(X, Y, b + d * c, R * l, R * w, d * q); G.append(g); M.append(m[1:-2])
    for i in range(n):
        t = .10 + .62 * i / n; r, a = f(t); g, m = leaf(x + r * math.sin(a), y + r * math.cos(a), a + d * (PI / 2 + .62), R * (.50 - .16 * t), R * .15, d * .9); G.append(g); M.append(m[1:-2])
    return stem, G, M
def leafwork(sh, region, rnd, R0, R1, stems=.0095, H=.034, n=12000, fill=True, keep=None):
    """fills a region with scrolls of falling size, then the gaps with single leaves"""
    put, st, G, M = [], [], [], []; x0, y0, x1, y1 = region.bounds; free = region.buffer(-.02)
    for k in range(n):
        R = R0 + (R1 - R0) * (k / n) ** .7; x, y = x0 + (x1 - x0) * rnd.random(), y0 + (y1 - y0) * rnd.random()
        if any((x - a) ** 2 + (y - b) ** 2 < (R + c) ** 2 * .96 for a, b, c in put): continue
        if not free.contains(Point(x, y)) or free.exterior.distance(Point(x, y)) < R or (keep is not None and keep.distance(Point(x, y)) < R): continue
        put.append((x, y, R)); s, g, m = scroll(x, y, R * .97, 1 if rnd.random() < .5 else -1, rnd.random() * 6.28, .95, 3 if R > .12 else 2); st.append(s); G += g; M += m
    g = unary_union(G).intersection(region); h = np.zeros(sh.n, 'f4'); taken = sh.mask(unary_union([g, lines(st, stems + .006)]))
    if fill:
        more, mids = [], []; dist = sh.inside(sh.mask(region) & ~taken); 
        for _ in range(900):
            i = int(np.argmax(dist)); r = min(.062, dist.flat[i])
            if r < .017: break
            yy, xx = np.unravel_index(i, sh.n); x, y = sh.x[yy, xx], sh.y[yy, xx]; a = rnd.random() * 6.28; l = r * 2.6; p, m = leaf(x - math.sin(a) * l * .5, y - math.cos(a) * l * .5, a, l, r * .85, .7 if rnd.random() < .5 else -.7); more.append(p); mids.append(m[2:-3])
            w = int(r * 3.2 * sh.k) + 2; a0, a1, b0, b1 = max(0, yy - w), yy + w, max(0, xx - w), xx + w; sub = dist[a0:a1, b0:b1]; sub[np.hypot(sh.x[a0:a1, b0:b1] - x, sh.y[a0:a1, b0:b1] - y) < r * 1.32] = 0
        g = unary_union([g, unary_union(more).intersection(region)]); M += mids
    m = sh.mask(g); h = up(sh.inside(m), .020) * H; rib = sh.mask(lines([q for q in M if len(q) > 1], .0030)); h -= np.where(m, .011 * np.clip(1 - sh.to(rib) / .006, 0, 1), 0); s = sh.mask(lines(st, stems).intersection(region)); ds = sh.inside(s); near = sh.to(s); h = np.where(near < .006, 0, h); return np.maximum(h, up(ds, stems) * H * .95)
def vine(sh, region, rnd, keep, start, H=.042, top=.33, low=.112):
    """one growing vine: every scroll springs from the outer turn of another and winds the other way, so that a stem can be followed from scroll to scroll through the whole field; between the stems the ground stays free. Largest first, and only the corners that stay empty get a leaf"""
    k = 80; x0, y0, x1, y1 = region.bounds; X, Y = np.meshgrid(np.arange(x0, x1, 1 / k), np.arange(y1, y0, -1 / k)); im = Image.new('1', (X.shape[1], X.shape[0])); d_ = ImageDraw.Draw(im); q = lambda g: [((x - x0) * k, (y1 - y) * k) for x, y in g.exterior.coords]; d_.polygon(q(region), fill=1); d_.polygon(q(keep), fill=0)
    clear = edt(np.pad(np.asarray(im), 1))[1:-1, 1:-1] / k - .036; C = []
    def put(x, y, r, j): C.append((x, y, r, -C[j][3] if j >= 0 else 1, j))
    i = np.argmin(np.hypot(X - start[0], Y - start[1])); put(X.flat[i], Y.flat[i], min(top, clear.flat[i]), -1)
    while len(C) < 400:
        D = np.stack([np.hypot(X - c[0], Y - c[1]) - c[2] for c in C]); j = D.argmin(0); near = np.take_along_axis(D, j[None], 0)[0]; np.put_along_axis(D, j[None], 9, 0); other = D.min(0) - .034 if len(C) > 1 else np.full_like(near, 9)
        ok = (near <= clear) & (near <= other) & (near <= top) & (near >= low); v = np.where(ok, near + .05 * np.minimum(clear, .3), 0); i = int(v.argmax())
        if v.flat[i] <= 0: break
        put(X.flat[i], Y.flat[i], near.flat[i], int(j.flat[i]))
    st, G, M = [], [], []
    for x, y, R, d, j in C:
        a0 = math.atan2(C[j][0] - x, C[j][1] - y) if j >= 0 else 0; T = 1.50 if R > .22 else 1.36 if R > .15 else 1.16; f = lambda t: (R * (1 - .58 * max(0, (t * T - .70) / (T - .70)) ** 1.10), a0 + d * t * T * 2 * PI); w = min(.036, max(.022, .135 * R))
        st.append(taper([(x + r * math.sin(a), y + r * math.cos(a)) for r, a in (f(i / 80) for i in range(81))], w, w * .50))
        r, a = f(1); b = a + d * (PI / 2 + .50); u, v = x + r * math.sin(a), y + r * math.cos(a)
        for e, l, q, z in ((0, 1.12, .44, .85), (-1.10, .74, .32, -.95)): g, m = frond(u, v, b + d * e, R * l, R * q * (1 if d * z > 0 else -1), d * z, 5 if R > .2 else 4); G.append(g); M.append(m[4:-6])
        for t in ((.22, .50, .80) if R > .22 else (.30, .68) if R > .15 else ()):      # leaves on the inner side of the turn
            r, a = f(t / T); g, m = frond(x + r * math.sin(a), y + r * math.cos(a), a + d * (PI / 2 + .48), R * .64, R * .25 * d, d * .95, 3); G.append(g); M.append(m[4:-6])
    st = unary_union(st); g = unary_union(G).intersection(region); taken = sh.mask(unary_union([g, st, *[Point(c[0], c[1]).buffer(c[2]) for c in C]])); dist = sh.inside(sh.mask(region.difference(keep)) & ~taken); more = []
    for _ in range(160):                                              # the three-cornered gaps between the scrolls
        i = int(dist.argmax()); r = dist.flat[i]
        if r < .034: break
        yy, xx = np.unravel_index(i, sh.n); u, v = sh.x[yy, xx], sh.y[yy, xx]; r = min(r, .10); c = min(C, key=lambda c: math.hypot(c[0] - u, c[1] - v) - c[2]); a = math.atan2(u - c[0], v - c[1]); o = math.hypot(u - c[0], v - c[1]) - c[2]
        for e, l in ((0, 1.0), (.95, .66), (-.95, .66)): p, m = leaf(u - math.sin(a) * o, v - math.cos(a) * o, a + e, (o + r * .85) * l, r * .56 * (1 if e == 0 else .8), .3 * (e or .6)); more.append(p); M.append(m[1:-2])
        w = int(r * 2.2 * sh.k) + 2; sub = np.s_[max(0, yy - w):yy + w, max(0, xx - w):xx + w]; dist[sub][np.hypot(sh.x[sub] - u, sh.y[sub] - v) < r * 2] = 0
    g = unary_union([g, unary_union(more).intersection(region)]); m = sh.mask(g); h = stalk(sh, m, H * .84, .012, .05); rib = sh.mask(lines([q for q in M if len(q) > 1], .0040)); h -= np.where(m, .014 * np.clip(1 - sh.to(rib) / .008, 0, 1), 0)
    s = sh.mask(st.intersection(region)); h = np.where(sh.to(s) < .009, 0, h); return np.maximum(h, stalk(sh, s, H)), C
def taper(P, w0, w1):
    """a stem that grows thinner on its way: outline round a line of points, half width w0 at the root, w1 at the tip, both ends round"""
    q = np.array(P); d = np.gradient(q, axis=0); d /= np.maximum(np.hypot(d[:, 0], d[:, 1]), 1e-9)[:, None]; n = np.stack([-d[:, 1], d[:, 0]], 1); w = (w0 + (w1 - w0) * np.linspace(0, 1, len(q)))[:, None]; S = [Polygon([tuple(p) for p in (q[i] + n[i] * w[i], q[i + 1] + n[i + 1] * w[i + 1], q[i + 1] - n[i + 1] * w[i + 1], q[i] - n[i] * w[i])]).buffer(1e-5) for i in range(len(q) - 1)]; return unary_union([*S, Point(*q[0]).buffer(w0), Point(*q[-1]).buffer(w1)])
def stalk(sh, m, H, r=.011, w=.034): d = sh.inside(m); return H * (.74 * up(d, r) + .26 * up(d, w))      # steep flanks, a gently rounded back: stands clear of its ground
def frond(x, y, a, l, w, curl=.5, k=5):
    """a half palmette: one smooth edge, the other in k round lobes; returned as (outline, midrib)"""
    n = 40; mid, L, R = [], [], []; px, py = x, y
    for i in range(n + 1):
        t = i / n; b = a + curl * t * t * 1.6; q = w * math.sin(PI * min(1, t ** .75 * .96 + .04)) ** .8 * (1 - .25 * t); mid.append((px, py)); nx, ny = math.cos(b), -math.sin(b); o = q * (.86 + .24 * abs(math.sin(PI * k * t)) ** .6); L.append((px - nx * q * .50, py - ny * q * .50)); R.append((px + nx * o, py + ny * o)); px += math.sin(b) * l / n; py += math.cos(b) * l / n
    return Polygon(L + R[::-1]).buffer(0), mid
def netting(sh, A, B, y0, side, region, w, H, gap=.009):
    """a net of two families of stepped strands. side: the way one strand takes from (0, B) down to (A, 0). At every knot one strand passes over and the other dives under it, turn about along each strand"""
    x0, _, x1, _ = region.bounds; S = {0: [], 1: []}; O = {0: [], 1: []}; hw = .5 * math.hypot(A, B) * .62
    for f in (0, 1):
        for i in range(-40, 60):
            P = []; N = []
            for j in range(0, 34):                            # knots at (A * m, y0 + B * n), m + n odd
                m = (i * 2 - j) if f == 0 else (j - 40 + i * 2); m = i * 2 - 40 + j; n_ = 33 - j - 1; X = A * m * (1 if f == 0 else -1) + (0 if f == 0 else 2 * A * 0); Y = y0 + B * n_
                P += [(X + (u if f == 0 else -u), Y - B + v) for u, v in side[:-1]]; N.append((X, Y, m))
            l = LineString(P)
            if not l.intersects(region): continue
            S[f].append(l)
            for X, Y, m in N:
                if (m + f) % 2 == 0 and region.buffer(.3).contains(Point(X, Y)): O[f].append(l.intersection(Point(X, Y).buffer(hw)))
    h = np.zeros(sh.n, 'f4'); a = {f: sh.mask(unary_union([l.buffer(w, cap_style=2, join_style=1) for l in S[f]])) for f in S}; k = {f: up(sh.inside(a[f]), .013) * (.80 * H) + up(sh.inside(a[f]), w) * (.20 * H) for f in S}
    for f in (0, 1):
        o = unary_union(O[1 - f]); near = sh.to(sh.mask(o.buffer(w))); dive = np.clip(1 - near / .055, 0, 1); k[f] = np.where(near < gap, .22 * H, k[f] * (1 - .42 * dive * dive * (3 - 2 * dive))); k[f] = np.where(a[f], k[f], 0)
    top = {f: sh.mask(unary_union(O[f]).buffer(w, cap_style=2)) for f in S}
    for f in (0, 1): d = a[f] & top[f]; full = up(sh.inside(a[f]), .013) * (.80 * H) + up(sh.inside(a[f]), w) * (.20 * H); k[f] = np.where(d, full, k[f])
    return np.where(top[0] & a[0], k[0], np.where(top[1] & a[1], k[1], np.maximum(k[0], k[1]))), a[0] | a[1]
def lobes(r, yc, n, a, bulge, dart=0):
    """the scalloped edge of an arch from -a to +a about the crown: n round lobes biting outwards, between them pointed ones if dart > 0 (their share of a lobe)"""
    o, cusp = [], []; tot = n + (n - 1) * dart; t = -a
    for i in range(n):
        w = 2 * a / tot; cusp.append(t)
        for j in range(9): q = j / 8; b = t + w * q; o.append(polar(r + bulge * math.sin(PI * q) ** .62, b, yc))
        t += w
        if dart and i < n - 1:
            cusp.append(t); wd = w * dart
            for j in range(1, 6): q = j / 6; b = t + wd * q; o.append(polar(r + bulge * .86 * (1 - abs(2 * q - 1)) ** .7, b, yc))
            t += wd
    cusp.append(t); return o, cusp
def shell(sh, x, y, R, H=.05):
    """a scallop shell of nine ribs over two small volutes"""
    dx, dy = sh.x - x, sh.y - (y - R * .55); r, a = np.hypot(dx, dy), np.arctan2(dx, dy); n, W = 9, 1.35; f = (a / W * n / 2); rib = np.abs(f - np.round(f)) * 2; edge = R * 1.42 * (1 - .10 * rib ** 2) * np.cos(np.clip(a, -1.4, 1.4) * .42)
    on = (np.abs(a) < W) & (r < edge) & (r > R * .16); h = np.where(on, H * (.35 + .65 * np.sqrt(np.clip(1 - (rib * .96) ** 2, 0, 1))) * np.clip((edge - r) / .03, 0, 1) ** .5 * np.clip(r / (R * .7), .35, 1), 0)
    for s in (-1, 1):
        q = np.hypot(sh.x - x - s * R * .36, sh.y - (y - R * .62)); b = np.arctan2(sh.y - (y - R * .62), (sh.x - x) * s - R * .36); h = np.maximum(h, np.where(q < R * .26, H * .8 * (.45 + .55 * np.cos(q / (R * .26) * 9 - b)) ** .5 if False else H * .8 * np.sqrt(np.clip(.5 + .5 * np.cos(q / (R * .26) * 2 * PI * 1.5 - b), 0, 1)), 0))
    return h, (np.hypot(sh.x - x, sh.y - y) < R * 1.22)
def serpent(sh, x, y, R, d=1, H=.05, w=.030):
    """the snake whose tail turns into the arch: a coil with a small head"""
    P = []
    for i in range(80): t = i / 79; r = R * (1 - .82 * t); a = PI / 2 * d * -1 + d * t * 2.05 * 2 * PI; P.append((x + r * math.sin(a), y + r * math.cos(a)))
    m = sh.mask(lines([P], w * .82)); h = up(sh.inside(m), w) * H; c = np.hypot(sh.x - P[-1][0], sh.y - P[-1][1]); return np.maximum(h, np.where(c < w * 1.5, H * 1.1 * np.sqrt(np.clip(1 - (c / w / 1.5) ** 2, 0, 1)), 0)), sh.mask(Point(x, y).buffer(R + w))
def finish(sh, h, plane, name):
    """h: relief against its plane; plane: metres behind the foremost plane (the whole face from the sill up, at K/2)"""
    n = S; f = h[:sh.n[0] // n * n, :sh.n[1] // n * n].reshape(sh.n[0] // n, n, sh.n[1] // n, n).mean((1, 3)); return f
def webp(a, q): b = io.BytesIO(); Image.fromarray(np.clip(a * 255 + .5, 0, 255).astype('u1')).save(b, 'WEBP', quality=q, method=6); return base64.b64encode(b.getvalue()).decode()
def sky(d, k):
    """share of the sky seen by each point of a surface lying d metres deep"""
    o = np.zeros_like(d)
    for s, w in ((.03, .55), (.09, .60), (.25, .55), (.7, .35)): b = blur(-d, s * k, mode='nearest'); o += w * np.clip((b + d) / s, 0, 1.2)
    return np.clip(1 - o * .8, .12, 1)

YC, AOUT, IMP = 4.2, None, 3.0
D1, D2, D3, HOLLOW = .25, .50, .60, (.20, .14)                    # metres: how far the second and third order and the later brickwork lie behind the face; how far the lobes go back beyond that. After the shadows in photographs 0010, 0012, 0018
def foot(r, yc=YC, y=IMP + .06): return PI / 2 + math.asin((yc - y) / r)
def outer():
    import random; rnd = random.Random(1197); sh = Sheet(6.5, 2.6, 11.1); R1, R2, R3, R4 = 2.94, 3.45, 4.5, 5.5; h = np.zeros(sh.n, 'f4'); r = np.hypot(sh.x, sh.y - YC); a = np.arctan2(sh.x, sh.y - YC)
    a3, a1 = foot(R3), foot(R1); big, cb = lobes(R3, YC, 33, a3, .16); small, cs = lobes(R1, YC, 19, a1, .165, .42); E = {'big': big, 'small': small}
    plane = Polygon([(-9, 0), *[(p[0], p[1]) for p in [(big[0][0], 0), *big, (big[-1][0], 0)]], (9, 0), (9, 12), (-9, 12)]); lay2 = Polygon([(small[0][0], 0), *small, (small[-1][0], 0), (R3 + .5, 0), (R3 + .5, 12), (-R3 - .5, 12), (-R3 - .5, 0)]); P0 = sh.mask(plane.buffer(0)); P1 = ~P0 & sh.mask(lay2.buffer(0)); above = sh.y > IMP
    # third ring: from every cusp two strands rise, cross over the lobe, swell into a bulb and meet again under the outer line
    w = 2 * a3 / 33; A, B = [], []; prof = [(0, 0), (.10, .10), (.24, .50), (.36, .62), (.50, .82), (.62, .90), (.74, .91), (.85, .80), (.91, .64), (.94, .50)]
    from numpy import interp
    T = [i / 40 * .94 for i in range(41)]; tx, ty = zip(*prof)
    from scipy.interpolate import PchipInterpolator; f = PchipInterpolator(tx, ty)
    for i in range(34):
        c = cb[i]
        for fam, s in ((A, 1), (B, -1)):
            if abs(c + s * w * .5) > a3 + .02: continue
            fam.append([polar(R3 + .03 + (R4 - R3 - .08) * t, c + s * w * float(f(t)), YC) for t in T])
    A, B = [[p for p in q] for q in A], [[p for p in q] for q in B]; wv, m = weave(sh, A, B, .044, .011, .024, .052); band = P0 & (r < R4) & above
    base = -.050 + .0 * r; edge = up(np.clip(edt(P0) / sh.k, 0, 1), .03); g3 = np.maximum(base + wv, np.where(edt(P0) / sh.k < .075, -.004, -1)); line = lines([[polar(R3 + .055 + .16 * math.sin(PI * j / 8) ** .62, cb[i] + w * j / 8, YC) for j in range(9)] for i in range(33)], .010)
    # a small bud in every bulb and between them
    buds = []; 
    for i in range(33):
        c = (cb[i] + cb[i + 1]) / 2
        buds.append(affinity.rotate(affinity.scale(Point(polar(R3 + .60 * (R4 - R3), c, YC)).buffer(1), .050, .135), -math.degrees(c), origin='centroid'))
    for i in range(1, 33): buds.append(affinity.rotate(affinity.scale(Point(polar(R3 + .33 * (R4 - R3), cb[i], YC)).buffer(1), .032, .085), -math.degrees(cb[i]), origin='centroid'))
    for i in range(1, 33):
        x, y = polar(R4 - .06, cb[i], YC)
        for q in (-1, 1): buds.append(leaf(x, y, cb[i] + PI + q * .62, .25, .05, -q * .75)[0])
    bm = sh.mask(unary_union(buds)); g3 = np.maximum(g3, -.050 + up(sh.inside(bm), .03) * .034); h = np.where(band, g3, h)
    # second ring: waved voussoirs
    G = []; 
    for i in range(34): G.append([polar(R2 + .02 + (R3 + .10 - R2) * t, cb[i] + w * .20 * math.sin(2 * PI * (1.15 * t + .05)) * (1 - .3 * t), YC) for t in [j / 24 for j in range(25)]])
    gm = sh.mask(lines(G, .007)); dg = sh.to(gm); v2 = P1 & (r > R2) & above; pil = -.052 + .052 * up(np.clip(dg, 0, 1), .055); h = np.where(v2, np.maximum(pil, -.06), h)
    # first ring: two scalloped lines that cross each other, between the small lobes and the roll
    w1 = 2 * a1 / 19; A = [[polar(3.215 + .112 * math.cos(2 * PI * t / w1), t, YC) for t in np.linspace(-a1, a1, 700)]]; B = [[polar(3.215 - .112 * math.cos(2 * PI * t / w1), t, YC) for t in np.linspace(-a1, a1, 700)]]; wv, m = weave(sh, A, B, .026, .008, .016, .040); v1 = P1 & (r <= R2) & above; h = np.where(v1, np.maximum(-.042 + wv, np.where(edt(P1) / sh.k < .035, -.004, -1)), h)
    roll = np.sqrt(np.clip(1 - ((r - R2) / .036) ** 2, 0, 1)); h = np.where(P1 & above & (np.abs(r - R2) < .05), np.maximum(-.035, -.035 + .062 * roll), h)
    out = np.sqrt(np.clip(1 - ((r - R4) / .030) ** 2, 0, 1)); h = np.where(above & (np.abs(r - R4) < .045), -.040 + .060 * out, h)
    # spandrels
    FX, FY = 5.60, 10.14; field = box(0, IMP + .02, FX - .05, FY - .05).difference(Point(0, YC).buffer(R4 + .05, quad_segs=64)); field = max(getattr(field, 'geoms', [field]), key=lambda g: g.area); sx, sy = 4.45, 9.13; disc = Point(sx, sy).buffer(.50); lw = vine(sh, field, rnd, disc, (3.66, 9.50))[0]; fm = sh.mask(field.buffer(.0)); h = np.where(fm, -.044 + lw, h); s, on = shell(sh, sx, sy, .40, .066); ringm = np.sqrt(np.clip(1 - ((np.hypot(sh.x - sx, sh.y - sy) - .475) / .02) ** 2, 0, 1)); h = np.where(on, np.maximum(-.050 + s, -.050 + .05 * ringm), h)
    # frame: a roll, then a band with a plain running scroll, then another roll
    side = (sh.x > FX) & (sh.y > IMP); d = np.where(sh.y > FY + (sh.x - FX), sh.y - FY, sh.x - FX); isband = (d > 0) & above; B0, B1 = .05, .62
    bs = [];
    def run(p0, p1, R=.245):
        """a wave of half circles, each holding a scroll"""
        L = math.hypot(p1[0] - p0[0], p1[1] - p0[1]); n = max(1, round(L / (R * 2))); R = min(.25, L / n / 2); back = PI if abs(p1[0] - p0[0]) < .1 else -PI / 2; st = []; G_, M_ = [], []
        for i in range(n):
            t = (i + .5) / n; x, y = p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t; d = 1 if i % 2 else -1; st.append([(x + R * math.sin(back + d * PI * j / 16), y + R * math.cos(back + d * PI * j / 16)) for j in range(17)]); q = scroll(x, y, R * .99, d, back + d * .35, 1.0, 3); st.append(q[0]); G_ += q[1]; M_ += q[2]
            for e in (.55, 1.0): g, m = leaf(x - R * .93 * math.sin(back + d * PI * e) * -1, y - R * .93 * math.cos(back + d * PI * e) * -1, back + d * (PI * e + .9), R * .8, R * .19, d * -.5); G_.append(g); M_.append(m[1:-2])
        return st, G_, M_
    c = FX + (B0 + B1) / 2; cy = FY + (B0 + B1) / 2; q1 = run((c, IMP + .06), (c, FY - .02)); q2 = run((0, cy), (FX - .02, cy)); st = q1[0] + q2[0]; gg = unary_union(q1[1] + q2[1]).buffer(0); inb = box(FX + B0, IMP + .03, FX + B1, FY + B1).union(box(0, FY + B0, FX + B1, FY + B1)); gg = gg.intersection(inb.buffer(-.02)); gm = sh.mask(gg); hb = stalk(sh, gm, .032, .012, .04); rb = sh.mask(lines([q for q in q1[2] + q2[2] if len(q) > 1], .003)); hb -= np.where(gm, .009 * np.clip(1 - sh.to(rb) / .006, 0, 1), 0); sm_ = sh.mask(unary_union([lines([st[i]], .0190) if len(st[i]) == 17 else taper(st[i], .0190, .0110) for i in range(len(st))]).intersection(inb)); hb = np.where(sh.to(sm_) < .008, 0, hb); hb = np.maximum(hb, stalk(sh, sm_, .038, .010, .019))
    # corner: an eight-pointed star
    ccx, ccy = c, cy; u, v = np.abs(sh.x - ccx), np.abs(sh.y - ccy); st8 = np.minimum(np.maximum(u, v), (u + v) / math.sqrt(2)); star = np.where(st8 < .20, up(.20 - st8, .02) * .03, 0); star = np.where((st8 < .165) & (st8 > .15), .008, star); ros = np.hypot(sh.x - ccx, sh.y - ccy); star = np.where(ros < .11, .012 + .018 * np.sqrt(np.clip(.5 + .5 * np.cos(8 * np.arctan2(sh.y - ccy, sh.x - ccx)), 0, 1)) * np.clip((.11 - ros) / .02, 0, 1), star); hb = np.where((u < .30) & (v < .30), star, hb)
    h = np.where(isband & (d < B1), -.040 + hb, h)
    for q, w_ in ((0, .028), (B1 + .015, .024)): rr = np.sqrt(np.clip(1 - ((d - q) / w_) ** 2, 0, 1)); h = np.where(above & (np.abs(d - q) < w_ + .010), -.030 + .052 * rr, h)
    foot_ = (sh.y > IMP) & (sh.y < IMP + .03); h = np.where(foot_ & P0, 0, h); h = np.where((sh.y <= IMP), 0, h)
    s, on = serpent(sh, 3.10, 3.30, .20); h = np.where(on & (sh.y > 3.0), np.maximum(-.05 + s * 1.25, -.05), h)
    # how deep every point lies: planes of the orders, then the relief
    k = K // 2; ny, nx = round(11.5 * k), round(6.5 * k)
    im = Image.new('L', (nx * 2, ny * 2)); d_ = ImageDraw.Draw(im); q = lambda P: [(x * k * 2, (11.5 - y) * k * 2) for x, y in P]
    def cut(P, v): d_.polygon(q(P), fill=round(v / 1.02 * 255))
    cut([(big[0][0], 0), *big, (big[-1][0], 0)], D1); cut([(small[0][0], 0), *small, (small[-1][0], 0)], D2); cut([(-2.05, 0), *arch(2.05, 2.05, 4.2, .10), (2.05, 0)], D3); cut([(-1.65, 0), *arch(1.65, 1.66, 2.9, .06, 2.85), (1.65, 0)], 1.02)
    pl = np.asarray(im.resize((nx, ny), Image.BOX)).astype('f4') / 255 * 1.02
    yy, xx = np.mgrid[0:ny, 0:nx].astype('f4'); rr, hi = np.hypot((xx + .5) / k, 11.5 - (yy + .5) / k - YC), 11.5 - (yy + .5) / k > IMP; pl += np.where(hi & (np.abs(pl - D1) < .03), HOLLOW[0] * np.clip((rr - R3) / .16, 0, 1), 0) + np.where(hi & (np.abs(pl - D2) < .03), HOLLOW[1] * np.clip((rr - R1) / .165, 0, 1), 0)      # the lobes go back into the wall
    f = finish(sh, h, None, 'outer'); full = np.zeros((ny, nx), 'f4'); hh = f.reshape(f.shape[0] // 2, 2, f.shape[1] // 2, 2).mean((1, 3)); i0 = round((11.5 - 11.1) * k); full[i0:i0 + hh.shape[0], :hh.shape[1]] = hh; deep = np.clip(pl - full + .035, 0, 1.02); return f, deep, sky(deep, k), E
def stepped(x, y, a, b):
    """one mesh of the net: a lozenge whose sides carry a round shoulder and a step"""
    q = [(0, b), (.10 * a, .80 * b)]; q += [(.10 * a + .30 * a * math.sin(t), .80 * b - .26 * b * (1 - math.cos(t))) for t in (.5, 1.0, 1.57)]; q += [(.42 * a, .40 * b), (.62 * a, .40 * b)]; q += [(.62 * a + .34 * a * math.sin(t), .40 * b - .30 * b * (1 - math.cos(t))) for t in (.5, 1.0, 1.57)]; q += [(a, 0)]
    r = q + [(u, -v) for u, v in q[::-1][1:]]; r += [(-u, v) for u, v in r[::-1][1:-1]]; return Polygon([(x + u, y + v) for u, v in r]).buffer(0)
def inner():
    sh = Sheet(6.4, 2.4, 10.3); YI, R0, R1, R2 = 4.15, 2.27, 3.10, 3.72; h = np.zeros(sh.n, 'f4'); r = np.hypot(sh.x, sh.y - YI); a = np.arctan2(sh.x, sh.y - YI); a1 = foot(R1, YI, 3.32); edge, cs = lobes(R1, YI, 25, a1, .21); hole = Polygon([(edge[0][0], 0), *edge, (edge[-1][0], 0)]).buffer(0); P1 = sh.mask(hole)
    groove = lambda d, w, t: -t * np.clip(1 - np.abs(d) / w, 0, 1) ** .7
    # stones of the arch, a line along the scalloped edge, the plain ring and its outer line
    w = 2 * a1 / 25; j = np.abs(((a / w) % 1) - .5) * w * r; h = np.where(P1 & (sh.y > 2.8), groove(j, .008, .012), h); d1 = edt(~P1) / sh.k; h = np.where(~P1 & (r < R2 + .5) & (sh.y > 3.2), np.where(d1 < .045, .010 * up(d1, .02), h), h)
    ring = np.sqrt(np.clip(1 - ((r - R2) / .024) ** 2, 0, 1)); h = np.where(~P1 & (np.abs(r - R2) < .036) & (sh.y > 3.2), -.012 + .030 * ring, h)
    # square frame, rosettes
    FX, FY, NX, NY = 3.92, 8.62, 5.22, 9.90
    d = np.where(sh.y > FY + (sh.x - FX), sh.y - FY, sh.x - FX); on = (sh.y > 2.62); h = np.where(on & (np.abs(d) < .05), -.016 + .042 * np.sqrt(np.clip(1 - (d / .034) ** 2, 0, 1)), h); h = np.where(on & (np.abs(d + .10) < .012), -.012, h)
    rx, ry = 3.10, 7.72; q, b = np.hypot(sh.x - rx, sh.y - ry), np.arctan2(sh.x - rx, sh.y - ry); lob = .47 + .115 * np.abs(np.cos(b * 4)) ** .55; e = q - lob; free = (r > R2 + .06) & (d < -.13); h = np.where(free & (np.abs(e) < .034), -.010 + .034 * np.sqrt(np.clip(1 - (e / .026) ** 2, 0, 1)), h); h = np.where(free & (np.abs(e + .075) < .010), -.012, h)
    # net between the two frames, ending below in a small lobed arch on each side
    band = box(FX + .10, 4.62, NX - .02, NY - .02).union(box(0, FY + .10, NX - .02, NY - .02)); A, B = .205, .315; cells = []; leaves = []; mids = []
    for i in range(-1, 28):
        for k in range(-1, 40):
            for o in (0, 1):
                x, y = 2 * A * (i + o / 2) , 4.62 + 2 * B * (k + o / 2); c = stepped(x, y, A, B).buffer(-.024); 
                if not c.intersects(band): continue
                cells.append(c.intersection(band)); 
                for s_ in (-1, 1): g, m = leaf(x, y - B * .52, s_ * .10, B * .98, A * .30, s_ * .62); leaves.append(g.intersection(band)); mids.append(m[2:-2])
    q = [(0, B), (.10 * A, .80 * B)] + [(.10 * A + .30 * A * math.sin(t), .80 * B - .26 * B * (1 - math.cos(t))) for t in (.5, 1.0, 1.57)] + [(.42 * A, .40 * B), (.62 * A, .40 * B)] + [(.62 * A + .34 * A * math.sin(t), .40 * B - .30 * B * (1 - math.cos(t))) for t in (.5, 1.0, 1.57)] + [(A, 0)]
    nt, nm_ = netting(sh, A, B, 4.62, q, band, .031, .054); bm = sh.mask(band); lm = sh.mask(unary_union([affinity.scale(Point(2 * A * (i + o / 2), 4.62 + 2 * B * (k + o / 2)).buffer(1), .034, .085) for i in range(-1, 28) for k in range(-1, 40) for o in (0, 1)])) & bm & ~nm_; h = np.where(bm, -.056 + np.maximum(nt, np.where(lm, up(sh.inside(lm), .03) * .034, 0)), h)
    d = np.where(sh.y > NY + (sh.x - NX), sh.y - NY, sh.x - NX); h = np.where(on & (np.abs(d) < .045), -.012 + .034 * np.sqrt(np.clip(1 - (d / .030) ** 2, 0, 1)), h)
    cx, hw = (FX + .10 + NX - .02) / 2, (NX - .02 - FX - .10) / 2 - .05; o = []; n = 9
    prof = lambda t: (cx + hw * math.copysign(abs(math.cos(t)) ** .8, math.cos(t)) * 1.0, 3.62 + .86 * math.sin(t) ** .85)
    for i in range(n):
        p0, p1 = prof(PI * i / n), prof(PI * (i + 1) / n); mx, my = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2; l = math.hypot(p1[0] - p0[0], p1[1] - p0[1]); nx, ny = (mx - cx), (my - 3.7); q = math.hypot(nx, ny) or 1
        for k in range(8): t = k / 8; o.append((p0[0] + (p1[0] - p0[0]) * t + nx / q * l * .34 * math.sin(PI * t) ** .7, p0[1] + (p1[1] - p0[1]) * t + ny / q * l * .34 * math.sin(PI * t) ** .7))
    o.append(prof(PI)); niche = Polygon([(cx + hw, 2.80), *o, (cx - hw, 2.80)]).buffer(0); nm = sh.mask(niche); h = np.where(nm, -.030 * np.clip(sh.inside(nm) / .012, 0, 1), h); near = sh.to(nm); h = np.where((near > .018) & (near < .042) & (sh.y > 2.76) & (sh.y < 4.62) & (d < -.03) & (sh.x > FX + .06), .012, h)
    s, on = serpent(sh, 3.36, 3.42, .21, 1); h = np.where(on & (sh.y > 3.1), np.maximum(-.045 + s * 1.3, -.045), h)
    k = K // 2; ny, nx = round(11.5 * k), round(6.4 * k); im = Image.new('L', (nx * 2, ny * 2)); d_ = ImageDraw.Draw(im); q = lambda P: [(x * k * 2, (11.5 - y) * k * 2) for x, y in P]
    for P, v in ((list(hole.exterior.coords), .13), ([(-2.25, 0), *arch(2.25, 2.27, 4.15, .04, 2.8), (2.25, 0)], 1.02)): d_.polygon(q(P), fill=round(v / 1.02 * 255))
    pl = np.asarray(im.resize((nx, ny), Image.BOX)).astype('f4') / 255 * 1.02; f = finish(sh, h, None, 'inner'); full = np.zeros((ny, nx), 'f4'); hh = f.reshape(f.shape[0] // 2, 2, f.shape[1] // 2, 2).mean((1, 3)); i0 = round((11.5 - 10.3) * k); full[i0:i0 + hh.shape[0], :hh.shape[1]] = hh; deep = np.clip(pl - full + .035, 0, 1.02); return f, deep, sky(deep, k), {'inner': edge}
def arch(wj, r, yc, tip, imp=None, n=40):
    g = math.asin(min(.95, (yc - (imp if imp is not None else yc - .001)) / r)); return [(-r * math.cos(t), yc + r * math.sin(t) + tip * max(0, 1 - abs(math.cos(t))) ** 2.2) for t in [-g + (PI + 2 * g) * i / n for i in range(n + 1)]]
def pack(f, deep, ao): return {'fine': webp((f - LO) / (HI - LO), 84), 'deep': webp(deep / 1.02, 88), 'ao': webp(ao, 80)}
def make():
    o = outer(); E = {k: [round(v * 1000) for p in P for v in p] for k, P in o[3].items()}; n = inner(); E |= {k: [round(v * 1000) for p in P for v in p] for k, P in n[3].items()}; r = {'outer': pack(*o[:3]), 'inner': pack(*n[:3]), 'edges': E}; print({k: {a: len(b) // 1024 for a, b in v.items()} for k, v in r.items()}); return r
def look(f, ao=None):                                                       # the picture under a lamp, for judging it
    gy, gx = np.gradient(f * K); n = np.stack([-gx, gy, np.ones_like(f)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); L = np.array([-.55, .6, .58]); return np.clip(n @ (L / np.linalg.norm(L)), 0, 1)
if __name__ == '__main__':
    for n, w in (('r', outer), ('q', inner)): f, d, a, _ = w(); Image.fromarray((look(f) * 235).astype('u1')).save(f'{sys.argv[1]}/{n}_lit.png'); Image.fromarray((a * 255).astype('u1')).save(f'{sys.argv[1]}/{n}_ao.png')
