// Geometría de los hoyos: piezas de autoría que producen a la vez los triángulos de la física y la receta del dibujo.
// Convención: x a la derecha, y arriba, el juego avanza hacia -z. Sin DOM ni three.js.
export const R = 0.12, TH = 0.17, WALL = 0.32, CUP_R = 0.21, CELL = 0.6;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Recorte de orejas en el plano xz
export function triangulate(p) {
  const area = p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), sg = Math.sign(area), idx = p.map((_, i) => i), out = [];
  const cr = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * sg;
  let guard = 0;
  while (idx.length > 3 && guard++ < 999) {
    let best = -1, bq = -1;
    for (let i = 0; i < idx.length; i++) {
      const a = p[idx[(i + idx.length - 1) % idx.length]], b = p[idx[i]], c = p[idx[(i + 1) % idx.length]], k = cr(a, b, c); if (k <= 1e-9) continue;
      let ok = true; for (const j of idx) { const q = p[j]; if (q === a || q === b || q === c) continue; if (cr(a, b, q) >= -1e-9 && cr(b, c, q) >= -1e-9 && cr(c, a, q) >= -1e-9) { ok = false; break; } }
      if (!ok) continue; const d = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(a[0] - c[0], a[1] - c[1])), qy = k / (d * d); if (qy > bq) { bq = qy; best = i; }
    }
    if (best < 0) break; const n = idx.length; out.push([idx[(best + n - 1) % n], idx[best], idx[(best + 1) % n]]); idx.splice(best, 1);
  }
  out.push([...idx]); return out;
}
// Contorno exterior de los bordes con inglete. p: puntos [x,z]; on(i): si la arista i lleva borde
function miter(p, on, th) {
  const n = p.length, area = p.reduce((s, a, i) => { const b = p[(i + 1) % n]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), sg = area > 0 ? 1 : -1;
  const nor = p.map((a, i) => { const b = p[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [dz / l * sg, -dx / l * sg]; });
  return p.map((a, i) => { const j = (i + n - 1) % n, na = nor[j], nb = nor[i], A = on(j), B = on(i); if (A && B) { const k = 1 + na[0] * nb[0] + na[1] * nb[1]; if (k > 0.25) return { a: [a[0] + (na[0] + nb[0]) * th / k, a[1] + (na[1] + nb[1]) * th / k], same: true }; } return { a: [a[0] + na[0] * th, a[1] + na[1] * th], b: [a[0] + nb[0] * th, a[1] + nb[1] * th] }; });
}

export class Course {
  constructor(def) { Object.assign(this, { pieces: [], movers: [], tris: [], portals: [], zones: [], wells: [], kill: -0.7, wallH: WALL }, def); this.grid = new Map(); def.build(this); this.index(); }
  tri(a, b, c, mat = 0) {
    const n = unit(cross(sub(b, a), sub(c, a))); if (!Number.isFinite(n[0]) || Math.hypot(...cross(sub(b, a), sub(c, a))) < 1e-8) return;
    const e1 = sub(b, a), e2 = sub(c, a);
    this.tris.push({ ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], cx: c[0], cy: c[1], cz: c[2], ex: e1[0], ey: e1[1], ez: e1[2], fx: e2[0], fy: e2[1], fz: e2[2], nx: n[0], ny: n[1], nz: n[2], lo: Math.min(a[1], b[1], c[1]) - R, hi: Math.max(a[1], b[1], c[1]) + R, mat });
  }
  quad(a, b, c, d, mat) { this.tri(a, b, c, mat); this.tri(a, c, d, mat); }
  // Tarima: polígono [x,z,(y)] con bordes salvo en las aristas `open`
  slab(pts, { y = 0, open = [], wallH = this.wallH, base = true, felt } = {}) {
    const p = pts.map(q => [q[0], q[1]]), h = pts.map(q => q[2] ?? y), v = i => [p[i][0], h[i], p[i][1]], T = triangulate(p);
    for (const [a, b, c] of T) this.tri(v(a), v(b), v(c), 0);
    const on = i => !open.includes(i), out = miter(p, on, TH), walls = [];
    for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; if (!on(i)) continue; const o0 = out[i].same ? out[i].a : out[i].b, o1 = out[j].a; walls.push(this.wall([p[i][0], h[i], p[i][1]], [p[j][0], h[j], p[j][1]], [o0[0], h[i], o0[1]], [o1[0], h[j], o1[1]], wallH, !on((i + p.length - 1) % p.length), !on(j))); }
    this.pieces.push({ k: 'slab', p, h, tris: T, walls, base, felt }); return this;
  }
  wall(a, b, ao, bo, h, capA, capB) {
    const up = q => [q[0], q[1] + h, q[2]], dn = q => [q[0], q[1] - 0.12, q[2]];
    this.quad(dn(a), dn(b), up(b), up(a), 1); this.quad(up(a), up(b), up(bo), up(ao), 1); this.quad(dn(ao), dn(bo), up(bo), up(ao), 1);
    if (capA) this.quad(dn(a), dn(ao), up(ao), up(a), 1); if (capB) this.quad(dn(b), dn(bo), up(bo), up(b), 1);
    return { a, b, ao, bo, h, capA, capB };
  }
  // Barra suelta entre dos puntos
  bar(x0, z0, x1, z1, { y = 0, h = this.wallH, th = TH } = {}) { const l = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / l * th / 2, nz = -(x1 - x0) / l * th / 2; this.pieces.push({ k: 'bar', walls: [this.wall([x0 - nx, y, z0 - nz], [x1 - nx, y, z1 - nz], [x0 + nx, y, z0 + nz], [x1 + nx, y, z1 + nz], h, true, true)] }); return this; }
  // Perfil barrido por una lista de marcos {p, s, u}: carriles curvos y rizos
  sweep(fr, w, { wallH = this.wallH, walls = true, felt, base = false, brass = false } = {}) {
    const at = (f, x, y) => [0, 1, 2].map(i => f.p[i] + f.s[i] * x + f.u[i] * y), a = w / 2, o = a + TH, prof = walls ? [[-o, -0.1, 1], [-o, wallH, 1], [-a, wallH, 1], [-a, 0, 0], [a, 0, 1], [a, wallH, 1], [o, wallH, 1], [o, -0.1, 1]] : [[-a, 0, 0], [a, 0, 0]];
    for (let i = 0; i < fr.length - 1; i++) for (let j = 0; j < prof.length - 1; j++) { const [x0, y0, m] = prof[j], [x1, y1] = prof[j + 1]; this.quad(at(fr[i], x0, y0), at(fr[i], x1, y1), at(fr[i + 1], x1, y1), at(fr[i + 1], x0, y0), m); }
    this.pieces.push({ k: 'sweep', fr, w, wallH, walls, felt, base, brass }); return this;
  }
  // Carril suave que pasa por los puntos [x,y,z]
  lane(pts, w, o = {}) {
    const n = o.n || (pts.length - 1) * 10, P = i => pts[clamp(i, 0, pts.length - 1)], fr = [];
    for (let i = 0; i <= n; i++) {
      const g = i / n * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(g)), t = g - k, a = P(k - 1), b = P(k), c = P(k + 1), d = P(k + 2);
      const p = [0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t));
      fr.push({ p });
    }
    fr.forEach((f, i) => { const a = i === 0 && o.d0 ? null : fr[Math.max(0, i - 1)].p, b = fr[Math.min(n, i + 1)].p, d = a ? sub(b, a) : o.d0; f.t = unit(i === n && o.d1 ? o.d1 : d); f.s = unit([-f.t[2], 0, f.t[0]]); f.u = unit(cross(f.s, f.t)); });
    return this.sweep(fr, w, o);
  }
  // Rizo vertical que avanza hacia -z; sale desplazado `shift` en x
  loop(x, y, z, r, w, shift, n = 40) { const fr = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = i / n; fr.push({ p: [x + shift * (k * k * (3 - 2 * k)), y + r - Math.cos(a) * r, z - Math.sin(a) * r], s: [1, 0, 0], u: [0, Math.cos(a), Math.sin(a)] }); } return this.sweep(fr, w, { wallH: 0.24, brass: true }); }
  // Cuenco: paraboloide con el hoyo en el centro. gap: [ángulo, medio ancho] sin borde
  bowl(cx, cz, r, y, depth, gap, n = 48, m = 9) {
    const H = d => y + depth * (d / r) ** 2, pt = (i, j) => { const d = r * j / m, a = i / n * Math.PI * 2; return [cx + Math.sin(a) * d, H(d), cz + Math.cos(a) * d]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) j ? this.quad(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), 0) : this.tri(pt(i, 0), pt(i + 1, 1), pt(i, 1), 0);
    const walls = [], q = (i, e) => { const a = i / n * Math.PI * 2; return [cx + Math.sin(a) * (r + e), H(r), cz + Math.cos(a) * (r + e)]; };
    for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2, d = Math.abs(Math.atan2(Math.sin(a - gap[0]), Math.cos(a - gap[0]))); if (d > gap[1]) walls.push(this.wall(q(i, 0), q(i + 1, 0), q(i, TH), q(i + 1, TH), this.wallH, false, false)); }
    this.pieces.push({ k: 'bowl', cx, cz, r, y, depth, n, m, walls }); return this;
  }
  // Cuña para saltos
  wedge(x0, x1, z0, z1, y0, y1) { const A = [x0, y0, z0], B = [x1, y0, z0], C = [x1, y1, z1], D = [x0, y1, z1], d = q => [q[0], y0 - .1, q[2]]; this.quad(A, B, C, D, 0); this.quad(B, d(B), d(C), C, 1); this.quad(A, D, d(D), d(A), 1); this.quad(D, C, d(C), d(D), 1); this.pieces.push({ k: 'wedge', x0, x1, z0, z1, y0, y1 }); return this; }
  zone(kind, x0, x1, z0, z1, dir) { this.zones.push({ kind, x0, x1, z0, z1, dir }); return this; }
  well(x, y, z, r, g) { this.wells.push({ x, y, z, r, g }); return this; }
  // Cuerpo de partes sencillas. pose(t, o) escribe o = [x,y,z, rx,ry,rz] (orden YXZ); sin pose, está fijo
  body(view, parts, pose, { bounce = 0.7, tag } = {}) {
    let rad = 0; for (const p of parts) { p.at = p.at || [0, 0, 0]; const e = p.s === 'box' ? Math.hypot(...p.h) : p.s === 'cyl' ? Math.hypot(p.r, p.hy) : p.s === 'cap' ? Math.max(Math.hypot(...p.a), Math.hypot(...p.b)) + p.r : p.r; rad = Math.max(rad, Math.hypot(...p.at) + e); }
    const fixed = typeof pose !== 'function', f = fixed ? (t, o) => { for (let i = 0; i < 6; i++) o[i] = pose[i] || 0; } : pose;
    this.movers.push({ id: this.movers.length, view, parts, pose: f, fixed, rad, bounce, tag, k: [-1, -1], P: [new Float64Array(12), new Float64Array(12)] }); return this;
  }
  portal(a, b, o = {}) { this.portals.push({ a, b, on: o.on || null, two: !!o.two, color: o.color || 0, min: o.min || 2.2 }); return this; }
  index() {
    for (const t of this.tris) { const x0 = Math.floor((Math.min(t.ax, t.bx, t.cx) - R) / CELL), x1 = Math.floor((Math.max(t.ax, t.bx, t.cx) + R) / CELL), z0 = Math.floor((Math.min(t.az, t.bz, t.cz) - R) / CELL), z1 = Math.floor((Math.max(t.az, t.bz, t.cz) + R) / CELL); for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = (x + 500) * 1000 + z + 500, l = this.grid.get(k); if (l) l.push(t); else this.grid.set(k, [t]); } }
    this.len = [0]; for (let i = 1; i < this.route.length; i++) { const a = this.route[i - 1], b = this.route[i]; this.len.push(this.len[i - 1] + (b[3] ? 0.4 : Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]))); }
  }
  near(x, z) { return this.grid.get((Math.floor(x / CELL) + 500) * 1000 + Math.floor(z / CELL) + 500); }
  // Avance por la ruta: distancia que falta hasta el hoyo, y el punto al que conviene apuntar
  left(x, y, z, out) {
    const r = this.route, L = this.len[r.length - 1]; let best = 1e9, s = 0, seg = 0;
    for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i]; if (b[3]) continue; const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz, k = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l2, 0, 1), d = Math.hypot(a[0] + dx * k - x, (a[1] + dy * k - y) * 1.5, a[2] + dz * k - z); if (d < best - 1e-6) { best = d; s = this.len[i - 1] + Math.sqrt(l2) * k; seg = i; if (k > 0.93 && i < r.length - 1 && !r[i + 1][3]) seg = i + 1; } }
    if (out) { const g = r[seg]; out[0] = g[0]; out[1] = g[1]; out[2] = g[2]; } return L - s + best * 0.35;
  }
}
