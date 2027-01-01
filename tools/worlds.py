"""What makes one scene unlike the other: wharf houses to run along, blocks of a town, a train and its viaduct, the ski jump, stone trolls, the front of a glacier, the approaches of the bridge.
python tools/worlds.py [name ...] -> public/life/<name>.bin, the same layout as tools/props.py"""
import sys, os, math, struct, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import props; props.WIN = props.ROOM; from props import M, V, WOOD, WIN, LAMP, SNOW, PAINT, RED, WHITE, DARK, GREY, TAR, ICE
STONE, CONC, STEEL = (.155, .150, .148), (.40, .41, .43), (.17, .18, .20); WARM = (1., .60, .24)
def wharf():
    """an old fish hall on poles: ten units long, and the fox runs along its ridge (y 5.55)"""
    m = M(.9); L, B, h0, h1 = 5., 2.5, 3.0, 2.15; m.gable(L, B, h0, h1, 0, RED, over=.32, t=.26, thick=.12)
    for x in (-3.9, -2.3, 2.3, 3.9): m.window((x, 1.0, B), .78, .95, ('z', 1), (2, 3), f=.09)
    for x in (-3.9, -2.3, -.7, .9, 2.5, 4.1): m.window((x, 1.0, -B), .78, .95, ('z', -1), (2, 2), f=.09)
    m.box(-1.25, .0, B, 1.25, 2.35, B + .05, (.20, .17, .14), cell=.6)
    for x in (-1.25, 0, 1.15): m.box(x, .0, B + .05, x + .1, 2.35, B + .09, WHITE, cell=1.)
    for sx in (1, -1):
        for z in (-1.3, 0, 1.3): m.window((sx * L, 1.0, z), .7, .9, ('x', sx), (2, 2), f=.09)
        m.window((sx * L, 3.4, 0), .7, .8, ('x', sx), (2, 2), f=.09)
    m.stick((L, 4.55, 0), (L + .9, 4.60, 0), .07, TAR, 5); m.stick((L + .8, 4.58, 0), (L + .8, 3.6, 0), .018, GREY, 4)                                      # the beam for the hoist
    m.box(-L - .5, -.16, -B - .2, L + .5, .0, B + 1.9, (.13, .11, .095), cell=1.2)
    for a, b in ((-L - .4, -1.4), (1.5, L + .4)): m.pillow((a, 0, B + 1.8), (b, 0, B + 1.8), (b, 0, B + .1), (a, 0, B + .1), .14, 8, 4)
    for x in np.linspace(-L, L, 6):
        for z in (-B, .2, B + 1.6): m.stick((x, -5.5, z), (x, -.14, z), .13, (.09, .075, .065), 6)
        m.stick((x, -1.2, .2), (x, -.2, B + 1.6), .06, TAR, 4)
    m.save('wharf', 0., False)
