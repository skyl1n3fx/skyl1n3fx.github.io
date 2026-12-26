// La torre de un jugador: física, pieza en el globo, magias y estado compacto para la red. Sin DOM.
import { World, gap } from './phys.js';
import { F, KINDS, PIECES, SCAFFOLD, BIRD, SPECIAL, WIDTH, makeBody, makeIslet, pieceAt } from './pieces.js';

export const STEP = 1 / 60, REACH = 6.5, VOID = -8, FAST = 11, SPAWN = 7.6;
export const MODES = [
  { k: 'carrera', fall: 2.6, time: 150, goal: 15 },
  { k: 'aguante', fall: 2.9, time: 150, pieces: 18, lives: 4 },
  { k: 'linea', fall: 2.1, time: 80, line: 7 },
  { k: 'recreo', fall: 2.6, time: 9999 },
];
export const MAGIC = ['hiedra', 'cemento', 'andamio', 'viento', 'jabon', 'gigante', 'pajaro'], WHITE = 3;
export const WIND_T = 5.5, BIRD_T = 9;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), Q = Math.PI / 2;

export class Tower {
  constructor({ mode = 0, seed = 1, rnd = Math.random } = {}) {
    this.mode = mode; this.M = MODES[mode]; this.seed = seed; this.rnd = rnd; this.world = new World(); this.world.add(this.base = makeIslet());
    this.bodies = new Map(); this.next = 0; this.active = null; this.wait = 0.2; this.t = 0; this.fast = false; this.stop = false; this.over = false; this.ev = [];
    this.wind = 0; this.windDir = 1; this.soap = 0; this.giant = 0; this.birdT = 0; this.sp = SPECIAL; this.sent = new Map(); this.gone = []; this.lost = 0; this.placed = 0; this.clean = 0; this.heal = false; this.lineT = 0;
  }
  kindAt(i) { return pieceAt(this.seed, i); }
  get last() { return this.M.pieces && this.next >= this.M.pieces; }
  top() { let h = 0; for (const b of this.bodies.values()) if (b !== this.active && b.kind !== BIRD && b.touched && b.y1 > h) h = b.y1; return h; }

  // ---------- Mandos ----------
  move(n) { if (this.active && !this.active.cut) { this.tx = clamp(this.tx + n * 0.5, -REACH, REACH); this.ev.push(['move']); return true; } return false; }
  aim(x) { if (!this.active || this.active.cut) return; const t = clamp(Math.round(x * 2) / 2, -REACH, REACH); if (t !== this.tx) { this.tx = t; this.ev.push(['move']); } }
  rotate(d) { if (!this.active || this.active.cut) return false; this.ta += d * Q; this.ev.push(['turn']); return true; }
  cut() { const b = this.active; if (!b || b.cut) return false; b.cut = true; b.grav = 1; b.vx = 0; b.vy = Math.min(b.vy, -3); this.ev.push(['cut', b]); return true; }

  spawn() {
    const i = this.next++, kind = this.kindAt(i); let fl = F.act; if (this.giant > 0) { this.giant--; fl |= F.big; } if (this.soap > 0) { this.soap--; fl |= F.soap; }
    const b = makeBody(i, kind, fl); this.tx = 0; this.ta = 0; this.py = Math.max(this.top() + SPAWN, SPAWN + 0.5); b.x = -b.s * KINDS[kind].pv[0]; b.y = this.py - b.s * KINDS[kind].pv[1];
    b.grav = 0; b.fr0 = b.fr; b.fr = Math.min(b.fr, 0.2); this.active = this.put(b); this.ev.push(['spawn', b]);
  }
  put(b) { this.bodies.set(b.id, b); this.world.add(b); return b; }
  drop(b) { this.world.remove(b); this.bodies.delete(b.id); this.gone.push(b.id); }

