// Partículas de acuarela, vecinos con paraguas, bocadillos y rótulos. Reservas fijas.
import { INK, GLAZE, TEAM, shade } from './art.js';
const MAX = 420, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
export const calm = { on: false };

export class Fx {
  constructor() { this.p = Array.from({ length: MAX }, () => ({ on: false })); this.i = 0; this.pops = []; this.talk = new Map(); }
  add(f, type, x, y, o) { const p = this.p[this.i = (this.i + 1) % MAX]; Object.assign(p, { on: true, f, type, x, y, vx: 0, vy: 0, g: 0, life: 1, max: 0, size: 0.2, col: GLAZE, rot: Math.random() * TAU, vr: 0, n: 0, drag: 0 }, o); p.max = p.life; return p; }
  dust(f, x, y, n = 8, k = 1, col = '#f1e3cb') { if (calm.on) n = n >> 1; for (let i = 0; i < n; i++) this.add(f, 'dot', x + rnd(-0.3, 0.3), y, { vx: rnd(-2.6, 2.6) * k, vy: rnd(0.1, 1.7) * k, g: -0.6, drag: 3, life: rnd(0.4, 0.9), size: rnd(0.12, 0.34) * k, col }); }
  chips(f, x, y, n, col) { for (let i = 0; i < n; i++) this.add(f, 'chip', x, y, { vx: rnd(-4, 4), vy: rnd(1, 6), g: 13, life: rnd(0.6, 1.2), size: rnd(0.08, 0.2), col: col || ['#f8f5ec', '#2456a8', '#e9b44c'][i % 3], vr: rnd(-9, 9) }); }
  petals(f, x, y, n, col) { for (let i = 0; i < n; i++) this.add(f, 'petal', x + rnd(-0.5, 0.5), y + rnd(-0.3, 0.3), { vx: rnd(-2, 2), vy: rnd(0.5, 4), g: 2.4, drag: 1.2, life: rnd(1, 2.4), size: rnd(0.09, 0.17), col: col || ['#6f9a6b', '#8fb27c', '#4f8060'][i % 3], vr: rnd(-5, 5) }); }
  brolly(f, x, y, vx = 0) { this.add(f, 'brolly', x, y, { vx: vx * 0.3 + rnd(-0.8, 0.8), vy: rnd(1.5, 3.4), g: 3, life: rnd(3.4, 5), n: Math.floor(Math.random() * 15), col: TEAM[Math.floor(Math.random() * 6)] }); }
  ring(f, x, y, col = '#ffffff', size = 1.6) { this.add(f, 'ring', x, y, { life: 0.45, size, col }); }
  free(f, x, y, c, cut) { this.add(f, 'balloon', x, y, { vx: rnd(-0.6, 0.6), vy: cut ? 5 : 2.4, g: -3, life: 3, n: c }); }
  pop(text, x, y, size = 1, col = INK) { this.pops = this.pops.filter(p => p.t < 0.9).slice(-3); this.pops.push({ text, x, y, size, col, t: 0 }); }
  say(pid, text, id = -1, time = 2.8) { this.talk.set(pid, { text, id, t: 0, time }); }
  clear() { for (const p of this.p) p.on = false; this.pops.length = 0; this.talk.clear(); }

  update(dt) {
    for (const p of this.p) { if (!p.on) continue; if ((p.life -= dt) <= 0) { p.on = false; continue; } const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.g * dt; if (p.type === 'brolly') { p.vy = Math.max(p.vy, -0.9); p.vx += Math.sin(p.life * 2 + p.n) * dt * 1.2; } if (p.type === 'balloon') p.vy = Math.min(p.vy, 9); p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
    for (const p of this.pops) p.t += dt; this.pops = this.pops.filter(p => p.t < 1.5); for (const [k, b] of this.talk) if ((b.t += dt) > b.time) this.talk.delete(k);
  }
  draw(g, F, stamps) { // F: marco { id, X(x, y), Y(y), S }
    for (const p of this.p) {
      if (!p.on || p.f !== F.id) continue; const k = p.life / p.max, x = F.X(p.x, p.y), y = F.Y(p.y), S = F.S; if (x < -80 || x > F.w + 80 || y < -120 || y > F.h + 80) continue;
      if (p.type === 'dot') { g.globalAlpha = Math.min(0.75, k * 1.1); g.fillStyle = p.col; const r = p.size * S * (1.6 - k * 0.7); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha *= 0.4; g.strokeStyle = shade(p.col, -0.4); g.lineWidth = Math.max(1, S * 0.02); g.stroke(); }
      else if (p.type === 'chip') { g.globalAlpha = Math.min(1, k * 3); g.save(); g.translate(x, y); g.rotate(p.rot); g.fillStyle = p.col; const r = p.size * S; g.fillRect(-r / 2, -r / 2, r, r); g.strokeStyle = INK; g.lineWidth = Math.max(0.6, S * 0.02); g.strokeRect(-r / 2, -r / 2, r, r); g.restore(); }
      else if (p.type === 'petal') { g.globalAlpha = Math.min(0.95, k * 2); g.fillStyle = p.col; g.beginPath(); g.ellipse(x, y, p.size * S, p.size * S * (0.25 + 0.3 * Math.abs(Math.sin(p.rot * 1.3))), p.rot, 0, TAU); g.fill(); }
      else if (p.type === 'ring') { g.globalAlpha = k * 0.8; g.strokeStyle = p.col; g.lineWidth = k * S * 0.16; g.beginPath(); g.arc(x, y, p.size * S * (1.15 - k * 0.8), 0, TAU); g.stroke(); }
      else if (p.type === 'smoke') { g.globalAlpha = Math.sin(k * Math.PI) * 0.5; g.fillStyle = '#fbf6ea'; g.beginPath(); g.arc(x, y, p.size * S * (1.9 - k * 1.3), 0, TAU); g.fill(); g.globalAlpha *= 0.7; g.strokeStyle = '#7fa6d6'; g.lineWidth = Math.max(0.7, S * 0.02); g.beginPath(); g.arc(x, y, p.size * S * (1.2 - k * 0.8), p.rot, p.rot + 4.4); g.stroke(); }
      else if (p.type === 'balloon') { g.globalAlpha = Math.min(1, k * 4); const b = stamps.balloon(p.n), w = 1.7 * S, h = 2.1 * S; g.drawImage(b, x - w / 2, y - h, w, h); }
      else if (p.type === 'brolly') { g.globalAlpha = Math.min(1, k * 5); g.save(); g.translate(x, y); g.rotate(Math.sin(p.life * 2.4 + p.n) * 0.25); const s = S * 0.62; g.drawImage(stamps.person(p.n, 2), -s * 0.45, -s * 0.2, s * 0.9, s * 0.9); g.strokeStyle = INK; g.lineWidth = Math.max(0.8, S * 0.025); g.beginPath(); g.moveTo(s * 0.32, s * 0.45); g.lineTo(s * 0.32, -s * 0.75); g.stroke(); g.fillStyle = p.col; g.beginPath(); g.arc(s * 0.32, -s * 0.45, s * 0.72, Math.PI, 0); for (let i = 3; i > 0; i--) g.quadraticCurveTo(s * (0.32 - 0.72 + (i - 0.5) * 0.48), -s * 0.62, s * (0.32 - 0.72 + (i - 1) * 0.48), -s * 0.45); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    }
    g.globalAlpha = 1;
  }
}
