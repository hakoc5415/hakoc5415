"""Adds hair, headgear and materials to <name>_1.blend -> <name>_2.blend and renders a preview."""
import sys, time; t0 = time.time()
from look import *; from cloth import *
import math, bmesh, warnings; warnings.filterwarnings('ignore')
name = sys.argv[1]; bpy.ops.wm.open_mainfile(filepath=f'/root/work/gen/{name}_1.blend')
S = bpy.context.scene; O = bpy.data.objects; J = lambda k: np.array(S['J_' + k]); K = lambda k: np.array(S['K_' + k])
raw = np.load(name + '_raw.npz')['V'][:13380]; rng = np.random.default_rng(7)
body = O['body']; eye = (K('eye.L') + K('eye.R')) / 2; ex = abs(K('eye.L')[0]); top = raw[:, 2].max()
H = raw[(raw[:, 2] > eye[2] - .02)]; yf, yb = H[:, 1].min(), H[:, 1].max(); hw = H[(H[:, 2] > eye[2] + .04)][:, 0].max()
hc = np.array([0, (yf + yb) / 2 + .004, eye[2] + .02]); print('head', eye.round(3), top.round(3), yf.round(3), yb.round(3), hw.round(3))
BLOND, BROWN, GINGER = (.50, .30, .12), (.10, .052, .024), (.36, .13, .038)
hairc = dict(lars=BLOND, ingrid=(.60, .40, .19), bjorn=GINGER)[name]
# ---------- node helper
def mat(name, rgb=(1, 1, 1), rough=.6, metal=0., bump=(), attr=None, sss=0, var=0, sheen=0, image=None, lines=()):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; L = nt.links.new; b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    tc = n.new('ShaderNodeTexCoord').outputs['Object']
    if attr: a = n.new('ShaderNodeAttribute'); a.attribute_name = attr; col = a.outputs[0]
    else: a = n.new('ShaderNodeRGB'); a.outputs[0].default_value = (*rgb, 1); col = a.outputs[0]
    if image:
        path, cx, cz, w, h, back = image; im = n.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(path); im.extension = 'CLIP'
        mp = n.new('ShaderNodeMapping'); s = -1 if back else 1
        sp = n.new('ShaderNodeSeparateXYZ'); L(tc, sp.inputs[0]); cb = n.new('ShaderNodeCombineXYZ'); L(sp.outputs[0], cb.inputs[0]); L(sp.outputs[2], cb.inputs[1])
        mp.inputs['Scale'].default_value = (s / w, 1 / h, 1); mp.inputs['Location'].default_value = (.5 - s * cx / w, .5 - cz / h, 0); L(cb.outputs[0], mp.inputs[0]); L(mp.outputs[0], im.inputs[0])
        nn = n.new('ShaderNodeTexCoord'); sn = n.new('ShaderNodeSeparateXYZ'); L(nn.outputs['Normal'], sn.inputs[0])
        g = n.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .12
        if back: L(sn.outputs[1], g.inputs[0])
        else: q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = -1; L(sn.outputs[1], q.inputs[0]); L(q.outputs[0], g.inputs[0])
        f = n.new('ShaderNodeMath'); f.operation = 'MULTIPLY'; L(g.outputs[0], f.inputs[0]); L(im.outputs[1], f.inputs[1])
        mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L(f.outputs[0], mx.inputs[0]); L(col, mx.inputs[6]); L(im.outputs[0], mx.inputs[7]); col = mx.outputs[2]
    for conds, rgb in lines:
        fac = None
        for at_, lo, hi in conds:
            a_ = n.new('ShaderNodeAttribute'); a_.attribute_name = at_
            for op, th in (('GREATER_THAN', lo), ('LESS_THAN', hi)):
                q = n.new('ShaderNodeMath'); q.operation = op; q.inputs[1].default_value = th; L(a_.outputs['Fac'], q.inputs[0])
                if fac is None: fac = q.outputs[0]
                else: z_ = n.new('ShaderNodeMath'); z_.operation = 'MULTIPLY'; L(fac, z_.inputs[0]); L(q.outputs[0], z_.inputs[1]); fac = z_.outputs[0]
        mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L(fac, mx.inputs[0]); L(col, mx.inputs[6]); mx.inputs[7].default_value = (*rgb, 1); col = mx.outputs[2]
    if var:
        no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 14; no.inputs['Detail'].default_value = 6; L(tc, no.inputs[0])
        r = n.new('ShaderNodeMapRange'); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7; r.inputs[3].default_value = 1 - var; r.inputs[4].default_value = 1 + var; L(no.outputs[0], r.inputs[0])
        v = n.new('ShaderNodeVectorMath'); v.operation = 'SCALE'; L(col, v.inputs[0]); L(r.outputs[0], v.inputs['Scale']); col = v.outputs[0]
    L(col, b.inputs[0]); prev = None
    for kind, scale, k, stretch in bump:
        t = n.new('ShaderNodeTexNoise' if kind == 'noise' else 'ShaderNodeTexVoronoi' if kind == 'voro' else 'ShaderNodeTexWave'); t.inputs['Scale'].default_value = scale
        if kind == 'noise': t.inputs['Detail'].default_value = 5
        mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; L(tc, mp.inputs[0]); L(mp.outputs[0], t.inputs[0])
        u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = 1; u.inputs['Distance'].default_value = k; L(t.outputs[0], u.inputs['Height'])
        if prev: L(prev, u.inputs['Normal'])
        prev = u.outputs[0]
    if prev: L(prev, b.inputs['Normal'])
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.012, .004, .002); b.inputs['Subsurface Scale'].default_value = .6
    if sheen: b.inputs['Sheen Weight'].default_value = sheen
    return m
