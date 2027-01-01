"""The dark ones. Ravens of shadow, the Night Raven of the old tales (its wings have holes, and whoever looks through them sees the stars), and the
worm that lies round the world. python tools/dark.py [name ...] -> public/life/*.bin. The birds look along +x; what lies out on z is wing and is moved by the game."""
import sys, os, math, struct, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import props
from scipy.ndimage import gaussian_filter, zoom
WOOD, EYE, EDGE = 0, 2, 5
def grid(a, b, n): g = [np.linspace(a[i], b[i], n[i]) for i in range(3)]; return g, np.meshgrid(*g, indexing='ij')
class Clay:
    """soft shapes run into each other"""
    def __init__(s, a, b, n): s.g, (s.X, s.Y, s.Z) = grid(a, b, n); s.d = np.full(s.X.shape, 9.)
    def put(s, e, h): t = np.clip(.5 + .5 * (s.d - e) / h, 0, 1); s.d = s.d * (1 - t) + e * t - h * t * (1 - t)
    def ball(s, c, r, h=.08, yaw=0., pitch=0.):
        x, y, z = s.X - c[0], s.Y - c[1], s.Z - c[2]; q, w = math.cos(yaw), math.sin(yaw); x, z = x * q + z * w, -x * w + z * q; q, w = math.cos(pitch), math.sin(pitch); x, y = x * q + y * w, -x * w + y * q
        s.put((np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2) - 1) * min(r), h)
    def limb(s, a, b, ra, rb, h=.05): a, b = np.array(a, float), np.array(b, float); v = b - a; t = np.clip(((s.X - a[0]) * v[0] + (s.Y - a[1]) * v[1] + (s.Z - a[2]) * v[2]) / (v @ v), 0, 1); s.put(np.sqrt((s.X - a[0] - v[0] * t) ** 2 + (s.Y - a[1] - v[1] * t) ** 2 + (s.Z - a[2] - v[2] * t) ** 2) - (ra + (rb - ra) * t), h)
    def cut(s, e): s.d = np.maximum(s.d, -e)
    def skin(s, tris, soft=.6):
        from skimage.measure import marching_cubes; import bpy; d = gaussian_filter(s.d, soft); v, f, _, _ = marching_cubes(d, 0., spacing=tuple(q[1] - q[0] for q in s.g)); v += np.array([q[0] for q in s.g]); bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('b'); me.from_pydata(v.tolist(), [], f.tolist()); ob = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(ob); mo = ob.modifiers.new('d', 'DECIMATE'); mo.ratio = tris / len(f); ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles(); v = np.array([q.co[:] for q in ev.vertices]); f = np.array([t.vertices[:] for t in ev.loop_triangles]); fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        if (fn * (v[f].mean(1) - v.mean(0))).sum() < 0: f = f[:, ::-1]; fn = -fn
        n = np.zeros_like(v); [np.add.at(n, f[:, i], fn) for i in range(3)]; return v, n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9), f
