// Partículas, estelas, niebla, onda del imán y guía de puntería. Todo con reservas fijas.
import * as T from 'three';
import { mats, sprite } from './kit.js';
import { R } from './geom.js';
const N = 420, m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3(), e = new T.Euler(), c = new T.Color();
export class FX {
  constructor(S) {
    this.S = S; this.p = Array.from({ length: N }, () => ({ l: 0 })); this.i = 0; this.m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .5, emissive: 0xffffff, emissiveIntensity: .12 }), N); this.m.frustumCulled = false; for (let i = 0; i < N; i++) this.m.setColorAt(i, c.set(0xffffff)); this.m.castShadow = false; S.add(this.m);
    // Motas de polvo
    const D = 130, P = new Float32Array(D * 3); for (let i = 0; i < D * 3; i++) P[i] = Math.random(); this.dust = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ map: mats.halo, color: 0xffdf9e, size: .055, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending })); this.dP = P; this.dust.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(D * 3), 3)); this.dust.frustumCulled = false; S.add(this.dust);
    // Puntos de la línea de predicción
    this.dots = new T.InstancedMesh(new T.CircleGeometry(.05, 14), new T.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: .95, depthTest: false, toneMapped: false }), 40); this.dots.renderOrder = 8; this.dots.count = 0; this.dots.frustumCulled = false; S.add(this.dots);
    // Orla oscura con las mismas matrices: la guía se lee también sobre tapete claro
    this.rims = new T.InstancedMesh(new T.CircleGeometry(.08, 14), new T.MeshBasicMaterial({ color: 0x3a2016, transparent: true, opacity: .55, depthTest: false, toneMapped: false }), 40); this.rims.instanceMatrix = this.dots.instanceMatrix; this.rims.renderOrder = 7; this.rims.count = 0; this.rims.frustumCulled = false; S.add(this.rims);
    const sh = new T.Shape(); sh.moveTo(-.055, 0); sh.lineTo(-.055, -.7); sh.lineTo(-.17, -.7); sh.lineTo(0, -1); sh.lineTo(.17, -.7); sh.lineTo(.055, -.7); sh.lineTo(.055, 0); this.arrow = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: 0xffd46b, transparent: true, opacity: .95, depthTest: false, toneMapped: false })); this.arrow.geometry.rotateX(-Math.PI / 2); this.arrow.renderOrder = 9; this.arrow.visible = false; S.add(this.arrow);
    this.ring = new T.Mesh(new T.RingGeometry(R * 1.5, R * 1.82, 40), new T.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); this.ring.geometry.rotateX(-Math.PI / 2); this.ring.renderOrder = 3; S.add(this.ring);
    this.fogs = []; this.waves = Array.from({ length: 12 }, () => { const w = new T.Mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide })); w.geometry.rotateX(-Math.PI / 2); w.visible = false; w.renderOrder = 4; S.add(w); return { m: w, l: 0 }; }); this.wi = 0;
    this.trails = new Map();
  }
  burst(x, y, z, cols, n, sp, { up = 1, size = .06, life = 1.1, g = 7, conf = false } = {}) { for (let k = 0; k < n; k++) { const p = this.p[this.i = (this.i + 1) % N], a = Math.random() * 6.283, r = Math.random() ** .5 * sp; Object.assign(p, { l: life * (.6 + Math.random() * .7), L: life, x, y, z, vx: Math.cos(a) * r, vz: Math.sin(a) * r, vy: (.4 + Math.random()) * sp * up, s: size * (.6 + Math.random() * .8), g, r: Math.random() * 6, w: (Math.random() - .5) * 16, conf }); this.m.setColorAt(this.i, c.set(cols[k % cols.length])); } this.m.instanceColor.needsUpdate = true; }
  wave(x, y, z, r, col, life = .6, inward = false) { const w = this.waves[this.wi = (this.wi + 1) % 12]; Object.assign(w, { l: life, L: life, r, inward }); w.m.position.set(x, y + .02, z); w.m.material.color.set(col); w.m.visible = true; }
  fog(x, y, z, sec, mine) { const g = new T.Group(); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 2.7, p = new T.Sprite(new T.SpriteMaterial({ map: mats.halo, color: [0xe8e4f2, 0xc8d0ea, 0xf6e8e0][i % 3], transparent: true, opacity: 0, depthWrite: false })); p.position.set(Math.cos(a) * r, .35 + (i % 4) * .22, Math.sin(a) * r); p.scale.setScalar(2.2 + (i % 3) * .5); p.renderOrder = 7; g.add(p); } g.position.set(x, y, z); this.S.add(g); this.fogs.push({ g, l: sec, t: 0, op: mine ? .13 : .6 }); }
  clear() { for (const f of this.fogs) this.S.remove(f.g); this.fogs = []; for (const w of this.waves) { w.l = 0; w.m.visible = false; } }
  update(dt, t, cam, focus) {
    for (let i = 0; i < N; i++) { const p = this.p[i]; if (p.l > 0) { p.l -= dt; p.vy -= p.g * dt; if (p.conf) { p.vx *= 1 - dt * 1.5; p.vz *= 1 - dt * 1.5; p.vy = Math.max(p.vy, -1.3); } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; const k = Math.min(1, p.l * 4) * p.s; m.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.r, p.r * .7, p.r * .3)), s.set(k, k * (p.conf ? .6 : 1), k)); } else m.makeScale(0, 0, 0); this.m.setMatrixAt(i, m); } this.m.instanceMatrix.needsUpdate = true;
    const A = this.dust.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const k = i * 3, w = (a, r) => ((a % r) + r) % r - r / 2; A.setXYZ(i, focus.x + w(this.dP[k] * 14 + t * .05 - focus.x, 14), focus.y + .2 + ((this.dP[k + 1] * 5 + t * .06) % 5), focus.z + w(this.dP[k + 2] * 14 + Math.sin(t * .2 + i) * .4 - focus.z, 14)); } A.needsUpdate = true;
    for (const w of this.waves) if (w.l > 0) { w.l -= dt; const k = 1 - Math.max(0, w.l) / w.L; w.m.scale.setScalar(Math.max(.01, w.r * (w.inward ? 1 - k : 1 - (1 - k) ** 3))); w.m.material.opacity = (1 - k) * .8; if (w.l <= 0) w.m.visible = false; }
    for (const f of [...this.fogs]) { f.t += dt; f.l -= dt; const o = Math.min(1, f.t * 2, f.l) * f.op; f.g.children.forEach((p, i) => { p.material.opacity = Math.max(0, o); p.position.x += Math.sin(t * .5 + i) * dt * .12; p.material.rotation = t * .08 * (i % 2 ? 1 : -1); }); if (f.l <= 0) { this.S.remove(f.g); this.fogs.splice(this.fogs.indexOf(f), 1); } }
  }
  aim(pts, x, y, z, ang, pow) {
    if (!pts) { this.dots.count = this.rims.count = 0; this.arrow.visible = false; return; }
    this.arrow.visible = true; this.arrow.position.set(x, y - R + .03, z); this.arrow.rotation.y = ang; const L = .45 + pow * 1.25; this.arrow.scale.set(.75 + pow * .5, 1, L); this.arrow.material.color.set(pow < .5 ? 0xfff0c0 : 0xffb52e).lerp(c.set(pow < .5 ? 0xffb52e : 0xe2331f), pow < .5 ? pow * 2 : pow * 2 - 1);
    let n = 0; for (const p of pts) { if (n >= 40) break; if (Math.hypot(p[0] - x, p[2] - z) < L + .06) continue; const k = 1 - n / 40; m.compose(v.set(p[0], p[1] - R + .02, p[2]), q.setFromEuler(e.set(-Math.PI / 2, 0, 0)), s.set(.45 + k * .55, .45 + k * .55, 1)); this.dots.setMatrixAt(n++, m); } this.dots.count = this.rims.count = n; this.dots.instanceMatrix.needsUpdate = true;
  }
}
