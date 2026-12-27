"""Fronts of the mausoleum, its twin pavilion and the mosque, in the same nested-cut form as the tower. Proportions from photographs; plan sizes from the mapped footprints.
The calligraphic bands and plaques are left as plain bands: they need a reader of Arabic, not a guess."""
import json, math, numpy as np, sys; sys.path.insert(0, 'tools')
import bake_facades as T
from bake_facades import Face, pack, groove, lobed, arch, console, cell_step, U, box, Polygon, Point, LineString, translate, scale, set_precision
def finish(F, w, h, thru=.7, y0=0):
    D = sorted({round(d, 3) for d, _ in F.cut}); full = box(-w / 2, y0, w / 2, h); R = [set_precision(U([g for e, g in F.cut if e >= d - 1e-6]).intersection(full).buffer(0).simplify(.004), .001) for d in D]
    P = lambda r: [round(c, 3) for p in list(r.coords)[:-1] for c in p]; polys = lambda g: [[P(p.exterior)] + [P(q) for q in p.interiors] for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 2e-4]
    caps = [polys(a.difference(b).buffer(0)) for a, b in zip([full] + R, R + [Polygon()])]
    if D and D[-1] >= thru: caps[-1] = []
    return dict(depths=[0] + D, caps=caps, rims=[polys(r) for r in R], cols=F.cols, w=w, h=h)
def relief(F, x0, x1, y0, y1, keep, pw=.86, ph=.50, s=.60, d=.05, cell=cell_step):
    """shallow interlace: cells sunk between two-strand ribs"""
    fr = box(x0, y0, x1, y1); out = []; j = 0; y = y0; cx = (x0 + x1) / 2
    while y < y1 + ph:
        n = int((x1 - x0) / pw) + 2
        for i in range(-n, n + 1):
            x = cx + (i + (.5 if j % 2 else 0)) * pw
            if x0 - pw < x < x1 + pw: out.append(translate(cell(s), x, y))
        j += 1; y += ph / 1
    c = U(out).intersection(fr).difference(keep); w = U([g.buffer(.05, join_style=2, mitre_limit=2) for g in getattr(c, 'geoms', [c])]).intersection(fr).difference(keep); G = groove(cell, s, pw, ph, .011); j = 0; y = y0; gs = []
    while y < y1 + ph: gs += [translate(G, cx + (i + (.5 if j % 2 else 0)) * pw, y) for i in range(-n, n + 1)]; j += 1; y += ph
    F.dig(d * .7, U(gs).intersection(fr).difference(keep).difference(w)); F.dig(d, w); F.dig(d * 2.2, c)
def bay(F, cx, hw, ys, apex, k, r, thru=.9, cols=True):
    o = translate(lobed(hw, ys, apex, k, r, ys - .3), cx, 0); F.dig(.05, o.buffer(.13)); F.dig(thru, U([o, box(cx - hw + .06, 0, cx + hw - .06, ys - .1)])); return o
def band(F, x0, x1, y, h, m=.28):                        # running ornament under the merlons
    F.dig(.03, box(x0, y, x1, y + h)); n = int((x1 - x0) / m); m = (x1 - x0) / n
    F.dig(.07, U([Polygon([(x0 + (i + .5) * m - m * .36, y + h / 2), (x0 + (i + .5) * m, y + h * .12), (x0 + (i + .5) * m + m * .36, y + h / 2), (x0 + (i + .5) * m, y + h * .88)]) for i in range(n)]))
def plaque(F, cx, y, w=1.7, h=.8): F.dig(.05, box(cx - w / 2, y, cx + w / 2, y + h).difference(box(cx - w / 2 + .1, y + .1, cx + w / 2 - .1, y + h - .1)))
YS, H = 3.7, 10.0
def pan(F, x0, x1, arches, top=8.15, pl=True):
    os = [bay(F, *a) for a in arches]; k = U([o.buffer(.2) for o in os]); F.dig(.05, box(x0 - .16, 3.2, x1 + .16, top + .16).difference(box(x0 - .06, 3.2, x1 + .06, top + .06))); relief(F, x0, x1, 3.95, top, k)
    lo, hi = arches[0][0] - arches[0][1], arches[-1][0] + arches[-1][1]; F.dig(.9, box(lo + .06, 0, hi - .06, YS - .32)); xs = [lo + .02, hi - .02]     # the arches stand on free columns, in pairs between the bays
    for a, b in zip(arches, arches[1:]): p, q = a[0] + a[1], b[0] - b[1]; m = (p + q) / 2; e = max(.17, (q - p) / 2 - .19); xs += [m - e, m + e]
    for x in xs: F.col(round(x, 3), 0, YS - .30, .15, 'marble', .52)
