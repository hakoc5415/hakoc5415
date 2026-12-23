"""Karl Johans gate: house fronts 16 m wide (front at y = 0 facing -y), the open bus, a lime tree. python karl.py k1|k2|k3|uni|bus|street spp"""
import sys; import classic; from classic import *; from classic import T
W_, SPP = sys.argv[1], int(sys.argv[2]); SP = '/tmp/claude-0/s/331607995696/scratchpad/'; R = np.random.default_rng({'k1': 1, 'k2': 2, 'k3': 3}.get(W_, 5)); L = 16.
def shopfront(x0, x1, h, col, awn):
    w = x1 - x0; cx = (x0 + x1) / 2; T.quad((x0, .5, 0), (x1, .5, 0), (x1, .5, h), (x0, .5, h), 'glass', hint=(0, -1, 0), tint=(1.6, 1.5, 1.3), d=.5); T.quad((x0 + .1, .48, .7), (x1 - .1, .48, .7), (x1 - .1, .48, h - .8), (x0 + .1, .48, h - .8), 'flat', hint=(0, -1, 0), tint=(1.1, .85, .55), em=.55, d=.4)
    for x in (x0 + .09, x1 - .09, cx): T.box((x, .40, h / 2), (.12, .16, h), 'flat', tint=col, faces='xXy', d=.6)
    T.box((cx, .36, .32), (w, .22, .64), 'flat', tint=col, faces='yZ', d=.6); T.box((cx, .30, h - .30), (w, .36, .62), 'flat', tint=col, faces='yz', d=.7)
    for k in range(4): x = x0 + .4 + (w - .8) * (k + .5) / 4; T.box((x, .44, 1.1 + .35 * (k % 2)), (.34, .06, .9 + .5 * (k % 2)), 'fabric', tint=((8, .8, 1), (.8, 1.4, 5), (7, 6.5, 6), (6, 4.2, .8))[int(R.integers(4))], faces='xXyZ', d=.4)
    if awn:
        n = 12
        for i in range(n): a, b = x0 + w * i / n, x0 + w * (i + 1) / n; T.quad((a, .1, h - .55), (b, .1, h - .55), (b, -1.25, h - 1.25), (a, -1.25, h - 1.25), 'canvas', hint=(0, -.3, 1), tint=(awn if i % 2 else (1.05, 1.03, 1.0)), d=.6); T.quad((a, -1.25, h - 1.25), (b, -1.25, h - 1.25), (b, -1.27, h - 1.50), (a, -1.27, h - 1.50), 'canvas', hint=(0, -1, 0), tint=(awn if i % 2 else (1.05, 1.03, 1.0)), d=.5); T.quad((a, .1, h - .57), (b, .1, h - .57), (b, -1.25, h - 1.27), (a, -1.25, h - 1.27), 'canvas', hint=(0, .3, -1), tint=(.8, .75, .7), d=.4)
