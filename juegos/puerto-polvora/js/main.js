import * as T from 'three';
import { theWorld } from './world.js';
import { MAPS } from './maps.js';
import { WEAPONS, MAX_ROCKETS, dirOf, spreadDir, pelletDir, rayPlayer, splashDamage, falloff, heightOf, toSegment } from './weapons.js';
import { knock, cleanName, LEVELS } from './match.js';
import { buildScene } from './scene.js';
import { Actor, buildGun, TINTS } from './actors.js';
import { FX } from './fx.js';
import * as audio from './audio.js';
import { localSession, openCode, quickMatch, newCode, validCode } from './net.js';
import { Coach } from './coach.js';
import { ICONS2, NADES, NADE_WAIT, GRENADE, DROP } from './arsenal.js';
import { Volley, poseGun, buildThrow } from './arsenal3d.js';
import { MODES, TEAMS, armsOf, zonesOf } from './modes.js';
import { SALAR } from './salar.js';
import { Carros, seatPos } from './carros.js';
import { TURRET, W_TURRET, W_RAM, W_WRECK, CAR_HP, TOP } from './vehicles.js';
import { EventView } from './events-view.js';
import { KINDS } from './events.js';

const $ = id => document.getElementById(id), body = document.body.classList;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
body.toggle('touch', touch);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = { get(k, d) { try { return localStorage.getItem('pp-' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('pp-' + k, v); } catch {} } };
const cfg = { sens: +store.get('sens', 1) || 1, vol: +store.get('vol', 0.6), mus: +store.get('mus', 0.5), aid: store.get('aid', '1') === '1', ev: store.get('ev', '1') === '1', map: clamp(Math.round(+store.get('map', -1)) || 0, -1, MAPS.length - 1), mode: clamp(Math.round(+store.get('mode', 0)) || 0, -1, MODES.length - 1), bots: clamp(Math.round(+store.get('bots', 1)) || 0, 0, LEVELS.length - 1), foes: clamp(Math.round(+store.get('foes', 5)) || 0, 0, 11) };
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;

// Siluetas para el HUD, en un lienzo de 74x24
const ICONS = ['M0 9h7l3-4h32v2h9v-1h21v3H51v2H40l-2 3h-3l3 9h-6l-4-9h-5l-3 7h-5l2-7h-6L0 16z', 'M0 9h8l4-3h26V4h36v5H60v3H40v-2h-9l-4 3h-5l-2 6h-5l1-6H8L0 17z', 'M0 10h9l3-3h8V5h-3V1h20v4h-4v2h13v1h28v2H44v2H27l-2 3h-3l-1 6h-5l1-7h-5L0 16z', 'M0 6h5l3-2h48l5-3 13 6-13 6-5-2H36l-1 9h-5V11h-7l-2 9h-5l1-9H5l-5 2z', ...ICONS2];
ICONS[W_TURRET] = 'M0 12h16V6h12v3h30V7h4v2h12v3H62v2h-4v-2H30l6 10h-5l-6-8-6 8h-5l6-10H0z'; ICONS[W_RAM] = 'M8 14 14 6h22l8 5h18l4 3v4h-6a6 6 0 0 0-12 0H28a6 6 0 0 0-12 0H8z'; ICONS[W_WRECK] = 'm37 0 4 7 9-4-3 7 12 1-10 4 6 7-11-3-3 5-5-5-10 4 4-8-12-2 11-3-5-7 10 4z';
const icon = i => `<svg viewBox="0 0 74 24" aria-hidden="true"><path d="${ICONS[i]}"/></svg>`;
$('slots').innerHTML = WEAPONS.map((w, i) => `<li data-i="${i}" aria-label="${w.name}"><span>${i + 1} ${w.name}</span>${icon(i)}</li>`).join(''); $('nadei').innerHTML = $('tnadei').innerHTML = icon(GRENADE);

// ---------- Escena ----------
const renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92; renderer.autoClear = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(78, 1, 0.08, 900); cam.rotation.order = 'YXZ';
let world = theWorld(), stage = null, mapId = -1, items = []; const stages = [], fx = new FX(scene, world), carros = new Carros(scene, fx);
let ratio = Math.min(devicePixelRatio || 1, 1.75), slowFrames = 0, frames = 0; renderer.shadowMap.autoUpdate = false;
const vscene = new T.Scene(), vcam = new T.PerspectiveCamera(58, 1, 0.01, 10);
const vkey = new T.DirectionalLight(0xffdcae, 3.2), vfill = new T.HemisphereLight(0xc4e4f0, 0xa87f58, 1.9); vkey.position.set(-1, 2, 1.4); vscene.add(vkey, vfill);
const rig = new T.Group(); vscene.add(rig);
const sleeve = new T.MeshStandardMaterial({ roughness: 0.75 }), glove = new T.MeshStandardMaterial({ color: 0xe0a57e, roughness: 0.7 });
const guns = WEAPONS.map((_, i) => {
  const g = buildGun(i), hand = (x, y, z, rx, ry) => { const a = new T.Group(); const s = new T.Mesh(new T.BoxGeometry(0.095, 0.095, 0.34), sleeve), h = new T.Mesh(new T.BoxGeometry(0.078, 0.085, 0.11), glove); s.position.z = 0.24; h.position.z = 0.02; a.add(s, h); a.position.set(x, y, z); a.rotation.set(rx, ry, 0); g.add(a); return a; };
  hand(0.005, -0.06, 0.05, 0.55, 0.25); const L = g.userData.left = hand(...(g.userData.hand || [-0.02, i === 3 ? -0.05 : -0.01, i === 3 ? -0.34 : -0.42, 0.5, -0.55]));
  g.userData.leftAt = L.position.clone(); g.scale.setScalar(0.8); g.visible = false; rig.add(g); return g;
});
const toss = buildThrow(sleeve, glove); rig.add(toss);
const vflash = new T.Sprite(fx.flashMat.clone()); vflash.visible = false; vscene.add(vflash);
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = vcam.aspect = w / h; cam.updateProjectionMatrix(); vcam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// Arpones y granadas en vuelo
const volley = new Volley({ scene, fx, world: () => world, foes: () => [...actors].filter(([id]) => !mate(id)), cars: (o, d, t) => carros.ray(o, d, t, myTm), ram(c, p) { ses.send({ t: 'ac', i: c.i, p: [r2(p.x), r2(p.y), r2(p.z)] }); st.hits++; fx.hit(p, 0xffc66a, 6); }, hear: (n, p) => mode === 'play' && audio.play(n, where(p)), hit(v, p, head) { ses.send({ t: 'a', v, p: [r2(p.x), r2(p.y), r2(p.z)], head }); st.hits++; mark(false); audio.play(head ? 'head' : 'hit'); audio.play('tajo'); fx.hit(p, tintOf(who(v)), 12); actors.get(v).flash = 1; } });
const makeItems = (world, scene) => world.pickups.map(p => {
  const g = new T.Group(), m = c => new T.MeshStandardMaterial({ color: c, roughness: 0.5 });
  const add = (w, h, d, c, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m(c)); o.position.set(x, y, z); o.castShadow = true; g.add(o); };
  if (p.type === 'hp') { add(0.56, 0.4, 0.34, 0xf4ead2); add(0.3, 0.1, 0.36, 0xc8402b); add(0.1, 0.3, 0.36, 0xc8402b); add(0.2, 0.06, 0.06, 0x2c3036, 0, 0.24); }
  else { add(0.6, 0.34, 0.4, 0x5d6b45); add(0.62, 0.08, 0.42, 0xf2b632); for (const x of [-0.16, 0, 0.16]) { const r = new T.Mesh(new T.ConeGeometry(0.07, 0.3, 10), m(0xc8402b)); r.position.set(x, 0.3, 0); r.castShadow = true; g.add(r); } }
  const ring = new T.Mesh(new T.RingGeometry(0.62, 0.72, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: p.type === 'hp' ? 0xf4ead2 : 0xf2b632, transparent: true, opacity: 0.75 })); ring.position.set(p.x, p.y + 0.04, p.z); scene.add(ring);
  g.position.set(p.x, p.y + 0.7, p.z); scene.add(g); return { ...p, g, ring, set on(v) { g.visible = ring.visible = !!v; } };
});
// Cada mapa se levanta una sola vez; al cambiar solo se muestra otro
function setMap(i) {
  if (i === mapId) return; mapId = i; world = theWorld(i);
  if (!stages[i]) { stages[i] = buildScene(world, scene); stages[i].items = makeItems(world, stages[i].root); }
  stages.forEach((s, k) => (s.root.visible = k === i)); stage = stages[i]; items = stage.items; scene.fog = stage.fog; fx.setWorld(world); volley.clear(); evs.setMap(world, stage);
  renderer.toneMappingExposure = stage.exposure; vkey.color.set(stage.key[0]); vkey.intensity = stage.key[1]; vfill.color.set(stage.fill[0]); vfill.intensity = stage.fill[1]; renderer.shadowMap.needsUpdate = true;
}

// Eventos de mapa: el dibujo, el aviso y la palanca. Las reglas están en events.js
const evs = new EventView({ scene, fx, renderer, hud: $('hud'), calm, touch, note: (a, b) => note(a, b), send: m => ses.send(m), sound: (n, p) => { if (mode === 'play') audio.play(n, p && where(p)); }, boom: p => { fx.boom(p); if (mode === 'play') audio.play('boom', where(p)); boomShake(p); }, shake: (p, k) => { shake = Math.min(1, shake + k * Math.max(0, 1 - cam.position.distanceTo(p) / 22)); }, supply: () => { ammo = WEAPONS.map(x => x.mag); rockets = MAX_ROCKETS; if (G().nades) nades = NADES; reload = 0; audio.play('item'); note('Suministros', G().nades ? 'Vida, munición, cohetes y granadas' : 'Vida y munición'); } });

// ---------- Estado ----------
const mapName = i => (i === SALAR ? 'El Salar' : MAPS[i].name), turn = a => Math.atan2(Math.sin(a), Math.cos(a));
let md = 0, nextMd = 0, sc = [0, 0], myTm = -1, allowed = WEAPONS.map((_, i) => i), heat = 0, hot = false, gunT = 0, lookAt = -9, doll = null, readyUse = null; // modo, marcador por equipos y ametralladora
let nextMap = 0, shieldT = 0, jitter = 0, lag = 0.1, ses = null, mode = 'menu', actors = new Map(), roster = [], myId = 0, clock = null, phase = 'play', left = 240, retry = null, nameNow = '';
const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: true, sliding: 0, slideLock: 0 };
let yaw = 0, pitch = 0, hp = 100, alive = false, life = 0, w = 0, ammo, rockets, cool = 0, reload = 0, ads = 0, bloom = 0, recoil = 0, kickP = 0, eyeY = 1.6, drawT = 0, killer = 0, deadAt = 0, sendT = 0, shake = 0, bobT = 0, swayX = 0, swayY = 0, multi = 0, multiAt = -9, roll = 0, punch = 0, loads = 0, pumpT = 0, foe = false, trophy = null, fiestaT = 0, endAt = 0, asked = false, now = 0, hurtA = 0, stepT = 0, lastW = 1, nades = NADES, nadeT = 0, tossT = 0, slash = 0, slashT = 0, lungeT = 0, cutting = false;
const keys = new Set(), ctl = { fire: false, ads: false, jump: false, slide: false, mx: 0, my: 0, tapped: false };
const paused = () => body.contains('paused'), held = () => paused() || body.contains('click');
let st; const fresh = () => (st = { shots: 0, hits: 0, heads: 0, dmg: 0, best: 0, by: Array(9).fill(0), from: left }); fresh();
const G = () => MODES[md], tintOf = p => (G().teams && p.tm >= 0 ? TEAMS[p.tm].color : TINTS[p.c % TINTS.length]), mate = id => { const p = roster.find(q => q.id === id); return !!p && p.tm >= 0 && p.tm === myTm; };
const refill = () => { ammo = WEAPONS.map(x => x.mag); rockets = 3; nades = G().nades ? NADES : 0; nadeT = slashT = 0; cutting = false; }; refill();

