"""The Statue of Liberty on her pedestal and star fort. She looks at us (towards -y). Heights in metres, water at 0."""
from sculpt import *; from sdf import Vol; from mathutils import Matrix
rot = lambda ax, a: np.array(Matrix.Rotation(a, 3, ax))
def figure():
    v = Vol((-9, -7.5, -.5), (9, 6.5, 49.5), .2); X, Y, Z = v.X, v.Y, v.Z; t = np.clip(Z / 34, 0, 1); th = np.arctan2(X, -Y)
    # the robe: wide at the feet, gathered at the waist, over a body that rests on one leg
    cx = .35 * np.sin(t * 2.4); rx = np.interp(Z, [0, 4, 12, 20, 25, 29, 32.5, 34.4], [5.1, 4.75, 4.2, 3.75, 3.35, 3.55, 3.25, 1.4]).astype(np.float32); ry = np.interp(Z, [0, 4, 12, 20, 25, 29, 32.5, 34.4], [4.5, 4.1, 3.5, 3.0, 2.55, 2.7, 2.2, 1.15]).astype(np.float32)
    k = np.sqrt(((X - cx) / rx) ** 2 + (Y / ry) ** 2); d = (k - 1) * np.minimum(rx, ry); fade = np.clip((24 - Z) / 9, 0, 1); f = .30 * fade * (np.abs(np.sin(th * 7.5 + .55 * np.sin(Z * .16) + .3 * np.sin(th * 3))) - .55) + .13 * fade * np.sin(th * 23 + Z * .12)
    d = d - f; d = np.maximum(d, np.maximum(Z - 34.2, -Z)); v.D = d.astype(np.float32); v.add(v.line([(-1.2, -2.7, 14.5), (-1.5, -3.3, 9), (-1.7, -3.6, 1)], [1.5, 1.35, 1.2]), 1.2)     # the forward knee
    # the cloak thrown from her left shoulder across to the right hip, falling in long diagonal folds
    s = (X * .55 + (Z - 27) * .83); u = (Z - 27) * -.55 + X * .83; band = np.abs(s) - 4.4; dd = (k - 1.075) * np.minimum(rx, ry) - .24 * (np.abs(np.sin(s * 1.9 + .35 * np.sin(u * .7))) - .5); m = np.maximum(dd, np.maximum(band, np.maximum(12.5 - Z - X * .5, Z - 33.6))); v.add(m, .25)
    v.add(v.line([(3.0, -.4, 32.6), (3.9, -.6, 26.5), (4.3, -.9, 17), (4.0, -1.1, 11)], [1.15, 1.25, 1.35, .5]) - .16 * np.abs(np.sin((X * 1.9 + Y * 2.2))) * 1., .5)
    # shoulders, neck, head
    v.add(v.line([(-2.7, 0, 32.9), (2.7, 0, 32.9)], [1.25, 1.25]), .8).add(v.line([(0, .05, 33.4), (0, -.15, 36.3)], [1.05, .92]), .35); H = (0, -.35, 38.5)
    v.add(v.ell((0, -.25, 38.75), (1.42, 1.62, 1.95)), .3).add(v.ell((0, -.72, 37.75), (1.05, 1.12, 1.15)), .4).add(v.ell((0, -1.60, 37.05), (.42, .34, .34)), .25)      # skull, face, chin
    v.add(v.line([(0, -1.92, 39.0), (0, -2.24, 38.12)], [.15, .24]), .12).add(v.line([(-.78, -1.68, 39.12), (0, -1.90, 39.18), (.78, -1.68, 39.12)], [.12, .17, .12]), .1)
    for q in (-1, 1): v.cut(v.ell((q * .52, -1.98, 38.78), (.30, .20, .14)), .1)
    v.add(v.line([(-.36, -1.90, 37.62), (0, -1.99, 37.60), (.36, -1.90, 37.62)], [.08, .13, .08]), .05)
    hair = v.ell((0, .15, 38.85), (1.66, 1.72, 1.98)) - .10 * np.sin(np.arctan2(X, Z - 38.8) * 16 + Y * 2.5); v.add(np.maximum(hair, -(Y + .95 + .12 * np.abs(X))), .12); v.add(v.ell((0, 1.95, 38.3), (.85, .75, .85)), .3)
    r = np.sqrt((X / 1.78) ** 2 + ((Y + .15) / 1.92) ** 2); zc = Z - (39.75 - .34 * (Y + .2)); v.add(np.maximum(np.maximum((np.abs(r - 1) - .07) * 1.7, np.abs(zc) - .42), Y - .75), .05)       # the diadem
    # her right arm up with the torch
    A = [(-3.0, 0, 32.9), (-4.25, -.25, 37.6), (-4.05, -.45, 42.6)]; v.add(v.line(A, [1.28, .95, .62]) - .08 * np.sin(Z * 3.2 + X * 2) * (Z < 38.4), .5); v.add(v.line([(-3.4, .1, 31.2), (-4.1, .15, 35.6), (-4.4, 0, 37.6)], [1.3, 1.15, .95]) - .10 * np.abs(np.sin(X * 3 + Z * .8)), .4)
    c = (-4.05, -.5); v.add(v.ell((c[0], c[1], 43.0), (.62, .60, .72)), .2).add(v.cone((c[0], c[1], 42.0), (c[0], c[1], 44.9), .24, .42), .1); R_ = np.sqrt((X - c[0]) ** 2 + (Y - c[1]) ** 2); v.add(np.maximum(R_ - 1.42, np.abs(Z - 45.0) - .16), .05); v.add(np.maximum(np.abs(R_ - 1.36) - .05, np.abs(Z - 45.42) - .36), .02); v.add(np.maximum(R_ - (.62 + .10 * np.clip(Z - 45.1, 0, 2)), np.abs(Z - 45.7) - .55), .08)
    v.add(np.maximum(v.ell((c[0], c[1], 47.0), (.82, .82, 1.75)) - .10 * np.sin(np.arctan2(X - c[0], Y - c[1]) * 5 + Z * 2.6) * np.clip((48.6 - Z), 0, 1), -(Z - 46.1)), .04)
    # her left arm and the tablet
    v.add(v.line([(3.0, -.1, 32.6), (4.35, .1, 28.2), (3.7, -2.5, 26.7)], [1.25, 1.05, .62]) - .09 * np.abs(np.sin(X * 2.6 + Z * 1.6)), .45); Rt = rot('Y', math.radians(9)) @ rot('X', math.radians(-7)); v.add(v.box((3.55, -2.75, 29.3), (1.95, .28, 3.45), .06, Rt), .05); v.cut(v.box((3.55, -3.05, 29.3), (1.72, .10, 3.2), .03, Rt), .03); v.add(v.ell((3.6, -3.05, 26.6), (.75, .38, .55)), .1)
    return v
