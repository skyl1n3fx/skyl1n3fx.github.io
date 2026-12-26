// Pega todo: menú, sala, pelea y resultado.
import { FIGHTERS, STAGES, ST, cleanName } from './data.js';
import { Drill } from './drill.js'; import { World, newFighter } from './sim.js'; import { think, newBrain } from './bots.js';
import { localSession, openCode, quickMatch, newCode, validCode } from './net.js';
import { saneState, saneSnap, saneEmote, saneOpts } from './check.js'; import { Guest } from './guest.js'; import { View } from './render.js'; import { portrait, palOf } from './puppet.js';
import { Input, HELP, PADHELP, NAMES } from './input.js'; import { Sound } from './audio.js'; import { SLOT, INK, PAPER, RED, YEL, mk, halftone } from './print.js';

const $ = id => document.getElementById(id), body = document.body, el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt !== undefined) e.textContent = txt; if (cls) e.className = cls; return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const set = { name: '', k: 0, sfx: .8, mus: .5, sac: !calm, ayu: true, nivel: 1, rivales: 4, vidas: 3, entreno: false }; try { const o = JSON.parse(localStorage.getItem('lucha-azotea') || '{}'); for (const k in set) if (typeof o[k] === typeof set[k]) set[k] = o[k]; } catch { /* sin almacenamiento */ }
set.k = FIGHTERS[set.k] ? set.k : 0; const save = () => { try { localStorage.setItem('lucha-azotea', JSON.stringify(set)); } catch { /* sin almacenamiento */ } };

const view = new View($('juego')), snd = new Sound(set), input = new Input($('juego')), rand = a => a[Math.floor(Math.random() * a.length)]; view.shakeOn = set.sac;
let S = null, room = null, guest = null, pid = 0, mySlot = -1, demo = null, held = 0, kind = 'solo', plates = [], busy = false, shownAt = 0, elapsed = 0, helpT = 0, countAt = 0, lastCount = 0, preview = 0, trip = 0, drill = null;
const show = v => { if (body.dataset.v !== v) { body.dataset.v = v; } layout(); };
const layout = () => { const v = body.dataset.v, W = innerWidth, land = innerHeight <= 520 && W >= 560, wide = W > 820 || land; view.pad = (v === 'menu' || v === 'final') && wide ? Math.min(480, W) - 14 : 0; view.padB = v === 'sala' ? (document.querySelector('.tira').offsetHeight || 0) - 26 : v === 'menu' && !wide ? Math.min(innerHeight * .72, $('menu').offsetHeight) : v === 'final' && !wide ? $('final').offsetHeight : 0; const hd = document.querySelector('#sala header'), side = v === 'sala' && W > 640; if (side) view.pad = Math.min(W * .42, hd.offsetWidth + 10); view.padT = v === 'sala' && !side ? hd.offsetHeight + 24 : v === 'sala' ? 10 : 0; view.padR = 0; if (v === 'pelea') { view.padB = 56; if (room?.ph === 'cuenta') view.padT = Math.min(170, innerHeight * .24); if (drill) view.padT = $('leccion').offsetHeight * (land ? .8 : .6); } if (v === 'pelea' && input.isTouch) { view.padB = W < 560 ? 250 : 74; if (land) view.padR = 110; } if (land && view.pad && !side) view.pad = Math.min(400, W * .6) - 14; };
addEventListener('resize', () => { layout(); title(); });