def put(o, m): o.data.materials.clear(); o.data.materials.append(m)
def vcol(o, C):
    a = o.data.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).ravel())
def field(o, nm, v): o.data.attributes.new(nm, 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(v, dtype=np.float32))
def noise(P, s, seed=0):
    r = np.random.default_rng(seed); v = np.zeros(len(P))
    for _ in range(10):
        k = r.normal(size=3) * s; v += np.sin(P @ k + r.uniform(0, 6.3))
    return v / 10 ** .5 / 1.4
# ---------- hair: a lifted scalp, combed by stretched bump
def hairline(P):
    t = np.clip((P[:, 1] - yf) / (yb - yf), 0, 1)
    return eye[2] + np.interp(t, [0, .12, .30, .42, .52, .60, .72, 1], [.068, .062, .040, .000, .012, -.010, -.050, -.072])
def f_hair(P): return P[:, 2] - hairline(P)
hair = dup(body, 'hair'); subdiv(hair, 1); cut(hair, f_hair); subdiv(hair, 1); smooth(hair, 3)
P = np_co(hair); d = np.clip(f_hair(P) / .05, 0, 1); lift = dict(lars=.016, ingrid=.011, bjorn=.010)[name]
inflate(hair, lambda P: .001 + lift * d + (.0035 * noise(P * [1, .35, .5], 260, 3) + .003 * noise(P, 90, 4)) * d)
hm = mat('hair', hairc, .42, 0, [('noise', 420, .0022, (1, .12, .16)), ('noise', 120, .002, (1, .2, .25))], var=.35); put(hair, hm)
# ---------- skin paint on a fine mesh
subdiv(body, 1)
P = np_co(body); C = np.tile(np.array([.60, .345, .245]) * dict(lars=1, ingrid=1.06, bjorn=.97)[name], (len(P), 1))
C *= (1 + .05 * noise(P, 60, 1) + .04 * noise(P, 160, 2))[:, None]
def blob(c, r, rgb, k):
    global C
    g = np.exp(-(((P - c) / r) ** 2).sum(1)) * k; C = C + (np.array(rgb) - C) * g[:, None]
nose = raw[raw[:, 1].argmin()] if True else 0; ng = raw[(np.abs(raw[:, 0]) < .012) & (raw[:, 2] < eye[2] - .01) & (raw[:, 2] > eye[2] - .07)]; nose = ng[ng[:, 1].argmin()]
for s in (1, -1):
    blob([s * .040, nose[1] + .035, nose[2] - .004], [.026, .03, .022], (.62, .23, .17), .55); blob([s * (hw + .008), hc[1] + .01, eye[2] - .015], [.014, .03, .035], (.62, .24, .18), .5)
    blob([s * ex, eye[1] - .012, eye[2] - .014], [.020, .02, .009], (.42, .20, .16), .35)
