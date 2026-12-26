// Arpón, corvo y granadas: trayectorias y la parte del árbitro. Sin dibujo: lo usan el cliente, el anfitrión y los tests.
import { ally, foes } from './rules.js';
import { rayCar } from './vehicles.js';
import { WEAPONS, dirOf, spreadDir, rayPlayer, toSegment, heightOf } from './weapons.js';

export const BOLT = 6, KNIFE = 7, GRENADE = 8; // GRENADE no es un arma que se empuñe: solo identifica la causa de una baja
export const NADES = 2, FUSE = 1.7, NADE_WAIT = 0.8, BOLT_LIFE = 2.5;
export const BOLT_SPEED = 62;
const BS = BOLT_SPEED, BG = 13, NS = 18, NG = 20, NR = 0.07, H = 1 / 60, NADE_K = 0.9;
export const DROP = BG / (2 * BS * BS); // caída del arpón en radianes por metro: la mira marca con esto cada 10 m
export const BOT_GUNS = [0, 0, 0, 1, 1, 2, 3, 4, 4, 5, 5, 6, 6, 7, 7], WANT = [15, 5, 30, 16, 16, 7, 18, 1.4];

// Siluetas para el HUD, en un lienzo de 74x24: revólver, subfusil, arpón, corvo y granada
export const ICONS2 = [
  'M20 5h7l2-2h12l2 2h23v5H43l-2 3H31c0 3-2 4-5 4l-4 6h-9l5-11-2-3 1-4z',
  'M2 7h13V5h28v2h15v4H43v2h-3v9h-6v-9h-7l-2 7h-6l1-7h-5v-3H5v7H2z',
  'M0 12h9l5-3h31V1h3c5 5 6 10 6 10h11V8l9 4-9 4v-3H54s-1 5-6 10h-3v-9H31l-3 3h-4l-2 6h-5l2-7h-7L0 17z',
  'M3 9l3-2h20V5h3v13h-3v-2H6l-3-2zM31 7c17-5 34-1 39 15-10-9-24-10-39-6z',
  'M30 9l4-2V4h7V2h5l6 9-3 1-4-6h-3v1l4 2 2 5-2 6-4 3h-8l-4-3-2-6z',
];

const r3 = v => Math.round(v * 1000) / 1000, unit = d => Array.isArray(d) && d.length === 3 && d.every(n => typeof n === 'number') && Math.abs(Math.hypot(...d) - 1) < 0.02;
const eyeOf = p => ({ x: p.x, y: p.y + (p.fl & 1 ? 0.95 : 1.6), z: p.z });

// ---------- Trayectorias ----------
export const boltAt = (o, d, t) => ({ x: o.x + d.x * BS * t, y: o.y + d.y * BS * t - BG * t * t / 2, z: o.z + d.z * BS * t });
export function between(a, b) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1e-9; return { l, d: { x: x / l, y: y / l, z: z / l } }; }

// ¿Pasa por q un arpón lanzado desde o, antes de topar con un muro?
export function boltPasses(world, o, d, q, maxT) {
  for (let t = 0, a = o; t < maxT; t += 0.03) {
    const b = boltAt(o, d, t + 0.03);
    if (toSegment(q, a, b) < 0.8) { const s = between(a, q); return s.l < 0.4 || !world.raycast(a, s.d, s.l - 0.3); }
    const s = between(a, b); if (world.raycast(a, s.d, s.l)) return false; a = b;
  }
  return false;
}

