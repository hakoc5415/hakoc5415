"""<name>_3.blend -> <name>.bin: three detail levels sharing one atlas"""
import sys, json, struct; from look import *; from cloth import *
import mh
name = sys.argv[1]; bpy.ops.wm.open_mainfile(filepath=f'/root/work/gen/{name}_3.blend'); L = bpy.data.objects['low']; nb = len(mh.BONES)
bpy.ops.object.select_all(action='DESELECT')
def pack(o):
    me = o.data; P = np_co(o); n = len(me.loops); vi = np.zeros(n, dtype=int); me.loops.foreach_get('vertex_index', vi); uv = np.zeros(n * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    N = np_no(o); W = np.zeros((len(P), len(o.vertex_groups)))
    for v in me.vertices:
        for g in v.groups: W[v.index, g.group] = g.weight
    gi = [o.vertex_groups[b].index for b in mh.BONES]; F = W[:, o.vertex_groups['flutter'].index]; W = W[:, gi]; top = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, top, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-6)
    q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); z = np.zeros(len(me.polygons), dtype=np.int32); me.attributes['zone'].data.foreach_get('value', z); zl = np.repeat(z, 3)
    key = np.concatenate([vi[:, None], np.round(uv * 8192).astype(int), zl[:, None]], 1); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); a = vi[first]
    Q = np.stack([P[a, 0], P[a, 2], -P[a, 1]], 1).astype(np.float32); NN = np.stack([N[a, 0], N[a, 2], -N[a, 1]], 1); T = uv[first]; T = np.stack([T[:, 0], 1 - T[:, 1]], 1)
    # order triangles for the vertex cache by simple spatial sort is unnecessary at this size
    return dict(pos=Q, nor=np.round(np.concatenate([NN, np.zeros((len(a), 1))], 1) * 127).astype(np.int8), uv=np.round(T.clip(0, 1) * 65535).astype(np.uint16), si=top[a].astype(np.uint8), sw=q[a].astype(np.uint8), ex=np.stack([np.round(F[a] * 255), zl[first] * 1, 0 * a, 0 * a], 1).astype(np.uint8), idx=inv.astype(np.uint16))
blob = b''; info = []
for lod, r in enumerate((1, float(sys.argv[2]), float(sys.argv[3]))):
    o = dup(L, 'e')
    if r < 1:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = r; m.use_collapse_triangulate = True; apply(o, 'd'); m = o.modifiers.new('t', 'TRIANGULATE'); apply(o, 't')
    d = pack(o); e = dict(tris=len(d['idx']) // 3, verts=len(d['pos']))
    for k, v in d.items():
        blob += b'\0' * (-len(blob) % 4); e[k] = [len(blob), v.size]; blob += v.tobytes()
    info.append(e); print(name, lod, e['tris'], e['verts'])
h = json.dumps(info).encode(); h += b' ' * (-len(h) % 4); open(f'/root/work/out/{name}.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob)
