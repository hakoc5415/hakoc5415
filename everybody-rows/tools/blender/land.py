"""Photographic landscapes: terrain from numpy, photo rock and grass, real instanced trees, path traced through a sector camera."""
import bpy, numpy as np, math, os, sys, time, warnings; warnings.filterwarnings('ignore')
from terrain import *; from mathutils import Vector
MD = '/home/user/hakoc5415/everybody-rows/assets/mat/'; PL = '/root/work/ext/npm/mav/Plants/'; T0 = time.time(); log = lambda *a: print(f'[{time.time() - T0:5.0f}s]', *a, flush=True)
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.max_bounces = 4; S.cycles.transparent_max_bounces = 24; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .03; S.render.film_transparent = True; S.view_settings.view_transform = 'Raw'; return S
def light(S, sky, k, sun, power, col, ang=.6):
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(envexr(sky, k)); nt.links.new(e.outputs[0], nt.nodes['Background'].inputs[0]); L = bpy.data.lights.new('sun', 'SUN'); L.energy = power; L.color = col; L.angle = math.radians(ang); o = bpy.data.objects.new('sun', L); S.collection.objects.link(o); o.rotation_euler = Vector(sun).to_track_quat('Z', 'Y').to_euler()
class N:   # a short hand for shader nodes
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.nt = s.m.node_tree; s.b = s.nt.nodes['Principled BSDF']; s.b.inputs['Roughness'].default_value = .85; s.b.inputs['Specular IOR Level'].default_value = .2; s.pos = s.new('ShaderNodeNewGeometry').outputs['Position']
    def new(s, t, **k):
        n = s.nt.nodes.new(t); [setattr(n, a, b) for a, b in k.items()]; return n
    def link(s, a, b): s.nt.links.new(a, b); return b
    def photo(s, mat, size, rotz=0., vec=None, alpha=False, bump=False):
        mp = s.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / size,) * 3; mp.inputs['Rotation'].default_value[2] = rotz; s.link(vec or s.pos, mp.inputs[0]); t = s.new('ShaderNodeTexImage', projection='BOX', projection_blend=.35); f = MD + mat + ('_n.webp' if bump else '_c.webp'); t.image = bpy.data.images.load(f, check_existing=True); t.image.alpha_mode = 'CHANNEL_PACKED'; s.link(mp.outputs[0], t.inputs[0])
        if bump: t.image.colorspace_settings.name = 'Non-Color'
        return t.outputs[1] if alpha else t.outputs[0]
    def noise(s, size, detail=6, rough=.55, vec=None): t = s.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1 / size; t.inputs['Detail'].default_value = detail; t.inputs['Roughness'].default_value = rough; s.link(vec or s.pos, t.inputs[0]); return t.outputs[0]
    def f(s, op, a, b=0., c=None):
        n = s.new('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: s.link(v, n.inputs[i])
        return n.outputs[0]
    def ramp(s, x, a, b, c=0., d=1.): n = s.new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); [setattr(n.inputs[i], 'default_value', v) for i, v in ((1, a), (2, b), (3, c), (4, d))]; s.link(x, n.inputs[0]); return n.outputs[0]
    def mix(s, k, a, b, mode='MIX'):
        n = s.new('ShaderNodeMix', data_type='RGBA', blend_type=mode); (s.link(k, n.inputs[0]) if not isinstance(k, (int, float)) else setattr(n.inputs[0], 'default_value', k))
        for v, i in ((a, 6), (b, 7)):
            if isinstance(v, tuple): n.inputs[i].default_value = (*v, 1)
            else: s.link(v, n.inputs[i])
        return n.outputs[2]
    def tone(s, c, hue=.5, sat=1., val=1.): n = s.new('ShaderNodeHueSaturation'); n.inputs[0].default_value = hue; n.inputs[1].default_value = sat; n.inputs[2].default_value = val; s.link(c, n.inputs['Color']); return n.outputs[0]
    def attr(s, name): return s.new('ShaderNodeAttribute', attribute_name=name).outputs['Fac']
    def bump(s, h, dist, strength=1.): n = s.new('ShaderNodeBump'); n.inputs['Distance'].default_value = dist; n.inputs['Strength'].default_value = strength; s.link(h, n.inputs['Height']); s.link(n.outputs[0], s.b.inputs['Normal']); return n.outputs[0]
