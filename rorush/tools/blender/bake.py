"""<name>_2.blend (high detail) -> game mesh + textures.  usage: bake.py lars 2048"""
import sys, time, struct, json, os; t0 = time.time()
from look import *; from cloth import *
import warnings, math, mathutils; warnings.filterwarnings('ignore')
import mh
name, SIZE = sys.argv[1], int(sys.argv[2]); OUT = '/root/work/out/'; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=f'/root/work/gen/{name}_2.blend'); S = bpy.context.scene
J = {b: np.array(S['J_' + b]) for b in mh.BONES}; nb = len(mh.BONES); ix = {b: i for i, b in enumerate(mh.BONES)}
# ---------- skin weights by nearest body surface
spec = dict(lars=(mh.LARS, 1.82), ingrid=(mh.INGRID, 1.70), bjorn=(mh.BJORN, 1.90))[name]
V, _, W, _, _ = mh.body(*spec); VZ = y2z(V)[:13380]; W = W[:13380]
kd = mathutils.kdtree.KDTree(len(VZ)); [kd.insert(p, i) for i, p in enumerate(VZ)]; kd.balance()
def near(P):
    R = np.zeros((len(P), nb))
    for k, p in enumerate(P):
        for co, i, d in kd.find_n(p, 8): R[k] += W[i] / (d * d + 1e-5)
    return R / R.sum(1, keepdims=True)
def one(P, b): R = np.zeros((len(P), nb)); R[:, ix[b]] = 1; return R
def weights(o, P):
    n = o.name.split('.')[0]; fl = np.zeros(len(P))
    if n in ('hair', 'helmet', 'band', 'strap', 'rivet', 'horn', 'horncap', 'headband', 'hat', 'eyeL', 'eyeR', 'teeth', 'beard'): return one(P, 'head'), fl
    if n in ('braid', 'tail', 'tie'):
        t = np.clip((J['head'][2] + .06 - P[:, 2]) / .30, 0, 1); R = one(P, 'head') * (1 - t)[:, None] + one(P, 'chest') * t[:, None]; return R, t ** 1.5
    if n == 'cape':
        t = np.clip((J['armL'][2] - .02 - P[:, 2]) / .75, 0, 1); R = one(P, 'chest') * (1 - t * .7)[:, None] + one(P, 'hips') * (t * .7)[:, None]; return R, t ** 1.3
    R = near(P)
    if n == 'shirt':
        k = np.clip((J['spine'][2] + .02 - P[:, 2]) / .16, 0, 1) * .45
        for s in 'LR': R[:, ix['hips']] += R[:, ix['thigh' + s]] * k; R[:, ix['thigh' + s]] *= 1 - k
        # smooth the armpits: the arm drags cloth gently
    if n in ('body',): pass
    return R, fl
# ---------- low-detail copies
budget = dict(body=4600, shirt=2300, shorts=1000, sock=420, hair=700, helmet=560, band=380, strap=200, horn=300, horncap=80, headband=380, hat=1100, braid=460, tail=120, tie=60, beard=700, cape=1300, shoeL=520, shoeR=520, soleL=240, soleR=240, eyeL=90, eyeR=90, teeth=80, lace=20, rivet=0)
high = [o for o in S.objects if o.type == 'MESH']; low = []
for o in high:
    n = o.name.split('.')[0]; b = budget.get(n, 200)
    if not b: continue
    c = dup(o, 'L_' + o.name); activate(c); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    tris = sum(len(p.vertices) - 2 for p in c.data.polygons)
    if n == 'body':  # protect the face
        P = np_co(c); g = c.vertex_groups.new(name='keep'); k = np.clip((J['head'][2] + .02 - P[:, 2]) / .05, 0, 1); k = 1 - .85 * (1 - k) * (P[:, 1] < J['head'][1] - .02)
        for i, x in enumerate(k): g.add([i], float(x), 'REPLACE')
    if tris > b:
        m = c.modifiers.new('d', 'DECIMATE'); m.ratio = b / tris; m.use_collapse_triangulate = True
        if n == 'body': m.vertex_group = 'keep'; m.vertex_group_factor = 1.0
        apply(c, 'd')
    c.vertex_groups.clear(); R, fl = weights(o, np_co(c))
    for i, bn in enumerate(mh.BONES):
        g = c.vertex_groups.new(name=bn); nz = np.nonzero(R[:, i] > .004)[0]
        for v in nz: g.add([int(v)], float(R[v, i]), 'REPLACE')
    g = c.vertex_groups.new(name='flutter'); [g.add([int(v)], float(fl[v]), 'REPLACE') for v in np.nonzero(fl > .004)[0]]
    zone = c.data.attributes.new('zone', 'INT', 'FACE'); zone.data.foreach_set('value', np.full(len(c.data.polygons), dict(shirt=1, cape=1, body=2, shorts=3, hair=4, braid=4, tail=4, beard=4).get(n, 0), dtype=np.int32))
    for u in list(c.data.uv_layers): c.data.uv_layers.remove(u)
    for u in list(c.data.color_attributes): c.data.color_attributes.remove(u)
    c.data.materials.clear(); low.append(c)
