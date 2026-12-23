"""One great stand (x across, its rows climbing away along +y), the roof with its trusses, and the pitch in front (-y). python stadium.py stand|pitch spp"""
import sys; from lm import *
W_, SPP = sys.argv[1], int(sys.argv[2]); T = Set(); WD = 36.; N1, N2 = 22, 24; Y1, Z1, D1, S1 = 3.9, 1.25, .82, .40; Y2, Z2, D2, S2 = Y1 + N1 * D1 + 2.6, 13.6, .80, .56; AISLE = [-31.5, -21, -10.5, 0, 10.5, 21, 31.5]; CONC, RED, WHITE = (.95, .95, .98), (1.0, .06, .08), (1.1, 1.1, 1.1); SP = '/tmp/claude-0/s/331607995696/scratchpad/'
def tier(n, y0, z0, d, s, seats=True):
    for i in range(n):
        y, z = y0 + i * d, z0 + i * s; T.quad((-WD, y, z), (WD, y, z), (WD, y + d, z), (-WD, y + d, z), 'conc', hint=(0, 0, 1), tint=CONC, d=.42); T.quad((-WD, y + d, z), (WD, y + d, z), (WD, y + d, z + s), (-WD, y + d, z + s), 'conc', hint=(0, -1, 0), tint=CONC, d=.42)
        # folded red seats seen between the legs
        if seats:
            xs = [-WD] + AISLE + [WD]
            for a, b in zip(xs[:-1], xs[1:]): T.box(((a + b) / 2, y + d - .10, z + .40), (b - a - 1.5, .10, .42), 'plastic', tint=(1.3, .09, .12), faces='yZ', d=.5)
        for a in AISLE[1:-1] if True else (): T.box((a, y + d / 2 + d * .25, z + s * .25), (1.1, d * .5, s * .5), 'conc', tint=(1.05, 1.05, 1.0), faces='yZ', d=.5); T.quad((a - .55, y + .01, z + .006), (a + .55, y + .01, z + .006), (a + .55, y + .07, z + .006), (a - .55, y + .07, z + .006), 'flat', hint=(0, 0, 1), tint=(1.2, .82, .06), d=.4)
def rail(x0, x1, y, z, h=1.05):
    T.tube([(x0, y, z + h), (x1, y, z + h)], .035, 'brushed', 6, tint=(1.7, 1.7, 1.7), d=.4); T.tube([(x0, y, z + h * .55), (x1, y, z + h * .55)], .02, 'brushed', 5, tint=(1.5, 1.5, 1.5), d=.3); [T.box((x, y, z + h / 2), (.05, .05, h), 'brushed', tint=(1.5, 1.5, 1.5), faces='xXyY', d=.3) for x in np.arange(x0, x1 + .1, 2.4)]
