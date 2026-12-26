// Todoterreno: física de coche de juguete, choques y tiro. Sin dependencias: lo usan quien conduce, el árbitro y las pruebas.
// Se apoya en dos ejes. Cada eje es un círculo con su propia altura, así sube rampas, cabecea y salta.
export const AXLE = 1.2, R = 1.05, HALF_W = 1.05, HALF_L = 2.15, CAR_HP = 380, TOP = 18, CLIMB = 0.4, SEATS = [{ x: -0.42, y: 0.5, z: 0.12 }, { x: 0, y: 0.92, z: 1.2 }];
export const TURRET = { name: 'Ametralladora', dmg: 17, head: 1.5, delay: 0.105, spread: 0.011, near: 35, far: 80, min: 0.5, pellets: 1 };
export const W_TURRET = 20, W_RAM = 21, W_WRECK = 22; // causas de baja que no son armas de mano
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const axle = (c, k, yaw = c.yaw) => ({ x: c.x - Math.sin(yaw) * AXLE * k, z: c.z - Math.cos(yaw) * AXLE * k });

export const newCar = (i, pad) => ({ i, tm: pad.tm, pad, x: pad.x, y: pad.y, z: pad.z, yaw: pad.yaw, pitch: 0, vx: 0, vz: 0, speed: 0, fy: pad.y, ry: pad.y, fv: 0, rv: 0, steer: 0, hp: CAR_HP, alive: true, life: 1, load: false, seats: [0, 0], bump: 0, land: 0 });

// ¿Qué sólido estorba a un eje? Lo que no levanta más de 40 cm se sube
const stops = (b, x, y, z, r) => b.y1 > y + CLIMB && b.y0 < y + 1.8 && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1;
function push(b, x, z, r) { // cuánto y hacia dónde hay que sacar el círculo de la caja
  const px = clamp(x, b.x0, b.x1), pz = clamp(z, b.z0, b.z1), dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
  if (d >= r) return null; if (d > 1e-6) return { nx: dx / d, nz: dz / d, p: r - d };
  const q = [[x - b.x0, -1, 0], [b.x1 - x, 1, 0], [z - b.z0, 0, -1], [b.z1 - z, 0, 1]].sort((m, n) => m[0] - n[0])[0]; return { nx: q[1], nz: q[2], p: q[0] + r };
}
export function blocked(W, c, slack = 0) { // ¿está metido en algo?
  const dy = Math.sin(c.pitch) * AXLE;
  for (const k of [1, -1]) { const a = axle(c, k), y = c.y + dy * k + slack; for (const b of W.solids) if (stops(b, a.x, y, a.z, R - slack)) { const h = push(b, a.x, a.z, R - slack); if (h && h.p > 0.02) return true; } }
  return false;
}

