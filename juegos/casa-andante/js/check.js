// Lo que manda un anfitrión también viene de otro navegador: aquí se revisa y se copia campo a campo antes de usarlo.
import { SIZE, SPOTS, FOES, SHOTS, LOOT, ATK, MODES, UPS, LEVELS, SKINS, REGIONS, EVENTS, cleanName } from './data.js';
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, P = v => num(v, -6000, 6000), bit = v => v === 0 || v === 1;
const list = (a, n, ok) => Array.isArray(a) && a.length <= n && a.every(ok), row = (a, ...t) => Array.isArray(a) && a.length === t.length && t.every((f, i) => f(a[i])), id = v => int(v, 0, 1e9);
const upKey = k => UPS.some(u => u.key === k), one = l => v => l.includes(v);
function room(m) {
  if (!['sala', 'viaje', 'voto', 'fin'].includes(m.ph) || !id(m.no) || !int(m.r, 0, REGIONS.length - 1) || !int(m.seed, 0, 2e9) || !int(m.lvl, 0, LEVELS.length - 1) || !P(m.left) || !list(m.ups, UPS.length, upKey) || !list(m.opts, 3, v => int(v, 0, UPS.length - 1)) || !id(m.host) || !int(m.people, 0, SIZE)) return null;
  if (!Array.isArray(m.crew) || m.crew.length !== SIZE || !m.crew.every(c => c && id(c.id) && int(c.c, 0, SKINS.length - 1) && int(c.vote, -1, 2))) return null; let res = null;
  if (m.res) { const q = m.res; if (!bit(q.win) || !int(q.r, 0, 2) || !num(q.p, 0, 100) || !num(q.secs, 0, 1e5) || !int(q.stars, 0, 9999) || !num(q.hp, 0, 999) || !Array.isArray(q.s) || q.s.length !== SIZE || !q.s.every(a => Array.isArray(a) && a.length === 7 && a.every(v => int(v, 0, 1e6)))) return null; res = { win: q.win, r: q.r, p: q.p, secs: q.secs, stars: q.stars, hp: q.hp, boss: q.boss ? 1 : 0, s: q.s.map(a => [...a]) }; }
  if (m.ph === 'fin' && !res) return null;
  return { ph: m.ph, no: m.no, r: m.r, seed: m.seed, lvl: m.lvl, left: m.left, ups: [...new Set(m.ups)], opts: [...m.opts], host: m.host, hold: m.hold ? 1 : 0, people: m.people, res, crew: m.crew.map(c => ({ id: c.id, name: cleanName(c.name), bot: c.bot ? 1 : 0, c: c.c, ready: c.ready ? 1 : 0, vote: c.vote })) };
}
const A = v => num(v, -7, 7), dir = v => int(v, -1, 1), PX = v => num(v, -5000, 5000);
// Devuelve una copia limpia, o null si el mensaje no sirve
export function cleanHost(m) {
  if (!m || typeof m !== 'object') return null; const t = m.t;
  if (t === 'hi' || t === 'st') { const o = room(m); if (!o) return null; o.t = t; if (t === 'hi') { if (!int(m.id, 1, 1e9) || !o.crew.some(c => c.id === m.id)) return null; o.id = m.id; } return o; }
  if (t === 'w') {
    const h01 = v => num(v, 0, 999); if (!num(m.at, 0, 1e8) || !P(m.left)) return null;
    if (!row(m.h, v => num(v, 0, 1e5), PX, PX, v => num(v, 0, 1), h01, v => num(v, 1, 999), v => num(v, 0, 100), v => int(v, 0, 99), v => num(v, -1e5, 1e5), v => int(v, 0, 9999), v => num(v, -9, 9), bit)) return null;
    if (!Array.isArray(m.c) || m.c.length !== SIZE || !m.c.every(c => row(c, v => num(v, -450, 450), v => num(v, -700, 50), v => v === 1 || v === -1, v => int(v, 0, 3), v => int(v, -1, 2), v => int(v, -1, 5), v => int(v, 0, 3), v => int(v, 0, 9), A, bit, dir, bit, PX, v => int(v, -1, 5)))) return null;
    if (!list(m.e, 40, e => row(e, id, one(FOES), PX, PX, v => num(v, -99, 999), v => int(v, 0, 2), bit, PX)) || !list(m.p, 160, p => row(p, id, one(SHOTS), PX, PX, PX, PX, v => num(v, -9, 99))) || !list(m.l, 40, l => row(l, id, one(LOOT), PX, PX))) return null;
    if (!Array.isArray(m.f) || m.f.length !== SPOTS.length || !m.f.every(v => num(v, 0, 3)) || !Array.isArray(m.k) || m.k.length !== SPOTS.length || !m.k.every(v => int(v, 0, 9)) || !row(m.u, A, bit, v => num(v, 0, 9)) || !row(m.n, v => int(v, 0, 2), PX, PX)) return null;
    if (m.g !== null && !row(m.g, PX, v => int(v, 0, 3), v => int(v, 0, 2), dir)) return null; if (m.b !== null && !row(m.b, v => int(v, 0, 2), PX, PX, v => num(v, 0, 1e5), v => num(v, 1, 1e5), one(MODES), v => v === null || ATK.includes(v), v => num(v, -9, 99), v => num(v, 0, 99), PX)) return null;
    if (!list(m.w, 40, w => row(w, v => int(v, 0, 60), v => int(v, 0, 2), v => num(v, -99, 999))) || !Array.isArray(m.ev)) return null;
    const ev = m.ev.slice(0, 80).filter(e => Array.isArray(e) && e.length <= 5 && EVENTS.includes(e[0]) && e.slice(1).every(v => num(v, -1e5, 1e9) || FOES.includes(v))); return { t, at: m.at, left: m.left, h: m.h, c: m.c, e: m.e, p: m.p, l: m.l, f: m.f, k: m.k, u: m.u, n: m.n, g: m.g, b: m.b, w: m.w, ev };
  }
  if (t === 'fix') return num(m.x, -450, 450) && num(m.y, -700, 50) && int(m.fl, 0, 3) ? { t, x: m.x, y: m.y, fl: m.fl } : null;
  return t === 'full' ? { t } : null;
}
