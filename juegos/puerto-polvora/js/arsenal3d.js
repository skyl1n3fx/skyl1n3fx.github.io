// Modelos de las armas nuevas, sus animaciones en primera persona y el vuelo de arpones y granadas en pantalla.
import * as T from 'three';
import { boltAt, between, newNade, stepNade, BOLT_LIFE } from './arsenal.js';
import { rayPlayer } from './weapons.js';

const M = (c, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const steel = M(0x565d66, 0.32, 0.7), dark = M(0x1c1f23, 0.55, 0.35), wood = M(0x8f5227, 0.55), rosewood = M(0x5e2a18, 0.45), brass = M(0xd8a13c, 0.35, 0.75), red = M(0xc8402b, 0.5), teal = M(0x1f7f8c, 0.5), cream = M(0xf0e2c4, 0.8), blade = M(0xd3dade, 0.22, 0.6), olive = M(0x5d6b45, 0.7), mustard = M(0xf2b632, 0.5);
const box = (g, w, h, d, x, y, z, m, rx = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
const tube = (g, r, len, x, y, z, m, r2 = r, seg = 14) => { const o = new T.Mesh(new T.CylinderGeometry(r2, r, len, seg), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); g.add(o); return o; };
const ring = (g, r, t, x, y, z, m, arc = Math.PI * 2) => { const o = new T.Mesh(new T.TorusGeometry(r, t, 6, 18, arc), m); o.position.set(x, y, z); g.add(o); return o; };
// Barra entre dos puntos
const rod = (g, a, b, w, h, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, 1), m), p = new T.Vector3(...a), q = new T.Vector3(...b); o.position.copy(p).add(q).multiplyScalar(0.5); o.scale.z = p.distanceTo(q); o.lookAt(q); g.add(o); return o; };
// Perfil recortado: puntos [adelante, arriba]
const plate = (g, pts, thick, m, curve) => { const s = new T.Shape(); if (curve) curve(s); else { s.moveTo(...pts[0]); pts.slice(1).forEach(p => s.lineTo(...p)); s.closePath(); } const geo = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.45, bevelSize: thick * 0.45, bevelSegments: 1, curveSegments: 14 }); geo.translate(0, 0, -thick / 2); geo.rotateY(Math.PI / 2); const o = new T.Mesh(geo, m); g.add(o); return o; };

