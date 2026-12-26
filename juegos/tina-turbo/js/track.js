// El recorrido: curva cerrada con ancho variable y tres atajos. Sin DOM ni three.js.
import { swell, bigHeight } from './waves.js';

// x, z, altura del agua, medio ancho, bravura
const MAIN = [
  [-118, -22, 14, 8, .3], [-119, -52, 14, 9.5, .3], [-118, -80, 14, 9.5, .35], [-106, -110, 14, 9, .35], [-80, -118, 14, 9, .4],
  [-57, -99, 14, 9, .4], [-55, -72, 14, 9, .4], [-41, -52, 14, 9, .35], [-20, -50, 14, 8.5, .3],
  [16, -50, 7, 8.5, .35], [50, -50, 0, 8.5, .45], [74, -50, 0, 9, .45], [100, -52, 0, 9, .4],
  [124, -64, 0, 10, .55], [140, -88, 0, 11, .6], [166, -103, 0, 11.5, .6], [193, -92, 0, 11, .6], [200, -65, 0, 10.5, .55], [186, -40, 0, 10, .5], [168, -18, 0, 9.5, .5],
  [164, 14, 0, 9, .55], [160, 44, 0, 10, .8], [136, 64, 0, 10.5, .95], [104, 58, 0, 10.5, 1], [76, 44, 0, 10, 1], [48, 52, 0, 10.5, 1], [34, 78, 0, 11, .95],
  [10, 100, 0, 10.5, .9], [-22, 98, 0.6, 9.5, .7], [-48, 78, 2.6, 8.5, .45], [-76, 70, 5, 8, .35], [-103, 72, 7.4, 8, .3], [-121, 54, 9.8, 7.8, .28], [-122, 28, 12.2, 7.6, .25], [-118, 2, 13.8, 7.6, .25],
];
// Atajos: puntos x, z; el primero y el último caen sobre la pista. Estrechos y con curva.
const CUTS = [
  // van a contracorriente: ahorran metros, no regalan la carrera
  { name: 'bajo el lavabo', hw: 4.4, y: 14, r: .25, pts: [[-119, -64], [-110, -80], [-97, -86], [-85, -77], [-72, -74], [-54, -62]] },
  { name: 'entre las ollas', hw: 4.5, y: 0, r: .4, pts: [[139, -86], [147, -73], [158, -67], [169, -75], [180, -71], [184, -57], [184, -38]] },
  { name: 'el tronco hueco', hw: 4.5, y: 0, r: .5, pts: [[128, 65], [112, 74], [94, 78], [72, 74], [54, 72], [36, 76]] },
];
const STAIR = { x0: -18, x1: 50, n: 10, y: 14 }; // la escalera: diez peldaños
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

export function stairY(x) {
  const u = clamp((x - STAIR.x0) / (STAIR.x1 - STAIR.x0), 0, 1) * STAIR.n, i = Math.floor(u);
  return STAIR.y * (1 - (i + smooth((u - i - 0.55) / 0.45)) / STAIR.n);
}

