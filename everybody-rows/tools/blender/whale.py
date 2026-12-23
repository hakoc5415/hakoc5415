"""A humpback, 13 m, swimming towards +y. Colour and soft shadow in its own skin; the sun is added in the game."""
from sculpt import *; from sdf import Vol; from look_mesh import look; from mathutils import Matrix
rot = lambda ax, a: np.array(Matrix.Rotation(a, 3, ax))
def whale():
    v = Vol((-5.4, -8, -2.6), (5.4, 7.4, 2.3), .085); X, Y, Z = v.X, v.Y, v.Z; ys = [-6.6, -5.6, -4.2, -2.2, 0, 2.2, 4.0, 5.6, 6.6, 7.0]; w = np.interp(Y, ys, [.16, .30, .62, 1.12, 1.48, 1.55, 1.36, .98, .52, .12]).astype(np.float32); h = np.interp(Y, ys, [.26, .46, .82, 1.22, 1.45, 1.42, 1.18, .82, .46, .12]).astype(np.float32); cz = np.interp(Y, ys, [.12, .12, .1, .02, -.05, -.1, -.08, 0, .06, .1]).astype(np.float32)
    k = np.sqrt((X / w) ** 2 + ((Z - cz) / h) ** 2); d = (k - 1) * np.minimum(w, h) * .92; gr = .05 * np.clip((Y + .5) / 2, 0, 1) * np.clip((6.4 - Y) / 1, 0, 1) * np.clip((-Z - .15) / .5, 0, 1) * np.abs(np.sin(np.arctan2(X, -(Z - cz)) * 13)); v.D = np.maximum(d + gr, np.maximum(Y - 7.0, -6.7 - Y)).astype(np.float32)
    lip = np.abs(Z - (.10 + .05 * (Y - 5))) - .05; v.D = np.where((Y > 3.4), np.maximum(v.D, -np.maximum(lip, -(v.D + .16))), v.D)          # the mouth line
    for i in range(26): a = i * 2.4; y = 4.4 + 2.2 * ((i * .618) % 1); x = .75 * math.cos(a) * (1.1 - (y - 4.4) * .34); z = float(np.interp(y, ys, [.26, .46, .82, 1.22, 1.45, 1.42, 1.18, .82, .46, .12])) * .86 * math.sqrt(max(.05, 1 - (x / 1.4) ** 2)); v.add(v.ell((x, y, z), (.085, .09, .07)), .08)
    v.add(v.line([(0, -2.5, 1.18), (0, -3.0, 1.55), (0, -3.5, 1.36)], [.17, .13, .10]), .25); v.add(v.line([(0, -1.6, 1.25), (0, -3.6, 1.0), (0, -5.6, .48)], [.12, .12, .08]), .3)
    for s in (-1, 1):
        pts = [(s * 1.25, 2.6, -.55), (s * 2.7, 1.9, -.95), (s * 4.0, .7, -1.05), (s * 4.7, -.4, -.95)]; q = v.line(pts, [.44, .46, .36, .12]); lead = .05 * np.sin(np.abs(X) * 7.); pl = np.abs(Z + .55 + .38 * np.clip(np.abs(X) - 1.2, 0, 1.6) * .8 - .04 * np.clip(np.abs(X) - 2.8, 0, 3)) - .11; v.add(np.maximum(q + lead, pl), .22)
        f = v.line([(s * .05, -6.4, .12), (s * 1.0, -6.75, .14), (s * 2.05, -7.45, .16)], [.44, .50, .07]); v.add(np.maximum(f - .05 * np.sin(np.abs(X) * 9) * (Y < -6.9), np.abs(Z - .14) - .085), .16)
    return v
def skin():
    n = N('w'); g = n.new('ShaderNodeSeparateXYZ'); n.link(n.new('ShaderNodeNewGeometry').outputs['Normal'], g.inputs[0]); p = n.new('ShaderNodeSeparateXYZ'); n.link(n.pos, p.inputs[0]); nz = n.noise(1.1, 7, .62); low = n.ramp(n.f('ADD', n.f('MULTIPLY_ADD', p.outputs[2], -.7, -.55), n.f('MULTIPLY_ADD', nz, .8, -.4)), .0, .28); ax = n.f('ABSOLUTE', p.outputs[0]); fin = n.f('MULTIPLY', n.ramp(ax, 1.8, 2.5), n.ramp(n.f('ADD', nz, n.f('MULTIPLY', g.outputs[2], -.35)), .28, .52)); fin = n.f('MULTIPLY', fin, n.ramp(p.outputs[1], -5.5, -4.5)); fl = n.f('MULTIPLY', n.f('MULTIPLY', n.ramp(p.outputs[1], -5.6, -6.4), n.ramp(g.outputs[2], .1, -.4)), n.ramp(nz, .34, .55)); wh = n.f('MAXIMUM', low, n.f('MAXIMUM', fin, fl)); c = n.mix(n.ramp(n.noise(.35, 8), .3, .7), (.018, .022, .028), (.055, .062, .070)); c = n.mix(n.ramp(n.noise(.12, 3, .4), .66, .74, 0, .5), c, (.22, .23, .22)); c = n.mix(wh, c, (.62, .64, .63)); n.link(c, n.b.inputs[0]); n.b.inputs['Roughness'].default_value = .9; n.bump(n.noise(.12, 5), .02, .5); return n
if __name__ == '__main__':
    V, F = whale().out(9000); print(len(F), V.min(0).round(1), V.max(0).round(1))
    if sys.argv[1] == '0': look(V, F, [((9, 9, 3.5), (0, 0, 0), 40), ((8, -9, -5), (0, 0, 0), 40)], '/tmp/claude-0/s/331607995696/scratchpad/a.png', (.1, .11, .12), 700, 460)
    else:
        w_ = lambda S: None
        def even(S): W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
        sculpt(V, F, skin, 'whale', 1024, None, None, int(sys.argv[1]), water=False, before=even)
