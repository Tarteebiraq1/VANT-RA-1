"""THE GRAND RESIDENCE: four residences per floor pinwheel round one core; each arm stops at its own height."""
import random, math, sys
from kit import *

FH = 3.6; Z0 = 14.4                      # floor height, top of lobby
ARMS = [62, 50, 56, 42]                  # storeys per arm
GARDEN = (15, 32, 48)                    # open sky-garden floors
L, D = 24.0, 12.0
WARM = [(1, .56, .25), (1, .64, .34), (1, .72, .45), (1, .50, .20)]

def lamp(r, p=.62):
    if r.random() > p: return (.012, .010, .008, 0)
    c = r.choice(WARM); b = r.uniform(.25, 1.) ** 1.6 * 1.5
    return (c[0] * b, c[1] * b, c[2] * b, 1)

def room(m, r, x0, x1, z, depth, h=3.2, p=.62, lod=0, col=None):
    """Room behind a facade that runs along +x with the inside at +y."""
    c = col or lamp(r, p); g = .12
    y1 = depth
    m.face('room', [(x0 + g, y1, z), (x1 - g, y1, z), (x1 - g, y1, z + h), (x0 + g, y1, z + h)][::1], c)
    m.face('room', [(x0 + g, .3, z + h), (x1 - g, .3, z + h), (x1 - g, y1, z + h), (x0 + g, y1, z + h)], c, uv=[(0, .55), (1, .55), (1, .8), (0, .8)])
    if not lod:
        c2 = tuple(v * .75 for v in c)
        m.face('room', [(x0 + g, .3, z), (x0 + g, y1, z), (x0 + g, y1, z + h), (x0 + g, .3, z + h)], c2)
        m.face('room', [(x1 - g, .3, z), (x1 - g, y1, z), (x1 - g, y1, z + h), (x1 - g, .3, z + h)], c2)
        if c[3] and r.random() < .8:   # furniture silhouettes
            for _ in range(r.randint(1, 3)):
                a = r.uniform(x0 + .5, x1 - 1.6); w = r.uniform(.6, 1.8); hh = r.choice([.5, .75, .9, 1.9])
                m.box('blackmatte' if r.random() < .5 else 'timber', a, a + (w if hh < 1.5 else .5), depth - 1.6, depth - 1.0, z, z + hh)
        if r.random() < .55:
            for side in (0, 1):
                w = r.uniform(.4, 1.5); a = x0 + .1 if side == 0 else x1 - .1 - w
                m.face('curtain', [(a, .35, z), (a + w, .35, z), (a + w, .35, z + h), (a, .35, z + h)], tuple(v * .8 for v in c))

def facade(m, r, x0, x1, floors, base=Z0, sec=True, lod=0, fin_top=None, piers=True, ends=(1, 1)):
    """One face along +x, outside at -y. floors = (first, last) storeys."""
    f0, f1 = floors
    if f1 <= f0: return
    zb = base + f0 * FH if f0 else 0; zt = base + f1 * FH
    n = max(1, round((x1 - x0) / 6)); w = (x1 - x0) / n
    top = fin_top or (lambda x: zt + 1.2)
    for i in range(n + 1):
        x = x0 + i * w
        if (i == 0 and not ends[0]) or (i == n and not ends[1]): continue
        if piers: m.box('limestone', x - .35, x + .35, -1.05, .15, zb, top(x))
    for i in range(n):
        xm = x0 + (i + .5) * w
        for q in ((-.25, 0, .25) if not lod else (0,)):
            xx = xm + q * w
            m.box('bronze', xx - (.09 if q == 0 else .045), xx + (.09 if q == 0 else .045), -.62 if q == 0 else -.2, .1, zb, zt)
    m.face('glass', [(x0, 0, max(zb, base)), (x1, 0, max(zb, base)), (x1, 0, zt), (x0, 0, zt)])
    for f in range(f0, f1):
        z = base + f * FH
        if f in GARDEN: continue
        m.box('limestone', x0, x1, -.62, .3, z - .32, z + .12)
        if not lod: m.box('bronze', x0, x1, -.70, -.60, z - .06, z + .04)
        for i in range(n):
            a = x0 + i * w
            if r.random() < .3: room(m, r, a, a + w / 2, z + .12, 4.5, lod=lod); room(m, r, a + w / 2, a + w, z + .12, 5, lod=lod)
            else: room(m, r, a, a + w, z + .12, r.uniform(4.5, 6), lod=lod)

