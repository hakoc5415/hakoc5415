"""The longship, plank by plank. Same lines as before (benches, oars and drum keep their places). y forward, z up."""
import sys; from lm import *; from sdf import Vol
SL, SW = 10.5, 2.05
def hull(u, k): a = abs(u); fine = max(1 - a ** 2.3, 0) ** .75; sheer = 1.02 + 1.35 * a ** 3.4; keel = -.34 + 1.05 * a ** 5; x = SW * fine * (math.sin(k * 1.25) / math.sin(1.25)) ** .72 if k > 0 else 0; return V3(x + .03, u * SL, keel + (sheer - keel) * k ** 1.35)
def wide(u, z):   # half the room inside the hull at a height
    ks = np.linspace(0.02, 1, 60); H = np.array([hull(u, k) for k in ks]); return float(np.interp(z, H[:, 2], H[:, 0])) - .05 if z > H[0, 2] else 0.
R = np.random.default_rng(5); T = Set(); tone = lambda c, s=.13: np.array(c) * (1 + R.uniform(-s, s)) * (1 + R.uniform(-.04, .04, 3))
TAR, IN, DECK = (.62, .50, .38), (.98, .84, .66), (1.02, .95, .84)
# ----- strakes: overlapping, each a little proud of the one below
ns = 78; nk = 11; us = np.sin(np.linspace(-1, 1, ns + 1) * math.pi / 2 * .985) / math.sin(math.pi / 2 * .985)
for sd in (1, -1):
    for j in range(nk):
        k0, k1 = j / nk, min(1, (j + 1.22) / nk); rows = []
        for u in us:
            A = [hull(u, k0 + (k1 - k0) * q) for q in (0, .5, 1)]; t = hull(min(u + .01, 1), (k0 + k1) / 2) - hull(max(u - .01, -1), (k0 + k1) / 2); t /= np.linalg.norm(t); d = A[2] - A[0]; n = np.cross(t, d); n = n / (np.linalg.norm(n) + 1e-9); n = n if n[0] > 0 else -n; n[1] *= .3; rows.append((A, n))
        out = np.array([[A[0] + n * .040, A[1] + n * .033, A[2] + n * .012] for A, n in rows]); inn = np.array([[A[0] + n * .010, A[1] + n * .003, A[2] - n * .018] for A, n in rows]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(out[:, 1], axis=0), axis=1))]); W = np.array([0, .13, .27]); o = R.uniform(0, 9, 2); m = V3(sd, 1, 1)
        U = np.stack([np.repeat(L[:, None], 3, 1) + o[0], np.repeat(W[None], len(L), 0) * 1. + o[1]], -1); tc, ti = tone(TAR), tone(IN, .10)
        hn = np.stack([np.repeat(n[None], 3, 0) for A, n in rows]) * m; T.grid(out * m, U, 'wood', tint=tc, d=.8, hint=hn); T.grid(inn * m, U, 'wood', tint=ti, d=.9, hint=-hn); T.grid(np.stack([out[:, 0], inn[:, 0]], 1) * m, U[:, :2] * [1, .2], 'wood', tint=tc * .6, d=.5, hint=(0, 0, -1))
        if j == nk - 1: T.grid(np.stack([out[:, 2], inn[:, 2]], 1) * m, U[:, :2], 'wood', tint=tc, hint=(0, 0, 1))
        for i in range(0, ns, 1):   # iron rivets along the lap
            if j >= 4 and i % 1 == 0:
                for f in (.25, .75):
                    p = out[i, 0] * (1 - f) + out[i + 1, 0] * f; n = rows[i][1]; q = p + (out[i, 1] - out[i, 0]) * .14; e1 = np.cross(n, [0, 0, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(n, e1); c = [q + (e1 * math.cos(a) + e2 * math.sin(a)) * .016 for a in np.arange(5) * 1.2566]; tip = q + n * .011; P = [[c[a], c[(a + 1) % 5], tip] for a in range(5)]; P = np.array(P) * m; P = P if sd > 0 else P[:, ::-1]; T.tris(P, np.zeros((5, 3, 2)), 'steel', tint=(.35, .30, .27), d=.05)
# ----- rail, with the shield rack under it
for sd in (1, -1):
    path = [hull(u, 1) * [sd, 1, 1] + V3(-sd * .01, 0, .015) for u in us]; pr = [(-.055, -.05), (-.055, .03), (-.035, .05), (.035, .05), (.055, .03), (.055, -.05), (-.055, -.05)]; T.sweep(pr, path, 'oakv', tint=(.80, .66, .50), smooth=False, d=1.2)
    path = [hull(u, .86) * [sd, 1, 1] + V3(sd * .085, 0, 0) for u in us[8:-8]]; T.sweep([(-.02, -.025), (-.02, .025), (.02, .025), (.02, -.025), (-.02, -.025)], path, 'oakv', tint=(.6, .48, .36), smooth=False, d=.4)
# ----- ribs, grown to shape, and the knees that hold the benches
for i in range(21):
    u = -.86 + 1.72 * i / 20
    for sd in (1, -1):
        pts = np.array([hull(u, k) * [sd, 1, 1] - V3(sd * .06, 0, -.02) for k in np.linspace(.02, .99, 13)]); w = .050; P = []; t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); nn = np.cross(t, [0, 1., 0]); nn /= np.linalg.norm(nn, axis=1, keepdims=True); nn *= np.sign((nn * [-sd, 0, .3]).sum(1, keepdims=True)); y = V3(0, w, 0); h = nn * .075
        for q, hh in (((pts - y, pts - y + h), -y), ((pts - y + h, pts + y + h), h[:, None]), ((pts + y + h, pts + y), y)): g = np.stack(q, 1); T.grid(g, np.stack([np.repeat(np.linspace(0, 2.4, 13)[:, None], 2, 1), np.repeat([[0, .1]], 13, 0)], -1) + R.uniform(0, 5), 'oakv', tint=tone((.78, .62, .46)), smooth=False, d=.8, hint=hh)
# ----- benches, worn smooth
for i in range(9):
    u = -.62 + 1.24 * i / 8; w = wide(u, .44) - .02; c = tone((.95, .80, .62), .08); T.box((0, u * SL, .44), (2 * w, .30, .055), 'oak', uv0=R.uniform(0, 5, 2), tint=c, d=1.3); 
    for sd in (1, -1) if 0 < i < 8 else (): T.box((sd * .55, u * SL, .27), (.07, .16, .30), 'oakv', tint=(.7, .55, .4), d=.6)
# ----- loose deck boards with dark gaps
xs = np.linspace(-1, 1, 10)
for r_ in range(8):
    y0, y1 = -8.75 + r_ * 2.2, -8.75 + (r_ + 1) * 2.2 - .014
    for j in range(9):
        q = []
        for y in (y0, y1): w = max(wide(y / SL, .10) - .02, .0); q.append((xs[j] * w + .006, xs[j + 1] * w - .006, y))
        z = .10 + R.uniform(-.003, .003); a, b = q
        if a[1] - a[0] < .03 or b[1] - b[0] < .03: continue
        o = R.uniform(0, 6, 2); T.quad((a[0], y0, z), (a[1], y0, z), (b[1], y1, z), (b[0], y1, z), 'oakv', uv=[(0 + o[0], o[1]), (.0 + o[0] + a[1] - a[0], o[1]), (o[0] + b[1] - b[0], 2.2 + o[1]), (o[0], 2.2 + o[1])], tint=tone(DECK, .16), d=1.25, hint=(0, 0, 1))
for r_ in range(16):
    y0, y1 = -8.2 + r_ * 1.03, -8.2 + (r_ + 1) * 1.03; a, b = max(wide(y0 / SL, .06), 0), max(wide(y1 / SL, .06), 0); T.quad((-a, y0, .06), (a, y0, .06), (b, y1, .06), (-b, y1, .06), 'rubber', tint=(.3, .3, .3), d=.1, hint=(0, 0, 1))
# the drummer's platform and the big drum's place at the stern
yy = -SL * .80; pw = 2 * wide((yy - .65) / SL, .58) - .04; T.box((0, yy - .10, .585), (pw, 1.05, .07), 'oakv', tint=(.92, .78, .6)); [T.box((sx * (pw / 2 - .12), yy - .10 + sy * .42, .40), (.08, .08, .34), 'oakv', tint=(.6, .48, .35), d=.5) for sx in (1, -1) for sy in (1, -1)]
# ----- keel and the two stems, carved
q = np.linspace(-1, 1, 60); K = [hull(u, 0) * [0, 1, 1] + V3(0, 0, -.05) for u in q]; T.sweep([(.06, .08), (.05, -.12), (-.05, -.12), (-.06, .08)], K, 'wood', tint=(.35, .28, .22), smooth=False, d=.3)
def stem(e):
    t = np.linspace(0, 1, 44); y = SL * .955 + .95 * np.sin(t * 1.9); z = -.05 + 2.4 * t + (1.9 if e > 0 else 1.0) * t ** 2.2; y = y - (0 if e > 0 else .55 * t ** 3); return np.stack([0 * t, e * y, z], 1), t
for e in (1, -1):
    P, t = stem(e); tg = np.gradient(P, axis=0); tg /= np.linalg.norm(tg, axis=1, keepdims=True); n = np.stack([0 * t, -tg[:, 2], tg[:, 1]], 1) * -e; hw, dp = .105 - .045 * t, .24 - .10 * t; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); X = V3(1, 0, 0); sec = lambda a, b: P + X * (a * hw)[:, None] + n * (b * dp)[:, None]
    ring = [(1, -.75), (1, .75), (.75, 1), (-.75, 1), (-1, .75), (-1, -.75), (-.75, -1), (.75, -1), (1, -.75)]
    for (a, b), (c, d) in zip(ring[:-1], ring[1:]):
        side = abs(b - d) > 1; g = np.stack([sec(a, b), sec(c, d)], 1); U = np.stack([np.repeat(L[:, None], 2, 1) * .9, np.repeat([[.02, .48]] if side else [[.0, .12]], len(L), 0)], -1); T.grid(g, U, 'carved' if side else 'wood', tint=(1.15, .95, .72) if side else (.55, .44, .34), smooth=False, d=1.6, hint=g - P[:, None])
        if side: pass
