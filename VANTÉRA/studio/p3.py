"""THE HORIZON: a rounded triangle turning 1.9 degrees per floor, wrapped in white ribbons that swell and thin."""
import random, math, sys
from kit import *
import p1

FH, Z0, N3 = 3.7, 11.0, 66
def ang(f): return math.radians(1.9 * f)
def scale(f): t = f / N3; return .90 + .13 * math.sin(math.pi * (t * 1.05 + .08)) - .05 * max(0, t - .8) / .2
def rad(th, f): return 20.5 * scale(f) * (1 + .15 * math.cos(3 * (th - ang(f))))
def outline(f, off=0., n=72):
    p = []
    for i in range(n):
        th = 2 * math.pi * i / n; r = rad(th, f) + off; p.append((r * math.cos(th), r * math.sin(th)))
    return p
def ribbon(th, f): return .34 + .78 * (.5 + .5 * math.cos(th - ang(f) * 1.35 + .6)) ** 1.5

def tower(m, seed=3, lod=0):
    r = random.Random(seed); n = 36 if lod else 72
    ths = [2 * math.pi * i / n for i in range(n)]
    for f in range(N3 + 1):
        z = Z0 + f * FH
        o, g, b, c = outline(f, 0, n), outline(f, -2.0, n), outline(f, -7.5, n), outline(f, -.35, n)
        h = [ribbon(t, f) for t in ths]
        for i in range(n):
            j = (i + 1) % n
            # ribbon: outer face, lip, inner face; then slab top + soffit
            m.face('white', [(*o[i], z - .42), (*o[j], z - .42), (*o[j], z + h[j]), (*o[i], z + h[i])])
            m.face('white', [(*o[i], z + h[i]), (*o[j], z + h[j]), (*c[j], z + h[j]), (*c[i], z + h[i])])
            m.face('white', [(*c[j], z), (*c[i], z), (*c[i], z + h[i]), (*c[j], z + h[j])])
            m.face('slab', [(*c[i], z), (*c[j], z), (*g[j], z), (*g[i], z)])
            m.face('white', [(*g[i], z - .42), (*g[j], z - .42), (*o[j], z - .42), (*o[i], z - .42)])
            if f < N3:
                m.face('glass', [(*g[i], z), (*g[j], z), (*g[j], z + FH - .42), (*g[i], z + FH - .42)])
                if not lod:
                    m.face('rail', [(*c[i], z + h[i]), (*c[j], z + h[j]), (*c[j], z + 1.15), (*c[i], z + 1.15)])
        if f == N3: m.face('white', [(*p, z) for p in g]); continue
        k = 6 if not lod else 3; col = None
        led = outline(f, -1.8, n)
        for i in range(n):
            j = (i + 1) % n
            if i % k == 0: col = p1.lamp(r, .55)
            m.face('room', [(*b[i], z), (*b[j], z), (*b[j], z + FH - .42), (*b[i], z + FH - .42)], col, uv=[(i % k / k, 0), ((i % k + 1) / k, 0), ((i % k + 1) / k, 1), (i % k / k, 1)])
            m.face('room', [(*g[i], z + FH - .43), (*g[j], z + FH - .43), (*b[j], z + FH - .43), (*b[i], z + FH - .43)], col, uv=[(0, .5), (1, .5), (1, .8), (0, .8)])
            if i % k == 0: m.face('room', [(*g[i], z), (*b[i], z), (*b[i], z + FH - .43), (*g[i], z + FH - .43)], col)
            if not lod:
                m.face('led', [(*led[i], z + FH - .425), (*led[j], z + FH - .425), (*outline_pt(led[j], .06), z + FH - .425), (*outline_pt(led[i], .06), z + FH - .425)])
                if i % 3 == 0:
                    a = ths[i]; x, y = g[i]
                    with m.push(x, y, 0, a): m.box('frame', -.06, .06, -.04, .04, z, z + FH - .42)
            if r.random() < .16: m.face('curtain', [(*q_in(g[i], .3), z), (*q_in(g[j], .3), z), (*q_in(g[j], .3), z + FH - .45), (*q_in(g[i], .3), z + FH - .45)], tuple(v * .8 for v in col))
    # lobby: flared stem
    b = outline(0, -5, n)
    m.prism('room', outline(0, -9, n), 0, Z0 - .5, (1, .62, .32, 1))
    for i in range(n): m.face('glass', [(*b[i], 0), (*b[(i + 1) % n], 0), (*b[(i + 1) % n], Z0 - .4), (*b[i], Z0 - .4)])
    for i in range(0, n, n // 12):
        x, y = outline(0, -2.2, n)[i]; m.cyl('white', x, y, .5, 0, Z0 - .4, 12)
    zt = Z0 + N3 * FH; core(m, -5.5, 5.5, -5.5, 5.5, zt, FH)
    m.prism('white', outline(N3, -5, n), zt, zt + 5.5); m.prism('white', outline(N3, -9, n), zt + 5.5, zt + 9)

def q_in(p, d): l = math.hypot(*p); return (p[0] * (1 - d / l), p[1] * (1 - d / l))
def outline_pt(p, d): return q_in(p, d)

def ground(m, r):
    m.prism('paving', [(60 * math.cos(i * math.pi / 32), 60 * math.sin(i * math.pi / 32)) for i in range(64)], -.4, .02, bot=False)
    for a0 in (0.4, 2.5, 4.6):
        o = [((50 if k < 12 else 38) * math.cos(a), (50 if k < 12 else 38) * math.sin(a)) for k, a in enumerate([a0 + i * .11 for i in range(12)] + [a0 + (11 - i) * .11 for i in range(12)])]
        m.prism('basalt', o, 0, .5); m.prism('grass', o, .5, .56, side=False, bot=False)

def scene(kind='dawn', city=True):
    reset(); r = random.Random(5)
    L_ = dict(dawn=(.55, .25, .2, .6), night=(1.6, 1.3, 1., 1.), day=(.05, 0, 0, .1), golden=(.35, .1, .1, .5))[kind]
    LIGHTS.update(room=L_[0], city=L_[1], street=L_[2], accent=L_[3], wet=0)
    m = Mesh('h'); tower(m); m.build(); g = Mesh('g'); ground(g, r); g.build()
    t = tree_mesh('ash', 'leaf', 11, 4, 2)
    for a0 in (0.4, 2.5, 4.6):
        for i in range(9): a = a0 + .1 + i * .12; put(t, 44 * math.cos(a), 44 * math.sin(a), .5, r.uniform(.7, 1.05), rng=r)
    if city:
        g = Mesh('g2'); g.box('road', -60000, 60000, -60000, 60000, -1.2, -.42, skip='b'); g.build()
        city_blocks(random.Random(8), 105, 3000, 150, block=(92, 72), street=20, hfn=lambda x, y, d: .12 + 1.0 * math.exp(-((d - 700) / 520) ** 2), low=12).build()

SKIES = dict(
    dawn=lambda: gradient_sky([(0, (.95, .62, .42)), (.07, (.80, .58, .46)), (.22, (.42, .44, .50)), (.6, (.16, .22, .33)), (1, (.09, .14, .25))], 1., glow=(70, (1.6, .85, .40), 14), clouds=.35, ccol=(.75, .52, .42, 1)),
    night=lambda: gradient_sky(p1.DUSK, 1., glow=(60, (.5, .24, .1), 9), clouds=.4, ccol=(.1, .07, .06, 1)),
    day=lambda: sky(42, 215, .10), golden=lambda: sky(7, 250, .16))

if __name__ == '__main__':
    scene('dawn'); SKIES['dawn'](); sun_lamp(8, 62, 3.2, (1, .62, .36), 1.5)
    cam((-150, -215, 235), (30, 0, 165), 30); render('t1', 960, 540, 20)
    cam((-75, -105, 12), (-4, 0, 118), 20, upright=False); render('t2', 540, 960, 20)
    cam((-62, -70, 172), (0, 0, 176), 35); render('t3', 960, 540, 20)
    cam((-60, -40, 420), (0, 0, 150), 26); render('t4', 960, 540, 20)
