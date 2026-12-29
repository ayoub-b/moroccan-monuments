"""The four carved faces of the minaret, drawn in metres from photographs (scale: 16 m wide, 44 m tall) and written as nested regions:
regions[k] is everything cut at least depths[k] into the wall. The viewer turns each step into real stone. x from the face's axis, y from the esplanade."""
import sys, json, math, numpy as np
from shapely.geometry import Polygon, Point, LineString, box, MultiPolygon
from shapely.ops import unary_union as U
from shapely.affinity import translate, scale, rotate
from shapely import set_precision
HW, TOP, S1, S2 = 8.0, 43.9, 14.05, 26.85
def bez(p, c, q, n=6): t = np.linspace(0, 1, n + 1)[1:, None]; p, c, q = map(np.array, (p, c, q)); return [tuple(x) for x in (1 - t) ** 2 * p + 2 * t * (1 - t) * c + t * t * q]
def mirror(r): return Polygon(r + [(-x, y) for x, y in r[::-1]]).buffer(0)
def cell_step(s=1):      # darj wa ktaf: pointed head, square shoulder, scalloped foot
    r = [(0, .54)] + bez((0, .54), (.15, .38), (.165, .10), 6) + [(.165, .06), (.265, .06), (.265, -.02), (.385, -.02), (.385, -.13)] + bez((.385, -.13), (.27, -.13), (.27, -.27), 4) + [(.17, -.27)] + bez((.17, -.27), (.12, -.38), (0, -.45), 4)
    return scale(mirror(r), s, s, origin=(0, 0))
def hole_step(s=1):      # what is really cut through a crown cell of the south and north faces: a three-lobed leaf, wider than it looks from below, with a pointed head and a short stalk
    head = [(0, .47)] + bez((0, .47), (.16, .36), (.178, .16), 5) + bez((.178, .16), (.185, .02), (.10, -.06), 4) + [(.12, -.20)] + bez((.12, -.20), (.09, -.33), (0, -.40), 4)
    side = Point(.262, -.095).buffer(.158, 5)
    return scale(U([mirror(head), side, scale(side, -1, 1, origin=(0, 0))]).buffer(-.008).buffer(.008).simplify(.005), s * .93, s * .95, origin=(0, 0))
def cell_leaf(s=1):      # the rounder, leaf-like cell of the east and west faces
    r = [(0, .54)] + bez((0, .54), (.21, .46), (.215, .16), 7) + bez((.215, .16), (.2, .06), (.23, .02), 3) + bez((.23, .02), (.40, .02), (.38, -.16), 5) + bez((.38, -.16), (.34, -.30), (.2, -.31), 4) + bez((.2, -.31), (.12, -.30), (.1, -.36), 3) + bez((.1, -.36), (.05, -.45), (0, -.45), 3)
    return scale(mirror(r), s, s, origin=(0, 0))
def arch_path(hw, y0, apex, horseshoe=0.0, n=40):
    """right half of a pointed arch, from springing to apex; two-centred, so the head is slightly pointed"""
    H = apex - y0; c = (H * H - hw * hw) / (2 * hw); R = hw + c; a = np.linspace(-math.asin(min(.9, horseshoe / R)), math.atan2(H, c), n)
    return [(-c + R * math.cos(t), y0 + R * math.sin(t)) for t in a]
def arch(hw, y0, apex, hs=0.0): r = arch_path(hw, y0, apex, hs); return mirror(r)
def lobed(hw, y0, apex, k, r, foot, path=None, alt=1.0):
    """polylobed opening: k lobes a side plus one at the crown; foot = bottom of the opening"""
    path = path or arch_path(hw, y0, apex); p = LineString(path); L = p.length; c = [p.interpolate((i + .5) * L / (k + .5)) for i in range(k)] + [Point(0, apex - r * .15)]
    body = mirror([(hw - r * .55, foot)] + [(x - r * .5 * x / hw, y - r * .35) for x, y in path])
    return U([body] + [g.buffer(r * (alt if i % 2 else 1), 10) for i, q in enumerate(c) for g in (q, Point(-q.x, q.y))])
def scoops(hw, y0, apex, k, r, path=None, wedge=False, alt=1.0, fat=.62):
    """the deep crescents hollowed out of each lobe, and the pointed slits between them"""
    path = path or arch_path(hw, y0, apex); p = LineString(path); L = p.length; out = []
    def frame(t):
        a, b = p.interpolate(max(0, t - .02)), p.interpolate(min(L, t + .02)); dx, dy = b.x - a.x, b.y - a.y; n = math.hypot(dx, dy); q = p.interpolate(t); return q.x, q.y, dy / n, -dx / n
    F = [frame((i + .5) * L / (k + .5)) for i in range(k)]
    for n, (x, y, nx, ny) in enumerate(F + [(0, apex - r * .15, 0, 1)]):
        q = r * (alt if n % 2 and n < k else 1); c = Point(x, y).buffer(q * .985, 12).difference(Point(x - nx * q * fat, y - ny * q * fat).buffer(q * 1.02, 12)); out += [c] if x == 0 else [c, scale(c, -1, 1, origin=(0, 0))]
    for i in range(1, k + 1):
        x, y, nx, ny = frame(i * L / (k + .5)); a = math.degrees(math.atan2(ny, nx)); l, w = (r * 1.15, r * .30) if not wedge else (r * 1.0, r * .36)
        g = Polygon([(-l * .55, 0), (-l * .1, w * .8), (l * .35, w), (l * .75, 0), (l * .35, -w), (-l * .1, -w * .8)]); g = translate(rotate(g, a, origin=(0, 0)), x + nx * r * .28, y + ny * r * .28); out += [g, scale(g, -1, 1, origin=(0, 0))]
    return U(out)
