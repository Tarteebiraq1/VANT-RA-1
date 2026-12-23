"""NOIR TOWER: one black faceted prism, dense vertical blades, a single seam of light from pavement to crown."""
import random, math, sys
from kit import *
import p1

FH, NF = 3.7, 44
# eight-point plan lofted through four levels: every facet leans
def lvl(w, d, c1, c2, z, tilt=0):
    p = [(-w + c1, -d), (w - c2, -d), (w, -d + c2), (w, d - c1), (w - c1, d), (-w + c2, d), (-w, d - c2), (-w, -d + c1)]
    return [(x, y, z + tilt * (x + w) / (2 * w) + tilt * .35 * (y + d) / (2 * d)) for x, y in p]
LV = [lvl(13, 9.5, 1.2, 5, 0), lvl(16, 12, 6.5, 1.0, 46), lvl(15, 11.5, 1.0, 7, 118), lvl(14.5, 11, 5.5, 1.0, 150, 24)]
def P(i, u, v, off=0.):
    """Point on facade: side i, along u, height parameter v in 0..3."""
    k = min(int(v), 2); t = v - k
    A = [Vector(LV[q][(i + s) % 8]) for q in (k, k + 1) for s in (0, 1)]
    lo, hi = A[0].lerp(A[1], u), A[2].lerp(A[3], u); p = lo.lerp(hi, t)
    if off:
        n = (A[1] - A[0] + A[3] - A[2]).cross(A[2] - A[0] + A[3] - A[1]).normalized(); p = p + n * off
    return p
def len_side(i): return max((Vector(LV[q][(i + 1) % 8]) - Vector(LV[q][i])).length for q in range(4))
FV = [(46 / 12.4, 0, 1), (0, 0, 0)]
def v_of(z):  # nominal height -> v
    for k, (a, b) in enumerate(((0, 46), (46, 118), (118, 150))):
        if z <= b: return k + (z - a) / (b - a)
    return 3.
ROWS = [v_of(8 + f * 3.55) for f in range(40)] + [3.]

def tower(m, seed=5, lod=0, lit=.34):
    r = random.Random(seed)
    for i in range(8):
        L = len_side(i); nb = max(1, round(L / (3.0 if not lod else 3.0)))
        # dark skin
        for a, b in zip([0] + ROWS[:-1], ROWS):
            for q in range(nb):
                u0, u1 = q / nb, (q + 1) / nb
                m.face('darkglass', [P(i, u0, a), P(i, u1, a), P(i, u1, b), P(i, u0, b)])
        for a, b in zip(ROWS[:-1], ROWS[1:]):
            run = 0; col = None
            for q in range(nb):
                u0, u1 = (q + .04) / nb, (q + .96) / nb
                if run <= 0: run = r.randint(1, 3); col = p1.lamp(r, lit); col = tuple(c * .9 for c in col[:3]) + (col[3],)
                run -= 1
                m.face('room', [P(i, u0, a, -2.6), P(i, u1, a, -2.6), P(i, u1, b, -2.6), P(i, u0, b, -2.6)], col)
                m.face('room', [P(i, u0, b, -.1), P(i, u1, b, -.1), P(i, u1, b, -2.6), P(i, u0, b, -2.6)], col, uv=[(0, .5), (1, .5), (1, .8), (0, .8)])
            m.face('black', [P(i, 0, a - .012, .16), P(i, 1, a - .012, .16), P(i, 1, a + .012, .16), P(i, 0, a + .012, .16)])
        # blades
        nf = max(2, round(L / (.75 if not lod else 1.5)))
        for q in range(nf + 1):
            u = q / nf; big = q % 4 == 0
            du = (.10 if big else .045) / L
            for a, b in ((.17, 1), (1, 2), (2, 3)):
                o = .62 if big else .42
                A, B, C, D_ = P(i, u - du, a, o), P(i, u + du, a, o), P(i, u + du, b, o), P(i, u - du, b, o)
                a0, b0, c0, d0 = P(i, u - du, a, 0), P(i, u + du, a, 0), P(i, u + du, b, 0), P(i, u - du, b, 0)
                m.face('black', [A, B, C, D_]); m.face('black', [a0, A, D_, d0]); m.face('black', [B, b0, c0, C])
    # seam of light: up side 0, over the roof
    for i, u in ((0, .36), (5, .55)):
        for a, b in ((0, 1), (1, 2), (2, 3)):
            w = .32 / len_side(i)
            m.face('ledcool', [P(i, u - w, a, .30), P(i, u + w, a, .30), P(i, u + w, b, .30), P(i, u - w, b, .30)])
            for s in (-1, 1):
                x = u + s * w * 1.9
                m.face('black', [P(i, x - w * .5, a, .95), P(i, x + w * .5, a, .95), P(i, x + w * .5, b, .95), P(i, x - w * .5, b, .95)])
                m.face('black', [P(i, x - s * w * .5, a, .1), P(i, x - s * w * .5, a, .95), P(i, x - s * w * .5, b, .95), P(i, x - s * w * .5, b, .1)])
    m.face('blackmatte', [Vector(p) for p in LV[3]])
    a, b = P(0, .36, 3), P(5, .55, 3); d = (b - a).cross(Vector((0, 0, 1))).normalized() * .32; up = Vector((0, 0, .25))
    m.face('ledcool', [a - d + up, a + d + up, b + d + up, b - d + up])
    core(m, -5.5, 5.5, -4.5, 4.5, 150, 3.55)

