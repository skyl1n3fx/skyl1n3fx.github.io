// Mapas: piezas para levantarlos y los tres que acompañan al puerto. Mismo tamaño y mismos 8 objetos en todos.
import { palafitos } from './maps-chiloe.js';
import { mina } from './maps-mina.js';
export const C = { rojo: 0xc8402b, teal: 0x1f7f8c, mostaza: 0xe9a92c, azul: 0x2c5fa3, rosa: 0xe58a8f, menta: 0x7dbb9a, crema: 0xf0e2c4, naranja: 0xe06f2b, piedra: 0xb9a78c, gris: 0x8d8f8e, madera: 0xb07a45, oscuro: 0x4a4f55 };

export function kit() {
  const solids = [], windows = [];
  const B = (x0, z0, x1, z1, y0, y1, kind, color, extra) => solids.push({ x0, y0, z0, x1, y1, z1, kind, color, ...extra });
  const crate = (x, z, y = 0, s = 1.3) => B(x - s / 2, z - s / 2, x + s / 2, z + s / 2, y, y + s, 'wood', C.madera);
  const contX = (x, z, color, y = 0) => B(x - 3, z - 1.25, x + 3, z + 1.25, y, y + 2.6, 'metal', color, { cont: true });
  const contZ = (x, z, color, y = 0) => B(x - 1.25, z - 3, x + 1.25, z + 3, y, y + 2.6, 'metal', color, { cont: true });
  // Muro con un hueco [a,b] a lo largo del eje pedido
  const wallX = (x0, x1, z, y0, y1, color, gaps = [], kind = 'metal') => {
    let s = x0;
    for (const [a, b, top = 2.7, sill = 0] of [...gaps, [x1, x1]]) {
      if (a > s) B(s, z - 0.2, a, z + 0.2, y0, y1, kind, color);
      if (b > a) { if (y0 + top < y1) B(a, z - 0.2, b, z + 0.2, y0 + top, y1, kind, color); if (sill) B(a, z - 0.2, b, z + 0.2, y0, y0 + sill, kind, color); }
      s = b;
    }
  };
  const wallZ = (z0, z1, x, y0, y1, color, gaps = [], kind = 'metal') => {
    let s = z0;
    for (const [a, b, top = 2.7, sill = 0] of [...gaps, [z1, z1]]) {
      if (a > s) B(x - 0.2, s, x + 0.2, a, y0, y1, kind, color);
      if (b > a) { if (y0 + top < y1) B(x - 0.2, a, x + 0.2, b, y0 + top, y1, kind, color); if (sill) B(x - 0.2, a, x + 0.2, b, y0, y0 + sill, kind, color); }
      s = b;
    }
  };
  // Escalera de n peldaños de 0,5 m. Sube desde (x,z) hacia dir a lo largo de un eje; cada peldaño mide `run`
  const stairs = (ax, from, a, b, dir, y, n, colors = [0xd98b5f, 0xe9c46a], run = 1) => {
    for (let i = 0; i < n; i++) {
      const s = from + dir * i * run, e = from + dir * n * run, lo = Math.min(s, e), hi = Math.max(s, e), box = [y + i * 0.5, y + (i + 1) * 0.5, 'stone', colors[i % colors.length], { stair: true }];
      ax === 'x' ? B(lo, a, hi, b, ...box) : B(a, lo, b, hi, ...box);
    }
  };
  // Límites invisibles
  for (const [a, b, c, d] of [[-34, -34, -32, 34], [32, -34, 34, 34], [-34, -34, 34, -32], [-34, 30.6, 34, 34]]) B(a, b, c, d, -2, 60, 'none', 0);
  return { solids, windows, B, crate, contX, contZ, wallX, wallZ, stairs };
}
const at = l => l.map(([x, z, y, type]) => ({ x, y, z, type }));

