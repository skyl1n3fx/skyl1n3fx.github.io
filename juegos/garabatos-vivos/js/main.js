// Une todo: sesión de red, copia de la partida, escena, mesa de dibujo e interfaz.
import { Scene, doodad } from './scene.js';
import { Editor } from './editor.js';
import { Input } from './input.js';
import { Mirror } from './mirror.js';
import { title } from './title.js';
import { localSession, createRoom, joinCode, quickMatch, rejoin, newCode, validCode } from './net.js';
import { CLASSES, Desfile } from './trials.js';
import { DT } from './critter.js';
import { EMOTES, TIME, DIPLOMAS } from './match.js';
import { SAMPLES, inventDoodle, rigOf, cleanDoodle, COLORS, PI } from './doodle.js';
import { fit, thumb, part, weapon } from './draw.js';
import { waxTile, paper, INK, RED, PEN, PAPER, PENCIL, DISP, line, curve, stroke, fill, oval, rect, poly, text, wax, setBoil } from './ink.js';
import * as sfx from './audio.js';

const $ = s => document.querySelector(s), body = document.body, el = (t, c, p, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; p?.append(e); return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cfg = { name: '', vol: 0.7, mus: 0.45, shake: !calm.matches, qual: 'auto', book: [] };
try { const o = JSON.parse(localStorage.getItem('garabatos-vivos') || '{}'); for (const k in cfg) if (typeof o[k] === typeof cfg[k]) cfg[k] = o[k]; cfg.book = (Array.isArray(cfg.book) ? cfg.book : []).map(d => cleanDoodle(d)).filter(Boolean).slice(0, 8); } catch { /* sin almacenamiento: se juega igual */ }
const save = () => { try { localStorage.setItem('garabatos-vivos', JSON.stringify(cfg)); } catch { /* igual */ } };

const INFO = {
  carrera: { n: 'Carrera de obstáculos', g: 'Corre solo. Tú decides cuándo salta y a quién pega.', i: 'Saltar', a: 'Golpe' },
  sumo: { n: 'Sumo sobre la goma', g: 'Échalos fuera. Tres vidas, y la goma se gasta.', i: 'Abalanzarse', a: 'Golpe' },
  cuadernos: { n: 'Salto de cuadernos', g: 'Sube, sube, que viene la tinta.', i: 'Saltar', a: 'Girar o aletear' },
  cuerda: { n: 'Tirón de cuerda', g: 'Tira justo cuando se cierra el aro.', i: 'Tirar', a: 'Clavar patas' },
};
const ASK = [['¿Cuál es la más guapa?', 'Belleza oficial', '#e8659b'], ['¿Cuál da más miedo?', 'Pesadilla de recreo', '#26304f'], ['¿Cuál no hay quien la entienda?', 'Arte incomprendido', '#2ba3b5']];
const DIP = { manolarga: ['Mano larga', 'Pegó a todo lo que se movía'], saco: ['Saco de boxeo', 'Nadie recibió tanto con tanta dignidad'], buzo: ['Buzo de tintero', 'Se cayó de todo lo que tenía borde'], canguro: ['Canguro de mesa', 'Apenas tocó el suelo'], chinchetas: ['Imán de chinchetas', 'Las encontró todas. Con el pie'], metronomo: ['Metrónomo humano', 'Tiró siempre a tiempo'], pesado: ['Peso pesado', 'Hicieron falta dos ceras'], pluma: ['Peso pluma', 'Una corriente de aire y adiós'], esponja: ['Esponja de tinta', 'Se bebió cada gota'], tranquilo: ['Buen compañero', 'Estuvo. Y eso ya es mucho'] };

const scene = new Scene($('#view')), heads = new Map();
let ses = null, mir = null, mode = 'menu', show = null, shown = '', busy = 0, sendAt = 0, dirty = false, readyUp = false, lastLeft = 99, demo = null, demoAcc = 0, acc = 0, stepAcc = 0, voting = null, cut = true, fps = 16, relay = false;

// ---- Texturas y dibujos de la interfaz ----
function skin() {
  const root = document.documentElement.style, url = c => `url(${c.toDataURL()})`; for (const [n, c] of [['roja', RED], ['azul', PEN], ['verde', COLORS[5]], ['naranja', COLORS[3]], ['gris', COLORS[9]]]) root.setProperty('--cera-' + n, url(waxTile(c)));
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); f(g); return url(c); };
  root.setProperty('--cuadros', mk(96, 96, g => { g.fillStyle = paper(); g.fillRect(0, 0, 96, 96); })); root.setProperty('--raya', mk(160, 9, g => { curve(g, [2, 4, 30, 6, 60, 3, 95, 6, 130, 3, 158, 5], 3, 1); stroke(g, PEN, 2.4); }));
  root.setProperty('--reloj', mk(74, 74, g => { oval(g, 37, 40, 31, 30, { f: '#fff', w: 3.6 }); rect(g, 31, 1, 12, 7, { f: wax(RED), w: 2.4 }); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line(g, 37 + Math.cos(a) * 26, 40 + Math.sin(a) * 25, 37 + Math.cos(a) * 28.5, 40 + Math.sin(a) * 27.5, { w: 1.6, amp: 0 }); } })); root.setProperty('--estrella', mk(46, 46, g => { const p = []; for (let i = 0; i < 10; i++) { const a = i / 5 * Math.PI - Math.PI / 2, r = i % 2 ? 14 : 22; p.push(23 + Math.cos(a) * r, 24 + Math.sin(a) * r); } poly(g, p, { f: wax(COLORS[4]), w: 2.6 }); }));
  $('#edSet').style.backgroundImage = $('#bSet').style.backgroundImage = mk(54, 54, g => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(g, 27, 27, 27 + Math.cos(a) * 23, 27 + Math.sin(a) * 23, { w: 8, amp: 0.5 }); } oval(g, 27, 27, 16, 16, { f: wax(COLORS[4]), w: 3 }); oval(g, 27, 27, 6, 6, { f: PAPER, w: 2.6 }); }); $('#bPause').style.backgroundImage = mk(48, 48, g => { oval(g, 24, 24, 20, 20, { f: '#fff', w: 3 }); line(g, 18, 15, 18, 33, { w: 5 }); line(g, 30, 15, 30, 33, { w: 5 }); });
  for (const k of ['peso', 'velocidad', 'salto', 'golpe']) for (let i = 0; i < 5; i++) el('i', '', $('#n-' + k)); $('#emos').textContent = ''; EMOTES.forEach((t, i) => { const b = el('button', '', $('#emos'), t); b.setAttribute('aria-label', 'Gesto ' + (i + 1)); b.onclick = () => emote(i); });
}
function padIcons(kind) {
  const draw = (cv, f, c) => { cv.width = cv.height = 208; const g = cv.getContext('2d'); g.scale(2, 2); oval(g, 52, 52, 45, 45, { f: wax(c), w: 4.4, amp: 1.4 }); f(g); }, W = { c: PAPER, w: 8, amp: 0.8 }, I = { c: INK, w: 13, amp: 0.8 }, seg = (g, l) => { for (const o of [I, W]) for (const s of l) line(g, ...s, o); };
  draw($('#tImp canvas'), g => (kind === 'cuerda' ? seg(g, [[26, 52, 78, 52], [40, 36, 24, 52], [40, 68, 24, 52], [64, 36, 80, 52], [64, 68, 80, 52]]) : kind === 'sumo' ? seg(g, [[24, 66, 40, 38], [40, 38, 76, 48], [76, 48, 62, 32], [76, 48, 60, 62]]) : seg(g, [[52, 78, 52, 28], [52, 26, 32, 48], [52, 26, 72, 48]])), COLORS[5]);
  draw($('#tAct canvas'), g => (kind === 'cuadernos' ? seg(g, [[30, 64, 30, 40], [30, 40, 72, 40], [72, 40, 60, 28], [72, 40, 60, 54]]) : kind === 'cuerda' ? seg(g, [[52, 24, 52, 62], [34, 46, 52, 64], [70, 46, 52, 64], [28, 78, 76, 78]]) : (g.save(), g.translate(26, 52), g.scale(1.6, 1.6), weapon(g, 'guante', 0, 0, 0, 1, 0.1), g.restore())), COLORS[1]);
  $('#tImp span').textContent = INFO[kind].i; $('#tAct span').textContent = INFO[kind].a;
}
function howTo() {
  const rows = [['Dibuja un garabato cerrado: ese es el cuerpo. Si es grande y de cera, pesa y empuja. Si es pequeño y de boli, vuela.', g => fit(g, rigOf(cleanDoodle({ s: SAMPLES[0].d.s, p: [] })), 0, 0, 124, 82, 6)], ['Arrástrale piezas. Las ruedas corren, los muelles saltan, las botas agarran y los lápices pinchan.', g => { part(g, PI.rueda, 24, 40, 0, 1, undefined, 1.2); part(g, PI.muelle, 56, 40, 0, 1, undefined, 0.9); part(g, PI.lapiz, 82, 44, 0, 1, undefined, 0.8); }], ['Compite con dos botones: Espacio y X, clic y clic derecho, o los dos botones de la pantalla.', g => { rect(g, 6, 28, 70, 28, { f: '#fff', w: 2.6 }); text(g, 'Espacio', 41, 43, 18); rect(g, 86, 28, 30, 28, { f: '#fff', w: 2.6 }); text(g, 'X', 101, 43, 20); }], ['Entre pruebas ganas tinta para retocar tu criatura. Quien va último gana un poco más.', g => { curve(g, [62, 8, 80, 38, 84, 54, 62, 74, 40, 54, 44, 38, 62, 8], 1, 1, true); fill(g, wax(PEN)); stroke(g, INK, 3); }], ['Al final se vota y todo el mundo se lleva un diploma.', g => { oval(g, 62, 32, 24, 24, { f: wax(COLORS[4]), w: 3 }); line(g, 50, 52, 42, 78, { c: RED, w: 7 }); line(g, 74, 52, 82, 78, { c: RED, w: 7 }); text(g, '1', 62, 34, 32, { font: DISP }); }]];
  const box = $('.how'); for (const [t, f] of rows) { const d = el('div', '', box), c = el('canvas', '', d); c.width = 248; c.height = 164; const g = c.getContext('2d'); g.scale(2, 2); f(g); el('p', '', d, t); }
}
const head = id => { let h = heads.get(id); const p = mir?.ps.get(id); if (!p) return null; if (!h || h.d !== p.d) { const c = document.createElement('canvas'); c.width = 128; c.height = 104; const g = c.getContext('2d'); g.scale(2, 2); fit(g, p.rig, 0, 0, 64, 52, 3); h = { d: p.d, c }; heads.set(id, h); } return h.c; };

