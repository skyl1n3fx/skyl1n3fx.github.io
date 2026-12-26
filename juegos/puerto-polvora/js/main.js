import * as T from 'three';
import { World } from './world.js';
import { WEAPONS, MAX_ROCKETS, dirOf, spreadDir, rayPlayer, splashDamage, falloff, heightOf } from './weapons.js';
import { knock, cleanName } from './match.js';
import { buildScene } from './scene.js';
import { Actor, buildGun, TINTS } from './actors.js';
import { FX } from './fx.js';
import * as audio from './audio.js';
import { localSession, openCode, quickMatch, newCode, validCode } from './net.js';

const $ = id => document.getElementById(id), body = document.body.classList;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
body.toggle('touch', touch);
const store = { get(k, d) { try { return localStorage.getItem('pp-' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('pp-' + k, v); } catch {} } };
const cfg = { sens: +store.get('sens', 1) || 1, vol: +store.get('vol', 0.6) };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;

// Siluetas para el HUD, en un lienzo de 74x24
const ICONS = ['M0 9h7l3-4h32v2h9v-1h21v3H51v2H40l-2 3h-3l3 9h-6l-4-9h-5l-3 7h-5l2-7h-6L0 16z', 'M0 9h8l4-3h26V4h36v5H60v3H40v-2h-9l-4 3h-5l-2 6h-5l1-6H8L0 17z', 'M0 10h9l3-3h8V5h-3V1h20v4h-4v2h13v1h28v2H44v2H27l-2 3h-3l-1 6h-5l1-7h-5L0 16z', 'M0 6h5l3-2h48l5-3 13 6-13 6-5-2H36l-1 9h-5V11h-7l-2 9h-5l1-9H5l-5 2z'];
const icon = i => `<svg viewBox="0 0 74 24" aria-hidden="true"><path d="${ICONS[i]}"/></svg>`;
$('slots').innerHTML = WEAPONS.map((w, i) => `<li data-i="${i}"><span>${i + 1} ${w.name}</span>${icon(i)}</li>`).join('');

// ---------- Escena ----------
const renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92; renderer.autoClear = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(78, 1, 0.08, 900); cam.rotation.order = 'YXZ';
const world = new World().buildNav(), animate = buildScene(world, scene), fx = new FX(scene, world);
let ratio = Math.min(devicePixelRatio || 1, 1.75), slowFrames = 0;
const vscene = new T.Scene(), vcam = new T.PerspectiveCamera(58, 1, 0.01, 10);
{ const l = new T.DirectionalLight(0xffdcae, 3.2); l.position.set(-1, 2, 1.4); vscene.add(l, new T.HemisphereLight(0xc4e4f0, 0xa87f58, 1.9)); }
const rig = new T.Group(); vscene.add(rig);
const sleeve = new T.MeshStandardMaterial({ roughness: 0.75 }), glove = new T.MeshStandardMaterial({ color: 0xe0a57e, roughness: 0.7 });
const guns = WEAPONS.map((_, i) => {
  const g = buildGun(i), hand = (x, y, z, rx, ry) => { const a = new T.Group(); const s = new T.Mesh(new T.BoxGeometry(0.095, 0.095, 0.34), sleeve), h = new T.Mesh(new T.BoxGeometry(0.078, 0.085, 0.11), glove); s.position.z = 0.24; h.position.z = 0.02; a.add(s, h); a.position.set(x, y, z); a.rotation.set(rx, ry, 0); g.add(a); };
  hand(0.005, -0.06, 0.05, 0.55, 0.25); hand(-0.02, i === 3 ? -0.05 : -0.01, i === 3 ? -0.34 : -0.42, 0.5, -0.55);
  g.scale.setScalar(0.8); g.visible = false; rig.add(g); return g;
});
const vflash = new T.Sprite(fx.flashMat.clone()); vflash.visible = false; vscene.add(vflash);
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = vcam.aspect = w / h; cam.updateProjectionMatrix(); vcam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const items = world.pickups.map(p => {
  const g = new T.Group(), m = c => new T.MeshStandardMaterial({ color: c, roughness: 0.5 });
  const add = (w, h, d, c, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m(c)); o.position.set(x, y, z); o.castShadow = true; g.add(o); };
  if (p.type === 'hp') { add(0.56, 0.4, 0.34, 0xf4ead2); add(0.3, 0.1, 0.36, 0xc8402b); add(0.1, 0.3, 0.36, 0xc8402b); add(0.2, 0.06, 0.06, 0x2c3036, 0, 0.24); }
  else { add(0.6, 0.34, 0.4, 0x5d6b45); add(0.62, 0.08, 0.42, 0xf2b632); for (const x of [-0.16, 0, 0.16]) { const r = new T.Mesh(new T.ConeGeometry(0.07, 0.3, 10), m(0xc8402b)); r.position.set(x, 0.3, 0); r.castShadow = true; g.add(r); } }
  const ring = new T.Mesh(new T.RingGeometry(0.62, 0.72, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: p.type === 'hp' ? 0xf4ead2 : 0xf2b632, transparent: true, opacity: 0.75 })); ring.position.set(p.x, p.y + 0.04, p.z); scene.add(ring);
  g.position.set(p.x, p.y + 0.7, p.z); scene.add(g); return { ...p, g, ring, set on(v) { g.visible = ring.visible = !!v; } };
});