  steer(dt) {
    const b = this.active, K = KINDS[b.kind], c = Math.cos(b.a), s = Math.sin(b.a), rx = (c * K.pv[0] - s * K.pv[1]) * b.s, ry = (s * K.pv[0] + c * K.pv[1]) * b.s;
    b.w = clamp((this.ta - b.a) * 0.32 / dt, -20, 20);
    if (b.cut) { b.vx *= 0.9; return; }
    const v = this.fast ? FAST : this.M.fall; this.py -= v * dt;
    b.vx = clamp((this.tx + (this.wind > 0 ? this.windDir * Math.sin(this.t * 3) * 0.35 + this.windDir * 0.4 : 0) - rx - b.x) * 0.36 / dt, b.side ? -2 : -16, b.side ? 2 : 16);
    b.vy = clamp((this.py - ry - b.y) / dt, -v * 1.6 - Math.abs(b.w) * 2, 6); if (Math.abs(this.py - ry - b.y) > 0.6) this.py = b.y + ry;
  }

  release(b) {
    const cut = b.cut; this.active = null; b.fl &= ~F.act; b.grav = 1; b.fr = b.fr0; const v = Math.abs(b.vy0 || b.vy); b.vy = Math.max(b.vy, -(cut ? 3.4 : this.fast ? 3 : 1.6)); b.vx *= 0.15; b.w *= 0.2;
    b.touched = true; b.rx = b.x; b.slow = 0; this.wait = 0.42; this.ev.push(['land', b, v]);
  }

  step(dt = STEP) {
    this.t += dt; const W = this.world;
    if (this.heal) { this.heal = false; W.step(1e-4); this.bind([...this.bodies.values()].filter(b => b.fl & F.ivy), true); }
    if (this.wind > 0) { this.wind -= dt; W.windX = this.windDir * (1.6 + 1.1 * Math.sin(this.t * 2.6)) * Math.min(1, this.wind); W.wakeAll(); if (this.wind <= 0) W.windX = 0; }
    if (!this.active && !this.stop && !this.over && !this.last && (this.wait -= dt) <= 0) this.spawn();
    if (this.active) { this.steer(dt); this.active.vy0 = this.active.vy; }
    if (this.bird) this.fly(dt);
    W.step(dt);
    for (const [a, b, v, x, y] of W.hits) if (a !== this.active && b !== this.active && v > 1.6) this.ev.push(['hit', a.id === 4000 ? b : a, v, x, y]);
    const act = this.active; if (act) {
      let down = false; act.side = false; for (const c of W.contacts.values()) if (c.touch && (c.A === act || c.B === act)) { const ny = c.B === act ? c.ny : -c.ny; if (ny > 0.35) down = true; else if (Math.abs(ny) < 0.35) act.side = true; }
      if (down) this.release(act);
    }
    for (const b of [...this.bodies.values()]) {
      if (b.y < VOID) { if (b === this.active) { this.active = null; this.wait = 0.4; } if (b === this.bird) this.bird = null; else if (b.kind < PIECES) { this.lost++; this.clean = 0; this.ev.push(['lost', b]); } this.drop(b); continue; }
      if (b === this.active || b.kind >= PIECES) continue;
      if (!(b.fl & F.set)) {
        b.slow = b.asleep || (Math.hypot(b.vx, b.vy) < 0.4 && Math.abs(b.w) < 0.4) ? b.slow + dt : 0;
        if (b.slow > 0.22 && W.touching(b).size) { b.fl |= F.set; b.oa = b.a; this.placed++; const tilt = Math.abs(b.a - Math.round(b.a / Q) * Q), ok = Math.abs(b.x - b.rx) < 0.08 && tilt < 0.03; this.clean = ok ? this.clean + 1 : 0; this.ev.push(['set', b, this.clean]); }
      }
    }
    if (this.M.line && !this.over) { this.lineT = this.top() > this.M.line + 0.1 ? this.lineT + dt : 0; if (this.lineT > 0.8) { this.over = true; if (this.active) { this.drop(this.active); this.active = null; } this.ev.push(['over']); } }
  }