// ---- Cuadros y avisos ----
let toastT = 0; function toast(t, s = 3.4) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), s * 1000); }
function dialog(id) { document.querySelectorAll('.page').forEach(p => { p.hidden = p.id !== id; }); $('#veil').hidden = !id; input.reset(); if (ses?.host && !ses.online && ses.match) ses.match.paused = id === 'dSet' && mode === 'game'; }
const openSet = () => { const g = mode === 'game'; $('#setTitle').textContent = g && !ses.online ? 'Pausa' : 'Ajustes'; $('#setNote').textContent = g && ses.online ? 'La partida sigue mientras miras esto.' : ''; $('#bExit').hidden = !g; dialog('dSet'); };
const emote = i => ses && mode === 'game' && ses.send({ t: 'em', i });

// ---- Entrar y salir ----
const who = () => ({ name: cfg.name || 'Anónimo' });
async function enter(make, txt, fail) {
  sfx.unlock(); sfx.play('ui'); const me = ++busy; $('#waitTxt').textContent = txt; dialog('dWait');
  try { const s = await make(); if (me !== busy) return s.close(); dialog(null); attach(s); return true; }
  catch (e) { if (me !== busy) return; dialog(null); fail(e.message); }
}
const bots = why => { attach(localSession(who())); if (why) toast(why, 5); };
const NONET = 'No hay conexión con la mesa. Juegas con bots mientras tanto.';
const play = () => enter(() => quickMatch(who()), 'Buscando mesa...', () => bots(NONET));
const create = () => { const c = newCode(); enter(() => createRoom(c, who()), 'Abriendo la sala...', () => bots('No se pudo abrir la sala. Juegas con bots mientras tanto.')).then(ok => { if (ok) { location.hash = c; $('#roomCode').textContent = c; dialog('dRoom'); people(); } }); };
function join(c) { c = c.trim().toUpperCase(); if (!validCode(c)) { $('#codeErr').textContent = 'Son cinco letras o números, sin O, I, 0 ni 1.'; sfx.play('no'); return; } enter(() => joinCode(c, who()), `Entrando en ${c}...`, w => { dialog('dCode'); $('#code').value = c; $('#codeErr').textContent = w === 'nadie' ? `No hay ninguna sala ${c} abierta. ¿Está bien copiado?` : w === 'llena' ? 'Esa sala está llena: ya son ocho.' : 'No se pudo conectar. Prueba otra vez en un momento.'; sfx.play('no'); }).then(ok => { if (ok) location.hash = c; }); }