def console(w=.30, h=1.05):
    """bracket over a capital: a lyre of two S-shaped scrolls, curled out at the head and in at the foot"""
    side = [(w * .86, 0), (w * .98, .10)] + bez((w * .98, .10), (w * 1.02, h * .34), (w * .66, h * .52), 6) + bez((w * .66, h * .52), (w * .50, h * .66), (w * .82, h * .74), 5) + [(w * .9, h)]
    return U([mirror(side)] + [Point(x * w * 1.12, h * .80).buffer(.125, 10) for x in (-1, 1)])
def scrolls(w=.30, h=1.05):
    """the grooves that draw the scrolls on the bracket"""
    def spiral(cx, cy, r, a0, turns, d): return [(cx + r * (1 - .72 * t) * math.cos(a0 + d * t * turns * 6.283), cy + r * (1 - .72 * t) * math.sin(a0 + d * t * turns * 6.283)) for t in np.linspace(0, 1, 22)]
    L = LineString(spiral(w * 1.12, h * .80, .10, math.pi * 1.15, 1.35, -1)[::-1] + bez((w * 1.12 - .10, h * .76), (w * .28, h * .56), (w * .72, h * .30), 7) + bez((w * .72, h * .30), (w * .92, h * .16), (w * .62, .11), 5) + spiral(w * .50, .16, .085, -.5, 1.1, -1)[1:])
    g = L.buffer(.017); return U([g, scale(g, -1, 1, origin=(0, 0)), box(-.012, .06, .012, h * .62)])
def horseshoe_window(w, y0, y1): hw = w / 2; r = hw * 1.12; return U([box(-hw * .92, y0, hw * .92, y1 - r * 1.5), Point(0, y1 - r).buffer(r, 12)])
class Face:
    def __init__(s): s.cut = []; s.cols = []; s.add = []
    def dig(s, d, g): s.cut.append((d, g)); return g
    def col(s, x, y0, y1, r, m='stone', cap=.42, z=None): s.cols.append([round(x, 3), y0, y1, r, m, cap] + ([] if z is None else [round(z, 3)]))   # z: how deep the axis stands in the wall
def scales(cell, s, at, pw, ph, w):
    """the cut that splits every rib into two strands: each cell wears a band, and lower rows overlap the upper ones like scales"""
    band = cell(s).buffer(.215 * pw / 1.673, join_style=2, mitre_limit=1.6).simplify(.004); line = band.boundary.buffer(w); rows = {}; out = []; hid = []
    for x, y in at: rows.setdefault(round(y, 4), []).append(x)
    for y in sorted(rows):
        g = U([translate(line, x, y) for x in rows[y]]); out.append(g.difference(U(hid[-3:])) if hid else g); hid.append(U([translate(band, x, y) for x in rows[y]]))
    return U(out)
def lattice(F, cell, x0, x1, y0, y1, pw, ph, s, top, mid, deep, keep=None, offs=0.0, slim=1.0, hole=None):
    """rows of cells; every other row shifts half a bay. mid = the second, wider outline that makes each rib two steps thick. slim: holes narrower than the scales they sit in, so that the bands between them run on, broad and flat"""
    whole_ = cell; cell = (lambda q: scale(whole_(q), slim, .5 + .5 * slim, origin=(0, 0))) if slim < 1 else whole_; cell = hole or cell
    frame = box(x0, y0, x1, y1); cx = (x0 + x1) / 2; out = []; at = []; j = 0; y = y0
    while y < y1 + ph:
        n = int((x1 - x0) / pw) + 2
        for i in range(-n, n + 1):
            x = cx + (i + (.5 if j % 2 == 0 else 0)) * pw + offs * pw
            if x0 - pw <= x <= x1 + pw: at.append((x, y))
            if x0 - .1 <= x <= x1 + .1: out.append(translate(cell(s), x, y))
        j += 1; y += ph
    c = U(out).intersection(frame)
    if keep is not None: c = c.difference(keep)
    c = U([g for g in getattr(c, 'geoms', [c]) if g.area > .04 * s * s])
    w = U([g.buffer((.085 if hole else .055) * s, join_style=2, mitre_limit=2.2) for g in getattr(c, 'geoms', [c])]).intersection(frame)
    if keep is not None: w = w.difference(keep)
    gr = scales(whole_, s, at, pw, ph, .024 if slim == 1 and s > .8 else .019 if hole else .013).intersection(frame).difference(w.buffer(.012)); gr = gr if keep is None else gr.difference(keep)
    F.dig(top + (.05 if slim < 1 or s <= .8 else .11), gr); F.dig(mid, w); F.dig(deep, c)