// Título impreso: tinta amarilla que se funde en roja con trama, y negro corrido
function title() {
  const c = $('titulo'), w = c.clientWidth || 400, d = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d'); g.font = '100px Holtwood'; const m = t => { const q = g.measureText(t); return [q.width, q.actualBoundingBoxAscent]; };
  const [w1, a1] = m('LUCHA'), [w2, a2] = m('AZOTEA'), f1 = (w - 12) / w1 * 100, h1 = a1 * f1 / 100, fd = 30, f2 = (w - 12) / w2 * 100, h2 = a2 * f2 / 100, H = h1 + h2 + 58; c.width = w * d; c.height = H * d; c.style.height = H + 'px'; g.scale(d, d);
  const word = (t, f, y, h) => { const L = mk(w * d, H * d), q = L.getContext('2d'); q.scale(d, d); q.font = `${f}px Holtwood`; q.fillStyle = RED; q.fillText(t, 2, y); q.globalCompositeOperation = 'source-atop'; halftone(q, 0, y - h - 4, w, h + 8, 7.4, YEL, (x, Y) => Math.max(0, 1.12 - (Y - y + h) / h * 1.35)); g.font = `${f}px Holtwood`; g.fillStyle = INK; g.fillText(t, 8, y + 6); g.lineJoin = 'round'; g.strokeStyle = PAPER; g.lineWidth = 3; g.strokeText(t, 2, y); g.drawImage(L, 0, 0, w, H); };
  word('LUCHA', f1, h1 + 2, h1); g.font = `${fd}px Holtwood`; g.fillStyle = INK; g.textAlign = 'center'; const yd = h1 + 37; g.fillText('DE', w / 2, yd); g.textAlign = 'left'; g.fillRect(0, yd - 13, w / 2 - 44, 4); g.fillRect(0, yd - 7, w / 2 - 44, 2); g.fillRect(w / 2 + 44, yd - 13, w / 2 - 44, 4); g.fillRect(w / 2 + 44, yd - 7, w / 2 - 44, 2); word('AZOTEA', f2, h1 + 48 + h2, h2);
}

// Elencos: el del menú y el de la sala comparten todo
const rosters = [];
function roster(root, cb) {
  const bs = FIGHTERS.map((f, k) => { const b = el('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', f.name); b.style.setProperty('--c', ['#e29a0c', '#17807a', '#d8341f', '#1c4c80'][k]); const c = el('canvas'); portrait(c, k, 0, 130); b.append(c); b.onclick = () => cb(k); b.onmouseenter = () => snd.ui(); root.append(b); return b; });
  root.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const k = (set.k + d + 4) % 4; cb(k); bs[k].focus(); } }); rosters.push(bs);
}
function pick(k) {
  set.k = k; save(); snd.ui(1); if (S && room?.ph === 'elige') S.send({ t: 'pick', k }); paintPick();
}
function paintPick() {
  const f = FIGHTERS[set.k]; for (const bs of rosters) bs.forEach((b, i) => { b.setAttribute('aria-checked', i === set.k); b.tabIndex = i === set.k ? 0 : -1; });
  $('m-quien').replaceChildren(el('b', f.name + '. '), f.kind + '. ' + f.sp + '.'); $('s-nombre').textContent = f.name; $('s-bio').textContent = f.bio; $('s-esp').replaceChildren(el('b', f.sp + ': '), f.spDesc);
  $('s-stats').replaceChildren(...['Fuerza', 'Velocidad', 'Aguante'].flatMap((n, i) => { const d = el('dd'); d.style.setProperty('--v', f.stats[i]); d.setAttribute('aria-label', f.stats[i] + ' de 5'); return [el('dt', n), d]; }));
}

let noteT = 0; const note = (t, ms = 3600) => { const n = $('nota'); n.textContent = t; n.classList.add('ver'); clearTimeout(noteT); noteT = setTimeout(() => n.classList.remove('ver'), ms); };
function shout(t, small) { const s = el('span', t); if (small) s.append(el('small', small)); $('grito').replaceChildren(s); }

