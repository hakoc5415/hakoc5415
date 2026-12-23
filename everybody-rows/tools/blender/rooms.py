"""Real little rooms, photographed by the path tracer: 8 apartment/office windows and 5 shop fronts."""
import sys, math, random, warnings; warnings.filterwarnings('ignore')
from look import *; import mathutils
which = sys.argv[1]; reset(); S = bpy.context.scene
def M(rgb, rough=.7, em=0, metal=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs[0].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if em: b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = em
    return m
def box(c, s, m, rz=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=(0, 0, rz)); o = bpy.context.object; o.scale = s; o.data.materials.append(m); return o
def ball(c, r, m): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=c); bpy.context.object.data.materials.append(m)
def cyl(c, r, h, m): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=c); bpy.context.object.data.materials.append(m)
def light(c, e, rgb, size=.6):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = rgb; l.size = size; o = bpy.data.objects.new('l', l); o.location = c; S.collection.objects.link(o)
def person(x, y, k, R): c = M((R.uniform(.05, .6), R.uniform(.05, .3), R.uniform(.05, .4))); sk = M((.55, .33, .24)); cyl((x, y, .45 * k), .11, .9 * k, M((.03, .04, .08))); cyl((x, y, 1.12 * k), .17, .62 * k, c); ball((x, y, 1.58 * k), .115, sk)
if which == 'win':
    W, H, D = 1.25, 1.95, 3.
    for i in range(8):
        R = random.Random(i * 7 + 3); ox = i * 40.; wall = M(R.choice([(.72, .66, .55), (.55, .62, .66), (.7, .52, .42), (.6, .6, .56)])); lit = i in (0, 2, 5, 7)
        for c, s in (((ox, D, H / 2), (6, .1, 4)), ((ox - 2, D / 2, 1), (.1, D, 4)), ((ox + 2, D / 2, 1), (.1, D, 4)), ((ox, D / 2, -.6), (6, D, .1)), ((ox, D / 2, 2.5), (6, D, .1))): box(c, s, wall)
        if lit: light((ox + .3, 1.5, 2.3), 60, (1, .72, .40)); ball((ox + R.uniform(-.4, .4), 2.2, 1.35), .16, M((1, .75, .42), em=9))
        box((ox + R.uniform(-.5, .5), 2.6, R.uniform(.9, 1.4)), (R.uniform(.5, .9), .06, .6), M((R.random() * .7, R.random() * .5, R.random() * .5)))
        box((ox + .2, 1.8, -.1), (1.2, .7, .9), M((.18, .1, .06)))
        cur = M(R.choice([(.75, .72, .65), (.6, .25, .2), (.75, .75, .75), (.35, .4, .5)])); k = R.uniform(.12, .42)
        if i in (0, 2, 3, 6):
            for sg in (-1, 1):
                for j in range(12): cyl((ox + sg * (W / 2 - (j + .5) / 12 * k), .16 + .02 * math.sin(j * 2.2), H / 2), .02 + k / 26, H, cur)
        elif i in (1, 4, 7):
            d = R.uniform(.35, 1.4)
            for j in range(int(d / .05)): box((ox, .13, H - .03 - j * .05), (W, .035, .008), M((.7, .69, .64)))
        if i in (2, 5): cyl((ox + .3, .2, .16), .09, .2, M((.5, .2, .1))); [ball((ox + .3 + R.uniform(-.13, .13), .2, .32 + R.uniform(0, .22)), .06, M((.05, .16, .04))) for _ in range(12)]
        if i == 4: box((ox, .02, .24), (.66, .5, .42), M((.62, .60, .54))); [box((ox, -.235, .09 + j * .035), (.6, .01, .012), M((.1, .1, .1))) for j in range(9)]
        fr = M(R.choice([(.62, .60, .55), (.06, .06, .065), (.10, .16, .12)]), .45); t = .055
        for c, s in (((ox, 0, H - t / 2), (W, .08, t)), ((ox, 0, t / 2), (W, .08, t)), ((ox - W / 2 + t / 2, 0, H / 2), (t, .08, H)), ((ox + W / 2 - t / 2, 0, H / 2), (t, .08, H)), ((ox, .02, H * .52), (W, .08, t)), ((ox, .02, H * .76), (.03, .06, H * .48)), ((ox, .02, H * .26), (.03, .06, H * .52) if i % 2 else (.001, .001, .001))): box(c, s, fr)
    size = (192, 300); n = 8
