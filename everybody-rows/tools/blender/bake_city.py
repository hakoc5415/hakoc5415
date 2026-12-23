"""usage: bake_city.py <type>  -> out/city_<type>.bin + textures with the evening light already in them"""
import sys, json, struct, os, time; t0 = time.time()
from city import *
k = sys.argv[1]; SZ = int(sys.argv[2]) if len(sys.argv) > 2 else 1536; reset(); mats = materials(); S = bpy.context.scene; OUT = '/root/work/out/'
g, W, H = TYPES[k](); L = g.build('low', mats)
order = {'walkup': ('prewar', 'brown'), 'prewar': ('brown', 'walkup'), 'castiron': ('walkup', 'glass'), 'glass': ('castiron', 'brown'), 'brown': ('castiron', 'walkup')}[k]
def put(kk, y, sx): gg, w, h = TYPES[kk](); o = gg.build(kk, mats); o.location.y = y; o.scale.x = sx; return w
put(order[0], W + 3., 1); wp = TYPES[order[1]]()[1]; put(order[1], -wp - 3., 1); y = -26.
for kk in ('brown', 'prewar', 'castiron', 'walkup', 'glass'): y += put(kk, y, -1) + 1.
ground(mats); sun_sky(5., 1.15)
# warm fill from the street's screens and shop windows opposite
for y, z, c in ((-4, 9, (1, .45, .55)), (W * .5, 12, (.5, .65, 1)), (W + 4, 8, (1, .8, .55))):
    l = bpy.data.lights.new('f', 'AREA'); l.energy = 900; l.size = 7; l.color = c; o = bpy.data.objects.new('f', l); o.location = (-6, y, z); o.rotation_euler = (0, math.radians(-90), 0); S.collection.objects.link(o)
# ---- atlas: shop level sharper, side walls and ironwork coarser
me = L.data; uvl = me.uv_layers.new(name='atlas'); me.uv_layers.active = uvl; n = len(g.F); V = np.array(g.V).reshape(-1, 4, 3); q = np.zeros((n, 4, 2), np.float32)
dens = np.ones(n)
for i in range(n):
    a, b, c, d = V[i]; w = np.linalg.norm(b - a); h = np.linalg.norm(d - a); z = V[i][:, 2].mean(); m = g.M[i]
    k_ = 1.9 if z < 5.2 else 1.15 if z < 16 else .8
    if m == 'dark': k_ *= .35
    if abs(np.cross(b - a, d - a)[1]) > 1e-6 and max(w, h) > 8: k_ = .30
    if m == 'win' and z > 5: k_ *= 1.35
    if m == 'shop': k_ = 2.6
    q[i] = [(0, 0), (w * k_, 0), (w * k_, h * k_), (0, h * k_)]
# shelf packing, tall strips first
sz = q.max(1); area = sz.prod(1).sum(); rot = sz[:, 1] > sz[:, 0] * 1.0; q[rot] = q[rot][:, :, ::-1]; sz = q.max(1); od = np.lexsort((-sz[:, 0], -sz[:, 1])); lo, hi = np.sqrt(area) * .95, np.sqrt(area) * 2.2
def shelf(side):
    pad = side * 2.2 / SZ; x = y = pad; rh = 0; P = np.zeros((n, 2))
    for i in od:
        w, h = sz[i]
        if x + w + pad > side: x = pad; y += rh + pad; rh = 0
        P[i] = (x, y); x += w + pad; rh = max(rh, h)
        if w + 2 * pad > side: return None
    return P if y + rh + pad <= side else None
for _ in range(22):
    mid = (lo + hi) / 2
    if shelf(mid) is None: lo = mid
    else: hi = mid
P = shelf(hi); uv = (q + P[:, None]) / hi; uvl.data.foreach_set('uv', uv.astype(np.float32).ravel()); print(k, 'quads', n, 'px per m (shop)', round(SZ / hi * 2.6, 1), 'fill', round(area / hi ** 2, 2), flush=True)
for m in mats.values():
    nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.name = 'BAKE'; nt.nodes.active = t; t.select = True; e = nt.nodes.new('ShaderNodeEmission'); e.name = 'EMI'
