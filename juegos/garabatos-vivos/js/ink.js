// El trazo: temblor, bolígrafo, rotulador y cera. Todo lo que se ve en el juego pasa por estas funciones.
import { COLORS, TOOLS, rng } from './doodle.js';
const J = new Float32Array(1024); { const r = rng(77); for (let i = 0; i < 1024; i++) J[i] = r() * 2 - 1; }
export const INK = '#26304f', PEN = '#2f5fc4', RED = '#d8402f', PAPER = '#fbf8ee', PENCIL = '#9aa3b2';
let boil = 0; export const setBoil = f => { boil = f; }; export const getBoil = () => boil;
export const jit = (i, s = 0) => J[(i * 73 + s * 131 + boil * 311) & 1023];
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tiles = new Map(); let any; const tmp = () => (any ||= mk(4, 4).getContext('2d'));

// Cera: color con el grano del papel asomando
export function waxTile(color) {
  const c = mk(128, 128), g = c.getContext('2d'), r = rng(color.charCodeAt(2) * 91 + color.charCodeAt(4)); g.fillStyle = color; g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { g.globalAlpha = 0.25 + r() * 0.6; const x = r() * 128, y = r() * 128, s = 0.6 + r() * 1.7; g.fillRect(x, y, s * 1.6, s); }
  g.globalAlpha = 0.16; g.lineWidth = 2; for (let i = 0; i < 26; i++) { const y = i * 5 + r() * 3; g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
  return c;
}
export function wax(color) { let p = tiles.get(color); if (!p) { p = tmp().createPattern(waxTile(color), 'repeat'); p.setTransform(new DOMMatrix().scale(0.5)); tiles.set(color, p); } return p; }
// Relleno a rayones, como cuando se colorea deprisa
export function hatch(color, dense = 1) {
  const key = color + dense; let p = tiles.get(key); if (p) return p; const S = 128, c = mk(S, S), g = c.getContext('2d'), r = rng(color.charCodeAt(3) * 57 + dense * 10); g.strokeStyle = color; g.lineCap = 'round';
  const n = Math.round(9 * dense); for (let i = 0; i < n; i++) { const o = i / n * S, w = 6 + r() * 5; g.globalAlpha = 0.55 + r() * 0.4; g.lineWidth = w; const b = r() * 6 - 3; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(-4, o + k * S + S * 0.5 + 2); g.quadraticCurveTo(S / 2, o + k * S + b, S + 4, o + k * S - S * 0.5 - 2); g.stroke(); } }
  g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.5; for (let i = 0; i < 500; i++) g.fillRect(r() * S, r() * S, 1 + r() * 2, 1);
  p = tmp().createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().scale(0.5)); tiles.set(key, p); return p;
}
// Papel de cuadrícula: cuatro cuadros por baldosa
export function paper() {
  let p = tiles.get('paper'); if (p) return p; const S = 192, c = mk(S, S), g = c.getContext('2d'), r = rng(5); g.fillStyle = PAPER; g.fillRect(0, 0, S, S); g.fillStyle = '#efe9d8'; for (let i = 0; i < 90; i++) g.fillRect(r() * S, r() * S, 1 + r() * 4, 1);
  g.strokeStyle = '#c7dbea'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const o = i * 48 + 1; g.globalAlpha = 0.75 + r() * 0.25; g.beginPath(); g.moveTo(o, 0); g.lineTo(o, S); g.moveTo(0, o); g.lineTo(S, o); g.stroke(); }
  p = tmp().createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().scale(0.5)); tiles.set('paper', p); return p;
}

