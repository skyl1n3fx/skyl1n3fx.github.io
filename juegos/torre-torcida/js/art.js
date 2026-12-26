// Pinceles: acuarela para lo vivo y azulejo para el cielo. Todo se pinta una vez por tamaño y luego se estampa.
import { KINDS, F, SCAFFOLD, BIRD, mulberry } from './pieces.js';
export const INK = '#1c3672', COBALT = '#2456a8', GLAZE = '#f8f5ec';
export const TEAM = ['#e2673f', '#2c69b8', '#e3a52b', '#3f8f78', '#c4526f', '#7b6a4c'];
const PAD = 0.4, TAU = Math.PI * 2;
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
export const shade = (c, k) => k < 0 ? mix(c, '#22315f', -k) : mix(c, '#fffaf0', k);

// Ruido suave repetible: manchas de pigmento, grano de papel y temblor del pulso
const N = 256, noise = new Float32Array(N * N), grain = new Float32Array(N * N);
{ const r = mulberry(77); for (const [cell, amp] of [[64, 0.5], [32, 0.28], [16, 0.16], [8, 0.1]]) { const n = N / cell, g = Array.from({ length: n * n }, () => r() * 2 - 1); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / cell, v = y / cell, i = Math.floor(u), j = Math.floor(v), s = t => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j), G = (p, q) => g[(q % n) * n + (p % n)]; noise[y * N + x] += amp * ((G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b); } } for (let i = 0; i < N * N; i++) grain[i] = r() * 2 - 1; }

// Convierte un dibujo limpio en acuarela: tiembla el contorno, aclara y oscurece el pigmento y deja ver el papel
export function watercolor(c, amp, wash = 0.13, tooth = 0.035, scale = 1, seed = 0) {
  const g = c.getContext('2d'), w = c.width, h = c.height, src = g.getImageData(0, 0, w, h), s = src.data, out = g.createImageData(w, h), o = out.data, f = 1 / scale;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (x * 1.7 * f + seed * 37) & 255, ny = (y * 1.7 * f + seed * 91) & 255, dx = noise[ny * N + nx] * amp * 1.7, dy = noise[((ny + 128) & 255) * N + ((nx + 64) & 255)] * amp * 1.7;
    const px = Math.max(0, Math.min(w - 1.001, x + dx)), py = Math.max(0, Math.min(h - 1.001, y + dy)), x0 = px | 0, y0 = py | 0, fx = px - x0, fy = py - y0, d = (y * w + x) * 4, i = (y0 * w + x0) * 4, j = i + (y0 < h - 1 ? w * 4 : 0), n = x0 < w - 1 ? 4 : 0;
    const a = s[i + 3] * (1 - fx) * (1 - fy), b = s[i + n + 3] * fx * (1 - fy), c0 = s[j + 3] * (1 - fx) * fy, e = s[j + n + 3] * fx * fy, al = a + b + c0 + e; if (al < 1) continue;
    const bl = noise[((y * 0.62 * f + seed * 53) & 255) * N + ((x * 0.62 * f + seed * 29) & 255)] * 1.6, k = 1 + bl * wash + grain[((y & 255) * N + (x & 255))] * tooth, lift = Math.max(0, bl) * wash * 60;
    o[d] = (s[i] * a + s[i + n] * b + s[j] * c0 + s[j + n] * e) / al * k + lift; o[d + 1] = (s[i + 1] * a + s[i + n + 1] * b + s[j + 1] * c0 + s[j + n + 1] * e) / al * k + lift; o[d + 2] = (s[i + 2] * a + s[i + n + 2] * b + s[j + 2] * c0 + s[j + n + 2] * e) / al * (1 + (k - 1) * 0.6) + lift; o[d + 3] = al;
  }
  g.putImageData(out, 0, 0); return c;
}

// Pincel en unidades de ladrillo, con el eje Y hacia arriba
class Pen {
  constructor(g, u, lw = 0.045) { this.g = g; this.u = u; this.lw = Math.max(lw, 1.1 / u); }
  path(f) { this.g.beginPath(); f(this.g); return this; }
  poly(p) { return this.path(g => { for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }); }
  rect(x, y, w, h) { return this.path(g => g.rect(x, y, w, h)); }
  circ(x, y, r, ry = r) { return this.path(g => g.ellipse(x, y, r, ry, 0, 0, TAU)); }
  // Relleno con charco de pigmento en el borde y luz desde la izquierda
  fill(col, { ink = 1, pool = 1, light = 1 } = {}) {
    const g = this.g; g.fillStyle = col; g.fill(); g.save(); g.clip(); g.lineJoin = 'round';
    if (pool) { g.strokeStyle = shade(col, -0.45); for (const [w, a] of [[0.3, 0.1], [0.18, 0.12], [0.09, 0.2]]) { g.globalAlpha = a * pool; g.lineWidth = w; g.stroke(); } }
    g.restore(); if (light) { } if (ink) this.ink(INK, ink); return this;
  }
  ink(col = INK, k = 1, a = 0.92) { const g = this.g; g.strokeStyle = col; g.lineWidth = this.lw * k; g.lineJoin = g.lineCap = 'round'; g.globalAlpha = a; g.stroke(); g.globalAlpha = 1; return this; }
  line(p, col = INK, k = 0.7, a = 0.85) { this.path(g => { for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); }); return this.ink(col, k, a); }
  // Banda de azulejos con flor de cuatro hojas
  tiles(x, y, w, h, s = 0.25, col = COBALT, alt = '#e9b44c') {
    const g = this.g; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = GLAZE; g.fillRect(x, y, w, h);
    for (let i = 0; i < w / s; i++) for (let j = 0; j < h / s; j++) { const cx = x + (i + 0.5) * s, cy = y + (j + 0.5) * s, r = s / 2; g.fillStyle = col; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(cx + a * r, cy + b * r); g.arc(cx + a * r, cy + b * r, r * 0.62, 0, TAU); g.fill(); } g.beginPath(); g.moveTo(cx, cy + r * 0.62); g.quadraticCurveTo(cx, cy, cx + r * 0.62, cy); g.quadraticCurveTo(cx, cy, cx, cy - r * 0.62); g.quadraticCurveTo(cx, cy, cx - r * 0.62, cy); g.quadraticCurveTo(cx, cy, cx, cy + r * 0.62); g.fill(); g.fillStyle = alt; g.beginPath(); g.arc(cx, cy, r * 0.2, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = s * 0.07; g.beginPath(); for (let i = 0; i <= w / s; i++) { g.moveTo(x + i * s, y); g.lineTo(x + i * s, y + h); } for (let j = 0; j <= h / s; j++) { g.moveTo(x, y + j * s); g.lineTo(x + w, y + j * s); } g.stroke(); g.restore(); return this.rect(x, y, w, h).ink(INK, 0.6, 0.7);
  }
  window(x, y, w, h, frame = GLAZE, arch = 0) {
    const f = 0.055, shape = (d) => this.path(g => { const l = x - w / 2 - d, r = x + w / 2 + d, b = y - h / 2 - d, t = y + h / 2 + d; g.moveTo(l, b); g.lineTo(r, b); if (arch) { g.lineTo(r, t - w / 2); g.arc(x, t - w / 2 - d, w / 2 + d, 0, Math.PI); } else { g.lineTo(r, t); g.lineTo(l, t); } g.closePath(); });
    shape(f).fill(frame, { pool: 0.4, ink: 0.7 }); shape(0).fill('#34508f', { pool: 0.8, ink: 0.6 }); return this;
  }
  leaves(x, y, w, n, seed = 1, flower) { const r = mulberry(seed * 991), g = this.g; for (let i = 0; i < n; i++) { const a = x + r() * w, b = y + (r() - 0.3) * 0.13; g.fillStyle = ['#6f9a6b', '#4f8060', '#8fb27c'][i % 3]; g.beginPath(); g.ellipse(a, b, 0.075, 0.045, r() * 3, 0, TAU); g.fill(); } if (flower) for (let i = 0; i < n / 3; i++) { g.fillStyle = flower; g.beginPath(); g.arc(x + r() * w, y + r() * 0.13, 0.04, 0, TAU); g.fill(); } return this; }
}

