// Teclado, ratón y pantalla táctil. Todo acaba en los mismos seis botones y una dirección.
import { press, dirOf } from './sim.js';
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j', ArrowDown: 'd', KeyS: 'd', KeyF: 'p', KeyJ: 'p', KeyE: 'h', KeyK: 'h', ShiftLeft: 'h', ShiftRight: 'h' };
export class Input {
  constructor(cv, pad, keys) {
    this.k = {}; this.m = {}; this.t = {}; this.tap = {}; this.on = false; this.mouse = null; this.emo = null; this.touch = matchMedia('(pointer: coarse)').matches; this.used = {}; if (this.touch) document.body.classList.add('touch');
    addEventListener('keydown', e => { if (!this.on || e.target.closest?.('input,select,button')) return; const b = KEY[e.code]; if (b) { e.preventDefault(); if (!e.repeat) { this.k[e.code] = 1; this.tap[b] = 1; if (b === 'h') this.mouse = null; } } else if (/^Digit[1-4]$/.test(e.code)) this.emo = +e.code[5] - 1; });
    addEventListener('keyup', e => { delete this.k[e.code]; }); addEventListener('blur', () => this.reset());
    cv.addEventListener('mousemove', e => { this.mouse = [e.clientX, e.clientY]; }); cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('mousedown', e => { if (!this.on || this.lately > performance.now()) return; this.mouse = [e.clientX, e.clientY]; const b = e.button === 2 ? 'p' : 'h'; this.m[b] = 1; this.tap[b] = 1; }); addEventListener('mouseup', e => { delete this.m[e.button === 2 ? 'p' : 'h']; });
    // Palanca: aparece donde se apoya el pulgar izquierdo. Hacia abajo agacha, hacia arriba salta
    const nub = pad.firstElementChild; let id = null, ox = 0, oy = 0, up = false; const move = (x, y) => { let dx = x - ox, dy = y - oy; const d = Math.hypot(dx, dy); if (d > 52) { dx *= 52 / d; dy *= 52 / d; } nub.style.transform = `translate(${dx}px,${dy}px)`; this.t.l = dx < -14; this.t.r = dx > 14; this.t.d = dy > 30; if (dy < -36 && !up) this.tap.j = 1; up = dy < -36; this.t.ju = up; };
    cv.addEventListener('touchstart', e => { e.preventDefault(); this.lately = performance.now() + 900; if (!this.touch) { this.touch = true; document.body.classList.add('touch'); } for (const c of e.changedTouches) if (id === null && c.clientX < innerWidth * 0.55) { id = c.identifier; ox = c.clientX; oy = Math.min(c.clientY, innerHeight - 60); pad.style.left = ox + 'px'; pad.style.top = oy + 'px'; pad.classList.add('on'); move(c.clientX, c.clientY); } }, { passive: false });
    cv.addEventListener('touchmove', e => { e.preventDefault(); for (const c of e.changedTouches) if (c.identifier === id) move(c.clientX, c.clientY); }, { passive: false }); const end = e => { for (const c of e.changedTouches) if (c.identifier === id) { id = null; up = false; nub.style.transform = ''; pad.classList.remove('on'); pad.style.left = pad.style.top = ''; this.t.l = this.t.r = this.t.d = this.t.ju = false; } }; cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
    for (const b of keys.querySelectorAll('button')) { const n = b.dataset.b; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); this.t[n] = 1; this.tap[n] = 1; this.mouse = null; b.classList.add('on'); }); const off = () => { this.t[n] = 0; b.classList.remove('on'); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('contextmenu', e => e.preventDefault()); }
  }
  reset() { this.k = {}; this.m = {}; this.t = {}; this.tap = {}; }
  // Un toque muy breve entre dos pasos también cuenta
  read(dir) { const o = {}; for (const c in this.k) o[KEY[c]] = 1; for (const b in this.m) o[b] = 1; for (const b in this.t) if (this.t[b]) o[b === 'ju' ? 'j' : b] = 1; for (const b in this.tap) { o[b] = 1; this.used[b] = 1; } if (o.l || o.r) this.used.l = 1; if (o.d) this.used.d = 1; this.tap = {}; return press(o, dir); }
  aim(x, y) { return this.mouse ? dirOf(this.mouse[0] - x, this.mouse[1] - y) : null; }
}
