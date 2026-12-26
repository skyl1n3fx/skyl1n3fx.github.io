// Árbitro de la carrera. Corre en el navegador del anfitrión: vueltas, posiciones, objetos, golpes y bots.
import { Track, LAPS, clamp } from './track.js';
import { newBoat, step, hit, give, rescue, bump, wake, VBOOST } from './physics.js';
import { newBrain, drive } from './ai.js';
import { bigState, BIG } from './waves.js';

export const SIZE = 8, GRID = 6, END = 14, GRACE = 30, CHARS = 8;
export const ITEMS = ['pato', 'jabon', 'burbuja', 'ola', 'destapador'];
export const CHAR_NAMES = ['Doña Espuma', 'Buzo Benito', 'Nutria Nacha', 'Rana Renata', 'Don Bigote', 'Gata Tina', 'Pulpo Paco', 'Pingüino Íñigo'];
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi;
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
export const cleanName = n => (String(n ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, 14) || 'Sin nombre');
const cleanChar = c => (Number.isInteger(c) && c >= 0 && c < CHARS ? c : 0);
let shared = null; export const theTrack = () => shared || (shared = new Track());

export class Race {
  // send(id, msg): id null = a todos
  // solo: contrarreloj, una tina sin objetos ni rivales
  constructor({ send = () => {}, rnd = Math.random, lobby = false, laps = LAPS, solo = false } = {}) {
    this.solo = solo; this.send = send; this.rnd = rnd; this.tr = theTrack(); this.laps = laps;
    this.ps = new Map(); this.nextId = 1; this.t = 0; this.snapAt = 0; this.no = 0; this.entId = 1;
    const cs = this.shuffle([...Array(CHARS).keys()]);
    for (let i = 0; i < (solo ? 1 : SIZE); i++) this.add(null, cs[i], true);
    this.reset(lobby ? 'lobby' : 'grid');
  }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  humans() { let n = 0; for (const p of this.ps.values()) if (!p.bot) n++; return n; }

  add(name, c, bot) { const p = { id: this.nextId++, bot }; this.ps.set(p.id, p); this.dress(p, name, c, bot); return p; }
  dress(p, name, c, bot) { p.bot = bot; p.c = c; p.owed = null; p.name = bot ? CHAR_NAMES[c] : this.unique(cleanName(name), p); p.ai = bot ? newBrain(this.rnd, 0.15 + this.rnd() * 0.85) : null; p.tok = 90; p.fixAt = 0; p.meAt = 0; p.seen = this.t; }

  unique(name, me) { // dos personas con el mismo nombre: la segunda pasa a ser «Ana 2»
    const used = new Set([...this.ps.values()].filter(p => p !== me && (!p.bot || p.owed)).map(p => p.name.toLowerCase())); let n = name;
    for (let k = 2; used.has(n.toLowerCase()); k++) n = name.slice(0, 13 - String(k).length).trimEnd() + ' ' + k; return n;
  }
  ready(p, g, prog) { p.b = newBoat(g); p.prog = prog; p.fin = 0; p.item = null; p.itemAt = 0; p.sh = 0; p.inv = 0; p.bud = 12; p.fl = 0; p.lapT = this.t; }

  reset(phase) {
    this.phase = phase; this.left = phase === 'lobby' ? 0 : this.solo ? 4.4 : GRID; this.no++; this.over = 0;
    this.boxes = this.tr.boxes.map(() => (this.solo ? Infinity : 0)); for (const p of this.ps.values()) if (p.owed) this.dress(p, null, p.c, true); this.soaps = []; this.ducks = []; this.bigs = []; this.results = [];
    this.shuffle([...this.ps.values()]).sort((a, b) => (b.bot ? 1 : 0) - (a.bot ? 1 : 0)).forEach((p, i) => {
      const g = this.tr.grid(i); this.ready(p, g, g.prog); p.slot = i; p.seen = this.t + GRID;
      if (p.ai) { p.ai.dr = 0; p.ai.cut = p.ai.cutAt = -1; p.ai.skill = clamp(p.ai.skill, 0.1, 1); }
    });
  }

