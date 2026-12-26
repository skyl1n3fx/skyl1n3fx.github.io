// La sala: quién ocupa cada puesto, qué ronda toca y qué se cuenta a cada navegador. Sin DOM.
import { Journey, SIZE } from './journey.js';
import { brain, think } from './bots.js';
import { ROUND, WAGONS, rng } from './train.js';
import { pack, FIELDS } from './sim.js';
import { BOTS, EMOTES, cleanName } from './data.js';
export { cleanName };
export const READY = 200, SHOW = 17;
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, r1 = v => Math.round(v * 10) / 10;

export class Match {
  constructor({ send = () => {}, seed, keep, idle } = {}) {
    this.send = send; this.nextId = 1; this.no = 0; this.idle = !!idle; this.slots = []; this.paused = false; this.seen = []; this.rand = rng(seed ?? Math.floor(Math.random() * 4e9));
    const names = BOTS.map(n => [this.rand(), n]).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < SIZE; i++) this.slots.push({ id: this.nextId++, name: names[i][1], c: i, bot: true, q: [], ack: 0, due: 0, dry: 0, vote: false, was: 0 });
    if (keep) { keep.ro.forEach((o, i) => Object.assign(this.slots[i], { name: o.name, c: o.c, was: o.id })); this.nextId = Math.max(this.nextId, ...keep.ro.map(o => o.id)) + 1; for (const s of this.slots) if (keep.ro.some(o => o.id === s.id)) s.id = this.nextId++; }
    this.fresh(seed ?? Math.floor(this.rand() * 4e9), keep);
  }
  cover() { const J = this.J, w = J.w; w.det.fill(1, 0, WAGONS - 6); w.tailAt = ROUND * 2; w.at(80 * 60); J.nextBad = w.tick + 200; w.players.forEach((p, i) => { const W = J.train.wagons[WAGONS - (i % 4)]; p.x = W.x + (W.water ? 40 : W.w * (0.25 + i * 0.09)); p.y = w.floor(p.x, -400) ?? 0; }); }
  humans() { return this.slots.filter(s => !s.bot).length; }
  fresh(seed, keep) {
    this.no++; this.ph = 'viaje'; this.left = SHOW; this.J = new Journey(seed >>> 0, keep); if (!keep) this.idle ? this.cover() : this.J.w.at(-READY); this.sent = this.J.w.tick; this.out = []; this.rank = [];
    for (const s of this.slots) { s.brain = brain(rng(Math.floor(this.rand() * 4e9))); s.q.length = 0; s.due = 0; s.vote = false; } this.J.ev.length = 0;
  }
  restart(seed) { this.fresh(seed ?? Math.floor(this.rand() * 4e9)); this.send(null, this.state()); }
  roster() { return this.slots.map(s => ({ id: s.id, name: s.name, c: s.c, bot: s.bot ? 1 : 0 })); }
  state() { const J = this.J; return { t: 'st', no: this.no, ph: this.ph, seed: J.train.seed, k: J.w.tick, left: r1(this.left), ro: this.roster(), det: J.w.det.slice(), q: J.w.tailAt, crew: J.crew, loot: J.loot.map(l => [l.id, l.k, l.a, r1(l.x), r1(l.y), r1(l.vx), r1(l.vy), l.fl]), rank: this.rank, p: J.w.players.map(pack) }; }
  hello(id) { return { ...this.state(), t: 'hi', yo: id }; }

  // Devuelve el identificador, o null si los seis puestos ya son de personas
  join(name, c, was) {
    let s = was ? this.slots.find(o => o.bot && o.was === was) : null; if (!s) { const free = this.slots.filter(o => o.bot); if (!free.length) return null; s = free.find(o => o.c === c) || free.find(o => !o.was) || free[0]; }
    s.id = this.nextId++; s.bot = false; s.was = 0; s.name = cleanName(name); s.q.length = 0; s.ack = 0; s.due = 0; s.dry = 0; s.vote = false;
    if (int(c, 0, 5) && s.c !== c) { const o = this.slots.find(x => x.c === c); if (o.bot) { o.c = s.c; s.c = c; } }
    this.send(s.id, this.hello(s.id)); this.send(null, { t: 'ro', ro: this.roster() }); return s.id;
  }
  leave(id) { const s = this.slots.find(o => o.id === id && !o.bot); if (!s) return; const used = this.slots.map(o => o.name); s.bot = true; s.was = 0; s.id = this.nextId++; s.name = BOTS.find(n => !used.includes(n)) || 'Chispas'; s.q.length = 0; s.vote = false; this.send(null, { t: 'ro', ro: this.roster() }); this.votes(); }

  recv(id, m) {
    const s = this.slots.find(o => o.id === id && !o.bot); if (!s || !m || typeof m !== 'object') return;
    if (m.t === 'in') {
      if (!int(m.s, 1, 1e9) || !Array.isArray(m.b) || m.b.length > 16 || !m.b.every(b => int(b, 0, 4095))) return;
      m.b.forEach((b, i) => { const n = m.s + i, last = s.q.length ? s.q[s.q.length - 1][0] : s.ack; if (n > last && s.q.length < 60) s.q.push([n, b]); });
    } else if (m.t === 'e') { const now = this.J.w.tick; if (int(m.i, 0, EMOTES.length - 1) && !(s.quiet > now && s.quiet < now + 100)) { s.quiet = now + 60; this.send(null, { t: 'e', s: this.slots.indexOf(s), i: m.i }); } }
    else if (m.t === 'r' && this.ph === 'llega') { s.vote = true; this.votes(); }
  }
  votes() { if (this.ph !== 'llega') return; const h = this.slots.filter(s => !s.bot), n = h.filter(s => s.vote).length; if (h.length && n === h.length) return this.restart(); if (n) this.send(null, { t: 'r', n, of: h.length }); }

  // Lo que cada puesto juega en este instante. Una persona nunca avanza más pasos que el reloj de la sala.
  moves(i) {
    const s = this.slots[i], p = this.J.w.players[i]; if (this.J.w.tick < 0) { if (s.q.length) { s.ack = s.q[s.q.length - 1][0]; s.q.length = 0; } return [0]; }
    if (s.bot) { if (this.J.w.tick % 30 === i) { const h = this.slots.map((o, k) => (o.bot ? -1 : k)).filter(k => k >= 0), q = h.length && i % 3 !== 2 ? this.J.w.over(this.J.w.players[h[i % h.length]].x) : -1; s.brain.near = q >= 0 ? q : null; } return [think(this.J, p, s.brain)]; } // casi todos los bots buscan la compañía de una persona
    s.due = Math.min(30, s.due + 1); const out = []; let n = s.q.length > 9 ? 3 : s.q.length > 5 ? 2 : 1; while (n-- && s.q.length && s.due >= 1) { const [k, b] = s.q.shift(); s.ack = k; s.due--; out.push(b); }
    if (out.length) s.dry = 0; else if (++s.dry > 15) { s.due = 0; out.push(0); } return out;
  }
  tick(dt) {
    if (this.paused) return; this.acc = (this.acc || 0) + dt * 60;
    while (this.acc >= 0.999) { this.acc -= 1; this.beat(); }
  }
  beat() {
    if (this.ph === 'llega') { this.left -= 1 / 60; if (this.left <= 0) this.restart(); else if (Math.round(this.left * 60) % 60 === 0) this.send(null, { t: 'ti', left: r1(this.left) }); return; }
    const J = this.J; J.ev.length = 0; J.tick(i => this.moves(i)); const e = J.ev.map(x => x.slice()); this.out.push(...e); const k = J.w.tick, snap = ev => ({ t: 'w', k, p: J.w.players.map(pack), b: J.bad.map(b => [b.id, b.k, r1(b.x), r1(b.y), b.f, b.st, b.n]), a: this.slots.map(s => s.ack), q: J.w.tailAt, d: J.w.det.slice(), e: ev });
    this.send('aqui', snap(e)); if (k % 3 === 0) { this.send('lejos', snap(this.out)); this.out = []; }
    if (k >= ROUND && this.idle) return this.restart(); if (k >= ROUND) { this.ph = 'llega'; this.left = SHOW; this.rank = J.rank(); this.send(null, this.state()); }
  }
}
export { FIELDS };
