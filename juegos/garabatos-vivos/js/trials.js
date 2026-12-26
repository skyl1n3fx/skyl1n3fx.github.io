// Las cuatro pruebas. Cada una es un mundo pequeño con sus superficies, sus reglas y sus bots. Sin DOM.
// El anfitrión las ejecuta enteras (auth); un invitado ejecuta la misma prueba solo para su propia criatura.
import { Critter, collide, DT, B, F } from './critter.js';
import { rng, N } from './doodle.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), fin = (v, a, b) => typeof v === 'number' && v >= a && v <= b;

class Trial {
  // list: [{ id, rig, bot, team }]
  constructor({ seed = 1, list = [], auth = true, own = null }) {
    this.seed = seed; this.r = rng(seed); this.dice = rng(seed ^ 0x5bd1e995); this.auth = auth; this.own = own; this.t = 0; this.frozen = true; this.over = 0; this.ev = []; this.segs = []; this.boxes = []; this.canJump = true; this.strikes = true; this.solid = false; this.drops = []; this.cap = 60;
    this.build(list); this.cs = new Map();
    list.forEach((p, i) => { const s = this.spot(i, list.length, p), c = new Critter(p.id, p.rig, s[0], s[1]); c.bot = p.bot; c.slot = i; c.team = p.team ?? i % 2; if (s[2] < 0) c.flip(); c.turned = 0; c.got = new Set(); c.st = { hits: 0, taken: 0, falls: 0, jumps: 0, tacks: 0, beats: 0, ink: 0 }; c.skill = 0.5 + this.dice() * 0.45; c.wait = this.dice() * 0.4; this.cs.set(p.id, c); });
  }
  emit(e) { if (this.auth || e.id === this.own) this.ev.push(e); }
  runs(c) { return this.auth || c.id === this.own; }
  input(id, bits, at) { const c = this.cs.get(id); if (c) { c.latch |= bits & 3 & ~c.bits; c.bits = bits & 3; if (at !== undefined) c.at = at; } }