  // ---------- Magias ----------
  cast(k, dir = this.rnd() < 0.5 ? -1 : 1) {
    const all = [...this.bodies.values()].filter(b => b !== this.active && b.kind < PIECES).sort((a, b) => b.y1 - a.y1);
    if (k === 0) this.bind(all.slice(0, 6));
    else if (k === 1) { const b = all.find(b => b.fl & F.set && !(b.fl & F.cem)) || all.find(b => !(b.fl & F.cem)); if (b) { b.fl |= F.cem | F.set; b.setStatic(true); this.world.wakeAll(); this.ev.push(['cem', b]); } }
    else if (k === 2) this.scaffold();
    else if (k === 3) { this.wind = WIND_T; this.windDir = dir; }
    else if (k === 4) this.soap = 3; else if (k === 5) this.giant = 1;
    else if (k === 6) { if (this.bird) this.drop(this.bird); const t = all[0], b = makeBody(this.sp++, BIRD, 0); b.x = t ? t.x + dir * 0.3 : dir; b.y = this.top() + 5; b.vy = -2; b.grav = 0.35; b.dir = dir; this.bird = this.put(b); this.birdT = BIRD_T; this.hop = 2.6; }
    this.ev.push(['cast', k]);
  }
  bind(list, only) {
    const set = new Set(list), pairs = new Map();
    for (const c of this.world.contacts.values()) { const { A, B } = c; if (!c.touch && !c.pts.some(p => p.s < 0.04)) continue; if (A === this.active || B === this.active || A.kind === BIRD || B.kind === BIRD || A === this.base && B.kind >= PIECES) continue; if (only ? !(set.has(A) && set.has(B)) : !(set.has(A) || set.has(B))) continue; const k = A.id * 9999 + B.id, q = pairs.get(k) || { A, B, x: 0, y: 0, n: 0 }; for (const p of c.pts) { q.x += p.x; q.y += p.y; q.n++; } pairs.set(k, q); }
    for (const { A, B, x, y, n } of pairs.values()) if (this.world.weld(A, B, x / n, y / n)) { if (A.id < SPECIAL) A.fl |= F.ivy; if (B.id < SPECIAL) B.fl |= F.ivy; }
    if (!only) this.ev.push(['ivy', list]);
  }
  // Perfil superior de la torre en columnas de un octavo de ladrillo
  profile(x0 = -REACH - 2, n = 136) {
    const h = new Float64Array(n).fill(-99);
    for (const b of [this.base, ...this.bodies.values()]) {
      if (b === this.active || b.kind === BIRD || (b !== this.base && !b.touched && b.kind !== SCAFFOLD)) continue;
      for (const { w } of b.parts) for (let i = 0; i < w.length; i += 2) { // cada arista cubre sus columnas
        const j = (i + 2) % w.length, l = w[i] < w[j] ? i : j, r = l === i ? j : i, dx = w[r] - w[l]; if (dx < 1e-6) continue;
        for (let q = Math.max(0, Math.ceil((w[l] - x0) * 8 - 0.5)); q < n && x0 + (q + 0.5) / 8 <= w[r]; q++) { const y = w[l + 1] + (w[r + 1] - w[l + 1]) * (x0 + (q + 0.5) / 8 - w[l]) / dx; if (y > h[q]) h[q] = y; }
      }
    }
    return h;
  }
  scaffold() {
    const h = this.profile(), at = x => h[Math.floor((x + REACH + 2) * 8)], top = this.top(); let best = null;
    for (const d of [-1, 1]) for (const x of [2, 2.5, 3]) { let m = 0; for (let u = -0.95; u <= 0.95; u += 0.125) m = Math.max(m, at(d * x + u)); const y = Math.max(m, top - 1.2) + 0.04, c = y + Math.abs(x - 2.5) * 0.4 + this.rnd() * 0.05; if (!best || c < best.c) best = { c, x: d * x, y }; }
    const b = makeBody(this.sp++, SCAFFOLD, F.set); b.x = best.x; b.y = best.y + 0.125; b.touched = true; if (this.active) { const a = this.active; if (a.x1 > b.x - 1.1 && a.x0 < b.x + 1.1 && a.y0 < b.y + 0.4) b.y = Math.min(b.y, a.y0 - 0.3); } this.put(b); this.ev.push(['scaf', b]);
  }
  fly(dt) {
    const b = this.bird; this.birdT -= dt; b.w += -b.a * 0.25; b.w *= 0.96;
    if (this.birdT <= 0) { this.ev.push(['bird', b]); this.drop(b); this.bird = null; return; }
    if (b.y1 < this.top() + 1.4) b.grav = 1; if ((this.hop -= dt) <= 0) { this.hop = 1.6 + this.rnd() * 1.6; const t = this.top(); b.vy = 4.5; b.vx = clamp(-b.x * 0.4 + (this.rnd() - 0.5) * 1.6, -1.2, 1.2); if (b.y < t - 3) { b.vy = 9; } this.world.wake(b); this.ev.push(['hop', b]); }
  }

