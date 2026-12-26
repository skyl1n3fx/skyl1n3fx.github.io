// Lo que ve cada navegador: adelanta a su propio corredor y suaviza a los demás entre dos paquetes. Sin DOM.
import { buildTrain, ROUND } from './train.js';
import { World, newRunner, unpack, pack } from './sim.js';
import { SIZE, ST } from './journey.js';
const TK = 1000 / 60, SELF = new Set(['jump', 'land', 'push', 'slide', 'hook', 'throw', 'fling', 'splash', 'swim', 'spring', 'burn', 'bonk']), NOW = new Set(['mas', 'suelta', 'parada', 'entrega', 'aborda', 'mete']);

export class Client {
  constructor(send, on, near) { this.send = send; this.on = on; this.delay = near ? 1.5 : 6.5; this.seq = 0; this.ro = []; this.me = 0; this.ph = 'viaje'; this.left = 0; this.rank = []; this.crew = 0; this.no = 0; this.clear(); }
  clear() { this.buf = []; this.pend = []; this.out = []; this.wait = []; this.off = null; this.acc = 0; this.ex = this.ey = 0; }
  get row() { return this.ro[this.me]; }
  load(m) {
    this.hold = false;
    const same = this.train?.seed === m.seed && this.no === m.no && m.ph === this.ph; if (this.train?.seed !== m.seed) this.train = buildTrain(m.seed); if (!same || !this.world) { this.world = new World(this.train); this.clear(); } const w = this.world;
    w.players = m.p.map((a, i) => unpack(a, newRunner(i, 0))); w.det = m.det; w.tailAt = m.q; w.at(m.k); w.loot = m.loot.map(a => ({ id: a[0], k: a[1], a: a[2], x: a[3], y: a[4], vx: a[5], vy: a[6], fl: a[7], gw: -1, gp: -1 }));
    this.no = m.no; this.ph = m.ph; this.left = m.left; this.rank = m.rank; this.crew = m.crew; this.ro = m.ro; this.buf.push({ k: m.k, p: w.players.map(p => ({ ...p })), b: [] }); const p = w.players[this.me]; if (p) { p.px = p.x; p.py = p.y; } return !same;
  }
  recv(m, now) {
    switch (m.t) {
      case 'hi': this.yo = m.yo; this.me = Math.max(0, m.ro.findIndex(o => o.id === m.yo)); this.seq = 0; this.load(m); this.on('hi'); break;
      case 'st': if (this.load(m)) this.on('fase', m.ph); break;
      case 'ro': { const i = m.ro.findIndex(o => o.id === this.yo); this.ro = m.ro; if (i >= 0) this.me = i; this.on('ro'); break; }
      case 'ti': this.left = m.left; break;
      case 'w': this.hold = false; this.snap(m, now); break;
      case 'wait': if (!this.hold && this.world) { this.hold = true; this.pend = []; this.out = []; this.world.at(this.buf[this.buf.length - 1].k); } this.on('wait'); break; // la sala está detenida: aquí tampoco corre el reloj
      default: this.on(m.t, m);
    }
  }
  snap(m, now) {
    if (!this.world || this.ph !== 'viaje') return; const last = this.buf[this.buf.length - 1]; if (last && m.k <= last.k) return; const w = this.world;
    this.buf.push({ k: m.k, p: m.p.map((a, i) => unpack(a, { id: i })), b: m.b }); if (this.buf.length > 60) this.buf.shift(); const o = now - m.k * TK; this.off = this.off === null || Math.abs(o - this.off) > 700 ? o : this.off + (o - this.off) * (o < this.off ? 0.4 : 0.03);
    for (const e of m.e) { const mine = e[1] === this.me; if (SELF.has(e[0]) && mine && this.yo) continue; if (e[0] === 'mas' && !w.loot.some(l => l.id === e[1])) w.loot.push({ id: e[1], k: e[2], a: e[3], x: e[4], y: e[5], vx: e[6], vy: e[7], fl: e[8], gw: -1, gp: -1 }); if (mine || NOW.has(e[0]) || e[2] === this.me) this.fire(e); else this.wait.push([m.k, e]); }
    w.det = m.d; w.tailAt = m.q; this.crew = m.p.reduce((s, a) => s + a[29], 0);
    const old = w.players[this.me], ox = old.x, oy = old.y, vis = { px: old.px, py: old.py }, ack = m.a[this.me]; this.pend = this.pend.filter(p => p[0] > ack); const p = unpack(m.p[this.me], old);
    w.mute = true; w.at(m.k); for (const q of this.pend) { p.px = p.x; p.py = p.y; w.at(w.tick + 1); w.step(p, w.tick < 0 ? 0 : q[1]); } w.mute = false;
    const jx = ox - p.x, jy = oy - p.y; if (Math.hypot(jx, jy) > 240) { this.ex = this.ey = 0; p.px = p.x; p.py = p.y; } else { this.ex += jx; this.ey += jy; if (!this.pend.length) { p.px = vis.px - jx; p.py = vis.py - jy; } }
    for (let i = 0; i < SIZE; i++) if (i !== this.me) unpack(m.p[i], w.players[i]);
  }
  fire(e, quiet) { if (e[0] === 'toma' || e[0] === 'mete') { const id = e[2], i = this.world.loot.findIndex(l => l.id === id), l = i >= 0 ? this.world.loot.splice(i, 1)[0] : null; if (!quiet) this.on(e[0], e, l); } else if (!quiet) this.on(e[0], e); }

