// La mesa de dibujo: hoja, útiles, pegatinas de piezas que se arrastran, tintero y la criatura viva de prueba al lado.
import { W, H, SCALE, TOOLS, COLORS, COLOR_NAMES, PARTS, SAMPLES, LIM, cleanDoodle, costOf, strokeCost, lenOf, hasBody, rigOf, marks, closed, inventDoodle } from './doodle.js';
import { paper, PAPER, INK, RED, PENCIL, PEN, curve, stroke, fill, toolStyle, hatch, line, oval, text, wax } from './ink.js';
import { drawCritter, still, part, thumb, poseOf } from './draw.js';
import { Desfile } from './trials.js';
import { scratch, play } from './audio.js';
const $ = s => document.querySelector(s), el = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; p?.append(e); return e; };
const CATS = { cara: 'Cara', patas: 'Patas', armas: 'Armas', extras: 'Extras' };

// Quita puntos que no cambian la figura (Ramer-Douglas-Peucker)
function simplify(p, eps) { const n = p.length / 2; if (n < 3) return p; const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [[0, n - 1]]; while (st.length) { const [a, b] = st.pop(); let m = 0, k = 0; const ax = p[a * 2], ay = p[a * 2 + 1], dx = p[b * 2] - ax, dy = p[b * 2 + 1] - ay, l = Math.hypot(dx, dy); for (let i = a + 1; i < b; i++) { const d = l < 1 ? Math.hypot(p[i * 2] - ax, p[i * 2 + 1] - ay) : Math.abs((p[i * 2] - ax) * dy - (p[i * 2 + 1] - ay) * dx) / l; if (d > m) { m = d; k = i; } } if (m > eps) { keep[k] = 1; st.push([a, k], [k, b]); } } const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(p[i * 2], p[i * 2 + 1]); return o; }

