"""The name of the game as a longship: ROWS stands on the hull, the O is a shield, oars below, EVERYBODY above on a gilt board. -> assets/ui/logo.webp"""
import sys, bpy, math, numpy as np, cv2, os
from mathutils import Vector, Matrix
from land import fresh, N, log
SPP = int(sys.argv[1]); W, H = int(sys.argv[2]), int(sys.argv[3]); S = fresh(); FT = '/root/work/ext/ui/'
import glob; from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont
def font(wght, wdth):
    out = f'/tmp/arch_{wght}_{wdth}.ttf'
    if not os.path.exists(out): f = TTFont(glob.glob(FT + 'fontsource*/package/files/archivo-latin-wdth-normal.woff2')[0]); f = instantiateVariableFont(f, dict(wght=wght, wdth=wdth)); f.flavor = None; f.save(out)
    return bpy.data.fonts.load(out)
def mat(name, col, rough=.35, metal=0., photo=None, size=1., bump=0., coat=0., sat=1., val=1.):
    n = N(name); 
    if photo: c = n.tone(n.photo(photo, size), .5, sat, val); c = n.mix(1., c, col, 'MULTIPLY'); n.link(c, n.b.inputs[0]); n.bump(n.photo(photo, size), bump or .02, .5) if bump else None
    else: n.b.inputs[0].default_value = (*col, 1)
    n.b.inputs['Roughness'].default_value = rough; n.b.inputs['Metallic'].default_value = metal; n.b.inputs['Coat Weight'].default_value = coat; n.b.inputs['Coat Roughness'].default_value = .08; n.b.inputs['Specular IOR Level'].default_value = .5; return n.m
SNOW = mat('snow', (.86, .845, .80), .36, coat=.6); GOLD = mat('gold', (.95, .60, .16), .24, 1.); RED = mat('red', (.50, .004, .018), .30, coat=.9); NAVY = mat('navy', (.008, .022, .11), .30, coat=.9); IRON = mat('iron', (.23, .24, .27), .34, 1.); WOOD = mat('wood', (1.25, .86, .55), .5, photo='oakv', size=1.1, bump=.012, coat=.35, sat=1.25, val=.78); DARK = mat('dark', (1.3, .84, .50), .5, photo='wood', size=.9, bump=.015, coat=.3, sat=1.2, val=.95)
def text(t, f, size, x, y, z, ext, bev, face, side, space=1.):
    c = bpy.data.curves.new(t, 'FONT'); c.body = t; c.font = f; c.size = size; c.align_x = 'CENTER'; c.align_y = 'BOTTOM_BASELINE'; c.extrude = ext; c.bevel_depth = bev; c.bevel_resolution = 4; c.space_character = space; c.resolution_u = 24; o = bpy.data.objects.new(t, c); S.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (x, y, z); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q = bpy.data.objects.new(t + 'm', me); q.matrix_world = o.matrix_world.copy(); bpy.context.view_layer.update(); q.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); S.collection.objects.link(q); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(face); me.materials.append(side); nz = np.zeros(len(me.polygons) * 3, np.float32); me.polygons.foreach_get('normal', nz); nz = nz.reshape(-1, 3)[:, 2]; me.polygons.foreach_set('material_index', (nz < .985).astype(np.int32)); P = np.array([v.co for v in me.vertices]); return q, P[:, 0].min() + x, P[:, 0].max() + x, P[:, 1].min() + z, P[:, 1].max() + z
def lathe(prof, m, loc, seg=96, rot=None):
    a = np.linspace(0, 2 * math.pi, seg, False); p = np.array(prof, float); V = [(r * math.cos(t), r * math.sin(t), h) for r, h in p for t in a]; F = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(len(p) - 1) for j in range(seg)]; me = bpy.data.meshes.new('l'); me.from_pydata(V, [], F); [setattr(q, 'use_smooth', True) for q in me.polygons]; me.materials.append(m); o = bpy.data.objects.new('l', me); S.collection.objects.link(o); o.matrix_world = Matrix.Translation(loc) @ (rot or Matrix.Rotation(math.pi / 2, 4, 'X')); return o
