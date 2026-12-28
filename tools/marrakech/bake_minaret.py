"""The four faces of the Koutoubia minaret and the faces of its lantern, drawn in metres and written as nested regions like tools/bake_facades.py does for the Hassan Tower.
Scale: side 12.76 m (survey printed in Les monuments mauresques du Maroc, 1921). South and north are read off plate III of that book, two photographs taken almost square on; east off a photograph of 2025 taken square on;
west off photographs from the ruins, straightened with the ledge, the frieze and the wall. Every height is therefore a reading, good to about 20 cm. x from the face's axis, seen from outside; y from the esplanade.
usage: tools/marrakech/bake_minaret.py [picture.png]"""
import sys, os, json, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from bake_facades import Face, U, box, Point, Polygon, LineString, translate, rotate, scale, mirror, bez, arch, arch_path, lobed, scoops, horseshoe_window, cell_step, lattice, pack, set_precision
HW, TOP, LEDGE = 6.38, 49.55, (42.8, 43.3)          # half side, foot of the tile band, the string course under the top panel
LH, L0, L1 = 3.35, 51.4, 60.95                        # lantern: half side, foot and top of its carved faces
at = lambda g, x, y=0: translate(g, x, y)
def slit(F, x, y0, y1, w=.2): F.dig(1.5, box(x - w / 2, y0, x + w / 2, y1))
def hollow(F, base, shape, hw, y0, apex, k, r, foot, deep=.22, path=None, x=0, cut=None):
    """a lobed opening whose lobes are hollowed out like shells"""
    o = at(shape, x); s = at(scoops(hw, y0, apex, k, r, path, False, 1.0, .55), x); s = s if cut is None else s.intersection(cut)
    F.dig(base, o); F.dig(base + deep, s.intersection(o.buffer(.02)))
def horse(w, y0, y1):
    """window with a slightly pointed horseshoe head on two small imposts"""
    hw = w / 2; r = hw * 1.10; c = y1 - r * 1.08; return U([box(-hw * .90, y0, hw * .90, c - r * .52), box(-hw, y0, hw, c - r * .95), arch(r, c, y1), Point(0, c).buffer(r, 16)])
def crown(F, blind):
    """the panel under the tile band, alike on all four sides: four lobed arches on five columns, their ribs crossing into a second row of three and two halves. blind: which of the four are walled up"""
    P, y0, ys, yt = 2.17, 43.9, 45.9, 49.02; X = [(-1.5 + i) * P for i in range(4)]; J = [(-2 + i) * P for i in range(5)]; fr = box(-4.52, y0, 4.52, yt)
    F.dig(.05, box(-4.72, y0, 4.72, 49.3)); F.dig(.09, box(-4.56, y0, 4.56, 49.12))
    A0 = lobed(.80, ys, 47.32, 3, .205, ys - .05); A = U([at(A0, x) for x in X]); rib = U([at(A0, x).buffer(.27, join_style=1) for x in X])
    B0 = lobed(.60, 47.25, 48.42, 2, .20, 46.6); B = U([at(B0, x) for x in J]).difference(rib).intersection(box(-4.36, 46, 4.36, yt - .1)); ribB = U([at(B0, x).buffer(.25, join_style=1) for x in J])
    T = box(-4.3, 48.0, 4.3, yt - .06).difference(U([rib, ribB] + [box(x - .27, 48, x + .27, yt) for x in J])); T = U([g for g in getattr(T, 'geoms', [T]) if g.area > .05])
    feet = U([box(x - .82, y0, x + .82, ys + .05) for x in X]); opens = U([A, feet]); F.dig(.34, U([opens, B]).intersection(fr)); F.dig(.30, T)
    F.dig(.60, U([at(scoops(.80, ys, 47.32, 3, .205, None, False, 1.0, .5), x) for x in X]).intersection(box(-9, ys - .1, 9, 50))); F.dig(.56, U([at(scoops(.60, 47.25, 48.42, 2, .20, None, False, 1.0, .5), x) for x in J]).intersection(B))
    F.dig(.13, U([rib.buffer(.05).difference(rib), ribB.buffer(.04).difference(U([ribB, rib.buffer(.05)]))]).intersection(fr).difference(U([opens, B, T])))   # the edges of the ribs
    n0 = horse(.94, y0, 46.77)
    for i, x in enumerate(X): F.dig(.40, at(n0.buffer(.10), x).intersection(box(-9, y0, 9, 50))); F.dig(.56 if blind[i] else 1.7, at(n0, x))
    for x in J[1:4]: F.dig(1.6 if blind[4 + J.index(x) - 1] == 0 else .5, at(U([box(-.18, 47.2, .18, 47.8), Point(0, 47.8).buffer(.18)]), x))
    for x in J: F.col(round(x * (.985 if abs(x) > 4 else 1), 3), y0, ys + .02, .145, 'stone', .40, -.16)
    for x in J[1:4]: F.dig(1.0, Point(x, 48.86).buffer(.06, 6))
