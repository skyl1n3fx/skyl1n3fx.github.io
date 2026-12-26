// Lo que manda un anfitrión también viene de otro navegador: aquí se revisa y se copia campo a campo antes de usarlo.
import { WEAPONS } from './weapons.js';
import { cleanName, MAX_HUMANS } from './match.js';
import { MAPS } from './maps.js';
import { GRENADE } from './arsenal.js';
import { cause as why, cleanEvents } from './events.js';
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const id = v => int(v, 1, 1e9), T = v => num(v, 0, 1e8), left = v => num(v, -5, 600), gun = v => int(v, 0, WEAPONS.length - 1), cause = v => gun(v) || v === GRENADE, unit = v => vec(v, 1.01) && Math.abs(Math.hypot(...v) - 1) < 0.02, list = (a, n, ok) => Array.isArray(a) && a.length <= n && a.every(ok);
const at = (x, y, z) => num(x, -34, 34) && num(y, -2, 60) && num(z, -34, 34), vec = (v, m) => Array.isArray(v) && v.length === 3 && v.every(n => num(n, -m, m));
const person = p => p && typeof p === 'object' && id(p.id) && int(p.c, 0, 31) && int(p.k, 0, 9999) && int(p.d, 0, 9999);
const roster = r => (list(r, MAX_HUMANS, person) && new Set(r.map(p => p.id)).size === r.length ? r.map(p => ({ id: p.id, name: cleanName(p.name), bot: !!p.bot, c: p.c, k: p.k, d: p.d })) : null);
const snap = s => Array.isArray(s) && s.length === 10 && id(s[0]) && at(s[1], s[2], s[3]) && num(s[4], -1e4, 1e4) && num(s[5], -1.7, 1.7) && gun(s[6]) && int(s[7], 0, 7) && num(s[8], 0, 100) && int(s[9], 0, 1e6);

// Devuelve una copia limpia, o null si el mensaje no sirve. nItems: cuántos objetos tiene el mapa.
export function cleanHost(m, nItems) {
  if (!m || typeof m !== 'object') return null; const t = m.t, bits = a => Array.isArray(a) && a.length === nItems && a.every(v => v === 0 || v === 1);
  if (t === 'w') return T(m.at) && left(m.left) && list(m.p, MAX_HUMANS, snap) ? { t, at: m.at, left: m.left, p: m.p } : null;
  if (t === 'hi' || t === 'phase') {
    const r = roster(m.roster); if (!r || !['play', 'end'].includes(m.phase) || !left(m.left) || !int(m.map, 0, MAPS.length - 1)) return null;
    const o = { t, map: m.map, phase: m.phase, left: m.left, roster: r, who: id(m.who) ? m.who : 0 };
    if (bits(m.items)) o.items = [...m.items]; else if (t === 'hi') return null;
    if (t === 'hi') { if (!r.some(p => p.id === m.id)) return null; o.id = m.id; }
    return o;
  }
  if (t === 'roster') { const r = roster(m.roster); return r && { t, roster: r }; }
  if (t === 'spawn') return id(m.id) && at(m.x, m.y, m.z) && num(m.yaw, -1e4, 1e4) && int(m.life, 0, 1e6) ? { t, id: m.id, x: m.x, y: m.y, z: m.z, yaw: m.yaw, life: m.life } : null;
  if (t === 'fix') return Array.isArray(m.s) && m.s.length === 3 && at(...m.s) && int(m.life, 0, 1e6) ? { t, s: [...m.s], life: m.life } : null;
  if (t === 'f') return id(m.id) && gun(m.w) && list(m.e, WEAPONS[m.w].pellets, v => (WEAPONS[m.w].bolt ? unit(v) : vec(v, 500))) && m.e.length ? { t, id: m.id, w: m.w, e: m.e } : null;
  if (t === 'x') return id(m.id) && vec(m.p, 500) ? { t, id: m.id, p: m.p } : null;
  if (t === 'g') return id(m.id) && vec(m.o, 60) && at(...m.o) && unit(m.d) ? { t, id: m.id, o: [...m.o], d: [...m.d] } : null;
  if (t === 'gx') return id(m.id) && vec(m.p, 100) ? { t, id: m.id, p: [...m.p] } : null;
  if (t === 'dmg') return id(m.v) && id(m.by) && cause(m.w) && num(m.d, 0, 250) ? { t, v: m.v, by: m.by, w: m.w, d: m.d, head: !!m.head, k: vec(m.k, 30) ? m.k : null, c: why(m.c) } : null;
  if (t === 'kill') return id(m.v) && id(m.by) && cause(m.w) && int(m.streak, 0, 9999) ? { t, v: m.v, by: m.by, w: m.w, head: !!m.head, streak: m.streak, c: why(m.c) } : null;
  if (t === 'item') return int(m.i, 0, nItems - 1) && (m.on === 0 || m.on === 1) ? { t, i: m.i, on: m.on, id: id(m.id) ? m.id : 0 } : null;
  if (t === 'ready') return int(m.n, 0, MAX_HUMANS) && int(m.of, 0, MAX_HUMANS) ? { t, n: m.n, of: m.of } : null;
  if (t === 'ev') return cleanEvents(m);
  if (t === 'pong') return num(m.at, 0, 1e13) ? { t, at: m.at } : null;
  return t === 'full' ? { t } : null;
}