const WALL = [['#f6efdd', '#e2673f'], ['#f0c465', '#2456a8'], ['#eeb3a3', '#3f8f78']];
const DRAW = {
  casa(p, v) {
    const [w, a] = WALL[v]; p.rect(0, 0, 2, 2).fill(w); p.tiles(0.03, 0.03, 1.94, 0.5); p.rect(0, 1.86, 2, 0.14).fill(shade(w, 0.35), { ink: 0.7, pool: 0.5 });
    p.window(0.55, 1.38, 0.5, 0.5, GLAZE); p.window(1.45, 1.38, 0.5, 0.5, GLAZE); for (const x of [0.15, 0.95, 1.05, 1.85]) p.rect(x - 0.07, 1.13, 0.14, 0.5).fill(a, { ink: 0.5, pool: 0.5 });
    p.path(g => { g.moveTo(0.68, 0.02); g.lineTo(0.68, 0.55); g.arc(1, 0.55, 0.32, Math.PI, 0, true); g.lineTo(1.32, 0.02); g.closePath(); }).fill(a, { ink: 0.8 }); p.circ(1.2, 0.42, 0.035).fill('#f3c95a', { ink: 0.3, pool: 0 }); p.line([1, 0.03, 1, 0.84], INK, 0.4, 0.5);
    for (let i = 0; i < 7; i++) p.path(g => { const x = 0.3 + i * 0.2; g.moveTo(x, 1.03); g.lineTo(x + 0.2, 1.03); g.lineTo(x + 0.2, 0.86); g.arc(x + 0.1, 0.86, 0.1, 0, Math.PI, true); g.closePath(); }).fill(i % 2 ? GLAZE : a, { ink: 0.5, pool: 0.5 });
  },
  muro(p, v) {
    const [w, a] = WALL[(v + 1) % 3]; p.rect(0, 0, 2, 1).fill(w); p.tiles(0.03, 0.03, 0.5, 0.94, 0.25); p.tiles(1.47, 0.03, 0.5, 0.94, 0.25); p.window(1, 0.5, 0.56, 0.56, GLAZE); p.rect(0.62, 0.05, 0.76, 0.13).fill(a, { ink: 0.7 }); p.leaves(0.64, 0.2, 0.7, 12, v + 3, '#e2673f');
  },
  balcon(p, v) {
    const [w, a] = WALL[(v + 2) % 3]; p.poly([0, 0, 2, 0, 2, 1, 1, 1, 1, 3, 0, 3]).fill(w); p.rect(0, 2.84, 1, 0.16).fill(shade(w, 0.4), { ink: 0.7, pool: 0.5 }); p.window(0.5, 2.12, 0.5, 0.66, GLAZE, 1); p.rect(0.12, 1.3, 0.76, 0.24).fill(a, { ink: 0.7 }); p.leaves(0.14, 1.56, 0.72, 11, v + 9, '#f3c95a');
    p.tiles(0.05, 0.05, 0.75, 0.75); p.rect(0.95, 0.03, 1.02, 0.14).fill(shade(w, 0.4), { ink: 0.7 }); for (let i = 0; i < 6; i++) p.path(g => g.ellipse(1.08 + i * 0.157, 0.47, 0.05, 0.27, 0, 0, TAU)).fill(GLAZE, { ink: 0.6, pool: 0.5 }); p.rect(0.95, 0.76, 1.03, 0.22).fill(a, { ink: 0.8 });
  },
  mirador(p, v) {
    const [w, a] = WALL[v]; p.poly([0, 0, 1, 0, 1, 2, 2, 2, 2, 3, 0, 3]).fill(w); p.tiles(0.03, 0.03, 0.94, 0.75); p.window(0.5, 1.32, 0.42, 0.62, GLAZE, 1);
    p.rect(0.86, 2.04, 1.1, 0.16).fill(a, { ink: 0.7 }); p.rect(0.03, 2.82, 1.95, 0.16).fill(a, { ink: 0.7 }); p.window(1.45, 2.5, 0.72, 0.5, '#e9b44c'); p.line([1.09, 2.5, 1.81, 2.5], '#e9b44c', 0.8, 1); p.window(0.48, 2.5, 0.4, 0.44, GLAZE); p.line([1, 2, 1.5, 2], INK, 0.6);
  },
  tranvia(p, v) {
    const c = ['#efbe45', '#7fb0a4', '#e2805f'][v]; p.poly([0, 0.05, 0.2, 0, 2.8, 0, 3, 0.05, 3, 1.25, 2.8, 1.5, 0.2, 1.5, 0, 1.25]).fill(c); p.path(g => g.rect(0.02, 0.36, 2.96, 0.13)).fill(GLAZE, { ink: 0.6, pool: 0.4 }); p.poly([0.04, 1.24, 2.96, 1.24, 2.78, 1.48, 0.22, 1.48]).fill(GLAZE, { ink: 0.7 });
    for (const x of [0.8, 1.5, 2.2]) p.window(x, 0.86, 0.5, 0.52, shade(c, 0.5)); for (const x of [0.28, 2.72]) p.window(x, 0.8, 0.24, 0.62, shade(c, 0.5)); for (const x of [0.75, 2.25]) { p.circ(x, 0.2, 0.19).fill('#51648f'); p.circ(x, 0.2, 0.07).fill('#e9b44c', { ink: 0.5 }); } p.circ(1.5, 0.22, 0.1).fill('#fff3c2', { ink: 0.7 });
  },
  cupula(p, v) {
    const c = ['#5fa0a8', '#e9b44c', '#e2805f'][v]; p.poly(KINDS[5].p[0]).path(g => { g.moveTo(0.04, 0.4); g.bezierCurveTo(0.05, 1, 0.42, 1.34, 0.68, 1.35); g.lineTo(1.32, 1.35); g.bezierCurveTo(1.58, 1.34, 1.95, 1, 1.96, 0.4); g.closePath(); }).fill(c);
    const g = p.g; g.save(); g.clip(); for (let j = 0; j < 6; j++) for (let i = -1; i < 9; i++) p.path(g => g.arc((i + (j % 2) / 2) * 0.27, 1.22 - j * 0.16, 0.14, Math.PI, TAU)).ink(shade(c, -0.55), 0.5, 0.6); for (const x of [0.45, 1, 1.55]) p.path(g => { g.moveTo(1 + (x - 1) * 0.45, 1.35); g.quadraticCurveTo(x, 1, x, 0.4); }).ink(GLAZE, 1.6, 0.9); g.restore();
    p.rect(0, 0, 2, 0.42).fill(GLAZE); p.tiles(0.04, 0.05, 1.92, 0.25); p.rect(0.62, 1.26, 0.76, 0.09).fill('#e9b44c', { ink: 0.7 }); p.window(1, 0.63, 0.42, 0.5, GLAZE, 1);
  },
  chimenea(p, v) {
    const c = ['#d9775a', '#e4a08c', '#c98a4b'][v]; p.rect(0.08, 0, 0.84, 2.3).fill(c); const g = p.g; g.save(); p.rect(0.08, 0, 0.84, 2.3); g.clip(); for (let j = 0; j < 14; j++) { p.line([0, j * 0.18, 1, j * 0.18], shade(c, -0.4), 0.45, 0.6); for (let i = 0; i < 4; i++) p.line([(i + (j % 2) / 2) * 0.3, j * 0.18, (i + (j % 2) / 2) * 0.3, j * 0.18 + 0.18], shade(c, -0.4), 0.45, 0.6); if (j % 3 === 1) p.rect(((j % 2) / 2 + 1) * 0.3, j * 0.18, 0.3, 0.18).fill(shade(c, 0.3), { ink: 0, pool: 0.6 }); } g.restore();
    p.tiles(0.08, 1.15, 0.84, 0.42, 0.21); p.rect(0, 0, 1, 0.16).fill(GLAZE, { ink: 0.8 }); p.rect(0, 2.2, 1, 0.3).fill(GLAZE); p.rect(0.12, 2.3, 0.76, 0.12).fill('#4b5b88', { ink: 0.5 });
  },
  banera(p) {
    p.circ(1.5, 0.42, 1.18, 0.4).fill('#cfe8ee', { ink: 0 }); for (const [x, y, r] of [[0.7, 0.62, 0.2], [1.05, 0.7, 0.24], [1.95, 0.7, 0.23], [2.3, 0.62, 0.2]]) p.circ(x, y, r).fill('#ffffff', { ink: 0.5, pool: 0.3 });
    p.path(g => { g.moveTo(0, 1.5); g.lineTo(0.4, 1.5); g.lineTo(0.42, 0.62); g.quadraticCurveTo(0.45, 0.5, 0.7, 0.5); g.lineTo(2.3, 0.5); g.quadraticCurveTo(2.55, 0.5, 2.58, 0.62); g.lineTo(2.6, 1.5); g.lineTo(3, 1.5); g.lineTo(2.97, 0.5); g.quadraticCurveTo(2.9, 0.12, 2.5, 0.12); g.lineTo(0.5, 0.12); g.quadraticCurveTo(0.1, 0.12, 0.03, 0.5); g.closePath(); }).fill(GLAZE);
    for (const x of [0.2, 2.8]) p.rect(x - 0.2, 1.38, 0.4, 0.12).fill('#e9b44c', { ink: 0.8 }); for (const x of [0.5, 2.5]) p.poly([x - 0.18, 0.02, x + 0.18, 0.02, x + 0.1, 0.2, x - 0.1, 0.2]).fill('#e9b44c', { ink: 0.8 }); for (let i = 0; i < 6; i++) p.circ(0.75 + i * 0.3, 0.31, 0.055).fill(COBALT, { ink: 0, pool: 0 }); p.line([0.5, 0.22, 2.5, 0.22], COBALT, 0.6); p.line([0.5, 0.41, 2.5, 0.41], COBALT, 0.6);
  },
  vaca(p, v) {
    const s = [COBALT, '#c9654a', '#3f8f78'][v]; p.path(g => { g.moveTo(0.05, 1.3); g.quadraticCurveTo(-0.1, 1, 0.04, 0.72); }).ink(INK, 1.4); p.circ(0.05, 0.7, 0.07).fill(s, { ink: 0.5 });
    p.path(g => { g.moveTo(0, 0); g.lineTo(0.5, 0); g.lineTo(0.5, 0.55); g.lineTo(1.5, 0.55); g.lineTo(1.5, 0); g.lineTo(2, 0); g.lineTo(2.02, 0.7); g.lineTo(2.1, 1.44); g.quadraticCurveTo(1.9, 1.5, 1.7, 1.5); g.lineTo(0.25, 1.5); g.quadraticCurveTo(0, 1.5, 0, 1.2); g.closePath(); }).fill(GLAZE);
    const g = p.g; g.save(); g.clip(); for (const [x, y, r] of [[0.35, 1.25, 0.3], [1.15, 1.02, 0.34], [1.72, 1.4, 0.2], [0.1, 0.5, 0.2]]) { p.path(g => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.moveTo(x, y); g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.5, r * 0.44, r * 0.3, a, 0, TAU); } }).fill(s, { ink: 0, pool: 0.6 }); p.circ(x, y, r * 0.22).fill('#f3c95a', { ink: 0, pool: 0 }); } g.restore();
    p.rect(0.02, 0, 0.46, 0.14).fill('#51648f', { ink: 0.6 }); p.rect(1.52, 0, 0.46, 0.14).fill('#51648f', { ink: 0.6 }); p.circ(1.05, 0.52, 0.17, 0.12).fill('#eeb3a3', { ink: 0.6 });
    for (const x of [2.1, 2.68]) p.path(g => { g.moveTo(x - 0.07, 1.72); g.quadraticCurveTo(x, 1.95, x + (x < 2.4 ? -0.06 : 0.08), 1.9); g.lineTo(x + 0.08, 1.7); }).fill('#f3dfae', { ink: 0.7 }); p.circ(1.94, 1.55, 0.13, 0.08).fill(s, { ink: 0.6 }); p.circ(2.84, 1.55, 0.1, 0.08).fill(s, { ink: 0.6 });
    p.path(g => { g.moveTo(2.02, 1.72); g.quadraticCurveTo(2.42, 1.88, 2.8, 1.7); g.lineTo(2.88, 1.15); g.quadraticCurveTo(2.42, 0.86, 1.98, 1.15); g.closePath(); }).fill(GLAZE); p.circ(2.44, 1.14, 0.38, 0.19).fill('#eeb3a3', { ink: 0.8 }); p.circ(2.3, 1.15, 0.035).fill(INK, { ink: 0, pool: 0 }); p.circ(2.58, 1.15, 0.035).fill(INK, { ink: 0, pool: 0 });
    for (const x of [2.24, 2.62]) { p.circ(x, 1.52, 0.095, 0.11).fill('#fff', { ink: 0.6, pool: 0 }); p.circ(x + 0.02, 1.5, 0.05).fill(INK, { ink: 0, pool: 0 }); } p.circ(2, 0.98, 0.09).fill('#e9b44c', { ink: 0.7 });
  },
  reloj(p, v) {
    const c = ['#e9b44c', '#5fa0a8', '#d9775a'][v]; p.poly(KINDS[9].p[0]).fill(c); p.circ(1, 1, 0.84).fill(GLAZE); p.circ(1, 1, 0.7).ink(COBALT, 0.6); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 3 ? 0.62 : 0.57; p.line([1 + Math.cos(a) * r, 1 + Math.sin(a) * r, 1 + Math.cos(a) * 0.7, 1 + Math.sin(a) * 0.7], INK, i % 3 ? 0.8 : 1.6); } for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; p.circ(1 + Math.cos(a) * 0.93, 1 + Math.sin(a) * 0.93, 0.045).fill(COBALT, { ink: 0, pool: 0 }); }
    p.path(g => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.moveTo(1, 1); g.ellipse(1 + Math.cos(a) * 0.17, 1 + Math.sin(a) * 0.17, 0.15, 0.07, a, 0, TAU); } }).fill('#a9c6e4', { ink: 0, pool: 0.5 });
  },
  arco(p, v) {
    const [w] = WALL[(v + 1) % 3]; p.path(g => { g.moveTo(0, 0); g.lineTo(0.75, 0); g.lineTo(0.75, 0.55); g.arc(1.5, 0.52, 0.75, Math.PI, 0, true); g.lineTo(2.25, 0); g.lineTo(3, 0); g.lineTo(3, 2); g.lineTo(0, 2); g.closePath(); }).fill(w); p.tiles(0.04, 1.5, 2.92, 0.42, 0.21);
    for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * Math.PI, b = 0.13; p.path(g => { g.arc(1.5, 0.52, 0.78, a - b, a + b); g.arc(1.5, 0.52, 1, a + b, a - b, true); g.closePath(); }).fill(i % 2 ? GLAZE : '#e2805f', { ink: 0.6, pool: 0.6 }); } for (const x of [0, 2.25]) { p.rect(x, 0, 0.75, 0.16).fill(GLAZE, { ink: 0.8 }); p.rect(x + 0.14, 0.28, 0.46, 0.5).fill(shade(w, -0.12), { ink: 0.5 }); }
  },
  escalera(p, v) {
    const [w, a] = WALL[v]; p.poly([0, 0, 2, 0, 2, 2, 1, 2, 1, 1, 0, 1]).fill(w); p.tiles(0.04, 0.72, 0.95, 0.24, 0.24); p.tiles(1.04, 1.72, 0.92, 0.24, 0.24);
    p.path(g => { g.moveTo(0.3, 0.02); g.lineTo(0.3, 0.32); g.arc(0.52, 0.32, 0.22, Math.PI, 0, true); g.lineTo(0.74, 0.02); g.closePath(); }).fill(a, { ink: 0.8 }); for (let i = 0; i < 4; i++) p.rect(0.98 + i * 0.25, 0.02, 0.98 - i * 0.25, 0.2 + i * 0.18).fill(i % 2 ? GLAZE : shade(w, 0.35), { ink: 0.6, pool: 0.6 }); p.window(1.5, 1.32, 0.46, 0.44, GLAZE);
  },
  buhardilla(p, v) {
    const c = ['#d9775a', '#5f8fb8', '#c4526f'][v], w = WALL[v][0]; p.rect(0, 0, 3, 1).fill(c); const g = p.g; g.save(); p.rect(0, 0, 3, 1); g.clip(); for (let j = 0; j < 5; j++) for (let i = -1; i < 14; i++) p.path(g => { const x = (i + (j % 2) / 2) * 0.24, y = 0.96 - j * 0.2; g.moveTo(x, y + 0.08); g.lineTo(x, y); g.arc(x + 0.12, y, 0.12, Math.PI, TAU); g.lineTo(x + 0.24, y + 0.08); }).ink(shade(c, -0.5), 0.55, 0.7); g.restore();
    p.rect(0, 0, 3, 0.15).fill(GLAZE, { ink: 0.8 }); p.rect(1, 0.7, 1, 1.3).fill(w); p.window(1.5, 1.32, 0.52, 0.66, GLAZE, 1); p.rect(1, 1.84, 1, 0.16).fill(c, { ink: 0.8 });
  },
  andamio(p) { p.rect(0, 0, 2, 0.25).fill('#d8a766'); p.line([0.1, 0.13, 1.9, 0.14], '#8b5f33', 0.6); for (const x of [0.15, 0.7, 1.3, 1.85]) p.circ(x, 0.12, 0.03).fill('#6a5a55', { ink: 0, pool: 0 }); p.line([0.66, 0, 0.66, 0.25], INK, 0.5); p.line([1.34, 0, 1.34, 0.25], INK, 0.5); },
  pajaro(p) {
    p.poly([0.02, 0.5, -0.3, 0.62, -0.26, 0.38]).fill(COBALT, { ink: 0.7 }); p.circ(0.62, 0.52, 0.6, 0.5).fill('#6f9bd1'); p.circ(0.7, 0.36, 0.4, 0.29).fill(GLAZE, { ink: 0 }); p.circ(0.98, 0.86, 0.3, 0.27).fill('#6f9bd1'); p.poly([1.22, 0.92, 1.68, 0.78, 1.22, 0.7]).fill('#e9b44c'); p.line([1.24, 0.81, 1.5, 0.79], INK, 0.5); p.circ(1.05, 0.93, 0.085).fill('#fff', { ink: 0.6, pool: 0 }); p.circ(1.07, 0.92, 0.045).fill(INK, { ink: 0, pool: 0 }); p.line([0.9, 1.05, 1.13, 1.02], INK, 1.1); for (const x of [0.5, 0.75]) p.line([x, 0.08, x, -0.02, x + 0.12, -0.02], '#c9654a', 1.2, 1); p.path(g => { for (let i = 0; i < 5; i++) { g.moveTo(0.95, 1.1); g.ellipse(0.93 - i * 0.05, 1.16, 0.03, 0.09, i * 0.35, 0, TAU); } }).fill(COBALT, { ink: 0.4 });
  },
};