export const newNade = (id, o, d) => ({ id, x: o.x, y: o.y, z: o.z, vx: d.x * NS, vy: d.y * NS + 2.6, vz: d.z * NS, fuse: FUSE, acc: 0, still: false });
// Paso fijo: con el mismo lanzamiento, todos los navegadores calculan los mismos rebotes. Devuelve la fuerza del último golpe.
export function stepNade(world, n, dt) {
  let bump = 0; n.acc += dt;
  while (n.acc >= H - 1e-9) {
    n.acc -= H; n.fuse -= H; if (n.still) continue;
    n.vy -= NG * H; const v = Math.hypot(n.vx, n.vy, n.vz), d = { x: n.vx / v, y: n.vy / v, z: n.vz / v }, hit = world.raycast(n, d, v * H + NR), go = hit ? Math.max(0, hit.t - NR) : v * H;
    n.x += d.x * go; n.y += d.y * go; n.z += d.z * go; if (!hit) continue;
    n.x += hit.nx * 0.01; n.y += hit.ny * 0.01; n.z += hit.nz * 0.01; // un roce muy tendido no debe dejarla pegada a la cara del muro
    const vn = n.vx * hit.nx + n.vy * hit.ny + n.vz * hit.nz; if (vn >= 0) continue;
    for (const [k, c] of [['vx', hit.nx], ['vy', hit.ny], ['vz', hit.nz]]) n[k] = (n[k] - vn * c) * 0.74 - vn * c * 0.46;
    bump = Math.max(bump, -vn); if (hit.ny > 0.5 && Math.hypot(n.vx, n.vy, n.vz) < 1.3) n.still = true;
  }
  return bump;
}

// ---------- Árbitro ----------
export class Arsenal {
  constructor(match) { this.m = match; this.bolts = []; this.nades = []; this.trailAt = 0; }
  clear() { this.bolts = []; this.nades = []; }
  drop(id) { this.bolts = this.bolts.filter(b => b.id !== id); this.nades = this.nades.filter(n => n.id !== id); }
  spawn(p) { p.nades = this.m.mode.nades ? NADES : 0; p.nadeAt = -9; p.bolts = []; p.mags = {}; p.trail = []; }

  // Revólver y subfusil: nadie dispara más balas que las del cargador sin una pausa del tamaño de la recarga
  loaded(p, i) {
    if (i !== 4 && i !== 5) return true; const w = WEAPONS[i], g = p.mags[i] ||= { n: 0, t: -99 };
    if (this.m.t - g.t > w.reload - 0.5) g.n = 0; if (g.n >= w.mag) return false; g.n++; g.t = this.m.t; return true;
  }

  // Dónde estuvo alguien hace poco: quien dispara con demora apunta a esas posiciones
  spots(v) { return [v, ...v.trail]; }

  shoot(p, d) { p.bolts = p.bolts.filter(b => this.m.t - b.at < BOLT_LIFE + 1).slice(-2); p.bolts.push({ at: this.m.t, o: eyeOf(p), vx: p.vx, vz: p.vz, d }); }

  // Un jugador dice que su arpón dio: tiene que haber un arpón suyo en el aire que pudiera llegar ahí, sin muros, y alguien en ese sitio
  claim(p, msg) {
    const M = this.m, v = M.players.get(msg.v), a = msg.p, W = WEAPONS[BOLT]; if (M.phase !== 'play' || !v || !foes(p, v) || !v.alive || !Array.isArray(a) || a.length !== 3 || !a.every(n => typeof n === 'number' && Math.abs(n) < 100)) return;
    const q = { x: a[0], y: a[1], z: a[2] }, h = heightOf(v.fl & 1), near = this.spots(v).filter(s => toSegment(q, { x: s.x, y: s.y + 0.2, z: s.z }, { x: s.x, y: s.y + h - 0.2, z: s.z }) < 1.1); if (!near.length) return;
    if (!this.fits(p, q, true)) return;
    const head = !!msg.head && near.some(s => q.y > s.y + h - 0.65), d = W.dmg * (head ? W.head : 1); if (d > p.budget) return; p.budget -= d;
    M.damage(v, p, d, BOLT, head);
  }
  // Gasta el arpón en vuelo de p que pudo llegar hasta q, si lo hay
  fits(p, q, ok) {
    const M = this.m; if (!ok || M.phase !== 'play') return false; const i = p.bolts.findIndex(b => { const age = M.t - b.at; return age < BOLT_LIFE + 0.6 && [0, 0.08, -0.08, 0.16].some(k => boltPasses(M.world, { x: b.o.x + b.vx * k, y: b.o.y, z: b.o.z + b.vz * k }, b.d, q, age + 0.35)); });
    if (i < 0) return false; p.bolts.splice(i, 1); return true;
  }

