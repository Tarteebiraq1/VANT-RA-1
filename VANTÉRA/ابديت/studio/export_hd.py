"""Ultra tier: the same buildings at the detail the stills were rendered from (mullions, furniture, planters, blades). python3 export_hd.py [grand azure horizon verde noir]"""
import sys, random, math
import kit
from kit import *
import p1, p2, p3, p4, p6
OUT = ROOT + '/glb-hd'
def fresh(): reset(); LOG['trees'].clear(); LOG['city'].clear()
def save(name):
    for o in list(bpy.data.objects):
        if o.type != 'MESH' or 'kind' in o.data or o.name.startswith(('city', 'g2', 'riv')) or (o.data.name.startswith('g_') and 'road' in o.data.name): bpy.data.objects.remove(o)
    name_only_materials(); tri = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.hd.glb', export_format='GLB', export_yup=True, export_apply=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_normals=True, export_lights=False, export_cameras=False, export_animations=False)
    print(name, tri, 'tris', os.path.getsize(f'{OUT}/{name}.hd.glb') >> 20, 'MB', flush=True)
def grand(): r = random.Random(11); m = Mesh('t'); p1.tower(m); m.build(); p = Mesh('p'); p1.plaza(p, r); p.build(); p1.park(r)
def azure():
    r = random.Random(21); p2._R.clear(); m = Mesh('a')
    for (x, y, a, n, w) in p2.BLK:
        with m.push(x, y, 0, a): p2.house(m, r, w, n)
    p2.site(m, r); m.build(); t = Mesh('t'); p2.terrain(t); t.build()
def horizon(): r = random.Random(5); m = Mesh('h'); p3.tower(m); m.build(); g = Mesh('gr'); p3.ground(g, r); g.build()
def verde():
    r = random.Random(33); m = Mesh('v')
    for x, y, a, kd in p4.VILLAS:
        with m.push(x, y, 0, math.atan2(-y, -x) - math.pi / 2): p4.villa(m, r, kd)
    for x, y, a, w in p4.BARS:
        with m.push(x, y, 0, a): p4.bar(m, r, w)
    m.build(); g = Mesh('gr'); p4.ground(g, r); g.build()
def noir(): r = random.Random(5); m = Mesh('n'); p6.tower(m); m.build(); g = Mesh('gr'); p6.ground(g, r); g.build()
for n in (sys.argv[1:] or ['grand', 'azure', 'horizon', 'verde', 'noir']): fresh(); globals()[n](); save(n)
