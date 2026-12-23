"""VERDE ESTATES: villas, garden apartments and a club set round one lake. The landscape comes first, buildings second."""
import random, math, sys
from kit import *
import p1
import mathutils

def lamp(r, p=.7): return p1.lamp(r, p)
LAKE = [(math.cos(t) * (62 + 16 * math.sin(2 * t + .5) + 7 * math.sin(3 * t)), math.sin(t) * (40 + 9 * math.cos(2 * t) + 5 * math.sin(5 * t))) for t in [i * 2 * math.pi / 96 for i in range(96)]]
VILLAS = [(-150, -118, .25, 0), (-104, -132, .12, 1), (-56, -138, .02, 2), (-6, -138, -.03, 0), (44, -132, -.12, 1), (92, -118, -.25, 2),
          (-172, -66, 1.25, 1), (-178, -14, 1.5, 2), (-172, 38, 1.75, 0), (138, -86, -.75, 0)]
BARS = [(-92, 116, .10, 64), (0, 126, 0, 70), (92, 114, -.12, 64), (166, 40, -1.35, 58)]
CLUB = (142, -26)

def villa(m, r, kind=0, lod=0):
    """Local: garden side is +y (towards the lake)."""
    c = lamp(r, .9); c2 = lamp(r, .7); F = 'fieldstone'
    m.box('travertine', -17, 15, -9, 16, 0, .35)
    # ground floor
    m.box(F, -13, -5.5, -7, 6, .35, 3.6); m.box(F, 7.5, 8.1, -7, 9, .35, 3.6); m.box(F, -5.5, 8, -7.2, -6.8, .35, 3.6)
    m.box('room', -5.4, 7.4, -6.6, -6.4, .35, 3.55, c); m.face('room', [(-5.4, -6.4, 3.55), (7.4, -6.4, 3.55), (7.4, 6, 3.55), (-5.4, 6, 3.55)], c)
    m.face('glass', [(7.5, 6, .35), (-5.5, 6, .35), (-5.5, 6, 3.6), (7.5, 6, 3.6)])
    for x in range(-5, 8, 2): m.box('frame', x - .03, x + .03, 5.95, 6.07, .35, 3.6)
    m.box('blackmatte', -3.4, .6, -1.2, 0, .35, 1.0); m.box('timber', 2.4, 6, -3.2, -2, .35, 1.1)
    m.box('white', -14.5, 10.5, -8.2, 9.5, 3.6, 3.98); m.box('soffit', -14.2, 10.2, -7.9, 9.2, 3.57, 3.6)
    # upper floor: timber box, cantilevered over the terrace
    s = 1 if kind != 1 else -1; a, b = (-11.5, 4.5) if s > 0 else (-6.5, 9.5); y0, y1 = -5.5, 8.6 if kind == 2 else 7.6
    m.box('timber', a, a + .4, y0, y1, 3.98, 7.3); m.box('timber', b - .4, b, y0, y1, 3.98, 7.3); m.box('timber', a, b, y0, y0 + .4, 3.98, 7.3)
    m.box('room', a + .5, b - .5, y0 + 5.2, y0 + 5.3, 4, 7.2, c2); m.face('room', [(a + .4, y0 + 5, 7.24), (b - .4, y0 + 5, 7.24), (b - .4, y1 - .8, 7.24), (a + .4, y1 - .8, 7.24)], c2)
    m.face('glass', [(b - .4, y1 - .8, 3.98), (a + .4, y1 - .8, 3.98), (a + .4, y1 - .8, 7.2), (b - .4, y1 - .8, 7.2)])
    n = int((b - a) / 2.6)
    for i in range(1, n): x = a + (b - a) * i / n; m.box('frame', x - .03, x + .03, y1 - .85, y1 - .72, 3.98, 7.2)
    for i in range(14):   # screens
        x = a + .5 + i * .16; m.box('timber', x, x + .06, y1 - .25, y1 - .12, 3.98, 7.25)
    m.box('white', a - .5, b + .5, y0 - .5, y1 + .5, 7.3, 7.66); m.box('soffit', a - .3, b + .3, y0 - .3, y1 + .3, 7.27, 7.3)
    m.box('gravel', a, b, y0, y1, 7.66, 7.7)
    # pool + deck
    m.box('timber', -7, 9, 9.6, 11.2, .35, .42); m.box('pool', -6, 7, 11.6, 15.2, .2, .40)
    for i in range(3): lounger(m, 9.4 + i * 1.6, 13.6, .35, math.pi)
    m.box(F, -16.5, -16, -9, 16, .35, 1.5)
    # garage drive
    m.box('gravel', -12.5, -5, -20, -9, .0, .06)

