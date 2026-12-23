"""VANTÉRA studio kit: mesh accumulator, materials, skies, trees, cameras, render + grade."""
import bpy, json, math, os, random, time
import numpy as np
from mathutils import Vector, Matrix

ROOT = '/home/claude/work'
TREES = ROOT + '/trees'
OUT = ROOT + '/out'


# ---------- scene ----------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.world = bpy.data.worlds.new('w')
    s.unit_settings.system = 'METRIC'
    _mats.clear()
    _tree_cache.clear()
    return s


# ---------- mesh accumulator ----------
class Mesh:
    """Collects quads/ngons per material, with colour + uv, then builds one object per material."""

    def __init__(self, name='m'):
        self.name, self.d, self.st = name, {}, [Matrix.Identity(4)]

    def push(self, x=0, y=0, z=0, rot=0):
        self.st.append(self.st[-1] @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z'))
        return self

    def pop(self):
        self.st.pop()

    def __enter__(self): return self
    def __exit__(self, *a): self.pop()

    def face(self, mat, pts, col=(0, 0, 0, 0), uv=None):
        d = self.d.setdefault(mat, ([], [], [], []))
        n = len(d[0])
        m = self.st[-1]
        d[0].extend([tuple(m @ Vector(p)) for p in pts])
        d[1].append(tuple(range(n, n + len(pts))))
        d[2].extend(col if isinstance(col, list) else [col] * len(pts))
        d[3].extend(uv or ([(0, 0), (1, 0), (1, 1), (0, 1)] if len(pts) == 4 else [(0, 0)] * len(pts)))

    def box(self, mat, x0, x1, y0, y1, z0, z1, col=(0, 0, 0, 0), skip=''):
        if x1 < x0: x0, x1 = x1, x0
        if y1 < y0: y0, y1 = y1, y0
        a = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        for k, q in (('b', (3, 2, 1, 0)), ('t', (4, 5, 6, 7)), ('s', (0, 1, 5, 4)), ('e', (1, 2, 6, 5)), ('n', (2, 3, 7, 6)), ('w', (3, 0, 4, 7))):
            if k not in skip:
                self.face(mat, [a[i] for i in q], col)

    def prism(self, mat, poly, z0, z1, col=(0, 0, 0, 0), top=True, bot=True, side=True):
        n = len(poly)
        zt = z1 if callable(z1) else (lambda x, y: z1)
        if side:
            for i in range(n):
                a, b = poly[i], poly[(i + 1) % n]
                self.face(mat, [(*a, z0), (*b, z0), (*b, zt(*b)), (*a, zt(*a))], col)
        if top: self.face(mat, [(*p, zt(*p)) for p in poly], col)
        if bot: self.face(mat, [(*p, z0) for p in reversed(poly)], col)

    def ring(self, mat, outer, inner, z0, z1, col=(0, 0, 0, 0)):
        """Extruded band between two same-length outlines."""
        n = len(outer)
        for i in range(n):
            j = (i + 1) % n
            o0, o1, i0, i1 = outer[i], outer[j], inner[i], inner[j]
            self.face(mat, [(*o0, z0), (*o1, z0), (*o1, z1), (*o0, z1)], col)
            self.face(mat, [(*i1, z0), (*i0, z0), (*i0, z1), (*i1, z1)], col)
            self.face(mat, [(*o0, z1), (*o1, z1), (*i1, z1), (*i0, z1)], col)
            self.face(mat, [(*i0, z0), (*i1, z0), (*o1, z0), (*o0, z0)], col)

    def cyl(self, mat, x, y, r, z0, z1, n=16, col=(0, 0, 0, 0)):
        self.prism(mat, [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n)) for i in range(n)], z0, z1, col)

    def build(self, bevel=0, only=None, smooth=False):
        obs = []
        for mat, (v, f, c, uv) in self.d.items():
            if only and mat not in only: continue
            me = bpy.data.meshes.new(f'{self.name}_{mat}')
            me.from_pydata(v, [], f)
            ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
            ca.data.foreach_set('color', np.array(c, dtype=np.float32).ravel())
            ul = me.uv_layers.new(name='UVMap')
            ul.data.foreach_set('uv', np.array(uv, dtype=np.float32).ravel())
            me.materials.append(M(mat))
            me.validate(); me.update()
            if smooth:
                import bmesh
                bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bm.to_mesh(me); bm.free()
                me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(42))
            ob = bpy.data.objects.new(me.name, me)
            bpy.context.collection.objects.link(ob)
            if bevel:
                weld = ob.modifiers.new('w', 'WELD'); weld.merge_threshold = .0005
                b = ob.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
            obs.append(ob)
        return obs


# ---------- shader expressions ----------
class X:
    """Tiny operator wrapper so shader maths reads like maths."""
    nt = None

    def __init__(self, s): self.s = s

    @staticmethod
    def math(op, *a, clamp=False):
        n = X.nt.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in enumerate(a):
            if isinstance(v, X): X.nt.links.new(v.s, n.inputs[i])
            else: n.inputs[i].default_value = v
        return X(n.outputs[0])

    def __add__(s, o): return X.math('ADD', s, o)
    __radd__ = __add__
    def __sub__(s, o): return X.math('SUBTRACT', s, o)
    def __rsub__(s, o): return X.math('SUBTRACT', o, s)
    def __mul__(s, o): return X.math('MULTIPLY', s, o)
    __rmul__ = __mul__
    def __truediv__(s, o): return X.math('DIVIDE', s, o)
    def __pow__(s, o): return X.math('POWER', s, o)
    def __gt__(s, o): return X.math('GREATER_THAN', s, o)
    def __lt__(s, o): return X.math('LESS_THAN', s, o)
    def frac(s): return X.math('FRACT', s)
    def floor(s): return X.math('FLOOR', s)
    def abs(s): return X.math('ABSOLUTE', s)
    def sat(s): return X.math('ADD', s, 0., clamp=True)
    def sm(s, a, b):
        n = X.nt.nodes.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'
        X.nt.links.new(s.s, n.inputs['Value']); n.inputs['From Min'].default_value = a; n.inputs['From Max'].default_value = b
        return X(n.outputs['Result'])


