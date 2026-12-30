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
    def rag(s, a, b, H, amp, step=1.6):
        """the broken top of a wall"""
        if not amp: return [(a, H), (b, H)]
        P = [(a, H - amp * R_.random())]; u = a; v = 0.
        while u < b - step: u += step * (.35 + 1.1 * R_.random()); v = v * .72 + R_.normal() * .45; y = H + amp * max(-1.6, min(.7, v)); P += [(min(u, b - .05), P[-1][1] - .06 * R_.random()), (min(u + .05 + .25 * R_.random(), b - .02), y)] if R_.random() < .55 else [(min(u, b - .05), y)]
        P.append((b, H - amp * R_.random())); return P
    def hole(s, axis, a, b, o, layer='e_brick', y0=0.):
        """the reveal of an opening through a wall from a to b"""
        c, w, h, kind = o[:4]; foot = o[4] if len(o) > 4 else 0; P = np.array(SH[kind](w, h).exterior.coords)[:-1]; P = P if Polygon(P).exterior.is_ccw else P[::-1]; i = int(np.argmin(np.abs(P[:, 0] + w / 2) + np.abs(P[:, 1]) * 2)); P = np.roll(P, -i - 1, 0); seg = [0]; an = np.arctan2(*np.diff(P, axis=0).T[::-1])
        seg += [j for j in range(1, len(an)) if abs((an[j] - an[j - 1] + math.pi) % TAU - math.pi) > .42] + [len(P) - 1]; mid = np.array(s.W(axis, (a + b) / 2, c, foot + h * .5))
        for i, j in zip(seg[:-1], seg[1:]): q = P[i:j + 1]; rows = np.array([[s.W(axis, a, c + x, foot + y), s.W(axis, b, c + x, foot + y)] for x, y in q]); n = np.cross(rows[1, 0] - rows[0, 0], rows[0, 1] - rows[0, 0]); s.strip(rows, layer, uv=(1, 1), soft=len(q) > 2, flip=np.dot(n, mid - rows[0, 0]) < 0)
    def wall(s, axis, a, b, u0, u1, H, holes=(), amp=.45, layer='e_pise', y0=0., ends=(1, 1), faces=(1, 1), jamb='e_brick', in_layer=None, d=None, solid=True, frame=.0):
        """a standing wall of rammed earth, a..b thick, with openings [(middle, width, height, kind, foot)]"""
        T = s.rag(u0, u1, H, amp); body = Polygon([(u0, y0), (u1, y0)] + T[::-1]).buffer(0); cut = [affinity.translate(SH[o[3]](o[1], o[2]), o[0], o[4] if len(o) > 4 else 0) for o in holes]; v = body.difference(unary_union(cut)) if cut else body
        for p, f, on, l in ((a, -1, faces[0], layer), (b, 1, faces[1], in_layer or layer)):
            if on: s.face(axis, p, f, v, l, (3.7 * R_.random(), 0, 1, 0), d)
            if on and frame:   # a ring of brick on edge round the arches, standing a little proud
                for c in cut: q = c.buffer(frame).difference(c).intersection(box(u0, y0 + .02, u1, H)); s.face(axis, p, f, q, 'e_brick', None, d, .02)
        rows = np.array([[s.W(axis, a, u, y), s.W(axis, b, u, y)] for u, y in T]); s.strip(rows, 'e_lime' if layer == 'p_tadelakt' else layer, flip=axis == 'x', d=d and min(d, 4))
        for u, f, on in ((u0, -1, ends[0]), (u1, 1, ends[1])): on and s.face('z' if axis == 'x' else 'x', u, f, box(a, y0, b, T[0][1] if f < 0 else T[-1][1]), layer, None, d)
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
    def arc(s, r, n=17, a=0., b=math.pi): return [(r * math.cos(t), r * math.sin(t)) for t in np.linspace(a, b, n)]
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

def soil(k, f): k.tint = (1.24, 1.26, 1.22); f(); k.tint = EARTH

