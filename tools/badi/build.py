"""python build.py <ornament folder> <out folder>: El Badi as it stands today, as one mesh with its charts for the light map, what is solid, lamps, trees and water.
Metres; x along the great pool to the east, z to the south, the middle of the pool is the origin, the paved court is level 0. Sizes: the court 135 by 110, the pool 90.4 by 21.7, basins and sunken gardens from the map; heights and everything under the ground are estimates from photographs and descriptions (sources/badi/SOURCES.md)."""
import sys, os, json, math, numpy as np; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../bahia'))
from kit import *; import palace as PA
CX, CZ = 67.5, 55.; UN, SP = -4.8, -3.0; GY = -2.6            # the court; the floor of the vaults and where they spring; the floor of the gardens
POOL = box(-45.2, -10.85, 45.2, 10.85); GARD = [box(-48.6, -50, -5.6, -18), box(5.6, -50, 48.6, -18), box(-48.6, 18, -5.6, 50), box(5.6, 18, 48.6, 50)]; BAS = [box(-63, -49.6, -51.6, -18.6), box(51.6, -49.6, 63, -18.6), box(-63, 18.6, -51.6, 49.6), box(51.6, 18.6, 63, 49.6)]
LAND = box(-80, -76, 80, 92); PIT = box(51.6, -8.2, 65.2, 8.2)   # the dug-out floor of the eastern pavilion
EARTH, PALE, ROSE = (1, 1, 1), (1.08, 1.06, 1.03), (1.02, .98, .95)
R_ = np.random.default_rng(1578)

def pointed(w, h):
    """a pointed arch of brick: straight jambs, two arcs"""
    r = w * .60; c = r - w / 2; top = math.sqrt(r * r - c * c); y = h - top; a = math.acos(c / r); P = [(-c + r * math.cos(t), y + r * math.sin(t)) for t in np.linspace(0, a, 11)]; return Polygon([(-w / 2, 0), (w / 2, 0)] + P + [(-x, q) for x, q in reversed(P[:-1])])
def round_(w, h): P = [(w / 2 * math.cos(t), h - w / 2 + w / 2 * math.sin(t)) for t in np.linspace(0, math.pi, 17)]; return Polygon([(-w / 2, 0), (w / 2, 0)] + P[(1 if h - w / 2 <= 0 else 0):])
def segment(w, h, up=.18): R = (w * w / 4 + up * up) / (2 * up); a = math.asin(w / 2 / R); return Polygon([(-w / 2, 0), (w / 2, 0)] + [(R * math.sin(t), h - R + R * math.cos(t)) for t in np.linspace(a, -a, 9)])
SH = dict(pointed=pointed, round=round_, flat=lambda w, h: box(-w / 2, 0, w / 2, h), segment=segment)

