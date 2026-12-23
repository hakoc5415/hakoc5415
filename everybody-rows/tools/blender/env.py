from city import *; import sys
reset(); mats = materials(); K = {}; S = bpy.context.scene
for k, f in TYPES.items(): g, W, H = f(); K[k] = (g.build(k, mats), W, H)
ground(mats); sun_sky()
for side, order in ((1, ['walkup', 'prewar', 'castiron', 'glass', 'brown', 'prewar', 'walkup', 'glass']), (-1, ['castiron', 'brown', 'glass', 'walkup', 'prewar', 'castiron', 'glass', 'prewar'])):
    y = -60.
    for k in order: o, W, H = K[k]; c = o.copy(); S.collection.objects.link(c); c.location.y = y; c.scale.x = side; y += W
for o, _, _ in K.values(): bpy.data.objects.remove(o)
def lit(c, y, z, w, h, side, e):
    m = bpy.data.materials.new('e'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = e; bpy.ops.mesh.primitive_cube_add(size=1, location=(side * 10.6, y, z)); o = bpy.context.object; o.scale = (.3, w, h); o.data.materials.append(m)
for c, y, z, w, h, s in (((1, .05, .08), 6, 12, 7, 9, 1), ((.9, .95, 1), 24, 15, 9, 6, 1), ((.05, .15, 1), 10, 11, 8, 8, -1), ((1, .9, .85), -12, 13, 8, 8, -1), ((1, .1, .1), 34, 14, 7, 10, -1), ((1, .6, .2), -10, 10, 6, 6, 1)): lit(c, y, z, w, h, s, 3.)
c = cam((0, 0, 2.2), (0, 10, 2.2)); c.data.type = 'PANO'; c.data.panorama_type = 'EQUIRECTANGULAR'; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.engine = 'CYCLES'; S.cycles.samples = 40; S.cycles.use_denoising = True; S.cycles.max_bounces = 4; S.render.resolution_x = 1024; S.render.resolution_y = 512; S.render.filepath = '/root/work/gen/env.exr'; bpy.ops.render.render(write_still=True)
