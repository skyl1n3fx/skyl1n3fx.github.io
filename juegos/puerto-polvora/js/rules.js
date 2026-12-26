// Reglas de cada modo, en el anfitrión: equipos, zonas, carga y vehículos con sus bots. `m` es la partida (match.js).
import { MODES, LADDER, ZONE_R, armsOf, zonesOf } from './modes.js';
import { WEAPONS, dirOf, spreadDir, rayPlayer, falloff, heightOf, toSegment, SPLASH } from './weapons.js';
import { BOLT } from './arsenal.js';
import { newCar, drive, blocked, seatPos, rayCar, touching, near, aside, getOff, carPath, TOP, CAR_HP, TURRET, W_TURRET, W_RAM, W_WRECK } from './vehicles.js';

const SMG = 5; // con lo que pelea de lejos un bot con corvo
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const vec = a => Array.isArray(a) && a.length === 3 && a.every(n => num(n, -500, 500)), turn = a => Math.atan2(Math.sin(a), Math.cos(a)), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const ally = (a, b) => a !== b && a.tm >= 0 && a.tm === b.tm, foes = (a, b) => a !== b && !ally(a, b);
const head = p => ({ x: p.x, y: p.y + 1.6, z: p.z }), team = (m, t, bots) => [...m.players.values()].filter(p => p.tm === t && (bots === undefined || p.bot === bots));

// ---------- Equipos ----------
export function sideFor(m, bot) { // quien entra va donde haya menos gente; después cuentan los bots
  if (!m.mode.teams) return -1; const n = t => team(m, t).length, h = t => team(m, t, false).length, d = bot ? n(0) - n(1) : h(0) - h(1) || n(0) - n(1); return d > 0 ? 1 : d < 0 ? 0 : m.rnd() < 0.5 ? 0 : 1;
}
export function balance(m, all) { // all: entre rondas también se puede cambiar de lado a una persona
  if (!m.mode.teams) { for (const p of m.players.values()) p.tm = -1; return; }
  for (const p of m.players.values()) if (p.tm < 0) p.tm = sideFor(m, p.bot);
  const move = (from, bot) => { const p = team(m, from, bot).sort((a, b) => a.k - b.k || b.id - a.id)[0]; if (!p) return false; leaveCar(m, p); p.tm = 1 - from; if (!all && m.phase === 'play') { p.alive = false; m.spawn(p); } return true; };
  for (let i = 0; i < 12; i++) {
    const h = [0, 1].map(t => team(m, t, false).length), n = [0, 1].map(t => team(m, t).length);
    if (all && Math.abs(h[0] - h[1]) > 1) { move(h[0] > h[1] ? 0 : 1, false); continue; }
    if (Math.abs(n[0] - n[1]) < 2 || !move(n[0] > n[1] ? 0 : 1, true)) break;
  }
}

// ---------- Ronda ----------
export function newRound(m) {
  const W = m.world, M = m.mode; m.sc = [0, 0]; m.opening = true; m.acc = 0;
  m.zones = M.zones ? zonesOf(W).map(z => ({ ...z, own: -1, p: 0 })) : [];
  m.cars = M.cars ? W.pads.map((p, i) => newCar(i, p)) : []; m.cargo = M.cars ? { ...W.drops[0], by: -1, n: 0, back: 0 } : null;
  for (const p of m.players.values()) p.ride = null;
}
export const arm = (m, p) => { const l = armsOf(m.mode, p.k); if (!l.includes(p.w)) p.w = l[Math.floor(m.rnd() * l.length)]; if (p.ai) { p.ai.ammo = WEAPONS[p.w].mag; p.ai.knife = !!WEAPONS[p.w].melee && l.includes(SMG); } };
export function scored(m, v, by) { // después de cada baja
  if (by !== v && m.mode.teams && !m.mode.zones && !m.mode.cars) m.sc[by.tm]++;
  if (m.mode.ladder) for (const p of [by, v]) if (p.ai) arm(m, p);
  if (m.mode.ladder ? by.k >= m.mode.goal : m.mode.teams && m.sc.some(s => s >= m.mode.goal)) m.left = Math.min(m.left, 0);
}
const point = (m, t, n) => { m.sc[t] = Math.min(m.mode.goal, m.sc[t] + n); if (m.sc[t] >= m.mode.goal) m.left = Math.min(m.left, 0); };

