// Física de la bola: paso fijo, esfera contra triángulos y cuerpos móviles que dependen solo del reloj.
// La usan igual el anfitrión, la predicción del invitado, la línea de puntería y los bots.
import { R, CUP_R, clamp } from './geom.js';
export const HZ = 120, DT = 1 / HZ, G = 12, VMAX = 9.6, V_HOLE = 4.6;
export const newBall = (p, c = 0) => ({ x: p[0], y: p[1], z: p[2], vx: 0, vy: 0, vz: 0, still: 0, rest: true, holed: false, heavy: 0, sx: p[0], sy: p[1], sz: p[2], ground: true, tp: 0, deep: 0, air: 0, fell: 0, run: 0, ev: 0, evp: 0, c });
export const copy = (a, b) => Object.assign(a, b);
const o1 = new Float64Array(6), C = { px: 0, py: 0, pz: 0, nx: 0, ny: 0, nz: 0, d: 0 };
// Sucesos del último paso, para el sonido y las chispas
export const EV = { wall: 1, floor: 2, cup: 4, portal: 8, fall: 16, mover: 32, lip: 64, boost: 128 };

function matrix(m, k, slot) { // 0-8 rotación, 9-11 posición
  const P = m.P[slot]; m.k[slot] = k; m.pose(k * DT, o1); const a = Math.cos(o1[3]), b = Math.sin(o1[3]), c = Math.cos(o1[4]), d = Math.sin(o1[4]), e = Math.cos(o1[5]), f = Math.sin(o1[5]);
  P[0] = c * e + d * b * f; P[1] = d * b * e - c * f; P[2] = d * a; P[3] = a * f; P[4] = a * e; P[5] = -b; P[6] = c * b * f - d * e; P[7] = d * f + c * b * e; P[8] = c * a; P[9] = o1[0]; P[10] = o1[1]; P[11] = o1[2]; return P;
}
const pose = (m, k) => (m.fixed ? (m.k[0] === 0 ? m.P[0] : matrix(m, 0, 0)) : m.k[0] === k ? m.P[0] : m.k[1] === k ? m.P[1] : matrix(m, k, k & 1));