// ---------- Estado ----------
let ses = null, mode = 'menu', actors = new Map(), roster = [], myId = 0, clock = null, phase = 'play', left = 240, retry = null, nameNow = '';
const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: true, sliding: 0, slideLock: 0 };
let yaw = 0, pitch = 0, hp = 100, alive = false, life = 0, w = 0, ammo, rockets, cool = 0, reload = 0, ads = 0, bloom = 0, recoil = 0, kickP = 0, eyeY = 1.6, drawT = 0, killer = 0, deadAt = 0, sendT = 0, shake = 0, bobT = 0, swayX = 0, swayY = 0, multi = 0, multiAt = -9, now = 0, hurtA = 0, stepT = 0, lastW = 1;
const keys = new Set(), ctl = { fire: false, ads: false, jump: false, slide: false, mx: 0, my: 0, tapped: false };
const paused = () => body.contains('paused');
const refill = () => { ammo = WEAPONS.map(x => x.mag); rockets = 3; }; refill();

function useSession(s, m) {
  ses?.close(); for (const a of actors.values()) a.dispose(); actors.clear(); fx.rockets.slice().forEach(r => fx.drop(r));
  ses = s; mode = m; clock = null; roster = []; myId = 0; phase = 'play'; alive = false; items.forEach(i => (i.on = true)); $('feed').replaceChildren();
  s.onmsg = onmsg; s.start();
  body.toggle('menu', m === 'menu'); body.toggle('play', m === 'play'); body.remove('over', 'scores', 'paused', 'ads', 'scoped');
}
function menu(msg = '') { useSession(localSession(null, { size: 8 }), 'menu'); setRoster(ses.match.roster()); $('status').textContent = msg; document.exitPointerLock?.(); }

function setRoster(list) {
  roster = list; const ids = new Set(list.map(p => p.id));
  for (const [id, a] of actors) if (!ids.has(id)) { a.dispose(); actors.delete(id); }
  for (const p of list) if (p.id !== myId && !actors.has(p.id)) actors.set(p.id, new Actor(p, scene));
  const mine = list.find(p => p.id === myId); if (mine) sleeve.color.set(TINTS[mine.c % TINTS.length]);
  drawBoard();
}
const who = id => roster.find(p => p.id === id) || { name: '¿?', c: 0 };

function onmsg(m) {
  switch (m.t) {
    case 'hi': myId = m.id; phase = m.phase; left = m.left; m.items.forEach((v, i) => items[i] && (items[i].on = v)); setRoster(m.roster); if (phase === 'end') endRound(m.left); break;
    case 'roster': setRoster(m.roster); break;
    case 'spawn':
      if (m.id === myId) { Object.assign(me, { x: m.x, y: m.y, z: m.z, vx: 0, vy: 0, vz: 0, ground: true, sliding: 0, slideLock: 0 }); yaw = m.yaw; pitch = 0; life = m.life; hp = 100; alive = true; refill(); reload = cool = 0; killer = 0; body.remove('over'); arm(w, true); }
      else actors.get(m.id)?.spawn(m); break;
    case 'w': {
      left = m.left; if (clock === null || Math.abs(m.at - clock) > 0.6) clock = m.at; else clock += (m.at - clock) * 0.08;
      for (const s of m.p) { if (s[0] === myId) { if (s[9] === life) hp = s[8]; continue; } const a = actors.get(s[0]); if (!a) continue; if (a.life !== s[9]) a.spawn({ x: s[1], y: s[2], z: s[3], yaw: s[4], life: s[9] }); if (a.alive) a.push(m.at, s); }
      break;
    }
    case 'f': if (m.id !== myId) remoteFire(m); break;
    case 'x': if (m.id !== myId) blast(new T.Vector3(...m.p), m.id); break;
    case 'dmg': damaged(m); break;
    case 'kill': killed(m); break;
    case 'item': if (!items[m.i]) break; items[m.i].on = m.on; if (!m.on && m.id === myId) { audio.play('item'); if (items[m.i].type === 'rk') { rockets = Math.min(MAX_ROCKETS, rockets + 3); note('+3 cohetes'); } else note('+50 de vida'); } break;
    case 'phase': phase = m.phase; left = m.left; setRoster(m.roster); if (phase === 'end') endRound(m.left); else { body.remove('scores'); m.items?.forEach((v, i) => items[i] && (items[i].on = v)); if (mode === 'play') note('¡A pelear!'); } break;
  }
}

