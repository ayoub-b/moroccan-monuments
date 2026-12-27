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
        big = lambda g: U([Polygon(p.exterior, [q for q in p.interiors if Polygon(q).area > .012]) for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > .012]); L = [set_precision(big(R[D.index(d)].buffer(-.01, join_style=2).buffer(.01, join_style=2)).simplify(ls).buffer(0), .001) for d in pick]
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
def bay(F, cx, hw, ys, apex, k, r, thru=.9, cols=True):
    o = translate(lobed(hw, ys, apex, k, r, ys - .3), cx, 0); F.dig(.05, o.buffer(.13)); F.dig(thru, U([o, box(cx - hw + .06, 0, cx + hw - .06, ys - .1)])); return o
from shapely.affinity import rotate
def leaf(L, w): t = np.linspace(0, 1, 5); return Polygon([(L * a, w * math.sin(math.pi * a ** .75)) for a in t] + [(L * a, -w * math.sin(math.pi * a ** .75)) for a in t[-2:0:-1]])
def cell_net(s=1):                                       # the sunk cell of the travertine fronts: pointed head, two square steps, flanks hollowed by the bands of the neighbours, square foot
    r = [(0, .42)] + bez((0, .42), (.095, .32), (.115, .16), 4) + [(.20, .16), (.205, .078), (.312, .066)] + bez((.312, .066), (.178, -.01), (.152, -.17), 4) + [(.072, -.17), (.072, -.262), (0, -.312)]; return scale(mirror(r), s, s, origin=(0, 0))
def bands(F, x0, x1, y0, y1, keep, pw=.81, ph=.48, d=.092):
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
def band(F, x0, x1, y, h, m=.405):                       # frieze under the merlons: pointed arches whose legs cross and run on, a palmette in each and a bud in every gap; ornament, no lettering
    F.dig(.002, box(x0, y, x1, y + h)); n = round((x1 - x0) / m); m = (x1 - x0) / n; h0, y = h, y + .045; h = h0 - .09; w = .0135
    H = lambda *p: [(a * m, b * h) for a, b in p]; two = lambda g: U([g, scale(g, -1, 1, origin=(0, 0))]); st = lambda p, k=1.: LineString(p).buffer(w * k, 1, cap_style=2, join_style=2, mitre_limit=2)
    unit = [two(st(H((0, 1.0), (.10, .90), (.17, .88), (.22, .76), (.30, .72), (.36, .56), (.42, .50), (.50, .28), (.55, .0)))), two(st(H((.5, .28), (.42, .16), (.40, 0)))), two(st(H((.5, .28), (.585, .52), (.62, .60), (.70, .80), (.70, 1.0)), .8)),
        two(st(H((0, .62), (.085, .42), (0, .22)), .9)), two(translate(rotate(leaf(h * .40, h * .075), 26, origin=(0, 0)), m * .05, h * .10)), two(translate(rotate(leaf(h * .30, h * .06), 62, origin=(0, 0)), m * .16, h * .26)), two(translate(rotate(leaf(h * .24, h * .055), 40, origin=(0, 0)), m * .035, h * .60)), translate(rotate(leaf(h * .26, h * .055), 90, origin=(0, 0)), 0, h * .62), two(st(H((0, .06), (.16, .03), (.26, .10)), .8))]
    bud = [two(st(H((0, .98), (.065, .84), (0, .68)), .8)), box(-w * .7, h * .48, w * .7, h * .70), translate(rotate(leaf(h * .16, h * .045), 90, origin=(0, 0)), 0, h * .76)]; u = U([q.buffer(0) for q in unit]); v = U([translate(q, m / 2, 0) for q in bud]); fr = box(x0, y, x1, y + h)
    F.dig(.055, fr.difference(U([translate(g, x0 + (i + .5) * m, y) for i in range(-1, n + 1) for g in (u, v)])))
def plaque(F, cx, y, w=1.7, h=.8): F.dig(.05, box(cx - w / 2, y, cx + w / 2, y + h).difference(box(cx - w / 2 + .1, y + .1, cx + w / 2 - .1, y + h - .1)))
YS, H, PT = 3.7, 11.6, 9.4                                # wall and panel heights scaled from a telephoto view across the river (15 m front = 246 px, parapet at 210 px)
def pan(F, x0, x1, arches, top=PT, pl=True):
    os = [bay(F, *a) for a in arches]; k = U([o.buffer(.2) for o in os]); chain(F, x0, x1, 3.2, top); F.dig(.02, box(x0, 3.2, x1, top)); bands(F, x0, x1, 3.75, top, k)
    lo, hi = arches[0][0] - arches[0][1], arches[-1][0] + arches[-1][1]; F.dig(.9, box(lo + .06, 0, hi - .06, YS - .32)); xs = [lo + .02, hi - .02]     # the arches stand on free columns, in pairs between the bays
    for a, b in zip(arches, arches[1:]): p, q = a[0] + a[1], b[0] - b[1]; m = (p + q) / 2; e = max(.17, (q - p) / 2 - .19); xs += [m - e, m + e]
    for x in xs: F.col(round(x, 3), 0, YS - .30, .15, 'marble', .52)
