// Lo que manda un anfitrión viene de otro navegador: aquí se revisa y se copia campo a campo antes de usarlo.
import { MAX, LOOKS, PHASES, EMOTES, MAX_SHOTS, cleanName } from './match.js';
import { HOLES, ITEMS } from './courses.js';
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, id = v => int(v, 1, 1e9), K = v => int(v, 0, 1e9), list = (a, n, ok) => Array.isArray(a) && a.length <= n && a.every(ok);
const roster = r => (list(r, MAX, o => o && id(o.id) && int(o.c, 0, LOOKS - 1) && int(o.tot, 0, 1e5) && int(o.n, 0, 999) && int(o.pos, 0, MAX) && int(o.got, 0, 999) && list(o.card, HOLES, v => int(v, 0, MAX_SHOTS))) && r.length ? r.map(o => ({ id: o.id, name: cleanName(o.name), bot: o.bot ? 1 : 0, c: o.c, tot: o.tot, n: o.n, pos: o.pos, got: o.got, out: o.out ? 1 : 0, card: [...o.card], used: o.used ? 1 : 0 })) : null);
const balls = b => (list(b, MAX, a => Array.isArray(a) && a.length === 11 && id(a[0]) && [1, 2, 3].every(i => num(a[i], -60, 60)) && [4, 5, 6].every(i => num(a[i], -60, 60)) && int(a[7], 0, 31) && K(a[8]) && int(a[9], 0, 999) && int(a[10], 0, 999)) ? b.map(a => [...a]) : null);
export function cleanHost(m) {
  if (!m || typeof m !== 'object') return null; const t = m.t;
  if (t === 'hi' || t === 'phase') {
    const r = roster(m.r), b = balls(m.b); if (!r || !b || !PHASES.includes(m.phase) || !int(m.leg, 0, HOLES - 1) || !int(m.hole, 0, HOLES - 1) || !int(m.of, 1, HOLES) || !K(m.no) || !K(m.k) || !num(m.left, -99, 999) || !list(m.fogs, 16, f => Array.isArray(f) && num(f[0], -60, 60) && num(f[1], -60, 60) && K(f[2]) && id(f[3]))) return null;
    const o = { t, phase: m.phase, leg: m.leg, hole: m.hole, of: m.of, no: m.no, k: m.k, left: m.left, r, b, fogs: m.fogs.map(f => f.slice(0, 4)) }; if (t === 'hi') { if (!id(m.id) || !r.some(p => p.id === m.id)) return null; o.id = m.id; } return o;
  }
  if (t === 'roster') { const r = roster(m.r); return r && { t, r }; }
  if (t === 'w') { const b = balls(m.b); return b && K(m.no) && K(m.k) && num(m.left, -99, 999) ? { t, no: m.no, k: m.k, left: m.left, b } : null; }
  if (t === 's') return id(m.id) && num(m.a, -20, 20) && num(m.p, 0, 1) && int(m.n, 0, 999) && K(m.q) ? { t, id: m.id, a: m.a, p: m.p, n: m.n, q: m.q } : null;
  if (t === 'i') return id(m.id) && Object.hasOwn(ITEMS, m.it) && K(m.k) ? { t, id: m.id, it: m.it, k: m.k } : null;
  if (t === 'c') return id(m.a) && id(m.b) && num(m.v, 0, 20) ? { t, a: m.a, b: m.b, v: m.v } : null;
  if (t === 'h') return id(m.id) && int(m.n, 0, 999) && int(m.pos, 0, MAX) && int(m.got, 0, 999) ? { t, id: m.id, n: m.n, pos: m.pos, got: m.got } : null;
  if (t === 'f' || t === 'o') return id(m.id) ? { t, id: m.id } : null;
  if (t === 'e') return id(m.id) && int(m.i, 0, EMOTES.length - 1) ? { t, id: m.id, i: m.i } : null;
  if (t === 'r') return int(m.n, 0, MAX) && int(m.of, 0, MAX) ? { t, n: m.n, of: m.of } : null;
  return t === 'full' ? { t } : null;
}
