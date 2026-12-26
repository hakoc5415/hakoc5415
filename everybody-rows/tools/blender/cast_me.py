"""The player's own drummer, in pieces: six faces for each of two bodies (one shape of mesh, so that a face is only a list of places), every kind of
hair, beard and hat in a file of its own. The body and what it wears are those of the fans and are not stored again. Colours are put on in the game.
usage: cast_me.py head|back m|w,  hair m|w [style …],  beard [style …],  hats,  bits   -> assets/me/"""
import subprocess; ARGV, sys_ = __import__('sys').argv[1:], __import__('sys'); sys_.argv = ['x', 'lars']; from cast_fans import *
OUTM = os.environ.get('ME_OUT', A + 'me/'); os.makedirs(OUTM, exist_ok=True); BODY = dict(m='lars', w='ingrid'); HERE = os.path.dirname(os.path.abspath(mh.__file__)); FACE_W, FACE_H, HEADPX = 768, 896, 768
from alive import FACES, both
STYLE = dict(short04='crop', short02='short', short01='crew', short03='sweep', afro01='afro', long01='long', ponytail01='pony', toigo_curled_under_bob='bob', toigo_blunt_bob_with_bangs='bangs', elvs_french_braid_variation='braid', rehmanpolanski_hair_bun_brown='bun', culturalibre_hair_01='flow', culturalibre_hair_02='quiff', culturalibre_hair_05='wave', bob01='side', elvs_double_mh_braid='twin', elvs_reverse_french_braid_bun='updo')
EYES = [('brownlight', (.62, .40, .30)), ('brownlight', (.26, .17, .15)), ('brownlight', (1.25, 1.1, .8)), ('green', (2.4, 1.9, 1.9)), ('lightblue', (.75, .82, .9)), ('grey', (.85, .95, 1.1))]
smooth = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
def person(b): spec, h = WHO[BODY[b]][:2]; p = Person('me_' + b, spec, h, 1024); p.fixed = True; p.H = headbox(p); p.raw0, p.V0 = p.b.raw.copy(), p.b.V.copy(); p.live = alive.Alive(p, p.H, None); return p
def shape(p, spec):
    """another face on the same skull: neck, ears and the top of the head stay where they are, so that all hair and hats fit"""
    if not spec: p.b.raw, p.b.V = p.raw0.copy(), p.V0.copy(); return
    p.b.raw = alive.other(p, p.H, spec); p.b.V = (p.b.raw - p.b.off) * p.b.k
def crop(p, skin): p.parts = []; p.skin(f'skin_{skin}.jpg', (0, 0, HEADPX, HEADPX), None, tris=(6400, 0)); return p.parts[-1]
def neck(p, skin): n = p.b.J[ix['neck']]; p.parts = []; w = .135 if 'female' in skin else .098; region(p, lambda c: (np.abs(c[:, 0]) < w) & (c[:, 1] > n[1] - .092 - (w - .098)) & (c[:, 1] < n[1] + .075) & alive.bare(p, p.H, c), (0, HEADPX, FACE_W, FACE_H - HEADPX), f'skin_{skin}.jpg', SK, 99999, grow=lambda P: (-.006 * np.clip((np.abs(P[:, 0]) - .060) / .022, 0, 1) if w > .1 else 0.) + alive.tuck(p.H, P)); return p.parts[-1]   # whole: thinned out it comes through the collar
def corners(q, size):
    """a part as corners with one place in the picture each"""
    P, F, U = q['P'], q['F'], q['U'].clip(0, 1); x, y, w, h = q['cell']; U = (U * [w - 3, h - 3] + [x + 1.5, y + 1.5]) / size; n = np.nan_to_num(q['nor'] if q.get('nor') is not None else weld(P, F)); n[np.linalg.norm(n, axis=1) < 1e-6] = (0, 1, 0)
    key = np.concatenate([F.reshape(-1, 1), np.round(U.reshape(-1, 2) * 16384)], 1).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); a = F.reshape(-1)[first]; return a, U.reshape(-1, 2)[first], n[a], inv.reshape(-1, 3)
