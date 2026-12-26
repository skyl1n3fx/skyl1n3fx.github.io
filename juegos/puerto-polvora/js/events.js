// Eventos de mapa: reglas puras, sin dibujo. El anfitrión los decide con Director; los invitados solo reciben
// qué evento es, su semilla y a qué hora empezó, y de ahí calculan lo mismo (zonas, sólidos, agua, gravedad).
import { MAPS, C } from './maps.js';
import { NADES } from './arsenal.js';

// ---------- Qué tiene cada mapa ----------
// Un mapa nuevo puede traer esto mismo en su ficha de MAPS, con la clave `events`. Todo es opcional:
//   own: { tipo: datos }     eventos propios; los datos de cada tipo están explicados en KINDS
//   levers: [{ k, at: [x, y, z], say, n }]   palancas; k es uno de los propios o de los generales, n fija la variante
//   fog: 'camanchaca' | 'arena' | 'ventisca' | 'polvo'   con qué se tapa la vista
//   no: ['temblor']          generales que ahí no tienen sentido
// Sin ficha, el mapa usa los generales.
const DECL = {
  0: { own: { grua: { spots: [[0, 20.5], [-9, -8.6], [14.6, 8.4], [-13, 11.6], [3, 27.4], [17, -9.8]], up: 17 } }, levers: [{ k: 'grua', at: [11, 0, 28.8], say: 'Soltar un contenedor' }] },
  1: { own: { marea: { top: 0.85 }, faro: { lamp: [40, 23.6, -44], mid: [0, 2], reach: [27, 22] } }, levers: [{ k: 'faro', at: [6.3, 6, 2.6], say: 'Encender el faro' }] },
  2: { own: { tren: { z: 19.8, len: 26, wide: 2.4, high: 3.2 } }, fog: 'arena', levers: [{ k: 'tren', at: [2, 0, 22.4], say: 'Dar paso al tren' }] },
  3: { own: { hielo: { spots: [[1, 17.6, 3.2], [-9.5, 13, 3], [9.3, 13.6, 3], [-3.4, 22.6, 2.6], [-6, 8.3, 2.5], [6.8, 8.8, 2.4], [4, 23, 2.6]], n: 5 } }, fog: 'ventisca', levers: [{ k: 'hielo', at: [0.8, 0, 12.2], say: 'Volar el hielo' }] },
  4: { own: { andanada: { sides: [
    { from: [[-18, 2.2, 4.6], [-13, 2.2, 4.6], [-8, 2.2, 4.6], [7, 2.2, 4.6], [12, 2.2, 4.6], [17, 2.2, 4.6]], spots: [[0, 2.5, -3.2], [-3.6, 2.5, -7], [3.6, 2.5, -12.5], [-3.4, 2.5, -17], [0, 2.5, -17], [-3.9, 2.5, -21.5], [-19, 1, -16], [19, 1, -16], [-26, 1, -9], [26, 1, -9], [-22.5, 1, -19.5], [22.5, 1, -19.5]] },
    { from: [[-0.9, 3.6, -2.4], [0.9, 3.6, -2.4]], spots: [[-9, 4, 6.5], [9, 4, 6.5], [0, 4, 13.5], [-8, 4, 13.5], [8, 4, 13.5], [2.4, 4, 9], [-17, 5.5, 10], [18.3, 5.5, 11], [-26, 1, 3], [26, 1, 3], [-2.4, 4, 6.6]] }] } },
    no: ['temblor'], levers: [{ k: 'andanada', at: [15.2, 5.5, 10], say: 'Disparar contra el Huáscar', n: 0 }, { k: 'andanada', at: [0, 2.5, -17.2], say: 'Disparar contra la Esmeralda', n: 1 }] },
};
DECL[7] = { fog: 'polvo', no: ['lluvia'] }; // La Mina está bajo techo: nada cae del cielo
export const declOf = id => MAPS[id]?.events || DECL[id] || {};
export const leversOf = id => (declOf(id).levers || []).filter(l => dataOf(l.k, id));
export const dataOf = (k, id) => { const K = KINDS[k]; return !K ? null : K.own ? declOf(id).own?.[k] || null : {}; };
export const poolOf = id => { const d = declOf(id), no = d.no || []; return [...Object.keys(d.own || {}).filter(k => KINDS[k]), ...['temblor', 'gravedad', 'apagon', 'lluvia'].filter(k => !no.includes(k)), ...(no.includes('niebla') ? [] : [d.fog || 'camanchaca'])]; };

