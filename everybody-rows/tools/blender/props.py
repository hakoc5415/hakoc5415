"""Everything that is not a building or a person -> out/props.bin: per-vertex colour, finish and baked contact shading"""
import sys, json, struct, time; t0 = time.time()
from cars import *
from mathutils.bvhtree import BVHTree
def more():
    MATS.update(oak=plain('oak', (.27, .15, .07), .6), oakD=plain('oakD', (.15, .078, .035), .6), oakL=plain('oakL', (.40, .25, .125), .6), gold=simple('gold', (.95, .62, .16), .22, 1), sail=simple('sail', (.70, .66, .58), .9), ironD=simple('ironD', (.09, .09, .10), .45, .8), eye=simple('eye', (1, .55, .08), .2, 0, 3), skinD=simple('skinD', (.80, .70, .52), .7), leather=simple('leather', (.20, .09, .035), .6), cheese=simple('cheese', (.50, .23, .07), .45), leaf=simple('leaf', (.05, .12, .03), .8), lampG=simple('lampG', (.03, .055, .045), .45, .5), glow=simple('glow', (1, .80, .50), .4, 0, 5), sigY=simple('sigY', (.80, .50, .02), .5), sR=simple('sR', (1, .05, .03), .3, 0, 5), sG=simple('sG', (.05, 1, .45), .3, 0, 5), signG=simple('signG', (.01, .22, .11), .5), navyC=simple('navyC', (.01, .02, .10), .8))
def tube2(pts, rad, m, seg=10, squash=1.):
    V, F = [], []; pts = np.array(pts, float); n = len(pts)
    for i, p in enumerate(pts):
        t = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]; t /= np.linalg.norm(t); a = np.array([1., 0, 0]); b = np.cross(t, a); b /= np.linalg.norm(b) + 1e-9
        for j in range(seg): q = 2 * math.pi * j / seg; V.append(p + rad[i] * (a * math.cos(q) * squash + b * math.sin(q)))
    F = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)] + [tuple(range(seg))[::-1], tuple((n - 1) * seg + j for j in range(seg))]; return ob('tube', V, F, m)
SL, SW = 10.5, 2.05           # half length, half beam
def hull(u, k):               # u -1 stern .. 1 prow, k 0 keel .. 1 gunwale
    a = abs(u); fine = (1 - a ** 2.3) ** .75; sheer = 1.02 + 1.35 * a ** 3.4; keel = -.34 + 1.05 * a ** 5; x = SW * fine * (math.sin(k * 1.25) / math.sin(1.25)) ** .72; return np.array([x + .03, u * SL, keel + (sheer - keel) * k ** 1.35])
