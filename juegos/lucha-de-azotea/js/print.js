// Tintas y trama: todo el juego se dibuja como un cartel impreso a pocas tintas.
export const INK = '#17130f', PAPER = '#f2e3c2', RED = '#d8341f', YEL = '#f2b21b', BLUE = '#1c4c80', TEAL = '#1f8f88', PINK = '#e56b86', GREEN = '#4d8a3c', ORANGE = '#e8742a', NIGHT = '#12293f';
export const SLOT = ['#d8341f', '#1c4c80', '#e29a0c', '#17807a', '#d2557a', '#4b8038']; // color de cada lugar en el marcador
export const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
export const rngOf = s => () => (s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296;

// Trama de puntos: el radio de cada punto sale de tone(x, y) en 0..1
export function halftone(g, x0, y0, w, h, pitch, color, tone) {
  g.fillStyle = color; g.beginPath(); const s = pitch * Math.SQRT1_2;
  for (let j = 0, y = y0; y < y0 + h + s; y += s, j++) for (let x = x0 + (j & 1 ? s : 0); x < x0 + w + s; x += s * 2) { const t = tone(x, y); if (t <= 0.02) continue; const r = Math.min(1.45, Math.sqrt(t) * 1.12) * s * 0.98; g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832); }
  g.fill();
}
const tiles = new Map();
export function dots(g, color, pitch = 5, r = 1.35) { // relleno de puntos repetido
  const k = color + pitch + '/' + r; let p = tiles.get(k);
  if (!p) { const z = 4, c = mk(pitch * z, pitch * z), q = c.getContext('2d'); q.scale(z, z); q.fillStyle = color; for (const [x, y] of [[0, 0], [pitch, 0], [0, pitch], [pitch, pitch], [pitch / 2, pitch / 2]]) { q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); } p = g.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().scale(1 / z)); tiles.set(k, p); }
  return p;
}
export function star(g, x, y, r, n = 5, inner = 0.45, rot = -Math.PI / 2) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i & 1 ? r * inner : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
// Texto de cartel con las dos tintas corridas
export function poster(g, txt, x, y, size, fill, shadow = INK, off = 0.055, font = 'Holtwood') { g.font = `${size}px ${font}`; g.fillStyle = shadow; g.fillText(txt, x + size * off, y + size * off); g.fillStyle = fill; g.fillText(txt, x, y); }
