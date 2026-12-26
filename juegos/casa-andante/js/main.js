// Une todo: menú, sala, viaje, votación y final.
import { STATIONS, ST, LADDERS, PILE, REGIONS, UPS, LEVELS, SKINS, FY, CANNON, NET, SHIELD, clamp, cleanName } from './data.js';
import { newCrew, stepCrew, stun, contextOf } from './crew.js'; import { localSession, createRoom, joinCode, quickMatch, rejoin, newCode, validCode } from './net.js';
import { Mirror, hostView } from './mirror.js'; import { Stage } from './render.js'; import { Input, HELP } from './input.js'; import { Sound } from './audio.js'; import { Hud, title, $, el } from './hud.js';

const body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, CASA = 'casa-andante';
const set = { name: '', c: Math.floor(Math.random() * 6), sfx: .8, mus: .5, sac: !calm, guia: true, lvl: 0, vio: 0, mejor: 0, gana: 0 }; try { const o = JSON.parse(localStorage.getItem(CASA) || '{}'); for (const k in set) if (typeof o[k] === typeof set[k]) set[k] = o[k]; } catch { /* sin almacenamiento */ }
if (!SKINS[set.c]) set.c = 0; if (!LEVELS[set.lvl]) set.lvl = 0; const save = () => { try { localStorage.setItem(CASA, JSON.stringify(set)); } catch { /* sin almacenamiento */ } };
const rand = a => a[Math.floor(Math.random() * a.length)], who = () => ({ name: cleanName(set.name || 'Polizón ' + (10 + Math.floor(Math.random() * 90))), c: set.c });
await Promise.all([document.fonts.load('700 40px Gotisch'), document.fonts.load('700 20px Grenze'), document.fonts.load('500 20px Grenze')]).catch(() => {});

const stage = new Stage($('juego')), snd = new Sound(set), input = new Input($('juego')), hud = new Hud(stage, s => call(s)); stage.shakeOn = set.sac; stage.onstep = v => { if (body.dataset.v !== 'menu') snd.foot(v); };
let S = null, mir = null, st = null, pid = 0, slot = -1, me = null, pend = 0, sendAt = 0, demo = null, busy = false, trip = 0, kind = 'solo', fixT = 0, coach = 0, coachT = 0, lastView = null, tapT = 0, goal = null, held = 0;
const show = v => { body.dataset.v = v; stage.pad = v === 'menu' && innerWidth > 760 ? 430 : v === 'final' && innerWidth > 760 ? 480 : v === 'sala' && innerWidth > 760 ? 200 : 0; };
let noteT = 0; const note = (t, ms = 3800) => { const n = $('nota'); n.textContent = t; n.classList.add('ver'); clearTimeout(noteT); noteT = setTimeout(() => n.classList.remove('ver'), ms); };
const curtain = f => { const t = $('telon'); t.classList.add('cerrado'); setTimeout(() => { try { f(); } finally { requestAnimationFrame(() => requestAnimationFrame(() => t.classList.remove('cerrado'))); } }, calm ? 30 : 640); };

