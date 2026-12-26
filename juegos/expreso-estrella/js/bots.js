// Pasajeros automáticos: usan los mismos botones que una persona.
import { B, DIRS, dirOf } from './sim.js';
import { VAL, WAGONS } from './train.js';
import { ST } from './journey.js';
export const brain = r => ({ r, goal: null, at: 0, bold: 0.35 + r() * 0.6, wit: 0.72 + r() * 0.26, lead: Math.floor(r() * 7), off: Math.floor(r() * 4) - 1, near: null, x: 0, still: 0, bans: new Map(), tun: 99, duck: true, tap: 0 });

export function think(J, p, m) {
  const w = J.w, t = w.tick, lead = m.near === null ? m.lead : Math.max(0, Math.min(9, m.near - w.tail + m.off)); let bits = 0; if (p.dead) return 0; const tail = w.tail, W = w.over(p.x, 90), left = w.tailAt - t;
  const danger = (W <= tail && left < 170 + m.bold * -60) || (W >= 0 && W < WAGONS && w.det[W] >= 0), fwd = w.X[Math.min(WAGONS, tail + 1)] + 200;
  if (t >= m.at || !m.goal) {
    m.at = t + 18; let best = null, bs = 0; for (const l of J.loot) { if (m.bans.get(l.id) > t || l.y > 200) continue; const dx = Math.abs(l.x - p.x), i = w.over(l.x); if (i < 0 || (i <= tail && left < 200 + dx / 3) || (i < WAGONS && w.det[i] >= 0)) continue; let s = (VAL[l.k] + 6) / (dx + Math.abs(l.y - p.y) * 1.5 + 160) / (1 + Math.abs(i - tail - lead) * 0.35); for (const q of w.players) if (q !== p && Math.abs(q.x - l.x) + Math.abs(q.y - l.y) < dx) s *= 0.6; if (s > bs) { bs = s; best = l; } }
    if (best?.id !== m.goal?.id) m.since = t; m.goal = best ? { id: best.id, x: best.x, y: best.y } : { x: w.X[Math.min(WAGONS, tail + 1 + lead)] + 300, y: 0 }; if (best && t - m.since > 330) { m.bans.set(best.id, t + 900); m.goal = null; m.at = t; return p.pb & 3; }
  }
  let gx = m.goal ? m.goal.x : fwd, gy = m.goal ? m.goal.y : 0; if (danger) { gx = fwd; gy = 0; }
  const e = w.eta(p.x); if (e < 1 && m.tun >= 1) m.duck = m.r() < m.wit; m.tun = e; if (e < 0.32 && m.duck) { const edge = w.floor(p.x + Math.sign(gx - p.x) * 60, p.y - 8) !== null; return B.D | (edge && !danger ? (gx > p.x ? B.R : B.L) : danger ? B.R : 0); }
  // Si está alto, sube por la plataforma más cercana
  const V = W >= 0 ? J.train.wagons[W] : null; if (V && !danger && p.y - gy > 125 && !p.zero && p.hk !== 1) { let bp = null, bd = 1e9; for (const s of V.plats) { const h = -s.h; if (h < p.y - 24 && h > p.y - 142) { const cx = w.X[W] + s.x + w.sway(s, t) + s.w / 2, d = Math.abs(cx - gx) + Math.abs(cx - p.x) * 0.3; if (d < bd) { bd = d; bp = cx; } } } if (bp !== null) gx = bp; else { const sp = V.springs[0]; if (sp) gx = w.X[W] + sp.x + sp.w / 2; } if (bp !== null && Math.abs(gx - p.x) < 50 && p.gw >= 0 && !(p.pb & B.J)) bits |= B.J; }
  const dx = gx - p.x, s = Math.abs(dx) < 14 ? 0 : Math.sign(dx); if (s > 0) bits |= B.R; else if (s < 0) bits |= B.L;
  const hold = p.pb & B.J && p.vy < 0; if (hold && p.gw < 0) bits |= B.J;
  if (p.wet) { if (gy < 10 || Math.abs(dx) > 260 || danger) { if (!(p.pb & B.J) && (t + p.id * 7) % 16 < 2) bits |= B.J; else bits &= ~B.J; } else if (gy > p.y) bits |= B.D; }
  else if (p.zero) { if (gy < p.y - 20) bits |= B.J; else if (gy > p.y + 30) bits |= B.D; }
  else if (p.gw >= 0) {
    if (s && w.floor(p.x + s * 46, p.y - 10) === null && !(p.pb & B.J)) bits |= B.J; else if (p.wall && !(p.pb & B.J)) bits |= B.J;
    if (gy > p.y + 60 && p.gp >= 0 && Math.abs(dx) < 40) bits |= B.D | (p.pb & B.J ? 0 : B.J); else if (!danger && s === 0 && gy < p.y - 60 && gy > p.y - 150 && !(p.pb & B.J)) bits |= B.J;
    const f = V?.flames.find(f => { const x = w.X[W] + f.x; return s > 0 ? p.x < x + 10 && p.x > x - 70 : s < 0 ? p.x > x + f.w - 10 && p.x < x + f.w + 70 : false; }); if (f && w.lit(f) !== 0 && m.wit > 0.8 && !danger) bits &= ~(B.L | B.R | B.J);
  }
  // Gancho: rescate propio al quedarse corto, y vaivén por gusto
  let dir = dirOf(s < 0 ? -1 : 1, -1); if (p.hk === 1) { bits &= ~B.J; if (Math.abs(p.vx) > 200 || p.hh < 60) bits |= s ? 0 : B.R; if (p.hh > 110 && !(p.pb & B.J)) bits |= B.J; }
  else if (p.gw < 0 && !p.wet && !p.zero && p.hcd <= 0 && !(p.pb & B.H) && w.floor(p.x + p.vx * 0.12, p.y) === null && (p.vy > 240 || p.y > 10)) { if (w.aim(p, dir) < 0) dir = dirOf(-(s || 1), -1); if (w.aim(p, dir) >= 0) bits |= B.H; }
  // Pleito
  if (p.pcd <= 0 && p.stun <= 0 && !(p.pb & B.P) && p.hk !== 1) {
    for (const b of J.bad) if (Math.abs(b.x - p.x) < 78 && Math.abs(b.y - p.y) < 60 && m.r() < 0.16 * m.wit) { bits |= B.P | (b.x > p.x ? B.R : B.L); bits &= ~(b.x > p.x ? B.L : B.R); break; }
    if (!(bits & B.P) && t > 240) for (const q of w.players) if (q !== p && !q.dead && q.inv <= 0 && q.n > 1 && (q.x - p.x) * p.fc > 0 && Math.abs(q.x - p.x) < 66 && Math.abs(q.y - p.y) < 40 && m.r() < 0.05 * m.bold) { bits |= B.P; break; }
  }
  if (Math.abs(p.x - m.x) < 1.5 && s && p.gw >= 0) { if (++m.still > 40) { m.still = 0; bits |= B.J; if (m.goal?.id) m.bans.set(m.goal.id, t + 600); m.goal = null; } } else m.still = 0; m.x = p.x;
  return bits | dir << 6;
}
