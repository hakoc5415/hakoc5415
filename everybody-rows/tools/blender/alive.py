"""What moves in a face and in a hand, and what makes one face differ from the next: a small shift for every corner, taken from MakeHuman's own expressions.
The game adds them up on the graphics chip (src/fans.js), so a crowd that blinks and shouts costs the phone next to nothing."""
import json, math, numpy as np, mh; from scipy.spatial import cKDTree
M, X = mh.M, mh.X; N0 = 13380   # so many corners belong to the body itself
both = lambda d: {q.replace('?', s): x for q, x in d.items() for s in (('l', 'r') if '?' in q else ('',))}
R = lambda g, african=0., asian=0., old=0.: {k: v for k, v in {M + f'caucasian-{g}-young': -(african + asian + old), M + f'african-{g}-young': african, M + f'asian-{g}-young': asian, M + f'caucasian-{g}-old': old}.items() if v}
FACES = dict(
    m=[('young_caucasian_male', {}),
       ('young_caucasian_male2', {'chin/chin-width-incr': .55, 'chin/chin-bones-incr': .55, 'chin/chin-cleft-incr': .5, 'head/head-square': .45, 'nose/nose-scale-horiz-incr': .3, 'nose/nose-hump-incr': .35, 'eyebrows/eyebrows-trans-down': .3, 'mouth/mouth-scale-horiz-incr': .3}),
       ('middleage_caucasian_male', {**R('male', african=.22), 'nose/nose-hump-incr': .55, 'nose/nose-scale-vert-incr': .30, 'nose/nose-point-down': .25, 'head/head-oval': .55, 'eyes/?-eye-scale-incr': .25, 'mouth/mouth-lowerlip-volume-incr': .25}),
       ('young_african_male', {**R('male', african=.95), 'chin/chin-height-incr': .15}),
       ('young_asian_male', {**R('male', asian=.95), 'nose/nose-scale-horiz-incr': .15}),
       ('old_caucasian_male', {**R('male', old=.70), 'head/head-fat-incr': .35, 'cheek/?-cheek-volume-incr': .40, 'nose/nose-volume-incr': .45, 'eyes/?-eye-bag-incr': .4})],
    w=[('young_caucasian_female', {}),
       ('young_caucasian_female2', {'head/head-round': .55, 'nose/nose-point-up': .35, 'nose/nose-scale-vert-decr': .30, 'cheek/?-cheek-volume-incr': .35, 'eyes/?-eye-scale-incr': .30, 'mouth/mouth-lowerlip-volume-incr': .3}),
       ('middleage_caucasian_female', {**R('female', african=.22), 'nose/nose-hump-incr': .35, 'nose/nose-scale-vert-incr': .20, 'head/head-oval': .45, 'eyes/?-eye-scale-incr': .35, 'mouth/mouth-lowerlip-volume-incr': .35, 'mouth/mouth-upperlip-volume-incr': .2}),
       ('young_african_female', {**R('female', african=.95)}),
       ('young_asian_female', {**R('female', asian=.95)}),
       ('old_caucasian_female', {**R('female', old=.70), 'cheek/?-cheek-volume-incr': .30, 'nose/nose-volume-incr': .25, 'eyes/?-eye-bag-incr': .4})])
smooth = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
SHAPES = 5                      # so many other faces for everybody in the crowd
FACE_, HAND_ = .05, .13         # the furthest anything moves, in metres
def other(p, H, spec):
    """another face on the same skull: neck, ears and the top of the head stay where they are, so that all hair and hats fit. -> every corner of MakeHuman, in its own units"""
    raw0 = p.raw0; V = raw0.copy(); [mh.target(V, n, k) for n, k in both(spec).items()]; P = p.V0; e, c, chin = H['eye'], H['c'], H['chin']; x, y, z = P.T
    s = np.zeros(len(P), bool); s[:N0] = True; s &= (y > e[1] + .05) | (y > e[1] - .02) & (z < c[2] - .02); a, b = raw0[s], V[s]; k = np.sqrt(((a - a.mean(0)) ** 2).sum() / ((b - b.mean(0)) ** 2).sum()); V = (V - b.mean(0)) * k + a.mean(0)
    front = smooth((z - (c[2] - .004 - .055 * np.clip((e[1] - .02 - y) / .05, 0, 1))) / .045); w = front * smooth((e[1] + .088 - y) / .036) * smooth((y - (chin[1] - .052)) / .040); return raw0 + (V - raw0) * w[:, None]
