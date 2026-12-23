"""Icebergs: broken off along planes, undercut by the waves, blue inside."""
from sculpt import *; from sdf import Vol
def n3(v, size, seed, octs=4):
    """soft solid noise on the volume's own grid"""
    from scipy.ndimage import zoom
    r = np.random.default_rng(seed); o = np.zeros(v.D.shape, np.float32); a = 1.
    for i in range(octs):
        s = size / 2 ** i; n = [max(3, int(d * v.h / s) + 3) for d in v.D.shape]; g = r.normal(size=n).astype(np.float32); q = zoom(g, [(d + 4) / (m - 1) for d, m in zip(v.D.shape, n)], order=3 if i < 3 else 1)[:v.D.shape[0], :v.D.shape[1], :v.D.shape[2]]; pad = [(0, max(0, d - e)) for d, e in zip(v.D.shape, q.shape)]; q = np.pad(q, pad, 'edge'); o += q * a; a *= .5
    return o / 1.6
def berg(kind, seed):
    r = np.random.default_rng(seed)
    if kind == 'table': v = Vol((-34, -26, -7), (34, 26, 21), .5); base = v.box((0, 0, 3), (26, 18, 11.5), 2.)
    elif kind == 'spire': v = Vol((-20, -18, -6), (20, 18, 33), .42); base = np.minimum(v.cone((-2, 0, -4), (1.5, 1, 29), 13, .6), v.cone((7, -3, -4), (9.5, -4, 17), 9, .8)); base = np.minimum(base, v.cone((-9, 3, -4), (-10, 4, 11), 8, 1.2))
    elif kind == 'arch': v = Vol((-32, -14, -7), (32, 14, 25), .45); base = np.minimum(v.box((-17, 0, 6), (11, 9.5, 14), 2.), v.box((17, 0, 3), (12, 9, 9), 2.)); base = np.minimum(base, v.box((0, 0, 13), (14, 7, 4.5), 1.5))
    else: v = Vol((-6, -5, -2), (6, 5, 4.2), .16); base = v.ell((0, 0, 0), (4.6, 3.6, 2.5))
    s = {'table': 1., 'spire': .8, 'arch': .9, 'bit': .22}[kind]; v.D = base + n3(v, 13 * s, seed, 3) * 1.9 * s
    for i in range({'table': 13, 'spire': 16, 'arch': 12, 'bit': 12}[kind]):   # clean breaks
        a = r.uniform(0, 2 * math.pi); e = r.uniform(-.15, .75); n = np.array([math.cos(a) * math.cos(e), math.sin(a) * math.cos(e) * 1.2, math.sin(e)]); n /= np.linalg.norm(n); ext = {'table': (27, 19, 14), 'spire': (13, 12, 27), 'arch': (28, 9.5, 19), 'bit': (4.4, 3.5, 2.4)}[kind]; d = math.sqrt(sum((n[j] * ext[j]) ** 2 for j in range(3))) * r.uniform(.74, .96); v.meet(v.X * n[0] + v.Y * n[1] + v.Z * n[2] - d, .35 * s)
    if kind == 'arch': v.cut(v.ell((0, 0, 1.5), (8.2, 20, 7.8)) + n3(v, 7, seed + 5, 2) * .7, 1.5)
    # waves have eaten a groove at the waterline; meltwater runs down the sides
    w = np.exp(-((v.Z - .7 * s) / (1.3 * s)) ** 2) * 1.5 * s; v.D = v.D + w; fl = np.sin((np.arctan2(v.Y, v.X) * 26 + n3(v, 9 * s, seed + 9, 2) * 2.4)) * .16 * s * np.clip(v.Z / (4 * s), 0, 1); v.D = v.D + fl + n3(v, 2.6 * s, seed + 3, 3) * .34 * s + np.abs(n3(v, 5 * s, seed + 7, 2)) * .5 * s
    V, F = v.out({'table': 9000, 'spire': 8000, 'arch': 9000, 'bit': 1600}[kind]); k = V[F][:, :, 2].max(1) > -2.2 * s; F = F[k]; u, i = np.unique(F, return_inverse=True); return V[u], i.reshape(-1, 3)
