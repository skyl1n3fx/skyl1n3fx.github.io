// Partículas, trazadoras, marcas de bala y explosiones con reservas fijas (sin crear objetos por disparo).
import * as T from 'three';
import { buildRocket } from './actors.js';
import { ROCKET_SPEED } from './weapons.js';
const N = 900, DEC = 160, TR = 64;
const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), v = new T.Vector3(), Zp = new T.Vector3(0, 0, 1), hide = new T.Matrix4().makeScale(0, 0, 0), col = new T.Color();
const rr = (a, b) => a + Math.random() * (b - a);

export class FX {
  constructor(scene, world) {
    this.scene = scene; this.world = world;
    this.bits = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial(), N); this.p = [...Array(N)].map(() => ({ life: 0 })); this.pi = 0;
    this.dec = new T.InstancedMesh(new T.CircleGeometry(0.055, 8), new T.MeshBasicMaterial({ color: 0x1b1714, polygonOffset: true, polygonOffsetFactor: -4, transparent: true, opacity: 0.75, depthWrite: false }), DEC); this.di = 0;
    this.tr = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.8 }), TR); this.tl = [...Array(TR)].map(() => ({ life: 0 })); this.ti = 0;
    for (const o of [this.bits, this.dec, this.tr]) { for (let i = 0; i < o.count; i++) o.setMatrixAt(i, hide); o.frustumCulled = false; scene.add(o); }
    for (let i = 0; i < N; i++) this.bits.setColorAt(i, col.set(0xffffff));
    const flashTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, '#fff'); r.addColorStop(0.25, 'rgba(255,225,140,.95)'); r.addColorStop(0.6, 'rgba(255,130,40,.35)'); r.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = r; g.translate(64, 64); for (let i = 0; i < 7; i++) { g.rotate(0.9); const l = 34 + (i * 37) % 29; g.beginPath(); g.moveTo(0, -9); g.lineTo(l, 0); g.lineTo(0, 9); g.fill(); } g.translate(-64, -64); g.beginPath(); g.arc(64, 64, 30, 0, 7); g.fill(); return new T.CanvasTexture(c); })();
    this.flashMat = new T.SpriteMaterial({ map: flashTex, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    this.fl = [...Array(12)].map(() => { const o = new T.Sprite(this.flashMat.clone()); o.visible = false; scene.add(o); return { o, life: 0 }; }); this.fi = 0;
    this.light = new T.PointLight(0xffb45e, 0, 16, 1.6); scene.add(this.light);
    this.rings = [...Array(4)].map(() => { const o = new T.Mesh(new T.SphereGeometry(1, 20, 12), new T.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, depthWrite: false })); o.visible = false; scene.add(o); return { o, life: 0 }; }); this.ri = 0;
    this.rockets = [];
  }
  setWorld(w) { this.world = w; for (let i = 0; i < DEC; i++) this.dec.setMatrixAt(i, hide); this.dec.instanceMatrix.needsUpdate = true; this.rockets.slice().forEach(r => this.drop(r)); }
  bit(x, y, z, vx, vy, vz, size, life, color, g = 14, drag = 0) { Object.assign(this.p[this.pi], { x, y, z, vx, vy, vz, size, life, max: life, g, drag }); this.bits.setColorAt(this.pi, col.set(color)); this.bits.instanceColor.needsUpdate = true; this.pi = (this.pi + 1) % N; }
  flash(p, size, life = 0.05) { const f = this.fl[this.fi++ % 12]; f.o.position.copy(p); f.o.scale.setScalar(size); f.o.material.rotation = Math.random() * 6; f.o.visible = true; f.life = f.max = life; this.light.position.copy(p); this.light.intensity = size * 22; }
  tracer(a, b) { const t = this.tl[this.ti]; const d = v.copy(b).sub(a), l = d.length(); if (l < 2) return; t.a = a.clone(); t.d = d.clone().divideScalar(l); t.l = l; t.s = 0; t.life = l / 190; t.i = this.ti; this.ti = (this.ti + 1) % TR; }
  impact(p, n, color = 0xcbb79a) {
    for (let i = 0; i < 5; i++) this.bit(p.x, p.y, p.z, n.nx * 3 + rr(-2, 2), n.ny * 3 + rr(-0.5, 2.5), n.nz * 3 + rr(-2, 2), rr(0.015, 0.045), rr(0.25, 0.6), color);
    this.bit(p.x, p.y, p.z, n.nx, 0.6, n.nz, 0.12, 0.35, 0xe6d8c2, -1, 3);
    q.setFromUnitVectors(Zp, v.set(n.nx, n.ny, n.nz)); m.compose(v.set(p.x + n.nx * 0.012, p.y + n.ny * 0.012, p.z + n.nz * 0.012), q, s.set(1, 1, 1)); this.dec.setMatrixAt(this.di, m); this.di = (this.di + 1) % DEC; this.dec.instanceMatrix.needsUpdate = true;
  }
  hit(p, color, n = 7) { for (let i = 0; i < n; i++) this.bit(p.x, p.y, p.z, rr(-3, 3), rr(0, 4), rr(-3, 3), rr(0.03, 0.07), rr(0.3, 0.6), i % 3 ? color : 0xfff3d6); }
  confetti(p, color) { for (let i = 0; i < 34; i++) this.bit(p.x, p.y + rr(0.3, 1.6), p.z, rr(-5, 5), rr(1, 8), rr(-5, 5), rr(0.04, 0.12), rr(0.5, 1.2), i % 4 ? color : 0xfff3d6); }
  shell(p, d, size = 0.014, color = 0xe0ac46) { this.bit(p.x, p.y, p.z, -d.z * 2.5 + rr(-0.4, 0.4), 2.4, d.x * 2.5 + rr(-0.4, 0.4), size, 0.7, color); }
  puff(p, d, n, size) { for (let i = 0; i < n; i++) { const s = rr(1, 5); this.bit(p.x, p.y, p.z, d.x * s + rr(-0.5, 0.5), d.y * s + rr(0, 0.6), d.z * s + rr(-0.5, 0.5), size * rr(0.6, 1.3), rr(0.3, 0.7), i % 2 ? 0xd8cfc4 : 0xb9aea4, -0.8, 5); } }
  fiesta(p, colors) { for (let i = 0; i < 6; i++) this.bit(p.x + rr(-1.4, 1.4), p.y + rr(2.4, 3.2), p.z + rr(-1.4, 1.4), rr(-1, 1), rr(0, 2), rr(-1, 1), rr(0.03, 0.07), rr(1.2, 2), colors[Math.floor(Math.random() * colors.length)], 3, 1.5); }
  boom(p) {
    this.flash(p, 9, 0.14); this.light.intensity = 420;
    for (let i = 0; i < 60; i++) { const a = rr(0, 6.28), e = rr(-0.2, 1), sp = rr(3, 13), c = Math.sqrt(Math.max(0, 1 - e * e)); this.bit(p.x, p.y, p.z, Math.cos(a) * c * sp, e * sp, Math.sin(a) * c * sp, rr(0.05, 0.3), rr(0.25, 0.7), [0xfff0b8, 0xffb23e, 0xf26a24, 0x4b423c][i % 4], 6, 3); }
    for (let i = 0; i < 16; i++) this.bit(p.x + rr(-1, 1), p.y + rr(0, 1), p.z + rr(-1, 1), rr(-1, 1), rr(1, 3), rr(-1, 1), rr(0.3, 0.6), rr(0.8, 1.5), i % 2 ? 0x8b7f76 : 0x6a605a, -1, 1);
    const r = this.rings[this.ri++ % 4]; r.o.position.copy(p); r.o.visible = true; r.life = 0.25;
  }
  rocket(id, from, d) { const o = buildRocket(); o.position.copy(from); o.lookAt(v.copy(from).sub(d)); this.scene.add(o); const r = { id, o, d: { x: d.x, y: d.y, z: d.z }, life: 5, smoke: 0 }; this.rockets.push(r); return r; }
  drop(r) { this.scene.remove(r.o); this.rockets = this.rockets.filter(x => x !== r); }
  explode(id, p) { let best = null, bd = 1e9; for (const r of this.rockets) if (r.id === id) { const d = r.o.position.distanceTo(p); if (d < bd) { bd = d; best = r; } } if (best) this.drop(best); this.boom(p); }
  update(dt) {
    for (let i = 0; i < N; i++) {
      const p = this.p[i]; if (p.life <= 0) continue; p.life -= dt;
      if (p.life <= 0) { this.bits.setMatrixAt(i, hide); continue; }
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.02 && p.g > 0) { p.y = 0.02; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
      const z = p.size * Math.min(1, p.life / p.max * 1.8); m.makeScale(z, z, z); m.setPosition(p.x, p.y, p.z); this.bits.setMatrixAt(i, m);
    }
    this.bits.instanceMatrix.needsUpdate = true;
    this.tl.forEach((t, i) => { if (t.life <= 0) return; t.life -= dt; t.s += dt * 190; if (t.life <= 0) { this.tr.setMatrixAt(i, hide); return; } const len = Math.min(7, t.l - t.s, t.s + 1); q.setFromUnitVectors(Zp, t.d); m.compose(v.copy(t.a).addScaledVector(t.d, t.s + len / 2), q, s.set(0.018, 0.018, Math.max(0.1, len))); this.tr.setMatrixAt(i, m); });
    this.tr.instanceMatrix.needsUpdate = true;
    for (const f of this.fl) if (f.life > 0) { f.life -= dt; f.o.material.opacity = Math.max(0, f.life / f.max); if (f.life <= 0) f.o.visible = false; }
    this.light.intensity *= Math.exp(-dt * 22);
    for (const r of this.rings) if (r.life > 0) { r.life -= dt; const k = 1 - r.life / 0.25; r.o.scale.setScalar(0.5 + k * 4); r.o.material.opacity = 0.35 * (1 - k); if (r.life <= 0) r.o.visible = false; }
    for (const r of [...this.rockets]) {
      const hit = this.world.raycast(r.o.position, r.d, ROCKET_SPEED * dt); r.o.position.addScaledVector(v.set(r.d.x, r.d.y, r.d.z), hit ? hit.t : ROCKET_SPEED * dt);
      const p = r.o.position; this.bit(p.x, p.y, p.z, rr(-0.5, 0.5), rr(0, 0.6), rr(-0.5, 0.5), rr(0.08, 0.17), rr(0.3, 0.7), Math.random() < 0.3 ? 0xffb23e : 0xd8cfc4, -0.5, 2);
      if ((r.life -= dt) < 0 || (hit && !r.mine)) this.drop(r); else if (r.mine) r.mine(r, hit);
    }
  }
}
