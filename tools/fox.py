"""The arctic fox: built from soft volumes, in its winter coat. python tools/fox.py -> public/fox/fox.bin, fox.json. x forward, y up, z to its right; feet on y = 0."""
import numpy as np, json, os, sys; from skimage.measure import marching_cubes; from scipy.ndimage import gaussian_filter, map_coordinates
O = os.path.join(os.path.dirname(__file__), '../public/fox/'); os.makedirs(O, exist_ok=True); V = lambda *a: np.array(a, float)
#          name      parent  head                 tail                 weight radius
B = [('hips',   -1, V(-1.18, 1.60, 0), V(-.62, 1.70, 0), .46), ('spine', 0, V(-.62, 1.70, 0), V(.10, 1.72, 0), .46), ('chest', 1, V(.10, 1.72, 0), V(.72, 1.74, 0), .48), ('neck', 2, V(.72, 1.74, 0), V(1.22, 2.10, 0), .34), ('head', 3, V(1.22, 2.10, 0), V(1.95, 2.02, 0), .34)]
for s, n in ((-1, 'L'), (1, 'R')): z = s * .25; B += [(n + 'arm', 2, V(.58, 1.48, z), V(.42, 1.00, z), .22), (n + 'fore', len(B), V(.42, 1.00, z), V(.56, .46, z), .15), (n + 'hand', len(B) + 1, V(.56, .46, z), V(.68, .06, z), .12)]
for s, n in ((-1, 'L'), (1, 'R')): z = s * .25; B += [(n + 'thigh', 0, V(-1.02, 1.50, z), V(-.72, 1.02, z), .28), (n + 'shin', len(B), V(-.72, 1.02, z), V(-1.26, .58, z), .15), (n + 'foot', len(B) + 1, V(-1.26, .58, z), V(-1.08, .06, z), .12)]
t0 = len(B); T = [V(-1.46, 1.66, 0), V(-1.98, 1.60, 0), V(-2.56, 1.48, 0), V(-3.16, 1.40, 0), V(-3.78, 1.44, 0)]
for i in range(4): B.append((f'tail{i}', 0 if i == 0 else t0 + i - 1, T[i], T[i + 1], .30))
C = .032; lo, hi = V(-4.2, -.12, -.95), V(2.4, 3.35, .95); n = np.ceil((hi - lo) / C).astype(int); X, Y, Z = np.meshgrid(*[lo[i] + np.arange(n[i]) * C for i in range(3)], indexing='ij'); P = np.stack([X, Y, Z], -1).astype(np.float32)
def cap(a, b, ra, rb, fl=(1, 1, 1)):
    q = (P - a) * fl; ab = (b - a) * fl; h = np.clip((q @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(q - h[..., None] * ab, axis=-1) - (ra + (rb - ra) * h)
def ell(c, r, rot=0.):
    q = P - c; ca, sa = np.cos(rot), np.sin(rot); q = np.stack([q[..., 0] * ca + q[..., 1] * sa, -q[..., 0] * sa + q[..., 1] * ca, q[..., 2]], -1); k = np.linalg.norm(q / r, axis=-1); return (k - 1) * min(r)
def su(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
D = ell(V(-1.02, 1.58, 0), V(.56, .44, .40)); D = su(D, ell(V(-.42, 1.66, 0), V(.72, .40, .37)), .22); D = su(D, ell(V(.30, 1.60, 0), V(.66, .50, .40), -.10), .22); D = su(D, ell(V(.62, 1.64, 0), V(.40, .44, .36)), .16)
D = su(D, cap(V(.62, 1.74, 0), V(1.18, 2.08, 0), .40, .29), .16); H = ell(V(1.36, 2.20, 0), V(.40, .345, .36)); H = su(H, ell(V(1.27, 2.08, 0), V(.33, .30, .44)), .12)                  # skull, and the wide cheeks of winter
H = su(H, cap(V(1.57, 2.10, 0), V(2.005, 2.000, 0), .185, .080), .12); H = su(H, ell(V(2.065, 2.025, 0), V(.070, .058, .064)), .03); H = su(H, cap(V(1.50, 1.975, 0), V(1.915, 1.930, 0), .115, .054), .06); D = su(D, H, .10)
for s in (-1, 1):
    bt, tp = V(1.21, 2.42, s * .225), V(1.11, 2.995, s * .335); e = cap(bt, tp, .215, .030, (.90, 1, 1.12)); e = np.maximum(e, ((P - bt) @ V(-.93, -.14, s * -.34)) - .092); inn = cap(V(1.355, 2.50, s * .268), V(1.215, 2.87, s * .345), .118, .022); D = su(D, np.maximum(e, -inn), .05); z = s * .25
    D = su(D, cap(V(.52, 1.56, s * .20), V(.42, 1.00, z), .25, .135), .12); D = su(D, cap(V(.42, 1.00, z), V(.56, .46, z), .130, .092), .05); D = su(D, cap(V(.56, .46, z), V(.63, .12, z), .092, .085), .04); D = su(D, ell(V(.70, .075, z), V(.165, .082, .112)), .05)
    D = su(D, cap(V(-1.02, 1.48, s * .19), V(-.74, 1.06, z), .32, .165), .13); D = su(D, cap(V(-.74, 1.04, z), V(-1.25, .58, z), .150, .090), .06); D = su(D, cap(V(-1.25, .58, z), V(-1.13, .12, z), .088, .082), .04); D = su(D, ell(V(-1.05, .075, z), V(.170, .082, .112)), .05)
tail = cap(T[0] + V(.1, 0, 0), T[1], .15, .25)
for a, b, ra, rb in ((T[1], T[2], .25, .33), (T[2], T[3], .33, .31), (T[3], T[4], .31, .09)): tail = su(tail, cap(a, b, ra, rb), .12)
D = su(D, tail, .10); D[:, Y[0, :, 0] < .0, :] = np.maximum(D[:, Y[0, :, 0] < .0, :], .02); D = gaussian_filter(D, .8)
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
fur = .17 * np.ones(len(v)); fur = np.where(y < 1.25, .05 + .12 * sm(.5, 1.25, y), fur); fur = np.where(x < -1.45, .22 + .16 * sm(-1.6, -2.6, x), fur); hd = x > 1.02; fur = np.where(hd, .17 * (1 - sm(1.36, 1.72, x)) + .014, fur); fur = np.where((y > 2.46) & hd, .05, fur); fur = np.where((x > .3) & (x < 1.15) & (y < 1.75) & (y > 1.15), .25, fur)
nose = sm(.075, .045, np.linalg.norm(v - V(2.10, 2.045, 0), axis=1)); ear = sm(.13, .05, np.linalg.norm((v - V(1.27, 2.68, 0) - np.stack([0 * z, 0 * z, np.sign(z) * .305], 1)) * V(1, .38, .9), axis=1)); fur *= (1 - nose)
ao = np.zeros(len(v)); 
for k, dd in enumerate((.10, .22, .42)): q = ((v + N2 * dd - lo) / C).T; ao += np.clip(map_coordinates(D, q, order=1, mode='nearest') / dd, 0, 1) / 3
# the lie of the coat: backwards, a little down
tg = np.stack([-np.ones(len(v)), -.28 - .9 * (y < 1.2), .0 * z], 1); tg = tg - (tg * N2).sum(1, keepdims=True) * N2; tg /= np.linalg.norm(tg, axis=1, keepdims=True) + 1e-9
an = np.abs(N2); uv = np.where((an[:, 1:2] > an[:, 2:3]) & (an[:, 1:2] > an[:, 0:1]), np.stack([x, z], 1), np.where(an[:, 2:3] >= an[:, 0:1], np.stack([x, y], 1), np.stack([z, y], 1)))
buf = [v.astype('<f4').tobytes(), (N2 * 127).round().astype('i1').tobytes(), (tg * 127).round().astype('i1').tobytes(), ix.astype('u1').tobytes(), (w4 * 255).round().astype('u1').tobytes(), np.stack([fur / .45, ao, nose, ear], 1).clip(0, 1).__mul__(255).round().astype('u1').tobytes(), f.astype('<u2').tobytes()]
open(O + 'fox.bin', 'wb').write(b''.join(buf)); json.dump(dict(v=len(v), f=len(f), bones=[dict(n=b[0], p=b[1], a=[round(float(q), 3) for q in b[2]], b=[round(float(q), 3) for q in b[3]]) for b in B]), open(O + 'fox.json', 'w'), separators=(',', ':')); print('fox', len(v), 'points', len(f), 'triangles', sum(map(len, buf)) // 1024, 'kB')
