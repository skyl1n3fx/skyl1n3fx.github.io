// Une todo: sesión, torre propia, dibujo, sonido e interfaz.
import * as net from './net.js';
import * as snd from './audio.js';
import { Mirror } from './mirror.js';
import { Tower, MODES, MAGIC, WHITE } from './tower.js';
import { KINDS, F, PIECES, BIRD } from './pieces.js';
import { EMOTES, CHARGE, HOLD, ROUNDS } from './match.js';
import { View } from './view.js';
import { calm } from './fx.js';
import { Input } from './input.js';
import { TEAM } from './art.js';

const $ = id => document.getElementById(id), KEY = 'torre-torcida', now = () => performance.now() / 1000, pick = a => a[Math.floor(Math.random() * a.length)], still = matchMedia('(prefers-reduced-motion: reduce)');
const set = { name: '', c: Math.floor(Math.random() * 6), vol: 0.8, mus: 0.45, shake: true, qual: 'auto', level: 0, learned: 0 };
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in set) if (typeof s[k] === typeof set[k]) set[k] = s[k]; set.c = Math.max(0, Math.min(5, set.c | 0)); set.level = Math.max(0, Math.min(2, set.level | 0)); } catch { /* sin almacenamiento también se juega */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch { /* idem */ } };
const TITLES = [['Hasta la nube', 'Llega a 15 metros y aguanta'], ['Manos contadas', 'Coloca tus 18 antes que nadie. Tienes cuatro vidas'], ['Bajo la cuerda', 'Coloca muchas sin pasar la cuerda'], ['Recreo', 'Construye mientras llega la gente']];
const SPELL = { hiedra: ['Hiedra', 'Amarra lo de arriba'], cemento: ['Cemento', 'Fija la pieza más alta'], andamio: ['Andamio', 'Más sitio para apoyar'], viento: ['Ventolera', 'Empuja su torre'], jabon: ['Jabón', 'Tres piezas resbalosas'], gigante: ['Gigante', 'Su pieza sale enorme'], pajaro: ['Pajarraco', 'Se posa y salta'] };
const ICON = {
  hiedra: '<path d="M10 42C14 26 30 28 36 8" class="g"/><path class="f" d="M18 30c-9 1-10-6-9-9 6 0 10 3 9 9zM28 24c1-9 8-9 11-8 0 6-4 10-11 8zM33 14c-7-1-7-7-6-10 5 1 8 5 6 10z"/>', cemento: '<path class="f" d="M8 26h32v14H8z"/><path d="M14 20l10-12 10 12M24 8v12"/>', andamio: '<path d="M10 42V14M38 42V14M6 14h36M10 28h28M10 42l28-14M10 28l28-14"/>',
  viento: '<path d="M6 18h24c8 0 8-11 1-11-4 0-5 3-5 5M6 27h32c7 0 7 11 0 11-4 0-5-3-5-5M6 36h16"/>', jabon: '<rect x="8" y="24" width="30" height="16" rx="7"/><circle cx="32" cy="13" r="6"/><circle cx="19" cy="12" r="3.5"/>', gigante: '<path d="M8 40V18l16-10 16 10v22z"/><path class="f" d="M20 40v-9h8v9z"/><path d="M4 8l7 7M44 8l-7 7"/>', pajaro: '<path d="M8 28c0-9 8-14 16-14 3-6 14-5 14 3l6 3-6 3c0 11-7 17-16 17S8 37 8 28z"/><circle class="f" cx="32" cy="18" r="1.5"/><path d="M15 27c4 6 10 6 13 1"/>',
};
const icon = k => `<svg class="ic" viewBox="0 0 48 48">${ICON[k]}</svg>`, flag = c => `<svg viewBox="0 0 32 40"><path d="M16 36C8 27 2 21 2 14a14 13 0 0 1 28 0c0 7-6 13-14 22z" fill="${TEAM[c]}" stroke="#1c3672" stroke-width="2"/><path d="M3 12h26v6H4z" fill="#f8f5ec"/><path d="M13 36h6l-1 4h-4z" fill="#1c3672"/></svg>`;
// Lo que opinan los vecinos
const SAY = {
  8: ['¿Eso es una vaca?', 'Muuuy buena compra', 'La vaca paga alquiler'], 7: ['¡Hay cola para el baño!', 'Agua caliente, por fin'], 4: ['Este tranvía no para aquí', '¿Bajan en la próxima?'], 9: ['Voy tarde', 'Ese reloj miente'], 10: ['Pasen, pasen', 'Arco sin río'], 5: ['Qué elegancia', 'Tenemos cúpula'], 6: ['Huele a tostadas'],
  calm: ['Bonitas vistas', 'Esto está torcido', 'Yo lo veo recto', '¿Y el ascensor?', 'Aquí corre aire', 'Pedí planta baja', 'Se oye al del quinto', 'Buenos días, vecina'], clean: ['¡Perfecto!', 'Ni un milímetro', 'Mano de artesano'], fall: ['¡Mi sofá!', '¡Paraguas!', '¡Me mudo!', '¡Mis plantas!', '¿Quién firmó esto?'], high: ['¡Toco la nube!', 'No miren abajo'], wind: ['¡Agárrense!', '¡Mi sombrero!'], bird: ['¡Fuera, bicho!'], iv: ['Qué verde todo'],
};