def tube(pts, r, m, seg=20):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1.; c.bevel_resolution = seg // 4; c.use_fill_caps = True; s = c.splines.new('NURBS' if len(pts) > 2 else 'POLY'); s.points.add(len(pts) - 1); r = np.broadcast_to(r, (len(pts),))
    for q, p, k in zip(s.points, pts, r): q.co = (*p, 1); q.radius = k
    if len(pts) > 2: s.use_endpoint_u = True; s.order_u = 4
    o = bpy.data.objects.new('t', c); S.collection.objects.link(o); c.materials.append(m); return o
def strip(P, thick, m, bev=.02):   # a plank given by its outline in the picture plane, standing at y0..y0+thick
    pass
# ----- ROWS: three letters and a shield
F = font(900, 104); Z0 = 0.; HH = 3.7
cap = 1.0; o, a, b, c0, c1 = text('H', F, 1., 0, 50, 0, 0, 0, SNOW, SNOW); k = HH / (c1 - c0); bpy.data.objects.remove(o)
items = []; x = 0.
def letter(ch, x): 
    o, a, b, c0, c1 = text(ch, F, k, 0, 0, 0, .30, .055, SNOW, GOLD); w = b - a; o.matrix_world = Matrix.Translation((x - a, 0, -0)) @ o.matrix_world; return w
R_ = HH / 2 + .16; g = .15; x = 0; x += letter('R', x) + g + .02; ox = x + R_; x += 2 * R_ + g; x += letter('W', x) + g * .9; x += letter('S', x); TW = x
# the shield: planks in the colours of the flag, iron rim with rivets, gilt boss
C = Vector((ox, -.34, HH / 2)); lathe([(R_ - .16, -.12), (R_ - .02, -.12), (R_, -.02), (R_, .10), (R_ - .03, .15), (R_ - .15, .15), (R_ - .18, .10)], GOLD, C)
me = bpy.data.meshes.new('sh'); V, Fc, mi = [], [], []; nr, na = 24, 192
for i in range(nr + 1):
    r = (R_ - .14) * i / nr
    for j in range(na): t = 2 * math.pi * j / na - r * .36; V.append((r * math.cos(t), r * math.sin(t), .02 + .20 * (1 - (i / nr) ** 2)))