def _link(nt, src, dst):
    if isinstance(src, X): nt.links.new(src.s, dst)
    elif hasattr(src, 'is_output'): nt.links.new(src, dst)
    else: dst.default_value = src


def node(nt, t, **kw):
    n = nt.nodes.new(t)
    for k, v in kw.items():
        if k.startswith('i_'): _link(nt, v, n.inputs[k[2:].replace('_', ' ')])
        else: setattr(n, k, v)
    return n


def mixc(nt, f, a, b, mode='MIX'):
    n = nt.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode
    _link(nt, f, n.inputs[0]); _link(nt, a, n.inputs[6]); _link(nt, b, n.inputs[7])
    return n.outputs[2]


def noise(nt, scale, detail=4, rough=.55, vec=None, dist=0, stretch=None):
    if vec is None: vec = node(nt, 'ShaderNodeNewGeometry').outputs['Position']
    if stretch:
        mp = node(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; nt.links.new(vec, mp.inputs[0]); vec = mp.outputs[0]
    n = node(nt, 'ShaderNodeTexNoise', i_Scale=scale, i_Detail=detail, i_Roughness=rough, i_Distortion=dist)
    nt.links.new(vec, n.inputs['Vector'])
    return X(n.outputs[0])


def rgb(h, a=1.):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (a,)


# ---------- materials ----------
LIGHTS = {'room': 1.0, 'city': 1.0, 'street': 1.0, 'accent': 1.0, 'wet': 0.0}
_mats, MATS = {}, {}


def mat(fn): MATS[fn.__name__] = fn; return fn


def M(name):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); X.nt = nt
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    sh = MATS[name](nt, m)
    nt.links.new(sh, out.inputs[0])
    if SECTION and name not in ('room', 'curtain', 'glass', 'darkglass', 'rail', 'glassclear', 'drape', 'pool', 'water', 'sea'):
        g = nt.nodes.new('ShaderNodeNewGeometry'); mx = nt.nodes.new('ShaderNodeMixShader'); lp = nt.nodes.new('ShaderNodeLightPath')
        nt.links.new((X(g.outputs['Backfacing']) * X(lp.outputs['Is Camera Ray'])).s, mx.inputs[0]); nt.links.new(sh, mx.inputs[1]); nt.links.new(emit(nt, (.0065, .0075, .007, 1), 1), mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    m['key'] = name
    _mats[name] = m
    return m


SECTION = False


def relight(clear=('sun',), **k):
    """Change light levels / wetness without rebuilding geometry."""
    LIGHTS.update(k)
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT' and o.name.split('.')[0] in clear: bpy.data.objects.remove(o)
    old = dict(_mats); _mats.clear()
    for me in bpy.data.meshes:
        for i, mt in enumerate(me.materials):
            if mt and 'key' in mt: me.materials[i] = M(mt['key'])
    for o in old.values(): bpy.data.materials.remove(o)


def pbr(nt, col, rough=.5, metal=0., bump=None, bs=.02, spec=.5, **kw):
    if LIGHTS['wet'] and kw.pop('wettable', True):
        w = LIGHTS['wet']
        if isinstance(col, tuple): col = tuple(c * (1 - .45 * w) for c in col[:3]) + (1,)
        else: col = mixc(nt, .45 * w, col, (0, 0, 0, 1))
        rough = rough * (1 - .7 * w) if not isinstance(rough, X) else rough * (1 - .7 * w)
    kw.pop('wettable', None)
    n = nt.nodes.new('ShaderNodeBsdfPrincipled')
    _link(nt, col, n.inputs['Base Color']); _link(nt, rough, n.inputs['Roughness']); _link(nt, metal, n.inputs['Metallic'])
    n.inputs['Specular IOR Level'].default_value = spec
    for k, v in kw.items(): _link(nt, v, n.inputs[k.replace('_', ' ')])
    if bump is not None:
        b = node(nt, 'ShaderNodeBump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = bs
        _link(nt, bump, b.inputs['Height']); nt.links.new(b.outputs[0], n.inputs['Normal'])
    return n.outputs[0]


def pos(nt):
    p = node(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(node(nt, 'ShaderNodeNewGeometry').outputs['Position'], p.inputs[0])
    return [X(o) for o in p.outputs]


def nrm(nt):
    p = node(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(node(nt, 'ShaderNodeNewGeometry').outputs['True Normal'], p.inputs[0])
    return [X(o) for o in p.outputs]


def stone_fn(c0, c1, rough=.62, jz=1.2, joint=.006):
    def f(nt, m):
        n = noise(nt, .35, 6, .6, stretch=(1, 1, .35)); fine = noise(nt, 9, 3)
        x, y, z = pos(nt)
        j = ((z / jz).frac() - .5).abs() > (.5 - joint / jz)
        col = mixc(nt, n.sm(.3, .72), c0, c1)
        col = mixc(nt, j * .55, col, (.02, .018, .015, 1))
        return pbr(nt, col, fine * .15 + (rough - .07), bump=fine * .25 - j * 1., bs=.008)
    return f


MATS['limestone'] = stone_fn(rgb('#c9bda8'), rgb('#a99b84'))
MATS['palestone'] = stone_fn(rgb('#e2dccf'), rgb('#cfc7b7'), jz=3.6)
MATS['travertine'] = stone_fn(rgb('#d9cbb2'), rgb('#bfae91'), rough=.5, jz=.9)
MATS['basalt'] = stone_fn(rgb('#26282a'), rgb('#17191a'), rough=.4, jz=1.8)
MATS['fieldstone'] = stone_fn(rgb('#9a8c78'), rgb('#6f6455'), rough=.8, jz=.3, joint=.02)


@mat
def white(nt, m):
    n = noise(nt, .6, 4); return pbr(nt, mixc(nt, n.sm(.3, .7), rgb('#efece5'), rgb('#e2ded5')), .55)

@mat
def plaster(nt, m):
    n = noise(nt, 1.5, 5); return pbr(nt, mixc(nt, n.sm(.3, .7), rgb('#e9e4d9'), rgb('#dfd9cc')), .8, bump=noise(nt, 30, 2) * .2, bs=.003)

@mat
def concrete(nt, m):
    n = noise(nt, .5, 7, .62); f = noise(nt, 14, 3)
    return pbr(nt, mixc(nt, n.sm(.3, .72), rgb('#a29c92'), rgb('#7f7a71')), f * .2 + .55, bump=f, bs=.004)

@mat
def slab(nt, m): return pbr(nt, rgb('#b8b0a2'), .7)

@mat
def bronze(nt, m):
    n = noise(nt, 2, 4); return pbr(nt, mixc(nt, n.sm(.3, .7), rgb('#6b5236'), rgb('#4c3a27')), n * .15 + .28, 1.)

@mat
def champagne(nt, m): return pbr(nt, rgb('#b89b6e'), .26, 1.)

@mat
def black(nt, m):
    n = noise(nt, 3, 3); return pbr(nt, rgb('#121314'), n * .12 + .24, .6)

@mat
def blackmatte(nt, m): return pbr(nt, rgb('#161718'), .55)

@mat
def frame(nt, m): return pbr(nt, rgb('#1f1c19'), .4, .7)

@mat
def timber(nt, m):
    x, y, z = pos(nt); nx, ny, nz = nrm(nt)
    g = noise(nt, 2.2, 6, .6, stretch=(1, 1, .12), dist=.6)
    s = ((x + y) / .14).frac(); jt = (s < .06)
    col = mixc(nt, g.sm(.25, .75), rgb('#8d6039'), rgb('#b98553'))
    return pbr(nt, mixc(nt, jt * .7, col, (.03, .02, .01, 1)), .5)

@mat
def soffit(nt, m):
    x, y, z = pos(nt)
    g = noise(nt, 2.2, 6, .6, stretch=(1, .1, 1), dist=.6); jt = (x / .16).frac() < .07
    col = mixc(nt, g.sm(.25, .75), rgb('#9a6b40'), rgb('#c1905e'))
    return pbr(nt, mixc(nt, jt * .7, col, (.03, .02, .01, 1)), .5)


def thin_glass(nt, tint, refl=1.0, rough=.015, ior=1.52, wav=.0):
    tr = node(nt, 'ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = tint
    gl = node(nt, 'ShaderNodeBsdfAnisotropic') if False else node(nt, 'ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = rough
    if wav:
        b = node(nt, 'ShaderNodeBump'); b.inputs['Distance'].default_value = wav
        nt.links.new(noise(nt, .8, 2).s, b.inputs['Height']); nt.links.new(b.outputs[0], gl.inputs['Normal'])
    fr = node(nt, 'ShaderNodeFresnel'); fr.inputs[0].default_value = ior
    lp = node(nt, 'ShaderNodeLightPath')
    f = (X(fr.outputs[0]) * 1.7 * refl).sat() * (1 - X(lp.outputs['Is Shadow Ray']))
    mx = node(nt, 'ShaderNodeMixShader'); nt.links.new(f.s, mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(gl.outputs[0], mx.inputs[2])
    return mx.outputs[0]

@mat
def glass(nt, m): return thin_glass(nt, (.80, .82, .80, 1), 1.25, ior=1.7, wav=.004)
@mat
def darkglass(nt, m): return thin_glass(nt, (.42, .44, .46, 1), 1.5, ior=1.9, wav=.004)
@mat
def rail(nt, m): return thin_glass(nt, (.93, .95, .94, 1), .8)


@mat
def room(nt, m):
    """Lit room surfaces: Col.rgb = lamp colour, uv.y = height; scalloped downlights near the top."""
    if SECTION:      # paper model: pale rooms, a few warm ones
        c = node(nt, 'ShaderNodeVertexColor', layer_name='Col'); p = node(nt, 'ShaderNodeSeparateColor'); nt.links.new(c.outputs[0], p.inputs[0])
        return emit(nt, mixc(nt, X(p.outputs[0]).sm(.05, 1.1), rgb('#dcd6ca'), rgb('#c4a878')), .62)
    c = node(nt, 'ShaderNodeVertexColor', layer_name='Col')
    uv = node(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(node(nt, 'ShaderNodeUVMap', uv_map='UVMap').outputs[0], uv.inputs[0])
    u, v = X(uv.outputs[0]), X(uv.outputs[1])
    s = ((u * 3).frac() - .5).abs() * 2
    scal = (v - s * s * .5).sm(.25, 1.05)
    e = scal * 1.5 + v * .35 + .22
    n = noise(nt, .7, 2)
    e = e * (n * .8 + .6)
    em = node(nt, 'ShaderNodeEmission'); nt.links.new(c.outputs[0], em.inputs[0]); nt.links.new((e * LIGHTS['room']).s, em.inputs[1])
    df = pbr(nt, rgb('#b5a893'), .8, wettable=False)
    a = node(nt, 'ShaderNodeAddShader'); nt.links.new(em.outputs[0], a.inputs[0]); nt.links.new(df, a.inputs[1])
    return a.outputs[0]

@mat
def curtain(nt, m):
    c = node(nt, 'ShaderNodeVertexColor', layer_name='Col')
    x, y, z = pos(nt)
    f = ((x + y) * 5.5).frac(); f = (f - .5).abs() * 2
    em = node(nt, 'ShaderNodeEmission'); nt.links.new(c.outputs[0], em.inputs[0]); nt.links.new(((f * .5 + .35) * LIGHTS['room'] * .55).s, em.inputs[1])
    a = node(nt, 'ShaderNodeAddShader'); nt.links.new(em.outputs[0], a.inputs[0]); nt.links.new(pbr(nt, rgb('#d8cfbf'), .9, wettable=False), a.inputs[1])
    return a.outputs[0]


def emit(nt, col, k):
    em = node(nt, 'ShaderNodeEmission'); _link(nt, col, em.inputs[0]); em.inputs[1].default_value = k
    return em.outputs[0]

@mat
def led(nt, m): return emit(nt, (1, .72, .42, 1), 14 * LIGHTS['accent'])
@mat
def ledcool(nt, m): return emit(nt, (1, .86, .68, 1), 20 * LIGHTS['accent'])
@mat
def downlight(nt, m): return emit(nt, (1, .74, .46, 1), 40 * LIGHTS['accent'])


# ---------- ground / nature ----------
@mat
def paving(nt, m):
    x, y, z = pos(nt)
    j = (((x / 1.2).frac() - .5).abs() > .494) + (((y / 1.2).frac() - .5).abs() > .494)
    n = noise(nt, .4, 6); wn = node(nt, 'ShaderNodeTexWhiteNoise', noise_dimensions='2D')
    cv = node(nt, 'ShaderNodeCombineXYZ'); nt.links.new((x / 1.2).floor().s, cv.inputs[0]); nt.links.new((y / 1.2).floor().s, cv.inputs[1]); nt.links.new(cv.outputs[0], wn.inputs['Vector'])
    col = mixc(nt, (n * .7 + X(wn.outputs[0]) * .3).sm(.2, .75), rgb('#8f887c'), rgb('#a9a294'))
    pud = noise(nt, .12, 4).sm(.42, .56)
    r = .5 - pud * .44 * LIGHTS['wet']
    return pbr(nt, mixc(nt, j.sat() * .6, col, (.03, .03, .03, 1)), r, bump=(1 - j.sat()) * (1 - pud * LIGHTS['wet']), bs=.004)

@mat
def asphalt(nt, m):
    pud = noise(nt, .09, 5).sm(.40, .58); f = noise(nt, 40, 2)
    return pbr(nt, rgb('#2b2b2c'), .75 - pud * .7 * LIGHTS['wet'], bump=f * (1 - pud * LIGHTS['wet']), bs=.006)

@mat
def grass(nt, m):
    a, b = noise(nt, .05, 5), noise(nt, 3.5, 4)
    col = mixc(nt, (a * .6 + b * .4).sm(.3, .7), rgb('#39431f'), rgb('#5d6733'))
    return pbr(nt, col, .9, bump=noise(nt, 12, 3), bs=.06, spec=.2)

@mat
def scrub(nt, m):
    a, b = noise(nt, .012, 7, .6), noise(nt, .35, 6, .65)
    col = mixc(nt, (a * .5 + b * .5).sm(.36, .62), rgb('#4d5030'), rgb('#8c8258'))
    return pbr(nt, col, .95, bump=b, bs=1.2, spec=.15)

@mat
def gravel(nt, m):
    b = noise(nt, 8, 5); return pbr(nt, mixc(nt, b.sm(.3, .7), rgb('#b7ab95'), rgb('#94886f')), .9, bump=b, bs=.02)

@mat
def sand(nt, m):
    b = noise(nt, .2, 6); return pbr(nt, mixc(nt, b.sm(.3, .7), rgb('#d9c9a6'), rgb('#c0ab84')), .95, bump=noise(nt, 1.5, 6), bs=.05)

@mat
def rock(nt, m):
    b = noise(nt, .25, 9, .65); return pbr(nt, mixc(nt, b.sm(.3, .7), rgb('#a08f77'), rgb('#5f5446')), .9, bump=noise(nt, .9, 9, .65), bs=.5)

@mat
def water(nt, m):
    n = noise(nt, .9, 3, stretch=(1, .6, 1)); return pbr(nt, rgb('#0d1518'), .03, bump=n, bs=.02 + .03 * LIGHTS['wet'], spec=.8, wettable=False)

@mat
def pool(nt, m):
    n = noise(nt, 1.1, 3); return pbr(nt, rgb('#2c8c93'), .03, bump=n, bs=.025, spec=.7, wettable=False,
                                      Emission_Color=(.10, .55, .60, 1), Emission_Strength=.35 * LIGHTS['accent'])

@mat
def sea(nt, m):
    if SECTION: return emit(nt, rgb('#3f6f78'), .8)
    n = noise(nt, .035, 9, .62, stretch=(1, .35, 1)); f = noise(nt, .5, 5, .6, stretch=(1, .5, 1))
    d = node(nt, 'ShaderNodeVertexColor', layer_name='Col')  # r = shore shallowness
    s = node(nt, 'ShaderNodeSeparateColor'); nt.links.new(d.outputs[0], s.inputs[0]); sh = X(s.outputs[0])
    foam = (noise(nt, .16, 8, .7) * .6 + sh * .55).sm(.70, .86)
    col = mixc(nt, sh.sm(.0, .8), rgb('#0e2f3c'), rgb('#3f9a9c'))
    col = mixc(nt, foam, col, rgb('#eef0ea'))
    return pbr(nt, col, foam * .6 + .06, bump=n * .7 + f * .12, bs=1.3, spec=.6, wettable=False)

@mat
def bark(nt, m):
    n = noise(nt, 6, 5); return pbr(nt, mixc(nt, n.sm(.3, .7), rgb('#5a4b3b'), rgb('#362c22')), .9)


def leaf_fn(a, b):
    def f(nt, m):
        r = node(nt, 'ShaderNodeObjectInfo'); g = node(nt, 'ShaderNodeVertexColor', layer_name='Col')
        s = node(nt, 'ShaderNodeSeparateColor'); nt.links.new(g.outputs[0], s.inputs[0])
        t = X(r.outputs['Random']) * .45 + X(s.outputs[0]) * .55
        c = mixc(nt, t.sat(), a, b)
        p = pbr(nt, c, .55, spec=.3)
        tl = node(nt, 'ShaderNodeBsdfTranslucent'); nt.links.new(mixc(nt, .5, c, (.35, .42, .06, 1)), tl.inputs[0])
        mx = node(nt, 'ShaderNodeMixShader'); mx.inputs[0].default_value = .32; nt.links.new(p, mx.inputs[1]); nt.links.new(tl.outputs[0], mx.inputs[2])
        return mx.outputs[0]
    return f


MATS['leaf'] = leaf_fn(rgb('#39471f'), rgb('#6d7a35'))
MATS['leafolive'] = leaf_fn(rgb('#5b6446'), rgb('#8a8f68'))
MATS['leafdark'] = leaf_fn(rgb('#25331c'), rgb('#46552a'))
MATS['palm'] = leaf_fn(rgb('#42572a'), rgb('#7b8a42'))

_tree_cache = {}


def tree_mesh(kind, leafmat='leaf', height=9., per=5, seed=1, keep=1.0, ls=1.):
    key = (kind, leafmat, height, per, seed, keep, ls)
    if key in _tree_cache: return _tree_cache[key]
    rng = np.random.default_rng(seed)
    d = json.load(open(f'{TREES}/{kind}.json'))
    bp = np.array(d['b']['p']).reshape(-1, 3)[:, [0, 2, 1]] * [1, -1, 1]
    lp = np.array(d['l']['p']).reshape(-1, 4, 3)[:, :, [0, 2, 1]] * [1, -1, 1]
    k = height / max(bp[:, 2].max(), lp[:, :, 2].max())
    bp, lp = bp * k, lp * k
    if keep < 1: lp = lp[rng.random(len(lp)) < keep]
    bi = np.array(d['b']['i']).reshape(-1, 3)
    cen, e1, e2 = lp.mean(1), (lp[:, 1] - lp[:, 0]) / 2, (lp[:, 3] - lp[:, 0]) / 2
    size = np.linalg.norm(e1, axis=1).mean()
    n = len(cen) * per
    c = np.repeat(cen, per, 0) + np.repeat(e1, per, 0) * rng.uniform(-1.1, 1.1, (n, 1)) + np.repeat(e2, per, 0) * rng.uniform(-1.1, 1.1, (n, 1)) + rng.normal(0, size * .25, (n, 3))
    a = rng.normal(size=(n, 3)); a /= np.linalg.norm(a, axis=1, keepdims=True)
    t = rng.normal(size=(n, 3)) + [0, 0, .6]; b = np.cross(a, t); b /= np.linalg.norm(b, axis=1, keepdims=True)
    L = size * ls * rng.uniform(.5, .85, (n, 1)); W = L * .52
    lv = np.stack([c - a * L, c + b * W, c + a * L, c - b * W], 1).reshape(-1, 3)
    v = np.concatenate([bp, lv]); nb = len(bp)
    f = [tuple(q) for q in bi] + [tuple(range(nb + 4 * i, nb + 4 * i + 4)) for i in range(n)]
    me = bpy.data.meshes.new('tree_' + kind); me.from_pydata(v, [], f)
    me.materials.append(M('bark')); me.materials.append(M(leafmat))
    me.polygons.foreach_set('material_index', np.r_[np.zeros(len(bi), int), np.ones(n, int)])
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    # brighter towards the crown edge: cheap ambient occlusion for foliage
    r = np.linalg.norm((c - [0, 0, height * .6]) / [height * .4, height * .4, height * .4], axis=1)
    sh = np.clip(r * .7 + rng.uniform(-.2, .2, n), 0, 1)
    col = np.zeros((len(v), 4), np.float32); col[nb:, 0] = np.repeat(sh, 4); col[:, 3] = 1
    ca.data.foreach_set('color', col.ravel())
    me['kind'], me['h'] = kind, height
    _tree_cache[key] = me
    return me


def palm_mesh(height=8., seed=1):
    key = ('palm', height, seed)
    if key in _tree_cache: return _tree_cache[key]
    r = random.Random(seed); v, f, mi, col = [], [], [], []
    lean = (r.uniform(-.5, .5), r.uniform(-.5, .5)); N = 10
    for i in range(N + 1):
        t = i / N; cx, cy = lean[0] * t * t * 1.4, lean[1] * t * t * 1.4; rad = .19 - .07 * t + (.06 if i == 0 else 0)
        for k in range(8): v.append((cx + rad * math.cos(k * math.pi / 4), cy + rad * math.sin(k * math.pi / 4), t * height)); col.append((.4, 0, 0, 1))
    for i in range(N):
        for k in range(8): f.append((i * 8 + k, i * 8 + (k + 1) % 8, (i + 1) * 8 + (k + 1) % 8, (i + 1) * 8 + k)); mi.append(0)
    top = Vector((lean[0] * 1.4, lean[1] * 1.4, height))
    for q in range(46):
        az = q * 2.399 + r.uniform(-.2, .2); el = 1.25 - 1.75 * (q / 46) ** .8; L = r.uniform(2.3, 3.0)
        d = Vector((math.cos(az), math.sin(az), 0)); p = top.copy(); up = el
        for s in range(13):
            t = s / 12; dirv = d * math.cos(up) + Vector((0, 0, math.sin(up))); p2 = p + dirv * L / 13; side = dirv.cross(Vector((0, 0, 1))).normalized()
            for sg in (-1, 1):
                ln = .62 * math.sin(math.pi * (.12 + .84 * t)) ** .7; base = p.lerp(p2, .5); tip = base + side * sg * ln * .92 + dirv * ln * .55 + Vector((0, 0, -.22 * ln)); w = dirv * .06
                n = len(v); v += [tuple(base - w), tuple(base + w), tuple(tip)]; f.append((n, n + 1, n + 2)); mi.append(1); col += [(.35 + .6 * t, 0, 0, 1)] * 3
            p = p2; up -= .16
    me = bpy.data.meshes.new('palm'); me.from_pydata(v, [], f); me.materials.append(M('bark')); me.materials.append(M('palm'))
    me.polygons.foreach_set('material_index', mi)
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.array(col, np.float32).ravel())
    me['kind'], me['h'] = 'palm', height
    _tree_cache[key] = me
    return me


LOG = dict(trees=[], city=[])


def put(me, x, y, z=0, s=1., rot=None, rng=random):
    ob = bpy.data.objects.new(me.name, me); ob.location = (x, y, z)
    ob.rotation_euler[2] = rng.uniform(0, 6.28) if rot is None else rot; ob.scale = (s, s, s * rng.uniform(.92, 1.1))
    if 'kind' in me: LOG['trees'].append((me['kind'], round(x, 1), round(y, 1), round(z, 1), round(s * me['h'], 1), round(ob.rotation_euler[2], 1)))
    bpy.context.collection.objects.link(ob); return ob


# ---------- city ----------
@mat
def city(nt, m):
    """Facade shader: window grid from world position, random lit cells, per-building tone in Col."""
    c = node(nt, 'ShaderNodeVertexColor', layer_name='Col'); s = node(nt, 'ShaderNodeSeparateColor'); nt.links.new(c.outputs[0], s.inputs[0])
    tone, rnd, kind = [X(o) for o in s.outputs[:3]]
    x, y, z = pos(nt); nx, ny, nz = nrm(nt)
    u = x * ny.abs() + y * nx.abs()
    wall = nz.abs() < .5
    bay, fl = kind * 2.2 + 1.7, 3.5
    cu, cz = u / bay, z / fl
    fu, fz = cu.frac(), cz.frac()
    win = (fu > .2 - kind * .12) * (fu < .8 + kind * .12) * (fz > .3) * (fz < .8) * wall
    cv = node(nt, 'ShaderNodeCombineXYZ'); nt.links.new((cu.floor() + rnd * 91 + nx * 7).s, cv.inputs[0]); nt.links.new((cz.floor() + ny * 3).s, cv.inputs[1])
    wn = node(nt, 'ShaderNodeTexWhiteNoise', noise_dimensions='2D'); nt.links.new(cv.outputs[0], wn.inputs['Vector'])
    cv2 = node(nt, 'ShaderNodeCombineXYZ'); nt.links.new((cz.floor() + rnd * 53).s, cv2.inputs[0])
    wf = node(nt, 'ShaderNodeTexWhiteNoise', noise_dimensions='2D'); nt.links.new(cv2.outputs[0], wf.inputs['Vector'])
    r = X(wn.outputs[0]); lit = (r * .75 + X(wf.outputs[0]) * .25) > (.62 + rnd * .22)
    w2 = node(nt, 'ShaderNodeSeparateColor'); nt.links.new(wn.outputs[1], w2.inputs[0])
    br = X(w2.outputs[0]); ct = X(w2.outputs[1])
    ec = mixc(nt, ct.sm(.55, .95), (1, .50, .20, 1), (1, .74, .48, 1))
    gl = kind > .55; cw = gl * wall * (fz > .06) * (fu > .04)                      # curtain-wall buildings
    roof = nz > .5; rn = noise(nt, .12, 5)
    base = mixc(nt, tone, rgb('#3b3a38'), rgb('#857d70')); base = mixc(nt, roof, base, mixc(nt, rn.sm(.3, .7), rgb('#4b4843'), rgb('#6d675d')))
    g = (win + cw * .85).sat()
    col = mixc(nt, g * .94, base, mixc(nt, tone, rgb('#12171a'), rgb('#27343a')))
    p = pbr(nt, col, .7 - g * .62, Emission_Color=ec, Emission_Strength=win * lit * (br * br * br * 1.5 + .10) * LIGHTS['city'])
    return p

@mat
def roofbox(nt, m): return pbr(nt, rgb('#5a564f'), .8)


@mat
def road(nt, m):
    """City streets: rows of lamps, traffic trails; block grid must match city_blocks()."""
    x, y, z = pos(nt); bx, by = STREET
    fx, fy = ((x / bx + .5).frac() - .5).abs() * bx, ((y / by + .5).frac() - .5).abs() * by   # distance from block centre
    ex, ey = bx / 2 - fx, by / 2 - fy                                                     # distance from street centre line
    def lamps(a, b):  # a = along, b = off centre
        d = ((((a / 24).frac() - .5) * 24) ** 2 + (b - 6.5) ** 2)
        return X.math('EXPONENT', d * -.05)
    v = lamps(y, ex) + lamps(x, ey)
    n = noise(nt, .08, 3, stretch=(1, .12, 1)).sm(.5, .75); n2 = noise(nt, .08, 3, stretch=(.12, 1, 1)).sm(.5, .75)
    tr = (ex < 3.2) * (ex > 1.6) * n + (ey < 3.2) * (ey > 1.6) * n2
    red = (x / bx + .5).frac() < .5
    e = v * .9 + .035; ec = mixc(nt, (tr * 1.).sat(), (1, .55, .24, 1), mixc(nt, red, (1, .75, .5, 1), (1, .16, .05, 1)))
    return pbr(nt, rgb('#262523'), .6 - .45 * LIGHTS['wet'], Emission_Color=ec, Emission_Strength=(e + tr * 1.3) * LIGHTS['street'])


STREET = (112, 92)


def city_blocks(rng, inner, outer, hmax=70, center=(0, 0), block=(84, 64), street=17, hfn=None, keep=lambda x, y: True, low=10):
    """Grid of blocks split into buildings. inner = radius kept clear."""
    m = Mesh('city')
    bx, by = block[0] + street, block[1] + street; global STREET; STREET = (bx, by)
    nx, ny = int(outer / bx) + 1, int(outer / by) + 1
    for i in range(-nx, nx + 1):
        for j in range(-ny, ny + 1):
            cx, cy = i * bx + center[0], j * by + center[1]
            r = math.hypot(cx - center[0], cy - center[1])
            if r > outer or r < inner or not keep(cx, cy): continue
            x = cx - block[0] / 2
            while x < cx + block[0] / 2 - 12:
                w = min(rng.uniform(16, 34), cx + block[0] / 2 - x)
                y = cy - block[1] / 2
                while y < cy + block[1] / 2 - 12:
                    d = min(rng.uniform(16, 32), cy + block[1] / 2 - y)
                    f = hfn(cx, cy, r) if hfn else max(.15, 1 - r / outer)
                    h = low + hmax * f * rng.random() ** 2.6 + rng.uniform(0, 9)
                    tone, rn, kd = rng.random(), rng.random(), rng.random()
                    c = (tone, rn, kd, 1); g = .6
                    h = round(h / 3.5) * 3.5 + .8
                    m.box('city', x + g, x + w - g, y + g, y + d - g, 0, h, c, skip='b'); LOG['city'].append((round(x + w / 2), round(y + d / 2), round(w - 1.2), round(d - 1.2), round(h), round(tone, 2), round(rn, 2), round(kd, 2)))
                    if h > 34 and rng.random() < .7:
                        q = rng.uniform(3, 6); h2 = h + round(rng.uniform(.12, .4) * h / 3.5) * 3.5
                        m.box('city', x + q, x + w - q, y + q, y + d - q, h, h2, c, skip='b'); h = h2
                    ww, dd = w * .3, d * .3
                    m.box('roofbox', x + w / 2 - ww / 2, x + w / 2 + ww / 2, y + d / 2 - dd / 2, y + d / 2 + dd / 2, h, h + rng.uniform(2, 4), skip='b')
                    y += d + (2 if rng.random() < .3 else 0)
                x += w
    return m


# ---------- skies ----------
def sky(elev, rot, strength=.12, sun=1., dust=1., alt=0, size=.545):
    w = bpy.context.scene.world; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear()
    t = nt.nodes.new('ShaderNodeTexSky'); t.sky_type = 'MULTIPLE_SCATTERING'
    t.sun_elevation = math.radians(elev); t.sun_rotation = math.radians(rot); t.sun_intensity = sun
    t.aerosol_density = dust; t.altitude = alt; t.sun_size = math.radians(size)
    X.nt = nt; tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); cb = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(tc.outputs['Generated'], sp.inputs[0])
    nt.links.new(sp.outputs[0], cb.inputs[0]); nt.links.new(sp.outputs[1], cb.inputs[1]); nt.links.new(X.math('MAXIMUM', X(sp.outputs[2]), .022).s, cb.inputs[2]); nt.links.new(cb.outputs[0], t.inputs[0])
    b = nt.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(t.outputs[0], b.inputs[0]); nt.links.new(b.outputs[0], o.inputs[0])


def gradient_sky(stops, strength=1., glow=None, clouds=0., ccol=(.5, .5, .5, 1), cscale=1.6):
    """stops: [(sin(elevation), rgb)], glow: (azimuth_deg, rgb, power). For blue hour, overcast and night."""
    w = bpy.context.scene.world; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); X.nt = nt
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sp.inputs[0])
    z = X(sp.outputs[2])
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'EASE'; e = r.color_ramp.elements
    while len(e) > 1: e.remove(e[0])
    for i, (p, c) in enumerate(stops):
        el = e[0] if i == 0 else e.new(p); el.position = p; el.color = (*c, 1)
    nt.links.new(z.sat().s, r.inputs[0]); col = r.outputs[0]
    if clouds:
        dv = nt.nodes.new('ShaderNodeVectorMath'); dv.operation = 'DIVIDE'; nt.links.new(tc.outputs['Generated'], dv.inputs[0])
        cb = nt.nodes.new('ShaderNodeCombineXYZ'); zz = z.sat() + .12
        for i in range(3): nt.links.new(zz.s, cb.inputs[i])
        nt.links.new(cb.outputs[0], dv.inputs[1])
        n = noise(nt, cscale, 9, .58, vec=dv.outputs[0], dist=.3)
        col = mixc(nt, n.sm(.42, .72) * clouds * z.sm(.0, .15), col, ccol)
    if glow:
        az, gc, pw = glow; a = math.radians(az)
        dot = X(sp.outputs[0]) * math.cos(a) + X(sp.outputs[1]) * math.sin(a)
        g = ((dot * .5 + .5) ** pw) * ((1 - z.sat()) ** 6)
        col = mixc(nt, g.sat(), col, (*gc, 1), 'ADD')
    b = nt.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value = strength; _link(nt, col, b.inputs[0])
    o = nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(b.outputs[0], o.inputs[0])


def sun_lamp(elev, az, strength, col=(1, .9, .78), size=.6):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = strength; l.color = col; l.angle = math.radians(size)
    o = bpy.data.objects.new('sun', l); bpy.context.collection.objects.link(o)
    e, a = math.radians(elev), math.radians(az)
    o.rotation_euler = Vector((-math.cos(e) * math.cos(a), -math.cos(e) * math.sin(a), -math.sin(e))).to_track_quat('-Z', 'Y').to_euler()


def area(loc, target, sx, sy, power, col=(1, .75, .5)):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.energy = power; l.color = col
    o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    bpy.context.collection.objects.link(o); return o


# ---------- camera ----------
def cam(loc, target, lens=35, upright=False, shift=(0, 0), fstop=None, focus=None):
    c = bpy.data.cameras.new('c'); c.lens = lens; c.clip_end = 90000; c.clip_start = .05
    o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o)
    loc, target = Vector(loc), Vector(target); d = target - loc
    if upright:  # architectural two-point perspective: level camera, shifted lens
        h = Vector((d.x, d.y, 0)); o.rotation_euler = h.to_track_quat('-Z', 'Y').to_euler()
        c.shift_y = (d.z / h.length) * lens / 36 + shift[1]; c.shift_x = shift[0]
    else:
        o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); c.shift_x, c.shift_y = shift
    o.location = loc
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = focus or d.length
    bpy.context.scene.camera = o
    return o


# ---------- render ----------
def render(name, w=1600, h=900, spp=48, thr=.04, bounces=6, transp=12, extra=None):
    s = bpy.context.scene; cy = s.cycles
    cy.samples = spp; cy.use_adaptive_sampling = True; cy.adaptive_threshold = thr; cy.adaptive_min_samples = 6
    cy.max_bounces = bounces; cy.diffuse_bounces = min(4, bounces); cy.glossy_bounces = 4; cy.transmission_bounces = 4; cy.transparent_max_bounces = transp
    cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 4; cy.sample_clamp_direct = 0
    cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    cy.use_light_tree = True; cy.blur_glossy = .5
    s.render.use_persistent_data = True
    vl = s.view_layers[0]; vl.use_pass_position = True; vl.use_pass_z = True
    r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    r.image_settings.media_type = 'MULTI_LAYER_IMAGE' if hasattr(r.image_settings, 'media_type') else r.image_settings.media_type
    r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'
    r.filepath = f'{OUT}/{name}.exr'
    t = time.time(); bpy.ops.render.render(write_still=True)
    json.dump({'cam': list(s.camera.location), **(extra or {})}, open(f'{OUT}/{name}.json', 'w'))
    print(f'[render] {name} {w}x{h} {time.time() - t:.0f}s', flush=True)


# ---------- shared building parts ----------
def core(m, x0, x1, y0, y1, z1, fh, mat='basalt'):
    """Lift and stair core: solid from outside, hollow with landings when the building is cut open."""
    if not SECTION: m.box(mat, x0, x1, y0, y1, 0, z1); return
    t = .45
    for a, b, c, d in ((x0, x1, y0, y0 + t), (x0, x1, y1 - t, y1), (x0, x0 + t, y0, y1), (x1 - t, x1, y0, y1), (x0, x1, (y0 + y1) / 2 + 1, (y0 + y1) / 2 + 1.3), ((x0 + x1) / 2 - .15, (x0 + x1) / 2 + .15, y0, y1)): m.box('white', a, b, c, d, 0, z1)
    z = fh
    while z < z1: m.box('white', x0, x1, y0, y1, z - .3, z); z += fh

def rrect(w, d, r=3., n=10, cx=0, cy=0):
    """Rounded rectangle outline, counter-clockwise from the south edge; long edges are subdivided."""
    p = []
    for (x, y, a0) in ((w / 2 - r, -d / 2 + r, -90), (w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); p.append((cx + x + r * math.cos(a), cy + y + r * math.sin(a)))
    out = []
    for i in range(len(p)):
        a, b = p[i], p[(i + 1) % len(p)]; k = max(1, int(math.dist(a, b) / 1.6))
        out += [(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k) for j in range(k)]
    return out

def inset(poly, d):
    """Offset inwards along vertex normals. Fine for the smooth outlines used here."""
    n, o = len(poly), []
    for i in range(n):
        a, b = Vector(poly[i - 1]), Vector(poly[(i + 1) % n]); t = (b - a).normalized(); o.append((poly[i][0] - t.y * d, poly[i][1] + t.x * d))
    return o

def storey(m, r, outer, z, fh, glass=2.4, depth=5., edge=.42, para=0., soffit='soffit', lamp=None, k=6, lod=0, skin='white', rail=True, mull=2):
    """One floor: slab band, terrace, glass line, lit rooms, soffit, balustrade."""
    n = len(outer); g = inset(outer, glass); b = inset(outer, glass + depth); c = inset(outer, .3); col = (0, 0, 0, 0); zt = z + fh - edge
    for i in range(n):
        j = (i + 1) % n; o0, o1, c0, c1, g0, g1, b0, b1 = outer[i], outer[j], c[i], c[j], g[i], g[j], b[i], b[j]
        m.face(skin, [(*o0, z - edge), (*o1, z - edge), (*o1, z + para), (*o0, z + para)])
        if para:
            m.face(skin, [(*o0, z + para), (*o1, z + para), (*c1, z + para), (*c0, z + para)]); m.face(skin, [(*c1, z), (*c0, z), (*c0, z + para), (*c1, z + para)])
        m.face('travertine', [(*o0, z + .001), (*o1, z + .001), (*b1, z + .001), (*b0, z + .001)])
        m.face(soffit, [(*b0, zt), (*b1, zt), (*o1, zt), (*o0, zt)])
        m.face('glass', [(*g0, z), (*g1, z), (*g1, zt), (*g0, zt)])
        if i % k == 0: col = lamp(r) if lamp else (0, 0, 0, 0)
        m.face('room', [(*b0, z), (*b1, z), (*b1, zt), (*b0, zt)], col, uv=[(i % k / k, 0), ((i % k + 1) / k, 0), ((i % k + 1) / k, 1), (i % k / k, 1)])
        if i % k == 0: m.face('room', [(*g0, z), (*b0, z), (*b0, zt), (*g0, zt)], col)
        if lod: continue
        if rail: m.face('rail', [(*c0, z + para), (*c1, z + para), (*c1, z + 1.08), (*c0, z + 1.08)])
        if i % mull == 0:
            a = math.atan2(g1[1] - g0[1], g1[0] - g0[0])
            with m.push(*g0, 0, a): m.box('frame', -.03, .03, -.05, .05, z, zt)
        if r.random() < .18:
            q0, q1 = inset(outer, glass + .3)[i], inset(outer, glass + .3)[j]
            m.face('curtain', [(*q0, z), (*q1, z), (*q1, zt), (*q0, zt)], tuple(v * .8 for v in col))

def scatter(meshes, pts, r, s=(.8, 1.15), z=0.):
    for p in pts: put(r.choice(meshes), p[0], p[1], p[2] if len(p) > 2 else z, r.uniform(*s), rng=r)

def lounger(m, x, y, z, rot=0):
    with m.push(x, y, z, rot):
        m.box('timber', -.34, .34, -1., .5, .22, .28); m.box('white', -.31, .31, -.98, .5, .28, .38)
        m.face('white', [(-.31, .5, .38), (.31, .5, .38), (.31, 1.02, .82), (-.31, 1.02, .82)]); m.face('timber', [(.31, .52, .3), (-.31, .52, .3), (-.31, 1.06, .78), (.31, 1.06, .78)])
        for sx in (-.3, .26):
            for sy in (-.95, .4): m.box('timber', sx, sx + .04, sy, sy + .04, 0, .22)

def parasol(m, x, y, z, s=1.5):
    m.box('timber', x - .03, x + .03, y - .03, y + .03, z, z + 2.55)
    q = [(x - s, y - s), (x + s, y - s), (x + s, y + s), (x - s, y + s)]
    for i in range(4): a, b = q[i], q[(i + 1) % 4]; m.face('white', [(*a, z + 2.25), (*b, z + 2.25), (x, y, z + 2.75)]); m.face('white', [(*a, z + 2.07), (*b, z + 2.07), (*b, z + 2.25), (*a, z + 2.25)])


def name_only_materials():
    """Before glTF export: swap shader trees for a flat, unique colour, so tools keep materials apart by name."""
    for i, m in enumerate(bpy.data.materials):
        nt = m.node_tree; nt.nodes.clear(); p = nt.nodes.new('ShaderNodeBsdfPrincipled'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(p.outputs[0], o.inputs[0])
        p.inputs['Base Color'].default_value = ((i * 7 % 50) / 50, (i * 13 % 50) / 50, .5, 1); m.name = m.get('key', m.name)
