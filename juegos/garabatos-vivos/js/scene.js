// El cuaderno donde ocurre todo: cámara, decorado de cada prueba, criaturas, efectos y anotaciones al margen.
import { INK, PEN, RED, PAPER, PENCIL, FONT, DISP, wax, hatch, paper, curve, stroke, fill, line, poly, rect, oval, text, sprite, jit, setBoil, setRes } from './ink.js';
import { drawCritter, poseOf, star, part, fit } from './draw.js';
import { COLORS, rng, rigOf } from './doodle.js';
const S = Math.sin, K = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- Efectos con reserva fija ----
export class Fx {
  constructor() { this.p = Array.from({ length: 260 }, () => ({ l: 0 })); this.w = Array.from({ length: 14 }, () => ({ l: 0 })); this.i = this.j = 0; this.shake = 0; this.calm = false; }
  add(k, x, y, vx, vy, l, c, r = 4, gr = 900) { const p = this.p[this.i = (this.i + 1) % this.p.length]; Object.assign(p, { k, x, y, vx, vy, l, m: l, c, r, gr, a: Math.random() * 6, w: (Math.random() - 0.5) * 12 }); }
  splat(x, y, c, n = 12, v = 260) { for (let i = 0; i < n; i++) { const a = -Math.random() * Math.PI, s = v * (0.3 + Math.random() * 0.9); this.add('gota', x, y, K(a) * s, S(a) * s * 1.2, 0.5 + Math.random() * 0.4, c, 2 + Math.random() * 5); } }
  rays(x, y, c = INK, n = 9, r = 26) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.4; this.add('raya', x + K(a) * r * 0.5, y + S(a) * r * 0.5, K(a) * 240, S(a) * 240, 0.22 + Math.random() * 0.1, c, 3, 0); } }
  bits(x, y, c, n = 10, v = 220) { for (let i = 0; i < n; i++) this.add('miga', x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 40, (Math.random() - 0.5) * v * 2, -Math.random() * v * 1.4, 0.6 + Math.random() * 0.5, c, 3 + Math.random() * 6); }
  dust(x, y, n = 4) { for (let i = 0; i < n; i++) this.add('polvo', x + (Math.random() - 0.5) * 20, y - 2, (Math.random() - 0.5) * 110, -30 - Math.random() * 40, 0.35 + Math.random() * 0.2, PENCIL, 4 + Math.random() * 4, -40); }
  word(t, x, y, c = RED, size = 40) { const near = this.w.find(w => w.l > 0.3 && Math.abs(w.x - x) < 130 && Math.abs(w.y - y) < 60); if (near && near.size >= size) return; // un rótulo por sitio: el grande tapa al pequeño
    const w = near || this.w[this.j = (this.j + 1) % this.w.length]; Object.assign(w, { t, x, y, c, size, l: 0.85, r: (Math.random() - 0.5) * 0.4 }); }
  jolt(v) { if (!this.calm) this.shake = Math.min(14, this.shake + v); }
  step(dt) { this.shake *= Math.exp(-9 * dt); for (const p of this.p) if (p.l > 0) { p.l -= dt; p.vy += p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; } for (const w of this.w) if (w.l > 0) { w.l -= dt; w.y -= 34 * dt; } }
  draw(g) {
    for (const p of this.p) if (p.l > 0) {
      const k = Math.min(1, p.l / p.m * 2);
      if (p.k === 'gota') { g.beginPath(); g.arc(p.x, p.y, p.r * k, 0, 7); g.fillStyle = p.c; g.fill(); }
      else if (p.k === 'raya') { g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.06 * k, p.y - p.vy * 0.06 * k); g.lineCap = 'round'; g.strokeStyle = p.c; g.lineWidth = 3.4; g.stroke(); }
      else if (p.k === 'miga') { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r * k / 2, -p.r * k / 3, p.r * k, p.r * k * 0.66); g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(-p.r * k / 2, -p.r * k / 3, p.r * k, p.r * k * 0.66); g.restore(); }
      else { g.beginPath(); g.arc(p.x, p.y, p.r * (1.5 - k * 0.6), 0, 7); g.strokeStyle = p.c; g.lineWidth = 1.8 * k; g.stroke(); }
    }
    for (const w of this.w) if (w.l > 0) { const u = 0.85 - w.l, s = u < 0.1 ? 0.4 + u * 9 : 1.3 - Math.min(0.3, (u - 0.1) * 2); text(g, w.t, w.x, w.y, w.size * s, { c: w.c, font: DISP, rot: w.r, out: PAPER, ow: 9, a: Math.min(1, w.l * 4) }); }
  }
}

