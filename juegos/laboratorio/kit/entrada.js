// Teclado, ratón y táctil reducidos a una sola entrada: palanca x,y; puntero px,py,p; botones a,b,c,d.
const EJES = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }, R = 52;
export class Entrada {
  constructor(lienzo, caja, def, activo) {
    this.c = def.controles; this.activo = activo; this.teclas = new Set(); this.toque = {}; this.latente = {}; this.raton = {}; this.pos = null; this.apretado = false; this.palanca = null; this.dedo = null; this.uso = matchMedia('(pointer: coarse)').matches ? 'tactil' : 'teclado';
    const botones = this.c.botones || []; this.palo = document.createElement('div'); this.palo.className = 'k-palo'; this.palo.append(document.createElement('i')); this.guia = document.createElement('div'); this.guia.className = 'k-palo k-guia'; this.guia.append(document.createElement('i')); if (this.c.palanca) caja.append(this.guia, this.palo);
    this.bot = {}; const fila = document.createElement('div'); fila.className = 'k-botones'; caja.append(fila);
    for (const b of botones) {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'k-boton'; el.dataset.k = b.id; el.textContent = b.texto; fila.append(el); this.bot[b.id] = el;
      el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); this.marca('tactil'); this.toque[b.id] = this.latente[b.id] = true; el.classList.add('si'); });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, () => { this.toque[b.id] = false; el.classList.remove('si'); });
    }
    const tecla = c => botones.find(b => b.teclas?.includes(c)), escribe = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
    addEventListener('keydown', e => { if (!activo() || escribe(e) || e.ctrlKey || e.metaKey) return; const b = tecla(e.code); if (b || EJES[e.code]) { e.preventDefault(); this.marca('teclado'); } if (b && !e.repeat) this.latente[b.id] = true; this.teclas.add(e.code); });
    addEventListener('keyup', e => this.teclas.delete(e.code)); addEventListener('blur', () => this.soltar());
    lienzo.addEventListener('pointerdown', e => {
      if (!activo()) return; e.preventDefault(); lienzo.setPointerCapture?.(e.pointerId);
      if (e.pointerType === 'mouse') { this.marca('teclado'); this.pos = [e.clientX, e.clientY]; if (e.button === 0) { this.apretado = true; this.latente.p = true; } const b = botones.find(q => q.raton === e.button); if (b) { this.raton[b.id] = this.latente[b.id] = true; } return; }
      this.marca('tactil');
      if (this.c.palanca && !this.palanca && (!this.c.puntero || e.clientX < innerWidth / 2)) { this.palanca = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; this.palo.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; this.guia.hidden = true; this.pinta(); }
      else if (this.c.puntero && this.dedo === null) { this.dedo = e.pointerId; this.pos = [e.clientX, e.clientY]; this.apretado = true; this.latente.p = true; }
    });
    addEventListener('pointermove', e => {
      if (this.palanca?.id === e.pointerId) { const t = this.palanca; let dx = e.clientX - t.x, dy = e.clientY - t.y; const l = Math.hypot(dx, dy); if (l > R) { t.x += dx * (1 - R / l); t.y += dy * (1 - R / l); dx *= R / l; dy *= R / l; this.palo.style.left = t.x + 'px'; this.palo.style.top = t.y + 'px'; } t.dx = dx / R; t.dy = dy / R; this.pinta(); }
      else if (e.pointerType === 'mouse' || e.pointerId === this.dedo) this.pos = [e.clientX, e.clientY];
    });
    const fin = e => { if (this.palanca?.id === e.pointerId) { this.palanca = null; this.palo.style.display = 'none'; this.guia.hidden = false; } if (e.pointerId === this.dedo) { this.dedo = null; this.apretado = false; } if (e.pointerType === 'mouse') { this.apretado = false; this.raton = {}; } };
    addEventListener('pointerup', fin); addEventListener('pointercancel', fin); lienzo.addEventListener('contextmenu', e => e.preventDefault()); document.body.dataset.uso = this.uso;
  }
  marca(u) { if (this.uso !== u) { this.uso = u; document.body.dataset.uso = u; } }
  pinta() { this.palo.firstChild.style.transform = `translate(${this.palanca.dx * R}px,${this.palanca.dy * R}px)`; }
  soltar() { this.teclas.clear(); this.toque = {}; this.raton = {}; this.latente = {}; this.apretado = false; this.palanca = null; this.dedo = null; this.palo.style.display = 'none'; this.guia.hidden = false; }
  // aMundo convierte píxeles de pantalla en unidades del mundo
  leer(aMundo) {
    const e = { x: 0, y: 0, px: null, py: null, p: this.apretado || !!this.latente.p };
    if (this.c.palanca) { for (const t of this.teclas) if (EJES[t]) { e.x += EJES[t][0]; e.y += EJES[t][1]; } e.x = Math.sign(e.x); e.y = Math.sign(e.y); if (this.palanca) { e.x = this.palanca.dx; e.y = this.palanca.dy; if (Math.hypot(e.x, e.y) < 0.18) e.x = e.y = 0; } const l = Math.hypot(e.x, e.y); if (l > 1) { e.x /= l; e.y /= l; } e.x = Math.round(e.x * 100) / 100; e.y = Math.round(e.y * 100) / 100; }
    if (this.c.puntero && this.pos) { const [x, y] = aMundo(...this.pos); e.px = Math.round(x); e.py = Math.round(y); }
    for (const b of this.c.botones || []) e[b.id] = !!(this.toque[b.id] || this.raton[b.id] || this.latente[b.id] || b.teclas?.some(t => this.teclas.has(t)));
    this.latente = {}; return e;
  }
}
