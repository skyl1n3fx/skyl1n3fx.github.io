// Todo lo que se escribe encima de la escena. Los nombres entran siempre por textContent.
import { COLORS } from './people.js';
export const $ = id => document.getElementById(id);
const el = (t, x, c) => { const e = document.createElement(t); if (x !== undefined) e.textContent = x; if (c) e.className = c; return e; };
const S = p => `<svg viewBox="0 0 40 40" fill="#f8e8c4" stroke="#2a1a14" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${p}</svg>`;
const IC = {
  m: S('<path d="M10 33c-5-9-2-17 10-18 12 1 15 9 10 18z"/><path d="M29 20c7-2 7 9 1 10M11 22c-5 0-3-6-7-7" fill="none" stroke="#f8e8c4" stroke-width="3.500"/><path d="M14 15c1-4 11-4 12 0z" fill="#f2ae3d"/><circle cx="16.500" cy="24" r="2" fill="#2a1a14"/><circle cx="23.500" cy="24" r="2" fill="#2a1a14"/>'),
  f: S('<path d="M13 19v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#f8e8c4" stroke-width="4"/><rect x="9" y="18" width="22" height="16" rx="4" fill="#f2ae3d"/><path d="M20 24v5" stroke-width="3.500"/>'),
  k: S('<path d="M20 5c8 0 9 7 9 13 0 5 4 7 4 10H7c0-3 4-5 4-10 0-6 1-13 9-13z" fill="#f2ae3d"/><path d="M16 32a4 4 0 0 0 8 0z"/><path d="M4 12c-2 3-2 7 0 10M36 12c2 3 2 7 0 10" fill="none" stroke="#f8e8c4" stroke-width="3"/>'),
  y: S('<path d="M5 31c-3-7 0-12 7-12s10 5 7 12z" opacity=".65"/><path d="M19 32c-4-10 0-16 9-16s12 6 8 16z" fill="#f2ae3d"/><circle cx="25" cy="24" r="1.600" fill="#2a1a14"/><circle cx="31" cy="24" r="1.600" fill="#2a1a14"/>'),
  d: S('<circle cx="24" cy="21" r="12" fill="#f2ae3d"/><path d="M24 15a6 6 0 1 1-6 6" fill="none"/><path d="M3 14h8M2 21h7M4 28h7" stroke="#f8e8c4" stroke-width="3"/>'),
  r: S('<path d="M31 14a13 13 0 1 0 2 9" fill="none" stroke="#f8e8c4" stroke-width="4"/><path d="M33 6v10H23z" fill="#f2ae3d"/>'),
  salto: S('<path d="M20 4l11 13h-6v10H15V17H9z" fill="#f2ae3d"/><path d="M9 34h22" stroke="#f8e8c4" stroke-width="3.500"/>'),
  v: S('<path d="M4 25l17-9 3 6-17 8z" fill="#f2ae3d"/><path d="M20 13l13-6c4 7 4 15 1 22l-11-5z"/><path d="M36 13c2 4 2 7 1 11" fill="none" stroke="#f8e8c4" stroke-width="3"/>'),
  l: S('<path d="M4 17h10l6-4v14l-6-4H4z" fill="#f2ae3d"/><path d="M25 14l10-7M26 20h11M25 26l10 7" stroke="#ffe08a" stroke-width="3.500"/>'),
};
const DUE = [['m', 'Convertirte', 'Clic'], ['f', 'Quieto', 'F'], ['k', 'Travesura', 'E'], ['y', 'Señuelo', 'C'], ['d', 'Rodar', 'Mayús'], ['r', 'Girar', 'Q R'], ['salto', 'Saltar', 'Espacio', 1]], GUA = [['v', 'Aspirar', 'Clic'], ['l', 'Destello', 'E'], ['salto', 'Saltar', 'Espacio', 1]];
export class Hud {
  constructor(on, hold) { this.on = on; this.hold = hold; this.pool = [...Array(9)].map(() => { const p = el('p'); p.hidden = true; $('nombres').append(p); return p; }); this.role = null; this.tw = 0; this.tm = null; }
  actions(role) {
    if (this.role === role) return; this.role = role; const box = $('acciones'); box.textContent = ''; this.act = {};
    for (const [k, n, key, tac] of role === 'g' ? GUA : role === 'd' ? DUE : []) { const b = el('button', undefined, tac ? 'tac' : ''); b.type = 'button'; b.tabIndex = -1; b.innerHTML = IC[k]; b.append(el('span', n), el('kbd', key), el('em')); b.setAttribute('aria-label', n); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (k === 'v') this.hold(true); this.on(k === 'l' ? 'e' : k === 'k' ? 'e' : k); }); for (const q of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(q, () => k === 'v' && this.hold(false)); box.append(b); this.act[k] = b; }
  }
  state(k, { cd = 0, n, off, on } = {}) { const b = this.act?.[k]; if (!b) return; b.classList.toggle('no', cd > 0 || !!off); b.classList.toggle('si', !!on); const e = b.children[3], s = cd > 0 ? String(Math.ceil(cd)) : n !== undefined ? String(n) : ''; if (e.textContent !== s) e.textContent = s; }
  press(k) { const b = this.act?.[k]; if (!b) return; b.classList.add('pum'); setTimeout(() => b.classList.remove('pum'), 110); }
  label(k, t) { const s = this.act?.[k]?.children[1]; if (s && s.textContent !== t) s.textContent = t; }
  clock(left, total) { const s = Math.max(0, Math.ceil(left)), t = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if ($('tiempo').textContent !== t) $('tiempo').textContent = t; const k = Math.max(0, Math.min(.9999, left / (total || 1))), a = k * 6.283; $('tajada').setAttribute('d', `M60 78V38A40 40 0 ${a > 3.1416 ? 1 : 0} 1 ${(60 + Math.sin(a) * 40).toFixed(1)} ${(78 - Math.cos(a) * 40).toFixed(1)}Z`); $('reloj').classList.toggle('prisa', left <= 10 && total > 11); }
  phase(t) { if ($('fase').textContent !== t) $('fase').textContent = t; }
  tip(parts) { const c = $('consejo'), id = parts ? JSON.stringify(parts) : ''; if (this.tid === id) return; this.tid = id; c.textContent = ''; for (const p of parts || []) c.append(Array.isArray(p) ? el('kbd', p[0]) : p); }
  word(a, b = '') { const w = $('aviso'); w.children[0].textContent = a; w.children[1].textContent = b; w.classList.remove('ya'); void w.offsetWidth; w.classList.add('ya'); }
  gain(n, t) { const p = el('p', n); if (t) p.append(el('small', t)); $('gana').append(p); setTimeout(() => p.remove(), 1500); while ($('gana').children.length > 3) $('gana').firstChild.remove(); }
  points(n) { const b = $('puntos').firstElementChild, s = String(Math.round(n)); if (b.textContent === s) return; if (n - this.pts > 8) { const q = $('puntos'); q.classList.remove('pum'); void q.offsetWidth; q.classList.add('pum'); } this.pts = n; b.textContent = s; }
  target(key, t) { const o = $('objetivo'); o.classList.toggle('si', !!t); $('mira').classList.toggle('si', !!t); if (t) { if (o.children[1].textContent !== t) o.children[1].textContent = t; if (o.children[0].textContent !== key) o.children[0].textContent = key; } }
  pull(k) { const m = $('mira'), v = k > .02 ? Math.min(1, k).toFixed(2) : ''; if (this.pk === v) return; this.pk = v; m.classList.toggle('tira', !!v); m.style.setProperty('--k', v || 0); }
  vital(name, k, bad) { const v = $('vital'); v.classList.toggle('no', k === null); if (k === null) return; if (v.children[0].textContent !== name) v.children[0].textContent = name; v.children[1].firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`; v.classList.toggle('mal', !!bad); }
  team(list, me) { const id = JSON.stringify([list, me]); if (id === this.teamId) return; this.teamId = id; const o = $('equipo'); o.textContent = ''; for (const p of list) { const l = el('li', undefined, (p.id === me ? 'yo ' : '') + (p.jar ? 'frasco' : '')), i = el('i'); i.style.background = COLORS[p.c]; l.append(i, el('span', p.name)); if (p.jar) l.append(el('em', 'en el frasco')); else if (p.pts !== undefined) l.append(el('em', String(p.pts))); o.append(l); } }
  names(list, cam, w, h) { // etiquetas flotantes: { x, y, z, t, e }
    let n = 0; const put = []; for (const o of list) { if (n > 8) break; const e = cam.matrixWorldInverse.elements, x = e[0] * o.x + e[4] * o.y + e[8] * o.z + e[12], y = e[1] * o.x + e[5] * o.y + e[9] * o.z + e[13], z = e[2] * o.x + e[6] * o.y + e[10] * o.z + e[14]; if (z > -.4) continue; const P = cam.projectionMatrix.elements, sx = (P[0] * x + P[8] * z) / -z, sy = (P[5] * y + P[9] * z) / -z; if (Math.abs(sx) > 1.05 || Math.abs(sy) > 1.05) continue; const px = (sx * .5 + .5) * w; let py = (-sy * .5 + .5) * h; for (let k = 0; k < put.length; k++) if (Math.abs(put[k][0] - px) < 64 && Math.abs(put[k][1] - py) < 19) { py = put[k][1] - 20; k = -1; } put.push([px, py]); const p = this.pool[n++]; p.className = o.me ? 'yo' : ''; const id = o.t + '|' + (o.e || ''); if (p.id_ !== id) { p.id_ = id; p.textContent = ''; if (o.e) p.append(el('b', o.e)); p.append(o.t); } p.hidden = false; p.style.opacity = Math.max(.25, Math.min(1, 1.5 + z * .11)); p.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`; } for (; n < 9; n++) this.pool[n].hidden = true;
  }
  fear(k, got) { const m = $('miedo'); m.style.opacity = k.toFixed(2); m.classList.toggle('pilla', !!got); }
  curtain(a, b = '', ms = 1500) { const t = $('telon'); clearTimeout(this.ct); $('t-tit').textContent = a; $('t-sub').textContent = b; t.classList.add('cerrado'); this.ct = setTimeout(() => t.classList.remove('cerrado'), ms); }
  open() { clearTimeout(this.ct); $('telon').classList.remove('cerrado'); }
  result(r) { $('f-kao').textContent = r.kao; $('f-tit').textContent = r.title; $('f-sub').textContent = r.sub; const o = $('f-lista'); o.textContent = ''; for (const p of r.list) { const l = el('li', undefined, p.me ? 'yo' : ''), i = el('i'); i.style.background = COLORS[p.c]; l.append(i, el('span', p.name), el('em', p.note), el('b', String(p.pts))); o.append(l); } $('final').hidden = false; }
  clear() { this.tip(null); this.target('', ''); this.vital('', null); this.fear(0); $('final').hidden = true; $('gana').textContent = ''; for (const p of this.pool) p.hidden = true; this.teamId = ''; $('aviso').classList.remove('ya'); }
}
export { el };