// Punto más cercano del triángulo (Ericson); deja en C la normal y la distancia si toca
function touch(t, x, y, z, r) {
  const px = x - t.ax, py = y - t.ay, pz = z - t.az, pd = px * t.nx + py * t.ny + pz * t.nz; if (pd > r || pd < -r) return false;
  const d1 = t.ex * px + t.ey * py + t.ez * pz, d2 = t.fx * px + t.fy * py + t.fz * pz, d00 = t.ex * t.ex + t.ey * t.ey + t.ez * t.ez, d01 = t.ex * t.fx + t.ey * t.fy + t.ez * t.fz, d11 = t.fx * t.fx + t.fy * t.fy + t.fz * t.fz;
  const d3 = d1 - d00, d4 = d2 - d01, d5 = d1 - d01, d6 = d2 - d11; let u, v;
  if (d1 <= 0 && d2 <= 0) { u = 0; v = 0; } else if (d3 >= 0 && d4 <= d3) { u = 1; v = 0; } else if (d6 >= 0 && d5 <= d6) { u = 0; v = 1; }
  else {
    const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) { u = d1 / (d1 - d3); v = 0; } else if (vb <= 0 && d2 >= 0 && d6 <= 0) { u = 0; v = d2 / (d2 - d6); } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { v = (d4 - d3) / (d4 - d3 + d5 - d6); u = 1 - v; } else { const s = 1 / (va + vb + vc); u = vb * s; v = vc * s; }
  }
  let nx = px - t.ex * u - t.fx * v, ny = py - t.ey * u - t.fy * v, nz = pz - t.ez * u - t.fz * v; const l = Math.hypot(nx, ny, nz); if (l >= r) return false;
  if (l < 1e-7) { nx = t.nx; ny = t.ny; nz = t.nz; C.nx = nx; C.ny = ny; C.nz = nz; } else { C.nx = nx / l; C.ny = ny / l; C.nz = nz / l; } C.d = l; return true;
}
// Parte de un cuerpo en su propio sistema: devuelve la distancia (negativa si está dentro) y la normal local en C
function part(p, x, y, z) {
  x -= p.at[0]; y -= p.at[1]; z -= p.at[2]; let ca = 1, sa = 0; if (p.ry) { ca = Math.cos(p.ry); sa = Math.sin(p.ry); const X = x * ca - z * sa; z = x * sa + z * ca; x = X; }
  let nx, ny, nz, d;
  if (p.s === 'box') {
    const [a, b, c] = p.h, qx = clamp(x, -a, a), qy = clamp(y, -b, b), qz = clamp(z, -c, c); nx = x - qx; ny = y - qy; nz = z - qz; d = Math.hypot(nx, ny, nz);
    if (d > 1e-9) { nx /= d; ny /= d; nz /= d; } else { const ex = a - Math.abs(x), ey = b - Math.abs(y), ez = c - Math.abs(z); nx = ny = nz = 0; if (ex < ey && ex < ez) { nx = Math.sign(x) || 1; d = -ex; } else if (ez < ey) { nz = Math.sign(z) || 1; d = -ez; } else { ny = Math.sign(y) || 1; d = -ey; } }
  } else if (p.s === 'cyl') {
    const h = Math.hypot(x, z), f = h > p.r ? p.r / h : 1, qy = clamp(y, -p.hy, p.hy); nx = x - x * f; ny = y - qy; nz = z - z * f; d = Math.hypot(nx, ny, nz);
    if (d > 1e-9) { nx /= d; ny /= d; nz /= d; } else { const er = p.r - h, ey = p.hy - Math.abs(y); if (er < ey) { nx = h ? x / h : 1; ny = 0; nz = h ? z / h : 0; d = -er; } else { nx = nz = 0; ny = Math.sign(y) || 1; d = -ey; } }
  } else if (p.s === 'cap') {
    const a = p.a, b = p.b, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], k = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); nx = x - a[0] - dx * k; ny = y - a[1] - dy * k; nz = z - a[2] - dz * k; const l = Math.hypot(nx, ny, nz) || 1e-9; nx /= l; ny /= l; nz /= l; d = l - p.r;
  } else { const l = Math.hypot(x, y, z) || 1e-9; nx = x / l; ny = y / l; nz = z / l; d = l - p.r; }
  if (p.ry) { const X = nx * ca + nz * sa; nz = -nx * sa + nz * ca; nx = X; } C.nx = nx; C.ny = ny; C.nz = nz; return d;
}

function bounce(b, nx, ny, nz, sx, sy, sz, e, isWall) {
  const vn = (b.vx - sx) * nx + (b.vy - sy) * ny + (b.vz - sz) * nz; if (vn >= 0) return 0;
  const k = -(1 + (vn < -(isWall ? 0.25 : 1.5) ? e : 0)) * vn; b.vx += nx * k; b.vy += ny * k; b.vz += nz * k; return -vn;
}