def ship():
    ns, nk = 44, 9; R = random.Random(2)
    for s in (1, -1):
        for k in range(nk):   # overlapping planks
            m = ('oak', 'oakD', 'oak', 'oakL')[R.randrange(4)] if k < nk - 1 else 'oakD'; V, F = [], []
            for i in range(ns + 1):
                u = -1 + 2 * i / ns; a, b = hull(u, k / nk), hull(u, min(1, (k + 1.12) / nk)); d = b - a; nrm = np.array([d[2], 0, -d[0]]); nrm /= np.linalg.norm(nrm) + 1e-9
                for p, q in ((a, .032), (b, .012), (b, -.028), (a, -.006)): v = p + nrm * q; V.append((v[0] * s, v[1], v[2]))
            for i in range(ns):
                for j in range(4): F.append((i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j))
            o = ob('plank', V, F, m, 0, False)
        for i in range(17):   # ribs
            u = -.80 + 1.6 * i / 16; pts = [hull(u, k) * [s, 1, 1] - np.array([s * .05, 0, 0]) for k in np.linspace(.05, .98, 8)]; tube2([(p[0], p[1], p[2]) for p in pts], [.045] * 8, 'oakD', 5)
        for i in range(12):   # shields on the rail
            u = -.60 + 1.2 * i / 11; p = hull(u, .93); c = ('redP', 'navyC', 'whiteP')[i % 3]; cy((s * (p[0] + .085), p[1], p[2] - .10), .36, .05, c, 'x', 22); cy((s * (p[0] + .125), p[1], p[2] - .10), .11, .09, 'ironD', 'x', 12, .05 if s > 0 else .11); cy((s * (p[0] + .075), p[1], p[2] - .10), .385, .03, 'ironD', 'x', 22)
    for i in range(9): u = -.62 + 1.24 * i / 8; w = hull(u, .62)[0]; bx((0, u * SL, .44), (2 * w, .30, .06), 'oakL', bev=.012)
    V = []; [V.extend([(-hull(u, .34)[0], u * SL, .10), (hull(u, .34)[0], u * SL, .10)]) for u in np.linspace(-.84, .84, 13)]; ob('floor', V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(12)], 'oak', 0, False)
    for e in (1, -1):         # stems curling up into the dragon and the tail
        q = np.linspace(0, 1, 26); y = SL * .955 + .95 * np.sin(q * 1.9); z = -.05 + 2.4 * q + 1.9 * q ** 2.2 if e > 0 else -.05 + 2.4 * q + 1.0 * q ** 2.2; y = y - (.0 if e > 0 else .55 * q ** 3); tube2(np.stack([0 * q, e * y, z], 1), .19 - .085 * q, 'oakD', 10, .62)
        if e < 0: a = np.linspace(0, 5.6, 26); cx, cz = -(SL * .955 + .95 * math.sin(1.9) - .55) + .0, z[-1]; tube2(np.stack([0 * a, cx + .42 - .42 * np.cos(a) * (1 - a / 8), cz + .42 * np.sin(a) * (1 - a / 8)], 1), .10 * (1 - a / 8), 'gold', 8, .8)
    # dragon head, looking ahead
    hy, hz = SL * .955 + .95 * math.sin(1.9), 4.22; st = [(-.30, .13, .10, .16), (-.05, .19, .18, .20), (.22, .20, .19, .17), (.48, .15, .13, .11), (.75, .125, .10, .085), (.98, .11, .085, .06), (1.06, .06, .03, .03)]; V, F = [], []; n = 12
    for y, w, up, dn in st:
        for j in range(n): a = 2 * math.pi * j / n; V.append((w * math.cos(a), hy + y, hz + .10 + .10 * math.sin(y * 3) + (up if math.sin(a) > 0 else dn) * math.sin(a)))
    F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(st) - 1) for j in range(n)] + [tuple(range(n))[::-1], tuple((len(st) - 1) * n + j for j in range(n))]; ob('head', V, F, 'oak', 1)
    V = []; [V.extend([(-w, hy + y, hz - .06 - .12 * y), (w, hy + y, hz - .06 - .12 * y), (w * .8, hy + y, hz - .15 - .16 * y), (-w * .8, hy + y, hz - .15 - .16 * y)]) for y, w in ((.10, .12), (.45, .10), (.86, .055))]; ob('jaw', V, [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(2) for j in range(4)] + [(0, 1, 2, 3), (8, 9, 10, 11)], 'oakD', 0, False)
    for s in (1, -1):
        cy((s * .175, hy + .16, hz + .24), .055, .05, 'eye', 'x', 12); tube2([(s * .14, hy - .05, hz + .30), (s * .26, hy - .28, hz + .42), (s * .30, hy - .55, hz + .62)], [.055, .04, .008], 'gold', 8); tube2([(s * .08, hy + .92, hz + .12), (s * .12, hy + 1.0, hz + .22), (s * .10, hy + .94, hz + .30)], [.03, .024, .006], 'gold', 6)
        for k in range(6): cy((s * (.105 - k * .008), hy + .42 + k * .095, hz + .01 - k * .004), .001, .09, 'whiteP', 'z', 6, .017)
    for k in range(9): t = k / 8; cy((0, hy - .22 - .35 * t ** 2, hz + .24 - 1.25 * t), .09, .20, 'gold', 'y', 8, .008) if False else bx((0, hy - .24 + .30 * math.sin(t * 2.2), hz + .28 - 1.5 * t), (.03, .17, .13), 'gold', rx=.8)
    cy((0, -SL * .80, .62), .42, .62, 'redP', 'z', 26); cy((0, -SL * .80, .945), .435, .05, 'skinD', 'z', 26); cy((0, -SL * .80, .93), .45, .05, 'ironD', 'z', 26); cy((0, -SL * .80, .33), .44, .05, 'ironD', 'z', 26)
def oar(): cy((1.9, 0, 0), .038, 4.6, 'oakL', 'x', 8); bx((4.4, 0, 0), (1.1, .045, .24), 'redP', bev=.015); bx((4.75, 0, 0), (.22, .05, .245), 'whiteP')
def mast(): cy((0, .6, 3.6), .11, 6.6, 'oakD', 'z', 10, .075); cy((0, .45, 6.35), .06, 5.6, 'oakD', 'x', 8)
def fence():
    for x in (0,): 
        bx((x, 0, 1.08), (.035, 2.3, .035), 'steelB'); bx((x, 0, .16), (.035, 2.3, .035), 'steelB'); [bx((x, -1.13 + k * .1614, .62), (.018, .018, .90), 'steelB') for k in range(15)]
        for s in (1, -1): bx((x, s * 1.0, .03), (.62, .05, .03), 'steelB'); bx((x, s * 1.13, .56), (.035, .035, 1.08), 'steelB')
