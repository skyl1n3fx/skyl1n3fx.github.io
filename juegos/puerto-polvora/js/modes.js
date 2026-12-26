// Modos de juego: qué armas se usan, si hay equipos, a cuánto se gana y dónde se juega. Solo datos y cuentas.
import { WEAPONS } from './weapons.js';
import { SALAR } from './salar.js';

const all = WEAPONS.map((_, i) => i), named = n => Math.max(0, WEAPONS.findIndex(w => w.name === n));
// Carrera de armas: doce bajas que pasan por las ocho armas y terminan en el corvo
export const LADDER = ['Fusil', 'Subfusil', 'Escopeta', 'Revólver', 'Lanzacohetes', 'Arpón', 'Francotirador', 'Subfusil', 'Fusil', 'Escopeta', 'Revólver', 'Corvo'].map(named);
// goal: puntos que cierran la ronda. inf: cohetes sin límite. nades: hay granadas. grav: gravedad propia. boost: daño multiplicado. noev: eventos que no van con el modo (true: ninguno). map: solo se juega ahí
export const MODES = [
  { key: 'todos', name: 'Todos contra todos', line: 'Cada quien por su cuenta', nades: true },
  { key: 'carrera', name: 'Carrera de armas', line: `Cada baja te cambia el arma. La última, la ${LADDER.length}, es con el corvo`, goal: LADDER.length, ladder: true, inf: true },
  { key: 'salvas', name: 'Escopetas y cohetes', line: 'Dos armas y cohetes sin límite', arms: [named('Escopeta'), named('Lanzacohetes')], inf: true },
  { key: 'luna', name: 'Puntería lunar', line: 'Saltos enormes y una sola bala por baja', arms: [named('Francotirador')], grav: 8.5, boost: 1.25, noev: ['gravedad'] },
  { key: 'duelo', name: 'Duelo por equipos', line: 'Rojos contra azules. Gana el primero en llegar a 40', teams: true, goal: 40, nades: true },
  { key: 'zonas', name: 'Dominio', line: 'Tres zonas: quédate dentro para que sumen para tu equipo', teams: true, goal: 150, nades: true, zones: true },
  { key: 'convoy', name: 'Convoy', line: 'Lleva la carga a tu base en todoterreno. Gana el primero en entregar 7', teams: true, goal: 7, nades: true, cars: true, map: SALAR, noev: true },
];
export const CONVOY = MODES.length - 1;
// Rojo anaranjado y azul claro: se distinguen también con daltonismo, y además cada equipo tiene su figura
export const TEAMS = [{ name: 'Rojos', color: '#ff5a2e', mark: '▲' }, { name: 'Azules', color: '#3d9bff', mark: '●' }];
const CYCLE = [0, 4, 1, 6, 5, 2, 3]; // en la partida pública se alternan equipos y sálvese quien pueda
export const nextMode = m => CYCLE[(CYCLE.indexOf(m) + 1) % CYCLE.length];
export const armsOf = (mode, k) => (mode.ladder ? [LADDER[Math.max(0, Math.min(LADDER.length - 1, k))]] : mode.arms || all);

// Tres zonas por mapa: oeste, centro y este, en los sitios más despejados y a alturas parecidas. Sirve para cualquier mapa, salvo que traiga las suyas.
export const ZONE_R = 4.2;
export function zonesOf(W) {
  if (W.zones) return W.zones;
  const open = n => { let k = 0; for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z <= 17 && W.cells(n.x + x, n.z + z).some(q => Math.abs(q.y - n.y) < 0.3 && W.reach.has(q.i))) k++; return k; };
  const wet = n => W.water && n.y < 0.3, sat = (a, b) => W.goals.filter(n => n.x > a && n.x < b && Math.abs(n.z) < 24 && !wet(n) && n.y < 6.2 && Math.floor(n.x) % 2 === 0 && Math.floor(n.z) % 2 === 0).map(n => ({ n, k: open(n) })).sort((p, q) => q.k - p.k).slice(0, 60);
  let best = null, bs = -1e9; const mid = sat(-6, 6);
  for (const a of sat(-27, -13)) for (const c of sat(13, 27)) {
    const s = Math.min(a.k, c.k) * 1.5 + (a.k + c.k) * 0.3 - Math.abs(a.n.z - c.n.z) * 0.9 - Math.abs(a.n.x + c.n.x) * 0.4 - Math.abs(a.n.y - c.n.y) * 6; if (s > bs) { bs = s; best = [a.n, c.n]; }
  }
  const z = (best[0].z + best[1].z) / 2, b = mid.map(m => ({ n: m.n, s: m.k - Math.abs(m.n.x) * 1.2 - Math.abs(Math.abs(m.n.z - z) - 10) * 0.4 })).sort((p, q) => q.s - p.s)[0].n;
  return (W.zones = [best[0], b, best[1]].map(n => ({ x: n.x, y: n.y, z: n.z })));
}
