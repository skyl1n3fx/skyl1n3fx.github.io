// Árbitro de la partida. Corre en el navegador del anfitrión: vida, bajas, reapariciones, objetos y bots.
import { theWorld } from './world.js';
import { MAPS } from './maps.js';
import { MODES, CONVOY, armsOf, nextMode } from './modes.js';
import * as rules from './rules.js';
import { rayCar } from './vehicles.js';
import { Director } from './events.js';
import { WEAPONS, ROCKET_SPEED, MAX_ROCKETS, dirOf, spreadDir, pelletDir, rayPlayer, splashDamage, falloff, heightOf, toSegment, } from './weapons.js';
import { Arsenal, BOT_GUNS, WANT, NADES } from './arsenal.js';

export const ROUND = 240, PAUSE = 12, MAX_HUMANS = 12, RESPAWN = 2.5, SHIELD = 2.5;
// Cómo pelean los bots: puntería, reacción en segundos y parte del daño que hacen
export const LEVELS = [{ name: 'Tranquilos', skill: [0, 0.25], react: 1.05, dmg: 0.34 }, { name: 'Con oficio', skill: [0.25, 0.65], react: 0.75, dmg: 0.5 }, { name: 'Bravos', skill: [0.6, 0.95], react: 0.62, dmg: 0.72 }, { name: 'Leyenda', skill: [0.9, 1], react: 0.42, dmg: 0.95 }];
const BOT_NAMES = ['El Gaviota', 'Doña Pólvora', 'Marrasquino', 'Capitán Cacho', 'La Chinchilla', 'Tuerto Tito', 'Perla Negra', 'Pan con Palta', 'Contramaestre', 'La Sirena', 'Pata de Palo', 'Don Timón'];
const num = (v, lo, hi) => (typeof v === 'number' && v >= lo && v <= hi ? v : null);
const gun = w => (Number.isInteger(w) && w >= 0 && w < WEAPONS.length ? WEAPONS[w] : null), triple = (a, m) => Array.isArray(a) && a.length === 3 && a.every(n => num(n, -m, m) !== null);
const eyeOf = p => ({ x: p.x, y: p.y + (p.fl & 1 ? 0.95 : 1.6), z: p.z });
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
export const cleanName = n => (String(n ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, 14) || 'Anónimo');

export class Match {
  // send(id, msg): id null = a todos
  constructor({ send = () => {}, size = 6, world = null, map = 0, rotate = true, rnd = Math.random, level = 1, room = false, mode = 0, cycle = false, events = false } = {}) {
    this.send = send; this.size = size; this.rnd = rnd; this.level = LEVELS[level] || LEVELS[1]; this.room = room;
    this.md = MODES[mode] ? mode : 0; this.mode = MODES[this.md]; this.cycle = cycle; this.set = !!world; this.lastMap = map < MAPS.length ? map : 0; // cycle: otro modo en cada ronda
    this.rotate = rotate && !world; this.world = world || theWorld(this.mode.map ?? this.lastMap); if (!this.world.nodes) this.world.buildNav();
    this.players = new Map(); this.nextId = 1; this.t = 0; this.snapAt = 0;
    this.phase = 'play'; this.left = ROUND; this.rockets = []; this.ars = new Arsenal(this);
    this.stock(); this.ev = new Director(this, events);
    rules.newRound(this); this.fill(); this.opening = false;
  }

  // Las cajas verdes solo salen si el modo da granadas o gasta cohetes
  stock() { this.items = this.world.pickups.map(p => { const on = p.type === 'hp' || !!this.mode.nades; return { ...p, on, back: on ? 0 : Infinity }; }); }

  humans() { return [...this.players.values()].filter(p => !p.bot).length; }

