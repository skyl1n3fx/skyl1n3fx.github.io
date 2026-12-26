// Partículas y rótulos con reservas fijas.
import { star } from './ink.js';
const N = 340;
export class Fx {
  constructor() { this.p = Array.from({ length: N }, () => ({ life: 0 })); this.i = 0; this.w = Array.from({ length: 24 }, () => ({ life: 0 })); this.j = 0; }
  // kind: 0 bola de vapor, 1 chispa, 2 estrella, 3 papelillo, 4 anillo, 5 gota, 6 tornillo
  one(kind, x, y, vx, vy, r, col, life, g = 0) { const p = this.p[this.i = (this.i + 1) % N]; p.kind = kind; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.r = r; p.c = col; p.life = p.max = life; p.g = g; p.a = Math.random() * 6; p.s = (Math.random() - 0.5) * 14; }
  burst(kind, x, y, n, v, r, cols, life, g = 0, up = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = v * (0.35 + Math.random() * 0.65); this.one(kind, x, y, Math.cos(a) * s, Math.sin(a) * s - up, r * (0.6 + Math.random() * 0.7), cols[i % cols.length], life * (0.6 + Math.random() * 0.6), g); } }
  word(x, y, text, col, size = 30, life = 1.1) { const w = this.w[this.j = (this.j + 1) % 24]; w.x = x; w.y = y; w.t = text; w.c = col; w.z = size; w.life = w.max = life; }
  clear() { for (const p of this.p) p.life = 0; for (const w of this.w) w.life = 0; }
  step(dt) { for (const p of this.p) if (p.life > 0) { p.life -= dt; p.vy += p.g * dt; const k = p.kind === 0 ? 1 - 2.2 * dt : 1 - 0.6 * dt; p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.s * dt; } for (const w of this.w) if (w.life > 0) { w.life -= dt; w.y -= 62 * dt * Math.min(1, w.life / w.max * 1.6); } }
  draw(g, x0, x1) {
    for (const p of this.p) { if (p.life <= 0 || p.x < x0 || p.x > x1) continue; const k = p.life / p.max; g.fillStyle = p.c; switch (p.kind) {
      case 0: g.globalAlpha = Math.min(1, k * 1.6); g.beginPath(); g.arc(p.x, p.y, p.r * (1.5 - k * 0.8), 0, 7); g.fill(); g.globalAlpha = 1; break;
      case 1: g.strokeStyle = p.c; g.lineWidth = p.r * k + 0.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); g.stroke(); break;
      case 2: star(g, p.c, p.x, p.y, p.r * Math.min(1, k * 2), 5, 0.45, p.a); break;
      case 3: g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillRect(-p.r, -p.r * 0.5 * Math.cos(p.a * 2), p.r * 2, p.r * Math.cos(p.a * 2)); g.restore(); break;
      case 4: g.strokeStyle = p.c; g.lineWidth = 9 * k; g.beginPath(); g.arc(p.x, p.y, p.r * (1.15 - k * k), 0, 7); g.stroke(); break;
      case 5: g.beginPath(); g.arc(p.x, p.y, p.r * k + 1, 0, 7); g.fill(); break;
      default: g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore();
    } }
  }
  words(g, x0, x1) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const w of this.w) { if (w.life <= 0 || w.x < x0 - 200 || w.x > x1 + 200) continue; const a = 1 - w.life / w.max, s = a < 0.12 ? 0.5 + a / 0.12 * 0.65 : 1.15 - Math.min(0.15, (a - 0.12) * 1.5); g.globalAlpha = Math.min(1, w.life * 4); g.font = `${Math.round(w.z * s)}px "Emblema One"`; g.strokeStyle = '#13233a'; g.lineWidth = w.z * 0.26; g.strokeText(w.t, w.x, w.y); g.fillStyle = w.c; g.fillText(w.t, w.x, w.y); } g.globalAlpha = 1; }
}
