// Criatura física: un cuerpo blando de N partículas que recuerda su forma, con patas que empujan contra el suelo. Sin DOM.
import { N } from './doodle.js';
export const G = 1500, DT = 1 / 60, SUB = 2;
export const B = { imp: 1, act: 2 };
export const F = { left: 1, ground: 2, stun: 4, act: 8, inv: 16, brace: 32, out: 64, done: 128, glide: 256 };
const wrap = a => (a > Math.PI ? a - 2 * Math.PI * Math.ceil((a - Math.PI) / (2 * Math.PI)) : a < -Math.PI ? a + 2 * Math.PI * Math.ceil((-a - Math.PI) / (2 * Math.PI)) : a);

export class Critter {
  constructor(id, rig, x, y) {
    this.id = id; this.rig = rig; this.P = new Float64Array(N * 2); this.V = new Float64Array(N * 2); this.O = new Float64Array(N * 2); this.Q = new Float64Array(N * 2);
    this.face = 1; this.bits = 0; this.was = 0; this.latch = 0; this.stun = 0; this.inv = 0; this.act = 0; this.acd = 0; this.hit = 0; this.buf = 0; this.coy = 0; this.jt = 0; this.ground = false; this.surf = null; this.air = 0; this.used = false; this.out = false; this.done = 0; this.brace = false; this.phase = Math.random() * 6; this.hop = 0; this.walk = 1; this.glide = false; this.score = 0; this.fell = 0; this.lean = 0; this.squash = 0; this.shape();
    this.put(x, y);
  }
  // La forma de reposo mira a un lado u otro; al girar se reflejan las partículas para no perder el orden del contorno
  shape() { const { qx, qy } = this.rig, m = this.face < 0; for (let i = 0; i < N; i++) { const j = m ? (N / 2 - i + N) % N : i; this.Q[i * 2] = (m ? -1 : 1) * qx[j]; this.Q[i * 2 + 1] = qy[j]; } }
  put(x, y, a = 0) { const c = Math.cos(a), s = Math.sin(a), Q = this.Q; for (let i = 0; i < N; i++) { this.P[i * 2] = x + Q[i * 2] * c - Q[i * 2 + 1] * s; this.P[i * 2 + 1] = y + Q[i * 2] * s + Q[i * 2 + 1] * c; } this.V.fill(0); this.O.set(this.P); this.x = this.ox = x; this.y = this.oy = y; this.a = this.oa = a; this.vx = this.vy = this.w = 0; }
  flip() {
    const p = this.P.slice(), v = this.V.slice(), o = this.O.slice(), { x, ox } = this; this.face = -this.face;
    for (let i = 0; i < N; i++) { const j = (N / 2 - i + N) % N; this.P[i * 2] = 2 * x - p[j * 2]; this.P[i * 2 + 1] = p[j * 2 + 1]; this.V[i * 2] = v[j * 2]; this.V[i * 2 + 1] = v[j * 2 + 1]; this.O[i * 2] = 2 * ox - o[j * 2]; this.O[i * 2 + 1] = o[j * 2 + 1]; }
    this.a = -this.a; this.oa = -this.oa; this.shape(); this.turned = 1;
  }
  read() {
    const { P, V, Q } = this; let x = 0, y = 0, vx = 0, vy = 0; for (let i = 0; i < N * 2; i += 2) { x += P[i]; y += P[i + 1]; vx += V[i]; vy += V[i + 1]; } x /= N; y /= N; vx /= N; vy /= N;
    let s = 0, c = 0, w = 0, r2 = 0; for (let i = 0; i < N * 2; i += 2) { const dx = P[i] - x, dy = P[i + 1] - y; c += dx * Q[i] + dy * Q[i + 1]; s += dy * Q[i] - dx * Q[i + 1]; w += dx * (V[i + 1] - vy) - dy * (V[i] - vx); r2 += dx * dx + dy * dy; }
    this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.a = Math.atan2(s, c); this.w = w / (r2 || 1);
  }
  kick(dx, dy, dw = 0) { const { P, V, x, y } = this; for (let i = 0; i < N * 2; i += 2) { V[i] += dx - dw * (P[i + 1] - y); V[i + 1] += dy + dw * (P[i] - x); } this.vx += dx; this.vy += dy; this.w += dw; }
  // Aplasta (positivo) o estira (negativo) en la dirección dada: es lo que hace que el golpe se note en el cuerpo
  squish(k, nx = 0, ny = 1) { const { P, V, x, y } = this, r = this.rig.rad || 30; for (let i = 0; i < N * 2; i += 2) { const dx = P[i] - x, dy = P[i + 1] - y, d = (dx * nx + dy * ny) / r, e = (-dx * ny + dy * nx) / r; V[i] += k * (-d * nx - e * ny * 0.6); V[i + 1] += k * (-d * ny + e * nx * 0.6); } }
  move(dx, dy, da) { const { P, O, x, y } = this, c = Math.cos(da), s = Math.sin(da); for (let i = 0; i < N * 2; i += 2) { const rx = P[i] - x, ry = P[i + 1] - y, nx = x + dx + rx * c - ry * s, ny = y + dy + rx * s + ry * c; O[i] += nx - P[i]; O[i + 1] += ny - P[i + 1]; P[i] = nx; P[i + 1] = ny; } this.x += dx; this.y += dy; this.a = wrap(this.a + da); this.ox += dx; this.oy += dy; this.oa = wrap(this.oa + da); }
  hipX(l) { return this.x + this.face * l.x * Math.cos(this.a) - l.y * Math.sin(this.a); }
  hipY(l) { return this.y + this.face * l.x * Math.sin(this.a) + l.y * Math.cos(this.a); }

