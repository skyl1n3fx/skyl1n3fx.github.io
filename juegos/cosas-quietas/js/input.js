// Teclado, ratón y táctil, reducidos a: moverse, mirar, mantener la acción principal y una cola de órdenes.
const typing = e => ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName);
const KEYS = { KeyF: 'f', KeyE: 'e', KeyC: 'y', KeyX: 'x', Space: 'salto', ShiftLeft: 'd', ShiftRight: 'd', Digit1: 'g0', Digit2: 'g1', Digit3: 'g2', Digit4: 'g3' };
export class Input {
  constructor(view, stick, { active, on, look }) {
    this.k = new Set(); this.hold = false; this.dx = this.dy = 0; this.spin = 0; this.stick = stick; this.t = null; this.eye = null; this.view = view; this.active = active; this.drag = false; this.jump = false; this.touch = matchMedia('(pointer: coarse)').matches; const body = document.body.classList; body.toggle('tactil', this.touch);
    addEventListener('keydown', e => { if (typing(e) || !active()) return; if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; this.k.add(e.code); const a = KEYS[e.code]; if (a) on(a); });
    addEventListener('keyup', e => this.k.delete(e.code)); addEventListener('blur', () => this.reset());
    view.addEventListener('contextmenu', e => e.preventDefault());
    view.addEventListener('mousedown', e => { if (!active() || this.touch) return; e.preventDefault(); document.activeElement?.blur?.(); if (!this.locked && !this.nolock) { this.lock(); this.drag = true; return; } if (e.button === 0) { this.hold = true; on('clic'); } else if (e.button === 2) on('dcho'); this.drag = true; });
    addEventListener('mouseup', e => { if (e.button === 0) this.hold = false; this.drag = false; });
    addEventListener('mousemove', e => { if (!active() || this.touch || !(this.locked || this.drag || this.nolock)) return; if (Math.abs(e.movementX) > 300) return; this.dx += e.movementX; this.dy += e.movementY; });
    view.addEventListener('wheel', e => { if (active()) this.spin += Math.sign(e.deltaY) * .3; }, { passive: true });
    document.addEventListener('pointerlockchange', () => look(this.locked)); document.addEventListener('pointerlockerror', () => { this.nolock = true; });
    // Táctil: mitad izquierda, palanca; mitad derecha, mirar (un toque corto es la acción principal)
    view.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !active()) return; if (!this.touch) { this.touch = true; body.add('tactil'); } e.preventDefault(); if (e.clientX < innerWidth * .42 && !this.t) { this.t = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; stick.hidden = false; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.firstElementChild.style.transform = ''; } else if (!this.eye) this.eye = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, far: 0 }; });
    addEventListener('pointermove', e => { const t = this.t, y = this.eye; if (t?.id === e.pointerId) { let x = e.clientX - t.x, z = e.clientY - t.y; const l = Math.hypot(x, z); if (l > 46) { x *= 46 / l; z *= 46 / l; } t.dx = x / 46; t.dy = z / 46; stick.firstElementChild.style.transform = `translate(${x}px,${z}px)`; } else if (y?.id === e.pointerId) { const x = e.clientX - y.x, z = e.clientY - y.y; y.x = e.clientX; y.y = e.clientY; y.far += Math.abs(x) + Math.abs(z); this.dx += x * 2.6; this.dy += z * 2.6; } });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (this.t?.id === e.pointerId) { this.t = null; stick.hidden = true; } if (this.eye?.id === e.pointerId) { if (n === 'pointerup' && this.eye.far < 14 && e.timeStamp - this.eye.at < 320) on('toque'); this.eye = null; } });
  }
  get locked() { return document.pointerLockElement === this.view; }
  lock() { if (this.touch || !this.view.requestPointerLock) { this.nolock = !this.touch; return; } try { this.view.requestPointerLock()?.catch?.(() => {}); } catch { this.nolock = true; } }
  free() { if (this.locked) document.exitPointerLock(); }
  reset() { this.k.clear(); this.hold = false; this.drag = false; this.t = this.eye = null; this.stick.hidden = true; this.dx = this.dy = this.spin = 0; }
  has(...l) { return l.some(k => this.k.has(k)); }
  axes() { if (this.t) return [this.t.dx, -this.t.dy]; return [(this.has('KeyD', 'ArrowRight') ? 1 : 0) - (this.has('KeyA', 'ArrowLeft') ? 1 : 0), (this.has('KeyW', 'ArrowUp') ? 1 : 0) - (this.has('KeyS', 'ArrowDown') ? 1 : 0)]; }
  turn() { return (this.has('KeyQ') ? 1 : 0) - (this.has('KeyR') ? 1 : 0); }
}
