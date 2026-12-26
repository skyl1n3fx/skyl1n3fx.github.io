// Teclado, ratón y táctil reducidos a: dirección en pantalla, coger, usar (mantener), correr, gestos y un punto de destino.
const L = ['ArrowLeft', 'KeyA'], RI = ['ArrowRight', 'KeyD'], U = ['ArrowUp', 'KeyW'], D = ['ArrowDown', 'KeyS'], GRAB = ['Space', 'KeyJ'], USE = ['KeyE', 'KeyK'], DASH = ['ShiftLeft', 'ShiftRight', 'KeyL'];
export class Input {
  constructor(view, stick) {
    this.keys = new Set(); this.grab = this.dash = false; this.use = false; this.emo = null; this.touch = null; this.stick = stick; this.click = null; this.drag = false; this.mx = this.my = 0; this.right = false;
    const typing = e => ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName), game = () => document.body.dataset.mode === 'game' && document.getElementById('veil').hidden && document.getElementById('result').hidden; this.live = game;
    addEventListener('keydown', e => {
      if (typing(e) || !game()) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return;
      if (GRAB.includes(e.code)) this.grab = true; if (DASH.includes(e.code)) this.dash = true; const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (n) this.emo = n[1] - 1; this.keys.add(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.end(); this.drag = this.right = false; });
    addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') { this.mx = e.clientX; this.my = e.clientY; }
      else if (this.touch && e.pointerId === this.touch.id) { const t = this.touch; let x = e.clientX - t.x, y = e.clientY - t.y; const d = Math.hypot(x, y), k = d > 44 ? 44 / d : 1; t.dx = x * k; t.dy = y * k; if (d > 70) { t.x += x * (1 - 70 / d); t.y += y * (1 - 70 / d); this.put(t); } stick.firstElementChild.style.transform = `translate(${t.dx}px,${t.dy}px)`; }
    });
    view.addEventListener('pointerdown', e => {
      if (!game()) return; e.preventDefault(); if (e.pointerType === 'mouse') { this.mx = e.clientX; this.my = e.clientY; if (e.button === 0) { this.click = { act: 'go' }; this.drag = true; } else if (e.button === 2) { this.click = { act: 'use' }; this.right = true; } return; }
      if (this.touch) return; this.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; this.put(this.touch); stick.firstElementChild.style.transform = '';
    });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (this.touch?.id === e.pointerId) this.end(); if (e.pointerType === 'mouse') { if (e.button === 0) this.drag = false; if (e.button === 2) this.right = false; } if (this.pad === e.pointerId) { this.pad = null; document.getElementById('pUse').classList.remove('on'); } });
    const press = (id, f) => document.getElementById(id).addEventListener('pointerdown', e => { e.preventDefault(); if (!game()) return; f(e); navigator.vibrate?.(8); });
    press('pGrab', () => (this.grab = true)); press('pDash', () => (this.dash = true)); press('pUse', e => { this.pad = e.pointerId; document.getElementById('pUse').classList.add('on'); });
    addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
    const coarse = matchMedia('(pointer: coarse)'), mark = () => document.body.classList.toggle('touch', coarse.matches); mark(); coarse.addEventListener('change', mark);
  }
  put(t) { this.stick.style.cssText = `display:block;left:${t.x}px;top:${t.y}px`; }
  end() { this.touch = null; this.stick.style.display = 'none'; }
  reset() { this.grab = this.dash = this.drag = this.right = false; this.emo = this.click = this.pad = null; this.keys.clear(); this.end(); }
  has(l) { return l.some(k => this.keys.has(k)); }
  // Dirección en ejes de pantalla (x a la derecha, y hacia arriba), largo de 0 a 1
  dir() { if (!this.live()) return [0, 0]; if (this.touch) { const { dx, dy } = this.touch, d = Math.hypot(dx, dy); if (d < 7) return [0, 0]; const k = Math.min(1, (d - 5) / 28) / d; return [dx * k, -dy * k]; } let x = this.has(RI) - this.has(L), y = this.has(U) - this.has(D); const d = Math.hypot(x, y) || 1; return [x / d, y / d]; }
  using() { return this.live() && (this.has(USE) || this.pad != null); }
  take(k) { const v = this[k]; this[k] = k === 'emo' || k === 'click' ? null : false; return v; }
}
