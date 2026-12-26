"""The other people of the story: MakeHuman bodies with photographed skin, in fitted clothes (CC0), one 1024 picture each.
python cast.py name [preview]   -> assets/cast/<name>.bin, <name>.webp, look in scratchpad/cast_<name>.png"""
import bpy, sys, gzip, json, struct, os, math, numpy as np, cv2; import mh, alive
A = '/root/work/ext/npm/ara/assets/'; OUT = os.environ.get('CAST_OUT', '/home/user/hakoc5415/everybody-rows/assets/cast/'); SP = '/tmp/claude-0/s/331607995696/scratchpad/'; os.makedirs(OUT, exist_ok=True)
M, X = mh.M, mh.X; GRIN = mh.SMILE; ix = {b: i for i, b in enumerate(mh.BONES)}; nb = len(mh.BONES)
def pack(f):
    b = gzip.open(A + 'proxies/' + f + '.pack').read(); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); o = 8 + n; o += -o % 4; T = dict(Uint32Array=np.uint32, Float32Array=np.float32, Uint8Array=np.uint8, Uint16Array=np.uint16, Int32Array=np.int32)
    r = {a['name']: np.frombuffer(b, T[a['type']], a['length'], o + a['offset']) for a in h['arrays']}; r['meta'] = h['meta']; return r
def img(f): a = cv2.imread(A + 'textures/' + f, -1); a = a if a.ndim == 3 else cv2.cvtColor(a, cv2.COLOR_GRAY2BGR); return (np.dstack([a, np.full(a.shape[:2], 255, np.uint8)]) if a.shape[2] == 3 else a)[..., [2, 1, 0, 3]].astype(np.float32) / 255
class Body:
    def __init__(s, spec, height):
        V = mh.BASE_V.copy(); [mh.target(V, n, k) for n, k in spec.items()]; s.raw = V; s.V, s.J, s.W, _, s.JJ = mh.body(spec, height); f = V[:13380, 1].min(); s.k = height / (V[:13380, 1].max() - f); s.off = np.array([0, f, 0])
    def fit(s, p):   # clothes hang on the body by three corners each and an offset
        R = p['refs'].reshape(-1, 3).astype(int); w = p['weights'].reshape(-1, 3); d = p['offsets'].reshape(-1, 3).astype(float); sc = np.ones(3)
        for i, q in enumerate(p['meta'].get('scale') or []):
            if q: sc[i] = abs(s.raw[int(q[0])][i] - s.raw[int(q[1])][i]) / q[2]
        P = (s.raw[R] * w[..., None]).sum(1) + d * sc; W = (s.W[R] * np.maximum(w, 0)[..., None]).sum(1); W /= np.maximum(W.sum(1, keepdims=True), 1e-9); s.last = (R, w); return (P - s.off) * s.k, W
def faces(p):   # -> triangles as (vertex, uv) index pairs
    fv, fu, fs = p['faceVerts'], p.get('faceUVs', p.get('faceUvs')), p['faceSizes']; a, b, o = [], [], 0
    for n in (int(q) for q in fs):
        for k in range(1, n - 1): a.append((fv[o], fv[o + k], fv[o + k + 1])); b.append((fu[o], fu[o + k], fu[o + k + 1]))
        o += n
    return np.array(a), np.array(b)