# ----- the dragon: skull, brow, snout, bared teeth, mane, horns
hy, hz = SL * .955 + .95 * math.sin(1.9), 4.22
def dragon():
    v = Vol((-.02, -.75, -.62), (.42, 1.12, .78), .0105); r25 = rot('X', math.radians(-10))
    v.add(v.ell((0, .02, .16), (.165, .30, .21)), .05).add(v.ell((0, .42, .10), (.120, .36, .125)), .07).add(v.ell((0, .74, .085), (.098, .17, .098)), .05)      # skull, bridge, muzzle
    v.add(v.line([(0, -.10, .02), (0, -.30, -.18), (0, -.36, -.45)], [.19, .175, .15]), .06)                                                                                       # neck
    v.add(v.line([(.055, .02, .30), (.105, .20, .285), (.095, .36, .215)], [.040, .048, .022]), .025).cut(v.ell((.135, .235, .185), (.055, .070, .050)), .02).add(v.ell((.112, .235, .185), (.040, .044, .040)), .006)     # brow, socket, eye
    v.add(v.ell((.058, .80, .135), (.040, .055, .034)), .02).cut(v.ell((.075, .845, .135), (.020, .030, .018)), .012)                                                                # nostril
    v.add(v.line([(0, .02, -.09), (.0, .36, -.135), (0, .70, -.125)], [.088, .066, .050]), .03).cut(v.line([(.0, .30, -.035), (.0, .60, -.035), (0, 1.0, -.05)], [.028, .042, .062]), .02)        # jaw, open mouth
    v.add(v.line([(.085, .10, -.03), (.098, .40, .012), (.085, .74, .022)], [.020, .017, .013]), .012).add(v.line([(.060, .12, -.075), (.056, .42, -.085), (.040, .72, -.078)], [.016, .014, .011]), .012)      # lips
    for i in range(7): y = .34 + i * .065; s = .85 if i < 6 else 1.5; v.add(v.cone((.074 - .003 * i, y, .008), (.070 - .003 * i, y + .008, -.050 * s), .0135, .003), .004); v.add(v.cone((.046, y - .02, -.082), (.050, y - .012, -.038), .011, .003), .004)
    v.add(v.line([(0, .40, -.065), (.0, .66, -.045), (.0, .90, -.075)], [.030, .024, .010]), .01)                                                                                  # tongue
    v.add(v.line([(.085, -.08, .30), (.17, -.24, .42), (.20, -.42, .60), (.16, -.52, .74)], [.050, .040, .026, .006]), .02).add(v.line([(.14, -.02, .13), (.24, -.13, .19), (.27, -.27, .28)], [.036, .030, .008]), .015)            # horn, ear
    for i in range(6): a = i / 5; v.add(v.line([(0 + .05 * (i % 2), -.16 - .13 * a, .31 - .48 * a), (.03 + .05 * (i % 2), -.32 - .16 * a, .40 - .52 * a), (.02 + .05 * (i % 2), -.44 - .14 * a, .34 - .52 * a)], [.048, .036, .007]), .012)     # mane
    v.bump(.0042 * np.sin(v.Y * 62 + 3 * np.sin(v.Z * 20)) * (v.Y < .36) * (np.abs(v.Z - .1) < .30) + .003 * np.sin(v.Y * 95) * (v.Y > .30) * (v.Z > .10)); v.D[0] = np.maximum(v.D[0], .001)
    return v
