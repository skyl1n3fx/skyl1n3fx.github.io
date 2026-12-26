// El fondo del cartel: cielo aerografiado, rayos, planeta, tres telones que corren a distinta velocidad y el viaducto.
import { SKIES, canvas, grain, alpha, mixc, rect, poly, disc, line, star, INK, CREAM, GOLD, DARK } from './ink.js';
import { rng } from './train.js';
const TW = 2048;
const back = (S, w = 960, h = 540) => {
  const c = canvas(w, h), g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, S.top); l.addColorStop(0.5, S.mid); l.addColorStop(0.86, S.low); l.addColorStop(1, S.low); g.fillStyle = l; g.fillRect(0, 0, w, h); grain(g, w, h, 0.5); return c;
};
const world = S => { // planeta plano con media sombra y anillos
  const R = 330, c = canvas(1160, 860), g = c.getContext('2d'); g.translate(580, 430); const ring = (a, b) => { for (const [k, w, col] of [[1, 34, S.ring], [1.17, 13, S.planet], [1.29, 8, S.ring]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, 420 * k, 96 * k, -0.32, a, b); g.stroke(); } };
  ring(Math.PI, Math.PI * 2); disc(g, S.planet, 0, 0, R); g.save(); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip(); for (const [y, h, a] of [[-190, 40, 0.35], [-80, 66, 0.28], [60, 30, 0.4], [150, 84, 0.3]]) { g.globalAlpha = a; g.fillStyle = S.shade; g.beginPath(); g.ellipse(0, y, 420, h, -0.32, 0, 7); g.fill(); } g.globalAlpha = 1; g.fillStyle = S.shade; g.beginPath(); g.arc(0, 0, R + 4, 0, 7); g.arc(-120, -90, R + 40, 0, 7, true); g.fill('evenodd'); const l = g.createRadialGradient(-140, -150, 40, -40, -40, R * 1.2); l.addColorStop(0, 'rgba(255,255,255,.45)'); l.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(-R, -R, R * 2, R * 2); g.restore(); ring(0, Math.PI); grain(g, 1160, 860, 0.7); return c;
};
// Telones que se repiten cada TW píxeles
const peaks = (g, r, c, d) => { let x = -200; const l = []; while (x < TW + 200) { const w = 190 + r() * 260, h = 150 + r() * 210; l.push([x, w, h]); x += w * 0.62; } for (const [x, w, h] of l) for (const o of [0, TW, -TW]) { poly(g, c, x + o, 420, x + o + w * 0.5, 420 - h, x + o + w, 420); poly(g, d, x + o + w * 0.5, 420 - h, x + o + w, 420, x + o + w * 0.44, 420, x + o + w * 0.56, 420 - h * 0.5); } };
const city = (g, r, c, d, lamp) => { let x = 0; while (x < TW - 60) { const w = 46 + r() * 74, h = 90 + r() * 210, k = Math.floor(r() * 4); rect(g, c, x, 420 - h, w, h); rect(g, d, x + w * 0.62, 420 - h, w * 0.38, h); if (k === 0) { poly(g, c, x, 420 - h, x + w / 2, 420 - h - 60, x + w, 420 - h); line(g, c, 4, x + w / 2, 420 - h - 50, x + w / 2, 420 - h - 96); } else if (k === 1) { rect(g, c, x + w * 0.16, 402 - h, w * 0.68, 20); rect(g, c, x + w * 0.32, 382 - h, w * 0.36, 24); } else if (k === 2) disc(g, c, x + w / 2, 420 - h, w / 2); for (let i = 0; i < 9; i++) if (r() < 0.6) rect(g, lamp, x + 9 + (i % 3) * (w - 22) / 3, 436 - h + Math.floor(i / 3) * 26 + 4, 6, 13); x += w + 6 + r() * 30; } };
const clouds = (g, r, c, d, e) => { for (let i = 0; i < 26; i++) { const x = i * TW / 26, R = 74 + r() * 66, y = 430 - r() * 36; for (const o of [0, TW, -TW]) { disc(g, d, x + o, y, R); disc(g, c, x + o, y, R * 0.86); disc(g, d, x + o, y, R * 0.66); disc(g, c, x + o, y, R * 0.55); disc(g, e, x + o, y, R * 0.3); } } };
const strip = f => { const c = canvas(TW, 420), g = c.getContext('2d'); f(g); grain(g, TW, 420, 0.5); return c; };