def icy(scale=1.):
    def f():
        n = N('ice'); g = n.new('ShaderNodeSeparateXYZ'); n.link(n.new('ShaderNodeNewGeometry').outputs['Normal'], g.inputs[0]); z = n.new('ShaderNodeSeparateXYZ'); n.link(n.pos, z.inputs[0]); up = n.f('ADD', g.outputs[2], n.f('MULTIPLY_ADD', n.noise(3. * scale, 6), .5, -.25)); snow = n.ramp(up, .24, .52); st = n.new('ShaderNodeMapping'); st.inputs['Rotation'].default_value = (.22, .1, 0); st.inputs['Scale'].default_value = (.12, .12, 1); n.link(n.pos, st.inputs[0]); lay = n.noise(1.6 * scale, 5, .6, st.outputs[0]); ck = n.new('ShaderNodeMapping'); ck.inputs['Rotation'].default_value = (.9, .5, .3); ck.inputs['Scale'].default_value = (.10, .5, 1.); n.link(n.pos, ck.inputs[0]); crack = n.f('ABSOLUTE', n.f('SUBTRACT', n.noise(12. * scale, 3, .35, ck.outputs[0]), .5)); blue = n.f('MULTIPLY', n.ramp(crack, .012, .0), n.ramp(n.noise(15. * scale, 2), .45, .6)); low = n.ramp(z.outputs[2], 3.4 * scale, .2 * scale)
        c = n.mix(n.ramp(lay, .35, .68), (.62, .81, .90), (.88, .93, .96)); c = n.mix(n.f('MULTIPLY', blue, .5), c, (.16, .52, .70)); c = n.mix(n.f('MULTIPLY', low, .7), c, (.16, .50, .58)); c = n.mix(snow, c, (.90, .92, .95)); ph = n.tone(n.photo('snow', 6. * scale), .5, .2, 2.1); c = n.mix(.35, c, n.mix(1., c, ph, 'MULTIPLY')); n.link(c, n.b.inputs[0]); n.b.inputs['Subsurface Weight'].default_value = .82; n.b.inputs['Subsurface Radius'].default_value = (.35, 1.2, 2.2); n.b.inputs['Subsurface Scale'].default_value = 1.9 * scale; n.b.inputs['Roughness'].default_value = .5; h = n.f('ADD', n.f('MULTIPLY', n.noise(1.1 * scale, 8, .62), .5), n.f('MULTIPLY', n.f('ABSOLUTE', n.f('SUBTRACT', n.noise(.5 * scale, 6), .5)), -.8)); n.bump(h, .55 * scale, .8); return n
    return f
if __name__ == '__main__':
    K = float(os.environ.get('SKYK', '.2619')); S_ = np.load('/root/work/out/w/sun_ice.npy')[:3]
    for kind, seed, sz in (('spire', 5, 1024), ('table', 3, 1024), ('arch', 8, 1024), ('bit', 2, 512), ('bit2', 14, 512)):
        if len(sys.argv) > 2 and kind not in sys.argv[2:]: continue
        k = kind.rstrip('2'); V, F = berg(k, seed); print(kind, len(F), V.min(0).round(1), V.max(0).round(1)); sculpt(V, F, icy(1. if k != 'bit' else .3), 'ice_' + kind, sz, ('ice', K), (tuple(S_ / np.linalg.norm(S_)), 11., (1, .76, .50), .8), int(sys.argv[1]))
        c = bpy.data.cameras.new('c'); c.lens = 38; q = bpy.data.objects.new('c', c); S = bpy.context.scene; S.collection.objects.link(q); R_ = np.abs(V).max(); q.location = (R_ * .9, -R_ * 2.9, R_ * .5); q.rotation_euler = (Vector((0, 0, V[:, 2].max() * .4)) - q.location).to_track_quat('-Z', 'Y').to_euler(); S.camera = q; S.render.film_transparent = False; S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = -.6; S.cycles.samples = 40; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 520, 400; S.render.image_settings.file_format = 'PNG'; S.render.filepath = f'/tmp/claude-0/s/331607995696/scratchpad/ice_{kind}.png'; bpy.ops.render.render(write_still=True)
