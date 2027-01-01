"""A reindeer in its winter coat. python tools/deer.py -> public/life/deer.bin : u32 corners, u32 triangles; position f32x3, normal i8x3, leg u8 (0 none, 1-4 front left/right, back left/right), colour u8x3, 0; index u16. Shoulder height 1, x forward."""
import numpy as np, struct, os, math; from skimage.measure import marching_cubes; from scipy.ndimage import gaussian_filter, map_coordinates
O = os.path.join(os.path.dirname(__file__), '../public/life/'); V = lambda *a: np.array(a, float); C = .0125; lo = V(-.78, -.02, -.24); hi = V(1.02, 1.42, .24)
n = np.ceil((hi - lo) / C).astype(int); P = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * C for i in range(3)], indexing='ij'), -1).astype(np.float32); D = np.full(P.shape[:3], 9., np.float32)
def add(d, k):
    global D; h = np.clip(.5 + .5 * (d - D) / k, 0, 1); D = d * (1 - h) + D * h - k * h * (1 - h)
def cap(a, b, ra, rb, sq=1.): a, b = V(*a), V(*b); s = V(1, 1, sq); q = (P - a) * s; ab = (b - a) * s; h = np.clip((q @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(q - h[..., None] * ab, axis=-1) - (ra + (rb - ra) * h)
def chain(pts, k=.03, sq=1.):
    for (a, ra), (b, rb) in zip(pts, pts[1:]): add(cap(a, b, ra, rb, sq), k)
# the trunk: deep chest, straight back, high rump, belly drawn up
chain([((-.46, .80, 0), .165), ((-.20, .775, 0), .190), ((.08, .765, 0), .198), ((.30, .785, 0), .190)], .05, 1.22); add(cap((-.50, .83, 0), (-.56, .74, 0), .135, .12, 1.2), .05); add(cap((.30, .84, 0), (.36, .68, 0), .15, .12, 1.25), .06); add(cap((-.60, .86, 0), (-.655, .80, 0), .035, .03), .02)
# the neck hangs forward with its white mane, the head is long with a broad muzzle
chain([((.36, .86, 0), .145), ((.54, .95, 0), .120), ((.66, 1.04, 0), .092)], .05, 1.25); chain([((.40, .74, 0), .10), ((.58, .80, 0), .070), ((.68, .93, 0), .050)], .05, 1.5); chain([((.68, 1.075, 0), .078), ((.80, 1.045, 0), .066), ((.925, .975, 0), .050), ((.965, .950, 0), .046)], .03, 1.1)
for s in (-1, 1):
    add(cap((.655, 1.12, s * .05), (.60, 1.16, s * .125), .026, .012), .015)
    chain([((.32, .72, s * .085), .088), ((.335, .55, s * .088), .052), ((.345, .44, s * .088), .036), ((.335, .20, s * .088), .024), ((.34, .085, s * .088), .027)], .025); add(cap((.35, .05, s * .088), (.385, .012, s * .092), .030, .034), .015)
    chain([((-.47, .74, s * .085), .110), ((-.43, .58, s * .090), .066), ((-.535, .41, s * .088), .038), ((-.50, .20, s * .088), .026), ((-.485, .085, s * .088), .028)], .025); add(cap((-.475, .05, s * .088), (-.44, .012, s * .092), .030, .034), .015)
G = gaussian_filter(D, .8); v, f, _, _ = marching_cubes(G, 0., spacing=(C,) * 3); v += lo
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('f'); me.from_pydata(v.tolist(), [], f.tolist()); ob = bpy.data.objects.new('f', me); bpy.context.scene.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = 1300 / len(f); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); v = np.array([q.co[:] for q in e.vertices]); f = np.array([t.vertices[:] for t in e.loop_triangles])
g = np.stack(np.gradient(G, C), -1); q = ((v - lo) / C).T; N = np.stack([map_coordinates(g[..., i], q, order=1) for i in range(3)], 1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
if (np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]) * N[f[:, 0]]).sum() < 0: f = f[:, ::-1]
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, t: a * (1 - t[:, None]) + b * t[:, None]; x, y, z = v.T
coat, back, mane, belly, leg, rump, nose = V(.33, .27, .22), V(.20, .155, .125), V(.68, .64, .57), V(.52, .47, .41), V(.17, .13, .11), V(.80, .79, .76), V(.46, .41, .36)
c = np.repeat(coat[None], len(v), 0); c = mix(c, back, ss(.84, .97, y) * (1 - ss(.30, .48, x))); c = mix(c, belly, ss(.68, .59, y) * ss(.42, .55, y)); c = mix(c, mane, ss(.30, .46, x) * ss(1.06, .92, y - (x - .5) * .3)); c = mix(c, coat * .8, ss(.68, .74, x) * ss(.98, 1.04, y)); c = mix(c, nose, ss(.84, .93, x)); c = mix(c, leg, ss(.56, .44, y)); c = mix(c, rump, ss(-.57, -.63, x) * ss(.56, .64, y)); c = mix(c, V(.06, .05, .05), ss(.05, .03, y)); c = mix(c, V(.03, .025, .02), ((np.hypot(x - .762, y - 1.075) < .020) & (np.abs(z) > .03)).astype(float))
part = np.where(y < .66, np.where(x > -.08, 1, 3) + (z > 0), 0); part[(y > .50) & (np.abs(z) < .035)] = 0
# antlers: round rods, kept by the cows all winter
VV, NN, CC, PP, FF = [v], [N], [c], [part], [f]; base = len(v)
def rod(pts, rs, n=5):
    global base; pts = [V(*p) for p in pts]; ring = []
    for i, p in enumerate(pts): d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; d /= np.linalg.norm(d); u = np.cross(d, (0, 0, 1)); u /= np.linalg.norm(u) + 1e-9; w = np.cross(d, u); ring.append([(p + (u * math.cos(a) + w * math.sin(a)) * rs[i], u * math.cos(a) + w * math.sin(a)) for a in np.arange(n) / n * 2 * math.pi])
    VV.append(np.array([q[0] for r in ring for q in r])); NN.append(np.array([q[1] for r in ring for q in r])); CC.append(np.repeat(V(.36, .30, .24)[None], len(ring) * n, 0)); PP.append(np.zeros(len(ring) * n, int)); F = []
    for i in range(len(ring) - 1):
        for k in range(n): a, b = base + i * n + k, base + i * n + (k + 1) % n; F += [[a, a + n, b], [b, a + n, b + n]]
    FF.append(np.array(F)); base += len(ring) * n
