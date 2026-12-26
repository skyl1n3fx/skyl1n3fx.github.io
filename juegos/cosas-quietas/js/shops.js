// Los dos locales: muebles fijos, objetos posibles y reparto al azar de cada ronda. Sin dibujo ni DOM.
import { rng } from './phys.js';
// k clave, n nombre con artículo, r radio, h alto, w dónde va (s suelo, m mesa o estante), in en qué local, c cuántos tonos, snd sonido, p frecuencia
const T = (k, n, r, h, w, on, c = 3, p = 3, snd = 0) => ({ k, n, r, h, w, on, c, p, snd });
export const TYPES = [
  T('taburete', 'un taburete', .26, .55, 's', 3), T('silla', 'una silla', .3, 1, 's', 3, 3, 5), T('planta', 'una planta', .28, .75, 'sm', 3), T('despertador', 'un despertador', .17, .36, 'm', 3, 3, 4, 1), T('farol', 'un farol', .17, .5, 'sm', 3), T('libros', 'una pila de libros', .22, .36, 'sm', 3, 3, 5),
  T('tetera', 'una tetera', .23, .36, 'm', 1, 4, 6), T('lampara', 'una lámpara', .23, .55, 'm', 1, 4, 5), T('jarron', 'un jarrón', .2, .56, 'sm', 1, 4, 5), T('candelabro', 'un candelabro', .2, .5, 'm', 1, 2), T('globo', 'un globo terráqueo', .25, .58, 'sm', 1, 2), T('gramofono', 'un gramófono', .28, .72, 'sm', 1, 3, 3, 2), T('relojpie', 'un reloj de pie', .3, 1.75, 's', 1, 2, 4, 3), T('butaca', 'una butaca', .48, 1.05, 's', 1, 4, 4), T('baul', 'un baúl', .42, .5, 's', 1, 3, 4), T('radio', 'una radio vieja', .25, .36, 'm', 1, 3, 4, 4), T('lampie', 'una lámpara de pie', .27, 1.6, 's', 1, 4, 4), T('maniqui', 'un maniquí', .25, 1.45, 's', 1), T('espejo', 'un espejo', .3, 1.5, 's', 1, 2), T('jaula', 'una jaula', .24, .62, 'sm', 1, 2), T('paraguero', 'un paragüero', .2, .75, 's', 1), T('maleta', 'una maleta', .3, .42, 'sm', 1, 4), T('escribir', 'una máquina de escribir', .24, .3, 'm', 1, 3),
  T('oso', 'un oso de cuerda', .26, .6, 'sm', 2, 4, 6), T('caballito', 'un caballito balancín', .42, .85, 's', 2, 3, 4), T('tambor', 'un tambor', .25, .36, 'sm', 2, 3, 4), T('trompo', 'un trompo', .2, .38, 'm', 2, 4, 4), T('robot', 'un robot de hojalata', .2, .55, 'sm', 2, 4, 5), T('tren', 'una locomotora', .27, .34, 'sm', 2, 3, 4), T('bloques', 'una torre de cubos', .22, .55, 'sm', 2, 2, 4), T('pelota', 'una pelota', .24, .47, 'sm', 2, 4, 4), T('casita', 'una casa de muñecas', .36, .8, 's', 2, 3, 3), T('sorpresa', 'una caja sorpresa', .21, .56, 'sm', 2, 4, 4, 5), T('cohete', 'un cohete', .22, .8, 's', 2, 3), T('pato', 'un pato con ruedas', .22, .42, 'sm', 2, 3, 4), T('matrioska', 'una matrioska', .17, .42, 'm', 2, 4, 4), T('xilofono', 'un xilófono', .28, .17, 'm', 2, 1, 3, 6), T('tentetieso', 'un tentetieso', .22, .5, 'sm', 2, 4, 4), T('elefante', 'un elefante de trapo', .28, .5, 'sm', 2, 3, 3), T('regalo', 'un regalo', .26, .42, 'sm', 2, 4, 4),
];
export const DUENDE = 255;
export const typeOk = t => t === DUENDE || (Number.isInteger(t) && t >= 0 && t < TYPES.length);
export const W = 20, D = 15, H = 3.7;