  add(name, bot = false) {
    const used = new Set([...this.players.values()].map(p => p.c));
    let c = 0; while (used.has(c)) c++;
    const p = { id: this.nextId++, name: cleanName(name), bot, c, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: true, sliding: 0, slideLock: 0, yaw: 0, pitch: 0, w: 0, fl: 0, hp: 100, alive: false, k: 0, d: 0, tm: rules.sideFor(this, bot), ride: null, streak: 0, inv: 0, dead: 0, hurt: -99, budget: 200, life: 0, run: 30, sAt: 0, next: WEAPONS.map(() => 0), shot: null, air: [], ready: false, fixAt: -9 };
    if (bot) p.ai = { skill: this.level.skill[0] + this.rnd() * (this.level.skill[1] - this.level.skill[0]), slide: 0, path: [], repath: 0, see: 0, target: null, seen: 0, cool: 0, ammo: 30, strafe: 1, swap: 0, ex: 0, ey: 0, stuck: 0, lx: 0, lz: 0, last: null };
    this.players.set(p.id, p);
    this.spawn(p);
    return p;
  }

  join(name) {
    if (this.humans() >= MAX_HUMANS) return null;
    const side = rules.sideFor(this, false), bot = [...this.players.values()].filter(p => p.bot).sort((a, b) => (b.tm === side) - (a.tm === side) || a.k - b.k)[0];
    if (bot && this.players.size >= this.size) this.players.delete(bot.id);
    const p = this.add(name); rules.balance(this);
    this.send(p.id, { t: 'hi', id: p.id, map: this.world.id, md: this.md, sc: this.sc, phase: this.phase, left: r2(this.left), items: this.items.map(i => i.on ? 1 : 0), roster: this.roster() });
    this.send(p.id, this.spawnMsg(p)); this.ev.tell(p.id);
    // En una sala privada se practica con bots mientras se espera; al llegar el primer invitado se empieza de cero
    if (this.room && this.humans() === 2 && this.phase === 'play' && this.left < ROUND - 12) this.begin(p.id); else this.send(null, { t: 'roster', roster: this.roster() });
    this.votes();
    return p.id;
  }

  leave(id) { if (this.players.delete(id)) { this.rockets = this.rockets.filter(r => r.id !== id); this.ars.drop(id); this.fill(); rules.balance(this); this.send(null, { t: 'roster', roster: this.roster() }); this.votes(); } }

  // Revancha: si todas las personas la piden, no se espera al reloj
  votes() {
    if (this.phase !== 'end') return;
    const h = [...this.players.values()].filter(p => !p.bot), n = h.filter(p => p.ready).length;
    this.send(null, { t: 'ready', n, of: h.length });
    if (n && n === h.length) this.left = Math.min(this.left, 0.8);
  }

  fill() { // en equipos, si se fue mucha gente de un lado, los bots lo completan
    const uneven = () => { let d = 0; for (const p of this.players.values()) d += p.tm < 0 ? 0 : p.tm ? 1 : -1; return Math.abs(d) > 1 && ![...this.players.values()].some(p => p.bot && p.tm === (d > 0 ? 1 : 0)); };
    while (this.players.size < this.size || (this.players.size < MAX_HUMANS && uneven())) {
      const used = new Set([...this.players.values()].map(p => p.name));
      const free = BOT_NAMES.filter(n => !used.has(n));
      this.add(free[Math.floor(this.rnd() * free.length)] || 'Bot', true);
    }
  }

  roster() { return [...this.players.values()].map(p => ({ id: p.id, name: p.name, bot: p.bot, c: p.c, k: p.k, d: p.d, tm: p.tm })); }

  spawnMsg(p) { return { t: 'spawn', id: p.id, x: p.x, y: p.y, z: p.z, yaw: r3(p.yaw), life: p.life }; }