const coach = new Coach($('coach'), { touch, sound: () => audio.play('ok'), finished: () => store.set('tut', '1') });
function useSession(s, m) {
  ses?.close(); carros.clear(); myTm = -1; for (const a of actors.values()) a.dispose(); actors.clear(); fx.rockets.slice().forEach(r => fx.drop(r)); volley.clear();
  ses = s; mode = m; clock = null; jitter = 0; lag = 0.1; roster = []; myId = 0; phase = 'play'; alive = false; items.forEach(i => (i.on = true)); $('feed').replaceChildren();
  evs.reset(); s.onmsg = onmsg; s.start();
  body.toggle('menu', m === 'menu'); body.toggle('play', m === 'play'); body.remove('over', 'scores', 'paused', 'ads', 'scoped', 'relay', 'fin', 'click', 'riding', 'gunner'); podium(null); fresh(); coach.stop(); note('');
}
// Cambia de modo: objetivos, armas permitidas y gravedad
function setMode(i, s = [0, 0]) { md = i; sc = s; carros.setup(world, G(), G().zones ? zonesOf(world) : []); me.grav = G().grav; body.toggle('nonades', !G().nades); doll?.dispose(); doll = null; body.toggle('teams', !!G().teams); body.remove('riding', 'gunner'); kit(); }
function kit() { // armas que tocan ahora
  const k = who(myId).k || 0; allowed = armsOf(G(), k); [...$('slots').children].forEach((e, n) => (e.hidden = !allowed.includes(n))); if (!allowed.includes(w)) { const n = allowed[0]; ammo[n] = WEAPONS[n].mag; w = n; lastW = n; arm(n, true); if (mode === 'play' && alive) audio.play('swap'); }
}
function intro(sub) { const t = G().teams && myTm >= 0 ? `Vas con los ${TEAMS[myTm].name} ${TEAMS[myTm].mark}. ` : ''; note(G().name, sub || t + G().line, 3600); }
function menu(msg = '') { cancel(); const i = Math.max(0, cfg.mode); setMap(MODES[i].map ?? (cfg.map < 0 ? 0 : cfg.map)); useSession(localSession(null, { size: 8, map: mapId, rotate: false, mode: i }), 'menu'); setMode(i); setRoster(ses.match.roster()); $('status').textContent = msg; document.exitPointerLock?.(); }

function setRoster(list) {
  if (mode === 'play' && roster.length) { for (const p of list) if (!p.bot && p.id !== myId && !roster.some(q => q.id === p.id)) says(`Llegó ${p.name}`); for (const q of roster) if (!q.bot && q.id !== myId && !list.some(p => p.id === q.id)) says(`Se fue ${q.name}`); }
  roster = list; myTm = list.find(p => p.id === myId)?.tm ?? -1; const ids = new Set(list.map(p => p.id));
  for (const [id, a] of actors) if (!ids.has(id) || a.tint !== tintOf(who(id))) { a.dispose(); actors.delete(id); }
  for (const p of list) if (p.id !== myId && !actors.has(p.id)) { const a = new Actor(G().teams ? { ...p, tint: tintOf(p), mark: TEAMS[p.tm]?.mark } : p, scene); if (mate(p.id)) a.tag.material.depthTest = false; actors.set(p.id, a); } // el nombre de los compañeros se ve a través de los muros
  const mine = list.find(p => p.id === myId); if (mine) sleeve.color.set(tintOf(mine)); kit();
  drawBoard(); $('room').hidden = !(mode === 'play' && ses?.code && list.filter(p => !p.bot).length < 2);
}
function says(t) { const li = document.createElement('li'); li.textContent = t; $('feed').prepend(li); setTimeout(() => li.remove(), 6000); }
const who = id => roster.find(p => p.id === id) || { name: '¿?', c: 0 };

function onmsg(m) {
  switch (m.t) {
    case 'hi': setMap(m.map); myId = m.id; myTm = m.roster.find(p => p.id === m.id).tm; setMode(m.md, m.sc); phase = m.phase; left = m.left; m.items.forEach((v, i) => items[i] && (items[i].on = v)); setRoster(m.roster); fresh(); if (phase === 'end') endRound(); break;
    case 'roster': setRoster(m.roster); break;
    case 'spawn':
      if (m.id === myId) { Object.assign(me, { x: m.x, y: m.y, z: m.z, vx: 0, vy: 0, vz: 0, ground: true, sliding: 0, slideLock: 0 }); yaw = m.yaw; pitch = 0; life = m.life; hp = 100; alive = true; eyeY = m.y + 1.6; refill(); reload = cool = 0; killer = 0; shieldT = 2.5; heat = 0; hot = false; carros.release(); body.remove('over'); arm(w, true); }
      else actors.get(m.id)?.spawn(m); break;
    case 'w': {
      left = m.left; sc = m.sc; if (clock === null || Math.abs(m.at - clock) > 0.6) clock = m.at; else { const e = clock - m.at; jitter = Math.max(jitter * 0.99, e); lag += (clamp(0.075 + jitter * 1.3, 0.085, 0.26) - lag) * 0.06; clock -= e * 0.08; } // con una red irregular se dibuja un poco más atrás para que nadie vaya a tirones
      for (const s of m.p) { if (s[0] === myId) { if (s[9] === life) hp = s[8]; continue; } const a = actors.get(s[0]); if (!a) continue; if (a.life !== s[9]) a.spawn({ x: s[1], y: s[2], z: s[3], yaw: s[4], life: s[9] }); if (a.alive) a.push(m.at, s); }
      carros.sync(m, myId, alive); break;
    }
    case 'f': if (m.id !== myId) remoteFire(m); break;
    case 'ev': evs.recv(m, ses.host, myId); break;
    case 'fix': if (m.life === life && alive && carros.release() === undefined) Object.assign(me, { x: m.s[0], y: m.s[1], z: m.s[2], vx: 0, vz: 0 }); break;
    case 'ready': $('againn').textContent = m.of > 1 ? `${m.n} de ${m.of} listos` : ''; break;
    case 'vfix': carros.fix(m); break;
    case 'cd': { const c = carros.list[m.i]; if (!c) break; if (m.by === myId) { mark(false); audio.play('hit'); st.dmg += m.d; pop(tmp.set(c.cur.x, c.cur.y + 1.7, c.cur.z), m.d); } else if (carros.mine?.c === c) { shake = Math.min(1, shake + 0.12); hurtA = Math.min(1, hurtA + 0.08); if (mode === 'play') audio.play('ping'); } break; }
    case 'cx': { const p = new T.Vector3(m.p[0], m.p[1] + 0.8, m.p[2]); blast(p, 0); fx.boom(p.clone().setY(p.y + 1.2)); fx.confetti(p, new T.Color(TEAMS[carros.list[m.i]?.tm ?? 0].color)); if (m.by === myId && mode === 'play') says('Destruiste un todoterreno'); break; }
    case 'say': said(m); break;
    case 'x': if (m.id !== myId) blast(new T.Vector3(...m.p), m.id); break;
    case 'g': if (m.id !== myId) { const p = new T.Vector3(...m.o); volley.nade(m.id, p, { x: m.d[0], y: m.d[1], z: m.d[2] }); if (mode === 'play') audio.play('lanza', where(p)); } break;
    case 'gx': { const p = new T.Vector3(...m.p); volley.boom(m.id); fx.boom(p); if (mode === 'play') audio.play('boom', where(p)); boomShake(p); break; }
    case 'dmg': damaged(m); break;
    case 'kill': killed(m); break;
    case 'item': if (!items[m.i]) break; items[m.i].on = m.on; if (!m.on && m.id === myId) { audio.play('item'); if (items[m.i].type === 'rk') { rockets = Math.min(MAX_ROCKETS, rockets + 3); nades = G().nades ? NADES : 0; G().inf ? note('Granadas al completo') : note('+3 cohetes', nades ? 'y granadas al completo' : ''); } else note('+50 de vida'); } break;
    case 'phase': phase = m.phase; left = m.left; if (phase === 'play') { setMap(m.map); myTm = m.roster.find(p => p.id === myId)?.tm ?? -1; roster = roster.map(p => ({ ...p, k: 0 })); setMode(m.md, m.sc); } else { nextMap = m.map; nextMd = m.md; sc = m.sc; carros.release(); setTimeout(() => theWorld(m.map), 1500); } setRoster(m.roster); if (phase === 'end') endRound(); else { body.remove('scores', 'fin'); podium(null); fresh(); m.items?.forEach((v, i) => items[i] && (items[i].on = v)); if (mode === 'play') { m.who && m.who !== myId ? note('¡A pelear!', `Llegó ${who(m.who).name}, ronda nueva`) : intro(); audio.play('ok'); } } break;
  }
}

const tmp = new T.Vector3(), tmp2 = new T.Vector3(), right = new T.Vector3();
function where(p) { right.set(1, 0, 0).applyQuaternion(cam.quaternion); tmp2.copy(p).sub(cam.position); const dist = tmp2.length(); return { dist, pan: dist > 0.5 ? tmp2.dot(right) / dist * 0.9 : 0 }; }
const boomShake = p => { shake = Math.min(1, shake + Math.max(0, 1 - cam.position.distanceTo(p) / 18)); };
function said(m) { // avisos de los objetivos
  if (mode !== 'play') return; const us = m.tm === myTm, L = 'ABC'[m.i], [t, s] = m.k === 'zona' ? [us ? `Zona ${L} tomada` : `Perdieron la zona ${L}`, ''] : m.k === 'carga' ? [us ? '¡Tenemos la carga!' : `Los ${TEAMS[m.tm]?.name} tienen la carga`, us ? 'A la base con ella' : 'Hay que pararlos'] : m.k === 'entrega' ? [us ? '¡Carga entregada!' : `Entregaron los ${TEAMS[m.tm]?.name}`, ''] : ['Llegó otra carga', 'Sigue la columna amarilla'];
  if (m.k === 'zona' && !us && !roster.length) return; note(t, s); audio.play(m.k === 'nueva' ? 'ok' : us ? 'point' : 'lost');
}
function blast(p, id) { fx.explode(id, p); if (mode === 'play') audio.play('boom', where(p)); boomShake(p); }

