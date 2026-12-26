// Lo que manda un anfitrión también viene de otro navegador: se revisa y se copia campo a campo antes de usarlo.
import { CARDS } from './cards.js'; import { N } from './rules.js'; import { cleanName, EMOS } from './match.js';
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, id = v => int(v, 1, 1e9), num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, bit = v => (v ? 1 : 0);
const list = (a, n, f) => { if (!Array.isArray(a) || a.length > n) return null; const o = a.map(f); return o.some(x => x === null || x === undefined) ? null : o; };
const cell = v => int(v, 0, N - 1), card = v => int(v, 0, CARDS.length - 1), same = v => v, figure = v => card(v) && CARDS[v].k === 'fig', secret = v => v === -1 || (card(v) && CARDS[v].k === 'secreto');
export function cleanView(v) {
  if (!v || typeof v !== 'object' || !['lobby', 'draft', 'plan', 'show', 'end'].includes(v.phase) || !int(v.size, 2, 4) || !int(v.me, 0, v.size - 1) || !num(v.left, 0, 600) || !int(v.no, 0, 1e9)) return null;
  const seats = list(v.seats, v.size, s => s && id(s.id) && int(s.c, 0, 3) && int(s.deck, 0, 2) ? { id: s.id, name: cleanName(s.name), c: s.c, deck: s.deck, bot: bit(s.bot), ready: bit(s.ready), again: bit(s.again) } : null); if (!seats || v.me >= seats.length || new Set(seats.map(s => s.id)).size !== seats.length) return null;
  const o = { no: v.no, phase: v.phase, left: v.left, size: v.size, me: v.me, seats };
  if (v.phase === 'draft') { o.picks = list(v.picks, 3, k => card(k) ? k : null); o.offers = list(v.offers, 3, a => { const q = list(a, 3, k => card(k) ? k : null); return q?.length === 3 ? q : null; }); if (!o.picks || o.offers?.length !== 3) return null; }
  if (v.b) { const b = v.b, n = v.size; if (seats.length !== n || b.n !== n || !int(b.round, 0, 99) || !int(b.goal, 1, 99)) return null; const lamps = list(b.lamps, 5, p => Array.isArray(p) && cell(p[0]) && cell(p[1]) ? [p[0], p[1]] : null); if (!lamps?.length || !int(b.fly, 0, lamps.length - 1) || !int(b.next, 0, lamps.length - 1)) return null;
    const figs = list(b.figs, N * N, f => f && id(f.id) && int(f.o, 0, n - 1) && figure(f.c) && int(f.f, 1, 9) && cell(f.x) && cell(f.y) ? { id: f.id, o: f.o, c: f.c, f: f.f, x: f.x, y: f.y, tied: bit(f.tied) } : null), secs = list(b.secs, 24, s => s && id(s.id) && int(s.o, 0, n - 1) && secret(s.c) && cell(s.x) && cell(s.y) ? { id: s.id, o: s.o, c: s.c, x: s.x, y: s.y } : null);
    const ps = list(b.ps, n, (p, i) => { if (!p || !int(p.side, 0, 3) || !int(p.pts, 0, 199) || !int(p.ink, 0, 9) || !int(p.deck, 0, 2) || !int(p.cards, 0, 6)) return null; const hand = i === v.me ? list(p.hand, 6, k => card(k) ? k : null) : null; return i === v.me && !hand ? null : { side: p.side, pts: p.pts, ink: p.ink, deck: p.deck, cards: p.cards, hand }; });
    if (!figs || !secs || ps?.length !== n) return null; o.b = { n, round: b.round, goal: b.goal, lamps, fly: b.fly, next: b.next, figs, secs, ps };
  } else if (['plan', 'show', 'end'].includes(v.phase)) return null;
  if (v.res) { const w = list(v.res.win, 4, k => int(k, 0, v.size - 1) ? k : null); if (!w?.length) return null; o.res = { win: w }; } else if (v.phase === 'end') return null;
  return o;
}
const F = v => int(v, 0, 9), D = v => int(v, -1, 1), O = v => int(v, 0, 3), ids = (v, n) => list(v, n, k => id(k) ? k : null);
const EV = {
  alza: e => figure(e.c) && O(e.o) && cell(e.x) && cell(e.y) && F(e.f), dobla: e => secret(e.c) && O(e.o) && cell(e.x) && cell(e.y), paso: e => cell(e.x) && cell(e.y), choca: e => cell(e.x) && cell(e.y) && F(e.f) && (e.win === 0 || id(e.win)) && !!ids(e.ids, 4),
  salta: e => O(e.o) && secret(e.c) && e.c >= 0 && cell(e.x) && cell(e.y) && id(e.fig), vuelve: () => true, cambia: e => O(e.o), gesto: e => card(e.c) && CARDS[e.c].k === 'gesto' && O(e.o) && cell(e.x) && cell(e.y), golpe: e => !!ids(e.to, 24), pierde: e => F(e.f) && int(e.n, 0, 40), aguanta: () => true, gana: e => F(e.f), renace: e => F(e.f), cae: () => true, empuja: e => cell(e.x) && cell(e.y), topa: e => D(e.x) && D(e.y), hurta: e => O(e.o), punto: e => O(e.o) && int(e.l, 0, 4) && int(e.n, 1, 9),
};
const KEYS = ['e', 'id', 'o', 'c', 'x', 'y', 'f', 'win', 'fig', 'ok', 'n', 'l'];
const STEPS = ['alza', 'paso', 'choque', 'secreto', 'gesto', 'veloz', 'golpe', 'calma', 'puntos'];
const event = e => { if (!e || typeof e !== 'object' || !Object.hasOwn(EV, e.e) || !(id(e.id) || e.e === 'choca' || e.e === 'gesto') || !EV[e.e](e)) return null; const o = {}; for (const k of KEYS) if (typeof e[k] === 'number' || k === 'e') o[k] = e[k]; if (e.ids) o.ids = ids(e.ids, 4) || []; if (e.to) o.to = ids(e.to, 24) || []; return o; };
// Devuelve una copia limpia o null si el mensaje no sirve
export function cleanHost(m) {
  if (!m || typeof m !== 'object') return null; const t = m.t;
  if (t === 'st') { const v = cleanView(m.v); return v && { t, v }; }
  if (t === 'res') { const v = cleanView(m.v), ev = list(m.ev, 12, s => { if (!s || !STEPS.includes(s.k)) return null; const q = list(s.ev, 160, event); return q && { k: s.k, ev: q }; }); return v?.b && ev && { t, v, ev }; }
  if (t === 'rd') return id(m.id) ? { t, id: m.id, on: bit(m.on) } : null;
  if (t === 'emo') return id(m.id) && int(m.k, 0, EMOS.length - 1) ? { t, id: m.id, k: m.k } : null;
  return t === 'full' || t === 'wait' ? { t } : null;
}