export function step(m, dt) {
  if (m.zones.length) {
    for (const z of m.zones) {
      const n = [0, 0]; for (const p of m.players.values()) if (p.alive && flat(p, z) < ZONE_R && Math.abs(p.y - z.y) < 2.4) n[p.tm]++;
      if (!n[0] === !n[1]) continue; const t = n[0] ? 0 : 1, go = Math.min(3, n[t]) * dt / 3.2 * (t ? 1 : -1); // p va de -1 (rojos) a 1 (azules)
      z.p = clamp(z.p + go, -1, 1); if (z.own >= 0 && z.own !== t && (t ? z.p >= 0 : z.p <= 0)) z.own = -1; if (Math.abs(z.p) >= 1 && z.own !== t) { z.own = t; m.send(null, { t: 'say', k: 'zona', tm: t, i: m.zones.indexOf(z) }); }
    }
    if ((m.acc += dt) >= 2) { m.acc -= 2; for (const z of m.zones) if (z.own >= 0) point(m, z.own, 1); }
  }
  if (m.cars.length) cars(m, dt);
}
export function status(m) { // lo que acompaña a cada foto del mundo
  const o = { sc: [...m.sc] }; if (m.zones.length) o.z = m.zones.map(z => [z.own, r2(z.p)]);
  if (m.cars.length) { o.v = m.cars.map(c => [c.i, r2(c.x), r2(c.y), r2(c.z), r3(c.yaw), r3(c.pitch), r2(c.steer), Math.max(0, Math.ceil(c.hp)), c.alive ? 1 : 0, c.life, c.seats[0], c.seats[1], c.load ? 1 : 0]); o.g = [r2(m.cargo.x), r2(m.cargo.y), r2(m.cargo.z), m.cargo.by, m.cargo.back ? 0 : 1]; }
  return o;
}

// ---------- Vehículos ----------
export function leaveCar(m, p, out) { // out: baja por su pie, así que hace falta sitio
  if (!p.ride) return true; const c = m.cars[p.ride.i], s = out && getOff(m.world, c); if (out && !s) return false;
  c.seats[p.ride.s] = 0; c.left = m.t; p.ride = null; p.sat = m.t; if (s) { m.place(p.id, s.x, s.y, s.z); p.run = 6; } return true;
}
export function board(m, p, c, want = 0) {
  if (!c.alive || p.ride || !p.alive || c.tm !== p.tm || near(c, p) > 2.6) return false; const at = s => m.players.get(c.seats[s]);
  if (!p.bot) for (const [s, q] of [[0, at(0)], [1, at(1)]]) if (s === want && q?.bot) { if (!at(1 - s)) { c.seats[1 - s] = q.id; q.ride.s = 1 - s; c.seats[s] = 0; } else if (at(1 - s).bot) { leaveCar(m, at(1), true); if (s === 0 && at(0) && !at(1)) { c.seats[1] = q.id; q.ride.s = 1; c.seats[0] = 0; } } } // las personas tienen preferencia al volante
  const s = !at(want) ? want : !at(1 - want) ? 1 - want : -1; if (s < 0) return false; c.seats[s] = p.id; p.ride = { i: c.i, s }; p.shot = null; p.inv = Math.min(p.inv, m.t + 0.5); c.run = 30; sit(m, p); return true;
}
function swap(m, p) { const c = m.cars[p.ride.i], o = 1 - p.ride.s, q = m.players.get(c.seats[o]); if (q && !q.bot) return; if (q) q.ride.s = p.ride.s; c.seats[p.ride.s] = q ? q.id : 0; c.seats[o] = p.id; p.ride.s = o; c.run = 30; }
function sit(m, p) { const c = m.cars[p.ride.i], s = seatPos(c, p.ride.s); Object.assign(p, s, { vx: c.vx, vz: c.vz, vy: 0, ground: true, sliding: 0, fl: p.ride.s ? 2 : 3 }); }

