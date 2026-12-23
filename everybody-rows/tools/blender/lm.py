"""Sets: rooms, streets, halls. Built from photo materials in metres, lit once by a path tracer, denoised by Intel's lightmap filter.
A set is one mesh: position, normal, metres-uv, light-uv, material number, tint. The light is a separate picture."""
import bpy, numpy as np, math, json, struct, time, os, sys, warnings; warnings.filterwarnings('ignore')
import cv2, xatlas
from mathutils import Matrix, Vector
MAT = json.load(open('/root/work/out/w/mats.json')); OUT = '/root/work/out/w/'; T0 = time.time()
V3 = lambda *a: np.array(a, float)
def log(*a): print(f'[{time.time() - T0:5.0f}s]', *a, flush=True)
def rot(ax, a): return np.array(Matrix.Rotation(a, 3, ax))
class Set:
    def __init__(s): s.V, s.N, s.U, s.M, s.C, s.E, s.D, s.G = [], [], [], [], [], [], [], []; s.group = 0; s.T = [(np.eye(3), np.zeros(3))]; s.lights = []; s.names = []
    # ----- where the next things go
    class _At:
        def __init__(q, s, R, t): q.s, q.R, q.t = s, R, t
        def __enter__(q): A, b = q.s.T[-1]; q.s.T.append((A @ q.R, A @ q.t + b))
        def __exit__(q, *a): q.s.T.pop()
    def at(s, x=0, y=0, z=0, rz=0, rx=0, ry=0, sc=1): R = rot('Z', rz) @ rot('X', rx) @ rot('Y', ry) * (np.diag(sc) if np.ndim(sc) else sc); return s._At(s, R, V3(x, y, z))
    def mid(s, m):
        if m not in s.names: s.names.append(m)
        return s.names.index(m)
    # ----- triangles in: P (n,3,3) corner positions, U (n,3,2) metres, N (n,3,3) or None for flat; d: light-map sharpness
    def tris(s, P, U, m, tint=(1, 1, 1), em=0., N=None, d=1.):
        A, b = s.T[-1]; P = np.asarray(P, float) @ A.T + b; flip = np.linalg.det(A) < 0
        if N is None: N = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); N = np.repeat(N[:, None], 3, 1) * (-1 if flip else 1)
        else: N = np.asarray(N, float) @ np.linalg.inv(A)
        N = N / np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-12); U = np.asarray(U, float)
        if flip: P, U, N = P[:, ::-1], U[:, ::-1], N[:, ::-1]
        n = len(P); tint = np.broadcast_to(np.asarray(tint, float), (n, 3, 3)) if np.ndim(tint) != 2 else np.repeat(np.asarray(tint, float)[:, None], 3, 1); em = np.broadcast_to(np.asarray(em, float).reshape(-1, 1), (n, 3)) if np.ndim(em) else np.full((n, 3), float(em)); s.V.append(P); s.N.append(N); s.U.append(U); s.M.append(np.full(n, s.mid(m))); s.C.append(tint); s.E.append(em); s.D.append(np.full(n, d)); s.G.append(np.full(n, s.group))
    def quad(s, a, b, c, d_, m, uv=None, hint=None, **k):
        a, b, c, d_ = (V3(*q) for q in (a, b, c, d_)); n = np.cross(b - a, d_ - a)
        if hint is not None and n @ V3(*hint) < 0: a, b, c, d_ = a, d_, c, b; uv = [uv[0], uv[3], uv[2], uv[1]] if uv is not None else None
        if uv is None: w, h = np.linalg.norm(b - a), np.linalg.norm(d_ - a); uv = [(0, 0), (w, 0), (np.linalg.norm(c - d_), h), (0, h)]
        uv = [V3(*q) for q in uv]; s.tris([[a, b, c], [a, c, d_]], [[uv[0], uv[1], uv[2]], [uv[0], uv[2], uv[3]]], m, **k)
    def grid(s, P, U, m, wrap=False, smooth=True, hint=None, **k):
        """P (r,c,3) a sheet of points, U (r,c,2); hint: the way it should face (one direction or one per point)"""
        P, U = np.asarray(P, float), np.asarray(U, float)
        if hint is not None:
            g = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))
            if (g * np.asarray(hint, float)).sum() < 0: P, U = P[:, ::-1], U[:, ::-1]
        r, c = P.shape[:2]; a, b = np.gradient(P, axis=0), np.gradient(P, axis=1); N = np.cross(b, a)
        if wrap: b[:, 0] = b[:, -1] = (P[:, 1] - P[:, -2]) / 2; a[:, 0] = a[:, -1]; N = np.cross(b, a)
        i = np.arange((r - 1) * (c - 1)); y, x = i // (c - 1), i % (c - 1); q = lambda dy, dx: (y + dy, x + dx); f = [(q(0, 0), q(0, 1), q(1, 1)), (q(0, 0), q(1, 1), q(1, 0))]
        for t in f: s.tris(np.stack([P[j] for j in t], 1), np.stack([U[j] for j in t], 1), m, N=np.stack([N[j] for j in t], 1) if smooth else None, **k)
    def box(s, c, z, m, uv0=(0, 0), faces='xXyYzZ', bev=0., along=None, **k):
        """centre, size; grain runs along the longest side"""
        x, y, h = (q / 2 for q in z); cx, cy, cz = c; L = int(np.argmax(z)) if along is None else 'xyz'.index(along)
        F = dict(X=((x, -y, -h), (x, y, -h), (x, y, h), (x, -y, h), 1, 2), x=((-x, y, -h), (-x, -y, -h), (-x, -y, h), (-x, y, h), 1, 2), Y=((x, y, -h), (-x, y, -h), (-x, y, h), (x, y, h), 0, 2), y=((-x, -y, -h), (x, -y, -h), (x, -y, h), (-x, -y, h), 0, 2), Z=((-x, -y, h), (x, -y, h), (x, y, h), (-x, y, h), 0, 1), z=((-x, y, -h), (x, y, -h), (x, -y, -h), (-x, -y, -h), 0, 1))
        for f in faces:
            *q, u, v = F[f]; q = [V3(*p) for p in q]; w = [(p[u] + c[u] + uv0[0], p[v] + c[v] + uv0[1]) for p in q]
            if v == L: w = [(b, a) for a, b in w]
            q = [p + V3(*c) for p in q]; s.quad(*q, m, w, **k)
    def lathe(s, prof, m, seg=24, a0=0, a1=2 * math.pi, smooth=True, **k):
        """prof: [(r, z)...] around the z axis"""
        p = np.array(prof, float); a = np.linspace(a0, a1, seg + 1); P = np.stack([np.outer(p[:, 0], np.cos(a)), np.outer(p[:, 0], np.sin(a)), np.repeat(p[:, 1:2], seg + 1, 1)], -1); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); R = p[:, 0].max(); U = np.stack([np.repeat((a * R)[None], len(p), 0), np.repeat(L[:, None], seg + 1, 1)], -1); s.grid(P, U, m, wrap=abs(a1 - a0 - 2 * math.pi) < 1e-6, smooth=smooth, **k)
    def tube(s, pts, r, m, seg=8, closed=False, squash=1., **k):
        p = np.array(pts, float); r = np.broadcast_to(np.asarray(r, float), (len(p),)); t = np.gradient(p, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); up = V3(0, 0, 1) if abs(t[0][2]) < .9 else V3(1, 0, 0); P = []; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); x = np.cross(t[0], up); x /= np.linalg.norm(x)
        for i in range(len(p)): x = x - t[i] * (x @ t[i]); x /= np.linalg.norm(x); y = np.cross(t[i], x); a = np.linspace(0, 2 * math.pi, seg + 1); P.append(p[i] + r[i] * (np.outer(np.cos(a), x) + squash * np.outer(np.sin(a), y)))
        a = np.linspace(0, 1, seg + 1); U = np.stack([np.repeat(L[:, None], seg + 1, 1), np.outer(r * 2 * math.pi, a)], -1); s.grid(P, U, m, wrap=True, **k)
    def sweep(s, prof, path, m, up=(0, 0, 1), **k):
        """a moulding: profile [(out, up)...] carried along a path; out is to the right of travel"""
        p = np.array(path, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); up = V3(*up); q = np.array(prof, float); x = np.cross(t, up); x /= np.linalg.norm(x, axis=1, keepdims=True); P = p[:, None] + x[:, None] * q[None, :, :1] + up * q[None, :, 1:2]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); W = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        for j in range(len(q) - 1): s.grid(P[:, j:j + 2], np.stack([np.repeat(L[:, None], 2, 1), np.repeat(W[None, j:j + 2], len(p), 0)], -1), m, **k)
    def mesh(s, V, F, m, N=None, smooth=False, uvs=1., **k):
        """any triangles; metres-uv by the side they face"""
        V, F = np.asarray(V, float), np.asarray(F, int); P = V[F]; n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); ax = np.abs(n).argmax(1); U = np.where((ax == 0)[:, None, None], P[..., [1, 2]], np.where((ax == 1)[:, None, None], P[..., [0, 2]], P[..., [0, 1]])) * uvs
        if smooth and N is None: N = np.zeros_like(V); [np.add.at(N, F[:, i], n) for i in range(3)]
        s.tris(P, U, m, N=N[F] if N is not None else None, **k)
    def obj(s, o, m, smooth=False, **k):
        me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles(); M = np.array(o.matrix_world); V = np.array([v.co for v in me.vertices]) @ M[:3, :3].T + M[:3, 3]; F = np.array([t.vertices for t in me.loop_triangles]); s.mesh(V, F, m, smooth=smooth, **k)
    # ----- light sources for the path tracer
    def area(s, p, look, w, h, power, c=(1, 1, 1)): A, b = s.T[-1]; s.lights.append(('area', A @ V3(*p) + b, A @ V3(*look) + b, w, h, power, c))
    def point(s, p, power, c=(1, 1, 1), r=.08): A, b = s.T[-1]; s.lights.append(('point', A @ V3(*p) + b, None, r, 0, power, c))
    def sun(s, d, power, c=(1, 1, 1), ang=.6): s.lights.append(('sun', V3(*d), None, ang, 0, power, c))
    # ----- weld, unwrap the light picture
    def done(s, size=1024, texel=None, pad=3):
        P, N, U, C, E = (np.concatenate(q) for q in (s.V, s.N, s.U, s.C, s.E)); M = np.concatenate(s.M); D = np.concatenate(s.D); G = np.concatenate(s.G); a = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1); ok = a > 1e-10; P, N, U, C, E, M, D, G = (q[ok] for q in (P, N, U, C, E, M, D, G)); n = len(P)
        key = np.concatenate([np.round(P.reshape(-1, 3) * 2000), np.round(N.reshape(-1, 3) * 200), np.round(U.reshape(-1, 2) * 1000), np.round(C.reshape(-1, 3) * 200), np.round(E.reshape(-1, 1) * 50), np.repeat(M, 3)[:, None], np.round(np.repeat(D, 3)[:, None] * 100), np.repeat(G, 3)[:, None]], 1).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1, 3)
        s.P, s.Nn, s.Uu, s.Cc, s.Ee = P.reshape(-1, 3)[first], N.reshape(-1, 3)[first], U.reshape(-1, 2)[first], C.reshape(-1, 3)[first], E.reshape(-1)[first]; s.Mm = np.repeat(M, 3)[first]; s.Gg = np.repeat(G, 3)[first]; dv = np.repeat(D, 3)[first]
        at = xatlas.Atlas(); at.add_mesh((s.P * dv[:, None]).astype(np.float32), F.astype(np.uint32), s.Nn.astype(np.float32)) if np.ptp(D) == 0 else s._multi(at, F, dv, D)
        co = xatlas.ChartOptions(); co.max_iterations = 1; co.normal_seam_weight = 4.; po = xatlas.PackOptions(); po.padding = pad; po.resolution = size; po.bilinear = True; po.create_image = False
        if texel: po.texels_per_unit = texel
        at.generate(co, po); vm, idx, uv = [], [], []; o = 0
        for i in range(len(at)): v, f, q = at[i]; vm.append(s.sub[i][v] if s.sub else v); idx.append(f + o); uv.append(q); o += len(v)
        vm, idx, uv = (np.concatenate(q) for q in (vm, idx, uv)); s.P, s.Nn, s.Uu, s.Cc, s.Ee, s.Mm, s.Gg = (q[vm] for q in (s.P, s.Nn, s.Uu, s.Cc, s.Ee, s.Mm, s.Gg)); s.F, s.L = idx, uv; s.size = size; log('set', len(s.F), 'tris', len(s.P), 'verts', 'light picture', at.width, at.height, 'sheets', at.atlas_count, 'px/m', round(at.texels_per_unit, 1), 'used', round(at.utilization, 2)); s.ppm = at.texels_per_unit; return s
    sub = None; sky = (0, 0, 0)
    def _multi(s, at, F, dv, D):
        s.sub = []; Df = dv[F[:, 0]]
        for d in np.unique(Df): f = F[Df == d]; v, i = np.unique(f, return_inverse=True); s.sub.append(v); at.add_mesh((s.P[v] * d).astype(np.float32), i.reshape(-1, 3).astype(np.uint32), s.Nn[v].astype(np.float32))
    # ----- into Blender
    def scene(s, fresh=True):
        if fresh: bpy.ops.wm.read_factory_settings(use_empty=True)
        S = bpy.context.scene; me = bpy.data.meshes.new('set'); me.from_pydata(s.P.tolist(), [], s.F.tolist()); l = me.uv_layers.new(name='lm'); l.data.foreach_set('uv', np.stack([s.L[:, 0], 1 - s.L[:, 1]], 1)[s.F.ravel()].astype(np.float32).ravel()); me.normals_split_custom_set(s.Nn[s.F.ravel()].tolist()) if hasattr(me, 'normals_split_custom_set') else None
        cl = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER'); alb = np.array([MAT[n]['avg'] for n in s.names])[s.Mm] * s.Cc; cl.data.foreach_set('color', np.concatenate([alb, s.Ee[:, None]], 1)[s.F.ravel()].astype(np.float32).ravel())
        o = bpy.data.objects.new('set', me); S.collection.objects.link(o); m = bpy.data.materials.new('set'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'tint'; nt.links.new(a.outputs[0], b.inputs[0]); nt.links.new(a.outputs[0], b.inputs['Emission Color']); nt.links.new(a.outputs[1], b.inputs['Emission Strength']); b.inputs['Roughness'].default_value = .8; b.inputs['Specular IOR Level'].default_value = .0; me.materials.append(m); s.o, s.m = o, m
        for k, p, q, w, h, e, c in s.lights:
            L = bpy.data.lights.new('l', dict(area='AREA', point='POINT', sun='SUN')[k]); L.energy = e; L.color = c; x = bpy.data.objects.new('l', L); S.collection.objects.link(x)
            if k == 'sun': L.angle = math.radians(w); x.rotation_euler = Vector(p).to_track_quat('Z', 'Y').to_euler()
            else:
                x.location = p
                if k == 'area': L.shape = 'RECTANGLE'; L.size = w; L.size_y = h; x.rotation_euler = (Vector(q) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
                else: L.shadow_soft_size = w
        S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.use_denoising = False
        w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; sky = s.sky; bg.inputs[1].default_value = 1
        if isinstance(sky, str): e = w.node_tree.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(sky); w.node_tree.links.new(e.outputs[0], bg.inputs[0]); mp = w.node_tree.nodes.new('ShaderNodeMapping'); tc = w.node_tree.nodes.new('ShaderNodeTexCoord');  w.node_tree.links.new(tc.outputs['Generated'], mp.inputs[0]); w.node_tree.links.new(mp.outputs[0], e.inputs[0])
        else: bg.inputs[0].default_value = (*sky, 1)
        return s
    def bake(s, spp=128, bounces=5, clamp=6.):
        S = bpy.context.scene; im = bpy.data.images.new('lm', s.size, s.size, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; t = s.m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; s.m.node_tree.nodes.active = t; t.select = True
        bpy.ops.object.select_all(action='DESELECT'); s.o.select_set(True); bpy.context.view_layer.objects.active = s.o; S.cycles.samples = spp; S.cycles.max_bounces = bounces; S.cycles.diffuse_bounces = bounces; S.cycles.sample_clamp_indirect = clamp; S.render.bake.margin = 0; S.render.bake.use_clear = True; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}); a = np.zeros(s.size ** 2 * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(s.size, s.size, 4)[::-1].copy(); s.mask = a[..., 3] > .5; log('lit', spp, 'spp; mean', a[s.mask][:, :3].mean(0).round(3), 'p99', np.percentile(a[s.mask][:, :3], 99).round(2)); s.lm = finish(a[..., :3], s.mask); return s
    def preview(s, path, eye, look, lens=24, w=900, h=900, spp=48, exposure=0.):
        c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); S = bpy.context.scene; S.collection.objects.link(o); o.location = eye; o.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler(); S.camera = o; S.cycles.samples = spp; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = w, h; S.render.image_settings.file_format = 'PNG'; S.view_settings.exposure = exposure; S.render.filepath = path; bpy.ops.render.render(write_still=True); S.cycles.use_denoising = False; log('preview', path)
    # ----- out: <name>.bin and <name>_l.webp
    def save(s, name, sub='', q=88, extra=None):
        A = '/home/user/hakoc5415/everybody-rows/assets/' + sub; os.makedirs(A, exist_ok=True); lo, hi = s.P.min(0), s.P.max(0); sz = np.maximum(hi - lo, 1e-6); g = lambda P: np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); X = g(s.P); lo, hi = X.min(0), X.max(0); sz = np.maximum(hi - lo, 1e-6); pos = np.round((X - lo) / sz * 65535).astype(np.uint16); nn = np.round(g(s.Nn) * 127).astype(np.int8); half = s.Uu.astype(np.float16); L = np.round(np.clip(s.L, 0, 1) * 65535).astype(np.uint16); tint = np.round(np.clip(s.Cc / 2, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8); em = np.round(np.clip(np.sqrt(s.Ee / 40), 0, 1) * 255).astype(np.uint8)
        # triangles in an order the phone likes: by material block does not matter, by place does
        F = s.F; big = len(X) > 65535; I = F.astype(np.uint32 if big else np.uint16).ravel(); M = 1.
        if getattr(s, 'lm', None) is not None: a = s.lm; M = float(np.percentile(a[s.mask], 99.95)); r = np.random.default_rng(1); e = np.sqrt(np.clip(a / M, 0, 1)) * 255; cv2.imwrite(A + name + '_l.webp', np.clip(e + r.random(e.shape[:2] + (1,)) - .5, 0, 255).round().astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q])
        parts = dict(pos=pos, nor=np.concatenate([nn, s.Mm[:, None].astype(np.int8)], 1), uvm=half, uvl=L, tint=np.concatenate([tint, em[:, None]], 1), idx=I, **(dict(grp=np.stack([s.Gg % 256, s.Gg // 256], 1).astype(np.uint8)) if s.Gg.any() else {})); hd = dict(lo=[round(float(x), 5) for x in lo], sz=[round(float(x), 5) for x in sz], max=round(M, 4), mats=[[n, MAT[n]['m']] for n in s.names], verts=len(X), big=big, **(extra or {})); o = 0; blob = b''
        for k, v in parts.items(): b = v.tobytes(); hd[k] = [o, v.size]; b += b'\0' * (-len(b) % 4); blob += b; o += len(b)
        h = json.dumps(hd).encode(); h += b' ' * (-len(h) % 4); open(A + name + '.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob); log('saved', name, len(blob) // 1024, 'KB', 'materials', len(s.names), 'light max', round(M, 2)); return s
def fill(a, mask):
    from scipy.ndimage import distance_transform_edt
    i = distance_transform_edt(~mask, return_distances=False, return_indices=True); return a[i[0], i[1]]
def finish(a, mask):
    """denoise, and let the light run over the edges of every sheet so no dark seams show"""
    from pyoidn import denoise
    b = denoise(np.ascontiguousarray(np.maximum(fill(a, mask), 0), np.float32), filter_type='RTLightmap'); return fill(b, mask)
