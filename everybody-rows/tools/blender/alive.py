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
    ro = T({'mouth-open': .92, 'mouth-pursing': .28, 'mouth-corner-puller': -.55 * has('mouth-corner-puller'), 'mouth-part-later': -has('mouth-part-later'), **LR('eyebrows-*-up', .35)})
    shut = T({**LR('eye-*-closure', 1.), **LR('eye-*-opened-up', -has('eye-left-opened-up'))})
    glad = T({'mouth-corner-puller': .55, 'mouth-part-later': .42, 'mouth-open': .14, **LR('eyebrows-*-up', .45), **LR('eye-*-slit', .30)})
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
        # the inside of the mouth must not come through the cheeks when the mouth opens: there it is drawn together
        from mathutils.bvhtree import BVHTree; lip = H['lip']; V = p.V0[:N0]; F = np.array([(v[0], v[j], v[j + 1]) for (v, _), g in zip(mh.BASE_F, mh.BASE_G) if g == 'body' for j in range(1, len(v) - 1)]); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], n) for i in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); t = BVHTree.FromPolygons(V.tolist(), F.tolist())
        for i in np.where((np.abs(V[:, 0]) < .050) & (np.abs(V[:, 1] - lip[1] + .008) < .050) & (V[:, 2] < lip[2] - .010) & (V[:, 2] > lip[2] - .085))[0]:
            if t.ray_cast((V[i] + N[i] * .0006).tolist(), N[i].tolist(), .055)[3] is None: continue
            for e, k_ in ((s.E[0], (.72, .88)), (s.E[2], (.86, .95))): q = V[i] + e[i]; c = np.array([0, lip[1] - .012, q[2]]); e[i] = c + (q - c) * [*k_, 1.] - [0, 0, .003] - V[i]
        inner = (np.abs(V[:, 0]) < .030) & (np.abs(V[:, 1] - lip[1]) < .030) & (V[:, 2] < lip[2] - .012); s.near = np.where((V[:, 1] > lip[1] - .14) & ~inner)[0]; s.tree = cKDTree(V[s.near])      # the outside of the head
    def table(s, q):
        """-> (corners, 4, 3) expressions, (corners, SHAPES, 3) other faces, for the places q['P'] of one part"""
        P = q['P']; n = len(P); L = s.E + s.S
        if q.get('refs') is not None: r, w = q['refs']; T = np.stack([(d[r] * w[..., None]).sum(1) for d in L], 1)
        elif n == len(s.p.V0): T = np.stack(L, 1); T[:, 0] += s.fist
        else: d, i = s.tree.query(P, 8); w = 1 / (d * d + 1e-6); w /= w.sum(1, keepdims=True); r = q.get('reach', .05); w *= smooth((r - d.min(1)) / (r * .6))[:, None]; T = np.stack([(e[s.near[i]] * w[..., None]).sum(1) for e in L], 1)
        return T[:, :4], T[:, 4:]
def mouth(H, n=5):
    """for those further away: the dark of an open mouth and the upper teeth, a little behind the lips. Shut lips hide it. -> P, F, U"""
    l = H['lip']; x = np.linspace(-.026, .026, n); top, low = l[1] + .008, l[1] - .030; P = np.array([(a * (1 if y == top else .8), y, l[2] - (.0125 if y == top else .034) - 9. * a * a) for y in (top, low) for a in x]); F = np.array([f for i in range(n - 1) for f in ((i, n + i, n + i + 1), (i, n + i + 1, i + 1))]); U = np.stack([P[:, 0] / .052 + .5, (top - P[:, 1]) / (top - low)], 1); return P, F, U[F]
def mouthpic(n=32):
    y, x = np.mgrid[0:n, 0:n] / (n - 1.); a = np.ones((n, n, 4), np.float32); c = np.ones((n, n, 3)) * (.050, .010, .010); c = np.where((y > .62)[..., None], np.array((.30, .055, .05)) * np.clip((y - .55) / .3, 0, 1)[..., None], c); c = np.where((y < .40)[..., None], (.62, .58, .48), c); a[..., :3] = np.clip(c, 0, 1) ** (1 / 2.2); return a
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
        if q.get('moves') == 'shape': T = T * 0
        out.append((T, Sh))
    return out
