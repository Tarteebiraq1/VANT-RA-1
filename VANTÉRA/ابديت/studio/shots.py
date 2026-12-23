"""Shot list for every image on the site. python3 shots.py <proof|final> <group ...>"""
import sys, random, math, os
import kit
from kit import *
import p1, p2, p3, p4, p6, interior as I

MODE = sys.argv[1]; WANT = sys.argv[2:]
PROOF = MODE == 'proof'
def go(name, w=1600, h=900, spp=10, **k):
    if ONLY and name not in ONLY: return
    if PROOF: render('proof_' + name, int(w * .3), int(h * .3), 10, **k)
    elif os.path.exists(f'{OUT}/{name}.exr') and not ONLY: print('skip', name)
    else: render(name, w, h, spp, **k)
ONLY = set(os.environ.get('ONLY', '').split(',')) - {''}
def lamps_off(off=True):
    for o in bpy.data.objects:
        if o.type == 'LIGHT' and o.name.startswith('a'): o.hide_render = off

# ---- lighting presets for city towers: sky + sun + light levels ----
def cond(k, az=0):
    sun_az = 215 + az
    if k == 'morning': relight(room=.10, city=.02, street=0, accent=.1, wet=0); sky(17, 330, .115, dust=1.1); lamps_off()
    if k == 'golden': relight(room=.30, city=.06, street=.05, accent=.35, wet=0); sky(7.5, 128, .17, dust=1.5); lamps_off()
    if k == 'sunset': relight(room=.95, city=.7, street=.5, accent=.8, wet=0); gradient_sky([(0, (1.0, .42, .16)), (.05, (.78, .36, .20)), (.16, (.34, .23, .24)), (.42, (.10, .115, .17)), (1, (.035, .05, .095))], 1., glow=(62, (1.5, .55, .16), 11), clouds=.6, ccol=(.72, .30, .17, 1)); lamps_off(False)
    if k == 'dusk': relight(room=1.4, city=1.2, street=.95, accent=1., wet=0); gradient_sky(p1.DUSK, 1., glow=(60, (.55, .24, .09), 9), clouds=.45, ccol=(.11, .070, .055, 1)); lamps_off(False)
    if k == 'night': relight(room=1.4, city=1.3, street=1.0, accent=1., wet=0); gradient_sky([(0, (.075, .052, .040)), (.06, (.040, .033, .032)), (.22, (.012, .014, .019)), (1, (.004, .005, .009))], 1.); lamps_off(False)
    if k == 'rain': relight(room=1.0, city=.7, street=.7, accent=.8, wet=1); gradient_sky([(0, (.26, .27, .28)), (.2, (.20, .21, .225)), (1, (.10, .11, .125))], 1., clouds=.7, ccol=(.13, .14, .15, 1)); lamps_off(False)
    if k == 'cloudy': relight(room=.22, city=.05, street=0, accent=.2, wet=0); gradient_sky([(0, (.80, .80, .80)), (.25, (.66, .69, .73)), (1, (.46, .51, .58))], 1., clouds=.75, ccol=(.98, .97, .95, 1), cscale=1.2); lamps_off()

def g1():
    p1.scene('dusk'); p1.uplights(.7)
    # hero: lit, dark, and the "who switches on when" map
    cond('dusk')
    for sfx, a, b, l, w, h in (('', (-165, -238, 78), (-70, 0, 142), 24.2, 2240, 1260), ('_m', (-168, -246, 84), (-2, 0, 124), 27, 1080, 1920)):
        cam(a, b, l, upright=True, shift=(0, 0)); go('g_hero' + sfx, w, h, 28)
    relight(room=0, city=0, street=0, accent=0); lamps_off()
    for sfx, a, b, l, w, h in (('', (-165, -238, 78), (-70, 0, 142), 24.2, 2240, 1260), ('_m', (-168, -246, 84), (-2, 0, 124), 27, 1080, 1920)):
        cam(a, b, l, upright=True, shift=(0, 0)); go('g_hero_off' + sfx, w, h, 16)
    cond('dusk')
    cam((-560, -420, 420), (20, 10, 60), 38); go('g_aerial')
    cam((-24, -59, 1.6), (-5, -8, 27), 22, upright=True); go('g_plaza', 1280, 1600)
    z = p1.Z0 + 41 * 3.6
    cam((-40, -46, z + 1), (-10.5, -13.5, z + 2.5), 34, upright=True); go('g_detail', 1280, 1600)
    cam((-120, -150, 96), (-4, -4, 20), 40); go('g_podium')
