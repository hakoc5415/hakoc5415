"""A New York mall: gallery bays (9 m along y, 6 m high), giant escalators, a glass roof. In a bay x runs from the edge (0) into the shop."""
import sys; from lm import *
W_ = sys.argv[1]; SPP = int(sys.argv[2]); L, H = 9., 6.; WHITE, WARM, BRASS, BLACK = (1.05, 1.03, .99), (1.1, 1.0, .86), (2.6, 2.3, 1.5), (.05, .05, .055); R = np.random.default_rng({'a': 3, 'b': 7, 'c': 11, 'd': 19}.get(W_[-1], 1)); T = Set()
PAL = [(.85, .06, .07), (.04, .10, .34), (1.05, 1.02, .95), (.95, .62, .10), (.10, .36, .22), (.95, .42, .30), (.30, .55, .70), (.62, .48, .34), (.75, .20, .42)]
def lamp(x, y, z, r=.11, e=9., ring=True): T.lathe([(0, z), (r, z)][::-1], 'flat', 12, tint=(1.3, 1.1, .85), em=e, d=.4) if 0 else None; a = np.linspace(0, 2 * math.pi, 13); P = [[(x, y, z), (x + r * math.cos(a[i + 1]), y + r * math.sin(a[i + 1]), z), (x + r * math.cos(a[i]), y + r * math.sin(a[i]), z)] for i in range(12)]; T.tris(P, np.array(P)[..., :2], 'flat', tint=(1.25, 1.08, .82), em=e, d=.3)
def pendant(x, y, z, top, c, r=.20):
    with T.at(x, y, z): T.lathe([(r, 0), (r * .96, .02), (r * .55, .22), (.05, .30), (.03, .34)], 'gloss', 14, tint=c, d=.5); T.lathe([(r * .92, .03), (.05, .27)], 'flat', 14, tint=(1.2, 1, .7), em=2.5, d=.3); T.lathe([(0, .02), (.07, .05), (.06, .14)], 'flat', 8, tint=(1.3, 1.1, .8), em=14, d=.2); T.box((0, 0, (top - z) / 2 + .3), (.012, .012, top - z - .3), 'rubber', d=.2)
def mannequin(x, y, rz, shirt, legs):
    with T.at(x, y, 0, rz=rz):
        T.lathe([(.22, 0), (.22, .02), (.03, .03), (.025, .12)], 'brushed', 14, tint=(1.5, 1.5, 1.5), d=.4)
        for s in (-1, 1): T.tube([(s * .10, 0, .10), (s * .11, .02, .50), (s * .09, 0, .92)], [.05, .065, .10], 'fabric', 8, tint=legs, d=.6); T.tube([(s * .19, 0, 1.42), (s * .27, .01, 1.12), (s * .25, .10, .88)], [.062, .05, .035], 'fabric', 7, tint=shirt, d=.6)
        T.tube([(0, 0, .86), (0, 0, 1.05), (0, .02, 1.28), (0, 0, 1.44), (0, 0, 1.50)], [.155, .135, .175, .15, .055], 'fabric', 10, squash=.72, tint=shirt, d=.7); T.tube([(0, 0, 1.49), (0, .01, 1.56), (0, .02, 1.68), (0, .02, 1.77), (0, .02, 1.80)], [.045, .06, .088, .06, .005], 'gloss', 9, tint=(1.0, .96, .90), d=.6)
def shelf(x, y, z0, w, h, rows, fill, rz=0, dep=.38, frame='greyoak'):
    with T.at(x, y, z0, rz=rz):
        for s in (-1, 1): T.box((s * w / 2, 0, h / 2), (.04, dep, h), frame, d=.8)
        T.box((0, dep / 2 - .01, h / 2), (w, .02, h), frame, tint=(.8, .8, .8), faces='y', d=.7)
        for i in range(rows + 1): T.box((0, 0, .02 + i * (h - .04) / rows), (w - .04, dep, .035), frame, faces='yZz', d=.8)
        gap = (h - .04) / rows
        for i in range(rows): fill(w - .12, gap - .07, .04 + i * gap, dep)
def folded(w, g, z, dep):
    x = -w / 2; 
    while x < w / 2 - .25:
        c = np.array(PAL[R.integers(len(PAL))]); n = R.integers(2, 5)
        for j in range(n): T.box((x + .16, -.02 + R.uniform(-.02, .02), z + .035 + j * .058), (.30, .28, .05), 'fabric', tint=c * 3.2 * R.uniform(.8, 1.1), faces='xXyZ', d=.5)
        x += .36