export function hurtCar(m, c, by, d) {
  if (!c.alive || m.phase !== 'play' || d <= 0 || by.tm === c.tm) return; c.hp -= d; c.hurt = m.t; m.send(null, { t: 'cd', i: c.i, by: by.id, d: Math.max(1, Math.round(d)) }); if (c.hp > 0) return;
  c.alive = false; c.back = m.t + 7; const riders = c.seats.map(i => m.players.get(i)).filter(Boolean); if (c.load) { c.load = false; m.cargo.by = -1; Object.assign(m.cargo, spotNear(m, c)); }
  m.send(null, { t: 'cx', i: c.i, by: by.id, p: [r2(c.x), r2(c.y), r2(c.z)] }); for (const p of riders) { leaveCar(m, p); p.inv = 0; m.damage(p, by, 999, W_WRECK, false); } c.seats = [0, 0];
  for (const p of [...m.players.values()]) if (p.alive && !p.ride && flat(p, c) < 4.2 && Math.abs(p.y - c.y) < 3) m.damage(p, by, 70 * (1 - flat(p, c) / 5), W_WRECK, false);
}
function spotNear(m, c) { return { x: c.x, y: m.world.floor(c.x, c.y + 0.5, c.z, 0.5), z: c.z }; }
export function burstCars(m, at, by, k = 1) { for (const c of m.cars) if (c.alive) { const d = Math.max(0, near(c, { ...at, y: c.y })), dy = Math.max(0, Math.abs(at.y - c.y - 0.7) - 0.7), l = Math.hypot(d, dy); if (l < SPLASH * 0.8) hurtCar(m, c, by, 175 * k * Math.min(1, 1.15 - l / SPLASH)); } }

function cars(m, dt) {
  const W = m.world, G = m.cargo;
  for (const c of m.cars) {
    if (!c.alive) { if (m.t > c.back) Object.assign(c, newCar(c.i, c.pad), { life: c.life + 1 }); else continue; }
    for (const s of [0, 1]) { const p = m.players.get(c.seats[s]); if (c.seats[s] && (!p || !p.alive || p.ride?.i !== c.i)) c.seats[s] = 0; }
    const d = m.players.get(c.seats[0]), g = m.players.get(c.seats[1]); c.run = Math.min(30, (c.run ?? 30) + 27 * dt);
    if (d?.bot) drive(W, c, driver(m, d, c, g, dt), dt, m.cars); else if (!d) { if (c.speed > 0.05 || c.fy > c.ff || c.fy === undefined || m.cars.some(o => o !== c && o.alive && flat(o, c) < 5)) drive(W, c, { t: 0, s: 0, hb: true }, dt, m.cars); } else if (m.t - (c.at || 0) > 0.4) { c.vx *= 0.9; c.vz *= 0.9; c.speed = Math.hypot(c.vx, c.vz); }
    c.fy ??= c.y; if (d || g || c.load) c.left = m.t; else if (m.t - (c.left ?? m.t) > 25 && flat(c, c.pad) > 8) { Object.assign(c, newCar(c.i, c.pad), { life: c.life + 1, left: m.t }); continue; } // abandonado: vuelve a su base
    const home = W.bases[c.tm]; if (c.hp < CAR_HP && m.t - (c.hurt ?? -9) > 2 && flat(c, home) < home.r + 4) c.hp = Math.min(CAR_HP, c.hp + 60 * dt);
    for (const p of [d, g]) if (p) sit(m, p); if (g?.bot) gunner(m, g, c, dt);
    // Atropello
    for (const p of m.players.values()) if (p.alive && !p.ride && touching(c, p)) {
      const v = Math.hypot(c.vx, c.vz), by = d || (c.lastBy && m.players.get(c.lastBy)), to = (p.x - c.x) * c.vx + (p.z - c.z) * c.vz > 0;
      if (by && foes(by, p) && v > 5.5 && to && m.t - (p.ram ?? -9) > 0.6) { p.ram = m.t; const q = [r2(c.vx * 0.7), r2(3 + v * 0.22), r2(c.vz * 0.7)]; m.damage(p, by, v * 9, W_RAM, false, q); if (d?.bot) { c.vx *= 0.8; c.vz *= 0.8; } }
      if (p.bot && p.alive) aside(W, c, p);
    }
    if (d) c.lastBy = d.id;
    // Carga: se sube al pasar por encima y se entrega en casa
    if (d && !c.load && G.by < 0 && !G.back && flat(c, G) < 3 && Math.abs(c.y - G.y) < 1.6) { c.load = true; G.by = c.i; m.send(null, { t: 'say', k: 'carga', tm: c.tm, i: c.i }); }
    if (c.load) { Object.assign(G, { x: c.x, y: c.y, z: c.z }); if (flat(c, home) < home.r) { c.load = false; G.by = -1; G.back = m.t + 4; m.send(null, { t: 'say', k: 'entrega', tm: c.tm, i: c.i }); point(m, c.tm, 1); } }
  }
  if (G.back && m.t > G.back) { G.n = (G.n + 1 + Math.floor(m.rnd() * 2)) % W.drops.length; Object.assign(G, W.drops[G.n], { back: 0 }); m.send(null, { t: 'say', k: 'nueva', tm: -1, i: G.n }); }
}