v = dragon(); P, F = v.out(9000); P[:, 0] = np.maximum(P[:, 0], 0); keep = ~np.all(P[F][:, :, 0] < .0015, axis=1); F = F[keep]
with T.at(0, hy - .10, hz + .02, rx=math.radians(-4)):
    for s in (1, -1): T.mesh(P * [s, 1, 1], F if s > 0 else F[:, ::-1], 'wood', smooth=True, tint=(1.1, .86, .60), d=2.); T.lathe([(0, .036), (.022, .030), (.034, .012), (.036, 0)], 'gilt', 14, tint=(1.4, 1.1, .7), d=1.5) if 0 else None
for s in (1, -1):
    with T.at(s * .128, hy + .135, hz + .21, ry=s * math.pi / 2): T.lathe([(0, .030), (.016, .027), (.028, .012), (.030, -.004)], 'gold', 14, tint=(2., 1.3, .4), em=.35, d=1., hint=(0, 0, 1))
# the tail curls like a fern
a = np.linspace(0, 11.2, 90); r = .46 * np.exp(-a * .17); P0, _ = stem(-1); c = P0[-1] + V3(0, .46, 0); sp = np.stack([0 * a, c[1] - r * np.cos(a), c[2] + r * np.sin(a)], 1); T.tube(sp, .072 - .0045 * a, 'carved', 10, squash=1.15, tint=(1.15, .95, .72), d=2.)
# ----- mast, yard, furled sail, rigging
my = .82; T.lathe([(.155, .1), (.15, 1.2), (.135, 5), (.10, 10.6), (.0, 10.68)], 'oakv', 18, tint=(.95, .74, .52)) if 0 else None
with T.at(0, my, 0): T.lathe([(.155, .1), (.15, 1.2), (.135, 5.), (.105, 10.6), (.001, 10.7)], 'oakv', 18, tint=(.95, .74, .52), d=.8); T.box((0, 0, .17), (.62, 1.5, .20), 'oakv', tint=(.7, .55, .40)); T.box((0, .33, .30), (.44, .5, .12), 'oakv', tint=(.62, .48, .35)); [T.lathe([(.165, h - .05), (.18, h - .03), (.18, h + .03), (.165, h + .05)], 'steel', 18, tint=(.4, .36, .33), d=.4) for h in (.95, 1.35, 9.05)]
T.tube([(-4.6, my + .16, 9.0), (-2.3, my + .2, 9.06), (0, my + .22, 9.08), (2.3, my + .2, 9.06), (4.6, my + .16, 9.0)], [.05, .07, .085, .07, .05], 'oakv', 10, tint=(.85, .66, .47), d=.4)
x = np.linspace(-4.4, 4.4, 80); lum = .19 + .035 * np.sin(x * 3.1) + .03 * np.sin(x * 7.7 + 1) - .07 * np.exp(-((x % 1.1 - .55) / .09) ** 2); pts = np.stack([x, my + .24 + 0 * x, 8.90 - .05 * np.cos(x * .6) - .02 * np.sin(x * 5)], 1)
for i in range(16): j = slice(i * 5, i * 5 + 6); T.tube(pts[j], lum[j], 'canvas', 12, squash=.85, tint=(.72, .05, .06) if i % 2 else (.80, .75, .64), d=.6)
rope = lambda a, b, r=.014, sag=0., n=10: T.tube([np.array(a) * (1 - q) + np.array(b) * q - V3(0, 0, sag * 4 * q * (1 - q)) for q in np.linspace(0, 1, n)], r, 'canvas', 5, tint=(.40, .30, .19), d=.12)
for s in (1, -1):
    for yy_ in (-3.0, -1.6, -.2): g = hull(yy_ / SL, 1); rope((0, my, 9.7), (s * (g[0] - .03), yy_, g[2] + .03), .015, .05, 4)
    rope((s * 4.5, my + .16, 9.0), (s * 1.55, -5.6, 1.25), .012, .35)