export class Sky {
  constructor() { this.memo = new Map(); this.stars = []; const r = rng(77); for (let i = 0; i < 90; i++) this.stars.push([r(), r() * 0.72, 2.2 + r() ** 3 * 13, r() * 6, 0.02 + r() * 0.05]); this.lines = []; for (let i = 0; i < 16; i++) this.lines.push([r(), r(), 0.6 + r() * 0.9, 80 + r() * 260]); }
  get(i) { let o = this.memo.get(i); if (o) return o; const S = SKIES[i], r = rng(100 + i); o = { S, back: back(S), world: world(S), a: strip(g => peaks(g, r, S.hills[0], mixc(S.hills[0], S.hills[1], 0.5))), b: strip(g => (S.city ? city(g, r, S.hills[1], mixc(S.hills[1], S.hills[2], 0.5), alpha(S.low, 0.9)) : peaks(g, r, S.hills[1], mixc(S.hills[1], S.hills[2], 0.5)))), c: strip(g => clouds(g, r, S.hills[2], mixc(S.hills[2], S.hills[1], 0.55), mixc(S.hills[2], S.hills[1], 0.25))) }; const s = canvas(64, 64), g = s.getContext('2d'); star(g, S.star, 32, 32, 31, 4, 0.2); disc(g, S.star, 32, 32, 7); o.star = s; const q = canvas(520, 660); this.arches(q.getContext('2d'), S); o.arch = q; this.memo.set(i, o); return o; }
  arches(g, S) { const c = S.rail, d = mixc(S.rail, S.hills[1], 0.4); rect(g, c, 0, 0, 520, 40); rect(g, d, 0, 40, 520, 9); g.fillStyle = c; g.beginPath(); g.rect(0, 49, 520, 611); g.moveTo(484, 660); g.lineTo(484, 330); g.arc(260, 330, 224, 0, Math.PI, true); g.lineTo(36, 660); g.fill('evenodd'); g.strokeStyle = d; g.lineWidth = 10; g.beginPath(); g.moveTo(476, 660); g.lineTo(476, 330); g.arc(260, 330, 216, 0, Math.PI, true); g.lineTo(44, 660); g.stroke(); star(g, d, 0, 150, 34); star(g, d, 520, 150, 34); grain(g, 520, 660, 0.4); }
  // cx, cy: paralaje de cámara; d: distancia recorrida; focus: de dónde nacen los rayos
  draw(g, W, H, i, d, cx, cy, t, focus = [0.7, 0.42], size = 1, only) {
    const o = this.get(i), S = o.S, u = Math.max(H / 760, W / 1700); g.drawImage(o.back, 0, 0, W, H); const fx = W * focus[0] - cx * 0.012 * u, fy = H * focus[1] - cy * 0.03 * u, R = Math.hypot(W, H) * 1.1;
    g.fillStyle = alpha(S.ray, 0.16); g.beginPath(); for (let k = 0; k < 13; k++) { const a = t * 0.012 + k * Math.PI * 2 / 13; g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * R, fy + Math.sin(a) * R); g.lineTo(fx + Math.cos(a + 0.22) * R, fy + Math.sin(a + 0.22) * R); } g.fill();
    for (const [x, y, s, p, v] of this.stars) { const q = (((x - d * v * 0.0006) % 1) + 1) % 1, z = s * u * (1 + 0.25 * Math.sin(t * 2.2 + p)) * 1.5; g.drawImage(o.star, q * (W + 40) - 20 - z / 2, y * H - cy * 0.02 * u - z / 2, z, z); }
    const ps = 1160 * 0.62 * u * size; g.drawImage(o.world, fx - ps / 2, fy - ps * 0.371, ps, ps * 0.7414);
    if (only) return; const lay = (c, v, base, k) => { const w = TW * u * k, h = 420 * u * k; let x = -(((d * v + cx * v * 0.4) * u) % w); if (x > 0) x -= w; for (; x < W; x += w) g.drawImage(c, x, H * base - h - cy * v * 0.3 * u, w + 1, h); };
    lay(o.a, 0.05, 0.9, 0.85); lay(o.b, 0.14, 0.97, 0.9); lay(o.c, 0.4, 1.03, 0.95);
  }
  streaks(g, W, H, t, k, col) { g.fillStyle = col; for (const [x, y, v, l] of this.lines) { const w = l * k * W / 1000, q = W - ((t * v * 1500 * k + x * 3000) % (W + 1400)); g.fillRect(q, y * H, w, 2); } }
}

