"""All animation clips for the three fans -> anim_<name>.bin (half floats, 3 texels per bone) + clips.json"""
from motion import *
FAN = dict(lars=(mh.LARS, 1.82), ingrid=(mh.INGRID, 1.70), bjorn=(mh.BJORN, 1.90))
norm = lambda v: v / max(np.linalg.norm(v), 1e-9)
def frame(x, n): x = norm(x); z = norm(np.cross(x, n)); y = np.cross(z, x); return np.stack([x, y, z], 1)
def ik(s, t, a, b, pole):
    d = t - s; L = min(np.linalg.norm(d), (a + b) * .999); d = norm(d); k = (a * a + L * L - b * b) / (2 * a * L); h = np.sqrt(max(1 - k * k, 0)) * a; p = norm(pole - (pole @ d) * d); return s + d * k * a + p * h, s + d * L
class Pose:
    """forward kinematics by hand: world rotations + positions"""
    def __init__(s, J): s.J = J; s.G = np.tile(np.eye(3), (len(B), 1, 1)); s.p = J.copy()
    def set(s, b, R):
        i = ix[b]; s.G[i] = R; s._prop(i)
    def _prop(s, i):
        for c in range(len(B)):
            if mh.PARENT[c] == i: s.p[c] = s.p[i] + s.G[i] @ (s.J[c] - s.J[i]); s._prop(c)
    def root(s, p): s.p[0] = p; s._prop(0)
    def limb(s, a, b, c, target, pole, rest_n):
        J = s.J; la, lb = np.linalg.norm(J[ix[b]] - J[ix[a]]), np.linalg.norm(J[ix[c]] - J[ix[b]]); S0 = s.p[ix[a]]; m, e = ik(S0, target, la, lb, pole); nn = norm(np.cross(m - S0, e - m)) if np.linalg.norm(np.cross(norm(m - S0), norm(e - m))) > 1e-3 else norm(np.cross(m - S0, -pole))
        s.set(a, frame(m - S0, nn) @ frame(J[ix[b]] - J[ix[a]], rest_n).T); s.set(b, frame(e - m, nn) @ frame(J[ix[c]] - J[ix[b]], rest_n).T)
    def arm(s, S_, target, pole):
        J = s.J; u, f = J[ix['fore' + S_]] - J[ix['arm' + S_]], J[ix['hand' + S_]] - J[ix['fore' + S_]]; s.limb('arm' + S_, 'fore' + S_, 'hand' + S_, target, pole, norm(np.cross(u, f))); s.set('hand' + S_, s.G[ix['fore' + S_]])
    def leg(s, S_, target, pole, foot=np.eye(3)):
        s.limb('thigh' + S_, 'shin' + S_, 'foot' + S_, target, pole, np.array([1., 0, 0])); s.set('foot' + S_, foot); s.set('toe' + S_, foot)
    def spine(s, hip, chest, head, tw=0., tilt=0.):
        s.set('hips', ry(tw * .3) @ rx(hip)); s.set('spine', ry(tw * .6) @ rx((hip + chest) / 2) @ rz(tilt / 2)); s.set('chest', ry(tw) @ rx(chest) @ rz(tilt)); s.set('neck', ry(tw * .5) @ rx((chest + head) / 2)); s.set('head', rx(head) @ rz(-tilt * .4)); s.set('clavL', s.G[ix['chest']]); s.set('clavR', s.G[ix['chest']])
V3 = lambda *a: np.array(a, float); D = np.radians; ease = lambda x: x * x * (3 - 2 * x)
def author(J, n, fn):
    G, P = [], []
    for f in range(n): q = Pose(J); fn(q, f / n, J); G.append(q.G.copy()); P.append(q.p.copy())
    return np.array(G), np.array(P)
k_ = lambda J: J[ix['head']][1] / 1.64
def c_row(q, t, J):
    # t: 0 catch (arms out) .. .42 finish (hands at chest) .. recovery
    k = k_(J); d = ease(min(t / .42, 1)) if t < .42 else 1 - ease((t - .42) / .58); arm = ease(np.clip((t - .10) / .32, 0, 1)) if t < .42 else 1 - ease(np.clip((t - .42) / .30, 0, 1))
    q.root(V3(0, .47, 0) * k); lean = D(33 - 56 * d); q.spine(D(-6 + 6 * (1 - d)), lean, lean * .35 - D(9 if t < .5 else 0))
    hz = .62 - .30 * arm - .02 * d; up = min(t / .06, 1) if t < .42 else max(0, 1 - (t - .42) / .10) if t < .88 else (t - .88) / .12; hy = .72 + .24 * up + .04 * d
    for S_, sg in (('L', 1), ('R', -1)):
        q.arm(S_, V3(sg * .13, hy, hz + .0) * k, V3(sg * .7, -.55, -.35)); q.leg(S_, V3(sg * .15, .13, .66) * k, V3(sg * .12, 1, .3), rx(D(-22)))
