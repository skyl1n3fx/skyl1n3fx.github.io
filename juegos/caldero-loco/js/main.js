// Une todo: escena, cámara, entrada, sesión de red e interfaz.
import * as T from 'three';
import { TEAM } from './kit.js';
import { Stage } from './stage.js';
import { Chef, LOOKS } from './models.js';
import { Fx } from './fx.js';
import { Overlay } from './overlay.js';
import { Hud, $, el } from './hud.js';
import { Input } from './input.js';
import { Mirror } from './mirror.js';
import { COUNT, TIME, step, discIn, grid, cell, around, route, clear, where, inside } from './kitchens.js';
import { isIng, isBowl, stateOf, total } from './items.js';
import { target, work, gap, deal, SPEED, DASH_V, DASH_T, DASH_CD, NO, GRAB } from './rules.js';
import { cleanName, goals, FACES } from './match.js';
import { plan } from './bots.js';
import * as net from './net.js';
import * as snd from './audio.js';

const now = () => performance.now() / 1000, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), S2 = Math.SQRT1_2, calm = matchMedia('(prefers-reduced-motion: reduce)');
// ---------- Ajustes ----------
const set = { name: '', c: Math.floor(Math.random() * 6), vol: 0.7, mus: 0.4, shake: !calm.matches, qual: 'auto', guide: true, played: 0, kitchen: 0, mode: 'coop', bots: 2, stars: '000000', best: '0,0,0,0,0,0' };
try { const s = JSON.parse(localStorage.getItem('caldero-loco') || '{}'); for (const k in set) if (typeof s[k] === typeof set[k]) set[k] = s[k]; } catch { /* sin almacenamiento */ }
set.c = clamp(set.c | 0, 0, 5); set.kitchen = clamp(set.kitchen | 0, 0, COUNT - 1); set.bots = clamp(set.bots | 0, 0, 3); if (!['auto', 'alta', 'baja'].includes(set.qual)) set.qual = 'auto'; if (set.mode !== 'duelo') set.mode = 'coop'; if (!/^[0-3]{6}$/.test(set.stars)) set.stars = '000000'; if (!/^\d{1,5}(,\d{1,5}){5}$/.test(set.best)) set.best = '0,0,0,0,0,0';
const save = () => { try { localStorage.setItem('caldero-loco', JSON.stringify(set)); } catch { /* idem */ } };

