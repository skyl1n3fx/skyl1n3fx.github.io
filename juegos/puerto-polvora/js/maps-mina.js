// La Mina: galerías excavadas en roca maciza, a dos alturas, alrededor de una gran caverna con pasarelas a 4 y 8 m.
// El trazado se repite girado media vuelta, así que ningún lado manda.
const at = l => l.map(([x, z, y, type]) => ({ x, y, z, type }));
export const PISOS = [[0, 3.4], [3.4, 4], [4, 8], [8, 14]]; // galería baja, losa, galería alta y bóveda

export function mina({ solids, windows, B, crate, stairs }) {
  const viga = 0x7a5a3a, tabla = 0x9a7548, peld = [0x9a7548, 0x846239], fierro = 0x5a4a40, carros = [], N = 64;
  // ---------- Excavación: cada piso empieza macizo y se le quitan rectángulos ----------
  const roca = PISOS.map(() => new Uint8Array(N * N).fill(1)), hueco = (pisos, x0, z0, x1, z1) => { for (const [a, b, c, d] of [[x0, z0, x1, z1], [-x1, -z1, -x0, -z0]]) for (const p of pisos) for (let x = a; x < c; x++) for (let z = b; z < d; z++) roca[p][(z + 32) * N + x + 32] = 0; };
  hueco([0, 1], -12, -10, 12, 10); hueco([0, 1], -10, -12, 10, 12); hueco([2, 3], -16, -13, 16, 13); hueco([2, 3], -13, -16, 13, 16); // caverna
  hueco([3], -20, -12, -16, 0); // repisa alta
  hueco([0], -3, -17, 3, -12); hueco([0], -9, -28, 9, -17); hueco([1], -9, -28, 4, -17); hueco([2], -9, -28, 12, -17); hueco([2], 8, -17, 12, -16); // estaciones
  hueco([0], -25, -2, -12, 2); hueco([0], -29, -28, -25, -4); hueco([0], -26, -6, -22, 27); hueco([0], -29, -27, -9, -23); hueco([0], -26, 23, -9, 27); // anillo bajo
  hueco([0], -19, 14, -11, 20); hueco([0], -17, 20, -14, 23); hueco([0], -12, 11, -8, 14); // comedor y polvorín
  hueco([2], -30, 5, -16, 8); hueco([2], -30, 5, -26, 20); hueco([1], -30, 10, -26, 20); hueco([0], -30, 10, -26, 20); // galería alta y su escala
  hueco([2], -23, -23, -20, 8); hueco([2], -23, -23, -9, -20);
  // La roca que queda se junta en cajas grandes
  PISOS.forEach(([y0, y1], p) => {
    const g = Uint8Array.from(roca[p]); for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (g[z * N + x]) {
      let w = 1, h = 1; while (x + w < N && g[z * N + x + w]) w++; const llena = r => { for (let i = 0; i < w; i++) if (!g[r * N + x + i]) return false; return true; }; while (z + h < N && llena(z + h)) h++;
      for (let r = 0; r < h; r++) g.fill(0, (z + r) * N + x, (z + r) * N + x + w); B(x - 32, z - 32, x + w - 32, z + h - 32, p ? y0 : -1, y1, 'roca', 0x6b5a4c);
    }
  });
  // Techo de la caverna con un pique abierto al cielo. Encima, un tope invisible: ni cohetes ni rutas por ahí arriba
  for (const [a, b, c, d] of [[-32, -32, 32, -5], [-32, 4, 32, 32], [-32, -5, -5, 4], [4, -5, 32, 4]]) B(a, b, c, d, 14, 16, 'roca', 0x6b5a4c); B(-5, -5, 4, 4, 14, 60, 'none', 0); B(-32, -32, 32, 32, 16, 60, 'none', 0);

  // ---------- Construcciones: todo por parejas giradas ----------
  const par = f => { f(1); f(-1); }, K = (s, x0, z0, x1, z1, ...r) => (s > 0 ? B(x0, z0, x1, z1, ...r) : B(-x1, -z1, -x0, -z0, ...r)), esc = (s, ax, from, a, b, dir, y, n) => (s > 0 ? stairs(ax, from, a, b, dir, y, n, peld) : stairs(ax, -from, -b, -a, -dir, y, n, peld));
  const ral = (s, x0, z0, x1, z1, y) => K(s, x0, z0, x1, z1, y, y + 0.95, 'rail', 0x8a6f4a), carro = (s, x, z, eje, mena) => { const w = eje === 'x' ? 1.15 : 0.7, d = eje === 'x' ? 0.7 : 1.15; B(s * x - w, s * z - d, s * x + w, s * z + d, 0, 1.45, 'carro', fierro); carros.push({ x: s * x, z: s * z, eje, mena }); };
  B(-2, -2, 2, 2, 0, 3.7, 'pilar', 0x6b5a4c); B(-12, -1, 12, 1, 3.7, 4, 'wood', tabla); B(-2, -9, 2, 9, 7.7, 8, 'wood', tabla);
  par(s => {
    // Puente medio, pasarela alta y sus puntales
    for (const z of [-1.08, 1.02]) for (const [a, b] of z < 0 ? [[-11.5, -7], [-6, -2.5]] : [[-11.5, -8.2], [-4.8, -2.5]]) ral(s, a, z, b, z + 0.06, 4);
    K(s, -16, -9, -2, -7, 7.7, 8, 'wood', tabla); ral(s, -15.5, -9.08, -10, -9.02, 8); ral(s, -8, -9.08, -2, -9.02, 8); ral(s, -15.5, -6.98, -9, -6.92, 8); ral(s, -7, -6.98, -2.1, -6.92, 8); ral(s, -2.08, -6.5, -2.02, -1.5, 8); ral(s, 2.02, -8.8, 2.08, -2, 8);
    for (const [x, z] of [[-1.7, -8.7], [1.4, -8.7], [-9.7, -8.7], [-9.7, -7.6]]) K(s, x, z, x + 0.3, z + 0.3, 0, 7.7, 'wood', viga);
    // Escala de la caverna a la repisa, y de la repisa a la galería alta
    esc(s, 'z', 10, -12, -10, -1, 0, 8); esc(s, 'z', 4, -16, -14, -1, 4, 8);
    // Andamio con descanso a 2 m
    esc(s, 'z', 12, -8, -5, -1, 0, 4); K(s, -8, 5, -5, 8, 1.7, 2, 'wood', tabla); esc(s, 'z', 5, -8, -5, -1, 2, 4); for (const x of [-8, -5.2]) for (const z of [5, 7.8]) K(s, x, z, x + 0.2, z + 0.2, 0, z > 6 ? 5.2 : 1.7, 'wood', viga);
    // Barandas de la cornisa, a trechos para poder saltar
    ral(s, -12.06, -9.5, -12, -2, 4); ral(s, -9.5, -12.06, -1, -12, 4); ral(s, 4, -12.06, 9.5, -12, 4); K(s, -13.6, -6.6, -12.5, -5.4, 4, 5.1, 'wood', 0xb07a45); K(s, 1.4, -14.6, 2.7, -13.3, 4, 5.3, 'wood', 0xb07a45); K(s, -6, -15, -4.9, -13.9, 4, 5.1, 'wood', 0xb07a45); K(s, -19.4, -6.4, -18.2, -5.2, 8, 9.2, 'wood', 0xb07a45);
    // Estación: entrepiso, escala, cajones
    esc(s, 'x', -4, -28, -26, 1, 0, 8); K(s, 4, -25.5, 4.2, -21, 4, 4.95, 'wood', viga); K(s, 7, -19.6, 8.3, -18.3, 4, 5.3, 'wood', 0xb07a45); K(s, 9.9, -22.4, 11.2, -21.1, 4, 5.3, 'wood', 0xb07a45);
    K(s, -7.6, -20.6, -5.4, -19.4, 0, 1.3, 'wood', 0xb07a45); K(s, -8.6, -22, -7.5, -20.9, 0, 1.1, 'wood', 0xb07a45); K(s, 5.6, -22, 7.2, -19.8, 0, 1.2, 'metal', 0x4f7a6a);
    // Comedor y galerías: mesa, estantes, sacos
    K(s, -16.2, 16.4, -13.8, 17.6, 0, 0.95, 'wood', tabla); K(s, -18.95, 19, -17.2, 19.95, 0, 2.2, 'wood', viga); K(s, -12.1, 17, -11.05, 18, 0, 1.1, 'wood', 0xb07a45);
    K(s, -29.9, 6.9, -28.8, 8, 4, 5.1, 'wood', 0xb07a45); K(s, -22.9, -8, -21.8, -6.8, 4, 5.2, 'wood', 0xb07a45); K(s, -21.3, 0, -20.1, 1.2, 4, 5.2, 'wood', 0xb07a45); K(s, -15.2, -22.9, -14, -21.8, 4, 5.1, 'wood', 0xb07a45); K(s, -20, 6.9, -18.8, 8, 4, 5.1, 'wood', 0xb07a45);
    K(s, -25.95, 8.2, -24.8, 9.4, 0, 1.2, 'wood', 0xb07a45); K(s, -23.2, 17, -22, 18.3, 0, 1.3, 'wood', 0xb07a45); K(s, -29, -12.2, -27.7, -11, 0, 1.2, 'wood', 0xb07a45); K(s, -26.2, -19, -25, -17.8, 0, 1.2, 'wood', 0xb07a45); K(s, -20, -27, -18.8, -25.8, 0, 1.2, 'wood', 0xb07a45); K(s, -13.5, 25.8, -12.2, 27, 0, 1.2, 'wood', 0xb07a45);
    // Carros en los rieles, y un derrumbe
    carro(s, -18.7, 0, 'x', 1); carro(s, -9, -3.6, 'x', 0); carro(s, 1, -14.8, 'z', 0); carro(s, -2.2, -22, 'z', 1); carro(s, -13, -25, 'x', 1); carro(s, -24, 6.6, 'z', 0); carro(s, -24, 14, 'z', 1); carro(s, -27.2, -8.5, 'z', 0);
    K(s, 9, -3.4, 10.6, -1.9, 0, 1.4, 'pilar', 0x6b5a4c); K(s, -4.4, -10.2, -2.6, -8.9, 0, 1.2, 'pilar', 0x6b5a4c);
  });
  // Montacargas: jaula de fierro que llega hasta la bóveda; dentro sube y baja la cabina
  B(4, 3.4, 6.6, 6, 0, 14, 'jaula', fierro);
  B(-6.4, -5.8, -4, -3.6, 0, 1.5, 'pilar', 0x6b5a4c);
  for (const s of solids) if (s.stair) s.kind = 'wood';
  const doble = l => l.flatMap(([x, z, ...r]) => [[x, z, ...r], [-x, -z, ...r]]);
  return { solids, windows, roca, carros, spawns: at(doble([[0, 21, 0], [-27, -20, 0], [-24, 25, 0], [-16, 15.2, 0], [-5, -24.5, 0], [-28, 5.9, 4], [-21.5, -15, 4], [-18, -10, 8], [7, -24, 4], [-27, -15, 0]])),
    pickups: at([[0, 0, 8, 'rk'], [10.5, -25.5, 4, 'rk'], [-10.5, 25.5, 4, 'rk'], [0, 0, 4, 'hp'], [-27, -25, 0, 'hp'], [27, 25, 0, 'hp'], [0, -6, 0, 'hp'], [0, 6, 0, 'hp']]) };
}
