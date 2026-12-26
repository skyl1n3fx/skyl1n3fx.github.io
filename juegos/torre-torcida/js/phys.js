// Física 2D propia: cuerpos rígidos de piezas convexas, contactos con impulso acumulado y subpasos blandos.
// Unidades: 1 = un ladrillo. El eje Y crece hacia arriba. Sin DOM.
const SUB = 4, SLOP = 0.005, PUSH = 3, REST = 0.45;

export const boxPoly = ([x0, y0, x1, y1]) => [x0, y0, x1, y0, x1, y1, x0, y1];

// Masa, centro e inercia de una unión de convexos (pueden solaparse), por muestreo fino
export function massOf(polys, step = 0.05) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of polys) for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
  let n = 0, sx = 0, sy = 0, s2 = 0;
  for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) if (polys.some(p => inside(p, x, y))) { n++; sx += x; sy += y; s2 += x * x + y * y; }
  const cx = sx / n, cy = sy / n, m = n * step * step;
  return { m, cx, cy, i: m * (s2 / n - cx * cx - cy * cy) };
}
export function inside(p, x, y, pad = 0) {
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, ex = p[j] - p[i], ey = p[j + 1] - p[i + 1];
    if (ex * (y - p[i + 1]) - ey * (x - p[i]) < -pad * Math.hypot(ex, ey)) return false;
  }
  return true;
}

export class Body {
  // polys: vértices locales en sentido antihorario, ya centrados en el centro de masas
  constructor(id, polys, m, i, { stat = false, fr = 0.7 } = {}) {
    this.id = id; this.m = m; this.i = i; this.fr = fr; this.x = this.y = this.a = 0; this.vx = this.vy = this.w = 0;
    this.grav = 1; this.still = 0; this.asleep = false; this.dx = this.dy = this.da = 0;
    this.parts = polys.map(v => ({ v, w: new Float64Array(v.length), n: new Float64Array(v.length), x0: 0, y0: 0, x1: 0, y1: 0 }));
    this.setStatic(stat);
  }
  setStatic(s) { this.stat = s; this.im = s ? 0 : 1 / this.m; this.ii = s ? 0 : 1 / this.i; if (s) this.vx = this.vy = this.w = 0; }
  sync() {
    const c = Math.cos(this.a), s = Math.sin(this.a); this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1e9;
    for (const p of this.parts) {
      const { v, w, n } = p, l = v.length; p.x0 = p.y0 = 1e9; p.x1 = p.y1 = -1e9;
      for (let i = 0; i < l; i += 2) {
        const x = w[i] = this.x + c * v[i] - s * v[i + 1], y = w[i + 1] = this.y + s * v[i] + c * v[i + 1];
        if (x < p.x0) p.x0 = x; if (x > p.x1) p.x1 = x; if (y < p.y0) p.y0 = y; if (y > p.y1) p.y1 = y;
      }
      for (let i = 0; i < l; i += 2) { const j = (i + 2) % l, ex = w[j] - w[i], ey = w[j + 1] - w[i + 1], k = 1 / Math.hypot(ex, ey); n[i] = ey * k; n[i + 1] = -ex * k; }
      if (p.x0 < this.x0) this.x0 = p.x0; if (p.x1 > this.x1) this.x1 = p.x1; if (p.y0 < this.y0) this.y0 = p.y0; if (p.y1 > this.y1) this.y1 = p.y1;
    }
  }
}

let mSep = 0, mEdge = 0;
function maxSep(A, B) { // mejor cara de A como plano separador
  mSep = -1e9;
  for (let i = 0; i < A.w.length; i += 2) {
    const nx = A.n[i], ny = A.n[i + 1], ax = A.w[i], ay = A.w[i + 1]; let lo = 1e9;
    for (let j = 0; j < B.w.length; j += 2) { const d = (B.w[j] - ax) * nx + (B.w[j + 1] - ay) * ny; if (d < lo) lo = d; }
    if (lo > mSep) { mSep = lo; mEdge = i; }
  }
}
export function gap(A, B) { maxSep(A, B); const s = mSep; maxSep(B, A); return Math.max(s, mSep); }

