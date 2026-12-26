// Reglas de la partida, sin DOM ni red. Corre en el navegador del anfitrión y decide todo.
// Las hormigas viajan en grupos (olas): una ola es una fila con cabeza en `s` sobre su ruta y `n` hormigas detrás.
import { MAPS, BREED, FORT, ACID } from './maps.js';
import { Nav, at } from './nav.js';
import { think, BOT_NAMES } from './bots.js';
export const NONE = 6, SIZE = 6, SPEED = 3.4, WIDE = 8, GAP = 0.45, LONG = 360, FOOD0 = 100, MORPH = 80, SHOE_R = 4.4, SHOE_T = 2.2, SUGAR_R = 8, SUGAR_T = 10, SPIDER_T = 14, SPIDER_R = 10, ACID_R = 7.6;
export const EMOTES = ['\\(^o^)/', '(>_<)', '(¬_¬)', '(T_T)', '(^_~)', '(o_O)'];
export const FOODS = [['Fresa', 140, 50], ['Galleta', 180, 64], ['Queso', 160, 56], ['Uva', 120, 44], ['Terrón', 140, 50], ['Rosquilla', 200, 72]]; // nombre, población que da, hormigas para moverla
export const LEVELS = ['Tranquilas', 'Despiertas', 'Voraces'];
const RATE = [1.45, 0.8, 0.7], GUARD = [1.3, 1.6, 1.6], QUEEN = 1.8, FLOW = SPEED * WIDE / GAP, BITE = 48, STOP = 1.9;
export const cleanName = n => (typeof n === 'string' ? n : '').replace(/[\p{C}\u2028\u2029]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Hormiga';
export const tail = n => Math.max(0, (n - 1) / WIDE * GAP); // largo de la fila
export const guard = n => GUARD[n.type] * (n.base ? QUEEN : 1); // cuántas atacantes cuesta cada defensora
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r10 = v => Math.round(v * 10), pick = (a, rnd) => a[Math.floor(rnd() * a.length)];

export class Match {
  constructor({ send = () => {}, map = 0, level = 1, rivals = 5, lobby = false, seed = null, rnd = Math.random, demo = false } = {}) {
    this.send = send; this.rnd = rnd; this.level = level; this.rivals = rivals; this.demo = demo; this.players = new Map(); this.nextId = 1; this.no = 0; this.paused = false; this.mapN = map;
    this.cols = Array.from({ length: SIZE }, (_, c) => ({ c, id: 0, bot: true, name: '', on: true, pw: 7, out: 0, sent: 0, ate: 0, caps: 0, lost: 0, think: 0, token: 12 })); this.names();
    this.setup(); if (seed) this.restore(seed); else if (lobby) { this.phase = 'lobby'; this.left = 0; }
  }
  names() { const pool = [...BOT_NAMES].sort(() => this.rnd() - 0.5); for (const p of this.cols) if (p.bot) p.name = pool.pop(); }
  setup() {
    this.map = MAPS[this.mapN]; this.nav = new Nav(this.map); this.time = 0; this.phase = 'ready'; this.left = 4; this.no++; this.uid = 1; this.waves = []; this.fx = []; this.clash = []; this.votes = new Set(); this.res = null;
    this.nests = this.map.nests.map((n, i) => ({ i, x: n.x, z: n.z, cap: n.cap, type: n.type, n: n.n, o: NONE, cool: this.rnd(), base: n.base, hit: 0 }));
    // Con menos colonias, las bases sobrantes quedan silvestres. Siempre lo más separadas posible.
    const total = Math.max(1 + this.rivals, this.players.size, 2), spread = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] }[Math.min(6, total)], turn = Math.floor(this.rnd() * 6);
    const order = [...this.cols].sort((a, b) => a.bot - b.bot || this.rnd() - 0.5), seats = spread.map(s => (s + turn) % 6).sort(() => this.rnd() - 0.5);
    for (const p of this.cols) Object.assign(p, { on: false, pw: 7, out: 0, sent: 0, ate: 0, caps: 0, lost: 0, think: 1 + this.rnd() * 2, token: 12 });
    order.slice(0, seats.length).forEach((p, i) => { p.on = true; const n = this.nests[this.map.bases[seats[i]]]; n.o = p.c; n.type = BREED; });
    for (const n of this.nests) if (n.base && n.o === NONE) { n.n = 130; n.cap = 360; }
    this.foods = []; this.spots = this.map.foods.map((f, i) => ({ ...f, at: 3 + i * 0.15 })); this.foodKind = Math.floor(this.rnd() * FOODS.length);
  }

  // ---------- Quién juega ----------
  humans() { return this.players.size; }
  roster() { return this.cols.filter(p => p.on).map(p => ({ c: p.c, name: p.name, bot: p.bot ? 1 : 0, pw: p.pw, out: p.out ? 1 : 0 })); }
  hello(id) { const p = this.players.get(id); return { t: 'hi', c: p ? p.c : NONE, ...this.full() }; }
  full() {
    return { no: this.no, map: this.mapN, level: this.level, rivals: this.rivals, phase: this.phase, left: this.left, r: this.roster(), n: this.nests.flatMap(n => [n.o, n.type, Math.round(n.n), n.cap]),
      w: this.waves.map(w => this.pack(w)), f: this.foods.map(f => ({ i: f.i, k: f.k, x: f.x, z: f.z, o: f.o, n: Math.round(f.n) })), e: this.fx.map(e => ({ i: e.i, k: e.k, o: e.o, x: e.x, z: e.z, a: Math.max(0, this.time - e.t0) })), res: this.res };
  }
  pack(w) { return { i: w.i, o: w.o, n: Math.round(w.n), a: w.a, b: w.b, p: w.p, s: Math.round(w.s * 100) / 100, m: w.str > 1 ? 1 : 0, k: w.k || 0 }; }
  join(name, want) {
    const id = this.nextId; if (this.players.size >= SIZE) return null;
    const free = this.cols.filter(p => p.bot), size = c => this.nests.reduce((s, n) => s + (n.o === c ? n.n : 0), 0), wanted = this.cols[want];
    let p = wanted?.bot && (wanted.on || this.phase === 'lobby') && !wanted.out ? wanted : free.filter(q => q.on && !q.out).sort((a, b) => size(b.c) - size(a.c))[0] || free.find(q => q.on) || free[0]; if (!p) return null;
    this.nextId++; Object.assign(p, { bot: false, id, name: cleanName(name) }); this.players.set(id, p); if (this.phase === 'lobby' && !p.on) this.reseat();
    this.send(id, this.hello(id)); this.send(null, { t: 'roster', r: this.roster() }); return id;
  }
  leave(id) { const p = this.players.get(id); if (!p) return; this.players.delete(id); this.votes.delete(id); p.bot = true; p.id = 0; this.name(p); this.send(null, { t: 'roster', r: this.roster() }); this.poll(); }
  name(p) { p.name = pick(BOT_NAMES.filter(n => !this.cols.some(q => q.name === n)), this.rnd); }
  reseat() { this.setup(); this.phase = 'lobby'; this.left = 0; this.send(null, { t: 'phase', ...this.full() }); }
  options(o) { if (o.map in MAPS) this.mapN = o.map; if (o.level in LEVELS) this.level = o.level; if (o.rivals >= 1 && o.rivals <= 5) this.rivals = o.rivals; if (this.phase === 'lobby') this.reseat(); }
  begin() { this.setup(); this.send(null, { t: 'phase', ...this.full() }); }
  restart() { this.mapN = (this.mapN + 1) % MAPS.length; this.begin(); }
  restore(s) { // relevo: el invitado que toma la sala trae el tablero como lo veía
    this.mapN = s.map; this.level = s.level; this.rivals = s.rivals; this.setup(); this.no = s.no; if (s.phase === 'end') { this.phase = 'ready'; return; } if (s.phase === 'lobby') { this.phase = 'lobby'; return; }
    this.phase = 'play'; this.left = s.left; for (const p of this.cols) { const r = s.r.find(q => q.c === p.c); p.on = !!r; if (r) { p.pw = r.pw; p.out = r.out; if (r.bot) p.name = r.name; } }
    s.nests.forEach((q, i) => Object.assign(this.nests[i], { o: q.o, type: q.type, n: q.n, cap: q.cap })); for (const p of this.spots) p.at = this.rnd() * 12;
  }
  recv(id, m) {
    const p = this.players.get(id); if (!p || !m || typeof m !== 'object') return;
    if (m.t === 'again') { if (this.phase === 'end') { this.votes.add(id); this.send(null, { t: 'again', n: this.votes.size, of: this.players.size }); this.poll(); } return; }
    if (p.token < 1) return; p.token--;
    if (m.t === 'em') { if (Number.isInteger(m.i) && EMOTES[m.i]) this.send(null, { t: 'em', c: p.c, i: m.i }); return; }
    if (this.phase !== 'play' || p.out) return;
    if (m.t === 'go') { if (Array.isArray(m.a) && m.a.length <= 32 && [0.25, 0.5, 1].includes(m.f)) for (const a of new Set(m.a)) this.go(p.c, a, m.b, m.f, Number.isInteger(m.k) && m.k > 0 && m.k <= 1e6 ? m.k : 0); }
    else if (m.t === 'ty') this.morph(p.c, m.i, m.k);
    else if (m.t === 'pw') this.power(p.c, m.k, m.x, m.z);
  }
  poll() { if (this.phase === 'end' && this.players.size && this.votes.size >= this.players.size) this.restart(); }

  // ---------- Órdenes ----------
  go(c, a, b, f, k = 0) {
    const n = this.nests[a]; if (!Number.isInteger(a) || !Number.isInteger(b) || !n || n.o !== c || a === b) return null;
    const q = Math.floor(n.n * f); if (q < 5 || this.waves.length > 150 || this.waves.filter(w => w.o === c).length > 36) return null;
    let to; if (b >= FOOD0) { const food = this.foods.find(o => o.i === b); if (!food) return null; to = this.meet(n, food); } else { to = this.nests[b]; if (!to) return null; }
    const p = [r10(n.x) / 10, r10(n.z) / 10, r10(to.x) / 10, r10(to.z) / 10];
    const w = { i: this.uid++, o: c, a, b, p, n: q, s: 0, k, str: n.type === FORT ? 1.4 : 1, foes: 0, wait: 0, route: this.nav.route(...p) };
    n.n -= q; this.cols[c].sent += q; this.waves.push(w); this.send(null, { t: 'nw', ...this.pack(w) }); return w;
  }
  meet(n, f) { // adelanta el tiro: dónde cruzarse con una comida que ya va en camino
    if (!f.route) return f; const p = { x: 0, z: 0 }; for (let s = f.s; s < f.route.len; s += 1) { [p.x, p.z] = at(f.route, s); if (dist(n, p) * 1.12 / SPEED <= (s - f.s) / f.v) return p; } [p.x, p.z] = at(f.route, f.route.len - 3); return p;
  }
  morph(c, i, k) { const n = this.nests[i]; if (!Number.isInteger(i) || !n || n.o !== c || ![0, 1, 2].includes(k) || k === n.type || n.n < MORPH + 10) return false; n.n -= MORPH; n.type = k; n.cool = 1; this.send(null, { t: 'ty', i, k }); return true; }
  power(c, k, x, z) {
    const p = this.cols[c]; if (![0, 1, 2].includes(k) || !(p.pw & 1 << k) || typeof x !== 'number' || typeof z !== 'number' || !(Math.hypot(x, z) < 32)) return false;
    p.pw &= ~(1 << k); const e = { i: this.uid++, k, o: c, x, z, ax: x, az: z, t0: this.time, end: this.time + [SUGAR_T, SPIDER_T, SHOE_T][k] }; this.fx.push(e); this.send(null, { t: 'pw', i: e.i, k, o: c, x, z }); return true;
  }

  // ---------- Reloj ----------
  tick(dt) {
    if (this.paused) return; this.time += dt;
    if (this.phase === 'lobby') { if ((this.beat = (this.beat || 0) + dt) > 0.8) { this.beat = 0; this.snap(); } return; }
    this.left -= dt; for (const p of this.cols) p.token = Math.min(12, p.token + dt * 7);
    if (this.phase === 'ready') { if (this.left <= 0) { this.phase = 'play'; this.left = LONG; this.send(null, { t: 'go!', left: LONG }); } }
    else if (this.phase === 'play') { this.play(dt); this.judge(); }
    else if (this.left <= 0) return this.restart();
    if ((this.beat = (this.beat || 0) + dt) >= 0.1) { this.beat %= 0.1; this.snap(); }
  }
  snap() {
    this.send(null, { t: 'w', l: Math.max(0, Math.round(this.left * 100) / 100), n: this.nests.flatMap(n => [n.o, n.type, Math.round(n.n)]), v: this.waves.flatMap(w => [w.i, Math.ceil(w.n), Math.round(w.s * 100), (w.foes ? 1 : 0) | (w.fast ? 2 : 0) | (w.siege ? 4 : 0) | (w.wait ? 8 : 0)]),
      f: this.foods.flatMap(f => [f.i, r10(f.x), r10(f.z), f.o, Math.round(f.n)]), e: this.fx.filter(e => e.k === 1).flatMap(e => [e.i, r10(e.x), r10(e.z)]), k: this.clash.flatMap(p => [r10(p.x), r10(p.z)]) });
  }
  sweet(c, x, z) { return this.fx.some(e => e.k === 0 && e.o === c && Math.hypot(e.x - x, e.z - z) < SUGAR_R); }
  guard(n) { return guard(n); } // las bases tienen reina: cuesta mucho más tomarlas
  play(dt) {
    const late = this.left < 60 ? 1.7 : 1, nests = this.nests, own = Array(7).fill(0); for (const n of nests) own[n.o]++;
    const live = own.slice(0, 6).filter(Boolean).length || 1, mean = (nests.length - own[NONE]) / live, zeal = own.map(k => Math.max(0.6, Math.min(1.7, 1 + (mean - k) * 0.13))); // quien va perdiendo cría más rápido
    for (const n of nests) {
      n.hit = Math.max(0, n.hit - dt); if (n.o === NONE) continue; const p = this.cols[n.o], hand = p.bot ? [0.72, 0.92, 1.06][this.level] : 1;
      if (n.n < n.cap) n.n = Math.min(n.cap, n.n + (1.1 + n.cap / 100 * RATE[n.type]) * hand * late * zeal[n.o] * (this.sweet(n.o, n.x, n.z) ? 4 : 1) * dt); else if (n.n > n.cap) n.n = Math.max(n.cap, n.n - 3 * dt);
    }
    if ((this.scan = (this.scan || 0) - dt) <= 0) { this.scan = 0.1; this.contacts(); }
    for (const w of this.waves) w.siege = false;
    for (const w of this.waves) this.march(w, dt);
    this.eat(dt); this.towers(dt); this.magic(dt);
    this.waves = this.waves.filter(w => w.n >= 0.5);
    for (const p of this.cols) if (p.on && p.bot && !p.out && (p.think -= dt) <= 0) { p.think = [3.6, 2.1, 1.1][this.level] * (0.75 + this.rnd() * 0.5); think(this, p.c, this.level, this.rnd); }
  }
  contacts() { // qué filas enemigas se han topado
    const W = this.waves, p = [0, 0], q = [0, 0]; this.clash = []; for (const w of W) { w.foes = 0; w.vs = []; const L = tail(w.n); w.body = []; for (let s = w.s; s > Math.max(1.6, w.s - L - 0.6); s -= 0.9) { at(w.route, s, q); w.body.push(q[0], q[1]); } }
    for (let a = 0; a < W.length; a++) { const A = W[a]; if (A.body.length === 0) continue; p[0] = A.body[0]; p[1] = A.body[1];
      for (let b = 0; b < W.length; b++) { const B = W[b]; if (A.o === B.o || !B.body.length || A.vs.includes(B)) continue;
        for (let i = 0; i < B.body.length; i += 2) if (Math.abs(B.body[i] - p[0]) < 1.25 && Math.hypot(B.body[i] - p[0], B.body[i + 1] - p[1]) < 1.25) { A.vs.push(B); B.vs.push(A); A.foes++; B.foes++; this.clash.push({ x: (p[0] + B.body[i]) / 2, z: (p[1] + B.body[i + 1]) / 2 }); break; } } }
  }
  march(w, dt) {
    if (w.n <= 0) return;
    if (w.foes) { const live = w.vs.filter(v => v.n > 0), hit = (14 + 0.16 * Math.min(w.n, 320)) * w.str * dt / Math.max(1, live.length); for (const v of live) { v.n -= hit; this.cols[v.o].lost += hit; } if (live.length) return; w.foes = 0; }
    at(w.route, w.s, P); w.fast = this.sweet(w.o, P[0], P[1]); const v = SPEED * (w.fast ? 1.6 : 1), len = w.route.len;
    if (w.b >= FOOD0) {
      const f = this.foods.find(o => o.i === w.b);
      if (f && Math.hypot(f.x - P[0], f.z - P[1]) < 2.1) {
        if (f.o === NONE || f.n <= 0.5) { f.o = w.o; f.n = 0; f.home = w.a; f.route = null; }
        const q = Math.min(w.n, (f.o === w.o ? FLOW : BITE) * dt); w.n -= q; if (f.o === w.o) f.n += q; else { f.n -= q * w.str; f.hit = 0.3; w.siege = true; this.cols[w.o].lost += q; } return;
      }
      if (w.s < len - 1.2) { w.s = Math.min(len - 1.2, w.s + v * dt); return; }
      w.wait += dt; if (!f || !f.route || f.o === NONE || w.wait > 12) this.back(w); return;
    }
    const t = this.nests[w.b];
    if (t.o === w.o) { w.s += v * dt; if (w.s >= len) { w.s = len; const q = Math.min(w.n, FLOW * dt * (w.fast ? 1.6 : 1)); w.n -= q; t.n += q; } return; }
    if (w.s < len - STOP) { w.s = Math.min(len - STOP, w.s + v * dt); return; }
    const q = Math.min(w.n, BITE * dt); w.n -= q; t.n -= q * w.str / this.guard(t); t.hit = 0.3; w.siege = true; this.cols[w.o].lost += q; if (t.o !== NONE) this.cols[t.o].lost += q;
    if (t.n <= 0) { const was = t.o; t.o = w.o; t.n = 1; t.cool = 1; this.cols[w.o].caps++; this.send(null, { t: 'cap', i: t.i, o: w.o, was }); }
  }
  back(w) { const [a, b, c, d] = w.p; w.p = [c, d, a, b]; w.route = this.nav.route(...w.p); w.s = Math.max(0, Math.min(w.route.len, w.route.len - (w.s - tail(w.n)))); w.b = w.a; w.wait = 0; this.send(null, { t: 'rv', i: w.i, s: Math.round(w.s * 100) / 100 }); }
  eat(dt) {
    for (const p of this.spots) if (p.at !== null && (p.at -= dt) <= 0 && this.left > 12) { p.at = null; const k = this.foodKind++ % FOODS.length, f = { i: FOOD0 + this.uid++, k, x: p.x, z: p.z, o: NONE, n: 0, hit: 0, route: null, s: 0, v: 1, spot: p }; this.foods.push(f); this.send(null, { t: 'fd', i: f.i, k, x: f.x, z: f.z }); }
    for (const f of [...this.foods]) {
      f.hit = Math.max(0, f.hit - dt); if (f.o === NONE) continue; if (f.n < 0.5) { f.o = NONE; f.n = 0; f.route = null; continue; }
      const need = FOODS[f.k][2]; if (f.hit || f.n < need) continue;
      if (f.route && this.nests[f.home].o !== f.o) f.route = null;
      if (!f.route) { let h = this.nests[f.home]; if (h.o !== f.o) h = this.nests.filter(n => n.o === f.o).sort((a, b) => dist(a, f) - dist(b, f))[0]; if (!h) continue; f.home = h.i; f.route = this.nav.route(r10(f.x) / 10, r10(f.z) / 10, r10(h.x) / 10, r10(h.z) / 10); f.s = 0; }
      f.v = 1.7 * Math.min(1.9, Math.sqrt(f.n / need)) * (this.sweet(f.o, f.x, f.z) ? 1.6 : 1); f.s += f.v * dt; [f.x, f.z] = at(f.route, f.s);
      if (f.s >= f.route.len - 2) { const h = this.nests[f.home], q = FOODS[f.k][1]; h.n = Math.min(h.cap + 440, h.n + f.n + q); this.cols[f.o].ate++; this.foods.splice(this.foods.indexOf(f), 1); f.spot.at = 24 + this.rnd() * 8; this.send(null, { t: 'eat', i: f.i, o: f.o, b: h.i, q, k: f.k }); }
    }
  }
  prey(c, x, z, r) { // la hormiga enemiga más cercana, vaya en fila o cargando comida
    let best = null, d0 = r; for (const w of this.waves) if (w.o !== c && w.n > 0 && w.body) for (let i = 0; i < w.body.length; i += 2) { const d = Math.hypot(w.body[i] - x, w.body[i + 1] - z); if (d < d0) { d0 = d; best = { t: w, x: w.body[i], z: w.body[i + 1], d }; } }
    for (const f of this.foods) if (f.o !== c && f.o !== NONE && f.n > 0) { const d = Math.hypot(f.x - x, f.z - z); if (d < d0) { d0 = d; best = { t: f, x: f.x, z: f.z, d }; } } return best;
  }
  hurt(t, q) { const k = Math.min(t.n, q); t.n -= k; if (t.o !== NONE) this.cols[t.o].lost += k; return k; }
  towers(dt) {
    for (const n of this.nests) { if (n.type !== ACID || n.o === NONE || n.n < 8 || (n.cool -= dt) > 0) continue; const p = this.prey(n.o, n.x, n.z, ACID_R); if (!p) { n.cool = 0.15; continue; } n.cool = 0.85; this.hurt(p.t, 12 + n.cap / 60); this.send(null, { t: 'ac', i: n.i, x: r10(p.x) / 10, z: r10(p.z) / 10 }); }
  }
  magic(dt) {
    for (const e of [...this.fx]) {
      if (e.k === 1 && this.time - e.t0 > 1.2) { // la araña baja, busca a la víctima más cercana y la sigue
        let g = this.prey(e.o, e.x, e.z, 9); if (g && Math.hypot(g.x - e.ax, g.z - e.az) > SPIDER_R) g = null; if (!g) { let d0 = SPIDER_R; for (const n of this.nests) if (n.o !== e.o && n.n > 2) { const d = Math.hypot(n.x - e.ax, n.z - e.az); if (d < d0) { d0 = d; g = { t: n, x: n.x, z: n.z, d: Math.hypot(n.x - e.x, n.z - e.z) }; } } }
        if (g) { const m = Math.min(5 * dt, Math.max(0, g.d - 1.4)); if (g.d > 0.01) { e.x += (g.x - e.x) / g.d * m; e.z += (g.z - e.z) / g.d * m; } if (g.d < 2.4 && g.t.n > 1) this.hurt(g.t, 34 * dt); }
      }
      if (this.time < e.end) continue; this.fx.splice(this.fx.indexOf(e), 1); if (e.k !== 2) continue;
      let dead = 0; for (const n of this.nests) if (Math.hypot(n.x - e.x, n.z - e.z) < SHOE_R) dead += this.hurt(n, n.n * 0.6);
      for (const w of this.waves) { if (!w.body?.length) continue; let k = 0; for (let i = 0; i < w.body.length; i += 2) if (Math.hypot(w.body[i] - e.x, w.body[i + 1] - e.z) < SHOE_R) k++; if (k) dead += this.hurt(w, w.n * k / (w.body.length / 2) * 0.9); }
      for (const f of this.foods) if (Math.hypot(f.x - e.x, f.z - e.z) < SHOE_R) dead += this.hurt(f, f.n * 0.8);
      this.send(null, { t: 'bum', i: e.i, x: e.x, z: e.z, o: e.o, q: Math.round(dead) });
    }
  }

  // ---------- Final ----------
  score() { return this.cols.filter(p => p.on).map(p => { let n = 0, a = 0; for (const h of this.nests) if (h.o === p.c) { n++; a += h.n; } for (const w of this.waves) if (w.o === p.c) a += w.n; for (const f of this.foods) if (f.o === p.c) a += f.n; return { c: p.c, n, a: Math.round(a), sent: Math.round(p.sent), ate: p.ate, caps: p.caps, out: Math.round(p.out) }; }).sort((x, y) => y.n - x.n || y.a - x.a || y.out - x.out); }
  judge() {
    const s = this.score(); for (const r of s) { const p = this.cols[r.c]; if (!p.out && !r.n && !r.a) { p.out = LONG - this.left + 1; this.send(null, { t: 'out', c: p.c }); this.send(null, { t: 'roster', r: this.roster() }); } }
    const live = s.filter(r => r.n || r.a), people = [...this.players.values()];
    const lone = live.length < 2, crushed = s[0].n >= this.nests.length * 0.8, gone = people.length > 0 && people.every(p => p.out);
    if (this.left > 0 && !lone && !crushed && !gone) return;
    this.phase = 'end'; this.left = this.demo ? 7 : this.players.size > 1 ? 25 : 90; this.res = this.score(); this.waves = []; this.fx = []; this.clash = []; this.send(null, { t: 'end', res: this.res, left: this.left, why: lone ? 'sola' : crushed ? 'dominio' : gone ? 'fuera' : 'tiempo' });
  }
}
const P = [0, 0];
