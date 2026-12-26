// Cliente: junta la sesión (local o en red), tu bola con predicción propia, la escena y el marcador.
import { World, BALLS } from './scene.js';
import { localSession, createRoom, joinCode, quickMatch, rejoin, newCode, validCode } from './net.js';
import { INFO, ITEMS, EMOTES, PLAY, MAX_SHOTS, HOLES } from './match.js';
import { course, teeSpot } from './courses.js';
import { newBall, step, shoot, hop, canShoot, HZ, DT, EV } from './physics.js';
import { R, clamp } from './geom.js';
import * as In from './input.js';
import * as Au from './audio.js';
import { Hud, $, el, keyList } from './hud.js';

const store = { get(k, d) { try { const v = localStorage.getItem('gm-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('gm-' + k, JSON.stringify(v)); } catch { /* modo privado */ } } };
const num = (v, d, lo, hi) => (typeof v === 'number' && v >= lo && v <= hi ? v : d);
const cfg = { name: String(store.get('nombre', '') || '').slice(0, 14), c: num(store.get('bola', Math.floor(Math.random() * 8)), 0, 0, 7) | 0, fx: num(store.get('fx', .8), .8, 0, 1), mus: num(store.get('mus', .5), .5, 0, 1), sen: num(store.get('sen', 1), 1, .5, 1.6), cal: ['auto', 'alta', 'baja'].includes(store.get('cal')) ? store.get('cal') : 'auto', calm: store.get('calm', matchMedia('(prefers-reduced-motion: reduce)').matches) === true, sabe: store.get('sabe', 0) | 0, best: num(store.get('mejor', 0), 0, 0, 5000) };
Au.vol.fx = cfg.fx; Au.vol.mus = cfg.mus;
const wait = ms => new Promise(r => setTimeout(r, ms)), iris = on => { $('iris').classList.toggle('cerrado', on); return wait(on ? 560 : 0); }, pick = l => l[Math.floor(Math.random() * l.length)], ang = a => Math.atan2(Math.sin(a), Math.cos(a));
await Promise.race([Promise.all(['800 40px Grenze', '600 30px Grenze', '500 20px Alegreya', '800 20px Alegreya'].map(f => document.fonts.load(f))).catch(() => {}), wait(2500)]);
const world = new World($('c')), faces = world.portraits(), hud = new Hud(faces); world.setQuality(cfg.cal);

let ses = null, mode = 'menu', paused = false, flow = 0, G = fresh();
function fresh() { return { ps: new Map(), me: 0, phase: 'intro', hole: 0, leg: 0, of: 9, no: -1, left: 5, leftAt: 0, off: null, my: null, k: 0, seq: 0, hist: Array.from({ length: 240 }, () => ({ k: -1 })), sx: 0, sy: 0, sz: 0, pend: 0, rec: new Map(), recAt: 0, item: true, charge: -1, fogs: [], replay: null, tick: -1, mags: [] }; }
const cam = { yaw: Math.PI, pitch: .4, dist: 4.4, tx: 0, ty: 0, tz: 0, free: 0, cut: true, zoom: 1, px: 0, py: 0, pz: 0 };
const nowK = () => performance.now() / 1000 * HZ + (G.off ?? 0), P = id => G.ps.get(id), nm = id => (id === G.me ? 'Tú' : P(id)?.name || '?'), left = () => G.left - (performance.now() - G.leftAt) / 1000;
const feel = v => { if (!cfg.calm) world.shake = Math.max(world.shake, v); }, near = p => clamp(1.2 - Math.hypot(p.x - world.look.x, p.z - world.look.z) / 14, .12, 1), CONF = [0xf0c23a, 0xd8452e, 0x2f8a5c, 0x3f86c8, 0xfff3d4, 0xee8fae], live = () => G.phase === 'play' || G.phase === 'lobby', playing = () => mode === 'juego';

// ---------- mensajes del anfitrión ----------
function roster(r) {
  const seen = new Set(); for (const o of r) { let p = P(o.id); if (!p) G.ps.set(o.id, p = { id: o.id, buf: [], x: 0, y: -9, z: 0, fl: 0, v: 0 }); Object.assign(p, { name: o.name, bot: !!o.bot, c: o.c, tot: o.tot, n: o.n, pos: o.pos, got: o.got, out: !!o.out, card: o.card, used: !!o.used }); seen.add(o.id); world.ball(o.id, o.c); if (o.id === G.me) G.item = !o.used; }
  for (const id of [...G.ps.keys()]) if (!seen.has(id)) { G.ps.delete(id); world.dropBall(id); tags.get(id)?.remove(); tags.delete(id); } lobby(); if (paused && solo && !ses.paused) { solo = false; Au.suspend(document.hidden); $('pa-txt').textContent = 'Llegó alguien: la ronda sigue corriendo.'; } if (!$('hoja').hidden) hud.sheet(G.ps.values(), G.me, G.leg, G.of, G.hole);
}
function phase(m) {
  const fresh1 = m.no !== G.no; Object.assign(G, { phase: m.phase, leg: m.leg, hole: m.hole, of: m.of, no: m.no, left: m.left, leftAt: performance.now(), fogs: m.fogs }); roster(m.r); world.podium?.(null);
  if (fresh1) { G.off = null; clock(m.k); for (const p of G.ps.values()) { p.buf.length = 0; } G.rec.clear(); G.replay = null; G.charge = -1; G.my = null; G.seq = 0; G.k = 0; G.sx = G.sy = G.sz = 0; G.item = !P(G.me)?.used; $('hoja').hidden = true; $('final').hidden = true; $('repe').hidden = true; if (mode === 'juego') { enterHole(); } else world.setHole(m.hole); hud.plate(m.hole, m.leg); for (const f of m.fogs) if (f[2] > m.k) fog(f[3], (f[2] - m.k) / HZ); }
  snapBalls(m.k, m.b); document.body.classList.toggle('intro', playing() && m.phase === 'intro'); document.body.classList.toggle('fin', playing() && m.phase === 'fin'); document.body.classList.toggle('tras', playing() && (m.phase === 'end' || m.phase === 'fin')); if (!playing()) return;
  if (m.phase === 'intro') { hud.intro(m.hole, m.leg, m.of); Au.music(1); } else $('cartel').hidden = true;
  if (m.phase === 'play' && !fresh1) { hud.shout('¡A la vez!', '', 1.1); Au.sfx('ya'); cam.cut = false; }
  if (m.phase === 'play' && fresh1) hud.shout(INFO[m.hole].name, 'Entras con la ronda en marcha', 1.8);
  if (m.phase === 'lobby') Au.music(0);
  if (m.phase === 'end') { In.cancel(); for (const f of world.fx.fogs) f.l = Math.min(f.l, .6); G.endAt = performance.now(); const a = [...G.ps.values()].find(p => p.pos && p.n === 1 && G.rec.get(p.id)?.length > 4); if (a) startReplay(a); else sheet(500); Au.music(0); }
  if (m.phase === 'fin') finale(); lobby();
}
let sheetT = 0; const sheet = ms => { clearTimeout(sheetT); const no = G.no; sheetT = setTimeout(() => { if (G.no === no && G.phase === 'end' && playing()) { hud.sheet(G.ps.values(), G.me, G.leg, G.of, G.hole); Au.sfx('papel'); } }, ms); };
let changing = 0; async function enterHole() { const n = ++changing; if (world.hole >= 0 && world.hole !== G.hole) { await iris(true); if (n !== changing) return; } world.setHole(G.hole); cam.cut = true; await wait(60); $('iris').classList.remove('cerrado'); if (G.phase === 'intro') Au.sfx('sala'); }
const clock = k => { const o = k - performance.now() / 1000 * HZ; G.off = G.off === null || Math.abs(o - G.off) > 60 ? o : G.off + (o - G.off) * (o > G.off ? .3 : .02); };
function snapBalls(k, b) {
  for (const s of b) {
    const p = P(s[0]); if (!p) continue; const e = { k, x: s[1], y: s[2], z: s[3], vx: s[4], vy: s[5], vz: s[6], fl: s[7], j: s[9] * 1000 + s[10] }; p.fl = s[7]; if (p.id !== G.me) { p.buf.push(e); if (p.buf.length > 14) p.buf.shift(); continue; }
    const set = o => { Object.assign(o, { x: e.x, y: e.y, z: e.z, vx: e.vx, vy: e.vy, vz: e.vz, rest: !!(e.fl & 1), holed: !!(e.fl & 2), still: e.fl & 1 ? 20 : 0, fell: s[9], tp: s[10] }); if (e.fl & 4) o.heavy ||= HZ * 9; else o.heavy = 0; if (o.rest && !o.holed) { o.sx = o.x; o.sy = o.y; o.sz = o.z; } };
    if (!G.my) { G.my = newBall([e.x, e.y, e.z]); set(G.my); G.k = k; G.seq = Math.max(G.seq, s[8]); cam.cut = true; continue; }
    if (s[8] < G.seq && performance.now() - G.pend < 1500) continue; const m = G.my, h = k >= G.k ? m : G.hist[k % 240].k === k ? G.hist[k % 240] : null;
    if (h && Math.hypot(h.x - e.x, h.y - e.y, h.z - e.z) < .02 && Math.hypot(h.vx - e.vx, h.vz - e.vz) < .12 && h.holed === !!(e.fl & 2) && !!h.heavy === !!(e.fl & 4)) continue;
    // El anfitrión vio otra cosa (un choque, un imán): se adopta su versión y se repite la física hasta ahora
    const ox = m.x + G.sx, oy = m.y + G.sy, oz = m.z + G.sz, to = Math.min(G.k, k + 200), was = m.holed; set(m); G.k = k; while (G.k < to) advance(true); if (was && !m.holed) m.ev = 0;
    G.sx = ox - m.x; G.sy = oy - m.y; G.sz = oz - m.z; if (Math.hypot(G.sx, G.sy, G.sz) > 2.2) { G.sx = G.sy = G.sz = 0; if (playing()) cam.cut = Math.hypot(ox - m.x, oz - m.z) > 4; }
  }
}
function advance(quiet) { const c = course(G.hole), m = G.my, h = G.hist[G.k % 240]; Object.assign(h, m); h.k = G.k; step(m, c, G.k); G.k++; if (!quiet && m.ev) sounds(m); }
function sounds(m) {
  const e = m.ev, v = clamp(m.evp / 6, .12, 1); if (!playing()) return; if (e & EV.wall) { Au.sfx('madera', v); if (m.evp > 2.5) { world.ball(G.me, P(G.me).c).pop(m.evp * .25); world.fx.burst(m.x, m.y, m.z, [0xffe2a0, 0xc98a4a], 5, 1.4, { size: .035, life: .4 }); } if (m.evp > 5) feel(.35); } if (e & EV.mover) { Au.sfx('laton', v); world.fx.burst(m.x, m.y, m.z, [0xffe2a0, 0xfff6e2], 8, 1.8, { size: .04, life: .45 }); world.ball(G.me, P(G.me).c).pop(1); feel(.3); } if (e & EV.floor) Au.sfx('piso', v); if (e & EV.lip) { Au.sfx('labio'); hud.news('¡Uy! Demasiado fuerte'); }
  if (e & EV.portal) { Au.sfx('cuadro'); G.sx = G.sy = G.sz = 0; cam.cut = true; cam.yaw = Math.atan2(m.vx, m.vz); cam.free = 0; world.fx.wave(m.x, m.y - R, m.z, 1.2, 0xffe2a0); } if (e & EV.boost && !G.bst) { G.bst = 1; Au.sfx('turbo'); setTimeout(() => (G.bst = 0), 900); }
}
function onmsg(m) {
  if (!m || typeof m !== 'object') return;
  switch (m.t) {
    case 'hi': G.me = m.id; phase(m); break; case 'phase': phase(m); break; case 'roster': roster(m.r); break;
    case 'w': if (m.no !== G.no) break; clock(m.k); G.left = m.left; G.leftAt = performance.now(); snapBalls(m.k, m.b); break;
    case 's': { const p = P(m.id); if (!p) break; p.n = m.n; if (m.id !== G.me) { if (playing()) Au.sfx('golpe', near(p) * .4 * (.4 + m.p)); world.ball(m.id, p.c).pop(.6 + m.p); } break; }
    case 'c': { const a = P(m.a), b = P(m.b); if (!a || !b) break; const mine = m.a === G.me || m.b === G.me, v = clamp(m.v / 5, .1, 1); if (playing()) Au.sfx('bola', mine ? v : v * near(a) * .6); world.ball(m.a, a.c).pop(m.v * .3); world.ball(m.b, b.c).pop(m.v * .3); if (m.v > 1.5) world.fx.burst((a.x + b.x) / 2, a.y, (a.z + b.z) / 2, [0xffffff, 0xffe2a0], 7, 1.6, { size: .035, life: .4 }); if (mine && m.v > 2.2) { feel(.5); const o = m.a === G.me ? b : a; if (performance.now() - (G.bumpAt || 0) > 2500) { G.bumpAt = performance.now(); hud.news('Choque con ' + o.name); } } break; }
    case 'h': { const p = P(m.id); if (!p) break; p.n = m.n; p.pos = m.pos; holed(p, m); break; }
    case 'f': { const p = P(m.id); if (m.id === G.me) { hud.shout('Al suelo', 'Vuelves a tu última marca', 1.4); Au.sfx('cae'); } else if (p && playing()) Au.sfx('cae', near(p) * .3); break; }
    case 'o': { const p = P(m.id); if (p) p.out = true; if (m.id === G.me) { hud.shout('Hasta aquí', `Son ${MAX_SHOTS} golpes como máximo`, 2); Au.sfx('pierde'); } break; }
    case 'i': useSeen(m); break;
    case 'e': { const p = P(m.id); if (p) { p.emo = EMOTES[m.i]; p.emoT = performance.now() + 1900; if (playing()) Au.sfx('cara', m.id === G.me ? 1 : .5); } break; }
    case 'r': $('f-votos').textContent = m.n ? `${m.n} de ${m.of} quieren otra ronda` : ''; break;
  }
}
function holed(p, m) {
  const c = course(G.hole).cup, ace = m.n === 1, mine = p.id === G.me; world.fx.burst(c[0], c[1] + .1, c[2], mine || ace ? CONF : [BALLS[p.c].c, 0xfff3d4], mine ? 90 : ace ? 70 : 22, mine || ace ? 3.6 : 2, { up: 1.5, size: .075, life: 2, g: 5, conf: true }); world.fx.wave(c[0], c[1], c[2], mine ? 2.4 : 1.4, BALLS[p.c].c); if (!playing()) return;
  if (mine) { Au.sfx(ace ? 'as' : 'hoyo'); feel(ace ? 1 : .5); const par = INFO[G.hole].par, d = m.n - par; hud.shout(ace ? '¡Hoyo en uno!' : d < -1 ? '¡Magistral!' : d === -1 ? '¡Bajo par!' : d === 0 ? '¡Dentro! Par' : '¡Dentro!', G.phase === 'lobby' ? 'Práctica: vuelves a la salida' : `Llegas ${m.pos}º, +${m.got} puntos`, 2.4); G.doneAt = performance.now(); }
  else { Au.sfx('hoyoAjeno', .8); hud.news(ace ? `¡Hoyo en uno de ${p.name}!` : `${p.name} emboca en ${m.n}`); if (ace) Au.sfx('as', .5); }
}
const fog = (by, sec) => { const c = course(G.hole).cup; world.fx.fog(c[0], c[1], c[2], sec, by === G.me); };
function useSeen(m) {
  const p = P(m.id); if (!p) return; p.used = true; const q = m.id === G.me && G.my ? G.my : p, v = m.id === G.me ? 1 : near(p) * .7; if (playing() && !(m.id === G.me && (m.it === 'resorte' || m.it === 'pesada'))) Au.sfx(m.it, v);
  if (m.it === 'niebla') fog(m.id, 9); if (m.it === 'iman') { p.magT = performance.now() + 4500; } if (m.it === 'resorte') world.fx.wave(q.x, q.y - R, q.z, 1.6, 0xf0c86a); if (m.it === 'pesada') { world.fx.wave(q.x, q.y - R, q.z, 1.1, 0x9aa8b4); }
  if (m.id !== G.me) hud.news({ niebla: `${p.name} soltó niebla en el hoyo`, iman: `${p.name} sacó el imán`, resorte: `${p.name} saltó`, pesada: `${p.name} va de plomo` }[m.it]); else hud.news({ niebla: 'Niebla para los demás', iman: 'Las bolas vienen hacia ti', resorte: '¡Hop!', pesada: 'Diez segundos de plomo' }[m.it]);
}

// ---------- jugar ----------
const canAim = () => playing() && !paused && live() && G.my && !P(G.me)?.out && !G.my.holed && P(G.me).n < MAX_SHOTS;
const ready = () => canAim() && canShoot(G.my);
function aimOf() { // ángulo y fuerza según el arrastre o el teclado
  if (In.A.on) { const l = Math.hypot(In.A.dx, In.A.dy) * cfg.sen, full = Math.min(260, innerHeight * .36); if (l < 16) return null; const f = [Math.sin(cam.yaw), Math.cos(cam.yaw)], r = [-f[1], f[0]], x = f[0] * In.A.dy - r[0] * In.A.dx, z = f[1] * In.A.dy - r[1] * In.A.dx; return { a: Math.atan2(x, z), p: clamp((l - 16) / full, 0, 1) }; }
  if (G.charge >= 0) return { a: cam.yaw, p: G.charge }; return null;
}
function fire(o) {
  if (!o) return; if (!ready()) { if (canAim()) hud.news('Espera a que pare tu bola'); return; } const a = Math.round(o.a * 1e3) / 1e3, p = Math.round(o.p * 1e3) / 1e3; shoot(G.my, a, p); G.seq++; G.pend = performance.now(); const q = P(G.me); q.n++; ses.send({ t: 's', n: G.seq, k: G.k, a, p, no: G.no }); Au.sfx('golpe', .35 + p * .65); world.ball(G.me, q.c).pop(.6 + p * 1.6); if (p > .75) feel(.35); world.fx.burst(G.my.x, G.my.y - R * .6, G.my.z, [0xfff3d4, 0xe8d3a0], 4 + p * 8, .6 + p, { size: .03, life: .4 }); cam.free = 0; if (cfg.sabe < 3) { cfg.sabe++; store.set('sabe', cfg.sabe); }
}
function use() {
  if (!playing() || paused || !live() || !G.my || G.my.holed || P(G.me)?.out) return; if (!G.item) { hud.news('Ya usaste el objeto en este hoyo'); return; } const it = INFO[G.hole].item; if (G.phase !== 'lobby') G.item = false; G.seq++; G.pend = performance.now(); if (it === 'resorte') hop(G.my); else if (it === 'pesada') G.my.heavy = HZ * 10; if (it === 'resorte' || it === 'pesada') Au.sfx(it); ses.send({ t: 'i', n: G.seq, k: G.k, no: G.no });
}
const emote = i => { if (playing()) ses.send({ t: 'e', i }); $('caras').hidden = true; };
In.init($('c'), {
  playing: () => playing() && !paused && G.phase !== 'fin', canAim, touch: () => { Au.start(); $('caras').hidden = true; }, cancel: () => {}, blur: () => { G.charge = -1; }, release: (dx, dy) => { In.A.on = true; In.A.dx = dx; In.A.dy = dy; const o = aimOf(); In.A.on = false; fire(o); },
  orbit: (dx, dy) => { cam.yaw -= dx * .0055; cam.pitch = clamp(cam.pitch + dy * .004, .14, 1.35); cam.free = 4; }, zoom: f => { cam.zoom = clamp(cam.zoom * f, .55, 2.1); },
  key: c => { Au.start(); if (c === 'Escape') { if (!$('pausa').hidden) resume(); else if (playing()) pause(); return; } if (!playing() || paused) return; if (c === 'Space' && canAim()) { if (ready()) G.charge = 0; else hud.news('Espera a que pare tu bola'); } if (c === 'KeyE') use(); const d = /^Digit([1-4])$/.exec(c); if (d) emote(d[1] - 1); },
  keyup: c => { if (c === 'Space' && G.charge >= 0) { const o = { a: cam.yaw, p: G.charge }; G.charge = -1; if (playing() && !paused) fire(o); } },
});

// ---------- cámara ----------
const tgt = [0, 0, 0], see = { x: 0, y: 0, z: 0 };
function camera(dt) {
  const c = course(G.hole), W = world, sm = r => 1 - Math.exp(-dt * r); let px, py, pz, lx, ly, lz, rate = 6;
  const orbit = (x, y, z, a, d, h) => { lx = x; ly = y; lz = z; px = x - Math.sin(a) * d; pz = z - Math.cos(a) * d; py = y + h; };
  world.occ(playing() && live() && G.my ? 1 : 0);
  if (G.replay && playing()) { const r = G.replay, q = r.pos, t = (performance.now() - r.t0) / 1000; orbit(q.x, q.y + .1, q.z, r.yaw + Math.sin(t * .35) * .9, 3.1, 1.25 + Math.sin(t * .5) * .3); rate = 5; world.occ(1); }
  else if (!playing()) { const t = performance.now() / 1000 * .09, cc = c.cam; const wide = innerWidth > 760, a = Math.sin(t) * .32; px = 1.2 + Math.sin(a) * 4.6; pz = 10.6 + Math.cos(t * .7) * .6; py = 2.3 + Math.sin(t * .8) * .4; lx = wide ? -2.1 : 0; ly = wide ? .9 : innerWidth < innerHeight ? -2.3 : -.8; lz = 2.6; if (innerWidth < innerHeight) { px *= .7; pz += 1.6; py += .5; } rate = 2; if (cam.cut) rate = 99; }
  else if (G.phase === 'intro' && !cfg.calm && left() > 1.2) { const u = clamp(1 - (left() - 1.2) / 4.2, 0, 1), e = u * u * (3 - 2 * u), r = c.route, L = c.len.at(-1) * (1 - e); let i = 1; while (i < r.length - 1 && c.len[i] < L) i++; const a = r[i - 1], b = r[i], k = clamp((L - c.len[i - 1]) / Math.max(.01, c.len[i] - c.len[i - 1]), 0, 1), x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k; orbit(x, y + .2, z, Math.PI + (1 - e) * 1.1, 5.4 - e, 3.4 - e * .9); rate = cam.cut ? 99 : 4; cam.yaw = Math.PI; }
  else if (G.phase === 'fin') { px = .5; py = 3.1; pz = -1.1; lx = 0; ly = innerWidth > 760 ? .55 : -.2; lz = -7.6; if (innerHeight <= 560 && innerWidth > 560) { px += 2.7; lx += 2.7; ly = 1.7; } /* apaisado: el podio a la izquierda, la tabla a la derecha */ rate = cam.cut ? 99 : 3; }
  else if (G.my && !G.my.holed && !P(G.me)?.out && G.phase !== 'end') {
    const m = G.my, still = canShoot(m), v = Math.hypot(m.vx, m.vz); see.x = m.x + G.sx; see.y = m.y + G.sy; see.z = m.z + G.sz; cam.free = Math.max(0, cam.free - dt);
    if (still && !In.A.on && G.charge < 0 && cam.free <= 0 && !keysTurn()) { c.left(m.x, m.y, m.z, tgt); if (Math.hypot(tgt[0] - m.x, tgt[2] - m.z) > .3) { if (!G.turned) cam.yaw += ang(Math.atan2(tgt[0] - m.x, tgt[2] - m.z) - cam.yaw) * sm(2.6); } } else if (!still) { G.turned = false; if (v > 1.2 && cam.free <= 0) cam.yaw += ang(Math.atan2(m.vx, m.vz) - cam.yaw) * sm(.9); }
    const d = 4.1 * cam.zoom * (innerWidth < innerHeight ? 1.25 : 1), h = Math.sin(cam.pitch) * d, g = Math.cos(cam.pitch) * d; cam.tx += (see.x - cam.tx) * (cam.cut ? 1 : sm(11)); cam.ty += (see.y - cam.ty) * (cam.cut ? 1 : sm(6)); cam.tz += (see.z - cam.tz) * (cam.cut ? 1 : sm(11)); orbit(cam.tx, cam.ty + .28, cam.tz, cam.yaw, g, h); { const f = 1.25 * clamp(1.3 - cam.pitch, 0, 1); lx += Math.sin(cam.yaw) * f; lz += Math.cos(cam.yaw) * f; ly += .12; } rate = cam.cut ? 99 : 16;
  } else if (G.phase === 'end') { const q = c.cup; orbit(q[0], q[1] - 1.2, q[2], performance.now() / 1000 * .1 + 2.6, 5.2, 6.2); rate = cam.cut ? 99 : 1.6; } // tras el hoyo, vista de maqueta desde arriba, por encima de las piezas
  else { const q = c.cup, t = performance.now() / 1000 * .22; let f = null; if (G.phase === 'play') for (const p of G.ps.values()) if (p.id !== G.me && !p.pos && !p.out && p.v > .5) f = f && Math.hypot(f.x - q[0], f.z - q[2]) < Math.hypot(p.x - q[0], p.z - q[2]) ? f : p; const fx = f ? (f.x + q[0]) / 2 : q[0], fz = f ? (f.z + q[2]) / 2 : q[2]; orbit(fx, q[1] + .1, fz, t + 2.6, 5.6, 3.3); rate = 1.6; if (cam.cut) rate = 99; }
  const s = rate > 50 ? 1 : sm(rate); W.pos.x += (px - W.pos.x) * s; W.pos.y += (py - W.pos.y) * s; W.pos.z += (pz - W.pos.z) * s; W.look.x += (lx - W.look.x) * s; W.look.y += (ly - W.look.y) * s; W.look.z += (lz - W.look.z) * s; cam.cut = false;
}
const keysTurn = () => In.K.has('KeyA') || In.K.has('KeyD') || In.K.has('ArrowLeft') || In.K.has('ArrowRight');

// ---------- repetición ----------
function record() { if (!live() || G.k < G.recAt) return; G.recAt = G.k + 4; for (const p of G.ps.values()) { let l = G.rec.get(p.id); if (!l) G.rec.set(p.id, l = []); if (p.pos && l.done) continue; if (!l.length || p.v > .02 || p.fl & 2) l.push([Math.floor(p.kv ?? G.k), p.x, p.y, p.z]); if (p.fl & 2 && p.pos) l.done = true; if (l.length > 1500) l.shift(); } }
function startReplay(p) {
  const l = G.rec.get(p.id); const tr = l.slice(); if (tr[1][0] - tr[0][0] > 12) tr[0] = [tr[1][0] - 8, ...tr[0].slice(1)]; const k0 = tr[0][0], k1 = tr.at(-1)[0]; if (k1 - k0 < 20) { sheet(400); return; } G.replay = { p, tr, k0, k1, t0: performance.now(), sp: Math.max(HZ * .8, (k1 - k0) / 4.4), pos: { x: tr[0][1], y: tr[0][2], z: tr[0][3] }, i: 0, yaw: Math.atan2(tr.at(-1)[1] - tr[0][1], tr.at(-1)[3] - tr[0][3]) };
  $('repe').hidden = false; $('repe').lastElementChild.textContent = p.id === G.me ? 'Tuyo. Así fue' : `De ${p.name}. Así fue`; document.body.classList.add('cine'); Au.sfx('cuadro', .5);
}
function replay() { const r = G.replay, k = r.k0 + (performance.now() - r.t0) / 1000 * r.sp; while (r.i < r.tr.length - 2 && r.tr[r.i + 1][0] <= k) r.i++; const a = r.tr[r.i], b = r.tr[Math.min(r.tr.length - 1, r.i + 1)], u = clamp((k - a[0]) / Math.max(1, b[0] - a[0]), 0, 1), jump = Math.hypot(a[1] - b[1], a[3] - b[3]) > 1.5; const w = jump ? 1 : u; r.pos.x = a[1] + (b[1] - a[1]) * w; r.pos.y = a[2] + (b[2] - a[2]) * w; r.pos.z = a[3] + (b[3] - a[3]) * w; if (k > r.k1 && !r.end) { r.end = performance.now(); const c = course(G.hole).cup; world.fx.burst(c[0], c[1] + .1, c[2], CONF, 90, 3.6, { up: 1.5, size: .075, life: 2, g: 5, conf: true }); Au.sfx('hoyo'); } if (r.end && performance.now() - r.end > 900) { G.replay = null; $('repe').hidden = true; document.body.classList.remove('cine'); sheet(50); } return k; }

// ---------- final ----------
const WIN = ['ヽ(^o^)ノ', '\\(★‿★)/', '(⌐■_■)'], LOSE = ['(╥﹏╥)', '(ノ_<。)', '¯\\_(ツ)_/¯'];
function finale() {
  const l = [...G.ps.values()].sort((a, b) => b.tot - a.tot || a.id - b.id), i = l.findIndex(p => p.id === G.me), me = l[i]; $('hoja').hidden = true; G.podium = l.slice(0, 3).map(p => p.id); cam.cut = false; $('f-kao').textContent = pick(i === 0 ? WIN : i < 3 ? ['(^_^)b', '(◕‿◕)'] : LOSE);
  $('f-tit').textContent = i === 0 ? 'La copa es tuya' : i < 3 ? 'Subes al podio' : `Quedaste ${i + 1}º`; const rec = me && me.tot > cfg.best; if (rec) { cfg.best = me.tot; store.set('mejor', me.tot); } const aces = me ? me.card.filter(v => v === 1).length : 0; $('f-sub').textContent = me ? `${me.tot} puntos${aces ? `, ${aces} ${aces === 1 ? 'hoyo en uno' : 'hoyos en uno'}` : ''}. ${rec ? 'Tu mejor ronda hasta hoy.' : `Tu mejor ronda: ${cfg.best}.`}` : '';
  const o = $('f-lista'); o.replaceChildren(); l.forEach((p, j) => { const li = el('li', p.id === G.me ? 'yo' : ''), im = el('img'); im.src = faces[p.c]; im.alt = ''; li.append(el('span', '', j + 1), im, el('span', '', p.name), el('b', '', p.tot)); o.append(li); }); $('f-votos').textContent = ''; $('f-otra').disabled = false; $('final').hidden = false; $('final').classList.toggle('en', true); Au.sfx(i < 3 ? 'gana' : 'pierde'); G.confT = 0;
}
$('f-otra').onclick = () => { ses?.send({ t: 'r' }); Au.sfx('boton'); $('f-otra').disabled = true; $('f-votos').textContent = 'Listo. Esperando al resto.'; }; $('f-salir').onclick = () => leave();

// ---------- etiquetas ----------
const tags = new Map(), pr = {}, busy = Array.from({ length: 8 }, () => [0, 0, 0]);
function labels() {
  let nb = 0; const t = performance.now(); for (const p of G.ps.values()) {
    let g = tags.get(p.id); if (!g) { g = el('div', 'tag'); g.append(el('span')); $('letreros').append(g); tags.set(p.id, g); } const mine = p.id === G.me, s = g.firstChild, emo = p.emoT > t, txt = mine ? '' : p.name; if (s.textContent !== txt) s.textContent = txt; const hide = !playing() || G.replay || G.phase === 'fin' || (p.fl & 2 && !emo) || p.out || (G.phase === 'intro' && !emo) || (mine && !emo); const e = g.children[1]; if (emo && (!e || e.textContent !== p.emo)) { e?.remove(); g.append(el('em', '', p.emo)); } else if (!emo && e) e.remove();
    world.project(p.x, p.y + .36, p.z, pr); const far = world.pos.distanceTo(world.ball(p.id, p.c).root.position); g.style.display = hide || !pr.ok || (far > 13 && !emo) ? 'none' : ''; if (g.style.display === '') { g.style.transform = `translate(${pr.x.toFixed(1)}px,${pr.y.toFixed(1)}px)`; let o = clamp(1.7 - far / 9, .25, 1), w = p.name.length * 4 + 6; if (!emo) for (let i = 0; i < nb; i++) if (Math.abs(busy[i][0] - pr.x) < busy[i][2] + w && Math.abs(busy[i][1] - pr.y) < 15) { o = 0; break; } /* nombres encimados: queda uno */ if (o && nb < 8) { const e = busy[nb++]; e[0] = pr.x; e[1] = pr.y; e[2] = w; } g.style.opacity = o; }
  }
}

// ---------- bucle ----------
let last = performance.now(), beatN = -1;
function frame() {
  requestAnimationFrame(frame); const t = performance.now(), ms = t - last, dt = Math.min(.1, ms / 1000); last = t; if (!ses || world.hole < 0) return; if (!document.hidden) world.adapt(ms);
  const target = Math.floor(nowK()), act = !(ses.host && ses.paused); if (act && G.my) { if (target - G.k > 200) G.k = target; let n = 0; while (G.k < target && n++ < 240) advance(false); }
  if (act && !G.my) G.k = target; const s = Math.exp(-dt * 13); G.sx *= s; G.sy *= s; G.sz *= s;
  if (playing() && !paused && canAim()) { const q = (In.K.has('KeyA') || In.K.has('ArrowLeft') ? 1 : 0) - (In.K.has('KeyD') || In.K.has('ArrowRight') ? 1 : 0); G.hold = q ? (G.hold || 0) + dt : 0; if (q) { cam.yaw += q * dt * Math.min(1.9, .25 + G.hold * 1.6); G.turned = true; } if (In.K.has('KeyW') || In.K.has('ArrowUp')) cam.pitch = clamp(cam.pitch + dt, .14, 1.35); if (In.K.has('KeyS') || In.K.has('ArrowDown')) cam.pitch = clamp(cam.pitch - dt, .14, 1.35); if (G.charge >= 0) { G.chT = (G.charge === 0 ? 0 : G.chT) + dt; const u = (G.chT / 1.35) % 2; G.charge = Math.max(.001, u < 1 ? u : 2 - u); } } else G.charge = -1;
  let vk = act ? nowK() : G.k; if (G.replay) vk = replay(); world.movers(Math.max(0, Math.min(vk, G.k + 1)));
  // Bolas
  const kr = nowK() - (ses.host ? 8 : 13); for (const p of G.ps.values()) {
    const b = world.ball(p.id, p.c); let x, y, z; if (p.id === G.me && G.my) { const m = G.my; x = m.x + G.sx; y = m.y + G.sy; z = m.z + G.sz; p.kv = G.k; p.fl = (p.fl & ~6) | (m.holed ? 2 : 0) | (m.heavy ? 4 : 0); }
    else { const B = p.buf, n = B.length; if (!n) { b.root.visible = false; continue; } let a = B[0], c = null; for (let i = n - 1; i >= 0; i--) if (B[i].k <= kr) { a = B[i]; c = B[i + 1]; break; } if (c && a.j === c.j) { const u = clamp((kr - a.k) / (c.k - a.k), 0, 1), h = (c.k - a.k) * DT, u2 = u * u, u3 = u2 * u, q = (p0, v0, p1, v1) => (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * h * v0 + (3 * u2 - 2 * u3) * p1 + (u3 - u2) * h * v1, sharp = (a.vx * c.vx + a.vz * c.vz) < 0; x = sharp ? a.x + (c.x - a.x) * u : q(a.x, a.vx, c.x, c.vx); z = sharp ? a.z + (c.z - a.z) * u : q(a.z, a.vz, c.z, c.vz); y = a.y + (c.y - a.y) * u; } else { const e = c ? 0 : clamp((kr - a.k) * DT, 0, .12); x = a.x + a.vx * e; y = a.y; z = a.z + a.vz * e; } p.fl = a.fl; p.kv = Math.max(0, kr); }
    p.v = dt > 0 ? Math.min(20, Math.hypot(x - p.x, z - p.z) / dt) : 0; p.x = x; p.y = y; p.z = z; let vis = !p.out; if (p.fl & 2) { p.sink = Math.min(1, (p.sink || 0) + dt * 2.4); y -= p.sink * .16; vis = p.sink < 1; } else p.sink = 0;
    if (G.replay) { vis = G.replay.p === p; ({ x, y, z } = G.replay.pos); } if (G.phase === 'fin') { const i = (G.podium || []).indexOf(p.id); vis = i >= 0; if (vis) { const s2 = [[0, .62], [-1.05, .42], [1.05, .26]][i]; x = s2[0]; y = 1 + s2[1] + R * 3.2 + Math.abs(Math.sin(t / 1000 * (3.4 - i * .4) + i)) * (i ? .12 : .3); z = -7.6; } } else world.podium(null);
    b.root.visible = vis; b.update(x, y, z, dt, p.fl & 4, p.fl & 2); if (G.phase === 'fin') { b.root.scale.setScalar(3.2); b.yaw = 0; b.ball.rotation.set(.2, .4, 0); }
    if (p.magT > t) { if (t > (p.wv || 0)) { p.wv = t + 330; world.fx.wave(p.x, p.y - R, p.z, 3.2, 0xe2503c, .7, true); } } if (vis && p.v > 5 && Math.random() < dt * 40) world.fx.burst(p.x, p.y, p.z, [BALLS[p.c].c], 1, .2, { size: .05, life: .35, g: 0 });
  }
  if (G.phase === 'fin' && playing()) { world.podium(G.podium?.length || 0); if (t > (G.confT || 0)) { G.confT = t + 420; world.fx.burst((Math.random() - .5) * 4, 4.2, -7.4 + Math.random(), CONF, 16, 1.4, { up: .4, size: .08, life: 3.2, g: 3, conf: true }); } }
  record(); camera(dt);
  // Puntería
  const o = ready() ? aimOf() : null, m = G.my, F = world.fx; if (o) { const T = Object.assign({}, m), pts = [], c = course(G.hole); shoot(T, o.a, o.p); let L = 0; for (let i = 1; i < 130 && L < 3.4 && !T.rest; i++) { const x = T.x, z = T.z, tp = T.tp; step(T, c, G.k + i); if (T.tp !== tp || T.holed) break; L += Math.hypot(T.x - x, T.z - z); if (L > pts.length * .19) pts.push([T.x, T.y, T.z]); } F.aim(pts, m.x, m.y, m.z, o.a, o.p); } else F.aim(null);
  if (Math.abs((G.lp ?? 0) - (o ? o.p : 0)) > .1) { G.lp = o ? o.p : 0; if (o) Au.sfx('boton', .3); }
  const mine = playing() && live() && m && !m.holed && !P(G.me)?.out && !G.replay; F.ring.visible = !!mine; if (mine) { F.ring.position.set(m.x + G.sx, m.y + G.sy - R + .012, m.z + G.sz); const k = canShoot(m) ? 1 + Math.sin(t / 220) * .09 : .8; F.ring.scale.setScalar(k); F.ring.material.opacity = canShoot(m) ? .95 : .3; F.ring.material.color.set(BALLS[P(G.me).c].ui); }
  if (mine) world.focus(m.x + G.sx, m.y + G.sy, m.z + G.sz); else if (G.replay) world.focus(G.replay.pos.x, G.replay.pos.y, G.replay.pos.z);
  world.render(dt, cfg.calm); labels(); ui(o, mine, t); Au.rolling(mine && m.ground ? Math.hypot(m.vx, m.vz) : 0, mine && !paused);
}
function ui(o, mine, t) {
  if (!playing()) return; const q = P(G.me), l = Math.max(0, left()); hud.card(G.ps.values(), G.me); hud.clock(G.phase === 'play' ? l : G.phase === 'intro' ? PLAY : 0, PLAY); const n = Math.ceil(l); if (n !== beatN) { beatN = n; if (G.phase === 'intro' && n <= 3 && n > 0) { Au.sfx('cuenta'); hud.shout(String(n), '', .9); } if (G.phase === 'play' && n <= 10 && n > 0) { Au.sfx('prisa'); if (n === 10) { Au.music(2); hud.news('Diez segundos'); } } if (G.phase === 'end' && !$('hoja').hidden) $('h-sig').textContent = G.leg + 1 < G.of ? `${INFO[(G.hole + 1) % HOLES].room} en ${n}` : `Entrega de premios en ${n}`; if (G.phase === 'fin' && $('f-votos').textContent === '' && n < 20) $('f-votos').textContent = `La siguiente ronda empieza en ${n}`; }
  const pow = $('fuerza'); if (o) { world.project(G.my.x, G.my.y, G.my.z, pr); pow.style.opacity = 1; pow.style.transform = `translate(${pr.x + 62}px,${pr.y - 80}px)`; pow.firstChild.style.transform = `scaleY(${o.p})`; } else pow.style.opacity = 0;
  const can = ready(); hud.strokes(q?.n || 0, !q || !live() || !G.my ? '' : G.my.holed ? '' : q.out ? '' : can ? (q.n ? `Golpe ${q.n + 1}` : 'Tu salida') : ''); $('objeto').classList.toggle('usado', !G.item); $('objeto').style.opacity = mine ? '' : 0;
  const help = $('ayudita'), learn = cfg.sabe < 3 && mine && can; const hk = !learn ? '' : In.touch.on ? 'd' : 'r'; if (help.dataset.k !== hk) { help.dataset.k = hk; help.replaceChildren(); if (hk === 'd') help.append('Tira hacia atrás en cualquier parte y suelta. Dos dedos giran la cámara.'); if (hk === 'r') help.append('Arrastra hacia atrás y suelta. ', el('kbd', '', 'Botón derecho'), ' gira la cámara.'); }
  const h = $('mano'), sh = learn && !o && G.charge < 0 && !(In.A.on); if (h.hidden === sh) h.hidden = !sh; if (sh) { world.project(G.my.x, G.my.y, G.my.z, pr); h.style.transform = `translate(${pr.x - 26}px,${pr.y + 6}px)`; }
}

// ---------- sesión ----------
const who = () => ({ name: cfg.name || 'Visitante', c: cfg.c });
function bind(s) { ses?.close(); for (const id of [...G.ps.keys()]) world.dropBall(id); for (const g of tags.values()) g.remove(); tags.clear(); G = fresh(); ses = s; s.onmsg = onmsg; s.onclose = lost; }
async function begin(s) {
  await iris(true); $('sala').hidden = true; bind(s); mode = 'juego'; paused = false; closeSet(); document.body.dataset.modo = 'juego'; document.body.classList.remove('cine', 'enSala'); $('pausa').hidden = true; cam.yaw = Math.PI; cam.pitch = .4; cam.zoom = 1; cam.cut = true; s.start(); if (s.dead) return lost(); if (s.code) { try { history.replaceState(null, '', '#' + s.code); } catch { /* sin historial */ } } $('b-sala').hidden = !s.code; $('b-sala').querySelector('b').textContent = s.code || ''; lobby(); setTimeout(() => $('iris').classList.remove('cerrado'), 150); view('inicio'); $('boleto').classList.remove('corta');
}
function lobby() {
  const on = playing() && G.phase === 'lobby'; $('sala').hidden = !on; document.body.classList.toggle('enSala', on); if (!on) return; $('s-cod').textContent = ses.code || ''; const h = [...G.ps.values()].filter(p => !p.bot), u = $('s-gente'); u.replaceChildren(); for (const p of h) { const li = el('li'), im = el('img'); im.src = faces[p.c]; im.alt = ''; li.append(im, el('span', '', p.name + (p.id === G.me ? ' (tú)' : ''))); u.append(li); }
  $('s-txt').textContent = ses.host ? (h.length > 1 ? 'Cuando quieras. Los huecos los llenan bots.' : 'Pasa el código o el enlace. Mientras, practica aquí mismo.') : 'Quien abrió la sala da la salida. Mientras, practica aquí mismo.'; $('s-ir').hidden = !ses.host;
}
$('s-ir').onclick = () => { Au.sfx('boton'); if (ses?.host) ses.match.begin(); }; $('s-salir').onclick = () => leave();
async function copy() { const u = location.href.split('#')[0] + '#' + ses.code; try { await navigator.clipboard.writeText(u); hud.toast('Enlace copiado'); } catch { hud.toast('Código de la sala: ' + ses.code); } } $('s-copiar').onclick = $('b-sala').onclick = copy;
async function lost() { // se fue el anfitrión: alguien de la sala toma el relevo
  const old = { room: ses.room, code: ses.code }, seed = { leg: G.phase === 'end' ? Math.min(G.of - 1, G.leg + 1) : G.leg, ps: [...G.ps.values()].map(p => ({ name: p.name, c: p.c, tot: p.tot - (G.phase !== 'end' && G.phase !== 'fin' && p.pos ? p.got : 0), card: p.card, bot: p.bot ? 1 : 0 })) }, wasLobby = G.phase === 'lobby', mine = P(G.me); const w = { name: mine?.name || who().name, c: mine?.c ?? cfg.c }; hud.toast('El anfitrión se fue. Buscando relevo', 6000); const n = ++flow;
  if (G.phase === 'fin') seed.ps.forEach(p => { p.tot = 0; p.card = []; }), seed.leg = 0;
  try { const s = await rejoin(old, w, wasLobby ? null : seed, wasLobby); if (n !== flow) return s.close(); await begin(s); hud.toast(s.host ? 'Ahora la sala es tuya' : 'Sala recuperada'); } catch { if (n !== flow) return; await begin(localSession(w, { seed: wasLobby ? null : seed })); hud.toast('Sin conexión con la sala. Sigues con bots', 5000); }
}
async function menu() { mode = 'menu'; document.body.dataset.modo = 'menu'; document.body.classList.remove('enSala', 'cine', 'intro', 'tras', 'fin'); paused = false; for (const i of ['pausa', 'final', 'hoja', 'repe', 'cartel', 'sala']) $(i).hidden = true; bind(localSession(null)); ses.start(); cam.cut = true; Au.music(0); Au.suspend(false); $('iris').classList.remove('cerrado'); }
async function leave() { ++flow; ++changing; await iris(true); try { history.replaceState(null, '', location.pathname + location.search); } catch { /* sin historial */ } menu(); }

let solo = false;
function pause() { if (paused) return; paused = true; In.cancel(); G.charge = -1; $('pausa').hidden = false; solo = ses.host && ses.humans() <= 1 && !(ses.online && ses.code); if (solo) { ses.paused = true; Au.suspend(true); } $('pa-txt').textContent = solo ? 'El museo se queda quieto hasta que vuelvas.' : 'La ronda sigue corriendo para los demás.'; keyList($('pa-teclas')); $('seguir').focus(); }
function resume() { if (!paused) return; paused = false; $('pausa').hidden = true; if (ses.paused) { ses.paused = false; G.off = null; G.left = ses.match.left; G.leftAt = performance.now(); clock(ses.match.k); } Au.suspend(false); if (settingsFromGame) closeSet(); }
$('b-pausa').onclick = pause; $('seguir').onclick = resume; $('salir').onclick = () => { ses.paused = false; Au.suspend(false); leave(); };
// Los ajustes son los mismos dentro y fuera de la partida
let settingsFromGame = false; const SET = document.querySelector('[data-v=ajustes]'), HOME = $('boleto'); function closeSet() { settingsFromGame = false; HOME.append(SET); SET.hidden = true; $('pa-set')?.remove(); $('pausa').querySelector('.hojita').hidden = false; }
$('pa-ajustes').onclick = () => { settingsFromGame = true; const d = el('div', 'hojita'); d.id = 'pa-set'; $('pausa').querySelector('.hojita').hidden = true; $('pa-set')?.remove(); d.append(SET); SET.hidden = false; $('pausa').append(d); };

function view(v) { for (const e of $('boleto').querySelectorAll('[data-v]')) e.hidden = e.dataset.v !== v; if (v === 'ayuda') keyList($('ay-teclas')); }
for (const b of document.querySelectorAll('.volver')) b.onclick = () => { Au.sfx('papel'); if (settingsFromGame) closeSet(); else view('inicio'); };
$('v-codigo').onclick = () => { view('codigo'); $('codigo').focus(); }; $('v-ayuda').onclick = () => view('ayuda'); $('v-ajustes').onclick = () => view('ajustes');
document.addEventListener('click', e => { if (e.target.closest?.('button')) { Au.start(); Au.sfx('boton'); } });
faces.forEach((src, i) => { const b = el('button'), im = el('img'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', BALLS[i].name); b.title = BALLS[i].name; im.src = src; im.alt = ''; b.append(im); b.onclick = () => { cfg.c = i; store.set('bola', i); pickBall(); }; $('bolas').append(b); }); const pickBall = () => [...$('bolas').children].forEach((b, i) => { b.setAttribute('aria-checked', i === cfg.c); b.tabIndex = i === cfg.c ? 0 : -1; }); pickBall();
$('bolas').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.code]; if (d) { cfg.c = (cfg.c + d + 8) % 8; store.set('bola', cfg.c); pickBall(); $('bolas').children[cfg.c].focus(); e.preventDefault(); } });
$('nombre').value = cfg.name; $('nombre').oninput = e => { cfg.name = e.target.value.trim(); store.set('nombre', cfg.name); };
const bindR = (id, k, fn) => { const e = $(id); e.value = cfg[k]; e.oninput = () => { cfg[k] = +e.value; store.set(k, cfg[k]); fn?.(); }; }; bindR('a-fx', 'fx', () => { Au.vol.fx = cfg.fx; Au.apply(); Au.sfx('bola'); }); bindR('a-mus', 'mus', () => { Au.vol.mus = cfg.mus; Au.apply(); }); bindR('a-sen', 'sen'); $('a-cal').value = cfg.cal; $('a-cal').onchange = e => { cfg.cal = e.target.value; store.set('cal', cfg.cal); world.setQuality(cfg.cal); }; $('a-mov').checked = cfg.calm; $('a-mov').onchange = e => { cfg.calm = e.target.checked; store.set('calm', cfg.calm); };
$('objeto').onclick = use; $('b-cara').onclick = () => { $('caras').hidden = !$('caras').hidden; }; EMOTES.forEach((t, i) => { const b = el('button', '', t); b.type = 'button'; b.onclick = () => emote(i); $('caras').append(b); });

const WHY = { nadie: 'No hay ninguna sala con ese código.', llena: 'Esa sala ya está completa.', timeout: 'La sala no contesta. Prueba otra vez.', 'sin-red': 'No hay conexión con el servicio de salas.' };
async function go(title, fn, back) { // entra a una sala; si no hay red, cae a bots y lo dice
  const n = ++flow; view('espera'); $('e-tit').textContent = title; Au.sfx('papel'); try { const s = await fn(); if (n !== flow) return s.close(); $('boleto').classList.add('corta'); await wait(260); await begin(s); Au.sfx('reloj'); } catch (e) { if (n !== flow) return; if (back) { view('codigo'); $('c-err').textContent = WHY[e.message] || WHY['sin-red']; return; } await begin(localSession(who())); hud.toast('Sin conexión para jugar en línea. Ronda con bots', 5000); }
}
$('e-no').onclick = () => { flow++; view('inicio'); };
$('jugar').onclick = () => go('Buscando partida', () => quickMatch(who())); $('crear').onclick = () => go('Abriendo tu sala', () => createRoom(newCode(), who())); $('solo').onclick = async () => { ++flow; $('boleto').classList.add('corta'); Au.sfx('papel'); await wait(300); await begin(localSession(who())); Au.sfx('reloj'); };
document.querySelector('form[data-v=codigo]').onsubmit = e => { e.preventDefault(); const c = $('codigo').value.trim().toUpperCase(); if (!validCode(c)) { $('c-err').textContent = 'Son cinco letras o números, sin O, 0, I ni 1.'; return; } $('c-err').textContent = ''; go('Entrando a la sala', () => joinCode(c, who()), true); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (playing() && ses.host && ses.humans() <= 1 && !(ses.online && ses.code)) pause(); Au.suspend(true); } else { last = performance.now(); Au.suspend(!!ses?.paused); } });
const h0 = location.hash.slice(1).toUpperCase(); await menu(); if (validCode(h0)) { view('codigo'); $('codigo').value = h0; }
window.gm = { get G() { return G; }, get ses() { return ses; }, world, cfg, cam, fire, use, ready, canAim, course }; requestAnimationFrame(frame);
