// Conducción de una tina: empuje, corriente, agarre, derrape con turbo, saltos, muros y rescate.
// Lo usan igual el jugador local, los bots del anfitrión y las pruebas.
import { clamp } from './track.js';
export const VMAX = 27, VBOOST = 38, G = 27, R = 1.15, RIM = 1.0;
export const CHARGE = [0.75, 1.7, 2.9], BOOST = [0, 0.8, 1.5, 2.3];
export const level = ch => (ch >= CHARGE[2] ? 3 : ch >= CHARGE[1] ? 2 : ch >= CHARGE[0] ? 1 : 0);

export const newBoat = g => ({ x: g.x, y: g.y, z: g.z, vx: 0, vy: 0, vz: 0, yaw: g.yaw, wr: 0, s: g.s, d: 0, drift: 0, ch: 0, boost: 0, spin: 0, spun: 0, air: 0, resc: 0, wrong: 0, stuck: 0, dr: 0, drc: 0, pull: 0, px: 0, pz: 0, pf: 0, cut: -1, safe: g.s, h: g.y, ev: [], loc: {} });
export const place = (b, g) => Object.assign(b, newBoat(g));

export function hit(b, kind) { // golpe de un objeto
  if (b.resc > 0) return;
  b.drift = 0; b.ch = 0; b.boost = 0; b.spin = kind === 'jabon' ? 1.15 : 1.35; b.spun = b.spin;
  const k = kind === 'jabon' ? 0.55 : 0.25; b.vx *= k; b.vz *= k; b.vy = kind === 'jabon' ? 3 : 10;
}
export function give(b, t) { b.boost = Math.max(b.boost, t); }
export function rescue(b) { if (b.resc <= 0) { b.resc = 1.9; b.spin = b.boost = b.drift = b.ch = 0; b.ev.push({ k: 'rescate' }); } }

// inp: { steer -1..1 (derecha +), gas 0..1, brake 0..1, drift bool }
export function step(b, inp, dt, tr, t, bigs) {
  while (dt > 1e-6) { const h = Math.min(dt, 1 / 60); sub(b, inp, h, tr, t, bigs); dt -= h; t += h; }
}

