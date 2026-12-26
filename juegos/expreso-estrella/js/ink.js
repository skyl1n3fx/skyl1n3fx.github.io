// Tintas del cartel y trazos básicos.
export const INK = '#13233a', CREAM = '#f8ebd0', VERM = '#db402b', GOLD = '#f1a72f', TEAL = '#1e7b78', DEEP = '#0f4248', SAGE = '#8fbaa4', CORAL = '#ee8568', NAVY = '#24477a', SAND = '#dcc79e', WINE = '#7c2230', WOOD = '#a9683a', DARK = '#0c1829';
export const TONES = [[VERM, '#a92a20', CREAM], [TEAL, '#13585a', CREAM], [GOLD, '#c57a1c', INK], [NAVY, '#17305a', GOLD], ['#efe0bf', '#c9b388', VERM], ['#4f8f6d', '#2f6650', CREAM]];
// Cada tramo del viaje es una lámina distinta
export const SKIES = [
  { top: '#143a52', mid: '#d9694e', low: '#f9d79a', ray: '#fff0c4', planet: '#f4b04a', shade: '#c9552f', ring: '#f9e6bd', hills: ['#c65f4c', '#7d3f4c', '#2c3550'], city: 0, rail: '#16243c', star: '#fff3d2' },
  { top: '#e8842c', mid: '#f4ba55', low: '#fbeabf', ray: '#fff6d8', planet: '#d5442e', shade: '#96262a', ring: '#fbe9c0', hills: ['#e89a4c', '#3c8d86', '#155059'], city: 1, rail: '#123741', star: '#fffbe8' },
  { top: '#0d1f3b', mid: '#1f5a7c', low: '#8cc3b6', ray: '#d9f0dc', planet: '#f6e6c0', shade: '#d2a05c', ring: '#db4a31', hills: ['#3a7f93', '#205272', '#102b4b'], city: 1, rail: '#0b1a31', star: '#fdf3d4' },
  { top: '#0f5557', mid: '#53a595', low: '#f0e3b2', ray: '#fff6d2', planet: '#e65a39', shade: '#a12c2c', ring: '#f8e4b4', hills: ['#7bb79d', '#2a7f7b', '#0f4a51'], city: 0, rail: '#0d343b', star: '#fff8dc' },
  { top: '#4d1a2c', mid: '#cc4634', low: '#f8bb62', ray: '#ffe4a4', planet: '#2a8a86', shade: '#114e56', ring: '#fbe4b0', hills: ['#dc6a43', '#96303a', '#42182c'], city: 1, rail: '#2a1120', star: '#ffeec4' },
];
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
let noise = null;
// Grano de imprenta: se cuece una vez en cada lámina, así no cuesta nada al dibujar
export function grain(g, w, h, a = 0.55) {
  if (!noise) { noise = canvas(256, 256); const n = noise.getContext('2d'), d = n.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0.5 ? 255 : 0; d.data[i + 3] = Math.random() ** 3 * 62; } n.putImageData(d, 0, 0); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = g.createPattern(noise, 'repeat'); g.fillRect(0, 0, w, h); g.restore();
}
export const shade = (g, x, y, w, h, c, a0, a1, side) => { const l = side ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, alpha(c, a0)); l.addColorStop(1, alpha(c, a1)); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = l; g.fillRect(x, y, w, h); g.restore(); };
export const alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
export const mixc = (a, b, k) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = s => Math.round(((p >> s) & 255) * (1 - k) + ((q >> s) & 255) * k); return '#' + ((f(16) << 16) | (f(8) << 8) | f(0)).toString(16).padStart(6, '0'); };
export const rect = (g, c, x, y, w, h, r = 0) => { g.fillStyle = c; if (!r) return g.fillRect(x, y, w, h); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
export const disc = (g, c, x, y, r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
export const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.stroke(); };
export const curve = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(new Path2D(d)); };
export const shape = (g, c, d) => { g.fillStyle = c; g.fill(new Path2D(d)); };
export const star = (g, c, x, y, r, n = 5, k = 0.45, a = -Math.PI / 2) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const q = i & 1 ? r * k : r, b = a + i * Math.PI / n; i ? g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q) : g.moveTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.closePath(); g.fill(); };
// Estrella de cinco puntas con mitades claras y oscuras, la marca de la casa
export const facet = (g, x, y, r, a = GOLD, b = '#c8741c', rot = -Math.PI / 2) => { for (let i = 0; i < 10; i++) { const p = i & 1 ? r * 0.42 : r, q = i & 1 ? r : r * 0.42, u = rot + i * Math.PI / 5, v = u + Math.PI / 5; poly(g, i & 1 ? b : a, x, y, x + Math.cos(u) * p, y + Math.sin(u) * p, x + Math.cos(v) * q, y + Math.sin(v) * q); } };
