// Sun study: the sun's path over the model for a chosen season, with figures a planner can use. Angles are real for 33.3° N in solar time.
import * as THREE from 'three';
import { solar, daylight } from './sky.js';

// Hours of direct sun a façade can receive: the sun is up and in front of it. Neighbouring buildings are not counted.
const FACE = { n: 0, e: 90, s: 180, w: 270 };
export function sunHours(faces, season) {
  let n = 0; const step = 0.05; for (let h = 4; h < 20; h += step) { const s = solar(h, season); if (s.el > 0 && faces.some((f) => Math.cos(((s.az - FACE[f]) * Math.PI) / 180) > 0.02)) n += step; }
  return n;
}
export { daylight };
export class SunPath {
  constructor(stage) {
    this.stage = stage; const g = (this.group = new THREE.Group()), c = stage.cfg.sun ?? {}, line = (o) => new THREE.LineBasicMaterial({ color: '#b5a58b', transparent: true, depthWrite: false, toneMapped: false, ...o });
    this.r = c.r ?? 150; g.position.set(0, c.y ?? 0, 0); this.arc = new THREE.Line(new THREE.BufferGeometry(), line({ opacity: 0.95 })); this.ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 96 }, (_, i) => new THREE.Vector3(Math.sin((i / 96) * 6.2832) * this.r, 0, Math.cos((i / 96) * 6.2832) * this.r))), line({ opacity: 0.4 }));
    this.ticks = new THREE.LineSegments(new THREE.BufferGeometry(), line({ opacity: 0.8 })); this.ray = new THREE.Line(new THREE.BufferGeometry(), line({ opacity: 0.5 }));
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(this.r * 0.022, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffe9c2', toneMapped: false })); g.add(this.arc, this.ring, this.ticks, this.ray, this.ball); g.renderOrder = 6; g.traverse((o) => { o.frustumCulled = false; }); g.visible = false; stage.scene.add(g);
  }
  set(season) {
    if (this.season === season) return; this.season = season; const [a, b] = daylight(season), p = (h, k = 1) => solar(h, season).dir.multiplyScalar(this.r * k), pts = []; for (let i = 0; i <= 80; i++) pts.push(p(a + ((b - a) * i) / 80));
    this.arc.geometry.setFromPoints(pts); const t = []; for (let h = Math.ceil(a); h <= b; h++) t.push(p(h, 0.975), p(h, h % 3 ? 1.025 : 1.06)); this.ticks.geometry.dispose(); this.ticks.geometry = new THREE.BufferGeometry().setFromPoints(t);
  }
  move(L) { const on = L.el > -1; this.ball.visible = this.ray.visible = on; this.ball.position.copy(L.dir).multiplyScalar(this.r); this.ray.geometry.setFromPoints([new THREE.Vector3(), this.ball.position]); }
  dispose() { this.stage.scene.remove(this.group); this.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
}