function sub(b, inp, dt, tr, t, bigs) {
  const L = tr.locate(b.x, b.z, b.s, b.loc);
  if (b.resc > 0) { // un guante de goma la levanta y la deja en el centro
    b.resc -= dt; const g = tr.at(b.safe), k = 1 - Math.exp(-dt * 5);
    if (b.resc < 1.45) { b.x += (g.x - b.x) * k; b.z += (g.z - b.z) * k; b.y += (g.y + (b.resc > 0.35 ? 4.2 : 1.6) - b.y) * k; let a = Math.atan2(g.tx, g.tz) - b.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); b.yaw += a * k; b.s = g.s; }
    else b.y = Math.max(b.y - 6 * dt, g.y - 3);
    b.vx = b.vz = b.vy = b.wr = 0; b.wrong = b.stuck = 0; b.air = 0; return;
  }
  b.s = L.s; b.d = L.d; b.cut = L.cut;
  const water = tr.water(b.x, b.z, L, t, bigs), plate = tr.plateAt(b.x, b.z), on = plate > water && b.y > plate - 2.3, ground = on ? plate : water;
  const vg = clamp((ground - b.h) / dt, -14, 14); b.h = ground;
  const fly = b.y > ground + 0.3; let e;
  const spinning = b.spin > 0; if (spinning) b.spin = Math.max(0, b.spin - dt);
  const wasBoost = b.boost > 0; b.boost = Math.max(0, b.boost - dt);
  if (wasBoost && !b.boost) b.ev.push({ k: 'finturbo' });

  // Rumbo
  const sp = Math.hypot(b.vx, b.vz), fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
  const st = spinning ? 0 : clamp(inp.steer, -1, 1), gas = spinning ? 0 : clamp(inp.gas, 0, 1), br = spinning ? 0 : clamp(inp.brake, 0, 1);
  if (inp.drift && !b.drift && !spinning && sp > 12 && Math.abs(st) > 0.3 && !b.lock) { b.drift = Math.sign(st); b.ch = 0; b.lock = true; if (!fly) { b.vy = Math.max(b.vy, 4); b.y += 0.05; } b.ev.push({ k: 'salto' }); }
  if (!inp.drift) b.lock = false;
  if (b.drift && (!inp.drift || sp < 9)) { const l = inp.drift ? 0 : level(b.ch); b.drift = 0; b.ch = 0; if (l) { give(b, BOOST[l]); b.ev.push({ k: 'turbo', l }); } }
  let want = b.drift ? b.drift * (1.32 + 0.78 * st * b.drift) : st * 1.62; // positivo = derecha
  want *= clamp(sp / 9, 0, 1) * (fly ? 0.5 : 1); if (!b.drift && br > 0 && gas < 0.1 && b.vx * fx + b.vz * fz < 0) want = -want;
  b.wr += (want - b.wr) * (1 - Math.exp(-dt * (b.drift ? 7 : 9))); b.yaw -= b.wr * dt;
  if (b.drift && !fly) { const l0 = level(b.ch); b.ch += dt * (0.72 + 0.5 * Math.max(0, st * b.drift)); if (level(b.ch) > l0) b.ev.push({ k: 'carga', l: level(b.ch) }); }

  // Fuerzas respecto del agua en movimiento
  const wet = fly || on ? 0 : 1, cu = L.flow * wet; let ux = b.vx - L.tx * cu, uz = b.vz - L.tz * cu;
  let uf = ux * fx + uz * fz, ul = ux * -fz + uz * fx; 
  const boost = b.boost > 0, top = boost ? VBOOST - 5 : (VMAX - 5) * (0.7 + 0.3 * gas);
  if (!fly) {
    if (boost) uf += (62 * Math.max(0, 1 - uf / top)) * dt; else if (gas > 0) { if (uf < top) uf += 25 * gas * (1 - uf / top) * dt * 1.35; else uf -= (uf - top) * 1.6 * dt; }
    if (br > 0 && !boost) uf -= (uf > 0 ? 34 : 13 * Math.max(0, 1 + uf / 9)) * br * dt;
    if (gas < 0.05 && br < 0.05 && !boost) uf *= Math.exp(-dt * 0.75);
    const u0 = Math.hypot(uf, ul); ul *= Math.exp(-dt * (spinning ? 0.9 : b.drift ? 2.1 : 5.2));
    if (!spinning && uf > 8 && br < 0.1) { const k = Math.hypot(uf, ul); uf *= Math.max(1, u0 * (1 - dt * (b.drift ? 0.12 : 0.3)) / k); } // girar redirige la velocidad, no la mata
    if (spinning) uf *= Math.exp(-dt * 0.8);
  }
  b.vx = L.tx * cu + fx * uf - fz * ul; b.vz = L.tz * cu + fz * uf + fx * ul;
  if (wet) { // las olas empujan cuesta abajo
    const E = 0.8, gx = (tr.water(b.x + E, b.z, L, t, NONE) - tr.water(b.x - E, b.z, L, t, NONE)) / (2 * E), gz = (tr.water(b.x, b.z + E, L, t, NONE) - tr.water(b.x, b.z - E, L, t, NONE)) / (2 * E);
    b.vx -= gx * 7 * dt; b.vz -= gz * 7 * dt;
  }
  if (b.pull > 0) { b.pull -= dt; const dx = b.px - b.x, dz = b.pz - b.z, l = Math.hypot(dx, dz) || 1; if (l > 3) { b.vx += dx / l * b.pf * dt; b.vz += dz / l * b.pf * dt; } }
  const cap = VBOOST + 12, v = Math.hypot(b.vx, b.vz); if (v > cap) { b.vx *= cap / v; b.vz *= cap / v; }

  // Vertical: flota con muelle y amortiguador; si el agua cae más rápido que la gravedad, vuela
  if (b.y < ground) { const p = ground - b.y, rel = b.vy - vg; if (b.air > 0.28) { b.ev.push({ k: 'cae', v: -rel }); if (b.air > 0.85 && !spinning) { give(b, 0.7); b.ev.push({ k: 'pirueta' }); } } b.air = 0; b.vy += (p * 190 - rel * 15) * dt; if (p > 0.8) b.y = ground - 0.8; }
  else { b.vy -= G * dt; b.air += dt; if (!fly) b.air = Math.min(b.air, 0.2); }
  b.vy = clamp(b.vy, -30, 16);
  b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt;

  // Muros: la unión de cauces. Si vuelas por encima del borde, te vas fuera.
  tr.locate(b.x, b.z, b.s, L); const over = R - L.m;
  if (over > 0) {
    if (b.y > L.y + RIM + 0.5 || over > 2.4) { if (over > 1.6 && b.y < L.y + 0.1) rescue(b); }
    else {
      const sg = Math.sign(L.d) || 1, nx = L.tz * sg, nz = -L.tx * sg; // hacia dentro
      b.x += nx * over; b.z += nz * over; const vn = b.vx * nx + b.vz * nz;
      if (vn < 0) { b.vx -= nx * vn * 1.35; b.vz -= nz * vn * 1.35; const f = 1 - Math.min(0.3, -vn * 0.012); b.vx *= f; b.vz *= f; if (vn < -5) b.ev.push({ k: 'muro', v: -vn }); }
    }
  }
  for (const o of tr.posts) { const dx = b.x - o.x, dz = b.z - o.z, l = Math.hypot(dx, dz), m = o.r + R; if (l < m && b.y < o.y + 3.5) { const nx = dx / (l || 1), nz = dz / (l || 1), vn = b.vx * nx + b.vz * nz; b.x = o.x + nx * m; b.z = o.z + nz * m; if (vn < 0) { b.vx -= nx * vn * 1.6; b.vz -= nz * vn * 1.6; b.ev.push({ k: 'muro', v: -vn, post: 1 }); } } }
  for (const p of tr.pads) { const dx = b.x - p.x, dz = b.z - p.z; if (dx * dx + dz * dz < 20 && b.y < p.y + 2) { const q = p.q || (p.q = tr.at(p.s)); if (Math.abs(dx * q.tx + dz * q.tz) < p.hl && Math.abs(dx * -q.tz + dz * q.tx) < p.hw + 0.6) { if (b.boost < 0.6) b.ev.push({ k: 'chorro' }); give(b, 0.85); } } }

  // Sentido contrario, atascos y último punto seguro
  const vt = b.vx * L.tx + b.vz * L.tz, face = Math.sin(b.yaw) * L.tx + Math.cos(b.yaw) * L.tz;
  if (vt < -2.5 && face < -0.2 && !spinning) b.wrong += dt; else b.wrong = Math.max(0, b.wrong - dt * 3);
  if (b.wrong > 4.5) { rescue(b); b.wrong = 0; }
  if (gas > 0.5 && sp < 2.2 && !spinning) { b.stuck += dt; if (b.stuck > 2.6) { rescue(b); b.stuck = 0; } } else b.stuck = 0;
  if (over < 0 && !fly && L.cut < 0 && vt > 0 && tr.delta(b.safe, L.s) > 0) b.safe = L.s;
}
const NONE = [];