  // Relevo: quien toma la sala sigue la carrera donde iba. A cada persona se le guarda su tina hasta que vuelva a conectarse.
  restore(L) {
    if (!L || L.phase !== 'race' || this.solo || L.ps.length !== SIZE) return false; const T = this.tr, host = Math.min(...L.ps.filter(o => !o.bot).map(o => o.id));
    this.ps.clear(); this.phase = 'race'; this.t = L.t; this.t0 = Math.min(L.t0, L.t); this.no = L.no; this.left = 0; this.snapAt = 0; this.soaps = []; this.ducks = []; this.bigs = []; this.boxes = T.boxes.map(() => 0);
    for (const o of L.ps) {
      const p = { id: o.id, bot: true }; this.ps.set(p.id, p); this.dress(p, null, o.c, true); if (!o.bot && o.id !== host) { p.name = o.name; p.owed = { name: o.name, until: this.t + 25 }; }
      const [x, y, z, yaw, vx, vy, vz] = o.b, l = T.locate(x, z, null, {}), s = l.s, g = T.wrap(s - T.start), prog = clamp(o.prog + T.delta(T.wrap(o.prog), g), -60, this.laps * T.len + 60);
      this.ready(p, { x, y, z, yaw, s }, prog); Object.assign(p.b, { vx, vy, vz }); if (l.m < -2) rescue(p.b); p.slot = o.slot; p.top = Math.floor(prog / T.len); p.fin = o.fin; p.item = o.item || null; p.seen = this.t;
    }
    this.nextId = Math.max(...this.ps.keys()) + 1; this.results = this.order().filter(p => p.fin).map(p => ({ id: p.id, time: p.fin })); this.over = this.results.length ? this.t + GRACE : 0; return true;
  }

  join(name, c, was) { // la persona toma la tina de un bot, esté donde esté; tras un relevo, la suya
    const mine = this.ps.get(was), back = mine?.owed && mine.owed.name === cleanName(name) && this.t < mine.owed.until ? mine : null, open = [...this.ps.values()].filter(p => p.bot && !(p.owed && this.t < p.owed.until)), bots = back ? [back] : open.filter(p => !p.fin), any = [...this.ps.values()].filter(p => p.bot); if (!any.length) return null;
    const pool = (bots.length ? bots : any).sort((a, b) => b.prog - a.prog), old = pool[Math.floor(pool.length / 2)];
    for (const r of this.results) if (r.id === old.id) r.id = this.nextId; this.ps.delete(old.id); old.id = this.nextId++; this.ps.set(old.id, old);
    this.dress(old, name, cleanChar(c), false); this.dedupe(old); old.bud = 20;
    this.send(old.id, { t: 'hi', id: old.id, laps: this.laps, ...this.full(), b: this.pack(old) });
    this.send(null, { t: 'roster', r: this.roster() });
    return old.id;
  }
  dedupe(me) { // los bots ceden su personaje
    const used = new Set([...this.ps.values()].map(p => p.c));
    for (const p of this.ps.values()) if (p !== me && p.bot && p.c === me.c) { const free = [...Array(CHARS).keys()].filter(c => !used.has(c)); if (free.length) { p.c = free[0]; p.name = CHAR_NAMES[p.c]; used.add(p.c); } }
  }
  leave(id) {
    const p = this.ps.get(id); if (!p || p.bot) return;
    const used = new Set([...this.ps.values()].filter(q => q !== p).map(q => q.c)), free = [...Array(CHARS).keys()].filter(c => !used.has(c));
    this.dress(p, null, free.includes(p.c) ? p.c : free[0] ?? p.c, true); p.b.ev.length = 0;
    this.send(null, { t: 'roster', r: this.roster() });
  }
  roster() { return [...this.ps.values()].map(p => ({ id: p.id, name: p.name, bot: p.bot ? 1 : 0, c: p.c, slot: p.slot, fin: p.fin })); }
  full() { return { no: this.no, phase: this.phase, left: r2(this.left), at: r3(this.t), t0: r3(this.t0 ?? this.t), r: this.roster(), box: this.boxes.map(x => (x ? 0 : 1)), soaps: this.soaps.map(o => this.soapMsg(o)), bigs: this.bigs.map(w => ({ s0: w.s0, t0: w.t0 })), res: this.results }; }
  soapMsg(o) { return { id: o.id, x: r2(o.x), z: r2(o.z), s: r2(o.s), by: o.by }; }
  pack(p) { const b = p.b; return [r2(b.x), r2(b.y), r2(b.z), r3(b.yaw), r2(b.vx), r2(b.vy), r2(b.vz)]; }

