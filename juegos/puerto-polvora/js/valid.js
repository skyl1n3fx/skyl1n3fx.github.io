// Lo que manda un anfitrión también viene de otro navegador: aquí se revisa y se copia campo a campo antes de usarlo.
import { WEAPONS } from './weapons.js';
import { cleanName, MAX_HUMANS } from './match.js';
import { MAPS } from './maps.js';
import { GRENADE } from './arsenal.js';
import { MODES } from './modes.js';
import { SALAR } from './salar.js';
import { W_TURRET, W_WRECK, CAR_HP } from './vehicles.js';
import { cause as why, cleanEvents } from './events.js';
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const id = v => int(v, 1, 1e9), T = v => num(v, 0, 1e8), left = v => num(v, -5, 600), gun = v => int(v, 0, WEAPONS.length - 1), unit = v => vec(v, 1.01) && Math.abs(Math.hypot(...v) - 1) < 0.02, list = (a, n, ok) => Array.isArray(a) && a.length <= n && a.every(ok);
const at = (x, y, z) => num(x, -58, 58) && num(y, -2, 60) && num(z, -58, 58), vec = (v, m) => Array.isArray(v) && v.length === 3 && v.every(n => num(n, -m, m));
const person = p => p && typeof p === 'object' && id(p.id) && int(p.c, 0, 31) && int(p.k, 0, 9999) && int(p.d, 0, 9999) && int(p.tm, -1, 1);
const cause = v => gun(v) || v === GRENADE || int(v, W_TURRET, W_WRECK), bitn = v => v === 0 || v === 1, pts = s => Array.isArray(s) && s.length === 2 && s.every(v => int(v, 0, 9999));
// Estado del modo en cada foto: zonas, vehículos y carga
const zone = z => Array.isArray(z) && z.length === 2 && int(z[0], -1, 1) && num(z[1], -1, 1), car = c => Array.isArray(c) && c.length === 13 && int(c[0], 0, 7) && at(c[1], c[2], c[3]) && num(c[4], -10, 10) && num(c[5], -1.6, 1.6) && num(c[6], -1, 1) && num(c[7], 0, CAR_HP) && bitn(c[8]) && int(c[9], 0, 1e6) && int(c[10], 0, 1e9) && int(c[11], 0, 1e9) && bitn(c[12]);
const extra = m => pts(m.sc) && (m.z === undefined || (list(m.z, 3, zone) && m.z.length === 3)) && (m.v === undefined) === (m.g === undefined) && (m.v === undefined || (list(m.v, 8, car) && m.v.every((c, i) => c[0] === i) && Array.isArray(m.g) && m.g.length === 5 && at(m.g[0], m.g[1], m.g[2]) && int(m.g[3], -1, m.v.length - 1) && bitn(m.g[4])));
const roster = r => (list(r, MAX_HUMANS, person) && new Set(r.map(p => p.id)).size === r.length ? r.map(p => ({ id: p.id, name: cleanName(p.name), bot: !!p.bot, c: p.c, k: p.k, d: p.d, tm: p.tm })) : null);
const snap = s => Array.isArray(s) && s.length === 10 && id(s[0]) && at(s[1], s[2], s[3]) && num(s[4], -1e4, 1e4) && num(s[5], -1.7, 1.7) && gun(s[6]) && int(s[7], 0, 7) && num(s[8], 0, 100) && int(s[9], 0, 1e6);

