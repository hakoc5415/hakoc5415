"""The chamber of the Storting: 169 seats in seven curved rows, a gallery, chandeliers, a glass ceiling. The rostrum is at the centre, looking +y."""
import sys; from lm import *
SPP = int(sys.argv[1]); T = Set(); R = np.random.default_rng(3); ROWS = [(5.4, 14), (6.95, 18), (8.5, 21), (10.05, 25), (11.6, 28), (13.15, 30), (14.7, 33)]; A0 = math.radians(80); STEP = .19; WALL = 18.2; OAK, DARK, GOLD, RED = (1.15, 1.0, .86), (1.2, 1.05, .95), (1.25, .84, .28), (2.6, .60, 1.2)
P = lambda r, a, z=0: (r * math.sin(a), r * math.cos(a), z)
def arc(r0, r1, z, m, a0=-A0, a1=A0, seg=64, up=1, z1=None, **k):
    z1 = z if z1 is None else z1; a = np.linspace(a0, a1, seg + 1); g = np.array([[P(r0, t, z), P(r1, t, z1)] for t in a]); L = (r0 + r1) / 2; T.grid(g, np.array([[(t * L, r0), (t * L, r1 if abs(r1 - r0) > .01 else r0 + abs(z1 - z))] for t in a]), m, hint=(0, 0, up) if abs(r1 - r0) > .01 else np.array([[P(-up, t, 0)] * 2 for t in a]), **k)
def ring_(r, z0, z1, m, inward=1, a0=-A0, a1=A0, seg=64, **k):   # an upright curved surface; inward faces the rostrum
    a = np.linspace(a0, a1, seg + 1); g = np.array([[P(r, t, z0), P(r, t, z1)] for t in a]); T.grid(g, np.array([[(t * r, z0), (t * r, z1)] for t in a]), m, hint=np.array([[P(-inward, t, 0)] * 2 for t in a]), **k)
def chair():
    T.box((0, .02, .40), (.50, .50, .10), 'leather', tint=RED, faces='xXyYZ', d=.9); T.box((0, .27, .78), (.50, .10, .66), 'leather', tint=RED, faces='xXyYZ', d=.9); T.box((0, .325, .78), (.56, .03, .74), 'walnut', tint=DARK, d=.7); T.box((0, .02, .20), (.12, .12, .34), 'iron', tint=(2, 2, 2), faces='xXyY', d=.4)
    for s in (-1, 1): T.box((s * .28, .06, .60), (.055, .44, .045), 'walnut', tint=DARK, d=.7); T.box((s * .28, -.12, .49), (.045, .045, .20), 'walnut', tint=DARK, faces='xXyY', d=.4)
# ----- rows of desks on rising steps; a red carpet everywhere
arc(0.01, 5.0, 0, 'velvet', -math.pi / 2, math.pi / 2, 48, tint=(.95, 1.2, .8), d=.8); T.quad((-19, -6, 0), (19, -6, 0), (19, 0, 0), (-19, 0, 0), 'velvet', hint=(0, 0, 1), tint=(.95, 1.2, .8), d=.5)
for k, (r, n) in enumerate(ROWS):
    z = k * STEP; r0, r1 = r - .42, r + 1.13; arc(r0, r1, z, 'velvet', -math.pi / 2, math.pi / 2, 72, tint=(.95, 1.2, .8), d=.9)
    if k: ring_(r0, z - STEP, z, 'walnut', 1, -math.pi / 2, math.pi / 2, 72, tint=DARK, d=.6)
    # one long curved desk: front with panels, top, shelf
    ring_(r - .02, z, z + .74, 'oakv', 1, tint=OAK, d=1.); arc(r - .07, r + .42, z + .765, 'oak', tint=OAK, d=1.2); ring_(r - .07, z + .715, z + .765, 'oak', 1, tint=OAK, d=.9); arc(r - .07, r + .42, z + .715, 'oakv', up=-1, tint=OAK, d=.4); ring_(r + .42, z + .715, z + .765, 'oak', -1, tint=OAK, d=.7); ring_(r + .01, z, z + .72, 'oakv', -1, tint=OAK, d=.4); ring_(r - .035, z + .02, z + .10, 'walnut', 1, tint=DARK, d=.6); ring_(r - .035, z + .62, z + .67, 'gilt', 1, tint=(2, 1.7, 1.3), d=.5)
    for i in range(n):
        a = -A0 + 2 * A0 * (i + .5) / n
        with T.at(*P(r, a, z), rz=-a):
            w = 2 * A0 * r / n; T.box((-w / 2, -.035, .36), (.05, .05, .68), 'walnut', tint=DARK, faces='xXy', d=.6); T.box((0, -.032, .36), (w - .30, .03, .40), 'oak', tint=(1.3, 1.1, .95), faces='xXyzZ', d=.8)
            q = R.uniform(-.06, .06); T.quad((-.17 + q, .06, .769), (.05 + q, .07, .769), (.04 + q, .36, .769), (-.18 + q, .35, .769), 'flat', hint=(0, 0, 1), tint=(1.25, 1.24, 1.2), d=.6); T.quad((.10 + q, .10, .769), (.27 + q, .06, .769), (.31 + q, .28, .769), (.14 + q, .32, .769), 'flat', hint=(0, 0, 1), tint=((1.2, 1.18, 1.1), (.75, .88, 1.1), (1.2, .95, .6))[R.integers(3)], d=.5)
            T.tube([(.30, .04, .77), (.30, .03, .90), (.27, .12, 1.0)], .007, 'iron', 5, tint=(2, 2, 2), d=.3); T.lathe([(.05, .77), (.045, .785), (0, .79)], 'iron', 8, tint=(2, 2, 2), d=.3) if 0 else None
        with T.at(*P(r + .72, a, z), rz=-a): chair()
