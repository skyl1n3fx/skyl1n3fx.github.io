// Interfaz en DOM: cartas, marcadores, mano, elección de mazo y resultado. Los nombres entran siempre con textContent.
import { CARDS, DECKS, PAT, TRAITS, textOf, longOf } from './cards.js';
import { DYES } from './paper.js';
export const $ = id => document.getElementById(id);
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const NS = 'http://www.w3.org/2000/svg', svg = (vb, cls, body) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', vb); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); for (const [t, a] of body) { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); s.append(n); } return s; };
// Rejilla de golpe: el cuadro oscuro es la figura, los rojos son las casillas que alcanza
export function grid(c) {
  const area = c.k === 'fig' ? PAT[c.p] : c.area === 'cruz' ? [[0, 0], ...PAT.cruz] : c.area === 'corro' ? PAT.corro : c.area === 'uno' ? [[0, 0]] : null, body = []; const far = area?.some(([x, y]) => Math.abs(x) > 1 || Math.abs(y) > 1), R = far ? 2 : 1, n = R * 2 + 1, s = 30 / n, g = far ? 0.8 : 1.2;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const hit = !area || area.some(a => a[0] === x && a[1] === y), me = c.k === 'fig' && !x && !y; body.push(['rect', { x: (x + R) * s + g / 2, y: (y + R) * s + g / 2, width: s - g, height: s - g, rx: me ? 0 : 1, class: me ? 'me' : hit ? (c.k === 'fig' ? 'hit' : 'aim') : 'no' }]); }
  return svg('0 0 30 30', 'grid', body);
}
const ICON = { gesto: 'M4 20C9 8 17 4 27 5c-3 9-9 15-19 18M4 26c3-7 9-12 16-15', secreto: 'M5 9h22v17H5zM5 9l11 10L27 9M16 19v7' };
export class Hud {
  constructor(portraits, faces) { this.po = portraits; this.faces = faces; this.nums = new Map(); }
  art(card, dye) { const src = this.po.get(card, dye), c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; }
  card(i, dye, { tag = 'div' } = {}) {
    const c = CARDS[i], e = el(tag, `card d${c.d} k-${c.k}`); e.dataset.card = i; e.style.setProperty('--dye', DYES[dye].hex); e.style.setProperty('--deep', DYES[dye].deep); e.setAttribute('aria-label', `${c.n}. Cuesta ${c.c}. ${c.k === 'fig' ? `Fuerza ${c.f}. ` : ''}${longOf(c)}`);
    const cost = el('b', 'cost', c.c), a = el('div', 'art'); a.append(this.art(i, dye)); const name = el('strong', 'cn', c.n), foot = el('div', 'cf'), tx = el('span', 'ct', textOf(c)); foot.append(c.k === 'fig' && c.p === 'nada' ? el('i', 'gridno') : grid(c), tx); if (c.k === 'fig') { e.append(el('b', 'str', c.f)); if (c.h > 1) foot.append(el('em', 'dbl', '×' + c.h)); } else foot.append(svg('0 0 32 32', 'kind', [['path', { d: ICON[c.k] }]]));
    e.prepend(cost, a, name, foot); return e;
  }
  // Marcadores: una tira de papel teñida que avanza hasta la meta
  players(v) {
    const ol = $('players'), b = v.b, order = v.seats.map((_, i) => i).sort((x, y) => (y === v.me) - (x === v.me) || x - y); while (ol.children.length > v.seats.length) ol.lastChild.remove();
    order.forEach((i, k) => { const s = v.seats[i], p = b?.ps[i]; let li = ol.children[k]; if (!li) { li = el('li'); li.append(el('b', 'pts'), el('span', 'nm'), el('span', 'bar'), el('small'), el('i', 'seal')); li.children[2].append(el('i')); ol.append(li); }
      li.dataset.id = s.id; li.style.setProperty('--dye', DYES[s.c].hex); li.style.setProperty('--pale', DYES[s.c].pale); li.classList.toggle('me', i === v.me); li.classList.toggle('ok', !!s.ready); li.classList.toggle('lead', !!b && b.ps.every((q, j) => j === i || q.pts < p.pts)); const pts = p?.pts ?? 0; if (li.children[0].textContent !== String(pts)) { li.children[0].textContent = pts; if (pts) { li.children[0].animate?.([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,1.6,.4,1)' }); } } li.children[1].textContent = s.name; li.children[2].firstChild.style.width = Math.min(100, pts / (b?.goal || 1) * 100) + '%'; li.children[3].textContent = b ? (i === v.me ? `Meta ${b.goal}` : `${p.cards} cartas, ${p.ink} tinta`) : ''; });
  }
  ready(id, on) { for (const li of $('players').children) if (+li.dataset.id === id) li.classList.toggle('ok', !!on); }
  bump(seatId, n) { const li = [...$('players').children].find(q => +q.dataset.id === seatId); if (!li) return; const e = el('em', 'plus', '+' + n); li.append(e); setTimeout(() => e.remove(), 900); const b = li.children[0]; b.textContent = +b.textContent + n; b.animate?.([{ transform: 'scale(1.6)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,1.6,.4,1)' }); }
  ink(n, spent, max) { const d = $('drops'); while (d.children.length < max) { d.append(el('i')); } [...d.children].forEach((e, i) => { e.className = i < n - spent ? 'on' : i < n ? 'used' : ''; }); $('ink').setAttribute('aria-label', `Tinta: ${n - spent} de ${max}`); }
  // Numeritos sobre cada figura
  labels(scene, figs, extra) {
    const root = $('labels'), seen = new Set(), o = this.o ||= {};
    for (const f of figs) { if (f.u.uCrush.value > 0.2 || f.gone) continue; seen.add(f.id); let e = this.nums.get(f.id); if (!e) { e = el('b', 'num'); root.append(e); this.nums.set(f.id, e); e.n = null; }
      const p = f.g.position; scene.project(p.x + f.off.x, p.y + f.hop + 0.06, p.z + f.off.z, o); const pr = Math.min(scene.res.h, scene.res.w) < 500 ? 0.8 : 1; e.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-10%) scale(${pr})`; if (e.n !== f.n) { e.textContent = f.n; if (e.n !== null) e.animate?.([{ scale: 1.9 }, { scale: 1 }], { duration: 340, easing: 'cubic-bezier(.2,1.7,.4,1)' }); e.n = f.n; } const dy = scene.dyes[f.seat]; if (e.dy !== dy) { e.dy = dy; e.style.setProperty('--dye', DYES[dy].hex); } e.classList.toggle('tied', !!f.tied); e.style.opacity = f.u.uFold.value > 0.6 ? 1 : 0;
      if (f.lost) { const l = f.lost; f.lost = null; const k = el('em', 'lost', l.n ? '-' + l.n : 'Aguanta'); scene.project(p.x, 0.9, p.z, o); k.style.left = o.x + 'px'; k.style.top = o.y + 'px'; root.append(k); setTimeout(() => k.remove(), 850); } }
    for (const [id, e] of this.nums) if (!seen.has(id)) { e.remove(); this.nums.delete(id); }
    for (const [i, e] of (this.tags || new Map())) { const s = scene.sides?.[i], low = scene.res.h < 500; if (s === undefined) continue; // en un móvil tumbado las etiquetas se apartan de la mesa y del reloj
      const a = s * Math.PI / 2, m = scene.mySide * Math.PI / 2, side = Math.abs(Math.sin(a - m)) > 0.5 && scene.res.h > scene.res.w, R = side ? 2.1 : 3.35, U = side ? 3.2 : 0; // en vertical, los de los lados suben a la esquina para no tapar la mesa
      scene.project(-Math.sin(a) * R + Math.sin(m) * U, 0.1, Math.cos(a) * R - Math.cos(m) * U, o); e.style.transform = `translate(${Math.max(50, Math.min(scene.res.w - 50, o.x)).toFixed(1)}px,${Math.max(low ? 48 : 18, o.y).toFixed(1)}px) translate(${low && Math.abs(Math.sin(a - m)) > 0.5 ? (o.x < scene.res.w / 2 ? -80 : -20) : -50}%,-50%)`; }
  }
  seatTags(v, on) { const root = $('labels'); this.tags ||= new Map(); const want = on ? v.seats.map((s, i) => i).filter(i => i !== v.me) : []; for (const [i, e] of this.tags) if (!want.includes(i)) { e.remove(); this.tags.delete(i); } for (const i of want) { let e = this.tags.get(i); if (!e) { e = el('span', 'tag'); root.append(e); this.tags.set(i, e); } const s = v.seats[i]; e.dataset.id = s.id; e.textContent = s.name; e.style.setProperty('--dye', DYES[s.c].hex); } }
  say(seatId, k) { const t = [...(this.tags?.values() || [])].find(e => +e.dataset.id === seatId), b = el('span', 'say', this.faces[k]); if (t) t.append(b); else { b.classList.add('mine'); $('hud').append(b); } setTimeout(() => b.remove(), 2200); }
  info(card, dye, extra) { const box = $('info'); if (card === null) { box.hidden = true; return; } const key = card + '-' + dye + extra; box.hidden = false; if (box.key === key) return; box.key = key; const c = CARDS[card]; box.replaceChildren(el('strong', '', c.n), el('p', '', (c.tr ? TRAITS[c.tr][0] + ': ' : '') + longOf(c))); if (extra) box.append(el('small', '', extra)); }
  deckPick(root, sel, dye, fn, big) { const emblem = ['grulla', 'oso', 'zorro']; root.replaceChildren(...DECKS.map((d, i) => { const b = el('button', 'deck d' + i + (i === sel ? ' on' : '')); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === sel); b.append(this.art(CARDS.findIndex(c => c.id === emblem[i]), dye)); const t = el('span'); t.append(el('strong', '', d.n), el('small', '', big ? d.x : d.d)); b.append(t); b.onclick = () => fn(i); return b; })); }
}
