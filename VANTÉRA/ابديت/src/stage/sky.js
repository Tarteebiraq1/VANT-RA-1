// Sun position, single-scattering atmosphere, and the sky every tier shares.
// The atmosphere is baked into a small table when the light changes, so a dome, the reflections and the haze can all read it for one lookup.
import * as THREE from 'three';

export const PLACE = 33.3;                                      // degrees north: Baghdad. The studies have no real site, so the sun is given one.
export const SEASONS = { winter: -23.44, equinox: 0, summer: 23.44 };
const rad = Math.PI / 180;

// Solar time, 12 = the sun due south. Azimuth clockwise from north.
export function solar(hour, season = 'equinox') {
  const la = PLACE * rad, de = SEASONS[season] * rad, h = (hour - 12) * 15 * rad, s = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(h);
  const el = Math.asin(s), az = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(la) - Math.tan(de) * Math.cos(la)) + Math.PI;
  return { el: el / rad, az: ((az / rad) % 360 + 360) % 360, dir: new THREE.Vector3(Math.sin(az) * Math.cos(el), s, -Math.cos(az) * Math.cos(el)) };
}
export const daylight = (season) => { const x = Math.acos(-Math.tan(PLACE * rad) * Math.tan(SEASONS[season] * rad)) / rad / 15; return [12 - x, 12 + x]; };