else:
    W, H, D = 4.6, 2.9, 5.
    for i in range(5):
        R = random.Random(i * 11 + 5); ox = i * 60.; wc = [(.75, .70, .60), (.12, .10, .10), (.80, .80, .78), (.60, .20, .12), (.10, .18, .26)][i]; wall = M(wc)
        for c, s in (((ox, D, 1.5), (12, .1, 6)), ((ox - 3.4, D / 2, 1.5), (.1, D, 6)), ((ox + 3.4, D / 2, 1.5), (.1, D, 6)), ((ox, D / 2, 3.2), (12, D, .1))): box(c, s, wall)
        box((ox, D / 2, -.05), (12, D, .1), M((.32, .2, .12), .3))
        for x in (-1.7, 0, 1.7):
            for y in (.9, 2.8): light((ox + x, y, 3.0), 95, (1, .86, .66) if i != 4 else (.75, .88, 1), .5); cyl((ox + x, y, 3.12), .10, .05, M((1, .92, .8), em=14))
        if i == 0:   # pizza & deli counter
            box((ox, 2.2, .55), (4.2, .7, 1.1), M((.6, .08, .05))); box((ox, 2.0, 1.25), (4.2, .5, .3), M((.9, .75, .45), .2)); [cyl((ox - 1.8 + j * .6, 1.95, 1.45), .22, .05, M((.8, .42, .10))) for j in range(7)]; [box((ox - 1.5 + j * 1.5, 4.8, 2.3), (1.3, .05, .7), M((.95, .85, .6), em=1.6)) for j in range(3)]; person(ox - 1, 3.1, 1.08, R); person(ox + 1.1, 1.0, 1.05, R)
        if i == 1:   # bar
            [box((ox, 4.7, 1. + j * .5), (5, .3, .05), M((.3, .16, .08))) for j in range(4)]; [cyl((ox - 2.3 + R.random() * 4.6, 4.6, 1.14 + R.randrange(4) * .5), .045, .26, M((R.random(), R.random() * .5, .05), .1, em=.8)) for _ in range(70)]; box((ox, 3.2, .55), (5, .6, 1.1), M((.2, .09, .04), .2)); [person(ox - 2 + j * 1.1, 2.5, 1.02, R) for j in range(4)]
        if i == 2:   # sneakers & jerseys
            for j in range(3):
                for k in range(8): box((ox - 2.2 + k * .63, 4.7, .8 + j * .7), (.34, .16, .13), M((R.random(), R.random() * .6, R.random() * .7)))
                box((ox, 4.75, .68 + j * .7), (5.2, .35, .03), M((.95, .95, .95), em=.6))
            for j in range(4): x = ox - 1.75 + j * 1.17; cyl((x, 1., .5), .1, 1., M((.75, .75, .75))); cyl((x, 1., 1.2), .19, .6, M((.62, .02, .04) if j != 2 else (.75, .75, .75))); ball((x, 1., 1.68), .11, M((.8, .8, .8), .2))
        if i == 3:   # souvenirs
            for j in range(90): box((ox - 2.2 + R.random() * 4.4, .8 + R.random() * 3.6, .3 + R.random() * 2.), (R.uniform(.1, .35), .1, R.uniform(.1, .35)), M((R.random(), R.random(), R.random())), R.random())
        if i == 4:   # phones / office lobby
            [box((ox - 1.6 + j * 1.6, 2.2, .45), (1.1, 1.6, .9), M((.8, .8, .8), .3)) for j in range(3)]; [box((ox - 1.6 + j * 1.6, 4.85, 1.7), (1.4, .06, .85), M((.12, .45, .85) if j != 1 else (.8, .15, .25), em=3)) for j in range(3)]; person(ox - .8, 1.5, 1.05, R); person(ox + 1.9, 3.4, 1., R)
        fr = M((.05, .05, .055), .4, 0, 1)
        for x in (-W / 2, -W / 2 + 1.55, W / 2 - 1.55, W / 2): box((ox + x, 0, H / 2), (.07, .1, H), fr)
        box((ox, 0, .15), (W, .14, .34), M((.08, .08, .085), .3)); box((ox, 0, H - .5), (W, .08, .06), fr); box((ox + .55, -.03, 1.1), (.03, .05, .5), M((.7, .7, .7), .2, 0, 1))
    size = (640, 404); n = 5
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.45, .55, .8, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
S.render.film_transparent = False
for i in range(n):
    c = cam((i * (40. if which == 'win' else 60.), -4.4 if which == 'win' else -7.4, H * .42), (i * (40. if which == 'win' else 60.), 0, H / 2), 50); c.rotation_euler = (math.pi / 2, 0, 0); c.location.z = H / 2; c.data.sensor_width = 36; c.data.sensor_fit = 'HORIZONTAL' ; d = -c.location.y; c.data.lens = 36 * d / W
    render(f'/root/work/gen/{which}{i}.png', *size, 40, 'None')