const tmp = new T.Vector3(), tmp2 = new T.Vector3(), right = new T.Vector3();
function where(p) { right.set(1, 0, 0).applyQuaternion(cam.quaternion); tmp2.copy(p).sub(cam.position); const dist = tmp2.length(); return { dist, pan: dist > 0.5 ? tmp2.dot(right) / dist * 0.9 : 0 }; }
const boomShake = p => { shake = Math.min(1, shake + Math.max(0, 1 - cam.position.distanceTo(p) / 18)); };
function blast(p, id) { fx.explode(id, p); if (mode === 'play') audio.play('boom', where(p)); boomShake(p); }

function remoteFire(m) {
  const a = actors.get(m.id); if (!a || !a.root.visible) return;
  a.w = m.w; a.root.updateMatrixWorld(true); const from = a.muzzle(new T.Vector3()); a.rec = 1; fx.flash(from, m.w === 0 ? 0.7 : 1.2);
  if (mode === 'play') audio.play('shot' + m.w, where(from));
  if (m.w === 3) { const d = m.e[0]; fx.rocket(m.id, from, { x: d[0], y: d[1], z: d[2] }); return; }
  for (const e of m.e) { const p = new T.Vector3(...e); fx.tracer(from, p); surface(from, p); }
}
function surface(from, p) { tmp.copy(p).sub(from); const l = tmp.length(); tmp.divideScalar(l || 1); const h = world.raycast(from, tmp, l + 0.3); if (h && h.t > l - 0.3) fx.impact(p, h); }

function damaged(m) {
  const a = actors.get(m.v); if (a) a.flash = 1;
  if (m.v === myId) {
    hp -= m.d; hurtA = Math.min(1, hurtA + m.d / 45); shake = Math.min(1, shake + m.d / 160); audio.play('hurt');
    if (m.k) { me.vx += m.k[0]; me.vy += m.k[1]; me.vz += m.k[2]; me.ground = false; }
    const by = actors.get(m.by); if (by) { const i = document.createElement('i'); i.style.transform = `rotate(${yaw - Math.atan2(me.x - by.pos.x, me.z - by.pos.z)}rad)`; $('dirs').append(i); setTimeout(() => (i.style.opacity = 0), 500); setTimeout(() => i.remove(), 1200); }
  } else if (m.by === myId && a && mode === 'play') {
    tmp.copy(a.pos); tmp.y += 1.9; tmp.project(cam); if (tmp.z > 1) return;
    const b = document.createElement('b'); b.textContent = m.d; if (m.head) b.className = 'head'; b.style.left = (tmp.x * 50 + 50 + (Math.random() - 0.5) * 4) + '%'; b.style.top = (50 - tmp.y * 50) + '%'; $('nums').append(b); setTimeout(() => b.remove(), 700);
  }
}
function killed(m) {
  const a = actors.get(m.v), p = a ? a.pos : new T.Vector3(me.x, me.y, me.z); if (a) fx.confetti(p, new T.Color(TINTS[who(m.v).c % TINTS.length])); a?.die(m.by);
  if (mode !== 'play') return;
  const li = document.createElement('li'), s = t => { const e = document.createElement('span'); e.textContent = t; return e; };
  if (m.by === myId || m.v === myId) li.className = 'me';
  if (m.by !== m.v) li.append(s(who(m.by).name)); li.insertAdjacentHTML('beforeend', icon(WEAPONS[m.w] ? m.w : 0)); if (m.head) li.insertAdjacentHTML('beforeend', '<em>cabeza</em>'); li.append(s(who(m.v).name));
  $('feed').prepend(li); while ($('feed').children.length > 5) $('feed').lastChild.remove(); setTimeout(() => li.remove(), 6000);
  if (m.v === myId) { alive = false; killer = m.by; deadAt = now; ctl.fire = false; body.add('over'); body.remove('ads', 'scoped'); audio.play('dead'); $('deadt').textContent = m.by === myId ? 'Te volaste solo' : `Te eliminó ${who(m.by).name}`; }
  else if (m.by === myId) {
    multi = now - multiAt < 4 ? multi + 1 : 1; multiAt = now; audio.play('kill'); mark(true);
    note([`Eliminaste a ${who(m.v).name}`, '¡Doble! (•̀ᴗ•́)و', '¡Triple! ᕙ(⇀‸↼‶)ᕗ', '¡El muelle es tuyo! (⌐■_■)'][Math.min(3, multi - 1)], multi > 1 ? `Eliminaste a ${who(m.v).name}` : m.streak >= 5 ? `Racha de ${m.streak}` : '');
  }
}
let noteT; function note(t, sub = '') { const n = $('note'); n.textContent = t; if (sub) { const s = document.createElement('small'); s.textContent = sub; n.append(s); } n.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => n.classList.remove('on'), 1700); }
function mark(kill) { const e = $('mark'); e.className = kill ? 'kill' : ''; e.getAnimations().forEach(x => x.cancel()); e.animate([{ opacity: 1, transform: 'rotate(45deg) scale(1.35)' }, { opacity: 1, transform: 'rotate(45deg) scale(1)', offset: 0.3 }, { opacity: 0, transform: 'rotate(45deg) scale(1)' }], kill ? 420 : 220); }

