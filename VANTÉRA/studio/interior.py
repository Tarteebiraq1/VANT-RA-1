"""Residence plan (24 x 12 m corner unit) with furniture. One model feeds renders, dollhouse, floor plan and the real-time tour."""
import random, math, sys
from kit import *
import p1

KHR = ROOT + '/assets/khr/Models'
CH = 3.3
ST = {}
STYLES = dict(
    grand=dict(floor='oakdark', wall='#d8cfc0', feature='travertine_i', cab='walnut', stone='marble_dark', sofa='#cfc5b4', sofa2='#8a7358', rug='#b9ad9a', accent='#6d4a33', ceil='#e6e0d4', curtain='#d9d0c0'),
    azure=dict(floor='stonefloor', wall='#ece8df', feature='slatoak', cab='oak', stone='marble_white', sofa='#ece7dc', sofa2='#b49a78', rug='#ddd4c2', accent='#4d7478', ceil='#f1eee7', curtain='#f0ece2'),
    horizon=dict(floor='oaklight', wall='#e9e7e2', feature='plaster_i', cab='white_i', stone='marble_white', sofa='#d9d7d2', sofa2='#9aa0a3', rug='#cfccc5', accent='#8c7b66', ceil='#f0eeea', curtain='#eeece7'),
    verde=dict(floor='oaklight', wall='#e4ddcf', feature='stackstone', cab='oak', stone='travertine_i', sofa='#d8ceb9', sofa2='#6f7350', rug='#c9bd a4'.replace(' ', ''), accent='#5d6440', ceil='#ece6da', curtain='#e9e2d3'),
    signature=dict(floor='oak', wall='#e3dbcd', feature='travertine_i', cab='walnut', stone='marble_white', sofa='#e2dacb', sofa2='#a98a62', rug='#cbbfa9', accent='#7a5a3c', ceil='#ece7dc', curtain='#e8e0d1'),
    noir=dict(floor='stoneblack', wall='#2c2b2a', feature='marble_dark', cab='ebony', stone='marble_dark', sofa='#4a4643', sofa2='#8a6a45', rug='#3b3835', accent='#8f6a3f', ceil='#33312f', curtain='#3c3936'),
)

def wood(a, b, plank=.18, rough=.42, along='x'):
    def f(nt, m):
        x, y, z = pos(nt); nx, ny, nz = nrm(nt)
        u, v = (x, y) if along == 'x' else (y, x)
        fl = nz.abs() > .5; w2 = v * fl + (x + y) * (1 - fl); row = (w2 / plank).floor()
        wn = node(nt, 'ShaderNodeTexWhiteNoise', noise_dimensions='1D'); nt.links.new(row.s, wn.inputs['W']); rr = X(wn.outputs[0])
        cv = node(nt, 'ShaderNodeCombineXYZ'); ln = u * fl + z * (1 - fl)
        for i, q in enumerate((ln * .9 + rr * 17, w2 * 9, rr * 40)): nt.links.new(q.s, cv.inputs[i])
        g = noise(nt, 2.2, 7, .62, vec=cv.outputs[0], dist=.9); fine = noise(nt, 14, 3, .6, vec=cv.outputs[0])
        jt = (((w2 / plank).frac() - .5).abs() > .492) + (((ln / 2.2 + rr).frac() - .5).abs() > .4985) * fl
        col = mixc(nt, (g * .65 + rr * .25 + fine * .15).sm(.3, .78), a, b)
        return pbr(nt, mixc(nt, jt.sat() * .75, col, (.012, .008, .005, 1)), rough - .08 + fine * .14, bump=fine * .3 - jt.sat(), bs=.0012, wettable=False)
    return f
def marble(a, b, sc=.55, rough=.10):
    def f(nt, m):
        n = noise(nt, sc, 8, .62, dist=1.6); v = (n - .5).abs(); w = noise(nt, sc * 2.7, 7, .6, dist=2.2); v2 = (w - .5).abs()
        k = (1 - v.sm(.0, .035)) * .85 + (1 - v2.sm(.0, .018)) * .35; c = noise(nt, sc * .7, 4)
        col = mixc(nt, (k * c.sm(.3, .65)).sat(), a, b)
        return pbr(nt, col, rough, spec=.5, wettable=False)
    return f
MATS.update(oak=wood(rgb('#a4784c'), rgb('#c79c6c')), oaklight=wood(rgb('#bd9a72'), rgb('#dcc09a')), oakdark=wood(rgb('#5e4128'), rgb('#8a6440')), walnut=wood(rgb('#4a3020'), rgb('#7a5437'), .6, .38), ebony=wood(rgb('#17120f'), rgb('#2f2520'), .6, .3),
    marble_white=marble(rgb('#ece8e1'), rgb('#8f8577')), marble_dark=marble(rgb('#1a1918'), rgb('#7d7263'), .42, .09))
