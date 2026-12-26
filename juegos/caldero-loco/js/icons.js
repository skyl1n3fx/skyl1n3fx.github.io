// Dibujos propios sobre lienzo: ingredientes, cuencos y herramientas. Se usan en las comandas, en los globos y en la ayuda.
import { mix, css, isIng, isBowl, isDirty, ingOf, stateOf, liqOf, solidsOf, pour, total } from './items.js';
const INK = '#2b2a22', TAU = Math.PI * 2;
const line = (c, w = 5, s = INK) => { c.lineWidth = w; c.strokeStyle = s; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
const fill = (c, f) => { c.fillStyle = f; c.fill(); };
const ell = (c, x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); };
const eyes = (c, x, y, g = 9) => { for (const s of [-1, 1]) { ell(c, x + s * g, y, 4, 5); fill(c, INK); ell(c, x + s * g + 1.4, y - 1.8, 1.5, 1.8); fill(c, '#fff'); } };
const shine = (c, x, y, a, b, r) => { ell(c, x, y, a, b, r); fill(c, 'rgba(255,255,255,.5)'); };
// Todo se dibuja en un cuadro de 100 x 100
const RAWS = [
  c => { c.beginPath(); c.moveTo(38, 56); c.quadraticCurveTo(36, 86, 50, 87); c.quadraticCurveTo(64, 86, 62, 56); c.closePath(); fill(c, '#f6ead0'); line(c); c.beginPath(); c.moveTo(12, 56); c.bezierCurveTo(12, 6, 88, 6, 88, 56); c.quadraticCurveTo(50, 68, 12, 56); fill(c, '#d8412c'); line(c); for (const [x, y, r] of [[34, 34, 7], [58, 26, 6], [70, 46, 6]]) { ell(c, x, y, r, r * 0.85); fill(c, '#fdf3df'); } eyes(c, 50, 70, 6); },
  c => { c.beginPath(); c.moveTo(9, 54); c.quadraticCurveTo(18, 50, 24, 38); c.bezierCurveTo(38, 14, 66, 16, 77, 40); c.quadraticCurveTo(82, 50, 92, 54); c.quadraticCurveTo(82, 60, 77, 68); c.bezierCurveTo(64, 90, 36, 90, 24, 70); c.quadraticCurveTo(18, 58, 9, 54); fill(c, '#f7c026'); line(c); shine(c, 40, 36, 10, 5, -0.6); c.beginPath(); c.moveTo(56, 22); c.quadraticCurveTo(60, 2, 82, 8); c.quadraticCurveTo(78, 24, 56, 22); fill(c, '#6aa63c'); line(c, 4); eyes(c, 50, 58); },
  c => { ell(c, 50, 56, 33, 31); fill(c, '#2f63bd'); line(c); shine(c, 36, 42, 8, 5, -0.7); c.beginPath(); c.moveTo(34, 24); c.lineTo(42, 32); c.lineTo(50, 20); c.lineTo(58, 32); c.lineTo(67, 24); c.lineTo(62, 38); c.quadraticCurveTo(50, 44, 38, 38); c.closePath(); fill(c, '#1f3f86'); line(c, 4); eyes(c, 50, 60); },
  c => { c.beginPath(); c.moveTo(50, 8); c.bezierCurveTo(58, 30, 80, 42, 80, 62); c.bezierCurveTo(80, 98, 20, 98, 20, 62); c.bezierCurveTo(20, 42, 42, 30, 50, 8); fill(c, '#fdf8ea'); line(c); c.beginPath(); c.arc(50, 62, 16, 0.6, 4.6); c.quadraticCurveTo(42, 62, 63, 71); fill(c, '#cfd8e6'); shine(c, 36, 50, 4, 9, 0.4); },
  c => { for (const [a, k] of [[-0.62, '#4c8a34'], [0.62, '#5b9a38'], [0, '#7cb845']]) { c.save(); c.translate(50, 88); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-34, -20, -26, -66, 0, -78); c.bezierCurveTo(26, -66, 34, -20, 0, 0); fill(c, k); line(c); c.beginPath(); c.moveTo(0, -6); c.lineTo(0, -56); line(c, 3, '#dcecb4'); c.restore(); } },
  c => { c.beginPath(); c.moveTo(14, 70); c.bezierCurveTo(6, 34, 34, 24, 50, 30); c.bezierCurveTo(70, 22, 94, 36, 86, 70); c.quadraticCurveTo(50, 84, 14, 70); fill(c, '#f3dfb6'); line(c); shine(c, 36, 44, 9, 4, -0.4); },
];
const CUTS = { 0: '#d8412c', 1: '#f7c026', 2: '#2f63bd', 3: '#fdf8ea', 4: '#7cb845', 5: '#f3dfb6' };
function chopped(c, k) { for (const [x, y, r] of [[30, 66, -0.3], [68, 68, 0.3], [49, 46, 0.1]]) { c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.roundRect(-18, -14, 36, 28, 9); fill(c, CUTS[k]); line(c); c.beginPath(); c.roundRect(-10, -8, 13, 6, 3); fill(c, 'rgba(255,255,255,.5)'); c.restore(); } }
function loaf(c) { c.beginPath(); c.moveTo(10, 70); c.bezierCurveTo(0, 34, 28, 22, 50, 26); c.bezierCurveTo(74, 20, 100, 36, 90, 70); c.quadraticCurveTo(50, 86, 10, 70); fill(c, '#d98d3b'); line(c); for (const x of [32, 50, 68]) { c.beginPath(); c.moveTo(x - 5, 52); c.lineTo(x + 5, 34); line(c, 7, '#f6d79a'); } }
function bowl(c, code, liq) {
  const n = pour(code), s = solidsOf(code); c.save();
  if (s.includes('5')) { c.save(); c.translate(68, 34); c.rotate(0.45); c.beginPath(); c.roundRect(-14, -24, 28, 44, 12); fill(c, '#d98d3b'); line(c); c.beginPath(); c.roundRect(-7, -16, 14, 30, 7); fill(c, '#f6dba6'); c.restore(); }
  if (s.includes('4')) { for (const [a, k] of [[-0.75, '#4c8a34'], [-0.2, '#7cb845']]) { c.save(); c.translate(36, 54); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-18, -12, -14, -34, 0, -42); c.bezierCurveTo(14, -34, 18, -12, 0, 0); fill(c, k); line(c, 4); c.restore(); } }
  c.beginPath(); c.moveTo(7, 50); c.bezierCurveTo(10, 84, 32, 90, 50, 90); c.bezierCurveTo(68, 90, 90, 84, 93, 50); c.closePath(); fill(c, '#fbf3e0'); c.save(); c.clip(); c.fillStyle = '#7fae8c'; c.fillRect(0, 74, 100, 30); c.restore(); line(c);
  ell(c, 50, 50, 43, 12.5); fill(c, n || liq ? css(mix(liq || liqOf(code))) : '#e4d7bb'); line(c); if (n) { ell(c, 38, 47, 12, 2.6, -0.06); fill(c, 'rgba(255,255,255,.55)'); } c.restore();
}
export const TOOLS = {
  knife(c) { c.save(); c.translate(50, 50); c.rotate(-0.7); c.beginPath(); c.moveTo(-44, -10); c.lineTo(12, -13); c.lineTo(12, 13); c.quadraticCurveTo(-32, 15, -44, -10); fill(c, '#eef1ea'); line(c, 6); c.beginPath(); c.roundRect(12, -10, 34, 19, 8); fill(c, '#a9623d'); line(c, 6); c.restore(); },
  pot(c, liq) { ell(c, 50, 30, 36, 11); fill(c, liq ? css(mix(liq)) : '#7e452b'); line(c); c.beginPath(); c.moveTo(14, 31); c.bezierCurveTo(4, 80, 28, 90, 50, 90); c.bezierCurveTo(72, 90, 96, 80, 86, 31); c.bezierCurveTo(80, 45, 20, 45, 14, 31); fill(c, '#d37a4a'); line(c); c.beginPath(); c.moveTo(24, 52); c.quadraticCurveTo(24, 70, 34, 78); line(c, 5, '#f4bd95'); },
  flame(c) { c.beginPath(); c.moveTo(52, 6); c.bezierCurveTo(56, 28, 86, 36, 82, 66); c.bezierCurveTo(78, 98, 22, 98, 18, 66); c.bezierCurveTo(16, 50, 28, 42, 30, 28); c.bezierCurveTo(40, 34, 42, 40, 42, 46); c.bezierCurveTo(52, 36, 54, 20, 52, 6); fill(c, '#ee7a26'); line(c); c.beginPath(); c.moveTo(52, 50); c.bezierCurveTo(56, 62, 66, 66, 64, 76); c.bezierCurveTo(60, 90, 40, 90, 37, 76); c.bezierCurveTo(36, 66, 48, 62, 52, 50); fill(c, '#fbd25a'); },
  dragon(c) { c.beginPath(); c.moveTo(16, 46); c.bezierCurveTo(16, 18, 50, 12, 66, 24); c.lineTo(78, 6); c.lineTo(82, 34); c.bezierCurveTo(96, 46, 92, 58, 80, 60); c.lineTo(30, 60); c.closePath(); fill(c, '#3f8f7d'); line(c); c.beginPath(); c.moveTo(24, 72); c.quadraticCurveTo(50, 92, 80, 74); c.lineTo(78, 60); c.lineTo(28, 60); c.closePath(); fill(c, '#ee7a26'); line(c); ell(c, 44, 38, 8, 9); fill(c, '#fdf3df'); ell(c, 42, 40, 4, 5); fill(c, INK); c.beginPath(); c.moveTo(32, 26); c.lineTo(52, 31); line(c, 5); },
  drop(c) { c.beginPath(); c.moveTo(50, 8); c.bezierCurveTo(60, 34, 82, 44, 82, 64); c.bezierCurveTo(80, 98, 20, 98, 18, 64); c.bezierCurveTo(18, 44, 40, 34, 50, 8); fill(c, '#7cc3cf'); line(c); shine(c, 36, 60, 5, 12, 0.3); },
  can(c) { c.beginPath(); c.arc(66, 44, 22, -2.6, 1.2); line(c, 7, '#a9623d'); c.beginPath(); c.moveTo(6, 30); c.lineTo(36, 62); c.lineTo(36, 78); c.closePath(); fill(c, '#d37a4a'); line(c); c.beginPath(); c.roundRect(32, 40, 44, 46, 9); fill(c, '#e08a58'); line(c); c.beginPath(); c.moveTo(4, 40); c.lineTo(20, 24); line(c, 8); },
  bell(c) { c.beginPath(); c.moveTo(12, 72); c.bezierCurveTo(12, 24, 88, 24, 88, 72); c.closePath(); fill(c, '#e2b765'); line(c); ell(c, 50, 28, 7, 7); fill(c, '#e2b765'); line(c); c.beginPath(); c.roundRect(6, 72, 88, 13, 6); fill(c, '#a87443'); line(c); shine(c, 32, 52, 5, 12, 0.5); },
  coin(c) { ell(c, 50, 50, 40, 40); fill(c, '#f2b732'); line(c, 6); ell(c, 50, 50, 28, 28); line(c, 4, '#c9861a'); c.beginPath(); c.moveTo(50, 32); c.bezierCurveTo(66, 40, 66, 58, 50, 70); c.bezierCurveTo(34, 58, 34, 40, 50, 32); fill(c, '#c9861a'); shine(c, 34, 28, 7, 4, -0.6); },
  hand(c) { c.beginPath(); c.moveTo(24, 58); c.bezierCurveTo(8, 40, 22, 34, 32, 48); c.lineTo(32, 20); c.quadraticCurveTo(38, 10, 44, 20); c.lineTo(46, 14); c.quadraticCurveTo(53, 6, 58, 16); c.lineTo(60, 20); c.quadraticCurveTo(68, 12, 71, 24); c.lineTo(72, 32); c.quadraticCurveTo(82, 26, 82, 40); c.bezierCurveTo(84, 76, 70, 92, 50, 90); c.quadraticCurveTo(36, 88, 24, 58); fill(c, '#fbf3e0'); line(c); },
  star(c, on) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 20 : 43; c.lineTo(50 + Math.cos(a) * r, 53 + Math.sin(a) * r); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = on ? '#b9731a' : '#b8ad92'; c.stroke(); c.lineWidth = 6; c.strokeStyle = on ? '#f8c63c' : '#d8cfb6'; c.stroke(); fill(c, on ? '#f8c63c' : '#d8cfb6'); },
  wind(c) { for (const [y, w] of [[34, 60], [52, 76], [70, 50]]) { c.beginPath(); c.moveTo(12, y); c.lineTo(w, y); c.arc(w, y - 9, 9, Math.PI / 2, -2, true); line(c, 8, '#5b8f86'); } },
  no(c) { c.beginPath(); c.moveTo(24, 24); c.lineTo(76, 76); c.moveTo(76, 24); c.lineTo(24, 76); line(c, 20); line(c, 12, '#d8412c'); },
  bubbles(c) { for (const [x, y, r] of [[34, 62, 24], [68, 48, 18], [58, 80, 10]]) { ell(c, x, y, r, r); fill(c, '#cfeaf0'); line(c, 4); shine(c, x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.16, -0.6); } },
  spin(c) { c.beginPath(); c.arc(50, 50, 32, 0.3, 4.9); line(c, 10, '#a9623d'); c.beginPath(); c.moveTo(48, 4); c.lineTo(74, 18); c.lineTo(48, 34); c.closePath(); fill(c, '#a9623d'); },
};
const cache = new Map();
// Dibuja un objeto o herramienta en el centro (x, y) con ancho s. Guarda cada dibujo ya hecho para no repetirlo.
export function icon(ctx, what, x, y, s, extra) {
  const px = Math.max(16, Math.ceil(s * (icon.dpr || 1) / 8) * 8), key = what + '|' + (extra ?? '') + '|' + px; let k = cache.get(key);
  if (!k) { k = document.createElement('canvas'); k.width = k.height = px; const c = k.getContext('2d'); c.scale(px / 100, px / 100); paint(c, what, extra); cache.set(key, k); }
  ctx.drawImage(k, x - s / 2, y - s / 2, s, s);
}
function paint(c, w, extra) {
  if (TOOLS[w]) return TOOLS[w](c, extra); if (w === 'w') return TOOLS.can(c);
  if (isIng(w)) { const k = ingOf(w), s = stateOf(w); if (s === 1) return chopped(c, k); if (s === 2) return loaf(c); if (s === 3) { c.filter = 'brightness(.28) saturate(.2)'; RAWS[k](c); c.filter = 'none'; return; } return RAWS[k](c); }
  if (isBowl(w)) return bowl(c, w); if (isDirty(w)) { bowl(c, 'b0000'); ell(c, 42, 52, 14, 4); fill(c, '#8a6a42'); ell(c, 60, 68, 6, 5); fill(c, '#8a6a42'); }
}
export function iconCanvas(what, size, extra) { const c = document.createElement('canvas'), d = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = size * d; c.style.width = c.style.height = size + 'px'; const x = c.getContext('2d'); x.scale(d, d); const old = icon.dpr; icon.dpr = d; icon(x, what, size / 2, size / 2, size, extra); icon.dpr = old; return c; }
export { total };