class Person:
    """gathers parts; each part keeps its own piece of the one picture"""
    def __init__(s, name, spec, height, size=1024): s.name, s.b, s.parts, s.size, s.spec, s.h, s.fixed = name, Body(spec, height), [], size, spec, height, False; s.pic = np.zeros((size, size, 4), np.float32); s.pic[..., 3] = 1; alive.settle(s.b)
    def add(s, P, F, U, W, zone, tris, cell, picture, flutter=None, tone=(1, 1, 1), rough=.7, sharp=1., low=None, nor=None): cell = s.at(cell); s.parts.append(dict(P=np.asarray(P, float), F=np.asarray(F), U=np.asarray(U, float), W=W, zone=zone, tris=tris, cell=cell, pic=picture, fl=flutter if flutter is not None else np.zeros(len(P)), tone=np.array(tone), rough=rough, sharp=sharp, low=tris if low is None else low, nor=nor)); return s.parts[-1]
    def at(s, c):   # a large picture of 1536: the head has a thousand points each way, everything else keeps its size and moves aside
        if s.size == 1024 or s.fixed: return c
        x, y, w, h = c; return (x + 512, y, w, h) if x >= 512 else (x, y + 512, w, h)
    def cloth(s, f, picture, zone, tris, cell, tone=(1, 1, 1), rough=.75, keep=None, grow=0., low=None):
        p = pack(f); P, W = s.b.fit(p); F, Fu = faces(p); uv = p['uvs'].reshape(-1, 2); uv = np.stack([uv[:, 0], 1 - uv[:, 1]], 1)
        if grow: P = P + normals(P, F) * (grow(P)[:, None] if callable(grow) else grow)
        if keep is not None: k = keep(P[F].mean(1)); F, Fu = F[k], Fu[k]
        q = s.add(P, F, uv[Fu], W, zone, tris, cell, img(picture) if isinstance(picture, str) else picture, tone=tone, rough=rough, low=low); q['refs'] = s.b.last; q['moves'] = 'shape' if f.startswith('hair_') else f.split('_')[0] in ('eyebrows', 'eyelashes', 'teeth'); return q
    def skin(s, picture, head, hands, more=None, tone=(1, 1, 1), tris=(2300, 700), low=(None, None)):
        """head and hands from the photographed skin, each with its own cell"""
        F, U = [], []
        for (v, t), g in zip(mh.BASE_F, mh.BASE_G):
            if g == 'body':
                for k in range(1, len(v) - 1): F.append((v[0], v[k], v[k + 1])); U.append((t[0], t[k], t[k + 1]))
        F, U = np.array(F), np.array(U); T = np.stack([mh.BASE_T[:, 0], 1 - mh.BASE_T[:, 1]], 1); P = s.b.V; c = P[F].mean(1); a = img(picture); neck = s.b.J[ix['neck']]; hand = [s.b.J[ix['hand' + q]] for q in 'LR']
        m = T[U].mean(1); kh = (m[:, 0] > .60) & (m[:, 1] > .12) & (m[:, 1] < .87) & (c[:, 1] > neck[1] - .12); kn = (m[:, 1] > .84) & (m[:, 0] > .34) & (m[:, 0] < .80) & (np.abs(c[:, 0]) > abs(hand[0][0]) - .16); w = s.b.W[F].mean(1); nail = (w[:, ix['handL']] + w[:, ix['handR']] > .5) & ~kn   # both hands lie beside each other in the picture, the left one up to .80; the nails lie elsewhere and take the colour of the skin next to them
        from scipy.spatial import cKDTree; U = U.copy(); T = np.concatenate([T, m[kn]]); U[nail] = (len(T) - kn.sum() + cKDTree(c[kn]).query(c[nail])[1])[:, None]; kn = kn | nail
        for k, cell, n, sh, lo_ in ((kh, head, tris[0], 1., low[0]), (kn, hands, tris[1], .5, low[1])):
            if cell is None: continue
            f, u = F[k], T[U[k]]
            lo, hi = np.percentile(u.reshape(-1, 2), 0, axis=0), np.percentile(u.reshape(-1, 2), 100, axis=0); h, w = a.shape[:2]; x0, y0, x1, y1 = int(lo[0] * w), int(lo[1] * h), int(np.ceil(hi[0] * w)), int(np.ceil(hi[1] * h)); crop = a[y0:y1, x0:x1]; s.rect = s.rect if hasattr(s, 'rect') else [x0 / w, y0 / h, x1 / w, y1 / h]; s.add(P, f, (u * [w, h] - [x0, y0]) / [x1 - x0, y1 - y0], s.b.W, 2, n, cell, crop, tone=tone, rough=.5, sharp=sh, low=lo_)
    def eyes(s, picture, cell, tris=160, low=None):
        F, U = [], []
        for (v, t), g in zip(mh.BASE_F, mh.BASE_G):
            if g in ('helper-l-eye', 'helper-r-eye'):
                for k in range(1, len(v) - 1): F.append((v[0], v[k], v[k + 1])); U.append((t[0], t[k], t[k + 1]))
        F = np.array(F); P = s.b.V; a = img(picture); W = np.zeros((len(P), nb)); W[:, ix['head']] = 1
        # look straight ahead: put the iris from the picture on by angle
        U2 = np.zeros((len(F), 3, 2))
        for sd in (1, -1): k = P[F].mean(1)[:, 0] * sd > 0; q = P[F[k]]; c = (q.reshape(-1, 3).min(0) + q.reshape(-1, 3).max(0)) / 2; d = q - c; d /= np.linalg.norm(d, axis=2, keepdims=True); U2[k] = .5 + d[..., :2] * [1, -1] * .30 * (d[..., 2:] > 0) + d[..., :2] * [1, -1] * .45 * (d[..., 2:] <= 0)
        s.add(P, F, U2, W, 0, tris, cell, iris(a, 256 if cell[2] > 128 else 128), rough=.08, low=low)['moves'] = 'shape'
    def bone(s, P, b): W = np.zeros((len(P), nb)); W[:, ix[b]] = 1; return W
    def near(s, P, skip=()):   # weights from the closest body surface
        from scipy.spatial import cKDTree; t = cKDTree(s.b.V[:13380]); d, i = t.query(P, 8); w = 1 / (d * d + 1e-5); W = (s.b.W[i] * w[..., None]).sum(1); return W / W.sum(1, keepdims=True)