// Devuelve una copia limpia, o null si el mensaje no sirve. nItems: cuántos objetos tiene el mapa.
export function cleanHost(m, nItems) {
  if (!m || typeof m !== 'object') return null; const t = m.t, bits = a => Array.isArray(a) && a.length === nItems && a.every(v => v === 0 || v === 1);
  if (t === 'w') return T(m.at) && left(m.left) && list(m.p, MAX_HUMANS, snap) && extra(m) ? { t, at: m.at, left: m.left, p: m.p, sc: m.sc, z: m.z, v: m.v, g: m.g } : null;
  if (t === 'hi' || t === 'phase') {
    const r = roster(m.roster); if (!r || !['play', 'end'].includes(m.phase) || !left(m.left) || !(int(m.map, 0, MAPS.length - 1) || m.map === SALAR) || !int(m.md, 0, MODES.length - 1) || !pts(m.sc) || (m.map === SALAR) !== (MODES[m.md].map === SALAR)) return null;
    const o = { t, map: m.map, md: m.md, sc: [...m.sc], phase: m.phase, left: m.left, roster: r, who: id(m.who) ? m.who : 0 };
    if (bits(m.items)) o.items = [...m.items]; else if (t === 'hi') return null;
    if (t === 'hi') { if (!r.some(p => p.id === m.id)) return null; o.id = m.id; }
    return o;
  }
  if (t === 'roster') { const r = roster(m.roster); return r && { t, roster: r }; }
  if (t === 'spawn') return id(m.id) && at(m.x, m.y, m.z) && num(m.yaw, -1e4, 1e4) && int(m.life, 0, 1e6) ? { t, id: m.id, x: m.x, y: m.y, z: m.z, yaw: m.yaw, life: m.life } : null;
  if (t === 'fix') return Array.isArray(m.s) && m.s.length === 3 && at(...m.s) && int(m.life, 0, 1e6) ? { t, s: [...m.s], life: m.life } : null;
  if (t === 'f') return id(m.id) && (gun(m.w) || m.w === W_TURRET) && list(m.e, WEAPONS[m.w]?.pellets ?? 1, v => (WEAPONS[m.w]?.bolt ? unit(v) : vec(v, 500))) && m.e.length ? { t, id: m.id, w: m.w, e: m.e } : null;
  if (t === 'x') return id(m.id) && vec(m.p, 500) ? { t, id: m.id, p: m.p } : null;
  if (t === 'g') return id(m.id) && vec(m.o, 60) && at(...m.o) && unit(m.d) ? { t, id: m.id, o: [...m.o], d: [...m.d] } : null;
  if (t === 'gx') return id(m.id) && vec(m.p, 100) ? { t, id: m.id, p: [...m.p] } : null;
  if (t === 'dmg') return id(m.v) && id(m.by) && cause(m.w) && num(m.d, 0, 1000) ? { t, v: m.v, by: m.by, w: m.w, d: m.d, head: !!m.head, k: vec(m.k, 30) ? m.k : null, c: why(m.c) } : null;
  if (t === 'kill') return id(m.v) && id(m.by) && cause(m.w) && int(m.streak, 0, 9999) ? { t, v: m.v, by: m.by, w: m.w, head: !!m.head, streak: m.streak, c: why(m.c) } : null;
  if (t === 'item') return int(m.i, 0, nItems - 1) && (m.on === 0 || m.on === 1) ? { t, i: m.i, on: m.on, id: id(m.id) ? m.id : 0 } : null;
  if (t === 'vfix') return Array.isArray(m.s) && m.s.length === 4 && at(m.s[0], m.s[1], m.s[2]) && num(m.s[3], -10, 10) && int(m.life, 0, 1e6) ? { t, s: [...m.s], life: m.life } : null;
  if (t === 'cd') return int(m.i, 0, 7) && id(m.by) && num(m.d, 0, 1000) ? { t, i: m.i, by: m.by, d: m.d } : null;
  if (t === 'cx') return int(m.i, 0, 7) && id(m.by) && Array.isArray(m.p) && m.p.length === 3 && at(...m.p) ? { t, i: m.i, by: m.by, p: [...m.p] } : null;
  if (t === 'say') return ['zona', 'carga', 'entrega', 'nueva'].includes(m.k) && int(m.tm, -1, 1) && int(m.i, 0, 7) ? { t, k: m.k, tm: m.tm, i: m.i } : null;
  if (t === 'ready') return int(m.n, 0, MAX_HUMANS) && int(m.of, 0, MAX_HUMANS) ? { t, n: m.n, of: m.of } : null;
  if (t === 'ev') return cleanEvents(m);
  if (t === 'pong') return num(m.at, 0, 1e13) ? { t, at: m.at } : null;
  return t === 'full' ? { t } : null;
}
