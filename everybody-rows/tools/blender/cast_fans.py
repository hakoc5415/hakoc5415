"""The three fans get the head of the others: photographed skin, open eyes, brows, lashes, real hair. What they wear stays what it was.
usage: cast_fans.py lars|ingrid|bjorn  -> assets/<name>.bin and <name>_face.webp (the head has a picture of its own)"""
from cast_north import *; from cast import mh
import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components
A = '/home/user/hakoc5415/everybody-rows/assets/'; SRC = os.environ.get('FANS_SRC', A); OUTF = os.environ.get('CAST_OUT', A); SK, HAIR, EYE = 6, 7, 8
FACE = {X + 'mouth-corner-puller': .95, X + 'mouth-part-later': .22, X + 'eyebrows-left-inner-up': .35, X + 'eyebrows-right-inner-up': .35, X + 'eye-left-opened-up': .50, X + 'eye-right-opened-up': .50, X + 'eyebrows-left-up': .30, X + 'eyebrows-right-up': .30}
bones = lambda d: {k: v for k, v in d.items() if not k.startswith('expression')}
CAP = dict(lars=.50, ingrid=.55, bjorn=.50)
WHO = dict(
    lars=(dict(bones(mh.LARS), **FACE), 1.82, 'skin_young_caucasian_male.jpg', 'eyes_lightblue.png', (.40, .26, .12), ('hair_short04', 'hair_short04_dye.png', (.78, .56, .28))),
    ingrid=(dict(bones(mh.INGRID), **FACE), 1.70, 'skin_young_caucasian_female.jpg', 'eyes_ice.png', (.44, .29, .14), ('hair_elvs_french_braid_variation', 'hair_elvs_french_braid_variation_dye.png', (.92, .64, .32))),
    bjorn=(dict(bones(mh.BJORN), **FACE), 1.90, 'skin_middleage_caucasian_male.jpg', 'eyes_blue.png', (.42, .17, .055), ('hair_short02', 'hair_short02_dye.png', (.62, .24, .075))))
def old(k):
    d = open(SRC + k + '.bin', 'rb').read(); n = struct.unpack('<I', d[:4])[0]; L = json.loads(d[4:4 + n])[0]; o = 4 + n; g = lambda q, t, s: np.frombuffer(d, t, L[q][1], o + L[q][0]).reshape(-1, s); W = np.zeros((L['verts'], nb)); [np.add.at(W, (np.arange(len(W)), g('si', np.uint8, 4)[:, i]), g('sw', np.uint8, 4)[:, i] / 255.) for i in range(4)]
    return dict(P=g('pos', np.float32, 3).astype(float), N=g('nor', np.int8, 4)[:, :3] / 127., U=g('uv', np.uint16, 2) / 65535., W=W, ex=g('ex', np.uint8, 4), F=np.frombuffer(d, np.uint16, L['idx'][1], o + L['idx'][0]).reshape(-1, 3).astype(int))
def flagpic(): a = cv2.imread('/root/work/gen/flag.png')[..., ::-1].astype(np.float32) / 255; return a
def paint(p, part, cell_px, H):
    """the flag on both cheeks, painted into the skin's own picture, a little worn at the edges"""
    P, F, U = part['P'], part['F'], part['U']; pic = part['pic'] = cv2.resize(part['pic'], cell_px, interpolation=cv2.INTER_AREA).copy(); h, w = pic.shape[:2]; N = normals(P, F); fl = flagpic(); fh, fw = fl.shape[:2]; rs = np.random.default_rng(2); wear = cv2.GaussianBlur(rs.random((h, w)).astype(np.float32), (0, 0), 1.6); wear = (wear - wear.mean()) / wear.std(); l, e = H['lip'], H['eye']; cy = l[1] + .034; W_, H_ = .034, .0235; c = P[F].mean(1)
    for s in (1, -1):
        cand = np.where((c[:, 0] * s > .018) & (c[:, 0] * s < .075) & (np.abs(c[:, 1] - cy) < .03) & (c[:, 2] > e[2] - .06) & (N[F].mean(1)[:, 2] > .05))[0]; v = np.unique(F[cand]); q = P[v]; at = np.abs(q - [s * .0435, cy, 0])[:, :2].sum(1).argmin(); o = q[at]; n = N[v][at]; r = np.cross([0, 1., 0], n); r /= np.linalg.norm(r); up = np.cross(n, r)
        for t in cand:
            uv = U[t] * [w, h]; x0, y0 = np.floor(uv.min(0)).astype(int) - 1; x1, y1 = np.ceil(uv.max(0)).astype(int) + 2; x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, w), min(y1, h)
            if x1 <= x0 or y1 <= y0: continue
            X_, Y_ = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); M = np.stack([uv[1] - uv[0], uv[2] - uv[0]], 1); dt = np.linalg.det(M)
            if abs(dt) < 1e-6: continue
            b = np.linalg.solve(M, np.stack([X_.ravel() - uv[0, 0], Y_.ravel() - uv[0, 1]])); b1, b2 = b; ins = (b1 >= -.05) & (b2 >= -.05) & (b1 + b2 <= 1.05); Q = P[F[t, 0]] + b1[:, None] * (P[F[t, 1]] - P[F[t, 0]]) + b2[:, None] * (P[F[t, 2]] - P[F[t, 0]]); a, b_ = (Q - o) @ r / W_ + .5, .5 - (Q - o) @ up / H_; d = np.minimum.reduce([a, 1 - a, (b_) * .7, (1 - b_) * .7]); yy, xx = Y_.ravel().astype(int), X_.ravel().astype(int); al = np.clip((d + .010 * wear[yy, xx]) / .02, 0, 1) * np.clip(.93 + .05 * wear[yy, xx], .6, 1) * ins; k = al > 0
            if not k.any(): continue
            col = fl[np.clip(b_ * fh, 0, fh - 1).astype(int), np.clip(a * fw, 0, fw - 1).astype(int)] * [.94, .92, .90] + .02; pic[yy[k], xx[k], :3] = pic[yy[k], xx[k], :3] * (1 - al[k, None]) + col[k] * al[k, None]
