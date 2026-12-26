// Movimiento de la tripulación dentro de la casa. Puro: la misma cuenta mueve a la persona local y a los bots.
import { FY, FX, LADDERS, STATIONS, PILE, BARREL, RACK, SPOTS, CARRY, ST, clamp } from './data.js';
export const RUN = 235, JUMP = 425, GRAV = 1500, CLIMB = 205, SLIDE = 330;
export const newCrew = slot => ({ slot, x: -120 + slot * 70, y: FY[1], vx: 0, vy: 0, f: 1, fl: 1, lad: -1, gr: true, st: -1, carry: 0, n: 0, aim: 0, hold: 0, mv: 0, cr: 0, stun: 0, inv: 0, cool: 0 });
export const ladderAt = (c, up) => LADDERS.findIndex(l => Math.abs(c.x - l.x) < 24 && (up ? c.fl === l.lo : c.fl === l.lo + 1));

// i: { x: -1..1, up, down, jump (recién apretado) }. boost: botas con resortes
export function stepCrew(c, i, dt, boost = false) {
  const B = boost ? 1.2 : 1; c.ev = '';
  if (c.stun > 0) { c.stun -= dt; i = NO; }
  if (c.st >= 0) { c.x = STATIONS[c.st].x; c.y = FY[c.fl = STATIONS[c.st].f]; c.vx = c.vy = 0; c.lad = -1; c.gr = true; return; }
  if (c.lad >= 0) {
    const l = LADDERS[c.lad]; c.x += clamp(l.x - c.x, -200 * dt, 200 * dt); c.vx = 0;
    if (i.jump && (i.x || i.down)) { c.lad = -1; c.vy = i.down ? 0 : -JUMP * .6; c.gr = false; c.fl = c.y < FY[l.lo + 1] + 20 ? l.lo + 1 : l.lo; c.vx = i.x * RUN * B; if (c.fl > l.lo && c.y > FY[c.fl]) c.fl = l.lo; return; }
    c.vy = i.up ? -CLIMB * B : i.down ? SLIDE * B : 0; c.y += c.vy * dt;
    if (c.y <= FY[l.lo + 1]) { c.y = FY[l.lo + 1]; c.fl = l.lo + 1; c.lad = -1; c.gr = true; c.vy = 0; } else if (c.y >= FY[l.lo]) { c.y = FY[l.lo]; c.fl = l.lo; c.lad = -1; c.gr = true; c.vy = 0; }
    return;
  }
  if (i.up || i.down) { const k = ladderAt(c, !!i.up); if (k >= 0 && (i.up || c.gr)) { c.lad = k; c.gr = false; c.vy = 0; c.y += i.up ? -2 : 2; c.ev = 'lad'; return; } }
  const t = i.x * RUN * B * (c.carry === CARRY.carbon ? .86 : 1), a = (c.gr ? 2600 : 1500) * dt; c.vx += clamp(t - c.vx, -a, a); if (i.x) c.f = i.x < 0 ? -1 : 1;
  if (i.jump && c.gr) { c.vy = -JUMP * (boost ? 1.12 : 1); c.gr = false; c.ev = 'jump'; }
  if (!c.gr) { c.vy += GRAV * dt; c.y += c.vy * dt; const top = FY[c.fl] - 80; if (c.fl < 3 && c.y < top) { c.y = top; if (c.vy < 0) c.vy = 0; } if (c.y >= FY[c.fl]) { c.y = FY[c.fl]; c.vy = 0; c.gr = true; c.ev = 'land'; } }
  const [lo, hi] = FX[c.fl]; c.x += c.vx * dt; if (c.x < lo + 16) { c.x = lo + 16; c.vx = 0; } else if (c.x > hi - 16) { c.x = hi - 16; c.vx = 0; }
}
export const NO = { x: 0, up: false, down: false, jump: false };
export const stun = (c, dir) => { c.stun = .7; c.vx = dir * 260; c.vy = -230; c.gr = false; c.lad = -1; };

// Qué haría "usar" aquí. H: { fire, leak, coal, seats } con lo que sabe cada navegador.
export function contextOf(c, H) {
  if (c.st >= 0) return { k: 'leave' }; if (c.lad >= 0 || c.stun > 0) return null;
  const at = (p, r) => c.fl === p.f && Math.abs(c.x - p.x) < r, spot = (arr, r) => { let b = -1, d = r; for (let i = 0; i < SPOTS.length; i++) if (arr[i] > 0 && SPOTS[i].f === c.fl) { const q = Math.abs(SPOTS[i].x - c.x); if (q < d) { d = q; b = i; } } return b; };
  if (c.carry === CARRY.carbon && at(STATIONS[ST.caldera], 52)) return { k: 'feed' };
  if (c.carry === CARRY.cubo) { const s = spot(H.fire, 125); if (s >= 0 && c.n > 0) return { k: 'douse', s }; if (at(BARREL, 44)) return { k: 'fill' }; }
  if (c.carry === CARRY.martillo) { const s = spot(H.leak, 50); if (s >= 0) return { k: 'fix', s }; }
  if (c.carry !== CARRY.carbon && at(PILE, 46)) return H.coal > 0 ? { k: 'coal' } : { k: 'empty' };
  if (c.carry !== CARRY.cubo && at(BARREL, 44)) return { k: 'bucket' };
  if (c.carry !== CARRY.martillo && at(RACK, 42)) return { k: 'hammer' };
  for (let i = 0; i < 6; i++) if (STATIONS[i].seat && at(STATIONS[i], 44)) return { k: 'sit', i, busy: !!H.seats[i] };
  return c.carry ? { k: 'drop' } : null;
}

// Hacia dónde caminar para llegar a (piso, x): devuelve los mandos
export function route(c, f, x) {
  const out = { x: 0, up: false, down: false, jump: false };
  if (c.lad >= 0) { const l = LADDERS[c.lad]; f > l.lo ? out.up = true : out.down = true; return out; }
  if (c.fl === f) { const d = x - c.x; out.x = Math.abs(d) < 7 ? 0 : clamp(d / 24, -1, 1); if (Math.abs(out.x) < .3 && out.x) out.x = Math.sign(out.x) * .3; return out; }
  const l = LADDERS[f > c.fl ? c.fl : c.fl - 1], d = l.x - c.x; if (Math.abs(d) < 16 && c.gr) { f > c.fl ? out.up = true : out.down = true; } else out.x = Math.sign(d);
  return out;
}
export function travel(c, f, x) { let d = 0, y = c.fl, px = c.x; while (y !== f) { const l = LADDERS[f > y ? y : y - 1]; d += Math.abs(l.x - px) + 150; px = l.x; y += f > y ? 1 : -1; } return d + Math.abs(x - px); }