// ---------- Entrar y salir ----------
const me = () => ({ name: cleanName(set.name || rand(['Enmascarado', 'Retador', 'Relevo', 'Novato']) + ' ' + (10 + Math.floor(Math.random() * 90))), k: set.k });
async function go(how, code, opts) {
  if (busy) return; const mine = ++trip; snd.start(); snd.ui(1); busy = true; body.classList.add('ocupado'); const say = t => $('aviso').textContent = t; let s = null, why = ''; leave(true);
  try {
    if (how === 'solo') s = localSession(me(), { opts: { ...saneOpts({ skill: set.nivel, fill: set.rivales, lives: set.vidas }) } }); else if (how === 'entreno') s = localSession(me(), { Kind: Drill }); else if (how === 'ya') { say('Buscando pelea…'); s = await quickMatch(me()); } else { say(how === 'crear' ? 'Armando la sala…' : 'Entrando a la sala ' + code + '…'); s = await openCode(code, me(), opts); }
  } catch (e) { why = e.message; if (mine === trip && how === 'codigo' && why === 'llena') { busy = false; body.classList.remove('ocupado'); if (!demo) startDemo(); show('menu'); say('Esa sala ya tiene seis personas.'); return; } s = localSession(me()); how = 'solo'; }
  busy = false; body.classList.remove('ocupado'); say(''); if (mine !== trip) return s.close(); // cambió de idea mientras se conectaba
  kind = how; attach(s); if (how === 'codigo' && s.host && !opts) note('No había nadie en ' + code + ': la sala queda abierta a tu nombre.', 6000); if (why) note('No hubo conexión con otras personas. Te toca contra los bots.', 6000);
  const hash = s.code ? '#' + s.code : ' '; try { history.replaceState(null, '', s.code ? hash : location.pathname + location.search); } catch { /* nada */ }
}
function attach(s) {
  S = s; demo = null; room = null; drill = null; delete body.dataset.fin; $('leccion').hidden = true; mira([]); pid = s.id || 0; mySlot = -1; guest = s.host ? null : new Guest(m => s.send(m)); view.reset(); shownAt = 0;
  s.onmsg = msg; s.onstep = ev => { for (const e of ev) fire(e); };
  s.onclose = () => { const c = s.code, k = kind, o = saneOpts(room?.opts), n = trip; S = null; guest = null; note('Se fue quien llevaba la sala. Rearmando la función…', 5000); setTimeout(() => { if (!S && !busy && n === trip) go(c ? 'codigo' : k === 'solo' ? 'solo' : 'ya', c, o); }, 200 + Math.random() * 900); };
  s.start();
}
function leave(quiet) { if (S) { S.close(); S = null; } room = null; guest = null; drill = null; mira([]); if ($('pausa').open) $('pausa').close(); if (!quiet) { trip++; try { history.replaceState(null, '', location.pathname + location.search); } catch { /* nada */ } snd.ui(1); startDemo(); show('menu'); } }

