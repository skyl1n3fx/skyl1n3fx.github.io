// Copia local de la cocina a partir de lo que cuenta el anfitrión. También valida: el anfitrión es otro navegador.
import { KITCHENS, COUNT, kitchenOf } from './kitchens.js';
import { isItem, isLiq } from './items.js';
import { deal } from './rules.js';
import { cleanName, readStation, FACES, MODES } from './match.js';
const fin = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const PHASES = ['ready', 'play', 'end'];
// Sucesos admitidos; todos llevan [nombre, jugador, pieza, números…]
const EVS = new Set('dash catch pick drop basket dose boil done burnt fire out plate ladle serve no shake cut chopped rub clean pour dumped soak feed baked snack growl roar throw caught land gone escape back late order trash'.split(' '));

export class Mirror {
  constructor(ev = () => {}) { this.ev = ev; this.players = new Map(); this.id = 0; this.phase = 'ready'; this.mode = 'coop'; this.left = 0; this.at = 0; this.t = 0; this.off = null; this.coins = [0, 0]; this.combo = [0, 0]; this.served = [0, 0]; this.goals = null; this.lost = 0; this.size = 3; this.load(KITCHENS[0]); }
  get me() { return this.players.get(this.id); }
  load(K) { this.K = K; this.st = K.st.map(s => ({ i: s.i, c: s.c, team: s.team, item: null, pr: 0, fire: 0, n: 0, liq: '0000' })); this.loose = new Map(); this.orders = []; }
  save() { return { kitchen: this.K.id, mode: this.mode, phase: this.phase, left: this.left, t: this.t, coins: this.coins, served: this.served, orders: this.orders.map(o => [o.id, o.c, o.left, o.max]), st: this.st.map(s => [s.i, s.item, s.liq, s.pr, s.fire, s.n]) }; }

