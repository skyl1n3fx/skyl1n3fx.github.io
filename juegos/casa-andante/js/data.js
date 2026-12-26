// Medidas de la casa, estaciones, regiones y mejoras. Sin DOM: lo usan el anfitrión, los invitados, los bots y las pruebas.
// Coordenadas de la casa: x crece a la derecha, y=0 es el piso de la sala de máquinas y hacia arriba es negativo.
export const VERSION = 1, SIZE = 4, STEP = 1 / 60;
export const GROUND = 170, CROUCH = 72; // del piso inferior al suelo, y cuánto baja al agacharse
export const FY = [0, -150, -300, -450], FX = [[-360, 360], [-380, 380], [-310, 310], [-150, 150]];
export const LADDERS = [{ x: 70, lo: 0 }, { x: -90, lo: 1 }, { x: 70, lo: 2 }];
export const ST = { patas: 0, caldera: 1, canon: 2, red: 3, paraguas: 4, reparar: 5 };
export const STATIONS = [
  { key: 'patas', name: 'Patas', f: 0, x: 250, seat: true }, { key: 'caldera', name: 'Caldera', f: 0, x: -165 }, { key: 'canon', name: 'Cañón', f: 2, x: 215, seat: true },
  { key: 'red', name: 'Red', f: 1, x: 322, seat: true }, { key: 'paraguas', name: 'Paraguas', f: 3, x: 0, seat: true }, { key: 'reparar', name: 'Reparar', f: 1, x: -225 },
];
export const PILE = { f: 0, x: -310 }, BARREL = { f: 1, x: -318 }, RACK = { f: 1, x: -225 };
export const CARRY = { nada: 0, carbon: 1, cubo: 2, martillo: 3 };
export const SPOTS = [[0, -60], [0, 155], [0, 325], [1, -155], [1, -10], [1, 135], [1, 235], [2, -255], [2, -170], [2, -20], [2, 140], [3, -112], [3, 118]].map(([f, x]) => ({ f, x }));
export const CANNON = { x: 215, y: -478, len: 92, lo: -1.9, hi: 2.45 }, NET = { x: 398, y: -212, lo: .1, hi: 2.3, reach: 660 };
export const SHIELD = { rx: 470, ry: 385, cy: -205, r: 145, max: 2.05 };
export const umbrella = a => ({ x: SHIELD.rx * Math.sin(a), y: SHIELD.cy - SHIELD.ry * Math.cos(a), nx: Math.sin(a), ny: -Math.cos(a) });

