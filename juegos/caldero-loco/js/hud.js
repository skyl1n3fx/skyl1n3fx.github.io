// Interfaz: comandas, reloj, monedas, avisos y resultado. Los nombres ajenos entran siempre con textContent.
import { icon, iconCanvas } from './icons.js';
import { liqOf, solidsOf } from './items.js';
import { KITCHENS } from './kitchens.js';
import { FACES } from './match.js';
import { TEAM } from './kit.js';
export const $ = id => document.getElementById(id);
export const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined && text !== null) e.textContent = text; if (cls) e.className = cls; return e; };
const KEYS = [[['W', 'A', 'S', 'D'], 'moverte'], [['Espacio'], 'coger y dejar'], [['E'], 'picar, fregar, lanzar'], [['Mayús'], 'correr'], [['Clic'], 'ir y hacer'], [['1', '4'], 'gestos'], [['Esc'], 'pausa']];
const PADS = [['Arrastra el dedo', 'moverte'], ['Mano', 'coger y dejar'], ['Cuchillo', 'picar, fregar, lanzar'], ['Viento', 'correr']];
const MARK = ['pot', 'i20', 'spin', 'wind', 'dragon', 'i30'], RIM = ['#6d9a80', '#5c8c99', '#d9a33f', '#d98f78', '#447f6c', '#7f93b8'];
const pick = l => l[Math.floor(Math.random() * l.length)];
const WIN = ['\\(^o^)/', 'ヽ(´▽`)/', '(*^▽^*)'], MID = ['(^_~)b', '(^▽^)', '(o^-^o)'], LOW = ['(T_T)', '(>_<)', '(x_x)', '(._.)'];