// ---------- Mensajes de la sala ----------
function msg(m) {
  if (m.t === 'drill') return lesson(m); if (m.t === 'kick') { leave(); $('aviso').textContent = 'Saliste de la sala por no moverte un buen rato.'; return; }
  if (m.t === 'afk') { if (S.online) { note('¿Sigues ahí? Muévete o un bot peleará por ti.', 14000); snd.bell(1); } return; }
  if (m.t === 'hi') pid = m.id; else if (m.t === 'w') { if (guest && saneSnap(m)) guest.snap(m, pid); } else if (m.t === 'emo') { if (saneEmote(m)) view.emote(m.slot, m.i); } else if (m.t === 'st' && (m = saneState(m))) state(m);
}
function state(m) {
  const old = room; room = m; const h = m.hum.find(h => h.id === pid), slot = h ? h.slot : -1, fresh = !old || old.ph !== m.ph, was = old?.hum.find(h => h.id === pid)?.away; m.at = performance.now(); if (h?.away) note('Un bot pelea por ti. Toca cualquier control para volver.', 1e7); else if (was) note('De vuelta al ring.', 1800); mySlot = m.ph === 'elige' ? m.hum.indexOf(h) : slot;
  if (m.ph === 'elige') { if (fresh) { view.reset(); helpT = 0; snd.fight = false; if (h && h.k !== set.k) S.send({ t: 'pick', k: set.k }); } if (!S.online && S.host && h) { set.nivel = m.opts.skill; set.rivales = m.opts.fill; set.vidas = m.opts.lives; save(); } show('sala'); paintRoom(m, h); lineup(m, fresh); return; }
  const newFight = !old || old.ph === 'elige' || (m.ph === 'cuenta' && old.ph !== 'cuenta');
  if (newFight) { view.setup(m.stage, m.slots, slot); view.reset(); guest?.reset(m.stage, m.slots, slot); shownAt = 0; if (!helpT) helpT = 16; } else { view.setup(m.stage, m.slots, slot); guest?.roster(m.slots, slot); }
  hud(m); snd.fight = true;
  if (m.ph === 'cuenta') { show('pelea'); if (fresh) { countAt = m.at + m.left * 1000; lastCount = 0; shout('¡A la azotea!', STAGES[m.stage].name); } }
  else if (m.ph === 'pelea') { show('pelea'); if (old?.ph === 'cuenta') { shout('¡Lucharán!'); snd.bell(2); snd.cheer(1.3); } else if (newFight && kind !== 'entreno') note(slot >= 0 ? 'Entras a media pelea. ¡Al ring!' : 'La pelea ya va en curso. Entras en la siguiente.'); }
  else if (m.ph === 'final' && !fresh) again(m); else if (m.ph === 'final') { shout('¡Fuera todos!'); snd.bell(3); snd.cheer(1.6); shownAt = performance.now() + 1300; result(m); }
}
function lineup(m, fresh) {
  const v = m.hum.find(h => h.id === pid)?.vote ?? -1, n = m.hum.length; if (fresh || v >= 0) preview = v >= 0 ? v : m.stage; const pals = m.hum.map((h, i) => m.hum.slice(0, i).filter(o => o.k === h.k).length);
  view.setup(preview, m.hum.map((h, i) => ({ name: h.name, k: h.k, pal: pals[i], pid: h.id })), m.hum.findIndex(h => h.id === pid)); const c = preview === 2 ? 380 : 0;
  view.line = m.hum.map((h, i) => { const f = newFighter(i, h.k, c + (i - (n - 1) / 2) * (preview === 2 ? 74 : 124), 0, 1); f.gr = 1; f.fc = f.x > c ? -1 : 1; return f; }); view.moods = m.hum.map(h => h.ready ? 'flex' : 'hips');
}
function paintRoom(m, h) {
  $('s-titulo').textContent = S.code ? 'Sala privada' : S.online ? 'La siguiente función' : 'Tu función'; $('s-enlace').hidden = !S.code; $('s-cod').textContent = S.code || ''; const host = m.host === pid;
  $('s-azotea').replaceChildren($('s-azotea').firstElementChild, ...[{ name: 'La que sea', note: '' }, ...STAGES].map((s, i) => { const b = el('button', s.name), n = m.hum.filter(o => o.vote === i - 1).length; b.type = 'button'; b.setAttribute('aria-pressed', (h?.vote ?? -1) === i - 1); if (n && m.hum.length > 1 && i) b.append(el('b', n + (n === 1 ? ' voto' : ' votos'))); b.onclick = () => { snd.ui(1); S.send({ t: 'vote', s: i - 1 }); }; return b; }));
  const R = $('s-reglas'); R.hidden = S.online && !S.code; R.disabled = !host; R.firstElementChild.textContent = host ? 'Reglas de la casa' : 'Reglas (las pone quien abrió la sala)';
  R.replaceChildren(R.firstElementChild, ...[['Luchadores', 'fill', 2, 6, v => v], ['Vidas', 'lives', 1, 5, v => v], ['Bots', 'skill', 0, 3, v => LEVEL[v]]].map(([t, key, lo, hi, f]) => { const d = el('div', undefined, 'opc'), r = el('span'), v = m.opts[key], mk2 = (s, n, a) => { const b = el('button', s); b.type = 'button'; b.setAttribute('aria-label', a + ' ' + t.toLowerCase()); b.onclick = () => { snd.ui(1); S.send({ t: 'opt', [key]: Math.max(lo, Math.min(hi, v + n)) }); }; return b; }; r.append(mk2('−', -1, 'Menos'), el('output', String(f(v))), mk2('+', 1, 'Más')); d.append(el('span', t), r); return d; }));
  const b = $('b-listo'); b.textContent = h?.ready ? 'Esperando' : '¡Listo!'; b.classList.toggle('ya', !!h?.ready); const miss = m.hum.filter(o => !o.ready && !o.away).map(o => o.id === pid ? 'tú' : o.name); $('s-espera').textContent = m.hum.length === 1 ? (S.online ? 'Los lugares libres los llenan bots.' : 'Contra ' + (m.opts.fill - 1) + (m.opts.fill > 2 ? ' bots.' : ' bot.')) : miss.length ? 'Falta: ' + miss.join(', ') : 'Todos listos'; layout();
}