def g1t():
    """Switch-on map: every room and window gets its own moment, stone follows the height of the light."""
    p1.scene('dusk')
    def tm(nt, m):
        x, y, z = pos(nt); cv = node(nt, 'ShaderNodeCombineXYZ')
        for i, (a, d) in enumerate(((x, 3.0), (y, 3.0), (z, 3.6))): nt.links.new(((a + (.05 if i < 2 else -.6)) / d).floor().s, cv.inputs[i])
        wn = node(nt, 'ShaderNodeTexWhiteNoise', noise_dimensions='3D'); nt.links.new(cv.outputs[0], wn.inputs['Vector'])
        v = (z / 245.) * .55 + X(wn.outputs[0]) * .32 + .08; return emit_v(nt, v)
    def ts(nt, m): x, y, z = pos(nt); return emit_v(nt, (z / 245.) * .55 + .22)
    def emit_v(nt, v): e = node(nt, 'ShaderNodeEmission'); nt.links.new(v.s, e.inputs[1]); return e.outputs[0]
    for k in list(MATS):
        if k not in ('glass', 'rail', 'darkglass'): MATS[k] = tm if k in ('room', 'curtain', 'city') else ts
    relight(); gradient_sky([(0, (.5, .5, .5)), (1, (.5, .5, .5))], 1.)
    for sfx, a, b, l, w, h in (('', (-165, -238, 78), (-70, 0, 142), 24.2, 2240, 1260), ('_m', (-168, -246, 84), (-2, 0, 124), 27, 1080, 1920)):
        cam(a, b, l, upright=True); go('g_hero_time' + sfx, w, h, 16, bounces=0)
def g1b():
    p1.scene('dusk'); p1.uplights(.5)
    for k in ('morning', 'golden', 'sunset', 'night', 'rain', 'cloudy'):
        cond(k); cam((-172, -238, 52), (6, 0, 121), 19.4, upright=True); go('c_' + k)
    cond('golden'); cam((-88, -96, 246), (-2, -4, 216), 38); go('g_crown')

def g2():
    p2.scene('day'); H = ((-70, -120, 24), (4, 0, 13), 30)
    p2.SKIES['day'](); cam(*H, upright=True); go('a_hero', 1920, 1080)
    cam((-150, -210, 150), (6, -4, 0), 36); go('a_aerial')
    cam((-31, -16.6, p2.LAND + 2.0), (24, -29, p2.LAND + 1.5), 24, upright=True); go('a_pool')
    relight(room=.55, accent=.6); p2.SKIES['golden'](); cam(*H, upright=True); go('a_golden')
    cam((-14, -37, 9.5), (10, 2, 14), 28, upright=True); go('a_front', 1280, 1600)
    relight(room=.9, accent=.8, wet=1); gradient_sky([(0, (.30, .32, .34)), (.2, (.24, .26, .28)), (1, (.13, .15, .17))], 1., clouds=.7, ccol=(.15, .16, .18, 1)); cam(*H, upright=True); go('a_rain')
    relight(room=1.4, accent=1., wet=0); p2.SKIES['dusk'](); cam(*H, upright=True); go('a_night')

def g3():
    p3.scene('dawn'); H = ((-150, -215, 235), (34, 0, 172), 32)
    p3.SKIES['dawn'](); sun_lamp(8, 62, 3.2, (1, .62, .36), 1.5); cam(*H, upright=True); go('h_hero', 1920, 1080)
    cam((-48, -58, 214), (0, -3, 204), 32, upright=True); go('h_detail', 1280, 1600)
    cam((-190, -150, 430), (4, 2, 168), 34); go('h_aerial')
    relight(room=.03, accent=.05, city=0, street=0); p3.SKIES['day'](); cam((-30, -47, 1.8), (3, 0, 74), 20); go('h_base', 1280, 1600)
    cam(*H, upright=True); go('h_day')
    relight(room=1.4, city=.9, street=.9, accent=1.); p3.SKIES['night'](); cam(*H, upright=True); go('h_night')
    relight(room=.8, city=.5, street=.5, accent=.7, wet=1); gradient_sky([(0, (.34, .35, .36)), (.2, (.28, .29, .31)), (1, (.15, .16, .18))], 1., clouds=.7, ccol=(.18, .19, .21, 1)); cam(*H, upright=True); go('h_rain')