// Mismo convenio que buildGun: el cañón apunta a -Z y el origen queda en la empuñadura
export function buildNewGun(i) {
  const g = new T.Group(); let tip = 0.5, mag = null, move = null, hand = [-0.02, -0.01, -0.42, 0.5, -0.55]; const extra = {};
  if (i === 4) { // revólver de cañón largo
    plate(g, [[-0.05, 0.05], [-0.045, 0.115], [0.02, 0.13], [0.17, 0.13], [0.17, 0.112], [0.045, 0.112], [0.045, 0.045], [0.17, 0.045], [0.17, 0.02], [0.03, 0.015]], 0.03, steel);
    tube(g, 0.0175, 0.32, 0, 0.1, -0.32, steel, 0.0165); box(g, 0.013, 0.014, 0.31, 0, 0.122, -0.325, steel); tube(g, 0.01, 0.2, 0, 0.066, -0.265, dark); tube(g, 0.021, 0.022, 0, 0.1, -0.474, dark); box(g, 0.008, 0.026, 0.026, 0, 0.142, -0.46, brass);
    mag = new T.Group(); const drum = tube(mag, 0.043, 0.112, 0, 0, 0, dark, 0.043, 18); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; tube(mag, 0.0115, 0.006, Math.cos(a) * 0.027, Math.sin(a) * 0.027, 0.058, brass); const f = box(mag, 0.016, 0.006, 0.07, Math.cos(a + 0.52) * 0.041, Math.sin(a + 0.52) * 0.041, -0.022, steel); f.rotation.z = a + 0.52 + Math.PI / 2; } drum.castShadow = true;
    mag.position.set(0, 0.08, -0.108); g.add(mag);
    plate(g, [[-0.055, 0.075], [0.015, 0.05], [-0.005, -0.03], [-0.045, -0.11], [-0.105, -0.095], [-0.082, 0]], 0.036, rosewood); box(g, 0.05, 0.014, 0.014, 0, -0.01, 0.045, brass);
    const guard = ring(g, 0.034, 0.005, 0, 0.012, -0.05, brass, Math.PI * 1.15); guard.rotation.set(0, Math.PI / 2, 0); guard.rotation.z = Math.PI; box(g, 0.008, 0.035, 0.008, 0, 0.012, -0.045, dark, 0.3);
    move = new T.Group(); box(move, 0.014, 0.05, 0.016, 0, 0.02, 0, dark, 0.35); box(move, 0.02, 0.012, 0.03, 0, 0.045, 0.016, dark, 0.2); move.position.set(0, 0.105, 0.045); g.add(move); tip = 0.5; hand = [-0.035, -0.075, -0.02, 0.62, -0.75];
  } else if (i === 5) { // subfusil de tubo, cargador recto
    tube(g, 0.034, 0.34, 0, 0.075, -0.1, teal, 0.034, 16); box(g, 0.05, 0.05, 0.3, 0, 0.045, -0.08, teal); tube(g, 0.029, 0.2, 0, 0.075, -0.36, dark, 0.029, 16); for (const z of [-0.3, -0.35, -0.4]) for (const x of [-0.027, 0.027]) box(g, 0.008, 0.022, 0.026, x, 0.08, z, steel); tube(g, 0.013, 0.1, 0, 0.075, -0.5, steel); tube(g, 0.022, 0.035, 0, 0.075, -0.545, dark);
    mag = new T.Group(); box(mag, 0.03, 0.25, 0.05, 0, -0.12, 0, dark); box(mag, 0.034, 0.02, 0.056, 0, -0.245, 0, mustard); for (const y of [-0.08, -0.13, -0.18]) box(mag, 0.032, 0.006, 0.052, 0, y, 0, steel); mag.position.set(0, 0.03, -0.2); g.add(mag); box(g, 0.044, 0.06, 0.07, 0, 0.0, -0.2, dark);
    box(g, 0.042, 0.13, 0.052, 0, -0.045, 0.02, dark, 0.28); const guard = ring(g, 0.03, 0.005, 0, 0.005, -0.045, steel, Math.PI); guard.rotation.set(0, Math.PI / 2, 0); guard.rotation.z = Math.PI;
    for (const y of [0.09, -0.015]) rod(g, [0, y, 0.07], [0, y - 0.01, 0.3], 0.012, 0.012, steel); box(g, 0.032, 0.14, 0.018, 0, 0.032, 0.305, mustard);
    move = box(g, 0.05, 0.014, 0.018, 0.045, 0.09, -0.04, brass); box(g, 0.01, 0.035, 0.012, 0, 0.115, -0.44, steel); box(g, 0.034, 0.024, 0.016, 0, 0.118, 0.04, dark); box(g, 0.036, 0.03, 0.09, 0, 0.115, -0.1, mustard); tip = 0.57; hand = [-0.015, 0.035, -0.31, 0.5, -0.6];
  } else if (i === 6) { // ballesta de puerto: arco de acero, cureña de madera y rollo de cabo
    plate(g, [[-0.34, -0.05], [-0.34, 0.06], [-0.1, 0.07], [0.5, 0.07], [0.52, 0.045], [0.3, 0.02], [-0.02, 0.01], [-0.12, -0.005], [-0.24, -0.065]], 0.044, wood); box(g, 0.05, 0.115, 0.016, 0, 0.005, 0.345, brass); plate(g, [[0.03, 0.03], [-0.025, 0.03], [-0.065, -0.11], [-0.015, -0.115]], 0.036, wood);
    box(g, 0.016, 0.012, 0.56, 0, 0.082, -0.24, steel); box(g, 0.066, 0.075, 0.05, 0, 0.055, -0.5, steel); box(g, 0.06, 0.05, 0.06, 0, 0.075, 0.0, steel);
    for (const s of [-1, 1]) { const P = [[0, 0.055, -0.525], [0.13, 0.055, -0.515], [0.24, 0.055, -0.47], [0.32, 0.055, -0.4]].map(([x, y, z]) => [x * s, y, z]); for (let k = 0; k < 3; k++) rod(g, P[k], P[k + 1], 0.034 - k * 0.006, 0.014, k ? steel : dark); box(g, 0.02, 0.05, 0.02, 0.32 * s, 0.055, -0.4, brass); }
    move = new T.Group(); extra.cord = [-1, 1].map(s => { const r = rod(move, [0.32 * s, 0.083, -0.4], [0, 0.083, -0.03], 0.007, 0.007, cream); return [r, s]; }); g.add(move);
    mag = buildBolt(); mag.position.set(0, 0.1, -0.33); g.add(mag);
    for (let k = 0; k < 4; k++) { const r = ring(g, 0.05, 0.009, 0.038, 0.015, -0.2 + k * 0.004, k % 2 ? cream : mustard); r.rotation.y = Math.PI / 2; r.position.x = 0.03 + k * 0.012; r.scale.setScalar(1 - k * 0.06); }
    ring(g, 0.034, 0.007, 0, 0.055, -0.56, steel).rotation.x = 0; box(g, 0.008, 0.05, 0.008, 0, 0.115, 0.02, brass); tip = 0.78; hand = [-0.02, -0.01, -0.36, 0.5, -0.6];
  } else { // corvo: hoja curva con el filo por dentro
    const w = new T.Group(); w.rotation.set(0.5, 0, 0); g.add(w);
    plate(w, null, 0.007, blade, s => { s.moveTo(0.05, 0.022); s.bezierCurveTo(0.2, 0.06, 0.36, 0.05, 0.44, -0.1); s.bezierCurveTo(0.35, -0.022, 0.2, -0.012, 0.05, -0.022); });
    plate(w, null, 0.0095, steel, s => { s.moveTo(0.06, 0.024); s.bezierCurveTo(0.2, 0.062, 0.34, 0.052, 0.415, -0.05); s.bezierCurveTo(0.33, 0.038, 0.2, 0.044, 0.06, 0.012); });
    tube(w, 0.021, 0.16, 0, 0, 0.03, rosewood, 0.018); for (const z of [-0.045, 0.0, 0.045]) tube(w, 0.0225, 0.012, 0, 0, z, brass); tube(w, 0.026, 0.026, 0, 0, 0.118, brass, 0.021); box(w, 0.03, 0.075, 0.014, 0, 0, -0.055, brass); tip = 0.4; hand = [-0.34, -0.2, -0.02, 0.5, -0.4]; extra.blade = w;
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { tip, mag, move, magY: mag ? mag.position.y : 0, moveZ: move ? move.position.z : 0, hand, ...extra };
  return g;
}

