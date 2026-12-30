"""The palace in Blender's path tracer (pip install bpy). As a library: load(). As a script: pictures to check the plan by.
python light.py look <ornament> <palace folder> <out.png> x,y,z tx,ty,tz [hour] [samples] [fov] [w,h]"""
import sys, json, math, os, warnings, numpy as np, bpy
warnings.filterwarnings('ignore')
from mathutils import Vector
LAT, DECL, TURN = math.radians(31.62), math.radians(5.), math.radians(16.2)
OPEN = ('w_lattice', 'g_iron')
def sun(hour):
    """as core/sky.js: solar time, x along the palace, z towards its south side"""
    H = (hour - 12) * math.pi / 12; up = math.sin(LAT) * math.sin(DECL) + math.cos(LAT) * math.cos(DECL) * math.cos(H); e = -math.cos(DECL) * math.sin(H); n = math.cos(LAT) * math.sin(DECL) - math.sin(LAT) * math.cos(DECL) * math.cos(H); v = np.array([e * math.cos(TURN) + n * math.sin(TURN), up, e * math.sin(TURN) - n * math.cos(TURN)]); return v / np.linalg.norm(v)
def power(y): m = 1 / (max(y, 0) + .15 * (93.885 - math.degrees(math.acos(max(-.02, y)))) ** -1.253); return np.array([math.exp(-.052 * m), math.exp(-.118 * m), math.exp(-.245 * m)]) * 9.5
B = lambda p: (float(p[0]), float(-p[2]), float(p[1]))
def scene(samples=32):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.max_bounces = 10; c.diffuse_bounces = 8; c.glossy_bounces = 2; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False; c.use_adaptive_sampling = False; s.view_settings.view_transform = 'Standard'; s.render.threads_mode = 'AUTO'; return s
def world(s, rgb, k=1.):
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; n = w.node_tree.nodes; n.clear(); o = n.new('ShaderNodeOutputWorld'); b = n.new('ShaderNodeBackground'); b.inputs[0].default_value = (*rgb, 1); b.inputs[1].default_value = k; w.node_tree.links.new(b.outputs[0], o.inputs[0]); return b
def materials(orn, J, T, L, rich):
    """one material for every pair of layer and tint"""
    key = np.round(np.concatenate([L[:, None], T], 1), 2); U, inv = np.unique(key, axis=0, return_inverse=True); M = []
    for u in U:
        l = J['layers'][int(u[0])]; tint = u[1:]; sh = J['sheets'][l]; m = bpy.data.materials.new(l); m.use_nodes = True; t = m.node_tree; n = t.nodes; n.clear(); o = n.new('ShaderNodeOutputMaterial'); d = n.new('ShaderNodeBsdfDiffuse'); d.name = 'D'; mean = np.clip(np.array(sh['mean']) * tint, .004, .86); d.inputs[0].default_value = (*map(float, mean), 1); out = d.outputs[0]; uv = n.new('ShaderNodeUVMap'); uv.uv_map = 'uv'
        if l == 'm_lamp': tp = n.new('ShaderNodeBsdfTransparent'); tp.inputs[0].default_value = (.9, .86, .78, 1); out = tp.outputs[0]   # the lantern's glass lets its lamp through
        elif rich or l == 'm_glass':
            im = n.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(f'{orn}/{l}_c.webp', check_existing=True); t.links.new(uv.outputs[0], im.inputs[0]); mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; t.links.new(im.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*map(float, tint), 1); t.links.new(mx.outputs[2], d.inputs[0])
            if l == 'm_glass': tr = n.new('ShaderNodeBsdfTranslucent'); t.links.new(im.outputs[0], tr.inputs[0]); a = n.new('ShaderNodeAddShader'); t.links.new(tr.outputs[0], a.inputs[0]); t.links.new(d.outputs[0], a.inputs[1]); out = tr.outputs[0]
            elif rich:
                r = n.new('ShaderNodeTexImage'); r.image = bpy.data.images.load(f'{orn}/{l}_r.webp', check_existing=True); r.image.colorspace_settings.name = 'Non-Color'; t.links.new(uv.outputs[0], r.inputs[0]); sp = n.new('ShaderNodeSeparateColor'); t.links.new(r.outputs[0], sp.inputs[0]); bu = n.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = sh['deep']; bu.inputs['Strength'].default_value = 1; t.links.new(sp.outputs[2], bu.inputs['Height']); t.links.new(bu.outputs[0], d.inputs['Normal'])
                if l[0] in 'zfr' and l != 'f_bejmat': g = n.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .18; f = n.new('ShaderNodeFresnel'); f.inputs[0].default_value = 1.45; q = n.new('ShaderNodeMixShader'); t.links.new(f.outputs[0], q.inputs[0]); t.links.new(d.outputs[0], q.inputs[1]); t.links.new(g.outputs[0], q.inputs[2]); out = q.outputs[0]
        if l in OPEN:
            r = n.new('ShaderNodeTexImage'); r.image = bpy.data.images.load(f'{orn}/{l}_r.webp', check_existing=True); r.image.colorspace_settings.name = 'Non-Color'; t.links.new(uv.outputs[0], r.inputs[0]); sp = n.new('ShaderNodeSeparateColor'); t.links.new(r.outputs[0], sp.inputs[0]); gt = n.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .3; t.links.new(sp.outputs[2], gt.inputs[0]); tp = n.new('ShaderNodeBsdfTransparent'); q = n.new('ShaderNodeMixShader'); t.links.new(gt.outputs[0], q.inputs[0]); t.links.new(tp.outputs[0], q.inputs[1]); t.links.new(out, q.inputs[2]); out = q.outputs[0]
        t.links.new(out, o.inputs[0]); M.append(m)
    return M, inv.ravel()