  step() {
    this.t += DT; if (this.over) this.over += DT;
    if (!this.frozen) this.update();
    for (const c of this.cs.values()) {
      if (!this.runs(c)) { if (c.tgt) follow(c, c.tgt); continue; }
      if (this.auth && c.bot && !this.frozen && !this.over) this.think(c);
      if (this.over && this.auth) { this.cheer ||= new Set(this.rank().slice(0, Math.ceil(this.cs.size / 2))); c.bits = this.cheer.has(c.id) && this.over > 0.4 && Math.floor(this.over * 1.7 + c.slot * 0.37) % 2 ? B.imp : 0; }
      c.step(this); if (!this.frozen && !c.out) this.rules(c);
    }
    if (this.solid) { const l = [...this.cs.values()]; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (!l[i].out && !l[j].out && (this.auth || l[i].id === this.own || l[j].id === this.own)) collide(l[i], l[j]); }
    if (this.auth && !this.frozen && this.strikes) for (const c of this.cs.values()) if (c.act > 0.05 && c.act < 0.24 && !c.out) this.strike(c);
    if (this.auth && !this.frozen && !this.over && this.finished()) { this.over = DT; this.emit({ k: 'fin' }); }
  }
  update() {} rules() {} spot(i) { return [i * 60, -80, 1]; } build() {} think() {} finished() { return this.t > this.cap; }
  pace(c) { return this.frozen || this.over ? 0 : c.face * c.rig.speed; }
  jump(c) { c.kick(0, -c.rig.jump - Math.max(0, c.vy) - Math.min(0, c.vy) * 0.5); c.squish(-170); c.st.jumps++; this.emit({ k: 'jump', id: c.id }); }
  action(c) { if (c.acd > 0) return; c.act = 0.3; c.acd = 0.95; c.struck = new Set(); c.kick(c.face * 175, -50); c.squish(150, 1, 0); this.emit({ k: 'act', id: c.id }); }
  tip(c) { return [c.x + c.face * c.rig.reach * 0.8 * Math.cos(c.a), c.y + c.face * c.rig.reach * 0.8 * Math.sin(c.a)]; }
  strike(c) {
    const [tx, ty] = this.tip(c);
    for (const o of this.cs.values()) {
      if (o === c || o.out || o.done || o.inv > 0 || c.struck?.has(o.id)) continue;
      const k = clamp(((o.x - c.x) * (tx - c.x) + (o.y - c.y) * (ty - c.y)) / ((tx - c.x) ** 2 + (ty - c.y) ** 2 || 1), 0.2, 1), x = c.x + (tx - c.x) * k, y = c.y + (ty - c.y) * k;
      if (Math.hypot(o.x - x, o.y - y) > o.rig.rad * 0.85 + 12) continue;
      c.struck.add(o.id); const f = (this.kb || 400) * c.rig.pow * c.rig.mass ** 0.35 / o.rig.mass ** 0.75 * (o.brace ? 0.35 : 1);
      o.kick(c.face * f, -f * 0.55 - 60, c.face * f * 0.012 * (this.dice() - 0.2)); o.squish(Math.min(620, f * 1.1), 1, 0); o.stun = Math.max(o.stun, (this.st || 0.4) * (o.rig.hat ? 0.65 : 1)); o.inv = Math.max(o.inv, 0.35); c.kick(-c.face * 60, 0);
      c.st.hits++; o.st.taken++; this.emit({ k: 'hit', id: o.id, by: c.id, x: Math.round(x), y: Math.round(y), f: Math.round(f) });
    }
  }
  yAt(s, x) { return s.y1 + (s.y2 - s.y1) * (x - s.x1) / (s.x2 - s.x1); }
  ground(x, y, max, c) {
    let best = null, by = 1e9;
    for (const s of this.segs) { if (s.off || x < s.x1 || x > s.x2) continue; const g = this.yAt(s, x); if (g >= y - 3 && g - y <= max && g < by && c.y < g) { by = g; best = s; } }
    for (const b of this.boxes) { if (b.off || x < b.x || x > b.x + b.w) continue; if (b.y >= y - 3 && b.y - y <= max && b.y < by) { by = b.y; best = b; } }
    return best && { y: by, s: best };
  }
  touch(c, X) {
    const P = c.P, R = c.rig.rad + 12, mu = 0.12;
    for (const s of this.segs) {
      if (s.off || c.x + R < s.x1 || c.x - R > s.x2 || c.y > this.yAt(s, clamp(c.x, s.x1, s.x2)) || c.y + R < Math.min(s.y1, s.y2)) continue;
      const l = Math.hypot(s.x2 - s.x1, s.y2 - s.y1), nx = (s.y2 - s.y1) / l, ny = -(s.x2 - s.x1) / l;
      for (let i = 0; i < N * 2; i += 2) { if (P[i] < s.x1 || P[i] > s.x2) continue; const d = P[i + 1] - this.yAt(s, P[i]); if (d > 0) c.push(i, nx, ny, d * -ny, mu, X); }
    }
    for (const b of this.boxes) {
      if (b.off || c.x + R < b.x || c.x - R > b.x + b.w || c.y + R < b.y || c.y - R > b.y + b.h) continue;
      for (let i = 0; i < N * 2; i += 2) {
        const x = P[i], y = P[i + 1]; if (x <= b.x || x >= b.x + b.w || y <= b.y || y >= b.y + b.h) continue;
        const l = x - b.x, r = b.x + b.w - x, t = y - b.y; let side = c.x < b.x ? 1 : c.x > b.x + b.w ? 2 : 0;
        if (X[i + 1] <= b.y + 3 || (!side && c.y < b.y)) side = 0; else if (!side) side = l < r ? 1 : 2;
        if (!side) c.push(i, 0, -1, t, mu, X); else { c.push(i, side === 1 ? -1 : 1, 0, side === 1 ? l : r, 0.02, X); c.wall = b; c.wallT = this.t; }
      }
    }
  }
  collect(c) { for (let i = 0; i < this.drops.length; i++) { const d = this.drops[i]; if (!c.got.has(i) && Math.abs(d[0] - c.x) < c.rig.rad + 16 && Math.abs(d[1] - c.y) < c.rig.rad + 18) { c.got.add(i); c.st.ink++; this.emit({ k: 'drop', id: c.id, x: d[0], y: d[1] }); } } }
  extra() { return []; } load() {}
  snap(ack = () => 0) { return { t: 'w', T: Math.round(this.t * 1000) / 1000, c: [...this.cs.values()].map(c => c.tuple(ack(c.id))), x: this.extra() }; }
}

