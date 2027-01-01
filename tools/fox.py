"""The fox: built from soft volumes, in its winter coat. Which colour it wears is decided in the game (src/world/fox.js); here only where each colour lies. python tools/fox.py -> public/fox/fox.bin, fox.json. x forward, y up, z to its right; feet on y = 0."""
import numpy as np, json, os, sys; from skimage.measure import marching_cubes; from scipy.ndimage import gaussian_filter, map_coordinates
O = os.path.join(os.path.dirname(__file__), '../public/fox/'); os.makedirs(O, exist_ok=True); V = lambda *a: np.array(a, float)
#          name      parent  head                 tail                 weight radius
B = [('hips',   -1, V(-1.18, 1.60, 0), V(-.62, 1.70, 0), .46), ('spine', 0, V(-.62, 1.70, 0), V(.10, 1.72, 0), .46), ('chest', 1, V(.10, 1.72, 0), V(.72, 1.74, 0), .48), ('neck', 2, V(.72, 1.74, 0), V(1.22, 2.10, 0), .34), ('head', 3, V(1.22, 2.10, 0), V(1.95, 2.02, 0), .34)]
for s, n in ((-1, 'L'), (1, 'R')): z = s * .25; B += [(n + 'arm', 2, V(.58, 1.48, z), V(.42, 1.00, z), .22), (n + 'fore', len(B), V(.42, 1.00, z), V(.56, .46, z), .15), (n + 'hand', len(B) + 1, V(.56, .46, z), V(.68, .06, z), .12)]
for s, n in ((-1, 'L'), (1, 'R')): z = s * .25; B += [(n + 'thigh', 0, V(-1.02, 1.50, z), V(-.72, 1.02, z), .28), (n + 'shin', len(B), V(-.72, 1.02, z), V(-1.26, .58, z), .15), (n + 'foot', len(B) + 1, V(-1.26, .58, z), V(-1.08, .06, z), .12)]
t0 = len(B); T = [V(-1.46, 1.66, 0), V(-1.98, 1.60, 0), V(-2.56, 1.48, 0), V(-3.16, 1.40, 0), V(-3.78, 1.44, 0)]
for i in range(4): B.append((f'tail{i}', 0 if i == 0 else t0 + i - 1, T[i], T[i + 1], .30))
C = .027; lo, hi = V(-4.2, -.12, -.95), V(2.4, 3.35, .95); n = np.ceil((hi - lo) / C).astype(int); X, Y, Z = np.meshgrid(*[lo[i] + np.arange(n[i]) * C for i in range(3)], indexing='ij'); P = np.stack([X, Y, Z], -1).astype(np.float32)
def cap(a, b, ra, rb, fl=(1, 1, 1)):
    q = (P - a) * fl; ab = (b - a) * fl; h = np.clip((q @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(q - h[..., None] * ab, axis=-1) - (ra + (rb - ra) * h)
def ell(c, r, rot=0.):
    q = P - c; ca, sa = np.cos(rot), np.sin(rot); q = np.stack([q[..., 0] * ca + q[..., 1] * sa, -q[..., 0] * sa + q[..., 1] * ca, q[..., 2]], -1); k = np.linalg.norm(q / r, axis=-1); return (k - 1) * min(r)
def su(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
# trunk: a deep chest, a drawn-up belly, strong but narrow hips
D = ell(V(.34, 1.545, 0), V(.56, .455, .325), -.06); D = su(D, ell(V(-.34, 1.635, 0), V(.66, .325, .285)), .24); D = su(D, ell(V(-1.02, 1.60, 0), V(.47, .355, .315), .05), .22); D = su(D, ell(V(.70, 1.60, 0), V(.30, .36, .27)), .18)
D = su(D, cap(V(.60, 1.76, 0), V(1.16, 2.06, 0), .335, .245), .18)                                                       # neck in its winter collar
H = ell(V(1.365, 2.185, 0), V(.365, .305, .325)); H = su(H, ell(V(1.245, 2.055, 0), V(.275, .255, .405)), .12); H = su(H, cap(V(1.55, 2.105, 0), V(2.02, 1.985, 0), .172, .068), .10); H = su(H, ell(V(2.075, 2.010, 0), V(.066, .054, .060)), .025); H = su(H, cap(V(1.46, 1.965, 0), V(1.925, 1.910, 0), .115, .046), .05)
for s in (-1, 1): H = su(H, ell(V(1.58, 2.215, s * .165), V(.13, .075, .09)), .06)                                            # brows
D = su(D, H, .10)
for s in (-1, 1):
    bt, tp = V(1.215, 2.40, s * .215), V(1.125, 3.06, s * .345); e = cap(bt, tp, .225, .016, (.84, 1, 1.06)); e = np.maximum(e, ((P - bt) @ V(-.94, -.12, s * -.32)) - .088); inn = cap(V(1.365, 2.50, s * .262), V(1.235, 2.90, s * .350), .125, .016); D = su(D, np.maximum(e, -inn), .045); z = s * .235
    D = su(D, ell(V(.50, 1.52, s * .185), V(.25, .33, .155), .25), .12); D = su(D, cap(V(.52, 1.46, s * .20), V(.42, 1.00, z), .190, .108), .10); D = su(D, cap(V(.42, 1.00, z), V(.56, .46, z), .104, .070), .05); D = su(D, cap(V(.56, .46, z), V(.63, .12, z), .068, .064), .03); D = su(D, ell(V(.715, .072, z), V(.150, .070, .088)), .04)
    D = su(D, cap(V(-1.02, 1.50, s * .185), V(-.75, 1.07, z), .275, .140), .12); D = su(D, cap(V(-.74, 1.05, z), V(-1.25, .58, z), .124, .068), .06); D = su(D, cap(V(-1.25, .58, z), V(-1.13, .12, z), .066, .062), .035); D = su(D, ell(V(-1.045, .072, z), V(.152, .070, .088)), .04)
    for k in (-1, 1): D = su(D, ell(V(.80, .060, z + k * .040), V(.058, .046, .034)), .02); D = su(D, ell(V(-.96, .060, z + k * .040), V(.058, .046, .034)), .02)
tail = cap(T[0] + V(.1, 0, 0), T[1], .115, .190)
for a, b, ra, rb in ((T[1], T[2], .190, .285), (T[2], T[3], .285, .300), (T[3], T[4] + V(-.10, .02, 0), .300, .030)): tail = su(tail, cap(a, b, ra, rb), .12)
D = su(D, tail, .09); D[:, Y[0, :, 0] < .0, :] = np.maximum(D[:, Y[0, :, 0] < .0, :], .02); D = gaussian_filter(D, .7)
v, f, nr, _ = marching_cubes(D, 0., spacing=(C,) * 3); v += lo; print('raw', len(v), len(f))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('f'); me.from_pydata(v.tolist(), [], f[:, ::-1].tolist()); ob = bpy.data.objects.new('f', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = float(sys.argv[1]) / len(f) if len(sys.argv) > 1 else 5200 / len(f); m.use_symmetry = True; m.symmetry_axis = 'Z'; dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg).to_mesh(); e.calc_loop_triangles()
v = np.array([q.co[:] for q in e.vertices]); f = np.array([t.vertices[:] for t in e.loop_triangles]); N = np.array([q.normal[:] for q in e.vertices]); g = np.stack(np.gradient(D, C), -1); q = ((v - lo) / C).T; N2 = np.stack([map_coordinates(g[..., i], q, order=1) for i in range(3)], 1); N2 /= np.linalg.norm(N2, axis=1, keepdims=True)
if ((v[f[:, 1]] - v[f[:, 0]])[:, None] @ np.cross(v[f[:, 2]] - v[f[:, 0]], N2[f[:, 0]])[..., None]).mean() > 0: pass
fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); 
if (fn * N2[f[:, 0]]).sum(1).mean() < 0: f = f[:, ::-1]
# weights: near bones share a point; a leg never pulls the other leg
W = np.zeros((len(v), len(B)))
for i, (nm, p, a, b, r) in enumerate(B):
    ab = b - a; h = np.clip(((v - a) @ ab) / (ab @ ab), 0, 1); d = np.linalg.norm(v - a - h[:, None] * ab, axis=1) / r; w = np.exp(-d ** 2 * 2.6)
    if nm[0] in 'LR' and nm[1:] in ('arm', 'fore', 'hand', 'thigh', 'shin', 'foot'): s = -1 if nm[0] == 'L' else 1; w *= np.clip(v[:, 2] * s / .10 + .5, 0, 1); w *= (.55 if nm[1:] in ('arm', 'thigh') else 1.)
    if nm[1:] in ('fore', 'hand', 'shin', 'foot'): w *= np.clip((1.34 - v[:, 1]) / .25, 0, 1) * 1.8
    if nm.startswith('tail'): w *= np.clip((-1.36 - v[:, 0]) / .22, 0, 1) * 2
    if nm in ('hips', 'spine', 'chest'): w *= np.clip((v[:, 1] - .92) / .28, 0, 1)
    if nm == 'hips': w *= np.clip((v[:, 0] + 1.78) / .30, 0, 1)
    if nm == 'head': w *= np.clip((v[:, 0] - .98) / .22, 0, 1) * 1.7
    W[:, i] = w
W += 1e-9; ix = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, ix, 1); w4 /= w4.sum(1, keepdims=True)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); x, y, z = v.T; az = np.abs(z)
hd = x > 1.02; fur = .125 + .02 * np.sin(x * 9) * np.sin(y * 7); fur = np.where(y < 1.22, .026 + .10 * sm(.72, 1.22, y), fur); fur = np.where(x < -1.45, .13 + .25 * sm(-1.5, -2.5, x), fur); fur = np.where((x > .36) & (x < 1.20) & (y < 1.95) & (y > 1.05), np.maximum(fur, .24 * sm(1.05, 1.35, y)), fur)
fur = np.where(hd, .15 * (1 - sm(1.30, 1.62, x)) * sm(.05, .30, az + (y < 2.0) * .15) + .012, fur); fur = np.where((y > 2.46) & hd, .035, fur)
nose = sm(.085, .050, np.linalg.norm((v - V(2.105, 2.022, 0)) * V(1, 1, .9), axis=1)); ear = ((N2[:, 0] > .52) & (y > 2.48) & (y < 2.97) & hd).astype(float); fur *= (1 - nose)
# where the colours of a fox lie: pale, dark, back, and how far down the tail
wob = .05 * np.sin(x * 7 + z * 5) + .04 * np.sin(y * 11 - z * 7); pale = np.zeros(len(v)); dark = np.zeros(len(v))
ax = np.where(x < 1.55, 2.02 - (1.55 - x) * .02, 2.045 - (x - 1.55) * .185); pale = np.maximum(pale, sm(.035, -.035, y - ax + wob * .25) * (x > 1.06) * sm(1.00, 1.16, x))                       # cheeks, lips, chin
pale = np.maximum(pale, sm(.38, .66, x) * sm(1.34, 1.16, x) * sm(1.92, 1.70, y - (x - .6) * .55 + wob) * sm(1.06, 1.30, y) * sm(.36, .20, az - (y < 1.6) * .03)); pale = np.maximum(pale, sm(-.30, -.72, N2[:, 1]) * (y > 1.12) * (y < 1.62) * (x > -1.15) * (x < .8) * .9); pale = np.maximum(pale, ear * .62); pale = np.maximum(pale, sm(-3.28, -3.50, x + wob))
dark = np.maximum(dark, sm(1.02, .70, y + wob * 1.6) * (x > -.1)); dark = np.maximum(dark, sm(.74, .46, y + wob * 1.4) * (x <= -.1)); dark = np.maximum(dark, sm(2.60, 2.80, y) * (N2[:, 0] < .12)); dark = np.maximum(dark, sm(.060, .02, np.abs((y - 2.115) + (x - 1.70) * .27)) * sm(1.66, 1.74, x) * sm(1.96, 1.86, x) * sm(.05, .10, az) * .55)
back = (.5 + .5 * N2[:, 1]) * sm(1.18, 1.02, x) * sm(-3.3, -2.9, x) * sm(1.15, 1.45, y); along = sm(-1.55, -3.55, x)
ao = np.zeros(len(v)); 
for k, dd in enumerate((.10, .22, .42)): q = ((v + N2 * dd - lo) / C).T; ao += np.clip(map_coordinates(D, q, order=1, mode='nearest') / dd, 0, 1) / 3
# the lie of the coat: backwards, a little down
tg = np.stack([-np.ones(len(v)), -.22 - 1.1 * (y < 1.15) - .5 * ((x > .3) & (x < 1.2) & (y < 1.9)), .0 * z], 1); tg = tg - (tg * N2).sum(1, keepdims=True) * N2; tg /= np.linalg.norm(tg, axis=1, keepdims=True) + 1e-9
an = np.abs(N2); uv = np.where((an[:, 1:2] > an[:, 2:3]) & (an[:, 1:2] > an[:, 0:1]), np.stack([x, z], 1), np.where(an[:, 2:3] >= an[:, 0:1], np.stack([x, y], 1), np.stack([z, y], 1)))
buf = [v.astype('<f4').tobytes(), (N2 * 127).round().astype('i1').tobytes(), (tg * 127).round().astype('i1').tobytes(), ix.astype('u1').tobytes(), (w4 * 255).round().astype('u1').tobytes(), np.stack([fur / .45, ao, nose, ear], 1).clip(0, 1).__mul__(255).round().astype('u1').tobytes(), np.stack([pale, dark, back, along], 1).clip(0, 1).__mul__(255).round().astype('u1').tobytes(), f.astype('<u2').tobytes()]
open(O + 'fox.bin', 'wb').write(b''.join(buf)); json.dump(dict(v=len(v), f=len(f), bones=[dict(n=b[0], p=b[1], a=[round(float(q), 3) for q in b[2]], b=[round(float(q), 3) for q in b[3]]) for b in B]), open(O + 'fox.json', 'w'), separators=(',', ':')); print('fox', len(v), 'points', len(f), 'triangles', sum(map(len, buf)) // 1024, 'kB')
