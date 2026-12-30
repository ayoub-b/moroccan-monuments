"""Takes the grain out of the traced light and lets every chart run over its edge. python clean.py <palace folder> [sets...]  -> light_<set>.npz: e (h, w, 3), d (h/2, w/2, 2): how the light grows towards the right and the top of a chart, as a share of what falls on it."""
import sys, os, json, numpy as np, cv2, bpy
from scipy import ndimage as nd
SETS = ['sky', 'sun1', 'sun2', 'sun3', 'lamp']
def charts(D, W, H):
    """which chart a texel belongs to, and which way it faces; row 0 is v = 0"""
    I = np.full((H, W), -1, np.int32); F = np.concatenate([D[k] for k in D.files if k.startswith('z_')]); p = np.round(D['U2'] * [W, H] * 16 - 8).astype(np.int32); c = D['C'][F[:, 0]]
    for f, k in zip(F, c): cv2.fillConvexPoly(I, p[f], int(k), shift=4)
    n = np.zeros((D['C'].max() + 1, 3), np.float32); n[D['C']] = D['N']; return I, n
def grow(a, ok, r=8):
    """what lies outside takes the value of the nearest texel inside"""
    d, (i, j) = nd.distance_transform_edt(~ok, return_indices=True); return a[i, j]
class Denoise:
    def __init__(s, W, H, alb, nor):
        s.W, s.H = W, H; sc = s.sc = bpy.context.scene; t = bpy.data.node_groups.new('clean', 'CompositorNodeTree'); sc.compositing_node_group = t; t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); o = t.nodes.new('NodeGroupOutput'); d = t.nodes.new('CompositorNodeDenoise'); s.im = {}
        for k, a in (('Image', None), ('Albedo', alb), ('Normal', nor)):
            im = bpy.data.images.new(k, W, H, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; n = t.nodes.new('CompositorNodeImage'); n.image = im; t.links.new(n.outputs[0], d.inputs[k]); s.im[k] = im
            if a is not None: s.put(k, a)
        d.inputs['HDR'].default_value = True; t.links.new(d.outputs[0], o.inputs[0]); r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100; r.use_compositing = True; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.image_settings.color_mode = 'RGB'; r.engine = 'CYCLES'; sc.cycles.samples = 1; sc.view_settings.view_transform = 'Raw'
        cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'MESH']
    def put(s, k, a): s.im[k].pixels.foreach_set(np.concatenate([a, np.ones_like(a[..., :1])], -1).astype(np.float32).ravel()); s.im[k].update()
    def __call__(s, a, tmp='/tmp/clean.exr'):
        s.put('Image', a); s.sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(tmp); im.colorspace_settings.name = 'Non-Color'; o = np.empty(s.W * s.H * 4, np.float32); im.pixels.foreach_get(o); bpy.data.images.remove(im); os.remove(tmp); return o.reshape(s.H, s.W, 4)[..., :3]
if __name__ == '__main__':
    pal = sys.argv[1]; D = np.load(pal + '/palace.npz'); J = json.load(open(pal + '/palace.json')); W, H = J['atlas'][:2]; w, h = W // 2, H // 2; rng = np.random.default_rng(3); G = {}
    for k in sys.argv[2:] or SETS:
        B = np.load(f'{pal}/bake_{k}.npz'); W, H = B['e'].shape[1], B['e'].shape[0]; w, h = W // 2, H // 2; out = {}
        for tag, q, m in (('e', 1, (W, H)), ('d', 2, (w, h))):
            if (tag, m) not in G: I, n = charts(D, *m); shade = rng.uniform(.25, .95, (len(n), 3)).astype(np.float32); G[tag, m] = I, n, shade, None
            I, n, shade, dn = G[tag, m]
            if tag == 'e': raw = [B['e'][..., :3]]; ok = B['e'][..., 3] > .5
            else: raw = [np.repeat(B[c][..., None], 3, -1) for c in 'uvn']; ok = cv2.resize((B['e'][..., 3] > .5).astype(np.float32), m, interpolation=cv2.INTER_AREA) > .3
            ok &= I >= 0; J_ = grow(I, ok); R = []
            if dn is None: bpy.ops.wm.read_factory_settings(use_empty=True); dn = Denoise(*m, shade[J_], n[J_])
            for a in raw: a = np.nan_to_num(a, posinf=0); lim = np.percentile(a[ok], 99.95); R.append(grow(np.maximum(dn(grow(np.minimum(a, lim), ok)), 0), ok))
            if tag == 'e': out['e'] = R[0].astype(np.float16)
            else:
                u, v, e = (r[..., 0] for r in R); f = np.clip(e, 1e-4, None); d = np.stack([u, v], -1); d = (d - e[..., None] * .8536) / .7071 / f[..., None]; d[e < 2e-4] = 0; out['d'] = np.clip(d, -1, 1).astype(np.float16)
        np.savez(f'{pal}/light_{k}.npz', **out); print(k, 'max', float(out['e'].max()), 'mean', float(out['e'].mean()), flush=True)