const cv = $('view'), view = new View(cv); let ses = null, T = null, mode = 'menu', paused = false, busy = 0, introT = 0, aimId = null, mainId = 0, pr = 1, dtS = 1 / 60, sendAt = 0, holdN = 0, sayAt = 6, endAt = 0, tickS = -1, falls = 0, fallAt = 0, sets = 0;
const mir = new Mirror((t, x) => event(t, x));
const who = () => ({ name: set.name || 'Vecino', c: set.c }), quake = v => { if (set.shake && !still.matches && mode === 'game') view.shake = Math.max(view.shake, v); };
const inPlay = () => mode === 'game' && T && mir.phase === 'play' && !mir.me?.out;

// ---------- Sesiones ----------
function begin(s, m) {
  if (ses && ses !== s) ses.close(); ses = s; mode = m; paused = false; T = null; document.body.dataset.mode = m; $('result').hidden = true; view.reset(); view.set = false; veil(null); tip(''); big('');
  s.onmsg = x => mir.recv(x, now()); s.onclose = () => lost(s); $('chip').hidden = !s.code; $('chipCode').textContent = s.code || ''; s.start();
}
function menu() {
  busy++; if (location.hash) history.replaceState(null, '', location.pathname + location.search); const s = net.localSession(null, { level: 2 }); const M = s.match; M.left = 0.01; const t0 = performance.now(); while (M.t < 27 && performance.now() - t0 < 420) M.tick(1 / 60); // la ciudad ya viene a medio construir
  begin(s, 'menu');
}
const solo = () => begin(net.localSession(who(), { level: set.level }), 'game');
async function connect(f, text, fail) {
  snd.unlock(); const id = ++busy; $('waitText').textContent = text; veil('dWait');
  try { const s = await f(); if (id !== busy) { s.close(); return null; } begin(s, 'game'); return s; } catch (e) { if (id === busy) fail(e.message); return null; }
}
const noNet = why => { solo(); toast(why === 'llena' ? 'Todas las salas están llenas: juegas con bots.' : 'Sin conexión con otros jugadores: juegas con bots. (^_^;)'); };
async function lost(old) { // se fue el anfitrión: alguien hereda la sala con todas las torres
  const id = ++busy, seed = mir.ok && mir.mode !== 3 ? mir.heir(T ? T.encode(true).b : null) : null, c = mir.me?.c ?? set.c, me = { ...who(), c }; if (mir.me && seed) { const q = seed.all.find(p => p.c === mir.me.c); if (q && T) { q.next = T.next; q.lost = T.lost; } } $('waitText').textContent = 'Se fue el anfitrión. Pasando la sala a otra persona.'; veil('dWait');
  try { const s = await net.rejoin(old, me, seed, set.level); if (id !== busy) return s.close(); begin(s, 'game'); toast(s.host ? 'Ahora la sala vive en tu navegador.' : 'Seguimos jugando.'); if (s.host && !seed && old.code) { s.match.begin(); } }
  catch { if (id === busy) { begin(net.localSession(me, { seed, level: set.level }), 'game'); toast('Se cortó la conexión: sigues con bots. (^_^;)'); } }
}