def crest(cell, seed, low):
    """the broken upper edge: what is left of the row of net heads that stood above the last whole one; low = weathered almost level, as on the south"""
    r = np.random.default_rng(seed); t = np.linspace(-5.32, 5.32, 27); base = [(q, TOP + (.02 if low else .05) + .09 * (r.random() - .5)) for q in t]; out = [Polygon([(-5.32, 43.3), (5.32, 43.3)] + base[::-1])]
    for i in range(-3, 3):
        x = (i + .5) * 1.673 + .10 * (r.random() - .5); h = ([.10, .20, .07, .24, .16, .13] if low else [.50, .40, .56, .14, .46, .52])[(i + 3 + seed) % 6]; w = .60 + .10 * r.random(); a = np.linspace(-1, 1, 13); k = 2.6; out.append(Polygon([(x - w, 43.6), (x + w, 43.6)] + [(x + q * w, TOP - .12 + (h + .12) * (1 - abs(q) ** k) ** (1 / 1.7) + .035 * (r.random() - .5)) for q in a[::-1]]))
        for _ in range(2): q = 1.5 * w * (r.random() - .5); out[-1] = out[-1].difference(translate(rotate(box(-.09, -.05, .09, .05), 90 * r.random(), origin=(0, 0)), x + q, TOP + (h - .02) * (1 - (abs(q) / w) ** k)))   # knocked-off corners
    k = U(out).intersection(box(-5.32, 43.3, 5.32, 45)).buffer(-.02).buffer(.02).simplify(.006); return max(getattr(k, 'geoms', [k]), key=lambda g: g.area)
def crown(F, cell, k, r, window, top=1.0, plain=None):
    x = 5.02; F.dig(.10, box(-5.32, S2, 5.32, TOP + 1)); F.dig(.05, box(-5.5, S2 + 3.4, 5.5, TOP + 1)); pitch = 2 * x / 3
    opens = [translate(lobed(pitch / 2 - .36, 30.35, 32.42, k, r, 29.9), c, 0) for c in (-pitch, 0, pitch)]; A = U(opens)
    room = U([A, box(-x - .15, S2, x + .15, 29.26), box(-x, S2, x, 30.3).difference(U([translate(console(), c, 29.27) for c in (-x, -pitch / 2, pitch / 2, x)]))])
    F.dig(.24, U([o.buffer(.13, join_style=1) for o in opens]).difference(box(-9, 0, 9, 30.2))); F.dig(.21, U([o.buffer(.265, join_style=1).difference(o.buffer(.215, join_style=1)) for o in opens]).difference(box(-9, 0, 9, 30.5))); F.dig(.55, room); F.dig(.16, U([translate(scrolls(), c, 29.27) for c in (-x, -pitch / 2, pitch / 2, x)]).difference(room)); F.dig(.82, U([translate(scoops(pitch / 2 - .36, 30.35, 32.42, k, r), c, 0) for c in (-pitch, 0, pitch)]).intersection(box(-x - .1, 30.2, x + .1, 40)))
    leaves = [translate(rotate(Point(0, 0).buffer(1, 8), a, origin=(0, 0)), 0, 0) for a in (0,)]
    ring = A.buffer(.28, join_style=1); wing = [(-.02, 31.42), (.16, 31.42), (.34, 31.80), (.54, 32.15), (.80, 32.62), (.75, 32.88), (.57, 32.88), (.46, 32.76), (.30, 32.62), (.21, 32.46), (-.02, 32.46)]; W = lambda c, e: Polygon([(c + e * a, b) for a, b in wing])   # niches over the capitals, each with a colonnette from which the net springs
    N = U([W(c, e) for c, e in ((-x - .06, 1), (-pitch / 2, 1), (-pitch / 2, -1), (pitch / 2, 1), (pitch / 2, -1), (x + .06, -1))]).difference(ring); N = U([g for g in getattr(N, 'geoms', [N]) if g.area > .02]); F.dig(.17, N.buffer(.05, join_style=2).difference(ring)); F.dig(.55, N)
    for c in (-x + .05, -pitch / 2, pitch / 2, x - .05): F.col(c, 31.36, 32.48, .10, 'stone', .36)
    lattice(F, cell, -x - .12, x + .12, 33.13 - 4 * .756, TOP - .08, 1.673, .756, 1.06 if cell is cell_step else .96, .10, .17, .62, slim=.76 if cell is cell_step else .80, hole=hole_step if cell is cell_step else None, keep=U([A.buffer(.275, join_style=1), box(-9, 0, 9, 30.55)] + [box(c - .42, 30, c + .42, 32.98) for c in (-x, -pitch / 2, pitch / 2, x)] + ([plain] if plain else [])))
    for c in (-x, -pitch / 2, pitch / 2, x): F.col(c, S2 + .02, 29.27, .125, 'marble', .42)
    if window: F.dig(1.6, translate(horseshoe_window(*((1.0, 27.15, 30.25) if window is True else window)), 0, 0))
