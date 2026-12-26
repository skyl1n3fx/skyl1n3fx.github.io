// Cabeza de los bots: salir de su mancha, trazar un lazo, cerrarlo, y perseguir a quien se cruce.
import { angle, bearing, dot, advance } from './sphere.js';
import { sphere, SPEED, TURN, ROUND } from './match.js';
export const BOT_NAMES = ['Don Acuarela', 'Tía Témpera', 'Brocho Gordo', 'Grumito', 'Salpicón', 'Chorreona', 'Manchita', 'Gotelé', 'Bermellón', 'Doña Laca', 'Pigmento', 'Garabata'];

export const newBrain = rnd => ({ mode: 'plan', time: 0, look: rnd() * 0.4, goal: null, prey: 0, side: 1, r: 0.3, arc: 0, closed: 0, pace: 0.8 + rnd() * 0.13, brave: 0.15 + rnd() * 0.5, wob: rnd() * 9 });

export function think(m, p, dt) {
  const a = p.ai, rnd = m.rnd; let turn = 0, dash = false;
  a.time -= dt; a.wob += dt;
  if ((a.look -= dt) <= 0) {
    a.look = 0.2 + rnd() * 0.15;
    // Presa: alguien cerca y delante, con la embestida casi lista. Los primeros segundos son de tregua
    if (a.mode !== 'hunt' && m.left < ROUND - 12 && p.cd < 0.5 && rnd() < a.brave * 0.5) {
      let best = null, bs = 0.62;
      for (const q of m.players.values()) { if (q === p || q.splat || q.inv > 0) continue; const d = angle(p.p, q.p) * (q.shield ? 2 : 1) * (1 + Math.abs(bearing(p, q.p)) * 0.3); if (d < bs) { bs = d; best = q; } }
      if (best) { a.mode = 'hunt'; a.prey = best.id; a.time = 2.2 + rnd(); }
    }
    if (a.mode !== 'hunt') for (const it of m.items) { const d = sphere.dirs[it.tile]; if (angle(p.p, d) < 0.5 && Math.abs(bearing(p, d)) < 1.4) { a.mode = 'go'; a.goal = d; a.time = 1.6; a.next = 'loop'; break; } }
  }
  if (a.mode === 'loop' && (a.closed >= 8 || a.arc <= 0)) a.mode = 'plan';
  if (a.time <= 0 && (a.mode === 'hunt' || a.mode === 'go')) a.mode = a.mode === 'go' ? 'loop' : 'plan', a.mode === 'loop' && startLoop(a, rnd);
  if (a.mode === 'plan') { // hacia donde haya más loseta ajena sin alejarse demasiado
    let bs = -99;
    for (let i = 0; i < 9; i++) {
      const o = { p: p.p, f: p.f }, ang = (rnd() - 0.5) * 4.6, d = 0.25 + rnd() * 0.75; advance(o, ang, d);
      const t = sphere.nearest(o.p, p.tile); let s = 0; for (const n of [t, ...sphere.adj[t]]) for (const k of sphere.adj[n]) if (m.owner[k] !== p.c + 1) s += m.world.w[k] * (m.owner[k] ? 1.15 : 1);
      s -= Math.abs(ang) * 4 + d * 9; if (s > bs) { bs = s; a.goal = o.p; }
    }
    a.mode = 'go'; a.time = 0.5 + rnd() * 1.1; a.closed = 0;
  }
  if (a.mode === 'go') { const b = bearing(p, a.goal); turn = b * 2.5; if (angle(p.p, a.goal) < 0.1) { a.mode = 'loop'; startLoop(a, rnd); } }
  if (a.mode === 'loop') { const v = SPEED * a.pace; turn = a.side * v / Math.tan(a.r) / TURN + Math.sin(a.wob * 3) * 0.06; a.arc -= v * dt; }
  if (a.mode === 'hunt') {
    const q = m.players.get(a.prey);
    if (!q || q.splat || p.cd > 0.6) a.mode = 'plan';
    else { const o = { p: q.p, f: q.f }, d = angle(p.p, q.p); advance(o, 0, Math.min(0.2, d * 0.45)); const b = bearing(p, o.p); turn = b * 3; dash = p.cd <= 0 && d < 0.36 && Math.abs(b) < 0.28 && dot(p.f, q.p) > 0; }
  }
  return { turn, dash };
}
function startLoop(a, rnd) { a.side = rnd() < 0.5 ? -1 : 1; a.r = 0.17 + rnd() * 0.21; a.arc = 2 * Math.PI * Math.sin(a.r) * 1.2; a.closed = 0; }