def ground(k):
    k.zone = 'court'; k.d = 4.6; stand = unary_union([box(-66.5, -7.5, -51.5, 7.5)]); C = box(-70, -CZ, CX, CZ); pits = unary_union([POOL, PIT] + GARD + BAS); F = C.difference(unary_union([pits, stand])); e = unary_union([q.buffer(.14, join_style=2).difference(q) for q in GARD + BAS + [PIT]]); k.tint = (1.0, .99, .985)
    for g in split_(F.difference(e), 34): k.floor(g, 0, 'f_pave')
    k.tint = (1.0, .82, .74); k.floor(e, 0, 'e_brick'); k.tint = EARTH
    # the great pool: white walls, a shelf of old tile, a square platform in the middle and the way to it
    PL = box(-5.2, -5.2, 5.2, 5.2); WAY = box(-1.7, 5.2, 1.7, 10.85); k.d = 4.; k.floor(POOL.difference(unary_union([PL, WAY])), -1.35, 'z_basin', (0, 0, 1.2, 0), 3); k.floor(unary_union([PL.buffer(-.0), WAY]), -.10, 'f_pave'); sides(k, POOL, -1.35, 0, 1, WAY); sides(k, unary_union([PL, WAY]), -1.35, -.10, -1, WAY)
    k.pools.append(dict(x0=-45.2, x1=45.2, z0=-10.85, z1=10.85, y=-.62)); k.solid(-5.2, 5.2, -5.2, 5.2, -2, -.10); k.solid(-1.7, 1.7, 5.2, 10.85, -2, -.10)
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
    # the eastern pavilion: only its cellar floor is left, with the brick channels of the waterworks
    k.zone = 'court'; k.d = 5.; x0, z0, x1, z1 = PIT.bounds; soil(k, lambda: k.floor(PIT, -1.5, 'e_soil', d=4)); sides(k, PIT, -1.5, 0, 1, layer='e_brick'); k.stairs('x', x0, 1, z1 - 1.2, z1, 0, -1.5, 8, .3, 'e_brick')
    # what the digging left of the eastern pavilion: broad low footings of earth and brick, and between them the channels that carried the water
    r = np.random.default_rng(1578); cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    def mound(a, b, c, d, y, layer, n=7):   # a worn footing: its edge wanders, its top is uneven and slopes off at the rim
        nx, nz = n, max(4, int(n * (d - b) / (c - a))); X, Z = np.linspace(a, c, nx), np.linspace(b, d, nz); jit = r.normal(size=(nx, nz, 3)) * (.05, .05, .05); G = np.empty((nx, nz, 3))
        for i in range(nx):
            for j in range(nz): e = i in (0, nx - 1) or j in (0, nz - 1); G[i, j] = (X[i] + jit[i, j, 0], y - (.10 + .07 * abs(jit[i, j, 2]) / .05 if e else 0) + jit[i, j, 2], Z[j] + jit[i, j, 1])
        k.strip([list(map(tuple, row)) for row in G], layer, soft=True, flip=True)
        rim = [tuple(G[i, 0]) for i in range(nx)] + [tuple(G[-1, j]) for j in range(1, nz)] + [tuple(G[i, -1]) for i in range(nx - 2, -1, -1)] + [tuple(G[0, j]) for j in range(nz - 2, -1, -1)]
        k.strip([[(p[0] + (p[0] - (a + c) / 2) * .05, -1.5, p[2] + (p[2] - (b + d) / 2) * .03) for p in rim], rim], 'e_brick' if layer == 'e_pise' and r.random() < .5 else layer, (1, 1), soft=False, flip=False); k.solid(a, c, b, d, -2, y - .03)
    M = [(1.5, .9, 3.4, 5.2, -.92), (1.4, 5.9, 4.6, 7.3, -.78), (1.6, 9.2, 3.6, 12.4, -.96), (4.2, .8, 6.9, 3.6, -.70), (5.4, 4.2, 7.6, 7.35, -.98), (4.4, 9.1, 7.9, 10.6, -.74), (5.0, 11.4, 7.2, 14.0, -.90), (7.8, 1.4, 10.9, 2.7, -1.02), (8.5, 3.4, 10.4, 7.3, -.82), (8.7, 9.2, 12.4, 10.3, -.94), (8.2, 11.2, 10.0, 14.2, -.72), (11.3, .9, 12.9, 5.0, -.86), (11.2, 5.8, 12.8, 7.3, -1.04), (10.8, 11.3, 12.8, 13.6, -.98)]
    for i, (a, b, c, d, y) in enumerate(M): mound(x0 + a, z0 + b, x0 + c, z0 + d, y, 'e_brick' if i % 4 == 1 else 'e_pise')
    for i, (a, b, c, d) in enumerate(((3.6, 6.4, 5.4, 6.62), (3.5, 10.2, 5.0, 10.42), (7.4, 12.4, 8.4, 12.62), (6.9, 2.0, 7.9, 2.22), (10.3, 4.4, 11.4, 4.62))):   # the side channels
        for o in (0, .42): k.block(x0 + a, -1.5, z0 + b + o, x0 + c, -1.22, z0 + d + o, 'e_brick', 'xXzZY')
    for z, h in ((cz - .42, -1.18), (cz + .30, -1.18)): k.block(x0 + 1.4, -1.5, z, x1 - .5, h, z + .12, 'e_brick', 'xXzZY'); k.solid(x0 + 1.4, x1 - .5, z, z + .12, -2, h)
    rail(k, [(x0 - .5, z0 - .5), (x1 + .5, z0 - .5), (x1 + .5, z1 + .5)]); rail(k, [(x0 - .5, z1 - 1.5), (x0 - .5, z0 - .5)]); k.d = 12.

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

