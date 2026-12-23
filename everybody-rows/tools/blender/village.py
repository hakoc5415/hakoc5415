"""The harbour they leave from: a timber quay, red boathouses on stilts, a skerry with its lighthouse, boats, fish racks. x across, y ahead, z up, water at 0."""
import sys; from lm import *; from terrain import noise, envexr
R = np.random.default_rng(11); T = Set(); RED, WHITE, OCHRE, GREY = (.62, .085, .055), (1.12, 1.12, 1.06), (.95, .62, .18), (.62, .60, .56)
def window(w, h, panes=(2, 3), frame=WHITE, sill=True, lit=0.):
    """in the wall plane x (right) z (up), looking out along -y"""
    t = .07; T.quad((-w / 2, .05, 0), (w / 2, .05, 0), (w / 2, .05, h), (-w / 2, .05, h), 'glass', hint=(0, -1, 0), tint=(1, 1, 1) if not lit else (6, 4, 2), em=lit, d=.4)
    for s in (-1, 1): T.box((s * (w / 2 + .05), -.012, h / 2), (.12, .06, h + .22), 'flat', tint=frame, d=.7)
    T.box((0, -.012, h + .05), (w + .30, .07, .13), 'flat', tint=frame, d=.7); T.box((0, -.03, -.05), (w + .28, .12, .08), 'flat', tint=frame, d=.7)
    for i in range(1, panes[0]): T.box((-w / 2 + w * i / panes[0], .025, h / 2), (.05, .05, h), 'flat', tint=frame, d=.5)
    for i in range(1, panes[1]): T.box((0, .025, h * i / panes[1]), (w, .05, .045), 'flat', tint=frame, d=.5)
def house(L, W, wall, roof, colour, trim=WHITE, mat='boards', door=None, wins=1, roofm='slates', gable_win=True, chimney=False, eave=.38):
    """gables at y = +-L/2, ridge along y"""
    hw, hl = W / 2, L / 2; n = max(1, int(L / 2.6)); tn = lambda: np.array(colour) * R.uniform(.92, 1.08)
    for s in (-1, 1):   # long walls
        with T.at(s * hw, 0, 0, rz=s * math.pi / 2): 
            T.quad((-hl, 0, 0), (hl, 0, 0), (hl, 0, wall), (-hl, 0, wall), mat, hint=(0, -1, 0), tint=tn())
            for i in range(n if wins else 0):
                with T.at(-hl + L * (i + .5) / n, 0, wall * .36): window(.85, 1.05, (2, 3), trim)
    for s in (-1, 1):   # gables
        with T.at(0, s * hl, 0, rz=0 if s < 0 else math.pi):
            c = tn(); T.quad((-hw, 0, 0), (hw, 0, 0), (hw, 0, wall), (-hw, 0, wall), mat, hint=(0, -1, 0), tint=c); T.tris([[(-hw, 0, wall), (hw, 0, wall), (0, 0, wall + roof)]], [[(-hw, wall), (hw, wall), (0, wall + roof)]], mat, tint=c)
            if door and s < 0:
                w, h = door; T.quad((-w / 2, -.03, 0), (w / 2, -.03, 0), (w / 2, -.03, h), (-w / 2, -.03, h), 'boards', hint=(0, -1, 0), tint=trim if R.random() < .4 else np.array(colour) * .55); [T.box((q * (w / 2 + .06), -.05, h / 2), (.13, .08, h + .12), 'flat', tint=trim) for q in (-1, 1)]; T.box((0, -.05, h + .06), (w + .25, .08, .13), 'flat', tint=trim); T.box((0, -.06, h * .5), (.06, .06, h), 'flat', tint=np.array(trim) * .8)
            if gable_win:
                with T.at(0, 0, wall + roof * .12): window(.75, .85, (2, 2), trim)
            if not door or s > 0:
                for q in (-1, 1):
                    with T.at(q * W * .25, 0, wall * .34): window(.8, 1.05, (2, 3), trim)
            for q in (-1, 1): a, b = V3(q * (hw + eave * .9), -.16, wall - eave * .9 * roof / hw), V3(0, -.16, wall + roof); d = b - a; T.box((a + b) / 2, (np.linalg.norm(d) + .06, .035, .20), 'flat', tint=trim) if False else T.quad(a - V3(0, 0, .16), b - V3(0, 0, .16), b + V3(0, 0, .05), a + V3(0, 0, .05), 'flat', hint=(0, -1, 0), tint=trim)
            for q in (-1, 1): T.box((q * (hw + .01), -.01, wall / 2), (.14, .06, wall), 'flat', tint=trim)
    sl = math.hypot(hw, roof); e = eave / hw
    for s in (-1, 1):
        a, b = V3(s * hw * (1 + e), -hl - .30, wall - roof * e), V3(s * hw * (1 + e), hl + .30, wall - roof * e); c, d = V3(0, hl + .30, wall + roof), V3(0, -hl - .30, wall + roof); up = V3(0, 0, .11); uv = [(0, 0), (L + .6, 0), (L + .6, sl * (1 + e)), (0, sl * (1 + e))]; T.quad(a + up, b + up, c + up, d + up, roofm, uv=uv, hint=(s * .3, 0, 1), tint=(1.05, 1.05, 1.08) if roofm == 'slates' else (.62, .75, .30)); T.quad(a, b, c, d, 'boards', uv=[(q[1], q[0]) for q in uv], hint=(-s * .3, 0, -1), tint=(.55, .5, .45), d=.5); T.quad(a - V3(0, 0, .05), b - V3(0, 0, .05), b + up, a + up, 'flat', hint=(s, 0, 0), tint=np.array(trim) * .9, d=.6)
    T.box((0, 0, wall + roof + .13), (.26, L + .6, .06), 'iron', tint=(1, 1, 1))
    if chimney: T.box((.0, L * .18, wall + roof + .45), (.62, .75, 1.3), 'brickred', tint=(.8, .75, .72)); T.box((0, L * .18, wall + roof + 1.13), (.74, .87, .10), 'conc', tint=(.7, .7, .7))