function build(name, id, furn, floor, lamps) {
  const boxes = [], solid = [], slots = [];
  const add = f => {
    const c = [1, 0, -1, 0][f.a], s = [0, 1, 0, -1][f.a], P = (lx, lz) => [f.x + lx * c + lz * s, f.z - lx * s + lz * c];
    const box = (lx, y0, lz, w, y1, d, tall) => { const [x, z] = P(lx, lz), W2 = (f.a & 1 ? d : w) / 2, D2 = (f.a & 1 ? w : d) / 2, b = [x - W2, y0, z - D2, x + W2, y1, z + D2]; boxes.push(b); if (tall) solid.push(b); };
    const slot = (lx, y, lz, r, h, on = 'm') => { const [x, z] = P(lx, lz); slots.push({ x, y, z, r, h, on, yaw: f.a * Math.PI / 2, f }); };
    const { w, d } = f;
    if (f.k === 'estante') { // tablas a 0.1, 0.8, 1.5 y techo
      const top = f.h || 2.2, n = Math.round(w / .86); box(0, 0, 0, w, .1, d); for (let y = .8; y < top - .3; y += .7) box(0, y - .05, 0, w, y, d); box(0, top - .06, 0, w, top, d);
      box(-w / 2 + .04, 0, 0, .08, top, d); box(w / 2 - .04, 0, 0, .08, top, d); if (!f.doble) box(0, 0, -d / 2 + .03, w, top, .06, true); else box(0, 0, 0, w, top, .06, true);
      const rows = f.doble ? [d / 4 + .03, -d / 4 - .03] : [.03]; for (const z of rows) for (let y = .1; y < top - .3; y += .7) for (let i = 0; i < n; i++) slot((i + .5) / n * (w - .2) - (w - .2) / 2, y, z, f.doble ? .235 : .27, .6);
    } else if (f.k === 'mesa') { const h = f.h || .8; box(0, h - .1, 0, w, h, d); for (const a of [-1, 1]) for (const b of [-1, 1]) box(a * (w / 2 - .12), 0, b * (d / 2 - .12), .12, h - .1, .12); const nx = Math.max(1, Math.floor(w / .72)), nz = Math.max(1, Math.floor(d / .62)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) slot((i + .5) / nx * w - w / 2, h, (j + .5) / nz * d - d / 2, .3, .8); }
    else if (f.k === 'mostrador') { box(0, 0, 0, w, 1, d); const n = Math.floor(w / .75); for (let i = 0; i < n; i++) if (!(f.caja && i === n - 1)) slot((i + .5) / n * w - w / 2, 1, 0, .3, .8); }
    else if (f.k === 'armario') box(0, 0, 0, w, f.h || 2.4, d, true);
    else if (f.k === 'tarima') { const h = f.h || .3; box(0, 0, 0, w, h, d); const n = Math.floor(w / .95), m = Math.max(1, Math.floor(d / .85)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) slot((i + .5) / n * w - w / 2, h, (j + .5) / m * d - d / 2, .42, 1.8, 'ms'); }
    else if (f.k === 'gradas') for (let t = 0; t < 3; t++) { const a = w - t * 1.35, b = d - t * 1.35, y = (t + 1) * .42; box(0, t * .42, 0, a, y, b); const n = Math.floor(a / .72); if (t === 2) { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) slot(i * .7 - .35, y, j * .7 - .35, .34, 1.2, 'ms'); } else for (let i = 0; i < n; i++) { const q = (i + .5) / n * a - a / 2; slot(q, y, b / 2 - .33, .3, 1); slot(q, y, -b / 2 + .33, .3, 1); if (Math.abs(q) < b / 2 - .8) { slot(a / 2 - .33, y, q, .3, 1); slot(-a / 2 + .33, y, q, .3, 1); } } }
    else if (f.k === 'cubo') { box(0, 0, 0, w, w, w, w > 1.5); slot(0, w, 0, .42, 1.2, 'ms'); }
  };
  furn.forEach(add);
  for (const [x, z, a = 0, r = .5] of floor) slots.push({ x, y: 0, z, r, h: 2, on: 's', yaw: a, f: null });
  return { id, name, furn, boxes, solid, slots, lamps, door: { x: 7.2, z: 6.1 }, holes: [[-9.4, 6.9], [9.5, -6.9], [-9.4, -5.2], [9.4, 3.6]] };
}
const F = (k, x, z, a, w, d, o = {}) => ({ k, x, z, a, w, d, ...o });
const amber = [1, .62, .27], gold = [1, .72, .36], rose = [1, .5, .34], mint = [.55, .95, .72];
export const SHOPS = [
  build('Antigüedades Medianoche', 0, [
    F('estante', -7.3, -7.15, 0, 4.2, .62), F('armario', -4.1, -7.05, 0, 1.7, .8), F('estante', -1, -7.15, 0, 4, .62), F('estante', 6.4, -7.15, 0, 3.6, .62),
    F('estante', -9.65, -2.4, 1, 4, .62), F('estante', -9.65, 2.6, 1, 4, .62), F('estante', 9.65, -2.6, 3, 4.2, .62), F('mostrador', 7.2, -2.6, 3, 4.2, .9, { caja: 1 }),
    F('estante', -4.6, -1.4, 0, 4, 1.05, { doble: 1, h: 2.2 }), F('mesa', 1.1, -3, 0, 2.6, 1.3), F('mesa', .9, 1.4, 0, 1.5, 1.5, { redonda: 1, h: .72 }), F('estante', 5, 2.5, 1, 3.4, 1.05, { doble: 1, h: 1.5 }), F('mesa', -5.2, 2.9, 0, 2.3, 1.1, { h: .72 }),
    F('tarima', -3.4, 6.45, 0, 11.6, 1.9, { h: .32 }),
  ], [[3.1, -7, 0], [3.9, -6.9, .1], [-9.4, -5.2, 1.2], [-9.4, .1, 1.57], [-9.1, 5, 1.57], [2.6, 1.6, -1.6], [-.8, 1.3, 1.5], [.9, 3, 3.1], [.9, -.1, 0], [-.7, -3, 1.6], [2.9, -3, -1.6], [.6, -4.4, 0], [1.8, -1.6, 3.1], [9.3, .6, -1.6], [9.3, 1.8, -1.6], [9.3, 3, -1.6], [9.4, 5, -1.7], [4.2, 5.4, 3], [-7.1, -1.4, 0, .4], [-2.1, -1.2, 0, .4], [-6.9, 2.9, 1.5, .4], [-3.5, 3, -1.5, .4], [-2.5, 4.4, 3, .4], [5, .3, .2, .4], [5, 4.7, .3, .4], [4.4, -5.2, .4, .45], [8.8, -5.4, -.6, .4]],
  [[-6.5, 3.1, -4.4, gold, 1.15], [0, 2.7, -3, amber, 1.5], [7, 2.9, -3, amber, 1.2], [-7, 2.9, 1.6, rose, 1.05], [.9, 2.6, 1.4, gold, 1.45], [5.2, 2.9, 3, amber, 1], [-3.5, 2.7, 6.2, gold, 1.1], [8.8, 2.5, 5.6, mint, .55]]),
  build('Juguetería El Trompo', 1, [
    F('gradas', -.6, -.6, 0, 4.4, 4.4), F('estante', -6.6, -7.15, 0, 4.4, .62), F('estante', -1.8, -7.15, 0, 4.2, .62), F('estante', 3.4, -7.15, 0, 4.2, .62), F('cubo', 8.9, -6.4, 0, 1.7, 1.7), F('cubo', 7.5, -6.8, 0, 1, 1),
    F('estante', -9.65, -2.4, 1, 4, .62), F('estante', -9.65, 2.4, 1, 4, .62), F('mostrador', 6.9, -2.4, 3, 3.8, .9, { caja: 1 }), F('estante', 9.65, -2.4, 3, 3.8, .62),
    F('mesa', -5.9, 1.6, 0, 2.9, 1.7, { h: .6, tren: 1 }), F('mesa', -5.6, -3.6, 0, 2.2, 1.2, { h: .72 }), F('estante', 4.6, 2.6, 1, 3.4, 1.05, { doble: 1, h: 1.5 }), F('armario', 9.3, 2, 3, 2, .9, { h: 2.3, teatro: 1 }),
    F('cubo', 2.4, 4.2, 0, .8, .8), F('tarima', -3.8, 6.45, 0, 11, 1.9, { h: .32 }),
  ], [[-9.3, -5.2, 1.4], [-9.1, 0, 1.57], [-9.3, 5, 1.6], [-7.8, 1.6, 1.5, .42], [-4, 1.7, -1.5, .42], [-5.9, 3.1, 3.1, .45], [-5.9, -.1, .1, .45], [-7.2, -3.6, 1.5, .4], [-4, -3.7, -1.5, .4], [-5.6, -5, 0, .4], [2.4, -.6, -1.6], [-3.6, -.7, 1.6, .42], [-.6, 2.4, 0], [-.6, -3.6, 3.1], [2, 2.2, -.7], [2.3, -3.4, -2.4], [4.6, .4, .2, .42], [4.6, 4.8, .1, .42], [9.2, .3, -1.5], [9.3, 4, -1.6], [8.9, 5.2, -2], [6, -5.4, .3], [4.9, -4.7, .2, .4], [2.9, 5.2, 2.5, .4], [7, 1.9, 1.6, .42]],
  [[-6.6, 3, -4.6, gold, 1.1], [-.6, 3.1, -.6, amber, 1.75], [7, 2.9, -3, gold, 1.15], [-6, 2.8, 2.2, rose, 1.2], [4.9, 2.9, 3, amber, 1.1], [1.6, 2.9, -5.2, gold, 1], [-3.8, 2.7, 6.2, gold, 1.15], [8.4, 2.5, 5.4, mint, .6]]),
];
SHOPS.forEach(s => { s.types = TYPES.map((t, i) => i).filter(i => TYPES[i].on & (s.id + 1)); });