  // Daño del corvo: 0 si no alcanza o hay un muro; el doble por la espalda, y eso lo decide el árbitro
  cut(p, v, d) {
    const o = eyeOf(p), R = WEAPONS[KNIFE].reach + 0.9; if (!this.spots(v).some(s => Math.hypot(s.x - p.x, s.z - p.z) < R && Math.abs(s.y - p.y) < 2 && (this.m.world.clear(o, { x: s.x, y: s.y + 0.9, z: s.z }) || this.m.world.clear(o, { x: s.x, y: s.y + heightOf(v.fl & 1) - 0.2, z: s.z })))) return 0;
    return d * (this.behind(p, v) ? 2 : 1);
  }
  behind(p, v) { const x = v.x - p.x, z = v.z - p.z, l = Math.hypot(x, z) || 1; return (-Math.sin(v.yaw) * x - Math.cos(v.yaw) * z) / l > 0.5; }

  // La granada la simula entera el árbitro: el cliente solo dice hacia dónde
  toss(p, d) {
    const M = this.m; if (!p.alive || p.ride || M.phase !== 'play' || p.nades < 1 || M.t - p.nadeAt < NADE_WAIT - 0.25 || !unit(d)) return false;
    p.nades--; p.nadeAt = M.t; p.inv = 0; const e = eyeOf(p), o = [r3(e.x), r3(e.y), r3(e.z)], c = d.map(r3);
    this.nades.push(newNade(p.id, { x: o[0], y: o[1], z: o[2] }, { x: c[0], y: c[1], z: c[2] })); M.send(null, { t: 'g', id: p.id, o, d: c }); return true;
  }

  tick(dt) {
    const M = this.m; if (M.phase !== 'play') return this.clear();
    if (M.t >= this.trailAt) { this.trailAt = M.t + 0.05; for (const p of M.players.values()) if (p.alive) { p.trail.unshift({ x: p.x, y: p.y, z: p.z }); if (p.trail.length > 13) p.trail.pop(); } }
    this.nades = this.nades.filter(n => {
      const a = { x: n.x, y: n.y, z: n.z }, by = M.players.get(n.id); stepNade(M.world, n, dt); const s = between(a, n); let boom = n.fuse <= 0;
      if (s.l > 0.01) for (const p of M.players.values()) if (p.alive && p.id !== n.id && !(by && ally(by, p))) { const h = rayPlayer(a, s.d, p, p.fl & 1, s.l); if (h) { boom = true; n.x = a.x + s.d.x * h.t; n.y = a.y + s.d.y * h.t; n.z = a.z + s.d.z * h.t; break; } }
      if (!boom && s.l > 0.01) for (const c of M.cars) if (c.alive && c.tm !== by?.tm) { const t = rayCar(a, s.d, c, s.l); if (t !== null) { boom = true; const k = Math.max(0, t - 0.1); n.x = a.x + s.d.x * k; n.y = a.y + s.d.y * k; n.z = a.z + s.d.z * k; break; } }
      if (!boom) return true;
      M.send(null, { t: 'gx', id: n.id, p: [r3(n.x), r3(n.y), r3(n.z)] }); if (by) M.burst(n, by, NADE_K * (by.bot ? M.level.dmg + 0.2 : 1), GRENADE); return false;
    });
    this.bolts = this.bolts.filter(b => { // arpones de los bots
      const by = M.players.get(b.id), a = boltAt(b.o, b.d, b.t), z = boltAt(b.o, b.d, b.t += dt), s = between(a, z), wall = M.world.raycast(a, s.d, s.l); let t = wall ? wall.t : s.l, who = null, head = false, car = null;
      for (const p of M.players.values()) if (p.alive && p.id !== b.id && !(by && ally(by, p))) { const h = rayPlayer(a, s.d, p, p.fl & 1, t); if (h) { t = h.t; who = p; head = h.head; } }
      for (const c of M.cars) if (c.alive && c.tm !== by?.tm) { const h = rayCar(a, s.d, c, t); if (h !== null) { t = h; car = c; who = null; } }
      if (car && by) M.hitCar(car, by, WEAPONS[BOLT].dmg * 0.55 * (M.level.dmg + 0.25)); if (who && by) M.damage(who, by, Math.min(72, WEAPONS[BOLT].dmg * (head ? WEAPONS[BOLT].head : 1) * M.level.dmg), BOLT, head);
      return !who && !car && !wall && b.t < BOLT_LIFE;
    });
  }