def bar(m, r, w, lod=0):
    fh = 3.45
    for f in range(6):
        z = .5 + f * fh; o = rrect(w - (0 if f < 5 else 9), 17 - (0 if f < 5 else 4), 2.2, 5)
        storey(m, r, o, z, fh, glass=2.1, depth=4.5, edge=.36, para=0 if f == 0 else .22, lamp=lambda q: lamp(q, .6), k=4, lod=lod)
        n = int(w / 7.5)
        for i in range(n):     # sliding timber screens, planters
            for sy, rot in ((-8.3, 0), (8.3, math.pi)):
                x = -w / 2 + 5 + i * (w - 10) / n + r.uniform(0, 3)
                if f < 5 and r.random() < .62:
                    for k in range(12 if not lod else 1): m.box('timber', x + k * .17, x + k * .17 + (.07 if not lod else 1.9), sy - .05, sy + .05, z, z + fh - .36)
                if f and f < 5 and r.random() < .5: m.box('white', x + 3, x + 5.6, sy - .1 if sy < 0 else sy - .5, sy + .5 if sy < 0 else sy + .1, z, z + .5)
    z = .5 + 6 * fh; o = rrect(w - 9, 13, 2.2, 5); m.prism('white', o, z - .36, z + .25); m.prism('grass', inset(o, .5), z + .25, z + .32, bot=False, side=False)
    m.prism('travertine', rrect(w + 5, 22, 3, 5), 0, .48, bot=False)

def path(m, pts, w, mat='gravel', z=.04):
    n = len(pts)
    L, R = [], []
    for i in range(n):
        a, b = Vector(pts[max(0, i - 1)]), Vector(pts[min(n - 1, i + 1)]); t = (b - a).normalized(); p = pts[i]
        L.append((p[0] - t.y * w / 2, p[1] + t.x * w / 2)); R.append((p[0] + t.y * w / 2, p[1] - t.x * w / 2))
    for i in range(n - 1): m.face(mat, [(*R[i], z), (*R[i + 1], z), (*L[i + 1], z), (*L[i], z)])

RING = [(math.cos(t) * 122 + 2 * math.sin(3 * t), math.sin(t) * 88) for t in [i * 2 * math.pi / 120 for i in range(121)]]
LANE = [(math.cos(t) * 208, math.sin(t) * 172) for t in [i * 2 * math.pi / 140 for i in range(141)]]
PATHS = [[(math.cos(t) * r1(t), math.sin(t) * r2(t)) for t in [i * 2 * math.pi / 90 for i in range(91)]] for r1, r2 in ((lambda t: 84 + 14 * math.sin(2 * t + .5) + 6 * math.sin(3 * t), lambda t: 59 + 8 * math.cos(2 * t)),)]
for a, b in (((-88, 108), (-58, 44)), ((0, 116), (6, 50)), ((90, 105), (58, 46)), ((-30, -124), (-22, -52)), ((70, -116), (46, -46)), ((-164, 10), (-80, 4))):
    PATHS.append([(a[0] + (b[0] - a[0]) * i / 14 + 5 * math.sin(i / 14 * math.pi * 2), a[1] + (b[1] - a[1]) * i / 14) for i in range(15)])