const slotOk = (s, t) => t.r <= s.r + .001 && t.h <= s.h && [...s.on].some(c => t.w.includes(c));
export { slotOk };
// Reparto de objetos. Devuelve { before: como estaba al anochecer, now: como quedó tras la corriente de aire, holes: sitios vacíos }
export function layout(shop, seed) {
  const R = rng(seed), out = [], left = []; let prev = -1, pv = 0;
  shop.slots.forEach((s, i) => {
    if (R() > (s.f?.k === 'estante' ? .6 : .76)) { left.push(i); return; }
    let ty = -1, v = 0;
    if (prev >= 0 && R() < .28 && slotOk(s, TYPES[prev]) && TYPES[prev].h < 1.4) { ty = prev; v = R() < .7 ? pv : (R() * TYPES[ty].c) | 0; }
    else { const L = shop.types.filter(t => slotOk(s, TYPES[t]) && (s.r < .45 || TYPES[t].r > .24)); let n = L.reduce((a, t) => a + TYPES[t].p, 0) * R(); for (const t of L) if ((n -= TYPES[t].p) <= 0) { ty = t; break; } v = ty < 0 ? 0 : (R() * TYPES[ty].c) | 0; }
    if (ty < 0) { left.push(i); return; } prev = ty; pv = v; out.push(put(s, ty, v, R, i));
  });
  const before = out.map(o => ({ ...o })), now = out.map(o => ({ ...o }));
  // Corriente de aire: algunos inocentes también cambian, para que «esto no estaba» sea una pista y no una prueba
  const pick = () => now[(R() * now.length) | 0];
  for (let k = 0; k < 7; k++) { const o = pick(); o.yaw += (R() - .5) * 2.4; }
  for (let k = 0; k < 6; k++) { const o = pick(), j = left.findIndex(i => slotOk(shop.slots[i], TYPES[o.ty])); if (j < 0) continue; const from = o.s; Object.assign(o, put(shop.slots[left[j]], o.ty, o.v, R, left[j])); left[j] = from; }
  for (let k = 0; k < 4; k++) { const o = pick(), j = left.findIndex(i => slotOk(shop.slots[i], TYPES[o.ty])); if (j < 0) continue; now.push(put(shop.slots[left[j]], o.ty, o.v, R, left[j])); left.splice(j, 1); }
  return { before, now, holes: left };
}
const put = (s, ty, v, R, i) => { const j = Math.max(0, Math.min(.1, s.r - TYPES[ty].r)); return { ty, v, s: i, x: s.x + (R() - .5) * 2 * j, y: s.y, z: s.z + (R() - .5) * 2 * j, yaw: s.yaw + (R() - .5) * (s.on === 's' ? .5 : .9) }; };