// Criatura remota: el cuerpo entero va donde dice la red y lo blando sigue temblando por su cuenta
export function follow(c, g) {
  c.O.set(c.P); c.ox = c.x; c.oy = c.y; c.oa = c.a; if (c.turned > 0) c.turned = Math.max(0, c.turned - DT * 7);
  const left = !!(g.fl & F.left); if (left !== c.face < 0) c.flip();
  const dvx = g.vx - c.vx, dvy = g.vy - c.vy, j = Math.hypot(dvx, dvy); if (j > 170) c.squish(Math.min(500, j * 0.7), Math.abs(dvx) / j, Math.abs(dvy) / j);
  c.kick(dvx, dvy, g.w - c.w);
  const { P, V, Q } = c, soft = 0.24 + 0.2 * (1 - c.rig.soft), X = c.tmp || (c.tmp = new Float64Array(N * 2)), cs = Math.cos(g.a), sn = Math.sin(g.a);
  for (let s = 0; s < 2; s++) for (let i = 0; i < N * 2; i += 2) { X[i] = P[i]; X[i + 1] = P[i + 1]; const vx = V[i] - g.vx, vy = V[i + 1] - g.vy; const tx = c.x + Q[i] * cs - Q[i + 1] * sn, ty = c.y + Q[i] * sn + Q[i + 1] * cs; P[i] += vx * DT / 2; P[i + 1] += vy * DT / 2; P[i] += (tx - P[i]) * soft; P[i + 1] += (ty - P[i + 1]) * soft; V[i] = (P[i] - X[i]) * 120 * 0.985 + g.vx; V[i + 1] = (P[i + 1] - X[i + 1]) * 120 * 0.985 + g.vy; }
  let x = 0, y = 0; for (let i = 0; i < N * 2; i += 2) { x += P[i] / N; y += P[i + 1] / N; } for (let i = 0; i < N * 2; i += 2) { P[i] += g.x - x; P[i + 1] += g.y - y; }
  c.x = g.x; c.y = g.y; c.a = g.a; c.vx = g.vx; c.vy = g.vy; c.w = g.w; c.ground = !!(g.fl & F.ground); c.out = !!(g.fl & F.out); c.brace = !!(g.fl & F.brace); c.glide = !!(g.fl & F.glide); c.stun = g.fl & F.stun ? 0.1 : 0; c.inv = g.fl & F.inv ? 0.1 : 0; if (!c.done && g.fl & F.done) c.done = 1;
  if (g.fl & F.act) { if (c.act <= 0) c.act = 0.3; } if (c.act > 0) c.act = Math.max(0, c.act - DT);
  c.score = g.score; c.phase += c.ground ? Math.abs(c.vx) * DT * 0.1 : DT * 9;
  if (Math.abs(c.P[0] - c.O[0]) > 160 || Math.abs(c.y - c.oy) > 160) { c.O.set(c.P); c.ox = c.x; c.oy = c.y; }
}