function remoteFire(m) {
  const a = actors.get(m.id); if (!a || !a.root.visible) return;
  if (m.w === W_TURRET) { const from = carros.muzzle(m.id, new T.Vector3()), p = new T.Vector3(...m.e[0]); if (!from) return; fx.flash(from, 0.9); fx.tracer(from, p); surface(from, p); if (mode === 'play') { audio.play('shot20', where(from)); if (alive && toSegment(cam.position, from, p) < 1.6 && from.distanceTo(cam.position) > 5) audio.play('whiz', where(from)); } return; }
  a.w = m.w; a.root.updateMatrixWorld(true); const from = a.muzzle(new T.Vector3()); a.rec = 1; a.shieldT = 0;
  if (m.w === 7) { a.rec = 3.2; if (mode === 'play') audio.play('corte', where(from)); return; }
  if (m.w === 6) { const d = m.e[0]; if (mode === 'play') audio.play('shot6', where(from)); volley.bolt(m.id, { x: a.pos.x, y: a.pos.y + (a.fl & 1 ? 0.95 : 1.6), z: a.pos.z }, from, { x: d[0], y: d[1], z: d[2] }); return; }
  fx.flash(from, m.w === 0 || m.w === 5 ? 0.7 : 1.2);
  if (mode === 'play') audio.play('shot' + m.w, where(from));
  if (m.w === 3) { const d = m.e[0]; fx.rocket(m.id, from, { x: d[0], y: d[1], z: d[2] }); return; }
  let near = 9; for (const e of m.e) { const p = new T.Vector3(...e); fx.tracer(from, p); surface(from, p); near = Math.min(near, toSegment(cam.position, from, p)); if (mode === 'play' && Math.random() < 0.4 / m.e.length && p.distanceTo(cam.position) < 14) audio.play('ping', where(p)); }
  if (mode === 'play' && alive && near < 1.6 && from.distanceTo(cam.position) > 5) audio.play('whiz', where(from)); // bala que pasa rozando
}
function surface(from, p) { tmp.copy(p).sub(from); const l = tmp.length(); tmp.divideScalar(l || 1); const h = world.raycast(from, tmp, l + 0.3); if (h && h.t > l - 0.3) fx.impact(p, h); }

function damaged(m) {
  const a = actors.get(m.v); if (a) a.flash = 1; if (m.w === 6 && m.by !== myId) volley.landed(m.by, a ? a.pos : cam.position); if (m.w === 7 && mode === 'play' && m.by !== myId) audio.play('tajo', where(a ? a.pos : cam.position));
  if (m.v === myId) {
    hp -= m.d; hurtA = Math.min(1, hurtA + m.d / 45); shake = Math.min(1, shake + m.d / 160); audio.play('hurt');
    if (m.k && (m.c || !(m.by === myId && m.w === 3))) { me.vx += m.k[0]; me.vy += m.k[1]; me.vz += m.k[2]; me.ground = false; }
    const by = !m.c && actors.get(m.by); if (by) { const i = document.createElement('i'); i.style.transform = `rotate(${yaw - Math.atan2(me.x - by.pos.x, me.z - by.pos.z)}rad)`; $('dirs').append(i); setTimeout(() => (i.style.opacity = 0), 500); setTimeout(() => i.remove(), 1200); }
  } else if (m.by === myId && a && mode === 'play') {
    st.dmg += m.d; if (m.c) mark(false); else if (m.w === 3) { if (st.boom !== st.shots) { st.boom = st.shots; st.hits++; } mark(false); audio.play('hit'); } else if (m.w === GRENADE) { mark(false); audio.play('hit'); }
    if (m.w >= W_TURRET) { mark(false); audio.play(m.head ? 'head' : 'hit'); } if (m.d < 300) pop(tmp.set(a.pos.x, a.pos.y + 1.9, a.pos.z), m.d, m.head);
  }
}
function pop(p, d, head) { p.project(cam); if (p.z > 1) return; const b = document.createElement('b'); b.textContent = d; if (head) b.className = 'head'; b.style.left = (p.x * 50 + 50 + (Math.random() - 0.5) * 4) + '%'; b.style.top = (50 - p.y * 50) + '%'; $('nums').append(b); setTimeout(() => b.remove(), 700); }
function killed(m) {
  const a = actors.get(m.v), p = a ? a.pos : new T.Vector3(me.x, me.y, me.z); if (a) fx.confetti(p, new T.Color(tintOf(who(m.v)))); if (a) { const k = actors.get(m.by); a.die(m.by === m.v ? null : m.by === myId ? me : k ? k.pos : null); }
  if (mode !== 'play') return;
  const li = document.createElement('li'), s = p => { const e = document.createElement('span'); e.textContent = p.name; if (G().teams) { e.className = 'tm'; e.style.setProperty('--c', tintOf(p)); } return e; };
  if (m.by === myId || m.v === myId) li.className = 'me';
  if (m.by !== m.v) li.append(s(who(m.by))); if (m.c) { const e = document.createElement('em'); e.textContent = TOOL[m.c] || 'evento'; li.append(e); } else li.insertAdjacentHTML('beforeend', icon(ICONS[m.w] ? m.w : 0)); if (m.head) li.insertAdjacentHTML('beforeend', '<em>a la cabeza</em>'); li.append(s(who(m.v)));
  $('feed').prepend(li); while ($('feed').children.length > 5) $('feed').lastChild.remove(); setTimeout(() => li.remove(), 6000);
  if (m.v === myId) { alive = false; killer = m.by; deadAt = now; ctl.fire = false; body.add('over'); body.remove('ads', 'scoped'); audio.play('dead'); carros.release(); $('deadt').textContent = m.c ? DOOM[m.c] || KINDS[m.c].name : m.by === myId ? 'Te volaste solo' : `${m.w === W_RAM ? 'Te atropelló' : m.w === W_WRECK ? 'Te voló el todoterreno' : 'Te eliminó'} ${who(m.by).name}`; $('tip').textContent = TIPS[Math.floor(Math.random() * TIPS.length)]; }
  else if (m.by === myId) {
    multi = now - multiAt < 4 ? multi + 1 : 1; multiAt = now; audio.play('kill'); mark(true); st.best = Math.max(st.best, m.streak); if (st.by[m.w] !== undefined) st.by[m.w]++; if (m.head) st.heads++; punch = calm ? 0 : 1;
    note([`${m.w === W_RAM ? 'Atropellaste' : 'Eliminaste'} a ${who(m.v).name}`, '¡Doble! (•̀ᴗ•́)و', '¡Triple! ᕙ(⇀‸↼‶)ᕗ', '¡El muelle es tuyo! (⌐■_■)'][Math.min(3, multi - 1)], multi > 1 ? `Eliminaste a ${who(m.v).name}` : m.streak >= 5 ? `Racha de ${m.streak}` : '');
  }
}
let noteT; function note(t, sub = '', ms = 1700) { const n = $('note'); n.textContent = t; if (sub) { const s = document.createElement('small'); s.textContent = sub; n.append(s); } n.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => n.classList.remove('on'), ms); }
function mark(kill) { const e = $('mark'); e.className = kill ? 'kill' : ''; e.getAnimations().forEach(x => x.cancel()); e.animate([{ opacity: 1, transform: 'rotate(45deg) scale(1.35)' }, { opacity: 1, transform: 'rotate(45deg) scale(1)', offset: 0.3 }, { opacity: 0, transform: 'rotate(45deg) scale(1)' }], kill ? 420 : 220); }

const winner = () => (sc[0] === sc[1] ? -1 : sc[0] > sc[1] ? 0 : 1);
const ranked = () => { const t = G().teams ? Math.max(0, winner()) : -1; return [...roster].sort((a, b) => (t >= 0 ? (b.tm === t) - (a.tm === t) : 0) || b.k - a.k || a.d - b.d); };
function drawBoard() {
  const l = ranked();
  $('rows').replaceChildren(...l.map(p => { const tr = document.createElement('tr'); if (p.id === myId) tr.className = 'me'; tr.style.setProperty('--c', tintOf(p)); if (G().teams) tr.dataset.t = p.tm; for (const v of [p.name, p.k, p.d]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } if (p.bot) { const s = document.createElement('small'); s.textContent = ' bot'; tr.firstChild.append(s); } return tr; }));
  $('boardm').textContent = G().name; if (G().teams) return; // el marcador por equipos se pinta en cada fotograma
  const i = l.findIndex(p => p.id === myId); if (i >= 0) { $('rank').textContent = G().ladder ? `Arma ${Math.min(G().goal, l[i].k + 1)} de ${G().goal}` : `${i + 1}.º con ${l[i].k}`; const o = l[i ? 0 : 1]; $('lead').textContent = o ? `${o.name} ${o.k}` : ''; }
}
const TOOL = { grua: 'contenedor', tren: 'tren', hielo: 'hielo', andanada: 'cañonazo', temblor: 'temblor' };
const DOOM = { grua: 'Te aplastó un contenedor', tren: 'Te arrolló el tren', hielo: 'Te tragó el agua helada', andanada: 'Te alcanzó la andanada', temblor: 'Te cayó una caja encima' };
const TIPS = ['Un cohete a los pies te hace saltar más alto.', 'Cada baja te devuelve 25 de vida.', 'Deslizarte por una esquina te hace difícil de acertar.', 'Las cajas blancas curan 50 y vuelven a los 18 segundos.', 'Si no te dan en cinco segundos, la vida se recupera sola.', 'La escopeta manda dentro de las bodegas.', 'Disparar te quita el escudo al volver.', 'Correr en zigzag despista a los bots.', 'El francotirador solo es certero con la mira puesta.', 'El corvo por la espalda mata de un tajo.', 'El arpón cae con la distancia: cada raya de la mira son diez metros.', 'Con el subfusil y el corvo se corre más rápido.', 'Una granada rebota: úsala para doblar la esquina antes que tú.', 'Las palancas del mapa cambian la ronda, pero te delatan: mira quién anda cerca.', 'El revólver a la cabeza deja a cualquiera a un suspiro.'];
function podium(p) { // quien gana celebra delante de la cámara; si eres tú, se dibuja tu personaje
  if (trophy) { trophy.a.cheer = false; if (trophy.own) trophy.a.dispose(); trophy = null; } if (!p) return;
  const own = p.id === myId, a = own ? new Actor(G().teams ? { ...p, tint: tintOf(p) } : p, scene) : actors.get(p.id); if (!a) return;
  if (own) { a.w = w; a.fl = 2; a.spawn({ x: me.x, y: alive ? me.y : world.floor(me.x, me.y + 0.1, me.z, 0.4), z: me.z, yaw, life: 0 }); } else if (!a.alive) a.spawn({ x: a.pos.x, y: a.pos.y, z: a.pos.z, yaw: a.yaw, life: a.life });
  a.shieldT = 0; a.cheer = true; trophy = { a, own, yaw0: a.yaw + Math.PI };
}
function nickname(p) { // un apodo según cómo jugaste
  const acc = st.hits / Math.max(1, st.shots);
  return st.best >= 6 ? 'Temporal del norte' : st.heads >= 4 ? 'Peluquería del cerro' : st.by[3] >= 4 ? 'Fuegos artificiales' : st.by[1] >= 4 ? 'Portería del muelle' : st.by[2] >= 4 ? 'Vigía del faro' : st.by[7] >= 3 ? 'Filo de la caleta' : st.by[GRENADE] >= 3 ? 'Lluvia de piñas' : st.by[6] >= 4 ? 'Pesca mayor' : acc > 0.42 && st.shots > 20 ? 'Ojo de gaviota' : p.d >= 10 ? 'Carnada de jaiba' : p.k >= 10 ? 'Capitanía del puerto' : st.shots > 250 && acc < 0.15 ? 'Espantapájaros' : p.k ? 'Marinería de cubierta' : 'Turista con maleta';
}
function endRound() {
  if (mode !== 'play') return; const l = ranked(), p = who(myId), W = winner(), win = G().teams ? W >= 0 && W === myTm : l[0]?.id === myId && p.k > 0, best = +store.get('best', 0) || 0, rec = p.k > best; if (rec) store.set('best', p.k);
  $('boardt').textContent = G().teams ? (W < 0 ? '¡Empate! (・_・)ノ' : win ? `¡Ganan los tuyos, los ${TEAMS[W].name}! ٩(◕‿◕)۶` : `Ganan los ${TEAMS[W].name} (¬‿¬)`) : win ? '¡Mandas en esta ronda! ٩(◕‿◕)۶' : `Gana ${l[0]?.name ?? ''} (¬‿¬)`;
  $('nick').textContent = nickname(p); const cells = [[st.shots ? Math.round(100 * Math.min(1, st.hits / st.shots)) + ' %' : '0 %', 'puntería'], [st.heads, 'a la cabeza'], [st.best, 'mejor racha'], [Math.round(st.dmg), 'daño']];
  $('nums2').replaceChildren(...cells.map(([v, t]) => { const d = document.createElement('div'), b = document.createElement('strong'), s = document.createElement('span'); b.textContent = v; s.textContent = t; d.append(b, s); return d; }));
  $('record').textContent = rec && p.k ? `¡Récord propio: ${p.k} ${p.k === 1 ? 'baja' : 'bajas'}! (ﾉ◕ヮ◕)ﾉ` : best ? `Tu récord: ${best} ${best === 1 ? 'baja' : 'bajas'}` : '';
  asked = false; endAt = performance.now(); $('again').disabled = false; $('againt').textContent = 'Revancha ya'; $('againn').textContent = '';
  body.add('scores', 'fin'); body.remove('ads', 'scoped', 'over', 'riding', 'gunner'); ctl.fire = false; carros.release(); audio.play('end'); podium(l[0]);
}
function again() { if (phase !== 'end' || asked || mode !== 'play' || performance.now() - endAt < 900) return; asked = true; $('again').disabled = true; $('againt').textContent = 'Esperando a los demás'; ses.send({ t: 'go' }); audio.play('ok'); }