def front(col, trim, n, floors, awn, shop, mans=False, m='plaster'):
    bw = L / n; w = min(1.35, bw * .46); h0 = 4.3; z = h0; T.box((0, -.02, h0 + .10), (L, .3, .34), 'flat', tint=trim, faces='yzZ', d=.6)
    k = [(-L / 2 + .35, -L / 6 - .25), (-L / 6 + .25, L / 6 - .25), (L / 6 + .25, L / 2 - .35)]; [shopfront(a, b, 3.9, shop, awn) for a, b in k]; [T.box((x, .06, h0 / 2), (.62, .5, h0), 'ashlar', tint=(1.5, 1.42, 1.25), faces='xXy', d=.7) for x in (-L / 2 + .06, -L / 6, L / 6, L / 2 - .06)]; T.box((0, .06, 4.06), (L, .5, .42), 'ashlar', tint=(1.5, 1.42, 1.25), faces='yz', d=.6)
    for f, (fh, wh, hood) in enumerate(floors):
        hs = [(-L / 2 + bw * (i + .5), w, z + .85, wh) for i in range(n)]; wall(-L / 2, L / 2, 0, z, z + fh, hs, m, col, .5)
        for i, (x, _, zz, _) in enumerate(hs): classic.window(x, 0, zz, w, wh, hood=hood if hood < 3 else (2 if i % 2 else 1), group=1)
        if f == 0 and hood == 3: [balcony(x, z + .62, bw * .92) for x in (-L / 2 + bw * (n // 2 + .5),)]
        z += fh; T.sweep([(0, -.1), (.07, -.08), (.09, .04), (.15, .08), (.15, .16), (0, .18)], [(L / 2, 0, z - .06), (-L / 2, 0, z - .06)], 'flat', tint=trim, smooth=False, d=.5) if f < len(floors) - 1 else None
    for x in (-L / 2 + .3, L / 2 - .3): [T.box((x, -.05, q), (.6, .14, .38), 'flat', tint=trim, faces='xXyzZ', d=.5) for q in np.arange(h0 + .5, z - .8, .52)]
    T.sweep([(0, -.5), (.06, -.5), (.08, -.1), (.16, -.05), (.20, .10), (.60, .18), (.64, .36), (.74, .42), (.74, .52), (0, .56)], [(L / 2, 0, z), (-L / 2, 0, z)], 'flat', tint=trim, smooth=False, d=.6); [T.box((x, -.34, z + .02), (.18, .36, .22), 'flat', tint=trim, faces='xXyz', d=.4) for x in np.arange(-L / 2 + .3, L / 2, .62)]
    if mans:
        T.quad((-L / 2, -.35, z + .5), (L / 2, -.35, z + .5), (L / 2, 1.2, z + 3.3), (-L / 2, 1.2, z + 3.3), 'slates', hint=(0, -1, .4), tint=(1.6, 1.7, 1.8), d=.5); T.quad((-L / 2, 1.2, z + 3.3), (L / 2, 1.2, z + 3.3), (L / 2, 6, z + 4.6), (-L / 2, 6, z + 4.6), 'slates', hint=(0, 0, 1), tint=(1.6, 1.7, 1.8), d=.3)
        for i in range(n // 2 + 1): 
            x = -L / 2 + bw * (i * 2 + .5)
            if x > L / 2: continue
            with T.at(x, -.12, z + .7): T.box((0, .7, .95), (1.7, 1.5, 1.9), 'flat', tint=trim, faces='xXyZ', d=.5); T.quad((-.5, -.06, .3), (.5, -.06, .3), (.5, -.06, 1.55), (-.5, -.06, 1.55), 'glass', hint=(0, -1, 0), tint=(6, 7, 9), d=.4); T.box((0, -.07, .92), (.06, .03, 1.25), 'flat', tint=WHITE, d=.3); T.tris([[(-1., -.12, 1.9), (1., -.12, 1.9), (0, -.12, 2.5)]], [[(0, 0), (2, 0), (1, .6)]], 'flat', tint=trim, d=.5); [T.quad((s * 1.05, -.2, 1.88), (0, -.2, 2.56), (0, 1.5, 2.56), (s * 1.05, 1.5, 1.88), 'slates', hint=(0, 0, 1), d=.4) for s in (-1, 1)]
    else: T.box((0, .4, z + .95), (L, .4, .9), 'plaster', tint=col, faces='yZ', d=.4); T.quad((-L / 2, .6, z + 1.3), (L / 2, .6, z + 1.3), (L / 2, 7, z + 3.0), (-L / 2, 7, z + 3.0), 'claytile', hint=(0, 0, 1), d=.3)
    for x in (-L / 2 + 2.2, L / 2 - 3.1): T.box((x, 3.4, z + (4.8 if mans else 2.9)), (1.1, .7, 2.4), 'brickred', d=.4)
def balcony(x, z, w):
    with T.at(x, 0, z): T.box((0, -.55, 0), (w, 1.1, .16), 'flat', tint=WHITE, d=.6); [T.box((s * w * .36, -.35, -.28), (.18, .6, .42), 'flat', tint=WHITE, d=.5) for s in (-1, 1)]; T.box((0, -1.05, .98), (w, .06, .05), 'iron', tint=(1.5, 1.5, 1.5), d=.4); [T.box((q, -1.05, .53), (.028, .028, .90), 'iron', tint=(1.5, 1.5, 1.5), faces='xXyY', d=.2) for q in np.arange(-w / 2 + .05, w / 2, .16)]
def bus():
    """the deck the crew rows on. Origin on the upper floor (z = 0) over the rear axle; y ahead; the street is 3.05 m lower"""
    RED, NAVY, W2 = (1.05, .055, .08), (.05, .09, .24), 1.27; Z = -3.05; Y0, Y1_ = -2.2, 9.6
    T.quad((-W2, Y0, 0), (W2, Y0, 0), (W2, Y1_, 0), (-W2, Y1_, 0), 'rubber', hint=(0, 0, 1), tint=(5, 5, 5.5), d=1.); T.quad((-.22, Y0, .004), (.22, Y0, .004), (.22, Y1_, .004), (-.22, Y1_, .004), 'velvet', hint=(0, 0, 1), tint=(.95, 1.2, .8), d=1.)
    def side(s):
        x = s * W2
        for a, b, m, c in ((Z + .32, -1.72, 'gloss', RED), (-.72, .02, 'gloss', RED), (.02, .16, 'gloss', (1.1, 1.1, 1.1)), (.16, .62, 'gloss', RED)): T.quad((x, Y0, a), (x, Y1_, a), (x, Y1_, b), (x, Y0, b), m, hint=(s, 0, 0), tint=c, d=.9)
        T.quad((x * .985, Y0, -1.72), (x * .985, Y1_, -1.72), (x * .985, Y1_, -.72), (x * .985, Y0, -.72), 'glass', hint=(s, 0, 0), tint=(3, 3.4, 4), d=.6); [T.box((x, y, -1.22), (.05, .10, 1.0), 'gloss', tint=RED, d=.4) for y in np.arange(Y0 + .1, Y1_, 1.45)]; T.quad((x * .97, Y0, 0), (x * .97, Y1_, 0), (x * .97, Y1_, .62), (x * .97, Y0, .62), 'gloss', hint=(-s, 0, 0), tint=(.9, .9, .92), d=1.); T.tube([(x * .985, Y0, .92), (x * .985, Y1_, .92)], .026, 'brushed', 8, tint=(2, 1.8, 1.3), d=.6); [T.box((x * .985, y, .77), (.03, .03, .30), 'brushed', tint=(1.7, 1.7, 1.7), d=.3) for y in np.arange(Y0, Y1_ + .1, 1.45)]; T.box((x, (Y0 + Y1_) / 2, .63), (.09, Y1_ - Y0, .05), 'gloss', tint=(1.1, 1.1, 1.1), d=.8)
        # shields along the side, as on a longship
        for i, y in enumerate(np.arange(Y0 + .7, Y1_, .98)):
            with T.at(x + s * .03, y, .28, ry=s * math.pi / 2): T.lathe([(.38, 0), (.385, .025), (.36, .035)], 'iron', 20, tint=(3, 2.8, 2.4), d=.6); T.lathe([(.36, .030), (.12, .05)], 'flat', 20, tint=(1.05, 1.03, .98) if i % 2 else (1.05, .07, .09), d=.7); T.lathe([(.12, .05), (.10, .10), (0, .13)], 'gilt', 14, tint=(2.2, 2, 1.5), d=.6)
        for y in (0.2, 7.2):
            with T.at(s * (W2 - .16), y, Z + .5, ry=s * math.pi / 2): T.lathe([(.50, -.12), (.52, 0), (.50, .14), (.33, .15), (.30, .10), (0, .12)], 'rubber', 24, tint=(1.5, 1.5, 1.5), d=.5); T.lathe([(.30, .115), (.12, .16), (0, .17)], 'brushed', 16, tint=(1.4, 1.4, 1.4), d=.4)
    side(-1); side(1)
    for y, s in ((Y0, -1), (Y1_, 1)): T.quad((-W2, y, Z + .32), (W2, y, Z + .32), (W2, y, .62), (-W2, y, .62), 'gloss', hint=(0, s, 0), tint=RED, d=.7); T.quad((-W2, y - s * .03, 0), (W2, y - s * .03, 0), (W2, y - s * .03, .62), (-W2, y - s * .03, .62), 'gloss', hint=(0, -s, 0), tint=(.9, .9, .92), d=.8); T.tube([(-W2, y, .92), (W2, y, .92)], .026, 'brushed', 8, tint=(2, 1.8, 1.3), d=.5)
    # benches: two by two with an aisle
    for i in range(6):
        y = 1.55 + i * 1.32
        for s in (-1, 1): T.box((s * .74, y, .42), (.86, .42, .08), 'leather', tint=(2.4, .5, 1.), d=1.); T.box((s * .74, y + .22, .66), (.86, .07, .46), 'leather', tint=(2.4, .5, 1.), d=1.); T.box((s * .74, y, .20), (.08, .30, .38), 'brushed', tint=(1.4, 1.4, 1.4), d=.5)
if W_ == 'k1': front((1.75, 1.42, .82), WHITE, 5, [(4.2, 2.5, 3), (3.7, 2.2, 1), (3.3, 1.8, 0)], (.95, .05, .07), (.05, .10, .08), True)
elif W_ == 'k2': front((1.45, 1.52, 1.60), WHITE, 6, [(4.0, 2.4, 2), (3.8, 2.3, 1), (3.5, 2.0, 1), (3.0, 1.6, 0)], None, (.10, .06, .04))
elif W_ == 'k3': front((1.62, .92, .66), (1.2, 1.14, 1.0), 5, [(4.3, 2.6, 3), (3.9, 2.3, 2), (3.4, 1.9, 0)], (.05, .12, .30), (.06, .05, .05), True)
elif W_ == 'uni':
    x = [-6.2, -3.72, -1.24, 1.24, 3.72, 6.2]; wall(-L / 2, L / 2, 0, 0, 13.6, [(q, 1.5, z, h) for z, h in ((2.2, 3.4), (8.2, 2.6)) for q in (0,)][:0], 'plaster', (1.7, 1.58, 1.25), .5); [classic.window((x[i] + x[i + 1]) / 2, -.02, z, 1.4, h, hood=hd, group=1) for i in range(5) for z, h, hd in ((2.2, 3.4, 1), (8.0, 2.6, 0))]; [T.box((0, -1.6 - i * .4, .9 - i * .3 - .15), (L - .4, 3.2, .3), 'pavement', tint=(1.5, 1.45, 1.35), faces='xXyZ', d=.6) for i in range(3)]; [classic.column(q, -2.3, .9, 10.6, .52) for q in x]; T.box((0, -1.4, 12.1), (L - .6, 2.9, 1.2), 'flat', tint=WHITE, faces='xXyz', d=.6); T.sweep([(0, -.05), (.12, 0), (.16, .12), (.50, .20), (.56, .40), (0, .44)], [(L / 2 - .3, -2.85, 12.7), (-L / 2 + .3, -2.85, 12.7)], 'flat', tint=WHITE, smooth=False, d=.5); q = L / 2 - .3; T.tris([[(-q, -2.7, 13.1), (q, -2.7, 13.1), (0, -2.7, 16.2)]], [[(-q, 0), (q, 0), (0, 3)]], 'plaster', tint=(1.7, 1.58, 1.25), d=.5); [T.quad((s * (q + .3), -3.4, 13.1), (0, -3.4, 16.6), (0, 2, 16.6), (s * (q + .3), 2, 13.1), 'verdigris', hint=(0, 0, 1), tint=(1.2, 1.1, 1.1), d=.4) for s in (-1, 1)]
elif W_ == 'bus': bus()
elif W_ == 'street':   # 32 m of street: asphalt in the middle, kerbs, broad granite pavements, tram rails, drains
    G = 32.; T.quad((-4.4, 0, 0), (4.4, 0, 0), (4.4, G, 0), (-4.4, G, 0), 'cobble', hint=(0, 0, 1), tint=(.85, .88, .95), d=.5)
    for s in (-1, 1): T.box((s * 4.5, G / 2, .06), (.24, G, .14), 'conc', tint=(1.1, 1.1, 1.1), faces='xXZ', d=.6); T.quad((s * 4.62, 0, .13), (s * 12.2, 0, .13), (s * 12.2, G, .13), (s * 4.62, G, .13), 'flag', hint=(0, 0, 1), tint=(1.6, 1.55, 1.5), d=.5); T.quad((s * 3.55, 0, .004), (s * 4.38, 0, .004), (s * 4.38, G, .004), (s * 3.55, G, .004), 'asphalt', hint=(0, 0, 1), tint=(2.2, 2.2, 2.3), d=.4)
T.sky = (.75, .95, 1.3); T.sun((-.52, -.55, .65) if W_ != 'street' else (.4, -.5, .75), 6.2, (1, .92, .78), .6)
T.done(1024 if W_[0] in 'ku' else 512, pad=2); keep = T.Ee.copy(); T.Ee = keep * (W_ in ('bus',)); T.scene()
if W_[0] in 'ku':
    for y in (-1, 1): q = bpy.data.objects.new('t', T.o.data); q.location = (y * L, 0, 0); bpy.context.scene.collection.objects.link(q)
    bpy.ops.mesh.primitive_plane_add(size=120, location=(0, -55, 0)); m = bpy.data.materials.new('w'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.32, .29, .26, 1); bpy.context.object.data.materials.append(m)
if W_ == 'street':
    for y in (-1, 1): q = bpy.data.objects.new('t', T.o.data); q.location = (0, y * 32, 0); bpy.context.scene.collection.objects.link(q)
T.bake(SPP, 4); T.Ee = keep * .35 if W_ != 'bus' else keep; T.save(W_, 'parade/'); T.preview(SP + f'k_{W_}.png', *(((3, -20, 5), (0, 0, 8.5), 24) if W_[0] in 'ku' else ((3.4, -7, 3.4), (0, 4, -.2), 26) if W_ == 'bus' else ((0, -3, 3), (0, 14, 0), 24)), 640, 640, 14, -1.1)