def ground(H, C, X0, Y0, name='land', attrs=None):
    h, w = H.shape; X, Y = np.meshgrid(X0 + np.arange(w) * C, Y0 + np.arange(h) * C); V = np.stack([X, Y, H], -1).reshape(-1, 3).astype(np.float32); i = (np.arange((h - 1) * w).reshape(h - 1, w)[:, :-1]).ravel(); F = np.stack([i, i + 1, i + w + 1, i + w], 1); me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(len(F)) * 4); me.polygons.foreach_set('loop_total', np.full(len(F), 4)); me.update(); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    for k, a in (attrs or {}).items(): t = me.attributes.new(k, 'FLOAT', 'POINT'); t.data.foreach_set('value', a.ravel().astype(np.float32))
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def tree(kind, lod, hue=(.5, 1., 1.), snow=0.):
    """photographed foliage on modelled branches; every copy a slightly different green"""
    f = dict(pine='Pine/Pine-Medium', oak='Oak/Oak-Medium')[kind]; old = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=PL + f + '.fbx'); new = [o for o in bpy.data.objects if o not in old]; o = [q for q in new if q.name.split('.')[0].endswith(f'LOD{lod}')][0]; [bpy.data.objects.remove(q) for q in new if q is not o]; bpy.context.view_layer.update(); M = np.array(o.matrix_world); o.data.transform(o.matrix_world); o.matrix_world.identity(); P = np.array([v.co for v in o.data.vertices]); ax = P.max(0) - P.min(0)
    if ax[1] > ax[2] * 1.2: o.data.transform(__import__('mathutils').Matrix.Rotation(math.pi / 2, 4, 'X')); P = np.array([v.co for v in o.data.vertices])
    b = P[:, 2].min(); s = 1 / (P[:, 2].max() - b); o.data.transform(__import__('mathutils').Matrix.Diagonal((s, s, s, 1)) @ __import__('mathutils').Matrix.Translation((0, 0, -b))); d = PL + f.split('/')[0] + '/'
    for i, m in enumerate(o.data.materials):
        bark = 'bark' in m.name.lower(); n = N(f'{kind}{i}{lod}{snow}'); uv = n.new('ShaderNodeUVMap').outputs[0]; t = n.new('ShaderNodeTexImage'); K = f.split('/')[0]; t.image = bpy.data.images.load(d + (f'T_{K}-Bark_Color.jpg' if bark else f'T_{K}-' + ('Needles' if K == 'Pine' else 'Leaves') + '_Color.png'), check_existing=True); n.link(uv, t.inputs[0]); rnd = n.new('ShaderNodeObjectInfo').outputs['Random']; c = n.tone(t.outputs[0], *hue)
        if not bark: v = n.f('MULTIPLY_ADD', rnd, .55, .68); c = n.mix(1., c, n.mix(rnd, (.85, 1.02, .75), (1.12, .98, .90)), 'MULTIPLY'); hs = c.node if hasattr(c, 'node') else None; q = n.new('ShaderNodeVectorMath', operation='SCALE'); n.link(c, q.inputs[0]); n.link(v, q.inputs['Scale']); c = q.outputs[0]; n.link(t.outputs[1], n.b.inputs['Alpha']); n.b.inputs['Subsurface Weight'].default_value = 0; tr = n.b.inputs.get('Transmission Weight')
        if snow and not bark: up = n.new('ShaderNodeSeparateXYZ'); n.link(n.new('ShaderNodeNewGeometry').outputs['Normal'], up.inputs[0]); c = n.mix(n.f('MULTIPLY', n.ramp(n.f('ABSOLUTE', up.outputs[2]), .15, .7), snow), c, (.80, .84, .90))
        n.link(c, n.b.inputs[0]); o.data.materials[i] = n.m
    return o
def plant(child, P, size, seed=1):
    """P (n,3) places, size (n,) heights: copies stand upright, turned at random"""
    r = np.random.default_rng(seed); a = r.uniform(0, 2 * math.pi, len(P)); h = np.asarray(size) / 2; c, s = np.cos(a) * h, np.sin(a) * h; Q = np.stack([np.stack([c - s, s + c, 0 * h], 1), np.stack([-c - s, -s + c, 0 * h], 1), np.stack([-c + s, -s - c, 0 * h], 1), np.stack([c + s, s - c, 0 * h], 1)], 1) + P[:, None]; F = np.arange(len(P) * 4).reshape(-1, 4); me = bpy.data.meshes.new('spots'); me.from_pydata(Q.reshape(-1, 3).tolist(), [], F.tolist()); me.update(); o = bpy.data.objects.new('spots', me); bpy.context.scene.collection.objects.link(o); child.parent = o; o.instance_type = 'FACES'; o.use_instance_faces_scale = True; o.instance_faces_scale = 1.; o.show_instancer_for_render = False; return o
def shot(S, pos, sect, w, h, path, spp=64, denoise=True):
    """sect: (left, right, low, high) in degrees around straight ahead (+y)"""
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o; o.location = pos; o.rotation_euler = (math.pi / 2, 0, 0); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; c.longitude_min, c.longitude_max, c.latitude_min, c.latitude_max = (math.radians(v) for v in sect); c.clip_end = 20000; c.clip_start = .5
    S.render.resolution_x, S.render.resolution_y = w, h; S.cycles.samples = spp; S.cycles.use_denoising = denoise; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = path; log('render', w, h, spp); bpy.ops.render.render(write_still=True); log('done', path); im = bpy.data.images.load(path); a = np.zeros(w * h * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1]
def tone_png(a, path, bg=(.35, .5, .7), k=1.):
    x = a[..., :3] * k + (1 - a[..., 3:]) * np.array(bg); x = x * .62; x = np.clip((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0, 1) ** (1 / 2.2); cv2.imwrite(path, (x[..., ::-1] * 255).astype(np.uint8))