function attach(s, quiet) {
  relay = !!quiet && editor.active; ses?.close(); ses = s; mode = 'game'; body.dataset.mode = 'game'; demo = null; heads.clear(); scene.em.clear(); mir = new Mirror(s.host ? s.match : null, on); acc = 0; stepAcc = 0; shown = ''; cut = true; $('#menu').inert = true;
  s.onmsg = m => mir?.recv(m); s.onclose = lost; $('#room').hidden = !s.code; if (s.code) $('#room b').textContent = s.code; s.start(); if (!quiet && s.online && !s.host) toast('¡Dentro! Dibuja, que se acaba el recreo.');
}
async function lost() { // se fue quien hacía de anfitrión: alguien hereda la sala
  const old = ses, m = mir, me = ++busy; if (!m) return; const seed = { seats: [...m.ps.values()].map(p => ({ id: p.id, name: p.name, bot: p.bot, d: p.d, pt: p.pt, ink: p.ink })), no: m.no, idx: m.idx, plan: m.plan, phase: m.phase, aw: m.aw }; $('#waitTxt').textContent = 'Se fue el anfitrión. Pasando la libreta...'; dialog('dWait');
  try { await new Promise(r => setTimeout(r, 200 + Math.random() * 900)); const s = await rejoin(old, { ...who(), was: m.id }, seed); if (me !== busy) return s.close(); dialog(null); attach(s, true); toast(s.host ? 'Ahora la sala la llevas tú.' : 'Listo, seguimos.'); }
  catch { if (me !== busy) return; dialog(null); attach(localSession({ ...who(), was: m.id }, { seed }), true); toast('Se cortó la conexión. Sigues con bots desde donde estabas.', 5); }
}
function exit() { busy++; ses?.close(); ses = null; mir = null; mode = 'menu'; body.dataset.mode = 'menu'; body.classList.remove('lobby'); $('#menu').inert = false; editor.close(); for (const i of ['#ed', '#hud', '#intro', '#result', '#vote', '#awards', '#room']) $(i).hidden = true; $('#count').textContent = ''; dialog(null); if (location.hash) history.replaceState(null, '', location.pathname + location.search); sfx.setMood('menu'); newDemo(); cut = true; }

