import bpy, numpy as np, sys, math
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def y2z(V): V = np.asarray(V); return np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)
def mesh(name, V, F, uv=None, col=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F]); me.update()
    if uv is not None:
        l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.asarray(uv, dtype=np.float32).ravel())
    ob = bpy.data.objects.new(name, me); (col or bpy.context.scene.collection).objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    return ob
def cam(pos, look, lens=50):
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o)
    from mathutils import Vector
    o.location = pos; d = Vector(look) - Vector(pos); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.camera = o; return o
def world(exr, k=1., rot=0):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree
    e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(exr)
    m = nt.nodes.new('ShaderNodeMapping'); t = nt.nodes.new('ShaderNodeTexCoord'); m.inputs['Rotation'].default_value[2] = rot
    nt.links.new(t.outputs['Generated'], m.inputs[0]); nt.links.new(m.outputs[0], e.inputs[0])
    b = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value = k
    nt.links.new(e.outputs[0], b.inputs[0])
    o = nt.nodes.get('World Output') or nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(b.outputs[0], o.inputs[0])
def render(path, w=640, h=640, spp=32, look='AgX - Medium High Contrast'):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = spp; s.cycles.use_denoising = True
    s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100; s.render.filepath = path; s.render.image_settings.file_format = 'PNG'
    s.cycles.max_bounces = 5
    try: s.view_settings.look = look
    except Exception: pass
    bpy.ops.render.render(write_still=True)
WORLD = bpy.utils.resource_path('LOCAL') + '/datafiles/studiolights/world/'
