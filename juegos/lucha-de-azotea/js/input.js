// Teclado, ratón, mando y pantalla táctil: todo termina en un número de botones.
import { B } from './data.js';
const KEYS = { KeyA: B.L, ArrowLeft: B.L, KeyD: B.R, ArrowRight: B.R, KeyW: B.U | B.J, ArrowUp: B.U | B.J, Space: B.J, KeyS: B.D, ArrowDown: B.D, KeyJ: B.H, KeyZ: B.H, KeyK: B.G, KeyX: B.G, KeyL: B.E, ShiftLeft: B.E, ShiftRight: B.E, KeyC: B.E, KeyI: B.S, KeyE: B.S, KeyV: B.S };
export const HELP = [
  ['Moverte', ['A', 'D'], 'o las flechas'], ['Saltar', ['W', 'Espacio'], 'otra vez en el aire: salto doble'], ['Agacharte', ['S'], 'baja de una plataforma o cae más rápido'],
  ['Golpe', ['J', 'Clic'], 'con dirección cambia; mantén para cargar'], ['Agarrar', ['K', 'Clic der.'], 'rival u objeto; otra vez para lanzar'],
  ['Esquivar', ['L', 'Shift'], 'con dirección ruedas o te impulsas en el aire'], ['Especial', ['E', 'I'], 'distinto en cada luchador'], ['Burla', ['1', '2', '3', '4'], 'para calentar al público'], ['Pausa', ['Esc'], 'ajustes y ayuda'],
];
// El mismo control según lo que tengas en las manos
export const NAMES = {
  teclas: { mov: ['A', 'D'], dir: ['W', 'A', 'S', 'D'], J: ['Espacio'], H: ['J'], G: ['K'], E: ['L'], S: ['E'] },
  tactil: { mov: ['Palanca'], dir: ['Palanca'], J: ['Salto'], H: ['Golpe'], G: ['Agarre'], E: ['Esquive'], S: ['Especial'] },
  mando: { mov: ['Palanca'], dir: ['Palanca'], J: ['A'], H: ['X'], G: ['B'], E: ['RB'], S: ['Y'] },
};
export const PADHELP = [['Moverte', ['Palanca']], ['Saltar', ['A']], ['Golpe', ['X']], ['Agarrar', ['B']], ['Esquivar', ['RB']], ['Especial', ['Y']], ['Pausa', ['Start']]];
export class Input {
  constructor(canvas) {
    this.down = new Map(); this.latch = 0; this.touch = 0; this.on = false; this.emote = () => {}; this.pause = () => {}; this.isTouch = matchMedia('(pointer: coarse)').matches; this.isPad = false; this.onpad = () => {}; addEventListener('gamepaddisconnected', () => this.usePad(false));
    addEventListener('keydown', e => {
      if (e.isTrusted) this.usePad(false);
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
  // Mando: se lee una vez por cuadro. En la pelea son botones; en los menús, la palanca mueve el foco, A pulsa y B vuelve
  poll() {
    let p = null; for (const q of navigator.getGamepads?.() || []) if (q?.connected) { p = q; break; } this.gp = p; const was = this.padNow || 0; if (!p) { this.padNow = 0; return; }
    const h = i => p.buttons[i]?.pressed, x = p.axes[0] || 0, y = p.axes[1] || 0; let b = 0; if (x < -.4 || h(14)) b |= B.L; if (x > .4 || h(15)) b |= B.R; if (y < -.5 || h(12)) b |= B.U; if (y > .5 || h(13)) b |= B.D; if (h(0)) b |= B.J; if (h(2)) b |= B.H; if (h(1)) b |= B.G; if (h(3)) b |= B.S; if (h(4) || h(5) || h(6) || h(7)) b |= B.E; if (h(9)) b |= 512;
    this.padNow = b; const edge = b & ~was; if (b) this.usePad(true); if (this.on) { this.latch |= edge & 511; if (edge & 512) this.pause(); return; } if (edge) this.menuPad(edge);
  }
  usePad(v) { if (this.isPad !== v) { this.isPad = v; document.body.classList.toggle('mando', v); this.onpad(); } }
  menuPad(e) {
    const dlg = document.querySelector('dialog[open]'), root = dlg || document.querySelector('#' + document.body.dataset.v) || document.body; if (e & 512) return dlg ? dlg.close() : root.querySelector('.grande')?.click(); if (e & B.G) return dlg ? dlg.close() : root.querySelector('[data-atras]')?.click();
    const all = [...root.querySelectorAll('button, input')].filter(n => !n.disabled && !n.closest('fieldset:disabled') && n.type !== 'text' && n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden'), cur = all.includes(document.activeElement) ? document.activeElement : null; if (!cur) return (root.querySelector('.grande') || all[0])?.focus();
    if (e & B.J) return cur.click(); const dx = (e & B.R ? 1 : 0) - (e & B.L ? 1 : 0), dy = (e & B.D ? 1 : 0) - (e & B.U ? 1 : 0); if (!dx && !dy) return; if (dx && cur.type === 'range') { cur.value = +cur.value + dx * .1; cur.dispatchEvent(new Event('input')); return; }
    const mid = n => { const r = n.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [cx, cy] = mid(cur); let best = null, bd = 1e9; for (const n of all) { if (n === cur) continue; const [x, y] = mid(n), f = dx ? (x - cx) * dx : (y - cy) * dy, side = dx ? Math.abs(y - cy) : Math.abs(x - cx); if (f < 4) continue; const d = f + side * 2; if (d < bd) { bd = d; best = n; } } if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
  }
  rumble(ms, k) { try { this.isPad && this.gp?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k * .7 })?.catch?.(() => {}); if (this.isTouch && k > .7) navigator.vibrate?.(ms * .4); } catch { /* sin motor */ } }
  read() { const p = (this.padNow || 0) & 511; if (!this.on) { this.latch = this.touch = this.stick = 0; return 0; } let b = this.latch | this.touch | (this.stick || 0) | p; this.latch = 0; for (const v of this.down.values()) b |= v; if ((b & B.L) && (b & B.R)) b &= ~(B.L | B.R); return b; }
}