def g4():
    p4.scene('day'); H = ((-190, -330, 190), (4, -4, 0), 34)
    p4.SKIES['day'](); cam(*H); go('v_hero', 1920, 1080)
    cam((0, 0, 640), (0, .01, 0), 36); go('v_plan')
    cam((-30, 70, 12), (12, 128, 9), 26, upright=True); go('v_bars')
    relight(room=.5, accent=.5); p4.SKIES['golden'](); cam((27, -31, 1.6), (-8, 30, 6.5), 22, upright=True); go('v_lake'); cam(*H); go('v_golden')
    relight(room=1.3, accent=1.); p4.SKIES['dusk'](); cam((-47, -110, 1.9), (-56, -140, 4.3), 25, upright=True); go('v_villa'); cam(*H); go('v_night')
    relight(room=.7, accent=.6, wet=1); gradient_sky([(0, (.36, .38, .38)), (.2, (.29, .31, .32)), (1, (.16, .18, .19))], 1., clouds=.7, ccol=(.20, .21, .22, 1)); cam(*H); go('v_rain')

def g6():
    p6.scene('rain'); RS = lambda: gradient_sky([(0, (.052, .044, .040)), (.12, (.034, .032, .033)), (.5, (.016, .017, .020)), (1, (.010, .011, .014))], 1.)
    H = ((-52, -98, 1.9), (13, 0, 62), 19)
    RS(); cam(*H, upright=True); go('n_hero', 1920, 1080)
    cam((-24, -44, 1.6), (0, 0, 88), 16); go('n_up', 1280, 1600)
    cam((-16, -36, 1.7), (1, -8, 6), 26, upright=True); go('n_entry')
    relight(city=.8, street=.9); cam((-210, -260, 190), (10, 0, 70), 36); go('n_aerial'); relight(city=1.3, street=1.3)
    a = p6.P(0, .36, 1.35, 0); cam((a.x - 4, a.y - 25, a.z - 4), (a.x + 5.5, a.y, a.z + 1), 34, upright=True); go('n_detail', 1280, 1600)
    relight(wet=0); cond('night'); cam(*H, upright=True); go('n_night')
    cond('cloudy'); cam(*H, upright=True); go('n_day')

# ---- interiors: the residence model placed in each project's own surroundings ----
def interior(style, at, env, shots, night=0, acc=1., **k):
    reset(); LIGHTS.update(room=0, city=0, street=0, accent=acc, wet=0)
    env(at); I.apartment(style, at=at, **k)
    if night: I.night_lights(at, night)
    T = Matrix.Translation(at[:3]) @ Matrix.Rotation(at[3], 4, 'Z')
    for n, a, b, l, *w in shots: cam(T @ Vector(a), T @ Vector(b), l, upright=True); go(n, *(w or (1600, 900)), 15, bounces=8)
def env_city(lo, hm=130, seed=11):
    def f(at):
        LIGHTS.update(city=lo, street=lo * .8); g = Mesh('g'); g.box('road', -60000, 60000, -60000, 60000, -1.2, -.42, skip='b'); g.build(); city_blocks(random.Random(seed), 90, 2600, hm, block=(92, 72), street=20, hfn=lambda x, y, d: .12 + 1.1 * math.exp(-((d - 900) / 620) ** 2), low=10).build()
    return f
LV = ((4.6, 7.2, 1.45), (13.5, 2.2, 1.25), 19); LW = ((11.7, 7.45, 1.42), (5.0, .9, 1.12), 18)
def i1():
    def e(at): env_city(1.2)(at); gradient_sky(p1.DUSK, 1., glow=(-60, (.55, .24, .09), 7), clouds=.4, ccol=(.11, .07, .055, 1))
    interior('grand', (-18, -18, p1.Z0 + 41 * 3.6, 0), e, [('g_living', *LW), ('g_study', (.9, 8.3, 1.5), (5.4, 11.7, 1.35), 19)], night=1.)
def i2():
    def e(at): p2.LAMP[0] = .7; r = random.Random(2); t = Mesh('t'); H = p2.terrain(t); t.build(); sky(30, 205, .11, dust=.7)
    interior('azure', (-10, -14, p2.LAND + 7.5, 0), e, [('a_living', *LW), ('a_bed', (14.5, 5.9, 1.4), (19.6, 1.2, 1.05), 18)], acc=.15, opt=dict(two=1))