# ----- the wall: wainscot, damask, pilasters, doors; the gallery with its velvet rail
z6 = 6 * STEP; arc(ROWS[-1][0] + 1.13, WALL, z6, 'velvet', -math.pi / 2, math.pi / 2, 48, tint=(.95, 1.2, .8), d=.6); W0, W1 = -math.pi / 2, math.pi / 2
ring_(WALL, z6, z6 + 1.5, 'walnut', 1, W0, W1, 72, tint=(1.3, 1.1, 1.), d=.8); ring_(WALL - .05, z6 + 1.5, z6 + 1.62, 'gilt', 1, W0, W1, 72, tint=(2, 1.7, 1.3), d=.5); ring_(WALL, z6 + 1.6, 5.2, 'velvet', 1, W0, W1, 72, tint=(1.35, .8, .25), d=.7)
G0, GZ = WALL - 2.6, 5.4; arc(G0, WALL + 2.2, GZ - .42, 'ceiling', W0, W1, 72, up=-1, tint=(1., .96, .88), d=.6); arc(G0, WALL + 2.2, GZ, 'velvet', W0, W1, 48, tint=(.95, 1.2, .8), d=.4)
for z0, z1, m, t, r in ((GZ - .42, GZ - .30, 'gilt', (2, 1.7, 1.3), G0 - .04), (GZ - .30, GZ + .02, 'flat', (1.1, 1.05, .95), G0), (GZ + .02, GZ + .10, 'gilt', (2, 1.7, 1.3), G0 - .04), (GZ + .10, GZ + .92, 'flat', (1.08, 1.02, .90), G0), (GZ + .92, GZ + 1.08, 'velvet', (.95, 1.4, 1.), G0 - .07)): ring_(r, z0, z1, m, 1, W0, W1, 96, tint=t, d=.9)
arc(G0 - .07, G0 + .22, GZ + 1.08, 'velvet', W0, W1, 96, tint=(.95, 1.4, 1.), d=.6)
nb = 15
for i in range(nb + 1):
    a = W0 + (W1 - W0) * i / nb
    with T.at(*P(G0 + .30, a, 0), rz=-a):   # columns from floor to gallery, and up to the ceiling
        T.lathe([(.24, z6 if abs(a) < 1.5 else 0), (.24, z6 + .10), (.19, z6 + .16), (.17, 2.6), (.155, 4.4), (.20, 4.5), (.25, 4.66), (.25, GZ - .42)], 'marble', 18, tint=(1.5, 1.25, 1.0), d=.9); T.lathe([(.205, 4.46), (.26, 4.62), (.27, 4.80)], 'gilt', 18, tint=(2, 1.7, 1.3), d=.6)
        T.lathe([(.18, GZ), (.18, GZ + 1.15), (.15, GZ + 1.2), (.13, 9.1), (.17, 9.2), (.22, 9.4), (.22, 9.55)], 'marble', 16, tint=(1.5, 1.25, 1.0), d=.7); T.lathe([(.16, 9.15), (.23, 9.36), (.24, 9.55)], 'gilt', 16, tint=(2, 1.7, 1.3), d=.5)
    if i < nb:
        b = a + (W1 - W0) / nb / 2
        with T.at(*P(G0 - .012, b, GZ + .50), rz=-b): T.box((0, 0, 0), (1.9, .02, .52), 'gilt', tint=(2, 1.7, 1.3), faces='xXyzZ', d=.7); T.box((0, -.012, 0), (1.76, .02, .40), 'flat', tint=(1.12, 1.06, .95), faces='y', d=.7)
        with T.at(*P(WALL - .03, b, z6), rz=-b):
            if i in (4, 7, 10): T.box((0, 0, 1.35), (1.7, .06, 2.7), 'walnut', tint=(1.1, .95, .9), faces='xXyZ', d=.9); [T.box((s * .42, -.04, h), (.62, .04, q), 'oak', tint=(1., .85, .75), faces='xXyzZ', d=.7) for s in (-1, 1) for h, q in ((.60, .8), (1.85, 1.3))]; T.box((0, -.02, 2.8), (2.0, .16, .20), 'gilt', tint=(2, 1.7, 1.3), d=.6)
            else: [T.box((0, -.03, h), (1.9, .05, .04), 'oak', tint=OAK, faces='yzZ', d=.5) for h in (.2, 1.3)]; T.quad((-1.05, -.01, 1.9), (1.05, -.01, 1.9), (1.05, -.01, 3.6), (-1.05, -.01, 3.6), 'gilt', hint=(0, -1, 0), tint=(1.9, 1.6, 1.2), d=.6); T.quad((-.93, -.02, 2.02), (.93, -.02, 2.02), (.93, -.02, 3.48), (-.93, -.02, 3.48), 'flat', hint=(0, -1, 0), tint=((.20, .30, .34), (.36, .30, .18), (.16, .24, .16), (.42, .24, .16))[i % 4], d=.5)
            T.lathe([(.05, 0), (.10, .12), (.13, .34), (.05, .40)], 'flat', 8, tint=(1.3, 1.0, .6), em=5, d=.3) if 0 else None
