"""Plan geometry for the SVG drawings, taken from the same functions that build the models."""
import json, math
from kit import *
import p1, p2, p3, p4, p6
R = lambda P: [[round(a, 2), round(b, 2)] for a, b, *_ in P]
azo = p2.plate(50, 2); hzo = p3.outline(33); nz = p6.v_of(80)
no = [tuple(p6.P(i, 0, nz))[:2] for i in range(8)]
d = dict(
  azure=dict(outer=R(azo), glass=R(inset(azo, 3.0)), pools=[[4, -11.6 + 2.35 * 0, 8.5, 2.7]]),
  horizon=dict(outer=R(hzo), glass=R(p3.outline(33, -2)), core=[-5.5, -5.5, 11, 11], ghosts=[R(p3.outline(f)) for f in (0, 16, 50, 66)]),
  noir=dict(outer=R(no), base=R([p[:2] for p in p6.LV[0]]), top=R([p[:2] for p in p6.LV[3]]), core=[-5.5, -4.5, 11, 9]),
  verde=dict(lake=R(p4.LAKE), lane=R(p4.LANE[::2]), ring=R(p4.RING[::2]), paths=[R(p) for p in p4.PATHS], villas=[[x, y, round(math.degrees(math.atan2(-y, -x) - math.pi / 2), 1)] for x, y, a, k in p4.VILLAS], bars=[[x, y, round(math.degrees(a), 1), w] for x, y, a, w in p4.BARS], club=[*p4.CLUB, round(math.degrees(-1.35), 1)], courts=[[196, -118], [196, -78]]))
import random
r = random.Random(33); LOG['trees'].clear()
d['verde']['trees'] = [[t[1], t[2], round(t[4] * .32, 1)] for t in json.load(open(ROOT + '/glb/verde.json'))['trees'] if not t[0].startswith('bush') and math.hypot(t[1], t[2]) < 245][:620]
json.dump(d, open(ROOT + '/site/plans.json', 'w'), separators=(',', ':')); print(len(json.dumps(d)))