// Devuelve { nx, ny, pts: [{x, y, s, id}] } con la normal de A hacia B, o null
export function collide(A, B, far) {
  maxSep(A, B); const sa = mSep, ea = mEdge; if (sa > far) return null;
  maxSep(B, A); const sb = mSep, eb = mEdge; if (sb > far) return null;
  const flip = sb > sa + 0.1 * SLOP, R = flip ? B : A, I = flip ? A : B, e = flip ? eb : ea, nx = R.n[e], ny = R.n[e + 1];
  let k = 0, lo = 1e9; for (let i = 0; i < I.n.length; i += 2) { const d = I.n[i] * nx + I.n[i + 1] * ny; if (d < lo) { lo = d; k = i; } }
  const e2 = (e + 2) % R.w.length, k2 = (k + 2) % I.w.length, tx = -ny, ty = nx, ax = R.w[e], ay = R.w[e + 1];
  const len = (R.w[e2] - ax) * tx + (R.w[e2 + 1] - ay) * ty;
  // La cara incidente recorre el sentido contrario al de la referencia
  let x1 = I.w[k2], y1 = I.w[k2 + 1], x2 = I.w[k], y2 = I.w[k + 1];
  const t1 = (x1 - ax) * tx + (y1 - ay) * ty, t2 = (x2 - ax) * tx + (y2 - ay) * ty, d = t2 - t1;
  if (Math.abs(d) < 1e-9 || Math.max(t1, t2) < 0 || Math.min(t1, t2) > len) return null;
  const ox = x1, oy = y1, wx = x2 - x1, wy = y2 - y1, u1 = Math.max(0, Math.min(1, (0 - t1) / d)), u2 = Math.max(0, Math.min(1, (len - t1) / d));
  const lo1 = d > 0 ? u1 : u2, hi1 = d > 0 ? u2 : u1; x1 = ox + wx * lo1; y1 = oy + wy * lo1; x2 = ox + wx * hi1; y2 = oy + wy * hi1;
  const pts = [], base = (flip ? 4096 : 0) + e * 32 + k, put = (x, y, q) => { const s = (x - ax) * nx + (y - ay) * ny; if (s <= far) pts.push({ x: x - nx * s / 2, y: y - ny * s / 2, s, id: base * 2 + q }); };
  put(x1, y1, 0); if (Math.abs(x2 - x1) + Math.abs(y2 - y1) > 1e-6) put(x2, y2, 1);
  return pts.length ? { nx: flip ? -nx : nx, ny: flip ? -ny : ny, pts } : null;
}

function soft(hz, z, h) { const o = 2 * Math.PI * hz, a1 = 2 * z + h * o, a2 = h * o * a1, a3 = 1 / (1 + a2); return { bias: o / a1, mass: a2 * a3, imp: a3 }; }

export class World {
  constructor({ g = 14 } = {}) { this.g = g; this.bodies = []; this.contacts = new Map(); this.joints = []; this.stamp = 0; this.windX = 0; this.hits = []; }
  add(b) { b.sync(); this.bodies.push(b); return b; }
  remove(b) { const i = this.bodies.indexOf(b); if (i < 0) return; this.bodies.splice(i, 1); for (const [k, c] of this.contacts) if (c.A === b || c.B === b) { this.wake(c.A); this.wake(c.B); this.contacts.delete(k); } this.joints = this.joints.filter(j => j.A !== b && j.B !== b); }
  wake(b) { b.asleep = false; b.still = 0; }
  wakeAll() { for (const b of this.bodies) this.wake(b); }

  // Unión rígida: conserva la posición relativa que tienen ahora
  weld(A, B, x = (A.x + B.x) / 2, y = (A.y + B.y) / 2) {
    if (this.joints.some(j => (j.A === A && j.B === B) || (j.A === B && j.B === A))) return null;
    const loc = b => { const c = Math.cos(b.a), s = Math.sin(b.a), dx = x - b.x, dy = y - b.y; return [c * dx + s * dy, -s * dx + c * dy]; };
    const j = { A, B, la: loc(A), lb: loc(B), a: B.a - A.a, ix: 0, iy: 0, ia: 0 }; this.joints.push(j); this.wake(A); this.wake(B); return j;
  }
  touching(b) { const s = new Set(); for (const c of this.contacts.values()) if (c.touch && (c.A === b || c.B === b)) s.add(c.A === b ? c.B : c.A); return s; }

