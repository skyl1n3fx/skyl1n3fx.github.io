// El tren se genera entero a partir de una semilla: vagones, plataformas, trampas, carga, túneles y paradas.
// Sin DOM. Las alturas "h" van hacia arriba desde el techo (0); el eje y de la partida va hacia abajo.
export const TICK = 1 / 60, ROUND = 180 * 60, STOPS = [45, 90, 135, 180].map(s => s * 60), WAGONS = 16;
export const TYPES = ['carga', 'invernadero', 'acuario', 'cocina', 'biblioteca', 'cero', 'correo', 'loco'];
export const VAL = [5, 10, 20, 50]; // maleta, paquete, tesoro del vagón, estrella
export const TUNNEL = { V: 2600, dur: 2.3, ceil: 50, warn: 2.3 };

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const A = ['Puerto', 'Villa', 'Anillo', 'Faro', 'Mirador', 'Bahía', 'Cruce', 'Balneario'], B = ['Cometa', 'Perseida', 'Lunares', 'del Sur', 'Alborada', 'Mandarina', 'Tritón', 'Casiopea', 'Medianoche', 'Vega', 'Ocaso', 'Celeste'];
const deck = w => ({ x: 0, w, top: 0, bot: -190 });
// Cada tipo devuelve su geometría en coordenadas del vagón. f = al azar entre a y b, redondeado.
const MAKE = {
  carga(r, f) {
    const w = f(740, 840), m = r() < 0.5, a = f(80, 130), solids = [{ x: a, w: 130, top: 78, bot: 0 }, { x: m ? a + 130 : a + 20, w: 92, top: m ? 48 : 148, bot: m ? 0 : 78 }, { x: w - f(210, 260), w: 140, top: 72, bot: 0 }];
    return { w, solids, plats: [{ x: w / 2 - 80, w: 150, h: 172 }], anchor: [{ x: w / 2 - 5, h: 300 }], loot: [[w / 2 - 30, 172, 1], [w / 2 + 30, 172, 1], [a + 60, 160, 0], [w - 170, 80, 0], [w / 2 - 60, 0, 0]] };
  },
  invernadero(r, f) {
    const w = f(880, 960), a = f(110, 160);
    return { w, plats: [{ x: a, w: 150, h: 106 }, { x: w / 2 - 120, w: 230, h: 200 }, { x: w - a - 150, w: 150, h: 112 }], springs: [{ x: a + 190, w: 64, h: 26, v: 900 }, { x: w - a - 245, w: 64, h: 26, v: 900 }], loot: [[a + 70, 106, 2], [w / 2 - 50, 200, 2], [w / 2 + 50, 200, 2], [w - a - 70, 112, 1], [w / 2, 0, 0], [w / 2, 330, 1, 1]] };
  },
  acuario(r, f) {
    const w = f(920, 1000), e = 96;
    return { w, solids: [{ x: 0, w: e, top: 0, bot: -190 }, { x: w - e, w: e, top: 0, bot: -190 }, { x: e, w: w - 2 * e, top: -168, bot: -190 }], plats: [{ x: 96, w: 120, h: 96 }, { x: w - 216, w: 120, h: 96 }, { x: w / 2 - 60, w: 120, h: 2, amp: 120, per: 380 }], water: { x: e, w: w - 2 * e, h: -14, bot: -168 }, anchor: [{ x: w / 2, h: 280 }], loot: [[w * 0.3, -166, 2], [w * 0.5, -166, 2], [w * 0.7, -166, 2], [160, 96, 1], [w - 160, 96, 0]] };
  },
  cocina(r, f) {
    const w = f(860, 920), c = (w - 420) / 4, ph = f(0, 200);
    return { w, solids: [0, 1, 2].map(i => ({ x: c + i * (c + 140), w: 140, top: 60, bot: 0 })), flames: [0, 1].map(i => ({ x: c + 140 + i * (c + 140) + c / 2 - 34, w: 68, h: 168, per: 230, on: 84, ph: ph + i * 115 })), plats: [{ x: w / 2 - 230, w: 150, h: 168 }, { x: w / 2 + 80, w: 150, h: 168 }], loot: [[w / 2 - 155, 168, 2], [w / 2 + 155, 168, 2], [w / 2, 60, 1], [c * 1.5 + 140, 0, 2], [c + 70, 60, 0]] };
  },
  biblioteca(r, f) {
    const w = f(900, 980), a = f(80, 110), g = f(300, 330);
    return { w, plats: [{ x: a, w: 170, h: 102 }, { x: a, w: 170, h: 206 }, { x: a + g, w: 190, h: 148 }, { x: a + g, w: 190, h: 258 }, { x: w - a - 170, w: 170, h: 102 }, { x: w - a - 170, w: 170, h: 206 }, { x: a + g - 95, w: 74, h: 300, amp: 40, per: 260 }], loot: [[a + 85, 206, 2], [a + g + 60, 258, 2], [a + g + 130, 258, 2], [w - a - 85, 206, 1], [w - a - 85, 102, 0], [a + 85, 102, 0]] };
  },
  cero(r, f) {
    const w = f(900, 960), b = f(-20, 20);
    return { w, solids: [deck(w), { x: 180 + b, w: 92, top: 168, bot: 108 }, { x: w / 2 - 50, w: 112, top: 292, bot: 226 }, { x: w - 280 - b, w: 92, top: 188, bot: 128 }], zero: { x: 36, w: w - 72, h: 440 }, loot: [[160, 250, 2, 1], [w / 2, 350, 2, 1], [w - 170, 290, 2, 1], [w / 2 - 110, 120, 1, 1], [w / 2 + 130, 150, 1, 1], [w - 230, 60, 0, 1]] };
  },
  correo(r, f) {
    const w = f(840, 920), d = r() < 0.5 ? 1 : -1;
    return { w, belts: [{ x: 50, w: w / 2 - 95, v: 210 * d }, { x: w / 2 + 45, w: w / 2 - 95, v: -210 * d }], springs: [{ x: w / 2 - 35, w: 70, h: 20, v: 1010 }], plats: [{ x: 130, w: 190, h: 112 }, { x: w - 320, w: 190, h: 112 }, { x: w / 2 - 70, w: 140, h: 236 }], loot: [[225, 112, 1], [w - 225, 112, 1], [w / 2, 236, 2], [w / 2, 340, 1, 1], [180, 0, 0], [w - 180, 0, 0]] };
  },
  loco() {
    const w = 1300; return { w, solids: [deck(w), { x: 50, w: 270, top: 46, bot: 0 }, { x: 440, w: 230, top: 124, bot: 0 }, { x: 1010, w: 70, top: 92, bot: 0 }], up: { x: 1002, w: 86, h: 470 }, loot: [[180, 46, 0], [555, 124, 1]] };
  },
};