arc(G0 + .6, WALL + 2.3, 9.58, 'ceiling', W0, W1, 48, up=-1, tint=(.9, .84, .74), d=.4); ring_(WALL + 2.2, GZ, 9.6, 'velvet', 1, W0, W1, 48, tint=(1.35, .8, .25), d=.4)
for i in range(5): z = GZ + .15 + i * .28; ring_(G0 + .75 + i * .72, z - .28, z, 'walnut', 1, W0, W1, 40, tint=DARK, d=.3); arc(G0 + .75 + i * .72, G0 + 1.47 + i * .72, z, 'velvet', W0, W1, 40, tint=(.95, 1.2, .8), d=.35)
# ----- ceiling: a coffered ring round a great window of light
pr = [(G0 + .7, 9.55), (G0 + .5, 9.7), (G0 + .1, 9.8), (G0 - .3, 10.1), (G0 - 1.0, 10.35)]
for (r1, a_), (r0, b_) in zip(pr[:-1], pr[1:]): arc(r0, r1, b_, 'flat', W0, W1, 72, up=-1, z1=a_, tint=(1.12, 1.06, .94), d=.6)
arc(8.6, G0 - 1.0, 10.35, 'ceiling', W0, W1, 72, up=-1, tint=(1.0, .95, .84), d=.7); arc(8.45, 8.75, 10.30, 'gilt', W0, W1, 72, up=-1, tint=(2, 1.7, 1.3), d=.5); arc(.01, 8.5, 10.9, 'flat', W0, W1, 48, up=-1, tint=(1.1, 1.12, 1.15), em=3.6, d=.3); ring_(8.5, 10.3, 10.9, 'flat', 1, W0, W1, 48, tint=(1.1, 1.05, .95), d=.5); T.quad((-19, -6, 10.9), (19, -6, 10.9), (19, 0, 10.9), (-19, 0, 10.9), 'ceiling', hint=(0, 0, -1), tint=(1, .95, .85), d=.2)
for i in range(13): a = W0 + (W1 - W0) * i / 12; p, q = P(.3, a, 10.82), P(8.5, a, 10.82); T.tube([p, q], .045, 'gilt', 6, tint=(2, 1.7, 1.3), d=.4)
for r in (3, 5.8): T.tube([P(r, a, 10.82) for a in np.linspace(W0, W1, 40)], .045, 'gilt', 6, tint=(2, 1.7, 1.3), d=.4)
for i in range(nb): a = W0 + (W1 - W0) * (i + .5) / nb; p = P(G0 - 2.9, a, 10.33); [T.box((p[0], p[1], 10.33), (.5, .5, .06), 'gilt', tint=(2, 1.7, 1.3), d=.4)]
def chandelier(x, y, z, r=1.05, n=12):
    with T.at(x, y, z):
        T.tube([(0, 0, .5), (0, 0, 10.6 - z)], .02, 'gilt', 6, tint=(2, 1.7, 1.3), d=.3); T.lathe([(0, -.42), (.10, -.36), (.16, -.20), (.07, -.05), (.12, .10), (.05, .30), (.09, .42), (0, .55)], 'gilt', 14, tint=(2.2, 1.9, 1.4), d=.7); T.tube([(r * math.cos(t), r * math.sin(t), 0) for t in np.linspace(0, 2 * math.pi, 37)], .028, 'gilt', 6, tint=(2.2, 1.9, 1.4), d=.5)
        for i in range(n):
            t = i * 2 * math.pi / n; c, s = math.cos(t), math.sin(t); T.tube([(.08 * c, .08 * s, -.1), (.5 * r * c, .5 * r * s, -.24), (r * c, r * s, 0)], .016, 'gilt', 5, tint=(2.2, 1.9, 1.4), d=.3)
            with T.at(r * c, r * s, .02): T.lathe([(.05, 0), (.055, .03), (.02, .04), (.018, .12)], 'flat', 7, tint=(1.2, 1.1, .9), d=.3); T.lathe([(.022, .12), (.045, .17), (.030, .24), (0, .30)], 'flat', 7, tint=(1.3, 1.02, .62), em=26, d=.2)
        T.point((0, 0, .35), 260, (1, .78, .50), .55)