def expressions(spec):
    """RO!, eyes shut, glad, sad: shifts of all corners, in MakeHuman's units. What the face already does at rest is taken into account"""
    has = lambda n: spec.get(X + n, 0.); T = lambda d: (lambda V: ([mh.target(V, X + n, k) for n, k in d.items() if k], V)[1])(np.zeros_like(mh.BASE_V)); LR = lambda n, k: {n.replace('*', 'left'): k, n.replace('*', 'right'): k}
    ro = T({'mouth-open': .52, 'mouth-pursing': .38, 'mouth-corner-puller': -.60 * has('mouth-corner-puller'), 'mouth-part-later': -has('mouth-part-later'), **LR('eyebrows-*-up', .35)})
    shut = T({**LR('eye-*-closure', 1.), **LR('eye-*-opened-up', -has('eye-left-opened-up'))})
    glad = T({'mouth-corner-puller': .34, **LR('eyebrows-*-up', .45), **LR('eye-*-slit', .30)})
    sad = T({'mouth-corner-puller': -min(1.1, has('mouth-corner-puller') + .30), 'mouth-depression': .75, 'mouth-part-later': -has('mouth-part-later'), **LR('eyebrows-*-inner-up', .75), **LR('eyebrows-*-up', -.45), **LR('eye-*-opened-up', -.35)})
    return [ro, shut, glad, sad]
def rot(a, t): a = a / np.linalg.norm(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K
BEND = {1: (22, 38, 42), 2: (62, 82, 48), 3: (64, 86, 50), 4: (66, 86, 50), 5: (66, 82, 48)}      # thumb, and four fingers: how far each joint closes around an oar, in degrees
def fist(V, fingers):
    """the shift of every corner of both hands when they close. V: the body in metres; fingers: both ends of every joint, in metres"""
    D = np.zeros_like(V); grip = {}
    for s in 'LR':
        f = lambda i, j: fingers[f'finger{i}-{j}.{s}']; base = {i: f(i, 1)[0] for i in range(1, 6)}; along = f(3, 3)[1] - f(3, 1)[0]; along /= np.linalg.norm(along); across = base[2] - base[5]; across -= along * (across @ along); across /= np.linalg.norm(across); palm = np.cross(along, across); thumb = f(1, 3)[1] - base[3]; palm *= np.sign(palm @ (thumb - along * (thumb @ along) - across * (thumb @ across))) or 1
        w = {}; tot = np.zeros(len(V))
        for b, l in mh.W.items():
            if b.endswith('.' + s) and (b.startswith('finger') or b.startswith('metacarpal') or b.startswith('wrist') or b.startswith('lowerarm')):
                a = np.zeros(len(V)); i = np.array([q[0] for q in l]); a[i] = [q[1] for q in l]; w[b] = a; tot += a
        out = np.zeros_like(V); used = np.zeros(len(V))
        for i in range(1, 6):
            A = np.eye(3); o = np.zeros(3)      # x -> A x + o
            for j in range(1, 4):
                h, t = f(i, j); d = t - h; d /= np.linalg.norm(d)
                ax = np.cross(d, palm) if i > 1 else np.cross(d, palm * .55 - across * .85)
                Rj = rot(A @ ax, math.radians(BEND[i][j - 1])); h1 = A @ h + o; A = Rj @ A; o = h1 - A @ h; a = w[f'finger{i}-{j}.{s}']; out += a[:, None] * (V @ A.T + o - V); used += a
        k = used > 0; D[k] += out[k] / np.maximum(tot[k], 1e-6)[:, None]; mid = (base[2] + base[3] + base[4] + base[5]) / 4; grip[s] = mid + palm * .030 + along * .012      # where the middle of the oar lies in a closed hand
    return D, grip
class Alive:
    """shifts for the corners of one Person: p.b.V is the body at rest"""
    def __init__(s, p, H, sex):
        s.p, s.H = p, H; p.raw0, p.V0 = p.b.raw.copy(), p.b.V.copy(); k = p.b.k; _, _, _, fingers, _ = mh.body(p.spec, p.h); s.E = [d * k for d in expressions(p.spec)]; s.fist, s.grip = fist(p.V0, fingers); s.S = [(other(p, H, sp) - p.raw0) * k for _, sp in FACES[sex][1:1 + SHAPES]] if sex else []
        from mathutils.bvhtree import BVHTree; lip = H['lip']; V = p.V0[:N0]; F = np.array([(v[0], v[j], v[j + 1]) for (v, _), g in zip(mh.BASE_F, mh.BASE_G) if g == 'body' for j in range(1, len(v) - 1)]); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], n) for i in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); s.skin = BVHTree.FromPolygons(V.tolist(), F.tolist()); s.F = F; c = V[F].mean(1); inside = (np.abs(c[:, 0]) < .034) & (np.abs(c[:, 1] - lip[1]) < .028) & (c[:, 2] < lip[2] - .010 - 9.5 * c[:, 0] ** 2) & (c[:, 2] > lip[2] - .09); s.Fo = F[~inside]; s.outer = BVHTree.FromPolygons(V.tolist(), s.Fo.tolist())
        inner = (np.abs(V[:, 0]) < .030) & (np.abs(V[:, 1] - lip[1]) < .030) & (V[:, 2] < lip[2] - .012); s.near = np.where((V[:, 1] > lip[1] - .14) & ~inner)[0]; s.tree = cKDTree(V[s.near])      # the outside of the head
    def table(s, q):
        """-> (corners, 4, 3) expressions, (corners, SHAPES, 3) other faces, for the places q['P'] of one part"""
        P = q['P']; n = len(P); L = s.E + s.S
        if q.get('refs') is not None: r, w = q['refs']; T = np.stack([(d[r] * w[..., None]).sum(1) for d in L], 1)
        elif n == len(s.p.V0): T = np.stack(L, 1); T[:, 0] += s.fist
        else:
            V, W, I, D = s.p.V0, np.zeros((n, 3)), np.zeros((n, 3), int), np.zeros(n)
            for m, q_ in enumerate(P): _, _, f, D[m] = s.outer.find_nearest(q_.tolist()); I[m] = s.Fo[f]; a, b, c = V[I[m]]; u = np.linalg.lstsq(np.stack([b - a, c - a], 1), q_ - a, rcond=None)[0].clip(0, 1); w = np.array([max(1 - u.sum(), 0), *u]); W[m] = w / w.sum()
            r = q.get('reach', .05); W *= smooth((r - D) / (r * .6))[:, None]; T = np.stack([(e[I] * W[..., None]).sum(1) for e in L], 1)
        return T[:, :4], T[:, 4:]
