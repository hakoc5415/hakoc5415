"""Vehicles, modelled as lofted bodies: every station along the length gives a half cross-section, subdivided into smooth panels.
Blender axes as in city.py: +y is the driving direction of the runner; cars here face -y (towards the player) or +y, set in game."""
from city import *
import bmesh
def paint(name, c, rough=.28, coat=1.): m, nt, n, L, b = nodes(name, rough, .0); b.inputs[0].default_value = (*c, 1); b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .04; return m
def simple(name, c, rough=.6, metal=0, em=0):
    m, nt, n, L, b = nodes(name, rough, metal); b.inputs[0].default_value = (*c, 1)
    if em: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = em
    return m
MATS = {}
def cmats():
    MATS.update(yellow=paint('yellow', (.86, .47, .015)), white=paint('white', (.74, .74, .72), .35), blue=paint('blue', (.02, .07, .25)), brownp=paint('brownp', (.13, .055, .02), .4), black=simple('black', (.012, .012, .013), .55), rubber=simple('rubber', (.018, .018, .02), .85), glass=simple('glass', (.010, .013, .016), .04), chrome=simple('chrome', (.70, .70, .72), .12, 1.), alloy=simple('alloy', (.34, .35, .37), .3, 1.),
        head=simple('head', (1., .95, .82), .1, 0, 3.2), tail=simple('tail', (.75, .012, .01), .15, 0, 1.6), amber=simple('amber', (1., .42, .04), .2, 0, 1.6), plate=simple('plate', (.80, .62, .18), .5), roofsign=simple('roofsign', (1, .78, .30), .3, 0, 2.2), trim=simple('trim', (.05, .05, .055), .45), silver=paint('silver', (.42, .44, .46), .25), alu=plain('alu', (.52, .53, .55), .35, .7, .15), green2=paint('green2', (.03, .16, .09), .4), orange=simple('orange', (.90, .20, .02), .5), wood=plain('wood', (.36, .22, .11), .75, 0, .35), whiteP=simple('whiteP', (.78, .78, .76), .55), blueP=simple('blueP', (.03, .10, .38), .5), concB=plain('concB', (.42, .41, .39), .9, 0, .45), redP=simple('redP', (.60, .02, .03), .5), steelB=simple('steelB', (.45, .46, .48), .35, .9), bag=simple('bag', (.02, .02, .023), .28), cloth=simple('cloth', (.62, .03, .04), .85), clothY=simple('clothY', (.85, .60, .06), .85))
def ob(name, V, F, m, sub=0, shade=True):
    o = mesh(name, V, F); o.data.materials.append(MATS[m] if isinstance(m, str) else m)
    if sub: subdiv(o, sub)
    for p in o.data.polygons: p.use_smooth = shade
    return o
def bx(c, s, m, rz=0, bev=.0, rx=0, ry=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=(rx, ry, rz)); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(MATS[m])
    if bev: q = o.modifiers.new('b', 'BEVEL'); q.width = bev; q.segments = 2; apply(o)
    return o
def cy(c, r, h, m, ax='x', seg=20, r2=None):
    bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r if r2 is None else r2, depth=h, location=c, vertices=seg, rotation=dict(x=(0, math.pi / 2, 0), y=(math.pi / 2, 0, 0), z=(0, 0, 0))[ax]); o = bpy.context.object; o.data.materials.append(MATS[m])
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o
def wheel(x, y, r, w=.22, steel=False):
    s = 1 if x > 0 else -1; V, F = [], []; prof = [(.62, .42), (.70, .50), (.93, .50), (1., .36), (1., -.36), (.93, -.5), (.62, -.5)]; n = 26
    for i in range(n):
        a = 2 * math.pi * i / n; [V.append((x + s * w * q, y + r * p * math.cos(a), r + r * p * math.sin(a))) for p, q in prof]
    k = len(prof); F = [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1) for i in range(n) for j in range(k - 1)]; ob('tire', V, F, 'rubber')
    cy((x + s * w * .30, y, r), r * .63, .03, 'black', 'x', 24); cy((x + s * w * .40, y, r), r * .16, .06, 'alloy', 'x', 12)
    if steel: cy((x + s * w * .36, y, r), r * .56, .02, 'alu', 'x', 24)
    else:
        for i in range(5): a = 2 * math.pi * i / 5 + .3; bx((x + s * w * .38, y + math.cos(a) * r * .34, r + math.sin(a) * r * .34), (.03, r * .56, r * .15), 'alloy', rx=a)
