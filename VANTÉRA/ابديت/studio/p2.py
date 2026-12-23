"""AZURE LIVING: three stepped houses on a coastal shelf; each floor slides back to give the one above its own garden and pool."""
import random, math, sys
from kit import *
import p1

FH = 3.5
BLK = [(-62, 6, .10, 5, 44), (0, 0, 0, 6, 50), (64, 8, -.12, 5, 42)]   # x, y, turn, floors, width
LAND = 6.0
def shore(x): return -34 + 7 * math.sin(x * .021 + .6) + 3.2 * math.sin(x * .063 + 2)
def lampf(r): return p1.lamp(r, LAMP[0])
LAMP = [.6]

def plate(w, i, x0=0):
    """Floor outline: rounded, with a wave along the sea front that shifts phase each level."""
    d = 24 - i * 1.6; o = rrect(w - i * 3.2, d, 4.5, 8, cx=x0 + (1.6 if i % 2 else -1.6), cy=i * 2.35)
    return [(x, y - (1.5 * math.sin(x * .19 + i * 1.3) if y < i * 2.35 - d * .2 else 0)) for x, y in o]

def house(m, r, w, n, lod=0):
    for i in range(n):
        z = LAND + .5 + i * FH; o = plate(w, i)
        storey(m, r, o, z, FH, glass=3.0, depth=5, edge=.40, para=.0 if i == 0 else .34, lamp=lampf, k=5, lod=lod)
        if i:   # plunge pool + planter on the front edge
            yf = min(p[1] for p in o); x0 = -w * .28 if i % 2 else w * .08; pw = 8.5
            m.box('white', x0 - .3, x0 + pw + .3, yf + 1.35, yf + 4.6, z, z + .5); m.box('pool', x0, x0 + pw, yf + 1.6, yf + 4.3, z + .3, z + .52)
            m.box('white', -x0 - 6, -x0, yf + 1.5, yf + 2.3, z, z + .55)
    z = LAND + .5 + n * FH; o = plate(w, n - 1); q = plate(w, n)
    m.prism('white', o, z - .40, z + .3); m.prism('gravel', inset(o, .5), z + .3, z + .33, bot=False, side=False)

def terrain(m):
    """Shelf, retaining wall, rock edge, sand, sea; one grid each."""
    N = 90; X0, X1 = -420, 420
    xs = [X0 + (X1 - X0) * i / N for i in range(N + 1)]
    for a, b in zip([-2600] + xs[:-1] + [X1], [X0] + xs[1:] + [2600]):
        m.face('grass', [(a, shore(a) + 9, LAND), (b, shore(b) + 9, LAND), (b, 130, LAND), (a, 130, LAND)])
        m.face('travertine', [(a, shore(a) + 9, 2.2), (b, shore(b) + 9, 2.2), (b, shore(b) + 9, LAND + .5), (a, shore(a) + 9, LAND + .5)])
        m.face('travertine', [(a, shore(a) + 9, LAND + .5), (b, shore(b) + 9, LAND + .5), (b, shore(b) + 9.5, LAND + .5), (a, shore(a) + 9.5, LAND + .5)])
        m.face('sand', [(a, shore(a) - 7, -.9), (b, shore(b) - 7, -.9), (b, shore(b) + 9.2, 2.3), (a, shore(a) + 9.2, 2.3)])
    # sea, with shallowness stored in Col.r
    ys = [0, 2, 4, 7, 11, 16, 24, 36, 60, 110, 220, 500, 1400, 9000]
    for a, b in zip([-9000, -1500] + xs[:-1] + [X1, 1500], [-1500, X0] + xs[1:] + [1500, 9000]):
        for c, d in zip(ys[:-1], ys[1:]):
            s = lambda q: math.exp(-q / 13)
            m.face('sea', [(a, shore(a) - d, 0), (b, shore(b) - d, 0), (b, shore(b) - c + (3 if c == 0 else 0), 0), (a, shore(a) - c + (3 if c == 0 else 0), 0)], [(s(d), 0, 0, 1), (s(d), 0, 0, 1), (s(c), 0, 0, 1), (s(c), 0, 0, 1)])
    # hills behind
    import mathutils
    G = 90; hx = [-2600 + 5200 * i / G for i in range(G + 1)]; hy = [110 + 2600 * (j / 22) ** 1.7 for j in range(23)]
    H = lambda x, y: LAND - .4 + 260 * (1 - math.exp(-max(0, y - 118) / 900)) + 70 * max(0, mathutils.noise.fractal((x * .0042, y * .0042, 3.1), 1, 2, 5)) * min(1, (y - 110) / 160)
    for i in range(G):
        for j in range(22):
            q = [(hx[i], hy[j]), (hx[i + 1], hy[j]), (hx[i + 1], hy[j + 1]), (hx[i], hy[j + 1])]; m.face('scrub', [(x, y, H(x, y)) for x, y in q])
    return H

def site(m, r):
    for (x, y, a, n, w) in BLK:
        with m.push(x, y, 0, a): m.prism('travertine', rrect(w + 8, 34, 3, 6, cy=0), LAND - .4, LAND + .48, bot=False)
    # main infinity pool on the shelf edge
    m.box('travertine', -34, 34, -25, -12, LAND - .5, LAND + .5); m.box('white', -26, 22, -26.4, -16.6, 2.5, LAND + .46); m.box('pool', -25.6, 21.6, -26.25, -17, LAND + .2, LAND + .53)
    m.box('timber', -34, -26.2, -25.5, -13, LAND + .5, LAND + .56); m.box('timber', 22.2, 36, -25.5, -13, LAND + .5, LAND + .56)
    for i in range(9): lounger(m, -22 + i * 4.6, -14.7, LAND + .5, 0)
    for i in range(4): parasol(m, -19.7 + i * 9.2, -14.4, LAND + .5)
    for x in (-31, -29): lounger(m, x, -20, LAND + .56, 0)
    for x in (26, 28.4, 31): lounger(m, x, -20, LAND + .56, 0)
    for a in range(2): m.box('led', -34, 34, -12.05, -12.0, LAND + .5, LAND + .54)

