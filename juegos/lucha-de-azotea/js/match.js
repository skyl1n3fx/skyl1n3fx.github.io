// La sala: quién está, qué luchador eligió, cuándo empieza y quién gana.
// Corre en el navegador del anfitrión y valida todo lo que llega de los demás. Sin DOM.
import { B, ST, FIGHTERS, STAGES, INPUT_MAX, EMOTES, cleanName } from './data.js';
import { World, playing } from './sim.js';
import { think, newBrain, BOT_NAMES } from './bots.js';

export const MAX = 6, ROUND = 240, PICK = 25, COUNT = 3.2, FINAL = 11, SKILLS = [0.22, 0.58, 0.95, 1.45];
// Quien no toca nada en sala pública: aviso, su lugar pasa a un bot y al final sale de la sala (en pasos)
export const IDLE = { warn: 30 * 60, away: 45 * 60, kick: 150 * 60 };
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

export class Match {
  // send(pid, msg): pid null = a todos
  constructor({ send = () => {}, rnd = Math.random, opts = {}, open = false } = {}) {
    this.send = send; this.rnd = rnd; this.open = open; // open: sala pública, con reloj para elegir
    this.opts = { fill: 4, lives: 3, skill: 1, ...opts };
    this.hum = new Map(); this.nextId = 1; this.host = 0; this.slots = []; this.brains = []; this.world = null; this.events = []; this.onstep = null; this.onkick = () => {};
    this.phase = 'elige'; this.left = open ? PICK : Infinity; this.stage = 0; this.lastStage = -1; this.rank = null; this.alone = 0; this.n = 0;
  }
  humans() { return this.hum.size; }

  join(name, k = 0) {
    if (this.hum.size >= MAX) { const z = [...this.hum.values()].find(h => h.away && !h.direct); if (!z) return null; this.kick(z); } // un ausente cede su lugar
    const h = { id: this.nextId++, name: cleanName(name), k: int(k, 0, FIGHTERS.length - 1) ? k : 0, ready: false, vote: -1, slot: -1, q: [], bits: 0, ack: 0, direct: false, emo: 0, budget: 120, dry: 0, idle: 0, away: false, was: 0 };
    const same = [...this.hum.values()].filter(o => o.name === h.name).length; if (same) h.name = cleanName(h.name.slice(0, 11) + ' ' + (same + 1));
    this.hum.set(h.id, h); if (!this.host) this.host = h.id;
    if (this.phase !== 'elige') this.seat(h);
    this.send(h.id, { t: 'hi', id: h.id }); this.state(); return h.id;
  }
  seat(h) { // entra a media pelea: toma el lugar de un bot vivo, o se suma si hay espacio
    const w = this.world; let best = -1;
    if (this.phase !== 'final') this.slots.forEach((s, i) => { if (!s.pid && w.f[i].st !== ST.DEAD && (best < 0 || w.f[i].lives > w.f[best].lives)) best = i; });
    if (best < 0 && this.phase !== 'final' && this.slots.length < MAX) { best = this.slots.length; const lv = Math.min(...w.alive().map(f => f.lives), this.opts.lives) || 1; this.slots.push({ name: h.name, pid: 0, k: h.k, pal: this.slots.filter(s => s.k === h.k).length }); this.brains.push(null); w.addFighter(h.k, lv); }
    if (best >= 0) { this.slots[best].pid = h.id; this.slots[best].name = h.name; h.slot = best; } else h.slot = -1;
    h.q = []; h.bits = 0;
  }
  leave(id) {
    const h = this.hum.get(id); if (!h) return; this.hum.delete(id);
    if (h.slot >= 0 && this.slots[h.slot]?.pid === id) this.toBot(h.slot);
    if (this.host === id) this.host = this.hum.keys().next().value || 0;
    this.state();
  }
  kick(h) { this.send(h.id, { t: 'kick' }); this.onkick(h.id); this.leave(h.id); }
  active(h) { // dio señales de vida
    h.idle = 0; if (!h.away) return; h.away = false; if (this.phase !== 'elige') this.seat(h); this.state();
  }
  watch() { // solo en sala pública; a quien ya cayó no se le pide que toque nada
    for (const h of [...this.hum.values()]) {
      if (!h.away && (this.phase === 'final' || this.phase === 'pelea' && (h.slot < 0 || this.world.f[h.slot].st === ST.DEAD))) continue;
      h.idle++; if (h.idle === IDLE.warn) this.send(h.id, { t: 'afk', left: Math.round((IDLE.away - IDLE.warn) / 60) });
      else if (h.idle === IDLE.away) { h.away = true; h.ready = false; if (h.slot >= 0) { this.toBot(h.slot); h.slot = -1; } this.state(); }
      else if (h.idle >= IDLE.kick && !h.direct) this.kick(h);
    }
  }
  here() { return [...this.hum.values()].filter(h => !h.away); }
  toBot(i) { const s = this.slots[i]; s.pid = 0; s.name = this.botName(); this.brains[i] = newBrain(SKILLS[this.opts.skill], this.rnd); }
  botName() { const used = new Set(this.slots.map(s => s.name)), free = BOT_NAMES.filter(n => !used.has(n)); return free[Math.floor(this.rnd() * free.length)] || 'Suplente'; }