// ---- Piezas de decorado (en caché, con tres trazos que se turnan) ----
const BOOKS = ['MATES', 'LENGUA', 'CIENCIAS', 'HISTORIA', 'MÚSICA', 'DICTADO'];
function book(g, x, y, w, h, i) { const c = COLORS[[2, 5, 6, 3, 7, 1][i % 6]]; sprite(g, `libro${w | 0},${h | 0},${i % 6}`, x, y, w, h, q => { const n = Math.max(1, Math.round(h / 40)), bh = h / n; for (let k = 0; k < n; k++) { const o = k % 2 ? 5 : 0, col = k ? COLORS[[4, 1, 7, 5][(i + k) % 4]] : c; rect(q, o, k * bh, w - o * 1.5, bh, { f: wax(col), s: k + i, w: 2.6 }); rect(q, w - 12 - o, k * bh + 6, 12 - o * 0.4, bh - 11, { f: '#ffffff', w: 1.6, s: k }); for (let l = 0; l < 3; l++) line(q, w - 10 - o, k * bh + 9 + l * (bh - 16) / 3, w - 2 - o, k * bh + 9 + l * (bh - 16) / 3, { w: 1, c: PENCIL }); if (bh > 24 && w > 74) text(q, BOOKS[(i + k) % 6], (w - 10) / 2, k * bh + bh / 2 + 1, Math.min(22, bh * 0.5), { c: PAPER, font: DISP }); } }); }
function balls(g, x, y) { sprite(g, 'bolas', x - 8, y - 6, 78, 130, q => { [[20, 100, 25], [52, 102, 24], [36, 62, 26], [34, 24, 23]].forEach(([a, b, r], i) => { oval(q, a, b, r, r * 0.95, { f: '#ffffff', s: i, amp: 3.6, w: 2.4 }); for (let k = 0; k < 4; k++) { const u = k * 1.7 + i; curve(q, [a + K(u) * r * 0.8, b + S(u) * r * 0.7, a + K(u + 1) * r * 0.2, b + S(u + 1) * r * 0.3, a + K(u + 2.4) * r * 0.7, b + S(u + 2.4) * r * 0.6], k + i, 1.2); stroke(q, k % 2 ? PENCIL : PEN, 1.5); } }); }); }
function tack(g, x, i) { sprite(g, 'chincheta' + i % 2, x - 13, -20, 26, 22, q => { poly(q, [11, 16, 13, 0, 15, 16], { f: '#dfe5ec', w: 1.8, amp: 0.3 }); poly(q, [3, 21, 6, 13, 20, 13, 23, 21], { f: wax(i % 2 ? COLORS[2] : COLORS[1]), w: 2, amp: 0.4 }); }); }
function drop(g, x, y, t, i) { sprite(g, 'gota', x - 11, y - 14 + S(t * 3 + i) * 3, 22, 28, q => { curve(q, [11, 0, 18, 12, 20, 19, 11, 27, 2, 19, 4, 12, 11, 0], 1, 0.6, true); fill(q, PAPER); fill(q, wax(COLORS[1])); stroke(q, INK, 2.2); q.beginPath(); q.arc(7, 18, 2.6, 0, 7); fill(q, '#fff'); }); }
function notebook(g, s, t) {
  const w = s.w, x = s.x1, y = s.y1, c = COLORS[s.c];
  if (s.k === 'hoja') { const k = s.step ? S(t * 50) * 2 : 0; sprite(g, 'hoja' + (w | 0), x + k, y - 3, w, 22, q => { curve(q, [0, 4, w * 0.25, 2, w * 0.5, 5, w * 0.75, 2, w, 5, w - 3, 16, w * 0.7, 12, w * 0.4, 16, 4, 13], 2, 1, true); fill(q, '#ffffff'); stroke(q, INK, 2); line(q, 12, 9, w - 14, 9, { c: '#c7dbea', w: 1.6 }); for (let i = 1; i < w / 24; i++) line(q, i * 24, 3, i * 24 - 2, 14, { c: PENCIL, w: 1, a: 0.6 }); }); return; }
  sprite(g, `cuad${w | 0}${s.k}${s.c}`, x - 4, y - 5, w + 8, 34, q => {
    if (s.k === 'corre') for (const a of [w * 0.18, w * 0.82]) oval(q, a + 4, 27, 6.5, 6.5, { f: wax('#7d848f'), w: 2.2 });
    if (s.k === 'espiral') for (let i = 0; i < 3; i++) { const a = w * (0.25 + i * 0.25) + 4; curve(q, [a - 8, 22, a + 8, 25, a - 8, 28, a + 8, 31, a - 6, 34], i, 0.4); stroke(q, '#5f6b7d', 2.4); }
    rect(q, 7, 9, w - 6, 11, { f: '#ffffff', w: 1.8 }); line(q, 10, 13, w - 2, 13, { c: PENCIL, w: 1 }); line(q, 10, 16.5, w - 2, 16.5, { c: PENCIL, w: 1 }); rect(q, 4, 4, w, 7, { f: wax(s.k === 'espiral' ? COLORS[2] : c), w: 2.4 }); rect(q, 4, 18, w, 5, { f: wax(c), w: 2 });
    for (let i = 0; i < w / 16 - 1; i++) { q.beginPath(); q.ellipse(14 + i * 16, 4, 2.4, 5, 0, 0, 7); stroke(q, '#5f6b7d', 1.8); }
    if (s.k === 'corre') { text(q, '←  →', w / 2 + 4, 14.5, 13, { c: INK }); }
  });
}
// Dibujitos a lápiz del fondo: garabatos aburridos de alguien que no atendía en clase
const BG = [
  (g, r) => { oval(g, 60, 60, 30, 30, { c: PENCIL, w: 2.4 }); for (let i = 0; i < 10; i++) { const a = i * 0.628; line(g, 60 + K(a) * 38, 60 + S(a) * 38, 60 + K(a) * 54, 60 + S(a) * 54, { c: PENCIL, w: 2.4, s: i }); } curve(g, [48, 64, 60, 74, 72, 64], 1); stroke(g, PENCIL, 2.4); oval(g, 50, 54, 2, 2, { c: PENCIL }); oval(g, 70, 54, 2, 2, { c: PENCIL }); },
  g => { curve(g, [10, 80, 14, 54, 38, 52, 48, 26, 84, 28, 94, 50, 120, 54, 122, 80, 10, 80], 2, 1, true); stroke(g, PENCIL, 2.4); },
  g => { for (const a of [40, 72]) { line(g, a, 14, a, 108, { c: PENCIL }); line(g, 10, a - 6, 104, a - 6, { c: PENCIL }); } line(g, 14, 14, 30, 28, { c: RED, a: 0.6 }); line(g, 30, 14, 14, 28, { c: RED, a: 0.6 }); oval(g, 56, 50, 10, 10, { c: PEN, a: 0.5 }); line(g, 82, 80, 98, 96, { c: RED, a: 0.6 }); line(g, 98, 80, 82, 96, { c: RED, a: 0.6 }); oval(g, 22, 50, 10, 10, { c: PEN, a: 0.5 }); },
  g => { poly(g, [10, 60, 120, 20, 70, 96, 56, 70], { c: PENCIL }); line(g, 56, 70, 120, 20, { c: PENCIL }); curve(g, [6, 90, 20, 100, 30, 88, 44, 100], 1); stroke(g, PENCIL, 1.6); },
  g => { poly(g, [20, 110, 20, 60, 60, 26, 100, 60, 100, 110], { c: PENCIL }); rect(g, 50, 78, 20, 32, { c: PENCIL }); rect(g, 28, 66, 16, 16, { c: PENCIL }); line(g, 80, 42, 80, 20, { c: PENCIL }); curve(g, [80, 16, 90, 4, 80, -4], 1); stroke(g, PENCIL, 1.8); },
  g => { for (let i = 0; i < 5; i++) { const a = i * 2.513 - 1.57, b = a + 2.513; line(g, 60 + K(a) * 46, 60 + S(a) * 46, 60 + K(b) * 46, 60 + S(b) * 46, { c: PENCIL, s: i }); } },
  g => { text(g, '3x + 7 = 28', 64, 40, 28, { c: PENCIL }); text(g, 'x = ¿pato?', 64, 72, 28, { c: PENCIL }); line(g, 20, 88, 112, 86, { c: RED, a: 0.7 }); text(g, 'NO', 112, 104, 26, { c: RED, a: 0.75, rot: -0.2 }); },
  g => { for (let i = 0; i < 6; i++) curve(g, [60, 60, 60 + K(i) * 20, 60 + S(i) * 20, 60 + K(i + 1.2) * 36, 60 + S(i + 1.2) * 36, 60 + K(i + 2.6) * 44, 60 + S(i + 2.6) * 44], i, 1.4), stroke(g, PENCIL, 1.8); },
  g => { text(g, 'me aburro', 64, 30, 26, { c: PEN, a: 0.55, rot: -0.08 }); text(g, 'me aburrooo', 70, 60, 26, { c: PEN, a: 0.55, rot: -0.04 }); text(g, 'quedan 40 min', 66, 92, 26, { c: PEN, a: 0.55 }); },
];
export function doodad(g, i, x, y, a = 0.75) { g.globalAlpha = a; sprite(g, 'bg' + i % BG.length, x, y, 140, 120, q => BG[i % BG.length](q), 2); g.globalAlpha = 1; }
const NOTES = { libro: '¡salta!', hueco: '¡cuidado, se rompió la hoja!', bolas: '¡a golpes!', chinchetas: 'pincha', goma: 'pisa aquí', tinta: 'resbala y pega', pendulo: 'espera... ¡ya!', rampa: '¡vuela!', escalera: 'un, dos, tres' };