  // read() entrega los botones de este instante; active=false deja al corredor quieto
  update(dt, read, now) {
    const w = this.world; if (!w) return; if (this.hold) { this.acc = 0; return; } this.acc = Math.min(this.acc + dt * 1000, 250);
    while (this.acc >= TK) {
      this.acc -= TK; if (this.ph === 'viaje' && this.yo && w.tick < ROUND) { const b = read(), p = w.players[this.me]; this.seq++; this.out.push(b); this.pend.push([this.seq, b]); if (this.pend.length > 90) this.pend.shift(); if (this.out.length >= (this.delay < 3 ? 1 : 2)) { this.send({ t: 'in', s: this.seq - this.out.length + 1, b: this.out }); this.out = []; } p.px = p.x; p.py = p.y; w.events.length = 0; w.at(w.tick + 1); w.step(p, w.tick < 0 ? 0 : b); const ev = w.events.splice(0); for (const e of ev) this.on(e[0], e); }
      else if (this.ph === 'llega' || !this.yo) w.at(w.tick + 1);
      for (let i = w.loot.length; i--;) { w.stepLoot(w.loot[i]); if (w.loot[i].y > 460) w.loot.splice(i, 1); }
    }
    const k = Math.exp(-13 * dt); this.ex *= k; this.ey *= k; const B = this.buf; this.rk = B.length ? Math.min((now - (this.off ?? now)) / TK - this.delay, B[B.length - 1].k + 3) : 0; if (this.off === null && B.length) this.rk = B[B.length - 1].k;
    if (this.wait.length) this.wait = this.wait.filter(([k, e]) => { if (k <= this.rk || this.ph !== 'viaje') { this.fire(e, this.rk - k > 45); return false; } return true; });
  }
  // Instante para dibujar: reloj fino, corredores y bandidos
  view() {
    const w = this.world, B = this.buf, al = this.acc / TK, t = w.tick - 1 + al; let j = B.length - 1; while (j > 0 && B[j].k > this.rk) j--; const a = B[j], b = B[j + 1] || a, u = a === b ? 0 : Math.min(1, Math.max(0, (this.rk - a.k) / (b.k - a.k))); if (j > 2) B.splice(0, j - 2);
    const mix = (p, q) => (Math.abs(q - p) > 260 ? (u > 0.5 ? q : p) : p + (q - p) * u), slide = (i) => { const c = w.slip(i, t), d = w.slip(i, this.rk); return [c[0] - d[0], c[1] - d[1]]; };
    const ps = a.p.map((p, i) => { if (i === this.me && this.yo) { const q = w.players[i]; return { ...q, x: q.px + (q.x - q.px) * al + this.ex, y: q.py + (q.y - q.py) * al + this.ey }; } const q = b.p[i], o = { ...(u > 0.5 ? q : p), x: mix(p.x, q.x), y: mix(p.y, q.y) }; if (o.gw >= 0) { const s = slide(o.gw); o.x += s[0]; o.y += s[1]; } return o; });
    const bad = a.b.map(p => { const q = b.b.find(z => z[0] === p[0]) || p; return { id: p[0], k: p[1], x: mix(p[2], q[2]), y: mix(p[3], q[3]), f: p[4], st: p[5], n: p[6], v: (q[2] - p[2]) / (b.k - a.k || 1) }; });
    return { t, al, ps, bad, me: ps[this.me] };
  }
  // Lo que se lleva quien toma el relevo
  keep() {
    const w = this.world, b = this.buf[this.buf.length - 1]; if (!w || this.ph !== 'viaje' || !b || w.tick < 0) return null;
    return { seed: this.train.seed, tick: Math.min(ROUND - 60, b.k), det: w.det.slice(), tailAt: w.tailAt, me: this.yo, ro: this.ro.map(o => ({ ...o })), rows: w.players.map(p => ({ ...unpack(pack(p)), hk: 0, ha: -1 })), loot: w.loot.map(l => ({ id: l.id, k: l.k, a: l.a, x: l.x, y: l.y, vx: l.vx, vy: l.vy, fl: l.fl, lock: 0 })) };
  }
}
export { ST };
