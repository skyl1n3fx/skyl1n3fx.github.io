// Une la sesión (local o en red), el tablero dibujado, la entrada y la interfaz.
import * as T from 'three';
import { World } from './world.js';
import { Ants, Writing } from './ants.js';
import { Nests } from './nests.js';
import { Fx, CRUMB, DUST } from './fx.js';
import { loot } from './food.js';
import { Mirror } from './mirror.js';
import { Input, line } from './input.js';
import { Hud, $, el, chip, radios, thumb, POWERS, COST } from './hud.js';
import { TEAM, TEAM_NAMES, COLORS } from './kit.js';
import { MAPS, FORT } from './maps.js';
import { NONE, SIZE, FOOD0, FOODS, EMOTES, LEVELS, SHOE_R, SUGAR_R, SPIDER_R, SPEED, cleanName, guard } from './sim.js';
import * as net from './net.js';
import * as snd from './audio.js';

const blind = location.hostname === 'localhost' && new URLSearchParams(location.search).has('ciego'); // pruebas sin tarjeta gráfica
const now = () => performance.now() / 1000, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), calm = matchMedia('(prefers-reduced-motion: reduce)');
// ---------- Ajustes ----------
const cfg = { name: '', c: Math.floor(Math.random() * SIZE), fx: 0.8, mus: 0.45, cal: 'auto', shake: true, played: 0, wins: 0, streak: 0, map: 0, rivals: 3, level: 0, mute: false };
try { const s = JSON.parse(localStorage.getItem('reino-de-migas') || '{}'); for (const k in cfg) if (typeof s[k] === typeof cfg[k]) cfg[k] = s[k]; } catch { /* sin almacenamiento */ }
cfg.c = clamp(cfg.c | 0, 0, SIZE - 1); cfg.map = clamp(cfg.map | 0, 0, MAPS.length - 1); cfg.rivals = clamp(cfg.rivals | 0, 1, 5); cfg.level = clamp(cfg.level | 0, 0, 2); if (!['auto', 'alta', 'baja'].includes(cfg.cal)) cfg.cal = 'auto';
const save = () => { try { localStorage.setItem('reino-de-migas', JSON.stringify(cfg)); } catch { /* idem */ } };
const volume = () => { snd.vol.fx = cfg.mute ? 0 : cfg.fx; snd.vol.mus = cfg.mute ? 0 : cfg.mus; snd.apply(); };

// ---------- Escena ----------
let world; try { world = new World($('c')); } catch (e) { console.error(e); $('aviso').textContent = 'Tu navegador no pudo abrir WebGL. Prueba activando la aceleración por hardware.'; $('aviso').classList.add('on'); throw e; }
const scene = world.scene, ants = new Ants(scene), nests = new Nests(scene), fx = new Fx(scene), title = new Writing(scene), foods = new Map();
let pr = 1, top = 1.75, sharp = true;
function quality() { const low = cfg.cal === 'baja'; top = Math.min(devicePixelRatio || 1, low ? 1 : 1.75); pr = cfg.cal === 'auto' ? Math.min(top, 1.5) : top; sharp = !low; world.setHigh(sharp); size(); }
function size() { world.size(innerWidth, innerHeight, pr); if (mode === 'menu') menuCam(true); else if (mode === 'juego' && mir.phase !== 'end') { overview ? whole() : world.bound(); } else if (mir.phase === 'end') endCam(); }

// ---------- Sesión ----------
let ses = null, mir = new Mirror(), mode = 'carga', busy = 0, paused = false, frac = 0.5, overview = true, introAt = 0, endAt = 0, step = 9, menuMap = 0, own = false;
const who = () => ({ name: cleanName(cfg.name), c: cfg.c }), mine = () => mir.c < SIZE ? mir.c : cfg.c, playing = () => mode === 'juego' && mir.phase === 'play' && !!mir.me && !mir.me.out;
function begin(s, m) {
  ses?.close(); ses = s; mode = m; paused = false; mir = new Mirror(event); input.clear(); hud.clear(); wipe(); $('final').hidden = true; document.body.dataset.mode = m; own = false;
  s.onmsg = x => { try { mir.recv(x, now()); } catch (e) { console.warn('mensaje ignorado', e.message); } }; s.onclose = lost; s.start(); snd.music(m === 'juego' ? 1 : 0); snd.hush(false);
  if (m === 'juego') { hud.veil(null); if (mir.phase === 'lobby') lobby(); }
}
function wipe() { fx.clear(); for (const f of foods.values()) scene.remove(f.g); foods.clear(); }
const menu = () => { busy++; if (location.hash) history.replaceState(null, '', location.pathname + location.search); hud.veil(null); begin(net.localSession(null, { rules: { map: menuMap, level: 1, rivals: 5 }, warm: 62 }), 'menu'); menuCam(true); $('palmares').textContent = cfg.wins ? `Victorias: ${cfg.wins}` : ''; };
const solo = seed => begin(net.localSession(who(), { seed, rules: { map: cfg.map, level: cfg.level, rivals: cfg.rivals } }), 'juego');
async function connect(job, tit, txt, fail) {
  const id = ++busy; snd.start(); $('e-tit').textContent = tit; $('e-txt').textContent = txt; hud.veil('d-espera');
  try { const s = await job(); if (id !== busy) { s.close(); return null; } begin(s, 'juego'); return s; } catch (e) { if (id === busy) fail(e.message); return null; }
}
const noNet = why => { solo(); hud.toast(why === 'llena' ? 'Todas las mesas están llenas: juegas con bots. (^_^;)' : 'No hay conexión con otras personas: juegas con bots. (^_^;)', 5); };
async function lost() { // se fue quien hacía de anfitrión: otra persona toma la sala con el tablero como estaba
  const old = ses, seed = ['play', 'lobby', 'end', 'ready'].includes(mir.phase) && mir.nests.length ? mir.save() : null, c = mir.c, id = ++busy; ses = null; hud.toast('Se fue el anfitrión. Buscando relevo…', 9);
  try { const s = await net.rejoin(old, { ...who(), c }, seed); if (id !== busy) return s.close(); begin(s, 'juego'); hud.toast(s.host ? 'Ahora la sala vive en tu navegador. Seguimos.' : 'Seguimos jugando.'); }
  catch { if (id !== busy) return; if (seed?.phase === 'lobby') { menu(); hud.toast('La sala se cerró.'); return; } begin(net.localSession({ ...who(), c }, { seed }), 'juego'); hud.toast('Se cortó la conexión: sigues con bots. (^_^;)', 5); }
}