def block(name, L, B, H, nx, nf, col, seed):
    """a house of the town, hung from its roof: y 0 is the snow on top, so each may stand as high as it likes"""
    m = M(1.6); r = np.random.default_rng(seed); m.box(-L, -H, -B, L, -.34, B, col, skip='td', cell=2.2); m.box(-L - .12, -.50, -B - .12, L + .12, -.14, B + .12, tuple(c * .8 for c in col), cell=3.); m.pillow((-L, -.14, B), (L, -.14, B), (L, -.14, -B), (-L, -.14, -B), .15, 14, 7, rough=.1)
    fl = 2.05; w = 2 * L / nx
    for f in range(nf):
        y = -1.95 - f * fl
        for i in range(nx):
            x = -L + (i + .5) * w; m.window((x, y, B), w * .52, 1.15, ('z', 1), (1, 1), (.55, .56, .58), .06, False); m.window((x, y, -B), w * .52, 1.15, ('z', -1), (1, 1), (.55, .56, .58), .06, False)
        for sx in (1, -1):
            for z in np.linspace(-B + 1.3, B - 1.3, max(2, int(B / 1.3))): m.window((sx * L, y, z), 1.0, 1.15, ('x', sx), (1, 1), (.55, .56, .58), .06, False)
        if f % 2 == 0: m.box(-L - .05, y - .32, B, L + .05, y - .22, B + .07, tuple(c * .7 for c in col), cell=4.)
    a = -L * .55; m.box(a - 1.1, -.1, -B + .4, a + 1.1, 1.5, -B + 2.2, tuple(c * .85 for c in col)); m.pillow((a - 1.15, 1.5, -B + 2.25), (a + 1.15, 1.5, -B + 2.25), (a + 1.15, 1.5, -B + .35), (a - 1.15, 1.5, -B + .35), .16, 5, 4)                     # everything on the roof stands at the back, the front is for running
    for x in (L * .3, L * .62): m.box(x - .45, -.1, -B + .5, x + .45, .62, -B + 1.5, GREY); m.pillow((x - .45, .62, -B + 1.5), (x + .45, .62, -B + 1.5), (x + .45, .62, -B + .5), (x - .45, .62, -B + .5), .12, 4, 3)
    m.stick((a, 1.5, -B + 1.2), (a, 5.2, -B + 1.2), .045, STEEL, 5); m.box(a - .09, 5.15, -B + 1.11, a + .09, 5.33, -B + 1.29, (1., .12, .06), LAMP); m.save(name, -99., False)
def wagon(front=False):
    """eleven and a half units of a red train; y 0 lies on the rails, the roof at 2.72"""
    m = M(.9); L, B = 5.75, 1.28; c, d = (.40, .030, .026), (.70, .70, .70); y0, y1 = .52, 2.48; nose = 1.9 if front else 0; X1 = L - nose
    m.box(-L, y0, -B, X1, y1, B, c, skip='t', cell=1.5); m.box(-L, 1.02, -B - .012, X1, 1.10, B + .012, d, cell=4.)
    P = [(B, y1), (B * .80, y1 + .17), (B * .42, y1 + .24), (-B * .42, y1 + .24), (-B * .80, y1 + .17), (-B, y1)]
    for (z0, a), (z1, b) in zip(P, P[1:]): m.quad((-L, a, z0), (X1, a, z0), (X1, b, z1), (-L, b, z1), (.62, .68, .76), SNOW, 1.6)
    for e in (-L, X1) if not front else (-L,): q = [(e, a, z) for z, a in P]; [m.q.append((*( (q[0], q[i], q[i + 1], q[i + 1]) if e > 0 else (q[0], q[i + 1], q[i], q[i])), (.20, .20, .21), WOOD)) for i in range(1, len(q) - 1)]
    for x in np.arange(-L + 1.5, X1 - .9, 1.02): 
        for sg in (1, -1): m.window((x, 1.28, sg * (B + .004)), .80, .74, ('z', sg), (1, 1), (.05, .05, .055), .05, False)
    for x in (-L + .62,):
        for sg in (1, -1): m.q.append((*(lambda q: q if sg > 0 else q[::-1])(((x - .36, .62, sg * (B + .02)), (x + .36, .62, sg * (B + .02)), (x + .36, 2.3, sg * (B + .02)), (x - .36, 2.3, sg * (B + .02)))), (.62, .62, .63), WOOD))
    for x in (-L + 1.4, L - 1.8):
        m.box(x - .95, .14, -B + .14, x + .95, .50, B - .14, DARK)
        for u in (-.58, .58):
            for z in (-B + .2, B - .2): m.stick((x + u, .30, z - .07), (x + u, .30, z + .07), .30, (.10, .10, .11), 12)
    m.box(-L - .32, .55, -.9, -L, 2.3, .9, (.035, .035, .04))
    if front:                                                                                                     # the nose: glass, two headlights, a yellow chin
        T = lambda t: (X1 + nose * t, t); S = [(X1, .5, y1, B), (X1 + .8, .5, y1 - .16, B * .97), (X1 + 1.5, .48, y1 - .74, B * .88), (X1 + nose, .46, 1.02, B * .74)]
        for (xa, la, ha, ba), (xb, lb, hb, bb) in zip(S, S[1:]):
            g = (1., .74, .44) if xa > X1 and hb > 1.1 else c; m.q.append(((xa, ha, ba), (xb, hb, bb), (xb, hb, -bb), (xa, ha, -ba), g if xa > X1 else (.62, .68, .76), WIN if xa > X1 and hb > 1. else SNOW if xa == X1 else WOOD)); m.q.append(((xa, la, ba), (xb, lb, bb), (xb, hb, bb), (xa, ha, ba), c, WOOD)); m.q.append(((xb, lb, -bb), (xa, la, -ba), (xa, ha, -ba), (xb, hb, -bb), c, WOOD))
        x, l, h, b = S[-1]; m.q.append(((x, l, b), (x, l, -b), (x, h, -b), (x, h, b), (.72, .50, .05), WOOD))
        for z in (-.55, .55): m.box(x, .62, z - .17, x + .05, .84, z + .17, (1., .95, .82), LAMP)
    m.save('loco' if front else 'wagon', 0., False)
