// Bots. Los guardianes automáticos solo usan `notice`: los mismos datos filtrados que recibiría una persona.
import { wrap, clamp, blocked } from './phys.js';
import { TYPES, DUENDE, slotOk } from './shops.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const turn = (from, to, max) => from + clamp(wrap(to - from), -max, max);

function go(m, p, dt, x, z, stop = .25, rate = 7) { // camina hacia un punto; true al llegar
  const a = p.ai, b = p.body, i = p.inp; if (Math.hypot(x - b.x, z - b.z) < stop) { i.mx = i.mz = 0; a.path = null; return true; }
  if (!a.path || !a.to || Math.hypot(a.to[0] - x, a.to[1] - z) > .5 || (a.repath -= dt) <= 0) { a.path = m.nav.path(b.x, b.z, x, z); a.to = [x, z]; a.repath = 2.5; }
  let n = a.path[0]; while (n && a.path.length > 1 && Math.hypot(n[0] - b.x, n[1] - b.z) < .3) { a.path.shift(); n = a.path[0]; }
  const last = a.path.length <= 1, tx = last && Math.hypot(n[0] - x, n[1] - z) < 1 ? x : n[0], tz = last && Math.hypot(n[0] - x, n[1] - z) < 1 ? z : n[1], l = Math.hypot(tx - b.x, tz - b.z) || 1;
  i.mx = (tx - b.x) / l; i.mz = (tz - b.z) / l; const want = Math.atan2(i.mx, i.mz); if (!a.look) i.yaw = turn(i.yaw, want, rate * dt);
  a.stuck = Math.hypot(b.vx, b.vz) < .5 ? (a.stuck || 0) + dt : 0; if (a.stuck > .6) { a.stuck = 0; a.jink = .45; a.jx = m.R() - .5; a.jz = m.R() - .5; i.jump = 1; a.path = null; if ((a.fail = (a.fail || 0) + 1) > 5) { a.fail = 0; return null; } }
  if (a.jink > 0) { a.jink -= dt; i.mx = a.jx * 2; i.mz = a.jz * 2; }
  return false;
}

// ---------- Duendes ----------
function pickSpot(m, p, far) { // prefiere huecos vacíos con cosas parecidas alrededor
  const S = m.shop, taken = [...m.players.values()].filter(q => q !== p && q.ai.spot !== undefined && q.bot).map(q => q.ai.spot); let best = null, bs = -1e9;
  for (let k = 0; k < 26; k++) {
    const i = m.free[(m.R() * m.free.length) | 0]; if (i === undefined || taken.includes(i)) continue; const s = S.slots[i]; if (s.y > 1.05) continue;
    let near = 0, busy = false; for (const o of m.things.values()) { if (o.own === p.id) continue; const d = Math.hypot(o.x - s.x, (o.y - s.y) * 1.5, o.z - s.z); if (d < .3) busy = true; if (d < 2.6 && o.ty !== DUENDE && slotOk(s, TYPES[o.ty])) near++; } if (busy || !near) continue;
    const g = m.phase === 'seek' ? Math.min(8, m.dist({ x: s.x, y: 0, z: s.z })) : 0, sc = Math.min(near, 4) * .7 + g * .8 + m.R() * 4 - (far ? 0 : dist(s, p.body) * .06); if (sc > bs) { bs = sc; best = i; }
  } return best;
}
function dress(m, p) { const s = m.shop.slots[p.ai.spot], c = []; for (const o of m.things.values()) if (o.ty !== DUENDE && o.own !== p.id && slotOk(s, TYPES[o.ty])) { const d = Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z); if (d < 5) c.push([d + m.R() * 2.5, o]); } c.sort((a, b) => a[0] - b[0]); const o = c[0]?.[1]; if (o) m.mimic(p, o.id); return !!o; }

