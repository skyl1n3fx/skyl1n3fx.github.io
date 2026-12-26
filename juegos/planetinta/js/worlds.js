// Los tres planetas y su regla. Módulo puro: el anfitrión solo manda el número y cada navegador conoce el resto.
import { Sphere, angle, dot, norm } from './sphere.js';
export const sphere = new Sphere(4);
export const TILE = { plain: 0, hole: 1, gold: 2, rim: 3 };
export const AXIS = norm([0.34, 0.9, 0.26]); // eje del anillo y de su cinturón dorado
// Cráteres repartidos: [dirección, radio angular]
export const CRATERS = [[[0, 1, 0.15], 0.2], [[0.9, 0.45, 0.2], 0.15], [[-0.75, 0.5, 0.55], 0.17], [[0.1, 0.35, 1], 0.14], [[-0.25, 0.4, -0.95], 0.21], [[0.75, 0.1, -0.7], 0.16], [[-1, -0.1, -0.2], 0.15], [[0.75, -0.35, 0.65], 0.2], [[-0.5, -0.45, 0.8], 0.15], [[0.95, -0.55, -0.3], 0.14], [[0.1, -0.6, -0.85], 0.17], [[0.05, -1, 0.2], 0.18], [[-0.75, -0.7, -0.3], 0.14]].map(([d, r]) => [norm(d), r]);

function make(id, name, rule, kindOf) {
  const kind = Uint8Array.from(sphere.dirs, kindOf);
  if (kind.includes(TILE.hole)) sphere.adj.forEach((a, i) => { if (!kind[i] && a.some(n => kind[n] === TILE.hole)) kind[i] = TILE.rim; });
  const hole = Uint8Array.from(kind, k => (k === TILE.hole ? 1 : 0)), w = Uint8Array.from(kind, k => (k === TILE.hole ? 0 : k === TILE.gold ? 3 : 1)); // cuánto vale cada loseta
  return { id, name, rule, kind, hole, w, total: w.reduce((a, b) => a + b, 0) };
}
export const WORLDS = [
  make(0, 'Migajón', 'Rodea una zona con tu pintura y será tuya.', () => TILE.plain),
  make(1, 'Luna Colador', 'Los cráteres se saltan. Su borde también cierra tu lazo.', d => (CRATERS.some(([c, r]) => angle(c, d) < r) ? TILE.hole : TILE.plain)),
  make(2, 'Doña Sortija', 'El cinturón dorado vale triple.', d => (Math.abs(dot(d, AXIS)) < 0.105 ? TILE.gold : TILE.plain)),
];
export const worldOf = n => WORLDS[Number.isInteger(n) && n >= 0 && n < WORLDS.length ? n : 0];
export const after = w => WORLDS[(w.id + 1) % WORLDS.length];