def finish_figure(V, F):
    # only the figure itself, a shorter neck, and the seven rays as clean spikes
    import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components; n = len(V); g = sp.coo_matrix((np.ones(len(F) * 2), (np.concatenate([F[:, 0], F[:, 1]]), np.concatenate([F[:, 1], F[:, 2]]))), shape=(n, n)); c, l = connected_components(g, False); k = l == np.bincount(l).argmax(); m = np.cumsum(k) - 1; F = m[F[k[F].all(1)]]; V = V[k].copy(); t = np.clip((V[:, 2] - 34.2) / 2.7, 0, 1); V[:, 2] -= .85 * t * (np.abs(V[:, 0]) < 2.5); VV, FF = [V], [F]; o = len(V)
    for i in range(7):
        a = math.radians(-66 + 22 * i); b = np.array([1.72 * math.sin(a), -1.05 * math.cos(a) - .25, 39.35]); q = b + np.array([math.sin(a) * 2.7, -.6 * math.cos(a), 1.15 + 1.75 * math.cos(a)]); d = (q - b) / np.linalg.norm(q - b); e1 = np.cross(d, [0, 1., 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1); ring = [b + .20 * (math.cos(j * math.pi / 3) * e1 + math.sin(j * math.pi / 3) * e2) for j in range(6)]; VV.append(np.array(ring + [q])); FF.append(np.array([(o + j, o + (j + 1) % 6, o + 6) for j in range(6)])); o += 7
    return np.concatenate(VV), np.concatenate(FF)
def quads():
    """pedestal and fort as plain walls"""
    V, F = [], []
    def add(p): i = len(V); V.extend(p); F.extend([(i, i + 1, i + 2), (i, i + 2, i + 3)])
    def frustum(w0, w1, z0, z1, cx=0, cy=0, top=True):
        a = [(-w0, -w0), (w0, -w0), (w0, w0), (-w0, w0)]; b = [(-w1, -w1), (w1, -w1), (w1, w1), (-w1, w1)]
        for i in range(4): j = (i + 1) % 4; add([(cx + a[i][0], cy + a[i][1], z0), (cx + a[j][0], cy + a[j][1], z0), (cx + b[j][0], cy + b[j][1], z1), (cx + b[i][0], cy + b[i][1], z1)])
        if top: add([(cx + x, cy + y, z1) for x, y in b])
    z = 20.
    frustum(13.9, 13.4, z, z + 1.2); frustum(12.6, 11.0, z + 1.2, z + 5.4); frustum(11.6, 11.6, z + 5.4, z + 6.2); frustum(10.2, 9.2, z + 6.2, z + 12.0); frustum(9.9, 9.9, z + 12, z + 12.7); frustum(7.4, 7.0, z + 12.7, z + 20.6)            # the loggia is set back ...
    for s in range(4):
        c, q = math.cos(s * math.pi / 2), math.sin(s * math.pi / 2)
        for x in (-8.4, -4.9, -1.65, 1.65, 4.9, 8.4):    # ... behind pillars
            for (u0, v0), (u1, v1) in (((-.55, -.55), (.55, -.55)), ((.55, -.55), (.55, .55)), ((.55, .55), (-.55, .55)), ((-.55, .55), (-.55, -.55))): p = [(x + u0, -8.6 + v0), (x + u1, -8.6 + v1)]; add([(c * a - q * b, q * a + c * b, h) for (a, b), h in ((p[0], z + 12.7), (p[1], z + 12.7), (p[1], z + 20.6), (p[0], z + 20.6))])
        for i in range(10): x = -8.1 + i * 1.8; p = [(x - .62, -10.0), (x + .62, -10.0)]; add([(c * a - q * b, q * a + c * b, h) for (a, b), h in ((p[0], z + 8.2), (p[1], z + 8.2), (p[1], z + 9.7), (p[0], z + 9.7))])
    frustum(9.4, 9.4, z + 20.6, z + 21.6); frustum(10.3, 10.3, z + 21.6, z + 22.3); frustum(8.0, 7.7, z + 22.3, z + 25.6); frustum(8.5, 8.5, z + 25.6, z + 26.4); frustum(6.6, 6.2, z + 26.4, z + 27.)
    n = 11; pts = [((46 if i % 2 == 0 else 30) * math.sin(i * math.pi / n), -(46 if i % 2 == 0 else 30) * math.cos(i * math.pi / n)) for i in range(2 * n)]           # eleven-pointed Fort Wood
    for i in range(2 * n): a, b = pts[i], pts[(i + 1) % (2 * n)]; add([(a[0] * 1.02, a[1] * 1.02, 3), (b[0] * 1.02, b[1] * 1.02, 3), (b[0], b[1], 12.5), (a[0], a[1], 12.5)]); add([(a[0], a[1], 12.5), (b[0], b[1], 12.5), (0, 0, 12.5), (0, 0, 12.5)]) if 0 else None; V.extend([(a[0], a[1], 12.5), (b[0], b[1], 12.5), (0, 0, 12.6)]); F.append((len(V) - 3, len(V) - 2, len(V) - 1))
    frustum(20, 19, 12.5, 20.)
    m = 40; e = [(78 * math.sin(i * 2 * math.pi / m) * (1 + .06 * math.sin(i * 1.7)), -105 * math.cos(i * 2 * math.pi / m) + 14) for i in range(m)]
    for i in range(m): a, b = e[i], e[(i + 1) % m]; add([(a[0], a[1], -2), (b[0], b[1], -2), (b[0], b[1], 2.2), (a[0], a[1], 2.2)]); V.extend([(a[0], a[1], 2.2), (b[0], b[1], 2.2), (0, 0, 3.4)]); F.append((len(V) - 3, len(V) - 2, len(V) - 1))
    return np.array(V, float), np.array(F)
def mat():
    n = N('lib'); z = n.new('ShaderNodeSeparateXYZ'); n.link(n.pos, z.inputs[0]); Z = z.outputs[2]; st = n.new('ShaderNodeMapping'); st.inputs['Scale'].default_value = (1, 1, .12); n.link(n.pos, st.inputs[0]); run = n.noise(1.3, 7, .6, st.outputs[0]); cu = n.mix(n.ramp(run, .42, .68), (.24, .47, .40), (.40, .62, .52)); cu = n.mix(n.ramp(n.noise(2.6, 6), .56, .72, 0, .6), cu, (.09, .15, .12))
    s1 = n.tone(n.photo('ashlar', 5.5), .5, .8, 1.35); lawn = n.tone(n.photo('lawn', 9.), .5, 1., 1.1); st_ = n.mix(n.ramp(Z, 3.6, 2.4), s1, lawn); st_ = n.mix(n.ramp(Z, 2.1, 1.6), st_, n.tone(n.photo('mossrock', 6.), .5, .5, .8)); c = n.mix(n.ramp(Z, 46.8, 47.1), st_, cu); fl = n.ramp(Z, 93.0, 93.1); c = n.mix(fl, c, (.95, .62, .20)); n.link(c, n.b.inputs[0]); n.link(n.mix(fl, (0, 0, 0), (1, .55, .18)), n.b.inputs['Emission Color']); n.b.inputs['Emission Strength'].default_value = 1.8; n.b.inputs['Roughness'].default_value = .7; n.bump(n.noise(.5, 5), .12, .5); return n
if __name__ == '__main__':
    K = float(os.environ.get('SKYK', '.376')); v = figure(); V, F = finish_figure(*v.out(15000)); V = V + [0, 0, 47.]; P, Q = quads(); V2 = np.concatenate([V, P]); F2 = np.concatenate([F, Q + len(V)]); print(len(F), len(Q)); S_ = np.load('/root/work/out/w/sun_coast.npy')[:3]; S_ = S_ / np.linalg.norm(S_)
    def trees(S):
        r = np.random.default_rng(4); a = r.uniform(0, 2 * math.pi, 150); q = r.uniform(.70, .93, 150); p = np.stack([78 * q * np.sin(a), -105 * q * np.cos(a) + 14, np.full(150, 2.3)], 1); p = p[(np.hypot(p[:, 0], p[:, 1]) > 50)]; plant(tree('oak', 2, (.49, 1., 1.2)), p, r.uniform(7, 12, len(p)), 3)
    # her light and shadow are baked with the harbour's evening
    sculpt(V2, F2, mat, 'liberty', 1536, ('coast', K), (tuple(S_), 10., (1, .62, .32), 1.), int(sys.argv[1]), before=None)
    S = bpy.context.scene; trees(S); c = bpy.data.cameras.new('c'); c.lens = 50; q = bpy.data.objects.new('c', c); S.collection.objects.link(q); q.location = (40, -190, 12); q.rotation_euler = (Vector((0, 0, 48)) - q.location).to_track_quat('-Z', 'Y').to_euler(); S.camera = q; S.render.film_transparent = False; S.view_settings.view_transform = 'AgX'; S.cycles.samples = 40; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 620, 860; S.render.image_settings.file_format = 'PNG'; S.render.filepath = '/tmp/claude-0/s/331607995696/scratchpad/lib.png'; bpy.ops.render.render(write_still=True)