// ---------- Varadero: barcos encallados de noche ----------
function varadero() {
  const { solids, windows, B, crate, contX, contZ, wallX, wallZ, stairs } = kit(), oxido = 0x9c4a2c, casco = 0x2f5966, hueso = 0xd8ccb0, tabla = [0x9a7450, 0x86613f];
  // El Doña Marta: bodega abierta abajo, cubierta a 3 m y puente de mando a 6 m
  wallX(-15, 15, -5.8, 0, 2.7, oxido, [[-11, -8.5], [-1.5, 1.5], [7, 9.5, 2.1, 1.1]]);
  wallX(-15, 15, 5.8, 0, 2.7, oxido, [[-9.5, -7, 2.1, 1.1], [-1.5, 1.5], [8.5, 11]]);
  wallZ(-6, 6, -14.8, 0, 2.7, oxido, [[-1.5, 1.5]]); wallZ(-6, 6, 14.8, 0, 2.7, oxido, [[-1.5, 1.5]]);
  B(-15, -6, 15, 6, 2.7, 3, 'wood', 0xa9804f);
  for (const z of [-6, 5.8]) for (const [a, b] of [[-15, -11.5], [-8.5, -2], [2, 8.5], [11.5, 15]]) B(a, z, b, z + 0.2, 3, 3.95, 'metal', casco);
  wallX(5, 12, -3.3, 3, 5.7, hueso); wallX(5, 12, 3.3, 3, 5.7, hueso, [[7.5, 9.5]]);
  wallZ(-3.5, 3.5, 5.2, 3, 5.7, hueso, [[-1.2, 1.2]]); wallZ(-3.5, 3.5, 11.8, 3, 5.7, hueso, [[-1.2, 1.2, 2.1, 1.1]]);
  B(4.8, -3.8, 12.2, 3.8, 5.7, 6, 'metal', 0xc8402b);
  stairs('x', 5, -5.8, -3.8, 1, 3, 6, tabla);
  crate(-5, -2.5, 3); crate(-6.5, -2.2, 3, 1.1); crate(-10.5, 2.5, 3); B(-9, -0.8, -7.4, 0.8, 3, 4.6, 'metal', oxido); crate(6.4, -2.2, 6, 1.1);
  B(-6, -1, -4.6, 1, 0, 2.7, 'metal', 0x3a4a50); B(4.6, -1, 6, 1, 0, 2.7, 'metal', 0x3a4a50); crate(-11, 3.6, 0, 1.1); crate(10.5, -3.8);
  // Pasarelas a cubierta
  stairs('z', -12, -11.4, -8.6, 1, 0, 6, tabla); stairs('z', -12, 8.6, 11.4, 1, 0, 6, tabla);
  stairs('z', 12, -11.4, -8.6, -1, 0, 6, tabla); stairs('z', 12, 8.6, 11.4, -1, 0, 6, tabla);
  // Muelle alto del norte, con almacenes de redes debajo del faro
  B(-32, -32, 32, -24, -1, 3, 'wood', 0x7d6248);
  for (const x of [-22, 22]) stairs('z', -18, x - 2.5, x + 2.5, -1, 0, 6, tabla);
  stairs('z', -18, -1.8, 1.8, -1, 0, 6, tabla);
  for (const [a, b] of [[-32, -25], [-19, -3], [3, 19], [25, 32]]) B((a + b) / 2 - 2.6, -24.3, (a + b) / 2 + 2.6, -24, 3, 3.95, 'wood', 0x6b5038);
  crate(-9, -28, 3); crate(-7.6, -28.2, 3, 1.1); crate(9, -28, 3); crate(14, -26.5, 3); contX(-14, -29.5, casco, 3); contX(20, -30, oxido, 3); crate(29.5, -27, 3);
  // Cascos volcados a los lados: se cruza por dentro y se camina por encima
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -29 : 21, x1 = x0 + 8, c = s < 0 ? 0x39746e : 0xb56b2d;
    wallZ(-10, 8, x0 + 0.2, 0, 2.7, c, [[-6, -3.5], [2, 4.5, 2.1, 1.1]]); wallZ(-10, 8, x1 - 0.2, 0, 2.7, c, [[-7, -5, 2.1, 1.1], [0, 3]]);
    wallX(x0, x1, -9.8, 0, 2.7, c, [[x0 + 2.7, x0 + 5.3]]); wallX(x0, x1, 7.8, 0, 2.7, c, [[x0 + 2.7, x0 + 5.3]]);
    B(x0, -10, x1, 8, 2.7, 3, 'wood', 0x8a6a4a); stairs('z', 14, x0 + 2.5, x0 + 5.5, -1, 0, 6, tabla);
    B(x0, -10, x0 + 0.25, -2, 3, 3.95, 'metal', c); B(x1 - 0.25, 0, x1, 8, 3, 3.95, 'metal', c); crate(x0 + 4, -3, 3); crate(x0 + 2, 3.5, 0, 1.1); crate(x0 + 5.6, -8, 3, 1.1);
  }
  // Chatarra de la playa
  contX(-8, 17, casco); contZ(9, 18.5, oxido); contX(18, 19, 0x39746e); contZ(-18, 18, 0xb56b2d); contX(-16.5, -14.5, oxido); contX(16, -14, casco);
  crate(-3, 14); crate(4.5, 14.5); crate(-13, 21); crate(13, 23); crate(0, 25.5); crate(-22, 24); crate(25, 24.5); crate(-18.2, -1); crate(18.2, 1); crate(-6, -10, 0, 1.1); crate(6, -10.5);
  B(-27, 20, -24, 21.5, 0, 1.2, 'metal', oxido); B(21, 27, 25, 28, 0, 1.2, 'metal', casco); B(-9, 26, -4, 27, 0, 1.2, 'metal', oxido);
  return { solids, windows, spawns: at([[-29, -28, 3], [29, -30, 3], [-3, -28, 3], [4, -28, 3], [-30.5, 0, 0], [30.5, 0, 0], [-25, 5.5, 3], [25, 5.5, 3], [-28, 27, 0], [28, 27, 0], [0, 28.5, 0], [-18, -8, 0], [18, -8, 0], [0, 21, 0], [-12, 0, 0], [12.8, 0, 0]]),
    pickups: at([[9.5, 0, 6, 'rk'], [-25, -6.5, 0, 'rk'], [0, -30, 3, 'rk'], [0, 0, 0, 'hp'], [25, -6.5, 0, 'hp'], [-13, 0, 3, 'hp'], [18, 25, 0, 'hp'], [-17, 25.5, 0, 'hp']]) };
}

