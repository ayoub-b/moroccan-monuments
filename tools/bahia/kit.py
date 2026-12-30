"""Geometry for the Bahia: flat faces cut from shapes, reveals, posts, beams, roofs. Metres, y up, x and z along the walls of the palace.
Every piece brings its own chart for the light map: a rectangle of so many light points per metre."""
import math, numpy as np, mapbox_earcut as earcut
from shapely.geometry import Polygon, box, LineString, Point
from shapely.ops import unary_union
from shapely import affinity
TAU = 2 * math.pi

class Kit:
    GRAIN = ('w_cedar', 'w_paint')   # wood is sawn along its length
    def __init__(s, sheets, layers):
        s.sheets, s.layers = sheets, {n: i for i, n in enumerate(layers)}; s.P, s.N, s.UV, s.L, s.C, s.Q, s.Z, s.I, s.charts, s.n = [], [], [], [], [], [], [], [], [], 0; s.zone = 'x'; s.d = 12.   # d: light points per metre
        s.solids, s.lamps, s.trees, s.holes, s.glass = [], [], [], [], []
    def chart(s, w, h, d=None): d = d or s.d; s.charts.append((max(3, int(math.ceil(w * d)) + 1), max(3, int(math.ceil(h * d)) + 1))); return len(s.charts) - 1
    def push(s, P, N, UV, Q, tri, layer, chart):
        """Q: place in the chart, 0..1"""
        P = np.asarray(P, np.float32); n = len(P); N = np.asarray(N, np.float32); N = np.broadcast_to(N, (n, 3)); s.P.append(P); s.N.append(N.copy()); s.UV.append(np.asarray(UV, np.float32).reshape(n, 2)); s.Q.append(np.asarray(Q, np.float32).reshape(n, 2)); s.C.append(np.full(n, chart, np.int32)); s.L.append(np.full(n, s.layers[layer], np.int32)); s.I.append((s.zone, np.asarray(tri, np.int32).reshape(-1, 3) + s.n)); s.n += n
    # a flat shape: poly in (a, b) metres; world = o + a U + b V; seen from the side U x V points to
    def flat(s, poly, o, U, V, layer, uv=None, d=None, grid=0):
        U, V, o = (np.array(q, float) for q in (U, V, o)); N = np.cross(U, V); N /= np.linalg.norm(N); sh = s.sheets[layer]; uv = uv or (0, 0, 1, 0); k = uv[2]; turn = uv[3]
        if poly.is_empty: return
        for g in (poly.geoms if hasattr(poly, 'geoms') else [poly]):
            if g.geom_type != 'Polygon' or g.area < 1e-5: continue
            g = g.simplify(1e-4); R = [np.array(g.exterior.coords)[:-1]] + [np.array(h.coords)[:-1] for h in g.interiors]; A = np.vstack(R); T = earcut.triangulate_float64(A, np.cumsum([len(r) for r in R]).astype(np.uint32)).reshape(-1, 3)
            if not len(T): continue
            e1, e2 = A[T[:, 1]] - A[T[:, 0]], A[T[:, 2]] - A[T[:, 0]]; t = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; T = T.copy(); T[t < 0] = T[t < 0][:, ::-1]; lo, hi = A.min(0), A.max(0); w, h = np.maximum(hi - lo, 1e-3); ch = s.chart(w, h, d); q = A - np.array(uv[:2]); q = np.stack([q[:, 1], -q[:, 0]], 1) if turn else q
            if layer in s.GRAIN and not turn and w > h * 1.6: q = np.stack([q[:, 1], -q[:, 0]], 1)
            s.push(o + A[:, :1] * U + A[:, 1:] * V, N, q / (np.array([sh['w'], sh['h']]) * k), (A - lo) / (hi - lo + 1e-9), T, layer, ch)
    # a strip drawn along a line: P points along it, each with the offsets of a profile; smooth across if soft
    def strip(s, rows, layer, uv=(1, 0), soft=False, close=False, d=None, flip=False):
        """rows: array (n along, m across, 3)"""
        R = np.asarray(rows, float); n, m = R.shape[:2]; sh = s.sheets[layer]; lu = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(R.mean(1), axis=0), axis=1))]); lv = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(R, axis=1), axis=2).mean(0))]); ch = s.chart(max(lu[-1], .01), max(lv[-1], .01), d); k, turn = uv; turn = 1 - turn if layer in s.GRAIN else turn
        if soft:
            du = np.gradient(R, axis=0) if n > 1 else 0; dv = np.gradient(R, axis=1)
            if close: dv[:, 0] = dv[:, -1] = (R[:, 1] - R[:, -2])
            N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9; P = R.reshape(-1, 3); N = N.reshape(-1, 3); a, b = np.meshgrid(lu, lv, indexing='ij'); a, b = a.ravel(), b.ravel(); i, j = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij'); q = (i * m + j).ravel(); T = np.concatenate([np.stack([q, q + m, q + m + 1], 1), np.stack([q, q + m + 1, q + 1], 1)])
        else:
            P, N, a, b, T = [], [], [], [], []; c = 0
            for j in range(m - 1):
                for i in range(n - 1):
                    A, B, C, D = R[i, j], R[i + 1, j], R[i + 1, j + 1], R[i, j + 1]; nn = np.cross(C - A, D - B); l = np.linalg.norm(nn)
                    if l < 1e-10: continue
                    P += [A, B, C, D]; N += [nn / l] * 4; a += [lu[i], lu[i + 1], lu[i + 1], lu[i]]; b += [lv[j], lv[j], lv[j + 1], lv[j + 1]]; T += [[c, c + 1, c + 2], [c, c + 2, c + 3]]; c += 4
            if not P: return
            P, N, a, b, T = map(np.array, (P, N, a, b, T))
        if flip: N = -N; T = T[:, ::-1]
        uu = np.stack([b, a], 1) if turn else np.stack([a, b], 1); s.push(P, N, uu / (np.array([sh['w'], sh['h']]) * k), np.stack([a / max(lu[-1], 1e-6), b / max(lv[-1], 1e-6)], 1), T, layer, ch)
    # a bar with a rectangular section from p to q; up: which way its height goes; faces: which of bottom, sides, top, ends
    def bar(s, p, q, w, h, layer, up=(0, 1, 0), faces='btlr', uv=(1, 0), d=None):
        p, q, up = (np.array(v, float) for v in (p, q, up)); t = q - p; L = np.linalg.norm(t); t /= L; r = np.cross(t, up); r /= np.linalg.norm(r); up = np.cross(r, t); c = [(-w / 2, h / 2), (-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]; want = {'l': (0, 1), 'b': (1, 2), 'r': (2, 3), 't': (3, 4)}
        run = [k for k in 'lbrt' if k in faces]; seq = 'lbr' if run == ['l', 'b', 'r'] else None
        def rows(ks): idx = [want[ks[0]][0]] + [want[k][1] for k in ks]; return np.array([[e + r * c[i][0] + up * c[i][1] for i in idx] for e in (p, q)])
        if run == list('lbrt') or seq: s.strip(rows(run), layer, uv, d=d)
        else:
            for k in run: s.strip(rows([k]), layer, uv, d=d)
        if 'e' in faces:
            for e, g in ((p, -1), (q, 1)): s.flat(box(-w / 2, -h / 2, w / 2, h / 2), e, r * -g, up, layer, d=d)
    def block(s, x0, y0, z0, x1, y1, z1, layer, faces='xXzZyY', d=None, uv=None):
        F = {'X': ((x1, y0, z1), (0, 0, -1), z1 - z0, y1 - y0), 'x': ((x0, y0, z0), (0, 0, 1), z1 - z0, y1 - y0), 'Z': ((x0, y0, z1), (1, 0, 0), x1 - x0, y1 - y0), 'z': ((x1, y0, z0), (-1, 0, 0), x1 - x0, y1 - y0)}
        for f in faces:
            if f in F: o, U, w, h = F[f]; s.flat(box(0, 0, w, h), o, U, (0, 1, 0), layer, uv, d)
            elif f == 'Y': s.flat(box(0, 0, x1 - x0, z1 - z0), (x0, y1, z1), (1, 0, 0), (0, 0, -1), layer, uv, d)
            elif f == 'y': s.flat(box(0, 0, x1 - x0, z1 - z0), (x0, y0, z0), (1, 0, 0), (0, 0, 1), layer, uv, d)
    def floor(s, poly, y, layer, uv=None, d=None):
        """poly in (x, z)"""
        s.flat(affinity.scale(poly, 1, -1, origin=(0, 0)), (0, y, 0), (1, 0, 0), (0, 0, -1), layer, uv, d)
    def ceiling(s, poly, y, layer, uv=None, d=None): s.flat(poly, (0, y, 0), (1, 0, 0), (0, 0, 1), layer, uv, d)
    def lathe(s, x, y, z, prof, layer, n=20, d=None, uv=(1, 0), sq=0, flute=None):
        """prof: (radius, height) from below; sq > 0 squares the circle"""
        a = np.linspace(0, TAU, n + 1); c, q = np.cos(a), np.sin(a); f = (np.abs(c) ** sq + np.abs(q) ** sq) ** (-1 / sq) if sq else 1; rows = np.array([[(x + r * cc * ff, y + h, z - r * qq * ff) for r, h in prof] for cc, qq, ff in zip(c, q, np.broadcast_to(f, a.shape))])
        if flute: c0, c1, dp = flute; O_ = np.array((x, 0, z)); w = np.ones(rows.shape[:2]); w[1::2, c0:c1 + 1] -= dp; rows = O_ + (rows - O_) * np.stack([w, np.ones_like(w), w], -1)
        R = rows; n_, m = R.shape[:2]
        du = np.roll(R[:-1], -1, 0) - np.roll(R[:-1], 1, 0); du = np.vstack([du, du[:1]]); dv = np.gradient(R, axis=1); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
        sh = s.sheets[layer]; rm = max(p[0] for p in prof); lu = a * rm; lv = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(np.array(prof), axis=0).T))]); ch = s.chart(lu[-1], lv[-1], d); A, B = np.meshgrid(lu, lv, indexing='ij'); i, j = np.meshgrid(np.arange(n_ - 1), np.arange(m - 1), indexing='ij'); q = (i * m + j).ravel(); T = np.concatenate([np.stack([q, q + m, q + m + 1], 1), np.stack([q, q + m + 1, q + 1], 1)])
        s.push(R.reshape(-1, 3), N.reshape(-1, 3), np.stack([A.ravel(), B.ravel()], 1) / (np.array([sh['w'], sh['h']]) * uv[0]), np.stack([A.ravel() / lu[-1], B.ravel() / max(lv[-1], 1e-6)], 1), T, layer, ch)
    def solid(s, x0, x1, z0, z1, y0, y1, **o): s.solids.append(dict(x0=round(x0, 3), x1=round(x1, 3), z0=round(z0, 3), z1=round(z1, 3), y0=round(y0, 3), y=round(y1, 3), **o))