const ranked = () => [...roster].sort((a, b) => b.k - a.k || a.d - b.d);
function drawBoard() {
  const l = ranked();
  $('rows').replaceChildren(...l.map(p => { const tr = document.createElement('tr'); if (p.id === myId) tr.className = 'me'; tr.style.setProperty('--c', TINTS[p.c % TINTS.length]); for (const v of [p.name, p.k, p.d]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } if (p.bot) { const s = document.createElement('small'); s.textContent = ' bot'; tr.firstChild.append(s); } return tr; }));
  const i = l.findIndex(p => p.id === myId); if (i >= 0) { $('rank').textContent = `${i + 1}.º con ${l[i].k}`; const o = l[i ? 0 : 1]; $('lead').textContent = o ? `${o.name} ${o.k}` : ''; }
}
function endRound() {
  if (mode !== 'play') return; const l = ranked(), win = l[0]?.id === myId;
  $('boardt').textContent = win ? '¡Mandas en el puerto! ٩(◕‿◕)۶' : `Gana ${l[0]?.name ?? ''} (¬‿¬)`; body.add('scores'); body.remove('ads', 'scoped', 'over'); ctl.fire = false; audio.play('end');
}

// ---------- Armas propias ----------
function arm(i, quiet) { if (!WEAPONS[i]) return; if (i !== w) lastW = w; else if (!quiet) return; w = i; reload = 0; drawT = 0.28; cool = Math.max(cool, 0.22); if (!quiet) audio.play('swap'); [...$('slots').children].forEach((e, k) => e.classList.toggle('on', k === i)); }
function startReload() { const W = WEAPONS[w]; if (reload || ammo[w] >= W.mag || !alive || (W.rocket && rockets <= 0)) return; reload = W.reload; audio.play('reload'); }
const aim = new T.Vector3();
function fire() {
  const W = WEAPONS[w]; if (reload || cool > 0 || phase !== 'play') return;
  if (ammo[w] <= 0) { if (W.rocket && rockets <= 0) { if (ctl.tapped) { audio.play('empty'); note('Sin cohetes', 'Busca las cajas verdes'); } } else startReload(); ctl.tapped = false; return; }
  if (!W.auto && !ctl.tapped) return; ctl.tapped = false;
  ammo[w]--; cool = W.delay; recoil = 1;
  const d0 = dirOf(yaw, pitch + kickP), eye = { x: cam.position.x, y: cam.position.y, z: cam.position.z };
  const moving = Math.hypot(me.vx, me.vz) / 8.2, sp = (W.spread + (W.spread - W.ads) * -ads) * (1 + (moving * 0.5 + (me.ground ? 0 : 0.8)) * (1 - ads * 0.6)) + bloom * 0.02 * (1 - ads * 0.65);
  bloom = Math.min(1, bloom + (W.auto ? 0.13 : 0.4)); kickP += W.kick * (1 - ads * 0.35); yaw += (Math.random() - 0.5) * W.kick * 0.5; if (!calm) shake = Math.min(1, shake + W.kick * 2.4);
  audio.play('shot' + w); vflash.visible = true; vflash.material.opacity = 1; vflash.scale.setScalar(w ? 0.55 : 0.34); vflash.material.rotation = Math.random() * 6; fx.light.position.copy(cam.position); fx.light.intensity = 18;
  const g = guns[w], tip = tmp.set(0, 0.08, -g.userData.tip); g.localToWorld(tip); vflash.position.copy(tip);
  const from = aim.set(tip.x * 0.9, tip.y * 0.9, tip.z).applyQuaternion(cam.quaternion).add(cam.position).clone();
  if (W.rocket) {
    const start = new T.Vector3(eye.x + d0.x * 0.5, eye.y + d0.y * 0.5 - 0.05, eye.z + d0.z * 0.5), r = fx.rocket(myId, start, d0);
    ses.send({ t: 'f', w, e: [[r3(d0.x), r3(d0.y), r3(d0.z)]] });
    r.mine = (r, hit) => { const p = r.o.position; let boom = !!hit; for (const a of actors.values()) if (a.alive) { const h = heightOf(a.fl & 1); if (Math.hypot(a.pos.x - p.x, a.pos.z - p.z) < 0.75 && p.y > a.pos.y - 0.3 && p.y < a.pos.y + h + 0.2) boom = true; } if (boom) detonate(p.clone().addScaledVector(tmp.set(d0.x, d0.y, d0.z), -0.12)); };
    return;
  }
  const ends = [], hits = new Map();
  for (let i = 0; i < W.pellets; i++) {
    const d = spreadDir(d0, sp), wall = world.raycast(eye, d, 150); let t = wall ? wall.t : 150, hit = null, head = false;
    for (const [id, a] of actors) if (a.alive) { const h = rayPlayer(eye, d, a.pos, a.fl & 1, t); if (h) { t = h.t; hit = id; head = h.head; } }
    const p = new T.Vector3(eye.x + d.x * t, eye.y + d.y * t, eye.z + d.z * t); ends.push([r2(p.x), r2(p.y), r2(p.z)]); if (W.pellets === 1 || i % 2) fx.tracer(from, p);
    if (hit !== null) { const h = hits.get(hit) || { d: 0, head: false }; h.d += W.dmg * (head ? W.head : 1) * falloff(W, t); h.head ||= head; hits.set(hit, h); fx.hit(p, TINTS[who(hit).c % TINTS.length]); actors.get(hit).flash = 1; } else if (wall) fx.impact(p, wall);
  }
  if (w < 2) fx.shell(from.clone().addScaledVector(tmp.set(d0.x, d0.y, d0.z), -0.4), d0);
  ses.send({ t: 'f', w, e: ends });
  for (const [v, h] of hits) { ses.send({ t: 'h', w, v, d: r2(h.d), head: h.head }); mark(false); audio.play(h.head ? 'head' : 'hit'); }
}
function detonate(p) {
  ses.send({ t: 'x', p: [r2(p.x), r2(p.y), r2(p.z)] }); blast(p, myId);
  for (const [v, a] of actors) if (a.alive) { const d = splashDamage(world, p, a.pos, a.fl & 1); if (d) { ses.send({ t: 'h', w: 3, v, d, k: knock(p, a.pos, d) }); mark(false); audio.play('hit'); } }
  if (alive) { const d = splashDamage(world, p, me, me.sliding > 0); if (d) ses.send({ t: 'h', w: 3, v: myId, d, k: knock(p, me, d) }); }
}