bpy.ops.object.select_all(action='DESELECT'); [c.select_set(True) for c in low]; bpy.context.view_layer.objects.active = low[0]; bpy.ops.object.join(); L = bpy.context.object; L.name = 'low'
m = L.modifiers.new('t', 'TRIANGULATE'); apply(L, 't'); print('tris', len(L.data.polygons), round(time.time() - t0), flush=True)
# ---------- one atlas; the head gets extra room
L.data.uv_layers.new(name='UVMap'); activate(L); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.002, area_weight=.4); bpy.ops.object.mode_set(mode='OBJECT')
uv = np.zeros(len(L.data.loops) * 2, dtype=np.float32); L.data.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
vi = np.zeros(len(L.data.loops), dtype=int); L.data.loops.foreach_get('vertex_index', vi); P = np_co(L); zn = np.zeros(len(L.data.polygons), dtype=np.int32); L.data.attributes['zone'].data.foreach_get('value', zn); zl = np.repeat(zn, 3)
# scale whole islands (by vertex-position test on their mean)
key = {}; par = list(range(len(uv)))
def fnd(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for l, (v, u) in enumerate(zip(vi, np.round(uv, 5))):
    k = (v, float(u[0]), float(u[1])); 
    if k in key: par[fnd(l)] = fnd(key[k])
    else: key[k] = l
for p in range(len(uv) // 3): par[fnd(p * 3 + 1)] = fnd(p * 3); par[fnd(p * 3 + 2)] = fnd(p * 3)
rt = np.array([fnd(l) for l in range(len(uv))])
for r in np.unique(rt):
    q = rt == r; zz = P[vi[q], 2].mean(); yy = P[vi[q], 1].mean(); k = 1.
    if zl[q][0] == 2 and zz > J['head'][2] - .01: k = 2.1 if yy < J['head'][1] + .03 else 1.3
    elif zz > J['head'][2] + .02: k = 1.25
    elif zl[q][0] == 1 and yy > J['chest'][1]: k = 1.25
    elif zz < .5: k = .8
    c = uv[q].mean(0); uv[q] = c + (uv[q] - c) * k
L.data.uv_layers[0].data.foreach_set('uv', uv.ravel()); activate(L); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(margin=.0025, rotate=True); bpy.ops.object.mode_set(mode='OBJECT'); print('uv', round(time.time() - t0), flush=True)
# ---------- bake
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.render.bake.use_selected_to_active = True; S.render.bake.cage_extrusion = .010; S.render.bake.max_ray_distance = .035; S.render.bake.margin = 6 if SIZE < 1500 else 10
lm = bpy.data.materials.new('low'); lm.use_nodes = True; L.data.materials.append(lm); tn = lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active = tn
def rewire(kind):
    for m in bpy.data.materials:
        if m is lm or not m.use_nodes: continue
        nt = m.node_tree; b = nt.nodes.get('Principled BSDF'); out = nt.nodes.get('Material Output')
        if not b or not out: continue
        if kind == 'lit': nt.links.new(b.outputs[0], out.inputs[0]); continue
        e = nt.nodes.get('EMI') or nt.nodes.new('ShaderNodeEmission'); e.name = 'EMI'
        for l in list(e.inputs[0].links): nt.links.remove(l)
        if kind == 'color':
            if b.inputs[0].links: nt.links.new(b.inputs[0].links[0].from_socket, e.inputs[0])
            else: e.inputs[0].default_value = b.inputs[0].default_value
        else:
            tint = 1. if m.name in ('jersey', 'cape', 'hat') else 0.; e.inputs[0].default_value = (b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value, tint, 1)
        nt.links.new(e.outputs[0], out.inputs[0])
def bake(tag, typ, size, spp, cs='sRGB', **k):
    im = bpy.data.images.new(tag, size, size, float_buffer=False); im.colorspace_settings.name = cs; tn.image = im; S.cycles.samples = spp
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in high]; L.select_set(True); bpy.context.view_layer.objects.active = L
    bpy.ops.object.bake(type=typ, **k); im.filepath_raw = f'{OUT}{name}_{tag}.png'; im.file_format = 'PNG'; im.save(); print(tag, round(time.time() - t0), flush=True)
rewire('color'); bake('color', 'EMIT', SIZE, 2)
rewire('orm'); bake('orm', 'EMIT', 512, 1, 'Non-Color')
rewire('lit'); bake('normal', 'NORMAL', max(1024, SIZE // 1), 2, 'Non-Color', normal_space='OBJECT', normal_r='POS_X', normal_g='POS_Z', normal_b='NEG_Y')
S.world = S.world or bpy.data.worlds.new('w'); S.world.light_settings.distance = .25
bake('ao', 'AO', 1024, 20, 'Non-Color')
bpy.ops.wm.save_as_mainfile(filepath=f'/root/work/gen/{name}_3.blend'); print('done', round(time.time() - t0), flush=True)
