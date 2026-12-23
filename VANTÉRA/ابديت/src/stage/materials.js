// Materials are assigned by the names Blender exported. All of them share one uniform block,
// so time of day, wet ground and floor selection change without touching any mesh.
import * as THREE from 'three';
import { LOOKUP } from './sky.js';

export const U = {
  uSky: { value: null }, uSunH: { value: new THREE.Vector2(0, 1) }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color(1, 1, 1) }, uSunI: { value: 0 }, uVeil: { value: 0 }, uTime: { value: 0 },   // written by the light rig
  uFog: { value: new THREE.Vector4(0.0007, 120, 0, 1) }, uMist: { value: new THREE.Vector2(0, 42) },   // haze: density per metre, falloff height, ground level, ceiling · mist: density, height
  uNight: { value: 0 }, uAirT: { value: new THREE.Color(0.6, 0.6, 0.6) }, uWet: { value: 0 }, uLamp: { value: 1 }, uPlain: { value: 0 },
  uFloor: { value: new THREE.Vector3(0, 0, 0) },            // y min, y max, strength
  uUnit: { value: new THREE.Vector4(0, 0, 0, 0) },          // x min, x max, z min, z max
  uUnitOn: { value: 0 },
  uCut: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutY: { value: new THREE.Vector3(0, 0, 0) },   // region emptied for the furnished residence
  uUp: { value: new THREE.Vector4(1e4, 1e4, 1e4, 1e4) },   // heights the façade lighting starts from
  uLmDay: { value: 0 }, uLmNight: { value: 0 }, uLmTint: { value: new THREE.Color(1, 1, 1) }, uLmN: { value: null }, uEnvIn: { value: 0.5 }, uInv: { value: new THREE.Matrix4() },   // world → residence metres
};

const VERT = (s) => s
  .replace('#include <common>', '#include <common>\nvarying vec3 vW;\nvarying vec3 vWN;')
  .replace('#include <project_vertex>', `#include <project_vertex>
    vec4 wp4 = vec4(transformed, 1.0);
    vec3 wn3 = objectNormal;
    #ifdef USE_INSTANCING
      wp4 = instanceMatrix * wp4; wn3 = mat3(instanceMatrix) * wn3;
    #endif
    vW = (modelMatrix * wp4).xyz; vWN = normalize(mat3(modelMatrix) * wn3);`);

// The haze of the stills: exponential in height, integrated along the view ray, coloured by the sky behind it.
export const AIR = `${LOOKUP}
uniform vec4 uFog; uniform vec2 uMist; uniform float uVeil; uniform vec3 uAirT;
float haze(float cy, float py, float L, float dens, float H) { float a = max(cy, -50.0) / H, b = max(py, -50.0) / H, k = abs(py - cy) < 0.5 ? exp(-a) : (exp(-a) - exp(-b)) * H / (py - cy); return dens * L * k; }
vec3 air(vec3 c, vec3 p) { vec3 q = p - cameraPosition; float L = length(q), f = haze(cameraPosition.y - uFog.z, p.y - uFog.z, L, uFog.x, uFog.y) + (uMist.x > 0.0 ? haze(cameraPosition.y - uFog.z, p.y - uFog.z, L, uMist.x, uMist.y) : 0.0);
  return mix(c, skyAt(normalize(vec3(q.x, max(q.y, 0.0) + 0.03 * L, q.z))) * uAirT, min(1.0 - exp(-f), uFog.w)); }`;

