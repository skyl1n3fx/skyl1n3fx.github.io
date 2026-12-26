// El garabato como dato puro: trazos, piezas, límites, tinta y la forma física que resulta. Sin DOM.
// Formato: { s: [[color, herramienta, x, y, x, y...]...], p: [[pieza, x, y]...] } en una hoja de 400 × 300.
export const W = 400, H = 300, N = 14, SCALE = 0.3;
export const LIM = { strokes: 26, pts: 420, perStroke: 90, parts: 16 };
export const COLORS = ['#26304f', '#2f5fc4', '#d8402f', '#ef8a1d', '#f4c11c', '#4a9a3f', '#2ba3b5', '#e8659b', '#8a5a34', '#7d848f'];
export const COLOR_NAMES = ['tinta', 'azul', 'rojo', 'naranja', 'amarillo', 'verde', 'turquesa', 'rosa', 'marrón', 'gris'];
export const TOOLS = [
  { k: 'boli', n: 'Bolígrafo', w: 5, cost: 1.1, dens: 0.6, soft: 0.1 },
  { k: 'rotu', n: 'Rotulador', w: 10, cost: 1.7, dens: 1, soft: 0.3 },
  { k: 'cera', n: 'Cera', w: 18, cost: 2.4, dens: 1.5, soft: 1 },
];
// clear: lo que la pata levanta el cuerpo; v velocidad; j salto; g agarre
export const PARTS = [
  { k: 'ojo', cat: 'cara', n: 'Ojo', cost: 2, max: 5 }, { k: 'enfado', cat: 'cara', n: 'Ojo enfadado', cost: 2, max: 5 }, { k: 'sueno', cat: 'cara', n: 'Ojo dormilón', cost: 2, max: 5 },
  { k: 'sonrisa', cat: 'cara', n: 'Sonrisa', cost: 2, max: 2 }, { k: 'dientes', cat: 'cara', n: 'Dientes', cost: 2, max: 2 },
  { k: 'bota', cat: 'patas', n: 'Bota', cost: 7, max: 6, clear: 13, v: 26, j: 5, g: 1.35 }, { k: 'zanca', cat: 'patas', n: 'Zanca', cost: 8, max: 6, clear: 28, v: 36, j: 28, g: 0.9 },
  { k: 'muelle', cat: 'patas', n: 'Muelle', cost: 9, max: 6, clear: 21, v: 12, j: 74, g: 0.9 }, { k: 'rueda', cat: 'patas', n: 'Rueda', cost: 9, max: 6, clear: 14, v: 56, j: -14, g: 0.7 },
  { k: 'lapiz', cat: 'armas', n: 'Lápiz', cost: 13, max: 2, reach: 40, pow: 1 }, { k: 'regla', cat: 'armas', n: 'Regla', cost: 14, max: 2, reach: 50, pow: 0.85 },
  { k: 'tijeras', cat: 'armas', n: 'Tijeras', cost: 14, max: 2, reach: 32, pow: 1.25 }, { k: 'guante', cat: 'armas', n: 'Guante', cost: 16, max: 2, reach: 44, pow: 1.15 },
  { k: 'alas', cat: 'extras', n: 'Alas', cost: 15, max: 2 }, { k: 'gorro', cat: 'extras', n: 'Gorro de papel', cost: 5, max: 1 }, { k: 'cuernos', cat: 'extras', n: 'Cuernos', cost: 8, max: 1 },
];
export const PI = Object.fromEntries(PARTS.map((p, i) => [p.k, i]));
export const INK0 = 80;

const num = v => typeof v === 'number' && Number.isFinite(v);
export const lenOf = s => { let l = 0; for (let i = 4; i < s.length; i += 2) l += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]); return l; };
export const strokeCost = s => TOOLS[s[1]].cost * (1 + lenOf(s) / 100);
export const costOf = d => d.s.reduce((a, s) => a + strokeCost(s), 0) + d.p.reduce((a, p) => a + PARTS[p[0]].cost, 0);

