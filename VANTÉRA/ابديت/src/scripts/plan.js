// The plan follows the camera: a dot, and the part of the residence it can really see. Walls stop the cone, glass does not.
import { walls, piers, rooms, D } from '../data/residence';
const boxes = [...walls, ...piers.map((x) => [x - 0.35, x + 0.35, -0.9, 0.05])], segs = boxes.flatMap(([a, b, c, d]) => [[a, c, b, c], [a, d, b, d], [a, c, a, d], [b, c, b, d]]);
const inside = (x, y, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) r = !r; } return r; };
export const roomAt = (x, y) => rooms.find((r) => inside(x, y, r.poly))?.id ?? (x < 3 && y < 3 ? 'loggia' : x < 6.5 && y > 7.8 ? 'study' : null);
// distance to the first wall in direction (cos a, sin a), plan metres with y up
const hit = (x, y, a, far) => { const u = Math.cos(a), v = Math.sin(a); let best = far; for (const [x0, y0, x1, y1] of segs) { const e = x1 - x0, f = y1 - y0, k = u * f - v * e; if (Math.abs(k) < 1e-9) continue; const t = ((x0 - x) * f - (y0 - y) * e) / k, s = ((x0 - x) * v - (y0 - y) * u) / k; if (t > 0.02 && t < best && s >= 0 && s <= 1) best = t; } return best; };
export function cone(x, y, heading, fov, far = 11) { const n = 56, p = [`${x.toFixed(2)},${(D - y).toFixed(2)}`]; for (let i = 0; i <= n; i++) { const a = heading + (i / n - 0.5) * fov, d = hit(x, y, a, far); p.push(`${(x + Math.cos(a) * d).toFixed(2)},${(D - y - Math.sin(a) * d).toFixed(2)}`); } return p.join(' '); }
