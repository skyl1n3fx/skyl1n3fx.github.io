// Ingredientes, cuencos y mezcla de colores. Todo objeto es un texto corto, fácil de comparar y de validar:
//   i{ingrediente}{estado}   estado: 0 crudo, 1 picado, 2 horneado, 3 carbón
//   b{rojo}{amarillo}{azul}{luna}{sólidos}   cuenco; un pedido se escribe igual, así que servir es comparar textos
//   d{n} pila de cuencos sucios · w regadera
export const RAW = 0, CHOPPED = 1, BAKED = 2, COAL = 3;
export const ING = [
  { key: 'seta', name: 'Seta colorada', pig: 0, chop: true, runs: 2.5 },
  { key: 'sol', name: 'Limón de sol', pig: 1, chop: true, runs: 2.2 },
  { key: 'baya', name: 'Baya azul', pig: 2, chop: false, runs: 2.9 },
  { key: 'luna', name: 'Gota de luna', pig: 3, chop: false, runs: 0 },
  { key: 'hoja', name: 'Hoja fresca', pig: -1, chop: true, runs: 1.8 },
  { key: 'pan', name: 'Pan', pig: -1, chop: false, runs: 0 },
];
export const EMPTY = 'b0000', DOSES = 3;
const RE = /^(?:i[0-5][0-3]|b[0-3]{4}4?5?|d[1-9]|w)$/;
export const isItem = v => typeof v === 'string' && RE.test(v) && (v[0] !== 'b' || pour(v) === 0 || pour(v) === DOSES);
export const isLiq = v => typeof v === 'string' && /^[0-3]{4}$/.test(v) && total(v) <= DOSES;
export const total = l => +l[0] + +l[1] + +l[2] + +l[3];
export const pour = b => total(b.slice(1, 5));
export const liqOf = b => b.slice(1, 5), solidsOf = b => b.slice(5);
export const isIng = h => !!h && h[0] === 'i', isBowl = h => !!h && h[0] === 'b', isDirty = h => !!h && h[0] === 'd';
export const ingOf = h => +h[1], stateOf = h => +h[2];
export const mustChop = h => isIng(h) && ING[ingOf(h)].chop && stateOf(h) === RAW;
export const potReady = h => isIng(h) && ING[ingOf(h)].pig >= 0 && stateOf(h) === (ING[ingOf(h)].chop ? CHOPPED : RAW);
export const plateReady = h => h === 'i41' || h === 'i52';
export const addDose = (l, ing) => { const a = [...l].map(Number); a[ING[ing].pig]++; return a.join(''); };
export const addSolid = (b, h) => (solidsOf(b).includes(h[1]) ? null : b.slice(0, 5) + [...solidsOf(b), h[1]].sort().join(''));
export const within = (l, big) => [0, 1, 2, 3].every(i => +l[i] <= +big[i]);
// ¿El cuenco b puede llegar a ser el pedido o?
export const canBecome = (b, o) => (pour(b) === 0 || liqOf(b) === liqOf(o)) && [...solidsOf(b)].every(s => solidsOf(o).includes(s));
export const worth = o => (pour(o) ? 30 : 0) + (o.includes('4', 5) ? 15 : 0) + (o.includes('5', 5) ? 20 : 0);

// Mezcla de pigmentos: cubo rojo-amarillo-azul de pintor, no la suma de luces de una pantalla. La luna aclara.
const CUBE = [[0.97, 0.93, 0.84], [0.84, 0.17, 0.13], [0.98, 0.76, 0.12], [0.94, 0.44, 0.07], [0.13, 0.36, 0.74], [0.48, 0.17, 0.5], [0.27, 0.6, 0.2], [0.38, 0.23, 0.14]];
export function mix(l) {
  const d = [+l[0], +l[1], +l[2]], w = +l[3], m = Math.max(...d); if (!m) return w ? CUBE[0] : [0.55, 0.78, 0.76];
  const [r, y, b] = d.map(v => v / m), c = [0, 0, 0];
  for (let i = 0; i < 8; i++) { const k = (i & 1 ? r : 1 - r) * (i & 2 ? y : 1 - y) * (i & 4 ? b : 1 - b); for (let j = 0; j < 3; j++) c[j] += CUBE[i][j] * k; }
  const k = w / (w + d[0] + d[1] + d[2]) * 0.92; return c.map((v, j) => v + (CUBE[0][j] - v) * k);
}
export const css = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