  step(dt) {
    const B = this.bodies, n = B.length, h = dt / SUB, stamp = ++this.stamp; this.hits.length = 0;
    // Contactos
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = B[i], b = B[j]; if (a.stat && b.stat) continue;
      if ((a.asleep || a.stat) && (b.asleep || b.stat)) continue;
      const far = 0.02 + Math.min(0.25, dt * (Math.hypot(a.vx - b.vx, a.vy - b.vy) + Math.abs(a.w) + Math.abs(b.w)));
      if (a.x0 > b.x1 + far || b.x0 > a.x1 + far || a.y0 > b.y1 + far || b.y0 > a.y1 + far) continue;
      for (let p = 0; p < a.parts.length; p++) for (let q = 0; q < b.parts.length; q++) {
        const P = a.parts[p], Q = b.parts[q]; if (P.x0 > Q.x1 + far || Q.x0 > P.x1 + far || P.y0 > Q.y1 + far || Q.y0 > P.y1 + far) continue;
        const m = collide(P, Q, far); if (!m) continue;
        const key = (a.id * 4096 + b.id) * 64 + p * 8 + q, old = this.contacts.get(key), first = !old || !old.touch;
        const c = { A: a, B: b, nx: m.nx, ny: m.ny, fr: Math.min(a.fr, b.fr) < 0.3 ? Math.min(a.fr, b.fr) : Math.sqrt(a.fr * b.fr), pts: m.pts, stamp, touch: false };
        for (const pt of m.pts) { pt.ni = pt.ti = 0; if (pt.s < 0.015) c.touch = true; if (old) { let o = old.pts.find(o => o.id === pt.id); if (o) { pt.ni = o.ni; pt.ti = o.ti; } } }
        if (c.touch && first) { const v = -((b.vx - a.vx) * m.nx + (b.vy - a.vy) * m.ny); if (v > 0.8) this.hits.push([a, b, v, m.pts[0].x, m.pts[0].y]); }
        this.contacts.set(key, c);
      }
    }
    for (const [k, c] of this.contacts) if (c.stamp !== stamp && !((c.A.asleep || c.A.stat) && (c.B.asleep || c.B.stat))) this.contacts.delete(k);
    this.islands(dt);

