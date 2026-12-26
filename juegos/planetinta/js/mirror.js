// Copia local de la partida a partir de lo que cuenta el anfitrión. También valida: el anfitrión es otro navegador.
import { WORLDS, worldOf } from './worlds.js';
import { sphere, SLOTS, ITEMS, EMOTES, cleanName } from './match.js';
import { norm, tangent, mix } from './sphere.js';
const fin = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, tile = v => Number.isInteger(v) && v >= 0 && v < sphere.n;
const PHASES = ['ready', 'play', 'end'];

export class Mirror {
  constructor(ev = () => {}) { this.ev = ev; this.world = WORLDS[0]; this.owner = new Uint8Array(sphere.n); this.count = new Array(SLOTS + 1).fill(0); this.count[0] = sphere.n; this.players = new Map(); this.id = 0; this.phase = 'ready'; this.left = 0; this.items = []; this.off = null; }
  get me() { return this.players.get(this.id); }
  map() { return String.fromCharCode(...Array.from(this.owner, o => 48 + o)); }
  set(i, o) { const w = this.world.w[i]; if (!w) return; this.count[this.owner[i]] -= w; this.owner[i] = o; this.count[o] += w; }
  travel(n) { this.world = worldOf(n); this.owner.fill(0); this.count.fill(0); this.count[0] = this.world.total; } // planeta nuevo, sin pintar
  ranking() { return [...this.players.values()].sort((a, b) => this.count[b.c + 1] - this.count[a.c + 1] || a.id - b.id); }

  roster(r) {
    if (!Array.isArray(r)) return; const keep = new Set();
    for (const x of r.slice(0, 16)) {
      if (!x || !Number.isInteger(x.id) || !Number.isInteger(x.c) || x.c < 0 || x.c >= SLOTS) continue;
      keep.add(x.id); const p = this.players.get(x.id) || { id: x.id, buf: [], p: [0, 1, 0], f: [1, 0, 0], fl: 0, life: 0 };
      p.name = cleanName(x.name); p.bot = !!x.bot; p.c = x.c; p.hits = fin(x.hits, 0, 999) ? x.hits : 0; p.best = fin(x.best, 0, 999) ? x.best : 0; this.players.set(x.id, p);
    }
    for (const id of this.players.keys()) if (!keep.has(id)) this.players.delete(id);
  }
  put(w) {
    if (!Array.isArray(w) || !w.slice(1, 8).every(v => fin(v, -1e9, 1e9))) return; const p = this.players.get(w[0]); if (!p) return;
    p.p = norm([w[1], w[2], w[3]]); p.f = tangent(p.p, [w[4], w[5], w[6]]); p.life = w[7]; p.buf = []; p.fl = 0; this.ev('spawn', p);
  }
  setItems(l) { if (Array.isArray(l)) { this.items = l.slice(0, 12).filter(i => Array.isArray(i) && Number.isInteger(i[0]) && ITEMS[i[1]] && tile(i[2])); this.ev('items'); } }

  recv(m, now) {
    if (!m || typeof m !== 'object') return;
    switch (m.t) {
      case 'hi':
        this.id = m.id; this.phase = PHASES.includes(m.phase) ? m.phase : 'play'; this.left = fin(m.left, 0, 999) ? m.left : 0; this.roster(m.r); this.off = null; this.travel(m.world);
        if (typeof m.map === 'string') for (let i = 0; i < sphere.n; i++) { const o = m.map.charCodeAt(i) - 48; this.set(i, o >= 0 && o <= SLOTS ? o : 0); }
        if (Array.isArray(m.spawn)) m.spawn.slice(0, 16).forEach(w => this.put(w));
        this.ev('hi'); this.setItems(m.items); break;
      case 'roster': this.roster(m.r); this.ev('roster'); break;
      case 'phase':
        if (!PHASES.includes(m.phase)) return; if (m.r) this.roster(m.r);
        if (m.phase === 'ready') this.travel(m.world);
        this.phase = m.phase; this.left = fin(m.left, 0, 999) ? m.left : 0; if (Array.isArray(m.spawn)) m.spawn.slice(0, 16).forEach(w => this.put(w));
        this.ev('phase', m.phase); break;
      case 'b':
        if (!Array.isArray(m.b)) return;
        for (const x of m.b.slice(0, 200)) { if (!Array.isArray(x) || !Number.isInteger(x[0]) || x[0] < 0 || x[0] > SLOTS || !tile(x[2]) || !Array.isArray(x[3])) continue; const l = x[3].filter(i => tile(i) && !this.world.hole[i]); for (const i of l) this.set(i, x[0]); this.ev('paint', { o: x[0], kind: x[1] | 0, from: x[2], tiles: l }); }
        break;
      case 'w': {
        if (!fin(m.at, 0, 1e9) || !Array.isArray(m.p)) return; if (fin(m.left, -1, 999)) this.left = m.left;
        const d = now - m.at; this.off = this.off === null || Math.abs(d - this.off) > 0.6 ? d : Math.min(this.off + 0.0004, d);
        for (const w of m.p.slice(0, 16)) { const p = Array.isArray(w) && this.players.get(w[0]); if (!p || !w.slice(1, 8).every(v => fin(v, -1.1, 255))) continue; p.fl = w[7] | 0; const q = norm([w[1], w[2], w[3]]); p.buf.push({ at: m.at, p: q, f: tangent(q, [w[4], w[5], w[6]]) }); if (p.buf.length > 30) p.buf.shift(); }
        break;
      }
      case 'items': this.setItems(m.i); break;
      case 'got': if (this.players.has(m.id) && ITEMS[m.type] && tile(m.tile)) this.ev('got', m); break;
      case 'dash': if (this.players.has(m.id)) this.ev('dash', m); break;
      case 'splat': case 'block': if (this.players.has(m.v) && this.players.has(m.by)) this.ev(m.t, m); break;
      case 'up': if (this.players.has(m.id)) this.ev('up', m); break;
      case 'e': if (this.players.has(m.id) && EMOTES[m.i]) this.ev('emote', m); break;
      case 'tp': this.put(m.w); break;
      case 'big': this.ev('big'); break;
      case 'wait': this.ev('wait'); break; // la sala está abierta pero su anfitrión aún no empieza
      case 'r': if (fin(m.n, 0, 8) && fin(m.of, 0, 8)) this.ev('again', m); break;
    }
  }

  // Posición suavizada de los demás, dibujada un poco en el pasado
  sample(now, delay) {
    const at = now - (this.off ?? 0) - delay;
    for (const p of this.players.values()) {
      const b = p.buf; if (!b.length) continue;
      while (b.length > 2 && b[1].at <= at) b.shift();
      if (b.length < 2) { p.p = b[0].p; p.f = b[0].f; continue; }
      const k = Math.max(0, Math.min(1.25, (at - b[0].at) / (b[1].at - b[0].at || 1))); p.p = mix(b[0].p, b[1].p, k); p.f = tangent(p.p, mix(b[0].f, b[1].f, Math.min(1, k)));
    }
  }
}
