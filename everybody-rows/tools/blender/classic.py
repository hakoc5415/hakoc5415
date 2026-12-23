"""windows, walls, columns and mouldings of the nineteenth century, shared by the palace and the street"""
from lm import *
T = Set(); CREAM, WHITE, STONE = (1.62, 1.36, .84), (1.10, 1.08, 1.02), (1.35, 1.28, 1.12); g_ = [2]; MODE = 'day'
def cornice(x0, x1, y, z, prof, m='flat', tint=WHITE, d=.7, ends=True): 
    path = [(x1, y, z), (x0, y, z)]; T.sweep(prof, path, m, tint=tint, smooth=False, d=d)
def window(x, y, z, w, h, arch=False, hood=0, group=None, door=False):
    """a tall window set into the wall, with its own light behind it"""
    if group is None: group = g_[0]; g_[0] += 1
    r = .28; fw = .09
    with T.at(x, y, z):
        T.group = group; T.quad((-w / 2, r, 0), (w / 2, r, 0), (w / 2, r, h), (-w / 2, r, h), 'linen', hint=(0, -1, 0), tint=(3.2, 1.75, .74), em=2.1, d=.25)
        # curtains, darker at the sides
        for s in (-1, 1): T.quad((s * w * .5, r - .03, 0), (s * w * .33, r - .03, 0), (s * w * .24, r - .03, h), (s * w * .5, r - .03, h), 'velvet', hint=(0, -1, 0), tint=(1.6, 7, 3), em=.8, d=.25)
        T.group = 0
        for s in (-1, 1): T.quad((s * w / 2, 0, 0), (s * w / 2, r, 0), (s * w / 2, r, h), (s * w / 2, 0, h), 'flat', hint=(-s, 0, 0), tint=WHITE, d=.6); T.box((s * (w / 2 - fw / 2), r - .06, h / 2), (fw, .06, h), 'flat', tint=WHITE, faces='xXy', d=.5); T.box((s * (w / 2 + .14), -.03, h / 2), (.28, .08, h + .02), 'flat', tint=WHITE, faces='xXy', d=.6)
        T.quad((-w / 2, 0, h), (w / 2, 0, h), (w / 2, r, h), (-w / 2, r, h), 'flat', hint=(0, 0, -1), tint=WHITE, d=.5); T.quad((-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, r, 0), (-w / 2, r, 0), 'flat', hint=(0, 0, 1), tint=WHITE, d=.5)
        T.box((0, r - .06, h / 2), (.07, .06, h), 'flat', tint=WHITE, faces='xXy', d=.5); n = 3 if h > 2.6 else 2; [T.box((0, r - .05, h * k / (n + 1)), (w, .045, .05), 'flat', tint=WHITE, faces='yzZ', d=.5) for k in range(1, n + 1)]; T.box((0, r - .055, h * .72), (w, .06, .10), 'flat', tint=WHITE, faces='yzZ', d=.5)
        T.box((0, -.05, h + .16), (w + .56, .12, .30), 'flat', tint=WHITE, faces='xXyzZ', d=.6)
        if hood: T.sweep([(0, 0), (.10, .03), (.14, .12), (.30, .16), (.32, .24), (0, .26)], [(w / 2 + .5, 0, h + .32), (-w / 2 - .5, 0, h + .32)], 'flat', tint=WHITE, smooth=False, d=.6)
        if hood == 2: T.tris([[(-w / 2 - .5, -.28, h + .58), (w / 2 + .5, -.28, h + .58), (0, -.28, h + 1.02)]], [[(0, 0), (w, 0), (w / 2, .4)]], 'flat', tint=WHITE, d=.6); [T.quad((s * (w / 2 + .62), -.36, h + .56), (0, -.36, h + 1.10), (0, 0, h + 1.10), (s * (w / 2 + .62), 0, h + .56), 'slates', hint=(0, 0, 1), d=.5) for s in (-1, 1)]
        if not door: T.box((0, -.09, -.09), (w + .7, .26, .16), 'flat', tint=WHITE, d=.6)