// ---- 1. Carrera de obstáculos ----
export class Carrera extends Trial {
  build() {
    const r = this.r, seg = (a, b) => this.segs.push({ x1: a, y1: 0, x2: b, y2: 0 }); this.obs = []; this.checks = [0]; this.cap = 75; this.kb = 330; this.st = 0.35;
    const box = (x, h, w, k = 'libro', o = {}) => { const b = { x, y: -h, w, h: h + 30, k, i: this.obs.length, ...o }; this.boxes.push(b); this.obs.push({ k, x, w, h, b }); return b; }, put = (k, x, w, o = {}) => this.obs.push({ k, x, w, h: 0, ...o });
    let x = 420, from = -400; const pool = ['libro', 'hueco', 'bolas', 'chinchetas', 'goma', 'tinta', 'pendulo', 'rampa', 'escalera'], order = []; let bag = [];
    while (order.length < 13) { if (!bag.length) bag = pool.slice(); order.push(bag.splice(Math.floor(r() * bag.length), 1)[0]); } order[0] = 'libro'; if (order[1] === 'libro') order[1] = 'hueco';
    const drop = (a, b) => this.drops.push([Math.round(a), Math.round(b)]);
    for (const k of order) {
      this.checks.push(x - 190);
      if (k === 'libro') { const w = 80 + r() * 60, h = 38 + r() * 26; box(x, h, w); drop(x + w / 2, -h - 95); x += w; }
      else if (k === 'escalera') { for (let i = 0; i < 3; i++) box(x + i * 92, 34 * (i + 1), 92); drop(x + 230, -200); x += 276; }
      else if (k === 'hueco') { const w = 105 + r() * 45; seg(from, x); from = x + w; put(k, x, w); drop(x + w / 2, -110); x += w; }
      else if (k === 'bolas') { box(x, 118, 62, 'bolas', { hp: 3 }); x += 62; }
      else if (k === 'chinchetas') { const w = 40 + Math.floor(r() * 2) * 26; put(k, x, w); drop(x + w / 2, -105); x += w; }
      else if (k === 'goma') { put(k, x, 84); box(x + 84 + 70, 128, 120, 'libro'); drop(x + 214, -225); x += 274; }
      else if (k === 'tinta') { const w = 120 + r() * 50; put(k, x, w); drop(x + w / 2, -90); x += w; }
      else if (k === 'pendulo') { put(k, x + 60, 60, { ph: r() * 6 }); x += 150; }
      else if (k === 'rampa') { this.segs.push({ x1: x, y1: 0, x2: x + 190, y2: -84, k: 'rampa' }); put(k, x, 190); drop(x + 262, -165); drop(x + 300, -140); x += 190; }
      x += 215 + r() * 90;
    }
    this.len = x + 40; seg(from, this.len + 2600); this.segs.sort((a, b) => a.x1 - b.x1);
  }
  spot(i) { return [-40 - i * 34 + 100, -90, 1]; }
  pendulum(o) { const a = Math.sin(this.t * 2.1 + o.ph) * 0.75; return [o.x + 30 + Math.sin(a) * 210, -250 + Math.cos(a) * 210]; }
  pace(c) {
    if (this.frozen) return 0; if (c.done) return c.x > this.len + 120 + c.slot * 45 ? 0 : 130; if (this.over) return 0;
    const lead = Math.max(...[...this.cs.values()].map(o => o.x)), help = 1 + clamp((lead - c.x) / 2600, 0, 0.16); // quien va detrás aprieta un poco
    return c.rig.speed * help * (c.wet ? 0.42 : 1) * (c.act > 0 ? 1.25 : 1);
  }
  jump(c) { super.jump(c); if (this.t - (c.stuckT || 0) > 0 && c.stuck > 5) { c.kick(30, -190); c.stuck = 2; } }
  break(b, id) { if (b.off) return; b.off = true; if (this.auth) this.ev.push({ k: 'crack', id, i: b.i, x: Math.round(b.x + b.w / 2), y: Math.round(b.y + 50) }); }
  rules(c) {
    c.wet = false; this.collect(c);
    if (!c.done) { if (c.x > (c.far || 0) + 8) { c.far = c.x; c.stuck = 0; } else c.stuck = (c.stuck || 0) + DT; }
    if (c.stuck > 9 && this.auth && !c.done) { c.stuck = 0; this.back(c, c.x + 150); }
    const low = c.y + c.rig.bottom + c.rig.clear;
    for (const o of this.obs) {
      if (o.x > c.x + 260 || o.x + o.w < c.x - 160) continue;
      if (o.k === 'tinta' && low > -9 && c.x > o.x && c.x < o.x + o.w) { c.wet = true; if (this.t - (c.plop || 0) > 0.35) { c.plop = this.t; this.emit({ k: 'plop', id: c.id }); } }
      else if (o.k === 'chinchetas' && low > -13 && c.x + 10 > o.x && c.x - 10 < o.x + o.w && c.inv <= 0) { c.stun = 0.5; c.inv = 1.1; c.st.tacks++; const back = c.x < o.x + o.w / 2; c.kick((back ? -210 : 150) - c.vx, -300 - c.vy, back ? -4 : 3); c.squish(260); this.emit({ k: 'tack', id: c.id }); }
      else if (o.k === 'goma' && low > -20 && c.x > o.x - 6 && c.x < o.x + o.w + 6 && c.vy > -60 && this.t - (c.boing || 0) > 0.25) { c.boing = this.t; c.jt = 0.12; c.kick(40, -930 - c.vy); c.squish(-300); this.emit({ k: 'boing', id: c.id, i: this.obs.indexOf(o) }); }
      else if (o.k === 'pendulo' && c.inv <= 0) { const [px, py] = this.pendulum(o); if (Math.hypot(px - c.x, py - c.y) < c.rig.rad * 0.85 + 26) { const s = Math.sign(c.x - px) || -1; c.kick(s * 330 - c.vx, -260 - c.vy, s * 5); c.squish(420, 1, 0); c.stun = 0.4; c.inv = 0.9; this.emit({ k: 'bonk', id: c.id }); } }
      else if (o.k === 'bolas' && !o.b.off && this.auth) {
        const gap = o.x - c.x; if (c.act > 0.05 && c.x < o.x + 30 && gap < c.rig.reach + 12) this.break(o.b, c.id);
        else if (c.wall === o.b && this.t - c.wallT < 0.05) { o.b.hp -= DT * (0.8 + c.rig.mass * 0.5); if (o.b.hp <= 0) this.break(o.b, c.id); }
      }
    }
    if (c.y > 210) { c.st.falls++; this.emit({ k: 'fall', id: c.id }); this.back(c); }
    if (!c.done && c.x > this.len) { c.done = this.t; c.score = 1e4; this.emit({ k: 'goal', id: c.id }); } else if (!c.done) c.score = clamp(c.x / this.len, 0, 1) * 1000;
  }
  back(c, x) { // vuelve al último punto seguro, o pasado el hueco si ya insistió dos veces
    const o = this.obs.find(o => o.k === 'hueco' && c.x > o.x - 60 && c.x < o.x + o.w + 60), key = o ? o.x : 0; c.tries = c.gapAt === key ? (c.tries || 0) + 1 : 1; c.gapAt = key;
    if (x === undefined) x = o ? (c.tries > 2 ? o.x + o.w + 60 : o.x - 120) : Math.max(...this.checks.filter(k => k < c.x - 40), 0);
    if (c.face < 0) c.flip(); c.put(x, -190); c.inv = 1; c.stun = 0; c.tele = this.t;
  }
  think(c) {
    let bits = 0; const v = Math.max(90, c.vx); if (c.jt > 0) bits |= B.imp;
    for (const o of this.obs) {
      const d = o.x - c.x; if (d > 260 || d < -70 || o.b?.off || o.x + o.w < c.x) continue; if (c.miss?.[0] !== o) c.miss = [o, this.dice() > c.skill + 0.32, 0.8 + this.dice() * 0.5];
      const near = d < c.rig.rad + 6 + v * 0.13 * c.miss[2];
      if (o.k === 'bolas') { if (d < c.rig.reach + 14 && c.acd <= 0) bits |= B.act; }
      else if (o.k === 'pendulo') { const [px, py] = this.pendulum(o); if (Math.abs(px - c.x) < 90 && py > -70 && this.dice() < 0.08) bits |= B.imp; }
      else if (o.k === 'goma' || o.k === 'rampa') { if (o.k === 'rampa' && c.x > o.x + 160 && c.ground) bits |= B.imp; }
      else if (near && !c.miss[1] && c.ground && d > -20) bits |= B.imp;
      else if (o.b && c.wall === o.b && this.t - c.wallT < 0.1 && this.dice() < 0.1) bits |= B.imp;
    }
    if (c.acd <= 0) for (const o of this.cs.values()) if (o !== c && !o.done && o.x > c.x && o.x - c.x < c.rig.reach + 18 && Math.abs(o.y - c.y) < 40 && this.dice() < 0.012) bits |= B.act;
    if (c.stuck > 1.5 && this.dice() < 0.05) bits |= B.imp; c.bits = bits;
  }
  finished() { const l = [...this.cs.values()], n = l.filter(c => c.done); if (n.length && !this.first) this.first = this.t; const hum = l.filter(c => !c.bot && !c.done).length; return n.length === l.length || this.t > this.cap || (this.first && this.t > this.first + (hum ? 14 : 5)); }
  left() { return this.first ? Math.max(0, this.first + 14 - this.t) : null; }
  rank() { return [...this.cs.values()].sort((a, b) => (a.done ? a.done : 1e6 - a.x) - (b.done ? b.done : 1e6 - b.x)).map(c => c.id); }
  extra() { return [this.first ? Math.round(this.first * 100) : 0, ...this.boxes.filter(b => b.off).map(b => b.i)]; }
  load(x) { if (fin(x[0], 1, 1e5)) this.first = x[0] / 100; for (const i of x.slice(1, 40)) { const b = this.boxes.find(b => b.i === i); if (b) b.off = true; } }
}

