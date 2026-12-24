"""The Royal Palace at the top of Karl Johans gate, seen from its square. Front at y = 0, facing -y. python palace.py night|day spp"""
import sys; from lm import *
MODE, SPP = sys.argv[1], int(sys.argv[2]); T = Set(); CREAM, WHITE, STONE = (1.62, 1.36, .84), (1.10, 1.08, 1.02), (1.35, 1.28, 1.12); B, H1, H2, H3 = 4.1, 5.2, 6.0, 4.4; Z1, Z2, Z3 = H1, H1 + H2, H1 + H2 + H3; g_ = [2]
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
# ----- the long front, wings on both sides of the middle
front(-9, -4, 1.2); front(4, 9, 1.2)
cx = 3.5 * B; [T.quad((s * cx, 0, z0), (s * cx, 1.2, z0), (s * cx, 1.2, z1), (s * cx, 0, z1), m, hint=(s, 0, 0), tint=t, d=.4) for s in (-1, 1) for z0, z1, m, t in ((0, H1, 'ashlar', STONE), (H1, Z3 + 3.2, 'plaster', CREAM))]
front(-3, 3, 0.)
# ----- the portico: an open ground floor with piers, the balcony on top of it, six columns two floors high
yb = -4.2; px = [(-2.5 + i) * B for i in range(6)]
for x in px: T.box((x, yb + .55, 2.35), (1.15, 1.1, 4.7), 'ashlar', tint=STONE, faces='xXyY', d=.8); T.box((x, yb + .55, .3), (1.35, 1.3, .6), 'ashlar', tint=(.95, .92, .86), faces='xXyYZ', d=.7); T.box((x, yb + .55, 4.42), (1.35, 1.3, .22), 'flat', tint=WHITE, d=.7)
xw = 2.5 * B + .75; T.box((0, yb / 2 + .05, 4.92), (2 * xw, -yb + .5, .46), 'ashlar', tint=STONE, faces='xXyz', d=.6); T.quad((-xw, yb - .2, 5.15), (xw, yb - .2, 5.15), (xw, 0, 5.15), (-xw, 0, 5.15), 'pavement', hint=(0, 0, 1), tint=(1.5, 1.45, 1.35), d=.8); cornice(-xw, xw, yb - .2, 4.86, [(0, -.1), (.10, -.08), (.14, .10), (.26, .18), (.26, .30), (0, .32)]); balusters(-xw + .1, xw - .1, yb + .02, 5.15)
for s in (-1, 1): 
    with T.at(s * (xw - .12), yb / 2, 5.15, rz=math.pi / 2): balusters(yb / 2 + .2, -yb / 2 - .1, 0, 0)