def medallion(F, cy, R, r1, foot, frame, fan, lobes=None):
    """the great half round: a fan of small lobed arches between a horseshoe arch and the outer circle. fan: (angles, k, r) of the small arches"""
    fx, f0, f1 = frame; F.dig(.10, box(-fx, f0, fx, f1)); disc = Point(0, cy).buffer(R, 48).intersection(box(-9, f0 + .06, 9, 60)); inn = Point(0, cy).buffer(r1, 40).intersection(box(-9, f0, 9, 60)); angles, k, r = fan
    F.dig(.13, disc.buffer(.03).difference(disc.buffer(-.02))); m0 = lobed(.40, r1 + .10, r1 + 1.04, k, r, r1 + .02); s0 = scoops(.40, r1 + .10, r1 + 1.04, k, r, None, False, 1.0, .5); turn = lambda g, a: translate(rotate(g, -a, origin=(0, 0)), 0, cy)
    M = U([turn(m0, a) for a in angles]).intersection(box(-9, f0 + .08, 9, 60)); ext = U([turn(m0.buffer(.15, join_style=1), a) for a in angles]); boss = [translate(Point(0, R - .24).buffer(.17, 12), 0, 0) for _ in angles]; boss = U([turn(b, a) for b, a in zip(boss, angles)])
    ring = Point(0, cy).buffer(R - .20, 48).difference(Point(0, cy).buffer(r1 + .22, 40)).intersection(box(-9, f0 + .12, 9, 60)); T = ring.difference(U([ext, boss])); T = U([g for g in getattr(T, 'geoms', [T]) if g.area > .04])
    F.dig(.36, U([M, T])); F.dig(.52, U([turn(s0, a) for a in angles]).intersection(M)); F.dig(.62, U([turn(Point(0, R - .24).buffer(.062, 8), a) for a in angles]).intersection(box(-9, f0, 9, 60)))
    F.dig(.42, inn.buffer(.05).difference(inn.buffer(-.02))); F.dig(.16, inn); vo = U([LineString([(0, cy), (4 * math.sin(a), cy + 4 * math.cos(a))]).buffer(.014) for a in np.linspace(-1.75, 1.75, 41)]); F.dig(.20, vo.intersection(inn).difference(Point(0, cy).buffer(r1 - .36, 40)))
    core = Point(0, cy).buffer(r1 - .36, 40).intersection(box(-9, f0, 9, 60))
    if lobes: kk, rr = lobes; core = U([lobed(r1 - .52, cy, cy + r1 - .42, kk, rr, f0)]); F.dig(.58, scoops(r1 - .52, cy, cy + r1 - .42, kk, rr, None, False, 1.0, .5).intersection(box(-9, f0, 9, 60)))
    return U([core, box(-r1 + .40, foot, r1 - .40, f0 + .4)])