def ground(m, r):
    m.box('paving', -60, 60, -70, 50, -.4, 0, skip='b')
    for x0, x1, y0, y1 in ((-56, -28, -46, -14), (30, 56, -40, 20), (-56, -30, 8, 42)):
        m.box('basalt', x0, x1, y0, y1, 0, .55); m.box('grass', x0 + .3, x1 - .3, y0 + .3, y1 - .3, .5, .6); m.box('led', x0, x1, y0 - .03, y0 - .005, .05, .10)
    m.box('black', -8, 9, -21, -9, 5.6, 6.0); m.box('downlight', -6, 7, -20, -19.75, 5.55, 5.59)
    m.box('room', -9, 9, -5, 5, 0, 7.4, (1, .62, .34, 1))
    for i in range(6): m.box('led', -22 + i * 8 - .05, -22 + i * 8 + .05, -52, -30, .0, .012)

def scene(kind='rain', city=True, wet=1.):
    reset(); r = random.Random(5)
    k = dict(rain=(1.5, 1.3, 1.3, 1.), night=(1.5, 1.4, 1.2, 1.), day=(.05, 0, 0, .15), dusk=(1.2, 1., .8, 1.))[kind]
    LIGHTS.update(room=k[0], city=k[1], street=k[2], accent=k[3], wet=wet if kind == 'rain' else 0)
    m = Mesh('n'); tower(m); m.build(); g = Mesh('g'); ground(g, r); g.build()
    t = tree_mesh('aspen', 'leafdark', 12, 9, 2)
    for x0, x1, y0, y1 in ((-56, -28, -46, -14), (30, 56, -40, 20), (-56, -30, 8, 42)):
        x = x0 + 4
        while x < x1 - 2:
            y = y0 + 4
            while y < y1 - 2: put(t, x + r.uniform(-1, 1), y + r.uniform(-1, 1), .5, r.uniform(.7, 1.05), rng=r); y += 8
            x += 7.5
    if city:
        g = Mesh('g2'); g.box('road', -60000, 60000, -60000, 60000, -1.2, -.42, skip='b'); g.build()
        city_blocks(random.Random(18), 100, 2200, 120, block=(92, 72), street=20, hfn=lambda x, y, d: .15 + 1.0 * math.exp(-((d - 520) / 420) ** 2), low=14).build()

if __name__ == '__main__':
    scene('rain'); gradient_sky([(0, (.052, .044, .040)), (.12, (.034, .032, .033)), (.5, (.016, .017, .020)), (1, (.010, .011, .014))], 1.)
    cam((-52, -98, 1.9), (14, 0, 66), 20, upright=True); render('u1', 960, 540, 24)
    cam((-120, -150, 95), (35, 0, 100), 32); render('u2', 960, 540, 20)
    cam((-26, -46, 1.6), (0, 0, 88), 16); render('u3', 540, 960, 20)