def car(body='yellow', suv=1.0, taxi=True):
    """a modern crossover: hood, raked screen, tapering roof"""
    L_ = 4.75; hw = .925
    # station: y (nose at -L/2), sill z, belt z, roof z, half width at sill, belt, roof
    st = [(-2.37, .34, .62, .64, .62, .60, .40), (-2.30, .24, .78, .80, .80, .77, .60), (-2.05, .20, .90, .93, .90, .87, .70), (-1.45, .20, .97, 1.02, .925, .90, .74), (-.98, .20, 1.01, 1.08, .925, .90, .72), (-.80, .20, 1.02, 1.17, .925, .90, .70), (-.18, .20, 1.03, 1.56, .925, .90, .60), (.25, .20, 1.03, 1.63, .925, .90, .62), (.95, .20, 1.04, 1.62, .925, .90, .61), (1.55, .20, 1.05, 1.55, .92, .89, .59), (1.98, .22, 1.06, 1.36, .90, .87, .56), (2.22, .28, 1.04, 1.10, .86, .84, .60), (2.34, .40, .92, .96, .74, .72, .55)]
    st = [(a, b, c, c + (d - c) * suv, e, f, g_) for a, b, c, d, e, f, g_ in st]; V, F, tag = [], [], []; prof = 9
    for y, s, b, r, ws, wb, wr in st:
        m = (s + b) / 2; V += [(0, y, s), (ws * .86, y, s), (ws, y, s + .10), (ws * 1.012, y, m + .06), (wb * 1.0, y, b - .05), (wb * .955, y, b + .012), (wr + (wb * .955 - wr) * .10, y, r - (r - b) * .12), (wr * .72, y, r + .010), (0, y, r + .028)]
    n = len(st)
    for i in range(n - 1):
        for j in range(prof - 1): F.append((i * prof + j, i * prof + j + 1, (i + 1) * prof + j + 1, (i + 1) * prof + j)); tag.append((i, j))
    F.append(tuple(range(prof))); tag.append((-1, 0)); F.append(tuple((n - 1) * prof + j for j in range(prof))[::-1]); tag.append((-2, 0))
    o = ob('body', V, F, body); o.data.materials.append(MATS['glass']); o.data.materials.append(MATS['trim'])
    for p, (i, j) in zip(o.data.polygons, tag):
        if j == 5 and 5 <= i <= 9: p.material_index = 1       # side windows
        if i in (5,) and j in (6, 7): p.material_index = 1     # windscreen
        if i == 9 and j in (6, 7): p.material_index = 1        # rear screen
        if j in (0, 1): p.material_index = 2                   # underside, sills
    # crisp glass edges
    bm = bmesh.new(); bm.from_mesh(o.data); cr = bm.edges.layers.float.get('crease_edge') or bm.edges.layers.float.new('crease_edge')
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.link_faces[0].material_index != e.link_faces[1].material_index: e[cr] = .8
    bm.to_mesh(o.data); bm.free(); m = o.modifiers.new('m', 'MIRROR'); m.use_clip = True; m.merge_threshold = .002; apply(o); subdiv(o, 2)
    for p in o.data.polygons: p.use_smooth = True
    # wheel arches cut out of the panels
    P = np_co(o)
    for wy in (-1.46, 1.42):
        for sx in (1, -1): V2 = cy((sx * .80, wy, .36), .405, .42, 'black', 'x', 28)
    for wy in (-1.46, 1.42):
        for sx in (1, -1): wheel(sx * .835, wy, .345)
    # lamps, grille, plates, mirrors, pillars
    for s in (1, -1):
        bx((s * .60, -2.235, .765), (.40, .16, .11), 'head', rz=s * .30, bev=.03); bx((s * .62, -2.26, .42), (.22, .10, .07), 'head', bev=.02); bx((s * .70, 2.24, .95), (.30, .12, .14), 'tail', rz=-s * .30, bev=.03); bx((s * .845, 2.10, .95), (.05, .22, .10), 'tail', bev=.02)
        bx((s * 1.03, -.66, 1.10), (.20, .10, .15), body, bev=.035); bx((s * 1.03, -.60, 1.10), (.16, .012, .11), 'glass'); bx((s * .905, .38, .85), (.03, .20, .03), 'chrome', bev=.008); bx((s * .905, 1.22, .85), (.03, .20, .03), 'chrome', bev=.008)
        bx((s * .895, .28, 1.28), (.02, .07, .52), 'trim', ry=-s * .42); 
    bx((0, -2.335, .60), (.92, .06, .15), 'trim', bev=.02); [bx((0, -2.37, .555 + k * .045), (.88, .02, .012), 'chrome') for k in range(3)]; bx((0, -2.31, .38), (1.2, .10, .13), 'trim', bev=.02); bx((0, 2.335, .76), (.36, .02, .17), 'plate'); bx((0, -2.385, .44), (.36, .02, .16), 'plate'); bx((0, 2.28, .40), (1.35, .14, .20), 'trim', bev=.03); bx((0, 2.28, 1.02), (.9, .03, .03), 'chrome')
    if taxi: bx((0, .30, 1.63 + .09), (.92, .24, .17), 'roofsign', bev=.04); bx((0, .30, 1.64), (1.0, .30, .04), 'black', bev=.01)
