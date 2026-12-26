// Los tres tableros. Cada uno se describe por un solo sector que se repite girado (o en espejo),
// así las seis bases tienen exactamente las mismas distancias y obstáculos.
export const BREED = 0, FORT = 1, ACID = 2;
export const RADIUS = 29.5;
const c2 = v => Math.round(v * 100) / 100, polar = (r, deg) => [c2(r * Math.cos(deg * Math.PI / 180)), c2(r * Math.sin(deg * Math.PI / 180))];

function build(id, name, blurb, sector, copies, centre) {
  const m = { id, name, blurb, nests: [], obstacles: [], foods: [], bases: [] };
  for (const o of centre.obstacles || []) m.obstacles.push({ x: 0, z: 0, ...o });
  for (const turn of copies) { // cada copia: { a: giro, f: 1 o -1 si va en espejo }
    for (const [r, a, type, cap, n, base] of sector.nests) {
      const [x, z] = polar(r, turn.a + a * turn.f); if (m.nests.some(o => Math.hypot(o.x - x, o.z - z) < 1)) continue; // sobre el eje del espejo coinciden
      if (base) m.bases.push(m.nests.length); m.nests.push({ x, z, type, cap, n, base: !!base });
    }
    for (const o of sector.obstacles) {
      if (o.r2 !== undefined) { const [x1, z1] = polar(o.r1, turn.a + o.a1 * turn.f), [x2, z2] = polar(o.r2, turn.a + o.a2 * turn.f); if (!m.obstacles.some(q => q.x1 !== undefined && Math.hypot((q.x1 + q.x2 - x1 - x2) / 2, (q.z1 + q.z2 - z1 - z2) / 2) < 1)) m.obstacles.push({ look: o.look, x1, z1, x2, z2, r: o.r }); }
      else { const [x, z] = polar(o.at, turn.a + o.a * turn.f); if (!m.obstacles.some(q => Math.hypot((q.x ?? 99) - x, (q.z ?? 99) - z) < 1)) m.obstacles.push({ look: o.look, x, z, r: o.r }); }
    }
    for (const [r, a] of sector.foods) { const [x, z] = polar(r, turn.a + a * turn.f); if (!m.foods.some(f => Math.hypot(f.x - x, f.z - z) < 1)) m.foods.push({ x, z }); }
  }
  for (const n of centre.nests || []) m.nests.push({ x: 0, z: 0, base: false, ...n });
  m.bases.sort((p, q) => Math.atan2(m.nests[p].z, m.nests[p].x) - Math.atan2(m.nests[q].z, m.nests[q].x)); // en orden alrededor de la mesa
  return m;
}
const spin = [0, 60, 120, 180, 240, 300].map(a => ({ a, f: 1 }));
const mirror = [0, 120, 240].flatMap(a => [{ a, f: 1 }, { a, f: -1 }]);

export const MAPS = [
  build('picnic', 'Picnic', 'Una tarta de fresas en medio y seis vecinos con hambre.', {
    nests: [[23.5, 0, BREED, 520, 300, true], [22, 30, FORT, 360, 140], [14.8, 0, BREED, 360, 110], [9.6, 30, ACID, 380, 170]],
    obstacles: [{ look: 'redondo', at: 16, a: 30, r: 2.1 }, { look: 'tenedor', r1: 10.2, a1: 7, r2: 14, a2: 21, r: 0.45 }],
    foods: [[18.8, 14]],
  }, spin, { obstacles: [{ look: 'centro', r: 5 }] }),
  build('escritorio', 'Escritorio', 'Vecinos por parejas y lápices que cierran el paso.', {
    nests: [[23.5, 22, BREED, 520, 300, true], [22.5, 0, BREED, 340, 130], [23, 60, FORT, 360, 140], [14.5, 25, BREED, 360, 110], [9.8, 0, ACID, 380, 170], [9.8, 60, FORT, 380, 170]],
    obstacles: [{ look: 'lapiz', r1: 18, a1: 49, r2: 18, a2: 71, r: 0.5 }, { look: 'redondo', at: 16, a: 0, r: 1.8 }],
    foods: [[19, 38], [14.2, 60]],
  }, mirror, { obstacles: [{ look: 'centro', r: 4.8 }] }),
  build('cocina', 'Cocina', 'El hormiguero gigante del centro manda. Todos lo quieren.', {
    nests: [[23.8, 0, BREED, 520, 300, true], [21.8, 32, FORT, 360, 140], [15.8, 12, BREED, 360, 110], [9, 38, BREED, 340, 150]],
    obstacles: [{ look: 'redondo', at: 15.2, a: 40, r: 1.9 }, { look: 'cuchara', r1: 18.6, a1: -8, r2: 13.4, a2: -4, r: 0.5 }],
    foods: [[19, 21]],
  }, spin, { nests: [{ type: ACID, cap: 680, n: 380 }] }),
];
