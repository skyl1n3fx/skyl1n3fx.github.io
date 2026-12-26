// Pasajeros y bandidos, dibujados con recortes planos de dos tonos.
import { CAST } from './data.js';
import { INK, CREAM, VERM, GOLD, TEAL, DEEP, SAGE, SAND, WINE, DARK, rect, poly, disc, line, curve, shape, star, alpha } from './ink.js';
import { itemKey } from './wagons.js';
const SKIN = ['#e9b48c', '#a9683f', '#f0c6a0', '#e2a67c', '#7c4a2c', '#cf9063'], HAIR = ['#3a2218', '#1d1713', '#7a3d1d', '#13233a', '#201612', '#5a2a1a'];
const HAT = {
  gorra(g, a, b) { shape(g, a, 'M-13 -4Q-14 -17 1 -17Q14 -17 13 -4z'); rect(g, b, -13, -7, 26, 4); shape(g, INK, 'M4 -4H20Q18 1 6 0z'); star(g, GOLD, 5, -11, 4.5); },
  casco(g, a, b) { shape(g, a, 'M-13 6Q-16 -16 1 -16Q15 -16 13 -4H2L-4 8z'); rect(g, INK, -13, -9, 27, 4); disc(g, INK, 7, -8, 7); disc(g, '#bfe3d5', 7, -8, 4.6); },
  fedora(g, a, b) { shape(g, INK, 'M-19 -3Q0 4 20 -5Q8 -9 -8 -8z'); shape(g, a, 'M-11 -6Q-10 -20 -3 -18Q1 -15 5 -18Q12 -19 12 -6z'); rect(g, CREAM, -11, -9, 23, 3.5); },
  cloche(g, a, b) { shape(g, a, 'M-15 3Q-15 -17 0 -17Q14 -17 14 -3Q18 0 16 3Q0 -4 -15 3z'); rect(g, VERM, -14, -5, 28, 4); star(g, VERM, -8, -7, 6.5, 6, 0.5); },
  chistera(g, a, b) { rect(g, INK, -18, -6, 37, 5, 2); shape(g, INK, 'M-11 -5L-13 -27H13L11 -5z'); rect(g, a, -11.5, -12, 23, 5); },
  toque(g, a, b) { shape(g, CREAM, 'M-11 -3V-13Q-20 -20 -12 -26Q-6 -32 0 -28Q8 -33 13 -26Q20 -20 11 -13V-3z'); rect(g, a, -11, -7, 22, 4); },
};
const wave = (g, c, w, x, y, len, t, up) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); for (let i = 1; i <= 5; i++) g.lineTo(x - len * i / 5, y + Math.sin(t * 13 - i * 1.25) * i * 1.5 + up * i / 5); g.stroke(); };

