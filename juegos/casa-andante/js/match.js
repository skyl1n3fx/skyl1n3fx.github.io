// La función completa: sala, tres regiones, votación y final. Corre en el navegador del anfitrión y valida todo lo que llega.
import { SIZE, FY, FX, ST, STATIONS, UPS, LEVELS, SKINS, BOT_NAMES, REGIONS, clamp, cleanName } from './data.js';
import { World } from './world.js'; import { newCrew, stepCrew, route, RUN } from './crew.js'; import { order } from './bots.js';
export { cleanName };
export const VOTE_T = 18, END_T = 25;
const fin = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
export const freshStats = () => ({ coal: 0, kill: 0, hits: 0, fix: 0, douse: 0, loot: 0, block: 0 });
const cleanSkin = c => (Number.isInteger(c) && c >= 0 && c < SKINS.length ? c : 0);

export class Match {
  // send(id, msg): id null = a todos. hold: sin nadie más esperando, la votación y el final no corren contra el reloj. seed: para seguir el viaje tras un relevo de anfitrión
  constructor({ send = () => {}, lobby = false, level = 1, rnd = Math.random, seed = null, hold = false } = {}) {
    this.hold = hold; this.send = send; this.rnd = rnd; this.ps = new Map(); this.nextId = 1; this.t = 0; this.snapAt = 0; this.level = level; this.no = 0; this.host = 0;
    this.crew = Array.from({ length: SIZE }, (_, i) => { const c = newCrew(i); this.toBot(c, i); return c; }); this.names();
    this.open(lobby ? 'sala' : 'viaje', seed);
  }
  toBot(c, i) { Object.assign(c, { bot: true, pid: 0, order: null, job: undefined, ai: null, s: c.s || freshStats() }); const used = new Set(this.crew?.filter(o => o !== c).map(o => o.c)); c.c = used.has(c.c) || c.c === undefined ? [...Array(SKINS.length).keys()].map(k => (k + (i || 0)) % SKINS.length).find(k => !used.has(k)) ?? 0 : c.c; c.name = BOT_NAMES[c.c]; }
  names() { this.crew.forEach(c => { if (c.bot) c.name = BOT_NAMES[c.c]; }); }
  humans() { return this.ps.size; }

  open(phase, seed = null) { // arranca un viaje nuevo, o la espera en la sala
    this.no++; this.ph = phase; this.ups = []; this.votes = new Map(); this.opts = []; this.res = null; this.left = 0; this.secs = 0;
    for (const c of this.crew) { c.s = freshStats(); c.order = null; c.ready = false; c.carry = 0; c.stun = 0; if (c.bot) { c.st = -1; c.lad = -1; c.y = FY[c.fl]; } }
    const o = { seed: Math.floor(this.rnd() * 1e9), level: this.level, people: this.humans(), rnd: this.rnd, crew: this.crew };
    if (seed) { this.ph = 'viaje'; this.ups = seed.ups; this.secs = seed.secs; Object.assign(o, seed, { people: this.humans() }); }
    this.w = new World(o); if (seed) this.w.house.coal = Math.max(this.w.house.coal, seed.coal || 0); if (phase === 'sala' && !seed) this.w.road = [];
    this.tell();
  }
  begin() { if (this.ph === 'sala') { this.open('viaje'); } }

  // ---------- Personas ----------
  join(name, skin) {
    const seat = this.crew.filter(c => c.bot).sort((a, b) => (a.st >= 0) - (b.st >= 0))[0]; if (!seat) return null;
    const id = this.nextId++; Object.assign(seat, { bot: false, pid: id, name: cleanName(name), c: cleanSkin(skin), order: null, st: -1, lad: -1, y: FY[seat.fl], vx: 0, vy: 0, gr: true, mv: 0, hold: 0, cr: 0, stun: 0, bud: 60, ready: false });
    this.ps.set(id, { id, c: seat, tok: 60, fixAt: 0, callAt: 0 }); if (!this.host) this.host = id; this.undupe(seat); this.w.setPeople(this.humans());
    this.send(id, { t: 'hi', id, ...this.full() }); this.tell(); return id;
  }
  undupe(me) { const used = new Set(this.crew.map(c => c.c)); for (const c of this.crew) if (c !== me && c.bot && c.c === me.c) { const k = [...SKINS.keys()].find(k => !used.has(k)); if (k !== undefined) { c.c = k; used.add(k); c.name = BOT_NAMES[k]; } } }
  leave(id) { const p = this.ps.get(id); if (!p) return; this.ps.delete(id); this.toBot(p.c); Object.assign(p.c, { lad: -1, y: FY[p.c.fl], gr: true, stun: 0, mv: 0, hold: 0, cr: 0 }); this.votes.delete(id); this.w.setPeople(this.humans()); this.tell(); if (this.ph === 'voto') this.tally(); if (this.ph === 'fin') this.again(); }