def quay(x0, x1, y0, y1, z=1.25, tone=1.):
    w = .165; n = int((y1 - y0) / w)
    for i in range(n): T.box(((x0 + x1) / 2 + R.uniform(-.05, .05), y0 + (i + .5) * w, z - .03), (x1 - x0 + R.uniform(-.02, .10), w - .014, .06), 'driftwood', uv0=R.uniform(0, 4, 2), tint=np.array((.80, .76, .70)) * R.uniform(.72, 1.12) * tone, faces='xXyYZ' if i % 1 == 0 else 'Z', d=1.1)
    for x in np.arange(x0 + .25, x1, 1.9): T.box((x, (y0 + y1) / 2, z - .16), (.16, y1 - y0, .20), 'driftwood', tint=(.5, .46, .42), d=.5)
    for y in np.arange(y0 + .4, y1, 2.6):
        for x in (x0 + .18, x1 - .18):
            with T.at(x, y, 0): T.lathe([(.13, -2.2), (.135, z - .1 if x > x0 + 1 else z - .1)], 'darkplank', 9, tint=(.85, .85, .80), d=.7); T.lathe([(.139, -2.2), (.142, -.1), (.139, .28)], 'moss', 9, tint=(.30, .42, .30), d=.4)
def bollard(x, y, z):
    with T.at(x, y, z): T.lathe([(.14, 0), (.12, .06), (.10, .30), (.15, .38), (.15, .43), (0, .46)], 'iron', 14)
def boat(L, W, colour, inside=(.95, .78, .55)):
    """a small clinker rowing boat"""
    f = lambda u, k: V3(W / 2 * max(1 - abs(u) ** 2.4, 0) ** .7 * math.sin(k * 1.3) / math.sin(1.3), u * L / 2, -.10 + .42 * k + .28 * abs(u) ** 3 + .10 * abs(u) ** 6 * (1 - k)); us = np.linspace(-1, 1, 23)
    for s in (-1, 1):
        for j in range(5):
            P = np.array([[f(u, j / 5) * [s, 1, 1] + V3(s * .018, 0, 0), f(u, (j + 1.12) / 5) * [s, 1, 1]] for u in us]); U = np.stack([np.repeat(us[:, None] * L / 2, 2, 1), np.repeat([[0, .16]], 23, 0)], -1) + j; T.grid(P, U, 'grain', hint=(s, 0, -.2), tint=np.array(colour) if j < 4 else np.array(WHITE) * .9, d=.8); T.grid(P - V3(s * .03, 0, -.004), U, 'grain', hint=(-s, 0, .5), tint=inside, d=.8)
        T.sweep([(-.03, -.02), (-.03, .03), (.03, .03), (.03, -.02)], [f(u, 1) * [s, 1, 1] for u in us], 'oak', smooth=False, tint=(.9, .85, .8))
    for u in (-.5, 0, .45): T.box((0, u * L / 2, .20), (W * .92 * (1 - abs(u) ** 2.4) ** .7, .22, .03), 'oak', tint=(1, .95, .9))
