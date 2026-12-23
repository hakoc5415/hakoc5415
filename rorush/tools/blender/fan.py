"""Builds one dressed fan (high detail) and saves it to <name>.blend.  usage: fan.py lars|ingrid|bjorn"""
import sys, time; t0 = time.time()
from look import *; from cloth import *; import mh
import bmesh, math
name = sys.argv[1]
SPEC = dict(lars=(mh.LARS, 1.82), ingrid=(mh.INGRID, 1.70), bjorn=(mh.BJORN, 1.90))[name]
reset()
V, J, w, fg, JJ = mh.body(*SPEC); z = lambda p: np.array([p[0], -p[2], p[1]])
Bz = {b: z(J[i]) for i, b in enumerate(mh.BONES)}; JZ = {k: z(p) for k, p in JJ.items()}
ids = np.arange(13380)
Fi = [(f, n) for f, n in zip(mh.BASE_F, mh.BASE_G)]
bodyF = [f[0] for f, n in Fi if n == 'body']
VZ = y2z(V)
body = mesh('body', VZ[:13380], bodyF)
# weights carried as vertex groups so every garment can copy them later
for k, b in enumerate(mh.BONES):
    g = body.vertex_groups.new(name=b)
    for i in np.nonzero(w[:13380, k] > .002)[0]: g.add([int(i)], float(w[i, k]), 'REPLACE')
hi = body
U = 1.0 if name != 'ingrid' else .93
neck = Bz['neck']
def seg(P, a, b):
    d = b - a; t = ((P - a) @ d) / (d @ d); q = a + np.clip(t, 0, 1.3)[:, None] * d; return t, np.linalg.norm(P - q, axis=1)
def arm_t(P):
    r = np.full(len(P), -1.)
    for s in 'LR':
        t, d = seg(P, Bz['arm' + s], Bz['fore' + s]); r = np.where(d < .115, np.maximum(r, t), r)
    # beyond the elbow
    for s in 'LR':
        t, d = seg(P, Bz['fore' + s], Bz['hand' + s]); r = np.where((d < .09) & (t > .05), 1 + t, r)
        r = np.where(P[:, 0] * (1 if s == 'L' else -1) > Bz['fore' + s][0] * (1 if s == 'L' else -1), np.maximum(r, 1.0), r)
    return r
HEM = Bz['thighL'][2] - (.030 if name != 'ingrid' else .005)
SLEEVE = .86 if name != 'ingrid' else .62
def f_shirt(P):
    n = np.array([0, -.34, 1.]); n /= np.linalg.norm(n)
    fn = -((P - (neck + np.array([0, 0, -.030]))) @ n) + .010 * np.minimum(np.abs(P[:, 0]) / .07, 2) ** 2
    return np.minimum(np.minimum(fn, (SLEEVE - arm_t(P)) * .28), P[:, 2] - HEM)