// ---------- Sucesos que cuenta el anfitrión ----------
const near = id => mode !== 'game' ? 0 : id === mainId ? 1 : 0.22, panOf = id => { const h = view.hits.find(q => q.id === id); return h ? (h.x / innerWidth - 0.5) * 1.6 : 0; };
const sound = (n, x, id = mir.id) => { if (mode === 'game') snd.play(n, x, near(id), id === mainId ? 0 : panOf(id)); };
function newTower() { const p = mir.me; T = null; if (!p || mode !== 'game') return; T = new Tower({ mode: mir.mode, seed: mir.seed }); if (p.next > 0 || p.b.size) T.load(mir.flat(p), p.next, p.lost); if (p.out) T.stop = true; sets = T.placed % CHARGE; sendAt = 0; view.vis.clear(); view.fx.clear(); holdN = 0; falls = 0; }
function event(type, x) {
  switch (type) {
    case 'hi': mainId = mir.id || leader(); newTower(); phase(mir.phase, true); break;
    case 'roster': guests(); if (!mir.players.has(mainId)) mainId = mir.id || leader(); break;
    case 'phase': phase(x); break;
    case 'offer': offer(true); sound('offer'); if (set.learned < 4) tip('Elige una magia: la clara es para ti, la oscura para el rival con flecha.', 6); break;
    case 'land': if (x.p.id !== mir.id || !T) { view.bump(x.p.id, x.b, 2); view.fx.dust(x.p.id, x.b.x, x.b.y - 0.5, 4, 0.7); view.fx.free(x.p.id, x.b.x, x.b.y + 1.6, x.p.c); if (mode === 'game') snd.play('hit', 5, 0.12 * (x.p.id === mainId ? 3 : 1), panOf(x.p.id)); } break;
    case 'cem': if (x.p.id !== mir.id || !T) view.fx.dust(x.p.id, x.b.x, x.b.y, 7, 1, '#aab2bf'); break;
    case 'lost': fell(x.p.id, x.b); break;
    case 'magic': magic(x); break;
    case 'out': if (x.id === mir.id) { finishMine(); sound('out'); if (mir.M.lives) word('Sin vidas', 'Mira cómo siguen los demás'); else word('Cuerda tocada', mir.me.placed + ' piezas'); setTimeout(() => { if (mir.phase === 'play' && mir.me?.out) mainId = leader(); }, 2600); } else if (mode === 'game' && mir.M.lives) { toast(x.name + ' se quedó sin vidas'); snd.play('out', 0, 0.2, panOf(x.id)); } break;
    case 'emote': view.fx.say(x.p.id, EMOTES[x.i], -1); sound('emote', 0, x.p.id); break;
    case 'wait': if (!ses?.host) tip('Ya estás en la sala. Falta que su anfitrión empiece.', 3); break;
    case 'again': $('again').textContent = x.of > 1 ? `La próxima copa empieza sola, o ya si todos quieren: ${x.n} de ${x.of}.` : ''; break;
  }
}
const leader = () => mode === 'menu' ? [...mir.players.values()].sort((a, b) => b.b.size - a.b.size)[0]?.id ?? 0 : mir.ranking().find(p => !p.out)?.id ?? mir.id;
function phase(p, first) {
  const M = mir.M, [name, rule] = TITLES[mir.mode]; document.body.dataset.phase = p; $('modeName').textContent = name; $('result').hidden = true; snd.setTense(0); tickS = -1; offer();
  if (p === 'ready') { newTower(); mainId = mir.id || leader(); introT = 0; if (mode === 'game') big(name, rule); aimId = null; tip(''); view.cam.y = M.goal && mode === 'game' ? M.goal - 6 : 0; }
  else if (p === 'play') { if (!first) { big('¡A construir!'); setTimeout(() => $('big').firstChild.textContent === '¡A construir!' && big(''), 800); sound('go'); } else big(''); if (mir.mode === 3) tip(ses?.host ? '' : 'Construye con calma: la copa empieza cuando quiera el anfitrión.', 9); else if (set.learned < 1) lesson(0); }
  else if (p === 'end') { finishMine(); endAt = now(); big(''); if (mode !== 'game') { if (!mir.id) mainId = mir.board[0]?.[0] ?? leader(); return; } const w = mir.board[0]?.[0], mine = w === mir.id; mainId = w ?? mir.id; sound(mine ? 'win' : 'end', 0, mainId); if (mine) { word('¡Ganaste la ronda!'); party(4); set.learned = Math.max(set.learned, 4); save(); } setTimeout(() => mir.phase === 'end' && mode === 'game' && board(false), first ? 0 : 1500); }
  else if (p === 'final') { const c = mir.table()[0]; mainId = c?.id ?? mir.id; endAt = now(); if (mode === 'game') { board(true); snd.play(c?.id === mir.id ? 'win' : 'end'); $('again').textContent = ''; $('bAgain').disabled = false; } }
}
function finishMine() { if (T) { T.stop = true; T.cut(); } offer(); }

function magic({ by, to, k }) {
  const n = MAGIC[k], me = to.id === mir.id && T; if (me) T.cast(k, to.dir); if (by.id === mir.id) { offer(); sets = 0; pips(); set.learned = Math.max(set.learned, 4); save(); }
  if (mode !== 'game') return; const [name] = SPELL[n]; sound(n, 0, to.id);
  if (k < WHITE) { if (me) word(name, '', 0.9); return; } if (me) { word('¡' + name + '!', 'de ' + by.name, 1, '#c4503a', view.tall ? 0 : -4.6); if (k === 3) { quake(0.5); talk(pick(SAY.wind)); } if (k === 6) talk(pick(SAY.bird)); } else if (by.id === mir.id) { sound('sent'); toast(`${name} para ${to.name}`); view.fx.ring(to.id, 0, 4, '#c4503a', 5); }
}
function fell(pid, b) { // vecinos en paraguas y polvareda
  if (b.kind >= PIECES) return; const f = view.fx; f.chips(pid, b.x, -6.5, 6); f.dust(pid, b.x, -6.5, 8, 1.6, '#fdf6e8'); for (let i = 0; i < Math.min(2, KINDS[b.kind].win.length); i++) f.brolly(pid, b.x + (i - 0.5), Math.max(-5, view.cam.y - 5) * (pid === mainId ? 1 : 0) - 4, b.x > 0 ? 1 : -1);
  if (mode !== 'game') return; if (pid === mir.id) { sound('lost'); quake(0.55); if (Math.random() < 0.7) talk(pick(SAY.fall)); } else snd.play('lost', 0, 0.12, panOf(pid)); if (now() - fallAt > 1.4) falls = 0; fallAt = now(); if (++falls === 3) { sound('crash', 0, pid); if (pid === mir.id) { quake(1); word('¡Derrumbe!', '(>_<)', 1.1, '#c4503a'); } }
}

