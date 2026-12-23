import sys, math; from look import *; import mathutils
n = sys.argv[1]; bpy.ops.wm.open_mainfile(filepath=f'/root/work/gen/{n}_2.blend'); S = bpy.context.scene; e = (np.array(S['K_eye.L']) + np.array(S['K_eye.R'])) / 2
S.render.film_transparent = True; world(WORLD + 'studio.exr', .55)
def L(c, en, rgb, size): l = bpy.data.lights.new('l', 'AREA'); l.energy = en; l.color = rgb; l.size = size; o = bpy.data.objects.new('l', l); o.location = c; S.collection.objects.link(o); d = mathutils.Vector((0, 0, e[2])) - o.location; o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
L((1.2, -1.4, e[2] + .8), 38, (1, .9, .8), .7); L((-1.5, .6, e[2] + .5), 60, (.5, .65, 1), .5); L((1.6, .8, e[2] + .2), 50, (1, .35, .3), .4)
a = dict(lars=(.42, -1.75), ingrid=(-.48, -1.6), bjorn=(.35, -1.7))[n]; cam((a[0], a[1], e[2] - .10), (0, 0, e[2] - .10), 72 if n != 'lars' else 58); S.render.image_settings.color_mode = 'RGBA'; render(f'/root/work/gen/face_{n}.png', 640, 720, 32)