// ---------- Salitrera: pueblo abandonado del desierto ----------
function salitrera() {
  const { solids, windows, B, crate, contX, wallX, wallZ, stairs } = kit(), adobe = 0xd9a566, cal = 0xf1dfbb, teja = 0xb5482e, zinc = 0xa9aaa2, peld = [0xc78f56, 0xe0b27a];
  // La vía cruza el pueblo: vagones con huecos para pasar entre ellos
  for (const [a, b, c] of [[-31, -23, teja], [-20.5, -13, 0x3f6f6a], [13, 20.5, 0x3f6f6a], [23, 31, teja]]) { B(a, -1.5, b, 1.5, 0, 2.9, 'metal', c); }
  B(-9.5, -1.5, -3, 1.5, 0, 1.1, 'wood', 0x7b5a3a); B(3, -1.5, 9.5, 1.5, 0, 1.1, 'wood', 0x7b5a3a); crate(-6, 0, 1.1); crate(6.8, 0.4, 1.1, 1.1);
  // Estanque de agua en el centro, sobre patas: arriba manda, pero se ve de todos lados
  for (const x of [-2.8, 2.4]) for (const z of [-10.4, -5]) B(x, z, x + 0.6, z + 0.6, 0, 3.7, 'wood', 0x6b4a2e);
  B(-3, -10.8, 3.4, -4, 3.7, 4, 'wood', 0x9a7145); B(-1.4, -8.8, 1.4, -6, 4, 6.6, 'metal', zinc);
  stairs('x', -11, -9, -6, 1, 0, 8, peld);
  // Planta de lixiviación al norte: dos pisos, abierta al frente
  B(-20, -32, 20, -23, 3, 3.3, 'wood', 0x8f6b46);
  wallX(-20, 20, -23, 0, 3, zinc, [[-17, -14], [-9, -6, 2.1, 1.1], [-2, 2], [6, 9, 2.1, 1.1], [14, 17]]);
  wallZ(-32, -23, -20, 0, 3, zinc, [[-29, -26.5]]); wallZ(-32, -23, 20, 0, 3, zinc, [[-29, -26.5]]);
  wallX(-20, 20, -23, 3.3, 4.25, zinc, [[-12.5, -8.5, 9], [-2, 2, 9], [8.5, 12.5, 9]]);
  for (const x of [-10, 10]) { B(x - 2, -30, x + 2, -27, 0, 3, 'metal', 0x6d7a78); B(x - 2, -31.8, x + 2, -29.4, 3.3, 6.3, 'metal', 0x6d7a78); }
  stairs('z', -16, -12.3, -8.7, -1, 0, 7, peld); stairs('z', -16, 8.7, 12.3, -1, 0, 7, peld);
  crate(-16, -27, 3.3); crate(16, -27, 3.3); crate(4, -29, 3.3, 1.1); crate(-4, -26, 3.3, 1.1); crate(5, -26.5); crate(-15, -30);
  // Chimenea
  B(24.5, -29.5, 28.5, -25.5, 0, 17, 'stone', 0xb8694a); B(-29, -29, -24, -25, 0, 1.2, 'stone', adobe); crate(-26.5, -20); crate(26, -19); crate(27.4, -19.2, 0, 1.1);
  // Casas de adobe con azotea; por fuera sube una escalera
  const casa = (x0, z0, x1, z1, c, side) => {
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    wallX(x0, x1, z0 + 0.2, 0, 3, c, [[mx - 1.3, mx + 1.3]], 'stone'); wallX(x0, x1, z1 - 0.2, 0, 3, c, [[x0 + 1.4, x0 + 3.4, 2.1, 1.1], [x1 - 3.6, x1 - 1.2]], 'stone');
    wallZ(z0, z1, x0 + 0.2, 0, 3, c, [[mz - 1.2, mz + 1.2, 2.1, 1.1]], 'stone'); wallZ(z0, z1, x1 - 0.2, 0, 3, c, [[mz - 1.2, mz + 1.2]], 'stone');
    B(x0 - 0.3, z0 - 0.3, x1 + 0.3, z1 + 0.3, 3, 3.3, 'wood', 0x8f6b46);
    B(x0, z1 - 0.2, x1, z1 + 0.1, 3.3, 4.2, 'stone', c); side > 0 ? B(x0, z0 - 0.1, mx - 1, z0 + 0.2, 3.3, 4.2, 'stone', c) : B(mx + 1, z0 - 0.1, x1, z0 + 0.2, 3.3, 4.2, 'stone', c);
    const sx = side < 0 ? x0 - 0.3 : x1 + 0.3; stairs('z', z0 + 7, Math.min(sx, sx + side * 2.2), Math.max(sx, sx + side * 2.2), -1, 0, 7, peld); crate(mx + side * 1.8, mz + 1, 3.3, 1.1);
  };
  casa(-28, 8, -19, 18, cal, 1); casa(19, 8, 28, 18, 0xe3b06c, -1); casa(-6, 7, 4, 15.5, 0xcf7f57, 1);
  // Calle y patio
  contX(-24, -11, teja); contX(24, -11, 0x3f6f6a); crate(-14, 6.5); crate(-12.6, 6.8, 0, 1.1); crate(12, 7); crate(15, -6); crate(-17, -6.5); crate(-12, 12); crate(12.5, 13.5); crate(12.5, 14.9, 0, 1.1); crate(-9, 22); crate(8, 22.5); crate(-22, 23); crate(23, 23.5); crate(7, -13, 0, 1.1); crate(-15, -14);
  B(-14, 24.5, -9, 25.3, 0, 1.1, 'stone', adobe); B(9, 26, 15, 26.8, 0, 1.1, 'stone', adobe); B(-2.5, 24, 2.5, 24.8, 0, 1.1, 'stone', adobe); B(-31, 3.5, -30.2, 7, 0, 1.1, 'stone', adobe); B(30.2, 3.5, 31, 7, 0, 1.1, 'stone', adobe);
  return { solids, windows, spawns: at([[-29, -22, 0], [30, -22, 0], [0, -30, 3.3], [-18, -30, 3.3], [18, -30, 3.3], [0, -28, 0], [-28, 27, 0], [28, 27, 0], [0, 28.5, 0], [-22, 11, 0], [22, 11, 0], [-29.5, -6, 0], [29.5, -6, 0], [0, 21, 0], [15, 21, 0], [-15.5, 20, 0]]),
    pickups: at([[2.4, -5, 4, 'rk'], [-23.5, 12, 3.3, 'rk'], [0, -26, 0, 'rk'], [-1, 11, 0, 'hp'], [23.5, 12, 3.3, 'hp'], [0, 0, 0, 'hp'], [18, -25.5, 3.3, 'hp'], [-29.5, 21, 0, 'hp']]) };
}