export class Hud {
  constructor() { this.tk = new Map(); this.last = {}; this.clock = $('clock').getContext('2d'); }
  keys() { const li = (ks, t) => { const e = el('li'); ks.forEach((k, i) => { if (t === 'gestos' && i) e.append('a'); e.append(el('kbd', k)); }); e.append(t); return e; }; const touch = document.body.classList.contains('touch'); for (const id of ['legend', 'howKeys', 'setKeys']) $(id).replaceChildren(...(touch ? PADS.map(([k, t]) => li([k], t)) : KEYS.map(([k, t]) => li(k, t)))); for (const [id, w] of [['pGrab', 'hand'], ['pUse', 'knife'], ['pDash', 'wind']]) $(id).replaceChildren(iconCanvas(w, id === 'pGrab' ? 58 : id === 'pUse' ? 48 : 36)); }
  pad(what) { if (this.last.pad === what) return; this.last.pad = what; $('pUse').replaceChildren(iconCanvas(what, 48)); }
  how() {
    const steps = [['Atrapa', 'Saca lo que piden de su cesta. Si lo dejas crudo por ahí, echa a correr.', ['i00', 'i10', 'i20']], ['Pica', 'Setas, limones y hojas pasan por la tabla. Mantén la tecla de usar.', ['i00', 'knife', 'i01']], ['Mezcla', 'Tres dosis llenan el caldero y su color es el de la poción. Sácala antes de que arda.', ['i01', 'pot', 'i11']], ['Sirve', 'Recógela con un cuenco y llévala a la ventanilla del toldo.', ['b2100', 'bell', 'coin']], ['Lanza', 'Con un ingrediente en la mano, la tecla de usar lo manda volando al caldero o a un compañero.', ['hand', 'i01', 'pot']], ['Riega', 'Si algo arde, coge la regadera y mantén usar.', ['flame', 'w', 'drop']], ['Hornea', 'Dale el pan al dragón. Si se aburre se enfada: un bocado crudo lo calma.', ['i50', 'dragon', 'i52']], ['Friega', 'Los cuencos sucios vuelven a su bandeja. Al fregadero con ellos.', ['d1', 'bubbles', 'b0000']]];
    $('how').replaceChildren(...steps.map(([h, p, ic]) => { const d = el('div'), c = el('span'); ic.forEach(i => c.append(iconCanvas(i, 44, i === 'pot' ? '2100' : undefined))); d.append(c, el('h3', h), el('p', document.body.classList.contains('touch') ? p.replace('la tecla de usar', 'el botón del cuchillo') : p)); return d; }));
  }
  faces(send) { const b = $('faces'); b.replaceChildren(...FACES.map((t, i) => { const e = el('button', t); e.onclick = () => { b.hidden = true; send(i); }; return e; })); $('bEmo').onclick = () => { b.hidden = !b.hidden; }; }
  veil(id) { $('veil').hidden = !id; for (const c of $('veil').children) c.hidden = c.id !== id; if (id) ($(id).querySelector('.main') || $(id).querySelector('.sign'))?.focus({ preventScroll: true }); else document.activeElement?.blur?.(); }
  toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), 3800); }
  tip(t) { if ($('tip').textContent !== t) $('tip').textContent = t; }
  room(code) { $('chip').hidden = !code; $('chipCode').textContent = code || ''; }
  title(K, duel) { const b = $('title'); clearTimeout(this.ti); b.classList.remove('off'); if (!K) { b.classList.add('off'); return; } b.replaceChildren(el('strong', K.name), el('span', duel ? 'Dos equipos, una cocina: roba lo que haga falta' : K.hint)); this.ti = setTimeout(() => b.classList.add('off'), 3000); }
  // En una sala el resultado no espera para siempre: se avisa de cuánto queda
  next(s) { const t = (this.ready || '') + (s > 0 ? `Seguimos en ${s} s` : ''); if ($('votes').textContent !== t) $('votes').textContent = t; }
  count(t) { $('count').replaceChildren(el('span', t)); }
  legend() { const l = $('legend'); l.classList.remove('off'); clearTimeout(this.lt); this.lt = setTimeout(() => l.classList.add('off'), 26000); }
  clear() { $('rail').replaceChildren(); this.tk.clear(); this.last = {}; $('faces').hidden = true; $('count').replaceChildren(); }
  // Comandas: el cuenco terminado, lo que lleva y cuánto le queda
  orders(w, hold, done = null) {
    const keep = new Set(w.orders.map(o => o.id));
    for (const [id, t] of this.tk) if (!keep.has(id) && !t.gone) { t.gone = true; t.e.classList.remove('hot'); t.e.classList.add(id === done || t.left > 1.5 ? 'ok' : 'bad'); setTimeout(() => t.e.remove(), 520); this.tk.delete(id); }
    for (const o of w.orders) if (!this.tk.has(o.id)) {
      const e = el('div', null, 'tk'), small = innerHeight < 560 || innerWidth < 600, big = iconCanvas(o.c, small ? 44 : 58), box = el('div', null, 'in'), bar = el('div', null, 'bar'), i = el('i'); bar.append(i); const put = (k, tool) => { const c = document.createElement('canvas'), d = 2, S = small ? 23 : 29; c.width = c.height = S * d; c.style.width = c.style.height = S + 'px'; const x = c.getContext('2d'); x.scale(d, d); icon(x, k, S * 0.47, S * 0.47, S * 0.94); if (tool) icon(x, tool, S * 0.77, S * 0.77, S * 0.52); box.append(c); };
      [...liqOf(o.c)].forEach((n, k) => { for (let j = 0; j < +n; j++) put('i' + k + '0', k < 2 ? 'knife' : null); }); const L = el('div', null, 'in'), first = box; for (const s of solidsOf(o.c)) { put('i' + s + '0', s === '4' ? 'knife' : 'flame'); } if (+liqOf(o.c) && solidsOf(o.c)) { [...first.children].slice(3).forEach(c => L.append(c)); } e.append(big, box, ...(L.childElementCount ? [L] : []), bar); $('rail').append(e); this.tk.set(o.id, { e, i, c: o.c });
    }
    for (const o of w.orders) { const t = this.tk.get(o.id), k = Math.max(0, o.left / o.max); t.left = o.left; t.i.style.transform = `scaleX(${k.toFixed(3)})`; const col = k > 0.5 ? '#5f9a3a' : k > 0.22 ? '#f0a51f' : '#d0402a'; if (t.col !== col) { t.col = col; t.i.style.background = col; t.e.classList.toggle('hot', k <= 0.22); } const mine = hold === o.c; if (t.mine !== mine) { t.mine = mine; t.e.classList.toggle('mine', mine); } }
  }
  time(w, total) {
    const s = Math.max(0, Math.ceil(w.left)), k = Math.max(0, Math.min(1, w.left / total)), key = s + '|' + Math.round(k * 240); if (this.last.time === key) return; this.last.time = key;
    const c = this.clock, m = 92; c.clearRect(0, 0, 184, 184); const g = c.createLinearGradient(0, 0, 184, 184); g.addColorStop(0, '#f3ab7c'); g.addColorStop(0.5, '#cf6d3e'); g.addColorStop(1, '#8e4120'); c.fillStyle = g; c.beginPath(); c.arc(m, m, 90, 0, 7); c.fill(); c.fillStyle = '#fcf6e7'; c.beginPath(); c.arc(m, m, 77, 0, 7); c.fill();
    c.fillStyle = s <= 15 ? '#e5654c' : s <= 40 ? '#f4c04a' : '#a9cb86'; c.beginPath(); c.moveTo(m, m); c.arc(m, m, 72, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.closePath(); c.fill(); c.strokeStyle = 'rgba(43,42,34,.5)'; c.lineWidth = 4; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(m + Math.cos(a) * 73, m + Math.sin(a) * 73); c.lineTo(m + Math.cos(a) * (i % 3 ? 66 : 60), m + Math.sin(a) * (i % 3 ? 66 : 60)); c.stroke(); }
    c.fillStyle = '#fcf6e7'; c.beginPath(); c.arc(m, m, 44, 0, 7); c.fill(); c.fillStyle = s <= 15 ? '#b3301b' : '#24513f'; c.font = '400 ' + (s > 99 ? 46 : 54) + 'px Caprasimo, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, m, m + 3);
  }
  money(w, goals, team) {
    const key = w.coins.join() + w.mode + goals.join() + team; if (this.last.money === key) return; const up = this.last.coins !== undefined && w.coins[0] + w.coins[1] > this.last.coins; this.last.money = key; this.last.coins = w.coins[0] + w.coins[1]; const box = $('money'); box.replaceChildren();
    if (w.mode === 'duelo') { for (const i of [team, 1 - team]) { const n = el('div', null, 'n t' + i); n.append(iconCanvas('coin', 26), String(w.coins[i])); if (i !== team) n.style.fontSize = '1.7rem'; else n.append(el('small', 'tu equipo')); if (up) n.classList.add('bump'); box.append(n); } return; }
    const n = el('div', null, 'n'); n.append(iconCanvas('coin', 32), String(w.coins[0])); if (up) n.classList.add('bump'); const g = el('div', null, 'g'), got = goals.filter(v => w.coins[0] >= v).length; for (let i = 0; i < 3; i++) g.append(iconCanvas('star', 25, i < got ? 1 : 0)); box.append(n, g); if (got < 3) box.append(el('small', 'próxima estrella: ' + goals[got]));
  }
  plates(stars, cur, pickK) {
    $('plates').replaceChildren(...KITCHENS.map((K, i) => { const b = el('button'), st = el('span', null, 'st' + (stars[i] ? ' got' : '')), c = document.createElement('canvas'), S = 64; c.width = c.height = S * 2; c.style.width = c.style.height = S + 'px'; const x = c.getContext('2d'); x.scale(2, 2); for (const [r, f] of [[31, '#d8caa4'], [30, '#fcf6e7'], [27, RIM[i]], [22.5, '#fcf6e7']]) { x.beginPath(); x.arc(32, 32 + (f === '#d8caa4' ? 1.5 : 0), r, 0, 7); x.fillStyle = f; x.fill(); } icon(x, MARK[i], 32, 32, 30, i ? undefined : '0210'); const s = document.createElement('canvas'); s.width = 96; s.height = 36; s.style.width = '48px'; s.style.height = '18px'; const y = s.getContext('2d'); y.scale(2, 2); for (let k = 0; k < 3; k++) icon(y, 'star', 8 + k * 16, 9, 17, k < stars[i] ? 1 : 0); st.append(s); b.append(c, st); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === cur); b.setAttribute('aria-label', K.name + ', ' + (stars[i] || 0) + ' estrellas'); b.title = K.name; b.onclick = () => pickK(i); return b; }));
    $('kName').textContent = KITCHENS[cur].name; $('kHint').textContent = KITCHENS[cur].hint;
  }
  result(w, me, stars, best, shots, play) {
    const duel = w.mode === 'duelo', team = me?.team ?? 0, mine = w.coins[team], theirs = w.coins[1 - team], won = duel ? mine > theirs : stars > 0, tie = duel && mine === theirs; clearTimeout(this.rt);
    $('face').textContent = pick(tie ? MID : won ? (duel || stars > 1 ? WIN : MID) : LOW); $('verdict').textContent = duel ? (tie ? 'Empate' : won ? 'Tu equipo manda aquí' : 'Se llevaron la propina') : ['La posada pasa hambre', 'Cocina abierta', 'Clientela contenta', 'Banquete legendario'][stars];
    const box = $('stars'); box.replaceChildren(); if (!duel) for (let i = 0; i < 3; i++) { const c = iconCanvas('star', i === 1 ? 92 : 74, i < stars ? 1 : 0); box.append(c); setTimeout(() => { c.classList.add('on'); if (i < stars) play('star', i); }, 350 + i * 380); }
    const s = $('sum'); s.replaceChildren(el('b', duel ? mine + ' a ' + theirs : String(mine)), duel ? ' monedas' : ' monedas, ' + (w.served[0] === 1 ? 'un pedido servido' : w.served[0] + ' pedidos servidos') + (w.lost ? (w.lost === 1 ? ' y uno perdido' : ` y ${w.lost} perdidos`) : '')); if (!duel) s.append(el('br'), best ? 'Tu mejor marca aquí' : stars < 3 ? `La próxima estrella está a ${w.goals[stars] - mine} monedas` : 'No queda ni una miga');
    $('board').replaceChildren(...[...w.players.values()].sort((a, b) => b.did - a.did).map(p => { const li = el('li', null, p.id === w.id ? 'me' : ''), im = el('img'); im.src = shots[p.c]; im.alt = ''; const n = el('span', p.name); if (duel) n.style.color = TEAM[p.team]; li.append(im, n, el('b', p.did + (p.did === 1 ? ' tarea' : ' tareas'))); return li; }));
    for (const b of ['bNext', 'bAgain']) $(b).disabled = false; $('votes').textContent = ''; this.ready = ''; $('result').hidden = false;
  }
}
