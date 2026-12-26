// El Salar: mapa abierto para vehículos, casi cuatro veces más grande que los demás. Simétrico: rojos al oeste, azules al este.
import { kit } from './maps.js';
export const SALAR = 90; // fuera de la lista de mapas: no entra en el turno normal
const HALF_S = 56, sal = 0xf4f1ea, roca = 0x9a7a66, oxido = 0xa8512f, zinc = 0xb9bcb4, madera = 0x8a6242;

export function salar() {
  const K = kit(), { solids, B, crate, stairs } = K, H = HALF_S; solids.length = 0; // sin los límites de los mapas chicos
  for (const [a, b, c, d] of [[-H - 2, -H - 2, -H, H + 2], [H, -H - 2, H + 2, H + 2], [-H - 2, -H - 2, H + 2, -H], [-H - 2, H, H + 2, H + 2]]) B(a, b, c, d, -2, 60, 'none', 0);
  const ramps = [];
  // Todo se pone dos veces, en espejo, para que nadie salga con ventaja
  for (const s of [-1, 1]) {
    const m = (x0, z0, x1, z1, ...r) => B(Math.min(x0 * s, x1 * s), z0, Math.max(x0 * s, x1 * s), z1, ...r), box = (x, z, y = 0, k = 1.3) => crate(x * s, z, y, k), team = s < 0 ? 0xd2452f : 0x2b6fc0;
    // Cerro de sal apilada: gradas que se suben a pie y paran a un vehículo
    const pila = (x, z, w, n) => { for (let i = 0; i < n; i++) { const r = w - i * 0.8; if (r > 0.6) m(x - r, z - r, x + r, z + r, i * 0.5, (i + 1) * 0.5, 'stone', i % 2 ? 0xe9e4da : sal, { stair: true }); } };
    const cont = (x, z, c, y = 0, along) => (along ? m(x - 1.25, z - 3, x + 1.25, z + 3, y, y + 2.6, 'metal', c, { cont: true }) : m(x - 3, z - 1.25, x + 3, z + 1.25, y, y + 2.6, 'metal', c, { cont: true }));
    // Base: galpón abierto por dos lados, con sitio para dos todoterrenos delante
    for (const z of [-9, 8.6]) for (const x of [48, 53.6]) m(x, z, x + 0.4, z + 0.4, 0, 3.6, 'metal', 0x55585a);
    m(47.4, -9.6, 54.6, 9.6, 3.6, 3.9, 'metal', team); m(54.2, -9.4, 54.6, 9.4, 0, 3.6, 'metal', zinc);
    m(48, -9.4, 52, -9, 0, 1.1, 'metal', zinc); m(48, 9, 52, 9.4, 0, 1.1, 'metal', zinc); box(52.6, -6); box(52.6, -4.4, 0, 1.1); box(52.4, 5.6); m(51, -1, 53, 1, 0, 1.1, 'metal', team);
    m(38, -15, 39, -9.5, 0, 1.2, 'stone', sal); m(38, 9.5, 39, 15, 0, 1.2, 'stone', sal); cont(45, -18, team); cont(45, 18, team); cont(45, 18, zinc, 2.6); box(41, -17); box(41, 17.2);
    // Rampas: una lleva por encima de la pila del medio
    for (const [x, z, d] of [[21, -20, -1], [21, 20, -1]]) { for (let i = 0; i < 12; i++) m(x + d * i * 0.55, z - 2.4, x + d * 6.6, z + 2.4, i * 0.16, (i + 1) * 0.16, 'stone', roca, { stair: true, hid: true }); ramps.push({ x: x * s, z, d: d * s, l: 6.6, w: 4.8, h: 1.92 }); }
    pila(10.5, -20, 2.2, 3); pila(10.5, 20, 2.2, 3);
    // Vagones y contenedores: dividen el llano en tres calles
    m(24, -11.4, 33, -8.6, 0, 2.9, 'metal', oxido); m(24, 8.6, 33, 11.4, 0, 2.9, 'metal', 0x4c7f7a); cont(17.5, -8, 0xe0a63a, 0, true); cont(17.5, 8, 0x4c7f7a, 0, true); box(15.3, -9.6); box(15.3, 9.6); box(20, -5.4, 0, 1.1); box(20, 5.4, 0, 1.1);
    pila(30, -30, 4.2, 5); pila(30, 30, 4.2, 5); pila(14, -40, 3.4, 4); pila(14, 40, 3.4, 4); pila(43, -40, 3, 4); pila(43, 40, 3, 4); pila(28.5, 0, 2.2, 3);
    // Rocas de lava y restos para cubrirse a pie
    m(20, -34, 23.4, -31.6, 0, 1.9, 'stone', roca); m(20.8, 31.4, 24, 34, 0, 2.2, 'stone', roca); m(49, -29, 52.4, -26, 0, 2.4, 'stone', roca); m(49, 26, 52.4, 29, 0, 2.4, 'stone', roca); m(33, -48.5, 37, -46.5, 0, 1.6, 'stone', roca); m(33, 46.5, 37, 48.5, 0, 1.6, 'stone', roca);
    cont(26, -47, 0xe0a63a); cont(26, 47, oxido); box(8, -31); box(8, 31); box(36, -21, 0, 1.2); box(36, 21, 0, 1.2); box(35.5, 3.4); box(35.5, -3.4); box(6.4, -47); box(6.4, 47); m(40, -33, 41, -29, 0, 1.1, 'wood', madera); m(40, 29, 41, 33, 0, 1.1, 'wood', madera);
    // Planta de sal, en el centro: dos galerías con techo y calle ancha por el medio
    for (const z of [-12.6, -4.4, 4, 12.2]) m(8.6, z, 9, z + 0.4, 0, 3, 'metal', 0x55585a); for (const z of [-12.6, 12.2]) m(5, z, 5.4, z + 0.4, 0, 3, 'metal', 0x55585a);
    m(4.6, -13, 9.4, -4, 3, 3.3, 'wood', madera); m(4.6, 4, 9.4, 13, 3, 3.3, 'wood', madera); m(5.4, -12.6, 8.6, -12.2, 0, 1.1, 'metal', zinc); m(5.4, 12.2, 8.6, 12.6, 0, 1.1, 'metal', zinc); box(6.8, -8, 3.3, 1.1); box(7, 8.6, 3.3, 1.1); box(7.6, -6.4, 0, 1.1); box(7.6, 6.4, 0, 1.1);
    stairs('z', -20, Math.min(5.2 * s, 7.4 * s), Math.max(5.2 * s, 7.4 * s), 1, 0, 7, [madera, 0x9c734f]); stairs('z', 20, Math.min(5.2 * s, 7.4 * s), Math.max(5.2 * s, 7.4 * s), -1, 0, 7, [madera, 0x9c734f]);
  }
  // Bordes: camellón de sal
  for (const s of [-1, 1]) { B(-H, s < 0 ? -H : H - 1.4, H, s < 0 ? -H + 1.4 : H, 0, 1.3, 'stone', sal); B(s < 0 ? -H : H - 1.4, -H + 1.4, s < 0 ? -H + 1.4 : H, H - 1.4, 0, 1.3, 'stone', sal); }
  const spawns = []; for (const s of [-1, 1]) for (const [x, z] of [[50, -7.4], [50, 7.2], [49.5, 3], [49.5, -3], [44, -13], [44, 13], [41.6, -8.6], [41.6, 8.6]]) spawns.push({ x: x * s, y: 0, z, tm: s < 0 ? 0 : 1 });
  const pickups = []; for (const s of [-1, 1]) for (const [x, z, y, type] of [[7, -10.4, 3.3, 'rk'], [24, 4, 0, 'hp'], [36.6, -28, 0, 'hp'], [46, 30, 0, 'rk']]) pickups.push({ x: x * s, z: z * (s < 0 && y === 0 ? -1 : 1) * (y && s < 0 ? -1 : 1), y, type });
  return { solids, windows: [], half: H, ramps, spawns, pickups, bases: [{ x: -44, y: 0, z: 0, r: 6 }, { x: 44, y: 0, z: 0, r: 6 }],
    pads: [[-43.5, -4.5, 0], [-43.5, 4.5, 0], [43.5, -4.5, 1], [43.5, 4.5, 1]].map(([x, z, tm]) => ({ x, y: 0, z, tm, yaw: tm ? Math.PI / 2 : -Math.PI / 2 })), drops: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -36 }, { x: 0, y: 0, z: 36 }] };
}