// ---------- Armas propias ----------
let slotsT = 0; // la lista entera se ve unos segundos al cambiar; después queda solo el arma en mano
function arm(i, quiet) { if (!WEAPONS[i] || !allowed.includes(i)) return; if (i !== w) { lastW = w; cutting = false; slashT = 0; if (coach.s && !quiet) coach.s.swaps++; } else if (!quiet) return; w = i; pumpT = 0; $('cross').dataset.w = i; reload = 0; drawT = 0.28; cool = Math.max(cool, 0.22); if (!quiet) audio.play('swap'); [...$('slots').children].forEach((e, k) => e.classList.toggle('on', k === i)); $('slots').classList.add('show'); clearTimeout(slotsT); slotsT = setTimeout(() => $('slots').classList.remove('show'), 3500); }
const cycle = d => arm(allowed[(allowed.indexOf(w) + d + allowed.length) % allowed.length]);
function startReload() { const W = WEAPONS[w]; if (reload || ammo[w] >= W.mag || W.melee || !alive || (W.rocket && rockets <= 0 && !G().inf)) return; reload = W.reload; loads = 0; audio.play('reload'); }
// Dispersión real del próximo tiro, en radianes: la usan la bala y la mira
function spreadNow() { const W = WEAPONS[w]; return (W.spread + (W.ads - W.spread) * ads) * (w === 1 || W.mob ? 1 : 1 + (Math.hypot(me.vx, me.vz) / 8.2 * 0.5 + (me.ground ? 0 : 0.8)) * (1 - ads * 0.6)) + (w === 1 ? 0 : bloom) * 0.02 * (1 - ads * 0.65); }
const aim = new T.Vector3();
function fire() {
  const W = WEAPONS[w]; if (reload || cool > 0 || phase !== 'play') return;
  if (ammo[w] <= 0) { if (W.rocket && rockets <= 0 && !G().inf) { if (ctl.tapped) { audio.play('empty'); note('Sin cohetes', 'Busca las cajas verdes'); } } else startReload(); ctl.tapped = false; return; }
  if (!W.auto && !ctl.tapped) return; ctl.tapped = false; if (W.melee) return stab(W);
  ammo[w]--; cool = W.delay; recoil = 1;
  const d0 = dirOf(yaw, pitch + kickP), eye = { x: cam.position.x, y: cam.position.y, z: cam.position.z };
  const sp = spreadNow(); st.shots++; shieldT = 0; if (coach.s) coach.s.shots++; roll += (Math.random() < 0.5 ? -1 : 1) * [0.012, 0.05, 0.04, 0.05, 0.035, 0.008, 0.015][w]; punch = calm ? 0 : Math.max(punch, [0.12, 0.8, 0.9, 0.7, 0.6, 0.08, 0.35][w]);
  bloom = Math.min(1, bloom + (W.auto ? 0.13 : 0.4)); kickP += W.kick * (1 - ads * 0.35); yaw += (Math.random() - 0.5) * W.kick * 0.5; if (!calm) shake = Math.min(1, shake + W.kick * 2.4);
  audio.play('shot' + w); if (ammo[w] < W.mag * 0.25 && W.auto) audio.play('empty'); vflash.visible = !W.bolt; vflash.material.opacity = 1; vflash.scale.setScalar([0.42, 0.75, 0.6, 0.7, 0.62, 0.34, 0.1][w]); vflash.material.rotation = Math.random() * 6; fx.light.position.copy(cam.position); fx.light.intensity = W.bolt ? 0 : 18;
  const g = guns[w], tip = tmp.set(0, 0.08, -g.userData.tip); g.localToWorld(tip); vflash.position.copy(tip);
  const from = aim.set(tip.x * 0.9, tip.y * 0.9, tip.z).applyQuaternion(cam.quaternion).add(cam.position).clone();
  if (W.bolt) { volley.bolt(myId, eye, from, d0, true); ses.send({ t: 'f', w, e: [[r3(d0.x), r3(d0.y), r3(d0.z)]] }); cool = 0.3; startReload(); return; } // la recarga marca el ritmo
  if (W.rocket) {
    const start = new T.Vector3(eye.x + d0.x * 0.5, eye.y + d0.y * 0.5 - 0.05, eye.z + d0.z * 0.5), r = fx.rocket(myId, start, d0);
    ses.send({ t: 'f', w, e: [[r3(d0.x), r3(d0.y), r3(d0.z)]] });
    const back = start.clone(), c = new T.Vector3(); fx.puff(from, { x: -d0.x, y: -d0.y, z: -d0.z }, 8, 0.07);
    r.mine = (r, hit) => { // recorre el tramo del fotograma, para no atravesar a nadie si va lento
      const p = r.o.position, L = back.distanceTo(p); let t = hit ? L : -1;
      const hc = carros.ray(back, r.d, L, myTm); if (hc) t = t < 0 ? hc.t : Math.min(t, hc.t);
      for (const [id, a] of actors) if (a.alive && !mate(id)) { const h = heightOf(a.fl & 1); for (const y of [0.35, h * 0.55, h - 0.25]) { c.set(a.pos.x, a.pos.y + y, a.pos.z); if (toSegment(c, back, p) < 0.62) { const k = clamp(tmp.copy(c).sub(back).dot(r.d), 0, L); if (t < 0 || k < t) t = k; } } }
      if (t >= 0) detonate(back.clone().addScaledVector(r.d, t - 0.12)); else back.copy(p);
    };
    return;
  }
  const ends = [], hits = new Map(), cars = new Map();
  for (let i = 0; i < W.pellets; i++) {
    const d = W.pellets > 1 ? pelletDir(d0, sp, i) : spreadDir(d0, sp), wall = world.raycast(eye, d, 150); let t = wall ? wall.t : 150, hit = null, head = false;
    for (const [id, a] of actors) if (a.alive && !mate(id)) { const h = rayPlayer(eye, d, a.pos, a.fl & 1, t); if (h) { t = h.t; hit = id; head = h.head; } }
    const hc = carros.ray(eye, d, t, myTm); if (hc) { t = hc.t; hit = null; cars.set(hc.c.i, (cars.get(hc.c.i) || 0) + W.dmg * falloff(W, t)); }
    const p = new T.Vector3(eye.x + d.x * t, eye.y + d.y * t, eye.z + d.z * t); ends.push([r2(p.x), r2(p.y), r2(p.z)]); if (W.pellets === 1 || i % 2) fx.tracer(from, p);
    if (hit !== null) { const h = hits.get(hit) || { d: 0, head: false }; h.d += W.dmg * (head ? W.head : 1) * falloff(W, t); h.head ||= head; hits.set(hit, h); fx.hit(p, tintOf(who(hit))); actors.get(hit).flash = 1; } else if (hc) fx.hit(p, 0xffc66a, 4); else if (wall) fx.impact(p, wall);
  }
  if (w === 4) fx.puff(from, d0, 5, 0.04); else if (W.auto) fx.shell(from.clone().addScaledVector(tmp.set(d0.x, d0.y, d0.z), -0.4), d0); else { pumpT = w === 1 ? 0.4 : 0.62; fx.puff(from, d0, w === 1 ? 7 : 4, w === 1 ? 0.05 : 0.035); }
  ses.send({ t: 'f', w, e: ends });
  if (hits.size || cars.size) st.hits++; for (const [i, d] of cars) ses.send({ t: 'hc', w, i, d: r2(d) });
  for (const [v, h] of hits) { ses.send({ t: 'h', w, v, d: r2(h.d), head: h.head }); mark(false); audio.play(h.head ? 'head' : 'hit'); }
}
// Corvo: paso adelante y tajo. El golpe cuenta mientras la hoja cruza, no solo en el instante del clic
function stab(W) {
  const s = Math.sin(yaw), c = Math.cos(yaw); cool = W.delay; slash = slashT = 0.36; cutting = true; shieldT = 0; st.shots++; if (coach.s) coach.s.shots++; audio.play('corte'); roll += calm ? 0 : 0.03;
  if (lungeT <= 0 && me.ground) { lungeT = 1.3; me.sliding = 0; me.vx = -s * 12.5; me.vz = -c * 12.5; me.vy = 2.6; me.ground = false; }
  const d = dirOf(yaw, pitch), o = cam.position, h = world.raycast(o, d, W.reach), t = h ? h.t : W.reach; ses.send({ t: 'f', w, e: [[r2(o.x + d.x * t), r2(o.y + d.y * t), r2(o.z + d.z * t)]] });
}
function cut(W) {
  const age = slash - slashT; if (age < 0.05) return; if (age > 0.27) { cutting = false; const d = dirOf(yaw, pitch), h = world.raycast(cam.position, d, 1.9); if (h) { tmp.set(d.x, d.y, d.z).multiplyScalar(h.t).add(cam.position); fx.impact(tmp, h); audio.play('ping', where(tmp)); } return; }
  let best = null, bd = W.reach; for (const [id, a] of actors) if (a.alive && !mate(id)) { const x = a.pos.x - me.x, z = a.pos.z - me.z, l = Math.hypot(x, z), front = (-Math.sin(yaw) * x - Math.cos(yaw) * z) / (l || 1); if (l < bd && front > 0.72 && Math.abs(a.pos.y - me.y) < 1.6 && world.clear(cam.position, { x: a.pos.x, y: a.pos.y + heightOf(a.fl & 1) * 0.6, z: a.pos.z })) { bd = l; best = id; } }
  if (best === null) { const o = cam.position, d = dirOf(yaw, pitch), hc = carros.ray(o, d, W.reach, myTm); if (hc) { cutting = false; st.hits++; ses.send({ t: 'hc', w, i: hc.c.i, d: W.dmg }); fx.hit(tmp.set(d.x, d.y, d.z).multiplyScalar(hc.t).add(o), 0xffc66a, 6); } return; }
  cutting = false; st.hits++; const a = actors.get(best); a.flash = 1; ses.send({ t: 'h', w, v: best, d: W.dmg, head: false }); mark(false); audio.play('tajo'); audio.play('hit'); fx.hit(tmp.set(a.pos.x, a.pos.y + 1.2, a.pos.z), tintOf(who(best)), 12); if (!calm) shake = Math.min(1, shake + 0.25);
}
function throwNade() {
  if (!alive || phase !== 'play' || held() || body.contains('relay') || nadeT > 0 || carros.mine || !G().nades) return; if (nades < 1) { audio.play('empty'); note('Sin granadas', 'Las cajas verdes traen más'); return; }
  nades--; nadeT = NADE_WAIT; tossT = 1; shieldT = 0; if (coach.s) coach.s.nades++; const d = dirOf(yaw, pitch), o = cam.position; audio.play('lanza'); volley.nade(myId, { x: o.x, y: o.y, z: o.z }, d); ses.send({ t: 'g', d: [r3(d.x), r3(d.y), r3(d.z)] });
}
function detonate(p) {
  ses.send({ t: 'x', p: [r2(p.x), r2(p.y), r2(p.z)] }); blast(p, myId);
  if (alive) { const d = splashDamage(world, p, me, me.sliding > 0); if (d) { const k = knock(p, me, d); me.vx += k[0]; me.vy += k[1]; me.vz += k[2]; me.ground = false; } } // el salto con cohete se siente al instante; el daño lo pone el árbitro
}

