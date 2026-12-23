// Hour, season and weather → every light value the stage uses. Colour comes from the atmosphere; how bright a picture of it should be is art direction, as in the stills.
import { Color, Vector3 } from 'three';
import { solar, sunThrough, radiance, afterglow, duskShare } from './sky.js';

const K = [ // elevation of the sun, brightness of the horizon in the picture, strength of direct sun, lamps on (0–1)
  [-40, 0, 0, 1], [-15, 0.004, 0, 1], [-9, 0.05, 0, 1], [-5, 0.21, 0, 0.94], [-1, 0.50, 0, 0.7], [2, 0.62, 2.6, 0.45], [6, 0.78, 5.6, 0.2], [12, 0.84, 6.8, 0.04], [24, 0.9, 7.8, 0], [90, 1.0, 8.4, 0],
];
const at = (el, c) => { let i = 1; while (i < K.length - 1 && K[i][0] < el) i++; const a = K[i - 1], b = K[i], t = Math.min(1, Math.max(0, (el - a[0]) / (b[0] - a[0]))); return a[c] + (b[c] - a[c]) * t * t * (3 - 2 * t); };
const lum = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;

export function lightAt(hour, season = 'equinox', cloud = 0, rain = 0) {
  const s = solar(hour, season), veil = Math.max(cloud, rain * 0.98), H = new Vector3(s.dir.x, 0, s.dir.z).normalize(), side = new Vector3(-H.z, 0, H.x), S = s.dir;
  const look = [[H, 0.05], [side, 0.05], [H.clone().negate(), 0.05]].map(([h, y]) => radiance(h.clone().setY(y).normalize(), S)), zen = radiance(new Vector3(0, 1, 0), S);
  const mean = (l) => [0, 1, 2].map((k) => (l[0][k] + 2 * l[1][k] + l[2][k]) / 4), want = at(s.el, 1), dusk = duskShare(s.el), raw = mean(look), gain = want / Math.max(1e-6, lum(raw));
  const low = mean([H, side, H.clone().negate()].map((h) => afterglow(h.clone().setY(0.05), S))), duskGain = want / lum(low), high = afterglow(new Vector3(0, 1, 0), S), blend = (a, b) => a.map((x, k) => (dusk < 1 ? x * gain * (1 - dusk) : 0) + b[k] * duskGain * dusk), hor = blend(raw, low), top = blend(zen, high);
  const night = at(s.el, 3), t = sunThrough(s.el), m = Math.max(...t, 1e-5), day = Math.min(1, want / 0.88);
  const dark = Math.max(0, night - 0.35) / 0.65, over = new Color(rain > cloud ? '#8b9196' : '#b9bdc0').multiplyScalar((rain > cloud ? 1.35 : 1.05) * day ** 1.25 + 0.016).add(new Color(0.034, 0.030, 0.028).multiplyScalar(dark));
  const glow = new Color(0.064, 0.052, 0.046), toC = (a, k = 1) => new Color(a[0] * k, a[1] * k, a[2] * k);
  const zenith = toC(top).add(new Color(0.021, 0.025, 0.035).multiplyScalar(dark)).lerp(over.clone().multiplyScalar(0.7), veil * 0.96), horizon = toC(hor).add(glow.clone().multiplyScalar(dark * 0.7)).lerp(over, veil * 0.96);
  // what the haze takes from the sky behind it: cool by day, amber under a low sun, everything at night and under cloud
  const lowSun = Math.max(0, 1 - Math.abs(s.el - 3) / 11), airT = new Color(0.58, 0.60, 0.69).lerp(new Color(0.70, 0.55, 0.42), lowSun ** 0.7).lerp(new Color(0.97, 0.97, 0.97), Math.max(veil, Math.max(0, dark - 0.6) / 0.4));
  return { ...s, airT, hour, season, veil, cloud, rain, gain, dusk, duskGain, night: Math.min(1, night + veil * 0.3 * (1 - night)), dark, over, glow, zenith, horizon, sunC: toC(t, 1 / m), sunI: at(s.el, 2) * Math.min(1, m * 1.6) * (1 - 0.96 * veil), day };
}