def walls(k):
    """the great enclosure: two metres of rammed earth, broken along its top"""
    k.zone = 'wall'; k.d = 4.4; H = 9.4; N = [(-52, 2.0, 3.6, 'pointed'), (-31, 1.7, 3.0, 'flat'), (-12, 1.6, 3.1, 'pointed'), (0, 3.4, 5.6, 'pointed'), (12, 1.6, 3.1, 'pointed'), (31, 1.7, 3.0, 'flat'), (45.4, 1.4, 2.5, 'pointed')]
    k.wall('z', -57, -55, -72, 55.6, H, N, frame=.20, ends=(1, 0)); k.wall('z', -57, -55, 55.6, 69.5, 8.05, amp=.16); k.wall('x', -72, -70, -55, 55, 6.4, [(-34, 1.9, 3.4, 'pointed')], ends=(0, 0), frame=.18); k.wall('x', 67.5, 69.5, -55, 55, H - .2, [(38, 1.8, 3.2, 'pointed')], ends=(0, 0), frame=.18)
    k.wall('z', 55, 57, -72, -17.5, 8.0, [(-60, 1.7, 3.0, 'flat'), (-44, 1.8, 3.4, 'pointed'), (-27, 1.7, 3.0, 'flat')], frame=.18); k.wall('z', 55, 57, 17.5, 69.5, 8.2, [(23.5, 1.9, 3.5, 'pointed'), (40, 2.2, 3.9, 'pointed'), (58, 1.7, 3.0, 'flat')], frame=.18)
    # what is shut, or leads into rooms nobody shows: dark doors
    for ax, p, f, c, w, h in [('z', -56.4, 1, *o[:3]) for o in N if o[0] not in (0, 45.4)] + [('x', -71.4, 1, -34, 1.9, 3.4), ('x', 68.9, -1, 38, 1.8, 3.2)] + [('z', 56.4, -1, c, w, h) for c, w, h in ((-60, 1.7, 3), (-44, 1.8, 3.4), (-27, 1.7, 3), (58, 1.7, 3))]: planks(k, ax, p, f, c, w, h)
    # a row of blind niches and a ledge of brick high on the long walls
    for z, f in ((-55, 1), (55, -1)):
        for a, b in ((-69, -18), (18, 66)): k.block(a, 6.55, z if f > 0 else z - .10, b, 6.72, z + .10 if f > 0 else z, 'e_brick', 'xXyY' + ('Z' if f > 0 else 'z'))