def i3():
    def e(at): env_city(.2, 150, 8)(at); p3.SKIES['dawn'](); sun_lamp(11, 250, 3.0, (1, .66, .42), 1.2)
    interior('horizon', (-12, -12, 190, 0), e, [('h_living', *LV), ('h_bath', (22.5, 4.3, 1.5), (21.3, .3, 1.0), 19)], acc=.45, night=.35)
def i4():
    def e(at):
        r = random.Random(33); m = Mesh('v'); 
        for x, y, a, kd in p4.VILLAS[:4]:
            with m.push(x, y, 0, math.atan2(-y, -x) - math.pi / 2): p4.villa(m, r, kd)
        m.build(); g = Mesh('g'); H = p4.ground(g, r); g.build(); p4.plants(r, H, .8); sky(28, 195, .12, dust=.8)
    interior('verde', (-12, 62, 4.2, 0), e, [('v_living', *LW), ('v_kitchen', (6.9, 7.6, 1.5), (10.6, 11.9, 1.3), 19)], acc=.4, night=.35, opt=dict(two=1))
def i5():
    def e(at): env_city(0, 120)(at); sky(24, 218, .115)
    A = (-18, -18, 160, 0)
    interior('signature', A, e, [('s_day', *LW, 1920, 1080), ('s_living', *LV), ('s_kitchen', (6.8, 7.9, 1.45), (11.2, 10.8, 1.2), 20), ('s_bed', (14.5, 5.9, 1.4), (19.6, 1.2, 1.05), 18), ('s_bath', (22.5, 4.3, 1.5), (21.3, .3, 1.0), 19),
        ('s_sofa', (6.3, 3.2, 1.15), (10.5, 4.6, .62), 38, 1280, 1600), ('s_stone', (11.6, 7.7, 1.45), (9.2, 9.8, .95), 40, 1280, 1600)], acc=.4, night=.35)
def i5b():
    A = (-18, -18, 160, 0)
    def e(at): env_city(1.3, 120)(at); gradient_sky([(0, (.075, .052, .040)), (.06, (.040, .033, .032)), (.22, (.012, .014, .019)), (1, (.004, .005, .009))], 1.)
    interior('signature', A, e, [('s_night', *LW, 1920, 1080), ('s_bednight', (14.5, 5.9, 1.4), (19.6, 1.2, 1.05), 18)], night=1.)
    ONLYL = [('s_rain', *LW, 1920, 1080)]
    for o in list(bpy.data.objects):
        if o.type == 'LIGHT': o.data.energy *= .45
    relight(clear=(), city=.35, street=.4, accent=.5); gradient_sky([(0, (.50, .52, .54)), (.2, (.42, .44, .47)), (1, (.24, .26, .29))], 1., clouds=.7, ccol=(.26, .28, .30, 1))
    T = Matrix.Translation(A[:3])
    for n, a, b, l, w, h in ONLYL: cam(T @ Vector(a), T @ Vector(b), l, upright=True); go(n, w, h, 15, bounces=8)
def i6():
    def e(at): env_city(1.1, 130, 18)(at); gradient_sky([(0, (.052, .044, .040)), (.12, (.034, .032, .033)), (.5, (.016, .017, .020)), (1, (.010, .011, .014))], 1.)
    interior('noir', (-15, -14, 96, 0), e, [('n_living', *LW), ('n_bath', (22.5, 4.3, 1.5), (21.3, .3, 1.0), 19)], night=1.15)

# ---- cutaways on paper: orthographic camera, near clip = the section plane ----
def paper(az=0):
    w = bpy.context.scene.world; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); b = nt.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (.95, .93, .89, 1); b.inputs[1].default_value = .75; o = nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(b.outputs[0], o.inputs[0])
    sun_lamp(48, 235 + az, 2.2, (1, .95, .88), 4)
def ortho(yaw, cx, cz, scale, cut, d=400):
    """Camera looks along +y rotated by yaw; everything nearer than `cut` (signed distance from origin) is sliced away."""
    a = math.radians(yaw); dirv = Vector((math.sin(a), math.cos(a), 0)); right = Vector((math.cos(a), -math.sin(a), 0))
    p = right * cx - dirv * d + Vector((0, 0, cz)); c = cam(p, p + dirv * 10, 50); c.data.type = 'ORTHO'; c.data.ortho_scale = scale; c.data.clip_start = d + cut