def pack_(name, groups, meta=None, light=.3, around=None):
    """groups: {name: [parts]}. Every group is thinned out by itself (all of it, and a light one for mirrors) and keeps its own corners.
    A part may have 'shapes': the same corners for other faces. around: (V, F) of what stands close by and takes light away"""
    blob = b''; info = dict(meta or {}, parts={}); live = info.pop('live', None)
    def put(a): nonlocal blob; blob += b'\0' * (-len(blob) % 4); r = [len(blob), int(a.size)]; blob += a.tobytes(); return r
    for g, parts in groups.items():
        V, N, UV, W, EX, I, S = [], [], [], [], [], [], []; o = 0; MO = []
        for q, (T_, _) in zip(parts, alive.gather(live, parts) if live else [(None, None)] * len(parts)):
            a, u, n, i = corners(q, q['size']); MO.append(T_[a] if live else np.zeros((len(a), 4, 3))); V.append(q['P'][a]); N.append(n); UV.append(u); W.append(q['W'][a]); EX.append(np.stack([q['fl'][a], np.full(len(a), q['zone']), np.ones(len(a)), np.full(len(a), q['rough'])], 1)); I.append(i + o); o += len(a)
            S.append([(P[a], (lambda m: m[a])(np.nan_to_num(weld(P, q['F'])))) for P in q.get('shapes', [])])
        V, N, UV, W, EX = (np.concatenate(q) for q in (V, N, UV, W, EX)); F = np.concatenate(I); aV, aF = (np.concatenate([V, around[0]]), np.concatenate([F, around[1] + len(V)])) if around else (V, F); aN = np.concatenate([N, np.tile([0, 1., 0], (len(aV) - len(V), 1))]); EX[:, 2] = np.maximum(occl(aV, aF, aN, len(V)), np.concatenate([np.full(len(np.unique(i)), q.get('ao', 0.)) for q, i in zip(parts, I)])); raw = f'/tmp/me_{os.getpid()}'
        V.astype(np.float32).tofile(raw + '.v'); UV.astype(np.float32).tofile(raw + '.u'); N.astype(np.float32).tofile(raw + '.n'); EX[:, 2].astype(np.float32).tofile(raw + '.a')
        for i, f in enumerate(I): f.astype(np.uint32).tofile(f'{raw}.{i}.f'); f.astype(np.uint32).tofile(f'{raw}.{i}.g')
        json.dump(dict(parts=[[int(min(q['tris'], len(i))), q['sharp'], int(min(q['tris'], len(i)))] for q, i in zip(parts, I)], close=True, lods=[1., light]), open(raw + '.json', 'w')); r = subprocess.run(['node', HERE + '/cast_lods.mjs', raw], capture_output=True, text=True); L = [np.fromfile(f'{raw}.lod{i}', np.uint32).reshape(-1, 3) for i in (0, 1)]
        if r.returncode: raise SystemExit(r.stderr[-800:])
        use = np.unique(np.concatenate([l.ravel() for l in L])); to = np.zeros(len(V), np.int64); to[use] = np.arange(len(use)); top = np.argsort(-W[use], 1)[:, :4]; w = np.take_along_axis(W[use], top, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-6); w = np.round(w * 255).astype(int); w[:, 0] += 255 - w.sum(1); assert len(use) < 65536
        place = lambda P: put(np.round((P - [0, 1., 0]) * 25000).clip(-32767, 32767).astype(np.int16)); nor = lambda n: put(np.round(np.concatenate([n, 0 * n[:, :1]], 1) * 127).astype(np.int8))   # places in twenty-fifths of a millimetre, from a point one metre up
        d = dict(n=len(use), pos=place(V[use]), nor=nor(N[use]), uv=put(np.round(UV[use] * 65535).astype(np.uint16)), si=put(top.astype(np.uint8)), sw=put(w.astype(np.uint8)), ex=put(np.stack([np.round(EX[use, 0] * 255), EX[use, 1], np.round(EX[use, 2] * 255), np.round(EX[use, 3] * 255)], 1).astype(np.uint8)), idx=[put(to[l].astype(np.uint16)) for l in L])
        if live: T_ = np.concatenate(MO)[use]; ids, table, mo = alive.packed(T_, np.zeros((len(T_), 0, 3)), np.zeros(len(T_), bool), np.zeros(len(T_), bool)); d['mo'] = put(ids); d['move'] = dict(mo, at=put(table))
        if S and S[0]: d['shapes'] = [[place(np.concatenate([s[k][0] for s in S])[use]), nor(np.concatenate([s[k][1] for s in S])[use])] for k in range(len(S[0]))]
        info['parts'][g] = d; print(' ', name, g, len(use), 'corners', [len(l) for l in L])
    h = json.dumps(info).encode(); h += b' ' * (-len(h) % 4); open(OUTM + name + '.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob); print(name, len(blob) // 1024, 'KB')
def occl(V, F, N, n, rays=int(os.environ.get('RAYS', 32)), far=.30):
    from mathutils.bvhtree import BVHTree; t = BVHTree.FromPolygons(V.tolist(), F.tolist()); r = np.random.default_rng(3); D = r.normal(size=(rays, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); _, first, inv = np.unique(np.round(np.concatenate([V[:n] * 500, N[:n] * 6], 1)).astype(np.int64), axis=0, return_index=True, return_inverse=True); o = np.zeros(len(first))
    for k, i in enumerate(first):
        m = N[i]; p = V[i] + m * .004; d = D * np.sign(D @ m)[:, None]; c = d @ m; s = 0.
        for q, w in zip(d, c):
            h = t.ray_cast(p.tolist(), q.tolist(), far)[3]; s += w if h is None else w * min(h / far, 1) * .8 if h > .004 else 0
        o[k] = s / c.sum()
    return (np.nan_to_num(o, nan=.6)[inv.ravel()] ** .85).clip(.12, 1)
def lin(c): return np.asarray(c, float) ** 2.2
def save(name, a, q=88): a = np.clip(a, 0, 1); cv2.imwrite(OUTM + name + '.webp', ((a[..., [2, 1, 0, 3]] if a.shape[2] == 4 else a[..., ::-1]) * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); print(name, a.shape, os.path.getsize(OUTM + name + '.webp') // 1024, 'KB')
def surface(p): F = np.array([(v[0], v[j], v[j + 1]) for (v, t), g in zip(mh.BASE_F, mh.BASE_G) if g == 'body' for j in range(1, len(v) - 1)]); c = p.V0[F].mean(1); return p.V0, F[(c[:, 1] > p.b.J[ix['neck']][1] - .12) & (np.abs(c[:, 0]) < .22)]
TONE = lin(np.array([246, 214, 192]) / 255)     # the lightest skin; the game multiplies all others out of it
def head(b):
    p = person(b); H = p.H; F6 = FACES[b]; parts = []; meta = dict(shapes=len(F6), eye=H['eye'].round(5).tolist(), c=H['c'].round(5).tolist(), top=round(float(H['top']), 5), w=round(float(H['w']), 5), front=round(float(H['front']), 5), back=round(float(H['back']), 5), chin=H['chin'].round(5).tolist(), lip=H['lip'].round(5).tolist())
    def make():
        a = crop(p, F6[0][0]); a['zone'] = SK; a['size'] = (FACE_W, FACE_H); n = neck(p, F6[0][0]); alive.whole(p, p.H, [a, n]); n['size'] = (FACE_W, FACE_H); p.parts = []; p.eyes('eyes_brown.png', (0, 0, 160, 160), 900); e = p.parts[-1]; e['zone'] = EYE; p.parts = []; brows(p, (.6, .6, .6), (0, 160, 256, 160) if b == 'm' else (256, 160, 256, 160), (512, 160, 256, 160), b == 'm'); r, l = p.parts; l['zone'] = 9; r['zone'] = HAIR; p.parts = [a]; H_ = p.H; t = grin(p, H_, (768, 160, 192, 144), 9)
        for q in (e, r, l, t): q['size'] = (1024, 320)
        return [a, n, e, r, l, t]
    parts = make(); [q.update(shapes=[]) for q in parts]; meta['live'] = p.live
    for skin, spec in F6[1:]:
        shape(p, spec)
        for q, s in zip(parts, make()): assert len(s['P']) == len(q['P']); q['shapes'].append(s['P'].copy())
    shape(p, {}); a = parts[0]; meta['cheeks'] = cheeks(p, a)
    # the skins: without hair, all in one light tone
    for i, (skin, _) in enumerate(F6):
        dark = 'african' in skin; al, ga = (.25, .62) if dark else (.60, 1.); c = lin(cv2.resize(crop(p, skin + '_bare')['pic'][..., :3], (HEADPX, HEADPX), interpolation=cv2.INTER_AREA)); n = lin(cv2.resize(neck(p, skin + '_bare')['pic'][..., :3], (FACE_W, FACE_H - HEADPX), interpolation=cv2.INTER_AREA)); m = np.median(c[250:520, int(.50 * HEADPX):int(.60 * HEADPX)].reshape(-1, 3), 0); f = np.zeros((FACE_H, FACE_W, 3))
        def even(a, m, s):   # the same tone everywhere, but every line and every spot as it was
            low = cv2.GaussianBlur(a.astype(np.float32), (0, 0), s) + 1e-4; return np.clip(TONE * np.clip(low / m, .3, 2.) ** al * (a / low) ** ga, 0, 1) ** (1 / 2.2)
        f[:HEADPX] = even(c, m, 34); f[HEADPX:] = even(n, np.median(n.reshape(-1, 3), 0), 20); save(f'skin_{b}{i + 1}', f, 91)
    # where hair grows on the scalp, and where a beard would: how much darker each point is
    s, t = (cv2.resize(crop(p, q)['pic'][..., :3], (512, 512), interpolation=cv2.INTER_AREA).mean(2) for q in (f"old_caucasian_{'male' if b == 'm' else 'female'}", f"old_caucasian_{'male' if b == 'm' else 'female'}_bare")); k = np.clip((1 - s / np.maximum(t, .05)) * 1.9 - .06, 0, 1); k[:, int(512 * .56):] *= 0; edge = cv2.GaussianBlur(k, (0, 0), 1.); k = np.clip(.65 * k + .5 * edge, 0, 1); out_ = np.ones((512, 512, 4)); out_[..., 3] = k; save(f'scalp_{b}', out_, 80)
    if b == 'm': save('stubble', stubble(p, a, H), 80)
    pack_('head_' + b, dict(head=parts), meta, light=.25)
def cheeks(p, q):
    """where on the skin's picture the cheeks are: middle, and how far one metre to the side and one metre up reaches there"""
    H = p.H; P, F, U = q['P'], q['F'], q['U'].clip(0, 1); w, h = HEADPX - 3, HEADPX - 3; cy = H['lip'][1] + .034; N = normals(P, F); c = P[F].mean(1); out_ = []
    for s in (1, -1):
        k = np.where((c[:, 0] * s > .015) & (c[:, 0] * s < .078) & (np.abs(c[:, 1] - cy) < .032) & (c[:, 2] > H['eye'][2] - .06) & (N[F].mean(1)[:, 2] > .05))[0]; X_, T = P[F[k]].reshape(-1, 3), U[k].reshape(-1, 2) * [w, h] + 1.5; at = np.abs(X_ - [s * .0435, cy, 0])[:, :2].sum(1).argmin(); o = X_[at]; n = N[F[k]].reshape(-1, 3)[at]; r = np.cross([0, 1., 0], n); r /= np.linalg.norm(r); u = np.cross(n, r); d = X_ - o; near = np.linalg.norm(d, axis=1) < .030; M_ = np.stack([(d @ r), (d @ u), np.ones(len(d))], 1)[near]; c_ = np.linalg.lstsq(M_, T[near], rcond=None)[0]; print('  cheek', s, 'off by', round(float(np.abs(M_ @ c_ - T[near]).mean()), 2), 'px'); out_.append([c_[2].round(2).tolist(), c_[0].round(1).tolist(), c_[1].round(1).tolist()])
    return out_
def stubble(p, q, H):
    e, l, c = H['eye'], H['lip'], H['chin']; P, F, U = q['P'], q['F'], q['U'].clip(0, 1) * 511; x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; nose = l[1] + .020; top = np.interp(x, [0, .010, .028, .042, .056, .066, .074], [nose - .002, nose - .002, nose - .007, l[1] + .006, l[1] + .020, l[1] + .046, e[1]]); hole = (np.sqrt((x / .0255) ** 2 + ((y - l[1] + .0030) / .0075) ** 2) - 1) * .012; d = np.minimum.reduce([top - y, hole, y - (c[1] - .040), z - (c[2] - .108)]); k = np.clip(d / .010, 0, 1)
    a = np.zeros((512, 512), np.float32); v = k[F].mean(1)
    for t, m in zip(U, v):
        if m > 0: cv2.fillPoly(a, [np.round(t * 8).astype(np.int32)], float(m), shift=3)
    a = cv2.GaussianBlur(a, (0, 0), 3.5); r = np.random.default_rng(5); g = r.random((512, 512)).astype(np.float32); g = cv2.GaussianBlur(g, (0, 0), .8); g = np.clip((g - g.mean()) / g.std() * .28 + .62, .15, 1); o = np.ones((512, 512, 4)); o[..., 3] = a * g; return o
def bits():
    a = np.zeros((320, 1024, 4), np.float32); a[..., :3] = .5
    for i, (e, t) in enumerate(EYES):
        q = img(f'eyes_{e}.png'); h, w = q.shape[:2]; y, x = np.mgrid[0:h, 0:w]; g = cv2.GaussianBlur(q[..., :3].mean(2), (0, 0), w / 60); c = np.unravel_index(g.argmin(), g.shape); r = np.hypot(x - c[1], y - c[0]) / (w * .115); k = np.clip((1.02 - r) / .06, 0, 1)[..., None]; q[..., :3] = q[..., :3] * (1 - k) + np.clip(lin(q[..., :3]) * t, 0, 1) ** (1 / 2.2) * k; a[0:160, i * 160:(i + 1) * 160] = cv2.resize(iris(q, 256), (160, 160), interpolation=cv2.INTER_AREA)
    for b in 'mw':
        p = person(b); brows(p, (.6, .6, .6), (0, 160, 256, 160) if b == 'm' else (256, 160, 256, 160), (512, 160, 256, 160), b == 'm')
        for q in p.parts: x, y, w, h = q['cell']; a[y:y + h, x:x + w] = cv2.resize(q['pic'], (w, h), interpolation=cv2.INTER_AREA)
    a[160:304, 768:960] = alive.mouthpic(192, 144); save('bits', a, 92)
def hair(b, styles):
    p = person(b); H = p.H; around = surface(p)
    for f in styles:
        k = STYLE[f]; p.parts = []; ext = 'jpg' if os.path.exists(f'{A_}textures/hair_{f}_dye.jpg') else 'png'; a = img(f'hair_{f}_dye.{ext}')
        p.cloth('hair_' + f, a, HAIR, 3600, (0, 0, 512, 512), low=900); q = p.parts[-1]; q['size'] = (512, 512); pack_(f'hair_{b}_{k}', dict(hair=[q]), around=around)
        if b == 'm': o = cv2.resize(a, (512, 512), interpolation=cv2.INTER_AREA); g = lin(o[..., :3]); g = g.mean(2, keepdims=True) * np.ones(3); m = np.median(g[o[..., 3] > .6]); print('  shade', k, round(float(m), 3)); o[..., :3] = np.clip(g * .30 / m, 0, 1) ** (1 / 2.2); save('hair_' + k, o, 84)
A_ = '/root/work/ext/npm/ara/assets/'
def beards(names):
    p = person('m'); H = p.H; around = surface(p); c, l = H['chin'], H['lip']; ref = p.V0[:13380].copy(); near = cKDTree(ref); D = []
    for _, spec in FACES['m'][1:]: shape(p, spec); D.append(p.b.V[:13380] - ref)
    shape(p, {}); tone = (.5, .5, .5); C = (0, 0, 256, 256); C2 = (256, 0, 256, 256)
    def cut(k):   # keep only part of what has grown
        q = p.parts[-1]; m = k(q['P'][q['F']].mean(1)); q['F'], q['U'] = q['F'][m], q['U'][m]
    for n in names:
        p.parts = []; full = lambda **k: grown(p, H, tone, C, **k)
        if n == 'tash': full(length=.004, full=.8, tash=1.5, under=.0); cut(lambda q: (q[:, 1] > l[1] + .004 - .55 * np.clip(np.abs(q[:, 0]) - .016, 0, 1)) & (np.abs(q[:, 0]) < .041))
        if n == 'goatee': full(length=.030, full=.9, under=.030, rise=.02); cut(lambda q: np.abs(q[:, 0]) < .030 + .1 * (q[:, 1] - l[1]))
        if n == 'short': full(length=.006, full=.42, under=.016, rise=.034, narrow=.2)
        if n == 'full': full(length=.040, full=.85, under=.034, rise=.058)
        if n == 'long': full(length=.105, full=.95, under=.040, rise=.066, narrow=.55)
        if n == 'braid':
            full(length=.075, full=.9, under=.038, rise=.064, narrow=.72); y0 = c[1] - .098; G = [ball((0, y0 - .0135 * i, c[2] - .012 - .002 * i), .0125 - .0008 * i, 12, 8) for i in range(6)] + [ball((0, y0 - .087, c[2] - .024), .0085, 10, 8)]; P, F = join(G); q = P - [0, 0, c[2]]; W = np.zeros((len(P), nb)); W[:, ix['head']], W[:, ix['chest']] = .35, .65; ux = np.stack([np.arctan2(q[:, 0], q[:, 2] + .02) / 3 + .5, (P[:, 1] - P[:, 1].min()) / .03 % 1], -1)[F]; p.add(P, F, np.clip(ux, .02, .98), W, 4, len(F), C2, strands(tone, 192, 5, 2.), rough=.6, low=0, flutter=np.full(len(P), .3))
        for q in p.parts:
            q['P'] = alive.shaved(p, H, q['P']) if n != 'x' else q['P']; q['zone'] = HAIR; q['size'] = (512, 256); q['tris'] = min(q['tris'] or 2200, dict(tash=900, goatee=1700, short=3000).get(n, 3600)); d, i = near.query(q['P'], 8); w = 1 / (d * d + 1e-5); w /= w.sum(1, keepdims=True); q['shapes'] = [q['P'] + (d_[i] * w[..., None]).sum(1) for d_ in D]
        pack_('beard_' + n, dict(hair=p.parts), dict(live=p.live), around=around)
    a = np.ones((256, 512, 4), np.float32); g = strands(tone, 384, 5, 3., .50); k = np.linspace(0, 1, 384)[:, None, None]; g[..., :3] = np.clip(g[..., :3] * (1.04 - .16 * np.exp(-((k - .55) / .12) ** 2)), 0, 1); a[:, :256] = cv2.resize(g, (256, 256)); a[:, 256:] = cv2.resize(strands(tone, 192, 5, 2.), (256, 256)); m = np.median(lin(a[..., :3])); a[..., :3] = np.clip(lin(a[..., :3]) * .30 / m, 0, 1) ** (1 / 2.2); save('beard', a, 84)
def blob(c, r, R, n=9, m=6): P, F = ball((0, 0, 0), 1., n, m); return P * r @ np.asarray(R) + c, F
def knit(n=512):
    """stitches like small Vs, row upon row; red with a border of white and navy, as on every Norwegian winter hat"""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32); s = 16.; u, v = (x / s) % 1, 1 - y / n; a = np.abs(u - .5) * 2; k = ((n - y) / s * 1.15 - a * .55) % 1; f = .55 + .45 * np.clip(np.sin(np.pi * np.clip(k, 0, 1)), 0, 1) ** .7; f *= .72 + .28 * np.clip(np.sin(np.pi * np.clip(a, .06, 1)), 0, 1) ** .6; row = np.floor((n - y) / s * 1.15 - a * .55); col = np.floor(x / s); R_, W_, N_ = lin(np.array([200, 22, 44]) / 255), lin(np.array([246, 242, 232]) / 255), lin(np.array([20, 30, 74]) / 255); c = np.ones((n, n, 3)) * R_
    def put(m, q): c[m] = q
    rib = row < 9; put(rib, N_); put((row == 9) | (row == 21), W_); put((row >= 10) & (row <= 20), W_); d = np.abs((col % 8) - 3.5); h = np.abs(row - 15); put((row >= 10) & (row <= 20) & (d + h < 4.2) & ((d + h > 2.6) | (d + h < 1.2)), N_); put((row == 23) | (row == 26), N_); f = np.where(rib, f * (.62 + .38 * np.clip(np.sin(np.pi * ((x / s) % 2) / 2), 0, 1) ** .8), f); o = np.ones((n, n, 4)); o[..., :3] = np.clip(c * f[..., None] * 1.25, 0, 1) ** (1 / 2.2); return o.astype(np.float32)
CELL = dict(knit=(0, 0, 256, 256), gold=(256, 0, 128, 128), iron=(384, 0, 128, 128), fur=(256, 128, 128, 64), velvet=(384, 128, 64, 64), jewel=(448, 128, 64, 64), white=(256, 192, 64, 64), red=(320, 192, 64, 64), blue=(384, 192, 64, 64), leaf=(448, 192, 64, 64))
def hats():
    p = person('m'); H = p.H; e, c0 = H['eye'][1], H['c']; bw = lambda P: p.bone(P, 'head'); G = {}; around = surface(p)
    def take(name, cells):   # what was just made becomes one hat
        q = [q for q in p.parts if q['tris'] > 0]; assert len(q) == len(cells), (name, len(q)); [a.update(cell=CELL[k], size=(512, 256)) for a, k in zip(q, cells)]; G[name] = q; p.parts = []
    # a woollen hat with a bobble
    rx, rz = H['w'] + .009, (H['front'] - H['back']) / 2 + .010; n, m = 72, 26; prof = [(.001, .002), (.008, 0), (.013, .006), (.0145, .016), (.0145, .036), (.012, .046), (.006, .050)] + [None] * (m - 7); P, U = [], []; hi = H['top'] - e + .030
    for i in range(m):
        for j in range(n + 1):
            a = j / n * 2 * math.pi; z = math.cos(a); base = .030 + .022 * z
            if prof[i]: o, h = prof[i]; r, y = 1., base + h; v = .02 + .26 * i / 6
            else: t = (i - 6) / (m - 7); r = max(0., 1 - t ** 2.7) ** (1 / 2.1); o = .005 + .004 * math.sin(math.pi * t); y = base + .048 + (hi - base - .048) * math.sin(t * math.pi / 2) ** .92; v = .28 + .70 * t
            P.append((( rx + o) * r * math.sin(a), e + y, c0[2] + (rz + o) * r * z)); U.append((j / n * 8, 1 - v))
    P, U = np.array(P), np.array(U); F = np.array([q for i in range(m - 1) for j in range(n) for q in ((i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1), (i * (n + 1) + j, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j))]); u = U[F]; k = np.floor(u[..., 0].min(1) + 1e-6)[:, None]; u[..., 0] = np.where(k % 2 == 0, u[..., 0] - k, 1 - (u[..., 0] - k)); F = outward(P, F, np.array([0, e + .06, c0[2]])); p.add(P, F, u.clip(.004, .996), bw(P), 0, 2600, 0, knit(), rough=.95)
    q = np.array([0, e + hi + .020, c0[2] - .002]); P, F = ball(q, .026, 22, 14); p.add(P, F, planar(P, F), bw(P), 0, 500, 0, fur((.93, .91, .86), 96), rough=.95); tufts(p, P, F, bw(P), np.array((.95, .93, .88)), 0, 900, .020, .0032, down=.15); p.parts[-1]['zone'] = 4; take('beanie', ['knit', 'fur', 'fur'])
    # a wreath of flowers for the seventeenth of May
    ring_ = lambda a, o=0., h=0.: np.array([(rx + .001 + o) * math.sin(a), e + .062 + .022 * math.cos(a) + h, c0[2] + (rz + .001 + o) * math.cos(a)]); W_ = {k: [] for k in ('leaf', 'red', 'white', 'blue', 'gold')}; W_['leaf'].append(rod([ring_(a) for a in np.linspace(0, 2 * math.pi, 26)], .0042, .0042, lambda x: np.array([0, 1., .01]), 6, 80)); rs = np.random.default_rng(4)
    for i in range(17):
        a = (i + .5) / 17 * 2 * math.pi; o = np.array([math.sin(a) * rz, .25 * rx, math.cos(a) * rx]); o /= np.linalg.norm(o); s = np.cross([0, 1., 0], o); s /= np.linalg.norm(s); w = np.cross(o, s); r = .0112 * (1 + .25 * rs.random()) * (1.2 if i % 3 == 0 else 1); C_ = ring_(a, .006, .002 * (i % 2)); k = ('red', 'white', 'blue')[i % 3]; t0 = rs.random() * 6
        for l, (np_, kr) in enumerate(((6, 1.), (5, .62))):
            for t in np.arange(np_) * 2 * math.pi / np_ + t0 + l * .5: d = s * math.cos(t) + w * math.sin(t); b = np.cross(o, d); W_[k].append(blob(C_ + d * r * .78 * kr + o * (.0025 + .0035 * l), np.array([r * .62, r * .46, .0026]) * (1 if l == 0 else .8), [d + o * .25, b, o - d * .25], 8, 5))
        W_['gold'].append(blob(C_ + o * .0078, np.array([.0040, .0040, .0030]), [s, w, o], 7, 5))
        for t in (-1, 1): a2 = a + t * .15; d = s * t * .7 + w * (.7 if i % 2 else -.6); d /= np.linalg.norm(d); W_['leaf'].append(blob(ring_(a2, .004) + d * .008, np.array([.0125, .0052, .0018]), [d, np.cross(o, d), o], 7, 5))
    cols = dict(red=(.62, .012, .03), white=(.88, .86, .80), blue=(.03, .07, .36), leaf=(.045, .16, .03), gold=(.80, .46, .03))
    for k, Q in W_.items(): P, F = join([(P, outward(P, F, P.mean(0)) if len(P) < 200 else F) for P, F in Q]); p.add(P, F, planar(P, F), bw(P), 0, len(F), 0, solid(cols[k], 48, .12), rough=.8)
    G['wreath'] = p.parts; p.parts = []; [a.update(cell=CELL[k], size=(512, 256)) for a, k in zip(G['wreath'], ('leaf', 'red', 'white', 'blue', 'gold'))]; G['wreath'][-1]['cell'] = CELL['gold']; G['wreath'][-1]['pic'] = None
    # iron, as the Vikings had it; and one with wings, as they are painted
    helm(p, H, 0); take('iron', ['iron']); helm(p, H, 0); r = np.array([H['w'] + .017, 0, (H['front'] - H['back']) / 2 + .013]); L = []
    for s in (1, -1):
        q = np.array([s * (r[0] + .004), e + .080, c0[2] + .010]); L.append(('gold', blob(q, np.array([.0075, .017, .017]), np.eye(3), 14, 10)))
        for i in range(7): a = math.radians(8 + 15 * i); l = (.165, .160, .148, .132, .112, .092, .070)[i]; d = np.array([s * .16, math.cos(a), -math.sin(a)]); b = np.array([s * .05, -math.sin(a) * .25, -math.cos(a) * .4]); pts = [q + d * l * t + b * l * .55 * t * t + np.array([s * (.004 + .0022 * i), 0, 0]) for t in (0, .25, .55, .82, 1.)]; L.append(('white', rod(pts, [.0065, .0125, .0135, .0105, .0022], [.0028, .0034, .0030, .0022, .0010], lambda x, s=s: np.array([s, 0, .1]), 10, 16)))
    for k in ('gold', 'white'): P, F = join([(P, outward(P, F, P.mean(0))) for n_, (P, F) in L if n_ == k]); p.add(P, F, planar(P, F), bw(P), 5 if k == 'gold' else 0, len(F), 0, gold() if k == 'gold' else solid((.86, .82, .72), 48, .10), rough=.3 if k == 'gold' else .7)
    take('wings', ['gold', 'gold', 'white']); G['wings'][0]['pic'] = gold(); G['wings'][0]['rough'] = .26
    crown(p, H); take('crown', ['fur', 'gold', 'gold', 'jewel', 'velvet'])
    a = np.zeros((256, 512, 4), np.float32); a[..., 3] = 1; seen = {}
    for q in (q for L in G.values() for q in L):
        if q['pic'] is not None: x, y, w, h = q['cell']; key = q['cell']; a[y:y + h, x:x + w] = seen.setdefault(key, cv2.resize(np.clip(lin(q['pic'][..., :3]) * q['tone'], 0, 1) ** (1 / 2.2), (w, h), interpolation=cv2.INTER_AREA) if q['pic'].shape[2] == 3 else np.dstack([cv2.resize(np.clip(lin(q['pic'][..., :3]) * q['tone'], 0, 1).astype(np.float32) ** (1 / 2.2), (w, h), interpolation=cv2.INTER_AREA), np.ones((h, w))]))
    save('hats', a, 92); meta = dict(eye=H['eye'].round(5).tolist(), c=c0.round(5).tolist(), w=round(float(H['w']), 5), front=round(float(H['front']), 5), back=round(float(H['back']), 5))
    for k, L in G.items():
        full = sum(q['tris'] for q in L); [q.update(tris=int(q['tris'] * min(1, 8500 / full))) for q in L]; pack_('hat_' + k, dict(hat=L), meta, around=around)
def worn():
    """where the hats of the three fans sit on their heads"""
    for k in ('lars', 'ingrid', 'bjorn'): spec, h = WHO[k][:2]; q = Person(k, spec, h, 64); H = headbox(q); O = old(k); y = O['P'][O['F']].mean(1)[:, 1]; m = (O['ex'][:, 1][O['F'][:, 0]] == 0) & (y > H['eye'][1] + .012); P = O['P'][np.unique(O['F'][m])]; f, b = P[P[:, 2] > H['c'][2] + .05], P[P[:, 2] < H['c'][2] - .05]; print(k, 'eye', [0, round(float(H['eye'][1]), 5), round(float(H['c'][2]), 5)], 'w', round(float(H['w']), 5), 'rim front', round(float(f[:, 1].min() - H['eye'][1]), 4), round(float(f[:, 1].max() - H['eye'][1]), 4), 'back', round(float(b[:, 1].min() - H['eye'][1]), 4), 'top', round(float(P[:, 1].max() - H['eye'][1]), 4))
def back(b):
    """the clean cloth between the shoulders, as a picture seen from behind, and the tone of the bare arms"""
    k = BODY[b]; O = old(k); P, U, F, z = O['P'], O['U'], O['F'], O['ex'][:, 1]; m = cv2.imread(SRC + k + '_color.webp', -1)[..., :3]; h, w = m.shape[:2]; c = P[F].mean(1); nn = O['N'][F].mean(1); fz = z[F[:, 0]]
    l = (z == 2) & (np.abs(P[:, 0]) > .22); px = m[(U[l][:, 1] * h).astype(int).clip(0, h - 1), (U[l][:, 0] * w).astype(int).clip(0, w - 1)]; print('ARM', b, lin(np.median(px, 0)[::-1] / 255).round(3).tolist())
    y = P[F[fz == 1]].reshape(-1, 3)[:, 1]; mid = y.min() + np.ptp(y) * .62; s = (fz == 1) & (nn[:, 2] < -.5) & (np.abs(c[:, 0]) < .12) & (np.abs(c[:, 1] - mid) < .14); X_ = P[F[s]].reshape(-1, 3); Q = U[F[s]].reshape(-1, 2) * [w, h]; M_ = np.c_[X_[:, 0], X_[:, 1], np.ones(len(X_))]; good = np.ones(len(X_), bool)
    for _ in range(6): C = np.linalg.lstsq(M_[good], Q[good], rcond=None)[0]; r = np.linalg.norm(M_ @ C - Q, axis=1); good = r < max(np.median(r[good]) * 3, 8)
    tw, th, S_ = .40, .52, 1800; iw, ih = int(tw * S_), int(th * S_); y1 = mid + .27; T = np.array([[-1 / S_, 0, tw / 2], [0, -1 / S_, y1], [0, 0, 1]]); up = cv2.warpAffine(m, (C.T @ T), (iw, ih), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP); g = up.astype(int); red = (g[..., 2] > 110) & (g[..., 1] < 80)
    rows = [j for j in range(int(ih * .12), int(ih * .90)) if (~red[j, int(iw * .12):int(iw * .88)]).mean() > .02]; a, e = rows[0] - 12, rows[-1] + 12; row = up[min(e + 6, ih - 1)].copy(); ok = np.where(red[min(e + 6, ih - 1)])[0]; row = row[ok[np.abs(np.arange(iw)[:, None] - ok[None]).argmin(1)]]; base = lin(np.median(up[red], 0)[::-1] / 255); print('CLOTH', b, base.round(4).tolist()); v = np.sqrt(np.clip(lin(row[:, 2] / 255) / (base[0] * 1.9), 0, 1)); k = int(iw * .13); v[:k], v[-k:] = v[k:2 * k][::-1], v[-2 * k:-k][::-1]; o = np.repeat(np.repeat(cv2.resize(v[None].astype(np.float32), (256, 1), interpolation=cv2.INTER_AREA), 64, 0)[..., None], 3, 2); save('back_' + b, o, 90); print('PRINT', b, dict(w=tw, y0=round(y1 - e / S_, 4), y1=round(y1 - a / S_, 4)))
def many(b, n=256):
    """the skins of the six faces side by side, for the crowd (src/fans.js): above as they are, below with flags on the cheeks"""
    p = person(b); a = crop(p, FACES[b][0][0]); C = cheeks(p, a); fl = flagpic(); fh, fw = fl.shape[:2]; o = np.zeros((2 * n, 6 * n, 3), np.float32); st = cv2.imread(OUTM + 'stubble.webp', -1).astype(np.float32) / 255 if b == 'm' else None; W, H = .034, .0235; x0, y0, x1, y1 = p.rect; X0, X1, Y0, Y1 = .30, 1., .15, .85; print('RECT', b, [round(float(q), 5) for q in (x0 + X0 * (x1 - x0), y0 + Y0 * (y1 - y0), x0 + X1 * (x1 - x0), y0 + Y1 * (y1 - y0))]); cut = lambda c: cv2.resize(c[int(Y0 * HEADPX):int(Y1 * HEADPX), int(X0 * HEADPX):], (n, n), interpolation=cv2.INTER_AREA)   # only the face: all around it there is nothing but skin
    for i in range(6):
        c = cv2.imread(f'{OUTM}skin_{b}{i + 1}.webp')[:HEADPX, :, ::-1].astype(np.float32) / 255
        if b == 'm' and i in (1, 2): k = cv2.GaussianBlur(cv2.resize(st[..., 3], (HEADPX, HEADPX)), (0, 0), 5)[..., None] * (.42 if i == 2 else .26); c = c * (1 - k) + np.array((.16, .12, .10)) * k
        o[:n, i * n:(i + 1) * n] = cut(c)
        if i != 4 or b == 'w':
            for q, r, u in C:   # corners of the flag on the picture of the skin
                q, r, u = map(np.array, (q, r, u)); T = np.array([q + r * x * W / 2 - u * y * H / 2 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], np.float32); M_ = cv2.getPerspectiveTransform(np.array([[0, 0], [fw, 0], [fw, fh], [0, fh]], np.float32), T); m = cv2.warpPerspective(np.ones((fh, fw), np.float32), M_, (HEADPX, HEADPX), flags=cv2.INTER_AREA)[..., None] * .92; c = c * (1 - m) + cv2.warpPerspective(fl.astype(np.float32), M_, (HEADPX, HEADPX), flags=cv2.INTER_AREA) * m
        o[n:, i * n:(i + 1) * n] = cut(c)
    save('../faces_' + b, o, 88)
if __name__ == '__main__':
    w, r = ARGV[0], ARGV[1:]
    if w == 'many': [many(q) for q in (r or 'mw')]
    if w == 'head': head(r[0])
    if w == 'bits': bits()
    if w == 'hats': hats(); worn()
    if w == 'back': back('m'); back('w')
    if w == 'hair': hair(r[0], r[1:] or list(STYLE))
    if w == 'beard': beards(r or ['tash', 'goatee', 'short', 'full', 'long', 'braid'])
