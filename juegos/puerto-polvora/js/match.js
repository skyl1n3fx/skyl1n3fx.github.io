// Árbitro de la partida. Corre en el navegador del anfitrión: vida, bajas, reapariciones, objetos y bots.
import { World } from './world.js';
import { WEAPONS, ROCKET_SPEED, MAX_ROCKETS, dirOf, spreadDir, rayPlayer, splashDamage, falloff, heightOf } from './weapons.js';

export const ROUND = 240, PAUSE = 12, MAX_HUMANS = 8, RESPAWN = 3;
const BOT_NAMES = ['El Gaviota', 'Doña Pólvora', 'Marrasquino', 'Capitán Cacho', 'La Chinchilla', 'Tuerto Tito', 'Perla Negra', 'Pan con Palta'];
const num = (v, lo, hi) => (typeof v === 'number' && v >= lo && v <= hi ? v : null);
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
export const cleanName = n => (String(n ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, 14) || 'Anónimo');

export class Match {
  // send(id, msg): id null = a todos
  constructor({ send = () => {}, size = 6, world = null, rnd = Math.random } = {}) {
    this.send = send; this.size = size; this.rnd = rnd;
    this.world = world || new World(); if (!this.world.nodes) this.world.buildNav();
    this.players = new Map(); this.nextId = 1; this.t = 0; this.snapAt = 0;
    this.phase = 'play'; this.left = ROUND; this.rockets = [];
    this.items = this.world.pickups.map(p => ({ ...p, on: true, back: 0 }));
    this.fill();
  }

  humans() { return [...this.players.values()].filter(p => !p.bot).length; }

  add(name, bot = false) {
    const used = new Set([...this.players.values()].map(p => p.c));
    let c = 0; while (used.has(c)) c++;
    const p = { id: this.nextId++, name: cleanName(name), bot, c, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: true, sliding: 0, slideLock: 0, yaw: 0, pitch: 0, w: 0, fl: 0, hp: 100, alive: false, k: 0, d: 0, streak: 0, inv: 0, dead: 0, hurt: -99, budget: 200, life: 0 };
    if (bot) p.ai = { skill: 0.25 + this.rnd() * 0.55, path: [], repath: 0, see: 0, target: null, seen: 0, cool: 0, ammo: 30, strafe: 1, swap: 0, ex: 0, ey: 0, stuck: 0, lx: 0, lz: 0, last: null };
    this.players.set(p.id, p);
    this.spawn(p);
    return p;
  }

  join(name) {
    if (this.humans() >= MAX_HUMANS) return null;
    const bot = [...this.players.values()].filter(p => p.bot).sort((a, b) => a.k - b.k)[0];
    if (bot && this.players.size >= this.size) this.players.delete(bot.id);
    const p = this.add(name);
    this.send(p.id, { t: 'hi', id: p.id, phase: this.phase, left: r2(this.left), items: this.items.map(i => i.on ? 1 : 0), roster: this.roster() });
    this.send(p.id, this.spawnMsg(p));
    this.send(null, { t: 'roster', roster: this.roster() });
    return p.id;
  }

  leave(id) { if (this.players.delete(id)) { this.fill(); this.send(null, { t: 'roster', roster: this.roster() }); } }

  fill() {
    while (this.players.size < this.size) {
      const used = new Set([...this.players.values()].map(p => p.name));
      const free = BOT_NAMES.filter(n => !used.has(n));
      this.add(free[Math.floor(this.rnd() * free.length)] || 'Bot', true);
    }
  }

  roster() { return [...this.players.values()].map(p => ({ id: p.id, name: p.name, bot: p.bot, c: p.c, k: p.k, d: p.d })); }

  spawnMsg(p) { return { t: 'spawn', id: p.id, x: p.x, y: p.y, z: p.z, yaw: r3(p.yaw), life: p.life }; }

  spawn(p) {
    let best = null, bs = -1;
    for (const s of this.world.spawns) {
      let near = 40;
      for (const q of this.players.values()) if (q !== p && q.alive) near = Math.min(near, Math.hypot(q.x - s.x, (q.y - s.y) * 2, q.z - s.z));
      const score = near + this.rnd() * 8;
      if (score > bs) { bs = score; best = s; }
    }
    Object.assign(p, { x: best.x, y: best.y, z: best.z, vx: 0, vy: 0, vz: 0, ground: true, sliding: 0, hp: 100, alive: true, inv: this.t + 1.5, yaw: Math.atan2(best.x, best.z), pitch: 0, streak: 0, fl: 0 });
    p.life++; // descarta mensajes de posición de la vida anterior
    if (p.ai) { Object.assign(p.ai, { path: [], repath: 0, target: null, ammo: 30, last: null }); p.w = [0, 0, 0, 1, 1, 2, 3][Math.floor(this.rnd() * 7)]; }
    this.send(null, this.spawnMsg(p));
  }