// ---- Fases ----
const editor = new Editor({ onchange: () => { dirty = true; if (readyUp && mir.phase === 'lobby') readyUp = false; } });
function sendDoodle() { if (!dirty || !ses || !editor.valid()) return; dirty = false; sendAt = performance.now() + 700; ses.send({ t: 'd', d: cleanDoodle(editor.d, editor.ink) }); }
function on(k, m) {
  if (k === 'hi') { phase(mir.phase, true); people(); } else if (k === 'people') people(); else if (k === 'phase') phase(m.ph); else if (k === 'ev') event(m);
  else if (k === 'doodle') { if (m === mir.id && editor.active && mir.phase === 'retouch' && !editor.hist.length && !editor.cur && !editor.drag) { editor.open(mir.me.d, mir.me.ink); dirty = false; } } // al volver a la mesa, el garabato llega después del saludo
  else if (k === 'emote') { scene.em.set(m.id, { text: EMOTES[m.i], until: scene.t + 2.2 }); sfx.play('emote', { pitch: 1 }); if (!['reveal', 'intro', 'trial', 'result'].includes(mir.phase)) toast(`${mir.ps.get(m.id)?.name}: ${EMOTES[m.i]}`, 1.6); }
}
function phase(ph, first) {
  const prev = shown; shown = ph; const edit = ['lobby', 'draw', 'retouch'].includes(ph), trial = ['intro', 'trial', 'result'].includes(ph); body.classList.toggle('lobby', ph === 'lobby'); lastLeft = 99; readyUp = false; input.reset();
  if (editor.active && !edit) { if (editor.valid()) { const d = cleanDoodle(editor.d); cfg.book = [d, ...cfg.book.filter(b => JSON.stringify(b) !== JSON.stringify(d))].slice(0, 8); save(); } editor.close(); }
  $('#ed').hidden = !edit; $('#hud').hidden = !(trial || ph === 'reveal'); $('#intro').hidden = ph !== 'intro' && ph !== 'reveal'; $('#result').hidden = ph !== 'result'; $('#vote').hidden = ph !== 'vote'; $('#awards').hidden = ph !== 'awards'; $('#tImp').hidden = $('#tAct').hidden = !['intro', 'trial'].includes(ph); $('#timer').textContent = ''; if (ph !== 'trial') { $('#count').textContent = ''; $('#count').className = ''; } if ($('#dSamples').hidden === false) dialog(null);
  if (edit) {
    const me = mir.me, keep = (ph === 'draw' && prev === 'lobby') || relay || (prev === ph && editor.active); relay = false; if (!keep) editor.open(ph === 'retouch' || (first && prev === '' && me && !fresh()) ? me.d : null, me?.ink ?? 80, false); else editor.ink = me?.ink ?? 80; $('#edTitle').textContent = ph === 'retouch' ? 'Retoques' : ph === 'lobby' ? 'Mientras llegan, dibuja' : 'Dibuja tu criatura'; $('#edClock').hidden = ph === 'lobby'; if (ph === 'retouch' && me) $('#hint').textContent = `Tienes ${Math.floor(editor.left())} de tinta sin gastar. ¿Más patas? ¿Un arma?`; sfx.setMood('draw'); if (keep) { dirty = true; if (prev === 'lobby') sfx.play('whistle'); } $('#undo').parentElement.hidden = false; show = null;
  } else if (ph === 'reveal') { show = new Desfile({ seed: 2, list: [...mir.ps.values()].map(p => ({ id: p.id, rig: p.rig, bot: true })) }); show.frozen = false; $('#intro .num').textContent = `Partida ${mir.no}`; $('#intro h2').textContent = '¡Han cobrado vida!'; $('#intro .goal').textContent = 'Preparadas o no, empieza el recreo'; restart('#intro'); sfx.play('live'); sfx.setMood('calm'); cut = true; }
  else if (ph === 'intro') { show = null; const i = INFO[mir.kind]; $('#intro .num').textContent = `Prueba ${mir.idx + 1} de 4`; $('#intro h2').textContent = i.n; $('#intro .goal').textContent = i.g; padIcons(mir.kind); restart('#intro'); sfx.play('stamp'); sfx.setMood('trial'); cut = true; }
  else if (ph === 'trial') { $('#count').textContent = '¡YA!'; $('#count').className = ''; void $('#count').offsetWidth; $('#count').className = 'go'; sfx.play('whistle'); if (first) padIcons(mir.kind); }
  else if (ph === 'result') result(); else if (ph === 'vote') { voting = { i: 0, v: [null, null, null] }; ballot(); sfx.setMood('calm'); } else if (ph === 'awards') awards();
  people(); refreshReady();
}
const restart = s => { const e = $(s); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; };
const fresh = () => !cfg.book.length || !mir.me || JSON.stringify(mir.me.d) !== JSON.stringify(cfg.book[0]);
function people() {
  if (!mir) return; const hum = [...mir.ps.values()].filter(p => !p.bot), t = hum.length < 2 ? 'Aún no ha llegado nadie más' : hum.map(p => p.name).join(', '); if (ses?.code) { $('#room').hidden = mir.phase !== 'lobby'; $('#room span').textContent = t + (ses.host ? '' : '. Espera a que empiece el anfitrión'); $('#bBegin').hidden = !ses.host; $('#roomWho').textContent = hum.length < 2 ? 'Aún no ha llegado nadie más.' : 'En la sala: ' + t; } refreshReady();
  if (editor.active && mir.me) editor.ink = Math.max(editor.ink, mir.phase === 'retouch' ? mir.me.ink : 0) || editor.ink;
}
function refreshReady() { if (!mir) return; const w = [...mir.ps.values()].filter(p => !p.bot && !p.ok).length, b = $('#bReady'); const ok = mir.me?.ok; b.hidden = mir.phase === 'lobby'; b.classList.toggle('wait', !!ok); b.textContent = ok ? (w ? `Faltan ${w}` : 'Vamos') : '¡Listo!'; for (const q of ['#bNext', '#bAgain']) { const e = $(q); e.classList.toggle('wait', !!ok); e.textContent = ok && w ? `Faltan ${w}` : q === '#bNext' ? 'Seguir' : 'Otra partida'; } }
const ready = v => { if (!ses || !mir) return; if (v && mir.phase === 'draw' && !editor.valid()) { sfx.play('no'); toast('Primero un cuerpo: haz un garabato cerrado o usa una muestra.'); return; } sendDoodle(); ses.send({ t: 'ok', v: v ? 1 : 0 }); sfx.play(v ? 'stamp' : 'ui'); };