HIDE = .0058     # with the mouth shut the teeth wait so far above the line of the lips; they come down with the RO, or a white line would show between the lips
ARCH = 14.      # how fast the row of teeth bends away to the sides
SKIN = np.array([(v[0], v[j], v[j + 1]) for (v, _), g in zip(mh.BASE_F, mh.BASE_G) if g == 'body' for j in range(1, len(v) - 1)])
OPEN = np.zeros_like(mh.BASE_V); mh.target(OPEN, X + 'mouth-open', .4); OPEN = OPEN[:N0]
ACROSS = np.linspace(-.024, .024, 17)
def front(V, x, Y):
    """how far forward the skin lies at each height"""
    from mathutils.bvhtree import BVHTree; t = V if isinstance(V, BVHTree) else BVHTree.FromPolygons(V[:N0].tolist(), SKIN.tolist()); return np.array([(t.ray_cast((x, y, .6), (0, 0, -1))[0] or (0, 0, -9.))[2] for y in Y])
def seam(V, k):
    """where the lips meet: the jaw goes down a little, and what then stays above the gap is the edge of the upper lip. k: metres for one of MakeHuman's units. -> its height across the mouth, and how far forward the lips stand"""
    from mathutils.bvhtree import BVHTree; V = V[:N0]; m = np.linalg.norm(OPEN, axis=1); c = (np.abs(V[:, 0]) < .004) & (m > m.max() * .5); c &= V[:, 2] > V[c, 2].max() - .012; guess = V[c, 1].max(); lz = front(V, 0, guess + np.linspace(-.006, .006, 25)).max(); t = BVHTree.FromPolygons((V + OPEN * k).tolist(), SKIN.tolist()); Y = guess + np.linspace(-.020, .012, 129); out = []
    for x in ACROSS:
        g = np.concatenate([[0], front(t, x, Y) < lz - 9.5 * x * x - .0095, [0]]).astype(int); a, b = np.where(np.diff(g) == 1)[0], np.where(np.diff(g) == -1)[0]; near = [(e - s_, e) for s_, e in zip(a, b) if e < 129 and Y[e] > guess - .008]; out.append(Y[max(near)[1]] - .000125 if near else np.nan)
    out = np.array(out); ok = ~np.isnan(out); return np.interp(ACROSS, ACROSS[ok], out[ok]), float(lz)
