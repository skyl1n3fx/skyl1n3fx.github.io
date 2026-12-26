// Partículas, trazadoras, marcas de bala y explosiones con reservas fijas (sin crear objetos por disparo).
import * as T from 'three';
import { buildRocket } from './actors.js';
import { ROCKET_SPEED } from './weapons.js';
import { Humo } from './humo.js';
const N = 900, DEC = 160, TR = 64;
const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), v = new T.Vector3(), Zp = new T.Vector3(0, 0, 1), hide = new T.Matrix4().makeScale(0, 0, 0), col = new T.Color();
const CHISPA = [new T.Color(5, 3.6, 1.6), new T.Color(4, 1.6, 0.3), new T.Color(2.6, 0.6, 0.1), new T.Color(0x3a322d)];
const rr = (a, b) => a + Math.random() * (b - a);

export class FX {
  constructor(scene, world) {
    this.scene = scene; this.world = world; this.humo = new Humo(scene);
    this.bits = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial(), N); this.p = [...Array(N)].map(() => ({ life: 0 })); this.pi = 0;
    this.dec = new T.InstancedMesh(new T.CircleGeometry(0.055, 8), new T.MeshBasicMaterial({ color: 0x1b1714, polygonOffset: true, polygonOffsetFactor: -4, transparent: true, opacity: 0.75, depthWrite: false }), DEC); this.di = 0;
    this.tr = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: new T.Color(2.6, 2.1, 1.2), transparent: true, opacity: 0.8 }), TR); this.tl = [...Array(TR)].map(() => ({ life: 0 })); this.ti = 0;
    for (const o of [this.bits, this.dec, this.tr]) { for (let i = 0; i < o.count; i++) o.setMatrixAt(i, hide); o.frustumCulled = false; scene.add(o); }
    for (let i = 0; i < N; i++) this.bits.setColorAt(i, col.set(0xffffff));
    const flashTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, '#fff'); r.addColorStop(0.18, 'rgba(255,226,150,.8)'); r.addColorStop(0.45, 'rgba(255,140,50,.22)'); r.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); g.translate(64, 64); for (let i = 0; i < 7; i++) { g.rotate(0.9); const l = 36 + (i * 37) % 27; g.beginPath(); g.moveTo(0, -8); g.lineTo(l, 0); g.lineTo(0, 8); g.fill(); } return new T.CanvasTexture(c); })();
    this.flashMat = new T.SpriteMaterial({ map: flashTex, color: new T.Color(2.2, 1.75, 1.1), blending: T.AdditiveBlending, depthWrite: false, fog: false });
    this.fl = [...Array(12)].map(() => { const o = new T.Sprite(this.flashMat.clone()); o.visible = false; scene.add(o); return { o, life: 0 }; }); this.fi = 0;
    this.light = new T.PointLight(0xffb45e, 0, 16, 1.6); scene.add(this.light);
    this.rockets = [];
  }
  setWorld(w) { this.world = w; this.humo.limpia(); for (let i = 0; i < DEC; i++) this.dec.setMatrixAt(i, hide); this.dec.instanceMatrix.needsUpdate = true; this.rockets.slice().forEach(r => this.drop(r)); }
  bit(x, y, z, vx, vy, vz, size, life, color, g = 14, drag = 0) { Object.assign(this.p[this.pi], { x, y, z, vx, vy, vz, size, life, max: life, g, drag }); this.bits.setColorAt(this.pi, col.set(color)); this.bits.instanceColor.needsUpdate = true; this.pi = (this.pi + 1) % N; }
  flash(p, size, life = 0.05) { const f = this.fl[this.fi++ % 12]; f.o.position.copy(p); f.o.scale.setScalar(size); f.o.material.rotation = Math.random() * 6; f.o.visible = true; f.life = f.max = life; this.light.position.copy(p); this.light.intensity = size * 22; }
  tracer(a, b) { const t = this.tl[this.ti]; const d = v.copy(b).sub(a), l = d.length(); if (l < 2) return; t.a = a.clone(); t.d = d.clone().divideScalar(l); t.l = l; t.s = 0; t.life = l / 190; t.i = this.ti; this.ti = (this.ti + 1) % TR; }
  impact(p, n, color = 0xcbb79a) {
    for (let i = 0; i < 5; i++) this.bit(p.x, p.y, p.z, n.nx * 3 + rr(-2, 2), n.ny * 3 + rr(-0.5, 2.5), n.nz * 3 + rr(-2, 2), rr(0.015, 0.045), rr(0.25, 0.6), color);
    this.humo.echa(p.x + n.nx * 0.05, p.y + n.ny * 0.05, p.z + n.nz * 0.05, n.nx * 1.3, n.ny * 1.3 + 0.3, n.nz * 1.3, 0.05, 0.3, 0.5, 0xd8c8b0, { alfa: 0.5 });
    q.setFromUnitVectors(Zp, v.set(n.nx, n.ny, n.nz)); m.compose(v.set(p.x + n.nx * 0.012, p.y + n.ny * 0.012, p.z + n.nz * 0.012), q, s.set(1, 1, 1)); this.dec.setMatrixAt(this.di, m); this.di = (this.di + 1) % DEC; this.dec.instanceMatrix.needsUpdate = true;
  }
  hit(p, color, n = 7) { for (let i = 0; i < n; i++) this.bit(p.x, p.y, p.z, rr(-3, 3), rr(0, 4), rr(-3, 3), rr(0.03, 0.07), rr(0.3, 0.6), i % 3 ? color : 0xfff3d6); }
  confetti(p, color) { for (let i = 0; i < 34; i++) this.bit(p.x, p.y + rr(0.3, 1.6), p.z, rr(-5, 5), rr(1, 8), rr(-5, 5), rr(0.04, 0.12), rr(0.5, 1.2), i % 4 ? color : 0xfff3d6); }
  shell(p, d, size = 0.009, color = 0xb98a34) { this.bit(p.x, p.y, p.z, -d.z * 2.5 + rr(-0.4, 0.4), 2.4, d.x * 2.5 + rr(-0.4, 0.4), size, 0.7, color); }
  puff(p, d, n, size) { for (let i = 0; i < Math.min(n, 5); i++) { const s = rr(1, 5); this.humo.echa(p.x, p.y, p.z, d.x * s + rr(-0.4, 0.4), d.y * s + rr(0, 0.4), d.z * s + rr(-0.4, 0.4), size, size * rr(4, 7), rr(0.35, 0.8), i % 2 ? 0xd8cfc4 : 0xb9aea4, { alfa: 0.38, freno: 5 }); } }
  fiesta(p, colors) { for (let i = 0; i < 6; i++) this.bit(p.x + rr(-1.4, 1.4), p.y + rr(2.4, 3.2), p.z + rr(-1.4, 1.4), rr(-1, 1), rr(0, 2), rr(-1, 1), rr(0.03, 0.07), rr(1.2, 2), colors[Math.floor(Math.random() * colors.length)], 3, 1.5); }
  boom(p) {
    this.flash(p, 7, 0.12); this.light.intensity = 420; const H = this.humo;
    for (let i = 0; i < 26; i++) { const a = rr(0, 6.28), e = rr(-0.1, 1), sp = rr(5, 15), c = Math.sqrt(Math.max(0, 1 - e * e)); this.bit(p.x, p.y, p.z, Math.cos(a) * c * sp, e * sp, Math.sin(a) * c * sp, rr(0.02, 0.06), rr(0.3, 0.9), CHISPA[i % 4], 9, 1.6); }
    const s = this.world.raycast({ x: p.x, y: p.y + 0.1, z: p.z }, { x: 0, y: -1, z: 0 }, 1.6), piso = s ? p.y + 0.1 - s.t : -99;
    for (let i = 0; i < 20; i++) { const a = rr(0, 6.28), e = rr(-0.15, 1), sp = rr(2, 8), c = Math.sqrt(Math.max(0, 1 - e * e)); H.echa(p.x, p.y + 0.1, p.z, Math.cos(a) * c * sp, e * sp * 0.8, Math.sin(a) * c * sp, rr(0.3, 0.6), rr(0.9, 1.5), rr(0.45, 1), 0x6a5f58, { calor: rr(0.95, 1.4), alfa: 0.95, sube: 2.4, freno: 4.5, piso }); } // bola de fuego
    for (let i = 0; i < 9; i++) H.echa(p.x + rr(-0.7, 0.7), p.y + rr(0.2, 0.9), p.z + rr(-0.7, 0.7), rr(-0.7, 0.7), rr(1.2, 2.6), rr(-0.7, 0.7), 0.5, rr(1.3, 2), rr(1, 1.9), i % 2 ? 0x8d8178 : 0x5e5651, { alfa: 0.55, sube: 0.5, freno: 1.3, piso }); // columna que queda
    if (s) { H.quema({ x: p.x, y: p.y + 0.1 - s.t, z: p.z }, s, rr(3, 3.8)); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + rr(0, 0.5), v = rr(7, 10); H.echa(p.x, p.y + 0.15 - s.t + 0.15, p.z, Math.cos(a) * v, 0.2, Math.sin(a) * v, 0.25, rr(0.6, 1), rr(0.4, 0.7), 0xcdbca0, { alfa: 0.4, sube: 0.3, freno: 5, piso }); } } // polvo a ras de suelo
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
    this.bits.instanceMatrix.needsUpdate = true; this.humo.update(dt);
    this.tl.forEach((t, i) => { if (t.life <= 0) return; t.life -= dt; t.s += dt * 190; if (t.life <= 0) { this.tr.setMatrixAt(i, hide); return; } const len = Math.min(7, t.l - t.s, t.s + 1); q.setFromUnitVectors(Zp, t.d); m.compose(v.copy(t.a).addScaledVector(t.d, t.s + len / 2), q, s.set(0.018, 0.018, Math.max(0.1, len))); this.tr.setMatrixAt(i, m); });
    this.tr.instanceMatrix.needsUpdate = true;
    for (const f of this.fl) if (f.life > 0) { f.life -= dt; f.o.material.opacity = Math.max(0, f.life / f.max); if (f.life <= 0) f.o.visible = false; }
    this.light.intensity *= Math.exp(-dt * 22);
    for (const r of [...this.rockets]) {
      const hit = this.world.raycast(r.o.position, r.d, ROCKET_SPEED * dt); r.o.position.addScaledVector(v.set(r.d.x, r.d.y, r.d.z), hit ? hit.t : ROCKET_SPEED * dt);
      const p = r.o.position; if ((r.smoke -= dt) < 0) { r.smoke = 0.022; this.humo.echa(p.x - r.d.x * 0.4, p.y - r.d.y * 0.4, p.z - r.d.z * 0.4, rr(-0.4, 0.4), rr(0, 0.5), rr(-0.4, 0.4), 0.09, rr(0.3, 0.5), rr(0.5, 0.95), 0xd8cfc4, { calor: 0.75, alfa: 0.6 }); }
      if ((r.life -= dt) < 0 || (hit && !r.mine)) this.drop(r); else if (r.mine) r.mine(r, hit);
    }
  }
}