// ---------- atmosphere, once in JavaScript for the lamps and once in GLSL for the table ----------
const RE = 6371, RA = 6471, HR = 8, HM = 1.2, BR = [5.802e-3, 13.558e-3, 33.1e-3], BM = 3.996e-3, BX = 4.44e-3, BO = [0.65e-3, 1.881e-3, 0.085e-3], G = 0.8;
const exitAt = (h, mu, r) => { const b = (RE + h) * mu, d = b * b - (RE + h) ** 2 + r * r; return d < 0 ? -1 : -b + Math.sqrt(d); };
const hits = (h, mu) => { const b = (RE + h) * mu, d = b * b - (RE + h) ** 2 + RE * RE; return d > 0 && -b - Math.sqrt(d) > 0; };
function depth(h, mu, n = 6) { const L = exitAt(h, mu, RA), ds = L / n; let r = 0, m = 0, o = 0; for (let i = 0; i < n; i++) { const t = (i + 0.5) * ds, y = Math.sqrt((RE + h) ** 2 + t * t + 2 * (RE + h) * t * mu) - RE; r += Math.exp(-y / HR) * ds; m += Math.exp(-y / HM) * ds; o += Math.max(0, 1 - Math.abs(y - 25) / 15) * ds; } return [r, m, o]; }
const pass = ([r, m, o]) => BR.map((b, i) => Math.exp(-(b * r + BX * m + BO[i] * o)));
export function sunThrough(el) { const mu = Math.sin(Math.max(el, -0.6) * rad); return pass(depth(0.05, mu, 12)); }
// light that has bounced more than once: whitens the horizon, which one bounce alone leaves yellow
export const bounced = (s) => { const mu = Math.asin(Math.max(-1, Math.min(1, s.y))) / rad < -7 ? -1 : s.y; if (mu < -0.12) return [0, 0, 0]; const t = pass(depth(4, mu, 8)), up = Math.min(1, Math.max(0, (s.y + 0.12) / 0.2)); return [0.031, 0.031, 0.055].map((k, i) => k * t[i] * up); };
// Below about 5° the picture is afterglow, which a single bounce turns brick red. From there down the sky is the graded dusk of the stills:
// amber towards the sun, mauve opposite, deep blue above, sinking as the sun does.
const mixv = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const duskShare = (el) => 1 - sm(0.5, 7, el);
export function afterglow(v, s) {
  const el = Math.asin(Math.max(-1, Math.min(1, s.y))) / rad, h = Math.hypot(v.x, v.z) || 1, H = Math.hypot(s.x, s.z) || 1, c = ((v.x * s.x + v.z * s.z) / (h * H) + 1) / 2, low = 1 - sm(-9, 1, el), up = Math.max(0, v.y);
  const base = mixv(mixv([0.72, 0.41, 0.29], [1.0, 0.47, 0.21], c * c), mixv([0.16, 0.17, 0.25], [0.72, 0.34, 0.18], c ** 4), low), mid = mixv(mixv([0.45, 0.32, 0.31], [0.40, 0.29, 0.27], c), [0.11, 0.135, 0.22], low), top = mixv([0.085, 0.12, 0.205], [0.035, 0.055, 0.115], low);
  const a = sm(0, 0.10 + 0.10 * (1 - low), up), b = sm(0.06, 0.62, up); return mixv(mixv(base, mid, a), top, b);
}
export function radiance(v, s) {                                 // v, s: unit vectors with y up
  const N = 14, L = exitAt(0.05, v.y, RA), ds = L / N, c = v.dot(s), pr = 0.0597 * (1 + c * c), pm = 0.1194 * ((1 - G * G) * (1 + c * c)) / ((2 + G * G) * (1 + G * G - 2 * G * c) ** 1.5), out = [0, 0, 0]; const od = [0, 0, 0];
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) * ds, r = Math.sqrt((RE + 0.05) ** 2 + t * t + 2 * (RE + 0.05) * t * v.y), h = r - RE, dr = Math.exp(-h / HR) * ds, dm = Math.exp(-h / HM) * ds; od[0] += dr; od[1] += dm; od[2] += Math.max(0, 1 - Math.abs(h - 25) / 15) * ds;
    const mu = ((RE + 0.05) * s.y + t * c) / r; if (hits(h, mu)) continue; const q = depth(h, mu, 4), a = pass([od[0] + q[0], od[1] + q[1], od[2] + q[2]]);
    for (let k = 0; k < 3; k++) out[k] += a[k] * (BR[k] * dr * (pr + 0.028) + BM * dm * (pm + 0.02));
  }
  const T = pass(od), M = bounced(s); return out.map((x, k) => x + (1 - T[k]) * M[k]);
}
const GLSL = `
  const float RE = 6371.0, RA = 6471.0; const vec3 BR = vec3(5.802e-3, 13.558e-3, 33.1e-3), BO = vec3(0.65e-3, 1.881e-3, 0.085e-3);
  float exitAt(float h, float mu) { float b = (RE + h) * mu; return -b + sqrt(max(0.0, b * b - (RE + h) * (RE + h) + RA * RA)); }
  vec3 dens(float h, float ds) { return vec3(exp(-h / 8.0), exp(-h / 1.2), max(0.0, 1.0 - abs(h - 25.0) / 15.0)) * ds; }
  vec3 depthTo(float h, float mu) { float ds = exitAt(h, mu) / 6.0; vec3 o = vec3(0.0); for (int i = 0; i < 6; i++) { float t = (float(i) + 0.5) * ds; o += dens(sqrt((RE + h) * (RE + h) + t * t + 2.0 * (RE + h) * t * mu) - RE, ds); } return o; }
  vec3 scatter(vec3 v, vec3 s, vec3 more) {
    float ds = exitAt(0.05, v.y) / 20.0, c = dot(v, s), pr = 0.0597 * (1.0 + c * c), pm = 0.1194 * (0.36 * (1.0 + c * c)) / (2.64 * pow(1.64 - 1.6 * c, 1.5)); vec3 o = vec3(0.0), od = vec3(0.0);
    for (int i = 0; i < 20; i++) { float t = (float(i) + 0.5) * ds, r = sqrt((RE + 0.05) * (RE + 0.05) + t * t + 2.0 * (RE + 0.05) * t * v.y), h = r - RE, mu = ((RE + 0.05) * s.y + t * c) / r; vec3 d = dens(h, ds); od += d;
      float b = r * mu, k = b * b - r * r + RE * RE; if (k > 0.0 && -b - sqrt(k) > 0.0) continue;                     // the earth is in the way: this air is in its shadow
      vec3 q = od + depthTo(h, mu), a = exp(-(BR * q.x + 4.44e-3 * q.y + BO * q.z)); o += a * (BR * d.x * (pr + 0.028) + 3.996e-3 * d.y * (pm + 0.02)); }
    return o + (1.0 - exp(-(BR * od.x + 4.44e-3 * od.y + BO * od.z))) * more; }
  vec3 afterglow(float c, float up, float low) {
    vec3 base = mix(mix(vec3(0.72, 0.41, 0.29), vec3(1.0, 0.47, 0.21), c * c), mix(vec3(0.16, 0.17, 0.25), vec3(0.72, 0.34, 0.18), c * c * c * c), low), mid = mix(mix(vec3(0.45, 0.32, 0.31), vec3(0.40, 0.29, 0.27), c), vec3(0.11, 0.135, 0.22), low), top = mix(vec3(0.085, 0.12, 0.205), vec3(0.035, 0.055, 0.115), low);
    return mix(mix(base, mid, smoothstep(0.0, 0.10 + 0.10 * (1.0 - low), up)), top, smoothstep(0.06, 0.62, up)); }`;

