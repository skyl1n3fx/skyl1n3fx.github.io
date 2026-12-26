// Geometría del planeta: 2562 losetas (dual de una icosfera) y álgebra de moverse sobre una esfera unidad.
// Módulo puro, sin DOM: lo usan el árbitro, los bots, el dibujo y las pruebas.
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
// Vector tangente a p más parecido a f
export const tangent = (p, f) => { const d = dot(p, f), t = [f[0] - p[0] * d, f[1] - p[1] * d, f[2] - p[2] * d]; return Math.hypot(...t) > 1e-5 ? norm(t) : norm(cross(p, Math.abs(p[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); };

// Gira la tangente `turn` radianes a la derecha y avanza `d` radianes de arco. Modifica o.p y o.f.
export function advance(o, turn, d) {
  let { p, f } = o;
  if (turn) { const l = cross(p, f), c = Math.cos(turn), s = -Math.sin(turn); f = [f[0] * c + l[0] * s, f[1] * c + l[1] * s, f[2] * c + l[2] * s]; }
  if (d) { const c = Math.cos(d), s = Math.sin(d); const q = [p[0] * c + f[0] * s, p[1] * c + f[1] * s, p[2] * c + f[2] * s]; f = [f[0] * c - p[0] * s, f[1] * c - p[1] * s, f[2] * c - p[2] * s]; p = q; }
  o.p = norm(p); o.f = tangent(o.p, f);
}
// Ángulo con signo (derecha positiva) que hay que girar para encarar q
export const bearing = (o, q) => Math.atan2(-dot(q, cross(o.p, o.f)), dot(q, o.f));
export const mix = (a, b, k) => norm([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
export function randomDir(rnd = Math.random) { const z = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), z, r * Math.sin(a)]; }

export class Sphere {
  constructor(sub = 4) {
    const g = (1 + Math.sqrt(5)) / 2;
    const v = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(norm);
    let tri = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let i = 0; i < sub; i++) {
      const mid = new Map(), m = (a, b) => { const k = a < b ? a * 1e5 + b : b * 1e5 + a; if (!mid.has(k)) { mid.set(k, v.length); v.push(norm([v[a][0] + v[b][0], v[a][1] + v[b][1], v[a][2] + v[b][2]])); } return mid.get(k); };
      tri = tri.flatMap(([a, b, c]) => { const x = m(a, b), y = m(b, c), z = m(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; });
    }
    this.dirs = v; this.n = v.length;
    const nb = v.map(() => new Set()), fan = v.map(() => []);
    for (const t of tri) { const c = norm([0, 1, 2].map(k => v[t[0]][k] + v[t[1]][k] + v[t[2]][k])); for (let i = 0; i < 3; i++) { nb[t[i]].add(t[(i + 1) % 3]).add(t[(i + 2) % 3]); fan[t[i]].push(c); } }
    this.adj = nb.map(s => [...s]);
    // Esquinas de cada loseta ordenadas en sentido antihorario vistas desde fuera
    this.corners = fan.map((cs, i) => { const p = v[i], x = tangent(p, cs[0]), y = cross(p, x); return cs.map(c => [Math.atan2(dot(c, y), dot(c, x)), c]).sort((a, b) => a[0] - b[0]).map(a => a[1]); });
  }
  nearest(p, hint = 0) {
    let i = hint, best = dot(this.dirs[i], p);
    for (;;) { let k = i; for (const n of this.adj[i]) { const d = dot(this.dirs[n], p); if (d > best) { best = d; k = n; } } if (k === i) return i; i = k; }
  }
  within(p, r, hint = 0) {
    const s = this.nearest(p, hint), out = [s], seen = new Set(out), c = Math.cos(r);
    for (let i = 0; i < out.length; i++) for (const n of this.adj[out[i]]) if (!seen.has(n)) { seen.add(n); if (dot(this.dirs[n], p) > c) out.push(n); }
    return out;
  }
}