def iris(a, n=128):   # the photographed iris in the middle of a white eye, a dark rim around it and a little blood in the corners
    h, w = a.shape[:2]; q = n / 2; o = np.ones((n, n, 4), np.float32) * [.84, .82, .79, 1]; y, x = np.mgrid[0:n, 0:n]; r = np.hypot(x - q + .5, y - q + .5) / q; g = a[..., :3].mean(2); c = np.unravel_index(cv2.GaussianBlur(g, (0, 0), w / 60).argmin(), g.shape); R = w * .115; e = n * 27 / 128; m = cv2.remap(a[..., :3], (c[1] + (x - q + .5) / e * R).astype(np.float32), (c[0] + (y - q + .5) / e * R).astype(np.float32), cv2.INTER_LINEAR); k = np.clip((27 / 64 * .98 - r) / .03, 0, 1)[..., None]; o[..., :3] = o[..., :3] * (1 - k) + m * k
    if n > 128: rim = np.exp(-((r - .415) / .035) ** 2)[..., None]; o[..., :3] = o[..., :3] * (1 - .62 * rim); red = np.clip((r - .55) / .45, 0, 1)[..., None]; o[..., :3] *= 1 - red * [.05, .22, .24]
    return o
def normals(P, F): n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P); [np.add.at(N, F[:, i], n) for i in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def solid(rgb, n=32, noise=.06, seed=1): r = np.random.default_rng(seed); a = np.ones((n, n, 4), np.float32); a[..., :3] = np.clip(np.array(rgb) ** (1 / 2.2) * (1 + noise * cv2.GaussianBlur(r.normal(size=(n, n)), (0, 0), 1.)[..., None] * 2), 0, 1); return a
def strands(rgb, n=256, seed=2, wave=4., dark=.45):
    """hair running down the picture"""
    r = np.random.default_rng(seed); q = r.normal(size=(n, n)).astype(np.float32); a = cv2.GaussianBlur(q, (0, 0), sigmaX=.7, sigmaY=26); a += .8 * cv2.GaussianBlur(r.normal(size=(n, n)).astype(np.float32), (0, 0), sigmaX=2.4, sigmaY=50) * 3; a = (a - a.min()) / np.ptp(a); y, x = np.mgrid[0:n, 0:n].astype(np.float32); a = cv2.remap(a, x + wave * np.sin(y / n * 9 + 1), y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); k = np.clip((a - .30) / .4, 0, 1)[..., None]; c = np.array(rgb) * (dark + (1.35 - dark) * k); return np.dstack([np.clip(c, 0, 1) ** (1 / 2.2), np.ones((n, n, 1))]).astype(np.float32)
def photo(m, metres=None): a = cv2.imread('/root/work/mat/' + m + '_c.webp', -1)[..., [2, 1, 0]].astype(np.float32) / 255; return np.dstack([a, np.ones(a.shape[:2] + (1,), np.float32)])
def planar(P, F, scale=1., c=(0, 0), axes=(0, 1)): q = P[F][..., axes] * [1, -1]; lo = q.reshape(-1, 2).min(0); sz = np.ptp(q.reshape(-1, 2), axis=0).max(); return (q - lo) / sz
def around(P, F, c, h0, h1, turns=2.):
    """wrap a picture around an upright axis; u follows the angle, v the height"""
    a = np.arctan2(P[:, 0] - c[0], P[:, 2] - c[1]) / (2 * math.pi) * turns; v = (h1 - P[:, 1]) / (h1 - h0); u = a[F]; u = u - np.round(u - u[:, :1]) * (np.abs(u - u[:, :1]) > turns / 2) ; u = np.abs((u - u.min()) % 2 - 1); return np.stack([u.clip(.01, .99), v[F].clip(.01, .99)], -1)
def simplify(P, F, U, n):
    """fewer triangles, keeping the edges of the picture pieces"""
    import subprocess, tempfile; key = np.concatenate([F.reshape(-1, 1), np.round(U.reshape(-1, 2) * 4096)], 1).astype(np.int64); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); return first, inv.reshape(-1, 3)