def viaduct():
    """one pier of hewn stone and half an arch to either side; twelve units, y 0 is the bed of the rails"""
    m = M(1.1); L, B = 6., 1.75; pier, R = 1.0, 5.0; n = 9; r = np.random.default_rng(4); tone = lambda: tuple(c * r.uniform(.82, 1.14) for c in STONE)
    X = [pier + R * (1 - math.cos(i / n * math.pi / 2)) for i in range(n + 1)]; Y = [-5.9 + 4.7 * math.sin(i / n * math.pi / 2) for i in range(n + 1)]
    for sx in (1, -1):
        for i in range(n):
            a, b, ya, yb = sx * X[i], sx * X[i + 1], Y[i], Y[i + 1]
            for sg in (1, -1): q = ((a, ya, sg * B), (b, yb, sg * B), (b, -.35, sg * B), (a, -.35, sg * B)); m.quad(*(q if sx * sg > 0 else q[::-1]), tone()); q = ((a, ya, sg * (B + .07)), (b, yb, sg * (B + .07)), (b, yb + .34, sg * (B + .07)), (a, ya + .34, sg * (B + .07))); m.quad(*(q if sx * sg > 0 else q[::-1]), tuple(c * 1.35 for c in STONE))
            q = ((a, ya, B), (a, ya, -B), (b, yb, -B), (b, yb, B)); m.quad(*(q if sx > 0 else q[::-1]), tuple(c * .8 for c in STONE))
    for k in range(7): y0, y1 = -16 + k * 1.45, -16 + (k + 1) * 1.45; w = pier + .035 * (7 - k); m.box(-w, y0, -B - .05 * (7 - k), w, y1, B + .05 * (7 - k), tone(), skip='td')
    for sg in (1, -1): q = ((-pier, -5.9, sg * B), (pier, -5.9, sg * B), (pier, -.35, sg * B), (-pier, -.35, sg * B)); m.quad(*(q if sg > 0 else q[::-1]), tone())
    m.box(-L, -.35, -B - .16, L, -.12, B + .16, tuple(c * 1.25 for c in STONE), cell=2.); m.pillow((-L, -.12, B + .1), (L, -.12, B + .1), (L, -.12, -B - .1), (-L, -.12, -B - .1), .10, 12, 4, rough=.1)
    for z in (-.66, .66): m.box(-L, -.06, z - .04, L, .05, z + .04, (.30, .29, .29), cell=6.)
    for z in (-B - .05, B + .05):
        for x in (-4.5, -1.5, 1.5, 4.5): m.stick((x, -.12, z), (x, .75, z), .035, STEEL, 4)
        m.stick((-L, .72, z), (L, .72, z), .03, STEEL, 4)
    m.save('viaduct', -99., False)