def arm(m, r, k, lod=0):
    top = ARMS[k]; prev, nxt = ARMS[(k - 1) % 4], ARMS[(k + 1) % 4]
    ox, oy = [(-18, -18), (18, -18), (18, 18), (-18, 18)][k]
    zt = Z0 + top * FH
    crown = lambda x: zt + 3.5 + 11.5 * (x / L)          # raked crown, rising towards the core
    with m.push(ox, oy, 0, k * math.pi / 2):
        E = L - .9
        facade(m, r, 3, E, (0, top), lod=lod, fin_top=crown, ends=(1, 1))
        with m.push(0, D, 0, -math.pi / 2): facade(m, r, 0, D - 3, (0, top), lod=lod, fin_top=lambda x: zt + 3.5, ends=(0, 1))
        # inner faces only show above the neighbours
        with m.push(L, 0, 0, math.pi / 2): facade(m, r, 0, D, (min(nxt, top), top), lod=lod, fin_top=lambda x: crown(L))
        with m.push(D, D, 0, math.pi): facade(m, r, 0, D, (min(prev, top), top), lod=lod, fin_top=lambda x: crown(L - x) if False else zt + 3.5)
        # crown floor + glow
        m.box('slab', 0, L - .9, 0, D, zt - .3, zt)
        m.box('led', 3.4, L - 1.6, .5, .6, zt + .1, zt + .22); m.box('led', .5, .6, 3.4, D - .5, zt + .1, zt + .22)
        m.box('limestone', 4, L - 1, 2.4, D - 2, zt, zt + 3.2)
        # corner loggias
        for f in range(top):
            z = Z0 + f * FH
            if f in GARDEN: continue
            m.box('limestone', -.62, 3.3, -.62, 3.3, z - .32, z + .06)
            if not lod:
                m.box('soffit', -.5, 3.1, -.5, 3.1, z - .36, z - .325)
                m.box('downlight', 1.45, 1.6, 1.45, 1.6, z + FH - .38, z + FH - .365)
                m.box('bronze', -.60, 3, -.60, -.54, z + 1.06, z + 1.12); m.box('bronze', -.60, -.54, -.60, 3, z + 1.06, z + 1.12)
                m.face('rail', [(-.57, -.57, z + .06), (3, -.57, z + .06), (3, -.57, z + 1.06), (-.57, -.57, z + 1.06)])
                m.face('rail', [(-.57, 3, z + .06), (-.57, -.57, z + .06), (-.57, -.57, z + 1.06), (-.57, 3, z + 1.06)])
            c = lamp(r, .7)
            with m.push(3, 3.0, z + .06): room(m, r, 0, 4, 0, 4.5, lod=1, col=c)
            m.face('room', [(0.1, 7, z), (3, 7, z), (3, 7, z + 3.3), (.1, 7, z + 3.3)], c)
            m.face('glass', [(0, 3, z + .06), (3, 3, z + .06), (3, 3, z + 3.3), (0, 3, z + 3.3)]); m.face('glass', [(3, 3, z + .06), (3, 0, z + .06), (3, 0, z + 3.3), (3, 3, z + 3.3)])
        # sky gardens
        for g in GARDEN:
            if g >= top: continue
            z = Z0 + g * FH
            m.box('limestone', -.8, L - .9, -.8, D, z - .45, z + .1); m.box('limestone', -.8, L - .9, -.8, D, z + FH - .35, z + FH + .1)
            m.box('soffit', -.6, L - 1, -.6, D, z + FH - .39, z + FH - .355)
            m.box('room', 4, L - 1, 4, D, z + .1, z + FH - .3, (.9, .55, .27, 1))
            m.box('led', 0, L - 1.2, 3.8, 3.86, z + FH - .48, z + FH - .42)
            m.face('rail', [(-.75, -.75, z + .1), (L - 1, -.75, z + .1), (L - 1, -.75, z + 1.3), (-.75, -.75, z + 1.3)])
        # lobby
        m.box('room', 5, L - 1, 5, D, 0, Z0 - .6, (1.0, .60, .30, 1))
        m.box('limestone', -.7, L - .9, -1.1, D, Z0 - .9, Z0 - .1)
        m.face('glass', [(3, 1.2, 0), (L - .9, 1.2, 0), (L - .9, 1.2, Z0 - .9), (3, 1.2, Z0 - .9)])
        m.box('limestone', .2, 1.3, .2, 1.3, 0, Z0 - .9)