export const WALK = 105, HOUSE_G = 900, HOUSE_J = 562;
export const FEATS = ['gap', 'log', 'hang', 'wall'], FOES = ['cuervo', 'polilla', 'nube', 'pez', 'cometa'], SHOTS = ['bala', 'pluma', 'brasa', 'aceite', 'granizo', 'rayo'], LOOT = ['carbon', 'caja', 'estrella'];
export const FOE_HP = { cuervo: 3, polilla: 2, nube: 6, pez: 5, cometa: 4 }, FOE_R = { cuervo: 48, polilla: 40, nube: 72, pez: 50, cometa: 50 };
export const ATK = ['plumas', 'bajo', 'alto', 'llama', 'aceite', 'traga', 'brillo', 'puno', 'rayos', 'granizo'], MODES = ['entra', 'vuela', 'aviso', 'ataque', 'abierta', 'muere'];
export const ATK_T = { plumas: [1.1, 1.7], bajo: [1.8, 1.5], alto: [1.8, 1.5], llama: [.9, .6], aceite: [1, 1.8], traga: [1.3, 3.6], brillo: [2.8, .4], puno: [2, .6], rayos: [.8, 3.2], granizo: [1, 2.6] };
export const ORDER_HINT = { bajo: '¡Salta!', alto: '¡Agáchate!', traga: '¡Camina hacia atrás!', puno: '¡Paraguas arriba!', brillo: '¡Dale al farolito!', rayos: '¡Paraguas a los rayos!', plumas: '¡Paraguas a la derecha!', aceite: '¡Paraguas a la derecha!', granizo: '¡Paraguas!', llama: '¡Llama a los suyos!' };
export const spotY = i => FY[SPOTS[i].f] - (SPOTS[i].f === 3 ? 2 : 72); // en la azotea no hay pared: el agujero va en las tablas
export const REGIONS = [
  { key: 'bosque', name: 'Bosque de Alfileres', say: 'Los cuervos ya olieron el carbón.', len: 14000, every: 6.6, foes: { cuervo: 6, polilla: 1 }, feats: { gap: 3, log: 3, wall: 1.4 }, boss: { name: 'Doña Corneja', hp: 75, atk: ['plumas', 'bajo', 'llama'] } },
  { key: 'cienaga', name: 'Ciénaga de los Faroles', say: 'No sigas las luces bonitas.', len: 14500, every: 6.2, foes: { cuervo: 2, polilla: 3, pez: 4, nube: 1.5 }, feats: { gap: 4, log: 2, hang: 2.4, wall: 1 }, boss: { name: 'El Gran Farol', hp: 105, atk: ['aceite', 'traga', 'brillo', 'bajo'] } },
  { key: 'cumbres', name: 'Cumbres del Trueno', say: 'Arriba vive quien manda la tormenta.', len: 15500, every: 5.8, foes: { cuervo: 2, polilla: 2, nube: 4, cometa: 3, pez: 1 }, feats: { gap: 3, log: 3, hang: 3, wall: 1.6 }, boss: { name: 'Rey Nublado', hp: 150, atk: ['puno', 'rayos', 'granizo', 'alto', 'bajo'] } },
];
export const UPS = [
  { key: 'caldera', name: 'Caldera ahorradora', text: 'El carbón dura un tercio más.' }, { key: 'gemelo', name: 'Cañón gemelo', text: 'Cada disparo lanza dos balas.' },
  { key: 'hierro', name: 'Paraguas de circo', text: 'Una lona mucho más ancha.' }, { key: 'larga', name: 'Red de pescador', text: 'Más boca y más rápida.' },
  { key: 'zancos', name: 'Zancos', text: 'La casa camina más rápido y salta más alto.' }, { key: 'martillo', name: 'Martillo de herrero', text: 'Las goteras se cierran en la mitad de golpes.' },
  { key: 'cubo', name: 'Cubo hondo', text: 'Cuatro baldazos por carga, y salpican más.' }, { key: 'resortes', name: 'Botas con resortes', text: 'La tripulación corre y salta más.' },
  { key: 'vigas', name: 'Vigas nuevas', text: 'La casa aguanta 30 puntos más y se remienda ahora.' }, { key: 'gato', name: 'Gato gordo', text: 'Se sienta en las goteras hasta taparlas.' },
  { key: 'pararrayos', name: 'Pararrayos', text: 'Los rayos cargan la caldera en vez de quemar.' }, { key: 'despensa', name: 'Carbonera grande', text: 'Cabe el doble y llega llena.' },
];
export const LEVELS = ['Paseo', 'Viaje', 'Temporal'], SKINS = ['Zorra', 'Sapo', 'Liebre', 'Topo', 'Erizo', 'Búho'], BOT_NAMES = ['Tuerca', 'Pelusa', 'Corcho', 'Mecha', 'Dedal', 'Hollín'];
export const EVENTS = ['shot', 'boom', 'hit', 'kill', 'block', 'leak', 'fire', 'out', 'fix', 'tap', 'take', 'feed', 'jump', 'land', 'fall', 'crash', 'bolt', 'net', 'got', 'miss', 'stun', 'hurt', 'roar', 'sweep', 'call', 'ack', 'wall', 'boss', 'bye', 'cat', 'splash', 'bash', 'flash', 'fist', 'chomp', 'heal', 'sit', 'drop', 'dry', 'storm'];
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), near = (v, to, d) => (v < to ? Math.min(to, v + d) : Math.max(to, v - d));
export const cleanName = n => (String(typeof n === 'string' ? n : '').slice(0, 200).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim() || 'Polizón');
export function seeded(a) { a = (a >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Obstáculos del camino: salen de la semilla, así todos los navegadores ven el mismo sendero
export function makeRoad(seed, r) {
  const rnd = seeded(seed * 31 + r * 977 + 7), R = REGIONS[r], out = []; let x = 1500, last = '';
  while (x < R.len - 700) {
    let sum = 0; for (const k in R.feats) if (k !== last || k === 'gap') sum += R.feats[k]; let q = rnd() * sum, kind = 'gap';
    if (out.length > 1) for (const k in R.feats) if (k !== last || k === 'gap') { if ((q -= R.feats[k]) <= 0) { kind = k; break; } } if (out.length < 2) kind = out.length ? 'log' : 'gap';
    out.push({ k: kind, x: Math.round(x), w: kind === 'gap' ? Math.round(170 + rnd() * 50) : kind === 'hang' ? 260 : 90 }); last = kind; x += 900 + rnd() * 650 - r * 60;
  }
  return out;
}