// ---------- Ayudas ----------
export const dice = n => { let s = (n + 1) * 0x9e3779b1 | 0; return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const soft = (e, a, b) => { const k = Math.max(0, Math.min(1, (e - a) / (b - a))); return k * k * (3 - 2 * k); };
const memo = (w, key, fn) => { const m = (w.memo ||= new Map()); if (!m.has(key)) { if (m.size > 40) m.clear(); m.set(key, fn()); } return m.get(key); };
const hits = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0 && a.z0 < b.z1 && a.z1 > b.z0;
const cube = (x, y, z, s) => ({ x0: x - s / 2, x1: x + s / 2, y0: y, y1: y + s, z0: z - s / 2, z1: z + s / 2 });
export const inZone = (q, p, m = 0) => p.y > q.y0 - 0.4 && p.y < q.y1 && (q.r ? Math.hypot(p.x - q.x, p.z - q.z) < q.r + m : p.x > q.x0 - m && p.x < q.x1 + m && p.z > q.z0 - m && p.z < q.z1 + m);
const solidsOf = w => (w.base || w).solids; // lo que depende solo de la semilla se calcula siempre sobre el mapa intacto
const under = (S, x, y, z, r) => { let f = 0; for (const b of S) if (b.y1 <= y + 0.01 && b.y1 > f && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) f = b.y1; return f; };
const taken = (w, x, z) => (declOf(w.id).own?.grua?.spots || []).some(q => Math.abs(q[0] - x) < 4.2 && Math.abs(q[1] - z) < 2.6); // ahí puede haber un contenedor

// ---------- Tipos de evento ----------
// warn: segundos de aviso, en los que todavía no hace nada. busy: hasta cuándo ocupa el sitio de "evento en curso".
// dur: hasta cuándo cambia el mapa (Infinity: hasta el fin de la ronda). own: necesita datos del mapa.
// zones: dónde es peligroso estar, desde el aviso. world: qué cambia en el mapa. step: lo que solo hace el anfitrión.
const haze = (name, say, color, far) => ({ name, say, warn: 4, busy: 30, dur: 30, fog: { color, far }, sight: e => (e > 3 && e < 28 ? far + 1 : 60), thick: e => soft(e, 1.5, 6) * (1 - soft(e, 26, 30)) });
export const KINDS = {
  camanchaca: haze('Camanchaca', 'Se cierra la niebla', 0xaebbbf, 15),
  arena: haze('Tormenta de arena', 'Casi no se ve', 0xc58d4e, 13),
  ventisca: haze('Ventisca', 'Casi no se ve', 0xd5e4ee, 13),
  polvo: haze('Polvareda', 'Se vino el polvo del tajo', 0x8f7757, 15),

  // Sacude la puntería y bota las cajas que estaban apiladas: quedan en el suelo hasta el fin de la ronda
  temblor: { name: 'Temblor', say: 'Caen las cajas sueltas', warn: 3, busy: 12, dur: Infinity, fall: 5.5,
    sway: e => soft(e, 2.4, 3.6) * (1 - soft(e, 9.5, 11.5)) * (0.65 + 0.35 * Math.sin(e * 2.1)),
    zones: (d, ev, e, w) => (e < 5.6 ? falls(w, ev.n).map(f => ({ x: f.x, z: f.z, r: f.s * 0.75, y0: f.y, y1: f.y + 2 })) : []),
    world: (d, ev, e, w) => { const l = e >= 5.5 ? falls(w, ev.n) : []; return l.length ? { sig: 'temblor' + ev.n, gone: l.map(f => f.old), add: l.map(f => f.box) } : null; },
    step(D, ev, a, b) { if (a < 5.5 && b >= 5.5) for (const f of falls(D.world, ev.n)) for (const p of D.under(f.box)) D.hurt(p, ev, 40, 'temblor'); } },

  gravedad: { name: 'Gravedad ligera', say: 'De un salto llegas al techo', warn: 3, busy: 26, dur: 26, world: (d, ev, e) => (e >= 3 ? { grav: 0.36 } : null) },

  apagon: { name: 'Apagón', say: 'Las linternas delatan', warn: 3, busy: 30, dur: 30, dark: e => (e < 3 ? (Math.sin(e * 23) > 0.55 ? 0.8 : 0) : 1 - soft(e, 28.5, 30)), sight: e => (e > 3 && e < 29 ? 24 : 60) },

  // Cuatro cajas en paracaídas: dan vida, munición y cohetes a quien llegue primero
  lluvia: { name: 'Suministros', say: 'Vida y munición: corre a las bengalas', warn: 4, busy: 12, dur: 48, land: 11,
    step(D, ev, a, b) {
      if (b < 11) return; const l = supplies(D.world, ev.n);
      l.forEach((s, i) => { if (!(ev.g >> i & 1)) for (const p of D.m.players.values()) if (p.alive && !(ev.g >> i & 1) && Math.hypot(p.x - s.x, p.z - s.z) < 1.4 && Math.abs(p.y - s.y) < 1.5) { ev.g |= 1 << i; p.hp = Math.min(100, p.hp + 60); if (D.m.mode.nades) p.nades = NADES; p.mags = {}; if (p.ai) p.ai.ammo = 30; D.tell(null, p.id); } });
    } },

  // spots: [x, z] del centro, el contenedor mide 6 x 2,5 a lo largo de X. up: altura de la que cuelga
  grua: { own: true, name: 'Carga suelta', say: 'Sal de la marca amarilla', warn: 5, busy: 8, dur: 48, lift: 45,
    zones: (d, ev, e) => { if (e > 5.1) return []; const b = crate(d, ev.n); return [{ x0: b.x0 - 0.5, x1: b.x1 + 0.5, z0: b.z0 - 0.5, z1: b.z1 + 0.5, y0: 0, y1: 3 }]; },
    world: (d, ev, e, w) => (e >= 5 && e < 45 ? { sig: 'grua' + ev.n, add: [memo(w, 'grua' + ev.n, () => crate(d, ev.n))] } : null),
    aim: (d, m, p) => { let best = 0, bs = -1; d.spots.forEach(([x, z], i) => { let s = m.rnd() * 0.5; for (const q of m.players.values()) if (q.alive && q !== p && Math.hypot(q.x - x, q.z - z) < 9) s++; if (s > bs) { bs = s; best = i; } }); return best; },
    step(D, ev, a, b, d) { if (a < 5 && b >= 5) for (const p of D.under(crate(d, ev.n))) { p.inv = 0; D.hurt(p, ev, 250, 'grua'); } } },

  // top: altura final del agua sobre el suelo
  marea: { own: true, name: 'Sube la marea', say: 'Arriba se corre, abajo se vadea', warn: 7, busy: 36, dur: 36, level: (d, e) => -0.3 + (d.top + 0.3) * soft(e, 2, 9) * (1 - soft(e, 31, 36)), world: (d, ev, e) => (e > 5.5 && e < 33.5 ? { water: true } : null) },

  // lamp: dónde está la lámpara; mid y reach: centro y alcance del barrido por el suelo
  faro: { own: true, name: 'El faro busca', say: 'A quien alumbra, lo ven todos', warn: 2.5, busy: 22, dur: 22,
    spot: (d, ev, e) => { const f = ev.n % 628 / 100, t = Math.max(0, e - 2.5); return { x: d.mid[0] + d.reach[0] * Math.sin(t * 0.43 + f), y: 0.5, z: d.mid[1] + d.reach[1] * Math.sin(t * 0.31 + f * 1.7) }; },
    step(D, ev, a, b, d) { if (b < 2.5 || Math.floor(a * 2) === Math.floor(b * 2)) return; for (const p of D.m.players.values()) if (p.alive && lit(D.world, d, ev, b, p)) for (const q of D.m.players.values()) if (q.ai && q !== p && q.alive && !q.ai.target && Math.hypot(q.x - p.x, q.z - p.z) < 30) { q.ai.last = { x: p.x, y: p.y, z: p.z }; q.ai.repath = Math.min(q.ai.repath, 0.2); } } },

  // z: por dónde pasa, a lo largo de X. len, wide, high: tamaño
  tren: { own: true, name: 'Viene el tren', say: 'Sal de la vía', warn: 5, busy: 10, dur: 10, speed: 24,
    zones: (d, ev, e) => (e < 8.9 ? [{ x0: -33, x1: 33, z0: d.z - d.wide / 2 - 0.5, z1: d.z + d.wide / 2 + 0.5, y0: 0, y1: 3 }] : []),
    world: (d, ev, e, w) => { if (e < 5 || e > 9.6) return null; const b = memo(w, 'tren', () => ({ y0: 0, y1: d.high, z0: d.z - d.wide / 2, z1: d.z + d.wide / 2, kind: 'metal', color: 0x2c2f33, moving: true })); Object.assign(b, wagon(d, ev, e)); return { sig: 'tren', add: [b] }; },
    step(D, ev, a, b, d) { if (b < 5 || b > 9.6) return; const s = wagon(d, ev, b), dir = ev.n % 2 ? -1 : 1; for (const p of D.under({ ...s, y0: 0, y1: d.high - 0.15, z0: d.z - d.wide / 2, z1: d.z + d.wide / 2 })) { p.inv = 0; D.hurt(p, ev, 250, 'tren', [dir * 16, 7, 0]); } } },

  // spots: [x, z, radio] a nivel del suelo; n: cuántos se abren cada vez
  hielo: { own: true, name: 'Se quiebra el hielo', say: 'Sal de las grietas', warn: 4.5, busy: 28, dur: 28,
    zones: (d, ev, e, w) => (e < 26 ? holes(d, ev, w).map(([x, z, r]) => ({ x, z, r, y0: 0, y1: 0.3 })) : []),
    world: (d, ev, e, w) => (e >= 4.5 && e < 26 ? { soft: holes(d, ev, w) } : null),
    step(D, ev, a, b, d) { if (b < 4.5 || b >= 26 || Math.floor(a * 2) === Math.floor(b * 2)) return; const l = holes(d, ev, D.world); for (const p of D.m.players.values()) if (p.alive && p.y < 0.3 && l.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r)) D.hurt(p, ev, 10, 'hielo'); } },

  // sides: por cada bando, de dónde sale el fuego y dónde puede caer ([x, y, z] del suelo que se pisa)
  andanada: { own: true, name: 'Andanada', say: 'Sal de los círculos', warn: 3.5, busy: 8, dur: 8,
    aim: (d, m, p, l) => Math.floor(m.rnd() * 1e5) * d.sides.length + (l.n || 0),
    zones: (d, ev, e, w) => volley(d, ev, w).filter(s => e < s.t + 0.1).map(s => ({ x: s.x, z: s.z, r: 3.6, y0: s.y - 0.5, y1: s.y + 2.5 })),
    step(D, ev, a, b, d) { for (const s of volley(d, ev, D.world)) if (a < s.t && b >= s.t) D.m.burst({ x: s.x, y: s.y + 0.5, z: s.z }, D.owner(ev), 1, 3, 'andanada'); } },
};