function goblin(m, p, dt) {
  const a = p.ai, b = p.body, i = p.inp; i.mx = i.mz = 0; const seek = m.phase === 'seek';
  if (p.hop) return; a.t = (a.t || 0) + dt;
  if (p.pull > 0 && seek) { // lo están aspirando: a veces reacciona a tiempo
    if (a.react === undefined) a.react = m.R() < .62 ? .3 + m.R() * .5 : 9; if ((a.react -= dt) <= 0 && b.cd <= 0) { b.lock = 0; const g = [...m.players.values()].find(q => q.aim === p.tid && q.vac); if (g) { const l = dist(g.body, b) || 1, s = m.R() < .5 ? 1 : -1; i.mx = (b.x - g.body.x) / l * .6 + (b.z - g.body.z) / l * s; i.mz = (b.z - g.body.z) / l * .6 - (b.x - g.body.x) / l * s; i.dash = 1; a.keep = [i.mx, i.mz, .5]; } a.st = 'busca'; a.spot = undefined; a.react = undefined; } return;
  } a.react = undefined;
  if (a.keep) { i.mx = a.keep[0]; i.mz = a.keep[1]; if ((a.keep[2] -= dt) <= 0) a.keep = null; return; }
  if (!a.st) { a.st = 'busca'; a.wait = m.phase === 'lobby' ? m.R() * 6 : m.R() * 2.5; }
  if (a.wait > 0) { a.wait -= dt; return; }
  if (a.st === 'busca') { a.spot = pickSpot(m, p, seek); if (a.spot === null) { a.spot = undefined; a.wait = .4; return; } a.st = 'va'; a.path = null; a.fail = 0; if (b.lock) m.fix(p, false); if (b.y > .05) { const [x, z] = m.nav.at(m.nav.near(b.x, b.z)); hop(p, x, 0, z); } return; }
  const s = m.shop.slots[a.spot];
  if (a.st === 'va') {
    if (seek && p.ty !== DUENDE && a.t > 3 && m.dist(b) > 5) m.shape(p, DUENDE, p.c);
    const [x, z] = a.gate?.[2] === a.spot ? a.gate : (a.gate = [...m.nav.at(m.nav.near(s.x, s.z)), a.spot]), r = go(m, p, dt, x, z, .22); if (r === null) { a.st = 'busca'; return; }
    if (r) { hop(p, s.x + (m.R() - .5) * .08, s.y, s.z + (m.R() - .5) * .08); a.st = 'viste'; a.wait = .12; } return;
  }
  if (a.st === 'viste') { i.yaw = s.yaw + (m.R() - .5) * .8; b.yaw = i.yaw; if (p.ty === DUENDE || !slotOk(s, TYPES[p.ty])) { if (!dress(m, p)) { a.st = 'busca'; return; } b.yaw = i.yaw; } a.st = 'quieto'; a.stay = 24 + m.R() * 34; a.fixIn = .25 + m.R(); a.prank = 3 + m.R() * 8; return; }
  // Quieto: aguanta, hace travesuras si no lo miran y se muda si la cosa se pone fea
  if (!b.lock && (a.fixIn -= dt) <= 0 && p.breath > .5) { m.fix(p, true); a.fixIn = 1; } if (b.lock && p.breath < .12) { m.fix(p, false); a.fixIn = 3 + m.R() * 2; }
  if (m.phase === 'lobby') { if ((a.stay -= dt * 3) <= 0) { a.st = 'busca'; } return; } if (!seek) return;
  let g = null, gd = 99; for (const q of m.players.values()) if (m.isGuard(q)) { const d = dist(q.body, b); if (d < gd) { gd = d; g = q; } } const facing = g && Math.abs(wrap(Math.atan2(b.x - g.body.x, b.z - g.body.z) - g.body.yaw)) < .8;
  if ((a.prank -= dt) <= 0) { a.prank = .5; if (p.kcd <= 0 && gd < 8.5 && gd > 1.6 && !facing) { m.mischief(p); a.prank = 8 + m.R() * 13; } }
  a.fear = facing && gd < 2.4 ? (a.fear || 0) + dt : 0; if ((a.stay -= dt) <= 0 && gd > 5.5 || a.fear > 3.2 && b.cd <= 0) { if (a.fear > 3.2) { const l = dist(g.body, b) || 1; if (b.lock) m.fix(p, false); i.mx = (b.x - g.body.x) / l; i.mz = (b.z - g.body.z) / l; i.dash = 1; a.keep = [i.mx, i.mz, .4]; } else if (p.decoys > 0 && m.R() < .75) m.decoy(p); a.fear = 0; a.t = 0; a.st = 'busca'; }
}
function hop(p, x, y, z) { const b = p.body, d = Math.hypot(x - b.x, z - b.z); p.hop = { a: [b.x, b.y, b.z], b: [x, y, z], t: 0, T: .3 + d * .1 + y * .12, up: .35 + y * .25 }; }

