// Une todo: escena, cámara, entrada, sesión de red e interfaz.
import * as T from 'three';
import { R, PAINT, COL, SKIN } from './look.js';
import { Planet, sky } from './planet.js';
import { Drop } from './drops.js';
import { Fx } from './fx.js';
import { Hud, $ } from './hud.js';
import { Input } from './input.js';
import { Mirror } from './mirror.js';
import { WORLDS, after } from './worlds.js';
import { foresee, middle, REACH } from './foresee.js';
import { sphere, speedOf, CAP_MAX, SPEED, cleanName, TURN, DASH_T, DASH_CD, BRUSH, WIDE, FL, KIND, EMOTES, ITEMS } from './match.js';
import { advance, angle, cross, dot, mix, norm, tangent } from './sphere.js';
import * as net from './net.js';
import * as snd from './audio.js';

const now = () => performance.now() / 1000, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// ---------- Ajustes ----------
const set = { name: '', c: Math.floor(Math.random() * 5), vol: 0.7, mus: 0.4, shake: !calm.matches, qual: 'auto', played: 0 };
try { const s = JSON.parse(localStorage.getItem('planetinta') || '{}'); for (const k in set) if (typeof s[k] === typeof set[k]) set[k] = s[k]; } catch { /* sin almacenamiento */ }
set.c = clamp(set.c | 0, 0, 7); if (!['auto', 'alta', 'baja'].includes(set.qual)) set.qual = 'auto';
const save = () => { try { localStorage.setItem('planetinta', JSON.stringify(set)); } catch { /* idem */ } };