// ---------- Base Glaciar: estación polar bajo la aurora ----------
function glaciar() {
  const { solids, windows, B, crate, contX, contZ, wallX, wallZ, stairs } = kit(), hielo = 0xa9dcec, nieve = 0xf2f7fa, rojo = 0xd2452f, naranja = 0xf08a2c, azul = 0x2b5d86, peld = [0xc9d6dc, 0x9fb4be];
  const ice = (x0, z0, x1, z1, h, y = 0) => B(x0, z0, x1, z1, y, y + h, 'stone', hielo);
  // Módulo sobre patas: piso a 2 m, se pelea también por debajo
  const modulo = (x0, z0, x1, z1, c, doorsX, doorsZ) => {
    for (const x of [x0 + 0.4, x1 - 1]) for (const z of [z0 + 0.4, z1 - 1]) B(x, z, x + 0.6, z + 0.6, 0, 2.2, 'metal', 0x55646e);
    B(x0, z0, x1, z1, 2.2, 2.5, 'metal', 0x55646e);
    wallX(x0, x1, z0 + 0.2, 2.5, 5.2, c, doorsX); wallX(x0, x1, z1 - 0.2, 2.5, 5.2, c, doorsX); wallZ(z0, z1, x0 + 0.2, 2.5, 5.2, c, doorsZ); wallZ(z0, z1, x1 - 0.2, 2.5, 5.2, c, doorsZ);
    B(x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2, 5.2, 5.5, 'metal', nieve);
  };
  // Laboratorio central y dos dormitorios, unidos por puentes
  modulo(-6, -5, 6, 5, rojo, [[-4.6, -2.8, 2.1, 1.1], [-1.4, 1.4], [2.8, 4.6, 2.1, 1.1]], [[-1.4, 1.4]]);
  modulo(-27, -5, -17, 5, naranja, [[-23.4, -20.6]], [[-3.9, -2.1, 2.1, 1.1], [-1.4, 1.4]]); modulo(17, -5, 27, 5, azul, [[20.6, 23.4]], [[-1.4, 1.4], [2.1, 3.9, 2.1, 1.1]]);
  for (const s of [-1, 1]) { const a = s < 0 ? -17 : 6, b = a + 11; B(a, -1.5, b, 1.5, 2.2, 2.5, 'metal', 0x7c8b94); B(a + 0.4, -1.5, b - 0.4, -1.38, 2.5, 3.4, 'rail', 0x39454d); B(a + 0.4, 1.38, b - 0.4, 1.5, 2.5, 3.4, 'rail', 0x39454d); }
  for (const [x, w] of [[0, 1.6], [-22, 1.6], [22, 1.6]]) { stairs('z', 10, x - w, x + w, -1, 0, 5, peld); stairs('z', -10, x - w, x + w, 1, 0, 5, peld); }
  crate(3.8, 2.8, 2.5, 1.1); crate(-4, -2.8, 2.5); crate(-25, 3.2, 2.5, 1.1); crate(25, -3.2, 2.5, 1.1);
  // A la azotea del laboratorio se sube por fuera, a la vista de todos
  stairs('x', 13, -7.2, -5.2, -1, 0, 11, peld); crate(-3.5, 3, 5.5); B(-5.8, -5, 1.8, -4.7, 5.5, 6.45, 'metal', nieve); B(-6, 4.7, 6, 5, 5.5, 6.45, 'metal', nieve);
  // Glaciar del norte en dos alturas
  B(-32, -32, 32, -22, -1, 3, 'stone', nieve); B(-32, -32, -14, -27, 3, 5.5, 'stone', hielo); B(14, -32, 32, -27, 3, 5.5, 'stone', hielo);
  for (const x of [-27, -9, 9, 27]) stairs('z', -16, x - 2, x + 2, -1, 0, 6, [nieve, hielo]);
  stairs('x', -9, -32, -28.5, -1, 3, 5, [nieve, hielo]); stairs('x', 9, -32, -28.5, 1, 3, 5, [nieve, hielo]);
  for (const x of [-18, 0, 18]) ice(x - 2.6, -22.5, x + 2.6, -22, 0.95, 3);
  ice(-3, -29, -1, -27, 2.4, 3); ice(3, -26.5, 5, -25, 1.3, 3); ice(-20, -25.8, -18, -24.4, 1.3, 3); ice(18, -25.8, 20, -24.4, 1.3, 3); ice(-24, -29, -22, -27.2, 1, 5.5); ice(22, -29, 24, -27.2, 1, 5.5);
  // Bloques de hielo y suministros en el lago helado
  for (const [x, z, w, d, h] of [[-12, 8, 4, 2.4, 2.6], [12, 9, 2.6, 4, 3.2], [-7, 16, 2.4, 4, 3], [8, 18, 4.4, 2.2, 2.2], [-16, 19, 3, 3, 3.6], [18, 16, 3.4, 2.4, 2.8], [-26, 14, 4, 2.6, 2.4], [27, 12, 2.6, 4, 2.8], [-12.5, -10, 2.6, 2.4, 2.4], [14.5, -10, 2.4, 2.6, 2.6], [0, -15.5, 4.6, 1.6, 2], [2, 25, 4, 1.6, 1.2], [-9, 26, 3, 1.4, 1.2], [14, 26, 4, 1.4, 1.2], [-29.5, -11, 2.4, 2.4, 2.4], [29.5, -11, 2.4, 2.4, 2.4]]) ice(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h);
  contX(-23, 21, rojo); contZ(23, 22, naranja); crate(-19.4, 21.3); crate(20.5, 21); crate(-3.5, 13.5); crate(5, 13, 0, 1.1); crate(-15, 4, 0, 1.1); crate(15.5, 4); crate(-11.5, -4.5); crate(-30, 5); crate(30, 5); crate(0, 0); crate(-20.5, -1.5, 0, 1.1); crate(20.5, 1.5, 0, 1.1);
  return { solids, windows, spawns: at([[-29, -30, 5.5], [29, -30, 5.5], [-6, -30, 3], [6, -24.5, 3], [-29, 27, 0], [29, 27, 0], [0, 28.5, 0], [0, 21, 0], [-30, 0, 0], [30, 0, 0], [-22, 2.5, 2.5], [22, -2.5, 2.5], [-17, -12, 0], [19, -13, 0], [-12, 22, 0], [12, 21.5, 0]]),
    pickups: at([[0, 0, 5.5, 'rk'], [-29, -25, 3, 'rk'], [22, 0, 2.5, 'rk'], [0, 2.8, 2.5, 'hp'], [29, -25, 3, 'hp'], [-22, 0, 2.5, 'hp'], [-27, 23.5, 0, 'hp'], [27, 17.5, 0, 'hp']]) };
}

