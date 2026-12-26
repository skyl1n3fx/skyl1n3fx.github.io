// Copia de la partida para dibujar. Quien hospeda mira su mundo directamente; quien está invitado interpola entre dos fotos.
import { SPOTS, REGIONS, makeRoad } from './data.js';
import { heirOf } from './match.js';
const DELAY = .11, L = (a, b, k) => a + (b - a) * k, ang = (a, b, k) => a + (b - a) * k;

export function hostView(m) {
  const w = m.w, h = w.house; return { r: w.r, house: h, len: w.R.len, storm: w.storm - h.x, stars: w.stars, wet: w.wet, fallT: w.fallT, crew: w.crew, foes: w.foes, shots: w.shots, loot: w.loot, fire: w.fire, leak: w.leak, umb: w.umb, net: w.net, cat: w.has('gato') ? w.cat : null, boss: w.boss, road: w.road, ups: w.ups, lvl: w.level, left: m.left, secs: m.secs, ph: m.ph };
}
export class Mirror {
  constructor() { this.st = null; this.buf = []; this.off = null; this.evq = []; this.road = null; this.key = ''; }
  state(m) { this.st = m; const key = m.seed + ':' + m.r + ':' + m.no; if (key !== this.key) { this.key = key; this.buf = []; this.road = m.ph === 'sala' ? [] : makeRoad(m.seed, m.r).map(f => ({ ...f, hp: 9, done: 0 })); } }
  snap(m, now) { const d = now - m.at; this.off = this.off === null || Math.abs(d - this.off) > .7 ? d : Math.min(this.off + .0006, d); m.ev.forEach(e => this.evq.push([m.at, e])); if (this.evq.length > 300) this.evq.splice(0, 200); this.buf.push(m); if (this.buf.length > 40) this.buf.shift(); this.last = m; }
  events(now) { const out = [], at = now - (this.off ?? 0) - DELAY; while (this.evq.length && this.evq[0][0] <= at + .02) out.push(this.evq.shift()[1]); return out; }
  get heir() { return heirOf(this.st, this.last); }
  view(now) {
    const b = this.buf, S = this.st; if (!b.length || !S) return null; const at = now - this.off - DELAY; while (b.length > 2 && b[1].at <= at) b.shift();
    const p = b[0], q = b[1] || p, k = q === p ? 0 : Math.max(0, Math.min(1.15, (at - p.at) / (q.at - p.at || 1))), kk = Math.min(1, k), far = Math.abs(q.h[0] - p.h[0]) > 400 ? 1 : k, H = i => L(p.h[i], q.h[i], far);
    const byId = (key, make) => { const old = new Map(p[key].map(e => [e[0], e])); return q[key].map(e => make(old.get(e[0]) || e, e)); }, XY = (a, e) => ({ id: e[0], k: e[1], x: L(a[2], e[2], k), y: L(a[3], e[3], k) });
    for (const [i, done, hp] of q.w) if (this.road[i]) { this.road[i].done = done; this.road[i].hp = hp; }
    const B = q.b, A = p.b || B; return {
      r: S.r, len: REGIONS[S.r].len, ups: new Set(S.ups), lvl: S.lvl, ph: S.ph, left: L(p.left, q.left, kk), secs: q.left, road: this.road, storm: H(8), stars: q.h[9], fallT: H(10), wet: !!q.h[11],
      house: { x: H(0), vx: H(1), y: H(2), vy: q.h[2] - p.h[2] > 0 ? 1 : q.h[2] - p.h[2] < 0 ? -1 : 0, cr: H(3), hp: H(4), max: q.h[5], steam: H(6), coal: q.h[7] },
      crew: q.c.map((c, i) => { const a = Math.abs(p.c[i][0] - c[0]) + Math.abs(p.c[i][1] - c[1]) > 120 ? c : p.c[i]; return { slot: i, x: L(a[0], c[0], kk), y: L(a[1], c[1], kk), f: c[2], fl: c[3], lad: c[4], st: c[5], carry: c[6], n: c[7], aim: ang(a[8], c[8], kk), stun: c[9], mv: c[10], hold: c[11], vx: c[12], ord: c[13], gr: c[4] < 0 && c[1] === a[1], name: S.crew[i].name, c: S.crew[i].c, bot: !!S.crew[i].bot, pid: S.crew[i].id }; }),
      foes: byId('e', (a, e) => ({ ...XY(a, e), hp: e[4], m: e[5], stun: e[6], vx: e[7] })), shots: byId('p', (a, e) => ({ ...XY(a, e), vx: e[4], vy: e[5], t: L(a[6], e[6], kk) })), loot: byId('l', XY),
      fire: q.f, leak: q.k, umb: { a: L(p.u[0], q.u[0], kk), open: !!q.u[1], cd: q.u[2] }, net: { s: q.n[0], x: p.n[0] ? L(p.n[1], q.n[1], kk) : q.n[1], y: p.n[0] ? L(p.n[2], q.n[2], kk) : q.n[2] }, cat: q.g && { x: L((p.g || q.g)[0], q.g[0], kk), fl: q.g[1], m: q.g[2], f: q.g[3] },
      boss: B && { k: B[0], x: Math.abs(A[1] - B[1]) > 600 ? B[1] : L(A[1], B[1], k), y: L(A[2], B[2], k), hp: B[3], max: B[4], mode: B[5], atk: B[6], t: A[5] === B[5] && A[6] === B[6] ? L(A[7], B[7], kk) : B[7], T: B[8], ax: B[9] },
    };
  }
}
export { SPOTS };
