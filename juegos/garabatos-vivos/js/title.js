// El rótulo: letras hechas a mano con el mismo trazo que las criaturas. La segunda palabra ya cobró vida: tiene ojos y patas.
import { INK, PAPER, RED, wax, curve, stroke, fill, line, oval, poly, jit } from './ink.js';
import { part } from './draw.js';
import { COLORS, PI } from './doodle.js';
const arc = (cx, cy, rx, ry, a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; }).flat();
// Letras en una caja de 100 de alto; y hacia abajo
const L = {
  G: [78, [arc(42, 50, 36, 44, -48, -330, 16).concat([76, 54, 48, 54])]], A: [78, [[4, 96, 38, 4], [38, 4, 74, 96], [18, 64, 60, 64]]], R: [70, [[8, 96, 8, 6], [8, 6, 36, 5, 58, 14, 58, 32, 44, 48, 8, 50], [30, 50, 64, 96]]],
  B: [68, [[8, 96, 8, 6], [8, 6, 36, 5, 54, 14, 52, 32, 38, 45, 8, 47], [8, 47, 42, 48, 62, 60, 60, 80, 42, 95, 8, 96]]], T: [72, [[4, 7, 68, 5], [36, 7, 36, 96]]], O: [86, [arc(43, 50, 38, 45, -90, 270, 20)]],
  S: [64, [[56, 20, 42, 5, 20, 6, 8, 22, 14, 40, 34, 50, 54, 62, 56, 82, 38, 96, 18, 95, 5, 80]]], V: [76, [[5, 5, 38, 95], [38, 95, 71, 5]]], I: [26, [[13, 5, 13, 96]]],
};
const PAL = [2, 3, 4, 5, 6, 1, 7, 2, 3];
function letter(g, ch, x, y, h, col, w, seed) { const s = h / 100, ps = L[ch][1].map(p => p.map((v, i) => (i % 2 ? y : x) + v * s)); for (const [c, k] of [[INK, w + h * 0.1], [PAPER, w + h * 0.02], [wax(COLORS[col]), w]]) for (let i = 0; i < ps.length; i++) { curve(g, ps[i], seed + i, h * 0.012, ps[i].length < 5 ? false : false); stroke(g, c, k); } }
export const wordW = (t, h, sp = 0.17) => [...t].reduce((a, c) => a + L[c][0] * h / 100 + h * sp, -h * sp);
export function word(g, t, x, y, h, time, alive) {
  let px = x; [...t].forEach((ch, i) => {
    const w = L[ch][0] * h / 100, ph = time * 5.2 + i * 1.25, hop = alive ? -Math.abs(Math.sin(ph)) * h * 0.075 : jit(i, 40) * h * 0.012, rot = alive ? Math.sin(ph) * 0.045 : ((i * 37 % 7) - 3) * 0.014; g.save(); g.translate(px + w / 2, y + h / 2 + hop); g.rotate(rot); g.translate(-w / 2, -h / 2);
    if (alive) for (const s of [0, 1]) { const u = ph + s * Math.PI, fx = w * (0.24 + s * 0.5) + Math.cos(u) * h * 0.09, up = Math.max(0, Math.sin(u)) * h * 0.07, by = h * 1.3 - hop - up, hx = w * (0.26 + s * 0.46); line(g, hx, h * 0.96, fx, by, { w: h * 0.052, amp: h * 0.006, s }); poly(g, [fx - h * 0.05, by - h * 0.06, fx + h * 0.02, by - h * 0.06, fx + h * 0.12, by - h * 0.02, fx + h * 0.12, by + h * 0.03, fx - h * 0.05, by + h * 0.03], { f: wax(i % 2 ? RED : COLORS[1]), w: h * 0.02, amp: h * 0.004 }); }
    letter(g, ch, 0, 0, h, PAL[(i + (alive ? 4 : 0)) % PAL.length], h * 0.17, i * 9 + (alive ? 50 : 0));
    if (alive) { const m = { t: time + i * 0.7, lx: Math.sin(time * 0.8), ly: Math.cos(time * 0.6) * 0.5, face: 1 }, s = h / 62, e = ch === 'O' ? [[0.33, 0.42], [0.67, 0.42]] : ch === 'I' ? [[0.5, 0.2]] : ch === 'V' ? [[0.22, 0.2], [0.78, 0.2]] : [[0.36, 0.13], [0.72, 0.14]]; for (const [a, b] of e) part(g, PI[i === 4 ? 'enfado' : 'ojo'], a * w, b * h, 0, 1, m, s * 0.95, i + a * 9); if (ch === 'O') part(g, PI.sonrisa, w / 2, h * 0.68, 0, 1, m, s); }
    g.restore(); px += w + h * 0.17;
  });
}
// Devuelve el alto que ocupa
export function title(g, x, y, w, time, center) {
  const a = 'GARABATOS', b = 'VIVOS', h1 = w / (wordW(a, 100) / 100), h2 = Math.min(h1 * 1.28, w * 0.62 / (wordW(b, 100) / 100)); word(g, a, x, y, h1, time, false); word(g, b, center ? x + (w - wordW(b, h2)) / 2 : x + w * 0.04, y + h1 * 1.24, h2, time, true); return h1 * 1.24 + h2 * 1.35;
}
