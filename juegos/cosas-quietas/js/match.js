// Reglas de la partida. Corre solo en el anfitrión; no toca el DOM. Los guardianes reciben cosas, nunca dueños.
import { STEP, newBody, step, slide, fits, blocked, clamp, wrap, rng, DASH_T, GRAV } from './phys.js';
import { SHOPS, TYPES, DUENDE, layout, W, D } from './shops.js';
import { Nav } from './nav.js';
import { think, notice, forget, innocent } from './bots.js';
export const SIZE = 8, HIDE = 25, SEEK = 120, REST = 11, ROUNDS = 2, COLORS = 8, JAR = 9, SUCK = 0.95, REACH = 3.1, BREATH = 26, KNOCK_CD = 4, FLASH_CD = 14, DECOYS = 2, SPAM = 10;
export const PTS = { caza: 100, cerca: 40, medio: 25, lejos: 12, senuelo: 40, invicto: 60 };
const BOTS = ['Dedal', 'Corcho', 'Ovillo', 'Pizca', 'Cerrojo', 'Candil', 'Nuez', 'Botón', 'Retazo', 'Tilín'];
export const cleanName = n => (typeof n === 'string' ? n.normalize('NFC').replace(/[^\p{L}\p{N}\p{P}\p{S} ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14) : '') || 'Alguien';
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const fin = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
const NAVS = []; export const navOf = s => (NAVS[s] ||= new Nav(SHOPS[s].boxes, W, D));

export class Match {
  constructor({ send, seed = (Math.random() * 1e9) | 0, size = SIZE, lobby = false, shop, carry = null, hide = HIDE, seek = SEEK } = {}) {
    this.send = send || (() => {}); this.R = rng(seed); this.size = size; this.players = new Map(); this.nextId = 1; this.t = 0; this.no = 0; this.game = 0; this.first = shop ?? ((this.R() * 2) | 0); this.carry = carry; this.HIDE = hide; this.SEEK = seek;
    this.phase = 'lobby'; this.left = 0; this.shopId = this.first; this.active = new Set(); this.things = new Map(); this.memo = new Map(); this.free = []; this.snap = 0; this.lob = lobby;
    if (carry) { this.no = carry.no; this.first = (carry.shop + carry.no) % 2; this.shopId = carry.shop; this.game = 1; }
    this.fill(); if (lobby) this.stock(false); else this.round(true);
  }
  get shop() { return SHOPS[this.shopId]; }
  get nav() { return navOf(this.shopId); }
  humans() { let n = 0; for (const p of this.players.values()) if (!p.bot) n++; return n; }
  isGuard(p) { return this.phase !== 'lobby' && p.tm === this.no % 2; }

  // ---------- Gente ----------
  make(name, c, bot) { const p = { id: this.nextId++, name, c, bot, tm: 0, score: 0, pts: 0, got: 0, fell: 0, body: newBody(), tid: 0, ty: DUENDE, v: 0, q: [], ack: 0, bud: 0, idle: 0, pitch: 0, vac: 0, aim: 0, inp: { mx: 0, mz: 0, yaw: 0, jump: 0, dash: 0 }, known: new Map(), cool: {}, ai: {} }; this.reset(p); return p; }
  reset(p) { Object.assign(p, { ty: DUENDE, v: p.c, tid: 0, breath: 1, decoys: DECOYS, kcd: 0, fcd: 4, jar: 0, by: 0, energy: 100, stun: 0, suck: 0, suckT: 0, deny: 0, denyT: 0, pts: 0, got: 0, fell: 0, tell: 3, near: 0, pull: 0, kAt: -99, hop: null, vac: 0, aim: 0, q: [], ph: 0, tick: 0, emo: 0 }); p.ai = {}; p.known.clear(); }
  fill() {
    while (this.players.size < this.size) { const used = new Set([...this.players.values()].map(p => p.name)), free = BOTS.filter(n => !used.has(n)), cs = new Set([...this.players.values()].map(p => p.c)); let c = 0; while (cs.has(c)) c++; const p = this.make(free[(this.R() * free.length) | 0] || 'Bot', c % COLORS, true); const n = [...this.players.values()].filter(q => q.tm === 0).length; p.tm = n < this.size / 2 ? 0 : 1; this.players.set(p.id, p); this.body(p); }
  }
  join(name, c) {
    name = cleanName(name); const bots = [...this.players.values()].filter(p => p.bot); if (!bots.length) return null;
    const hum = [...this.players.values()].filter(p => !p.bot), cnt = t => hum.filter(p => p.tm === t).length;
    // Primero el equipo con menos personas; a igualdad, el que ahora se esconde
    const hid = 1 - (this.no % 2), was = this.carry?.tm?.[name], want = was === 0 || was === 1 ? was : cnt(0) === cnt(1) ? hid : cnt(0) < cnt(1) ? 0 : 1, old = bots.find(p => p.tm === want) || bots[0];
    const p = this.make(name, 0, false); const cs = new Set(hum.map(q => q.c)); c = Number.isInteger(c) && c >= 0 && c < COLORS ? c : 0; while (cs.has(c)) c = (c + 1) % COLORS;
    const twin = bots.find(b => b.c === c && b !== old); if (twin) { twin.c = old.c; if (twin.ty === DUENDE) twin.v = old.c; }
    p.c = c; p.tm = old.tm; this.reset(p); const n = this.carry?.sc?.[name]; if (fin(n, 0, 1e5)) p.score = n;
    const keep = ['pts', 'got', 'fell', 'energy', 'jar', 'by', 'breath', 'decoys']; for (const k of keep) p[k] = old[k]; p.body = old.body; p.body.lock = 0; p.body.still = 0; if (p.jar > 0) p.body.still = 1;
    this.drop(old); this.players.set(p.id, p); this.give(p);
    this.send(p.id, this.hello(p)); this.tell('roster', { r: this.roster() }, p.id); return p.id;
  }
  leave(id) {
    const p = this.players.get(id); if (!p) return; const b = this.make('', p.c, true); b.tm = p.tm; const used = new Set([...this.players.values()].map(q => q.name)); b.name = BOTS.find(n => !used.has(n)) || 'Bot'; b.v = b.c;
    for (const k of ['pts', 'got', 'fell', 'energy', 'jar', 'by', 'breath', 'decoys', 'score']) b[k] = p[k]; b.body = p.body; b.body.lock = 0; this.drop(p); this.players.set(b.id, b); this.give(b); this.tell('roster', { r: this.roster() });
  }
  drop(p) { this.players.delete(p.id); if (p.tid) { this.things.delete(p.tid); this.active.delete(p.tid); } for (const q of this.players.values()) if (q.by === p.id) q.by = 0; }
  give(p) { this.size_(p); if (!this.isGuard(p) && p.jar <= 0) this.embody(p); }
  roster() { return [...this.players.values()].map(p => ({ id: p.id, name: p.name, bot: p.bot ? 1 : 0, c: p.c, tm: p.tm, sc: p.score })); }
  hello(p) { return { t: 'hi', id: p ? p.id : 0, r: this.roster(), ...this.stage() }; }
  stage() { return { ph: this.phase, left: r2(this.left), no: this.no, shop: this.shopId, game: this.game }; }
  watch() { this.eye = new Map(); } // espectador del menú
  tell(t, m, not) { if (this.eye) { if (t === 'phase') this.eye.clear(); this.send(0, { t, ...m }); } for (const p of this.players.values()) if (!p.bot && p.id !== not) this.send(p.id, { t, ...m }); }

  // ---------- Cosas ----------
  newId() { let id; do id = 100 + ((this.R() * 9900) | 0); while (this.things.has(id) || this.memo.has(id)); return id; }
  thing(o, map = this.things) { const T = TYPES[o.ty], th = { id: this.newId(), ty: o.ty, v: o.v, x: o.x, y: o.y, z: o.z, yaw: wrap(o.yaw), tx: 0, tz: 0, wx: 0, wz: 0, vx: 0, vy: 0, vz: 0, gr: 1, r: T ? T.r * .9 : .2, h: T ? T.h : .58, ver: 1, own: 0, bait: 0, ring: 0, s: o.s ?? -1 }; map.set(th.id, th); return th; }
  stock(both) {
    const L = layout(this.shop, (this.R() * 1e9) | 0); this.things.clear(); this.memo.clear(); this.active.clear(); for (const o of L.now) this.thing(o); if (both) for (const o of L.before) this.thing(o, this.memo); this.free = L.holes;
    for (const p of this.players.values()) { p.known.clear(); p.tid = 0; if (!this.isGuard(p)) this.embody(p); }
  }
  touch(o) { o.ver++; } 
  wake(o) { this.active.add(o.id); }
  jig(o, s = 1) { const a = this.R() * 6.283; o.wx += Math.cos(a) * s * 2.2; o.wz += Math.sin(a) * s * 2.2; this.wake(o); }
  tileOf(p) { return this.things.get(p.tid); }
  // Cada cambio de forma estrena número: así nadie puede seguir a un duende por su etiqueta
  embody(p) { if (p.tid) { this.things.delete(p.tid); this.active.delete(p.tid); } const b = p.body, o = this.thing({ ty: p.ty, v: p.ty === DUENDE ? p.c : p.v, x: b.x, y: b.y, z: b.z, yaw: b.yaw }); o.own = p.id; p.tid = o.id; }
  size_(p) { const b = p.body; if (this.isGuard(p)) Object.assign(b, { r: .32, h: 1.55, sp: 3.9, jv: 4.7 }); else if (p.ty === DUENDE) Object.assign(b, { r: .2, h: .58, sp: 4.4, jv: 7.05 }); else { const T = TYPES[p.ty]; Object.assign(b, { r: T.r * .9, h: T.h, sp: clamp(3.4 - T.r * 2.4, 2.1, 3), jv: T.r > .4 || T.h > 1.2 ? 4.8 : 6.7 }); } b.slow = 1; }
  body(p) {
    const s = this.shop.door, g = [...this.players.values()].filter(q => q.tm === p.tm).indexOf(p), b = Object.assign(p.body, newBody(s.x + (g % 2) * .9 - .45, 0, s.z - ((g / 2) | 0) * .9 + .3)); b.yaw = Math.PI + .5; b.cd = 0; this.size_(p); p.inp.yaw = b.yaw; p.pitch = 0; p.q.length = 0;
  }

  // ---------- Fases ----------
  begin() { if (this.phase === 'lobby') this.round(true); }
  round(fresh) {
    if (fresh && !this.carry) { this.no = 0; if (this.game++) this.first = 1 - this.first; for (const p of this.players.values()) p.score = 0; } // los papeles siguen alternándose de una partida a otra; el local de salida cambia para no repetir pareja
    this.phase = 'hide'; this.left = this.HIDE; this.shopId = (this.first + this.no) % 2;
    for (const p of this.players.values()) { this.reset(p); this.body(p); }
    this.stock(true); this.announce();
  }
  announce(x = {}) { this.tell('phase', { ...this.stage(), r: this.roster(), ...x }); this.snap = 0; }
  seek() {
    this.phase = 'seek'; this.left = this.SEEK;
    for (const p of this.players.values()) { p.known.clear(); if (this.isGuard(p)) { const y = p.body.yaw; this.body(p); p.body.yaw = y; if (p.bot) forget(this, p); } else p.breath = 1; }
    this.memoList = [...this.memo.values()]; this.memo.clear(); this.announce();
  }
  finish() {
    for (const p of this.players.values()) { if (!this.isGuard(p) && !p.fell) { p.pts += PTS.invicto; } p.score += Math.round(p.pts); }
    const last = this.no + 1 >= ROUNDS; this.phase = last ? 'final' : 'end'; this.left = last ? REST + 5 : REST;
    // Se acabó el secreto: ahora sí se cuenta quién era cada cosa
    const res = [...this.players.values()].map(p => ({ id: p.id, pts: Math.round(p.pts), got: p.got, fell: p.fell, g: this.isGuard(p) ? 1 : 0, tid: p.tid, ty: p.ty, v: p.v, x: r2(p.body.x), y: r2(p.body.y), z: r2(p.body.z) }));
    for (const p of this.players.values()) { p.vac = 0; p.suck = 0; } this.announce({ res });
  }
  skip() { if (this.phase === 'end' || this.phase === 'final') this.left = Math.min(this.left, .05); } // el anfitrión no quiere esperar
  next() { this.carry = null; if (this.phase === 'final') { this.no = 0; this.round(true); } else { this.no++; this.round(false); } }

  // ---------- Lo que ve cada cual ----------
  sees(p, x, y, z, first) {
    const b = p.body, ex = b.x, ey = b.y + 1.35, ez = b.z, fx = Math.sin(b.yaw), fz = Math.cos(b.yaw), S = this.shop.solid, d = Math.hypot(x - ex, z - ez); if (d < 1.5) return true;
    const back = p.bot ? 0 : 2.6, cx = ex - fx * back, cz = ez - fz * back;
    if (!first) { const a = Math.abs(wrap(Math.atan2(x - cx, z - cz) - b.yaw)); if (a > (p.bot ? .95 : 1.45)) return false; }
    if (!blocked(ex, ey, ez, x, y, z, S)) return true; return !p.bot && !blocked(cx, ey + .7, cz, x, y, z, S);
  }
  delta(p) {
    const th = [], rm = [], guard = this.isGuard(p), map = guard && this.phase === 'hide' ? this.memo : this.things, k = p.known, all = !guard || this.phase !== 'seek';
    for (const o of map.values()) { const s = k.get(o.id); if (s && s.ver === o.ver) continue; if (!all && !this.sees(p, o.x, o.y + o.h * .7, o.z, !s)) continue; const a = [o.id, o.ty, o.v, r3(o.x), r3(o.y), r3(o.z), r3(wrap(o.yaw)), r3(o.tx), r3(o.tz)], sig = a.join();
      k.set(o.id, { ver: o.ver, x: o.x, y: o.y, z: o.z, sig }); if (s?.sig !== sig) th.push(a); } // si nada cambia a la vista no se envía: un aviso vacío delataría a quien acaba de quedarse quieto
    for (const [id, s] of k) if (!map.has(id) && (all || this.sees(p, s.x, s.y + .3, s.z))) { k.delete(id); rm.push(id); }
    th.sort((a, b) => a[0] - b[0]); return { th, rm }; // el orden tampoco debe delatar a nadie
  }
  snapshot() {
    const g = [], d = []; const seek = this.phase === 'seek' || this.phase === 'end' || this.phase === 'final';
    for (const p of this.players.values()) { const b = p.body; if (this.isGuard(p)) g.push([p.id, r3(b.x), r3(b.y), r3(b.z), r3(b.yaw), r2(p.pitch), (p.vac && p.stun <= 0 ? 1 : 0) | (p.stun > 0 ? 2 : 0) | (b.gr ? 4 : 0), p.suckT ? p.aim : 0]); else d.push([p.id, p.jar > 0 ? 0 : p.tid, (b.lock ? 1 : 0) | (p.jar > 0 ? 2 : 0), p.by, Math.round(p.pts)]); }
    for (const p of this.players.values()) {
      const guard = this.isGuard(p); if (p.bot) { if (guard && this.phase === 'seek') { const x = this.delta(p); notice(this, p, x.th, x.rm); } continue; }
      const b = p.body, m = { t: 's', at: r3(this.t), left: r2(this.left), ack: p.ack, b: [b.x, b.y, b.z, b.vx, b.vy, b.vz, b.dt, b.cd, b.gr, b.lock, b.still, b.slow, b.r, b.h, b.sp, b.jv, b.yaw].map(v => Math.round(v * 1e4) / 1e4), g: seek || guard ? g : [], ...this.delta(p) };
      if (guard) m.me = [Math.round(p.energy), r2(p.stun), r2(p.fcd), r2(p.suckT / SUCK), Math.round(p.pts), p.got]; else { m.me = [p.jar > 0 ? 0 : p.tid, p.ty, p.v, r2(p.breath), p.decoys, r2(p.kcd), r2(p.jar), r2(p.pull || 0), Math.round(p.pts), p.by]; m.d = d; }
      this.send(p.id, m);
    }
    if (this.eye) this.send(0, { t: 's', at: r3(this.t), left: r2(this.left), g: seek ? g : [], d, ...this.delta({ known: this.eye, body: {}, tm: -1 }) });
  }
  // Suceso: en la búsqueda, un guardián solo se entera de lo que ve; los ruidos se oyen siempre
  ev(k, x, { hear = false, team = false, skip = 0 } = {}) {
    for (const p of this.players.values()) { if (p.bot || p.id === skip) continue; const g = this.isGuard(p); if (g && (team || (this.phase === 'hide'))) continue; if (g && !hear && x.x !== undefined && this.phase === 'seek' && !this.sees(p, x.x, x.y, x.z)) continue; this.send(p.id, { t: 'e', k, ...x }); }
    if (this.eye) this.send(0, { t: 'e', k, ...x });
    if (hear) for (const p of this.players.values()) if (p.bot && this.isGuard(p) && this.phase === 'seek') notice(this, p, null, null, x);
  }

  // ---------- Órdenes ----------
  recv(id, m) {
    const p = this.players.get(id); if (!p || !m || typeof m !== 'object') return; const guard = this.isGuard(p), live = this.phase === 'hide' || this.phase === 'seek' || this.phase === 'lobby';
    if (m.t === 'i') {
      if (!Array.isArray(m.q)) return;
      for (const a of m.q.slice(0, 12)) if (Array.isArray(a) && Number.isInteger(a[0]) && a[0] > (p.q.at(-1)?.seq ?? p.ack) && a[0] < 1e9 && fin(a[1], -1, 1) && fin(a[2], -1, 1) && fin(a[3], -7, 7) && Number.isInteger(a[4])) p.q.push({ seq: a[0], mx: a[1], mz: a[2], yaw: a[3], jump: a[4] & 1, dash: a[4] & 2 });
      if (p.q.length > 45) p.q.splice(0, p.q.length - 45);
      if (guard) { if (fin(m.p, -1.6, 1.6)) p.pitch = m.p; p.vac = m.v ? 1 : 0; const a = Number.isInteger(m.a) ? m.a : 0; if (a !== p.aim) { p.aim = a; p.suckT = 0; } } return;
    }
    if (!live) return; const cool = (k, s) => (p.cool[k] || 0) <= this.t && ((p.cool[k] = this.t + s), true);
    switch (m.t) {
      case 'm': if (!guard && Number.isInteger(m.id) && cool('m', .5)) this.mimic(p, m.id); break;
      case 'x': if (!guard && p.ty !== DUENDE && p.jar <= 0 && cool('m', .5)) this.shape(p, DUENDE, p.c); break;
      case 'f': if (!guard && p.ty !== DUENDE && p.jar <= 0 && cool('f', .15)) this.fix(p, !p.body.lock); break;
      case 'k': if (!guard) this.mischief(p); break;
      case 'y': if (!guard) this.decoy(p); break;
      case 'l': if (guard) this.flash(p); break;
      case 'e': if (Number.isInteger(m.i) && m.i >= 0 && m.i < 4 && cool('e', 1.5)) { const b = p.body; this.ev('gesto', { id: p.id, i: m.i }, { team: !guard }); } break;
    }
  }
  shape(p, ty, v) {
    const b = p.body, old = { r: b.r, h: b.h, ty: p.ty, v: p.v }; p.ty = ty; p.v = v; this.size_(p);
    if (!fits(b, this.shop.boxes)) { let ok = false; for (let k = 0; k < 24 && !ok; k++) { const a = k * .785, d = .12 * (1 + (k >> 3)), t = { ...b, x: b.x + Math.cos(a) * d, z: b.z + Math.sin(a) * d }; if (Math.abs(t.x) < W / 2 - b.r && Math.abs(t.z) < D / 2 - b.r && fits(t, this.shop.boxes)) { b.x = t.x; b.z = t.z; ok = true; } } if (!ok) { p.ty = old.ty; p.v = old.v; this.size_(p); this.send(p.id, { t: 'e', k: 'nocabe' }); return false; } }
    b.lock = 0; this.embody(p); this.ev('puf', { x: r2(b.x), y: r2(b.y + b.h / 2), z: r2(b.z), n: ty === DUENDE ? 0 : 1 }); return true;
  }
  mimic(p, id) { const o = this.things.get(id), b = p.body; if (!o || o.own === p.id || o.ty === DUENDE || p.jar > 0 || Math.hypot(o.x - b.x, o.y - b.y, o.z - b.z) > 6) return false; return this.shape(p, o.ty, o.v); }
  fix(p, on) { const b = p.body, o = this.tileOf(p); if (on && !b.gr) return; b.lock = on ? 1 : 0; if (on) { b.vx = b.vz = 0; } if (o) { this.wake(o); } if (!p.bot) this.send(p.id, { t: 'e', k: 'fijo', on: b.lock }); }
  dist(b) { let d = 99; for (const q of this.players.values()) if (this.isGuard(q)) d = Math.min(d, Math.hypot(q.body.x - b.x, q.body.y - b.y, q.body.z - b.z)); return d; }
  mischief(p) {
    if (p.jar > 0 || p.kcd > 0) return; const b = p.body; let best = null, bs = 1e9;
    for (const o of this.things.values()) { if (o.own || o.ring > 0) continue; const d = Math.hypot(o.x - b.x, (o.y - b.y) * .7, o.z - b.z); if (d > 1.9) continue; const s = d - (TYPES[o.ty].snd ? 1.6 : 0); if (s < bs) { bs = s; best = o; } }
    const d = this.phase === 'seek' ? this.dist(b) : 99; p.kcd = KNOCK_CD; let kind, x = b.x, y = b.y + .4, z = b.z, snd = 0;
    if (best) { x = best.x; y = best.y + best.h / 2; z = best.z; snd = TYPES[best.ty].snd; if (snd) { best.ring = 3; kind = 'son'; this.wake(best); } else { kind = 'golpe'; const l = Math.hypot(x - b.x, z - b.z) || 1; this.kick(best, (x - b.x) / l, (z - b.z) / l, 2.6, 2.8); } }
    else { kind = 'silbo'; x += (this.R() - .5) * 2.4; z += (this.R() - .5) * 2.4; } // el silbido se oye, pero solo más o menos dónde
    let n = d < 3.5 ? PTS.cerca : d < 6 ? PTS.medio : d < 9.5 ? PTS.lejos : 0; if (kind === 'silbo') n = Math.round(n / 2); if (n && ((best && p.last === best.id) || this.t - p.kAt < SPAM)) n = Math.round(n / 2); if (n) p.kAt = this.t; p.last = best?.id; // repetir cosa o ir sin pausa vale la mitad
    p.pts += n; this.ev(kind, { x: r2(x), y: r2(y), z: r2(z), n: snd }, { hear: true }); if (!p.bot) this.send(p.id, { t: 'e', k: 'travesura', n, d: r2(Math.min(d, 99)), w: kind });
  }
  decoy(p) { const b = p.body; if (p.jar > 0 || p.decoys < 1 || p.ty === DUENDE || !b.gr || this.phase === 'lobby') return; p.decoys--; const o = this.thing({ ty: p.ty, v: p.v, x: b.x, y: b.y, z: b.z, yaw: b.yaw }); o.bait = p.id; if (!p.bot) this.send(p.id, { t: 'e', k: 'cebo', left: p.decoys }); }
  flash(p) {
    if (p.fcd > 0 || p.stun > 0 || this.phase !== 'seek') return; p.fcd = FLASH_CD; const b = p.body; this.ev('destello', { id: p.id, x: r2(b.x), y: 1.3, z: r2(b.z) }, { hear: false }); let n = 0;
    for (const q of this.players.values()) { if (this.isGuard(q) || q.jar > 0) continue; const o = this.tileOf(q), dx = q.body.x - b.x, dz = q.body.z - b.z, d = Math.hypot(dx, dz); if (!o || d > 5.5 || Math.abs(wrap(Math.atan2(dx, dz) - b.yaw)) > .62 || blocked(b.x, b.y + 1.3, b.z, o.x, o.y + o.h * .6, o.z, this.shop.solid)) continue; q.tick = .22 + this.R() * .3; n++; }
    return n;
  }
  kick(o, dx, dz, f, up) { const k = 1 / (1 + o.r * 2 + o.h * .6) * 1.7; o.vx += dx * f * k; o.vz += dz * f * k; o.vy += up * Math.min(1, k); o.gr = 0; o.wx += dx * f * 2.4; o.wz += dz * f * 2.4; this.wake(o); }

  // ---------- Reloj ----------
  tick(dt) {
    this.t += dt; if (this.phase !== 'lobby') { this.left -= dt; if (this.left <= 0) { if (this.phase === 'hide') this.seek(); else if (this.phase === 'seek') this.finish(); else this.next(); } }
    const live = this.phase !== 'end' && this.phase !== 'final';
    for (const p of [...this.players.values()]) { if (live) this.play(p, dt); }
    // El tirón se calcula de nuevo cada paso: si el guardián cambia de presa o el duende de forma, nadie se queda frenado
    for (const p of this.players.values()) if (!this.isGuard(p) && p.pull) { p.pull = 0; p.body.slow = 1; }
    if (this.phase === 'seek') for (const p of this.players.values()) if (this.isGuard(p)) this.vacuum(p, dt);
    this.shove(); for (const id of this.active) { const o = this.things.get(id); if (!o) this.active.delete(id); else this.sim(o, dt); }
    if ((this.snap -= dt) <= 0) { this.snap = .05; this.snapshot(); }
  }
  play(p, dt) {
    const b = p.body, guard = this.isGuard(p), boxes = this.shop.boxes; p.kcd = Math.max(0, p.kcd - dt); p.fcd = Math.max(0, p.fcd - dt);
    if (guard) { if (p.stun > 0) { p.stun -= dt; if (p.stun <= 0) { p.energy = Math.max(p.energy, 45); if (!p.bot) this.send(p.id, { t: 'e', k: 'lista' }); } } else if (this.phase === 'seek') p.energy = Math.min(100, p.energy + dt * 1.3); b.slow = p.stun > 0 ? .45 : p.vac ? .7 : 1; }
    if (p.jar > 0) { const g = this.players.get(p.by); if (g) { b.x = g.body.x; b.y = g.body.y; b.z = g.body.z; } p.ack = p.q.at(-1)?.seq ?? p.ack; p.q.length = 0; if ((p.jar -= dt) <= 0) this.release(p); return; }
    let dashed = false;
    if (p.bot) {
      think(this, p, dt);
      if (p.hop) { const o = p.hop; o.t += dt; const k = Math.min(1, o.t / o.T); b.x = o.a[0] + (o.b[0] - o.a[0]) * k; b.z = o.a[2] + (o.b[2] - o.a[2]) * k; b.y = o.a[1] + (o.b[1] - o.a[1]) * k + Math.sin(k * Math.PI) * o.up; b.vx = b.vy = b.vz = 0; b.gr = 1; if (k >= 1) p.hop = null; }
      else { p.bud += dt / STEP; while (p.bud >= 1) { p.bud--; if (step(b, p.inp, boxes)) dashed = true; p.inp.dash = 0; p.inp.jump = 0; } }
    } else {
      p.bud = Math.min(30, p.bud + dt / STEP); let n = 0; while (p.q.length && p.bud >= 1) { const i = p.q.shift(); p.bud--; n++; p.inp.yaw = i.yaw; if (step(b, i, boxes)) dashed = true; p.ack = i.seq; }
      p.idle = n ? 0 : p.idle + dt; if (p.idle > .3) { p.bud = 0; step(b, { mx: 0, mz: 0, yaw: b.yaw, jump: 0, dash: 0 }, boxes); } // si alguien se queda sin red, su cuerpo no flota
    }
    b.x = clamp(b.x, -W / 2 + b.r, W / 2 - b.r); b.z = clamp(b.z, -D / 2 + b.r, D / 2 - b.r); if (guard) return;
    if (dashed) { p.roll = Math.atan2(b.vx, b.vz); for (const g of this.players.values()) if (g.aim === p.tid && g.suckT > 0) { g.suckT = 0; g.deny = p.tid; g.denyT = .7; } this.ev('rueda', { x: r2(b.x), y: r2(b.y + .3), z: r2(b.z) }, { skip: p.id }); }
    // Duende convertido en cosa: su objeto copia el cuerpo, con contoneo al andar
    const o = this.tileOf(p); if (!o) return; const sp = Math.hypot(b.vx, b.vz), prop = p.ty !== DUENDE; let y = b.y, moving = false;
    if (prop && b.dt > 0) { const a = (1 - b.dt / DASH_T) * 6.283; o.tx = Math.sin(p.roll) * a; o.tz = Math.cos(p.roll) * a; o.wx = o.wz = 0; moving = true; }
    else if (prop && sp > .35 && b.gr) { p.ph += dt * (7 + sp * 2.4); const s = Math.sin(p.ph) * .17 * Math.min(1, sp / 2); o.tx = b.vz / sp * s; o.tz = -b.vx / sp * s; y += Math.abs(Math.cos(p.ph)) * .05; o.wx = o.wz = 0; moving = true; }
    else if (Math.hypot(o.tx, o.tz) > 3) { o.tx = o.tz = 0; }
    if (Math.abs(o.x - b.x) + Math.abs(o.y - y) + Math.abs(o.z - b.z) + Math.abs(wrap(o.yaw - b.yaw)) > .004) { o.x = b.x; o.y = y; o.z = b.z; o.yaw = b.yaw; this.touch(o); } else if (moving) this.touch(o);
    o.mv = moving; if (!moving && (o.tx || o.tz)) this.wake(o);
    if (p.tick > 0 && (p.tick -= dt) <= 0) { this.jig(o, 2.4); this.ev('risa', { x: r2(o.x), y: r2(o.y + o.h / 2), z: r2(o.z) }, { hear: true }); if (!p.bot) this.send(p.id, { t: 'e', k: 'cosquillas' }); }
    if (this.phase !== 'seek') return;
    if (prop) {
      const d = this.dist(b); p.near = d; p.pts += dt * (d < 4 ? 2 : .5);
      if (b.lock) { p.breath -= dt / BREATH; if (p.breath <= 0) { p.breath = .45; this.jig(o, 2.2); this.ev('hipo', { x: r2(o.x), y: r2(o.y + o.h / 2), z: r2(o.z) }, { hear: true }); } }
      else { p.breath = Math.min(1, p.breath + dt / 7); if (!moving && (p.tell -= dt) <= 0) { p.tell = 3 + this.R() * 4; this.jig(o, .75); } }
    } else p.breath = Math.min(1, p.breath + dt / 5);
  }
  release(p) { p.jar = 0; p.by = 0; const b = p.body, h = [...this.shop.holes].sort((a, c) => this.dist({ x: c[0], y: 0, z: c[1] }) - this.dist({ x: a[0], y: 0, z: a[1] }))[(this.R() * 2) | 0]; Object.assign(b, newBody(h[0], 0, h[1])); b.yaw = Math.atan2(-h[0], -h[1]); p.ty = DUENDE; p.v = p.c; p.ai = {}; p.breath = 1; this.size_(p); this.embody(p); this.ev('puf', { x: r2(b.x), y: .3, z: r2(b.z), n: 0 }); if (!p.bot) this.send(p.id, { t: 'e', k: 'libre' }); }

  vacuum(p, dt) {
    if (p.denyT > 0) p.denyT -= dt; const o = p.aim && this.things.get(p.aim); const was = p.suckT;
    if (!p.vac || p.stun > 0 || !o || o.out || (p.denyT > 0 && p.deny === p.aim) || !this.inReach(p, o)) { p.suckT = Math.max(0, p.suckT - dt * 3); return; }
    p.suckT += dt; if (!was || this.R() < dt * 12) this.jig(o, .5 + p.suckT); this.pulled(o, p.suckT / SUCK);
    if (p.suckT < SUCK) return; p.suckT = 0; const at = { x: r2(o.x), y: r2(o.y + o.h / 2), z: r2(o.z), ty: o.ty, v: o.v, g: p.id };
    if (o.own) {
      const q = this.players.get(o.own); this.things.delete(o.id); this.active.delete(o.id); p.got++; p.pts += PTS.caza; p.energy = Math.min(100, p.energy + 25); q.fell++; q.jar = JAR; q.by = p.id; q.tid = 0; q.pull = 0; q.hop = null; q.body.lock = 0; q.body.slow = 1; q.ty = DUENDE; q.v = q.c;
      for (const w of this.players.values()) if (!w.bot) this.send(w.id, { t: 'e', k: 'caza', d: q.id, ...at }); if (this.eye) this.send(0, { t: 'e', k: 'caza', d: q.id, ...at });
    } else if (o.bait) {
      const q = this.players.get(o.bait); this.things.delete(o.id); p.energy -= 22; p.stun = 2.2; if (q) { q.pts += PTS.senuelo; } this.ev('trampa', { ...at, d: o.bait }, { hear: true }); if (p.energy <= 0) this.choke(p);
    } else {
      p.energy -= 18; const b = p.body, fx = Math.sin(b.yaw), fz = Math.cos(b.yaw); this.ev('puaj', at, { hear: true }); // la escupe por delante
      const t = { x: b.x + fx * .5, y: b.y + .7, z: b.z + fz * .5, r: o.r, h: o.h }; if (fits(t, this.shop.boxes)) { o.x = t.x; o.y = t.y; o.z = t.z; } o.vx = o.vz = o.vy = 0; const a = b.yaw + (this.R() - .5) * 1.2; this.kick(o, Math.sin(a), Math.cos(a), 5, 4.5); this.touch(o); p.deny = o.id; p.denyT = 1.5; if (p.bot) innocent(p, o.id); if (p.energy <= 0) this.choke(p);
    }
  }
  choke(p) { p.energy = 0; p.stun = 5; p.vac = 0; this.ev('atasco', { id: p.id, x: r2(p.body.x), y: 1, z: r2(p.body.z) }, { hear: true }); }
  pulled(o, k) { const q = o.own && this.players.get(o.own); if (q) { q.pull = Math.max(q.pull, k); q.body.slow = .55; } }
  inReach(p, o) { const b = p.body, dx = o.x - b.x, dz = o.z - b.z, dy = o.y + o.h / 2 - b.y - .9, d = Math.hypot(dx, dz); return Math.hypot(d, dy) < REACH + o.r + .15 && (d < .6 || Math.abs(wrap(Math.atan2(dx, dz) - b.yaw)) < .75) && p.known.has(o.id) && !blocked(b.x, b.y + 1.1, b.z, o.x, o.y + o.h / 2, o.z, this.shop.solid); }

  // Quien camina aparta lo que toca; pasa igual con inocentes y duendes, para no delatarlos
  shove() {
    if (this.phase === 'hide' || this.phase === 'end' || this.phase === 'final') { if (this.phase !== 'hide') return; }
    for (const p of this.players.values()) {
      const b = p.body, g = this.isGuard(p), map = g && this.phase === 'hide' ? this.memo : this.things; if (p.jar > 0 || p.hop || b.lock || Math.hypot(b.vx, b.vz) < .4 || map === this.memo) continue;
      for (const o of map.values()) {
        if (o.own === p.id || o.y > b.y + b.h || o.y + o.h < b.y + .05) continue; const dx = o.x - b.x, dz = o.z - b.z, min = o.r + b.r * .85, d2 = dx * dx + dz * dz; if (d2 > min * min) continue;
        const d = Math.sqrt(d2) || .01, push = (min - d) * (o.r > .4 ? .35 : .7), nx = dx / d, nz = dz / d, q = o.own && this.players.get(o.own);
        if (q) { if (q.hop) continue; const c = q.body; slide(c, nx * push, 0, nz * push, this.shop.boxes, 0); c.gr = 1; } else { slide(o, nx * push, 0, nz * push, this.shop.boxes, 0); o.x = clamp(o.x, -W / 2 + o.r, W / 2 - o.r); o.z = clamp(o.z, -D / 2 + o.r, D / 2 - o.r); }
        o.wx += nx * push * 14; o.wz += nz * push * 14; this.touch(o); this.wake(o);
      }
    }
  }
  sim(o, dt) {
    if (o.mv) { this.active.delete(o.id); return; } const boxes = this.shop.boxes; if (o.ring > 0) { o.ring -= dt; if (this.R() < dt * 22) { o.wx += (this.R() - .5) * 3; o.wz += (this.R() - .5) * 3; } }
    if (!o.own) {
      o.vy -= GRAV * dt; const fall = o.vy, hit = slide(o, o.vx * dt, o.vy * dt, o.vz * dt, boxes, 0); if (hit & 1) o.vx *= -.35; if (hit & 2) o.vz *= -.35;
      o.x = clamp(o.x, -W / 2 + o.r, W / 2 - o.r); o.z = clamp(o.z, -D / 2 + o.r, D / 2 - o.r);
      if (o.gr) { if (fall < -2.2) { o.vy = -fall * .32; o.gr = 0; o.wx += (this.R() - .5) * fall; o.wz += (this.R() - .5) * fall; if (this.phase !== 'hide') this.ev('toc', { x: r2(o.x), y: r2(o.y), z: r2(o.z), n: Math.min(9, Math.round(-fall)) }, { hear: false }); } else o.vy = 0; const k = Math.max(0, 1 - dt * 6); o.vx *= k; o.vz *= k; }
    }
    const k = 95 / (.6 + o.h), c = 2.6; o.wx += (-k * o.tx - c * o.wx) * dt; o.wz += (-k * o.tz - c * o.wz) * dt; o.tx = clamp(o.tx + o.wx * dt, -1.1, 1.1); o.tz = clamp(o.tz + o.wz * dt, -1.1, 1.1); this.touch(o);
    if (Math.abs(o.tx) + Math.abs(o.tz) < .012 && Math.abs(o.wx) + Math.abs(o.wz) < .12 && Math.abs(o.vx) + Math.abs(o.vz) < .05 && o.gr && o.ring <= 0) { o.tx = o.tz = o.wx = o.wz = o.vx = o.vz = o.vy = 0; this.active.delete(o.id); }
  }
}
