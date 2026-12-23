"""Grade every shot. python3 finals.py [proof] [names...]  Writes PNG masters."""
import sys, os
from concurrent.futures import ThreadPoolExecutor
from grade import *
DUSK = dict(color=(.095, .060, .044), density=.0009, falloff=75, sky=0)
NIGHT = dict(color=(.050, .035, .026), density=.0010, falloff=75, sky=0)
LINEAR = lambda c, d, f=400: dict(color=c, density=d, falloff=f, sky=0)
G = {}
def add(names, **k):
    for n in names.split(): G[n] = k
add('g_hero g_hero_m', exposure=.75, fogs=[DUSK], bl=(.10, 1.), sat=.85)
add('g_hero_off g_hero_off_m', exposure=.75, fogs=[DUSK], bl=(.02, 1.), sat=.80)
add('g_aerial', exposure=.9, fogs=[dict(DUSK, density=.0007)], bl=(.09, 1.), sat=.85)
add('g_plaza g_detail g_podium', exposure=.7, fogs=[DUSK], bl=(.08, 1.), sat=.88)
add('c_morning', exposure=-.15, fogs=[LINEAR((.55, .60, .66), .0007, 120)], bl=(.03, 1.5), sat=.92)
add('c_golden', exposure=.35, fogs=[LINEAR((.62, .42, .27), .0008, 120)], bl=(.05, 1.3), sat=.92)
add('c_sunset', exposure=.35, fogs=[LINEAR((.34, .17, .11), .0010, 90)], bl=(.08, 1.), sat=.9)
add('c_night', exposure=1.15, fogs=[NIGHT], bl=(.11, .9), sat=.85)
add('c_rain', exposure=.75, fogs=[LINEAR((.22, .225, .235), .0032, 220)], bl=(.10, .7), sat=.8, rn=dict(k=.03))
add('c_cloudy', exposure=-.1, fogs=[LINEAR((.60, .62, .65), .0010, 160)], bl=(.02, 1.5), sat=.85)
add('g_crown', exposure=.35, fogs=[LINEAR((.62, .42, .27), .0008, 120)], bl=(.05, 1.3), sat=.92)
SEA = LINEAR((.62, .70, .80), .00035, 160)
add('a_hero a_aerial a_pool', exposure=-.25, fogs=[SEA], bl=(.03, 1.5), sat=.95)
add('a_golden a_front', exposure=.25, fogs=[LINEAR((.72, .50, .34), .0005, 140)], bl=(.05, 1.3), sat=.92)
add('a_night', exposure=.75, fogs=[LINEAR((.10, .075, .07), .0006, 140)], bl=(.09, 1.), sat=.9)
add('a_rain', exposure=.55, fogs=[LINEAR((.25, .265, .28), .0024, 160)], bl=(.07, .8), sat=.8, rn=dict(k=.03))
MIST = [LINEAR((.62, .50, .46), .0004), dict(color=(.80, .56, .42), density=.018, falloff=42, sky=0)]
add('h_hero h_detail h_aerial', exposure=.1, fogs=MIST, bl=(.05, 1.), sat=.85)
add('h_base h_day', exposure=-.3, fogs=[LINEAR((.60, .68, .78), .0010, 240)], bl=(.02, 1.5), sat=.9)
add('h_night', exposure=.95, fogs=[dict(color=(.20, .115, .075), density=.0016, falloff=150, sky=0)], bl=(.10, 1.), sat=.85)
add('h_rain', exposure=.5, fogs=[LINEAR((.27, .28, .295), .0028, 260)], bl=(.08, .8), sat=.8, rn=dict(k=.03))
add('v_hero v_plan v_bars', exposure=-.05, fogs=[LINEAR((.62, .68, .74), .0005, 120)], bl=(.03, 1.5), sat=.88)
add('v_golden v_lake', exposure=.35, fogs=[LINEAR((.72, .52, .34), .0007, 90)], bl=(.05, 1.3), sat=.88)
add('v_villa', exposure=1.45, fogs=[LINEAR((.09, .075, .07), .0009, 80)], bl=(.09, 1.), sat=.88)
add('v_night', exposure=1.95, fogs=[LINEAR((.06, .055, .06), .0006, 80)], bl=(.09, 1.), sat=.88)
add('v_rain', exposure=.6, fogs=[LINEAR((.24, .26, .27), .0011, 120)], bl=(.06, .8), sat=.8, rn=dict(k=.03))
WET = dict(color=(.050, .040, .034), density=.0042, falloff=120, sky=.35)
add('n_hero n_up n_entry', exposure=1.25, fogs=[WET], bl=(.15, .6), sat=.8, rn={})
add('n_detail', exposure=.7, fogs=[WET], bl=(.04, 1.5), sat=.8, rn={})
add('n_aerial', exposure=1.4, fogs=[dict(WET, density=.0020)], bl=(.14, .7), sat=.8, rn=dict(o=dict(ln=(12, 40))))
add('n_night', exposure=1.15, fogs=[NIGHT], bl=(.12, .8), sat=.85)
add('n_day', exposure=0., fogs=[LINEAR((.60, .62, .65), .0014, 160)], bl=(.02, 1.5), sat=.8)
for n, e in dict(g_living=.9, g_study=.9, a_living=.15, a_bed=.15, h_living=.35, h_bath=.35, v_living=.4, v_kitchen=.9, s_day=.55, s_living=.55, s_kitchen=1.3, s_bed=.55, s_bath=.4, s_sofa=.5, s_stone=1.2, s_night=.9, s_bednight=.9, s_rain=1.0, n_living=1.5, n_bath=1.5, s_doll=.0, s_top=.0, g_doll=1.1).items():
    G[n] = dict(exposure=e + (0 if n in ('s_doll', 's_top') else .12), bl=(.04, 1.4), sat=.86, tint=(.94, 1., 1.10) if n not in ('s_doll', 's_top') else (1, 1, 1))
add('g_hero_time g_hero_time_m', look=None, vt='Raw', bl=None, vig=0, grain=0)
add('g_section a_section h_section v_section n_section', exposure=-.05, bl=None, sat=.8, vig=0, grain=0, look='AgX - Base Contrast')
G['v_section'] = dict(G['v_section'], exposure=.9)
PAPER = (0xED, 0xEA, 0xE3)
def one(n):
    k = dict(G[n.replace('proof_', '')]); b = n.replace('proof_', '')
    p = finish(n, **k)
    if b.endswith('_section') or b in ('s_doll', 's_top'):        # drop the backdrop to the exact page colour
        img, pos, z, js = load(n); a = (np.nan_to_num(z, posinf=1e10) > 1e6).astype(np.float32); a = cv2.GaussianBlur(a, (0, 0), .7)[..., None]
        im = cv2.imread(p).astype(np.float32); im = im * (1 - a) + np.array(PAPER[::-1], np.float32) * a; cv2.imwrite(p, im.astype(np.uint8))
    return n
if __name__ == '__main__':
    proof = 'proof' in sys.argv; names = [a for a in sys.argv[1:] if a != 'proof'] or list(G)
    names = [('proof_' if proof else '') + n for n in names]; names = [n for n in names if os.path.exists(f'{OUT}/{n}.json')]
    for n in names: one(n)
    print(len(names), 'graded')
