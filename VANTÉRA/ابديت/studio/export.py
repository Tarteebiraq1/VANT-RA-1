"""Real-time versions of the same models: one GLB per project plus tree + city placement. python3 export.py [names]"""
import sys, json, random, math
import kit
from kit import *
import p1, p2, p3, p4, p6
GLB = ROOT + '/glb'
def save(name, meta):
    name_only_materials()
    bpy.ops.export_scene.gltf(filepath=f'{GLB}/{name}.glb', export_format='GLB', export_yup=True, export_apply=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_normals=True, export_lights=False, export_cameras=False, export_animations=False)
    json.dump(meta, open(f'{GLB}/{name}.json', 'w'), separators=(',', ':'))
    tri = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons); print(name, tri, 'tris', len(meta.get('trees', [])), 'trees', len(meta.get('city', [])), 'blocks', flush=True)
def fresh(): reset(); LOG['trees'].clear(); LOG['city'].clear()
def drop():     # keep only our meshes; trees and the city are instanced in the browser
    for o in list(bpy.data.objects):
        if o.type != 'MESH' or 'kind' in o.data or o.name.startswith(('city', 'g2', 'riv')) or (o.data.name.startswith('g_') and 'road' in o.data.name): bpy.data.objects.remove(o)
def e1():
    fresh(); r = random.Random(11); m = Mesh('t'); p1.tower(m, lod=1); m.build(); p = Mesh('p'); p1.plaza(p, r); p.build(); p1.trees(r); p1.context(r, outer=1500); T, C = LOG['trees'][::1], list(LOG['city']); drop()
    save('grand', dict(trees=T, city=C, fh=p1.FH, z0=p1.Z0, floors=62, arms=p1.ARMS))
def e2():
    fresh(); r = random.Random(21); p2._R.clear(); m = Mesh('a')
    for (x, y, a, n, w) in p2.BLK:
        with m.push(x, y, 0, a): p2.house(m, r, w, n, lod=1)
    p2.site(m, r); m.build(); t = Mesh('t'); H = p2.terrain(t); t.build(); p2.plants(r, H, .22); T = list(LOG['trees']); 
    for o in list(bpy.data.objects):
        if o.name.startswith('rock'): bpy.data.objects.remove(o)
    drop(); save('azure', dict(trees=T, fh=p2.FH, z0=p2.LAND + .5, floors=6))
def e3():
    fresh(); r = random.Random(5); m = Mesh('h'); p3.tower(m, lod=1); m.build(); g = Mesh('gr'); p3.ground(g, r); g.build(); city_blocks(random.Random(8), 105, 1100, 150, block=(92, 72), street=20, hfn=lambda x, y, d: .12 + 1.0 * math.exp(-((d - 700) / 520) ** 2), low=12)
    save('horizon', dict(city=list(LOG['city']), fh=p3.FH, z0=p3.Z0, floors=p3.N3))
def e4():
    fresh(); r = random.Random(33); m = Mesh('v')
    for x, y, a, kd in p4.VILLAS:
        with m.push(x, y, 0, math.atan2(-y, -x) - math.pi / 2): p4.villa(m, r, kd)
    for x, y, a, w in p4.BARS:
        with m.push(x, y, 0, a): p4.bar(m, r, w, lod=1)
    m.build(); g = Mesh('gr'); H = p4.ground(g, r); g.build(); p4.plants(r, H, .55); T = [t for t in LOG['trees'] if not (t[0].startswith('bush') and r.random() < .45)]; drop()
    save('verde', dict(trees=T, fh=3.45, z0=.5, floors=6))
def e6():
    fresh(); r = random.Random(5); m = Mesh('n'); p6.tower(m, lod=1); m.build(); g = Mesh('gr'); p6.ground(g, r); g.build(); t = tree_mesh('aspen', 'leafdark', 12, 9, 2)
    for x0, x1, y0, y1 in ((-56, -28, -46, -14), (30, 56, -40, 20), (-56, -30, 8, 42)):
        x = x0 + 4
        while x < x1 - 2:
            y = y0 + 4
            while y < y1 - 2: put(t, x + r.uniform(-1, 1), y + r.uniform(-1, 1), .5, r.uniform(.7, 1.05), rng=r); y += 8
            x += 7.5
    city_blocks(random.Random(18), 100, 1000, 120, block=(92, 72), street=20, hfn=lambda x, y, d: .15 + 1.0 * math.exp(-((d - 520) / 420) ** 2), low=14); T, C = list(LOG['trees']), list(LOG['city']); drop()
    save('noir', dict(trees=T, city=C, fh=3.55, z0=8, floors=40))
def etrees():
    fresh()
    for kind, per, keep, ls in (('oak', 1, .17, 2.9), ('ash', 1, .16, 2.9), ('oak2', 1, .35, 2.3), ('aspen', 1, .6, 2.6), ('bush', 1, .12, 2.6), ('bush2', 1, .35, 2.3)):
        d = tree_mesh(kind, 'leaf', 1., per, 1, keep, ls); o = bpy.data.objects.new(kind, d); bpy.context.collection.objects.link(o)
        # thin the branches to trunk + main limbs
        import bmesh
        bm = bmesh.new(); bm.from_mesh(d); big = [f for f in bm.faces if f.material_index == 0 and f.calc_area() < 2.2e-4]; bmesh.ops.delete(bm, geom=big, context='FACES'); bm.to_mesh(d); bm.free(); o.name = kind
    pm = palm_mesh(8, 1); pm.transform(Matrix.Scale(1 / 8, 4)); o = bpy.data.objects.new('palm', pm); bpy.context.collection.objects.link(o)
    save('trees', {})
for n in (sys.argv[1:] or ['e1', 'e2', 'e3', 'e4', 'e6', 'etrees']): globals()[n]()