// ---------- Entrada ----------
const lock = () => { if (!touch) { try { const r = $('view').requestPointerLock({ unadjustedMovement: true }); r?.catch?.(() => $('view').requestPointerLock()?.catch?.(() => {})); } catch {} } };
function pause(on) { if (mode !== 'play') return; body.toggle('paused', on); if (on) { keys.clear(); ctl.fire = ctl.ads = false; $('share').hidden = !ses.code; $('sharec').textContent = ses.code || ''; document.exitPointerLock?.(); } else lock(); }
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'play' && !touch) pause(true); });
addEventListener('mousemove', e => { if (mode !== 'play' || touch || paused() || (!document.pointerLockElement && !e.buttons)) return; look(e.movementX, e.movementY, 0.0021); });
function look(dx, dy, k) { if (!alive) return; const z = cam.fov / 78; yaw -= dx * k * cfg.sens * z; pitch = clamp(pitch - dy * k * cfg.sens * z, -1.52, 1.52); swayX = clamp(swayX + dx * 0.0009, -0.05, 0.05); swayY = clamp(swayY + dy * 0.0009, -0.04, 0.04); }
addEventListener('mousedown', e => { audio.unlock(); if (touch || mode !== 'play' || paused() || e.target.closest('button,input')) return; if (!document.pointerLockElement) lock(); if (e.button === 0) ctl.fire = ctl.tapped = true; if (e.button === 2) ctl.ads = true; });
addEventListener('mouseup', e => { if (e.button === 0) ctl.fire = false; if (e.button === 2) ctl.ads = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (mode === 'play' && !paused()) arm((w + (e.deltaY > 0 ? 1 : 3)) % 4); }, { passive: true });
addEventListener('keydown', e => {
  if (mode !== 'play') return; if (e.code === 'Tab') { e.preventDefault(); if (phase === 'play') { $('boardt').textContent = 'Marcador'; body.add('scores'); } return; }
  if (e.code === 'Escape' && !document.pointerLockElement && !e.repeat) return pause(!paused());
  if (paused()) return; if (/^(Space|Arrow|Control)/.test(e.code)) e.preventDefault(); keys.add(e.code);
  if (/^Digit[1-4]$/.test(e.code)) arm(+e.code[5] - 1); if (e.code === 'KeyR') startReload(); if (e.code === 'KeyQ') arm(lastW);
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Tab' && phase === 'play') body.remove('scores'); });
addEventListener('blur', () => { keys.clear(); ctl.fire = false; });
if (touch) {
  let sid = null, lid = null, sx = 0, sy = 0, lx = 0, ly = 0; const knob = $('stick').firstElementChild;
  addEventListener('pointerdown', e => { if (mode !== 'play' || paused() || e.target.closest('button,#slots')) return; if (e.clientX < innerWidth * 0.45 && sid === null) { sid = e.pointerId; sx = e.clientX; sy = e.clientY; } else if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  addEventListener('pointermove', e => { if (e.pointerId === sid) { let x = (e.clientX - sx) / 52, y = (e.clientY - sy) / 52; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; ctl.mx = x; ctl.my = -y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`; } else if (e.pointerId === lid) { look(e.clientX - lx, e.clientY - ly, 0.0062); lx = e.clientX; ly = e.clientY; } });
  const up = e => { if (e.pointerId === sid) { sid = null; ctl.mx = ctl.my = 0; knob.style.transform = ''; } if (e.pointerId === lid) lid = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const hold = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); on(e); }); if (off) for (const t of ['pointerup', 'pointercancel']) addEventListener(t, off); };
  // El botón de disparo también gira la vista al arrastrar
  hold('tfire', e => { ctl.fire = ctl.tapped = true; if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } $('tfire').dataset.p = e.pointerId; }, e => { if (+$('tfire').dataset.p === e.pointerId) ctl.fire = false; });
  hold('tjump', e => { ctl.jump = true; $('tjump').dataset.p = e.pointerId; }, e => { if (+$('tjump').dataset.p === e.pointerId) ctl.jump = false; });
  hold('tslide', e => { ctl.slide = true; $('tslide').dataset.p = e.pointerId; }, e => { if (+$('tslide').dataset.p === e.pointerId) ctl.slide = false; });
  hold('tads', () => (ctl.ads = !ctl.ads)); hold('treload', startReload); hold('tmenu', () => pause(true)); $('slots').addEventListener('pointerdown', e => { const l = e.target.closest('li'); if (l) arm(+l.dataset.i); });
}

// ---------- Menú ----------
const WHY = { 'sin-red': 'No hay conexión con el intermediario.', llena: 'La sala está llena (╥﹏╥)', timeout: 'No se pudo conectar con el anfitrión.', nadie: 'Esa sala ya no existe.', ocupado: 'La sala está ocupada; intenta otra vez.' };
let busy = false;
async function start(kind, code) {
  if (busy) return; busy = true; audio.unlock(); nameNow = cleanName($('name').value); store.set('name', nameNow); $('name').value = nameNow;
  document.querySelectorAll('#menu button').forEach(b => (b.disabled = true)); $('status').textContent = kind === 'solo' ? '' : 'Buscando rivales…'; lock(); let offline = '';
  try {
    let s; try { s = kind === 'solo' ? localSession(nameNow) : kind === 'quick' ? await quickMatch(nameNow) : await openCode(code, nameNow); } catch (e) { if (kind !== 'quick') throw e; offline = WHY[e.message] || 'Sin conexión.'; s = localSession(nameNow); }
    retry = kind === 'solo' || offline ? null : [kind, code]; s.onclose = () => {}; useSession(s, 'play'); s.onclose = lost;
    if (s.code) history.replaceState(null, '', '#' + s.code);
    if (offline) note('Jugando con bots', offline); else if (s.code && s.host) note('Sala ' + s.code, 'Pausa para copiar el enlace e invitar'); else note('¡A pelear!', s.online && !s.host ? 'Conectado' : '');
    if (!touch && !document.pointerLockElement) pause(true);
  } catch (e) { $('status').textContent = WHY[e.message] || 'Algo falló; intenta de nuevo.'; document.exitPointerLock?.(); }
  busy = false; document.querySelectorAll('#menu button').forEach(b => (b.disabled = false));
}
function lost() { const r = retry; menu('Se fue el anfitrión. Buscando relevo…'); if (r) setTimeout(() => start(...r), 300 + Math.random() * 900); }
$('name').value = store.get('name', '') || 'Marinero' + (10 + Math.floor(Math.random() * 89));
$('quick').onclick = () => start('quick'); $('solo').onclick = () => start('solo'); $('make').onclick = () => start('code', newCode());
$('joinf').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); if (!validCode(c)) { $('status').textContent = 'El código tiene 5 letras o números.'; return; } $('code').blur(); start('code', c); };
$('resume').onclick = () => pause(false); $('leave').onclick = () => { retry = null; history.replaceState(null, '', location.pathname + location.search); menu(); };
$('copy').onclick = async () => { const u = location.origin + location.pathname + '#' + ses.code; try { await navigator.clipboard.writeText(u); $('copy').textContent = '¡Copiado! (＾▽＾)'; } catch { $('copy').textContent = ses.code; } setTimeout(() => ($('copy').textContent = 'Copiar enlace'), 1800); };
$('sens').value = cfg.sens; $('vol').value = cfg.vol; audio.setVolume(cfg.vol);
$('sens').oninput = e => { cfg.sens = +e.target.value; store.set('sens', cfg.sens); }; $('vol').oninput = e => { cfg.vol = +e.target.value; store.set('vol', cfg.vol); audio.setVolume(cfg.vol); };
const readHash = () => { const h = location.hash.slice(1).toUpperCase(); if (validCode(h) && mode === 'menu') { $('code').value = h; $('status').textContent = 'Te invitaron a la sala ' + h + '. Pulsa Entrar.'; } };
addEventListener('hashchange', readHash);

// ---------- Bucle ----------
function control(dt) {
  const on = alive && phase === 'play' && !paused(), k = c => keys.has(c);
  let x = ctl.mx + (k('KeyD') || k('ArrowRight')) - (k('KeyA') || k('ArrowLeft')), z = ctl.my + (k('KeyW') || k('ArrowUp')) - (k('KeyS') || k('ArrowDown'));
  if (!on) x = z = 0; const l = Math.max(1, Math.hypot(x, z)); x /= l; z /= l;
  const W = WEAPONS[w], slow = 1 - ads * 0.42, s = Math.sin(yaw), c = Math.cos(yaw), wasAir = !me.ground, vy = me.vy, wasSlide = me.sliding > 0;
  if (alive) world.move(me, { x: (c * x - s * z) * slow, z: (-s * x - c * z) * slow }, on && (k('Space') || ctl.jump), on && (k('ShiftLeft') || k('ShiftRight') || k('KeyC') || ctl.slide), dt);
  if (wasAir && me.ground && vy < -6) { audio.play('land'); recoil = Math.max(recoil, 0.3); } if (!wasSlide && me.sliding) audio.play('slide');
  const v = Math.hypot(me.vx, me.vz); if (me.ground && !me.sliding && v > 2) { stepT += v * dt; bobT += v * dt; if (stepT > 2.5) { stepT = 0; audio.play('step'); } }
  cool -= dt; bloom = Math.max(0, bloom - dt * 2.4); kickP *= Math.exp(-dt * 9); recoil *= Math.exp(-dt * 13); drawT = Math.max(0, drawT - dt);
  if (reload && (reload -= dt) <= 0) { reload = 0; if (W.rocket) { rockets--; ammo[w] = 1; } else ammo[w] = W.mag; audio.play('reload2'); }
  const want = on && ctl.ads && !reload && !drawT ? 1 : 0; ads += (want - ads) * Math.min(1, dt * 15);
  if (on && ctl.fire) fire(); else if (on && !reload && ammo[w] === 0) startReload(); if (!ctl.fire) ctl.tapped = false;
  if ((sendT += dt) > 1 / 30) { sendT = 0; if (alive) ses.send({ t: 's', life, s: [r2(me.x), r2(me.y), r2(me.z), r3(yaw % 6.283185), r3(pitch), w, (me.sliding ? 1 : 0) | (me.ground ? 2 : 0) | (ads > 0.5 ? 4 : 0)] }); }
}

const V0 = new T.Vector3();
function view(dt) {
  const W = WEAPONS[w], scoped = w === 2 && ads > 0.85;
  if (mode === 'menu') { // paseo sobre el puerto
    const t = now * 0.06 + 0.9, tight = innerWidth > 800 ? 1 : 0; cam.position.set(Math.cos(t) * 25, 9.5 + Math.sin(now * 0.17) * 2, 10 + Math.sin(t) * 13); V0.set(Math.cos(t * 0.7) * 3, 3.4, -7); cam.lookAt(V0); cam.fov = 62; if (tight) cam.setViewOffset(innerWidth, innerHeight, -210, 0, innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix(); rig.visible = false; return;
  }
  if (cam.view) cam.clearViewOffset();
  const want = me.sliding ? 0.95 : 1.6; if (Math.abs(me.y + want - eyeY) > 1.6) eyeY = me.y + want; else eyeY += (me.y + want - eyeY) * Math.min(1, dt * 18);
  const bob = calm ? 0 : 1 - ads * 0.85, bx = Math.sin(bobT * 1.25) * 0.012 * bob, by = Math.abs(Math.cos(bobT * 1.25)) * 0.018 * bob; shake = Math.max(0, shake - dt * 2.6); const sh = calm ? 0 : shake * shake * 0.05;
  if (alive || phase === 'end') { cam.position.set(me.x, eyeY + by, me.z); cam.rotation.set(clamp(pitch + kickP, -1.55, 1.55) + (Math.random() - 0.5) * sh, yaw + (Math.random() - 0.5) * sh, me.sliding ? 0.05 : 0); }
  else { const k = Math.min(1, (now - deadAt) * 1.6); V0.set(me.x, me.y + 1.2 + k * 2.2, me.z); const h = world.raycast({ x: me.x, y: me.y + 0.9, z: me.z }, { x: 0, y: 1, z: 0 }, 4); if (h) V0.y = Math.min(V0.y, me.y + 0.9 + h.t - 0.25); cam.position.copy(V0); const a = actors.get(killer); if (a && a.root.visible) { const y0 = Math.atan2(V0.x - a.pos.x, V0.z - a.pos.z); yaw += Math.atan2(Math.sin(y0 - yaw), Math.cos(y0 - yaw)) * Math.min(1, dt * 5); pitch += (Math.atan2(a.pos.y + 1 - V0.y, Math.hypot(a.pos.x - V0.x, a.pos.z - V0.z)) - pitch) * Math.min(1, dt * 5); } cam.rotation.set(pitch, yaw, 0); }
  const speed = Math.hypot(me.vx, me.vz), base = 78 + (me.sliding ? 6 : Math.min(2, speed * 0.2)); cam.fov += (base + (W.fov - base) * ads - cam.fov) * Math.min(1, dt * 22); cam.updateProjectionMatrix();
  body.toggle('ads', ads > 0.5); body.toggle('scoped', scoped);
  // Arma en primera persona
  rig.visible = alive && !scoped && phase === 'play'; guns.forEach((g, i) => (g.visible = i === w)); const g = guns[w], u = g.userData; swayX *= Math.exp(-dt * 9); swayY *= Math.exp(-dt * 9);
  const hipX = 0.2, hipY = w === 3 ? -0.2 : -0.215, adsY = [-0.141, -0.1, -0.124, -0.18][w], draw = drawT / 0.28, rk = reload ? 1 - reload / W.reload : 0, dip = reload ? Math.sin(Math.min(1, rk * 1.15) * Math.PI) : 0;
  g.position.set(hipX * (1 - ads) + bx * 1.6 - swayX * (1 - ads * 0.7), hipY + (adsY - hipY) * ads - by * 0.9 + swayY * (1 - ads * 0.7) - draw * 0.3 - dip * 0.1, -0.42 + ads * 0.1 + recoil * [0.05, 0.12, 0.12, 0.14][w]);
  g.rotation.set(recoil * [0.05, 0.22, 0.16, 0.14][w] * (1 - ads * 0.6) - draw * 0.9 - dip * 0.35 + swayY, swayX * 1.4 + 0.04 * (1 - ads), dip * 0.55 + (me.sliding ? 0.25 : 0));
  if (u.mag) { u.mag.visible = w !== 3 || ammo[3] > 0 || rk > 0.7; if (w !== 3) u.mag.position.y = u.magY - (reload ? Math.sin(clamp((rk - 0.15) / 0.65, 0, 1) * Math.PI) * 0.35 : 0); }
  if (u.move) { const since = W.delay - cool, p = w === 0 ? recoil : since > 0.25 && since < 0.7 && cool > 0 ? Math.sin((since - 0.25) / 0.45 * Math.PI) : 0; u.move.position.z = u.moveZ + p * (w === 1 ? 0.14 : 0.07); }
  vflash.material.opacity -= dt * 18; if (vflash.material.opacity <= 0) vflash.visible = false;
}

const last = {}; const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function hud(dt) {
  const s = Math.max(0, Math.ceil(left)); put('clock', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); $('clock').classList.toggle('low', s <= 15 && phase === 'play'); if (phase === 'play' && s <= 5 && s > 0 && last.tick !== s) { last.tick = s; audio.play('tick'); }
  const h = clamp(Math.ceil(hp), 0, 100); put('hp', String(h)); $('hpb').style.transform = `scaleX(${h / 100})`; $('hpb').classList.toggle('low', h < 35);
  put('mag', String(ammo[w])); put('res', w === 3 ? `+${rockets}` : `/ ${WEAPONS[w].mag}`); $('arms').classList.toggle('rel', reload > 0); $('rel').style.transform = `scaleX(${reload ? 1 - reload / WEAPONS[w].reload : 0})`;
  $('cross').style.setProperty('--g', `${5 + (WEAPONS[w].spread * 420 * (1 - ads)) + bloom * 14 + Math.hypot(me.vx, me.vz) * 0.7 + (me.ground ? 0 : 8)}px`);
  hurtA = Math.max(0, hurtA - dt * 1.4); $('hurt').style.opacity = alive ? Math.max(hurtA, h < 35 ? 0.35 : 0) : hurtA * 0.4;
  if (!alive && phase === 'play') put('deadc', `Vuelves en ${Math.max(1, Math.ceil(3 - (now - deadAt)))}`); if (phase === 'end') put('boardn', `Nueva ronda en ${s}`); else put('boardn', '');
}

let prev = performance.now();
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - prev) / 1000; prev = t; const dt = clamp(raw, 0.001, 0.05); now += dt;
  if (raw > 0.026 && raw < 0.2) slowFrames++; else slowFrames = Math.max(0, slowFrames - 0.5); if (slowFrames > 90 && ratio > 0.6) { ratio = Math.max(0.6, ratio * 0.8); slowFrames = 0; resize(); }
  if (clock !== null) clock += dt; for (const a of actors.values()) a.update(dt, clock - 0.1);
  if (mode === 'play') { control(dt); hud(dt); } view(dt); fx.update(dt); animate(now);
  items.forEach((it, i) => { it.g.rotation.y = now * 1.4 + i; it.g.position.y = it.y + 0.7 + Math.sin(now * 2 + i) * 0.08; });
  for (const a of actors.values()) if (a.alive && mode === 'play') { tmp.set(a.pos.x, a.pos.y + 1.6, a.pos.z); a.tag.visible = cam.position.distanceTo(tmp) < 45 && world.clear(cam.position, tmp); } else a.tag.visible = false;
  renderer.clear(); renderer.render(scene, cam); if (mode === 'play' && rig.visible) { renderer.clearDepth(); renderer.render(vscene, vcam); }
}
document.fonts.load('700 54px "Saira Semi Condensed"').finally(() => { menu(); readHash(); requestAnimationFrame(frame); });
if (location.hostname === 'localhost') window.__pp = { me, world, actors: () => actors, get s() { return { mode, hp, alive, w, ammo, rockets, phase, left, roster, host: ses?.host, fps: slowFrames, ratio }; }, look: (y, p) => { yaw = y; pitch = p; }, ctl, arm, ses: () => ses, info: () => renderer.info.render };