def plants(r, H, dense=1.):
    P = [palm_mesh(h, s) for h, s in ((8, 1), (9.5, 2), (7, 3), (11, 4))]; B = [tree_mesh('bush', 'leaf', 1.5, 3, 1), tree_mesh('bush2', 'leafolive', 1.3, 6, 2)]; O = [tree_mesh('oak2', 'leafolive', 5.5, 5, 4), tree_mesh('oak', 'leafdark', 8, 4, 5, .6), tree_mesh('bush', 'leafolive', 2.4, 3, 6), tree_mesh('bush2', 'leafdark', 2.8, 6, 7)]
    pts = []
    for i in range(26): x = -120 + i * 9.6 + r.uniform(-2, 2); pts.append((x, shore(x) + 11.5 + r.uniform(0, 2.5), LAND + .3))
    pts = [p for p in pts if not (-36 < p[0] < 37)]
    for gx in (-33, 32): pts += [(gx + r.uniform(-5, 5), r.uniform(-9, 22), LAND + .3) for _ in range(9)]
    pts += [(-37, -23, LAND + .3), (-38, -17, LAND + .3), (38, -22, LAND + .3), (39.5, -15, LAND + .3), (-101, 4, LAND), (100, 6, LAND), (108, -8, LAND)]
    scatter(P, pts, r, (.85, 1.15))
    low = [(x, shore(x) + 10.4 + r.uniform(0, 1.6), LAND + .1) for x in np.arange(-150, 150, 1.5)]; low = [p for p in low if not (-27 < p[0] < 23)]
    for gx in (-33, 32): low += [(gx + r.uniform(-7, 7), r.uniform(-11, 24), LAND) for _ in range(60)]
    for (x, y, a, n, w) in BLK:
        for i in range(1, n):
            o = plate(w, i); yf = min(p[1] for p in o); x0 = -w * .28 if i % 2 else w * .08; R = Matrix.Rotation(a, 4, 'Z')
            for t in range(6): p = R @ Vector((-x0 - 5.6 + t * 1.05, yf + 1.9, 0)); low.append((x + p.x, y + p.y, LAND + .5 + i * FH + .35))
    scatter(B, low, r, (.6, 1.1))
    hill = []
    for _ in range(int(5200 * dense)):
        x, y = r.uniform(-640, 640), 58 + 700 * r.random() ** 1.9; hill.append((x, y, (H(x, y) if y > 110 else LAND) - .2))
    scatter(O, hill, r, (.7, 1.4))
    # shoreline rocks
    k = Mesh('rk'); k.d
    import bmesh
    for _ in range(170):
        x = r.uniform(-190, 190); 
        if -14 < x < 30 and r.random() < .7: continue
        me = _rock(r.randint(0, 5)); o = put(me, x, shore(x) + r.uniform(-6, 5), r.uniform(-.7, .2), r.uniform(.5, 2.4), rng=r); o.rotation_euler = (r.uniform(0, 3), r.uniform(0, 3), r.uniform(0, 3))
_R = {}
def _rock(i):
    if i in _R and _R[i].name in bpy.data.meshes: return _R[i]
    import bmesh, mathutils
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
    for v in bm.verts: n = mathutils.noise.fractal(v.co * 1.1 + Vector((i * 7, 0, 0)), 1, 2, 4); v.co *= .8 + n * .55; v.co.z *= .7
    me = bpy.data.meshes.new('rock'); bm.to_mesh(me); bm.free(); me.materials.append(M('rock')); _R[i] = me; return me

def scene(kind='day', dense=1.):
    reset(); _R.clear(); r = random.Random(21)
    k = dict(day=(.04, .0), golden=(.55, .6), dusk=(1.3, 1.), rain=(.8, .5))[kind]; LIGHTS.update(room=k[0], city=0, street=0, accent=k[1], wet=1. if kind == 'rain' else 0); LAMP[0] = .75
    m = Mesh('a')
    for (x, y, a, n, w) in BLK:
        with m.push(x, y, 0, a): house(m, r, w, n)
    site(m, r); m.build(); t = Mesh('t'); H = terrain(t); t.build(); plants(r, H, dense)

SKIES = dict(day=lambda: sky(34, 148, .10, dust=.7), golden=lambda: sky(6.5, 108, .17, dust=1.2),
    dusk=lambda: gradient_sky([(0, (.62, .30, .16)), (.06, (.40, .24, .20)), (.2, (.16, .16, .22)), (.55, (.05, .075, .13)), (1, (.02, .034, .07))], 1., glow=(200, (.8, .34, .12), 8), clouds=.5, ccol=(.30, .17, .14, 1)))

if __name__ == '__main__':
    scene('day'); SKIES['day']()
    cam((-70, -120, 24), (4, 0, 13), 30, upright=True); render('a1', 960, 540, 20)
    cam((-150, -210, 150), (6, 0, 0), 34); render('a2', 960, 540, 20)
    cam((-33, -13.6, LAND + 2.2), (30, -36, LAND + 1.2), 24); render('a3', 960, 540, 20)
