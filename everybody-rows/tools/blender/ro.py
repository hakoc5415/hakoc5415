"""The mark of the game: RO. The O is a shield; the leg of the R can be an oar. python ro.py plain|under|oar spp W H [icon] -> out/w/ro_<kind>.png"""
import sys; KIND, SP_, W_, H_ = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); ICON = len(sys.argv) > 5; sys.argv = ['x', str(SP_), str(W_), str(H_)]
exec(open('/root/work/gen/logo.py').read().split('# ----- ROWS')[0])
RED = mat('red2', (.60, .004, .020), .46, coat=.22); SNOW = mat('snow2', (.93, .925, .90), .34, coat=.5); DEEP = mat('deep', (.62, .004, .022), .42, coat=.25); STEEL = mat('steel2', (.80, .83, .88), .20, 1.); NIGHT = mat('night', (.012, .022, .075), .30, coat=.9)
H1 = 3.0; R0 = H1 / 2 + .13; EXT = .58
def solid(rings, ext, bev, face, side, y=0.):   # flat outlines (outer first, then holes), standing up and facing us
    c = bpy.data.curves.new('s', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = ext; c.bevel_depth = bev; c.bevel_resolution = 5
    for P in rings: s = c.splines.new('POLY'); s.points.add(len(P) - 1); s.use_cyclic_u = True; [setattr(q, 'co', (x - 0, z, 0, 1)) for q, (x, z) in zip(s.points, P)]
    o = bpy.data.objects.new('s', c); S.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(face); me.materials.append(side); nz = np.zeros(len(me.polygons) * 3, np.float32); me.polygons.foreach_get('normal', nz); me.polygons.foreach_set('material_index', (nz.reshape(-1, 3)[:, 2] < .80).astype(np.int32)); q = bpy.data.objects.new('sm', me); q.matrix_world = Matrix.Translation((0, y, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); S.collection.objects.link(q); return q
arc = lambda cx, cz, r, a, b, n=40: [(cx + r * math.cos(t), cz + r * math.sin(t)) for t in np.radians(np.linspace(a, b, n))]
def rounded(P, r, n=7):   # round the corners of a polygon
    out = []; N_ = len(P)
    for i in range(N_):
        a, b, c = (np.array(P[j % N_], float) for j in (i - 1, i, i + 1)); u, v = a - b, c - b; lu, lv = np.hypot(*u), np.hypot(*v); k = min(r, lu * .45, lv * .45); p0, p1 = b + u / lu * k, b + v / lv * k; [out.append(tuple((1 - t) ** 2 * p0 + 2 * t * (1 - t) * b + t * t * p1)) for t in np.linspace(0, 1, n)]
    return out
def oar(p0, p1, r=.13, bl=1.25, bw=.40, y=0.):   # handle at p0, blade ends at p1 (x, z)
    a, b = Vector((p0[0], y, p0[1])), Vector((p1[0], y, p1[1])); d = (b - a).normalized(); s = Vector((d.z, 0, -d.x)); tube([a, b - d * bl * .8], r, WOOD, 28); lathe([(0, 0), (r * 1.35, .02), (r * 1.45, .10), (r * 1.35, .18), (0, .2)], RED, a - d * .1, 40, d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); L, R_ = [], []
    for t in np.linspace(0, 1, 40): w = r + (bw - r) * (0.5 - .5 * math.cos(min(1, t * 2.4) * math.pi)); w *= 1 if t < .86 else math.sqrt(max(0, 1 - ((t - .86) / .14) ** 2.4)); c = b - d * bl * (1 - t); L.append(c + s * w); R_.append(c - s * w)
    P = [(q.x, q.z) for q in L + R_[::-1]]; solid([P], .055, .035, RED, RED, y - .02); k0, k1 = b - d * bl * .44, b - d * bl * .28; q = [k0 + s * (bw + .012), k1 + s * (bw + .012), k1 - s * (bw + .012), k0 - s * (bw + .012)]; solid([[(v.x, v.z) for v in q]], .062, .034, SNOW, SNOW, y - .02)
def shield(C, R):
    lathe([(R - .24, -.18), (R - .04, -.18), (R, -.08), (R, .10), (R - .05, .17), (R - .20, .17), (R - .25, .10)], SNOW, C, 160); me = bpy.data.meshes.new('sh'); V, Fc, mi = [], [], []; nr, na = 30, 240; r1 = R - .22
    for i in range(nr + 1):
        r = r1 * i / nr
        for j in range(na): t = 2 * math.pi * j / na - r * .42 + .2; V.append((r * math.cos(t), r * math.sin(t), .02 + .24 * (1 - (i / nr) ** 2)))
    for i in range(nr):
        for j in range(na): Fc.append((i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j)); mi.append((j * 8 // na) % 2)
    me.from_pydata(V, [], Fc); [setattr(q, 'use_smooth', True) for q in me.polygons]; me.materials.append(RED); me.materials.append(SNOW); me.polygons.foreach_set('material_index', mi); s_ = bpy.data.objects.new('sh', me); S.collection.objects.link(s_); s_.matrix_world = Matrix.Translation(C) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    lathe([(R - .03, -1.05), (R - .03, -.14)], DEEP, C, 160)
    lathe([(.60, .17), (.63, .24), (.57, .30), (.46, .31)], NIGHT, C, 120); lathe([(.50, .22), (.49, .36), (.40, .54), (.24, .67), (.09, .73), (0, .735)], STEEL, C, 120)
    for j in range(16): t = 2 * math.pi * (j + .5) / 16; lathe([(.05, .165), (.042, .20), (0, .215)], STEEL, C + Vector(((R - .125) * math.cos(t), 0, (R - .125) * math.sin(t))), 16)
if KIND == 'oar':   # the R: a stem, a bowl, and an oar for a leg
    s, bw = .82, .80; zb = 1.30; zr = (H1 + zb - .12) / 2; ro = (H1 - zb + .12) / 2; x1 = 1.45; outer = rounded([(0, 0), (s, 0), (s, zb - .12)], .05)[7:-7]; O_ = [(0, 0), (s, 0), (s, zb - .12)] + arc(x1, zr, ro, -90, 90, 60) + [(0, H1)]; hole_r = ro - bw * .72; Hh = [(s, zr - hole_r)] + arc(x1 - .02, zr, hole_r, -90, 90, 40) + [(s, zr + hole_r)]; solid([O_, Hh], EXT, .05, SNOW, DEEP); oar((1.02, 1.42), (2.86, -1.02), .20, 1.42, .46, -.30); ox = 2.42 + R0 + .10
else:
    F = font(900, 108); o, a, b, c0, c1 = text('R', F, 1., 0, 50, 0, 0, 0, SNOW, SNOW); k = H1 / (c1 - c0); bpy.data.objects.remove(o); o, a, b, c0, c1 = text('R', F, k, 0, 0, 0, EXT, .05, SNOW, DEEP); o.matrix_world = Matrix.Translation((-a, 0, 0)) @ o.matrix_world; ox = b - a + R0 + .10
shield(Vector((ox, -.10, H1 / 2)), R0); TW = ox + R0; lo_ = -.2
if KIND == 'under': oar((-.15, -.62), (TW + .25, -.62), .15, 1.75, .40, -.05); lo_ = -1.15
if KIND == 'oar': lo_ = -1.3
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; nt = wd.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load('/root/work/ext/hdr/studio.exr'); nt.links.new(e.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = .30
cx = TW / 2
for p, w, h, en, c in (((cx - 6, -9, 9), 6, 4, 760, (1, .95, .88)), ((cx + 7, -6, 1), 2.5, 7, 220, (.62, .78, 1)), ((cx, 5, 8), 10, 3, 420, (1, .82, .6))): L = bpy.data.lights.new('a', 'AREA'); L.shape = 'RECTANGLE'; L.size = w; L.size_y = h; L.energy = en; L.color = c; o = bpy.data.objects.new('a', L); S.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((cx, 0, 1.2)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
hi_ = H1 + .3; c = bpy.data.cameras.new('c'); c.type = 'PERSP'; c.lens = 85; q = bpy.data.objects.new('c', c); S.collection.objects.link(q); mx, mz = cx, (lo_ + hi_) / 2; need = max((TW + .9) * 1.0, (hi_ - lo_ + .3) * W_ / H_); dist = need * 85 / 36; q.location = (mx - dist * .30, -dist * .95, mz - dist * .16); q.rotation_euler = (Vector((mx, 0, mz)) - q.location).to_track_quat('-Z', 'Y').to_euler(); S.camera = q
S.render.film_transparent = True; S.cycles.samples = SP_; S.cycles.use_denoising = True; S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = .05; S.render.resolution_x, S.render.resolution_y = W_, H_; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = f'/root/work/out/w/ro_{KIND}.png'; bpy.ops.render.render(write_still=True); log(KIND)
