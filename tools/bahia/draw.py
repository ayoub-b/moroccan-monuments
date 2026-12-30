"""Drawing in metres with relief: what every ornament of the Bahia is made with (ornament.py). Nothing here is taken from a photograph.
A Sheet is a repeating rectangle. It carries a colour picture and a height field in metres; from the height come the slopes and the shade in the hollows."""
import math, numpy as np, cv2, skia
from shapely.geometry import LineString, Polygon, Point, box
from shapely.ops import unary_union, polygonize
TAU = 2 * math.pi

def lin(c): c = np.asarray(c, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def hexa(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

def noise(shape, cells, seed, octaves=4, fall=.55):
    """soft tiling noise about 0, spread about 1"""
    r = np.random.default_rng(seed); H, W = shape; out = np.zeros(shape, np.float32); a = 1.
    cy, cx = cells if hasattr(cells, '__len__') else (cells, cells)
    for o in range(octaves):
        g = r.standard_normal((max(1, int(cy * 2 ** o)), max(1, int(cx * 2 ** o)))).astype(np.float32)
        if g.shape[0] > H or g.shape[1] > W: break
        p = 3; G = np.pad(g, p, mode='wrap'); sy, sx = H / g.shape[0], W / g.shape[1]
        M = np.float32([[1 / sx, 0, p - .5 + .5 / sx], [0, 1 / sy, p - .5 + .5 / sy]])
        out += a * cv2.warpAffine(G, M, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP); a *= fall
    return (out - out.mean()) / (out.std() + 1e-6)

def blur(a, s):
    k = int(s * 3) * 2 + 1
    if k < 3: return a
    p = k // 2; q = np.pad(a, [(p, p), (p, p)] + [(0, 0)] * (a.ndim - 2), mode='wrap'); return cv2.GaussianBlur(q, (k, k), s)[p:-p, p:-p]

class Sheet:
    def __init__(s, w, h, px, ground='#888888'):
        s.w, s.h, s.ppm = w, h, px / w; s.W, s.H = int(round(px)), int(round(px * h / w)); s.c = np.ones((s.H, s.W, 3), np.float32) * np.float32(lin(hexa(ground))); s.z = np.zeros((s.H, s.W), np.float32)
    # a picture of some shapes, wrapped round the edges; draw(canvas) works in metres, y up
    def ink(s, draw, wrap=True, aa=True):
        S = skia.Surface.MakeRaster(skia.ImageInfo.Make(s.W, s.H, skia.kRGBA_8888_ColorType, skia.kPremul_AlphaType)); c = S.getCanvas(); c.clear(0)
        for i in ((0, -1, 1) if wrap else (0,)):
            for j in ((0, -1, 1) if wrap else (0,)):
                c.save(); c.translate(0, s.H); c.scale(s.ppm, -s.ppm); c.translate(i * s.w, j * s.h); draw(c); c.restore()
        return np.array(S.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType), np.float32) / 255
    def mask(s, draw, wrap=True): return s.ink(draw, wrap)[..., 3]
    def dist(s, m):
        """metres from the edge, inside a mask, wrapped"""
        p = min(200, s.W // 4, s.H // 4); q = np.pad((m > .5).astype(np.uint8), p, mode='wrap'); return cv2.distanceTransform(q, cv2.DIST_L2, 5)[p:-p, p:-p] / s.ppm
    def paint(s, m, col, k=1.):
        m = (m * k)[..., None]; col = np.float32(lin(hexa(col)) if isinstance(col, str) else col); s.c = s.c * (1 - m) + col * m; return s
    def lay(s, rgba):
        """a coloured drawing over what is there"""
        a = rgba[..., 3:]; c = np.where(a > 1e-3, rgba[..., :3] / np.maximum(a, 1e-3), 0); s.c = s.c * (1 - a) + np.float32(lin(np.clip(c, 0, 1))) * a; return s
    def raise_(s, m, top, edge, round_=1.):
        """lift a mask to `top`, with a rounded shoulder `edge` wide"""
        d = np.clip(s.dist(m) / edge, 0, 1); p = 1 - (1 - d) ** 2 if round_ else d; s.z = np.where(m > .5, np.maximum(s.z, top * p + s.z * (1 - p)), s.z); return s
    def hollow(s, k=.8, r=(.004, .014, .04)):
        """the shade that gathers in the hollows, worked into the colour"""
        a = np.zeros_like(s.z)
        for q in r: a += np.clip((blur(s.z, q * s.ppm) - s.z) / q, 0, 1.2) / len(r)
        s.ao = np.exp(-a * k * 2.2); s.c *= (s.ao[..., None] ** np.float32([1., 1.05, 1.12])); return s
    def age(s, seed, tone=.06, warm=.03, cells=5):
        n, m = noise(s.z.shape, cells, seed), noise(s.z.shape, cells * 5, seed + 1); s.c *= np.exp(tone * (n * .7 + m * .4))[..., None] * np.exp(np.stack([warm * n, 0 * n, -warm * n], -1)); return s
    def slopes(s, k=1.):
        z = np.pad(s.z, 1, mode='wrap'); gx = (z[1:-1, 2:] - z[1:-1, :-2]) * .5 * s.ppm * k; gy = -(z[2:, 1:-1] - z[:-2, 1:-1]) * .5 * s.ppm * k; l = np.sqrt(gx * gx + gy * gy + 1); return -gx / l, -gy / l
    def save(s, path, relief=True, q=90, size=None, k=1.):
        c = (srgb(s.c) * 255 + .5).astype(np.uint8); z = s.z - s.z.min(); s.deep = float(z.max()) or 1e-6; nx, ny = s.slopes(k); r = np.stack([nx * .5 + .5, ny * .5 + .5, z / s.deep], -1); r = (np.clip(r, 0, 1) * 255 + .5).astype(np.uint8)
        if size: c = cv2.resize(c, size, interpolation=cv2.INTER_AREA); r = cv2.resize(r, size, interpolation=cv2.INTER_AREA)
        cv2.imwrite(path + '_c.webp', c[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])
        if relief: cv2.imwrite(path + '_r.webp', r[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, min(96, q + 4)])
        return dict(w=round(s.w, 4), h=round(s.h, 4), deep=round(s.deep, 5), mean=[round(float(v), 4) for v in s.c.mean((0, 1))])

# --- shapes ---
def path(P, close=True):
    p = skia.Path(); p.moveTo(*map(float, P[0]))
    for q in P[1:]: p.lineTo(*map(float, q))
    if close: p.close()
    return p
def fill(c, col='#fff', a=1.): r, g, b = hexa(col if len(col) == 7 else '#ffffff'); return skia.Paint(AntiAlias=True, Color4f=skia.Color4f(r, g, b, a))
def pen(w, col='#ffffff', cap='round', a=1.): p = fill(col, col, a); p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(w); p.setStrokeCap({'round': skia.Paint.kRound_Cap, 'butt': skia.Paint.kButt_Cap, 'square': skia.Paint.kSquare_Cap}[cap]); p.setStrokeJoin(skia.Paint.kRound_Join if cap == 'round' else skia.Paint.kMiter_Join); return p
def star(cx, cy, r, n=8, inner=None, turn=0.):
    """n-pointed star; inner defaults to that of two crossed squares and their kin"""
    inner = inner or r * math.cos(2 * math.pi / n) / math.cos(math.pi / n); return [(cx + (r if k % 2 == 0 else inner) * math.cos(turn + math.pi * k / n), cy + (r if k % 2 == 0 else inner) * math.sin(turn + math.pi * k / n)) for k in range(2 * n)]
def ngon(cx, cy, r, n, turn=0.): return [(cx + r * math.cos(turn + TAU * k / n), cy + r * math.sin(turn + TAU * k / n)) for k in range(n)]
def bez(p0, p1, p2, p3, n=24): t = np.linspace(0, 1, n)[:, None]; p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3)); return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3
def chords(cx, cy, R, n, k, turn=0.): """the star polygon {n/k}: every k-th of n points joined"""; P = ngon(cx, cy, R, n, turn); return [(P[i], P[(i + k) % n]) for i in range(n)]
def rays(cx, cy, r0, r1, n, turn=0.): return [((cx + r0 * math.cos(turn + TAU * i / n), cy + r0 * math.sin(turn + TAU * i / n)), (cx + r1 * math.cos(turn + TAU * i / n), cy + r1 * math.sin(turn + TAU * i / n))) for i in range(n)]
def cells(lines, clip):
    """the pieces into which straight lines cut a shape"""
    L = [LineString(l).intersection(clip) for l in lines]; return [p for p in polygonize(unary_union([l for l in L if not l.is_empty] + [clip.boundary])) if p.area > 1e-8]
def ring(p): return list(p.exterior.coords)[:-1]

# --- star patterns by the method of polygons in contact: from the middle of every side of a tiling two lines run inwards at an angle and meet those of the next side ---
def contact(poly, angle, delta=0.):
    n = len(poly); out = []; P = [np.array(p, float) for p in poly]; c = sum(P) / n; H = []
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]; m = (a + b) / 2; e = (b - a) / np.linalg.norm(b - a); nn = np.array([-e[1], e[0]]); nn = nn if np.dot(c - m, nn) > 0 else -nn
        H.append((m - e * delta, e * math.cos(angle) + nn * math.sin(angle), m + e * delta, -e * math.cos(angle) + nn * math.sin(angle)))
    for i in range(n):
        p, d = H[i][0], H[i][1]; q, f = H[(i + 1) % n][2], H[(i + 1) % n][3]   # the two that lean over the corner between side i and the next
        p, d = H[i][0], H[i][1]; det = -d[0] * f[1] + d[1] * f[0]
        if abs(det) < 1e-9: continue
        r = q - p; t = (-r[0] * f[1] + r[1] * f[0]) / det; x = p + d * t; out += [(tuple(p), tuple(x)), (tuple(x), tuple(q))]
    return out