def wall(x0, x1, y, z0, z1, holes, m, tint, d=.55):
    """a wall with rectangular openings [(x, w, z, h)] in a row"""
    xs = x0
    for (x, w, z, h) in sorted(holes):
        if x - w / 2 > xs: T.quad((xs, y, z0), (x - w / 2, y, z0), (x - w / 2, y, z1), (xs, y, z1), m, uv=[(xs, z0), (x - w / 2, z0), (x - w / 2, z1), (xs, z1)], hint=(0, -1, 0), tint=tint, d=d)
        for a, b in ((z0, z), (z + h, z1)):
            if b - a > .01: T.quad((x - w / 2, y, a), (x + w / 2, y, a), (x + w / 2, y, b), (x - w / 2, y, b), m, uv=[(x - w / 2, a), (x + w / 2, a), (x + w / 2, b), (x - w / 2, b)], hint=(0, -1, 0), tint=tint, d=d)
        xs = x + w / 2
    if xs < x1: T.quad((xs, y, z0), (x1, y, z0), (x1, y, z1), (xs, y, z1), m, uv=[(xs, z0), (x1, z0), (x1, z1), (xs, z1)], hint=(0, -1, 0), tint=tint, d=d)
def column(x, y, z, h, r=.46):
    with T.at(x, y, z):
        T.box((0, 0, .14), (2.7 * r, 2.7 * r, .28), 'flat', tint=WHITE, d=.8); T.lathe([(r * 1.30, .28), (r * 1.34, .36), (r * 1.18, .44), (r * 1.10, .50), (r * 1.16, .58), (r * 1.02, .64)], 'flat', 20, tint=WHITE, d=.8); a = np.linspace(0, 2 * math.pi, 49); zz = np.linspace(.64, h - .62, 7); P = np.array([[((r * (1 - .15 * (k / 6) ** 1.6) - (.030 if i % 2 else 0)) * math.cos(t), (r * (1 - .15 * (k / 6) ** 1.6) - (.030 if i % 2 else 0)) * math.sin(t), zz[k]) for i, t in enumerate(a)] for k in range(7)]); T.grid(P, np.stack([np.repeat((a * r)[None], 7, 0), np.repeat(zz[:, None], 49, 1)], -1), 'plaster', wrap=True, hint=np.concatenate([P[..., :2], 0 * P[..., :1]], -1), tint=(2.0, 1.95, 1.8), d=1.)
        q = r * .85; T.lathe([(q, h - .62), (q * 1.14, h - .56), (q * 1.05, h - .50), (q * 1.32, h - .36), (q * 1.36, h - .30)], 'flat', 20, tint=WHITE, d=.8)
        for s in (-1, 1):   # the two scrolls
            for f in (-1, 1):
                with T.at(s * q * 1.32, f * q * .95, h - .40, rx=math.pi / 2): T.lathe([(0, .07), (.07, .075), (.08, .05), (.12, .05), (.14, .08), (.20, .075), (.215, 0), (.20, -.02)], 'flat', 14, tint=WHITE, d=.9)
            T.box((s * q * 1.32, 0, h - .40), (.32, q * 1.7, .30), 'flat', tint=WHITE, faces='xXzZ', d=.7)
        T.box((0, 0, h - .22), (q * 2.9, q * 2.4, .16), 'flat', tint=WHITE, d=.7); T.box((0, 0, h - .07), (q * 3.1, q * 2.8, .14), 'flat', tint=WHITE, d=.7)
