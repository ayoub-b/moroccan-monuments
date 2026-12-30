"""The plan of the Bahia as built here. Frame: x along the great court, z towards its south side, origin in its middle, y up; the palace is turned 16.2 degrees from north.
From the map: the outline and the six courts. Everything between them (rooms, doors, heights, which ceiling hangs where) is set by hand after photographs and descriptions; sources/bahia/SOURCES.md says which is which."""
import math, numpy as np
from kit import *
OUT = [(-135.6, 36.3), (-51.4, 37.0), (-51.5, 51.1), (-28.0, 51.3), (-27.8, 24.6), (32.7, 25.0), (32.8, 7.9), (33.2, -19.4), (17.0, -19.4), (17.0, -59.3), (-45.1, -59.3), (-45.1, -21.9), (-50.3, -21.9), (-50.3, -8.6), (-76.9, -8.8), (-111.1, -9.3), (-111.2, 9.0), (-135.5, 9.0)]
G, R, S, Q, A0, WELL = box(-21.85, -11.9, 21.85, 11.9), box(-29.8, -55.5, 6.8, -20.0), box(-90.8, -3.0, -77.5, 10.8), box(-57.8, 7.6, -41.3, 16.3), box(-104.8, -3.8, -99.7, 8.8), box(-46.8, -16.3, -36.4, -8.8)   # the courts on the map: great court, great riad, small riad, small court, entrance court, light well
TOP = 7.2; ROSE = (.80, .56, .43); BLUE_, YELL, WHIT, TEAL = (.075, .25, .62), (.86, .62, .16), (1., .98, .94), (.10, .30, .26)
DADO = [(0, .07, 'z_cobalt'), (.07, .86, 'z_net'), (.86, .91, 'z_cobalt'), (.91, 1.045, 'z_crest')]; DADO2 = [(0, .07, 'z_cobalt'), (.07, 1.06, 'z_net'), (1.06, 1.11, 'z_cobalt'), (1.11, 1.245, 'z_crest')]; DADO4 = [(0, .07, 'z_cobalt'), (.07, .97, 'z_mesh'), (.97, 1.02, 'z_cobalt'), (1.02, 1.155, 'z_crest')]; DADO3 = [(0, .07, 'z_cobalt'), (.07, .94, 'z_lozenge'), (.94, .98, 'z_cobalt'), (.98, 1.095, 'z_merlon')]

