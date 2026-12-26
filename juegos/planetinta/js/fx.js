// Salpicaduras (reserva fija de gotitas instanciadas), confeti y potenciadores.
import * as T from 'three';
import { R, PAINT, COL, INK, join, ball, wet } from './look.js';
import { sphere } from './worlds.js';
import { tangent, cross } from './sphere.js';
const N = 520, rand = (a, b) => a + Math.random() * (b - a);

export class Fx {
  constructor(scene) {
    this.m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), wet('#ffffff', { clearcoat: 0.5 }), N); this.m.frustumCulled = false; this.m.castShadow = true; scene.add(this.m);
    this.m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3);
    this.x = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.s = new Float32Array(N); this.life = new Float32Array(N); this.next = 0; this.o = new T.Object3D(); this.col = new Float32Array(N * 3); this.m.count = 0;
    this.items = new Map(); this.scene = scene; this.geo = itemGeos(); this.itemMat = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.6 });
    this.padG = join([[new T.CylinderGeometry(0.62, 0.7, 0.12, 24), '#fffaf0'], [new T.TorusGeometry(0.62, 0.06, 8, 28).rotateX(Math.PI / 2).translate(0, 0.06, 0), '#ffffff']]); this.padM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  }
  one(p, h, v, size, color, life = 3) { const i = this.next = (this.next + 1) % N, k = i * 3; for (let j = 0; j < 3; j++) { this.x[k + j] = p[j] * h; this.v[k + j] = v[j]; } this.s[i] = size; this.life[i] = life; this.col[k] = color.r; this.col[k + 1] = color.g; this.col[k + 2] = color.b; }
  // Camino de goterones hasta el punto donde se cierra el lazo
  trail(path, color, t, k) {
    const m = this.dots ||= (() => { const d = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 0.4 }), 24); d.frustumCulled = false; this.goal = new T.Mesh(new T.TorusGeometry(0.46, 0.085, 10, 28).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#fffaf0', emissive: '#fffaf0', emissiveIntensity: 0.35, roughness: 0.5 })); this.scene.add(d, this.goal); return d; })();
    this.goal.visible = !!path; if (!path) { m.count = 0; return; } m.material.color.copy(color); const o = this.o, n = Math.min(24, path.length);
    for (let i = 0; i < n; i++) { const p = path[i], last = i === n - 1, s = last ? 0.2 : 0.12 + 0.07 * Math.max(0, Math.sin(t * 9 - i * 0.9)); o.position.set(p[0], p[1], p[2]).multiplyScalar(R + 0.24); o.quaternion.setFromUnitVectors(UP, V.set(...p)); o.scale.set(s, s * 0.75, s).multiplyScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (last) { this.goal.position.copy(o.position); this.goal.quaternion.copy(o.quaternion); this.goal.scale.setScalar((1 + Math.sin(t * 9) * 0.14) * (0.6 + k * 0.4)); } }
    m.count = n; m.instanceMatrix.needsUpdate = true;
  }
  // Reventón: n gotitas desde p en todas direcciones hacia arriba
  burst(p, color, n, force = 6, size = 0.16, dir = null) {
    const x = tangent(p, [0.3, 0.8, 0.5]), y = cross(p, x);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = force * Math.sqrt(Math.random()) * 0.75, u = force * rand(0.55, 1.2); this.one(p, R + 0.5, [0, 1, 2].map(j => p[j] * u + (x[j] * Math.cos(a) + y[j] * Math.sin(a)) * r + (dir ? dir[j] * force * 0.7 : 0)), size * rand(0.4, 1.35), color); }
  }
  confetti(p) { for (let i = 0; i < 6; i++) { const q = tangent(p, [rand(-1, 1), rand(-1, 1), rand(-1, 1)]), h = rand(1, 9); this.one([0, 1, 2].map(j => p[j] + q[j] * rand(0, 0.8)), R + 5 + h * 0.4, p.map(v => v * rand(1, 4)), rand(0.08, 0.2), COL[Math.floor(Math.random() * 8)], 4); } }

  update(dt, t, eye) {
    const g = 17 * dt, { x, v, s, life, col } = this; let n = 0; // solo se dibujan las vivas
    for (let i = 0; i < N; i++) {
      if (life[i] <= 0) continue; const k = i * 3; life[i] -= dt;
      const h = Math.hypot(x[k], x[k + 1], x[k + 2]); let stretch = 1, flat = 1;
      if (h > R + 0.08) { for (let j = 0; j < 3; j++) { v[k + j] -= x[k + j] / h * g; x[k + j] += v[k + j] * dt; } stretch = 1 + Math.min(0.8, Math.hypot(v[k], v[k + 1], v[k + 2]) * 0.05); }
      else { life[i] = Math.min(life[i], 0.45); flat = 0.35; }
      const f = Math.min(1, life[i] / 0.4) * s[i] * Math.min(1, Math.hypot(x[k] - eye.x, x[k + 1] - eye.y, x[k + 2] - eye.z) / 7) ** 1.5; this.o.position.set(x[k], x[k + 1], x[k + 2]);
      if (flat < 1) this.o.quaternion.setFromUnitVectors(UP, V.set(x[k] / h, x[k + 1] / h, x[k + 2] / h)); else this.o.quaternion.setFromUnitVectors(UP, V.set(v[k], v[k + 1], v[k + 2]).normalize());
      if (life[i] <= 0) continue; this.o.scale.set(f * (flat < 1 ? 1.7 : 1 / Math.sqrt(stretch)), f * (flat < 1 ? 0.35 : stretch), f * (flat < 1 ? 1.7 : 1 / Math.sqrt(stretch)));
      this.o.updateMatrix(); this.m.instanceColor.setXYZ(n, col[k], col[k + 1], col[k + 2]); this.m.setMatrixAt(n++, this.o.matrix);
    }
    this.m.count = n; this.m.instanceColor.needsUpdate = true;
    this.m.instanceMatrix.needsUpdate = true;
    for (const it of this.items.values()) { it.k += (1 - it.k) * Math.min(1, dt * 7); it.g.scale.setScalar(it.k * (1 + Math.sin(t * 4 + it.t) * 0.03)); it.o.position.y = 0.95 + Math.sin(t * 2.4 + it.t) * 0.12; it.o.rotation.y = t * 1.6; }
  }
  sync(list) {
    const keep = new Set(list.map(i => i[0]));
    for (const [id, it] of this.items) if (!keep.has(id)) { this.scene.remove(it.g); this.items.delete(id); }
    for (const [id, type, tile] of list) if (!this.items.has(id)) {
      const g = new T.Group(), d = sphere.dirs[tile], pad = new T.Mesh(this.padG, this.padM), o = new T.Mesh(this.geo[type], this.itemMat); pad.position.y = 0.2; pad.receiveShadow = o.castShadow = true; o.scale.setScalar(1.15); g.add(pad, o);
      g.position.set(...d).multiplyScalar(R); g.quaternion.setFromUnitVectors(UP, new T.Vector3(...d)); g.scale.setScalar(0.01); this.scene.add(g); this.items.set(id, { g, o, k: 0.01, t: Math.random() * 6 });
    }
  }
}
const UP = new T.Vector3(0, 1, 0), V = new T.Vector3();
function itemGeos() {
  const cyl = (a, b, h, y) => new T.CylinderGeometry(a, b, h, 16).translate(0, y, 0), ext = (pts, d) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }).translate(0, 0, -d / 2); };
  const sh = new T.Shape(); sh.moveTo(0, 0.42); sh.quadraticCurveTo(0.2, 0.34, 0.38, 0.34); sh.quadraticCurveTo(0.42, -0.2, 0, -0.46); sh.quadraticCurveTo(-0.42, -0.2, -0.38, 0.34); sh.quadraticCurveTo(-0.2, 0.34, 0, 0.42);
  const shield = new T.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -0.06);
  return [
    join([[cyl(0.07, 0.09, 0.5, 0.3), '#e08a4a'], [new T.BoxGeometry(0.62, 0.16, 0.2).translate(0, 0.02, 0), '#d9d4cc'], [new T.BoxGeometry(0.6, 0.3, 0.16).translate(0, -0.2, 0), '#fff0d8'], [new T.BoxGeometry(0.61, 0.12, 0.18).translate(0, -0.36, 0), PAINT[1].hex]].map(([g, c]) => [g.rotateZ(0.5), c])),
    join([[ext([[0.1, 0.5], [-0.28, -0.04], [-0.04, -0.04], [-0.12, -0.5], [0.28, 0.1], [0.04, 0.1]], 0.14), '#ffc01e']]),
    join([[ball(0.36, 0, -0.06, 0, 1, 1, 1, 16), '#4a3a3a'], [cyl(0.11, 0.13, 0.12, 0.32), '#8a7565'], [new T.TorusGeometry(0.12, 0.03, 8, 14, 2.4).translate(0.12, 0.4, 0), '#f0d9b0'], [ball(0.08, 0.05, 0.53, 0), PAINT[0].hex], [ball(0.07, -0.14, 0.08, 0.3, 1, 1.2, 0.5), '#ffffff']]),
    join([[shield, '#6cc5f0'], [ball(0.14, 0, 0.02, 0.1, 1, 1.2, 0.5), '#fffaf0'], [ball(0.14, 0, 0.02, -0.1, 1, 1.2, 0.5), '#fffaf0']]),
  ];
}
