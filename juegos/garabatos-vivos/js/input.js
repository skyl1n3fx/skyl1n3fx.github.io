// Dos botones y nada más. Teclado, ratón y táctil acaban en la misma máscara de bits.
import { B } from './critter.js';
const IMP = ['Space', 'ArrowUp', 'KeyW', 'KeyZ'], ACT = ['KeyX', 'ArrowRight', 'KeyD', 'ShiftLeft', 'ShiftRight', 'Enter'];
export class Input {
  constructor(view, imp, act, { live, emote }) {
    this.on = new Map(); this.tap = 0; const down = (k, b) => { if (!live()) return; this.on.set(k, b); this.tap |= b; }, up = k => this.on.delete(k);
    addEventListener('keydown', e => { if (['INPUT', 'SELECT'].includes(e.target.tagName)) return; const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (n && !e.repeat) emote(n[1] - 1); if (!live()) return; const b = IMP.includes(e.code) ? B.imp : ACT.includes(e.code) ? B.act : 0; if (b) { e.preventDefault(); if (!e.repeat) down(e.code, b); } });
    addEventListener('keyup', e => up(e.code)); addEventListener('blur', () => this.reset());
    view.addEventListener('pointerdown', e => { if (!live()) return; e.preventDefault(); down(e.pointerId, e.pointerType === 'mouse' ? (e.button === 2 ? B.act : B.imp) : e.clientX < innerWidth / 2 ? B.imp : B.act); });
    for (const [el, b] of [[imp, B.imp], [act, B.act]]) { el.addEventListener('pointerdown', e => { e.preventDefault(); down(e.pointerId, b); }); el.addEventListener('contextmenu', e => e.preventDefault()); }
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => up(e.pointerId)); view.addEventListener('contextmenu', e => e.preventDefault());
    const coarse = matchMedia('(pointer: coarse)'), mark = () => document.body.classList.toggle('touch', coarse.matches); mark(); coarse.addEventListener('change', mark);
  }
  bits() { let b = 0; for (const v of this.on.values()) b |= v; return b; }
  // Lo pulsado ahora más cualquier toque tan breve que cayó entre dos pasos
  take() { const b = this.bits() | this.tap; this.tap = 0; return b; }
  reset() { this.on.clear(); this.tap = 0; }
}