// Deja pasar solo lo que está dentro de los límites; lo demás se recorta. Devuelve null si no hay cuerpo que valga.
export function cleanDoodle(d, ink = 1e9) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.s) || !Array.isArray(d.p)) return null;
  const out = { s: [], p: [] }; let pts = 0, left = ink + 0.5;
  for (const s of d.s.slice(0, LIM.strokes)) {
    if (!Array.isArray(s) || s.length < 4 || !Number.isInteger(s[0]) || !COLORS[s[0]] || !Number.isInteger(s[1]) || !TOOLS[s[1]]) continue;
    const q = [s[0], s[1]], n = Math.min(LIM.perStroke, (s.length - 2) >> 1, LIM.pts - pts); let ok = n > 0;
    for (let i = 0; i < n && ok; i++) { const x = s[2 + i * 2], y = s[3 + i * 2]; if (!num(x) || !num(y)) ok = false; else q.push(Math.round(Math.max(0, Math.min(W, x))), Math.round(Math.max(0, Math.min(H, y)))); }
    if (!ok) continue; const c = strokeCost(q); if (c > left) continue;
    left -= c; pts += n; out.s.push(q);
  }
  if (!hasBody(out)) return null;
  const used = {};
  for (const p of d.p.slice(0, LIM.parts)) {
    if (!Array.isArray(p) || !Number.isInteger(p[0]) || !PARTS[p[0]] || !num(p[1]) || !num(p[2])) continue;
    const k = PARTS[p[0]]; used[k.k] = (used[k.k] || 0) + 1; if (used[k.k] > k.max || k.cost > left) continue;
    if (k.cat === 'patas' && (used.patas = (used.patas || 0) + 1) > 6) continue;
    left -= k.cost; out.p.push([p[0], Math.round(Math.max(0, Math.min(W, p[1]))), Math.round(Math.max(0, Math.min(H, p[2])))]);
  }
  return out;
}
export function hasBody(d) {
  let l = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const s of d.s) { l += lenOf(s); for (let i = 2; i < s.length; i += 2) { x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]); y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]); } }
  return l > 70 && Math.max(x1 - x0, y1 - y0) > 30;
}
export const closed = s => { const n = s.length, l = lenOf(s); return n > 9 && l > 60 && Math.hypot(s[2] - s[n - 2], s[3] - s[n - 1]) < Math.max(26, l * 0.12); };

// Convierte el dibujo en cuerpo: contorno de N partículas, masa, patas, armas y cifras de juego.
export function rigOf(d) {
  const pts = []; let len = 0, soft = 0, dens = 0;
  for (const s of d.s) {
    const t = TOOLS[s[1]], l = lenOf(s); len += l; soft += l * t.soft; dens += l * t.dens * t.w;
    for (let i = 2; i < s.length; i += 2) { const x = s[i], y = s[i + 1], a = i + 2 < s.length ? s[i + 2] : x, b = i + 2 < s.length ? s[i + 3] : y, k = Math.max(1, Math.ceil(Math.hypot(a - x, b - y) / 5)); for (let j = 0; j < k; j++) pts.push(x + (a - x) * j / k, y + (b - y) * j / k, t.w / 2); }
  }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pts.length; i += 3) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
  let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; const R = new Float64Array(N), qx = new Float64Array(N), qy = new Float64Array(N);
  for (let it = 0; it < 3; it++) {
    R.fill(0);
    for (let i = 0; i < pts.length; i += 3) { const dx = pts[i] - cx, dy = pts[i + 1] - cy, r = Math.hypot(dx, dy) + pts[i + 2], a = Math.atan2(dy, dx) / (2 * Math.PI) * N, k = ((Math.round(a) % N) + N) % N; if (r > R[k]) R[k] = r; }
    for (let i = 0; i < N; i++) if (!R[i]) { let a = 1, b = 1; while (a < N && !R[(i - a + N) % N]) a++; while (b < N && !R[(i + b) % N]) b++; const p = R[(i - a + N) % N], q = R[(i + b) % N]; qx[i] = (p * b + q * a) / (a + b) || 30; }
    for (let i = 0; i < N; i++) if (!R[i]) R[i] = qx[i];
    let mx = 0, my = 0; for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, r = Math.max(26, R[i]); qx[i] = Math.cos(a) * r; qy[i] = Math.sin(a) * r; mx += qx[i] / N; my += qy[i] / N; }
    if (it < 2) { cx += mx; cy += my; } else { cx += mx; cy += my; for (let i = 0; i < N; i++) { qx[i] -= mx; qy[i] -= my; } }
  }
  let area = 0, bottom = 0, top = 0, rad = 0, g2 = 0;
  for (let i = 0; i < N; i++) { qx[i] *= SCALE; qy[i] *= SCALE; }
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; area += (qx[i] * qy[j] - qx[j] * qy[i]) / 2; bottom = Math.max(bottom, qy[i]); top = Math.min(top, qy[i]); const r = Math.hypot(qx[i], qy[i]); rad = Math.max(rad, r); g2 += r * r / N; }
  // Cada punto del dibujo queda colgado de dos partículas vecinas y del centro
  const skin = (x, y) => {
    const lx = (x - cx) * SCALE, ly = (y - cy) * SCALE; let best = null, bs = -1e9;
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, det = qx[i] * qy[j] - qx[j] * qy[i] || 1e-6, a = (lx * qy[j] - ly * qx[j]) / det, b = (qx[i] * ly - qy[i] * lx) / det, m = Math.min(a, b); if (m > bs) { bs = m; best = [i, a, b]; } }
    return best;
  };
  const parts = d.p.map(([k, x, y]) => ({ k, def: PARTS[k], sk: skin(x, y), x: (x - cx) * SCALE, y: (y - cy) * SCALE }));
  const legs = parts.filter(p => p.def.cat === 'patas').map(p => ({ ...p, L: Math.max(p.def.clear, bottom - p.y + p.def.clear) })), arms = parts.filter(p => p.def.cat === 'armas');
  const mass = Math.max(0.6, Math.min(2.3, 0.38 + area / 6000 + dens / 26000)), fall = i => (i < 2 ? 1 : 0.34);
  const sum = f => legs.map(f).sort((a, b) => b - a).reduce((a, v, i) => a + v * fall(i), 0);
  const wings = parts.filter(p => p.def.k === 'alas').length, horns = parts.some(p => p.def.k === 'cuernos') ? 0.2 : 0;
  const speed = (legs.length ? 122 + sum(l => l.def.v) : 118) / mass ** 0.16, jump = Math.max(510, (548 + sum(l => l.def.j) * 0.9 + wings * 14) / mass ** 0.1);
  const pow = (arms.length ? arms.reduce((a, w, i) => a + w.def.pow * (i ? 0.35 : 1), 0) : 0.72) + horns, reach = arms.length ? Math.max(...arms.map(a => a.x + a.def.reach)) : rad + 10;
  return { d, cx, cy, qx, qy, area, bottom, top, rad, g2, skin, parts, legs, arms, mass, wings, hat: parts.some(p => p.def.k === 'gorro'), speed, jump, pow, reach: Math.max(rad + 6, reach), grip: legs.length ? legs.reduce((a, l) => a + l.def.g, 0) / legs.length : 0.6, soft: len ? soft / len : 0.5, clear: legs.length ? Math.max(...legs.map(l => l.def.clear)) : 0, strokes: d.s.map(s => ({ c: s[0], t: s[1], closed: closed(s), sk: Array.from({ length: (s.length - 2) >> 1 }, (_, i) => skin(s[2 + i * 2], s[3 + i * 2])) })) };
}
// Cifras de 0 a 1 para las notas del editor
export const marks = r => ({ peso: (r.mass - 0.6) / 1.7, velocidad: (r.speed - 105) / 140, salto: (r.jump - 510) / 190, golpe: (r.pow - 0.7) / 1.15 });

