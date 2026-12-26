// El título es una tira de papel doblada letra a letra: cada giro deja su triángulo.
const W = 21, H = 58, G = 13; // ancho y alto hasta el eje de la tira, y su grosor
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
// Tira por puntos en ángulo recto; devuelve [tono, polígono]
function strip(pts, closed) {
  const out = [], n = pts.length, dir = i => { const a = pts[i % n], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }, segs = closed ? n : n - 1, h = G / 2;
  for (let i = 0; i < segs; i++) { const a = pts[i], b = pts[(i + 1) % n], d = dir(i), p = [-d[1], d[0]], s = closed || i > 0 ? h : -h * 0, e = closed || i < segs - 1 ? -h : 0; const A = add(a, d, s), B = add(b, d, e); out.push([Math.abs(d[1]) > 0.5 ? 1 : 0, [add(A, p, h), add(B, p, h), add(B, p, -h), add(A, p, -h)]]); }
  for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) { const c = pts[i], d = dir((i - 1 + n) % n), e = dir(i), q = add(add(c, d, -h), e, h); // el doblez: triángulo entre las dos tiras
    out.push([2, [add(add(c, d, -h), e, -h), add(add(c, d, h), e, h), q]]); }
  return out; }
const L = {
  D: [...strip([[0, 0], [W, 0], [W, H], [0, H]]), ...strip([[0, -G / 2], [0, H + G / 2]])],
  O: strip([[0, 0], [W, 0], [W, H], [0, H]], true),
  B: [...strip([[0, 0], [W - 3, 0], [W - 3, H / 2 - 1]]), ...strip([[W - 3, H / 2 - 6], [W - 3, H / 2 - 5]]).slice(1), ...strip([[0, H / 2], [W, H / 2], [W, H], [0, H]]), ...strip([[0, -G / 2], [0, H + G / 2]])],
  L: [...strip([[0, -G / 2], [0, H], [W + G / 2, H]])],
  E: [...strip([[W + G / 2, 0], [0, 0], [0, H], [W + G / 2, H]]), ...strip([[G / 2, H / 2], [W + 1, H / 2]])],
  Z: [[0, [[-6.5, -6.5], [W + 6.5, -6.5], [W + 6.5, 6.5], [-6.5, 6.5]]], [1, [[W + 6.5, 6.5], [W - 8, 6.5], [-6.5, H - 6.5], [8, H - 6.5]]], [2, [[W + 6.5, -6.5], [W + 6.5, 6.5], [W - 8, 6.5]]], [2, [[-6.5, H + 6.5], [-6.5, H - 6.5], [8, H - 6.5]]], [0, [[-6.5, H + 6.5], [8, H - 6.5], [W + 6.5, H - 6.5], [W + 6.5, H + 6.5]]]],
};
const NS = 'http://www.w3.org/2000/svg';
export function logo(el, word = 'DOBLEZ') {
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('aria-hidden', 'true'); let x = 0, k = 0;
  for (const ch of word) { const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `translate(${x} 0)`); for (const [t, p] of L[ch]) { const q = document.createElementNS(NS, 'polygon'); q.setAttribute('points', p.map(a => a.map(v => v.toFixed(1)).join()).join(' ')); q.setAttribute('class', 't' + t); q.style.animationDelay = (0.12 + k++ * 0.035).toFixed(2) + 's'; g.append(q); } svg.append(g); x += (ch === 'L' ? W - 1 : W) + G + 8; }
  svg.setAttribute('viewBox', `-8 -9 ${x - 4} ${H + 22}`); el.append(svg);
}