  // Todo lo que llega de otros navegadores se valida aquí.
  recv(id, m) {
    const p = this.ps.get(id); if (!p || p.bot || !m || typeof m !== 'object') return;
    if (--p.tok < 0) return;
    if (m.t === 's') {
      if (m.no !== this.no || (this.phase !== 'race' && this.phase !== 'end') || !Array.isArray(m.b) || m.b.length !== 8) return;
      p.seen = this.t; const [x, y, z, yaw, vx, vy, vz, fl] = m.b;
      if (!num(x, -200, 260) || !num(y, -12, 60) || !num(z, -170, 170) || !num(yaw, -1e5, 1e5) || !num(vx, -65, 65) || !num(vy, -40, 40) || !num(vz, -65, 65) || !num(fl, 0, 1023)) return;
      const d = Math.hypot(x - p.b.x, z - p.b.z), L = this.tr.locate(x, z, p.b.s, tmp);
      if (d > p.bud || L.m < -26) { if (this.t > p.fixAt) { p.fixAt = this.t + 0.6; this.send(id, { t: 'fix', no: this.no, b: this.pack(p) }); } return; }
      p.bud -= d; const s = L.s; Object.assign(p.b, { x, y, z, yaw, vx, vy, vz, d: L.d, cut: L.cut, resc: fl & 32 ? 0.1 : 0 }); this.moved(p, s); p.fl = fl | 0;
    } else if (m.t === 'use') this.use(p, m.back === 1);
    else if (m.t === 'me') { if (this.t < p.meAt) return; p.meAt = this.t + 0.8; p.c = cleanChar(m.c); this.dedupe(p); this.send(null, { t: 'roster', r: this.roster() }); }
    else if (m.t === 'horn') { if (this.t < (p.hornAt || 0)) return; p.hornAt = this.t + 0.5; this.send(null, { t: 'horn', id }); }
  }
  again() { if (!this.solo) return; this.reset('grid'); this.send(null, { t: 'phase', ...this.full() }); }
  begin() { if (this.phase === 'lobby') { this.reset('grid'); this.send(null, { t: 'phase', ...this.full() }); } }

  moved(p, s) { // avance por la curva: base de vueltas y posiciones
    const ds = this.tr.delta(p.b.s, s); p.b.s = s; if (this.phase !== 'race' || p.fin) return;
    const lap = Math.floor(p.prog / this.tr.len); p.prog += ds; const now = Math.floor(p.prog / this.tr.len);
    if (now > lap && now > (p.top ?? -1)) {
      p.top = now;
      if (now >= this.laps) this.finish(p);
      else if (now > 0) { this.send(null, { t: 'lap', id: p.id, lap: now + 1, time: r2(this.t - p.lapT) }); p.lapT = this.t; }
    }
  }
  finish(p) {
    p.fin = r2(this.t - this.t0); this.results.push({ id: p.id, time: p.fin });
    this.send(null, { t: 'fin', id: p.id, pos: this.results.length, time: p.fin });
    if (!this.over) this.over = this.t + GRACE;
  }
  order() { return [...this.ps.values()].sort((a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog)); }