def tower(m, seed=4, lod=0):
    r = random.Random(seed)
    for k in range(4): arm(m, r, k, lod)
    h = Z0 + max(ARMS) * FH + 9
    core(m, -6.6, 6.6, -6.6, 6.6, h, FH)
    for k in range(4):                    # dark glass slots between the arms
        with m.push(0, 0, 0, k * math.pi / 2):
            t = Z0 + min(ARMS[k], ARMS[(k + 1) % 4]) * FH
            m.box('black', 4.9, 6.2, -17.2, -6, 0, t)

def uplights(k=1.):
    """Grazing light on the stone piers from the lobby roof, the gardens and each crown."""
    for a in range(4):
        R = Matrix.Rotation(a * math.pi / 2, 4, 'Z')
        for zf in (None,) + GARDEN:
            if zf and zf >= ARMS[a]: continue
            z = (Z0 + zf * FH + FH + .6) if zf else .6
            for (x, y, tx, ty, sx) in ((-6.5, -20.6, -6.5, -18.4, 21), (-20.6, -10, -18.4, -10, 10)):
                p, q = R @ Vector((x, y, 0)), R @ Vector((tx, ty, 0))
                l = area((p.x, p.y, z), (q.x, q.y, z + 9), sx, .3, 5200 * k * sx / 21, (1, .70, .42))
                l.rotation_euler = (Vector((q.x, q.y, z + 9)) - Vector((p.x, p.y, z))).to_track_quat('-Z', 'X').to_euler()

def plaza(m, r, wetpool=True):
    m.box('paving', -62, 62, -62, 62, -.4, 0, skip='b')
    m.box('water', -44, 30, -47, -30, -.1, .06); m.ring('basalt', [(-44.6, -47.6), (30.6, -47.6), (30.6, -29.4), (-44.6, -29.4)], [(-44, -47), (30, -47), (30, -30), (-44, -30)], -.1, .16)
    for x0, x1, y0, y1 in ((-58, -30, 24, 56), (-58, -48, -20, 18), (28, 58, 26, 56), (44, 58, -44, 20)):
        m.box('basalt', x0, x1, y0, y1, 0, .45); m.box('grass', x0 + .3, x1 - .3, y0 + .3, y1 - .3, .4, .52)
        m.box('led', x0 + .2, x1 - .2, y0 - .03, y0 - .005, .04, .08); m.box('led', x0 - .03, x0 - .005, y0 + .2, y1 - .2, .04, .08)
    m.box('bronze', -7, 5, -26, -17, 5.2, 5.7); m.box('downlight', -5, 3, -25, -24.8, 5.15, 5.19)

def trees(r, seed=2):
    a, b = tree_mesh('oak', 'leaf', 11, 5, 1), tree_mesh('ash', 'leaf', 12, 4, 2)
    for x0, x1, y0, y1 in ((-58, -30, 24, 56), (-58, -48, -20, 18), (28, 58, 26, 56), (44, 58, -44, 20)):
        x = x0 + 4
        while x < x1 - 2:
            y = y0 + 4
            while y < y1 - 2: put(r.choice([a, b]), x + r.uniform(-1, 1), y + r.uniform(-1, 1), .5, r.uniform(.75, 1.1), rng=r); y += 8.5
            x += 8
    g = tree_mesh('oak2', 'leaf', 3.0, 4, 3, .7)
    for k in range(4):
        for f in GARDEN:
            if f >= ARMS[k]: continue
            for i in range(7):
                p = Matrix.Rotation(k * math.pi / 2, 4, 'Z') @ Vector((-18 + 1.6 + i * 3.2, -18 + 1.2, 0)); put(g, p.x, p.y, Z0 + f * FH + .1, r.uniform(.8, 1.05), rng=r)