class Body:
    def __init__(s): s.v, s.n, s.k, s.c, s.f = [], [], [], [], []; s.m = 0
    def add(s, v, n, f, col, k=WOOD): v, n = np.asarray(v, float), np.asarray(n, float); s.v.append(v); s.n.append(n); s.k.append(np.full(len(v), k)); s.c.append(np.tile(col, (len(v), 1)) if np.ndim(col) == 1 else np.asarray(col)); s.f.append(np.asarray(f) + s.m); s.m += len(v)
    def feather(s, a, b, w, up, col, tip=.25, bend=0., n=4):
        """a blade from a to b: a narrow strip with a ridge, pointed at the end"""
        a, b, up = map(lambda q: np.array(q, float), (a, b, up)); d = b - a; L = np.linalg.norm(d); d /= L; side = np.cross(up, d); side /= np.linalg.norm(side); V, N = [], []
        for i in range(n + 1): t = i / n; r = w * (.55 + .45 * min(1, t * 3)) * (1 if t < 1 - tip else max(.06, 1 - ((t - 1 + tip) / tip) ** 1.6)); c = a + d * L * t - up * bend * L * t * t; V += [c - side * r, c + up * w * .22, c + side * r]; N += [up * .8 - side * .5, up, up * .8 + side * .5]
        F = []; [F.extend([(3 * i, 3 * i + 1, 3 * i + 4), (3 * i, 3 * i + 4, 3 * i + 3), (3 * i + 1, 3 * i + 2, 3 * i + 5), (3 * i + 1, 3 * i + 5, 3 * i + 4)]) for i in range(n)]; N = np.array(N); s.add(V, N / np.linalg.norm(N, axis=1, keepdims=True), F, col)
    def gem(s, c, r, col, k=EYE, sq=(1, 1, 1)): V, F = [], []; n = 8; V.append((0, 1, 0)); [V.append((math.cos(j / n * 6.283) * math.cos(p), math.sin(p), math.sin(j / n * 6.283) * math.cos(p))) for p in (.6, -.1, -.75) for j in range(n)]; V.append((0, -1, 0)); [F.append((0, 1 + (j + 1) % n, 1 + j)) for j in range(n)]; [F.extend([(1 + q * n + j, 1 + q * n + (j + 1) % n, 1 + (q + 1) * n + (j + 1) % n), (1 + q * n + j, 1 + (q + 1) * n + (j + 1) % n, 1 + (q + 1) * n + j)]) for q in range(2) for j in range(n)]; [F.append((1 + 2 * n + j, 1 + 2 * n + (j + 1) % n, 1 + 3 * n)) for j in range(n)]; V = np.array(V); s.add(V * r * np.array(sq) + np.array(c), V, F, col, k)
    def save(s, name):
        v, n, k, c, f = (np.concatenate(q) for q in (s.v, s.n, s.k, s.c, s.f)); ao = np.full(len(v), 1.); A = np.concatenate([(n * 127).round().clip(-127, 127).astype('i1').view('u1'), k[:, None].astype('u1'), (np.clip(c, 0, 1) * 255).round().astype('u1'), (ao[:, None] * 255).astype('u1')], 1); assert len(v) < 65536
        open(props.O + name + '.bin', 'wb').write(struct.pack('<II', len(v), len(f)) + v.astype('<f4').tobytes() + A.astype('u1').tobytes() + f.astype('<u2').tobytes()); print(f'{name:9s}{len(v):6d} corners {len(f):5d} triangles {os.path.getsize(props.O + name + ".bin") // 1024:4d} kB')
INK, BLADE, BEAK = (.045, .042, .070), (.055, .052, .090), (.10, .095, .12)
def bird(name, tris, seg, great=False):
    b = Body(); c = Clay((-.9, -.4, -.34), (1.1, .5, .34), (100, 46, 36)); c.ball((-.05, 0, 0), (.52, .20, .19), .08, 0, .05); c.ball((.28, .03, 0), (.26, .20, .18), .10); c.limb((.36, .06, 0), (.56, .15, 0), .145, .115, .08); c.ball((.60, .165, 0), (.155, .125, .115), .06); c.limb((.68, .165, 0), (.93, .105, 0), .070, .014, .035); c.limb((-.40, -.01, 0), (-.72, .0, 0), .12, .03, .08)
    for i in range(6): a = -.5 + i * .34; c.limb((.50, .03 - .01 * i, .05 * math.sin(a * 3)), (.42, -.10 - .012 * i, .09 * math.sin(a * 2.2)), .034, .006, .03)       # the shaggy throat
    v, n, f = c.skin(tris); col = np.array([BEAK if p[0] > .73 else INK for p in v]); b.add(v, n, f, col); r = np.random.default_rng(5)
    for z in (-1, 1):
        for i in range(8 if great else 7):                                  # the long ones of the hand, spread like fingers
            if great and i in (2, 5) : continue                              # holes, and the stars behind them
            N_ = 7 if great else 6; t = i / N_; a = (.22 - .30 * t, .05, z * (.70 - .05 * t)); g = math.radians(4 + 74 * t ** 1.15); L = .96 - .30 * t ** 2; b.feather(a, (a[0] - math.sin(g) * L + .10 * (1 - t), .05 + .05 * (1 - t), z * (abs(a[2]) + math.cos(g) * L)), .105 if great else .085, (0, 1, 0), BLADE, .30, .04, seg)
        for i in range(9 if great else 7):                                  # the trailing edge
            if great and i == 4: continue
            t = i / (8 if great else 6); a = (.10 - .04 * t, .035, z * (.66 - .54 * t)); b.feather(a, (a[0] - .60 + .12 * abs(t - .4), .02 + (r.random() - .5) * .03, z * (abs(a[2]) + .05 * (1 - t))), .105 if great else .095, (0, 1, 0), BLADE, .22, .05, max(2, seg - 1))
        for row in range(2):                                                # short ones over the arm
            for i in range(6): t = i / 5; a = (.26 - .10 * row - .05 * t, .06 + .014 * (1 - row), z * (.74 - .60 * t)); b.feather(a, (a[0] - .26, .055, z * abs(a[2])), .105, (0, 1, 0), INK, .35, .02, 2)
        b.feather((.27, .05, z * .10), (.28, .065, z * .74), .055, (0, 1, 0), INK, .2, 0., 3); b.gem((.645, .195, z * .088), .030, (1., .34, .95), sq=(1.2, .8, .6))
    for i in range(5): a = math.radians((i - 2) * 11); b.feather((-.50, .01, .02 * (i - 2)), (-.50 - .56 * math.cos(a) + .05 * abs(i - 2), -.01, .56 * math.sin(a)), .075, (0, 1, 0), BLADE, .2, .05, max(2, seg - 1))
    if great:                                                               # a crown of horn, and a burning heart
        for z in (-1, 1):
            for p, q, w in (((.55, .27, .05), (.38, .62, .24), .030), ((.44, .48, .155), (.60, .74, .30), .020), ((.40, .57, .20), (.24, .84, .34), .018), ((.50, .36, .095), (.66, .53, .13), .016)): q = list(q); p = list(p); p[2] *= z; q[2] *= z; b.feather(p, q, w, (0, .3, z), BEAK, .8, -.05, 3); b.feather(p, q, w, (1, .3, 0), BEAK, .8, -.05, 3)
        b.gem((.36, -.145, 0), .085, (1., .36, .55), 7, (1.2, 1, .9))
    b.save(name)