// ---------- Torre propia ----------
function drain() {
  const id = mir.id, f = view.fx, own = mainId === id;
  for (const [t, a, b, c, d] of T.ev) switch (t) {
    case 'move': sound('move'); break; case 'turn': sound('turn'); break;
    case 'cut': sound('cut'); f.free(id, a.x, a.y + 2, mir.me?.c ?? 0, true); break;
    case 'land': { const K = KINDS[a.kind]; sound('land', [a.kind, b]); view.bump(id, a, b); f.dust(id, a.x, a.y0, 5 + b * 0.6, 0.6 + b * 0.06); quake(Math.min(0.5, b * 0.045)); if (!a.cut) f.free(id, a.x, a.y + K.h / 2 + 0.7, mir.me?.c ?? 0); if (a.s > 1) quake(0.7); if (SAY[a.kind] && Math.random() < 0.5) talk(pick(SAY[a.kind]), a.id); if (set.learned < 3 && lessonN === 2) lesson(3); break; }
    case 'set': sound('set', b); if (sets < CHARGE && !mir.offer) { sets++; pips(); } if (b >= 2 && own) { f.pop(b >= 6 ? `¡Maestría! ${b}` : `A plomo ×${b}`, a.x, a.y1 + 0.7, 0.8 + Math.min(0.5, b * 0.05), '#2456a8'); f.petals(id, a.x, a.y1, 3 + b, ['#e9b44c', '#e2673f', '#f8f5ec'][b % 3]); view.state(id, a).joy = now() + 3; if (b === 4) talk(pick(SAY.clean)); } break;
    case 'hit': if (b > 3) { sound('hit', b); f.dust(id, c, d, 3, 0.6); view.bump(id, a, b * 0.6); } break;
    case 'lost': fell(id, a); break;
    case 'cem': f.dust(id, a.x, a.y, 14, 1.3, '#aab2bf'); f.ring(id, a.x, a.y, '#ffffff', 2); view.bump(id, a, 7); break;
    case 'ivy': for (const q of a) f.petals(id, q.x, q.y, 9); talk(pick(SAY.iv)); break;
    case 'scaf': f.dust(id, a.x, a.y, 8, 1, '#e8cfa0'); view.bump(id, a, 6); break;
    case 'hop': sound('hop'); f.petals(id, a.x, a.y, 2, '#6f9bd1'); break;
    case 'bird': f.petals(id, a.x, a.y, 14, '#6f9bd1'); f.add(id, 'dot', a.x, a.y, { vy: 6, life: 0.6, size: 0.6, col: '#6f9bd1' }); break;
  }
  T.ev.length = 0;
}
function simulate(dt) {
  if (!T || paused && !ses?.online) return; if (mir.phase === 'ready') return;
  if (ses?.match?.paused) return; const n = Math.max(1, Math.ceil(dt / 0.0225)); for (let i = 0; i < Math.min(n, 12); i++) T.step(dt / n); drain();
  if (mir.mode === 3 && T.top() > 15) { for (const b of [...T.bodies.values()]) if (b !== T.active) { view.fx.petals(mir.id, b.x, b.y, 3); T.drop(b); } T.gone.length && word('¡Otra vez!', 'Torre nueva'); }
  if ((sendAt -= dt) <= 0) { sendAt = 1 / 14; const e = T.encode(); if (e.b.length || e.g.length) ses.send({ t: 's', r: mir.seed, b: e.b, g: e.g }); }
}
const talk = (text, id) => { if (!T || mode !== 'game') return; if (id === undefined) { const l = [...T.bodies.values()].filter(b => b.touched && KINDS[b.kind].win.length && b.y1 > view.cam.y); if (!l.length) return; id = pick(l.slice(-5)).id; } view.fx.say(mir.id, text, id); sayAt = 5 + Math.random() * 5; };