export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- Garabatos de muestra y de los bots ----
const TAU = Math.PI * 2, clampPt = (x, y) => [Math.round(Math.max(4, Math.min(W - 4, x))), Math.round(Math.max(4, Math.min(H - 4, y)))];
const loop = (c, t, f, n = 22) => { const s = [c, t]; for (let i = 0; i <= n; i++) s.push(...clampPt(...f(i / n * TAU))); return s; };
const line = (c, t, ...xy) => { const s = [c, t]; for (let i = 0; i < xy.length; i += 2) s.push(...clampPt(xy[i], xy[i + 1])); return s; };
const part = (k, x, y) => [PI[k], ...clampPt(x, y)];
const SHAPES = {
  patata(r, X, Y) { const a = 74 + r() * 30, b = 52 + r() * 24, p = r() * 6, k = 5 + r() * 9; return { a, b, f: t => [X + Math.cos(t) * a + Math.cos(3 * t + p) * k, Y + Math.sin(t) * b + Math.sin(2 * t + p) * k] }; },
  nube(r, X, Y) { const a = 78 + r() * 22, b = 46 + r() * 16, m = 7; return { a, b, n: 42, f: t => { const q = 1 + 0.16 * Math.abs(Math.sin(t * m / 2)); return [X + Math.cos(t) * a * q, Y + Math.sin(t) * b * q]; } }; },
  estrella(r, X, Y) { const a = 82 + r() * 16, p = r() * 0.5; return { a: a * 0.75, b: a * 0.6, n: 10, f: t => { const q = Math.round(t / TAU * 10) % 2 ? 0.55 : 1; return [X + Math.sin(t + p) * a * q, Y - Math.cos(t + p) * a * q * 0.95]; } }; },
  tostada(r, X, Y) { const a = 60 + r() * 30, b = 52 + r() * 24; return { a, b, n: 24, f: t => { const c = Math.cos(t), s = Math.sin(t), q = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.82; return [X + c * a * q + (s < -0.6 ? c * 14 : 0), Y + s * b * q]; } }; },
  pizza(r, X, Y) { const a = 88, b = 72; return { a: a * 0.62, b: b * 0.8, n: 3, f: t => { const i = Math.round(t / TAU * 3) % 3; return [[X - a, Y + b * 0.75], [X + a, Y + b * 0.6], [X - 6, Y - b]][i]; } }; },
  fantasma(r, X, Y) { const a = 58 + r() * 16, b = 74 + r() * 14; return { a, b, n: 32, f: t => { const s = Math.sin(t), c = Math.cos(t); return s > 0 ? [X + c * a, Y + b * 0.62 + Math.abs(Math.sin(t * 4)) * 16] : [X + c * a, Y + b * 0.5 + s * b * 1.35]; } }; },
  gusano(r, X, Y) { const a = 118 + r() * 30, b = 34 + r() * 12; return { a, b, n: 34, f: t => [X + Math.cos(t) * a, Y + Math.sin(t) * b * (1 + 0.14 * Math.cos(6 * t)) - Math.max(0, Math.cos(t)) ** 2 * 26] }; },
  cactus(r, X, Y) { const a = 44 + r() * 12, b = 92 + r() * 14; return { a, b, n: 26, f: t => [X + Math.cos(t) * a, Y + Math.sin(t) * b * (Math.sin(t) > 0 ? 0.92 : 1)], arms: true }; },
  pez(r, X, Y) { const a = 84 + r() * 14, b = 46 + r() * 14; return { a, b, n: 26, f: t => { const c = Math.cos(t), s = Math.sin(t); return c < -0.8 ? [X - a * 1.25, Y + (s >= 0 ? 1 : -1) * b * 0.8] : [X + c * a, Y + s * b * (0.45 + 0.55 * Math.min(1, c + 1))]; } }; },
};
const KEYS = Object.keys(SHAPES);
// Un garabato inventado: cuerpo, adorno, cara, patas y a veces arma, siempre dentro de la tinta
export function inventDoodle(seed, ink = INK0) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)], X = 190, Y = 140, key = pick(KEYS), S = SHAPES[key](r, X, Y), c = 1 + Math.floor(r() * 9), tool = r() < 0.6 ? 2 : 1; let c2 = Math.floor(r() * 10); if (c2 === c) c2 = 0;
  const d = { s: [loop(c, tool, S.f, S.n)], p: [] }, { a, b } = S;
  if (S.arms) { d.s.push(line(c, tool, X - a, Y + 10, X - a - 34, Y + 8, X - a - 36, Y - 30), line(c, tool, X + a, Y - 8, X + a + 30, Y - 10, X + a + 32, Y - 44)); for (let i = 0; i < 4; i++) d.s.push(line(0, 0, X - 24 + i * 15, Y - 30 + (i % 2) * 44, X - 20 + i * 15, Y - 16 + (i % 2) * 44)); }
  const deco = Math.floor(r() * 5);
  if (deco === 0) for (let i = 0; i < 3; i++) d.s.push(line(c2, 1, X - a * 0.55 + i * 26, Y + b * 0.1, X - a * 0.5 + i * 24, Y + b * 0.55));
  if (deco === 1) for (let i = 0; i < 4; i++) { const x = X - a * 0.5 + r() * a * 0.8, y = Y + r() * b * 0.6; d.s.push(line(c2, 1, x, y, x + 5, y + 4, x + 1, y + 7)); }
  if (deco === 2) d.s.push(line(c2, 0, X - 26, Y - b * 0.95, X - 34, Y - b - 28, X - 14, Y - b * 1.02, X - 6, Y - b - 36, X + 6, Y - b * 1.02, X + 22, Y - b - 26, X + 24, Y - b * 0.95));
  if (deco === 3) d.s.push([c2, 0, ...Array.from({ length: 17 }, (_, i) => clampPt(X - a * 0.1 + Math.cos(i / 16 * TAU) * a * 0.4, Y + b * 0.42 + Math.sin(i / 16 * TAU) * b * 0.32)).flat()]);
  if (deco === 4) d.s.push(line(c2, 1, X - a * 0.9, Y + 6, X - a - 30, Y - 14, X - a - 22, Y - 40, X - a - 44, Y - 52));
  const ex = X + a * (key === 'gusano' || key === 'pez' ? 0.55 : 0.22), ey = Y - b * (key === 'gusano' ? 0.62 : 0.3), eye = pick(['ojo', 'ojo', 'enfado', 'sueno']), eyes = r() < 0.18 ? 1 : r() < 0.14 ? 3 : 2;
  for (let i = 0; i < eyes; i++) d.p.push(part(eyes === 1 ? 'ojo' : eye, ex + (i - (eyes - 1) / 2) * 34, ey + (i % 2) * 3));
  d.p.push(part(r() < 0.6 ? 'sonrisa' : 'dientes', ex + 4, ey + b * 0.5));
  const leg = pick(['bota', 'bota', 'zanca', 'zanca', 'muelle', 'rueda']), n = leg === 'rueda' ? 2 : pick([2, 2, 3, 4]);
  for (let i = 0; i < n; i++) d.p.push(part(leg, X + (i / (n - 1) * 2 - 1) * a * 0.55, Y + b * 0.62));
  if (r() < 0.72) d.p.push(part(pick(['lapiz', 'regla', 'tijeras', 'guante']), X + a * 0.8, Y + b * 0.12));
  const e = r(); if (e < 0.2) d.p.push(part('alas', X - a * 0.25, Y - b * 0.15)); else if (e < 0.4) d.p.push(part('gorro', X, Y - b * 0.95)); else if (e < 0.52) d.p.push(part('cuernos', X + 4, Y - b * 0.88));
  return cleanDoodle(d, ink) || cleanDoodle({ s: d.s.slice(0, 1), p: [] });
}
const smp = (n, s, p) => ({ n, d: cleanDoodle({ s, p }) }), shape = (k, c, t, seed, X = 190, Y = 140) => { const S = SHAPES[k](rng(seed), X, Y); return loop(c, t, S.f, S.n); };
export const SAMPLES = [
  smp('Patata', [shape('patata', 3, 2, 4), line(8, 1, 140, 160, 145, 164), line(8, 1, 165, 178, 170, 181), line(8, 1, 215, 172, 220, 169), line(0, 0, 180, 82, 176, 60, 188, 76, 194, 54, 200, 78)], [part('ojo', 195, 118), part('ojo', 230, 120), part('sonrisa', 214, 146), part('zanca', 150, 175), part('zanca', 225, 175)]),
  smp('Cactus', [shape('cactus', 5, 2, 9), line(5, 2, 142, 150, 106, 146, 104, 108), line(5, 2, 238, 132, 268, 130, 270, 94), line(7, 1, 184, 44, 194, 30, 204, 44)], [part('enfado', 184, 108), part('enfado', 216, 108), part('dientes', 200, 140), part('bota', 168, 205), part('bota', 214, 205)]),
  smp('Fantasma', [shape('fantasma', 6, 1, 3), line(7, 1, 168, 134, 174, 136), line(7, 1, 226, 134, 232, 136)], [part('sueno', 182, 108), part('sueno', 218, 108), part('sonrisa', 200, 138), part('alas', 160, 130), part('muelle', 172, 186), part('muelle', 214, 186)]),
  smp('Tostada', [shape('tostada', 8, 2, 7), line(4, 1, 156, 150, 176, 162, 196, 150, 214, 162, 228, 152)], [part('ojo', 184, 112), part('ojo', 220, 112), part('rueda', 150, 186), part('rueda', 230, 186), part('guante', 248, 140)]),
  smp('Gusano', [shape('gusano', 7, 1, 12), line(2, 1, 120, 122, 122, 158), line(2, 1, 156, 116, 158, 164), line(2, 1, 192, 114, 194, 164)], [part('ojo', 268, 96), part('sonrisa', 284, 120), part('bota', 104, 160), part('bota', 160, 164), part('bota', 216, 164), part('gorro', 268, 74)]),
  smp('Estrella', [shape('estrella', 4, 2, 2)], [part('enfado', 178, 124), part('enfado', 212, 124), part('dientes', 196, 152), part('zanca', 158, 178), part('zanca', 226, 178), part('lapiz', 246, 126)]),
  smp('Pez', [shape('pez', 1, 1, 5), line(3, 1, 170, 118, 160, 140, 170, 162), line(3, 1, 200, 112, 190, 140, 200, 168)], [part('ojo', 236, 124), part('dientes', 256, 146), part('rueda', 158, 160), part('rueda', 232, 160), part('tijeras', 262, 138)]),
  smp('Pizza', [shape('pizza', 3, 2, 1), line(2, 2, 160, 152, 164, 156), line(2, 2, 214, 170, 219, 167), line(5, 1, 180, 176, 188, 172)], [part('ojo', 172, 124), part('ojo', 204, 124), part('sonrisa', 190, 148), part('cuernos', 184, 78), part('bota', 140, 186), part('bota', 236, 182)]),
];