def worm():
    """the head of the one that lies round the world"""
    b = Body(); c = Clay((-1.1, -.75, -.72), (1.5, .95, .72), (120, 80, 68)); c.limb((-1.05, 0, 0), (-.3, .05, 0), .44, .46, .1); c.ball((-.05, .10, 0), (.58, .42, .42), .14); c.ball((.52, .10, 0), (.56, .23, .27), .16); c.ball((1.0, .13, 0), (.24, .17, .20), .10)
    c.ball((.34, -.28, 0), (.66, .13, .25), .05, 0, -.16)                     # the lower jaw, a little open
    for z in (-1, 1):
        c.ball((.20, .36, z * .25), (.26, .11, .12), .08, 0, .2); c.ball((1.06, .24, z * .10), (.08, .06, .05), .04); c.limb((-.05, .42, z * .22), (-.75, .86, z * .46), .10, .015, .07); c.limb((-.22, .24, z * .36), (-.92, .38, z * .68), .085, .012, .06); c.limb((-.2, -.16, z * .34), (-.80, -.28, z * .62), .07, .012, .06)
        for i in range(5): x = .40 + i * .15; c.limb((x, -.05, z * (.22 - .012 * i)), (x + .02, -.17, z * (.215 - .012 * i)), .034, .004, .012); c.limb((x - .02, -.25 + .03 * i, z * .20), (x, -.12 + .02 * i, z * .20), .028, .004, .012)
        e = np.sqrt((c.X - .30) ** 2 + (c.Y - .245) ** 2 + (c.Z - z * .335) ** 2) - .09; c.cut(e)
    for i in range(5): c.limb((-.05 - i * .24, .44, 0), (-.20 - i * .25, .70 - .03 * i, 0), .06, .010, .06)
    c.d = c.d + .012 * np.sin(c.X * 34) * np.sin(c.Y * 30 + c.Z * 26); v, n, f = c.skin(3000); b.add(v, n, f, np.array([(.030, .055, .075) if p[1] > -.1 else (.075, .095, .110) for p in v]))
    for z in (-1, 1): b.gem((.30, .245, z * .315), .075, (1., .42, .85), sq=(1.3, 1, .7))
    b.gem((-.55, -.40, 0), .15, (1., .36, .55), 7, (1.3, .8, 1.)); b.save('worm')
A = dict(raven=lambda: bird('raven', 260, 3), night=lambda: bird('night', 1500, 5, True), worm=worm)
if __name__ == '__main__':
    for n in sys.argv[1:] or A: A[n]()