export class Editor {
  constructor({ onchange }) {
    this.onchange = onchange; this.d = { s: [], p: [] }; this.ink = 80; this.tool = 2; this.color = 3; this.hist = []; this.cur = null; this.drag = null; this.rubId = null; this.rig = null; this.t = 0; this.pop = 0; this.active = false;
    this.pad = $('#pad'); this.g = this.pad.getContext('2d'); this.live = $('#live'); this.lg = this.live.getContext('2d'); this.build(); this.bind();
  }
  build() {
    const tools = $('#tools'), ic = ['boli', 'rotu', 'cera', 'goma']; [...TOOLS.map(t => t.n), 'Borrar'].forEach((n, i) => { const b = el('button', 'tool', tools); b.dataset.i = i; b.title = b.ariaLabel = n; const c = el('canvas', '', b); el('span', '', b).textContent = n; c.width = c.height = 96; const g = c.getContext('2d'); g.scale(1.5, 1.5); this.toolIcon(g, ic[i]); b.onclick = () => { this.tool = i; play('ui'); this.marks(); }; });
    const cols = $('#colors'); COLORS.forEach((c, i) => { const b = el('button', 'color', cols); b.title = b.ariaLabel = COLOR_NAMES[i]; b.dataset.i = i; b.style.setProperty('--c', c); const v = el('canvas', '', b); v.width = 40; v.height = 88; const g = v.getContext('2d'); g.scale(2, 2); g.beginPath(); g.moveTo(4, 44); g.lineTo(4, 14); g.lineTo(8, 3); g.lineTo(12, 3); g.lineTo(16, 14); g.lineTo(16, 44); g.closePath(); fill(g, PAPER); fill(g, wax(c)); stroke(g, INK, 1.8); line(g, 4, 24, 16, 24, { w: 1.4, amp: 0.2 }); b.onclick = () => { this.color = i; if (this.tool === 3) this.tool = 2; play('ui'); this.marks(); }; });
    const box = $('#parts'); for (const cat in CATS) { const s = el('div', 'cat', box); el('h3', '', s).textContent = CATS[cat]; const r = el('div', 'grid', s); PARTS.forEach((p, i) => { if (p.cat !== cat) return; const b = el('button', 'piece', r); b.dataset.i = i; b.title = b.ariaLabel = `${p.n}, ${p.cost} de tinta`; const c = el('canvas', '', b); c.width = 128; c.height = 104; const g = c.getContext('2d'); g.scale(2, 2); const s = { armas: 0.92, patas: 0.92, cara: 1.35, extras: 0.85 }[cat] * (p.k === 'zanca' ? 0.75 : 1); part(g, i, p.k === 'alas' ? 38 : cat === 'armas' ? 16 : 32, p.k === 'alas' ? 26 : p.k === 'gorro' ? 34 : p.k === 'regla' ? 40 : 27, 0, 1, undefined, s); el('i', '', b).textContent = p.cost; b.addEventListener('pointerdown', e => this.grab(e, i)); b.addEventListener('click', e => e.detail === 0 && this.auto(i)); }); }
    const sm = $('#samples'); this.fillSamples = own => { sm.textContent = ''; const add = (d, n) => { const b = el('button', 'sample', sm); const c = el('canvas', '', b); c.width = 120; c.height = 96; el('span', '', b).textContent = n; b.onclick = () => { this.push(); this.d = structuredClone(cleanDoodle(d, this.ink) || d); $('#dSamples').hidden = true; $('#veil').hidden = true; play('stick'); this.changed(true); }; requestAnimationFrame(() => thumb(c, d, { pad: 6 })); }; own.slice(0, 8).forEach((d, i) => add(d, i ? 'tuyo' : 'el último')); SAMPLES.forEach(s => add(s.d, s.n)); add(inventDoodle(Math.random() * 1e9 | 0, this.ink), 'sorpresa'); };
    $('#undo').onclick = () => this.undo(); $('#clear').onclick = () => { if (!this.d.s.length && !this.d.p.length) return; this.push(); this.d = { s: [], p: [] }; play('rip'); this.changed(); };
    this.world = null; this.marks();
  }
  toolIcon(g, k) { g.save(); g.translate(32, 32); g.rotate(-0.8); const body = (c, tip, w) => { g.beginPath(); g.rect(-6, -w, 30, w * 2); fill(g, PAPER); fill(g, wax(c)); stroke(g, INK, 2); g.beginPath(); g.moveTo(-6, -w); g.lineTo(-18, -1.6); g.lineTo(-18, 1.6); g.lineTo(-6, w); g.closePath(); fill(g, tip); stroke(g, INK, 2); }; if (k === 'boli') body(PEN, '#dfe5ec', 4); else if (k === 'rotu') body(COLORS[6], INK, 6.5); else if (k === 'cera') { body(COLORS[3], wax(COLORS[3]), 8); line(g, 4, -8, 4, 8, { w: 1.8 }); line(g, 14, -8, 14, 8, { w: 1.8 }); } else { g.beginPath(); g.roundRect(-18, -10, 38, 20, 5); fill(g, PAPER); fill(g, wax('#ea7f8f')); stroke(g, INK, 2.2); g.beginPath(); g.rect(4, -10, 12, 20); fill(g, wax(COLORS[1])); stroke(g, INK, 1.8); } g.restore(); }
  marks() { document.querySelectorAll('.tool').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === this.tool)); document.querySelectorAll('.color').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === this.color)); const l = this.left(); document.querySelectorAll('.piece').forEach(b => { const p = PARTS[b.dataset.i], n = this.d.p.filter(q => q[0] === +b.dataset.i).length, legs = p.cat === 'patas' && this.d.p.filter(q => PARTS[q[0]].cat === 'patas').length >= 6; b.classList.toggle('off', p.cost > l || n >= p.max || legs); }); }
  left() { return this.ink - costOf(this.d); }
  open(d, ink, blank) { this.active = true; this.ink = ink; this.hist = []; this.cur = this.drag = null; this.d = blank || !d ? { s: [], p: [] } : structuredClone(d); this.changed(false, true); }
  close() { this.active = false; this.drop(null); this.cur = null; this.rubId = null; this.rubbed = false; scratch(0); }
  push() { this.hist.push(JSON.stringify(this.d)); if (this.hist.length > 40) this.hist.shift(); }
  undo() { const h = this.hist.pop(); if (!h) return play('no'); this.d = JSON.parse(h); play('erase'); this.changed(); }
  valid() { return hasBody(this.d); }

  changed(big, quiet) {
    const ok = hasBody(this.d), first = ok && !this.rig; this.rig = ok ? rigOf(this.d) : null; this.marks();
    if (this.rig) { const old = this.world?.cs.get(0); this.world = new Desfile({ seed: 1, list: [{ id: 0, rig: this.rig, bot: false }] }); const c = this.world.cs.get(0); this.world.frozen = false; this.world.pace = q => { if (q.x > 105 && q.face > 0 || q.x < -105 && q.face < 0) q.flip(); return q.face * this.rig.speed * 0.55; }; this.world.boxes.length = 0; c.put(old ? old.x : 0, old && !first ? Math.min(old.y, -this.rig.bottom - this.rig.clear) : -150); if (old && old.face < 0) c.flip(); c.squish(first ? 300 : 150); this.pop = 1; if ((first || big) && !quiet) play('live'); } else this.world = null;
    const m = this.rig && marks(this.rig); for (const k of ['peso', 'velocidad', 'salto', 'golpe']) { const n = m ? Math.max(1, Math.min(5, Math.round(m[k] * 4.4 + 0.8))) : 0, e = $('#n-' + k); if (+e.dataset.n !== n) { e.dataset.n = n; [...e.children].forEach((x, i) => x.classList.toggle('on', i < n)); } }
    const hint = $('#hint'), eyes = this.d.p.some(p => PARTS[p[0]].cat === 'cara'), legs = this.d.p.some(p => PARTS[p[0]].cat === 'patas'); hint.textContent = !ok ? 'Dibuja un cuerpo: cualquier garabato cerrado vale' : !legs ? '¡Está vivo! Ahora arrástrale unas patas' : !eyes ? 'Ponle ojos, que no ve nada' : 'Lista para salir. ¿Un arma? ¿Unas rayas?'; $('#parts').classList.toggle('call', ok && !legs);
    if (!quiet) this.onchange(this.d, ok);
  }
  at(e) { const r = this.pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
  hitPart(x, y) { for (let i = this.d.p.length - 1; i >= 0; i--) { const p = this.d.p[i], c = PARTS[p[0]], big = c.cat === 'cara' || c.cat === 'extras' ? 30 : 34, py = p[2] + (c.cat === 'patas' ? 20 : 0); if (Math.hypot(p[1] - x + (c.cat === 'armas' ? 40 : 0), py - y) < big || Math.hypot(p[1] - x, p[2] - y) < 26) return i; } return -1; }
  bind() {
    const pad = this.pad;
    pad.addEventListener('pointerdown', e => {
      if (!this.active || e.button > 0 || this.cur || this.drag || this.rubId !== null) return; e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch {} const [x, y] = this.at(e), h = this.hitPart(x, y); this.lastMove = e.timeStamp;
      if (this.tool === 3) { this.push(); this.rubId = e.pointerId; this.rub(x, y); return; }
      if (h >= 0) { this.push(); const p = this.d.p[h]; this.drag = { i: p[0], id: e.pointerId, from: h, dx: p[1] - x, dy: p[2] - y, x: e.clientX, y: e.clientY }; play('ui'); return; }
      if (this.left() < 2) { this.dry(); return; } this.cur = { id: e.pointerId, s: [this.color, this.tool, x, y] };
    });
    pad.addEventListener('pointermove', e => {
      if (this.rubId !== null) { if (this.rubId === e.pointerId) this.rub(...this.at(e)); return; } const c = this.cur; if (!c || c.id !== e.pointerId) return;
      for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [x, y] = this.at(q), s = c.s, n = s.length, l = Math.hypot(x - s[n - 2], y - s[n - 1]); if (l < 3) continue; if (strokeCost(s) + l * TOOLS[s[1]].cost / 100 > this.left()) { this.dry(); this.finish(); return; } s.push(Math.max(0, Math.min(W, x)), Math.max(0, Math.min(H, y))); const dt = Math.max(4, e.timeStamp - this.lastMove); this.speed = l / dt * 1000; this.lastMove = e.timeStamp; scratch(this.speed, this.tool); }
    });
    const up = e => { if (this.rubId !== null) { if (this.rubId !== e.pointerId) return; this.rubId = null; scratch(0); if (!this.rubbed) this.hist.pop(); this.rubbed = false; return; } if (this.cur?.id === e.pointerId) this.finish(); };
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    addEventListener('pointermove', e => { const d = this.drag; if (!d || d.id !== e.pointerId) return; d.x = e.clientX; d.y = e.clientY; d.far = d.far || Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 10; });
    addEventListener('pointerup', e => this.drag?.id === e.pointerId && this.drop(e)); addEventListener('pointercancel', e => this.drag?.id === e.pointerId && this.drop(null));
    addEventListener('keydown', e => { if (!this.active || !$('#veil').hidden || ['INPUT', 'SELECT'].includes(e.target.tagName)) return; if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') { e.preventDefault(); this.undo(); } else if ('1234'.includes(e.key)) { this.tool = e.key - 1; this.marks(); play('ui'); } else if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); this.poke(); } });
    this.live.addEventListener('pointerdown', () => this.poke());
  }
  poke() { const c = this.world?.cs.get(0); if (c) { c.bits = 1; this.poked = 0.16; play('jump', { pitch: 1.3 / Math.sqrt(this.rig.mass) }); } }
  dry() { if (this.t - (this.dryAt || -9) > 0.6) { this.dryAt = this.t; play('no'); $('#ink').classList.remove('dry'); void $('#ink').offsetWidth; $('#ink').classList.add('dry'); } }
  grab(e, i) { if (!this.active || this.drag || this.cur) return; e.preventDefault(); if (e.currentTarget.classList.contains('off')) { this.dry(); return; } if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); this.drag = { i, id: e.pointerId, from: -1, dx: 0, dy: 0, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; play('ui'); }
  drop(e) {
    const d = this.drag; this.drag = null; if (!d) return; if (!e) { if (d.from >= 0) this.hist.pop(); return; }
    if (d.from < 0 && !d.far) return this.auto(d.i); const [x, y] = this.at(e), inside = x > -10 && x < W + 10 && y > -10 && y < H + 10;
    if (d.from >= 0) { if (inside) { const p = this.d.p[d.from]; p[1] = Math.round(Math.max(0, Math.min(W, x + d.dx))); p[2] = Math.round(Math.max(0, Math.min(H, y + d.dy))); play('stick'); } else { this.d.p.splice(d.from, 1); play('rip'); } this.changed(); }
    else if (inside) { this.push(); this.d.p.push([d.i, Math.round(Math.max(0, Math.min(W, x))), Math.round(Math.max(0, Math.min(H, y)))]); play('stick'); this.changed(); }
  }
  // Un toque sin arrastrar coloca la pieza en un sitio con sentido
  auto(i) {
    if (!this.active) return; const c = PARTS[i], r = this.rig, R = r ? r.rad / SCALE : 60, X = r ? r.cx : W / 2, Y = r ? r.cy : H / 2, n = this.d.p.filter(p => PARTS[p[0]].cat === c.cat && (c.cat !== 'cara' || PARTS[p[0]].max === c.max)).length, bot = r ? r.bottom / SCALE : 50, top = r ? r.top / SCALE : -50; if (this.d.p.length >= LIM.parts || c.cost > this.left()) return this.dry();
    const pos = { cara: c.max > 2 ? [X + R * 0.3 + [0, 32, -32, 16, -16][n % 5], Y + top * 0.35 + (n > 2 ? -26 : 0)] : [X + R * 0.34, Y + bot * 0.32], patas: [X + [-0.45, 0.45, 0, -0.7, 0.7, 0.2][n % 6] * R, Y + bot * 0.55], armas: [X + R * 0.62, Y + bot * 0.1 + n * 16], extras: c.k === 'alas' ? [X - R * 0.25, Y + top * 0.2] : [X + 2, Y + top * 0.92] }[c.cat]; this.push(); this.d.p.push([i, Math.round(Math.max(0, Math.min(W, pos[0]))), Math.round(Math.max(0, Math.min(H, pos[1])))]); play('stick'); this.changed();
  }
  rub(x, y) { const h = this.hitPart(x, y); let hit = false; if (h >= 0) { this.d.p.splice(h, 1); hit = true; } else for (let i = this.d.s.length - 1; i >= 0 && !hit; i--) { const s = this.d.s[i], w = TOOLS[s[1]].w / 2 + 7; for (let j = 2; j < s.length; j += 2) { const ax = s[j], ay = s[j + 1], bx = s[j + 2] ?? ax, by = s[j + 3] ?? ay, l = (bx - ax) ** 2 + (by - ay) ** 2, k = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0; if (Math.hypot(x - ax - (bx - ax) * k, y - ay - (by - ay) * k) < w) { this.d.s.splice(i, 1); hit = true; break; } } } if (hit) { this.rubbed = true; play('erase'); this.changed(); } }
  finish() {
    const c = this.cur; this.cur = null; scratch(0); if (!c) return; let p = c.s.slice(2); const first = Math.hypot(p[0] - p[p.length - 2], p[1] - p[p.length - 1]), l = lenOf(c.s); if (l > 90 && first < Math.max(34, l * 0.13)) p.push(p[0], p[1]); // cierra solo el último hueco
    let e = 0.9; let q = simplify(p, e); const used = this.d.s.reduce((a, s) => a + (s.length - 2) / 2, 0); while (q.length / 2 > Math.min(LIM.perStroke, Math.max(6, (LIM.pts - used) * 0.6)) && e < 12) q = simplify(p, e *= 1.4); if (this.d.s.length >= LIM.strokes || used + q.length / 2 > LIM.pts) return this.dry();
    this.push(); this.d.s.push([c.s[0], c.s[1], ...q.map(Math.round)]); while (this.left() < -0.4 && this.d.s.length) this.d.s.pop(); this.changed();
  }

  draw(dt, calm) {
    if (!this.active) return; this.t += dt; this.pop = Math.max(0, this.pop - dt * 4); if (this.cur && this.t - (this.tm || 0) > 0.09) { if (performance.now() - this.lastMove > 90) scratch(0); this.tm = this.t; }
    const dpr = Math.min(2, devicePixelRatio || 1), g = this.g, w = this.pad.clientWidth, h = this.pad.clientHeight; if (this.pad.width !== Math.round(w * dpr) || this.pad.height !== Math.round(h * dpr)) { this.pad.width = Math.round(w * dpr); this.pad.height = Math.round(h * dpr); } const s = w / W * dpr; g.setTransform(s, 0, 0, s, 0, 0); g.fillStyle = paper(); g.fillRect(0, 0, W, H);
    line(g, 26, -4, 26, H + 4, { c: RED, w: 1.6, a: 0.55 }); const d = this.drag, hide = d && d.from >= 0 ? d.from : -1;
    if (!this.d.s.length && !this.cur) { const u = (this.t * 0.45) % 1.35, k = Math.min(1, u); g.setLineDash([7, 8]); g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283 - 1.2, x = 200 + Math.cos(a) * 86 + Math.cos(a * 3) * 5, y = 126 + Math.sin(a) * 58; i ? g.lineTo(x, y) : g.moveTo(x, y); } stroke(g, PENCIL, 2.4, 0.55); g.setLineDash([]); if (!calm) { const pts = []; for (let i = 0; i <= 40 * k; i++) { const a = i / 40 * 6.283 - 1.2; pts.push(200 + Math.cos(a) * 86 + Math.cos(a * 3) * 5, 126 + Math.sin(a) * 58); } if (pts.length > 4) { curve(g, pts, 1, 0.6); stroke(g, toolStyle(this.color, 2), 12, 0.85); } const x = pts[pts.length - 2], y = pts[pts.length - 1]; g.save(); g.translate(x + 14, y - 14); g.rotate(0); this.toolIcon(g, 'cera'); g.restore(); } }
    if (this.rig) { const r = this.rig, q = still(r); if (hide >= 0) { q.rig = { ...r, parts: r.parts.filter((_, i) => i !== hide) }; q.rig.legs = r.legs.filter(l => !(l.x === r.parts[hide]?.x && l.y === r.parts[hide]?.y)); q.rig.arms = q.rig.parts.filter(p => p.def.cat === 'armas'); } g.save(); g.translate(r.cx, r.cy); const b = 1 + Math.sin(this.pop * 9) * this.pop * 0.05; g.scale(b / SCALE, (2 - b) / SCALE); drawCritter(g, q, { t: this.t, ground: () => ({ y: r.bottom + r.clear }) }); g.restore(); }
    else { this.d.s.forEach((x, i) => { curve(g, x.slice(2), i, 1.4, closed(x)); stroke(g, toolStyle(x[0], x[1]), TOOLS[x[1]].w); }); this.d.p.forEach((p, i) => i !== hide && part(g, p[0], p[1], p[2], 0, 1, undefined, 1 / SCALE)); }
    if (this.cur) { curve(g, this.cur.s.slice(2), 0, 0); stroke(g, toolStyle(this.cur.s[0], this.cur.s[1]), TOOLS[this.cur.s[1]].w); }
    const cost = costOf(this.d) + (this.cur ? strokeCost(this.cur.s) : 0), left = Math.max(0, this.ink - cost), bar = $('#inkfill'); bar.style.transform = `scaleX(${(left / this.ink).toFixed(3)})`; const n = $('#inknum'), v = String(Math.floor(left)); if (n.textContent !== v) n.textContent = v;
    // pieza en la mano
    const gh = $('#ghost'); if (d) { gh.hidden = false; const G = gh.getContext('2d'), k = w / W / SCALE; if (gh.dataset.i !== String(d.i) || gh.dataset.w !== String(w)) { gh.dataset.i = d.i; gh.dataset.w = w; gh.width = gh.height = 360 * dpr; gh.style.width = gh.style.height = '360px'; G.setTransform(dpr, 0, 0, dpr, 0, 0); G.clearRect(0, 0, 360, 360); part(G, d.i, 180, 180, 0, 1, undefined, k); } gh.style.transform = `translate(${d.x - 180 + d.dx * w / W}px,${d.y - 180 + d.dy * w / W}px)`; } else if (!gh.hidden) gh.hidden = true;
    this.drawLive(dt, dpr);
  }
  drawLive(dt, dpr) {
    const cv = this.live, g = this.lg, w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); const z = Math.min(w / 300, h / 150), y = h - 24 * z; g.translate(w / 2, y); g.scale(z, z);
    g.beginPath(); g.rect(-146, 0, 292, 20); fill(g, '#e9c98d'); stroke(g, INK, 2.4); for (let i = 0; i < 29; i++) line(g, -140 + i * 10, 0, -140 + i * 10, i % 5 ? 6 : 11, { w: 1.4, amp: 0.2 });
    if (!this.world) { text(g, 'aquí cobrará vida', 0, -40, 22, { c: PENCIL }); return; } this.poked = Math.max(0, (this.poked || 0) - dt); const c = this.world.cs.get(0); if (!this.poked) c.bits = 0; this.acc = Math.min(0.1, (this.acc || 0) + dt); while (this.acc > 1 / 60) { this.acc -= 1 / 60; this.world.step(); this.world.ev.length = 0; } drawCritter(g, poseOf(c, this.acc * 60), { t: this.t, ground: (x, y, m) => this.world.ground(x, y, m, c) });
  }
}