def box_truck(cab='white', cargo='whiteP'):
    bx((0, 1.15, 2.02), (2.30, 5.2, 2.55), cargo, bev=.04); bx((0, 1.15, .72), (2.26, 5.2, .10), 'alu')
    for y in (-1.42, 3.72): bx((0, y, 2.02), (2.34, .06, 2.6), 'alu', bev=.01)
    for z in (.78, 3.29): bx((0, 1.15, z), (2.36, 5.24, .07), 'alu')
    bx((0, 3.77, 1.98), (2.04, .04, 2.3), 'alu'); [bx((0, 3.80, .95 + k * .38), (2.0, .02, .02), 'trim') for k in range(6)]; bx((0, 3.90, .52), (2.2, .10, .16), 'black'); bx((0, 1.4, .62), (.9, 5.6, .22), 'black')
    V = []; F = []; st = [(-3.45, .50, 1.15, 1.02), (-3.42, .42, 1.42, 1.05), (-2.95, .42, 1.52, 1.07), (-2.72, .42, 1.62, 1.07), (-2.15, .42, 2.36, 1.04), (-1.52, .42, 2.44, 1.04)]
    for y, s, r, w in st: V += [(0, y, s), (w, y, s), (w * 1.0, y, (s + min(r, 1.5)) / 2), (w, y, min(r, 1.5)), (w * .93, y, r - .05), (w * .70, y, r), (0, y, r + .02)]
    for i in range(5):
        for j in range(6): F.append((i * 7 + j, i * 7 + j + 1, (i + 1) * 7 + j + 1, (i + 1) * 7 + j))
    F += [tuple(range(7)), tuple(35 + j for j in range(7))[::-1]]; o = ob('cab', V, F, cab); o.data.materials.append(MATS['glass'])
    for q, p in enumerate(o.data.polygons):
        i, j = divmod(q, 6)
        if q < 30 and ((i == 3 and j in (4, 5)) or (j == 3 and i in (3, 4))): p.material_index = 1
    m = o.modifiers.new('m', 'MIRROR'); m.use_clip = True; apply(o); q = o.modifiers.new('b', 'BEVEL'); q.width = .035; q.segments = 2; q.limit_method = 'ANGLE'; apply(o)
    for s in (1, -1):
        bx((s * .78, -3.45, .98), (.30, .10, .20), 'head', bev=.03); bx((s * .98, -3.40, .98), (.10, .14, .18), 'amber', bev=.02); bx((s * 1.0, 3.88, .78), (.14, .06, .22), 'tail', bev=.01); bx((s * 1.22, -2.60, 1.85), (.16, .10, .42), 'black', bev=.03); wheel(s * .98, -2.62, .43, .24, True); wheel(s * .93, 2.35, .43, .40, True)
        for k in range(3): bx((s * .4 * (k - 1) if s > 0 else 0, 3.76, 3.42), (.10, .06, .05), 'tail')
    bx((0, -3.50, .98), (1.10, .06, .26), 'trim', bev=.02); bx((0, -3.52, .55), (2.1, .14, .22), 'black', bev=.03); bx((0, -1.75, 2.7), (1.8, .5, .35), cab, bev=.12)