const crate = (d, n) => { const [x, z] = d.spots[n % d.spots.length]; return { x0: x - 3, x1: x + 3, y0: 0, y1: 2.6, z0: z - 1.25, z1: z + 1.25, kind: 'metal', color: [C.rojo, C.teal, C.mostaza, C.azul][n % 4], cont: true }; };
export const wagon = (d, ev, e) => { const f = -34 + (e - 5) * KINDS.tren.speed; return ev.n % 2 ? { x0: -f, x1: -f + d.len } : { x0: f - d.len, x1: f }; };
export const holes = (d, ev, w) => memo(w, 'hielo' + ev.n, () => shuffle(d.spots, dice(ev.n)).slice(0, d.n || 5));
export const volley = (d, ev, w) => memo(w, 'and' + ev.n, () => { const r = dice(ev.n), s = d.sides[ev.n % d.sides.length]; return shuffle(s.spots, r).slice(0, 7).map(([x, y, z], i) => ({ x, y, z, t: 3.5 + i * 0.45, from: s.from[Math.floor(r() * s.from.length)] })); });
// ¿Lo alumbra el faro?
export function lit(w, d, ev, e, p) {
  const [lx, ly, lz] = d.lamp, s = KINDS.faro.spot(d, ev, e), c = { x: p.x, y: p.y + 1.2, z: p.z }, dx = s.x - lx, dy = s.y - ly, dz = s.z - lz, L = Math.hypot(dx, dy, dz), k = ((c.x - lx) * dx + (c.y - ly) * dy + (c.z - lz) * dz) / L;
  if (k < 1 || Math.hypot(lx + dx / L * k - c.x, ly + dy / L * k - c.y, lz + dz / L * k - c.z) > k * 0.075) return false;
  const q = 1 - 1 / k; return w.clear(c, { x: lx + (c.x - lx) * (1 - q), y: ly + (c.y - ly) * (1 - q), z: lz + (c.z - lz) * (1 - q) });
}
// Sitios a cielo abierto y separados entre sí para las cajas en paracaídas
export const supplies = (w, n) => memo(w, 'lluvia' + n, () => {
  const r = dice(n), out = [], S = solidsOf(w);
  for (let i = 0; i < 600 && out.length < 4; i++) { const q = w.goals[Math.floor(r() * w.goals.length)], gap = i < 300 ? 16 : 9; if (q.y > 7 || taken(w, q.x, q.z) || out.some(o => Math.hypot(o.x - q.x, o.z - q.z) < gap) || S.some(b => q.x + 0.9 > b.x0 && q.x - 0.9 < b.x1 && q.z + 0.9 > b.z0 && q.z - 0.9 < b.z1 && b.y1 > q.y + 0.1)) continue; out.push({ x: q.x, y: q.y, z: q.z }); }
  return out;
});
// Cajas en alto (sobre otras o cerca de un borde) que caen con el temblor, y dónde quedan
export const falls = (w, n) => memo(w, 'temblor' + n, () => {
  const S = solidsOf(w), r = dice(n), out = [], loose = S.filter(b => b.kind === 'wood' && b.color === C.madera && b.x1 - b.x0 < 1.6 && Math.abs(b.x1 - b.x0 - (b.y1 - b.y0)) < 0.01 && b.y0 > 0.5 && !S.some(o => o !== b && Math.abs(o.y0 - b.y1) < 0.02 && b.x0 < o.x1 && b.x1 > o.x0 && b.z0 < o.z1 && b.z1 > o.z0));
  for (const old of shuffle(loose, r).slice(0, 6)) {
    const s = old.x1 - old.x0, x0 = (old.x0 + old.x1) / 2, z0 = (old.z0 + old.z1) / 2, a0 = r() * 6.283;
    for (let i = 0; i < 24; i++) {
      const a = a0 + i * 2.4, R = 1.7 + i * 0.09, x = x0 + Math.cos(a) * R, z = z0 + Math.sin(a) * R, y = under(S, x, old.y0 + 0.1, z, 0.1), box = cube(x, y + 0.01, z, s);
      if (y > old.y0 - 0.8 || Math.abs(x) > 31 || z < -31 || z > 29.5 || [[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([i, j]) => Math.abs(under(S, x + i * s / 2, old.y0 + 0.1, z + j * s / 2, 0.02) - y) > 0.02)) continue;
      if (taken(w, x, z) || S.some(o => o !== old && hits(box, o)) || out.some(o => hits(box, o.box)) || [...w.spawns, ...w.pickups].some(q => Math.hypot(q.x - x, q.z - z) < 1.8 && Math.abs(q.y - y) < 2)) continue;
      // Que no tape un paso: alrededor tiene que quedar sitio para rodearla
      const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => !S.some(o => o !== old && hits({ x0: x + i * (s / 2 + 0.55) - 0.42, x1: x + i * (s / 2 + 0.55) + 0.42, z0: z + j * (s / 2 + 0.55) - 0.42, z1: z + j * (s / 2 + 0.55) + 0.42, y0: y + 0.05, y1: y + 1.8 }, o))).length; if (sides < 3) continue;
      out.push({ old, s, x, y, z, from: [x0, old.y0, z0], box: { ...old, ...cube(x, y, z, s) } }); break;
    }
  }
  return out;
});

