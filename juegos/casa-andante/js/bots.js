// Bots tripulantes: miran qué hace más falta, se reparten sin pisarse y obedecen cuando alguien les señala una estación.
import { FY, SPOTS, STATIONS, ST, CARRY, CANNON, NET, PILE, BARREL, RACK, SHIELD, LADDERS, clamp, near } from './data.js';
import { stepCrew, route, travel, contextOf } from './crew.js';
export const ORDER = 28;
const any = a => a.some(v => v > 0), count = a => a.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);

// Cuánto urge cada estación ahora mismo (también lo usa el tablero de la pantalla)
export function needs(w) {
  const h = w.house, b = w.boss, n = [0, 0, 0, 0, 0, 0], foes = w.foes.length, wall = w.road.find(f => f.k === 'wall' && !f.done && f.x - h.x < 900 && f.x > h.x);
  n[0] = b ? (b.mode === 'aviso' || b.mode === 'ataque') && (b.atk === 'bajo' || b.atk === 'alto' || b.atk === 'traga') ? 95 : 44 : 66;
  n[1] = h.coal > 0 ? (h.steam < 78 ? 22 + (78 - h.steam) * 1.15 : 0) : 0;
  n[2] = wall ? 72 : b ? 62 : foes ? 30 + foes * 11 : 6;
  const l = w.loot.some(o => !o.held && o.x > 330 && o.x < 1000); n[3] = l ? 34 + (h.coal < 6 ? 34 : 0) + (h.hp < h.max * .5 ? 12 : 0) : b && b.atk === 'brillo' && b.mode === 'aviso' ? 50 : 4;
  let d = 0; for (const s of w.shots) if (s.k !== 'bala') d += s.k === 'rayo' ? 26 : 9; for (const f of w.foes) if (f.k === 'cuervo' && f.m > 0 || f.k === 'nube') d += 13; if (w.wet) d += 26;
  n[4] = 12 + Math.min(60, d) + (b ? 24 : 0);
  n[5] = (any(w.fire) ? 46 + 12 * count(w.fire) : 0) || (any(w.leak) ? 26 + 9 * count(w.leak) : 0); if (any(w.fire) && any(w.leak)) n[5] += 6;
  return n;
}
function plan(w) {
  const n = needs(w), bots = w.crew.filter(c => c.bot), free = new Set(bots), jobs = [];
  for (const c of bots) { const o = c.order; if (o && w.t < o.until) { const h = w.at(o.s); if (STATIONS[o.s].seat && h && !h.bot) c.order = null; else { c.job = o.s; free.delete(c); n[o.s] = o.s === 5 && n[5] > 60 ? n[5] * .5 : 0; } } }
  for (const c of w.crew) if (!c.bot) { if (c.st >= 0) n[c.st] = 0; else if (c.carry === CARRY.carbon) n[1] *= .25; else if (c.carry > 1) n[5] *= count(w.fire) + count(w.leak) > 2 ? .75 : .3; }
  for (let i = 0; i < 6; i++) if (n[i] > 0) jobs.push([i, n[i]]); if (n[5] > 74) jobs.push([5, n[5] * .7]);
  while (free.size && jobs.length) {
    let best = null; for (const c of free) for (const j of jobs) { const S = STATIONS[j[0]], v = j[1] - travel(c, S.f, S.x) * .028 + (c.job === j[0] ? 15 : 0) + (j[0] === 1 && c.carry === CARRY.carbon ? 12 : 0); if (!best || v > best.v) best = { v, c, j }; }
    best.c.job = best.j[0]; free.delete(best.c); jobs.splice(jobs.indexOf(best.j), 1);
  }
  for (const c of free) c.job = 5;
}
// Una persona pide manos en una estación: va el bot que menos falta hace donde está
export function order(w, s, by) {
  const bots = w.crew.filter(c => c.bot); if (!bots.length) return null; const n = needs(w), S = STATIONS[s], at = w.at(s); if (S.seat && at && !at.bot) return null;
  const c = bots.sort((a, b) => cost(a) - cost(b))[0]; function cost(a) { return (a.job === s ? -500 : 0) + (a.order && w.t < a.order.until && a.order.by === by && a.order.s !== s ? 130 : 0) + travel(a, S.f, S.x) * .1 + (n[a.job] || 0); }
  c.order = { s, until: w.t + ORDER, by }; c.job = s; return c;
}