def net(F, hw, y0, ys, yt, n, h, rise, k, r, t, base, pit=(.46, .95)):
    """interlaced arches: a row of lobed arches on columns, and on it further rows, each shifted by half a bay, so the ribs cross and climb as a net"""
    P = 2 * hw / n; I = lobed(P / 2 - t, ys, ys + rise, k, r, ys - h * 1.6); O = I.buffer(t * 1.7, join_style=1); fr = box(-hw, y0, hw, yt); rows = []; j = 0
    while ys + j * h + rise * .55 < yt: rows.append([-hw + P * (i + .5 * (1 + j % 2)) for i in range(-2, n + 2)]); j += 1
    outs = [U([translate(O, x, j * h) for x in R]) for j, R in enumerate(rows)]; first = U([lobed(P / 2 - t, ys, ys + rise, k, r, ys - .05), box(-P / 2 + t * .9, y0, P / 2 - t * .9, ys + .02)]); V = [translate(first, x, 0) for x in rows[0]]
    for j in range(1, len(rows)): V.append(U([translate(I, x, j * h) for x in rows[j]]).difference(U(outs[max(0, j - 2):j])))
    V.append(box(-hw, ys + h, hw, yt).difference(U(outs[-3:] + [box(-9, 0, 9, ys + (len(rows) - 1) * h)])))
    v = U(V).intersection(fr); v = U([g for g in getattr(v, 'geoms', [v]) if g.area > .012]); F.dig(base + .03, box(-hw - .07, y0, hw + .07, yt + .07)); F.dig(base + .09, v.buffer(.035, join_style=1).intersection(fr)); F.dig(base + .15, v); F.dig(base + pit[0], U([translate(scoops(P / 2 - t, ys, ys + rise, k, r, None, False, 1.0, pit[1]), x, j * h) for j, R in enumerate(rows) for x in R]).intersection(v))
    F.dig(base + .055, U([o.boundary.buffer(.010) for o in outs]).intersection(fr).difference(v.buffer(.05)))
def small_panel(F, hw, y0, ys, yt, n, base, h, rise, k, r, t=.105, pit=(.46, .95)):
    """the net over n arches on engaged columns, inside a bigger arch"""
    net(F, hw, y0, ys + .28, yt, n, h, rise, k, r, t, base, pit)
    for i in range(n + 1): F.col(-hw + 2 * hw / n * i, y0, ys, .085, 'stone', .34, -base + .02)
def spade(ang, tip, c=(0, 19.0), r0=2.7, w=.80, k=4, r=.15, pits=False):
    """one sunken, scalloped spade of the lambrequin that rings the arch, pointing outwards"""
    e = [(w - (w - .20) * (i + .35) / k + .05 * math.sin(math.pi * i / k), r0 + .52 + (tip - r0 - .66) * (i + .35) / k) for i in range(k)]
    if pits:                                              # the crescents hollowed out of its lobes
        g = U([Point(s * x, y).buffer(r * .97, 8).difference(Point(s * (x - r * .86), y - r * .60).buffer(r * 1.02, 8)) for x, y in e for s in (-1, 1)] + [Point(0, tip - .12).buffer(r * .97, 8).difference(Point(0, tip - .12 - r * 1.05).buffer(r * 1.02, 8))]); return translate(rotate(g, -ang, origin=(0, 0)), *c)
    g = U([Polygon([(-w * 1.06, r0), (w * 1.06, r0), (w * 1.06, r0 + .50), (w * .84, r0 + .62), (.18, tip - .16), (-.18, tip - .16), (-w * .84, r0 + .62), (-w * 1.06, r0 + .50)]), Point(0, tip - .12).buffer(r, 8)] + [Point(s * x, y).buffer(r, 8) for x, y in e for s in (-1, 1)])
    return translate(rotate(g, -ang, origin=(0, 0)), *c)