def bus():
    V, F = [], []; Lh, w, z0, z1 = 5.9, 1.27, .34, 3.05
    b = bx((0, 0, (z0 + z1) / 2), (w * 2, Lh * 2, z1 - z0), 'white'); q = b.modifiers.new('b', 'BEVEL'); q.width = .16; q.segments = 4; apply(b)
    for p in b.data.polygons: p.use_smooth = True
    for s in (1, -1):
        bx((s * (w + .004), .1, .82), (.02, Lh * 2 - .5, .34), 'blue'); bx((s * (w + .004), .1, 1.06), (.022, Lh * 2 - .5, .06), 'yellow')
        for k in range(8): bx((s * (w + .002), -4.6 + k * 1.32, 1.92), (.03, 1.22, .98), 'glass', bev=.012)
        for y in (-3.9, 3.0): cy((s * 1.10, y, .50), .60, .40, 'black', 'x', 28); wheel(s * 1.12, y, .50, .28, True)
        bx((s * 1.02, 5.86, 1.0), (.18, .10, .30), 'tail', bev=.02); bx((s * .98, -5.88, .78), (.30, .08, .22), 'head', bev=.03); bx((s * .98, -5.88, 2.86), (.12, .06, .06), 'amber'); bx((s * 1.45, -5.75, 2.1), (.12, .16, .55), 'black', bev=.03)
    bx((0, -5.88, 1.95), (2.30, .06, 1.20), 'glass', bev=.03); bx((0, -5.90, 2.76), (1.7, .05, .26), 'roofsign'); bx((0, -5.91, .52), (2.4, .10, .26), 'black', bev=.03); bx((0, 5.88, 2.35), (1.9, .05, .70), 'glass', bev=.02); bx((0, 5.88, 1.35), (2.1, .05, .85), 'trim', bev=.02); [bx((0, 5.91, 1.02 + k * .10), (1.9, .02, .03), 'alu') for k in range(7)]
    bx((0, 1.2, 3.12), (1.7, 3.0, .22), 'white', bev=.06); bx((0, -2.6, 3.08), (.9, .9, .10), 'alu', bev=.02)
def ramp():   # flatbed with its loading ramp down: run up it, on to the roofs
    bx((0, 0, 0), (.01, .01, .01), 'black')
    for s in (1, -1): V = [(s * .98 - .06, -0.0, 0.02), (s * .98 + .06, -0.0, .02), (s * .98 + .06, 6.2, 3.02), (s * .98 - .06, 6.2, 3.02), (s * .98 - .06, 0, .22), (s * .98 + .06, 0, .22), (s * .98 + .06, 6.2, 3.24), (s * .98 - .06, 6.2, 3.24)]; ob('rail', V, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'yellow', 0, False)
    V = [(-.98, 0, .04), (.98, 0, .04), (.98, 6.2, 3.06), (-.98, 6.2, 3.06)]; ob('deck', V, [(0, 1, 2, 3)], 'alu'); [bx((0, .3 + k * .42, .06 + (.3 + k * .42) * 3.02 / 6.2), (1.9, .05, .05), 'trim', rx=.45) for k in range(14)]
    for y, h in ((2.4, 1.1), (4.4, 2.1), (6.0, 2.9)):
        for s in (1, -1): bx((s * .92, y, h / 2), (.08, .08, h), 'steelB')
        bx((0, y, h * .55), (1.84, .06, .06), 'steelB')
def barricade():  # the blue-and-white wooden sawhorse
    for s in (1, -1):
        bx((s * .80, -.20, .48), (.09, .05, 1.05), 'wood', rx=-.38); bx((s * .80, .20, .48), (.09, .05, 1.05), 'wood', rx=.38); bx((s * .80, 0, .32), (.07, .30, .06), 'wood')
    bx((0, 0, .93), (2.15, .06, .24), 'whiteP', bev=.008)
    for k in range(5): bx((-.86 + k * .43, -.034, .93), (.17, .006, .235), 'blueP', ry=0); bx((-.86 + k * .43, .034, .93), (.17, .006, .235), 'blueP')
    bx((0, 0, .50), (1.7, .05, .10), 'wood'); [cy((s * .95, -.02, 1.12), .07, .05, 'amber', 'y', 14) for s in (1, -1)]
def jersey():   # concrete barrier
    pr = [(.32, 0), (.32, .09), (.24, .28), (.115, .42), (.095, .86)]; V = [(x, y * s, z) for x in (-1.12, 1.12) for s in (1, -1) for y, z in (pr if s > 0 else pr[::-1])]; n = 10; o = ob('j', V, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))], 'concB', 0, False); q = o.modifiers.new('b', 'BEVEL'); q.width = .02; q.segments = 2; apply(o)
    for k in range(4): bx((-.78 + k * .52, -.128, .62), (.26, .02, .16), 'orange' if k % 2 else 'whiteP', rx=.05)