  // Mensajes de los jugadores
  recv(id, m) {
    const h = this.hum.get(id); if (!h || !m || typeof m !== 'object') return;
    if (['pick', 'vote', 'ready', 'opt', 'emo'].includes(m.t)) this.active(h);
    if (m.t === 'in') {
      if (!int(m.s, 0, 1e9) || !Array.isArray(m.b) || m.b.length > 10) return;
      for (let i = 0; i < m.b.length; i++) { const s = m.s + i; if (!int(m.b[i], 0, INPUT_MAX) || s <= h.ack || (h.q.length && s <= h.q[h.q.length - 1][0]) || h.budget < 1) continue; h.budget--; h.q.push([s, m.b[i]]); if (m.b[i] !== h.was) { h.was = m.b[i]; this.active(h); } }
      while (h.q.length > 14) this.merge(h);
    } else if (m.t === 'pick') { if (int(m.k, 0, FIGHTERS.length - 1) && h.k !== m.k && this.pay(h)) { h.k = m.k; this.state(); } }
    else if (m.t === 'vote') { if (int(m.s, -1, STAGES.length - 1) && this.pay(h)) { h.vote = m.s; this.state(); } }
    else if (m.t === 'ready') { if ((this.phase === 'elige' || this.phase === 'final') && this.pay(h)) { h.ready = m.v !== false; if (h.ready && this.phase === 'elige' && this.left > 20 && this.hum.size > 1) this.left = 20; this.state(); } }
    else if (m.t === 'opt') { if (id === this.host && !this.open && (this.phase === 'elige' || this.phase === 'final') && this.pay(h)) { if (int(m.fill, 2, MAX)) this.opts.fill = m.fill; if (int(m.lives, 1, 5)) this.opts.lives = m.lives; if (int(m.skill, 0, SKILLS.length - 1)) this.opts.skill = m.skill; this.state(); } }
    else if (m.t === 'emo') { if (int(m.i, 0, EMOTES.length - 1) && h.slot >= 0 && this.n - h.emo > 70) { h.emo = this.n; this.send(null, { t: 'emo', slot: h.slot, i: m.i }); } }
  }
  pay(h) { if (h.budget < 4) return false; h.budget -= 4; return true; }
  merge(h) { const [, a] = h.q.shift(); if (h.q[0]) h.q[0][1] |= a & (B.J | B.H | B.G | B.E | B.S); }
  direct(id, bits) { const h = this.hum.get(id); if (h) { h.direct = true; h.bits = bits & INPUT_MAX; if (h.bits !== h.was) { h.was = h.bits; this.active(h); } } }

  line() { // cartel de la siguiente pelea: personas y los bots que falten
    return this.here().map(h => ({ name: h.name, pid: h.id, k: h.k }));
  }
  state(to = null) {
    this.send(to, { t: 'st', ph: this.phase, left: this.left === Infinity ? -1 : Math.ceil(this.left * 10) / 10, stage: this.stage, slots: this.slots, hum: [...this.hum.values()].map(h => ({ id: h.id, name: h.name, k: h.k, ready: h.ready, vote: h.vote, slot: h.slot, away: h.away })), opts: this.opts, host: this.host, rank: this.rank });
  }

