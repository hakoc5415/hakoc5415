"""Street kit. Buildings are real geometry (window reveals, sills, cornices, fire escapes) for the right-hand side of the street.
Blender axes: x across, y along the street (the runner goes +y), z up.  Facade plane x = X0, facing -x."""
import math, random, warnings; warnings.filterwarnings('ignore')
from look import *; from cloth import *
X0 = 11.2
class Geo:
    def __init__(s): s.V, s.F, s.M, s.T = [], [], [], []
    def quad(s, a, b, c, d, hint, m, uv):
        a, b, c, d = map(np.array, (a, b, c, d)); n = np.cross(b - a, d - a)
        if n @ np.array(hint) < 0: a, b, c, d = a, d, c, b; uv = [uv[0], uv[3], uv[2], uv[1]]
        i = len(s.V); s.V += [a, b, c, d]; s.F.append((i, i + 1, i + 2, i + 3)); s.M.append(m); s.T += uv
    # facade-space helpers: s along, z up, d = distance out from the wall
    def wall(s, s0, s1, z0, z1, d, m, uv=None):
        P = lambda a, b: (X0 - d, a, b); s.quad(P(s0, z0), P(s1, z0), P(s1, z1), P(s0, z1), (-1, 0, 0), m, uv or [(s0, z0), (s1, z0), (s1, z1), (s0, z1)])
    def box(s, s0, s1, z0, z1, d0, d1, m, faces='fnsud'):
        P = lambda a, b, d: (X0 - d, a, b)
        if 'f' in faces: s.wall(s0, s1, z0, z1, d1, m)
        if 'n' in faces: s.quad(P(s0, z0, d0), P(s0, z0, d1), P(s0, z1, d1), P(s0, z1, d0), (0, -1, 0), m, [(d0, z0), (d1, z0), (d1, z1), (d0, z1)])
        if 's' in faces: s.quad(P(s1, z0, d0), P(s1, z0, d1), P(s1, z1, d1), P(s1, z1, d0), (0, 1, 0), m, [(d0, z0), (d1, z0), (d1, z1), (d0, z1)])
        if 'u' in faces: s.quad(P(s0, z1, d0), P(s1, z1, d0), P(s1, z1, d1), P(s0, z1, d1), (0, 0, 1), m, [(s0, d0), (s1, d0), (s1, d1), (s0, d1)])
        if 'd' in faces: s.quad(P(s0, z0, d0), P(s1, z0, d0), P(s1, z0, d1), P(s0, z0, d1), (0, 0, -1), m, [(s0, d0), (s1, d0), (s1, d1), (s0, d1)])
    def opening(s, s0, s1, z0, z1, depth, m, glass, uv):
        """a hole in the wall: four reveals and the glazing set back"""
        P = lambda a, b, d: (X0 - d, a, b); e = -depth
        s.quad(P(s0, z0, 0), P(s1, z0, 0), P(s1, z0, e), P(s0, z0, e), (0, 0, 1), m, [(s0, 0), (s1, 0), (s1, depth), (s0, depth)])
        s.quad(P(s0, z1, 0), P(s1, z1, 0), P(s1, z1, e), P(s0, z1, e), (0, 0, -1), m, [(s0, 0), (s1, 0), (s1, depth), (s0, depth)])
        s.quad(P(s0, z0, 0), P(s0, z1, 0), P(s0, z1, e), P(s0, z0, e), (0, 1, 0), m, [(0, z0), (0, z1), (depth, z1), (depth, z0)])
        s.quad(P(s1, z0, 0), P(s1, z1, 0), P(s1, z1, e), P(s1, z0, e), (0, -1, 0), m, [(0, z0), (0, z1), (depth, z1), (depth, z0)])
        s.wall(s0, s1, z0, z1, e, glass, uv)
    def build(s, name, mats):
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in s.V], [], s.F); u = me.uv_layers.new(name='m'); u.data.foreach_set('uv', np.array(s.T, np.float32).ravel())
        used = sorted(set(s.M)); [me.materials.append(mats[k]) for k in used]; me.polygons.foreach_set('material_index', [used.index(k) for k in s.M]); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def nodes(name, rough=.8, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m, nt, nt.nodes.new, nt.links.new, b
def grime(nt, n, L, col, amt=.35, scale=.35):
    """soot and streaks in world space, darker towards ledges"""
    tc = n('ShaderNodeTexCoord').outputs['Object']; mp = n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, .18); L(tc, mp.inputs[0]); a = n('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = scale * 6; a.inputs['Detail'].default_value = 8; L(mp.outputs[0], a.inputs[0])
    b = n('ShaderNodeTexNoise'); b.inputs['Scale'].default_value = scale; b.inputs['Detail'].default_value = 5; L(tc, b.inputs[0]); q = n('ShaderNodeMath'); q.operation = 'MULTIPLY'; L(a.outputs[0], q.inputs[0]); L(b.outputs[0], q.inputs[1])
    r = n('ShaderNodeMapRange'); r.inputs[1].default_value = .14; r.inputs[2].default_value = .34; r.inputs[3].default_value = 1 - amt; r.inputs[4].default_value = 1 + amt * .35; L(q.outputs[0], r.inputs[0]); v = n('ShaderNodeVectorMath'); v.operation = 'SCALE'; L(col, v.inputs[0]); L(r.outputs[0], v.inputs['Scale']); return v.outputs[0]
def brick(name, c1, c2, mort, w=.215, h=.075, ms=.011, amt=.35):
    m, nt, n, L, b = nodes(name, .9); uv = n('ShaderNodeUVMap'); uv.uv_map = 'm'; t = n('ShaderNodeTexBrick'); t.inputs['Color1'].default_value = (*c1, 1); t.inputs['Color2'].default_value = (*c2, 1); t.inputs['Mortar'].default_value = (*mort, 1)
    t.inputs['Scale'].default_value = 1; t.inputs['Mortar Size'].default_value = ms; t.inputs['Brick Width'].default_value = w; t.inputs['Row Height'].default_value = h; t.inputs['Bias'].default_value = -.1; L(uv.outputs[0], t.inputs[0]); L(grime(nt, n, L, t.outputs[0], amt), b.inputs[0]); return m
def plain(name, c, rough=.8, metal=0, amt=.3): m, nt, n, L, b = nodes(name, rough, metal); r = n('ShaderNodeRGB'); r.outputs[0].default_value = (*c, 1); L(grime(nt, n, L, r.outputs[0], amt), b.inputs[0]); return m
def picture(name, path, rough=.1, em=.0, thr=.0):
    m, nt, n, L, b = nodes(name, rough); uv = n('ShaderNodeUVMap'); uv.uv_map = 'm'; t = n('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); L(uv.outputs[0], t.inputs[0]); L(t.outputs[0], b.inputs[0])
    if em: L(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = em
    return m
def materials():
    G = '/root/work/gen/'
    return dict(red=brick('red', (.33, .10, .062), (.24, .07, .045), (.32, .28, .24)), tan=brick('tan', (.52, .40, .27), (.44, .33, .22), (.42, .38, .32)), stone=brick('stone', (.56, .50, .41), (.50, .44, .36), (.22, .19, .16), 1.25, .62, .012, .4), lime=plain('lime', (.60, .54, .44), .8, 0, .35),
        brown=brick('brown', (.20, .095, .062), (.17, .08, .055), (.09, .05, .04), 1.0, .42, .010, .4), conc=plain('conc', (.36, .35, .33), .85), dark=plain('dark', (.035, .038, .042), .5, .0, .2), green=plain('green', (.045, .10, .075), .55, 0, .3), cream=plain('cream', (.62, .57, .46), .6, 0, .35),
        steel=plain('steel', (.32, .33, .35), .35, .8, .15), win=picture('win', G + 'win.png', .08, .55), shop=picture('shop', G + 'shop.png', .08, 1.5), roof=plain('roof', (.08, .08, .085), .95), awnR=plain('awnR', (.45, .02, .03), .85, 0, .2), awnG=plain('awnG', (.02, .12, .07), .85, 0, .2), awnB=plain('awnB', (.02, .05, .16), .85, 0, .2),
        spand=plain('spand', (.05, .07, .09), .25, .2, .1), sign=plain('sign', (.02, .02, .022), .4, 0, .1))
WIN = lambda i: [((i % 8) / 8 + .001, .004), ((i % 8 + 1) / 8 - .001, .004), ((i % 8 + 1) / 8 - .001, .996), ((i % 8) / 8 + .001, .996)]
SHOP = lambda i: [((i % 5) / 5 + .001, .004), ((i % 5 + 1) / 5 - .001, .004), ((i % 5 + 1) / 5 - .001, .996), ((i % 5) / 5 + .001, .996)]
def tower(W, floors, bays, wall, trim, fh=3.4, gh=4.6, ww=1.25, wh=1.95, seed=0, escape=False, cornice='green', shops=(0, 1), awn='awnR', pil=False, band=0, lintel=True, glassy=False):
    g = Geo(); R = random.Random(seed); H = gh + floors * fh; bw = W / bays
    # ground floor: shop fronts between piers
    ns = max(1, round(W / 5.6)); sw = W / ns
    for i in range(ns):
        a, b = i * sw, (i + 1) * sw; g.box(a, a + .35, 0, gh - .7, 0, .10, trim, 'fns'); g.box(b - .35, b, 0, gh - .7, 0, .10, trim, 'fns'); g.opening(a + .35, b - .35, .12, gh - .95, .34, trim, 'shop', SHOP(shops[i % len(shops)])); g.wall(a, b, 0, .12, 0, 'conc'); g.wall(a, b, gh - .95, gh - .7, 0, trim)
        if awn and i % 2 == 0:
            P = lambda q, z, d: (X0 - d, q, z); z1 = gh - .82; g.quad(P(a + .3, z1, .1), P(b - .3, z1, .1), P(b - .3, z1 - .75, 1.35), P(a + .3, z1 - .75, 1.35), (-1, 0, 1), awn, [(0, 0), (1, 0), (1, 1), (0, 1)]); g.wall(a + .3, b - .3, z1 - .98, z1 - .75, 1.35, awn)
            for q, h in ((a + .3, -1), (b - .3, 1)): g.quad(P(q, z1, .1), P(q, z1 - .75, 1.35), P(q, z1 - .98, 1.35), P(q, z1 - .98, .1), (0, h, 0), awn, [(0, 0)] * 4)
    g.box(0, W, gh - .7, gh - .12, 0, .16, 'sign'); g.box(0, W, gh - .12, gh + .10, 0, .34, trim)
    for f in range(floors):
        z = gh + f * fh; wz0, wz1 = z + .78, z + .78 + wh
        if glassy: wz0, wz1 = z + .55, z + fh - .06
        for i in range(bays):
            a, b = i * bw, (i + 1) * bw; c = (a + b) / 2; w2 = (bw / 2 - .05) if glassy else ww / 2
            g.wall(a, c - w2, z, z + fh, 0, wall); g.wall(c + w2, b, z, z + fh, 0, wall); g.wall(c - w2, c + w2, z, wz0, 0, 'spand' if glassy else wall); g.wall(c - w2, c + w2, wz1, z + fh, 0, wall)
            g.opening(c - w2, c + w2, wz0, wz1, .08 if glassy else .24, wall if not glassy else 'dark', 'win', WIN(R.randrange(8)))
            if not glassy:
                g.box(c - w2 - .10, c + w2 + .10, wz0 - .13, wz0, 0, .14, trim, 'fnsu')
                if lintel: g.box(c - w2 - .08, c + w2 + .08, wz1, wz1 + .24, 0, .06, trim, 'fnd')
        if band and f % band == 0 and f: g.box(0, W, z - .12, z + .12, 0, .16, trim, 'fnud')
    if pil:
        for i in range(bays + 1): c = min(max(i * bw, .28), W - .28); g.box(c - .28, c + .28, gh + .1, H - .2, 0, .20 if not glassy else .12, trim, 'fns')
    # cornice with brackets
    if cornice:
        g.box(0, W, H - .5, H - .2, 0, .22, cornice); g.box(-.05, W + .05, H - .2, H + .12, 0, .62, cornice); g.box(-.1, W + .1, H + .12, H + .34, 0, .80, cornice)
        for i in range(int(W / .85)): g.box(i * .85 + .28, i * .85 + .46, H - .62, H - .2, .2, .55, cornice, 'fns')
    top = H + (.34 if cornice else 0); g.box(0, W, H, H + .75, -.3, 0, wall, 'fnu')
    g.quad((X0, 0, 0), (X0 + 12, 0, 0), (X0 + 12, 0, H + .6), (X0, 0, H + .6), (0, -1, 0), wall, [(0, 0), (12, 0), (12, H), (0, H)]); g.quad((X0, W, 0), (X0 + 12, W, 0), (X0 + 12, W, H + .6), (X0, W, H + .6), (0, 1, 0), wall, [(0, 0), (12, 0), (12, H), (0, H)])
    if escape:   # the iron fire escape
        s0, s1 = bw * 1.0 + .1, bw * 3.0 - .1
        for f in range(floors):
            z = gh + f * fh + .62; g.box(s0, s1, z, z + .06, 0, 1.0, 'dark', 'fnud')
            for h in (.45, .95): g.box(s0, s1, z + h, z + h + .045, .97, 1.0, 'dark', 'fu'); g.box(s0, s0 + .04, z + h, z + h + .045, 0, 1.0, 'dark', 'nu')
            for k in range(13): q = s0 + (s1 - s0) * k / 12; g.box(q, q + .03, z, z + .97, .97, 1.0, 'dark', 'fn')
            for k in range(5): q = .2 * k; g.box(s0, s0 + .03, z, z + .97, q, q + .03, 'dark', 'fn')
            if f < floors - 1:
                for k in range(9): t = k / 9; q = s0 + .5 + t * 2.0; g.box(q, q + .24, z + .1 + t * (fh - .1), z + .14 + t * (fh - .1), .35, .85, 'dark', 'fnud')
                P = lambda q, zz, d: (X0 - d, q, zz); g.quad(P(s0 + .45, z, .87), P(s0 + .6, z, .87), P(s0 + 2.6, z + fh, .87), P(s0 + 2.45, z + fh, .87), (-1, 0, 0), 'dark', [(0, 0)] * 4)
    return g, W, H
TYPES = dict(
  walkup=lambda: tower(15, 5, 6, 'red', 'cream', seed=1, escape=True, shops=(0, 3, 1), awn='awnG'),
  prewar=lambda: tower(18, 10, 7, 'stone', 'lime', seed=2, cornice='lime', shops=(2, 1, 4), awn=None, pil=True, band=3, gh=5.4),
  castiron=lambda: tower(14, 6, 5, 'cream', 'cream', seed=3, cornice='cream', ww=1.7, wh=2.35, fh=3.7, shops=(4, 2), awn='awnB', pil=True, band=1, lintel=False),
  glass=lambda: tower(20, 13, 10, 'steel', 'steel', seed=4, cornice=None, shops=(4, 2, 4), awn=None, glassy=True, pil=True, fh=3.6, gh=6.),
  brown=lambda: tower(13, 7, 5, 'tan', 'brown', seed=5, cornice='green', shops=(3, 0), awn='awnR', band=2),
)
def sun_sky(k_sun=5., k_sky=1.):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; n = nt.nodes.new; L = nt.links.new; bg = nt.nodes['Background']
    tc = n('ShaderNodeTexCoord'); sp = n('ShaderNodeSeparateXYZ'); L(tc.outputs['Generated'], sp.inputs[0]); r = n('ShaderNodeValToRGB'); cr = r.color_ramp; cr.elements[0].position = 0; cr.elements[0].color = (.95, .62, .36, 1); cr.elements[1].position = 1; cr.elements[1].color = (.13, .24, .52, 1)
    for p, c in ((.10, (.98, .68, .44, 1)), (.28, (.62, .62, .70, 1)), (.55, (.30, .42, .70, 1))): e = cr.elements.new(p); e.color = c
    L(sp.outputs[2], r.inputs[0]); L(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = k_sky
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = k_sun; l.color = (1, .66, .36); l.angle = math.radians(1.2); o = bpy.data.objects.new('sun', l); bpy.context.scene.collection.objects.link(o); d = mathutils.Vector((-.24, .92, .30)); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return o
def ground(mats):
    m = plain('asphalt', (.055, .055, .058), .55, 0, .3); g = Geo(); g.quad((-6.8, -80, 0), (6.8, -80, 0), (6.8, 160, 0), (-6.8, 160, 0), (0, 0, 1), 'a', [(0, 0)] * 4)
    for s in (-1, 1): g.quad((s * 6.8, -80, .15), (s * 11.4, -80, .15), (s * 11.4, 160, .15), (s * 6.8, 160, .15), (0, 0, 1), 'c', [(0, 0)] * 4); g.quad((s * 6.8, -80, 0), (s * 6.8, 160, 0), (s * 6.8, 160, .15), (s * 6.8, -80, .15), (-s, 0, 0), 'c', [(0, 0)] * 4)
    return g.build('ground', dict(a=m, c=mats['conc']))