// ---------- El mapa con sus eventos puestos ----------
// Deja el mundo como corresponde a esa hora. Se puede llamar las veces que haga falta; devuelve true si cambió algún sólido.
export function tune(w, list, t) {
  if (!w.base) { if (!list.length) return false; w.base = { solids: w.solids, water: w.water }; }
  let sig = ''; const add = [], gone = [], now = { water: w.base.water, grav: 1, soft: null };
  for (const ev of list) { const d = dataOf(ev.k, w.id), o = d && KINDS[ev.k].world?.(d, ev, t - ev.at, w); if (!o) continue; if (o.sig) sig += o.sig + ';'; if (o.add) add.push(...o.add); if (o.gone) gone.push(...o.gone); if (o.water) now.water = true; if (o.grav) now.grav = o.grav; if (o.soft) now.soft = o.soft; }
  Object.assign(w, now); if (sig === (w.sig || '')) return false;
  w.sig = sig; w.solids = sig ? w.base.solids.filter(b => !gone.includes(b)).concat(add) : w.base.solids; w.shift = [...add, ...gone]; return true;
}

// ---------- Anfitrión ----------
const COOL = 50; // segundos entre usos de una palanca
export class Director {
  // opt: false (sin eventos), true, o { every: segundos entre eventos, only: [tipos] } para probar
  constructor(match, opt = false) { this.m = match; this.on = !!opt; this.opt = opt || {}; this.past = []; this.list = []; this.ready = []; this.reset(true); }