// Avanza el coche. inp: { t: acelerar -1..1, s: girar -1..1, hb: freno de mano }. others: los demás coches
export function drive(W, c, inp, dt, others = []) {
  c.bump = 0; c.land = 0; const yaw0 = c.yaw; const top = c.load ? TOP * 0.8 : TOP, down = c.fy - c.ff < 0.08 || c.ry - c.rf < 0.08 || c.ff === undefined;
  let sx = -Math.sin(c.yaw), sz = -Math.cos(c.yaw), f = c.vx * sx + c.vz * sz, l = -c.vx * sz + c.vz * sx; // velocidad hacia delante y de costado
  c.steer += (clamp(inp.s, -1, 1) - c.steer) * Math.min(1, dt * 9); const t = clamp(inp.t, -1, 1);
  if (down) {
    if (t > 0) f += (f < 0 ? 34 : 20 * Math.max(0, 1 - (f / top) ** 2)) * t * dt; else if (t < 0) f += (f > 0.5 ? 34 : 13 * Math.max(0, 1 + f / 8)) * t * dt; else f *= Math.exp(-dt * 1.1);
    if (f > top) f += (top - f) * Math.min(1, dt * 3); if (inp.hb) f -= Math.sign(f) * Math.min(Math.abs(f), 11 * dt);
    c.yaw -= c.steer * f / (3.1 + 0.34 * Math.abs(f)) * (inp.hb ? 1.45 : 1) * dt; l *= Math.exp(-dt * (inp.hb ? 1.7 : 8.5));
    const nx = -Math.sin(c.yaw), nz = -Math.cos(c.yaw), keep = Math.min(1, dt * (inp.hb ? 0.5 : 5)); // parte del impulso sigue a las ruedas: gira sin quedarse sin fuelle
    c.vx = sx * f - sz * l; c.vz = sz * f + sx * l; const v = Math.hypot(c.vx, c.vz) * Math.sign(f || 1); c.vx += (nx * v - c.vx) * keep; c.vz += (nz * v - c.vz) * keep;
  }
  const n = Math.max(1, Math.ceil(Math.hypot(c.vx, c.vz) * dt / 0.22)), s = dt / n;
  for (let i = 0; i < n; i++) {
    const ox = c.x, oz = c.z, oy = i ? c.yaw : yaw0; c.x += c.vx * s; c.z += c.vz * s; let hit = false;
    for (let it = 0; it < 4; it++) {
      hit = false;
      for (const k of [1, -1]) {
        const y = k > 0 ? c.fy : c.ry;
        for (const b of W.solids) { const a = axle(c, k); if (!stops(b, a.x, y, a.z, R)) continue; const h = push(b, a.x, a.z, R); if (h && h.p > 1e-4) { hit = true; shove(c, h, k); } }
      }
      for (const o of others) if (o !== c && o.alive && Math.abs(o.y - c.y) < 1.6) for (const k of [1, -1]) for (const q of [1, -1]) { const a = axle(c, k), b = axle(o, q), dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 1e-3; if (d < R * 2) { hit = true; shove(c, { nx: dx / d, nz: dz / d, p: Math.min(0.25, R * 2 - d) }, k, true); } }
      if (!hit) break;
    }
    if (hit && blocked(W, { x: c.x, y: (c.fy + c.ry) / 2, z: c.z, yaw: c.yaw, pitch: Math.atan2(c.fy - c.ry, AXLE * 2) }, 0.02)) { c.x = ox; c.z = oz; c.yaw = oy; c.vx *= -0.1; c.vz *= -0.1; }
    for (const k of [1, -1]) { // suelo, rampas y saltos
      const Y = k > 0 ? 'fy' : 'ry', V = k > 0 ? 'fv' : 'rv', a = axle(c, k), g = W.floor(a.x, c[Y] + CLIMB, a.z, R); c[k > 0 ? 'ff' : 'rf'] = g;
      if (c[Y] < g - 1e-4) { const d = (g - c[Y]) * Math.min(1, s * 26); c[Y] += d; c[V] += (Math.min(6.5, d / s) - c[V]) * Math.min(1, s * 14); }
      else { c[V] -= 22 * s; c[Y] += c[V] * s; if (c[Y] <= g) { if (c[V] < -4) c.land = Math.max(c.land, -c[V]); c[Y] = g; c[V] = Math.max(0, c[V]); } }
    }
  }
  c.y = (c.fy + c.ry) / 2; c.pitch = Math.atan2(c.fy - c.ry, AXLE * 2); c.speed = Math.hypot(c.vx, c.vz); c.yaw = Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw));
}
function shove(c, h, k, soft) {
  const vn = c.vx * h.nx + c.vz * h.nz; if (vn < 0) { const e = soft ? 0.75 : 1.18; c.vx -= h.nx * vn * e; c.vz -= h.nz * vn * e; c.bump = Math.max(c.bump, -vn); }
  c.x += h.nx * h.p; c.z += h.nz * h.p; const side = h.nx * Math.cos(c.yaw) - h.nz * Math.sin(c.yaw); c.yaw -= k * side * h.p * 0.35; // el morro resbala por el muro
}

export function seatPos(c, i) {
  const S = SEATS[i], s = Math.sin(c.yaw), k = Math.cos(c.yaw); return { x: c.x + k * S.x + s * S.z, y: c.y + S.y - Math.sin(c.pitch) * S.z, z: c.z - s * S.x + k * S.z };
}
const local = (c, x, z) => { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw); return [dx * k - dz * s, dx * s + dz * k]; };
export function rayCar(o, d, c, maxT) { // rayo contra la carrocería
  const [ox, oz] = local(c, o.x, o.z), s = Math.sin(c.yaw), k = Math.cos(c.yaw), dx = d.x * k - d.z * s, dz = d.x * s + d.z * k; let a = 0, b = maxT;
  for (const [p, q, lo, hi] of [[ox, dx, -HALF_W, HALF_W], [o.y - c.y, d.y, 0.25, 1.2], [oz, dz, -HALF_L, HALF_L]]) { if (Math.abs(q) < 1e-9) { if (p < lo || p > hi) return null; continue; } let u = (lo - p) / q, v = (hi - p) / q; if (u > v) [u, v] = [v, u]; a = Math.max(a, u); b = Math.min(b, v); if (a > b) return null; }
  return a > 0 ? a : null;
}
export function touching(c, p, pad = 0.35) { const [x, z] = local(c, p.x, p.z); return Math.abs(x) < HALF_W + pad && Math.abs(z) < HALF_L + pad && p.y < c.y + 1.3 && p.y + 1.7 > c.y; }
export const near = (c, p) => { const [x, z] = local(c, p.x, p.z); return Math.abs(p.y - c.y) < 1.8 ? Math.hypot(Math.max(0, Math.abs(x) - HALF_W), Math.max(0, Math.abs(z) - HALF_L)) : 99; };
export function aside(W, c, p) { // quien va a pie no atraviesa la carrocería
  if (!touching(c, p, 0.4)) return false; const [x, z] = local(c, p.x, p.z), ex = HALF_W + 0.41 - Math.abs(x), ez = HALF_L + 0.41 - Math.abs(z), s = Math.sin(c.yaw), k = Math.cos(c.yaw), g = Math.sign;
  for (const [u, v] of ex < ez ? [[ex * g(x || 1), 0], [0, ez * g(z || 1)]] : [[0, ez * g(z || 1)], [ex * g(x || 1), 0]]) { const X = p.x + u * k + v * s, Z = p.z - u * s + v * k; if (!W.overlap(X, p.y + 0.02, Z, 0.4, 1.7)) { p.x = X; p.z = Z; return true; } }
  return false;
}
export function getOff(W, c) { // un sitio libre junto al coche
  const s = Math.sin(c.yaw), k = Math.cos(c.yaw);
  for (const [u, v] of [[-1.75, 0], [1.75, 0], [-1.75, 1.6], [1.75, 1.6], [0, 2.9], [0, -2.9], [-2.6, 0], [2.6, 0]]) { const x = c.x + u * k + v * s, z = c.z - u * s + v * k, y = W.floor(x, c.y + 0.6, z, 0.4); if (!W.overlap(x, y + 0.02, z, 0.42, 1.8) && W.clear({ x: c.x, y: c.y + 1.4, z: c.z }, { x, y: y + 1.4, z })) return { x, y, z }; }
  return null;
}