// Curva que pasa suavemente por una lista plana de puntos, con temblor
export function curve(g, p, seed = 0, amp = 0.7, close = false) {
  const n = p.length; g.beginPath(); if (n < 4) { g.arc(p[0], p[1], 0.5, 0, 7); return; }
  const X = i => p[i] + jit(i, seed) * amp, Y = i => p[i + 1] + jit(i + 1, seed) * amp;
  if (n < 6 || close === 'recto') { g.moveTo(X(0), Y(0)); for (let i = 2; i < n; i += 2) g.lineTo(X(i), Y(i)); if (close) g.closePath(); return; }
  g.moveTo(X(0), Y(0)); for (let i = 2; i < n - 2; i += 2) { const x = X(i), y = Y(i); g.quadraticCurveTo(x, y, (x + X(i + 2)) / 2, (y + Y(i + 2)) / 2); } g.lineTo(X(n - 2), Y(n - 2)); if (close) g.closePath();
}
export function stroke(g, color, w, alpha = 1) { g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); g.globalAlpha = 1; }
export function fill(g, color, alpha = 1) { g.globalAlpha = alpha; g.fillStyle = color; g.fill(); g.globalAlpha = 1; }
export const toolStyle = (c, t) => (t === 2 ? wax(COLORS[c]) : COLORS[c]);
export const toolWidth = t => TOOLS[t].w;

// Formas sueltas con pulso
export function line(g, x1, y1, x2, y2, { c = INK, w = 2.2, s = 0, a = 1, amp = 0.8 } = {}) {
  const l = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.min(14, Math.round(l / 26))), p = []; for (let i = 0; i <= n; i++) p.push(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n); curve(g, p, s, amp); stroke(g, c, w, a);
}
export function poly(g, p, { c = INK, w = 2.2, f, s = 0, a = 1, amp = 0.9, fa = 1, open, base = true } = {}) {
  const q = []; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; if (open && !j) { q.push(p[i], p[i + 1]); break; } const n = Math.max(1, Math.min(8, Math.round(Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]) / 34))); for (let k = 0; k < n; k++) q.push(p[i] + (p[j] - p[i]) * k / n, p[i + 1] + (p[j + 1] - p[i + 1]) * k / n); }
  curve(g, q, s, amp, open ? false : 'recto'); if (f) { if (base) fill(g, PAPER); fill(g, f, fa); } if (w) stroke(g, c, w, a);
}
export const rect = (g, x, y, w, h, o) => poly(g, [x, y, x + w, y, x + w, y + h, x, y + h], o);
export function oval(g, x, y, rx, ry, { c = INK, w = 2.2, f, s = 0, a = 1, amp = 0.6, fa = 1, base = true } = {}) {
  const n = Math.max(9, Math.min(26, Math.round((rx + ry) / 2.6))), k = 1 / Math.cos(Math.PI / n), X = i => { const t = i / n * Math.PI * 2, q = (1 + jit(i % n, s) * amp / Math.max(rx, 8)) * k; return x + Math.cos(t) * rx * q; }, Y = i => { const t = i / n * Math.PI * 2, q = (1 + jit(i % n, s) * amp / Math.max(rx, 8)) * k; return y + Math.sin(t) * ry * q; };
  g.beginPath(); g.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2); for (let i = 1; i <= n; i++) g.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2); g.closePath();
  if (f) { if (base) fill(g, PAPER); fill(g, f, fa); } if (w) stroke(g, c, w, a);
}
export const FONT = '"Gochi Hand", cursive', DISP = '"Darumadrop One", "Gochi Hand", cursive';
export function text(g, t, x, y, size, { c = INK, font = FONT, al = 'center', rot = 0, a = 1, out, ow = 6 } = {}) { g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a; g.font = `${size}px ${font}`; g.textAlign = al; g.textBaseline = 'middle'; if (out) { g.strokeStyle = out; g.lineWidth = ow; g.lineJoin = 'round'; g.strokeText(t, 0, 0); } g.fillStyle = c; g.fillText(t, 0, 0); g.restore(); }

// Dibujos fijos en caché: tres versiones del mismo trazo, para que tiemble sin redibujarse
const cache = new Map(); let res = 2; export const setRes = r => { if (Math.abs(r - res) > 0.3) { res = r; cache.clear(); } };
export function sprite(g, key, x, y, w, h, draw, frames = 3) {
  const f = boil % frames, id = key + '|' + f; let c = cache.get(id); if (!c) { const m = 10; c = mk(Math.ceil((w + m * 2) * res), Math.ceil((h + m * 2) * res)); const q = c.getContext('2d'); q.scale(res, res); q.translate(m, m); draw(q); if (cache.size > 500) cache.clear(); cache.set(id, c); }
  g.drawImage(c, x - 10, y - 10, w + 20, h + 20);
}
