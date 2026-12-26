// Lo que este navegador sabe de la partida según el anfitrión. Valida todo: el anfitrión es otro navegador cualquiera. Sin DOM.
import { cleanName, okBody, PHASES, EMOTES, SIZE, ROUNDS } from './match.js';
import { MODES, MAGIC, WHITE } from './tower.js';
import { F, BIG, PIECES } from './pieces.js';
const fin = (v, a, b) => typeof v === 'number' && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, id = v => int(v, 1, 1e9);

export class Mirror {
  constructor(ev = () => {}) { this.ev = ev; this.players = new Map(); this.id = 0; this.phase = 'ready'; this.mode = 0; this.round = 0; this.left = 0; this.seed = 0; this.board = []; this.off = null; this.offer = null; this.ok = false; }
  get me() { return this.players.get(this.id); }
  get M() { return MODES[this.mode]; }
  score(p) { return this.M.k === 'aguante' ? p.placed - p.lost * 2 : this.M.k === 'linea' ? p.placed : p.h; }
  ranking() { return [...this.players.values()].sort((a, b) => a.out - b.out || this.score(b) - this.score(a) || a.id - b.id); }
  table() { return [...this.players.values()].sort((a, b) => b.pts - a.pts || a.id - b.id); }

  roster(r) {
    if (!Array.isArray(r)) return; const keep = new Set();
    for (const x of r.slice(0, SIZE)) {
      if (!x || !id(x.id) || !int(x.c, 0, SIZE - 1)) continue; keep.add(x.id);
      const p = this.players.get(x.id) || { id: x.id, b: new Map(), h: 0, placed: 0, lost: 0, next: 0, out: false, done: false, hold: 0, wind: 0, dir: 1, soap: 0 };
      p.name = cleanName(x.name); p.bot = !!x.bot; p.c = x.c; p.pts = int(x.pts, 0, 999) ? x.pts : 0; this.players.set(x.id, p);
    }
    for (const k of this.players.keys()) if (!keep.has(k)) this.players.delete(k);
  }
  stage(m) {
    if (!PHASES.includes(m.phase) || !int(m.mode, 0, 3) || !int(m.seed, 0, 1e9)) return false;
    this.phase = m.phase; this.mode = m.mode; this.seed = m.seed; this.round = int(m.round, 0, ROUNDS) ? m.round : 0; this.left = fin(m.left, 0, 9999) ? m.left : 0;
    this.board = Array.isArray(m.board) ? m.board.slice(0, SIZE).filter(b => Array.isArray(b) && this.players.has(b[0]) && int(b[1], 0, 99) && fin(b[2], 0, 999)).map(b => b.slice(0, 3)) : []; return true;
  }
  info(l) { if (Array.isArray(l)) for (const s of l.slice(0, SIZE)) { const p = Array.isArray(s) && this.players.get(s[0]); if (!p || !fin(s[1], 0, 200) || !int(s[2], 0, 200) || !int(s[3], 0, 200) || !int(s[4], 0, 3) || !fin(s[5], 0, 99) || !int(s[6], 0, 500)) continue; p.h = s[1]; p.placed = s[2]; p.lost = s[3]; p.out = !!(s[4] & 1); p.done = !!(s[4] & 2); p.hold = s[5]; p.next = s[6]; } }

  bodies(p, l, at, quiet) {
    if (!Array.isArray(l) || l.length > 700 || l.length % 5) return;
    for (let i = 0; i < l.length; i += 5) {
      if (!okBody(l, i) || (p.b.size > 120 && !p.b.has(l[i]))) continue; const kind = l[i + 1] % 16, fl = l[i + 1] >> 4, x = l[i + 2] / 100, y = l[i + 3] / 100, a = l[i + 4] / 1000; let o = p.b.get(l[i]);
      if (!o) { o = { id: l[i], kind, fl, s: fl & F.big ? BIG : 1, x, y, a, buf: [] }; p.b.set(o.id, o); if (!quiet) this.ev('new', { p, b: o }); }
      const was = o.fl; o.fl = fl; if (!quiet && was !== fl) { if (was & F.act && !(fl & F.act)) this.ev('land', { p, b: o }); if (fl & F.cem && !(was & F.cem)) this.ev('cem', { p, b: o }); }
      const z = o.buf[o.buf.length - 1]; if (z && at - z[0] > 0.12) o.buf.push([at - 0.07, z[1], z[2], z[3]]); // estaba quieto: que no parezca que se movió despacio
      o.buf.push([at, x, y, a]); if (o.buf.length > 12) o.buf.shift();
    }
  }