def span():
    """more of the bridge, level, twelve units at a time, until it meets the land"""
    m = M(3.); c = (.50, .52, .54); L, y, w = 6., 1.5, .42; d = .13
    for a in np.arange(-L, L, 2.): b = a + 2.; m.q += [((a, y - d, .22), (b, y - d, .22), (b, y - .05, w), (a, y - .05, w), c, WOOD), ((b, y - d, -.22), (a, y - d, -.22), (a, y - .05, -w), (b, y - .05, -w), c, WOOD), ((b, y - d, .22), (a, y - d, .22), (a, y - d, -.22), (b, y - d, -.22), c, WOOD), ((a, y - .05, w), (b, y - .05, w), (b, y, w), (a, y, w), c, WOOD), ((b, y - .05, -w), (a, y - .05, -w), (a, y, -w), (b, y, -w), c, WOOD), ((a, y, w), (b, y, w), (b, y, -w), (a, y, -w), (.60, .66, .74), SNOW)]; [m.q.extend([((a, y + .10, z), (b, y + .10, z), (b, y + .118, z), (a, y + .118, z), (.60, .62, .64), WOOD), ((b, y + .10, z), (a, y + .10, z), (a, y + .118, z), (b, y + .118, z), (.60, .62, .64), WOOD)]) for z in (w - .01, -w + .01)]
    for l in (-4., 0., 4.):
        for z in (-.17, .17): m.box(l - .07, -2.6, z - .07, l + .07, y - d + .02, z + .07, c, cell=2.)
    for x in np.arange(-L + 1, L, 3.0): z = .40; m.stick((x, y, z), (x, y + .62, z), .012, (.45, .46, .48), 4); m.stick((x, y + .62, z), (x, y + .66, z - .20), .010, (.45, .46, .48), 4); m.box(x - .035, y + .635, z - .26, x + .035, y + .665, z - .16, (1., .72, .38), LAMP)
    m.save('span', 0., False)
JL = 74.
def jump(t):
    """the line of the ski jump, 0 to 1; the same as in rules.js"""
    u = min(1., t / .86); return 3.2 + 19.5 * (1 - u * u * (3 - 2 * u)) + 3.0 * max(0., (t - .80) / .20) ** 2
def ramp():
    m = M(3.); B = 1.5; n = 44; S = [(i / n * JL, jump(i / n)) for i in range(n + 1)]; c = (.30, .32, .35)
    for (x0, a), (x1, b) in zip(S, S[1:]):
        m.q += [((x0, a, B), (x1, b, B), (x1, b, -B), (x0, a, -B), (.66, .72, .82), SNOW), ((x1, b - .5, B), (x0, a - .5, B), (x0, a - .5, -B), (x1, b - .5, -B), c, WOOD)]
        for sg in (1, -1): q = ((x0, a - .5, sg * (B + .05)), (x1, b - .5, sg * (B + .05)), (x1, b + .42, sg * (B + .05)), (x0, a + .42, sg * (B + .05))); m.q.append((*(q if sg > 0 else q[::-1]), (.62, .07, .05) if sg > 0 else c, WOOD)); q = q[::-1]; m.q.append((*[(p[0], p[1], p[2] - sg * .1) for p in (q if sg > 0 else q[::-1])], (.58, .60, .64), WOOD))
    for k, x in enumerate(np.arange(1.2, JL - 1, 7.)):
        y = jump(x / JL) - .5
        for z in (-1.1, 1.1): m.stick((x, -14, z * 1.25), (x, y, z), .16, STEEL, 6)
        h = -12.
        while h < y - 2.: m.stick((x, h, -1.3), (x, min(h + 4, y), 1.2), .06, STEEL, 4); m.stick((x, h, 1.3), (x, min(h + 4, y), -1.2), .06, STEEL, 4); h += 4
        if x + 7 < JL: m.stick((x, min(y - 1, y * .55), 1.2), (x + 7, jump((x + 7) / JL) - .5, 1.1), .08, STEEL, 5)
    y = jump(0); m.box(-3.4, y - 3.4, -2., 0, y - .1, 2., (.34, .07, .05)); m.box(-3.6, y + 2.3, -2.2, .2, y + 2.6, 2.2, GREY); m.pillow((-3.6, y + 2.6, 2.2), (.2, y + 2.6, 2.2), (.2, y + 2.6, -2.2), (-3.6, y + 2.6, -2.2), .3, 6, 5); [m.stick((a, y - .1, b), (a, y + 2.3, b), .1, STEEL, 5) for a in (-3.3, -.2) for b in (-1.9, 1.9)]; m.quad((-3.4, y - .1, -1.9), (-.2, y - .1, -1.9), (-.2, y + 2.3, -1.9), (-3.4, y + 2.3, -1.9), WARM, WIN); m.window((-1.7, y - 2.6, 2.), 1.6, 1.2, ('z', 1), (3, 1), f=.1)
    for x in np.arange(3, JL, 5.): m.box(x - .1, jump(x / JL) + .44, B + .02, x + .1, jump(x / JL) + .56, B + .14, (1., .80, .50), LAMP)
    m.save('ramp', -99., False)