  begin() {
    const votes = this.here().map(h => h.vote).filter(v => v >= 0), pool = votes.length ? votes : STAGES.map((_, i) => i).filter(i => i !== this.lastStage);
    this.stage = this.lastStage = pool[Math.floor(this.rnd() * pool.length)];
    this.slots = this.line(); const bag = [];
    while (this.slots.length < Math.max(2, this.opts.fill) && this.slots.length < MAX) {
      if (!bag.length) { const used = new Set(this.slots.map(s => s.k)); bag.push(...FIGHTERS.map((_, i) => i).filter(i => !used.has(i))); if (!bag.length) bag.push(0, 1, 2, 3); }
      this.slots.push({ name: this.botName(), pid: 0, k: bag.splice(Math.floor(this.rnd() * bag.length), 1)[0] });
    }
    this.slots.forEach((s, i) => { s.pal = this.slots.slice(0, i).filter(o => o.k === s.k).length; });
    for (const h of this.hum.values()) { h.slot = this.slots.findIndex(s => s.pid === h.id); h.q = []; h.bits = 0; h.ready = false; }
    this.world = new World({ stage: this.stage, fighters: this.slots.map(s => s.k), lives: this.opts.lives, seed: Math.floor(this.rnd() * 4e9) });
    this.brains = this.slots.map(() => newBrain(SKILLS[this.opts.skill], this.rnd));
    this.phase = 'cuenta'; this.left = COUNT; this.rank = null; this.alone = 0; this.events = []; this.state();
  }
  finish() {
    const w = this.world, o = this.slots.map((s, i) => ({ i, f: w.f[i] })).sort((a, b) => (b.f.lives - a.f.lives) || (b.f.outAt - a.f.outAt) || (a.f.pct - b.f.pct) || (b.f.kos - a.f.kos));
    this.rank = o.map(({ i, f }) => ({ i, name: this.slots[i].name, k: this.slots[i].k, pal: this.slots[i].pal, pid: this.slots[i].pid, kos: f.kos, falls: f.falls, dealt: Math.round(f.dealt) }));
    this.phase = 'final'; this.left = FINAL; for (const h of this.hum.values()) h.ready = false; this.state();
  }

  // Un paso de 1/60 s
  step() {
    this.n++; const dt = 1 / 60;
    for (const h of this.hum.values()) h.budget = Math.min(140, h.budget + 1.5);
    if (this.open) this.watch();
    const here = this.here(); if (this.phase !== 'elige' || here.length || !this.open) this.left -= dt; else this.left = PICK; // sin nadie atento, la función espera
    if (this.phase === 'elige') { if (here.length && (this.left <= 0 || here.every(h => h.ready))) this.begin(); return; }
    const w = this.world, go = this.phase === 'pelea' || this.phase === 'final', inp = new Array(this.slots.length).fill(0);
    for (const h of this.hum.values()) {
      if (!h.direct) { if (h.q.length > 6) this.merge(h); const q = h.q.shift(); if (q) { h.ack = q[0]; h.bits = q[1]; h.dry = 0; } else if (++h.dry > 20) h.bits = 0; } // sin noticias suyas, suelta los botones
      if (h.slot >= 0 && (this.phase === 'pelea' || go && !w.f[h.slot].gr)) inp[h.slot] = h.bits;
    }
    if (go) this.slots.forEach((s, i) => { if (!s.pid && (this.phase === 'pelea' || playing(w.f[i]) && !w.f[i].gr)) inp[i] = think(w, w.f[i], this.brains[i] ||= newBrain(SKILLS[this.opts.skill], this.rnd)); });
    w.step(inp);
    if (this.onstep) this.onstep(w.events); this.events.push(...w.events); w.events = [];
    if (this.phase === 'cuenta' && this.left <= 0) { this.phase = 'pelea'; this.left = ROUND; this.state(); }
    else if (this.phase === 'pelea') {
      const people = [...this.hum.values()].filter(h => h.slot >= 0); this.alone = people.length && people.every(h => w.f[h.slot].st === ST.DEAD) ? this.alone + dt : 0;
      if (w.alive().length < 2 || this.left <= 0 || this.alone > 6) this.finish();
    } else if (this.phase === 'final' && here.length && here.every(h => h.ready)) { this.begin(); return; } // revancha: todos quieren otra
    else if (this.phase === 'final' && this.left <= 0) { this.phase = 'elige'; this.left = this.open ? PICK : Infinity; for (const h of this.hum.values()) h.ready = false; this.state(); }
    if (this.n % 2 === 0) { const a = {}; for (const h of this.hum.values()) if (!h.direct) a[h.id] = h.ack; this.send(null, { t: 'w', ...w.snap(), e: this.events, l: Math.ceil(this.left), a }); this.events = []; }
  }
}