def planks(k, ax, p, f, c, w, h, tint=(.62, .55, .50)):
    k.tint = tint; k.face(ax, p, f, box(c - w / 2 - .1, 0, c + w / 2 + .1, h + .1), 'w_cedar', (c, 0, 1, 1)); [k.face(ax, p, f, box(c - w / 2, y, c + w / 2, y + .14), 'w_cedar', (0, y, 1, 0), None, .04) for y in (.35, h * .45, h * .80)]; k.face(ax, p, f, box(c - .012, 0, c + .012, h), 'm_brass', None, None, .01); k.tint = EARTH; q = (p - .1, p + .1, c - w / 2 - .1, c + w / 2 + .1) if ax == 'x' else (c - w / 2 - .1, c + w / 2 + .1, p - .1, p + .1); k.solid(*q, -.5, h + .1)

def west(k):
    """the pavilion of the fifty columns: a square of rammed earth without its roof, arches on every side, the throne's alcove in the wall behind"""
    k.zone = 'wall'; k.d = 7.; x0, x1, z0, z1 = -66.5, -51.5, -7.5, 7.5; t = 2.0; H = 11.4; a = (0, 3.4, 5.4, 'pointed'); up = [(c, .60, 1.0, 'flat', 8.6) for c in (-3.6, 0, 3.6)]; o = dict(amp=.35, frame=.22, in_layer='e_render')
    k.wall('x', x1 - t, x1, z0, z1, H, [a, (-4.6, 1.2, 2.6, 'pointed'), (4.6, 1.2, 2.6, 'pointed')] + up, amp=.3, frame=.22); c = (x0 + x1) / 2
    for z, g in ((z0, 1), (z1, -1)): p = sorted((z, z + g * t)); k.wall('z', *p, x0, x1 - t, H, [(c, 2.6, 4.6, 'pointed')] + [(c + q[0], *q[1:]) for q in up], amp=.3, frame=.22, ends=(1, 0))
    k.wall('x', x0, x0 + t, z0 + t, z1 - t, H, [(q[0], *q[1:]) for q in up], amp=.3, ends=(0, 0)); xi, xo, zi, zo = x0 + t, x1 - t, z0 + t, z1 - t; al = affinity.translate(pointed(3.0, 5.0), 0, 0)
    # the alcove: its back lies in the thickness of the wall
    k.tint = (.86, .84, .82); k.face('x', xi, 1, al, 'e_render', None, None, .03); k.tint = EARTH; k.face('x', xi, 1, al.buffer(.24).difference(al).intersection(box(-9, .02, 9, 9)), 'e_brick', None, None, .05); k.face('x', xi, 1, box(-1.5, 0, 1.5, .92), 'z_badi', None, 10, .05); k.face('x', xi, 1, box(-1.5, .92, 1.5, 1.04), 's_hem', None, 10, .05)
    F = box(xi, zi, xo, zo); k.d = 6.; mid = box(c - 3.2, -3.2, c + 3.2, 3.2); k.floor(F.difference(mid.buffer(.18, join_style=2)), 0, 'f_pave'); k.floor(mid.buffer(.18, join_style=2).difference(mid), 0, 'z_line', (0, 0, 1, 0)); k.floor(mid, 0, 'z_badi', d=8)
    for z, g in ((zi, 1), (zo, -1)): pass
    for q, f in (((x1 - t, -1.7, x1, 1.7), 0), ((x1 - t, -5.2, x1, -4.0), 0), ((x1 - t, 4.0, x1, 5.2), 0), ((c - 1.3, z0, c + 1.3, z0 + t), 0), ((c - 1.3, z1 - t, c + 1.3, z1), 0)): k.floor(box(*q), 0, 'f_pave')
    for y in (7.7, 8.15, 10.2):   # ledges of brick right round it
        for ax, p, f, a_, b_ in (('x', x0, -1, z0, z1), ('x', x1, 1, z0, z1), ('z', z0, -1, x0, x1), ('z', z1, 1, x0, x1)): q = sorted((p, p + f * .11)); (k.block(q[0], y, a_, q[1], y + .14, b_, 'e_brick', 'xXzZyY') if ax == 'x' else k.block(a_, y, q[0], b_, y + .14, q[1], 'e_brick', 'xXzZyY'))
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
            for iz in (0, 1): a, e = x0 + ix * (q + b), z0 + iz * (q + b); k.groin(a, a + q, e, e + q, SP, .5 if (ix, iz) in ((0, 1), (1, 0)) else 0)
        for s0, s1, g in ((z0, z0 + q, 0), (z0 + q + b, z1, 0)): k.barrel_band('z', x0 + q, x0 + q + b, s0, s1)
        for s0, s1 in ((x0, x0 + q), (x0 + q + b, x1)): k.barrel_band('x', z0 + q, z0 + q + b, s0, s1)
        for f, p in ((-1, x0 + q), (1, x0 + q + b)): k.face('x', p, f, box(z0 + q, UN, z0 + q + b, SP), 'e_brick')
        for f, p in ((-1, z0 + q), (1, z0 + q + b)): k.face('z', p, f, box(x0 + q, UN, x0 + q + b, SP), 'e_brick')
        k.block(x0 + q - .06, UN, z0 + q - .06, x0 + q + b + .06, UN + .22, z0 + q + b + .06, 'f_marble', 'xXzZY'); k.lamp(x0 + 2.0, -2.9, z0 + 2.0, .7, .55); k.lamp(x1 - 2.0, -2.9, z1 - 2.0, .7, .55); k.rooms.append(dict(name=['vault1', 'vault2'][i], x0=x0, x1=x1, z0=z0, z1=z1, h=SP + 2, y=UN))
        [board(k, 'x', x0, 1, s, UN + .55, 1.3, .9) for s in (z0 + 1.9,)]; [board(k, 'x', x1, -1, s, UN + .55, 1.3, .9) for s in (z1 - 1.9,)]
    k.door_('x', U0 + CW, ch[0][0], 69, w, h, UN); k.door_('x', ch[0][1], ch[1][0], 69, w, h, UN); k.door_('x', ch[1][1], U1 - CW, 69, w, h, UN)
    # the cells: a door one has to stoop through, a ring in the wall, a hand of daylight
    for i, c in enumerate(cells):
        z0, z1 = V1 + 1.0, V1 + 4.0; g = 1.1; Q = box(c - g, z0, c + g, z1); k.door_('z', V1, z0, c, .85, 1.55, UN); k.floor(Q, UN, 'e_soil', d=9); k.void.append((Q, SP + .55)); k.vwall('z', z0, 1, c - g, c + g, UN, SP - .55, [(c, .85, 1.55)] if False else [], []) if False else None
        s = SP - .35; k.face('z', z0, 1, unary_union([box(c - g, UN, c + g, s), Polygon([(c + x, s + y) for x, y in k.arc(g, 25)])]).difference(affinity.translate(segment(.85, 1.55), c, UN)), 'e_render'); k.face('z', z1, -1, unary_union([box(c - g, UN, c + g, s), Polygon([(c + x, s + y) for x, y in k.arc(g, 25)])]), 'e_render'); [k.face('x', c + f * g, -f, box(z0, UN, z1, s), 'e_render') for f in (-1, 1)]; k.barrel('z', z0, z1, c, g, s, (z1 - .75,) if i % 2 == 0 else (), .2, 'e_render')
        k.lathe(c - g + .05, UN + .9, z0 + 1.5, [(.05, 0), (.055, .02), (.05, .04)], 'm_brass', 10); k.block(c - .2 + .3, UN, z1 - .7, c + g, UN + .34, z1, 'e_brick', 'xzY'); k.solid(c + .1, c + g, z1 - .7, z1, UN - 1, UN + .34); k.rooms.append(dict(name=f'cell{i}', x0=c - g, x1=c + g, z0=z0, z1=z1, h=s + g, y=UN)); k.lamps.append((c - .6, SP + .1, z0 + .5, .10 if i % 2 else .16)); i % 2 and k.lamp(c, s + .1, z0 + 1.5, .5, .22)
    # the flight from the ruins: an open cut, then under the ground
    x1, x0, za, zb = 29.7, 22.5, 57.55, 59.15; q = k.stairs('x', x1, -1, za, zb, 0, UN, 24, .30, 'e_brick', sides=0); hx = 26.4; roof = lambda x: -.45 if x > 24.6 else -1.9; cov = Polygon([(hx, -.45), (24.6, -.45), (24.6, -1.9), (U0, -1.9), (U0, .5), (hx, .5)]); land = box(U0, za, x0, V0); full = unary_union([q, box(U0, UN, x0, -1.9)]).difference(cov)
    k.face('z', za, 1, full, 'e_brick'); dd = affinity.translate(segment(1.4, 1.75), 21.2, UN); lw = unary_union([full]); k.face('z', zb, -1, lw.difference(box(U0, UN, 22.4, SP + .3)), 'e_brick'); k.floor(box(U0, za, x0, zb), UN, 'f_bejmat', (0, 0, 1.4, 0)); k.face('x', U0, 1, box(za, UN, zb, -1.9), 'e_brick')
    k.face('z', zb, -1, box(U0, UN, 22.4, SP + .3).difference(dd), 'e_brick'); k.door_('z', zb, V0, 21.2, 1.4, 1.75, UN); k.ceiling(box(24.6, za, hx, zb), -.45, 'e_brick'); k.ceiling(box(U0, za, 24.6, zb), -1.9, 'e_brick'); k.face('x', 24.6, 1, box(za, -1.9, zb, -.45), 'e_brick'); k.face('x', hx, 1, box(za, -.45, zb, .42), 'e_brick'); k.face('x', x1, -1, box(za, 0, zb, 0), 'e_brick') if False else None
    k.void += [(box(U0, za, 24.6, zb), -1.9), (box(24.6, za, hx, zb), -.45), (box(hx, za, x1, zb), 9)]; k.lamp(21.0, -2.75, 58.3, .5, .35)
    for z in (za - .22, zb): k.block(hx, 0, z, x1, .42, z + .22, 'e_brick', 'xXzZY'); k.solid(hx, x1, z, z + .22, 0, .42)
    k.block(hx - .25, 0, za - .22, hx, .42, zb + .22, 'e_brick', 'xXzZY'); k.solid(hx - .25, hx, za - .22, zb + .22, -.4, .42); k.opening = box(hx, za, x1, zb)
    # the passage to the garden on the south-east
    c, g = 34.0, .7; z0, z1, zc = 50., V0, 56.5; hi, lo = GY + 1.3, SP - .25; n = 11; st = 53.2; k.floor(box(c - g, z0, c + g, st), GY, 'f_bejmat', (0, 0, 1.4, 0)); q = k.stairs('z', st, 1, c - g, c + g, GY, UN, n, .32, 'e_brick', sides=hi); e = st + n * .32; k.floor(box(c - g, e, c + g, z1), UN, 'f_bejmat', (0, 0, 1.4, 0))
    full = unary_union([box(z0, GY, st, hi), q, box(e, UN, z1, hi)]).difference(box(zc, lo, z1 + 1, hi + 1)).buffer(0); [k.face('x', c + f * g, -f, full, 'e_brick') for f in (-1, 1)]; k.barrel('z', z0, zc, c, g, hi); k.barrel('z', zc, z1, c, g, lo); cap = lambda s: Polygon([(c - g, UN), (c + g, UN)] + [(c + x, s + y) for x, y in k.arc(g, 25)]); k.face('z', zc, -1, cap(hi).difference(cap(lo)), 'e_brick'); k.face('z', z1, -1, cap(lo).difference(affinity.translate(segment(1.4, 1.75), c, UN)), 'e_brick')
    k.void += [(box(c - g, z0, c + g, zc), hi + g), (box(c - g, zc, c + g, z1), lo + g)]; k.lamp(c, lo + .05, 58.4, .45, .25)
    for x, z in ((U0 + m, V0 + m), (U1 - m, V0 + m), (U0 + m, V1 - m), (U1 - m, V1 - m), (27.7, V1 - m), (40.3, V1 - m), (30.5, V0 + m), (43, V0 + m)): k.lamp(x, SP + .15, z, .6, .42)
    for name, q in (('galA', A), ('galB', B), ('galC', C), ('galD', D)): a, b_, c_, d_ = q.bounds; k.rooms.append(dict(name=name, x0=a, z0=b_, x1=c_, z1=d_, h=SP + r, y=UN))
    k.rooms += [dict(name='stair', x0=U0, x1=hx, z0=za, z1=zb, h=-.45, y=UN), dict(name='way', x0=33.3, x1=34.7, z0=50, z1=60, h=-.6, y=UN)]
    [board(k, 'z', V0, 1, x, UN + .55, 1.3, .9) for x in (25, 38.4, 44)]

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