def sections():
    kit.SECTION = True
    def soil(m, w, z=-14): m.box('blackmatte', -w, w, -w, w, z, -1.3)
    reset(); LIGHTS.update(room=.42, city=0, street=0, accent=.35, wet=0); m = Mesh('t'); p1.tower(m); p1.plaza(m, random.Random(1)); soil(m, 62); m.build(); p1.trees(random.Random(1)); paper(); ortho(0, 0, 122, 285, -11.9); go('g_section', 1200, 1600, 24)
    reset(); r = random.Random(21); p2.LAMP[0] = .75; m = Mesh('t'); [m.push(0, 0, 0, 0), p2.house(m, r, 50, 6), m.pop()]; m.prism('travertine', rrect(58, 34, 3, 6), p2.LAND - .4, p2.LAND + .48, bot=False); m.box('blackmatte', -60, 60, -16, 60, -3, p2.LAND); m.box('sea', -60, 60, -80, -26, -2.4, -.2, (.5, 0, 0, 1)); m.box('blackmatte', -60, 60, -80, -16, -3, -2.4); m.box('blackmatte', -60, 60, -26.2, -15.9, -3, -.88); m.box('white', -26, 22, -26.4, -16.6, -.9, p2.LAND + .46); m.box('pool', -25.6, 21.6, -26.25, -17, 4.4, p2.LAND + .53); m.box('travertine', -34, 34, -16.6, -12, -.9, p2.LAND + .5); m.build(); paper(90); ortho(90, 6, 12.6, 72, .5); go('a_section', 1600, 1000, 24)
    reset(); m = Mesh('t'); p3.tower(m); p3.ground(m, random.Random(1)); m.cyl('blackmatte', 0, 0, 60, -14, -1.3, 64); m.build(); paper(); ortho(18, 0, 128, 300, .2); go('h_section', 1200, 1600, 24)
    reset(); r = random.Random(3); m = Mesh('t'); p4.villa(m, r, 0); m.box('grass', -40, 40, -40, 40, -.6, -.02); m.box('blackmatte', -40, 40, -40, 40, -3, -.6); m.build()
    for x, y, s in ((-10, 24, .8), (12, 27, 1.), (0, -22, .9), (-22, -4, .8), (22, 3, .9)): put(tree_mesh('oak', 'leaf', 9, 5, 1), x, y, 0, s, 1.)
    paper(90); ortho(90, -1, 4.6, 46, -1.5); go('v_section', 1600, 900, 24)
    reset(); m = Mesh('t'); p6.tower(m, lit=.6); p6.ground(m, random.Random(1)); soil(m, 60); m.build(); paper(); ortho(0, 0, 86, 205, -.4); go('n_section', 1200, 1600, 24)
    kit.SECTION = False
def doll():
    reset(); LIGHTS.update(accent=.5, room=0, wet=0); I.apartment('signature', ceiling=False)
    m = Mesh('cap')
    for a, b, c, d in I.WALLS: m.box('blackmatte', a, b, c, d, CHH, CHH + .02)
    m.build(); w = bpy.context.scene.world; paper(-20)
    cam((-2.5, -17.5, 27), (11.2, 5.2, 0), 44); go('s_doll', 1600, 1100, 32, bounces=8)
    cam((11.6, 6, 48), (11.6, 6.001, 0), 66); go('s_top', 1600, 900, 32, bounces=8)
def dollnight():
    reset(); LIGHTS.update(accent=1., room=0, wet=0); I.apartment('grand', ceiling=False); I.night_lights(k=1.1)
    m = Mesh('cap')
    for a, b, c, d in I.WALLS: m.box('blackmatte', a, b, c, d, I.CH, I.CH + .02)
    m.build(); gradient_sky([(0, (.010, .0105, .010)), (1, (.012, .013, .014))], 1.)
    cam((-2.5, -17.5, 27), (11.2, 5.2, 0), 40); go('g_doll', 1600, 900, 15, bounces=8)
def inkpass():
    """One sample, double size: only the position pass matters."""
    p1.scene('dusk'); cond('morning'); cam((-172, -238, 52), (6, 0, 121), 19.4, upright=True); s = bpy.context.scene; render('c_inkpass', 3200, 1800, 1, bounces=0, transp=1)
CHH = I.CH
if __name__ == '__main__':
    for g in WANT: print('== ', g, flush=True); globals()[g]()