function result() {
  const me = mir.id, r = mir.rank, i = r.indexOf(me), won = mir.won >= 0 ? mir.trial?.cs.get(me)?.team === mir.won : i < Math.ceil(r.length / 2), box = $('#result ol'), T = mir.trial; const kao = i < 0 ? 'Entras en la siguiente (^_^)/' : mir.won >= 0 ? (won ? '¡Tu equipo gana! (ง^o^)ง' : 'Al tintero (x_x)') : i === 0 ? '¡Primer puesto! (^o^)/' : won ? 'Nada mal (^_~)b' : i === r.length - 1 ? 'Última... (T_T)' : 'Se puede mejorar (._.)'; $('#result h2').textContent = kao; box.textContent = '';
  setTimeout(() => { if (mir?.phase !== 'result') return; box.textContent = ''; mir.rank.forEach((id, k) => { const p = mir.ps.get(id); if (!p) return; const li = el('li', id === me ? 'me' : '', box); li.style.animationDelay = k * 0.06 + 's'; el('span', '', li, k + 1); const c = el('canvas', '', li); c.width = 128; c.height = 104; const h = head(id); if (h) c.getContext('2d').drawImage(h, 0, 0); el('span', '', li, p.name); el('b', '', li, '+' + p.g); el('i', '', li, p.pt); }); const c = T?.cs.get(me); $('#result .gain').textContent = `Tienes ${mir.me?.ink ?? 0} de tinta en total${mir.idx < 3 ? ' para retocarla' : ''}.`; void c; }, 60); sfx.play(won ? 'win' : 'meh'); sfx.setMood('calm');
}
const lamina = (box, p, i, tag = 'div') => { const d = el(tag, 'lam' + (p.id === mir.id ? ' me' : ''), box); d.style.setProperty('--r', ((i * 37 % 7) - 3) * 0.5 + 'deg'); d.style.animationDelay = i * 0.05 + 's'; const c = el('canvas', '', d); requestAnimationFrame(() => thumb(c, p.d, { pad: 8 })); el('div', 'who', d, p.name); return d; };
const cols = n => String(innerWidth < 700 ? 2 : n > 6 ? 4 : n > 4 ? 3 : n);
function ballot() {
  const { i, v } = voting, w = $('#vote .wall'); w.textContent = ''; const l = [...mir.ps.values()]; w.style.setProperty('--n', cols(l.length)); $('#vote .num').textContent = i < 3 ? `Voto ${i + 1} de 3` : 'Votos entregados'; $('#vote h2').textContent = i < 3 ? ASK[i][0] : 'Contando papeletas... (o_o)';
  l.forEach((p, k) => { const b = lamina(w, p, k, 'button'); b.disabled = p.id === mir.id || i > 2; if (p.id === mir.id) b.title = 'No vale votarse'; v.forEach((q, n) => { if (q === p.id) { const s = el('span', 'pega', b, ASK[n][1].split(' ')[0]); s.style.setProperty('--c', ASK[n][2]); s.style.setProperty('--k', v.slice(0, n).filter(x => x === q).length); } }); b.onclick = () => { if (voting.i > 2) return; voting.v[voting.i++] = p.id; sfx.play('stamp'); ses.send({ t: 'v', v: voting.v }); ballot(); w.querySelectorAll('.lam').forEach(e => { e.style.animation = 'none'; }); }; });
}
function awards() {
  setTimeout(() => {
    if (mir?.phase !== 'awards') return; const a = mir.aw, w = $('#awards .wall'), i = a.rank.indexOf(mir.id), win = mir.ps.get(a.rank[0]); w.textContent = ''; w.style.setProperty('--n', cols(a.rank.length)); $('#awards h2').textContent = i === 0 ? '¡Has ganado el recreo!' : `Gana ${win?.name ?? 'alguien'}`; $('#awards .kao').textContent = i === 0 ? '\\(^o^)/ matrícula de honor' : i === 1 ? '(ToT) por los pelos' : i < a.rank.length - 1 ? '(^_^;) aprobado raspado' : '(x_x) nos vemos en septiembre';
    a.rank.forEach((id, k) => { const p = mir.ps.get(id); if (!p) return; const d = lamina(w, p, k), g = DIP[DIPLOMAS[a.dip.find(x => x[0] === id)?.[1] ?? 9]]; el('span', 'pos', d, k + 1); el('small', '', d, `${p.pt} puntos`); el('div', 'dip', d, g[0]); el('small', '', d, g[1]); let n = 0; a.wins.forEach((x, q) => { if (x && x[0] === id) { const s = el('span', 'pega', d, ASK[q][1]); s.style.setProperty('--c', ASK[q][2]); s.style.setProperty('--k', n++); s.style.setProperty('--d', 0.6 + q * 0.35 + 's'); setTimeout(() => sfx.play('stamp'), 700 + q * 350); } }); });
  }, 80); sfx.play('win'); sfx.setMood('menu');
}
function saveSheet() { // lámina para guardar, con la galería y los diplomas
  const a = mir.aw; if (!a) return; const n = a.rank.length, C = n > 6 ? 4 : 3, R = Math.ceil(n / C), W = 1500, H = 230 + R * 380, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = paper(); g.fillRect(0, 0, W, H); title(g, 90, 40, 480, 1, false); text(g, `Partida ${mir.no}`, W - 90, 90, 44, { al: 'right', c: PEN }); text(g, 'cuadro de honor', W - 90, 140, 44, { al: 'right', c: RED });
  a.rank.forEach((id, k) => { const p = mir.ps.get(id); if (!p) return; const x = 60 + (k % C) * (W - 120) / C, y = 230 + Math.floor(k / C) * 380, w = (W - 120) / C, d = DIP[DIPLOMAS[a.dip.find(q => q[0] === id)?.[1] ?? 9]]; fit(g, p.rig, x, y, w, 230, 16); text(g, `${k + 1}. ${p.name}`, x + w / 2, y + 256, 38, { font: DISP }); text(g, d[0], x + w / 2, y + 298, 32, { c: RED, font: DISP }); const q = a.wins.map((v, i) => (v && v[0] === id ? ASK[i][1] : 0)).filter(Boolean).join(', '); text(g, q || `${p.pt} puntos`, x + w / 2, y + 334, 27, { c: PEN }); });
  c.toBlob(b => { const u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = 'garabatos-vivos.png'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }); sfx.play('stamp');
}