// p: corredor ya interpolado; c: personaje; t: segundos
export function drawRunner(g, p, c, t, items, o = {}) {
  const A = CAST[c], sk = SKIN[c], sp = Math.abs(p.vx), air = p.gw < 0, run = Math.min(1, sp / 380); g.save(); g.translate(p.x, p.y); if (p.inv > 0 && p.stun <= 0 && !p.para && Math.sin(t * 34) > 0.3) g.globalAlpha = 0.55; const f = p.fc < 0 ? -1 : 1;
  if (p.para) { g.save(); g.rotate(Math.sin(t * 3) * 0.08); line(g, INK, 3, 0, -40, 0, -112); shape(g, A.a, 'M-48 -96Q-46 -140 0 -142Q46 -140 48 -96Q36 -106 24 -96Q12 -106 0 -96Q-12 -106 -24 -96Q-36 -106 -48 -96z'); shape(g, CREAM, 'M-24 -96Q-20 -138 0 -142Q20 -138 24 -96Q12 -106 0 -96Q-12 -106 -24 -96z'); disc(g, INK, 0, -144, 3); g.restore(); }
  g.scale(f, 1); const sq = o.squash || 0; g.scale(1 + sq * 0.35, 1 - sq * 0.35);
  const slide = p.sl > 0, crouch = p.cr && !slide, stun = p.stun > 0; if (crouch && !stun) g.scale(1.08, 0.76); const hang = p.hk === 1;
  if (stun) { g.translate(0, -20); g.rotate(air ? -t * 13 * f * Math.sign(p.vx * f || 1) * f : -1.35); g.translate(0, 20); } else if (slide) { g.translate(-4, -4); g.rotate(-1.02); } else if (p.wet) { g.translate(0, -26); g.rotate(0.35 + run * 0.95); g.translate(0, 26); } else if (hang) { g.translate(0, -44); g.rotate(o.swing * f); g.translate(0, 44); } else g.rotate(run * 0.17 + (air ? Math.max(-0.2, Math.min(0.25, p.vy * 0.0002)) : 0));
  const ph = p.x * 0.052 * f, by = crouch ? 15 : air || !run ? Math.sin(t * 5) * 0.6 : Math.abs(Math.sin(ph)) * -4 * run, hip = -25 + by, leg = (q, col) => { let x = 0, y = 0, kx, ky; if (air && !p.wet) { x = q > 0 ? 12 : -10; y = p.vy < 0 ? (q > 0 ? -13 : -3) : (q > 0 ? -5 : -2); } else if (p.wet) { x = Math.sin(t * 12 + q * 1.6) * 8 - 3; y = 0; } else if (run > 0.08) { x = Math.sin(ph + (q > 0 ? 0 : Math.PI)) * 18 * run; y = -Math.max(0, Math.cos(ph + (q > 0 ? 0 : Math.PI))) * 13 * run; } else x = q * 6; kx = x * 0.5 + 5 + (y < -4 ? 4 : 0); ky = (hip + y) / 2; g.strokeStyle = col; g.lineWidth = 7.5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(q * 2, hip); g.lineTo(kx, ky); g.lineTo(x, y - 4); g.stroke(); rect(g, INK, x - 5, y - 7, 14, 7, 3); };
  wave(g, c === 0 ? GOLD : c === 3 ? VERM : c === 4 ? GOLD : CREAM, 6, -5, -45 + by, 20 + sp * 0.055, t + c, -4 - Math.max(-14, Math.min(20, p.vy * 0.02)));
  // Botín a la espalda
  const n = Math.min(6, p.n); for (let i = 0; i < n; i++) { const it = items[itemKey(p.val / p.n >= 30 && i === 0 ? 3 : i % 2, 0)]; g.save(); g.translate(-17 - (i % 2) * 3 - run * 2, -24 + by - i * 9.5 + Math.sin(ph * 2 + i) * run); g.rotate(-0.15 + i * 0.07 * (i % 2 ? 1 : -1)); g.drawImage(it, -13, -13, 26, 26); g.restore(); }
  leg(-1, '#0d1b30'); const back = p.pt > 0 ? [18, -44] : hang ? [4, -74] : [-Math.sin(ph) * 13 * run - 4, -28]; line(g, A.b, 6.5, -3, -42 + by, (back[0] - 3) * 0.5 - 4, (back[1] - 42) / 2 + by, back[0], back[1] + by); disc(g, sk, back[0], back[1] + by, 4);
  leg(1, INK);
  const lag = Math.min(13, sp * 0.028) + (air ? Math.max(-3, p.vy * 0.008) : 0); shape(g, A.a, `M-7 ${-47 + by}Q-13 ${-34 + by} ${-14 - lag} ${-17 + by - lag * 0.4}Q0 ${-13 + by} 12 ${-18 + by}Q12 ${-34 + by} 8 ${-47 + by}z`); shape(g, A.b, `M-7 ${-47 + by}Q-13 ${-34 + by} ${-14 - lag} ${-17 + by - lag * 0.4}Q${-8} ${-15 + by} -3 ${-15 + by}Q-4 ${-34 + by} -1 ${-47 + by}z`); rect(g, INK, -10, -30 + by, 21, 4, 1); rect(g, GOLD, 4, -31 + by, 6, 6, 1);
  // Cabeza
  g.save(); g.translate(2 + run * 2, -57 + by); g.rotate(crouch ? 0.15 : 0); disc(g, HAIR[c], -3, 0, 11.5); disc(g, sk, 1, 1, 10.5); disc(g, sk, 11, 3, 3.4, 2.7); if (stun) { line(g, INK, 2, 3, -2, 7, 2); line(g, INK, 2, 7, -2, 3, 2); } else { const bl = Math.sin(t * 1.7 + c * 2) > 0.985; rect(g, INK, 5, bl ? 0 : -3, 3, bl ? 1.5 : 6, 1.5); } if (c === 2 || c === 4) shape(g, HAIR[c], 'M4 7Q10 4 14 8Q9 10 4 9z'); g.translate(0, -3); HAT[A.hat](g, A.a, A.b); g.restore();
  // Brazo de delante, con el lanzador del gancho
  let hx = 13, hy = -32; if (p.pt > 0) { hx = 27; hy = -43; } else if (hang) { hx = 5; hy = -78; } else if (p.hk === 2) { const a = p.hd / 64 * Math.PI * 2; hx = Math.cos(a) * f * 22; hy = -42 + Math.sin(a) * 22; } else if (run > 0.1) { hx = Math.sin(ph) * 15 * run + 5; hy = -31 - Math.max(0, Math.sin(ph)) * 6; } line(g, A.a, 7, 3, -42 + by, (hx + 3) / 2 + 2, (hy - 42) / 2 + 3 + by, hx, hy + by); disc(g, sk, hx, hy + by, 4.5); if (hang || p.hk === 2) rect(g, INK, hx - 4, hy - 6 + by, 9, 8, 2); if (p.pt > 0) disc(g, sk, 27, -36, 5);
  g.restore();
}