class Badi(PA.Palace):
    def W(s, axis, t, u, y): return (t, y, u) if axis == 'x' else (u, y, t)           # axis: across the wall. t: across it, u: along it
    def face(s, axis, p, f, poly, layer, uv=None, d=None, out=0.):
        """a shape in (along, height) on the plane p, looking towards f"""
        g = -f if axis == 'x' else f; U = (0, 0, float(g)) if axis == 'x' else (float(g), 0, 0); s.flat(poly if g > 0 else affinity.scale(poly, -1, 1, origin=(0, 0)), s.W(axis, p + f * out, 0, 0), U, (0, 1, 0), layer, uv, d)
    def rag(s, a, b, H, amp, step=.55):
        """the broken top of a wall: [(along, height)], always onwards. H: one height, or one at each end"""
        H = H if isinstance(H, tuple) else (H, H)
        if not amp: return [(a, H[0]), (b, H[1])]
        P = [a]; Y = []; v = R_.normal() * .3; hold = 0.
        while P[-1] < b - step * 1.6: P.append(P[-1] + step * (.35 + 1.5 * R_.random() ** 1.5))
        P[-1:] = [P[-1], b] if b - P[-1] > step * .3 else [b]; U = P
        for u in U:   # long stretches nearly level, as the lifts were laid; now and then a piece has come away, or one stands up
            if u >= hold: hold = u + .8 + 5.5 * R_.random() ** 1.4; q = R_.random(); v = -.35 - .9 * R_.random() if q < .22 else .15 + .4 * R_.random() if q < .40 else -.25 + .35 * R_.random()
            Y.append(H[0] + (H[1] - H[0]) * (u - a) / (b - a) + amp * max(-1.6, min(.65, v + .10 * R_.normal())))
        return [(float(u), float(y)) for u, y in zip(U, Y)]
    def cap(s, axis, a, b, T, r, layer, d):
        """the top of a wall, rounded by rain and lumpy"""
        w = b - a; e = min(.12, w * .16); X = [(a, -r), (a + e * .35, -r * .35), (a + e, 0), (a + w * .36, r * .30), (b - w * .36, r * .30), (b - e, 0), (b - e * .35, -r * .35), (b, -r)] if r else [(a, 0), (b, 0)]
        rows = np.array([[s.W(axis, x + (R_.normal() * .02 if 0 < i < len(X) - 1 and r else 0), u, y + q + (R_.normal() * r * .28 if 0 < i < len(X) - 1 and r else 0)) for i, (x, q) in enumerate(X)] for u, y in T]); s.strip(rows, layer, soft=bool(r), flip=axis == 'z', d=d and min(d, 4.6))
    def recess(s, axis, p, f, poly, deep, layer, back=None, d=None):
        """a hollow in the face of a wall; the face itself has to be cut by the caller"""
        P = np.array(poly.exterior.coords); q = p - f * deep; s.face(axis, q, f, poly, back or layer, None, d); mid = np.array(s.W(axis, (p + q) / 2, poly.centroid.x, poly.centroid.y))
        A = np.array(s.W(axis, p, *P[0])); B = np.array(s.W(axis, p, *P[1])); C = np.array(s.W(axis, q, *P[0])); n = np.cross(C - A, B - A); c = (A + B) / 2; inw = np.array(s.W(axis, 0, *((lambda e: (-e[1], e[0]))(P[1] - P[0]) if poly.exterior.is_ccw else (lambda e: (e[1], -e[0]))(P[1] - P[0])))); m = np.cross((B - A), (C - A)); s.strip(np.array([[s.W(axis, p, *x), s.W(axis, q, *x)] for x in P]), layer, uv=(1, 0), soft=False, flip=np.dot(m, inw) < 0, d=d)
    def gullies(s, T, u0, u1, y0, keep, dens=6.):
        """what rain has cut and what has dropped out: long upright scars, seldom two alike"""
        out = []; n = int((u1 - u0) / dens + R_.random()); top = lambda u: float(np.interp(u, [p[0] for p in T], [p[1] for p in T]))
        for _ in range(n):
            u = u0 + .8 + (u1 - u0 - 1.6) * R_.random(); hi = top(u) - .35 - 1.6 * R_.random() ** 2; L = .9 + 4.2 * R_.random() ** 1.6; lo = max(y0 + .25, hi - L); w = .10 + .26 * R_.random()
            if hi - lo < .6: continue
            Y = np.linspace(lo, hi, 7); g = np.cumsum(R_.normal(size=7) * .05); W = w * (.35 + .65 * np.sin(np.linspace(.35, 2.6, 7))) * (1 + .5 * R_.normal(size=(2, 7)).clip(-1, 1)); q = Polygon([(u + g[i] + W[0, i], Y[i]) for i in range(7)] + [(u + g[i] - W[1, i], Y[i]) for i in range(6, -1, -1)]).buffer(0)
            if q.geom_type == 'Polygon' and q.is_valid and q.area > .1 and not any(q.buffer(.25).intersects(o) for o in keep + [z for z, _ in out]): out.append((q, .05 + .13 * R_.random()))
        return out
    def hole(s, axis, a, b, o, layer='e_brick', y0=0.):
        """the reveal of an opening through a wall from a to b"""
        c, w, h, kind = o[:4]; foot = o[4] if len(o) > 4 else 0; P = np.array(SH[kind](w, h).exterior.coords)[:-1]; P = P if Polygon(P).exterior.is_ccw else P[::-1]; i = int(np.argmin(np.abs(P[:, 0] + w / 2) + np.abs(P[:, 1]) * 2)); P = np.roll(P, -i - 1, 0); seg = [0]; an = np.arctan2(*np.diff(P, axis=0).T[::-1])
        seg += [j for j in range(1, len(an)) if abs((an[j] - an[j - 1] + math.pi) % TAU - math.pi) > .42] + [len(P) - 1]; mid = np.array(s.W(axis, (a + b) / 2, c, foot + h * .5))
        for i, j in zip(seg[:-1], seg[1:]): q = P[i:j + 1]; rows = np.array([[s.W(axis, a, c + x, foot + y), s.W(axis, b, c + x, foot + y)] for x, y in q]); n = np.cross(rows[1, 0] - rows[0, 0], rows[0, 1] - rows[0, 0]); s.strip(rows, layer, uv=(1, 1), soft=len(q) > 2, flip=np.dot(n, mid - rows[0, 0]) < 0)
    def wall(s, axis, a, b, u0, u1, H, holes=(), amp=.45, layer='e_pise', y0=0., ends=(1, 1), faces=(1, 1), jamb='e_brick', in_layer=None, d=None, solid=True, frame=.0, scars=0., cuts=((), ())):
        """a standing wall of rammed earth, a..b thick, with openings [(middle, width, height, kind, foot)]; scars: metres of wall for each gully; cuts: (shape, depth[, layer of its back]) in the first and in the second face"""
        T = s.rag(u0, u1, H, amp); r = min(.17, amp * .5, (b - a) * .2) if amp else 0.; body = Polygon([(u0, y0), (u1, y0)] + [(u, y - r) for u, y in T][::-1]); assert body.is_valid; cut = [affinity.translate(SH[o[3]](o[1], o[2]), o[0], o[4] if len(o) > 4 else 0) for o in holes]; v = body.difference(unary_union(cut)) if cut else body
        for p, f, on, l, C in ((a, -1, faces[0], layer, cuts[0]), (b, 1, faces[1], in_layer or layer, cuts[1])):
            if not on: continue
            C = [c for c in C]; C += s.gullies(T, u0, u1, y0, [c.buffer(.12) for c in cut] + [c[0] for c in C], scars) if scars else []
            s.face(axis, p, f, v.difference(unary_union([c[0] for c in C])) if C else v, l, (3.7 * R_.random(), 0, 1, 0), d); [s.recess(axis, p, f, c[0], c[1], l, c[2] if len(c) > 2 else None, d and min(d, 5)) for c in C]
            if frame:   # a ring of brick on edge round the arches, standing a little proud
                for c in cut: q = c.buffer(frame).difference(c).intersection(box(u0, y0 + .02, u1, body.bounds[3] - r)); s.face(axis, p, f, q, 'e_brick', None, d, .02)
        s.cap(axis, a, b, T, r, 'e_lime' if layer == 'p_tadelakt' else 'e_pise' if layer == 'e_brick' and r else layer, d)
        for u, f, on in ((u0, -1, ends[0]), (u1, 1, ends[1])): on and s.face('z' if axis == 'x' else 'x', u, f, box(a, y0, b, (T[0][1] if f < 0 else T[-1][1]) - r), layer, None, d)
        for o in holes: s.hole(axis, a, b, o, jamb)
        if solid:
            q = lambda p0, p1, l, h: p1 - p0 > .01 and s.solid(*((a, b, p0, p1) if axis == 'x' else (p0, p1, a, b)), l, h); u = u0; mean = float(np.mean([y for _, y in T]))
            for o in sorted(holes): f = o[4] if len(o) > 4 else 0; q(u, o[0] - o[1] / 2, y0 - .5, mean); q(o[0] - o[1] / 2, o[0] + o[1] / 2, f + o[2] * (1 if o[3] == 'flat' else .9), mean); f > y0 and q(o[0] - o[1] / 2, o[0] + o[1] / 2, y0 - .5, f); u = o[0] + o[1] / 2
            q(u, u1, y0 - .5, mean)
        return T
    def stairs(s, axis, s0, g, c0, c1, y0, y1, n, run, layer='f_pave', edge=True, sides=None, under=1.):
        """from (s0, y0) down to y1 in n steps, walking towards g"""
        h = (y0 - y1) / n; other = 'z' if axis == 'x' else 'x'
        for i in range(n):
            a, b = sorted((s0 + g * i * run, s0 + g * (i + 1) * run)); y = y0 - (i + 1) * h; s.face(axis, s0 + g * i * run, g, box(c0, y, c1, y + h), layer); q = box(a, c0, b, c1) if axis == 'x' else box(c0, a, c1, b); s.floor(q, y, layer); s.solid(*((a, b, c0, c1) if axis == 'x' else (c0, c1, a, b)), y1 - under, y)
        if sides is not None:   # the walls beside the flight, down to the line of the steps
            P = [(s0, sides), (s0, y0)]; [P.extend([(s0 + g * i * run, y0 - i * h), (s0 + g * i * run, y0 - (i + 1) * h)]) for i in range(n)]; P += [(s0 + g * n * run, y1), (s0 + g * n * run, sides)]; q = Polygon(P).buffer(0); return q
    # ---- vaults
    def arc(s, r, n=25, a=0., b=math.pi): return [(r * math.cos(t), r * math.sin(t)) for t in np.linspace(a, b, n)]
    def barrel(s, axis, s0, s1, c, r, sp, eyes=(), e=.36, layer='e_brick', top=0.):
        """axis: the way it runs; eyes: openings in its crown, square shafts up to the daylight"""
        P = lambda u, x, y: (u, sp + y, c + x) if axis == 'x' else (c + x, sp + y, u); mk = lambda u0, u1, A: s.strip([[P(u, x, y) for x, y in A] for u in np.linspace(u0, u1, max(2, int((u1 - u0) / 3) + 1))], layer, soft=True, flip=axis == 'x')
        u = s0; b = math.acos(e / r)
        for q in sorted(eyes): mk(u, q - e, s.arc(r)); mk(q - e, q + e, s.arc(r, 9, 0, b)); mk(q - e, q + e, s.arc(r, 9, math.pi - b, math.pi)); s.shaft_(*((q, c) if axis == 'x' else (c, q)), e, sp + r * math.sin(b), r, sp, axis, top); u = q + e
        mk(u, s1, s.arc(r))
    def shaft_(s, x, z, e, y, r, sp, axis, top=0.):
        """a square shaft through the vault, with bars over it"""
        cap = Polygon([(-e, top), (-e, y)] + [(a, sp + math.sqrt(r * r - a * a)) for a in np.linspace(-e, e, 7)] + [(e, y), (e, top)])
        for a, p, c, f, bow in (('x', x - e, z, 1, axis == 'x'), ('x', x + e, z, -1, axis == 'x'), ('z', z - e, x, 1, axis == 'z'), ('z', z + e, x, -1, axis == 'z')): s.face(a, p, f, affinity.translate(cap, c, 0) if bow else box(c - e, y, c + e, top), 'e_render')
        s.bars(x, z, e, top + .01)
    def bars(s, x, z, e, y):
        for i in range(1, 5): t = -e + 2 * e * i / 5; s.bar((x + t, y, z - e), (x + t, y, z + e), .022, .022, 'm_brass', faces='lbrt', d=4)
        for t in (-e * .4, e * .4): s.bar((x - e, y + .02, z + t), (x + e, y + .02, z + t), .022, .012, 'm_brass', faces='lbrt', d=4)
        for a, b, c, d in ((-e - .16, -e - .16, e + .16, -e), (-e - .16, e, e + .16, e + .16), (-e - .16, -e, -e, e), (e, -e, e + .16, e)): s.block(x + a, 0, z + b, x + c, y + .035, z + d, 'f_marble', 'xXzZY', 6)
    def groin(s, x0, x1, z0, z1, sp, hole=0., layer='e_brick', top=0.):
        """where two barrels cross: four webs, each from the ridge to its side"""
        r = (x1 - x0) / 2; cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        for ax in 'xz':
            for g in (-1, 1):
                rows = [[((cx + g * u, sp + y, cz + v) if ax == 'x' else (cx + v, sp + y, cz + g * u)) for v, y in s.arc(r)] for u in ()]; A = s.arc(r, 25); st = [max(abs(v), hole) for v, y in A]; row = np.array([[(cx + g * u, sp + y, cz + v) if ax == 'x' else (cx + v, sp + y, cz + g * u) for (v, y), u in zip(A, q)] for q in (st, [r] * len(A))])
                n = np.cross(row[1, 12] - row[0, 12], row[0, 13] - row[0, 11]); s.web(row, r, layer, n[1] > 0)
        if hole:
            cap = Polygon([(-hole, top)] + [(a, sp + math.sqrt(r * r - a * a)) for a in np.linspace(-hole, hole, 9)] + [(hole, top)])
            for a, p, c, f in (('x', cx - hole, cz, 1), ('x', cx + hole, cz, -1), ('z', cz - hole, cx, 1), ('z', cz + hole, cx, -1)): s.face(a, p, f, affinity.translate(cap, c, 0), 'e_render')
            s.bars(cx, cz, hole, top + .01)
    def web(s, R, r, layer, flip):
        """one web: smooth round the arc, bricks laid along it"""
        n, m = R.shape[:2]; a = np.linspace(0, math.pi, m); N = np.cross(np.broadcast_to(R[1] - R[0] + 1e-9, R.shape[1:]) * 0 + (R[1, m // 2] - R[0, m // 2]), np.gradient(R[1], axis=0)); N /= np.linalg.norm(N, axis=1, keepdims=True); N = -N if flip else N; P = R.reshape(-1, 3); lu = np.linalg.norm(R[1] - R[0], axis=1).max(); u = np.concatenate([r - np.linalg.norm(R[1] - R[0], axis=1), np.full(m, r)]); v = np.tile(a * r, 2); j = np.arange(m - 1); T = np.concatenate([np.stack([j, j + m, j + m + 1], 1), np.stack([j, j + m + 1, j + 1], 1)]); g = np.cross(P[T[8, 1]] - P[T[8, 0]], P[T[8, 2]] - P[T[8, 0]]); T = T if np.dot(g, N[8]) > 0 else T[:, ::-1]
        sh = s.sheets[layer]; ch = s.chart(r, math.pi * r); s.push(P, np.vstack([N, N]), np.stack([u / sh['w'], v / sh['h']], 1), np.stack([u / r, v / (math.pi * r)], 1), T, layer, ch)
    def vwall(s, axis, p, f, u0, u1, y0, sp, doors=(), caps=(), layer='e_brick'):
        """the wall of a vaulted room: straight up to the springing, half circles over it where a vault ends, doors [(middle, width, height)]"""
        q = unary_union([box(u0, y0, u1, sp)] + [Polygon([(c + x, sp + y) for x, y in s.arc(r, 25)]) for c, r in caps]); cut = [affinity.translate(segment(w, h), c, y0) for c, w, h in doors]; s.face(axis, p, f, q.difference(unary_union(cut)) if cut else q, layer)
    def door_(s, axis, a, b, c, w, h, y0): s.hole(axis, a, b, (c, w, h, 'segment', y0), 'e_brick'); q = box(a, c - w / 2, b, c + w / 2) if axis == 'x' else box(c - w / 2, a, c + w / 2, b); s.floor(q, y0, 'f_bejmat'); s.void.append((q, y0 + h))
    def floor(s, poly, y, layer, uv=None, d=None):
        keep = s.tint; s.tint = (.74, .80, .86) if layer == 'f_bejmat' and keep == EARTH else keep; super().floor(poly, y, layer, uv, d); s.tint = keep   # old floors have lost their red
    def lamp(s, x, y, z, k=.5, g=1.): s.lantern(x, y, z, y + .9, k, g / (k * k))

def soil(k, f): k.tint = (1.42, 1.53, 1.58); f(); k.tint = EARTH

def ground(k):
    k.zone = 'court'; k.d = 4.6; stand = unary_union([box(-66.5, -7.5, -51.5, 7.5)]); C = box(-70, -CZ, CX, CZ); pits = unary_union([POOL, PIT] + GARD + BAS); F = C.difference(unary_union([pits, stand])); e = unary_union([q.buffer(.14, join_style=2).difference(q) for q in GARD + BAS + [PIT]]); k.tint = (1.0, .99, .985)
    for g in split_(F.difference(e), 34): k.floor(g, 0, 'f_pave')
    k.tint = (1.0, .82, .74); k.floor(e, 0, 'e_brick'); k.tint = EARTH
    # the great pool: white walls, a shelf of old tile, a square platform in the middle and the way to it
    PL = box(-5.2, -5.2, 5.2, 5.2); k.d = 4.; k.floor(POOL.difference(PL), -1.35, 'z_basin', (0, 0, 1.2, 0), 3); k.floor(PL, -.10, 'f_pave'); sides(k, POOL, -1.35, 0, 1); sides(k, PL, -1.35, -.10, -1)
    for x in (-5.2, 4.7):   # with a round mouth at each end for the water
        for a, b, m in ((-10.85, -5.2, -10.2), (5.2, 10.85, 10.2)):
            c = Point(m, -.52).buffer(.27, 12); [k.face('x', p, f, box(a, -1.35, b, -.16).difference(c), 'e_lime') for p, f in ((x, -1), (x + .5, 1))]; [k.recess('x', p, f, c, .25, 'e_lime', 'e_brick') for p, f in ((x, -1), (x + .5, 1))]; k.floor(box(x, a, x + .5, b), -.16, 'e_lime'); k.solid(x, x + .5, a, b, -2, -.16)
    k.pools.append(dict(x0=-45.2, x1=45.2, z0=-10.85, z1=10.85, y=-.62)); k.solid(-5.2, 5.2, -5.2, 5.2, -2, -.10)
    # four deep gardens, each with a flight of steps in the corner nearest to the pool
    for i, g in enumerate(GARD):
        x0, z0, x1, z1 = g.bounds; k.zone = 'garden'; k.d = 3.; door = [(x0 + 28.4, 1.4, 2.0, 'segment', GY)] if i == 3 else []; soil(k, lambda: k.floor(g, GY, 'e_soil', d=2.4)); sides(k, g, GY, 0, 1, None, door)
        west, north = x0 < 0, z0 < 0; g_ = -1 if west else 1; c = (z1 - 1.3, z1) if north else (z0, z0 + 1.3); s0 = x1 if west else x0; k.d = 5.; q = k.stairs('x', s0, g_, *c, 0, GY, 13, .32, sides=GY, layer='f_pave'); f = -1 if north else 1; k.face('z', c[0] if north else c[1], f, q, 'e_lime', d=4)
        k.beds.append([[x0 + .3, z0 + .3], [x1 - .3, z0 + .3], [x1 - .3, z1 - .3], [x0 + .3, z1 - .3]]); r = np.random.default_rng(80 + i)
        for a in range(9):
            for b in range(7):
                x, z = x0 + 3.2 + a * 4.55 + r.normal() * .35, z0 + 2.9 + b * 4.4 + r.normal() * .35
                if r.random() < .10 or (abs(x - s0) < 6.5 and c[0] - 1.5 < z < c[1] + 1.5) or (door and abs(x - door[0][0]) < 1.6 and z > z1 - 4): continue
                k.trees.append(['orange', round(x, 2), round(z, 2), round(3.5 + 1.6 * r.random(), 2), round(GY - 1.25 + .5 * r.random(), 2)])
    # dry basins at both ends: white walls, tiles nearly worn away, steps in a corner
    for i, g in enumerate(BAS):
        x0, z0, x1, z1 = g.bounds; k.zone = 'court'; k.d = 4.; k.floor(g, -.95, 'z_basin'); sides(k, g, -.95, 0, 1); n = z0 < 0; [k.block(x0, -.95, a, x0 + 1.5 - .34 * j, -.95 + .19 * (j + 1), b, 'z_small' if j % 2 else 'e_lime', 'XZzY', 8) or k.solid(x0, x0 + 1.5 - .34 * j, a, b, -2, -.95 + .19 * (j + 1)) for j in range(4) for a, b in ((z0, z0 + 1.6),)]
    dig(k)

def smooth_(n, m, cell, seed):
    """soft noise on a grid, -1..1; cell: grid steps from one hump to the next"""
    r = np.random.default_rng(seed); a, b = int(n / cell) + 3, int(m / cell) + 3; G = r.uniform(-1, 1, (a, b)); X, Z = np.meshgrid(np.arange(n) / cell, np.arange(m) / cell, indexing='ij'); i, j = X.astype(int), Z.astype(int); u, v = X - i, Z - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (G[i, j] * (1 - u) + G[i + 1, j] * u) * (1 - v) + (G[i, j + 1] * (1 - u) + G[i + 1, j + 1] * u) * v

def dig(k):
    """the eastern pavilion: one worn mass of earth almost level with the paving, cut by the shallow trenches of the dig; in its middle the winding channels that carried the water, and one of brick that led it to the pool"""
    k.zone = 'court'; x0, z0, x1, z1 = PIT.bounds; W, D = x1 - x0, z1 - z0; n, m = int(W / .15) + 1, int(D / .15) + 1; X, Z = np.meshgrid(np.linspace(0, W, n), np.linspace(0, D, m), indexing='ij'); st = lambda q, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((q - a) / (b - a), 0, 1)); big, mid, fine = smooth_(n, m, 17, 1), smooth_(n, m, 6, 2), smooth_(n, m, 2.2, 3)
    Y = -.13 + .07 * big + .045 * mid + .018 * fine; wob = .10 * smooth_(n, m, 5, 4) + .05 * fine
    for a, b, c, d, h in ((1.0, 1.5, 5.4, 2.3, .42), (8.0, 1.3, 12.7, 2.0, .38), (1.6, 3.5, 3.5, 5.2, .50), (4.5, 3.9, 5.9, 5.0, .34), (8.6, 3.3, 10.4, 4.6, .46), (11.2, 3.0, 12.8, 5.4, .55), (8.2, 6.0, 12.6, 6.7, .36), (1.2, 6.2, 5.3, 6.8, .33), (1.4, 9.6, 5.6, 10.2, .36), (8.4, 9.3, 10.3, 10.9, .44), (11.0, 8.6, 12.7, 10.2, .40), (2.0, 11.4, 4.2, 13.0, .52), (8.2, 12.1, 12.8, 12.8, .42), (1.0, 14.2, 5.8, 15.0, .40), (8.0, 14.1, 9.8, 15.4, .48), (10.9, 14.0, 12.8, 15.3, .35)):
        q = np.minimum(np.minimum(X - a, c - X), np.minimum(Z - b, d - Z)) + wob; Y = np.minimum(Y, Y - h * st(q, -.06, .10) * (1 + .12 * mid))
    for c, a, w in ((6.45, .32, .17), (7.15, .26, .14)): q = np.abs(X - c - a * np.sin(Z * .74 + c) - .10 * np.sin(Z * 2.1)); Y = np.minimum(Y, Y - .20 * st(w + .06 - q, 0, .10))
    q = np.minimum(.27 - np.abs(Z - D / 2), 6.5 - X); Y = np.where(q > -.05, np.minimum(Y, -.13 - .30 * st(q, -.05, .02)), Y); e = np.minimum(np.minimum(X, W - X), np.minimum(Z, D - Z)); Y *= st(e, -.02, .55); Y = np.where(e < 1e-6, -.004, Y)
    k.d = 6.6; soil(k, lambda: k.strip(np.stack([X + x0, Y, Z + z0], -1), 'e_soil', soft=True, flip=True)); k.d = 5.
    for g in (-1, 1): k.block(x0 + .1, -.43, z0 + D / 2 + g * .27 - .06, x0 + 6.5, -.09, z0 + D / 2 + g * .27 + .06, 'e_brick', 'xXzZY')
    # for the feet: strips of one height
    s = 3; H = np.round(Y[1::s, 1::s] / .06) * .06; cx, cz = X[1::s, 0], Z[0, 1::s]; h = .15 * s * W / ((n - 1) * .15) / 2
    for i in range(len(cx)):
        j = 0
        while j < len(cz):
            e = j
            while e + 1 < len(cz) and H[i, e + 1] == H[i, j]: e += 1
            k.solid(x0 + cx[i] - h - .01, x0 + cx[i] + h + .01, z0 + cz[j] - h - .01, z0 + cz[e] + h + .01, -1.2, round(float(H[i, j]), 2)); j = e + 1
    rail(k, [(x0 - .5, z0 - .5), (x1 + .5, z0 - .5), (x1 + .5, z1 + .5), (x0 + 3.2, z1 + .5)]); rail(k, [(x0 + 1.4, z1 + .5), (x0 - .5, z1 + .5), (x0 - .5, z0 - .5)]); k.d = 12.

def split_(g, m):
    """a wide floor in pieces, so that no chart is longer than the map"""
    x0, z0, x1, z1 = g.bounds; out = []
    for i in range(int(math.ceil((x1 - x0) / m))):
        for j in range(int(math.ceil((z1 - z0) / m))): q = g.intersection(box(x0 + i * m, z0 + j * m, min(x1, x0 + (i + 1) * m), min(z1, z0 + (j + 1) * m))); out += [p for p in (q.geoms if hasattr(q, 'geoms') else [q]) if p.geom_type == 'Polygon' and p.area > .01]
    return out

def sides(k, g, y0, y1, inn, skip=None, doors=(), layer='e_lime'):
    """the walls round a pit (inn = 1: seen from inside) or round a block"""
    P = np.array(g.exterior.coords)
    for a, b in zip(P[:-1], P[1:]):
        ax = 'x' if abs(a[0] - b[0]) < 1e-6 else 'z'; p = a[0] if ax == 'x' else a[1]; i = 1 if ax == 'x' else 0; u0, u1 = sorted((a[i], b[i])); m = (a + b) / 2; f = 1; t = Point(*(m + (np.array((.05, 0)) if ax == 'x' else np.array((0, .05))))); f = 1 if g.contains(t) == (inn > 0) else -1
        if skip is not None and inn < 0 and skip.buffer(.01).contains(Point(*m)) and ax == 'z' and u1 - u0 < 3.5: continue
        q = box(u0, y0, u1, y1); D = [o for o in doors if ax == 'z' and f < 0]
        for o in D: q = q.difference(affinity.translate(SH[o[3]](o[1], o[2]), o[0], o[4]))
        k.face(ax, p, f, q, layer, (3 * R_.random(), y0, 1, 0))

def rail(k, P):
    """a low railing of wrought iron"""
    k.tint = (.30, .28, .28)
    for (a, b), (c, d) in zip(P[:-1], P[1:]):
        L = math.hypot(c - a, d - b); n = max(1, round(L / 1.4)); [k.bar((a, y, b), (c, y, d), .035, .03, 'm_brass', faces='lbrt', d=2) for y in (.12, .74)]; t = np.array([(c - a) / L, 0, (d - b) / L]); q = int(L / .16)
        for i in range(n + 1): x, z = a + (c - a) * i / n, b + (d - b) * i / n; k.bar((x, 0, z), (x, .86, z), .04, .04, 'm_brass', up=(1, 0, 0), faces='lbrt', d=2)
        for i in range(q): x, z = a + (c - a) * (i + .5) / q, b + (d - b) * (i + .5) / q; k.bar((x, .12, z), (x, .74, z), .014, .014, 'm_brass', up=(1, 0, 0), faces='lr', d=1)
        k.solid(min(a, c) - .03, max(a, c) + .03, min(b, d) - .03, max(b, d) + .03, 0, .78)
    k.tint = EARTH

def stretch(k, axis, a, b, f, S, holes, scars=5.5):
    """a long wall in stretches: (from, to, height, layer, how far its inner face stands back, what is on it: L a ledge of brick, N tall blind recesses, I a place patched with brick)"""
    for u0, u1, H, layer, back, what in S:
        A, B = (a, b - back) if f > 0 else (a + back, b); p = B if f > 0 else A; O = [o for o in holes if u0 <= o[0] < u1]; keep = [box(o[0] - o[1] / 2 - .5, 0, o[0] + o[1] / 2 + .5, o[2] + .6) for o in O]; C = []; free = lambda q: not any(q.intersects(z) for z in keep + [c[0].buffer(.3) for c in C])
        if 'N' in what:
            c = u0 + 1.6
            while c < u1 - 1.6: q = box(c - .55, 1.3, c + .55, H * .62); (free(q) and C.append((q, .13))); c += 3.3 + .3 * R_.random()
        if 'I' in what:
            for _ in range(2): c = u0 + 1.5 + (u1 - u0 - 3) * R_.random(); y = .6 + 3.5 * R_.random(); w = .7 + 1.0 * R_.random(); h = .8 + 1.6 * R_.random(); q = Polygon([(c - w, y), (c - w * .6, y - .3), (c + w * .7, y - .15), (c + w, y + .3), (c + w * .8, y + h), (c + .1, y + h + .25), (c - w * .7, y + h - .1)]); (free(q) and C.append((q, .03, 'e_brick')))
        k.wall(axis, A, B, u0, u1, H, O, amp=.42 if layer == 'e_pise' else .20, layer=layer, frame=.18, scars=scars if layer == 'e_pise' else 0, cuts=((), C) if f > 0 else (C, ()))
        if 'L' in what:
            y = 6.5; u = u0 + .1
            while u < u1 - .5: w = min(u1 - u, 1.2 + 4 * R_.random()); q = sorted((p, p + f * .10)); (k.block(q[0], y, u, q[1], y + .16, u + w, 'e_brick', 'xXzZyY') if axis == 'x' else k.block(u, y, q[0], u + w, y + .16, q[1], 'e_brick', 'xXzZyY')); u += w + (.15 if R_.random() < .6 else 1.1 * R_.random())

def walls(k):
    """the great enclosure: two metres of rammed earth, broken along its top; no two stretches were built, burnt or mended in the same century"""
    k.zone = 'wall'; k.d = 4.4; E, B, P = 'e_pise', 'e_brick', 'e_render'; N = [(-52, 2.0, 3.6, 'pointed'), (-31, 1.7, 3.0, 'flat'), (-12, 1.6, 3.1, 'pointed'), (0, 3.4, 5.6, 'pointed'), (12, 1.6, 3.1, 'pointed'), (31, 1.7, 3.0, 'flat'), (45.4, 1.4, 2.5, 'pointed')]
    stretch(k, 'z', -57, -55, 1, [(-72, -58, 8.7, E, .16, 'I'), (-58, -44, 9.5, E, 0, 'LN'), (-44, -36.5, 8.6, B, .22, ''), (-36.5, -18, 9.3, E, .05, 'LI'), (-18, 18, 10.1, E, 0, 'LN'), (18, 27, 9.0, E, .20, 'I'), (27, 35.5, 8.7, P, .10, ''), (35.5, 55.6, 9.5, E, 0, 'LNI')], N); k.wall('z', -57, -55, 55.6, 69.5, 8.05, amp=.12)
    stretch(k, 'x', -72, -70, 1, [(-55, -36.5, 6.7, E, .10, 'I'), (-36.5, -24, 6.3, E, 0, ''), (-24, -9.5, 6.0, B, .12, ''), (-9.5, 9.5, 7.6, E, 0, ''), (9.5, 30, 6.1, P, .10, ''), (30, 55, 6.6, E, 0, 'I')], [(-34, 1.9, 3.4, 'pointed')])
    stretch(k, 'x', 67.5, 69.5, -1, [(-55, -37, 9.0, E, 0, 'I'), (-37, -16, 9.5, E, .15, 'L'), (-16, -6, 8.4, P, .30, ''), (-6, 18, 9.1, E, 0, 'I'), (18, 33, 8.8, E, .18, ''), (33, 55, 9.4, E, .02, 'LI')], [(38, 1.8, 3.2, 'pointed')])
    stretch(k, 'z', 55, 57, -1, [(-72, -51, 8.0, E, .08, 'I'), (-51, -36, 8.5, E, 0, 'N'), (-36, -17.5, 7.8, E, .18, 'I')], [(-60, 1.7, 3.0, 'flat'), (-44, 1.8, 3.4, 'pointed'), (-27, 1.7, 3.0, 'flat')])
    stretch(k, 'z', 55, 57, -1, [(17.5, 20.6, 8.8, P, .06, ''), (20.6, 35, 8.3, E, 0, 'N'), (35, 45.6, 9.0, E, .12, ''), (45.6, 55, 8.0, E, 0, 'I'), (55, 69.5, 8.5, E, .16, '')], [(23.5, 1.9, 3.5, 'pointed'), (40, 2.2, 3.9, 'pointed'), (58, 1.7, 3.0, 'flat')])
    # what is shut, or leads into rooms nobody shows: dark doors
    for ax, p, f, c, w, h in [('z', -56.4, 1, *o[:3]) for o in N if o[0] not in (0, 45.4)] + [('x', -71.4, 1, -34, 1.9, 3.4), ('x', 68.9, -1, 38, 1.8, 3.2)] + [('z', 56.4, -1, c, w, h) for c, w, h in ((-60, 1.7, 3), (-44, 1.8, 3.4), (-27, 1.7, 3), (58, 1.7, 3))]: planks(k, ax, p, f, c, w, h)

def planks(k, ax, p, f, c, w, h, tint=(.62, .55, .50)):
    k.tint = tint; k.face(ax, p, f, box(c - w / 2 - .1, 0, c + w / 2 + .1, h + .1), 'w_cedar', (c, 0, 1, 1)); [k.face(ax, p, f, box(c - w / 2, y, c + w / 2, y + .14), 'w_cedar', (0, y, 1, 0), None, .04) for y in (.35, h * .45, h * .80)]; k.face(ax, p, f, box(c - .012, 0, c + .012, h), 'm_brass', None, None, .01); k.tint = EARTH; q = (p - .1, p + .1, c - w / 2 - .1, c + w / 2 + .1) if ax == 'x' else (c - w / 2 - .1, c + w / 2 + .1, p - .1, p + .1); k.solid(*q, -.5, h + .1)

def ledge(k, ax, p, f, a, b, y, gaps=()):
    q = sorted((p, p + f * .10)); u = a
    while u < b - .1:
        w = min(b - u, .7 + 2.2 * R_.random())
        if not any(u + w > g0 and u < g1 for g0, g1 in gaps): (k.block(q[0], y, u, q[1], y + .13, u + w, 'e_brick', 'xXzZyY') if ax == 'x' else k.block(u, y, q[0], u + w, y + .13, q[1], 'e_brick', 'xXzZyY'))
        u += w + (.12 if R_.random() < .7 else .6 * R_.random())

def west(k):
    """the pavilion of the fifty columns: a square of rammed earth without its roof; towards the pool one arch in a pale field, a band of slots right across, a blind window; the throne's alcove in the wall behind"""
    k.zone = 'wall'; k.d = 7.; x0, x1, z0, z1 = -66.5, -51.5, -7.5, 7.5; t = 2.0; H = 12.5; a = (0, 2.6, 4.3, 'pointed'); up = [(c, .60, 1.0, 'flat', 8.6) for c in (-3.6, 0, 3.6)]
    slot = lambda u0, u1, keep=9.: [(Polygon([(u - .09, y), (u + .09, y), (u + .08, y + h), (u - .10, y + h * .96)]), .14) for i in range(int((u1 - u0) / .62)) for u, y, h in [(u0 + (i + .5) * .62 + .10 * R_.normal(), 6.28 + .10 * R_.random(), .72 + .22 * R_.random())] if R_.random() < .92 and abs(u) > keep]; blind = (box(-.62, 8.1, .62, 9.75), .16)
    k.wall('x', x1 - t, x1, z0, z1, H, [a], amp=.26, scars=4.5, cuts=((blind,), [blind] + slot(z0 + .3, z1 - .3, -1))); c = (x0 + x1) / 2
    field = Polygon([(-2.4, 0), (2.4, 0), (2.4, 5.0), (1.9, 6.0), (0, 7.05), (-1.9, 6.0), (-2.4, 5.0)]).difference(unary_union([SH['pointed'](2.6, 4.3)] + [box(-9, 6.05, 9, 9)])); k.tint = (1.10, 1.09, 1.06); k.face('x', x1, 1, field, 'e_render', None, None, .035); k.tint = EARTH; [k.face('x', x1, 1, pointed(3.0, 4.62).difference(pointed(2.6, 4.3)).intersection(box(-9, .02, 9, 9)), 'e_brick', None, None, .05), k.face('x', x1, 1, box(-.80, 9.75, .80, 9.93), 'w_cedar', None, None, .03)]
    k.face('x', x1 - t, -1, pointed(3.0, 4.62).difference(pointed(2.6, 4.3)).intersection(box(-9, .02, 9, 9)), 'e_brick', None, None, .03)
    for z, g in ((z0, 1), (z1, -1)): p = sorted((z, z + g * t)); s_ = [(affinity.translate(q, c, 0), d) for q, d in slot(-7.2, 7.2, -1)]; k.wall('z', *p, x0, x1 - t, H, [(c, 2.6, 4.6, 'pointed')] + [(c + q[0], *q[1:]) for q in up], amp=.3, frame=.22, ends=(1, 0), scars=5, cuts=(s_, ()) if g > 0 else ((), s_))
    k.wall('x', x0, x0 + t, z0 + t, z1 - t, H, [(q[0], *q[1:]) for q in up], amp=.3, ends=(0, 0), scars=5); xi, xo, zi, zo = x0 + t, x1 - t, z0 + t, z1 - t; al = affinity.translate(pointed(3.0, 5.0), 0, 0)
    # the alcove: its back lies in the thickness of the wall
    k.tint = (.86, .84, .82); k.face('x', xi, 1, al, 'e_render', None, None, .03); k.tint = EARTH; k.face('x', xi, 1, al.buffer(.24).difference(al).intersection(box(-9, .02, 9, 9)), 'e_brick', None, None, .05); k.face('x', xi, 1, box(-1.5, 0, 1.5, .92), 'z_badi', None, 10, .05); k.face('x', xi, 1, box(-1.5, .92, 1.5, 1.04), 's_hem', None, 10, .05)
    F = box(xi, zi, xo, zo); k.d = 6.; mid = box(c - 3.2, -3.2, c + 3.2, 3.2); k.floor(F.difference(mid.buffer(.18, join_style=2)), 0, 'f_pave'); k.floor(mid.buffer(.18, join_style=2).difference(mid), 0, 'z_line', (0, 0, 1, 0)); k.floor(mid, 0, 'z_badi', d=8)
    for z, g in ((zi, 1), (zo, -1)): pass
    for q, f in (((x1 - t, -1.3, x1, 1.3), 0), ((c - 1.3, z0, c + 1.3, z0 + t), 0), ((c - 1.3, z1 - t, c + 1.3, z1), 0)): k.floor(box(*q), 0, 'f_pave')
    for y in (1.95, 6.10, 7.32):   # ledges of brick right round it, broken here and there
        for ax, p, f, a_, b_ in (('x', x0, -1, z0, z1), ('x', x1, 1, z0, z1), ('z', z0, -1, x0, x1), ('z', z1, 1, x0, x1)): ledge(k, ax, p, f, a_, b_, y, [(-2.5, 2.5)] if y < 7 and ax == 'x' and f > 0 else [(c - 1.7, c + 1.7)] if y < 7 and ax == 'z' else [])
    # the fountain before it and its two tiled basins
    for z in (-4.6, 4.6): q = box(-50.6, z - 1.5, -46.6, z + 1.5); 0

def north(k):
    """behind the north wall: the flight up to the terrace from which one sees everything"""
    k.zone = 'wall'; k.d = 3.; y = 7.4; k.wall('z', -61.4, -60.0, 43.6, 69.5, 9.0, amp=.3); k.wall('x', 42.2, 43.6, -61.4, -57, 8.2, amp=.3); k.floor(box(43.6, -60, 47.4, -57), 0, 'f_pave'); q = k.stairs('x', 58.8, -1, -60, -58.0, y, 0, 37, .308, 'f_pave', under=.6)
    k.tint = ROSE; k.face('z', -58.0, 1, Polygon([(47.4, 0), (58.8, y), (58.8, 0)]), 'e_render'); k.tint = EARTH; k.floor(box(47.4, -58, 58.8, -57), 0, 'f_pave'); T = unary_union([box(58.8, -60, 67.5, -57), box(56, -74, 69.5, -61.4), box(60.2, -61.4, 66.0, -60)]); setattr(k, 'tint', (.98, .98, .95)); k.floor(T, y, 'f_pave'); setattr(k, 'tint', EARTH); k.face('x', 58.8, -1, box(-58, 0, -57, y), 'e_render')
    k.solid(58.8, 69.5, -60, -57, -.5, y); k.solid(56, 69.5, -74, -61.4, -.5, y); k.solid(60.2, 66, -61.4, -60, 0, y)
    for ax, p, f, a, b in (('x', 56, -1, -74, -61.4), ('x', 69.5, 1, -74, -57), ('z', -74, -1, 56, 69.5)): k.face(ax, p, f, box(a, 0, b, y + .95), 'e_pise')
    for a in ((56, -74, 69.5, -73.55), (56, -73.55, 56.45, -61.4), (69.05, -73.55, 69.5, -61.4)): k.tint = ROSE; k.block(a[0], y, a[1], a[2], y + .95, a[3], 'e_render', 'xXzZY'); k.solid(a[0], a[2], a[1], a[3], y - .2, y + .95)
    k.tint = EARTH; k.floor(box(43.6, -57, 47.4, -57).buffer(0), 0, 'f_pave')
    # the hall of the north pavilion: bare walls round a court, seen through the great arch
    k.wall('x', -9.4, -8.0, -71, -57, 8.6, amp=.5, in_layer='e_render'); k.wall('x', 8.0, 9.4, -71, -57, 8.2, amp=.6); k.wall('z', -72.4, -71, -9.4, 9.4, 8.9, [(0, 2.2, 3.8, 'pointed')], amp=.5, frame=.2); planks(k, 'z', -72.0, 1, 0, 2.2, 3.8); k.floor(box(-8, -71, 8, -57), 0, 'f_pave'); k.floor(box(-1.7, -57, 1.7, -55), 0, 'f_pave'); k.floor(box(44.7, -57, 46.1, -55), 0, 'f_pave')
    for x in (-4.4, 4.4): k.floor(box(x - 1.6, -67, x + 1.6, -61), .012, 'z_badi', d=8); k.floor(box(x - 1.72, -67.12, x + 1.72, -60.88).difference(box(x - 1.6, -67, x + 1.6, -61)), .012, 'z_line')

def south(k):
    """the restored hall of the south side, where the old pulpit of the Koutoubia is shown"""
    k.zone = 'hall'; k.d = 12.; A = [(-13.2, 1.25, 2.5, 'pointed'), (-8.2, 1.9, 3.5, 'pointed'), (-4.6, 2.1, 4.3, 'pointed'), (0, 3.3, 5.6, 'pointed'), (4.6, 2.1, 4.3, 'pointed'), (8.2, 1.9, 3.5, 'pointed'), (13.2, 1.25, 2.5, 'pointed')]; h = 6.6
    k.tint = (.98, .93, .86); keep = k.zone; k.zone = 'front'; k.d = 4.; T = k.wall('z', 55, 56.2, -17.5, 17.5, 9.0, A, amp=0, layer='e_render', jamb='e_render', faces=(1, 0)); k.face('z', 55, -1, box(-16.2, 7.0, 16.2, 7.16), 'e_render', None, None, .05); k.zone = keep; k.d = 12.
    X0, X1, Z0, Z1 = -16, 16, 56.2, 63.4; k.tint = (1.0, .99, .97); cut = unary_union([affinity.translate(SH[o[3]](o[1], o[2]), o[0], 0) for o in A]); k.face('z', Z0, 1, box(X0, 0, X1, h).difference(cut), 'p_tadelakt'); D = [(24, 0)]; k.face('z', Z1, -1, box(X0, 0, X1, h), 'p_tadelakt'); k.face('x', X0, 1, box(Z0, 0, Z1, h), 'p_tadelakt'); dr = affinity.translate(pointed(1.7, 2.9), 60.2, 0); k.face('x', X1, -1, box(Z0, 0, Z1, h).difference(dr), 'p_tadelakt'); k.hole('x', X1, 18.0, (60.2, 1.7, 2.9, 'pointed'), 'p_tadelakt'); k.tint = EARTH
    k.floor(box(X0, Z0, X1, Z1), 0, 'f_bejmat', (0, 0, 1.5, 0)); k.floor(box(X1, 59.35, 18, 61.05), 0, 'f_bejmat', (0, 0, 1.5, 0)); [k.floor(box(o[0] - o[1] / 2, 55, o[0] + o[1] / 2, 56.2), 0, 'f_pave') for o in A]; k.ceil_beams(X0, X1, Z0, Z1, h, .62, .26, 'w_cedar', 'w_cedar'); k.rooms.append(dict(name='hall', x0=X0, x1=X1, z0=Z0, z1=Z1, h=h, y=0))
    k.zone = 'front'; k.d = 3.; k.tint = ROSE; k.floor(box(-17.5, 56.2, 18, 65), 9.0, 'e_render'); k.face('z', 65, 1, box(-17.5, 0, 18, 9), 'e_pise'); k.face('x', -17.5, -1, box(57, 0, 65, 9), 'e_pise'); k.face('x', 18, 1, box(57, 0, 65, 9).difference(dr), 'e_render'); k.tint = EARTH; k.solid(-17.5, 18, 56.2, 65, h, 9.0); k.solid(-17.5, 18, 63.4, 65, -.5, 9); k.solid(-17.5, -16, 56.2, 63.4, -.5, 9); k.solid(16, 18, 56.2, 59.35, -.5, 9); k.solid(16, 18, 61.05, 63.4, -.5, 9); k.solid(16, 18, 59.35, 61.05, 2.7, 9)
    k.zone = 'hall'; k.d = 14.; minbar(k, 6.0, 60.9); k.d = 9.; [board(k, 'z', 63.4, -1, c) for c in (-12.4, -9.4)]; [k.lantern(x, 3.4, 59.8, h - .3, 1.25, 1.2) for x in (-10, 0, 10)]
    for x in (-3.2,): k.bench = 0
    k.block(-6.2, 0, 59.5, -4.0, .45, 60.1, 'w_cedar', 'xXzZY'); k.solid(-6.2, -4.0, 59.5, 60.1, 0, .45)

def board(k, ax, p, f, c, y=1.05, w=1.6, h=1.1, tag='x_plan'):
    """a framed sheet of the exhibition"""
    q = box(c - w / 2, y, c + w / 2, y + h); k.tint = (.5, .45, .42); k.face(ax, p, f, q.buffer(.05, join_style=2).difference(q), 'w_cedar', None, None, .03); k.tint = EARTH; g = -f if ax == 'x' else f; k.face(ax, p, f, q, tag, ((c - w / 2) if g > 0 else -(c + w / 2), y, 1, 0), None, .02)

def minbar(k, x, z):
    """the pulpit made at Cordoba in 1137 for the Koutoubia: eight steps, its flanks one net of straps and stars"""
    L, w, H = 3.46, .87, 3.86; n = 8; r = (L - .75) / n; h = 2.55 / n; P = [(0, 0), (L, 0), (L, H - .35), (L - .28, H), (L - .62, H - .1), (L - .75, 2.62 + .3)]
    prof = [(0, 0), (L, 0), (L, 3.45), (L - .14, H), (L - .60, H - .28), (L - .75, 2.55 + .62)]
    for i in range(n - 1, -1, -1): prof += [(r * (i + 1), h * (i + 1) + .30), (r * i, h * (i + 1) + .30)] if i % 1 == 0 else []
    q = Polygon(prof).buffer(0); y = .14
    for f in (-1, 1): k.face('z', z + f * w / 2, f, affinity.translate(q, x, y), 'w_minbar', (x, y, 1, 0), 24); k.face('z', z + f * w / 2, -f, affinity.translate(q.difference(Polygon([(0, 0), (L, 0), (L, 2.55)] + [(r * i, h * i) for i in range(n, 0, -1)]).buffer(0)), x, y), 'w_cedar', None, 12, -.045)
    for i in range(n): a = x + r * i; k.floor(box(a, z - w / 2 + .045, a + (r if i < n - 1 else r + .7), z + w / 2 - .045), y + h * (i + 1), 'w_cedar', d=14); k.face('x', a, -1, box(z - w / 2 + .045, y + h * i, z + w / 2 - .045, y + h * (i + 1)), 'w_riser', (z - w / 2 + .045, y + h * i, 1, 0), 16)
    k.face('x', x + L, 1, box(z - w / 2, y, z + w / 2, y + 3.45), 'w_minbar', None, 14); k.face('x', x + L - .05, -1, box(z - w / 2 + .045, y + 2.55, z + w / 2 - .045, y + 3.45), 'w_minbar', None, 14)
    for g in (-1, 1): k.block(x - .06, y, z + g * (w / 2 - .035) - .045, x + .04, y + 1.15, z + g * (w / 2 - .035) + .045, 'w_minbar', 'xXzZY', 20); k.lathe(x - .01, y + 1.15, z + g * (w / 2 - .035), [(.03, 0), (.05, .03), (.035, .06), (.055, .10), (.001, .15)], 'w_cedar', 10, 10)
    e = .55; k.tint = (.42, .40, .38); k.block(x - e, 0, z - w / 2 - e, x + L + e, y, z + w / 2 + e, 'w_cedar', 'xXzZY', 10); k.tint = EARTH; k.solid(x - e, x + L + e, z - w / 2 - e, z + w / 2 + e, 0, y); [k.solid(x + r * i, x + (r * (i + 1) if i < n - 1 else L), z - w / 2, z + w / 2, 0, y + h * (i + 1)) for i in range(n)]
    for px, pz in ((x - e, z - w / 2 - e), (x + L + e, z - w / 2 - e), (x - e, z + w / 2 + e), (x + L + e, z + w / 2 + e)): k.lathe(px, 0, pz, [(.14, 0), (.14, .02), (.02, .04), (.02, .92), (.035, .95), (.001, .98)], 'm_brass', 10, 6)
    k.lamps.append((x + 1.2, 4.9, z - 2.2, .9)); k.lamps.append((x + 2.4, 4.9, z + 1.7, .6))

EYES = dict(A=(27.5, 38.5), B=(68.2,), C=(26.5, 41.5), D=(66.4, 71.8)); U0, U1, V0, V1 = 20., 48., 60., 78.; CW = 2.4
def ring(k, x, y, z, R=.058):
    """an iron ring hanging from a staple"""
    k.tint = (.20, .17, .15); P = [(x + .012, y - R - R * math.cos(a), z + R * math.sin(a)) for a in np.linspace(0, TAU, 13)]; [k.bar(p, q, .013, .013, 'm_brass', up=(1, 0, 0), d=8) for p, q in zip(P[:-1], P[1:])]; k.block(x - .035, y - .012, z - .02, x + .02, y + .012, z + .02, 'm_brass', 'XyYzZ', 8); k.tint = EARTH

def flightvault(k, x0, x1, za, zb, y, rise=.30):
    """a flat arch of brick over the steps, from x0 to x1; y: its crown"""
    w = (zb - za) / 2; c = (za + zb) / 2; R = (w * w + rise * rise) / (2 * rise); a = math.asin(w / R); A = [(R * math.sin(t), y - R + R * math.cos(t)) for t in np.linspace(-a, a, 17)]; rows = [[(x, h, c + z) for z, h in A] for x in np.linspace(x0, x1, 3)]; k.strip(rows, 'e_brick', soft=True, flip=True); return Polygon([(c + z, h) for z, h in A] + [(zb, y + 3), (za, y + 3)])

def flightvault_(za, zb, y, rise): w = (zb - za) / 2; c = (za + zb) / 2; R = (w * w + rise * rise) / (2 * rise); a = math.asin(w / R); return Polygon([(c + R * math.sin(t), y - R + R * math.cos(t)) for t in np.linspace(-a, a, 17)] + [(zb, y + 3), (za, y + 3)])

def under(k):
    """the vaults: a gallery round two square halls, four cells on its far side, a flight up into the ruins and a passage to the sunken garden"""
    k.zone = 'under'; k.d = 14.; m = CW / 2; r = m; ch = [(25.1, 33.7), (35.3, 43.9)]; cz = (64.7, 73.3); cells = [25.0, 30.4, 37.6, 43.0]; F = []; k.und = []
    A = box(U0, V0, U1, V0 + CW); B = box(U1 - CW, V0, U1, V1); C = box(U0, V1 - CW, U1, V1); D = box(U0, V0, U0 + CW, V1); loop = unary_union([A, B, C, D]); k.floor(loop, UN, 'f_bejmat', (0, 0, 1.4, 0)); k.void.append((loop, SP + r))
    k.barrel('x', U0 + CW, U1 - CW, V0 + m, r, SP, EYES['A']); k.barrel('x', U0 + CW, U1 - CW, V1 - m, r, SP, EYES['C']); k.barrel('z', V0 + CW, V1 - CW, U1 - m, r, SP, EYES['B']); k.barrel('z', V0 + CW, V1 - CW, U0 + m, r, SP, EYES['D'])
    for x in (U0, U1 - CW):
        for z in (V0, V1 - CW): k.groin(x, x + CW, z, z + CW, SP)
    w, h = 1.25, 1.72; dA = [(c, w, h) for c in ((a + b) / 2 for a, b in ch)]; capx = [(U0 + m, r), (U1 - m, r)]; capz = [(V0 + m, r), (V1 - m, r)]
    k.vwall('z', V0, 1, U0, U1, UN, SP, [(34.0, 1.4, 1.75), (21.2, 1.4, 1.75)], capx); k.vwall('z', V1, -1, U0, U1, UN, SP, [(c, .85, 1.55) for c in cells], capx); k.vwall('x', U0, 1, V0, V1, UN, SP, [], capz); k.vwall('x', U1, -1, V0, V1, UN, SP, [], capz)
    k.vwall('z', V0 + CW, -1, U0 + CW, U1 - CW, UN, SP, dA); k.vwall('z', V1 - CW, 1, U0 + CW, U1 - CW, UN, SP, dA); k.vwall('x', U0 + CW, -1, V0 + CW, V1 - CW, UN, SP, [(69, w, h)]); k.vwall('x', U1 - CW, 1, V0 + CW, V1 - CW, UN, SP, [(69, w, h)])
    # two halls of four bays, each round one square pier
    q, b = 4.0, .6
    for i, (x0, x1) in enumerate(ch):
        z0, z1 = cz; c = (x0 + x1) / 2; H = box(x0, z0, x1, z1); P = box(x0 + q, z0 + q, x0 + q + b, z0 + q + b); k.floor(H.difference(P), UN, 'f_bejmat', (0, 0, 1.4, 0)); k.void.append((H.difference(P), SP + 2)); caps = lambda s: [(s + q / 2, q / 2), (s + q + b + q / 2, q / 2)]
        k.door_('z', V0 + CW, z0, c, w, h, UN); k.door_('z', z1, V1 - CW, c, w, h, UN)
        k.vwall('z', z0, 1, x0, x1, UN, SP, [(c, w, h)], caps(x0)); k.vwall('z', z1, -1, x0, x1, UN, SP, [(c, w, h)], caps(x0)); dw, de = ([(69, w, h)], [(69, w, h)])
        k.vwall('x', x0, 1, z0, z1, UN, SP, dw, caps(z0)); k.vwall('x', x1, -1, z0, z1, UN, SP, de, caps(z0))
        for ix in (0, 1):
            for iz in (0, 1): a, e = x0 + ix * (q + b), z0 + iz * (q + b); k.groin(a, a + q, e, e + q, SP, .56 if iz else 0)
        for s0, s1, g in ((z0, z0 + q, 0), (z0 + q + b, z1, 0)): k.barrel_band('z', x0 + q, x0 + q + b, s0, s1)
        for s0, s1 in ((x0, x0 + q), (x0 + q + b, x1)): k.barrel_band('x', z0 + q, z0 + q + b, s0, s1)
        for f, p in ((-1, x0 + q), (1, x0 + q + b)): k.face('x', p, f, box(z0 + q, UN, z0 + q + b, SP), 'e_brick')
        for f, p in ((-1, z0 + q), (1, z0 + q + b)): k.face('z', p, f, box(x0 + q, UN, x0 + q + b, SP), 'e_brick')
        k.block(x0 + q - .06, UN, z0 + q - .06, x0 + q + b + .06, UN + .22, z0 + q + b + .06, 'f_marble', 'xXzZY'); k.lamp(x0 + 2.0, -2.9, z0 + 2.0, .7, .55); k.lamp(x1 - 2.0, -2.9, z1 - 2.0, .7, .55); k.rooms.append(dict(name=['vault1', 'vault2'][i], x0=x0, x1=x1, z0=z0, z1=z1, h=SP + 2, y=UN))
    k.door_('x', U0 + CW, ch[0][0], 69, w, h, UN); k.door_('x', ch[0][1], ch[1][0], 69, w, h, UN); k.door_('x', ch[1][1], U1 - CW, 69, w, h, UN)
    # the cells: a door one has to stoop through, a ring in the wall, a hand of daylight
    for i, c in enumerate(cells):
        z0, z1 = V1 + 1.0, V1 + 4.0; g = 1.1; Q = box(c - g, z0, c + g, z1); k.door_('z', V1, z0, c, .85, 1.55, UN); k.floor(Q, UN, 'e_soil', d=9); k.void.append((Q, SP + .55)); k.vwall('z', z0, 1, c - g, c + g, UN, SP - .55, [(c, .85, 1.55)] if False else [], []) if False else None
        s = SP - .35; k.face('z', z0, 1, unary_union([box(c - g, UN, c + g, s), Polygon([(c + x, s + y) for x, y in k.arc(g, 25)])]).difference(affinity.translate(segment(.85, 1.55), c, UN)), 'e_render'); k.face('z', z1, -1, unary_union([box(c - g, UN, c + g, s), Polygon([(c + x, s + y) for x, y in k.arc(g, 25)])]), 'e_render'); [k.face('x', c + f * g, -f, box(z0, UN, z1, s), 'e_render') for f in (-1, 1)]; k.barrel('z', z0, z1, c, g, s, (z1 - .75,) if i % 2 == 0 else (), .2, 'e_render')
        ring(k, c - g + .035, UN + .92, z0 + 1.5); k.block(c - .2 + .3, UN, z1 - .7, c + g, UN + .34, z1, 'e_brick', 'xzY'); k.solid(c + .1, c + g, z1 - .7, z1, UN - 1, UN + .34); k.rooms.append(dict(name=f'cell{i}', x0=c - g, x1=c + g, z0=z0, z1=z1, h=s + g, y=UN)); k.lamps.append((c - .6, SP + .1, z0 + .5, .10 if i % 2 else .16)); i % 2 and k.lamp(c, s + .1, z0 + 1.5, .5, .22)
    # the flight from the ruins: an open cut, then under the ground
    x1, x0, za, zb = 29.7, 22.5, 57.55, 59.15; q = k.stairs('x', x1, -1, za, zb, 0, UN, 24, .30, 'e_brick', sides=0); hx = 26.4; V3 = [(24.9, hx, -.42), (23.4, 24.9, -1.25), (U0, 23.4, -2.0)]; rs = .30
    cov = unary_union([box(a, y - rs, b, .5) for a, b, y in V3]); full = unary_union([q, box(U0, UN, x0, -1.6)]).difference(cov); dd = affinity.translate(segment(1.4, 1.75), 21.2, UN); k.face('z', za, 1, full, 'e_brick'); k.face('z', zb, -1, full.difference(dd), 'e_brick'); k.floor(box(U0, za, x0, zb), UN, 'f_bejmat', (0, 0, 1.4, 0))
    tops = [.40, -.42 + .02, -1.25 + .02]   # three flat arches, one below the other, as deep as the steps go
    for (a, b, y), up_ in zip(V3, tops): o = flightvault(k, a, b, za, zb, y, rs); k.face('x', b, 1, o.intersection(box(za, -9, zb, up_)), 'e_brick'); k.void.append((box(a, za, b, zb), y))
    k.face('x', U0, 1, box(za, UN, zb, -2.0).difference(flightvault_(za, zb, -2.0, rs)), 'e_brick'); k.door_('z', zb, V0, 21.2, 1.4, 1.75, UN); k.void.append((box(hx, za, x1, zb), 9)); k.lamp(20.35, -2.95, 58.75, .45, .30)
    for z in (za - .22, zb): k.block(hx, 0, z, x1, .16, z + .22, 'e_brick', 'xXzZY'); k.solid(hx, x1, z, z + .22, 0, .16)
    k.block(hx - .25, 0, za - .22, hx, .42, zb + .22, 'e_brick', 'xzZY'); k.solid(hx - .25, hx, za - .22, zb + .22, -.4, .42); k.opening = box(hx, za, x1, zb)
    # the passage to the garden on the south-east
    c, g = 34.0, .7; z0, z1, zc = 50., V0, 56.5; hi, lo = GY + 1.3, SP - .25; n = 11; st = 53.2; k.floor(box(c - g, z0, c + g, st), GY, 'f_bejmat', (0, 0, 1.4, 0)); q = k.stairs('z', st, 1, c - g, c + g, GY, UN, n, .32, 'e_brick', sides=hi); e = st + n * .32; k.floor(box(c - g, e, c + g, z1), UN, 'f_bejmat', (0, 0, 1.4, 0))
    full = unary_union([box(z0, GY, st, hi), q, box(e, UN, z1, hi)]).difference(box(zc, lo, z1 + 1, hi + 1)).buffer(0); [k.face('x', c + f * g, -f, full, 'e_brick') for f in (-1, 1)]; k.barrel('z', z0, zc, c, g, hi); k.barrel('z', zc, z1, c, g, lo); cap = lambda s: Polygon([(c - g, UN), (c + g, UN)] + [(c + x, s + y) for x, y in k.arc(g, 25)]); k.face('z', zc, -1, cap(hi).difference(cap(lo)), 'e_brick'); k.face('z', z1, -1, cap(lo).difference(affinity.translate(segment(1.4, 1.75), c, UN)), 'e_brick')
    k.void += [(box(c - g, z0, c + g, zc), hi + g), (box(c - g, zc, c + g, z1), lo + g)]; k.lamp(c - .42, lo - .05, 59.55, .40, .22)
    for x, z in ((U0 + m, V0 + m), (U1 - m, V0 + m), (U0 + m, V1 - m), (U1 - m, V1 - m), (27.7, V1 - m), (40.3, V1 - m), (30.5, V0 + m), (43, V0 + m)): k.lamp(x, SP + .15, z, .6, .42)
    for name, q in (('galA', A), ('galB', B), ('galC', C), ('galD', D)): a, b_, c_, d_ = q.bounds; k.rooms.append(dict(name=name, x0=a, z0=b_, x1=c_, z1=d_, h=SP + r, y=UN))
    k.rooms += [dict(name='stair', x0=U0, x1=hx, z0=za, z1=zb, h=-.45, y=UN), dict(name='way', x0=33.3, x1=34.7, z0=50, z1=60, h=-.6, y=UN)]
    board(k, 'z', V0, 1, 25, UN + .55, 1.3, .9)

def barrel_band(k, axis, a, b, s0, s1):
    """the strip of vault between two bays; it spans from s0 to s1"""
    r = (s1 - s0) / 2; c = (s0 + s1) / 2; A = k.arc(r); rows = [[((t, SP + y, c + x) if axis == 'z' else (c + x, SP + y, t)) for x, y in A] for t in (a, b)]; k.strip(rows, 'e_brick', soft=True, flip=axis == 'z')
Badi.barrel_band = barrel_band

def lights(k):
    """small floodlights at the foot of the walls: the ruin is lit after dark, from below"""
    k.zone = 'court'; k.d = 6.
    for x, z, w in ((-50.3, -2.9, 1.5), (-50.3, 2.9, 1.5), (-50.3, -6.6, 1.0), (-50.3, 6.6, 1.0), (-63.6, -4.6, 1.3), (-63.6, 4.6, 1.3), (-3.2, -53.9, 1.2), (3.2, -53.9, 1.2), (-24, -53.9, 1.2), (24, -53.9, 1.2), (-6.4, 53.9, 1.2), (6.4, 53.9, 1.2), (-28, 53.9, 1.2), (28, 53.9, 1.2), (-6.4, -69.6, 1.2), (6.4, -69.6, 1.2)):
        k.block(x - .14, 0, z - .14, x + .14, .16, z + .14, 'g_iron', 'xXzZY'); k.solid(x - .14, x + .14, z - .14, z + .14, 0, .16); k.lamps.append((x, .42, z, w))

def shell(k):
    """dark earth round the vaults: where two of them meet in a hair's breadth, one looks into it and not into the sky"""
    k.zone = 'under'; k.d = .7; keep = k.tint; k.tint = (.16, .13, .11); m = box(18.2, 57.3, 50, 83); w = box(33.0, 50.05, 35.0, 57.3); hole = unary_union([k.opening] + [box(x - e, z - e, x + e, z + e) for x, z, e in k.eyes])
    k.ceiling(m.difference(hole), -.04, 'e_render'); k.ceiling(w, -.04, 'e_render'); k.floor(m, UN - .04, 'e_render'); a, b, c, d = m.bounds
    k.face('x', a, 1, box(b, UN - .04, d, -.04), 'e_render'); k.face('x', c, -1, box(b, UN - .04, d, -.04), 'e_render'); k.face('z', d, -1, box(a, UN - .04, c, -.04), 'e_render'); k.face('z', b, 1, box(a, UN - .04, 33.0, -.04), 'e_render'); k.face('z', b, 1, box(35.0, UN - .04, c, -.04), 'e_render')
    k.face('x', 33.0, 1, box(50.05, UN - .04, 57.3, -.04), 'e_render'); k.face('x', 35.0, -1, box(50.05, UN - .04, 57.3, -.04), 'e_render'); k.tint = keep

GRID = dict(rooms=[(22.8, 62.8, 33.6, 69.7), (34.4, 62.8, 39.4, 69.7), (40.2, 62.8, 45.2, 69.7), (22.8, 72.9, 28.0, 75.2), (28.8, 72.9, 37.4, 75.2), (38.2, 72.9, 45.2, 75.2), (49.2, 62.8, 57.2, 68.2), (49.2, 69.0, 57.2, 77.2)],
    walls=[('z', 62.0, 22.0, 46.0, [(28.2, 1.7), (36.9, 1.3), (42.7, 1.3)], (.75, .95)), ('z', 69.7, 22.0, 46.0, [(28.2, 1.7), (36.9, 1.3), (42.7, 1.3)], (.55, 1.5)), ('x', 22.0, 62.8, 69.7, [(66.2, 1.5)], (.9, .6)), ('x', 33.6, 62.8, 69.7, [(66.2, 1.5)], (1.1, 1.3)), ('x', 39.4, 62.8, 69.7, [(65.0, 1.2)], (.6, .9)), ('x', 45.2, 62.8, 69.7, [(66.2, 1.5)], (1.5, 2.3)),
        ('z', 72.1, 22.0, 46.0, [(25.4, 1.2), (33.1, 1.5), (41.7, 1.3)], (.5, .8)), ('z', 75.2, 22.0, 46.0, [(33.1, 1.4)], (1.9, 2.5)), ('x', 22.0, 72.9, 75.2, [], (.7, 1.6)), ('x', 28.0, 72.9, 75.2, [(74.05, 1.0)], (1.0, 1.4)), ('x', 37.4, 72.9, 75.2, [(74.05, 1.0)], (.9, 1.5)), ('x', 45.2, 72.9, 75.2, [], (1.3, 2.2)),
        ('x', 48.4, 62.0, 78.0, [(65.5, 1.4), (73.0, 1.5)], (.8, 1.2)), ('x', 57.2, 62.0, 78.0, [(65.5, 1.4)], (1.6, 2.6)), ('z', 62.0, 49.2, 57.2, [(53.2, 1.5)], (.9, 1.7)), ('z', 68.2, 49.2, 57.2, [(53.2, 1.5)], (.6, .8)), ('z', 77.2, 49.2, 57.2, [], (1.8, 2.8))])
def blob(x, z, r, g): a = np.linspace(0, TAU, 15)[:-1]; return Polygon([(x + r * q * math.cos(t), z + r * q * math.sin(t)) for t, q in zip(a, .65 + .6 * g.random(14))]).buffer(0)
def ruins(k):
    """the rooms south of the hall: thick plastered walls worn down to the knee, floors of black, white, green and ochre tile that run up to them and out through the doors; between the rooms, passages of plain brick"""
    k.zone = 'ruin'; k.d = 7.; X0, X1, Z0, Z1 = 18.0, 66.0, 57.0, 84.0; T = .8; r = np.random.default_rng(33); hole = unary_union([k.opening] + [box(x - e, z - e, x + e, z + e) for x, z, e in k.eyes]); ins = [box(*q) for q in GRID['rooms']]
    lanes = unary_union([box(20.2, 60.4, 48.4, 77.6), box(48.4, 62, 58, 78)]); lanes = lanes.difference(unary_union([blob(*lanes.exterior.interpolate(lanes.length * r.random()).coords[0], .25 + .8 * r.random() ** 2, r) for _ in range(90)])).buffer(0); solid = unary_union([box(u0, p, u1, p + T) if ax == 'z' else box(p, u0, p + T, u1) for ax, p, u0, u1, *_ in GRID['walls']]); wide = lanes.difference(unary_union(ins + [solid, hole])); soil(k, lambda: [k.floor(g, 0, 'e_soil', d=3) for g in split_(box(X0, Z0, X1, Z1).difference(unary_union([lanes, hole])), 30)]); k.tint = (1.02, 1.24, 1.45); [k.floor(g, 0, 'f_bejmat', (0, 0, 1.0, 0), 6) for g in split_(wide, 26)]; k.tint = EARTH
    for ax, p, u0, u1, D, h in GRID['walls']:
        at = u0; hh = lambda u: h[0] + (h[1] - h[0]) * (u - u0) / (u1 - u0); W = lambda a, b, c, d: box(a, c, b, d) if ax == 'z' else box(c, a, d, b)
        for c, w in [*D, (None, 0)]:
            e = u1 if c is None else c - w / 2; bump = .85 + .45 * r.random(); k.wall(ax, p, p + T, at, e, (hh(at) * bump, hh(e) * bump), amp=.10, layer='e_render', ends=(1, 1), scars=0)
            for f, q in ((-1, p), (1, p + T)):   # the brick of its core where the render has fallen
                if r.random() < .75 and e - at > 1.5: m = at + .6 + (e - at - 1.2) * r.random(); y = .12 + .22 * r.random(); k.face(ax, q, f, blob(m, y + .1, .30 + .25 * r.random(), r).intersection(box(at + .05, .03, e - .05, min(hh(at), hh(e)) * bump - .16)), 'e_brick', None, None, .006)
            if c is None: break
            # the threshold: a small panel of finer tile between two green lines
            for (a, b), l in (((p, p + .07), 'z_line'), ((p + T - .07, p + T), 'z_line'), ((p + .07, p + T - .07), 'z_small')): k.floor(W(c - w / 2, c + w / 2, a, b), 0, l, (c - w / 2, p, 1, 1 if l == 'z_line' and ax == 'x' else 0), 8)
            at = c + w / 2
    pil = {0: [(26.0, 64.8), (30.4, 64.8), (26.0, 67.7), (30.4, 67.7)]}
    for i, (a, b, c, d) in enumerate(GRID['rooms']):   # each floor is one drawing: a border, a green line, the field, and in the middle a panel three times finer
        q = box(a, b, c, d); g = .115 * 6; cx, cz = (a + c) / 2, (b + d) / 2; small = min(c - a, d - b) < 3; edge = q.difference(q.buffer(-.23, join_style=2)); ln = q.buffer(-.23, join_style=2).difference(q.buffer(-.29, join_style=2)); fld = q.buffer(-.29, join_style=2)
        pw, pd = (1.35, .92) if i == 0 else ((c - a) * .24, (d - b) * (.20 if small else .26)); pan = box(cx - pw, cz - pd, cx + pw, cz + pd); rim = pan.buffer(.12, join_style=2).difference(pan); frame = pan.buffer(.52, join_style=2).difference(pan.buffer(.46, join_style=2)) if not small else Polygon(); S = [box(x - .30, z - .30, x + .30, z + .30) for x, z in pil.get(i, [])]
        gone = unary_union([blob(a + (c - a) * r.random(), b + (d - b) * r.random(), .16 + .30 * r.random() ** 2, r) for _ in range(int((c - a) * (d - b) * .13))] + [blob(*((a + (c - a) * r.random(), b if r.random() < .5 else d) if r.random() < .5 else (a if r.random() < .5 else c, b + (d - b) * r.random())), .22 + .34 * r.random(), r) for _ in range(int((c - a + d - b) * .8))]).intersection(q)
        band = unary_union([box(min(x for x, _ in pil[0]) + .3, z - .23, max(x for x, _ in pil[0]) - .3, z + .23) for z in (64.8, 67.7)]) if i == 0 else Polygon(); F = fld.difference(unary_union([pan, rim, frame, band])); no = unary_union([gone, hole] + S)
        for s, l, o in ((edge, 'z_small', 0), (ln, 'z_line', 0), (F, 'z_badi', 0), (band, 'z_small', 0), (pan, 'z_small', 0), (rim, 'z_line', 0), (frame, 'z_line', 0)): s.is_empty or k.floor(s.difference(no), 0, l, (cx, cz, 1, 0), 7)
        k.tint = (1.02, .98, .93); k.floor(gone.difference(unary_union([hole] + S)), -.006, 'e_lime', d=7); k.tint = EARTH
        for x, z in pil.get(i, []): h = .30 + .16 * r.random(); k.block(x - .30, 0, z - .30, x + .30, h, z + .30, 'e_brick', 'xXzZ', 9); k.block(x - .31, h, z - .31, x + .31, h + .07, z + .31, 'e_render', 'xXzZY', 9); k.solid(x - .3, x + .3, z - .3, z + .3, 0, h + .07)
    # the bank behind: low openings of brick on edge and a dark door up three steps
    A = [(27.0, 1.25, .62, 'segment', .75), (30.6, 1.2, .58, 'segment', .80)]; k.wall('z', 81.9, 83.0, 20.5, 40, (2.9, 1.7), A, amp=.28, layer='e_brick', frame=.0, ends=(1, 1)); k.tint = (.10, .09, .08); [k.face('z', 82.75, -1, box(c - w, y - .1, c + w, y + h + .2), 'e_brick') for c, w, h, _, y in A]; k.tint = EARTH
    k.wall('z', 81.7, 83.0, 40, 45.4, 4.2, [(42.6, 1.3, 2.3, 'round', .55)], amp=.3, layer='e_pise', frame=.16); k.tint = (.10, .09, .08); k.face('z', 82.8, -1, box(41.6, .5, 43.6, 3.2), 'e_render'); k.tint = EARTH; [(k.block(41.3 - .1 * j, 0, 81.7 - .36 * (3 - j), 43.9 + .1 * j, .185 * (j + 1), 81.7 - .36 * (2 - j) + .01, 'e_brick', 'xXzY'), k.solid(41.3 - .1 * j, 43.9 + .1 * j, 81.7 - .36 * (3 - j), 81.71, 0, .185 * (j + 1))) for j in range(3)]
    k.wall('z', 84, 85.6, 16.6, 44, 6.2, amp=.5, scars=5.5, cuts=((), ())); k.wall('z', 84.1, 85.6, 44, 56, 5.4, amp=.12, layer='e_render'); k.wall('z', 84, 85.6, 56, 67.6, 6.6, amp=.5, scars=5); k.wall('x', 66, 67.6, 57, 84, 6.8, amp=.5, scars=5.5); k.wall('x', 16.6, 18, 65, 84, 5.4, amp=.45, scars=5.5); k.floor(box(22.55, 55, 24.45, 57), 0, 'f_pave'); k.floor(box(38.9, 55, 41.1, 57), 0, 'f_pave')

def outside(k):
    """bare ground round the walls, and the roofs of what is not shown"""
    k.zone = 'roof'; k.d = 1.2; used = unary_union([box(-72, -57, 69.5, 57), box(-9.4, -72.4, 9.4, -57), box(42.2, -74, 69.5, -57), box(-17.5, 57, 18, 65), box(16.6, 57, 67.6, 85.6)]); soil(k, lambda: [k.floor(g, 0, 'e_soil', d=1.2) for g in split_(LAND.difference(used), 60)])
    for q in ((-68, -73, -44, -58.6, 5.2), (-40, -72, -13, -59, 4.4), (13, -70, 38, -59, 4.8), (-70, 59, -46, 80, 4.6), (-42, 60, -20, 78, 5.4)): k.tint = ROSE; a, b, c, d, h = q; k.block(a, 0, b, c, h, d, 'e_render', 'xXzZ'); k.floor(box(a, b, c, d), h - .5, 'e_render'); [k.face(ax, p, f, box(u, h - .5, v, h), 'e_render') for ax, p, f, u, v in (('x', a + .01, 1, b, d), ('x', c - .01, -1, b, d), ('z', b + .01, 1, a, c), ('z', d - .01, -1, a, c))]; k.solid(a, c, b, d, -.5, h - .5); k.tint = EARTH
    for t in (['fan', -6.6, -14.4, 13.5], ['date', 50.2, 13.6, 5.2], ['fan', 3.4, 15.0, 4.6], ['date', -2.8, 14.6, 4.0], ['broad', -58, 13.4, 6.6], ['date', -75, 40, 14], ['cyp', -76, -46, 12], ['cyp', -76, -42, 10], ['fan', 73, 60, 15], ['date', 40, 88.5, 12], ['orange', 61.5, 80.5, 3.6]): k.trees.append([*t, 0])
    r = np.random.default_rng(912)   # the big dark trees and the palms of the gardens to the south and round the Kasbah
    for kind, n, (a, b, c, d), h in (('broad', 15, (-20, 104, 150, 215), 11), ('broad2', 9, (-60, 110, 160, 240), 10), ('fan', 7, (0, 105, 130, 190), 15), ('cyp', 6, (70, 80, 150, 170), 12), ('broad', 7, (92, -40, 170, 80), 9), ('date', 6, (84, -60, 170, 100), 11), ('cyp', 2, (-96, -72, -90, -62), 11), ('fan', 3, (-140, -110, -90, -64), 14), ('broad', 5, (-170, 40, -95, 130), 8)):
        for _ in range(n): k.trees.append([kind, round(float(a + (c - a) * r.random()), 2), round(float(b + (d - b) * r.random()), 2), round(float(h * (.75 + .5 * r.random())), 2), 0])

def pressed(k):
    """what stops you under the ground: the earth between the vaults, and the ceilings"""
    R = box(18, 57, 52, 83); G = box(33, 50, 35, 57); V = unary_union([v for v, _ in k.void]); n = 0
    for M, y1 in ((R.difference(V), -.02), (G.difference(V), -.02)):
        X = sorted({round(p[1], 4) for g in (M.geoms if hasattr(M, 'geoms') else [M]) for rr in [g.exterior] + list(g.interiors) for p in rr.coords}); run = {}; out = []
        for a, b in zip(X[:-1], X[1:]):
            if b - a < 1e-3: continue
            q = M.intersection(box(-200, a + 1e-4, 200, b - 1e-4)); now = {}
            for g in (q.geoms if hasattr(q, 'geoms') else [q]):
                if g.is_empty or g.geom_type != 'Polygon': continue
                x0, _, x1, _ = g.bounds; key = (round(x0, 2), round(x1, 2)); now[key] = (run[key][0] if key in run else a, b)
            [out.append((*key, *v)) for key, v in run.items() if key not in now]; run = now
        out += [(*key, *v) for key, v in run.items()]; [k.solid(x0, x1, a, b, -6, 0) for x0, x1, a, b in out]; n += len(out)
    for v, y in k.void:
        if y < 1: x0, z0, x1, z1 = v.bounds; big = v.area > (x1 - x0) * (z1 - z0) * .9; [k.solid(a, c, b, d, y - .05, 0) for a, b, c, d in ([(x0, z0, x1, z1)] if big else [(U0, V0, U1, V0 + CW), (U0, V1 - CW, U1, V1), (U0, V0, U0 + CW, V1), (U1 - CW, V0, U1, V1)] if v.area > 150 else [(x0, z0, x1, z1)])]
    print('solids', len(k.solids), 'of them under the ground', n)

if __name__ == '__main__':
    orn, out = sys.argv[1:3]; sh = json.load(open(orn + '/sheets.json')); LAY = sorted(sh); sh['m_lamp'] = dict(w=.3, h=.35, deep=.001, mean=[.9, .72, .42]); LAY.append('m_lamp')
    k = Badi(sh, LAY); k.beds = []; k.void = []; k.stumps = Polygon(); m = CW / 2; k.eyes = [(x, V0 + m, .36) for x in EYES['A']] + [(x, V1 - m, .36) for x in EYES['C']] + [(U1 - m, z, .36) for z in EYES['B']] + [(U0 + m, z, .36) for z in EYES['D']] + [(x + a, 71.3, .56) for x in (25.1, 35.3) for a in (2, 6.6)] + [(c, V1 + 3.25, .2) for c in (25.0, 37.6)]
    ground(k); walls(k); west(k); north(k); south(k); under(k); shell(k); lights(k); ruins(k); outside(k); pressed(k); from importlib import util; sp = util.spec_from_file_location('bb', os.path.join(os.path.dirname(os.path.abspath(PA.__file__)), 'build.py')); bb = util.module_from_spec(sp); sp.loader.exec_module(bb)
    base = [dict(x0=18, x1=52, z0=57, z1=83, y=UN), dict(x0=33.3, x1=34.7, z0=53.2, z1=57, y=UN), dict(x0=33.3, x1=34.7, z0=49.9, z1=53.2, y=GY)] + [dict(zip(('x0', 'z0', 'x1', 'z1'), g.bounds), y=y) for L, y in ((GARD, GY), (BAS, -.95), ([POOL], -1.35), ([PIT], -.9)) for g in L]
    bb.write(k, sh, LAY, out, dict(base=base, turn=15.25, outside=['court', 'garden', 'wall', 'front', 'ruin', 'roof'], grid=[-76, -76, .5, 306, 330], deep=-3.6, land=list(LAND.bounds), at=[735.6, -649.4], outline=list(LAND.exterior.coords)))