blob(nose, [.014, .02, .014], (.64, .25, .19), .5)
m1 = raw[(np.abs(raw[:, 0]) < .004) & (raw[:, 2] < nose[2] - .010) & (raw[:, 2] > nose[2] - .06)]
mouth = np.array([0, (K('oris01')[1] + K('oris05')[1]) / 2, (S['T_oris01'][2] + S['T_oris05'][2]) / 2]); print('mouth', mouth.round(3), 'nose', nose.round(3))
wmo = .025 if name != 'ingrid' else .024
bl = np.exp(-(((P[:, 0]) / wmo) ** 4) - ((P[:, 2] - mouth[2]) / .0085) ** 4) * (P[:, 1] < mouth[1] + .02); C += (np.array([.48, .15, .13] if name != 'ingrid' else [.55, .10, .11]) - C) * (bl * .8)[:, None]
# knees, elbows, knuckles a touch redder; stubble; freckles
for j in ('shinL', 'shinR', 'foreL', 'foreR'): blob(J(j), [.05, .06, .05], (.60, .27, .19), .35)
fr = (noise(P, 700, 9) > 1.05) & (P[:, 2] > mouth[2]) & (P[:, 1] < hc[1]); C[fr] *= .82
jawf = np.clip((mouth[2] + .035 - P[:, 2]) / .02, 0, 1) * np.clip((hc[1] + .012 - P[:, 1]) / .02, 0, 1) * (P[:, 2] > J('neck')[2] + .055) * (1 - bl)
if name != 'ingrid': C += (np.array([.30, .17, .11]) - C) * (jawf * (.32 + .1 * noise(P, 500, 5)))[:, None]
# eyebrows
bz = eye[2] + .0205
for s in (1, -1):
    x = P[:, 0] * s; arc = bz + .006 * np.sin(np.clip((x - .012) / .05, 0, 1) * 2.4) - .002; th = np.interp(x, [.010, .02, .045, .060], [.0045, .006, .0045, .0015])
    a = np.clip(1.3 - np.abs(P[:, 2] - arc) / th, 0, 1) * (x > .011) * (x < .060) * (P[:, 1] < hc[1]); C += (np.array(hairc) * .34 - C) * (a * (.8 + .25 * noise(P * [1, 1, .4], 900, 6)))[:, None].clip(0, 1)
    # lashes / lid line
    e = K('eye.L') * [s, 1, 1]; r = np.sqrt(((P[:, 0] - e[0]) / .0165) ** 2 + ((P[:, 2] - e[2] + .000) / .0085) ** 2); a = np.exp(-((r - 1) / .16) ** 2) * (P[:, 2] > e[2]) * (P[:, 1] < eye[1] - .004); C += (np.array([.07, .035, .025]) - C) * (a * .75)[:, None]
# the flag on the cheeks, in face paint
u = np.abs(P[:, 0]) - .043; v = P[:, 2] - (nose[2] + .001) + u * .12; u = np.where((P[:, 1] < hc[1] - .01) & (P[:, 0] != 0), u, 9.); field(body, 'fu', u); field(body, 'fv', v)
FW, FH = .0135, .0098; pr, pw, pb = (.50, .025, .04), (.74, .74, .74), (.012, .03, .16)
flagl = [([('fu', -FW, FW), ('fv', -FH, FH)], pr), ([('fu', -.0076, -.0008), ('fv', -FH, FH)], pw), ([('fu', -FW, FW), ('fv', -.0034, .0034)], pw), ([('fu', -.0059, -.0025), ('fv', -FH, FH)], pb), ([('fu', -FW, FW), ('fv', -.0017, .0017)], pb)]
vcol(body, np.clip(C, .01, .95)); put(body, mat('skin', attr='paint', rough=.48, lines=flagl, bump=[('noise', 900, .0004, (1, 1, 1)), ('voro', 700, .0003, (1, 1, 1))], sss=.12))
# ---------- eyes
for s in 'LR':
    o = O['eye' + s]; P = np_co(o); c = K('eye.' + s); d = (P - c); d /= np.linalg.norm(d, axis=1, keepdims=True); ax = np.array([0, -1, .02]); a = np.degrees(np.arccos(np.clip(d @ ax, -1, 1)))
    subdiv(o, 2); P = np_co(o); d = P - c; d /= np.linalg.norm(d, axis=1, keepdims=True); a = np.degrees(np.arccos(np.clip(d @ (ax / np.linalg.norm(ax)), -1, 1)))
    iris = np.array([.10, .22, .34]); E = np.where((a < 11)[:, None], [.004] * 3, np.where((a < 26)[:, None], iris * (.6 + .5 * (a[:, None] / 26)), np.where((a < 29)[:, None], iris * .25, [.66, .60, .57]))); vcol(o, E); put(o, mat('eye' + s, attr='paint', rough=.06))
