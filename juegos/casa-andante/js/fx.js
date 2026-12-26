// Partículas de papel picado, humo, letreros y globos de aviso. Reservas fijas: nada se crea en plena tormenta.
import { TAU } from './paper.js';
const MAX = 260;
export class Fx {
  constructor() { this.p = Array.from({ length: MAX }, () => ({ on: false })); this.i = 0; this.words = Array.from({ length: 10 }, () => ({ t: 0 })); this.w = 0; }
  add(o) { const p = this.p[this.i = (this.i + 1) % MAX]; Object.assign(p, { on: true, x: 0, y: 0, vx: 0, vy: 0, g: 0, life: .6, max: 0, s: 6, r: Math.random() * TAU, vr: 0, c: '#fff', k: 0, spr: null, grow: 0, drift: 0, a: 1, drag: 0 }, o); p.max = p.life; return p; }
  scraps(x, y, n, cols, sp = 260, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (.3 + Math.random() * .8); this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .3, g: 520, drag: 1.6, life: .7 + Math.random() * .7, s: 4 + Math.random() * 7, vr: (Math.random() - .5) * 16, c: cols[i % cols.length], k: 1, ...o }); } }
  puffs(spr, x, y, n, s = 20, sp = 70, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * Math.random(); this.add({ x: x + Math.cos(a) * s * .4, y: y + Math.sin(a) * s * .3, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: .45 + Math.random() * .5, s: s * (.6 + Math.random() * .7), grow: 1.1, spr, vr: (Math.random() - .5) * 3, k: 2, drag: 2, ...o }); } }
  ring(x, y, s, c, life = .35) { this.add({ x, y, s, c, life, k: 3 }); }
  word(t, x, y, c = '#f0dfb6', size = 26, life = 1.1) { Object.assign(this.words[this.w = (this.w + 1) % 10], { s: t, x, y, c, size, t: life, max: life }); }
  step(dt, scroll) { for (const p of this.p) if (p.on) { p.life -= dt; if (p.life <= 0) { p.on = false; continue; } p.vy += p.g * dt; if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; } p.x += (p.vx - p.drift * scroll) * dt; p.y += p.vy * dt; p.r += p.vr * dt; } for (const w of this.words) if (w.t > 0) { w.t -= dt; w.y -= 34 * dt; } }
  draw(g) {
    for (const p of this.p) if (p.on) {
      const k = p.life / p.max; g.globalAlpha = Math.min(1, k * 2.4) * p.a;
      if (p.k === 3) { g.strokeStyle = p.c; g.lineWidth = 7 * k; g.beginPath(); const R = p.s * (1.25 - k * k), n = 11; for (let i = 0; i <= n; i++) g[i ? 'lineTo' : 'moveTo'](p.x + Math.cos(i / n * TAU) * R, p.y + Math.sin(i / n * TAU) * R); g.stroke(); continue; }
      if (p.k === 2) { const s = p.s * (1 + p.grow * (1 - k)); g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.drawImage(p.spr.c, -s, -s, s * 2, s * 2); g.restore(); continue; }
      const c = Math.cos(p.r) * p.s, s = Math.sin(p.r) * p.s, f = Math.cos(p.r * 1.7); g.fillStyle = p.c; g.beginPath(); g.moveTo(p.x + c, p.y + s * f); g.lineTo(p.x - s * .8, p.y + c * .8 * f); g.lineTo(p.x - c, p.y - s * f); g.lineTo(p.x + s * .6, p.y - c * .6 * f); g.fill();
    }
    g.globalAlpha = 1;
  }
  drawWords(g) { g.textAlign = 'center'; for (const w of this.words) if (w.t > 0) { const k = w.t / w.max, z = 1 + Math.max(0, k - .85) * 3; g.globalAlpha = Math.min(1, k * 3); g.font = `700 ${w.size * z}px Gotisch`; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,12,16,.85)'; g.strokeText(w.s, w.x, w.y); g.fillStyle = w.c; g.fillText(w.s, w.x, w.y); } g.globalAlpha = 1; }
}
