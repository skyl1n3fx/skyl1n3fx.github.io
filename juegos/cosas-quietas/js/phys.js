// Física pura y repetible: el mismo paso corre en el anfitrión y en el navegador de cada jugador.
export const STEP = 1 / 60, GRAV = 17, DASH_T = 0.42, DASH_CD = 5, DASH_V = 8.6;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const newBody = (x = 0, y = 0, z = 0) => ({ x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, dt: 0, cd: 0, gr: 1, r: 0.22, h: 0.7, sp: 4.4, jv: 7.05, slow: 1, lock: 0, still: 0 });
const hit = (b, k) => b.x + b.r > k[0] && b.x - b.r < k[3] && b.z + b.r > k[2] && b.z - b.r < k[5] && b.y + b.h > k[1] && b.y < k[4];
export const fits = (b, boxes) => { for (const k of boxes) if (hit(b, k) && k[4] - b.y > 0.02) return false; return true; };

// Mueve un cilindro (tratado como caja) entre cajas fijas [x0,y0,z0,x1,y1,z1]. Sube escalones bajos.
export function slide(b, dx, dy, dz, boxes, up = 0.3) {
  let hits = 0;
  for (let a = 0; a < 2; a++) {
    const d = a ? dz : dx; if (!d) continue; if (a) b.z += d; else b.x += d;
    for (const k of boxes) {
      if (!hit(b, k)) continue; const rise = k[4] - b.y;
      if (rise <= 0.001) continue;
      if (rise <= up && b.gr) { const y = b.y; b.y = k[4]; let free = true; for (const q of boxes) if (q !== k && hit(b, q)) { free = false; break; } if (free) continue; b.y = y; }
      if (a) b.z = d > 0 ? k[2] - b.r - 1e-4 : k[5] + b.r + 1e-4; else b.x = d > 0 ? k[0] - b.r - 1e-4 : k[3] + b.r + 1e-4; hits |= a ? 2 : 1;
    }
  }
  b.y += dy; let gr = 0;
  for (const k of boxes) if (hit(b, k)) { if (dy <= 0) { b.y = k[4]; gr = 1; } else { b.y = k[1] - b.h - 1e-4; b.vy = 0; } }
  if (b.y <= 0) { b.y = 0; gr = 1; }
  b.gr = gr; return hits;
}

// Un paso de 1/60 s. i = { mx, mz, yaw, jump, dash }
export function step(b, i, boxes) {
  const h = STEP; let mx = i.mx, mz = i.mz; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  if (b.cd > 0) b.cd = Math.max(0, b.cd - h);
  let dashed = false;
  if (b.lock || b.still) { mx = mz = 0; } else {
    b.yaw = i.yaw;
    if (i.dash && b.cd <= 0) { b.dt = DASH_T; b.cd = DASH_CD; dashed = true; const n = Math.hypot(mx, mz), dx = n > 0.1 ? mx / n : Math.sin(b.yaw), dz = n > 0.1 ? mz / n : Math.cos(b.yaw); b.vx = dx * DASH_V; b.vz = dz * DASH_V; }
    if (i.jump && b.gr) { b.vy = b.jv; b.gr = 0; }
  }
  if (b.dt > 0) { b.dt -= h; } else { const v = b.sp * b.slow, k = Math.min(1, h * (b.gr ? 15 : 5)); b.vx += (mx * v - b.vx) * k; b.vz += (mz * v - b.vz) * k; if (Math.abs(b.vx) + Math.abs(b.vz) < 0.01) b.vx = b.vz = 0; }
  b.vy -= GRAV * h; if (b.vy < -14) b.vy = -14;
  const s = slide(b, b.vx * h, b.vy * h, b.vz * h, boxes); if (s & 1) b.vx = 0; if (s & 2) b.vz = 0; if (b.gr && b.vy < 0) b.vy = 0;
  return dashed;
}

// ¿Corta algún obstáculo alto el segmento a-b?
export function blocked(ax, ay, az, bx, by, bz, boxes) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  for (const k of boxes) {
    let t0 = 0, t1 = 1;
    for (const [o, d, lo, hi] of [[ax, dx, k[0], k[3]], [ay, dy, k[1], k[4]], [az, dz, k[2], k[5]]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { t1 = -1; break; } continue; } const p = (lo - o) / d, q = (hi - o) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
    if (t1 - t0 > 0.001 && t0 < 0.985) return true;
  }
  return false;
}
// Distancia libre desde o en dirección d (unitaria), para que la cámara no atraviese muebles
export function free(ox, oy, oz, dx, dy, dz, max, boxes, pad = 0.14) {
  let best = max;
  for (const k of boxes) {
    let t0 = 0, t1 = best, out = false;
    for (const [o, d, lo, hi] of [[ox, dx, k[0] - pad, k[3] + pad], [oy, dy, k[1] - pad, k[4] + pad], [oz, dz, k[2] - pad, k[5] + pad]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { out = true; break; } continue; } const p = (lo - o) / d, q = (hi - o) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
    if (!out && t0 < t1 && t0 > 0) best = t0;
  }
  return best;
}