  // Mensajes de los jugadores. Todo lo que llega de fuera se valida.
  recv(id, m) {
    const p = this.players.get(id);
    if (!p || p.bot || !m || typeof m !== 'object') return;
    if (m.t === 's') {
      if (!p.alive || m.life !== p.life || !Array.isArray(m.s)) return;
      const [x, y, z, yaw, pitch, w, fl] = m.s;
      if (num(x, -33, 33) === null || num(y, -1, 40) === null || num(z, -33, 33) === null || num(yaw, -1e4, 1e4) === null || num(pitch, -1.6, 1.6) === null) return;
      Object.assign(p, { x, y, z, yaw, pitch, w: WEAPONS[w] ? w : 0, fl: fl & 7 });
    } else if (m.t === 'f') {
      if (!p.alive || !WEAPONS[m.w] || !Array.isArray(m.e) || m.e.length > 9 || !m.e.every(v => Array.isArray(v) && v.length === 3 && v.every(n => num(n, -500, 500) !== null))) return;
      p.inv = 0;
      this.send(null, { t: 'f', id, w: m.w, e: m.e });
    } else if (m.t === 'x') {
      if (Array.isArray(m.p) && m.p.length === 3 && m.p.every(n => num(n, -500, 500) !== null)) this.send(null, { t: 'x', id, p: m.p });
    } else if (m.t === 'h') {
      const w = WEAPONS[m.w], v = this.players.get(m.v), d = num(m.d, 0, 200);
      if (!w || !v || !d || (!p.alive && !w.rocket)) return;
      if (d > w.dmg * w.head * w.pellets + 1 || d > p.budget) return; // límite de daño por segundo
      p.budget -= d;
      this.damage(v, p, d, m.w, !!m.head, m.k);
    }
  }

  damage(v, by, d, w, head, k) {
    if (!v.alive || this.phase !== 'play' || this.t < v.inv) return;
    if (v === by) d *= 0.4;
    v.hp -= d; v.hurt = this.t;
    const kick = Array.isArray(k) && k.length === 3 && k.every(n => num(n, -30, 30) !== null) ? k : null;
    if (v.ai) {
      if (kick) { v.vx += kick[0]; v.vy += kick[1]; v.vz += kick[2]; v.ground = false; }
      if (by !== v && !v.ai.target) v.ai.last = { x: by.x, y: by.y, z: by.z };
    }
    this.send(null, { t: 'dmg', v: v.id, by: by.id, d: Math.round(d), head, k: kick });
    if (v.hp > 0) return;
    v.alive = false; v.hp = 0; v.dead = this.t; v.d++;
    if (by !== v) { by.k++; by.streak++; if (by.alive) by.hp = Math.min(100, by.hp + 25); } else v.k = Math.max(0, v.k - 1);
    this.send(null, { t: 'kill', v: v.id, by: by.id, w, head, streak: by === v ? 0 : by.streak });
    this.send(null, { t: 'roster', roster: this.roster() });
  }

  tick(dt) {
    dt = Math.min(dt, 0.1); this.t += dt; this.left -= dt;
    if (this.left <= 0) {
      if (this.phase === 'play') {
        this.phase = 'end'; this.left = PAUSE; this.rockets = [];
        this.send(null, { t: 'phase', phase: 'end', left: PAUSE, roster: this.roster() });
      } else {
        this.phase = 'play'; this.left = ROUND;
        for (const p of this.players.values()) { p.k = p.d = 0; }
        for (const i of this.items) i.on = true;
        this.send(null, { t: 'phase', phase: 'play', left: ROUND, roster: this.roster(), items: this.items.map(() => 1) });
        for (const p of this.players.values()) this.spawn(p);
      }
    }
    if (this.phase === 'play') {
      for (const p of [...this.players.values()]) {
        p.budget = Math.min(240, p.budget + 330 * dt);
        if (!p.alive) { if (this.t - p.dead > RESPAWN) this.spawn(p); continue; }
        if (p.hp < 100 && this.t - p.hurt > 5) p.hp = Math.min(100, p.hp + 16 * dt);
        if (p.ai) this.think(p, dt);
        this.items.forEach((it, i) => {
          if (!it.on || Math.hypot(p.x - it.x, p.z - it.z) > 1.2 || Math.abs(p.y - it.y) > 1.3) return;
          if (it.type === 'hp') { if (p.hp >= 100) return; p.hp = Math.min(100, p.hp + 50); }
          it.on = false; it.back = this.t + 18;
          this.send(null, { t: 'item', i, on: 0, id: p.id });
        });
      }
      this.items.forEach((it, i) => { if (!it.on && this.t > it.back) { it.on = true; this.send(null, { t: 'item', i, on: 1 }); } });
      this.fly(dt);
    }
    if (this.t >= this.snapAt) {
      this.snapAt = Math.max(this.t, this.snapAt + 1 / 24);
      this.send(null, { t: 'w', at: r3(this.t), left: r2(this.left), p: [...this.players.values()].filter(p => p.alive).map(p => [p.id, r2(p.x), r2(p.y), r2(p.z), r3(p.yaw), r3(p.pitch), p.w, p.fl, Math.ceil(p.hp), p.life]) });
    }
  }

