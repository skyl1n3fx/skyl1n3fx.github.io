// Lo que manda un anfitrión también viene de otro navegador: aquí se revisa y se copia campo a campo antes de usarlo.
import { ITEMS, CHARS, SIZE, cleanName } from './race.js';
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const id = v => int(v, 1, 1e9), T = v => num(v, -1e8, 1e8), XZ = v => num(v, -400, 400), list = (a, n, ok) => Array.isArray(a) && a.length <= n && a.every(ok);
const body = b => Array.isArray(b) && b.length === 7 && b.every(v => num(v, -1e6, 1e6)) && XZ(b[0]) && XZ(b[1]) && XZ(b[2]);
const roster = r => (list(r, SIZE, o => o && id(o.id) && int(o.c, 0, CHARS - 1) && T(o.fin ?? 0)) && r.length ? r.map(o => ({ id: o.id, name: cleanName(o.name), bot: o.bot ? 1 : 0, c: o.c, slot: int(o.slot, 0, SIZE) ? o.slot : 0, fin: o.fin ?? 0 })) : null);
const soap = o => o && id(o.id) && XZ(o.x) && XZ(o.z) && T(o.s) && T(o.by) ? { id: o.id, x: o.x, z: o.z, s: o.s, by: o.by } : null;

// Devuelve una copia limpia o null si el mensaje no sirve. nBoxes: cuántas cajas tiene la pista.
export function cleanHost(m, nBoxes) {
  if (!m || typeof m !== 'object') return null; const t = m.t;
  if (t === 'hi' || t === 'phase') {
    const r = roster(m.r); if (!r || !['lobby', 'grid', 'race', 'end'].includes(m.phase) || !T(m.left) || !T(m.at) || !int(m.no, 0, 1e9)) return null;
    if (!list(m.soaps, 24, soap) || !list(m.bigs, 16, w => w && T(w.s0) && T(w.t0)) || !list(m.res, SIZE, x => x && id(x.id) && (x.time === null || T(x.time))) || !list(m.box, nBoxes, v => v === 0 || v === 1) || m.box.length !== nBoxes) return null;
    const o = { t, no: m.no, phase: m.phase, left: m.left, at: m.at, r, box: [...m.box], soaps: m.soaps.map(soap), bigs: m.bigs.map(w => ({ s0: w.s0, t0: w.t0 })), res: m.res.map(x => ({ id: x.id, time: x.time })) }; if (T(m.t0)) o.t0 = m.t0;
    if (t === 'hi') { if (!id(m.id) || !int(m.laps, 1, 9) || !body(m.b) || !r.some(p => p.id === m.id)) return null; Object.assign(o, { id: m.id, laps: m.laps, b: [...m.b] }); }
    return o;
  }
  if (t === 'roster') { const r = roster(m.r); return r && { t, r }; }
  if (t === 'w') return T(m.at) && T(m.left) && list(m.p, SIZE, a => Array.isArray(a) && a.length === 11 && id(a[0]) && body(a.slice(1, 8)) && int(a[8], 0, 1023) && T(a[9]) && T(a[10])) && list(m.d ?? [], 32, a => Array.isArray(a) && a.length === 5 && id(a[0]) && XZ(a[1]) && XZ(a[2]) && T(a[3]) && T(a[4])) ? { t, at: m.at, left: m.left, p: m.p, d: m.d ?? [] } : null;
  if (t === 'fix') return T(m.no) && body(m.b) ? m : null;
  if (t === 'box') return int(m.i, 0, nBoxes - 1) && (m.on === 1 || (m.on === 0 && id(m.id) && (m.it === null || ITEMS.includes(m.it)))) ? m : null;
  if (t === 'soap') { const o = soap(m.o); return o && { t, o }; }
  if (t === 'used') return id(m.id) && ITEMS.includes(m.it) ? m : null;
  if (t === 'big') return T(m.s0) && T(m.t0) && id(m.by) ? m : null;
  if (t === 'plug') return id(m.a) && id(m.b) ? m : null;
  if (t === 'hit') return id(m.id) && id(m.by) && ['pato', 'jabon', 'ola'].includes(m.k) ? m : null;
  if (t === 'quack') return XZ(m.x) && XZ(m.z) && T(m.s) ? m : null;
  if (t === 'lap') return id(m.id) && int(m.lap, 1, 9) ? m : null;
  if (t === 'fin') return id(m.id) && int(m.pos, 1, SIZE) && T(m.time) ? m : null;
  if (t === 'del' || t === 'pop' || t === 'horn') return id(m.id) ? m : null;
  return t === 'nada' || t === 'full' ? { t } : null;
}

// La carrera a medias que un invitado se lleva al relevo. G es su estado, ya validado al llegar; pos(p) da [x, y, z, rumbo, vx, vy, vz].
export function keepRace(G, t, pos) {
  if (G.phase !== 'race' || G.ps.size !== SIZE || !T(t) || !T(G.t0)) return null;
  const ps = [...G.ps.values()].map(p => ({ id: p.id, name: p.name, c: p.c, bot: p.bot, slot: p.slot, prog: p.prog, fin: p.fin || 0, b: pos(p), item: p.id === G.me && ITEMS.includes(G.item) ? G.item : null }));
  return ps.every(p => body(p.b) && T(p.prog)) && ps.some(p => p.id === G.me) ? { phase: 'race', me: G.me, no: G.no, t, t0: G.t0, ps } : null;
}
