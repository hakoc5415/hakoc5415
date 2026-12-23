"""Valhalla: 8 m of an endless hall (y ahead), and Odin's high seat at the end of it. python valhall.py hall|seat spp"""
import sys; from lm import *; from sdf import Vol
W_, SPP = sys.argv[1], int(sys.argv[2]); T = Set(); R = np.random.default_rng(9); L = 8.; SP = '/tmp/claude-0/s/331607995696/scratchpad/'; OAK, DARK, TAR, GOLD = (1.0, .82, .62), (.75, .60, .46), (1.6, 1.4, 1.2), (2.1, 1.75, 1.2); XP, XW, ZW, ZR = 4.7, 8.6, 5.4, 14.6
def shield(r, face, boss=GOLD, seg=20, split=None):
    T.lathe([(r, 0), (r * 1.015, .02), (r * .96, .035)], 'iron', seg, tint=(3, 2.8, 2.4), d=.6); 
    if split:
        for k in range(8): a = k * math.pi / 4; T.lathe([(r * .96, .032), (r * .3, .07)], 'oak' if 0 else 'flat', 5, a, a + math.pi / 4, tint=split[k % 2], d=.7)
    else: T.lathe([(r * .96, .032), (r * .3, .07)], face[0], seg, tint=face[1], d=.7)
    T.lathe([(r * .31, .068), (r * .27, .11), (r * .14, .17), (0, .19)], 'gilt', 14, tint=boss, d=.7)
def rail(a, b, w, h, m='wood', tint=TAR, d=.8): a, b = V3(*a), V3(*b); T.sweep([(-w / 2, -h / 2), (-w / 2, h / 2), (w / 2, h / 2), (w / 2, -h / 2), (-w / 2, -h / 2)], [a, b], m, tint=tint, smooth=False, d=d)
def pillar(x, y, h):
    """a whole oak, carved: rings, braid, a dragon-mouth capital"""
    with T.at(x, y, 0):
        T.box((0, 0, .22), (1.05, 1.05, .44), 'rock', tint=(.8, .8, .8), d=.8); a = np.linspace(0, 2 * math.pi, 17); zz = [.44, .9, .95, 1.05, 1.1, 3.4, 3.45, 3.55, 3.6, h - 1.2, h - 1.15, h - 1.0, h - .95, h]; rr = [.42, .40, .46, .46, .39, .37, .43, .43, .36, .34, .42, .42, .36, .50]
        for i in range(len(zz) - 1):
            car = zz[i + 1] - zz[i] > 1.5; P = np.array([[(r * math.cos(t), r * math.sin(t), z) for t in a] for r, z in ((rr[i], zz[i]), (rr[i + 1], zz[i + 1]))]); u = np.array([[(z, k / 16 * 2.) for k in range(17)] for z in (zz[i], zz[i + 1])]); T.grid(P, u if car else u[..., ::-1], 'carved' if car else 'gilt' if rr[i] > .41 and rr[i] == rr[i + 1] else 'oakv', wrap=True, hint=np.concatenate([P[..., :2], 0 * P[..., :1]], -1), tint=(2.5, 2.2, 1.9) if car else GOLD if rr[i] > .41 and rr[i] == rr[i + 1] else OAK, d=1.)
        T.box((0, 0, h + .12), (1.2, 1.2, .26), 'oakv', tint=OAK, d=.7)