  fly(dt) { // cohetes de los bots
    this.rockets = this.rockets.filter(r => {
      const owner = this.players.get(r.id), hit = this.world.raycast(r, r.d, ROCKET_SPEED * dt);
      let t = hit ? hit.t : ROCKET_SPEED * dt, boom = !!hit;
      for (const p of this.players.values()) if (p.alive && p.id !== r.id) { const h = rayPlayer(r, r.d, p, p.fl & 1, t); if (h) { t = h.t; boom = true; } }
      r.x += r.d.x * t; r.y += r.d.y * t; r.z += r.d.z * t;
      if (!boom) return (r.life -= dt) > 0;
      const at = { x: r.x - r.d.x * 0.1, y: r.y - r.d.y * 0.1, z: r.z - r.d.z * 0.1 };
      this.send(null, { t: 'x', id: r.id, p: [r2(at.x), r2(at.y), r2(at.z)] });
      if (owner) for (const p of [...this.players.values()]) {
        const d = p.alive ? splashDamage(this.world, at, p, p.fl & 1) : 0;
        if (d) this.damage(p, owner, d * (p === owner ? 1 : 0.8), 3, false, knock(at, p, d));
      }
      return false;
    });
  }

  think(p, dt) {
    const a = p.ai, w = WEAPONS[p.w], W = this.world, eye = { x: p.x, y: p.y + 1.6, z: p.z };
    a.cool -= dt;
    // Percepción, unas 6 veces por segundo
    if ((a.see -= dt) <= 0) {
      a.see = 0.16; let best = null, bd = 60;
      for (const q of this.players.values()) {
        if (q === p || !q.alive || this.t < q.inv) continue;
        const dx = q.x - p.x, dz = q.z - p.z, dist = Math.hypot(dx, q.y - p.y, dz);
        if (dist >= bd) continue;
        const front = (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / (dist || 1);
        if (front < 0.2 && dist > 7 && a.target !== q.id) continue;
        if (W.clear(eye, { x: q.x, y: q.y + heightOf(q.fl & 1) - 0.4, z: q.z })) { bd = dist; best = q; }
      }
      if (best) { if (a.target !== best.id) { a.target = best.id; a.seen = this.t; } a.last = { x: best.x, y: best.y, z: best.z }; } else a.target = null;
      a.ex = (this.rnd() - 0.5) * 2; a.ey = (this.rnd() - 0.5) * 2;
    }
    const foe = a.target && this.players.get(a.target);
    let wx = 0, wz = 0, jump = false, yaw = p.yaw, pitch = 0;

    // Ruta
    if ((a.repath -= dt) <= 0 || (!a.path.length && !foe)) {
      a.repath = 3 + this.rnd() * 3;
      let goal = null;
      if (p.hp < 55) goal = this.items.filter(i => i.on && i.type === 'hp').sort((m, n) => Math.hypot(m.x - p.x, m.z - p.z) - Math.hypot(n.x - p.x, n.z - p.z))[0];
      if (!goal && a.last) { goal = a.last; a.last = null; }
      if (!goal && this.rnd() < 0.6) { const l = [...this.players.values()].filter(q => q !== p && q.alive); goal = l[Math.floor(this.rnd() * l.length)]; }
      const near = goal && W.nearest(goal);
      if (!near || !W.reach.has(near.i)) goal = W.goals[Math.floor(this.rnd() * W.goals.length)];
      a.path = W.path(p, goal).slice(1);
    }
    while (a.path.length && Math.hypot(a.path[0].x - p.x, a.path[0].z - p.z) < 0.45) a.path.shift();
    if (a.path.length) {
      const n = a.path[0], l = Math.hypot(n.x - p.x, n.z - p.z) || 1;
      wx = (n.x - p.x) / l; wz = (n.z - p.z) / l;
      const far = a.path[Math.min(4, a.path.length - 1)]; yaw = Math.atan2(p.x - far.x, p.z - far.z);
    }
    if (foe && foe.alive) {
      const dx = foe.x - p.x, dz = foe.z - p.z, dist = Math.hypot(dx, dz) || 1, want = [15, 5, 30, 16][p.w];
      if ((a.swap -= dt) <= 0) { a.swap = 0.5 + this.rnd() * 1.1; a.strafe = this.rnd() < 0.5 ? -1 : 1; jump = this.rnd() < 0.18; }
      const fwd = dist > want * 1.25 ? 0.8 : dist < want * 0.6 ? -0.7 : 0;
      let sx = (dx / dist) * fwd - (dz / dist) * a.strafe * 0.75, sz = (dz / dist) * fwd + (dx / dist) * a.strafe * 0.75;
      // No tirarse de una terraza ni pegarse a un muro al esquivar
      const next = W.nearest({ x: p.x + sx * 1.3, y: p.y, z: p.z + sz * 1.3 });
      if (next && Math.abs(next.y - p.y) < 0.8 && Math.hypot(next.x - p.x - sx * 1.3, next.z - p.z - sz * 1.3) < 0.9) { wx = sx; wz = sz; } else { a.strafe *= -1; if (!fwd) { wx = wz = 0; } }
      const err = (1 - a.skill) * (0.045 + 0.03 * Math.hypot(foe.vx || 0, foe.vz || 0) / 8);
      const lead = w.rocket ? 0 : -0.35;
      yaw = Math.atan2(-dx, -dz) + a.ex * err;
      pitch = Math.atan2(foe.y + (w.rocket ? 0.3 : heightOf(foe.fl & 1) + lead - 0.2) - eye.y, dist) + a.ey * err * 0.7;
    }
    const turn = (6 + a.skill * 5) * dt;
    let dy = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw));
    p.yaw += Math.max(-turn, Math.min(turn, dy)); p.pitch += Math.max(-turn, Math.min(turn, pitch - p.pitch));

