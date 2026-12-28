"""Fronts of the mausoleum, its twin pavilion and the mosque, in the same nested-cut form as the tower. Proportions from photographs; plan sizes from the mapped footprints.
The calligraphic bands and plaques are left as plain bands: they need a reader of Arabic, not a guess."""
import json, math, numpy as np, sys; sys.path.insert(0, 'tools')
import bake_facades as T
from bake_facades import Face, mirror, bez, lobed, arch, console, cell_step, U, box, Polygon, Point, LineString, translate, scale, set_precision
from shapely import voronoi_polygons, MultiPoint, STRtree
def groove(cell, s, pw, ph, w=.013):
    """the line half way between neighbouring cells: it splits every rib into two strands"""
    c0 = cell(s); near = [(0, 0)] + [(i * pw, 0) for i in (-1, 1)] + [(i * pw / 2, j * ph) for i in (-1, 1) for j in (-1, 1)] + [(0, 2 * j * ph) for j in (-1, 1)]; pts = []; own = []
    for k, (dx, dy) in enumerate(near):
        b = translate(c0, dx, dy).exterior; n = int(b.length / (.03 * max(s, .5)))
        for i in range(n): pts.append(b.interpolate(i / n, normalized=True)); own.append(k)
    v = voronoi_polygons(MultiPoint(pts)); mine = MultiPoint([p for p, k in zip(pts, own) if k == 0]).buffer(1e-4); t = STRtree(list(v.geoms)); g = list(v.geoms)
    r = U([g[i].buffer(1e-3) for i in t.query(mine) if g[i].intersects(mine)]).buffer(.004).buffer(-.004).simplify(.012); return r.boundary.buffer(w, 1, join_style=2, mitre_limit=2, cap_style=2)
def finish(F, w, h, thru=.7, y0=0, tol=.010, pick=None, ls=.03, back=None):
    """nested regions to flat caps and the walls between them; with pick, also a lighter cut for the distance made of those depths only"""
    D = sorted({round(d, 3) for d, _ in F.cut}); full = box(-w / 2, y0, w / 2, h); R = [set_precision(U([g for e, g in F.cut if e >= d - 1e-6]).intersection(full).buffer(0).simplify(tol), .001) for d in D]
    for i, r in enumerate(R):                             # crumbs would leave pinholes between the levels
        r = U([Polygon(p.exterior, [q for q in p.interiors if Polygon(q).area > 3e-4]) for p in getattr(r, 'geoms', [r]) if p.geom_type == 'Polygon' and p.area > 3e-4]); R[i] = set_precision((r.intersection(R[i - 1]) if i else r).buffer(0), .001)
    P = lambda r: [round(c, 3) for p in list(r.coords)[:-1] for c in p]; polys = lambda g: [[P(p.exterior)] + [P(q) for q in p.interiors] for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 2e-5]
    def out(D, R):
        caps = [polys(a.difference(b).buffer(0)) for a, b in zip([full] + R, R + [Polygon()])]
        if D[-1] >= thru: caps[-1] = []
        return dict(depths=[0] + D, caps=caps, rims=[polys(r) for r in R], cols=F.cols, w=w, h=h)
    o = out(D, R)
    if back: o['back'] = polys(box(-w / 2 + back, 0, w / 2 - back, 8.45).difference(R[-1]).buffer(0))   # the plain inner side of an arcade
    if pick:
        big = lambda g: U([Polygon(p.exterior, [q for q in p.interiors if Polygon(q).area > .012]) for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > .012]); L = [set_precision(big(R[D.index(d)].buffer(-.01, join_style=2).buffer(.01, join_style=2)).simplify(l).buffer(0), .001) for d, l in zip(pick, ls if isinstance(ls, tuple) else (ls,) * len(pick))]
        for i in range(1, len(L)): L[i] = set_precision(L[i].intersection(L[i - 1]).buffer(0), .001)
        o['lo'] = out(list(pick), L); del o['lo']['cols']
    return o
def relief(F, x0, x1, y0, y1, keep, pw=.86, ph=.50, s=.60, d=.05, cell=cell_step, rib=.05, gw=.011):
    """shallow interlace: cells sunk between two-strand ribs"""
    fr = box(x0, y0, x1, y1); out = []; j = 0; y = y0; cx = (x0 + x1) / 2
    while y < y1 + ph:
        n = int((x1 - x0) / pw) + 2
        for i in range(-n, n + 1):
            x = cx + (i + (.5 if j % 2 else 0)) * pw
            if x0 - pw < x < x1 + pw: out.append(translate(cell(s), x, y))
        j += 1; y += ph / 1
    c = U(out).intersection(fr).difference(keep); w = U([g.buffer(rib, join_style=2, mitre_limit=2) for g in getattr(c, 'geoms', [c])]).intersection(fr).difference(keep); G = groove(cell, s, pw, ph, gw); j = 0; y = y0; gs = []
    while y < y1 + ph: gs += [translate(G, cx + (i + (.5 if j % 2 else 0)) * pw, y) for i in range(-n, n + 1)]; j += 1; y += ph
    F.dig(d * .7, U(gs).intersection(fr).difference(keep).difference(w)); F.dig(d, w); F.dig(d * 2.2, c)
