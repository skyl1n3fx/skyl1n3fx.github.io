// Árbitro de la partida. Corre en el navegador del anfitrión: mueve las bolas, cuenta los golpes y reparte los puntos.
import { course, HOLES, INFO, ITEMS, teeSpot } from './courses.js';
import { newBall, step, shoot, hop, collide, canShoot, HZ, DT, EV } from './physics.js';
import { newBrain, think, BOT_NAMES } from './bots.js';
export const SIZE = 6, MAX = 8, LOOKS = 8, INTRO = 5.5, PLAY = 55, END = 8, FIN = 26, MAX_SHOTS = 8, REWIND = 60;
export const PHASES = ['lobby', 'intro', 'play', 'end', 'fin'], EMOTES = ['ヽ(^o^)ノ', '(¬‿¬)', '(>_<)', '(o_O)'];
const POINTS = [100, 75, 55, 40, 30, 22, 16, 12], FIRST = [30, 20, 12, 6], r3 = v => Math.round(v * 1000) / 1000;
export const points = (n, pos) => (POINTS[n - 1] || 0) + (FIRST[pos - 1] || 0);
export const cleanName = n => (String(typeof n === 'string' ? n : '').slice(0, 200).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Visitante');
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi;

export class Match {
  // send(id, msg): id null = a todos. seed: { hole, ps:[{name,c,tot,card}] } para seguir tras un relevo. order: qué hoyos se juegan
  constructor({ send = () => {}, size = SIZE, rnd = Math.random, seed = null, lobby = false, start = 0, order = null } = {}) {
    Object.assign(this, { send, size, rnd, order: order || [...Array(HOLES).keys()], players: new Map(), nextId: 1, k: 0, acc: 0, snapAt: 0, turn: 0, fogs: [], old: [], no: 0 });
    this.leg = seed && Number.isInteger(seed.leg) ? Math.max(0, Math.min(this.order.length - 1, seed.leg)) : start;
    if (seed && Array.isArray(seed.ps)) this.old = seed.ps.slice(0, MAX).filter(o => o && typeof o === 'object');
    for (const o of this.old.filter(o => o.bot).slice(0, size)) this.claim(this.add(o.name, true, o.c), o); this.fill(); this.tee(lobby ? 'lobby' : 'intro');
  }
  get hole() { return this.order[this.leg]; }
  humans() { return [...this.players.values()].filter(p => !p.bot).length; }
  freeLook(want) { const used = new Set([...this.players.values()].map(p => p.c)); if (Number.isInteger(want) && want >= 0 && want < LOOKS && !used.has(want)) return want; for (let i = 0, a = Math.floor(this.rnd() * LOOKS); i < LOOKS; i++) if (!used.has((a + i) % LOOKS)) return (a + i) % LOOKS; return 0; }
  add(name, bot, c) {
    const p = { id: this.nextId++, name: cleanName(name), bot, c: this.freeLook(c), tot: 0, card: [], n: 0, pos: 0, got: 0, out: false, used: false, mag: 0, seq: 0, tok: 40, emo: 0, again: false, ball: null, hist: Array.from({ length: REWIND + 4 }, () => ({ k: -1 })) };
    if (bot) p.ai = newBrain(this.rnd); this.players.set(p.id, p); return p;
  }
  claim(p, o) { p.tot = num(o.tot, 0, 2000) ? Math.round(o.tot) : 0; p.card = Array.isArray(o.card) ? o.card.slice(0, this.leg).map(v => (Number.isInteger(v) && v >= 0 && v <= MAX_SHOTS ? v : 0)) : []; }
  botName() { const used = new Set([...this.players.values()].map(p => p.name)), l = BOT_NAMES.filter(n => !used.has(n)); return l[Math.floor(this.rnd() * l.length)] || 'Vigilante'; }
  fill() { while (this.players.size < this.size) this.add(this.botName(), true, null); }
  put(p, i) { const c = course(this.hole); p.ball = newBall(teeSpot(c, i), p.c); p.n = p.pos = p.got = p.mag = 0; p.used = p.out = false; for (const h of p.hist) h.k = -1; if (p.ai) p.ai.plan = null; }

  join(name, c) {
    if (this.humans() >= MAX) return null; name = cleanName(name);
    const i = this.old.findIndex(o => !o.bot && o.name === name && o.c === c), o = i >= 0 ? this.old.splice(i, 1)[0] : null;
    const bots = [...this.players.values()].filter(p => p.bot), b = this.players.size >= this.size ? bots.find(x => x.c === c) || bots.sort((x, y) => x.tot - y.tot)[0] : null; if (b) this.players.delete(b.id);
    const p = this.add(name, false, c); this.put(p, (this.players.size - 1) % 8); if (o) this.claim(p, o); else if (b) { p.tot = b.tot; p.card = [...b.card]; } else p.card = Array(this.leg).fill(0);
    this.send(p.id, this.hello(p)); this.sendRoster(); return p.id;
  }
  leave(id) {
    const p = this.players.get(id); if (!p) return; this.players.delete(id);
    if (this.players.size < this.size) { const b = this.add(this.botName(), true, p.c); Object.assign(b, { tot: p.tot, card: p.card, ball: p.ball, n: p.n, pos: p.pos, out: p.out, got: p.got, used: p.used }); }
    this.sendRoster(); this.votes();
  }
  roster() { return [...this.players.values()].map(p => ({ id: p.id, name: p.name, bot: p.bot ? 1 : 0, c: p.c, tot: p.tot, n: p.n, pos: p.pos, got: p.got, out: p.out ? 1 : 0, card: [...p.card], used: p.used ? 1 : 0 })); }
  sendRoster() { this.send(null, { t: 'roster', r: this.roster() }); }
  state() { return { phase: this.phase, leg: this.leg, hole: this.hole, of: this.order.length, no: this.no, k: this.k, left: r3(this.left), r: this.roster(), b: this.balls(), fogs: this.fogs.map(f => [f.x, f.z, f.k, f.by]) }; }
  hello(p) { return { t: 'hi', id: p ? p.id : 0, ...this.state() }; }
  balls() { return [...this.players.values()].map(p => { const b = p.ball; return [p.id, r3(b.x), r3(b.y), r3(b.z), r3(b.vx), r3(b.vy), r3(b.vz), (b.rest ? 1 : 0) | (b.holed ? 2 : 0) | (b.heavy ? 4 : 0) | (p.mag > this.k ? 8 : 0) | (p.out ? 16 : 0), p.seq, b.fell % 1000, b.tp % 1000]; }); }

  // ---------- fases ----------
  setPhase(ph, left) { this.phase = ph; this.left = left; this.send(null, { t: 'phase', ...this.state() }); }
  tee(ph) { this.k = 0; this.no++; this.fogs = []; this.done = 0; let i = 0; const l = [...this.players.values()]; for (let n = l.length - 1; n > 0; n--) { const j = Math.floor(this.rnd() * (n + 1)); [l[n], l[j]] = [l[j], l[n]]; } for (const p of l) { p.again = false; this.put(p, i++); } this.snapAt = 0; this.setPhase(ph, ph === 'lobby' ? 0 : INTRO); }
  begin() { if (this.phase !== 'lobby') return; this.leg = 0; for (const p of this.players.values()) { p.tot = 0; p.card = []; } this.tee('intro'); }
  close() { // se acaba el hoyo: quien no embocó anota un cero en la tarjeta
    for (const p of this.players.values()) { if (!p.pos) p.out = true; p.card[this.leg] = p.pos ? p.n : 0; for (let i = 0; i < this.leg; i++) p.card[i] ??= 0; }
    const ace = [...this.players.values()].some(p => p.pos && p.n === 1); this.setPhase('end', END + (ace ? 4 : 0));
  }
  next() {
    if (this.leg + 1 < this.order.length) { this.leg++; this.tee('intro'); } else { for (const p of this.players.values()) p.again = false; this.setPhase('fin', FIN); }
  }
  restart() { this.leg = 0; this.old = []; for (const p of [...this.players.values()].reverse()) if (p.bot && this.players.size > this.size) this.players.delete(p.id); for (const p of this.players.values()) { p.tot = 0; p.card = []; if (p.ai) p.ai = newBrain(this.rnd); } this.fill(); this.tee('intro'); }
  votes() { if (this.phase !== 'fin') return; const h = [...this.players.values()].filter(p => !p.bot), n = h.filter(p => p.again).length; if (n && n === h.length) this.left = Math.min(this.left, 0.4); else this.send(null, { t: 'r', n, of: h.length }); }

  // ---------- lo que llega de fuera ----------
  recv(id, m) {
    const p = this.players.get(id); if (!p || p.bot || !m || typeof m !== 'object') return; if (p.tok < 1) return; p.tok--;
    if (m.t === 's') { if (Number.isInteger(m.n) && m.n > p.seq && m.n < p.seq + 1000 && num(m.a, -10, 10) && num(m.p, 0, 1) && Number.isInteger(m.k) && m.no === this.no) this.input(p, m.k, m.n, b => canShoot(b) && this.strike(p, m.a, m.p, m.n)); }
    else if (m.t === 'i') { if (Number.isInteger(m.n) && m.n > p.seq && m.n < p.seq + 1000 && Number.isInteger(m.k) && m.no === this.no) this.input(p, m.k, m.n, () => this.useItem(p)); }
    else if (m.t === 'e' && Number.isInteger(m.i) && EMOTES[m.i] && this.k >= p.emo) { p.emo = this.k + HZ; this.send(null, { t: 'e', id, i: m.i }); }
    else if (m.t === 'r' && this.phase === 'fin' && !p.again) { p.again = true; this.votes(); }
    else if (m.t === 'look' && this.phase === 'lobby' && Number.isInteger(m.c)) { const old = p.c; p.c = -1; p.c = this.freeLook(m.c) === m.c ? m.c : old; this.sendRoster(); }
  }
  live() { return this.phase === 'play' || this.phase === 'lobby'; }
  // El golpe se aplica en el instante en que lo dio el jugador, no cuando llega: se rebobina su bola y se repite la física
  input(p, k, seq, act) {
    p.seq = seq; if (!this.live() || p.pos || p.out) return; const k0 = Math.max(this.k - REWIND, Math.min(this.k, k)); const now = p.ball, h = p.hist[k0 % p.hist.length];
    if (k0 < this.k && h.k === k0) { const tp = now.fell; Object.assign(now, h); delete now.k; if (act(now) === false) { Object.assign(now, p.hist[this.k % p.hist.length].k === this.k ? p.hist[this.k % p.hist.length] : h); return; } now.fell = Math.max(now.fell, tp); const c = course(this.hole); for (let j = k0; j < this.k; j++) { step(now, c, j); this.keep(p, j + 1); this.judge(p); if (p.pos) break; } }
    else act(now);
  }
  strike(p, a, pow, n) {
    if (p.n >= MAX_SHOTS && this.phase === 'play') return false; shoot(p.ball, a, pow); p.n++; if (n) p.seq = n;
    this.send(null, { t: 's', id: p.id, a: r3(a), p: r3(pow), n: p.n, q: p.seq }); return true;
  }
  useItem(p) {
    if (p.used || p.pos) return false; const it = INFO[this.hole].item, b = p.ball; if (!this.live()) return false; p.used = this.phase !== 'lobby';
    if (it === 'pesada') b.heavy = HZ * 10; else if (it === 'iman') p.mag = this.k + HZ * 4.5; else if (it === 'niebla') { const c = course(this.hole).cup; this.fogs.push({ x: c[0], z: c[2], k: this.k + HZ * 9, by: p.id }); }
    else { hop(b); for (const q of this.players.values()) { if (q === p || !q.n || q.ball.holed || q.out) continue; const dx = q.ball.x - b.x, dz = q.ball.z - b.z, d = Math.hypot(dx, dz) || 0.1; if (d < 1.5 && Math.abs(q.ball.y - b.y) < 0.8) { const f = 4.5 * (1 - d / 2) * (q.ball.heavy ? 0.2 : 1); q.ball.vx += dx / d * f; q.ball.vz += dz / d * f; q.ball.vy += 1.2; q.ball.rest = false; q.ball.still = 0; } } }
    this.send(null, { t: 'i', id: p.id, it, k: this.k }); return true;
  }
  keep(p, k) { const h = p.hist[k % p.hist.length]; Object.assign(h, p.ball); h.k = k; }

  // ---------- reloj ----------
  tick(dt) { this.acc += Math.min(dt, 0.25); while (this.acc >= DT) { this.acc -= DT; this.one(); } }
  one() {
    this.k++; for (const p of this.players.values()) p.tok = Math.min(40, p.tok + 25 * DT);
    if (this.phase !== 'lobby') { this.left -= DT; if (this.left <= 0) { if (this.phase === 'intro') this.setPhase('play', PLAY); else if (this.phase === 'play') this.close(); else if (this.phase === 'end') this.next(); else return this.restart(); } }
    const c = course(this.hole), all = [...this.players.values()];
    if (this.phase === 'play' || this.phase === 'lobby') for (const p of all) if (p.ai && !p.pos && !p.out && (this.k + p.id) % 3 === 0) this.bot(p, c);
    if (this.phase !== 'fin') {
      const mags = all.filter(p => p.mag > this.k && !p.ball.holed);
      for (const p of all) {
        if (p.out || p.ball.holed) continue; let pull = null;
        for (const m of mags) if (m !== p && p.n && !p.ball.heavy) { const dx = m.ball.x - p.ball.x, dz = m.ball.z - p.ball.z, d = Math.hypot(dx, dz); if (d < 3.4 && d > 0.26) { const f = 6.5 * (1 - d / 3.6) / d; pull = pull || [0, 0]; pull[0] += dx * f; pull[1] += dz * f; } }
        if (pull) p.ball.rest = false; step(p.ball, c, this.k - 1, pull); this.judge(p);
      }
      // Quien aún no ha salido no choca: nadie te mueve de la alfombrilla
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j]; if (a.out || b.out || !a.n || !b.n) continue; const v = collide(a.ball, b.ball); if (v > 0.4) this.send(null, { t: 'c', a: a.id, b: b.id, v: r3(Math.min(v, 20)) }); }
      for (const p of all) this.keep(p, this.k);
      if (this.phase === 'play') { const busy = all.filter(p => !p.pos && !p.out), hum = all.filter(p => !p.bot); if (!busy.length) this.left = Math.min(this.left, 1); else if (hum.length && hum.every(p => p.pos || p.out)) this.left = Math.min(this.left, 10); }
    }
    if (this.fogs.length && this.fogs[0].k < this.k) this.fogs.shift();
    if (this.k >= this.snapAt) { this.snapAt = this.k + 6; this.send(null, { t: 'w', no: this.no, k: this.k, left: r3(this.left), b: this.balls() }); }
  }
  judge(p) {
    const b = p.ball; if (b.ev & EV.fall) this.send(null, { t: 'f', id: p.id });
    if (this.phase === 'lobby') { if (b.holed) { this.send(null, { t: 'h', id: p.id, n: p.n, pos: 0, got: 0 }); this.put(p, p.id % 8); } return; }
    if (b.holed && !p.pos && !p.out) { p.pos = ++this.done; p.got = points(p.n, p.pos); p.tot += p.got; this.send(null, { t: 'h', id: p.id, n: p.n, pos: p.pos, got: p.got }); this.sendRoster(); }
    else if (p.n >= MAX_SHOTS && b.rest && !p.out && !p.pos) { p.out = true; this.send(null, { t: 'o', id: p.id }); this.sendRoster(); }
  }
  bot(p, c) {
    const b = p.ball; if (!canShoot(b)) { const it = INFO[this.hole].item; if (this.phase === 'play' && !p.used && b.run > 40 && this.rnd() < 0.0016) if (it !== 'niebla') this.useItem(p); return; }
    if (this.phase === 'play' && !p.used && this.rnd() < 0.0012) { this.useItem(p); return; }
    const s = think(p.ai, c, b, this.k, this.rnd, this.fogs.some(f => f.by !== p.id)); if (s) { this.strike(p, s.a, s.p); if (this.rnd() < 0.05) this.send(null, { t: 'e', id: p.id, i: Math.floor(this.rnd() * 4) }); }
  }
}
export { ITEMS, INFO, HOLES };