# ---- stone: shapes from fields, as the icebergs --------------------------------------------------------------------------------
def carve(name, d, g, ratio, paint, kinds=WOOD, sc=1.):
    from skimage.measure import marching_cubes; v, f, _, _ = marching_cubes(-d, 0., spacing=tuple(q[1] - q[0] for q in g)); v += np.array([q[0] for q in g]); import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('b'); me.from_pydata(v.tolist(), [], f.tolist()); ob = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(ob); mo = ob.modifiers.new('d', 'DECIMATE'); mo.ratio = ratio / len(f); ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles(); v = np.array([q.co[:] for q in ev.vertices]); f = np.array([t.vertices[:] for t in ev.loop_triangles]); fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    if (fn * (v[f].mean(1) - v.mean(0))).sum() < 0: f = f[:, ::-1]; fn = -fn
    # one skin: corners are shared, colours run into each other
    sm = np.zeros_like(v); [np.add.at(sm, f[:, i], fn) for i in range(3)]; sm /= np.linalg.norm(sm, axis=1, keepdims=True) + 1e-9; C = np.array([paint(p, n) for p, n in zip(v, sm)]); kind = kinds; q = v * sc; T = q[f].astype(np.float64); ao = props.occ(q + sm * .02, sm, T, -99., False); ao = .25 + .75 * ao
    A_ = np.concatenate([(sm * 127).round().clip(-127, 127).astype('i1').view('u1'), np.full((len(v), 1), kind, 'u1'), (C.clip(0, 1) * 255).round().astype('u1'), (ao[:, None] * 255).round().clip(0, 255).astype('u1')], 1); assert len(v) < 65536
    open(props.O + name + '.bin', 'wb').write(struct.pack('<II', len(v), len(f)) + q.astype('<f4').tobytes() + A_.astype('u1').tobytes() + f.astype('<u2').tobytes()); print(f'{name:9s}{len(v):6d} corners {len(f):5d} triangles {os.path.getsize(props.O + name + ".bin") // 1024:4d} kB')