  recv(m, now) {
    if (!m || typeof m !== 'object') return; const P = this.players;
    switch (m.t) {
      case 'hi':
        P.clear(); this.roster(m.r); if (!this.stage(m)) return; this.id = int(m.id, 0, 1e9) ? m.id : 0; this.off = null; this.offer = null; this.info(m.st);
        if (Array.isArray(m.tw)) for (const t of m.tw.slice(0, SIZE)) { const p = Array.isArray(t) && P.get(t[0]); if (p) this.bodies(p, t[1], 0, true); }
        this.ok = true; this.ev('hi'); break;
      case 'roster': this.roster(m.r); this.ev('roster'); break;
      case 'tw': { const p = P.get(m.id); if (p) { p.b.clear(); this.bodies(p, m.b, 0, true); } break; }
      case 'phase': {
        if (m.r) this.roster(m.r); if (!this.stage(m)) return;
        if (this.phase === 'ready') { this.offer = null; for (const p of P.values()) { p.b.clear(); p.h = p.placed = p.lost = p.next = p.hold = p.wind = p.soap = 0; p.out = p.done = false; } }
        this.ev('phase', this.phase); break;
      }
      case 'w': {
        if (!fin(m.at, 0, 1e9) || !Array.isArray(m.s)) return; if (fin(m.left, 0, 9999)) this.left = m.left;
        const d = now - m.at; this.off = this.off === null || Math.abs(d - this.off) > 0.6 ? d : Math.min(this.off + 0.0004, d);
        for (const s of m.s.slice(0, SIZE)) {
          const p = Array.isArray(s) && P.get(s[0]); if (!p) continue; this.bodies(p, s[1], m.at);
          if (Array.isArray(s[2])) for (const g of s[2].slice(0, 80)) { const o = p.b.get(g); if (o && p.b.delete(g) && p.id !== this.id) this.ev('lost', { p, b: o }); }
        }
        this.info(m.st); break;
      }
      case 'g': if (int(m.w, 0, WHITE - 1) && int(m.d, WHITE, MAGIC.length - 1)) { this.offer = [m.w, m.d]; this.ev('offer'); } break;
      case 'm': { const by = P.get(m.by), to = P.get(m.to); if (!by || !to || !int(m.k, 0, MAGIC.length - 1)) return; const dir = m.dir < 0 ? -1 : 1; if (by.id === this.id) this.offer = null; if (m.k === 3) { to.wind = 5.5; to.dir = dir; } this.ev('magic', { by, to, k: m.k, dir }); break; }
      case 'out': { const p = P.get(m.id); if (p) { p.out = true; if (p.id === this.id) this.offer = null; this.ev('out', p); } break; }
      case 'e': if (P.has(m.id) && int(m.i, 0, EMOTES.length - 1)) this.ev('emote', { p: P.get(m.id), i: m.i }); break;
      case 'wait': this.ev('wait'); break;
      case 'r': if (int(m.n, 0, SIZE) && int(m.of, 0, SIZE)) this.ev('again', { n: m.n, of: m.of }); break;
    }
  }

  // Torres ajenas, suavizadas y un poco en el pasado
  sample(now, delay) {
    const at = now - (this.off ?? 0) - delay;
    for (const p of this.players.values()) for (const o of p.b.values()) {
      const b = o.buf; if (!b.length) continue; while (b.length > 2 && b[1][0] <= at) b.shift(); const u = b[0], v = b[1];
      if (!v) { o.x = u[1]; o.y = u[2]; o.a = u[3]; continue; }
      const k = Math.max(0, Math.min(1, (at - u[0]) / (v[0] - u[0] || 1))); o.x = u[1] + (v[1] - u[1]) * k; o.y = u[2] + (v[2] - u[2]) * k; o.a = u[3] + (v[3] - u[3]) * k;
    }
  }
  flat(p) { const l = []; for (const o of p.b.values()) { const z = o.buf[o.buf.length - 1] || [0, o.x, o.y, o.a]; l.push(o.id, o.kind + o.fl * 16, Math.round(z[1] * 100), Math.round(z[2] * 100), Math.round(z[3] * 1000)); } return l; }
  // Todo lo necesario para que otro navegador siga la partida si se va el anfitrión
  heir(mineFlat) { return { mode: this.mode, round: this.round, phase: this.phase, left: this.left, seed: this.seed, board: [], all: [...this.players.values()].map(p => ({ name: p.name, c: p.c, pts: p.pts, bot: p.bot, out: p.out, lost: p.lost, next: p.next, b: p.id === this.id && mineFlat ? mineFlat : this.flat(p) })) }; }
}
export { PIECES };