// ---------- Marcador ----------
function hud(m) {
  $('placas').dataset.n = m.slots.length; $('placas').replaceChildren(...(plates = m.slots.map((s, i) => { const d = el('div', undefined, 'placa' + (i === mySlot ? ' yo2' : '')); d.style.setProperty('--c', SLOT[i]); const c = el('canvas'); portrait(c, s.k, s.pal, 74); const p = el('span', '0%', 'p'), v = el('span', undefined, 'v'); d.append(c, el('span', i === mySlot ? 'Tú' : s.name, 'n'), p, v); let e = null; if (i === mySlot) { d.title = 'Hacer una burla'; d.onclick = () => S?.send({ t: 'emo', i: Math.floor(Math.random() * 4) }); e = el('i'); const w = el('span', undefined, 'e'); w.append(e); d.append(w); } Object.assign(d, { P: p, V: v, E: e, pct: -1, lv: -1, cd: -1 }); return d; })));
  help();
}
function help() { $('ayuda').replaceChildren(...(input.isPad ? PADHELP : HELP.slice(0, 7)).map(([n, k]) => { const s = el('span'); s.append(el('b', k.join(' / ')), ' ' + n.toLowerCase()); return s; })); }
function hudTick(st, left) {
  for (let i = 0; i < plates.length; i++) { const d = plates[i], f = st.f[i]; if (!f) continue; const p = Math.round(f.pct); if (p !== d.pct) { d.P.textContent = p + '%'; const t = Math.min(1, p / 150); d.P.style.color = `rgb(${242 + t * 13}, ${227 - t * 105}, ${194 - t * 140})`; if (p > d.pct && d.pct >= 0) { d.P.classList.remove('pum'); void d.P.offsetWidth; d.P.classList.add('pum'); } d.pct = p; }
    if (f.lives !== d.lv) { d.lv = f.lives; d.V.replaceChildren(...Array.from({ length: Math.max(0, f.lives) }, () => el('i'))); d.classList.toggle('fuera', f.st === ST.DEAD); } if (d.E) { const c = Math.round((1 - f.cd / FIGHTERS[f.k].cd) * 40) / 40; if (c !== d.cd) { d.cd = c; d.E.style.transform = `scaleX(${c})`; d.E.style.background = c >= 1 ? YEL : PAPER; } } }
  const s = Math.max(0, Math.ceil(left)), t = room.ph === 'pelea' && !drill ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : ''; if ($('reloj').textContent !== t) { $('reloj').textContent = t; $('reloj').classList.toggle('poco', s <= 15 && !!t); }
}
const WIN = ['ヽ(•̀ω•́ )ゝ', 'ᕦ(ò_óˇ)ᕤ', '(ง •̀_•́)ง', '٩(◕‿◕)۶'], LOSE = ['(╥﹏╥)', '(ಥ﹏ಥ)', '(×_×)', '┐(´д`)┌'];
function again(m) { const h = m.hum.find(h => h.id === pid), miss = m.hum.filter(o => !o.ready && !o.away && o.id !== pid); $('b-otra').textContent = h?.ready ? 'Esperando' : '¡Revancha!'; $('b-otra').classList.toggle('ya', !!h?.ready); $('b-otra').hidden = !h; $('r-falta').textContent = h?.ready && miss.length ? 'Falta: ' + miss.map(o => o.name).join(', ') : ''; }
const LEVEL = ['Tranquilos', 'Bravos', 'Rudos', 'Leyendas'];
function result(m) {
  again(m); { const at = m.rank.findIndex(r => r.pid === pid), k = m.opts.skill, to = S.online || at < 0 ? -1 : at === 0 && k < 3 ? k + 1 : at === m.rank.length - 1 && k > 0 ? k - 1 : -1, b = $('b-nivel'); b.hidden = to < 0; if (to >= 0) { b.textContent = to > k ? 'Muy fácil: que vengan los ' + LEVEL[to].toLowerCase() : 'Otra, pero con bots ' + LEVEL[to].toLowerCase(); b.onclick = () => { set.nivel = to; save(); S.send({ t: 'opt', skill: to }); S.send({ t: 'ready', v: true }); }; } }
  const w = m.rank?.[0], mine = w && w.pid === pid, i = m.rank.findIndex(r => r.pid === pid); $('r-quien').textContent = mine ? '¡Ganaste!' : '¡Gana ' + w.name + '!'; $('r-kao').textContent = rand(mine ? WIN : LOSE);
  $('r-frase').textContent = mine ? rand(['La azotea es tuya hasta la próxima función.', 'El barrio entero corea tu nombre.', 'Ni el gato del vecino te aguantó.']) : i < 0 ? 'En la siguiente te toca a ti.' : i === 1 ? rand(['Por poquito. La revancha está a un paso.', 'Segundo lugar, primero en los aplausos.']) : rand(['Las caídas también se aplauden.', 'El suelo estaba más cerca de lo que parecía.', 'Sacúdete el polvo y otra vez.']);
  $('r-tabla').replaceChildren(...m.rank.map(r => { const tr = el('tr'), a = el('td'), c = el('i'); c.style.setProperty('--c', SLOT[r.i]); a.append(c, r.pid === pid ? r.name + ' (tú)' : r.name); tr.append(a, el('td', String(r.kos)), el('td', String(r.falls)), el('td', r.dealt + '%')); if (r.pid === pid) tr.className = 'mio'; return tr; }));
}
const fire = e => { if (!room || room.ph === 'elige') return; view.event(e); snd.event(e, mySlot); if (set.sac) { const [t, id, , , a] = e; if (t === 'hit' && id === mySlot) input.rumble(90 + a * .1, Math.min(1, a / 1300)); else if (t === 'remate' && (id === mySlot || a === mySlot)) input.rumble(340, 1); else if (t === 'land' && id === mySlot && a > 700) input.rumble(50, .25); } };