// ---------- Interfaz ----------
let toastT, bigT, tipT, lessonN = -1;
function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 3200); }
function big(a, b = '') { const e = $('big'); clearTimeout(bigT); e.classList.toggle('on', !!a); if (a) { e.firstChild.textContent = a; e.lastChild.textContent = b; } }
function word(a, b = '', size = 1, col, x = 0) { const p = T && mainId === mir.id ? T.top() : view.cam.y + 4; view.fx.pop(a, x, p + 3.4, size * 1.25, col); if (b) setTimeout(() => view.fx.pop(b, x, p + 2.2, size * 0.72, col), 90); }
function tip(t, s = 0) { if (mode !== 'game') t = ''; $('tip').textContent = t; clearTimeout(tipT); if (s) tipT = setTimeout(() => { $('tip').textContent = ''; pips(); }, s * 1000); pips(); }
const touch = () => document.body.classList.contains('touch');
function lesson(n) { lessonN = n; if (mode !== 'game') return; const t = touch() ? ['Arrastra el dedo para mover la pieza', 'Toca la pantalla para girarla', 'Desliza hacia abajo para que baje rápido'] : ['Mueve la pieza con las flechas o el ratón', 'Gírala con flecha arriba o clic', 'Bájala rápido con flecha abajo, o corta la cuerda con Espacio']; if (n < 3) tip(t[n]); else { set.learned = Math.max(1, set.learned); save(); tip('Cada tres piezas firmes ganas una magia.', 5); lessonN = -1; } }
function used(k) { if (lessonN === 0 && k === 'move') setTimeout(() => lessonN === 0 && lesson(1), 900), lessonN = 0; else if (lessonN === 1 && k === 'turn') lesson(2); else if (lessonN === 2 && (k === 'fast' || k === 'cut')) lesson(3); }
function pips() { const s = mir.offer, l = $('pips'); l.hidden = !!s || !!$('tip').textContent || !!mir.me?.out || mir.mode > 1; document.body.dataset.play = mir.mode > 1 ? 'no' : ''; l.firstChild.textContent = 'Magia'; [...l.querySelectorAll('i')].forEach((e, i) => e.classList.toggle('f', i < Math.min(sets, CHARGE))); }
function offer(fresh) { const o = mode === 'game' && mir.phase === 'play' ? mir.offer : null; for (const [id, i] of [['mW', 0], ['mD', 1]]) { const b = $(id); b.hidden = !o; document.body.dataset.offer = o ? 'si' : ''; if (o) { const k = MAGIC[o[i]]; b.querySelector('svg').outerHTML = icon(k); b.querySelector('b').textContent = SPELL[k][0]; b.querySelector('span').textContent = SPELL[k][1]; } } if (fresh) { sets = 0; aim(); } pips(); }
const targets = () => mir.ranking().filter(p => p.id !== mir.id && !p.out);
function aim(id) { const l = targets(); if (id !== undefined && l.some(p => p.id === id)) { aimId = id; snd.play('ui'); } else if (!l.some(p => p.id === aimId)) aimId = l[0]?.id ?? null; }
function cast(i) { if (!mir.offer || !inPlay()) return; aim(); ses.send({ t: 'm', w: i, to: i ? aimId ?? 0 : 0 }); $('mW').hidden = $('mD').hidden = true; tip(''); }
const party = n => { if (!still.matches) for (let i = 0; i < n * 6; i++) view.fx.petals(mainId, (Math.random() - 0.5) * 8, view.cam.y + 9 * Math.random(), 2, pick(['#e9b44c', '#e2673f', '#2456a8', '#f8f5ec'])); };
const FACES = { win: ['\\(^o^)/', '(⌐■_■)', 'ヽ(´▽`)/', '(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧'], mid: ['(^_^)b', '(・_・)ノ', '┐(´ー`)┌'], lose: ['(T_T)', '(╥﹏╥)', '(×_×)', '(；一_一)'] };
function board(final) {
  const l = final ? mir.table().map(p => [p.id, 0, p.pts]) : mir.board, k = l.findIndex(b => b[0] === mir.id), ol = $('board'), w = mir.players.get(l[0]?.[0]); if (!w) return; ol.textContent = ''; $('result').hidden = false; $('finalRow').hidden = !final;
  $('verdict').textContent = final ? (k === 0 ? 'La copa es tuya' : `${w.name} gana la copa`) : k === 0 ? 'Ronda para ti' : `Ronda para ${w.name}`; $('face').textContent = pick(k === 0 ? FACES.win : k < 3 ? FACES.mid : FACES.lose) + '  ' + (final ? (k === 0 ? 'Tienes las llaves de la ciudad.' : `Quedaste en el puesto ${k + 1}.`) : mir.round + 1 < ROUNDS ? 'Sigue: ' + TITLES[mir.round + 1][0] + '.' : 'Y ahora, la copa.');
  l.forEach(([id, g, v], i) => { const p = mir.players.get(id); if (!p) return; const li = document.createElement('li'); li.style.setProperty('--i', i); li.className = id === mir.id ? 'me' : ''; li.innerHTML = flag(p.c); const n = document.createElement('div'), s = document.createElement('span'), e = document.createElement('em'); n.className = 'n'; n.textContent = p.name; s.textContent = final ? '' : mir.M.goal ? v.toFixed(1).replace('.', ',') + ' m' : v + (v === 1 ? ' pieza' : ' piezas'); e.textContent = p.pts; if (g) { const m = document.createElement('small'); m.textContent = '+' + g; e.append(m); } li.append(n, s, e); ol.append(li); });
}
let hudK = '';
function hud() {
  const M = mir.M, me = mir.me, s = Math.ceil(mir.left), k = mir.mode === 3 ? '' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if ($('clock').textContent !== k) $('clock').textContent = k; $('clock').classList.toggle('last', mir.phase === 'play' && s <= 10); if (!me) return;
  const h = M.lives ? 'v' + (M.lives - me.lost) + '/' + (T ? Math.max(0, M.pieces - T.next + (T.active ? 1 : 0)) : 0) : M.line ? 'l' + me.placed : ''; if (h !== hudK) { hudK = h; const e = $('mine'); e.textContent = M.lives ? `Quedan ${T ? Math.max(0, M.pieces - T.next + (T.active ? 1 : 0)) : M.pieces} ` : M.line ? `${me.placed} ${me.placed === 1 ? 'pieza' : 'piezas'}` : ''; if (M.lives) for (let i = 0; i < M.lives; i++) { const v = document.createElement('i'); if (i >= M.lives - me.lost) v.className = 'x'; e.append(v); } }
  if (s !== tickS) { if (mir.phase === 'ready' && s <= 3 && s > 0) { sound('tick'); if (s <= 2) big(String(s)); } if (mir.phase === 'play' && s <= 10 && s > 0 && mir.mode !== 3) sound('last'); if (mir.phase === 'play' && s === 30) snd.setTense(1); tickS = s; }
  if (M.goal && mir.phase === 'play') { const top = Math.max(...[...mir.players.values()].map(p => p.hold)), n = Math.ceil(me.hold / 0.5); if (me.hold > 0 && n !== holdN) sound('hold', n * 2); if (me.hold > 0 && !holdN) { word('¡Aguanta!', '', 1.2, '#a9682c'); talk(pick(SAY.high)); } if (me.hold <= 0 && holdN && T?.top() < M.goal) word('¡Uy!', '', 1, '#c4503a'); holdN = me.hold > 0 ? n : 0; snd.setTense(top > 0 ? 2 : [...mir.players.values()].some(p => p.h > M.goal * 0.75) || s < 30 ? 1 : 0); for (const p of mir.players.values()) { if (p.hold > 0.1 && !p.warn && p.id !== mir.id) { p.warn = 1; toast(`${p.name} toca la nube`); } if (p.hold <= 0) p.warn = 0; } }
}
function veil(id) { $('veil').hidden = !id; for (const e of $('veil').children) e.hidden = e.id !== id; }
function pause(on) {
  if (mode === 'game') { paused = on; if (ses?.match && !ses.online) ses.match.paused = on; } $('setTitle').textContent = on && mode === 'game' ? 'Pausa' : 'Ajustes'; $('setNote').textContent = on && mode === 'game' ? (ses?.online ? 'La ronda sigue: tu globo no espera.' : 'La ciudad te espera.') : ''; $('setNote').hidden = mode !== 'game'; $('bExit').hidden = mode !== 'game'; $('bResume').textContent = mode === 'game' ? 'Seguir' : 'Listo'; veil(on ? 'dSet' : null);
}
const link = () => location.origin + location.pathname + (new URLSearchParams(location.search).has('broker') ? location.search : '') + '#' + ses.code;
async function copy() { let ok = true; const l = link(); try { await navigator.clipboard.writeText(l); } catch { const a = document.createElement('textarea'); a.value = l; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); } toast(ok ? 'Enlace copiado. Pásalo a quien quieras.' : l); }
function guests() { const l = [...mir.players.values()].filter(p => !p.bot && p.id !== mir.id).map(p => p.name); $('roomWho').textContent = l.length ? (l.length > 1 ? 'Ya llegaron ' : 'Ya llegó ') + l.join(', ') + '.' : 'Todavía no llega nadie. Puedes empezar igual: entran cuando quieran.'; }
const level = v => { set.level = +v; save(); $('level').value = $('level2').value = set.level; if (ses?.match && mode === 'game') ses.match.level = set.level; };