  full() {
    const w = this.w; return { ph: this.ph, no: this.no, r: w.r, seed: w.seed, lvl: this.level, left: r1(this.left), ups: this.ups, opts: this.opts, host: this.host, hold: this.hold ? 1 : 0, people: this.humans(), res: this.res, sala: !!this.lobbyRoom,
      crew: this.crew.map(c => ({ id: c.pid, name: c.name, bot: c.bot ? 1 : 0, c: c.c, ready: c.ready ? 1 : 0, vote: this.votes.get(c.pid) ?? -1 })) };
  }
  tell() { this.send(null, { t: 'st', ...this.full() }); }

  // Todo lo que llega de otros navegadores pasa por aquí: tipos, rangos, frecuencia y velocidad.
  recv(id, m) {
    const p = this.ps.get(id); if (!p || !m || typeof m !== 'object') return; if (p.tok < 1) return; p.tok--; const c = p.c, w = this.w;
    if (m.t === 's') {
      if (!fin(m.x, -400, 400) || !fin(m.y, -600, 20) || !Number.isInteger(m.fl) || m.fl < 0 || m.fl > 3 || !Number.isInteger(m.lad) || m.lad < -1 || m.lad > 2) return;
      if (m.lad < 0 ? m.y > FY[m.fl] + 4 || m.y < FY[m.fl] - 160 : m.fl !== m.lad && m.fl !== m.lad + 1 || m.y > FY[m.lad] + 4 || m.y < FY[m.lad + 1] - 4) return; // la altura tiene que ser la de ese piso o esa escalera
      if (fin(m.aim, -4, 4)) c.aim = m.aim; c.hold = m.hold ? 1 : 0; c.mv = m.mv > 0 ? 1 : m.mv < 0 ? -1 : 0; c.cr = m.cr ? 1 : 0; c.f = m.f < 0 ? -1 : 1;
      if (c.st >= 0) return; const d = Math.hypot(m.x - c.x, m.y - c.y);
      if (d > c.bud || m.x < FX[m.fl][0] - 1 || m.x > FX[m.fl][1] + 1) { if (this.t > p.fixAt) { p.fixAt = this.t + .35; this.send(id, { t: 'fix', x: r1(c.x), y: r1(c.y), fl: c.fl }); } return; }
      c.bud -= d; Object.assign(c, { x: m.x, y: m.y, fl: m.fl, lad: m.lad, vx: fin(m.vx, -900, 900) ? m.vx : 0, gr: m.lad < 0 && m.y >= FY[m.fl] - 1, stun: 0 });
    } else if (m.t === 'a' || m.t === 'p') { if (this.ph === 'viaje' || this.ph === 'sala') m.t === 'a' ? w.act(c) : w.press(c); }
    else if (m.t === 'call') { if (!Number.isInteger(m.s) || m.s < 0 || m.s > 5 || this.t < p.callAt) return; p.callAt = this.t + .35; w.E('call', c.slot, m.s); if (this.ph === 'viaje' || this.ph === 'sala') { const b = order(w, m.s, id); if (b) w.E('ack', b.slot, m.s); } }
    else if (m.t === 'vote') { if (this.ph !== 'voto' || !Number.isInteger(m.i) || this.opts[m.i] === undefined) return; this.votes.set(id, m.i); this.tally(); }
    else if (m.t === 'ready') { if (this.ph !== 'fin') return; c.ready = true; this.again(); }
    else if (m.t === 'skin') { const k = cleanSkin(m.c); if (this.t < (p.skinAt || 0) || k === c.c) return; p.skinAt = this.t + .4; c.c = k; this.undupe(c); this.tell(); }
    else if (id === this.host && this.ph === 'sala') { if (m.t === 'go') this.begin(); else if (m.t === 'lvl' && LEVELS[m.v]) { this.level = m.v; this.w.level = m.v; this.tell(); } }
    else if (m.t === 'lvl' && id === this.host && this.ph === 'fin' && LEVELS[m.v]) { this.level = m.v; this.tell(); }
  }
  tally() { const n = this.humans(); if (n && this.votes.size >= n) this.left = Math.min(this.left, 1.4); this.tell(); }
  again() { const h = [...this.ps.values()]; if (h.length && h.every(p => p.c.ready)) this.left = Math.min(this.left, .4); this.tell(); }