  // Reaparición: a distancia media de los rivales, sin nadie mirando, y ni donde uno acaba de caer ni donde apareció el anterior
  spawn(p) {
    const W = this.world, own = W.spawns.filter(s => s.tm === p.tm), spots = own.length && p.tm >= 0 ? own : [...W.spawns], now = this.t, base = spots === own; // en mapas con bases se sale siempre de la propia
    this.used = (this.used || []).filter(u => now - u.t < 9);
    for (let i = 0; i < 40 && !base && spots.length < W.spawns.length + 12; i++) { const n = W.goals[Math.floor(this.rnd() * W.goals.length)]; if (n.to.length >= 8 && !(W.water && n.y < 0.3) && !W.overlap(n.x, n.y + 0.02, n.z, 0.42, 1.8)) spots.push(n); }
    let best = null, bs = -1e9;
    for (const s of spots) {
      let near = 60; for (const q of this.players.values()) if (q !== p && q.alive && !rules.ally(p, q)) near = Math.min(near, Math.hypot(q.x - s.x, (q.y - s.y) * 2, q.z - s.z));
      let score = Math.min(near, 26) * 1.6 - Math.max(0, near - 34) * 0.4 + this.rnd() * 7;
      if (p.tm >= 0) { // en equipos: al empezar, cada uno en su lado; después, cerca de los compañeros pero no encima
        if (this.opening) score += (p.tm ? 1 : -1) * s.x * 1.3; let mate = 40; for (const q of this.players.values()) if (q.alive && rules.ally(p, q)) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < 2.5) score -= 40; mate = Math.min(mate, d); } score -= Math.max(0, mate - 9) * 0.7;
      }
      for (const u of this.used) if (Math.hypot(u.x - s.x, u.z - s.z) < 7) score -= 12;
      if (p.life && Math.hypot(p.sx - s.x, p.sz - s.z) < 7) score -= 24;
      score -= this.ev.risk(s);
      if (score > bs && near < 45 && this.seen(s, p)) score -= 30;
      if (score > bs) { bs = score; best = s; }
    }
    p.sx = best.x; p.sz = best.z; this.used.push({ x: best.x, z: best.z, t: now, id: p.id });
    // Se aparece mirando hacia donde hay más espacio, con preferencia por el centro
    const e = { x: best.x, y: best.y + 1.5, z: best.z }, home = Math.atan2(best.x, best.z); let face = home, fs = -1;
    for (let i = 0; i < 12; i++) { const a = home + i * Math.PI / 6, h = W.raycast(e, dirOf(a, 0), 24), v = (h ? h.t : 24) + Math.cos(a - home) * 7; if (v > fs) { fs = v; face = a; } }
    Object.assign(p, { x: best.x, y: best.y, z: best.z, vx: 0, vy: 0, vz: 0, ground: true, sliding: 0, hp: 100, alive: true, inv: this.t + (p.bot || p.life ? SHIELD : 5), /* quien acaba de llegar tiene un respiro */ run: 30, shot: null, air: [], yaw: Math.atan2(Math.sin(face), Math.cos(face)), pitch: 0, streak: 0, fl: 0, ride: null, grav: this.mode.grav });
    this.ars.spawn(p); p.life++; // descarta mensajes de posición de la vida anterior
    if (p.ai) { Object.assign(p.ai, { path: [], repath: 0, target: null, ammo: 30, last: null }); Object.assign(p.ai, { car: null, zone: null, drive: null }); p.w = BOT_GUNS[Math.floor(this.rnd() * BOT_GUNS.length)]; p.ai.hunt = null; rules.arm(this, p); }
    this.send(null, this.spawnMsg(p));
  }

  seen(s, me) { // ¿alguien vería a quien aparezca aquí?
    const e = { x: s.x, y: s.y + 1.4, z: s.z };
    for (const q of this.players.values()) if (q !== me && q.alive && !rules.ally(q, me) && Math.hypot(q.x - s.x, q.z - s.z) < 40 && this.world.clear(eyeOf(q), e)) return true;
    return false;
  }

  // Devuelve a alguien a donde el árbitro sabe que está
  fix(p) { if (this.t - p.fixAt < 0.15) return; p.fixAt = this.t; this.send(p.id, { t: 'fix', life: p.life, s: [r2(p.x), r2(p.y), r2(p.z)] }); }
  place(id, x, y, z) { const p = this.players.get(id); if (p) { Object.assign(p, { x, y, z, vx: 0, vz: 0, run: 1, fixAt: -9 }); this.fix(p); } }

  // ¿Pudo salir de los ojos de p una bala que terminó en e? Se prueba también algo más adelante y atrás por el retraso.
  sees(p, e) {
    const o = eyeOf(p);
    for (const k of [0, 0.08, -0.08, 0.16]) { const a = { x: o.x + p.vx * k, y: o.y, z: o.z + p.vz * k }, l = Math.hypot(e.x - a.x, e.y - a.y, e.z - a.z); if (l < 1.2) return true; const q = (l - 0.6) / l; if (this.world.clear(a, { x: a.x + (e.x - a.x) * q, y: a.y + (e.y - a.y) * q, z: a.z + (e.z - a.z) * q })) return true; }
    return false;
  }

  // Mensajes de los jugadores. Todo lo que llega de fuera se valida.
  recv(id, m) {
    const p = this.players.get(id);
    if (!p || p.bot || !m || typeof m !== 'object') return;
    if (m.t === 'ping') { if (num(m.at, 0, 1e13) !== null) this.send(id, { t: 'pong', at: m.at }); return; }
    if (m.t === 's') {
      if (!p.alive || m.life !== p.life || !Array.isArray(m.s)) return;
      const [x, y, z, yaw, pitch, w, fl] = m.s;
      const L = this.world.half + 1;
      if (num(x, -L, L) === null || num(y, -1, 40) === null || num(z, -L, L) === null || num(yaw, -1e4, 1e4) === null || num(pitch, -1.6, 1.6) === null || !gun(w) || !Number.isInteger(fl)) return;
      if (p.ride) { p.yaw = yaw; p.pitch = pitch; return; } // sentado manda el vehículo
      // Ni teletransportes, ni carreras imposibles, ni cuerpos dentro de un muro
      const step = Math.hypot(x - p.x, z - p.z) + Math.max(0, y - p.y) * 0.5;
      if (step > p.run || this.world.overlap(x, y + 0.06, z, 0.25, 0.9)) return this.fix(p);
      const el = Math.max(0.03, this.t - p.sAt), k = 0.5; p.run -= step; p.sAt = this.t;
      p.vx += (Math.max(-14, Math.min(14, (x - p.x) / el)) - p.vx) * k; p.vz += (Math.max(-14, Math.min(14, (z - p.z) / el)) - p.vz) * k; // los bots fallan más contra quien se mueve
      Object.assign(p, { x, y, z, yaw, pitch, w, fl: fl & 7 });
    } else if (m.t === 'f') {
      const w = gun(m.w);
      if (!p.alive || p.ride || this.phase !== 'play' || !w || !armsOf(this.mode, p.k).includes(m.w) || !Array.isArray(m.e) || !m.e.length || m.e.length > w.pellets || !m.e.every(v => triple(v, 500))) return;
      if (this.t < p.next[m.w] - 0.4) return; // cadencia, con margen para ráfagas de red
      if ((w.bolt && Math.abs(Math.hypot(...m.e[0]) - 1) > 0.02) || !this.ars.loaded(p, m.w)) return;
      p.next[m.w] = Math.max(p.next[m.w], this.t) + w.delay * 0.94;
      p.inv = 0;
      const e = m.e.map(v => ({ x: v[0], y: v[1], z: v[2] }));
      if (w.rocket) { const l = Math.hypot(...m.e[0]); if (Math.abs(l - 1) > 0.02) return; p.air = p.air.filter(r => this.t - r.at < 6).slice(-3); p.air.push({ at: this.t, o: eyeOf(p), d: e[0] }); } else if (w.bolt) this.ars.shoot(p, e[0]); else p.shot = { w: m.w, at: this.t, e, left: w.dmg * w.head * w.pellets + 1 };
      this.send(null, { t: 'f', id, w: m.w, e: m.e });
    } else if (m.t === 'x') { // estalla un cohete propio; el daño lo reparte el árbitro
      if (!triple(m.p, 100)) return;
      const at = { x: m.p[0], y: m.p[1], z: m.p[2] };
      const i = p.air.findIndex(r => { const s = ROCKET_SPEED * (this.t - r.at + 0.35) + 2; return toSegment(at, r.o, { x: r.o.x + r.d.x * s, y: r.o.y + r.d.y * s, z: r.o.z + r.d.z * s }) < 1.2; });
      if (i < 0) return; p.air.splice(i, 1);
      this.send(null, { t: 'x', id, p: m.p }); if (this.phase === 'play') this.burst(at, p, 1);
    } else if (m.t === 'g') this.ars.toss(p, m.d); else if (m.t === 'a') this.ars.claim(p, m); // granada lanzada; arpón que dio
    else if (m.t === 'h') {
      const w = gun(m.w), v = this.players.get(m.v), s = p.shot, d = num(m.d, 0.01, 200);
      if (!w || w.rocket || w.bolt || !v || !rules.foes(p, v) || !v.alive || !p.alive || !d || !s || s.w !== m.w || this.t - s.at > 0.5 || d > s.left || d > p.budget) return;
      const o = eyeOf(p), c = { x: v.x, y: v.y + 0.9, z: v.z }, dist = Math.hypot(c.x - o.x, c.y - o.y, c.z - o.z);
      if (d > w.dmg * w.head * w.pellets * falloff(w, dist - 4) + 1) return;
      if (!s.e.some(e => toSegment(c, o, e) < 3.5 && this.sees(p, e))) return; // la bala tiene que haber pasado cerca
      s.left -= d; p.budget -= d;
      const cut = w.melee ? this.ars.cut(p, v, d) : d; if (cut) this.damage(v, p, cut, m.w, !!m.head && !w.melee);
    } else if (m.t === 'lev') this.ev.use(p, m.i);
    else if (m.t === 'go' && this.phase === 'end' && !p.ready) { p.ready = true; this.votes(); }
    else rules.rideMsg(this, p, m);
  }

  hitCar(c, by, d) { rules.hurtCar(this, c, by, d); }
  burst(at, owner, k, w = 3, why) { // onda expansiva; why: el evento de mapa que la causó, si no fue un arma
    for (const p of [...this.players.values()]) { const d = p.alive && !p.ride ? splashDamage(this.world, at, p, p.fl & 1) : 0; if (d) this.damage(p, owner || p, d * (p === owner ? 1 : k), w, false, knock(at, p, d), why); }
    if (!why) rules.burstCars(this, at, owner, w === 3 ? 1 : 0.7);
  }

  damage(v, by, d, w, head, k, why) {
    if (!v.alive || this.phase !== 'play' || this.t < v.inv || rules.ally(v, by)) return; // sin fuego amigo
    if (why) { /* un evento hace siempre lo mismo */ } else if (v === by) d *= 0.4; else if (w < 20) d *= this.mode.boost || 1;
    if (v.ride) { d *= 0.6; k = null; } // la cabina protege un poco
    v.hp -= d; v.hurt = this.t;
    const kick = triple(k, 30) ? k : null;
    if (v.ai) {
      if (kick) { v.vx += kick[0]; v.vy += kick[1]; v.vz += kick[2]; v.ground = false; }
      if (by !== v && !v.ai.target) v.ai.last = { x: by.x, y: by.y, z: by.z };
    }
    this.send(null, { t: 'dmg', v: v.id, by: by.id, w, d: Math.max(1, Math.round(d)), head, k: kick, c: why });
    if (v.hp > 0) return;
    v.alive = false; v.hp = 0; rules.leaveCar(this, v); v.dead = this.t; v.d++; (this.used ||= []).push({ x: v.x, z: v.z, t: this.t, id: v.id });
    if (by !== v) { by.k++; by.streak++; if (by.alive) by.hp = Math.min(100, by.hp + 25); } else if (!why) v.k = Math.max(0, v.k - 1); // un accidente del mapa no resta
    this.send(null, { t: 'kill', v: v.id, by: by.id, w, head, streak: by === v ? 0 : by.streak, c: why }); rules.scored(this, v, by);
    this.send(null, { t: 'roster', roster: this.roster() });
  }

  begin(who = 0) { // who: a quién se le da la bienvenida con una ronda nueva
    if (this.nextMd !== undefined) { this.md = this.nextMd; this.mode = MODES[this.md]; this.nextMd = undefined; }
    if (this.next !== undefined) { this.world = theWorld(this.next); this.next = undefined; for (const p of this.players.values()) { p.alive = false; p.shot = null; p.air = []; if (p.ai) Object.assign(p.ai, { path: [], repath: 0, target: null, last: null, stuck: 0 }); } }
    this.phase = 'play'; this.left = ROUND; this.rockets = []; this.ars.clear();
    for (const p of this.players.values()) p.k = p.d = 0;
    if (this.world.id < MAPS.length) this.lastMap = this.world.id; rules.newRound(this); rules.balance(this, true);
    for (const p of [...this.players.values()].reverse()) if (p.bot && this.players.size > Math.max(this.size, 1)) this.players.delete(p.id); rules.balance(this, true); // sobran los bots de relleno
    this.stock(); this.ev.reset(true);
    this.send(null, { t: 'phase', phase: 'play', left: ROUND, map: this.world.id, md: this.md, sc: this.sc, who, roster: this.roster(), items: this.items.map(i => i.on ? 1 : 0) }); this.ev.tell(); // después de la fase: al cambiar de mapa quien juega olvida los eventos del anterior
    for (const p of this.players.values()) p.alive = false; // la foto de la ronda anterior no cuenta al repartir sitios
    for (const p of this.players.values()) this.spawn(p); this.opening = false;
  }

  tick(dt) {
    dt = Math.min(dt, 0.1); this.t += dt; this.left -= dt;
    if (this.left <= 0) {
      if (this.phase === 'play') {
        this.phase = 'end'; this.left = PAUSE; this.rockets = []; this.ev.reset();
        for (const p of this.players.values()) p.ready = false;
        this.nextMd = this.cycle ? nextMode(this.md) : this.md; const N = MODES[this.nextMd], map = this.set ? this.world.id : N.map ?? (this.rotate && (this.md !== CONVOY || !this.cycle) ? (this.lastMap + 1) % MAPS.length : this.lastMap); this.next = map === this.world.id ? undefined : map; theWorld(map); // se prepara durante la pausa
        this.send(null, { t: 'phase', phase: 'end', left: PAUSE, map, md: this.nextMd, sc: this.sc, roster: this.roster() });
      } else {
        this.begin();
      }
    }
    if (this.phase === 'play') {
      this.ev.tick(dt);
      for (const p of [...this.players.values()]) {
        p.budget = Math.min(240, p.budget + 330 * dt); p.run = Math.min(30, p.run + 20 * dt); if (!p.bot && this.t - p.sAt > 0.3) p.vx = p.vz = 0;
        if (!p.alive) { if (this.t - p.dead > RESPAWN) this.spawn(p); continue; }
        if (p.hp < 100 && this.t - p.hurt > 5) p.hp = Math.min(100, p.hp + 16 * dt);
        if (p.ai && !p.ride) this.think(p, dt);
        this.items.forEach((it, i) => {
          if (!it.on || Math.hypot(p.x - it.x, p.z - it.z) > 1.2 || Math.abs(p.y - it.y) > 1.3) return;
          if (it.type === 'hp') { if (p.hp >= 100) return; p.hp = Math.min(100, p.hp + 50); } else p.nades = NADES;
          it.on = false; it.back = this.t + 18;
          this.send(null, { t: 'item', i, on: 0, id: p.id });
        });
      }
      this.items.forEach((it, i) => { if (!it.on && this.t > it.back) { it.on = true; this.send(null, { t: 'item', i, on: 1 }); } });
      this.fly(dt); rules.step(this, dt);
    }
    this.ars.tick(dt);
    if (this.t >= this.snapAt) {
      this.snapAt = Math.max(this.t, this.snapAt + 1 / 24);
      this.send(null, { t: 'w', at: r3(this.t), left: r2(this.left), p: [...this.players.values()].filter(p => p.alive).map(p => [p.id, r2(p.x), r2(p.y), r2(p.z), r3(p.yaw), r3(p.pitch), p.w, p.fl, Math.ceil(p.hp), p.life]), ...rules.status(this) });
    }
  }

  fly(dt) { // cohetes de los bots
    this.rockets = this.rockets.filter(r => {
      const owner = this.players.get(r.id), hit = this.world.raycast(r, r.d, ROCKET_SPEED * dt);
      let t = hit ? hit.t : ROCKET_SPEED * dt, boom = !!hit;
      for (const p of this.players.values()) if (p.alive && p.id !== r.id && !(owner && rules.ally(owner, p))) { const h = rayPlayer(r, r.d, p, p.fl & 1, t); if (h) { t = h.t; boom = true; } }
      for (const c of this.cars) if (c.alive && c.tm !== owner?.tm) { const h = rayCar(r, r.d, c, t); if (h !== null) { t = h; boom = true; } }
      r.x += r.d.x * t; r.y += r.d.y * t; r.z += r.d.z * t;
      if (!boom) return (r.life -= dt) > 0;
      const at = { x: r.x - r.d.x * 0.1, y: r.y - r.d.y * 0.1, z: r.z - r.d.z * 0.1 };
      this.send(null, { t: 'x', id: r.id, p: [r2(at.x), r2(at.y), r2(at.z)] });
      if (owner) this.burst(at, owner, this.level.dmg + 0.2);
      return false;
    });
  }

  think(p, dt) {
    const a = p.ai; let w = WEAPONS[p.w]; const W = this.world, eye = { x: p.x, y: p.y + 1.6, z: p.z };
    a.cool -= dt; this.ev.think(p, dt);
    // Percepción, unas 6 veces por segundo
    if ((a.see -= dt) <= 0) {
      a.see = 0.16; let best = null, bd = this.ev.sight;
      for (const q of this.players.values()) {
        if (!rules.foes(p, q) || !q.alive || this.t < q.inv) continue;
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
      let goal = rules.wish(this, p, a);
      if (!goal && p.hp < 55) goal = this.items.filter(i => i.on && i.type === 'hp').sort((m, n) => Math.hypot(m.x - p.x, m.z - p.z) - Math.hypot(n.x - p.x, n.z - p.z))[0];
      if (!goal && a.last) { goal = a.last; a.last = null; }
      if (!goal && this.rnd() < 0.6) { const l = [...this.players.values()].filter(q => rules.foes(p, q) && q.alive); goal = l[Math.floor(this.rnd() * l.length)]; }
      const near = goal && W.nearest(goal);
      if (!near || !W.reach.has(near.i)) goal = W.goals[Math.floor(this.rnd() * W.goals.length)];
      a.path = W.path(p, goal).slice(1);
    }
    if (a.car && rules.walkOn(this, p, a)) return;
    while (a.path.length && Math.hypot(a.path[0].x - p.x, a.path[0].z - p.z) < 0.45) a.path.shift();
    if (a.path.length) {
      const n = a.path[0], l = Math.hypot(n.x - p.x, n.z - p.z) || 1;
      wx = (n.x - p.x) / l; wz = (n.z - p.z) / l;
      const far = a.path[Math.min(4, a.path.length - 1)]; yaw = Math.atan2(p.x - far.x, p.z - far.z);
    }
    if (foe && foe.alive) {
      const dx = foe.x - p.x, dz = foe.z - p.z, dist = Math.hypot(dx, dz) || 1; w = this.ars.choose(p, dist, foe); const want = WANT[p.w];
      if ((a.swap -= dt) <= 0) { a.swap = 0.5 + this.rnd() * 1.1; a.strafe = this.rnd() < 0.5 ? -1 : 1; jump = this.rnd() < (this.mode.grav ? 0.5 : 0.18); }
      const fwd = dist > want * 1.25 ? 0.8 : dist < want * 0.6 ? -0.7 : 0;
      const side = a.strafe * (w.melee ? 0.3 : 0.75); let sx = (dx / dist) * fwd - (dz / dist) * side, sz = (dz / dist) * fwd + (dx / dist) * side;
      // No tirarse de una terraza ni pegarse a un muro al esquivar
      const next = W.nearest({ x: p.x + sx * 1.3, y: p.y, z: p.z + sz * 1.3 });
      if (a.fixed > 0 || (a.firm && dist > 9 && a.path.length)) { /* llevaba rato clavado: sigue su ruta sin dejar de apuntar */ } else if (next && Math.abs(next.y - p.y) < 0.8 && Math.hypot(next.x - p.x - sx * 1.3, next.z - p.z - sz * 1.3) < 0.9) { wx = sx; wz = sz; } else { a.strafe *= -1; if (!fwd) { wx = wz = 0; } }
      const err = (1.05 - a.skill) * (0.04 + 0.055 * Math.hypot(foe.vx || 0, foe.vz || 0) / 8) + this.ev.sway * 0.09;
      const lead = w.rocket ? 0 : -0.35;
      yaw = Math.atan2(-dx, -dz) + a.ex * err;
      pitch = Math.atan2(foe.y + (w.rocket ? 0.3 : heightOf(foe.fl & 1) + lead - 0.2) - eye.y, dist) + a.ey * err * 0.7;
      if (w.bolt) { const l = this.ars.lead(p, foe, dist); yaw += l[0]; pitch += l[1]; }
    }
    this.ars.think(p, dt, foe && foe.alive ? foe : null);
    const turn = (6 + a.skill * 5) * dt;
    let dy = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw));
    p.yaw += Math.max(-turn, Math.min(turn, dy)); p.pitch += Math.max(-turn, Math.min(turn, pitch - p.pitch));

    // Disparo
    if (foe && foe.alive && a.cool <= 0 && Math.abs(dy) < 0.13 && this.t - a.seen > this.level.react - a.skill * 0.4) this.botFire(p, a, w, eye);

    // Atasco
    a.fixed = Math.max(0, (a.fixed || 0) - dt);
    if ((a.stuck += dt) > 0.7) {
      a.idle = Math.hypot(p.x - a.lx, p.z - a.lz) < 0.35 ? (a.idle || 0) + 1 : 0; if (a.idle > 3) { a.idle = 0; a.fixed = 2.5; a.last = null; a.path = W.path(p, W.goals[Math.floor(this.rnd() * W.goals.length)]).slice(1); a.repath = 3; jump = true; }
      if ((wx || wz) && Math.hypot(p.x - a.lx, p.z - a.lz) < 0.35) { jump = true; a.repath = 0; a.last = null; }
      a.stuck = 0; a.lx = p.x; a.lz = p.z;
    }
    const slow = (foe && !w.melee ? 0.72 : 0.86) * (w.mob || 1);
    if (a.slide > 0) a.slide -= dt; else if (!foe && a.path.length > 9 && this.rnd() < 0.35 * dt) a.slide = 0.7;
    W.move(p, { x: wx * slow, z: wz * slow }, jump, a.slide > 0 && !foe, dt);
    p.fl = (p.sliding ? 1 : 0) | (p.ground ? 2 : 0) | (foe ? 4 : 0);
  }

  botFire(p, a, w, eye) {
    if (w.bolt || w.melee) return this.ars.fire(p, a, w, eye);
    a.cool = w.delay * (w.auto ? 1.25 : 1.5);
    if (--a.ammo <= 0 || (w.auto && this.rnd() < 0.1)) { a.cool += a.ammo <= 0 ? w.reload : 0.35; if (a.ammo <= 0) a.ammo = w.mag; }
    a.ammo = Math.min(a.ammo, w.mag);
    p.inv = 0; // quien dispara pierde el escudo, también los bots
    const aim = dirOf(p.yaw, p.pitch), ends = [], hits = new Map();
    if (w.rocket) {
      a.cool = 2.6;
      this.rockets.push({ id: p.id, x: eye.x, y: eye.y - 0.1, z: eye.z, d: aim, life: 5 });
      this.send(null, { t: 'f', id: p.id, w: p.w, e: [[r3(aim.x), r3(aim.y), r3(aim.z)]] });
      return;
    }
    const cars = new Map();
    for (let i = 0; i < w.pellets; i++) {
      const d = w.pellets > 1 ? pelletDir(aim, w.spread, i, this.rnd) : spreadDir(aim, 0.012, this.rnd), { t, p: who, head, c } = rules.hitScan(this, p, eye, d, 120);
      if (c) cars.set(c, (cars.get(c) || 0) + w.dmg * falloff(w, t) * 0.55 * (this.level.dmg + 0.25));
      ends.push([r2(eye.x + d.x * t), r2(eye.y + d.y * t), r2(eye.z + d.z * t)]);
      if (who) { const h = hits.get(who) || { d: 0, head: false }; h.d += w.dmg * (head ? w.head : 1) * falloff(w, t) * this.level.dmg; h.head ||= head; hits.set(who, h); }
    }
    this.send(null, { t: 'f', id: p.id, w: p.w, e: ends });
    for (const [c, d] of cars) rules.hurtCar(this, c, p, d);
    for (const [q, h] of hits) this.damage(q, p, Math.min(72, h.d), p.w, h.head); // un bot nunca mata de un solo tiro
  }
}

export function knock(at, p, d) {
  const dx = p.x - at.x, dy = p.y + 1 - at.y, dz = p.z - at.z, l = Math.hypot(dx, dy, dz) || 1, f = d * 0.13;
  return [r2(dx / l * f), r2(Math.max(0.35, dy / l) * f), r2(dz / l * f)];
}
export { MAX_ROCKETS };