if W_ == 'stand':
    tier(N1, Y1, Z1, D1, S1); tier(N2, Y2, Z2, D2, S2); yf = Y1 - .9; T.quad((-WD, yf, 0), (WD, yf, 0), (WD, yf, Z1 + .1), (-WD, yf, Z1 + .1), 'flat', hint=(0, -1, 0), tint=(.10, .16, .34), d=.6); T.quad((-WD, yf, Z1), (WD, yf, Z1), (WD, Y1, Z1), (-WD, Y1, Z1), 'conc', hint=(0, 0, 1), tint=CONC, d=.5); rail(-WD, WD, yf + .05, Z1)
    # between the tiers: concourse openings, a ribbon of light, the edge of the upper tier
    yt = Y1 + N1 * D1; zt = Z1 + N1 * S1; T.quad((-WD, yt, zt), (WD, yt, zt), (WD, yt + 3.4, zt), (-WD, yt + 3.4, zt), 'conc', hint=(0, 0, 1), tint=CONC, d=.4); T.quad((-WD, yt + 3.4, zt), (WD, yt + 3.4, zt), (WD, yt + 3.4, Z2), (-WD, yt + 3.4, Z2), 'flat', hint=(0, -1, 0), tint=(.18, .22, .30), d=.4)
    for a in AISLE[1:-1]: T.box((a, yt + 3.38, zt + 1.15), (2.6, .1, 2.3), 'flat', tint=(1.25, 1.05, .8), faces='xXyZ', em=1.5, d=.4); T.box((a, yt + 3.3, zt + 2.55), (3.0, .12, .42), 'flat', tint=(.06, .30, .14), em=1.2, d=.4)
    ye = Y2 - .75; T.quad((-WD, ye, Z2 - 1.45), (WD, ye, Z2 - 1.45), (WD, ye, Z2 + .12), (-WD, ye, Z2 + .12), 'flat', hint=(0, -1, 0), tint=(.10, .16, .34), d=.6); T.quad((-WD, ye, Z2 - 1.45), (WD, ye, Z2 - 1.45), (WD, ye + 3, Z2 - 1.25), (-WD, ye + 3, Z2 - 1.25), 'ceiling', hint=(0, 0, -1), tint=(.8, .8, .82), d=.4); T.quad((-WD, ye, Z2), (WD, ye, Z2), (WD, Y2, Z2), (-WD, Y2, Z2), 'conc', hint=(0, 0, 1), tint=CONC, d=.5); rail(-WD, WD, ye + .05, Z2)
    for x in np.arange(-WD + 3, WD, 6.): T.lathe([(.12, 0), (.12, .01)], 'flat', 6, d=.1) if 0 else None; T.quad((x - .5, ye + 1.4, Z2 - 1.36), (x + .5, ye + 1.4, Z2 - 1.36), (x + .5, ye + 1.7, Z2 - 1.34), (x - .5, ye + 1.7, Z2 - 1.34), 'flat', hint=(0, 0, -1), tint=(1.2, 1.1, .95), em=9, d=.3)
    # back wall and roof: white steel trusses under a pale skin, lamps along the edge
    yb, zb = Y2 + N2 * D2, Z2 + N2 * S2; T.quad((-WD, yb, zb), (WD, yb, zb), (WD, yb, 33.5), (-WD, yb, 33.5), 'steel', hint=(0, -1, 0), tint=(1.2, 1.2, 1.25), d=.3); R0, R1, H0, H1 = 7.5, yb + 1, 35.5, 32.5; T.quad((-WD, R0, H0), (WD, R0, H0), (WD, R1, H1), (-WD, R1, H1), 'ceiling', hint=(0, 0, -1), tint=(.92, .94, 1.0), d=.32); T.quad((-WD, R0 - .4, H0 - .5), (WD, R0 - .4, H0 - .5), (WD, R0 - .4, H0 + 1.3), (-WD, R0 - .4, H0 + 1.3), 'gloss', hint=(0, -1, 0), tint=WHITE, d=.4)
    for x in np.arange(-WD + 3, WD, 6.):
        a, b = V3(x, R0, H0 - .4), V3(x, R1, H1 - .4); c, d = V3(x, R0 + 1.5, H0 - 2.6), V3(x, R1, H1 - 4.6); T.tube([a, b], .16, 'gloss', 7, tint=WHITE, d=.5); T.tube([c, d], .16, 'gloss', 7, tint=WHITE, d=.5); n = 9
        for i in range(n): p, q, r = a + (b - a) * i / n, c + (d - c) * (i + .5) / n, a + (b - a) * (i + 1) / n; T.tube([p, q], .07, 'gloss', 5, tint=WHITE, d=.4); T.tube([q, r], .07, 'gloss', 5, tint=WHITE, d=.4)
    for x in np.arange(-WD + 1.5, WD, 3.): T.box((x, R0 + .1, H0 - .85), (1.5, .35, .6), 'iron', tint=(3, 3, 3), d=.3); T.quad((x - .65, R0 - .09, H0 - 1.1), (x + .65, R0 - .09, H0 - 1.1), (x + .65, R0 - .09, H0 - .6), (x - .65, R0 - .09, H0 - .6), 'flat', hint=(0, -1, -.3), tint=(1.15, 1.2, 1.3), em=36, d=.2)
    for s in (-1, 1): T.quad((s * WD, Y1, 0), (s * WD, yb, 0), (s * WD, yb, 33), (s * WD, Y1, 6), 'flat', hint=(-s, 0, 0), tint=(.12, .15, .24), d=.15)
    # the drummer's stage
    T.box((0, .35, .5), (3.6, 2.6, 1.0), 'flat', tint=(.10, .16, .34), faces='xXyY', d=.8); T.quad((-1.8, -.95, 1.), (1.8, -.95, 1.), (1.8, 1.65, 1.), (-1.8, 1.65, 1.), 'diamond', hint=(0, 0, 1), tint=(1.6, 1.6, 1.7), d=1.); [T.box((x, -.95, .97), (3.6, .04, .10), 'flat', tint=(1.2, .82, .06), faces='y', d=.5) for x in (0,)]
    T.sky = (.020, .030, .055); [T.area((x, -34, 40), (x * .6, 16, 9), 9, 5, 30000, (.93, .97, 1.08)) for x in (-26, 0, 26)]; T.done(1536, pad=2); T.scene(); T.bake(SPP, 4).save('stand', 'stadium/'); T.preview(SP + 'sta.png', (.5, -6.4, 4.4), (0, 12, 6.0), 20, 620, 900, 16, .0)