def mid_horseshoe(F, cell):
    F.dig(.14, box(-4.95, S1, 4.95, 24.05))
    inner = U([arch(2.47, 18.0, 20.97, 1.3), box(-2.14, 16.3, 2.14, 17.0), box(-2.47, S1, 2.47, 16.42)]); outer = U([arch(3.27, 18.0, 21.8, .9), box(-3.27, S1, 3.27, 17.2)])
    fan = ((0, 4.1), (28, 4.12), (56, 4.2), (83, 4.42), (108, 4.72), (-28, 4.12), (-56, 4.2), (-83, 4.42), (-108, 4.72)); sp = U([spade(a, t) for a, t in fan] + [outer.buffer(.10).intersection(box(-9, 17.35, 9, 30))]).buffer(.035).buffer(-.035); pits = U([spade(a, t, pits=True) for a, t in fan]).difference(outer.buffer(.06))
    big = U([arch(4.76, 18.2, 23.4), box(-4.76, 16.6, 4.76, 18.3)]); line = lambda g, t=.02: g.buffer(t).difference(g.buffer(-t))
    tri = big.buffer(-.17).difference(U([sp.buffer(.15), outer.buffer(.2)])); tri = U([g for g in getattr(tri, 'geoms', [tri]) if g.area > .05])
    q = U([Point(dx, 23.72 + dy).buffer(.09, 8) for dx, dy in ((.1, 0), (-.1, 0), (0, .1), (0, -.1))])
    F.dig(.20, U([line(big, .028), line(tri, .016), line(q, .016)]).intersection(box(-4.85, 16.75, 4.85, 23.95)).difference(U([sp, outer]))); F.dig(.44, sp.difference(outer)); F.dig(.84, pits); F.dig(.24, outer)
    vo = U([LineString([(0, 17.6), (7 * math.sin(a), 17.6 + 7 * math.cos(a))]).buffer(.016) for a in np.linspace(-1.75, 1.75, 35)]); F.dig(.265, vo.intersection(outer).intersection(box(-4, 16.9, 4, 23)))
    F.dig(.80, inner); small_panel(F, 1.48, S1, 16.25, 19.65, 2, .80, .60, .92, 4, .135, pit=(.24, .52))   # south: open cells, the wall seen behind them
    F.dig(1.4, box(-.11, 22.05, .11, 23.1)); F.dig(1.4, U([box(-.11, 18.6, .11, 19.3), Point(0, 19.3).buffer(.11)])); F.dig(1.4, box(-.12, 12.85, .12, 13.75))
# east and west: heads of the great lobes and the smooth line outside the leaf band, read off a photograph flattened with the tower's own corners and ledges
LP = [(4.0, 16.75), (4.02, 17.4), (3.97, 18.05), (3.85, 18.75), (3.66, 19.42), (3.36, 20.08), (2.96, 20.72), (2.46, 21.32), (1.9, 21.86), (1.25, 22.32), (.6, 22.72), (0, 23.1)]
LQ = [(4.72, 16.8), (4.74, 17.5), (4.67, 18.4), (4.52, 19.15), (4.22, 20.05), (3.70, 21.1), (3.02, 22.05), (2.05, 22.92), (1.1, 23.45), (.38, 23.85), (0, 24.0)]
def leaf(l, w): return Polygon([(-l, 0)] + bez((-l, 0), (0, w * 1.6), (l, 0), 8) + bez((l, 0), (0, -w * 1.6), (-l, 0), 8)).buffer(0)
def vine(seed, k=17):
    """carved foliage between the lobes and the line round them: a stem that swings from side to side, a leaf at each turn"""
    r = np.random.default_rng(seed); A, B = LineString(LP), LineString(LQ); out = []; pts = []
    for i in range(k * 6 + 1):
        t = i / (k * 6); a = A.interpolate(t, True); b = B.interpolate(t, True); f = .60 + .20 * math.sin(i / 6 * math.pi); pts.append((a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f))
    out.append(LineString(pts).buffer(.017))
    for i in range(k):
        for q, side in ((i * 6 + 3, 1), (i * 6 + 5, -1)):
            if q + 1 >= len(pts): continue
            (x0, y0), (x1, y1) = pts[q - 1], pts[q + 1]; a = math.degrees(math.atan2(y1 - y0, x1 - x0)) + side * (52 + 16 * r.random()) * (1 if i % 2 else -1); l = .13 + .04 * r.random()
            out.append(translate(rotate(leaf(l, .052), a, origin=(-l, 0)), pts[q][0] + l, pts[q][1]))
    return U(out)
