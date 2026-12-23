// Materials are assigned by the names Blender exported. All of them share one uniform block,
// so time of day, wet ground and floor selection change without touching any mesh.
import * as THREE from 'three';

export const U = {
  uNight: { value: 0 }, uWet: { value: 0 },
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

const FRAG_HEAD = `varying vec3 vW;
varying vec3 vWN;
uniform float uNight, uWet, uUnitOn; uniform vec3 uFloor, uCutY; uniform vec4 uUnit, uCut, uUp;
bool inRect(vec4 r) { return vW.x > r.x && vW.x < r.y && vW.z > r.z && vW.z < r.w; }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;
const CUT = 'if (uCutY.z > 0.5 && vW.y > uCutY.x && vW.y < uCutY.y && inRect(uCut)) discard;';
const PICK = `if (uFloor.z > 0.0) {
    bool f = vW.y > uFloor.x && vW.y < uFloor.y, u = f && (uUnitOn < 0.5 || inRect(uUnit));
    vec3 warm = vec3(0.86, 0.70, 0.46);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, u ? mix(gl_FragColor.rgb, warm, 0.62) : gl_FragColor.rgb * (f ? 0.8 : 0.55), uFloor.z);
  }`;

function patch(m, { body = '', emissive = '', rough = '', pick = true, cut = true, key }) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = VERT(s.vertexShader);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (cut ? CUT : ''))
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + body)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emissive)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + (pick ? PICK : ''));
  };
  m.customProgramCacheKey = () => key;
  return m;
}

const std = (color, roughness = 0.7, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const GRAIN = 'float gr = h21(floor(vW.xz * 3.0) + floor(vW.y * 3.0)); diffuseColor.rgb *= 0.94 + 0.1 * gr;';
const WET = 'roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.3, uWet);';
const GRAZE = `vec4 du = vW.y - uUp; vec4 ex = step(0.0, du) * exp(-du / 7.5) ; float gz = max(max(ex.x, ex.y), max(ex.z, ex.w));
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.70, 0.42) * gz * 1.7 * uNight;`;
const solid = (c, r, m, key = 'solid') => patch(std(c, r, m), { rough: WET, key });
const lit = (c, k, day = 0.12) => patch(std('#e8dcc8', 0.6), { emissive: `totalEmissiveRadiance += vec3(${c}) * ${k.toFixed(1)} * mix(${day.toFixed(2)}, 1.0, uNight);`, key: 'lit' + c + k });

export function exterior() {
  const land = 'vec2 q = vW.xz; float n1 = h21(floor(q * 0.5)), n2 = h21(floor(q * 2.0)); diffuseColor.rgb *= 0.88 + 0.12 * n1 + 0.08 * n2;';
  const room = patch(std('#6d6457', 0.9, 0, { vertexColors: true, side: THREE.DoubleSide }), {
    key: 'room',
    emissive: `float v = 1.0 - vUv.y; float sc = abs(fract(vUv.x * 3.0) - 0.5) * 2.0;
      float gl = smoothstep(0.2, 1.05, v - sc * sc * 0.45) * 1.3 + v * 0.35 + 0.25;
      totalEmissiveRadiance += pow(vColor.rgb, vec3(1.45)) * vec3(1.0, 0.84, 0.64) * gl * 1.9 * (0.03 + 0.97 * uNight);`,
  });
  room.defines = { ...room.defines, USE_UV: '' };
  const strip = (m) => { const o = m.onBeforeCompile; m.onBeforeCompile = (s) => { o(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', ''); }; return m; };
  strip(room);
  const curtain = strip(patch(std('#cfc6b6', 0.95, 0, { vertexColors: true, side: THREE.DoubleSide }), {
    key: 'curtain', emissive: 'float st = abs(fract((vW.x + vW.z) * 4.0) - 0.5); totalEmissiveRadiance += vColor.rgb * (0.6 + st * 1.4) * uNight;',
  }));
  const glassy = (color, o) => patch(std(color, 0.04, 0, { transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.7 }), { body: 'diffuseColor.a *= 1.0 - 0.6 * uNight;', key: 'glass' });
  const water = patch(std('#0c1518', 0.06, 0, { envMapIntensity: 1.3 }), { key: 'water', body: '', rough: 'roughnessFactor = 0.05 + 0.18 * uWet + 0.05 * h21(floor(vW.xz * 1.5));' });
  const sea = patch(std('#15495a', 0.16, 0, { vertexColors: true, envMapIntensity: 1.1 }), {
    key: 'sea', body: 'diffuseColor.rgb = mix(vec3(0.012, 0.05, 0.075), vec3(0.09, 0.34, 0.35), smoothstep(0.0, 0.9, vColor.r)); float w = h21(floor(vW.xz * vec2(0.22, 0.7))); diffuseColor.rgb *= 0.9 + 0.2 * w;',
    rough: 'roughnessFactor = 0.12 + 0.14 * h21(floor(vW.xz * vec2(0.3, 0.9)));',
  });
  strip(sea);
  const T = {
    limestone: patch(std('#c6b9a1', 0.62), { body: GRAIN, rough: WET, emissive: GRAZE, key: 'graze' }), palestone: solid('#d9d2c4', 0.65), travertine: patch(std('#cdbfa6', 0.55), { body: GRAIN, rough: WET, key: 'stone' }),
    fieldstone: patch(std('#8a7c68', 0.85), { body: 'float cr = h21(vec2(floor((vW.x + vW.z) * 1.6 + floor(vW.y * 3.4) * 0.5), floor(vW.y * 3.4))); diffuseColor.rgb *= 0.78 + 0.36 * cr;', rough: WET, key: 'field' }),
    basalt: solid('#1d1f21', 0.45), white: patch(std('#e6e2d9', 0.6, 0, { side: THREE.DoubleSide }), { rough: WET, key: 'solid' }), slab: patch(std('#a9a193', 0.75, 0, { side: THREE.DoubleSide }), { key: 'solid' }), concrete: solid('#928c82', 0.7),
    bronze: solid('#5d4830', 0.36, 0.85), frame: solid('#1f1c19', 0.45, 0.5), black: patch(std('#131415', 0.3, 0.55, { side: THREE.DoubleSide }), { rough: WET, key: 'solid' }), blackmatte: patch(std('#161718', 0.6, 0, { side: THREE.DoubleSide }), { key: 'solid' }),
    timber: patch(std('#9b6c42', 0.55, 0, { side: THREE.DoubleSide }), { body: 'float bd = h21(vec2(floor((vW.x + vW.z) * 7.0), 1.0)); diffuseColor.rgb *= 0.82 + 0.3 * bd;', key: 'timber' }),
    soffit: patch(std('#a5774b', 0.55, 0, { side: THREE.DoubleSide }), { body: 'float bd = h21(vec2(floor(vW.x * 6.0), 1.0)); diffuseColor.rgb *= 0.85 + 0.25 * bd;', emissive: 'totalEmissiveRadiance += vec3(0.30, 0.17, 0.08) * 0.35 * uNight;', key: 'soffit' }),
    room, curtain, glass: glassy('#161c1e', 0.42), darkglass: glassy('#0b0e10', 0.62), rail: glassy('#39474a', 0.14),
    led: lit('1.0,0.72,0.42', 5), ledcool: lit('1.0,0.86,0.68', 6, 0.35), downlight: lit('1.0,0.74,0.46', 7),
    paving: patch(std('#9a9385', 0.6), { body: 'vec2 pv = floor(vW.xz / 2.4); diffuseColor.rgb *= 0.86 + 0.2 * h21(pv); vec2 pj = abs(fract(vW.xz / 2.4) - 0.5); diffuseColor.rgb *= 1.0 - 0.25 * step(0.49, max(pj.x, pj.y));', rough: 'roughnessFactor = mix(roughnessFactor, 0.12 + 0.3 * smoothstep(0.35, 0.7, h21(floor(vW.xz * 0.18))), uWet);', key: 'paving' }),
    asphalt: solid('#333334', 0.8), gravel: patch(std('#b3a78f', 0.95), { body: land, rough: WET, key: 'land' }), grass: patch(std('#4a5630', 0.95), { body: land, key: 'land' }), scrub: patch(std('#7a7450', 0.97), { body: land, key: 'land' }),
    sand: patch(std('#d2c29f', 0.97), { body: land, key: 'land' }), rock: solid('#8a7b66', 0.9), court: solid('#5f6f5c', 0.9), water, sea,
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
      float dist = length(cameraPosition - vW); win *= 1.0 - smoothstep(700.0, 1500.0, dist) * 0.5;
      vec3 bs = mix(vec3(0.045, 0.043, 0.041), vec3(0.24, 0.215, 0.18), tone); if (!wall) bs = vec3(0.10, 0.095, 0.085);
      bs *= mix(0.5, 1.0, smoothstep(0.0, 26.0, vW.y)); diffuseColor.rgb = mix(bs, vec3(0.02, 0.03, 0.038), win * 0.9);
      float on = step(0.70 + rn * 0.2, h21(cell + rn * 91.0 + floor(vWN.xz * 3.0 + 0.5))); float br = h21(cell * 1.7 + 3.1);`,
    rough: 'roughnessFactor = mix(0.8, 0.12, win);',
    emissive: 'totalEmissiveRadiance += mix(vec3(1.0, 0.5, 0.2), vec3(1.0, 0.74, 0.48), h21(cell + 9.0)) * step(0.5, win) * on * (br * br * 1.0 + 0.10) * uNight * (1.0 - 0.45 * smoothstep(300.0, 1100.0, dist));',
  });
}
export function streetMaterial(bx = 112, bz = 92) {
  return patch(std('#34332f', 0.8), {
    key: 'street', pick: false, cut: false,
    body: `vec2 b = vec2(${bx.toFixed(1)}, ${bz.toFixed(1)}); vec2 e = 0.5 * b - abs(fract(vW.xz / b + 0.5) - 0.5) * b; e = 0.5 * b - e; vec2 off = abs(e - 0.5 * b);
      vec2 al = (fract(vW.xz / 24.0) - 0.5) * 24.0;`,
    emissive: `float lp = exp(-0.05 * (al.y * al.y + (off.x - 6.5) * (off.x - 6.5))) + exp(-0.05 * (al.x * al.x + (off.y - 6.5) * (off.y - 6.5)));
      totalEmissiveRadiance += vec3(1.0, 0.55, 0.24) * lp * 0.28 * uNight;`,
  });
}
export const treeMaterial = (leaf) => patch(std('#ffffff', 0.9, 0, { side: leaf ? THREE.DoubleSide : THREE.FrontSide }), { key: leaf ? 'leaf' : 'bark', pick: false, cut: false, body: leaf ? 'diffuseColor.rgb *= 0.75 + 0.5 * h21(floor(vW.xz * 2.0) + floor(vW.y * 2.0));' : '' });

// ---- residence interior: baked sky + lamp light, live sun on top ----
export function interior(tex, lm) {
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
  const t = (name, size, r) => make(std('#ffffff', r), { size, key: 'tile-' + name });
  const glow = (c, d, n) => p('#e9dfcb', 0.8, 0, 'glow' + d + n, `totalEmissiveRadiance += vec3(${c}) * mix(${d.toFixed(2)}, ${n.toFixed(2)}, uNight);`);
  const T = {
    s_floor: t('oak', 3.96, 0.38), s_cab: t('walnut', 2.4, 0.42), s_stone: t('marble', 3.2, 0.12), s_feature: t('travertine', 3.3, 0.5),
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