// Choque entre tinas: mueve solo a `b`; el dueño de la otra hace su mitad.
export function bump(b, o) {
  const dx = b.x - o.x, dz = b.z - o.z; if (dx * dx + dz * dz > 16 || Math.abs(b.y - o.y) > 1.9 || b.resc > 0 || o.resc > 0) return 0;
  let best = 0, nx = 0, nz = 0; // cada tina son dos círculos, proa y popa
  for (const i of [-0.75, 0.75]) for (const j of [-0.75, 0.75]) {
    const x = dx + Math.sin(b.yaw) * i - Math.sin(o.yaw) * j, z = dz + Math.cos(b.yaw) * i - Math.cos(o.yaw) * j, l = Math.hypot(x, z) || 0.01, p = 2 * 0.98 - l;
    if (p > best) { best = p; nx = x / l; nz = z / l; }
  }
  if (!best) return 0;
  b.x += nx * best * 0.5; b.z += nz * best * 0.5;
  const vn = (b.vx - o.vx) * nx + (b.vz - o.vz) * nz; if (vn >= 0) return 0;
  const j = -vn * 0.8 + 1.5; b.vx += nx * j; b.vz += nz * j; return -vn;
}

// Rebufo: pegarse a la estela de otra tina carga `dr` y al llenarse suelta un turbo. Es la remontada justa: sirve igual en cualquier puesto.
export const WAKE = { near: 2.6, far: 15, side: 2.1, fill: 1.25, boost: 1 };
export function wake(b, others, dt) {
  b.drc = Math.max(0, b.drc - dt); const sp = Math.hypot(b.vx, b.vz); let on = false;
  if (sp > 15 && b.drc <= 0 && b.boost <= 0 && b.spin <= 0 && b.resc <= 0) { const ux = b.vx / sp, uz = b.vz / sp; for (const o of others) { const x = o.x - b.x, z = o.z - b.z, al = x * ux + z * uz; if (al > WAKE.near && al < WAKE.far && Math.abs(x * uz - z * ux) < WAKE.side && Math.abs(o.y - b.y) < 3 && o.vx * ux + o.vz * uz > 11) { on = true; break; } } }
  b.dr = on ? b.dr + dt / WAKE.fill : Math.max(0, b.dr - dt * 1.6); if (b.dr < 1) return on; b.dr = 0; b.drc = 2.2; give(b, WAKE.boost); b.ev.push({ k: 'rebufo' }); return on;
}
