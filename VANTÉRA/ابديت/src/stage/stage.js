// One real-time stage for every model on the site: loads the GLB, plants trees, builds the city,
// lights it by hour, season and weather, selects floors and residences, and walks inside.
// How much of that is drawn, and how, is set by the render tier (quality.js) and can change while it runs.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { lightAt } from './light.js';
import { SkyTable, dome } from './sky.js';
import { U, exterior, interior, cityMaterial, streetMaterial, treeMaterial } from './materials.js';
import { waterMaterial, Mirror } from './water.js';
import { Post, useTone } from './post.js';
import { SunPath } from './study.js';
import { Pace, TIERS } from './quality.js';
import { MODELS, ROOMS } from './models.js';

const V = (x, y, z) => new THREE.Vector3(x, z, -y);          // Blender metres (z up) → three (y up)
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const WATER = ['sea', 'water', 'pool'], GLASS = ['glass', 'darkglass', 'rail'], FLAT = [...GLASS, ...WATER, 'led', 'room', 'curtain', 'grass', 'scrub', 'sand'];
const TONES = ['#4e5a30', '#626d3a', '#3e4a28', '#6d6f45', '#56633a'];

export class Stage extends EventTarget {
  constructor(canvas, id, { models = '/models/', tier = 'mid', state = {} } = {}) {
    super();
    this.canvas = canvas; this.id = id; this.cfg = MODELS[id]; this.url = models; this.tier = tier; this.q = TIERS[tier];
    this.state = { hour: this.cfg.hour ?? 18.6, season: 'equinox', weather: 'clear', floor: null, unit: null, inside: false, room: null, split: null, ...state };
    this.wx = { cloud: this.state.weather === 'cloud' ? 1 : 0, rain: this.state.weather === 'rain' ? 1 : 0 };
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: tier !== 'low', powerPreference: tier === 'low' ? 'default' : 'high-performance' }));
    useTone(r); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
    this.pace = new Pace(); this.dpr = Math.min(devicePixelRatio || 1, this.q.dpr);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(this.cfg.fov ?? 34, 1, 0.08, 9000);
    const o = (this.orbit = new OrbitControls(this.camera, canvas));
    o.enableDamping = true; o.dampingFactor = 0.055; o.enableZoom = false; o.enablePan = false; o.rotateSpeed = 0.55;
    o.minPolarAngle = 0.12; o.maxPolarAngle = Math.PI * 0.495;
    canvas.style.touchAction = 'pan-y';                      // vertical swipes keep scrolling the page
    o.addEventListener('change', () => this.wake());
    this.clock = new THREE.Timer(); this.pmrem = new THREE.PMREMGenerator(r);
    this.lights(); this.look = { yaw: 0, pitch: 0, fov: 66, vy: 0, vp: 0 }; this.pointer();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas.parentElement);
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) { this.pace.reset(0.6); this.wake(); } }); this.io.observe(canvas);
    canvas.addEventListener('webglcontextlost', this.onLost = (e) => { e.preventDefault(); if (!this.dead) this.emit('lost'); });
    this.frame = this.frame.bind(this);
  }

  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  // the same live model can be shown in another place on the page: move its canvas, keep its context
  host(el) { if (this.canvas.parentElement === el) return; this.ro.disconnect(); el.prepend(this.canvas); this.ro.observe(el); this.resize(); }

  // ---------- set-up ----------
  lights() {
    const s = this.scene;
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(this.q.shadow, this.q.shadow);
    this.hemi = new THREE.HemisphereLight('#fff', '#444', 0.2); this.fill = new THREE.DirectionalLight('#8fa3c4', 0); this.fill.position.copy(V(-1, -1.4, 0.9));
    s.add(this.sun, this.sun.target, this.hemi, this.fill);
    this.rigs = [{ sky: new SkyTable(), env: null, key: '' }];                                                // a second rig exists only while day and night share the frame
    U.uSky.value = this.rigs[0].sky.rt.texture;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), dome(U, this.q)); this.sky.frustumCulled = false; this.sky.renderOrder = -10; s.add(this.sky);
    this.envScene = new THREE.Scene(); const floor = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial({ color: '#3d3a35', toneMapped: false })); floor.rotation.x = -Math.PI / 2; floor.position.y = -2; this.envFloor = floor;
    this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), dome(U, this.q, true)), floor);
  }

  async load(onProgress = () => {}) {
    const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), c = this.cfg, u = this.url;
    const sizes = {}; const glb = async (n) => {
      const res = await fetch(u + n + '.glb'); if (!res.ok) throw new Error(n + ' ' + res.status);
      const total = c.bytes?.[n] || +res.headers.get('content-length') || 1e6, rd = res.body.getReader(), parts = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; sizes[n] = Math.min(1, got / total); onProgress(Object.values(sizes).reduce((a, b) => a + b, 0) / need.length); }
      return L.parseAsync(await new Blob(parts).arrayBuffer(), '');
    };
    const need = [this.id === 'signature' ? 'residence' : c.model, ...(c.trees ? ['trees'] : [])]; need.forEach((n) => (sizes[n] = 0));
    const [main, trees, meta] = await Promise.all([glb(need[0]), c.trees ? glb('trees') : null, c.meta === false ? {} : fetch(u + c.model + '.json').then((r) => r.json())]);
    if (this.dead) return this; this.meta = meta; this.glb = glb;
    if (this.id === 'signature') await this.furnish(main);
    else {
      this.dress(main.scene); if (this.cfg.up) U.uUp.value.set(...this.cfg.up); else U.uUp.value.setScalar(1e4);
      if (c.plane) { const p = (this.plain = new THREE.Mesh(new THREE.CircleGeometry(8000, 48), exterior(this.q)(c.plane))); p.rotation.x = -Math.PI / 2; p.position.y = -1.4; this.scene.add(p); }
      if (trees) this.plant(trees.scene, meta.trees);
      if (meta.city) this.city(meta.city);
    }
    this.rainfall(); this.jump(c.views[c.start ?? 0]); this.tune(this.tier, true); this.applyLight(true);
    this.renderer.compile(this.scene, this.camera); this.visible ??= true; this.ready = true; this.wake();
    if (this.q.hd && !c.nohd) this.detail().catch((e) => console.info('Full-detail model skipped:', e.message));
    return this;
  }
  // assigns materials by name and swaps out whatever building stood here before
  dress(root) {
    const pick = exterior(this.q), old = this.building; this.waters = [];
    root.traverse((o) => { if (!o.isMesh) return; const n = (o.userData.mat ??= o.material.name); o.material = pick(n); o.castShadow = !FLAT.includes(n); o.receiveShadow = !GLASS.includes(n) && n !== 'sea'; if (GLASS.includes(n)) o.renderOrder = 2; if (WATER.includes(n)) this.waters.push(o); });
    this.building = root; this.scene.add(root); if (old && old !== root) { this.scene.remove(old); old.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
  }
  async detail() {                                             // the model the stills were rendered from, once the light one is already on screen
    const g = await this.glb(this.cfg.model + '.hd'); if (this.dead || this.tier !== 'ultra') return; this.dress(g.scene); this.fill_water(); this.hd = true; this.shadowDirty = true; this.pace.reset(2); this.emit('detail'); this.wake();
  }

  async plainModel() { const g = await this.glb(this.cfg.model); if (this.dead || this.q.hd || !this.hd) return; this.dress(g.scene); this.fill_water(); this.hd = false; this.shadowDirty = true; this.pace.reset(1.5); this.wake(); }   // stepping down gives the heavy geometry back

  // ---------- tiers ----------
  tune(tier, first = false) {
    const from = this.q, q = (this.q = TIERS[tier]); this.tier = tier; this.dpr = Math.min(devicePixelRatio || 1, q.dpr);
    const sh = this.sun.shadow; sh.mapSize.set(q.shadow, q.shadow); if (!first) { sh.map?.dispose(); sh.map = null; }
    if (!first && this.building) this.dress(this.building); if (this.plain) this.plain.material = exterior(q)(this.cfg.plane);
    if (!first && this.res) this.varnish();
    this.sky.material.dispose(); this.sky.material = dome(U, q);
    this.fill_water();
    if (this.forest) { const w = this.forest; w.far.forEach((m) => { m.count = Math.min(m.userData.n, Math.ceil((m.userData.n * Math.min(1, q.trees / w.total)))); m.castShadow = q.cast !== 'building'; }); if (w.crown) { w.crown.geometry = crownShape(q.crown); w.crown.material = treeMaterial('crown', q); } w.near.forEach((k) => k.meshes.forEach((m) => { m.visible = q.leafy > 0; })); w.last = null; }
    if (this.cityMesh) { this.cityMesh.count = Math.min(this.cityMesh.userData.within(q.city), this.cityMesh.userData.n); this.cityMesh.castShadow = q.cast === 'all'; this.cityMesh.receiveShadow = this.street.receiveShadow = q.cast !== 'building'; this.traffic(q.traffic); }
    this.rain.geometry.setDrawRange(0, q.rain * 2);
    this.post?.dispose(); this.post = q.post ? new Post(this.renderer, (rt) => this.paint(rt), q.aa) : null;
    this.renderer.setPixelRatio(this.dpr); this.resize(); if (!first) { this.shadowDirty = true; this.applyLight(true); if (this.id !== 'signature') (q.hd && !this.hd ? this.detail() : !q.hd && this.hd ? this.plainModel() : Promise.resolve()).catch(() => {}); this.pace.reset(2.5); this.emit('tier', tier); this.wake(); } return from;
  }
  fill_water() {                                               // which water this tier can afford, and which surface gets the mirror
    this.mirror?.dispose(); this.mirror = null; if (!this.waters?.length) return; const q = this.q; if (q.water === 'still') return;
    const lv = this.waters.map((m) => ({ m, n: m.userData.mat, y: level(m) })), main = lv.find((w) => w.n === (this.cfg.mirror ?? 'water')) ?? lv[0];
    if (q.mirror) { this.mirror = new Mirror(main.y); this.mirror.meshes = [main.m]; this.mirror.others = lv; this.fit(); }
    lv.forEach((w) => { w.m.material.dispose(); w.m.material = waterMaterial(w.n === 'water' ? 'lake' : w.n, q, this.mirror); w.m.receiveShadow = false; });
  }

  plant(src, list) {
    const order = list.map((t, i) => [t, (i * 0.61803398) % 1]).sort((a, b) => a[1] - b[1]).map((a) => a[0]), leafy = list.length < 700 && this.tier !== 'low', by = {};      // few trees: leafy ones everywhere; many: clipped crowns, leafy only near the camera
    order.forEach((t) => { const palm = t[0].startsWith('palm'); (by[palm ? 'palm' : leafy && !t[0].startsWith('bush') ? t[0] : 'crown'] ??= []).push(t); });
    const w = (this.forest = { far: [], near: [], total: list.length, crown: null, items: [] }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const place = (t, m = new THREE.Matrix4()) => m.compose(V(t[1], t[2], t[3]), Q.setFromAxisAngle(Y, t[5]), new THREE.Vector3(t[4], t[4], t[4])), tone = (n) => col.set(TONES[n % 5]).offsetHSL(0, 0, ((n * 7) % 10) / 160);
    const parts = (k) => { const p = []; src.getObjectByName(k)?.traverse((o) => { if (o.isMesh) { o.updateWorldMatrix(true, false); p.push([o.geometry, o.material.name === 'bark' ? 'bark' : 'leaf', o.matrixWorld.clone()]); } }); return p; };
    for (const [k, a] of Object.entries(by)) for (const [g, kind, base] of k === 'crown' ? [[crownShape(this.q.crown), 'crown', new THREE.Matrix4()]] : parts(k)) {
      const im = new THREE.InstancedMesh(g, treeMaterial(kind, this.q), a.length); a.forEach((t, n) => { im.setMatrixAt(n, place(t, M).multiply(base)); im.setColorAt(n, kind === 'bark' ? col.set('#4d4033') : tone(n)); });
      im.userData.n = a.length; im.castShadow = true; im.receiveShadow = false; im.frustumCulled = false; this.scene.add(im); w.far.push(im); if (k === 'crown') { w.crown = im; w.items = a; }
    }
    if (w.crown) for (const k of new Set(w.items.map((t) => t[0]))) {                                          // pools of leafy trees that follow the camera on Ultra
      const cap = TIERS.ultra.leafy, meshes = parts(k).map(([g, kind, base]) => { const im = new THREE.InstancedMesh(g, treeMaterial(kind, TIERS.ultra), cap); im.count = 0; im.userData = { base, kind }; im.castShadow = false; im.frustumCulled = false; im.setColorAt(0, col); this.scene.add(im); return im; }); if (meshes.length) w.near.push({ k, meshes });
    }
    w.place = place; w.tone = tone;
  }
  grow() {                                                     // nearest crowns become real trees; runs only after the camera has moved a few metres
    const w = this.forest, q = this.q, p = this.camera.position; if (!w?.crown || !q.leafy || (w.last && w.last.distanceToSquared(p) < 36)) return; w.last = p.clone();
    const n = w.crown.count, d = []; for (let i = 0; i < n; i++) { const t = w.items[i], x = t[1] - p.x, z = -t[2] - p.z, y = t[3] - p.y, r = x * x + y * y + z * z; if (r < 170 * 170) d.push([r, i]); } d.sort((a, b) => a[0] - b[0]); d.length = Math.min(d.length, q.leafy);
    const M = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0); (w.gone ?? []).forEach((i) => w.crown.setMatrixAt(i, w.place(w.items[i], M))); w.gone = d.map((x) => x[1]).filter((i) => w.near.some((k) => k.k === w.items[i][0])); w.gone.forEach((i) => w.crown.setMatrixAt(i, zero)); w.crown.instanceMatrix.needsUpdate = true;
    w.near.forEach(({ k, meshes }) => { const mine = w.gone.filter((i) => w.items[i][0] === k); meshes.forEach((m) => { m.count = mine.length; mine.forEach((i, j) => { m.setMatrixAt(j, w.place(w.items[i], M).multiply(m.userData.base)); m.setColorAt(j, m.userData.kind === 'bark' ? new THREE.Color('#4d4033') : w.tone(i)); }); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }); });
  }

  city(list) {
    const a = list.map((b) => [Math.hypot(b[0], b[1]), b]).filter((b) => b[0] < TIERS.ultra.city).sort((x, y) => x[0] - y[0]), g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(g, cityMaterial(), a.length), M = new THREE.Matrix4(), q = new THREE.Quaternion();
    a.forEach(([, b], i) => { M.compose(V(b[0], b[1], 0), q, new THREE.Vector3(b[2], b[4], b[3])); im.setMatrixAt(i, M); im.setColorAt(i, new THREE.Color(b[5], b[6], b[7])); });
    const m = im.material, o = m.onBeforeCompile; m.onBeforeCompile = (s) => { o(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', ''); };
    im.userData = { n: a.length, within: (R) => { const i = a.findIndex((b) => b[0] > R); return i < 0 ? a.length : i; } }; im.frustumCulled = false; this.scene.add(im); this.cityMesh = im;
    const p = (this.street = new THREE.Mesh(new THREE.CircleGeometry(6000, 48), streetMaterial())); p.rotation.x = -Math.PI / 2; p.position.y = -0.45; this.scene.add(p);
  }
  traffic(n) {                                                 // headlights and tail lights running along the street grid after dark
    if (!n || reduced.matches) { if (this.cars) this.cars.visible = false; return; } if (this.cars) { this.cars.visible = true; return; }
    const p = new Float32Array(n * 3), d = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const along = i % 2, dir = Math.random() < 0.5 ? 1 : -1, k = Math.round((Math.random() - 0.5) * (along ? 14 : 17)); p.set([Math.random(), 0.9, 0], i * 3); d.set([along, (k + 0.5) * (along ? 112 : 92) + dir * 2.4 * (along ? 1 : -1), dir, 7 + Math.random() * 7], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('lane', new THREE.BufferAttribute(d, 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uNight: U.uNight, h: { value: 800 } },
      vertexShader: 'attribute vec4 lane; uniform float uTime, h; varying vec3 c; void main(){ float s = (fract(position.x + uTime * lane.w * lane.z / 1700.0) - 0.5) * 1700.0; vec3 w = lane.x > 0.5 ? vec3(lane.y, 0.7, s) : vec3(s, 0.7, lane.y), f = lane.x > 0.5 ? vec3(0.0, 0.0, lane.z) : vec3(lane.z, 0.0, 0.0); vec4 v = viewMatrix * vec4(w, 1.0); float to = dot(normalize(cameraPosition - w), f); c = (to > 0.0 ? vec3(1.0, 0.86, 0.66) * (0.5 + 1.6 * to) : vec3(1.0, 0.10, 0.05) * 0.8) * (1.0 - smoothstep(500.0, 1100.0, -v.z)); gl_Position = projectionMatrix * v; gl_PointSize = clamp(2.6 * h / -v.z, 1.0, 9.0); }',
      fragmentShader: 'varying vec3 c; uniform float uNight; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(c * smoothstep(1.0, 0.1, r) * smoothstep(0.55, 1.0, uNight) * 1.6, 1.0);\n#include <colorspace_fragment>\n}' });
    this.cars = new THREE.Points(g, m); this.cars.frustumCulled = false; this.cars.renderOrder = 4; this.scene.add(this.cars);
  }

  rainfall() {
    const n = TIERS.ultra.rain, p = new Float32Array(n * 6), s = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = Math.random() - 0.5, y = Math.random(), z = Math.random() - 0.5; p.set([x, y, z, x, y, z], i * 6); s.set([0, 1], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(s, 1));
    this.rainU = { t: { value: 0 }, box: { value: 120 }, c: { value: new THREE.Vector3() }, o: { value: 0 }, col: { value: new THREE.Color('#b9c0c4') } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.rainU,
      vertexShader: 'attribute float e; uniform float t, box; uniform vec3 c; varying float a; void main(){ vec3 p = position; p.y = fract(p.y - t * 1.1); vec3 w = p * vec3(box, box * 0.7, box); vec2 f = mod(w.xz - c.xz, box) - box * 0.5; w = vec3(c.x + f.x, c.y - box * 0.3 + w.y + e * box * 0.016, c.z + f.y); w.x += e * 0.10 * box / 100.0; float l = length(f) / (box * 0.5); a = (0.15 + 0.85 * e) * (1.0 - smoothstep(0.55, 1.0, l)) * (box < 60.0 ? step(13.0, length(f)) : 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }',
      fragmentShader: 'uniform float o; uniform vec3 col; varying float a; void main(){ gl_FragColor = vec4(col, o * a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.rain = new THREE.LineSegments(g, m); this.rain.frustumCulled = false; this.rain.visible = false; this.rain.renderOrder = 5; this.scene.add(this.rain);
  }

  async furnish(gltf) {
    const u = this.url, q = this.q, T = new THREE.TextureLoader(), get = (n, tile) => T.loadAsync(u + n).then((t) => { t.flipY = !!tile; t.colorSpace = THREE.NoColorSpace; if (tile) { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = q.aniso; } else t.channel = 1; return t; });
    gltf ??= await this.glb('residence');
    const [day, night, meta, oak, walnut, marble, travertine] = await Promise.all([get('lm_day.webp'), get('lm_night.webp'), fetch(u + 'residence.json').then((r) => r.json()), get('tex/oak.webp', 1), get('tex/walnut.webp', 1), get('tex/marble.webp', 1), get('tex/travertine.webp', 1)]);
    this.lmScale = meta; this.tex = [{ oak, walnut, marble, travertine }, { day, night }];
    const g = (this.res = new THREE.Group()); g.add(gltf.scene); this.varnish();
    this.scene.add(g); if (this.id === 'signature') { this.seat(0, 0, true); this.openLid(true); }
    return g;
  }
  varnish() {
    const pick = interior(...this.tex, this.q); this.lids = []; for (const t of Object.values(this.tex[0])) t.anisotropy = this.q.aniso;
    this.res.traverse((o) => { if (!o.isMesh) return; const n = (o.userData.mat ??= o.material.name); o.material = pick(n); o.castShadow = !['glassclear', 'rail', 'drape', 'cove', 'spot'].includes(n); o.receiveShadow = !['glassclear', 'rail'].includes(n); if (['ceil', 'cove', 'spot'].includes(n)) this.lids.push(o); if (n === 'glassclear' || n === 'rail') o.renderOrder = 3; });
  }

  // place the furnished residence behind the façade of a chosen floor and arm
  seat(floor, unit) {
    const g = this.res, m = this.meta;
    if (this.id === 'signature') { g.position.copy(V(-11.6, -6, 0)); g.rotation.y = 0; }
    else { const o = [[-18, -18], [18, -18], [18, 18], [-18, 18]][unit], y = m.z0 + floor * m.fh; g.position.copy(V(o[0], o[1], y + 0.12)); g.rotation.y = (unit * Math.PI) / 2; }
    g.visible = true; g.updateMatrixWorld(true); U.uInv.value.copy(g.matrixWorld).invert();
    if (this.id !== 'signature') { const b = this.unitRect(unit, 1.3), y = m.z0 + floor * m.fh; U.uCut.value.set(b.x, b.y, b.z, b.w); U.uCutY.value.set(y + 0.05, y + m.fh - 0.04, 1); }
  }
  openLid(open) { this.lids.forEach((o) => { o.visible = !open; }); this.shadowDirty = true; this.wake(); }

  // ---------- floors and residences ----------
  unitRect(k, out = 0.9) {                                    // arm footprint in world x/z
    const r = [[-18 - out, 5.4, -18 - out, -6.05], [6.05, 18 + out, -18 - out, 5.4], [-5.4, 18 + out, 6.05, 18 + out], [-18 - out, -6.05, -5.4, 18 + out]][k];
    return new THREE.Vector4(r[0], r[1], -r[3], -r[2]);
  }
  topOf(unit) { return this.meta.arms ? this.meta.arms[unit] : this.meta.floors; }
  select(floor, unit = null) {
    const s = this.state, m = this.meta; s.floor = floor; s.unit = unit;
    if (floor == null) { this.tween('pick', U.uFloor.value.z, 0, 450, (v) => (U.uFloor.value.z = v)); this.emit('select'); return; }
    U.uFloor.value.x = m.z0 + floor * m.fh - 0.25; U.uFloor.value.y = m.z0 + (floor + 1) * m.fh - 0.3; U.uUnitOn.value = unit == null || !m.arms ? 0 : 1; if (unit != null && m.arms) U.uUnit.value.copy(this.unitRect(unit));
    this.tween('pick', U.uFloor.value.z, 1, 350, (v) => (U.uFloor.value.z = v)); this.emit('select'); this.wake();
  }
  pick(e) {
    if (!this.building || !this.cfg.floors) return; const b = this.canvas.getBoundingClientRect(), r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), this.camera);
    const hit = r.intersectObject(this.building, true)[0]; const m = this.meta; if (!hit) return; const f = Math.floor((hit.point.y - m.z0 + 0.3) / m.fh), p = hit.point;
    if (f < 0 || Math.hypot(p.x, p.z) > (this.cfg.radius ?? 32)) return; let u = null;
    if (m.arms) u = [0, 1, 2, 3].find((k) => { const q = this.unitRect(k, 1.4); return p.x > q.x && p.x < q.y && p.z > q.z && p.z < q.w; }) ?? null;
    this.select(Math.min(f, m.floors - 1), u); this.emit('pick');
  }

  // ---------- light ----------
  setHour(h) { this.state.hour = h; this.applyLight(); }
  setSeason(s) { this.state.season = s; this.path?.set(s); this.applyLight(true); }
  setWeather(w) { this.state.weather = w; const a = { ...this.wx }, b = { cloud: w === 'cloud' ? 1 : 0, rain: w === 'rain' ? 1 : 0 }; this.tween('wx', 0, 1, 1400, (t) => { this.wx.cloud = a.cloud + (b.cloud - a.cloud) * t; this.wx.rain = a.rain + (b.rain - a.rain) * t; this.applyLight(); }); }
  applyLight(force) {
    const s = this.state, L = lightAt(s.hour, s.season, this.wx.cloud, this.wx.rain); this.expose(this.rigs[0], L, force); this.L = L; this.shadowDirty = true; this.path?.move(L);
    if (s.split != null) this.pair(force); this.put(this.rigs[0]); this.emit('light', L); this.wake();
  }
  // bake one rig: sky table, then the reflections made from it
  expose(rig, L, force) {
    rig.L = L; const key = [L.el, L.veil, L.az].map((x) => x.toFixed(2)).join(); if (key !== rig.tableKey) { rig.tableKey = key; rig.sky.bake(this.renderer, L); }
    const ek = `${Math.round(L.el * 0.7)}|${Math.round(L.cloud * 3)}|${Math.round(L.rain * 3)}|${Math.round(L.az / 14)}|${this.tier}`;
    if (force || ek !== rig.key) { rig.key = ek; this.sunUniforms(rig); this.envFloor.material.color.copy(L.horizon).multiplyScalar(0.36).add(new THREE.Color(0.012, 0.009, 0.007).multiplyScalar(L.night)); const old = rig.env; rig.env = this.pmrem.fromScene(this.envScene, 0.015, 0.1, 100); old?.dispose(); }
  }
  sunUniforms({ L, sky }) { U.uSky.value = sky.rt.texture; U.uSunDir.value.copy(L.dir); U.uSunH.value.set(L.dir.x, L.dir.z).normalize(); U.uSunC.value.copy(L.sunC); U.uSunI.value = L.sunI; U.uVeil.value = L.veil; U.uNight.value = L.night; U.uAirT.value.copy(L.airT); U.uWet.value = L.rain; U.uLamp.value = this.cfg.lamps ?? 1; U.uPlain.value = this.id === 'signature' && !this.state.inside ? 1 : 0; }
  // hand a baked rig to the lamps and the shared uniforms
  put(rig) {
    const L = rig.L, c = this.cfg, inn = this.state.inside || this.id === 'signature', moon = c.moon ?? 1; this.sunUniforms(rig);
    this.sun.color.copy(L.sunC); this.sun.intensity = L.sunI * (inn ? 1.15 : 1);
    this.hemi.color.copy(L.zenith).lerp(L.horizon, 0.4); this.hemi.groundColor.copy(L.horizon).multiplyScalar(0.3); this.hemi.intensity = inn ? 0.4 : 0.35 + (1.3 + 1.2 * moon) * L.dark; this.fill.intensity = (inn ? 0.2 : 0.55 * moon) * L.dark;
    const d = (c.haze ?? 0.0006) * (1 + 4.2 * L.rain + 0.7 * L.cloud); U.uFog.value.set(d, L.rain > 0.3 ? 220 : c.falloff ?? 120, 0, 0.97); const dawn = c.mist ? Math.exp(-(((L.el - 7) / 9) ** 2)) * (L.az < 180 ? 1 : 0.15) * (1 - L.rain) : 0; U.uMist.value.set((c.mist?.[0] ?? 0) * dawn, c.mist?.[1] ?? 42); if (dawn) U.uAirT.value.lerp(new THREE.Color(0.98, 0.90, 0.86), dawn * 0.75);
    if (this.lmScale) { const day = 1 - L.night, tint = L.horizon.clone(); tint.multiplyScalar(1 / Math.max(0.02, tint.r * 0.3 + tint.g * 0.5 + tint.b * 0.2)); U.uLmDay.value = this.lmScale.day * 1.9 * (0.03 + 0.97 * day) * (1 - 0.35 * L.veil); U.uLmTint.value.copy(tint).lerp(new THREE.Color(1.04, 1, 0.94), 0.72); U.uLmNight.value = this.lmScale.night * (0.12 + 0.68 * L.night); U.uEnvIn.value = 0.35 + 0.3 * day; }
    if (this.rain) { this.rain.visible = L.rain > 0.02; this.rainU.o.value = L.rain * 0.75; this.rainU.col.value.copy(L.horizon).multiplyScalar(1.5).add(new THREE.Color(0.05, 0.045, 0.04)); }
    this.scene.environment = rig.env.texture; this.scene.environmentIntensity = inn ? 0.9 : 0.95; this.post?.light(L, inn);
  }
  // day and night of the same model in one frame, either side of a line
  pair(force) {
    const s = this.state, L = this.L, other = L.night < 0.5 ? (s.season === 'summer' ? 20.6 : 19.4) : 14; this.rigs[1] ??= { sky: new SkyTable(), env: null, key: '' };
    this.expose(this.rigs[1], lightAt(other, s.season, this.wx.cloud, this.wx.rain), force); this.sides = L.night < 0.5 ? [this.rigs[0], this.rigs[1]] : [this.rigs[1], this.rigs[0]];
  }
  setSplit(x) { const was = this.state.split; this.state.split = x; if (x != null && was == null) { this.pair(true); this.put(this.rigs[0]); this.emit('split', this.sides.map((r) => r.L.hour)); this.shadowDirty = true; } if (x == null && was != null) { this.put(this.rigs[0]); this.emit('split', null); this.shadowDirty = true; } this.wake(); }
  shadows() {
    const L = this.state.split != null ? this.sides[0].L : this.L, c = this.cfg, inn = this.state.inside, sig = this.id === 'signature', wide = this.path?.group.visible ? 1.9 : 1, sp = sig ? 20 : inn ? 24 : (c.shadow ?? 170) * wide;
    const at = inn ? this.res.localToWorld(V(11.5, 6, 1)) : sig ? new THREE.Vector3() : V(...(c.shadowAt ?? [0, 0, 60])), k = this.sun.shadow.camera; this.sun.target.position.copy(at); const deep = sp * 2.2 + 60, D = deep + 40; this.sun.position.copy(at).addScaledVector(L.dir, D);      // a shallow box keeps the depth steps, and so the light leaks, small
    k.left = k.bottom = -sp; k.right = k.top = sp; k.near = D - deep; k.far = D + deep; k.updateProjectionMatrix(); this.sun.shadow.normalBias = sp > 40 ? sp / 340 : 0.03; this.sun.shadow.bias = sp > 40 ? -0.0006 : -0.00005; this.sun.shadow.radius = this.tier === 'ultra' ? 1.6 : 1; return L.sunI > 0.02;
  }
  study(on) { if (on) { this.path ??= new SunPath(this); this.path.set(this.state.season); this.path.move(this.L); } if (this.path) this.path.group.visible = !!on; this.shadowDirty = true; this.wake(); }

  // ---------- camera ----------
  jump(v) { this.camera.position.copy(V(...v.at)); this.orbit.target.copy(V(...v.to)); this.fov(v.fov ?? this.cfg.fov ?? 34); this.limits(v); this.orbit.update(); }
  limits(v) { this.orbit.maxPolarAngle = v.low ? Math.PI * 0.6 : Math.PI * 0.495; }
  fov(f) {                                                     // narrow screens and covered edges both need a wider lens to keep the subject whole
    const a = this.camera.aspect, h = this.canvas.clientHeight || 800, clear = this.pad && !this.state.inside && !this.shift ? 1 / (1 - (0.8 * this.pad) / h) : 1, k = (a < 1 ? Math.min(1.75, 1 / a ** 0.62) : 1) * clear; this.camera.userData.f = f; this.camera.fov = (2 * Math.atan(Math.tan((f * Math.PI) / 360) * k) * 180) / Math.PI; this.camera.updateProjectionMatrix();
  }
  view(i, ms = 2200) {
    const v = typeof i === 'number' ? this.cfg.views[i] : i; const p0 = this.camera.position.clone(), t0 = this.orbit.target.clone(), p1 = V(...v.at), t1 = V(...v.to), f0 = this.camera.userData.f, f1 = v.fov ?? this.cfg.fov ?? 34; this.limits({ low: true });
    const a = p0.clone().sub(t0), b = p1.clone().sub(t1), A = new THREE.Spherical().setFromVector3(a), B = new THREE.Spherical().setFromVector3(b); let d = B.theta - A.theta; d = ((d + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return this.tween('cam', 0, 1, ms, (t) => { this.orbit.target.lerpVectors(t0, t1, t); this.camera.position.setFromSpherical(new THREE.Spherical(A.radius * (B.radius / A.radius) ** t, A.phi + (B.phi - A.phi) * t, A.theta + d * t)).add(this.orbit.target); this.fov(f0 + (f1 - f0) * t); this.camera.lookAt(this.orbit.target); }).then(() => this.limits(v));
  }
  zoom(k) { if (this.state.inside) { this.look.fov = Math.min(80, Math.max(34, this.look.fov * (k > 1 ? 1.12 : 0.89))); this.wake(); return; } const o = this.orbit, d = this.camera.position.clone().sub(o.target), L = Math.min(this.cfg.far ?? 900, Math.max(this.cfg.near ?? 60, d.length() * k)); const a = d.length(); this.tween('zoom', a, L, 500, (v) => { this.camera.position.copy(o.target).add(d.clone().setLength(v)); }); }
  nudge(dx, dy) { if (this.state.inside) { this.look.yaw -= dx * 0.12; this.look.pitch = Math.max(-0.9, Math.min(0.9, this.look.pitch - dy * 0.08)); this.wake(); return; } const o = this.orbit, s = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(o.target)); s.theta -= dx * 0.12; s.phi = Math.max(o.minPolarAngle, Math.min(o.maxPolarAngle, s.phi + dy * 0.07)); this.camera.position.setFromSpherical(s).add(o.target); o.update(); this.wake(); }

  async enter(floor, unit, room = 'living') {
    if (!this.res) { this.emit('busy', true); await this.furnish(); this.emit('busy', false); }
    const c = this.camera, first = this.id === 'signature'; this.seat(floor, unit); if (!first) this.select(null); this.orbit.enabled = false;
    // drift to the window, then through it
    const r = ROOMS[room], eye = this.res.localToWorld(V(...r.at)), aim = this.res.localToWorld(V(...r.to)), door = this.res.localToWorld(first ? V(8, -14, 9) : V(7, -11, 2.4)), p0 = c.position.clone(), q0 = c.quaternion.clone(), f0 = c.fov;
    const m = new THREE.Matrix4(), q1 = new THREE.Quaternion().setFromRotationMatrix(m.lookAt(door, eye, c.up)), q2 = new THREE.Quaternion().setFromRotationMatrix(m.lookAt(eye, aim, c.up));
    await this.tween('cam', 0, 1, 1900, (t) => { c.position.lerpVectors(p0, door, t); c.quaternion.slerpQuaternions(q0, q1, Math.min(1, t * 1.3)); c.fov = f0 + (this.lookFov() - f0) * t; c.updateProjectionMatrix(); });
    this.state.inside = true; this.state.room = room; this.frameUp(); this.lids.forEach((o) => { o.visible = true; }); this.applyLight(true); this.emit('inside', true);
    this.face(eye, aim); this.emit('room', room);
    await this.tween('cam', 0, 1, 1700, (t) => { c.position.lerpVectors(door, eye, t); c.quaternion.slerpQuaternions(q1, q2, t); }); this.wake();
  }
  lookFov() { return this.camera.aspect < 1 ? Math.min(86, this.look.fov * 1.22) : this.look.fov; }
  face(from, to) { const d = to.clone().sub(from).normalize(); this.look.yaw = Math.atan2(-d.x, -d.z); this.look.pitch = Math.asin(d.y); }
  async go(room) {
    const r = ROOMS[room], c = this.camera, eye = this.res.localToWorld(V(...r.at)), aim = this.res.localToWorld(V(...r.to)), p0 = c.position.clone(), y0 = this.look.yaw, x0 = this.look.pitch; const d = aim.clone().sub(eye).normalize(), y1 = Math.atan2(-d.x, -d.z), x1 = Math.asin(d.y); let dy = ((y1 - y0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    this.state.room = room; this.emit('room', room);
    const via = r.via && this.res.localToWorld(V(...r.via)); const path = new THREE.CatmullRomCurve3(via && p0.distanceTo(eye) > 4 ? [p0, via, eye] : [p0, eye]);
    await this.tween('cam', 0, 1, 1800, (t) => { path.getPoint(t, c.position); this.look.yaw = y0 + dy * t; this.look.pitch = x0 + (x1 - x0) * t; });
  }
  async exit() {
    this.state.inside = false; this.state.room = null; this.frameUp(); this.orbit.enabled = true; this.look.fov = 66; U.uCutY.value.z = this.id === 'signature' ? 0 : 1; this.emit('inside', false);
    if (this.id === 'signature') this.openLid(true); this.applyLight(true); const v = this.cfg.views[this.cfg.start ?? 0]; this.orbit.target.copy(this.res.localToWorld(V(11, 5, 1))); await this.view(v, 2400); if (this.id !== 'signature') { U.uCutY.value.z = 0; this.res.visible = false; } this.wake();
  }

  pointer() {
    let d = null; const c = this.canvas, on = (e, f, o) => { c.addEventListener(e, f, o); (this.off ??= []).push(() => c.removeEventListener(e, f, o)); };
    on('pointerdown', (e) => { d = { x: e.clientX, y: e.clientY, X: e.clientX, Y: e.clientY, id: e.pointerId }; this.look.vy = this.look.vp = 0; if (this.state.inside) c.setPointerCapture(e.pointerId); this.emit('touch'); });
    on('pointermove', (e) => { if (!d || !this.state.inside || e.pointerId !== d.id) return; const k = (this.lookFov() / 60 / 420) * 1.1, dx = (e.clientX - d.x) * k, dy = (e.clientY - d.y) * k; this.turn(dx, dy); this.look.vy = this.look.vy * 0.6 + dx * 24; this.look.vp = this.look.vp * 0.6 + dy * 24; d.x = e.clientX; d.y = e.clientY; d.t = performance.now(); this.wake(); });
    const up = (e) => { if (d && this.state.inside && performance.now() - (d.t ?? 0) > 80) this.look.vy = this.look.vp = 0; if (d && Math.hypot(e.clientX - d.X, e.clientY - d.Y) < 6 && !this.state.inside && e.type === 'pointerup') this.pick(e); d = null; };
    on('pointerup', up); on('pointercancel', up);
    on('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); this.zoom(e.deltaY > 0 ? 1.08 : 0.92); }, { passive: false });
    on('keydown', (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); this.nudge(...k); } else if (e.key === '+' || e.key === '=') this.zoom(0.85); else if (e.key === '-') this.zoom(1.18); });
  }
  turn(dx, dy) { this.look.yaw += dx; this.look.pitch = Math.max(-1, Math.min(1, this.look.pitch + dy)); }

  // ---------- loop: draws only while something changes, and slowly when only the water or the traffic does ----------
  tween(name, a, b, ms, fn) { (this.tw ??= new Map()).get(name)?.done(); if (reduced.matches && name === 'cam') ms = 1; return new Promise((done) => { this.tw.set(name, { a, b, ms: Math.max(1, ms), t: 0, fn, done }); this.wake(); }); }
  ambient() { if (reduced.matches || !this.L) return false; const q = this.q, out = !this.state.inside; return this.rain.visible || (q.water === 'live' && out && this.waters?.length > 0) || (q.traffic > 0 && out && this.L.night > 0.6 && !!this.cars); }
  wake() { this.awake = 5; if (!this.raf && !this.drawing && this.visible !== false) { this.clock.update(); this.raf = requestAnimationFrame(this.frame); } }
  frame() {
    this.raf = 0; if (!this.ready || this.visible === false || this.dead) return; this.drawing = true;        // waking from inside a frame must not start a second loop
    this.clock.update(); this.owed = (this.owed ?? 0) + this.clock.getDelta(); const amb = this.ambient(), busy = this.awake > 0 || this.tw?.size > 0;
    if (!busy && amb && this.owed < 0.03 && !this.rain.visible) { this.drawing = false; this.raf = requestAnimationFrame(this.frame); return; }
    const raw = this.owed, dt = Math.min(0.25, raw); this.owed = 0; U.uTime.value += dt;
    this.tw?.forEach((w, n) => { w.t = Math.min(1, w.t + (dt * 1000) / w.ms); w.fn(w.a + (w.b - w.a) * ease(w.t)); if (w.t >= 1) { this.tw.delete(n); w.done(); } });
    const c = this.camera, l = this.look; if (this.state.inside && (Math.abs(l.vy) > 0.01 || Math.abs(l.vp) > 0.01)) { this.turn(l.vy * dt, l.vp * dt); const k = Math.exp(-5.5 * dt); l.vy *= k; l.vp *= k; this.awake = Math.max(this.awake, 2); }
    if (this.state.inside && !this.tw?.has('cam')) this.applyLook(); else if (this.state.inside && this.tw.has('cam') && this.state.room && this.lookReady) this.applyLook(); else if (!this.state.inside && this.orbit.enabled) this.orbit.update();
    if (this.rain.visible) { this.rainU.t.value += dt; this.rainU.c.value.copy(c.position); this.rainU.box.value = this.state.inside ? 46 : 92; if (reduced.matches) this.rainU.t.value = 0.3; }
    const near = this.state.inside ? 0.08 : Math.max(0.3, c.position.distanceTo(this.orbit.target) * 0.012); if (Math.abs(near / c.near - 1) > 0.05) { c.near = near; c.updateProjectionMatrix(); }   // thin layers (water over gravel) need the depth precision
    this.grow(); this.draw(raw); this.emit('frame');
    this.drawing = false; if (--this.awake > 0 || this.tw?.size || this.ambient()) this.raf = requestAnimationFrame(this.frame);
  }
  draw(dt = 0.016) {
    const r = this.renderer; r.info.reset(); if (this.shadowDirty) { this.shadowDirty = false; r.shadowMap.needsUpdate = this.shadows(); this.sun.castShadow = true; }
    this.scene.updateMatrixWorld(); this.camera.updateMatrixWorld();
    if (this.mirror && this.state.split != null) this.mirror.others.forEach((w) => { w.m.material.uniforms.uMirrorOn.value = 0; });      // one mirror cannot hold two skies: each half reflects its own
    else if (this.mirror && !this.state.inside) { this.aim(); this.mirror.draw(r, this.scene, this.camera, [this.rain, this.cars, this.path?.group].filter(Boolean)); }
    if (this.post) this.post.draw(U.uTime.value); else { r.setRenderTarget(null); this.paint(null); }
    const w = this.visible !== false && this.pace.tick(dt, this.q.floor); if (w === 'softer') this.soften(); else if (w === 'drop') this.emit('slow', this.pace.fps);
  }
  aim() { const m = this.mirror; m.others.forEach((w) => { w.m.material.uniforms.uMirrorOn.value = Math.abs(w.y - m.y) < 0.15 ? 1 : 0; }); if (m.others.length < 2) return; const p = this.camera.position, near = this.cfg.mirror === 'sea' && m.others.filter((w) => w.n === 'pool' && Math.abs(p.y - w.y) < 14 && Math.hypot(p.x, p.z) < 60)[0] || m.others.find((w) => w.n !== 'pool'); if (near && near.y !== m.y) { m.y = near.y; m.meshes = [near.m]; this.aim(); } }
  paint(rt) {
    const r = this.renderer, x = this.state.split; if (x == null) return r.render(this.scene, this.camera);
    const W = rt ? rt.width : r.domElement.width, H = rt ? rt.height : r.domElement.height, at = Math.round(W * x), k = rt ? 1 : r.getPixelRatio();
    const pen = rt ?? { scissor: { set: (a, b, c, d) => r.setScissor(a / k, b / k, c / k, d / k) }, set scissorTest(v) { r.setScissorTest(v); } };
    [[0, at], [at, W - at]].forEach(([a, w], i) => { if (w < 1) return; this.put(this.sides[i]); if (i || this.sides[i].L.sunI < 0.02) this.sun.intensity = i ? 0 : this.sun.intensity; pen.scissor.set(a, 0, w, H); pen.scissorTest = true; if (rt) r.setRenderTarget(rt); r.render(this.scene, this.camera); });
    pen.scissorTest = false; if (rt) r.setRenderTarget(rt); this.put(this.rigs[0]);
  }
  soften() { if (this.dpr <= this.q.minDpr) return; this.dpr = Math.max(this.q.minDpr, this.dpr * 0.82); this.pace.grace = 0.6; this.resize(); }
  applyLook() { const c = this.camera; c.rotation.set(this.look.pitch, this.look.yaw, 0, 'YXZ'); const f = this.lookFov(); if (Math.abs(c.fov - f) > 0.05) { c.fov = f; c.updateProjectionMatrix(); } }
  fit() { const d = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.mirror?.size(d.x * this.q.mirror, d.y * this.q.mirror); }
  resize() {
    const b = this.canvas.parentElement?.getBoundingClientRect(); if (!b?.width || !b.height) return; const r = this.renderer; r.setPixelRatio(this.dpr); r.setSize(b.width, b.height, false); this.post?.size(b.width, b.height, this.dpr); this.fit(); if (this.cars) this.cars.material.uniforms.h.value = b.height * this.dpr;
    this.camera.aspect = b.width / b.height; if (this.shift) { this.match(this.matched); return; } this.frameUp(b); this.fov(this.camera.userData.f ?? this.cfg.fov ?? 34); if (this.state.inside) { this.camera.fov = this.lookFov(); this.camera.updateProjectionMatrix(); } if (this.ready) this.wake();
  }
  // keep the subject clear of the controls: `pad` is how many pixels at the bottom are covered
  frameUp(b = this.canvas.parentElement.getBoundingClientRect()) { if (this.shift) return; this.pad && !this.state.inside ? this.camera.setViewOffset(b.width, b.height, 0, this.pad / 2, b.width, b.height) : this.camera.clearViewOffset(); }
  // stand exactly where a still was taken: level camera, shifted lens (millimetres on a 36 mm sensor)
  match(v) {
    if (!v) { this.shift = 0; this.frameUp(); this.orbit.enabled = true; this.jump(this.cfg.views[this.cfg.start ?? 0]); this.resize(); return; }
    this.matched = v; const at = V(...v.at), to = V(...v.to), h = Math.hypot(to.x - at.x, to.z - at.z); this.orbit.enabled = false; this.camera.position.copy(at); this.camera.lookAt(to.x, at.y, to.z); this.shift = ((to.y - at.y) / h) * (v.lens / 36); this.camera.userData.lens = v.lens; const b = this.canvas.parentElement.getBoundingClientRect(), wide = b.width / b.height > 16 / 9;
    this.camera.aspect = b.width / b.height; this.camera.fov = (2 * Math.atan((18 / v.lens) * (wide ? b.height / b.width : 9 / 16)) * 180) / Math.PI; this.camera.setViewOffset(b.width, b.height, 0, -this.shift * (wide ? b.width : (b.height * 16) / 9) + (wide ? ((v.y ?? 0.5) - 0.5) * ((b.width * 9) / 16 - b.height) : 0), b.width, b.height); this.camera.updateProjectionMatrix(); this.orbit.target.copy(to); this.wake();
  }
  dispose() {
    if (this.dead) return; this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); this.orbit.dispose(); this.off?.forEach((f) => f()); this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.path?.dispose(); this.mirror?.dispose(); this.post?.dispose(); this.rigs.forEach((r) => { r.sky.dispose(); r.env?.dispose(); }); this.pmrem.dispose(); this.scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => m?.dispose?.()); }); this.renderer.dispose();
  }
}

