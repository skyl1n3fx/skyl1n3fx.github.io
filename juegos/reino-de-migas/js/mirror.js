// Copia del tablero en cada pantalla, también en la del anfitrión. Recibe los mensajes del árbitro
// y entre uno y otro hace avanzar las filas por su cuenta para que el movimiento sea continuo.
import { MAPS, FORT } from './maps.js';
import { Nav, at } from './nav.js';
import { NONE, SPEED, WIDE, GAP, FOOD0, SIZE } from './sim.js';
const lerp = (a, b, t) => a + (b - a) * t;

export class Mirror {
  constructor(on = () => {}) { this.on = on; this.phase = ''; this.c = NONE; this.map = 0; this.board = MAPS[0]; this.nests = []; this.waves = new Map(); this.foods = new Map(); this.fx = new Map(); this.clash = []; this.cols = Array(SIZE).fill(null); this.left = 0; this.no = -1; this.now = 0; this.key = 1; this.res = null; this.fallen = []; }
  get me() { return this.cols[this.c] || null; }
  roster(r) { this.cols = Array(SIZE).fill(null); for (const p of r) this.cols[p.c] = p; }
  load(m) {
    if (this.map !== m.map || !this.nav) { this.map = m.map; this.board = MAPS[m.map]; this.nav = new Nav(this.board); }
    this.no = m.no; this.phase = m.phase; this.left = m.left; this.level = m.level; this.rivals = m.rivals; this.res = m.res; this.roster(m.r); if (m.t === 'hi') this.c = m.c;
    this.nests = this.board.nests.map((n, i) => ({ i, x: n.x, z: n.z, base: n.base, o: m.n[i * 4], type: m.n[i * 4 + 1], n: m.n[i * 4 + 2], d: m.n[i * 4 + 2], cap: m.n[i * 4 + 3], hold: 0, heat: 0 }));
    this.waves.clear(); this.foods.clear(); this.fx.clear(); this.clash = []; for (const w of m.w) this.add(w); for (const f of m.f) this.food(f); for (const e of m.e) this.spell(e);
  }
  add(m) {
    const w = { ...m, s0: m.s, ds: m.s, fl: 0, at: this.now, dn: m.n, gone: 0, route: this.nav.route(...m.p) };
    if (m.k && m.o === this.c) for (const [i, g] of this.waves) if (i < 0 && g.k === m.k && g.a === m.a) { w.ds = g.ds; this.waves.delete(i); } // la fila que ya se había dibujado al soltar el dedo
    this.waves.set(m.i, w); return w;
  }
  food(m) { this.foods.set(m.i, { ...m, tx: m.x, tz: m.z, born: this.now, spin: (m.i * 2.4) % 6.28, dn: m.n }); }
  spell(e) { this.fx.set(e.i, { ...e, tx: e.x, tz: e.z, at: this.now - (e.a || 0) }); }
  // Orden propia: la fila sale ya, sin esperar respuesta
  order(from, b, f) {
    const k = this.key = this.key % 1e6 + 1, t = b >= FOOD0 ? this.foods.get(b) : this.nests[b]; if (!t) return null; const ids = [], r = v => Math.round(v * 10) / 10;
    for (const a of from) { const n = this.nests[a]; if (!n || n.o !== this.c || a === b || n.n * f < 5) continue; const q = Math.floor(n.n * f); ids.push(a); n.n -= q; n.hold = 0.4; const g = this.add({ i: -(k * 40 + ids.length), o: this.c, n: q, a, b, p: [r(n.x), r(n.z), r(t.x), r(t.z)], s: 0, m: n.type === FORT ? 1 : 0, k: 0 }); g.k = k; g.ghost = 1.6; }
    return ids.length ? { t: 'go', a: ids, b, f, k } : null;
  }
  recv(m, now) {
    this.now = now;
    switch (m.t) {
      case 'hi': case 'phase': this.load(m); break;
      case 'roster': this.roster(m.r); break;
      case 'go!': this.phase = 'play'; this.left = m.left; break;
      case 'w': return this.snap(m);
      case 'nw': this.add(m); break;
      case 'rv': { const w = this.waves.get(m.i); if (!w) return; const [a, b, c, d] = w.p; w.p = [c, d, a, b]; w.route = this.nav.route(...w.p); w.s0 = w.ds = m.s; w.at = now; w.b = w.a; w.fl = 0; w.flip = !w.flip; break; }
      case 'cap': { const n = this.nests[m.i]; n.o = m.o; n.n = n.d = 1; n.hold = 0; break; }
      case 'ty': this.nests[m.i].type = m.k; break;
      case 'fd': this.food(m); break;
      case 'eat': { const f = this.foods.get(m.i); m.at = f ? [f.x, f.z] : [this.nests[m.b].x, this.nests[m.b].z]; this.foods.delete(m.i); break; }
      case 'pw': { this.spell(m); const p = this.cols[m.o]; if (p) p.pw &= ~(1 << m.k); break; }
      case 'bum': this.fx.delete(m.i); break;
      case 'out': { const p = this.cols[m.c]; if (p) p.out = 1; break; }
      case 'end': this.phase = 'end'; this.left = m.left; this.res = m.res; this.waves.clear(); this.fx.clear(); this.clash = []; break;
    }
    this.on(m.t, m);
  }
  snap(m) {
    this.left = m.l; this.nests.forEach((n, i) => { const q = m.n[i * 3 + 2]; if (n.hold > 0 && n.o === m.n[i * 3] && q > n.n) return; if (m.n[i * 3] === n.o && q < n.n - 0.5) n.heat = 0.5; n.o = m.n[i * 3]; n.type = m.n[i * 3 + 1]; n.n = q; });
    const seen = new Set(); for (let i = 0; i < m.v.length; i += 4) {
      const w = this.waves.get(m.v[i]); if (!w) continue; seen.add(m.v[i]); const q = m.v[i + 1], fl = m.v[i + 3], k = w.n - q;
      if (k > 0 && !(fl & 5) && m.v[i + 2] / 100 < w.route.len - 2.5) this.fall(w, k); else if (k > 0) { w.gone += k; if (fl & 5) this.fall(w, Math.min(k, 6), true); }
      w.n = q; w.s0 = m.v[i + 2] / 100; w.fl = fl; w.at = this.now;
    }
    for (const [i, w] of this.waves) if (i >= 0 && !seen.has(i)) this.waves.delete(i);
    for (let i = 0; i < m.f.length; i += 5) { const f = this.foods.get(m.f[i]); if (f) { f.tx = m.f[i + 1] / 10; f.tz = m.f[i + 2] / 10; f.o = m.f[i + 3]; f.n = m.f[i + 4]; } }
    for (let i = 0; i < m.e.length; i += 3) { const e = this.fx.get(m.e[i]); if (e) { e.tx = m.e[i + 1] / 10; e.tz = m.e[i + 2] / 10; } }
    this.clash = m.k;
  }
  fall(w, k, front) { if (this.fallen.length > 80) return; const p = [0, 0]; for (let i = 0; i < Math.min(k, 10); i++) { at(w.route, w.ds - (front ? Math.random() * 0.8 : Math.random() * w.n / WIDE * GAP), p); this.fallen.push([p[0], p[1], w.o]); } }
  step(dt, now) {
    this.now = now; if (this.phase === 'ready' || this.phase === 'end') this.left = Math.max(0, this.left - dt);
    for (const n of this.nests) { n.hold = Math.max(0, n.hold - dt); n.heat = Math.max(0, n.heat - dt); n.d = lerp(n.d, n.n, Math.min(1, dt * 7)); }
    for (const [i, w] of this.waves) {
      if (w.ghost !== undefined && (w.ghost -= dt) < 0) { this.waves.delete(i); continue; }
      const v = SPEED * (w.fl & 2 ? 1.6 : 1), halt = w.fl & 13, goal = halt ? w.s0 : Math.min(w.route.len, w.s0 + v * Math.min(0.5, now - w.at)); w.ds = halt ? lerp(w.ds, goal, Math.min(1, dt * 5)) : Math.min(w.route.len, w.ds + v * dt + (goal - w.ds - v * dt) * Math.min(1, dt * 3)); w.dn = lerp(w.dn, w.n, Math.min(1, dt * 9));
    }
    for (const f of this.foods.values()) { f.vx = (f.tx - f.x) * 5; f.vz = (f.tz - f.z) * 5; f.x += f.vx * dt; f.z += f.vz * dt; f.dn = lerp(f.dn, f.n, Math.min(1, dt * 8)); }
    for (const e of this.fx.values()) if (e.k === 1) { e.vx = (e.tx - e.x) * 6; e.vz = (e.tz - e.z) * 6; e.x += e.vx * dt; e.z += e.vz * dt; }
    for (const [i, e] of this.fx) if (now - e.at > [10, 14, 4][e.k]) this.fx.delete(i);
  }
  totals() { const t = Array.from({ length: SIZE }, (_, c) => ({ c, n: 0, a: 0 })); for (const n of this.nests) if (n.o < SIZE) { t[n.o].n++; t[n.o].a += n.n; } for (const w of this.waves.values()) t[w.o].a += w.n; for (const f of this.foods.values()) if (f.o < SIZE) t[f.o].a += f.n; return t.filter(p => this.cols[p.c]); }
  save() { // para que otra persona siga la partida: las filas en marcha vuelven a su hormiguero
    const n = this.nests.map(q => ({ o: q.o, type: q.type, n: q.n, cap: q.cap })); for (const w of this.waves.values()) if (n[w.a].o === w.o) n[w.a].n += w.n;
    return { map: this.map, level: this.level, rivals: this.rivals, no: this.no, phase: this.phase, left: this.left, r: this.cols.filter(Boolean).map(p => ({ ...p })), nests: n };
  }
}
