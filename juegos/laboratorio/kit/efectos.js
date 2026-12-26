// Partículas, anillos, rótulos y sacudida. Todo en unidades del mundo.
const MAX = 900, TAU = Math.PI * 2, uno = c => (Array.isArray(c) ? c[Math.floor(Math.random() * c.length)] : c);
export class Efectos {
  constructor() { this.l = []; this.temblor = 0; this.pulso = 0; this.fuerza = 1; }
  limpiar() { this.l.length = 0; this.temblor = this.pulso = 0; }
  // forma: 'bola' | 'cuadro' | 'chispa' | 'estrella' | 'humo'. rumbo y abanico en radianes
  estallido({ x, y, n = 14, color = '#fff', vel = 380, vida = 0.6, tam = 9, forma = 'bola', grav = 0, roce = 2.5, rumbo = 0, abanico = TAU }) {
    for (let i = 0; i < n && this.l.length < MAX; i++) { const a = rumbo + (Math.random() - 0.5) * abanico, v = vel * (0.25 + Math.random() * 0.85); this.l.push({ q: forma, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, vida: vida * (0.6 + Math.random() * 0.7), tam: tam * (0.5 + Math.random()), c: uno(color), g: grav, r: roce, a: Math.random() * TAU, w: (Math.random() - 0.5) * 12 }); }
  }
  anillo({ x, y, color = '#fff', de = 10, a = 120, vida = 0.4, grosor = 10 }) { if (this.l.length < MAX) this.l.push({ q: 'anillo', x, y, vx: 0, vy: 0, t: 0, vida, c: color, de, hasta: a, grosor, g: 0, r: 0 }); }
  rotulo({ x, y, texto, color = '#fff', borde = null, tam = 44, vida = 1, sube = 70, giro = 0 }) { this.l.push({ q: 'rotulo', x, y, vx: 0, vy: -sube, t: 0, vida, c: color, borde, tam, texto: String(texto), g: 0, r: 1.5, a: giro }); }
  sacudir(n) { this.temblor = Math.min(1, Math.max(this.temblor, n)); }
  acercar(n = 0.05) { this.pulso = Math.max(this.pulso, n); }
  avanzar(dt) {
    this.temblor = Math.max(0, this.temblor - dt * 1.9); this.pulso *= Math.exp(-dt * 7); let k = 0;
    for (const p of this.l) { p.t += dt; if (p.t >= p.vida) continue; const f = Math.exp(-p.r * dt); p.vx *= f; p.vy = p.vy * f + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.w) p.a += p.w * dt; this.l[k++] = p; } this.l.length = k;
  }
  pintar(c, letra) {
    for (const p of this.l) {
      const f = p.t / p.vida; c.fillStyle = c.strokeStyle = p.c;
      if (p.q === 'anillo') { const e = 1 - (1 - f) ** 3; c.lineWidth = Math.max(0.5, p.grosor * (1 - f)); c.beginPath(); c.arc(p.x, p.y, p.de + (p.hasta - p.de) * e, 0, TAU); c.stroke(); continue; }
      if (p.q === 'rotulo') {
        const s = f < 0.15 ? 0.4 + f / 0.15 * 0.75 : f < 0.25 ? 1.15 - (f - 0.15) * 1.5 : 1; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(s, s); c.globalAlpha = f > 0.75 ? (1 - f) * 4 : 1; c.font = `${p.tam}px ${letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        if (p.borde) { c.strokeStyle = p.borde; c.lineWidth = p.tam * 0.22; c.strokeText(p.texto, 0, 0); } c.fillText(p.texto, 0, 0); c.restore(); continue;
      }
      const t = p.tam * (p.q === 'humo' ? 0.7 + f * 1.4 : 1 - f * f); if (p.q === 'humo') c.globalAlpha = (1 - f) * 0.8;
      c.beginPath();
      if (p.q === 'chispa') { const v = Math.hypot(p.vx, p.vy) || 1, l = Math.min(60, v * 0.06) + t; c.lineWidth = t * 0.5; c.lineCap = 'round'; c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx / v * l, p.y - p.vy / v * l); c.stroke(); }
      else if (p.q === 'cuadro' || p.q === 'estrella') { const m = p.q === 'cuadro' ? 4 : 10; for (let i = 0; i < m; i++) { const a = p.a + i * TAU / m, r = m === 10 && i % 2 ? t * 0.45 : t; c.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } c.fill(); }
      else { c.arc(p.x, p.y, Math.max(0.1, t), 0, TAU); c.fill(); }
      c.globalAlpha = 1;
    }
  }
}