# --- shapes of openings, in (across, up), foot at 0, centred on 0 ---
def horse(w, h, rise=None):
    """a slightly pointed horseshoe arch, clear width w, crown at h"""
    r = w / 2 * 1.12; c = w * .10; yc = h - math.sqrt((r + c) ** 2 - c ** 2); P = []
    a0 = math.asin(min(1, (0) / 1)); R = r + c; top = math.acos(c / R); lo = -.42
    for t in np.linspace(lo, top, 22): P.append((-c + R * math.cos(t), yc + R * math.sin(t)))
    L = [(-x, y) for x, y in reversed(P)]; foot = P[0][1]; return Polygon([(-w / 2, 0), (w / 2, 0), (w / 2, foot)] + P + L[1:] + [(-w / 2, foot)]).buffer(0)
def lobed(w, h, n=9, k=.16):
    """a many-lobed arch: scallops along a pointed curve"""
    y0 = h - w * .62; base = []; R = w * .62
    for t in np.linspace(0, 1, 60): a = t * math.acos((R - w / 2) / R); base.append((w / 2 - R + R * math.cos(a), y0 + R * math.sin(a)))
    half = LineString(base); m = n // 2 + 1; r = half.length / (m - .5) * .56; body = Polygon([(-w / 2 + r * .55, 0), (w / 2 - r * .55, 0), (w / 2 - r * .55, y0)] + [(x * (1 - .55 * r / (w / 2)), y0 + (y - y0) * (1 - .3 * r / (h - y0))) for x, y in base] + [(-x * (1 - .55 * r / (w / 2)), y0 + (y - y0) * (1 - .3 * r / (h - y0))) for x, y in reversed(base)][1:] + [(-w / 2 + r * .55, y0)]).buffer(0); D = [body]
    for i in range(m): p = half.interpolate(min(1, i / (m - 1)), normalized=True); [D.append(Point(g * p.x * (1 - r * .42 / (w / 2)), p.y - r * .35).buffer(r, 7)) for g in (-1, 1)]
    return unary_union(D + [box(-w / 2 + r * .25, 0, w / 2 - r * .25, y0 * .985)]).buffer(0).simplify(.003)
def flatarch(w, h): return box(-w / 2, 0, w / 2, h)