// ---------- Escena ----------
let gl; try { gl = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch { $('toast').textContent = 'Tu navegador no pudo abrir WebGL. Prueba activando la aceleración por hardware.'; $('toast').classList.add('on'); throw new Error('sin WebGL'); }
gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = 1.02; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, 0.3, 320);
{ // luz de ambiente: un estudio claro con dos ventanas para el brillo de la pintura
  const s = new T.Scene(), g = new T.SphereGeometry(20, 24, 16), c = [], a = new T.Color('#ffe2c4'), b = new T.Color('#e4f4fa'); for (let i = 0; i < g.attributes.position.count; i++) { const k = new T.Color().lerpColors(a, b, clamp(g.attributes.position.getY(i) / 30 + 0.5, 0, 1)); c.push(k.r, k.g, k.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }))); for (const [x, y, z, w] of [[8, 12, 4, 6], [-10, 9, -5, 4]]) { const m = new T.Mesh(new T.PlaneGeometry(w, w), new T.MeshBasicMaterial({ color: new T.Color(9, 8.6, 7.8), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(s, 0.03).texture; scene.environmentIntensity = 0.5; p.dispose();
}
const sun = new T.DirectionalLight('#fff1dc', 2.25), hemi = new T.HemisphereLight('#f2fbff', '#f0c8a4', 0.6); sun.castShadow = true; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; scene.add(sun, sun.target, hemi);
const planet = new Planet(scene), heaven = sky(scene), fx = new Fx(scene), hud = new Hud(), input = new Input($('view'), $('stick'), $('dash'));
let pr = 1, top = 1.75;
function quality() { const low = set.qual === 'baja'; top = Math.min(devicePixelRatio || 1, low ? 0.8 : 1.75); pr = set.qual === 'auto' ? Math.min(top, 1.5) : top; sun.castShadow = !low; const s = low ? 512 : 2048; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } size(); }
function size() { gl.setPixelRatio(pr); gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; hud.size(); }

// ---------- Sesión ----------
let ses = null, mir = new Mirror(), mode = 'menu', busy = 0, drops = new Map(), pred = new Map();
const me = { p: [0, 1, 0], f: [1, 0, 0], life: 0, dash: 0, cd: 0, splat: false, tile: 0, turn: 0, speed: 0, send: 0, combo: 0, comboAt: 0, first: false, air: false };
let bet = null, betAt = 0, betK = 0, betSide = 0, betNew = 0, hops = [];
let paused = false, shake = 0, endAt = 0, spin = 0, popAt = [];
const who = () => ({ name: cleanName(set.name || 'Gota'), c: set.c, world: mode === 'menu' && mir.players.size ? mir.world.id : set.played % WORLDS.length }); // se juega en el planeta que se ve en el menú
const mine = () => mir.me?.c ?? set.c;

function begin(s, m) {
  ses?.close(); ses = s; mode = m; paused = false; pred.clear(); for (const d of drops.values()) d.dispose(scene); drops.clear(); hud.clear();
  mir = new Mirror(event); s.onmsg = x => { try { mir.recv(x, now()); } catch (e) { console.warn('mensaje ignorado', e.message); } }; s.onclose = lost; s.start();
  document.body.dataset.mode = m; hops = []; noBet(); if (m === 'game') { input.reset(); hud.veil(null); hud.room(s.code); hud.color(mine()); hud.legend(); me.first = !set.played; tip(set.played < 2 ? 0 : 9); if (mir.phase === 'ready') hud.planet(mir.world); } else { hud.room(null); hud.color(set.c); }
}
const menu = () => { busy++; begin(net.localSession(null, { size: 8, world: set.played % WORLDS.length }), 'menu'); $('result').hidden = true; if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
const solo = (seed) => begin(net.localSession(who(), { seed }), 'game');
async function connect(job, text, onfail) {
  const id = ++busy; snd.unlock(); hud.veil('dWait'); $('waitText').textContent = text;
  try { const s = await job(); if (id !== busy) { s.close(); return null; } begin(s, 'game'); return s; }
  catch (e) { if (id !== busy) return null; onfail(e.message); return null; }
}
const noNet = () => { solo(); hud.toast('No hay conexión con otros jugadores: juegas con bots. (^_^;)'); };
async function lost() { // el anfitrión se fue: seguimos con el planeta como estaba
  const old = ses, seed = mir.phase === 'play' ? { map: mir.map(), left: mir.left, world: mir.world.id } : { world: mir.world.id }, c = mine(), id = ++busy; hud.toast('El anfitrión se fue. Buscando relevo…'); ses = null;
  try { const s = await net.rejoin(old, { ...who(), c }, seed); if (id !== busy) return s.close(); begin(s, 'game'); hud.toast(s.host ? 'Ahora la sala vive en tu navegador.' : 'Seguimos jugando.'); }
  catch { if (id === busy) { begin(net.localSession({ ...who(), c }, { seed }), 'game'); hud.toast('Se cortó la conexión: sigues con bots. (^_^;)'); } }
}

// ---------- Sucesos de la partida ----------
const TIPS = ['Traza un círculo hasta tocar tu pintura: lo de adentro será tuyo.', 'Bien. Ahora embiste a un rival con Espacio.', '']; let tipN = 9;
function tip(n) { if (mode !== 'game') return; tipN = n; if (mir.phase !== 'ready') hud.tip(n < 2 ? (n === 1 && document.body.classList.contains('touch') ? 'Bien. Ahora embiste a un rival con el botón grande.' : TIPS[n]) : ''); }
const spot = p => { const near = clamp(1.12 - angle(p, focus.p) * 0.75, 0, 1); return [near, dot(p, right()) * 1.4]; };
const right = () => cross(focus.f, focus.p);
const sound = (name, x, p) => { if (mode === 'menu') return; if (!p) return snd.play(name, x); const [n, pan] = spot(p); snd.play(name, x, n * 0.7, pan); };
function syncDrops() { for (const [id, d] of drops) { const p = mir.players.get(id); if (!p || p.c !== d.c) { d.dispose(scene); drops.delete(id); hud.unlabel(id); } } for (const p of mir.players.values()) if (!drops.has(p.id)) drops.set(p.id, new Drop(scene, p.c)); }
const named = id => mir.players.get(id);

function event(type, x) {
  switch (type) {
    case 'hi': document.body.dataset.phase = mir.phase; planet.load(mir.owner, mir.world); skin(true); syncDrops(); if (mir.me && mir.phase !== 'ready') { focus.p = mir.me.p; focus.f = mir.me.f; } if (mir.phase === 'end') result(); else $('result').hidden = true; introAt = mir.phase === 'ready' ? now() : -9; break;
    case 'roster': syncDrops(); guests(); break;
    case 'wait': if (mode === 'game' && !ses?.host) hud.tip(''), hud.tip('Ya estás en la sala. Falta que su anfitrión empiece.'); break;
    case 'again': if (x.of > 1) hud.votes = `, o ya mismo si todos quieren (${x.n} de ${x.of})`; break;
    case 'spawn': if (x.id === mir.id) { me.p = x.p; me.f = x.f; me.life = x.life; me.tile = sphere.nearest(x.p, me.tile); me.splat = false; me.dash = 0; } break;
    case 'phase':
      syncDrops(); snd.setTense(false); document.body.dataset.phase = x;
      if (x === 'ready') { hud.tip(''); noBet(); hops = []; planet.arrive(mir.world, sphere.nearest(mode === 'game' ? me.p : focus.p)); skin(false); if (mode === 'game') { hud.planet(mir.world); sound('fly'); } pred.clear(); $('result').hidden = true; introAt = now(); me.cd = 0; hud.legend(); }
      else if (x === 'play') { sound('go'); hud.count('¡Ya!'); hud.planet(null); tip(tipN); for (const d of drops.values()) d.kick(6); }
      else result();
      break;
    case 'paint': paint(x); break;
    case 'items': fx.sync(mir.items); break;
    case 'dash': if (x.id !== mir.id) { const p = named(x.id); sound('dash', 0, p.p); drops.get(x.id)?.kick(-3); } break;
    case 'splat': splat(x); break;
    case 'up': { const d = drops.get(x.id); d?.kick(7); if (x.id === mir.id) { me.splat = false; sound('up'); } break; }
    case 'block': { const v = named(x.v); fx.burst(v.p, WHITE, 14, 5, 0.1); sound('block', 0, x.v === mir.id ? null : v.p); if (x.v === mir.id) hud.toast('El escudo aguantó el golpe'); else if (x.by === mir.id) hud.toast('Tenía escudo'); break; }
    case 'got': {
      const p = named(x.id), at = sphere.dirs[x.tile], own = x.id === mir.id; fx.burst(at, WHITE, 12, 5, 0.1); drops.get(x.id)?.kick(4); sound('item', x.type, own ? null : at);
      if (x.type === 2) { fx.burst(at, COL[p.c], 70, 11, 0.24); sound('bomb', 0, own ? null : at); bump(own ? 0.7 : 0.6 * spot(at)[0]); }
      if (own) hud.word(['Brocha ancha', 'Turbo', 'Bomba', 'Escudo'][x.type]); break;
    }
    case 'emote': hud.emote(x.id, EMOTES[x.i]); sound('emote', named(x.id).c + x.i * 8, x.id === mir.id ? null : named(x.id).p); drops.get(x.id)?.kick(4); break;
    case 'big': hud.word('Lazo muy grande', 'el máximo son 160 losetas'); sound('big'); break;
  }
}
const WHITE = new T.Color('#fffaf0');
function paint({ o, kind, from, tiles }) {
  if (kind === KIND.trail) { for (const i of tiles) planet.set(i, o); return; }
  if (document.hidden) { for (const i of tiles) planet.set(i, o, 3); return; }
  planet.wave(tiles, from, o, kind); if (kind === KIND.fade || !o || document.hidden) return;
  const own = o === mine() + 1 && mode === 'game', at = sphere.dirs[from];
  if (kind === KIND.loop && tiles.length >= 6) {
    const c = sphere.dirs[middle(tiles)], worth = tiles.reduce((s, i) => s + mir.world.w[i], 0), author = [...mir.players.values()].find(p => p.c === o - 1);
    if (tiles.length > 18) { const f = clamp(tiles.length / 150, 0.2, 1) * (calm.matches ? 0.4 : 1); planet.shock(at, f); for (const p of mir.players.values()) if (p !== author) { const a = angle(p.p, at); if (a < 0.9) hops.push({ at: now() + a / 1.7, id: p.id, v: 9 * f * (1 - a) }); } }
    if (author && tiles.length > 14) drops.get(author.id)?.cheer(tiles.length / 90);
    sound('loop', worth, own ? null : c);
    for (let i = 0; i < tiles.length; i += Math.max(2, Math.ceil(tiles.length / 34))) popAt.push({ at: now() + angle(at, sphere.dirs[tiles[i]]) * 0.8 + 0.3, tile: tiles[i], c: o - 1 });
    if (own) { noBet(); hud.tally(worth, worth > tiles.length * 1.5 ? 'Con oro' : tiles.length > 90 ? '¡Qué mordisco!' : tiles.length > 45 ? 'Buen lazo' : '', snd.loopSteps(worth) * snd.LOOP_STEP); bump(Math.min(0.5, tiles.length / 160)); if (tipN === 0) tip(1); }
  } else if (kind === KIND.blast) { sound('burst', 0, own ? null : at); }
}
function splat({ v, by, how }) {
  const a = named(v), b = named(by), col = COL[b.c]; fx.burst(a.p, col, 46, 9, 0.2); fx.burst(a.p, COL[a.c], 18, 6, 0.15); drops.get(v)?.kick(-9); hud.emoteOff(v);
  if (mode === 'game') hud.feed(b, a, how);
  if (v === mir.id) { me.splat = true; me.dash = 0; sound('ouch'); bump(1); hud.splash(PAINT[b.c].hex); hud.word('¡Salpicada!', 'por ' + b.name); }
  else if (by === mir.id) { sound('splat'); drops.get(by)?.cheer(0.3); bump(0.55); hud.word(how === 'lazo' ? '¡Atrapado!' : '¡Splash!', a.name); stop = 0.07; if (tipN <= 1) { tip(9); } }
  else sound('splat', 0, a.p);
}
let stop = 0; const bump = v => { if (set.shake && !calm.matches && mode === 'game') shake = Math.max(shake, v); };
let endF = [1, 0, 0];
function result() {
  const w = mir.ranking()[0], c = [0, 0, 0]; if (w) { for (let i = 0; i < sphere.n; i++) if (mir.owner[i] === w.c + 1) for (let k = 0; k < 3; k++) c[k] += sphere.dirs[i][k]; endF = tangent(w.p, c).map(v => -v); spin = -0.75; } // la vuelta final empieza y acaba mostrando la mancha ganadora
  endAt = now(); hud.clearLive(); if (mode !== 'game') return; const r = mir.ranking(), k = r.findIndex(p => p.id === mir.id); set.played++; save(); tip(9);
  sound(k === 0 ? 'win' : 'end'); setTimeout(() => { if (mir.phase === 'end' && mode === 'game') hud.result(r, k, mir); }, 2200);
}

// ---------- Gota propia ----------
function drive(dt) {
  if (!mir.me || mode !== 'game') return; const p = mir.me, fl = p.fl, locked = paused || !ses || mir.phase === 'end'; if (me.cd > 0 && (me.cd -= dt) <= 0) sound('ready');
  const steer = locked ? 0 : input.turn(), brake = input.brake(); me.turn += (steer - me.turn) * Math.min(1, dt * 16);
  if (input.takeDash() && !locked && mir.phase === 'play') { if (me.cd <= 0 && !me.splat) { me.dash = DASH_T; me.cd = DASH_CD; ses.send({ t: 'd' }); sound('dash'); drops.get(mir.id)?.kick(-3); } else { sound('no'); hud.noDash(); } }
  const em = input.takeEmote(); if (em !== null && !locked) ses.send({ t: 'e', i: em });
  let v = 0;
  if (!locked && !me.splat) {
    const over = mir.world.hole[me.tile], g = mir.owner[me.tile], own = planet.vis[me.tile] === p.c + 1; if (mir.phase === 'play') v = speedOf({ dash: me.dash > 0, turbo: fl & FL.turbo, brake, ground: over ? 1 : own && g === p.c + 1 ? 1 : g && !own ? -1 : 0 });
    advance(me, me.turn * TURN * (me.dash > 0 ? 0.35 : 1) * dt, v * dt);
    if (v) { // pinta ya, sin esperar al anfitrión
      me.tile = sphere.nearest(me.p, me.tile); let fresh = 0; const air = !!mir.world.hole[me.tile]; if (air !== me.air) { me.air = air; sound(air ? 'air' : 'land'); drops.get(mir.id)?.kick(air ? 5 : -6); if (!air) fx.burst(me.p, WHITE, 8, 3.5, 0.09); }
      for (const t of sphere.within(me.p, fl & FL.wide ? WIDE : BRUSH, me.tile)) if (planet.set(t, p.c + 1)) { pred.set(t, now() + 1); fresh++; }
      if (fresh && now() > me.comboAt) { me.combo = now() - me.comboAt < 0.35 ? (me.combo + 1) % 12 : 0; me.comboAt = now() + 0.11; sound('blip', bet ? 1 + betK * 9 : me.combo % 5); } // la escala sube a medida que se acerca el cierre
    }
    if ((me.send += dt) > 1 / 32) { me.send = 0; ses.send({ t: 's', l: me.life, p: me.p.map(r5), f: me.f.map(r5), b: brake ? 1 : 0 }); }
    if (me.dash > 0) { me.dash -= dt; if (Math.random() < 0.8) fx.one(me.p, R + 0.3, [0, 1, 2].map(i => me.p[i] * 2 - me.f[i] * 5 + (Math.random() - 0.5) * 3), 0.12, COL[p.c], 1); }
  }
  me.speed = v / 0.56; for (const [t, at] of pred) if (now() > at) { pred.delete(t); planet.set(t, mir.owner[t]); }
}
const r5 = v => Math.round(v * 1e5) / 1e5;

// ---------- Promesa de lazo ----------
const noBet = () => { bet = null; betK = 0; planet.promise(null, 0); fx.trail(null); hud.bet(null); };
function promise(t) {
  if (mode !== 'game' || mir.phase !== 'play' || !mir.me || me.splat || paused) { if (bet) noBet(); return; }
  if (t > betAt) {
    betAt = t + 0.08; const wide = mir.me.fl & FL.wide; planet.mine = mine(); planet.u.uMine.value.copy(COL[mine()]);
    const n = foresee({ p: me.p, f: me.f, tile: me.tile, turn: me.turn }, { owner: planet.vis, me: mine() + 1, world: mir.world, brush: wide ? WIDE : BRUSH, cap: CAP_MAX, bend: TURN / SPEED * 0.92, side: betSide });
    if (n) { const sum = n.tiles.reduce((s, i) => s + mir.world.w[i], 0); if (!bet && t - betNew > 0.8) { sound('bet', sum); betNew = t; } else if (bet) betNew = t; bet = { ...n, sum, mid: sphere.dirs[middle(n.tiles)], ttl: t + 0.22 }; betSide = n.side || Math.sign(me.turn); }
    else if (bet && t > bet.ttl) noBet();
    if (bet) { const k = clamp(1 - bet.len / REACH, 0, 1); betK = n ? k * (bet.sure ? 1 : 0.6) : betK; planet.promise(bet.tiles, betK); }
  }
  if (bet) { fx.trail(bet.path.filter((_, i) => i % 2 || i === bet.path.length - 1), COL[mine()], t, bet.sure ? 1 : 0.75); hud.bet(bet.mid, bet.sum, betK, cam); }
}
function skin(now) { const s = SKIN[mir.world.id]; heaven.world(mir.world, now); hemi.groundColor.set(s.ground); $('worldName').textContent = mir.world.name; }

// ---------- Cámara ----------
const focus = { p: [0, 0.3, 1], f: [0, 1, 0] }; let introAt = -9; const rig = { h: 8, b: 12, look: 0.5, ahead: 0, mid: 0, off: 0.22, offY: 0, yaw: 0, fov: 50, snap: true };
function camera(dt, t) {
  const tall = innerWidth < innerHeight, small = !tall && innerHeight < 480; let goal, tp = me.p, tf = me.f, kp = 14, kf = 4.2;
  if (mode === 'menu') {
    const q = [...mir.players.values()].find(p => p.c === set.c); if (q) { tp = q.p; tf = q.f; } kp = 5; kf = 0.7; spin += dt * 0.12;
    goal = { h: tall ? 7 : 4.6, b: tall ? 11 : 9.2, look: tall ? (innerHeight < 740 ? -3.7 : -1.9) : -1.3, ahead: 0, mid: 0, off: tall ? 0 : 0.24, offY: 0, yaw: Math.sin(spin) * 0.6 + 2.6, fov: 46 };
  } else if (mir.phase === 'end') { const w = mir.ranking()[0]; if (w) { tp = w.p; tf = endF; } spin += dt * 0.12; kp = 1.6; const far = clamp((t - endAt) / 2.2, 0, 1); goal = { h: tall ? 27 : small ? 14 : 12, b: tall ? 50 : small ? 33 : 29, look: 0, ahead: 0, mid: 1, off: tall ? 0 : (small ? -0.24 : -0.17) * far, offY: tall ? 0.215 * far : -0.07, yaw: spin, fov: 48 }; }
  else { const k = clamp((t - introAt - 1.5) / 2, 0, 1), e = k * k * (3 - 2 * k); spin = 0; goal = { h: (tall ? 6.6 : 5.7) * e + 1.7 * (1 - e), b: (tall ? 6.6 : 6) * e + 4.4 * (1 - e), look: 1.9 - 2.8 * e, ahead: 1.8 * e, mid: 0, off: 0, offY: 0, yaw: 2.7 * (1 - e), fov: (tall ? 70 : 60) + (me.dash > 0 ? 9 : mir.me?.fl & FL.turbo ? 5 : 0), hard: k < 1 }; }
  focus.p = mix(focus.p, tp, Math.min(1, dt * kp)); focus.f = tangent(focus.p, mix(tangent(focus.p, focus.f), tangent(focus.p, tf), Math.min(1, dt * kf)));
  const s = Math.min(1, dt * (mode === 'game' && mir.phase !== 'end' ? (goal.hard ? 7 : 5) : 1.6)); for (const k in goal) if (k !== 'hard') rig[k] = rig.snap ? goal[k] : rig[k] + (goal[k] - rig[k]) * s; rig.snap = false;
  const p = focus.p, l = cross(p, focus.f), c = Math.cos(rig.yaw), n = Math.sin(rig.yaw), f = focus.f.map((v, i) => v * c + l[i] * n), at = i => (p[i] * (R + rig.look) + f[i] * rig.ahead) * (1 - rig.mid);
  shake = Math.max(0, shake - dt * 2.6); const j = shake * shake * 0.5, sh = [Math.sin(t * 71) * j, Math.sin(t * 83 + 1) * j, Math.sin(t * 97 + 2) * j];
  cam.position.set(...[0, 1, 2].map(i => p[i] * (R + rig.h) - f[i] * rig.b + sh[i])); cam.up.set(...norm([0, 1, 2].map(i => p[i] + f[i] * rig.mid * 0.8))); cam.lookAt(at(0) + sh[1], at(1) + sh[2], at(2) + sh[0]);
  cam.fov = rig.fov; if (Math.abs(rig.off) > 0.002 || Math.abs(rig.offY) > 0.002) cam.setViewOffset(innerWidth, innerHeight, -rig.off * innerWidth, rig.offY * innerHeight, innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix();
  // El sol acompaña: siempre es pleno día donde estás
  const u = norm(rig.mid > 0.01 ? norm(cam.position.toArray()).map((v, i) => v + p[i] * 0.2) : p), rt = cross(f, u), d = norm([0, 1, 2].map(i => u[i] * 1.15 + rt[i] * 0.62 - f[i] * 0.2)), wide = mode === 'menu' || rig.mid > 0.1 ? 12.5 : 10.5, sc = sun.shadow.camera;
  sun.target.position.set(u[0] * 6, u[1] * 6, u[2] * 6); sun.position.set(u[0] * 6 + d[0] * 30, u[1] * 6 + d[1] * 30, u[2] * 6 + d[2] * 30); sc.up.set(...f); if (sc.right !== wide) { sc.left = sc.bottom = -wide; sc.right = sc.top = wide; sc.near = 8; sc.far = 44; sc.updateProjectionMatrix(); }
  hemi.position.set(...u); scene.environmentRotation.setFromQuaternion(Q.setFromUnitVectors(UP, UU.set(...u))); heaven.update(t, u, mir.phase === 'end' && mode === 'game' ? 0.3 : 1, cam.position);
}
const Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), UU = new T.Vector3();

// ---------- Bucle ----------
let last = now(), slow = 0, retry = 6, frames = 0, sum = 0, hudAt = 0, tickS = 99;
function frame() {
  requestAnimationFrame(frame); const t = now(); let dt = Math.min(0.1, t - last); const real = t - last; last = t;
  if (set.qual === 'auto' && !document.hidden && real < 0.5) { sum += real; if (++frames === 45) { const ms = sum / 45 * 1000; frames = sum = 0; if (ms > 21 && pr > 0.65) { pr = Math.max(0.65, pr * 0.85); size(); } else if (ms > 19) slow = 0; else if (pr < top && ++slow > (ms < 12 ? 3 : retry)) { slow = 0; retry = Math.min(200, retry * 2); pr = Math.min(top, pr * 1.12); size(); } } }
  if (stop > 0) { stop -= dt; dt *= 0.15; } // golpe seco al salpicar
  mir.sample(t, ses?.host ? 0.05 : 0.11); drive(dt); if (mir.me && mode === 'game') { mir.me.p = me.p; mir.me.f = me.f; }
  for (let k = hops.length; k--;) if (t > hops[k].at) { const h = hops.splice(k, 1)[0]; drops.get(h.id)?.kick(h.v); }
  const lead = mir.ranking()[0], eye = cam.position.toArray(), party = mir.phase === 'end'; let i = 0; planet.near.forEach(n => (n.w = 0));
  for (const p of mir.players.values()) {
    const d = drops.get(p.id); if (!d) continue; const own = p.id === mir.id; let fl = p.fl; if (own) fl = (fl & ~3) | (me.dash > 0 ? 1 : 0) | (me.splat ? 2 : 0);
    const moved = p.was ? angle(p.was, p.p) / Math.max(dt, 0.001) / 0.56 : 0; p.was = p.p; p.spd = (p.spd || 0) + (Math.min(3, moved) - (p.spd || 0)) * Math.min(1, dt * 12);
    p.tile = sphere.nearest(p.p, p.tile || 0); const idle = mode === 'game' && mir.phase === 'ready'; let mood = null, look = null, best = 0.5; for (const q of mir.players.values()) if (q !== p) { const a = angle(p.p, q.p); if (!(q.fl & FL.splat) && a < 0.75 && dot(q.f, p.p) > Math.cos(1.1) * a) { if ((q.id === mir.id ? me.dash > 0 : q.fl & FL.dash) || (q.fl & FL.wide && a < 0.4)) mood = 'miedo'; } if (!mood && a < 0.42 && dot(p.f, q.p) > a * 0.6 && !(q.fl & FL.splat)) mood = 'pillo'; if (a < best) { best = a; look = norm([0, 1, 2].map(k => q.p[k] - p.p[k])); } } if (mode === 'game' && (mir.phase === 'ready' || party)) look = norm(cam.position.toArray().map((v, k) => v - p.p[k] * R));
    if (party && mode === 'game') fl &= ~3; d.update({ p: p.p, f: party && p === lead && mode === 'game' ? tangent(p.p, cam.position.toArray()) : p.f, fl, speed: own ? me.speed : p.spd, look, scale: party && mode === 'game' ? (p === lead ? 2.7 : 1.4) : mode === 'menu' ? 1.35 : 1, party: party && p === lead, leader: p === lead && mir.count[p.c + 1] > 30, idle, mood, air: mir.world.hole[p.tile], eye }, dt, t);
    if (i < 8) planet.near[i++].set(p.p[0] * R, p.p[1] * R, p.p[2] * R, 1);
    if (fl & FL.turbo && Math.random() < 0.4) fx.one(p.p, R + 0.25, [0, 1, 2].map(k => p.p[k] * 2.5 - p.f[k] * 2), 0.1, WHITE, 0.7); if (!own && fl & FL.dash && Math.random() < 0.6) fx.one(p.p, R + 0.3, [0, 1, 2].map(k => p.p[k] * 2 - p.f[k] * 5), 0.12, COL[p.c], 1);
  }
  for (let k = popAt.length; k--;) if (t > popAt[k].at) { const q = popAt.splice(k, 1)[0]; fx.burst(sphere.dirs[q.tile], COL[q.c], 2, 4.5, 0.11); }
  if (party && mode === 'game' && !calm.matches && Math.random() < dt * 9) fx.confetti(norm(cam.position.toArray()));
  camera(dt, t); promise(t); cam.updateMatrixWorld(); planet.cull(cam); planet.u.uEye.value.copy(cam.position); planet.u.uMe.value.set(...me.p.map(v => v * (R + 0.6)), mode === 'game' && !party ? 1 : 0); planet.update(t, dt); fx.update(dt, t, cam.position); gl.render(scene, cam);
  if (mode === 'game') {
    hud.labels(mir, cam, me); hud.dash(1 - clamp(me.cd / DASH_CD, 0, 1));
    const s = Math.ceil(mir.left); if (s !== tickS) { if (mir.phase === 'ready' && s <= 3 && s > 0) { hud.count(s); sound('tick'); } if (mir.phase === 'play' && s <= 10 && s > 0) sound('last'); if (mir.phase === 'play' && tickS > 30 && s === 30) { hud.word('Últimos 30 segundos'); snd.setTense(true); } tickS = s; }
    if (t > hudAt) { hudAt = t + 0.12; hud.board(mir); hud.map(mir, focus, me.p, planet.vis); hud.powers(mir.me?.fl || 0); }
  }
  hud.draw(dt);
}

// ---------- Interfaz ----------
function pause(on) { if (mode === 'game') { paused = on; if (ses?.match && !ses.online) ses.match.paused = on; $('setTitle').textContent = on ? 'Pausa' : 'Ajustes'; $('setNote').textContent = ses?.online ? 'La ronda sigue sin ti: tu gota espera quieta.' : 'El planeta espera.'; } else { $('setTitle').textContent = 'Ajustes'; $('setNote').textContent = ''; } $('bExit').hidden = mode !== 'game'; $('bResume').textContent = mode === 'game' ? 'Seguir' : 'Listo'; hud.veil(on ? 'dSet' : null); }
const link = () => location.origin + location.pathname + (new URLSearchParams(location.search).has('broker') ? location.search : '') + '#' + ses.code;
async function copy(b) { let ok = true; try { await navigator.clipboard.writeText(link()); } catch { const a = document.createElement('textarea'); a.value = link(); document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); } hud.toast(ok ? 'Enlace copiado. Pásalo a quien quieras.' : link()); }
const paintUi = () => { hud.color(set.c); hud.colors(set.c, c => { set.c = c; save(); paintUi(); snd.unlock(); snd.play('ui'); }); };
$('name').value = set.name; $('name').oninput = e => { set.name = e.target.value.slice(0, 14); save(); };
$('bPlay').onclick = () => connect(() => net.quickMatch(who()), 'Buscamos una partida abierta. Si no hay, abrimos una.', noNet);
$('bSolo').onclick = () => { snd.unlock(); busy++; solo(); };
$('bCreate').onclick = async () => { const s = await connect(() => net.createRoom(net.newCode(), who()), 'Abriendo tu sala.', noNet); if (s?.code) { history.replaceState(null, '', location.pathname + location.search + '#' + s.code); $('roomCode').textContent = s.code; hud.veil('dRoom'); if (s.match) s.match.paused = true; guests(); } };
const guests = () => { const l = [...mir.players.values()].filter(p => !p.bot && p.id !== mir.id).map(p => p.name); $('roomWho').textContent = l.length ? (l.length > 1 ? 'Ya llegaron ' : 'Ya llegó ') + l.join(', ') + '.' : 'Todavía no llega nadie. Puedes empezar igual: entran cuando quieran.'; };
$('bWorld').onclick = () => { if (mode !== 'menu') return; const m = ses.match; m.restart(); m.left = 0.4; };
$('bAgain').onclick = () => { $('bAgain').disabled = true; ses?.send({ t: 'r' }); };
hud.faces(i => (input.emo = i));
$('bBegin').onclick = () => { snd.unlock(); hud.veil(null); if (ses?.match) { ses.match.paused = false; ses.match.restart(false); } };
$('bCopy').onclick = $('chip').onclick = () => copy();
$('bCode').onclick = () => { snd.unlock(); hud.veil('dCode'); $('codeErr').textContent = ''; $('code').focus(); };
const enterCode = code => connect(() => net.joinCode(code, who()), 'Tocando la puerta de la sala ' + code + '.', why => { hud.veil('dCode'); $('code').value = code; $('codeErr').textContent = { llena: 'Esa sala ya tiene ocho gotas.', nadie: 'Nadie tiene abierta la sala ' + code + '. Revisa el código o crea una nueva.', 'sin-red': 'No hay conexión con el intermediario. Puedes jugar con bots mientras tanto.' }[why] || 'La sala no respondió. Prueba otra vez.'; });
$('fCode').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); if (!net.validCode(c)) { $('codeErr').textContent = 'Son cinco letras o números, sin 0, 1, I ni O.'; return; } enterCode(c); };
$('bCancel').onclick = () => { busy++; hud.veil(null); }; $('bHow').onclick = () => hud.veil('dHow'); $('bSet').onclick = () => pause(true); $('bPause').onclick = () => pause(true); $('bExit').onclick = $('bLeave').onclick = () => { hud.veil(null); menu(); };
document.querySelectorAll('.close').forEach(b => (b.onclick = () => (b.id === 'bResume' ? pause(false) : hud.veil(null))));
document.addEventListener('click', e => { if (e.target.closest?.('button')) { snd.unlock(); snd.play('ui'); if (mode === 'game' && $('veil').hidden && $('result').hidden) document.activeElement?.blur?.(); } }); // el foco no se queda en un botón: Espacio es para embestir
for (const [id, k] of [['vol', 'vol'], ['mus', 'mus']]) { $(id).value = set[k]; $(id).oninput = e => { set[k] = +e.target.value; save(); snd.setVolume(set.vol); snd.setMusic(set.mus); }; }
$('shake').checked = set.shake; $('shake').onchange = e => { set.shake = e.target.checked; save(); }; $('qual').value = set.qual; $('qual').onchange = e => { set.qual = e.target.value; save(); quality(); };
addEventListener('keydown', e => { if (e.code === 'Escape' || (e.code === 'KeyP' && mode === 'game' && e.target.tagName !== 'INPUT')) { if (mode === 'game' && !$('dRoom').hidden && !$('veil').hidden) return; if (!$('veil').hidden) { if (!$('dWait').hidden) busy++; paused ? pause(false) : hud.veil(null); } else if (mode === 'game') pause(true); } });
addEventListener('resize', size); snd.setVolume(set.vol); snd.setMusic(set.mus);
if (location.hostname === 'localhost') window.planetinta = { get mir() { return mir; }, get ses() { return ses; }, me, set, focus, get mode() { return mode; }, get bet() { return bet; }, gl, planet, drops, rig, cam };
paintUi(); hud.keys(); quality(); const code = location.hash.slice(1).toUpperCase(); menu(); rig.snap = true;
if (net.validCode(code)) { history.replaceState(null, '', location.pathname + location.search + '#' + code); requestAnimationFrame(() => setTimeout(() => enterCode(code), 50)); } // primero se dibuja: preparar la escena en un equipo lento gastaría la espera de la conexión
frame(); document.body.classList.add('on');
