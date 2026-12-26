// Teclado, ratón, mando y pantalla táctil: todo termina en un número de botones.
import { B } from './data.js';
const KEYS = { KeyA: B.L, ArrowLeft: B.L, KeyD: B.R, ArrowRight: B.R, KeyW: B.U | B.J, ArrowUp: B.U | B.J, Space: B.J, KeyS: B.D, ArrowDown: B.D, KeyJ: B.H, KeyZ: B.H, KeyK: B.G, KeyX: B.G, KeyL: B.E, ShiftLeft: B.E, ShiftRight: B.E, KeyC: B.E, KeyI: B.S, KeyE: B.S, KeyV: B.S };
export const HELP = [
  ['Moverte', ['A', 'D'], 'o las flechas'], ['Saltar', ['W', 'Espacio'], 'otra vez en el aire: salto doble'], ['Agacharte', ['S'], 'baja de una plataforma o cae más rápido'],
  ['Golpe', ['J', 'Clic'], 'con dirección cambia; mantén para cargar'], ['Agarrar', ['K', 'Clic der.'], 'rival u objeto; otra vez para lanzar'],
  ['Esquivar', ['L', 'Shift'], 'con dirección ruedas o te impulsas en el aire'], ['Especial', ['E', 'I'], 'distinto en cada luchador'], ['Burla', ['1', '2', '3', '4'], 'para calentar al público'], ['Pausa', ['Esc'], 'ajustes y ayuda'],
];
export class Input {
  constructor(canvas) {
    this.down = new Map(); this.latch = 0; this.touch = 0; this.on = false; this.emote = () => {}; this.pause = () => {}; this.isTouch = matchMedia('(pointer: coarse)').matches; this.padStart = false;
    addEventListener('keydown', e => {
      if (e.target instanceof HTMLInputElement && e.target.type === 'text') return; if (e.code === 'Escape') { if (!e.repeat && !document.querySelector('dialog[open]')) { e.preventDefault(); this.pause(); } return; } if (!this.on || e.ctrlKey || e.metaKey || e.altKey) return;
      const b = KEYS[e.code]; if (b) { e.preventDefault(); if (!e.repeat) { this.down.set(e.code, b); this.latch |= b; } } else if (/^Digit[1-4]$/.test(e.code) && !e.repeat) this.emote(+e.code[5] - 1);
    });
    addEventListener('keyup', e => this.down.delete(e.code)); addEventListener('blur', () => { this.down.clear(); this.touch = this.stick = 0; });
    canvas.addEventListener('pointerdown', e => { if (!this.on || e.pointerType === 'touch') return; const b = e.button === 0 ? B.H : e.button === 2 ? B.G : e.button === 1 ? B.S : 0; this.down.set('m' + e.button, b); this.latch |= b; e.preventDefault(); });
    addEventListener('pointerup', e => { if (e.pointerType !== 'touch') this.down.delete('m' + e.button); }); canvas.addEventListener('contextmenu', e => e.preventDefault());
  }
  // Palanca y botones en pantalla
  mount(root, icons) {
    const stick = root.querySelector('.palanca'), knob = stick.querySelector('i'); let id = null, x0 = 0, y0 = 0; this.stick = 0;
    const move = e => { const dx = e.clientX - x0, dy = e.clientY - y0, d = Math.hypot(dx, dy), m = Math.min(1, 46 / (d || 1)); knob.style.transform = `translate(${dx * m}px, ${dy * m}px)`; let b = 0; if (d > 13) { if (Math.abs(dx) > d * .38) b |= dx < 0 ? B.L : B.R; if (dy < -d * .5) b |= B.U; if (dy > d * .6) b |= B.D; } this.stick = b; };
    stick.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; stick.setPointerCapture(id); const r = stick.getBoundingClientRect(); x0 = r.left + r.width / 2; y0 = r.top + r.height / 2; move(e); }); stick.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
    const end = e => { if (e.pointerId === id) { id = null; this.stick = 0; knob.style.transform = ''; } }; stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end); stick.addEventListener('lostpointercapture', end);
    for (const b of root.querySelectorAll('[data-b]')) { const bit = B[b.dataset.b], off = () => { this.touch &= ~bit; b.classList.remove('on'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); this.touch |= bit; this.latch |= bit; b.classList.add('on'); navigator.vibrate?.(8); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off); }
  }
  pad() { let b = 0; const p = navigator.getGamepads?.()?.find?.(p => p?.connected); if (!p) return 0; const h = i => p.buttons[i]?.pressed, x = p.axes[0] || 0, y = p.axes[1] || 0; if (x < -.4 || h(14)) b |= B.L; if (x > .4 || h(15)) b |= B.R; if (y < -.5 || h(12)) b |= B.U; if (y > .5 || h(13)) b |= B.D; if (h(0)) b |= B.J; if (h(2)) b |= B.H; if (h(1)) b |= B.G; if (h(3)) b |= B.S; if (h(4) || h(5) || h(6) || h(7)) b |= B.E; if (h(9) && !this.padStart) this.pause(); this.padStart = !!h(9); return b; }
  read() { const p = this.pad(); if (!this.on) { this.latch = this.touch = this.stick = 0; return 0; } let b = this.latch | this.touch | (this.stick || 0) | p; this.latch = 0; for (const v of this.down.values()) b |= v; if ((b & B.L) && (b & B.R)) b &= ~(B.L | B.R); return b; }
}
