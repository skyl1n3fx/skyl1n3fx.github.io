// Palafitos: una caleta de Chiloé. El agua frena (0 m), la calle va a 2,5 m, los balcones a 5,5 m y el campanario a 9 m.
const at = l => l.map(([x, z, y, type]) => ({ x, y, z, type }));

export function palafitos({ solids, windows, B, crate, wallX, wallZ, stairs }) {
  const tabla = 0xa08a6c, tablon = 0x8a7558, gris = 0x7a7064, palo = 0x5d4a38, pasto = 0x6f9a4a, blanco = 0xf2ecdc, peld = [0xa58c68, 0x8f7755], casas = [], botes = [];
  const deck = (x0, z0, x1, z1, y = 2.5, c = tabla) => B(x0, z0, x1, z1, y - 0.3, y, 'wood', c), V = [2.1, 1.1];
  const poste = (x, z, y0, y1, r = 0.17, c = palo) => B(x - r, z - r, x + r, z + r, y0, y1, 'wood', c);
  const pilotes = (xs, zs, y = 2.2) => { for (const x of xs) for (const z of zs) poste(x, z, -2, y); };
  const ralX = (x0, x1, z, y) => B(x0, z - 0.06, x1, z + 0.06, y, y + 0.95, 'rail', palo), ralZ = (z0, z1, x, y) => B(x - 0.06, z0, x + 0.06, z1, y, y + 0.95, 'rail', palo);
  // Techo a dos aguas: se camina por él en gradas de medio metro; lo que se ve es la pendiente lisa
  const techo = (x0, z0, x1, z1, y, eje, color, n = 4) => {
    for (let i = 0; i < n; i++) eje === 'x' ? B(x0, z0 + i, x1, z1 - i, i ? y + i * 0.5 - 0.5 : y - 0.3, y + i * 0.5, 'techo', color) : B(x0 + i, z0, x1 - i, z1, i ? y + i * 0.5 - 0.5 : y - 0.3, y + i * 0.5, 'techo', color);
    casas.push({ x0, z0, x1, z1, y, eje, color });
  };
  // Un piso de casa: muros de tejuela. Cada lado recibe sus huecos: [desde, hasta] es puerta y con ...V, ventana
  const piso = (x0, z0, x1, z1, y, c, n, s, o, e, h = 2.7) => {
    wallX(x0, x1, z0 + 0.2, y, y + h, c, n, 'tejuela'); wallX(x0, x1, z1 - 0.2, y, y + h, c, s, 'tejuela'); wallZ(z0, z1, x0 + 0.2, y, y + h, c, o, 'tejuela'); wallZ(z0, z1, x1 - 0.2, y, y + h, c, e, 'tejuela');
  };

  // Costa norte con la explanada de la iglesia
  B(-32, -32, 32, -18, -1, 2.5, 'sand', pasto); B(-8, -18, 8, -12, -1, 2.5, 'stone', 0xb8b2a2);
  stairs('x', -13, -17, -14, 1, 0, 5, peld); stairs('x', 13, -17, -14, -1, 0, 5, peld);

  // Iglesia: nave con tres puertas, dos escalas al techo y por la cumbrera al campanario
  const ama = 0xe8b93a, lila = 0x7d5a9a;
  wallX(-5, 5, -20.2, 2.5, 6.2, ama, [[-1.5, 1.5]], 'tejuela'); wallX(-5, 5, -30.8, 2.5, 6.2, ama, [], 'tejuela');
  for (const x of [-4.8, 4.8]) wallZ(-31, -20, x, 2.5, 6.2, ama, [[-29.2, -27.6, 2.4, 1.1], [-24, -21.6]], 'tejuela');
  techo(-5, -31, 5, -20, 6.5, 'z', 0x8c3f34, 5);
  stairs('z', -30, 5, 7, 1, 2.5, 8, peld); stairs('z', -30, -7, -5, 1, 2.5, 8, peld);
  for (const s of [5, -7]) { deck(s, -22, s + 2, -20, 6.5); for (const z of [-21.7, -20.3]) poste(s < 0 ? s + 0.2 : s + 1.8, z, 2.5, 6.2); }
  for (const x of [-2.5, 2.5]) B(x - 0.5, -15, x + 0.5, -14, 2.5, 5.7, 'tejuela', blanco); for (const x of [-2.5, 2.5]) B(x - 0.5, -20, x + 0.5, -19, 2.5, 5.7, 'tejuela', blanco);
  B(-3, -20, 3, -14, 5.7, 9, 'tejuela', lila);
  for (const x of [-3, 2.4]) for (const z of [-20, -14.6]) B(x, z, x + 0.6, z + 0.6, 9, 11.8, 'tejuela', blanco);
  for (const [a, b] of [[-2.4, -1], [1, 2.4]]) { B(a, -14.25, b, -14, 9, 9.95, 'tejuela', ama); B(a, -20, b, -19.75, 9, 9.95, 'tejuela', ama); } for (const x of [-3, 2.75]) B(x, -19.4, x + 0.25, -14.6, 9, 9.95, 'tejuela', ama);
  B(-3.4, -20.4, 3.4, -13.6, 11.8, 12.2, 'wood', lila);
  for (const z of [-26, -24]) for (const x of [-3.4, 1.4]) B(x, z - 0.3, x + 2, z + 0.3, 2.5, 3.4, 'wood', 0x6f4d30); B(-1.2, -30.2, 1.2, -29.4, 2.5, 3.6, 'wood', blanco);

  // Casas de la costa: la minga, que se muda sobre troncos, y el bodegón de papas. Lomas en las esquinas
  B(-21, -29, -13, -22, 2.5, 3, 'wood', tablon); piso(-21, -29, -13, -22, 3, 0x3f9a8c, [[-18, -16, ...V]], [[-18.2, -15.8]], [[-27, -25]], [[-26.5, -24.5]]); techo(-21, -29, -13, -22, 6, 'x', 0x7b3f35);
  B(-32, -32, -24, -27, 2.5, 4.5, 'sand', 0x64903f); stairs('z', -23, -30, -27, -1, 2.5, 4, [0x8f8a72, 0x7c785f]);
  B(20, -32, 32, -26, 2.5, 5, 'sand', 0x64903f); stairs('z', -21, 24, 27, -1, 2.5, 5, [0x8f8a72, 0x7c785f]);
  B(10, -30, 14, -27, 2.5, 4.6, 'wood', 0xc9a85a); crate(15, -28, 2.5); crate(15.2, -26.4, 2.5, 1.1); crate(29, -28, 5); crate(22, -29.5, 5, 1.1); B(10, -22.4, 17, -21.8, 2.5, 3.5, 'stone', 0x8d8a80); B(-12, -20.6, -9.6, -20, 2.5, 3.5, 'stone', 0x8d8a80);
  crate(29.6, -21, 2.5); crate(-30, -20.4, 2.5); crate(-28.7, -20.2, 2.5, 1.1);

  // Las dos hileras de palafitos. s: -1 oeste, 1 este
  const lado = (s, col) => {
    const X = (a, b) => (s < 0 ? [a, b] : [-b, -a]), box = (a, z0, b, z1, ...r) => { const [p, q] = X(a, b); B(p, z0, q, z1, ...r); }, dk = (a, z0, b, z1, y, c) => { const [p, q] = X(a, b); deck(p, z0, q, z1, y, c); };
    const cs = (z0, z1, y, c, n, su, at, fr) => { const [p, q] = X(-31, -23), m = l => l.map(([a, b, ...r]) => (s < 0 ? [a, b, ...r] : [-b, -a, ...r])).sort((a, b) => a[0] - b[0]); piso(p, z0, q, z1, y, c, m(n), m(su), s < 0 ? at : fr, s < 0 ? fr : at); };
    dk(-31, -18, -23, 19, 2.5, tablon); dk(-23, -18, -19, 19);
    pilotes([-30.5, -25.5, -19.5].map(x => -s * x), [-16.5, -10.5, -4.5, 1.5, 7.5, 12.5, 18.5]);
    // Casa norte, casa alta y casa sur
    cs(-14, -7, 2.5, col[0], [[-28, -26]], [[-29, -27]], [[-12, -9, ...V]], [[-13, -11.4, ...V], [-10.4, -8.4]]); { const [p, q] = X(-31, -23); techo(p, -14, q, -7, 5.5, 'x', 0x6d4a3c); }
    cs(-3, 4, 2.5, col[1], [[-28, -26]], [[-26, -24]], [[-1, 2, ...V]], [[-2.2, -0.6, ...V], [1, 3]]); dk(-31, -3, -23, 4, 5.5);
    cs(-3, 4, 5.5, col[1], [[-28.5, -26, ...V]], [[-26, -24]], [[-1, 2, ...V]], [[-0.8, 1.2], [2, 3.2, ...V]]); { const [p, q] = X(-31, -23); techo(p, -3, q, 4, 8.5, 'x', 0x59616a); }
    cs(8, 15, 2.5, col[2], [[-28.4, -26.4]], [[-27, -25]], [[10, 13, ...V]], [[9, 11], [12.2, 13.8, ...V]]); { const [p, q] = X(-31, -23); techo(p, 8, q, 15, 5.5, 'x', 0x7b3f35); }
    // Escala al balcón y balcón corrido a 5,5 m
    stairs('x', 30 * s, 4, 6, -s, 2.5, 6, peld); dk(-24, 4, -23, 8, 5.5); dk(-23, -8, -21, 9, 5.5);
    for (const z of [-7.8, -2.5, 2.5, 8.8]) poste(21.2 * s, z, 2.5, 5.2, 0.13);
    ralZ(-8, -3, 20.97 * s, 5.5); ralZ(3, 9, 20.97 * s, 5.5);
    // Baranda de la calle, con pasos, y trastos
    const e = 18.96 * s; for (const [a, b] of s < 0 ? [[-17, -12], [-9, -6], [-1, 4], [6, 9]] : [[-17, -12], [-9, -5], [-2, 1], [6, 9]]) ralZ(a, b, e, 2.5);
    stairs('x', 14 * s, 10, 13, s, 0, 5, peld); stairs('z', 24, Math.min(20 * s, 22 * s), Math.max(20 * s, 22 * s), -1, 0, 5, peld);
    crate(20 * s, -15, 2.5); crate(22 * s, 6.2, 2.5, 1.1); crate(20 * s, 15, 2.5); crate(20.1 * s, 16.2, 2.5, 1); box(-30.4, -5.6, -28.8, -4.2, 2.5, 3.6, 'wood', 0x6c8a8f); crate(24.2 * s, 17.8, 2.5); crate(29.6 * s, 17, 2.5, 1.1);
    crate(29.8 * s, 2.9, 2.5, 1.1); crate(29.8 * s, 14, 2.5, 1.1); crate(29.9 * s, -13, 2.5, 1.1); crate(29.8 * s, -2, 5.5, 1.1);
    ralZ(15.4, 18.8, 31.02 * s, 2.5); ralX(...X(-30.9, -23.2), 19.02, 2.5);
  };
  lado(-1, [0xd1432f, 0x2f7fb5, 0xeeb02f]); lado(1, [0x3f9c5a, 0xe9792b, 0x46b3b8]);

  // Plataforma del fogón, en medio del canal
  deck(-8, -6, 8, 6); pilotes([-7.5, -2.5, 2.5, 7.5], [-5.5, 0.5, 5.5]);
  for (const x of [-3.7, 3.7]) for (const z of [-3.7, 3.7]) poste(x, z, 2.5, 5.2, 0.2); deck(-4, -4, 4, 4, 5.5, gris);
  B(-0.9, -0.9, 0.9, 0.9, 2.5, 3.2, 'stone', 0x6e6a66); B(-1, -1, 1, 1, 5.5, 6.8, 'metal', 0x55565a); // fogón y campana del humo
  stairs('x', 2, 4, 6, -1, 2.5, 6, peld); stairs('x', -2, -6, -4, 1, 2.5, 6, peld);
  stairs('z', 11, -7, -4, -1, 0, 5, peld); stairs('z', -11, 4, 7, 1, 0, 5, peld);
  crate(-6.8, -1.4, 2.5); crate(6.9, 1, 2.5); crate(6.6, -0.3, 2.5, 1.1); B(-7.4, 1.8, -5.6, 2.8, 2.5, 3.5, 'wood', 0x6c8a8f); crate(3, 3, 5.5, 1.1); crate(-3, -3, 5.5, 1.1);
  ralZ(-6, -5.2, -8.02, 2.5); ralZ(-1.8, 5.8, -8.02, 2.5); ralZ(-5.8, 1.8, 8.02, 2.5);
  // Pasarelas: bajas a cada hilera y a la explanada, alta por encima del fogón
  deck(-19, -5, -8, -2); deck(8, 2, 19, 5); deck(-6, -12, -3, -6); pilotes([-16.5, -12.5], [-3.5]); pilotes([12.5, 16.5], [3.5]); pilotes([-4.5], [-9.5]);
  crate(-13.6, -4.3, 2.5, 1.1); crate(13.6, 4.3, 2.5, 1.1);
  for (const s of [-1, 1]) { B(Math.min(4 * s, 21 * s), -1, Math.max(4 * s, 21 * s), 1, 5.2, 5.5, 'wood', tablon); for (const z of [-1.02, 1.02]) for (const [a, b] of [[5, 11.5], [13.5, 20]]) ralX(Math.min(a * s, b * s), Math.max(a * s, b * s), z, 5.5); for (const x of [9.5, 15.5]) for (const z of [-0.5, 0.5]) poste(x * s, z, -2, 5.2, 0.13); crate(12.5 * s, 0.35 * s, 5.5, 1); }

  // Muelle con pescante, cajones y nasas
  deck(3, 6, 6, 18); pilotes([4.5], [8.5, 12.5, 16.5]); deck(2, 18, 14, 27); pilotes([2.5, 7.5, 13.5], [18.5, 22.5, 26.5]);
  stairs('x', 19, 20, 23, -1, 0, 5, peld); stairs('x', -3, 24, 27, 1, 0, 5, peld);
  B(7.4, 20.6, 10.4, 22.8, 2.5, 4.9, 'tejuela', 0xc8506a); B(7.1, 20.3, 10.7, 23.1, 4.9, 5.1, 'wood', 0x59616a);
  crate(4, 25.6, 2.5); crate(5.4, 25.8, 2.5, 1.1); crate(12.4, 19.4, 2.5); crate(12.5, 25.4, 2.5); crate(12.5, 25.4, 3.8, 1.1); B(3, 19.6, 4.8, 20.8, 2.5, 3.5, 'wood', 0x6c8a8f);
  // Lancha velera atracada, con caseta
  B(24, 20, 28, 29, 0, 1.5, 'bote', 0x2f6f8c); B(24.7, 20.8, 27.3, 23.6, 1.5, 3.8, 'wood', blanco); poste(26, 25, 1.5, 11, 0.16, 0xa87a48); stairs('x', 21, 25, 27, 1, 0, 3, peld); botes.push({ x: 26, z: 24.5, y: 0, L: 10.4, W: 4.5, H: 1.5, color: 0x2f6f8c, eje: 'z', plano: true });
  // Playa de los carpinteros de ribera
  B(-32, 23, -12, 30.6, -1, 0.5, 'sand', 0x9c8f78); B(-32, 25, -14, 30.6, 0.5, 1, 'sand', 0xa99b82);
  B(-28, 27, -20, 29.6, 1, 2.7, 'bote', 0xc98d52); botes.push({ x: -24, z: 28.3, y: 1, L: 8.8, W: 2.9, H: 1.7, color: 0xc98d52, eje: 'x', obra: true }); crate(-16.4, 28.6, 1); crate(-17.8, 26.4, 1, 1.1); B(-31, 25.4, -29, 26.2, 1, 2, 'wood', 0x8a6a44);
  // Botes de pesca: cobijo en el agua y escalón para volver a subir
  for (const [x, z, eje, color] of [[-12.5, 6.6, 'x', 0xd1432f], [-9.5, 17.5, 'z', 0xeeb02f], [12.5, -7.5, 'x', 0x2f7fb5], [-13, -9.5, 'z', 0x3f9c5a], [12, 11.5, 'z', 0xe9792b], [-3, 13.4, 'x', 0x46b3b8], [15.5, 28, 'x', 0xc8506a]]) {
    const L = 4.6, W = 1.9; eje === 'x' ? B(x - L / 2, z - W / 2, x + L / 2, z + W / 2, 0, 1.4, 'bote', color) : B(x - W / 2, z - L / 2, x + W / 2, z + L / 2, 0, 1.4, 'bote', color); botes.push({ x, z, y: 0, L: L + 0.5, W: W + 0.2, H: 1.4, color, eje });
  }
  for (const s of solids) if (s.stair && s.color !== 0x8f8a72 && s.color !== 0x7c785f) s.kind = 'wood';
  return { solids, windows, casas, botes, water: true, spawns: at([[-27, -10.5, 2.5], [27, -10.5, 2.5], [-27, 11.5, 2.5], [27, 11.5, 2.5], [-27, 0.5, 5.5], [27, 0.5, 5.5], [-14.5, 28.5, 1], [0, -22.5, 2.5], [-30.5, -24.5, 2.5], [17.5, -24.5, 2.5], [28, -30, 5], [9, 25, 2.5], [25.5, 17, 2.5], [-25.5, 17, 2.5], [-28, -29.5, 4.5], [0, 21, 0], [-17, -25.5, 3], [30, -17, 2.5], [-10.5, -24, 2.5], [18.5, 28, 0]]),
    pickups: at([[0, -17, 9, 'rk'], [0, 2.5, 5.5, 'rk'], [8.5, 24.5, 2.5, 'rk'], [0, -28, 2.5, 'hp'], [-27, 1.5, 2.5, 'hp'], [27, 1.5, 2.5, 'hp'], [-22, 25.8, 1, 'hp'], [26, -29.5, 5, 'hp']]) };
}