// ---------- Cámara por momentos ----------
const tall = () => innerWidth < innerHeight * 0.9, FONT = '400 {}px "Spicy Rice"';
function menuCam(snap) {
  const t = tall(), low = innerHeight < 640, D = world.fit(27.5); world.tilt = 1.12; if (t) { const k = 40 / (0.536 * innerWidth / innerHeight); Object.assign(world.to, { d: k, x: 0, z: -4 }); } else Object.assign(world.to, { d: Math.max(D * 0.92, 72 / (0.536 * innerWidth / innerHeight)), x: -0.215 * 0.536 * Math.max(D * 0.92, 72 / (0.536 * innerWidth / innerHeight)) * innerWidth / innerHeight, z: 1 }); if (snap) Object.assign(world.at, world.to); world.soft = t ? 0.45 : 1; world.update(0, 0);
  const cx = t ? innerWidth / 2 : innerWidth * 0.255, cy = innerHeight * (t ? 0.17 : low ? 0.23 : 0.245), half = t ? innerWidth * 0.46 : Math.min(innerWidth * 0.215, innerHeight * (low ? 0.36 : 0.44)), p = world.pick(cx, cy), a = world.pick(cx - half, cy), b = world.pick(cx + half, cy), M = document.documentElement.style;
  title.set(['Reino', 'de Migas'], { x: p.x, z: p.z, w: b.x - a.x, font: FONT, count: 760, now: now(), y: 0.05 }); const bottom = world.project(p.x, 0, p.z + title.w * title.ratio / 2)[1]; M.setProperty('--my', Math.min(bottom + 6, innerHeight - (low ? 190 : 395)) + 'px'); M.setProperty('--mx', cx - half + 14 + 'px');
}
function whole(snap) { overview = true; world.tilt = null; const low = innerHeight < 480; Object.assign(world.to, tall() ? world.fitTo(104, innerHeight - 262) : world.fitTo(low ? 62 : 80, innerHeight - (low ? 60 : 82))); /* deja libre el sitio del aviso */ if (snap) Object.assign(world.at, world.to); }
const home = () => mir.nests.find(n => n.o === mir.c && n.base) || mir.nests.find(n => n.o === mir.c);
function intro() { const h = home(); endAt = 0; title.hide(); world.soft = 0.6; world.off.x = world.off.y = 0; introAt = now(); own = true; if (!h) return whole(true); world.tilt = null; Object.assign(world.at, { x: h.x, z: h.z + 1, d: 24 }); Object.assign(world.to, { x: h.x, z: h.z + 0.5, d: 21 }); world.ease = 1.6; overview = false; }
function endCam() {
  const won = mir.res?.[0]?.c === mir.c, t = tall(), w = t ? 26 : 34; world.tilt = 1.14; world.soft = 1; const vis = t ? 34 : 74; Object.assign(world.to, { d: vis / (0.536 * innerWidth / innerHeight), x: t ? -62 : -46, z: t ? 0 : -2 }); Object.assign(world.at, { ...world.to, d: world.to.d * 0.82 }); world.ease = 1.4; world.update(0, 0);
  const d1 = world.at.d; world.at.d = world.to.d; world.update(0, 0); const p = world.pick(innerWidth * (t ? 0.5 : 0.29), innerHeight * (t ? 0.17 : 0.45)); world.at.d = d1; const c = mir.res?.[0]?.c ?? 0; title.set([won ? '\\(^o^)/' : mir.c >= SIZE || !mir.res?.some(p => p.c === mir.c) ? '(^_~)' : mir.res?.[1]?.c === mir.c ? '(>_<)' : '(T_T)'], { x: p.x, z: p.z, w: won ? w * 1.05 : w * 0.86, team: won ? mir.c : mir.c < SIZE ? mir.c : c, jam: won ? '#f0a21c' : '#5a78b8', font: FONT, count: 800, now: now(), seed: 8 });
}