  tick(dt) {
    this.t += dt; this.left -= dt; const T = this.tr;
    for (const p of this.ps.values()) { p.tok = Math.min(90, p.tok + 70 * dt); p.bud = Math.min(55, p.bud + (VBOOST + 14) * dt); }
    if (this.phase === 'grid') {
      if (this.left <= 0) { this.phase = 'race'; this.t0 = this.t; for (const p of this.ps.values()) { p.top = -1; p.lapT = this.t; if (p.bot && this.rnd() < p.ai.skill * 0.6) give(p.b, 0.9); } this.send(null, { t: 'phase', ...this.full() }); }
    } else if (this.phase === 'end' && this.left <= 0) { this.reset('grid'); this.send(null, { t: 'phase', ...this.full() }); }
    const race = this.phase === 'race' || this.phase === 'end';
    this.bigs = this.bigs.filter(w => bigState(w, this.t, T.len));
    const ord = this.order(), all = race ? [...this.ps.values()].map(p => p.b) : null;
    if (race) {
      const lead = ord.find(p => !p.bot) || ord[0];
      // Si alguien deja de responder (pestaña oculta, red cortada), un piloto automático lleva su tina hasta que vuelva
      for (const p of this.ps.values()) if (p.bot || this.t - p.seen > 3) {
        const b = p.b, i = drive(p.ai || (p.auto ||= newBrain(this.rnd, 0.4)), b, T, this.t, this.soaps, this.rnd, lead.prog - p.prog); this.tow(p);
        const s0 = b.s; wake(b, all, dt); step(b, i, dt, T, this.t, this.bigs);
        for (const q of this.ps.values()) if (q !== p) bump(b, q.b);
        const s1 = T.locate(b.x, b.z, b.s, tmp).s; b.s = s0; this.moved(p, s1); b.ev.length = 0;
        p.fl = (b.drift ? 1 : 0) | (b.boost > 0 ? 2 : 0) | (b.spin > 0 ? 8 : 0) | (b.resc > 0 ? 32 : 0) | (b.drift ? Math.min(3, b.ch > 2.9 ? 3 : b.ch > 1.7 ? 2 : b.ch > .75 ? 1 : 0) << 6 : 0) | (b.drift > 0 ? 256 : 0);
        if (p.item && this.t > p.itemAt && this.phase === 'race' && !p.fin) this.botUse(p, ord);
      }
      this.pickups(ord); this.entities(dt);
      if (this.phase === 'race' && this.over && (this.t > this.over || [...this.ps.values()].every(p => p.fin || p.bot) && this.t > this.over - GRACE + 4 && this.humans() || this.results.length === this.ps.size)) {
        for (const p of ord) if (!p.fin) this.results.push({ id: p.id, time: p.bot ? r2(Math.max(this.results.at(-1)?.time || 0, this.t - this.t0) + (this.laps * this.tr.len - p.prog) / 27) : null }); // a los bots se les calcula la llegada
        this.phase = 'end'; this.left = END; this.send(null, { t: 'phase', ...this.full() });
      }
    }
    if (this.t >= this.snapAt) {
      this.snapAt = Math.max(this.t, this.snapAt + 1 / 20);
      this.send(null, { t: 'w', at: r3(this.t), left: r2(this.phase === 'race' ? (this.over ? this.over - this.t : -1) : this.left), p: [...this.ps.values()].map(p => [p.id, ...this.pack(p), (p.fl & ~4) | (p.sh > this.t ? 4 : 0), r2(p.prog), p.fin]), d: this.ducks.map(d => [d.id, r2(d.x), r2(d.z), r2(d.s), r3(d.yaw)]) });
    }
  }
  tow(p) { if (p.tow && this.t < p.tow.until) { const o = this.ps.get(p.tow.id); if (o) { p.b.pull = 0.1; p.b.px = o.b.x; p.b.pz = o.b.z; p.b.pf = p.tow.f; } } }