export function buildBolt() { // punta en -Z
  const g = new T.Group(); tube(g, 0.0095, 0.62, 0, 0, 0, steel); const c = new T.Mesh(new T.ConeGeometry(0.024, 0.09, 4), blade); c.rotation.x = -Math.PI / 2; c.position.z = -0.35; g.add(c);
  for (const s of [-1, 1]) rod(g, [0, 0, -0.31], [s * 0.04, 0, -0.23], 0.009, 0.012, blade); tube(g, 0.015, 0.03, 0, 0, -0.27, brass); for (const r of [0, Math.PI / 2]) box(g, 0.075, 0.004, 0.09, 0, 0, 0.25, red).rotation.z = r; return g;
}
export function buildNade() {
  const g = new T.Group(), b = new T.Mesh(new T.SphereGeometry(0.075, 14, 10), olive); b.scale.y = 1.2; g.add(b);
  for (const y of [-0.04, 0, 0.04]) { const r = ring(g, Math.sqrt(1 - (y / 0.09) ** 2) * 0.075, 0.006, 0, y, 0, dark); r.rotation.x = Math.PI / 2; } for (let k = 0; k < 3; k++) { const r = ring(g, 0.077, 0.005, 0, 0, 0, dark); r.rotation.y = k * Math.PI / 3; r.scale.y = 1.18; }
  box(g, 0.05, 0.035, 0.05, 0, 0.1, 0, steel); box(g, 0.022, 0.1, 0.012, 0, 0.07, 0.07, mustard, -0.2); const r = ring(g, 0.024, 0.005, 0.045, 0.11, 0, brass); r.rotation.y = 0.5;
  const lamp = new T.Mesh(new T.SphereGeometry(0.02, 8, 6), new T.MeshBasicMaterial({ color: 0xff3a1e })); lamp.position.y = 0.13; g.add(lamp); g.userData.lamp = lamp; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}