// ---------- Combate Naval de Iquique, 21 de mayo de 1879: el instante del espolonazo ----------
function iquique() {
  const { solids, windows, B, crate, wallX, wallZ, stairs } = kit(), casco = 0x2b2622, tabla = 0xb98d58, banda = 0xe9dfc6, hierro = 0x4b4f52, soga = [0x8a6a44, 0x7a5c3a];
  const puntal = (x, z, y0, y1, r = 0.4, c = 0xa87a48) => B(x - r, z - r, x + r, z + r, y0, y1, 'wood', c), canon = (x, z, y, s) => { B(x - 0.35, z - 0.9, x + 0.35, z + 0.9, y, y + 0.95, 'metal', 0x26292b); B(x - 0.17, s < 0 ? z - 1.9 : z + 0.9, x + 0.17, s < 0 ? z - 0.9 : z + 1.9, y + 0.55, y + 0.9, 'metal', 0x26292b); };
  // Corbeta Esmeralda: batería abajo (1 m) y cubierta (4 m), con castillo y toldilla
  B(-20, 5, 20, 15, 0, 1, 'wood', casco);
  const portas = [-18, -13, -8, 7, 12, 17].map(x => [x - 0.8, x + 0.8, 2, 0.9]);
  for (const z of [5.2, 14.8]) { wallX(-20, 20, z, 1, 3.7, banda, portas, 'wood'); }
  for (const x of [-19.8, 19.8]) wallZ(5, 15, x, 1, 3.7, casco, [[8.5, 11.5]], 'wood');
  B(-20, 5, 20, 8, 3.7, 4, 'wood', tabla); B(-20, 12, 20, 15, 3.7, 4, 'wood', tabla); for (const [a, b] of [[-20, -12], [-6, 6], [12, 20]]) B(a, 8, b, 12, 3.7, 4, 'wood', tabla);
  stairs('x', -12, 8, 12, 1, 1, 6, soga); stairs('x', 12, 8, 12, -1, 1, 6, soga);
  for (const [z, g] of [[5, [-2, 2]], [14.75, [-3, 2]]]) for (const [a, b] of [[-14, -10.5], [-9, g[0]], [g[1], 9], [10.5, 14]]) B(a, z, b, z + 0.25, 4, 4.95, 'wood', casco);
  B(-20, 5, -14, 15, 4, 5.5, 'wood', 0xa67c4c); B(14, 5, 20, 15, 4, 5.5, 'wood', 0xa67c4c);
  for (const z of [6, 12]) { stairs('x', -11, z, z + 2, -1, 4, 3, soga); stairs('x', 11, z, z + 2, 1, 4, 3, soga); }
  B(-20, 5, -19.7, 15, 5.5, 6.4, 'rail', casco); B(19.7, 5, 20, 15, 5.5, 6.4, 'rail', casco);
  puntal(-4.4, 10, 4, 22); puntal(4.4, 10, 4, 25); puntal(16.5, 10, 5.5, 20, 0.35); B(-0.8, 9.2, 0.8, 10.8, 4, 8.5, 'metal', 0x1f2224);
  for (const x of [-17, 17]) { canon(x, 6.9, 5.5, -1); canon(x, 13.1, 5.5, 1); } for (const x of [-13, 12]) { canon(x, 6.9, 1, -1); canon(x, 13.1, 1, 1); }
  crate(-3, 7.2, 1, 1.1); crate(2, 13, 1, 1.2); crate(0.4, 13.1, 1, 1.1); crate(-15, 9, 5.5, 1.1); crate(2.2, 7.4, 4, 1);
  // Monitor Huáscar, con el espolón clavado en la banda
  B(-5, -30, 5, 2, 0, 2.5, 'metal', hierro); B(-3.4, 2, 3.4, 5, 0, 2.5, 'metal', hierro); stairs('z', 2, -2, 2, 1, 2.5, 3, soga);
  B(-2.6, -10.6, 2.6, -5.4, 2.5, 4.9, 'metal', 0x6b7072); for (const x of [-1.1, 0.7]) B(x, -5.4, x + 0.4, -2.6, 3.4, 3.8, 'metal', 0x26292b); crate(-3.3, -10, 2.5, 1.3); // torre Coles
  B(-1.5, -16, 1.5, -13.5, 2.5, 5.3, 'metal', 0x5c6163); B(-1, -20.5, 1, -18.5, 2.5, 9, 'metal', 0x1f2224); puntal(0, -12.2, 2.5, 19, 0.35);
  wallX(-3, 3, -28.8, 2.5, 5.2, 0x7d5a3a, [[-1.3, 1.3]], 'wood'); wallX(-3, 3, -23.2, 2.5, 5.2, 0x7d5a3a, [[-1.3, 1.3]], 'wood'); wallZ(-29, -23, -2.8, 2.5, 5.2, 0x7d5a3a, [[-27, -25, 2.1, 1.1]], 'wood'); wallZ(-29, -23, 2.8, 2.5, 5.2, 0x7d5a3a, [], 'wood');
  B(-3, -29, 3, -23, 5.2, 5.5, 'wood', tabla); stairs('z', -18, 3, 5, -1, 2.5, 6, soga);
  for (const x of [-5, 4.85]) for (const [a, b] of [[-30, -23], [-16, -13], [-7, 1]]) B(x, a, x + 0.15, b, 2.5, 3.4, 'rail', 0x2b2e30);
  // Restos y escalas para volver a trepar desde el agua
  for (const [f, d] of [[-10, 1], [10, -1]]) stairs('x', f, -12, -9, d, 0, 5, soga);
  stairs('x', -8, 15, 17, 1, 0, 8, soga); stairs('x', -22, 8, 12, 1, 0, 2, soga); stairs('x', 22, 8, 12, -1, 0, 2, soga);
  // Lanchones salitreros con sacos y cajones, unidos por tablones
  for (const s of [-1, 1]) {
    const m = (a, z0, b, z1, ...r) => B(Math.min(a * s, b * s), z0, Math.max(a * s, b * s), z1, ...r);
    m(14, -24, 30, -12, 0, 1, 'wood', 0x6f5236); m(24, -12, 28, 8, 0, 1, 'wood', 0x7f6040); m(22, 8, 28, 12, 0, 1, 'wood', 0x7f6040); m(10, -16, 14, -13, 0, 1, 'wood', 0x7f6040); m(9, -13, 11, -12, 0, 1, 'wood', 0x7f6040);
    stairs('z', -10, Math.min(16 * s, 20 * s), Math.max(16 * s, 20 * s), -1, 0, 2, soga);
    m(17, -20.5, 21, -18, 1, 3.6, 'wood', 0xcbb68a); m(24, -17, 26.5, -14, 1, 3.2, 'wood', 0xcbb68a); m(16, -15, 18.4, -13.4, 1, 2.2, 'wood', 0xcbb68a); crate(23 * s, -22, 1); crate(28.4 * s, -20.5, 1); crate(28.2 * s, -19, 1, 1.1); crate(26 * s, -5, 1, 1.1); crate(27.2 * s, 2.5, 1, 1.2);
    m(12, -4, 17.5, -1.8, 0, 1.4, 'wood', 0xe9dfc6); m(18, 20, 23, 22.4, 0, 1.4, 'wood', 0xe9dfc6); // botes
  }
  // Muelle de pasajeros y roqueríos de la isla
  B(20, 24, 32, 30, 0, 3, 'wood', 0x86633f); stairs('x', 14, 25, 28, 1, 0, 6, soga); crate(28, 26, 3); crate(29.5, 26.2, 3, 1.1); crate(23, 28.8, 3, 1.1);
  B(-32, 22, -21, 30, 0, 1, 'stone', 0x8b7a63); B(-32, 25, -25, 30, 1, 2, 'stone', 0x9b8a70); stairs('x', -23, 26, 29, -1, 1, 2, [0x8b7a63, 0x9b8a70]); stairs('x', -19, 25, 28, -1, 0, 2, [0x8b7a63]); B(-22.8, 22.2, -21.2, 23.8, 1, 3.2, 'stone', 0x7a6a55); B(-9, 23, -4, 26, 0, 2, 'stone', 0x7a6a55); B(5, 21, 8, 23.5, 0, 1.8, 'stone', 0x7a6a55);
  return { solids, windows, water: true, spawns: at([[-17, 10, 5.5], [18.5, 10, 5.5], [-16.5, 10, 1], [16.5, 10, 1], [0, -27, 2.5], [-3.8, -20, 2.5], [-29, -22.5, 1], [29, -22.5, 1], [-15.2, -22, 1], [15.2, -22, 1], [30, 28.5, 3], [-30, 27.5, 2], [-26, 0, 1], [25, 0, 1], [-21.6, 29.4, 1], [22.5, 26, 3]]),
    pickups: at([[0, -26, 5.5, 'rk'], [0, 7, 1, 'rk'], [-27, 23.5, 1, 'rk'], [0, 12.2, 4, 'hp'], [0, -3.5, 2.5, 'hp'], [-22.5, -16, 1, 'hp'], [22.5, -16, 1, 'hp'], [25.5, 28, 3, 'hp']]) };
}