def maus(w, layout):
    F = Face(); band(F, -w / 2 + .05, w / 2 - .05, H - .75, .5)
    for x0, x1, ar, p in layout:
        pan(F, x0, x1, ar)
        if p: plaque(F, (x0 + x1) / 2, 8.55)
    return finish(F, w, H)
small, big = lambda c: (c, .95, YS, 5.05, 4, .19), lambda c: (c, 1.62, YS, 6.35, 6, .22)
out = {}
out['m_short'] = maus(15.0, [(-5.6, 5.6, [small(-3.55), big(0), small(3.55)], True)])
out['m_long'] = maus(14.0, [(-5.6, 5.6, [small(-3.55), big(0), small(3.55)], True)])
out['m_wing'] = maus(5.6, [(-1.7, 1.7, [small(0)], False)])
out['p_long'] = maus(26.0, [(-11.9, 11.9, [(-10.4 + i * 2.6, 1.02, YS, 5.35, 5, .185) for i in range(9)], True)])
out['p_short'] = maus(15.0, [(-6.2, 6.2, [(-5.2 + i * 2.6, 1.02, YS, 5.35, 5, .185) for i in range(5)], True)])
# mosque gate: horseshoe door in a lobed ring, scrollwork spandrels, lattice above, two slim columns
def gate(w=7.4, h=8.4):
    F = Face(); F.dig(.12, box(-2.75, 0, 2.75, 6.75)); relief(F, -2.6, 2.6, 2.4, 6.6, box(-2.05, 0, 2.05, 5.2), .62, .42, .43, .13)
    F.dig(.2, box(-1.95, 0, 1.95, 5.08)); d = U([arch(1.28, 2.95, 4.35, .55), box(-1.16, 0, 1.16, 2.6)]); ring = lobed(1.62, 2.95, 4.72, 11, .12, 2.5); 
    curls = U([Point(sx * (1.15 + .27 * i), 4.93 - .27 * j).buffer(.115, 8).difference(Point(sx * (1.15 + .27 * i), 4.93 - .27 * j).buffer(.055, 8)) for sx in (-1, 1) for i in range(3) for j in range(3 + i * 2) if i + j < 6]); F.dig(.25, U([ring.buffer(.07).difference(ring), curls.difference(ring.buffer(.1))])); F.dig(.26, ring.difference(d.buffer(.17))); F.dig(.62, d)
    band(F, -w / 2 + .05, w / 2 - .05, 7.3, .62, .34)
    for x in (-3.0, 3.0): F.col(x, 4.4, 7.0, .13, 'stone', .4)
    return finish(F, w, h, 9)
out['gate'] = gate()
def niche(w=6.2, h=5.6):                                  # wall bays between the gates: a blind window with its lattice hood
    F = Face(); F.dig(.1, U([box(-.95, 1.0, .95, 2.9), box(-.95, 2.9, .95, 4.2)])); o = lobed(.62, 2.35, 3.05, 4, .11, 1.1); relief(F, -.85, .85, 2.95, 4.1, o.buffer(.12), .5, .34, .34, .11); F.dig(.3, U([o, box(-.6, 1.05, .6, 2.4)])); band(F, -w / 2, w / 2, 4.75, .32, .3); return finish(F, w, h, 9)
out['niche'] = niche()
# wall fountain of the terrace
F = Face(); F.dig(.08, box(-1.25, 0, 1.25, 3.1)); a = lobed(.82, 1.45, 2.35, 6, .11, 1.0); relief(F, -1.15, 1.15, 1.4, 2.95, a.buffer(.12), .42, .29, .29, .09); F.dig(.45, U([a, box(-.8, 0, .8, 1.5)])); out['font'] = finish(F, 3.0, 3.4, 9)
def merlon(w, h, n=5):                                   # stepped, as a flat ring
    r = []
    for i in range(n): r += [(w / 2 * (1 - i / n * .70), h * i / n), (w / 2 * (1 - i / n * .70), h * (i + 1) / n)]
    return [round(c, 3) for p in r + [(-x, y) for x, y in r[::-1]] for c in p]
out['merlon'] = merlon(.74, .80); json.dump(pack(out), open('public/data/royal.json', 'w'), separators=(',', ':'))
print({k: sum(len(r) // 2 for c in v['caps'] for p in c for r in p) for k, v in out.items() if isinstance(v, dict)})