// ---- Lo que pasa en la prueba: sonido, palabras, salpicaduras ----
function event(e) {
  const T = mir.trial; if (!T) return; const c = T.cs.get(e.id), by = T.cs.get(e.by), own = e.id === mir.id || e.by === mir.id, x = e.x ?? c?.x ?? scene.cam.x, y = e.y ?? c?.y ?? scene.cam.y, half = scene.w / 2 / scene.cam.z, dist = Math.hypot(x - scene.cam.x, y - scene.cam.y) / half, near = own ? 1 : Math.max(0, 0.75 - Math.max(0, dist - 0.7) * 0.9), o = { near, pan: (x - scene.cam.x) / half * 0.7, pitch: c ? 1.25 / Math.sqrt(c.rig.mass) : 1, f: e.f ?? 0.5 }, fx = scene.fx, big = own ? 1 : 0.35, col = c ? COLORS[c.rig.d.s[0][0]] : PEN; if (near < 0.06 && e.k !== 'fin') return; const feet = c ? c.y + c.rig.bottom + c.rig.clear : y;
  switch (e.k) {
    case 'jump': fx.dust(x, feet, 3); sfx.play('jump', { ...o, near: near * (own ? 1 : 0.35) }); break; case 'land': fx.dust(x, feet, 2 + e.f * 5 | 0); sfx.play('land', { ...o, near: near * (own ? 0.8 : 0.3) }); break; case 'act': sfx.play('act', { ...o, near: near * (own ? 0.8 : 0.45) }); break;
    case 'hit': fx.rays(x, y, INK, 10, 26); fx.bits(x, y, col, 7, 210); fx.word(['¡ZAS!', '¡PAF!', '¡TOMA!', '¡CLONC!'][Math.random() * 4 | 0], x, y - 46, RED, own ? 44 : 27); fx.jolt(9 * big); if (own) scene.cam.z *= 1.035; sfx.play('hit', { ...o, f: Math.min(1, (e.f || 300) / 600) }); break;
    case 'drop': fx.splat(x, y, PEN, 6, 130); if (e.id === mir.id) fx.word('+3', x, y - 20, PEN, 30); sfx.play('drop', { ...o, near: own ? 0.8 : near * 0.3 }); break; case 'crack': fx.bits(x, y, '#ffffff', 26, 330); fx.rays(x, y, INK, 12, 50); fx.jolt(8 * big); if (e.id === mir.id) fx.word('¡CRUNCH!', x, y - 70, PEN, 46); sfx.play('crack', o); break; case 'plop': fx.splat(x, feet, PEN, 5, 150); sfx.play('plop', o); break;
    case 'tack': fx.word('¡AY!', x, y - 50, RED, own ? 44 : 28); fx.rays(x, feet, RED, 8, 16); fx.jolt(6 * big); sfx.play('tack', o); break; case 'boing': scene.bounce.set(e.i, scene.t); fx.word('¡BOING!', x, y - 40, COLORS[5], own ? 40 : 26); sfx.play('boing', o); break; case 'bonk': fx.word('¡BONK!', x, y - 50, COLORS[1], own ? 44 : 28); fx.rays(x, y, INK, 9, 26); fx.jolt(8 * big); sfx.play('bonk', o); break; case 'fall': sfx.play('fall', o); break;
    case 'ko': fx.word(e.id === mir.id ? '¡FUERA!' : 'fuera', Math.max(-half * 0.8, Math.min(half * 0.8, x)), 110, RED, own ? 56 : 32); fx.splat(x, 200, col, 16, 420); fx.jolt(own ? 10 : 3); sfx.play('ko', { ...o, near: own ? 1 : 0.4 }); if (by && by.id === mir.id) toast(`Has echado a ${mir.ps.get(e.id)?.name}`, 1.6); break; case 'turn': sfx.play('turn', { ...o, near: own ? 0.8 : near * 0.2 }); break; case 'flap': fx.dust(x, feet, 5); sfx.play('flap', { ...o, near: own ? 1 : near * 0.3 }); break; case 'rip': fx.bits(x, y, '#ffffff', 12, 130); sfx.play('rip', { ...o, near: near * 0.6 }); break;
    case 'dunk': fx.splat(x, feet, PEN, 22, 420); fx.word('¡CHOF!', x, y - 40, PEN, own ? 48 : 28); fx.jolt(6 * big); sfx.play('dunk', o); break; case 'pull': { const q = e.q; if (own) fx.word(q === 2 ? '¡CLAVADO!' : q ? 'bien' : 'uy...', x, c.y - c.rig.rad - 140, q === 2 ? COLORS[5] : q ? PEN : PENCIL, q === 2 ? 38 : 28); if (q) fx.dust(x, feet, own ? 6 : 2); if (q === 2 && own) fx.jolt(3); sfx.play('pull', { ...o, near: own ? 1 : 0.12, f: q / 2 }); break; }
    case 'goal': for (let i = 0; i < 3; i++) fx.bits(x, y - 50, COLORS[2 + i * 2], 9, 330); fx.word(e.id === mir.id ? '¡META!' : mir.ps.get(e.id)?.name || '', x, y - 70, e.id === mir.id ? RED : PEN, own ? 58 : 30); sfx.play('goal', { ...o, near: own ? 1 : 0.4 }); break; case 'fin': sfx.play('fin'); $('#count').textContent = '¡TIEMPO!'; $('#count').className = ''; void $('#count').offsetWidth; $('#count').className = 'go'; break;
  }
}

// Marcador: una regla con las cabezas avanzando, o las vidas de cada cual
function strip(T, kind) {
  const g = scene.screen(), W = scene.w, own = mir.id, small = W < 700, w = Math.min(W - (small ? 90 : 220), 760), x = small ? 14 : (W - w) / 2, y = 44, l = [...T.cs.values()].sort((a, b) => (a.id === own) - (b.id === own));
  if (kind === 'carrera' || kind === 'cuadernos') { rect(g, x, y, w, 13, { f: '#e9c98d', w: 2.4, amp: 0.5 }); for (let i = 1; i < 20; i++) line(g, x + w * i / 20, y, x + w * i / 20, y + (i % 5 ? 4 : 8), { w: 1.2, amp: 0 }); const top = kind === 'carrera' ? 1000 : T.top; for (const c of l) { const h = head(c.id), k = Math.min(1, c.done ? 1 : c.score / top), s = c.id === own ? 1.15 : 0.8, px = x + k * (w - 10); if (h) g.drawImage(h, px - 27 * s, y + 6 - 44 * s, 54 * s, 44 * s); if (c.id === own) { poly(g, [px - 6, y + 25, px + 6, y + 25, px, y + 14], { f: RED, w: 1.4, amp: 0.3 }); } } }
  else if (kind === 'sumo') { const s = w / l.length; l.sort((a, b) => a.slot - b.slot).forEach((c, i) => { const px = x + s * (i + 0.5), h = head(c.id), dead = c.score <= 0; g.globalAlpha = dead ? 0.3 : 1; if (h) g.drawImage(h, px - 26, 4, 52, 42); g.globalAlpha = 1; if (c.id === own) line(g, px - 24, 47, px + 24, 47, { c: RED, w: 3.4 }); for (let k = 0; k < 3; k++) { const a = px - 14 + k * 14; line(g, a, 52, a - 2, 66, { w: 3.6, c: k < c.score ? INK : '#c9cfd8' }); if (k >= c.score) line(g, a - 7, 62, a + 6, 55, { w: 2.4, c: RED }); } }); }
}