def boxes(w, g, z, dep):
    x = -w / 2
    while x < w / 2 - .12: b = R.uniform(.12, .30); h = R.uniform(.45, .95) * g; T.box((x + b / 2, -.03, z + h / 2), (b - .015, .24, h), 'gloss', tint=np.array(PAL[R.integers(len(PAL))]) * 1.2, faces='xXyZ', d=.55); x += b + .01
def books(w, g, z, dep):
    x = -w / 2
    while x < w / 2 - .05: b = R.uniform(.03, .07); h = R.uniform(.6, .92) * g; T.box((x + b / 2, -.05, z + h / 2), (b - .004, .2, h), 'linen', tint=np.array(PAL[R.integers(len(PAL))]) * 1.8, faces='yZ', d=.45); x += b
def shoes(w, g, z, dep):
    x = -w / 2 + .1
    while x < w / 2 - .12:
        c = np.array(PAL[R.integers(len(PAL))]); T.box((x + .05, -.05, z + .02), (.10, .29, .035), 'plastic', tint=(2.4, 2.4, 2.4), faces='xXyZ', d=.5); T.box((x + .05, .03, z + .075), (.085, .14, .08), 'fabric', tint=c * 5, faces='xXyZ', d=.5); T.box((x + .05, -.12, z + .055), (.085, .13, .045), 'fabric', tint=c * 5, faces='xXyZ', d=.5); x += .24
def rack(x, y, rz, n=16):
    with T.at(x, y, 0, rz=rz):
        for s in (-1, 1): T.tube([(s * .7, -.25, .03), (s * .7, 0, .05), (s * .7, .25, .03)], .018, 'brushed', 6, tint=(1.6, 1.6, 1.6), d=.3); T.tube([(s * .7, 0, .05), (s * .7, 0, 1.42)], .016, 'brushed', 6, tint=(1.6, 1.6, 1.6), d=.3)
        T.tube([(-.72, 0, 1.42), (.72, 0, 1.42)], .016, 'brushed', 6, tint=(1.6, 1.6, 1.6), d=.3); c = np.array(PAL[R.integers(len(PAL))])
        for i in range(n):
            u = -.62 + 1.24 * i / (n - 1)
            if R.random() < .3: c = np.array(PAL[R.integers(len(PAL))])
            a = R.uniform(-.05, .05); T.mesh([(u - .02, -.05, 1.36), (u + .02, .05, 1.36), (u + a, .23, 1.24), (u - a, -.23, 1.24), (u + a, .20, .62), (u - a, -.20, .60)], [(3, 0, 1), (3, 1, 2), (3, 2, 4), (3, 4, 5), (1, 0, 3), (2, 1, 3), (4, 2, 3), (5, 4, 3)], 'fabric', tint=c * 4 * R.uniform(.8, 1.1), d=.6)
def table(x, y, r=.38, c=WHITE):
    with T.at(x, y, 0): T.lathe([(.24, 0), (.24, .015), (.03, .03), (.028, .70)], 'iron', 12, tint=(2, 2, 2), d=.4); T.lathe([(r, .70), (r, .735), (0, .736)], 'marble', 18, tint=c, d=.8)
def chair(x, y, rz, c):
    with T.at(x, y, 0, rz=rz): [T.tube([(sx * .19, sy * .19, 0), (sx * .16, sy * .16, .45)], .013, 'iron', 5, tint=(2, 2, 2), d=.3) for sx in (-1, 1) for sy in (-1, 1)]; T.box((0, 0, .455), (.40, .40, .03), 'gloss', tint=c, d=.6); T.box((0, .19, .68), (.38, .025, .30), 'gloss', tint=c, d=.6)