// ---------- Sucesos ----------
const ear = (x, z) => { const [px] = world.project(x, 0, z), d = Math.hypot(x - world.at.x, z - world.at.z); return [clamp(1.15 - d / (world.at.d * 0.75), 0.12, 1), (px / innerWidth - 0.5) * 1.3]; };
const sfx = (k, x, z, v = 1, d = 0) => { if (mode !== 'juego') return; if (x === undefined) return snd.sfx(k, v, 0, d); const [a, p] = ear(x, z); snd.sfx(k, a * v, p, d); };
const bump = v => { if (cfg.shake && !calm.matches && mode === 'juego') world.shake = Math.max(world.shake, v); };
function event(t, m) {
  if (t === 'hi' || t === 'phase') {
    world.load(mir.map); nests.load(mir.nests); wipe(); input.clear(); document.body.dataset.fase = mir.phase; if (mode !== 'juego') return; hud.colour(mine()); hud.key = ''; $('final').hidden = true; hud.powers(mir.me?.pw || 0, null);
    if (mir.phase === 'lobby') { title.hide(); whole(true); if (hud.open !== 'd-ajustes') lobby(); return; } if (hud.open === 'd-sala') hud.veil(null); snd.music(1);
    if (mir.phase === 'end') { endCam(); hud.result(mir, cfg); return; } intro(); if (mir.phase === 'play') { whole(); world.ease = 2.2; } step = cfg.played < 1 ? 0 : cfg.played < 2 ? 1 : 9; hud.shout(MAPS[mir.map].name, true); if (!mir.me) hud.toast('Llegaste con la partida empezada: mira esta y juegas la siguiente.', 6); return;
  }
  if (t === 'roster') { if (mode === 'juego' && mir.phase === 'lobby') lobby(); return; }
  const n = mir.nests[m.i], me = mir.c;
  if (t === 'go!') { document.body.dataset.fase = 'play'; if (mode !== 'juego') return; hud.shout('¡A comer!'); sfx('ya'); whole(); world.ease = 2.4; }
  else if (t === 'cap') { nests.kick(m.i, 9); fx.burst(n.x, n.z, TEAM[m.o], 26, 6, 0.14); fx.wave(n.x, n.z, 4.6, TEAM[m.o]); if (m.o === me) { sfx('captura', n.x, n.z); hud.pop(n.x, n.z, m.was === NONE ? '¡Tuya!' : '¡Tomada!', me); if (step === 0) step = 1; } else if (m.was === me && mode === 'juego') { sfx('perdida'); hud.news(`${mir.cols[m.o]?.name || 'Un rival'} te quitó una casa`); bump(0.3); } else sfx('cae', n.x, n.z, 0.6); }
  else if (t === 'ty') { nests.kick(m.i, 7); fx.burst(n.x, n.z, CRUMB, 30, 5, 0.13); sfx('tipo', n.x, n.z, n.o === me ? 1 : 0.4); }
  else if (t === 'nw') { if (m.o !== me) nests.kick(m.a, 2.5); }
  else if (t === 'eat') { const h = mir.nests[m.b]; fx.burst(m.at[0], m.at[1], CRUMB, 34, 6, 0.16); nests.kick(m.b, 9); sfx('morder', h.x, h.z, m.o === me ? 1 : 0.45); if (m.o === me) { hud.pop(h.x, h.z, '+' + m.q, me, 'suma', 1.8); if (step === 1) step = 2; } }
  else if (t === 'fd') sfx('comida', m.x, m.z, 0.5);
  else if (t === 'ac') { fx.acid({ x: n.x, y: 2.7, z: n.z }, m); nests.kick(m.i, 2); sfx('acido', n.x, n.z, 0.55); }
  else if (t === 'pw') { hud.powers(mir.me?.pw || 0, input.armed); const foe = m.o !== me; if (mode === 'juego') { sfx(['azucar', 'baja', 'sombra'][m.k], m.x, m.z); if (foe) hud.news(`${mir.cols[m.o]?.name || 'Un rival'}: ${['lluvia de azúcar', 'suelta una araña', 'pisotón en camino'][m.k]}`); else if (step === 2) step = 9; } }
  else if (t === 'bum') { fx.stomp(m.i, m.x, m.z); const [a] = ear(m.x, m.z); sfx('pisoton', m.x, m.z, 1.2); bump(0.5 + a * 0.6); if (mode === 'juego') hud.pop(m.x, m.z, m.q ? '−' + m.q : 'Nada', m.o, 'suma', 1.9); mir.nests.forEach((q, i) => { if (Math.hypot(q.x - m.x, q.z - m.z) < SHOE_R) nests.kick(i, -14); else if (Math.hypot(q.x - m.x, q.z - m.z) < 14) nests.kick(i, 5); }); }
  else if (t === 'em') { const h = mir.nests.find(q => q.o === m.c && q.base) || mir.nests.find(q => q.o === m.c); if (h && mode === 'juego') { hud.pop(h.x, h.z - 1.5, EMOTES[m.i], m.c, 'cara', 2.6); sfx('emote', h.x, h.z); } }
  else if (t === 'out') { hud.key = ''; if (mode !== 'juego') return; if (m.c === me) { hud.shout('Sin una miga', true); sfx('pierde'); hud.news('(T_T) Puedes seguir mirando'); } else hud.news(`${mir.cols[m.c]?.name || 'Una colonia'} se quedó sin casas`); }
  else if (t === 'again') { if (m.of > 1) $('f-otra').textContent = `Otra partida (${m.n} de ${m.of})`; }
  else if (t === 'end') { document.body.dataset.fase = 'end'; hud.clear(); fx.clear(); input.clear(); snd.music(0); if (mode !== 'juego') return; paused = false; hud.veil(null); const won = m.res[0].c === me; cfg.played++; cfg.wins += won ? 1 : 0; cfg.streak = won ? cfg.streak + 1 : 0; save(); hud.shout({ sola: 'Se acabó', dominio: '¡Mesa conquistada!', fuera: 'Se acabó', tiempo: '¡Tiempo!' }[m.why], m.why === 'dominio'); sfx(won ? 'gana' : 'pierde'); endAt = now(); const s = ses, no = mir.no; setTimeout(() => { if (ses === s && mir.phase === 'end' && mir.no === no) { endCam(); hud.result(mir, cfg); } }, 1700); }
}