const FRAG_HEAD = `varying vec3 vW;
varying vec3 vWN;
uniform float uNight, uWet, uUnitOn, uTime, uLamp; uniform vec3 uFloor, uCutY; uniform vec4 uUnit, uCut, uUp;
bool inRect(vec4 r) { return vW.x > r.x && vW.x < r.y && vW.z > r.z && vW.z < r.w; }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
${AIR}`;
const NOISE = `float h31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
// a wet pavement: rings where drops land, as a slope in world x/z
vec2 rings(vec2 p, float t) { vec2 g = vec2(0.0); for (int k = 0; k < 2; k++) { vec2 q = p * (2.1 + float(k) * 1.3) + float(k) * 17.3, c = floor(q); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = c + vec2(x, y), r = vec2(h21(o), h21(o + 5.2)); float a = fract(t * 0.9 + h21(o + 9.1)); vec2 d = q - o - r; float l = length(d), w = l - a * 0.9; g += (d / max(l, 0.02)) * sin(w * 34.0) * exp(-w * w * 160.0) * (1.0 - a); } } return g; }
// stone coursing: x = joint (0–1), y = tone of this block
vec2 blocks(vec2 p, vec2 b, float w) { float row = floor(p.y / b.y); p.x += mod(row, 2.0) * b.x * 0.5; vec2 c = floor(p / b), d = (0.5 - abs(fract(p / b) - 0.5)) * b; float aa = max(fwidth(p.x), fwidth(p.y)); return vec2((1.0 - smoothstep(w, w + aa * 1.5, min(d.x, d.y))) * clamp(w * 2.5 / aa, 0.0, 1.0), h21(c + 0.7)); }`;
const CUT = 'if (uCutY.z > 0.5 && vW.y > uCutY.x && vW.y < uCutY.y && inRect(uCut)) discard;';
const PICK = `if (uFloor.z > 0.0 && vW.y > 1.5) {
    bool f = vW.y > uFloor.x && vW.y < uFloor.y, u = f && (uUnitOn < 0.5 || inRect(uUnit));
    vec3 warm = vec3(0.86, 0.70, 0.46);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, u ? mix(gl_FragColor.rgb, warm, 0.62) : gl_FragColor.rgb * (f ? 0.86 : 0.62), uFloor.z);
  }`;

function patch(m, { body = '', emissive = '', rough = '', normal = '', glass = false, noise = false, pick = true, cut = true, key }) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = VERT(s.vertexShader);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_HEAD + (noise ? NOISE : ''))
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (cut ? CUT : ''))
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + body)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emissive)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
      .replace('#include <opaque_fragment>', (glass ? `vec3 gi = normalize(vW - cameraPosition), gn = normalize(vWN); gn *= dot(gi, gn) > 0.0 ? -1.0 : 1.0; gn = normalize(gn + (vec3(h21(floor(vW.xy * 0.29)), h21(floor(vW.zy * 0.29) + 3.0), h21(floor(vW.xz * 0.29) + 7.0)) - 0.5) * 0.022);   // no two panes sit perfectly flat
        vec3 rd = reflect(gi, gn), sr = skyAt(vec3(rd.x, max(rd.y, 0.03), rd.z)) * mix(0.34, 1.0, smoothstep(-0.06, 0.16, rd.y)); float F = ${glass} + (1.0 - ${glass}) * pow(1.0 - abs(dot(gi, gn)), 5.0), a0 = diffuseColor.a, a1 = 1.0 - (1.0 - a0) * (1.0 - F);
        outgoingLight = (outgoingLight * a0 + totalSpecular * (1.0 - a0) + sr * F) / a1; diffuseColor.a = a1;` : '') + '\n#include <opaque_fragment>\ngl_FragColor.rgb = air(gl_FragColor.rgb, vW);' + (pick ? PICK : ''))
      .replace('#include <fog_fragment>', '');
  };
  m.customProgramCacheKey = () => key;
  return m;
}

const std = (color, roughness = 0.7, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const phys = (color, roughness, metalness, extra, coat) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...extra, ...coat });
const GRAIN = 'float gr = h21(floor(vW.xz * 3.0) + floor(vW.y * 3.0)); diffuseColor.rgb *= 0.94 + 0.1 * gr;';
const WET = 'roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.3, uWet);';
const GRAZE = `vec4 du = vW.y - uUp; vec4 ex = step(0.0, du) * exp(-du / 7.5) ; float gz = max(max(ex.x, ex.y), max(ex.z, ex.w));
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.70, 0.42) * gz * 1.7 * uNight;`;
const solid = (c, r, m, key = 'solid') => patch(std(c, r, m), { rough: WET, key });
const lit = (c, k, day = 0.12) => patch(std('#e8dcc8', 0.6), { emissive: `totalEmissiveRadiance += vec3(${c}) * ${k.toFixed(1)} * mix(${day.toFixed(2)}, 1.0, uNight);`, key: 'lit' + c + k });