@mat
def travertine_i(nt, m):
    n = noise(nt, 1.1, 8, .62, stretch=(1, 1, 5), dist=.4); p = noise(nt, 14, 4, .6, stretch=(1, 1, 3.2)); x, y, z = pos(nt)
    j = (((z / 1.1).frac() - .5).abs() > .4985) + ((((x + y) / 1.6).frac() - .5).abs() > .4985)
    pit = p.sm(.30, .38); col = mixc(nt, n.sm(.3, .7), rgb('#cdb995'), rgb('#e6d9c0')); col = mixc(nt, pit, rgb('#a58d68'), col)
    return pbr(nt, mixc(nt, j.sat() * .5, col, (.1, .08, .05, 1)), .48, bump=pit - j.sat(), bs=.003, wettable=False)
@mat
def stonefloor(nt, m):
    x, y, z = pos(nt); n = noise(nt, .8, 7, .6); j = (((x / 1.2).frac() - .5).abs() > .4985) + (((y / 1.2).frac() - .5).abs() > .4985)
    return pbr(nt, mixc(nt, j.sat() * .5, mixc(nt, n.sm(.3, .7), rgb('#d9d0bf'), rgb('#c9beaa')), (.2, .17, .13, 1)), .28, wettable=False)
@mat
def stoneblack(nt, m):
    x, y, z = pos(nt); n = noise(nt, .9, 8, .65, dist=1); j = (((x / 1.5).frac() - .5).abs() > .4988) + (((y / 1.5).frac() - .5).abs() > .4988)
    return pbr(nt, mixc(nt, j.sat() * .8, mixc(nt, n.sm(.35, .75), rgb('#1a1a1a'), rgb('#3a3734')), (.005, .005, .005, 1)), .13, wettable=False)
@mat
def plaster_i(nt, m):
    n = noise(nt, 1.3, 6, .6, dist=.6); return pbr(nt, mixc(nt, n.sm(.3, .7), rgb('#e4e0d8'), rgb('#d2cdc3')), .7, bump=n, bs=.012, wettable=False)
@mat
def stackstone(nt, m):
    b = node(nt, 'ShaderNodeTexBrick'); x, y, z = pos(nt); cv = node(nt, 'ShaderNodeCombineXYZ'); nt.links.new((x + y).s, cv.inputs[0]); nt.links.new(z.s, cv.inputs[1]); nt.links.new(cv.outputs[0], b.inputs['Vector'])
    b.inputs['Scale'].default_value = 1; b.inputs['Brick Width'].default_value = .62; b.inputs['Row Height'].default_value = .085; b.inputs['Mortar Size'].default_value = .004
    b.inputs['Color1'].default_value = rgb('#b4a58b'); b.inputs['Color2'].default_value = rgb('#8c7d66'); b.inputs['Mortar'].default_value = (.03, .025, .02, 1)
    n = noise(nt, 6, 6); return pbr(nt, mixc(nt, n.sm(.3, .7) * .5, b.outputs[0], rgb('#cdbfa6')), .85, bump=n * .5 - X(b.outputs[1]) * 1.5, bs=.02, wettable=False)
@mat
def slatoak(nt, m):
    x, y, z = pos(nt); s = (((x + y) / .055).frac() - .5).abs(); g = noise(nt, 5, 6, .6, stretch=(1, 1, .08), dist=.5)
    return pbr(nt, mixc(nt, s > .36, mixc(nt, g.sm(.3, .7), rgb('#a87e53'), rgb('#cba274')), (.01, .007, .004, 1)), .5, bump=s < .36, bs=.012, wettable=False)

def fabric(key, sc=160, sheen=.3):
    def f(nt, m):
        n = noise(nt, sc, 3, .7); b = noise(nt, 3, 3); c = rgb(ST[key]); d = tuple(v * .78 for v in c[:3]) + (1,)
        return pbr(nt, mixc(nt, (n * .6 + b * .4).sm(.25, .75), d, c), .95, bump=n, bs=.004, spec=.15, wettable=False, Sheen_Weight=sheen)
    return f
def paint(key, rough=.75):
    def f(nt, m): return pbr(nt, rgb(ST[key]), rough, bump=noise(nt, 60, 2), bs=.0006, wettable=False)
    return f