rope((0, my, 10.2), (0, SL * 1.02, 3.2), .017, .12); rope((0, my, 10.2), (0, -SL * 1.01, 2.7), .015, .12)
# ----- shields hung along the rail
FL = [((.55, .02, .03), (.80, .78, .70)), ((.03, .06, .22), (.80, .78, .70)), ((.80, .78, .70), (.55, .02, .03)), ((.55, .02, .03), (.03, .06, .22))]
for i in range(12):
    u = -.60 + 1.2 * i / 11; p = hull(u, .93)
    for sd in (1, -1):
        c1, c2 = FL[(i + (sd < 0)) % 4]; kind = (i * 7 + (sd < 0) * 3) % 4
        with T.at(sd * (p[0] + .10), p[1], p[2] - .06, rz=0 if sd > 0 else math.pi):
            with T.at(ry=math.pi / 2 - .10):
                nseg = 24; fz = dict(hint=(0, 0, 1))
                for k in range(nseg):
                    a0, a1 = k * 2 * math.pi / nseg, (k + 1) * 2 * math.pi / nseg
                    for r0, r1 in ((.10, .27), (.27, .435)):
                        m_ = (a0 + a1) / 2; w = dict(zip(range(4), ((int(m_ / (math.pi / 2)) % 2), (int(m_ / (math.pi / 4)) % 2), int((m_ + (r0 + r1) * 2.2) / (math.pi / 3)) % 2, (abs(math.cos(m_)) * r1 < .16 or abs(math.sin(m_)) * r1 < .16))))[kind]; c = c1 if w else c2; q = [(r0 * math.cos(a0), r0 * math.sin(a0), .012), (r1 * math.cos(a0), r1 * math.sin(a0), 0), (r1 * math.cos(a1), r1 * math.sin(a1), 0), (r0 * math.cos(a1), r0 * math.sin(a1), .012)]; T.quad(*q, 'driftwood', uv=[(z[0] + i, z[1]) for z in q], hint=(0, 0, 1), tint=np.array(c) * 2.1, d=1.3)
                T.lathe([(.43, .010), (.452, .012), (.455, -.004), (.43, -.016)], 'leather', 24, tint=(1.3, 1.6, 3), d=.7, **fz); T.lathe([(.0, .098), (.045, .092), (.078, .068), (.092, .034), (.098, .018), (.135, .016), (.135, .010)], 'steel', 18, tint=(.75, .72, .70), d=1.2, **fz); T.lathe([(.43, -.010), (.0, -.012)], 'driftwood', 16, tint=(.6, .5, .4), d=.4, hint=(0, 0, -1))
