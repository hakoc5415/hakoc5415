"""all movements for everybody: the old ones in their old places, the new ones after them -> assets/anim_*.bin, clips.json"""
import clips; from clips import *; from cast_spec import SPEC
def c_pull(q, t, J):   # the RO on your feet: 0 reach out .. .30 pulled in, leaning back .. forward again
    k = k_(J); d = ease(t / .30) if t < .30 else 1 - ease((t - .30) / .70); arm = ease(np.clip((t - .06) / .24, 0, 1)) if t < .30 else 1 - ease(np.clip((t - .33) / .36, 0, 1)); q.root(V3(0, (.93 - .035 * d) * J[ix['hips']][1] / k, -.03 - .07 * d) * k); q.spine(D(8 - 16 * d), D(24 - 42 * d), D(2 - 10 * d)); sh = q.p[ix['armL']] / k; reach = .60 - .40 * arm
    for S_, sg in (('L', 1), ('R', -1)): q.arm(S_, V3(sg * (.10 + .10 * arm), sh[1] - .12 - .12 * arm, sh[2] + reach) * k, V3(sg, -.35 + .3 * arm, -.5)); q.leg(S_, V3(sg * .17, .075, .16 if sg > 0 else -.16) * k, V3(sg * .2, 0, 1), ry(sg * D(12)))
def seat_(q, k, lean=0., h=.50, foot=.42): 
    q.root(V3(0, h, 0) * k); q.spine(D(-4), D(4 + lean), D(-2 + lean * .3))
    for S_, sg in (('L', 1), ('R', -1)): q.leg(S_, V3(sg * .13, .08, foot) * k, V3(sg * .1, 1, .4), np.eye(3))
def c_sit(q, t, J):
    k = k_(J); s = np.sin(2 * np.pi * t); seat_(q, k, 6 + 1.5 * s); [q.arm(S_, V3(sg * .16, .76, .40) * k, V3(sg, -.6, -.4)) for S_, sg in (('L', 1), ('R', -1))]
def c_vote(q, t, J):   # up from the chair, one arm in the air
    k = k_(J); u = ease(np.clip(t / .75, 0, 1)); a = ease(np.clip((t - .35) / .6, 0, 1)); hy = .50 + (.95 * J[ix['hips']][1] / k - .50) * u; q.root(V3(0, hy, .20 * u) * k); q.spine(D(-4 + 4 * u + 16 * np.sin(np.pi * u)), D(6 + 14 * np.sin(np.pi * u) - 5 * u), D(-4 * u)); sh = q.p[ix['armR']] / k
    q.arm('R', (V3(-.16, .76, .40) * (1 - a) + (sh + V3(-.10, .60, .10)) * a) * k, V3(-1, -.3, -.3)); q.arm('L', (V3(.16, .76, .40) * (1 - u) + V3(.22, .80, .32) * u) * k, V3(1, -.3, -.6))
    for S_, sg in (('L', 1), ('R', -1)): q.leg(S_, V3(sg * .13, .08, .42 - .20 * u) * k, V3(sg * .1, 1 - .9 * u, .4 + .6 * u), np.eye(3))
def c_gavel(q, t, J):
    k = k_(J); u = abs(np.cos(np.pi * t)) ** 3; r = 1 - u; q.root(V3(0, .95 * J[ix['hips']][1] / k, 0) * k); q.spine(D(2), D(4 + 8 * u), D(4 * u)); q.arm('R', V3(-.18, 1.06 + .58 * r, .46 - .16 * r) * k, V3(-1, -.4, -.3)); q.arm('L', V3(.24, 1.02, .42) * k, V3(1, -.5, -.4)); [q.leg(S_, V3(sg * .13, .075, 0) * k, V3(sg * .2, 0, 1), ry(sg * D(8))) for S_, sg in (('L', 1), ('R', -1))]
def c_throne(q, t, J): # the spear stands in the right hand
    k = k_(J); s = np.sin(2 * np.pi * t); q.root(V3(0, .52, -.05) * k); q.spine(D(-8), D(-6 + 1.2 * s), D(4 + 2 * s)); q.arm('R', V3(-.52, 1.16, .30) * k, V3(-1, -.8, -.1)); q.arm('L', V3(.40, .74, .30) * k, V3(1, -.3, -.6))
    for S_, sg in (('L', 1), ('R', -1)): q.leg(S_, V3(sg * .24, .08, .46 + (.06 if sg > 0 else 0)) * k, V3(sg * .35, 1, .4), ry(sg * D(14)))
def c_cup(q, t, J):    # something golden held high
    k = k_(J); h = max(0, np.sin(2 * np.pi * t)) * .10; q.root(V3(0, .945 * J[ix['hips']][1] / k + h, 0) * k); q.spine(0, D(-8), D(-14)); 
    for S_, sg in (('L', 1), ('R', -1)): q.arm(S_, V3(sg * .15, 1.98 + h + .02 * np.sin(2 * np.pi * t), .16) * k, V3(sg, -.2, -.2)); q.leg(S_, V3(sg * .16, .075 + h * .9, -.02) * k, V3(sg * .15, 0, 1), rx(D(18 * min(h / .06, 1))))