for i in range(nr):
    for j in range(na):
        Fc.append((i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j)); t = 2 * math.pi * (j + .5) / na; r = (R_ - .14) * (i + .5) / nr; mi.append((j * 8 // na) % 2)
me.from_pydata(V, [], Fc); [setattr(q, 'use_smooth', True) for q in me.polygons]; me.materials.append(RED); me.materials.append(SNOW); me.polygons.foreach_set('material_index', mi); s_ = bpy.data.objects.new('sh', me); S.collection.objects.link(s_); s_.matrix_world = Matrix.Translation(C) @ Matrix.Rotation(math.pi / 2, 4, 'X')
lathe([(.66, .16), (.68, .22), (.62, .27), (.52, .28)], GOLD, C); lathe([(.54, .20), (.53, .34), (.44, .52), (.27, .66), (.10, .72), (0, .725)], IRON, C); lathe([(.12, .70), (.10, .77), (0, .80)], GOLD, C)
for j in range(16): t = 2 * math.pi * j / 16; lathe([(.055, .14), (.045, .175), (0, .19)], IRON, C + Vector(((R_ - .085) * math.cos(t), 0, (R_ - .085) * math.sin(t))), 14)
for j in range(8): t = 2 * math.pi * (j + .5) / 8; lathe([(.035, .26), (.03, .29), (0, .30)], IRON, C + Vector((.60 * math.cos(t), 0, .60 * math.sin(t))), 12)
# ----- the hull under the letters: three planks, a gilt rail, both stems curling up
cx = TW / 2; hw = TW / 2 + .50
def sag(u): return -.30 - .34 * (1 - abs(u) ** 2.2) + .62 * max(0, abs(u) - .55) ** 2 * 3.2
us = np.linspace(-1, 1, 90)
for j in range(4):
    V, Fc = [], []; d0, d1 = -.02 - j * .30, -.02 - (j + 1.16) * .30
    for u in us:
        w = hw * (1.02 - .055 * j) * u; e = sag(u); s0 = 1 - .30 * abs(u) ** 3; yb = .42 - .13 * j; V += [(cx + w, -yb - .10, e + d0 * s0), (cx + w * .99, -yb - .02, e + d1 * s0), (cx + w * .99, .3, e + d1 * s0), (cx + w, .3, e + d0 * s0)]
    for i in range(len(us) - 1):
        for q in range(4): Fc.append((i * 4 + q, i * 4 + (q + 1) % 4, (i + 1) * 4 + (q + 1) % 4, (i + 1) * 4 + q))
    me = bpy.data.meshes.new('pl'); me.from_pydata(V, [], Fc); me.materials.append(WOOD if j % 2 == 0 else DARK); o = bpy.data.objects.new('pl', me); S.collection.objects.link(o); m = o.modifiers.new('b', 'BEVEL'); m.width = .025; m.segments = 2
    for u in np.linspace(-.94, .94, 30): lathe([(.030, 0), (.026, .02), (0, .03)], IRON, Vector((cx + hw * (1.02 - .055 * j) * u, -(.42 - .13 * j) - .09, sag(u) + (d0 - .07) * (1 - .30 * abs(u) ** 3))), 10)
tube([(cx + hw * 1.03 * u, -.50, sag(u) + .02) for u in us[::3]], .085, GOLD)
def stem(s):
    e = sag(1.); n = 60; P = []; x0, z0 = cx + s * hw * .985, e - .50
    for i in range(n): t = i / (n - 1); P.append((x0 + s * (1.05 * math.sin(t * 1.75) ** 1.25 if t < .9 else 1.05 * math.sin(.9 * 1.75) ** 1.25) , -.12, z0 + 3.55 * t ** 1.08))
    return P
def curl(P, s):   # a spiral that goes on where the stem ends, bending inwards over the ship
    a, b = Vector(P[-2]), Vector(P[-1]); d = math.atan2(b.z - a.z, (b.x - a.x)); q = b.copy(); out = []; n = 130; st = .034
    for i in range(n): d += s * (.052 + .00075 * i); q = q + Vector((math.cos(d), 0, math.sin(d))) * st * (1 - .0030 * i); out.append(tuple(q))
    return out
def studs(P, k0, k1, rad):
    for i in range(k0, k1, 6): q = P[i]; lathe([(rad * 1.0, 0), (rad * 1.0, .02), (rad * .7, .06), (0, .075)], GOLD, Vector((q[0], q[1] - .30 + .16 * i / 60, q[2])), 18)
tl = stem(-1); full = tl + curl(tl, -1); r = np.concatenate([np.linspace(.33, .20, len(tl)), np.linspace(.20, .055, len(full) - len(tl))]); tube(full[::3], r[::3], WOOD, 32); studs(tl, 6, 58, .055); tube([(p[0], p[1] - .21 + .0012 * i, p[2]) for i, p in enumerate(full)][8::4], np.linspace(.050, .020, len(full[8::4])), GOLD, 12)
hd = stem(1); tube(hd[::3], np.linspace(.33, .235, len(hd[::3])), WOOD, 32); studs(hd, 6, 50, .055); [lathe([(.255, -.05), (.285, -.03), (.285, .03), (.255, .05)], GOLD, Vector(hd[i]), 48, (Vector(hd[i + 1]) - Vector(hd[i - 1])).to_track_quat('Z', 'Y').to_matrix().to_4x4()) for i in (44, 50, 56)]
import importlib.util; src = open('/root/work/gen/ship2.py').read(); i = src.index('def dragon():'); j = src.index('\n', src.index('return v', i)) if 'return v' in src[i:i + 9000] else src.index('\nV', i); exec('from sdf import Vol\nfrom lm import rot, V3\n' + src[i:j]); v = dragon(); Vd, Fd = v if isinstance(v, tuple) else v.out(26000)
Vd = np.array(Vd); Vm = Vd * [-1, 1, 1]; Vall = np.concatenate([Vd, Vm]); Fall = np.concatenate([np.array(Fd), np.array(Fd)[:, ::-1] + len(Vd)]); sc = 1.75; Q = np.stack([Vall[:, 1], -Vall[:, 0], Vall[:, 2]], 1) * sc; ca, sa = math.cos(math.radians(-6)), math.sin(math.radians(-6)); Q = np.stack([Q[:, 0] * ca - Q[:, 2] * sa, Q[:, 1], Q[:, 0] * sa + Q[:, 2] * ca], 1); me = bpy.data.meshes.new('dr'); me.from_pydata((Q + [hd[-1][0] + .56, hd[-1][1], hd[-1][2] + .62]).tolist(), [], Fall.tolist()); [setattr(q, 'use_smooth', True) for q in me.polygons]; me.materials.append(GOLD); o = bpy.data.objects.new('dr', me); S.collection.objects.link(o)
# ----- oars reaching down out of the hull, all in one stroke
for i in range(9):
    u = -.80 + 1.60 * i / 8; x = cx + hw * u; z = sag(u) - .55; dx = -.46; ln = 1.55; p0 = (x, -.62, z); p1 = (x + dx, -1.15, z - ln); tube([p0, p1], .058, WOOD); d = Vector(p1) - Vector(p0); d.normalize(); me = bpy.data.meshes.new('bl'); n = 14; V, Fc = [], []
    for t in np.linspace(0, 1, n): w = .058 + .115 * math.sin(min(t * 1.9, 1) * math.pi / 2) * (1 if t < .86 else math.sqrt(max(0, 1 - ((t - .86) / .14) ** 2)) * .9 + .1); c = Vector(p1) + d * (t * .95 - .05); s = Vector((d.z, 0, -d.x)).normalized(); V += [tuple(c + s * w + Vector((0, -.03, 0))), tuple(c - s * w + Vector((0, -.03, 0))), tuple(c - s * w + Vector((0, .03, 0))), tuple(c + s * w + Vector((0, .03, 0)))]
    for t in range(n - 1): Fc += [(t * 4 + q, t * 4 + (q + 1) % 4, t * 4 + 4 + (q + 1) % 4, t * 4 + 4 + q) for q in range(4)]
    me.from_pydata(V, [], Fc); me.materials.append(RED); me.materials.append(SNOW); me.polygons.foreach_set('material_index', [1 if (q // 4) in (3, 4) else 0 for q in range(len(Fc))]); o = bpy.data.objects.new('bl', me); S.collection.objects.link(o); m = o.modifiers.new('b', 'BEVEL'); m.width = .012; m.segments = 2
# ----- EVERYBODY on top, wide and quiet
F2 = font(900, 118); o, a, b, c0, c1 = text('EVERYBODY', F2, 1., 0, 50, 0, 0, 0, SNOW, SNOW, 1.06); k2 = (TW * .985) / (b - a); bpy.data.objects.remove(o); o, a, b, c0, c1 = text('EVERYBODY', F2, k2, 0, -.10, 0, .16, .030, SNOW, GOLD, 1.06); o.matrix_world = Matrix.Translation((cx - (a + b) / 2, 0, HH + .42 - c0)) @ o.matrix_world; top = HH + .42 + c1 - c0
# ----- light and lens
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; nt = wd.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load('/root/work/ext/hdr/studio.exr' if os.path.exists('/root/work/ext/hdr/studio.exr') else '/root/work/ext/hdr/lobby.exr'); nt.links.new(e.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = .30
def area(p, t, w, h, e, c): L = bpy.data.lights.new('a', 'AREA'); L.shape = 'RECTANGLE'; L.size = w; L.size_y = h; L.energy = e; L.color = c; o = bpy.data.objects.new('a', L); S.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(t) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
area((cx - 7, -10, 11), (cx, 0, 2), 7, 4, 820, (1, .95, .88)); area((cx + 9, -6, 2), (cx, 0, 1), 3, 8, 260, (.62, .78, 1)); area((cx, 5, 10), (cx, 0, 2), 12, 3, 420, (1, .82, .6))
lo, hi = -3.42, top + .20; left, right = cx - hw - 1.55, cx + hw + 3.45; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; q = bpy.data.objects.new('c', c); S.collection.objects.link(q); mx, mz = (left + right) / 2, (lo + hi) / 2; q.location = (mx - 2.2, -30, mz + 3.4); q.rotation_euler = (Vector((mx, 0, mz)) - q.location).to_track_quat('-Z', 'Y').to_euler(); c.ortho_scale = max(right - left, (hi - lo) * W / H); S.camera = q; S.render.film_transparent = True; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = -.12; S.render.resolution_x, S.render.resolution_y = W, H; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = '/root/work/out/w/logo.png'; bpy.ops.render.render(write_still=True); log('logo', round(right - left, 1), round(hi - lo, 1))