for s in (-1, 1):
    rod([(.66, 1.13, s * .035), (.56, 1.24, s * .10), (.49, 1.40, s * .17), (.52, 1.56, s * .20), (.62, 1.68, s * .17)], [.017, .016, .014, .012, .007]); rod([(.60, 1.20, s * .08), (.72, 1.25, s * .09), (.82, 1.22, s * .06), (.87, 1.25, s * .04)], [.013, .013, .012, .006]); rod([(.495, 1.38, s * .165), (.42, 1.45, s * .19), (.36, 1.47, s * .20)], [.010, .009, .005], 4); rod([(.515, 1.55, s * .20), (.45, 1.64, s * .21), (.42, 1.72, s * .20)], [.010, .008, .005], 4); rod([(.56, 1.62, s * .19), (.66, 1.60, s * .19), (.72, 1.64, s * .17)], [.010, .008, .005], 4)
v, N, c, part, f = np.concatenate(VV), np.concatenate(NN), np.concatenate(CC), np.concatenate(PP), np.concatenate(FF); a = np.concatenate([(N * 127).round().astype('i1').view('u1'), part[:, None].astype('u1'), (c * 255).round().astype('u1'), np.zeros((len(v), 1), 'u1')], 1)
open(O + 'deer.bin', 'wb').write(struct.pack('<II', len(v), len(f)) + v.astype('<f4').tobytes() + a.tobytes() + f.astype('<u2').tobytes()); print('deer', len(v), len(f), os.path.getsize(O + 'deer.bin') // 1024, 'kB')