def mid_lobed(F, cell, west):
    F.dig(.14, box(-5.4, S1, 5.4, 24.7)); line = lambda g, t=.02: g.buffer(t).difference(g.buffer(-t)); both = lambda g: U([g, scale(g, -1, 1, origin=(0, 0))])
    F.dig(.17, U([line(box(-4.96, 16.7, 4.96, 24.13), .016), line(box(-4.74, 16.7, 4.74, 23.78), .013)]).difference(box(-4.9, 16, 4.9, 16.75)).difference(mirror(LQ + [(0, 16.7)][:0]).buffer(.05)))
    o = lobed(4.0, 16.9, 23.1, 11, .325, 16.6, LP); o = Polygon(U([o, box(-3.9, S1, 3.9, 16.7)]).buffer(.012).buffer(-.012).exterior); keepb = U([o.buffer(.05), box(-9, 0, 9, 16.62)])
    if west:
        foot = both(translate(rotate(leaf(.24, .07), 12, origin=(0, 0)), 4.72, 16.68)); F.dig(.215, U([both(LineString(LQ).buffer(.024)), both(vine(5)), foot]).difference(keepb))
    else:
        h = lobed(4.42, 16.9, 23.62, 11, .40, 16.6, [(x * 1.085 + .06, 16.75 + (y - 16.75) * 1.075) for x, y in LP]); r = np.random.default_rng(3)
        F.dig(.20, U([line(h, .016)] + [both(translate(rotate(leaf(.12, .045), a, origin=(0, 0)), x, y)) for x, y, a in [(x * 1.17, 16.7 + (y - 16.7) * 1.13, 360 * r.random()) for x, y in LP[1:-1:2]]]).difference(keepb))
    F.dig(.24, o.buffer(.10, join_style=1).intersection(box(-6, 16.7, 6, 24))); br = U([translate(scale(console(.24, .80), 1, 1, origin=(0, 0)), x, 16.02) for x in (-4.1, 4.1)]); F.dig(.55, o.difference(br)); F.dig(.80, scoops(4.0, 16.9, 23.1, 11, .325, LP, False, 1.0, .85).difference(br).intersection(box(-6, 16.8, 6, 24)))
    F.dig(.17, U([translate(scrolls(.24, .80), x, 16.02) for x in (-4.1, 4.1)]).difference(o.difference(br)))
    for x in (-4.12, 4.12): F.col(x, S1, 16.05, .125, 'stone', .42)
    # the net: rows of small lobed arches, wide flat bands, and only the lobes themselves cut deep
    hw, yt, h, P, r_ = 2.2, 20.6, .56, 2 * 2.2 / 3, .165; fr = box(-hw, S1, hw, yt); F.dig(.58, box(-hw - .16, S1, hw + .16, yt + .14)); F.dig(.55, box(-hw - .2, S1, hw + .2, yt + .18))
    I = lobed(P / 2 - .17, 17.05, 18.2, 3, r_, 16.7); V = [U([translate(U([I, box(-P / 2 + .2, S1, P / 2 - .2, 16.9)]), c, 0) for c in (-P, 0, P)])]; deep = [translate(scoops(P / 2 - .17, 17.05, 18.2, 3, r_, None, False, 1.0, 1.05), c, 0) for c in (-P, 0, P)]; body = U([translate(I.buffer(.16), c, 0) for c in (-P, 0, P)])
    for j in range(1, 6):
        for i in range(-3, 4):
            c = (i + .5 * (j % 2)) * P; g = translate(scoops(P / 2 - .17, 17.05, 18.2, 3, r_, None, False, 1.0, 1.05), c, j * h).intersection(box(-9, 17.55 + j * h, 9, 30)); deep.append(g.difference(U([translate(I.buffer(.13), (k + .5 * ((j - 1) % 2)) * P, (j - 1) * h) for k in range(-3, 4)])))
    F.dig(.62, U([translate(I, (i + .5 * (j % 2)) * P, j * h).buffer(-.02).intersection(box(-9, 17.4 + j * h, 9, 30)).difference(U([translate(I.buffer(.15), (k + .5 * ((j - 1) % 2)) * P, (j - 1) * h) for k in range(-3, 4)])) for j in range(1, 6) for i in range(-3, 4)]).intersection(fr))
    con = U([translate(console(.17, .52), x, 16.55) for x in (-hw, -P / 2, P / 2, hw)]); F.dig(.62, U(V).intersection(fr).difference(con)); F.dig(1.0, U(deep).intersection(fr).difference(con)); F.dig(.66, U([translate(scale(scrolls(.30, 1.05), .57, .5, origin=(0, 0)), x, 16.55) for x in (-hw, -P / 2, P / 2, hw)]))
    F.dig(1.0, U([box(c - .44, yt - .30, c + .44, yt - .03) for c in (-P, 0, P)] if west else [box(c - .5, yt - .22, c + .5, yt - .03) for c in (-P, 0, P)]).buffer(0).difference(U([translate(I.buffer(.13), (k + .5 * (4 % 2)) * P, 4 * h) for k in range(-3, 4)])))
    for x in (-hw, -P / 2, P / 2, hw): F.col(x, S1, 16.57, .095, 'stone', .40, -.52)
    F.dig(1.4, box(-.12, 12.6, .12, 13.75))
    if west: F.dig(1.5, translate(horseshoe_window(.56, 20.95, 22.8), .05, 0)); F.dig(1.6, translate(horseshoe_window(.60, 14.1, 16.9), .05, 0)); F.dig(1.4, box(3.81, 22.62, 3.99, 23.72))
def low_panel(F, cell, x, y0, y1):
    w = .74; G = Face(); G.dig(.10, box(-w - .14, y0, w + .14, y1 + .12)); A = lobed(w - .17, y1 - 2.6, y1 - 1.75, 4, .13, y0 + .1)
    G.dig(.34, U([A, box(-w + .02, y0, w - .02, y1 - 2.7)])); lattice(G, cell, -w, w, y1 - 1.75, y1, .74, .35, .43, .1, .17, .36, keep=A.buffer(.1))
    for d, g in G.cut: F.dig(d, translate(g, x, 0))
    for s in (-1, 1): F.col(x + s * (w - .05), y0, y1 - 2.95, .085, 'stone', .32)