def bay(kind):
    # floor and slab; polished, with a dark border at the edge
    y0, y1 = -L / 2, L / 2; T.quad((.12, y0, 0), (.75, y0, 0), (.75, y1, 0), (.12, y1, 0), 'marbletile', hint=(0, 0, 1), tint=(.42, .40, .40), d=1.); T.quad((.75, y0, 0), (5.2, y0, 0), (5.2, y1, 0), (.75, y1, 0), 'marbletile', hint=(0, 0, 1), tint=(1.75, 1.72, 1.65), d=1.)
    pr = [(-.03, -.62), (-.03, -.50), (.02, -.48), (.02, -.10), (-.05, -.07), (-.05, 0), (.13, .02)]; [T.quad((a[0], y0, a[1]), (a[0], y1, a[1]), (b[0], y1, b[1]), (b[0], y0, b[1]), 'gloss' if i != 3 else 'brushed', hint=(-1, 0, .2), tint=WHITE if i != 3 else BRASS, d=1.) for i, (a, b) in enumerate(zip(pr[:-1], pr[1:]))]
    T.quad((-.03, y0, -.62), (-.03, y1, -.62), (.16, y1, -.62), (.16, y0, -.62), 'flat', hint=(0, 0, -1), tint=(1.25, 1.1, .85), em=5.5, d=.4)      # a line of light under the edge
    T.quad((.16, y0, -.60), (.16, y1, -.60), (5.2, y1, -.60), (5.2, y0, -.60), 'ceiling', hint=(0, 0, -1), tint=(1.05, 1.03, 1.0), d=1.); [lamp(x, y, -.605, .10, 15.) for x in (1.5, 3.3) for y in (-3, 0, 3)]
    # balustrade: only the solid parts; the glass itself is added in the game
    T.tube([(.06, y0, 1.08), (.06, y1, 1.08)], .032, 'brushed', 8, tint=BRASS, d=.8); [T.box((.06, y, .53), (.018, .05, 1.06), 'brushed', tint=(1.7, 1.7, 1.7), d=.5) for y in np.arange(y0 + .75, y1, 1.5)]
    # pillar on the edge line of the shops
    with T.at(4.75, y0 + .0, 0): T.box((0, 0, 2.7), (.5, .9, 5.4), 'marble', tint=(1.5, 1.45, 1.35), faces='xyY', d=.9); T.box((-.26, 0, .08), (.04, .94, .16), 'brushed', tint=BRASS, d=.6); T.box((-.262, 0, 2.7), (.02, .06, 5.2), 'flat', tint=(1.2, 1, .75), em=3.2, d=.3)
    # shop front: frame, sign band, reveal
    c = {'a': (.05, .05, .055), 'b': (.90, .10, .09), 'c': (.10, .20, .16), 'd': (.06, .12, .32)}[kind]; T.box((5.1, 0, 4.42), (.30, L - .9, 1.9), 'gloss', tint=c, faces='xz', d=1.); [T.box((5.1, s * (L / 2 - .62), 1.75), (.26, .34, 3.5), 'gloss', tint=c, d=.8) for s in (-1, 1)]; T.box((4.93, 0, 3.52), (.03, L - 1.5, .05), 'brushed', tint=BRASS, d=.4)
    # the shop inside
    x0, x1 = 5.2, 9.6; wall = {'a': ('plaster', (1.5, 1.48, 1.42)), 'b': ('flat', (1.10, .95, .62)), 'c': ('brickw', (1.5, 1.45, 1.4)), 'd': ('concslab', (1.3, 1.3, 1.35))}[kind]; fl = {'a': ('herring', (1.4, 1.3, 1.2)), 'b': ('flat', (.95, .95, .92)), 'c': ('floorwood', (1.2, 1.1, 1.)), 'd': ('conc', (.75, .77, .8))}[kind]
    T.quad((x0, y0 + .4, .005), (x1, y0 + .4, .005), (x1, y1 - .4, .005), (x0, y1 - .4, .005), fl[0], hint=(0, 0, 1), tint=fl[1], d=.9); T.quad((x1, y0 + .4, 0), (x1, y1 - .4, 0), (x1, y1 - .4, 3.7), (x1, y0 + .4, 3.7), wall[0], hint=(-1, 0, 0), tint=wall[1], d=.8); [T.quad((x0, s * (y1 - .4), 0), (x1, s * (y1 - .4), 0), (x1, s * (y1 - .4), 3.7), (x0, s * (y1 - .4), 3.7), wall[0], hint=(0, -s, 0), tint=wall[1], d=.8) for s in (-1, 1)]; T.quad((x0, y0 + .4, 3.7), (x1, y0 + .4, 3.7), (x1, y1 - .4, 3.7), (x0, y1 - .4, 3.7), 'ceiling', hint=(0, 0, -1), tint=(.9, .9, .9), d=.6)
    for x in (6.2, 7.6, 8.9):
        for y in (-3, -1, 1, 3): lamp(x, y, 3.69, .09, 55.)
    r90 = -math.pi / 2; q = lambda y, w, rows, fill, h=2.6, fr='greyoak': shelf(9.36, y, 0, w, h, rows, fill, rz=r90, frame=fr)
    if kind == 'a':
        [q(y, 1.9, 6, folded) for y in (-3.0, 3.0)]; [mannequin(5.75, y, math.pi / 2 + a, PAL[i], (.12, .12, .16)) for y, a, i in ((-2.9, .3, 0), (-2.2, -.1, 2), (2.6, .1, 1), (3.2, -.3, 0))]; [rack(x, y, z) for x, y, z in ((7.4, -1.6, 1.5), (7.4, 1.4, 1.6), (8.6, 0, 0))]
        T.box((9.55, 0, 1.75), (.05, 1.9, 1.5), 'flat', tint=(.85, .06, .07), faces='x', d=.5)
    elif kind == 'b':
        [q(y, 2.3, 5, boxes, 2.9, 'plastic') for y in (-2.7, 0, 2.7)]; [shelf(7.2, y, 0, 2.2, 1.5, 3, boxes, rz=r90 + math.pi * (y < 0), frame='plastic') for y in (-2.1, 2.1)]
        for i in range(9): a = PAL[i]; y = -3.4 + i * .85; T.lathe([(0, .0), (.10, .03), (.165, .16), (.12, .29), (0, .34)][::1], 'gloss', 12, tint=np.array(a) * 1.3, d=.4) if 0 else None; ball(5.8 + .25 * (i % 2), y, .22 + (.40 if i % 3 == 0 else 0), .20, a)
    elif kind == 'c':
        q(-2.6, 2.4, 7, books, 2.9, 'walnut'); q(2.9, 2.0, 7, books, 2.9, 'walnut'); T.box((8.3, .2, .55), (.7, 2.6, 1.1), 'walnut', tint=(1.3, 1.2, 1.1), d=.9); T.box((8.3, .2, 1.12), (.8, 2.7, .05), 'marble', tint=(1.5, 1.5, 1.5), d=1.); [pendant(8.2, y, 2.35, 3.7, BLACK) for y in (-.6, .2, 1.)]; [pendant(6.4, y, 2.25, 3.7, (.90, .10, .09), .24) for y in (-2.6, 0, 2.6)]
        for y in (-2.6, 0, 2.6): table(6.4, y); [chair(6.4 + .55 * math.cos(a), y + .55 * math.sin(a), a - math.pi / 2, (.55, .30, .16)) for a in (.4, 2.4, 4.4)]
        T.box((8.35, 1.05, 1.38), (.5, .6, .45), 'brushed', tint=(1.6, 1.6, 1.7), d=.7)
    else:
        [q(y, 2.4, 7, shoes, 3.0, 'plastic') for y in (-2.8, 0, 2.8)]; [mannequin(5.8, y, math.pi / 2 + a, PAL[i], PAL[j]) for y, a, i, j in ((-2.6, .2, 0, 1), (-1.9, -.2, 0, 1), (2.7, 0, 2, 0))]; T.box((7.3, 0, .22), (.5, 4.2, .44), 'leather', tint=(5, 4.5, 4), d=.8)
        for i in range(5): ball(5.75, .3 + i * .36, .17, .15, (1.2, 1.2, 1.2))
    [T.area((5.4, y, 3.4), (7.5, y, 1.0), 1.6, .3, 85., (1, .87, .70)) for y in (-2.2, 2.2)]