// ---------- Órdenes propias ----------
const hud = new Hud({ frac: f => setFrac(f), emote: i => ses?.send({ t: 'em', i }), morph: (i, k) => ses?.send({ t: 'ty', i, k }) });
function setFrac(f) { frac = f; hud.frac(f); snd.sfx('tomar', 0.7, 0, f * 4); } hud.frac(0.5);
const input = new Input($('c'), world, {
  live: () => playing() && !paused && !hud.open, mir: () => mir, any: () => { snd.start(); if (!$('caras').hidden) $('caras').hidden = true; },
  grab: n => { sfx('tomar'); nests.kick(n.i, 5); }, add: (n, k) => { sfx('sumar', undefined, undefined, 1, k); if (n.i < FOOD0) nests.kick(n.i, 5); }, all: k => { sfx('sumar', undefined, undefined, 1, k); if (k) for (const i of input.sel) nests.kick(i, 4); },
  send: (from, to) => { hud.morph(null); const m = mir.order(from, to, frac); if (!m) { sfx('nada'); if (from.length) hud.news('Ahí quedan muy pocas hormigas'); return; } ses?.send(m); sfx('enviar'); for (const i of m.a) { nests.kick(i, -7); const n = mir.nests[i]; for (let k = 0; k < 5; k++) fx.puff(n.x + Math.random() - 0.5, 0.3, n.z + Math.random() - 0.5, 0.7, DUST, 0.5, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4); } const t = to < FOOD0 ? mir.nests[to] : mir.foods.get(to); if (t) fx.wave(t.x, t.z, 2.8, TEAM[mir.c], 0.45); },
  tap: n => { if (hud.mn === n.i) { hud.morph(null); input.sel.clear(); } else { input.sel = new Set([n.i]); hud.morph(n); } nests.kick(n.i, 4); }, empty: h => { hud.morph(null); if (h?.n && !input.sel.size) nests.kick(h.id, 3); }, miss: () => sfx('nada', undefined, undefined, 0.5),
  arm: k => arm(k), cast: (k, x, z) => { const l = Math.hypot(x, z); if (l > 31) { x *= 31 / l; z *= 31 / l; } ses?.send({ t: 'pw', k, x, z }); hud.powers(mir.me?.pw || 0, null); }, frac: setFrac, emote: i => ses?.send({ t: 'em', i }), faces: () => { $('caras').hidden = !$('caras').hidden; }, mute: () => mute(), home: () => { if (overview) { const h = home(); if (h) { overview = false; Object.assign(world.to, { x: h.x, z: h.z, d: 38 }); world.bound(); } } else whole(); world.ease = 6; },
});
function arm(k) { if (!playing() || !(mir.me?.pw & 1 << k)) return; input.arm(k); hud.powers(mir.me.pw, input.armed); sfx('tomar'); }
const mute = () => { cfg.mute = !cfg.mute; save(); volume(); hud.toast(cfg.mute ? 'Sin sonido' : 'Con sonido', 1.4); };
for (const b of $('poderes').children) { // tocar y luego señalar, o arrastrar directamente al mantel
  const k = +b.dataset.k; let on = null; b.onpointerdown = e => { if (b.disabled) return; e.preventDefault(); snd.start(); const was = input.armed === k; if (!was) arm(k); on = { was }; try { b.setPointerCapture(e.pointerId); } catch { /* ya soltado */ } input.touch = e.pointerType !== 'mouse'; };
  b.onpointermove = e => { if (on && input.armed === k) { input.x = e.clientX; input.y = e.clientY; const r = b.getBoundingClientRect(); b.classList.toggle('va', e.clientX < r.left - 8 || e.clientY < r.top - 14 || e.clientY > r.bottom + 8); } }; b.onpointerup = e => { if (!on) return; const r = b.getBoundingClientRect(), out = e.clientX < r.left - 8 || e.clientX > r.right + 8 || e.clientY < r.top - 14 || e.clientY > r.bottom + 8; if (out && input.armed === k && playing()) { const p = world.pick(e.clientX, e.clientY); input.on.cast(k, p.x, p.z); input.armed = null; hud.powers(mir.me?.pw || 0, null); } else if (on.was) arm(k); on = null; b.classList.remove('va'); }; b.onpointercancel = () => { on = null; if (input.armed === k) arm(k); };
  b.onclick = e => { if (e.detail === 0) arm(k); }; // con teclado
}
$('todas').onclick = () => input.all();

