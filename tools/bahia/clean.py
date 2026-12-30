"""Takes the grain out of the traced light and lets every chart run over its edge. python clean.py <palace folder> [sets...]  -> light_<set>.npz: e (h, w, 3), d (h/2, w/2, 2): how the light grows towards the right and the top of a chart, as a share of what falls on it."""
import sys, os, json, numpy as np, cv2, bpy
from scipy import ndimage as nd
SETS = ['sky', 'sun1', 'sun2', 'sun3', 'lamp']
def charts(D, W, H):
    """which chart a texel belongs to, and which way it faces; row 0 is v = 0"""
    I = np.full((H, W), -1, np.int32); F = np.concatenate([D[k] for k in D if k.startswith('z_')]); p = np.round(D['U2'] * [W, H] * 16 - 8).astype(np.int32); c = D['C'][F[:, 0]]
    for f, k in zip(F, c): cv2.fillConvexPoly(I, p[f], int(k), shift=4)
    n = np.zeros((D['C'].max() + 1, 3), np.float32); n[D['C']] = D['N']; return I, n
def grow(a, ok, I=None, S=()):
    """what cannot be seen is filled softly from the points of its own chart that can: streaks would pass for drawing. What lies between the charts takes the value of the nearest chart"""
    if I is not None:
        a = a.copy(); ok = ok.copy()
        for k, (sy, sx) in enumerate(S):
            if sy is None: continue
            m = (I[sy, sx] == k) | (I[sy, sx] < 0); o = ok[sy, sx] & (I[sy, sx] == k); t = m & ~o   # the holes of doors and windows too: what lies in them bleeds into the wall when the grain is taken out
            if not o.any() or not t.any(): continue
            q = a[sy, sx].astype(np.float64); ax = tuple(1 for _ in range(a.ndim - 2)); w = o.astype(np.float64); r = q.copy(); left = t.copy()
            for g in (1.2, 2.5, 5, 10, 25, 60, 150):
                b = nd.gaussian_filter(w, g, mode='constant'); hit = left & (b > .04)
                if hit.any(): r[hit] = (nd.gaussian_filter((q * w.reshape(w.shape + ax)), (g, g) + (0,) * len(ax), mode='constant') / np.maximum(b, 1e-9).reshape(b.shape + ax))[hit]; left &= ~hit
                if not left.any(): break
            if left.any(): r[left] = q[o].mean(0)
            a[sy, sx] = np.where(m.reshape(m.shape + ax), r, q); ok[sy, sx] |= m
    i, j = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); return a[i, j]
def calm(a, ok, I, S, soft=0, top=8., spread=6):
    """single sparks (a point far brighter than its surroundings on the same chart) are cut down; soft: how far to blur within the chart"""
    a = a.copy()
    for k, (sy, sx) in enumerate(S):
        if sy is None: continue
        m = ((I[sy, sx] == k) & ok[sy, sx]).astype(np.float32)
        if m.sum() < 4: continue
        q = a[sy, sx]; g = lambda v, r: nd.gaussian_filter(v * m, r, mode='constant') / np.maximum(nd.gaussian_filter(m, r, mode='constant'), 1e-6); y = q.max(-1); lim = top * g(y, spread) + 1e-6; q = q * np.minimum(1, lim / np.maximum(y, 1e-9))[..., None]
        if soft: q = np.stack([g(q[..., i], soft) for i in range(q.shape[-1])], -1)
        a[sy, sx] = np.where(m[..., None] > 0, q, a[sy, sx])
    return a
