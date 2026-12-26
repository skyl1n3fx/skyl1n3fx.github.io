// Partículas de barro y vapor: una sola malla instanciada con reserva fija.
import * as T from 'three';
const MAX = 420;
export class Fx {
  constructor(scene) {
    this.p = Array.from({ length: MAX }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: 0, max: 1, a: 0.1, b: 0, drag: 0, floor: false })); this.i = 0;
    this.m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial(), MAX); this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.c = new T.Color(); for (let i = 0; i < MAX; i++) this.m.setColorAt(i, this.c); this.zero = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < MAX; i++) this.m.setMatrixAt(i, this.zero); this.C = Array.from({ length: MAX }, () => new T.Color()); this.m.count = 0; this.M = new T.Matrix4(); scene.add(this.m);
  }
  one(x, y, z, vx, vy, vz, color, a, b, life, g = 0, drag = 0, floor = false) { const i = this.i = (this.i + 1) % MAX, p = this.p[i]; Object.assign(p, { on: true, x, y, z, vx, vy, vz, a, b, life, max: life, g, drag, floor }); this.C[i].set(color); }
  burst(x, y, z, color, n = 12, v = 2.5, s = 0.06, up = 2.5) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, k = (0.4 + Math.random() * 0.6) * v; this.one(x, y, z, Math.cos(a) * k, Math.random() * up + 0.6, Math.sin(a) * k, Array.isArray(color) ? color[i % color.length] : color, s * (0.6 + Math.random() * 0.8), 0, 0.45 + Math.random() * 0.4, 9, 0, true); } }
  steam(x, y, z, light = 1) { const c = light > 0.8 ? '#fffdf6' : light > 0.5 ? '#d9d2c2' : light > 0.35 ? '#a39a8c' : '#5f574e'; this.one(x + (Math.random() - 0.5) * 0.25, y, z + (Math.random() - 0.5) * 0.25, 0.12, 0.7 + Math.random() * 0.4, -0.05, c, 0.05, 0.2, 1.1 + Math.random() * 0.5); }
  bubble(x, y, z, color) { this.one(x, y, z, 0, 0.06, 0, color, 0.02, 0.055 + Math.random() * 0.03, 0.4); }
  spark(x, y, z) { this.one(x, y, z, (Math.random() - 0.5) * 1.2, 1.5 + Math.random(), (Math.random() - 0.5) * 1.2, '#ffb340', 0.035, 0, 0.6, 1); }
  dust(x, z, n = 3) { for (let i = 0; i < n; i++) this.one(x + (Math.random() - 0.5) * 0.2, 0.06, z + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.9, 0.4 + Math.random() * 0.4, (Math.random() - 0.5) * 0.9, '#f4e4c8', 0.09, 0.01, 0.4, 0, 2); }
  water(x, y, z, fx, fz) { for (let i = 0; i < 2; i++) { const s = (Math.random() - 0.5) * 0.7; this.one(x, y, z, fx * 3.4 - fz * s, 1.1 + Math.random() * 0.7, fz * 3.4 + fx * s, i ? '#a9dfe6' : '#6fc0cc', 0.055, 0.03, 0.55, 7.5); } }
  update(dt) { let n = 0; for (let i = 0; i < MAX; i++) { const p = this.p[i]; if (!p.on) continue; if ((p.life -= dt) <= 0) { p.on = false; continue; } p.vy -= p.g * dt; if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.floor && p.y < 0.04) { p.y = 0.04; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; } const k = p.life / p.max, s = p.b > p.a ? (p.a + (p.b - p.a) * (1 - k)) * Math.min(1, k * 4) : p.b + (p.a - p.b) * k; this.m.setColorAt(n, this.C[i]); this.m.setMatrixAt(n++, this.M.makeScale(s, s, s).setPosition(p.x, p.y, p.z)); } this.m.count = n; this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; }
}