if W_ == 'hall':
    y0, y1 = 0., L
    # floor: worn planks, furs
    n = 9
    for i in range(26): x = -XW + (i + .5) * 2 * XW / 26; o = R.uniform(0, 5, 2); T.quad((x - XW / 26 + .008, 0, 0), (x + XW / 26 - .008, 0, 0), (x + XW / 26 - .008, L, 0), (x - XW / 26 + .008, L, 0), 'driftwood', uv=[(o[0], o[1]), (o[0] + .64, o[1]), (o[0] + .64, o[1] + L), (o[0], o[1] + L)], hint=(0, 0, 1), tint=np.array((.42, .34, .27)) * R.uniform(.75, 1.2), d=.9)
    # fire troughs along both sides of the nave, stone kerbs and embers
    for s in (-1, 1):
        x = s * 3.35
        for q in (-.42, .42):
            for k in range(10): y = (k + .5) * .8; T.box((x + q, y, .16), (.20, .78, .32 + R.uniform(-.03, .03)), 'rock', uv0=R.uniform(0, 3, 2), tint=(.7, .68, .66), d=.9)
        T.quad((x - .33, 0, .10), (x + .33, 0, .10), (x + .33, L, .10), (x - .33, L, .10), 'wetrock', hint=(0, 0, 1), tint=(4., 1.0, .22), em=2.4, d=.6)
        for k in range(9): a = R.uniform(-.5, .5); y = .5 + k * .88; T.tube([(x - .30 * math.cos(a), y - .5 * math.sin(a) - .1, .20), (x + .30 * math.cos(a), y + .5 * math.sin(a), .24)], .055, 'darkplank', 7, tint=(.9, .7, .6), d=.5)
    pillar(-XP, L / 2, 7.4); pillar(XP, L / 2, 7.4)
    for s in (-1, 1):
        rail((s * XP, 0, 7.75), (s * XP, L, 7.75), .55, .5, 'carved', (2.5, 2.2, 1.9)); rail((s * XP, L / 2, 7.4), (s * XW, L / 2, ZW + .4), .34, .4, tint=TAR)            # wall plate, aisle beam
        for t in (-1, 1): a = np.linspace(0, 1, 7); T.sweep([(-.13, -.16), (-.13, .16), (.13, .16), (.13, -.16), (-.13, -.16)], [(s * XP, L / 2 + t * (.35 + 2.1 * q), 5.0 + 2.5 * math.sin(q * math.pi / 2)) for q in a], 'oakv', tint=OAK, smooth=False, d=.7)     # knees
        # the aisle: raised floor, wall of staves hung with shields, long table and bench
        T.box((s * 6.75, L / 2, .22), (3.6, L, .44), 'driftwood', along='y', tint=(.45, .37, .29), faces='xXZ', d=.8); T.quad((s * XW, 0, .44), (s * XW, L, .44), (s * XW, L, ZW + .5), (s * XW, 0, ZW + .5), 'darkplank', uv=[(0, 0), (0, L), (ZW, L), (ZW, 0)], hint=(-s, 0, 0), tint=TAR, d=.6)
        for y in np.arange(.5, L, 1.): T.box((s * (XW - .06), y, 2.9), (.16, .24, 5.), 'wood', tint=DARK, faces='xXyY', d=.5)
        for i in range(4):
            with T.at(s * (XW - .16), 1. + i * 2., 3.55, ry=-s * math.pi / 2): shield(.62, None, split=(((1.0, .06, .07), (1.05, .98, .85)), ((.95, .72, .12), (.05, .06, .09)), ((.05, .14, .34), (1.05, .98, .85)), ((.10, .28, .14), (.95, .72, .12)))[(i + (s > 0)) % 4])
            for a in (-.7, .7): T.tube([(s * (XW - .12), 1. + i * 2. - math.sin(a) * 1.25, 3.55 - 1.2), (s * (XW - .12), 1. + i * 2. + math.sin(a) * 1.25, 3.55 + 1.2)], .018, 'wood', 5, tint=TAR, d=.3)
        T.box((s * 6.3, L / 2, 1.18), (.95, L - .8, .09), 'oak', along='y', tint=OAK, d=1.); [T.box((s * 6.3, y, .80), (.75, .14, .70), 'oakv', tint=DARK, d=.6) for y in (1.2, L / 2, L - 1.2)]; T.box((s * 7.35, L / 2, .90), (.42, L - .8, .08), 'oak', along='y', tint=DARK, d=.8); [T.box((s * 7.35, y, .66), (.34, .12, .42), 'oakv', tint=DARK, d=.4) for y in (1.2, L / 2, L - 1.2)]
        for i in range(7):   # drinking horns, bowls, loaves, candles
            y = .9 + i * 1.02; x = s * (6.3 + R.uniform(-.25, .25)); k = i % 4
            with T.at(x, y, 1.225, rz=R.uniform(0, 6)):
                if k == 0: T.lathe([(.05, 0), (.13, .03), (.17, .10), (.16, .10), (.10, .04), (0, .035)], 'oak', 12, tint=(1.2, 1., .8), d=.5)
                elif k == 1: a = np.linspace(0, 1.3, 7); T.tube([(.22 * math.sin(q), 0, .16 - .13 * math.cos(q * 1.1)) for q in a], [.045, .040, .034, .027, .019, .011, .003], 'canvas', 9, tint=(.55, .42, .28), d=.5); T.lathe([(.05, .02), (.05, .03)], 'gilt', 9, tint=GOLD, d=.2)
                elif k == 2: T.lathe([(.045, 0), (.05, .01), (.012, .03), (.012, .16), (.03, .17)], 'gilt', 10, tint=GOLD, d=.4); T.lathe([(.020, .17), (.018, .32), (0, .325)], 'canvas', 8, tint=(1, .95, .8), d=.4); T.lathe([(.008, .33), (.016, .36), (0, .42)], 'flat', 6, tint=(1.3, .95, .5), em=30, d=.2)
                else: T.lathe([(0, .13), (.10, .11), (.15, .05), (.13, 0)][::-1], 'grain', 12, tint=(1.1, .85, .55), d=.5)
    # the roof: rafters, collar beams, and shields for shingles
    sl = lambda x: ZR - (ZR - ZW - .3) * abs(x) / XW
    for y in (L * .25, L * .75):
        for s in (-1, 1): rail((s * XW, y, sl(XW) - .3), (0, y, ZR - .3), .26, .34, 'wood', TAR)
        rail((-3.9, y, sl(3.9) - .35), (3.9, y, sl(3.9) - .35), .24, .32, 'carved', (2.5, 2.2, 1.9)); rail((0, y, sl(3.9) - .3), (0, y, ZR - .3), .22, .22, 'oakv', OAK)
    rail((0, 0, ZR - .25), (0, L, ZR - .25), .34, .42, 'carved', (2.5, 2.2, 1.9)); [rail((s * 4.7, 0, sl(4.7) - .18), (s * 4.7, L, sl(4.7) - .18), .24, .26) for s in (-1, 1)]
    for s in (-1, 1):
        T.quad((s * XW, 0, sl(XW) + .05), (s * XW, L, sl(XW) + .05), (0, L, ZR + .05), (0, 0, ZR + .05), 'darkplank', uv=[(0, 0), (0, L), (11, L), (11, 0)], hint=(s * .5, 0, -1), tint=(1., .85, .7), d=.4); ang = math.atan2(ZR - sl(XW), XW)
        for i in range(8):
            x = s * (XW - .55 - i * 1.03)
            if abs(x) < .4: continue
            for j in range(7):
                y = (j + (.5 if i % 2 else 0) + .25) * L / 7
                with T.at(x, y, sl(x) - .10, ry=math.pi + s * (ang + .12)): T.lathe([(.60, 0), (.61, .02), (.57, .04), (.18, .075), (.16, .12), (.08, .165), (0, .175)], 'gilt', 16, tint=np.array(GOLD) * R.uniform(.7, 1.15), d=.7)
    # iron fire baskets hang between the beams
    for y in (L * .5,): T.tube([(0, y, 8.3), (0, y, ZR - .4)], .02, 'iron', 5, tint=(2, 2, 2), d=.2); T.tube([(1.0 * math.cos(q), y + 1.0 * math.sin(q), 8.2) for q in np.linspace(0, 2 * math.pi, 25)], .035, 'iron', 6, tint=(2, 1.8, 1.6), d=.4); [T.tube([(1.0 * math.cos(q), y + 1.0 * math.sin(q), 8.2), (0, y, 9.4)], .012, 'iron', 4, tint=(2, 1.8, 1.6), d=.2) for q in np.arange(6) * math.pi / 3]; [T.lathe([(.05, 0)], 'iron', 6) if 0 else T.box((1.0 * math.cos(q), y + 1.0 * math.sin(q), 8.32), (.10, .10, .16), 'flat', tint=(1.35, .8, .35), em=20, d=.3) for q in np.arange(10) * math.pi / 5]
    [T.area((s * 3.35, y, .75), (s * 3.35, y, 4), .6, 1.6, 95., (1, .63, .34)) for s in (-1, 1) for y in (1., 3., 5., 7.)]; [T.point((s * 3.35, y, 1.1), 42., (1, .64, .35), .35) for s in (-1, 1) for y in (2., 6.)]; T.point((0, L / 2, 8.4), 70, (1, .68, .40), .8)
    T.sky = (.010, .014, .022); T.done(1280, pad=2); T.scene()
    for k in (-2, -1, 1, 2):
        q = bpy.data.objects.new('t', T.o.data); q.location = (0, k * L, 0); bpy.context.scene.collection.objects.link(q)
        for o in [o for o in bpy.context.scene.objects if o.type == 'LIGHT' and '.c' not in o.name]: c = bpy.data.objects.new('x.c', o.data); c.location = (o.location[0], o.location[1] + k * L, o.location[2]); c.rotation_euler = o.rotation_euler; bpy.context.scene.collection.objects.link(c)
    T.bake(SPP, 4).save('hall', 'valhalla/'); T.preview(SP + 'vh.png', (.4, -5.5, 4.2), (0, 9, 4.0), 20, 620, 900, 16, -.2)