    // Disparo
    if (foe && foe.alive && a.cool <= 0 && Math.abs(dy) < 0.13 && this.t - a.seen > 0.65 - a.skill * 0.4) this.botFire(p, a, w, eye);

    // Atasco
    if ((a.stuck += dt) > 0.7) {
      if ((wx || wz) && Math.hypot(p.x - a.lx, p.z - a.lz) < 0.35) { jump = true; a.repath = 0; a.last = null; }
      a.stuck = 0; a.lx = p.x; a.lz = p.z;
    }
    const slow = foe ? 0.72 : 0.86;
    W.move(p, { x: wx * slow, z: wz * slow }, jump, false, dt);
    p.fl = (p.sliding ? 1 : 0) | (p.ground ? 2 : 0) | (foe ? 4 : 0);
  }

  botFire(p, a, w, eye) {
    a.cool = w.delay * (w.auto ? 1.25 : 1.5);
    if (--a.ammo <= 0 || (w.auto && this.rnd() < 0.1)) { a.cool += a.ammo <= 0 ? w.reload : 0.35; if (a.ammo <= 0) a.ammo = w.mag; }
    a.ammo = Math.min(a.ammo, w.mag);
    const aim = dirOf(p.yaw, p.pitch), ends = [], hits = new Map();
    if (w.rocket) {
      a.cool = 2.6;
      this.rockets.push({ id: p.id, x: eye.x, y: eye.y - 0.1, z: eye.z, d: aim, life: 5 });
      this.send(null, { t: 'f', id: p.id, w: p.w, e: [[r3(aim.x), r3(aim.y), r3(aim.z)]] });
      return;
    }
    for (let i = 0; i < w.pellets; i++) {
      const d = spreadDir(aim, w.pellets > 1 ? w.spread : 0.012, this.rnd);
      const wall = this.world.raycast(eye, d, 120); let t = wall ? wall.t : 120, who = null, head = false;
      for (const q of this.players.values()) if (q !== p && q.alive) { const h = rayPlayer(eye, d, q, q.fl & 1, t); if (h) { t = h.t; who = q; head = h.head; } }
      ends.push([r2(eye.x + d.x * t), r2(eye.y + d.y * t), r2(eye.z + d.z * t)]);
      if (who) { const h = hits.get(who) || { d: 0, head: false }; h.d += w.dmg * (head ? w.head : 1) * falloff(w, t) * 0.6; h.head ||= head; hits.set(who, h); }
    }
    this.send(null, { t: 'f', id: p.id, w: p.w, e: ends });
    for (const [q, h] of hits) this.damage(q, p, Math.min(72, h.d), p.w, h.head); // un bot nunca mata de un solo tiro
  }
}

export function knock(at, p, d) {
  const dx = p.x - at.x, dy = p.y + 1 - at.y, dz = p.z - at.z, l = Math.hypot(dx, dy, dz) || 1, f = d * 0.13;
  return [r2(dx / l * f), r2(Math.max(0.35, dy / l) * f), r2(dz / l * f)];
}
export { MAX_ROCKETS };