function sample(ctrl, closed) { // puntos cada metro, aprox.
  const n = ctrl.length, raw = [], at = i => closed ? ctrl[(i + n) % n] : ctrl[clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 40; k++) raw.push(at(0).map((_, c) => cr(at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c], k / 40)));
  raw.push(closed ? raw[0] : ctrl[n - 1]);
  const acc = [0]; for (let i = 1; i < raw.length; i++) acc.push(acc[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const len = acc.at(-1), m = Math.round(len), out = []; let j = 0;
  for (let i = 0; i < (closed ? m : m + 1); i++) {
    const d = i * len / m; while (j < raw.length - 2 && acc[j + 1] < d) j++;
    const u = (d - acc[j]) / (acc[j + 1] - acc[j] || 1); out.push(raw[j].map((v, c) => v + (raw[j + 1][c] - v) * u));
  }
  return { pts: out, len, step: len / m };
}

function tangents(p, closed) {
  const n = p.length;
  return p.map((_, i) => { const a = p[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
}

export const LAPS = 3;
export class Track {
  constructor() {
    const m = sample(MAIN, true); this.len = m.len; this.step = m.step; this.n = m.pts.length;
    this.p = m.pts.map(([x, z, y, w, r]) => ({ x, z, y, w, r, s: 0 })); const tg = tangents(m.pts, true);
    this.p.forEach((q, i) => {
      q.s = i * this.step; [q.tx, q.tz] = tg[i];
      if (q.x > STAIR.x0 - 6 && q.x < STAIR.x1 + 6 && q.z < -20) q.y = stairY(q.x); else if (q.z < -14 && q.x < 0) q.y = 14; else if (q.x > 50) q.y = 0;
    });
    for (let i = 0; i < this.n; i++) { const a = this.p[(i - 3 + this.n) % this.n], b = this.p[(i + 3) % this.n]; this.p[i].k = (a.tx * b.tz - a.tz * b.tx) / (6 * this.step); } // curvatura: + a la derecha
    for (const q of this.p) { let dy = 0; const i = Math.round(q.s / this.step); for (let k = -2; k <= 2; k++) dy = Math.max(dy, Math.abs(this.p[(i + k + this.n) % this.n].y - this.p[(i + k + 1 + this.n) % this.n].y)); q.rapid = clamp(dy * 1.6, 0, 1); q.flow = 4.5 + 5 * q.rapid + (q.y > 0.3 && q.z > -14 ? 2.5 : 0); }
    this.cuts = CUTS.map(c => {
      const e = sample(c.pts.map(p => [...p]), false), t = tangents(e.pts, false), s0 = this.nearest(...c.pts[0]), s1 = this.nearest(...c.pts.at(-1));
      return { name: c.name, len: e.len, step: e.len / (e.pts.length - 1), s0, s1, p: e.pts.map(([x, z], i) => ({ x, z, y: c.y, w: c.hw, r: c.r, tx: t[i][0], tz: t[i][1], rapid: 0, flow: -3.5, s: s0 + (s1 - s0) * i / (e.pts.length - 1) })) };
    });
    this.start = this.nearest(-119, -62);
    this.props();
    this.lines();
  }
  nearest(x, z) { let b = 1e9, s = 0; for (const q of this.p) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < b) { b = d; s = q.s; } } return s; }
  wrap(s) { s %= this.len; return s < 0 ? s + this.len : s; }
  delta(a, b) { let d = this.wrap(b - a); return d > this.len / 2 ? d - this.len : d; }
  at(s, d = 0) { // punto del recorrido, con desplazamiento lateral
    const u = this.wrap(s) / this.step, i = Math.floor(u) % this.n, f = u - Math.floor(u), a = this.p[i], b = this.p[(i + 1) % this.n], l = (p, q) => p + (q - p) * f;
    const tx = l(a.tx, b.tx), tz = l(a.tz, b.tz), n = Math.hypot(tx, tz) || 1;
    return { x: l(a.x, b.x) - tz / n * d, z: l(a.z, b.z) + tx / n * d, y: l(a.y, b.y), w: l(a.w, b.w), k: l(a.k, b.k), tx: tx / n, tz: tz / n, s: this.wrap(s) };
  }
  props() {
    const near = (x, z) => this.nearest(x, z), P = (s, d) => { const q = this.at(s, d); return { x: q.x, z: q.z, y: q.y, s: this.wrap(s), d }; };
    // Bombas de baño: filas de objetos
    this.boxes = [[near(-78, -118), [-5, -1.7, 1.7, 5]], [near(76, -50), [-5.4, -1.8, 1.8, 5.4]], [near(200, -65), [-6, -2, 2, 6]], [near(104, 58), [-6, -2, 2, 6]], [near(-60, 73), [-4.2, 0, 4.2]]].flatMap(([s, ds]) => ds.map(d => P(s, d)));
    // Chorros que aceleran
    this.pads = [[near(-54, -76), 5], [near(-30, -50), 0], [near(118, -60), -5], [near(176, -28), 4], [near(158, 46), 5], [near(14, 98), 0], [near(-88, 71), -2.5], [near(-120, 18), 0]].map(([s, d]) => ({ ...P(s, d), hw: 2.1, hl: 4 }));
    // Platos rampa: disco inclinado de radio r y altura h
    this.plates = [[near(150, -97), 3.5, 4.4, 2.5], [near(180, -99), -4, 4.8, 2.9], [near(196, -52), 3.5, 4.4, 2.6], [near(60, 46), 0, 5, 3]].map(([s, d, r, h]) => ({ ...P(s, d), r, h, tx: this.at(s).tx, tz: this.at(s).tz }));
    // Obstáculos redondos
    this.posts = [[near(-114, -100), -5, 1.9, 'pato'], [near(-56, -92), -4.5, 1.7, 'frasco'], [near(122, -62), 6, 1.9, 'taza'], [near(170, -103), -6.5, 2, 'taza'], [near(174, -26), -5, 1.7, 'limon'], [near(146, 58), -5, 2, 'pato'], [near(88, 50), 5.4, 2, 'hongo'], [near(34, 80), -5, 2.1, 'hongo'], [near(-2, 101), -5.5, 1.8, 'pato']].map(([s, d, r, kind]) => ({ ...P(s, d), r, kind }));
  }
  lines() { // trazada de carrera: se relaja la línea dentro del cauce
    const n = this.n, d = new Float64Array(n), lim = this.p.map(q => q.w - 3.8);
    for (let it = 0; it < 900; it++) for (let i = 0; i < n; i++) {
      const h = 9, a = this.p[(i - h + n) % n], b = this.p[(i + h) % n], q = this.p[i], da = d[(i - h + n) % n], db = d[(i + h) % n];
      const mx = (a.x - a.tz * da + b.x - b.tz * db) / 2 - q.x, mz = (a.z + a.tx * da + b.z + b.tx * db) / 2 - q.z;
      let v = d[i] + ((mx * -q.tz + mz * q.tx) - d[i]) * 0.5;
      for (const o of this.posts) { const ds = Math.abs(this.delta(q.s, o.s)); if (ds < 7) { const m = o.r + 2.4, e = v - o.d; if (Math.abs(e) < m) v = o.d + (o.d > 0 ? -m : m); } }
      d[i] = clamp(v, -lim[i], lim[i]);
    }
    for (let it = 0; it < 60; it++) for (let i = 0; i < n; i++) d[i] = (d[(i - 2 + n) % n] + d[(i - 1 + n) % n] + d[i] + d[(i + 1) % n] + d[(i + 2) % n]) / 5;
    this.line = d;
  }
  lineAt(s) { const u = this.wrap(s) / this.step, i = Math.floor(u) % this.n; return this.line[i] + (this.line[(i + 1) % this.n] - this.line[i]) * (u - Math.floor(u)); }

  // Dónde está un punto: tramo más favorable entre la pista y los atajos. hint = s anterior (o null)
  locate(x, z, hint = null, out = {}) {
    const n = this.n; let bi = 0, bd = 1e9;
    if (hint === null) { for (let i = 0; i < n; i++) { const q = this.p[i], e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < bd) { bd = e; bi = i; } } }
    else { const c = Math.round(hint / this.step); for (let k = -34; k <= 34; k++) { const i = ((c + k) % n + n) % n, q = this.p[i], e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < bd) { bd = e; bi = i; } } }
    this.fit(this.p, bi, x, z, true, out); out.cut = -1; out.s = this.wrap(out.s);
    const ref = hint === null ? out.s : hint;
    for (let c = 0; c < this.cuts.length; c++) {
      const k = this.cuts[c]; if (ref < k.s0 - 30 || ref > k.s1 + 30) continue;
      let ci = 0, cd = 1e9; for (let i = 0; i < k.p.length; i++) { const q = k.p[i], e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < cd) { cd = e; ci = i; } }
      const o = this.fit(k.p, ci, x, z, false, tmp); if (o.m > out.m && o.m > -2) { Object.assign(out, o); out.cut = c; }
    }
    return out;
  }
  fit(p, i, x, z, closed, out) {
    const n = p.length, q = p[i], along = (x - q.x) * q.tx + (z - q.z) * q.tz;
    let j = along >= 0 ? i + 1 : i - 1; if (closed) j = (j + n) % n; else j = clamp(j, 0, n - 1);
    const o = p[j], seg = Math.hypot(o.x - q.x, o.z - q.z) || 1, f = clamp(Math.abs(along) / seg, 0, 1), L = k => q[k] + (o[k] - q[k]) * f;
    out.tx = L('tx'); out.tz = L('tz'); const l = Math.hypot(out.tx, out.tz) || 1; out.tx /= l; out.tz /= l;
    const cx = L('x'), cz = L('z'); out.d = (x - cx) * -out.tz + (z - cz) * out.tx; out.cx = cx; out.cz = cz;
    let os = o.s; if (closed && Math.abs(os - q.s) > this.len / 2) os += os < q.s ? this.len : -this.len;
    out.s = q.s + (os - q.s) * f; out.y = L('y'); out.w = L('w'); out.r = L('r'); out.flow = L('flow'); out.rapid = L('rapid'); out.m = out.w - Math.abs(out.d);
    if (!closed && ((i === 0 && along < -1) || (i === n - 1 && along > 1))) out.m = -99;
    return out;
  }
  // Altura del agua en un punto ya localizado
  water(x, z, loc, t, bigs) { return loc.y + swell(x, z, t) * loc.r + (bigs.length ? bigHeight(loc.s, bigs, t, this.len) : 0); }
  plateAt(x, z) { for (const p of this.plates) { const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz < p.r * p.r) return p.y - .15 + ((dx * p.tx + dz * p.tz) / p.r + 1) / 2 * p.h; } return -99; }
  grid(i) { const back = 6 + Math.floor(i / 2) * 7 + (i % 2) * 3.2, q = this.at(this.start - back, i % 2 ? 3.6 : -3.6); return { x: q.x, z: q.z, y: q.y, yaw: Math.atan2(q.tx, q.tz), s: q.s, prog: -back }; }
}
const tmp = {};