  roster(r) {
    if (!Array.isArray(r)) return; const keep = new Set();
    for (const x of r.slice(0, 8)) {
      if (!x || !int(x.id, 1, 1e6)) continue; keep.add(x.id);
      const p = this.players.get(x.id) || { id: x.id, buf: [], x: 5, y: 5, fx: 0, fy: 1, fl: 0, life: 0, hold: null };
      p.name = cleanName(x.name); p.bot = !!x.bot; p.c = int(x.c, 0, 5) ? x.c : 0; p.team = x.team === 1 ? 1 : 0; p.seat = int(x.seat, 0, 3) ? x.seat : 0; p.did = fin(x.did, 0, 9999) ? x.did : 0; this.players.set(x.id, p);
    }
    for (const id of this.players.keys()) if (!keep.has(id)) this.players.delete(id);
  }
  put(w) { if (!Array.isArray(w) || !w.slice(1, 5).every(v => fin(v, -2, 40))) return; const p = this.players.get(w[0]); if (!p) return; p.x = w[1]; p.y = w[2]; p.fx = w[3]; p.fy = w[4]; p.life = w[5]; p.hold = isItem(w[6]) ? w[6] : null; p.buf = []; p.fl = 0; this.ev('spawn', p); }
  stations(l) { if (Array.isArray(l)) for (const a of l.slice(0, 120)) { const s = Array.isArray(a) && int(a[0], 0, 200) && this.st[a[0]]; if (s) { readStation(s, a); } } }
  orderList(l) { if (Array.isArray(l)) this.orders = l.slice(0, 8).filter(o => Array.isArray(o) && int(o[0], 0, 1e6) && this.K.menu.includes(o[1]) && fin(o[2], -5, 300) && fin(o[3], 1, 300)).map(o => ({ id: o[0], c: o[1], left: o[2], max: o[3] })); }
  money(c) { if (Array.isArray(c) && c.length === 2 && c.every(v => fin(v, 0, 1e5))) this.coins = c; }
  dishes(l) { this.served = [0, 1].map(i => (Array.isArray(l) && fin(l[i], 0, 999) ? l[i] : 0)); }
  stage(m) {
    this.load(kitchenOf(m.kitchen)); this.mode = MODES.includes(m.mode) ? m.mode : 'coop'; this.phase = PHASES.includes(m.phase) ? m.phase : 'play'; this.left = fin(m.left, 0, 999) ? m.left : 0; this.at = this.t = fin(m.at, 0, 1e6) ? m.at : 0; this.off = null;
    this.players.clear(); this.roster(m.r); if (Array.isArray(m.spawn)) m.spawn.slice(0, 8).forEach(w => this.put(w)); this.stations(m.st); this.orderList(m.orders); this.coins = [0, 0]; this.money(m.coins); this.combo = [0, 0]; this.goals = null; this.lost = 0; this.dishes(m.served);
  }
  recv(m, now) {
    if (!m || typeof m !== 'object') return;
    switch (m.t) {
      case 'hi': this.id = int(m.id, 0, 1e6) ? m.id : 0; this.stage(m); this.ev('hi'); break;
      case 'stage': this.stage(m); this.ev('stage'); break;
      case 'roster': this.roster(m.r); this.ev('roster'); break;
      case 'phase':
        if (!PHASES.includes(m.phase)) return; if (m.r) this.roster(m.r); this.phase = m.phase; this.left = fin(m.left, 0, 999) ? m.left : 0; this.off = null; if (fin(m.at, 0, 1e6)) this.at = this.t = m.at;
        if (m.phase === 'end') { this.money(m.coins); this.dishes(m.served); this.lost = fin(m.lost, 0, 999) ? m.lost : 0; this.goals = Array.isArray(m.goals) && m.goals.length === 3 && m.goals.every(v => fin(v, 0, 1e5)) ? m.goals : [1, 2, 3]; }
        this.ev('phase', m.phase); break;
      case 'w': {
        if (!fin(m.at, 0, 1e6) || !Array.isArray(m.p)) return; if (fin(m.left, -1, 999)) this.left = m.left; this.at = m.at;
        const d = now - m.at; this.off = this.off === null || Math.abs(d - this.off) > 0.5 ? d : Math.min(this.off + 0.0005, d); this.money(m.c);
        for (const w of m.p.slice(0, 8)) { const p = Array.isArray(w) && this.players.get(w[0]); if (!p || !w.slice(1, 5).every(v => fin(v, -2, 40))) continue; p.fl = w[5] | 0; const h = isItem(w[6]) ? w[6] : null; if (!(p.lock > now) || h === p.hold) { p.hold = h; p.lock = 0; } p.buf.push({ at: now, x: w[1], y: w[2], fx: w[3], fy: w[4] }); if (p.buf.length > 20) p.buf.shift(); }
        if (Array.isArray(m.l)) { const keep = new Set(); for (const a of m.l.slice(0, 60)) { if (!Array.isArray(a) || !int(a[0], 0, 1e7) || !isItem(a[1]) || !a.slice(2, 5).every(v => fin(v, -9, 60))) continue; keep.add(a[0]); const l = this.loose.get(a[0]) || { id: a[0], buf: [], x: a[2], y: a[3], z: a[4] }; l.item = a[1]; l.alive = !!a[5]; l.fly = a[4] > 0; l.buf.push({ at: now, x: a[2], y: a[3], z: a[4] }); if (l.buf.length > 12) l.buf.shift(); this.loose.set(a[0], l); } for (const id of this.loose.keys()) if (!keep.has(id)) this.loose.delete(id); }
        this.stations(m.st);
        if (Array.isArray(m.ev)) for (const e of m.ev.slice(0, 60)) if (Array.isArray(e) && EVS.has(e[0]) && e.slice(1, 7).every(v => v === undefined || fin(v, -99, 1e6))) this.ev(e[0], { id: e[1], s: this.st[e[2]] ? e[2] : -1, a: e[3], b: e[4], c: e[5] });
        break;
      }
      case 'o': this.orderList(m.o); this.money(m.c); if (Array.isArray(m.k) && m.k.every(v => fin(v, 0, 9))) this.combo = [m.k[0] || 0, m.k[1] || 0]; this.ev('orders'); break;
      case 'e': if (this.players.has(m.id) && FACES[m.i]) this.ev('emote', { id: m.id, i: m.i }); break;
      case 'tp': this.put(m.w); break;
      case 'wait': this.ev('wait'); break; // la sala está abierta pero su anfitrión aún no empieza
      case 'r': if (fin(m.n, 0, 8) && fin(m.of, 0, 8)) this.ev('again', m); break;
    }
  }
  // Respuesta inmediata: aplica ya lo que el anfitrión confirmará en un instante
  guess(tg, now) {
    const p = this.me; if (!p || !tg) return null; if (tg.l !== undefined) { const l = this.loose.get(tg.l); if (!l || p.hold) return null; p.hold = l.item; p.lock = now + 0.3; this.loose.delete(l.id); return { ev: 'pick' }; }
    const st = this.st[tg.s], r = deal(st, p.hold); if (!r || r.no || r.serve || r.shake) return r; Object.assign(st, r.set); p.hold = r.hold; p.lock = now + 0.3; return r;
  }
  // Reloj de la cocina y posiciones suavizadas, dibujadas un poco en el pasado
  sample(now, delay, dt) {
    const was = this.t; this.t = this.phase === 'ready' || this.off === null ? this.at : Math.min(this.at + 0.5, now - this.off); const at = now - delay;
    const lerp = (o, keys) => { const b = o.buf; if (!b.length) return; while (b.length > 2 && b[1].at <= at) b.shift(); if (b.length < 2) { for (const k of keys) o[k] = b[0][k]; return; } const k = Math.max(0, Math.min(1.2, (at - b[0].at) / (b[1].at - b[0].at || 1))); for (const c of keys) o[c] = b[0][c] + (b[1][c] - b[0][c]) * k; };
    for (const p of this.players.values()) if (p.id !== this.id) lerp(p, ['x', 'y', 'fx', 'fy']); for (const l of this.loose.values()) lerp(l, ['x', 'y', 'z']);
    if (this.phase === 'play') { const go = Math.min(dt, Math.max(0, this.t - was)); for (const o of this.orders) o.left = Math.max(0, o.left - go); } // con la cocina en pausa los pedidos no se agotan
  }
}
export { COUNT, isLiq };