// ---------- Entrenamiento ----------
const device = () => input.isPad ? 'mando' : input.isTouch ? 'tactil' : 'teclas';
const HOW = { corre: ['mov'], salta: ['J', '… en el aire, otra vez', 'J'], golpe: ['H', 'tres veces, de cerca'], direccion: ['dir', 'y al mismo tiempo', 'H'], agarre: ['G', 'de cerca, y otra vez para lanzarlo:', 'G'], esquive: ['E', 'cuando salte hacia ti'], especial: ['S', 'cada luchador tiene el suyo'], vuelve: ['mov', 'hacia el edificio y', 'J', 'J'], remate: ['H', 'mantén, deja que tiemble y suelta'] };
function mira(keys) { for (const b of document.querySelectorAll('#tactil [data-b]')) b.classList.toggle('mira', keys.includes(b.dataset.b)); document.querySelector('.palanca').classList.toggle('mira', keys.includes('mov') || keys.includes('dir')); }
function lesson(m) {
  const up = drill && drill.i === m.i && m.n > drill.n, neu = !drill || drill.i !== m.i; drill = m; const N = NAMES[device()], how = HOW[m.key] || []; $('leccion').hidden = !!m.end;
  if (m.end) { set.entreno = true; save(); mira([]); setTimeout(() => { if (drill !== m) return; body.dataset.fin = 'entreno'; $('r-quien').textContent = '¡Listo para el ring!'; $('r-kao').textContent = rand(WIN); $('r-frase').textContent = 'Ya sabes todo lo que hace falta. Lo demás se aprende a golpes.'; $('b-otra').textContent = 'Jugar ahora'; $('b-otra').hidden = false; $('b-otra').classList.remove('ya'); $('b-nivel').hidden = false; $('b-nivel').textContent = 'Primero contra bots'; $('b-nivel').onclick = () => { set.nivel = 0; save(); go('solo'); }; show('final'); }, 500); return; }
  $('l-num').replaceChildren(...Array.from({ length: m.of }, (_, i) => el('i', undefined, i < m.i ? 'si' : i === m.i ? 'va' : ''))); $('l-titulo').textContent = m.title; const ok = m.n >= m.goal;
  $('l-como').replaceChildren(...(ok ? [el('strong', rand(['¡Eso!', '¡Así se hace!', '¡Olé!', '¡Bien ahí!']))] : how.flatMap(k => N[k] ? N[k].map(x => el('b', x)) : [el('span', k)])), ...(m.goal > 1 && !ok ? [el('em', m.n + ' de ' + m.goal)] : [])); $('leccion').classList.toggle('bien', ok); mira(ok ? [] : how); if (up) snd.lesson(ok); if (neu) layout();
}
input.onpad = () => { if (drill && !drill.end) lesson(drill); help(); };