from shapely.affinity import rotate
def leaf(L, w): t = np.linspace(0, 1, 5); return Polygon([(L * a, w * math.sin(math.pi * a ** .75)) for a in t] + [(L * a, -w * math.sin(math.pi * a ** .75)) for a in t[-2:0:-1]])
def cell_net(s=1):                                       # the sunk cell of the travertine fronts: pointed head, two square steps, flanks hollowed by the bands of the neighbours, square foot
    r = [(0, .42)] + bez((0, .42), (.095, .32), (.115, .16), 4) + [(.20, .16), (.205, .078), (.312, .066)] + bez((.312, .066), (.178, -.01), (.152, -.17), 4) + [(.072, -.17), (.072, -.262), (0, -.312)]; return scale(mirror(r), s, s, origin=(0, 0))
def bands(F, x0, x1, y0, y1, keep, pw=.81, ph=.48, d=.145):
    """broad flat bands, each an arch over its cell, lying over the feet of the row above: the crossings carry a fine cut where one passes over the other"""
    fr = box(x0, y0, x1, y1); cx = (x0 + x1) / 2; C = cell_net(); arc = translate(scale(C.intersection(box(-1, .10, 1, 1)), 1, 1), 0, 0).buffer(.153, 6).union(box(-.268, -.3, .268, .1)); line = arc.exterior.buffer(.0085); rows = []; y = y1 - .55; j = 0
    while y > y0 - .5: n = int((x1 - x0) / pw) + 2; rows.append([(cx + (i + (.5 if j % 2 else 0)) * pw, y) for i in range(-n, n + 1) if x0 - pw < cx + (i + (.5 if j % 2 else 0)) * pw < x1 + pw]); y -= ph; j += 1
    c = U([translate(C, *p) for r in rows for p in r]).intersection(fr).difference(keep); c = U([g for g in getattr(c, 'geoms', [c]) if g.area > .012]); fat = c.buffer(.016); G = []
    for k, r in enumerate(rows): G.append(U([translate(line, *p) for p in r]).difference(U([translate(arc, *p) for q in rows[k + 1:k + 3] for p in q])).intersection(U([box(x - (.5 if k == 0 else .125), y + (.0 if k == 0 else .47), x + (.5 if k == 0 else .125), y + .7) for x, y in r])))
    g = U(G).intersection(fr).difference(keep.buffer(.02)).difference(fat); g = U([q for q in getattr(g, 'geoms', [g]) if q.area > .0016]); F.dig(.034, g); F.dig(d, c)
def chain(F, x0, x1, y0, y1, w=.12):                     # the linked border round a panel: pointed slots, long and short
    F.dig(.05, box(x0 - w - .03, y0, x1 + w + .03, y1 + w + .03).difference(box(x0 - w - .012, y0, x1 + w + .012, y1 + w + .012))); hexa = lambda l: Polygon([(-l / 2, 0), (-l / 2 + .02, .013), (l / 2 - .02, .013), (l / 2, 0), (l / 2 - .02, -.013), (-l / 2 + .02, -.013)]); out = []
    n = round((x1 - x0) / .81); m = (x1 - x0) / n; k = round((y1 - y0) / .81); q = (y1 - y0) / k
    for i in range(n): out += [translate(hexa(.30), x0 + (i + .5) * m, y1 + w / 2), translate(hexa(.15), x0 + i * m, y1 + w / 2)]
    for i in range(k): out += [translate(rotate(hexa(l), 90, origin=(0, 0)), x, y0 + (i + e) * q) for x in (x0 - w / 2, x1 + w / 2) for l, e in ((.30, .5), (.15, 1.))]
    F.dig(.03, U(out))
def band(F, x0, x1, y, h, m=.405, w=.0135, d=.055):                       # frieze under the merlons: pointed arches whose legs cross and run on, a palmette in each and a bud in every gap; ornament, no lettering
    F.dig(.002, box(x0, y, x1, y + h)); n = round((x1 - x0) / m); m = (x1 - x0) / n; h0, y = h, y + .045; h = h0 - .09
    H = lambda *p: [(a * m, b * h) for a, b in p]; two = lambda g: U([g, scale(g, -1, 1, origin=(0, 0))]); st = lambda p, k=1.: LineString(p).buffer(w * k, 1, cap_style=2, join_style=2, mitre_limit=2)
    unit = [two(st(H((0, 1.0), (.10, .90), (.17, .88), (.22, .76), (.30, .72), (.36, .56), (.42, .50), (.50, .28), (.55, .0)))), two(st(H((.5, .28), (.42, .16), (.40, 0)))), two(st(H((.5, .28), (.585, .52), (.62, .60), (.70, .80), (.70, 1.0)), .8)),
        two(st(H((0, .62), (.085, .42), (0, .22)), .9)), two(translate(rotate(leaf(h * .40, h * .075), 26, origin=(0, 0)), m * .05, h * .10)), two(translate(rotate(leaf(h * .30, h * .06), 62, origin=(0, 0)), m * .16, h * .26)), two(translate(rotate(leaf(h * .24, h * .055), 40, origin=(0, 0)), m * .035, h * .60)), translate(rotate(leaf(h * .26, h * .055), 90, origin=(0, 0)), 0, h * .62), two(st(H((0, .06), (.16, .03), (.26, .10)), .8))]
    bud = [two(st(H((0, .98), (.065, .84), (0, .68)), .8)), box(-w * .7, h * .48, w * .7, h * .70), translate(rotate(leaf(h * .16, h * .045), 90, origin=(0, 0)), 0, h * .76)]; u = U([q.buffer(0) for q in unit]); v = U([translate(q, m / 2, 0) for q in bud]); fr = box(x0, y, x1, y + h)
    F.dig(d, fr.difference(U([translate(g, x0 + (i + .5) * m, y) for i in range(-1, n + 1) for g in (u, v)])))