// ---------- Entrar y salir ----------
async function go(how, code, heir, old) {
  if (busy) return; const mine = ++trip; snd.start(); snd.ui(1); busy = true; body.classList.add('ocupado'); const say = t => { $('aviso').textContent = t; }; let s = null, why = '';
  try {
    if (how === 'solo') s = localSession(who(), { level: set.lvl }); else if (how === 'ya') { say('Buscando una casa en camino…'); s = await quickMatch(who(), set.lvl); } else if (how === 'crear') { say('Armando la sala…'); s = await createRoom(code, who(), set.lvl); } else if (how === 'codigo') { say('Tocando la puerta de ' + code + '…'); s = await joinCode(code, who()); } else if (how === 'relevo') s = await rejoin(old, who(), heir);
  } catch (e) {
    why = e.message; if (mine === trip && how === 'codigo') { busy = false; body.classList.remove('ocupado'); return say(why === 'llena' ? 'Esa casa ya lleva cuatro tripulantes.' : why === 'nadie' ? 'No hay nadie en la sala ' + code + '. Revisa el código.' : 'No pudimos llegar a ' + code + '. Puede ser la conexión.'); }
    s = localSession(who(), { level: heir?.level ?? set.lvl, ...(heir?.seed ? { seed: heir.seed } : {}) }); 
  }
  if (mine !== trip) return s.close(); busy = false; body.classList.remove('ocupado'); say(''); if (how !== 'relevo') kind = how;
  const enter = () => { if (mine !== trip) return s.close(); attach(s); if (why) note('No hubo conexión con otras personas. Los bots se suben contigo.', 6000); else if (how === 'relevo') note(s.host ? 'Ahora la casa la llevas tú. El viaje sigue.' : 'De vuelta a bordo.', 4500); };
  if (how === 'relevo') enter(); else curtain(enter); try { history.replaceState(null, '', s.code ? '#' + s.code : location.pathname + location.search); } catch { /* nada */ }
}
function attach(s) {
  if (demo) { demo.close(); demo = null; } S = s; st = null; mir = s.host ? null : new Mirror(); me = null; slot = -1; pend = 0; lastView = null;
  s.onmsg = msg; s.onclose = () => { const h = mir?.heir, old = { room: s.room, code: s.code }; S = null; note('Se cortó con quien llevaba la casa. Rearmando el viaje…', 6000); const n = trip; setTimeout(() => { if (n === trip) go('relevo', old.code, h, old); }, 150 + Math.random() * 900); }; s.start();
}
function leave() { trip++; busy = false; body.classList.remove('ocupado'); const f = () => { S?.close(); S = null; mir = null; st = null; me = null; hud.guia(''); for (const i of ['sala', 'voto', 'final']) $(i).hidden = true; startDemo(); show('menu'); try { history.replaceState(null, '', location.pathname + location.search); } catch { /* nada */ } }; if ($('pausa').open) $('pausa').close(); snd.ui(1); curtain(f); }
function startDemo() { demo?.close(); demo = localSession(null, { level: 0 }); demo.ev = []; demo.onmsg = m => { if (m.t === 'w') demo.ev.push(...m.ev); }; demo.start(); const m = demo.match; m.w.house.x = 900; for (const f of m.w.road) if (f.x < 1100) f.done = 1; for (let i = 0; i < 60 * 9; i++) m.tick(1 / 60); demo.ev.length = 0; }

// ---------- Mensajes ----------
function msg(m) {
  const now = performance.now() / 1000;
  if (m.t === 'hi') { pid = m.id; state(m); } else if (m.t === 'st') state(m); else if (m.t === 'w') { if (mir) mir.snap(m, now); else for (const e of m.ev) fire(e); }
  else if (m.t === 'fix' && me && me.st < 0) { Object.assign(me, { x: m.x, y: m.y, fl: m.fl, lad: -1, vx: 0, vy: 0, gr: m.y >= FY[m.fl] - 1 }); }
}
function state(m) {
  const old = st; st = m; mir?.state(m); slot = m.crew.findIndex(c => c.id === pid); if (slot < 0) return; const fresh = !old || old.ph !== m.ph || old.no !== m.no;
  if (!me || me.slot !== slot) { me = newCrew(slot); if (S.host) { const c = S.match.crew[slot]; Object.assign(me, { x: c.x, y: c.y, fl: c.fl }); } else me.lost = true; }
  if (old && fresh) { me.st = -1; me.carry = 0; pend = 0; } paintRoom(m); hud.levels(m, pid, i => { set.lvl = i; save(); snd.ui(1); S.send({ t: 'lvl', v: i }); });
  if (old && old.crew) for (const c of m.crew) { const o = old.crew.find(q => q.id === c.id); if (!c.bot && c.id !== pid && !o) note(c.name + ' subió a la casa.'); } if (old) for (const o of old.crew) if (!o.bot && o.id !== pid && !m.crew.some(c => c.id === o.id)) note(o.name + ' se bajó. Un bot toma su lugar.');
  $('sala').hidden = m.ph !== 'sala'; $('voto').hidden = m.ph !== 'voto'; if (m.ph !== 'fin') $('final').hidden = true;
  if (m.ph === 'sala') show('sala'); else if (m.ph === 'voto') { if (fresh) { snd.mode = 'voto'; $('cartel').classList.remove('ver'); hud.guia(''); show('voto'); stage.prepare(Math.min(2, m.r + 1)); } hud.vote(m, pid, i => { snd.ui(1); S.send({ t: 'vote', i }); }); }
  else if (m.ph === 'viaje') { if (fresh || old.r !== m.r) { const R = REGIONS[m.r]; show('viaje'); hud.banner(R.name, m.ups.length && old?.ph === 'voto' ? 'Estrenamos: ' + UPS.find(u => u.key === m.ups.at(-1)).name + '. ' + R.say : R.say, 4200); if (old?.ph === 'voto') { snd.event(['heal', 1], slot); } if (m.r === 0) { coach = set.guia && set.vio < 2 ? 1 : 0; coachT = 0; stage.patches = []; } } else show('viaje'); }
  else if (m.ph === 'fin') { if (fresh) { $('cartel').classList.remove('ver'); hud.guia(''); result(m); } again(m); }
}
function fire(e) {
  const v = lastView; if (!v || !st) return; stage.event(e, v); snd.event(e, slot); const [n, a, b] = e;
  if (n === 'stun' && a === slot && me) { stun(me, b); if (me.carry === 1) me.carry = 0; } if (n === 'boss') hud.banner(REGIONS[a].boss.name, ['Reina de todo lo que brilla', 'Su luz es bonita. Sus dientes, no', 'Dueño de la tormenta'][a], 3200); if (n === 'bye') hud.banner(a === 2 ? '¡Se abre el cielo!' : '¡Fuera del camino!', '', 2600);
}