def ground(m, r):
    H = lambda x, y: -.05 + 120 * (1 - math.exp(-max(0, math.hypot(x, y * 1.15) - 290) / 900)) * (.6 + .8 * mathutils.noise.fractal((x * .0016, y * .0016, 2), 1, 2, 4))
    G = 80; q = [2800 * ((abs(i - G / 2) / (G / 2)) ** 1.8) * (1 if i > G / 2 else -1) for i in range(G + 1)]
    for i in range(G):
        for j in range(G):
            p = [(q[i], q[j]), (q[i + 1], q[j]), (q[i + 1], q[j + 1]), (q[i], q[j + 1])]; m.face('grass' if math.hypot(*p[0]) < 330 else 'scrub', [(x, y, H(x, y)) for x, y in p])
    m.prism('gravel', [(x * 1.03, y * 1.045) for x, y in LAKE], -.03, .03, bot=False); m.prism('water', LAKE, 0, .06, bot=False)
    path(m, LANE, 6.4, 'asphalt', .05); path(m, RING, 2.6); [path(m, p, 2.2, z=.045) for p in PATHS]
    # timber jetty + island pavilion
    m.box('timber', -3, 3, -44, -30, .3, .42); m.box('timber', -9, 9, -30, -20, .3, .42); m.box('white', -8.4, 8.4, -29.4, -20.6, 3.3, 3.6)
    for x in (-8, 0, 7.8):
        for y in (-29, -21.2): m.box('timber', x, x + .2, y, y + .2, .42, 3.3)
    # club: pools, courts
    x, y = CLUB
    with m.push(x, y, 0, -1.35):
        m.box('travertine', -26, 30, -16, 16, 0, .32); m.box('white', -24, 6, 4, 15, 3.6, 4); m.box('soffit', -23.7, 5.7, 4.3, 14.7, 3.57, 3.6); m.box('fieldstone', -23, -14, 9, 14, .3, 3.6)
        m.box('room', -14, 4, 12, 12.2, .3, 3.5, (1, .6, .3, 1)); m.face('glass', [(-14, 7, .3), (4, 7, .3), (4, 7, 3.6), (-14, 7, 3.6)])
        for i in range(-23, 6, 4): m.box('white', i, i + .25, 4.3, 4.55, .3, 3.6)
        m.box('pool', -20, 5, -9, 0, .2, .36); m.box('pool', 9, 16, -8, -1, .2, .36)
        for i in range(8): lounger(m, -19 + i * 3.2, -11.5, .32, 0)
        for i in range(4): parasol(m, -17.4 + i * 6.4, -11.2, .32, 1.3)
    for k in range(2):
        with m.push(196 - k * 0, -118 + k * 40, 0, .5):
            m.box('court', -9.5, 9.5, -18, 18, 0, .06)
            for a, b, c, d in ((-5.5, 5.5, -11.9, -11.8), (-5.5, 5.5, 11.8, 11.9), (-5.5, -5.4, -11.9, 11.9), (5.4, 5.5, -11.9, 11.9), (-4.1, 4.1, -6.4, -6.3), (-4.1, 4.1, 6.3, 6.4), (-.05, .05, -6.4, 6.4), (-4.15, -4.05, -11.9, 11.9), (4.05, 4.15, -11.9, 11.9)): m.box('white', a, b, c, d, .06, .07)
            m.box('blackmatte', -6, 6, -.02, .02, .1, 1.0)
    return H
MATS['court'] = lambda nt, m: pbr(nt, rgb('#5f6f5c'), .85)

def free(x, y, pad=0):
    if math.hypot(x / (76 + pad), y / (52 + pad)) < 1: return False
    for (vx, vy, a, *_), rad in [(v, 22) for v in VILLAS] + [((CLUB[0], CLUB[1], 0), 31), ((196, -118, 0), 21), ((196, -78, 0), 21)]:
        if math.hypot(x - vx, y - vy) < rad + pad: return False
    for bx, by, a, w in BARS:
        p = Matrix.Rotation(-a, 2) @ Vector((x - bx, y - by))
        if abs(p.x) < w / 2 + 6 + pad and abs(p.y) < 15 + pad: return False
    for P, w in [(LANE, 5), (RING, 2.6)] + [(p, 2.4) for p in PATHS]:
        if min((x - a) ** 2 + (y - b) ** 2 for a, b in P) < (w + pad * .4) ** 2: return False
    return True