  tick(dt) {
    this.t += dt; const w = this.w; for (const p of this.ps.values()) { p.tok = Math.min(60, p.tok + 50 * dt); p.c.bud = Math.min(170, p.c.bud + RUN * 1.75 * dt); }
    if (this.ph === 'viaje') {
      this.secs += dt; w.tick(dt);
      if (w.lost) this.finish(false); else if (w.won) { if (w.r === REGIONS.length - 1) this.finish(true); else this.ballot(); }
    } else {
      if (this.ph === 'sala') { const h = w.house; h.hp = h.max; h.steam = Math.max(40, h.steam); h.coal = Math.max(8, h.coal); for (const c of this.crew) { c.cool -= dt; c.inv -= dt; } w.t += dt; w.walk(dt); w.stations(dt); w.stepShots(dt); w.stepNet(dt); if (h.x > 9000) h.x = 500; this.idle(dt); }
      else { if (!(this.hold && this.left > 1.4)) this.left -= dt; const fiesta = this.ph === 'fin' && this.res.win; for (const c of this.crew) { c.cool -= dt; if (c.bot) stepCrew(c, { x: 0, jump: fiesta && this.rnd() < dt * 1.6 }, dt); } if (this.left <= 0) this.ph === 'voto' ? this.next() : this.open(this.humans() || !this.lobbyRoom ? 'viaje' : 'sala'); }
    }
    if (this.t >= this.snapAt) { this.snapAt = Math.max(this.t, this.snapAt + 1 / 20); this.send(null, this.snap()); }
  }
  idle(dt) { // en la sala los bots pasean, y van donde se les señala
    for (const c of this.crew) if (c.bot) {
      const w = this.w, o = c.order; if (o && w.t < o.until) {
        const S = STATIONS[o.s], at = S.seat && w.at(o.s); if (at && !at.bot) { c.order = null; continue; } if (c.st >= 0 && c.st !== o.s) c.st = -1;
        if (c.st >= 0) { c.mv = c.st === ST.patas ? 1 : 0; c.hold = c.st === ST.canon ? 1 : 0; if (c.st !== ST.patas) c.aim = .8 + Math.sin(w.t * .9) * .5; continue; }
        stepCrew(c, route(c, S.f, S.x), dt); if (S.seat && c.fl === S.f && c.lad < 0 && Math.abs(c.x - S.x) < 20) w.act(c); continue;
      }
      c.mv = c.hold = 0; c.wt = (c.wt || 0) - dt; if (c.wt < 0) { c.wt = 1.5 + this.rnd() * 3; c.wx = this.rnd() < .5 ? 0 : (this.rnd() - .5) * 2; } c.st = -1; stepCrew(c, { x: (c.wx || 0) * .5 }, dt); }
  }
  ballot() {
    this.w.umb.open = false; this.w.crew.forEach(c => { c.st = -1; c.carry = 0; c.hold = c.mv = c.cr = 0; }); const pool = UPS.map((_, i) => i).filter(i => !this.ups.includes(UPS[i].key)); this.opts = []; while (this.opts.length < 3 && pool.length) this.opts.push(pool.splice(Math.floor(this.rnd() * pool.length), 1)[0]);
    this.votes.clear(); this.ph = 'voto'; this.left = this.humans() ? VOTE_T : 1; this.tell();
  }
  next() {
    const n = this.opts.map((_, i) => [...this.votes.values()].filter(v => v === i).length), top = Math.max(...n), win = n.map((v, i) => i).filter(i => n[i] === top), i = this.opts[win[Math.floor(this.rnd() * win.length)]], key = UPS[i].key, w = this.w;
    this.ups.push(key); w.ups.add(key); if (key === 'vigas') { w.house.max += 30; w.house.hp += 30; } w.house.hp = Math.min(w.house.max, w.house.hp + 30); w.house.steam = Math.max(60, w.house.steam);
    w.fire.fill(0); w.leak.fill(0); this.opts = []; this.votes.clear(); this.ph = 'viaje'; this.left = 0; w.start(w.r + 1); w.E('heal', 30); this.last = key; this.tell();
  }
  finish(win) {
    const w = this.w; w.umb.open = false; w.crew.forEach(c => { c.st = -1; c.hold = c.mv = c.cr = 0; c.ready = false; }); this.ph = 'fin'; this.left = END_T;
    this.res = { win: win ? 1 : 0, r: w.r, p: Math.round((w.r + (w.boss ? .9 + .1 * (1 - w.boss.hp / w.boss.max) : w.prog() * .9)) / REGIONS.length * 100), secs: Math.round(this.secs), stars: w.stars, hp: Math.ceil(w.house.hp), boss: w.boss ? 1 : 0, s: w.crew.map(c => ['coal', 'kill', 'hits', 'fix', 'douse', 'loot', 'block'].map(k => c.s[k])) };
    this.tell();
  }