  pickups(ord) {
    const T = this.tr;
    for (let i = 0; i < this.boxes.length; i++) {
      if (this.boxes[i]) { if (this.t > this.boxes[i]) { this.boxes[i] = 0; this.send(null, { t: 'box', i, on: 1 }); } continue; }
      const x = T.boxes[i];
      for (const p of this.ps.values()) if ((p.b.x - x.x) ** 2 + (p.b.z - x.z) ** 2 < 6.8 && p.b.y < x.y + 4 && !(p.b.resc > 0)) {
        this.boxes[i] = this.t + 5; let it = null;
        if (!p.item && !p.fin) { it = p.item = this.roll(ord.indexOf(p), ord[0].prog - p.prog); p.itemAt = this.t + 0.9 + (p.bot ? 0.5 + this.rnd() * 4 : 0); }
        this.send(null, { t: 'box', i, on: 0, id: p.id, it }); break;
      }
    }
  }
  // Los objetos fuertes son para quien va lejos de verdad: ir último pegado al grupo no regala una ola
  roll(pos, gap = 60) {
    if (gap > 130 && pos > 2) pos = 6; else if (gap < 28 && pos > 2) pos = 2;
    const w = pos === 0 ? { jabon: 5, burbuja: 5 } : pos < 3 ? { pato: 3, jabon: 3, burbuja: 2.5, destapador: 2.5 } : pos < 6 ? { pato: 4, jabon: 1.5, burbuja: 1.5, destapador: 4, ola: 1.5 } : { pato: 3, destapador: 3, ola: 4.5, burbuja: .5 };
    let sum = 0; for (const k in w) sum += w[k]; let r = this.rnd() * sum; for (const k in w) if ((r -= w[k]) <= 0) return k; return 'jabon';
  }
  ahead(p, max) { let best = null, bd = max; for (const q of this.ps.values()) if (q !== p && !q.fin) { const d = this.tr.delta(p.b.s, q.b.s); if (d > 1 && d < bd) { bd = d; best = q; } } return best; }

