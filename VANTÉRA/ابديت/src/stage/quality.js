// One place decides how much the 3D stage may spend. Everything else reads `quality.now`.
// Visitors can overrule it from the stage itself; their choice is remembered on this device.
export const TIERS = {
  ultra: { dpr: 2, minDpr: 1.2, shadow: 4096, cast: 'all', aa: 4, post: true, hd: true, physical: true, clouds: 5, stars: true, water: 'live', mirror: 0.6, rain: 5200, rings: true, trees: 2400, leafy: 260, crown: 3, city: 1560, traffic: 520, aniso: 16, floor: 34 },
  mid: { dpr: 1.5, minDpr: 1, shadow: 2048, cast: 'near', aa: 0, post: false, hd: false, physical: false, clouds: 3, stars: true, water: 'calm', mirror: 0, rain: 1600, rings: true, trees: 1100, leafy: 0, crown: 2, city: 1560, traffic: 0, aniso: 4, floor: 24 },
  low: { dpr: 1, minDpr: 0.7, shadow: 1024, cast: 'building', aa: 0, post: false, hd: false, physical: false, clouds: 0, stars: false, water: 'still', mirror: 0, rain: 240, rings: false, trees: 800, leafy: 0, crown: 1, city: 900, traffic: 0, aniso: 1, floor: 15 },
};
export const ORDER = ['low', 'mid', 'ultra'];

// Reads a WebGL renderer string. Browsers that hide the model ("Apple GPU", "or similar") still give the family.
export function classify(name = '') {
  const n = name.toLowerCase();
  if (!n || /swiftshader|llvmpipe|softpipe|software|basic render/.test(n)) return 'low';
  if (/adreno|mali|powervr|videocore|tegra|apple a\d/.test(n)) return 'low';
  if (/rtx|quadro|titan|gtx (9[6-9]0|1[06]\d0)|radeon (pro )?(rx|vii|w)|arc.{0,6}a[57]\d0|apple m\d+ (pro|max|ultra)/.test(n)) return 'ultra';
  if (/hd graphics (2|3|4|5)\d{2,3}\b|gma |geforce (gt )?[2-7]\d0m?\b|radeon hd/.test(n)) return 'low';
  return 'mid';
}
const cap = (a, b) => ORDER[Math.min(ORDER.indexOf(a), ORDER.indexOf(b))];

// Pure so it can be tested: what the device says → tier + the reason for it.
export function decide({ gpu, cores = 8, memory = 8, width = 1440, touch = false, calm = false, saver = false }) {
  let tier = classify(gpu), why = 'gpu';
  const limit = (t, w) => { const c = cap(tier, t); if (c !== tier) { tier = c; why = w; } };
  if (touch) limit(width < 1000 ? 'low' : 'mid', 'touch');
  if (width < 900) limit('low', 'screen'); if (cores <= 2 || memory <= 2) limit('low', 'memory'); else if (cores <= 4 || memory <= 4) limit('mid', 'memory');
  if (calm) limit('mid', 'motion'); if (saver) limit('low', 'saver');
  return { tier, why };
}

const keep = (area, k, v) => { try { const s = window[area]; if (v === undefined) return s.getItem(k); v === null ? s.removeItem(k) : s.setItem(k, v); } catch { /* storage is optional */ } return null; };

class RenderQualityManager extends EventTarget {
  mode = 'auto'; tier = 'mid'; why = 'gpu'; found = null;
  get now() { return TIERS[this.tier]; }
  start() {                                                    // asked on first use, so pages without a model never touch the GPU
    if (this.found) return this; const c = document.createElement('canvas'), gl = c.getContext('webgl2'); let gpu = '';
    if (gl) { const e = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    this.found = decide({ gpu, cores: navigator.hardwareConcurrency, memory: navigator.deviceMemory, width: innerWidth, touch: matchMedia('(pointer: coarse)').matches, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, saver: !!navigator.connection?.saveData });
    this.found.gpu = gpu; const saved = keep('localStorage', 'vantera-quality'), learned = keep('sessionStorage', 'vantera-quality-auto');
    if (TIERS[saved]) { this.mode = saved; this.tier = saved; this.why = 'choice'; } else { this.tier = TIERS[learned] ? cap(this.found.tier, learned) : this.found.tier; this.why = this.tier === this.found.tier ? this.found.why : 'speed'; }
    navigator.getBattery?.().then((b) => { if (this.mode === 'auto' && !b.charging && b.level <= 0.2 && this.tier !== 'low') this.move('low', 'saver'); }).catch(() => {});
    return this;
  }
  move(tier, why) { if (tier === this.tier && why === this.why) return; const from = this.tier; this.tier = tier; this.why = why; this.dispatchEvent(new CustomEvent('change', { detail: { from, tier, why } })); }
  choose(mode) {                                               // 'auto' or a tier, from the control on the stage
    this.mode = mode; keep('localStorage', 'vantera-quality', mode === 'auto' ? null : mode); if (mode === 'auto') keep('sessionStorage', 'vantera-quality-auto', null);
    mode === 'auto' ? this.move(this.found.tier, this.found.why) : this.move(mode, 'choice');
  }
  drop() {                                                     // frame rate stayed under the floor: one step down, for the rest of this visit
    const i = ORDER.indexOf(this.tier); if (this.mode !== 'auto' || i === 0) return false; keep('sessionStorage', 'vantera-quality-auto', ORDER[i - 1]); this.move(ORDER[i - 1], 'speed'); return true;
  }
}
export const quality = new RenderQualityManager();

// Watches the time between frames while something is moving. Resolution gives way first, then the tier.
export class Pace {
  constructor() { this.reset(); }
  reset(grace = 1.4) { this.grace = grace; this.t = 0; this.n = 0; this.slow = 0; this.long = 0; }
  // → 'sharper' never happens on its own; 'softer' = lower the resolution, 'drop' = the tier is too heavy
  tick(dt, floor) {
    if (this.grace > 0) { this.grace -= dt; return null; }                                      // shader compilation does not count
    if (dt > 0.5) { if (++this.long < 3) return null; this.long = 0; this.fps = 1 / dt; return 'drop'; } this.long = 0;   // one long frame is a pause, three in a row are a machine that cannot cope
    this.t += dt; this.n++; if (this.t < 0.75) return null; const fps = this.n / this.t, span = this.t; this.t = 0; this.n = 0; this.fps = fps;
    if (fps >= floor) { this.slow = Math.max(0, this.slow - span); return null; } this.slow += span; if (this.slow >= 3) { this.slow = 0; return 'drop'; } return this.slow >= 1.4 ? 'softer' : null;
  }
}