// ---------- Sala y final ----------
function paintRoom(m) {
  if (m.ph !== 'sala') return; const hum = m.crew.filter(c => !c.bot), host = m.host === pid; $('s-cod').textContent = S.code || ''; $('s-quien').textContent = hum.length === 1 ? 'Comparte el código. Mientras, prueba las estaciones: esto ya es la casa.' : 'A bordo: ' + hum.map(c => (c.id === pid ? 'tú' : c.name)).join(', ') + '.'; $('b-zarpar').hidden = !host; $('b-copiar').hidden = !S.code; if (!host) $('s-quien').textContent += ' Sale cuando lo diga ' + (m.crew.find(c => c.id === m.host)?.name || 'quien abrió la sala') + '.';
}
const WIN = ['ヽ(・ω・)ノ', '٩(◕‿◕)۶', '(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧', '＼(^ω^)／'], LOSE = ['(╥﹏╥)', '(×_×;)', '(；ω；)', '┐(´д`)┌'];
function result(m) {
  const r = m.res, t = Math.floor(r.secs / 60) + ':' + String(r.secs % 60).padStart(2, '0'); snd.mode = 'menu'; snd.end(r.win); $('f-kao').textContent = rand(r.win ? WIN : LOSE); $('f-tit').textContent = r.win ? '¡Llegaron!' : 'La casa se rindió'; const near = r.boss ? 'frente ' + ['a Doña Corneja', 'al Gran Farol', 'al Rey Nublado'][r.r] : 'en ' + ['el ', 'la ', 'las '][r.r] + REGIONS[r.r].name;
  $('f-sub').textContent = r.win ? `Al otro lado de la tormenta en ${t}, con la casa a ${r.hp} y ${r.stars} ${r.stars === 1 ? 'estrella' : 'estrellas'}.` : `Se desarmó ${near}, al ${r.p} % del viaje. ` + (r.boss ? 'Estaban cerquísima.' : r.p < 34 ? 'Las patas aún están tibias: otra vez.' : 'Conocen el camino. Otra vez.');
  const pts = r.win ? 1000 + r.stars * 20 + r.hp + Math.max(0, 900 - r.secs) + m.lvl * 300 : Math.round(r.p * 9) + r.stars * 10, rec = pts > set.mejor; $('f-marca').textContent = `${pts} puntos. ` + (rec ? '¡Tu mejor viaje hasta ahora!' : `Tu marca: ${set.mejor}.`) + (r.win && m.lvl < 2 ? ` ¿Se atreven con ${LEVELS[m.lvl + 1]}?` : ''); if (rec) set.mejor = pts; if (r.win) set.gana++; set.vio++; save();
  const names = ['paladas de carbón', 'bichos espantados', 'cañonazos certeros', 'goteras tapadas', 'fuegos apagados', 'cosas atrapadas', 'golpes parados'], one = ['palada de carbón', 'bicho espantado', 'cañonazo certero', 'gotera tapada', 'fuego apagado', 'cosa atrapada', 'golpe parado'], best = names.map((_, k) => Math.max(...r.s.map(a => a[k])));
  $('f-gente').replaceChildren(...m.crew.map((c, i) => { const s = r.s[i], li = el('li'), d = el('div'), top = s.map((v, k) => [v, k, (v && v === best[k] ? 3 : 1) * v / [30, 25, 160, 8, 8, 14, 45][k]]).filter(x => x[0]).sort((a, b) => b[2] - a[2]).slice(0, 2); d.append(el('b', c.id === pid ? c.name + ' (tú)' : c.name), el('span', top.length ? top.map(([v, k]) => v + ' ' + (v === 1 ? one : names)[k]).join(', ') : 'Miró el paisaje, y con razón')); li.append(hud.face1(c.c), d); return li; }));
  setTimeout(() => { if (st === m || st?.ph === 'fin') { $('final').hidden = false; show('final'); } }, 900);
}
function again(m) { const mine = m.crew[slot]?.ready, miss = m.crew.filter(c => !c.bot && !c.ready && c.id !== pid); $('b-otra').disabled = !!mine; $('b-otra').textContent = mine ? 'Listo' : 'Otro viaje'; $('b-otra').dataset.wait = mine && miss.length ? 'Falta: ' + miss.map(c => c.name).join(', ') : ''; }