// ---------- Estampas ----------
export class Stamps {
  constructor(u) { this.u = u; this.map = new Map(); }
  // Devuelve un lienzo con margen PAD alrededor de la caja de la pieza
  piece(kind, v, fl) {
    const mod = fl & F.cem ? 1 : fl & F.soap ? 2 : 0, key = kind * 100 + v * 10 + mod * 3 + (fl & F.ivy ? 1 : 0); let c = this.map.get(key); if (c) return c;
    const K = KINDS[kind], u = this.u, w = K.w + PAD * 2, h = K.h + PAD * 2; c = canvas(w * u, h * u); const g = c.getContext('2d'); g.setTransform(u, 0, 0, -u, PAD * u, (K.h + PAD) * u); const p = new Pen(g, u); DRAW[K.k](p, v % 3);
    if (mod === 1) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(152,160,172,.78)'; g.fillRect(-1, -1, 9, 9); const r = mulberry(kind + 5); for (let i = 0; i < 26; i++) p.circ(r() * K.w, r() * K.h, 0.02 + r() * 0.04).fill('#6e7891', { ink: 0, pool: 0 }); for (let i = 0; i < 4; i++) { const x = r() * K.w, y = r() * K.h; p.line([x, y, x + 0.2, y - 0.12, x + 0.27, y - 0.32], '#5b6480', 0.8); } g.globalCompositeOperation = 'source-over'; }
    if (mod === 2) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(150,222,226,.3)'; g.fillRect(-1, -1, 9, 9); g.globalCompositeOperation = 'source-over'; const r = mulberry(kind + 8); for (const q of K.p) for (let i = 0; i < q.length; i += 2) for (let n = 0; n < 5; n++) { const j = (i + 2) % q.length, t = r(), x = q[i] + (q[j] - q[i]) * t, y = q[i + 1] + (q[j + 1] - q[i + 1]) * t; p.circ(x, y, 0.05 + r() * 0.07).fill('#f6fdff', { ink: 0.4, pool: 0.3 }); } }
    watercolor(c, u * 0.022, 0.13, 0.03, u / 46, kind + v * 3);
    if (fl & F.ivy) { const r = mulberry(kind * 3 + 1), q = K.p; for (const l of q) for (let i = 0; i < l.length; i += 2) { const j = (i + 2) % l.length, n = Math.ceil(Math.hypot(l[j] - l[i], l[j + 1] - l[i + 1]) * 7); for (let m = 0; m < n; m++) { const t = r(), x = l[i] + (l[j] - l[i]) * t + (r() - 0.5) * 0.18, y = l[i + 1] + (l[j + 1] - l[i + 1]) * t + (r() - 0.5) * 0.18, a = r() * TAU; p.path(g => g.ellipse(x, y, 0.1, 0.06, a, 0, TAU)).fill(['#5b8f5a', '#3f7a55', '#8bb06a'][m % 3], { ink: 0.35, pool: 0.4 }); } } }
    this.map.set(key, c); return c;
  }
  get(key, w, h, f, amp = 0.022, wash = 0.13) { let c = this.map.get(key); if (c) return c; const u = this.u; c = canvas(w * u, h * u); const g = c.getContext('2d'); g.setTransform(u, 0, 0, -u, 0, h * u); f(new Pen(g, u), g); if (amp) watercolor(c, u * amp, wash, 0.03, u / 46, key.length); this.map.set(key, c); return c; }