export function buildTrain(seed) {
  const r = rng(seed), f = (a, b) => Math.round(a + r() * (b - a)), wagons = [], bag = []; let x = 0, last = '';
  for (let i = 0; i <= WAGONS; i++) {
    let type = i === WAGONS ? 'loco' : i === 1 ? 'carga' : null;
    if (!type) { if (bag.length < 2) { const s = TYPES.slice(i < 2 ? 1 : 0, 7); while (s.length) bag.unshift(s.splice(Math.floor(r() * s.length), 1)[0]); } let k = bag.length - 1; while (k > 0 && (bag[k] === last || (i === 0 && bag[k] === 'carga'))) k--; type = bag.splice(k, 1)[0]; }
    last = type; const g = MAKE[type](r, f), gap = i ? f(120, 176) : 0; x += gap;
    const w = { i, type, x, w: g.w, gap, tone: f(0, 5), sub: f(0, 1e6), solids: g.solids || [deck(g.w)], plats: g.plats || [], springs: g.springs || [], flames: g.flames || [], belts: g.belts || [], water: g.water || null, zero: g.zero || null, up: g.up || null, loot: g.loot };
    if (!w.solids.some(s => s.top === 0)) w.solids.unshift(deck(g.w));
    wagons.push(w); w.hang = (g.anchor || []).map(a => ({ ...a, w: i })); if (i) w.hang.unshift({ x: -gap / 2, h: 262, w: i, gap: true }); x += g.w;
  }
  const anchors = wagons.flatMap(w => w.hang), end = x, tunnels = [20, 62, 76, 107, 121, 151, 166].map(s => Math.round((s + r() * 4) * 60)), stops = [];
  while (stops.length < 4) { const n = A[f(0, A.length - 1)] + ' ' + B[f(0, B.length - 1)]; if (!stops.some(o => o.split(' ')[0] === n.split(' ')[0] || o.endsWith(n.split(' ').pop()))) stops.push(n); }
  const skies = [0, 1, 2, 3, 4].map(v => [r(), v]).sort((a, b) => a[0] - b[0]).map(a => a[1]).slice(0, 4);
  return { seed, wagons, loco: wagons[WAGONS], anchors, end, tunnels, stops, skies };
}
// Carga con la que arranca el tren
export function firstLoot(train) { const out = []; for (const w of train.wagons) for (const [x, h, k, fl] of w.loot) out.push({ id: out.length + 1, k, a: TYPES.indexOf(w.type), x: w.x + x, y: -h, vx: 0, vy: 0, fl: fl || 0, lock: 0 }); return out; }