def ball(x, y, z, r, c):
    a = np.linspace(-math.pi / 2, math.pi / 2, 9)
    with T.at(x, y, z): T.lathe([(r * math.cos(q), r * math.sin(q)) for q in a], 'gloss', 14, tint=np.array(c) * 1.2, d=.5)
RUN, RISE, LANE = .40, .2309, 1.92
def steps(n=8):
    """n steps of three escalators; step edge at y = i * RUN climbing towards +y"""
    for l in (-1, 0, 1):
        x = l * LANE
        for i in range(n):
            y, z = i * RUN, i * RISE; T.box((x, y + RUN / 2, z - .012), (1.36, RUN - .008, .024), 'brushed', along='y', tint=(.95, .98, 1.05), faces='Zy', d=1.4)
            for j in range(17): u = x - .64 + j * .08; T.box((u, y + RUN / 2, z + .004), (.034, RUN - .03, .012), 'brushed', along='y', tint=(1.45, 1.5, 1.55), faces='Zy', d=.9)
            a = np.linspace(0, 1, 5); P = [[(x + s * .68, y + .035 * math.sin(k * math.pi), z - k * RISE) for s in (1, -1)] for k in a]; T.grid(P, [[(s, k * .25) for s in (0, 1.36)] for k in a], 'brushed', hint=(0, -1, 0), tint=(.55, .57, .60), d=1.2)
            T.quad((x - .68, y + .006, z + .012), (x + .68, y + .006, z + .012), (x + .68, y + .035, z + .012), (x - .68, y + .035, z + .012), 'flat', hint=(0, 0, 1), tint=(1.2, .82, .06), d=.7)
            for s in (-1, 1): T.quad((x + s * .665, y, z + .013), (x + s * .665, y + RUN, z + .013), (x + s * .62, y + RUN, z + .013), (x + s * .62, y, z + .013), 'flat', hint=(0, 0, 1), tint=(1.2, .82, .06), d=.7)