def gaps(V, k):
    """how far the lips are apart, across the mouth"""
    from mathutils.bvhtree import BVHTree; top, lz = seam(V, k); t = BVHTree.FromPolygons(V[:N0].tolist(), SKIN.tolist()); out = []
    for x, y in zip(ACROSS, top): Y = y + np.arange(-.0100, .0022, .0001); z = front(t, x, Y); out.append((z < z[np.abs(Y - y) < .006].max() - .0042).sum() * .0001)
    return np.array(out), top
def settle(b):
    """nobody stands there with his mouth open: the lower lip comes up until the lips meet"""
    soft = lambda a, w: np.array([(a * (e := np.exp(-((ACROSS - x) / w) ** 2))).sum() / e.sum() for x in ACROSS]); m = np.linalg.norm(OPEN, axis=1); g, top = gaps(b.V, b.k); mid = np.abs(ACROSS) < .019; h = soft(np.interp(ACROSS, ACROSS[mid], np.minimum(g, .0014)[mid]), .006) * 1.25; h *= 1 - smooth((np.abs(ACROSS) - .017) / .007); top = np.interp(ACROSS, ACROSS[mid], top[mid]); V = b.V[:N0]
    y = np.interp(V[:, 0], ACROSS, soft(top, .004)); k = (np.abs(V[:, 0]) < .030) & (V[:, 1] > y - .026) & (V[:, 2] > .02); d = np.interp(V[:, 0], ACROSS, h) * (1 - smooth((y - V[:, 1] - .003) / .022)) * k * smooth((m / m.max() - .10) / .35); b.V[:N0, 1] += d; b.raw[:N0, 1] += d / b.k; print('  lips apart, mm:', np.round(g[2:-2:2] * 1e3, 1), 'come up by', np.round(h[2:-2:2] * 1e3, 1))
def lips(p, H, V=None):
    """where the lips meet on this face or another one. -> height, and how far forward they stand"""
    top, lz = seam(p.b.V if V is None else V, p.b.k); return float(np.median(top[7:10])), lz
def bare(p, H, c):
    """no second skin over chin and lips; everywhere else the neck goes on under the head, or one looks through below the jaw"""
    return (c[:, 1] < H['chin'][1] - .002) | (c[:, 2] < H['chin'][2] - .034)
def whole(p, H, parts):
    """looks at head and neck from all round, level and slightly from above and below, and counts the places where one sees the inside or right through. -> misses, looks"""
    from mathutils.bvhtree import BVHTree; V, F, o = [], [], 0
    for q in parts: V.append(q['P']); F.append(q['F'] + o); o += len(q['P'])
    V, F = np.concatenate(V), np.concatenate(F); t = BVHTree.FromPolygons(V.tolist(), F.tolist()); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); J = p.b.J[mh.BONES.index('neck')]; where = []; bad = looks = 0
    for y in np.linspace(J[1] + .012, H['chin'][1] + .010, 9):
        for a in np.arange(0, 2 * np.pi, np.pi / 36):
            for up in (-.35, 0., .35):
                if up < 0 and y < J[1] + .036: continue      # from below between the shoulders: that is inside the clothes
                d = np.array((np.sin(a), up, np.cos(a))); h, _, f, _ = t.ray_cast((np.array((0, y, J[2])) + d * .5).tolist(), (-d / np.linalg.norm(d)).tolist()); looks += 1; k = h is None or n[f] @ d < 0; bad += k; where.append((round(float(y - J[1]), 3), round(math.degrees(a)), up)) if k else 0
    print('  head and neck: holes', bad, 'of', looks, where[:30]); return bad