def c_ro(q, t, J):     # the RO itself, sitting on the ground: 0 = far forward, arms long .. .30 = pulled through, lying well back .. forward again
    k = k_(J); d = ease(t / .30) if t < .30 else 1 - ease((t - .30) / .70); arm = ease(np.clip((t - .06) / .24, 0, 1)) if t < .30 else 1 - ease(np.clip((t - .33) / .36, 0, 1)); lag = ease(np.clip((t - .05) / .30, 0, 1)) if t < .42 else 1 - ease((t - .42) / .58)
    lean = D(33 - 70 * d); hips = D(-4 - 22 * d); q.root(V3(0, .13, -.02 - .04 * d) * k); q.spine(hips, lean, D(-6 - 8 * lag))
    sh = q.p[ix['armL']] / k; reach = .62 - .44 * arm; lift = .06 * np.sin(np.pi * np.clip((t - .34) / .6, 0, 1)) if t > .34 else 0
    for S_, sg in (('L', 1), ('R', -1)): q.arm(S_, V3(sg * (.11 + .09 * arm), sh[1] - .10 - .10 * arm + lift, sh[2] + reach) * k, V3(sg * 1., -.30 + .35 * arm, -.5)); q.leg(S_, V3(sg * .27, .10 + .03 * d, .80 - .02 * d) * k, V3(sg * .45, 1, .1), rx(D(-14 - 12 * d)) @ ry(sg * D(12)))
def c_hush(q, t, J):   # the held breath: everybody sits still, one finger up / arms stretched and frozen, only breathing
    k = k_(J); u = .5 + .5 * np.sin(2 * np.pi * t); c_ro(q, 0, J)
def c_roar(q, t, J):   # sitting, both fists up
    k = k_(J); s = np.sin(2 * np.pi * t); q.root(V3(0, .13 + .03 * max(s, 0), -.05) * k); q.spine(D(-12), D(-10 + 4 * s), D(-18), tilt=D(4) * s)
    for S_, sg in (('L', 1), ('R', -1)): q.arm(S_, V3(sg * (.30 + .04 * s), 1.22 + .07 * abs(s), .02) * k, V3(sg, -.2, -.5)); q.leg(S_, V3(sg * .27, .10, .64) * k, V3(sg * .55, 1, .1), rx(D(-18)) @ ry(sg * D(12)))
def c_ready(q, t, J):  # the leader: arms spread high over the drum, holding everybody
    k = k_(J); u = .5 + .5 * np.sin(2 * np.pi * t); q.root(V3(0, .95 * J[ix['hips']][1] / k, 0) * k); q.spine(D(-3), D(-9), D(-8 - 3 * u))
    for S_, sg in (('L', 1), ('R', -1)): q.arm(S_, V3(sg * (.62 + .02 * u), 1.86 + .03 * u, .10) * k, V3(sg * .4, -.8, -.5)); q.leg(S_, V3(sg * .22, .075, -.02) * k, V3(sg * .25, 0, 1), ry(sg * D(15)))
def c_cheer(q, t, J):
    k = k_(J); h = max(0, np.sin(2 * np.pi * t)) * .14; c = max(0, -np.sin(2 * np.pi * t)) * .05; q.root(V3(0, .94 * J[ix['hips']][1] / k + h - c, 0) * k); q.spine(0, D(-7), D(-10), tilt=D(5) * np.sin(2 * np.pi * t))
    for S_, sg in (('L', 1), ('R', -1)):
        a = np.sin(2 * np.pi * t + (0 if sg > 0 else .5)); q.arm(S_, V3(sg * (.34 + .05 * a), 2.03 + .10 * a + h, .10 + .05 * a) * k, V3(sg, -.1, -.5)); q.leg(S_, V3(sg * .15, .075 + h * .9, -.02) * k, V3(sg * .15, 0, 1), rx(D(18 * min(h / .06, 1))))
def c_wave(q, t, J):
    k = k_(J); s = np.sin(2 * np.pi * t); q.root(V3(.02 * s, .955 * J[ix['hips']][1] / k, 0) * k); q.spine(0, D(2), D(-4), tw=D(8) * s, tilt=D(4) * s)
    q.arm('L', V3(.42 + .20 * s, 1.98, .16) * k, V3(1, -.3, -.4)); q.arm('R', V3(-.36, 1.02, .22) * k, V3(-1, -.1, -.6))
    for S_, sg in (('L', 1), ('R', -1)): q.leg(S_, V3(sg * .14, .075, 0) * k, V3(sg * .15, 0, 1), ry(sg * D(12)))