export function drawBad(g, b, t, items) {
  const big = b.k === 1, fly = b.k === 2, H = big ? 60 : 34, w = big ? 48 : 30, stun = b.st === 4, wind = b.st === 2; g.save(); g.translate(b.x, b.y); if (b.st === 0) { shape(g, INK, 'M-36 -92Q0 -140 36 -92Q18 -100 0 -92Q-18 -100 -36 -92z'); line(g, INK, 2, -30, -92, 0, -H - 10); line(g, INK, 2, 30, -92, 0, -H - 10); } const f = b.f < 0 ? -1 : 1; g.scale(f, 1);
  if (stun) { g.translate(0, -H / 2); g.rotate(-t * 11); g.translate(0, H / 2); } else if (wind) g.translate(Math.sin(t * 70) * 2 - 6, 0); else if (b.st === 3) g.rotate(0.3); else if (b.st === 1) g.rotate(Math.sin(t * 16 + b.id) * 0.1);
  const a = big ? '#c9832f' : fly ? '#8fbaa4' : '#c4cfc4', d = big ? '#8c5216' : fly ? '#4f7f6e' : '#7f918b';
  // llave de cuerda
  g.save(); g.translate(-w / 2 - 6, -H * 0.55 - 8); const k = Math.cos(t * (wind ? 24 : 7)); line(g, INK, 4, 0, 0, 10, 0); g.strokeStyle = INK; g.lineWidth = 4.5; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(-4, s * 7 * k, 5, Math.abs(6 * k) + 1, 0, 0, 7); g.stroke(); } g.restore();
  if (!fly) for (const s of [-1, 1]) { const q = b.st === 1 ? Math.sin(t * 16 + b.id + (s > 0 ? 0 : 3.1)) : 0; line(g, INK, 6, s * w * 0.22, -12, s * w * 0.22 + q * 6, -4 - Math.max(0, q) * 5); rect(g, INK, s * w * 0.22 + q * 6 - 6, -6 - Math.max(0, q) * 5, 15, 6, 3); }
  rect(g, d, -w / 2, -H - 8, w, H - 2, 7); rect(g, a, -w / 2 + w * 0.26, -H - 8, w * 0.74, H - 2, 7); for (const y of [-H + 2, -18]) rect(g, INK, -w / 2, y, w, 2.5); if (big) { star(g, CREAM, 6, -H * 0.52, 12); }
  const y = -H - 8; if (fly) { line(g, INK, 4, 0, y - 6, 0, y - 28); const s = Math.cos(t * 40) * 34; line(g, INK, 5, -s, y - 28, s, y - 28); } // cabeza
  rect(g, d, -w * 0.36, y - 16, w * 0.72, 19, 5); rect(g, a, -w * 0.12, y - 16, w * 0.48, 19, 5); rect(g, VERM, -w * 0.4, y - 5, w * 0.8, 9, 2); poly(g, VERM, -w * 0.38, y - 4, -w * 0.38 - 14, y + 2 + Math.sin(t * 9) * 3, -w * 0.38 - 10, y + 9); disc(g, INK, w * 0.2, y - 10, 5.5); disc(g, wind ? '#ffffff' : '#ffd45f', w * 0.22, y - 10, wind ? 4.6 : 3.2); if (!fly) { poly(g, d, -w * 0.3, y - 15, w * 0.3, y - 15, 5, y - 31, -5, y - 31); rect(g, INK, -5, y - 37, 10, 8, 2); }
  if (b.n > 0) { rect(g, SAND, -w / 2 - 18, -H - 4, 24, 28, 10); rect(g, INK, -w / 2 - 14, -H - 8, 14, 5, 2); }
  if (wind) { g.scale(f, 1); rect(g, VERM, -4, y - 74, 8, 22, 4); disc(g, VERM, 0, y - 46, 5); }
  if (stun) for (let i = 0; i < 3; i++) star(g, GOLD, Math.cos(t * 6 + i * 2.1) * 22, y - 24 + Math.sin(t * 6 + i * 2.1) * 6, 6);
  g.restore();
}