  reset(quiet) { // ronda nueva, fin de ronda u otro mapa
    if (this.world) this.clean(); this.world = this.m.world; this.clean();
    this.list = []; this.count = 0; this.levers = leversOf(this.world.id); this.ready = this.levers.map(() => this.m.t + (this.opt.every ? 2 : 15)); this.next = this.m.t + (this.opt.every || (this.on ? 35 + this.m.rnd() * 25 : 0)); this.bait = this.m.t + 20 + (this.on ? this.m.rnd() * 20 : 0); if (!quiet) this.tell();
  }
  clean() { tune(this.world, [], 0); this.world.toll = null; this.seen = ''; this.shut = null; this.hot = []; }
  set(on) { if (on === this.on) return; this.on = on; this.reset(); }
  state(p = 0) { return { t: 'ev', on: this.on ? 1 : 0, r: this.ready.map(v => Math.round(v * 100) / 100), l: this.list.map(e => [e.k, e.n, e.at, e.by, e.g]), p }; }
  tell(to = null, p = 0) { this.m.send(to, this.state(p)); }
  bars(k) { const no = this.m.mode.noev; return no === true || !!no?.includes(k); } // eventos que el modo de juego no admite
  busy() { return this.list.some(e => this.m.t - e.at < KINDS[e.k].busy); }