# ===== left: the quay and three boathouses, a store behind them
quay(-11.6, -7.4, 2, 62); [bollard(-7.75, y, 1.25) for y in (8, 20, 32, 44, 56)]
for y, L, W, c, dr in ((14.5, 7.5, 6.4, RED, (2.4, 2.5)), (24.8, 8.5, 7.0, (.95, .60, .17), (1.6, 2.3)), (35.6, 7.5, 6.6, RED, (2.6, 2.5)), (46.8, 9.0, 7.4, RED, (1.5, 2.2)), (58.5, 8, 7, WHITE, (1.3, 2.2))):
    with T.at(-11.9 - L / 2, y, 1.25, rz=math.pi / 2): house(L, W, 2.75, 2.35, c, WHITE if c is not WHITE else (.10, .22, .30), door=dr, chimney=c is not RED)
    for px in np.arange(-12.3 - L, -11.9, 2.3):
        for q in (-W / 2 + .2, W / 2 - .2):
            with T.at(px, y + q, 0): T.lathe([(.12, -2), (.12, 1.2)], 'darkplank', 8, tint=(.9, .9, .85), d=.4)
for y in (17.6, 31.5, 41.8):   # what lies about on a quay
    with T.at(-10.9, y, 1.25):
        for k in range(R.integers(3, 6)): s = R.uniform(.42, .62); T.box((R.uniform(-.4, .4), k * .52 - 1.1, s / 2 + (0 if k % 3 else 0)), (s * 1.25, s, s), 'driftwood', uv0=R.uniform(0, 3, 2), tint=np.array(((.9, .7, .45), (.75, .72, .68), (.35, .42, .55))[k % 3]) * 1.1)
with T.at(-10.8, 27.8, 1.25): a = np.linspace(0, 2 * math.pi * 6, 110); r = .42 + .05 * np.sin(a * .3); T.tube(np.stack([r * np.cos(a), r * np.sin(a), .03 + .055 * a / 6.28], 1), .032, 'canvas', 6, tint=(.55, .42, .26), d=.4)
for y in (12, 25, 38, 51):
    with T.at(-7.33, y, .55, ry=math.pi / 2): T.lathe([(.20, -.09), (.34, -.09), (.38, 0), (.34, .09), (.20, .09)], 'rubber', 18, tint=(1.4, 1.4, 1.4), d=.6)
# the slope behind, with more houses climbing it
def rock(cx, cy, nx, ny, cell, f, mats, seed=1, d=.35):
    x, y = np.meshgrid(np.arange(nx) * cell, np.arange(ny) * cell); x = x - nx * cell / 2; y = y - ny * cell / 2; r = 1.1 * noise((ny, nx), cell, seed, 1.7, (1.2, 14)); z = f(x, y) + r * np.clip(.35 + f(x, y) * .22, .2, 1.4); P = np.stack([cx + x, cy + y, z], -1); gy, gx = np.gradient(z, cell); s = np.hypot(gx, gy); i = np.arange((ny - 1) * (nx - 1)).reshape(ny - 1, nx - 1); U = np.stack([x + z * .5, y + z * .6], -1); N_ = np.stack([-gx, -gy, np.ones_like(z)], -1); q = lambda A: np.stack([np.stack([A[:-1, :-1], A[:-1, 1:], A[1:, 1:]], 2), np.stack([A[:-1, :-1], A[1:, 1:], A[1:, :-1]], 2)], 2).reshape(-1, 3, A.shape[-1]); zz = q(z[..., None])[..., 0].mean(1); ss = q(s[..., None])[..., 0].mean(1); vis = zz > -.9; g = (ss < .62 + .25 * np.sin(zz * 3)) & (zz > 1.7)
    for m, k, tint in ((mats[0], ~g, None), (mats[1], g, (1.0, 1.25, .75))):
        k = k & vis
        if not k.any(): continue
        t = tint or (1, 1, 1); wet = np.where(zz[k] < .75, .34, 1.)[:, None]; T.tris(q(P)[k], q(U)[k], m, N=q(N_)[k], tint=np.array(t) * wet, d=d)
bank = lambda x, y: np.clip((-(x) - 2) * .34, -2, 30) + 1.0
rock(-34, 34, 52, 74, 1.25, lambda x, y: np.clip((-x + 12 - 3 * np.sin(y * .13)) * .36, -2, 14), ('mossrock', 'grass'), 21)
for x, y, z, L, W, c, a in ((-33, 13, 4.2, 9, 7, WHITE, .2), (-38, 30, 6.2, 10, 7.5, OCHRE, -.15), (-33, 47, 4.4, 8.5, 6.6, RED, .1), (-44, 43, 8.3, 9, 7, WHITE, .3), (-42, 18, 7.6, 8, 6.5, RED, -.2)):
    with T.at(x, y, z, rz=math.pi / 2 + a): T.box((0, 0, -.9), (W + .1, L + .1, 1.9), 'ashlar', tint=(.9, .9, .9)); house(L, W, 3.1, 2.7, c, WHITE if c is not WHITE else (.75, .75, .72), mat='siding', door=(1.1, 2.1), chimney=True, roofm='slates' if c is not RED else 'grass')