for x, y, z in ((0, 9.4, 7.0), (-7.4, 6.6, 7.0), (7.4, 6.6, 7.0)): chandelier(x, y, z)
for i in range(nb):   # small lamps under the gallery
    a = W0 + (W1 - W0) * (i + .5) / nb; p = P(WALL - 1.2, a, GZ - .43); t = np.linspace(0, 2 * math.pi, 11); T.tris([[(p[0], p[1], p[2]), (p[0] + .12 * math.cos(t[j + 1]), p[1] + .12 * math.sin(t[j + 1]), p[2]), (p[0] + .12 * math.cos(t[j]), p[1] + .12 * math.sin(t[j]), p[2])] for j in range(10)], [[(0, 0), (.1, 0), (0, .1)]] * 10, 'flat', tint=(1.3, 1.05, .7), em=30, d=.2)
# ----- the rostrum we stand on: a platform with a carved front, the president's long desk in dark oak
PZ = 1.05; T.box((0, -3.0, PZ / 2), (7.4, 8.4, PZ), 'walnut', tint=DARK, faces='xXY', d=.7); T.quad((-3.7, -7.2, PZ), (3.7, -7.2, PZ), (3.7, 1.2, PZ), (-3.7, 1.2, PZ), 'velvet', hint=(0, 0, 1), tint=(.95, 1.2, .8), d=1.)
T.box((0, 1.22, PZ + .42), (6.6, .12, .98), 'oak', tint=(.95, .82, .72), faces='xXyY', d=1.1); T.box((0, .98, PZ + .93), (6.8, .66, .06), 'walnut', tint=(1.5, 1.3, 1.2), d=1.4); T.box((0, 1.30, PZ + .93), (6.9, .05, .10), 'gilt', tint=(2, 1.7, 1.3), d=.8); [T.box((s * 3.2, .95, PZ + .45), (.12, .6, .92), 'oak', tint=(.95, .82, .72), d=.8) for s in (-1, 1)]
for i in range(9): x = -2.8 + i * .7; T.box((x, 1.29, PZ + .40), (.52, .04, .66), 'carved', tint=(2.4, 2.1, 1.8), faces='xXYzZ', d=1.)
T.box((1.55, .98, PZ + .985), (.26, .26, .05), 'walnut', tint=(.8, .7, .65), d=1.2)     # the block for the gavel
for x in (-2.1, -.9, 2.5): T.quad((x - .15, .80, PZ + .963), (x + .15, .82, PZ + .963), (x + .13, 1.2, PZ + .963), (x - .16, 1.18, PZ + .963), 'flat', hint=(0, 0, 1), tint=(1.25, 1.24, 1.2), d=.8)
for x in (-2.6, 2.95):
    with T.at(x, 1.05, PZ + .96): T.lathe([(.09, 0), (.08, .02), (.015, .04), (.012, .30)], 'gilt', 10, tint=(2, 1.7, 1.3), d=.5); T.lathe([(.13, .26), (.06, .42), (0, .43)], 'flat', 12, tint=(.10, .42, .22), d=.5); T.lathe([(.05, .27), (0, .33)], 'flat', 8, tint=(1.3, 1.1, .8), em=12, d=.2); T.point((0, 0, .22), 9, (1, .8, .5), .05)
if __name__ == '__main__':
    print('seats', sum(n for _, n in ROWS)); T.sky = (.05, .05, .055); T.done(2048, pad=2); T.scene(); T.bake(SPP, 5).save('hall', 'storting/'); T.preview('/tmp/claude-0/s/331607995696/scratchpad/st.png', (0, -5.5, 5.2), (0, 9, 2.0), 22, 620, 900, 20, -.3)
