// Water in three costs. live: moving ripples, Fresnel and a true mirror of the scene (Ultra). calm: the same surface reflecting the sky only, moving while the view moves (Mid).
// still: the flat glossy material in materials.js (Low).
import * as THREE from 'three';
import { U, AIR } from './materials.js';

const KIND = {                                                  // wave height, size of the longest wave (m), body colour deep → shallow, tiles, lamps under water
  sea: { amp: 0.20, len: 13, deep: '#04222e', shallow: '#1f8f94', tile: 0, glow: 0 },
  lake: { amp: 0.018, len: 4.5, deep: '#0a1a1c', shallow: '#16302f', tile: 0, glow: 0 },
  pool: { amp: 0.026, len: 2.4, deep: '#1b7f8c', shallow: '#49b7bd', tile: 0.30, glow: 1 },
};
export function waterMaterial(kind, q, mirror) {
  const k = KIND[kind];
  return new THREE.ShaderMaterial({
    uniforms: Object.assign(Object.create(null), U, { uAmp: { value: k.amp }, uLen: { value: k.len }, uDeep: { value: new THREE.Color(k.deep) }, uShallow: { value: new THREE.Color(k.shallow) }, uGlow: { value: k.glow }, uMirrorOn: { value: 0 }, uMirror: mirror?.tex ?? { value: null }, uMirrorM: mirror?.matrix ?? { value: new THREE.Matrix4() } }),
    vertexColors: kind === 'sea', side: THREE.FrontSide, fog: false,
    vertexShader: `varying vec3 vW; varying float vS; varying vec4 vM; uniform mat4 uMirrorM;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; ${kind === 'sea' ? 'vS = color.r;' : 'vS = 0.5;'} vM = uMirrorM * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vW; varying float vS; varying vec4 vM; uniform sampler2D uMirror; uniform vec3 uDeep, uShallow, uSunDir, uSunC; uniform float uSunI, uNight, uWet, uTime, uAmp, uLen, uGlow, uMirrorOn; ${AIR}
      float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      vec3 nd(vec2 p) { vec2 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.0-15.0)+10.0), du = 30.0*f*f*(f*(f-2.0)+1.0); float a = h2(i), b = h2(i+vec2(1,0)), c = h2(i+vec2(0,1)), d = h2(i+vec2(1,1)); return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y, du*(vec2(b-a, c-a)+(a-b-c+d)*u.yx)); }
      vec2 rings(vec2 p, float t) { vec2 g = vec2(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = floor(p) + vec2(x, y), r = vec2(h2(c), h2(c + 5.2)), d = p - c - r; float a = fract(t * 0.8 + h2(c + 9.1)), l = length(d), w = l - a * 0.9; g += d / max(l, 0.02) * sin(w * 30.0) * exp(-w * w * 130.0) * (1.0 - a); } return g; }
      void main(){
        vec3 e = cameraPosition - vW; float dist = length(e); vec3 V = e / dist; vec2 g = vec2(0.0); float wind = 1.0 + 0.8 * uWet, fr = 1.0 / uLen, am = uAmp, far = smoothstep(60.0, 900.0, dist);
        mat2 R = mat2(0.8, 0.6, -0.6, 0.8); vec2 p = vW.xz; for (int i = 0; i < ${kind === 'sea' ? 6 : 5}; i++) { float fade = 1.0 - smoothstep(0.35, 1.2, fr * max(fwidth(vW.x), fwidth(vW.z)) * 2.0); vec2 s = vec2(0.35, 0.22) * uTime * (0.5 + 0.35 * float(i)); vec3 n = nd(p * fr + s) + nd(p * fr * 1.07 - s.yx + 3.7); g += n.yz * am * fr * fade * (mod(float(i), 2.0) < 0.5 ? 1.0 : -1.0); p = R * p; fr *= 1.93; am *= 0.52; }
        g *= wind; if (uWet > 0.02 && dist < 90.0) g += rings(vW.xz * 1.7, uTime) * uWet * 0.20 * (1.0 - dist / 90.0);
        vec3 N = normalize(vec3(-g.x, 1.0, -g.y)); float c = max(dot(N, V), 0.0), F = 0.02 + 0.98 * pow(1.0 - c, 5.0); F *= mix(1.0, ${kind === 'sea' ? '0.46' : '0.62'}, far);
        vec3 rf = reflect(-V, N); rf.y = abs(rf.y)${kind === 'pool' ? '' : ' + (0.05 + 0.20 * far) * ' + (kind === 'sea' ? '1.0' : '0.4')}; rf = normalize(rf); vec3 sky = skyAt(rf), mir = sky;
        ${q.mirror && mirror ? 'vec2 mu = vM.xy / vM.w + N.xz * vec2(0.055, 0.085) * clamp(18.0 / dist, 0.18, 1.0) * 4.0 * clamp(uAmp * 9.0, 0.30, 1.0); vec4 m = texture2D(uMirror, clamp(mu, 0.002, 0.998)); mir = mix(sky, m.rgb, uMirrorOn * (1.0 - 0.7 * far));' : ''}
        // body: light that went in and came back, brighter over the shallows; tiles and moving caustics in the pools
        vec3 day = skyAt(vec3(0.0, 1.0, 0.0)) * 1.6 + uSunC * uSunI * max(uSunDir.y, 0.0) * 0.30; vec3 body = mix(uDeep, uShallow, smoothstep(0.0, 0.95, vS)) * day * 0.9;
        ${k.tile ? `vec2 tp = vW.xz - V.xz / max(V.y, 0.2) * 1.0 + g * 0.6; vec2 tg = abs(fract(tp / ${k.tile.toFixed(2)}) - 0.5); float ta = clamp(${k.tile.toFixed(2)} / (max(fwidth(tp.x), fwidth(tp.y)) * 9.0), 0.0, 1.0); body *= 1.0 - 0.20 * step(0.455, max(tg.x, tg.y)) * ta;
          float cs = 0.0; vec2 q2 = tp * 1.15; for (int i = 0; i < 3; i++) { vec3 z = nd(q2 + uTime * vec2(0.22, 0.13) * (float(i) - 1.0) * 1.7 + float(i) * 4.1); cs += abs(z.x - 0.5); q2 = R * q2 * 1.31; } cs = pow(clamp(1.0 - cs * 1.05, 0.0, 1.0), 5.0); body += uShallow * uSunC * uSunI * max(uSunDir.y, 0.0) * cs * 0.55 * (1.0 - far);
          body += vec3(0.05, 0.42, 0.46) * uGlow * uNight * (0.75 + 1.1 * cs);` : ''}
        vec3 H = normalize(V + uSunDir); float r2 = mix(0.0009, 0.006, far) + uWet * 0.002, nh = max(dot(N, H), 0.0), dd = nh * nh * (r2 - 1.0) + 1.0; vec3 glint = uSunC * uSunI * min(r2 / (3.14159 * dd * dd), 90.0) * 0.045 * step(0.0, uSunDir.y) * (1.0 - uVeil);
        vec3 col = mix(body, mir, F) + glint * F * 6.0; gl_FragColor = vec4(air(col, vW), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// The scene again, from below the surface, clipped at it. Only drawn when a mirror surface is in view.
export class Mirror {
  constructor(y) { this.y = y; this.tex = { value: null }; this.matrix = { value: new THREE.Matrix4() }; this.cam = new THREE.PerspectiveCamera(); this.rt = null; this.meshes = []; this.frustum = new THREE.Frustum(); }
  size(w, h) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: THREE.HalfFloatType, samples: 2 }); this.tex.value = this.rt.texture; }
  draw(renderer, scene, camera, hide = []) {
    if (!this.rt || !this.meshes.length) return; const y = this.y, c = this.cam; if (camera.position.y < y + 0.02) return;
    this.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (!this.meshes.some((m) => { m.geometry.boundingSphere ?? m.geometry.computeBoundingSphere(); return this.frustum.intersectsObject(m); })) return;
    const M = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1);                        // reflect across the water level …
    const flip = new THREE.Matrix4().makeScale(1, -1, 1); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; c.matrixWorld.copy(M).multiply(camera.matrixWorld).multiply(flip); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(camera.projectionMatrix); c.projectionMatrix.elements[9] *= -1;   // … and keep it a proper rotation
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y + 0.02).applyMatrix4(c.matrixWorldInverse), P = c.projectionMatrix, e = P.elements, q = new THREE.Vector4((Math.sign(pl.normal.x) + e[8]) / e[0], (Math.sign(pl.normal.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]), n = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); n.multiplyScalar(2 / n.dot(q)); e[2] = n.x; e[6] = n.y; e[10] = n.z + 1; e[14] = n.w; c.projectionMatrixInverse.copy(P).invert();
    this.matrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(P).multiply(c.matrixWorldInverse);
    const off = [...this.meshes, ...hide].filter((o) => o?.visible); off.forEach((o) => { o.visible = false; }); const was = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = need; off.forEach((o) => { o.visible = true; });
  }
  dispose() { this.rt?.dispose(); this.rt = null; this.tex.value = null; }
}