def rails(n=20):
    """skirts, decks, handrails of three escalators over n steps, sloping"""
    y1, z1 = n * RUN, n * RISE; k = math.atan2(RISE, RUN)
    for l in (-1, 0, 1):
        for s in (-1, 1):
            x = l * LANE; e = x + s * .70; o = s
            def strip(a, b, m, hint, **q): T.quad((x + s * a[0], 0, a[1]), (x + s * a[0], y1, a[1] + z1), (x + s * b[0], y1, b[1] + z1), (x + s * b[0], 0, b[1]), m, hint=hint, **q)
            strip((.70, -.25), (.70, .16), 'brushed', (-s, 0, 0), tint=(1.35, 1.38, 1.42), d=1.); strip((.70, .16), (.735, .20), 'flat', (-s, 0, 1), tint=(1.2, 1.12, 1.0), em=6., d=.4); strip((.735, .20), (.96, .22), 'gloss', (0, 0, 1), tint=(.10, .10, .11), d=1.)
            T.tube([(x + s * .80, 0, 1.02), (x + s * .80, y1, 1.02 + z1)], .042, 'rubber', 10, tint=(1.6, 1.4, 1.4), d=.9); strip((.775, .98), (.825, .98), 'brushed', (0, 0, -1), tint=(1.5, 1.5, 1.5), d=.5)
    for s in (-1, 1):   # the outside cladding and the underside
        x = s * (LANE + .96); T.quad((x, 0, .22), (x, y1, .22 + z1), (x, y1, -1.05 + z1), (x, 0, -1.05), 'gloss', hint=(s, 0, 0), tint=(1.0, .06, .07), d=1.); T.quad((x + s * .01, 0, -.30), (x + s * .01, y1, -.30 + z1), (x + s * .01, y1, -.36 + z1), (x + s * .01, 0, -.36), 'flat', hint=(s, 0, 0), tint=(1.2, 1.1, .95), em=5., d=.3)
    a = LANE + .96; T.quad((-a, 0, -1.05), (a, 0, -1.05), (a, y1, -1.05 + z1), (-a, y1, -1.05 + z1), 'ceiling', hint=(0, 0, -1), tint=(.9, .9, .9), d=.5)
def landing():
    """the roof terrace where the escalators end: x across, y ahead, floor at 0"""
    T.quad((-14, 0, 0), (14, 0, 0), (14, 30, 0), (-14, 30, 0), 'pavement', hint=(0, 0, 1), tint=(1.35, 1.3, 1.22), d=.8); T.box((0, .30, .012), (2 * (LANE + .96), .6, .02), 'diamond', tint=(1.6, 1.6, 1.6), faces='Zy', d=1.)
    T.quad((-14, 0, -.7), (14, 0, -.7), (14, 30, -.7), (-14, 30, -.7), 'ceiling', hint=(0, 0, -1), tint=(1.0, .98, .95), d=.4); T.quad((-14, 0, -.7), (14, 0, -.7), (14, 0, 0), (-14, 0, 0), 'gloss', hint=(0, -1, 0), tint=WHITE, d=.6); T.quad((-14, -.01, -.66), (14, -.01, -.66), (14, -.01, -.58), (-14, -.01, -.58), 'flat', hint=(0, -1, 0), tint=(1.2, 1.1, .95), em=6, d=.3)
    for s in (-1, 1):
        for y in np.arange(3, 30, 4.5): T.box((s * 6.6, y, .32), (1.0, 2.6, .64), 'concslab', tint=(.8, .78, .75), d=.8); T.box((s * 6.6, y, .60), (.9, 2.5, .1), 'moss', tint=(1, 1, 1), faces='Z', d=.6); [T.mesh(*hedge(s * 6.6, y + d_, .62, .52), 'moss', tint=(1.5, 2.2, 1.0), smooth=True, d=.8) for d_ in (-.85, 0, .85)]
        for y in np.arange(1.5, 30, 1.5): T.box((s * 13.8, y, .55), (.04, .06, 1.1), 'brushed', tint=(1.5, 1.5, 1.5), d=.3)
        T.tube([(s * 13.8, 0, 1.12), (s * 13.8, 30, 1.12), (0, 30, 1.12)], .035, 'brushed', 6, tint=BRASS, d=.4)
