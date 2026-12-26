// Lo que llega del anfitrión también viene de otro navegador: aquí se mide y se copia antes de usarlo. Sin DOM.
import { FIELDS } from './sim.js'; import { WAGONS, ROUND } from './train.js'; import { SIZE } from './journey.js'; import { EMOTES, cleanName } from './data.js';
const num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e7, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, list = (a, n, ok) => Array.isArray(a) && a.length <= n && a.every(ok), row = n => a => Array.isArray(a) && a.length === n && a.every(num);
const at = n => FIELDS.indexOf(n), LIM = [['gw', -1, WAGONS], ['gp', -1, 12], ['ha', -1, 60], ['hk', 0, 2], ['hd', 0, 63], ['n', 0, 400], ['fc', -1, 1], ['dead', 0, 999]].map(([n, a, b]) => [at(n), a, b]);
const runner = a => row(FIELDS.length)(a) && LIM.every(([i, lo, hi]) => int(a[i], lo, hi)), id = v => int(v, 1, 1e9), tick = v => int(v, -400, ROUND + 9), det = d => list(d, WAGONS, v => int(v, -1, ROUND + 9)) && d.length === WAGONS;
const loot = a => row(8)(a) && id(a[0]) && int(a[1], 0, 3) && int(a[2], 0, 7);
const roster = r => (list(r, SIZE, o => o && id(o.id) && int(o.c, 0, 5)) && r.length === SIZE && new Set(r.map(o => o.id)).size === SIZE ? r.map(o => ({ id: o.id, name: cleanName(o.name), c: o.c, bot: o.bot ? 1 : 0 })) : null);
const NEED = { suelta: [1, WAGONS - 1], mas: [8], toma: [4], parada: [3, 3], entrega: [3], golpe: [3], topa: [2], lata: [6], aborda: [2], mete: [2] };
// Los sucesos llevan un nombre y números; los que señalan a un corredor deben señalar a uno que exista
const RUN = ['jump', 'land', 'push', 'slide', 'hook', 'throw', 'fling', 'splash', 'swim', 'spring', 'burn', 'bonk', 'cae', 'vuelve', 'entrega', 'toma', 'golpe', 'topa', 'rescate', 'tiron'];
const event = e => Array.isArray(e) && e.length <= 10 && typeof e[0] === 'string' && e.slice(1).every(num) && (!RUN.includes(e[0]) || int(e[1], 0, SIZE - 1)) && (!NEED[e[0]] || (e.length > NEED[e[0]][0] && (!NEED[e[0]][1] || int(e[1], 0, NEED[e[0]][1])))) && (!['golpe', 'rescate', 'tiron', 'pesca', 'lata', 'roba'].includes(e[0]) || int(e[2], 0, SIZE - 1)) && (e[0] !== 'mas' || loot(e.slice(1))) && (e[0] !== 'toma' || int(e[3], 0, 3));

export function cleanHost(m) {
  if (!m || typeof m !== 'object') return null;
  switch (m.t) {
    case 'hi': case 'st': {
      const ro = roster(m.ro); if (!ro || !['viaje', 'llega'].includes(m.ph) || !int(m.seed, 0, 4294967295) || !tick(m.k) || !num(m.left) || !det(m.det) || !num(m.q) || !num(m.crew) || !int(m.no, 0, 1e9) || !list(m.loot, 160, loot) || !list(m.p, SIZE, runner) || m.p.length !== SIZE) return null;
      const keys = ['i', 'pts', 'bad', 'saved', 'falls', 'stars', 'shoves']; if (!list(m.rank, SIZE, r => r && int(r.i, 0, SIZE - 1) && keys.every(k => num(r[k]))) || (m.ph === 'llega' && m.rank.length !== SIZE) || (m.t === 'hi' && !ro.some(o => o.id === m.yo))) return null;
      const o = { t: m.t, no: m.no, ph: m.ph, seed: m.seed, k: m.k, left: m.left, ro, det: [...m.det], q: m.q, crew: m.crew, loot: m.loot.map(a => [...a]), p: m.p.map(a => [...a]), rank: m.rank.map(r => Object.fromEntries(keys.map(k => [k, r[k]]))) }; if (m.t === 'hi') o.yo = m.yo; return o;
    }
    case 'w': return tick(m.k) && list(m.p, SIZE, runner) && m.p.length === SIZE && list(m.b, 24, a => row(7)(a) && id(a[0]) && int(a[1], 0, 2) && int(a[5], 0, 6)) && list(m.a, SIZE, v => int(v, 0, 1e9)) && m.a.length === SIZE && num(m.q) && det(m.d) && list(m.e, 400, event) ? { t: 'w', k: m.k, p: m.p, b: m.b, a: m.a, q: m.q, d: m.d, e: m.e } : null;
    case 'ro': { const ro = roster(m.ro); return ro && { t: 'ro', ro }; }
    case 'e': return int(m.s, 0, SIZE - 1) && int(m.i, 0, EMOTES.length - 1) ? { t: 'e', s: m.s, i: m.i } : null;
    case 'ti': return num(m.left) ? { t: 'ti', left: m.left } : null;
    case 'r': return int(m.n, 0, SIZE) && int(m.of, 0, SIZE) ? { t: 'r', n: m.n, of: m.of } : null;
    case 'wait': case 'full': return { t: m.t };
  }
  return null;
}