def fan(k):
    spec, height, skin, eye, brow, (hp, hc, ht) = WHO[k]; p = Person(k, spec, height, 1024); H = headbox(p); p.fixed = True; O = old(k); neck = p.b.J[ix['neck']]
    if k == 'ingrid': V = p.b.V; m = np.where((np.arange(len(V)) < 13380) & (np.abs(V[:, 1] - H['eye'][1] + .015) < .060) & (np.abs(V[:, 0]) > H['w'] - .004) & (np.abs(V[:, 0]) < .13))[0]; V[m, 0] = np.sign(V[m, 0]) * (H['w'] - .004 + (np.abs(V[m, 0]) - H['w'] + .004) * .25)   # her ears lie flat under the hair
    p.skin(skin, (0, 0, 768, 768), None, tris=(6200, 0), low=(1150, 0)); s = p.parts[-1]; s['zone'] = SK; paint(p, s, (768, 768), H); p.eyes(eye, (768, 0, 256, 256), 760, 120); p.parts[-1]['zone'] = EYE; brows(p, brow, (768, 256, 256, 192), (768, 448, 256, 160), k == 'bjorn'); wide = .135 if k == 'ingrid' else .098; region(p, lambda c: (np.abs(c[:, 0]) < wide) & (c[:, 1] > neck[1] - .092 - (wide - .098)) & (c[:, 1] < neck[1] + .075), (768, 640, 256, 128), skin, SK, 99999, low=0, grow=(lambda P: -.006 * np.clip((np.abs(P[:, 0]) - .060) / .022, 0, 1)) if k == 'ingrid' else 0.); p.parts[-1]['neck'] = True; region(p, lambda c: (np.abs(c[:, 0]) < .075) & (c[:, 1] > neck[1] - .030) & (c[:, 1] < neck[1] + .075), (768, 640, 256, 128), skin, SK, 0, grow=-.003, low=110)
    # from afar arms and legs are of one plain colour: nothing to smear
    hand = arm(p, .50 if k == 'ingrid' else .72, 3.6)[0]; hem = p.b.J[ix['thighL']][1]; plain = lambda t, lo: (region(p, t, (768, 608, 32, 32), solid((.5, .4, .35), 16, .0), SK, 0, grow=-.002, low=lo), p.parts[-1].update(own=1)); plain(hand, 640); plain(lambda c: (c[:, 1] > .24) & (c[:, 1] < hem + .02) & (np.abs(c[:, 0]) < .34), 150); p.cloth(hp, hc, 4, 3200, (0, 768, 512, 256), tone=ht, low=230)
    # under it, for those far away, a cap in the colour of the hair: the photographed scalp is dark
    e, m_ = H['eye'], H['c']; lo_ = H['lip'][1] - (.02 if k == 'ingrid' else -.045); region(p, lambda q: (np.abs(q[:, 0]) < .12) & ((q[:, 1] > e[1] + .062) | (q[:, 2] < m_[2] - .006) & (q[:, 1] > lo_)) & (q[:, 1] < (9 if k == 'ingrid' else e[1] + .040)), (800, 608, 32, 32), solid(np.clip(np.array(ht) * CAP[k], 0, 1), 16, .10), HAIR, 0, low=300, grow=.014, mode='wrap', scale=3., rough=.6)
    if k == 'bjorn': grown(p, H, (.62, .23, .068), (512, 768, 256, 256), length=.062, tris=3400); p.parts[-1]['low'] = 0; beard(p, H, 1, (.62, .23, .068), (768, 768, 256, 256), length=.062, wide=1.0); p.parts[-1]['low'] = 260
    for q in p.parts:
        if q['zone'] == 4: q['zone'] = HAIR
    # the skin of the face in the tone of the arms
    col = cv2.imread(SRC + k + '_color.webp', -1)[..., [2, 1, 0]].astype(float) / 255; z = O['ex'][:, 1]; P = O['P']; limb = (z == 2) & (np.abs(P[:, 0]) > .22); px = O['U'][limb]; h, w = col.shape[:2]; a = np.median(col[(px[:, 1] * h).astype(int).clip(0, h - 1), (px[:, 0] * w).astype(int).clip(0, w - 1)], 0) ** 2.2; f = np.median(s['pic'][200:560, 200:560, :3].reshape(-1, 3), 0) ** 2.2; s['tone'] = np.clip((a.mean() / f.mean()) ** .55, .7, 1.3) * np.array((1.05, .97, .89)); print(k, 'tone', s['tone'].round(2)); nk = [q for q in p.parts if q['zone'] == SK]; nk[1]['tone'] = nk[2]['tone'] = s['tone']
    for q in nk[3:]: q['pic'] = solid(a, 16, .0); q['tone'] = np.ones(3)
    # what they wear, and their arms and legs, as they are
    F = O['F']; c = P[F].mean(1); fz = z[F[:, 0]]; head = (fz == 2) & (np.abs(c[:, 0]) < .135) & (c[:, 1] > neck[1] - .10) | (fz == 4); n = len(P); g = sp.coo_matrix((np.ones(len(F) * 2), (np.concatenate([F[:, 0], F[:, 1]]), np.concatenate([F[:, 1], F[:, 2]]))), shape=(n, n)); u, inv = np.unique(np.round(P * 1e4).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); G = inv[F]; g = sp.coo_matrix((np.ones(len(G) * 2), (np.concatenate([G[:, 0], G[:, 1]]), np.concatenate([G[:, 1], G[:, 2]]))), shape=(len(u), len(u))); _, lab = connected_components(g, False); lt = lab[G[:, 0]]
    for q in np.unique(lt[fz == 0]):   # the old eyes and teeth
        m = (lt == q) & (fz == 0); Q = P[F[m]].reshape(-1, 3); e = np.ptp(Q, axis=0).max(); o = Q.mean(0)
        if e < .085 and abs(o[1] - (H['eye'][1] + H['lip'][1]) / 2) < .075 and abs(o[0]) < .06 and o[2] > H['c'][2]: head |= m; print('  gone', m.sum(), o.round(2), e.round(3))
    if k == 'ingrid': head |= (fz == 0) & (np.abs(c[:, 0]) < .03) & (c[:, 1] > 1.15) & (c[:, 1] < 1.20) & (c[:, 2] < -.09)   # the ribbon of the plait she no longer has
    for q, (tr, lo) in {0: (99999, 900), 1: (99999, 780), 2: (99999, 0), 3: (99999, 300), 5: (99999, 330)}.items():
        m = (fz == q) & ~head
        if m.any(): p.parts.append(dict(P=P, F=F[m], U=O['U'][F[m]], W=O['W'], zone=q, tris=int(m.sum()), cell=None, pic=None, fl=O['ex'][:, 0] / 255., tone=1, rough=0, sharp=1., low=lo, nor=O['N']))
    return p