    const act = B.filter(b => !b.stat && !b.asleep), cs = [], cSoft = soft(30, 10, h), sSoft = soft(60, 10, h), jSoft = soft(60, 2, h);
    for (const b of act) b.dx = b.dy = b.da = 0;
    for (const b of B) if (b.stat || b.asleep) b.dx = b.dy = b.da = 0;
    for (const c of this.contacts.values()) {
      const { A, B: Q, nx, ny } = c; if ((A.asleep || A.stat) && (Q.asleep || Q.stat)) continue; cs.push(c); c.soft = A.stat || Q.stat ? sSoft : cSoft;
      for (const p of c.pts) {
        p.ax = p.x - A.x; p.ay = p.y - A.y; p.bx = p.x - Q.x; p.by = p.y - Q.y; p.adj = p.s - ((p.bx - p.ax) * nx + (p.by - p.ay) * ny);
        const ra = p.ax * ny - p.ay * nx, rb = p.bx * ny - p.by * nx, ta = p.ax * nx + p.ay * ny, tb = p.bx * nx + p.by * ny; // tangente = (-ny, nx)
        p.nm = 1 / (A.im + Q.im + A.ii * ra * ra + Q.ii * rb * rb); p.tm = 1 / (A.im + Q.im + A.ii * ta * ta + Q.ii * tb * tb);
      }
    }
    const js = this.joints.filter(j => !(j.A.asleep || j.A.stat) || !(j.B.asleep || j.B.stat));
    for (const j of js) {
      const { A, B: Q } = j, ca = Math.cos(A.a), sa = Math.sin(A.a), cb = Math.cos(Q.a), sb = Math.sin(Q.a);
      j.ax = ca * j.la[0] - sa * j.la[1]; j.ay = sa * j.la[0] + ca * j.la[1]; j.bx = cb * j.lb[0] - sb * j.lb[1]; j.by = sb * j.lb[0] + cb * j.lb[1];
      j.cx = Q.x + j.bx - A.x - j.ax; j.cy = Q.y + j.by - A.y - j.ay; j.ca = Q.a - A.a - j.a;
      const m = A.im + Q.im, k11 = m + A.ii * j.ay * j.ay + Q.ii * j.by * j.by, k12 = -A.ii * j.ax * j.ay - Q.ii * j.bx * j.by, k22 = m + A.ii * j.ax * j.ax + Q.ii * j.bx * j.bx, det = 1 / (k11 * k22 - k12 * k12);
      j.k11 = k22 * det; j.k12 = -k12 * det; j.k22 = k11 * det; j.km = 1 / (A.ii + Q.ii || 1);
    }
    for (let s = 0; s < SUB; s++) {
      for (const b of act) { b.vy -= this.g * b.grav * h; if (b.grav) b.vx += this.windX * h; const d = 1 / (1 + h * 0.12), e = 1 / (1 + h * 0.5); b.vx *= d; b.vy *= d; b.w *= e; }
      for (const c of cs) for (const p of c.pts) { const ix = c.nx * p.ni - c.ny * p.ti, iy = c.ny * p.ni + c.nx * p.ti; push(c.A, c.B, p, ix, iy); }
      for (const j of js) { push(j.A, j.B, j, j.ix, j.iy); j.A.w -= j.A.ii * j.ia; j.B.w += j.B.ii * j.ia; }
      this.solveJoints(js, jSoft, true); this.solve(cs, true, h);
      for (const b of act) { b.dx += b.vx * h; b.dy += b.vy * h; b.da += b.w * h; }
      this.solveJoints(js, jSoft, false); this.solve(cs, false, h);
    }
    for (const b of act) { b.x += b.dx; b.y += b.dy; b.a += b.da; b.sync(); }
  }

  solveJoints(js, sf, bias) {
    for (const j of js) {
      const { A, B } = j, ms = bias ? sf.mass : 1, is = bias ? sf.imp : 0;
      let c = bias ? sf.bias * (j.ca + B.da - A.da) : 0, i = -j.km * ms * (B.w - A.w + c) - is * j.ia; j.ia += i; A.w -= A.ii * i; B.w += B.ii * i;
      const vx = B.vx - B.w * j.by - A.vx + A.w * j.ay, vy = B.vy + B.w * j.bx - A.vy - A.w * j.ax; let bx = 0, by = 0;
      if (bias) { bx = sf.bias * (j.cx + B.dx - A.dx - B.da * j.by + A.da * j.ay); by = sf.bias * (j.cy + B.dy - A.dy + B.da * j.bx - A.da * j.ax); }
      const ex = vx + bx, ey = vy + by, ix = -ms * (j.k11 * ex + j.k12 * ey) - is * j.ix, iy = -ms * (j.k12 * ex + j.k22 * ey) - is * j.iy;
      j.ix += ix; j.iy += iy; push(A, B, j, ix, iy);
    }
  }

  solve(cs, bias, h) {
    for (const c of cs) {
      const { A, B, nx, ny, fr } = c, sf = c.soft;
      for (const p of c.pts) {
        // Separación actual a partir de lo que se movieron los cuerpos dentro del paso
        const ca = Math.cos(A.da), sa = Math.sin(A.da), cb = Math.cos(B.da), sb = Math.sin(B.da);
        const dx = B.dx - A.dx + (cb * p.bx - sb * p.by) - (ca * p.ax - sa * p.ay), dy = B.dy - A.dy + (sb * p.bx + cb * p.by) - (sa * p.ax + ca * p.ay), s = dx * nx + dy * ny + p.adj;
        let bi = 0, ms = 1, is = 0; if (s > 0) bi = s / h; else if (bias) { bi = Math.max(sf.bias * Math.min(0, s + SLOP), -PUSH); ms = sf.mass; is = sf.imp; }
        const vx = B.vx - B.w * p.by - A.vx + A.w * p.ay, vy = B.vy + B.w * p.bx - A.vy - A.w * p.ax;
        const o = p.ni, i = -p.nm * ms * (vx * nx + vy * ny + bi) - is * o; p.ni = Math.max(0, o + i); const d = p.ni - o; push(A, B, p, nx * d, ny * d);
      }
      for (const p of c.pts) {
        const vx = B.vx - B.w * p.by - A.vx + A.w * p.ay, vy = B.vy + B.w * p.bx - A.vy - A.w * p.ax, vt = -vx * ny + vy * nx, m = fr * p.ni, o = p.ti;
        p.ti = Math.max(-m, Math.min(m, o - p.tm * vt)); const d = p.ti - o; push(A, B, p, -ny * d, nx * d);
      }
    }
  }

  // Los grupos quietos se duermen juntos: menos cálculo y torres que no resbalan solas
  islands(dt) {
    const up = new Map(), find = b => { let r = b; while (up.get(r) !== r) r = up.get(r); while (up.get(b) !== r) { const q = up.get(b); up.set(b, r); b = q; } return r; };
    for (const b of this.bodies) if (!b.stat) { up.set(b, b); if (!b.asleep) b.still = Math.hypot(b.vx, b.vy) < 0.06 && Math.abs(b.w) < 0.06 ? b.still + dt : 0; }
    const join = (a, b) => { if (!a.stat && !b.stat && up.has(a) && up.has(b)) up.set(find(a), find(b)); };
    for (const c of this.contacts.values()) if (c.touch) join(c.A, c.B); for (const j of this.joints) join(j.A, j.B);
    const least = new Map(); for (const b of up.keys()) { const r = find(b); least.set(r, Math.min(least.get(r) ?? 1e9, b.still)); }
    for (const b of up.keys()) { const s = least.get(find(b)) > REST; if (s && !b.asleep) { b.asleep = true; b.vx = b.vy = b.w = 0; } else if (!s && b.asleep) { b.asleep = false; b.still = 0; } }
  }
}
function push(A, B, p, ix, iy) { A.vx -= A.im * ix; A.vy -= A.im * iy; A.w -= A.ii * (p.ax * iy - p.ay * ix); B.vx += B.im * ix; B.vy += B.im * iy; B.w += B.ii * (p.bx * iy - p.by * ix); }