def troll(k):
    """they stayed out until the sun rose, and turned to stone. Their eyes still wake when a light goes by"""
    from scipy.ndimage import gaussian_filter, zoom; g = (np.linspace(-1.3, 1.3, 84), np.linspace(-.2, 2.5, 88), np.linspace(-1.1, 1.1, 72)); X, Y, Z = np.meshgrid(*g, indexing='ij'); r = np.random.default_rng(20 + k); d = np.full(X.shape, 9.)
    def ball(c, s, h=.16, rot=0.):
        nonlocal d; x, y, z = X - c[0], Y - c[1], Z - c[2]; q, w = math.cos(rot), math.sin(rot); x, y = x * q + y * w, -x * w + y * q; e = (np.sqrt((x / s[0]) ** 2 + (y / s[1]) ** 2 + (z / s[2]) ** 2) - 1) * min(s); t = np.clip(.5 + .5 * (d - e) / h, 0, 1); d = d * (1 - t) + e * t - h * t * (1 - t)
    lean = (.0, .18, -.10)[k]; hx = .42 + lean
    ball((-.10, .62, 0), (.66, .78, .60)); ball((.02, 1.12, 0), (.58, .52, .62)); ball((-.42, 1.20, 0), (.40, .42, .46)); ball((hx, 1.62, 0), (.40, .40, .38), .12); ball((hx + .30, 1.46, 0), (.20, .16, .24), .10); ball((hx + .42, 1.60, 0), (.30, .115, .115), .07, -.30 - .2 * k); ball((hx + .22, 1.80, 0), (.16, .07, .30), .08)
    for sg in (1, -1): ball((hx - .08, 1.66, sg * .44), (.11, .30, .15), .05, .4); ball((.20 + .1 * k, .98, sg * .62), (.24, .26, .22)); ball((.50 + .12 * k, .62, sg * .60), (.17, .40, .17), .12, .5); ball((.74 + .1 * k, .30, sg * .48), (.26, .17, .20), .10); ball((.40, .20, sg * .36), (.50, .25, .26), .14); ball((.86, .10, sg * .36), (.24, .14, .18), .08)
    for i in range(9): a = r.uniform(0, 6.28); ball((hx - .12 + .20 * math.cos(a), 2.0 + r.uniform(-.05, .08), .24 * math.sin(a)), (.07, .20 + r.uniform(0, .12), .07), .06, r.uniform(-.4, .5))
    for sg in (1, -1): e = np.sqrt((X - hx - .345) ** 2 + (Y - 1.70) ** 2 + (Z - sg * .17) ** 2) - .075; d = np.maximum(d, -e)
    no = zoom(r.standard_normal((14, 15, 12)), (X.shape[0] / 14, X.shape[1] / 15, X.shape[2] / 12), order=2); d = gaussian_filter(d, .7) + .020 * no + .010 * np.sin(Y * 26 + no * 2.) + .006 * np.sin(X * 31 + Z * 27 + no); d = np.maximum(d, -(Y + .12))
    sst = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
    def paint(p, n):
        e = math.hypot(*(p - (hx + .345, 1.70, math.copysign(.17, p[2])))); t = .80 + .25 * math.sin(p[1] * 9 + p[0] * 4) * math.sin(p[2] * 8 + 1); c = np.array((.110, .108, .117)) * t; c = c + (np.array((.075, .095, .050)) - c) * .5 * sst(.1, .7, math.sin(p[0] * 5 + 2) * math.sin(p[1] * 4) * math.sin(p[2] * 5 + 1))       # lichen
        c = c + (np.array((.84, .89, .96)) - c) * sst(.52, .78, n[1] + .10 * math.sin(p[0] * 11) * math.sin(p[2] * 9)) * sst(.0, .25, p[1]); return c
    carve(f'troll{k}', d, g, 6400, paint)
    m = M(1.); [m.box(hx + .31, 1.67, z - .030, hx + .345, 1.725, z + .030, (1., .58, .16), LAMP) for z in (-.17, .17)]; m.save(f'eyes{k}', -99., False)