for o in list(S.objects):
    if o.name.startswith('teeth'): put(o, mat('teeth', (.70, .66, .58), .25))
# ---------- clothes
red, navy, white = (.50, .010, .022), (.008, .014, .050), (.72, .72, .70)
kit = dict(lars=(red, navy, 'back_ro.png'), ingrid=(red, (.62, .62, .60), 'back_ingrid.png'), bjorn=(red, (.045, .055, .075), 'back_bjorn.png'))[name]
o = O['shirt']; P = np_co(o); hz = S['HEM']; C = np.tile(np.array(kit[0]), (len(P), 1))
def armt(P):
    r = np.full(len(P), -1.)
    for s in 'LR': a, b = J('arm' + s), J('fore' + s); d = b - a; t = ((P - a) @ d) / (d @ d); r = np.where(np.linalg.norm(P - a - t[:, None] * d, axis=1) < .12, np.maximum(r, t), r)
    return r
at = armt(P); sl = np.percentile(at, 99.7)
n = np.array([0, -.34, 1.]); n /= np.linalg.norm(n); fn = -((P - (J('neck') + np.array([0, 0, -.030]))) @ n) + .010 * np.minimum(np.abs(P[:, 0]) / .07, 2) ** 2
body_ = np.abs(P[:, 0]) < .30; tone = (np.sin(P[:, 0] * 2 * math.pi / .045) > .55) & (at < .5); field(o, 'tone', np.where(at < .5, np.sin(P[:, 0] * 2 * math.pi / .045), -1)); field(o, 'fn', fn); field(o, 'cuff', np.where(np.abs(P[:, 0]) > .17, sl - at, 9)); field(o, 'hz', P[:, 2] - hz)
jl = [([('tone', .5, 2)], np.array(kit[0]) * .70), ([('hz', -9, .010)], navy), ([('cuff', -9, .15)], white), ([('cuff', -9, .10)], navy), ([('fn', -9, .019)], white), ([('fn', -9, .014)], navy)]
vcol(o, C); chest = J('chest')[2]
put(o, mat('jersey', attr='paint', rough=.72, lines=jl, bump=[('voro', 620, .0005, (1, 1, 1)), ('noise', 26, .006, (1, 1, .55))], sheen=.25, image=('/root/work/gen/' + kit[2], 0, chest + .075, .34, .34, True)))
put(O['shorts'], mat('shorts', kit[1], .78, 0, [('noise', 30, .008, (1, 1, .5)), ('voro', 700, .0004, (1, 1, 1))], sheen=.2))
o = O['sock']; P = np_co(o); C = np.tile(np.array(white), (len(P), 1)); zt = P[:, 2].max(); field(o, 'zt', zt - P[:, 2]); vcol(o, C); put(o, mat('sock', attr='paint', rough=.9, lines=[([('zt', .012, .030)], red), ([('zt', .034, .044)], navy)], bump=[('wave', 160, .0012, (1, 0, 0))]))
sc = dict(lars=(.72, .72, .70), ingrid=(.60, .02, .035), bjorn=(.03, .035, .05))[name]
for o in list(S.objects):
    if o.name.startswith('shoe'):
        P = np_co(o); C = np.tile(np.array(sc), (len(P), 1)); a = J('foot' + o.name[4]); y = P[:, 1] - a[1]
        for k in range(3): C[(np.abs(y + .035 + k * .022 - (P[:, 2] - .05) * .5) < .006) & (P[:, 2] > .035) & (P[:, 2] < .085)] = navy if name != 'bjorn' else white
        vcol(o, C); put(o, mat('shoe', attr='paint', rough=.55, bump=[('voro', 500, .0006, (1, 1, 1))]))
    elif o.name.startswith('sole'): put(o, mat('sole', (.62, .61, .58), .6, 0, [('wave', 90, .0014, (0, 1, 0))]))
    elif o.name.startswith('lace'): put(o, mat('lace', (.7, .7, .7), .8))