# ----- side rudder, chests, ropes, a barrel
with T.at(1.20, -8.35, 0): T.tube([(0, 0, 2.05), (.02, .02, 1.1), (.05, .05, .2)], [.045, .055, .06], 'oakv', 8, tint=(.8, .62, .45), d=.5); T.box((.06, -.02, -.35), (.055, .40, 1.3), 'oakv', tint=(.7, .55, .4), d=.4); T.box((-.38, 0, 1.98), (.8, .05, .05), 'oakv', tint=(.85, .66, .48), d=.6)
for (x, y, rz) in ((.95, 6.9, .1), (-.75, 7.0, -.15), (.0, 7.9, 1.5)):
    with T.at(x * .8, y, .10, rz=rz): T.box((0, 0, .17), (.62, .34, .30), 'oakv', tint=tone((.62, .46, .32))); T.lathe([(.18, .32), (.17, .38)], 'oakv', 4) if 0 else None; T.box((0, 0, .335), (.66, .38, .035), 'oakv', tint=(.7, .52, .36)); [T.box((q, 0, .18), (.035, .355, .32), 'steel', tint=(.4, .36, .33), d=.4) for q in (-.2, .2)]
with T.at(-.42, -2.75, .10): T.lathe([(.0, .0), (.21, .02), (.255, .32), (.21, .60), (.205, .64), (.20, .62), (.0, .62)], 'oakv', 18, tint=(.75, .55, .36)); [T.lathe([(r + .004, h - .02), (r + .010, h), (r + .004, h + .02)], 'steel', 18, tint=(.45, .4, .36), d=.4) for r, h in ((.222, .52), (.250, .40), (.250, .24), (.222, .10))]
for (x, y) in ((.55, 5.55), (-.6, 5.7), (.40, -5.0)):
    a = np.linspace(0, 2 * math.pi * 5, 90); r = .15 + .035 * np.sin(a * .2); T.tube(np.stack([x + r * np.cos(a), y + r * np.sin(a), .125 + .022 * a / 6.28], 1), .016, 'canvas', 5, tint=(.50, .38, .24), d=.3)