def plaque(F, cx, y, w=1.7, h=.8): F.dig(.05, box(cx - w / 2, y, cx + w / 2, y + h).difference(box(cx - w / 2 + .1, y + .1, cx + w / 2 - .1, y + h - .1)))
# ---- arcades. Measured at arm's length on a frontal photograph (435 px = 1 m) and on the short front (73 px = 1 m): a smooth pointed envelope with round notches cut into it,
# so that broad flat teeth stand between them; at the foot of each side two rolls, one on the other, whose ends are drawn as one S-shaped spiral; two grooves that follow all of it
YW, TH = 3.45, .66                                        # under side of the wall on its imposts, thickness of an arcade
def arcade(cx, hw, a0, ysp, apex, k, r, s=1., hs=.42):    # hw half width of the envelope, a0 half opening between the imposts, k notches a side besides the crown, s size of the rolls
    path = T.arch_path(hw, ysp, apex, hs, 60); L = LineString(path); xf = path[0][0]; yf = path[0][1]; C = lambda u, v, q: Point(a0 + u * s, YW + v * s).buffer(q * s, 9); two = lambda g: U([g, scale(g, -1, 1, origin=(0, 0))])
    low, up = C(.12, .178, .155), C(.098, .477, .103); fill = U([box(a0 + .012, YW, a0 + .4, YW + .10 * s), box(a0 + .065 * s, YW + .27 * s, a0 + .4, YW + .43 * s)]); t0 = L.project(Point(xf, YW + .87 * s)); N = []
    for i in range(k + 1):
        t = t0 + (L.length - t0) * i / k; q = L.interpolate(t); p, n = L.interpolate(max(0, t - .01)), L.interpolate(min(L.length, t + .01)); dx, dy = n.x - p.x, n.y - p.y; l = math.hypot(dx, dy); N.append(Point(q.x + dy / l * r * .42, q.y - dx / l * r * .42).buffer(r, 5) if i < k else Point(0, apex + r * .42).buffer(r, 5))
    N = two(U(N)); env = U([Polygon(path + [(-x, y) for x, y in path[::-1]]).buffer(0), box(-xf, YW - .05, xf, yf + .01)]); op = U([env.difference(two(U([low, up, fill]))), N]); op = max(getattr(op, 'geoms', [op]), key=lambda g: g.area)
    base = U([env, N, two(U([C(.098, .477, .138), C(.12, .178, .104)]))])
    u = [(.098 + .078 * math.cos(t), .477 + .078 * math.sin(t)) for t in np.radians(np.linspace(255, -20, 26))]; e = .12 - .125 * math.cos(math.radians(50)), .178 + .125 * math.sin(math.radians(50)); u += bez(u[-1], (.172, .36), e, 7) + [(.12 - q * math.cos(t), .178 + q * math.sin(t)) for t, q in zip(np.radians(np.linspace(50, -330, 40)[1:]), np.linspace(.125, .046, 40)[1:])]
    sp = U([LineString([(a0 + x * s, YW + y * s) for x, y in u]).buffer(.0075, 1, cap_style=2), C(.128, .178, .029).difference(C(.128, .178, .016))])
    return dict(cx=cx, a0=a0, op=translate(op, cx, 0), base=translate(base, cx, 0), sp=translate(two(sp), cx, 0))
def pan(F, x0, x1, A, top, cols, ends, border=True, th=TH):   # cols: [x, half width of the group]; ends: how far the passage below the imposts reaches
    fr = box(x0, 0, x1, top); S = lambda o, h: U([a['base'].buffer(o, 5) for a in A] + [box(x0 - 1, -1, x1 + 1, YW + h)])
    if border: chain(F, x0, x1, 3.2, top)
    F.dig(.02, box(x0, 3.2 if border else 0, x1, top)); bands(F, x0, x1, YW + .2, top, S(.178, .165)); F.dig(.042, U([S(o, h).boundary.buffer(.008, 1, cap_style=2) for o, h in ((.08, .075), (.148, .13))] + [a['sp'] for a in A]).intersection(fr).intersection(box(x0, YW + .02, x1, top)))
    F.dig(th, U([a['op'] for a in A] + [box(ends[0], 0, ends[1], YW)]))
    for x, hx in cols:
        for d in ((-1, 1) if hx > .2 else (0,)): F.col(round(x + d * (hx - .16), 3), 0, YW - .43, .155, 'marble', .62)
        F.imps.append([round(x, 3), hx] + ([.32] if not border and abs(x) > 9 else []))
def hall(w, H, top, panels, frieze=True, back=None, border=True):
    F = Face(); F.imps = []
    if frieze: band(F, -w / 2 + .05, w / 2 - .05, H - .75, .5)
    for x0, x1, A, cols, ends, p in panels:
        pan(F, x0, x1, A, top, cols, ends, border)
        if p: plaque(F, (x0 + x1) / 2, top + .35)
    o = finish(F, w, H, thru=.6, tol=.002, pick=(.02, .145, TH), ls=(.03, .05, .02), back=back); o['imps'] = F.imps; return o