// Lo propio de cada arma nueva en primera persona, encima de la postura común. rk: avance de la recarga; swing: avance del tajo (0 a 1)
export function poseGun(w, g, { recoil, rk, ammo, swing, ads, dt }) {
  const u = g.userData, bell = (a, b) => Math.sin(Math.min(1, Math.max(0, (rk - a) / (b - a))) * Math.PI);
  if (w === 4) { const out = bell(0.08, 0.95) ** 0.6 || 0; u.mag.position.set(-0.075 * out, u.magY - 0.02 * out, -0.108); u.spin = (u.spin || 0) + (Math.ceil(6 - ammo) * Math.PI / 3 - (u.spin || 0)) * Math.min(1, dt * 16); u.mag.rotation.z = u.spin + (rk > 0.4 && rk < 0.8 ? rk * 30 : 0); u.move.rotation.x = -recoil * 0.7; g.rotation.x += recoil * 0.28 + bell(0, 1) * 0.35; g.position.z -= 0.13; g.position.y += 0.035 * (1 - ads) + bell(0, 1) * 0.07; }
  if (w === 5) g.position.y += bell(0, 1) * 0.05;
  if (w === 6) {
    const drawn = ammo > 0 ? 1 : rk ? Math.min(1, Math.max(0, (rk - 0.12) / 0.45)) : 0, z = -0.36 + 0.33 * drawn; u.mag.visible = ammo > 0 || rk > 0.66; u.mag.position.y = u.magY; u.mag.position.z = -0.33 - (ammo > 0 ? 0 : Math.max(0, 0.95 - rk) * 0.7);
    for (const [r, s] of u.cord) { const a = V.set(0.32 * s, 0.083, -0.4), b = W.set(0, 0.083, z); r.position.copy(a).add(b).multiplyScalar(0.5); r.scale.z = a.distanceTo(b); r.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0); }
  }
  if (w === 7) { // de derecha a izquierda, cruzando la pantalla
    const k = swing, hit = k ? Math.sin(Math.min(1, k * 1.7) * Math.PI) : 0, wind = k ? Math.max(0, 1 - k * 7) : 0, sweep = k ? Math.min(1, k * 2.6) * (1 - Math.max(0, k - 0.45) / 0.55) : 0;
    g.position.x += 0.1 * wind - 0.36 * sweep; g.position.y += 0.07 + 0.1 * hit; g.position.z += -0.2 * hit + 0.04; g.rotation.y += 0.28 - 0.5 * wind + 1.15 * sweep; g.rotation.z += -0.35 + 1.25 * sweep; g.rotation.x += 0.1 - 0.35 * hit;
  }
}
const V = new T.Vector3(), W = new T.Vector3();

// Brazo izquierdo que lanza la granada sin soltar el arma
export function buildThrow(sleeve, glove) {
  const g = new T.Group(), a = new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.4), sleeve), h = new T.Mesh(new T.BoxGeometry(0.09, 0.09, 0.12), glove), n = buildNade(); a.position.z = 0.27; n.position.set(0, 0.07, -0.06); n.scale.setScalar(0.72); g.add(a, h, n); g.visible = false;
  g.userData.pose = t => { g.visible = t > 0; if (t <= 0) return; const k = 1 - t, up = Math.min(1, k * 3), go = Math.max(0, (k - 0.33) / 0.67); g.position.set(-0.27 + go * 0.08, -0.36 + up * 0.26 - go * 0.22, -0.4 - Math.sin(go * Math.PI) * 0.22); g.rotation.set(0.9 - go * 1.5, -0.3, 0.2); n.visible = go < 0.28; }; return g;
}