// Estación que cruza la pantalla por detrás del tren. x: centro en píxeles, u: escala
export function station(g, S, x, y, u, name, t, last) {
  g.save(); g.translate(x, y); g.scale(u, u); const w = last ? 2600 : 1900, c = S.hills[2], d = mixc(c, S.low, 0.22);
  rect(g, d, -w / 2, -26, w, 300); rect(g, CREAM, -w / 2 - 20, -32, w + 40, 10, 5); for (let i = -4; i <= 4; i++) { const q = i * w / 9; rect(g, c, q - 9, -330, 18, 300); poly(g, c, q - 9, -260, q - 80, -330, q + 80, -330, q + 9, -260); }
  rect(g, c, -w / 2 - 60, -352, w + 120, 26, 8); poly(g, '#d8402c', -w / 2 - 60, -352, w / 2 + 60, -352, w / 2 - 40, -412, -w / 2 + 40, -412); for (let i = 0; i < w / 90; i++) poly(g, 'rgba(255,244,214,.2)', -w / 2 + i * 90, -352, -w / 2 + 40 + i * 90, -352, -w / 2 + 70 + i * 86, -412, -w / 2 + 40 + i * 86, -412);
  if (last) { rect(g, c, -90, -760, 180, 360); poly(g, c, -110, -760, 0, -900, 110, -760); disc(g, CREAM, 0, -640, 62); line(g, INK, 8, 0, -640, 0, -684); line(g, INK, 6, 0, -640, 32, -622); star(g, GOLD, 0, -930, 44); }
  for (let i = 0; i < w / 74; i++) { const q = -w / 2 + 40 + i * 74, hop = Math.abs(Math.sin(t * 7 + i * 1.7)) * 16, h = 58 + (i * 37 % 26); g.fillStyle = i % 3 ? c : mixc(c, S.mid, 0.4); g.beginPath(); g.roundRect(q - 16, -30 - h - hop, 32, h + hop, 14); g.fill(); disc(g, i % 4 ? '#e8b48e' : '#a5683f', q, -38 - h - hop, 13); if (i % 2) { line(g, i % 3 ? CREAM : GOLD, 7, q + 10, -h - 6 - hop, q + 26, -h - 44 - hop * 1.6); } if (i % 3 === 0) rect(g, INK, q - 17, -52 - h - hop, 34, 8, 4); }
  g.font = '64px "Emblema One"'; const tw = Math.max(520, g.measureText(name).width + 110); rect(g, INK, -tw / 2 - 8, -318, tw + 16, 124, 14); rect(g, CREAM, -tw / 2, -310, tw, 108, 10); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 0, -254); star(g, '#d8402c', -tw / 2 + 32, -256, 17); star(g, '#d8402c', tw / 2 - 32, -256, 17); g.restore();
}