// ---------- Entrada ----------
let lockN = 0;
function lock() { // si el navegador no lo concede (pasa justo después de Esc), se pide un clic en vez de dejar la mira suelta
  if (touch) return; body.remove('click'); const n = ++lockN, no = () => { if (n === lockN && !document.pointerLockElement && mode === 'play' && !paused()) body.add('click'); }, ask = o => { try { return $('view').requestPointerLock(o); } catch { return null; } };
  ask({ unadjustedMovement: true })?.catch?.(e => (e?.name === 'NotSupportedError' ? ask()?.catch?.(no) : no())); setTimeout(no, 1200);
}
function pause(on) {
  if (mode !== 'play') return; body.toggle('paused', on); if (!on) { lock(); return; }
  body.remove('click'); keys.clear(); ctl.fire = ctl.ads = ctl.jump = ctl.slide = false; $('share').hidden = !ses.code; $('sharec').textContent = ses.code || ''; $('live').hidden = !ses.online; $('evl').hidden = !ses.host; document.exitPointerLock?.();
}
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) body.remove('click'); else if (mode === 'play' && !touch) pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !ses?.online) pause(true); });
addEventListener('mousemove', e => { if (mode !== 'play' || touch || paused() || (!document.pointerLockElement && !e.buttons) || Math.abs(e.movementX) > 500 || Math.abs(e.movementY) > 500) return; look(e.movementX, e.movementY, 0.0021); });
function look(dx, dy, k) { if (!alive || phase === 'end') return; lookAt = now; const z = cam.fov / 78 * (touch && foe && cfg.aid ? 0.55 : 1); if (coach.s) coach.s.turned += Math.abs(dx) * k; yaw -= dx * k * cfg.sens * z; pitch = clamp(pitch - dy * k * cfg.sens * z, -1.52, 1.52); swayX = clamp(swayX + dx * 0.0009, -0.05, 0.05); swayY = clamp(swayY + dy * 0.0009, -0.04, 0.04); }
addEventListener('mousedown', e => { audio.unlock(); if (touch || mode !== 'play' || paused() || e.target.closest('button,input')) return; if (phase === 'end') { if (document.pointerLockElement) again(); else lock(); return; } if (!document.pointerLockElement) { lock(); if (body.contains('click') || e.target.closest('#click')) return; } if (e.button === 0) ctl.fire = ctl.tapped = true; if (e.button === 2) ctl.ads = true; });
addEventListener('mouseup', e => { if (e.button === 0) ctl.fire = false; if (e.button === 2) ctl.ads = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (mode === 'play' && !paused()) cycle(e.deltaY > 0 ? 1 : -1); }, { passive: true });
addEventListener('keydown', e => {
  if (mode !== 'play') return; if (e.code === 'Tab') { e.preventDefault(); if (phase === 'play') { $('boardt').textContent = 'Marcador'; body.add('scores'); } return; }
  if (e.code === 'Escape' && !document.pointerLockElement && !e.repeat) return pause(!paused());
  if (paused()) return; if (phase === 'end' && !e.repeat && /Enter/.test(e.code)) again(); if (e.code === 'KeyL' && ses.code) copy(); if (/^(Space|Arrow|Control)/.test(e.code)) e.preventDefault(); keys.add(e.code);
  if (/^Digit[1-8]$/.test(e.code)) arm(+e.code[5] - 1); if (e.code === 'KeyG' && !e.repeat) throwNade(); if (e.code === 'KeyR') startReload(); if (e.code === 'KeyE' && !e.repeat) use(); if (e.code === 'KeyQ') carros.mine ? ses.send({ t: 'seat' }) : arm(lastW); if (e.code === 'KeyF') evs.use();
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Tab' && phase === 'play') body.remove('scores'); });
addEventListener('blur', () => { keys.clear(); ctl.fire = ctl.ads = false; if (phase === 'play') body.remove('scores'); });
const use = () => { if (alive && phase === 'play' && G().cars && (carros.mine || carros.close(me, myTm))) ses.send({ t: 'use' }); };
if (touch) {
  let sid = null, lid = null, sx = 0, sy = 0, lx = 0, ly = 0; const knob = $('stick').firstElementChild;
  addEventListener('pointerdown', e => { if (mode !== 'play' || paused() || e.target.closest('button,#slots')) return; e.preventDefault(); if (e.clientX < innerWidth * 0.45 && sid === null) { sid = e.pointerId; sx = e.clientX; sy = e.clientY; } else if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  addEventListener('pointermove', e => { if (e.pointerId === sid) { let x = (e.clientX - sx) / 52, y = (e.clientY - sy) / 52; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; ctl.mx = x; ctl.my = -y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; } else if (e.pointerId === lid) { look(e.clientX - lx, e.clientY - ly, 0.0062); lx = e.clientX; ly = e.clientY; } });
  const up = e => { if (e.pointerId === sid) { sid = null; ctl.mx = ctl.my = 0; knob.style.transform = ''; } if (e.pointerId === lid) lid = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const hold = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); on(e); }); if (off) for (const t of ['pointerup', 'pointercancel']) addEventListener(t, off); };
  // El botón de disparo también gira la vista al arrastrar
  hold('tfire', e => { ctl.fire = ctl.tapped = true; if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } $('tfire').dataset.p = e.pointerId; }, e => { if (+$('tfire').dataset.p === e.pointerId) ctl.fire = false; });
  hold('tjump', e => { ctl.jump = true; $('tjump').dataset.p = e.pointerId; }, e => { if (+$('tjump').dataset.p === e.pointerId) ctl.jump = false; });
  hold('tslide', e => { ctl.slide = true; $('tslide').dataset.p = e.pointerId; }, e => { if (+$('tslide').dataset.p === e.pointerId) ctl.slide = false; });
  hold('tads', () => (ctl.ads = !ctl.ads)); hold('treload', startReload); hold('tnade', throwNade); hold('tuse', use); hold('tseat', () => ses.send({ t: 'seat' })); hold('tmenu', () => pause(true)); $('slots').addEventListener('pointerdown', e => { const l = e.target.closest('li'); if (l) arm(+l.dataset.i); });
}