def lamp():
    cy((0, 0, .45), .16, .9, 'lampG', 'z', 12, .11); cy((0, 0, 3.9), .085, 6.2, 'lampG', 'z', 10, .055); q = np.linspace(0, 1, 14); tube2(np.stack([0 * q - 2.1 * np.sin(q * 1.57), 0 * q, 6.9 + 1.15 * np.sin(q * 1.9)], 1)[:, [1, 0, 2]][:, [1, 0, 2]], .05 - .015 * q, 'lampG', 8); bx((-2.35, 0, 7.98), (.75, .30, .14), 'lampG', bev=.04); bx((-2.40, 0, 7.90), (.55, .22, .03), 'glow'); bx((-.02, 0, 4.4), (.06, 1.5, .34), 'signG', bev=.01)
def signal():   # mast arm across the junction with hanging yellow heads
    cy((0, 0, 3.2), .13, 6.4, 'lampG', 'z', 12, .10); tube2([(0, 0, 6.2), (-3.5, 0, 6.65), (-9.2, 0, 6.8)], [.09, .075, .05], 'lampG', 8) if False else None
    bx((-4.7, 0, 6.35), (9.4, .11, .11), 'lampG')
    for x in (-3.6, -6.2, -8.8):
        bx((x, -.02, 5.75), (.36, .26, 1.02), 'sigY', bev=.03); [cy((x, -.17, 6.07 - k * .32), .125, .03, m, 'y', 16) for k, m in enumerate(('black', 'black', 'sG'))]; [cy((x, -.22, 6.10 - k * .32), .145, .14, 'black', 'y', 12) for k in range(0)]
    bx((-1.5, 0, 6.02), (1.9, .05, .40), 'signG')
def hydrant(): cy((0, 0, .30), .13, .56, 'redP', 'z', 14, .115); cy((0, 0, .66), .125, .16, 'redP', 'z', 14, .04); cy((0, 0, .46), .06, .42, 'steelB', 'x', 10); cy((0, 0, .04), .18, .06, 'redP', 'z', 14)
def bin_(): cy((0, 0, .46), .28, .9, 'green2', 'z', 16, .31); cy((0, 0, .93), .33, .05, 'black', 'z', 16)
def steam(): cy((0, 0, .85), .38, 1.7, 'orange', 'z', 20); [cy((0, 0, z), .385, .26, 'whiteP', 'z', 20) for z in (.45, 1.0, 1.52)]; cy((0, 0, .04), .48, .08, 'black', 'z', 20)
def coin():      # krone, with the hole in the middle
    V, F = [], []; n = 28; pr = [(.13, -.035), (.13, .035), (.17, .035), (.20, .022), (.29, .022), (.32, .042), (.36, .042), (.36, -.042), (.32, -.042), (.29, -.022), (.20, -.022), (.17, -.035)]; k = len(pr)
    for i in range(n): a = 2 * math.pi * i / n; V += [(r * math.cos(a), y, r * math.sin(a)) for r, y in pr]
    ob('c', V, [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(n) for j in range(k)], 'gold')