def panel(F, x0, x1, y0, y1, d): F.dig(d, box(x0, y0, x1, y1))
def great(F, foot, spring, apex, hw, frame, top_win, inner_top, wins, dark):
    """the tall pointed arch with a deep scalloped edge, one window in its head and three small arches at its foot"""
    k, r = 6, .40; path = arch_path(hw - .25, spring, apex - .2); F.dig(.07, box(-frame[0], foot + .9, frame[0], frame[1])); o = U([lobed(hw - .25, spring, apex - .2, k, r, foot, path), box(-hw + .32, foot, hw - .32, spring + .1)])
    line = o.buffer(.34, join_style=1); F.dig(.10, line.buffer(.03).difference(line).intersection(box(-9, spring - .2, 9, 60))); F.dig(.34, o); F.dig(.62, scoops(hw - .25, spring, apex - .2, k, r, path, True, 1.0, .55).intersection(box(-9, spring - .3, 9, 60)))
    F.dig(1.6, U([box(-.52, top_win[0], .52, top_win[1] - .42), box(-.42, top_win[0], .42, top_win[1] - .12), box(-.24, top_win[0], .24, top_win[1])]))
    F.dig(.38, box(-2.66, foot, 2.66, inner_top)); ys = foot + (inner_top - foot) * .50
    for i, x in enumerate((-1.62, 0, 1.62)): hollow(F, .50, lobed(.46, ys, ys + 1.18, 2, .17, foot), .46, ys, ys + 1.18, 2, .17, foot, .12, None, x); F.dig(1.6 if i == 1 else .56, at(horse(.62, foot, ys + .70), x))
def crescents(hw, y0, apex, k, r, path, fat=.50):
    """the hollows of the lobes alone, without slits between them: neighbours meet at the cusp"""
    p = LineString(path); L = p.length; out = []
    for t in [(i + .5) * L / (k + .5) for i in range(k)] + [None]:
        if t is None: x, y, nx, ny = 0, apex - r * .15, 0, 1
        else:
            a, b, q = p.interpolate(max(0, t - .02)), p.interpolate(min(L, t + .02)), p.interpolate(t); dx, dy = b.x - a.x, b.y - a.y; n = math.hypot(dx, dy); x, y, nx, ny = q.x, q.y, dy / n, -dx / n
        c = Point(x, y).buffer(r * .985, 14).difference(Point(x - nx * r * fat, y - ny * r * fat).buffer(r * 1.0, 14)); out += [c] if x == 0 else [c, scale(c, -1, 1, origin=(0, 0))]
    return U(out)
def stepped(F, foot, frame, wins, apex):
    """the lowest arch as plate III of 1921 shows it: a gable that climbs in small scallops at about 45 degrees, with an upright notch in the middle of each flank, at its foot and at the point; a thin smooth edge follows it; the two small windows stand outside the slope"""
    r, up = .24, [(2.52, 2.32), (2.49, 2.76), (2.28, 3.16), (1.96, 3.50), (1.58, 3.80), (1.36, 4.18), (1.10, 4.52), (.74, 4.84), (.50, 5.22), (.22, 5.52)]; P = [(x, foot + y * (apex - foot) / 6.3) for x, y in up]; fx, f0, f1 = frame; q = (apex - foot) / 6.3
    body = mirror([(2.40, foot + 2.0)] + [(x - .02, y - .02) for x, y in P] + [(0, foot + 5.62 * q)]); lob = [Point(s * x, y).buffer(r, 12) for x, y in P for s in (-1, 1)] + [Point(0, foot + 5.62 * q).buffer(.19, 12)]
    notch = [U([box(x - .095, foot + a * q, x + .095, foot + (b - .095) * q), Point(x, foot + (b - .095) * q).buffer(.095, 8)]) for x, a, b in ((2.02, 3.4, 4.12), (-2.02, 3.4, 4.12), (.96, 4.5, 5.16), (-.96, 4.5, 5.16), (0, 5.6, 6.24))]
    o = U([body, box(-2.74, foot, 2.74, foot + 2.12)] + lob + notch); o = U([Polygon(p.exterior) for p in getattr(o, 'geoms', [o])]); line = o.buffer(.13, join_style=1); F.dig(.06, box(-fx, f0, fx, f1).difference(line)); F.dig(.12, box(-fx, f0, fx, f1).difference(box(-fx + .07, f0 - 1, fx - .07, f1 - .07))); F.dig(.38, o)
    for x in (-2.2, 2.2): F.dig(1.5, at(U([box(-.25, wins[0], .25, wins[1] - .25), Point(0, wins[1] - .25).buffer(.25)]), x))
    y1 = wins[2]
    for x in (-.93, .97): F.dig(.52, box(x - .72, y1 - 1.45, x + .72, y1 + .72)); F.dig(1.6, at(horse(.92, foot, y1), x))