  start(k, n = Math.floor(this.m.rnd() * 1e6), by = 0) {
    if (!dataOf(k, this.world.id)) return false; this.list = this.list.filter(e => e.k !== k); // un segundo temblor no se suma al primero
    this.list.push({ k, n, at: Math.round(this.m.t * 1000) / 1000, by, g: 0 }); this.past = [k, ...this.past].slice(0, 3); this.mark(false); this.tell(); return true;
  }
  use(p, i) {
    const l = Number.isInteger(i) && this.levers[i], m = this.m; if (!this.on || !l || this.bars(l.k) || m.phase !== 'play' || !p.alive || m.t < this.ready[i] || this.busy() || this.list.some(e => e.k === l.k) || Math.hypot(p.x - l.at[0], p.z - l.at[2]) > 2.4 || Math.abs(p.y - l.at[1]) > 1.6) return false;
    const K = KINDS[l.k], d = dataOf(l.k, this.world.id); this.ready = this.ready.map(v => Math.max(v, m.t + 12)); this.ready[i] = m.t + COOL; p.inv = 0;
    this.start(l.k, K.aim ? K.aim(d, m, p, l) : l.n ?? undefined, p.id); this.next = Math.max(this.next, m.t + K.busy + 15);
    for (const q of m.players.values()) if (q.ai && q !== p && q.alive && !q.ai.target && m.rnd() < 0.5) { q.ai.last = { x: p.x, y: p.y, z: p.z }; q.ai.repath = 0; } // la palanca se oye en todo el mapa
    return true;
  }