def write(p, lods):
    import subprocess
    V, N, UV, W, EX, I = [], [], [], [], [], []; o = 0; parts = []; s = p.size
    for q in p.parts:
        P, F, U = q['P'], q['F'], q['U'].clip(0, 1); n = np.nan_to_num(q['nor'] if q.get('nor') is not None else weld(P, F)); n[np.linalg.norm(n, axis=1) < 1e-6] = (0, 1, 0)
        if q['cell']: x, y, w, h = q['cell']; pic = cv2.resize(q['pic'], (w, h), interpolation=cv2.INTER_AREA if q['pic'].shape[1] >= w else cv2.INTER_CUBIC); p.pic[y:y + h, x:x + w, :3] = np.clip(pic[..., :3] ** 2.2 * q['tone'], 0, 1) ** (1 / 2.2); p.pic[y:y + h, x:x + w, 3] = pic[..., 3]; U = (U * [w - 3, h - 3] + [x + 1.5, y + 1.5]) / s
        key = np.concatenate([F.reshape(-1, 1), np.round(U.reshape(-1, 2) * 16384)], 1).astype(np.int64); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); a = F.reshape(-1)[first]; V.append(P[a]); N.append(n[a]); UV.append(U.reshape(-1, 2)[first]); W.append(q['W'][a]); EX.append(np.stack([q['fl'][a], np.full(len(a), q['zone']), np.ones(len(a)), np.full(len(a), q['rough'])], 1)); I.append(inv.reshape(-1, 3) + o); parts.append((len(a), q['tris'], q['sharp'], q['low'], q['zone'], bool(q.get('neck')))); o += len(a)
    V, N, UV, W, EX, F = (np.concatenate(q) for q in (V, N, UV, W, EX, I)); own = np.concatenate([np.full(q[0], q[1] > 0) for q in parts]); sets = [np.concatenate([i for i, q in zip(I, parts) if q[j] > 0]) for j in (1, 3)]; EX[:, 2] = np.nan_to_num(np.where(own, occlusion(V, sets[0], N), occlusion(V, sets[1], N)), nan=.6); deep = EX[:, 2].copy(); nk = np.concatenate([np.full(q[0], q[5]) for q in parts]); EX[nk, 2] = .45 + .55 * EX[nk, 2]; deep[nk] = 1;   # the neck goes down into the shirt: whoever waves shows more of it, so all of it stays, and it is not black
    raw = f'/tmp/fan_{p.name}'; ey = p.b.JJ['eye.L____head'][1]
    V.astype(np.float32).tofile(raw + '.v'); UV.astype(np.float32).tofile(raw + '.u'); N.astype(np.float32).tofile(raw + '.n'); EX[:, 2].astype(np.float32).tofile(raw + '.a'); total = sum(q[3] for q in parts)
    for i, (f, q) in enumerate(zip(I, parts)): f.astype(np.uint32).tofile(f'{raw}.{i}.f'); g = f[(deep[f].max(1) > .24) | (np.abs(V[f][..., 0]).max(1) > .034) | (V[f][..., 1].max(1) > ey - .028)] if q[4] == SK else f; g.astype(np.uint32).tofile(f'{raw}.{i}.g')
    json.dump(dict(parts=[[int(q[1]), q[2], int(q[3]), 14 if q[4] < SK else 3] for q in parts], close=True, lods=[1.] + [l / total for l in lods]), open(raw + '.json', 'w')); r = subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(mh.__file__)), 'cast_lods.mjs'), raw], capture_output=True, text=True); print(r.stdout.strip(), r.stderr[-600:])
    L = [np.fromfile(f'{raw}.lod{i}', np.uint32) for i in range(len(lods) + 1)]; use = np.unique(np.concatenate(L)); to = np.zeros(len(V), np.int64); to[use] = np.arange(len(use)); V, N, UV, W, EX = (q[use] for q in (V, N, UV, W, EX)); top = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, top, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-6); w = np.round(w * 255).astype(int); w[:, 0] += 255 - w.sum(1); blob = b''; info = []; assert len(V) < 65536
    def put(a): nonlocal blob; blob += b'\0' * (-len(blob) % 4); r = [len(blob), int(a.size)]; blob += a.tobytes(); return r
    com = dict(pos=put(V.astype(np.float32)), nor=put(np.round(np.concatenate([N, 0 * N[:, :1]], 1) * 127).astype(np.int8)), uv=put(np.round(UV * 65535).astype(np.uint16)), si=put(top.astype(np.uint8)), sw=put(w.astype(np.uint8)), ex=put(np.stack([np.round(EX[:, 0] * 255), EX[:, 1], np.round(EX[:, 2] * 255), np.round(EX[:, 3] * 255)], 1).astype(np.uint8)))
    for f in L: f = to[f]; info.append(dict(tris=len(f) // 3, verts=len(V), **com, idx=put(f.astype(np.uint16))))
    h = json.dumps(info).encode(); h += b' ' * (-len(h) % 4); open(OUTF + p.name + '.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob); cv2.imwrite(OUTF + p.name + '_face.webp', (np.clip(p.pic[..., [2, 1, 0, 3]], 0, 1) * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90]); print(p.name, len(V), 'verts', len(blob) // 1024, 'KB', os.path.getsize(OUTF + p.name + '_face.webp') // 1024, 'KB', [l['tris'] for l in info])
if __name__ == '__main__': write(fan(sys.argv[1]), (3300, 1600, 820, 265))