def c_slide(q, t, J, hold=False):
    k = k_(J); u = .5 + .5 * np.sin(2 * np.pi * t); q.root(V3(0, .40, -.12) * k); q.spine(D(-24), D(-13), D(2), tilt=D(2) * np.sin(2 * np.pi * t))
    for S_, sg in (('L', 1), ('R', -1)): q.arm(S_, V3(sg * .62, 1.02 + .03 * u, .10) * k, V3(sg * .2, -.7, -.7)); q.leg(S_, V3(sg * .19, .10, -.34) * k, V3(sg * .25, -.5, 1), rx(D(62)))
def c_drum(q, t, J):
    k = k_(J); u = abs(np.cos(np.pi * t)) ** 3; r = 1 - u; q.root(V3(0, .93 * J[ix['hips']][1] / k - .02 * u, 0) * k); q.spine(D(4), D(6 + 9 * u), D(2 + 6 * u))
    for S_, sg in (('L', 1), ('R', -1)): q.arm(S_, V3(sg * (.20 + .16 * r), 1.13 + .62 * r, .52 - .22 * r) * k, V3(sg, -.4, -.3)); q.leg(S_, V3(sg * .20, .075, -.02) * k, V3(sg * .25, 0, 1), ry(sg * D(15)))
def fromcap(f, a, b, n, J, closed=0, plant=True, zero=True):
    R, H, X0 = clip(f, a, b + (14 if closed else 0)); 
    if closed: R, H, v = loop(R, H, closed)
    else: H = H - H[0] * [1, 0, 1]; H = H * [0, 1, 0]
    R, H = resample(R, H, n, bool(closed)); M, pos, G = skin(R, H, J, X0)
    # real sole height: ankle/toe joints minus their rest height
    lo = np.minimum.reduce([pos[:, ix[b]][:, 1] - J[ix[b]][1] * .9 for b in ('footL', 'footR', 'toeL', 'toeR')]); return G, pos, lo
RY = ry(np.pi)
def build(J):
    out = []
    G, p, lo = fromcap('143/143_01.bvh', 1, 86, 24, J, closed=85); p[:, :, 1] -= np.percentile(lo, 12); out.append(('run', G, p, 1))
    G, p, lo = fromcap('009/09_01.bvh', 1, 89, 24, J, closed=88); p[:, :, 1] -= np.percentile(lo, 12); out.append(('jog', G, p, 1))
    G, p, lo = fromcap('090/90_18.bvh', 76, 190, 28, J); hip = np.minimum(lo, p[:, :, 1].min(1) - .09); p[:, :, 1] -= hip[:, None]; out.append(('fall', G, p, 0))
    for nm, n, fn in (('ro', 40, c_ro), ('row', 30, c_row), ('hush', 12, c_hush), ('roar', 16, c_roar), ('ready', 12, c_ready), ('cheer', 16, c_cheer), ('wave', 24, c_wave), ('drum', 16, c_drum)): G, p = author(J, n, fn); out.append((nm, G, p, 1))
    return out
meta = {}
if __name__ == '__main__':
    import os; os.makedirs('/root/work/out', exist_ok=True)
    for nm, sp in FAN.items():
        J = body_of(sp); cs = build(J); rows = []; f0 = 0
        for c, G, p, cl in cs:
            G2 = RY @ G; p2 = p @ RY.T; M = np.concatenate([G2, (p2 - np.einsum('fbij,bj->fbi', G2, J))[..., None]], 3); M = np.concatenate([M, M[:1] if cl else M[-1:]]); meta[c] = [f0, len(G), cl]; f0 += len(G) + 1
            hands = p2[:, [ix['handL'], ix['handR']]]; 
            if nm == 'lars' and c in ('row', 'drum'): meta[c + '_hands'] = hands.round(3).tolist()
            rows.append(M)
        M = np.concatenate(rows); a = np.zeros((len(M), 64, 4), np.float16); a[:, :63] = M.reshape(len(M), 63, 4); a.tofile(f'/root/work/out/anim_{nm}.bin'); print(nm, a.shape, 'head y', {c: [round(float(q), 2) for q in (p[:, ix['head'], 1].min(), p[:, ix['head'], 1].max())] for c, G, p, _ in cs})
    json.dump(dict(frames=f0, clips=meta, bones=B), open('/root/work/out/clips.json', 'w'))