FR = 34
shirt = dup(body, 'shirt'); cut(shirt, f_shirt); smooth(shirt, 16)
belly = lambda P: np.clip((Bz['chest'][2] + .06 - P[:, 2]) / .3, 0, 1)
inflate(shirt, lambda P: .012 + .030 * belly(P) + .014 * np.clip(arm_t(P) * 1.4, 0, 1)); smooth(shirt, 5); subdiv(shirt, 1)
drape(shirt, body, lambda P: np.clip(1 - f_shirt(P) / .015, 0, 1) * (P[:, 2] > neck[2] - .14) * (np.abs(P[:, 0]) < .13), frames=FR, grow=.10, stiff=9, bend=.25)
subdiv(shirt, 1); smooth(shirt, 1, .4); hem(shirt); print('shirt', round(time.time() - t0), flush=True)
KNEE = Bz['shinL'][2] + (.05 if name != 'ingrid' else .20)
WAIST = Bz['spine'][2] - .03
def f_shorts(P): return np.minimum(np.minimum(WAIST - P[:, 2], P[:, 2] - KNEE), .30 - np.abs(P[:, 0]))
sh = dup(body, 'shorts'); cut(sh, f_shorts); smooth(sh, 14)
inflate(sh, lambda P: .008 + .030 * np.clip((Bz['thighL'][2] - .02 - P[:, 2]) / .30, 0, 1)); smooth(sh, 4); subdiv(sh, 1)
drape(sh, body, lambda P: np.clip((P[:, 2] - WAIST + .05) / .03, 0, 1), frames=26, grow=.06, stiff=16, bend=1.)
P = np_co(sh); k = np.clip((P[:, 2] - HEM - .015) / .03, 0, 1); set_co(sh, P - np_no(sh) * (.020 * k)[:, None]); subdiv(sh, 1); hem(sh); print('shorts', round(time.time() - t0), flush=True)
# ---- socks: ribbed tubes over the lower shin
SOCK = Bz['footL'][2] + .165
sock = dup(body, 'sock'); cut(sock, lambda P: np.minimum(SOCK - P[:, 2], P[:, 2] - Bz['footL'][2] + .035)); subdiv(sock, 1); smooth(sock, 6); inflate(sock, .0045); subdiv(sock, 1)
# ---- sneakers: remeshed hull of the foot, on a moulded sole
def shoe(s):
    sg = 1 if s == 'L' else -1; P = VZ[:13380]; a = Bz['foot' + s]
    m = (P[:, 2] < a[2] + .035) & (P[:, 0] * sg > 0) & (np.abs(P[:, 0] - a[0]) < .12)
    Q = P[m]; c = Q.mean(0); Q = c + (Q - c) * [1.10, 1.08, 1.0]; Q[:, 2] = np.maximum(Q[:, 2], 0) 
    front = Q[:, 1].min(); toe = Q[:, 1] < front + .07; Q[toe, 2] = Q[toe, 2] * .9 + .02
    bm = bmesh.new()
    for q in Q: bm.verts.new(q)
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    me = bpy.data.meshes.new('shoe' + s); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('shoe' + s, me); bpy.context.scene.collection.objects.link(o)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .006; apply(o); smooth(o, 8)
    # squeeze the hull in around the ankle and instep so it reads as a shoe
    P2 = np_co(o); h = np.clip((P2[:, 2] - .045) / .07, 0, 1); instep = np.clip((a[1] - P2[:, 1]) / .10, 0, 1)
    P2[:, 0] = a[0] + (P2[:, 0] - a[0]) * (1 - .20 * h) + 0; P2[:, 2] -= .020 * h * instep
    P2[:, 2] = np.maximum(P2[:, 2], .024); set_co(o, P2)
    # sole
    d = dup(o, 'sole' + s); P3 = np_co(d); cc = P3.mean(0); P3[:, :2] = cc[:2] + (P3[:, :2] - cc[:2]) * [1.09, 1.05]
    P3[:, 2] = np.clip((P3[:, 2] - .024) * .9, 0, .034); heel = np.clip((P3[:, 1] - a[1]) / .06, 0, 1); P3[:, 2] *= 1 + .25 * heel
    set_co(d, P3); r = d.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .005; apply(d); smooth(d, 3); 
    for q in list(o.data.polygons) + list(d.data.polygons): q.use_smooth = True
    return o, d
shoes = [shoe('L'), shoe('R')]
# laces and side stripes
for s, (o, d) in zip('LR', shoes):
    a = Bz['foot' + s]; P = np_co(o)
    for i in range(5):
        y = a[1] - .045 - i * .017
        sel = np.abs(P[:, 1] - y) < .006
        if not sel.any(): continue
        zt = P[sel, 2].max(); bpy.ops.mesh.primitive_cylinder_add(radius=.0032, depth=.046, location=(a[0] , y, zt + .001), rotation=(0, math.pi / 2, .25 * (-1) ** i)); bpy.context.object.name = 'lace'
# ---- eyes
for s, g in (('L', 'helper-l-eye'), ('R', 'helper-r-eye')):
    Ff = [f[0] for f, n in Fi if n == g]; u = sorted({i for f in Ff for i in f}); mp = {i: k for k, i in enumerate(u)}
    e = mesh('eye' + s, VZ[u], [[mp[i] for i in f] for f in Ff]); subdiv(e, 1)
for g in ('helper-upper-teeth', 'helper-lower-teeth'):
    Ff = [f[0] for f, n in Fi if n == g]; u = sorted({i for f in Ff for i in f}); mp = {i: k for k, i in enumerate(u)}
    e = mesh('teeth', VZ[u], [[mp[i] for i in f] for f in Ff]); subdiv(e, 1)
# ---- hide what clothes cover
P = np_co(body); cover = ((f_shirt(P) > .035) | (f_shorts(P) > .05) | (P[:, 2] < SOCK - .03)) & (P[:, 2] < neck[2] + .01)
bm = bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[v for v in bm.verts if cover[v.index]], context='VERTS'); bm.to_mesh(body.data); bm.free()
bpy.context.scene['fan'] = name
for k, p in Bz.items(): bpy.context.scene['J_' + k] = p.tolist()
for k in ('head', 'eye.L', 'eye.R', 'oris01', 'oris05', 'jaw'):
    b = mh.RIG['bones'][k]; bpy.context.scene['K_' + k] = JZ[b['head']].tolist(); bpy.context.scene['T_' + k] = JZ[b['tail']].tolist()
bpy.context.scene['HEM'] = HEM
np.savez(name + '_raw.npz', V=VZ, J=np.array([Bz[b] for b in mh.BONES]))
bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath(f'/root/work/gen/{name}_1.blend')); print('done', round(time.time() - t0), flush=True)