  // ---------- Red ----------
  // Lista plana de enteros: id, tipo + marcas · 16, x · 100, y · 100, ángulo · 1000
  encode(full = false) {
    const out = []; if (full) this.sent.clear();
    for (const b of this.bodies.values()) {
      const e = pack(b), o = this.sent.get(b.id); if (o && o[1] === e[1] && Math.abs(o[2] - e[2]) < 1 && Math.abs(o[3] - e[3]) < 1 && Math.abs(o[4] - e[4]) < 3) continue;
      this.sent.set(b.id, e); out.push(...e);
    }
    const g = this.gone; this.gone = []; for (const i of g) this.sent.delete(i); return { b: out, g };
  }
  // Continúa una torre ajena o propia a partir de su lista (relevo, entrada a mitad de ronda)
  load(list, next = 0, lost = 0) {
    this.next = next; this.lost = lost;
    for (let i = 0; i + 4 < list.length; i += 5) {
      const kind = list[i + 1] % 16, fl = list[i + 1] >> 4; this.next = list[i] < SPECIAL ? Math.max(this.next, list[i] + 1) : this.next; if (kind === BIRD) continue;
      if (fl & F.act) { this.next = Math.max(next - 1, list[i]); continue; } // la pieza del globo vuelve a salir desde arriba
      const b = makeBody(list[i], kind, fl); b.x = list[i + 2] / 100; b.y = list[i + 3] / 100; b.a = list[i + 4] / 1000; b.touched = true; b.slow = 0; b.rx = b.x; if (fl & F.set && kind < PIECES) this.placed++; if (list[i] >= SPECIAL) this.sp = Math.max(this.sp, list[i] + 1); this.put(b);
    }
    this.heal = true; return this;
  }
}
export const pack = b => [b.id, b.kind + b.fl * 16, Math.round(b.x * 100), Math.round(b.y * 100), Math.round(b.a * 1000)];

// Lo que de verdad se sostiene: recorre los apoyos desde el islote (o desde algo fijo). Lo usa el árbitro.
const ISLET = makeIslet();
export function supported(bodies) {
  const l = [ISLET, ...bodies].filter(b => !(b.fl & F.act) && b.kind !== BIRD), seen = new Set(l.filter(b => b.stat)), q = [...seen], pad = 0.1;
  for (const a of q) for (const b of l) {
    if (seen.has(b) || a.x0 > b.x1 + pad || b.x0 > a.x1 + pad || a.y0 > b.y1 + pad || b.y0 > a.y1 + pad) continue;
    let g = 9; for (const p of a.parts) for (const r of b.parts) g = Math.min(g, gap(p, r)); if (g < pad && g > -0.4) { seen.add(b); q.push(b); }
  }
  seen.delete(ISLET); return seen;
}
export { WIDTH };