small, big = lambda c, w=1.05, a=.92: arcade(c, w, a, YW + 1.0, 5.52, 5, .112), lambda c: arcade(c, 1.78, 1.65, YW + 1.0, 6.45, 8, .115)   # widths and centres from two photographs
out = {}; OUT = sys.argv[1] if len(sys.argv) > 1 else 'public/data/royal.json'
three = lambda: (-5.6, 5.6, [small(-4.02), big(0), small(4.02)], [(-5.36, .16), (-2.375, .445), (2.375, .445), (5.36, .16)], (-5.5, 5.5), True)
out['m_short'] = hall(15.0, 11.6, 9.4, [three()], back=TH)
out['m_long'] = hall(14.0, 11.6, 9.4, [three()], back=.001)
out['m_wing'] = hall(5.6, 11.6, 9.4, [(-1.7, 1.7, [small(0, .95, .81)], [(-1.24, .16), (1.24, .16)], (-1.45, 1.45), False)], back=.15)
# the pavilion is lower and quite open: arcades all round, a second ring of them inside. No lettering and no frieze on it, only a stepped moulding
def row(n, w, x1, H, top, cols=True, border=True, ends=None): c = [(i - (n - 1) / 2) * 2.6 for i in range(n)]; return hall(w, H, top, [(-x1, x1, [arcade(x, .90, .82, YW + .76, 5.10, 6, .084, .72, .30) for x in c], [((i - n / 2) * 2.6, .16) for i in range(n + 1)] if cols else [((i - n / 2) * 2.6, .16) for i in range(1, n)], ends or (-x1, x1), False)], False, None, border)
out['p_long'] = row(9, 26.0, 11.93, 10.0, 7.6)
out['p_short'] = row(5, 15.0, 6.73, 10.0, 7.6)
out['p_in7'] = row(7, 18.86, 9.43, 7.9, 7.9, border=False)
out['p_in3'] = row(3, 7.14, 3.57, 7.9, 7.9, False, False)
# ---- carved ornament of the ochre buildings: plain vegetal and geometric relief, no lettering
def scallops(F, d, r0, wd, y0, base, deep, pitch=.21):    # open loops on a ring round an arch, between two fillets
    Z = d.buffer(r0 + wd, 24).difference(d.buffer(r0, 24)).intersection(box(-9, y0, 9, 99)); line = d.buffer(r0 + wd * .42, 24).exterior; L = line.length; P = [line.interpolate((i + .5) * L / round(L / pitch)) for i in range(round(L / pitch))]; P = [p for p in P if p.y > y0 + .02]
    r = pitch * .72; loops = U([p.buffer(r, 5).difference(p.buffer(r - .026, 5)) for p in P] + [p.buffer(r * .52, 3).difference(p.buffer(r * .52 - .022, 3)) for p in P] + [d.buffer(r0 + wd, 24).difference(d.buffer(r0 + wd - .028, 24)), d.buffer(r0 + .02, 24)])
    F.dig(base, Z); F.dig(deep, Z.difference(loops)); return d.buffer(r0 + wd, 24)
def vines(zone, seed, r0=.09, r1=.19, w=.022):           # half of a spandrel filled with scrolls that end in leaves
    g = np.random.default_rng(seed); x0, y0, x1, y1 = zone.bounds; C = []
    for k in range(2600):
        r = r1 - (r1 - r0) * min(1, k / 1500); x, y = g.uniform(x0, x1), g.uniform(y0, y1)
        if zone.contains(Point(x, y).buffer(r * .86, 4)) and all(math.hypot(x - a, y - b) > (r + c) * .94 for a, b, c in C): C.append((x, y, r))
    out = []
    for i, (x, y, r) in enumerate(C):
        s = 1 if i % 2 else -1; a0 = g.uniform(0, 6.28); n = 13; pts = [(x + r * (1 - .72 * t) * math.cos(a0 + s * t * 8.2), y + r * (1 - .72 * t) * math.sin(a0 + s * t * 8.2)) for t in np.linspace(0, 1, n)]; out += [LineString(pts).buffer(w * .5, 1, cap_style=2, join_style=2, mitre_limit=2), Point(pts[-1]).buffer(r * .22, 4)]
        for q, e in ((.12, .9), (.3, 1.), (.47, .8)): j = int(q * n); px, py = pts[j]; h = math.degrees(math.atan2(py - y, px - x)); out.append(translate(rotate(leaf(r * .62 * e, r * .17), h + s * 48, origin=(0, 0)), px, py))
        near = sorted(C, key=lambda c: math.hypot(c[0] - x, c[1] - y))[1:3]
        for a, b, c in near: l = math.hypot(a - x, b - y); u, v = (a - x) / l, (b - y) / l; out.append(LineString([(x + u * r * .9, y + v * r * .9), (a - u * c * .9, b - v * c * .9)]).buffer(w * .6, 1, cap_style=2))
    from shapely.prepared import prep
    body = U(out)
    for k in range(5):                                    # leaves in what is left between the scrolls
        busy = prep(body.buffer(.013)); add = []
        for _ in range(900):
            L = g.uniform(.05, .13) * (r0 / .09); q = translate(rotate(leaf(L, L * .27), g.uniform(0, 360), origin=(0, 0)), g.uniform(x0, x1), g.uniform(y0, y1))
            if zone.contains(q) and not busy.intersects(q) and not any(q.distance(o) < .013 for o in add): add.append(q)
        body = U([body] + add)
    h = body.intersection(zone); return U([h, scale(h, -1, 1, origin=(0, 0))])