// ---------- Guardianes ----------
export function forget(m, p) { // al empezar la búsqueda: recuerda solo parte de lo que vio
  p.ai = { sus: new Map(), pos: new Map(), mem: [...m.memo.values()].filter(() => m.R() < .55).map(o => [o.ty, o.x, o.y, o.z]), see: 0, wary: .62 + m.R() * .16 };
}
export function notice(m, p, th, rm, noise) {
  const a = p.ai; if (!a.sus) return;
  if (noise) { if (noise.g === p.id || Math.hypot(noise.x - p.body.x, noise.z - p.body.z) > 11) return; if (m.R() < .7) a.hear = { x: noise.x, z: noise.z, t: 5 }; for (const [id, o] of a.pos) { const d = Math.hypot(o.x - noise.x, o.z - noise.z); if (d < 1.9) a.sus.set(id, (a.sus.get(id) || 0) + .04 + m.R() * .2); } return; }
  for (const [id, ty, , x, y, z, , tx, tz] of th) {
    const o = a.pos.get(id); let s = a.sus.get(id) ?? m.R() * .1;
    if (ty === DUENDE) s = 2; else if (!o) { const known = a.mem.length && a.mem.some(k => k[0] === ty && Math.hypot(k[1] - x, k[2] - y, k[3] - z) < .5); if (known) s = 0; else s += m.R() * .36; }
    else {
      const mv = Math.hypot(o.x - x, o.z - z), tilt = Math.hypot(tx, tz); let mine = false; for (const q of m.players.values()) if (m.isGuard(q) && Math.hypot(q.body.x - x, q.body.z - z) < 1.1) mine = true;
      if (s > -1 && !mine) { if (tilt > .36 && tilt < 1.2) s = Math.min(s, 0); /* salió volando: era inocente */ else if (mv > .02 && Math.abs(o.y - y) < .3) s += Math.min(.4, .08 + mv * 1.6); else if (tilt > .05) s += .03; }
    }
    a.pos.set(id, { x, y, z, ty }); a.sus.set(id, Math.min(2, s));
  }
  for (const id of rm) { a.pos.delete(id); a.sus.delete(id); }
}
function guard(m, p, dt) {
  const a = p.ai, b = p.body, i = p.inp; i.mx = i.mz = 0; p.vac = 0;
  if (!a.sus) { if (!a.go || go(m, p, dt, a.go[0], a.go[1], .5) !== false) a.go = m.nav.random(m.R); return; }
  if (p.stun > 0) { a.tgt = 0; return; }
  for (const [id, s] of a.sus) if (s > 0 && s < 1.5) a.sus.set(id, s - dt * .012);
  if (a.tgt && !a.pos.has(a.tgt)) a.tgt = 0;
  if ((a.see -= dt) <= 0) { a.see = .35; const need = a.wary + (p.energy < 40 ? .5 : 0); let best = 0, bs = 0; for (const [id, s] of a.sus) { const o = a.pos.get(id); if (!o || s < need) continue; const v = s - Math.hypot(o.x - b.x, o.z - b.z) * .035 + (id === a.tgt ? .25 : 0); if (v > bs) { bs = v; best = id; } } if (best !== a.tgt) { a.tgt = best; a.try = 0; a.think = .3 + m.R() * .5; } }
  p.pitch = -.15;
  if (a.tgt) {
    const o = a.pos.get(a.tgt), d = Math.hypot(o.x - b.x, o.z - b.z); a.try += dt; if (a.try > 9) { a.sus.set(a.tgt, 0); a.tgt = 0; return; }
    if (d > 2.3 || blocked(b.x, b.y + 1.1, b.z, o.x, o.y + .3, o.z, m.shop.solid)) { const r = go(m, p, dt, o.x, o.z, 1, 6); if (r) { a.near = (a.near || 0) + dt; if (a.near > 1.5) { a.sus.set(a.tgt, 0); a.tgt = 0; a.near = 0; } } return; }
    i.yaw = turn(i.yaw, Math.atan2(o.x - b.x, o.z - b.z), 5 * dt); p.pitch = Math.atan2(o.y + .3 - 1.2, d); if ((a.think -= dt) > 0) return;
    if (p.aim !== a.tgt) { p.aim = a.tgt; p.suckT = 0; } p.vac = 1; const was = p.energy; a.hold = (a.hold || 0) + dt; if (o.ty !== DUENDE && a.hold > 2.6) { a.hold = 0; a.sus.set(a.tgt, .1); a.tgt = 0; } return;
  } a.hold = 0;
  if (p.fcd <= 0 && p.energy > 40 && m.R() < dt * .12) m.flash(p);
  if (a.hear && (a.hear.t -= dt) > 0) { if (go(m, p, dt, a.hear.x, a.hear.z, 2, 6) !== false) { i.yaw += Math.sin(m.t * 1.7) * dt * 1.4; } return; } a.hear = null;
  if (a.pause > 0) { a.pause -= dt; i.yaw += Math.sin(m.t * 1.1 + p.id) * dt * 1.5; return; }
  if (!a.go || go(m, p, dt, a.go[0], a.go[1], .5, 5) !== false) { a.go = m.nav.random(m.R); a.pause = .6 + m.R() * 1.6; }
}
export function innocent(p, id) { const a = p.ai; if (!a.sus) return; a.sus.set(id, -1.2); a.last = id; a.wary = Math.min(1, a.wary + .06); a.tgt = 0; a.hold = 0; }
export function think(m, p, dt) { m.isGuard(p) ? guard(m, p, dt) : goblin(m, p, dt); }
