// One real-time stage for every model on the site: loads the GLB, plants trees, builds the city,
// lights it by hour and weather, selects floors and residences, and walks inside.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { lightAt } from './light.js';
import { U, exterior, interior, cityMaterial, streetMaterial, treeMaterial } from './materials.js';
import { MODELS, ROOMS } from './models.js';

const V = (x, y, z) => new THREE.Vector3(x, z, -y);          // Blender metres (z up) → three (y up)
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export class Stage extends EventTarget {
  constructor(canvas, id, { models = '/models/', small = false } = {}) {
    super();
    this.canvas = canvas; this.id = id; this.cfg = MODELS[id]; this.url = models; this.small = small;
    this.state = { hour: this.cfg.hour ?? 20.2, weather: 'clear', floor: null, unit: null, inside: false, room: null };
    this.wx = { cloud: 0, rain: 0 };
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' }));
    r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.3;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.maxDpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75); this.dpr = this.maxDpr;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog('#888', 400, 2600);
    this.camera = new THREE.PerspectiveCamera(this.cfg.fov ?? 34, 1, 0.08, 9000);
    const o = (this.orbit = new OrbitControls(this.camera, canvas));
    o.enableDamping = true; o.dampingFactor = 0.07; o.enableZoom = false; o.enablePan = false; o.rotateSpeed = 0.55;
    o.minPolarAngle = 0.12; o.maxPolarAngle = Math.PI * 0.495;
    canvas.style.touchAction = 'pan-y';                      // vertical swipes keep scrolling the page
    o.addEventListener('change', () => this.wake());
    this.clock = new THREE.Timer(); this.pmrem = new THREE.PMREMGenerator(r);
    this.lights(); this.look = { yaw: 0, pitch: 0, fov: 66 }; this.pointer();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas.parentElement);
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.wake(); }); this.io.observe(canvas);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.emit('lost'); });
    this.frame = this.frame.bind(this);
  }

  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }

  // ---------- set-up ----------
  lights() {
    const s = this.scene;
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; const m = this.small ? 1024 : 2048; this.sun.shadow.mapSize.set(m, m); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.4;
    this.hemi = new THREE.HemisphereLight('#fff', '#444', 0.4); this.fill = new THREE.DirectionalLight('#8fa3c4', 0); this.fill.position.copy(V(-1, -1.4, 0.9));
    s.add(this.sun, this.sun.target, this.hemi, this.fill);
    this.skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: 0 }, veil: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 top, hor, sun, dir; uniform float glow, veil;
        float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        float fb(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 5; i++) { a += w * n(p); p = p * 2.03 + 7.1; w *= 0.5; } return a; }
        void main(){ vec3 v = normalize(d); float y = clamp(v.y, 0.0, 1.0); vec3 c = mix(hor, top, pow(smoothstep(0.0, 0.75, y), 0.62));
          float s = max(dot(v, normalize(dir)), 0.0); c += sun * glow * (pow(s, 6.0) * 0.28 + pow(s, 60.0) * 0.5) * (1.0 - veil);
          vec2 q = v.xz / (y + 0.16); float cl = smoothstep(0.45, 0.85, fb(q * 1.3)) * smoothstep(0.0, 0.18, y); c = mix(c, mix(hor * 1.08, vec3(1.0) * dot(hor, vec3(0.34)), veil), cl * (0.28 + 0.4 * veil));
          float lm = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(lm), c, 1.06); gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat); this.sky.frustumCulled = false; this.sky.renderOrder = -10; s.add(this.sky);
    this.envScene = new THREE.Scene(); this.envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), mat.clone()); this.envSky.material.uniforms = this.skyU;
    this.envSky.material.vertexShader = 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    const floor = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial({ color: '#3d3a35' })); floor.rotation.x = -Math.PI / 2; floor.position.y = -2; this.envFloor = floor;
    this.envScene.add(this.envSky, floor);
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
    this.meta = meta; this.glb = glb;
    if (this.id === 'signature') await this.furnish(main);
    else {
      const pick = exterior(); this.building = main.scene;
      main.scene.traverse((o) => { if (!o.isMesh) return; const n = o.material.name; o.material = pick(n); o.castShadow = !['glass', 'darkglass', 'rail', 'led', 'room', 'curtain', 'sea', 'grass', 'scrub', 'sand', 'water', 'pool'].includes(n); o.receiveShadow = !['glass', 'darkglass', 'rail', 'sea'].includes(n); if (['glass', 'darkglass', 'rail'].includes(n)) o.renderOrder = 2; });
      this.scene.add(main.scene); if (this.cfg.up) U.uUp.value.set(...this.cfg.up);
      if (trees) this.plant(trees.scene, meta.trees);
      if (meta.city) this.city(meta.city);
      if (c.plane) { const p = new THREE.Mesh(new THREE.CircleGeometry(8000, 48), exterior()(c.plane)); p.rotation.x = -Math.PI / 2; p.position.y = -1.4; p.receiveShadow = false; this.scene.add(p); }
    }
    this.rainfall(); this.resize(); this.jump(c.views[c.start ?? 0]); this.applyLight(true);
    this.renderer.compile(this.scene, this.camera); this.visible ??= true; this.ready = true; this.wake(); return this;
  }

  plant(src, list) {
    const small = this.small, by = {}; const cap = small ? 420 : 1500; const keep = list.length > cap ? cap / list.length : 1; let i = 0;
    const near = !small && list.length < 700;                           // few trees: leafy ones; many: clipped maquette crowns
    list.forEach((t) => { if (((i++ * 0.61803) % 1) > keep) return; const k = near && !t[0].startsWith('bush') ? t[0] : t[0].startsWith('palm') ? 'palm' : 'crown'; (by[k] ??= []).push(t); });
    const crown = new THREE.IcosahedronGeometry(0.42, 2); const p = crown.attributes.position; const v = new THREE.Vector3();
    for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j); const s = 0.82 + 0.26 * Math.sin(v.x * 9 + 1) * Math.sin(v.y * 8) + 0.14 * Math.sin(v.z * 17 + v.x * 11); v.multiplyScalar(s); p.setXYZ(j, v.x, v.y * 0.92 + 0.6, v.z); } crown.computeVertexNormals();
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), tones = ['#4e5a30', '#626d3a', '#3e4a28', '#6d6f45', '#56633a'], colr = new THREE.Color();
    for (const [k, a] of Object.entries(by)) {
      const parts = []; if (k === 'crown') parts.push([crown, treeMaterial(false), 1]); else src.getObjectByName(k)?.traverse((o) => { if (o.isMesh) parts.push([o.geometry, treeMaterial(o.material.name !== 'bark'), o.material.name !== 'bark', o]); });
      for (const [g, m, leaf, node] of parts) {
        const im = new THREE.InstancedMesh(g, m, a.length); const base = new THREE.Matrix4(); if (node) { node.updateWorldMatrix(true, false); base.copy(node.matrixWorld); }
        a.forEach((t, n) => { M.compose(V(t[1], t[2], t[3]), Q.setFromAxisAngle(Y, t[5]), new THREE.Vector3(t[4], t[4], t[4])).multiply(base); im.setMatrixAt(n, M); im.setColorAt(n, leaf ? colr.set(tones[n % 5]).offsetHSL(0, 0, ((n * 7) % 10) / 160) : colr.set('#4d4033')); });
        im.castShadow = true; im.receiveShadow = false; im.frustumCulled = false; this.scene.add(im);
      }
    }
  }

  city(list) {
    const R = this.small ? 700 : 1300, a = list.filter((b) => Math.hypot(b[0], b[1]) < R); const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(g, cityMaterial(), a.length), M = new THREE.Matrix4(), q = new THREE.Quaternion();
    a.forEach((b, i) => { M.compose(V(b[0], b[1], 0), q, new THREE.Vector3(b[2], b[4], b[3])); im.setMatrixAt(i, M); im.setColorAt(i, new THREE.Color(b[5], b[6], b[7])); });
    const m = im.material, o = m.onBeforeCompile; m.onBeforeCompile = (s) => { o(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', ''); };
    im.frustumCulled = false; im.receiveShadow = false; this.scene.add(im); this.cityMesh = im;
    const p = new THREE.Mesh(new THREE.CircleGeometry(4000, 48), streetMaterial()); p.rotation.x = -Math.PI / 2; p.position.y = -0.45; this.scene.add(p);
  }

  rainfall() {
    const n = this.small ? 900 : 2200, p = new Float32Array(n * 6), s = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = Math.random() - 0.5, y = Math.random(), z = Math.random() - 0.5; p.set([x, y, z, x, y, z], i * 6); s.set([0, 1], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(s, 1));
    this.rainU = { t: { value: 0 }, box: { value: 120 }, c: { value: new THREE.Vector3() }, o: { value: 0 }, col: { value: new THREE.Color('#b9c0c4') } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.rainU,
      vertexShader: 'attribute float e; uniform float t, box; uniform vec3 c; varying float a; void main(){ vec3 p = position; p.y = fract(p.y - t * 1.1); vec3 w = p * vec3(box, box * 0.7, box); vec2 f = mod(w.xz - c.xz, box) - box * 0.5; w = vec3(c.x + f.x, c.y - box * 0.3 + w.y + e * box * 0.016, c.z + f.y); w.x += e * 0.06; a = (0.2 + 0.8 * e) * (box < 60.0 ? step(13.0, length(f)) : 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }',
      fragmentShader: 'uniform float o; uniform vec3 col; varying float a; void main(){ gl_FragColor = vec4(col, o * a); }' });
    this.rain = new THREE.LineSegments(g, m); this.rain.frustumCulled = false; this.rain.visible = false; this.rain.renderOrder = 5; this.scene.add(this.rain);
  }

  async furnish(gltf) {
    const u = this.url, T = new THREE.TextureLoader(), get = (n, tile) => T.loadAsync(u + n).then((t) => { t.flipY = !!tile; t.colorSpace = THREE.NoColorSpace; if (tile) { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 8; } else t.channel = 1; return t; });
    gltf ??= await this.glb('residence');
    const [day, night, meta, oak, walnut, marble, travertine] = await Promise.all([get('lm_day.webp'), get('lm_night.webp'), fetch(u + 'residence.json').then((r) => r.json()), get('tex/oak.webp', 1), get('tex/walnut.webp', 1), get('tex/marble.webp', 1), get('tex/travertine.webp', 1)]);
    this.lmScale = meta; const pick = interior({ oak, walnut, marble, travertine }, { day, night });
    const g = (this.res = new THREE.Group()); g.add(gltf.scene); this.lids = [];
    gltf.scene.traverse((o) => { if (!o.isMesh) return; const n = o.material.name; o.material = pick(n); o.castShadow = !['glassclear', 'rail', 'drape', 'cove', 'spot'].includes(n); o.receiveShadow = !['glassclear', 'rail'].includes(n); if (['ceil', 'cove', 'spot'].includes(n)) this.lids.push(o); if (n === 'glassclear' || n === 'rail') o.renderOrder = 3; });
    this.scene.add(g); if (this.id === 'signature') { this.seat(0, 0, true); this.openLid(true); }
    return g;
  }

  // place the furnished residence behind the façade of a chosen floor and arm
  seat(floor, unit) {
    const g = this.res, m = this.meta;
    if (this.id === 'signature') { g.position.copy(V(-11.6, -6, 0)); g.rotation.y = 0; }
    else { const o = [[-18, -18], [18, -18], [18, 18], [-18, 18]][unit], y = m.z0 + floor * m.fh; g.position.copy(V(o[0], o[1], y + 0.12)); g.rotation.y = (unit * Math.PI) / 2; }
    g.visible = true; g.updateMatrixWorld(true); U.uInv.value.copy(g.matrixWorld).invert();
    if (this.id !== 'signature') { const b = this.unitRect(unit, 1.3), y = m.z0 + floor * m.fh; U.uCut.value.set(b.x, b.y, b.z, b.w); U.uCutY.value.set(y + 0.05, y + m.fh - 0.2, 1); }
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
  setWeather(w) { this.state.weather = w; const a = { ...this.wx }, b = { cloud: w === 'cloud' ? 1 : 0, rain: w === 'rain' ? 1 : 0 }; this.tween('wx', 0, 1, 1400, (t) => { this.wx.cloud = a.cloud + (b.cloud - a.cloud) * t; this.wx.rain = a.rain + (b.rain - a.rain) * t; this.applyLight(); }); }
  applyLight(force) {
    const l = lightAt(this.state.hour, this.wx.cloud, this.wx.rain), moon = this.cfg.moon ?? 1, k = this.skyU, inn = this.state.inside || this.id === 'signature'; this.L = l;
    k.top.value.copy(l.top); k.hor.value.copy(l.hor); k.sun.value.copy(l.sun); k.dir.value.copy(l.dir); k.glow.value = Math.max(0.1, Math.min(1, l.sunI)) * (1 - 0.6 * l.night); k.veil.value = l.veil;
    this.sun.color.copy(l.sun); this.sun.intensity = l.sunI * (inn ? 2.6 : 1.9); this.sun.visible = l.sunI > 0.02;
    this.hemi.color.copy(l.top).lerp(l.hor, 0.45); this.hemi.groundColor.copy(l.hor).multiplyScalar(0.32); this.hemi.intensity = l.amb * (0.62 + (inn ? 0 : 1.5 * moon * l.night)); this.fill.intensity = 0.05 + (inn ? 0.28 : 0.8 * moon) * l.night;
    this.scene.fog.color.copy(l.hor).lerp(l.top, 0.15); const wet = l.veil; this.scene.fog.near = 260 - 160 * wet; this.scene.fog.far = (this.cfg.fog ?? 2600) * (1 - 0.5 * this.wx.rain - 0.15 * this.wx.cloud);
    U.uNight.value = l.night; U.uWet.value = l.wet;
    if (this.lmScale) { const d = 1 - l.night; U.uLmDay.value = this.lmScale.day * (0.05 + 0.95 * d) * (1 - 0.35 * l.veil); U.uLmTint.value.copy(l.hor).lerp(new THREE.Color(1.04, 1, 0.94), 0.75); U.uLmNight.value = this.lmScale.night * (0.1 + 0.5 * l.night); U.uEnvIn.value = 0.35 + 0.3 * d; }
    this.rain.visible = this.wx.rain > 0.02; this.rainU.o.value = this.wx.rain * 0.34;
    const span = this.state.inside ? 24 : this.cfg.shadow ?? 170, at = this.state.inside ? this.res.localToWorld(V(11.5, 6, 1)) : this.id === 'signature' ? new THREE.Vector3(0, 0, 0) : V(...(this.cfg.shadowAt ?? [0, 0, 60])), c = this.sun.shadow.camera, sp = this.id === 'signature' ? 20 : span;
    this.sun.target.position.copy(at); this.sun.position.copy(at).addScaledVector(l.dir, 600); c.left = c.bottom = -sp; c.right = c.top = sp; c.near = 200; c.far = 1100; c.updateProjectionMatrix(); this.sun.shadow.normalBias = sp > 40 ? 0.5 : 0.03; this.sun.shadow.bias = sp > 40 ? -0.0006 : -0.00015; this.shadowDirty = true;
    const key = `${Math.round(this.state.hour * 5)}|${Math.round(this.wx.cloud * 3)}|${Math.round(this.wx.rain * 3)}`;
    if (force || key !== this.envKey) { this.envKey = key; this.envFloor.material.color.copy(l.hor).multiplyScalar(0.25); const old = this.envRT; this.envRT = this.pmrem.fromScene(this.envScene, 0.02, 0.1, 100); this.scene.environment = this.envRT.texture; old?.dispose(); }
    this.scene.environmentIntensity = 0.42 + 0.1 * (1 - l.night); this.emit('light', l); this.wake();
  }

  // ---------- camera ----------
  jump(v) { this.camera.position.copy(V(...v.at)); this.orbit.target.copy(V(...v.to)); this.fov(v.fov ?? this.cfg.fov ?? 34); this.limits(v); this.orbit.update(); }
  limits(v) { this.orbit.maxPolarAngle = v.low ? Math.PI * 0.6 : Math.PI * 0.495; }
  fov(f) { const a = this.camera.aspect; this.camera.userData.f = f; this.camera.fov = a < 1 ? (2 * Math.atan(Math.tan((f * Math.PI) / 360) * Math.min(1.75, 1 / a ** 0.62)) * 180) / Math.PI : f; this.camera.updateProjectionMatrix(); }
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
    this.state.inside = true; this.state.room = room; this.lids.forEach((o) => { o.visible = true; }); this.applyLight(true); this.emit('inside', true);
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
    this.state.inside = false; this.state.room = null; this.orbit.enabled = true; this.look.fov = 66; U.uCutY.value.z = this.id === 'signature' ? 0 : 1; this.emit('inside', false);
    if (this.id === 'signature') this.openLid(true); this.applyLight(true); const v = this.cfg.views[this.cfg.start ?? 0]; this.orbit.target.copy(this.res.localToWorld(V(11, 5, 1))); await this.view(v, 2400); if (this.id !== 'signature') { U.uCutY.value.z = 0; this.res.visible = false; } this.wake();
  }

  pointer() {
    let d = null; const c = this.canvas;
    c.addEventListener('pointerdown', (e) => { d = { x: e.clientX, y: e.clientY, X: e.clientX, Y: e.clientY, id: e.pointerId }; if (this.state.inside) c.setPointerCapture(e.pointerId); this.emit('touch'); });
    c.addEventListener('pointermove', (e) => { if (!d || !this.state.inside || e.pointerId !== d.id) return; const k = this.lookFov() / 60 / 420; this.look.yaw += (e.clientX - d.x) * k * 1.1; this.look.pitch = Math.max(-1, Math.min(1, this.look.pitch + (e.clientY - d.y) * k)); d.x = e.clientX; d.y = e.clientY; this.wake(); });
    const up = (e) => { if (d && Math.hypot(e.clientX - d.X, e.clientY - d.Y) < 6 && !this.state.inside && e.type === 'pointerup') this.pick(e); d = null; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); this.zoom(e.deltaY > 0 ? 1.08 : 0.92); }, { passive: false });
    c.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); this.nudge(...k); } else if (e.key === '+' || e.key === '=') this.zoom(0.85); else if (e.key === '-') this.zoom(1.18); });
  }

  // ---------- loop: draws only while something changes ----------
  tween(name, a, b, ms, fn) { (this.tw ??= new Map()).get(name)?.done(); if (reduced.matches && name === 'cam') ms = 1; return new Promise((done) => { this.tw.set(name, { a, b, ms: Math.max(1, ms), t: 0, fn, done }); this.wake(); }); }
  wake() { this.awake = 5; if (!this.raf && !this.drawing && this.visible !== false) { this.clock.update(); this.raf = requestAnimationFrame(this.frame); } }
  frame() {
    this.raf = 0; if (!this.ready || this.visible === false || this.dead) return; this.drawing = true;        // waking from inside a frame must not start a second loop
    this.clock.update(); const dt = Math.min(0.25, this.clock.getDelta()), raining = this.rain.visible;
    this.tw?.forEach((w, n) => { w.t = Math.min(1, w.t + (dt * 1000) / w.ms); w.fn(w.a + (w.b - w.a) * ease(w.t)); if (w.t >= 1) { this.tw.delete(n); w.done(); } });
    const c = this.camera; if (this.state.inside && !this.tw?.has('cam')) this.applyLook(); else if (this.state.inside && this.tw.has('cam') && this.state.room && this.lookReady) this.applyLook(); else if (!this.state.inside && this.orbit.enabled) this.orbit.update();
    if (raining) { this.rainU.t.value += dt; this.rainU.c.value.copy(c.position); this.rainU.box.value = this.state.inside ? 46 : 150; if (reduced.matches) this.rainU.t.value = 0.3; }
    if (this.shadowDirty) { this.renderer.shadowMap.needsUpdate = true; this.shadowDirty = false; }
    const near = this.state.inside ? 0.08 : Math.max(0.3, c.position.distanceTo(this.orbit.target) * 0.012); if (Math.abs(near / c.near - 1) > 0.05) { c.near = near; c.updateProjectionMatrix(); }   // thin layers (water over gravel) need the depth precision
    this.renderer.render(this.scene, c); this.pace(dt); this.emit('frame');
    this.drawing = false; if (--this.awake > 0 || this.tw?.size || (raining && !reduced.matches)) this.raf = requestAnimationFrame(this.frame);
  }
  applyLook() { const c = this.camera; c.rotation.set(this.look.pitch, this.look.yaw, 0, 'YXZ'); const f = this.lookFov(); if (Math.abs(c.fov - f) > 0.05) { c.fov = f; c.updateProjectionMatrix(); } }
  pace(dt) { this.avg = (this.avg ?? 0.016) * 0.92 + dt * 0.08; if (this.avg > 0.03 && this.dpr > 0.8 && (this.n = (this.n || 0) + 1) > 14) { this.n = 0; this.dpr = Math.max(0.8, this.dpr - 0.25); this.avg = 0.02; this.resize(); } }
  resize() { const b = this.canvas.parentElement.getBoundingClientRect(); if (!b.width || !b.height) return; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(b.width, b.height, false); this.camera.aspect = b.width / b.height; this.fov(this.camera.userData.f ?? this.cfg.fov ?? 34); if (this.state.inside) { this.camera.fov = this.lookFov(); this.camera.updateProjectionMatrix(); } if (this.ready) this.wake(); }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); this.orbit.dispose(); this.envRT?.dispose(); this.pmrem.dispose(); this.scene.traverse((o) => { o.geometry?.dispose(); }); this.renderer.dispose(); }
}
