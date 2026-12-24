"""Menu pictures made of the same enamel, gilt and oak as the logo: six icons and three buttons that stretch. -> out/w/ui_*.png"""
import sys; WHAT = sys.argv[1].split(','); sys.argv = ['x', sys.argv[2], '8', '8']
exec(open('/root/work/gen/logo.py').read().split('# ----- ROWS')[0])
PARCH = mat('parch', (.78, .60, .36), .62, sat=1.); IVORY = mat('ivory', (.80, .66, .43), .28, coat=.6); STRAW = mat('straw', (.55, .27, .07), .5); SKIN = mat('skin', (.86, .80, .68), .5); LEATH = mat('leath', (.16, .055, .02), .45, coat=.3); HOLE = mat('hole', (.01, .012, .03), .6)
keep = set(S.collection.objects)
def clear(): [bpy.data.objects.remove(o) for o in list(S.collection.objects)]
def mesh(V, Fc, m, smooth=True, bev=0.):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(v) for v in V], [], Fc); [setattr(q, 'use_smooth', smooth) for q in me.polygons]; [me.materials.append(x) for x in (m if isinstance(m, list) else [m])]; o = bpy.data.objects.new('m', me); S.collection.objects.link(o)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3
    return o
def grid(f, nu, nv, m, pick=None, solid=0.):
    V = [f(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]; Fc = [(i * (nv + 1) + j, i * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j) for i in range(nu) for j in range(nv)]; o = mesh(V, Fc, m)
    if pick: o.data.polygons.foreach_set('material_index', [pick(i / nu, j / nv) for i in range(nu) for j in range(nv)])
    if solid: q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = solid; q.offset = 0
    return o
Z = Matrix.Identity(4)
def light(k=1.):
    wd = bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; nt = wd.node_tree
    if not any(n.type == 'TEX_ENVIRONMENT' for n in nt.nodes): e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load('/root/work/ext/hdr/studio.exr'); nt.links.new(e.outputs[0], nt.nodes['Background'].inputs[0])
    nt.nodes['Background'].inputs[1].default_value = .38 * k
    for p, w, h, e, c in (((-4, -5, 6), 4, 3, 260, (1, .95, .88)), ((5, -4, 1), 2, 5, 90, (.62, .78, 1)), ((0, 4, 5), 6, 2, 170, (1, .82, .6))): L = bpy.data.lights.new('a', 'AREA'); L.shape = 'RECTANGLE'; L.size = w; L.size_y = h; L.energy = e * k; L.color = c; o = bpy.data.objects.new('a', L); S.collection.objects.link(o); o.location = p; o.rotation_euler = (-Vector(p)).to_track_quat('-Z', 'Y').to_euler()
def shoot(name, w, h, size, at=(0, 0, 0), frm=(-1.2, -9, 3.0)):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = size; q = bpy.data.objects.new('c', c); S.collection.objects.link(q); q.location = Vector(at) + Vector(frm); q.rotation_euler = (-Vector(frm)).to_track_quat('-Z', 'Y').to_euler(); S.camera = q; S.render.film_transparent = True; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = .05; S.render.resolution_x, S.render.resolution_y = w, h; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = f'/root/work/out/w/ui_{name}.png'; bpy.ops.render.render(write_still=True); log(name)
def drum():
    R, H = 1.0, .62; bul = lambda t: R + .07 * math.sin(math.pi * t); lathe([(0, -H), *[(bul(t), -H + 2 * H * t) for t in np.linspace(0, 1, 20)]], RED, (0, 0, 0), rot=Z); lathe([(R - .01, H + .05), (R * .5, H + .055), (0, H + .055)], SKIN, (0, 0, 0), rot=Z)
    for z in (-H, H): lathe([(R - .02, z - .10), (R + .075, z - .10), (R + .095, z - .05), (R + .095, z + .05), (R + .075, z + .10), (R - .03, z + .10), (R - .05, z + .05)], GOLD, (0, 0, 0), rot=Z)
    for i in range(12):
        a, b = 2 * math.pi * i / 12, 2 * math.pi * (i + .5) / 12; c = 2 * math.pi * (i + 1) / 12; p = lambda t, z, r=1.10: (r * math.cos(t), r * math.sin(t), z); tube([p(a, H - .06), p(b, -H + .06)], .026, SNOW, 12); tube([p(b, -H + .06), p(c, H - .06)], .026, SNOW, 12)
    for s in (-1, 1): a, b = Vector((-.15 * s, -.42 - .1 * s, H + .20)), Vector((1.18 * s, -.05 + .25 * s, H + .82)); tube([a, b], [.045, .07], WOOD, 16); lathe([(0, -.14), (.10, -.10), (.145, 0), (.10, .10), (0, .14)], SNOW, a, 40, Z)
    light(); shoot('drum', 288, 288, 2.92, (0, 0, .16), (-1.0, -8, 4.4))
def helm():
    prof = [(1.0 * math.cos(t) ** .92, 1.06 * math.sin(t)) for t in np.linspace(0, math.pi / 2 - .001, 40)]; lathe(prof, IRON, (0, 0, 0), 128, Z); lathe([(.985, -.10), (1.05, -.10), (1.075, -.05), (1.075, .15), (1.05, .20), (.985, .20)], GOLD, (0, 0, 0), 128, Z); lathe([(.10, 1.03), (.12, 1.08), (.08, 1.14), (.03, 1.24), (0, 1.25)], GOLD, (0, 0, 0), 40, Z)
    for ax in (0, 1): tube([((1.045 * math.cos(t)) * (1 - ax), -(1.045 * math.cos(t)) * ax if ax else 0, 1.10 * math.sin(t)) if not ax else (0, -1.045 * math.cos(t), 1.10 * math.sin(t)) for t in np.linspace(.12, math.pi - .12, 40)], .072, GOLD, 16)
    for i in range(22): t = 2 * math.pi * i / 22; lathe([(.045, 0), (.036, .03), (0, .045)], IRON, Vector((1.072 * math.cos(t), 1.072 * math.sin(t), .05)), 16, Vector((math.cos(t), math.sin(t), 0)).to_track_quat('Z', 'Y').to_matrix().to_4x4())
    grid(lambda u, v: ((v - .5) * (.34 - .10 * u), -1.07 - .05 * math.sin(math.pi * v), .10 - .82 * u), 16, 12, IRON, solid=.06)
    for s in (-1, 1): P = [(s * .93, 0, .36), (s * 1.30, -.02, .42), (s * 1.66, -.04, .72), (s * 1.74, -.06, 1.16), (s * 1.52, -.08, 1.55)]; tube(P, [.235, .215, .165, .095, .012], IVORY, 40); lathe([(.24, -.07), (.285, -.05), (.285, .05), (.24, .07)], GOLD, (s * .99, 0, .372), 48, Vector((s, 0, .13)).to_track_quat('Z', 'Y').to_matrix().to_4x4())
    light(); shoot('helm', 288, 288, 3.95, (0, 0, .47), (-1.6, -9, 1.6))
def horn():
    a = np.linspace(0, 1, 60); P = [(1.12 * math.cos(2.2 * t + .12) + .1, 0, 1.0 - 2.05 * math.sin(1.72 * t) ** 1.0 + .95 * t ** 2.2) for t in a]; P = [(-x, y, z) for x, y, z in P]; r = .50 * (1 - a) ** .72 + .028; tube(P[::3], r[::3], IVORY, 48); T0 = (Vector(P[0]) - Vector(P[2])).normalized(); M = T0.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    lathe([(.47, -.20), (.545, -.17), (.565, -.10), (.565, .06), (.545, .10), (.47, .10), (.45, .04)], GOLD, P[0], 96, M); lathe([(.46, .05), (.3, .03), (0, .03)], LEATH, P[0], 64, M)
    for i in (22, 38): q = (Vector(P[i - 1]) - Vector(P[i + 1])).to_track_quat('Z', 'Y').to_matrix().to_4x4(); R = float(r[i]); lathe([(R - .02, -.085), (R + .045, -.07), (R + .055, 0), (R + .045, .07), (R - .02, .085)], GOLD, P[i], 80, q)
    lathe([(0, -.12), (.075, -.08), (.10, 0), (.075, .08), (0, .12)], GOLD, P[-1], 40, Z); light(); shoot('horn', 288, 288, 3.0, ((min(p[0] for p in P) + max(p[0] for p in P)) / 2 - .05, 0, (min(p[2] for p in P) + max(p[2] for p in P)) / 2 + .04), (-1.4, -9, 3.2))
def coin():
    X = Matrix.Rotation(math.radians(-24), 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X'); lathe([(.24, -.13), (1.0, -.13), (1.05, -.09), (1.05, .09), (1.0, .14), (.92, .14), (.88, .08), (.42, .08), (.38, .14), (.26, .14), (.23, .10), (.23, -.12)], GOLD, (0, 0, 0), 160, X)
    for i in range(30): t = 2 * math.pi * i / 30; lathe([(.034, .075), (.026, .105), (0, .115)], GOLD, X @ Vector((.80 * math.cos(t), .80 * math.sin(t), 0)), 14, X)
    for i in range(8): t = 2 * math.pi * i / 8; a, b = X @ Vector((.50 * math.cos(t), .50 * math.sin(t), .09)), X @ Vector((.70 * math.cos(t), .70 * math.sin(t), .09)); tube([a, b], [.055, .02], GOLD, 12)
    light(2.6); shoot('coin', 192, 192, 2.3, (0, 0, 0), (-.6, -9, 2.4))
def scroll():
    W2 = .80; f = lambda u, v: ((v - .5) * 2 * W2, -.10 * math.sin(u * math.pi * 2.2) - .05 * math.cos(v * 9) * .25, 1.05 - 2.1 * u); grid(f, 60, 24, PARCH, solid=.035)
    for z, d in ((1.05, 1), (-1.05, -1)): tube([(-W2 - .02, .02, z), (W2 + .02, .02, z)], .175, PARCH, 40); [lathe([(.055, 0), (.12, .03), (.14, .09), (.10, .16), (0, .19)], GOLD, (s * (W2 + .12), .02, z), 40, Vector((s, 0, 0)).to_track_quat('Z', 'Y').to_matrix().to_4x4()) for s in (-1, 1)]; tube([(-W2 - .14, .02, z), (W2 + .14, .02, z)], .055, WOOD, 16)
    INK = mat('ink', (.012, .02, .09), .5)
    for i, (w, z) in enumerate(((.62, .52), (.62, .14), (.40, -.24))): tube([(-.28, -.24, z), (-.28 + w * 1.25, -.24, z)], .050, INK, 12); tube([(-.62, -.25, z + .02), (-.54, -.25, z - .08), (-.42, -.25, z + .11)], .042, RED, 12) if i < 2 else None
    lathe([(0, 0), (.25, 0), (.27, .04), (.23, .08), (.17, .08), (.15, .055), (0, .055)], RED, (.42, -.16, -.62), 40); light(); shoot('scroll', 288, 288, 2.95, (0, 0, 0), (-1.8, -9, 2.2))
def ship():
    L = 1.55
    def hull(u, v): x = (u - .5) * 2; w = .46 * (1 - abs(x) ** 2.6) + .02; a = (v - .5) * math.pi; e = .30 * abs(x) ** 2.4; return (x * L * (1 - .10 * (1 - abs(2 * v - 1))), math.sin(a) * w, -.62 + e - math.cos(a) * .42 * (1 - .55 * abs(x) ** 3))
    grid(hull, 60, 24, [WOOD, DARK], lambda u, v: int(v * 8) % 2, .05); [tube([hull(u, v) for u in np.linspace(0, 1, 30)], .045, GOLD, 12) for v in (0, 1)]
    for s in (-1, 1): b = hull(1 if s > 0 else 0, .5); P = [(b[0], 0, b[2]), (b[0] + s * .22, 0, b[2] + .50), (b[0] + s * .20, 0, b[2] + .95), (b[0] - s * .02, 0, b[2] + 1.10), (b[0] - s * .12, 0, b[2] + .93)]; tube(P, [.10, .09, .08, .07, .05], GOLD, 20)
    tube([(0, 0, -.8), (0, 0, 1.62)], [.055, .04], WOOD, 16); tube([(-1.08, -.05, 1.33), (1.08, -.05, 1.33)], .045, WOOD, 16)
    grid(lambda u, v: ((u - .5) * 2.08 * (1 - .05 * math.sin(math.pi * v)), -.08 - .42 * math.sin(math.pi * v) * (.55 + .45 * math.sin(math.pi * u)), 1.31 - 1.42 * v), 64, 30, [RED, SNOW], lambda u, v: int(u * 8) % 2, .02)
    for i in range(6): x = -.95 + 1.9 * i / 5; p = hull(.5 + x / 2 / L, .08); lathe([(0, .05), (.10, .045), (.15, .02), (.155, 0)], [RED, SNOW][i % 2], (x, p[1] - .06, p[2] + .02), 40); lathe([(.05, .05), (.035, .09), (0, .10)], GOLD, (x, p[1] - .06, p[2] + .02), 20)
    light(); shoot('ship', 288, 288, 3.75, (0, 0, .28), (-3.0, -9, 2.2))
def rrect(w, h, r, n=14): return [(sx * (w - r) + r * math.cos(a), sy * (h - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(np.linspace(a0, a0 + 90, n))]
def button(name, face, rim, w=2.0, h=1.0, r=.42):   # stands facing us; rings from the outside in: (inset, height)
    def rings(P, m): V = []; n = len(rrect(1, 1, .5)); [V.extend((x, -z, y) for x, y in rrect(w - i, h - i, max(.02, r - i))) for i, z in P]; Fc = [(k * n + j, k * n + (j + 1) % n, (k + 1) * n + (j + 1) % n, (k + 1) * n + j) for k in range(len(P) - 1) for j in range(n)]; return V, Fc, n
    t = np.linspace(0, math.pi, 12); V, Fc, n = rings([(.065 - .065 * math.cos(a), .02 + .10 * math.sin(a)) for a in t], rim); mesh(V, Fc, rim); P = [(.10, .0)] + [(.12 + .30 * k, .02 + .13 * math.sin(k * math.pi / 2)) for k in np.linspace(0, 1, 16)]; V, Fc, n = rings(P, face); k = len(P) - 1; Fc.append(tuple(k * n + j for j in range(n))); mesh(V, Fc, face)
    wd = bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes['Background']; [wd.node_tree.links.remove(l) for l in list(bg.inputs[0].links)]; bg.inputs[0].default_value = (.55, .62, .75, 1); bg.inputs[1].default_value = .32
    for p, sx, sy, e, c in (((0, -3.5, 4.2), 60, 1.6, 2500, (1, .96, .90)), ((0, -5, -3.5), 60, 1.2, 480, (1, .75, .55))): Lm = bpy.data.lights.new('a', 'AREA'); Lm.shape = 'RECTANGLE'; Lm.size = sx; Lm.size_y = sy; Lm.energy = e; Lm.color = c; o = bpy.data.objects.new('a', Lm); S.collection.objects.link(o); o.location = p; o.rotation_euler = (-Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    shoot(name, 384, 192 if h < 1.2 else 384, 2 * w, (0, 0, 0), (0, -9, 0))
for q in WHAT:
    clear()
    if q == 'red': button('red', RED, GOLD)
    elif q == 'navy': button('navy', NAVY, mat('silver', (.62, .66, .72), .28, 1.))
    elif q == 'rim': button('rim', mat('void', (.004, .01, .035), .7), GOLD, 1.5, 1.5, .34)
    elif q == 'oak': button('oak', DARK, IRON)
    else: globals()[q]()