// ---------- Fondo del menú: bots peleando de verdad ----------
function startDemo() { const st = Math.floor(Math.random() * 3), K = [0, 1, 2, 3], w = new World({ stage: st, fighters: K, seed: Math.random() * 4e9, lives: 9 }); demo = { w, b: K.map(() => newBrain(.75)), acc: 0, t: 0 }; view.setup(st, K.map(k => ({ name: '', k, pal: 0 })), -1); view.reset(); view.cam.z = 1; for (let i = 0; i < 150; i++) demoStep(true); }
function demoStep(mute) { const { w, b } = demo; w.step(w.f.map((f, i) => think(w, f, b[i]))); if (!mute) for (const e of w.events) view.event(e); w.events = []; }

// ---------- Cuadro a cuadro ----------
const still = { tick: 0, f: [], items: [], shots: [], tanks: [22, 22] }; let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const raw = now - last; last = now; const dt = Math.min(.1, Math.max(0, raw / 1000)); elapsed += dt; view.adapt(raw); input.poll(); const v = body.dataset.v, playingNow = v === 'pelea' && !$('pausa').open; input.on = playingNow; snd.quiet = v === 'menu'; snd.tick(dt);
  if (demo && !S) { demo.acc = Math.min(demo.acc + dt, .1); demo.t += dt; while (demo.acc >= 1 / 60) { demo.acc -= 1 / 60; demoStep(); } view.draw(lerped(demo.w, demo.acc * 60), dt, { names: false }); if (demo.t > 70 || demo.w.alive().length < 2) startDemo(); return; }
  if (!S || !room) { if (view.sc) view.draw({ ...still, f: view.line || [] }, dt, { names: false }); return; }
  let st = null, left = 0;
  if (S.host) { held |= input.read(); S.input(held); const n = S.match.n; S.pump(); if (S.match.n !== n) held = 0; if (S.match.world && room.ph !== 'elige') st = lerped(S.match.world, S.frac); left = S.match.left; }
  else if (guest) { guest.update(dt, () => input.read(), room.ph === 'pelea'); if (room.ph !== 'elige') { st = guest.state(); for (const e of guest.events()) fire(e); } left = guest.left; }
  if (room.ph === 'elige') { const t = room.left < 0 ? -1 : Math.max(0, room.left - (now - room.at) / 1000); $('s-sub').textContent = t >= 0 ? 'Empieza en ' + Math.ceil(t) + ' s' : S.code ? 'Comparte el código y empiecen cuando quieran' : 'Escoge luchador, azotea y reglas'; view.draw({ ...still, tick: elapsed * 60, f: view.line }, dt, { moods: view.moods, close: true }); return; }
  if (room.ph === 'cuenta') { const c = Math.ceil((countAt - now) / 1000); if (c !== lastCount && c > 0 && c < 4 && countAt - now < 2400) { lastCount = c; shout(String(c)); snd.bell(1); } }
  if (!st || !st.f.length) { view.draw({ ...still, f: [] }, dt); return; }
  let focus = null, moods = null; if (room.ph === 'cuenta' && countAt - now > 1500 && st.f.length > 2) focus = st.f[mySlot]; // primero, quién eres tú
  if (drill?.end && v === 'final') { focus = st.f[0]; moods = { 0: 'win' }; }
  if (!drill && room.ph === 'final' && now > shownAt && shownAt) { if (v !== 'final') { show('final'); $('nota').classList.remove('ver'); } const w = room.rank[0], f = st.f[w.i]; moods = {}; if (f && f.gr && f.st === ST.FREE) moods[w.i] = 'win'; room.rank.slice(1).forEach(r => { if (st.f[r.i]?.gr && st.f[r.i].st === ST.FREE) moods[r.i] = 'sad'; }); if (f && f.st !== ST.DEAD) focus = f; $('r-sig').textContent = 'Siguiente función en ' + Math.max(0, Math.ceil(room.left - (now - room.at) / 1000)) + ' s'; }
  if (helpT > 0 && room.ph === 'pelea') helpT -= dt; $('ayuda').classList.toggle('no', !(set.ayu && helpT > 0) || !!drill); hudTick(st, left); view.draw(st, dt, { focus, moods, names: v === 'pelea' });
}
const lerped = (w, a) => ({ tick: w.tick - 1 + a, f: w.f.map(f => ({ ...f, x: f.px + (f.x - f.px) * a, y: f.py + (f.y - f.py) * a })), items: w.items, shots: w.shots, tanks: w.tanks });