def trimmed(p, H, near):
    """a beard: off the lip, with enough of it left for those in the crowd, and its edge round the mouth as it is"""
    y, z = lips(p, H, p.V0)
    for q in p.parts:
        if q.get('reach'): q.update(P=shaved(p, H, q['P']), near=near, hold=[.034, y - .017, y + .016, z - .022])
def tuck(H, P):
    """below the chin the upper edge of the neck lies a little under the skin of the head, so that nobody sees where it ends. Not at the sides and the back: there it would be a step"""
    return -.0032 * smooth((P[:, 1] - H['chin'][1] + .030) / .022) * smooth((P[:, 2] - H['chin'][2] + .066) / .030)
def shaved(p, H, P):
    """a moustache ends above the lip and does not hang over the teeth"""
    y0, lz = lips(p, H, p.V0); y = P[:, 1] - y0; k = (np.abs(P[:, 0]) < .036) & (y > -.0045) & (y < .0125) & (P[:, 2] > lz - .030); P = P.copy(); f = np.clip((.036 - np.abs(P[k, 0])) / .010, 0, 1); to = .0062 + (y[k] + .0045) * (.0125 - .0062) / .0170; P[k, 1] = y0 + y[k] + (np.maximum(to, y[k]) - y[k]) * f; return P
def hollow(p, H, P, F):
    """which faces belong to the inside of the mouth, behind the lips. Nobody needs them: with an open mouth they come through teeth and cheeks. -> True for those that stay"""
    ly, lz = lips(p, H); c = P[F].mean(1); x, y, z = c.T; front = lz - 9.5 * x * x; box = (np.abs(x) < .040) & (np.abs(y - ly) < .034) & (z < front - .0065) & (z > lz - .11); out = np.ones(len(F), bool); t = p.live.skin; n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    for i in np.where(box)[0]: out[i] = t.ray_cast((c[i] + n[i] * .0006).tolist(), n[i].tolist(), .07)[3] is None
    return out
def mouth(p, H, n=11):
    """what one sees between the lips, as a picture on a curved card close behind them: the upper teeth stay where they are, the tongue goes down with the jaw. -> P, F, U, shifts"""
    x = np.linspace(-.0245, .0245, n); rows = [(.0100, .0090, 0.), (-.0040, .0095, 0.), (-.0150, .0150, .45), (-.0300, .0290, .85)]; X_ = np.linspace(-.037, .037, 5); b = n * len(rows)
    def card(V):   # behind it plain dark, wider: whatever one sees past the teeth is not the back of the head
        ly, lz = lips(p, H, V); return np.array([(a * (1 - .10 * r), ly + y + HIDE * (r < 2), lz - back - ARCH * a * a) for r, (y, back, _) in enumerate(rows) for a in x] + [(a * (1 if y > 0 else .62), ly + y, lz - .021 - 13. * a * a - (.012 if y < 0 else 0)) for y in (.017, -.026) for a in X_])
    F = [f for r in range(len(rows) - 1) for i in range(n - 1) for f in ((r * n + i, r * n + n + i, r * n + n + i + 1), (r * n + i, r * n + n + i + 1, r * n + i + 1))] + [f for i in range(4) for f in ((b + i, b + 5 + i, b + 6 + i), (b + i, b + 6 + i, b + 1 + i))]; U = [(i / (n - 1), (rows[0][0] - y) / (rows[0][0] - rows[-1][0])) for y, _, _ in rows for i in range(n)] + [(.05, .52)] * 10; g = [w for _, _, w in rows for _ in range(n)] + [0.] * 5 + [.6] * 5
    P, F, U = card(p.b.V), np.array(F), np.array(U); y0, z0 = lips(p, H, p.V0); V = p.V0[:N0]; k = np.argsort(np.linalg.norm(V - [0, y0 - .011, z0 - .002], axis=1))[:6]; T = np.zeros((len(P), 4, 3)); T[:, 0], T[:, 2] = (np.array(g)[:, None] * p.live.E[e][k].mean(0) for e in (0, 2)); T[:2 * n, 0, 1] -= .0076; base = card(p.V0) if p.live.S else None; Sh = np.stack([card(p.V0 + d) - base for d in p.live.S], 1) if p.live.S else np.zeros((len(P), 0, 3)); return P, F, U[F], T, Sh