  tick(dt) {
    if (!this.on || this.m.mode.noev === true) return; const m = this.m, t = m.t, w = this.world, n = this.list.length;
    this.list = this.list.filter(e => t - e.at < KINDS[e.k].dur); if (this.list.length !== n) this.tell();
    if (t >= this.next) {
      if (this.busy()) this.next = t + 4; else if (this.opt.every || (this.count < 2 && m.left > 30)) {
        const pool = (this.opt.only || poolOf(w.id)).filter(k => !this.bars(k)), fresh = pool.filter(k => !this.past.includes(k) && !this.list.some(e => e.k === k)), l = fresh.length ? fresh : pool, own = l.filter(k => KINDS[k].own), from = own.length && m.rnd() < 0.45 ? own : l;
        const k = from[Math.floor(m.rnd() * from.length)]; if (!k) { this.next = t + 30; return; } this.count++; this.start(k); this.next = t + (this.opt.every ? KINDS[k].busy + this.opt.every : 70 + m.rnd() * 35);
      }
    }
    if (t >= this.bait) this.lure();
    const dirty = tune(w, this.list, t);
    if (this.list.length || dirty || this.seen) this.mark(dirty);
    for (const ev of this.list) { const e = t - ev.at; KINDS[ev.k].step?.(this, ev, e - dt, e, dataOf(ev.k, w.id)); }
    if (dirty && w.sig) for (const p of m.players.values()) if (p.alive && w.overlap(p.x, p.y + 0.06, p.z, 0.25, 0.9)) this.eject(p);
  }

  owner(ev) { return ev.by ? this.m.players.get(ev.by) || null : null; }
  under(b) { return [...this.m.players.values()].filter(p => p.alive && p.x + 0.33 > b.x0 && p.x - 0.33 < b.x1 && p.z + 0.33 > b.z0 && p.z - 0.33 < b.z1 && p.y < b.y1 && p.y + 1.2 > b.y0); }
  hurt(v, ev, d, why, k) { this.m.damage(v, this.owner(ev) || v, d, 3, false, k, why); if (v.alive && d > 200) this.eject(v); }
  eject(p) { const n = this.world.nearest(p); if (!n) return; if (p.ai) { Object.assign(p, { x: n.x, y: n.y, z: n.z, vx: 0, vz: 0 }); p.ai.path = []; } else this.m.place(p.id, n.x, n.y, n.z); }

  // Lo que ven los bots en la rejilla: nodos tapados o en el aire (infinito), zonas peligrosas (caras) y agua (algo cara)
  zones() { const t = this.m.t, out = []; for (const ev of this.list) out.push(...(KINDS[ev.k].zones?.(dataOf(ev.k, this.world.id), ev, t - ev.at, this.world) || [])); return out; }
  mark(dirty) {
    const w = this.world, z = this.hot = this.zones(), wet = w.water && !w.base?.water, sig = z.length + ',' + (z[0]?.x ?? z[0]?.x0 ?? '') + wet + (w.sig || ''); if (!dirty && sig === this.seen) return;
    this.seen = z.length || wet || w.sig ? sig : ''; if (!this.seen) { w.toll = null; return; }
    if (dirty || !this.shut) { const l = w.sig ? w.shift.filter(b => !b.moving) : []; this.shut = new Set(); for (const b of l) for (const n of w.nodes) if (n.x > b.x0 - 1 && n.x < b.x1 + 1 && n.z > b.z0 - 1 && n.z < b.z1 + 1 && (w.overlap(n.x, n.y + 0.02, n.z, 0.42, 1.8) || Math.abs(w.floor(n.x, n.y + 0.05, n.z, 0.1) - n.y) > 0.05)) this.shut.add(n.i); }
    const T = w.toll = new Float32Array(w.nodes.length); for (const n of w.nodes) { let c = wet && n.y < 0.3 ? 1.6 : 0; for (const q of z) if (inZone(q, n, 0.3)) c = 45; T[n.i] = this.shut.has(n.i) ? Infinity : c; }
  }
  risk(s) { const w = this.world; return !this.seen ? 0 : (this.hot.some(q => inZone(q, s, 1)) ? 90 : 0) + (w.sig && w.overlap(s.x, s.y + 0.02, s.z, 0.42, 1.8) ? 300 : 0) + (w.water && !w.base.water && s.y < 0.3 ? 9 : 0); }
  get sight() { let s = 60; for (const e of this.list) s = Math.min(s, KINDS[e.k].sight?.(this.m.t - e.at) ?? 60); return s; }
  get sway() { let s = 0; for (const e of this.list) s += KINDS[e.k].sway?.(this.m.t - e.at) || 0; return s; }