def park(r, half=150):
    """City park round the plaza: lawns, crossing paths, a few hundred trees."""
    m = Mesh('park'); m.box('grass', -half, half, -half, half, -.5, -.28, skip='b')
    for a in range(4):
        with m.push(0, 0, 0, a * math.pi / 2):
            m.box('gravel', 60, half, -3, 3, -.3, -.24, skip='b'); m.box('gravel', 100, 103.5, -half, half, -.3, -.23, skip='b')
            for i in range(8): m.box('led', 62 + i * 11, 62.5 + i * 11, 3.3, 3.42, -.25, -.1); m.box('led', 62 + i * 11, 62.5 + i * 11, -3.42, -3.3, -.25, -.1)
    m.build(); T = [tree_mesh('oak', 'leaf', 11, 5, 1), tree_mesh('ash', 'leaf', 12, 4, 2), tree_mesh('ash', 'leafdark', 12, 4, 6)]
    for _ in range(520):
        x, y = r.uniform(-half + 4, half - 4), r.uniform(-half + 4, half - 4)
        if max(abs(x), abs(y)) < 67 or min(abs(x), abs(y)) < 7 or abs(max(abs(x), abs(y)) - 101.7) < 4: continue
        put(r.choice(T), x, y, -.3, r.uniform(.6, 1.1), rng=r)

def river(x): return 640 + 150 * math.sin(x / 420 + .4)
def context(r, outer=2900, hmax=150, inner=205):
    park(r); w = Mesh('riv'); xs = [i * 60 for i in range(-60, 61)]
    for a, b in zip(xs[:-1], xs[1:]): w.face('river', [(a, river(a) - 75, -.3), (b, river(b) - 75, -.3), (b, river(b) + 75, -.3), (a, river(a) + 75, -.3)])
    w.build()
    g = Mesh('g'); g.box('road', -60000, 60000, -60000, 60000, -1.2, -.42, skip='b'); g.build()
    c = city_blocks(r, inner, outer, hmax, block=(92, 72), street=20, keep=lambda x, y: abs(y - river(x)) > 118, hfn=lambda x, y, d: .06 + 1.1 * math.exp(-((d - 1450) / 560) ** 2) + .25 * math.exp(-((d - 420) / 160) ** 2), low=9); c.build()

MATS['river'] = lambda nt, m: pbr(nt, rgb('#0c1316'), .06, bump=noise(nt, .12, 5), bs=.5, wettable=False)
NIGHT = [(0, (.055, .040, .032)), (.06, (.030, .026, .026)), (.22, (.010, .012, .016)), (1, (.003, .004, .007))]
DUSK = [(0, (.40, .20, .105)), (.05, (.26, .15, .10)), (.16, (.085, .078, .085)), (.42, (.026, .032, .045)), (1, (.010, .014, .024))]

def scene(kind='night', city=True):
    reset(); r = random.Random(11)
    if kind == 'dusk': LIGHTS.update(room=1.5, city=1.3, street=1.0, accent=1., wet=.0)
    if kind == 'night': LIGHTS.update(room=1.6, city=1.4, street=1.2, accent=1., wet=.0)
    m = Mesh('t'); tower(m); m.build()
    p = Mesh('p'); plaza(p, r); p.build(); trees(r)
    if city: context(r)
    if kind == 'dusk': gradient_sky(DUSK, 1., glow=(60, (.55, .24, .09), 9), clouds=.45, ccol=(.11, .070, .055, 1))
    if kind == 'night': gradient_sky(NIGHT, 1.)

if __name__ == '__main__':
    q = sys.argv[1] if len(sys.argv) > 1 else 'test'
    if q == 'test':
        scene('dusk'); uplights(1.)
        cam((-62, -118, 2), (34, 0, 118), 20); render('t1', 960, 540, 20)
        cam((-95, -150, 6), (62, 0, 112), 22, upright=True); render('t2', 960, 540, 20)
        cam((-150, -230, 60), (75, 0, 135), 30); render('t3', 960, 540, 20)
        cam((-420, -300, 330), (20, 0, 90), 40); render('t4', 960, 540, 20)