def front(k):
    """forty units of a glacier where it breaks off into the sea"""
    from scipy.ndimage import gaussian_filter, zoom; g = (np.linspace(-20.5, 20.5, 150), np.linspace(-1.5, 17.5, 74), np.linspace(-9, 4.5, 48)); X, Y, Z = np.meshgrid(*g, indexing='ij'); r = np.random.default_rng(40 + k); d = np.full(X.shape, -9.); x = -20.5
    wid = []; 
    while x < 20.5: w = r.uniform(2.2, 5.2); wid.append((x + w / 2, w / 2, r.uniform(9.5, 15.5), r.uniform(-1.6, 2.2), r.uniform(-.10, .10), r.uniform(-.16, .16))); x += w * .94
    for c, h, top, z, ta, tb in wid: e = np.maximum.reduce([np.abs(X - c - ta * Y) - h, Y - top - tb * (X - c) * 2 - .14 * Z, Z - z + .10 * Y, -Z - 9.5]); d = np.maximum(d, -e)
    d = np.maximum(d, -np.maximum.reduce([np.abs(X) - 20.6, Y - 8.2, Z + 1.5])); no = zoom(r.standard_normal((26, 13, 9)), (150 / 26, 74 / 13, 48 / 9), order=2); d = gaussian_filter(d, .8) + .30 * no + .12 * np.sin(Y * 3.2 + no * 2.)
    carve(f'front{k}', -d, g, 7000, lambda p, n: np.array((.5, .6, .7)), ICE)
def frost(p, n, c, top=.55): t = min(1, max(0, (n[1] - top + .10 * math.sin(p[0] * 9) * math.sin(p[2] * 8)) / .22)); t = t * t * (3 - 2 * t); c = np.array(c); return c + (np.array((.84, .89, .96)) - c) * t
def stone(k):
    """what the ice left lying about"""
    from scipy.ndimage import gaussian_filter, zoom; g = (np.linspace(-1.3, 1.3, 46), np.linspace(-.5, 1.1, 30), np.linspace(-1.1, 1.1, 40)); X, Y, Z = np.meshgrid(*g, indexing='ij'); r = np.random.default_rng(60 + k); d = np.full(X.shape, 9.)
    for i in range(3 + k): c = np.array((r.uniform(-.55, .55), r.uniform(.0, .25), r.uniform(-.4, .4))) * (i > 0); a, h, w = r.uniform(.38, .62) * (1.25 if i == 0 else .8), r.uniform(.34, .58) * (1.2 if i == 0 else .8), r.uniform(.36, .58) * (1.2 if i == 0 else .8); q = r.uniform(-.6, .6); x, y, z = X - c[0], Y - c[1], Z - c[2]; x, z = x * math.cos(q) + z * math.sin(q), -x * math.sin(q) + z * math.cos(q); e = ((np.abs(x / a) ** 3 + np.abs(y / h) ** 3 + np.abs(z / w) ** 3) ** (1 / 3) - 1) * min(a, h, w); t = np.clip(.5 + .5 * (d - e) / .07, 0, 1); d = d * (1 - t) + e * t - .07 * t * (1 - t)
    no = zoom(r.standard_normal((9, 7, 8)), (46 / 9, 30 / 7, 40 / 8), order=2); d = gaussian_filter(d, .5) + .045 * no; d = np.maximum(d, -(Y + .4)); carve(f'stone{k}', d, g, 620, lambda p, n: frost(p, n, np.array((.115, .113, .122)) * (.8 + .3 * math.sin(p[0] * 7) * math.sin(p[1] * 9 + p[2] * 5))))