// ---------- Puntería y guía ----------
const reach = new T.Mesh(new T.RingGeometry(0.95, 1, 72), new T.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false, depthTest: false })), fill = new T.Mesh(new T.CircleGeometry(1, 60), new T.MeshBasicMaterial({ transparent: true, opacity: 0.25, depthWrite: false, depthTest: false })); for (const m of [reach, fill]) { m.rotation.x = -Math.PI / 2; m.renderOrder = 7; m.visible = false; scene.add(m); }
const picks = Array.from({ length: 26 }, () => { const m = new T.Mesh(new T.RingGeometry(2.35, 2.62, 48, 1), new T.MeshBasicMaterial({ color: '#fffaf0', transparent: true, depthWrite: false, depthTest: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 6; m.visible = false; scene.add(m); return m; });
function aim(t) {
  const a = input.target(), c = TEAM[mine()]; let k = 0; if (a) { let from = a.from; if (a.hit) from = from.filter(i => i !== a.hit.id); for (const i of from) { const n = mir.nests[i]; if (!n) continue; const r = v => Math.round(v * 10) / 10; fx.trail(k++, a.hit ? mir.nav.route(r(n.x), r(n.z), r(a.hit.x), r(a.hit.z)) : line(n, a.p), c, !!a.hit); } } fx.trailsOff(k);
  const show = new Set([...input.from, ...input.sel]); if (a?.hit && a.hit.id < FOOD0) show.add(a.hit.id); let j = 0; for (const i of show) { const n = mir.nests[i], m = picks[j++]; if (!n || !m) break; m.visible = true; m.position.set(n.x, 0.1, n.z); m.scale.setScalar((n.base ? 1.22 : 1) * (1 + 0.05 * Math.sin(t * 8))); m.material.color.copy(a?.hit?.id === i ? c : WHITE); } if (a?.hit && a.hit.id >= FOOD0 && picks[j]) { const m = picks[j++]; m.visible = true; m.position.set(a.hit.x, 0.1, a.hit.z); m.scale.setScalar(0.85 + 0.05 * Math.sin(t * 8)); m.material.color.copy(c); } for (; j < picks.length; j++) picks[j].visible = false;
  const p = input.armed !== null && (input.cursor !== null && !input.ptr.size ? mir.nests[input.cursor] : world.pick(input.x, input.y)), y = input.armed !== null && !!p; reach.visible = fill.visible = y; if (y) { const R = [SUGAR_R, SPIDER_R, SHOE_R][input.armed]; reach.position.set(p.x, 0.12, p.z); fill.position.set(p.x, 0.11, p.z); reach.scale.setScalar(R); fill.scale.setScalar(R * (1 + 0.03 * Math.sin(t * 9))); reach.material.color.set(input.armed === 2 ? '#c4142c' : '#fffaf0'); fill.material.color.copy(input.armed === 2 ? RED : c); }
}
const WHITE = new T.Color('#fffaf0'), RED = new T.Color('#c4142c');
function odds() { // al apuntar a una casa ajena se dice si alcanzan, para aprender a leer las cifras
  const a = input.target(), h = a?.hit; if (!h || h.id >= FOOD0) return ''; const q = mir.nests[h.id]; if (!q || q.o === mir.c) return ''; let mine = 0, far = 0;
  for (const i of a.from) { const n = mir.nests[i]; if (!n || n.o !== mir.c) continue; mine += Math.floor(n.n * frac) * (n.type === FORT ? 1.4 : 1); far = Math.max(far, Math.hypot(n.x - q.x, n.z - q.z)); }
  const need = (q.n + (q.o === NONE ? 0 : far / SPEED * 3)) * guard(q); return mine > need * 1.05 ? 'Suelta: alcanzan para tomarla' : mine > need * 0.8 ? 'Van muy justas' : q.base && q.o !== NONE ? 'Faltan hormigas: ahí hay reina y resiste más' : 'Faltan hormigas para tomarla';
}
function guide(t) { // la primera partida se entiende mirando: un dedo muestra el gesto
  const d = $('dedo'), busyHand = input.mode === 'send' && input.far; let a = null, b = null, txt = '';
  if (playing() && !paused && !hud.open) {
    if (input.armed !== null) txt = input.touch ? 'Toca el mantel donde quieras soltarlo' : 'Haz clic donde quieras soltarlo'; else if (input.sel.size && hud.mn === null) txt = 'Ahora toca a dónde mandarlas';
    else if (step === 0) { const h = home(); if (h) { a = h; b = mir.nests.filter(n => n.o === NONE).sort((p, q) => Math.hypot(p.x - h.x, p.z - h.z) * (1 + p.n / 200) - Math.hypot(q.x - h.x, q.z - h.z) * (1 + q.n / 200))[0]; txt = 'Arrastra desde tu hormiguero hasta otro'; } }
    else if (step === 1 && mir.left > 200) { const h = mir.nests.filter(n => n.o === mir.c && n.n > 100).sort((p, q) => q.n - p.n)[0], f = h && [...mir.foods.values()].filter(q => q.o === NONE).sort((p, q) => Math.hypot(p.x - h.x, p.z - h.z) - Math.hypot(q.x - h.x, q.z - h.z))[0]; if (f && ![...mir.waves.values()].some(w => w.o === mir.c && w.b >= FOOD0)) { a = h; b = f; txt = 'Manda hormigas a por la comida: trae población'; } }
    else if (step === 2 && mir.left < 290 && mir.left > 60) txt = 'Tienes tres poderes. Arrastra uno al mantel';
    if (input.armed === null) txt = odds() || txt;
  }
  hud.hint(txt); d.hidden = !a || !b || busyHand || !$('cambio').hidden; if (!d.hidden) { const k = (t * 0.62) % 1.35, e = clamp((k - 0.18) / 0.75, 0, 1), s = e * e * (3 - 2 * e), [x0, y0] = world.project(a.x, 0, a.z), [x1, y1] = world.project(b.x, 0, b.z), press = k < 0.12 || k > 1.08 ? 1.22 : 1; d.style.transform = `translate(${x0 + (x1 - x0) * s}px,${y0 + (y1 - y0) * s}px) scale(${press})`; d.style.opacity = k < 0.1 ? k * 10 : k > 1.2 ? (1.35 - k) * 6 : 1; }
}

// ---------- Bucle ----------
let last = now(), frames = 0, sum = 0, slow = 0, retry = 6, hudAt = 0, tick = 99, clashAt = 0;
function frame() {
  requestAnimationFrame(frame); const t = now(), real = t - last, dt = Math.min(0.1, real); last = t; world.dt = dt;
  if (cfg.cal === 'auto' && !document.hidden && real < 0.5) { sum += real; if (++frames === 45) { const ms = sum / 45 * 1000; frames = sum = 0; if (ms > 21) { slow = 0; if (pr > 0.75) { pr = Math.max(0.75, pr * 0.85); world.size(innerWidth, innerHeight, pr); } else if (sharp && ms > 30) { sharp = false; world.setHigh(false); pr = Math.min(top, 1); world.size(innerWidth, innerHeight, pr); } } else if (ms < 18.5 && pr < top && sharp && ++slow > retry) { slow = 0; retry = Math.min(200, retry * 2); pr = Math.min(top, pr * 1.12); world.size(innerWidth, innerHeight, pr); } } }
  if (!(paused && ses && !ses.online)) mir.step(dt, t); input.tick(dt);
  if (own && mir.phase === 'ready' && t - introAt > 1.7) { own = false; whole(); world.ease = 1.7; } else if (mir.phase === 'play' && own) own = false;
  world.update(dt, t); world.dim = clamp((paused ? 1 : 0), 0, 1); ants.view(world.cam); ants.fine(world.at.d < 48 && sharp); ants.begin(t);
  for (const n of mir.nests) ants.home(n, t, n.type === FORT); let walk = 0; for (const w of mir.waves.values()) { ants.file(w, t, mir.nests, mir.clash); walk += w.n; }
  for (const [i, f] of foods) if (!mir.foods.has(i)) { scene.remove(f.g); foods.delete(i); }
  for (const f of mir.foods.values()) { let q = foods.get(f.i); if (!q) { q = { g: loot(f.k), last: false }; q.g.rotation.y = f.spin; scene.add(q.g); foods.set(f.i, q); } const a = t - f.born, fall = clamp(a / 0.42, 0, 1), lift = f.o < SIZE ? Math.min(0.35, f.dn / 120) : 0, mv = Math.hypot(f.vx || 0, f.vz || 0); q.g.position.set(f.x, (1 - fall * fall) * 22 + lift + (mv > 0.4 ? Math.abs(Math.sin(t * 9)) * 0.07 : 0), f.z); const sq = a > 0.42 && a < 0.8 ? 1 - 0.3 * Math.cos((a - 0.42) * 16) * (0.8 - a) / 0.38 : 1; q.g.scale.set(1.18, 1.18 * sq, 1.18); q.g.rotation.z = mv > 0.4 ? Math.sin(t * 6) * 0.05 : 0; if (!q.last && fall === 1) { q.last = true; if (a < 1) fx.burst(f.x, f.z, CRUMB, 8, 3, 0.09); } if (f.o < SIZE) ants.haul(f, 1.25, t, world); }
  for (const p of mir.fallen.splice(0)) { fx.corpse(...p); if (Math.random() < 0.3) fx.burst(p[0], p[1], TEAM[p[2]], 1, 3, 0.07, 0.2); } fx.bodies(ants, dt); title.draw(ants, t, dt, title.mesh.visible && mouse ? world.pick(mouse.x, mouse.y) : null); ants.end();
  if (t > clashAt && (mir.clash.length || mir.nests.some(n => n.heat > 0))) { clashAt = t + 0.07; const spots = []; for (let i = 0; i < mir.clash.length; i += 2) spots.push([mir.clash[i] / 10, mir.clash[i + 1] / 10]); for (const n of mir.nests) if (n.heat > 0) spots.push([n.x + (Math.random() - 0.5) * 3, n.z + (Math.random() - 0.5) * 3]); const [x, z] = spots[Math.floor(Math.random() * spots.length)]; fx.puff(x + Math.random() - 0.5, 0.35, z + Math.random() - 0.5, 0.9 + Math.random() * 0.6, DUST, 0.45); fx.bit(x, 0.3, z, (Math.random() - 0.5) * 5, 3 + Math.random() * 2, (Math.random() - 0.5) * 5, 0.07, CRUMB, 0.6); sfx('pelea', x, z, 0.75); }
  nests.update(mir.nests, dt, t); fx.powers(mir.fx, t, dt, sfx, bump); fx.update(dt, t); aim(t);
  if (mode === 'juego') {
    if (mir.phase !== 'end' && mir.phase !== 'lobby') { hud.labels(mir, world); hud.morphAt(mir, world); guide(t); snd.march(paused ? 0 : 0.012 + walk * 0.00011 * clamp(60 / world.at.d, 0.5, 2)); } else snd.march(0);
    const s = Math.ceil(mir.left); if (s !== tick) { if (mir.phase === 'ready' && s <= 3 && s > 0) { hud.shout(s); sfx('tres'); } if (mir.phase === 'play') { if (s === 60) { hud.shout('Último minuto', true); hud.news('Las crías crecen casi el doble de rápido'); sfx('prisa'); snd.music(2); } if (s <= 10 && s > 0) sfx('tic'); } tick = s; if (mir.phase === 'end' && (s <= 20 || ses?.online && ses.humans() !== 1)) $('f-sig').textContent = s > 0 ? `La siguiente empieza en ${s} s` : ''; }
    if (t > hudAt) { hudAt = t + 0.2; if (mir.phase !== 'end' && mir.phase !== 'lobby') { hud.board(mir); hud.clock(mir.phase === 'play' ? mir.left : 360); hud.powers(mir.me?.out ? 0 : mir.me?.pw || 0, input.armed); } input.hover = input.sel.size && !input.touch && mouse && playing() ? input.under(mouse.x, mouse.y, false) : null; }
  } else snd.march(0);
  if (!blind || (window.R > 0 && window.R--)) world.render();
}
let mouse = null; addEventListener('pointermove', e => { mouse = { x: e.clientX, y: e.clientY }; if (e.pointerType === 'mouse') document.body.classList.remove('tactil'); }, { passive: true }); addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') mouse = null; }); addEventListener('pointerdown', e => { document.body.classList.toggle('tactil', e.pointerType !== 'mouse'); snd.start(); }, { passive: true });

// ---------- Menús ----------
const link = () => location.origin + location.pathname + (new URLSearchParams(location.search).has('broker') ? location.search : '') + '#' + ses.code;
async function copy() { let ok = true; try { await navigator.clipboard.writeText(link()); } catch { const a = document.createElement('textarea'); a.value = link(); document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); } hud.toast(ok ? 'Enlace copiado. Pásalo a quien quieras.' : link(), ok ? 3 : 12); }
const colours = radios($('colores'), TEAM_NAMES.slice(0, SIZE).map(() => ''), c => { cfg.c = c; save(); colours(c); hud.colour(c); snd.sfx('boton'); }); [...$('colores').children].forEach((b, c) => { b.setAttribute('aria-label', TEAM_NAMES[c]); b.title = TEAM_NAMES[c]; b.replaceChildren(chip(c)); }); colours(cfg.c); hud.colour(cfg.c);
$('nombre').value = cfg.name; $('nombre').oninput = e => { cfg.name = e.target.value.slice(0, 14); save(); };
const BLURB = i => MAPS[i].blurb, rule = {}; for (const [n, get, set] of [['', () => cfg, o => { Object.assign(cfg, o); save(); }], ['2', () => ({ map: mir.map, rivals: mir.rivals, level: mir.level }), o => ses?.match?.options(o)]]) rule[n] = { map: radios($('mapas' + n), MAPS.map((m, i) => [thumb(i), document.createTextNode(m.name)]), i => { set({ map: i }); show(n, get()); }), rivals: radios($('rivales' + n), ['1', '2', '3', '4', '5'], i => { set({ rivals: i + 1 }); show(n, get()); }), level: radios($('nivel' + n), LEVELS, i => { set({ level: i }); show(n, get()); }) };
function show(n, o) { rule[n].map(o.map); rule[n].rivals(o.rivals - 1); rule[n].level(o.level); if (!n) $('m-txt').textContent = BLURB(o.map); }
function lobby() {
  const people = mir.cols.filter(p => p && !p.bot); $('s-cod').textContent = ses.code || ''; $('s-reglas').hidden = $('s-ir').hidden = !ses.host; if (ses.host) show('2', { map: mir.map, rivals: mir.rivals, level: mir.level }); $('s-txt').textContent = ses.host ? (people.length > 1 ? 'Empieza cuando estén todos. Quien llegue tarde también puede entrar.' : 'Pasa el enlace o el código. Cada persona ocupa el sitio de un bot.') : 'Ya tienes tu colonia. La partida empieza cuando quiera quien abrió la sala.';
  $('s-lista').replaceChildren(...mir.cols.filter(Boolean).map(p => { const l = el('li', p.bot ? 'bot' : ''); l.append(chip(p.c), el('span', '', p.c === mir.c ? p.name + ' (tú)' : p.bot ? p.name + ' (bot)' : p.name)); return l; })); if (hud.open !== 'd-sala') hud.veil('d-sala');
}
$('jugar').onclick = () => connect(() => net.quickMatch(who(), { map: Math.floor(Math.random() * MAPS.length), level: cfg.played < 2 ? 0 : 1, rivals: 5 }), 'Buscando mesa', 'Entramos en una partida abierta. Si no hay ninguna, abrimos una.', noNet);
$('crear').onclick = async () => { const s = await connect(() => net.createRoom(net.newCode(), who(), { map: cfg.map, level: Math.max(1, cfg.level), rivals: cfg.rivals }), 'Poniendo la mesa', 'Abrimos tu sala.', noNet); if (s?.code) history.replaceState(null, '', location.pathname + location.search + '#' + s.code); };
$('bots').onclick = () => { show('', cfg); hud.veil('d-solo'); }; $('solo-ir').onclick = () => { busy++; solo(); };
$('codigo').onclick = () => { $('c-err').textContent = ''; hud.veil('d-codigo'); $('cod').focus(); };
const enter = code => connect(() => net.joinCode(code, who()), 'Entrando', `Tocamos la puerta de la sala ${code}.`, why => { hud.veil('d-codigo'); $('cod').value = code; $('c-err').textContent = { llena: 'Esa sala ya tiene seis colonias.', nadie: `Nadie tiene abierta la sala ${code}. Revisa el código o crea una nueva.`, 'sin-red': 'No hay conexión con otras personas. Mientras tanto puedes jugar con bots.' }[why] || 'La sala no respondió. Prueba otra vez.'; }).then(s => { if (s) history.replaceState(null, '', location.pathname + location.search + '#' + code); });
$('d-codigo').onsubmit = e => { e.preventDefault(); const c = $('cod').value.trim().toUpperCase(); if (!net.validCode(c)) { $('c-err').textContent = 'Son cinco letras o números, sin 0, 1, I ni O.'; return; } enter(c); };
$('e-no').onclick = () => { busy++; hud.veil(null); }; $('s-ir').onclick = () => { hud.veil(null); ses?.match?.begin(); }; $('s-copiar').onclick = copy; $('s-salir').onclick = menu; $('f-salir').onclick = menu; $('f-otra').onclick = () => { $('f-otra').disabled = true; ses?.send({ t: 'again' }); };
function pause(on) { paused = on && mode === 'juego'; if (ses?.match && !ses.online) ses.match.paused = paused; if (mode === 'juego' && !ses?.online) snd.hush(paused); const g = mode === 'juego'; $('a-tit').textContent = g ? 'Pausa' : 'Ajustes'; $('a-txt').textContent = g ? (ses?.online ? 'La partida sigue mientras miras esto.' : 'Las hormigas esperan.') : ''; $('salir').hidden = !g; $('seguir').textContent = g ? 'Seguir' : 'Listo'; hud.veil(on ? 'd-ajustes' : null); if (!on && g && mir.phase === 'lobby') lobby(); }
$('ajustes').onclick = () => pause(true); $('pausa').onclick = () => pause(true); $('seguir').onclick = () => pause(false); $('salir').onclick = menu; $('como').onclick = () => { back = null; hud.veil('d-como'); }; $('a-como').onclick = () => { back = 'd-ajustes'; hud.veil('d-como'); }; let back = null;
document.querySelectorAll('.cerrar').forEach(b => { b.onclick = () => { if (hud.open === 'd-como' && back) hud.veil(back); else hud.veil(null); }; });
document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (b) { snd.start(); if (!b.closest('#hud')) snd.sfx('boton'); if (mode === 'juego' && !hud.open && $('final').hidden) document.activeElement?.blur?.(); } });
for (const [id, k] of [['v-fx', 'fx'], ['v-mus', 'mus']]) { $(id).value = cfg[k]; $(id).oninput = e => { cfg[k] = +e.target.value; cfg.mute = false; save(); volume(); }; $(id).onchange = () => { if (k === 'fx') { snd.hush(false); snd.sfx('captura'); setTimeout(() => { if (paused && !ses?.online) snd.hush(true); }, 500); } }; }
$('cal').value = cfg.cal; $('cal').onchange = e => { cfg.cal = e.target.value; save(); quality(); }; $('sacudir').checked = cfg.shake; $('sacudir').onchange = e => { cfg.shake = e.target.checked; save(); };
addEventListener('keydown', e => { if (e.code === 'Tab' && mode === 'juego' && !hud.open) e.preventDefault(); if (e.code !== 'Escape') return; if (input.armed !== null) { input.armed = null; return; } if (hud.mn !== null && hud.mn !== undefined) { hud.morph(null); input.sel.clear(); return; } if (hud.open === 'd-sala') return; if (hud.open === 'd-ajustes') return pause(false); if (hud.open === 'd-espera') busy++; if (hud.open === 'd-como' && back) return hud.veil(back); if (hud.open) return hud.veil(null); if (mode === 'juego' && mir.phase !== 'end') pause(true); });
addEventListener('resize', size); document.addEventListener('visibilitychange', () => { if (!ses?.online && mode === 'juego' && document.hidden && mir.phase === 'play' && !paused) pause(true); });

// ---------- Arranque ----------
document.body.classList.toggle('tactil', matchMedia('(pointer: coarse)').matches); volume(); try { await Promise.race([Promise.all([document.fonts.load('60px "Spicy Rice"'), document.fonts.load('900 20px Overlock')]), new Promise(r => setTimeout(r, 2500))]); } catch { /* seguimos con la fuente del sistema */ }
quality(); if (location.hostname === 'localhost') window.rm = { get ses() { return ses; }, get mir() { return mir; }, get mode() { return mode; }, get step() { return step; }, get pr() { return pr; }, cfg, world, input, hud, ants, fx, title };
const code = location.hash.slice(1).toUpperCase(); menu(); if (net.validCode(code)) { history.replaceState(null, '', location.pathname + location.search + '#' + code); $('cod').value = code; $('c-err').textContent = ''; hud.veil('d-codigo'); }
frame();