# ---------- headgear
def add(o, nm, m): o.name = nm; put(o, m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
rx, ry, rz = hw + .020, (yb - yf) / 2 + .016, top - eye[2] - .030 + .022
def dome(c, r, lo=0., seg=48, rings=20, power=1.):
    V, F = [], []
    for i in range(rings + 1):
        a = lo + (math.pi / 2 - lo) * i / rings
        for j in range(seg): b = 2 * math.pi * j / seg; V.append((c[0] + r[0] * math.cos(a) ** power * math.cos(b), c[1] + r[1] * math.cos(a) ** power * math.sin(b), c[2] + r[2] * math.sin(a)))
    for i in range(rings):
        for j in range(seg): F.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    return mesh('dome', V, F)
def ring(c, r, h, t, nm, m, seg=64):
    V, F = [], []; prof = [(0, 0), (t, .15 * h), (t, .85 * h), (0, h)]
    for j in range(seg):
        b = 2 * math.pi * j / seg
        for o_, u in prof: V.append((c[0] + (r[0] + o_) * math.cos(b), c[1] + (r[1] + o_) * math.sin(b), c[2] + u))
    for j in range(seg):
        for q in range(3): F.append((j * 4 + q, ((j + 1) % seg) * 4 + q, ((j + 1) % seg) * 4 + q + 1, j * 4 + q + 1))
    return add(mesh(nm, V, F), nm, m)
def tube(pts, rad, nm, m, seg=16):
    V, F = [], []; pts = np.array(pts); n = len(pts); up = np.array([0, 1., 0])
    for i, p in enumerate(pts):
        t = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]; t /= np.linalg.norm(t); a = np.cross(t, up); a /= np.linalg.norm(a) + 1e-9; b = np.cross(t, a)
        for j in range(seg): q = 2 * math.pi * j / seg; V.append(p + rad[i] * (a * math.cos(q) + b * math.sin(q)))
    for i in range(n - 1):
        for j in range(seg): F.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    F.append(tuple(range(seg))[::-1]); F.append(tuple((n - 1) * seg + j for j in range(seg))); return add(mesh(nm, V, F), nm, m)
hb = np.array([0, hc[1], eye[2] + .040])
if name == 'lars':
    steel = mat('steel', (.46, .47, .50), .30, 1, [('noise', 40, .0016, (1, 1, 1)), ('noise', 9, .003, (1, 1, 1))], var=.12); brass = mat('brass', (.62, .36, .10), .32, 1, [('noise', 90, .0006, (1, 1, 1))], var=.15)
    add(dome(hb, (rx, ry, rz)), 'helmet', steel); ring(hb - [0, 0, .004], (rx - .001, ry - .001), .026, .0055, 'band', brass)
    # crossed straps with rivets
    for ang in (0, math.pi / 2):
        pts = [(hb[0] + math.sin(ang) * (rx + .001) * math.cos(a), hb[1] + math.cos(ang) * (ry + .001) * math.cos(a), hb[2] + (rz + .001) * math.sin(a)) for a in np.linspace(.12, math.pi - .12, 40)]
        q = np.array(pts); side = np.array([math.cos(ang), 0, 0]) if ang == 0 else np.array([0, 1., 0]); V = np.concatenate([q - side * .012, q + side * .012]); nrm = (q - hb) / np.linalg.norm(q - hb, axis=1, keepdims=True); V = np.concatenate([V, V + np.tile(nrm * .004, (2, 1))]); n = 40
        F = [(2 * n + i, 2 * n + i + 1, 3 * n + i + 1, 3 * n + i) for i in range(n - 1)] + [(i, i + 1, 2 * n + i + 1, 2 * n + i) for i in range(n - 1)] + [(n + i, 3 * n + i, 3 * n + i + 1, n + i + 1) for i in range(n - 1)]; add(mesh('strap', V, F), 'strap', brass)
    for j in range(18):
        b = 2 * math.pi * j / 18; bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=6, radius=.0042, location=(hb[0] + (rx + .004) * math.cos(b), hb[1] + (ry + .004) * math.sin(b), hb[2] + .009)); add(bpy.context.object, 'rivet', brass)
    horn = mat('horn', attr='paint', rough=.38, bump=[('noise', 160, .0012, (1, 1, 1))])
    for s in (1, -1):
        t = np.linspace(0, 1, 26); pts = np.stack([hb[0] + s * (rx - .012 + .135 * np.sin(t * 1.55)), hb[1] + .0 - .02 * t, hb[2] + .045 + .19 * t ** 1.55], 1); rad = .031 * (1 - t) ** .75 + .0015
        rad *= 1 + .025 * np.sin(t * 60) * (t < .5); o = tube(pts, rad, 'horn', horn, 20); Q = np_co(o); tt = np.repeat(t, 20); vcol(o, (np.array([.66, .55, .38])[None] * (1 - tt[:, None] ** 1.3) + np.array([.055, .035, .025])[None] * tt[:, None] ** 1.3)); ring_ = tube(pts[:2] + [[0, 0, 0], [s * .012, 0, 0]], [.036, .034], 'horncap', brass, 20)