// Avanza una bola del instante k al k+1. pull: aceleración extra [ax, az] (imanes)
export function step(b, c, k, pull) {
  b.ev = 0; if (b.holed) return b;
  if (b.heavy > 0) b.heavy--; b.run = b.rest ? 0 : b.run + 1;
  let ax = 0, az = 0; for (const w of c.wells) { const dx = w.x - b.x, dz = w.z - b.z, d = Math.hypot(dx, dz); if (d < w.r && d > 0.05 && b.y < w.y + 1.5) { const g = w.g * (1 - d / w.r) / d; ax += dx * g; az += dz * g; } }
  if (pull) { ax += pull[0]; az += pull[1]; }
  b.vx += ax * DT; b.vy -= G * DT; b.vz += az * DT; const sp0 = Math.hypot(b.vx, b.vy, b.vz); if (sp0 > 13) { const f = 13 / sp0; b.vx *= f; b.vy *= f; b.vz *= f; }
  b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
  // Contactos: siempre el más profundo primero, así las uniones entre triángulos no dan saltos
  const list = c.near(b.x, b.z); let gx = 0, gy = 0, gz = 0, gnx = 0, gny = 0, gnz = 0, onMover = false, deep = 0; b.ground = false;
  for (let it = 0; it < 6; it++) {
    let bd = R - 1e-5, nx = 0, ny = 0, nz = 0, m = null, mat = 0;
    if (list) for (let i = 0; i < list.length; i++) { const t = list[i]; if (b.y < t.lo || b.y > t.hi) continue; if (touch(t, b.x, b.y, b.z, bd)) { bd = C.d; nx = C.nx; ny = C.ny; nz = C.nz; mat = t.mat; } }
    let px = 0, py = 0, pz = 0, cur = null;
    for (const q of c.movers) {
      const P = pose(q, q.fixed ? 0 : k + 1), dx = b.x - P[9], dy = b.y - P[10], dz = b.z - P[11], rr = q.rad + R; if (dx * dx + dy * dy + dz * dz > rr * rr) continue;
      const lx = P[0] * dx + P[3] * dy + P[6] * dz, ly = P[1] * dx + P[4] * dy + P[7] * dz, lz = P[2] * dx + P[5] * dy + P[8] * dz;
      for (const pt of q.parts) { const d = part(pt, lx, ly, lz); if (d < bd) { bd = d; const a = C.nx, e = C.ny, f = C.nz; nx = P[0] * a + P[1] * e + P[2] * f; ny = P[3] * a + P[4] * e + P[5] * f; nz = P[6] * a + P[7] * e + P[8] * f; m = q; cur = P; px = lx - a * d; py = ly - e * d; pz = lz - f * d; } }
    }
    if (!nx && !ny && !nz) break;
    const pen = R - bd; deep = Math.max(deep, pen); b.x += nx * pen; b.y += ny * pen; b.z += nz * pen; let sx = 0, sy = 0, sz = 0;
    if (m && !m.fixed) { const Q = pose(m, k), wx = cur[0] * px + cur[1] * py + cur[2] * pz + cur[9], wy = cur[3] * px + cur[4] * py + cur[5] * pz + cur[10], wz = cur[6] * px + cur[7] * py + cur[8] * pz + cur[11]; sx = (wx - Q[0] * px - Q[1] * py - Q[2] * pz - Q[9]) * HZ; sy = (wy - Q[3] * px - Q[4] * py - Q[5] * pz - Q[10]) * HZ; sz = (wz - Q[6] * px - Q[7] * py - Q[8] * pz - Q[11]) * HZ; }
    const wall = ny < 0.55, hit = bounce(b, nx, ny, nz, sx, sy, sz, m ? m.bounce : wall ? 0.74 : 0.32, wall);
    if (hit > 0.5 && wall) { b.ev |= m ? EV.mover : EV.wall; b.evp = hit; } else if (hit > 1.2) { b.ev |= EV.floor; b.evp = hit; }
    if (ny > 0.5) { b.ground = true; gx = sx; gy = sy; gz = sz; gnx = nx; gny = ny; gnz = nz; onMover = !!m && !m.fixed; }
    if (pen < 1e-5) break;
  }
  b.deep = deep > R * 0.7 ? b.deep + 1 : 0;
  // Rodadura
  let drag = 1.55, zone = null; if (b.ground) for (const z of c.zones) if (b.x > z.x0 && b.x < z.x1 && b.z > z.z0 && b.z < z.z1) zone = z;
  if (b.ground) {
    if (zone?.kind === 'boost') { b.vx += zone.dir[0] * 34 * DT; b.vz += zone.dir[1] * 34 * DT; const s = Math.hypot(b.vx, b.vz); if (s > 9.4) { b.vx *= 9.4 / s; b.vz *= 9.4 / s; } b.ev |= EV.boost; drag = 0; } else if (zone?.kind === 'sand') drag = 6.5;
    let rx = b.vx - gx, ry = b.vy - gy, rz = b.vz - gz; const vn = rx * gnx + ry * gny + rz * gnz; rx -= vn * gnx; ry -= vn * gny; rz -= vn * gnz; const s = Math.hypot(rx, ry, rz), dec = (drag + s * 0.16) * DT, f = s > dec ? dec / s : 1; b.vx -= rx * f; b.vy -= ry * f; b.vz -= rz * f;
    b.still = s < 0.1 ? b.still + 1 : 0; b.air = 0; b.rest = b.still > 10 && !(zone?.kind === 'boost'); if (b.rest && !onMover && gny > 0.97) { b.sx = b.x; b.sy = b.y; b.sz = b.z; }
  } else { b.air++; b.still = 0; b.rest = false; }
  for (const p of c.portals) { if (p.on && !p.on(k * DT)) continue; if (through(b, p.a, p.b, p)) break; if (p.two && through(b, p.b, p.a, p)) break; }
  // El hoyo
  const dx = c.cup[0] - b.x, dz = c.cup[2] - b.z, d = Math.hypot(dx, dz);
  if (d < CUP_R * 2 && Math.abs(b.y - R - c.cup[1]) < 0.16) {
    const s = Math.hypot(b.vx, b.vz);
    if (d < CUP_R && s < V_HOLE) { b.holed = true; b.rest = true; b.vx = b.vy = b.vz = 0; b.x = c.cup[0]; b.z = c.cup[2]; b.y = c.cup[1] - 0.12; b.ev |= EV.cup; return b; }
    if (d < CUP_R * 0.75 && b.ground) { b.vx *= 0.72; b.vz *= 0.72; b.vy = 1.5; b.ev |= EV.lip; } else if (s < 2.4 && d > 1e-3) { b.vx += dx / d * 7 * DT; b.vz += dz / d * 7 * DT; }
  }
  // Fuera del recorrido, atascada o rodando sin fin: vuelve al último sitio donde paró
  if (b.y < c.kill || b.deep > 40 || b.run > HZ * 14 || Math.abs(b.x) > 40 || Math.abs(b.z) > 40) { b.x = b.sx; b.y = b.sy + 0.02; b.z = b.sz; b.vx = b.vy = b.vz = 0; b.rest = true; b.run = b.deep = 0; b.fell++; b.ev |= EV.fall; }
  return b;
}
function through(b, a, o, p) {
  const nx = Math.sin(a.dir), nz = Math.cos(a.dir), dx = b.x - a.x, dz = b.z - a.z, d = dx * nx + dz * nz, u = dx * nz - dz * nx; if (d > R + 0.05 || d < -0.4 || Math.abs(u) > a.w / 2 - R * 0.4 || b.y < a.y || b.y > a.y + a.h) return false;
  const vn = b.vx * nx + b.vz * nz; if (vn > -0.05) return false; const vu = b.vx * nz - b.vz * nx, mx = Math.sin(o.dir), mz = Math.cos(o.dir), v = Math.max(p.min, -vn), U = -u * (o.w / a.w), W = -vu;
  b.x = o.x + mx * (R + 0.08) + mz * U; b.z = o.z + mz * (R + 0.08) - mx * U; b.y = o.y + Math.max(R, b.y - a.y); b.vx = mx * v + mz * W; b.vz = mz * v - mx * W; b.tp++; b.ev |= EV.portal; return true;
}