def maus(w, layout, back=.9):
    F = Face(); band(F, -w / 2 + .05, w / 2 - .05, H - .75, .5)
    for x0, x1, ar, p in layout:
        pan(F, x0, x1, ar)
        if p: plaque(F, (x0 + x1) / 2, 9.75)
    return finish(F, w, H, tol=.006, pick=(.002, .092, .9), ls=.05, back=back)
small, big = lambda c: (c, .95, YS, 5.05, 4, .19), lambda c: (c, 1.62, YS, 6.35, 6, .22)
out = {}; OUT = sys.argv[1] if len(sys.argv) > 1 else 'public/data/royal.json'
out['m_short'] = maus(15.0, [(-5.6, 5.6, [small(-3.55), big(0), small(3.55)], True)])
out['m_long'] = maus(14.0, [(-5.6, 5.6, [small(-3.55), big(0), small(3.55)], True)], .001)
out['m_wing'] = maus(5.6, [(-1.7, 1.7, [small(0)], False)], .001)
out['p_long'] = maus(26.0, [(-11.9, 11.9, [(-10.4 + i * 2.6, 1.02, YS, 5.35, 5, .185) for i in range(9)], True)])
out['p_short'] = maus(15.0, [(-6.2, 6.2, [(-5.2 + i * 2.6, 1.02, YS, 5.35, 5, .185) for i in range(5)], True)])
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
def gate(w=5.8, h=8.36):
    F = Face(); F.dig(.06, box(-2.42, 0, 2.42, 7.42)); inner = box(-1.88, 0, 1.88, 6.32); d = U([arch(1.08, 4.1, 5.32, .55), box(-1.08, 0, 1.08, 3.44), box(-.9, 3.3, .9, 3.8)])
    relief(F, -2.37, 2.37, 3.82, 7.37, inner, .50, .26, .37, .10, rib=.028, gw=.006); panel = box(-1.68, 3.42, 1.68, 6.12); ring = d.buffer(.2, 24); F.dig(.12, panel.difference(ring)); out = scallops(F, d, .2, .36, 3.5, .12, .21)
    spandrel(F, box(-1.64, 3.5, 1.64, 6.08).difference(out.buffer(.02)), 5, .19); F.dig(.5, d); palms(F, -w / 2 + .04, w / 2 - .04, 7.76, .52, .44)
    for x in (-2.62, 2.62): F.col(x, 5.0, 7.46, .085, 'stone', .36)
    return finish(F, w, h, .5, tol=.009, pick=(.12, .22, .5), ls=.03)
out['gate'] = gate()
def niche(w=3.7, h=6.15):                                 # tall blind arches between the gates: lobed head in a panel of net, plain field below
    F = Face(); o = U([lobed(.90, 3.0, 4.5, 6, .13, 2.6), box(-.84, 1.05, .84, 3.0)]); F.dig(.05, box(-1.24, 2.7, 1.24, 5.1)); relief(F, -1.2, 1.2, 2.75, 5.06, o.buffer(.09).union(box(-.9, 0, .9, 2.95)), .43, .245, .34, .085, rib=.026, gw=.006)
    F.dig(.12, o.buffer(.05).intersection(box(-2, 2.72, 2, 9))); F.dig(.28, o); palms(F, -w / 2, w / 2, 5.72, .22, .25, .015, .045, False); return finish(F, w, h, 9, pick=(.05, .187, .28), ls=.03)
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
def merlon(w, h, n=5):                                   # stepped, as a flat ring
    r = []
    for i in range(n): r += [(w / 2 * (1 - i / n * .70), h * i / n), (w / 2 * (1 - i / n * .70), h * (i + 1) / n)]
    return [round(c, 3) for p in r + [(-x, y) for x, y in r[::-1]] for c in p]
out['merlon'] = merlon(.74, .80); json.dump(table(out), open(OUT, 'w'), separators=(',', ':'))
print({k: sum(len(r) // 2 for c in v['caps'] for p in c for r in p) for k, v in out.items() if isinstance(v, dict)})