def balusters(x0, x1, y, z, step=.34):
    T.box(((x0 + x1) / 2, y, z + .07), (x1 - x0, .34, .14), 'flat', tint=WHITE, d=.8); T.box(((x0 + x1) / 2, y, z + .99), (x1 - x0, .36, .16), 'flat', tint=WHITE, d=.8); n = int((x1 - x0) / step)
    for i in range(n):
        x = x0 + (i + .5) * (x1 - x0) / n
        if i % 9 == 4 and x1 - x0 > 4: T.box((x, y, .53 + z), (.42, .30, .80), 'flat', tint=WHITE, faces='xXyY', d=.7); continue
        with T.at(x, y, z + .14): T.lathe([(.07, 0), (.075, .05), (.045, .09), (.095, .26), (.085, .36), (.045, .56), (.05, .66), (.08, .70), (.08, .77)], 'flat', 8, tint=WHITE, d=.7)
def front(n0, n1, y, cent=False):
    """bays n0..n1 of the long front"""
    xs = [i * B for i in range(n0, n1 + 1)]; x0, x1 = xs[0] - B / 2, xs[-1] + B / 2; w = 1.55
    wall(x0, x1, y, 1.0, H1, [(x, w, 1.25, 2.75) for x in xs], 'ashlar', STONE); T.quad((x0, y - .12, 0), (x1, y - .12, 0), (x1, y - .12, 1.0), (x0, y - .12, 1.0), 'ashlar', hint=(0, -1, 0), tint=(.95, .92, .86), d=.6); T.quad((x0, y - .12, 1.0), (x1, y - .12, 1.0), (x1, y, 1.0), (x0, y, 1.0), 'ashlar', hint=(0, 0, 1), d=.4)
    for z in np.arange(1.45, H1 - .2, .55): T.box(((x0 + x1) / 2, y - .005, z), (x1 - x0, .02, .035), 'flat', tint=(.55, .5, .42), faces='y', d=.3)
    wall(x0, x1, y, H1, Z2, [(x, w, H1 + .95, 3.35) for x in xs], 'plaster', CREAM); wall(x0, x1, y, Z2, Z3, [(x, w, Z2 + .85, 2.25) for x in xs], 'plaster', CREAM)
    for x in xs: window(x, y, 1.25, w, 2.75); window(x, y, H1 + .95, w, 3.35, hood=2 if round(x / B) % 2 == 0 else 1); window(x, y, Z2 + .85, w, 2.25)
    cornice(x0, x1, y, H1 - .16, [(0, -.12), (.10, -.10), (.12, .04), (.22, .10), (.22, .20), (0, .24)]); cornice(x0, x1, y, Z2 - .08, [(0, -.1), (.07, -.08), (.09, .04), (.15, .08), (.15, .16), (0, .18)]); cornice(x0, x1, y, Z3 - .55, [(0, -.5), (.06, -.5), (.08, -.1), (.14, -.05), (.18, .10), (.46, .16), (.50, .34), (.60, .40), (.60, .50), (0, .55)]); 
    for x in np.arange(x0 + .2, x1, .44): T.box((x, y - .30, Z3 - .48), (.20, .26, .14), 'flat', tint=WHITE, faces='xXyz', d=.4)
def lamp(x, y, on=True):
    with T.at(x, y, 0):
        T.lathe([(.26, 0), (.26, .10), (.18, .16), (.16, .55), (.10, .62), (.055, .75), (.05, 2.9), (.09, 2.96), (.05, 3.05), (.045, 3.3)], 'iron', 12, tint=(1.6, 1.7, 1.6), d=.5); 
        for a in range(4): t = a * math.pi / 2 + .785; T.box((.17 * math.cos(t), .17 * math.sin(t), 3.62), (.025, .025, .56), 'iron', d=.2)
        T.lathe([(.05, 3.3), (.17, 3.36), (.19, 3.36)], 'iron', 8, d=.3); T.group = 1; T.lathe([(.13, 3.38), (.17, 3.86), (0, 3.88)], 'flat', 8, tint=(1.35, 1.05, .62), em=11., d=.3); T.group = 0; T.lathe([(.27, 3.90), (.22, 4.02), (.08, 4.14), (.06, 4.24), (.09, 4.30), (0, 4.40)], 'iron', 10, d=.3)
        if on: T.point((0, 0, 3.62), 150. if MODE == 'night' else 0.001, (1, .72, .40), .14)