// ---------- Conexiones de la interfaz ----------
$('b-ya').onclick = () => go('ya'); $('b-crear').onclick = () => go('crear', newCode()); $('b-solo').onclick = () => go('solo'); $('b-entreno').onclick = () => go('entreno'); $('b-saltar').onclick = () => S?.send({ t: 'skip' });
$('b-codigo').onclick = () => { snd.start(); snd.ui(1); const f = $('f-codigo'); f.hidden = !f.hidden; layout(); if (!f.hidden) $('codigo').focus(); };
$('f-codigo').onsubmit = e => { e.preventDefault(); const c = $('codigo').value.trim().toUpperCase(); if (!validCode(c)) { $('aviso').textContent = 'El código son 5 letras o números, sin I, O, 0 ni 1.'; return; } go('codigo', c); };
$('nombre').value = set.name; $('nombre').oninput = e => { set.name = e.target.value.trim() ? cleanName(e.target.value) : ''; save(); };
roster($('m-elenco'), pick); roster($('s-elenco'), pick);
$('b-listo').onclick = $('b-otra').onclick = () => { if (drill?.end) return go('ya'); snd.ui(1); const h = room?.hum.find(h => h.id === pid); S?.send({ t: 'ready', v: !h?.ready }); };
$('b-copiar').onclick = async () => { const u = location.origin + location.pathname + '#' + S.code; try { await navigator.clipboard.writeText(u); note('Enlace copiado. Mándalo a tu gente.'); } catch { prompt('Copia este enlace:', u); } };
for (const b of ['b-salir1', 'b-salir2', 'b-salir3']) $(b).onclick = () => leave();
const D = $('pausa'), pause = () => { if (D.open) return D.close(); snd.start(); const solo = S && !S.online; if (S) S.paused = solo; $('p-nota').textContent = S && S.online ? 'La pelea sigue: hay otras personas en la sala.' : ''; $('b-salir3').hidden = !S; $('b-seguir').textContent = S ? 'Seguir' : 'Cerrar'; D.showModal(); };
input.pause = () => { if (!D.open) pause(); }; D.addEventListener('close', () => { if (S) S.paused = false; }); $('b-pausa').onclick = $('b-ajustes').onclick = pause; $('b-seguir').onclick = () => D.close();
$('p-teclas').append(...HELP.flatMap(([n, k, d]) => { const t = el('dt'); k.forEach(x => t.append(el('b', x))); const e = el('dd'); e.append(el('strong', n), ': ' + d); return [t, e]; }));
$('a-sfx').value = set.sfx; $('a-mus').value = set.mus; $('a-sac').checked = set.sac; $('a-ayu').checked = set.ayu; $('a-sfx').oninput = e => { set.sfx = +e.target.value; snd.vol(); snd.ui(1); save(); }; $('a-mus').oninput = e => { set.mus = +e.target.value; snd.vol(); save(); }; $('a-sac').onchange = e => { view.shakeOn = set.sac = e.target.checked; save(); }; $('a-ayu').onchange = e => { set.ayu = e.target.checked; helpT = 16; save(); };
input.emote = i => S?.send({ t: 'emo', i }); input.mount($('tactil')); const touchy = () => { input.isTouch = true; body.classList.add('tactil'); layout(); }; if (input.isTouch) body.classList.add('tactil'); else addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !input.isTouch) touchy(); }, { capture: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && S?.host) { held = 0; S.input(0); } }); // con la pestaña oculta nadie sigue corriendo solo
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => snd.start(), { capture: true });
addEventListener('hashchange', invite); function invite() { const c = location.hash.slice(1).toUpperCase(); if (!S && validCode(c)) { $('f-codigo').hidden = false; $('codigo').value = c; $('aviso').textContent = 'Te esperan en la sala ' + c + '. Pon tu nombre y entra.'; } }
if (location.hostname === 'localhost') window.__lucha = { get S() { return S; }, get room() { return room; }, get guest() { return guest; }, view, input, snd };

Promise.all([document.fonts.load('40px Holtwood'), document.fonts.load('900 20px Sofia'), document.fonts.load('20px Sofia9')]).catch(() => {}).then(() => { title(); paintPick(); invite(); startDemo(); show('menu'); body.classList.add('lista'); requestAnimationFrame(frame); });