// Mensajes de personas: conducir, subir o bajar, cambiar de puesto, ametralladora e impactos en vehículos
export function rideMsg(m, p, x) {
  if (!m.cars.length || !p.alive) return; const c = p.ride && m.cars[p.ride.i], W = m.world;
  if (x.t === 'v') {
    if (!c || !c.alive || p.ride.s || x.life !== c.life || !Array.isArray(x.s) || x.s.length !== 6) return; const [X, Y, Z, yaw, pitch, steer] = x.s, L = W.half + 1;
    if (!num(X, -L, L) || !num(Y, -1, 20) || !num(Z, -L, L) || !num(yaw, -10, 10) || !num(pitch, -1, 1) || !num(steer, -1, 1)) return;
    const s = Math.hypot(X - c.x, Z - c.z), o = { x: X, y: Y, z: Z, yaw, pitch }, floor = W.floor(X, Y + 0.6, Z, 0.7);
    if (s > c.run || Y > Math.max(c.y + 1.2, floor + 3.2) || blocked(W, o, 0.16)) { if (m.t - (c.fixAt ?? -9) > 0.2) { c.fixAt = m.t; m.send(p.id, { t: 'vfix', life: c.life, s: [r2(c.x), r2(c.y), r2(c.z), r3(c.yaw)] }); } return; }
    const el = Math.max(0.03, m.t - (c.at || 0)); c.run -= s; c.at = m.t; c.vx += (clamp((X - c.x) / el, -TOP - 4, TOP + 4) - c.vx) * 0.5; c.vz += (clamp((Z - c.z) / el, -TOP - 4, TOP + 4) - c.vz) * 0.5; c.speed = Math.hypot(c.vx, c.vz);
    const h = Math.sin(pitch) * 1.2; Object.assign(c, o, { steer, fy: Y + h, ry: Y - h, fv: 0, rv: 0 });
  } else if (x.t === 'use') {
    if (m.t - (p.useAt ?? -9) < 0.3) return; p.useAt = m.t; if (c) { leaveCar(m, p, true); return; }
    const l = m.cars.filter(q => q.alive && q.tm === p.tm && near(q, p) <= 2.6).sort((a, b) => near(a, p) - near(b, p)); for (const q of l) if (board(m, p, q)) return;
  } else if (x.t === 'seat') { if (c && m.t - (p.useAt ?? -9) > 0.3) { p.useAt = m.t; swap(m, p); } }
  else if (x.t === 'tf') { // un tiro de la ametralladora, con lo que tocó
    if (!c || p.ride.s !== 1 || m.phase !== 'play' || !vec(x.e) || m.t < (p.gunAt || 0) - 0.35) return; p.gunAt = Math.max(p.gunAt || 0, m.t) + TURRET.delay * 0.94; p.inv = 0;
    const e = { x: x.e[0], y: x.e[1], z: x.e[2] }, o = head(p), v = m.players.get(x.v), q = m.cars[x.c]; m.send(null, { t: 'f', id: p.id, w: W_TURRET, e: [x.e] });
    if (v && v !== p && v.alive && foes(v, p)) { const a = { x: v.x, y: v.y + 0.9, z: v.z }, l = Math.hypot(a.x - o.x, a.y - o.y, a.z - o.z); if (toSegment(a, o, e) < 3 && m.sees(p, e)) m.damage(v, p, TURRET.dmg * (x.head === true ? TURRET.head : 1) * falloff(TURRET, l), W_TURRET, x.head === true); }
    else if (Number.isInteger(x.c) && q?.alive && toSegment({ x: q.x, y: q.y + 0.7, z: q.z }, o, e) < 4.5 && m.sees(p, e)) hurtCar(m, q, p, TURRET.dmg * 0.7);
  } else if (x.t === 'hc') { // bala de mano contra un vehículo; se descuenta del mismo disparo
    const s = p.shot, w = Number.isInteger(x.w) && WEAPONS[x.w], q = Number.isInteger(x.i) && m.cars[x.i]; if (c || !w || w.rocket || w.bolt || (w.melee && near(q, p) > w.reach + 0.9) || !q || !q.alive || !s || s.w !== x.w || m.t - s.at > 0.5 || !num(x.d, 0.01, w.dmg * w.pellets + 1) || x.d > s.left || x.d > p.budget) return;
    if (!s.e.some(e => toSegment({ x: q.x, y: q.y + 0.7, z: q.z }, head(p), e) < 4.5 && m.sees(p, e))) return; s.left -= x.d; p.budget -= x.d; hurtCar(m, q, p, x.d * 0.55);
  } else if (x.t === 'ac') { const q = Number.isInteger(x.i) && m.cars[x.i]; if (q && q.alive && vec(x.p) && m.ars.fits(p, { x: x.p[0], y: x.p[1], z: x.p[2] }, near(q, { x: x.p[0], y: q.y, z: x.p[2] }) < 1.6)) hurtCar(m, q, p, WEAPONS[BOLT].dmg * 0.55); } // arpón clavado en un vehículo
}