def drum(): cy((0, 0, 0), .40, .50, 'redP', 'z', 24); [cy((0, 0, s * .26), .42, .06, 'gold', 'z', 24) for s in (1, -1)]; [cy((0, 0, s * .285), .39, .03, 'skinD', 'z', 24) for s in (1, -1)]; [bx((.405 * math.cos(a), .405 * math.sin(a), 0), (.02, .02, .5), 'whiteP', rz=a) for a in np.linspace(0, 6.28, 13)[:-1]]
def horn(): q = np.linspace(0, 1, 20); a = q * 2.3; tube2(np.stack([.0 * q, .55 * np.cos(a) - .1, .55 * np.sin(a) - .30], 1), .20 * (1 - q) ** .8 + .035, 'skinD', 14); tube2(np.stack([0 * q[:3], .55 * np.cos(a[:3]) - .1, .55 * np.sin(a[:3]) - .30], 1), [.225, .225, .215], 'gold', 14); tube2(np.stack([0 * q[-3:], .55 * np.cos(a[-3:]) - .1, .55 * np.sin(a[-3:]) - .30], 1), [.07, .06, .05], 'gold', 10)
def cheese(): bx((0, 0, 0), (.62, .42, .36), 'cheese', bev=.03); bx((0, 0, -.02), (.635, .435, .22), 'redP', bev=.01); bx((0, -.222, -.02), (.40, .01, .13), 'whiteP')
KIT.update(ship=ship, oar=oar, mast=mast, fence=fence, lamp=lamp, signal=signal, hydrant=hydrant, bin=bin_, steam=steam, coin=coin, drum=drum, horn=horn, cheese=cheese)
BUD = dict(taxi=4200, sedan=3600, truck=2400, van=2400, bus=2600, ramp=900, barricade=600, jersey=260, cones=560, overhead=700, hotdog=1300, bags=1100, ship=9000, oar=90, fence=300, lamp=420, signal=520, coin=560, drum=520)
def export(name):
    reset(); cmats(); more(); KIT[name](); obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]
    big = [o for o in obs if o.name.startswith('body') and name in ('taxi', 'sedan')]
    for o in big: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = .34; apply(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); m = o.modifiers.new('t', 'TRIANGULATE'); apply(o, 't'); me = o.data
    nt = len(me.polygons)
    vi = np.zeros(nt * 3, int); me.loops.foreach_get('vertex_index', vi); N = np.zeros(nt * 9, np.float32); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3); P = np_co(o)[vi]; mi = np.zeros(nt, int); me.polygons.foreach_get('material_index', mi)
    prop = []
    for m in me.materials:
        b = m.node_tree.nodes['Principled BSDF']; c = b.inputs[0]; col = c.default_value[:3] if not c.links else [n for n in m.node_tree.nodes if n.type == 'RGB'][0].outputs[0].default_value[:3]; rough = b.inputs['Roughness'].default_value; prop.append([*[max(0, x) ** (1 / 2.2) for x in col], rough, b.inputs['Metallic'].default_value, min(b.inputs['Emission Strength'].default_value / 6, 1), .5 if b.inputs['Coat Weight'].default_value > 0 else 0])
    prop = np.array(prop)[np.repeat(mi, 3)]
    key = np.concatenate([np.round(P * 2000), np.round(N * 30), np.round(prop * 255)], 1); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); P, N, prop = P[first], N[first], prop[first]
    # contact shading: rays against itself and the ground
    air = name in ('coin', 'drum', 'horn', 'cheese', 'oar'); tr = BVHTree.FromPolygons([tuple(v) for v in np_co(o)], [tuple(p.vertices) for p in me.polygons]); rng = np.random.default_rng(1); D_ = rng.normal(size=(40, 3)); D_ /= np.linalg.norm(D_, axis=1, keepdims=True); ao = np.zeros(len(P))
    if not air:
        Vec = mathutils.Vector
        for i in range(len(P)):
            n = N[i]; h = 0; w = 0; org = Vec(P[i] + n * .012)
            for d in D_:
                q = d + n * 1.05; q /= np.linalg.norm(q) + 1e-9; w += 1; r = tr.ray_cast(org, Vec(q), 1.6)
                if r[0] is not None: h += 1 - .4 * r[3] / 1.6
                elif q[2] < 0 and name != 'ship' and -P[i][2] / q[2] < 1.4: h += .55
            ao[i] = h / w
    Q = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1).astype(np.float32); M = np.stack([N[:, 0], N[:, 2], -N[:, 1], 0 * N[:, 0]], 1); info = dict(verts=len(P), idx=len(inv), box=[Q.min(0).round(3).tolist(), Q.max(0).round(3).tolist()])
    blob = Q.tobytes() + (M * 127).round().astype(np.int8).tobytes() + (np.concatenate([prop[:, :3], 1 - ao[:, None]], 1) * 255).round().clip(0, 255).astype(np.uint8).tobytes() + (np.stack([prop[:, 3], prop[:, 4], prop[:, 5], prop[:, 6]], 1) * 255).round().clip(0, 255).astype(np.uint8).tobytes(); ix_ = inv.astype(np.uint16).tobytes(); ix_ += b'\0' * (-len(ix_) % 4); print(name, 'tris', nt, 'verts', len(P), info['box'], round(time.time() - t0, 1), flush=True); return info, blob + ix_
names = sys.argv[2:] or list(KIT); info, blob = {}, b''
for n in names:
    if n == 'mast': continue
    i, b = export(n); i['at'] = len(blob); info[n] = i; blob += b
h = json.dumps(info).encode(); h += b' ' * (-len(h) % 4); open('/root/work/out/' + sys.argv[1], 'wb').write(struct.pack('<I', len(h)) + h + blob)
