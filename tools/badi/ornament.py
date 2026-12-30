"""What El Badi is made of today, drawn by rule: rammed earth, thin brick, rough render, paving, and what is left of its tiles. python ornament.py <out folder> [name ...]   K=.5 for half the size
Photographs were looked at for the kinds, the colours and the proportions; none of their pixels is in here."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../bahia'))
from ornament import *
import ornament as O_
SHARED = ('e_soil', 'f_bejmat', 'w_cedar', 'w_paint', 'g_iron', 'm_brass', 'p_tadelakt', 'f_marble', 'z_net', 's_sebka', 's_hem', 'c_beam', 'w_carve'); ALL = {k: O_.ALL[k] for k in SHARED}
def make(f): ALL[f.__name__] = f; return f
TQ, WT, BK, OC, BL = '#4f9d8c', '#ddd6c6', '#26262e', '#b98a34', '#3c5f92'

@make
def e_pise():
    """rammed earth: lifts of eighty-five centimetres, sixty years of rain on every course (the holes of the scaffold are cut by the shader, no two alike)"""
    a, h = 6.6, 3.4; s = Sheet(a, h, 2048 * K, '#c79c7d'); r = np.random.default_rng(301); H, W = s.z.shape; y = ((H - 1 - np.arange(H)) / s.ppm)[:, None] * np.ones((1, W)); x = (np.arange(W) / s.ppm)[None] * np.ones((H, 1))
    n, m, f, g = noise((H, W), 3, 302, 6), noise((H, W), 16, 303, 5), noise((H, W), 90, 304, 3), noise((H, W), (4, 26), 305, 4); lift = np.floor(y / .85 + 1e-6); e = (y / .85) % 1; L = r.random(4)
    s.z = n * .012 + m * .007 + f * .0016 + g * .003; joint = np.exp(-(np.minimum(e, 1 - e) * .85 / .022) ** 2) * np.clip(.65 + .5 * m, 0, 1); s.z -= joint * .020; s.z -= np.clip(m - 1.1, 0, 1) * .022; layer = np.sin(y * TAU / .17 + n * 1.2) * .5 + .5; s.z += layer * .0025
    tone = np.take(L, lift.astype(int) % 4); s.c *= np.exp(.10 * (tone - .5) + .07 * n + .06 * m + .03 * f)[..., None] * np.exp(np.stack([.03 * n, 0 * n, -.05 * n], -1)); s.c *= np.exp(-.10 * joint)[..., None]
    peb = [(r.random() * a, r.random() * h, .006 + .016 * r.random() ** 3) for _ in range(1500)]; pm = s.mask(lambda c: [c.drawOval(skia.Rect(px - q, py - q * .7, px + q, py + q * .7), fill(c)) for px, py, q in peb]); s.raise_(pm, float(np.percentile(s.z, 88)), .006); pc = (pm * .55)[..., None]; s.c = s.c * (1 - pc) + np.float32(lin(hexa('#c9a688'))) * np.exp(.25 * m)[..., None] * pc
    white = np.clip((noise((H, W), 9, 306, 6) - .5) * .5, 0, .30)[..., None]; s.c = s.c * (1 - white) + np.float32(lin(hexa('#d8b89c'))) * white   # lime that has come out, and the last of the render
    s.hollow(.55, (.01, .04)); return s

@make
def e_brick():
    """the thin bricks of the vaults and the repairs, in thick beds of lime"""
    a, h = 1.32, .96; s = Sheet(a, h, 1536 * K, '#c3a88c'); r = np.random.default_rng(311); n, m, f = noise(s.z.shape, 6, 312, 5), noise(s.z.shape, 30, 313, 4), noise(s.z.shape, 110, 314, 2); s.z = m * .0012 + f * .0005; P = []
    for j in range(16):
        y = j * .06; x = -.3 + (j % 2) * .165
        while x < a + .3: w = .27 + .05 * r.random(); P.append((x, y + .008, w, .036 + .008 * r.random(), r.random(3), r.random() < .018)); x += w + .012 + .01 * r.random()
        x0 = x - a
    cols = ['#a9694c', '#b57a58', '#9f6248', '#bb8765', '#ac7354']; tn = np.ones_like(s.z)
    for k in range(5): pm = s.mask(lambda c: [c.drawPath(path([(x + .004 * q[0], y + .003 * q[1]), (x + w, y + .004 * q[2]), (x + w - .004 * q[1], y + v), (x + .003, y + v - .003 * q[0])]), fill(c)) for x, y, w, v, q, gone in P if not gone and int(q[0] * 5) == k]); s.paint(pm, cols[k], .92); s.raise_(pm, .010 + .0022 * k, .007)
    hol = s.mask(lambda c: [c.drawRect(skia.Rect(x, y, x + w, y + v), fill(c)) for x, y, w, v, q, gone in P if gone]); s.z -= hol * .02; s.c *= (1 - .55 * hol)[..., None]; s.z -= np.clip(n - .9, 0, 1) * .006; s.c *= np.exp(.09 * n + .08 * m + .04 * f)[..., None]; lime = np.clip(.16 + .22 * n + .16 * m, 0, .55)[..., None]; s.c = s.c * (1 - lime) + np.float32(lin(hexa('#c9a98c'))) * lime; s.hollow(.7); return s

@make
def e_render():
    """the rough render of the lower rooms: thrown on by hand, rose, cracked"""
    a = 2.2; s = Sheet(a, a, 1536 * K, '#cba78f'); n, m, f = noise(s.z.shape, 4, 321, 6), noise(s.z.shape, 34, 322, 5), noise(s.z.shape, 100, 323, 2); l = np.clip(m, -.5, 1.2); s.z = l * .0045 + n * .003 + f * .0006; s.c *= np.exp(.05 * n + .05 * m)[..., None] * np.exp(np.stack([.02 * n, 0 * n, -.04 * n], -1)); r = np.random.default_rng(324); cr = []
    for i in range(16):
        x, y = r.random(2) * a; t = r.random() * TAU; P = [(x, y)]
        for k in range(40): t += r.normal() * .45; x += math.cos(t) * .022; y += math.sin(t) * .022; P.append((x, y))
        cr.append(P)
    k = s.mask(lambda c: [c.drawPath(path(p, False), pen(.0024)) for p in cr]); s.c *= (1 - .4 * k)[..., None]; s.z -= k * .003; s.hollow(.6, (.006, .02)); return s.age(325, .05, .03)

@make
def f_pave():
    """the new paving of the court: pale bricks on the flat, nearly of one colour, sun-bleached"""
    a, h = 1.76, 1.32; s = Sheet(a, h, 1536 * K, '#bea692'); r = np.random.default_rng(331); P = []; b, l = .165, .352
    for j in range(8):
        for i in range(-1, 6): x = i * l + (j % 2) * l / 2; P.append((x, j * b, r.random(3)))
    s.z[:] = 0; seen = {}
    for k in range(6):
        pm = s.mask(lambda c: [c.drawRect(skia.Rect(x + .003, y + .003, x + l - .003, y + b - .003), fill(c)) for x, y, q in P if int(seen.setdefault((round(x % a, 3), round(y, 3)), q)[0] * 6) == k]); s.paint(pm, ['#cbb2a1', '#cdb5a5', '#c8ae9d', '#cfb7a8', '#c9b09f', '#cdb4a4'][k]); s.raise_(pm, .0035 + .0006 * k, .004)
    n, m, f = noise(s.z.shape, 4, 332, 5), noise(s.z.shape, 24, 333, 4), noise(s.z.shape, 90, 334, 2); s.c *= np.exp(.06 * n + .04 * m + .02 * f)[..., None]; s.z += m * .0004; return s.hollow(.5)

def lozenges(a, b, n, m, col, seed, px, gone=.0, **k):
    """lozenges a by b, n across and m up; col(i, j) gives the colour. gone: the share that has fallen out"""
    s = Sheet(a * n, b * m, px); P, at = [], {}
    for i in range(-2, 2 * n + 3):
        for j in range(-2, 2 * m + 3):
            if (i + j) % 2: continue
            x, y = i * a / 2, j * b / 2; p = Polygon([(x + a / 2, y), (x, y + b / 2), (x - a / 2, y), (x, y - b / 2)]); P.append(p); at[id(p)] = (i % (2 * n), j % (2 * m))
    lost = lambda i, j: gone and np.random.default_rng(seed * 7919 + i * 131 + j).random() < gone; return zellij(s, P, lambda p: None if lost(*at[id(p)]) else col(*at[id(p)]), seed, **k)

@make
def z_badi():
    """the floors of the south rooms: lozenges a hand long, black and white, a green and an ochre one where the drawing turns. What is worn is worn with an edge: glaze chipped off, a tile gone"""
    def col(i, j):
        if j % 2: return WT
        u, v = (i // 2) % 6, (j // 2) % 6; return TQ if (u, v) in ((2, 2), (3, 3), (2, 3), (3, 2)) else OC if (u in (0, 5)) and v in (0, 5) else BK
    s = lozenges(.115, .115, 12, 12, col, 341, 1536 * K, .045, gap=.0022, dome=.0012, grout='#b59a80'); w = noise(s.z.shape, 5, 342, 5); chip = np.clip((noise(s.z.shape, 34, 942, 3) + .55 * w - 1.55) * 9, 0, 1); d = np.clip(.12 + .05 * w + .62 * chip, 0, .8)[..., None]; s.z -= chip * .0007; s.c = s.c * (1 - d) + np.float32(lin(hexa('#c9b199'))) * d; return s.age(343, .06, .03, 3)

@make
def z_small():
    """the middle fields: the same, three times finer, turquoise and black"""
    s = lozenges(.042, .042, 16, 16, lambda i, j: WT if j % 2 else TQ if (i // 2 + j // 2) % 3 == 0 else BK, 345, 1280 * K, .02, gap=.0012, dome=.0007, grout='#b59a80'); w = noise(s.z.shape, 4, 346, 5); chip = np.clip((noise(s.z.shape, 34, 946, 3) + .55 * w - 1.55) * 9, 0, 1); d = np.clip(.12 + .05 * w + .62 * chip, 0, .8)[..., None]; s.z -= chip * .0007; s.c = s.c * (1 - d) + np.float32(lin(hexa('#c9b199'))) * d; return s.age(347, .06, .03, 3)

@make
def z_line():
    """the plain green line between two fields"""
    a = .30; s = Sheet(a, .06, 1024 * K); zellij(s, [box(i * a / 2, .001, (i + 1) * a / 2, .059) for i in range(-1, 4)], lambda p: TQ, 349, gap=.002); return s.age(350, .10, .03)

@make
def z_basin():
    """the floors of the dry basins: small squares set diagonally, nearly all their colour gone, blue left in patches"""
    s = lozenges(.10, .10, 24, 24, lambda i, j: WT if j % 2 or (i // 2 + 2 * (j // 2)) % 4 else [BL, TQ][(j // 2) % 2], 351, 2048 * K, .05, gap=.0024, dome=.0010, grout='#c2a58c'); w = noise(s.z.shape, 3, 352, 6); d = np.clip(.86 - .30 * np.clip(w, 0, 2), .22, .90)[..., None]; s.c = s.c * (1 - d) + np.float32(lin(hexa('#cdb8a4'))) * d; return s.age(353, .06, .03, 3)

@make
def e_lime():
    """the walls of the basins and the sunken gardens: lime wash over earth, stained where the water stood"""
    a, h = 3.6, 1.8; s = Sheet(a, h, 1536 * K, '#d6cabd'); n, m, f = noise(s.z.shape, 3, 361, 6), noise(s.z.shape, 20, 362, 5), noise(s.z.shape, 90, 363, 2); g = noise(s.z.shape, (18, 2), 364, 4); s.z = n * .004 + m * .0022 + f * .0004; s.c *= np.exp(.05 * n + .05 * m + .05 * g)[..., None] * np.exp(np.stack([.02 * g, 0 * n, -.04 * g], -1)); d = np.clip((m * .5 + n * .8 - 1.05) * 1.5, 0, .8)[..., None]; s.c = s.c * (1 - d) + np.float32(lin(hexa('#b98a6c'))) * d; s.z -= d[..., 0] * .004; s.hollow(.5, (.006, .02)); return s

@make
def w_minbar():
    """the flank of the pulpit: a net of straps round eight-pointed stars, every piece between them carved and bordered with ivory and black"""
    a = .26; n = 2; s = Sheet(a * n, a * n, 2048 * K, '#3a2414'); L = octo(a, n, math.radians(67.5)); B = box(-a, -a, a * (n + 1), a * (n + 1)); up = unary_union([LineString(l).buffer(.0085, cap_style=2, join_style=2) for l in L]).intersection(B); C = [g for g in B.difference(up).geoms if g.area > 2e-6]; r = np.random.default_rng(371); pal = ['#7a4a28', '#8a5730', '#6c3f22', '#94623a']
    s.paint(s.mask(lambda c: [c.drawPath(path(ring(p)), fill(c)) for p in C]), '#7a4a28'); [s.paint(s.mask(lambda c: [c.drawPath(path(ring(p)), fill(c)) for p in C if int(round(p.area * 1e6)) % 4 == k]), pal[k]) for k in range(4)]; pm = s.mask(lambda c: [c.drawPath(path(ring(p)), fill(c)) for p in C]); lv = []
    for p in C:
        q = p.centroid; m = 8 if p.area > .0011 else 4; R = math.sqrt(p.area / math.pi) * (.98 if m == 8 else .90); [lv.append(leaf(q.x, q.y, R, math.pi / 8 * (m == 8) + math.pi / 4 * (m == 4) + TAU * i / m + .16 * g, .36, .40 * g)) for i in range(m) for g in (-1, 1)]
    le = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in lv]) * (s.dist(pm) > .004); s.c *= np.exp(.08 * noise(s.z.shape, (3, 40), 372, 5))[..., None];   # plain cedar between the straps: what is carved there is too fine to be guessed at
    st = s.mask(lambda c: [c.drawPath(path([p, q], False), pen(.0140, cap='butt')) for p, q in L]); s.paint(st, '#e2d2ab'); s.raise_(st, .0075, .002); s.paint(s.mask(lambda c: [c.drawPath(path([p, q], False), pen(.0098, cap='butt')) for p, q in L]), '#3a2313')
    ch = []
    for p, q in L:
        p, q = np.array(p), np.array(q); l = np.linalg.norm(q - p); u = (q - p) / l; v = np.array([-u[1], u[0]]); k = max(1, int(l / .0056)); [ch.append([p + u * (i + .5) * l / k + u * .0019, p + u * (i + .5) * l / k + v * .0019, p + u * (i + .5) * l / k - u * .0019, p + u * (i + .5) * l / k - v * .0019]) for i in range(k)]
    s.paint(s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in ch]), '#eadcb8'); s.hollow(.5); s.c = s.c; return s

@make
def w_riser():
    """the face of a step: four horseshoe arches on slim columns, a plant with curling leaves in each"""
    a, h = .78, .319; s = Sheet(a, h, 2048 * K, '#5a3019'); n = noise(s.z.shape, (3, 40), 391, 5); s.c *= np.exp(.10 * n)[..., None]; r = np.random.default_rng(392); w = a / 4; R = .066; B = '#d9c49a'; IN = []; COL = []; LV = []
    for i in range(4):
        x = w * (i + .5); q = Point(x, .178).buffer(R, 48).intersection(box(x - R, .140, x + R, .3)); IN.append(unary_union([q, box(x - .052, .030, x + .052, .145)])); COL += [box(x - .068, .030, x - .054, .140), box(x + .054, .030, x + .068, .140)]
        for j in range(5):
            y = .045 + .034 * j; k = .052 - .003 * j
            for g in (-1, 1): LV.append(leaf(x, y, k, math.pi / 2 - g * (1.05 - .10 * j), .34, .5 * g))
        LV.append(leaf(x, .20, .040, math.pi / 2, .40, 0))
    m = s.mask(lambda c: [c.drawPath(path(ring(p)), fill(c)) for p in IN]); s.paint(m, '#2f1a10'); s.raise_(m, -.002, .002); e = s.mask(lambda c: [c.drawPath(path(ring(p)), pen(.0085)) for p in IN]); s.paint(e, B); s.raise_(e, .0018, .0015); s.paint(s.mask(lambda c: [c.drawPath(path(ring(p)), pen(.0030)) for p in IN]), '#2a1710')
    cm = s.mask(lambda c: [c.drawPath(path(ring(p)), fill(c)) for p in COL]); s.paint(cm, '#a87445'); s.raise_(cm, .002, .002); lm = s.mask(lambda c: [c.drawPath(path(p), fill(c)) for p in LV] + [c.drawPath(path([(w * (i + .5), .032), (w * (i + .5), .205)], False), pen(.004)) for i in range(4)]) * (m > .5); s.paint(lm, '#c79a63'); s.raise_(lm, .003, .002)
    def band(c):
        for y in (.013, h - .013): c.drawPath(path([(0, y), (a, y)], False), pen(.014, cap='butt'))
    b = s.mask(band); s.paint(b, B); s.raise_(b, .002, .002); s.paint(s.mask(lambda c: [c.drawPath(path([(x - .004, y), (x, y + .0045), (x + .004, y), (x, y - .0045)]), fill(c)) for y in (.013, h - .013) for x in np.arange(.006, a, .012)]), '#2a1710'); return s.hollow(.6)

@make
def x_plan():
    """a sheet of the exhibition: the palace as it was, our own drawing in brown ink"""
    a, h = 1.60, 1.10; s = Sheet(a, h, 1280 * K, '#e4d9c0'); I = '#4a3524'
    def d(c):
        X = lambda x: a / 2 + x * .0100; Y = lambda z: h / 2 - .02 - z * .0072; R = lambda x0, z0, x1, z1, w=.0030: c.drawPath(path([(X(x0), Y(z0)), (X(x1), Y(z0)), (X(x1), Y(z1)), (X(x0), Y(z1))]), pen(w, I, 'square')); R(-67.5, -55, 67.5, 55, .005); R(-70, -57.5, 70, 57.5, .002); R(-45.2, -10.8, 45.2, 10.8)
        for gx in (-48.6, 5.6):
            for gz in (-50, 18):
                R(gx, gz, gx + 43, gz + 32)
                for i in range(12):
                    for j in range(8): c.drawCircle(X(gx + 3 + i * 3.4), Y(gz + 3 + j * 3.7), .0085, fill(c, '#7c8a55')); c.drawCircle(X(gx + 3 + i * 3.4), Y(gz + 3 + j * 3.7), .0085, pen(.0012, I))
        for bx in (-63, 51.6):
            for bz in (-49.6, 18.6): R(bx, bz, bx + 11.4, bz + 31)
        for q in ((-70, -8, -54, 8), (54, -8, 70, 8), (-11.5, -70, 11.5, -55), (-11.5, 55, 11.5, 70)): R(*q, .005); R(q[0] + 2, q[1] + 2, q[2] - 2, q[3] - 2, .002)
        for i in range(-22, 23): [c.drawCircle(X(i * 3), Y(z), .0022, fill(c, I)) for z in (-52, 52)]
        R(-79, -77, 79, 77, .0016)
        for i in range(46): x = -.62 + i * .0272; c.drawPath(path([(a / 2 + x, .040), (a / 2 + x + .010 + .008 * math.sin(i * 7.3), .040)], False), pen(.0028, I))
    s.lay(s.ink(d, False)); n = noise(s.z.shape, 5, 381, 5); s.c *= np.exp(.05 * n)[..., None]; return s

if __name__ == '__main__':
    import time; os.makedirs(OUT, exist_ok=True); f = OUT + '/sheets.json'; J = {}
    for n in sys.argv[2:] or ALL: t = time.time(); s = ALL[n](); J[n] = s.save(f'{OUT}/{n}'); print(n, J[n]['deep'], round(time.time() - t, 1), 's', flush=True)
    J = {**(json.load(open(f)) if os.path.exists(f) else {}), **J}; json.dump(J, open(f, 'w'))