// ---- Fondo del menú: una carrera de verdad ----
function newDemo() { const sm = [...SAMPLES].sort(() => Math.random() - 0.5); demo = new CLASSES.carrera({ seed: 1 + Math.random() * 1e6 | 0, list: Array.from({ length: 6 }, (_, i) => ({ id: i, bot: true, rig: rigOf(i % 2 ? inventDoodle(Math.random() * 1e9 | 0) : sm[i].d) })) }); for (let i = 0; i < 80; i++) demo.step(); demo.frozen = false; demo.t = 0; for (let i = 0; i < 100; i++) { demo.step(); } demo.ev.length = 0; scene.bounce.clear(); }

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const real = (now - last) / 1000, dt = Math.min(0.05, Math.max(0, real)); last = now;
  if (cfg.qual === 'auto' && dt > 0 && !document.hidden) { fps += (Math.min(50, real * 1000) - fps) * 0.02; if (fps > 23 && scene.q > 0.7) { scene.q -= 0.15; fps = 16; } else if (fps < 17.2 && scene.q < 1 && Math.random() < 0.002) scene.q += 0.15; } scene.resize(); scene.begin(dt);
  if (mode === 'menu') { scene.menu = true; demoAcc += dt; while (demoAcc > DT) { demoAcc -= DT; demo.step(); for (const e of demo.ev.splice(0)) if (e.k === 'boing') scene.bounce.set(e.i, scene.t); else if (e.k === 'hit') { scene.fx.rays(e.x, e.y); scene.fx.word('¡ZAS!', e.x, e.y - 40, RED, 30); } else if (e.k === 'crack') scene.fx.bits(e.x, e.y, '#fff', 16, 260); else if (e.k === 'tack') { const c = demo.cs.get(e.id); scene.fx.word('¡AY!', c.x, c.y - 44, RED, 28); } } if (demo.over > 1.5) { newDemo(); cut = true; } scene.look(scene.aim(demo, 'carrera', null), dt, cut); cut = false; scene.draw(demo, 'carrera', demoAcc / DT, null, null, false); menuTitle(); return; }
  scene.menu = false; const alpha = ses.host ? ses.pump() : (stepAcc = Math.min(0.25, stepAcc + dt), 0); const ph = mir.phase;
  if (ses.host) mir.left = ses.match.left; const bits = $('#veil').hidden ? input.take() : 0; $('#tImp').classList.toggle('on', !!(bits & 1)); $('#tAct').classList.toggle('on', !!(bits & 2)); let a = alpha; let first = true;
  if (ses.host) { const m = mir.press(bits); if (m) ses.send(m); } else { while (stepAcc >= DT) { stepAcc -= DT; const m = mir.press(first ? bits : input.bits()); first = false; if (m) ses.send(m); mir.step(); } if (first) input.tap |= bits & ~input.bits(); a = stepAcc / DT; }
  if (editor.cur && ph !== 'lobby' && mir.left < 0.35) editor.finish();
  if (dirty && editor.active && (now > sendAt || mir.left < 0.6)) sendDoodle();
  const left = Math.ceil(mir.left);
  if (editor.active) { scene.cam.x = 0; scene.cam.y = 0; scene.cam.z = 1; scene.world(); const W = scene.w, H = scene.h; if (W > 900) { doodad(scene.g, 0, W / 2 - 150, -H / 2 + 80, 0.5); } editor.draw(dt, scene.fx.calm); if (ph !== 'lobby') { if (left !== lastLeft) { $('#edLeft').textContent = Math.max(0, left); $('#edClock').classList.toggle('hot', left <= 5); if (left <= 5 && left > 0 && lastLeft < 90) sfx.play('tick'); } } lastLeft = left; return; }
  if (show) { acc += dt; while (acc > DT) { acc -= DT; show.step(); for (const e of show.ev.splice(0)) if (e.k === 'land') { const c = show.cs.get(e.id); scene.fx.dust(c.x, 0, 4); sfx.play('land', { near: e.f > 0.4 ? 0.9 : 0.3, pitch: 1.25 / Math.sqrt(c.rig.mass), f: e.f }); } } scene.look(scene.aim(show, 'desfile', null, { y: -118 }), dt, cut); cut = false; scene.draw(show, 'desfile', acc / DT, null, id => mir.ps.get(id)?.name); return; }
  const T = mir.trial; if (!T || ph === 'vote' || ph === 'awards') { if (ph === 'vote' || ph === 'awards') { $('#vote .num').dataset.t = left; return; } scene.world(); return; }
  scene.look(scene.aim(T, mir.kind, mir.id), dt, cut); cut = false; scene.draw(T, mir.kind, a, mir.id, id => mir.ps.get(id)?.name, mir.no < 3); if (ph === 'trial' || ph === 'intro') strip(T, mir.kind);
  if (ph === 'intro' && left !== lastLeft && left <= 3 && left > 0) { $('#count').textContent = left; $('#count').className = ''; void $('#count').offsetWidth; $('#count').className = 'go'; sfx.play('tick'); }
  if (ph === 'trial') { const s = T.left?.(), n = s === null || s === undefined || s > 20 || T.over ? '' : String(Math.ceil(s)); if ($('#timer').textContent !== n) { $('#timer').textContent = n; if (n && +n <= 5) sfx.play('tick'); } if (mir.kind === 'cuerda' && !T.over) { const b = T.beat(T.t)[0]; if (b !== T.heard && T.t >= T.beats[b]) { T.heard = b; sfx.play('metro', { f: b % 4 === 0 ? 1 : 0 }); } } }
  lastLeft = left;
}
function menuTitle() { const g = scene.screen(), W = scene.w, H = scene.h, tall = W < H, low = H < 560 && !tall; const w = tall ? W - 56 : low ? Math.min(330, W * 0.42) : Math.min(560, W * 0.46, H * 0.72), x = tall ? 28 : low ? W * 0.05 : Math.max(28, Math.min(92, W * 0.06)), y = tall ? Math.max(34, H * 0.05) : low ? 14 : Math.max(24, H * 0.055); const box = $('.mbox'); scene.leaf(tall ? box.offsetTop - 26 : x + Math.max(w, box.offsetWidth) + (low ? 22 : 44), tall); if (tall) { g.fillStyle = PAPER; g.globalAlpha = 0.75; g.fillRect(0, 0, W, y + w * 0.62); g.globalAlpha = 1; } g.save(); const h = title(g, x, y, w, scene.fx.calm ? 0.6 : scene.t, false); g.restore(); if (!tall) document.documentElement.style.setProperty('--titulo', Math.round(y + h + (low ? 8 : 26)) + 'px'); }

