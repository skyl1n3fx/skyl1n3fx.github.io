// Árbitro de la fiesta. Corre en el navegador del anfitrión: fases, garabatos, tinta, puntos, votos y premios. Sin DOM.
import { DT } from './critter.js';
import { CLASSES, KINDS } from './trials.js';
import { cleanDoodle, costOf, rigOf, inventDoodle, rng, INK0 } from './doodle.js';

export const SEATS = 8, MIN = 6, POINTS = [10, 8, 6, 5, 4, 3, 2, 1], EMOTES = ['(^o^)/', '(>_<)', '(¬_¬)', '(T_T)'];
export const TIME = { lobby: 0, draw: 40, reveal: 6.5, intro: 4.2, trial: 0, result: 7, retouch: 16, vote: 22, awards: 32 }, PHASES = Object.keys(TIME);
export const VOTES = ['guapo', 'miedo', 'raro'];
export const DIPLOMAS = ['manolarga', 'saco', 'buzo', 'canguro', 'chinchetas', 'metronomo', 'pesado', 'pluma', 'esponja', 'tranquilo'];
const BOT_NAMES = ['Borrón', 'Tachón', 'Grapa', 'Virgulilla', 'Clip', 'Folio', 'Moñigote', 'Garabita', 'Tintín', 'Sacapuntas', 'Cartulina', 'Plasti'].filter(n => n !== 'Tintín');
export const cleanName = n => (String(typeof n === 'string' ? n : '').slice(0, 200).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Anónimo');
const fin = (v, a, b) => typeof v === 'number' && v >= a && v <= b;

export class Match {
  // send(asiento, msg): asiento null = a todos. seed: estado heredado tras un relevo
  constructor({ send = () => {}, lobby = false, rnd = Math.random, seed = null, min = MIN } = {}) {
    this.send = send; this.rnd = rnd; this.min = min; this.seats = []; this.t = 0; this.snapAt = 0; this.paused = false; this.trial = null; this.no = 1; this.idx = 0; this.plan = this.newPlan(); this.phase = 'draw'; this.left = TIME.draw; this.seed = 1;
    if (seed) { for (const p of seed.seats) { this.seats[p.id] = this.seat(p.id, p.name, true, p.d, p.pt, p.ink); this.seats[p.id].left = !p.bot; } this.no = seed.no; this.idx = seed.idx; if (seed.plan.length === 4) this.plan = seed.plan; }
    for (let i = 0; i < this.min; i++) if (!this.seats[i]) this.seats[i] = this.bot(i); for (let i = 0; i < SEATS; i++) this.seats[i] ||= null;
    if (seed) this.go(['trial', 'intro', 'result'].includes(seed.phase) ? (seed.phase === 'result' ? 'result' : 'intro') : seed.phase, seed); else if (lobby) this.go('lobby');
  }
  newPlan() { const l = KINDS.slice(1); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return ['carrera', ...l]; }
  seat(id, name, bot, d, pt = 0, ink = INK0) { return { id, name: cleanName(name), bot, d, rig: rigOf(d), pt, ink, ready: false, tok: 60, votes: null, gain: 0, st: {}, emo: 0, fresh: !bot }; }
  bot(id) { const used = this.seats.filter(Boolean).map(p => p.name), free = BOT_NAMES.filter(n => !used.includes(n)); return this.seat(id, free[Math.floor(this.rnd() * free.length)] || 'Borrón', true, inventDoodle(Math.floor(this.rnd() * 1e9))); }
  all() { return this.seats.filter(Boolean); }
  humans() { return this.all().filter(p => !p.bot).length; }

  // Quien llega ocupa el sitio de un bot, con su garabato y sus puntos; si fue de alguien que se cayó, lo recupera
  join(name, was) {
    name = cleanName(name); let id = -1; const l = this.seats;
    if (Number.isInteger(was) && l[was]?.bot && l[was].name === name) id = was;
    if (id < 0) id = l.findIndex(p => p?.bot && p.name === name && p.left); if (id < 0) id = l.findIndex(p => p?.bot && !p.left); if (id < 0) id = l.findIndex(p => p?.bot); if (id < 0) id = l.findIndex(p => !p); if (id < 0) return null;
    const p = l[id] || (l[id] = this.bot(id)); const back = p.left || was === id; p.bot = false; p.left = false; p.name = name; p.ready = false; p.votes = null; p.tok = 60; p.fresh = !back; const c = this.trial?.cs.get(id); if (c) { c.bot = false; c.bits = 0; }
    this.roster(); return id;
  }
  welcome(id) { this.send(id, this.hello(id)); for (const p of this.all()) if (this.phase !== 'draw' && this.phase !== 'lobby' || p.id === id) this.send(id, { t: 'd', id: p.id, d: p.d }); if (this.trial) { this.send(id, this.phaseMsg()); this.send(id, this.trial.snap()); } }
  leave(id) { const p = this.seats[id]; if (!p || p.bot) return; p.bot = true; p.left = true; p.ready = true; const c = this.trial?.cs.get(id); if (c) c.bot = true; this.roster(); this.check(); }
  roster() { this.send(null, { t: 'r', r: this.people() }); }
  people() { return this.all().map(p => ({ id: p.id, name: p.name, bot: p.bot, pt: p.pt, ink: p.ink, ok: p.ready, g: p.gain })); }
  hello(id) { return { t: 'hi', id, r: this.people(), no: this.no, ...this.phaseMsg(), t: 'hi' }; }
  phaseMsg() { return { t: 'ph', ph: this.phase, left: this.left, idx: this.idx, plan: this.plan, no: this.no, seed: this.seed, ...(this.trial ? { list: [...this.trial.cs.values()].map(c => [c.id, c.team]) } : {}), ...(this.phase === 'result' ? { rank: this.rank, won: this.won } : {}), ...(this.phase === 'awards' ? { aw: this.aw } : {}) }; }

  go(ph, old) {
    this.phase = ph; this.left = TIME[ph]; for (const p of this.all()) p.ready = false;
    if (ph === 'draw') { this.trial = null; for (const p of this.all()) { if (!old) { p.pt = 0; p.ink = INK0; if (p.bot && !p.left) Object.assign(p, this.fresh(p, inventDoodle(Math.floor(this.rnd() * 1e9)))); if (costOf(p.d) > INK0) Object.assign(p, this.fresh(p, cleanDoodle(p.d, INK0) || inventDoodle(1))); } p.gain = 0; p.st = {}; } }
    if (ph === 'reveal') this.showAll();
    if (ph === 'intro') this.newTrial();
    if (ph === 'result' && !old) this.score();
    if (ph === 'result' && old) { this.rank = this.all().map(p => p.id); this.won = -1; }
    if (ph === 'retouch') { for (const p of this.all()) if (p.bot) this.botTouch(p); }
    if (ph === 'vote') { this.trial = null; for (const p of this.all()) { p.votes = null; p.vt = 3 + this.rnd() * 9; } }
    if (ph === 'awards') { if (old?.aw) this.aw = old.aw; else this.award(); }
    this.send(null, this.phaseMsg()); this.roster();
  }
  fresh(p, d) { return { d, rig: rigOf(d) }; }
  showAll() { for (const p of this.all()) this.send(null, { t: 'd', id: p.id, d: p.d }); }
  newTrial() {
    this.seed = 1 + Math.floor(this.rnd() * 2 ** 31); const l = this.all(), sorted = [...l].sort((a, b) => b.rig.mass - a.rig.mass), team = {}; let sum = [0, 0], n = [0, 0];
    for (const p of sorted) { const half = Math.ceil(l.length / 2), k = n[0] >= half ? 1 : n[1] >= half ? 0 : sum[0] <= sum[1] ? 0 : 1; team[p.id] = k; sum[k] += p.rig.mass; n[k]++; }
    this.trial = new CLASSES[this.plan[this.idx]]({ seed: this.seed, list: l.map(p => ({ id: p.id, rig: p.rig, bot: p.bot, team: team[p.id] })) });
  }
  score() {
    const T = this.trial; this.rank = T.rank(); this.won = this.plan[this.idx] === 'cuerda' ? T.winner() : -1;
    this.rank.forEach((id, i) => { const p = this.seats[id], c = T.cs.get(id); if (!p) return; p.gain = this.won >= 0 ? (c.team === this.won ? 8 : 3) + (i === 0 ? 2 : 0) : POINTS[i] || 1; p.pt += p.gain; p.ink = Math.min(400, p.ink + 14 + i * 2 + c.st.ink * 3); for (const k in c.st) p.st[k] = (p.st[k] || 0) + c.st[k]; });
  }
  botTouch(p) { // los bots también retocan: una pieza nueva si la tinta alcanza
    if (this.rnd() > 0.6) return; const d = structuredClone(p.d), r = p.rig, k = Math.floor(this.rnd() * 16), [x, y] = [r.cx + (this.rnd() - 0.3) * r.rad * 3, r.cy + (this.rnd() - 0.5) * r.rad * 2]; d.p.push([k, x, y]); const q = cleanDoodle(d, p.ink); if (q) { Object.assign(p, this.fresh(p, q)); }
  }
  award() {
    const l = this.all(); for (const p of l) if (!p.votes) p.votes = [null, null, null]; const got = new Set(), wins = VOTES.map((_, k) => { // cada premio a una criatura distinta mientras haya candidatas
      const n = {}; for (const p of l) if (p.votes[k] !== null && this.seats[p.votes[k]]) n[p.votes[k]] = (n[p.votes[k]] || 0) + 1; const c = Object.entries(n).sort((a, b) => got.has(+a[0]) - got.has(+b[0]) || b[1] - a[1] || this.seats[b[0]].pt - this.seats[a[0]].pt)[0]; if (!c) return null; got.add(+c[0]); this.seats[c[0]].pt += 3; return [+c[0], c[1]]; });
    const by = { manolarga: p => (p.st.hits || 0) / 9, saco: p => (p.st.taken || 0) / 10, buzo: p => (p.st.falls || 0) / 5, canguro: p => (p.st.jumps || 0) / 55, chinchetas: p => (p.st.tacks || 0) / 1.6, metronomo: p => (p.st.beats || 0) / 34, pesado: p => (p.rig.mass - 0.6) / 1.5, pluma: p => (1.6 - p.rig.mass) / 1.1, esponja: p => (p.st.ink || 0) / 22, tranquilo: () => 0.2 };
    const left = new Set(l), used = new Set(), dip = []; while (left.size) { let b = null; for (const p of left) for (const k of DIPLOMAS) if (!used.has(k) || k === 'tranquilo') { const v = by[k](p); if (!b || v > b[2]) b = [p, k, v]; } left.delete(b[0]); used.add(b[1]); dip.push([b[0].id, DIPLOMAS.indexOf(b[1])]); }
    this.aw = { wins, dip, rank: [...l].sort((a, b) => b.pt - a.pt || a.id - b.id).map(p => p.id) };
  }
  next() {
    const P = this.phase; if (P === 'draw') this.go('reveal'); else if (P === 'reveal') { this.idx = 0; this.go('intro'); } else if (P === 'intro') { this.phase = 'trial'; this.trial.frozen = false; this.trial.t = 0; this.send(null, { ...this.phaseMsg() }); }
    else if (P === 'trial') this.go('result'); else if (P === 'result') this.go(this.idx >= 3 ? 'vote' : 'retouch'); else if (P === 'retouch') { this.idx++; this.showAll(); this.go('intro'); } else if (P === 'vote') this.go('awards'); else if (P === 'awards') { this.no++; this.idx = 0; this.plan = this.newPlan(); this.seats = this.seats.map((p, i) => (p?.bot && i >= this.min ? null : p)); for (const p of this.all()) if (p.left) this.seats[p.id] = this.bot(p.id); this.go('draw'); }
  }
  // Si todas las personas han dicho que sí, no hace falta esperar al reloj
  check() { if (!['draw', 'retouch', 'result', 'vote', 'awards'].includes(this.phase) || !this.humans()) return; if (this.all().every(p => p.bot || p.ready) && this.left > 0.7) this.left = 0.7; }

  // Un paso fijo de 1/60 s
  tick() {
    if (this.paused) return; this.t += DT; for (const p of this.all()) if (p.tok < 60) p.tok += DT * 45;
    const T = this.trial, live = T && ['intro', 'trial', 'result'].includes(this.phase);
    if (live) { T.step(); if (T.ev.length) { const e = T.ev.splice(0); this.send(null, { t: 'e', e }); } if (this.t >= this.snapAt) { this.snapAt = this.t + 0.05; this.send(null, T.snap(id => this.ackOf(id))); } for (const p of this.all()) if (p.ack) p.ack++; }
    else if (this.t >= this.snapAt) { this.snapAt = this.t + 1; this.send(null, { t: 'k', left: this.left }); }
    if (this.phase === 'lobby') return; if (this.phase === 'trial') { if (T.over > 1.9) this.next(); return; }
    if (this.phase === 'vote') for (const p of this.all()) if (p.bot && !p.votes && TIME.vote - this.left > p.vt) { const o = this.all().filter(q => q !== p); p.votes = VOTES.map(() => o[Math.floor(this.rnd() * o.length)].id); }
    this.left -= DT; if (this.left <= 0) this.next();
  }
  ackOf(id) { return this.seats[id]?.ack || 0; }

  recv(id, m) {
    const p = this.seats[id]; if (!p || p.bot || !m || typeof m !== 'object' || p.tok < 1) return; p.tok--;
    if (m.t === 'i') { if (!Number.isInteger(m.b) || m.b < 0 || m.b > 3) return; if (Number.isInteger(m.k) && m.k > 0 && m.k < 1e8) p.ack = m.k; if (this.phase === 'trial') this.trial.input(id, m.b, fin(m.at, 0, 1e4) ? m.at : undefined); }
    else if (m.t === 'd') { if (!['lobby', 'draw', 'retouch'].includes(this.phase)) return; const d = cleanDoodle(m.d, this.phase === 'retouch' ? p.ink : INK0); if (d) { Object.assign(p, this.fresh(p, d)); p.fresh = false; } }
    else if (m.t === 'ok') { if (this.phase === 'lobby' || p.ready === !!m.v) return; p.ready = !!m.v; this.roster(); this.check(); }
    else if (m.t === 'v') { if (this.phase === 'vote' && Array.isArray(m.v) && m.v.length === 3 && m.v.every(v => v === null || (Number.isInteger(v) && v !== id && this.seats[v]))) { p.votes = m.v.slice(); if (m.v.every(v => v !== null)) { p.ready = true; this.roster(); this.check(); } } }
    else if (m.t === 'em') { if (Number.isInteger(m.i) && EMOTES[m.i] && this.t > p.emo) { p.emo = this.t + 0.8; this.send(null, { t: 'em', id, i: m.i }); } }
  }
  begin() { if (this.phase === 'lobby') this.go('draw', { keep: true }); }
}
export { rng };