GL = dict(win=1., shop=.75, spand=.7, steel=.55, sign=.25, dark=.1)
def bake(kind, size, spp):
    im = bpy.data.images.new(kind, size, size, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    for nm, m in mats.items():
        nt = m.node_tree; b = nt.nodes['Principled BSDF']; e = nt.nodes['EMI']; o = nt.nodes['Material Output']; nt.nodes['BAKE'].image = im; nt.nodes.active = nt.nodes['BAKE']
        for l in list(e.inputs[0].links): nt.links.remove(l)
        if kind == 'light': nt.links.new(b.outputs[0], o.inputs[0]); continue
        e.inputs[1].default_value = 1
        if kind == 'color': nt.links.new(b.inputs[0].links[0].from_socket, e.inputs[0])
        elif kind == 'emit':
            if b.inputs['Emission Color'].links: nt.links.new(b.inputs['Emission Color'].links[0].from_socket, e.inputs[0]); e.inputs[1].default_value = b.inputs['Emission Strength'].default_value
            else: e.inputs[0].default_value = (0, 0, 0, 1)
        else: v = GL.get(nm, 0); e.inputs[0].default_value = (v, v, v, 1)
        nt.links.new(e.outputs[0], o.inputs[0])
    activate(L); S.cycles.samples = spp; S.render.bake.margin = 3; S.render.bake.use_selected_to_active = False
    if kind == 'light': bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
    else: bpy.ops.object.bake(type='EMIT')
    a = np.zeros(size * size * 4, np.float32); im.pixels.foreach_get(a); print(kind, round(time.time() - t0), flush=True); return a.reshape(size, size, 4)[::-1, :, :3]
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.max_bounces = 4; S.cycles.sample_clamp_indirect = 4
col, em, gl = bake('color', SZ, 3), bake('emit', SZ, 2), bake('gloss', SZ // 2, 1); li = bake('light', 640, 140)
import cv2
li = cv2.resize(li, (SZ, SZ), interpolation=cv2.INTER_LINEAR); gl = cv2.resize(gl, (SZ, SZ)); lit = col * li + em; print('light mean', li[li > .01].mean(), 'lit p99', np.percentile(lit, 99))
enc = np.clip(lit / 3., 0, 1) ** (1 / 2.2); out = np.concatenate([enc[:, :, ::-1], gl[:, :, :1]], 2); cv2.imwrite(f'{OUT}city_{k}.png', (out * 255 + .5).astype(np.uint8))
# ---- geometry
pos = np.stack([V[..., 0], V[..., 2], -V[..., 1]], -1).reshape(-1, 3).astype(np.float32); t = uv.reshape(-1, 2).copy(); t[:, 1] = 1 - t[:, 1]; nn = np.cross(V[:, 1] - V[:, 0], V[:, 3] - V[:, 0]); nn /= np.linalg.norm(nn, axis=1, keepdims=True); nn = np.repeat(np.stack([nn[:, 0], nn[:, 2], -nn[:, 1]], 1), 4, 0)
idx = (np.arange(n)[:, None] * 4 + np.array([0, 1, 2, 0, 2, 3])[None]).ravel().astype(np.uint16); h = json.dumps(dict(W=W, H=H, verts=len(pos), idx=len(idx))).encode(); h += b' ' * (-len(h) % 4)
open(f'{OUT}city_{k}.bin', 'wb').write(struct.pack('<I', len(h)) + h + pos.tobytes() + (np.concatenate([nn, 0 * nn[:, :1]], 1) * 127).round().astype(np.int8).tobytes() + (t * 65535).round().astype(np.uint16).tobytes() + idx.tobytes()); print('done', round(time.time() - t0), flush=True)
