// Taller de papel: cada pieza se recorta una vez (color, grano, canto claro y sombra) y luego solo se copia a la pantalla.
import { seeded } from './data.js';
export const TAU = Math.PI * 2;
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
let grainC = null;
function grain() {
  if (grainC) return grainC; const c = grainC = canvas(256, 256), g = c.getContext('2d'), rnd = seeded(77), d = g.createImageData(256, 256);
  for (let i = 0; i < 65536; i++) { const v = rnd(), k = i * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = v > .5 ? 255 : 0; d.data[k + 3] = Math.abs(v - .5) * 34; } g.putImageData(d, 0, 0);
  for (let i = 0; i < 260; i++) { const x = rnd() * 256, y = rnd() * 256, a = rnd() * TAU, l = 4 + rnd() * 13; g.strokeStyle = rnd() > .5 ? 'rgba(255,250,235,.1)' : 'rgba(20,10,5,.1)'; g.lineWidth = .7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 2, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  return c;
}
// Trazos: polígonos y curvas facetadas, como cortadas con tijera
export function poly(...p) { const q = new Path2D(); for (let i = 0; i < p.length; i += 2) i ? q.lineTo(p[i], p[i + 1]) : q.moveTo(p[0], p[1]); q.closePath(); return q; }
export function blob(x, y, rx, ry = rx, n = 16, jit = .03, seed = 1, rot = 0) { const rnd = seeded(seed * 97 + n), q = new Path2D(); for (let i = 0; i < n; i++) { const a = i / n * TAU + .2, k = 1 + (rnd() - .5) * 2 * jit, px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k, c = Math.cos(rot), s = Math.sin(rot); q[i ? 'lineTo' : 'moveTo'](x + px * c - py * s, y + px * s + py * c); } q.closePath(); return q; }
export function box(x, y, w, h, j = 1.2, seed = 1) { const r = seeded(seed * 13 + Math.round(x * 7 + y * 3 + w)), o = () => (r() - .5) * 2 * j; return poly(x + o(), y + o(), x + w / 2, y + o() * .6, x + w + o(), y + o(), x + w + o(), y + h + o(), x + w / 2, y + h + o() * .6, x + o(), y + h + o()); }
export const svg = d => new Path2D(d);
export const join = (...ps) => { const q = new Path2D(); ps.forEach(p => q.addPath(p)); return q; };

export class Sheet {
  // Área en unidades del juego: esquina (x,y), tamaño w×h, y píxeles por unidad
  constructor(x, y, w, h, res = 1.5) { this.x = x; this.y = y; this.w = w; this.h = h; this.res = res; this.c = canvas(w * res, h * res); this.g = this.c.getContext('2d'); this.g.scale(res, res); this.g.translate(-x, -y); this.g.lineJoin = 'round'; this.g.lineCap = 'round'; }
  // sh: altura sobre la capa de abajo; ed: canto claro; gr: grano; line: color de un pespunte interior
  cut(color, path, { sh = 4, sa = .5, ed = .3, gr = 1, dark = .16, rule = 'nonzero', soft = false } = {}) {
    const g = this.g, r = this.res; g.save(); if (sh) { g.shadowColor = `rgba(8,6,14,${sa})`; g.shadowBlur = sh * 1.7 * r; g.shadowOffsetX = sh * .35 * r; g.shadowOffsetY = sh * .8 * r; } g.fillStyle = soft ? mixHex(color, '#f4e6c8', .4) : color; g.fill(path, rule); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = g.shadowOffsetY = 0;
    g.clip(path, rule); if (soft) { g.translate(1.6, 1.9); g.fillStyle = color; g.fill(path, rule); g.translate(-1.6, -1.9); ed = 0; } if (gr) { const p = g.createPattern(grain(), 'repeat'); p.setTransform(new DOMMatrix().scale(.75)); g.globalAlpha = gr; g.fillStyle = p; g.fillRect(this.x, this.y, this.w, this.h); g.globalAlpha = 1; }
    if (ed) { g.lineWidth = 1.7; g.translate(.7, .8); g.strokeStyle = `rgba(255,244,214,${ed})`; g.stroke(path); g.translate(-1.5, -1.7); g.strokeStyle = `rgba(10,6,16,${dark})`; g.stroke(path); } g.restore(); return this;
  }
  tint(path, color, op = 'source-over') { const g = this.g; g.save(); g.globalCompositeOperation = op; g.fillStyle = color; g.fill(path); g.restore(); return this; }
  line(path, color, w = 2, dash) { const g = this.g; g.save(); g.strokeStyle = color; g.lineWidth = w; if (dash) g.setLineDash(dash); g.stroke(path); g.restore(); return this; }
  pin(x, y, r = 4) { this.cut('#c9973f', blob(x, y, r, r, 9), { sh: 1.5, ed: .7 }); return this; } // broche de latón de las articulaciones
  text(t, x, y, size, color, align = 'center', font = 'Gotisch') { const g = this.g; g.fillStyle = color; g.font = `700 ${size}px ${font}`; g.textAlign = align; g.fillText(t, x, y); return this; }
  put(g, x = 0, y = 0) { g.drawImage(this.c, x + this.x, y + this.y, this.w, this.h); }
}
export function glow(color, r = 128) { const c = canvas(r * 2, r * 2), g = c.getContext('2d'), q = g.createRadialGradient(r, r, 0, r, r, r); q.addColorStop(0, color + 'ff'); q.addColorStop(.35, color + '77'); q.addColorStop(.7, color + '1c'); q.addColorStop(1, color + '00'); g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2); return c; }
export const mixHex = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