// ---------- Rutas para vehículos: rejilla de 2 m con holgura ----------
const G = 2, fits = (W, x, z, r) => !W.solids.some(b => b.y1 > 0.3 && b.y0 < 2 && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && Math.hypot(x - clamp(x, b.x0, b.x1), z - clamp(z, b.z0, b.z1)) < r);
export function roads(W) {
  if (W.roads) return W.roads; const n = Math.floor(W.half * 2 / G), ok = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) ok[i] = fits(W, (i % n + 0.5) * G - W.half, (Math.floor(i / n) + 0.5) * G - W.half, 1.75) ? 1 : 0;
  return (W.roads = { n, ok });
}
const straight = (W, a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z), k = Math.ceil(l / 0.7); for (let i = 1; i <= k; i++) if (!fits(W, a.x + (b.x - a.x) * i / k, a.z + (b.z - a.z) * i / k, 1.4)) return false; return true; };
export function carPath(W, from, to) {
  if (straight(W, from, to)) return [to]; const { n, ok } = roads(W), cell = p => { const cx = clamp(Math.floor((p.x + W.half) / G), 0, n - 1), cz = clamp(Math.floor((p.z + W.half) / G), 0, n - 1); let b = -1, bd = 1e9; for (let r = 0; r < 6 && b < 0; r++) for (let x = Math.max(0, cx - r); x <= Math.min(n - 1, cx + r); x++) for (let z = Math.max(0, cz - r); z <= Math.min(n - 1, cz + r); z++) if (ok[z * n + x]) { const d = Math.hypot(x - cx, z - cz); if (d < bd) { bd = d; b = z * n + x; } } return b; };
  const a = cell(from), z = cell(to); if (a < 0 || z < 0) return []; const zx = z % n, zz = Math.floor(z / n), cost = new Float32Array(n * n).fill(1e9), prev = new Int32Array(n * n).fill(-1), done = new Uint8Array(n * n), open = [[0, a]]; cost[a] = 0;
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const i = open[bi][1]; open[bi] = open[open.length - 1]; open.pop(); if (i === z) break; if (done[i]) continue; done[i] = 1; const x = i % n, y = Math.floor(i / n);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const X = x + dx, Y = y + dy, j = Y * n + X; if ((!dx && !dy) || X < 0 || Y < 0 || X >= n || Y >= n || !ok[j] || (dx && dy && !(ok[y * n + X] && ok[Y * n + x]))) continue; const c = cost[i] + (dx && dy ? 1.414 : 1); if (c < cost[j] - 1e-4) { cost[j] = c; prev[j] = i; open.push([c + Math.hypot(X - zx, Y - zz), j]); } }
  }
  if (prev[z] < 0 && z !== a) return []; const raw = [to]; for (let k = z; k >= 0; k = prev[k]) raw.push({ x: (k % n + 0.5) * G - W.half, z: (Math.floor(k / n) + 0.5) * G - W.half }); raw.reverse();
  const out = []; let at = from; for (let i = 0; i < raw.length;) { let j = Math.min(raw.length - 1, i + 14); while (j > i && !straight(W, at, raw[j])) j--; at = raw[j]; out.push(at); i = j + 1; } return out;
}
