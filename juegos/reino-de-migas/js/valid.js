// Lo que manda un anfitrión viene de otro navegador: aquí se revisa y se copia campo a campo antes de usarlo.
import { MAPS } from './maps.js';
import { SIZE, NONE, EMOTES, FOODS, LEVELS, cleanName } from './sim.js';
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const id = v => int(v, 0, 1e9), XZ = v => num(v, -40, 40), Q = v => int(v, 0, 9999), own = v => int(v, 0, NONE), col = v => int(v, 0, SIZE - 1), list = (a, n, ok) => Array.isArray(a) && a.length <= n && a.every(ok);
const flat = (a, n, w, ok) => { if (!Array.isArray(a) || a.length > n * w || a.length % w) return false; for (let i = 0; i < a.length; i += w) if (!ok(a, i)) return false; return true; };
const roster = r => list(r, SIZE, p => p && col(p.c) && int(p.pw, 0, 7)) && r.length && new Set(r.map(p => p.c)).size === r.length ? r.map(p => ({ c: p.c, name: cleanName(p.name), bot: p.bot ? 1 : 0, pw: p.pw, out: p.out ? 1 : 0 })) : null;
const wave = (m, N) => m && id(m.i) && col(m.o) && Q(m.n) && int(m.a, 0, N - 1) && (int(m.b, 0, N - 1) || int(m.b, 100, 1e9)) && Array.isArray(m.p) && m.p.length === 4 && m.p.every(XZ) && num(m.s, 0, 400) && id(m.k) ? { i: m.i, o: m.o, n: m.n, a: m.a, b: m.b, p: [...m.p], s: m.s, m: m.m ? 1 : 0, k: m.k } : null;
const food = m => m && id(m.i) && int(m.k, 0, FOODS.length - 1) && XZ(m.x) && XZ(m.z) ? { i: m.i, k: m.k, x: m.x, z: m.z, o: own(m.o) ? m.o : NONE, n: Q(m.n) ? m.n : 0 } : null;
const spell = m => m && id(m.i) && int(m.k, 0, 2) && col(m.o) && XZ(m.x) && XZ(m.z) ? { i: m.i, k: m.k, o: m.o, x: m.x, z: m.z, a: num(m.a, 0, 60) ? m.a : 0 } : null;
const result = r => list(r, SIZE, p => p && col(p.c) && ['n', 'a', 'sent', 'ate', 'caps', 'out'].every(k => int(p[k], 0, 1e7))) ? r.map(({ c, n, a, sent, ate, caps, out }) => ({ c, n, a, sent, ate, caps, out })) : null;

// Devuelve una copia limpia o null si el mensaje no sirve. N: hormigueros del tablero que se está jugando.
export function cleanHost(m, N = 0) {
  if (!m || typeof m !== 'object') return null; const t = m.t;
  if (t === 'hi' || t === 'phase') {
    if (!int(m.map, 0, MAPS.length - 1)) return null; const k = MAPS[m.map].nests.length, r = roster(m.r), res = m.res == null ? null : result(m.res);
    if (!r || !['lobby', 'ready', 'play', 'end'].includes(m.phase) || !num(m.left, -5, 400) || !id(m.no) || !int(m.level, 0, LEVELS.length - 1) || !int(m.rivals, 1, 5) || (m.phase === 'end' && !res)) return null;
    if (!flat(m.n, k, 4, (a, i) => own(a[i]) && int(a[i + 1], 0, 2) && Q(a[i + 2]) && int(a[i + 3], 1, 9999)) || m.n.length !== k * 4 || !list(m.w, 200, w => wave(w, k)) || !list(m.f, 32, food) || !list(m.e, 24, spell)) return null;
    if (t === 'hi' && !own(m.c)) return null;
    return { t, c: m.c, no: m.no, map: m.map, level: m.level, rivals: m.rivals, phase: m.phase, left: m.left, r, n: [...m.n], w: m.w.map(w => wave(w, k)), f: m.f.map(food), e: m.e.map(spell), res };
  }
  if (t === 'w') return num(m.l, 0, 400) && flat(m.n, N, 3, (a, i) => own(a[i]) && int(a[i + 1], 0, 2) && Q(a[i + 2])) && m.n.length === N * 3 && flat(m.v, 200, 4, (a, i) => id(a[i]) && Q(a[i + 1]) && int(a[i + 2], 0, 40000) && int(a[i + 3], 0, 15))
    && flat(m.f, 32, 5, (a, i) => id(a[i]) && int(a[i + 1], -400, 400) && int(a[i + 2], -400, 400) && own(a[i + 3]) && Q(a[i + 4])) && flat(m.e, 24, 3, (a, i) => id(a[i]) && int(a[i + 1], -400, 400) && int(a[i + 2], -400, 400)) && flat(m.k, 400, 2, (a, i) => int(a[i], -400, 400) && int(a[i + 1], -400, 400)) ? { t, l: m.l, n: m.n, v: m.v, f: m.f, e: m.e, k: m.k } : null;
  if (t === 'roster') { const r = roster(m.r); return r && { t, r }; }
  if (t === 'nw') { const w = wave(m, N); return w && { t, ...w }; }
  if (t === 'rv') return id(m.i) && num(m.s, 0, 400) ? { t, i: m.i, s: m.s } : null;
  if (t === 'cap') return int(m.i, 0, N - 1) && col(m.o) && own(m.was) ? { t, i: m.i, o: m.o, was: m.was } : null;
  if (t === 'ty') return int(m.i, 0, N - 1) && int(m.k, 0, 2) ? { t, i: m.i, k: m.k } : null;
  if (t === 'fd') { const f = food(m); return f && { t, ...f }; }
  if (t === 'eat') return id(m.i) && col(m.o) && int(m.b, 0, N - 1) && Q(m.q) && int(m.k, 0, FOODS.length - 1) ? { t, i: m.i, o: m.o, b: m.b, q: m.q, k: m.k } : null;
  if (t === 'pw') { const e = spell(m); return e && { t, ...e, a: 0 }; }
  if (t === 'bum') return id(m.i) && XZ(m.x) && XZ(m.z) && col(m.o) && id(m.q) ? { t, i: m.i, x: m.x, z: m.z, o: m.o, q: m.q } : null;
  if (t === 'ac') return int(m.i, 0, N - 1) && XZ(m.x) && XZ(m.z) ? { t, i: m.i, x: m.x, z: m.z } : null;
  if (t === 'em') return col(m.c) && int(m.i, 0, EMOTES.length - 1) ? { t, c: m.c, i: m.i } : null;
  if (t === 'out') return col(m.c) ? { t, c: m.c } : null;
  if (t === 'go!') return num(m.left, 0, 400) ? { t, left: m.left } : null;
  if (t === 'end') { const res = result(m.res); return res && num(m.left, 0, 400) ? { t, res, left: m.left, why: ['sola', 'dominio', 'fuera', 'tiempo'].includes(m.why) ? m.why : 'tiempo' } : null; }
  if (t === 'again') return int(m.n, 0, SIZE) && int(m.of, 0, SIZE) ? { t, n: m.n, of: m.of } : null;
  return t === 'full' ? { t } : null;
}