def hedge(x, y, z, r):
    import bmesh; from mathutils import noise as ns; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r); V = np.array([np.array(v.co) * (1 + .28 * ns.noise(Vector(v.co) * 4 + Vector((x, y, 0)))) + [x, y, z + r * .3] for v in bm.verts]); F = np.array([[v.index for v in f.verts] for f in bm.faces]); return V, F
def roof():
    """9 m of the glass roof over the hall: ribs and rafters; the glass is sky"""
    a = np.linspace(0, math.pi, 25); arc = [(9.6 * math.cos(q), 0, 5.2 * math.sin(q)) for q in a]
    for y, r in ((-4.5, .16), (0, .10)): T.tube([(x, y, z) for x, _, z in arc], r, 'gloss', 8, tint=WHITE, d=.8)
    for i in range(1, 24, 2): x, _, z = arc[i]; T.box((x, 0, z), (.07, 9, .10), 'gloss', tint=WHITE, d=.6)
    for s in (-1, 1): T.box((s * 9.7, 0, -.45), (.5, 9, .9), 'gloss', tint=WHITE, d=.8); T.quad((s * 9.44, -4.5, -.1), (s * 9.44, 4.5, -.1), (s * 9.44, 4.5, -.25), (s * 9.44, -4.5, -.25), 'flat', hint=(-s, 0, 0), tint=(1.2, 1.1, .95), em=5, d=.3)
def twins(d):   # the same thing next door, so the light runs on
    for y in d: q = bpy.data.objects.new('t', T.o.data); q.location = y; bpy.context.scene.collection.objects.link(q)
SKY = (.95, 1.02, 1.15); SP = '/tmp/claude-0/s/331607995696/scratchpad/'
if W_.startswith('bay'): bay(W_[-1]); T.sky = SKY; T.done(768, pad=2); T.scene(); twins([(0, L, 0), (0, -L, 0), (0, 0, H), (0, 0, -H)]); T.bake(SPP, 5).save('mall_' + W_[-1], 'mall/'); T.preview(f'{SP}m_{W_[-1]}.png', (-5, -4.5, 2.4), (5, 1, 1.8), 24, 640, 480, 16, -.6)
elif W_ == 'steps': steps(); T.sky = SKY; T.done(512, pad=2); T.scene(); twins([(0, 8 * RUN * k, 8 * RISE * k) for k in (-1, 1)]); T.bake(SPP, 4).save('steps', 'mall/'); T.preview(SP + 'm_steps.png', (1.2, -2.5, 2), (0, 2, .7), 28, 640, 480, 16, -.6)
elif W_ == 'rails': rails(); T.sky = SKY; T.done(512, pad=2); T.scene(); twins([(0, 20 * RUN * k, 20 * RISE * k) for k in (-1, 1)]); T.bake(SPP, 4).save('rails', 'mall/'); T.preview(SP + 'm_rails.png', (3.6, -3.5, 2.2), (0, 3, 1.4), 26, 640, 480, 16, -.6)
elif W_ == 'landing': landing(); T.sky = SKY; T.sun((.5, .6, .5), 9, (1, .8, .55), 1.); T.done(768, pad=2); T.scene(); T.bake(SPP, 4).save('landing', 'mall/'); T.preview(SP + 'm_landing.png', (0, -4, 3), (0, 10, 1), 24, 640, 480, 16, -.6)
elif W_ == 'roof': roof(); T.sky = (1.2, 1.35, 1.6); T.done(512, pad=2); T.scene(); twins([(0, L, 0), (0, -L, 0)]); T.bake(SPP, 4).save('roof', 'mall/'); T.preview(SP + 'm_roof.png', (0, -14, -5), (0, 0, 2), 24, 640, 480, 16, -.6)
