// Teclado, ratón y dedos en un mismo juego de mandos.
export const HELP = [
  ['Moverse', ['A', 'D']], ['Subir y bajar escaleras', ['W', 'S']], ['Saltar o disparar', ['Espacio']], ['Usar, tomar, soltar', ['E']], ['Pedir manos en una estación', ['1', 'a', '6']], ['Pausa', ['Esc']],
];
const K = { KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', Space: 'j', KeyE: 'e', Enter: 'e' };
export class Input {
  constructor(cv) {
    this.k = {}; this.hit = {}; this.on = false; this.touch = matchMedia('(pointer: coarse)').matches; this.mouse = { x: 0, y: 0, at: -1e9, down: false }; this.stick = { x: 0, y: 0, id: null }; this.call = () => {}; this.click = () => false; this.pause = () => {}; this.keyAt = 0;
    addEventListener('keydown', e => {
      if (e.target.closest?.('input,select')) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (!document.querySelector('dialog[open]')) e.preventDefault(); if (!e.repeat) this.pause(); return; }
      if (!this.on || e.ctrlKey || e.metaKey || e.altKey) return; const d = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (d) { if (!e.repeat) this.call(+d[1] - 1); return; } const k = K[e.code]; if (!k || ((e.code === 'Space' || e.code === 'Enter') && e.target.closest?.('button'))) return; e.preventDefault(); if (!e.repeat) { this.k[k] = true; this.hit[k] = true; if (k !== 'e' && k !== 'j') this.keyAt = performance.now(); }
    });
    addEventListener('keyup', e => { const k = K[e.code]; if (k) this.k[k] = false; }); addEventListener('blur', () => this.clear());
    cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') Object.assign(this.mouse, { x: e.clientX, y: e.clientY, at: performance.now() }); });
    cv.addEventListener('pointerdown', e => { if (!this.on) return; if (e.pointerType === 'mouse') { if (e.button) return; Object.assign(this.mouse, { x: e.clientX, y: e.clientY, at: performance.now() }); if (!this.click(e.clientX, e.clientY, false)) { this.mouse.down = true; this.hit.f = true; } } else this.click(e.clientX, e.clientY, true); });
    addEventListener('pointerup', e => { if (e.pointerType === 'mouse') this.mouse.down = false; }); cv.addEventListener('contextmenu', e => e.preventDefault());
  }
  mount(zone, knob, bj, be) {
    const S = this.stick, set = e => { const r = zone.getBoundingClientRect(), R = 52; let x = e.clientX - S.cx, y = e.clientY - S.cy; const d = Math.hypot(x, y); if (d > R) { x *= R / d; y *= R / d; } S.x = x / R; S.y = y / R; knob.style.transform = `translate(${S.cx - r.left + x}px, ${S.cy - r.top + y}px)`; };
    zone.addEventListener('pointerdown', e => { e.preventDefault(); const r = zone.getBoundingClientRect(); S.id = e.pointerId; S.cx = Math.max(r.left + 60, Math.min(r.right - 60, e.clientX)); S.cy = Math.max(r.top + 60, Math.min(r.bottom - 60, e.clientY)); try { zone.setPointerCapture(e.pointerId); } catch { /* nada */ } knob.classList.add('on'); set(e); });
    zone.addEventListener('pointermove', e => { if (e.pointerId === S.id) set(e); }); const up = e => { if (e.pointerId === S.id) { S.id = null; S.x = S.y = 0; knob.classList.remove('on'); knob.style.transform = ''; } }; zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
    for (const [b, k] of [[bj, 'j'], [be, 'e']]) { b.addEventListener('pointerdown', e => { e.preventDefault(); this.k[k] = true; this.hit[k] = true; b.classList.add('ya'); }); const off = () => { this.k[k] = false; b.classList.remove('ya'); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off); b.addEventListener('contextmenu', e => e.preventDefault()); }
  }
  clear() { this.k = {}; this.hit = {}; this.mouse.down = false; }
  read() {
    if (!this.on) { this.hit = {}; return { x: 0, y: 0, up: false, down: false, jump: false, use: false, useHeld: false, fire: false, fired: false, stick: null }; }
    const k = this.k, h = this.hit, S = this.stick, sx = Math.abs(S.x) > .28 ? S.x : 0, sy = Math.abs(S.y) > .5 ? S.y : 0; this.hit = {};
    return { x: (k.r ? 1 : 0) - (k.l ? 1 : 0) || (sx ? Math.sign(sx) : 0), y: (k.d ? 1 : 0) - (k.u ? 1 : 0) || (sy ? Math.sign(sy) : 0), up: !!k.u || sy < 0, down: !!k.d || sy > 0, jump: !!h.j, use: !!h.e, useHeld: !!k.e, fire: !!k.j || this.mouse.down, fired: !!h.j || !!h.f, upHit: !!h.u, stick: S.id !== null && Math.hypot(S.x, S.y) > .35 ? S : null };
  }
}