def seen(D, J, I, W, H, near=.13, deep=.5):
    """which texels can be seen at all: not those buried behind a panel, a door leaf or a moulding. Their black would creep out from under the edge"""
    from mathutils.bvhtree import BVHTree
    kept = f'{sys.argv[1]}/seen_{W}.npy'
    if os.path.exists(kept) and os.path.getmtime(kept) > os.path.getmtime(sys.argv[1] + '/palace.npz'): return np.load(kept)
    F = np.concatenate([D[k] for k in D if k.startswith('z_')]); C = D['C'][F[:, 0]]; uv = D['U2'] * [W, H] - .5; P = np.zeros((H, W, 3), np.float32); got = np.zeros((H, W), bool); n = np.zeros((H, W, 3), np.float32)
    for f, c in zip(F, C):
        a, b, d = uv[f]; x0, y0 = np.maximum(np.floor(uv[f].min(0) - .6), 0).astype(int); x1, y1 = np.minimum(np.ceil(uv[f].max(0) + .6), [W - 1, H - 1]).astype(int); det = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])
        if abs(det) < 1e-9: continue
        y, x = np.mgrid[y0:y1 + 1, x0:x1 + 1]; s = ((x - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (y - a[1])) / det; t = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det; m = (s > -.02) & (t > -.02) & (s + t < 1.02) & (I[y, x] == c)
        if m.any(): p, q, r = D['P'][f]; P[y[m], x[m]] = p + s[m][:, None] * (q - p) + t[m][:, None] * (r - p); got[y[m], x[m]] = True; g = D['N'][f].sum(0); n[y[m], x[m]] = g / max(np.linalg.norm(g), 1e-9)
    thin = {J['layers'].index(k) for k in ('w_lattice', 'g_iron') if k in J['layers']}; T = BVHTree.FromPolygons(D['P'].tolist(), F[~np.isin(D['L'][F[:, 0]], list(thin))].tolist()); hid = np.zeros((H, W), bool); ys, xs = np.nonzero(got); p = (P + n * .003)[ys, xs].tolist(); d = n[ys, xs].tolist(); ray = T.ray_cast; o = np.zeros(len(p), bool)
    for i in range(len(p)):
        _, k, _, l = ray(p[i], d[i], deep)
        if l is not None and (l < (.34 if abs(d[i][1]) < .5 and -.2 < p[i][1] < 3.6 else near) or k[0] * d[i][0] + k[1] * d[i][1] + k[2] * d[i][2] > .05): o[i] = True
    hid[ys, xs] = o; print('hidden texels', int(o.sum()), 'of', len(o), flush=True); v = ~hid
    for k, sl in enumerate(nd.find_objects(I + 1)):   # one more texel round what is hidden, on the same chart, where there is room for it
        if sl is None: continue
        m = I[sl] == k; q = hid[sl] & m
        if q.any() and min(q.shape) > 5: v[sl] &= ~(nd.binary_dilation(q) & m)
    np.save(kept, v); return v
def even(a, I, S, spread=3.5, tint=0):
    """mouldings narrower than three texels get one light across their width"""
    for k, (sy, sx) in enumerate(S):
        if sy is None: continue
        h, w = sy.stop - sy.start, sx.stop - sx.start; ax = 0 if h <= w else 1
        if min(h, w) >= 8 and a.shape[2] == 3 and tint:   # the colour of the light changes slowly; what flickers in it is grain
            q = a[sy, sx]; m = (I[sy, sx] == k).astype(np.float32); y = q @ np.float32([.2126, .7152, .0722]); g = lambda v: nd.gaussian_filter(v * m, tint, mode='constant'); b = np.maximum(g(y), 1e-7); c = np.stack([g(q[..., i]) / b for i in range(3)], -1); a[sy, sx] = np.where(m[..., None] > 0, y[..., None] * c, q); continue
        if min(h, w) > 3 or max(h, w) < 2: continue
        q = a[sy, sx]; m = (I[sy, sx] == k)[..., None].astype(np.float32); v = (q * m).sum(ax) / np.maximum(m.sum(ax), 1e-3); v = nd.gaussian_filter1d(v, spread, axis=0, mode='nearest'); a[sy, sx] = np.where(m > 0, np.expand_dims(v, ax), q)
    return a
def rim(a, ok, I, S, reach=3, lo=.78, hi=1.25):
    """along the edge of what stands before a wall (a frame, an open leaf, a band) half a point sees nothing: there the light may not fall far from that of the open wall a hand further on, or it looks like soot"""
    for k, (sy, sx) in enumerate(S):
        if sy is None or min(sy.stop - sy.start, sx.stop - sx.start) < 5: continue
        m = I[sy, sx] == k; big = min(m.shape) >= 14; bad = (m & ~ok[sy, sx]) if not big else ~(m & ok[sy, sx]); bad = np.pad(bad, 1, constant_values=big)
        if not bad.any(): continue
        near = nd.binary_dilation(bad, iterations=reach)[1:-1, 1:-1] & m; far = m & ~near
        if far.sum() < 12: continue
        q = a[sy, sx]; w = far.astype(np.float32); y = q.max(-1); s = np.zeros_like(y); left = near.copy()
        for g in (2.5, 6, 15, 40):
            b = nd.gaussian_filter(w, g, mode='constant'); hit = left & (b > .03)
            if hit.any(): s[hit] = (nd.gaussian_filter(y * w, g, mode='constant') / np.maximum(b, 1e-9))[hit]; left &= ~hit
        s[left] = y[left]; f = np.clip(y, s * lo, s * hi) / np.maximum(y, 1e-7); a[sy, sx] = np.where(near[..., None], q * np.minimum(f, 6.)[..., None], q)
    return a
class Denoise:
    def __init__(s, W, H, alb, nor):
        s.W, s.H = W, H; sc = s.sc = bpy.context.scene; t = bpy.data.node_groups.new('clean', 'CompositorNodeTree'); sc.compositing_node_group = t; t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); o = t.nodes.new('NodeGroupOutput'); d = t.nodes.new('CompositorNodeDenoise'); s.im = {}
        for k, a in (('Image', None), ('Albedo', alb), ('Normal', nor)):
            im = bpy.data.images.new(k, W, H, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; n = t.nodes.new('CompositorNodeImage'); n.image = im; t.links.new(n.outputs[0], d.inputs[k]); s.im[k] = im
            if a is not None: s.put(k, a)
        d.inputs['HDR'].default_value = True; t.links.new(d.outputs[0], o.inputs[0]); r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100; r.use_compositing = True; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.image_settings.color_mode = 'RGB'; r.engine = 'CYCLES'; sc.cycles.samples = 1; sc.view_settings.view_transform = 'Raw'
        cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'MESH']
    def put(s, k, a): s.im[k].pixels.foreach_set(np.concatenate([a, np.ones_like(a[..., :1])], -1).astype(np.float32).ravel()); s.im[k].update()
    def __call__(s, a, tmp=None):
        tmp = tmp or f'/tmp/clean_{os.getpid()}.exr';         s.put('Image', a); s.sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(tmp); im.colorspace_settings.name = 'Non-Color'; o = np.empty(s.W * s.H * 4, np.float32); im.pixels.foreach_get(o); bpy.data.images.remove(im); os.remove(tmp); return o.reshape(s.H, s.W, 4)[..., :3]
