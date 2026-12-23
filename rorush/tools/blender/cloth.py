"""Clothes: cut from the body surface, loosened, then draped by a real cloth simulation."""
import bpy, bmesh, numpy as np, mathutils
from mathutils import Vector
from look import *

def np_co(ob):
    a = np.zeros(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def set_co(ob, P): ob.data.vertices.foreach_set('co', np.asarray(P, dtype=np.float64).ravel()); ob.data.update()
def np_no(ob):
    a = np.zeros(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get('normal', a); return a.reshape(-1, 3)
def activate(ob):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
def apply(ob, *names):
    activate(ob)
    for m in names or [m.name for m in ob.modifiers]: bpy.ops.object.modifier_apply(modifier=m)
def subdiv(ob, n, simple=False):
    m = ob.modifiers.new('s', 'SUBSURF'); m.levels = n; m.render_levels = n; m.subdivision_type = 'SIMPLE' if simple else 'CATMULL_CLARK'; apply(ob, 's')
def dup(ob, name):
    o = ob.copy(); o.data = ob.data.copy(); o.name = name; bpy.context.scene.collection.objects.link(o); return o

def cut(ob, f):
    """keep where f(P) > 0, snapping the raw edge onto the f = 0 line"""
    P = np_co(ob); k = f(P)
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if k[v.index] <= 0], context='VERTS')
    # drop crumbs: keep the largest connected piece(s)
    seen, best = set(), []
    for v in bm.verts:
        if v in seen: continue
        st, comp = [v], []; seen.add(v)
        while st:
            a = st.pop(); comp.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b not in seen: seen.add(b); st.append(b)
        best.append(comp)
    m = max(map(len, best)); bmesh.ops.delete(bm, geom=[v for c in best if len(c) < m * .3 for v in c], context='VERTS')
    for _ in range(3):
        bad = [v for v in bm.verts if v.is_boundary and len(v.link_faces) == 1]
        if bad: bmesh.ops.delete(bm, geom=bad, context='VERTS')
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
    e = 1e-4
    for _ in range(6):
        P = np_co(ob); v = f(P); g = np.stack([(f(P + np.eye(3)[i] * e) - v) / e for i in range(3)], 1)
        b = boundary(ob); step = np.zeros_like(P); step[b] = -(v[b] / np.maximum((g[b] ** 2).sum(1), 1e-6))[:, None] * g[b]
        ln = np.linalg.norm(step, axis=1, keepdims=True); step *= np.minimum(1, .012 / np.maximum(ln, 1e-9)); set_co(ob, P + step)
    return ob
def boundary(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); r = np.array([v.is_boundary for v in bm.verts]); bm.free(); return r
def edges(ob):
    a = np.zeros(len(ob.data.edges) * 2, dtype=int); ob.data.edges.foreach_get('vertices', a); return a.reshape(-1, 2)
def smooth(ob, n, k=.5, keep=None):
    E = edges(ob); P = np_co(ob); N = len(P); d = np.bincount(E.ravel(), minlength=N)
    b = boundary(ob); be = b[E[:, 0]] & b[E[:, 1]]; Eb = E[be]; db = np.maximum(np.bincount(Eb.ravel(), minlength=N), 1)
    for _ in range(n):
        A = np.zeros_like(P); np.add.at(A, E[:, 0], P[E[:, 1]]); np.add.at(A, E[:, 1], P[E[:, 0]]); A /= np.maximum(d, 1)[:, None]
        B = np.zeros_like(P); np.add.at(B, Eb[:, 0], P[Eb[:, 1]]); np.add.at(B, Eb[:, 1], P[Eb[:, 0]]); B /= db[:, None]
        T = np.where(b[:, None], B, A); w = k if keep is None else (k * keep)[:, None]
        P = P + (T - P) * w
    set_co(ob, P)
def inflate(ob, d):
    P = np_co(ob); n = np_no(ob); set_co(ob, P + n * (d(P)[:, None] if callable(d) else d))
def drape(ob, collider, pin, frames=40, grow=.06, stiff=12, bend=.4, thick=.006, dist=.004):
    ob.vertex_groups.clear(); g = ob.vertex_groups.new(name='pin'); p = pin(np_co(ob))
    for i, x in enumerate(p):
        if x > 0: g.add([i], float(min(x, 1)), 'REPLACE')
    # a light collider is enough under loose cloth
    collider = dup(collider, 'colproxy'); dm = collider.modifiers.new('d', 'DECIMATE'); dm.ratio = .3; apply(collider, 'd')
    c = collider.modifiers.new('col', 'COLLISION'); collider.collision.thickness_outer = dist; collider.collision.cloth_friction = 12
    m = ob.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 4; s.mass = .25; s.air_damping = 2
    s.tension_stiffness = s.compression_stiffness = s.shear_stiffness = stiff; s.bending_stiffness = bend
    s.vertex_group_mass = 'pin'; s.shrink_min = -grow; s.shrink_max = -grow
    cs = m.collision_settings; cs.use_collision = True; cs.distance_min = dist; cs.collision_quality = 2; cs.use_self_collision = False
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames; m.point_cache.frame_end = frames
    import time; t = time.time()
    for f in range(1, frames + 1):
        sc.frame_set(f)
        if f in (3, 10): print('  frame', f, round(time.time() - t, 1), flush=True)
    apply(ob, 'cloth'); bpy.data.objects.remove(collider); sc.frame_set(1)
def hem(ob, depth=.012, turn=.004):
    """roll the raw edges inwards so cloth has visible thickness"""
    m = ob.modifiers.new('sol', 'SOLIDIFY'); m.thickness = turn; m.offset = -1; m.use_rim = True; m.use_rim_only = True; apply(ob, 'sol')