hc = Z3 - .9 - 5.15; [column(x, yb + .95, 5.15, hc) for x in px]
ze = 5.15 + hc; T.box((0, yb / 2 + .25, ze + .45), (2 * xw, -yb + .1, .9), 'flat', tint=WHITE, faces='xXyz', d=.6); cornice(-xw, xw, yb + .2, ze + .9, [(0, -.05), (.12, 0), (.16, .12), (.50, .20), (.56, .40), (0, .44)]); T.quad((-xw, yb + .2, ze - .001), (xw, yb + .2, ze - .001), (xw, 0, ze - .001), (-xw, 0, ze - .001), 'ceiling', hint=(0, 0, -1), d=.4)
zp = ze + 1.32; hp = 2.75; T.tris([[(-xw, yb + .30, zp), (xw, yb + .30, zp), (0, yb + .30, zp + hp)]], [[(-xw, 0), (xw, 0), (0, hp)]], 'plaster', tint=CREAM, d=.7)
for s in (-1, 1): a, b = V3(s * (xw + .5), yb + .2, zp - .05), V3(0, yb + .2, zp + hp + .10); T.sweep([(0, 0), (.16, .02), (.20, .14), (.52, .20), (.56, .40), (0, .44)] if s > 0 else [(0, 0), (-.16, .02), (-.20, .14), (-.52, .20), (-.56, .40), (0, .44)], [a, b] if s > 0 else [a, b], 'flat', tint=WHITE, smooth=False, d=.6); T.quad((s * (xw + .55), yb - .36, zp + .38), (0, yb - .36, zp + hp + .54), (0, 1.6, zp + hp + .54), (s * (xw + .55), 1.6, zp + .38), 'slates', hint=(0, 0, 1), d=.5)
# a shield with a crown in the gable
with T.at(0, yb + .24, zp + .55): T.lathe([(.62, -.02), (.55, .06), (0, .10)], 'gilt', 24, tint=(1.6, 1.6, 1.3), d=.8) if 0 else None; T.box((0, -.03, .45), (.95, .14, .95), 'flat', tint=(.95, .07, .07), d=.8); T.box((0, 0, .45), (1.16, .10, 1.16), 'flat', tint=(1.2, .82, .26), d=.8); [T.box((x, -.02, 1.2 + .10 * (1 - abs(x) * 2.6)), (.10, .10, .34), 'flat', tint=(1.2, .82, .26), d=.6) for x in (-.36, -.18, 0, .18, .36)]; T.box((0, -.02, 1.08), (.95, .12, .10), 'flat', tint=(1.2, .82, .26), d=.6)
# attic over the middle, roofs, flagpole
T.box((0, 3, Z3 + .5), (7 * B, 6, 1.0), 'plaster', tint=CREAM, faces='xXy', d=.4)
for x0, x1, y in ((-9.5 * B, -3.5 * B, 1.2), (3.5 * B, 9.5 * B, 1.2), (-3.5 * B, 3.5 * B, 0)): zz = Z3 + (1. if y == 0 else 0); T.quad((x0, y - .55, zz), (x1, y - .55, zz), (x1, y + 7, zz + 2.6), (x0, y + 7, zz + 2.6), 'slates', hint=(0, -.4, 1), tint=(1.5, 1.5, 1.6), d=.4)
with T.at(0, 6, Z3 + 3.4): T.lathe([(.20, 0), (.16, .6), (.07, .8), (.05, 9), (0, 9.02)], 'flat', 10, tint=WHITE, d=.5); T.lathe([(0, 9), (.14, 9.12), (0, 9.26)], 'gilt', 10, tint=(2, 1.8, 1.3), d=.3)
for s in (-1, 1): T.quad((s * 9.5 * B, 1.2, 0), (s * 9.5 * B, 14, 0), (s * 9.5 * B, 14, Z3), (s * 9.5 * B, 1.2, Z3), 'plaster', hint=(s, 0, 0), tint=CREAM, d=.2)
# steps, and three doors under the balcony
for i in range(3): T.box((0, yb - .35 - i * .38 + 1.5, .39 - i * .13 - .13), (2 * xw + .6 + i * .8, 3.6, .13), 'pavement', tint=(1.5, 1.45, 1.35), d=.6)
for x in (-2 * B, 2 * B): lamp(x + 0, yb - 3.2)
if __name__ == '__main__':
    # the square itself: gravel, kerbs, lamps
    n = 26; X, Y = np.meshgrid(np.linspace(-34, 34, n), np.linspace(-70, 1.2, n)); T.grid(np.stack([X, Y, 0 * X], -1), np.stack([X, Y], -1), 'gravel', hint=(0, 0, 1), tint=(1.05, 1.18, 1.35), d=.62)
    for x, y in ((-13, -14), (13, -14), (-13, -30), (13, -30), (-13, -46), (13, -46)): lamp(x, y)
    print('groups', g_[0]); E0 = None; SZ = 1536; SP = '/tmp/claude-0/s/331607995696/scratchpad/'
    if MODE == 'day': T.sky = (.75, .95, 1.3); T.sun((-.45, -.62, .55), 6.5, (1, .92, .78), .6)
    else: T.sky = (.018, .032, .075); T.sun((-.5, -.35, .75), .22, (.62, .76, 1.), .8)
    T.done(SZ, pad=2); E = T.Ee.copy(); T.Ee = E * 0; pts = T.lights; T.lights = [l for l in pts if l[0] == 'sun' or l[0] == 'point' and MODE == 'night']; T.scene(); T.bake(SPP, 4)
    if MODE == 'night':
        a, m = T.lm, T.mask; T.lights = []; T.sky = (0, 0, 0); T.Ee = np.where(T.Gg > 1, E, 0) * 2.2
        for x in np.arange(-9, 10, 3): T.area((x * B, -9 if abs(x) < 4 else -7, .4), (x * B, 0, 10), 1.6, .5, 520., (1, .80, .50))
        T.lights += [('area', V3(s * 4.5, -1.2, 5.6), V3(s * 1.5, .5, 12), 1.2, .3, 160., (1, .74, .42)) for s in (-1, 1)]; T.lights += [('area', V3(0, -3.55, 5.32), V3(0, -1.6, 9), 20., .35, 520., (1, .78, .48))]
        T.scene(); T.bake(SPP, 4); b = T.lm; T.lm, T.mask = a, m; T.Ee = E; T.save('palace', 'king/'); f = '/home/user/hakoc5415/everybody-rows/assets/king/palace'; M_ = float(np.percentile(b[m], 99.95)); r = np.random.default_rng(1); e = np.sqrt(np.clip(b / M_, 0, 1)) * 255; cv2.imwrite(f + '_l2.webp', np.clip(e + r.random(e.shape[:2] + (1,)) - .5, 0, 255).round().astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 88]); q = open(f + '.bin', 'rb').read(); n = struct.unpack('<I', q[:4])[0]; J = json.loads(q[4:4 + n]); J['max2'] = round(M_, 4); J['groups'] = g_[0]; j = json.dumps(J).encode(); j += b' ' * (-len(j) % 4); open(f + '.bin', 'wb').write(struct.pack('<I', len(j)) + j + q[4 + n:]); log('second light max', M_)
    else: T.Ee = E; T.save('palace_day', 'parade/')
    T.preview(SP + 'pal.png', (2, -44, 3.2), (0, 0, 9), 30, 760, 760, 20, -.2 if MODE == 'day' else .4)
