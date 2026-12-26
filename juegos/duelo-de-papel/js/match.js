// Una mesa entera: sala, mazos y elección de cartas, rondas y final. Sin DOM ni red: recibe send(id|null, mensaje) y tick(dt).
// Guarda en secreto las jugadas y manos: a cada asiento solo se le manda view(asiento).
import { CARDS, IX, deckOf } from './cards.js';
import { SIDES, GOAL, EXTRA, HAND, INK, INKMAX, LASTROUND, BEHIND, lampsFor, rng, copyBoard, cleanPlan, clash, showTime } from './rules.js';
import { think } from './bots.js';
export const PLAN = 12, DRAFT = 40, PICKS = 3, COLORS = 4, EMOS = ['(^_^)/', '(¬‿¬)', '(°o°)', '(>_<)', '(－_－)', 'ヽ(•‿•)ノ'];
const BOTS = ['Doña Arruga', 'Señor Pliegue', 'Tijeritas', 'Papelucho', 'Dobladillo', 'Cartulina', 'Origomo', 'Serpentina'];
export const cleanName = n => (typeof n === 'string' ? n.slice(0, 200) : '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, '').trim().slice(0, 14) || 'Papel';
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

export class Match {
  constructor({ size = 2, seed = Math.floor(Math.random() * 1e9), send = () => {}, lobby = false, level = 1, fast = false } = {}) {
    Object.assign(this, { size: Math.min(4, Math.max(2, size)), rnd: rng(seed), send, level, fast, nextId: 1, seats: [], phase: lobby ? 'lobby' : 'wait', left: 0, no: 0, B: null, clock: 0 });
    if (!lobby) this.fill();
  }
  // --- Asientos ---
  addSeat(o) { const s = { id: this.nextId++, name: 'Papel', c: 0, deck: 0, bot: false, ready: false, plan: null, picks: [], offers: [], again: false, lag: 0, ...o }; const used = new Set(this.seats.map(q => q.c)); if (used.has(s.c)) s.c = [0, 1, 2, 3].find(c => !used.has(c)) ?? 0; this.seats.push(s); return s; }
  fill() { while (this.seats.length < this.size) { const used = new Set(this.seats.map(s => s.name)), names = BOTS.filter(n => !used.has(n)); this.addSeat({ bot: true, name: names[Math.floor(this.rnd() * names.length)], deck: Math.floor(this.rnd() * 3), c: Math.floor(this.rnd() * 4) }); } }
  seat(id) { return this.seats.find(s => s.id === id); }
  humans() { return this.seats.filter(s => !s.bot).length; }
  join(name, c, deck, was) {
    name = cleanName(name); c = int(c, 0, 3) ? c : 0; deck = int(deck, 0, 2) ? deck : 0;
    let s = was && this.seats.find(q => q.bot && q.id === was.id && q.held);
    if (s && !this.B) Object.assign(s, { name, bot: false, held: false });
    else if (s) { // vuelve a su sitio tras un relevo, con la mano que ya conocía
      Object.assign(s, { name, bot: false, held: false }); const p = this.B.ps[this.seats.indexOf(s)]; const own = new Set(deckOf(s.deck)); // quien hereda no sabe qué invitadas eligió: se aceptan hasta tres
      if (Array.isArray(was.hand) && was.hand.length === p.hand.length && was.hand.every(k => int(k, 0, CARDS.length - 1)) && new Set(was.hand).size === was.hand.length && was.hand.filter(k => !own.has(k)).length <= PICKS) p.hand = was.hand.slice();
    } else if (this.phase === 'lobby') { if (this.seats.length >= this.size) return null; s = this.addSeat({ name, c, deck }); }
    else { s = this.seats.find(q => q.bot && !q.held) || this.seats.find(q => q.bot); if (!s) return null; const used = this.seats.some(q => q !== s && q.c === c);
      Object.assign(s, { bot: false, held: false, name, id: this.nextId++, ready: false }); if (!used) s.c = c;
      if (this.phase === 'draft' || this.phase === 'wait') s.deck = deck; if (this.phase === 'end') { s.again = true; this.hurry(12); } } // quien llega al final de un duelo ajeno viene a jugar el siguiente
    // En una mesa con bots, si el duelo apenas empieza se reparte de nuevo para que sea justo
    if (this.phase !== 'lobby' && !was && this.humans() > 1 && this.B && this.B.round <= 4 && ['plan', 'show'].includes(this.phase)) { s.deck = deck; this.begin(); }
    else if (this.phase === 'draft') { this.offer(s); }
    this.tell(); return s.id;
  }
  // Relevo: v es lo último que vio quien hereda la mesa. Las manos ajenas no las conoce nadie más, así que se reparten de nuevo.
  restore(v) {
    this.no = v.no; this.size = v.size; this.nextId = Math.max(...v.seats.map(s => s.id)) + 1; this.seats = []; const mine = v.seats[v.me];
    for (const q of v.seats) { const s = this.addSeat({ name: q.name, deck: q.deck, bot: true, held: q.bot ? 0 : 1 }); s.id = q.id; s.c = q.c; } this.nextId = Math.max(this.nextId, ...this.seats.map(s => s.id + 1));
    if (!v.b || !['plan', 'show', 'end'].includes(v.phase)) { if (v.phase === 'lobby') { this.seats = this.seats.filter(s => s.id === mine.id); this.phase = 'lobby'; } else this.begin(); return mine.id; }
    const b = v.b; this.B = { n: b.n, round: b.round, goal: b.goal, lamps: b.lamps, fly: b.fly, next: b.next, nid: Math.max(0, ...b.figs.map(f => f.id), ...b.secs.map(f => f.id)) + 1, figs: b.figs.map(f => ({ ...f, re: 1 })), secs: b.secs.map(q => ({ ...q, c: q.c < 0 ? IX[['cepo', 'remolino', 'cambiazo'][Math.floor(this.rnd() * 3)]] : q.c })),
      ps: b.ps.map((p, i) => ({ side: p.side, pts: p.pts, ink: p.ink, deck: p.deck, hand: i === v.me ? p.hand.slice() : [], pile: this.shuffle(deckOf(p.deck)), disc: [] })) };
    b.ps.forEach((p, i) => { if (i === v.me) this.B.ps[i].pile = this.B.ps[i].pile.filter(k => !p.hand.includes(k)); else this.draw(i, p.cards); });
    if (v.res) { this.res = v.res; this.phase = 'end'; this.left = 60; } else if (v.phase === 'plan') { this.phase = 'plan'; this.left = PLAN; for (const s of this.seats) s.wait = s.held ? 6 : 1.5; } else { this.phase = 'show'; this.left = 0.5; }
    return mine.id;
  }
  leave(id) { const s = this.seat(id); if (!s) return; if (this.phase === 'lobby') this.seats = this.seats.filter(q => q !== s);
    else { s.bot = true; s.ready = false; s.wait = 0.6; if (this.phase === 'draft') this.autoPick(s); }
    this.tell(); this.check(); }
  setSize(n) { if (this.phase !== 'lobby' || !int(n, 2, 4) || n < this.seats.length) return; this.size = n; this.tell(); }
  // --- Arranque: mazo y tres cartas a elegir ---
  begin() { this.fill(); this.seats.length = this.size; this.no++; this.B = null; this.phase = 'draft'; this.left = DRAFT; this.res = null; for (const s of this.seats) { s.again = false; s.plan = null; if (s.bot && !s.held) s.deck = Math.floor(this.rnd() * 3); this.offer(s); } this.tell(); }
  offer(s) { s.ready = false; s.picks = []; const bag = CARDS.filter(c => c.d !== s.deck).map(c => c.i); s.offers = Array.from({ length: PICKS }, () => Array.from({ length: 3 }, () => bag.splice(Math.floor(this.rnd() * bag.length), 1)[0])); s.wait = 1 + this.rnd() * 3; }
  autoPick(s) { while (s.picks.length < PICKS) s.picks.push(s.offers[s.picks.length][Math.floor(this.rnd() * 3)]); s.ready = true; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  deal() {
    if (this.no) for (let k = Math.floor(this.rnd() * this.size); k > 0; k--) this.seats.push(this.seats.shift()); // el sitio se sortea
    const n = this.size, S = this.B = { n, round: 0, goal: GOAL[n], lamps: lampsFor(n), fly: 0, next: 0, nid: 1, figs: [], secs: [], ps: [] };
    this.seats.forEach((s, i) => { const deck = this.shuffle(deckOf(s.deck)); for (const k of s.picks) deck.splice(deck.length - Math.floor(this.rnd() * 7), 0, k); // las elegidas salen pronto
      S.ps.push({ side: SIDES[n][i], pts: EXTRA[n][i], ink: 0, deck: s.deck, hand: [], pile: deck, disc: [] }); this.draw(i, 2); });
    S.next = Math.floor(this.rnd() * S.lamps.length); this.nextRound();
  }
  draw(i, n) { const p = this.B.ps[i]; while (n-- > 0 && p.hand.length < HAND) { if (!p.pile.length) { p.pile = this.shuffle(p.disc); p.disc = []; } if (!p.pile.length) return; p.hand = [...p.hand, p.pile.pop()]; } }
  nextRound() { const S = this.B; S.round++; S.fly = S.next; do S.next = Math.floor(this.rnd() * S.lamps.length); while (S.next === S.fly);
    const top = Math.max(...S.ps.map(p => p.pts)); // quien va lejos por detrás recibe una gota más
    S.ps.forEach((p, i) => { p.ink = Math.min(INKMAX, p.ink + INK + (top - p.pts >= BEHIND ? 1 : 0) + (S.n === 3 && i === 1 && S.round % 3 === 0 ? 1 : 0) + S.figs.filter(f => f.o === i && CARDS[f.c].tr === 'tintero').length); this.draw(i, 2); });
    this.phase = 'plan'; this.left = PLAN; for (const s of this.seats) { if (s.held && ++s.held > 4) s.held = 0; s.ready = false; s.plan = null; s.wait = s.held ? 6 : this.fast ? 0 : 1.2 + this.rnd() * 3.5; } this.tell(); }
  // --- Lo que ve cada quien ---
  view(i) {
    const S = this.B, v = { no: this.no, phase: this.phase, left: Math.max(0, this.left), size: this.size, me: i, seats: this.seats.map(s => ({ id: s.id, name: s.name, c: s.c, deck: s.deck, bot: s.bot ? 1 : 0, ready: s.ready ? 1 : 0, again: s.again ? 1 : 0 })) };
    const s = this.seats[i]; if (s && this.phase === 'draft') { v.picks = s.picks.slice(); v.offers = s.offers.map(o => o.slice()); }
    if (S) v.b = { n: S.n, round: S.round, goal: S.goal, lamps: S.lamps, fly: S.fly, next: S.next, figs: S.figs.map(f => ({ id: f.id, o: f.o, c: f.c, f: f.f, x: f.x, y: f.y, tied: f.tied ? 1 : 0 })), secs: S.secs.map(q => ({ id: q.id, o: q.o, x: q.x, y: q.y, c: q.o === i ? q.c : -1 })), // el papel ajeno se ve doblado, no qué es
      ps: S.ps.map((p, k) => ({ side: p.side, pts: p.pts, ink: p.ink, deck: p.deck, cards: p.hand.length, hand: k === i ? p.hand.slice() : null })) };
    if (this.res) v.res = this.res; return v;
  }
  veil(steps, i) { return steps.map(s => ({ k: s.k, ev: s.ev.map(e => e.e === 'dobla' && e.o !== i ? { ...e, c: -1 } : e) })); }
  tell() { this.seats.forEach((s, i) => { if (!s.bot) this.send(s.id, { t: 'st', v: this.view(i) }); }); }
  // --- Lo que llega de cada quien ---
  recv(id, m) {
    const s = this.seat(id); if (!s || s.bot || !m || typeof m !== 'object') return; const i = this.seats.indexOf(s);
    if (m.t === 'plan' && this.phase === 'plan' && m.r === this.B.round && m.no === this.no) { s.plan = cleanPlan(this.B, i, m); const on = m.ok === 1; if (on !== s.ready) { s.ready = on; this.send(null, { t: 'rd', id, on: on ? 1 : 0 }); this.check(); } }
    else if (m.t === 'pick' && this.phase === 'draft' && m.k === s.picks.length && int(m.i, 0, 2) && s.picks.length < PICKS) { s.picks.push(s.offers[m.k][m.i]); if (s.picks.length === PICKS) { s.ready = true; this.send(null, { t: 'rd', id, on: 1 }); } this.send(id, { t: 'st', v: this.view(i) }); this.check(); }
    else if (m.t === 'deck' && int(m.d, 0, 2)) { if (this.phase === 'draft' && !s.picks.length) { s.deck = m.d; this.offer(s); this.tell(); } else if (this.phase === 'lobby') { s.deck = m.d; this.tell(); } }
    else if (m.t === 'emo' && int(m.k, 0, EMOS.length - 1)) { if (this.clock - s.lag > 1.2) { s.lag = this.clock; this.send(null, { t: 'emo', id, k: m.k }); } }
    else if (m.t === 'again' && this.phase === 'end' && !s.again) { s.again = true; this.hurry(20); this.tell(); this.check(); }
  }
  hurry(t) { this.left = Math.min(this.left, t); } // quien no contesta no deja a los demás esperando para siempre
  check() {
    if (this.phase === 'plan' && this.seats.every(s => s.ready)) this.left = Math.min(this.left, this.fast ? 0 : 0.35);
    if (this.phase === 'draft' && this.seats.every(s => s.ready)) this.left = Math.min(this.left, this.fast ? 0 : 0.6);
    if (this.phase === 'end' && this.humans() && this.seats.every(s => s.bot || s.again)) this.begin();
  }
  open() { // se abren todas las jugadas a la vez
    const S = this.B; this.seats.forEach((s, i) => { if (!s.plan) s.plan = s.bot ? this.brain(i) : { pl: [], st: [] }; });
    const plans = this.seats.map((s, i) => cleanPlan(S, i, s.plan)); this.last = plans.map((p, i) => ({ pl: p.pl.map(a => S.ps[i].hand[a[0]]), st: p.st }));
    const B = copyBoard(S), steps = clash(B, plans); S.figs = B.figs; S.secs = B.secs; S.nid = B.nid;
    B.ps.forEach((q, i) => { const p = S.ps[i]; for (const k of this.last[i].pl) p.disc.push(k); p.pts = q.pts; p.ink = Math.min(INKMAX, q.ink); p.hand = q.hand; this.draw(i, q.draw); });
    this.phase = 'show'; this.left = this.fast ? 0 : showTime(steps); const top = this.verdict(); if (top) this.res = top; this.steps = steps;
    this.seats.forEach((s, i) => { if (!s.bot) this.send(s.id, { t: 'res', ev: this.veil(steps, i), v: this.view(i) }); });
  }
  verdict() { const S = this.B, pts = S.ps.map(p => p.pts), best = Math.max(...pts), who = pts.flatMap((p, i) => p === best ? [i] : []); if (S.round < LASTROUND && (best < S.goal || who.length > 1)) return null;
    if (who.length > 1) { const w = who.map(i => S.figs.reduce((t, f) => t + (f.o === i ? f.f : 0), 0)), m = Math.max(...w); return { win: who.filter((_, k) => w[k] === m) }; } return { win: who }; }
  brain(i) { return think({ ...this.view(i).b }, i, this.rnd, this.level); }
  tick(dt) {
    this.clock += dt; if (this.phase === 'lobby') return; if (this.phase === 'wait') return this.begin();
    this.left -= dt;
    if (this.phase === 'draft') { let ch = false; for (const s of this.seats) if (s.bot && !s.ready && (s.wait -= dt) <= 0) { this.autoPick(s); ch = true; this.send(null, { t: 'rd', id: s.id, on: 1 }); }
      if (ch) this.check(); if (this.left <= 0) { for (const s of this.seats) if (!s.ready) this.autoPick(s); this.deal(); } }
    else if (this.phase === 'plan') { const s = this.seats.find(q => q.bot && !q.ready && (q.wait -= dt) <= 0); // uno por latido, para no dar tirones
      if (s) { s.plan = this.brain(this.seats.indexOf(s)); s.ready = true; this.send(null, { t: 'rd', id: s.id, on: 1 }); this.check(); } if (this.left <= (this.fast ? 0 : -0.45)) this.open(); }
    else if (this.phase === 'show') { if (this.left <= 0) { if (this.res) { this.phase = 'end'; this.left = 60; for (const s of this.seats) s.again = false; this.tell(); } else this.nextRound(); } }
    else if (this.phase === 'end' && (this.humans() ? this.left <= 0 && this.seats.some(s => !s.bot && s.again) : this.left < 52)) this.begin();
  }
}
