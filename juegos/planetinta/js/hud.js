// Todo lo que se ve encima del planeta. Los nombres ajenos entran siempre con textContent.
import * as T from 'three';
import { PAINT, SKIN, INK, R } from './look.js';
import { sphere, FL, EMOTES } from './match.js';
import { after, TILE } from './worlds.js';
import { cross, dot } from './sphere.js';
export const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
const KEYS = [[['A', 'D'], 'girar'], [['Mouse'], 'también gira'], [['Espacio'], 'embestir'], [['S'], 'frenar'], [['1', '4'], 'gestos'], [['Esc'], 'pausa']];
const WAY = { lazo: 'encerró a', embestida: 'atropelló a', bomba: 'reventó a', choque: 'chocó con' };
const pct = (m, n, d = 0) => (n / m.world.total * 100).toFixed(d).replace('.', ',') + '%';
const FACES = { win: ['\\(^o^)/', '(^_^)v', 'ヽ(´▽`)/', '(*^o^*)'], mid: ['(^_~)b', '(•_•)', '(¬_¬)'], low: ['(T_T)', '(>_<)', '(x_x)', '(._.)'] }, pick = l => l[Math.floor(Math.random() * l.length)];

export class Hud {
  constructor() { this.tags = new Map(); this.blobs = []; this.sp = $('splash').getContext('2d'); this.mp = $('map').getContext('2d'); this.v = new T.Vector3(); this.rows = []; this.full = true; }
  size() { const c = $('splash'); c.width = innerWidth / 2; c.height = innerHeight / 2; }
  color(c) { const s = document.documentElement.style; s.setProperty('--mine', PAINT[c].hex); s.setProperty('--on', PAINT[c].on); }
  colors(cur, pickC) {
    $('colors').replaceChildren(...PAINT.map((p, i) => { const b = el('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === cur); b.setAttribute('aria-label', p.name); b.title = p.name; b.onclick = () => { pickC(i); $('colors').children[i].focus({ preventScroll: true }); };
      b.innerHTML = `<svg viewBox="0 0 40 46"><path fill="${p.hex}" d="M21 1c5 9 16 15 16 27a17 17 0 0 1-34 0C3 17 16 12 21 1z"/><path fill="#fff" opacity=".45" d="M9 28c0-5 3-8 6-10-1 5-3 8-3 13-1 3-3 0-3-3z"/><g class="eyes"><circle cx="15" cy="25" r="5.4" fill="#fff"/><circle cx="26" cy="25" r="5.4" fill="#fff"/><circle cx="16.2" cy="25.6" r="2.8" fill="${INK}"/><circle cx="25" cy="25.6" r="2.8" fill="${INK}"/></g></svg>`; return b; }));
  }
  keys() { for (const id of ['legend', 'howKeys', 'setKeys']) $(id).replaceChildren(...KEYS.map(([k, t]) => { const li = el('li'); k.forEach((x, i) => { if (i && t === 'gestos') li.append('a '); li.append(el('kbd', x)); }); li.append(' ' + t); return li; })); }
  faces(send) { const box = $('faces'); box.replaceChildren(...EMOTES.map((t, i) => { const b = el('button', t, 'pill'); b.onclick = () => { box.hidden = true; send(i); }; return b; })); $('bEmo').onclick = () => { box.hidden = !box.hidden; }; }
  veil(id) { $('veil').hidden = !id; for (const c of $('veil').children) c.hidden = c.id !== id; if (id) ($(id).querySelector('.main') || $(id).querySelector('.pill'))?.focus({ preventScroll: true }); else document.activeElement?.blur?.(); }
  toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), 3800); }
  room(code) { $('chip').hidden = !code; $('chipCode').textContent = code || ''; }
  tip(t) { $('tip').textContent = t; if (t) this.planet(null); }
  // Presentación del planeta en la salida: nombre y regla
  planet(w) { const b = $('world'); clearTimeout(this.wt); if (!w) { b.replaceChildren(); return; } b.replaceChildren(el('strong', w.name), el('p', w.rule)); this.wt = setTimeout(() => b.firstChild?.classList.add('off'), 2000); }
  // Lazo cerrado: la cifra sube al compás de la escalera de notas
  tally(n, small, time) { this.pop('+0', small); const s = $('pop').firstChild; s.classList.add('num'); s.style.animationDuration = time + 1.15 + 's'; s.style.setProperty('--size', 0.8 + Math.min(0.65, n / 150)); this.sum = { n, time, t: 0, text: s.firstChild }; }
  // Etiqueta sobre la zona que puedes ganar
  bet(dir, n, k, cam) {
    const b = this.betE ||= $('labels').appendChild(el('em')); if (!dir) { b.style.opacity = 0; return; } this.v.set(dir[0], dir[1], dir[2]).multiplyScalar(R + 0.7).project(cam);
    const t = '+' + n; if (b.textContent !== t) b.textContent = t; b.style.opacity = this.v.z < 1 ? Math.min(1, 0.35 + k) : 0; const W = innerWidth, H = innerHeight, lim = (v, a, z) => Math.max(a, Math.min(z, v)), slim = W < 600, y = lim((1 - this.v.y) / 2 * H, H * 0.34, H - (slim ? 225 : 40)), low = !slim && y > H - 220, x = lim((this.v.x + 1) / 2 * W, low ? Math.min(230, W * 0.36) : 60, W - (low ? Math.min(210, W * 0.4) : 60)); // sin meterse bajo el mapa ni el botón
    b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${(0.6 + Math.min(0.7, n / 110) + k * 0.35).toFixed(3)})`;
  }
  legend() { const l = $('legend'); l.classList.remove('off'); clearTimeout(this.lt); this.lt = setTimeout(() => l.classList.add('off'), 14000); }
  clear() { for (const e of this.tags.values()) e.box.remove(); this.tags.clear(); $('feed').replaceChildren(); $('powers').replaceChildren(); this.pw = 0; this.blobs = []; this.clearLive(); }
  clearLive() { this.sum = null; this.bet(null); this.blobs = []; $('feed').replaceChildren(); $('pop').replaceChildren(); $('count').replaceChildren(); }
  count(n) { $('count').replaceChildren(el('span', n)); $('pop').replaceChildren(); clearTimeout(this.ct); this.ct = setTimeout(() => $('count').replaceChildren(), 950); }
  pop(big, small) { this.sum = null; const s = el('span', big); if (/\d/.test(big)) s.className = 'num'; if (small) s.append(el('small', small)); $('pop').style.fontSize = ''; $('pop').replaceChildren(s); }
  word(big, small) { this.pop(big, small); $('pop').style.fontSize = 'clamp(40px, 5.4vw, 74px)'; }
  feed(a, b, how) { const p = el('p'), n = (x) => { const e = el('b', x.name); e.style.setProperty('--k', PAINT[x.c].hex); return e; }; p.append(n(a), ` ${WAY[how] || 'salpicó a'} `, n(b)); $('feed').prepend(p); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => (p.style.opacity = 0), 4200); setTimeout(() => p.remove(), 4700); }
  dash(k) { const d = $('dash'); d.style.setProperty('--fill', k); const f = k >= 1; if (f !== this.full) { this.full = f; d.classList.toggle('ready', f); } else if (f) d.classList.add('ready'); }
  noDash() { const d = $('dash'); d.classList.remove('no'); void d.offsetWidth; d.classList.add('no'); }
  powers(fl) { const k = fl & 28; if (k === this.pw) return; this.pw = k; $('powers').replaceChildren(...[[FL.wide, 'Brocha'], [FL.turbo, 'Turbo'], [FL.shield, 'Escudo']].filter(([b]) => k & b).map(([, t]) => el('p', t))); }

  board(m) {
    const s = Math.max(0, Math.ceil(m.left)), c = $('clock'), hot = m.phase === 'play' && s <= 10, txt = m.phase === 'play' ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : m.phase === 'ready' ? '2:00' : '0:00'; if (c.textContent !== txt) c.textContent = txt; c.classList.toggle('hot', hot);
    const r = m.ranking(), tube = $('tube'), list = $('rank'), byC = [...r].sort((a, b) => (b.id === m.id) - (a.id === m.id) || a.c - b.c);
    while (tube.children.length < byC.length) tube.append(el('i')); while (tube.children.length > byC.length) tube.lastChild.remove();
    byC.forEach((p, i) => { const e = tube.children[i], n = m.count[p.c + 1]; e.style.width = n / m.world.total * 100 + '%'; e.style.background = PAINT[p.c].hex; e.style.color = PAINT[p.c].on; const t = p.id === m.id && n > 180 ? pct(m, n) : ''; if (e.textContent !== t) e.textContent = t; });
    while (list.children.length < r.length) { const li = el('li'); li.append(el('b'), el('i'), el('span')); list.append(li); } while (list.children.length > r.length) list.lastChild.remove();
    r.forEach((p, i) => { const li = list.children[i]; li.className = p.id === m.id ? 'me' : ''; li.style.setProperty('--k', PAINT[p.c].hex); const a = pct(m, m.count[p.c + 1]); if (li.children[0].textContent !== a) li.children[0].textContent = a; if (li.children[2].textContent !== p.name) li.children[2].textContent = p.name; });
  }

  // Mapa: el planeta entero desplegado en un disco, contigo en el centro y tu rumbo hacia arriba
  map(m, o, p, vis) {
    const g = this.mp, S = 160, k = 72, r = cross(o.f, p), up = cross(p, r), at = d => { const z = Math.sqrt(2 / (1.0001 + dot(d, p))); return [S + dot(d, r) * z * k, S - dot(d, up) * z * k]; }; g.clearRect(0, 0, 320, 320);
    const lots = Array.from({ length: 9 }, () => []); for (let i = 0; i < sphere.n; i++) lots[vis[i]].push(i);
    lots.forEach((l, c) => { const kind = m.world.kind, bare = SKIN[m.world.id]; g.fillStyle = c ? PAINT[c - 1].hex : bare.map; for (const i of l) { if (!c) g.fillStyle = kind[i] === TILE.hole ? bare.deep : kind[i] === TILE.gold ? '#e3a51f' : bare.map; const [x, y] = at(sphere.dirs[i]); const q = Math.hypot(x - S, y - S) > 118 ? 6 : 4; g.fillRect(x - q, y - q, q * 2, q * 2); } });
    for (const it of m.items) { const [x, y] = at(sphere.dirs[it[2]]); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
    for (const q of m.players.values()) { if (q.id === m.id || q.fl & FL.splat) continue; const [x, y] = at(q.p); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fillStyle = PAINT[q.c].hex; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fffaf0'; g.stroke(); }
    if (m.me) { g.beginPath(); g.moveTo(S, S - 17); g.quadraticCurveTo(S + 14, S + 2, S + 10, S + 9); g.arc(S, S + 5, 10.5, 0.4, 2.74); g.quadraticCurveTo(S - 14, S + 2, S, S - 17); g.fillStyle = PAINT[m.me.c].hex; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
  }

  tag(id) { let t = this.tags.get(id); if (!t) { const box = el('div'); t = { box, name: el('span') }; box.append(t.name); $('labels').append(box); this.tags.set(id, t); } return t; }
  unlabel(id) { this.tags.get(id)?.box.remove(); this.tags.delete(id); }
  emote(id, text) { const t = this.tag(id); t.q?.remove(); t.q = el('q', text); t.box.append(t.q); clearTimeout(t.to); const q = t.q; t.to = setTimeout(() => q.remove(), 1700); }
  emoteOff(id) { this.tags.get(id)?.q?.remove(); }
  labels(m, cam) {
    const lead = m.ranking()[0];
    for (const p of m.players.values()) {
      const t = this.tag(p.id), h = R + (m.phase === 'end' ? 2.6 : 2); this.v.set(p.p[0] * h, p.p[1] * h, p.p[2] * h); const seen = this.v.dot(cam.position) / h > R * 0.92; this.v.project(cam);
      const on = seen && this.v.z < 1 && Math.abs(this.v.x) < 1.1 && !(m.phase === 'end' && p === lead); t.box.style.display = on ? '' : 'none'; if (!on) continue;
      if (t.name.textContent !== p.name) t.name.textContent = p.name; t.name.style.visibility = p.id === m.id && m.phase !== 'end' ? 'hidden' : ''; t.box.style.transform = `translate(${((this.v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - this.v.y) / 2 * innerHeight).toFixed(1)}px)`;
    }
  }

  splash(color) { const w = innerWidth / 2, h = innerHeight / 2, u = Math.min(w, h); this.blobs = Array.from({ length: 15 }, () => { const a = Math.random() * 6.28, d = 0.55 + Math.random() * 0.6; return { x: w / 2 + Math.cos(a) * w * 0.5 * d, y: h / 2 + Math.sin(a) * h * 0.5 * d, r: u * (0.05 + Math.random() * 0.13), v: 6 + Math.random() * 34, y0: 0, color, t: 0, s: Array.from({ length: 11 }, () => 0.72 + Math.random() * 0.55) }; }); }
  draw(dt) {
    if (this.sum) { const s = this.sum; s.t += dt; const k = Math.min(1, s.t / s.time), v = '+' + Math.round(s.n * k); if (s.text.data !== v) s.text.data = v; if (k >= 1) this.sum = null; }
    const g = this.sp; if (!this.blobs.length) { if (this.drawn) { g.clearRect(0, 0, 9999, 9999); this.drawn = false; } return; } this.drawn = true; g.clearRect(0, 0, 9999, 9999);
    for (const b of this.blobs) { b.t += dt; b.y0 += b.v * dt * Math.min(1, b.t); g.globalAlpha = Math.max(0, Math.min(1, (2.5 - b.t) * 1.6)); g.fillStyle = b.color; const k = Math.min(1, b.t * 9), r = b.r * k; g.beginPath(); const n = b.s.length, pt = i => { const a = i / n * 6.2832, q = r * b.s[i % n]; return [b.x + Math.cos(a) * q, b.y + Math.sin(a) * q]; }; for (let i = 0; i <= n; i++) { const [x, y] = pt(i), [X, Y] = pt(i + 1); i ? g.quadraticCurveTo(x, y, (x + X) / 2, (y + Y) / 2) : g.moveTo((x + X) / 2, (y + Y) / 2); } g.fill();
      g.beginPath(); g.roundRect(b.x - r * 0.16, b.y, r * 0.32, r + b.y0, r * 0.16); g.arc(b.x, b.y + r + b.y0, r * 0.22, 0, 7); g.fill(); g.globalAlpha *= 0.4; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(b.x - r * 0.3, b.y - r * 0.4, r * 0.24, r * 0.12, -0.6, 0, 7); g.fill(); }
    g.globalAlpha = 1; this.blobs = this.blobs.filter(b => b.t < 2.5);
  }

  result(r, k, m) {
    const me = r[k]; $('face').textContent = pick(k === 0 ? FACES.win : k < r.length / 2 ? FACES.mid : FACES.low);
    $('verdict').textContent = k === 0 ? 'El planeta es tuyo' : k === 1 && m.count[r[0].c + 1] - m.count[me.c + 1] < 80 ? 'Por un brochazo' : k < r.length / 2 ? 'Buena mancha' : 'Te taparon entera';
    $('board').replaceChildren(...r.map((p, i) => { const li = el('li', undefined, p.id === m.id ? 'me' : ''); li.style.setProperty('--k', PAINT[p.c].hex); li.style.setProperty('--w', m.count[p.c + 1] / Math.max(1, m.count[r[0].c + 1]) * 100 + '%'); li.style.animationDelay = i * 0.07 + 's'; li.append(el('i'), el('span', p.name), el('b', pct(m, m.count[p.c + 1], 1))); return li; }));
    $('stats').textContent = me ? `Tu mejor lazo: +${me.best}. ${me.hits === 0 ? 'Esta vez no salpicaste a nadie.' : me.hits === 1 ? 'Salpicaste a un rival.' : `Salpicaste ${me.hits} veces.`}` : ''; $('bAgain').disabled = false; this.votes = ''; $('result').hidden = false;
    clearInterval(this.ri); const f = () => { if ($('result').hidden) return clearInterval(this.ri); $('again').textContent = `Siguiente parada: ${after(m.world).name}, en ${Math.max(0, Math.ceil(m.left))} s${this.votes || ''}`; }; f(); this.ri = setInterval(f, 250);
  }
}
