// Rutas de las filas de hormigas. Todos los navegadores calculan la misma a partir de los mismos dos puntos,
// por eso por la red solo viajan origen y destino.
import { RADIUS } from './maps.js';
const CELL = 0.6, N = 104, HALF = N * CELL / 2, GAP = 1.15, NEST = 2.35, STEP = 0.25;
const cell = v => Math.max(0, Math.min(N - 1, Math.floor((v + HALF) / CELL))), mid = i => (i + 0.5) * CELL - HALF;
export const inside = (o, x, z, extra = 0) => {
  if (o.x1 === undefined) return Math.hypot(x - o.x, z - o.z) < o.r + extra;
  const dx = o.x2 - o.x1, dz = o.z2 - o.z1, t = Math.max(0, Math.min(1, ((x - o.x1) * dx + (z - o.z1) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - o.x1 - dx * t, z - o.z1 - dz * t) < o.r + extra;
};
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

export class Nav {
  constructor(map) {
    this.map = map; this.wall = new Uint8Array(N * N); this.nest = new Int16Array(N * N).fill(-1); this.cache = new Map();
    this.g = new Float64Array(N * N); this.from = new Int32Array(N * N); this.seen = new Int32Array(N * N); this.run = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = mid(i), z = mid(j), k = j * N + i;
      if (Math.hypot(x, z) > RADIUS || map.obstacles.some(o => inside(o, x, z, GAP))) this.wall[k] = 1;
      this.nest[k] = map.nests.findIndex(n => Math.hypot(n.x - x, n.z - z) < NEST);
    }
  }
  // { len, n, x[], z[] } con muestras cada STEP; se guarda en caché y no se modifica nunca
  route(ax, az, bx, bz) {
    const flip = ax > bx || (ax === bx && az > bz), key = flip ? `${bx},${bz},${ax},${az}` : `${ax},${az},${bx},${bz}`, k2 = flip ? key + 'r' : key;
    let r = this.cache.get(k2); if (r) return r;
    if (this.cache.size > 1200) this.cache.clear();
    r = this.cache.get(key); if (!r) { r = flip ? this.find(bx, bz, ax, az) : this.find(ax, az, bx, bz); this.cache.set(key, r); }
    if (flip) { r = { len: r.len, n: r.n, x: Float32Array.from(r.x).reverse(), z: Float32Array.from(r.z).reverse() }; this.cache.set(k2, r); }
    return r;
  }
  find(ax, az, bx, bz) {
    const s = cell(az) * N + cell(ax), e = cell(bz) * N + cell(bx), own = k => { const n = this.nest[k]; if (n < 0) return true; const q = this.map.nests[n]; return Math.hypot(q.x - ax, q.z - az) < NEST || Math.hypot(q.x - bx, q.z - bz) < NEST; };
    const free = k => k === s || k === e || (!this.wall[k] && own(k)), run = ++this.run, { g, from, seen } = this;
    const heap = [], push = (k, f) => { let i = heap.length; heap.push([k, f]); while (i) { const p = (i - 1) >> 1; if (heap[p][1] <= f) break; heap[i] = heap[p]; i = p; } heap[i] = [k, f]; };
    const pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][1] < heap[c][1]) c++; if (heap[c][1] >= l[1]) break; heap[i] = heap[c]; i = c; } heap[i] = l; } return top; };
    const ei = e % N, ej = (e / N) | 0, h = (i, j) => { const x = Math.abs(i - ei), y = Math.abs(j - ej); return Math.max(x, y) + 0.4142 * Math.min(x, y); };
    g[s] = 0; seen[s] = run; from[s] = -1; push(s, h(s % N, (s / N) | 0)); let ok = s === e;
    while (heap.length) {
      const [k, f] = pop(), i = k % N, j = (k / N) | 0; if (k === e) { ok = true; break; } if (f > g[k] + h(i, j) + 1e-6) continue;
      for (const [di, dj, w] of DIRS) {
        const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= N || b >= N) continue; const q = b * N + a; if (!free(q)) continue;
        const c = g[k] + w; if (seen[q] === run && g[q] <= c) continue; seen[q] = run; g[q] = c; from[q] = k; push(q, c + h(a, b));
      }
    }
    let pts = [[bx, bz]]; if (ok) for (let k = from[e]; k > 0 && k !== s; k = from[k]) pts.push([mid(k % N), mid((k / N) | 0)]); pts.push([ax, az]); pts.reverse();
    // Tensar el hilo: se queda solo con las esquinas imprescindibles
    const clear = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(d / 0.3); for (let i = 1; i < n; i++) if (!free(cell(p[1] + (q[1] - p[1]) * i / n) * N + cell(p[0] + (q[0] - p[0]) * i / n))) return false; return true; };
    const out = [pts[0]]; for (let i = 0; i < pts.length - 1;) { let j = pts.length - 1; while (j > i + 1 && !clear(pts[i], pts[j])) j--; out.push(pts[j]); i = j; } pts = out;
    if (pts.length > 2) pts = pts.flatMap((p, i) => { if (!i || i === pts.length - 1) return [p]; return [pts[i - 1], pts[i + 1]].map(q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(0.5, 1 / d); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }).flatMap((q, j) => j ? [p, q] : [q]); }); // así el redondeo solo recorta junto a la esquina
    for (let r = 0; r < 3 && pts.length > 2; r++) { const q = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; if (i) q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25]); if (i < pts.length - 2) q.push([a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(pts[pts.length - 1]); pts = q; }
    const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = Math.max(0.01, acc[acc.length - 1]), n = Math.max(2, Math.ceil(len / STEP) + 1), x = new Float32Array(n), z = new Float32Array(n);
    for (let i = 0, k = 0; i < n; i++) { const d = len * i / (n - 1); while (k < pts.length - 2 && acc[k + 1] < d) k++; const t = Math.min(1, (d - acc[k]) / Math.max(1e-6, acc[k + 1] - acc[k])); x[i] = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t; z[i] = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t; }
    return { len, n, x, z, ok };
  }
}
export function at(r, s, out = [0, 0]) { const f = Math.max(0, Math.min(1, s / r.len)) * (r.n - 1), i = Math.min(r.n - 2, f | 0), t = f - i; out[0] = r.x[i] + (r.x[i + 1] - r.x[i]) * t; out[1] = r.z[i] + (r.z[i + 1] - r.z[i]) * t; return out; }
