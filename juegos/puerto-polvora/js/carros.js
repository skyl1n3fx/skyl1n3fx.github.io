// Vehículos y objetivos en pantalla: modelos, movimiento entre fotos, predicción de quien conduce y marcas de zonas y carga.
import * as T from 'three';
import { newCar, drive, seatPos, rayCar, near, aside, HALF_L, TOP, CAR_HP } from './vehicles.js';
import { TEAMS, ZONE_R } from './modes.js';
import { PONDS } from './salar-vista.js';

// Muchas cajas en una sola malla con color por vértice
function lump(list) {
  const P = [], N = [], C = [], c = new T.Color(); for (const [w, h, d, x, y, z, k, rx = 0, rz = 0] of list) { const g = new T.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).translate(x, y, z).toNonIndexed(); c.set(k); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
}
const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 }), lamp = new T.MeshBasicMaterial({ color: 0xfff2c4 }), mesh = (g, m = paint) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
let geo = null;
function parts() {
  if (geo) return geo; const K = 0x1c1f22, G = 0x33383c, B = 0xf4ead2, body = [0xd8472c, 0x2f74c8].map(c => { const D = new T.Color(c).multiplyScalar(0.62).getHex(); return lump([
    [1.7, 0.22, 4, 0, 0.52, 0, G], [1.72, 0.42, 1.15, 0, 0.8, -1.35, c], [1.5, 0.1, 1.05, 0, 1.04, -1.32, D], [0.5, 0.05, 1.06, 0, 1.1, -1.32, B], [1.8, 0.16, 0.2, 0, 0.5, -2.02, K], [1.3, 0.3, 0.06, 0, 0.82, -1.95, K], [1.8, 0.16, 0.2, 0, 0.5, 2.02, K],
    ...[-1, 1].flatMap(s => [[0.12, 0.42, 1.5, s * 0.84, 0.82, -0.02, c], [0.14, 0.12, 1.5, s * 0.84, 1.06, -0.02, D], [0.12, 0.5, 1.15, s * 0.84, 0.86, 1.32, c], [0.36, 0.1, 0.98, s * 0.9, 1.0, -1.32, D], [0.36, 0.1, 0.98, s * 0.9, 1.0, 1.32, D], [0.08, 0.72, 0.08, s * 0.74, 1.36, -0.66, G, 0.28], [0.09, 0.85, 0.09, s * 0.74, 1.4, 0.55, G], [0.5, 0.16, 0.5, s * 0.42, 0.74, 0.16, K], [0.5, 0.6, 0.14, s * 0.42, 1.0, 0.45, K, -0.12]]),
    [1.56, 0.08, 0.08, 0, 1.68, -0.57, G], [1.56, 0.09, 0.09, 0, 1.8, 0.55, G], [1.6, 0.3, 0.16, 0, 0.98, -0.72, K], [1.64, 0.08, 1.2, 0, 0.68, 1.3, K], [1.6, 0.4, 0.1, 0, 0.88, 1.92, c], [0.62, 0.62, 0.2, 0.42, 0.95, 2.08, K], [0.3, 0.3, 0.24, 0.42, 0.95, 2.1, B], [0.05, 1.9, 0.05, -0.76, 1.9, 1.86, K], [0.02, 0.34, 0.6, -0.76, 2.65, 1.55, c]]); });
  const wheel = new T.CylinderGeometry(0.43, 0.43, 0.32, 18).rotateZ(Math.PI / 2), hub = lump([[0.34, 0.3, 0.3, 0, 0, 0, B], [0.35, 0.1, 0.62, 0, 0, 0, G], [0.35, 0.62, 0.1, 0, 0, 0, G]]);
  const gun = lump([[0.16, 0.2, 0.7, 0, 0, -0.6, G], [0.07, 0.07, 0.95, 0, 0.03, -1.35, K], [0.11, 0.11, 0.16, 0, 0.03, -1.82, K], [0.18, 0.2, 0.26, 0.17, -0.06, -0.72, 0x5d6b45], [0.34, 0.3, 0.05, -0.36, -0.08, -0.98, 0x5a6266, -0.1], [0.34, 0.3, 0.05, 0.36, -0.08, -0.98, 0x5a6266, -0.1], [0.5, 0.05, 0.05, 0, -0.12, -0.96, K], [0.05, 0.16, 0.05, -0.1, -0.02, -0.22, 0x8f5227], [0.05, 0.16, 0.05, 0.1, -0.02, -0.22, 0x8f5227]]), post = lump([[0.1, 1.3, 0.1, 0, 1.35, 0.72, G], [0.3, 0.08, 0.3, 0, 0.75, 0.62, G]]);
  const load = lump([[1.5, 0.9, 1, 0, 0.45, 0, 0xb07a45], ...[-0.55, 0, 0.55].map(x => [0.1, 0.94, 1.04, x, 0.46, 0, 0x7d5230]), [1.54, 0.12, 1.04, 0, 0.9, 0, 0xf2b632], [0.5, 0.36, 1.06, 0, 0.48, 0, 0xf2b632]]);
  return (geo = { body, wheel, hub, gun, post, load });
}
class Car {
  constructor(i, tm, scene) {
    const p = parts(); this.i = i; this.tm = tm; this.scene = scene; this.root = new T.Group(); this.tilt = new T.Group(); this.root.rotation.order = 'YXZ'; this.root.add(this.tilt); this.tilt.add(mesh(p.body[tm]), mesh(p.post));
    for (const s of [-1, 1]) { const l = new T.Mesh(new T.BoxGeometry(0.24, 0.2, 0.05), lamp); l.position.set(s * 0.6, 0.84, -1.97); this.tilt.add(l); }
    const tyre = new T.MeshStandardMaterial({ color: 0x17181a, roughness: 0.95 }); this.wheels = [[-0.86, -1.32], [0.86, -1.32], [-0.86, 1.32], [0.86, 1.32]].map(([x, z]) => { const h = new T.Group(), r = new T.Group(); r.add(mesh(p.wheel, tyre), mesh(p.hub)); h.add(r); h.position.set(x, 0.43, z); this.root.add(h); return { h, r }; });
    this.gun = new T.Group(); this.gun.rotation.order = 'YXZ'; this.gun.position.set(0, 2.1, 1.2); this.gun.add(mesh(p.gun)); this.tilt.add(this.gun); this.box = mesh(p.load); this.box.scale.setScalar(0.62); this.box.position.set(0.42, 0.72, 1.62); this.tilt.add(this.box); this.box.visible = false;
    this.buf = []; this.cur = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, steer: 0, vx: 0, vz: 0 }; this.seats = [0, 0]; this.life = -1; this.alive = false; this.hp = CAR_HP; this.roll = 0; this.bob = 0; this.spin = 0; this.smoke = 0; this.off = { x: 0, y: 0, z: 0, yaw: 0 }; this.root.visible = false; scene.add(this.root);
  }
  dispose() { this.scene.remove(this.root); }
}
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Carros {
  constructor(scene, fx) { this.scene = scene; this.fx = fx; this.list = []; this.sim = null; this.mine = null; this.zones = []; this.marks = new T.Group(); scene.add(this.marks); this.cargo = null; this.bases = null; }
  clear() { this.list.forEach(c => c.dispose()); this.list = []; this.sim = null; this.mine = null; this.marks.clear(); this.zones = []; this.cargo = this.bases = null; }
  // Prepara la ronda: anillos de las zonas o bases y carga
  setup(world, mode, zones) {
    this.clear(); this.world = world;
    const beam = (c, r, h, o) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 28, 1, true).translate(0, h / 2, 0), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false, fog: false })); return m; }, ring = (r, w, c) => new T.Mesh(new T.RingGeometry(r - w, r, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }));
    for (const z of zones) { const g = new T.Group(), a = ring(ZONE_R, 0.22, 0xf4ead2), f = beam(0xf4ead2, ZONE_R, 1.5, 0.16), p = new T.Mesh(new T.RingGeometry(0.01, ZONE_R - 0.4, 48).rotateX(-Math.PI / 2), a.material.clone()); p.material.opacity = 0.2; g.add(a, f, p); g.position.set(z.x, z.y + 0.05, z.z); this.marks.add(g); this.zones.push({ ...z, own: -1, p: 0, a, f, fill: p, g }); }
    if (mode.cars) {
      this.list = world.pads.map((p, i) => new Car(i, p.tm, this.scene)); this.bases = world.bases;
      world.bases.forEach((b, i) => { const g = new T.Group(); g.add(ring(b.r, 0.35, TEAMS[i].color), beam(TEAMS[i].color, b.r, 1.1, 0.2)); g.position.set(b.x, 0.05, b.z); this.marks.add(g); });
      const g = new T.Group(); g.add(mesh(parts().load), beam(0xffc93d, 0.7, 22, 0.24), ring(3, 0.2, 0xffc93d)); this.marks.add(g); this.cargo = { g, x: 0, y: 0, z: 0, by: -1, on: 0 };
    }
  }
  sync(m, myId, still) {
    m.z?.forEach((z, i) => { if (this.zones[i]) Object.assign(this.zones[i], { own: z[0], p: z[1] }); }); if (m.g && this.cargo) Object.assign(this.cargo, { x: m.g[0], y: m.g[1], z: m.g[2], by: m.g[3], on: m.g[4] });
    if (!m.v || m.v.length !== this.list.length) { this.mine = this.sim = null; return; } let mine = null;
    for (const s of m.v) {
      const c = this.list[s[0]], q = { at: m.at, x: s[1], y: s[2], z: s[3], yaw: s[4], pitch: s[5], steer: s[6] }; c.hp = s[7]; c.alive = !!s[8]; c.seats = [s[10], s[11]]; c.load = !!s[12]; if (s[9] !== c.life) { c.life = s[9]; c.buf = []; Object.assign(c.cur, q, { vx: 0, vz: 0 }); c.off = { x: 0, y: 0, z: 0, yaw: 0 }; if (this.sim?.i === c.i) this.sim = null; }
      c.buf.push(q); if (c.buf.length > 30) c.buf.shift(); if (c.alive && still) for (const k of [0, 1]) if (c.seats[k] === myId) mine = { c, s: k };
    }
    // Al tomar el volante se parte de lo último que dijo el árbitro; al soltarlo, se vuelve a la foto sin salto
    if (mine?.s === 0) { if (!this.sim || this.sim.i !== mine.c.i) { const b = mine.c.buf, z = b[b.length - 1], y = b[Math.max(0, b.length - 4)], t = z.at - y.at; this.sim = Object.assign(newCar(mine.c.i, { ...z, tm: mine.c.tm }), { x: z.x, y: z.y, z: z.z, yaw: z.yaw, life: mine.c.life, vx: t ? (z.x - y.x) / t : 0, vz: t ? (z.z - y.z) / t : 0, speed: 0 }); } }
    else this.release(); this.mine = mine;
  }
  release() { if (this.sim) { const c = this.list[this.sim.i], z = c.buf[c.buf.length - 1]; if (z) c.off = { x: c.cur.x - z.x, y: c.cur.y - z.y, z: c.cur.z - z.z, yaw: turn(c.cur.yaw - z.yaw) }; } this.sim = this.mine = null; }
  fix(m) { if (this.sim && this.sim.life === m.life) Object.assign(this.sim, { x: m.s[0], y: m.s[1], z: m.s[2], yaw: m.s[3], fy: m.s[1], ry: m.s[1], fv: 0, rv: 0, vx: 0, vz: 0, pitch: 0 }); }
  drive(inp, dt) { const s = this.sim; if (!s) return null; s.load = this.list[s.i].load; drive(this.world, s, inp, dt, this.list.filter(c => c.i !== s.i && c.alive).map(c => ({ ...c.cur, alive: true }))); return s; }
  update(dt, at, now) {
    for (const z of this.zones) { const c = z.own >= 0 ? TEAMS[z.own].color : '#f4ead2', k = Math.abs(z.p); z.a.material.color.set(c); z.f.material.color.set(c); z.fill.material.color.set(Math.abs(z.p) > 0.01 ? TEAMS[z.p > 0 ? 1 : 0].color : c); z.fill.scale.setScalar(Math.max(0.01, Math.sqrt(k))); z.f.material.opacity = 0.14 + 0.05 * Math.sin(now * 2); }
    if (this.cargo) { const g = this.cargo, on = g.on && g.by < 0; g.g.visible = !!on; g.g.position.set(g.x, g.y + 0.04, g.z); g.g.children[0].rotation.y = now * 0.6; g.g.children[0].position.y = 0.25 + Math.sin(now * 2) * 0.12; }
    for (const c of this.list) {
      const o = c.cur, b = c.buf, px = o.x, pz = o.z, pyaw = o.yaw; c.root.visible = c.alive; if (!c.alive || !b.length) continue;
      if (this.sim?.i === c.i) { const s = this.sim; Object.assign(o, { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch, steer: s.steer }); }
      else { let i = b.length - 1; while (i > 0 && b[i].at > at) i--; const p = b[i], q = b[i + 1] || p, k = q === p ? 0 : Math.min(1, Math.max(0, (at - p.at) / (q.at - p.at))), f = c.off, e = Math.exp(-dt * 7); f.x *= e; f.y *= e; f.z *= e; f.yaw *= e; o.x = p.x + (q.x - p.x) * k + f.x; o.y = p.y + (q.y - p.y) * k + f.y; o.z = p.z + (q.z - p.z) * k + f.z; o.yaw = p.yaw + turn(q.yaw - p.yaw) * k + f.yaw; o.pitch = p.pitch + (q.pitch - p.pitch) * k; o.steer = p.steer + (q.steer - p.steer) * k; }
      const m = Math.min(1, dt * 12); if (dt > 1e-4) { o.vx += (Math.max(-30, Math.min(30, (o.x - px) / dt)) - o.vx) * m; o.vz += (Math.max(-30, Math.min(30, (o.z - pz) / dt)) - o.vz) * m; } const sx = -Math.sin(o.yaw), sz = -Math.cos(o.yaw), f = o.vx * sx + o.vz * sz, l = -o.vx * sz + o.vz * sx, v = Math.hypot(o.vx, o.vz);
      // Suspensión: cabecea al frenar y se ladea en las curvas
      const w = dt > 1e-4 ? turn(o.yaw - pyaw) / dt : 0; c.roll += (Math.max(-0.12, Math.min(0.12, -w * f * 0.0042)) - c.roll) * Math.min(1, dt * 7); c.squat = (c.squat || 0) + (Math.max(-0.05, Math.min(0.05, (f - (c.f0 ?? f)) * 0.012 / Math.max(0.016, dt) * 0.3)) - (c.squat || 0)) * Math.min(1, dt * 6); c.f0 = f;
      c.root.position.set(o.x, Math.max(0, o.y - Math.min(0.3, Math.abs(Math.tan(o.pitch)))), o.z); /* el eje se apoya en el borde de delante: en rampa se baja el dibujo */ c.root.rotation.set(o.pitch, o.yaw, 0); c.tilt.rotation.set(c.squat, 0, c.roll); c.tilt.position.y = Math.sin(now * 21 + c.i) * 0.006 * (c.seats[0] ? 1 : 0) + Math.sin(now * 13 + c.i) * 0.0014 * v;
      c.spin -= f * dt / 0.43; c.wheels.forEach((q, i) => { q.r.rotation.x = c.spin; q.h.rotation.y = i < 2 ? -o.steer * 0.5 : 0; }); c.box.visible = c.load;
      // Polvo de sal, salpicaduras y humo de avería
      if (v > 5 && o.y < 0.3 && (c.smoke -= dt * v) < 0) { c.smoke = 1.5; const s = Math.random() < 0.5 ? -1 : 1, x = o.x - sx * 1.5 - sz * s * 0.8, z = o.z - sz * 1.5 + sx * s * 0.8, wet = PONDS.some(p => Math.hypot(p[0] - o.x, p[1] - o.z) < p[2]); for (let i = 0; i < (wet ? 5 : Math.abs(l) > 3 ? 3 : 1); i++) this.fx.bit(x, 0.15, z, -sx * 2 + Math.random() * 3 - 1.5, wet ? 3 + Math.random() * 3 : 0.8 + Math.random(), -sz * 2 + Math.random() * 3 - 1.5, wet ? 0.08 : 0.16 + Math.random() * 0.16, wet ? 0.6 : 0.8, wet ? 0x9fe3dc : 0xf3ece0, wet ? 14 : -0.4, wet ? 0 : 2.5); }
      if (c.hp < CAR_HP * 0.45 && Math.random() < dt * (c.hp < CAR_HP * 0.2 ? 40 : 14)) this.fx.bit(o.x + sx * 1.4, o.y + 1.1, o.z + sz * 1.4, Math.random() - 0.5, 1.5 + Math.random(), Math.random() - 0.5, 0.14 + Math.random() * 0.14, 1, c.hp < CAR_HP * 0.2 && Math.random() < 0.3 ? 0xffa23e : 0x3a3633, -1, 1);
    }
  }
  // Sienta a los personajes: el conductor de frente y quien dispara mirando a donde apunta
  seat(actors, doll) {
    for (const a of actors.values()) a.ride = null;
    for (const c of this.list) if (c.alive) c.seats.forEach((id, s) => {
      const a = actors.get(id) || (doll && this.mine?.c === c && this.mine.s === s ? doll : null); if (a?.alive) { const p = seatPos(c.cur, s), y = s ? a.yaw : c.cur.yaw; a.ride = c; a.pos.set(p.x, p.y, p.z); a.fl = s ? 2 : 3; a.vx = a.vz = 0; a.hip = 0; a.root.position.copy(a.pos); a.root.rotation.y = y; a.body.position.set(0, s ? 0 : -0.5, 0); a.legs.forEach(l => l.rotation.set(s ? 0 : 1.35, 0, 0)); a.knees.forEach(l => (l.rotation.x = s ? -0.05 : -0.9)); a.top.rotation.set(0, 0, 0); a.guns.forEach(g => (g.visible = false)); if (!s) { a.arms.rotation.x = -0.25; a.head.rotation.x = 0; } }
      if (s === 1 && (id === 0 || a)) { const k = Math.min(1, 0.35); c.gun.rotation.y += turn((id ? turn(a.yaw - c.cur.yaw) : 0) - c.gun.rotation.y) * k; c.gun.rotation.x += ((id ? a.pitch : 0) - c.gun.rotation.x) * k; }
    });
  }
  aim(yaw, pitch) { const c = this.mine?.c; if (c && this.mine.s === 1) { c.tilt.rotation.set(0, 0, 0); c.gun.rotation.y = turn(yaw - c.cur.yaw); c.gun.rotation.x = pitch - c.cur.pitch * Math.cos(yaw - c.cur.yaw); } }
  muzzle(id, out) { const c = this.list.find(q => q.alive && q.seats[1] === id); if (!c) return null; c.root.updateMatrixWorld(true); return c.gun.localToWorld(out.set(0, 0.03, -1.95)); }
  ray(o, d, max, tm) { let b = null, t = max; for (const c of this.list) if (c.alive && c.tm !== tm) { const h = rayCar(o, d, c.cur, t); if (h !== null) { t = h; b = c; } } return b && { t, c: b }; }
  close(me, tm) { let b = null, bd = 2.6; for (const c of this.list) if (c.alive && c.tm === tm) { const d = near(c.cur, me); if (d < bd) { bd = d; b = c; } } return b; }
  aside(me) { for (const c of this.list) if (c.alive) aside(this.world, c.cur, me); }
  loudest(p) { let v = 0; for (const c of this.list) if (c.alive && c.seats[0]) v = Math.max(v, (0.35 + Math.hypot(c.cur.vx, c.cur.vz) / TOP * 0.65) / (1 + Math.hypot(c.cur.x - p.x, c.cur.z - p.z) * 0.16)); return v; }
}
export { HALF_L, seatPos };
