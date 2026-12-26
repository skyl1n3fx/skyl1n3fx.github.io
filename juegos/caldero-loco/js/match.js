// Árbitro de la cocina. Corre en el navegador del anfitrión y decide todo: pedidos, fuegos, dragón, monedas y tiempos.
import { kitchenOf, COUNT, TIME, R, where, carry, step, pushOut, isVoid, inside, discIn } from './kitchens.js';
import { ING, EMPTY, DOSES, RAW, CHOPPED, BAKED, COAL, isItem, isLiq, isIng, isBowl, ingOf, stateOf, pour, total, worth } from './items.js';
import { deal, work, target, gap, COOK, BURN, CHOP, WASH, DUMP, BAKE, REACH, GRAB, SPEED, DASH_V, DASH_T, DASH_CD, NO } from './rules.js';
import { think, BOT_NAMES } from './bots.js';

export const READY = 4, END = 25, SEATS = 4, BOWLS = 5, FACES = ['\\(^o^)/', '(>_<)', '(・_・)?', '(^_~)b'];
export const MODES = ['coop', 'duelo'];
const r2 = v => Math.round(v * 100) / 100, num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
export const cleanName = n => (String(typeof n === 'string' ? n : '').slice(0, 200).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Cacharro');
// Monedas para 1, 2 y 3 estrellas según la cocina y cuántos cocinan
const PAR = [480, 540, 500, 420, 520, 520], HANDS = [0, 0.4, 0.75, 1, 1.2];
export const goals = (k, n) => [0.45, 0.72, 1].map(v => Math.round(PAR[k] * v * HANDS[Math.max(1, Math.min(4, n))] / 10) * 10);
export const starsFor = (k, n, coins) => goals(k, n).filter(g => coins >= g).length;

export class Match {
  // send(id, msg): id null = a todos. seed: partida a medias tras un relevo
  constructor({ send = () => {}, linger = false, size = 3, rnd = Math.random, kitchen = 0, mode = 'coop', seed = null } = {}) {
    this.send = send; this.rnd = rnd; this.linger = linger; /* sin nadie más esperando, el resultado no tiene prisa */ this.mode = MODES.includes(seed?.mode ?? mode) ? seed?.mode ?? mode : 'coop'; this.size = this.mode === 'duelo' ? SEATS : Math.max(1, Math.min(SEATS, size | 0 || 1));
    this.players = new Map(); this.nextId = 1; this.paused = false; this.t = 0; this.snapAt = 0; this.evs = [];
    this.setup(kitchenOf(seed?.phase === 'end' ? (seed.kitchen + 1) % COUNT : seed?.kitchen ?? kitchen)); this.phase = 'ready'; this.left = READY;
    if (seed) this.restore(seed);
    this.fill();
  }
  setup(K) {
    this.K = K; this.loose = new Map(); this.looseId = 1; this.orders = []; this.orderId = 1; this.orderAt = 0; this.coins = [0, 0]; this.combo = [0, 0]; this.served = [0, 0]; this.lost = 0; this.backs = []; this.dirtySt = new Set(); this.last = [];
    this.st = K.st.map(s => ({ i: s.i, c: s.c, team: s.team, item: s.c === 'w' ? 'w' : null, pr: 0, fire: 0, n: s.c === 'p' ? (K.wash ? BOWLS : -1) : 0, liq: '0000', hot: 0, beat: 0, cd: 0 }));
    this.dragon = this.st.find(s => s.c === 'D') || null; if (this.dragon) this.dragon.n = 0; this.nests = this.st.filter(s => s.c === 'n');
  }
  restore(d) {
    if (!d || typeof d !== 'object' || d.phase !== 'play') return; // si ya había acabado, se abre la siguiente desde cero
    if (Array.isArray(d.st)) d.st.slice(0, 99).forEach(a => { const s = Array.isArray(a) && this.st[a[0]]; if (s) readStation(s, a); });
    if (Array.isArray(d.coins)) this.coins = [0, 1].map(i => (num(d.coins[i], 0, 9999) ? d.coins[i] | 0 : 0));
    if (Array.isArray(d.served)) this.served = [0, 1].map(i => (num(d.served[i], 0, 999) ? d.served[i] | 0 : 0));
    if (Array.isArray(d.orders)) for (const o of d.orders.slice(0, 6)) if (Array.isArray(o) && this.K.menu.includes(o[1]) && num(o[2], 0, 200)) this.orders.push({ id: this.orderId++, c: o[1], left: Math.max(8, o[2]), max: num(o[3], 1, 200) ? o[3] : 70 });
    if (num(d.t, 0, 1e6)) this.t = d.t;
    if (this.K.wash) { const has = this.st.reduce((n, s) => n + (['p', 'r', 'f'].includes(s.c) ? s.n : 0) + (isBowl(s.item) ? 1 : 0), 0), rack = this.st.find(s => s.c === 'p'); rack.n += Math.max(0, BOWLS - has); } // los cuencos que iban en la mano vuelven a la pila
    if (!this.st.some(s => s.item === 'w')) { const h = this.st.find(s => s.c === 'w'); h.item = 'w'; }
    this.phase = 'play'; this.left = num(d.left, 0, TIME) ? Math.max(6, d.left) : 60; this.orderAt = this.t + 3;
  }
  save() { return { kitchen: this.K.id, mode: this.mode, phase: this.phase, left: this.left, t: this.t, coins: this.coins, served: this.served, orders: this.orderList(), st: this.st.map(stationRow) }; }

  // ---------- Gente ----------
  humans() { return [...this.players.values()].filter(p => !p.bot).length; }
  spawnAt(n) { // los sitios de salida: suelo libre repartido por el centro
    const K = this.K, spots = []; for (let y = 1; y < K.h; y++) for (let x = 1; x < K.w - 1; x++) if (K.map[y][x] === '.' && !(K.disc && Math.hypot(x - K.disc.x, y - K.disc.y) < K.disc.r) && !K.st.some(s => s.fly && s.fly.pts.some(p => Math.abs(p[0] - x) < 1 && Math.abs(p[1] - y) < 4))) spots.push([x, y]);
    const want = [[0.25, 0.6], [0.75, 0.6], [0.3, 0.25], [0.7, 0.25]][n % 4], s = spots.sort((a, b) => Math.hypot(a[0] / K.w - want[0], a[1] / K.h - want[1]) - Math.hypot(b[0] / K.w - want[0], b[1] / K.h - want[1]))[0] || [1, 1]; return { x: s[0], y: s[1] };
  }
  add(name, bot, c, from) {
    const seat = from ? from.seat : [0, 1, 2, 3].find(i => ![...this.players.values()].some(p => p.seat === i)) ?? 0;
    const p = { id: this.nextId++, name: cleanName(name), bot, c, seat, team: this.mode === 'duelo' ? seat % 2 : 0, x: 0, y: 0, fx: 0, fy: 1, life: 1, hold: null, use: null, useT: 0, bud: 0.5, dash: 0, cd: 0, tok: 60, emo: 0, tpAt: 0, vote: 0, did: 0, away: 0, fx2: 0 };
    if (from) Object.assign(p, { x: from.x, y: from.y, fx: from.fx, fy: from.fy, hold: from.hold, did: from.did }); else Object.assign(p, this.spawnAt(seat));
    if (bot) p.ai = { wait: 0.4 + this.rnd(), job: null, path: null, at: 0, stuck: 0 };
    this.players.set(p.id, p); return p;
  }
  look() { const used = new Set([...this.players.values()].map(p => p.c)); return [0, 1, 2, 3, 4, 5].find(c => !used.has(c)) ?? 0; }
  join(name, c, seat) {
    if (this.humans() >= SEATS) return null;
    if (!Number.isInteger(c) || c < 0 || c > 5) c = 0;
    const bots = [...this.players.values()].filter(p => p.bot); let old = null;
    if (this.players.size >= Math.max(this.size, this.humans() + 1)) { const hs = [...this.players.values()].filter(p => !p.bot), n = [0, 1].map(t => hs.filter(p => p.team === t).length); old = bots.find(b => b.seat === seat) || (this.mode === 'duelo' && bots.find(b => n[b.team] <= n[1 - b.team])) || bots[0] || null; }
    if (old) this.players.delete(old.id);
    const clash = [...this.players.values()].find(p => p.c === c); if (clash) { if (clash.bot) clash.c = [0, 1, 2, 3, 4, 5].find(i => i !== c && ![...this.players.values()].some(p => p.c === i)) ?? clash.c; else c = this.look(); }
    const p = this.add(name, false, c, old); this.send(p.id, this.hello(p)); this.people(); return p.id;
  }
  leave(id) {
    const p = this.players.get(id); if (!p) return; this.players.delete(id);
    if (this.players.size < this.size) this.add(this.botName(), true, p.c, p); else if (p.hold) this.toss(p, 0, 0, true);
    this.people(); if (this.phase === 'end') this.votes();
  }
  botName() { const used = new Set([...this.players.values()].map(p => p.name)); return BOT_NAMES.filter(n => !used.has(n))[Math.floor(this.rnd() * (BOT_NAMES.length - used.size))] || BOT_NAMES[0]; }
  fill() { while (this.players.size < this.size) this.add(this.botName(), true, this.look()); }
  roster() { return [...this.players.values()].map(p => ({ id: p.id, name: p.name, bot: p.bot ? 1 : 0, c: p.c, team: p.team, seat: p.seat, did: p.did })); }
  people() { this.send(null, { t: 'roster', r: this.roster() }); }
  place(p) { return [p.id, r2(p.x), r2(p.y), r2(p.fx), r2(p.fy), p.life, p.hold]; }
  orderList() { return this.orders.map(o => [o.id, o.c, r2(o.left), r2(o.max)]); }
  hello(p) { return { t: 'hi', id: p ? p.id : 0, ...this.stage() }; }
  stage() { return { kitchen: this.K.id, mode: this.mode, phase: this.phase, left: r2(this.left), at: r2(this.t), size: this.players.size, r: this.roster(), spawn: [...this.players.values()].map(p => this.place(p)), st: this.st.map(stationRow), orders: this.orderList(), coins: this.coins, served: this.served, last: this.last }; }

  // ---------- Mensajes ----------
  recv(id, m) {
    const p = this.players.get(id); if (!p || p.bot || !m || typeof m !== 'object') return; if (p.tok < 1) return; p.tok--; p.away = 0;
    if (m.t === 'r' && this.phase === 'end' && [1, 2].includes(m.v)) { p.vote = m.v; return this.votes(); }
    if (m.t === 'e' && Number.isInteger(m.i) && FACES[m.i]) return this.emote(p, m.i);
    if (this.phase === 'end' || this.paused) return;
    if (m.t === 's') return this.move(p, m);
    if (this.phase !== 'play') return;
    if (m.t === 'g') this.grab(p, m);
    else if (m.t === 'u') { const st = Number.isInteger(m.s) ? this.st[m.s] : null; p.use = m.on ? { s: st ? st.i : -1 } : null; if (!m.on) p.useT = 0; }
    else if (m.t === 'x' && num(m.x, -1.01, 1.01) && num(m.y, -1.01, 1.01)) this.toss(p, m.x, m.y);
    else if (m.t === 'd') this.dash(p);
  }
  move(p, m) {
    if (m.l !== p.life || !num(m.x, -1, 40) || !num(m.y, -1, 40) || !num(m.fx, -1.01, 1.01) || !num(m.fy, -1.01, 1.01)) return;
    const d = Math.hypot(m.x - p.x, m.y - p.y), q = { x: m.x, y: m.y };
    if (this.phase !== 'play' ? d > 0.06 : d > p.bud + 0.05 || pushOut(this.K, this.t, q) > 0.3) { if (this.t > p.tpAt) { p.tpAt = this.t + 0.3; p.life++; this.send(p.id, { t: 'tp', w: this.place(p) }); } return; }
    p.bud -= d; p.x = q.x; p.y = q.y; const f = Math.hypot(m.fx, m.fy); if (f > 0.1) { p.fx = m.fx / f; p.fy = m.fy / f; }
  }
  dash(p) { if (p.cd > 0.2) return false; p.dash = DASH_T; p.cd = DASH_CD; p.bud += DASH_V * DASH_T * 1.3; this.ev('dash', p.id); return true; }
  emote(p, i) { if (this.t < p.emo) return; p.emo = this.t + 1.2; this.send(null, { t: 'e', id: p.id, i }); }
  votes() { const h = [...this.players.values()].filter(p => !p.bot), v = h.filter(p => p.vote); this.send(null, { t: 'r', n: v.length, of: h.length }); if (v.length && v.length === h.length) this.left = Math.min(this.left, 0.4); }

  // ---------- Manos ----------
  ev(...a) { this.evs.push(a); }
  touch(st) { this.dirtySt.add(st.i); }
  grab(p, m = {}) {
    if (p.useT > 0) p.useT = 0; const tol = p.bot ? 0.15 : 0.4;
    let tg = null; if (Number.isInteger(m.s) && this.st[m.s] && gap(this.K, this.K.st[m.s], this.t, p.x, p.y) < REACH + tol) tg = { s: m.s }; else if (Number.isInteger(m.l) && this.loose.has(m.l)) { const l = this.loose.get(m.l); if (!l.fly && Math.hypot(l.x - p.x, l.y - p.y) < GRAB + tol) tg = { l: m.l }; else return false; }
    if (!tg) { if (p.hold && m.s === undefined && m.l === undefined) this.toss(p, 0, 0, true); return !!p.hold; }
    if (tg.l !== undefined) { if (p.hold) return false; const l = this.loose.get(tg.l); this.loose.delete(l.id); p.hold = l.item; this.ev(l.alive ? 'catch' : 'pick', p.id, r2(l.x), r2(l.y)); return true; }
    const st = this.st[tg.s], r = deal(st, p.hold); this.touch(st); if (!r) return false;
    if (r.no) { if (!p.bot) this.ev('no', p.id, st.i, r.no); return false; }
    if (r.serve) return this.serve(p, st);
    if (r.shake) { if (st.cd > 0 || this.loose.size > 20) return false; st.cd = 1.2; this.spawnLive(st); this.ev('shake', p.id, st.i); return true; }
    Object.assign(st, r.set); p.hold = r.hold; this.ev(r.ev, p.id, st.i); p.did++;
    if (r.ev === 'dose' && total(st.liq) === DOSES) this.ev('boil', p.id, st.i);
    if (r.snack) st.n = Math.max(0, st.n - 0.6);
    return true;
  }
  serve(p, st) {
    const team = this.mode === 'duelo' ? p.team : 0; if (this.mode === 'duelo' && st.team !== team) { this.ev('no', p.id, st.i, NO.order); return false; }
    const o = this.orders.filter(q => q.c === p.hold).sort((a, b) => a.left - b.left)[0]; if (!o) { this.ev('no', p.id, st.i, NO.order); return false; }
    const c = this.combo[team] = Math.min(4, this.combo[team] + 1), tip = Math.round(o.left / o.max * 10), coins = worth(o.c) + tip + (c - 1) * 5;
    this.coins[team] += coins; this.served[team]++; p.did += 5; p.hold = null; this.orders.splice(this.orders.indexOf(o), 1); if (this.K.wash) this.backs.push(this.t + 5);
    this.ev('serve', p.id, st.i, coins, c, o.id); this.sendOrders(); this.orderAt = Math.min(this.orderAt, this.t + 2.5); if (p.bot && this.rnd() < 0.4) this.emote(p, this.rnd() < 0.5 ? 0 : 3); return true;
  }
  // Lanzar (o soltar a los pies). Los ingredientes vuelan y buscan la pieza o las manos libres hacia las que apuntas.
  toss(p, x, y, drop = false) {
    const h = p.hold; if (!h) return false; const f = Math.hypot(x, y);
    if (!drop && (!isIng(h) || f < 0.2)) { if (!p.bot) this.ev('no', p.id, -1, NO.plain); return false; }
    p.hold = null; const l = { id: this.looseId++, item: h, x: p.x, y: p.y, z: 0.7, vx: 0, vy: 0, vz: 0, fly: true, by: p.id, age: 0, alive: false, dir: this.rnd() * 6.28, goal: -1, pal: 0 }; this.loose.set(l.id, l);
    if (drop) { const q = { x: p.x + p.fx * 0.55, y: p.y + p.fy * 0.55 }; pushOut(this.K, this.t, q, 0.2); if (Math.hypot(q.x - p.x, q.y - p.y) > 0.9) { q.x = p.x; q.y = p.y; } this.lob(l, q.x, q.y, 0); this.ev('drop', p.id, -1); return true; }
    x /= f; y /= f; let best = 0.86, tx = p.x + x * 3.6, ty = p.y + y * 3.6, tz = 0; const b = { x: 0, y: 0, a: 0 };
    for (const s of this.K.st) { const st = this.st[s.i]; if ('sSrpfwd'.includes(s.c)) continue; const r = deal(st, h); if (!r || r.no || r.ev === 'trash' || (r.ev === 'snack' && st.n < 0.5)) continue; where(this.K, s, this.t + 0.5, b); const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy); if (d > 6 || d < 0.9) continue; const dot = (dx * x + dy * y) / d + (r.ev === 'dose' || r.ev === 'feed' || (r.ev === 'plate') ? 0.05 : s.c === 'k' && stateOf(h) === RAW ? 0.03 : -0.05) - d * 0.006; if (dot > best) { best = dot; tx = b.x; ty = b.y; tz = 0.95; l.goal = s.i; l.pal = 0; } }
    for (const q of this.players.values()) if (q !== p && !q.hold && q.team === p.team) { const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d > 6 || d < 1) continue; const dot = (dx * x + dy * y) / d - 0.02; if (dot > best) { best = dot; tx = q.x; ty = q.y; tz = 0.6; l.goal = -1; l.pal = q.id; } }
    this.lob(l, tx, ty, tz); this.ev('throw', p.id); return true;
  }
  lob(l, x, y, z) { const d = Math.hypot(x - l.x, y - l.y), T = 0.2 + d * 0.085; l.vx = (x - l.x) / T; l.vy = (y - l.y) / T; l.vz = (z - l.z) / T + 13 * T; l.left = T; l.tz = z; }
  spawnLive(st) { const b = where(this.K, this.K.st[st.i], this.t), l = { id: this.looseId++, item: 'i20', x: b.x, y: b.y, z: 1, vx: 0, vy: 0, vz: 0, fly: true, by: 0, age: 0, alive: true, nest: true, dir: this.rnd() * 6.28, goal: -1, pal: 0 }; let q = null; for (let k = 0; k < 12 && !q; k++) { const a = this.rnd() * 6.28, c = { x: b.x + Math.cos(a) * 1.5, y: b.y + Math.sin(a) * 1.5 }; if (inside(this.K, c.x, c.y) && !isVoid(this.K, c.x, c.y) && pushOut(this.K, this.t, { ...c }, 0.2) < 0.05) q = c; } if (!q) return; this.loose.set(l.id, l); this.lob(l, q.x, q.y, 0); }

  // ---------- Tiempo ----------
  tick(dt) {
    if (this.paused) return; dt = Math.min(dt, 0.1); if (!(this.linger && this.phase === 'end' && this.left > 1)) this.left -= dt; if (this.phase !== 'ready') this.t += dt;
    if (this.left <= 0) {
      if (this.phase === 'ready') { this.phase = 'play'; this.left = TIME; this.orderAt = this.t; this.send(null, { t: 'phase', phase: 'play', left: TIME, at: r2(this.t) }); }
      else if (this.phase === 'play') this.finish();
      else { const v = [...this.players.values()].filter(p => p.vote); this.restart(v.filter(p => p.vote === 2).length > v.length / 2 ? 0 : 1); }
    }
    for (const p of this.players.values()) p.tok = Math.min(60, p.tok + 90 * dt);
    if (this.phase === 'play') { this.play(dt); }
    this.snapAt -= dt; if (this.snapAt <= 0) { this.snapAt = Math.max(0, this.snapAt + 1 / 22); this.snap(); }
  }
  finish() {
    this.snap(); this.phase = 'end'; this.left = END; for (const p of this.players.values()) { p.use = null; p.vote = 0; }
    const n = this.players.size; this.last = this.mode === 'duelo' ? [] : [starsFor(this.K.id, n, this.coins[0])]; this.send(null, { t: 'phase', phase: 'end', left: END, at: r2(this.t), coins: this.coins, served: this.served, lost: this.lost, goals: goals(this.K.id, n), r: this.roster() });
  }
  // go: 1 = la cocina siguiente, 0 = repetir
  restart(go = 0) {
    this.setup(kitchenOf((this.K.id + go) % COUNT)); this.t = 0; this.snapAt = 0; this.evs = []; this.phase = 'ready'; this.left = READY;
    for (const p of [...this.players.values()].reverse()) if (p.bot && this.players.size > this.size) this.players.delete(p.id);
    for (const p of this.players.values()) { Object.assign(p, this.spawnAt(p.seat), { fx: 0, fy: 1, hold: null, use: null, useT: 0, vote: 0, did: 0, bud: 0.5, life: p.life + 1, dash: 0, cd: 0 }); if (p.ai) p.ai = { wait: 0.4 + this.rnd(), job: null, path: null, at: 0, stuck: 0 }; }
    this.send(null, { t: 'stage', ...this.stage() });
  }
  snap() {
    const m = { t: 'w', at: r2(this.t), left: r2(this.left), p: [...this.players.values()].map(p => [p.id, r2(p.x), r2(p.y), r2(p.fx), r2(p.fy), (p.dash > 0 ? 1 : 0) | (p.working ? 2 : 0) | (p.use && p.hold === 'w' ? 4 : 0), p.hold]), l: [...this.loose.values()].map(l => [l.id, l.item, r2(l.x), r2(l.y), r2(l.z), l.alive ? 1 : 0]) };
    if (this.dirtySt.size) { m.st = [...this.dirtySt].map(i => stationRow(this.st[i])); this.dirtySt.clear(); }
    if (this.evs.length) { m.ev = this.evs; this.evs = []; }
    if (this.phase !== 'end') m.c = this.coins; this.send(null, m);
  }
  sendOrders() { this.send(null, { t: 'o', o: this.orderList(), c: this.coins, k: this.combo }); }

  play(dt) {
    const K = this.K, all = [...this.players.values()];
    for (const p of all) {
      p.cd = Math.max(0, p.cd - dt); p.dash = Math.max(0, p.dash - dt); const x = p.x, y = p.y;
      if (p.ai) { think(this, p, dt); }
      else { p.away += dt; p.bud = Math.min(p.dash > 0 ? 3.2 : 1.6, p.bud + (SPEED * 1.15 + (K.disc ? 3 : 0)) * dt); if (p.away > 0.5) { carry(K, this.t, dt, p); pushOut(K, this.t, p); if (Math.hypot(p.x - x, p.y - y) > 0.02) p.bud += Math.hypot(p.x - x, p.y - y); } }
      this.using(p, dt);
    }
    // Los bots se apartan de la gente
    for (const p of all) if (p.ai) for (const q of all) if (q !== p) { const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy); if (d < 0.6) step(K, this.t, 0, Object.assign(p, { x: p.x + (d ? dx / d : 0.5) * (0.6 - d) * 0.35, y: p.y + (d ? dy / d : 0.5) * (0.6 - d) * 0.35 }), 0, 0); }
    for (const s of this.st) this.station(s, dt);
    for (const l of [...this.loose.values()]) this.thing(l, dt);
    for (let i = this.backs.length; i--;) if (this.t > this.backs[i]) { this.backs.splice(i, 1); const r = this.st.find(s => s.c === 'r'); if (r) { r.n++; this.touch(r); this.ev('back', 0, r.i); } }
    // Pedidos
    for (const o of [...this.orders]) if ((o.left -= dt) <= 0) { this.orders.splice(this.orders.indexOf(o), 1); this.lost++; this.combo = [0, 0]; if (this.mode !== 'duelo') this.coins = this.coins.map(c => Math.max(0, c - 10)); this.ev('late', 0, -1, o.id); this.sendOrders(); }
    const cap = Math.min(K.max, 1 + all.length + (this.t > 15 ? 1 : 0));
    if (this.t >= this.orderAt && this.orders.length < cap && this.left > 12) {
      const pool = K.menu.filter(c => this.t > 25 || worth(c) <= 35), free = pool.filter(c => !this.orders.some(o => o.c === c)); const l = free.length ? free : pool, max = 70 + (all.length < 3 ? 25 : 0) - Math.min(12, this.t / 12);
      this.orders.push({ id: this.orderId++, c: l[Math.floor(this.rnd() * l.length)], left: max, max }); this.orderAt = this.t + (this.orders.length < 2 ? 4 : K.every * (all.length < 3 ? 1.4 : 1)); this.ev('order', 0, -1, this.orderId - 1); this.sendOrders();
    }
  }
  using(p, dt) {
    p.working = false; if (!p.use) return; const s = p.use.s, st = this.st[s];
    if (p.hold === 'w') { // regadera: apaga todo lo que arde delante
      const b = { x: 0, y: 0, a: 0 }; for (const q of this.st) if (q.fire > 0) { where(this.K, this.K.st[q.i], this.t, b); const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy); if (d < 2.6 && (dx * p.fx + dy * p.fy) / (d || 1) > 0.35) { q.fire = q.fire - dt * 1.1; if (q.fire <= 0) { q.fire = 0; q.beat = 0; p.did += 2; this.ev('out', p.id, q.i); } this.touch(q); } }
      return;
    }
    const w = work(st, p.hold); if (!w || gap(this.K, this.K.st[s], this.t, p.x, p.y) > REACH + 0.3) { p.useT = 0; return; }
    p.working = true; const was = Math.floor(p.useT / 0.2); p.useT += dt; if (Math.floor(p.useT / 0.2) !== was || p.useT === dt) this.ev(w === 'chop' ? 'cut' : w === 'wash' ? 'rub' : 'pour', p.id, s); this.touch(st);
    if (w === 'chop') { if ((st.pr += dt / CHOP * (p.bot ? 0.6 : 1)) >= 1) { st.pr = 0; st.item = st.item.slice(0, 2) + CHOPPED; p.useT = 0; p.did++; this.ev('chopped', p.id, s); } }
    else if (w === 'wash') { if ((st.pr += dt / WASH * (p.bot ? 0.7 : 1)) >= 1) { st.pr = 0; st.n--; p.useT = 0; p.did++; const k = this.st.find(q => q.c === 'p'); k.n++; this.touch(k); this.ev('clean', p.id, k.i); } }
    else if (p.useT > (st.pr >= 2 ? DUMP * 1.4 : DUMP)) { st.liq = '0000'; st.pr = 0; p.useT = 0; this.ev('dumped', p.id, s); }
  }
  ignite(st) { if (st.fire > 0 || 'dDsSxn012345w'.includes(st.c) || this.st.filter(s => s.fire > 0).length >= 6) return false; st.fire = 0.35; st.beat = 0; this.touch(st); this.ev('fire', 0, st.i); return true; }
  station(st, dt) {
    if (st.cd > 0) st.cd -= dt;
    if (st.c === 'o' && total(st.liq) === DOSES && st.pr < 2 && !st.fire) {
      const a = st.pr; st.pr += dt / (a < 1 ? COOK : BURN); if (Math.floor(st.pr * 25) !== Math.floor(a * 25)) this.touch(st);
      if (a < 1 && st.pr >= 1) { st.pr = 1; this.ev('done', 0, st.i); } if (a < 2 && st.pr >= 2) { st.pr = 2; this.ev('burnt', 0, st.i); this.ignite(st); this.touch(st); }
    }
    if (st.fire > 0) {
      const a = st.fire; st.fire = Math.min(1, st.fire + dt * 0.25); st.beat += dt; if (Math.floor(a * 10) !== Math.floor(st.fire * 10)) this.touch(st);
      if (st.fire >= 1 && isIng(st.item) && stateOf(st.item) !== COAL) { st.item = st.item.slice(0, 2) + COAL; this.touch(st); }
      if (st.beat > 7) { st.beat = 0; const me = this.K.st[st.i], l = this.st.filter(q => { const k = this.K.st[q.i]; return !q.fire && Math.hypot(k.x - me.x, k.y - me.y) < 1.1; }); if (l.length && this.rnd() < 0.8) this.ignite(l[Math.floor(this.rnd() * l.length)]); }
    }
    if (st.c === 'D') {
      const n = st.n; if (st.item && stateOf(st.item) === RAW) { st.pr += dt / BAKE; st.n = Math.max(0, st.n - dt * 0.05); if (Math.floor(st.pr * 25) !== Math.floor((st.pr - dt / BAKE) * 25)) this.touch(st); if (st.pr >= 1) { st.pr = 0; st.hot = 0; st.item = 'i5' + BAKED; this.touch(st); this.ev('baked', 0, st.i); } }
      else { st.hot += dt; st.n += dt * (st.item ? (st.hot > 6 ? 0.1 : 0.02) : this.t > 20 ? 0.014 : 0); }
      if (Math.floor(st.n * 20) !== Math.floor(n * 20)) this.touch(st); if (n < 0.75 && st.n >= 0.75) this.ev('growl', 0, st.i);
      if (st.n >= 1) { st.n = 0.25; st.hot = 0; if (st.item) { st.item = null; st.pr = 0; } this.touch(st); this.ev('roar', 0, st.i); const l = this.st.filter(q => '#kop'.includes(q.c) && !q.fire); for (let k = 0; k < 3 && l.length; k++) this.ignite(l.splice(Math.floor(this.rnd() * l.length), 1)[0]); }
    }
    if (st.c === 'n') { st.beat -= dt; if (st.beat <= 0) { st.beat = 2.5; if ([...this.loose.values()].filter(l => l.item === 'i20').length < 3) this.spawnLive(st); } }
    // Lo crudo no se queda quieto en la encimera
    if ((st.c === '#' || st.c === 'T') && isIng(st.item) && stateOf(st.item) === RAW && ING[ingOf(st.item)].runs && !st.fire) { st.hot += dt; if (st.hot > 9) { st.hot = 0; const b = where(this.K, this.K.st[st.i], this.t), l = { id: this.looseId++, item: st.item, x: b.x, y: b.y, z: 1, vx: 0, vy: 0, vz: 0, fly: true, by: 0, age: 0, alive: true, dir: 0, goal: -1, pal: 0 }; for (let k = 0; k < 16; k++) { const a = this.rnd() * 6.28, c = { x: b.x + Math.cos(a) * 1.3, y: b.y + Math.sin(a) * 1.3 }; if (inside(this.K, c.x, c.y) && !isVoid(this.K, c.x, c.y) && pushOut(this.K, this.t, { ...c }, 0.2) < 0.05) { st.item = null; this.loose.set(l.id, l); this.lob(l, c.x, c.y, 0); this.touch(st); this.ev('escape', 0, st.i, +ingOf(l.item)); break; } } } } else if (st.c === '#' || st.c === 'T') st.hot = 0;
  }
  thing(l, dt) {
    const K = this.K; l.age += dt;
    if (l.fly) {
      l.x += l.vx * dt; l.y += l.vy * dt; l.vz -= 26 * dt; l.z += l.vz * dt; l.left -= dt;
      if (l.pal && l.left < 0.12) { const q = this.players.get(l.pal); if (q && !q.hold && Math.hypot(q.x - l.x, q.y - l.y) < 0.9) { this.loose.delete(l.id); q.hold = l.item; this.ev('caught', q.id); return; } }
      if (l.left > 0) return; l.fly = false;
      if (l.goal >= 0) { const st = this.st[l.goal], r = deal(st, l.item); if (r && !r.no && gap(K, K.st[l.goal], this.t, l.x, l.y) < 0.6 && r.hold === null) { this.loose.delete(l.id); Object.assign(st, r.set); this.touch(st); this.ev(r.ev, l.by, st.i); if (r.ev === 'dose' && total(st.liq) === DOSES) this.ev('boil', l.by, st.i); if (r.snack) st.n = Math.max(0, st.n - 0.6); return; } }
      if (isVoid(K, l.x, l.y) || !inside(K, l.x, l.y)) return this.sink(l);
      const over = K.st.find(s => gap(K, s, this.t, l.x, l.y) < 0.05); // cayó encima de algo donde no cabe: rebota al suelo
      if (over) { const st = this.st[over.i], r = isIng(l.item) || isBowl(l.item) || l.item === 'w' ? deal(st, l.item) : null; if (r && !r.no && r.hold === null && !r.serve) { this.loose.delete(l.id); Object.assign(st, r.set); this.touch(st); this.ev(r.ev, l.by, st.i); return; } const q = { x: l.x, y: l.y }; pushOut(K, this.t, q, 0.25); if ((l.hops = (l.hops || 0) + 1) < 4) { l.fly = true; l.goal = -1; l.pal = 0; l.z = 0.9; this.lob(l, q.x, q.y, 0); return; } }
      l.z = 0; l.age = 0; this.ev('land', 0, -1, r2(l.x), r2(l.y)); return;
    }
    const q = isIng(l.item) ? ING[ingOf(l.item)] : null, runs = q && stateOf(l.item) === RAW ? q.runs : 0; carry(K, this.t, dt, l);
    if (runs && l.age > 0.7) {
      l.alive = true; let nx = 0, ny = 0; for (const p of this.players.values()) { const dx = l.x - p.x, dy = l.y - p.y, d = Math.hypot(dx, dy); if (d < 2.1 && !p.hold) { nx += dx / d / d; ny += dy / d / d; } }
      if (nx || ny) { const a = Math.atan2(ny, nx); let da = ((a - l.dir + 9.42) % 6.283) - 3.1416; l.dir += da * Math.min(1, dt * 9); l.go = 1; } else { if ((l.turn = (l.turn || 0) - dt) < 0) { l.turn = 0.5 + this.rnd() * 1.3; l.dir += (this.rnd() - 0.5) * 2.6; l.go = this.rnd() < 0.7 ? 0.45 : 0; } }
      const x = l.x, y = l.y, v = runs * (l.go || 0); l.x += Math.cos(l.dir) * v * dt; l.y += Math.sin(l.dir) * v * dt; if (pushOut(K, this.t, l, 0.22) > 0.001 || Math.hypot(l.x - x, l.y - y) < v * dt * 0.4) l.dir += dt * 8 * (l.id % 2 ? 1 : -1);
      if (!l.nest && l.age > 22) { this.loose.delete(l.id); this.ev('gone', 0, -1, r2(l.x), r2(l.y)); return; }
    } else pushOut(K, this.t, l, 0.2);
    if (!runs && isIng(l.item) && l.age > 30) { this.loose.delete(l.id); this.ev('gone', 0, -1, r2(l.x), r2(l.y)); }
    if (l.item === 'i20' && this.loose.size > 24) this.loose.delete(l.id);
  }
  sink(l) { this.loose.delete(l.id); this.ev('gone', 0, -1, r2(l.x), r2(l.y)); if (l.item === 'w') { const h = this.st.find(s => s.c === 'w'); h.item = 'w'; this.touch(h); } else if (isBowl(l.item) && this.K.wash) this.backs.push(this.t + 2); else if (l.item[0] === 'd') for (let i = 0; i < +l.item[1]; i++) this.backs.push(this.t + 2); }
}
// Estado de una pieza en una fila corta: [i, objeto, líquido, avance, fuego, n]
export const stationRow = s => [s.i, s.item, s.liq, r2(s.pr), r2(s.fire), r2(s.n)];
export function readStation(s, a) {
  if (a[1] === null || isItem(a[1])) s.item = a[1]; if (isLiq(a[2])) s.liq = a[2]; if (num(a[3], 0, 2)) s.pr = a[3]; if (num(a[4], 0, 1)) s.fire = a[4]; if (num(a[5], -1, 99)) s.n = a[5];
}
export { target, EMPTY, pour, ING };
