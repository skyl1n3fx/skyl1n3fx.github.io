// Árbitro de la partida. Corre en el navegador del anfitrión: pintura, lazos, salpicones, objetos y rondas.
import { dot, norm, angle, tangent, advance, randomDir } from './sphere.js';
import { sphere, worldOf, after } from './worlds.js';
import { newBrain, think, BOT_NAMES } from './bots.js';

export const ROUND = 120, READY = 5, END = 15, MAX_HUMANS = 8, SLOTS = 8;
export const SPEED = 0.56, TURN = 3.5, DASH_T = 0.32, DASH_X = 3.3, DASH_CD = 3;
export const CAP_MAX = 160, SPLAT_MIN = 12, SPLAT_T = 2.2, BRUSH = 0.056, WIDE = 0.125;
export const ITEMS = ['brocha', 'turbo', 'bomba', 'escudo'], EMOTES = ['\\(^o^)/', '(>_<)', '(¬_¬)', '(^_~)b'];
export const KIND = { trail: 0, loop: 1, blast: 2, fade: 3 };
export const FL = { dash: 1, splat: 2, shield: 4, wide: 8, turbo: 16, inv: 32 };
const HIT = Math.cos(0.135), GRAB = Math.cos(0.12), MAX_ITEMS = 6;
const r4 = v => Math.round(v * 1e4) / 1e4, r2 = v => Math.round(v * 100) / 100, vec = a => a.map(r4);
const isVec = a => Array.isArray(a) && a.length === 3 && a.every(v => typeof v === 'number' && Math.abs(v) <= 1.01) && Math.abs(Math.hypot(...a) - 1) < 0.02;
export const cleanName = n => (String(typeof n === 'string' ? n : '').slice(0, 200).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Gota');
export { sphere };

// Velocidad en radianes por segundo; la usan igual el jugador local, los bots y la comprobación del anfitrión
export function speedOf({ dash, turbo, brake, ground }) {
  if (dash) return SPEED * DASH_X;
  return SPEED * (turbo ? 1.5 : 1) * (brake ? 0.5 : 1) * (ground === 1 ? 1.12 : ground === -1 ? 0.88 : 1);
}

export class Match {
  // send(id, msg): id null = a todos. seed: { map, left, world } para continuar una partida tras un relevo
  constructor({ send = () => {}, size = 6, rnd = Math.random, seed = null, world = 0 } = {}) {
    this.send = send; this.size = size; this.rnd = rnd; this.paused = false;
    this.world = worldOf(seed?.world ?? world); this.players = new Map(); this.nextId = 1; this.t = 0; this.snapAt = 0; this.batch = [];
    this.owner = new Uint8Array(sphere.n); this.count = new Array(SLOTS + 1).fill(0); this.count[0] = this.world.total;
    this.mark = new Int32Array(sphere.n); this.stamp = 0;
    this.items = []; this.itemId = 1; this.itemAt = 2;
    this.phase = 'ready'; this.left = READY;
    const old = seed && typeof seed.map === 'string' && seed.map.length === sphere.n;
    // En un relevo, un bot guarda cada territorio hasta que vuelva su dueño, aunque sean más que las plazas habituales
    if (old) for (let i = 0; i < sphere.n; i++) { const o = +seed.map[i] || 0; if (o <= SLOTS && !this.world.hole[i]) this.own(i, o); }
    if (old) for (let c = 0; c < SLOTS; c++) if (this.count[c + 1]) this.add(this.botName(), true, c);
    this.fill();
    if (old) {
      this.phase = 'play'; this.left = Math.max(5, Math.min(ROUND, +seed.left || 0));
    }
  }

  humans() { return [...this.players.values()].filter(p => !p.bot).length; }
  own(i, o) { const w = this.world.w[i]; this.count[this.owner[i]] -= w; this.owner[i] = o; this.count[o] += w; } // count suma lo que vale cada loseta
  ground(p) { if (this.world.hole[p.tile]) return 1; const g = this.owner[p.tile]; return g === p.c + 1 ? 1 : g ? -1 : 0; } // por el aire se vuela
  slotFree(c) { return ![...this.players.values()].some(p => p.c === c); }

  add(name, bot, c, from) {
    const p = { id: this.nextId++, name: cleanName(name), bot, c, p: [0, 1, 0], f: [1, 0, 0], tile: 0, life: 0, dash: 0, cd: 0, splat: 0, inv: 0, shield: 0, wide: 0, turbo: 0, bud: 0.3, tok: 60, emo: 0, hits: 0, falls: 0, best: 0, big: 0, tpAt: 0, brake: 0, again: false };
    if (bot) p.ai = newBrain(this.rnd);
    if (from) Object.assign(p, { p: from.p, f: from.f, tile: from.tile, hits: from.hits, best: from.best, inv: 1.5 }); else this.place(p);
    this.players.set(p.id, p); return p;
  }

  place(p) {
    let best = null, bs = -9;
    for (let i = 0; i < 24; i++) { const d = randomDir(this.rnd); if (this.world.hole[sphere.nearest(d)]) continue; let near = 9; for (const q of this.players.values()) if (q !== p) near = Math.min(near, angle(q.p, d)); if (near > bs) { bs = near; best = d; } }
    p.p = best || sphere.dirs[this.world.hole.indexOf(0)]; best = p.p; p.f = tangent(best, randomDir(this.rnd)); p.tile = sphere.nearest(best); p.life++;
    Object.assign(p, { dash: 0, cd: 0, splat: 0, shield: 0, wide: 0, turbo: 0, inv: 2, bud: 0.3 });
  }

  // Quien entra ocupa el sitio de un bot y hereda su territorio
  join(name, pref) {
    if (this.humans() >= MAX_HUMANS) return null;
    if (!Number.isInteger(pref) || pref < 0 || pref >= SLOTS) pref = -1;
    const bots = [...this.players.values()].filter(p => p.bot).sort((a, b) => this.count[b.c + 1] - this.count[a.c + 1]);
    const old = bots.find(b => b.c === pref) || (this.players.size >= this.size ? bots[0] : null);
    let c = old ? old.c : [...Array(SLOTS).keys()].find(i => this.slotFree(i));
    if (old) this.players.delete(old.id);
    if (pref >= 0 && pref !== c && this.slotFree(pref)) { this.recolor(c + 1, pref + 1); c = pref; }
    const p = this.add(name, false, c, old);
    this.flush(); this.send(p.id, this.hello(p));
    this.send(null, { t: 'roster', r: this.roster() });
    return p.id;
  }

  leave(id) {
    const p = this.players.get(id); if (!p) return;
    this.players.delete(id);
    if (this.players.size < this.size) this.add(this.botName(), true, p.c, p); else this.recolor(p.c + 1, 0);
    this.send(null, { t: 'roster', r: this.roster() }); if (this.phase === 'end') this.votes();
  }

  recolor(a, b) { const l = []; for (let i = 0; i < sphere.n; i++) if (this.owner[i] === a) { this.own(i, b); l.push(i); } if (l.length) this.batch.push([b, KIND.fade, l[0], l]); }
  botName() { const used = new Set([...this.players.values()].map(p => p.name)), free = BOT_NAMES.filter(n => !used.has(n)); return free[Math.floor(this.rnd() * free.length)] || 'Manchita'; }
  fill() { while (this.players.size < this.size) this.add(this.botName(), true, [...Array(SLOTS).keys()].find(i => this.slotFree(i))); }

  roster() { return [...this.players.values()].map(p => ({ id: p.id, name: p.name, bot: p.bot ? 1 : 0, c: p.c, hits: p.hits, best: p.best })); }
  where(p) { return [p.id, ...vec(p.p), ...vec(p.f), p.life]; }
  itemList() { return this.items.map(i => [i.id, i.type, i.tile]); }
  hello(p) { return { t: 'hi', id: p ? p.id : 0, world: this.world.id, phase: this.phase, left: r2(this.left), map: String.fromCharCode(...Array.from(this.owner, o => 48 + o)), r: this.roster(), spawn: [...this.players.values()].map(q => this.where(q)), items: this.itemList() }; }

  // Cada ronda viaja al planeta siguiente; la primera de una sala se queda donde está
  restart(next = true) {
    if (next) this.world = after(this.world);
    this.flush(); this.phase = 'ready'; this.left = READY; this.owner.fill(0); this.count.fill(0); this.count[0] = this.world.total; this.items = []; this.itemAt = this.t + READY + 1; this.batch = [];
    for (const p of [...this.players.values()].reverse()) if (p.bot && this.players.size > this.size) this.players.delete(p.id); // bots de más tras un relevo
    for (const p of this.players.values()) { p.again = false; this.place(p); p.hits = p.falls = p.best = 0; if (p.ai) p.ai = newBrain(this.rnd); }
    this.send(null, { t: 'phase', phase: 'ready', world: this.world.id, left: READY, r: this.roster(), spawn: [...this.players.values()].map(q => this.where(q)) });
    this.send(null, { t: 'items', i: [] });
  }

  // Todo lo que llega de fuera se valida: tipos, rangos y frecuencia.
  recv(id, m) {
    const p = this.players.get(id);
    if (!p || p.bot || !m || typeof m !== 'object') return;
    if (p.tok < 1) return; p.tok--;
    if (m.t === 's') {
      if (this.phase === 'end' || p.splat > 0 || m.l !== p.life || !isVec(m.p) || !isVec(m.f)) return;
      const q = norm(m.p), d = angle(p.p, q);
      if (d > p.bud + 0.004 || (this.phase === 'ready' && d > 0.004)) {
        if (this.t > p.tpAt) { p.tpAt = this.t + 0.4; p.life++; this.send(id, { t: 'tp', w: this.where(p) }); }
        return;
      }
      p.bud -= d; p.brake = m.b ? 1 : 0; p.f = tangent(q, m.f);
      if (this.phase === 'play') this.travel(p, q); else { p.p = q; }
    } else if (m.t === 'd') this.dash(p);
    else if (m.t === 'e' && Number.isInteger(m.i) && EMOTES[m.i]) this.emote(p, m.i);
    else if (m.t === 'r' && this.phase === 'end' && !p.again) { p.again = true; this.votes(); }
  }

  // Otra ronda ya: arranca en cuanto la piden todas las personas
  votes() { const h = [...this.players.values()].filter(p => !p.bot), n = h.filter(p => p.again).length; if (n && n === h.length) this.left = Math.min(this.left, 0.3); else this.send(null, { t: 'r', n, of: h.length }); }

  emote(p, i) { if (this.t < p.emo) return; p.emo = this.t + 1.2; this.send(null, { t: 'e', id: p.id, i }); }

  dash(p) {
    if (this.phase !== 'play' || p.splat > 0 || p.cd > 0.25) return false; // un cuarto de segundo de margen para el retardo
    p.dash = DASH_T; p.cd = DASH_CD; p.bud = Math.min(1.1, p.bud + SPEED * DASH_X * DASH_T * 1.2); this.send(null, { t: 'dash', id: p.id }); return true;
  }

  travel(p, to) { // pinta el recorrido entero aunque los mensajes lleguen espaciados
    const from = p.p, a = angle(from, to), n = Math.max(1, Math.ceil(a / 0.035)), r = p.wide > 0 ? WIDE : BRUSH, tiles = new Set();
    for (let i = 1; i <= n; i++) { const k = i / n, q = norm([0, 1, 2].map(j => from[j] + (to[j] - from[j]) * k)); p.tile = sphere.nearest(q, p.tile); for (const t of sphere.within(q, r, p.tile)) tiles.add(t); }
    p.p = to; this.paint(p, tiles, KIND.trail);
  }

  paint(p, tiles, kind) {
    const me = p.c + 1, fresh = [];
    for (const t of tiles) if (this.owner[t] !== me && !this.world.hole[t]) { this.own(t, me); fresh.push(t); }
    if (fresh.length) { this.batch.push([me, kind, p.tile, fresh]); this.enclose(p, fresh); }
  }

  blast(p, at, r) { const old = p.tile, t = sphere.nearest(at, old); p.tile = t; this.paint(p, sphere.within(at, r, t), KIND.blast); p.tile = old; }

  // Busca, desde las losetas recién pintadas, zonas ajenas que hayan quedado encerradas
  enclose(p, fresh) {
    const me = p.c + 1, own = this.owner, hole = this.world.hole, s = ++this.stamp, big = [];
    for (const f of fresh) for (const n of sphere.adj[f]) {
      if (own[n] === me || hole[n] || this.mark[n] === s) continue;
      const zone = [n]; this.mark[n] = s; let open = false;
      for (let i = 0; i < zone.length && !open; i++) for (const k of sphere.adj[zone[i]]) {
        if (own[k] === me || hole[k]) continue; // el borde de un cráter también cierra
        if (this.mark[k] === s) { if (big.length && !zone.includes(k)) { open = true; break; } continue; }
        this.mark[k] = s; zone.push(k); if (zone.length > CAP_MAX) { open = true; big.push(n); break; }
      }
      if (open) continue;
      for (const t of zone) this.own(t, me);
      this.batch.push([me, KIND.loop, f, zone]);
      let worth = 0; for (const t of zone) worth += this.world.w[t]; p.best = Math.max(p.best, worth); if (p.ai) p.ai.closed = zone.length;
      if (zone.length >= SPLAT_MIN) { const set = new Set(zone); for (const v of this.players.values()) if (v !== p && set.has(v.tile)) this.splat(v, p, 'lazo'); }
    }
    if (big.length > 1 && !p.bot && this.t > p.big && this.apart(me, big[0], big[1])) { p.big = this.t + 4; this.send(p.id, { t: 'big' }); }
  }
  apart(me, a, b) { const seen = new Set([a]); for (const t of seen) for (const n of sphere.adj[t]) if (this.owner[n] !== me && !this.world.hole[n]) { if (n === b) return false; seen.add(n); } return true; }

  splat(v, by, how) {
    if (v.splat > 0 || v.inv > 0) return;
    if (v.shield > 0) { v.shield = 0; v.inv = 1.2; this.send(null, { t: 'block', v: v.id, by: by.id }); return; }
    v.splat = SPLAT_T; v.dash = 0; v.falls++; if (by !== v) by.hits++;
    this.send(null, { t: 'splat', v: v.id, by: by.id, how });
    this.blast(by, v.p, how === 'lazo' ? 0.1 : 0.19);
    if (by.ai && this.rnd() < 0.35) this.emote(by, this.rnd() < 0.5 ? 0 : 3); if (v.ai && this.rnd() < 0.3) this.emote(v, 1);
  }

  tick(dt) {
    if (this.paused) return;
    dt = Math.min(dt, 0.1); this.t += dt; this.left -= dt;
    if (this.left <= 0) {
      if (this.phase === 'ready') { this.phase = 'play'; this.left = ROUND; this.send(null, { t: 'phase', phase: 'play', left: ROUND }); }
      else if (this.phase === 'play') { this.flush(); this.phase = 'end'; this.left = END; this.send(null, { t: 'phase', phase: 'end', left: END, r: this.roster() }); }
      else this.restart();
    }
    for (const p of this.players.values()) p.tok = Math.min(60, p.tok + 90 * dt);
    if (this.phase === 'play') this.play(dt);
    if (this.t >= this.snapAt) {
      this.snapAt = Math.max(this.t, this.snapAt + 1 / 25); this.flush();
      this.send(null, { t: 'w', at: Math.round(this.t * 1000) / 1000, left: r2(this.left), p: [...this.players.values()].map(p => [p.id, ...vec(p.p), ...vec(p.f), (p.dash > 0 ? 1 : 0) | (p.splat > 0 ? 2 : 0) | (p.shield > 0 ? 4 : 0) | (p.wide > 0 ? 8 : 0) | (p.turbo > 0 ? 16 : 0) | (p.inv > 0 ? 32 : 0)]) });
    }
  }
  flush() { if (this.batch.length) { const b = this.batch; this.batch = []; this.send(null, { t: 'b', b }); } }

  play(dt) {
    const all = [...this.players.values()];
    for (const p of all) {
      for (const k of ['cd', 'inv', 'shield', 'wide', 'turbo']) if (p[k] > 0) p[k] = Math.max(0, p[k] - dt);
      p.bud = Math.min(p.dash > 0 ? 1.1 : 0.55, p.bud + SPEED * 1.12 * (p.turbo > 0 ? 1.5 : 1) * 1.15 * dt);
      if (p.splat > 0) { if ((p.splat -= dt) <= 0) { p.splat = 0; p.inv = 1.8; p.bud = 0.3; this.send(null, { t: 'up', id: p.id }); } continue; }
      if (p.ai) {
        const c = think(this, p, dt), o = { p: p.p, f: p.f };
        if (c.dash) this.dash(p);
        advance(o, Math.max(-1, Math.min(1, c.turn)) * TURN * (p.dash > 0 ? 0.35 : 1) * dt, speedOf({ dash: p.dash > 0, turbo: p.turbo > 0, ground: this.ground(p) }) * (p.dash > 0 ? 1 : p.ai.pace) * dt);
        p.f = o.f; this.travel(p, o.p);
      }
      if (p.dash > 0) {
        for (const v of all) if (v !== p && !v.splat && dot(v.p, p.p) > HIT) {
          if (v.dash > 0 && v.inv <= 0 && p.inv <= 0) { this.splat(p, v, 'choque'); this.splat(v, p, 'choque'); break; }
          this.splat(v, p, 'embestida');
        }
        if (p.dash > 0 && (p.dash -= dt) <= 0) { p.dash = 0; this.blast(p, p.p, 0.14); }
      }
    }
    // Potenciadores
    for (const it of [...this.items]) for (const p of all) if (!p.splat && dot(sphere.dirs[it.tile], p.p) > GRAB) { this.items.splice(this.items.indexOf(it), 1); this.grab(p, it); break; }
    if (this.t > this.itemAt) {
      this.itemAt = this.t + 2.5 + this.rnd() * 2.5;
      if (this.items.length < MAX_ITEMS) {
        for (let k = 0; k < 12; k++) { const t = Math.floor(this.rnd() * sphere.n), d = sphere.dirs[t]; if (this.world.hole[t] || all.some(p => angle(p.p, d) < 0.35) || this.items.some(i => angle(sphere.dirs[i.tile], d) < 0.5)) continue; this.items.push({ id: this.itemId++, type: Math.floor(this.rnd() * 4), tile: t }); this.send(null, { t: 'items', i: this.itemList() }); break; }
      }
    }
  }

  grab(p, it) {
    this.send(null, { t: 'got', id: p.id, type: it.type, tile: it.tile }); this.send(null, { t: 'items', i: this.itemList() });
    if (it.type === 0) p.wide = 8; else if (it.type === 1) p.turbo = 6; else if (it.type === 3) p.shield = 14;
    else { const at = sphere.dirs[it.tile]; this.blast(p, at, 0.32); for (const v of this.players.values()) if (v !== p && angle(v.p, at) < 0.32) this.splat(v, p, 'bomba'); }
  }
}
