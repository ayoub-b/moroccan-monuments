"""Packs the palace for the browser. python export.py <ornament> <palace folder> <out folder> [mesh] [sheets] [light] [town]
mesh.json    points, faces and what they are made of (base64)          sheets_*.webp  ornament: colour, and grey pictures of slope and height, 1024 and 512 pixels a sheet
light*.webp  the traced light, five sets below one another             floor.webp      the same light on the floors, seen from above, for the animals
town.json    the houses round the palace, from the Marrakech model, turned into this palace's axes"""
import sys, os, json, math, base64, numpy as np, cv2
SETS = ['sky', 'sun1', 'sun2', 'sun3', 'lamp']; G = 4.; COLS = 6
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
def exact(p, a):
    from PIL import Image
    Image.fromarray(a).save(p, 'WEBP', lossless=True, quality=70, method=4); print(os.path.basename(p), a.shape, os.path.getsize(p) // 1024, 'KB')
def webp(p, a, q): cv2.imwrite(p, a, [cv2.IMWRITE_WEBP_QUALITY, q]); print(os.path.basename(p), a.shape, os.path.getsize(p) // 1024, 'KB')
def mesh(pal, out):
    D = np.load(pal + '/palace.npz'); J = json.load(open(pal + '/palace.json')); P, N, UV, U2, L, T, C = (D[k] for k in ('P', 'N', 'UV', 'U2', 'L', 'T', 'C')); zones = [k for k in D.files if k.startswith('z_')]; F = np.concatenate([D[k] for k in zones])
    n = C.max() + 1; lo = np.full((n, 2), 1e9); hi = -lo; np.minimum.at(lo, C, UV); np.maximum.at(hi, C, UV); UV = UV - np.round((lo + hi) / 2)[C]     # a chart keeps its place in the pattern and only moves by whole repeats
    pos = np.round(P * [200, 1000, 200]).astype(np.int32); assert np.abs(pos).max() < 32768, np.abs(pos).max(0)
    v = dict(n=len(P), pos=b64(pos.astype('<i2')), nor=b64(np.round(N * 127).astype(np.int8)), layer=b64(L.astype(np.uint8)), tint=b64(np.clip(np.round(T * 160), 0, 255).astype(np.uint8)), uv=b64(UV.astype('<f4')), lm=b64(np.round(U2 * 65535).astype('<u2')), tri=b64(F.astype('<u4')), scale=[1 / 200, 1 / 1000, 1 / 200])
    J['mesh'] = v; J['zones'] = {k[2:]: len(D[k]) for k in zones}; json.dump(J, open(out + '/palace.json', 'w'), separators=(',', ':')); print('palace.json', os.path.getsize(out + '/palace.json') // 1024, 'KB')
def sheets(orn, pal, out):
    J = json.load(open(pal + '/palace.json')); L = J['layers']; rows = math.ceil(len(L) / COLS)
    for S, tag, qc, qr in ((1024, '', 84, 80), (512, '_s', 82, 78)):
        n = 12
        for part in range(0, len(L), n):
            c = np.zeros((S * n, S, 3), np.uint8); r = np.zeros((S * n, S * 3), np.uint8); r[:, :S * 2] = 128; r[:, S * 2:] = 255
            for i, l in enumerate(L[part:part + n]):
                f = f'{orn}/{l}_c.webp'; y = slice(i * S, (i + 1) * S)
                if not os.path.exists(f): c[y] = 255; continue
                a = cv2.imread(f); q = cv2.INTER_AREA if a.shape[0] > S else cv2.INTER_CUBIC; c[y] = cv2.resize(a, (S, S), interpolation=q); b = cv2.imread(f'{orn}/{l}_r.webp') if os.path.exists(f'{orn}/{l}_r.webp') else None
                if b is not None: b = cv2.resize(b, (S, S), interpolation=q); [r.__setitem__((y, slice(k * S, (k + 1) * S)), b[..., 2 - k]) for k in range(3)]
            webp(f'{out}/colour{part // n}{tag}.webp', c, qc); webp(f'{out}/relief{part // n}{tag}.webp', r, qr)
def light(pal, out):
    J = json.load(open(pal + '/palace.json')); D = np.load(pal + '/palace.npz'); E, U, V, top = [], [], [], []
    for k in SETS:
        if os.path.exists(f'{pal}/bake_{k}.npz') and os.path.getmtime(f'{pal}/light_{k}.npz') < os.path.getmtime(f'{pal}/bake_{k}.npz') and '--flat' not in sys.argv: sys.exit(f'stopped: light_{k} is older than its bake, run clean.py {k}')
        z = np.load(f'{pal}/light_{k}.npz'); e = z['e'].astype(np.float32)[::-1]; d = z['d'].astype(np.float32)[::-1]; m = float(np.percentile(e, 99.93)); top.append(round(m, 5)); E.append(np.clip(e / m, 0, 1) ** (1 / G)); U.append(d[..., 0] * .5 + .5); V.append(d[..., 1] * .5 + .5)
    rng = np.random.default_rng(1); H, W = E[0].shape[:2]; used = min(H, math.ceil(J['atlas'][3] / 2048 * H / 64) * 64) if J['atlas'][3] else H; J['light'] = dict(max=top, gamma=G, h=used / H)
    q8 = lambda a: np.clip(np.floor(a * 255 + rng.random(a.shape)), 0, 255).astype(np.uint8)
    for s, tag, q in ((1, '', 97), (2, '_s', 97)):
        rz = lambda a, k: a if k == 1 else cv2.resize(a, (a.shape[1] // k, a.shape[0] // k), interpolation=cv2.INTER_AREA)
        for i, k in enumerate(SETS): a = rz(E[i][H - used:], s); exact(f'{out}/light_{k}{tag}.webp', np.clip(np.round(a * 255), 0, 255).astype(np.uint8)) if k in ('sky', 'lamp') else webp(f'{out}/light_{k}{tag}.webp', q8(a)[..., ::-1], q)   # what lights the rooms by day and by night is kept to the last step: any loss is a stain on a white wall
        webp(f'{out}/lean{tag}.webp', np.concatenate([np.hstack([q8(rz(U[i][(H - used) // 2:], s)), q8(rz(V[i][(H - used) // 2:], s))]) for i in range(len(SETS))]), 84)
    # the floors from above, a cell of half a metre
    x0, z0, c, w, h = J.get('grid', (-136, -60, .5, 340, 224)); deep = J.get('deep'); F = np.concatenate([D[k] for k in D.files if k.startswith('z_')]); P, N, U2 = D['P'], D['N'], D['U2']; a, b, cc = (P[F[:, i]] for i in range(3)); f = (N[F[:, 0], 1] > .9) & (np.maximum(np.maximum(a[:, 1], b[:, 1]), cc[:, 1]) < 1.); F = F[f]; a, b, cc = a[f], b[f], cc[f]
    low = a[:, 1] < (deep if deep is not None else -1e9); u = b - a; v = cc - a; A = .5 * np.abs(u[:, 0] * v[:, 2] - u[:, 2] * v[:, 0]); n = np.clip(np.ceil(A / .02), 1, 200000).astype(int); idx = np.repeat(np.arange(len(F)), n); r1, r2 = rng.random(len(idx)), rng.random(len(idx)); s = np.sqrt(r1); W3 = np.stack([1 - s, s * (1 - r2), s * r2], 1); p = np.einsum('ij,ijk->ik', W3, P[F[idx]]); t = np.einsum('ij,ijk->ik', W3, U2[F[idx]]); i = ((p[:, 0] - x0) / c).astype(int); j = ((p[:, 2] - z0) / c).astype(int); ok = (i >= 0) & (j >= 0) & (i < w) & (j < h);
    for q in J['rooms'] if deep is not None else []:   # the steps down: what counts there is the light on the steps, not on the paving over the vault
        if q['name'] in ('stair', 'way'): ok &= ~((p[:, 0] > q['x0'] - .3) & (p[:, 0] < q['x1'] + .3) & (p[:, 2] > q['z0'] - .3) & (p[:, 2] < q['z1'] + .3) & (p[:, 1] > -.06))
    low = low[idx][ok]; i_, j_, t_ = i[ok], j[ok], t[ok]; R = []; from scipy import ndimage as nd
    for part, k in [(q, k) for q in range(1 if deep is None else 2) for k in range(len(SETS))]:   # a palace with rooms under the ground has two such maps, one below the other
        s = low == bool(part); i, j, t = i_[s], j_[s], t_[s]; cnt = np.zeros((h, w)); np.add.at(cnt, (j, i), 1); near, (jj, ii) = nd.distance_transform_edt(cnt == 0, return_indices=True)
       
        e = E[k]; q = e[np.clip(((1 - t[:, 1]) * H).astype(int), 0, H - 1), np.clip((t[:, 0] * W).astype(int), 0, W - 1)] ** G; g = np.zeros((h, w, 3)); np.add.at(g, (j, i), q); g = g / np.maximum(cnt, 1)[..., None]; R.append(np.clip(g[jj, ii], 0, 1) ** (1 / G))
    webp(out + '/floor.webp', q8(np.concatenate(R))[..., ::-1], 92); J['floor'] = dict(x=x0, z=z0, cell=c, w=w, h=h); K = json.load(open(out + '/palace.json')); K.update(light=J['light'], floor=J['floor']); json.dump(K, open(out + '/palace.json', 'w'), separators=(',', ':'))
def town(out, R=1250, pal=None):
    from shapely.geometry import Polygon; J = json.load(open(pal + '/palace.json')) if pal else {}; ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); b = base64.b64decode(json.load(open(ROOT + '/public/data/marrakech/city.json'))); KM = (-7.99359, 31.62412); kx = 111320 * math.cos(math.radians(KM[1])); ky = 110870; t = math.radians(21.4); C, S = math.cos(t), math.sin(t); q = math.radians(J.get('turn', 16.2)); c, s = math.cos(q), math.sin(q); ox = (KM[0] + 7.9820) * 111320 * math.cos(math.radians(31.6216)); oy = (KM[1] - 31.6216) * ky; E0, N0 = J.get('at') or (41.8325 - ox, 9.59 - oy)
    def here(u, v):   # the Koutoubia's axes -> metres east and north of the palace's point -> the palace's axes
        e = 29.3 + u * C - v * S - E0; n = -3.7 + u * S + v * C - N0; return e * c + n * s, -e * s + n * c
    o = 0; keep = bytearray(); n = 0; OUT = Polygon([(a, b) for a, b in J['outline']]); own = OUT.buffer(-1.0)
    while o < len(b):
        k, tag = np.frombuffer(b, '<u2', 2, o); base = np.frombuffer(b, '<i2', 1, o + 4)[0]; ht = np.frombuffer(b, '<u2', 1, o + 6)[0]; p = np.frombuffer(b, '<i2', 2 * k, o + 8).reshape(-1, 2) / 10; o += 8 + 4 * int(k); x, y = here(p[:, 0], p[:, 1])
        if math.hypot(x.mean(), y.mean()) > R: continue
        g = Polygon(np.stack([x, -y], 1)).buffer(0)
        if g.is_empty or g.intersection(own).area > .12 * g.area: continue
        g = g.difference(OUT)
        if g.is_empty: continue
        for g in (g.geoms if hasattr(g, 'geoms') else [g]):
            if g.area < 6: continue
            r = np.array(g.exterior.coords)[:-1]; keep += np.array([len(r), tag], '<u2').tobytes() + np.array([0], '<i2').tobytes() + np.array([ht], '<u2').tobytes() + np.round(np.stack([r[:, 0], -r[:, 1]], 1) * 10).astype('<i2').tobytes(); n += 1
    m = here(0, 0); json.dump(base64.b64encode(bytes(keep)).decode(), open(out + '/town.json', 'w')); print('houses', n, os.path.getsize(out + '/town.json') // 1024, 'KB; the Koutoubia stands at', round(m[0], 1), round(-m[1], 1))
if __name__ == '__main__':
    orn, pal, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); W = sys.argv[4:] or ['mesh', 'sheets', 'light', 'town']
    if 'mesh' in W: mesh(pal, out)
    if 'sheets' in W: sheets(orn, pal, out)
    if 'light' in W: light(pal, out)
    if 'town' in W: town(out, pal=pal)