NP = [(4.35, 17.3), (4.3, 17.9)] + bez((4.3, 17.9), (3.75, 19.5), (1.6, 20.95), 8) + bez((1.6, 20.95), (.7, 21.5), (0, 22.25), 5)
def mid_north(F):
    """pointed scalloped arch over three small arches, two windows below and one above; measured on a photograph from the river"""
    F.dig(.14, box(-5.35, S1, 5.35, 23.6)); o = U([lobed(4.35, 17.3, 22.2, 8, .37, 16.4, NP, .76), box(-4.35, S1, 4.35, 16.5)]); F.dig(.20, U([o.buffer(.34, join_style=1).difference(o.buffer(.29, join_style=1))]).intersection(box(-5.3, 16.6, 5.3, 23.4)))
    F.dig(.24, o.buffer(.13, join_style=1).intersection(box(-6, 16.6, 6, 24))); F.dig(.52, o); F.dig(.78, scoops(4.35, 17.3, 22.2, 8, .37, NP, True, .76).intersection(box(-6, 16.8, 6, 24)))
    for x in (-4.45, 4.45): F.col(x, S1, 16.45, .13, 'stone', .42)
    F.dig(.62, box(-2.62, S1, 2.62, 19.1)); A = U([translate(lobed(.62, 17.05, 18.35, 5, .13, 16.6), c, 0) for c in (-1.62, 0, 1.62)]); F.dig(.68, U([translate(lobed(.62, 17.05, 18.35, 5, .13, 16.6), c, 0).buffer(.1, join_style=1) for c in (-1.62, 0, 1.62)]).difference(box(-9, 0, 9, 16.8))); F.dig(.84, U([A, box(-2.45, S1, 2.45, 16.7)]))
    for x in (-2.45, -.81, .81, 2.45): F.col(x, S1, 16.62, .09, 'stone', .36)
    for x in (-1.6, 1.6): F.dig(1.6, translate(horseshoe_window(.56, 14.4, 16.6), x, 0))
    F.dig(1.6, translate(horseshoe_window(.6, 19.25, 21.1), 0, 0))
    for x in (-3.3, 3.3): F.dig(.18, translate(lobed(.3, 22.0, 22.75, 3, .08, 20.9), x, .2).buffer(.03).difference(translate(lobed(.3, 22.0, 22.75, 3, .08, 20.9), x, .2)))
def low_north(F):
    F.dig(.04, box(-5.95, 12.82, 5.95, 13.95)); F.dig(.15, U([U([box(-5.8 + i * .29, 13.02, -5.62 + i * .29, 13.78), Point(-5.71 + i * .29, 13.78).buffer(.09, 6)]) for i in range(41)]))
    for cx, win in ((-4.15, None), (0, (.62, 7.3, 10.0)), (4.1, None)):
        F.dig(.13, box(cx - 1.68, 6.85, cx + 1.68, 12.6)); o = lobed(1.0, 10.1, 11.85, 5, .22, 9.2, None, .8); g = U([o, box(-1.12, 6.95, 1.12, 9.35)]); F.dig(.19, translate(o.buffer(.3, join_style=1).difference(o.buffer(.255, join_style=1)).intersection(box(-3, 9.4, 3, 13)), cx, 0)); F.dig(.22, translate(o.buffer(.12, join_style=1).intersection(box(-3, 9.4, 3, 13)), cx, 0)); F.dig(.40, translate(g, cx, 0)); F.dig(.60, translate(scoops(1.0, 10.1, 11.85, 5, .22, None, True, .8).intersection(box(-3, 9.5, 3, 13)), cx, 0))
        for s in (-1, 1): F.col(cx + s * 1.13, 6.95, 9.3, .10, 'marble', .36)
        if win: F.dig(1.6, translate(horseshoe_window(*win), cx, 0))
    F.dig(1.4, box(-4.12, 8.2, -3.88, 9.6)); F.dig(1.4, box(3.42, 4.5, 3.78, 5.75))
def door(F, y0, hw, y1, frame=True):
    if frame: F.dig(.05, box(-1.25, y0, 1.25, y1 + .95).difference(box(-1.17, y0, 1.17, y1 + .87)))
    c = y1 - hw * 1.12; h = U([Point(0, c).buffer(hw, 24), arch(hw, c, y1 + .06)]); F.dig(1.5, U([box(-hw * .74, y0 - .3, hw * .74, c), h]))
    ring = Point(0, c).buffer(hw * 1.55, 24).difference(box(-3, 0, 3, c - hw * .62)); F.dig(.08, ring); F.dig(.105, U([LineString([(0, c), (3 * math.sin(a), c + 3 * math.cos(a))]).buffer(.011) for a in np.linspace(-1.9, 1.9, 21)]).intersection(ring)); F.dig(.10, box(-hw * 1.45, c - hw * .62 - .13, hw * 1.45, c - hw * .62))
def pack(o):
    """rings as steps in millimetres, which compress ten times better than metres"""
    def ring(r): q = np.round(np.array(r).reshape(-1, 2) * 1000).astype(int); return np.diff(q, axis=0, prepend=[[0, 0]]).ravel().tolist()
    return {k: ({**v, **{n: [[[ring(r) for r in p] for p in ps] for ps in v[n]] for n in ('caps', 'rims')}} if isinstance(v, dict) else v) for k, v in o.items()}
