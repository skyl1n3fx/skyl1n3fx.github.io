// Vista del invitado: adelanta su propio luchador y suaviza a los demás entre dos paquetes.
import { ST } from './data.js';
import { World, newFighter, unpack, stepFighter, playing, platAt } from './sim.js';
const TICK = 1000 / 60, DELAY = 5, SELF = new Set(['jump', 'dj', 'land', 'swing', 'dodge', 'chg', 'spec', 'rope', 'ledge', 'grab', 'bounce', 'resp']);

export class Guest {
  constructor(send) { this.send = send; this.seq = 0; this.reset(0, [], -1); }
  reset(stage, slots, me) { this.world = new World({ stage, fighters: [] }); this.kinds = slots.map(s => s.k); this.me = me; this.buf = []; this.pend = []; this.out = []; this.ev = []; this.fired = []; this.pred = null; this.ex = this.ey = 0; this.off = null; this.acc = 0; this.left = 0; this.tick = 0; this.tanks = this.world.tanks.slice(); }
  roster(slots, me) { this.kinds = slots.map(s => s.k); if (me !== this.me) { this.me = me; this.pred = null; this.pend = []; } }

  snap(m, pid) {
    if (!Array.isArray(m.f) || !Number.isFinite(m.k)) return; const now = performance.now(), last = this.buf[this.buf.length - 1]; if (last && m.k <= last.k) return;
    const s = { k: m.k, f: m.f.map((a, i) => { const f = unpack(a); f.id = i; f.k = this.kinds[i] ?? 0; return f; }), i: m.i, s: m.s }; this.buf.push(s); if (this.buf.length > 40) this.buf.shift(); this.left = m.l; this.tanks = m.h;
    const o = now - m.k * TICK; this.off = this.off === null ? o : o < this.off ? this.off + (o - this.off) * .5 : this.off + (o - this.off) * .03; if (Math.abs(o - this.off) > 600) this.off = o;
    for (const e of m.e || []) { if (e[1] === this.me && SELF.has(e[0])) continue; const mine = e[1] === this.me || (e[0] === 'hit' && e[5] === this.me); this.ev.push([mine ? 0 : m.k, e]); }
    const a = s.f[this.me]; if (!a) { this.pred = null; return; }
    const ack = m.a?.[pid] || 0; this.pend = this.pend.filter(p => p[0] > ack); const old = this.pred; const f = this.pred = Object.assign(newFighter(this.me, a.k, 0, 0, 1), a); this.world.tick = m.k; this.world.tanks = m.h.slice(); this.mute = true; for (const p of this.pend) this.advance(f, p[1]); this.mute = false;
    if (old) { this.ex += old.x - f.x; this.ey += old.y - f.y; if (Math.hypot(this.ex, this.ey) > 260) this.ex = this.ey = 0; f.px = f.x; f.py = f.y; }
  }
  advance(f, bits) { const w = this.world; w.tick++; w.events = []; if (f.st !== ST.HELD) stepFighter(w, f, bits); if (!this.mute) for (const e of w.events) this.fired.push(e); w.events = []; }

  // Avanza la predicción; read() entrega los botones de este instante
  update(dt, read, active) {
    this.acc = Math.min(this.acc + dt * 1000, 200); while (this.acc >= TICK) { this.acc -= TICK; const b = read(), bits = active ? b : 0; this.seq++; this.out.push(bits); if (this.pred) { this.pend.push([this.seq, bits]); if (this.pend.length > 60) this.pend.shift(); this.advance(this.pred, bits); } if (this.out.length >= 2) { this.send({ t: 'in', s: this.seq - this.out.length + 1, b: this.out }); this.out = []; } }
    const k = Math.exp(-14 * dt); this.ex *= k; this.ey *= k;
  }
  events() { const rk = this.rk || 0, r = this.fired; this.fired = []; this.ev = this.ev.filter(([k, e]) => { if (k <= rk) { r.push(e); return false; } return true; }); return r; }

  state() {
    const B = this.buf, now = performance.now(); if (!B.length) return null; const rk = this.rk = Math.min((now - this.off) / TICK - DELAY, B[B.length - 1].k + 3); let j = B.length - 1; while (j > 0 && B[j].k > rk) j--; const a = B[j], b = B[j + 1] || a, u = b === a ? 0 : Math.min(1, Math.max(0, (rk - a.k) / (b.k - a.k)));
    const mix = (p, q) => Math.abs(q - p) > 320 ? (u > .5 ? q : p) : p + (q - p) * u, pt = this.pred ? this.world.tick : rk, plats = this.world.stage.plats;
    const f = a.f.map((p, i) => { const q = b.f[i] || p, o = { ...(u > .5 ? q : p) }; o.x = mix(p.x, q.x); o.y = mix(p.y, q.y); const m = plats[o.pl]; if (o.gr && m?.move) { const A = platAt(m, rk), C = platAt(m, pt); o.x += C.x - A.x; o.y = C.y; } return o; });
    const P = this.pred; if (P && P.st !== ST.HELD && f[this.me]) { const e = this.acc / TICK; f[this.me] = { ...P, x: P.px + (P.x - P.px) * e + this.ex, y: P.py + (P.y - P.py) * e + this.ey }; }
    for (const h of f) if (h.hold >= 0 && f[h.hold]?.st === ST.HELD) { const v = f[h.hold]; v.x = h.x + h.fc * 4; v.y = h.y - 88; v.fc = h.fc; }
    const lerp = (A, C, n) => A.map(p => { const q = C.find(z => z[0] === p[0]) || p; return n(p, q); });
    return { tick: pt, f, tanks: this.tanks, items: lerp(a.i, b.i, (p, q) => ({ id: p[0], k: p[1], x: mix(p[2], q[2]), y: mix(p[3], q[3]), r: p[4] + (q[4] - p[4]) * u, live: p[5] })), shots: lerp(a.s, b.s, (p, q) => ({ id: p[0], x: mix(p[1], q[1]), y: mix(p[2], q[2]), vx: p[3], by: p[4] })) };
  }
}
export { playing };