def cairn():
    """a varde: whoever passes puts a stone on it, so that the next one finds the way"""
    from scipy.ndimage import gaussian_filter, zoom; g = (np.linspace(-.9, .9, 52), np.linspace(-.3, 2.1, 70), np.linspace(-.9, .9, 52)); X, Y, Z = np.meshgrid(*g, indexing='ij'); r = np.random.default_rng(77); d = np.full(X.shape, 9.); y = 0.
    for lay in range(8):
        R, h = .62 - .060 * lay, .125 - .004 * lay; n = max(1, 6 - lay) if lay < 6 else 1
        for i in range(n): a = i / n * 6.283 + lay * .9; c = (R * .52 * math.cos(a) * (n > 1), y + h, R * .52 * math.sin(a) * (n > 1)); s_ = (R * (.56 if n > 1 else 1.0) * r.uniform(.85, 1.15), h * r.uniform(.95, 1.25), R * (.50 if n > 1 else .9) * r.uniform(.85, 1.15)); q = a; u, v, w = X - c[0], Y - c[1], Z - c[2]; u, w = u * math.cos(q) + w * math.sin(q), -u * math.sin(q) + w * math.cos(q); d = np.minimum(d, ((np.abs(u / s_[0]) ** 2.6 + np.abs(v / s_[1]) ** 2.6 + np.abs(w / s_[2]) ** 2.6) ** (1 / 2.6) - 1) * min(s_))
        y += h * 1.86
    no = zoom(r.standard_normal((11, 13, 11)), (52 / 11, 70 / 13, 52 / 11), order=2); d = gaussian_filter(d, .45) + .014 * no; d = np.maximum(d, -(Y + .25)); carve('cairn', d, g, 1500, lambda p, n: frost(p, n, np.array((.125, .120, .125)) * (.75 + .35 * math.sin(p[1] * 13) * math.sin(p[0] * 7 + p[2] * 6)), .66))
def stake():
    """the red sticks that show where the road lies under the snow"""
    m = M(.3); m.stick((0, -.4, 0), (.05, 1.62, .02), .030, (.98, .17, .05), 7, .022); m.stick((.0365, 1.14, .0146), (.0435, 1.34, .0174), .032, (.80, .84, .88), 7); m.ring([(.10, -.02), (.07, .05), (.0, .09)], (.84, .89, .96), 8, k=SNOW); m.save('stake', -99., False)
def skis():
    """somebody has gone in to eat waffles"""
    m = M(.3)
    for x, lean, col in ((-.10, .09, (.55, .10, .05)), (.10, -.07, (.55, .10, .05))):
        pts = [(x + lean * t, -.3 + 2.05 * t, .0 + (.0 if t < .86 else .9 * (t - .86) ** 1.5 * 2.2)) for t in np.linspace(0, 1, 9)]
        for a, b in zip(pts, pts[1:]): q = lambda p, e, z: (p[0] + e, p[1], p[2] + z); m.q.append((q(a, -.035, .012), q(a, .035, .012), q(b, .035, .012), q(b, -.035, .012), col, WOOD)); m.q.append((q(a, .035, -.006), q(a, -.035, -.006), q(b, -.035, -.006), q(b, .035, -.006), (.10, .09, .09), WOOD)); m.q.append((q(a, .035, .012), q(a, .035, -.006), q(b, .035, -.006), q(b, .035, .012), GREY, WOOD)); m.q.append((q(a, -.035, -.006), q(a, -.035, .012), q(b, -.035, .012), q(b, -.035, -.006), GREY, WOOD))
    for x, l in ((-.34, -.10), (.36, .14)): m.stick((x, -.15, .06), (x + l, 1.18, .0), .011, (.10, .10, .11), 5); m.ring([(.055, .09), (.05, .10), (.0, .10)], (.06, .06, .06), 8, cx=x, cz=.05); m.stick((x + l * .84, 1.0, .01), (x + l, 1.2, .0), .018, (.05, .05, .05), 5)
    m.save('skis', -99., False)
A = dict(stone0=lambda: stone(0), stone1=lambda: stone(1), stone2=lambda: stone(2), cairn=cairn, stake=stake, skis=skis, wharf=wharf, block0=lambda: block('block0', 7., 3.6, 17., 8, 7, (.34, .30, .26), 1), block1=lambda: block('block1', 5.2, 3.4, 17., 5, 7, (.26, .31, .36), 2), block2=lambda: block('block2', 8.6, 3.8, 17., 9, 7, (.42, .38, .30), 3), wagon=wagon, loco=lambda: wagon(True), viaduct=viaduct, span=span, ramp=ramp, troll0=lambda: troll(0), troll1=lambda: troll(1), troll2=lambda: troll(2), front0=lambda: front(0), front1=lambda: front(1))
if __name__ == '__main__':
    for n in sys.argv[1:] or A: A[n]()