def build(name):
    F = Face(); step, leaf = cell_step, cell_leaf
    if name == 'south': crown(F, step, 4, .215, True); mid_horseshoe(F, step); door(F, 0, .78, 3.05); F.dig(1.4, translate(scale(Point(0, 0).buffer(1, 8), .16, .62), -3.35, 33.95))
    if name == 'east': crown(F, leaf, 5, .19, False, 1.0, box(-.30, 34.86, .95, 36.74)); mid_lobed(F, leaf, False); low_panel(F, leaf, 5.35, 8.5, 12.9); F.dig(1.5, box(-.05, 35.0, .45, 36.6)); F.dig(1.5, translate(horseshoe_window(.6, 30.3, 32.0), 0, 0)); F.dig(1.4, box(4.6, 4.6, 4.85, 5.8))
    if name == 'west': crown(F, leaf, 5, .19, (.56, 27.1, 28.95), 1.0, box(-.83, 38.0, .85, 39.9)); mid_lobed(F, leaf, True); low_panel(F, leaf, -5.35, 8.5, 12.9); F.dig(1.5, box(-.40, 38.2, .42, 39.8)); F.dig(1.5, box(.67, 34.3, .83, 35.0)); F.dig(1.4, box(-.14, 4.6, .14, 6.0))
    if name == 'north': crown(F, step, 4, .215, (.56, 27.1, 28.85)); mid_north(F); low_north(F); F.dig(1.5, box(-.13, 31.0, .13, 32.6)); F.dig(1.5, translate(horseshoe_window(.66, 37.0, 38.9), 0, 0))
    D = sorted({round(d, 2) for d, _ in F.cut}); k = crest(step if name in ('south', 'north') else leaf, 'south east north west'.index(name) + 3, name == 'south'); full = U([box(-HW, -.5, HW, TOP).difference(box(-5.32, 43.3, 5.32, 50)), k]); regs = []
    for d in D: regs.append(set_precision(U([g for e, g in F.cut if e >= d - 1e-6]).intersection(full).buffer(0).simplify(.004), .001))
    P = lambda r: [round(c, 3) for p in list(r.coords)[:-1] for c in p]; polys = lambda g: [[P(p.exterior)] + [P(h) for h in p.interiors] for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 1e-4]
    caps = [polys(a.difference(b).buffer(0)) for a, b in zip([full] + regs, regs + [Polygon()])]
    pick = [d for d in D if d in (.1, .14, .24, .44, .52, .55, .61, .62, .78, .8, .84, 1.0, 1.04, 1.26, 1.4)]; big = lambda g: U([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > .02]) for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > .02]); far = [set_precision(big(regs[D.index(d)].buffer(-.012).buffer(.012)).simplify(.022).buffer(0), .001) for d in pick]
    for i in range(1, len(far)): far[i] = set_precision(far[i].intersection(far[i - 1]).buffer(0), .001)
    lo = dict(depths=[0] + pick, caps=[polys(a.difference(b).buffer(0)) for a, b in zip([full] + far, far + [Polygon()])], rims=[polys(r) for r in far])
    return dict(depths=[0] + D, caps=caps, rims=[polys(r) for r in regs], cols=F.cols, crest=P(k.exterior)), lo, F, regs, D
if __name__ == '__main__':
    out = {}; prev = {}
    for n in ('south', 'east', 'north', 'west'): out[n], out[n + '_lo'], *prev[n] = build(n)
    json.dump(pack(out), open('public/data/facades.json', 'w'), separators=(',', ':'))
    print({n: (len(o['depths']), sum(len(r) // 2 for c in o['caps'] for p in c for r in p)) for n, o in out.items()})
    if len(sys.argv) > 1:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        from matplotlib.path import Path; from matplotlib.patches import PathPatch
        fig, ax = plt.subplots(1, 3, figsize=(21, 24))
        def draw(a, n, x0, x1, y0, y1):
            _, regs, D = prev[n]; a.set_facecolor('#d9b27a')
            for d, r in zip(D, regs):
                for p in getattr(r, 'geoms', [r]):
                    rs = [p.exterior, *p.interiors]; v = np.concatenate([np.array(c.coords) for c in rs]); k = np.concatenate([[1] + [2] * (len(c.coords) - 2) + [79] for c in rs]); s = max(.05, 1 - d * 1.25) ; a.add_patch(PathPatch(Path(v, k), fc=(.85 * s, .7 * s, .48 * s), ec=(.3, .2, .1), lw=.5))
            a.set_xlim(x0, x1); a.set_ylim(y0, y1); a.set_aspect('equal')
        draw(ax[0], 'west', -6, 6, 13.5, 25.5); draw(ax[1], 'west', -5.6, 5.6, 26.5, 44); draw(ax[2], 'east', -6, 6, 13.5, 25.5); plt.tight_layout(); fig.savefig(sys.argv[1], dpi=75)
