// Tone: ACES Filmic, trimmed so a live frame sits next to the path-traced stills (measured, see tools/calibrate in the README).
// The Ultra tier also renders into a float buffer, blooms what is brighter than paper, and finishes with a vignette and a little grain.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export const TONE = { exposure: 0.72, saturation: 0.92, lift: 0.0, contrast: 1.0 };
export function useTone(renderer) {
  const chunk = THREE.ShaderChunk; if (!chunk.tonemapping_pars_fragment.includes('vantera')) chunk.tonemapping_pars_fragment = chunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\( vec3 color \) \{[^}]*\}/, `vec3 CustomToneMapping( vec3 color ) { /* vantera */
    color = ACESFilmicToneMapping( color ); float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ); color = mix( vec3( l ), color, ${TONE.saturation.toFixed(3)} );
    color = pow( max( color, 0.0 ), vec3( ${TONE.contrast.toFixed(3)} ) ) * ${(1 - TONE.lift).toFixed(4)} + ${TONE.lift.toFixed(4)}; return clamp( color, 0.0, 1.0 ); }`);
  renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = TONE.exposure;
}

class ScenePass extends Pass { constructor(paint) { super(); this.paint = paint; this.needsSwap = false; } render(renderer, write, read) { renderer.setRenderTarget(read); this.paint(read); } }
class FinishPass extends Pass {
  constructor() {
    super(); this.material = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tDiffuse: { value: null }, toneMappingExposure: { value: 1 }, vig: { value: 0.16 }, t: { value: 0 }, ar: { value: 1.6 } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float vig, t, ar;
        #include <tonemapping_pars_fragment>
        void main(){ vec3 c = texture2D(tDiffuse, u).rgb; vec2 p = (u - 0.5) * vec2(ar, 1.0) / max(ar, 1.0) * 2.0; c *= 1.0 - vig * smoothstep(0.35, 1.45, dot(p, p));
          c = CustomToneMapping(c); gl_FragColor = sRGBTransferOETF(vec4(c, 1.0)); float n = fract(sin(dot(gl_FragCoord.xy + t, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor.rgb += (n - 0.5) * 0.012; }` });
    this.quad = new FullScreenQuad(this.material);
  }
  render(renderer, write, read) { const m = this.material.uniforms; m.tDiffuse.value = read.texture; m.toneMappingExposure.value = renderer.toneMappingExposure; renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer); }
  dispose() { this.material.dispose(); this.quad.dispose(); }
}

export class Post {
  constructor(renderer, paint, samples) {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples }); this.composer = new EffectComposer(renderer, this.rt);
    this.composer.addPass(new ScenePass(paint)); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.62, 1); this.composer.addPass(this.bloom); this.finish = new FinishPass(); this.composer.addPass(this.finish);
  }
  size(w, h, dpr) { this.composer.setPixelRatio(dpr); this.composer.setSize(w, h); this.bloom.setSize(w * dpr * 0.5, h * dpr * 0.5); this.finish.material.uniforms.ar.value = w / h; }
  light(L, inside) { const n = L.night; this.bloom.strength = (0.04 + 0.15 * n + 0.05 * L.rain * n) * (inside ? 0.7 : 1); this.bloom.threshold = inside ? 1.5 : 1.7 - 0.6 * n; this.bloom.radius = 0.5 + 0.25 * L.rain; }
  draw(t) { this.finish.material.uniforms.t.value = t % 10; this.composer.render(); }
  dispose() { this.composer.passes.forEach((p) => p.dispose?.()); this.composer.dispose(); this.rt.dispose(); }
}