// ---------- Proyectiles en pantalla ----------
// ctx: { scene, fx, world(), foes(), hear(nombre, punto), hit(id, punto, cabeza) }. Los propios avisan al dar; los ajenos solo se dibujan.
export class Volley {
  constructor(ctx) { Object.assign(this, ctx); this.bolts = []; this.stuck = []; this.nades = []; }
  clear() { for (const b of [...this.bolts, ...this.stuck, ...this.nades]) this.scene.remove(b.o); this.bolts = []; this.stuck = []; this.nades = []; }
  bolt(id, eye, from, d, mine) { const o = buildBolt(); o.scale.setScalar(1.25); o.traverse(m => { if (m.isMesh) m.castShadow = true; }); this.scene.add(o); this.bolts.push({ id, o, eye: { ...eye }, d, off: new T.Vector3(from.x - eye.x, from.y - eye.y, from.z - eye.z), t: 0, p: { ...eye }, mine }); this.show(this.bolts.at(-1)); }
  show(b) { const p = b.p, k = Math.max(0, 1 - b.t * 7), q = boltAt(b.eye, b.d, b.t + 0.02); b.o.position.set(p.x + b.off.x * k, p.y + b.off.y * k, p.z + b.off.z * k); V.set(p.x - q.x, p.y - q.y, p.z - q.z).add(b.o.position); b.o.lookAt(V); }
  // El árbitro confirmó un arponazo: se quita el que iba hacia allá
  landed(id, at) { let best = null, bd = 1e9; for (const b of this.bolts) if (b.id === id) { const d = b.o.position.distanceTo(at); if (d < bd) { bd = d; best = b; } } if (best) this.drop(best); }
  drop(b) { this.scene.remove(b.o); this.bolts = this.bolts.filter(x => x !== b); }
  nade(id, o, d) { const m = buildNade(); m.scale.setScalar(1.35); m.position.set(o.x, o.y, o.z); this.scene.add(m); this.nades.push({ id, o: m, n: newNade(id, o, d), late: 0, blink: 0 }); }
  boom(id) { const i = this.nades.findIndex(x => x.id === id); if (i >= 0) { this.scene.remove(this.nades[i].o); this.nades.splice(i, 1); } }
  update(dt) {
    const world = this.world(), fx = this.fx;
    for (const b of [...this.bolts]) {
      const a = b.p, z = boltAt(b.eye, b.d, b.t += dt), s = between(a, z), wall = world.raycast(a, s.d, s.l); let t = wall ? wall.t : s.l, who = null;
      const car = b.mine && this.cars?.(a, s.d, t); if (b.mine) for (const [id, f] of this.foes()) if (f.alive) { const h = rayPlayer(a, s.d, f.pos, f.fl & 1, t); if (h) { t = h.t; who = [id, h.head]; } } if (car && car.t < t) { t = car.t; who = null; }
      const metal = car && car.t <= t; b.p = who || metal || wall ? { x: a.x + s.d.x * t, y: a.y + s.d.y * t, z: a.z + s.d.z * t } : z; this.show(b);
      if (who) { this.drop(b); this.hit(who[0], b.p, who[1]); }
      else if (metal) { this.drop(b); this.ram(car.c, b.p); }
      else if (wall) { // queda clavado un rato
        this.bolts = this.bolts.filter(x => x !== b); b.o.position.set(b.p.x - s.d.x * 0.22, b.p.y - s.d.y * 0.22, b.p.z - s.d.z * 0.22); b.life = 6; this.stuck.push(b); if (this.stuck.length > 12) this.scene.remove(this.stuck.shift().o); fx.impact(b.p, wall); this.hear('clava', V.set(b.p.x, b.p.y, b.p.z));
      } else { if (Math.random() < dt * 50) fx.bit(b.p.x, b.p.y, b.p.z, 0, 0.2, 0, 0.022, 0.35, 0xf4ead2, 0, 1); if (b.t > BOLT_LIFE) this.drop(b); }
    }
    for (const b of [...this.stuck]) { b.life -= dt; if (b.life < 0.5) b.o.scale.setScalar(Math.max(0.01, 2.5 * b.life)); if (b.life <= 0) { this.scene.remove(b.o); this.stuck = this.stuck.filter(x => x !== b); } }
    for (const x of [...this.nades]) {
      const n = x.n, p = x.o.position; if (n.fuse > 0) { const bump = stepNade(world, n, dt); if (bump > 1) this.hear('rebote', V.set(n.x, n.y, n.z)); } else if ((x.late += dt) > 1) { this.scene.remove(x.o); this.nades = this.nades.filter(y => y !== x); continue; }
      p.set(n.x, n.y + 0.03, n.z); if (!n.still) { x.o.rotation.x += dt * 9; x.o.rotation.z += dt * 5; if (Math.random() < dt * 40) fx.bit(p.x, p.y, p.z, 0, 0.3, 0, 0.035, 0.4, 0xd8cfc4, -0.3, 1); }
      x.blink += dt * (n.fuse < 0.6 ? 14 : 5); x.o.userData.lamp.scale.setScalar(Math.sin(x.blink * 6.28) > 0 ? 1.7 : 0.6);
    }
  }
}