// ---------- Escena ----------
let gl; try { gl = new T.WebGLRenderer({ canvas: $('view'), antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { hudless(); throw new Error('sin WebGL'); }
function hudless() { const t = $('toast'); t.textContent = 'Tu navegador no pudo abrir WebGL. Prueba activando la aceleración por hardware.'; t.classList.add('on'); }
gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = 1.04; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(22, 1, 4, 120), SKY = new T.Color('#d3dfba');
{ // Reflejos del esmalte: un cielo claro y dos ventanas cálidas
  const s = new T.Scene(); s.background = new T.Color('#b7c3b0'); s.add(new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ float h = p.y/20.; vec3 c = mix(vec3(.62,.5,.36), vec3(.93,.94,.86), smoothstep(-.25,.3,h)); c = mix(c, vec3(.72,.86,.9), smoothstep(.3,1.,h)); gl_FragColor = vec4(c,1.); }' })));
  for (const [x, y, z, w, h, k] of [[-11, 9, 4, 7, 6, 9], [-6, 10, 10, 4, 6, 7], [8, 12, -4, 6, 3, 2.4]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k * 0.95, k * 0.84), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(s, 0.02).texture; scene.environmentIntensity = 0.62; p.dispose();
}
const sun = new T.DirectionalLight('#ffe6bd', 2.7), hemi = new T.HemisphereLight('#eef6ff', '#d9a878', 0.55); sun.castShadow = true; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; scene.add(sun, sun.target, hemi); scene.fog = new T.Fog(SKY, 44, 72);
{ const c = sun.shadow.camera; c.left = c.bottom = -10.5; c.right = c.top = 10.5; c.near = 2; c.far = 46; }
const hud = new Hud(), fx = new Fx(scene), stage = new Stage(scene, fx), over = new Overlay($('over'), cam), input = new Input($('view'), $('stick'));
// Retratos de cada cacharro para el menú y el resultado
const SHOTS = (() => { const s = new T.Scene(); s.environment = scene.environment; s.environmentIntensity = 0.7; const l = new T.DirectionalLight('#fff0d5', 2.6); l.position.set(-2, 3, 3); s.add(l, new T.HemisphereLight('#fff', '#d9a878', 0.7)); const c = new T.PerspectiveCamera(20, 1, 0.1, 20); c.position.set(0.8, 1.35, 3.6); c.lookAt(0, 0.5, 0); gl.setPixelRatio(1); gl.setSize(1080, 190, false); c.aspect = 180 / 190; c.updateProjectionMatrix(); gl.setClearAlpha(0); gl.setScissorTest(true);
  LOOKS.forEach((L, i) => { const h = new Chef(s, i, null); h.update({ x: 0, y: 0, fx: 0.12, fy: 1, speed: 0 }, 0.3, 1.2); h.root.rotation.y = 0.12; h.face.scale.y = 1; gl.setViewport(180 * i, 0, 180, 190); gl.setScissor(180 * i, 0, 180, 190); gl.render(s, c); h.dispose(); }); gl.setScissorTest(false);
  const all = el('canvas'); all.width = 1080; all.height = 190; const a = all.getContext('2d', { willReadFrequently: true }); a.drawImage(gl.domElement, 0, 0); // una sola lectura de la tarjeta gráfica para los seis
  const out = LOOKS.map((L, i) => { const one = el('canvas'); one.width = 180; one.height = 190; one.getContext('2d', { willReadFrequently: true }).drawImage(all, -180 * i, 0); return one.toDataURL(); }); scene.background = SKY; return out; })();

let pr = 1, top = 1.75;
function quality() { const low = set.qual === 'baja'; top = Math.min(devicePixelRatio || 1, low ? 0.85 : 1.75); pr = set.qual === 'auto' ? Math.min(top, 1.5) : top; const s = low ? 1024 : 2048; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } size(); }
function size() { gl.setPixelRatio(pr); gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); over.size(); rig.snap = true; }

// ---------- Sesión ----------
let ses = null, mir = new Mirror(), mode = 'menu', busy = 0, paused = false, shake = 0, guide = null, guideAt = 0, tickS = 99, lastTurn = false, shown = false, warnAt = 0; const chefs = new Map();
const me = { x: 5, y: 5, fx: 0, fy: 1, vx: 0, vy: 0, dash: 0, cd: 0, life: -1, send: 0, still: 0, use: -2, tg: null, aim: false, speed: 0, goal: null, path: null, repath: 0, foot: 0 };
const who = () => ({ name: cleanName(set.name || 'Cacharro'), c: set.c, kitchen: set.kitchen, mode: set.mode, size: set.mode === 'duelo' ? 4 : 1 + set.bots });
function begin(s, m) {
  ses?.close(); ses = s; mode = m; paused = false; for (const c of chefs.values()) c.dispose(); chefs.clear(); hud.clear(); over.pops = []; over.nos = []; over.says.clear(); guide = null;
  mir = new Mirror(event); s.onmsg = x => { try { mir.recv(x, now()); } catch (e) { console.warn('mensaje ignorado', e.message); } }; s.onclose = lost; document.body.dataset.mode = m; s.start();
  if (m === 'game') { input.reset(); hud.veil(null); hud.room(s.code); hud.legend(); } else hud.room(null); rig.snap = m !== 'game';
}
const menu = () => { busy++; $('result').hidden = true; begin(net.localSession(null, { size: 4, kitchen: set.kitchen, mode: set.mode }), 'menu'); if (location.hash) history.replaceState(null, '', location.pathname + location.search); shelf(); };
const solo = seed => begin(net.localSession(who(), { seed }), 'game');
async function connect(job, text, onfail) {
  const id = ++busy; snd.unlock(); hud.veil('dWait'); $('waitText').textContent = text;
  try { const s = await job(); if (id !== busy) { s.close(); return null; } begin(s, 'game'); if (s.code) history.replaceState(null, '', location.pathname + location.search + '#' + s.code); return s; } catch (e) { if (id !== busy) return null; onfail(e.message); return null; }
}
const noNet = () => { solo(); hud.toast('No hay conexión con otras cocinas: juegas con bots. (^_^;)'); };
async function lost() { // el anfitrión se fue: seguimos con la cocina como estaba
  const old = ses, seed = mir.save(), p = mir.me, w = { ...who(), c: p?.c ?? set.c, seat: p?.seat, kitchen: seed.kitchen, mode: seed.mode, size: clamp(mir.players.size, 1, 4) }, id = ++busy; hud.toast('El anfitrión se fue. Buscando relevo…'); ses = null;
  try { const s = await net.rejoin(old, w, seed); if (id !== busy) return s.close(); begin(s, 'game'); hud.toast(s.host ? 'Ahora la cocina vive en tu navegador.' : 'Seguimos cocinando.'); }
  catch { if (id === busy) { begin(net.localSession(w, { seed }), 'game'); hud.toast('Se cortó la conexión: sigues con bots. (^_^;)'); } }
}

// ---------- Sucesos ----------
const named = id => mir.players.get(id), pan = x => clamp((x - 5) / 6, -1, 1) * 0.6, sound = (n, x = 0, at = null, k = 0.55) => { if (mode === 'game') at === null ? snd.play(n, x) : snd.play(n, x, k, pan(at)); };
const bump = v => { if (set.shake && !calm.matches && mode === 'game') shake = Math.max(shake, v); };
const HINT = { [NO.chop]: 'knife', [NO.full]: 'no', [NO.order]: 'no', [NO.busy]: 'no', [NO.bowl]: 'b0000', [NO.hot]: 'w', [NO.plain]: 'no', [NO.wait]: 'pot', [NO.wash]: 'bubbles' };
const JUICE = [['#d8412c', '#fff3df'], ['#f7c026', '#fff0b0'], ['#2f63bd'], ['#f4efe0'], ['#93c253', '#6aa63c'], ['#f0d9ae']];
function sync() { for (const [id, c] of chefs) { const p = named(id), team = mir.mode === 'duelo' ? p?.team : null; if (!p || c.look !== p.c || c.team !== team) { c.dispose(); chefs.delete(id); } } for (const p of mir.players.values()) if (!chefs.has(p.id)) chefs.set(p.id, new Chef(scene, p.c, mir.mode === 'duelo' ? p.team : null)); }
function setStage() {
  stage.load(mir.K, mir.mode === 'duelo'); sync(); hud.clear(); tickS = 99; shown = false; snd.setTense(false); $('result').hidden = true; $('veil').hidden || paused || !$('dRoom').hidden || hud.veil(null); me.goal = null; me.use = -2; me.aim = false; me.vx = me.vy = 0; guide = null; lastTurn = false; document.body.dataset.phase = mir.phase; if (mode === 'game' && mir.phase !== 'end') hud.title(mir.K, mir.mode === 'duelo');
  if (mir.phase === 'end' && mode === 'game') finish();
}
const at = e => { if (e.s >= 0) return stage.spot(e.s, mir.t, 0.1); const p = named(e.id); return p ? [p.x, 0.6, p.y] : [e.a ?? 5, 0.1, e.b ?? 5]; };
function event(type, e) {
  switch (type) {
    case 'hi': case 'stage': setStage(); if (type === 'hi') guests(); return;
    case 'spawn': if (e.id === mir.id) { me.x = e.x; me.y = e.y; me.fx = e.fx; me.fy = e.fy; me.life = e.life; me.vx = me.vy = 0; } return;
    case 'roster': sync(); guests(); return;
    case 'orders': return;
    case 'wait': if (mode === 'game' && !ses?.host) hud.tip('Ya estás en la cocina. Falta que su anfitrión empiece.'); return;
    case 'again': hud.ready = e.of > 1 ? `Listos: ${e.n} de ${e.of}. ` : ''; return;
    case 'phase': document.body.dataset.phase = e; hud.tip(''); if (e === 'play') { sound('go'); if (mode === 'game') { hud.count('¡Fuegos!'); hud.title(null); } } else if (e === 'end') finish(); return;
    case 'emote': over.say(e.id, FACES[e.i]); if (named(e.id)) { sound('emote', named(e.id).c + e.i * 8, named(e.id).x, 0.7); chefs.get(e.id)?.kick(4); } return;
  }
  const own = e.id === mir.id && mode === 'game', p = at(e), x = own ? null : p[0], ch = chefs.get(e.id), st = e.s >= 0 ? mir.st[e.s] : null; if (document.hidden) return;
  if (own && ['pick', 'drop', 'basket', 'plate', 'dose', 'ladle', 'feed', 'snack', 'trash', 'soak'].includes(type) && now() < (me.heard?.[type] || 0)) { me.heard[type] = 0; return; } // ya sonó al pulsar
  if (ch && e.s >= 0) ch.grab();
  react(type, e, p, x, ch, st, own);
}
function react(type, e, p, x, ch, st, own) {
  const [X, Y, Z] = p, ing = c => (isIng(c) ? JUICE[+c[1]] : ['#fcf6e7']);
  switch (type) {
    case 'pick': case 'basket': case 'drop': case 'soak': case 'trash': sound(type, 0, x); if (e.s >= 0) stage.pop(e.s, type === 'pick' ? 3 : -5); ch?.kick(type === 'drop' ? -1.5 : 2); if (type === 'trash') { fx.burst(X, 0.9, Z, '#c67f55', 8, 1.5, 0.05); } if (type === 'soak') fx.burst(X, 0.95, Z, ['#a9dfe6', '#ffffff'], 14, 2, 0.05); break;
    case 'plate': sound('plate', 0, x); stage.pop(e.s, 5); ch?.kick(2.5); fx.burst(X, Y + 0.15, Z, ['#93c253', '#fffaf0'], 7, 1.4, 0.04); break;
    case 'dose': { const n = total(st.liq); sound('dose', n, x, 0.8); const c = stage.tops[e.s].l.material.uniforms.uIn.value; ch?.kick(3); fx.burst(X, 1.1, Z, '#' + stageColor(st), 16, 2.1, 0.06, 3.4); fx.burst(X, 1.1, Z, '#' + c.getHexString(), 8, 1.4, 0.05, 4); if (own) bump(0.12); break; }
    case 'boil': sound('boil', 0, x); break;
    case 'done': sound('done', 0, X, 0.9); for (let i = 0; i < 6; i++) fx.steam(X, 1.1, Z, 1); break;
    case 'burnt': sound('burnt', 0, X, 1); bump(0.4); fx.burst(X, 1.1, Z, ['#3a3532', '#5f574e'], 18, 2.4, 0.08, 4); break;
    case 'fire': sound('fire', 0, X, 1); fx.burst(X, 1, Z, ['#ee7a26', '#fbd25a'], 14, 2, 0.07, 3.6); bump(0.25); break;
    case 'out': sound('out', 0, x, 0.9); for (let i = 0; i < 10; i++) fx.steam(X, 1, Z, 1); ch?.kick(3); break;
    case 'ladle': sound('ladle', 0, x, 0.8); ch?.kick(4); fx.burst(X, 1.15, Z, ['#ffffff', '#fbd25a'], 10, 1.8, 0.05, 3.5); break;
    case 'serve': { sound('serve', e.b, x, 1); stage.cheer(e.s); ch?.kick(6); if (mode === 'game') over.coin(X, 1.5, Z, e.a, e.b); fx.burst(X, 1.3, Z, ['#f2b732', '#fbe08a', '#e2b765'], 26, 2.6, 0.07, 5); if (own) { bump(0.2); stop = 0.05; } hud.justServed = e.c; break; }
    case 'no': if (own) { sound('no'); over.no(e.s, HINT[e.a] || 'no'); ch?.kick(-2); } break;
    case 'shake': sound('shake', 0, x); break;
    case 'cut': sound('cut', 0, x, 0.6); fx.burst(X, Y + 0.1, Z, ing(st?.item), 4, 1.7, 0.045, 2.6); if (st?.item) stage.pop(e.s, -4); break;
    case 'chopped': sound('chopped', 0, x); stage.pop(e.s, 6); fx.burst(X, Y + 0.1, Z, ing(st?.item), 14, 2.2, 0.055, 3); ch?.kick(4); break;
    case 'rub': sound('rub', 0, x, 0.6); for (let i = 0; i < 3; i++) fx.one(X + (Math.random() - 0.5) * 0.5, 0.95, Z + (Math.random() - 0.5) * 0.5, 0, 0.7, 0, i ? '#ffffff' : '#cfeaf0', 0.03, 0.08, 0.6); break;
    case 'clean': sound('clean', 0, x); stage.pop(e.s, 6); fx.burst(X, Y + 0.3, Z, ['#ffffff', '#cfeaf0'], 12, 1.6, 0.05, 3); break;
    case 'pour': sound('pour', 0, x); break; case 'dumped': sound('dumped', 0, x); fx.burst(X, 1, Z, ['#7a6a4a', '#4a4030'], 14, 2, 0.06, 3); break;
    case 'feed': sound('feed', 0, x); stage.dragon?.bite(); break;
    case 'baked': sound('baked', 0, X, 1); stage.pop(e.s, 7); for (let i = 0; i < 7; i++) fx.steam(X, 1.2, Z + 0.4, 1); break;
    case 'snack': sound('snack', 0, X, 1); stage.dragon?.bite(); fx.burst(X, 1, Z + 0.4, ['#93c253', '#fff3df'], 10, 1.4, 0.05); break;
    case 'growl': sound('growl', 0, X, 1); break;
    case 'roar': sound('roar', 0, X, 1); stage.dragon?.roar(); bump(0.8); for (let i = 0; i < 40; i++) fx.one(X, 1.1, Z + 0.4, (Math.random() - 0.5) * 7, Math.random() * 2.6, 2.5 + Math.random() * 4, ['#ee7a26', '#fbd25a', '#d0402a'][i % 3], 0.13, 0.02, 0.6 + Math.random() * 0.4, 2, 1.5); break;
    case 'throw': sound('throw', 0, x); ch?.kick(-4); break; case 'caught': sound('caught', 0, x, 0.8); ch?.kick(5); ch?.grab(); break;
    case 'catch': sound('catch', 0, x, 0.8); ch?.kick(4); fx.burst(e.a, 0.3, e.b, ['#fff3df', '#f4e4c8'], 9, 1.8, 0.05); break;
    case 'land': fx.dust(e.a, e.b, 3); break; case 'gone': sound('gone', 0, e.a, 0.4); fx.burst(e.a, 0.2, e.b, '#fffaf0', 8, 1.2, 0.06); break;
    case 'escape': sound('escape', 0, X, 0.9); if (mode === 'game') over.float(X, 1.3, Z, 'i' + clamp(e.a | 0, 0, 5) + '0'); break;
    case 'dash': if (!own) { sound('dash', 0, x, 0.5); } break; case 'back': sound('back', 0, X); stage.pop(e.s, 4); break;
    case 'late': sound('late', 0, null); bump(0.2); for (const g of stage.guests) g.hop = 0; break; case 'order': if (mir.t > 1) sound('order', 0, null); break;
  }
}
const COL = new T.Color(), stageColor = st => { const u = stage.tops[st.i].l.material.uniforms.uB.value; return COL.copy(u).getHexString(); };
let stop = 0;
function finish() {
  hud.tip(''); snd.setTense(false); snd.ambience(0, 0); if (mode !== 'game' || shown) return; shown = true; const duel = mir.mode === 'duelo', k = mir.K.id, coins = mir.coins[0], G = mir.goals || (mir.goals = goals(k, mir.players.size)), n = duel ? 0 : G.filter(g => coins >= g).length; let best = false;
  if (!duel) { const l = set.best.split(',').map(Number); if (coins > l[k]) { best = l[k] > 0; l[k] = coins; set.best = l.join(); } if (n > +set.stars[k]) set.stars = set.stars.slice(0, k) + n + set.stars.slice(k + 1); }
  set.played++; if (set.played === 3 && set.guide) { set.guide = false; $('guide').checked = false; } save(); const t = mir.me?.team ?? 0, won = duel ? mir.coins[t] > mir.coins[1 - t] : n > 0; sound(won ? 'win' : 'end'); const s = ses; setTimeout(() => { if (ses === s && mir.phase === 'end' && mode === 'game') { hud.result(mir, mir.me, n, best, SHOTS, sound); setTimeout(() => $('result').hidden || !$('veil').hidden || $('bNext').focus({ preventScroll: true }), 900); /* quien venía pulsando Espacio no debe saltarse el resultado */ } }, 1500);
}

// ---------- Cocinero propio ----------
const P = { x: 0, y: 0, a: 0 }, ray = new T.Raycaster(), V2 = new T.Vector2(), hit = new T.Vector3(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
const poke = h => { V2.set(input.mx / innerWidth * 2 - 1, 1 - input.my / innerHeight * 2); ray.setFromCamera(V2, cam); plane.constant = -h; return ray.ray.intersectPlane(plane, hit) ? [hit.x, hit.z] : null; };
function clicked(c) { // ratón: clic en una pieza camina hasta ella y hace lo evidente; en el suelo, camina
  const h = mir.me.hold, a = poke(0.85), f = poke(0.1); if (!a || !f) return; me.path = null;
  if (c.act === 'use' && isIng(h)) { const dx = f[0] - me.x, dy = f[1] - me.y, d = Math.hypot(dx, dy) || 1; me.fx = dx / d; me.fy = dy / d; hurl(); me.goal = null; return; }
  if (!h) for (const l of mir.loose.values()) if (Math.hypot(l.x - f[0], l.y - f[1]) < 0.55) { me.goal = { l: l.id, act: 'grab' }; return; }
  const s = mir.K.st.find(q => q.c !== 'd' && gap(mir.K, q, mir.t, a[0], a[1]) < 0.02) || mir.K.st.find(q => q.c !== 'd' && gap(mir.K, q, mir.t, f[0], f[1]) < 0.02);
  if (s) { const st = mir.st[s.i], w = work(st, h), fire = h === 'w' && st.fire > 0; me.goal = { s: s.i, act: fire || (w && (c.act === 'use' || w !== 'dump')) ? 'use' : 'grab' }; } else me.goal = inside(mir.K, f[0], f[1]) ? { x: f[0], y: f[1] } : null;
}
function follow(dt) { // camina hacia la meta del ratón; devuelve la velocidad y si toca usar
  const g = me.goal, K = mir.K; if (!g) return [0, 0, false]; let tx, ty, s = null;
  if (g.s !== undefined) { s = K.st[g.s]; where(K, s, mir.t, P); tx = P.x; ty = P.y; } else if (g.l !== undefined) { const l = mir.loose.get(g.l); if (!l) { me.goal = null; return [0, 0, false]; } tx = l.x; ty = l.y; } else { tx = g.x; ty = g.y; }
  const dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy) || 1, close = s ? gap(K, s, mir.t, me.x, me.y) < (g.act === 'use' && mir.me.hold === 'w' ? 1.4 : 0.62) : g.l !== undefined ? d < GRAB * 0.8 : d < 0.12;
  if (close && (s || g.l !== undefined)) { me.fx = dx / d; me.fy = dy / d; if (g.act === 'grab') { act(s ? { s: g.s } : { l: g.l }); me.goal = null; return [0, 0, false]; } const st = mir.st[g.s], on = mir.me.hold === 'w' ? st.fire > 0 : work(st, mir.me.hold); if (!on) { me.goal = null; } return [0, 0, !!on]; } if (close) { me.goal = null; return [0, 0, false]; }
  if ((me.repath -= dt) < 0 || !me.path) { me.repath = 0.2; const G = grid(K, mir.t), from = cell(K, me); let best = null; const ends = s ? around(K, G, P) : [cell(K, { x: tx, y: ty })]; for (const e of ends) { const r = e === from ? [[e % K.w, (e / K.w) | 0]] : G[e] ? null : route(K, G, from, e); if (r && (!best || r.length < best.length)) best = r; } me.path = best || [[tx, ty]]; if (!s && best && g.l === undefined) best.push([tx, ty]); me.G = G; }
  while (me.path.length > 1 && (Math.hypot(me.path[0][0] - me.x, me.path[0][1] - me.y) < 0.2 || clear(K, me.G, me.x, me.y, me.path[1][0], me.path[1][1]))) me.path.shift(); const ex = me.path[0][0] - me.x, ey = me.path[0][1] - me.y, e = Math.hypot(ex, ey); if (e < 0.05) return [0, 0, false]; const v = SPEED * Math.min(1, e * 6 + 0.2); return [ex / e * v, ey / e * v, false];
}
const post = () => { me.send = 0; me.still = 0; ses.send({ t: 's', l: me.life, x: r3(me.x), y: r3(me.y), fx: r3(me.fx), fy: r3(me.fy) }); }, r3 = v => Math.round(v * 1000) / 1000;
function act(tg) {
  if (mir.phase !== 'play') return; post(); const ch = chefs.get(mir.id); ch?.grab();
  if (!tg) { if (mir.me.hold) ses.send({ t: 'g' }); else sound('ui'); return; }
  const before = tg.s !== undefined ? tg.s : -1, r = mir.guess(tg, now()); if (r?.ev) { (me.heard ||= {})[r.ev] = now() + 0.6; const p = before >= 0 ? stage.spot(before, mir.t, 0.1) : [me.x, 0.5, me.y]; react(r.ev, { s: before, id: mir.id }, p, null, ch, before >= 0 ? mir.st[before] : null, true); } ses.send({ t: 'g', ...tg });
}
function hurl() { const h = mir.me.hold; if (!isIng(h)) { if (h) { over.no(-1, 'no'); sound('no'); } return; } post(); ses.send({ t: 'x', x: r3(me.fx), y: r3(me.fy) }); mir.me.hold = null; mir.me.lock = now() + 0.3; (me.heard ||= {}).throw = 0; }
function drive(dt, t) {
  const p = mir.me; if (!p || mode !== 'game' || !ses) { me.speed = 0; return; } const on = mir.phase === 'play' && !paused; if (me.cd > 0) me.cd -= dt;
  let [r, u] = paused ? [0, 0] : input.dir(), gx = (r - u) * S2, gy = (-r - u) * S2, vx = 0, vy = 0, use = false; const c = input.take('click'); if (c && on) clicked(c);
  if (gx || gy) { me.goal = null; vx = gx * SPEED; vy = gy * SPEED; const l = Math.hypot(gx, gy), k = Math.min(1, dt * 18); me.fx += (gx / l - me.fx) * k; me.fy += (gy / l - me.fy) * k; const f = Math.hypot(me.fx, me.fy) || 1; me.fx /= f; me.fy /= f; }
  else if (on) { if (input.drag && me.goal && me.goal.x !== undefined) { const f = poke(0.1); if (f && Math.hypot(f[0] - me.goal.x, f[1] - me.goal.y) > 0.3) { me.goal = { x: f[0], y: f[1] }; me.path = null; } } [vx, vy, use] = follow(dt); const l = Math.hypot(vx, vy); if (l > 0.3) { const k = Math.min(1, dt * 14); me.fx += (vx / l - me.fx) * k; me.fy += (vy / l - me.fy) * k; const f = Math.hypot(me.fx, me.fy) || 1; me.fx /= f; me.fy /= f; } }
  if (input.take('dash') && on && me.cd <= 0) { me.dash = DASH_T; me.cd = DASH_CD; ses.send({ t: 'd' }); sound('dash'); fx.dust(me.x, me.y, 7); chefs.get(mir.id)?.kick(-3); }
  const a = Math.min(1, dt * 22); me.vx += (vx - me.vx) * a; me.vy += (vy - me.vy) * a; let wx = me.vx, wy = me.vy; if (me.dash > 0) { me.dash -= dt; wx = me.fx * DASH_V; wy = me.fy * DASH_V; }
  if (mir.phase === 'play') { const x = me.x, y = me.y; for (const q of mir.players.values()) if (q.id !== mir.id) { const dx = me.x - q.x, dy = me.y - q.y, d = Math.hypot(dx, dy); if (d < 0.5 && d > 0.01) { me.x += dx / d * (0.5 - d) * 0.2; me.y += dy / d * (0.5 - d) * 0.2; } } step(mir.K, mir.t, dt, me, on ? wx : 0, on ? wy : 0); me.speed = Math.hypot(vx, vy) > 0.3 ? Math.min(6, Math.hypot(me.x - x, me.y - y) / Math.max(dt, 0.004)) : 0; if (me.speed > 1 && (me.foot += dt * me.speed) > 1.7) { me.foot = 0; fx.dust(me.x, me.y, 1); } }
  else me.speed = 0;
  p.x = me.x; p.y = me.y; p.fx = me.fx; p.fy = me.fy; me.tg = mir.phase === 'play' ? target(mir, me, p.hold) : null;
  if (input.take('grab') && on) { me.goal = null; act(me.tg); }
  // Mantener «usar»: trabaja en lo que haya delante, riega o apunta un lanzamiento
  const key = input.using() && on, ing = isIng(p.hold); if (key && ing && !me.aim) me.aim = true; if (!key && me.aim) { me.aim = false; if (on && ing) hurl(); } if (!ing) me.aim = false; if (key && isBowl(p.hold) && !me.nag) { me.nag = true; over.no(-1, 'no'); sound('no'); } if (!key) me.nag = false;
  let s = -2; if (key && !ing && !isBowl(p.hold)) s = p.hold === 'w' ? -1 : me.tg?.s !== undefined && work(mir.st[me.tg.s], p.hold) ? me.tg.s : -2; else if (use) s = p.hold === 'w' ? -1 : me.goal.s;
  if (s !== me.use) { me.use = s; post(); ses.send({ t: 'u', on: s > -2 ? 1 : 0, s }); if (s === -1) sound('out'); }
  const emo = input.take('emo'); if (emo !== null) ses.send({ t: 'e', i: emo });
  if ((me.send += dt) > 1 / 30 && ((me.still += me.send) > 0.25 || me.speed > 0.05 || me.dash > 0 || Math.hypot(me.x - (me.sx || 0), me.y - (me.sy || 0)) > 0.01)) { me.sx = me.x; me.sy = me.y; post(); }
  hud.pad(p.hold === 'w' ? 'drop' : ing ? 'wind' : me.tg?.s !== undefined && work(mir.st[me.tg.s], p.hold) === 'wash' ? 'bubbles' : 'knife');
}
// Guía de primera partida: la misma cabeza que usan los bots señala el siguiente paso
function leads(t) {
  if (!set.guide || mode !== 'game' || mir.phase !== 'play' || !mir.me || paused) { guide = null; return; } if (t < guideAt) { if (guide?.job.s !== undefined) { const p = stage.spot(guide.job.s, mir.t, 0.2); guide[0] = p[0]; guide[1] = p[1]; guide[2] = p[2]; } else if (guide) { const l = mir.loose.get(guide.job.l); if (l) { guide[0] = l.x; guide[2] = l.y; } } return; }
  guideAt = t + 0.35; const busy = new Set(); for (const q of mir.players.values()) if (q.id !== mir.id) { if (q.hold === 'b0000') busy.add('x'); const s = q.fl & 2 ? target(mir, q, null)?.s : undefined; q.use = s === undefined ? null : { s }; } const j = plan(mir, { id: mir.id, team: mir.me.team, hold: mir.me.hold, x: me.x, y: me.y }, busy); if (!j) { guide = null; return; }
  const st = j.s !== undefined ? mir.st[j.s] : null, p = st ? stage.spot(j.s, mir.t, 0.2) : (l => [l.x, 0.4, l.y])(mir.loose.get(j.l)); guide = [p[0], p[1], p[2], j.act === 'use' ? (mir.me.hold === 'w' ? 'drop' : st.c === 'k' ? 'knife' : st.c === 'f' ? 'bubbles' : 'no') : j.act === 'wait' ? null : 'hand']; guide.job = j;
}

// ---------- Cámara ----------
const rig = { x: 5, z: 3.5, d: 32, ox: 0, oy: 0, yaw: 0, snap: true }, DIR = new T.Vector3();
function camera(dt, t) {
  const K = mir.K, W = innerWidth, H = innerHeight, asp = W / H, tall = asp < 1, tan = Math.tan(cam.fov * Math.PI / 360), hw = (K.w + K.h) * S2 / 2; let x = (K.w - 1) / 2, z = (K.h - 1) / 2, fit, ox = 0, oy = 0, yaw = 0;
  if (mode === 'menu') { fit = tall ? (hw + 0.2) / (tan * asp) : Math.max((hw + 0.2) / (tan * asp * 0.7), (hw * 0.72 + 1.2) / (tan * 0.95)); ox = tall ? 0 : 0.175; oy = tall ? 0.165 : -0.05; yaw = Math.sin(t * 0.12) * 0.12; }
  else {
    const full = Math.max((hw + 0.5) / (tan * asp), (hw * 0.72 + 1.75) / tan), near = H / (2 * tan * (tall ? 46 : 44)), p = mir.phase === 'end' ? { x, y: z } : me; fit = Math.min(full, Math.max(near, 12)); if (mir.phase === 'end') fit = full * (tall ? 1 : 1.08); const k = clamp(1 - fit / full, 0, 0.7); x += (p.x - x) * (0.1 + k * 1.15); z += (p.y - z) * (0.1 + k * 1.15); oy = mir.phase === 'end' ? (tall ? 0.24 : 0) : tall ? 0.02 : -0.002; if (mir.phase === 'end' && !tall) ox = 0.17;
    if (mir.phase === 'ready') { const e = clamp((3.6 - mir.left) / 2.4, 0, 1); fit *= 1.25 - 0.25 * e * e * (3 - 2 * e); yaw = (1 - e) * -0.35; }
  }
  const s = rig.snap ? 1 : Math.min(1, dt * 3.2); rig.x += (x - rig.x) * s; rig.z += (z - rig.z) * s; rig.d += (fit - rig.d) * s; rig.ox += (ox - rig.ox) * s; rig.oy += (oy - rig.oy) * s; rig.yaw += (yaw - rig.yaw) * s; rig.snap = false;
  const a = Math.PI / 4 + rig.yaw, e = 0.8; shake = Math.max(0, shake - dt * 2.4); const j = shake * shake * 0.5; DIR.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); cam.position.set(rig.x + Math.sin(t * 71) * j, 0.8 + Math.sin(t * 83) * j, rig.z + Math.sin(t * 97) * j).addScaledVector(DIR, rig.d); cam.lookAt(rig.x, 0.8, rig.z); scene.fog.near = rig.d + 13; scene.fog.far = rig.d + 40;
  cam.setViewOffset(W, H, -rig.ox * W, -rig.oy * H, W, H); cam.updateMatrixWorld(); sun.target.position.set(5, 0, 3.5); sun.position.set(5 - 13, 16.5, 3.5 + 7.5);
}

// ---------- Bucle ----------
let last = now(), slow = 0, retry = 6, frames = 0, sum = 0;
function frame() {
  requestAnimationFrame(frame); const t = now(); let dt = Math.min(0.1, t - last); const real = t - last; last = t;
  if (set.qual === 'auto' && !document.hidden && real < 0.5) { sum += real; if (++frames === 45) { const ms = sum / 45 * 1000; frames = sum = 0; if (ms > 21 && pr > 0.7) { pr = Math.max(0.7, pr * 0.86); gl.setPixelRatio(pr); gl.setSize(innerWidth, innerHeight, false); } else if (ms < 18 && pr < top && ++slow > (ms < 12 ? 3 : retry)) { slow = 0; retry = Math.min(200, retry * 2); pr = Math.min(top, pr * 1.12); gl.setPixelRatio(pr); gl.setSize(innerWidth, innerHeight, false); } } }
  if (stop > 0) { stop -= dt; dt *= 0.2; }
  mir.sample(t, ses?.host ? 0.055 : 0.1, dt); drive(dt, t); const game = mode === 'game', end = mir.phase === 'end', duel = mir.mode === 'duelo'; let boil = 0, fire = 0; for (const s of mir.st) { if (s.c === 'o' && total(s.liq) === 3 && s.pr < 2) boil++; if (s.fire > 0) fire++; if (game && s.c === 'o' && s.pr > 1.5 && s.pr < 2 && t > warnAt) { warnAt = t + 0.9; sound('warn', 0, mir.K.st[s.i].x, 0.9); } } if (game && !end) snd.ambience(paused && !ses?.online ? 0 : boil, fire); else snd.ambience(0, 0);
  if (mir.K.disc && mir.phase === 'play') { const turn = discIn(mir.K, mir.t) < 0; if (turn && !lastTurn) sound('turn'); lastTurn = turn; }
  const lead = duel ? (mir.coins[0] === mir.coins[1] ? -1 : mir.coins[0] > mir.coins[1] ? 0 : 1) : -2, good = duel ? null : mir.goals ? mir.coins[0] >= mir.goals[0] : true;
  for (const p of mir.players.values()) {
    const c = chefs.get(p.id); if (!c) continue; const own = p.id === mir.id && game; if (!own) { const v = p.px === undefined ? 0 : Math.hypot(p.x - p.px, p.y - p.py) / Math.max(dt, 0.004); p.sp = (p.sp || 0) + (Math.min(6, v) - (p.sp || 0)) * Math.min(1, dt * 14); p.px = p.x; p.py = p.y; if (p.sp > 1.4 && Math.random() < dt * 4) fx.dust(p.x, p.y, 1); }
    const st = own && me.use >= 0 ? mir.st[me.use] : p.fl & 2 ? mir.st[target(mir, p, null)?.s] : null, job = own ? (me.use >= 0 ? work(st, p.hold) : null) : p.fl & 2 ? (st?.c === 'f' ? 'wash' : st?.c === 'o' ? 'dump' : 'chop') : null, water = p.hold === 'w' && (own ? me.use === -1 : p.fl & 4), happy = end && game && (duel ? p.team === lead : good);
    let fxx = p.fx, fyy = p.fy; if (end && game) { fxx = S2; fyy = S2; } c.hold(end && game ? null : p.hold); c.update({ x: p.x, y: p.y, fx: fxx, fy: fyy, speed: own ? me.speed : p.sp > 0.5 ? p.sp : 0, work: job, dash: own ? me.dash > 0 : p.fl & 1, party: happy, sad: end && game && !happy && lead !== -1, water, up: 0 }, dt, t);
    if (water) fx.water(p.x + p.fx * 0.95, 0.95, p.y + p.fy * 0.95, p.fx, p.fy);
  }
  if (end && game && good !== false && !calm.matches && Math.random() < dt * 12) fx.one(Math.random() * mir.K.w, 4, Math.random() * mir.K.h, 0, -0.6, 0, ['#f2b732', '#d0402a', '#93c253', '#fffaf0', '#2f63bd'][(Math.random() * 5) | 0], 0.08, 0.05, 3, 0.7, 0, true);
  stage.update(mir, dt, t); fx.update(dt); camera(dt, t); leads(t); gl.render(scene, cam);
  const aim = game && me.aim && isIng(mir.me?.hold) ? aimAt() : null;
  over.draw({ w: mir, me, tg: game && !paused ? me.tg : null, stage, t, dt, guide, aim, names: game, chefs, game, duel: duel ? TEAM : null, color: duel ? TEAM[mir.me?.team ?? 0] : '#cf6d3e', discLeft: mir.K.disc && mir.phase === 'play' ? discIn(mir.K, mir.t) : null });
  if (game) {
    const s = Math.ceil(mir.left); if (s !== tickS) { if (mir.phase === 'ready' && s <= 3 && s > 0) { hud.count(s); sound('tick'); } if (mir.phase === 'play' && s <= 10 && s > 0) sound('last'); if (mir.phase === 'play' && tickS > 30 && s === 30) { hud.count('Treinta'); sound('done'); snd.setTense(true); } tickS = s; }
    if (end && !$('result').hidden) hud.next(ses?.online ? s : 0);
    hud.orders(mir, mir.me?.hold, hud.justServed); hud.time(mir, mir.phase === 'play' ? TIME : 999); hud.money(mir, goals(mir.K.id, mir.players.size), mir.me?.team ?? 0); if ($('title').childElementCount && mir.phase === 'play' && !$('title').classList.contains('off')) hud.title(null);
  }
}
// Vista previa del lanzamiento con la misma puntería que aplica el anfitrión
function aimAt() { let best = 0.86, tx = me.x + me.fx * 3.6, ty = me.y + me.fy * 3.6; const h = mir.me.hold; for (const s of mir.K.st) { if ('sSrpfwdx'.includes(s.c)) continue; const r = deal(mir.st[s.i], h); if (!r || r.no || (r.ev === 'snack' && mir.st[s.i].n < 0.5)) continue; where(mir.K, s, mir.t + 0.5, P); const dx = P.x - me.x, dy = P.y - me.y, d = Math.hypot(dx, dy); if (d > 6 || d < 0.9) continue; const q = (dx * me.fx + dy * me.fy) / d + (['dose', 'feed', 'plate'].includes(r.ev) ? 0.05 : s.c === 'k' && stateOf(h) === 0 ? 0.03 : -0.05) - d * 0.006; if (q > best) { best = q; tx = P.x; ty = P.y; } } for (const q of mir.players.values()) if (q.id !== mir.id && !q.hold && q.team === mir.me.team) { const dx = q.x - me.x, dy = q.y - me.y, d = Math.hypot(dx, dy); if (d > 6 || d < 1) continue; const k = (dx * me.fx + dy * me.fy) / d - 0.02; if (k > best) { best = k; tx = q.x; ty = q.y; } } return [me.x, 0.8, me.y, tx, ty]; }

// ---------- Interfaz ----------
function pause(on) { if (mode === 'game') { paused = on; me.goal = null; if (ses?.match && !ses.online) ses.match.paused = on; $('setTitle').textContent = on ? 'Pausa' : 'Ajustes'; $('setNote').textContent = ses?.online ? 'La cocina sigue sin ti mientras miras esto.' : 'Los fogones esperan.'; } else { $('setTitle').textContent = 'Ajustes'; $('setNote').textContent = ''; } $('bExit').hidden = mode !== 'game'; $('bResume').textContent = mode === 'game' ? 'Seguir' : 'Listo'; hud.veil(on ? 'dSet' : null); }
const link = () => location.origin + location.pathname + (new URLSearchParams(location.search).has('broker') ? location.search : '') + '#' + ses.code;
async function copy() { if (!ses?.code) return; let ok = true; try { await navigator.clipboard.writeText(link()); } catch { const a = document.createElement('textarea'); a.value = link(); document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); } hud.toast(ok ? 'Enlace copiado. Pásalo a quien quieras.' : link()); }
function shelf() { hud.plates([...set.stars].map(Number), set.kitchen, i => { set.kitchen = i; save(); snd.unlock(); menu(); $('plates').children[i].focus({ preventScroll: true }); }); document.querySelectorAll('.seg button').forEach(b => { b.setAttribute('aria-checked', b.dataset.m === set.mode); b.onclick = () => { if (set.mode === b.dataset.m) return; set.mode = b.dataset.m; save(); menu(); }; }); $('help').hidden = set.mode === 'duelo'; $('bots').textContent = set.bots; }
$('less').onclick = () => { set.bots = Math.max(0, set.bots - 1); save(); shelf(); }; $('plus').onclick = () => { set.bots = Math.min(3, set.bots + 1); save(); shelf(); };
function looks() { $('looks').replaceChildren(...LOOKS.map((L, i) => { const b = el('button'), im = el('img'); im.src = SHOTS[i]; im.alt = ''; b.type = 'button'; b.append(im); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === set.c); b.setAttribute('aria-label', L.name); b.title = L.name; b.onclick = () => { set.c = i; save(); looks(); $('looks').children[i].focus({ preventScroll: true }); snd.unlock(); snd.play('emote', i); }; return b; })); }
$('name').value = set.name; $('name').oninput = e => { set.name = e.target.value.slice(0, 14); save(); };
$('bPlay').onclick = () => connect(() => net.quickMatch(who()), 'Buscamos una cocina abierta. Si no hay, encendemos una.', noNet);
$('bSolo').onclick = () => { snd.unlock(); busy++; solo(); };
$('bCreate').onclick = async () => { const s = await connect(() => net.createRoom(net.newCode(), who()), 'Encendiendo tu cocina.', noNet); if (s?.code) { $('roomCode').textContent = s.code; hud.veil('dRoom'); if (s.match) s.match.paused = true; guests(); } };
function guests() { const l = [...mir.players.values()].filter(p => !p.bot && p.id !== mir.id).map(p => p.name); $('roomWho').textContent = l.length ? (l.length > 1 ? 'Ya llegaron ' : 'Ya llegó ') + l.join(', ') + '.' : 'Todavía no llega nadie. Puedes empezar igual: entran cuando quieran.'; }
for (const [b, v] of [['bNext', 1], ['bAgain', 2]]) $(b).onclick = () => { ses?.send({ t: 'r', v }); $('bNext').disabled = $('bAgain').disabled = true; };
hud.faces(i => (input.emo = i));
$('bBegin').onclick = () => { snd.unlock(); hud.veil(null); if (ses?.match) { ses.match.paused = false; ses.match.restart(0); } };
$('bCopy').onclick = $('chip').onclick = () => copy();
$('bCode').onclick = () => { snd.unlock(); hud.veil('dCode'); $('codeErr').textContent = ''; $('code').focus(); };
const enterCode = code => connect(() => net.joinCode(code, who()), 'Tocando la puerta de la cocina ' + code + '.', why => { hud.veil('dCode'); $('code').value = code; $('codeErr').textContent = { llena: 'En esa cocina ya son cuatro.', nadie: 'Nadie tiene abierta la cocina ' + code + '. Revisa el código o crea una nueva.', 'sin-red': 'No hay conexión con el intermediario. Puedes jugar con bots mientras tanto.' }[why] || 'La cocina no respondió. Prueba otra vez.'; });
$('fCode').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); if (!net.validCode(c)) { $('codeErr').textContent = 'Son cinco letras o números, sin 0, 1, I ni O.'; return; } enterCode(c); };
$('bCancel').onclick = () => { busy++; hud.veil(null); }; $('bHow').onclick = () => hud.veil('dHow'); $('bSet').onclick = () => pause(true); $('bPause').onclick = () => pause(true); $('bExit').onclick = $('bLeave').onclick = () => { hud.veil(null); menu(); };
document.querySelectorAll('.close').forEach(b => (b.onclick = () => (b.id === 'bResume' ? pause(false) : hud.veil(null))));
document.addEventListener('click', e => { if (e.target.closest?.('button')) { snd.unlock(); snd.play('ui'); if (mode === 'game' && $('veil').hidden && $('result').hidden) document.activeElement?.blur?.(); } }); // el foco no se queda en un botón: Espacio es para coger
for (const k of ['vol', 'mus']) { $(k).value = set[k]; $(k).oninput = e => { set[k] = +e.target.value; save(); snd.setVolume(set.vol); snd.setMusic(set.mus); }; }
for (const k of ['shake', 'guide']) { $(k).checked = set[k]; $(k).onchange = e => { set[k] = e.target.checked; save(); }; } $('qual').value = set.qual; $('qual').onchange = e => { set.qual = e.target.value; save(); quality(); };
addEventListener('keydown', e => { if (e.code === 'Escape' || (e.code === 'KeyP' && mode === 'game' && e.target.tagName !== 'INPUT')) { if (mode === 'game' && !$('dRoom').hidden && !$('veil').hidden) return; if (!$('veil').hidden) { if (!$('dWait').hidden) busy++; paused ? pause(false) : hud.veil(null); } else if (mode === 'game' && $('result').hidden) pause(true); } });
// Jugando a solas, cambiar de pestaña detiene la cocina. En una sala no: los demás siguen.
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'game' && ses?.match && !ses.online && mir.phase !== 'end' && $('veil').hidden) pause(true); });
// Pegar el enlace de una sala con el juego ya abierto solo cambia el hash
addEventListener('hashchange', () => { const c = location.hash.slice(1).toUpperCase(); if (net.validCode(c) && ses?.code !== c) enterCode(c); });
addEventListener('resize', () => { size(); }); matchMedia('(pointer: coarse)').addEventListener('change', () => hud.keys()); snd.setVolume(set.vol); snd.setMusic(set.mus);
if (location.hostname === 'localhost') window.caldero = { get mir() { return mir; }, get ses() { return ses; }, me, set, get mode() { return mode; }, get guide() { return guide; }, gl, stage, chefs, rig, cam, over, input, scene };
looks(); hud.keys(); hud.how(); quality(); const code = location.hash.slice(1).toUpperCase(); menu(); rig.snap = true;
if (net.validCode(code)) { history.replaceState(null, '', location.pathname + location.search + '#' + code); let n = 3; const soon = () => (n-- ? requestAnimationFrame(soon) : enterCode(code)); soon(); /* primero compila la escena: atascado no podría contestar a la red */ } requestAnimationFrame(frame);