for k in ('sofa', 'sofa2', 'rug', 'accent'): MATS['f_' + k] = fabric(k, 70 if k == 'rug' else 160)
MATS['wall'], MATS['ceil'] = paint('wall'), paint('ceil', .85)
for k in ('floor', 'feature', 'cab', 'stone'): MATS['s_' + k] = (lambda k: lambda nt, m: MATS[ST[k]](nt, m))(k)
@mat
def white_i(nt, m): return pbr(nt, rgb('#e6e3dc'), .35, wettable=False)
@mat
def linen(nt, m): n = noise(nt, 120, 3, .7); w = noise(nt, 5, 5, .6, dist=.8); return pbr(nt, rgb('#ebe6dc'), .9, bump=w * 1. + n * .06, bs=.02, spec=.2, wettable=False)
@mat
def brass(nt, m): return pbr(nt, rgb('#b08d57'), .24, 1., wettable=False)
@mat
def mirror(nt, m): return pbr(nt, rgb('#e8e8e8'), .01, 1., wettable=False)
@mat
def glassclear(nt, m): return thin_glass(nt, (.955, .965, .955, 1), .7, rough=.0, ior=1.45)
@mat
def drape(nt, m):
    c = rgb(ST['curtain']); a = pbr(nt, c, .95, spec=.1, wettable=False); t = node(nt, 'ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = c
    x = node(nt, 'ShaderNodeMixShader'); x.inputs[0].default_value = .45; nt.links.new(a, x.inputs[1]); nt.links.new(t.outputs[0], x.inputs[2]); return x.outputs[0]
@mat
def art(nt, m):
    n = noise(nt, .8, 3, .5, dist=1.4); w = noise(nt, .5, 2, dist=.8); a = rgb(ST['accent'])
    return pbr(nt, mixc(nt, w.sm(.48, .52), mixc(nt, n.sm(.46, .54), rgb('#e5dccb'), rgb('#b9a88c')), mixc(nt, n.sm(.4, .43), a, rgb('#1c1b1a'))), .8, bump=noise(nt, 30, 4), bs=.002, wettable=False)
@mat
def lampshade(nt, m):
    a = pbr(nt, rgb('#e9dfcb'), .8, wettable=False); e = emit(nt, (1, .68, .38, 1), 3.2 * LIGHTS['accent']); s = node(nt, 'ShaderNodeAddShader'); nt.links.new(a, s.inputs[0]); nt.links.new(e, s.inputs[1]); return s.outputs[0]
@mat
def globe(nt, m): return emit(nt, (1, .76, .50, 1), 5 * LIGHTS['accent'] + .5)
@mat
def cove(nt, m): return emit(nt, (1, .70, .42, 1), 9 * LIGHTS['accent'])
@mat
def spot(nt, m): return emit(nt, (1, .80, .58, 1), 26 * LIGHTS['accent'] + .3)

# ---------- soft furniture ----------
CUSH = [20]
def cushion(m, mat, x, y, z, w, d, h, e=.32, ez=.55, tilt=0, rot=0, n=None):
    n = n or CUSH[0]
    """Superellipsoid pillow, centred in plan, sitting on z."""
    T = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Translation((0, 0, h / 2))
    f = lambda v, p: math.copysign(abs(v) ** p, v); V = []
    for i in range(n // 2 + 1):
        a = -math.pi / 2 + math.pi * i / (n // 2)
        for j in range(n * 2):
            b = 2 * math.pi * j / (n * 2); V.append(tuple(T @ Vector((w / 2 * f(math.cos(a), ez) * f(math.cos(b), e), d / 2 * f(math.cos(a), ez) * f(math.sin(b), e), h / 2 * f(math.sin(a), ez + .25)))))
    k = n * 2
    for i in range(n // 2):
        for j in range(k): m.face(mat, [V[i * k + j], V[i * k + (j + 1) % k], V[(i + 1) * k + (j + 1) % k], V[(i + 1) * k + j]])

def sofa(s, h, x, y, rot, w=3.2, d=1.05, chaise=0, fab='f_sofa'):
    with s.push(x, y, 0, rot), h.push(x, y, 0, rot):
        h.box('s_cab', -w / 2 + .06, w / 2 - .06, -d / 2 + .08, d / 2 - .06, .05, .13)
        n = max(2, round((w - .4) / 1.05)); sw = (w - .36) / n
        cushion(s, fab, 0, .02, .10, w, d - .04, .22, .12, .35)
        for i in range(n): xx = -w / 2 + .18 + sw * (i + .5); cushion(s, fab, xx, -.10, .29, sw * .99, d - .26, .20, .22, .4); cushion(s, fab, xx, d / 2 - .26, .44, sw * .97, .24, .46, .24, .5, tilt=-.2)
        for sx in (-1, 1): cushion(s, fab, sx * (w / 2 - .11), 0, .10, .24, d, .50, .2, .35)
        cushion(s, fab, 0, d / 2 - .09, .10, w, .20, .62, .16, .35)
        if chaise: cushion(s, fab, chaise * (w / 2 - .55), -d / 2 - .42, .10, 1.05, 1.0, .22, .14, .35); cushion(s, fab, chaise * (w / 2 - .55), -d / 2 - .45, .29, 1.02, 1.05, .19, .22, .4)
        cushion(s, 'f_accent', -w / 2 + .5, .12, .50, .50, .20, .46, .5, .75, tilt=-.35, rot=.25); cushion(s, 'f_sofa2', w / 2 - .5, .12, .50, .52, .20, .46, .5, .75, tilt=-.35, rot=-.2)

def chair(s, h, x, y, rot, fab='f_sofa2'):
    with s.push(x, y, 0, rot), h.push(x, y, 0, rot):
        cushion(s, fab, 0, 0, .42, .50, .50, .10, .35, .5)
        for i in range(7):   # wrapped back
            a = math.pi * (.12 + .76 * i / 6); cushion(s, fab, .25 * math.cos(a), .02 + .23 * math.sin(a), .46, .17, .075, .36, .4, .4, rot=a - math.pi / 2)
        for sx in (-.2, .2):
            for sy in (-.18, .2): h.cyl('brass', sx, sy, .012, 0, .43, 8)

def stool(s, h, x, y, rot=0):
    with s.push(x, y, 0, rot), h.push(x, y, 0, rot):
        cushion(s, 'f_sofa2', 0, 0, .64, .42, .40, .09, .4, .5); cushion(s, 'f_sofa2', 0, .17, .72, .42, .07, .20, .4, .4)
        for sx in (-.17, .17):
            for sy in (-.15, .15): h.box('frame', sx - .01, sx + .01, sy - .01, sy + .01, 0, .65)
        h.box('brass', -.17, .17, -.16, -.14, .22, .24)

def drapes(m, x0, x1, y, z1=CH - .02, amp=.055, per=.16, axis='x'):
    n = int(abs(x1 - x0) / .02); P = [(x0 + (x1 - x0) * i / n, y + amp * math.sin(2 * math.pi * i * (x1 - x0) / n / per) * (.8 + .2 * math.sin(i * .11))) for i in range(n + 1)]
    if axis == 'y': P = [(b, a) for a, b in P]
    for i in range(n): m.face('drape', [(*P[i], .015), (*P[i + 1], .015), (*P[i + 1], z1), (*P[i], z1)])

def books(h, r, x0, x1, y0, z, dp=.2, along='x'):
    x = x0
    while x < x1:
        w = r.uniform(.018, .05); hh = r.uniform(.19, .29); c = r.choice(['linen', 'f_accent', 'wall', 'blackmatte', 's_cab', 'f_sofa2'])
        if x + w > x1: break
        (h.box(c, x, x + w - .002, y0, y0 + dp * r.uniform(.8, 1), z, z + hh) if along == 'x' else h.box(c, y0, y0 + dp * r.uniform(.8, 1), x, x + w - .002, z, z + hh)); x += w

def vase(s, mat, x, y, z, h, r0, seed=0):
    rr = random.Random(seed); pr = [r0 * (.55 + .45 * math.sin(math.pi * (i / 14) ** .8 * .92 + .12)) for i in range(15)]; n = 24
    for i in range(14):
        for j in range(n):
            a, b = 2 * math.pi * j / n, 2 * math.pi * (j + 1) / n; p = lambda q, t: (x + pr[q] * math.cos(t), y + pr[q] * math.sin(t), z + h * q / 14); s.face(mat, [p(i, a), p(i, b), p(i + 1, b), p(i + 1, a)])

_imp = {}
def glb(name, x, y, z=0, rot=0, s=1.):
    """Khronos sample furniture (see CREDITS)."""
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{KHR}/{name}/glTF-Binary/{name}.glb'); new = [o for o in bpy.data.objects if o not in before]
    e = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(e)
    for o in new:
        if o.type in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o); continue
        if o.parent is None: o.parent = e
    o = OFF[-1]; e.location = o @ Vector((x, y, z)); e.rotation_euler[2] = rot + o.to_euler().z; e.scale = (s, s, s); return e
OFF = [Matrix.Identity(4)]

# ---------- the apartment ----------
WALLS = [  # x0, x1, y0, y1  full-height partitions
    (13.9, 14.1, 0, 6.6), (13.9, 23.2, 6.6, 6.8), (19.9, 20.05, 0, 6.6), (6.4, 6.55, 7.8, 12), (0, 5.2, 7.75, 7.9), (12.9, 13.05, 9.2, 12), (15.4, 15.55, 8.2, 12), (15.4, 23.2, 8.1, 8.25), (18, 18.12, 8.2, 12),
    (0, 23.2, 11.85, 12.05), (23.1, 23.3, 0, 12)]
DOORS = [('x', 14.6, 15.5, 6.7), ('x', 21.2, 22.0, 6.7), ('y', 9.4, 10.3, 0)]

def shell(h, cut=None, ceiling=True):
    H = cut or CH
    h.box('s_floor', 3, 23.2, 0, 3, -.12, 0); h.box('s_floor', 0, 23.2, 3, 12, -.12, 0); h.box('travertine', -.6, 3, -.6, 3, -.14, -.02)
    for i, (a, b, c, d) in enumerate(WALLS):
        if i == 1:    # doorway into the main bedroom + bathroom
            for q0, q1 in ((13.9, 14.55), (15.55, 23.2)): h.box('wall', q0, q1, c, d, 0, H)
            if H > 2.5: h.box('wall', 14.55, 15.55, c, d, 2.5, H)
        elif i == 2:
            h.box('wall', a, b, c, 4.6, 0, H); h.box('wall', a, b, 5.7, d, 0, H)
            if H > 2.5: h.box('wall', a, b, 4.6, 5.7, 2.5, H)
        else: h.box('wall', a, b, c, d, 0, H)
    if ceiling:
        h.box('ceil', 3, 23.2, 0, 3, CH, CH + .2); h.box('ceil', 0, 23.2, 3, 12, CH, CH + .2)
        # dropped raft with a lit edge over the living area
        h.box('ceil', 4.0, 13.2, 1.5, 7.0, CH - .16, CH - .10); h.box('cove', 4.12, 13.08, 1.62, 6.88, CH - .095, CH - .085)
        for x in np.arange(4.8, 13, 1.9):
            for y in (2.1, 6.4): h.box('blackmatte', x - .045, x + .045, y - .045, y + .045, CH - .165, CH - .158); h.box('spot', x - .025, x + .025, y - .025, y + .025, CH - .168, CH - .164)
        for x, y in ((15.2, 1), (17, 1), (18.8, 1), (15.2, 5.8), (18.8, 5.8), (21.5, 1.2), (21.5, 4), (1.3, 8.6), (3.4, 8.6), (5.2, 8.6), (8, 9.3), (10, 9.3), (12, 9.3), (14.2, 9.6), (14.2, 7.5), (17, 7.5), (20, 7.5)):
            h.box('blackmatte', x - .05, x + .05, y - .05, y + .05, CH - .006, CH - .001); h.box('spot', x - .028, x + .028, y - .028, y + .028, CH - .009, CH - .006)

def glazing(h, H=CH, drape=None, frames=True):
    def run(ax, a, b, c):
        n = max(1, round((b - a) / 3))
        if ax == 'x': h.face('glassclear', [(a, c, 0), (b, c, 0), (b, c, H), (a, c, H)])
        else: h.face('glassclear', [(c, b, 0), (c, a, 0), (c, a, H), (c, b, H)])
        for i in range(n + 1):
            q = a + (b - a) * i / n
            if ax == 'x': h.box('frame', q - .03, q + .03, c - .06, c + .06, 0, H)
            else: h.box('frame', c - .06, c + .06, q - .03, q + .03, 0, H)
        for z0, z1 in ((0, .05), (H - .06, H)):
            if ax == 'x': h.box('frame', a, b, c - .05, c + .05, z0, z1)
            else: h.box('frame', c - .05, c + .05, a, b, z0, z1)
    run('x', 3, 23.2, 0.05); run('y', 3, 12, 0.05); run('x', 0, 3, 3); run('y', 0, 3, 3)
    for x0, x1 in ((3.0, 23.2),):   # stone piers seen from inside
        for x in (3, 9, 15, 21):
            h.box('limestone', x - .35, x + .35, -1.0, -.05, -.4, CH + .4)
    h.box('rail', -.55, 3, -.56, -.54, 0, 1.05); h.box('rail', -.56, -.54, -.55, 3, 0, 1.05)
    if drape is not None:
        for x0, x1 in ((3.15, 4.0), (8.6, 9.5), (13.1, 13.85), (14.2, 14.9), (19.1, 19.85)): drapes(drape, x0, x1, .30)
        for y0, y1 in ((3.2, 4.0), (6.9, 7.7), (8.0, 8.6), (11.2, 11.8)): drapes(drape, y0, y1, .30, axis='y')

def living(s, h, r, opt):
    # feature wall between living and hall side (x = 13.9), media bench + niche
    h.box('s_feature', 13.82, 13.9, .5, 6.6, 0, CH); h.box('s_cab', 13.35, 13.82, 1.2, 6.2, .22, .52); h.box('cove', 13.80, 13.815, 1.2, 6.2, .19, .20)
    h.box('blackmatte', 13.78, 13.825, 2.6, 4.9, .95, 2.24)
    vase(s, 's_stone', 13.6, 1.7, .52, .42, .14, 1); vase(s, 'f_sofa2', 13.6, 2.05, .52, .24, .11, 2)
    h.box('f_rug', 7.6, 12.6, 1.5, 5.9, 0, .018)
    sofa(s, h, 9.9, 5.75, 0, 3.9, 1.1, chaise=-1)
    sofa(s, h, 7.7, 2.6, math.pi / 2, 2.3, 1.0, fab='f_sofa2') if opt.get('two') else (chair_lounge(s, h, 7.7, 2.2, -2.2), chair_lounge(s, h, 7.5, 3.9, -1.6))
    for (x, y, rr, z, mt) in ((10.3, 3.6, .58, .34, 's_stone'), (11.15, 3.0, .38, .44, 's_cab')):
        s.cyl(mt, x, y, rr, z - .05, z, 48); s.cyl(mt, x, y, rr * .55, 0, z - .05, 40)
    h.box('linen', 10.15, 10.45, 3.5, 3.72, .34, .365); h.box('f_accent', 10.17, 10.42, 3.51, 3.70, .365, .385); vase(s, 'f_accent', 10.55, 3.85, .34, .2, .08, 3)
    # dining, by the west window
    s.prism('s_stone', [(3.4 + 1.55 * math.copysign(abs(math.cos(t)) ** .7, math.cos(t)), 5.55 + .58 * math.copysign(abs(math.sin(t)) ** .7, math.sin(t))) for t in [i * math.pi / 32 for i in range(64)]], .71, .75)
    for x in (2.6, 4.2): s.cyl('s_cab', x, 5.55, .22, 0, .71, 32)
    for x in (2.35, 3.1, 3.8, 4.5): chair(s, h, x, 6.42, 0); chair(s, h, x, 4.68, math.pi)
    vase(s, 's_stone', 3.3, 5.6, .75, .28, .1, 4)
    h.box('brass', 2.1, 4.7, 5.54, 5.56, 2.02, 2.05); h.box('spot', 2.15, 4.65, 5.543, 5.557, 2.012, 2.02); [h.cyl('blackmatte', x, 5.55, .004, 2.05, CH, 6) for x in (2.4, 4.4)]
    # library wall behind the sofa line, opening to the kitchen beyond
    h.box('s_cab', 5.2, 6.5, 7.7, 7.95, 0, CH)
    for i, z in enumerate((.5, .95, 1.4, 1.85, 2.3)): pass
    h.box('art', .55, 2.6, 7.71, 7.745, .95, 2.45); h.box('blackmatte', .53, 2.62, 7.735, 7.75, .93, 2.47)
    # floor lamp
    h.cyl('brass', 12.5, 6.05, .14, 0, .02, 24); h.cyl('brass', 12.5, 6.05, .009, 0, 1.62, 8); s.cyl('lampshade', 12.5, 6.05, .17, 1.45, 1.75, 32)

def chair_lounge(s, h, x, y, rot, fab='f_sofa2'):
    with s.push(x, y, 0, rot), h.push(x, y, 0, rot):
        cushion(s, fab, 0, -.02, .16, .82, .80, .26, .45, .45)
        for i in range(9): a = math.pi * (-.08 + 1.16 * i / 8); cushion(s, fab, .36 * math.cos(a), .02 + .34 * math.sin(a), .16, .24, .17, .56, .5, .4, rot=a - math.pi / 2)
        h.cyl('brass', 0, 0, .28, 0, .03, 32); h.cyl('brass', 0, 0, .04, 0, .2, 16)

def kitchen(s, h, r):
    h.box('s_cab', 6.6, 12.85, 11.25, 11.84, 0, .9); h.box('s_stone', 6.58, 12.87, 11.2, 11.84, .9, .94); h.box('s_stone', 6.6, 12.85, 11.80, 11.845, .94, 1.6)
    for x in np.arange(6.6, 12.8, .9): h.box('blackmatte', x - .003, x + .003, 11.24, 11.26, .1, .9)
    h.box('s_cab', 6.6, 8.1, 11.2, 11.84, .94, CH); h.box('s_cab', 11.3, 12.85, 11.2, 11.84, .94, CH); h.box('s_cab', 8.1, 11.3, 11.5, 11.84, 1.62, CH); h.box('cove', 8.15, 11.25, 11.56, 11.58, 1.605, 1.615)
    for x in (7.35, 12.07): h.box('blackmatte', x - .003, x + .003, 11.19, 11.21, .94, CH)
    h.box('blackmatte', 11.45, 12.05, 11.19, 11.205, 1.1, 1.7); h.box('blackmatte', 11.45, 12.05, 11.19, 11.205, 1.75, 2.15)
    h.box('s_stone', 7.4, 11.2, 8.9, 9.95, .88, .93); h.box('s_stone', 7.4, 7.46, 8.9, 9.95, 0, .88); h.box('s_stone', 11.14, 11.2, 8.9, 9.95, 0, .88); h.box('s_cab', 7.46, 11.14, 9.2, 9.93, .06, .88)
    h.box('blackmatte', 9.9, 10.75, 9.35, 9.85, .93, .935); h.box('blackmatte', 8.0, 8.7, 9.45, 9.85, .931, .934); h.cyl('brass', 8.35, 9.90, .015, .93, 1.28, 12); h.box('brass', 8.335, 8.365, 9.66, 9.91, 1.26, 1.285)
    for x in (8.0, 8.9, 9.8, 10.7): stool(s, h, x, 8.62, math.pi)
    for x in (8.4, 9.3, 10.2): h.cyl('blackmatte', x, 9.35, .004, 2.12, CH, 6); s.cyl('brass', x, 9.35, .055, 1.98, 2.14, 24); h.cyl('spot', x, 9.35, .04, 1.975, 1.98, 16)
    vase(s, 's_cab', 7.8, 9.3, .93, .10, .16, 5); vase(s, 'linen', 10.9, 11.5, .94, .3, .09, 6)
    # entry console
    h.box('s_cab', 13.1, 15.35, 11.5, 11.84, .3, .42); h.cyl('mirror', 14.2, 0, 0, 0, 0, 3) if False else None

def bedroom(s, h, r):
    h.box('s_feature', 14.1, 19.9, 6.52, 6.6, 0, CH) if False else None
    h.box('s_cab', 14.1, 14.16, .6, 6.6, 0, CH)
    h.box('f_rug', 15.0, 19.2, 1.7, 5.2, 0, .018)
    # bed: head against the east partition, looking at the view
    with s.push(18.3, 3.35, 0, -math.pi / 2), h.push(18.3, 3.35, 0, -math.pi / 2):
        h.box('s_cab', -1.05, 1.05, -1.15, 1.1, .08, .26); cushion(s, 'linen', 0, 0, .24, 2.0, 2.15, .28, .10, .3)
        cushion(s, 'linen', 0, -.35, .40, 2.16, 1.62, .16, .12, .4); cushion(s, 'f_accent', 0, -.78, .50, 2.18, .62, .07, .10, .4)
        for x in (-.5, .5): cushion(s, 'linen', x, .78, .50, .78, .46, .20, .45, .7, tilt=-.55); cushion(s, 'f_sofa', x, .60, .52, .70, .40, .18, .45, .7, tilt=-.65)
        cushion(s, 'f_sofa2', 0, .42, .52, .60, .30, .16, .5, .7, tilt=-.7)
        for i in range(8): cushion(s, 'f_sofa', -1.75 + i * .5, 1.36, .12, .50, .14, 1.15, .22, .28)
        for x in (-1.55, 1.55):
            h.box('s_cab', x - .28, x + .28, .82, 1.24, .22, .46); h.box('s_stone', x - .29, x + .29, .81, 1.25, .46, .48)
            h.cyl('brass', x, 1.03, .07, .48, .5, 24); h.cyl('brass', x, 1.03, .008, .48, .78, 8); s.cyl('lampshade', x, 1.03, .13, .74, .96, 28)
    h.box('art', 19.86, 19.90, 2.4, 4.3, 1.5, 2.6) if False else None
    chair_lounge(s, h, 15.3, 1.5, -.7 + math.pi); h.cyl('s_stone', 16.1, 1.1, .22, .42, .45, 32); h.cyl('brass', 16.1, 1.1, .015, 0, .42, 10); h.cyl('brass', 16.1, 1.1, .15, 0, .015, 24)
    # wardrobe wall
    for i in range(6): h.box('s_cab', 15.7 + i * .7, 15.7 + i * .7 + .694, 6.02, 6.58, .05, CH - .05)

def bath(s, h, r):
    h.box('s_stone', 20.05, 23.1, 6.5, 6.6, 0, CH); h.box('s_stone', 23.02, 23.1, 0.1, 6.5, 0, CH); h.box('s_stone', 20.05, 23.05, .1, 6.5, .001, .008)
    # tub by the glass
    n = 48; O = lambda a, b: [(21.6 + a * math.copysign(abs(math.cos(t)) ** .8, math.cos(t)), 1.35 + b * math.copysign(abs(math.sin(t)) ** .8, math.sin(t))) for t in [i * 2 * math.pi / n for i in range(n)]]
    L = [(O(.72, .34), 0), (O(.80, .38), .2), (O(.90, .43), .56), (O(.92, .45), .60), (O(.86, .39), .60), (O(.78, .34), .42), (O(.62, .24), .14)]
    for (p, z0), (q, z1) in zip(L[:-1], L[1:]):
        for i in range(n): j = (i + 1) % n; s.face('white_i', [(*p[i], z0), (*p[j], z0), (*q[j], z1), (*q[i], z1)])
    s.face('white_i', [(*p, .14) for p in L[-1][0]]); s.prism('water', O(.80, .355), .40, .44, side=False, bot=False)
    h.cyl('brass', 22.75, 1.35, .018, 0, .95, 12); h.box('brass', 22.45, 22.77, 1.335, 1.365, .93, .955)
    # vanity
    h.box('s_cab', 20.1, 20.62, 2.6, 4.4, .38, .80); h.box('s_stone', 20.08, 20.66, 2.55, 4.45, .80, .85); h.box('mirror', 20.06, 20.075, 2.65, 4.35, 1.1, 2.4); h.box('cove', 20.055, 20.065, 2.6, 4.4, 1.05, 2.45)
    for y in (3.05, 3.95): s.cyl('white_i', 20.38, y, .20, .85, .97, 32); h.cyl('brass', 20.16, y, .012, .85, 1.1, 10); h.box('brass', 20.16, 20.34, y - .01, y + .01, 1.08, 1.10)
    # shower
    h.box('glassclear', 21.4, 21.41, 4.4, 6.5, 0, 2.4); h.box('brass', 22.0, 22.02, 5.3, 5.32, 2.2, CH); s.cyl('brass', 22.01, 5.31, .15, 2.18, 2.2, 32)
    h.box('timber', 22.5, 22.95, 2.6, 3.6, .40, .45); h.box('timber', 22.52, 22.93, 2.64, 2.7, 0, .4); h.box('timber', 22.52, 22.93, 3.5, 3.56, 0, .4); h.box('linen', 22.55, 22.9, 2.75, 3.1, .45, .56)

def study(s, h, r):
    h.box('f_rug', 1.2, 4.9, 8.6, 11.0, 0, .018); sofa(s, h, 5.2, 9.9, -math.pi / 2, 2.2, .95, fab='f_sofa2')
    h.box('s_cab', .9, 2.7, 9.1, 9.85, .70, .75); [h.box('frame', x, x + .03, y, y + .03, 0, .7) for x in (.95, 2.62) for y in (9.15, 9.77)]; chair(s, h, 1.8, 10.3, 0, 'f_sofa')
    h.box('blackmatte', 1.3, 2.0, 9.25, 9.27, .85, 1.25); h.box('blackmatte', 1.6, 1.7, 9.25, 9.4, .75, .9)
    # bookcase on the north wall
    h.box('s_cab', .4, 6.3, 11.45, 11.84, 0, .06)
    for x in np.arange(.4, 6.4, 1.18): h.box('s_cab', x, x + .035, 11.48, 11.84, 0, CH)
    for z in (.45, .88, 1.31, 1.74, 2.17, 2.6):
        h.box('s_cab', .4, 6.3, 11.48, 11.84, z, z + .03); h.box('cove', .45, 6.25, 11.82, 11.83, z - .02, z - .012)
        for k in range(5):
            if r.random() < .75: x = .47 + k * 1.18; books(h, r, x, x + r.uniform(.3, 1.0), 11.58, z + .03)
            elif r.random() < .6: vase(s, r.choice(['s_stone', 'f_accent', 'linen']), .95 + k * 1.18, 11.66, z + .03, r.uniform(.16, .3), .09, k)

def loggia(s, h, r):
    lounger(h, 1.4, 1.5, -.02, -.8); h.box('basalt', .1, .7, 2.3, 2.9, -.02, .5)

def apartment(style='signature', seed=3, at=(0, 0, 0, 0), ceiling=True, cut=None, drape=True, opt=None, models=True, plants=True):
    ST.clear(); ST.update(STYLES[style]); r = random.Random(seed); h, s, d = Mesh('hard'), Mesh('soft'), Mesh('drape')
    for m in (h, s, d): m.push(*at)
    OFF[:] = [h.st[-1].copy()]
    shell(h, cut, ceiling); glazing(h, cut or CH, d if drape else None); o = opt or {}
    living(s, h, r, o); kitchen(s, h, r); bedroom(s, h, r); bath(s, h, r); study(s, h, r); loggia(s, h, r)
    obs = h.build(bevel=.004) + s.build(smooth=True) + d.build(smooth=True)
    if models:
        glb('DiffuseTransmissionPlant', 12.9, .75, 0, .4, 1.); glb('GlassVaseFlowers', 9.0, 9.2, .93, 0, 1.)
    if plants:
        t = tree_mesh('oak2', 'leafolive', 2.35, 7, 3, .5)
        for x, y, q in ((5.0, .95, .9), (.75, 7.1, .82)):
            p = OFF[0] @ Vector((x, y, .42)); put(t, p.x, p.y, p.z, q, rng=r); k = Mesh('pot'); k.push(*at); k.cyl('basalt', x, y, .24, 0, .44, 32); k.cyl('gravel', x, y, .22, .40, .445, 24); k.build(smooth=False)
    return obs

def night_lights(at=(0, 0, 0, 0), k=1.):
    """Pools under the downlights: small area lamps, cheap to sample."""
    T = Matrix.Translation(at[:3]) @ Matrix.Rotation(at[3], 4, 'Z')
    for x, y, e in ((6.7, 2.1, 16), (10.4, 2.1, 16), (12.4, 6.3, 14), (8.4, 6.3, 14), (3.4, 5.5, 26), (9.3, 9.3, 34), (9.7, 11.0, 18), (17, 3.4, 20), (15.2, 5.6, 10), (21.6, 1.6, 14), (20.9, 3.5, 16), (2.6, 9.6, 18), (14.2, 9.4, 14), (17, 7.5, 10), (1.6, 7.2, 12)):
        p = T @ Vector((x, y, CH - .19)); area(p, (p.x, p.y, p.z - 1), .5, .5, e * k, (1, .74, .48))

if __name__ == '__main__':
    reset(); LIGHTS.update(accent=.25, room=0, wet=0); apartment('signature'); sky(24, 200, .12)
    g = Mesh('g'); g.box('white', -3000, 3000, -3000, 3000, -160, -159); g.build()
    V = [('i1', (13.2, 6.9, 1.45), (4, .6, 1.25), 18, 0), ('i2', (4.6, 7.2, 1.45), (13.5, 2.2, 1.2), 19, 0), ('i3', (6.9, 7.6, 1.5), (10.6, 11.9, 1.3), 19, 0), ('i4', (14.5, 5.9, 1.4), (19.6, 1.2, 1.05), 18, 0), ('i5', (20.5, 5.4, 1.45), (22.1, .4, 1.0), 19, 0), ('i6', (.8, 8.3, 1.5), (5.6, 11.8, 1.3), 19, 0)]
    for n, a, b, l, _ in V: cam(a, b, l, upright=True); render(n, 800, 450, 32, bounces=8)