def build(name):
    F = Face(); lan = name == 'lantern'
    if name == 'south':
        crown(F, (1, 0, 0, 1, 1, 0, 1)); core = medallion(F, 37.6, 3.62, 2.0, 35.2, (3.67, 36.84, 41.72), ((-88, -59, -30, 0, 30, 59, 88), 3, .135)); F.dig(.62, core); F.dig(.70, U([box(-1.55, 35.2, -.22, 38.02), box(.28, 35.2, 1.6, 38.02)]).intersection(core))
        for x in (-.86, .90): F.dig(1.6, at(horse(.80, 35.2, 37.65), x))
        F.dig(.80, at(horse(.52, 38.2, 38.95), 0)); F.dig(1.5, at(U([lobed(.20, 40.35, 40.85, 1, .09, 39.95), box(-.27, 39.95, .27, 40.45)]), -3.22)); F.dig(.22, at(U([lobed(.20, 40.35, 40.85, 1, .09, 39.95), box(-.27, 39.95, .27, 40.45)]), 3.2))
        slit(F, .04, 31.4, 32.7); stepped(F, 22.3, (3.15, 24.2, 29.36), (27.2, 28.35, 25.2), 28.6); slit(F, -.6, 18.2, 19.3); slit(F, 3.1, 14.0, 15.1)
    if name == 'north':
        crown(F, (1, 1, 1, 1, 0, 0, 0)); F.dig(.08, box(-2.9, 37.5, 2.9, 41.4)); F.dig(.30, box(-2.62, 37.5, 2.62, 39.6)); ys = 39.55
        for x in (-1.41, 1.45): hollow(F, .30, lobed(.98, ys, 40.86, 5, .185, ys - .3), .98, ys, 40.86, 5, .185, ys, .26, None, x); g = arch(.72, 39.75, 40.55, .4); F.dig(.40, at(U([g, box(-.62, 37.5, .62, 39.5)]), x)); F.dig(.46, at(g.buffer(-.04).difference(g.buffer(-.28)), x)); F.dig(1.6, at(horse(.80, 37.5, 40.03), x))
        for x in (-2.55, -.13, .17, 2.6): F.col(x, 37.5, 39.55, .105, 'stone', .34, -.14)
        core = medallion(F, 31.95, 3.58, 2.32, 29.1, (3.90, 30.63, 36.1), ((-101, -68, -34, 0, 34, 68, 101), 3, .14), (6, .20)); F.dig(.40, core); F.dig(.48, U([box(-1.62, 29.1, -.30, 32.05), box(.34, 29.1, 1.66, 32.05)]).intersection(core))
        for x in (-.98, 1.0): F.dig(1.6, at(horse(.96, 29.1, 31.65), x))
        q = U([Point(dx, dy).buffer(.10, 8) for dx, dy in ((.11, 0), (-.11, 0), (0, .11), (0, -.11))])
        for x in (-1.2, 1.15): F.dig(.30, at(q, x, 35.7)); F.dig(.13, at(q.buffer(.13).difference(q.buffer(.08)), x, 35.7))
        for x in (-3.25, 3.2): F.dig(.40, at(U([lobed(.20, 35.1, 35.7, 1, .09, 34.6), box(-.22, 34.5, .22, 35.2)]), x))
        stepped(F, 15.55, (3.5, 17.4, 22.33), (20.55, 21.55, 18.35), 21.35); slit(F, -3.5, 12.7, 13.7)
    if name == 'east':
        crown(F, (1, 0, 0, 1, 0, 0, 0))
        def ray(i, n=33):                                                     # the wavy flutes over the frames: a lambrequin seen flat
            t = (i + .5) / n * 2 - 1; pts = []
            for j in range(25): s = j / 24; w = .055 * math.sin(s * math.pi * 6); pts.append((t * (3.62 + .55 * s ** 1.4) + w, 40.18 + 1.30 * s))
            return LineString(pts).buffer(.022)
        F.dig(.035, Polygon([(-3.6, 40.1), (3.6, 40.1), (4.2, 41.55), (-4.2, 41.55)])); F.dig(.075, U([ray(i) for i in range(33)]))
        F.dig(.13, box(-3.52, 32.3, 3.52, 40.1)); F.dig(.26, box(-2.86, 32.3, 2.86, 39.4)); F.dig(.29, box(-2.86, 32.3, 2.86, 38.85)); F.dig(.37, box(-2.36, 32.3, 2.36, 38.25)); w2 = U([lobed(.20, 37.4, 37.88, 1, .09, 37.0), box(-.26, 37.0, .26, 37.5)])
        for x in (-1.95, 1.95): F.dig(1.5, at(w2, x))
        g = arch(2.12, 34.5, 36.75, .75); ring = g.buffer(.16).difference(g); F.dig(.41, ring.buffer(.02).difference(ring)); F.dig(.56, U([g, box(-2.02, 32.3, 2.02, 34.1)])); F.dig(.62, U([box(-1.80, 32.3, -.16, 35.4), box(.22, 32.3, 1.90, 35.4)]).intersection(U([g, box(-2.02, 32.3, 2.02, 34.6)])))
        for x in (-.98, 1.06): hollow(F, .70, lobed(.52, 33.5, 34.75, 2, .19, 32.3), .52, 33.5, 34.75, 2, .19, 32.3, .16, None, x); F.dig(1.6, at(horse(.74, 32.3, 34.35), x)); F.dig(.9, at(scale(Point(0, 0).buffer(1, 8), .06, .16), x, 35.12))
        slit(F, 0, 28.5, 29.7, .24); great(F, 19.45, 21.3, 26.7, 3.72, (4.15, 27.4), (24.1, 26.15), 23.2, None, None); slit(F, -3.4, 15.9, 16.9, .17); slit(F, 4.4, 31.2, 31.5)
        F.dig(.07, box(-4.2, 6.75, 4.2, 11.3))
        for i, x in enumerate((-2.92, -.02, 2.80)): c = 8.55; o = U([Point(0, c).buffer(1.0, 24), box(-.94, 7.55, .94, c)]).intersection(box(-9, 7.6, 9, 20)); n = U([Point(0, c).buffer(.76, 20), box(-.72, 6.75, .72, c)]); F.dig(.12, at(o.buffer(.02).difference(o.buffer(-.02)), x)); F.dig(.30, at(n, x)); F.dig(.36, at(lobed(.34, 8.1, 8.8, 1, .13, 6.75).buffer(.06), x)); F.dig(1.6 if i == 1 else .44, at(U([lobed(.34, 8.1, 8.8, 1, .13, 6.75), horse(.76, 6.75, 8.75)]), x))
        slit(F, -3.62, 3.45, 4.15, .17)
    if name == 'west':
        crown(F, (1, 0, 0, 1, 0, 0, 0)); F.dig(.10, box(-1.95, 38.4, 1.95, 42.2)); ys = 39.7
        for x in (-.98, .98): hollow(F, .28, lobed(.66, ys, 41.35, 3, .19, 38.4), .66, ys, 41.35, 3, .19, 38.4, .22, None, x); F.dig(1.6, at(horse(.76, 38.4, 40.6), x))
        for x in (-1.85, 0, 1.85): F.col(x, 38.4, 39.7, .11, 'stone', .32, -.12)
        slit(F, -3.3, 36.2, 37.3); great(F, 25.95, 27.85, 34.2, 3.78, (4.2, 34.75), (30.85, 32.75), 30.15, None, None); F.dig(.22, at(U([box(-.28, 32.7, .28, 33.9), Point(0, 33.9).buffer(.28)]), 2.95)); slit(F, -.5, 22.8, 23.6); slit(F, 3.9, 19.1, 20.3)
        F.dig(.07, box(-.75, 13.3, 1.55, 17.6)); hollow(F, .30, lobed(.52, 15.0, 16.5, 2, .19, 13.3), .52, 15.0, 16.5, 2, .19, 13.3, .15, None, .35); F.dig(1.6, at(horse(.74, 13.3, 15.6), .35)); slit(F, -2.4, 10.7, 11.5)
    if lan:                                                                     # alike on the four sides of the lantern
        F.dig(.07, box(-2.18, L0, 2.18, 60.82)); K = 1.0; A0 = lobed(.60, 56.6, 57.72, 3, .16, 53.7); A = U([at(A0, x) for x in (-K, K)]); F.dig(.26, A); F.dig(.44, U([at(scoops(.60, 56.6, 57.72, 3, .16, None, False, 1.0, .5), x) for x in (-K, K)]))
        lattice(F, lambda s=1: scale(cell_step(s), 1.0, 1.0, origin=(0, 0)), -2.06, 2.06, 56.4, 60.72, .97, .62, .98, .08, .15, .38, keep=U([A.buffer(.24, join_style=1), U([box(x - .74, 50, x + .74, 57.3) for x in (-K, K)] + [box(-9, 50, 9, 56.4)])]))
        for x in (-K, K): F.dig(.34, at(horse(.92, 53.95, 57.06).buffer(.08), x)); F.dig(1.4, at(horse(.88, 53.95, 57.0), x))
        for x in (-1.95, -.0, 1.95): F.col(x, 53.0, 56.55, .10, 'stone', .3, -.10)
    hw, y0, y1 = (LH, L0, L1) if lan else (HW, -.5, TOP); D = sorted({round(d, 2) for d, _ in F.cut}); full = box(-hw, y0, hw, y1); regs = []
    for d in D: regs.append(set_precision(U([g.buffer(0) for e, g in F.cut if e >= d - 1e-6]).intersection(full).buffer(0).simplify(.004), .001))
    P = lambda r: [round(c, 3) for p in list(r.coords)[:-1] for c in p]; polys = lambda g: [[P(p.exterior)] + [P(h) for h in p.interiors] for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 1e-4]
    caps = [polys(a.difference(b).buffer(0)) for a, b in zip([full] + regs, regs + [Polygon()])]
    want = (.10, .26, .34, .42, .56, 1.0, 1.6); pick = sorted({min(D, key=lambda d: abs(d - w)) for w in want}); big = lambda g: U([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > .02]) for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > .02]); far = [set_precision(big(regs[D.index(d)].buffer(-.012).buffer(.012)).simplify(.022).buffer(0), .001) for d in pick]
    for i in range(1, len(far)): far[i] = set_precision(far[i].intersection(far[i - 1]).buffer(0), .001)
    lo = dict(depths=[0] + pick, caps=[polys(a.difference(b).buffer(0)) for a, b in zip([full] + far, far + [Polygon()])], rims=[polys(r) for r in far])
    return dict(depths=[0] + D, caps=caps, rims=[polys(r) for r in regs], cols=F.cols), lo, regs, D
