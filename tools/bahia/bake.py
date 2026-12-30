"""The light of the palace, traced once and kept. python bake.py <ornament> <palace folder> <set> [samples] [scale]
sets: sky, sun1, sun2, sun3 (only what the sun sends on from wall to wall; the sun itself is live), lamp. For each: how much light, and (at half the size) how much more or less there would be if the wall leaned to its right or upwards."""
import sys, time, numpy as np, bpy
from light import *
HOURS = dict(sun1=7.9, sun2=11.2, sun3=16.9)
def leaning(M, uv='lm', a=0., b=0.):
    """every material turns its face by 45 degrees along the chart"""
    for m in M:
        t = m.node_tree; n = t.nodes; d = n['D']
        for l in list(d.inputs['Normal'].links): t.links.remove(l)
        if a or b: q = n.get('NM') or n.new('ShaderNodeNormalMap'); q.name = 'NM'; q.uv_map = uv; q.inputs['Strength'].default_value = 1; q.inputs['Color'].default_value = (.5 + .5 * a, .5 + .5 * b, .5 + .5 * math.sqrt(max(0, 1 - a * a - b * b)), 1); t.links.new(q.outputs[0], d.inputs['Normal'])
def bake(ob, name, w, h, samples, passes, seed=1):
    im = bpy.data.images.new(name, w, h, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (0, 0, 0, 0)
    for m in ob.data.materials: n = m.node_tree.nodes; t = n.get('T') or n.new('ShaderNodeTexImage'); t.name = 'T'; t.image = im; n.active = t
    s = bpy.context.scene; s.cycles.samples = samples; s.cycles.seed = seed; bpy.context.view_layer.objects.active = ob; [o.select_set(o == ob) for o in bpy.data.objects]; ob.data.uv_layers.active = ob.data.uv_layers['lm']; t = time.time(); bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes, margin=0, use_clear=True, uv_layer='lm'); a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); print(name, round(time.time() - t, 1), 's', flush=True); bpy.data.images.remove(im); return a.reshape(h, w, 4)
if __name__ == '__main__':
    _, orn, pal, kind = sys.argv[:4]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 48; k = float(sys.argv[5]) if len(sys.argv) > 5 else 1; s = scene(N); ob, J, D = load(orn, pal); trees(J); ground(); W, H = J['atlas'][:2]; W, H = int(W * k), int(H * k); s.cycles.sample_clamp_indirect = 6
    if kind == 'sky': world(s, (1, 1, 1), 1.); P = {'DIRECT', 'INDIRECT'}
    elif kind == 'lamp': world(s, (0, 0, 0), 0); lamps(J); P = {'DIRECT', 'INDIRECT'}
    else: world(s, (0, 0, 0), 0); o = sunlight(HOURS[kind]); o.data.color = (1, 1, 1); o.data.energy = 1; P = {'INDIRECT'}
    out = dict(e=bake(ob, kind, W, H, N, P)[..., :4].astype(np.float32)); r = math.sin(math.radians(45))
    for q, (a, b) in dict(u=(r, 0), v=(0, r), n=(0, 0)).items(): leaning(ob.data.materials, a=a, b=b); g = bake(ob, kind + q, W // 2, H // 2, max(8, N * 3 // 4), P, 2); out[q] = (g[..., :3] @ np.float32([.2126, .7152, .0722]))
    np.savez(f'{pal}/bake_{kind}.npz', **out)