# ===== right: a skerry with the light
rock(27, 58, 34, 46, 1.2, lambda x, y: 5.2 - (x / 9.2) ** 2 * 2.2 - (y / 15) ** 2 * 3.6 - 1.2, ('mossrock', 'grass'), 5)
with T.at(24.6, 60, 2.9):
    T.lathe([(2.6, -1.5), (2.55, .5), (2.4, .55), (1.75, .56), (1.62, 2), (1.42, 5), (1.30, 8.2)], 'ashlar', 26, tint=(1.6, 1.62, 1.6)); T.lathe([(1.56, 2.9), (1.44, 5.0)], 'flat', 26, tint=(1.1, .08, .06)); T.lathe([(1.30, 8.2), (1.75, 8.45), (1.80, 8.62), (1.2, 8.63)], 'flat', 26, tint=WHITE); T.lathe([(1.02, 8.63), (1.02, 9.1)], 'flat', 12, tint=(1.1, .08, .06)); T.lathe([(1.0, 9.1), (1.0, 10.5)], 'glass', 12, tint=(3, 3, 3)); T.lathe([(.28, 9.1), (.32, 9.8), (.28, 10.4)], 'flat', 10, tint=(1, .8, .4), em=14); T.lathe([(1.22, 10.5), (1.05, 10.75), (.55, 11.35), (.12, 11.6), (.10, 12.0), (0, 12.05)], 'flat', 16, tint=(1.05, .08, .06))
    for i in range(12): a = i * math.pi / 6; T.box((1.0 * math.cos(a), 1.0 * math.sin(a), 9.8), (.05, .05, 1.4), 'iron', d=.3); T.box((1.70 * math.cos(a), 1.70 * math.sin(a), 9.1), (.035, .035, 1.0), 'iron', d=.2)
    [T.lathe([(1.70, h - .02), (1.72, h), (1.70, h + .02)], 'iron', 26, d=.2) for h in (9.1, 9.6)]
    for a, h in ((-1.8, 2.6), (-2.2, 5.6)):
        with T.at(1.5 * math.cos(a) , 1.5 * math.sin(a), h, rz=a + math.pi / 2): window(.5, .8, (2, 2), WHITE)
with T.at(29.5, 67, 2.3, rz=.4): house(8, 6, 2.9, 2.3, WHITE, (1.1, .08, .06), mat='siding', door=(1, 2.1), chimney=True)
# ===== boats, a small jetty on the right, fish racks
quay(9.6, 12.0, 30, 47, 1.0, .9)
for x, y, rz, L, c in ((-6.1, 11, .04, 4.6, WHITE), (-6.0, 34.5, -.05, 5.2, (.12, .28, .42)), (8.4, 36, 3.1, 4.8, (.95, .62, .18)), (8.5, 43, 3.18, 4.4, RED)):
    with T.at(x, y, .04, rz=rz): boat(L, 1.55, c)
for k in range(5):
    y = 66 + k * 2.6
    for s in (-1, 1): T.tube([(-13 + s * 1.9, y, 1.4), (-13 - s * .25, y, 5.2)], .055, 'driftwood', 6, tint=(.8, .75, .68), d=.4)
for h, x in ((5.0, 0), (4.0, .62), (4.0, -.62), (3.0, 1.15), (3.0, -1.15)): T.tube([(-13 + x, 65.5, h), (-13 + x, 77.4, h)], .045, 'driftwood', 6, tint=(.8, .75, .68), d=.4)
rock(-17, 74, 26, 24, 1.2, lambda x, y: 2.1 - np.clip(x - 8, 0, 99) * .5, ('mossrock', 'grass'), 31)
for x, y, z, h in ((-9.8, 4.5, 1.25, 7.5), (-9.6, 49.5, 1.25, 7.5), (30.5, 58.5, 4.0, 9)):   # flagpoles; the flags themselves move in the game
    with T.at(x, y, z): T.lathe([(.18, 0), (.18, .3), (.055, .32), (.04, h), (0, h + .02)], 'flat', 10, tint=WHITE, d=.5); T.lathe([(0, h - .02), (.09, h + .06), (0, h + .15)], 'gold', 10, tint=(2, 1.5, .6), d=.5)
if __name__ == '__main__':
    K = float(os.environ.get('SKYK', '.1679')); T.sky = envexr('fjord', K); T.sun((.8002, .4255, .4226), 13., (1, .87, .68), .8); W_ = 140.; T.done(1536, pad=2)
    P0 = T.P.copy(); T.scene(); bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 60, 0)); o = bpy.context.object; m = bpy.data.materials.new('w'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.03, .07, .08, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .2; o.data.materials.append(m); bpy.context.view_layer.objects.active = T.o
    T.bake(int(sys.argv[1]), 4).save('village', 'sea/'); T.preview('/tmp/claude-0/s/331607995696/scratchpad/v.png', (2, -12, 6), (-6, 40, 3), 30, 900, 700, 24, -1)