// ---- Enlaces de la interfaz ----
const input = new Input($('#view'), $('#tImp'), $('#tAct'), { live: () => mode === 'game' && mir && ['trial', 'intro'].includes(mir.phase) && $('#veil').hidden, emote: i => !editor.active && $('#veil').hidden && emote(i) });
const click = (s, f) => { $(s).onclick = f; };
click('#bPlay', play); click('#bCreate', create); click('#bBots', () => { sfx.unlock(); sfx.play('ui'); bots(); }); click('#bCode', () => { sfx.unlock(); sfx.play('ui'); $('#codeErr').textContent = ''; dialog('dCode'); $('#code').focus(); }); click('#bHow', () => { sfx.unlock(); sfx.play('ui'); dialog('dHow'); }); click('#bSet', () => { sfx.unlock(); sfx.play('ui'); openSet(); }); click('#bPause', openSet); click('#edSet', openSet); click('#bExit', exit); click('#bLeave', exit); click('#bCancel', () => { busy++; dialog(null); if (mode === 'game') exit(); });
click('#bReady', () => ready(!mir.me?.ok)); click('#bNext', () => ready(true)); click('#bAgain', () => ready(true)); click('#bSave', saveSheet); click('#bBegin', () => { sendDoodle(); ses.match?.begin(); }); click('#bDraw', () => dialog(null)); click('#bSamples', () => { sfx.play('ui'); dialog('dSamples'); editor.fillSamples(cfg.book); });
const copy = async () => { const u = location.origin + location.pathname + location.search + '#' + ses.code; try { await navigator.clipboard.writeText(u); toast('Enlace copiado'); } catch { toast(u, 8); } sfx.play('stamp'); }; click('#bCopy', copy); click('#bCopy2', copy);
document.querySelectorAll('.close').forEach(b => b.addEventListener('click', () => { sfx.play('ui'); dialog(null); })); $('#fCode').onsubmit = e => { e.preventDefault(); join($('#code').value); };
$('#veil').addEventListener('pointerdown', e => { if (e.target === $('#veil') && $('#dWait').hidden) dialog(null); });
addEventListener('keydown', e => { if (e.key !== 'Escape' && !(e.code === 'KeyP' && e.target.tagName !== 'INPUT')) return; if (!$('#veil').hidden) { if ($('#dWait').hidden) dialog(null); } else if (mode === 'game') openSet(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'game' && ses && !ses.online && $('#dSet').hidden) openSet(); }); // a solas, irse de la pestaña es pausar
addEventListener('hashchange', () => invited()); $('#name').addEventListener('keydown', e => { if (e.key === 'Enter') { e.target.blur(); play(); } });
addEventListener('pointerdown', () => sfx.unlock(), { capture: true }); addEventListener('keydown', () => sfx.unlock(), { capture: true });
const apply = () => { sfx.setVolume(cfg.vol); sfx.setMusic(cfg.mus); scene.fx.calm = !cfg.shake; scene.dprMax = cfg.qual === 'baja' ? 1 : cfg.qual === 'alta' ? 2 : 1.75; if (cfg.qual !== 'auto') scene.q = cfg.qual === 'baja' ? 0.8 : 1; };
$('#name').value = cfg.name; $('#name').oninput = e => { cfg.name = e.target.value.trim(); save(); }; for (const k of ['vol', 'mus']) { const i = $('#' + k); i.value = cfg[k]; i.oninput = () => { cfg[k] = +i.value; apply(); save(); }; } $('#shake').checked = cfg.shake; $('#shake').onchange = e => { cfg.shake = e.target.checked; apply(); save(); }; $('#qual').value = ['auto', 'alta', 'baja'].includes(cfg.qual) ? cfg.qual : 'auto'; $('#qual').onchange = e => { cfg.qual = e.target.value; scene.q = 1; apply(); save(); };

function invited() { const c = location.hash.slice(1).toUpperCase(); if (mode !== 'menu' || !validCode(c) || !$('#dWait').hidden && !$('#veil').hidden) return; $('#code').value = c; dialog('dCode'); $('#codeErr').textContent = 'Te han invitado a esta sala.'; }

skin(); apply(); newDemo(); scene.resize();
Promise.race([Promise.all([document.fonts.load('30px "Darumadrop One"', 'GARABATOS'), document.fonts.load('20px "Gochi Hand"', 'garabatos')]), new Promise(r => setTimeout(r, 2500))]).then(() => { howTo(); requestAnimationFrame(frame); invited(); window.garabatos = { get ses() { return ses; }, get mir() { return mir; }, get mode() { return mode; }, editor, scene, input, cfg, get left() { return mir?.left; } }; });