def grin(p, H, cell, zone=0):
    """the inside of the mouth: taken out of the skin, and a picture of teeth and tongue put in its place"""
    q = p.parts[0]; k = alive.hollow(p, H, q['P'], q['F']); print('  inside of the mouth', (~k).sum()); q['F'], q['U'] = q['F'][k], q['U'][k]; P, F, U, T, Sh = alive.mouth(p, H); q = p.add(P, F, U, p.bone(P, 'head'), zone, 99999, cell, alive.mouthpic(cell[2], cell[3]), rough=.95, low=60, nor=np.tile([0, .1, .995], (len(P), 1))); q.update(neck=True, ao=1., T=T, Sh=Sh, moves=None, near=60); return q
def weld(P, F): u, i = np.unique(np.round(P * 1e5).astype(np.int64), axis=0, return_inverse=True); i = i.ravel(); Q = np.zeros((len(u), 3)); Q[i] = P; return normals(Q, i[F])[i]   # no seam in the light where a surface closes on itself
def build(p, lods=(6500, 2600, 900, 260)):
    # a person with a large picture has one level more: the first is only for the one drummer in front. The simplifier measures its error against the whole part, so small things (fingers, a collar, the neck inside a shirt) would go first: parts with 99999 triangles are left alone.
    # 'neck': goes down into the clothes, whoever waves shows more of it; it is neither culled nor blackened by what hangs over it
    import subprocess
    s = p.size; V, N, UV, W, EX, I = [], [], [], [], [], []; o = 0; parts = []; MO, SH = [], []; live = alive.gather(p.live, p.parts)
    for q, (T_, S_) in zip(p.parts, live):
        x, y, w, h = q['cell']; pic = cv2.resize(q['pic'], (w, h), interpolation=cv2.INTER_AREA if q['pic'].shape[1] >= w else cv2.INTER_CUBIC); lin = pic[..., :3] ** 2.2 * q['tone']; p.pic[y:y + h, x:x + w, :3] = np.clip(lin, 0, 1) ** (1 / 2.2); p.pic[y:y + h, x:x + w, 3] = pic[..., 3]
        P, F, U = q['P'], q['F'], q['U'].clip(0, 1); n = weld(P, F) if q['nor'] is None else q['nor']; U = (U * [w - 3, h - 3] + [x + 1.5, y + 1.5]) / s; key = np.concatenate([F.reshape(-1, 1), np.round(U.reshape(-1, 2) * 16384)], 1).astype(np.int64); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); a = F.reshape(-1)[first]; V.append(P[a]); N.append(n[a]); UV.append(U.reshape(-1, 2)[first]); W.append(q['W'][a]); EX.append(np.stack([q['fl'][a], np.full(len(a), q['zone']), np.ones(len(a)), np.full(len(a), q['rough'])], 1)); I.append(inv.reshape(-1, 3) + o); MO.append(T_[a]); SH.append(S_[a]); parts.append((o, len(a), q['tris'], q['sharp'], q['low'], bool(q.get('neck')))); o += len(a)
    V, N, UV, W, EX, F = (np.concatenate(q) for q in (V, N, UV, W, EX, I)); own = np.concatenate([np.full(q[1], q[2] > 0) for q in parts]); sets = [np.concatenate([i for i, q, r in zip(I, parts, p.parts) if q[k] > 0 and not r.get('sewn')]) for k in (2, 4)]; EX[:, 2] = occlusion(V, sets[0], N) if own.all() else np.where(own, occlusion(V, sets[0], N), occlusion(V, sets[1], N)); np.savez(f'/tmp/cast_{p.name}.npz', V=V.astype(np.float32), F=F.astype(np.uint32), U=UV.astype(np.float32)); total = sum(q[4] for q in parts); close = p.size > 1024
    # one index list per level of detail over the same corners
    raw = f'/tmp/cast_{p.name}'; V.astype(np.float32).tofile(raw + '.v'); UV.astype(np.float32).tofile(raw + '.u'); N.astype(np.float32).tofile(raw + '.n'); deep = EX[:, 2].copy(); nk = np.concatenate([np.full(q[1], q[5]) for q in parts]); deep[nk] = 1; EX[nk, 2] = .45 + .55 * EX[nk, 2]; EX[:, 2] = np.maximum(EX[:, 2], np.concatenate([np.full(q[1], r.get('ao', 0.)) for q, r in zip(parts, p.parts)])); hr = EX[:, 1] == 4; EX[hr, 2] = .40 + .60 * EX[hr, 2]; EX[:, 2] = np.where(~np.bool_(close) & (EX[:, 1] == 2), .55 + .45 * EX[:, 2], EX[:, 2]); EX[:, 2].astype(np.float32).tofile(raw + '.a');   # those who are never seen from arm's length: no deep shadow on their skin, it would grow into a stain where the shape is plain
    [f.astype(np.uint32).tofile(f'{raw}.{i}.f') for i, f in enumerate(I)]; [(f[deep[f].max(1) > .30] if close and q['zone'] == 2 else f[(deep[f].max(1) > .24) | (np.abs(V[f][..., 0]).max(1) > .034) | (V[f][..., 1].max(1) > p.b.JJ['eye.L____head'][1] - .028)] if q['zone'] == 2 else f).astype(np.uint32).tofile(f'{raw}.{i}.g') for i, (f, q) in enumerate(zip(I, p.parts))];   # .g: for the crowd, without the inside of mouth and nose
    json.dump(dict(parts=[[int(q[2]), q[3], int(q[4]), 3, bool(r.get('own')), int(r.get('near', 0)), r.get('hold')] for q, r in zip(parts, p.parts)], close=close, lods=[1.] * close + [l / total for l in lods]), open(raw + '.json', 'w')); r = subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(mh.__file__)), 'cast_lods.mjs'), raw], capture_output=True, text=True); print(r.stdout.strip(), r.stderr[-600:])
    top = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, top, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-6); w = np.round(w * 255).astype(int); w[:, 0] += 255 - w.sum(1); blob = b''; info = dict(cast=1, lods=[]); lo, hi = V.min(0), V.max(0)
    def put(a): nonlocal blob; blob += b'\0' * (-len(blob) % 4); r = [len(blob), int(a.size)]; blob += a.tobytes(); return r
    L = [np.fromfile(f'{raw}.lod{i}', np.uint32) for i in range(len(lods) + close)]; use = np.unique(np.concatenate(L)); to = np.zeros(len(V), np.int64); to[use] = np.arange(len(use)); V, N, UV, EX, top, w = (q[use] for q in (V, N, UV, EX, top, w))   # only the corners somebody uses
    far = np.zeros(len(to), bool); far[np.unique(np.concatenate(L[close:]))] = True; ids, table, mo = alive.packed(np.concatenate(MO)[use], np.concatenate(SH)[use], far[use], np.isin(top[:, 0], alive.HANDS)); info['mo'] = dict(mo, at=put(table), rect=[round(float(q), 5) for q in p.rect], cell=[p.parts[0]['cell'][2], s], tone=[round(float(x), 4) for x in (lambda a: np.median(a[int(len(a) * .26):int(len(a) * .73), int(len(a[0]) * .26):int(len(a[0]) * .73), :3].reshape(-1, 3), 0) ** 2.2)(p.parts[0]['pic']) * p.parts[0]['tone']], grip={k: [round(float(x), 4) for x in v] for k, v in p.live.grip.items()})
    big = len(V) > 65535; assert not big, len(V); com = dict(mo=put(ids), pos=put(V.astype(np.float32)), nor=put(np.round(np.concatenate([N, 0 * N[:, :1]], 1) * 127).astype(np.int8)), uv=put(np.round(UV * 65535).astype(np.uint16)), si=put(top.astype(np.uint8)), sw=put(w.astype(np.uint8)), ex=put(np.stack([np.round(EX[:, 0] * 255), EX[:, 1], np.round(EX[:, 2] * 255), np.round(EX[:, 3] * 255)], 1).astype(np.uint8)))
    for f in L: f = to[f]; info['lods'].append(dict(com, idx=put(f.astype(np.uint16)), tris=len(f) // 3))
    h = json.dumps(info).encode(); h += b' ' * (-len(h) % 4); open(OUT + p.name + '.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob); cv2.imwrite(OUT + p.name + '.webp', (np.clip(p.pic[..., [2, 1, 0, 3]], 0, 1) * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); print(p.name, len(V), 'verts', len(blob) // 1024, 'KB', os.path.getsize(OUT + p.name + '.webp') // 1024, 'KB', [l['tris'] for l in info['lods']])
def occlusion(V, F, N, rays=int(os.environ.get('RAYS', 48)), far=.45):
    import mathutils; from mathutils.bvhtree import BVHTree; t = BVHTree.FromPolygons(V.tolist(), F.tolist()); r = np.random.default_rng(3); D = r.normal(size=(rays, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); u, first, inv = np.unique(np.round(np.concatenate([V * 500, N * 6], 1)).astype(np.int64), axis=0, return_index=True, return_inverse=True); o = np.zeros(len(u)); 
    for k, i in enumerate(first):
        n = N[i]; p = V[i] + n * .004; d = D * np.sign(D @ n)[:, None]; c = d @ n; s_ = 0.
        for q, w in zip(d, c):
            h = t.ray_cast(p.tolist(), q.tolist(), far)[3]
            if h is None: s_ += w
            elif h > .004: s_ += w * min(h / far, 1) ** 1.0 * .8
        o[k] = s_ / c.sum()
    return (o[inv.ravel()] ** .85).clip(.12, 1)
def preview(p, views=((0, 1.0, 3.4, 1.0, 34), (.9, 1.62, 1.15, 1.58, 40))):
    import bpy; from land import fresh, Vector; S = fresh(); z = np.load(f'/tmp/cast_{p.name}.npz'); V = z['V'][:, [0, 2, 1]] * [1, -1, 1]; me = bpy.data.meshes.new('p'); me.from_pydata(V.tolist(), [], z['F'].tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); l = me.uv_layers.new(name='u'); l.data.foreach_set('uv', np.stack([z['U'][:, 0], 1 - z['U'][:, 1]], 1)[z['F'].ravel()].astype(np.float32).ravel()); o = bpy.data.objects.new('p', me); S.collection.objects.link(o); m = bpy.data.materials.new('p'); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; t = n.nodes.new('ShaderNodeTexImage'); cv2.imwrite(f'/tmp/cast_{p.name}.png', (np.clip(p.pic[..., [2, 1, 0, 3]], 0, 1) * 255).astype(np.uint8)); t.image = bpy.data.images.load(f'/tmp/cast_{p.name}.png'); t.image.alpha_mode = 'CHANNEL_PACKED'; n.links.new(t.outputs[0], b.inputs[0]); g = n.nodes.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .4; n.links.new(t.outputs[1], g.inputs[0]); n.links.new(g.outputs[0], b.inputs['Alpha']); b.inputs['Roughness'].default_value = .65; me.materials.append(m)
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.45, .5, .58, 1); L = bpy.data.lights.new('l', 'SUN'); L.energy = 3.2; L.angle = .1; q = bpy.data.objects.new('l', L); S.collection.objects.link(q); q.rotation_euler = (.9, .1, .7); im = []
    for i, (x, y, d, ly, lens) in enumerate(views): c = bpy.data.cameras.new('c'); c.lens = lens; q = bpy.data.objects.new('c', c); S.collection.objects.link(q); q.location = (x, -d, y); q.rotation_euler = (Vector((0, 0, ly)) - q.location).to_track_quat('-Z', 'Y').to_euler(); S.camera = q; S.render.film_transparent = False; S.view_settings.view_transform = 'AgX'; S.cycles.samples = 14; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 460, 640; S.render.image_settings.file_format = 'PNG'; S.render.filepath = f'/tmp/cp{p.name}{i}.png'; bpy.ops.render.render(write_still=True); im.append(cv2.imread(S.render.filepath))
    im.append(cv2.resize((np.clip(p.pic[..., [2, 1, 0]], 0, 1) * 255).astype(np.uint8), (640, 640))); cv2.imwrite(SP + f'cast_{p.name}.png', np.hstack(im))