// ---- 2. Sumo sobre la goma de borrar ----
export class Sumo extends Trial {
  build() { this.wide = this.w0 = 820; this.tilt = 0; this.tv = 0; this.cap = 52; this.solid = true; this.kb = 450; this.st = 0.45; this.seg = { x1: -410, y1: 0, x2: 410, y2: 0 }; this.segs.push(this.seg); this.lives = 3; }
  spot(i, n) { const x = ((i + 0.5) / n - 0.5) * 660; return [x, -90, x < 0 ? 1 : -1]; }
  update() {
    if (this.auth) this.wide = Math.max(250, this.w0 - Math.max(0, this.t - 6) * 13);
    let m = 0; for (const c of this.cs.values()) if (!c.out && c.ground) m += c.x * c.rig.mass; this.tv += (clamp(m / 9000, -0.12, 0.12) - this.tilt) * 9 * DT - this.tv * 2.4 * DT; if (this.auth) this.tilt += this.tv * DT;
    const h = this.wide / 2; Object.assign(this.seg, { x1: -h, x2: h, y1: -h * this.tilt, y2: h * this.tilt });
  }
  rival(c) { let b = null, d = 1e9; for (const o of this.cs.values()) if (o !== c && !o.out && o.y < 120) { const e = Math.abs(o.x - c.x) + (o.inv > 0 ? 250 : 0); if (e < d) { d = e; b = o; } } return b; }
  pace(c) {
    c.brace = false; if (this.frozen || this.over) return 0; const o = this.rival(c); if (!o) return 0; const s = Math.sign(o.x - c.x) || 1;
    if (s !== c.face && c.ground && this.t - (c.spun || 0) > 0.35 && Math.abs(o.x - c.x) > 12) { c.flip(); c.spun = this.t; }
    if (c.bits & B.act && c.act <= 0 && c.ground) { c.brace = true; return 0; } // mantener la acción clava las patas
    const edge = this.wide / 2 - 34; if (c.x * c.face > edge) return 0; return c.face * c.rig.speed * 0.62;
  }
  jump(c) { c.kick(c.face * 235, -c.rig.jump * 0.78 - Math.max(0, c.vy)); c.squish(-170); c.st.jumps++; this.emit({ k: 'jump', id: c.id }); }
  rules(c) {
    c.kick(this.tilt * 420 * DT * (c.ground ? 1 : 0), 0); c.score = this.lives - c.fell; if (!this.auth) return;
    if (c.y > 260 && !c.gone) { c.gone = this.t; c.fell++; c.st.falls++; c.score = this.lives - c.fell; c.ko = this.t; c.out = true; const by = c.lastBy; this.ev.push({ k: 'ko', id: c.id, by: by !== undefined && this.t - c.lastT < 4 ? by : -1, x: Math.round(c.x) }); }
  }
  step() {
    super.step(); if (!this.auth) return;
    for (const c of this.cs.values()) if (c.out && c.y > 700) c.put(c.x, 700); // quien cae espera debajo, sin salirse de los márgenes que acepta la red
    for (const e of this.ev) if (e.k === 'hit') { const c = this.cs.get(e.id); c.lastBy = e.by; c.lastT = this.t; }
    for (const c of this.cs.values()) if (c.gone && c.fell < this.lives && this.t - c.gone > 1.3 && !this.over) { c.gone = 0; c.out = false; c.put((this.dice() - 0.5) * this.wide * 0.4, -330); c.inv = 1.8; c.stun = 0; }
  }
  think(c) {
    c.wait -= DT; const o = this.rival(c); if (!o) return (c.bits = 0); const d = Math.abs(o.x - c.x), edge = this.wide / 2 - Math.abs(c.x), front = (o.x - c.x) * c.face > 0; let bits = 0;
    if (c.wait <= 0) { c.wait = 0.12 + this.dice() * (0.75 - c.skill * 0.5); if (front && d < c.rig.reach + o.rig.rad * 0.7 && c.acd <= 0) bits |= B.act; else if (d > 70 && d < 180 && this.dice() < 0.3 && c.x * c.face < this.wide / 2 - 150) bits |= B.imp; else if (edge < 60 && d < 90 && this.dice() < 0.35 * c.skill) bits |= B.imp; }
    else if (edge < 70 && d < 80 && c.skill > 0.7 && c.acd > 0.2) bits |= B.act;
    c.bits = bits;
  }
  finished() { return this.t > this.cap || [...this.cs.values()].filter(c => c.fell < this.lives).length <= 1; }
  left() { return Math.max(0, this.cap - this.t); }
  rank() { return [...this.cs.values()].sort((a, b) => a.fell - b.fell || (a.fell >= this.lives ? b.ko - a.ko : 0) || b.st.hits - a.st.hits || a.slot - b.slot).map(c => c.id); }
  extra() { return [Math.round(this.wide), Math.round(this.tilt * 1e4)]; }
  load(x) { if (fin(x[0], 100, 900)) this.wide = x[0]; if (fin(x[1], -3000, 3000)) this.tilt = x[1] / 1e4; }
}