// table: across = angle from the sun's bearing (0–180°), up = square root of elevation, so the horizon gets most of the rows
export const LOOKUP = `uniform sampler2D uSky; uniform vec2 uSunH;
  vec3 skyAt(vec3 d) { vec2 h = normalize(d.xz + vec2(1e-5, 0.0)); float a = acos(clamp(dot(h, uSunH), -1.0, 1.0)) / 3.14159265, e = sqrt(asin(clamp(d.y, 0.0, 1.0)) / 1.5707963); return texture2D(uSky, vec2(mix(0.004, 0.996, a), mix(0.004, 0.996, e))).rgb; }`;

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), one = new THREE.Scene(); one.add(quad); quad.frustumCulled = false;
export class SkyTable {
  constructor(size = 128) {
    this.rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    this.mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, toneMapped: false, uniforms: { sun: { value: new THREE.Vector3() }, gain: { value: 1 }, night: { value: 0 }, veil: { value: 0 }, over: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, more: { value: new THREE.Vector3() }, dusk: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 u; uniform vec3 sun, over, glow, more, dusk; uniform float gain, night, veil; ${GLSL}
        void main(){ float a = (u.x - 0.004) / 0.992 * 3.14159265, e = pow(max(0.0, (u.y - 0.004) / 0.992), 2.0) * 1.5707963; vec2 s = normalize(sun.xz + vec2(1e-5, 0.0)); vec2 h = vec2(s.x * cos(a) - s.y * sin(a), s.x * sin(a) + s.y * cos(a));
          vec3 v = vec3(h.x * cos(e), max(sin(e), 0.004), h.y * cos(e)), c = vec3(0.0); float up = sin(e); if (dusk.x < 1.0) c = scatter(normalize(v), sun, more) * gain; c = mix(c, afterglow(cos(a) * 0.5 + 0.5, up, dusk.z) * dusk.y, dusk.x);
          c += night * (vec3(0.0210, 0.0250, 0.0350) + glow * exp(-up * 9.0));                                         // moonless sky and the city's own light on the horizon
          c = mix(c, over * mix(1.12, 0.62, smoothstep(0.0, 0.9, up)), veil); gl_FragColor = vec4(c, 1.0); }`,
    });
  }
  bake(renderer, L) {
    const u = this.mat.uniforms; u.sun.value.copy(L.dir); u.gain.value = L.gain; u.night.value = L.night; u.veil.value = L.veil * 0.96; u.over.value.copy(L.over); u.glow.value.copy(L.glow); u.more.value.set(...bounced(L.dir)); u.dusk.value.set(L.dusk, L.duskGain, 1 - sm(-9, 1, L.el));
    const was = renderer.getRenderTarget(); quad.material = this.mat; renderer.setRenderTarget(this.rt); renderer.render(one, flat); renderer.setRenderTarget(was);
  }
  dispose() { this.rt.dispose(); this.mat.dispose(); }
}

// The dome: table + sun disc + clouds + stars. `clouds` is the number of noise octaves the tier can afford.
export function dome(U, { clouds, stars }, env = false) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: env ? 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }' : 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 uSunDir, uSunC; uniform float uNight, uVeil, uTime, uPlain; ${LOOKUP}
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fb(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < ${Math.max(1, clouds)}; i++) { a += w * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; w *= 0.5; } return a; }
      void main(){ vec3 v = normalize(d); vec3 c = skyAt(v); float s = max(dot(v, uSunDir), 0.0), clear = 1.0 - uVeil;
        ${env ? 'c += uSunC * pow(s, 900.0) * 14.0 * clear;' : 'c += uSunC * (smoothstep(0.99990, 0.99996, s) * 26.0 + pow(s, 2600.0) * 1.4) * clear;'}
        ${clouds && !env ? `if (v.y > 0.012) { vec2 q = v.xz / (v.y + 0.13); q += uTime * 0.0016; float f = fb(q * 1.1), k = smoothstep(mix(0.52 - 0.13 * smoothstep(0.15, 0.6, uNight) * (1.0 - smoothstep(0.9, 1.0, uNight)), 0.30, uVeil), mix(0.92, 0.74, uVeil), f) * smoothstep(0.012, 0.16, v.y);
          float thin = 1.0 - smoothstep(0.45, 0.95, f); vec3 low = skyAt(normalize(vec3(v.x, 0.03, v.z))), top = skyAt(vec3(0.0, 1.0, 0.0));
          vec3 lit = low * 0.72 + top * 0.35 + uSunC * (0.05 + 0.34 * pow(s, 5.0) * thin) * clear * (1.0 - 0.8 * uNight); c = mix(c, mix(lit, vec3(dot(lit, vec3(0.3, 0.5, 0.2))) * mix(0.60, 1.14, thin), uVeil), k * mix(0.5, 0.66, uVeil)); }` : ''}
        ${stars && !env ? `if (uNight > 0.9 && uVeil < 0.5) { vec2 g = vec2(atan(v.z, v.x) * 95.0, v.y * 150.0), i = floor(g); float r = h(i), b = step(0.990, r) * smoothstep(0.22, 0.0, length(fract(g) - 0.5 - 0.3 * (vec2(h(i + 3.1), h(i + 7.7)) - 0.5))); c += vec3(0.8, 0.88, 1.0) * b * (r - 0.984) * 11.0 * smoothstep(0.12, 0.5, v.y) * (uNight - 0.9) * 10.0; }` : ''}
        ${env ? '' : 'c = mix(c, vec3(1.02, 0.985, 0.93) * dot(c, vec3(0.25, 0.6, 0.15)) * mix(0.8, 0.45, uNight), uPlain);'}   // the cut-away residence stands on a plain ground, not in a landscape
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