def load(orn, pal, rich=False):
    D = np.load(pal + '/palace.npz'); J = json.load(open(pal + '/palace.json')); P, N = D['P'], D['N']; F = np.concatenate([D[k] for k in D.files if k.startswith('z_')]); me = bpy.data.meshes.new('palace'); V = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(len(F)) * 3); me.polygons.foreach_set('loop_total', np.full(len(F), 3))
    for name, a in (('uv', D['UV']), ('lm', D['U2'])): l = me.uv_layers.new(name=name); l.data.foreach_set('uv', a[F.ravel()].astype(np.float32).ravel())
    M, inv = materials(orn, J, D['T'], D['L'], rich); [me.materials.append(m) for m in M]; me.polygons.foreach_set('material_index', inv[F[:, 0]]); me.update(); n = np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1); me.normals_split_custom_set(n[F.ravel()].tolist()); ob = bpy.data.objects.new('palace', me); bpy.context.scene.collection.objects.link(ob); ob['kinds'] = len(M); globals().update(TURN=math.radians(J.get('turn', 16.2)), OUTSIDE=tuple(J.get('outside', OUTSIDE))); return ob, J, D
OUTSIDE = ('lane', 'small', 'riad', 'great', 'little', 'roof', 'fore', 'port_w', 'port_e')
def split(ob, D):
    """the courts get materials of their own, so that they can be traced with fewer rays than the rooms"""
    me = ob.data; k = len(me.materials); [me.materials.append(m.copy()) for m in list(me.materials)]; out = np.concatenate([np.full(len(D[z]), z[2:] in OUTSIDE) for z in D.files if z.startswith('z_')]); i = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', i); me.polygons.foreach_set('material_index', i + k * out); me.update(); return k