export function exterior(q) {
  const fine = q.rings, tag = q.physical ? 'u' : fine ? 'm' : 'l', wall = '(abs(vWN.y) > 0.5 ? vW.xz : vec2(abs(vWN.x) > abs(vWN.z) ? vW.z : vW.x, vW.y))';
  // jointed stone: blocks with their own tone, a dark joint, and in the rain a darker, glossier face
  const STONE = (bx, by) => fine ? `vec2 st = blocks(${wall}, vec2(${bx.toFixed(2)}, ${by.toFixed(2)}), 0.012); float gr = vn3(vW * vec3(3.0, 9.0, 3.0)); diffuseColor.rgb *= (0.90 + 0.13 * st.y + 0.08 * gr) * (1.0 - 0.45 * st.x) * (1.0 - 0.22 * uWet);` : GRAIN;
  const PUDDLE = fine ? 'float pd = smoothstep(0.42, 0.62, vn3(vec3(vW.x * 0.16, 0.0, vW.z * 0.16)) * 0.7 + vn3(vec3(vW.x * 0.6, 3.0, vW.z * 0.6)) * 0.3) * step(0.5, vWN.y); roughnessFactor = mix(roughnessFactor, mix(0.34, 0.045, pd), uWet);' : 'roughnessFactor = mix(roughnessFactor, 0.12 + 0.3 * smoothstep(0.35, 0.7, h21(floor(vW.xz * 0.18))), uWet);';
  const DROPS = fine ? 'if (uWet > 0.02 && vWN.y > 0.5) { float far = length(cameraPosition - vW); if (far < 70.0) { vec2 rg = rings(vW.xz, uTime) * uWet * 0.22 * (1.0 - far / 70.0); normal = normalize(normal + (viewMatrix * vec4(rg.x, 0.0, rg.y, 0.0)).xyz); } }' : '';
  const land = fine ? 'float n1 = vn3(vec3(vW.x * 0.07, 0.0, vW.z * 0.07)), n2 = vn3(vec3(vW.x * 0.9, 1.0, vW.z * 0.9)); diffuseColor.rgb *= (0.70 + 0.42 * n1 + 0.20 * n2) * (1.0 - 0.25 * uWet);' : 'vec2 q = vW.xz; float n1 = h21(floor(q * 0.5)), n2 = h21(floor(q * 2.0)); diffuseColor.rgb *= 0.88 + 0.12 * n1 + 0.08 * n2;';
  const room = patch(std('#6d6457', 0.9, 0, { vertexColors: true, side: THREE.DoubleSide }), {
    key: 'room',
    emissive: `float v = 1.0 - vUv.y; float sc = abs(fract(vUv.x * 3.0) - 0.5) * 2.0;
      float gl = smoothstep(0.2, 1.05, v - sc * sc * 0.45) * 1.3 + v * 0.35 + 0.25;
      totalEmissiveRadiance += pow(vColor.rgb, vec3(1.45)) * vec3(1.0, 0.84, 0.64) * gl * 2.6 * uLamp * (0.022 + 0.978 * uNight);`,
  });
  room.defines = { ...room.defines, USE_UV: '' };
  const strip = (m) => { const o = m.onBeforeCompile; m.onBeforeCompile = (s) => { o(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', ''); }; return m; };
  strip(room);
  const curtain = strip(patch(std('#cfc6b6', 0.95, 0, { vertexColors: true, side: THREE.DoubleSide }), {
    key: 'curtain', emissive: 'float st = abs(fract((vW.x + vW.z) * 4.0) - 0.5); totalEmissiveRadiance += vColor.rgb * (0.6 + st * 1.4) * uNight;',
  }));
  const pane = { transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0 };
  const glassy = (color, o, f = 0.17) => patch(q.physical ? phys(color, 0.03, 0, { ...pane, opacity: o }, { ior: 1.52, clearcoat: 1, clearcoatRoughness: 0.02, specularColor: new THREE.Color('#e9f1f2') }) : std(color, 0.04, 0, { ...pane, opacity: o }), { glass: f.toFixed(2), body: 'diffuseColor.a *= 1.0 - 0.6 * uNight;', key: 'glass' + tag + f });
  const water = patch(std('#0c1518', 0.06, 0, { envMapIntensity: 1.3 }), { key: 'water', body: '', rough: 'roughnessFactor = 0.05 + 0.18 * uWet + 0.05 * h21(floor(vW.xz * 1.5));' });
  const sea = patch(std('#15495a', 0.16, 0, { vertexColors: true, envMapIntensity: 1.1 }), {
    key: 'sea', body: 'diffuseColor.rgb = mix(vec3(0.012, 0.05, 0.075), vec3(0.09, 0.34, 0.35), smoothstep(0.0, 0.9, vColor.r)); float w = h21(floor(vW.xz * vec2(0.22, 0.7))); diffuseColor.rgb *= 0.9 + 0.2 * w;',
    rough: 'roughnessFactor = 0.12 + 0.14 * h21(floor(vW.xz * vec2(0.3, 0.9)));',
  });
  strip(sea);
  const T = {
    limestone: patch(std('#c6b9a1', 0.62), { body: STONE(1.5, 1.2), rough: WET, emissive: GRAZE, noise: fine, key: 'graze' + tag }), palestone: solid('#d9d2c4', 0.65), travertine: patch(std('#cdbfa6', 0.55), { body: STONE(2.4, 1.1), rough: WET, noise: fine, key: 'stone' + tag }),
    fieldstone: patch(std('#8a7c68', 0.85), { body: 'float cr = h21(vec2(floor((vW.x + vW.z) * 1.6 + floor(vW.y * 3.4) * 0.5), floor(vW.y * 3.4))); diffuseColor.rgb *= 0.78 + 0.36 * cr;', rough: WET, key: 'field' }),
    basalt: solid('#1d1f21', 0.45), white: patch(std('#e6e2d9', 0.6, 0, { side: THREE.DoubleSide }), { rough: WET, key: 'solid' }), slab: patch(std('#a9a193', 0.75, 0, { side: THREE.DoubleSide }), { key: 'solid' }), concrete: solid('#928c82', 0.7),
    bronze: q.physical ? patch(phys('#5d4830', 0.34, 0.9, {}, { clearcoat: 0.35, clearcoatRoughness: 0.3 }), { rough: WET, key: 'coat' }) : solid('#5d4830', 0.36, 0.85), frame: solid('#1f1c19', 0.45, 0.5), black: patch(q.physical ? phys('#131415', 0.32, 0.6, { side: THREE.DoubleSide }, { clearcoat: 0.6, clearcoatRoughness: 0.16 }) : std('#131415', 0.3, 0.55, { side: THREE.DoubleSide }), { rough: WET, key: 'solid' + tag }), blackmatte: patch(std('#161718', 0.6, 0, { side: THREE.DoubleSide }), { key: 'solid' }),
    timber: patch(std('#9b6c42', 0.55, 0, { side: THREE.DoubleSide }), { body: 'float bd = mix(h21(vec2(floor((vW.x + vW.z) * 7.0), 1.0)), 0.5, smoothstep(0.3, 1.0, fwidth(vW.x + vW.z) * 7.0)); diffuseColor.rgb *= 0.82 + 0.3 * bd;', key: 'timber' }),
    soffit: patch(std('#a5774b', 0.55, 0, { side: THREE.DoubleSide }), { body: 'float bd = mix(h21(vec2(floor(vW.x * 6.0), 1.0)), 0.5, smoothstep(0.3, 1.0, fwidth(vW.x) * 6.0)); diffuseColor.rgb *= 0.85 + 0.25 * bd;', emissive: 'totalEmissiveRadiance += vec3(0.30, 0.17, 0.08) * 0.35 * uNight;', key: 'soffit' }),
    room, curtain, glass: glassy('#161c1e', 0.5), darkglass: glassy('#0b0e10', 0.66, 0.2), rail: glassy('#39474a', 0.12, 0.07),
    led: lit('1.0,0.72,0.42', 5), ledcool: lit('1.0,0.86,0.68', 6, 0.35), downlight: lit('1.0,0.74,0.46', 7),
    paving: patch(std('#9a9385', 0.6), { noise: fine, body: 'vec2 pv = floor(vW.xz / 2.4); diffuseColor.rgb *= 0.86 + 0.2 * h21(pv); vec2 pj = abs(fract(vW.xz / 2.4) - 0.5); diffuseColor.rgb *= (1.0 - 0.25 * step(0.49, max(pj.x, pj.y))) * (1.0 - 0.35 * uWet);', rough: PUDDLE, normal: DROPS, key: 'paving' + tag }),
    asphalt: solid('#333334', 0.8), gravel: patch(std('#b3a78f', 0.95), { body: land, rough: WET, noise: fine, key: 'landw' + tag }), grass: patch(std('#4a5630', 0.95), { body: land, noise: fine, key: 'land' + tag }), scrub: patch(std('#7a7450', 0.97), { body: land, noise: fine, key: 'land' + tag }),
    sand: patch(std('#d2c29f', 0.97), { body: land, noise: fine, key: 'land' + tag }), rock: solid('#8a7b66', 0.9), court: solid('#5f6f5c', 0.9), water, sea,
    pool: patch(std('#2f8f96', 0.06, 0, { envMapIntensity: 1.2 }), { emissive: 'totalEmissiveRadiance += vec3(0.05, 0.42, 0.46) * (0.06 + 0.9 * uNight);', key: 'pool' }),
  };
  return (name) => T[name] || T.white;
}

export function cityMaterial() {
  return patch(std('#ffffff', 0.75), {
    key: 'city', pick: false, cut: false,
    body: `vec3 an = abs(vWN); bool wall = an.y < 0.5; float tone = vColor.r, rn = floor(vColor.g * 128.0 + 0.5) / 128.0, kd = floor(vColor.b * 128.0 + 0.5) / 128.0;
      float u = an.x > an.z ? vW.z : vW.x; float bay = kd * 2.2 + 2.0; vec2 cell = vec2(floor(u / bay), floor(vW.y / 3.5)); vec2 fr = vec2(fract(u / bay), fract(vW.y / 3.5));
      float win = wall ? step(0.16, fr.x) * step(fr.x, 0.84) * step(0.28, fr.y) * step(fr.y, 0.82) : 0.0; if (wall && kd > 0.55) win = max(win, step(0.07, fr.y) * 0.8);
      float dist = length(cameraPosition - vW), aw = wall ? smoothstep(0.35, 1.1, max(fwidth(u) / bay, fwidth(vW.y) / 3.5)) : 0.0; win = mix(win, 0.40, aw);        // far façades settle to their average instead of flickering
      vec3 bs = mix(vec3(0.045, 0.043, 0.041), vec3(0.24, 0.215, 0.18), tone); if (!wall) bs = vec3(0.115, 0.108, 0.098) * (0.8 + 0.4 * h21(floor(vW.xz * 0.12)));
      bs *= mix(0.5, 1.0, smoothstep(0.0, 26.0, vW.y)); diffuseColor.rgb = mix(bs, vec3(0.02, 0.03, 0.038), win * 0.9);
      float on = step(0.70 + rn * 0.2, h21(cell + rn * 91.0 + floor(vWN.xz * 3.0 + 0.5))); float br = h21(cell * 1.7 + 3.1);`,
    rough: 'roughnessFactor = mix(0.8, 0.12, win);',
    emissive: 'totalEmissiveRadiance += mix(vec3(1.0, 0.5, 0.2), vec3(1.0, 0.74, 0.48), h21(cell + 9.0)) * mix(step(0.5, win) * on * (br * br + 0.12) * (0.62 + 0.5 * fr.y) * (1.0 - 0.55 * smoothstep(0.022, 0.012, abs(fr.x - 0.5)) * step(0.3, br)), 0.05, aw) * uNight * 2.1;',
  });
}
export function streetMaterial(bx = 112, bz = 92) {
  return patch(std('#34332f', 0.8), {
    key: 'street', pick: false, cut: false,
    body: `vec2 b = vec2(${bx.toFixed(1)}, ${bz.toFixed(1)}); vec2 e = 0.5 * b - abs(fract(vW.xz / b + 0.5) - 0.5) * b; e = 0.5 * b - e; vec2 off = abs(e - 0.5 * b);
      vec2 al = (fract(vW.xz / 24.0) - 0.5) * 24.0;`,
    emissive: `float lp = exp(-0.05 * (al.y * al.y + (off.x - 6.5) * (off.x - 6.5))) + exp(-0.05 * (al.x * al.x + (off.y - 6.5) * (off.y - 6.5)));
      totalEmissiveRadiance += vec3(1.0, 0.60, 0.30) * lp * 0.6 * uNight;`,
  });
}
export function treeMaterial(kind, q) {                         // leaf cards, bark, or a clipped crown that breaks up at its edge
  const crown = kind === 'crown', fine = q.rings, lit = 'uniform vec3 uSunDir, uSunC; uniform float uSunI;';
  const m = patch(std('#ffffff', 0.92, 0, { side: kind === 'leaf' ? THREE.DoubleSide : THREE.FrontSide }), {
    key: kind + (fine ? 'f' : ''), pick: false, cut: false, noise: crown && fine,
    body: kind === 'leaf' ? 'diffuseColor.rgb *= 0.34 + 0.34 * h21(floor(vW.xz * 2.0) + floor(vW.y * 2.0));' : crown && fine ? 'vec3 cv = normalize(cameraPosition - vW); float rim = 1.0 - abs(dot(normalize(vWN), cv)), lf = vn3(vW * 2.3) * 0.62 + vn3(vW * 5.9) * 0.38; if (rim > 0.30 + lf * 0.95) discard; diffuseColor.rgb *= 0.24 + 0.80 * lf * lf + 0.12 * vWN.y;' : crown ? 'diffuseColor.rgb *= 0.62;' : '',
    normal: crown && fine ? 'vec3 gn = vec3(vn3(vW * 3.1 + 1.0), vn3(vW * 3.1 + 5.0), vn3(vW * 3.1 + 9.0)) - 0.5; normal = normalize(normal + (viewMatrix * vec4(gn * 1.7, 0.0)).xyz);' : '',
    emissive: kind === 'bark' ? '' : 'vec3 tv = normalize(cameraPosition - vW); totalEmissiveRadiance += diffuseColor.rgb * uSunC * uSunI * pow(max(dot(-tv, uSunDir), 0.0), 3.0) * 0.07;',
  });
  const o = m.onBeforeCompile; m.onBeforeCompile = (s) => { o(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + lit); };
  return m;
}

// ---- residence interior: baked sky + lamp light, live sun on top ----
export function interior(tex, lm, q) {
  U.uLmN.value = lm.night;
  const MAPS = `irradiance = LM();
    #if defined( USE_ENVMAP ) && defined( STANDARD )
      radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * uEnvIn;
    #endif`;
  const make = (m, { size = 0, key, em = '' }) => {
    m.lightMap = lm.day; m.lightMapIntensity = 1;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = VERT(s.vertexShader).replace('varying vec3 vWN;', 'varying vec3 vWN;\nvarying vec3 vL; varying vec3 vLN; uniform mat4 uInv;')
        .replace('vWN = normalize(mat3(modelMatrix) * wn3);', 'vWN = normalize(mat3(modelMatrix) * wn3); vL = (uInv * vec4(vW, 1.0)).xyz; vLN = mat3(uInv) * vWN;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vL; varying vec3 vLN; uniform sampler2D uLmN; uniform float uLmDay, uLmNight, uEnvIn, uNight; uniform vec3 uLmTint;
          ${size ? 'uniform sampler2D uTile;' : ''}`)
        .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>
          vec3 LM() { vec3 a = pow(texture2D(lightMap, vLightMapUv).rgb, vec3(2.2)), b = pow(texture2D(uLmN, vLightMapUv).rgb, vec3(2.2)); return (a * uLmDay * uLmTint + b * uLmNight) * 3.14159; }`)
        .replace('#include <lights_fragment_maps>', MAPS)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + em)
        .replace('#include <map_fragment>', size ? `vec3 aN = abs(vLN); vec2 tu = aN.y > 0.5 ? vL.xz : (aN.x > 0.5 ? vL.zy : vL.xy); diffuseColor.rgb *= pow(texture2D(uTile, tu / ${size.toFixed(2)}).rgb, vec3(2.2));` : '');
      if (size) s.uniforms.uTile = { value: tex[key.split('-')[1]] };
    };
    m.customProgramCacheKey = () => 'in-' + key;
    return m;
  };
  const p = (c, r = 0.8, mt = 0, key = 'flat', em = '', ex = {}) => make(std(c, r, mt, ex), { key, em });
  const t = (name, size, r, coat) => make(q.physical && coat ? phys('#ffffff', r, 0, {}, { clearcoat: coat, clearcoatRoughness: 0.12 }) : std('#ffffff', r), { size, key: 'tile-' + name + (q.physical && coat ? '-c' : '') });
  const glow = (c, d, n) => p('#e9dfcb', 0.8, 0, 'glow' + d + n, `totalEmissiveRadiance += vec3(${c}) * mix(${d.toFixed(2)}, ${n.toFixed(2)}, uNight);`);
  const T = {
    s_floor: t('oak', 3.96, 0.38, 0.28), s_cab: t('walnut', 2.4, 0.42, 0.35), s_stone: t('marble', 3.2, 0.12, 0.8), s_feature: t('travertine', 3.3, 0.5),
    travertine: p('#cdbfa6', 0.55), wall: p('#e3dbcd', 0.8), ceil: p('#ece7dc', 0.9), white: p('#e6e2d9'), white_i: p('#e6e3dc', 0.3), basalt: p('#1d1f21', 0.45),
    f_sofa: p('#e2dacb', 0.95), f_sofa2: p('#a98a62', 0.95), f_rug: p('#cbbfa9', 1), f_accent: p('#7a5a3c', 0.95), linen: p('#ebe6dc', 0.95),
    drape: p('#e8e0d1', 0.95, 0, 'flat', '', { side: THREE.DoubleSide }), brass: p('#b08d57', 0.28, 1), frame: p('#1f1c19', 0.45, 0.5), blackmatte: p('#161718', 0.5), timber: p('#9b6c42', 0.5),
    mirror: p('#dfe2e2', 0.03, 1), art: p('#b9a88c', 0.85), water: p('#22343a', 0.05),
    lampshade: glow('1.0,0.70,0.42', 0.2, 1.6), cove: glow('1.0,0.72,0.45', 0.6, 3), spot: glow('1.0,0.82,0.6', 0.8, 5),
  };
  const glass = std('#20292b', 0.02, 0, { transparent: true, opacity: 0.09, depthWrite: false, envMapIntensity: 1.2, side: THREE.DoubleSide });
  const outside = { glassclear: glass, rail: glass, limestone: std('#c6b9a1', 0.62) };
  return (name) => outside[name] || T[name] || T.wall;
}