def c_clap(q, t, J):
    k = k_(J); u = abs(np.sin(np.pi * t * 2)); q.root(V3(0, .955 * J[ix['hips']][1] / k, 0) * k); q.spine(0, D(2), D(-3)); [q.arm(S_, V3(sg * (.035 + .15 * u), 1.30, .38) * k, V3(sg, -.7, -.2)) for S_, sg in (('L', 1), ('R', -1))]; [q.leg(S_, V3(sg * .12, .075, 0) * k, V3(sg * .2, 0, 1), ry(sg * D(10))) for S_, sg in (('L', 1), ('R', -1))]
def c_dive(q, t, J):   # the keeper, stretched out in the air towards his left
    k = k_(J); u = ease(np.clip(t / .55, 0, 1)); y = .80 + .55 * np.sin(np.pi * min(t / .9, 1)) - .62 * ease(np.clip((t - .55) / .45, 0, 1)); q.root(V3(1.7 * u, y, 0) * k); a = -D(82) * u; R_ = rz(a); [q.set(b, R_) for b in ('hips', 'spine', 'chest')]; q.set('neck', rz(a * .8)); q.set('head', rz(a * .6)); q._prop(ix['hips']); c = q.p[ix['chest']] / k; ax = R_ @ V3(0, 1, 0)
    for S_, sg in (('L', 1), ('R', -1)): q.arm(S_, (c + ax * .78 + V3(0, 0, .12) + R_ @ V3(sg * .10, 0, 0)) * k, V3(0, 0, -1)); h = q.p[ix['thigh' + S_]] / k; q.leg(S_, (h - ax * (.80 if sg > 0 else .62) + V3(0, .0 if sg > 0 else .10, .05)) * k, V3(0, 0, 1), R_)
def peak(f, lo=20):
    n, W, X = bvh.load(f); r = X['RightToeBase'] if 'RightToeBase' in X else X['RightFoot']; l = X['LeftFoot']; v = np.linalg.norm(np.diff(r, axis=0), axis=1)[lo:]; w = np.linalg.norm(np.diff(l, axis=0), axis=1)[lo:]; return (int(v.argmax()) + lo, 'R', float(v.max())) if v.max() > w.max() else (int(w.argmax()) + lo, 'L', float(w.max()))
import bvh
KICK = '010/10_03.bvh'
def more(J):
    out = build(J)
    for nm, n, fn, cl in (('pull', 40, c_pull, 1), ('sit', 10, c_sit, 1), ('vote', 16, c_vote, 0), ('gavel', 16, c_gavel, 1), ('throne', 12, c_throne, 1), ('cup', 14, c_cup, 1), ('clap', 12, c_clap, 1), ('dive', 14, c_dive, 0), ('slide', 10, c_slide, 1)): G, p = author(J, n, fn); out.append((nm, G, p, cl))
    f, side, v = peak(KICK); a, b = max(1, f - 62), min(f + 48, len(bvh.load(KICK)[2]['Hips']) - 1); G, p, lo = fromcap(KICK, a, b, 26, J); p[:, :, 1] -= np.percentile(lo, 12); out.append(('kick', G, p, 0)); more.info = (f, side, round(v, 2), round((f - a) / (b - a), 2)); return out
if __name__ == '__main__':
    import os; from concurrent.futures import ThreadPoolExecutor; A = '/home/user/hakoc5415/everybody-rows/assets/'; ALL = {**{k: ('', v) for k, v in FAN.items()}, **{k: ('cast/', v) for k, v in SPEC.items()}}; meta = {}
    for nm, (d, sp) in ALL.items():
        J = body_of(sp); cs = more(J); rows = []; f0 = 0
        for c, G, p, cl in cs:
            G2 = RY @ G; p2 = p @ RY.T; M_ = np.concatenate([G2, (p2 - np.einsum('fbij,bj->fbi', G2, J))[..., None]], 3); M_ = np.concatenate([M_, M_[:1] if cl else M_[-1:]]); meta[c] = [f0, len(G), cl]; f0 += len(G) + 1; hands = p2[:, [ix['handL'], ix['handR']]]
            if nm == 'lars' and c in ('row', 'drum', 'cup', 'gavel') or nm == 'odin' and c == 'throne' or nm == 'mpm' and c == 'gavel': meta[c + '_hands'] = hands.round(3).tolist()
            rows.append(M_)
        M_ = np.concatenate(rows); a = np.zeros((len(M_), 64, 4), np.float16); a[:, :63] = M_.reshape(len(M_), 63, 4); os.makedirs(A + d, exist_ok=True); a.tofile(f'{A}{d}anim_{nm}.bin'); print(nm, a.shape, 'kick', more.info, 'head', {c: [round(float(q), 2) for q in (p[:, ix['head'], 1].min(), p[:, ix['head'], 1].max())] for c, G, p, _ in cs[11:]})
    json.dump(dict(frames=f0, clips=meta, bones=B), open(A + 'clips.json', 'w'))