def spandrel(F, zone, seed, d, **k): h = zone.intersection(box(0, -9, 9, 99)); F.dig(d, zone.difference(vines(h, seed, **k)))
def palms(F, x0, x1, y, h, m, d0=.02, d=.06, rich=True):  # frieze: a row of pointed leaves with small buds between
    n = max(1, int(round((x1 - x0) / m))); m = (x1 - x0) / n; F.dig(d0, box(x0, y, x1, y + h)); o = lambda k: mirror([(0, -.02)] + bez((0, -.02), (m * .40 * k, h * .02), (m * .40 * k, h * .36), 4) + bez((m * .40 * k, h * .36), (m * .36 * k, h * .66), (0, h * .97 * (1 - .22 * (1 - k))), 5))
    A = o(1); u = [A.difference(o(.74)), translate(scale(o(.46), 1, .8, origin=(0, 0)), 0, h * .1)] if rich else [A.difference(scale(o(.5), 1, .75, origin=(0, h * .1)))]
    if rich: b = U([Point(0, h * .74).buffer(m * .085, 4), rotate(leaf(h * .2, m * .045), 55, origin=(0, 0)), rotate(leaf(h * .2, m * .045), 125, origin=(0, 0))]); b = U([b, box(-.008, h * .3, .008, h * .72)]); u += [translate(b, s * m / 2, 0) for s in (-1, 1)]
    F.dig(d, U([translate(q, x0 + (i + .5) * m, y + .012) for i in range(n) for q in [U(u).buffer(0)]]).intersection(box(x0, y, x1, y + h)).symmetric_difference(box(x0, y + .015, x1, y + h - .015)).intersection(box(x0, y + .015, x1, y + h - .015)))
# mosque gate, measured on a frontal photograph (136 px = 1 m): horseshoe door, open scalloped ring, scrollwork in the spandrels, net to the edges of the panel
def weave(F, zone, d, x0=0., y0=0., px=.29, py=.194, w=.049, frame=.028):   # two families of strands, stepped at every bay, that pass over and under each other in turn; everything between them is cut away
    k = px / .29; q = py / .205; st = [(0, 0)] + bez((0, 0), (.058, -.040), (.060, -.112), 5) + [(.060, -.122), (.098, -.122), (.098, -.146)] + bez((.098, -.146), (.112, -.168), (.145, -.205), 3); st = [(x * k, y * q) for x, y in st]; X0, Y0, X1, Y1 = zone.bounds; rows = range(int(math.floor((y0 - Y1) / py)) - 1, int(math.ceil((y0 - Y0) / py)) + 2); R = []
    n0, n1 = rows[0], rows[-1]; one = LineString([(x + j * px / 2, y - j * py) for j in range(n0, n1 + 1) for x, y in st[(0 if j == n0 else 1):]]); one = one.simplify(.0015).buffer(w / 2, 1, cap_style=2, join_style=2, mitre_limit=2); m = int((X1 - X0 + (n1 - n0) * px / 2) / px) + 3; A = [translate(one, x0 + i * px, y0) for i in range(-m, m + 1)]; B = [scale(g, -1, 1, origin=(x0, 0)) for g in A]; A = [g for g in A if g.intersects(zone)]; B = [g for g in B if g.intersects(zone)]
    net = U(A + B); fr = zone.difference(box(X0 + frame, Y0 + frame, X1 - frame, Y1 - frame)); F.dig(d, zone.difference(U([net, fr]))); L = []
    for S, odd in ((A, 0), (B, 1)):                       # the edge of the strand on top, drawn across the one below
        tops = U([box(X0 - 1, y0 - j * py - py * .30, X1 + 1, y0 - j * py + py * .30) for j in rows if j % 2 == odd]); L.append(U([g.exterior for g in S]).buffer(.0055, 1, cap_style=2).intersection(U(B if S is A else A)).intersection(tops))
    F.dig(.060, U(L).intersection(zone).difference(fr)); return net
def frieze(F, x0, x1, y, h, m=.434, d=.046):              # under the merlons of the gates: in every bay two wavy arches one inside the other, a pointed bud with a hollow heart on two curled leaves, and a forked stem between the bays
    n = round((x1 - x0) / m); m = (x1 - x0) / n; y += .012; h -= .024; k = np.linspace(0, 1, 12); two = lambda g: U([g, scale(g, -1, 1, origin=(0, 0))]); st = lambda p, w=.0085: LineString([(a * m, b * h) for a, b in p]).buffer(w, 1, cap_style=2, join_style=2, mitre_limit=2)
    wave = lambda s, top: [((.47 * s) * t ** .82 + .012 * math.sin(t * 21), top * (1 - t ** 1.55)) for t in k]; bud = lambda s: mirror([(0, .74 * h * (1 - (1 - s) * .45))] + bez((0, .74 * h * (1 - (1 - s) * .45)), (.055 * m * s, .52 * h), (.125 * m * s, .36 * h), 5) + bez((.125 * m * s, .36 * h), (.13 * m * s, .20 * h), (0, .10 * h + (1 - s) * .16 * h), 5))
    lf = lambda x, y_, a, l, q=.2: translate(rotate(leaf(l * h, l * h * q), a, origin=(0, 0)), x * m, y_ * h)
    unit = [two(st(wave(1, 1.0))), two(st(wave(.74, .86), .007)), bud(1).difference(bud(.52)), lf(0, .30, 90, .17, .22), two(st([(0, .10), (.10, .03), (.20, .06), (.25, .15), (.20, .22), (.155, .17)], .0085)), two(lf(.16, .30, 62, .22)), two(lf(.29, .02, 78, .20)), two(lf(.075, .72, 60, .14)), two(lf(.20, .54, 70, .13)), two(st([(.5, 0), (.5, .34), (.455, .52), (.462, .70), (.43, .86), (.38, .93), (.36, .87)], .0085)), two(lf(.31, .72, 28, .17)), two(lf(.21, .90, 12, .15)), two(lf(.40, .60, 100, .13)), two(lf(.385, .18, 100, .16))]
    gap = [bud(.40), lf(0, .60, 90, .20, .26), lf(0, .86, 90, .13, .3)]; u = U([q.buffer(0) for q in unit]); v = translate(U([translate(q, 0, .24 * h) if i == 0 else q for i, q in enumerate(gap)]), m / 2, 0); fr = box(x0, y, x1, y + h); F.dig(d, fr.difference(U([translate(g, x0 + (i + .5) * m, y) for i in range(-1, n + 1) for g in (u, v)])))
