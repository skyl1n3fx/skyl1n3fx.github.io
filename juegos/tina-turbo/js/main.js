// Cliente: junta la sesión (local o en red), la física de tu tina, la escena y el marcador.
import { World, LOOK, TIERS } from './scene.js';
import { PODIUM } from './house.js';
import { localSession, openCode, quickMatch, newCode, validCode } from './net.js';
import { theTrack, ITEMS, CHAR_NAMES, CHARS } from './race.js';
import { newBoat, step, bump, wake, hit, give, rescue, level, CHARGE } from './physics.js';
import { Recorder, readGhost, houseGhost } from './ghost.js';
import { keepRace } from './valid.js';
import { newBrain, drive } from './ai.js';
import { clamp } from './track.js';
import { bigState } from './waves.js';
import * as In from './input.js';
import * as Au from './audio.js';
import { Hud, $, el, time, keys, tiles, ITEM } from './hud.js';

const BIO = ['Sesenta años de baños de tina. Ninguno tranquilo.', 'Se vistió para el fondo del mar. Llegó al pasillo.', 'Nada mejor que tú, y lo sabe.', 'Toma las curvas de un salto.', 'El bigote es el timón de repuesto.', 'Odia el agua. Corre para salir antes.', 'Ocho brazos y ni un freno.', 'De etiqueta hasta en la ducha.'];
const store = { get(k, d) { try { const v = localStorage.getItem('tt-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('tt-' + k, JSON.stringify(v)); } catch { /* modo privado */ } } };
const num = (v, d, lo, hi) => (typeof v === 'number' && v >= lo && v <= hi ? v : d);
const cfg = { name: String(store.get('nombre', '') || '').slice(0, 14), c: num(store.get('c', 0), 0, 0, 7) | 0, fx: num(store.get('fx', .8), .8, 0, 1), mus: num(store.get('mus', .5), .5, 0, 1), modo: store.get('modo') === 'raton' ? 'raton' : 'teclado', cal: ['auto', 'alta', 'media', 'baja'].includes(store.get('cal')) ? store.get('cal') : 'auto', calm: store.get('calm', matchMedia('(prefers-reduced-motion: reduce)').matches) === true };
Au.vol.fx = cfg.fx; Au.vol.mus = cfg.mus; In.cfg.mode = cfg.modo;
const wait = ms => new Promise(r => setTimeout(r, ms)), curtain = on => { $('cortina').classList.toggle('cerrada', on); return wait(on ? 640 : 0); };

tiles(); await Promise.race([Promise.all([document.fonts.load('40px Shrikhand'), document.fonts.load('700 30px Sansita')]).catch(() => {}), wait(2500)]);
const tr = theTrack(), world = new World($('c'), tr), hud = new Hud(tr), icons = world.portraits(); world.onTier = i => { if (world.quality === 'auto') store.set('nivel', i); $('a-niv').textContent = world.quality === 'auto' ? 'Ahora: ' + TIERS[i] + '.' : ''; }; world.setQuality(cfg.cal, num(store.get('nivel'), undefined, 0, 2));
let ses = null, playing = false, paused = false, G = fresh();
function fresh() { return { ps: new Map(), me: null, B: null, brain: null, phase: 'grid', left: 9, no: 0, off: null, box: tr.boxes.map(() => 1), soaps: [], ducks: [], bigs: [], res: [], item: null, itemAt: 0, sendAt: 0, plugs: [], place: true, laps: 3, lap: 1, t0: 0, early: false, sd: 9, sh: {}, pred: {}, fin: 0, auto: false, press: 0, wet: {}, wy: 0, laps1: [], rec: null }; }

// ---------- mensajes del anfitrión ----------
const P = id => G.ps.get(id), nm = id => (id === G.me ? 'Tú' : P(id)?.name || '?');
function roster(r) {
  const seen = new Set(); for (const o of r) { let p = G.ps.get(o.id); if (!p) G.ps.set(o.id, p = { id: o.id, buf: [], x: 0, y: 14, z: 0, yaw: 0, vx: 0, vz: 0, prog: 0, fin: 0, fl: 0, spin: 0, s: null, rol: 0, pit: 0, wd: 0 }); p.name = o.name; p.bot = !!o.bot; p.c = o.c; p.slot = o.slot; seen.add(o.id); const b = world.boat(o.id, o.c); world.tag(b, o.id === G.me || !playing ? '' : o.name, LOOK[o.c].ui); }
  for (const id of [...G.ps.keys()]) if (!seen.has(id)) { G.ps.delete(id); world.dropBoat(id); } lobby();
}
function phase(m) {
  G.phase = m.phase; G.left = m.left; G.no = m.no; G.at = m.at; if (m.r) roster(m.r); G.soaps = (m.soaps || []).map(o => ({ ...o })); G.bigs = m.bigs || []; G.res = m.res || []; if (m.box) G.box = m.box;
  if (ses?.trial && m.phase === 'grid') G.rec = null; if (m.phase === 'grid' || m.phase === 'lobby') { G.place = true; G.item = null; G.lap = 1; G.fin = 0; G.auto = false; G.sd = 9; G.press = 0; G.plugs = []; for (const p of G.ps.values()) { p.buf.length = 0; p.fin = 0; p.spin = 0; } $('final').hidden = true; world.boats.forEach(b => (b.root.visible = true)); if (playing) Au.music(m.phase === 'lobby' ? 0 : 1); G.cut = true; }
  if (m.phase === 'race') { G.t0 = m.t0 ?? m.at; if (ses?.trial) G.rec = new Recorder(); if (playing && G.B && !G.joined) { hud.big('¡Al agua!', 1); Au.sfx('ya'); if (G.press > 0) { give(G.B, .95); world.boat(G.me, 0).squash(3); hud.news('Salida perfecta'); Au.sfx('turbo'); } } }
  if (m.phase === 'end' && playing) finale(); G.joined = false; lobby();
}
function onmsg(m) {
  if (!m || typeof m !== 'object') return;
  switch (m.t) {
    case 'hi': G.me = m.id; G.laps = m.laps; G.joined = m.phase === 'race'; phase(m); if (m.phase === 'race' || m.phase === 'end') { put(m.b); G.place = false; if (m.phase === 'race') hud.big(ses?.kept || G.kept ? '¡Sigue la carrera!' : '¡Entras en carrera!', 1.8, true); } break;
    case 'roster': roster(m.r); break;
    case 'phase': phase(m); break;
    case 'w': snap(m); break;
    case 'fix': if (m.no === G.no) put(m.b); break;
    case 'box': G.box[m.i] = m.on; if (!m.on) { const b = tr.boxes[m.i], p = P(m.id); world.fx.burst(b.x, b.y + 1.2, b.z, [0xf79aa0, 0xfff3c4, 0xf6cf5a, 0xffffff], 22, 7); if (m.id === G.me) { Au.sfx('caja'); if (m.it && ITEMS.includes(m.it)) { G.item = m.it; G.itemAt = now() + .85; G.told = false; } } else if (p) Au.sfx('pop', near(b) * .5); } break;
    case 'soap': G.soaps.push({ ...m.o }); if (G.soaps.length > 24) G.soaps.shift(); Au.sfx('burbuja'); break;
    case 'del': G.soaps = G.soaps.filter(o => o.id !== m.id); break;
    case 'used': if (m.id === G.me) { G.item = null; if (m.it === 'pato') Au.sfx('pato'); if (m.it === 'burbuja') Au.sfx('burbuja'); } break;
    case 'nada': if (playing) hud.news('No hay nadie cerca'); break;
    case 'big': if (G.bigs.length < 8) G.bigs.push({ s0: m.s0, t0: m.t0 }); if (m.by === G.me) { give(G.B, 2.2); hud.news('Cabalga la ola'); } else if (G.B && tr.delta(m.s0, G.B.s) > 0 && tr.delta(m.s0, G.B.s) < 160 && playing) hud.big('¡Ola!', .9, true); Au.sfx('ola', m.by === G.me ? 1 : .6); break;
    case 'plug': { const a = P(m.a), b = P(m.b); if (!a || !b) break; G.plugs.push({ a: m.a, b: m.b, t: 0, ok: m.ok }); if (m.ok && m.a === G.me) { G.B.tow = { id: m.b, f: 34, t: 1.5 }; give(G.B, .5); } if (m.ok && m.b === G.me) { G.B.tow = { id: m.a, f: 30, t: 1.3 }; feel(.5); hud.news(nm(m.a) + ' te tira del tapón'); } if (m.a === G.me && m.ok) hud.news('Enganchaste a ' + nm(m.b)); Au.sfx('destapador', m.a === G.me || m.b === G.me ? 1 : near(a) * .7); break; }
    case 'pop': { const p = P(m.id); if (!p) break; Au.sfx('pop', m.id === G.me ? 1 : near(p)); world.fx.burst(p.x, p.y + 1, p.z, [0xdffcff, 0xffffff], 24, 7); if (m.id === G.me) hud.news('La burbuja aguantó'); break; }
    case 'hit': { const p = P(m.id); if (!p) break; p.spin = p.spun = m.k === 'jabon' ? 1.15 : 1.35; const mine = m.id === G.me; if (mine) { hit(G.B, m.k); feel(1); hud.news({ pato: 'Te alcanzó el patito de ', jabon: 'Pisaste el jabón de ', ola: 'Te arrasó la ola de ' }[m.k] + (m.by === G.me ? 'ti mismo' : nm(m.by))); } else if (m.by === G.me) hud.news({ pato: 'Patito en el blanco: ', jabon: 'Resbaló ', ola: 'Tu ola arrasó a ' }[m.k] + nm(m.id)); const v = mine || m.by === G.me ? 1 : near(p); Au.sfx(m.k === 'jabon' ? 'jabon' : 'golpe', v); Au.sfx('giro', v * .8); world.fx.splash(p.x, p.y, p.z, 14, 34); world.boat(m.id, p.c).squash(6); break; }
    case 'quack': { const L = tr.locate(m.x, m.z, m.s, {}); world.fx.burst(m.x, L.y + 1, m.z, [0xffd23a, 0xfff3c4, 0xf47b20], 26, 8); Au.sfx('pato', near(m)); break; }
    case 'horn': { const p = P(m.id); if (p) Au.horn(p.c, m.id === G.me ? 1 : near(p)); break; }
    case 'lap': if (m.id === G.me) { G.lap = m.lap; if (ses.trial) split(m.lap - 1); if (m.lap === G.laps) { hud.big('Última vuelta', 1.7, true); Au.sfx('ultima'); Au.music(2); } else { hud.big('Vuelta ' + m.lap, 1.3, true); Au.sfx('vuelta'); } } break;
    case 'fin': { const p = P(m.id); if (p) p.fin = m.time; if (ses.trial) { trialEnd(m.time); break; } if (m.id === G.me) { G.fin = m.pos; G.auto = true; G.brain = newBrain(Math.random, .6); G.item = null; hud.big(m.pos === 1 ? '¡Ganaste!' : m.pos + 'º lugar', 2.6); Au.sfx(m.pos <= 3 ? 'gana' : 'pierde'); Au.music(0); if (m.pos <= 3) G.conf = 1.6; } else if (playing && m.pos === 1) hud.news(nm(m.id) + ' cruzó primero'); break; }
  }
}
const now = () => performance.now() / 1000 + (G.off ?? 0), near = p => { const c = world.cam.position; return clamp(1.15 - Math.hypot(p.x - c.x, p.z - c.z) / 60, 0, 1); };
const feel = v => { if (!cfg.calm) world.shake = Math.max(world.shake, v); };
function put(b) { const y0 = G.B; G.B = newBoat({ x: b[0], y: b[1], z: b[2], yaw: b[3], s: tr.locate(b[0], b[2], null, {}).s }); G.B.vx = b[4]; G.B.vz = b[6]; if (!y0) G.cut = true; }
function snap(m) {
  const o = m.at - performance.now() / 1000; G.off = G.off === null || Math.abs(o - G.off) > 1 ? o : G.off + (o - G.off) * (o > G.off ? .3 : .015); G.left = m.left; G.leftAt = performance.now(); G.ducks = m.d || [];
  for (const [id, x, y, z, yaw, vx, vy, vz, fl, prog, fin] of m.p) { const p = P(id); if (!p) continue; p.prog = prog; p.fin = fin; if (id === G.me) { G.shield = !!(fl & 4); if (G.place) { put([x, y, z, yaw, 0, 0, 0]); G.place = false; } continue; } p.buf.push({ t: m.at, x, y, z, yaw, vx, vy, vz, fl }); if (p.buf.length > 12) p.buf.shift(); }
}
function remote(p, t, dt) { // interpola entre fotos; si faltan, prolonga un poco la trayectoria
  const B = p.buf, n = B.length; if (!n) return; let a = B[0], b = null; for (let i = n - 1; i >= 0; i--) if (B[i].t <= t) { a = B[i]; b = B[i + 1]; break; }
  let x, y, z, yaw; if (b) { const d = b.t - a.t || .05, u = clamp((t - a.t) / d, 0, 1), u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2; x = h0 * a.x + h1 * d * a.vx + h2 * b.x + h3 * d * b.vx; z = h0 * a.z + h1 * d * a.vz + h2 * b.z + h3 * d * b.vz; y = a.y + (b.y - a.y) * u; yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * u; p.vx = a.vx + (b.vx - a.vx) * u; p.vz = a.vz + (b.vz - a.vz) * u; }
  else { const e = clamp(t - a.t, 0, .25); x = a.x + a.vx * e; z = a.z + a.vz * e; y = a.y; yaw = a.yaw; p.vx = a.vx; p.vz = a.vz; }
  const f = Math.hypot(x - p.x, z - p.z) > 12 ? 1 : 1 - Math.exp(-dt * 28); const y0 = p.yaw; p.x += (x - p.x) * f; p.z += (z - p.z) * f; p.y += (y - p.y) * f; p.yaw += Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)) * f; p.wr = p.wr * .8 + -(p.yaw - y0) / Math.max(dt, .004) * .2 || 0; const f0 = p.fl; p.fl = a.fl; if ((f0 & 2) === 0 && a.fl & 2) Au.sfx('turbo', near(p) * .35);
}

// ---------- bucle ----------
let last = performance.now(), L = {}, L2 = {}, camT = 0, shot = 0, hudT = 0, sndT = 0, prevC = 9;
function frame(ts) {
  requestAnimationFrame(frame); const raw = ts - last; last = ts; const dt = clamp(raw / 1000, .001, .25); if (paused && ses?.paused) { world.render(now(), G.bigs, world.cl, 0); return; } world.adapt(raw);
  if (!ses) return; const t = now(), inp = In.read(dt), race = G.phase === 'race' || G.phase === 'end', B = G.B; G.bigs = G.bigs.filter(w => t - w.t0 < 5 && (t < w.t0 || bigState(w, t, tr.len)));
  const left = Math.max(0, G.left - (performance.now() - (G.leftAt || 0)) / 1000);
  for (const p of G.ps.values()) if (p.id !== G.me) remote(p, t - .08, dt);
  if (B) { mine(B, inp, dt, t, race, left); const p = P(G.me); if (p) { Object.assign(p, { x: B.x, y: B.y, z: B.z, yaw: B.yaw, vx: B.vx, vz: B.vz, wr: B.wr, fl: flags(B) | (G.shield ? 4 : 0) }); } }
  if (G.phase === 'grid' && playing && left <= 3.02) { const c = Math.ceil(left); if (c !== prevC && c > 0) { prevC = c; hud.big(String(c), .95); Au.sfx('tres'); } } else prevC = 9;
  const order = [...G.ps.values()].sort((a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog)); let gl = 0; const pod = G.phase === 'end' && left < 11.2 && playing && (!ses.trial || G.done?.beat); document.body.classList.toggle('podio', pod);
  for (const p of G.ps.values()) { const bv = world.boat(p.id, p.c); if (pod) { if (bv.tag) bv.tag.visible = false; podium(p, bv, dt, t); continue; } const lens = world.cam.position; bv.root.visible = p.id === G.me || Math.hypot(p.x - lens.x, p.y + 1 - lens.y, p.z - lens.z) > (playing ? 2.4 : 5.5); draw(p, bv, dt, t); // nadie tapa el objetivo
    if (p.fl & 32 && gl < 3) world.glove(gl++, p, p.id === G.me && B ? B.resc : .9); } for (; gl < 3; gl++) world.glove(gl, null, 0);
  G.plugs = G.plugs.filter(k => (k.t += dt) < (k.ok ? 1.5 : .5) && P(k.a) && P(k.b)); for (let i = 0; i < 3; i++) { const k = G.plugs[i]; if (k) world.rope(i, P(k.a), P(k.b), k.t * 5); else world.rope(i, null, null, 0); }
  if (ses.trial) phantom(t, dt); if (playing) { const b = G.B, k = !b || cfg.calm || pod ? 0 : clamp(b.boost > 0 ? .75 : 0, 0, 1) + (b.dr > .05 ? .25 + b.dr * .5 : 0) + clamp((Math.hypot(b.vx, b.vz) - 25) / 22, 0, .35); world.fx.wind(race ? Math.min(1, k) : 0, dt); } else world.fx.wind(0, dt);
  world.things(t, dt, G.box.map((v, i) => v && !(G.pred[i] > t)), G.soaps, G.ducks, G.bigs); camera(dt, t, order, left, pod); if (G.conf > 0) { G.conf -= dt; const c = world.cl; for (let i = 0; i < 4; i++) world.fx.confetti(c.x, c.y + 9, c.z, 10); }
  world.render(t, G.bigs, pod ? PODIUM : world.cl, dt);
  if ((hudT -= dt) < 0) { hudT = .07; if (playing) board(order, t, left); } sound(dt, order);
}
const NOBIG = [], flags = b => (b.drift ? 1 : 0) | (b.boost > 0 ? 2 : 0) | (b.spin > 0 ? 8 : 0) | (b.air > .3 ? 16 : 0) | (b.resc > 0 ? 32 : 0) | (b.drift ? level(b.ch) << 6 : 0) | (b.drift > 0 ? 256 : 0);

const FOAM = [0xffffff, 0xffe07a, 0xff9d3c, 0xf0432e];
function mine(B, inp, dt, t, race, left) {
  if (G.frozen) return; if (!race) { const l = tr.locate(B.x, B.z, B.s, L); B.y += (tr.water(B.x, B.z, l, t, G.bigs) - B.y) * Math.min(1, dt * 12); B.h = B.y; const go = In.autoGas() ? inp.drift : inp.gas; if (G.phase === 'grid') { if (go && !G.gas0) G.press = left < .97 && left > 0 ? 1 : -1; if (!go) G.press = 0; } G.gas0 = go; return; }
  const c = G.auto || paused ? drive(G.brain ||= newBrain(Math.random, .5), B, tr, t, G.soaps, Math.random) : inp;
  if (B.tow) { const o = P(B.tow.id); if (o && (B.tow.t -= dt) > 0) { B.pull = .1; B.px = o.x; B.pz = o.z; B.pf = B.tow.f; } else B.tow = null; }
  if (G.phase === 'race' && !G.auto) wake(B, [...G.ps.values()].filter(p => p.id !== G.me && !(p.fl & 32)), dt); else B.dr = 0;
  step(B, c, dt, tr, t, G.bigs); if (G.rec && !G.fin) G.rec.add(t - G.t0, B, tr.water(B.x, B.z, tr.locate(B.x, B.z, B.s, G.wet), t, NOBIG)); for (const p of G.ps.values()) if (p.id !== G.me) { const v = bump(B, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: p.vx, vz: p.vz, resc: p.fl & 32 ? 1 : 0 }); if (v > 3) { Au.sfx('tina', v / 14); feel(Math.min(.5, v * .03)); world.boat(G.me, 0).squash(v * .18); world.boat(p.id, p.c).squash(v * .18); world.fx.splash((B.x + p.x) / 2, B.y + .5, (B.z + p.z) / 2, v * .5, 8); } }
  for (const e of B.ev) {
    if (e.k === 'cae') { Au.sfx('agua', e.v / 14); world.fx.splash(B.x, B.y, B.z, e.v, 12 + e.v * 1.6); feel(Math.min(.4, e.v * .02)); world.boat(G.me, 0).squash(Math.min(7, e.v * .4)); } else if (e.k === 'muro') { Au.sfx('golpe', e.v / 18); feel(Math.min(.55, e.v * .03)); world.boat(G.me, 0).squash(e.v * .15); world.fx.splash(B.x, B.y + .4, B.z, e.v * .5, 10); }
    else if (e.k === 'turbo') { Au.sfx('turbo'); kick = 2.5 + e.l * 2.5; feel(.12 * e.l); world.boat(G.me, 0).squash(-3); world.fx.ring(B.x, B.y + .2, B.z, FOAM[e.l], 12 + e.l * 6, 5 + e.l * 2); hud.big(['', '¡Turbo!', '¡Turbo doble!', '¡Tina turbo!'][e.l], .8, true); } else if (e.k === 'rebufo') { Au.sfx('chorro'); kick = 5; hud.big('¡Rebufo!', .8, true); world.boat(G.me, 0).squash(-3); } else if (e.k === 'carga') { Au.sfx('carga', e.l); world.boat(G.me, 0).squash(1.6); world.fx.ring(B.x, B.y + .2, B.z, FOAM[e.l], 14, 4.5); } else if (e.k === 'salto') { Au.sfx('salto'); world.boat(G.me, 0).squash(-2.5); } else if (e.k === 'chorro') Au.sfx('chorro'); else if (e.k === 'pirueta' && !G.auto) { hud.news('Salto limpio'); Au.sfx('turbo', .6); } else if (e.k === 'rescate') Au.sfx('guante');
  } B.ev.length = 0;
  tr.boxes.forEach((b, i) => { if (G.box[i] && (B.x - b.x) ** 2 + (B.z - b.z) ** 2 < 5.4 && B.y < b.y + 4) G.pred[i] = t + .5; });
  if ((G.sendAt -= dt) <= 0) { G.sendAt = 1 / 28; const r = v => Math.round(v * 1000) / 1000; ses.send({ t: 's', no: G.no, b: [r(B.x), r(B.y), r(B.z), r(B.yaw), r(B.vx), r(B.vy), r(B.vz), flags(B)] }); }
}
function draw(p, bv, dt, t) { // inclinación según el agua, estela, espuma y salpicaduras
  const l = tr.locate(p.x, p.z, p.s, L2); p.s = l.s; const sx = Math.sin(p.yaw), cz = Math.cos(p.yaw), H = (dx, dz) => tr.water(p.x + dx, p.z + dz, l, t, G.bigs), h = H(0, 0), pl = tr.plateAt(p.x, p.z), on = pl > h && p.y > pl - 1.2, air = p.y > Math.max(h, on ? pl : -99) + .5, sp = Math.hypot(p.vx, p.vz), mine = p.id === G.me, dr = p.fl & 1 ? (p.fl & 256 ? 1 : -1) : 0, boost = p.fl & 2, lv = p.fl >> 6 & 3;
  let y = p.y; if (!mine && !air && !on && !(p.fl & 32)) y = p.y + (h - p.y) * .8;
  const q = tr.p[Math.round(l.s / tr.step) % tr.n], q2 = tr.p[(Math.round(l.s / tr.step) + 3) % tr.n], sl = l.cut < 0 ? (q2.y - q.y) / 3 * (sx * l.tx + cz * l.tz) : 0; let pit = 0, rol = 0;
  if (!air) { pit = -Math.atan2(H(sx * 1.4, cz * 1.4) - H(-sx * 1.4, -cz * 1.4), 2.8) * .8 - sl * .7; rol = Math.atan2(H(cz * .9, -sx * .9) - H(-cz * .9, sx * .9), 1.8) * .8; if (on) pit = -.3; } else pit = -clamp((mine ? G.B?.vy || 0 : 0) * .03, -.3, .3);
  pit -= boost ? .13 : clamp(sp * .0028, 0, .08); rol += clamp((p.wr || 0) * -.085, -.2, .2) - dr * .1;
  if (p.spin > 0) p.spin = Math.max(0, p.spin - dt); const k = p.spin > 0 ? 1 - p.spin / p.spun : 0;
  bv.update({ x: p.x, y, z: p.z, yaw: p.yaw, wr: p.wr, spin: p.spin, spinA: (1 - (1 - k) ** 2) * Math.PI * 4 * (p.spin > 0 ? 1 : 0), driftA: p.da = (p.da || 0) + (dr * -.2 - (p.da || 0)) * (1 - Math.exp(-dt * 8)), pit, rol, shield: p.fl & 4 }, dt, t);
  if (bv.tag) { const d = world.cam.position.distanceTo(bv.root.position), o = clamp(1.6 - d / 55, 0, 1) * clamp((d - 9) / 4, 0, 1), k = Math.min(1.25, .32 + d / 34); bv.tag.scale.set(5 * k, k, 1); bv.tag.material.opacity = o; bv.tag.visible = o > .02; }
  const cd = Math.hypot(p.x - world.cam.position.x, p.z - world.cam.position.z); if (air || cd > 95 || p.fl & 32) return; const F = world.fx, back = 1.5, bx = p.x - sx * back, bz = p.z - cz * back, rx = -cz, rz = sx;
  p.wd += sp * dt; const gap = mine ? .75 : 1.5; let g = 0; while (p.wd > gap && g++ < 4) { p.wd -= gap; if (l.rapid < .12) F.patch(bx + (Math.random() - .5) * .8, l.y, bz + (Math.random() - .5) * .8, (boost ? 2.5 : 1.75) + (dr ? .5 : 0), 1.1 + sp * .022, l.r, l.s); }
  const n = (c, r) => Math.random() < r * dt ? c : 0; if (sp > 9 && cd < 60) for (const d of [-1, 1]) { if (n(1, (mine ? 46 : 14) * sp / 27)) F.drop(p.x + sx * .9 + rx * d * .8, h + .15, p.z + cz * .9 + rz * d * .8, p.vx * .45 + rx * d * (2.5 + Math.random() * 3), 2.2 + Math.random() * 2.6, p.vz * .45 + rz * d * (2.5 + Math.random() * 3), .1 + Math.random() * .18, .45 + Math.random() * .3, Math.random() < .3 ? 0x9deee6 : 0xffffff); }
  if (dr && cd < 60) { const C = [0xffffff, 0xffe07a, 0xff9d3c, 0xf0432e][lv]; for (let i = 0; i < (mine ? 3 : 1); i++) if (n(1, 55)) F.drop(bx - rx * dr * .9, h + .2, bz - rz * dr * .9, p.vx * .3 - rx * dr * (3 + Math.random() * 5), 2 + Math.random() * (3 + lv), p.vz * .3 - rz * dr * (3 + Math.random() * 5), .2 + Math.random() * .2 + lv * .04, .4 + Math.random() * .25, C); }
  if (boost && cd < 70) for (let i = 0; i < (mine ? 3 : 1); i++) if (n(1, 60)) F.drop(bx, h + .3, bz, p.vx * .25 - sx * 8 + (Math.random() - .5) * 5, 2 + Math.random() * 4.5, p.vz * .25 - cz * 8 + (Math.random() - .5) * 5, .22 + Math.random() * .26, .55, [0xffffff, 0x9deee6, 0xffe07a][i]);
}
function podium(p, bv, dt, t) { const i = G.res.findIndex(r => r.id === p.id); bv.root.visible = i >= 0 && i < 3; if (i < 0 || i > 2) return; const w = [0, -6.4, 6.4][i], h = [4.6, 3, 2][i]; bv.update({ x: PODIUM.x + w, y: PODIUM.y + h + .75 + Math.abs(Math.sin(t * 5 + i)) * (i ? .25 : .7), z: PODIUM.z, yaw: Math.sin(t * 1.4 + i) * .35, wr: Math.sin(t * 3 + i) * 1.4, spin: 0, pit: 0, rol: Math.sin(t * 5 + i) * .1, shield: 0 }, dt, t); }

// ---------- cámara ----------
const cp = world.cp, cl = world.cl; let kick = 0, fov = 62, camY = 0, cyaw = 0, bank = 0;
function camera(dt, t, order, left, pod) {
  const cam = world.cam, B = G.B; if (!playing && (G.cut || camT - dt < 0 || !P(G.star))) { G.star = order[(camT - dt < 0 ? shot + 1 : shot) % 3 === 1 ? 1 : 0]?.id; G.cut = true; } // la misma tina durante todo el plano, aunque la adelanten
  const foc = P(playing ? G.me : G.star); let tf = 62, ox = 0, oy = 0; if (!foc) return; const E = k => 1 - Math.exp(-dt * k), sx = Math.sin(foc.yaw), cz = Math.cos(foc.yaw);
  if (pod) { const a = Math.sin(t * .25) * .35; cp.set(PODIUM.x + 5 + Math.sin(a) * 21, 6.2, PODIUM.z + Math.cos(a) * 21); cl.set(PODIUM.x + (innerWidth > 640 ? 5 : 0), 3.4, PODIUM.z); tf = innerWidth > 640 ? 48 : 74; if (innerWidth <= 640) oy = innerHeight * .29; G.cut = true; if (Math.random() < dt * 24) world.fx.confetti(PODIUM.x, 15, PODIUM.z + 3, 11); }
  else if (!playing) { // vitrina del menú: planos que cambian solos
    if ((camT -= dt) < 0) { camT = 7.5; shot = (shot + 1) % 5; G.cut = true; } const u = 1 - camT / 7.5, f = G.cut ? 1 : E(5); G.cut = false;
    if (shot === 4) { cp.set(150 - u * 60, 78 - u * 6, 168); cl.set(30 - u * 20, 2, -25); tf = 58; } else { const [d, h, a, z] = [[7.5, 2.6, .55, 54], [9, 3.4, 2.5, 56], [10.5, 5.2, -.5, 58], [8.2, 1.9, -2.5, 52]][shot], an = foc.yaw + Math.PI + a + u * .35, w = tr.locate(foc.x, foc.z, foc.s, L); const tx = foc.x + Math.sin(an) * d, tz = foc.z + Math.cos(an) * d; if (Math.hypot(tx - cp.x, tz - cp.z) > 14) cp.set(tx, foc.y + h, tz), cl.set(foc.x, foc.y + 1.3, foc.z); cp.x += (tx - cp.x) * f; cp.z += (tz - cp.z) * f; cp.y += (Math.max(foc.y, w.y) + h - cp.y) * f; cl.x += (foc.x + sx * 1.5 - cl.x) * Math.min(1, f * 3); cl.z += (foc.z + cz * 1.5 - cl.z) * Math.min(1, f * 3); cl.y += (foc.y + 1.3 - cl.y) * f; tf = z; } if (innerWidth > 640) ox = -$('menu').offsetWidth / 2; else oy = innerHeight * .24;
  } else if (G.phase === 'grid' && left > 3 || G.phase === 'lobby') { const u = G.phase === 'lobby' ? t * .12 : (6 - left) / 3, k = u * u * (3 - 2 * u), an = G.phase === 'lobby' ? foc.yaw + .6 + Math.sin(t * .2) * .8 : foc.yaw + 2.75 * k + .25 + (1 - k) * .1, d = 9 + (1 - k) * 3; cp.set(foc.x + Math.sin(an) * d, foc.y + 2.6 + (1 - k) * 2.5, foc.z + Math.cos(an) * d); cl.set(foc.x, foc.y + 1.4, foc.z); G.cut = false; cyaw = foc.yaw; camY = foc.y; }
  else if (B) {
    const sp = Math.hypot(B.vx, B.vz), k = clamp(sp / 27, 0, 1.4), va = sp > 5 && B.spin <= 0 ? Math.atan2(B.vx, B.vz) : B.yaw, back = In.K.look && !G.fin, w = Math.atan2(Math.sin(va - B.yaw), Math.cos(va - B.yaw)); let ty = B.yaw + (Math.abs(w) < 1.2 ? w * .55 : 0); if (B.spin > 0) ty = cyaw;
    cyaw += Math.atan2(Math.sin(ty - cyaw), Math.cos(ty - cyaw)) * (G.cut ? 1 : E(6.5)); camY += (B.y - camY) * (G.cut ? 1 : E(B.y < camY ? 5.5 : 7)); G.cut = false; const a = cyaw + (back ? Math.PI : 0) + (G.fin ? t * .35 : 0), d = 7.6 + k * .9 + (B.boost > 0 ? .9 : 0), S = Math.sin(a), C = Math.cos(a), hh = innerWidth < innerHeight ? 1.5 : 0;
    cp.set(B.x - S * (d + hh), camY + 4.1 + hh, B.z - C * (d + hh)); cl.set(B.x + S * 7, camY + 1.35, B.z + C * 7); tf = 62 + clamp(sp - 14, 0, 26) * .75 + (B.boost > 0 && !cfg.calm ? 6 : 0) + (cfg.calm ? 0 : kick) + (innerWidth < innerHeight ? 14 : 0); bank += ((cfg.calm ? 0 : B.wr * .022) - bank) * E(5);
    const wt = tr.water(cp.x, cp.z, tr.locate(cp.x, cp.z, B.s, L), t, G.bigs); if (L.m > 0 && cp.y < wt + 1.3) cp.y = wt + 1.3;
  }
  kick = Math.max(0, kick - dt * 9); fov += (tf - fov) * E(6); world.shake = Math.max(0, world.shake - dt * 2.2); const s = world.shake ** 2 * .9; cam.position.set(cp.x + (Math.random() - .5) * s, cp.y + (Math.random() - .5) * s, cp.z + (Math.random() - .5) * s); cam.lookAt(cl); if (playing && !pod) cam.rotateZ(bank); cam.fov = fov;
  if (ox || oy) cam.setViewOffset(innerWidth, innerHeight, ox, oy, innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix();
}

// ---------- marcador y sonido ----------
function board(order, t, left) {
  const me = P(G.me), B = G.B; if (!me || !B) return; hud.place(order.indexOf(me) + 1); hud.table(order, G.me); hud.mini(order, G.me, ses.trial && world.gh?.root.visible ? world.gh.root.position : null); if (ses.trial) versus(me, t); const tt = G.phase === 'race' && !me.fin ? t - G.t0 : me.fin || 0; hud.set('vuelta', `Vuelta ${clamp(Math.floor(me.prog / tr.len) + 1, 1, G.laps)} de ${G.laps}`); hud.set('crono', time(Math.max(0, tt)) + (G.phase === 'race' && G.left > 0 && G.left < 31 && !me.fin ? '  quedan ' + Math.ceil(left) + ' s' : ''));
  const roll = G.item && t < G.itemAt; if (roll) { const k = ITEMS[Math.floor(t * 13) % 5]; hud.ik = null; hud.item(k, icons.items[k], true); Au.sfx('tic', .5); } else { hud.item(G.item, G.item && icons.items[G.item]); if (G.item && !G.told) { G.told = true; Au.sfx('listo'); } }
  hud.charge(0, B.drift ? B.ch : 0, CHARGE, B.boost); $('contra').hidden = !(B.wrong > 1 && !G.auto); if (G.phase === 'race' && t - G.t0 > 14) $('teclas').style.opacity = 0; else if (G.phase !== 'end') $('teclas').style.opacity = 1; if (G.phase === 'end') { $('f-sig').textContent = `Próxima carrera en ${Math.ceil(left)} s`; }
}
function sound(dt, order) { if ((sndT -= dt) > 0) return; sndT = .05; const B = G.B; if (!playing || !B) return Au.engine(0, false, false, false); let d = 99, o = null; for (const p of order) if (p.id !== G.me) { const e = Math.hypot(p.x - B.x, p.z - B.z); if (e < d) { d = e; o = p; } } const c = world.cam; const px = o ? clamp(((o.x - B.x) * -Math.cos(cyaw) + (o.z - B.z) * Math.sin(cyaw)) / 12, -1, 1) : 0; void c; Au.engine(Math.hypot(B.vx, B.vz), B.boost > 0, B.air > .3, G.phase !== 'end', o ? Math.hypot(o.vx, o.vz) : 0, d, px); }
function finale() {
  if (ses.trial) return trialSheet();
  const i = G.res.findIndex(r => r.id === G.me), pos = i + 1, win = pos === 1; Au.music(0);
  setTimeout(() => { if (G.phase !== 'end' || !playing) return; $('f-kao').textContent = win ? '☆ヽ(°▽°)ノ☆' : pos <= 3 ? '(๑•̀ㅂ•́)و' : pos <= 6 ? '┐(´-｀)┌' : '(╥﹏╥)'; $('f-tit').textContent = win ? '¡Corona de espuma!' : pos <= 3 ? 'Al podio' : pos <= 6 ? 'Casi, casi' : 'Hasta el fondo'; $('f-sub').textContent = win ? 'Nadie te vio ni la espuma.' : pos <= 3 ? 'Limpieza impecable.' : pos <= 6 ? 'Te faltó un poco de jabón.' : 'Al menos saliste limpio.';
    $('f-lista').replaceChildren(...G.res.map((r, k) => { const li = el('li', null, r.id === G.me ? 'yo' : ''), p = P(r.id), d = el('i'); d.style.setProperty('--k', LOOK[p?.c ?? 0].ui); li.append(el('b', k + 1), d, el('span', p?.name ?? '?'), el('span', r.time ? time(r.time) : 'sin llegar')); return li; })); $('final').hidden = false; }, 2700);
}

// ---------- contrarreloj ----------
let rival = null; const sign = v => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(1), clock = s => { const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(2); };
function ghost() { rival = readGhost(store.get('fantasma', null)) || houseGhost(); return rival; }
function phantom(t, dt) { // el fantasma flota sobre el agua de ahora, no la de entonces
  if (!rival || !playing) return world.ghost(null); const b = world.ghost(rival.c), run = G.phase === 'race', o = rival.at(run ? t - G.t0 : 0, G.gh ||= {}), l = tr.locate(o.x, o.z, G.gs ?? null, L2); G.gs = l.s; const me = G.B, d = me ? Math.hypot(me.x - o.x, me.z - o.z) : 9, w = tr.water(o.x, o.z, l, t, NOBIG);
  b.root.visible = (run && !o.done || G.phase === 'grid') && d > 2.2; b.update({ x: o.x, y: w + Math.max(-.3, o.h), z: o.z, yaw: o.yaw, wr: 0, spin: 0, pit: -.05, rol: Math.sin(t * 2) * .05, shield: 0 }, dt, t); if (b.root.visible && run && Math.random() < dt * 30) world.fx.drop(o.x, w + .3, o.z, 0, 2.4, 0, .2, .5, 0xd6f7ff, 6);
}
function versus(me, t) { const e = $('delta'); if (G.phase !== 'race' || me.fin || !rival || t - G.t0 < 3) { if (!me.fin) hud.set('delta', rival ? (rival.house ? 'Fantasma de la casa ' : 'Tu mejor ') + clock(rival.time) : ''); e.className = ''; return; } const v = t - G.t0 - rival.when(me.prog); hud.set('delta', sign(v) + ' s'); e.className = v < 0 ? 'bien' : 'mal'; }
function split(n) { const c = now() - G.t0, prev = G.rec?.laps.at(-1) || 0, o = rival?.laps[n - 1]; G.rec?.laps.push(Math.round(c * 100) / 100); hud.news(`Vuelta ${n}: ${clock(c - prev)}` + (o ? ` (${sign(c - o)} s)` : '')); }
function trialEnd(time) {
  const old = rival, best = !old || old.house ? null : old.time, rec = !best || time < best; G.fin = 1; G.auto = true; G.brain = newBrain(Math.random, .6); G.done = { time, best, rec, beat: !old || time < old.time, house: old?.house ? old.time : 0, laps: [...(G.rec?.laps || []), time] };
  if (rec && G.rec) { const g = G.rec.take(time, cfg.c); if (readGhost(g)) store.set('fantasma', g); } G.rec = null; hud.big(G.done.beat ? (best ? '¡Récord!' : '¡Le ganaste!') : '¡Meta!', 2.4); Au.sfx(G.done.beat ? 'gana' : 'vuelta'); Au.music(0); if (G.done.beat) G.conf = 1.8;
}
function trialSheet() {
  const d = G.done; if (!d) return; setTimeout(() => { if (G.phase !== 'end' || !playing || !ses.trial) return; $('f-kao').textContent = d.beat ? '☆ヽ(°▽°)ノ☆' : '(ง •̀_•́)ง'; $('f-tit').textContent = d.beat ? (d.best ? 'Nuevo récord' : 'Fantasma vencido') : 'Otra y lo alcanzas'; const ref = d.best || d.house; $('f-sub').textContent = d.beat ? `${(ref - d.time).toFixed(2)} s más rápido. Este es ahora tu fantasma.` : d.rec ? `A ${(d.time - ref).toFixed(2)} s del fantasma de la casa. Tu carrera queda guardada como rival.` : `A ${(d.time - ref).toFixed(2)} s de tu mejor carrera.`;
    let a = 0; const row = (n, v, c) => { const li = el('li', null, c); li.append(el('b'), el('i'), el('span', n), el('span', clock(v))); return li; }; $('f-lista').replaceChildren(...d.laps.map((x, i) => { const r = row('Vuelta ' + (i + 1), x - a); a = x; return r; }), row('Total', d.time, 'yo'), row(d.best ? 'Mejor anterior' : 'Fantasma de la casa', ref)); $('final').hidden = false; ghost(); }, 1500);
}

// ---------- sesiones ----------
function attach(s, leg) { ses?.close(); world.ghost(null); for (const id of [...world.boats.keys()]) world.dropBoat(id); G = fresh(); G.kept = !!leg; ses = s; s.onmsg = onmsg; s.onclose = () => relay(s); s.start(); if (s.kept?.ps.find(p => p.id === s.kept.me)?.item) { G.item = s.kept.ps.find(p => p.id === s.kept.me).item; G.told = true; } document.body.classList.toggle('reloj', !!s.trial); keys($('teclas'), In.isTouch ? 'tactil' : cfg.modo, 5, !s.trial); if (!s.online || s.host) { G.phase = s.match.phase; phase(s.match.full ? { ...s.match.full() } : {}); } }
function attract() { playing = false; const s = localSession(null); for (let i = 0; i < 60 * 15.6; i++) s.match.tick(1 / 60); attach(s); $('hud').hidden = $('final').hidden = $('sala').hidden = true; $('menu').classList.remove('fuera'); Au.music(0); hash(null); }
const hash = c => history.replaceState(null, '', location.pathname + location.search + (c ? '#' + c : '')), myName = () => cfg.name || CHAR_NAMES[cfg.c].split(' ').pop();
let busy = false;
async function go(how, txt) {
  if (busy) return; busy = true; Au.start(); Au.sfx('boton'); say(txt); for (const b of document.querySelectorAll('#panel .b')) b.disabled = true; let s = null, err = '';
  try { s = await how(); } catch (e) { err = e.message; } if (!s && err !== 'nadie' && err !== 'llena' && err !== 'timeout') err = 'sin-red';
  if (!s && how.strict && err !== 'sin-red') { say(''); $('c-err').textContent = err === 'llena' ? 'Esa sala está llena.' : 'Nadie contesta en esa sala.'; done(); return; }
  $('cargando').textContent = 'Llenando la tina'; await curtain(true); const off = !s; s ||= localSession(myName(), { c: cfg.c }); playing = true; enterUI(); attach(s); await wait(350); curtain(false); say(''); done(); if (off) { hud.news('Sin conexión con otros jugadores: corres con bots'); }
}
function done() { busy = false; for (const b of document.querySelectorAll('#panel .b')) b.disabled = false; }
const say = t => { $('estado').textContent = t; };
function enterUI() { $('menu').classList.add('fuera'); $('hud').hidden = false; view('inicio'); document.activeElement?.blur(); }
async function relay(s) { // se fue el anfitrión: la carrera se congela, alguien reclama la sala y sigue desde ahí
  if (s !== ses) return; const code = s.code, wasLobby = G.phase === 'lobby', who = P(G.me)?.name || myName(), leg = keepRace(G, now(), p => (p.id === G.me && G.B ? [G.B.x, G.B.y, G.B.z, G.B.yaw, G.B.vx, G.B.vy, G.B.vz] : [p.x, p.y, p.z, p.yaw, p.vx, 0, p.vz])); G.frozen = true; hud.big('Se fue el anfitrión', 1.6, true); await wait(200 + Math.random() * 900); if (s !== ses) return; let n = null; try { n = code ? await openCode(code, who, cfg.c, wasLobby, leg) : await quickMatch(who, cfg.c, leg); } catch { /* sin red */ } if (s !== ses) { n?.close(); return; } if (!n) hud.news('Sin conexión: sigues con bots'); attach(n || localSession(who, { c: cfg.c, leg }), leg); }
function lobby() { const on = !!(playing && ses?.code && G.phase === 'lobby'); document.body.classList.toggle('espera', on); $('sala').hidden = !on; if (!on) return; $('s-cod').textContent = ses.code; const n = [...G.ps.values()].filter(p => !p.bot).map(p => p.name); $('s-txt').textContent = ses.fresh && n.length < 2 ? 'No había nadie con ese código, así que abriste la sala tú. Comparte el enlace o empieza con bots.' : n.join(', ') + (n.length > 1 ? ` · ${n.length} personas. ` : '. ') + (ses.host ? 'Los bots llenan las tinas libres.' : 'Esperando a que el anfitrión empiece.'); $('s-ir').hidden = !ses.host; }
async function copy(b) { const u = location.origin + location.pathname + '#' + ses.code, o = b.textContent; try { await navigator.clipboard.writeText(u); b.textContent = 'Enlace copiado'; } catch { prompt('Copia este enlace', u); } setTimeout(() => (b.textContent = o), 1600); }
async function quit() { pause(false); await curtain(true); attract(); await wait(200); curtain(false); }
function pause(on) { if (!playing && on) return; paused = on; $('pausa').hidden = !on; const solo = ses && !ses.online; if (ses && solo) ses.paused = on; Au.suspend(on && solo); if (on) { $('pa-txt').textContent = solo ? 'La carrera te espera.' : 'La carrera sigue en línea. Un piloto automático lleva tu tina.'; $('pa-copiar').hidden = !ses.code; $('pa-otra').hidden = !ses.trial; keys($('pa-teclas'), In.isTouch ? 'tactil' : cfg.modo, 99, !ses.trial); $('seguir').focus(); } else if (G.off !== null && solo && G.pausedAt) G.off -= performance.now() / 1000 - G.pausedAt; G.pausedAt = on ? performance.now() / 1000 : 0; }

// ---------- interfaz ----------
const view = v => { for (const e of document.querySelectorAll('#panel > [data-v]')) e.hidden = e.dataset.v !== v; };
function pick(c, tell = true) { cfg.c = c; store.set('c', c); [...$('quien').children].forEach((b, i) => { b.setAttribute('aria-checked', i === c); b.tabIndex = i === c ? 0 : -1; }); $('bio').children[0].textContent = CHAR_NAMES[c] + '.'; $('bio').children[1].textContent = BIO[c]; if (tell) { Au.start(); Au.horn(c, .7); } }
for (let i = 0; i < CHARS; i++) { const b = el('button'), m = el('img'); b.type = 'button'; m.src = icons.chars[i]; m.alt = ''; b.append(m); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', CHAR_NAMES[i]); b.onclick = () => pick(i); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4 }[e.key]; if (d) { e.preventDefault(); const n = (i + d + 8) % 8; pick(n); $('quien').children[n].focus(); } }; $('quien').append(b); } pick(cfg.c, false);
$('nombre').value = cfg.name; $('nombre').placeholder = 'Capitana Pato'; $('nombre').oninput = e => { cfg.name = e.target.value.trim().slice(0, 14); store.set('nombre', cfg.name); };
$('jugar').onclick = () => go(() => quickMatch(myName(), cfg.c), 'Buscando una carrera…'); $('reloj').onclick = () => go(async () => { ghost(); return localSession(myName(), { c: cfg.c, solo: true }); }, 'Llamando al fantasma…'); $('f-otra').onclick = $('pa-otra').onclick = () => { pause(false); Au.sfx('boton'); $('final').hidden = true; ses.match?.again(); };
$('solo').onclick = () => go(async () => localSession(myName(), { c: cfg.c }), 'Inflando a los bots…');
$('crear').onclick = () => { const code = newCode(); go(async () => { const s = await openCode(code, myName(), cfg.c); hash(code); return s; }, 'Abriendo la llave…'); };
function byCode(code) { const f = async () => { const s = await openCode(code, myName(), cfg.c); s.fresh = s.host; hash(code); return s; }; f.strict = true; go(f, 'Buscando la sala…'); }
document.querySelector('form[data-v=codigo]').onsubmit = e => { e.preventDefault(); const c = $('codigo').value.toUpperCase().trim(); $('c-err').textContent = ''; if (!validCode(c)) { $('c-err').textContent = 'El código tiene 5 letras o números, sin O, I, 0 ni 1.'; return; } byCode(c); };
$('v-codigo').onclick = () => { view('codigo'); $('codigo').focus(); }; $('v-ayuda').onclick = () => { $('ay-sal').textContent = In.autoGas() ? 'Aprieta el derrape mientras se ve el 1 y sales con turbo.' : 'Empieza a acelerar mientras se ve el 1 y sales con turbo.'; keys($('ay-teclas'), In.isTouch ? 'tactil' : cfg.modo); view('ayuda'); }; $('v-ajustes').onclick = () => view('ajustes'); for (const b of document.querySelectorAll('.volver')) b.onclick = () => { if (paused) { $('menu').classList.add('fuera'); $('pausa').hidden = false; } view('inicio'); };
$('ay-obj').append(...ITEMS.map(k => { const li = el('li'), im = el('img'), s = el('span'); im.src = icons.items[k]; im.alt = ''; s.append(el('b', ITEM[k][0] + '. '), ITEM[k][1]); li.append(im, s); return li; }));
$('a-fx').value = cfg.fx; $('a-mus').value = cfg.mus; $('a-modo').value = cfg.modo; $('a-cal').value = cfg.cal; $('a-mov').checked = cfg.calm;
$('a-fx').oninput = e => { Au.vol.fx = cfg.fx = +e.target.value; store.set('fx', cfg.fx); Au.apply(); Au.start(); Au.sfx('listo'); }; $('a-mus').oninput = e => { Au.vol.mus = cfg.mus = +e.target.value; store.set('mus', cfg.mus); Au.apply(); Au.start(); };
$('a-modo').onchange = e => { In.cfg.mode = cfg.modo = e.target.value; store.set('modo', cfg.modo); keys($('teclas'), cfg.modo, 5); }; $('a-cal').onchange = e => { cfg.cal = e.target.value; store.set('cal', cfg.cal); world.setQuality(cfg.cal); }; $('a-mov').onchange = e => { cfg.calm = e.target.checked; store.set('calm', cfg.calm); };
$('s-copiar').onclick = e => copy(e.currentTarget); $('pa-copiar').onclick = e => copy(e.currentTarget); $('s-ir').onclick = () => { Au.sfx('boton'); ses.match?.begin(); }; $('seguir').onclick = $('b-pausa').onclick = () => { $('menu').classList.add('fuera'); view('inicio'); pause(!paused); }; $('salir').onclick = $('f-salir').onclick = quit; $('pa-ajustes').onclick = () => { $('pausa').hidden = true; $('menu').classList.remove('fuera'); view('ajustes'); };
let muted = false; In.init($('c'), a => {
  if (a === 'pause') { if (playing) $('b-pausa').click(); else view('inicio'); return; } if (a === 'mute') { muted = !muted; Au.vol.fx = muted ? 0 : cfg.fx; Au.vol.mus = muted ? 0 : cfg.mus; Au.apply(); if (playing) hud.news(muted ? 'Sin sonido' : 'Con sonido'); return; } if (!G.B) return;
  if ((a === 'item' || a === 'back') && G.item && now() >= G.itemAt - .1) ses.send({ t: 'use', back: a === 'back' ? 1 : 0 }); if (a === 'horn') ses.send({ t: 'horn' }); if (a === 'rescue' && G.phase === 'race') rescue(G.B);
}, () => playing && !paused);
$('objeto').onclick = () => { if (G.item && now() >= G.itemAt - .1) ses.send({ t: 'use' }); };
addEventListener('pointerdown', () => Au.start(), { once: true }); addEventListener('keydown', () => Au.start(), { once: true });
addEventListener('visibilitychange', () => { if (document.hidden && playing && !ses?.online && !paused) pause(true); });
if (location.hostname === 'localhost') window.tt = { get G() { return G; }, get ses() { return ses; }, world, tr, Au, cfg, rescue, frame, set shot(v) { shot = v; camT = 7.5; G.cut = true; } };

const invited = location.hash.slice(1).toUpperCase(); attract(); requestAnimationFrame(frame); if (validCode(invited)) { $('codigo').value = invited; view('codigo'); say('Te invitaron a la sala ' + invited); hash(invited); }
setTimeout(() => curtain(false), 120);