if __name__ == '__main__':
    pal = sys.argv[1]; D = {k: v for k, v in np.load(pal + '/palace.npz').items()}; J = json.load(open(pal + '/palace.json')); W, H = J['atlas'][:2]; w, h = W // 2, H // 2; rng = np.random.default_rng(3); G = {}
    if sys.argv[2:] == ['seen']: W, H = J['atlas'][:2]; seen(D, J, charts(D, W, H)[0], W, H); sys.exit()
    for k in sys.argv[2:] or SETS:
        B = np.load(f'{pal}/bake_{k}.npz'); W, H = B['e'].shape[1], B['e'].shape[0]; w, h = W // 2, H // 2; out = {}
        for tag, q, m in (('e', 1, (W, H)), ('d', 2, (w, h))):
            if (tag, m) not in G: I, n = charts(D, *m); shade = rng.uniform(.25, .95, (len(n), 3)).astype(np.float32); G[tag, m] = I, n, shade, None; S = [s if s else (None, None) for s in nd.find_objects(I + 1)]; box_ = {**globals().get('box_', {}), tag: S}; vis = seen(D, J, I, W, H) if tag == 'e' else vis
            I, n, shade, dn = G[tag, m]
            if tag == 'e': raw = [B['e'][..., :3]]; ok = (B['e'][..., 3] > .5) & vis
            else: raw = [np.repeat(B[c][..., None], 3, -1) for c in 'uvn']; ok = cv2.resize(((B['e'][..., 3] > .5) & vis).astype(np.float32), m, interpolation=cv2.INTER_AREA) > .3
            ok &= I >= 0; cov = B['e'][..., 3] > .5; cov = cov if tag == 'e' else cv2.resize(cov.astype(np.float32), m, interpolation=cv2.INTER_AREA) > .3
            for c_, sl in enumerate(box_[tag]):   # a sliver of which nothing counts as seen keeps its own light, it must not borrow that of a neighbour
                if sl and sl[0] is not None:
                    q_ = I[sl] == c_
                    if not (ok[sl] & q_).any(): ok[sl] |= q_ & cov[sl]
            J_ = grow(I, ok); R = []
            if dn is None: bpy.ops.wm.read_factory_settings(use_empty=True); dn = Denoise(*m, shade[J_], n[J_])
            for a in raw: a = np.nan_to_num(a, posinf=0); lim = np.percentile(a[ok], 99.95); b_ = box_[tag]; a = np.maximum(dn(grow(calm(np.minimum(a, lim), ok, I, b_), ok, I, b_)), 0); a = calm(a, ok, I, b_, 0 if tag == 'e' else 2.2, 1e3); g_ = grow(a, ok, I, b_); g_ = rim(g_, ok, I, b_) if tag == 'e' else g_; R.append(grow(even(g_, I, b_, tint=14 if tag == 'e' else 0), ok | (I >= 0)))
            if tag == 'e': out['e'] = R[0].astype(np.float16)
            else:
                u, v, e = (r[..., 0] for r in R); f = np.clip(e, 1e-4, None); d = np.stack([u, v], -1); d = (d - e[..., None] * .8536) / .7071 / f[..., None]; d[e < 2e-4] = 0; out['d'] = np.clip(d, -1, 1).astype(np.float16)
        np.savez(f'{pal}/light_{k}.npz', **out); print(k, 'max', float(out['e'].max()), 'mean', float(out['e'].mean()), flush=True)
