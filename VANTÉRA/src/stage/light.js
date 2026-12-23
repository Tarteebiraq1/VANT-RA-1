// Time of day and weather → one flat list of light values. Hours run 5–24.
import { Color, Vector3 } from 'three';

const K = [
  // hour, elevation, azimuth, sun colour, sun, zenith, horizon, ambient, night
  [5, -7, 72, '#ff9a66', 0, '#0d1220', '#3a2f2c', 0.35, 1],
  [6.4, 5, 84, '#ffb27c', 1.7, '#49607f', '#e0b594', 0.75, 0.3],
  [9, 30, 112, '#ffeeda', 3.6, '#2f6fb4', '#bcd2e2', 0.95, 0],
  [13, 60, 178, '#fff6ea', 4.1, '#1f61ad', '#adc8dd', 1.05, 0],
  [16.5, 29, 240, '#ffdfb4', 3.8, '#3570b0', '#d3d0c6', 0.9, 0],
  [18, 9, 262, '#ffb46e', 3, '#4f6687', '#eab68a', 0.85, 0.22],
  [19, 1, 272, '#ff8c50', 0.9, '#2d3954', '#c27d5b', 0.6, 0.7],
  [20.2, -8, 285, '#ff8c50', 0, '#121824', '#46342d', 0.4, 1],
  [24, -30, 330, '#8fa3c4', 0, '#080b12', '#231d1b', 0.3, 1],
];
const c = (h) => new Color(h);
const KEYS = K.map((k) => ({ h: k[0], el: k[1], az: k[2], sun: c(k[3]), i: k[4], top: c(k[5]), hor: c(k[6]), amb: k[7], night: k[8] }));
const mix = (a, b, t) => a + (b - a) * t;

export function lightAt(hour, cloud = 0, rain = 0) {
  let n = 1;
  while (n < KEYS.length - 1 && KEYS[n].h < hour) n++;
  const a = KEYS[n - 1], b = KEYS[n], t = Math.min(1, Math.max(0, (hour - a.h) / (b.h - a.h)));
  const el = (mix(a.el, b.el, t) * Math.PI) / 180, az = (mix(a.az, b.az, t) * Math.PI) / 180;
  const night = mix(a.night, b.night, t), day = 1 - night;
  const grey = c('#aeb3b7').multiplyScalar(0.12 + 0.88 * day * day), wet = c('#82898e').multiplyScalar(0.12 + 0.72 * day * day);
  const veil = Math.max(cloud, rain), over = rain > cloud ? wet : grey;
  return {
    dir: new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)),
    sun: a.sun.clone().lerp(b.sun, t), sunI: mix(a.i, b.i, t) * (1 - 0.94 * veil),
    top: a.top.clone().lerp(b.top, t).lerp(over.clone().multiplyScalar(0.8), veil * 0.92),
    hor: a.hor.clone().lerp(b.hor, t).lerp(over, veil * 0.92),
    amb: mix(a.amb, b.amb, t) * (1 + 0.25 * cloud * day),
    night: Math.min(1, night + veil * 0.28 * day), wet: rain, veil,
  };
}