// height of the largest flat piece of a water mesh
function level(m) {
  const p = m.geometry.attributes.position, ix = m.geometry.index, v = [0, 1, 2].map(() => new THREE.Vector3()), by = new Map(); m.updateWorldMatrix(true, false);
  for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) { v.forEach((q, k) => q.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld)); if (Math.abs(v[0].y - v[1].y) + Math.abs(v[0].y - v[2].y) > 0.02) continue; const a = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).length(), y = Math.round(v[0].y * 20) / 20; by.set(y, (by.get(y) ?? 0) + a); }
  return [...by].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
}
const shapes = {};
function crownShape(d) {                                        // a clipped tree crown, smooth enough to carry leaf noise
  if (shapes[d]) return shapes[d]; const ico = new THREE.IcosahedronGeometry(0.42, d === 1 ? 2 : d + 1); ico.deleteAttribute('uv'); ico.deleteAttribute('normal'); const g = mergeVertices(ico, 1e-4), p = g.attributes.position, v = new THREE.Vector3();
  for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j); const s = 0.84 + 0.22 * Math.sin(v.x * 9 + 1) * Math.sin(v.y * 8) + 0.12 * Math.sin(v.z * 15 + v.x * 11) + 0.05 * Math.sin(v.y * 31 + v.z * 27); v.multiplyScalar(s); p.setXYZ(j, v.x, v.y * 0.92 + 0.6, v.z); } g.computeVertexNormals(); return (shapes[d] = g);
}