// Choque entre dos bolas; la pesada casi no se entera
export function collide(a, b) {
  if (a.holed || b.holed) return 0; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz); if (d >= R * 2 || d < 1e-6) return 0;
  const nx = dx / d, ny = dy / d, nz = dz / d, ma = a.heavy ? 6 : 1, mb = b.heavy ? 6 : 1, p = R * 2 - d, s = ma + mb; a.x -= nx * p * mb / s; a.z -= nz * p * mb / s; b.x += nx * p * ma / s; b.z += nz * p * ma / s;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz; if (vn >= 0) return 0; const j = -1.9 * vn / (1 / ma + 1 / mb);
  a.vx -= nx * j / ma; a.vz -= nz * j / ma; b.vx += nx * j / mb; b.vz += nz * j / mb; if (-vn > 0.15) { a.rest = b.rest = false; a.still = b.still = 0; } return -vn;
}
export const canShoot = b => !b.holed && b.rest;
export const shoot = (b, ang, pow) => { const v = 0.5 + (VMAX - 0.5) * pow; b.vx = Math.sin(ang) * v; b.vz = Math.cos(ang) * v; b.vy = 0; b.rest = false; b.still = 0; b.run = 0; };
export const hop = b => { b.vy = 4.6; const s = Math.hypot(b.vx, b.vz); if (s < 0.3) { b.vx = b.vz = 0; } b.rest = false; b.still = 0; b.run = 0; };
