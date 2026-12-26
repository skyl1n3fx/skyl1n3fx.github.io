// Une todo: ajustes, sesión de red, entrada, sonido y escena.
import { View } from './view.js'; import { Hud, $ } from './hud.js'; import { Input } from './input.js'; import { Client } from './client.js';
import { CAST, EMOTES, cleanName } from './data.js'; import { TICK, ROUND, STOPS, WAGONS, TUNNEL, VAL, TYPES } from './train.js'; import { dirOf } from './sim.js'; import { CREAM, GOLD, VERM, CORAL, TEAL, SAGE, INK, SAND } from './ink.js';
import * as net from './net.js'; import * as snd from './audio.js';
const now = () => performance.now(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), calm = matchMedia('(prefers-reduced-motion: reduce)');
const set = { name: '', c: Math.floor(Math.random() * 6), vol: 0.7, mus: 0.5, shake: !calm.matches, qual: 'auto', played: 0 };
try { const s = JSON.parse(localStorage.getItem('expreso-estrella') || '{}'); for (const k in set) if (typeof s[k] === typeof set[k]) set[k] = s[k]; } catch { /* sin almacenamiento */ }
set.c = clamp(set.c | 0, 0, 5); set.vol = clamp(+set.vol || 0, 0, 1); set.mus = clamp(+set.mus || 0, 0, 1); if (!['auto', 'alta', 'baja'].includes(set.qual)) set.qual = 'auto';
const save = () => { try { localStorage.setItem('expreso-estrella', JSON.stringify(set)); } catch { /* idem */ } };
await Promise.race([Promise.all([document.fonts.load('30px "Emblema One"'), document.fonts.load('700 20px Jost'), document.fonts.load('500 20px Jost')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {});

const view = new View($('view')), hud = new Hud(view.items), input = new Input($('view'), $('stick'), $('pads')), fx = view.fx; let pr = 1, top = 1.5;
function quality() { top = Math.min(devicePixelRatio || 1, set.qual === 'baja' ? 0.7 : set.qual === 'alta' ? 2 : 1.5); pr = top; size(); }
const size = () => { view.size(innerWidth, innerHeight, pr); hud.z = clamp(Math.min(innerHeight / 760, innerWidth / 1300), 1, 2.4); document.documentElement.style.setProperty('--z', hud.z); };

// ---------- Sesión ----------
let ses = null, C = null, mode = 'menu', busy = 0, paused = false, V = null, aim = -1, dir = 8, emotes = [], learn = {}, tickS = 99, warned = -1, tun = false, resAt = 0, stop = 0;
const who = () => ({ name: cleanName(set.name), c: set.c }), quiet = () => !set.shake || calm.matches, bump = v => { if (mode === 'game' && !quiet()) view.shake = Math.max(view.shake, v); };
function begin(s, m) {
  ses?.close(); ses = s; mode = m; paused = false; emotes = []; tickS = 99; view.reset(); V = null; const c = C = new Client(x => s.send(x), (...e) => { if (c === C) event(...e); }, s.host);
  s.onmsg = x => { try { c.recv(x, now()); } catch (e) { console.warn('mensaje ignorado', e.message); } }; s.onclose = lost; s.start(); document.body.dataset.mode = m; $('result').hidden = true; hud.sign(''); hud.tip('', '');
  if (m === 'game') { input.reset(); input.on = true; hud.veil(null); $('chip').hidden = !s.code; $('chip').textContent = s.code ? 'Sala ' + s.code : ''; learn = set.played > 1 ? null : { at: 0 }; input.used = {}; document.activeElement?.blur?.(); } else input.on = false;
}
const menu = () => { busy++; begin(net.localSession(null), 'menu'); if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
const solo = keep => begin(net.localSession(who(), { seed: keep?.seed, keep }), 'game');
async function connect(job, text, fail) { const id = ++busy; snd.unlock(); hud.veil('dWait'); $('waitText').textContent = text; try { const s = await job(); if (id !== busy) { s.close(); return null; } begin(s, 'game'); return s; } catch (e) { if (id !== busy) return null; fail(e.message); return null; } }
const noNet = () => { solo(); hud.toast('No hay conexión con otros pasajeros: viajas con bots. (^_^;)', 6000); };
async function lost() { // el anfitrión se bajó: el viaje sigue desde donde iba
  const old = ses, keep = C.keep(), me = { ...who(), c: C.row?.c ?? set.c }, id = ++busy; hud.toast('El anfitrión se bajó del tren. Buscando relevo…'); ses = null;
  try { const s = await net.rejoin(old, me, keep); if (id !== busy) return s.close(); begin(s, 'game'); hud.toast(s.host ? 'Ahora el tren viaja en tu navegador.' : 'Seguimos en marcha.'); }
  catch { if (id === busy) { begin(net.localSession(me, { seed: keep?.seed, keep }), 'game'); hud.toast('Se cortó la conexión: sigues con bots. (^_^;)'); } }
}

// ---------- Sucesos ----------
const P = i => V?.ps[i] || C.world.players[i], name = i => C.ro[i]?.name ?? '', tint = i => CAST[C.ro[i]?.c ?? 0].a, STEAM = ['#fbf0d6', '#ead9b2'];
const say = (n, x, i, k = 1) => { if (mode !== 'game') return; if (i === undefined || i === C.me) return snd.play(n, x, k); const p = typeof i === 'object' ? i : P(i), d = p.x - view.cam.x; snd.play(n, x, clamp(1 - Math.abs(d) / 1500, 0, 1) * 0.75 * k, d / 900); };
const seen = x => Math.abs(x - view.cam.x) < 1500, foot = (p, n, v = 120) => { for (let i = 0; i < n; i++) fx.one(0, p.x + (Math.random() - 0.5) * 18, p.y - 4, (Math.random() - 0.5) * v - 60, -Math.random() * 50, 6 + Math.random() * 7, STEAM[i & 1], 0.45); };
function event(type, e, l) {
  const i = e?.[1], me = i === C.me && mode === 'game', p = Number.isInteger(i) && i >= 0 && i < 6 && C.world ? P(i) : null;
  switch (type) {
    case 'hi': fresh(); break; case 'ro': guests(); break;
    case 'fase': if (e === 'llega') finish(); else fresh(); break;
    case 'wait': if (mode === 'game' && !ses?.host) hud.tip('', 'Ya estás a bordo. Falta que quien abrió la sala dé la salida.'); break;
    case 'r': $('rNext').dataset.votes = `Quieren salir ya ${e.n} de ${e.of}. `; break;
    case 'e': emotes[e.s] = { text: EMOTES[e.i], until: now() / 1000 + 2.4 }; say('emote', e.i, e.s); break;
    case 'jump': view.squash[i] = -0.8; if (seen(p.x)) foot(p, 4); say('jump', 0, i); break;
    case 'land': view.squash[i] = Math.min(1, e[2] / 800); if (seen(p.x)) foot(p, e[2] > 600 ? 8 : 4, 220); say('land', e[2], i); break;
    case 'slide': foot(p, 7); say('slide', 0, i); break; case 'swim': say('swim', 0, i); break; case 'push': say('push', 0, i); foot(p, 3); break; case 'hook': say('hook', 0, i); break; case 'throw': say('throw', 0, i); break;
    case 'fling': say('fling', 0, i); for (let k = 0; k < 7; k++) fx.one(1, p.x, p.y - 40, p.vx * 0.5 + (Math.random() - 0.5) * 200, p.vy * 0.4 + (Math.random() - 0.5) * 200, 4, CREAM, 0.35); break;
    case 'splash': if (seen(p.x)) fx.burst(5, p.x, p.y - 10, 14, 260, 5, ['#e3f6e6', '#6cc7bd'], 0.6, 900, 190); say('splash', 0, i); break;
    case 'spring': fx.burst(3, p.x, p.y, 10, 240, 6, [CORAL, GOLD, CREAM], 0.7, 500, 120); view.squash[i] = -1; say('spring', 0, i); break;
    case 'burn': fx.burst(0, p.x, p.y - 20, 10, 160, 10, [VERM, GOLD, INK], 0.6); say('burn', 0, i); if (me) { bump(0.6); hud.word('¡Quema!'); } break;
    case 'bonk': fx.burst(2, p.x, p.y - 50, 9, 300, 11, [GOLD, CREAM], 0.7, 400); say('bonk', 0, i); if (me) { bump(1); view.flash = 0.6; hud.word('¡Pum!', 'Agáchate en los túneles'); } break;
    case 'toma': { const at = l || p; if (seen(p.x)) { fx.one(4, at.x, at.y - 16, 0, 0, 34, e[3] === 3 ? GOLD : CREAM, 0.35); fx.burst(2, at.x, at.y - 16, e[3] === 3 ? 16 : 5, e[3] === 3 ? 330 : 170, e[3] === 3 ? 12 : 7, [GOLD, CREAM], 0.55, 300); if (e[4]) for (let k = 0; k < 8; k++) fx.one(1, at.x + (p.x - at.x) * k / 8, at.y - 16 + (p.y - 40 - at.y) * k / 8, (p.x - at.x) * 2, 0, 5, CREAM, 0.25); } if (me) { fx.word(at.x, Math.min(at.y, p.y) - 70, '+' + VAL[e[3]], e[3] === 3 ? '#ffd25c' : CREAM, e[3] === 3 ? 46 : 28); pulse('cargo'); } say(e[3] === 3 || me ? 'coin' : 'coin', e[3], i); break; }
    case 'golpe': { const q = P(e[2]); fx.burst(1, p.x - q.fc * 10, p.y - 38, 13, 520, 6, [CREAM, GOLD], 0.3); fx.one(4, p.x, p.y - 38, 0, 0, 52, CREAM, 0.28); fx.burst(0, p.x, p.y - 20, 5, 130, 9, STEAM, 0.4); say('hit', 0, i); if (e[2] === C.me && mode === 'game') { stop = 0.06; bump(0.45); if (e[3]) fx.word(p.x, p.y - 96, e[3] > 1 ? `¡Suelta ${e[3]}!` : '¡Suelta uno!', '#ffd25c', 26); } else if (me) { bump(0.75); hud.feed(`${name(e[2])} te empujó`); } break; }
    case 'topa': fx.burst(1, p.x, p.y - 38, 12, 460, 6, [CREAM, VERM], 0.3); say('hit', 0, i); if (me) { bump(0.8); hud.feed('Un bandido te embistió'); } break;
    case 'lata': { const at = { x: e[4], y: e[5] }; fx.burst(6, at.x, at.y - 30, e[3] ? 6 : 22, 480, 7, ['#c4cfc4', '#7f918b', GOLD, INK], 0.9, 1100, 160); fx.one(4, at.x, at.y - 30, 0, 0, e[3] ? 44 : 78, CREAM, 0.3); say(e[3] ? 'tin' : 'scrap', e[6], at); say('tin', e[6], at); if (e[2] === C.me && mode === 'game') { stop = e[3] ? 0.04 : 0.08; bump(e[3] ? 0.35 : 0.6); if (!e[3]) fx.word(at.x, at.y - 86, '¡Chatarra!', '#ffd25c', 30); } break; }
    case 'avisa': { const b = V?.bad.find(b => b.id === i); if (b) say('avisa', 0, b); break; }
    case 'aborda': { const n = C.world.train.stops && e[2]; if (mode === 'game' && n === 1) hud.feed('Sube un bandido barril: aguanta tres golpes'); break; }
    case 'roba': if (e[2] === C.me && mode === 'game') { hud.word('¡Te robaron!', 'Alcanza al volador'); say('rob'); bump(0.4); } break;
    case 'tiron': case 'pesca': say('hook', 0, e[2]); if (type === 'tiron' && me) hud.feed(`${name(e[2])} te enganchó`); break;
    case 'rescate': { fx.burst(2, p.x, p.y - 30, 12, 260, 10, [CREAM, GOLD], 0.7); say('save', 0, i); if (e[2] === C.me && mode === 'game') hud.word('¡Rescate!', `Salvaste a ${name(i)}: 15 puntos`); else if (me) hud.word('¡Uf!', `${name(e[2])} te salvó`); else hud.feed(`${name(e[2])} rescató a ${name(i)}`); break; }
    case 'cae': say('fall', 0, i); if (me) { hud.word('¡Al vacío!', C.world.players[i].n ? 'Tu carga quedó en el techo' : 'El gancho te salva si lo lanzas al caer'); bump(0.5); } else if (mode === 'game') hud.feed(`${name(i)} cayó al vacío`); break;
    case 'vuelve': if (me) { say('back'); view.cam.snap = false; } break;
    case 'suelta': { const w = C.world, x = w.X[Math.min(WAGONS, i + 1)] - 70; fx.burst(1, x, 184, 24, 640, 7, [GOLD, CREAM, VERM], 0.5, 600); fx.burst(0, x, 170, 12, 240, 16, STEAM, 0.8); say('clank', 0, { x }); if (Math.abs(x - view.cam.x) < 1300) { bump(0.7); if (C.world.players[C.me]?.gw !== i) hud.feed('Se soltó un vagón'); } break; }
    case 'entrega': if (me) { hud.word('+' + e[2], e[3] > 1 ? `${e[3]} bultos entregados` : 'Un bulto entregado', 'gold'); say('cash', e[2]); for (let k = 0; k < 18; k++) fx.one(2, p.x, p.y - 40, (Math.random() - 0.5) * 500, -300 - Math.random() * 400, 9, k & 1 ? GOLD : CREAM, 1, 700); } else if (p && seen(p.x)) fx.word(p.x, p.y - 100, '+' + e[2], tint(i), 28); break;
    case 'parada': say('station'); if (mode === 'game') { if (e[3] && i < 3) hud.toast('Entrega redonda: todos traían carga, 25 puntos más para cada uno.'); if (!C.world.players[C.me]?.n && !e[3]) hud.word(C.train.stops[i], i < 3 ? 'No traías carga. Otra parada en 45 segundos' : 'No traías carga'); if (i === 2) { hud.feed('Último tramo'); } } break;
  }
}
const pulse = id => { const e = $(id); e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); };
function fresh() { view.art.clear(); fx.clear(); view.cam.snap = true; tickS = 99; warned = -1; $('result').hidden = true; $('rNext').dataset.votes = ''; delete document.body.dataset.end; clearTimeout(resAt); hud.sign(''); hud.tip('', ''); if (mode === 'game') { if (C.ph === 'llega') return finish(); input.reset(); if (C.world.tick < 0) hud.word(C.train.stops[0], 'es la primera parada'); } guests(); }
function finish() { if (mode !== 'game') return; document.body.dataset.end = 1; hud.sign(''); hud.tip('', ''); set.played++; save(); const k = C.rank.findIndex(r => r.i === C.me); say(k < 2 ? 'win' : 'end'); snd.setHeat(0); clearTimeout(resAt); resAt = setTimeout(() => { if (C.ph === 'llega' && mode === 'game') { $('toast').classList.remove('on'); hud.result(C); say('stamp'); if ($('veil').hidden) $('bAgain').focus({ preventScroll: true }); } }, 1700); }

// ---------- Lo que se ve y se avisa en cada cuadro ----------
// Con teclado o táctil el gancho apunta solo: a quien cae, al farol de delante o a lo que quede fuera de alcance
function autoAim(p) {
  const w = C.world, f = p.fc, up = f > 0 ? 56 : 40; for (const q of V.ps) if (q !== p && !q.dead && q.y > 34 && Math.hypot(q.x - p.x, q.y - p.y) < 380) return dirOf(q.x - p.x, q.y - 30 - (p.y - 44)); if (w.aim(p, up) >= 0 && (p.gw < 0 || !front(p))) return up;
  const t = front(p); return t ? dirOf(t[0] - p.x, t[1] - (p.y - 44)) : up;
}
function front(p) { let best = null, bd = 400; const see = (x, y, k) => { const dx = (x - p.x) * p.fc, d = Math.hypot(dx, y - p.y + 44) * k; if (dx > 70 && d < bd) { bd = d; best = [x, y]; } }; for (const b of V.bad) see(b.x, b.y - 24, 0.8); for (const l of C.world.loot) see(l.x, l.y - 14, l.y < p.y - 100 ? 0.8 : 1.4); for (const q of V.ps) if (q !== p && !q.dead && q.n) see(q.x, q.y - 30, 1.1); return best; }
const read = () => { const b = input.read(dir); return paused || mode !== 'game' ? 0 : b; };
function coach(T, p) { // enseña una cosa a la vez y solo hasta que se hace
  if (!learn || C.ph !== 'viaje' || C.world.tick < 0) return; const u = input.used, t = input.touch; let k = null; if (!u.l) k = t ? ['', 'Arrastra el pulgar izquierdo para correr'] : ['A D', 'corre hacia la locomotora']; else if (!u.j) k = t ? ['', 'Toca el botón de saltar para cruzar los huecos'] : ['Espacio', 'salta los huecos entre vagones']; else if (!u.h) k = t ? ['', 'Toca el gancho cerca de una estrella colgada'] : ['E', 'gancho: cuélgate de las estrellas o atrapa carga']; else if (!u.p) k = t ? ['', 'Empuja a bandidos y rivales: sueltan su carga'] : ['F', 'empuja a bandidos y rivales: sueltan su carga']; else { if (!learn.bye) learn.bye = T; if (T - learn.bye < 6) k = ['', 'En cada estación se entrega lo que llevas a la espalda']; else { learn = null; hud.tip('', ''); return; } } hud.tip(...k);
}
function guard(T) {
  const w = C.world, p = V.me, t = w.tick, s = C.ph === 'viaje' ? Math.ceil((t < 0 ? -t : ROUND - t) / 60) : 0; if (C.ph !== 'viaje' || !p) return; if (s !== tickS) { if (t < 0 && s <= 3) { hud.word(String(s), '', 'count'); say('tick'); } if (t >= 0 && s <= 10) { say('last'); if (s <= 5) hud.word(String(s), '', 'count'); } if (tickS === 99 || t < 0) { /* aún en el andén */ } tickS = s; $('clock').textContent = t < 0 ? '3:00' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('clock').classList.toggle('hot', t > 0 && s <= 20); }
  if (t >= 0 && t < 20 && warned !== -9) { warned = -9; hud.word('¡En marcha!'); say('go'); }
  const e = w.eta(p.x), low = p.cr, tail = w.tail, left = (w.tailAt - t) / 60; if (e < TUNNEL.warn && e > -TUNNEL.dur + 0.15 && !p.dead && p.y < 14) { if (e > 0 && !tun) { tun = true; say('tunnel'); } hud.sign(low ? 'low ok' : 'low', low ? 'Quédate abajo' : '¡Agáchate!', low ? '' : input.touch ? 'palanca abajo' : 'mantén S'); snd.muffle(e < 0.05); } else { if (tun && e > 2) { tun = false; } snd.muffle(false); if (!p.dead && tail < WAGONS - 1 && left < 5 && p.x < w.X[tail] + w.train.wagons[tail].w + 10 && w.det[tail] < 0) { hud.sign('run', '¡Tu vagón se suelta!', Math.ceil(left) + ' s'); if (Math.ceil(left) !== warned) { warned = Math.ceil(left); say('warn'); } } else hud.sign(''); }
  snd.setHeat(clamp(t / ROUND, 0, 1)); coach(T, p);
}
let last = now(), sum = 0, frames = 0, slow = 0, retry = 5, hudAt = 0, roarAt = 0;
function frame() {
  requestAnimationFrame(frame); const n = now(), real = (n - last) / 1000, T = n / 1000; let dt = Math.min(0.1, real); last = n; if (!C?.world) return;
  if (set.qual === 'auto' && !document.hidden && real < 0.5) { sum += real; if (++frames === 45) { const ms = sum / 45 * 1000; sum = frames = 0; if (ms > 21 && pr > 0.6) { pr = Math.max(0.6, pr * 0.85); size(); slow = 0; } else if (ms > 18.5) slow = 0; else if (pr < top && ++slow > retry) { slow = 0; retry = Math.min(200, retry * 2); pr = Math.min(top, pr * 1.15); size(); } } }
  const halt = ses?.match?.paused; if (!halt) C.update(dt, read, n); V = C.view(); let vd = dt; if (stop > 0) { stop -= dt; vd *= 0.15; } if (paused && halt) vd = 0;
  const p = V.me; if (mode === 'game' && p) { const c = view.cam, sx = innerWidth / 2 + (p.x - c.x) * c.z, sy = innerHeight / 2 + (p.y - 44 - c.y) * c.z; dir = input.aim(sx, sy) ?? autoAim(p); aim = p.hk === 1 ? p.ha : p.dead ? -1 : C.world.aim(p, dir); const em = input.emo; input.emo = null; if (em !== null && !paused) ses?.send({ t: 'e', i: em }); if (p.sl > 4 && Math.random() < 0.6) foot(p, 1); if (C.ph === 'llega' && !calm.matches && Math.random() < dt * 26) fx.one(3, c.x + (Math.random() - 0.5) * innerWidth / c.z, c.y - innerHeight / c.z / 2, (Math.random() - 0.5) * 90, 120, 8, [GOLD, CREAM, VERM, TEAL][Math.floor(Math.random() * 4)], 4, 60); }
  const boss = mode === 'game' && C.ph === 'llega' && C.rank[0] ? V.ps[C.rank[0].i] : p?.dead ? { ...p, x: view.cam.x - 70, y: 0, vx: 0 } : null;
  view.draw(C, V, { mode, T, dt: vd, calm: quiet(), aim, emotes, sky: 2, focus: boss, close: C.ph === 'llega' });
  if (mode === 'game') { guard(T); hud.map(C, T); if (T > hudAt) { hudAt = T + 0.12; hud.board(C); if (C.ph === 'llega') { C.left -= 0.12; hud.set('rNext', ($('rNext').dataset.votes || '') + `Sale otro tren en ${Math.max(0, Math.ceil(C.left))} s.`); } } }
}

// ---------- Interfaz ----------
function pause(on) { const game = mode === 'game'; if (game) { paused = on; input.reset(); if (ses?.match && !ses.online) ses.match.paused = on; } snd.hush(on && game && !ses?.online); $('setTitle').textContent = game ? 'Pausa' : 'Ajustes'; $('setNote').textContent = game ? (ses?.online ? 'El tren no se detiene: tu pasajero espera quieto.' : 'El tren te espera.') : ''; $('bExit').hidden = !game; $('bResume').textContent = game ? 'Seguir' : 'Listo'; hud.veil(on ? 'dSet' : null); if (!on) document.activeElement?.blur?.(); }
const link = () => location.origin + location.pathname + (new URLSearchParams(location.search).has('broker') ? location.search : '') + '#' + ses.code;
async function copy() { let ok = true; try { await navigator.clipboard.writeText(link()); } catch { const a = document.createElement('textarea'); a.value = link(); document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); } hud.toast(ok ? 'Enlace copiado. Pásalo a quien quieras.' : link()); }
const guests = () => { if (!C?.ro.length) return; const l = C.ro.filter(o => !o.bot && o.id !== C.yo).map(o => o.name); $('roomWho').textContent = l.length ? (l.length > 1 ? 'Ya subieron ' : 'Ya subió ') + l.join(', ') + '.' : 'Todavía no sube nadie. Puedes salir igual: entran en marcha.'; };
CAST.forEach((c, i) => { const b = document.createElement('button'), m = document.createElement('img'); b.type = 'button'; m.src = hud.faces[i]; m.alt = ''; b.append(m); b.setAttribute('aria-label', c.name); b.onclick = () => { set.c = i; save(); pick(); }; $('cast').append(b); });
const pick = () => { [...$('cast').children].forEach((b, i) => b.setAttribute('aria-pressed', i === set.c)); $('who').textContent = CAST[set.c].name; }; pick();
EMOTES.forEach((e, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = e; b.onclick = () => { input.emo = i; $('emo').classList.remove('open'); }; $('emo').append(b); }); $('bEmo').onclick = () => $('emo').classList.toggle('open');
$('name').value = set.name; $('name').oninput = e => { set.name = e.target.value.slice(0, 14); save(); }; $('name').onkeydown = e => { if (e.key === 'Enter') $('bPlay').click(); };
$('bPlay').onclick = () => connect(() => net.quickMatch(who()), 'Buscamos un tren con asientos libres. Si no hay, sale uno nuevo.', noNet); $('bSolo').onclick = () => { snd.unlock(); busy++; solo(); };
$('bCreate').onclick = async () => { const s = await connect(() => net.createRoom(net.newCode(), who()), 'Preparando tu tren.', noNet); if (s?.code) { history.replaceState(null, '', location.pathname + location.search + '#' + s.code); $('roomCode').textContent = s.code; hud.veil('dRoom'); if (s.match) s.match.paused = true; guests(); } };
$('bBegin').onclick = () => { hud.veil(null); document.activeElement?.blur?.(); if (ses?.match) { ses.match.paused = false; ses.match.restart(); } }; $('bLeave').onclick = $('bExit').onclick = () => { snd.hush(false); hud.veil(null); menu(); }; $('bCopy').onclick = $('chip').onclick = copy;
$('bCode').onclick = () => { hud.veil('dCode'); $('codeErr').textContent = ''; };
const enterCode = code => connect(() => net.joinCode(code, who()), 'Buscando el tren ' + code + '.', why => { hud.veil('dCode'); $('code').value = code; $('codeErr').textContent = { llena: 'Ese tren ya lleva seis pasajeros.', nadie: 'Nadie tiene abierta la sala ' + code + '. Revisa el código o crea una nueva.', 'sin-red': 'No hay conexión con otros pasajeros. Mientras tanto puedes viajar con bots.' }[why] || 'La sala no contestó. Prueba de nuevo en un momento.'; });
$('dCode').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); if (!net.validCode(c)) { $('codeErr').textContent = 'Son cinco letras o números, sin 0, 1, I ni O.'; return; } enterCode(c); };
$('bCancel').onclick = () => { busy++; hud.veil(null); }; $('bHow').onclick = () => hud.veil('dHow'); $('bSet').onclick = $('bPause').onclick = () => pause(true); $('bResume').onclick = () => pause(false); for (const b of document.querySelectorAll('.close')) b.onclick = () => hud.veil(null); $('bAgain').onclick = () => { $('bAgain').disabled = true; ses?.send({ t: 'r' }); };
document.addEventListener('click', e => { if (e.target.closest?.('button') && !e.target.closest('#pads')) { snd.unlock(); snd.play('ui'); if (mode === 'game' && $('veil').hidden && $('result').hidden) document.activeElement?.blur?.(); } }); addEventListener('pointerdown', () => snd.unlock()); addEventListener('keydown', () => snd.unlock());
for (const k of ['vol', 'mus']) { $(k).value = set[k]; $(k).oninput = e => { set[k] = +e.target.value; save(); snd.setVolume(set.vol); snd.setMusic(set.mus); }; } $('shake').checked = set.shake; $('shake').onchange = e => { set.shake = e.target.checked; save(); }; $('qual').value = set.qual; $('qual').onchange = e => { set.qual = e.target.value; save(); quality(); };
addEventListener('keydown', e => { if (e.code !== 'Escape' && !(e.code === 'KeyP' && mode === 'game' && e.target.tagName !== 'INPUT')) return; if (!$('veil').hidden) { if (!$('dRoom').hidden) return; if (!$('dWait').hidden) busy++; if (!$('dSet').hidden) pause(false); else hud.veil(null); } else if (mode === 'game') pause(true); });
addEventListener('resize', size); snd.setVolume(set.vol); snd.setMusic(set.mus); if (location.hostname === 'localhost') window.expreso = { get C() { return C; }, get ses() { return ses; }, get V() { return V; }, get mode() { return mode; }, view, set, input, get pr() { return pr; } };
addEventListener('hashchange', () => { const c = location.hash.slice(1).toUpperCase(); if (net.validCode(c) && c !== ses?.code) enterCode(c); }); // un enlace pegado en la pestaña ya abierta
quality(); const code = location.hash.slice(1).toUpperCase(); menu(); if (net.validCode(code)) { history.replaceState(null, '', location.pathname + location.search + '#' + code); enterCode(code); } frame(); document.body.classList.add('on');