export function think(w, c, dt) {
  const a = (c.ai ||= { t: 0, wait: 0, err: 0, et: 0, jx: 0 }); if (w.t >= (w.planAt || 0) || w.planAt > w.t + 1) { w.planAt = w.t + .45; plan(w); }
  a.t -= dt; a.wait -= dt; a.et -= dt; if (a.et <= 0) { a.et = .9; a.err = (w.rnd() - .5) * .26; }
  const seat = STATIONS[c.job]?.seat; if (c.st >= 0 && c.st !== c.job) { c.mv = c.hold = c.cr = 0; if (w.house.y === 0 && a.wait <= 0) w.act(c); }
  if (c.st >= 0) { if (c.st === c.job) operate(w, c, a, dt); return; }
  const go = goal(w, c); let i = { x: 0 };
  if (go) {
    i = route(c, go.f, go.x); const close = c.fl === go.f && c.lad < 0 && Math.abs(c.x - go.x) < (go.r || 20);
    if (close) { i = { x: 0 }; if (a.wait <= 0 && go.act) { const q = contextOf(c, w.view()); if (q && q.k !== 'drop' && q.k !== 'empty') { w.act(c); a.wait = q.k === 'fix' ? .34 : q.k === 'sit' ? .1 : .3; } else if (seat) a.wait = .2; } }
    else if (c.gr && i.x) for (let s = 0; s < SPOTS.length; s++) if (w.fire[s] && SPOTS[s].f === c.fl) { const d = (SPOTS[s].x - c.x) * Math.sign(i.x); if (d > 20 && d < 62) i.jump = true; } // salta el fuego
  } else i.x = Math.abs(c.x) > 200 ? -Math.sign(c.x) * .4 : 0;
  stepCrew(c, i, dt, w.has('resortes'));
}
function nearest(w, c, arr) { let b = -1, d = 1e9; for (let i = 0; i < SPOTS.length; i++) if (arr[i] > 0) { const q = travel(c, SPOTS[i].f, SPOTS[i].x) + (w.crew.some(o => o !== c && o.bot && o.aimS === i) ? 260 : 0); if (q < d) { d = q; b = i; } } c.aimS = b; return b; }
function goal(w, c) {
  const S = STATIONS[c.job]; if (!S) return null; if (S.seat) return { f: S.f, x: S.x, r: 24, act: true };
  if (c.job === ST.caldera) { if (c.carry === CARRY.carbon) return { f: S.f, x: S.x, r: 40, act: true }; return w.house.coal > 0 && w.house.steam < 90 ? { ...PILE, r: 30, act: true } : { f: 0, x: -240, r: 30 }; }
  const fires = any(w.fire), leaks = any(w.leak), mate = w.crew.some(o => o !== c && o.bot && o.job === 5 && o.carry === CARRY.cubo && o.slot < c.slot);
  if (fires && !(mate && leaks)) { if (c.carry !== CARRY.cubo || c.n <= 0) return { ...BARREL, r: 30, act: true }; const i = nearest(w, c, w.fire), s = SPOTS[i]; return { f: s.f, x: clamp(s.x + (c.x < s.x ? -70 : 70), -300, 300), r: 45, act: true }; }
  if (leaks) { if (c.carry !== CARRY.martillo) return { ...RACK, r: 24, act: true }; const s = SPOTS[nearest(w, c, w.leak)]; return { f: s.f, x: s.x, r: 30, act: true }; }
  return { f: 1, x: -120, r: 60 };
}
const lead = (sx, sy, v, g, t) => { let T = Math.hypot(t.x - sx, t.y - sy) / v; for (let i = 0; i < 2; i++) T = Math.hypot(t.x + t.vx * T - sx, t.y + t.vy * T - sy) / v; return Math.atan2(t.x + t.vx * T - sx, -(t.y + t.vy * T - g * T * T / 2 - sy)); };
function operate(w, c, a, dt) {
  const h = w.house, b = w.boss;
  if (c.st === ST.patas) {
    c.cr = 0; c.mv = b ? 0 : 1;
    if (b) {
      if ((b.mode === 'aviso' && b.atk === 'alto' && b.t < 1) || (b.mode === 'ataque' && b.atk === 'alto' && b.x > -300)) c.cr = 1;
      if (b.mode === 'ataque' && b.atk === 'bajo' && b.x > 0 && b.x < 520) w.press(c); if (b.atk === 'traga' && (b.mode === 'ataque' && b.t < b.T - .4)) c.mv = -1;
    } else for (const f of w.road) {
      if (f.done) continue; const d = f.x - h.x; if (d > 700) break;
      if (f.k === 'gap' && d < 48 && d > 0) w.press(c); else if (f.k === 'gap' && h.steam < 3 && d < 130) c.mv = 0; else if (f.k === 'log' && d < 190 && d > 110) w.press(c); else if (f.k === 'hang' && d < 270 && d > -190) c.cr = 1;
    }
  } else if (c.st === ST.canon) {
    let t = null, s = -1e9; const oy = CANNON.y - w.lift();
    for (const f of w.foes) if (f.stun < 5) { const v = 900 - Math.hypot(f.x - CANNON.x, f.y - oy) + (f.m ? 260 : 0) + (f.k === 'cometa' && f.m ? 300 : 0); if (v > s && v > -100) { s = v; t = f; } }
    const wall = w.road.find(f => f.k === 'wall' && !f.done && f.x - h.x < 800 && f.x > h.x); if (wall && s < 700) { t = { x: wall.x - h.x, y: -200, vx: -h.vx, vy: 0 }; }
    if (b && b.mode !== 'entra' && b.mode !== 'muere' && (s < 560 || b.mode === 'abierta')) t = b.k === 1 && b.mode === 'aviso' && b.atk === 'brillo' ? { x: b.x - 118, y: b.y - 150, vx: 0, vy: 0 } : { x: b.x, y: b.y, vx: 0, vy: 0 };
    if (t) { const v = clamp(lead(CANNON.x, oy, 980, 340, { x: t.x, y: t.y, vx: t.vx || 0, vy: t.vy || 0 }) + a.err, CANNON.lo, CANNON.hi); c.aim = near(c.aim, v, 3.4 * dt); c.hold = Math.abs(c.aim - v) < .1 ? 1 : 0; } else { c.hold = 0; c.aim = near(c.aim, .7, dt); }
  } else if (c.st === ST.red) {
    const oy = NET.y - w.lift(); let t = null, d = 1e9; for (const l of w.loot) { const q = Math.hypot(l.x - NET.x, l.y - oy); if (!l.held && l.x > NET.x - 20 && q < d) { d = q; t = l; } }
    if (b && b.k === 1 && b.mode === 'aviso' && b.atk === 'brillo') { t = { x: b.x - 118, y: b.y - 150 }; d = 100; } if (!t) { const f = w.foes.find(f => f.k === 'cometa' && f.m === 1); if (f) { t = f; d = 100; } }
    if (t) { const v = clamp(lead(NET.x, oy, w.has('larga') ? 1250 : 950, 0, { x: t.x, y: t.y, vx: t.k === 'carbon' || t.k === 'caja' || t.k === 'estrella' ? -72 - Math.max(0, h.vx) * .55 : 0, vy: 0 }) + a.err * .5, NET.lo, NET.hi); c.aim = near(c.aim, v, 3 * dt); if (d < NET.reach * .92 && Math.abs(c.aim - v) < .05 && a.wait <= 0) { w.press(c); a.wait = .5; } }
  } else if (c.st === ST.paraguas) {
    let t = null, s = 1e9; const add = (x, y, v) => { if (v < s) { s = v; t = { x, y }; } };
    for (const q of w.shots) if (q.k === 'rayo') add(q.x, -900, q.t * 400); else if (q.k !== 'bala') { const d = Math.hypot(q.x, q.y + 200); add(q.x + q.vx * .25, q.y + q.vy * .25, d * .8); }
    for (const f of w.foes) if (f.k === 'cuervo' && f.m > 0 && f.stun <= 0) add(f.x, f.y, Math.hypot(f.x, f.y + 200) * (f.m === 2 ? .6 : 1)); if (b && b.atk === 'puno' && (b.mode === 'aviso' || b.mode === 'ataque')) add(b.ax, -900, 1); if (b && !t) add(b.x, b.y, 800);
    if (t) { let v = Math.atan2(t.x, -(t.y - SHIELD.cy)); if (t.y < -800) v = Math.asin(clamp(t.x / SHIELD.rx, -1, 1)); c.aim = near(c.aim, clamp(v + a.err, -SHIELD.max, SHIELD.max), 1.9 * dt); } else c.aim = near(c.aim, .5, dt);
    if (a.wait <= 0 && w.foes.some(f => f.stun <= 0 && Math.hypot(f.x - SHIELD.rx * Math.sin(w.umb.a), f.y + w.lift() - SHIELD.cy + SHIELD.ry * Math.cos(w.umb.a)) < 190)) { w.press(c); a.wait = 1.8; }
  }
}
export { FY, LADDERS };