{ const h = $('menu').querySelector('h1'); let n = 0; for (const w of ['Torre', 'Torcida']) { const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); for (const ch of w) { const i = document.createElement('i'), a = [[-3, 0, 4], [2, 3, -2], [-1, -2, 2], [4, 0, -5], [-4, 4, 0], [3, 0, 2], [-2, 2, 5], [2, 0, 0], [-5, -3, 3], [3, 4, -2], [-1, 0, 4], [6, 7, -6]][n]; i.textContent = ch; i.style.cssText = `--r:${a[0]}deg;--x:${a[1]}px;--y:${a[2]}px;--d:${-n * 0.6}s` + ({ 3: ';--b:#efb842;--c:#1c3672', 6: ';--b:#2456a8;--c:#f8f5ec', 9: ';--b:#d95a3a;--c:#f8f5ec' }[n] || ''); d.append(i); n++; } h.append(d); } }
const colors = () => { $('colors').textContent = ''; TEAM.forEach((_, i) => { const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === set.c); b.setAttribute('aria-label', 'Globo ' + ['coral', 'azul', 'ocre', 'verde', 'rosa', 'castaño'][i]); b.innerHTML = flag(i); b.onclick = () => { set.c = i; save(); colors(); }; $('colors').append(b); }); };
colors(); $('name').value = set.name; $('name').oninput = e => { set.name = e.target.value.slice(0, 14); save(); };
$('howMagic').innerHTML = MAGIC.map((k, i) => `<li class="${i < WHITE ? 'w' : 'd'}">${icon(k)}<div><b>${SPELL[k][0]}</b>${SPELL[k][1]}</div></li>`).join('');
function keys() { const t = touch() ? [['Arrastrar', 'mover'], ['Tocar', 'girar'], ['Deslizar abajo', 'bajar rápido'], ['Latigazo abajo', 'cortar la cuerda'], ['Tocar una torre', 'apuntar']] : [['← →', 'o ratón: mover'], ['↑', 'o clic: girar (Z al revés)'], ['↓', 'bajar rápido'], ['Espacio', 'o clic derecho: cortar la cuerda'], ['Q / E', 'magia clara u oscura'], ['Tab', 'o clic en una torre: apuntar'], ['1 a 4', 'opinar'], ['Esc', 'pausa']]; for (const id of ['howKeys', 'setKeys']) { $(id).textContent = ''; for (const [a, b] of t) { const li = document.createElement('li'), k = document.createElement('b'); k.textContent = a; li.append(k, b); $(id).append(li); } } }
EMOTES.forEach((e, i) => { const b = document.createElement('button'); b.className = 'btn small'; b.textContent = e; b.onclick = () => { emote(i); $('faces').hidden = true; }; $('faces').append(b); });
let emoAt = 0; const emote = i => { if (mode === 'game' && now() > emoAt) { emoAt = now() + 1.2; ses.send({ t: 'e', i }); } };
$('bEmo').onclick = () => ($('faces').hidden = !$('faces').hidden); $('mW').onclick = () => cast(0); $('mD').onclick = () => cast(1);
$('bPlay').onclick = () => connect(() => net.quickMatch(who()), 'Buscamos una partida abierta. Si no hay, abrimos una.', noNet);
$('bSolo').onclick = () => { snd.unlock(); busy++; solo(); };
$('bCreate').onclick = async () => { const s = await connect(() => net.createRoom(net.newCode(), who(), set.level), 'Abriendo tu sala.', noNet); if (s?.code) { history.replaceState(null, '', location.pathname + location.search + '#' + s.code); $('roomCode').textContent = s.code; guests(); veil(s.host ? 'dRoom' : null); } };
$('bBegin').onclick = () => { snd.unlock(); veil(null); if (ses?.match) { ses.match.level = set.level; ses.match.begin(); } }; $('bCopy').onclick = $('chip').onclick = () => copy();
$('bAgain').onclick = () => { $('bAgain').disabled = true; ses?.send({ t: 'r' }); }; $('bCode').onclick = () => { snd.unlock(); veil('dCode'); $('codeErr').textContent = ''; $('code').focus(); };
const enterCode = code => connect(() => net.joinCode(code, who()), 'Tocando el timbre de la sala ' + code + '.', why => { veil('dCode'); $('code').value = code; $('codeErr').textContent = { llena: 'Esa sala ya tiene seis constructores.', nadie: 'Nadie tiene abierta la sala ' + code + '. Revisa el código o crea una nueva.', 'sin-red': 'No hay conexión con el intermediario. Puedes jugar con bots mientras tanto.' }[why] || 'La sala no contesta. Prueba otra vez.'; });
$('fCode').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toUpperCase(); if (!net.validCode(c)) { $('codeErr').textContent = 'Son cinco letras o números, sin 0, 1, I ni O.'; return; } enterCode(c); };
$('bCancel').onclick = () => { busy++; veil(null); if (mode === 'game') menu(); }; $('bHow').onclick = () => veil('dHow'); $('bSet').onclick = $('bPause').onclick = () => pause(true); $('bExit').onclick = $('bLeave').onclick = $('bShut').onclick = () => { veil(null); menu(); };
document.querySelectorAll('.close').forEach(b => (b.onclick = () => (b.id === 'bResume' ? pause(false) : veil(null))));
document.addEventListener('click', e => { if (e.target.closest?.('button')) { snd.unlock(); snd.play('ui'); if (mode === 'game' && $('veil').hidden && $('result').hidden) document.activeElement?.blur?.(); } });
addEventListener('pointerdown', e => { const t = e.pointerType !== 'mouse'; if (t !== touch()) { document.body.classList.toggle('touch', t); keys(); } snd.unlock(); }, true); if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch'); keys();
for (const k of ['vol', 'mus']) { $(k).value = set[k]; $(k).oninput = e => { set[k] = +e.target.value; save(); snd.setVolume(set.vol); snd.setMusic(set.mus); }; } snd.setVolume(set.vol); snd.setMusic(set.mus);
$('level').onchange = $('level2').onchange = e => level(e.target.value); level(set.level); $('shake').checked = set.shake; $('shake').onchange = e => { set.shake = e.target.checked; save(); }; $('qual').value = set.qual; $('qual').onchange = e => { set.qual = e.target.value; save(); size(true); };
addEventListener('keydown', e => { if (e.code === 'Escape' || (e.code === 'KeyP' && mode === 'game' && e.target.tagName !== 'INPUT')) { if (mode === 'game' && !$('dRoom').hidden && !$('veil').hidden) return; if (!$('veil').hidden) { if (!$('dWait').hidden) $('bCancel').click(); else paused ? pause(false) : veil(null); } else if (mode === 'game') pause(true); } });
calm.on = still.matches; still.onchange = () => (calm.on = still.matches);
const input = new Input(cv, { tower: () => (inPlay() || (T && mode === 'game' && mir.phase === 'play') ? T : null), busy: () => !$('veil').hidden || paused, rival: (x, y) => mode === 'game' && mir.mode < 2 ? view.rivalAt(x, y) : null, aim, world: x => view.toWorld(x), px: () => view.S, magic: cast, emote, cycle: () => { const l = targets(), i = l.findIndex(p => p.id === aimId); if (l.length) aim(l[(i + 1) % l.length].id); }, used });