// ---------- Puente Alto: el barrio bajo el viaducto, con la cordillera nevada al fondo ----------
// Sitios que comparten el choque y el decorado. Puesto: [x, z, color]; árbol: [x, z, color]
const TOLDOS = [0xd8432f, 0x2f78b8, 0xf0b62e, 0x3f9a5c, 0xe87a2c];
export const BARRIO = {
  puestos: [8, 14].flatMap((x, f) => [-11, -7, -3, 1, 5].map((z, i) => [x, z, TOLDOS[(i + f * 2) % 5]])),
  arboles: [[-16.5, -10.5, 0xf2b3c4], [-9.5, -4.5, 0x6f9a4a], [-17.5, 1.5, 0x5d8c48], [-6.5, 9.5, 0xf5c3cf], [3.5, 8.5, 0x7fa650], [4.5, -5.5, 0xf2b3c4], [-9.5, 18.5, 0x6f9a4a], [15.5, 28.5, 0x5d8c48], [30.5, 22.5, 0xf5c3cf]],
  autos: [[7, 25, 0x1d2023, 1], [23, 24, 0x9c2f2a, 0], [21, -16, 0xd9d6cc, 0], [-19, -19.5, 0x2f5f8c, 0]], // el último dato marca al colectivo
};
function puenteAlto() {
  const { solids, windows, B, crate, wallX, wallZ, stairs } = kit(), horm = 0xc2bcae, crema = 0xf0e2c4, acero = 0x46525a, peld = [0xb3aea2, 0x9d988d];
  // Viaducto: andén a 5 m, con la vía justo detrás del límite de juego
  B(-32, -32, 32, -25, 4.2, 5, 'stone', horm);
  for (const x of [-27, -18, 18, 27]) B(x - 1, -30, x + 1, -27.4, 0, 4.2, 'stone', 0xa9a498);
  for (const s of [-1, 1]) {
    const m = (a, z0, b, z1, ...r) => B(Math.min(a * s, b * s), z0, Math.max(a * s, b * s), z1, ...r);
    stairs('x', 4 * s, -25, -22, s, 0, 10, peld); m(14, -25, 17.12, -21.88, 4.7, 5, 'stone', horm); m(14, -22, 17, -21.88, 5, 5.95, 'rail', acero); m(17, -25, 17.12, -21.88, 5, 5.95, 'rail', acero);
    m(7.5, -25.4, 13, -25, 5, 5.95, 'stone', crema); m(3, -25.07, 7.5, -25, 5, 5.95, 'rail', acero); m(17.2, -25.4, 20.4, -25, 5, 5.95, 'stone', crema); m(24.5, -25.4, 28, -25, 5, 5.95, 'stone', crema);
    for (const x of [4, 12]) m(x - 0.3, -28.9, x + 0.3, -28.3, 5, 8.4, 'metal', acero);
    m(6.5, -28.9, 9.5, -28.2, 5, 5.5, 'wood', 0xb07a45); m(20, -29.5, 21.6, -28, 5, 6.3, 'metal', 0x5f7d8a); crate(26.5 * s, -27.5, 5); crate(27.9 * s, -27.3, 5, 1.1); m(23.4, -31.9, 24.6, -30.4, 5, 6.9, 'metal', 0xb9b4a8);
  }
  B(-1.6, -28, 1.6, -25.2, 5, 7.8, 'metal', 0x6f8f98); B(13, -31.9, 14.4, -31, 5, 7, 'metal', 0xc8402b); B(-15, -32, 15, -25.4, 8.4, 8.5, 'flat', 0xdedbd0);
  // Boletería bajo el andén
  wallX(-8, 8, -25.2, 0, 4.2, crema, [[-2, 2]], 'stone'); for (const x of [-7.8, 7.8]) wallZ(-32, -25.4, x, 0, 4.2, crema, [[-30.5, -27.5]], 'stone');
  for (const x of [-4, 0, 4]) B(x - 0.07, -28.6, x + 0.07, -27.2, 0, 1, 'metal', 0x9aa5a8); B(3.4, -31.9, 7.4, -30.6, 0, 2.4, 'wood', 0x2f7f86);
  // Blocks de cuatro pisos con pasaje abajo, callejón detrás y escalera por fuera
  const block = (x0, z0, x1, z1, p0, p1, c) => { B(x0, z0, x1, p0, 0, 2.5, 'stone', c); B(x0, p1, x1, z1, 0, 2.5, 'stone', c); B(x0, z0, x1, z1, 2.5, 10, 'stone', c); };
  const torre = (f, s, za, d) => {
    const X = (a, b) => [Math.min(f + a * s, f + b * s), Math.max(f + a * s, f + b * s)], box = (a, b, z0, z1, ...r) => B(X(a, b)[0], Math.min(z0, z1), X(a, b)[1], Math.max(z0, z1), ...r);
    for (const y of [0, 5]) { stairs('z', za, ...X(2, 4), d, y, 5, peld); stairs('z', za + 5 * d, ...X(0, 2), -d, y + 2.5, 5, peld); }
    for (const [y, a, z] of [[2.5, za + 5 * d, za + 7 * d], [5, za - 2 * d, za], [7.5, za + 5 * d, za + 7 * d], [10, za - 2 * d, za]]) {
      box(0, 4.12, a, z, y - 0.3, y, 'stone', horm); box(4, 4.12, a, z, y, y + 0.95, 'rail', acero);
      const e = z === za ? a : z, k = z === za ? -d : d; if (y !== 5) box(0, 4, e, e + 0.12 * k, y, y + 0.95, 'rail', acero);
    }
  };
  block(-30, -14, -24, 5, -12, -9, 0xe3b27c); torre(-24, 1, -6, 1);
  block(24, -14, 30, 5, 1, 4, 0xd98f78); torre(24, -1, -1, -1);
  for (const [s, t] of [[-1, -7], [1, 0]]) {
    const m = (a, z0, b, z1, ...r) => B(Math.min(a * s, b * s), z0, Math.max(a * s, b * s), z1, ...r);
    for (const [a, b] of [[-13.5, t - 2.5], [t + 2.5, 4.5]]) if (b - a > 2) m(24, a, 24.3, b, 10, 10.95, 'stone', crema); m(24, -14, 30, -13.7, 10, 10.95, 'stone', crema); m(29.7, -9, 30, -1, 10, 10.95, 'stone', crema);
    m(26, t - 5.2, 28, t - 3.2, 10, 12.1, 'metal', 0x8d9aa0); m(25.6, t + 3.2, 27.4, t + 4.6, 10, 11.4, 'wood', 0xb07a45); crate(28.6 * s, t + 0.4, 10, 1.1);
  }
  // Pasarela del block al andén; al otro lado se baja al techo del almacén
  B(-23.15, -25, -20.85, -8, 4.7, 5, 'metal', acero); for (const x of [-23.15, -21]) B(x, -25, x + 0.15, -8, 5, 5.95, 'rail', acero);
  B(-23, -18.2, -22, -17, 5, 6.2, 'wood', 0x2f7f86); B(-22, -13, -21, -11.8, 5, 6.2, 'wood', 0x2f7f86); B(-24, -8.12, -23.15, -8, 5, 5.95, 'rail', acero); B(-20.85, -8.12, -20, -8, 5, 5.95, 'rail', acero);
  B(21.88, 1, 24, 5, 4.7, 5, 'stone', horm); B(21.88, 1, 22, 5, 5, 5.95, 'rail', acero); B(20, 1, 21.88, 1.12, 5, 5.95, 'rail', acero); stairs('z', 9, 22, 24, -1, 3, 4, peld);
  // Almacén de barrio
  wallX(18, 28, 9.2, 0, 2.7, 0x3f8f9a, [[19.4, 21.6], [24, 26.4, 2.1, 1.1]], 'stone'); wallX(18, 28, 17.8, 0, 2.7, 0x3f8f9a, [[18.8, 21.2]], 'stone');
  wallZ(9, 18, 18.2, 0, 2.7, 0x3f8f9a, [[11, 13.2], [14.6, 16.8, 2.1, 1.1]], 'stone'); wallZ(9, 18, 27.8, 0, 2.7, 0x3f8f9a, [[11.8, 14.2]], 'stone'); B(17.7, 8.8, 28.3, 18, 2.7, 3, 'wood', 0xc9b79a);
  stairs('x', 28, 18, 20, -1, 0, 6, peld); B(23.9, 15.2, 27.5, 15.9, 0, 1.05, 'wood', 0x9a6a3f); B(22, 12, 22.6, 15, 0, 1.9, 'wood', 0x9a6a3f); B(25, 11, 26.8, 12.8, 3, 4.7, 'metal', 0x2f5f8c); B(17.7, 10.4, 18, 16.6, 3, 3.95, 'wood', 0xe0532f); crate(20, 15.5, 3, 1.2);
  // Feria libre: dos filas de puestos con el pasillo al medio
  for (const [x, z, c] of BARRIO.puestos) { B(x, z, x + 2, z + 3, 0, 0.95, 'wood', 0x9b7146); B(x - 0.6, z - 0.35, x + 2.6, z + 3.35, 2.9, 3, 'flat', c); }
  crate(12, -8.6, 0, 0.9); crate(12.2, 3, 0, 0.9); crate(18.2, -8); crate(18, 3.6, 0, 1.1); crate(6.4, 2.4, 0, 1.1); crate(12, 10.5);
  // Plaza: glorieta, quiosco, jardineras, árboles y juegos
  B(-6, -4, 1, 3, 0, 0.5, 'stone', 0xc99f7c); B(-5, -3, 0, 2, 0.5, 1, 'stone', 0xdcb792); for (const x of [-5, -0.35]) for (const z of [-3, 1.65]) B(x, z, x + 0.35, z + 0.35, 1, 3.9, 'metal', 0x2d5d4c); B(-5.5, -3.5, 0.5, 2.5, 3.9, 4.1, 'metal', 0xb8402e);
  B(0, -11.4, 3, -9, 0, 2.6, 'metal', 0x2d6a55); B(-16, -9, -11, -6.6, 0, 0.5, 'stone', crema); B(-4, 6, 1, 8, 0, 0.5, 'stone', crema); B(-13, -1, -10.8, 1.2, 0, 1.2, 'stone', 0x7f9bb0);
  for (const [x, z] of BARRIO.arboles) B(x - 0.24, z - 0.24, x + 0.24, z + 0.24, 0, 3.4, 'wood', 0x6d4f38);
  stairs('x', -19, 6, 8, 1, 0, 3, [0xe9a92c, 0xd8432f]); B(-16, 6, -14, 8, 0, 1.5, 'wood', 0x2f78b8); B(-12, 10, -9, 10.5, 0, 0.6, 'wood', 0xe9a92c);
  // Avenida: micro, paradero y autos
  B(-10, -20, 1, -17.4, 0.35, 3.1, 'flat', 0xf1efe8); B(-12, -12.3, -7, -12.1, 0, 2.4, 'metal', 0x8fb4bd); B(-12.2, -14, -6.8, -12, 2.5, 2.62, 'flat', 0x2f7f86); B(-11, -13, -8, -12.5, 0, 0.5, 'wood', 0xb07a45);
  for (const [x, z, c] of BARRIO.autos) { B(x - 2.1, z - 0.9, x + 2.1, z + 0.9, 0.25, 0.95, 'flat', c); B(x - 1.1, z - 0.8, x + 1.3, z + 0.8, 0.95, 1.5, 'flat', c); }
  crate(12, -15.4); crate(29, -18.5); crate(-30, -18); crate(-28.6, -18.2, 0, 1.1); crate(8.2, -19);
  // Multicancha: la reja frena los cuerpos, no las balas; las graderías miran a los arcos
  for (const [a, z, c, d] of [[-32, 13, -21, 13.07], [-17, 13, -12, 13.07], [-12.07, 13, -12, 19], [-12.07, 23, -12, 30.6]]) B(a, z, c, d, 0, 3, 'none', 0);
  stairs('z', 17, -30, -22, -1, 0, 3, [0xd9c9a8, 0xc7b693]); B(-22.6, 21.4, -20.4, 22.6, 0, 1.2, 'stone', 0x3a6ea5); B(-28, 26, -25, 26.8, 0, 1.1, 'wood', 0xe9a92c); B(-17.4, 17, -16.6, 20, 0, 1.1, 'wood', 0xe9a92c); crate(-16, 27.4);
  // Muros pintados y cosas de la calle al sur
  B(-8, 14, -2, 14.4, 0, 3, 'stone', crema); B(13, 20, 13.4, 26, 0, 2.7, 'stone', crema); B(2.4, 14.4, 4.4, 15.6, 0, 1.1, 'metal', 0xe0532f); B(-9, 25.4, -7, 26.6, 0, 1.3, 'metal', 0x3f7a52); crate(-4, 24.5); crate(2.6, 24.6, 0, 1.1); crate(10, 15.5); crate(18, 27.5); crate(28, 26); crate(28.3, 27.4, 0, 1.1); crate(30.3, 11); crate(-30.6, 9.4); crate(-25, 9); crate(-19.5, 10.5, 0, 1.1);
  return { solids, windows, spawns: at([[-29.5, -30.5, 5], [30, -30.5, 5], [-10.5, -30.5, 5], [10.5, -30.5, 5], [-27, -1, 10], [27, 2, 10], [-22, -28, 0], [22, -28, 0], [-5.5, -27, 0], [-31, 0, 0], [31, -6, 0], [-29, 28.5, 0], [29.5, 29, 0], [0, 28.5, 0], [0, 21, 0], [-15, 23.5, 0], [20, 21.5, 0], [30.5, 17, 0]]),
    pickups: at([[-2.5, -0.5, 1, 'rk'], [27, -11, 10, 'rk'], [-24, 24, 0, 'rk'], [-27, 3, 10, 'hp'], [0, -30, 0, 'hp'], [-5.5, -30.5, 5, 'hp'], [25.5, 13.5, 0, 'hp'], [12, -3.5, 0, 'hp']]),
    zones: [[-26.5, 21.5], [-4.5, -8.5], [16.5, 20.5]].map(([x, z]) => ({ x, y: 0, z })) }; // Dominio: multicancha, plaza y almacén; las automáticas caían todas en la avenida
}

export const MAPS = [
  { name: 'Puerto', line: 'Contenedores, terrazas y micros al atardecer' },
  { name: 'Varadero', line: 'Barcos encallados bajo la luna', build: varadero },
  { name: 'Salitrera', line: 'Un pueblo fantasma en pleno desierto', build: salitrera },
  { name: 'Glaciar', line: 'Una base polar bajo la aurora', build: glaciar },
  { name: 'Combate Naval de Iquique', line: 'La Esmeralda y el Huáscar, 21 de mayo de 1879', build: iquique },
  { name: 'Puente Alto', line: 'Feria, blocks y metro al pie de la cordillera', build: puenteAlto },
  { name: 'Palafitos', line: 'Casas sobre el agua, lluvia fina y bruma en Chiloé', build: () => palafitos(kit()) },
  { name: 'La Mina', line: 'Galerías de cobre, faroles y una caverna enorme', build: () => mina(kit()) },
];