def rope(F, x0, x1, y, h, p=.105, d=.035): F.dig(d, box(x0, y, x1, y + h).difference(U([translate(Polygon([(-.052, -h * .42), (-.012, -h * .30), (.040, h * .30), (.076, h * .44), (.052, h * .5), (.010, h * .32), (-.040, -h * .30), (-.076, -h * .36)]), x0 + (i + .5) * p, y + h / 2) for i in range(int((x1 - x0) / p) + 1)])))
def crescents(F, d, r0, wd, y0, base, deep, n=21, r=.200):   # the ring round the arch of a gate: hollows under two bands each, one row overlapping the next, a twin fillet with drilled dots, and an S-shaped curl at either foot
    Z = d.buffer(r0 + wd, 24).difference(d.buffer(r0, 24)).intersection(box(-9, y0, 9, 99)); c = d.buffer(r0 + .055, 24).exterior; L = c.length; m = max(np.linspace(0, 1, 4001), key=lambda t: c.interpolate(t, normalized=True).y) * L
    P = [c.interpolate((m + (i - n // 2) * .272) % L) for i in range(n)]; P = [p for p in P if p.y > y0 + .68]; P.sort(key=lambda p: math.atan2(p.x, p.y - 4.1)); keep = []; hol = []
    for i, p in enumerate(P):
        cell = p.buffer(r, 10)
        for q in P[max(0, i - 1):i] + P[i + 1:i + 2]: ux, uy = q.x - p.x, q.y - p.y; l = math.hypot(ux, uy); ux /= l; uy /= l; mx, my = (p.x + q.x) / 2, (p.y + q.y) / 2; cell = cell.intersection(Polygon([(mx - uy * 9, my + ux * 9), (mx + uy * 9, my - ux * 9), (mx + uy * 9 - ux * 9, my - ux * 9 - uy * 9), (mx - uy * 9 - ux * 9, my + ux * 9 - uy * 9)]))
        keep.append(cell.difference(p.buffer(.105, 8)).difference(p.buffer(.166, 10).difference(p.buffer(.146, 10)))); hol.append(p.buffer(.105, 8))
    line = lambda a, b: d.buffer(r0 + b, 24).difference(d.buffer(r0 + a, 24)); keep += [line(wd - .092, wd - .056), line(wd - .036, wd)]; dots = U([q.buffer(.027, 2) for q in (d.buffer(r0 + wd - .046, 24).exterior.interpolate((m + (i - 8) * .36) % L) for i in range(17))])
    for s in (-1, 1):                                     # the curl: a large volute below, a small one above, one grooved band between them
        def vol(x, y, R, a0, turns, k): t = np.linspace(0, 1, 26); return [(s * (x + R * (1 - .86 * u) * math.cos(a0 + k * turns * 2 * math.pi * u)), y + R * (1 - .86 * u) * math.sin(a0 + k * turns * 2 * math.pi * u)) for u in t]
        x0, a, b = 1.425, y0 + .15, y0 + .455; body = U([Point(s * x0, a).buffer(.118, 9), Point(s * (x0 - .012), b).buffer(.074, 8), Polygon([(s * (x0 + .062), a + .08), (s * (x0 - .035), a + .098), (s * (x0 - .085), b - .012), (s * (x0 + .03), b - .05)]), box(min(s * 1.29, s * 1.60), y0 + .005, max(s * 1.29, s * 1.60), y0 + .034)])
        keep.append(body.difference(U([LineString(vol(x0, a, .078, 1.9, 1.35, 1)).buffer(.011, 2), LineString(vol(x0 - .012, b, .046, 1.9, 1.1, -1)).buffer(.010, 2), LineString([(s * (x0 + .012), a + .085), (s * (x0 - .030), b - .055)]).buffer(.008, 2)])))
    keep = U(keep).difference(dots); F.dig(base, Z); F.dig(deep, Z.difference(U([keep, d.buffer(r0 + .012, 24)]))); F.dig(deep + .05, U(hol).difference(d.buffer(r0 + .03, 24)).buffer(-.014).intersection(Z)); return d.buffer(r0 + wd, 24)
def gate(w=5.8, h=8.36):
    F = Face(); inner = box(-1.85, 0, 1.85, 6.31); d = U([arch(1.08, 4.1, 5.32, .55), box(-1.08, 0, 1.08, 3.44), box(-.9, 3.3, .9, 3.8)]); col = box(-1.85, 6.30, 1.85, 6.60)
    F.dig(.045, box(-2.42, 3.74, 2.42, 7.42).difference(box(-1.85, 0, 1.85, 6.30))); weave(F, box(-2.40, 3.76, 2.40, 7.40).difference(U([inner, col])), .135, 0, 6.622); F.dig(.135, box(-1.83, 6.31, 1.83, 6.605))
    panel = box(-1.68, 3.42, 1.68, 6.12); F.dig(.03, box(-1.72, 3.38, 1.72, 6.16)); ring = d.buffer(.2, 24); F.dig(.12, panel.difference(ring)); out = crescents(F, d, .2, .36, 3.5, .12, .19)
    spandrel(F, box(-1.64, 3.5, 1.64, 6.08).difference(out.buffer(.02)), 5, .19); F.dig(.5, d); frieze(F, -w / 2 + .03, w / 2 - .03, 7.80, .37); rope(F, -w / 2 + .03, w / 2 - .03, 8.195, .07)
    for x in (-2.62, 2.62): F.col(x, 5.0, 7.46, .085, 'stone', .36)
    return finish(F, w, h, .5, tol=.0055, pick=(.12, .5), ls=.025)
out['gate'] = gate()
def niche(w=3.7, h=6.15):                                 # tall blind arches between the gates: lobed head in a panel of net, plain field below
    F = Face(); o = U([lobed(.90, 3.0, 4.5, 6, .13, 2.6), box(-.84, 1.05, .84, 3.0)]); F.dig(.045, box(-1.24, 2.7, 1.24, 5.1)); weave(F, box(-1.2, 2.75, 1.2, 5.06).difference(o.buffer(.09).union(box(-.9, 0, .9, 2.95))), .13, 0, 5.02)
    F.dig(.12, o.buffer(.05).intersection(box(-2, 2.72, 2, 9))); F.dig(.28, o); palms(F, -w / 2, w / 2, 5.72, .22, .25, .015, .045, False); return finish(F, w, h, 9, pick=(.045, .13, .28), ls=.03)
out['niche'] = niche()
def blank(w=2.0, h=6.15): F = Face(); palms(F, -w / 2, w / 2, 5.72, .22, .25, .015, .045, False); return finish(F, w, h, 9, pick=(.015,))
out['blank'] = blank()
def font():                                               # wall fountain of the terrace: two scalloped rings round a tiled arch
    F = Face(); F.dig(.05, box(-1.32, 0, 1.32, 3.18)); F.dig(.10, box(-1.24, 0, 1.24, 3.1)); d = U([arch(.62, 1.6, 2.32, .22), box(-.6, 0, .6, 1.45)]); a = scallops(F, d, .05, .24, 1.25, .11, .19, .17); b = scallops(F, d, .29, .22, 1.35, .11, .18, .18); spandrel(F, box(-1.22, 1.2, 1.22, 3.08).difference(b.buffer(.02)), 8, .17, r0=.075, r1=.15, w=.018); F.dig(.42, d); return finish(F, 3.0, 3.4, 9, pick=(.10, .17, .42))
out['font'] = font()
def pier(w=1.24, h=1.72):                                 # end pier of the stairs: corner columns, and between them a small lobed niche in a field of scrolls under a blank strip
    F = Face(); F.dig(.09, U([box(-.605, .13, -.46, 1.70), box(.46, .13, .605, 1.70)])); F.dig(.02, box(-.42, 1.52, .42, 1.68)); F.dig(.03, box(-.42, .10, .42, 1.46)); o = U([lobed(.225, .92, 1.24, 5, .040, .80), box(-.22, .10, .22, .90)]); a = scallops(F, U([arch(.225, .92, 1.24), box(-.225, .8, .225, .93)]), .045, .06, .90, .05, .095, .062)
    spandrel(F, box(-.41, .88, .41, 1.45).difference(a.buffer(.012)), 11, .055, r0=.045, r1=.085, w=.014); F.dig(.13, o)
    for x in (-.533, .533): F.col(x, .13, 1.70, .058, 'marble', .19)
    for x in (-.31, .31): F.col(x, .10, .90, .032, 'marble', .11)
    F.dig(.08, U([box(-.365, .10, -.255, .90), box(.255, .10, .365, .90)])); return finish(F, w, h, 9, tol=.003, pick=(.03, .09, .13), ls=.012)
out['pier'] = pier()
# doorway of the mausoleum, from a frontal photograph: border strip, field, two orders of horseshoe arch, columns in a sunk frame. The ornament of field and strip is in the shader.
def portal(w=4.24, h=7.0):
    F = Face(); d = U([arch(.84, 3.42, 4.28, .5), box(-.84, 0, .84, 2.9)]); F.dig(.03, box(-1.84, 0, 1.84, 6.72).difference(box(-1.8, 0, 1.8, 6.68))); o = U([arch(1.22, 3.42, 4.72, .5), box(-1.62, 0, 1.62, 2.92)]); F.dig(.05, box(-1.8, 0, 1.8, 6.68).difference(o)); q = U([arch(1.08, 3.42, 4.56, .5), box(-1.02, 0, 1.02, 2.98)]); F.dig(.07, q.buffer(.015).difference(q))
    for x in (-1.3, 1.3): F.col(x, .03, 2.84, .112, 'marble', .44)
    F.dig(.26, U([box(1.07, .16, 1.53, 2.84), box(-1.53, .16, -1.07, 2.84)])); F.dig(.12, q); F.dig(.17, U([arch(.86, 3.42, 4.31, .5), box(-.86, 0, .86, 2.92)])); F.dig(.60, U([d, box(-.80, 2.8, .80, 3.0)])); return finish(F, w, h, .6, tol=.004)
out['portal'] = portal()
def leaf_(): d = U([arch(.86, 3.42, 4.30, .5), box(-.86, 0, .86, 2.95)]).intersection(box(-.9, .03, -.42, 9)); d = max(getattr(d, 'geoms', [d]), key=lambda g: g.area).simplify(.004); return [round(c, 3) for p in list(d.exterior.coords)[:-1] for c in p]
def hole(): return [round(c, 3) for p in list(U([arch(1.12, 4.1, 5.36, .55), box(-1.12, 0, 1.12, 3.6)]).simplify(.006).exterior.coords)[:-1] for c in p]
out['leaf'], out['door'] = leaf_(), hole()
def table(o):                                             # rings repeat (cap and rim, cell after cell): each shape is stored once as millimetre steps, and placed by [shape, x, y]
    S, ids = [], {}
    def ring(r):
        q = np.round(np.array(r).reshape(-1, 2) * 1000).astype(int); q = q if ((q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]).sum() > 0) else q[::-1]; q = np.roll(q, -min(range(len(q)), key=lambda i: (q[i][0], q[i][1])), axis=0); k = tuple(np.diff(q, axis=0).ravel().tolist())
        if k not in ids: ids[k] = len(S); S.append(list(k))
        return [ids[k], int(q[0][0]), int(q[0][1])]
    def face(v):                                          # a wall that goes straight through several depths is written once: [from, to, outer?, shape, x, y]
        W, live = [], {}
        for k, ps in enumerate(v['rims']):
            now = {(int(i == 0), *ring(q)) for p in ps for i, q in enumerate(p)}
            for q in list(live):
                if q not in now: W.append([live.pop(q), k, *q])
            for q in now: live.setdefault(q, k)
        W += [[a, len(v['rims']), *q] for q, a in live.items()]; r = {n: v[n] for n in v if n not in ('rims', 'lo')}; r['caps'] = [[sum((ring(q) for q in p), []) for p in ps] for ps in v['caps']]; r['walls'] = sum(sorted(W), [])
        if 'back' in v: r['back'] = [sum((ring(q) for q in p), []) for p in v['back']]
        if 'lo' in v: r['lo'] = face(v['lo'])
        return r
    r = {k: face(v) if isinstance(v, dict) else v for k, v in o.items()}; r['shapes'] = S; return r
# four flared steps, as the photographs show on all three buildings: each stands 72 mm outside the one above and is undercut by 45 mm. The corner block keeps a straight outer edge
def merlon(corner=False, t=.150, n=4, h=.76, tread=.072, cut=.045):
    r = []
    for i in range(n): a = t + (n - 1 - i) * tread; r += [(a - cut, h * i / n), (a, h * (i + 1) / n)]
    return [round(c, 3) for p in ([(x + .15, y) for x, y in r] + [(0, h), (0, 0)] if corner else r + [(-x, y) for x, y in r[::-1]]) for c in p]
out['merlon'], out['merlon2'] = merlon(), merlon(True)
# carving of a capital, for a shaft of 155 mm: a palmette between two pairs of scrolls, and the small leaves over the roll
def capital():
    F = Face(); w, h = .310, .205; curl = lambda x, y, r, a, s, n=20: LineString([(x + r * (1 - .72 * t) * math.cos(a + s * t * 8.6), y + r * (1 - .72 * t) * math.sin(a + s * t * 8.6)) for t in np.linspace(0, 1, n)]); st = lambda l, q=.0052: l.buffer(q, 1, cap_style=2); g = []
    for a, l in ((90, .080), (62, .070), (36, .056), (10, .044), (-18, .034)): q = translate(rotate(leaf(l, .0105), a, origin=(0, 0)), .004 if a < 90 else 0, .098); g.append(q)
    g += [st(LineString([(0, .098), (0, .052)] + bez((0, .052), (.012, .03), (.045, .018), 5))), st(curl(.098, .064, .036, math.radians(200), -1)), st(curl(.098, .150, .034, math.radians(170), 1)), st(LineString([(.045, .018)] + bez((.045, .018), (.062, .03), (.064, .052), 4) + bez((.064, .052), (.058, .10), (.0645, .144), 5)))]
    for x, y, a, l in ((.040, .040, 120, .040), (.060, .105, 20, .034), (.128, .030, 60, .030), (.135, .105, 150, .036), (.138, .120, 40, .028), (.052, .165, 60, .030), (.052, .185, 0, .026), (.136, .178, 100, .022), (.030, .176, 60, .024), (.075, .016, -8, .05)): g.append(translate(rotate(leaf(l, l * .24), a, origin=(0, 0)), x, y))
    fr = box(-w / 2 + .006, .004, w / 2 - .006, h - .004); g = U([U([q, scale(q, -1, 1, origin=(0, 0))]) for q in g]).intersection(fr); F.dig(.013, fr.difference(g)); return finish(F, w, h, 9, tol=.0009)
out['cap'] = capital()
def capband(w=.31, h=.075): F = Face(); palms(F, -w / 2 + .003, w / 2 - .003, .002, h - .004, .06, .001, .008, False); return finish(F, w, h, 9, tol=.0006)
out['capb'] = capband()
json.dump(table(out), open(OUT, 'w'), separators=(',', ':'))
print({k: sum(len(r) // 2 for c in v['caps'] for p in c for r in p) for k, v in out.items() if isinstance(v, dict)})