  // Cada bot, antes de pensar: salir de lo marcado, no meterse, ir por suministros y a veces tirar de una palanca
  think(p, dt) {
    if (!this.on) return; const a = p.ai, m = this.m, w = this.world; a.evT = (a.evT || 0) - dt;
    if (this.hot?.length && this.hot.some(q => inZone(q, p, 0.35))) {
      a.scare ??= m.t + m.rnd() * (1.2 - a.skill) * 2.8; if (m.t < a.scare) return; // los menos diestros tardan en darse cuenta
      a.fixed = Math.max(a.fixed || 0, 0.25); a.repath = Math.max(a.repath, 0.3); if (a.evT <= 0 || !a.path.length) { a.evT = 0.5; const r = this.escape(p); if (r.length) a.path = r; } return;
    }
    a.scare = null; if (a.evT > 0) return; a.evT = 0.45 + m.rnd() * 0.2;
    if (w.toll && a.path.slice(0, 7).some(n => w.toll[n.i] > 40)) a.repath = 0;
    const l = this.levers[a.pull]; // encargo de tirar de una palanca
    if (l) {
      const q = { x: l.at[0], y: l.at[1], z: l.at[2] }, end = a.path.at(-1); if (m.t > a.till || this.busy() || m.t < this.ready[a.pull]) a.pull = -1; else if (Math.hypot(p.x - q.x, p.z - q.z) < 2 && Math.abs(p.y - q.y) < 1.2) { this.use(p, a.pull); a.pull = -1; } else if (!end || Math.hypot(end.x - q.x, end.z - q.z) > 1.5) { a.last = q; a.repath = 0; } return;
    }
    if (a.target) return;
    const s = this.list.find(e => e.k === 'lluvia'); if (s && m.t - s.at > 5 && a.want !== s.at) { a.want = s.at; const near = supplies(w, s.n).filter((q, i) => !(s.g >> i & 1) && Math.hypot(q.x - p.x, q.z - p.z) < 26)[0]; if (near && m.rnd() < 0.6) { a.last = near; a.repath = 0; } }
  }
  lure() { // cada tanto, el bot libre más cercano a una palanca va por ella
    const m = this.m, i = Math.floor(m.rnd() * this.levers.length), l = this.levers[i]; this.bait = m.t + 14 + m.rnd() * 22; if (!l || this.busy() || m.t < this.ready[i]) return;
    const b = [...m.players.values()].filter(p => p.ai && p.alive && !p.ai.target && p.hp >= 55).map(p => [Math.hypot(p.x - l.at[0], (p.y - l.at[1]) * 2, p.z - l.at[2]), p]).sort((a, b) => a[0] - b[0])[0]; if (b && b[0] < 34) Object.assign(b[1].ai, { pull: i, till: m.t + 14 });
  }
  escape(p) { // el camino más corto por la rejilla hasta un nodo sin peligro
    const w = this.world, s = w.nearest(p, true) || w.nearest(p); if (!s) return []; const prev = new Map([[s.i, -1]]), q = [s.i], ok = i => !(w.toll?.[i] > 40);
    for (let h = 0; h < q.length && h < 900; h++) { const i = q[h]; if (ok(i)) { const out = []; for (let k = i; k >= 0; k = prev.get(k)) out.push(w.nodes[k]); return out.reverse(); } for (const [j] of w.nodes[i].to) if (!prev.has(j) && w.toll?.[j] !== Infinity) { prev.set(j, i); q.push(j); } }
    return [];
  }
}

// ---------- Mensajes ----------
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, has = k => typeof k === 'string' && Object.hasOwn(KINDS, k);
export const cause = c => (has(c) ? c : undefined);
export function cleanEvents(m) { // copia limpia del estado que manda el anfitrión, o null
  if ((m.on !== 0 && m.on !== 1) || !Array.isArray(m.r) || m.r.length > 6 || !m.r.every(v => num(v, 0, 1e8)) || !Array.isArray(m.l) || m.l.length > 6 || !int(m.p, 0, 1e9)) return null;
  if (!m.l.every(e => Array.isArray(e) && e.length === 5 && has(e[0]) && int(e[1], 0, 1e6) && num(e[2], 0, 1e8) && int(e[3], 0, 1e9) && int(e[4], 0, 15)) || new Set(m.l.map(e => e[0])).size !== m.l.length) return null;
  return { t: 'ev', on: m.on, r: [...m.r], l: m.l.map(e => [...e]), p: m.p };
}