// ---------- Bots ----------
// A dónde quiere ir un bot a pie. firm: no se entretiene peleando por el camino
export function wish(m, p, a) {
  a.firm = false; const R = (z, r) => { const q = m.rnd() * 6.283, l = Math.sqrt(m.rnd()) * r; return { x: z.x + Math.cos(q) * l, y: z.y, z: z.z + Math.sin(q) * l }; };
  if (m.zones.length) {
    const here = m.zones.find(z => flat(p, z) < ZONE_R + 1 && Math.abs(z.y - p.y) < 2.4), mates = z => team(m, p.tm).filter(q => q !== p && q.ai?.zone === z).length;
    if (here && (here.own !== p.tm || Math.abs(here.p) < 1)) { a.zone = here; return R(here, 2.6); } if (here && m.rnd() < 0.3) return R(here, 3.2); // de guardia un rato
    const l = m.zones.filter(z => z !== here).map(z => ({ z, s: flat(p, z) + (z.own === p.tm ? 26 : 0) + mates(z) * 11 + m.rnd() * 14 })).sort((u, v) => u.s - v.s); a.zone = l[0].z; a.firm = true; return R(a.zone, 2);
  }
  if (m.cars.length) {
    const l = m.cars.filter(c => c.alive && c.tm === p.tm && m.players.get(c.seats[0]) !== p && (!c.seats[0] || !c.seats[1])).map(c => ({ c, s: flat(c, p) + (c.speed > 4 ? 30 : 0) + (c.seats[0] ? 6 : 0) - (m.players.get(c.seats[0])?.bot === false ? 14 : 0) })).sort((u, v) => u.s - v.s)[0];
    if (l && l.s < 48) { a.car = l.c; a.firm = true; a.repath = 0.9; const o = getOff(m.world, l.c); return o || l.c; } a.car = null;
    if (m.rnd() < 0.5) { a.firm = flat(p, m.cargo) > 24; return R(m.cargo, 7); }
  }
  return null;
}
export function walkOn(m, p, a) { // a pie y junto a un vehículo de los suyos: sube
  const c = a.car; if (!c || m.t - (p.sat ?? -9) < 3 || !c.alive || c.speed > 6 || near(c, p) > 1.7) return false; const d = m.players.get(c.seats[0]); if (!d && [...m.players.values()].some(q => !q.bot && q.alive && !q.ride && q.tm === p.tm && near(c, q) < 5)) { return m.t - (a.wait ??= m.t) > 5 && board(m, p, c, 1); } a.wait = undefined; return board(m, p, c, d ? 1 : 0); // si una persona viene al coche, le deja el volante
}
function driver(m, p, c, g, dt) {
  const a = p.ai, W = m.world, G = m.cargo, D = a.drive ||= { path: [], at: 0, back: 0, still: 0 }, home = W.bases[c.tm]; let goal, chase = null, cap = 1;
  const enemy = G.by >= 0 && m.cars[G.by].tm !== c.tm ? m.cars[G.by] : null, mate = G.by >= 0 && !enemy && G.by !== c.i ? m.cars[G.by] : null;
  // Espera un momento a la persona de su equipo que viene hacia el coche
  if (!g && !c.load) { const h = [...m.players.values()].find(q => !q.bot && q.alive && !q.ride && q.tm === p.tm && near(c, q) < 7); if (h && (D.wait = (D.wait || 0) + dt) < 4) return { t: 0, s: 0, hb: true }; } if (g) D.wait = 0;
  if (c.load) goal = home; else if (enemy) { const k = clamp(flat(c, enemy) / 26, 0, 1); goal = { x: enemy.x + enemy.vx * k, z: enemy.z + enemy.vz * k }; chase = enemy; } else if (mate) { const e = nearest(m, p, 34); goal = e || { x: mate.x + Math.sin(mate.yaw) * 7, z: mate.z + Math.cos(mate.yaw) * 7 }; cap = e ? 1 : 0.8; } else goal = G.back ? W.drops[0] : G;
  if (c.hp < CAR_HP * 0.25 && !c.load && flat(c, home) > 10) goal = home;
  const prey = !c.load && [...m.players.values()].find(q => q.alive && !q.ride && foes(p, q) && m.t > q.inv && flat(c, q) < 18 && Math.abs(q.y - c.y) < 1 && Math.abs(turn(Math.atan2(c.x - q.x, c.z - q.z) - c.yaw)) < 0.6 && W.clear({ x: c.x, y: c.y + 0.9, z: c.z }, { x: q.x, y: q.y + 0.9, z: q.z }));
  if ((D.at -= dt) <= 0) { D.at = 0.45 + m.rnd() * 0.2; D.path = prey && p.ai.skill > 0.2 ? [{ x: prey.x, z: prey.z }] : carPath(W, c, goal); }
  while (D.path.length > 1 && flat(c, D.path[0]) < 3.2) D.path.shift(); const n = D.path[0] || goal, l = flat(c, n), e = turn(Math.atan2(c.x - n.x, c.z - n.z) - c.yaw), v = Math.hypot(c.vx, c.vz);
  if ((D.back -= dt) > 0) return { t: -1, s: clamp(D.side, -1, 1) }; if (v < 1.2 && l > 2.5) { if ((D.still += dt) > 0.8) { D.still = 0; D.back = 0.9; D.side = e > 0 ? 1 : -1; } } else D.still = 0; // atascado: marcha atrás girando
  if (l < 2 && D.path.length < 2 && !chase) return { t: 0, s: 0, hb: true }; const sharp = Math.abs(e), t = sharp > 1.9 && l < 9 ? -0.8 : sharp > 0.9 ? (v > 7 ? -0.3 : 0.6) : sharp > 0.4 && v > 12 ? 0.25 : 1;
  return { t: t * cap, s: t < 0 && v < 5 ? clamp(e * 2, -1, 1) : clamp(-e * 2.6, -1, 1), hb: sharp > 1.2 && v > 8 };
}
function nearest(m, p, max) { let b = null, bd = max; const o = head(p); for (const q of m.players.values()) if (q.alive && foes(p, q) && m.t > q.inv) { const d = flat(p, q); if (d < bd && m.world.clear(o, { x: q.x, y: q.y + 1, z: q.z })) { bd = d; b = q; } } return b; }
function gunner(m, p, c, dt) {
  const a = p.ai; if ((a.see -= dt) <= 0) { a.see = 0.2; const e = nearest(m, p, 62); if (e?.id !== a.target) a.seen = m.t; a.target = e?.id || null; a.ex = (m.rnd() - 0.5) * 2; a.ey = (m.rnd() - 0.5) * 2; }
  const q = a.target && m.players.get(a.target), o = head(p); let yaw = c.yaw, pitch = 0; if (q?.alive) { const err = (1.1 - a.skill) * (0.022 + 0.0022 * Math.min(18, Math.hypot(q.vx, q.vz) + c.speed * 0.5)), d = flat(o, q); yaw = Math.atan2(o.x - q.x, o.z - q.z) + a.ex * err; pitch = Math.atan2(q.y + heightOf(q.fl & 1) * 0.65 - o.y, d) + a.ey * err * 0.7; }
  const e = turn(yaw - p.yaw), k = (4 + a.skill * 4) * dt; p.yaw += clamp(e, -k, k); p.pitch += clamp(pitch - p.pitch, -k, k); a.cool -= dt;
  if (!q?.alive || a.cool > 0 || Math.abs(e) > 0.14 || m.t - a.seen < m.level.react * 0.8) return; a.cool = TURRET.delay * 1.35; if (m.rnd() < 0.07) a.cool += 0.7; p.inv = 0;
  const d = spreadDir(dirOf(p.yaw, p.pitch), 0.014, m.rnd), h = hitScan(m, p, o, d, 90), end = [r2(o.x + d.x * h.t), r2(o.y + d.y * h.t), r2(o.z + d.z * h.t)]; m.send(null, { t: 'f', id: p.id, w: W_TURRET, e: [end] });
  if (h.p) m.damage(h.p, p, TURRET.dmg * (h.head ? TURRET.head : 1) * falloff(TURRET, h.t) * m.level.dmg, W_TURRET, h.head); else if (h.c) hurtCar(m, h.c, p, TURRET.dmg * 0.7 * (m.level.dmg + 0.25));
}
// Lo primero que toca una bala: persona, vehículo o mapa. Las balas pasan entre compañeros
export function hitScan(m, by, o, d, max) {
  const w = m.world.raycast(o, d, max), r = { t: w ? w.t : max, p: null, c: null, head: false };
  for (const q of m.players.values()) if (q.alive && foes(by, q)) { const h = rayPlayer(o, d, q, q.fl & 1, r.t); if (h) Object.assign(r, { t: h.t, p: q, head: h.head }); }
  for (const c of m.cars) if (c.alive && by.ride?.i !== c.i && c.tm !== by.tm) { const t = rayCar(o, d, c, r.t); if (t !== null) Object.assign(r, { t, p: null, c, head: false }); }
  return r;
}
export { MODES, LADDER };