// ---- 3. Salto de cuadernos ----
export class Cuadernos extends Trial {
  build() {
    const r = this.r; this.half = 330; this.cap = 62; this.strikes = false; this.gap = 118; this.top = 34 * this.gap; this.ink = 190; this.segs.push({ x1: -330, y1: 0, x2: 330, y2: 0, vx: 0, k: 'suelo' }); this.plats = []; let x = (r() - 0.5) * 240;
    for (let i = 1; i <= 34; i++) {
      const w = i === 34 ? 420 : 140 + r() * 60 - i * 0.7, q = r(), k = i < 4 || i === 34 ? 'tapa' : q < 0.2 ? 'corre' : q < 0.38 ? 'hoja' : q < 0.5 ? 'espiral' : 'tapa'; x = i === 34 ? 0 : clamp(x + (r() < 0.5 ? -1 : 1) * (70 + r() * 110), -245, 245);
      const s = { x0: x, w, x1: x - w / 2, x2: x + w / 2, y1: -i * this.gap, y2: -i * this.gap, vx: 0, k, i, c: 1 + Math.floor(r() * 8), ph: r() * 6, A: k === 'corre' ? Math.min(90, 320 - w / 2 - Math.abs(x)) : 0, gone: 0 }; this.plats.push(s); this.segs.push(s);
      if (i % 3 === 2) this.drops.push([Math.round(x), -i * this.gap - 74]);
    }
  }
  spot(i, n) { return [((i + 0.5) / n - 0.5) * 520, -80, i % 2 ? -1 : 1]; }
  update() {
    if (this.auth && this.t > 4) this.ink -= (30 + this.t * 0.55) * DT;
    for (const s of this.plats) {
      if (s.A) { const a = this.t * 1.1 + s.ph; s.vx = Math.cos(a) * s.A * 1.1; const x = s.x0 + Math.sin(a) * s.A; s.x1 = x - s.w / 2; s.x2 = x + s.w / 2; }
      if (s.k === 'hoja' && this.auth) { if (s.step && !s.off && this.t - s.step > 0.75) { s.off = true; s.step = 0; s.gone = this.t; this.ev.push({ k: 'rip', i: s.i, x: Math.round(s.x0), y: s.y1 }); } if (s.off && this.t - s.gone > 3.2) s.off = false; }
    }
  }
  pace(c) {
    if (this.frozen || this.over || c.done) return 0;
    if (c.x > this.half - c.rig.rad * 0.8 && c.face > 0 || c.x < -this.half + c.rig.rad * 0.8 && c.face < 0) c.flip();
    else if (c.ground && c.surf?.k && c.surf.k !== 'suelo' && this.t - (c.spun || 0) > 0.2 && (c.face > 0 ? c.x > c.surf.x2 - 14 : c.x < c.surf.x1 + 14)) { c.flip(); c.spun = this.t; }
    return c.face * c.rig.speed * (c.ground ? 0.8 : 1);
  }
  action(c) {
    if (c.ground) { c.flip(); c.spun = this.t; c.kick(-c.vx * 0.8, -60); this.emit({ k: 'turn', id: c.id }); }
    else if (!c.used) { c.used = true; c.jt = 0; c.kick(0, -(500 + c.rig.wings * 80) - c.vy); c.squish(-200); this.emit({ k: 'flap', id: c.id }); }
  }
  rules(c) {
    this.collect(c); const s = c.surf;
    if (c.ground && s?.k === 'hoja' && this.auth && !s.step && !s.off) s.step = this.t;
    if (c.ground && s?.k === 'espiral' && c.vy > -80 && !(this.t - c.boing < 0.3)) { c.boing = this.t; c.ground = false; c.jt = 0.1; c.kick(0, -940 - c.vy); c.squish(-300); this.emit({ k: 'boing', id: c.id, i: s.i }); }
    if (c.y + c.rig.rad * 0.5 > this.ink && !(this.t - c.dunk < 0.4)) { c.dunk = this.t; c.jt = 0.1; c.used = false; c.st.falls++; c.stun = 0.25; c.kick(0, -760 - c.vy, 3); c.squish(-200); this.emit({ k: 'dunk', id: c.id }); }
    const h = clamp(-c.y - 40, 0, this.top); if (h > c.score) c.score = h;
    if (!c.done && c.ground && -c.y > this.top) { c.done = this.t; c.score = this.top + 100; this.emit({ k: 'goal', id: c.id }); }
  }
  think(c) {
    let bits = 0; c.wait -= DT; if (c.jt > 0) bits |= B.imp; const feet = c.y + c.rig.bottom, v = c.rig.speed; if (c.done) return (c.bits = 0);
    if (c.ground) {
      const next = this.plats.filter(s => !s.off && s.y1 < feet - 40 && s.y1 > feet - 175).sort((a, b) => b.y1 - a.y1)[0];
      if (next && c.wait <= 0) { const land = c.x + c.face * v * 0.62, m = (next.x1 + next.x2) / 2 + next.vx * 0.6; if (Math.abs(land - m) < next.w * 0.5) { bits |= B.imp; c.wait = 0.5 + (1.12 - c.skill) * this.dice() * 1.9; } else if ((m - c.x) * c.face < 0 && Math.abs(m - c.x) > 50 && this.dice() < 0.06) { bits |= B.act; c.wait = 0.2; } }
    } else if (c.vy > 60 && !c.used) { const under = this.plats.some(s => !s.off && c.x > s.x1 && c.x < s.x2 && s.y1 > feet && s.y1 < feet + 120); if (!under && this.dice() < 0.2 * c.skill) bits |= B.act; }
    c.bits = bits;
  }
  finished() { const l = [...this.cs.values()], n = l.filter(c => c.done).length; if (n && !this.first) this.first = this.t; return n === l.length || this.t > this.cap || (this.first && this.t > this.first + (l.some(c => !c.bot && !c.done) ? 12 : 4)); }
  left() { return Math.min(this.first ? this.first + 12 - this.t : 99, this.cap - this.t); }
  rank() { return [...this.cs.values()].sort((a, b) => (a.done || 1e6 - a.score) - (b.done || 1e6 - b.score)).map(c => c.id); }
  extra() { return [Math.round(this.ink), this.first ? Math.round(this.first * 100) : 0, ...this.plats.filter(s => s.off).map(s => s.i)]; }
  load(x) { if (fin(x[0], -4000, 400)) this.ink = x[0]; if (fin(x[1], 1, 1e5)) this.first = x[1] / 100; const off = new Set(x.slice(2, 40)); for (const s of this.plats) s.off = off.has(s.i); }
}