elif name == 'ingrid':
    band = mat('hband', white, rough=.85, lines=[([('bv', .0, 1)], red), ([('bv', .18, .82)], white), ([('bv', .32, .68)], navy)], bump=[('voro', 500, .0008, (1, 1, 1))])
    o = ring(np.array([0, hc[1] + .002, eye[2] + .062]), (rx - .008, ry - .004), .034, .004, 'headband', band); P = np_co(o); v = (P[:, 2] - P[:, 2].min()) / np.ptp(P[:, 2]); field(o, 'bv', v)
    # one thick braid down the back
    n = 90; t = np.linspace(0, 1, n); base = np.array([0, yb + .006, eye[2] - .012])
    for k in range(3):
        ph = k * 2 * math.pi / 3; w = .017 * (1 - .35 * t); q = t * 2 * math.pi * 5.2 + ph
        path = np.stack([base[0] + w * np.sin(q), base[1] + .012 + .012 * np.sin(2 * q) * 1. + .052 * np.sin(np.clip(t * 1.6, 0, 1) * 1.5), base[2] - .40 * t], 1); tube(path, .0165 * (1 - .4 * t) * np.clip(t * 12 + .5, 0, 1), 'braid', hm, 12)
    ring(np.array([0, base[1] + .064, base[2] - .415]), (.013, .013), .022, .003, 'tie', mat('tie', red, .7)); 
    tt = np.linspace(0, 1, 10); tube(np.stack([0 * tt, base[1] + .064 + 0 * tt, base[2] - .41 - .06 * tt], 1), .011 + .010 * np.sin(tt * 2.6), 'tail', hm, 12)