else:
    # nine steps up to the seat; wolves, ravens, two world-tree posts
    for i in range(6): T.box((0, 1.2 + i * .45 + 3, .12 + i * .22), (9.2 - i * .9, 6., .24 if i else .24), 'rock', tint=(.75, .74, .74), faces='xXyZ', d=.8)
    zt = 1.34; yt = 5.6; T.box((0, yt, zt + .28), (2.1, 1.5, .56), 'carved', tint=(2.5, 2.2, 1.9), d=1.); T.box((0, yt - .1, zt + .60), (1.5, 1.3, .12), 'velvet', tint=(.8, .5, .5), d=.9); T.box((0, yt + .72, zt + 2.0), (1.9, .22, 3.2), 'carved', tint=(2.5, 2.2, 1.9), d=1.); T.box((0, yt + .58, zt + 1.7), (1.35, .10, 2.0), 'leather', tint=(2., .5, .8), d=.8)
    for s in (-1, 1):
        T.box((s * .98, yt - .05, zt + 1.02), (.22, 1.35, .20), 'carved', tint=(2.5, 2.2, 1.9), d=1.); T.box((s * .98, yt - .66, zt + .75), (.22, .20, .60), 'carved', tint=(2.5, 2.2, 1.9), d=.8); T.tube([(s * 1.02, yt + .72, zt + .4), (s * 1.06, yt + .72, zt + 3.4), (s * 1.18, yt + .60, zt + 4.1), (s * 1.02, yt + .35, zt + 4.5)], [.17, .15, .11, .05], 'carved', 10, tint=(2.5, 2.2, 1.9), d=1.); T.lathe([(.0, 0)], 'gilt', 4) if 0 else None
        with T.at(s * .98, yt - .72, zt + 1.18): T.lathe([(.16, 0), (.17, .06), (.10, .16), (0, .19)], 'gilt', 14, tint=GOLD, d=.7)
    with T.at(0, yt + .60, zt + 3.45, rx=math.pi / 2): shield(.72, ('gilt', GOLD))
    for k in range(9): a = (k - 4) * .20; T.tube([(math.sin(a) * .8, yt + .75, zt + 3.4 + .8 * math.cos(a) * .3), (math.sin(a) * 2.5, yt + .80, zt + 3.4 + 2.6 * math.cos(a))], [.03, .022], 'wood', 6, tint=TAR, d=.4); [T.mesh([(math.sin(a) * 2.5 + px * math.cos(a), yt + .80, zt + 3.4 + 2.6 * math.cos(a) - px * math.sin(a)) for px in (-.07, .07)] + [(math.sin(a) * 2.98, yt + .80, zt + 3.4 + 3.1 * math.cos(a))], [(0, 1, 2)], 'brushed', tint=(1.6, 1.6, 1.7), d=.5)]
    def wolf(s):
        v = Vol((-.55, -1.35, -.02), (.62, 1.25, 1.32), .036); v.add(v.line([(0, .75, .36), (0, .2, .42), (0, -.35, .46)], [.30, .27, .31]), .12).add(v.line([(0, -.45, .55), (.04, -.72, .86), (.05, -.80, 1.0)], [.26, .20, .17]), .1).add(v.ell((.05, -.86, 1.04), (.155, .19, .15)), .06).add(v.line([(.05, -.98, 1.0), (.05, -1.2, .95)], [.095, .060]), .05); [v.add(v.cone((.05 + q * .09, -.80, 1.13), (.05 + q * .115, -.77, 1.29), .055, .010), .02) for q in (-1, 1)]; [v.add(v.line([(q * .20, -.55, .34), (q * .24, -.85, .10), (q * .22, -1.18, .07)], [.11, .08, .075]), .05) for q in (-1, 1)]; [v.add(v.line([(q * .26, .66, .30), (q * .38, .28, .20), (q * .34, .02, .08)], [.20, .11, .075]), .06) for q in (-1, 1)]; v.add(v.line([(0, .98, .30), (.22, 1.12, .12), (.44, .92, .09), (.50, .62, .09)], [.09, .10, .10, .05]), .06); v.D = v.D + (.012 * np.sin(v.Y * 38 + v.Z * 30) * np.sin(v.X * 44 + v.Z * 26)).astype(np.float32); return v.out(3000)
    for s, c in ((-1, (.55, .55, .56)), (1, (.24, .22, .21))):
        V, F = wolf(s)
        with T.at(s * 2.25, 4.4, .92, rz=-s * .25, sc=(1.25, 1.25, 1.25)): T.mesh(V, F, 'fabric', smooth=True, tint=np.array(c) * 3.2, d=.8)
    v = Vol((-.2, -.42, -.32), (.2, .42, .36), .022); v.add(v.ell((0, .02, .02), (.11, .21, .12)), .04).add(v.ell((0, -.17, .17), (.075, .085, .08)), .05).add(v.cone((0, -.23, .16), (0, -.38, .13), .035, .006), .02).add(v.line([(0, .16, -.02), (0, .40, -.12)], [.07, .045]), .04); [v.add(v.line([(q * .10, -.06, .06), (q * .12, .14, .0), (q * .05, .32, -.08)], [.05, .06, .02]), .03) for q in (-1, 1)]; [v.add(v.line([(q * .04, -.02, -.08), (q * .04, -.03, -.22)], [.016, .012]), .01) for q in (-1, 1)]; V, F = v.out(900)
    for s in (-1, 1):
        with T.at(s * .62, yt + .72, zt + 3.86, rz=s * .35, sc=(1.4, 1.4, 1.4)): T.mesh(V, F, 'flat', smooth=True, tint=(.035, .038, .05), d=.8)
    # the end wall: huge staves, a window of cold light like a wheel
    T.quad((-9, 8.4, 0), (9, 8.4, 0), (9, 8.4, 15), (-9, 8.4, 15), 'darkplank', uv=[(0, 0), (0, 18), (15, 18), (15, 0)], hint=(0, -1, 0), tint=(1.6, 1.4, 1.2), d=.6); 
    with T.at(0, 8.3, 9.6, rx=math.pi / 2): T.lathe([(2.4, .0), (2.45, .14), (2.1, .16), (2.05, 0)], 'gilt', 40, tint=GOLD, d=.8); a = np.linspace(0, 2 * math.pi, 41); T.tris([[(0, 0, .03), (2.08 * math.cos(p), 2.08 * math.sin(p), .03), (2.08 * math.cos(q), 2.08 * math.sin(q), .03)] for p, q in zip(a[:-1], a[1:])], np.zeros((40, 3, 2)), 'flat', tint=(.62, .85, 1.25), em=5., d=.4); [T.box((1.05 * math.cos(q), 1.05 * math.sin(q), .10), (.10, .10, .10), 'gilt', d=.1) if 0 else T.tube([(.35 * math.cos(q), .35 * math.sin(q), .1), (2.1 * math.cos(q), 2.1 * math.sin(q), .1)], .06, 'carved', 6, tint=(2.5, 2.2, 1.9), d=.5) for q in np.arange(8) * math.pi / 4]; T.lathe([(.42, .05), (.40, .18), (0, .24)], 'gilt', 18, tint=GOLD, d=.7)
    for s in (-1, 1): 
        with T.at(s * 3.6, 3.4, 0): T.lathe([(.55, 0), (.5, .1), (.10, .25), (.08, 1.6), (.12, 1.7), (.55, 1.95), (.62, 2.15), (.55, 2.12), (0, 1.9)], 'iron', 16, tint=(2.2, 2, 1.8), d=.8); T.lathe([(.5, 2.06), (0, 2.10)], 'wetrock', 12, tint=(4, 1., .22), em=3., d=.5); T.point((0, 0, 2.7), 260, (1, .64, .35), .4)
    [T.area((s * 3.35, y, .9), (s * 2.0, 4, 3), .6, 1.6, 95., (1, .63, .34)) for s in (-1, 1) for y in (-1., -3., -5.)]; T.area((0, 8.0, 9.6), (0, -2, 2), 3, 3, 420, (.62, .82, 1.2)); T.sky = (.012, .012, .014); T.done(1024, pad=2); T.scene(); T.bake(SPP, 4).save('seat', 'valhalla/'); T.preview(SP + 'vs.png', (.6, -6.5, 3.2), (0, 6, 3.6), 24, 620, 900, 16, -.2)