// ---- 4. Tirón de cuerda ----
export const strength = r => clamp(0.52 + r.mass * 0.32 + (r.grip - 0.6) * 0.45, 0.7, 1.6);
export class Cuerda extends Trial {
  build(list) {
    this.canJump = false; this.strikes = false; this.cap = 42; this.rope = 0; this.rv = 0; this.limit = 150; this.beats = []; let t = 1.4; for (let k = 0; t < 48; k++) { this.beats.push(t); t += Math.max(0.5, 0.92 - k * 0.011); }
    this.segs.push({ x1: -1200, y1: 0, x2: -64, y2: 0 }, { x1: 64, y1: 0, x2: 1200, y2: 0 }); this.n = [0, 0]; this.pos = list.map((p, i) => this.n[(p.team ?? i % 2)]++);
  }
  spot(i, n, p) { const s = (p.team ?? i % 2) ? 1 : -1; return [s * (165 + this.pos[i] * 78), -80, -s]; }
  anchor(c) { return (c.team ? 1 : -1) * (165 + this.pos[c.slot] * 78) + this.rope; }
  // Distancia al compás más cercano: 0 en el golpe, y cuánto falta para el siguiente
  beat(t) { let i = this.bi || 0; while (i < this.beats.length - 2 && this.beats[i + 1] < t) i++; while (i > 0 && this.beats[i] > t) i--; this.bi = i; const a = this.beats[i], b = this.beats[i + 1]; return t - a < b - t ? [i, t - a] : [i + 1, t - b]; }
  toNext(t) { for (const b of this.beats) if (b >= t) return b - t; return 1; }
  pull(c) {
    const at = fin(c.at, this.t - 0.35, this.t + 0.02) ? c.at : this.t, [i, d] = this.beat(at); c.at = undefined; if (c.beat === i) return;
    const e = Math.abs(d), q = e < 0.075 ? 1 : e < 0.15 ? 0.6 : 0; c.beat = i; c.str = strength(c.rig);
    if (q) { c.heave = Math.min(2, (c.heave || 0) + q * c.str); c.score += q; if (q === 1) c.st.beats++; c.squish(140, 1, 0); } else { c.heave = (c.heave || 0) * 0.4; c.slip = 0.4; }
    this.emit({ k: 'pull', id: c.id, q: q === 1 ? 2 : q ? 1 : 0 });
  }
  update() {
    const f = [0, 0], up = [0, 0];
    for (const c of this.cs.values()) {
      c.heave = (c.heave || 0) * Math.exp(-3.2 * DT); c.slip = Math.max(0, (c.slip || 0) - DT); c.air2 = c.air2 ?? 1;
      if (this.runs(c) && !this.over) { c.brace = !!(c.bits & B.act) && c.air2 > 0.02; if (c.brace) { c.air2 -= DT / 1.7; c.heave *= 0.94; } else c.air2 = Math.min(1, c.air2 + DT / 5); if ((c.bits | c.latch) & ~(c.wasP | 0) & B.imp && !c.brace) this.pull(c); c.wasP = c.bits; }
      f[c.team] += c.heave + 0.1 * strength(c.rig) + (c.brace ? 0.62 * strength(c.rig) : 0); up[c.team]++;
    }
    if (this.auth && !this.over) { this.rv += ((f[1] / (up[1] || 1) - f[0] / (up[0] || 1)) * (440 + this.t * 11) - this.rv * 2.6) * DT; this.rope = clamp(this.rope + this.rv * DT, -this.limit - 5, this.limit + 5); }
    if (this.over) { this.rope += Math.sign(this.rope) * 130 * DT * (this.over < 1.2 ? 1 : 0); }
  }
  pace(c) { const s = c.team ? 1 : -1, lost = this.over && Math.sign(this.rope) !== s; c.lean = this.over ? (lost ? -s * 0.35 : 0) : s * (0.1 + Math.min(0.42, (c.heave || 0) * 0.3 + (c.brace ? 0.25 : 0))); return clamp((this.anchor(c) - c.x) * 7, -300, 300); }
  action() {}
  rules(c) { if (c.y > 60 && !(this.t - c.dunk < 0.6)) { c.dunk = this.t; c.st.falls++; c.kick((c.team ? 1 : -1) * 60, -620 - c.vy, 4); this.emit({ k: 'dunk', id: c.id }); } }
  think(c) {
    const [i, d] = this.beat(this.t); let bits = 0; if (c.plan !== i && d > -0.2) { c.plan = i; c.off = (this.dice() + this.dice() - 1) * (0.3 - c.skill * 0.17); c.skip = this.dice() < 0.12; }
    if (c.plan === i && !c.skip && d >= c.off) { bits |= B.imp; c.skip = true; } if (this.rope * (c.team ? 1 : -1) < -60 && c.air2 > 0.5 && this.dice() < 0.006) c.hold = 0.8; if (c.hold > 0) { c.hold -= DT; bits = B.act; } c.bits = bits;
  }
  finished() { return Math.abs(this.rope) >= this.limit || this.t > this.cap; }
  left() { return Math.max(0, this.cap - this.t); }
  winner() { return this.rope >= 0 ? 1 : 0; }
  rank() { const w = this.winner(); return [...this.cs.values()].sort((a, b) => (b.team === w) - (a.team === w) || b.score - a.score || a.slot - b.slot).map(c => c.id); }
  extra() { return [Math.round(this.rope * 10), Math.round(this.rv), ...[...this.cs.values()].map(c => Math.round((c.heave || 0) * 100))]; }
  load(x) { if (fin(x[0], -4000, 4000)) this.ropeTo = x[0] / 10; let i = 2; for (const c of this.cs.values()) { if (fin(x[i], 0, 400) && c.id !== this.own) c.heave = x[i] / 100; i++; } }
}

// Desfile: sin reglas, para la presentación, el fondo del menú y la hoja de pruebas del editor
export class Desfile extends Trial {
  build(list) { this.segs.push({ x1: -4000, y1: 0, x2: 4000, y2: 0 }); this.n = list.length; this.strikes = false; this.cap = 1e9; }
  spot(i, n) { return [(i - (n - 1) / 2) * 112, -260 - i * 150, 1]; }
  pace(c) { if (c.free) return super.pace(c); const x = (c.slot - (this.n - 1) / 2) * 112; return clamp((x - c.x) * 4, -140, 140); }
  think(c) { c.wait -= DT; c.bits = 0; if (c.wait < 0) { c.wait = 1 + this.dice() * 2.6; c.bits = this.dice() < 0.7 ? B.imp : B.act; } }
}
export const KINDS = ['carrera', 'sumo', 'cuadernos', 'cuerda'], CLASSES = { carrera: Carrera, sumo: Sumo, cuadernos: Cuadernos, cuerda: Cuerda };