  // w: el mundo de la prueba, con ground(x, y, max, c), touch(c) y sus reglas (walk, vt, turn...)
  step(w) {
    const r = this.rig, press = (this.bits | this.latch) & ~this.was; this.was = this.bits; this.latch = 0; // latch: un toque más corto que un paso también cuenta
    this.O.set(this.P); this.ox = this.x; this.oy = this.y; this.oa = this.a;
    for (const k of ['stun', 'inv', 'act', 'acd', 'buf', 'coy', 'jt', 'hop']) if (this[k] > 0) this[k] = Math.max(0, this[k] - DT);
    if (this.turned > 0) this.turned = Math.max(0, this.turned - DT * 7);
    if (press & B.imp) this.buf = 0.14;
    const free = this.stun <= 0 && !w.frozen && !this.out, hold = this.bits & B.imp;
    if (press & B.act && free) w.action(this);
    this.glide = !!(free && r.wings && hold && this.vy > 40 && !this.ground); this.kick(0, G * DT * (this.glide ? 0.34 : 1));
    if (this.glide && this.vy > 150) this.kick(0, -this.vy * 0.12);

    // Patas: cada una es un resorte entre la cadera y el suelo
    const wasGround = this.ground, fall = this.vy; let sup = false, surf = null, dv = 0, dw = 0; const n = r.legs.length;
    if (Math.abs(this.a) < 1.15 && this.jt <= 0 && !this.out) for (const l of r.legs) {
      const hx = this.hipX(l), hy = this.hipY(l), g = w.ground(hx, hy, l.L + 6, this); if (!g) continue;
      const comp = l.L - (g.y - hy); surf = g.s; if (comp > -5) sup = true; if (comp <= 0) continue;
      const k = G / (n * 0.24 * l.def.clear), vh = this.vy + this.w * (hx - this.x), a = Math.min(9000 / n, Math.max(0, k * comp + vh * 2 * Math.sqrt(k / n) * 0.8));
      dv -= a * DT; dw += -(hx - this.x) * a * DT * 0.45 / r.g2;
    }
    if (dv) this.kick(0, dv, dw);
    const belly = this.belly; this.ground = sup || belly; if (surf || belly) this.surf = surf || this.surf;
    if (this.ground) { this.coy = 0.09; this.air = 0; this.used = false; if (!wasGround && fall > 170) { this.squish(Math.min(300, fall * 0.42)); w.emit({ k: 'land', id: this.id, f: Math.min(1, fall / 900) }); } } else this.air += DT;
    this.belly = false;

    // Enderezarse y andar
    const up = (this.ground ? 74 : 20) * (this.stun > 0 ? 0.25 : 1), a0 = this.lean; this.kick(0, 0, (-(wrap(this.a - a0)) * up - this.w * (this.ground ? 10 : 3.4)) * DT);
    if (free) {
      let vt = w.pace(this); this.want = vt; const sv = this.ground && this.surf?.vx || 0, acc = this.ground ? 1050 * r.grip : 330; vt += sv;
      this.kick(Math.max(-acc * DT, Math.min(acc * DT, vt - this.vx)), 0);
      if (!n && this.ground && Math.abs(vt) > 10 && this.hop <= 0) { this.hop = 0.42; this.kick(0, -150); this.squish(-90); }
      if (this.buf > 0 && (this.ground || this.coy > 0) && w.canJump) { this.buf = this.coy = 0; this.jt = 0.2; w.jump(this); }
      if (this.jt > 0 && hold) this.kick(0, -950 * DT);
    } else if (this.ground) this.kick(-this.vx * 0.06, 0);
    this.phase += this.ground ? Math.abs(this.vx - (this.surf?.vx || 0)) * DT * 0.1 : DT * 9;

    // Integración con forma: velocidad, contacto y vuelta a la figura
    const { P, V, Q } = this, h = DT / SUB, soft = 0.2 + 0.3 * (1 - r.soft), max = 1500;
    for (let s = 0; s < SUB; s++) {
      const X = this.tmp || (this.tmp = new Float64Array(N * 2)); X.set(P);
      for (let i = 0; i < N * 2; i++) { V[i] = Math.max(-max, Math.min(max, V[i])); P[i] += V[i] * h; }
      let x = 0, y = 0; for (let i = 0; i < N * 2; i += 2) { x += P[i]; y += P[i + 1]; } x /= N; y /= N;
      let sn = 0, c = 0; for (let i = 0; i < N * 2; i += 2) { const dx = P[i] - x, dy = P[i + 1] - y; c += dx * Q[i] + dy * Q[i + 1]; sn += dy * Q[i] - dx * Q[i + 1]; }
      const m = Math.hypot(sn, c) || 1; c /= m; sn /= m;
      for (let i = 0; i < N * 2; i += 2) { P[i] += (x + Q[i] * c - Q[i + 1] * sn - P[i]) * soft; P[i + 1] += (y + Q[i] * sn + Q[i + 1] * c - P[i + 1]) * soft; }
      this.x = x; this.y = y; if (!this.out) w.touch(this, X, h);
      for (let i = 0; i < N * 2; i++) V[i] = (P[i] - X[i]) / h * 0.9985;
    }
    this.read();
    if (!(Math.abs(this.x) < 1e5 && Math.abs(this.y) < 1e5)) this.put(0, -200); // nunca debería pasar, pero un cuerpo roto no puede romper la partida
  }
  // Empuja una partícula fuera de una superficie, con rozamiento y sin convertir la corrección en un disparo
  push(i, nx, ny, d, mu, X) {
    const P = this.P, k = Math.min(d, 5), i1 = i + 1; P[i] += nx * k; P[i1] += ny * k; if (d > k) { const e = Math.min(d - k, 9); P[i] += nx * e; P[i1] += ny * e; X[i] += nx * e; X[i1] += ny * e; }
    const tx = -ny, ty = nx, vt = (P[i] - X[i]) * tx + (P[i1] - X[i1]) * ty; P[i] -= vt * tx * mu; P[i1] -= vt * ty * mu; if (ny < -0.5) this.belly = true;
  }
  inside(px, py) { const P = this.P; let r = false; for (let i = 0, j = N * 2 - 2; i < N * 2; j = i, i += 2) if ((P[i + 1] > py) !== (P[j + 1] > py) && px < (P[j] - P[i]) * (py - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) r = !r; return r; }

  flags() { return (this.face < 0 ? F.left : 0) | (this.ground ? F.ground : 0) | (this.stun > 0 ? F.stun : 0) | (this.act > 0 ? F.act : 0) | (this.inv > 0 ? F.inv : 0) | (this.brace ? F.brace : 0) | (this.out ? F.out : 0) | (this.done ? F.done : 0) | (this.glide ? F.glide : 0); }
  tuple(ack) { return [this.id, Math.round(this.x * 10), Math.round(this.y * 10), Math.round(this.a * 1000), Math.round(this.vx), Math.round(this.vy), Math.round(this.w * 100), this.flags(), Math.round(this.score), ack | 0]; }
}

// Dos cuerpos que se tocan se apartan según su masa
export function collide(A, C) {
  const reach = A.rig.rad + C.rig.rad + 14; if (Math.abs(A.x - C.x) > reach || Math.abs(A.y - C.y) > reach) return 0;
  let n = 0; const ma = A.rig.mass * (A.brace ? 2.6 : 1), mc = C.rig.mass * (C.brace ? 2.6 : 1);
  for (const [a, c, wa] of [[A, C, mc / (ma + mc)], [C, A, ma / (ma + mc)]]) {
    const P = a.P, S = c.P;
    for (let i = 0; i < N * 2; i += 2) {
      const x = P[i], y = P[i + 1]; if (Math.hypot(x - c.x, y - c.y) > c.rig.rad + 16 || !c.inside(x, y)) continue;
      let bd = 1e9, bi = 0, nx = 0, ny = 0;
      for (let j = 0, k = N * 2 - 2; j < N * 2; k = j, j += 2) { const ex = S[j] - S[k], ey = S[j + 1] - S[k + 1], l = Math.hypot(ex, ey) || 1, d = Math.abs((x - S[k]) * ey - (y - S[k + 1]) * ex) / l; if (d < bd) { bd = d; bi = k; nx = ey / l; ny = -ex / l; } }
      const d = Math.min(bd, 7), j = (bi + 2) % (N * 2); n++;
      P[i] += nx * d * wa; P[i + 1] += ny * d * wa; const v = d * (1 - wa) * 0.7; S[bi] -= nx * v; S[bi + 1] -= ny * v; S[j] -= nx * v; S[j + 1] -= ny * v;
      // Reparto de velocidad normal: empujón blando entre los dos
      const rv = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny; if (rv < 0) { const q = -rv * 0.16; a.kick(nx * q * wa, ny * q * wa); c.kick(-nx * q * (1 - wa), -ny * q * (1 - wa)); }
    }
  }
  return n;
}