// ---------- Menú ----------
const WHY = { 'sin-red': 'No hay conexión con el intermediario.', llena: 'La sala está llena (╥﹏╥)', timeout: 'No se pudo conectar con el anfitrión.', nadie: 'Esa sala ya no existe.', ocupado: 'La sala está ocupada; intenta otra vez.' };
let job = null;
function cancel() { if (job) job.off = true; job = null; body.remove('busy'); $('status').textContent = ''; }
async function start(kind, code, relay) {
  if (job) return; const j = job = { off: false }; audio.unlock(); nameNow = cleanName($('name').value); store.set('name', nameNow); $('name').value = nameNow;
  body.add('busy'); $('status').textContent = kind === 'solo' ? '' : kind === 'quick' ? 'Buscando rivales…' : kind === 'make' ? 'Abriendo la sala…' : `Entrando en ${code}…`; let offline = '', s = null, why = '';
  const any = cfg.map < 0 || kind === 'quick', O = { level: cfg.bots, events: cfg.ev, map: relay ? mapId : any ? Math.floor(Math.random() * MAPS.length) : cfg.map, rotate: any, cycle: cfg.mode < 0 || kind === 'quick', mode: relay ? md : cfg.mode < 0 || kind === 'quick' ? Math.floor(Math.random() * MODES.length) : cfg.mode, size: kind === 'quick' ? 8 : Math.max(1 + cfg.foes, 1) };
  try { s = kind === 'solo' ? localSession(nameNow, O) : kind === 'quick' ? await quickMatch(nameNow, O) : await openCode(code, nameNow, { ...O, patient: relay && j }); }
  catch (e) { why = WHY[e.message] || 'Algo falló; intenta de nuevo.'; if (kind === 'quick' && !j.off) { offline = why; s = localSession(nameNow, O); } }
  if (j.off) { s?.close(); return; } // se canceló mientras conectaba
  job = null; body.remove('busy'); if (!s) { if (mode === 'play') menu(why); else $('status').textContent = why; return; }
  retry = kind === 'solo' || offline ? null : [kind === 'make' ? 'code' : kind, code]; useSession(s, 'play'); s.onclose = lost; $('status').textContent = '';
  if (s.code) history.replaceState(null, '', '#' + s.code); $('roomc').textContent = s.code || '';
  if (offline) note('Jugando con bots', offline); else if (relay) note('Ronda nueva', s.host ? 'Ahora la sala la llevas tú' : 'La sala sigue con otro anfitrión'); else if (kind === 'code' && s.host) note('Sala ' + s.code, 'No había nadie: la abriste tú'); else if (s.code && s.host) note('Sala ' + s.code, `${G().name}. Practica mientras llega alguien`); else intro();
  lock(); if (!store.get('tut', '') && G().nades && !G().cars) coach.start(); // las órdenes del tutorial necesitan todas las armas
}
// Si se va el anfitrión, la escena queda quieta mientras se busca quién siga con la sala
function lost() {
  if (!retry) return menu('Se cortó la conexión.'); const r = retry; ses = { online: true, code: ses.code, host: false, send() {}, close() {} };
  body.add('relay'); body.remove('scores', 'fin', 'ads', 'scoped', 'over'); podium(null); ctl.fire = false; $('room').hidden = true; setTimeout(() => { if (body.contains('relay')) start(...r, true); }, 300 + Math.random() * 900);
}
$('name').value = store.get('name', '') || 'Marinero' + (10 + Math.floor(Math.random() * 89));
$('quick').onclick = () => start('quick'); $('solo').onclick = () => start('solo'); $('make').onclick = () => start('make', newCode()); $('cancel').onclick = cancel; $('again').onclick = again;
$('joinf').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); if (!validCode(c)) { $('status').textContent = 'El código tiene 5 letras o números.'; return; } $('code').blur(); start('code', c); };
$('resume').onclick = () => pause(false); $('leave').onclick = () => { retry = null; cancel(); history.replaceState(null, '', location.pathname + location.search); menu(); };
async function copy() { const u = location.origin + location.pathname + '#' + ses.code; let ok = true; try { await navigator.clipboard.writeText(u); } catch { ok = false; } $('copy').textContent = $('roomt').textContent = ok ? '¡Enlace copiado! (＾▽＾)' : 'Comparte el código'; setTimeout(() => { $('copy').textContent = 'Copiar enlace'; $('roomt').textContent = ROOM; }, 1800); }
const ROOM = touch ? 'Toca para copiar el enlace' : 'Pulsa L para copiar el enlace'; $('roomt').textContent = ROOM; $('copy').onclick = $('room').onclick = copy;
LEVELS.forEach((l, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l.name; b.setAttribute('role', 'radio'); b.onclick = () => { cfg.bots = i; store.set('bots', i); level(); }; $('bots').append(b); });
function level() { [...$('bots').children].forEach((b, i) => b.setAttribute('aria-checked', i === cfg.bots)); } level();
// Mapa: uno fijo, o todos por turnos
MAPS.forEach((m, i) => $('map').add(new Option(m.name, i))); $('map').value = cfg.map;
$('map').add(new Option('El Salar', SALAR)); $('map').lastChild.hidden = true;
MODES.forEach((m, i) => $('mode').add(new Option(m.name, i))); $('mode').value = cfg.mode; const solo = () => { const m = MODES[cfg.mode]?.map; $('map').disabled = m !== undefined; $('map').value = m ?? cfg.map; }; solo(); // Convoy trae su propio mapa
$('mode').onchange = e => { cfg.mode = +e.target.value; store.set('mode', cfg.mode); solo(); if (mode === 'menu' && !job) menu(); $('status').textContent = MODES[cfg.mode]?.line || 'Un modo distinto en cada ronda'; };
$('map').onchange = e => { cfg.map = +e.target.value; store.set('map', cfg.map); if (mode === 'menu' && !job) menu(); };
for (const n of [0, 1, 3, 5, 7, 9, 11]) $('foes').add(new Option(n ? n + (n > 1 ? ' bots' : ' bot') : 'Sin bots', n)); $('foes').value = cfg.foes; $('foes').onchange = e => { cfg.foes = +e.target.value; store.set('foes', cfg.foes); };
$('mus').value = cfg.mus; audio.setMusic(cfg.mus); $('mus').oninput = e => { cfg.mus = +e.target.value; store.set('mus', cfg.mus); audio.setMusic(cfg.mus); };
$('aid').checked = cfg.aid; $('aid').onchange = e => { cfg.aid = e.target.checked; store.set('aid', cfg.aid ? '1' : '0'); };
$('evs').checked = cfg.ev; $('evs').onchange = e => { cfg.ev = e.target.checked; store.set('ev', cfg.ev ? '1' : '0'); ses.match?.ev.set(cfg.ev); };
$('sens').value = cfg.sens; $('vol').value = cfg.vol; audio.setVolume(cfg.vol);
$('sens').oninput = e => { cfg.sens = +e.target.value; store.set('sens', cfg.sens); }; $('vol').oninput = e => { cfg.vol = +e.target.value; store.set('vol', cfg.vol); audio.setVolume(cfg.vol); };
const readHash = () => { const h = location.hash.slice(1).toUpperCase(); if (validCode(h) && mode === 'menu') { $('code').value = h; $('status').textContent = 'Te invitaron a la sala ' + h + '. Pulsa Entrar.'; } };
addEventListener('hashchange', readHash);

// ---------- Bucle ----------
function control(dt) {
  const on = alive && phase === 'play' && !held() && !body.contains('relay'), k = c => keys.has(c);
  let x = ctl.mx + (k('KeyD') || k('ArrowRight')) - (k('KeyA') || k('ArrowLeft')), z = ctl.my + (k('KeyW') || k('ArrowUp')) - (k('KeyS') || k('ArrowDown'));
  if (!on) x = z = 0; const l = Math.max(1, Math.hypot(x, z)); x /= l; z /= l;
  if (carros.mine && alive) return ride(dt, on, x, z);
  if (alive && evs.sway) { yaw += evs.sway[0]; pitch = clamp(pitch + evs.sway[1], -1.52, 1.52); }
  const W = WEAPONS[w], slow = (1 - ads * 0.42) * (W.mob || 1), s = Math.sin(yaw), c = Math.cos(yaw), wasAir = !me.ground, vy = me.vy, wasSlide = me.sliding > 0;
  if (alive) world.move(me, { x: (c * x - s * z) * slow, z: (-s * x - c * z) * slow }, on && (k('Space') || ctl.jump), on && (k('ShiftLeft') || k('ShiftRight') || k('KeyC') || ctl.slide), dt); if (alive && carros.list.length) carros.aside(me);
  if (wasAir && me.ground && vy < -6) { audio.play('land'); recoil = Math.max(recoil, 0.3); } if (!wasSlide && me.sliding) audio.play('slide');
  if (coach.s && alive) { coach.s.walked += Math.hypot(me.vx, me.vz) * dt; if (ads > 0.6) coach.s.aimed += dt; if (me.sliding) coach.s.slid = true; if (!wasAir && me.vy > 6) coach.s.jumps++; }
  const v = Math.hypot(me.vx, me.vz); if (me.ground && !me.sliding && v > 2) { stepT += v * dt; bobT += v * dt; if (stepT > 2.5) { stepT = 0; audio.play('step'); } }
  nadeT -= dt; lungeT -= dt; tossT = Math.max(0, tossT - dt * 2.6); slashT = Math.max(0, slashT - dt); if (cutting) on ? cut(W) : (cutting = false);
  cool -= dt; bloom = Math.max(0, bloom - dt * 2.4); kickP *= Math.exp(-dt * 9); recoil *= Math.exp(-dt * 13); drawT = Math.max(0, drawT - dt);
  if (pumpT && (pumpT -= dt) <= 0) { pumpT = 0; tmp.set(0.16, -0.12, -0.45).applyQuaternion(cam.quaternion).add(cam.position); w === 1 ? fx.shell(tmp, dirOf(yaw, pitch), 0.026, 0xc8402b) : fx.shell(tmp, dirOf(yaw, pitch), 0.02); }
  if (reload && (w === 1 || w === 4) && loads < 4 && 1 - reload / W.reload > 0.16 + loads * 0.17) { loads++; audio.play('load'); }
  if (reload && (reload -= dt) <= 0) { reload = 0; if (W.rocket) { if (!G().inf) rockets--; ammo[w] = 1; } else ammo[w] = W.mag; audio.play('reload2'); }
  const want = on && ctl.ads && !reload && !drawT && !W.melee ? 1 : 0; ads += (want - ads) * Math.min(1, dt * 15);
  sight(on, dt);
  if (on && ctl.fire) fire(); else if (on && !reload && ammo[w] === 0) startReload(); if (!ctl.fire) ctl.tapped = false;
  if ((sendT += dt) > 1 / 30) { sendT = 0; if (alive) ses.send({ t: 's', life, s: [r2(me.x), r2(me.y), r2(me.z), r3(yaw % 6.283185), r3(pitch), w, (me.sliding ? 1 : 0) | (me.ground ? 2 : 0) | (ads > 0.5 ? 4 : 0)] }); }
}