def trees(J, dens=.55):
    """crowns that shade the courts: balls that let some of the light through"""
    m = bpy.data.materials.new('leaf'); m.use_nodes = True; t = m.node_tree; n = t.nodes; n.clear(); o = n.new('ShaderNodeOutputMaterial'); d = n.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (.045, .075, .02, 1); tp = n.new('ShaderNodeBsdfTransparent'); q = n.new('ShaderNodeMixShader'); q.inputs[0].default_value = dens; t.links.new(tp.outputs[0], q.inputs[1]); t.links.new(d.outputs[0], q.inputs[2]); t.links.new(q.outputs[0], o.inputs[0])
    for k, x, z, h, *g in J['trees']:
        g = g[0] if g else 0; k = {'broad2': 'broad', 'date2': 'date'}.get(k, k)
        if 'land' in J and not (J['land'][0] - 25 < x < J['land'][2] + 25 and J['land'][1] - 25 < z < J['land'][3] + 25): continue   # too far to shade anything here
        rx, y0, y1 = {'orange': (.32, .30, 1.), 'broad': (.27, .36, 1.), 'cyp': (.09, .05, 1.), 'date': (.24, .74, 1.02), 'fan': (.12, .86, 1.02), 'banana': (.34, .35, 1.)}[k]; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, location=B((x, g + h * (y0 + y1) / 2, z)), scale=(rx * h, rx * h, h * (y1 - y0) / 2)); bpy.context.object.data.materials.append(m)
def ground(J={}):
    if 'land' in J: x0, z0, x1, z1 = J['land']; [slab(*q) for q in ((-450, -450, 450, z0), (-450, z1, 450, 450), (-450, z0, x0, z1), (x1, z0, 450, z1))]; return
    bpy.ops.mesh.primitive_plane_add(size=900, location=(0, 0, -.02)); m = bpy.data.materials.new('earth'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.42, .26, .17, 1); bpy.context.object.data.materials.append(m)
def slab(a, b, c, d):
    """bare earth round a palace that goes below the ground"""
    m = bpy.data.materials.get('earth') or bpy.data.materials.new('earth'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.42, .26, .17, 1); bpy.ops.mesh.primitive_plane_add(size=1, location=B(((a + c) / 2, -.02, (b + d) / 2))); bpy.context.object.scale = (c - a, d - b, 1); bpy.context.object.data.materials.append(m)
def sunlight(hour, k=1.): v = sun(hour); L = bpy.data.lights.new('sun', 'SUN'); L.angle = math.radians(.6); p = power(v[1]) * k; e = float(p.max()); L.color = tuple(map(float, p / e)); L.energy = e; o = bpy.data.objects.new('sun', L); bpy.context.scene.collection.objects.link(o); o.rotation_euler = Vector(B(v)).to_track_quat('Z', 'Y').to_euler(); return o
def lamps(J, k=1.):
    for i, (x, y, z, w) in enumerate(J['lamps']): L = bpy.data.lights.new('lamp', 'POINT'); L.shadow_soft_size = .13; L.color = (1., .66, .34); L.energy = 48 * w * k; o = bpy.data.objects.new('lamp', L); bpy.context.scene.collection.objects.link(o); o.location = B((x, y, z))
if __name__ == '__main__':
    _, _, orn, pal = sys.argv[:4]; a = sys.argv[4:]; views = [a[i:i + 5] for i in range(0, len(a) - 1, 5)]; sm = int(a[-1]); s = scene(sm); ob, J, D = load(orn, pal, True); trees(J); ground(J); su = None
    # the lantern glass does not keep its own lamp in
    s.render.resolution_x, s.render.resolution_y = map(int, os.environ.get('SIZE', '900,600').split(',')); s.cycles.use_denoising = True
    try: s.cycles.denoiser = 'OPENIMAGEDENOISE'
    except TypeError: s.cycles.use_denoising = False
    for out, cam, to, hour, ev in views:
        [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type in ('LIGHT', 'CAMERA')]; h = float(hour); day = sun(h)[1] > 0
        if day: sunlight(h, .5)
        world(s, (.55, .72, 1.) if day else (.01, .014, .03), 1.1 if day else 1.)
        if not day: lamps(J)
        c = bpy.data.cameras.new('c'); c.sensor_width = 36; c.lens = 18 / math.tan(math.radians(38)); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; p, q = (Vector(B([float(v) for v in r.split(',')])) for r in (cam, to)); o.location = p; o.rotation_euler = (q - p).to_track_quat('-Z', 'Y').to_euler(); s.view_settings.exposure = float(ev); s.render.filepath = out; bpy.ops.render.render(write_still=True)