def plants(r, H, dense=1.):
    T = [tree_mesh('oak', 'leaf', 11, 5, 1), tree_mesh('ash', 'leaf', 14, 4, 2), tree_mesh('oak2', 'leaf', 7, 5, 3), tree_mesh('aspen', 'leafolive', 13, 9, 4), tree_mesh('ash', 'leafdark', 12, 4, 6)]
    B = [tree_mesh('bush', 'leaf', 1.5, 3, 1), tree_mesh('bush2', 'leafdark', 1.4, 6, 2)]
    pts, n = [], 0
    while len(pts) < 620 * dense and n < 20000:
        n += 1; x, y = r.uniform(-235, 235), r.uniform(-200, 200)
        if mathutils.noise.noise((x * .022, y * .022, 5)) < -.05 + .25 * r.random() - .1 or not free(x, y, 1.5): continue
        if any((x - a) ** 2 + (y - b) ** 2 < 26 for a, b in pts[-260:]): continue
        pts.append((x, y))
    for i in range(0, 140, 2):    # avenue
        for s in (1.035, .965):
            x, y = LANE[i][0] * s, LANE[i][1] * s
            if free(x, y, -1.4): pts.append((x, y))
    scatter(T, pts, r, (.65, 1.1))
    belt = []
    for _ in range(int(3600 * dense)):
        a, d = r.uniform(0, 6.283), 245 + 640 * r.random() ** 1.5; x, y = d * math.cos(a) * 1.08, d * math.sin(a); belt.append((x, y, H(x, y) - .3))
    scatter(T, belt, r, (.8, 1.3))
    b = []
    for vx, vy, a, k in VILLAS:
        R = Matrix.Rotation(a, 2)
        for _ in range(46): p = R @ Vector((r.choice([-18.5, 17]) + r.uniform(-1, 1), r.uniform(-14, 18))); b.append((vx + p.x, vy + p.y))
        for _ in range(26): p = R @ Vector((r.uniform(-18, 16), 18.5 + r.uniform(-.8, .8))); b.append((vx + p.x, vy + p.y))
    for i in range(96):
        if r.random() < .75: b += [(LAKE[i][0] * r.uniform(1.03, 1.10), LAKE[i][1] * r.uniform(1.04, 1.13)) for _ in range(3)]
    for bx, by, a, w in BARS:
        R = Matrix.Rotation(a, 2)
        for _ in range(110): p = R @ Vector((r.uniform(-w / 2 - 2, w / 2 + 2), r.choice([-12.6, 12.6]) + r.uniform(-.8, .8))); b.append((bx + p.x, by + p.y))
    b = [p for p in b if not (-4 < p[0] < 4 and -50 < p[1] < -28)]
    scatter(B, b, r, (.6, 1.25))
    # balcony greenery
    for bx, by, a, w in BARS:
        R = Matrix.Rotation(a, 2)
        for f in range(1, 5):
            for _ in range(18): p = R @ Vector((r.uniform(-w / 2 + 4, w / 2 - 4), r.choice([-7.9, 7.9]))); put(B[0], bx + p.x, by + p.y, .5 + f * 3.45 + .1, r.uniform(.4, .75), rng=r)

def villa_turn(a, x, y): return a

def scene(kind='day', dense=1.):
    reset(); r = random.Random(33)
    k = dict(day=(.04, 0), golden=(.5, .5), dusk=(1.3, 1.), rain=(.8, .5))[kind]; LIGHTS.update(room=k[0], city=0, street=0, accent=k[1], wet=1. if kind == 'rain' else 0)
    m = Mesh('v')
    for x, y, a, kd in VILLAS:
        turn = math.atan2(-y, -x) - math.pi / 2      # garden faces the lake
        with m.push(x, y, 0, turn): villa(m, r, kd)
    for x, y, a, w in BARS:
        with m.push(x, y, 0, a): bar(m, r, w)
    m.build(); g = Mesh('g'); H = ground(g, r); g.build(); plants(r, H, dense)

SKIES = dict(day=lambda: sky(26, 300, .115, dust=.8), golden=lambda: sky(9, 285, .16, dust=1.2),
    dusk=lambda: gradient_sky([(0, (.55, .30, .18)), (.06, (.36, .24, .21)), (.2, (.15, .16, .21)), (.55, (.05, .07, .12)), (1, (.02, .034, .065))], 1., glow=(110, (.7, .32, .12), 8), clouds=.5, ccol=(.28, .17, .14, 1)))

if __name__ == '__main__':
    scene('day'); SKIES['day']()
    cam((-190, -330, 190), (6, -2, 0), 32); render('v1', 960, 540, 20)
    cam((-34, -96, 5.5), (-52, -140, 4.4), 26, upright=True); render('v2', 960, 540, 20)
    cam((0, 0, 620), (0, .01, 0), 32); render('v3', 960, 540, 20)