export class Scene {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d', { alpha: false }); this.cam = { x: 0, y: 0, z: 1 }; this.fx = new Fx(); this.t = 0; this.dprMax = 2; this.q = 1; this.em = new Map(); this.bounce = new Map(); this.menu = false; }
  resize() { const d = Math.min(devicePixelRatio || 1, this.dprMax) * this.q; this.d = d; this.w = innerWidth; this.h = innerHeight; const W = Math.round(this.w * d), H = Math.round(this.h * d); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } }
  // Encuadre deseado para cada prueba
  aim(T, kind, own, pad = {}) {
    const W = this.w, H = this.h, tall = W < H; let x = 0, y = 0, z = 1; const c = T.cs.get(own) || [...T.cs.values()].sort((a, b) => b.x - a.x)[0];
    if (kind === 'carrera') { z = tall ? W / 470 : Math.min(W / 860, H / 480); let f = c; if (this.menu) { const l = [...T.cs.values()].sort((a, b) => b.x - a.x); f = l[Math.min(1, l.length - 1)]; } if (c.done && !this.menu) f = c; x = f.x + (tall ? 90 : this.menu ? -this.w * 0.2 / Math.min(W / 980, H / 540) : 170) + clamp(f.vx, -100, 300) * 0.12; y = Math.max(-H / z * 0.42, Math.min(-105, f.y * 0.55 - 45)) + (tall ? -20 : 0); if (this.menu) { z = tall ? W / 520 : Math.min(W / 980, H / 540); y = tall ? 90 : -140; } }
    else if (kind === 'cuadernos') { z = Math.min(W / 690, H / 480); if (tall) z = W / 690; x = 0; y = Math.min(-H / z * 0.33, c.y - H / z * 0.12); }
    else if (kind === 'sumo') { z = Math.min(W / (T.wide + 200), H / 520, 1.8); x = 0; y = tall ? -30 : -70; if (tall && !c.out) { const f = z; z = Math.max(z, Math.min(W / 600, 1.1)); if (z > f) x = clamp(c.x, W / 2 / z - T.wide / 2 - 70, T.wide / 2 + 70 - W / 2 / z); } }
    else if (kind === 'cuerda') { z = Math.min(W / (tall ? 640 : 1000), H / 440); x = tall ? T.rope * 0.6 + (c.team ? 150 : -150) : T.rope * 0.3; y = tall ? -90 : -92; }
    else { const n = T.cs.size; z = Math.min(W / (n * 112 + 120), H / 420, 1.7); if (tall) z = Math.max(z, W / (n * 112 + 40)); y = pad.y ?? -90; }
    return { x, y: y + (pad.dy || 0) / z, z };
  }
  look(to, dt, cut) { const c = this.cam; if (cut || Math.abs(to.x - c.x) > 1500) Object.assign(c, to); else { const k = 1 - Math.exp(-6 * dt); c.x += (to.x - c.x) * k; c.y += (to.y - c.y) * (1 - Math.exp(-5 * dt)); c.z += (to.z - c.z) * (1 - Math.exp(-3 * dt)); } }
  begin(dt) { this.t += dt; setBoil(this.fx.calm ? 0 : Math.floor(this.t * 6.5) % 3); setRes(clamp(Math.ceil(this.cam.z * this.d * 2) / 2, 1, 3)); this.fx.step(dt); }
  // Pasa a coordenadas de mundo y pinta el papel
  world() {
    const g = this.g, { x, y, z } = this.cam, d = this.d, s = this.fx.shake, ox = s ? (Math.random() - 0.5) * s : 0, oy = s ? (Math.random() - 0.5) * s : 0;
    g.setTransform(d * z, 0, 0, d * z, d * (this.w / 2 - x * z + ox), d * (this.h / 2 - y * z + oy)); this.v = { x0: x - this.w / 2 / z - 20, x1: x + this.w / 2 / z + 20, y0: y - this.h / 2 / z - 20, y1: y + this.h / 2 / z + 20 }; const v = this.v;
    g.fillStyle = paper(); g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); return g;
  }
  scatter(par = 0.6, y0 = -420, rows = 2, seed = 1, stepX = 330) { // dibujitos lejanos con algo de paralaje
    const g = this.g, v = this.v, off = this.cam.x * (1 - par); const a = Math.floor((v.x0 - off - 200) / stepX), b = Math.ceil((v.x1 - off + 200) / stepX); for (let r = 0; r < rows; r++) for (let i = a; i <= b; i++) { const h = Math.abs((i * 7349 + r * 3571 + seed * 97) % 997); if (h % 5 === 0) continue; const x = i * stepX + off + h % 130 + r * 140, y = y0 + r * 175 + h % 70; if (y > v.y1 || y < v.y0 - 140) continue; doodad(g, h, x, y, 0.5); }
  }
  critters(T, alpha, own, names, env0 = {}) {
    const g = this.g, l = [...T.cs.values()].filter(c => !c.out).sort((a, b) => (a.id === own) - (b.id === own)); const tag = [];
    for (const c of l) { if (c.x < this.v.x0 - 90 || c.x > this.v.x1 + 90 || c.y < this.v.y0 - 120 || c.y > this.v.y1 + 120) continue; const q = poseOf(c, alpha), R = c.rig; const gr = T.ground(c.x, c.y, 260, c); if (gr) { g.beginPath(); const k = 1 - Math.min(0.8, (gr.y - c.y) / 300); g.ellipse(q.x, gr.y + 3, R.rad * 0.9 * k, 4.5 * k, 0, 0, 7); fill(g, '#26304f', 0.13); } drawCritter(g, q, { t: this.t, ground: (x, y, m) => T.ground(x, y, m, c), ...env0 }); if (c.brace) { for (const s of [-1, 1]) { line(g, q.x + s * (R.rad + 12), q.y + 8, q.x + s * (R.rad + 16), q.y + 26, { c: PENCIL, w: 3 }); } } tag.push([c, q.x, q.y - R.rad - 20]); }
    const taken = [], u = clamp(0.8 / this.cam.z, 1, 1.5); for (const [c, x, y] of tag.reverse()) { const n = names?.(c.id), nw = n ? n.length * 4.6 * u : 0, clash = taken.some(q => Math.abs(q[0] - x) < q[2] + nw && Math.abs(q[1] - y) < 20 * u); if (n && !clash) { taken.push([x, y, nw]); const me = c.id === own; text(g, n, x, y - (R0(c) ? 14 : 0), (me ? 19 : 16) * u, { c: me ? RED : INK, out: PAPER, ow: 5 }); if (me) { const b = y - 14 * u - (R0(c) ? 14 : 0) - Math.abs(S(this.t * 5)) * 5; poly(g, [x - 8, b - 11, x + 8, b - 11, x, b], { f: wax(RED), w: 1.8, amp: 0.4 }); } } const e = this.em.get(c.id); if (e && e.until > this.t) { const w = 74, by = y - 48; oval(g, x + 34, by, w / 1.6, 20, { f: '#ffffff', w: 2 }); text(g, e.text, x + 34, by, 20); } }
  }
  soil(x1, x2, seed = 0) { const g = this.g, v = this.v, a = Math.max(x1, v.x0), b = Math.min(x2, v.x1); if (a >= b) return; g.beginPath(); g.rect(a, 2, b - a, v.y1); fill(g, hatch('#b9a67f'), 0.55); g.beginPath(); const s = Math.floor(a / 40) * 40; for (let x = Math.max(s, x1); x <= b + 40; x += 40) { const px = Math.min(x, x2), py = 1 + jit(Math.round(px / 40), seed) * 1.6; x === Math.max(s, x1) ? g.moveTo(px, py) : g.lineTo(px, py); if (px === x2) break; } stroke(g, INK, 5); for (let x = Math.max(s, x1 + 20); x < Math.min(b, x2 - 14); x += 40) { const h = Math.abs(Math.round(x / 40) * 7919) % 11; if (h < 3) for (const k of [-5, 0, 5]) { g.beginPath(); g.moveTo(x + k, 0); g.quadraticCurveTo(x + k * 1.4, -7, x + k * 2 + jit(h, 3), -12 - h); stroke(g, COLORS[5], 2.4); } } }

  carrera(T, note = true) {
    const g = this.g, v = this.v, t = T.t; this.scatter(0.55, -520, 3, T.seed);
    g.beginPath(); const a = Math.floor(v.x0 / 60) - 1; const off = this.cam.x * 0.3; for (let i = a; i * 60 < v.x1 + 120; i++) { const x = i * 60, u = x - off, y = -46 - S(u * 0.006) * 34 - S(u * 0.017) * 16; i === a ? g.moveTo(x, y) : g.lineTo(x, y); } stroke(g, PENCIL, 2.4, 0.7); g.lineTo(v.x1 + 100, 0); g.lineTo(v.x0 - 100, 0); fill(g, hatch('#9ccf9a'), 0.3);
    let last = null; for (const s of T.segs) if (s.k !== 'rampa') { if (last !== null && s.x1 > v.x0 - 100 && last < v.x1 + 100) this.tear(last, s.x1); this.soil(s.x1, s.x2, 1); last = s.x2; }
    T.obs.forEach((o, i) => {
      if (o.x + o.w < v.x0 - 200 || o.x > v.x1 + 200) return; const h = o.h;
      if (note && NOTES[o.k] && !o.b?.off && (i < 1 || T.obs[i - 1].k !== o.k)) { const nx = o.x + o.w / 2 - 70, ny = -215 - (o.k === 'goma' ? 0 : 20); text(g, NOTES[o.k], nx, ny, 23, { c: RED, rot: -0.05, a: 0.85 }); curve(g, [nx + 20, ny + 16, nx + 50, ny + 44, nx + 62, Math.min(-h - 46, ny + 84)], i, 1); stroke(g, RED, 2.2, 0.8); const ay = Math.min(-h - 46, ny + 84); line(g, nx + 62, ay, nx + 52, ay - 9, { c: RED, a: 0.8 }); line(g, nx + 62, ay, nx + 70, ay - 11, { c: RED, a: 0.8 }); }
      if (o.k === 'libro') book(g, o.x, -h, o.w, h, i); else if (o.k === 'bolas') { if (!o.b.off) { const c = T.cs.size && [...T.cs.values()].some(c => c.wall === o.b && T.t - c.wallT < 0.06); balls(g, o.x + (c ? S(this.t * 60) * 1.5 : 0), -h); } }
      else if (o.k === 'chinchetas') for (let x = o.x + 10, n = 0; x < o.x + o.w; x += 24, n++) tack(g, x + 3, n);
      else if (o.k === 'goma') { const b = this.t - (this.bounce.get(i) ?? -9), k = b < 0.4 ? 1 - 0.55 * K(b * 24) * Math.exp(-b * 9) : 1; g.save(); g.translate(o.x + 42, 0); g.scale(1, k); sprite(g, 'goma', -42, -20, 84, 20, q => { rect(q, 0, 0, 84, 19, { f: wax(COLORS[7]), w: 2.6 }); poly(q, [54, 0, 84, 0, 84, 19, 48, 19], { f: wax(COLORS[1]), w: 2 }); for (const a of [16, 34]) { line(q, a, 15, a, 5, { c: PAPER, w: 3 }); line(q, a, 4, a - 5, 9, { c: PAPER, w: 3 }); line(q, a, 4, a + 5, 9, { c: PAPER, w: 3 }); } }); g.restore(); }
      else if (o.k === 'tinta') sprite(g, 'charco' + (o.w | 0), o.x - 8, -9, o.w + 16, 26, q => { const w = o.w + 14; curve(q, [0, 11, w * 0.1, 4, w * 0.35, 6, w * 0.6, 2, w * 0.88, 5, w, 11, w * 0.85, 20, w * 0.5, 17, w * 0.2, 22, 0, 11], 3, 1, true); fill(q, PEN); stroke(q, INK, 2.2); line(q, w * 0.2, 9, w * 0.42, 9, { c: '#a9c4f2', w: 3 }); });
      else if (o.k === 'pendulo') { const [px, py] = T.pendulum({ ...o }), ax = o.x + 30; line(g, ax, -250, px, py, { w: 3, c: INK, amp: 0.6 }); g.save(); g.translate(px, py); g.rotate(Math.atan2(ax - px, py + 250) * -1); sprite(g, 'sacapuntas', -26, -20, 52, 44, q => { poly(q, [4, 0, 48, 0, 52, 42, 0, 42], { f: wax(COLORS[6]), w: 2.8 }); poly(q, [12, 14, 40, 10, 40, 30, 12, 34], { f: '#dfe5ec', w: 2 }); oval(q, 26, 22, 3.6, 3.6, { f: INK, w: 1.4 }); }); g.restore(); line(g, ax - 46, -252, ax + 46, -252, { w: 7, c: '#8a5a34' }); }
      else if (o.k === 'rampa') sprite(g, 'rampa', o.x, -86, 192, 90, q => { poly(q, [0, 86, 190, 2, 190, 86], { f: hatch(COLORS[6]), w: 3, fa: 0.8 }); poly(q, [96, 72, 170, 40, 170, 72], { f: PAPER, w: 2 }); for (let i = 1; i < 12; i++) line(q, i * 15, 86 - i * 6.6, i * 15 + 3, 86 - i * 6.6 + 8, { w: 1.4 }); });
      if (o.k === 'escalera') return;
    });
    T.obs.forEach((o, i) => { if (o.b && o.k === 'libro' && o.x + o.w > v.x0 && o.x < v.x1) return; });
    // meta
    if (T.len < v.x1 + 60) { line(g, T.len, 0, T.len, -210, { w: 6, c: '#8a5a34' }); line(g, T.len + 150, 0, T.len + 150, -210, { w: 6, c: '#8a5a34' }); sprite(g, 'meta', T.len - 6, -224, 162, 50, q => { rect(q, 0, 0, 162, 48, { f: PAPER, w: 3 }); for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { q.fillStyle = INK; q.fillRect(3 + i * 13, 2 + j * 11.4, 13, 11.4); } text(q, 'META', 81, 26, 38, { c: RED, font: DISP, out: PAPER, ow: 9 }); }); }
  }
  tear(a, b) { const g = this.g, v = this.v, p = [a, -3], q = [b, -3], n = 7, h = v.y1 + 40; for (let i = 1; i <= n; i++) { p.push(a + (i % 2 ? 9 : -5) + jit(i, 1), i * h / n); q.push(b - (i % 2 ? 9 : -5) + jit(i, 2), i * h / n); } const all = p.slice(); for (let i = q.length - 2; i >= 0; i -= 2) all.push(q[i], q[i + 1]); g.beginPath(); for (let i = 0; i < all.length; i += 2) i ? g.lineTo(all[i], all[i + 1]) : g.moveTo(all[i], all[i + 1]); g.closePath(); fill(g, '#3a4568'); fill(g, hatch('#26304f'), 0.8); stroke(g, '#ffffff', 9); stroke(g, INK, 1.6); }

  sumo(T) {
    const g = this.g, v = this.v, h = T.wide / 2, w = T.wide; this.scatter(0.8, -430, 2, T.seed);
    // mesa al fondo
    g.beginPath(); g.rect(v.x0, 232, v.x1 - v.x0, v.y1 - 230); fill(g, wax('#c98f4e'), 0.75); line(g, v.x0, 232, v.x1, 232, { w: 4 }); for (let i = 0; i < 5; i++) line(g, v.x0, 262 + i * 34, v.x1, 266 + i * 34, { c: '#8a5a34', w: 1.6, a: 0.6 });
    sprite(g, 'apoyo', -60, 86, 120, 150, q => { poly(q, [34, 0, 86, 0, 116, 148, 4, 148], { f: wax(COLORS[4]), w: 3 }); text(q, 'HB', 60, 84, 38, { font: DISP }); });
    g.save(); g.rotate(Math.atan(T.tilt)); g.beginPath(); const H = 88; g.roundRect(-h, 0, w, H, [10, 10, 26, 26]); fill(g, PAPER); g.save(); g.clip(); g.fillStyle = wax('#ea7f8f'); g.fillRect(-h, 0, w, H); g.beginPath(); g.moveTo(w * 0.16 + 26, 0); g.lineTo(h + 10, 0); g.lineTo(h + 10, H); g.lineTo(w * 0.16 - 26, H); fill(g, wax('#4f7fcf')); g.beginPath(); g.moveTo(-w * 0.32, 0); g.lineTo(w * 0.1, 0); g.lineTo(w * 0.1 - 22, H); g.lineTo(-w * 0.32 - 22, H); fill(g, PAPER, 0.9); g.restore(); text(g, 'BORRATODO', -w * 0.12, H / 2 + 2, Math.min(50, w * 0.075), { c: RED, font: DISP }); g.beginPath(); g.roundRect(-h, 0, w, H, [10, 10, 26, 26]); stroke(g, INK, 4.5);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) oval(g, s * (h - 3 - i * 5), 14 + i * 20 + jit(i, s) * 3, 5, 4, { f: PAPER, w: 1.6, s: i }); g.restore();
    if (T.t > 6 && !T.over && !T.frozen && Math.random() < 0.35) for (const s of [-1, 1]) this.fx.add('miga', s * h, s * h * T.tilt + Math.random() * 60, s * 40, -20, 0.8, s < 0 ? '#ea7f8f' : '#4f7fcf', 5);
  }
  cuadernos(T) {
    const g = this.g, v = this.v, H = T.half; g.save(); this.t2 = 0; for (let i = Math.floor(v.y0 / 230) - 1; i * 230 < v.y1; i++) { const h = Math.abs(i * 7919 + T.seed) % 997; doodad(g, h, -260 + h % 380, i * 230, 0.45); } g.restore();
    for (const s of [-1, 1]) { g.beginPath(); s < 0 ? g.rect(v.x0, v.y0, -H - v.x0, v.y1 - v.y0) : g.rect(H, v.y0, v.x1 - H, v.y1 - v.y0); fill(g, '#efe7d2'); fill(g, hatch('#d8402f'), 0.13); }
    for (const s of [-1, 1]) { line(g, s * H, v.y0, s * H, v.y1, { c: RED, w: 3.4 }); for (let y = Math.floor(v.y0 / 90) * 90; y < v.y1; y += 90) { if (s < 0) { oval(g, -H - 34, y, 11, 11, { f: '#d9cfb6', w: 2.4 }); } if (Math.abs(y) % 270 === 0 && y < 0) text(g, `${Math.round(-y / 30)} cm`, s * (H + 38) , y + 40, 20, { c: PEN, a: 0.8 }); } }
    this.soil(-H, H, 2); for (const s of T.plats) if (!s.off && s.y1 > v.y0 - 40 && s.y1 < v.y1 + 40) notebook(g, s, this.t);
    if (v.y0 < -T.top + 60) { text(g, '¡FIN DE LA PÁGINA!', 0, -T.top - 130, 46, { c: RED, font: DISP, rot: -0.04 }); for (let i = 0; i < 6; i++) star(g, -170 + i * 68, -T.top - 190 + S(this.t * 3 + i) * 7, 11, COLORS[4]); }
  }
  ink(T) { // tinta que sube, por delante de las criaturas
    const g = this.g, v = this.v, y = T.ink; if (y > v.y1 + 20) return; const wave = (o, a) => { g.beginPath(); g.moveTo(v.x0, v.y1 + 10); for (let x = v.x0; x <= v.x1 + 16; x += 16) g.lineTo(x, y + o + S(x * 0.03 + this.t * 2.6 + o) * a + S(x * 0.011 - this.t * 1.7) * a); g.lineTo(v.x1, v.y1 + 10); g.closePath(); };
    wave(-9, 7); fill(g, '#7fa0e2', 0.8); wave(0, 6); fill(g, PEN, 0.95); wave(0, 6); stroke(g, INK, 3); for (let i = 0; i < 9; i++) { const x = v.x0 + ((i * 173 + this.t * 26) % (v.x1 - v.x0)), by = y + 30 + (i * 61 % 90); g.beginPath(); g.arc(x, by, 3 + i % 4 * 2, 0, 7); stroke(g, '#a9c4f2', 2); }
  }
  cuerda(T) {
    const g = this.g, v = this.v; this.scatter(0.8, -470, 2, T.seed); this.soil(v.x0, -64, 4); this.soil(64, v.x1, 5); this.tear(-64, 64);
    g.save(); g.beginPath(); g.rect(-58, 60, 116, 400); g.clip(); g.beginPath(); g.moveTo(-64, 500); for (let x = -64; x <= 66; x += 13) g.lineTo(x, 74 + S(x * 0.08 + this.t * 3) * 4); g.lineTo(64, 500); fill(g, PEN); stroke(g, '#a9c4f2', 3); g.restore();
    for (const s of [-1, 1]) { const x = s * T.limit; line(g, x, 0, x, -120, { w: 4, c: '#8a5a34' }); poly(g, [x, -120, x - s * 34, -108 + S(this.t * 5) * 3, x, -94], { f: wax(COLORS[s < 0 ? 2 : 1]), w: 2.2 }); }
  }
  rope(T, alpha) {
    const g = this.g, side = [[], []]; for (const c of T.cs.values()) side[c.team].push([c.x - (c.team ? 1 : -1) * c.rig.rad * 0.6, c.y + 2, c]); const pts = []; side[0].sort((a, b) => a[0] - b[0]); side[1].sort((a, b) => a[0] - b[0]); const mid = T.rope, sag = 8 + 6 * S(this.t * 4); for (const p of side[0]) pts.push(p[0], p[1]); pts.push(mid - 30, -34 + sag * 0.3, mid, -30 + sag * 0.5, mid + 30, -34 + sag * 0.3); for (const p of side[1]) pts.push(p[0], p[1]);
    if (T.over > 0.2) return; curve(g, pts, 2, 0.8); stroke(g, INK, 9); curve(g, pts, 2, 0.8); stroke(g, '#d9a55b', 5.6); g.save(); g.setLineDash([3, 9]); curve(g, pts, 2, 0.8); stroke(g, '#8a5a34', 5); g.restore(); const y = -30 + sag * 0.5; poly(g, [mid - 8, y - 9, mid + 8, y - 9, mid + 13, y + 26, mid, y + 14, mid - 13, y + 26], { f: wax(RED), w: 2.4 });
  }
  beat(T, own) { // aro que se cierra: pulsar cuando toca el dibujado
    const c = T.cs.get(own); if (!c || T.over || T.frozen) return; const g = this.g, n = T.toNext(T.t), x = c.x, y = c.y - c.rig.rad - 92, R = 24, k = clamp(n / 0.75, 0, 1), near = n < 0.09 || n > 0.75; const [, d] = T.beat(T.t), hot = Math.abs(d) < 0.09;
    oval(g, x, y, R + 3, R + 3, { f: hot ? '#ffe27a' : '#ffffff', w: 4.5, c: INK, amp: 0.6 }); text(g, '¡YA!', x, y + 1, 20, { c: hot ? RED : PENCIL, font: DISP }); g.beginPath(); g.arc(x, y, R + 3 + k * 44, 0, 7); stroke(g, RED, 4.5, 1 - k * 0.6);
    if (c.air2 < 0.98) { rect(g, x - 24, y + 36, 48, 7, { f: PAPER, w: 1.8, amp: 0.3 }); g.fillStyle = c.air2 < 0.25 ? RED : COLORS[5]; g.fillRect(x - 23, y + 37, 46 * c.air2, 5); }
  }
  draw(T, kind, alpha, own, names, note) {
    const g = this.world(); if (this[kind] && kind !== 'desfile') this[kind](T, note); else { this.scatter(0.8, -430, 2, 3); this.soil(-4000, 4000, 3); }
    if (T.drops.length) { const c = T.cs.get(own); T.drops.forEach((d, i) => { if (d[0] > this.v.x0 && d[0] < this.v.x1 && d[1] > this.v.y0 && d[1] < this.v.y1 && !(c && c.got.has(i))) drop(g, d[0], d[1], this.t, i); }); }
    this.critters(T, alpha, own, names); if (kind === 'cuerda') { this.rope(T, alpha); this.beat(T, own); } if (kind === 'cuadernos') this.ink(T); this.fx.draw(g);
  }
  // Hoja del menú encima del mundo, con su espiral: el cuaderno abierto por la mitad
  leaf(edge, tall) {
    const g = this.screen(), W = this.w, H = this.h; g.save(); g.shadowColor = '#26304f55'; g.shadowBlur = 22; g.fillStyle = PAPER; if (tall) g.fillRect(0, edge, W, H - edge); else g.fillRect(-30, -30, edge + 30, H + 60); g.restore(); g.fillStyle = paper(); if (tall) g.fillRect(0, edge, W, H - edge); else g.fillRect(0, 0, edge, H);
    const n = Math.ceil((tall ? W : H) / 44); if (!tall) line(g, 34, -4, 34, H + 4, { c: RED, w: 2.4, a: 0.6 });
    for (let i = 0; i < n; i++) { const o = 22 + i * 44, [x, y] = tall ? [o, edge] : [edge, o]; for (const s of [-1, 1]) oval(g, tall ? x : x + s * 15, tall ? y + s * 13 : y, 5, 5, { f: '#5b6478', w: 1.6, s: i }); g.beginPath(); tall ? g.ellipse(x, y, 4.5, 16, 0, 0, 7) : g.ellipse(x, y, 18, 4.5, 0, 0, 7); stroke(g, INK, 5); g.beginPath(); tall ? g.ellipse(x, y, 4.5, 16, 0, 0, 7) : g.ellipse(x, y, 18, 4.5, 0, 0, 7); stroke(g, '#c3cad4', 2.4); }
  }
  screen() { this.g.setTransform(this.d, 0, 0, this.d, 0, 0); return this.g; }
}
const R0 = c => c.rig.hat || c.rig.d.p.some(p => p[0] === 15);