  // Vecinos: cabeza y hombros, cuatro ánimos (0 tranquilo, 1 contento, 2 asustado, 3 parpadeo)
  person(i, mood) {
    return this.get(`v${i}-${mood}`, 0.6, 0.6, p => {
      const r = mulberry(i * 17 + 3), skin = ['#f3cba6', '#d99e74', '#a8704c', '#f7d9bd'][i % 4], cloth = ['#e2673f', '#2456a8', '#3f8f78', '#e9b44c', '#c4526f'][i % 5], hair = ['#5a3a2c', '#e9b44c', '#8b8f9c', '#2b2f45', '#c4623a'][(i * 3) % 5];
      p.path(g => { g.moveTo(0.1, 0); g.quadraticCurveTo(0.12, 0.2, 0.3, 0.2); g.quadraticCurveTo(0.48, 0.2, 0.5, 0); }).fill(cloth, { ink: 0.6 }); if (mood === 2) for (const x of [0.1, 0.5]) p.circ(x, 0.3, 0.05).fill(skin, { ink: 0.6 });
      if (i % 3 === 1) p.circ(0.3, 0.33, 0.2, 0.2).fill(hair, { ink: 0.6 }); p.circ(0.3, 0.3, 0.155, 0.15).fill(skin, { ink: 0.7 }); if (i % 3 === 0) p.path(g => { g.arc(0.3, 0.33, 0.165, 0.1, Math.PI - 0.1); }).fill(hair, { ink: 0.5 }); if (i % 3 === 2) { p.rect(0.12, 0.38, 0.36, 0.04).fill(cloth, { ink: 0.5 }); p.rect(0.19, 0.4, 0.22, 0.13).fill(cloth, { ink: 0.6 }); }
      const e = 0.026; for (const x of [0.245, 0.355]) mood === 3 ? p.line([x - 0.03, 0.3, x + 0.03, 0.3], INK, 0.7) : mood === 2 ? (p.circ(x, 0.31, 0.042).fill('#fff', { ink: 0.5, pool: 0 }), p.circ(x, 0.31, 0.018).fill(INK, { ink: 0, pool: 0 })) : p.circ(x, 0.305, e).fill(INK, { ink: 0, pool: 0 });
      if (mood === 2) p.circ(0.3, 0.22, 0.035, 0.045).fill('#8c3a3a', { ink: 0, pool: 0 }); else p.path(g => g.arc(0.3, 0.25, mood === 1 ? 0.05 : 0.03, Math.PI, TAU)).ink('#8c3a3a', 0.8); if (mood === 1) for (const x of [0.2, 0.4]) p.circ(x, 0.255, 0.025).fill('#e98a7a', { ink: 0, pool: 0 }); if (r() > 0.75 && i % 3 === 0) p.path(g => { g.moveTo(0.22, 0.255); g.quadraticCurveTo(0.3, 0.29, 0.38, 0.255); }).ink(hair, 1.6);
    }, 0.01, 0.05);
  }
  balloon(c) {
    return this.get('b' + c, 1.7, 2.1, (p, g) => { const col = TEAM[c]; p.path(g => { g.moveTo(0.85, 0.22); g.bezierCurveTo(0.5, 0.5, 0.1, 0.8, 0.1, 1.28); g.bezierCurveTo(0.1, 1.75, 0.45, 2, 0.85, 2); g.bezierCurveTo(1.25, 2, 1.6, 1.75, 1.6, 1.28); g.bezierCurveTo(1.6, 0.8, 1.2, 0.5, 0.85, 0.22); }).fill(col); g.save(); g.clip(); for (const x of [0.38, 1.32]) p.path(g => { g.moveTo(0.85, 0.15); g.quadraticCurveTo(x - (x < 1 ? 0.12 : -0.12), 1.2, 0.85, 2.05); }).ink(GLAZE, 1.4, 0.8); p.path(g => { g.rect(0, 1.12, 1.7, 0.3); }).fill(GLAZE, { ink: 0.6, pool: 0.3 }); for (let i = 0; i < 7; i++) p.path(g => { const x = 0.13 + i * 0.24; g.moveTo(x, 1.27); g.lineTo(x + 0.1, 1.37); g.lineTo(x + 0.2, 1.27); g.lineTo(x + 0.1, 1.17); g.closePath(); }).fill(COBALT, { ink: 0, pool: 0 }); p.circ(0.45, 1.65, 0.12, 0.2).fill('rgba(255,255,255,.55)', { ink: 0, pool: 0 }); g.restore(); p.poly([0.76, 0.1, 0.94, 0.1, 0.88, 0.26, 0.82, 0.26]).fill(shade(col, -0.25), { ink: 0.7 }); });
  }
  islet(c) { // plaza de 5 ladrillos sobre una roca flotante; la superficie queda a 4.4 del borde inferior
    return this.get('i' + c, 7.4, 7.4, (p, g) => {
      const col = TEAM[c], cx = 3.7, y = 4.4; for (const [x, l] of [[2.2, 1.1], [3.1, 1.5], [4.4, 1.2], [5, 0.8]]) p.path(g => { g.moveTo(x, y - 2); g.bezierCurveTo(x + 0.2, y - 2.6, x - 0.25, y - 2.8, x + 0.05, y - 2.4 - l); }).ink('#6f8a62', 1.2);
      p.path(g => { g.moveTo(cx - 2.8, y - 0.35); g.bezierCurveTo(cx - 2.9, y - 1.3, cx - 1.7, y - 1.6, cx - 1.5, y - 2.4); g.bezierCurveTo(cx - 1.1, y - 3.2, cx - 0.4, y - 3.1, cx, y - 3.9); g.bezierCurveTo(cx + 0.4, y - 3, cx + 1, y - 3, cx + 1.4, y - 2.2); g.bezierCurveTo(cx + 1.8, y - 1.5, cx + 2.8, y - 1.4, cx + 2.8, y - 0.35); g.closePath(); }).fill('#c9a587');
      g.save(); g.clip(); for (const [x, yy, w, h, k] of [[1.4, 3.2, 1.4, 0.7, 0], [2.7, 2.6, 1.3, 0.8, 1], [4.1, 3.1, 1.5, 0.8, 2], [5.1, 3.5, 1.1, 0.6, 0], [3.2, 1.7, 1, 0.7, 2], [4.3, 2.1, 0.8, 0.6, 1]]) p.path(g => { g.moveTo(x, yy); g.lineTo(x + w * 0.5, yy + h * 0.35); g.lineTo(x + w, yy); g.lineTo(x + w * 0.6, yy - h); g.closePath(); }).fill(['#b98d78', '#dcc0a0', '#a8857f'][k], { ink: 0.5, pool: 0.6 }); g.restore();
      p.path(g => { g.moveTo(cx - 3.05, y - 0.42); g.quadraticCurveTo(cx - 2.6, y - 0.85, cx - 2.1, y - 0.55); g.quadraticCurveTo(cx - 1.2, y - 1, cx - 0.4, y - 0.58); g.quadraticCurveTo(cx + 0.5, y - 1.05, cx + 1.3, y - 0.6); g.quadraticCurveTo(cx + 2.2, y - 0.95, cx + 3.05, y - 0.42); g.lineTo(cx + 2.7, y - 0.3); g.lineTo(cx - 2.7, y - 0.3); g.closePath(); }).fill('#8db07e');
      p.rect(cx - 2.5, y - 0.5, 5, 0.5).fill(GLAZE); p.tiles(cx - 2.46, y - 0.46, 4.92, 0.36, 0.36, col === '#2c69b8' ? COBALT : shade(col, -0.12)); p.rect(cx - 2.5, y - 0.1, 5, 0.1).fill(shade(col, 0.15), { ink: 0.8, pool: 0.5 });
      // farola, macetero y banderola fuera del solar
      p.line([0.75, y - 0.4, 0.75, y + 0.9], INK, 1.6, 1); p.poly([0.58, y + 0.9, 0.92, y + 0.9, 1, y + 1.25, 0.5, y + 1.25]).fill('#fbe5a3'); p.poly([0.45, y + 1.25, 1.05, y + 1.25, 0.75, y + 1.5]).fill(col, { ink: 0.8 }); p.poly([6.45, y - 0.42, 6.95, y - 0.42, 7.05, y - 0.05, 6.35, y - 0.05]).fill('#d9775a', { ink: 0.9 }); for (const [x, yy, r] of [[6.5, 0.2, 0.26], [6.88, 0.22, 0.24], [6.7, 0.5, 0.27]]) p.circ(x, y + yy, r).fill('#7da27a', { ink: 0.7 }); for (const [x, yy] of [[6.45, 0.2], [6.8, 0.55], [6.95, 0.15], [6.65, 0.3]]) p.circ(x, y + yy, 0.06).fill('#e9b44c', { ink: 0.4, pool: 0 });
    });
  }
  cloudGoal() {
    return this.get('nube', 13, 3.4, (p, g) => { const blobs = [[1.4, 1.1, 0.9], [2.7, 1.6, 1.2], [4.2, 2, 1.25], [5.8, 1.7, 1.25], [7.3, 2.05, 1.25], [8.9, 1.75, 1.3], [10.4, 1.5, 1.15], [11.6, 1.05, 0.85]]; p.path(g => { for (const [x, y, r] of blobs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.rect(1.4, 0.25, 10.2, 1); }); g.fillStyle = '#fffaf0'; g.fill(); g.save(); g.clip(); for (const [x, y, r] of blobs) { p.path(g => g.arc(x, y - 0.12, r * 0.8, Math.PI * 1.1, TAU * 0.98)).ink('#f0b28f', 5, 0.28); p.path(g => { for (let a = 0; a < 9; a += 0.25) { const q = r * 0.6 * (1 - a / 10); g.lineTo(x + Math.cos(a + x) * q, y + Math.sin(a + x) * q); } }).ink('#7fa3d3', 1.4, 0.65); } g.fillStyle = 'rgba(127,163,211,.28)'; g.fillRect(0, 0, 13, 0.75); g.restore(); }, 0.05, 0.05);
  }
}

// ---------- Cielo de azulejo ----------
function puff(g, x, y, s, seed, a, ink) { // nube barroca con volutas
  const r = mulberry(seed), n = 5 + Math.floor(r() * 3), b = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), q = s * (0.24 + 0.24 * Math.sin(t * Math.PI) + r() * 0.07); b.push([x + (t - 0.5) * s * 2, y - q * 0.45, q]); }
  g.save(); g.beginPath(); for (const [u, v, q] of b) { g.moveTo(u + q, v); g.arc(u, v, q, 0, TAU); } g.globalAlpha = a; g.fillStyle = '#fdf9ef'; g.fill(); g.clip(); g.globalAlpha = a * 0.5; const l = g.createLinearGradient(0, y - s * 0.6, 0, y + s * 0.25); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(1, ink); g.fillStyle = l; g.fillRect(x - s * 2, y - s, s * 4, s * 2); g.restore();
  g.strokeStyle = ink; g.lineCap = 'round'; for (const [u, v, q] of b) { g.globalAlpha = a * 0.6; g.lineWidth = Math.max(1, s * 0.016); g.beginPath(); for (let k = 0; k < 9; k += 0.2) { const e = q * 0.56 * (1 - k / 11); g.lineTo(u + Math.cos(-k * 1 + 2.6) * e, v + Math.sin(-k * 1 + 2.6) * e); } g.stroke(); } g.globalAlpha = 1;
}
function farIsle(g, x, y, s, seed, col, a) { // silueta de una isla de la ciudad, en azul de azulejo
  const r = mulberry(seed); g.globalAlpha = a; g.fillStyle = col; g.strokeStyle = shade(col, -0.35); g.lineWidth = Math.max(1, s * 0.012); g.beginPath(); g.moveTo(x - s, y); g.bezierCurveTo(x - s * 0.8, y + s * 0.35, x - s * 0.2, y + s * 0.3, x, y + s * 0.85); g.bezierCurveTo(x + s * 0.25, y + s * 0.3, x + s * 0.8, y + s * 0.3, x + s, y); g.closePath(); g.fill(); g.stroke();
  let u = x - s * 0.86; while (u < x + s * 0.74) { const w = s * (0.12 + r() * 0.16), h = s * (0.25 + r() * 0.85) * (1.1 - Math.abs(u + w / 2 - x) / s * 0.8), k = Math.floor(r() * 4), t = (r() - 0.5) * 0.07; g.save(); g.translate(u + w / 2, y); g.rotate(t); g.beginPath(); g.rect(-w / 2, -h, w, h + 2); if (k === 0) { g.moveTo(-w * 0.62, -h); g.lineTo(0, -h - w * 0.95); g.lineTo(w * 0.62, -h); } else if (k === 1) { g.moveTo(w / 2, -h); g.arc(0, -h, w / 2, 0, Math.PI, true); g.moveTo(0, -h - w * 0.4); g.lineTo(0, -h - w * 0.9); } else if (k === 2) { g.rect(-w * 0.62, -h, w * 1.24, w * 0.16); } g.fill(); g.stroke(); g.fillStyle = '#fbe3ae'; for (let j = 0; j < h / (w * 0.75) - 0.6; j++) if (r() > 0.35) g.fillRect(-w * 0.12, -h + w * 0.35 + j * w * 0.75, w * 0.24, w * 0.32); g.restore(); g.fillStyle = col; u += w * (0.95 + r() * 0.25); }
  g.globalAlpha = 1;
}
export function paintSky(w, h, u) {
  const c = canvas(w, h), g = c.getContext('2d'), r = mulberry(5), l = g.createLinearGradient(0, 0, 0, h);
  for (const [k, q] of [[0, '#8db9da'], [0.3, '#bcd7e2'], [0.5, '#f1ecd9'], [0.66, '#fbd9ab'], [0.8, '#f5b38c'], [1, '#e49a8b']]) l.addColorStop(k, q); g.fillStyle = l; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const y = r() * h, k = y / h; g.globalAlpha = 0.05 + r() * 0.08; g.fillStyle = k < 0.35 ? ['#5f9acb', '#ffffff', '#a9cfe0'][i % 3] : k < 0.7 ? ['#fff6df', '#f7c08f', '#b8d3dc'][i % 3] : ['#e8846a', '#fbd3a0', '#c98aa0'][i % 3]; g.beginPath(); g.ellipse(r() * w, y, w * (0.1 + r() * 0.3), h * (0.01 + r() * 0.035), (r() - 0.5) * 0.12, 0, TAU); g.fill(); } g.globalAlpha = 1;
  // Sol dormilón de azulejo
  const S = Math.min(w, h) * 0.105, sx = w * 0.655, sy = h * 0.5; for (const [q, a] of [[3.6, 0.16], [2.7, 0.2], [2, 0.26]]) { g.globalAlpha = a; g.fillStyle = '#fff0c4'; g.beginPath(); g.arc(sx, sy, S * q, 0, TAU); g.fill(); } g.globalAlpha = 1;
  for (let i = 0; i < 24; i++) { g.save(); g.translate(sx, sy); g.rotate(i / 24 * TAU); g.beginPath(); if (i % 2) { g.moveTo(S * 1.1, -S * 0.1); g.quadraticCurveTo(S * 1.4, -S * 0.2, S * 1.55, 0); g.quadraticCurveTo(S * 1.72, S * 0.12, S * 1.86, 0); g.quadraticCurveTo(S * 1.6, S * 0.28, S * 1.42, S * 0.12); g.quadraticCurveTo(S * 1.3, 0, S * 1.1, S * 0.1); } else { g.moveTo(S * 1.1, -S * 0.11); g.lineTo(S * 1.65, 0); g.lineTo(S * 1.1, S * 0.11); } g.closePath(); g.fillStyle = i % 2 ? '#e9a23c' : '#f6cf72'; g.fill(); g.strokeStyle = '#a9682c'; g.lineWidth = Math.max(1, S * 0.018); g.stroke(); g.restore(); }
  g.beginPath(); g.arc(sx, sy, S, 0, TAU); g.fillStyle = '#f8cd66'; g.fill(); g.strokeStyle = '#a9682c'; g.lineWidth = S * 0.03; g.stroke(); g.globalAlpha = 0.35; g.fillStyle = '#ec8a5a'; for (const d of [-1, 1]) { g.beginPath(); g.arc(sx + d * S * 0.55, sy + S * 0.22, S * 0.2, 0, TAU); g.fill(); } g.globalAlpha = 1; g.strokeStyle = '#8a4f22'; g.lineCap = 'round'; g.lineWidth = S * 0.045; for (const d of [-1, 1]) { g.beginPath(); g.arc(sx + d * S * 0.36, sy - S * 0.12, S * 0.17, 0.15, Math.PI - 0.15); g.stroke(); g.beginPath(); g.arc(sx + d * S * 0.36, sy - S * 0.3, S * 0.24, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); } g.beginPath(); g.moveTo(sx, sy - S * 0.1); g.quadraticCurveTo(sx + S * 0.14, sy + S * 0.16, sx - S * 0.02, sy + S * 0.18); g.stroke(); g.beginPath(); g.arc(sx, sy + S * 0.26, S * 0.26, 0.35, Math.PI - 0.35); g.stroke();
  const q = Math.max(w * 0.55, h * 0.75);
  for (const [x, y, s, a] of [[0.12, 0.2, 0.15, 0.85], [0.44, 0.1, 0.12, 0.8], [0.9, 0.16, 0.17, 0.85], [0.27, 0.42, 0.09, 0.7], [0.99, 0.44, 0.13, 0.75]]) puff(g, x * w, y * h, s * q, Math.floor(x * 1000), a, '#5b8fc7');
  for (const [x, y, s, a] of [[0.34, 0.63, 0.075, 0.5], [0.83, 0.62, 0.09, 0.5], [0.55, 0.68, 0.06, 0.42]]) farIsle(g, x * w, y * h, s * q, Math.floor(x * 777), '#8fb0d6', a);
  for (const [x, y, s, a] of [[0.07, 0.72, 0.15, 0.8], [0.95, 0.75, 0.14, 0.78]]) farIsle(g, x * w, y * h, s * q, Math.floor(x * 555) + 3, '#5d8ac2', a);
  for (let i = 0; i < 7; i++) puff(g, (i / 6 + (r() - 0.5) * 0.08) * w, h * (0.86 + (i % 2) * 0.06), q * (0.13 + r() * 0.05), i + 40, 0.92, '#7f9fce'); g.fillStyle = 'rgba(253,249,239,.75)'; g.fillRect(0, h * 0.95, w, h);
  watercolor(c, u * 1.3, 0.05, 0.02, u, 3);
  // Junta y brillo de cada azulejo; unos cuantos quedaron mal puestos
  const t = Math.round(66 * u), src = canvas(t, t), sg = src.getContext('2d');
  for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) {
    if (r() < 0.035) { sg.clearRect(0, 0, t, t); sg.drawImage(c, x, y, t, t, 0, 0, t, t); g.fillStyle = 'rgba(120,110,120,.55)'; g.fillRect(x, y, t, t); g.save(); g.translate(x + t / 2, y + t / 2); g.rotate((r() < 0.5 ? -1 : 1) * (0.05 + r() * 0.06)); g.drawImage(src, -t / 2 + 1, -t / 2 + 1, t - 2, t - 2); g.restore(); }
    g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r() * 0.1})` : `rgba(36,86,168,${r() * 0.06})`; g.fillRect(x, y, t, t); const b = g.createLinearGradient(x, y, x + t, y + t); b.addColorStop(0, 'rgba(255,255,255,.3)'); b.addColorStop(0.28, 'rgba(255,255,255,0)'); b.addColorStop(0.85, 'rgba(36,60,120,0)'); b.addColorStop(1, 'rgba(36,60,120,.1)'); g.fillStyle = b; g.fillRect(x, y, t, t);
    if (r() < 0.05) { g.strokeStyle = 'rgba(60,80,130,.3)'; g.lineWidth = u * 0.8; g.beginPath(); let a = x + r() * t, d = y; g.moveTo(a, d); while (d < y + t) { a += (r() - 0.5) * t * 0.3; d += t * 0.22; g.lineTo(a, Math.min(d, y + t)); } g.stroke(); }
  }
  g.lineWidth = Math.max(1, 1.6 * u); for (const [o, col] of [[0, 'rgba(255,252,240,.6)'], [1.3 * u, 'rgba(50,70,120,.13)']]) { g.strokeStyle = col; g.beginPath(); for (let x = 0; x <= w; x += t) { g.moveTo(x + o, 0); g.lineTo(x + o, h); } for (let y = 0; y <= h; y += t) { g.moveTo(0, y + o); g.lineTo(w, y + o); } g.stroke(); }
  return c;
}
export function paintCloud(w, seed, u) { const c = canvas(w, w * 0.5), g = c.getContext('2d'); puff(g, w / 2, w * 0.36, w * 0.36, seed, 0.94, '#7fa6d6'); return watercolor(c, 2 * u, 0.04, 0.015, u, seed); }
export { PAD, SCAFFOLD, BIRD, mix };