// ---------- Bucle ----------
const maxPr = () => Math.min(set.qual === 'alta' ? 2 : set.qual === 'baja' ? 1 : 1.75, devicePixelRatio || 1);
let rT; function size(hard) { if (hard === true) pr = maxPr(); pr = Math.min(pr, maxPr()); view.resize(innerWidth, innerHeight, pr); }
addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => size(), 90); });
let last = now(), sum = 0, frames = 0, hot = 0, hudAt = 0;
function frame() {
  requestAnimationFrame(frame); const t = now(), real = t - last; last = t; const dt = Math.min(0.12, real); dtS += (Math.max(0.004, Math.min(0.022, dt)) - dtS) * 0.1; const step = Math.abs(dt - dtS) < 0.005 ? dtS : dt;
  if (set.qual === 'auto' && real < 0.4 && !document.hidden) { sum += real; if (++frames === 60) { const ms = sum / 60 * 1000; frames = sum = 0; hot = ms > 22 ? hot + 1 : 0; if (hot >= 2 && pr > 0.8) { hot = 0; pr = Math.max(0.8, pr * 0.82); view.resize(innerWidth, innerHeight, pr); } } }
  introT += dt; input.update(dt); if (mode === 'game') simulate(step); mir.sample(t, ses?.host ? 0.08 : 0.15); if (mode === 'menu' && !mir.players.has(mainId)) mainId = leader();
  if (T && inPlay() && (sayAt -= dt) <= 0) talk(pick(SAY.calm)); if (mode === 'game' && (mir.phase === 'end' || mir.phase === 'final') && Math.random() < dt * 5) party(0.4);
  view.draw({ mir, T: mode === 'game' ? T : null, mode, main: mainId, dt, t, introT, showAim: mir.offer && inPlay() ? aimId : null }); view.warm(); if (mir.offer) aim();
  if (mode === 'game' && t > hudAt) { hudAt = t + 0.1; hud(); }
}
let hid = now(); net.ticker(50, () => { const t = now(), dt = Math.min(0.25, t - hid); hid = t; if (document.hidden && mode === 'game') simulate(dt); }); // la torre propia sigue viva con la pestaña oculta
if (location.hostname === 'localhost') window.torre = { get mir() { return mir; }, get ses() { return ses; }, get T() { return T; }, get mode() { return mode; }, get main() { return mainId; }, set, view, input };
const code = location.hash.slice(1).toUpperCase(); size(true); menu(); document.fonts?.load('40px Berkshire'); document.fonts?.load('800 16px Alegreya');
if (net.validCode(code)) { history.replaceState(null, '', location.pathname + location.search + '#' + code); enterCode(code); }
addEventListener('hashchange', () => { const c = location.hash.slice(1).toUpperCase(); if (net.validCode(c) && c !== ses?.code) enterCode(c); }); // enlace pegado con el juego ya abierto
requestAnimationFrame(frame); document.body.classList.add('on');
export { MODES, HOLD, F, BIRD };