  snap() {
    const w = this.w, h = w.house, b = w.boss, ev = w.ev.splice(0, 80); w.ev.length = 0;
    return { t: 'w', at: r2(this.t), left: r1(this.ph === 'viaje' ? this.secs : this.left), h: [r1(h.x), r1(h.vx), r1(h.y), r2(h.cr), r1(h.hp), h.max, r1(h.steam), h.coal, r1(w.storm - h.x), w.stars, r1(w.fallT), w.wet ? 1 : 0],
      c: w.crew.map(c => [r1(c.x), r1(c.y), c.f, c.fl, c.lad, c.st, c.carry, c.n, r2(c.aim), c.stun > 0 ? 1 : 0, c.mv, c.hold, Math.round(c.vx || 0), c.order && w.t < c.order.until ? c.order.s : -1]),
      e: w.foes.map(f => [f.id, f.k, Math.round(f.x), Math.round(f.y), f.hp, f.m, f.stun > 0 ? 1 : 0, Math.round(f.vx)]), p: w.shots.map(s => [s.id, s.k, Math.round(s.x), Math.round(s.y), Math.round(s.vx), Math.round(s.vy), r2(s.t)]), l: w.loot.map(l => [l.id, l.k, Math.round(l.x), Math.round(l.y)]),
      f: w.fire.map(r1), k: w.leak, u: [r2(w.umb.a), w.umb.open ? 1 : 0, r2(Math.max(0, w.umb.cd))], n: [w.net.s, Math.round(w.net.x), Math.round(w.net.y)], g: w.has('gato') ? [Math.round(w.cat.x), w.cat.fl ?? 1, w.cat.m, w.cat.f] : null,
      b: b ? [b.k, Math.round(b.x), Math.round(b.y), r1(b.hp), b.max, b.mode, b.atk, r2(b.t), r2(b.T), Math.round(b.ax || 0)] : null, w: w.road.filter(f => f.done || f.k === 'wall').map(f => [w.road.indexOf(f), f.done, f.hp]), ev };
  }
  heir() { return heirOf(this.full(), this.snap()); }
}
// Lo mínimo para que otra persona siga el viaje si se va el anfitrión
export function heirOf(st, s) {
  if (!st || !s || st.ph === 'sala') return st ? { lobby: true, level: st.lvl } : null; if (st.ph === 'fin') return { level: st.lvl }; const vote = st.ph === 'voto', r = Math.min(REGIONS.length - 1, st.r + (vote ? 1 : 0));
  return { level: st.lvl, seed: { seed: st.seed, region: r, x: vote ? 0 : clamp(s.h[0], 0, REGIONS[r].len), hp: Math.max(25, s.h[4]), ups: [...st.ups], stars: s.h[9], coal: s.h[7], boss: !vote && !!s.b, secs: st.ph === 'viaje' ? s.left : 0 } };
}
export { stepCrew, ST, STATIONS };
