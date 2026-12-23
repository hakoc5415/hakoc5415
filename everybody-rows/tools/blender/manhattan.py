"""Manhattan from the harbour at sunset, path traced once: real street grid, the towers everybody knows, lights coming on."""
from land import *
W, HH, SPP, NAME = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; S = fresh(); R = np.random.default_rng(12)
class M:
    def __init__(s): s.V, s.F, s.K, s.U, s.C = [], [], [], [], []
    def quad(s, p, m, uv, c): i = len(s.V); s.V += [tuple(q) for q in p]; s.F.append((i, i + 1, i + 2, i + 3)); s.K.append(m); s.U += uv; s.C += [c] * 4
    def ring(s, a, b, z0, z1, m, c, u0=0.):
        n = len(a); u = u0
        for i in range(n): j = (i + 1) % n; w = math.dist(a[i], a[j]); s.quad([(*a[i], z0), (*a[j], z0), (*b[j], z1), (*b[i], z1)], m, [(u, z0), (u + w, z0), (u + w, z1), (u, z1)], c); u += w
    def cap(s, a, z, m, c):
        for i in range(1, len(a) - 1): s.quad([(*a[0], z), (*a[i], z), (*a[i + 1], z), (*a[i + 1], z)], m, [(0, 0)] * 4, c)
    def block(s, cx, cy, w, d, z0, z1, m, c, rot=0., top=True):
        q = [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]; k, l = math.cos(rot), math.sin(rot); a = [(cx + k * x - l * y, cy + l * x + k * y) for x, y in q]; s.ring(a, a, z0, z1, m, c, R.uniform(0, 400)); top and s.cap(a, z1, 3, c); return a
T = M(); STONE, BRICK, GLASS = 0, 1, 2; warm = lambda: tuple(np.array((.42, .36, .29)) * R.uniform(.7, 1.25)); red = lambda: tuple(np.array((.27, .15, .10)) * R.uniform(.7, 1.3)); blue = lambda: tuple(np.array((.10, .13, .16)) * R.uniform(.7, 1.5))
def tower(cx, cy, w, d, h, kind=None):
    k = kind if kind is not None else R.choice([STONE, BRICK, GLASS], p=[.36, .20, .44]); c = (warm, red, blue)[k](); rot = .5 if cy < 2750 and cx < 420 else 0.
    if k == GLASS or h < 50: T.block(cx, cy, w, d, 0, h, k, c, rot); T.block(cx, cy, w * .45, d * .45, h, h + R.uniform(4, 11), 3, c, rot)
    else:   # the law asked for steps
        z = 0; n = R.integers(2, 5); f = np.sort(R.uniform(.35, 1, n - 1)); lv = list(f * h) + [h]
        for z1 in lv: T.block(cx, cy, w, d, z, z1, k, c, rot); z = z1; q = R.uniform(.62, .86); w *= q; d *= q
        if R.random() < .16: a = [(cx - w / 2, cy - d / 2), (cx + w / 2, cy - d / 2), (cx + w / 2, cy + d / 2), (cx - w / 2, cy + d / 2)]; T.ring(a, [(cx, cy)] * 4, z, z + w * R.uniform(.7, 1.5), 4, (.20, .30, .25))
shore = lambda y: (-330 - 210 * smooth(1700, 2700, y) - 160 * smooth(2700, 4200, y), 390 + 420 * smooth(1700, 2600, y) + 160 * smooth(2600, 3300, y) - 230 * smooth(3600, 5200, y))
taken = []
def free(x, y, r): return all(math.hypot(x - a, y - b) > r + c for a, b, c in taken)
def mark(x, y, r): taken.append((x, y, r))
# One World Trade: a square that turns by the top
x, y, w = -168, 2140, 31.; mark(x, y, 62); c = (.13, .18, .23); q0 = [(x - w, y - w), (x + w, y - w), (x + w, y + w), (x - w, y + w)]; T.ring(q0, q0, 0, 56, GLASS, c); e = w * 1.0; t = [(x, y - e), (x + e, y), (x, y + e), (x - e, y)]
for i in range(4): j = (i + 1) % 4; T.quad([(*q0[i], 56), (*q0[j], 56), (*t[i], 417), (*t[i], 417)], GLASS, [(0, 56), (2 * w, 56), (w, 417), (w, 417)], c); T.quad([(*q0[j], 56), (*t[j], 417), (*t[i], 417), (*t[i], 417)], GLASS, [(w, 56), (2 * w, 417), (0, 417), (0, 417)], c)
T.cap(t, 417, 3, c); T.block(x, y, 12, 12, 417, 427, 3, c); T.ring([(x + 2.4 * math.cos(a), y + 2.4 * math.sin(a)) for a in np.arange(6) * math.pi / 3], [(x + .5 * math.cos(a), y + .5 * math.sin(a)) for a in np.arange(6) * math.pi / 3], 427, 541, 3, (.6, .6, .6))
def steps(x, y, L, k, c, r):
    mark(x, y, r); z = 0
    for w, d, h in L: T.block(x, y, w, d, z, h, k, c); z = h