def cones():
    for x, y in ((-.72, .05), (0, -.12), (.74, .1)):
        bx((x, y, .02), (.42, .42, .04), 'black', bev=.01); cy((x, y, .42), .155, .78, 'orange', 'z', 20, .035); cy((x, y, .50), .118, .13, 'whiteP', 'z', 20, .096); cy((x, y, .67), .078, .08, 'whiteP', 'z', 20, .064)
def overhead(): # low scaffold bridge: slide under it
    for s in (1, -1):
        for y in (-.45, .45): cy((s * 1.10, y, 1.55), .035, 3.1, 'steelB', 'z', 10); bx((s * 1.10, y, .02), (.2, .2, .04), 'steelB')
        bx((s * 1.10, 0, 2.3), (.04, 1.2, .04), 'steelB', rx=.6)
    bx((0, 0, 2.05), (2.36, 1.06, .07), 'wood', bev=.01); bx((0, -.50, 1.72), (2.34, .05, .62), 'green2', bev=.008); bx((0, .50, 1.72), (2.34, .05, .62), 'green2', bev=.008)
    for k in range(9): bx((-1.04 + k * .26, -.53, 1.50), (.13, .012, .13), 'clothY' if k % 2 else 'black', ry=.0)
    bx((0, 0, 3.05), (2.36, 1.06, .06), 'wood'); bx((0, -.5, 2.6), (2.3, .04, .04), 'steelB')
def hotdog():
    bx((0, 0, .72), (1.05, 1.9, .78), 'alu', bev=.03); bx((0, 0, 1.14), (1.12, 2.0, .06), 'chrome', bev=.015); bx((-.53, 0, .72), (.012, 1.6, .55), 'redP'); bx((.53, 0, .72), (.012, 1.6, .55), 'redP'); bx((0, -.96, .72), (.8, .012, .5), 'clothY'); [cy((s * .56, .45, .30), .30, .07, 'rubber', 'x', 22) for s in (1, -1)]; [cy((s * .60, .45, .30), .2, .03, 'alloy', 'x', 14) for s in (1, -1)]
    for y in (-.5, 0, .5): bx((0, y, 1.20), (.8, .36, .10), 'steelB', bev=.02)
    cy((0, 0, 1.75), .022, 1.4, 'chrome', 'z', 8); n = 8; V = [(0, 0, 2.78)] + [(1.35 * math.cos(2 * math.pi * i / n + .39), 1.35 * math.sin(2 * math.pi * i / n + .39), 2.32) for i in range(n)] + [(1.36 * math.cos(2 * math.pi * i / n + .39), 1.36 * math.sin(2 * math.pi * i / n + .39), 2.16) for i in range(n)]
    for q in range(2): ob('umb', V, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n) if i % 2 == q] + [(1 + i, 1 + (i + 1) % n, 1 + n + (i + 1) % n, 1 + n + i) for i in range(n) if i % 2 == q], 'cloth' if q else 'clothY', 0, False)
    [cy((-.25 + k * .17, -.75, 1.27), .035, .2, m, 'z', 10) for k, m in enumerate(('redP', 'clothY', 'whiteP'))]
def bags():
    R = random.Random(4)
    for x, y, z, r in ((-.62, .1, .26, .33), (.05, -.12, .29, .36), (.68, .08, .25, .32), (-.28, .05, .66, .28), (.38, .02, .64, .27)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r, location=(x, y, z)); o = bpy.context.object; P = np_co(o); q = np.sin(P * 19 + R.random() * 9).sum(1) * .02 + np.sin(P @ np.array([31, 17, 23.]) * 1.3) * .012; P = P * (1 + q[:, None] / r) * [1, .95, .85]; P[:, :2] *= (1 - .35 * np.clip(P[:, 2:] / r, 0, 1) ** 2); set_co(o, P); o.data.materials.append(MATS['bag']); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; cy((x, y, z + r * .92), .04, .10, 'bag', 'z', 8, .07)
KIT = dict(taxi=lambda: car('yellow'), sedan=lambda: car('silver', .94, False), truck=lambda: box_truck('white', 'whiteP'), van=lambda: box_truck('brownp', 'brownp'), bus=bus, ramp=ramp, barricade=barricade, jersey=jersey, cones=cones, overhead=overhead, hotdog=hotdog, bags=bags)
def make(name): KIT[name](); obs = [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.get('keep')]; return obs
