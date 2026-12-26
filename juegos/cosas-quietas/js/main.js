// Une todo: escena, cámara, entrada, predicción local, sesión de red e interfaz.
import * as net from './net.js';
import * as snd from './audio.js';
import { World } from './world.js';
import { Hud, $, el } from './hud.js';
import { Input } from './input.js';
import { Mirror } from './mirror.js';
import { COLORS, COLOR_NAMES } from './people.js';
import { SHOPS, TYPES, DUENDE, W, D, H } from './shops.js';
import { cleanName, HIDE, SEEK, REACH, REST, JAR } from './match.js';
import { step, STEP, DASH_T, clamp, wrap, free } from './phys.js';

// ---------- Ajustes ----------
const KEY = 'cosas-quietas:ajustes', cfg = { name: '', c: 2, fx: .8, mus: .5, sen: 1, cal: 'auto', inv: false, calm: false, tips: true, played: 0 };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') for (const k in cfg) if (typeof o[k] === typeof cfg[k]) cfg[k] = o[k]; } catch {} cfg.c = clamp(cfg.c | 0, 0, 7); for (const k of ['fx', 'mus']) cfg[k] = clamp(cfg[k], 0, 1);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch {} };
const reduce = matchMedia('(prefers-reduced-motion: reduce)'), now = () => performance.now() / 1000, calm = () => cfg.calm || reduce.matches;
await Promise.race([Promise.all(['40px "Mystery Quest"', '400 18px Averia', '700 18px Averia'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});

const world = new World($('c')); world.setQuality(['auto', 'alta', 'baja'].includes(cfg.cal) ? cfg.cal : 'auto');
let ses = null, mir = new Mirror(), mode = 'menu', busy = 0, open = null, startAt = 0;
const hud = new Hud(a => act(a), v => { input.hold = v; });
const input = new Input($('c'), $('palanca'), { active: () => mode === 'game' && !open && !['end', 'final'].includes(mir.ph), on: a => act(a === 'clic' ? (guard() ? 'v' : 'm') : a === 'dcho' ? 'e' : a === 'toque' ? (guard() ? '' : 'm') : a), look: on => { if (!on && mode === 'game' && !open && !quiet && mir.ph !== 'lobby' && !['end', 'final'].includes(mir.ph)) sheet('pausa'); } });
let quiet = false; const unlockMouse = () => { quiet = true; input.free(); setTimeout(() => (quiet = false), 300); };
const guard = () => mir.isGuard(), me = () => mir.me, prop = () => !guard() && me() && me().ty !== DUENDE;
const who = () => ({ name: cleanName(cfg.name), c: cfg.c });

// ---------- Cuerpo propio: se mueve al instante y se corrige con lo que dice el anfitrión ----------
let body = null, pend = [], out = [], seq = 0, acc = 0, err = [0, 0, 0], face = 0, propYaw = 0, look = { yaw: 0, pitch: -.12 }, wob = { ph: 0, tx: 0, tz: 0, roll: 0, y: 0 }, sq = 0, sqv = 0, stepAt = 0, wishAt = 0, aimT = null, cools = {};
const eye = { x: 0, y: 0, z: 0, d: 2.4 }; let fresh = true;
function correct() {
  const s = { ...mir.body }, old = body; pend = pend.filter(i => i.seq > mir.ack); for (const i of pend) step(s, i, SHOPS[mir.shop].boxes);
  if (old && !fresh) { const d = [old.x + err[0] - s.x, old.y + err[1] - s.y, old.z + err[2] - s.z]; err = Math.hypot(...d) > 1.4 ? [0, 0, 0] : d; } else { err = [0, 0, 0]; look.yaw = propYaw = face = s.yaw; look.pitch = -.12; fresh = false; }
  body = s;
}
function drive(dt) {
  if (!body || !ses) return; const live = ['lobby', 'hide', 'seek'].includes(mir.ph) && !(me()?.jar > 0), g = guard(); acc = Math.min(acc + dt, .25);
  const sens = .0021 * cfg.sen; look.yaw = wrap(look.yaw - input.dx * sens); look.pitch = clamp(look.pitch - input.dy * sens * (cfg.inv ? -1 : 1), -1.15, .75); input.dx = input.dy = 0;
  let [ax, az] = open || !live ? [0, 0] : input.axes(); const f = look.yaw, mx = clamp(Math.sin(f) * az - Math.cos(f) * ax, -1, 1), mz = clamp(Math.cos(f) * az + Math.sin(f) * ax, -1, 1), going = Math.hypot(mx, mz) > .15;
  if (prop()) { propYaw = wrap(propYaw + input.turn() * dt * 2.6 + input.spin); if (body.lock && (input.turn() || input.spin)) { if ((wishAt += dt) > .05 && ok('f', .5)) ses.send({ t: 'f' }); } } input.spin = 0;
  if (going && body.lock) { if ((wishAt += dt) > .22 && ok('f', .6)) { ses.send({ t: 'f' }); wishAt = 0; } } else if (!body.lock) wishAt = 0; // al querer andar, se suelta solo
  if (going) face = wrap(face + wrap(Math.atan2(mx, mz) - face) * Math.min(1, dt * 14)); const yaw = g ? look.yaw : prop() ? propYaw : face;
  while (acc >= STEP) {
    acc -= STEP; if (!live) { pend.length = out.length = 0; continue; }
    const i = { seq: ++seq, mx: r3(mx), mz: r3(mz), yaw: r3(yaw), jump: input.has('Space') || input.jump ? 1 : 0, dash: input.dash ? 1 : 0 }, was = body.gr; input.jump = false; input.dash = 0; const vy = body.vy;
    if (step(body, i, SHOPS[mir.shop].boxes)) { wob.roll = Math.atan2(body.vx, body.vz); snd.play('rueda'); hud.press('d'); world.fx.burst('humo', body.x, body.y + .2, body.z, 7, 1.6, .28, .5); }
    if (was && !body.gr && i.jump) { snd.play('salto'); sqv = 5; } if (!was && body.gr && vy < -2) { sqv = -4 - Math.min(5, -vy * .5); snd.play('toc', Math.min(6, -vy * .7), .6); }
    pend.push(i); out.push([i.seq, i.mx, i.mz, i.yaw, i.jump | i.dash * 2]); if (pend.length > 90) pend.shift();
  }
  if (out.length >= 2) { for (; out.length;) ses.send({ t: 'i', q: out.splice(0, 12), p: r3(look.pitch), v: g && input.hold && !open && mir.ph === 'seek' ? 1 : 0, a: aimT?.id || 0 }); }
  const k = Math.exp(-dt * 11); err = err.map(e => e * k); for (let n = Math.ceil(dt / .012), h = dt / n; n--;) { sqv += (-sq * 240 - sqv * 15) * h; sq += sqv * h; }
  // Contoneo de la cosa propia, calculado aquí para que responda al momento
  const sp = Math.hypot(body.vx, body.vz), o = mir.things.get(me()?.tid); wob.y = 0;
  if (prop() && body.dt > 0) { const a = (1 - body.dt / DASH_T) * 6.283; wob.tx = Math.sin(wob.roll) * a; wob.tz = Math.cos(wob.roll) * a; } else if (prop() && sp > .35 && body.gr) { wob.ph += dt * (7 + sp * 2.4); const s = Math.sin(wob.ph) * .17 * Math.min(1, sp / 2); wob.tx = body.vz / sp * s; wob.tz = -body.vx / sp * s; wob.y = Math.abs(Math.cos(wob.ph)) * .05; } else { wob.tx = o && Math.hypot(o.tx, o.tz) < 1.4 ? o.tx : 0; wob.tz = o && Math.hypot(o.tx, o.tz) < 1.4 ? o.tz : 0; }
  if (sp > .8 && body.gr && !body.dt && (stepAt -= dt * sp) <= 0) { stepAt = g ? 1.55 : prop() ? .62 : .8; snd.play(prop() ? 'toc' : 'paso', prop() ? 1.6 : g ? 1 : 0, g ? .5 : .55); }
}
const r3 = v => Math.round(v * 1000) / 1000, ok = (k, s) => (cools[k] || 0) <= now() && ((cools[k] = now() + s), true);

// ---------- Órdenes ----------
function act(a) {
  if (mode !== 'game' || open || !ses || !a) return; snd.unlock(); const M = me(); if (a === 'salto') { input.jump = true; return; } if (a[0] === 'g' && a.length === 2) { if (ok('g', 1.5)) ses.send({ t: 'e', i: +a[1] }); return; } if (!M || !body) return;
  if (guard()) { if (a === 'v') hud.press('v'); if (a === 'e') { if (mir.ph === 'seek' && M.fcd <= 0 && M.stun <= 0) { ses.send({ t: 'l' }); hud.press('l'); } else snd.play('nada'); } return; }
  if (M.jar > 0) return;
  if (a === 'm') { if (aimT && ok('m', .5)) { ses.send({ t: 'm', id: aimT.id }); hud.press('m'); } else if (!aimT) snd.play('nada'); }
  else if (a === 'f') { if (prop() && ok('f', .18)) { ses.send({ t: 'f' }); hud.press('f'); } else if (!prop()) { snd.play('nada'); hud.gain('', 'Primero conviértete en algo'); } }
  else if (a === 'e') { if (M.kcd <= 0 && ok('k', .4)) { ses.send({ t: 'k' }); hud.press('k'); sqv = 4; } else snd.play('nada'); }
  else if (a === 'y') { if (prop() && M.decoys > 0 && body.gr && ok('y', .5)) { ses.send({ t: 'y' }); hud.press('y'); } else snd.play('nada'); }
  else if (a === 'x') { if (prop() && ok('m', .5)) ses.send({ t: 'x' }); }
  else if (a === 'd') { if (body.cd <= 0) { if (body.lock) { ses.send({ t: 'f' }); setTimeout(() => (input.dash = 1), 90); } else input.dash = 1; } else snd.play('nada'); }
  else if (a === 'r') input.spin += .8;
}

// ---------- Sucesos ----------
const RX = { x: 1, z: 0 }; const at = m => { const d = Math.hypot(m.x - world.cam.position.x, m.z - world.cam.position.z); return [Math.max(0, 1 - d / 15) ** 1.4, clamp(((m.x - world.cam.position.x) * RX.x + (m.z - world.cam.position.z) * RX.z) / (d + 1), -1, 1)]; };
const name = id => mir.players.get(id)?.name || 'Alguien', sound = (k, m, n = 0) => { if (mode === 'menu') return; const [v, p] = at(m); snd.play(k, n, v, p); };
const bump = k => { if (!calm() && mode === 'game') world.bump(k); };
function event(type, m) {
  if (type === 'body') { correct(); return; } if (type === 'hi') { world.setShop(mir.shop); restart(); if (mode === 'game') stage(true); return; }
  if (type === 'roster') { lobby(); return; } if (type === 'phase') { world.setShop(mir.shop); stage(false); return; }
  const mine = mir.id, F = world.fx; if (m.x !== undefined) switch (m.k) {
    case 'puf': F.burst('humo', m.x, m.y, m.z, 16, 2.2, .46, .7); F.burst('chispa', m.x, m.y, m.z, 9, 3, .15, .7); sound('puf', m, m.n); if (body && Math.hypot(m.x - body.x, m.z - body.z) < .5) { sq = -.45; sqv = 7; } break;
    case 'son': sound('son', m, m.n); for (let i = 0; i < 9; i++) setTimeout(() => F.one('nota', m.x + (Math.random() - .5) * .5, m.y + .25, m.z + (Math.random() - .5) * .5, (Math.random() - .5) * .6, 1, (Math.random() - .5) * .6, .3, 1.4), i * 280); break;
    case 'golpe': sound('golpe', m); F.burst('polvo', m.x, m.y, m.z, 10, 2, .22, .6); F.burst('chispa', m.x, m.y, m.z, 5, 2.6, .13, .4); break;
    case 'silbo': sound('silbo', m); F.one('nota', m.x, m.y + .4, m.z, 0, .9, 0, .3, 1.2); break;
    case 'toc': sound('toc', m, m.n); F.burst('polvo', m.x, m.y + .05, m.z, 4, 1, .18, .5); break; case 'rueda': sound('rueda', m); F.burst('humo', m.x, m.y, m.z, 7, 1.5, .28, .5); break;
    case 'risa': sound('risa', m); F.burst('chispa', m.x, m.y + .2, m.z, 6, 1.6, .15, .7); break; case 'hipo': sound('hipo', m); F.burst('humo', m.x, m.y + .3, m.z, 3, .8, .2, .6); break;
    case 'destello': { sound('destello', m); const g = mir.guards.get(m.id); if (g) g.flash = 1; if (m.id === mine) bump(.35); break; }
    case 'puaj': { sound('puaj', m); F.burst('polvo', m.x, m.y, m.z, 14, 3, .24, .6); if (m.g === mine) { bump(.55); hud.gain('Era ' + TYPES[m.ty].n, 'Inocente: menos energía'); } break; }
    case 'trampa': F.burst('confeti', m.x, m.y, m.z, 40, 4.4, .13, 1.8, 5); F.burst('humo', m.x, m.y, m.z, 10, 2.4, .4, .6); sound('trampa', m); if (m.g === mine) { bump(.8); hud.word('¡Un señuelo!', 'cortesía de ' + name(m.d)); } else if (m.d === mine) hud.gain('+40', 'Picaron tu señuelo'); break;
    case 'atasco': sound('atasco', m); F.burst('humo', m.x, m.y, m.z, 22, 2, .5, 1); if (m.id === mine) { bump(1); hud.word('Aspiradora atascada', 'demasiadas cosas inocentes'); } break;
    case 'caza': F.burst('confeti', m.x, m.y, m.z, 46, 4.8, .14, 2, 5); F.burst('humo', m.x, m.y, m.z, 14, 2.6, .5, .7); if (m.g === mine) { snd.play('caza'); bump(.6); hud.word('¡Pillado!', name(m.d) + (m.ty === DUENDE ? '' : ' era ' + TYPES[m.ty].n)); hud.gain('+100', ''); } else if (m.d === mine) { snd.play('caza', 0, .8); bump(1); hud.word('¡Al frasco!', 'te aspiró ' + name(m.g)); } else sound('caza', m); break;
  } else switch (m.k) {
    case 'travesura': if (m.n > 0) { snd.play('travesura', m.n); hud.gain('+' + m.n, m.n >= 40 ? '¡En sus narices!' : m.n >= 20 ? 'Buen susto' : 'Lo oyó de lejos'); } else if (mir.ph === 'seek') hud.gain('', 'No había nadie cerca para asustarse'); break;
    case 'cebo': snd.play('cebo'); hud.gain('', 'Señuelo puesto. Ahora, vete de aquí'); break; case 'fijo': snd.play(m.on ? 'fijo' : 'suelto'); if (m.on) { sqv = -3; } break;
    case 'nocabe': snd.play('nada'); hud.gain('', 'Aquí no cabes con esa forma'); break; case 'libre': snd.play('libre'); fresh = true; hud.word('¡Te escapaste!', 'vuelve a esconderte'); break; case 'lista': snd.play('libre'); hud.gain('', 'La aspiradora vuelve a tirar'); break; case 'cosquillas': hud.gain('', '¡Cosquillas! Te han visto temblar'); break;
    case 'gesto': { const p = mir.players.get(m.id); if (p) { p.em = EMO[m.i]; p.emAt = now(); } snd.play('ui'); break; }
  }
}
const EMO = ['(^_^)/', '(¬‿¬)', '(>_<)', 'ヽ(°〇°)ﾉ'];
function restart() { body = null; pend = []; out = []; fresh = true; aimT = null; world.fx.clear(); }
const WIN = ['ヽ(^o^)ノ', '(*^▽^*)', '(⌐■_■)', '\\(★ω★)/'], LOSE = ['(；一_一)', '(>_<)', '(´･_･`)', '(；ω；)'], MID = ['(^_^)b', '(・ω・)ノ'];
let endAt = 0, hadLock = false;
function stage(first) {
  const g = guard(), ph = mir.ph; if (ph === 'hide' || ph === 'lobby' || first) restart(); $('final').hidden = true; document.body.dataset.ph = ph; snd.setMood(ph === 'seek' ? 'seek' : 'tienda'); lobby(); if (mode !== 'game') { shot = null; return; } hud.clear(); hud.actions(ph === 'end' || ph === 'final' ? null : g ? 'g' : 'd');
  if (ph === 'lobby') { hud.open(); return; }
  if (ph === 'hide') { if (!input.touch && !open && hadLock) input.lock(); snd.play('telon'); hud.curtain(g ? 'Eres guardián' : 'Eres un duende', g ? 'Memoriza la tienda: luego habrá algo que no estaba' : 'Escóndete antes de que entren los guardianes', first && mir.left < HIDE - 3 ? 900 : 2100); }
  else if (ph === 'seek') { if (first) hud.curtain(g ? 'Eres guardián' : 'Eres un duende', 'La búsqueda ya empezó', 1500); if (g) { restart(); if (!first) hud.word('¡A buscar!', 'los duendes ya están dentro'); } else if (!first) hud.word('Ya entran', 'quietos todos'); snd.play('campana'); }
  else {
    endAt = now(); hadLock = input.locked || hadLock; unlockMouse(); input.reset(); const fin = ph === 'final', L = [...mir.players.values()].map(p => ({ id: p.id, name: p.name, c: p.c, me: p.id === mir.id, pts: p.sc, r: mir.res?.find(r => r.id === p.id) })).sort((a, b) => b.pts - a.pts), pos = L.findIndex(p => p.me), my = L[pos]?.r; if (fin) { cfg.played++; save(); }
    const pick = a => a[(Math.random() * a.length) | 0], sub = my ? (my.g ? (my.got ? `Llenaste ${my.got} ${my.got === 1 ? 'frasco' : 'frascos'} esta ronda.` : 'Tu frasco se quedó vacío.') : my.fell ? `Te pillaron ${my.fell} ${my.fell === 1 ? 'vez' : 'veces'}. Sumaste ${my.pts}.` : `Nadie dio contigo. Sumaste ${my.pts}.`) : '';
    snd.play(fin ? (pos === 0 ? 'gana' : 'fin') : 'campana'); setTimeout(() => { if (mir.ph === ph && mode === 'game') $('f-ya').textContent = fin ? 'Otra partida' : 'Siguiente ronda', $('f-ya').hidden = !ses?.host, hud.result({ kao: fin ? pick(pos < 1 ? WIN : pos < 4 ? MID : LOSE) : pick(MID), title: fin ? (pos === 0 ? '¡Ganaste!' : `Gana ${L[0].name}`) : 'Se encienden las luces', sub: fin && pos > 0 ? `Quedaste en el puesto ${pos + 1}. ${sub}` : sub, list: L.map(p => ({ ...p, note: p.r ? (p.r.g ? (p.r.got ? `${p.r.got} al frasco` : '') : p.r.ty === DUENDE ? '' : 'era ' + TYPES[p.r.ty].n.replace(/^una? /, '')) : '' })) }); }, fin ? 1500 : 1100);
  }
}

// ---------- Cámara ----------
let shot = null, cut = 0; const cp = [0, 2, 5], cl = [0, 1, 0]; let off = 0; const end_ = () => mir.ph === 'end' || mir.ph === 'final';
function camera(dt, t) {
  const cam = world.cam, S = SHOPS[mir.shop], tall = innerWidth < innerHeight; let fov = tall ? 72 : 60, wantOff = 0;
  if (mode === 'menu') {
    if (!shot || (cut -= dt) <= 0) shot = compose(S) || shot;
    if (shot) { const o = mir.things.get(shot.id); if (!o || o.ty === DUENDE || Math.hypot(o.x - shot.x, o.z - shot.z) > .7) { if ((shot.lost = (shot.lost || 0) + dt) > .8) cut = 0; } const a = shot.a + Math.sin((t - shot.t) * .16) * .24, r = shot.r; cam.position.set(shot.x + Math.sin(a) * r, shot.y + shot.up + Math.sin(t * .3) * .04, shot.z + Math.cos(a) * r); cam.lookAt(shot.x, shot.y + shot.h * .62, shot.z); peek(shot.id, a, t); fov = 44; if (t - shot.t > .8) for (const q of mir.guards.values()) if (Math.hypot(q.x - cam.position.x, q.z - cam.position.z) < 1.15) cut = 0; wantOff = tall ? 0 : -.21; }
  } else if (mir.ph === 'end' || mir.ph === 'final') { // paseo por los escondites
    const R = (mir.res || []).filter(r => !r.g && r.ty !== DUENDE), k = R.length ? Math.floor((t - endAt) / 2.6) % R.length : 0, o = R[k]; if (o) { if (shot?.k !== k) shot = { ...compose(S, o), k }; const a = shot.a + (t - shot.t) * .1; cam.position.set(o.x + Math.sin(a) * shot.r, o.y + shot.up, o.z + Math.cos(a) * shot.r); cam.lookAt(o.x, o.y + shot.h * .6, o.z); peek(o.tid, a, t); fov = 48; } else { cam.position.set(Math.sin(t * .1) * 6, 2.7, 4.5); cam.lookAt(0, .8, -1); } wantOff = tall ? 0 : .15;
  } else if (body) {
    const g = guard(), jar = me()?.jar > 0 ? mir.guards.get(me().by) : null, ty = me()?.ty, h = jar || g ? 1.35 : ty === DUENDE || ty === undefined ? .5 : clamp(TYPES[ty].h * .8, .36, 1.3), base = jar ? jar : { x: body.x + err[0], y: body.y + err[1], z: body.z + err[2] };
    const s = Math.min(1, dt * 22); if (Math.hypot(eye.x - base.x, eye.z - base.z) > 2.5) Object.assign(eye, { x: base.x, y: base.y + h, z: base.z }); eye.x += (base.x - eye.x) * s; eye.z += (base.z - eye.z) * s; eye.y += (base.y + h - eye.y) * Math.min(1, dt * 12);
    const cy = Math.cos(look.pitch), fx = Math.sin(look.yaw) * cy, fy = Math.sin(look.pitch), fz = Math.cos(look.yaw) * cy, side = (g ? .64 : .24) * (tall ? .35 : 1), dist = (tall ? .75 : 0) + (g ? 2.35 : jar ? 3 : 1.95 + (ty !== DUENDE && ty !== undefined ? TYPES[ty].h * .75 + TYPES[ty].r : .3));
    const sd = free(eye.x, eye.y + .12, eye.z, -Math.cos(look.yaw), 0, Math.sin(look.yaw), side, S.boxes, .1), px = eye.x - Math.cos(look.yaw) * sd, py = eye.y + .16, pz = eye.z + Math.sin(look.yaw) * sd; let d = free(px, py, pz, -fx, -fy, -fz, dist, S.boxes, .12);
    for (const [p, v, l] of [[px, -fx, W / 2 - .22], [pz, -fz, D / 2 - .22]]) if (Math.abs(v) > 1e-4) d = Math.min(d, Math.max(.05, (Math.sign(v) * l - p) / v)); if (-fy > .001) d = Math.min(d, (H - .35 - py) / -fy); if (fy > .001) d = Math.min(d, Math.max(.05, (py - .16) / fy));
    eye.d += (d - eye.d) * (d < eye.d ? 1 : Math.min(1, dt * 5)); cam.position.set(px - fx * eye.d, py - fy * eye.d, pz - fz * eye.d); cam.lookAt(px + fx * 9, py + fy * 9, pz + fz * 9); fov += body.dt > 0 ? 9 : input.hold && g && mir.ph === 'seek' ? -4 : 0;
  }
  if (Math.abs(cam.fov - fov) > .05) cam.fov += (fov - cam.fov) * (mode === 'menu' ? 1 : Math.min(1, dt * 9)); off += (wantOff - off) * (mode === 'menu' ? 1 : Math.min(1, dt * 3)); const offY = !tall ? 0 : mode === 'menu' ? .3 : end_() ? .29 : 0; if (Math.abs(off) > .002 || offY) cam.setViewOffset(innerWidth, innerHeight, off * innerWidth, offY * innerHeight, innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix(); RX.x = -Math.cos(look.yaw); RX.z = Math.sin(look.yaw);
}
function peek(id, a, t) { // el escondido se gira a mirar a la cámara, con un saltito
  const o = mir.things.get(id); if (!o) return; const k = clamp((t - shot.t - .35) / .45, 0, 1), e = k * k * (3 - 2 * k); o.yaw += wrap(a - o.yaw) * e; if (Math.abs(o.tx) + Math.abs(o.tz) < .5) o.tz += Math.sin(k * Math.PI * 2) * .13 * (1 - k);
}
function compose(S, at) { // busca un encuadre despejado delante de alguien escondido
  let best = null, bs = -1e9; const all = [...mir.things.values()], L = at ? [at] : [...mir.gob.values()].map(g => mir.things.get(g.tid)).filter(o => o && o.ty !== DUENDE), base = at && mir.things.get(at.tid);
  for (const o of L) for (const low of [0, 1]) for (let k = 0; k < 20; k++) {
    const h = TYPES[o.ty].h, up = low ? h * .62 + .06 : .34 + h * .55, r = 1.55 + h * 1.3, a = (o.yaw ?? base?.yaw ?? 0) + (k & 1 ? -1 : 1) * ((k + 1) >> 1) * .32, ey = o.y + h * .7, dy = up - h * .7, n = Math.hypot(r, dy), sx = Math.sin(a), cx = Math.cos(a), f = free(o.x, ey, o.z, sx * r / n, dy / n, cx * r / n, n + .3, S.boxes, .1), R = Math.min(r, Math.max(.9, f - .15)), x = o.x + sx * R, z = o.z + cx * R; if (Math.abs(x) > W / 2 - .3 || Math.abs(z) > D / 2 - .3) continue;
    let near = 9, clutter = 0; for (const q of mir.guards.values()) near = Math.min(near, Math.hypot(q.x - x, q.z - z)); for (const q of all) { if (q.id === o.id || q.id === o.tid || Math.abs(q.y - o.y) > 1) continue; const u = clamp((q.x - o.x) * sx + (q.z - o.z) * cx, 0, R + .2); if (u > .1 && Math.hypot(q.x - o.x - sx * u, q.z - o.z - cx * u) < (TYPES[q.ty]?.r ?? .2) + .12) clutter++; }
    const back = free(o.x, o.y + h + .3, o.z, -sx, 0, -cx, 7, S.boxes, 0), s = R / r * 8 - k * .06 - low * .8 - Math.min(3, clutter) * 1.6 + Math.min(6, back) * .6 - (o.y > 1.2 ? 1 : 0) + (at ? 0 : Math.random() * 1.5) - (near < 1.7 ? 6 : 0) - (!at && o.id === shot?.id ? 4 : 0); if (s > bs) { bs = s; best = { id: o.id, x: o.x, y: o.y, z: o.z, h, a, r: R, up, t: now() }; }
  }
  cut = 11; return best || (at ? { x: at.x, y: at.y, z: at.z, h: TYPES[at.ty].h, a: 0, r: 1.4, up: .8, t: now() } : null);
}

// ---------- Interfaz en marcha ----------
let lateAt = 0, lastS = -1, team = 0, tipK = null, tipAt = 0; const M_jar = () => me()?.jar > 0;
function coach() {
  if (!cfg.tips || !me()) return null; const M = me(), tac = input.touch, K = (k, t) => (tac ? t : [k]); if (mir.ph === 'end' || mir.ph === 'final') return null;
  if (!input.locked && !input.nolock && !tac) return ['Haz clic para mirar con el ratón. ', ['WASD'], ' para andar']; if (guard()) { if (mir.ph === 'hide') return ['Pasea y memoriza dónde está cada cosa. Los duendes se están colando ahora mismo']; if (M.stun > 0) return ['La aspiradora tose. Espera un momento']; if (M.got === 0) return ['Apunta a lo que te parezca raro y ', K('mantén clic', 'mantén Aspirar'), '. Si es inocente, pierdes energía']; return null; }
  if (M.jar > 0) return [`Estás en el frasco de ${name(M.by)}. Sales en ${Math.ceil(M.jar)}`]; if (M.ty === DUENDE) return aimT ? null : ['Mira un objeto de cerca para convertirte en él']; if (!body?.lock && mir.ph !== 'lobby' && M.breath > .4 && cfg.played < 3) return ['Busca un sitio creíble y ', K('F', 'toca Quieto'), ' para no temblar']; if (mir.ph === 'seek' && body?.lock && M.breath < .3) return ['Te quedas sin aliento: muévete un poco o te dará hipo']; if (mir.ph === 'seek' && M.pts < 60 && cfg.played < 3) return [K('E', 'Travesura'), ' hace ruido: si el guardián está cerca, son muchos puntos']; return null;
}
function interfaz(dt, t) {
  const M = me(), ph = mir.ph, g = guard(), end = ph === 'end' || ph === 'final'; hud.clock(mir.left, ph === 'hide' ? HIDE : ph === 'seek' ? SEEK : ph === 'lobby' ? 1 : ph === 'final' ? REST + 5 : REST); $('reloj').hidden = ph === 'lobby' || end; hud.phase(end ? '' : ph === 'lobby' ? '' : ph === 'hide' ? (g ? 'Los duendes se esconden' : 'Escóndete') : g ? 'Encuentra a los duendes' : 'Que no te encuentren');
  const s = Math.ceil(mir.left); if (s !== lastS) { if (((ph === 'hide' && s <= 5) || (ph === 'seek' && s <= 10)) && s > 0) snd.play('reloj', s <= 3 ? 1 : 0); if (ph === 'seek' && s === 25) { snd.setMood('prisa'); hud.word('Últimos segundos'); } lastS = s; if (end) $('f-sig').textContent = (ph === 'final' ? 'Otra partida, con los papeles cambiados, en ' : 'Se cambian los papeles en ') + Math.max(0, s) + ' s'; }
  if (t > team) { team = t + .25; hud.team([...mir.players.values()].filter(p => ph === 'lobby' || end || mir.isGuard(p) === g).map(p => { const q = mir.gob.get(p.id); return { id: p.id, name: p.name, c: p.c, pts: g || end || ph !== 'seek' ? undefined : q?.pts, jar: !g && !end && !!(q?.fl & 2) }; }), mir.id); $('equipo').hidden = end; $('puntos').hidden = end || ph === 'lobby'; const c = coach(), ck = c && c.map(x => (Array.isArray(x) ? x[0] : x)).join('').replace(/\d+/, ''); if (ck !== tipK) { tipK = ck; tipAt = t; } hud.tip(c && (t - tipAt < 9 || M_jar()) ? c : null); }
  if (!M || end) { hud.vital('', null); hud.fear(0); hud.target('', ''); $('mira').hidden = true; } else {
    $('mira').hidden = false; hud.points(M.pts);
    if (g) { hud.vital(M.stun > 0 ? 'Atascada' : 'Energía', ph === 'seek' ? M.energy / 100 : null, M.stun > 0 || M.energy < 25); hud.pull(input.hold && ph === 'seek' && M.stun <= 0 ? M.suck : 0); hud.state('v', { off: ph !== 'seek' || M.stun > 0, on: input.hold }); hud.state('l', { cd: ph === 'seek' ? M.fcd : 0, off: ph !== 'seek' }); hud.target(input.touch ? '' : 'Clic', ph === 'seek' && aimT && !input.hold ? 'Aspirar ' + (aimT.ty === DUENDE ? 'al duende' : TYPES[aimT.ty].n) : ''); hud.fear(0); }
    else {
      const jar = M.jar > 0, p = prop(); hud.pull(0); hud.vital(M.pull > 0 ? '¡Te aspiran! Rueda' : 'Aliento', ph === 'seek' && !jar && (body?.lock || M.breath < .97 || M.pull > 0) ? (M.pull > 0 ? 1 - M.pull : M.breath) : null, M.pull > 0 || M.breath < .25); hud.state('m', { off: jar || !aimT }); hud.state('f', { off: jar || !p, on: body?.lock }); hud.label('f', body?.lock ? 'Soltarse' : 'Quieto'); hud.state('k', { cd: M.kcd, off: jar }); hud.state('y', { n: M.decoys, off: jar || !p || !M.decoys || ph === 'lobby' }); hud.state('d', { cd: body?.cd || 0, off: jar, on: M.pull > 0 }); hud.state('r', { off: !p }); hud.target(input.touch ? '' : 'Clic', aimT && !jar ? (M.ty === DUENDE ? 'Convertirte en ' : 'Cambiar a ') + TYPES[aimT.ty].n.replace(/^una? /, m => m) : '');
      let d = 99; for (const q of mir.guards.values()) if (body) d = Math.min(d, Math.hypot(q.x - body.x, q.z - body.z)); const k = ph === 'seek' && !jar ? clamp(1 - (d - 1.2) / 4.5, 0, 1) : 0; hud.fear(M.pull > 0 ? .6 + M.pull * .4 : k * .8, M.pull > 0); if (k > .1 && (lateAt -= dt) <= 0) { lateAt = 1.15 - k * .65; snd.play('late', 0, k); } if (M.pull > 0 && ok('tira', .16)) snd.play('tira', 0, .6);
    }
  }
  // Nombres: los tuyos siempre; los guardianes, cuando están a la vista
  const L = []; const tag = (p, x, y, z, far) => { if (Math.hypot(x - world.cam.position.x, z - world.cam.position.z) < far) L.push({ x, y, z, t: p.name, e: p.em && t - p.emAt < 2.4 ? p.em : '' }); };
  if (end) for (const r of mir.res || []) { const p = mir.players.get(r.id); if (p && !r.g) tag(p, r.x, r.y + (r.ty === DUENDE ? .75 : TYPES[r.ty].h + .12), r.z, 4); }
  else { for (const q of mir.guards.values()) { const p = mir.players.get(q.id); if (p && q.id !== mir.id) tag(p, q.x, q.y + 1.72, q.z, g ? 20 : 9); } if (!g) for (const q of mir.gob.values()) { const p = mir.players.get(q.id), o = mir.things.get(q.tid); if (p && o && q.id !== mir.id) tag(p, o.x, o.y + (o.ty === DUENDE ? .72 : TYPES[o.ty].h + .12), o.z, 30); } const p = mir.mine; if (prop() && body && !M.jar) L.unshift({ x: body.x, y: body.y + TYPES[M.ty].h + .1, z: body.z, t: 'tú', me: 1 }); if (p?.em && t - p.emAt < 2.4 && body) L.push({ x: body.x, y: body.y + (g ? 1.7 : .9), z: body.z, t: '', e: p.em }); }
  hud.names(L, world.cam, innerWidth, innerHeight);
}

// ---------- Bucle ----------
let last = now(), md = 1; const NONE = new Map();
function frame() {
  requestAnimationFrame(frame); const t = now(), real = t - last; last = t; const dt = clamp(real, .001, .1); if (!document.hidden && !$('telon').classList.contains('cerrado')) world.adapt(real * 1000); if (world.shop.id < 0) return;
  mir.sample(t, ses?.host ? .06 : .11); const game = mode === 'game', end = mir.ph === 'end' || mir.ph === 'final'; if (game && !end) drive(dt); camera(dt, t);
  const g = guard(), S = SHOPS[mir.shop]; if (game && body && !end && !(me()?.jar > 0) && (!g || mir.ph === 'seek')) { const c = world.cam, e = c.matrixWorld.elements; c.updateMatrixWorld(); const old = aimT; aimT = mir.aim(c.position, { x: -e[8], y: -e[9], z: -e[10] }, { x: body.x, y: body.y, z: body.z }, g ? REACH : 3.6, g, S.solid); if (g && input.hold && old && mir.things.get(old.id) === old && aimT !== old && Math.hypot(old.x - body.x, old.z - body.z) < REACH) { const a = Math.abs(wrap(Math.atan2(old.x - body.x, old.z - body.z) - look.yaw)); if (a < .5) aimT = old; } } else aimT = null; // mientras aspira, no suelta la presa por un temblor
  const own = game && body && me() && !g && !end && !(me().jar > 0) ? { tid: me().tid, x: body.x + err[0], y: body.y + err[1] + wob.y, z: body.z + err[2], yaw: me().ty === DUENDE ? face : propYaw, tx: wob.tx, tz: wob.tz, gr: body.gr } : null;
  if (own && body.lock) { propYaw = own.yaw = body.yaw; } let guards = mir.guards; if (game && g && body && !end && guards.has(mir.id)) { const q = guards.get(mir.id); q.x = body.x + err[0]; q.y = body.y + err[1]; q.z = body.z + err[2]; q.yaw = look.yaw; q.pitch = look.pitch; if (aimT && input.hold && me()?.stun <= 0 && mir.ph === 'seek') { q.fl |= 1; q.aim = aimT.id; } }
  const owners = new Map(); if (end) for (const r of mir.res || []) { if (!r.g) owners.set(r.tid, 0); } else if (!g) for (const q of mir.gob.values()) owners.set(q.tid, 0);
  world.mood(mir.ph === 'seek' ? (mode === 'menu' ? .55 : 0) : end ? 1 : .8, dt); world.draw({ things: mir.things, guards, players: mir.players, guard: g && !end, mine: own, owners, me: game ? mir.id : 0, target: aimT?.id, jar: me()?.jar > 0, near: game && !end && eye.d < .55, sq, cheer: mir.ph === 'final' ? 'd' : '' }, dt, t);
  let vk = 0, vp = 0; if (mode === 'game') for (const q of mir.guards.values()) if (q.fl & 1) { const v = q.id === mir.id ? 1 : at(q)[0] * .8; if (v > vk) { vk = v; vp = q.pk || 0; } } snd.vacuum(end ? 0 : vk, vp);
  if (game) interfaz(dt, t);
}

// ---------- Sesión ----------
function begin(s, m) {
  ses?.close(); ses = s; mode = m; document.body.dataset.mode = m; startAt = now(); world.reset(); mir = new Mirror(event); s.onmsg = x => { try { mir.recv(x, now()); } catch (e) { console.warn('mensaje ignorado', e); } }; s.onclose = lost;
  $('hud').hidden = m !== 'game'; $('menu').classList.toggle('fuera', m === 'game'); if (m === 'game') { sheet(null); hud.role = 'x'; } else { hud.clear(); hud.fear(0); $('sala').hidden = true; document.body.dataset.ph = ''; } s.start(); $('p-copiar').hidden = !s.code;
}
function attract() { hash(''); snd.setMood('menu'); begin(net.localSession(null, { ahead: 34, seek: 260, hide: 24, shop: cfg.played % 2 }), 'menu'); view('inicio'); shot = null; }
async function lost() { // se fue el anfitrión: alguien toma el relevo en la misma sala
  const old = ses, id = ++busy, carry = mir.ph === 'lobby' ? null : { shop: mir.shop, no: mir.no, sc: Object.fromEntries([...mir.players.values()].filter(p => !p.bot).map(p => [p.name, p.sc])), tm: Object.fromEntries([...mir.players.values()].filter(p => !p.bot).map(p => [p.name, p.tm])) }; hud.curtain('Se fue la luz', 'Buscando quién enciende la tienda', 60000);
  await new Promise(r => setTimeout(r, Math.random() * 900)); if (id !== busy) return;
  try { const s = await net.rejoin(old, who(), carry); if (id !== busy) return s.close(); begin(s, 'game'); hash(s.code || ''); hud.gain('', s.host ? 'Ahora la tienda la lleva tu navegador' : 'Seguimos jugando'); }
  catch { if (id === busy) { begin(net.localSession(who(), { carry }), 'game'); hash(''); hud.gain('', 'Se cortó la conexión: sigues con bots'); } }
}
const NET = { 'sin-red': 'No hay conexión con el servicio que presenta a los jugadores.', llena: 'Esa sala ya está completa.', nadie: 'Nadie tiene abierta esa sala.', timeout: 'La sala no contesta.' };
async function connect(tit, txt, fn, fail) { const id = ++busy; snd.unlock(); $('e-tit').textContent = tit; $('e-txt').textContent = txt; view('espera'); say(''); try { const s = await fn(); if (id !== busy) return s.close(); begin(s, 'game'); hash(s.code || ''); return s; } catch (e) { if (id === busy) fail(e.message); } }
const solo = note => { busy++; begin(net.localSession(who(), { shop: 0 }), 'game'); hash(''); if (note) setTimeout(() => hud.gain('', note), 2300); };
const say = t => ($('estado').textContent = t), view = v => { for (const e of document.querySelectorAll('[data-v]')) e.hidden = e.dataset.v !== v; };
const hash = c => history.replaceState(null, '', location.pathname + location.search + (c ? '#' + c : '')), link = () => location.origin + location.pathname + (new URLSearchParams(location.search).has('broker') ? location.search : '') + '#' + ses.code;
async function copy(b) { let done = true; try { await navigator.clipboard.writeText(link()); } catch { const a = el('textarea'); a.value = link(); document.body.append(a); a.select(); try { done = document.execCommand('copy'); } catch { done = false; } a.remove(); } const t = b.textContent; b.textContent = done ? 'Enlace copiado' : 'Copia la dirección de arriba'; setTimeout(() => (b.textContent = 'Copiar enlace'), 1800); }
function lobby() {
  const on = mode === 'game' && mir.ph === 'lobby'; $('sala').hidden = !on; if (!on) return; if (!input.touch) unlockMouse(); $('s-cod').textContent = ses?.code || ''; const L = [...mir.players.values()].filter(p => !p.bot), host = ses?.host; $('s-ir').hidden = !host; $('s-copiar').hidden = !ses?.code; $('s-txt').textContent = L.length < 2 ? 'Pasa el enlace y espera. Los sitios libres los ocupan bots.' : host ? 'Empieza cuando estéis todos.' : 'Falta que quien abrió la sala empiece.';
  const u = $('s-gente'); u.textContent = ''; for (const p of L) { const l = el('li', p.name + (p.id === mir.id ? ' (tú)' : '')); l.style.setProperty('--c', COLORS[p.c]); u.append(l); }
}
function sheet(k) {
  open = k; $('hoja').hidden = !k; if (ses) ses.paused = !!k && mode === 'game'; if (!k) return; unlockMouse(); input.reset(); for (const e of document.querySelectorAll('[data-h]')) e.hidden = !(e.dataset.h === k || (k === 'pausa' && e.dataset.h === 'ajustes')); $('p-txt').textContent = ses?.online ? 'La partida sigue sin ti: los demás no se detienen.' : 'La tienda espera.'; $('h-cerrar').hidden = k === 'pausa'; $(k === 'pausa' ? 'seguir' : 'h-cerrar').focus({ preventScroll: true }); document.querySelector('.libro').scrollTop = 0;
}
const resume = () => { const game = mode === 'game' && open; sheet(null); if (game && !['end', 'final'].includes(mir.ph) && mir.ph !== 'lobby') input.lock(); };
// ---------- Botones ----------
$('nombre').value = cfg.name; $('nombre').oninput = e => { cfg.name = e.target.value.slice(0, 14); save(); };
COLORS.forEach((c, i) => { const b = el('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', COLOR_NAMES[i]); b.innerHTML = `<svg viewBox="0 0 32 38"><path d="M4 32C7 18 13 10 20 6c5-3 9 0 7 4-1 2-4 1-4 1 2 6 4 14 6 21-8 4-17 4-25 0z" fill="${c}" stroke="#2a1a14" stroke-width="2.500" stroke-linejoin="round"/><circle cx="26" cy="11" r="3.200" fill="#f8e8c4" stroke="#2a1a14" stroke-width="2"/></svg>`; b.onclick = () => { cfg.c = i; save(); hats(); }; $('colores').append(b); });
const hats = () => [...$('colores').children].forEach((b, i) => b.setAttribute('aria-checked', i === cfg.c)); hats();
$('jugar').onclick = () => { input.lock(); connect('Buscando tienda abierta', 'Si no hay ninguna partida, abrimos una y los bots hacen compañía.', () => net.quickMatch(who()), w => solo(w === 'llena' ? 'Todas las tiendas están llenas: juegas con bots' : 'Sin conexión con otros jugadores: juegas con bots')); };
$('crear').onclick = () => connect('Abriendo tu tienda', 'Preparando un código para tus amistades.', () => net.createRoom(net.newCode(), who()), w => solo('No se pudo abrir la sala por falta de red: juegas con bots'));
$('solo').onclick = () => { snd.unlock(); input.lock(); solo(); }; $('v-codigo').onclick = () => { view('codigo'); $('c-err').textContent = ''; $('codigo').focus(); };
document.querySelector('[data-v=codigo]').onsubmit = e => { e.preventDefault(); const c = $('codigo').value.trim().toUpperCase(); if (!net.validCode(c)) { $('c-err').textContent = 'Son cinco letras o números, sin 0, 1, I ni O.'; return; } connect('Tocando la puerta', 'Sala ' + c, () => net.joinCode(c, who()), w => { view('codigo'); $('c-err').textContent = (NET[w] || NET.timeout) + (w === 'nadie' ? ' Revisa el código o crea una nueva.' : ''); }); };
for (const b of document.querySelectorAll('.volver')) b.onclick = () => { view('inicio'); hash(''); }; $('e-no').onclick = () => { busy++; view('inicio'); };
$('v-ayuda').onclick = () => sheet('ayuda'); $('v-ajustes').onclick = () => sheet('ajustes'); $('h-cerrar').onclick = () => resume(); $('seguir').onclick = () => resume(); $('b-pausa').onclick = () => sheet('pausa'); $('salir').onclick = $('f-salir').onclick = () => { busy++; sheet(null); unlockMouse(); attract(); }; $('p-copiar').onclick = $('s-copiar').onclick = e => copy(e.currentTarget);
$('f-ya').onclick = () => { if (ses?.match) { input.lock(); ses.match.skip(); } };
$('s-ir').onclick = () => { snd.unlock(); if (ses?.match) { input.lock(); ses.match.begin(); } };
for (const [id, k, f] of [['a-fx', 'fx', snd.setVolume], ['a-mus', 'mus', snd.setMusic], ['a-sen', 'sen', () => {}]]) { $(id).value = cfg[k]; $(id).oninput = e => { cfg[k] = +e.target.value; save(); f(cfg[k]); }; f(cfg[k]); } for (const [id, k] of [['a-inv', 'inv'], ['a-mov', 'calm'], ['a-tip', 'tips']]) { $(id).checked = cfg[k]; $(id).onchange = e => { cfg[k] = e.target.checked; save(); }; } $('a-cal').value = cfg.cal; $('a-cal').onchange = e => { cfg.cal = e.target.value; save(); world.setQuality(cfg.cal); };
const keys = (id, L) => { for (const [k, d] of L) { const t = el('dt'); for (const q of k.split(' ')) t.append(el('kbd', q), ' '); $(id).append(t, el('dd', d)); } }, tac = input.touch;
keys('ay-d', tac ? [['Izquierda', 'arrastra para andar'], ['Derecha', 'arrastra para mirar; toca para convertirte'], ['Botones', 'quieto, travesura, señuelo, rodar, girar y saltar']] : [['W A S D', 'andar'], ['Clic', 'convertirte en lo que miras'], ['F', 'quedarte quieto'], ['E', 'travesura'], ['C', 'dejar un señuelo'], ['Mayús', 'escapar rodando'], ['Q R', 'girar, o con la rueda'], ['Espacio', 'saltar a mesas y estantes'], ['X', 'volver a ser duende'], ['1 2 3 4', 'gestos']]);
keys('ay-g', tac ? [['Aspirar', 'mantenlo apretado apuntando a algo'], ['Destello', 'da cosquillas a los duendes cercanos']] : [['W A S D', 'andar'], ['Clic', 'mantenlo para aspirar'], ['E', 'destello: da cosquillas a los duendes cercanos'], ['Espacio', 'saltar']]);
document.addEventListener('click', e => { if (e.target.closest?.('button')) { snd.unlock(); snd.play('ui'); } }); addEventListener('keydown', e => { snd.unlock(); if (e.code === 'Escape') { if (open) { e.preventDefault(); resume(); } else if (mode === 'game' && !input.locked) sheet('pausa'); } if (e.code === 'KeyP' && mode === 'game' && e.target.tagName !== 'INPUT') open ? resume() : sheet('pausa'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'game' && !ses?.online && !open && !['end', 'final'].includes(mir.ph)) sheet('pausa'); });
if (location.hostname === 'localhost') window.cq = { get mir() { return mir; }, get ses() { return ses; }, get body() { return body; }, get mode() { return mode; }, get aim() { return aimT; }, get shot() { return shot; }, set cut(v) { cut = v; }, look, world, cfg, input, hud, act, get err() { return err; }, eye };
const code = location.hash.slice(1).toUpperCase(); attract(); if (net.validCode(code)) { hash(code); $('codigo').value = code; view('codigo'); say('Te invitaron a la sala ' + code); }
requestAnimationFrame(frame); setTimeout(() => hud.open(), 500);