  // ---------- Bots ----------
  // Quien lleva corvo guarda un subfusil para cuando el rival está lejos. Devuelve el arma que toca.
  choose(p, dist, foe) { if (p.ai.knife) p.w = foe.ride ? 5 : dist < 9 ? KNIFE : dist > 11 || p.w !== KNIFE ? 5 : KNIFE; return WEAPONS[p.w]; }
  // Adelanto y caída del arpón: [giro, elevación] que hay que sumar
  lead(p, foe, dist) { const t = dist / BS, k = 0.4 + p.ai.skill * 0.6, x = foe.x - p.x, z = foe.z - p.z; const a = Math.atan2(-x - (foe.vx || 0) * t * k, -z - (foe.vz || 0) * t * k) - Math.atan2(-x, -z); return [Math.atan2(Math.sin(a), Math.cos(a)), dist * DROP]; }
  fire(p, a, w, eye) {
    const M = this.m, foe = M.players.get(a.target); if (!foe) return;
    if (w.melee) {
      const dist = Math.hypot(foe.x - p.x, foe.z - p.z), aim = dirOf(p.yaw, 0);
      if (dist > w.reach) { if (dist < 5 && p.ground && M.t > (a.lunge || 0)) { a.lunge = M.t + 1.8; p.vx = aim.x * 12; p.vz = aim.z * 12; p.vy = 2.6; p.ground = false; } return; }
      if (Math.abs(foe.y - p.y) > 1.8) return;
      a.cool = w.delay * 1.35; p.inv = 0; M.send(null, { t: 'f', id: p.id, w: p.w, e: [[r3(eye.x + aim.x * dist), r3(eye.y - 0.4), r3(eye.z + aim.z * dist)]] });
      const d = this.cut(p, foe, w.dmg * M.level.dmg); if (d && M.rnd() < 0.55 + a.skill * 0.4) M.damage(foe, p, Math.min(72, d), p.w, false); return;
    }
    a.cool = w.reload * 1.35; p.inv = 0; const d = spreadDir(dirOf(p.yaw, p.pitch), 0.01, M.rnd), c = { x: r3(d.x), y: r3(d.y), z: r3(d.z) };
    this.bolts.push({ id: p.id, o: { ...eye }, d: c, t: 0 }); M.send(null, { t: 'f', id: p.id, w: p.w, e: [[c.x, c.y, c.z]] });
  }
  // De vez en cuando prueban una granada: solo la lanzan si ensayada cae cerca del rival y lejos de ellos
  think(p, dt, foe) {
    const M = this.m, a = p.ai, at = foe || a.hunt; if (foe) a.hunt = { x: foe.x, y: foe.y, z: foe.z, t: M.t }; if (!at || p.nades < 1 || (at.t && M.t - at.t > 3)) return;
    const dist = Math.hypot(at.x - p.x, at.z - p.z); if (dist < 7 || dist > 19 || M.rnd() > dt * (foe ? 0.09 : 0.3) * (0.5 + a.skill)) return;
    const yaw = Math.atan2(p.x - at.x, p.z - at.z) + a.ex * 0.06;
    for (const pitch of [0.05, 0.3, 0.6]) { const d = dirOf(yaw, pitch), n = newNade(p.id, eyeOf(p), d); for (let i = 0; i < 17; i++) { stepNade(M.world, n, 0.1); if (Math.hypot(n.x - at.x, n.y - at.y - 0.9, n.z - at.z) < 0.9) break; } if (Math.hypot(n.x - at.x, n.y - at.y, n.z - at.z) < 3 && Math.hypot(n.x - p.x, n.z - p.z) > 5.5) { this.toss(p, [d.x, d.y, d.z]); return; } }
  }
}
