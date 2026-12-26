// Capa 2D sobre la cocina: contenido de los calderos, avances, avisos, nombres, gestos y la flecha que guía.
import * as T from 'three';
import { icon, TOOLS } from './icons.js';
import { isIng, stateOf, total, mustChop } from './items.js';
import { COOK } from './rules.js';
const v = new T.Vector3(), TAU = Math.PI * 2, OK = '#5f9a3a', HOT = '#f0a51f', BAD = '#d0402a', PAPER = '#fcf6e7', INK = '#2b2a22', DARK = '#24513f', DOSE = ['i01', 'i11', 'i20', 'i30'];
export class Overlay {
  constructor(cv, cam) { this.cv = cv; this.c = cv.getContext('2d'); this.cam = cam; this.pops = []; this.says = new Map(); this.nos = []; this.k = 1; }
  size() { const d = this.d = Math.min(2, devicePixelRatio || 1); icon.dpr = d; this.W = innerWidth; this.H = innerHeight; this.cv.width = this.W * d; this.cv.height = this.H * d; }
  at(x, y, z) { v.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H]; }
  coin(x, y, z, n, combo) { this.pops.push({ x, y, z, text: '+' + n, t: 0, combo }); }
  float(x, y, z, what) { this.pops.push({ x, y, z, what, t: 0 }); }
  say(id, text) { this.says.set(id, { text, t: 0 }); }
  no(s, what) { this.nos = this.nos.filter(n => n.s !== s); this.nos.push({ s, what, t: 0 }); }
  text(t, x, y, size, color = INK, edge = PAPER, font = 'Caprasimo') { const c = this.c; c.font = `${font === 'Caprasimo' ? 400 : 700} ${size}px ${font}, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * 0.26; c.strokeStyle = edge; c.strokeText(t, x, y); c.fillStyle = color; c.fillText(t, x, y); }
  ring(x, y, r, k, color, w = 6) { const c = this.c; c.beginPath(); c.arc(x, y, r, 0, TAU); c.lineWidth = w + 4; c.strokeStyle = PAPER; c.stroke(); c.lineWidth = w; c.strokeStyle = '#ddcfa9'; c.stroke(); c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, k)); c.strokeStyle = color; c.lineCap = 'round'; c.stroke(); }
  disc(x, y, r) { const c = this.c; c.beginPath(); c.arc(x, y + 2, r, 0, TAU); c.fillStyle = 'rgba(60,50,20,.25)'; c.fill(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = PAPER; c.fill(); }
  bubble(x, y, w, h) { const c = this.c; c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, h * 0.36); c.moveTo(x - 7, y - 1); c.lineTo(x, y + 9); c.lineTo(x + 7, y - 1); c.fillStyle = PAPER; c.shadowColor = 'rgba(50,40,10,.35)'; c.shadowBlur = 7 * this.d; c.shadowOffsetY = 3 * this.d; c.fill(); c.shadowColor = 'transparent'; }
  // Lo que queda fuera de la pantalla se asoma por el borde, con el ángulo hacia donde está. Los márgenes esquivan comandas y botones.
  edge(q) { const m = 46, touch = document.body.classList.contains('touch'), x = Math.max(m, Math.min(this.W - m, q[0])), y = Math.max(Math.min(this.H * 0.3, touch && this.H > this.W ? 250 : 165), Math.min(this.H - (touch && this.H > this.W ? 200 : 46), q[1])); return Math.abs(x - q[0]) + Math.abs(y - q[1]) < 2 ? null : [x, y, Math.atan2(q[1] - y, q[0] - x)]; }
  // o: { w, me, tg, stage, t, dt, guide, aim, names, chefs, game, duel, discLeft }
  draw(o) {
    const { w, stage, t, dt } = o, c = this.c, K = w.K; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.W, this.H); if (!o.game) return;
    const a = this.at(K.w / 2, 0.8, K.h / 2), b = this.at(K.w / 2 + 1, 0.8, K.h / 2 - 1), U = this.k = Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.SQRT2, u = Math.max(0.62, Math.min(1.25, U / 58));
    if (w.phase !== 'end') {
      if (o.tg) this.frame(o, U);
      if (o.discLeft !== null && o.discLeft < 2.4) { const d = K.disc, p = this.at(d.x, 1.6, d.y), k = 1 + Math.sin(t * 12) * 0.1; c.save(); c.translate(p[0], p[1]); c.rotate(-t * 4); this.disc(0, 0, 24 * u * k); icon(c, 'spin', 0, 0, 34 * u * k); c.restore(); }
      for (const s of K.st) {
        const st = w.st[s.i];
        if (s.c === 'o') this.pot(o, s, st, u); else if (st.c === 'D') this.dragon(o, s, st, u);
        else if (st.pr > 0 && (s.c === 'k' || s.c === 'f')) { const [x, y, z] = stage.spot(s.i, w.t, 0.62), q = this.at(x, y, z); this.disc(q[0], q[1], 19 * u); icon(c, s.c === 'k' ? 'knife' : 'bubbles', q[0], q[1], 26 * u); this.ring(q[0], q[1], 21 * u, st.pr, OK, 5 * u); }
        else if (s.c === 'k' && mustChop(st.item)) { const [x, y, z] = stage.spot(s.i, w.t, 0.62), q = this.at(x, y, z); this.disc(q[0], q[1], 15 * u); icon(c, 'knife', q[0], q[1], 22 * u); }
        if (st.fire > 0) { const [x, y, z] = stage.spot(s.i, w.t, 1.1), q = this.at(x, y, z), k = 1 + Math.sin(t * 9) * 0.12; this.disc(q[0], q[1], 17 * u * k); icon(c, 'w', q[0], q[1], 25 * u * k); }
      }
      if (o.guide) { const g = o.guide, p = this.at(g[0], g[1] + 0.75, g[2]), s = 25 * u, off = p[0] < 20 || p[0] > this.W - 20 || p[1] < s * 2.9 || p[1] > this.H - 20 ? this.edge(p) : null, hop = Math.abs(Math.sin(t * 4.5)), q = off || this.at(g[0], g[1] + 0.75 + hop * 0.25, g[2]); c.save(); c.translate(q[0], q[1]); if (off) { c.rotate(off[2] - Math.PI / 2); c.translate(0, hop * 8 - s * 0.6); } c.beginPath(); c.moveTo(0, s); c.lineTo(-s * 0.85, 0); c.lineTo(-s * 0.36, 0); c.lineTo(-s * 0.36, -s * 0.85); c.lineTo(s * 0.36, -s * 0.85); c.lineTo(s * 0.36, 0); c.lineTo(s * 0.85, 0); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 8 * u; c.strokeStyle = PAPER; c.stroke(); c.fillStyle = '#cf6d3e'; c.lineWidth = 3 * u; c.strokeStyle = '#cf6d3e'; c.stroke(); c.fill(); c.restore(); if (g[3]) { const X = q[0] - (off ? Math.cos(off[2]) * s * 2.4 : 0), Y = q[1] - (off ? Math.sin(off[2]) * s * 2.4 : s * 1.7); this.disc(X, Y, 19 * u); icon(c, g[3], X, Y, 28 * u); } }
      if (o.aim) { const [x0, y0, z0, x1, z1] = o.aim; for (let i = 1; i < 11; i++) { const k = i / 10, q = this.at(x0 + (x1 - x0) * k, y0 + Math.sin(k * Math.PI) * 0.7 - k * 0.3, z0 + (z1 - z0) * k); c.beginPath(); c.arc(q[0], q[1], (5 - k * 1.6) * u, 0, TAU); c.fillStyle = PAPER; c.lineWidth = 2; c.strokeStyle = '#9c4a25'; c.fill(); c.stroke(); } }
      // Fuego o caldero a punto fuera de la vista: aviso en el borde
      for (const s of K.st) { const st = w.st[s.i], hot = st.fire > 0, ready = s.c === 'o' && total(st.liq) === 3 && st.pr >= 1 && st.pr < 2; if (!hot && !ready) continue; const [x, y, z] = stage.spot(s.i, w.t, 0.72), q = this.at(x, y, z); if (q[0] > 0 && q[0] < this.W && q[1] > 0 && q[1] < this.H) continue; const e = this.edge(q); if (!e) continue; const k = 1 + Math.sin(t * 9) * 0.1, r = 19 * u * k, bad = hot || st.pr > 1.5; c.save(); c.translate(e[0], e[1]); c.rotate(e[2]); c.beginPath(); c.moveTo(r + 22 * u, 0); c.lineTo(r, -11 * u); c.lineTo(r, 11 * u); c.closePath(); c.fillStyle = bad ? BAD : HOT; c.fill(); c.restore(); this.disc(e[0], e[1], r); icon(c, bad ? 'flame' : 'b' + st.liq, e[0], e[1], r * 1.4); this.ring(e[0], e[1], r + 1, hot ? 1 : st.pr - 1, bad ? BAD : HOT, 5 * u); }
      for (const n of this.nos) { n.t += dt; const [x, y, z] = n.s >= 0 ? stage.spot(n.s, w.t, 0.95) : [o.me.x, 1.7, o.me.y], q = this.at(x, y, z), j = Math.sin(n.t * 40) * Math.max(0, 1 - n.t * 3) * 6; this.bubble(q[0] + j, q[1], 46 * u, 42 * u); icon(c, n.what, q[0] + j, q[1] - 21 * u, 32 * u); } this.nos = this.nos.filter(n => n.t < 1.3);
    }
    for (const p of w.players.values()) {
      const x = p.id === w.id ? o.me.x : p.x, z = p.id === w.id ? o.me.y : p.y, q = this.at(x, 1.38, z); if (o.names && p.id !== w.id) this.text(p.name, q[0], q[1], 14 * Math.max(0.85, u), o.duel ? o.duel[p.team] : p.bot ? '#6d6450' : INK, 'rgba(252,246,231,.92)', 'Rosario'); else if (p.id === w.id && w.phase !== 'end') { const s = 8 * u, y = q[1] - 2 + Math.sin(t * 4) * 2; c.beginPath(); c.moveTo(q[0] - s, y - s * 0.8); c.lineTo(q[0] + s, y - s * 0.8); c.lineTo(q[0], y + s * 0.6); c.closePath(); c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = PAPER; c.stroke(); c.fillStyle = o.color; c.fill(); }
      const e = this.says.get(p.id); if (e) { e.t += dt; if (e.t > 2) this.says.delete(p.id); else { const k = Math.min(1, e.t * 8); c.save(); c.translate(q[0], q[1] - 16 * u); c.scale(k, k); c.font = `700 ${17 * u}px Rosario, sans-serif`; const W = c.measureText(e.text).width + 22; this.bubble(0, 0, W, 32 * u); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.text, 0, -16 * u); c.restore(); } }
    }
    for (const p of this.pops) { p.t += dt; const q = this.at(p.x, p.y, p.z), k = Math.min(1, p.t * 6), y = q[1] - 46 * u * (1 - (1 - Math.min(1, p.t)) ** 3), al = Math.min(1, (1.5 - p.t) * 3); c.globalAlpha = Math.max(0, al); if (p.text) { const s = (30 + Math.min(4, p.combo) * 4) * u * (1.35 - 0.35 * k); this.text(p.text, q[0] + 14 * u, y, s, '#9c5a10'); icon(c, 'coin', q[0] - s * 0.95 + 6 * u, y, s * 1.05); if (p.combo > 1) this.text('x' + p.combo, q[0], y - s * 0.95, s * 0.72, '#cf6d3e'); } else icon(c, p.what, q[0], y, 36 * u); c.globalAlpha = 1; } this.pops = this.pops.filter(p => p.t < 1.5);
  }
  pot(o, s, st, u) {
    const c = this.c, n = total(st.liq), [x, y, z] = o.stage.spot(s.i, o.w.t, 0.72), q = this.at(x, y, z), t = o.t; if (st.fire > 0) return;
    if (st.pr >= 2) { this.disc(q[0], q[1], 17 * u); icon(c, 'i03', q[0], q[1], 26 * u); return; }
    if (n === 3) { const done = st.pr >= 1, k = done ? st.pr - 1 : st.pr, warn = done && k > 0.5, p = warn ? 1 + Math.sin(t * (10 + k * 14)) * 0.13 : done ? 1 + Math.sin(t * 5) * 0.05 : 1, r = 21 * u * p; this.disc(q[0], q[1], r); icon(c, done ? (warn ? 'flame' : 'b' + st.liq) : 'pot', q[0], q[1], r * 1.42, done ? undefined : st.liq); this.ring(q[0], q[1], r + 1, done ? k : k, done ? (warn ? BAD : HOT) : OK, 5.5 * u); if (done && !warn) { const X = q[0] + r * 0.85, Y = q[1] - r * 0.75; c.beginPath(); c.arc(X, Y, 9 * u, 0, TAU); c.fillStyle = OK; c.fill(); c.beginPath(); c.moveTo(X - 4 * u, Y); c.lineTo(X - 1 * u, Y + 3.4 * u); c.lineTo(X + 4.4 * u, Y - 3.4 * u); c.lineWidth = 2.6 * u; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.stroke(); } return; }
    const l = []; [...st.liq].forEach((d, i) => { for (let k = 0; k < +d; k++) l.push(DOSE[i]); }); const g = 21 * u; c.beginPath(); c.roundRect(q[0] - g * 1.62, q[1] - g * 0.6, g * 3.24, g * 1.2, g * 0.6); c.fillStyle = 'rgba(252,246,231,.93)'; c.fill();
    for (let i = 0; i < 3; i++) { const X = q[0] + (i - 1) * g; if (l[i]) icon(c, l[i], X, q[1], g * 1.02); else { c.beginPath(); c.arc(X, q[1], g * 0.24, 0, TAU); c.lineWidth = 2; c.strokeStyle = '#c4b48c'; c.stroke(); } }
    if (o.duel) { c.beginPath(); c.arc(q[0], q[1] + g * 0.95, 5 * u, 0, TAU); c.fillStyle = o.duel[s.team]; c.fill(); }
  }
  dragon(o, s, st, u) {
    const c = this.c, q = this.at(s.x, 2.45, s.y - 0.6), t = o.t; if (st.item === 'i50') { this.disc(q[0], q[1], 20 * u); icon(c, 'i50', q[0], q[1], 29 * u); this.ring(q[0], q[1], 21 * u, st.pr, OK, 5.5 * u); } else if (st.item) { const k = 1 + Math.sin(t * 6) * 0.08; this.disc(q[0], q[1], 20 * u * k); icon(c, 'i52', q[0], q[1], 31 * u * k); }
    if (st.n > 0.5 && !st.fire) { const k = 1 + Math.sin(t * (6 + st.n * 12)) * 0.1 * st.n, X = q[0] + (st.item ? 48 * u : 0); this.disc(X, q[1], 19 * u * k); icon(c, 'dragon', X, q[1], 30 * u * k); this.ring(X, q[1], 20 * u * k, st.n, st.n > 0.75 ? BAD : HOT, 5 * u); }
  }
  // Marco sobre la pieza que tienes delante
  frame(o, U) {
    const c = this.c, w = o.w; let x, y, z, a = 0, h = 0.54; if (o.tg.l !== undefined) { const l = w.loose.get(o.tg.l); if (!l) return; x = l.x; y = 0.05; z = l.y; h = 0.32; } else { const p = o.stage.spot(o.tg.s, w.t); x = p[0]; z = p[2]; a = o.stage.b.a; const k = w.K.st[o.tg.s].c; y = k === 'o' ? 1.05 : k === 'D' ? 0.5 : 0.88; }
    h += Math.sin(o.t * 7) * 0.025; const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => this.at(x + (i * Math.cos(a) - j * Math.sin(a)) * h, y, z + (i * Math.sin(a) + j * Math.cos(a)) * h)); for (const [lw, col] of [[7.5, 'rgba(36,81,63,.55)'], [4.2, '#fff9e4']]) { c.beginPath(); for (let i = 0; i < 4; i++) { const p = q[i], A = q[(i + 1) % 4], B = q[(i + 3) % 4], m = 0.3; c.moveTo(p[0] + (A[0] - p[0]) * m, p[1] + (A[1] - p[1]) * m); c.lineTo(p[0], p[1]); c.lineTo(p[0] + (B[0] - p[0]) * m, p[1] + (B[1] - p[1]) * m); } c.lineWidth = lw * Math.max(0.7, U / 60); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(); }
  }
}
export { DARK, TOOLS, COOK, isIng, stateOf };