// ---------- Mandos ----------
function call(s) { if (!S || !st || st.ph === 'voto' || st.ph === 'fin') return; S.send({ t: 'call', s }); if (coach === 5) coach = 6; }
input.call = i => { if (st?.ph === 'voto') { const b = $('opciones').children[i]; b?.click(); } else call(i); };
input.click = (x, y, touch) => { // tocar una estación pide manos ahí
  if (!me || !st || (me.st >= 0 && me.st !== ST.patas && !touch)) return false; const p = stage.point(x, y), ly = p.y + stage.lift; for (let i = 0; i < 6; i++) { const s = STATIONS[i], cy = i === 2 ? FY[2] - 90 : i === 4 ? FY[3] - 70 : FY[s.f] - 60; if (Math.abs(p.x - s.x) < 52 && Math.abs(ly - cy) < 72) { call(i); return true; } } if (touch && (me.st === ST.canon || me.st === ST.red || me.st === ST.paraguas)) { me.aim = aimAt(p); if (me.st === ST.canon) tapT = performance.now() + 280; else input.hit.f = true; } return !touch && me.st < 0;
};
const aimAt = p => { const y = p.y + stage.lift; return me.st === ST.canon ? clamp(norm(Math.atan2(p.x - CANNON.x, -(y - CANNON.y))), CANNON.lo, CANNON.hi) : me.st === ST.red ? clamp(Math.atan2(p.x - NET.x, -(y - NET.y)), NET.lo, NET.hi) : clamp(Math.atan2(p.x / SHIELD.rx, -(y - SHIELD.cy) / SHIELD.ry), -SHIELD.max, SHIELD.max); }, norm = a => (a < -2.4 ? a + Math.PI * 2 : a);
const heads = v => ({ fire: v.fire, leak: v.leak, coal: v.house.coal, seats: STATIONS.map((_, i) => (v.crew.some(c => c.st === i && !c.bot && c.slot !== slot) ? 1 : 0)) });
const LABEL = { coal: 'Tomar carbón', empty: 'No queda carbón', feed: 'Echar a la caldera', bucket: 'Tomar un cubo de agua', fill: 'Llenar el cubo', hammer: 'Tomar un martillo', douse: 'Echar agua', fix: 'Clavar (mantén)', drop: 'Soltar', leave: 'Dejar' };
const label = q => (q.k === 'sit' ? (q.busy ? 'Ocupado' : STATIONS[q.i].name) : LABEL[q.k]);
function pos(now) { sendAt = now + .05; S.send({ t: 's', x: Math.round(me.x * 10) / 10, y: Math.round(me.y * 10) / 10, vx: Math.round(me.vx), fl: me.fl, lad: me.lad, f: me.f, aim: Math.round(me.aim * 1000) / 1000, hold: me.hold, mv: me.mv, cr: me.cr }); }
function use(v, now) {
  const q = contextOf(me, heads(v)); if (!q) return null; if (q.k === 'empty' || (q.k === 'sit' && q.busy)) { snd.event(['dry'], slot); return q; } pos(now); S.send({ t: 'a' }); pend = now + .45;
  if (q.k === 'sit') { me.st = q.i; me.carry = 0; me.aim = q.i === ST.canon ? .9 : q.i === ST.red ? 1.1 : v.umb.a; me.hold = me.mv = me.cr = 0; input.mouse.at = -1e9; held = now + .25; } else if (q.k === 'leave') { me.st = -1; me.hold = me.mv = me.cr = 0; } else if (q.k === 'coal') me.carry = 1; else if (q.k === 'feed' || q.k === 'drop') me.carry = 0; else if (q.k === 'bucket' || q.k === 'fill') { me.carry = 2; me.n = v.ups.has('cubo') ? 4 : 2; } else if (q.k === 'hammer') me.carry = 3; else if (q.k === 'douse') me.n--; else pend = 0; return q;
}
function control(v, dt, now) {
  const mine = v.crew[slot]; if (!mine) return null; const i = input.read(); if (me.lost) { Object.assign(me, { x: mine.x, y: mine.y, fl: mine.fl, lost: false }); }
  if (now > pend) { if (me.st !== mine.st) { me.st = mine.st; if (me.st >= 0 && mine.aim !== undefined) me.aim = mine.aim; } me.carry = mine.carry; me.n = mine.n; }
  if (v.ph === 'voto' || v.ph === 'fin') { stepCrew(me, { x: 0, jump: v.ph === 'fin' && !!st.res?.win && Math.random() < dt * 1.6 }, dt); return null; }
  if (me.st >= 0) {
    const ms = input.mouse, mouse = performance.now() - ms.at < 2500 && ms.at > input.keyAt, sp = 2.3 * dt; const before = me.mv + me.hold * 4 + me.cr * 8;
    if (me.st === ST.patas) { me.mv = i.x; me.cr = i.down ? 1 : 0; if (i.fired && now > held || i.upHit) S.send({ t: 'p' }); }
    else { if (i.stick) { const a = Math.atan2(i.stick.x, -i.stick.y), t = me.st === ST.red ? clamp(a, NET.lo, NET.hi) : me.st === ST.canon ? clamp(norm(a), CANNON.lo, CANNON.hi) : clamp(a, -SHIELD.max, SHIELD.max); me.aim += clamp(t - me.aim, -5 * dt, 5 * dt); } else if (i.x || i.y) { const d = i.x || (me.st === ST.red ? i.y : i.y * Math.sign(me.aim || 1)); me.aim += d * sp; } else if (mouse) me.aim = aimAt(stage.point(ms.x, ms.y)); const [lo, hi] = me.st === ST.canon ? [CANNON.lo, CANNON.hi] : me.st === ST.red ? [NET.lo, NET.hi] : [-SHIELD.max, SHIELD.max]; me.aim = clamp(me.aim, lo, hi); me.hold = me.st === ST.canon && (i.fire || performance.now() < tapT) && now > held ? 1 : 0; if (me.st !== ST.canon && i.fired && now > held) { pos(now); S.send({ t: 'p' }); } }
    if (before !== me.mv + me.hold * 4 + me.cr * 8) sendAt = 0;
  }
  let left = dt, jump = i.jump; while (left > 1e-4) { const h = Math.min(left, 1 / 60); stepCrew(me, { x: i.x, up: i.up, down: i.down, jump }, h, v.ups.has('resortes')); if (me.ev) snd.crew(me.ev); jump = false; left -= h; }
  if (me.st < 0) { if (me.gr && Math.abs(me.vx) > 60) { me.sw = (me.sw || 0) + Math.abs(me.vx) * dt; if (me.sw > 46) { me.sw = 0; snd.crew('step'); } } else if (me.lad >= 0 && me.vy) { me.sw = (me.sw || 0) + 200 * dt; if (me.sw > 34) { me.sw = 0; snd.crew('lad'); } } }
  const q = contextOf(me, heads(v)); if (i.use) use(v, now); else if (i.useHeld && q?.k === 'fix' && now > fixT) use(v, now); if (i.use || (i.useHeld && q?.k === 'fix' && now > fixT)) fixT = now + .28; if (now > sendAt) pos(now); return contextOf(me, heads(v));
}
const MANDOS = { [ST.patas]: ['[A] [D] caminar y frenar', '[Espacio] saltar', '[S] agacharse', '[E] dejar las patas'], [ST.canon]: ['Ratón o [A] [D] apuntar', 'Clic o [Espacio] disparar', '[E] dejar el cañón'], [ST.red]: ['Ratón o [W] [S] apuntar', 'Clic o [Espacio] lanzar', '[E] dejar la red'], [ST.paraguas]: ['Ratón o [A] [D] girar', 'Clic o [Espacio] empujar', '[E] dejar el paraguas'] }, FREE = ['[A] [D] moverse', '[W] [S] escaleras', '[Espacio] saltar', '[E] usar', '[1] a [6] pedir manos']; const FINGER = { [ST.patas]: 'Saltar', [ST.canon]: 'Disparar', [ST.red]: 'Lanzar', [ST.paraguas]: 'Empujar' };
// Primeros pasos: una frase a la vez, según lo que ya hiciste
function guide(v, dt) {
  goal = null; if (!coach || !set.guia || v.boss) return hud.guia(''); const T = input.touch, k = (a, b) => (T ? b : a); coachT += dt; if (coach === 1 && me.carry === 1) coach = 2; if (coach === 2 && me.carry !== 1) { coach = 3; coachT = 0; } if (coach === 3 && me.st >= 0) { coach = 4; coachT = 0; } if (coach === 4 && coachT > 9) { coach = 5; coachT = 0; } if (coach === 5 && coachT > 14) coach = 6; if (coach === 6) { coach = 0; set.vio = Math.max(set.vio, 1); save(); return hud.guia(''); } if (coach === 1 && me.st >= 0) { coach = 4; coachT = 0; }
  if (me.lad < 0) { if (coach === 1 || coach === 2) goal = me.fl > 0 ? { x: LADDERS[me.fl - 1].x, y: FY[me.fl] - 84 } : coach === 1 ? { x: PILE.x, y: -66 } : { x: STATIONS[ST.caldera].x, y: -128 }; else if (coach === 3 && me.fl === 0) goal = { x: STATIONS[ST.patas].x, y: -122 }; if (goal && Math.abs(goal.x - me.x) < 46) goal = null; }
  hud.guia(['', me.fl > 0 ? k('El carbón está abajo: ve a la escalera y baja con [S]', 'El carbón está abajo: ve a la escalera y baja') : k('Toma carbón del montón, a la izquierda: [E]', 'Toma carbón del montón, a la izquierda: Usar'), k('Échalo a la caldera: [E]', 'Échalo a la caldera: Usar'), k('Ahora toma una estación: patas, cañón, red o paraguas. [E]', 'Ahora toma una estación: patas, cañón, red o paraguas'), ['Las patas mueven la casa. Salta los barrancos.', '', 'Dispara a todo lo que vuele hacia la casa.', 'Atrapa los globos: traen carbón y remiendos.', 'Ponlo entre la casa y lo que venga.'][me.st] || 'Si algo gotea o arde: martillo o cubo, en la cocina.', k('¿Faltan manos? [1] a [6], o clic en la estación, y va un bot.', '¿Faltan manos? Toca una estación y va un bot.')][coach]);
}

