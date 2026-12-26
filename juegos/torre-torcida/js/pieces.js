// Catálogo de arquitectura disparatada: forma, masa y ventanas por donde se asoman los vecinos. Sin DOM.
import { Body, boxPoly, massOf } from './phys.js';
const b = (...a) => boxPoly(a);
export const F = { act: 1, set: 2, big: 4, soap: 8, cem: 16, ivy: 32 };
export const BIG = 1.5, WIDTH = 5;
// w/h: caja en ladrillos; piv: punto de giro en la rejilla de medio ladrillo; win: ventanas [x, y]
const RAW = [
  { k: 'casa', name: 'casa con toldo', w: 2, h: 2, piv: [1, 1], p: [b(0, 0, 2, 2)], win: [[0.55, 1.36], [1.45, 1.36]] },
  { k: 'muro', name: 'muro con ventana', w: 2, h: 1, piv: [1, 0.5], p: [b(0, 0, 2, 1)], win: [[1, 0.46]] },
  { k: 'balcon', name: 'balcón', w: 2, h: 3, piv: [1, 1], p: [b(0, 0, 1, 3), b(0, 0, 2, 1)], win: [[0.5, 2.1], [1.5, 1.02]] },
  { k: 'mirador', name: 'mirador', w: 2, h: 3, piv: [1, 2], p: [b(0, 0, 1, 3), b(0, 2, 2, 3)], win: [[1.45, 2.42]] },
  { k: 'tranvia', name: 'tranvía', w: 3, h: 1.5, piv: [1.5, 0.5], p: [[0, 0, 3, 0, 3, 1.25, 2.8, 1.5, 0.2, 1.5, 0, 1.25]], win: [[0.8, 0.86], [1.5, 0.86], [2.2, 0.86]] },
  { k: 'cupula', name: 'cúpula', w: 2, h: 1.35, piv: [1, 0.5], p: [[0, 0, 2, 0, 2, 0.4, 1.78, 0.95, 1.35, 1.35, 0.65, 1.35, 0.22, 0.95, 0, 0.4]], win: [[1, 0.62]] },
  { k: 'chimenea', name: 'chimenea', w: 1, h: 2.5, piv: [0.5, 1], p: [b(0, 0, 1, 2.5)], win: [] },
  { k: 'banera', name: 'bañera', w: 3, h: 1.5, piv: [1.5, 0.5], p: [b(0, 0, 3, 0.5), b(0, 0, 0.4, 1.5), b(2.6, 0, 3, 1.5)], win: [[1.5, 0.72]] },
  { k: 'vaca', name: 'vaca', w: 3, h: 2, piv: [1, 1], p: [b(0, 0.5, 2.05, 1.5), b(0, 0, 0.5, 0.7), b(1.5, 0, 2, 0.7), b(1.95, 0.95, 2.9, 1.9)], win: [] },
  { k: 'reloj', name: 'reloj', w: 2, h: 2, piv: [1, 1], p: [[0.586, 0, 1.414, 0, 2, 0.586, 2, 1.414, 1.414, 2, 0.586, 2, 0, 1.414, 0, 0.586]], win: [] },
  { k: 'arco', name: 'arco', w: 3, h: 2, piv: [1.5, 1], p: [b(0, 0, 0.75, 2), b(2.25, 0, 3, 2), b(0, 1.25, 3, 2)], win: [] },
  { k: 'escalera', name: 'escalera', w: 2, h: 2, piv: [1, 1], p: [b(0, 0, 2, 1), b(1, 0, 2, 2)], win: [[1.5, 1.35]] },
  { k: 'buhardilla', name: 'buhardilla', w: 3, h: 2, piv: [1.5, 1], p: [b(0, 0, 3, 1), b(1, 0, 2, 2)], win: [[1.5, 1.4]] },
  { k: 'andamio', name: 'andamio', w: 2, h: 0.25, piv: [1, 0], p: [b(0, 0, 2, 0.25)], win: [] },
  { k: 'pajaro', name: 'pajarraco', w: 1.3, h: 1.1, piv: [0.5, 0.5], p: [[0.35, 0, 0.95, 0, 1.3, 0.4, 1.2, 0.85, 0.9, 1.1, 0.4, 1.1, 0.1, 0.85, 0, 0.4]], win: [], dens: 2.2 },
];
export const KINDS = RAW.map(r => {
  const m = massOf(r.p), d = r.dens || 1;
  return { ...r, m: m.m * d, i: m.i * d, cx: m.cx, cy: m.cy, loc: r.p.map(p => p.map((v, i) => v - (i % 2 ? m.cy : m.cx))), pv: [r.piv[0] - m.cx, r.piv[1] - m.cy] };
});
export const PIECES = 13, SCAFFOLD = 13, BIRD = 14, SPECIAL = 500;

export function makeBody(id, kind, fl = 0) {
  const K = KINDS[kind], s = fl & F.big ? BIG : 1, B = new Body(id, K.loc.map(p => s === 1 ? p : p.map(v => v * s)), K.m * s * s, K.i * s ** 4, { stat: !!(fl & F.cem) || kind === SCAFFOLD, fr: fl & F.soap ? 0.09 : 0.72 });
  B.kind = kind; B.fl = fl; B.s = s; return B;
}
export function makeIslet() { const B = new Body(4000, [boxPoly([-WIDTH / 2, -0.6, WIDTH / 2, 0.6])], 1, 1, { stat: true, fr: 0.85 }); B.y = -0.6; B.sync(); return B; }

export function mulberry(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Todos reciben las mismas piezas en el mismo orden: bolsas barajadas a partir de una semilla
const EASY = [0, 1, 4, 0]; let memo = { key: '', bag: [] };
export function pieceAt(seed, i) {
  const n = Math.floor(i / PIECES), key = seed + ':' + n;
  if (memo.key !== key) {
    const r = mulberry(seed * 7919 + n * 104729), bag = [...Array(PIECES).keys()]; for (let j = PIECES - 1; j > 0; j--) { const k = Math.floor(r() * (j + 1)); [bag[j], bag[k]] = [bag[k], bag[j]]; }
    if (!n) for (let q = 0; q < 2; q++) { const w = EASY[q + (seed % 2)], at = bag.indexOf(w); [bag[q], bag[at]] = [bag[at], bag[q]]; }
    memo = { key, bag };
  }
  return memo.bag[i % PIECES];
}