if __name__ == '__main__':
    T.sky = (1, 1, 1); T.done(1536, pad=3).scene().bake(160, 4); T.save('ship', 'sea/')
    if len(sys.argv) > 1: T.preview('/tmp/claude-0/s/331607995696/scratchpad/ship.png', (7.5, -13.5, 5.5), (0, -1.5, .9), 34, 1100, 800, 40)
    O = Set(); O.tube([(-.4, 0, 0), (1.9, 0, 0), (4.0, 0, 0)], [.036, .040, .030], 'oakv', 9, tint=(.98, .78, .56)); x = np.linspace(3.85, 4.95, 9); w = np.array([.03, .06, .095, .115, .122, .124, .122, .115, .09]); th = np.array([.028, .02, .016, .014, .012, .011, .010, .009, .006])
    for i in range(8):
        c = (.80, .78, .70) if 5 <= i < 6 else (.60, .03, .04) if i >= 2 else (.95, .76, .55)
        for s in (1, -1): O.quad((x[i], s * th[i], -w[i]), (x[i + 1], s * th[i + 1], -w[i + 1]), (x[i + 1], s * th[i + 1], w[i + 1]), (x[i], s * th[i], w[i]), 'driftwood' if i >= 2 else 'oakv', hint=(0, s, 0), tint=np.array(c) * (1.9 if i >= 2 else 1))
        for s in (1, -1): O.quad((x[i], -th[i], s * w[i]), (x[i + 1], -th[i + 1], s * w[i + 1]), (x[i + 1], th[i + 1], s * w[i + 1]), (x[i], th[i], s * w[i]), 'oakv', hint=(0, 0, s), tint=c)
    O.sky = (1, 1, 1); O.done(128).scene().bake(64, 2).save('oar', 'sea/')