def ruins(k):
    """the small rooms south of the hall: walls worn down to the knee, floors of black, white and green tile"""
    k.zone = 'ruin'; k.d = 7.; Y = .0; X0, X1, Z0, Z1 = 18.0, 66.0, 57.0, 84.0; rooms = [(19.4, 61.6, 27.4, 67.4), (28.6, 61.6, 36.2, 67.4), (37.4, 61.6, 45.0, 67.4), (19.4, 68.8, 24.4, 77.6), (25.8, 69.4, 41.2, 77.0), (42.6, 68.8, 48.8, 77.6), (47.2, 59.4, 56.0, 67.4), (50.4, 69.0, 57.6, 79.0)]; eye = [q for q in k.eyes]
    ins = unary_union([box(*q) for q in rooms]); hole = unary_union([k.opening] + [box(x - e, z - e, x + e, z + e) for x, z, e in eye]); near = unary_union([box(x - e - .16, z - e - .16, x + e + .16, z + e + .16) for x, z, e in eye]); G = box(X0, Z0, X1, Z1).difference(unary_union([ins, hole])); soil(k, lambda: [k.floor(g, 0, 'e_soil', d=3) for g in split_(G, 30)]); r = np.random.default_rng(33)
    for i, (a, b, c, d) in enumerate(rooms):
        q = box(a, b, c, d); w = .55; mid = q.buffer(-1.15, join_style=2); ln = mid.buffer(.10, join_style=2); k.floor(q.difference(unary_union([ln, hole])), 0, 'z_badi' if i % 3 != 2 else 'f_bejmat', (a, b, 1, 0), 7); k.floor(ln.difference(unary_union([mid, hole])), 0, 'z_line', (a, b, 1, 0), 7); k.floor(mid.difference(hole), 0, 'z_small' if i % 2 else 'z_badi', (a, b, 1, 0), 7)
        for ax, p, u0, u1 in (('x', a - w, b - w, d + w), ('x', c, b - w, d + w), ('z', b - w, a, c), ('z', d, a, c)):   # what is left of the walls; a gap where the door was
            m = (u0 + u1) / 2 + (r.random() - .5) * 2.4; h = .35 + 1.5 * r.random() ** 2
            for s0, s1 in ((u0, m - .65), (m + .65, u1)):
                if s1 - s0 < .4: continue
                R = box(p, s0, p + w, s1) if ax == 'x' else box(s0, p, s1, p + w)
                if R.intersects(unary_union([k.opening.buffer(.25), near, ins.buffer(-.02)])) or R.intersects(k.stumps): continue
                k.stumps = unary_union([k.stumps, R]); k.wall(ax, p, p + w, s0, s1, h, amp=min(.35, h * .35), layer='e_brick' if r.random() < .4 else 'e_pise')
    k.wall('z', 84, 85.6, 18, 68, 6.2, amp=.7); k.wall('x', 66, 67.6, 57, 84, 6.8, amp=.7); k.wall('x', 16.6, 18, 65, 84, 5.4, amp=.6); k.floor(box(22.55, 55, 24.45, 57), 0, 'f_pave'); k.floor(box(38.9, 55, 41.1, 57), 0, 'f_pave')