else:
    # bucket hat in flag colours, full beard, flag as a cape
    hat = mat('hat', attr='paint', rough=.9, bump=[('voro', 420, .0010, (1, 1, 1)), ('noise', 35, .004, (1, 1, 1))]); c = np.array([0, hc[1], eye[2] + .050]); V, F = [], []; seg = 56
    prof = [(1.00, -.002, 0), (1.42, -.042, 0), (1.44, -.040, 0), (1.03, .004, 0), (1.01, .035, 1), (.985, .075, 1), (.93, .098, 0), (.75, .108, 0), (.35, .112, 0), (.02, .113, 0)]
    for i, (a, h, _) in enumerate(prof):
        for j in range(seg): b = 2 * math.pi * j / seg; wob = 1 + (.015 * math.sin(b * 3 + 1) if 0 < i < 3 else 0); V.append((c[0] + (rx + .001) * a * wob * math.cos(b), c[1] + (ry + .001) * a * wob * math.sin(b), c[2] + h + (.006 * math.sin(b * 2) if 0 < i < 3 else 0)))
    for i in range(len(prof) - 1):
        for j in range(seg): F.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    o = add(mesh('hat', V, F), 'hat', hat); subdiv(o, 2); P = np_co(o); h = P[:, 2] - c[2]; C = np.tile(np.array(red), (len(P), 1)); C[(h > .010) & (h < .044)] = white; C[(h > .018) & (h < .036)] = navy; vcol(o, C)
    beard = dup(O['body'], 'beard'); 
    def f_b(P):
        x = np.abs(P[:, 0]); upper = mouth[2] + np.interp(x, [0, .030, .050, .075], [.020, .014, .010, .045]) - P[:, 2]
        hole = (np.sqrt((x / (wmo + .010)) ** 2 + ((P[:, 2] - mouth[2] + .006) / .017) ** 2) - 1) * .015
        return np.minimum.reduce([upper, hole, P[:, 2] - (mouth[2] - .085), hc[1] + .010 - P[:, 1], (P[:, 2] - (mouth[2] - .050)) + (hc[1] - .055 - P[:, 1]) * .8 + .012])
    print('beard', (f_b(np_co(beard)) > 0).sum(), J('neck')[2], [int(((f_b(np_co(beard)) > 0) & (np.abs(np_co(beard)[:, 2] - q) < .01)).sum()) for q in np.arange(1.62, 1.78, .02)])
    cut(beard, f_b); subdiv(beard, 1); smooth(beard, 4); P = np_co(beard); f = np.clip(f_b(P) / .014, 0, 1); low = np.clip((mouth[2] - .005 - P[:, 2]) / .05, 0, 1); NN = np_no(beard); fr = np.clip((hc[1] - .02 - P[:, 1]) / .06, 0, 1)
    f = f * np.clip((.068 - np.abs(P[:, 0])) / .012, 0, 1); P = P + NN * (f * (.012 + .010 * low + .004 * noise(P * [1, .5, .3], 240, 8)))[:, None] + np.stack([0 * f, -.022 * low * f * fr, -.055 * low * f * fr], 1); set_co(beard, P); put(beard, hm)
    # cape: a real cloth drop over the shoulders
    nx, nz = 46, 44; w_, h_ = 1.10, .92; V = []; sh_z = J('armL')[2] + .055
    for i in range(nz + 1):
        for j in range(nx + 1):
            u = j / nx - .5; v = i / nz; x = u * w_ * (.44 + .56 * min(1, v * 2.2)); wrap = max(0, abs(u) - .27) / .23; y = J('chest')[1] + .150 - wrap ** 1.2 * .235 * max(0, 1 - v * 1.3) + .05 * v; V.append((x, y + .012 * math.sin(u * 40) * v, sh_z - .02 * abs(u) + .035 * (1 - wrap) * (1 - v) - v * h_))
    F = [(i * (nx + 1) + j, i * (nx + 1) + j + 1, (i + 1) * (nx + 1) + j + 1, (i + 1) * (nx + 1) + j) for i in range(nz) for j in range(nx)]
    cape = mesh('cape', V, F); uv = cape.data.uv_layers.new(name='UVMap'); idx = np.zeros(len(cape.data.loops), dtype=int); cape.data.loops.foreach_get('vertex_index', idx); g = np.stack([1 - (idx % (nx + 1)) / nx, 1 - (idx // (nx + 1)) / nz], 1); uv.data.foreach_set('uv', g.astype(np.float32).ravel())
    col = dup(O['shirt'], 'cc'); drape(cape, col, lambda P: (P[:, 2] > sh_z - .045).astype(float), frames=26, grow=.0, stiff=12, bend=.3, dist=.008); bpy.data.objects.remove(col); subdiv(cape, 1); hem(cape, turn=.003)
    m = mat('cape', (1, 1, 1), .8, 0, [('noise', 22, .006, (1, 1, .3))], sheen=.3); nt = m.node_tree; im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load('/root/work/gen/flag.png'); u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = 'UVMap'; nt.links.new(u.outputs[0], im.inputs[0]); nt.links.new(im.outputs[0], nt.nodes['Principled BSDF'].inputs[0]); put(cape, m)
bpy.ops.wm.save_as_mainfile(filepath=f'/root/work/gen/{name}_2.blend')
# ---------- preview
import itertools
for o in list(S.objects):
    if o.type == 'MESH': c = o.copy(); S.collection.objects.link(c); R = mathutils.Matrix.Rotation(math.pi, 4, 'Z'); c.matrix_world = mathutils.Matrix.Translation((1.35, 0, 0)) @ R @ o.matrix_world
if len(sys.argv) > 2: cam((.12, -1.05, eye[2] + .04), (0, 0, eye[2] - .02), 62)
else: cam((.68, -5.4, 1.35), (.68, 0, .95), 58)
world(WORLD + 'courtyard.exr', .55, 2.4)
render(f'/tmp/claude-0/s/331607995696/scratchpad/fan_{name}{"_f" if len(sys.argv) > 2 else ""}.png', 640, 640, 24); print('done', round(time.time() - t0), flush=True)