def mouthpic(w=128, h=96):
    """eight upper teeth, soft and even, in the shadow of the lip; the dark; a tongue"""
    import cv2; k = 6; W, H = w * k, h * k; y, x = np.mgrid[0:H, 0:W].astype(np.float32); mm = (x / W - .5) * 49.; v = y / H * 40.      # millimetres across, and down from ten above the line of the lips
    dark = np.array((.105, .020, .018)) * (1 - .35 * np.clip(np.abs(mm) / 26, 0, 1) ** 2)[..., None]; c = dark * np.ones((H, W, 3)); t = ((mm / 15.5) ** 2 + ((v - 38.) / 13.5) ** 2); tongue = np.clip((1.02 - t) / .10, 0, 1); light = np.clip(1 - ((mm / 12) ** 2 + ((v - 35) / 9.) ** 2), 0, 1); groove = 1 - .22 * np.exp(-(mm / 1.1) ** 2); c = c * (1 - tongue[..., None]) + (np.array((.40, .100, .090)) * (.28 + .95 * light * np.clip((v - 24.5) / 7, 0, 1))[..., None] * groove[..., None]) * tongue[..., None]
    edges = [0, 8.0, 14.2, 20.4, 26.0]; low = [13.6, 12.9, 13.3, 12.2]; m = np.zeros((H, W), np.float32); shade = np.ones((H, W), np.float32)
    for a, b, d in zip(edges[:-1], edges[1:], low):
        q = np.abs(mm); u = (q - (a + b) / 2) / ((b - a) / 2); inside = np.clip((1 - np.abs(u)) * (b - a) / 2 / .28, 0, 1); r = d - 1.5 * np.clip(np.abs(u), 0, 1) ** 4; tooth = inside * np.clip((r - v) / .45, 0, 1); m = np.maximum(m, tooth); shade = np.where((q >= a) & (q < b), .90 + .10 * (1 - u * u), shade)
    side = 1 - .62 * np.clip((np.abs(mm) - 7) / 20, 0, 1) ** 1.3; top = .60 + .40 * np.clip((v - 7.) / 5.5, 0, 1); ivory = np.array((.74, .705, .63)) * (shade * side * top)[..., None]; gap = np.array((.46, .36, .30)) * (side * top)[..., None] * .8; band = np.clip((12.0 - v) / .5, 0, 1)[..., None]; c = c * (1 - band) + gap * band; c = c * (1 - m[..., None]) + ivory * m[..., None]
    a = np.ones((h, w, 4), np.float32); a[..., :3] = np.clip(cv2.resize(c.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA), 0, 1) ** (1 / 2.2); return a
def packed(T, Sh, near, hand):
    """T: (n, 4, 3), Sh: (n, SHAPES, 3); near: who is also there in the crowd; hand: which corners belong to a hand. -> the number of every corner (0: it never moves), the table as bytes, what the game has to know"""
    sh = (np.abs(Sh).max((1, 2)) > 3e-4) & near if Sh.shape[1] else np.zeros(len(T), bool); mv = np.abs(T).max((1, 2)) > 3e-4; A = np.where(sh)[0]; B = np.where(mv & ~sh)[0]; o = np.concatenate([A, B]); ids = np.zeros(len(T), np.uint16); ids[o] = np.arange(len(o)) + 1
    k = np.where(hand, HAND_, FACE_)[:, None]; row = lambda D, w: np.round(D[w] / k[w] * 127).clip(-127, 127).astype(np.int8); return ids, np.concatenate([row(T[:, i], o).ravel() for i in range(4)] + [row(Sh[:, i], A).ravel() for i in range(Sh.shape[1])]), dict(n=len(o), n1=len(A), s=int(Sh.shape[1]))
HANDS = [mh.BONES.index(q + s) for q in ('fore', 'hand') for s in 'LR']
def gather(live, parts):
    """what each part does: a face and its brows move, a beard follows the chin, hair only makes room for another face, everything else keeps still"""
    out = []
    for q in parts:
        T, Sh = live.table(q) if q.get('moves', q.get('P') is not None and len(q['P']) == len(live.p.V0)) else (np.zeros((len(q['P']), 4, 3)), np.zeros((len(q['P']), len(live.S), 3)))
        if q.get('T') is not None: T = q['T']
        if q.get('Sh') is not None: Sh = q['Sh']
        if q.get('moves') == 'shape': T = T * 0
        out.append((T, Sh))
    return out