  use(p, back) {
    if (!p.item || this.t < p.itemAt - 0.25 || this.phase !== 'race' || p.fin || p.b.resc > 0) return;
    const T = this.tr, it = p.item, b = p.b; let ok = true;
    if (it === 'jabon') {
      const s = back ? b.s + 16 : b.s - 3.6, on = b.cut >= 0 && !back, q = on ? { x: b.x - Math.sin(b.yaw) * 3.6, z: b.z - Math.cos(b.yaw) * 3.6 } : T.at(s, clamp(b.d, -T.at(s).w + 1.5, T.at(s).w - 1.5));
      const o = { id: this.entId++, x: q.x, z: q.z, s: T.wrap(s), d: b.d, by: p.id, t: this.t, cut: b.cut }; this.soaps.push(o);
      if (this.soaps.length > 24) this.send(null, { t: 'del', id: this.soaps.shift().id });
      this.send(null, { t: 'soap', o: this.soapMsg(o) });
    } else if (it === 'burbuja') p.sh = this.t + 8;
    else if (it === 'pato') { const v = this.ahead(p, T.len / 2); this.ducks.push({ id: this.entId++, x: b.x + Math.sin(b.yaw) * 2.5, z: b.z + Math.cos(b.yaw) * 2.5, s: b.s + 2, d: b.d, yaw: b.yaw, by: p.id, to: v?.id ?? null, t: this.t }); }
    else if (it === 'ola') { if (this.bigs.length >= BIG.max) return; const w = { s0: r2(b.s + 5), t0: r3(this.t), by: p.id, got: new Set() }; this.bigs.push(w); this.send(null, { t: 'big', s0: w.s0, t0: w.t0, by: p.id }); if (p.bot) give(b, 2.2); }
    else if (it === 'destapador') {
      const v = this.ahead(p, 75); if (!v) ok = false;
      else { const blocked = this.block(v, p); this.send(null, { t: 'plug', a: p.id, b: v.id, ok: blocked ? 0 : 1 }); if (!blocked) { p.tow = { id: v.id, f: 34, until: this.t + 1.5 }; v.tow = { id: p.id, f: 30, until: this.t + 1.3 }; if (p.bot) give(b, 0.8); } }
    }
    if (!ok) { this.send(p.id, { t: 'nada' }); return; }
    p.item = null; this.send(null, { t: 'used', id: p.id, it });
  }
  botUse(p, ord) {
    const pos = ord.indexOf(p), b = p.b, near = (f, lo, hi) => [...this.ps.values()].some(q => { const d = this.tr.delta(b.s, q.b.s) * f; return q !== p && !q.fin && d > lo && d < hi; });
    const go = { jabon: near(-1, 3, 22) || this.t > p.itemAt + 9, burbuja: near(-1, 0, 25) || pos === 0 || this.t > p.itemAt + 6, pato: near(1, 4, 110), destapador: near(1, 8, 55), ola: near(1, 6, 130) }[p.item];
    if (go) this.use(p, false);
  }
  block(v) { if (v.b.resc > 0 || this.t < v.inv) return true; if (v.sh > this.t) { v.sh = 0; v.inv = this.t + 1; this.send(null, { t: 'pop', id: v.id }); return true; } return false; }
  strike(v, by, k) { if (this.block(v)) return false; v.inv = this.t + 2.6; if (v.bot || this.t - v.seen > 3) hit(v.b, k); this.send(null, { t: 'hit', id: v.id, by, k }); return true; }

  entities(dt) {
    const T = this.tr;
    for (const o of [...this.soaps]) for (const p of this.ps.values()) if ((p.b.x - o.x) ** 2 + (p.b.z - o.z) ** 2 < 4 && p.b.y < T.at(o.s).y + 1.7 && (p.id !== o.by || this.t - o.t > 1.2)) { this.soaps.splice(this.soaps.indexOf(o), 1); this.send(null, { t: 'del', id: o.id }); this.strike(p, o.by, 'jabon'); break; }
    for (const d of [...this.ducks]) {
      const v = this.ps.get(d.to), age = this.t - d.t, V = 47 * dt; let dead = age > 9;
      const gap = v ? T.delta(d.s, v.b.s) : 99; let q;
      if (v && Math.abs(gap) < 16) { q = v.b; } else { const s = d.s + 7; d.d += (T.lineAt(s) - d.d) * Math.min(1, dt * 2); q = T.at(s, d.d); }
      const dx = q.x - d.x, dz = q.z - d.z, l = Math.hypot(dx, dz) || 1; d.x += dx / l * V; d.z += dz / l * V; d.yaw = Math.atan2(dx, dz); d.s = T.locate(d.x, d.z, d.s, tmp).s;
      for (const p of this.ps.values()) if ((p.id !== d.by || age > 2) && (p.b.x - d.x) ** 2 + (p.b.z - d.z) ** 2 < 5 && !dead) { this.strike(p, d.by, 'pato'); dead = true; }
      if (dead) { this.ducks.splice(this.ducks.indexOf(d), 1); this.send(null, { t: 'quack', id: d.id, x: r2(d.x), z: r2(d.z), s: r2(d.s) }); }
    }
    for (const w of this.bigs) { const st = bigState(w, this.t, T.len); if (!st || st.a < 1) continue; for (const p of this.ps.values()) if (p.id !== w.by && w.got && !w.got.has(p.id) && Math.abs(T.delta(st.s, p.b.s)) < 3.5) { w.got.add(p.id); this.strike(p, w.by, 'ola'); } }
  }
}
const tmp = {};