def outside(k):
    """bare ground round the walls, and the roofs of what is not shown"""
    k.zone = 'roof'; k.d = 1.2; used = unary_union([box(-72, -57, 69.5, 57), box(-9.4, -72.4, 9.4, -57), box(42.2, -74, 69.5, -57), box(-17.5, 57, 18, 65), box(16.6, 57, 67.6, 85.6)]); soil(k, lambda: [k.floor(g, 0, 'e_soil', d=1.2) for g in split_(LAND.difference(used), 60)])
    for q in ((-68, -73, -44, -58.6, 5.2), (-40, -72, -13, -59, 4.4), (13, -70, 38, -59, 4.8), (-70, 59, -46, 80, 4.6), (-42, 60, -20, 78, 5.4)): k.tint = ROSE; a, b, c, d, h = q; k.block(a, 0, b, c, h, d, 'e_render', 'xXzZ'); k.floor(box(a, b, c, d), h - .5, 'e_render'); [k.face(ax, p, f, box(u, h - .5, v, h), 'e_render') for ax, p, f, u, v in (('x', a + .01, 1, b, d), ('x', c - .01, -1, b, d), ('z', b + .01, 1, a, c), ('z', d - .01, -1, a, c))]; k.solid(a, c, b, d, -.5, h - .5); k.tint = EARTH
    for t in (['fan', -6.6, -14.4, 13.5], ['date', 50.2, 13.6, 5.2], ['fan', 3.4, 15.0, 4.6], ['date', -2.8, 14.6, 4.0], ['broad', -58, 13.4, 6.6], ['date', -75, 40, 14], ['cyp', -76, -46, 12], ['cyp', -76, -42, 10], ['fan', 73, 60, 15], ['date', 40, 88.5, 12], ['orange', 61.5, 80.5, 3.6]): k.trees.append([*t, 0])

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
    k = Badi(sh, LAY); k.beds = []; k.void = []; k.stumps = Polygon(); m = CW / 2; k.eyes = [(x, V0 + m, .36) for x in EYES['A']] + [(x, V1 - m, .36) for x in EYES['C']] + [(U1 - m, z, .36) for z in EYES['B']] + [(U0 + m, z, .36) for z in EYES['D']] + [(x + a, 64.7 + b, .5) for x in (25.1, 35.3) for a, b in ((2, 6.6), (6.6, 2))] + [(c, V1 + 3.25, .2) for c in (25.0, 37.6)]
    ground(k); walls(k); west(k); north(k); south(k); under(k); shell(k); lights(k); ruins(k); outside(k); pressed(k); from importlib import util; sp = util.spec_from_file_location('bb', os.path.join(os.path.dirname(os.path.abspath(PA.__file__)), 'build.py')); bb = util.module_from_spec(sp); sp.loader.exec_module(bb)
    base = [dict(x0=18, x1=52, z0=57, z1=83, y=UN), dict(x0=33.3, x1=34.7, z0=53.2, z1=57, y=UN), dict(x0=33.3, x1=34.7, z0=49.9, z1=53.2, y=GY)] + [dict(zip(('x0', 'z0', 'x1', 'z1'), g.bounds), y=y) for L, y in ((GARD, GY), (BAS, -.95), ([POOL], -1.35), ([PIT], -1.5)) for g in L]
    bb.write(k, sh, LAY, out, dict(base=base, turn=15.25, outside=['court', 'garden', 'wall', 'front', 'ruin', 'roof'], grid=[-76, -76, .5, 306, 330], deep=-3.6, land=list(LAND.bounds), at=[735.6, -649.4], outline=list(LAND.exterior.coords)))