// Al volante o en la ametralladora
function ride(dt, on, x, z) {
  const { c, s } = carros.mine, k = q => keys.has(q); reload = 0; ads += ((on && s && ctl.ads ? 1 : 0) - ads) * Math.min(1, dt * 15); kickP *= Math.exp(-dt * 9); recoil *= Math.exp(-dt * 13); bloom = 0; cool = Math.max(cool, 0.2); gunT -= dt; heat = Math.max(0, heat - dt * 0.36); if (hot && heat < 0.3) hot = false;
  if (!s) {
    const v = carros.drive({ t: on ? z : 0, s: on ? x : 0, hb: !on || k('Space') || ctl.jump }, dt); if (!v) return;
    if (v.bump > 5) { audio.play('crash'); if (!calm) shake = Math.min(1, shake + v.bump * 0.045); } if (v.land > 5) { audio.play('land'); if (!calm) shake = Math.min(1, shake + v.land * 0.03); }
    if ((sendT += dt) > 1 / 30) { sendT = 0; ses.send({ t: 'v', life: v.life, s: [r2(v.x), r2(v.y), r2(v.z), r3(v.yaw), r3(v.pitch), r2(v.steer)] }); } foe = false; return;
  }
  sight(on, dt); if (on && ctl.fire && !hot && gunT <= 0) gunFire(c); else if (on && ctl.tapped && hot) audio.play('empty'); ctl.tapped = false;
  if ((sendT += dt) > 1 / 30) { sendT = 0; ses.send({ t: 's', life, s: [r2(me.x), r2(me.y), r2(me.z), r3(yaw % 6.283185), r3(pitch), w, 2] }); }
}
function gunFire(c) {
  gunT = Math.max(gunT, -0.03) + TURRET.delay; if ((heat += 0.066) >= 1) { heat = 1; hot = true; audio.play('reload'); } shieldT = 0; st.shots++; const o = { x: me.x, y: me.y + 1.6, z: me.z }, d = spreadDir(dirOf(yaw, pitch + kickP), TURRET.spread * (1 - ads * 0.5)), wall = world.raycast(o, d, 150); let t = wall ? wall.t : 150, v = 0, head = false;
  for (const [id, a] of actors) if (a.alive && a.ride !== c && !mate(id)) { const h = rayPlayer(o, d, a.pos, a.fl & 1, t); if (h) { t = h.t; v = id; head = h.head; } } const hc = carros.ray(o, d, t, myTm); if (hc) { t = hc.t; v = 0; head = false; }
  const p = new T.Vector3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t), from = carros.muzzle(myId, new T.Vector3()); if (from) { fx.flash(from, 0.8); fx.tracer(from, p); } audio.play('shot20'); kickP += 0.006; if (!calm) shake = Math.min(1, shake + 0.05);
  if (v) { fx.hit(p, tintOf(who(v))); st.hits++; } else if (hc) { fx.hit(p, 0xffc66a, 4); st.hits++; } else if (wall) fx.impact(p, wall); ses.send({ t: 'tf', e: [r2(p.x), r2(p.y), r2(p.z)], v, c: hc ? hc.c.i : -1, head });
}
// Cámara del vehículo: por detrás al conducir, en la mira al disparar
function rideView(dt) {
  const { c, s } = carros.mine, o = c.cur; rig.visible = false; shake = Math.max(0, shake - dt * 2.6); const sh = calm ? 0 : shake * shake * 0.05, v = Math.hypot(o.vx, o.vz); body.toggle('ads', !!s && ads > 0.5); body.remove('scoped');
  if (s) { cam.position.set(me.x, me.y + 1.6, me.z); cam.rotation.set(clamp(pitch + kickP, -1.5, 1.5) + (Math.random() - 0.5) * sh, yaw + (Math.random() - 0.5) * sh, 0); carros.aim(yaw, pitch); }
  else {
    if (now - lookAt > 0.9) { const back = o.vx * Math.sin(o.yaw) + o.vz * Math.cos(o.yaw) > 3 ? 0.5 : 1; yaw += turn(o.yaw - yaw) * Math.min(1, dt * 3.6 * back); pitch += (-0.2 - pitch) * Math.min(1, dt * 3); } pitch = Math.min(0.35, pitch);
    V0.set(o.x, o.y + 2.3, o.z); const d = dirOf(yaw, pitch - 0.1); V1.set(-d.x, -d.y, -d.z); const h = world.raycast(V0, V1, 8), R = h ? Math.max(1.6, h.t - 0.3) : 7.6; camR += (R - camR) * Math.min(1, dt * (R < camR ? 20 : 4)); cam.position.copy(V0).addScaledVector(V1, camR); cam.position.y = Math.max(cam.position.y, 0.4); cam.rotation.set(pitch + (Math.random() - 0.5) * sh, yaw + (Math.random() - 0.5) * sh, 0);
  }
  eyeY = me.y + 1.6; cam.fov += ((s ? 78 - ads * 26 : 70 + Math.min(12, v * 0.65)) - cam.fov) * Math.min(1, dt * (s ? 18 : 5)); cam.updateProjectionMatrix();
}
let camR = 6.7; const V0 = new T.Vector3(), V1 = new T.Vector3();
// Qué hay bajo la mira. En táctil, además, la frena sobre un rival y la arrastra un poco hacia él.
function sight(on, dt) {
  foe = false; if (!on) return; const o = cam.position, d = dirOf(yaw, pitch + kickP), wall = world.raycast(o, d, 90); let best = null, ba = 0.13;
  if (carros.ray(o, d, wall ? wall.t : 90, myTm)) foe = true;
  for (const [id, a] of actors) if (a.alive && !mate(id)) {
    if (rayPlayer(o, d, a.pos, a.fl & 1, wall ? wall.t : 90)) foe = true;
    if (!touch || !cfg.aid || w === 3) continue; V1.set(a.pos.x, a.pos.y + heightOf(a.fl & 1) * 0.68, a.pos.z); const dx = V1.x - o.x, dy = V1.y - o.y, dz = V1.z - o.z, l = Math.hypot(dx, dy, dz); if (l > 42 || l < 1.5) continue;
    const ey = Math.atan2(Math.sin(Math.atan2(-dx, -dz) - yaw), Math.cos(Math.atan2(-dx, -dz) - yaw)), ep = Math.asin(dy / l) - pitch, n = Math.hypot(ey, ep); if (n < Math.min(ba, 0.03 + 1.1 / l) && world.clear(o, V1)) { ba = n; best = [ey, ep]; }
  }
  if (best && (ctl.fire || ctl.ads || ctl.mx || ctl.my)) { const k = Math.min(1, dt * (ctl.fire || ads > 0.5 ? 4.2 : 1.8)); yaw += best[0] * k; pitch += best[1] * k * 0.7; }
}
function view(dt) {
  const W = WEAPONS[w], scoped = w === 2 && ads > 0.85;
  if (mode === 'menu') { // paseo sobre el puerto
    const t = now * 0.06 + 0.9, tight = innerWidth > 800 ? 1 : 0; cam.position.set(Math.cos(t) * 25, 9.5 + Math.sin(now * 0.17) * 2, 10 + Math.sin(t) * 13); V0.set(Math.cos(t * 0.7) * 3, 3.4, -7); stage.tour?.(t, cam.position, V0); cam.lookAt(V0); cam.fov = 62; if (innerHeight > innerWidth) cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.24, innerWidth, innerHeight); else if (tight || innerHeight < 560) cam.setViewOffset(innerWidth, innerHeight, -210, 0, innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix(); rig.visible = false; return;
  }
  if (cam.view) cam.clearViewOffset();
  if (trophy && !trophy.a.root.parent) trophy = null;
  if (phase === 'end' && trophy) { // vuelta alrededor de quien ganó, dejando sitio a la tabla
    const a = trophy.a, t = trophy.yaw0 + Math.sin(now * 0.35) * 0.9; if (trophy.own) { a.update(dt, now); a.tag.visible = false; } rig.visible = false; V0.set(a.pos.x, a.pos.y + 1.25, a.pos.z); V1.set(Math.sin(t), 0.16, Math.cos(t)).normalize(); const h = world.raycast(V0, V1, 5), R = h ? Math.max(1.4, h.t - 0.25) : 5;
    cam.position.copy(V0).addScaledVector(V1, R); cam.lookAt(V0); cam.fov = 60; const W = innerWidth, H = innerHeight; H > W ? cam.setViewOffset(W, H, 0, H * 0.24, W, H) : cam.setViewOffset(W, H, W * 0.22, 0, W, H); cam.updateProjectionMatrix(); body.remove('ads', 'scoped');
    if (!calm && (fiestaT -= dt) < 0) { fiestaT = 0.1; fx.fiesta(a.pos, TINTS); } return;
  }
  if (carros.mine && alive && phase === 'play') return rideView(dt);
  const want = me.sliding ? 0.95 : 1.6; if (Math.abs(me.y + want - eyeY) > 1.6) eyeY = me.y + want; else eyeY += (me.y + want - eyeY) * Math.min(1, dt * 18);
  const bob = calm ? 0 : 1 - ads * 0.85, bx = Math.sin(bobT * 1.25) * 0.012 * bob, by = Math.abs(Math.cos(bobT * 1.25)) * 0.018 * bob; shake = Math.max(0, shake - dt * 2.6); const sh = calm ? 0 : shake * shake * 0.05;
  if (alive || phase === 'end') { cam.position.set(me.x, eyeY + by, me.z); cam.rotation.set(clamp(pitch + kickP, -1.55, 1.55) + (Math.random() - 0.5) * sh, yaw + (Math.random() - 0.5) * sh, (me.sliding ? 0.05 : 0) + (calm ? 0 : roll)); }
  else { const k = Math.min(1, (now - deadAt) * 1.6); V0.set(me.x, me.y + 1.2 + k * 2.2, me.z); const h = world.raycast({ x: me.x, y: me.y + 0.9, z: me.z }, { x: 0, y: 1, z: 0 }, 4); if (h) V0.y = Math.min(V0.y, me.y + 0.9 + h.t - 0.25); cam.position.copy(V0); const a = actors.get(killer); if (a && a.root.visible) { const y0 = Math.atan2(V0.x - a.pos.x, V0.z - a.pos.z); yaw += Math.atan2(Math.sin(y0 - yaw), Math.cos(y0 - yaw)) * Math.min(1, dt * 5); pitch += (Math.atan2(a.pos.y + 1 - V0.y, Math.hypot(a.pos.x - V0.x, a.pos.z - V0.z)) - pitch) * Math.min(1, dt * 5); } cam.rotation.set(pitch, yaw, 0); }
  roll *= Math.exp(-dt * 11); punch *= Math.exp(-dt * 12);
  const speed = Math.hypot(me.vx, me.vz), base = 78 + (me.sliding ? 6 : Math.min(2, speed * 0.2)); cam.fov += (base + (W.fov - base) * ads + punch * 2.4 * (1 - ads * 0.7) - cam.fov) * Math.min(1, dt * 22); cam.updateProjectionMatrix();
  body.toggle('ads', ads > 0.5); body.toggle('scoped', scoped);
  // Arma en primera persona
  rig.visible = alive && !scoped && phase === 'play'; guns.forEach((g, i) => (g.visible = i === w)); const g = guns[w], u = g.userData; swayX *= Math.exp(-dt * 9); swayY *= Math.exp(-dt * 9);
  const hipX = 0.2, hipY = w === 3 ? -0.2 : -0.215, adsY = [-0.141, -0.1, -0.124, -0.18, -0.138, -0.128, -0.152, -0.2][w], draw = drawT / 0.28, rk = reload ? 1 - reload / W.reload : 0, dip = reload ? Math.sin(Math.min(1, rk * 1.15) * Math.PI) : 0;
  g.position.set(hipX * (1 - ads) + bx * 1.6 - swayX * (1 - ads * 0.7), hipY + (adsY - hipY) * ads - by * 0.9 + swayY * (1 - ads * 0.7) - draw * 0.3 - dip * 0.1, -0.42 + ads * 0.1 + recoil * [0.05, 0.12, 0.12, 0.14, 0.09, 0.035, 0.1, 0][w]);
  g.rotation.set(recoil * [0.05, 0.22, 0.16, 0.14, 0.22, 0.03, 0.08, 0][w] * (1 - ads * 0.6) - draw * 0.9 - dip * 0.35 + swayY, swayX * 1.4 + 0.04 * (1 - ads), dip * 0.55 + (me.sliding ? 0.25 : 0));
  { const L = u.left, k = !reload ? 0 : w === 1 ? Math.abs(Math.sin(rk * Math.PI * 4)) * Math.min(1, (1 - rk) * 5) : Math.sin(clamp((rk - 0.05) / 0.85, 0, 1) * Math.PI); L.position.copy(u.leftAt); L.position.x -= k * 0.02; L.position.y -= k * [0.16, 0.05, 0.12, 0.05, 0.02, 0.14, -0.03, 0][w]; L.position.z += k * [0.24, 0.3, 0.26, -0.3, 0.02, 0.12, 0.3, 0][w]; }
  if (u.mag) { u.mag.visible = w !== 3 || ammo[3] > 0 || rk > 0.7; if (w !== 3) u.mag.position.y = u.magY - (reload ? Math.sin(clamp((rk - 0.15) / 0.65, 0, 1) * Math.PI) * 0.35 : 0); }
  if (u.move) { const since = W.delay - cool, p = W.auto ? recoil : w > 3 ? 0 : since > 0.25 && since < 0.7 && cool > 0 ? Math.sin((since - 0.25) / 0.45 * Math.PI) : 0; u.move.position.z = u.moveZ + p * (w === 1 ? 0.14 : 0.07); if (w === 1) u.left.position.z += p * 0.14; }
  if (w > 3) poseGun(w, g, { recoil, rk, ammo: ammo[w], swing: slashT > 0 ? 1 - slashT / slash : 0, ads, dt }); toss.userData.pose(tossT); u.left.visible = w !== 7 && !(tossT > 0);
  vflash.material.opacity -= dt * 18; if (vflash.material.opacity <= 0) vflash.visible = false;
}