steps(150, 4550, [(129, 57, 25), (105, 52, 85), (72, 46, 110), (58, 41, 260), (48, 34, 305), (40, 28, 320), (22, 22, 340)], STONE, (.50, .45, .38), 90); T.ring([(150 + 9 * math.cos(a), 4550 + 9 * math.sin(a)) for a in np.arange(8) * math.pi / 4], [(150 + 3 * math.cos(a), 4550 + 3 * math.sin(a)) for a in np.arange(8) * math.pi / 4], 340, 381, 5, (1, .9, .75)); T.block(150, 4550, 2.4, 2.4, 381, 443, 3, (.5, .5, .5))    # Empire State
steps(430, 4950, [(60, 60, 60), (46, 46, 110), (33, 33, 215), (30, 30, 235)], STONE, (.52, .50, .46), 60)                                                    # Chrysler with its shining crown
for i in range(7): w0, w1 = 28 * (1 - i / 7.5), 28 * (1 - (i + 1) / 7.5); a = [(430 + sx * w0 / 2, 4950 + sy * w0 / 2) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; b = [(430 + sx * w1 / 2, 4950 + sy * w1 / 2) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; T.ring(a, b, 235 + i * 7.5, 242.5 + i * 7.5, 5, (.9, .85, .75))
T.block(430, 4950, 1.8, 1.8, 285, 319, 3, (.6, .6, .6)); steps(290, 5450, [(28.5, 28.5, 426)], STONE, (.62, .60, .56), 40); steps(120, 5480, [(24, 32, 435)], GLASS, (.12, .16, .20), 40); steps(-150, 5350, [(40, 45, 300), (34, 30, 472)], GLASS, (.14, .18, .22), 50)
steps(205, 1985, [(46, 60, 120), (36, 44, 190), (26, 30, 235)], STONE, (.44, .39, .32), 45); a = [(205 + s1 * 13, 1985 + s2 * 15) for s1, s2 in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; T.ring(a, [(205, 1985)] * 4, 235, 283, 4, (.16, .36, .29)); steps(-20, 2230, [(60, 60, 100), (30, 32, 205)], STONE, (.58, .54, .46), 45); a = [(-20 + s1 * 15, 2230 + s2 * 16) for s1, s2 in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; T.ring(a, [(-20, 2230)] * 4, 205, 241, 4, (.18, .38, .30))
for x, y, w, d, h in ((-250, 2020, 48, 44, 226), (-300, 2090, 46, 46, 197), (-255, 2190, 50, 44, 226), (-90, 2090, 44, 52, 298), (-110, 2235, 40, 46, 329), (330, 2050, 34, 40, 290), (90, 1900, 50, 44, 226), (270, 1830, 60, 36, 195), (60, 2080, 48, 50, 227), (130, 2120, 40, 40, 248), (-60, 5050, 60, 50, 366), (-320, 4780, 58, 52, 387), (-390, 4700, 50, 44, 308), (560, 4700, 40, 60, 246), (330, 4800, 52, 48, 427), (-30, 4900, 44, 48, 226)): tower(x, y, w, d, h, GLASS if h > 280 else None); mark(x, y, max(w, d) * .72)
for y in np.arange(1720, 5700, 62):
    a, b = shore(y)
    for x in np.arange(a, b, 58):
        px, py = x + R.uniform(-8, 8), y + R.uniform(-7, 7); w, d = R.uniform(28, 48), R.uniform(28, 50)
        if not free(px, py, 24): continue
        dn = math.exp(-((px - 60) / 260) ** 2 - ((py - 2080) / 330) ** 2); mid = math.exp(-((px - 60) / 430) ** 2 - ((py - 4850) / 620) ** 2); h = 16 + 26 * R.random() ** 2 + dn * R.uniform(40, 200) + mid * R.uniform(35, 215) * R.choice([1, 1, 1.25]); tower(px, py, w, d, h)
# Brooklyn and Jersey low on both sides, the piers, a ferry's worth of quay
for y in np.arange(1900, 4600, 85):
    for x in np.arange(1050, 2300, 80): T.block(x + R.uniform(-15, 15), y, R.uniform(35, 62), R.uniform(35, 62), 0, 9 + 16 * R.random() + (R.random() < .06) * R.uniform(40, 130), BRICK, red())
    for x in np.arange(-2300, -1080, 80): T.block(x + R.uniform(-15, 15), y, R.uniform(35, 62), R.uniform(35, 62), 0, 9 + 18 * R.random() + (R.random() < .10) * R.uniform(50, 170), R.choice([BRICK, GLASS]), red())
T.block(20, 3700, 1500, 4200, -4, 3.2, 3, (.10, .11, .08)); T.block(1700, 3200, 1400, 3000, -4, 3.2, 3, (.10, .11, .08)); T.block(-1720, 3200, 1360, 3000, -4, 3.2, 3, (.10, .11, .08))
def stage(name, kind):
    n = N(name); uv = n.new('ShaderNodeUVMap').outputs[0]; col = n.new('ShaderNodeVertexColor', layer_name='c').outputs[0]
    if kind in ('top', 'copper', 'crown'):
        n.link(col, n.b.inputs[0])
        if kind == 'crown': n.b.inputs['Metallic'].default_value = .9; n.b.inputs['Roughness'].default_value = .25; n.link(col, n.b.inputs['Emission Color']); n.b.inputs['Emission Strength'].default_value = .9
        return n.m
    fw, fh, ww, wh = dict(stone=(3.1, 3.7, .42, .56), brick=(2.9, 3.2, .40, .50), glass=(1.7, 3.9, .88, .78))[kind]; sp = n.new('ShaderNodeSeparateXYZ'); n.link(uv, sp.inputs[0]); u, v = n.f('DIVIDE', sp.outputs[0], fw), n.f('DIVIDE', sp.outputs[1], fh); fu, fv = n.f('FRACT', u), n.f('FRACT', v); inw = n.f('MULTIPLY', n.f('LESS_THAN', n.f('ABSOLUTE', n.f('SUBTRACT', fu, .5)), ww / 2), n.f('LESS_THAN', n.f('ABSOLUTE', n.f('SUBTRACT', fv, .5)), wh / 2)); cb = n.new('ShaderNodeCombineXYZ'); n.link(n.f('FLOOR', u), cb.inputs[0]); n.link(n.f('FLOOR', v), cb.inputs[1]); wn = n.new('ShaderNodeTexWhiteNoise', noise_dimensions='2D'); n.link(cb.outputs[0], wn.inputs[0]); ob = n.new('ShaderNodeCombineXYZ'); n.link(n.f('FLOOR', n.f('DIVIDE', u, 9.)), ob.inputs[0]); n.link(n.f('FLOOR', v), ob.inputs[1]); w2 = n.new('ShaderNodeTexWhiteNoise', noise_dimensions='2D'); n.link(ob.outputs[0], w2.inputs[0]); lit = n.f('MULTIPLY', inw, n.f('GREATER_THAN', n.f('ADD', n.f('MULTIPLY', wn.outputs[0], .6), n.f('MULTIPLY', w2.outputs[0], .55)), 1.0 if kind != 'glass' else .97)); c = n.mix(inw, col, (.16, .20, .24) if kind == 'glass' else (.06, .07, .08)); n.link(c, n.b.inputs[0]); n.link(n.mix(wn.outputs[0], (1, .62, .30), (1, .84, .62)), n.b.inputs['Emission Color']); n.link(n.f('MULTIPLY', lit, 1.1), n.b.inputs['Emission Strength']); n.link(n.f('SUBTRACT', .75, n.f('MULTIPLY', inw, .68)), n.b.inputs['Roughness']); n.b.inputs['Specular IOR Level'].default_value = .5; n.link(n.f('MULTIPLY', inw, .55 if kind == 'glass' else .25), n.b.inputs['Metallic']); return n.m
T.V = [(x - 1050 * float(smooth(2600, 4300, y)) * (abs(x) < 900), y, z) for x, y, z in T.V]; me = bpy.data.meshes.new('city'); me.from_pydata(T.V, [], T.F); l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.array(T.U, np.float32).ravel()); ca = me.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); ca.data.foreach_set('color', np.concatenate([np.array(T.C, np.float32), np.ones((len(T.C), 1), np.float32)], 1).ravel()); [me.materials.append(stage(k, k)) for k in ('stone', 'brick', 'glass', 'top', 'copper', 'crown')]; me.polygons.foreach_set('material_index', T.K); me.update(); o = bpy.data.objects.new('city', me); S.collection.objects.link(o); print('buildings', len(T.F))
w = ground(np.zeros((2, 2)), 9000., -4500., -400., 'water'); m = N('w'); m.b.inputs[0].default_value = (.02, .04, .05, 1); m.b.inputs['Roughness'].default_value = .2; w.data.materials.append(m.m); w.visible_camera = False
K = float(os.environ.get('SKYK', '.376')); s = np.load('/root/work/out/w/sun_coast.npy')[:3]; light(S, 'coast', K, tuple(s / np.linalg.norm(s)), 9., (1, .60, .30), 1.); a = shot(S, (0, 100, 6.), (-30, 30, -.5, 15), W, HH, f'/root/work/out/w/{NAME}.exr', SPP); np.save(f'/root/work/out/w/{NAME}.npy', a); tone_png(a, f'/tmp/claude-0/s/331607995696/scratchpad/{NAME}.png', (1., .72, .45))
