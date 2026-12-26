// Árbitro de la partida. Corre en el navegador del anfitrión: rondas, magias, alturas verosímiles, puntos y bots. Sin DOM.
import { F, PIECES, SCAFFOLD, BIRD, SPECIAL, KINDS, makeBody, pieceAt } from './pieces.js';
import { Tower, MODES, MAGIC, WHITE, WIND_T, STEP, supported } from './tower.js';
import { BOT_NAMES, newBrain, think, wantsWhite } from './bots.js';

export const READY = 4.5, END = 8, FINAL = 18, SIZE = 6, HOLD = 2.5, ROUNDS = 3, CHARGE = 3, POINTS = [6, 4, 3, 2, 1, 0], RATE = 1 / 14;
export const EMOTES = ['\\(^o^)/', '(>_<)', '(¬_¬)', '(^_~)b'], PHASES = ['ready', 'play', 'end', 'final'];
export const cleanName = n => (String(typeof n === 'string' ? n : '').slice(0, 200).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Vecino');
const r2 = v => Math.round(v * 100) / 100, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

// Un estado de cuerpo plausible: tipo conocido, dentro del mundo. Lo usan anfitrión e invitados.
export function okBody(l, i) {
  const id = l[i], kf = l[i + 1], k = kf % 16;
  if (!int(id, 0, SPECIAL + 99) || !int(kf, 0, 1023) || k > BIRD || (id >= SPECIAL) !== (k >= PIECES)) return false;
  return int(l[i + 2], -2000, 2000) && int(l[i + 3], -1400, 8000) && int(l[i + 4], -1e6, 1e6);
}

export class Match {
  // seed: estado heredado en un relevo { mode, round, left, phase, seed, all: [{ name, c, pts, b, next, lost, out, bot }] }
  constructor({ send = () => {}, size = SIZE, rnd = Math.random, seed = null, level = 1, free = false } = {}) {
    this.send = send; this.size = size; this.rnd = rnd; this.level = level; this.paused = false; this.players = new Map(); this.nextId = 1; this.t = 0; this.acc = 0; this.netAt = 0; this.judgeAt = 0;
    this.round = 0; this.mode = free ? 3 : 0; this.phase = free ? 'play' : 'ready'; this.left = free ? 9999 : READY; this.seed = 1 + Math.floor(rnd() * 1e6); this.board = []; this.hold = null;
    if (seed) {
      this.round = seed.round; this.mode = seed.mode; this.phase = seed.phase; this.left = Math.max(3, seed.left); this.seed = seed.seed; this.board = seed.board || [];
      for (const o of seed.all.slice(0, size)) { const p = this.add(o.name, true, o.c, false); p.pts = o.pts; p.was = o.bot ? null : o.name; p.out = o.out; this.adopt(p, o.b, o.next, o.lost); }
    }
    this.fill();
  }
  get M() { return MODES[this.mode]; }
  get all() { return [...this.players.values()]; }
  humans() { return this.all.filter(p => !p.bot).length; }
  slot() { for (let c = 0; c < SIZE; c++) if (!this.all.some(p => p.c === c)) return c; return 0; }
  botName() { const f = BOT_NAMES.filter(n => !this.all.some(p => p.name === n)); return f[Math.floor(this.rnd() * f.length)] || 'Tejadito'; }
  fill() { while (this.players.size < this.size) this.add(this.botName(), true, this.slot()); }

  add(name, bot, c, fresh = true) {
    const p = { id: this.nextId++, name: cleanName(name), bot, c, pts: 0, tok: 60, emo: 0, dirty: new Map(), gone: [], casts: {}, again: false };
    this.reset(p); if (bot) this.wake(p, fresh); this.players.set(p.id, p); return p;
  }
  wake(p, fresh) { p.brain = newBrain(this.level); if (fresh) p.T = new Tower({ mode: this.mode, seed: this.seed, rnd: this.rnd }); if (fresh && this.phase !== 'ready') p.T.wait = this.rnd() * 2; }
  reset(p) { Object.assign(p, { b: new Map(), next: 0, spawnAt: -9, h: 0, placed: 0, sets: new Set(), lost: 0, charge: 0, offer: null, out: false, outAt: 0, done: 0, casts: {}, safe: 0, holdT: 0, overT: 0, credit: 1.5 }); }
  // La torre de p pasa a manos de un bot a partir de una lista plana
  adopt(p, list, next, lost) { p.T = new Tower({ mode: this.mode, seed: this.seed, rnd: this.rnd }).load(list, next, lost); p.T.wait = 0.6; p.T.stop = p.out; p.b.clear(); p.next = 0; p.casts = { 1: 99, 2: 99, 5: 99, 6: 99 }; p.free = true; this.apply(p, p.T.encode(true)); p.free = false; p.casts = {}; p.next = p.T.next; p.lost = lost; }

  // Quien entra ocupa el sitio de un bot: el suyo de antes si vuelve, o el de la torre más alta
  join(name, pref) {
    name = cleanName(name); if (this.humans() >= SIZE) return null;
    const bots = this.all.filter(p => p.bot), old = bots.find(p => p.was === name && p.c === pref) || bots.find(p => p.was === name) || (this.players.size >= this.size ? bots.sort((a, b) => b.pts - a.pts || b.h - a.h).find(p => !p.out && !p.was) || bots[0] : null);
    let c = old ? old.c : this.slot(), keep = null;
    if (old) { keep = old; this.players.delete(old.id); }
    if (int(pref, 0, SIZE - 1) && pref !== c) { const q = this.all.find(p => p.c === pref); if (!q) c = pref; else if (q.bot && !q.was) { q.c = c; c = pref; } }
    const p = this.add(name, false, c);
    if (keep) { for (const k of ['pts', 'next', 'lost', 'out', 'outAt', 'done', 'casts', 'charge', 'offer', 'sets', 'b', 'h', 'placed']) p[k] = keep[k]; p.credit = 2; for (const [i, o] of p.b) if (o.e[1] % 16 === BIRD) p.b.delete(i); } // quien hereda no simula al pájaro: su número volverá a usarse
    this.send(p.id, this.hello(p)); if (p.offer) this.send(p.id, { t: 'g', w: p.offer[0], d: p.offer[1] });
    this.send(null, { t: 'roster', r: this.roster() }); this.send(null, { t: 'tw', id: p.id, b: this.flat(p) }); return p.id;
  }
  leave(id) {
    const p = this.players.get(id); if (!p) return; const list = this.flat(p); this.players.delete(id);
    if (this.players.size < this.size) { const q = this.add(this.botName(), true, p.c, false); q.pts = p.pts; q.out = p.out; q.outAt = p.outAt; q.done = p.done; this.adopt(q, list, p.next, p.lost); q.placed = p.placed; q.h = p.h; this.send(null, { t: 'roster', r: this.roster() }); this.send(null, { t: 'tw', id: q.id, b: this.flat(q) }); }
    else this.send(null, { t: 'roster', r: this.roster() });
    this.votes();
  }

  flat(p) { const l = []; for (const e of p.b.values()) l.push(...e.e); return l; }
  roster() { return this.all.map(p => ({ id: p.id, name: p.name, bot: p.bot ? 1 : 0, c: p.c, pts: p.pts })); }
  info(p) { return [p.id, r2(p.h), p.placed, p.lost, (p.out ? 1 : 0) | (p.done ? 2 : 0), r2(p.holdT), p.next]; }
  stage() { return { phase: this.phase, mode: this.mode, round: this.round, left: r2(Math.min(this.left, 9999)), seed: this.seed, board: this.board }; }
  hello(p) { return { t: 'hi', id: p ? p.id : 0, ...this.stage(), r: this.roster(), tw: this.all.map(q => [q.id, this.flat(q)]), st: this.all.map(q => this.info(q)) }; }
  begin() { // sale del recreo o empieza copa nueva
    for (const p of this.all) p.pts = 0; this.round = 0; this.start(0);
  }
  start(mode) {
    this.mode = mode; this.phase = 'ready'; this.left = READY; this.seed = 1 + Math.floor(this.rnd() * 1e6); this.board = []; this.hold = null;
    for (const p of this.all) { p.again = false; p.dirty.clear(); p.gone = []; this.reset(p); if (p.bot) { p.T = new Tower({ mode, seed: this.seed, rnd: this.rnd }); p.T.wait = this.rnd() * 0.5; p.brain = newBrain(this.level); } }
    this.send(null, { t: 'phase', ...this.stage(), r: this.roster() });
  }

  // ---------- Lo que llega ----------
  recv(id, m) {
    const p = this.players.get(id); if (!p || p.bot || !m || typeof m !== 'object' || p.tok < 1) return; p.tok--;
    if (m.t === 's') { if (m.r === this.seed && this.phase !== 'ready') this.apply(p, m); }
    else if (m.t === 'm') { if (m.w === 0 || m.w === 1) this.cast(p, m.w, m.to); }
    else if (m.t === 'e' && EMOTES[m.i] && Number.isInteger(m.i)) { if (this.t >= p.emo) { p.emo = this.t + 1.2; this.send(null, { t: 'e', id, i: m.i }); } }
    else if (m.t === 'r' && this.phase === 'final' && !p.again) { p.again = true; this.votes(); }
  }
  votes() { if (this.phase !== 'final') return; const h = this.all.filter(p => !p.bot), n = h.filter(p => p.again).length; if (n && n === h.length) this.left = Math.min(this.left, 0.4); else this.send(null, { t: 'r', n, of: h.length }); }

  // Solo entran piezas que tocan según la semilla, al ritmo posible y con las magias que se lanzaron
  apply(p, m) {
    if (!m || !Array.isArray(m.b) || m.b.length > 600 || m.b.length % 5 || !Array.isArray(m.g)) return;
    for (let i = 0; i < m.b.length; i += 5) {
      if (!okBody(m.b, i)) continue; const id = m.b[i], kind = m.b[i + 1] % 16; let fl = m.b[i + 1] >> 4, o = p.b.get(id);
      if (!o) {
        if (id < SPECIAL) { if (!p.free && (id < p.next || id > p.next + 3 || p.credit < 1 || p.out) || kind !== pieceAt(this.seed, id) || (this.M.pieces && id >= this.M.pieces)) continue; p.credit -= 1; p.next = id + 1; if (fl & F.big && !this.spend(p, 5)) fl &= ~F.big; }
        else if (!this.spend(p, kind === SCAFFOLD ? 2 : 6)) continue;
        o = { body: null, e: null }; p.b.set(id, o); fl &= ~F.cem;
      } else { if (kind !== o.e[1] % 16) continue; const was = o.e[1] >> 4; fl = (fl & ~F.big) | (was & F.big); if (fl & F.cem && !(was & F.cem) && !this.spend(p, 1)) fl &= ~F.cem; if (was & F.set) fl = (fl | F.set) & ~F.act; }
      const e = [id, kind + fl * 16, m.b[i + 2], m.b[i + 3], m.b[i + 4]]; if (o.body && (o.e[1] !== e[1])) o.body = null; o.e = e;
      if (!o.body) o.body = makeBody(id, kind, fl); o.body.x = e[2] / 100; o.body.y = e[3] / 100; o.body.a = e[4] / 1000; o.body.fl = fl; o.body.sync(); p.dirty.set(id, e);
      if (id < SPECIAL && fl & F.set && !p.sets.has(id)) { p.sets.add(id); if (!p.free && this.phase === 'play' && this.M.k !== 'linea' && this.M.k !== 'recreo') { p.charge++; this.grant(p); } }
    }
    for (const g of m.g.slice(0, 80)) if (p.b.delete(g)) { p.dirty.delete(g); p.gone.push(g); if (g < SPECIAL) p.lost++; }
  }
  spend(p, k) { if (!(p.casts[k] > 0)) return false; p.casts[k]--; return true; }
  grant(p) { if (p.offer || p.charge < CHARGE || p.out) return; p.charge = 0; p.offer = [Math.floor(this.rnd() * WHITE), WHITE + Math.floor(this.rnd() * (MAGIC.length - WHITE))]; p.offerAt = this.t; this.send(p.id, { t: 'g', w: p.offer[0], d: p.offer[1] }); }

  score(p) { return this.M.k === 'aguante' ? p.placed - p.lost * 2 : this.M.k === 'linea' ? p.placed : p.h; }
  rival(p) { return this.all.filter(q => q !== p && !q.out).sort((a, b) => (a.safe > this.t) - (b.safe > this.t) || this.score(b) - this.score(a))[0]; }
  cast(p, dark, to) {
    if (!p.offer || p.out || this.phase !== 'play') return false; const k = p.offer[dark]; let q = p;
    if (dark) { q = this.players.get(to); if (!q || q === p || q.out || q.safe > this.t) q = this.rival(p); if (!q) return false; q.safe = this.t + 5; }
    p.offer = null; q.casts[k] = (q.casts[k] || 0) + 1; const dir = this.rnd() < 0.5 ? -1 : 1; this.send(null, { t: 'm', by: p.id, k, to: q.id, dir }); q.T?.cast(k, dir); this.grant(p); return true;
  }

  // ---------- Reloj ----------
  tick(dt) {
    if (this.paused) return; this.t += dt; this.left -= dt; for (const p of this.all) { p.tok = Math.min(60, p.tok + 40 * dt); if (this.phase === 'play') p.credit = Math.min(2.5, p.credit + dt / 0.55); }
    if (this.phase !== 'ready') {
      this.acc = Math.min(0.25, this.acc + dt); while (this.acc >= STEP) { this.acc -= STEP; this.bots(STEP); }
      if (this.phase === 'play' && this.t >= this.judgeAt) { this.judgeAt = this.t + 0.2; for (const p of this.all) this.judge(p, 0.2); this.referee(); }
    }
    if (this.left <= 0) {
      if (this.phase === 'ready') { this.phase = 'play'; this.left = this.M.time; this.send(null, { t: 'phase', ...this.stage() }); }
      else if (this.phase === 'play') this.finish();
      else if (this.phase === 'end') { if (++this.round >= ROUNDS) { this.phase = 'final'; this.left = FINAL; this.send(null, { t: 'phase', ...this.stage(), r: this.roster() }); } else this.start(this.round); }
      else this.begin();
    }
    if (this.t >= this.netAt) { this.netAt = Math.max(this.t, this.netAt + RATE); this.flush(); }
  }
  flush() {
    const s = []; for (const p of this.all) if (p.dirty.size || p.gone.length) { s.push([p.id, [...p.dirty.values()].flat(), p.gone]); p.dirty.clear(); p.gone = []; }
    this.send(null, { t: 'w', at: Math.round(this.t * 1000) / 1000, left: r2(Math.max(0, Math.min(9999, this.left))), s, st: this.all.map(p => this.info(p)) });
  }
  bots(dt) {
    for (const p of this.all) {
      if (!p.T) continue; const T = p.T; if (this.phase !== 'play' && !T.stop) { T.stop = true; T.cut(); } T.stop ||= p.out;
      think(T, p.brain, dt, this.rnd); T.step(dt); T.ev.length = 0; p.enc = (p.enc || this.rnd() * RATE) + dt; if (p.enc >= RATE) { p.enc -= RATE; this.apply(p, T.encode()); }
      if (this.mode === 3 && p.next > 30 && !T.stop) { T.stop = true; } // en el recreo los bots se cansan
      if (p.offer && this.phase === 'play' && this.t > p.offerAt + 1.2) { p.offerAt = this.t; if (wantsWhite(T)) { if (this.rnd() < p.brain.L.magic) this.cast(p, 0); } else if (this.rnd() < p.brain.L.magic * 0.35) this.cast(p, this.rnd() < 0.62 ? 1 : 0); }
    }
  }
  judge(p, dt) {
    if (p.out) return; const ok = supported([...p.b.values()].map(o => o.body)); let h = 0, n = 0;
    for (const b of ok) if (b.kind < PIECES) { h = Math.max(h, b.y1); if (b.fl & F.set) n++; } p.h = Math.min(h, p.next * 4.5); p.placed = n;
    if (this.M.goal) p.holdT = p.h >= this.M.goal ? p.holdT + dt : 0;
    if (this.M.lives && p.lost >= this.M.lives) this.drop(p);
    if (this.M.line) { p.overT = p.h > this.M.line + 0.05 ? p.overT + dt : 0; if (p.overT > 1) { let c = 0; for (const b of ok) if (b.kind < PIECES && b.y1 <= this.M.line + 0.1) c++; p.placed = c; p.h = this.M.line; this.drop(p); } }
  }
  drop(p) { p.out = true; p.outAt = this.t; p.offer = null; this.send(null, { t: 'out', id: p.id }); }
  referee() {
    const l = this.all, M = this.M; if (M.k === 'recreo') return;
    if (M.goal && l.some(p => p.holdT >= HOLD)) { for (const p of l) if (p.holdT >= HOLD) p.done = 1e6 + p.h; return this.finish(); }
    if (M.pieces) { for (const p of l) if (!p.out && !p.done && p.next >= M.pieces && p.placed + p.lost >= M.pieces) p.done = 1e6 + p.placed; if (l.some(p => p.done)) return this.finish(); }
    const live = l.filter(p => !p.out).length; if (!live || (M.lives && live === 1 && l.length > 1)) this.finish();
  }
  finish() {
    const val = p => this.M.goal ? p.done || p.h : this.M.pieces ? (p.done || (p.out ? -1e6 + p.outAt : p.placed)) : p.placed * 1000 - (p.outAt || this.t) * 0.01;
    this.flush(); const l = this.all.sort((a, b) => val(b) - val(a) || a.id - b.id); this.board = l.map((p, i) => { const g = POINTS[i] || 0; p.pts += g; return [p.id, g, this.M.goal ? r2(p.h) : p.placed]; });
    this.phase = 'end'; this.left = END; this.send(null, { t: 'phase', ...this.stage(), r: this.roster() });
  }
}
export { KINDS, WIND_T };