if __name__ == '__main__':
    out = {}; prev = {}
    for n in ('south', 'east', 'north', 'west', 'lantern'): out[n], out[n + '_lo'], *prev[n] = build(n)
    os.makedirs('public/data/marrakech', exist_ok=True); json.dump(pack(out), open('public/data/marrakech/minaret.json', 'w'), separators=(',', ':'))
    print({n: (len(o['depths']), sum(len(r) // 2 for c in o['caps'] for p in c for r in p)) for n, o in out.items()}, os.path.getsize('public/data/marrakech/minaret.json') // 1024, 'KB')
    if len(sys.argv) > 1:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        from matplotlib.path import Path; from matplotlib.patches import PathPatch
        fig, ax = plt.subplots(1, 5, figsize=(26, 26))
        for a, n in zip(ax, prev):
            regs, D = prev[n]; a.set_facecolor('#d9a07a')
            for d, r in zip(D, regs):
                for p in getattr(r, 'geoms', [r]):
                    if p.geom_type != 'Polygon': continue
                    rs = [p.exterior, *p.interiors]; v = np.concatenate([np.array(c.coords) for c in rs]); k = np.concatenate([[1] + [2] * (len(c.coords) - 2) + [79] for c in rs]); s = max(.05, 1 - d * 1.1); a.add_patch(PathPatch(Path(v, k), fc=(.85 * s, .62 * s, .46 * s), ec=(.3, .2, .1), lw=.3))
            hw = LH if n == 'lantern' else HW; a.set_xlim(-hw, hw); a.set_ylim(*((L0, L1) if n == 'lantern' else (0, TOP))); a.set_aspect('equal'); a.set_title(n)
        plt.tight_layout(); fig.savefig(sys.argv[1], dpi=74)