else:
    # seen from the stand: goal line at y = -9; mown in stripes, marked, boards behind the goal
    for i in range(12): y = -9 - i * 5.5; T.quad((-36, y - 5.5, 0), (36, y - 5.5, 0), (36, y, 0), (-36, y, 0), 'lawn', hint=(0, 0, 1), tint=(.80, 1.15, 1.2) if i % 2 else (.58, .92, .95), d=.4)
    T.quad((-36, -9, 0), (36, -9, 0), (36, 3.1, 0), (-36, 3.1, 0), 'lawn', hint=(0, 0, 1), tint=(.62, .98, 1.0), d=.5); L = lambda x0, y0, x1, y1: T.quad((x0, y0, .012), (x1, y0, .012), (x1, y1, .012), (x0, y1, .012), 'flat', hint=(0, 0, 1), tint=(1.15, 1.15, 1.12), d=.6); w = .12
    L(-34, -9 - w, 34, -9); 
    for hx, dp in ((9.16, 5.5), (20.16, 16.5)): L(-hx, -9 - dp, -hx + w, -9); L(hx - w, -9 - dp, hx, -9); L(-hx, -9 - dp, hx, -9 - dp + w)
    a = np.linspace(0, 2 * math.pi, 17); T.tris([[(0, -20, .012), (.12 * math.cos(p), -20 + .12 * math.sin(p), .012), (.12 * math.cos(q), -20 + .12 * math.sin(q), .012)] for p, q in zip(a[:-1], a[1:])], np.zeros((16, 3, 2)), 'flat', tint=(1.15, 1.15, 1.12), d=.6); k = np.arccos(5.5 / 9.15); t = np.linspace(-k, k, 19); [T.quad((9.15 * math.sin(p), -20 - 9.15 * math.cos(p), .012), (9.15 * math.sin(q), -20 - 9.15 * math.cos(q), .012), (9.03 * math.sin(q), -20 - 9.03 * math.cos(q), .012), (9.03 * math.sin(p), -20 - 9.03 * math.cos(p), .012), 'flat', hint=(0, 0, 1), tint=(1.15, 1.15, 1.12), d=.5) for p, q in zip(t[:-1], t[1:])]
    T.sky = (.25, .28, .33); [T.area((x, y, 40), (x * .5, -20, 0), 9, 5, 30000, (.93, .97, 1.08)) for x in (-40, 40) for y in (-60, 20)]; T.done(512, pad=2); T.scene(); T.bake(SPP, 3).save('pitch', 'stadium/'); T.preview(SP + 'pit.png', (1.2, -27, 2), (0, -9, 2), 24, 620, 900, 16, .0)
