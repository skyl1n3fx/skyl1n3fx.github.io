// Teclado, ratón y táctil reducidos a: giro (-1..1), freno, embestida y gestos.
const LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'], BRAKE = ['ArrowDown', 'KeyS'];
export class Input {
  constructor(view, stick, dash) {
    this.keys = new Set(); this.want = false; this.emo = null; this.mouse = 0; this.useMouse = false; this.moved = 0; this.touch = null; this.stick = stick;
    const typing = e => ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName), game = () => document.body.dataset.mode === 'game' && document.getElementById('veil').hidden;
    addEventListener('keydown', e => {
      if (typing(e) || !game()) return;
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'ShiftLeft') this.want = true;
      const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (n) this.emo = n[1] - 1;
      this.keys.add(e.code); if (LEFT.includes(e.code) || RIGHT.includes(e.code)) { this.useMouse = false; this.moved = 0; }
    });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.end(); });
    addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') { this.moved += Math.abs(e.movementX); if (this.moved > 90 && game()) this.useMouse = true; const x = (e.clientX / innerWidth - 0.5) / 0.3, a = Math.max(0, Math.abs(x) - 0.08); this.mouse = Math.sign(x) * Math.min(1, a ** 1.25); }
      else if (this.touch && e.pointerId === this.touch.id) { const t = this.touch; t.dx = Math.max(-46, Math.min(46, e.clientX - t.x)); t.dy = Math.max(-46, Math.min(46, e.clientY - t.y)); stick.firstElementChild.style.transform = `translate(${t.dx}px,${t.dy}px)`; }
    });
    view.addEventListener('pointerdown', e => {
      if (document.body.dataset.mode !== 'game') return; e.preventDefault();
      if (e.pointerType === 'mouse') { if (e.button === 0) this.want = true; return; }
      if (this.touch) { this.want = true; return; }
      this.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; stick.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; stick.firstElementChild.style.transform = '';
    });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (this.touch?.id === e.pointerId) this.end(); });
    dash.addEventListener('pointerdown', e => { e.preventDefault(); this.want = true; });
    view.addEventListener('contextmenu', e => e.preventDefault());
    const coarse = matchMedia('(pointer: coarse)'), mark = () => document.body.classList.toggle('touch', coarse.matches); mark(); coarse.addEventListener('change', mark);
  }
  end() { this.touch = null; this.stick.style.display = 'none'; }
  reset() { this.want = false; this.emo = null; this.useMouse = false; this.moved = 0; this.keys.clear(); this.end(); }
  has(l) { return l.some(k => this.keys.has(k)); }
  turn() { if (this.touch) return Math.sign(this.touch.dx) * Math.max(0, (Math.abs(this.touch.dx) - 4) / 42) ** 1.2; const k = (this.has(RIGHT) ? 1 : 0) - (this.has(LEFT) ? 1 : 0); return k || (this.useMouse ? this.mouse : 0); }
  brake() { return this.has(BRAKE) || (this.touch && this.touch.dy > 34 && Math.abs(this.touch.dx) < 40); }
  takeDash() { const w = this.want; this.want = false; return w; }
  takeEmote() { const e = this.emo; this.emo = null; return e; }
}