const last = {}; const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function hud(dt) {
  shieldT = Math.max(0, shieldT - dt); $('hud').classList.toggle('shield', shieldT > 0 && alive);
  { const h = roster.filter(p => !p.bot).length, r = ses.rtt; put('link', !ses.online || h < 2 ? '' : `${h} personas · ${ses.host ? 'eres anfitrión' : r ? r + ' ms' : 'conectado'}`); $('link').classList.toggle('slow', r > 180); }
  const s = Math.max(0, Math.ceil(left)); put('clock', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); $('clock').classList.toggle('low', s <= 15 && phase === 'play'); if (phase === 'play' && s <= 5 && s > 0 && last.tick !== s) { last.tick = s; audio.play('tick'); }
  const h = clamp(Math.ceil(hp), 0, 100); put('hp', String(h)); $('hpb').style.transform = `scaleX(${h / 100})`; $('hpb').classList.toggle('low', h < 35);
  put('mag', WEAPONS[w].melee ? '\u00a0' : String(ammo[w])); put('res', w === 3 ? (G().inf ? '∞' : `+${rockets}`) : WEAPONS[w].melee ? '' : `/ ${WEAPONS[w].mag}`); if (last.nades !== nades) { put('nades', String(nades)); put('tnaden', String(nades)); $('nade').classList.toggle('none', !nades); $('tnade').classList.toggle('none', !nades); } $('arms').classList.toggle('rel', reload > 0); $('rel').style.transform = `scaleX(${reload ? 1 - reload / WEAPONS[w].reload : 0})`;
  const gap = Math.max(4, spreadNow() * innerHeight / 2 / Math.tan(cam.fov * Math.PI / 360)); $('cross').style.setProperty('--g', gap.toFixed(1) + 'px'); if (w === 6) $('cross').style.setProperty('--d', (10 * DROP * innerHeight / 2 / Math.tan(cam.fov * Math.PI / 360)).toFixed(1) + 'px'); $('cross').classList.toggle('foe', foe); $('mag').classList.toggle('low', WEAPONS[w].mag > 1 && ammo[w] <= WEAPONS[w].mag * 0.25);
  audio.setMood(paused() ? 'nada' : phase === 'end' ? 'menu' : left <= 30 ? 'final' : 'pelea'); if (!held() && phase === 'play') coach.update(dt);
  hurtA = Math.max(0, hurtA - dt * 1.4); $('hurt').style.opacity = alive ? Math.max(hurtA, h < 35 ? 0.35 : 0) : hurtA * 0.4;
  if (!alive && phase === 'play') put('deadc', `Vuelves en ${Math.max(1, Math.ceil(2.5 - (now - deadAt)))}`); if (phase === 'end') put('boardn', `Sigue ${MODES[nextMd].name}, en ${mapName(nextMap)}: ${s} s`); else put('boardn', '');
}

// Marcador por equipos, señales de los objetivos y panel del vehículo
const pins = new Map();
function pin(key, x, y, z, text, color, o = {}) { // señal en pantalla; si queda fuera se pega al borde
  let e = pins.get(key); if (!e) { e = document.createElement('div'); e.append(document.createElement('b'), document.createElement('span')); $('goals').append(e); pins.set(key, e); } e.seen = true; const W = innerWidth, H = innerHeight, d = Math.hypot(x - me.x, z - me.z);
  tmp.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const back = tmp.z > -0.1; tmp.applyMatrix4(cam.projectionMatrix); let X = tmp.x, Y = tmp.y; if (back) { X = -X; Y = -1; } const mx = 1 - 130 / W, top = 1 - 2 * (!touch ? 112 : H > W && X > 0.2 && !carros.mine ? 290 : 124) / H, low = -1 + 2 * 150 / H, out = back || Math.abs(X) > mx || Y > top || Y < low; if (back && Math.abs(X) < mx) X = Math.sign(X || 1) * mx;
  X = clamp(X, -mx, mx); Y = clamp(back ? 0 : Y, low, Math.max(low, top)); e.style.transform = `translate(${((X + 1) / 2 * W).toFixed(1)}px,${((1 - Y) / 2 * H).toFixed(1)}px)`; e.className = (out ? 'out ' : '') + (o.cls || ''); if (e.k !== text + color) { e.k = text + color; e.firstChild.textContent = text; e.style.setProperty('--c', color); } const t = d > 6 ? Math.round(d) + ' m' : ''; if (e.d !== t) e.lastChild.textContent = e.d = t; e.style.setProperty('--p', o.p ?? 0);
}
function goals() {
  for (const e of pins.values()) e.seen = false; const on = phase === 'play', M = G();
  if (M.teams) { for (const t of [0, 1]) put(t ? 'lead' : 'rank', t ? `${sc[1]} ${TEAMS[1].mark}` : `${TEAMS[0].mark} ${sc[0]}`); $('rank').classList.toggle('us', myTm === 0); $('lead').classList.toggle('us', myTm === 1); put('tsc', `${TEAMS[0].mark} Rojos ${sc[0]} · ${sc[1]} Azules ${TEAMS[1].mark}`); }
  if (on && alive) {
    carros.zones.forEach((z, i) => pin('z' + i, z.x, z.y + 2.6, z.z, 'ABC'[i], z.own < 0 ? '#f4ead2' : TEAMS[z.own].color, { p: Math.abs(z.p), cls: z.own === 1 ? 'round' : '' }));
    const g = carros.cargo, c = carros.mine?.c; if (g) {
      const by = g.by >= 0 && carros.list[g.by]; if (by) { if (by !== c) pin('g', by.cur.x, by.cur.y + 3.2, by.cur.z, by.tm === myTm ? 'Escolta' : 'Detenlos', TEAMS[by.tm].color); } else if (g.on) pin('g', g.x, g.y + 2.6, g.z, 'Carga', '#ffc93d');
      if (c?.load) pin('b', carros.bases[myTm].x, 3, carros.bases[myTm].z, 'Entrega aquí', '#ffc93d'); if (!c) { let q = null, b = 99; for (const o of carros.list) if (o.alive && o.tm === myTm && !(o.seats[0] && o.seats[1])) { const d = Math.hypot(o.cur.x - me.x, o.cur.z - me.z); if (d < b) { b = d; q = o; } } if (q && b > 3) pin('v', q.cur.x, q.cur.y + 2.8, q.cur.z, 'Súbete', TEAMS[myTm].color); }
    }
  }
  for (const e of pins.values()) e.hidden = !e.seen;
  // Panel y botones del vehículo
  const R = on && alive ? carros.mine : null, c = R?.c, n = on && alive && !c && M.cars ? carros.close(me, myTm) : null; body.toggle('riding', !!c); body.toggle('gunner', !!c && R.s === 1); readyUse = n; body.toggle('canuse', !!(n || c));
  if (c) { put('carv', R.s ? (hot ? '¡Sobrecalentada!' : 'Ametralladora') : `${Math.round(Math.hypot(c.cur.vx, c.cur.vz) * 4)} km/h`); $('carb').style.transform = `scaleX(${clamp(c.hp / CAR_HP, 0, 1)})`; $('carb').classList.toggle('low', c.hp < CAR_HP * 0.3); $('heat').style.transform = `scaleX(${heat})`; $('heat').classList.toggle('low', hot); }
  const free = o => o.seats.findIndex(i => !i || who(i).bot), f = n && (n.seats[0] && !who(n.seats[0]).bot ? free(n) : 0), msg = touch ? '' : c ? (now - rideAt < 5 ? `<kbd>E</kbd> bajar <kbd>Q</kbd> cambiar de puesto${R.s ? '' : ' <kbd>Espacio</kbd> freno de mano'}` : '') : n ? (f < 0 ? 'Todoterreno completo' : `<kbd>E</kbd> ${f ? 'a la ametralladora' : 'conducir'}`) : ''; if (!c) rideAt = now; if (last.use !== msg) { last.use = msg; $('use').innerHTML = msg; } // solo textos fijos
  const L = carros.list.length ? (c ? c.seats[0] ? 1 : 0.3 : carros.loudest(cam.position)) : 0; audio.engine(paused() || !on ? 0 : L * (c ? 0.8 : 0.9), c ? clamp(0.15 + Math.hypot(c.cur.vx, c.cur.vz) / TOP, 0, 1.2) : L);
}
let rideAt = -9;

let prev = performance.now();
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - prev) / 1000; prev = t; const still = mode === 'play' && !ses.online && held(); ses.paused = still; if (mode === 'menu') audio.setMood('menu'); const dt = still ? 1e-5 : clamp(raw, 0.001, 0.05); now += dt; // a solas, la pausa detiene la partida
  if (raw > 0.026 && raw < 0.2) slowFrames++; else slowFrames = Math.max(0, slowFrames - 0.5); if (slowFrames > 90 && ratio > 0.6) { ratio = Math.max(0.6, ratio * 0.8); slowFrames = 0; resize(); }
  if (clock !== null && !body.contains('relay')) clock += dt; for (const [id, a] of actors) a.pid = id; for (const a of actors.values()) a.update(dt, clock - lag);
  if (mode === 'play') control(dt); carros.update(dt, clock - lag, now);
  if (carros.mine && alive) { const { c, s } = carros.mine; Object.assign(me, seatPos(c.cur, s), { vx: c.cur.vx, vz: c.cur.vz, vy: 0, ground: true, sliding: 0 }); if (!doll) { doll = new Actor({ ...who(myId), tint: tintOf(who(myId)) }, scene); doll.spawn({ ...me, yaw, life: 0 }); doll.tag.visible = false; } doll.update(dt, now); doll.shieldT = 0; doll.root.visible = !s; doll.yaw = yaw; doll.pitch = pitch; } else if (doll) doll.root.visible = false;
  carros.seat(actors, doll); if (mode === 'play') hud(dt); view(dt); evs.update(dt, { t: clock, me, alive, myId, actors, cam, play: mode === 'play' && phase === 'play' }); if (mode === 'play') { cam.updateMatrixWorld(); goals(); } else audio.engine(0); fx.update(dt); volley.update(dt); stage.tick(now); stage.follow?.(cam.position);
  items.forEach((it, i) => { it.g.rotation.y = now * 1.4 + i; it.g.position.y = it.y + 0.7 + Math.sin(now * 2 + i) * 0.08; });
  for (const a of actors.values()) if (a.alive && mode === 'play') { tmp.set(a.pos.x, a.pos.y + 1.6, a.pos.z); const l = cam.position.distanceTo(tmp), k = clamp(l * cam.fov / 78 / 11, 0.75, 3); a.tag.scale.set(1.9 * k, 0.356 * k, 1); a.tag.position.y = 2.1 + 0.15 * k; a.tag.visible = !(trophy && phase === 'end') && (mate(a.id) ? l < 90 && l > 3 : l < evs.far && world.clear(cam.position, tmp)); } else a.tag.visible = false;
  renderer.shadowMap.needsUpdate = ratio > 0.7 || !(++frames % 2); if (window.__ciego && window.__pp) return; /* pruebas sin dibujo */ renderer.clear(); renderer.render(scene, cam); if (mode === 'play' && rig.visible) { renderer.clearDepth(); renderer.render(vscene, vcam); }
}
document.fonts.load('700 54px "Saira Semi Condensed"').finally(() => { menu(); readHash(); requestAnimationFrame(frame); });
if (location.hostname === 'localhost') window.__pp = { me, get world() { return world; }, get map() { return mapId; }, setMap, scene, cam, actors: () => actors, get s() { return { mode, hp, alive, w, ammo, rockets, nades, reload, phase, left, roster, host: ses?.host, fps: slowFrames, ratio }; }, look: (y, p) => { yaw = y; pitch = p; }, volley, throwNade, ctl, keys, arm, carros, use, get md() { return md; }, get sc() { return sc; }, get tm() { return myTm; }, get heat() { return heat; }, get allowed() { return allowed; }, ses: () => ses, info: () => ({ ...renderer.info.render }), cfg, coach, net: { newCode }, pause, evs, get clock() { return clock; }, get id() { return myId; }, get st() { return st; }, get foe() { return foe; } };
