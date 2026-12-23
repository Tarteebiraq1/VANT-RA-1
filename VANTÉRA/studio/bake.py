"""Residence for the browser: one GLB with a second UV set, plus day (sky only) and night light maps."""
import sys, random, math
import numpy as np, cv2
import kit, interior as I, p1
from kit import *
SPP, SIZE = int(sys.argv[1]), int(sys.argv[2])
GLB = ROOT + '/glb'
reset(); LIGHTS.update(room=0, city=0, street=0, accent=.12, wet=0); I.CUSH[0] = 12
_box = Mesh.build
def nobevel(self, bevel=0, **k): return _box(self, 0, **k)
Mesh.build = nobevel
I.apartment('signature', models=False, plants=False)
keep_out = ('glassclear', 'rail', 'limestone')
base = [o for o in bpy.data.objects if o.type == 'MESH' and not o.data.materials[0]['key'].startswith(keep_out)]
glass = [o for o in bpy.data.objects if o.type == 'MESH' and o not in base]
bpy.ops.object.select_all(action='DESELECT')
for o in base: o.select_set(True)
bpy.context.view_layer.objects.active = base[0]; bpy.ops.object.join(); ob = bpy.context.object; me = ob.data
import bmesh       # drop faces nobody can see, so the light map is spent on the rooms
bm = bmesh.new(); bm.from_mesh(me); bm.normal_update()
def hidden(f):
    c, n = f.calc_center_median(), f.normal
    return (n.z < -.9 and c.z < -.05) or (n.z > .9 and c.z > I.CH - .101 and c.z != I.CH) or (n.y > .9 and c.y > 11.99) or (n.x > .9 and c.x > 23.24) or c.z < -.5 or (abs(n.z) < .1 and c.z > I.CH + .02) or (n.z < -.9 and .0 <= c.z < .004)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if hidden(f)], context='FACES'); bm.to_mesh(me); bm.free()
lm = me.uv_layers.new(name='LM'); me.uv_layers.active = lm
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=1.6 / SIZE, area_weight=0, correct_aspect=True, scale_to_bounds=False, margin_method='ADD')
bpy.ops.object.mode_set(mode='OBJECT')
img = bpy.data.images.new('lm', SIZE, SIZE, float_buffer=True, is_data=True)
def target():
    for m in me.materials:
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n
s = bpy.context.scene; s.cycles.samples = SPP; s.cycles.max_bounces = 7; s.cycles.diffuse_bounces = 6; s.cycles.use_light_tree = True; s.cycles.sample_clamp_indirect = 6; s.cycles.use_adaptive_sampling = False
s.render.bake.use_pass_direct = s.render.bake.use_pass_indirect = True; s.render.bake.use_pass_color = False; s.render.bake.margin = 6; s.render.bake.margin_type = 'EXTEND'
import pyoidn
def denoise(a): return pyoidn.denoise(a.astype(np.float32), hdr=True, filter_type='RTLightmap')
def bake(name):
    target(); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    t = time.time(); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, uv_layer='LM')
    a = np.empty(SIZE * SIZE * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4)[::-1, :, :3].copy(); np.save(f'{GLB}/{name}.npy', a)
    a = denoise(np.ascontiguousarray(a)); mx = float(np.percentile(a, 99.7)); e = np.clip(a / mx, 0, 1) ** (1 / 2.2)
    dither = np.random.default_rng(0).uniform(-.5, .5, e.shape); cv2.imwrite(f'{GLB}/{name}.png', np.clip(e * 255 + dither, 0, 255).astype(np.uint8)[..., ::-1]); print(f'[bake] {name} {time.time() - t:.0f}s max {mx:.3f}', flush=True); return mx
sky(24, 218, .115); w = s.world.node_tree
for n in w.nodes:
    if n.type == 'TEX_SKY': n.sun_disc = False
d = bake('lm_day')
relight(accent=1.); gradient_sky([(0, (.075, .052, .040)), (.06, (.040, .033, .032)), (.22, (.012, .014, .019)), (1, (.004, .005, .009))], 1.); I.night_lights(k=1.)
n = bake('lm_night')
for o in glass: o.select_set(True)
name_only_materials()
bpy.ops.export_scene.gltf(filepath=f'{GLB}/residence.glb', export_format='GLB', export_yup=True, export_materials='EXPORT', export_vertex_color='NONE', export_normals=True, export_animations=False, export_texcoords=True, export_lights=False)
json.dump(dict(day=d, night=n), open(f'{GLB}/residence.json', 'w')); print('tris', sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons), os.path.getsize(f'{GLB}/residence.glb'))