// ---------- Cuadro a cuadro ----------
let last = performance.now();
function frame(t) {
  requestAnimationFrame(frame); const raw = t - last; last = t; const dt = clamp(raw / 1000, 0, .1), now = performance.now() / 1000; stage.adapt(raw);
  if (!S) { if (demo) { const m = demo.match, v = hostView(m); lastView = v; if (m.ph === 'fin' || m.w.r > 0) startDemo(); for (const e of demo.ev.splice(0)) stage.event(e, v); input.on = false; snd.mode = 'menu'; snd.ambient(false, .3, false); stage.draw(v, dt, { menu: true }); } return; }
  const v = mir ? mir.view(now) : hostView(S.match); if (!v || !me || !st) return; lastView = v; if (mir) for (const e of mir.events(now)) fire(e);
  input.on = (st.ph === 'viaje' || st.ph === 'sala' || st.ph === 'voto') && !$('pausa').open; const q = control(v, dt, now); if (me.st === ST.paraguas) { me.ua = (me.ua ?? v.umb.a) + clamp(me.aim - (me.ua ?? v.umb.a), -3.6 * dt, 3.6 * dt); if (mir) v.umb = { ...v.umb, a: me.ua }; } else me.ua = undefined;
  snd.mode = st.ph === 'viaje' ? v.boss ? 'jefe' : 'viaje' : 'menu'; snd.ambient(v.wet || !!v.boss, v.house.steam / 100, true);
  const showQ = q && q.k !== 'leave' && (q.k !== 'drop'), key = input.touch ? '' : 'E'; stage.draw(v, dt, { me, slot, menu: st.ph === 'fin', touch: input.touch, goal: st.ph === 'viaje' && coach ? goal : null, prompt: showQ && (st.ph === 'viaje' || st.ph === 'sala') ? [q.k === 'empty' || q.busy ? '' : key, label(q)] : null });
  if (st.ph === 'viaje' || st.ph === 'sala') { hud.tick(v, me, slot, t); hud.mandos(me.st >= 0 ? MANDOS[me.st] : FREE); if (input.touch) { const j = me.st >= 0 ? FINGER[me.st] : 'Saltar', u = me.st >= 0 ? 'Dejar' : me.carry && (!q || q.k === 'drop') ? 'Soltar' : 'Usar'; if ($('t-saltar').textContent !== j) $('t-saltar').textContent = j; if ($('t-usar').textContent !== u) $('t-usar').textContent = u; } if (st.ph === 'viaje') guide(v, dt); } else if (st.ph === 'voto') $('v-left').textContent = st.hold ? 'Elige una mejora para seguir.' : 'Voten entre todos. Quedan ' + Math.max(0, Math.ceil(v.left)) + ' s.'; else $('f-espera').textContent = $('b-otra').dataset.wait || (st.hold ? '' : 'El siguiente viaje sale en ' + Math.max(0, Math.ceil(v.left)) + ' s.');
}