class Palace(Kit):
    def __init__(s, sheets, layers): super().__init__(sheets, layers); s.tint = (1, 1, 1); s.T = []; s.open = []; s.rooms = []; s.sky = []; s.pools = []; s.view = []; s.hem = 0
    def push(s, P, N, UV, Q, tri, layer, chart): super().push(P, N, UV, Q, tri, layer, chart); s.T.append(np.broadcast_to(np.float32(s.tint), (len(P), 3)).copy())
    def tinted(s, t): s.tint = t; return s
    # ---- openings. axis: the way one walks through; a..b the thickness of the wall; c its middle along the wall
    def door(s, axis, a, b, c, w, h, kind='horse', y0=0., frame='s_painted', leaves=None, dado=None, zone=None, iron=False, sill='z_strip', glass=False, solid=True, margin=.42):
        shape = {'horse': horse, 'lobe': lambda w, h: lobed(w, h, 27), 'flat': flatarch}[kind](w, h); o = dict(axis=axis, a=a, b=b, c=c, w=w, h=h, y0=y0, shape=shape, kind=kind, frame=frame, m=margin, glass=glass); s.open.append(o); z = zone or s.zone; keep = s.zone; s.zone = z
        P = np.array(shape.exterior.coords)[:-1]; i0 = min(range(len(P)), key=lambda i: (round(P[i][1], 3), P[i][0])); P = np.roll(P, -i0, 0)
        if Polygon(P).exterior.is_ccw is False: P = np.roll(P[::-1], 1, 0)
        # from the foot on the right, over the crown, to the foot on the left
        P = np.vstack([P[1:], P[:1]]); W = lambda q, t: (t, y0 + q[1], c + q[0]) if axis == 'x' else (c + q[0], y0 + q[1], t)
        cut = [0]; d = np.diff(P, axis=0); an = np.arctan2(d[:, 1], d[:, 0])
        for i in range(1, len(d)):
            if abs((an[i] - an[i - 1] + math.pi) % TAU - math.pi) > .42: cut.append(i)
        cut.append(len(P) - 1); mid = np.array(W((0, h * .5), (a + b) / 2))
        for i, j in zip(cut[:-1], cut[1:]):
            q = P[i:j + 1]; rows = np.array([[W(p, a), W(p, b)] for p in q]); n = np.cross(rows[1, 0] - rows[0, 0], rows[0, 1] - rows[0, 0]); s.strip(rows, 'p_tadelakt' if kind != 'flat' or (leaves is None and sill) else 'w_cedar', soft=len(q) > 2, flip=np.dot(n, mid - rows[0, 0]) < 0)
        if y0 > 0: r = box(c - w / 2, a, c + w / 2, b); s.floor(r if axis == 'z' else affinity.affine_transform(r, [0, 1, 1, 0, 0, 0]), y0, 'z_strip')
        elif sill: r = box(c - w / 2, a, c + w / 2, b); s.floor(r if axis == 'z' else affinity.affine_transform(r, [0, 1, 1, 0, 0, 0]), 0, 'f_bejmat')
        if leaves: s.leaves(o, *leaves)
        if iron: s.iron(o)
        s.zone = keep; return o
    def leaves(s, o, side, ang=100, layer='c_door', h=None, tint=(1, 1, 1)):
        """a pair of doors hung at the side 'a' or 'b', standing open by so many degrees"""
        t = o[side]; out = -1 if side == 'a' else 1; w = o['w'] / 2; hh = h or (o['h'] if o['kind'] == 'flat' else o['h'] + .12); th = .055; an = math.radians(ang)
        for g in (-1, 1):
            along = np.array([-g * math.cos(an), 0, out * math.sin(an)]); H = np.array([o['c'] + g * (w + (.05 if o['kind'] != 'flat' else -.02)), o['y0'] + .015, t + out * .035]); s.leaf(H, along, w - .01, hh - .03, th, o['axis'], layer, tint)
            if o['kind'] != 'flat':   # the carved block in which the post of the leaf turns
                y, c_, t0, t1 = o['y0'] + hh, H[0], *sorted((t, t + out * .20)); keep = s.tint; s.tint = (.8, .74, .7); [s.block(*((t0, a_, c_ - q_, t1 - k_, b_, c_ + q_) if o['axis'] == 'x' and out > 0 else (t0 + k_, a_, c_ - q_, t1, b_, c_ + q_) if o['axis'] == 'x' else (c_ - q_, a_, t0, c_ + q_, b_, t1 - k_) if out > 0 else (c_ - q_, a_, t0 + k_, c_ + q_, b_, t1)), 'c_cornice' if q_ > .12 else 'w_cedar', 'xXzZyY', 12) for a_, b_, q_, k_ in ((y - .005, y + .07, .09, .04), (y + .07, y + .20, .13, 0.), (y + .20, y + .25, .15, 0.))]; s.tint = keep
    def leaf(s, H, al, w, h, th, axis, layer, tint=(1, 1, 1)):
        m = (lambda v: np.array([v[2], v[1], v[0]])) if axis == 'x' else (lambda v: np.array(v)); U = m(al); O = m(H); V = np.array([0, 1., 0]); keep = s.tint; b = .085; n = 3 if h > 2.6 else 2; n = max(2, round(h / (w - 2 * b) / 1.55)) if layer == 'c_bouquet' else n; inner = [box(b, b + (h - b) * i / n, w - b, (h - b) * (i + 1) / n) for i in range(n)]; frame = box(0, 0, w, h).difference(unary_union(inner))
        for sg in (1, -1):
            u = U * sg; N = np.cross(u, V); o = O + N * th / 2 + (0 if sg > 0 else U * w); F = frame if sg > 0 else affinity.scale(frame, -1, 1, origin=(w / 2, 0)); s.tint = tuple(np.array(tint) * 1.0); s.flat(F, o, u, V, 'w_cedar' if layer != 'w_paint' else 'w_paint', (0, 0, 1, 0), 10)
            for q in inner: x0, y0, x1, y1 = q.bounds; s.flat(q.buffer(.03, join_style=2), o - N * .016, u, V, layer, s.fit(q, layer), 10)
        if layer == 'c_door' and h > 2.4:   # two bands of brass with round nails across the great leaves
            s.tint = (1, 1, 1)
            for sg in (1, -1): u = U * sg; N = np.cross(u, V); o = O + N * (th / 2 + .005) + (0 if sg > 0 else U * w); [s.flat(box(.012, y - .055, w - .012, y + .055), o, u, V, 'm_studs', (0, y - .055, .92, 0), 16) for y in (b * .5 + .02 + .055, h * (2 / 3 if n == 3 else .5) + .02)]
        s.tint = tint; s.bar(O + V * h, O + U * w + V * h, th, .02, 'w_paint' if layer == 'w_paint' else 'w_cedar', faces='t', d=4); [s.bar(O + U * x, O + U * x + V * h, th, .004, 'w_paint' if layer == 'w_paint' else 'w_cedar', up=U * g, faces='t', d=4) for x, g in ((0, -1), (w, 1))]; s.tint = keep
        e = O + U * w; c = (O + e) / 2; hx, hz = abs(e[0] - O[0]) / 2 + .03, abs(e[2] - O[2]) / 2 + .03
        if min(hx, hz) < .25: s.solid(c[0] - hx, c[0] + hx, c[2] - hz, c[2] + hz, O[1] - .02, O[1] + h)
    def fit(s, q, layer):
        """a bouquet fills its panel, a net of stars is cut to whole stars"""
        x0, y0, x1, y1 = q.bounds; h = s.sheets[layer]; w, v = x1 - x0, y1 - y0; n, m = (1, 1) if layer == 'c_bouquet' else (max(1, round(w / h['w'])), max(1, round(v / h['h']))); return (x0, y0, np.array((w / n / h['w'], v / m / h['h'])), 0)
    def iron(s, o):
        t = (o['a'] + o['b']) / 2; w, h, y0, c = o['w'], o['h'], o['y0'], o['c']; U = (0, 0, 1) if o['axis'] == 'x' else (1, 0, 0); k = w / max(1, round(w / .30)) / .17
        for sg in (1, -1): u = np.array(U) * sg; p = np.array((t, y0, c) if o['axis'] == 'x' else (c, y0, t), float); s.flat(o['shape'], p, u, (0, 1, 0), 'g_iron', (-w / 2, 0, k, 0), 8)
        p0, p1 = (c - w / 2, c + w / 2); s.solid(*((t - .03, t + .03, p0, p1) if o['axis'] == 'x' else (p0, p1, t - .03, t + .03)), y0, y0 + h)
    # ---- the face of a wall, seen from its side `face`
    def wall(s, axis, p, face, s0, s1, H, bands=(), top=(), plain='p_tadelakt', tint=(1, 1, 1), y0=0., frames=True, d=None):
        sg = -face if axis == 'x' else face; X = lambda v: sg * v; a, b = sorted((X(s0), X(s1))); U = (0, 0, sg) if axis == 'x' else (sg, 0, 0); O = (p, 0, 0) if axis == 'x' else (0, 0, p); reg = box(a, y0, b, H); al = []; doors = []; mid = (a + b) / 2
        for o in s.open:
            if o['axis'] != axis or not (min(abs(o['a'] - p), abs(o['b'] - p)) < .02) or not (min(s0, s1) - .01 < o['c'] < max(s0, s1) + .01): continue
            if (abs(o['b'] - p) < .02) != (face > 0): continue
            cc = X(o['c']); q = affinity.translate(o['shape'], cc, o['y0']); reg = reg.difference(q)
            if frames and o['y0'] < .1: doors.append((q, cc, o))
            if frames and o['frame'] and o['kind'] != 'flat':
                w, t = o['w'] / 2 + o['m'], o['y0'] + o['h'] + o['m'] * .8; sp = max(o['y0'], o['y0'] + o['h'] - o['w'] * .78); R0 = box(cc - w, sp, cc + w, t); al.append((R0, q, cc, o))
        F = lambda poly, layer, uv, off=0., tn=(1, 1, 1): (setattr(s, 'tint', tn), s.flat(poly, np.array(O, float) + np.cross(U, (0, 1, 0)) * off, U, (0, 1, 0), layer, uv, d))
        if frames: keep = d; d = 1; F(reg.buffer(-.004), plain, (0, 0, 1, 0), -.012, tuple(np.array(tint) * .8)); d = keep   # a second skin just behind, so that no joint lets the daylight through
        dt = bands[-1][1] if bands else 0; hw = s.hem if frames and bands else 0; rims = []
        for q, cc, o in doors if hw or any(v[2].get('cedar') for v in doors) else ():   # the band over the tiles climbs round the door
            m = next((R0.bounds for R0, _, c_, _ in al if c_ == cc), None); w = o['w'] / 2 + .02; x0, x1, t = (m[0], m[2], m[3]) if m else (cc - w - o.get('cedar', .06), cc + w + o.get('cedar', .06), o['h'] + o.get('cedar', .06)); inn = box(x0, 0, x1, t); rims.append((inn, box(x0 - hw, 0, x1 + hw, t + hw), o, cc))
        for R0, q, cc, o in al:   # the carved field round an arch: a border of lace along the curve, painted palmettes in the corners, a frame
            ring = q.buffer(.075, join_style=1).difference(q).intersection(R0); fr = R0.difference(R0.buffer(-.07, join_style=2)).difference(q.buffer(.075)); sp = R0.difference(q.buffer(.075)).difference(fr); sh = s.sheets[o['frame']]
            keep = d; d = 26; F(ring, 's_lace', (cc, 0, .8, 0)); F(fr, 's_lace', (cc, 0, .58, 0), .012); d = keep; F(sp, o['frame'], (cc - sh['w'] / 2, R0.bounds[3] - sh['h'] * 3, 1, 0)); reg = reg.difference(R0)
            x0, y_0, x1, y1 = R0.bounds; [s.bar(np.array(O) + np.array(U) * p_[0] + np.array((0, p_[1], 0)), np.array(O) + np.array(U) * q_[0] + np.array((0, q_[1], 0)), .05, .03, 'p_tadelakt', up=np.cross(U, (0, 1, 0)), faces='lrt', d=6) for p_, q_ in (((x0, y_0), (x0, y1)), ((x0, y1), (x1, y1)), ((x1, y1), (x1, y_0)))]
            if o['glass']: s.glazed(axis, p, face, o, t + .02 + hw)
        k = hw / .24; sh = s.sheets['s_hem']
        for inn, out, o, cc in rims:
            x0, _, x1, t = inn.bounds; X0, _, X1, T = out.bounds
            if hw: F(box(X0, dt, x0, t).intersection(reg), 's_hem', (x0, dt, k, 1), .010); F(box(x1, dt, X1, t).intersection(reg), 's_hem', (X1, dt, k, 1), .010); F(box(X0, t, X1, T).intersection(reg), 's_hem', (cc, t, k, 0), .010); reg = reg.difference(out.difference(inn).intersection(box(a, dt, b, H)))
            if o.get('cedar'): c_ = o['cedar']; [s.framed(F, cc, o['w'] / 2 + q0, o['h'] + q0, q1 - q0, l, off) for q0, q1, l, off in ((0, .09, 'c_vine', .05), (.09, .27, 'c_arches', .062), (.27, c_, 'c_vine', .05))]; reg = reg.difference(inn); [s.bar(np.array(O) + np.array(U) * p_[0] + (0, p_[1], 0), np.array(O) + np.array(U) * q_[0] + (0, q_[1], 0), .06, .10, 'w_cedar', up=np.cross(U, (0, 1, 0)), faces='lrt', d=6) for p_, q_ in (((x0, 0), (x0, t)), ((x0, t), (x1, t)), ((x1, t), (x1, 0)))]
        if hw: F(reg.intersection(box(a, dt, b, dt + hw)), 's_hem', (mid, dt, k, 0), .010); low = reg.intersection(box(a, 0, b, dt)); reg = unary_union([low, reg.intersection(box(a, dt + hw, b, H))])
        if hw and len(bands) > 3:   # rosettes stand only on the piers beside a door
            lo, hi = bands[1][:2]; e = .56; W_ = .60; k_ = W_ / e
            for inn, out, o, cc in rims:
                for g in (-1, 1): r = o['w'] / 2 + .03; q = box(*sorted((cc + g * r, cc + g * (r + W_)))[:1], lo, sorted((cc + g * r, cc + g * (r + W_)))[1], hi).intersection(reg); (q.area > .3) and (F(q, 'z_sixteen', (q.bounds[0], (lo + hi) / 2 - W_ / 2, k_, 0)), F(box(*sorted((cc + g * (r + W_), cc + g * (r + W_ + .05)))[:1], lo, sorted((cc + g * (r + W_), cc + g * (r + W_ + .05)))[1], hi).intersection(reg), 'z_cobalt', (sorted((cc + g * (r + W_), cc + g * (r + W_ + .05)))[1], lo, 1, 1))); reg = reg.difference(q.buffer(1e-6)).difference(box(*sorted((cc + g * (r + W_), cc + g * (r + W_ + .05)))[:1], lo, sorted((cc + g * (r + W_), cc + g * (r + W_ + .05)))[1], hi)) if q.area > .3 else reg
        for lo, hi, layer in bands: sh = s.sheets[layer]; n = max(1, round((hi - lo) / sh['h'])); k = (hi - lo) / n / sh['h']; F(reg.intersection(box(a, lo, b, hi)), layer, (mid - sh['w'] * k * .5, lo, k, 0)); 
        if bands: reg = reg.intersection(box(a, bands[-1][1], b, H))
        for lo, hi, layer in top: sh = s.sheets[layer]; n = max(1, round((hi - lo) / sh['h'])); k = (hi - lo) / n / sh['h']; F(reg.intersection(box(a, lo, b, hi)), layer, (mid - sh['w'] * k * .5, lo, k, 0), .0); reg = reg.difference(box(a, lo, b, hi))
        F(reg, plain, (0, 0, 1, 0), 0, tint); s.tint = (1, 1, 1)
    def framed(s, F, cc, w, h, e, layer, off):
        """a painted band round three sides of an opening, mitred, its drawing upright all the way round"""
        sh = s.sheets[layer]; k = e / sh['h']; F(Polygon([(cc - w, h), (cc + w, h), (cc + w + e, h + e), (cc - w - e, h + e)]), layer, (cc, h, k, 0), off); F(Polygon([(cc - w, 0), (cc - w, h), (cc - w - e, h + e), (cc - w - e, 0)]), layer, (cc - w - e, 0, k, 1), off); F(Polygon([(cc + w, 0), (cc + w + e, 0), (cc + w + e, h + e), (cc + w, h)]), layer, (cc + w + e, 0, k, 1), off)
    def glazed(s, axis, p, face, o, y):
        """three small windows of coloured glass over a door"""
        U = np.array((0, 0, -face) if axis == 'x' else (face, 0, 0), float); N = np.cross(U, (0, 1, 0)); O = np.array((p, y, o['c']) if axis == 'x' else (o['c'], y, p), float); arch = lambda e: Polygon([(-.20 - e, -e), (.20 + e, -e), (.20 + e, .42)] + [((.20 + e) * math.cos(v), .42 + (.24 + e) * math.sin(v)) for v in np.linspace(.12, math.pi - .12, 15)] + [(-.20 - e, .42)]); L = [affinity.translate(arch(0), i * .62, .10) for i in (-1, 0, 1)]; B = box(-.98, -.02, .98, .90)
        s.flat(B.difference(unary_union([q.buffer(.045, join_style=2) for q in L])), O + N * .030, U, (0, 1, 0), 's_sebka', (0, 0, .62, 0)); [s.flat(q.buffer(.045, join_style=2).difference(q), O + N * .040, U, (0, 1, 0), 'p_tadelakt') for q in L]
        for i, q in zip((-1, 0, 1), L): s.flat(q.buffer(.01), O + N * .024, U, (0, 1, 0), 'm_glass', (i * .62 - .15, .12, .62, 0))
        c = np.array(B.exterior.coords); [s.bar(O + U * a[0] + (0, a[1], 0) + N * .015, O + U * b[0] + (0, b[1], 0) + N * .015, .03, .012, 'p_tadelakt', up=N, faces='lrt', d=5) for a, b in zip(c[:-1], c[1:])]; s.glass.append([axis, p, face, o['a'], o['b'], o['c'], y])
    # ---- a room
    def room(s, name, x0, x1, z0, z1, h, floor='f_lozenge', bands=DADO, frieze=True, ceil='beams', d=None, border=True, lamps=None, k=1., fuv=1., nook=False, hem=.22):
        s.zone = name; s.hem = hem; top = []; big = h > 5; c = 1. if big else .74
        y = h - .72 * c
        if frieze: F_ = .60 * (1 if big else .75); top = [(y - .13, y, 's_band'), (y - .13 - F_, y - .13, 's_nook' if nook else 's_frieze'), (y - .26 - F_, y - .13 - F_, 's_band')] + ([(y - .52 - F_, y - .26 - F_, 's_strap')] if big else []); s.cornice(x0, x1, z0, z1, h, c)
        for a in ((('x', x0, 1, z0, z1)), ('x', x1, -1, z0, z1), ('z', z0, 1, x0, x1), ('z', z1, -1, x0, x1)): s.wall(*a, h, bands, top, d=d)
        F = box(x0, z0, x1, z1); sh = s.sheets[floor]; cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        if border: e = .30; I = F.buffer(-e, join_style=2); s.floor(I, 0, floor, (cx, -cz, fuv, 0), d); s.ring(x0, z0, x1, z1, e, 0, 'z_strip', 5)
        else: s.floor(F, 0, floor, (cx, -cz, fuv, 0), d)
        s.rooms.append(dict(name=name, x0=x0, x1=x1, z0=z0, z1=z1, h=h)); getattr(s, 'ceil_' + ceil)(x0, x1, z0, z1, h)
        for x, z, y in lamps if lamps is not None else [(cx, cz, h - 2.2 if h > 4 else h - 1.2)]: s.lantern(x, y, z, h + {'mansard': 1.95, 'star': 1.0}.get(ceil, 0))
    def ring(s, x0, z0, x1, z1, e, y, layer, n=1):
        """a border of width e along the inner edge of a rectangle, laid along each side"""
        sh = s.sheets[layer]; k = e / n / sh['h']
        for P, U, V, L in (((x0, y, z1), (1, 0, 0), (0, 0, -1), x1 - x0), ((x1, y, z1), (0, 0, -1), (-1, 0, 0), z1 - z0), ((x1, y, z0), (-1, 0, 0), (0, 0, 1), x1 - x0), ((x0, y, z0), (0, 0, 1), (1, 0, 0), z1 - z0)): s.flat(Polygon([(0, 0), (L, 0), (L - e, e), (e, e)]), P, U, V, layer, (0, 0, k, 0))
    # ---- ceilings
    def ceil_beams(s, x0, x1, z0, z1, h, step=.44, up=.24, L_='c_beam', edge='c_cornice'):
        lx = x1 - x0 < z1 - z0; a0, a1, b0, b1 = (z0, z1, x0, x1) if lx else (x0, x1, z0, z1); n = max(2, round((a1 - a0) / step)); st = (a1 - a0) / n; sh = s.sheets[L_]; face = .155; wb = .155; W = lambda a, b, y: (b, y, a) if lx else (a, y, b)
        for i in range(n):   # the board between two beams, then the beam
            c = a0 + (i + .5) * st; u, v = ((1, 0, 0), (0, 0, 1)) if lx else ((0, 0, 1), (1, 0, 0)); N = np.cross(u, v)
            if N[1] > 0: v = tuple(-np.array(v))
            o = np.array(W(c, b0, h + up), float); w = st - wb; s.flat(box(0, -w / 2, b1 - b0, w / 2), o, u, v, L_, (0, -sh['h'] + .5 * (sh['h'] - face) * 1 - (0), 1, 0))
            for g in ([-1] if i else [-1]) + ([1] if i == n - 1 else []): e = c + g * st / 2; e = min(max(e, a0 + wb * .5), a1 - wb * .5) if 0 < i < n else e; s.bar(W(e, b0, h + up / 2), W(e, b1, h + up / 2), wb, up, L_, faces='lbr', uv=(1, 0))
        for f in 'xXzZ': (lambda O, U, L: s.flat(box(0, 0, L, up), O, U, (0, 1, 0), L_, (0, 0, 1, 0)))(*{'x': ((x0, h, z1), (0, 0, -1), z1 - z0), 'X': ((x1, h, z0), (0, 0, 1), z1 - z0), 'z': ((x0, h, z0), (1, 0, 0), x1 - x0), 'Z': ((x1, h, z1), (-1, 0, 0), x1 - x0)}[f])   # the wall goes on behind the beams up to the boards
        for g, z in ((1, b0), (-1, b1)): s.bar(W(a0, z + g * .08, h + .02), W(a1, z + g * .08, h + .02), .16, .10, edge, faces='lbr', uv=(.6, 0))
    def ceil_plain(s, x0, x1, z0, z1, h): s.ceil_beams(x0, x1, z0, z1, h, .52, .18, 'w_cedar', 'w_cedar')
    def ceil_coffer(s, x0, x1, z0, z1, h, k=1.10, up=.16):
        n, m = max(1, round((x1 - x0) / k)), max(1, round((z1 - z0) / k)); a, b = (x1 - x0) / n, (z1 - z0) / m; w = .15
        for i in range(n):
            for j in range(m): layer = ('c_floral' if (i + 2 * j) % 5 else 'c_floral2') if (i + j) % 2 else 'c_coffer'; r_ = np.random.default_rng(i * 31 + j * 7 + 5); keep = s.tint; s.tint = tuple(np.exp(.09 * r_.normal() + .035 * r_.normal(size=3))); sh = s.sheets[layer]; q = box(x0 + i * a + w / 2, z0 + j * b + w / 2, x0 + (i + 1) * a - w / 2, z0 + (j + 1) * b - w / 2); s.flat(affinity.translate(q, 0, 0), (0, h + up, 0), (1, 0, 0), (0, 0, 1), layer, (x0 + i * a + w / 2, z0 + j * b + w / 2, np.array(((a - w) / sh['w'], (b - w) / sh['h'])), 0)); s.tint = keep
        for i in range(n + 1): x = x0 + i * a; s.bar((x, h + up / 2, z0), (x, h + up / 2, z1), w, up, 'c_cornice', faces='lbr', uv=(.55, 0))
        for j in range(m + 1): z = z0 + j * b; s.bar((x0, h + up / 2 + .012, z), (x1, h + up / 2 + .012, z), w, up - .02, 'c_cornice', faces='lbr', uv=(.55, 0))
    def ceil_star(s, x0, x1, z0, z1, h):
        """an octagon in a square: a cornice of painted cells, then eight leaning boards that together make one great star of stars; at the long ends beams"""
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; r = min(x1 - x0, z1 - z0) / 2; L = [(x0, x1, z0, cz - r), (x0, x1, cz + r, z1)] if z1 - z0 > x1 - x0 else [(x0, cx - r, z0, z1), (cx + r, x1, z0, z1)]
        for q in L:
            if (q[1] - q[0]) * (q[3] - q[2]) > .3: s.ceil_beams(*q, h)
        for g in (-1, 1):   # a painted girder where the star ends and the beams begin
            if r * 2 < max(x1 - x0, z1 - z0) - .3: s.bar(*(((x0, h - .05, cz + g * r), (x1, h - .05, cz + g * r)) if z1 - z0 > x1 - x0 else ((cx + g * r, h - .05, z0), (cx + g * r, h - .05, z1))), .24, .26, 'c_cornice', faces='lbr', uv=(1, 0))
        ap = r - .30; oc = lambda q: [(cx + q / math.cos(math.pi / 8) * math.cos(t), cz + q / math.cos(math.pi / 8) * math.sin(t)) for t in (math.pi / 8 + i * math.pi / 4 for i in range(8))]; s.ceiling(box(cx - r, cz - r, cx + r, cz + r).difference(Polygon(oc(ap))), h, 'c_coffer', (cx - r, cz - r, 2 * r / 3 / .8, 0)); sh = s.sheets['c_octo']
        prof = [(ap, 0, 'c_vine'), (ap, .20, 'cells'), (ap - .30, .62, 'c_cornice'), (ap - .30, .80, 'c_octo'), (0, 1.22, None)]
        for (r0, h0, l), (r1, h1, _) in zip(prof[:-1], prof[1:]):
            if l == 'cells': s.cells_(cx, cz, h + h0, h + h1, r0, r1, oc); continue
            A, B = oc(r0), oc(r1); sl = math.hypot(r1 - r0, h1 - h0); q = s.sheets[l]
            for i in range(8):
                j = (i + 1) % 8; p, e, u, v = [np.array((t[0], 0, t[1])) for t in (A[i], A[j], B[i], B[j])]; p[1] = e[1] = h + h0; u[1] = v[1] = h + h1; U = e - p; W0 = np.linalg.norm(U); U /= W0; m0, m1 = (p + e) / 2, (u + v) / 2; V = (m1 - m0) / sl; W1 = np.linalg.norm(v - u)
                if np.dot(np.cross(U, V), np.array((cx, h - 2, cz)) - m0) < 0: U = -U
                k = np.array((r0 / 2.5, sl / q['h'])) if l == 'c_octo' else np.array((W0 / max(1, round(W0 / q['w'])) / q['w'], sl / q['h'])); s.flat(Polygon([(-W0 / 2, 0), (W0 / 2, 0), (W1 / 2 + 1e-4, sl), (-W1 / 2 - 1e-4, sl)]), m0, U, V, l, (-q['w'] * k[0] / 2 if l == 'c_octo' else -W0 / 2, 0, k, 0), 16 if l == 'c_octo' else None)
        t = .16; s.lathe(cx, h + 1.02, cz, [(.001, 0), (.05, .02), (.09, .07), (.10, .12), (.06, .17), (.12, .20)], 'w_cedar', 10, 8)
    def cells_(s, cx, cz, y0, y1, r0, r1, oc, tiers=3):
        """rows of small hollow cells, each row standing out over the one below, half a cell aside"""
        q = s.sheets['c_muq']; keep = s.tint; H = (y1 - y0) / tiers; C = np.array((cx, 0, cz))
        for j in range(tiers):
            a, b = r0 + (r1 - r0) * j / tiers, r0 + (r1 - r0) * (j + 1) / tiers; A, B = oc(a), oc(b)
            for i in range(8):
                p, e = (np.array((v[0], 0, v[1])) for v in (A[i], A[(i + 1) % 8])); u, v = (np.array((v[0], 0, v[1])) for v in (B[i], B[(i + 1) % 8])); W = np.linalg.norm(e - p); n = max(3, round(W / .155)); M = 6; rows = []
                for k in range(n * M + 1):
                    t = k / (n * M); f = (t * n + .5 * (j % 2)) % 1; x = 2 * f - 1; col = []
                    for m, y in enumerate((0, .30, .62, .86, 1.)): hol = math.sqrt(max(0, 1 - x * x)) * max(0, 1 - y ** 2.2); g = min(1, y * 1.0) ** 1.6 * (1 - .75 * math.sqrt(max(0, 1 - x * x)) * (y < 1)); base = p + (e - p) * t; top = u + (v - u) * t; col.append(base + (top - base) * g + (0, y0 + (j + y) * H, 0))
                    rows.append(col)
                R = np.array(rows); nn = np.cross(R[1, 0] - R[0, 0], R[0, 1] - R[0, 0]); s.strip(R, 'c_muq', (H / (q['h'] / 3), 0), soft=True, flip=np.dot(nn, C - p) < 0, d=20)
        s.tint = keep
    def shaft(s, p, cx, cz, y1, r):
        """a skylight: eight carved sides up through the roof, crossed by thin bars"""
        C = np.array(p.exterior.coords); yt = TOP + .55; O = np.array([cx, 0, cz]); d = s.tint
        for i in range(8): p0, p1 = np.array([C[i][0], 0, C[i][1]]), np.array([C[i + 1][0], 0, C[i + 1][1]]); U = p1 - p0; L = np.linalg.norm(U); U /= L; N = np.cross(U, (0, 1, 0)); o = p0; (np.dot(N, O - p0) < 0) and (o := p1, U := -U); s.flat(box(0, y1, L, y1 + .20), o, U, (0, 1, 0), 'c_vine', (0, y1, np.array((.20 / s.sheets['c_vine']['h'],) * 2), 0), 14); s.flat(box(0, y1 + .20, L, yt), o, U, (0, 1, 0), 'c_arches', (0, y1 + .20, np.array((L / 2 / s.sheets['c_arches']['w'], (yt - y1 - .20) / max(1, round((yt - y1 - .2) / s.sheets['c_arches']['h'] / .7)) / s.sheets['c_arches']['h'])), 0), 14)
        s.sky.append(p); [s.bar((cx + a * r, yt - .05, cz + b * r), (cx - a * r, yt - .05, cz - b * r), .025, .035, 'w_paint', d=4) for a, b in ((1, 0), (0, 1), (.7, .7), (.7, -.7))]; s.ceiling(p, yt - .10, 'w_lattice', (cx, cz, 1.5, 0), 6)
    def ceil_vault(s, x0, x1, z0, z1, h):
        lx = x1 - x0 > z1 - z0; n = 16; a0, a1, b0, b1 = (x0, x1, z0, z1) if lx else (z0, z1, x0, x1); r = (b1 - b0) / 2; c = (b0 + b1) / 2; arc = [(c + r * math.cos(t), h + r * .72 * math.sin(t)) for t in np.linspace(0, math.pi, n + 1)]; m = max(2, round((a1 - a0) / 1.2)); rows = np.array([[(a, y, b) if lx else (b, y, a) for b, y in arc] for a in np.linspace(a0, a1, m + 1)]); s.strip(rows, 'p_tadelakt', soft=True, flip=lx)
        for a, f in ((a0, 1), (a1, -1)): po = Polygon([(b, y) for b, y in arc]); U = np.array((0, 0, -f) if lx else (f, 0, 0), float); s.flat(affinity.scale(po, (-f if lx else f), 1, origin=(0, 0)), (a, 0, 0) if lx else (0, 0, a), U, (0, 1, 0), 'p_tadelakt')
    def ceil_mansard(s, x0, x1, z0, z1, h, run=2.35, rise=2.0, lights=(-.30, 0, .30)):
        """the council chamber: four slopes of red cedar in lobed panels, to a flat spine with three skylights"""
        a0, a1, b0, b1 = x0 + run, x1 - run, z0 + run, z1 - run; y1 = h + rise; sl = math.hypot(run, rise); cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; e = .24; q = s.sheets['c_cart']; ky = (sl - 2 * e) / q['h']
        for m0, U, V, w0, w1 in (((cx, h, z1), (1, 0, 0), (0, rise, -run), x1 - x0, a1 - a0), ((cx, h, z0), (-1, 0, 0), (0, rise, run), x1 - x0, a1 - a0), ((x1, h, cz), (0, 0, -1), (-run, rise, 0), z1 - z0, b1 - b0), ((x0, h, cz), (0, 0, 1), (run, rise, 0), z1 - z0, b1 - b0)):
            V = np.array(V, float) / sl; U = -np.array(U, float); f = lambda t: w0 / 2 + (w1 - w0) / 2 * t / sl; n = round(w0 / 1.42); n += 1 - n % 2; kx = w0 / n / q['w']; s.flat(Polygon([(-f(e), e), (f(e), e), (f(sl - e), sl - e), (-f(sl - e), sl - e)]), m0, U, V, 'c_cart', (-w0 / 2, e, np.array((kx, ky)), 0), 14)
            for t0, t1, l in ((0, e, 'c_vine'), (sl - e, sl, 'c_vine')): s.flat(Polygon([(-f(t0), t0), (f(t0), t0), (f(t1), t1), (-f(t1), t1)]), m0, U, V, l, (0, t0, e / .22, 0))
        F = box(a0, b0, a1, b1); r = .62; H = [Polygon([(cx + g * (x1 - x0) + r / math.cos(math.pi / 8) * math.cos(t), cz + r / math.cos(math.pi / 8) * math.sin(t)) for t in (math.pi / 8 + i * math.pi / 4 for i in range(8))]) for g in lights]; s.ceiling(F.difference(unary_union(H)), y1, 'c_coffer', (cx - (b1 - b0) / 8, cz, (b1 - b0) / 4 / .8, 0))
        for g, p in zip(lights, H): s.shaft(p, cx + g * (x1 - x0), cz, y1, r)
        for (xa, za), (xb, zb) in (((x0, z0), (a0, b0)), ((x1, z0), (a1, b0)), ((x0, z1), (a0, b1)), ((x1, z1), (a1, b1))): s.bar((xa, h - .02, za), (xb, y1 - .02, zb), .20, .07, 'c_vine', faces='lbr', uv=(.9, 0))
    def cornice(s, x0, x1, z0, z1, h, k=1.):
        """painted cedar under the ceiling, in registers that step out over the room: the lowest close to the wall"""
        y = h - .72 * k; at = .05
        for l, up in (('c_vine', .16 * k), ('c_arches', .36 * k), ('c_cornice', .20 * k)):
            q = s.sheets[l]; a, b, c, d = x0 + at, x1 - at, z0 + at, z1 - at; ku = up / q['h']
            for P, U, L in (((a, y, d), (0, 0, -1), d - c), ((b, y, c), (0, 0, 1), d - c), ((a, y, c), (1, 0, 0), b - a), ((b, y, d), (-1, 0, 0), b - a)): n = max(1, round(L / q['w'] / ku)); s.flat(box(-.002, 0, L + .002, up + .002), P, U, (0, 1, 0), l, (0, 0, np.array((L / n / q['w'], ku)), 0))
            o = at - (.055 if at < .06 else .10 if l == 'c_arches' else .11); s.ceiling(box(x0 + max(o, 0) - .01, z0 + max(o, 0) - .01, x1 - max(o, 0) + .01, z1 - max(o, 0) + .01).difference(box(a, c, b, d)), y, 'w_cedar', d=6); y += up; at += .10
        s.ceiling(box(x0 + at - .10, z0 + at - .10, x1 - at + .10, z1 - at + .10).difference(box(x0 + at - .09, z0 + at - .09, x1 - at + .09, z1 - at + .09)), h - .001, 'w_cedar', d=4)
    # ---- small things
    def lantern(s, x, y, z, hang, k=1., glow=1.):
        """a brass lantern on a chain, its foot at y"""
        keep = s.tint; s.tint = (1, 1, 1); P = [(.02, 0), (.05, .03), (.10, .06), (.155, .10)]; s.lathe(x, y, z, [(r * k, h * k) for r, h in P], 'm_brass', 8, 6); s.lathe(x, y + .10 * k, z, [(.150 * k, 0), (.165 * k, .02 * k), (.165 * k, .33 * k), (.150 * k, .35 * k)], 'm_lamp', 8, 6); s.lathe(x, y + .45 * k, z, [(.175 * k, 0), (.17 * k, .03 * k), (.12 * k, .11 * k), (.075 * k, .15 * k), (.06 * k, .22 * k), (.02 * k, .28 * k)], 'm_brass', 8, 6)
        for i in range(8): t = (i + .0) * TAU / 8; c, q = math.cos(t) * .170 * k, math.sin(t) * .170 * k; s.bar((x + c, y + .10 * k, z + q), (x + c, y + .46 * k, z + q), .014 * k, .014 * k, 'm_brass', up=(math.cos(t), 0, math.sin(t)), faces='lrt', d=3)
        if hang > y + .8: s.bar((x, y + .72 * k, z), (x, hang, z), .012, .012, 'm_brass', up=(1, 0, 0), faces='lbrt', d=2)
        s.lamps.append((x, y + .28 * k, z, k * k * glow)); s.tint = keep
    def column(s, x, z, y1, r=.095, tint=WHIT, cap=True, y0=0., layer='w_paint', n=14, d=8):
        s.tint = tint; h = y1 - y0; s.lathe(x, y0, z, [(r * 1.75, 0), (r * 1.75, .07), (r * 1.35, .10), (r * 1.45, .14), (r * 1.1, .19), (r, .24), (r * .97, h * .55), (r * .90, h - .42), (r * 1.12, h - .40), (r * 1.12, h - .36), (r * .95, h - .34), (r * 1.25, h - .20), (r * 1.75, h - .08)], layer, n, d); s.block(x - r * 1.75, y1 - .08, z - r * 1.75, x + r * 1.75, y1, z + r * 1.75, layer, 'xXzZy', d); s.solids.append(dict(x=round(x, 3), z=round(z, 3), r=round(r * 1.2, 3), y0=y0 - .2, y=y1)); s.tint = (1, 1, 1)
    def bowl(s, x, z, y, R=.62, h=.42, deep=.10, foot=.16):
        """a marble basin on a foot"""
        s.lathe(x, y, z, [(foot * 1.7, 0), (foot * 1.7, .05), (foot, .10), (foot * .85, h * .45), (foot * 1.2, h * .62), (R * .62, h * .74), (R * .93, h * .90), (R, h), (R * .985, h + .025), (R * .92, h + .02), (R * .80, h - deep * .55), (R * .4, h - deep), (.001, h - deep)], 'f_marble', 32, 16, (.5, 0)); s.pools.append(dict(x=x, z=z, r=round(R * .93, 3), y=round(y + h - .004, 3))); s.solids.append(dict(x=x, z=z, r=round(R * .9, 3), y0=y - .1, y=round(y + h - deep, 3)))
    # ---- a gallery bay, as round the great court: white posts, a blue rail of lattice, yellow arches with lattice in them
    def post(s, x, z, y1, r=.115, foot=.25):
        """a turned and fluted post of white wood on a block of tile"""
        b = r * 1.55; s.block(x - b, 0, z - b, x + b, foot * .62, z + b, 'z_cobalt', 'xXzZ', 10, (0, 0, foot * .62 / .05 / 2, 0)); s.block(x - b, foot * .62, z - b, x + b, foot, z + b, 'z_strip', 'xXzZ', 10, (0, foot * .62, foot * .38 / .06, 0)); s.tint = WHIT; s.block(x - b - .015, foot, z - b - .015, x + b + .015, foot + .035, z + b + .015, 'f_marble', 'xXzZY', 8); y0 = foot + .035; h = y1 - y0; pr = [(r * 1.35, 0), (r * 1.35, .06), (r * 1.1, .10), (r * 1.2, .13), (r * 1.02, .17), (r, .20), (r * .90, h - .46), (r * 1.15, h - .44), (r * 1.15, h - .39), (r * .95, h - .37), (r * 1.2, h - .24), (r * 1.65, h - .10)]
        s.lathe(x, y0, z, pr, 'w_paint', 28, 9, flute=(5, 6, .20)); s.block(x - r * 1.75, y1 - .10, z - r * 1.75, x + r * 1.75, y1, z + r * 1.75, 'w_paint', 'xXzZy', 8); s.solids.append(dict(x=round(x, 3), z=round(z, 3), r=round(b * 1.12, 3), y0=-.2, y=y1)); s.tint = (1, 1, 1)
    def bays(s, axis, p, s0, s1, n, H=2.78):
        """axis: 'z' for a row along x at z = p"""
        L = (s1 - s0) / n; W = (lambda a, y, o=0.: (a, y, p + o)) if axis == 'z' else (lambda a, y, o=0.: (p + o, y, a)); U = np.array((1., 0, 0) if axis == 'z' else (0, 0, 1.)); T = H + .12; y0, y1, y2 = T, T + .44, T + 1.42
        for i in range(1, n): s.post(*(W(s0 + i * L, 0)[k] for k in (0, 2)), H)
        s.tint = WHIT; s.bar(W(s0, T - .06), W(s1, T - .06), .15, .12, 'w_paint'); s.bar(W(s0, y1 + .03), W(s1, y1 + .03), .13, .06, 'w_paint'); s.tint = YELL; s.bar(W(s0, y2 + .06), W(s1, y2 + .06), .17, .12, 'w_paint'); s.tint = (1, 1, 1); kl = L / 8 / .10
        for sg in (1, -1):
            u = U * sg; N = np.cross(u, (0, 1, 0)); s.tint = BLUE_; s.flat(box(s0, y0, s1, y1) if sg > 0 else box(-s1, y0, -s0, y1), np.array(W(0, 0)) + N * .012, u, (0, 1, 0), 'w_lattice', (s0 * sg, y0 + .04, kl, 0), 8)
            for i in range(n):
                a = (s0 + (i + .5) * L) * sg; r = L / 2 - .20; hh = y2 - y1 - .12; at = lambda q: Polygon([(a + (r - q) * math.cos(t) * (1 - .035 * abs(math.sin(t * 9))), y1 + .06 + (hh - q) * math.sin(t) * (1 - .035 * abs(math.sin(t * 9)))) for t in np.linspace(0, math.pi, 55)]); semi = at(.055); rim = at(0); s.tint = BLUE_; s.flat(box(a - L / 2, y1 + .06, a + L / 2, y2).difference(rim), np.array(W(0, 0)) + N * .035, u, (0, 1, 0), 'w_paint', d=8); s.tint = YELL; s.flat(rim.difference(semi), np.array(W(0, 0)) + N * .05, u, (0, 1, 0), 'w_paint', d=8); s.flat(semi, np.array(W(0, 0)) + N * .012, u, (0, 1, 0), 'w_lattice', (a, y1 + .06, kl * .72, 0), 8)
        for i in range(n + 1): s.tint = WHIT; s.block(*(np.array(W(s0 + i * L, y1 + .06)) - (.075, 0, .075)), *(np.array(W(s0 + i * L, y2)) + (.075, 0, .075)), 'w_paint', 'xXzZ', 6)
        s.tint = (1, 1, 1); return y2 + .12
    def slope(s, P, layer='r_tile', d=4):
        """a roof plane: four points, eave first (left to right as seen from outside), then the ridge from right to left"""
        P = [np.array(p, float) for p in P]; P = P if np.cross(P[1] - P[0], P[2] - P[0])[1] > 0 else [P[1], P[0]] + P[2:][::-1]; U = P[1] - P[0]; U /= np.linalg.norm(U); n = np.cross(U, P[2] - P[0]); n /= np.linalg.norm(n); V = np.cross(n, U); s.flat(Polygon([(np.dot(p - P[0], U), np.dot(p - P[0], V)) for p in P]), P[0], U, V, layer, (0, 0, 1, 0), d)
    def eave(s, a, b, y, drop=.10):
        """the round ends of the lowest tiles"""
        a, b = np.array((a[0], y, a[1]), float), np.array((b[0], y, b[1]), float); L = np.linalg.norm(b - a); U = (b - a) / L; n = int(L / .12); po = unary_union([box(0, 0, L, .035)] + [Point((i + .5) * L / n, 0).buffer(.042, 4) for i in range(n)]); s.tint = (1.4, 1.35, 1.2); s.flat(po, a, U, (0, 1, 0), 'r_tile', (0, 0, 1, 0), 4); s.tint = (1, 1, 1)
