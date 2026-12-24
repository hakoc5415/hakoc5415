"""Close portraits of the three drummers for the menu. python portrait2.py lars 64 -> out/w/ava_lars.png"""
import sys, math; from look import *; import mathutils
n, spp = sys.argv[1], int(sys.argv[2]); bpy.ops.wm.open_mainfile(filepath=f'/root/work/gen/{n}_2.blend'); S = bpy.context.scene; e = (np.array(S['K_eye.L']) + np.array(S['K_eye.R'])) / 2
S.render.film_transparent = True; world(WORLD + 'studio.exr', .30)
def L(c, en, rgb, size): l = bpy.data.lights.new('l', 'AREA'); l.energy = en; l.color = rgb; l.size = size; o = bpy.data.objects.new('l', l); o.location = c; S.collection.objects.link(o); d = mathutils.Vector((0, 0, e[2])) - o.location; o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
L((1.1, -1.5, e[2] + .8), 24, (1, .90, .80), .5); L((-1.4, .7, e[2] + .5), 80, (.55, .70, 1), .5); L((1.5, .9, e[2] + .3), 70, (1, .55, .35), .4); L((-1.2, -1.4, e[2] - .1), 7, (.8, .88, 1), 1.0)
for m in bpy.data.materials:   # living skin: warmer, blood under it, a little shine; brows and lips a shade deeper
    if not (m.use_nodes and 'skin' in m.name.lower()): continue
    t = m.node_tree; b = next(q for q in t.nodes if q.type == 'BSDF_PRINCIPLED'); i = b.inputs; mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1.; mx.inputs[7].default_value = (1., .80, .70, 1); g = t.nodes.new('ShaderNodeGamma'); g.inputs[1].default_value = 1.12
    if i[0].is_linked: t.links.new(i[0].links[0].from_socket, g.inputs[0])
    else: g.inputs[0].default_value = i[0].default_value
    t.links.new(g.outputs[0], mx.inputs[6]); t.links.new(mx.outputs[2], i[0]); i['Subsurface Weight'].default_value = .18; i['Subsurface Radius'].default_value = (1., .28, .14); i['Subsurface Scale'].default_value = .008; i['Specular IOR Level'].default_value = .5
x, z, f = dict(lars=(.44, .045, 104), ingrid=(-.46, -.005, 128), bjorn=(.40, .000, 118))[n]; cam((x, -1.75, e[2] + z + .03), (0, 0, e[2] + z), f); S.render.image_settings.color_mode = 'RGBA'; render(f'/root/work/out/w/ava_{n}.png', 512, 512, spp)