// ---------- Interfaz ----------
const page = p => { for (const n of document.querySelectorAll('[data-p]')) n.hidden = n.dataset.p !== p; };
$('b-ya').onclick = () => go('ya'); $('b-crear').onclick = () => go('crear', newCode()); $('b-solo').onclick = () => go('solo'); $('b-codigo').onclick = () => { snd.start(); snd.ui(1); page('codigo'); $('codigo').focus(); }; document.querySelector('.volver').onclick = () => { snd.ui(1); $('aviso').textContent = ''; page('inicio'); };
document.querySelector('form').onsubmit = e => { e.preventDefault(); const c = $('codigo').value.trim().toUpperCase(); if (!validCode(c)) { $('aviso').textContent = 'Son 5 letras o números, sin I, O, 0 ni 1.'; return; } go('codigo', c); };
$('nombre').value = set.name; $('nombre').oninput = e => { set.name = e.target.value.trim() ? cleanName(e.target.value) : ''; save(); };
const faces = SKINS.map((n, k) => { const b = el('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', n); b.title = n; b.append(hud.face1(k)); b.onclick = () => { set.c = k; save(); snd.start(); snd.ui(1); paintFaces(); }; $('elenco').append(b); return b; }), paintFaces = () => faces.forEach((b, k) => { b.setAttribute('aria-checked', k === set.c); b.tabIndex = k === set.c ? 0 : -1; }); paintFaces();
$('elenco').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const k = (set.c + d + 6) % 6; faces[k].click(); faces[k].focus(); } });
$('b-zarpar').onclick = () => { snd.ui(1); S?.send({ t: 'go' }); }; $('b-otra').onclick = () => { snd.ui(1); S?.send({ t: 'ready' }); }; $('b-salir').onclick = $('b-salir2').onclick = () => leave();
const copy = async () => { const u = location.origin + location.pathname + '#' + S.code; try { await navigator.clipboard.writeText(u); note('Enlace copiado. Mándalo a tu tripulación.'); } catch { prompt('Copia este enlace:', u); } }; $('b-copiar').onclick = $('b-enlace').onclick = copy;
const D = $('pausa'), pause = () => { if (D.open) return D.close(); snd.start(); const solo = !!S && !S.online; if (S) S.paused = solo; $('p-nota').textContent = S?.online ? 'El viaje sigue: hay más gente a bordo.' : ''; $('b-salir').hidden = !S; $('b-enlace').hidden = !S?.code; $('b-seguir').textContent = S ? 'Seguir' : 'Cerrar'; D.querySelector('h2').textContent = S ? 'Pausa' : 'Controles y ajustes'; input.clear(); D.showModal(); };
input.pause = () => { if (!D.open) pause(); }; D.addEventListener('close', () => { if (S) S.paused = false; }); $('b-pausa').onclick = $('b-ajustes').onclick = pause; $('b-seguir').onclick = () => D.close();
const row = (cls, a, t) => { const d = el('dt', undefined, cls); d.append(...a); return [d, el('dd', t, cls)]; };
$('p-teclas').append(...HELP.flatMap(([n, k]) => row('kb', k.map(x => (x === 'a' ? ' a ' : el('b', x))), n)), ...row('kb', ['Ratón'], 'Apuntar y disparar en una estación; clic en otra pide un bot'), ...row('dd', ['Palanca'], 'Moverse, subir escaleras y apuntar'), ...row('dd', ['Saltar'], 'Saltar, disparar o lanzar, según dónde estés'), ...row('dd', ['Usar'], 'Tomar, echar, clavar, entrar y salir de una estación'), ...row('dd', ['Estación'], 'Tócala para que vaya un bot'));
$('a-sfx').value = set.sfx; $('a-mus').value = set.mus; $('a-sac').checked = set.sac; $('a-guia').checked = set.guia; $('a-sfx').oninput = e => { set.sfx = +e.target.value; snd.vol(); snd.ui(1); save(); }; $('a-mus').oninput = e => { set.mus = +e.target.value; snd.vol(); save(); }; $('a-sac').onchange = e => { stage.shakeOn = set.sac = e.target.checked; save(); }; $('a-guia').onchange = e => { set.guia = e.target.checked; if (set.guia && S) { coach = 1; coachT = 0; } save(); };
input.mount($('zona'), $('perilla'), $('t-saltar'), $('t-usar')); const touchy = () => { input.touch = true; body.classList.add('tactil'); }; if (input.touch) touchy(); addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !input.touch) touchy(); }, { capture: true });
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => snd.start(), { capture: true }); let rz = 0; addEventListener('click', e => { if (e.detail) e.target.closest?.('button')?.blur(); }); addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { stage.resize(); title(); show(body.dataset.v); }, 120); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S && !S.online && st?.ph === 'viaje' && !D.open) pause(); if (document.hidden && S && me) { input.clear(); me.mv = me.hold = me.cr = 0; pos(performance.now() / 1000); } });
const invite = () => { const c = location.hash.slice(1).toUpperCase(); if (!S && validCode(c)) { page('codigo'); $('codigo').value = c; $('aviso').textContent = 'Te esperan en la casa ' + c + '. Pon tu nombre y entra.'; } }; addEventListener('hashchange', invite);
if (location.hostname === 'localhost') window.casa = { get S() { return S; }, get st() { return st; }, get me() { return me; }, get slot() { return slot; }, get view() { return lastView; }, get demo() { return demo; }, stage, input, snd, set, hud };

startDemo(); title(); invite(); show('menu'); requestAnimationFrame(frame); setTimeout(() => $('telon').classList.remove('cerrado'), 120);
