// Ratón, dedos y teclado. Arrastrar desde lo tuyo manda hormigas; arrastrar el mantel mueve la vista; dos dedos acercan.
import { at } from './nav.js';
import { FOOD0 } from './sim.js';
export class Input {
  constructor(cv, world, on) {
    Object.assign(this, { cv, world, on, ptr: new Map(), from: new Set(), aim: null, armed: null, mode: null, x: 0, y: 0, keys: new Set(), cursor: null, sel: new Set() });
    cv.addEventListener('pointerdown', e => this.down(e)); addEventListener('pointermove', e => this.move(e)); addEventListener('pointerup', e => this.up(e)); addEventListener('pointercancel', e => { this.ptr.delete(e.pointerId); this.drop(); });
    cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', e => { e.preventDefault(); if (this.live()) this.zoom(Math.exp(Math.sign(e.deltaY) * Math.min(0.24, Math.abs(e.deltaY) * 0.0016)), e.clientX, e.clientY); }, { passive: false });
    addEventListener('blur', () => { this.keys.clear(); this.ptr.clear(); this.drop(); }); addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('keydown', e => this.key(e));
  }
  live() { return this.on.live(); }
  drop() { this.mode = null; this.from.clear(); this.aim = null; this.pinch = null; }
  clear() { this.drop(); this.sel.clear(); this.armed = null; this.cursor = null; }
  // Qué hay bajo el puntero: un hormiguero o una comida. El dedo es más gordo que el ratón.
  under(px, py, touch, food = true) {
    const w = this.world, p = w.pick(px, py), m = this.on.mir(), unit = Math.abs(w.pick(px + 10, py).x - p.x) / 10, r = Math.max(2.7, unit * (touch ? 34 : 24)); let best = null, d0 = r;
    for (const n of m.nests) { const d = Math.hypot(n.x - p.x, n.z - p.z); if (d < d0) { d0 = d; best = { id: n.i, n, x: n.x, z: n.z }; } } if (food) for (const f of m.foods.values()) { const d = Math.hypot(f.x - p.x, f.z - p.z) * 1.15; if (d < d0) { d0 = d; best = { id: f.i, f, x: f.x, z: f.z }; } } return best;
  }
  down(e) {
    this.touch = e.pointerType !== 'mouse'; this.on.any(); if (!this.live()) return; e.preventDefault(); document.activeElement?.blur?.(); try { this.cv.setPointerCapture(e.pointerId); } catch { /* puntero ya soltado */ }
    this.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.x = this.x0 = e.clientX; this.y = this.y0 = e.clientY; this.far = false; this.cursor = null;
    if (this.ptr.size === 2) { this.drop(); this.mode = 'pinch'; const [a, b] = [...this.ptr.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; return; } if (this.ptr.size > 2) return;
    if (this.armed !== null) { this.mode = 'cast'; return; }
    const h = e.button === 2 || e.button === 1 ? null : this.under(e.clientX, e.clientY, this.touch, false); if (h?.n && h.n.o === this.on.mir().c) { this.mode = 'send'; this.from = new Set(this.sel.has(h.id) ? this.sel : [h.id]); this.first = h.id; this.on.grab(h.n); } else this.mode = 'pan';
  }
  move(e) {
    const p = this.ptr.get(e.pointerId); if (!p && this.armed === null) return; const dx = e.clientX - (p?.x ?? e.clientX), dy = e.clientY - (p?.y ?? e.clientY); if (p) { p.x = e.clientX; p.y = e.clientY; } this.x = e.clientX; this.y = e.clientY; if (!p) return; if (Math.hypot(this.x - this.x0, this.y - this.y0) > (this.touch ? 11 : 6)) this.far = true;
    if (this.mode === 'pinch' && this.ptr.size >= 2) { const [a, b] = [...this.ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, q = this.pinch; this.zoom(q.d / Math.max(20, d), x, y, true); this.pan(x - q.x, y - q.y); this.pinch = { d, x, y }; }
    else if (this.mode === 'pan' && this.far) this.pan(dx, dy);
    else if (this.mode === 'send' && this.far) { const h = this.under(this.x, this.y, this.touch); if (h?.n && h.n.o === this.on.mir().c && !this.from.has(h.id)) { this.from.add(h.id); this.on.add(h.n, this.from.size); } }
  }
  up(e) {
    if (!this.ptr.has(e.pointerId)) return; this.ptr.delete(e.pointerId); if (this.mode === 'pinch') { if (!this.ptr.size) this.drop(); return; } const mode = this.mode, far = this.far; if (!this.live()) return this.drop();
    if (mode === 'cast') { const p = this.world.pick(this.x, this.y); this.on.cast(this.armed, p.x, p.z); this.armed = null; }
    else if (mode === 'send') { const h = this.under(this.x, this.y, this.touch); if (!far && h?.id === this.first) this.on.tap(h.n); else if (h) { this.from.delete(h.id); if (this.from.size) { this.on.send([...this.from], h.id); this.sel.clear(); } } else this.on.miss(); }
    else if (mode === 'pan' && !far) { const h = this.under(this.x, this.y, this.touch); if (h && this.sel.size) { this.on.send([...this.sel].filter(i => i !== h.id), h.id); this.sel.clear(); } else this.sel.clear(); this.on.empty(h); }
    this.drop();
  }
  pan(dx, dy) { const w = this.world, a = w.pick(w.w / 2, w.h / 2), b = w.pick(w.w / 2 - dx, w.h / 2 - dy); w.to.x += b.x - a.x; w.to.z += b.z - a.z; w.at.x += b.x - a.x; w.at.z += b.z - a.z; w.bound(); }
  zoom(k, x, y, now) { const w = this.world, p = w.pick(x, y), d0 = w.to.d; w.to.d *= k; w.bound(); const f = 1 - w.to.d / d0; w.to.x += (p.x - w.to.x) * f; w.to.z += (p.z - w.to.z) * f; if (now) { w.at.d = w.to.d; } w.bound(); w.ease = 12; }
  // Destino al que se apunta ahora, para dibujar el rastro
  target() { if (this.mode === 'send' && this.far) return { from: [...this.from], hit: this.under(this.x, this.y, this.touch), p: this.world.pick(this.x, this.y) }; if (this.cursor !== null && this.sel.size) { const m = this.on.mir(), h = this.cursor >= FOOD0 ? m.foods.get(this.cursor) : m.nests[this.cursor]; if (h) return { from: [...this.sel], hit: { id: this.cursor, x: h.x, z: h.z }, p: h }; } if (this.sel.size > 0 && !this.touch && this.hover) return { from: [...this.sel], hit: this.hover, p: this.hover }; return null; }
  arm(k) { this.armed = this.armed === k ? null : k; this.sel.clear(); }
  key(e) {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (!this.live()) return; const m = this.on.mir(), mine = m.nests.filter(n => n.o === m.c); this.keys.add(c); let used = true;
    if (c === 'Tab') { if (mine.length) { const i = mine.findIndex(n => this.sel.has(n.i)), n = mine[(i + (e.shiftKey ? mine.length - 1 : 1)) % mine.length]; this.sel = new Set([n.i]); this.cursor = null; this.on.add(n, 1); } }
    else if (c.startsWith('Arrow')) { if (!this.sel.size && mine.length) this.sel.add(mine[0].i); const from = this.cursor !== null ? (this.cursor >= FOOD0 ? m.foods.get(this.cursor) : m.nests[this.cursor]) : m.nests[[...this.sel][0]]; if (from) { const [ux, uz] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[c]; let best = null, v = 1e9; for (const h of [...m.nests, ...m.foods.values()]) { const dx = h.x - from.x, dz = h.z - from.z, d = Math.hypot(dx, dz), a = (dx * ux + dz * uz) / (d || 1); if (d < 0.5 || (this.cursor !== null && a < 0.35)) continue; const q = d * (2.2 - a * 1.2); if (q < v) { v = q; best = h; } } if (best) { this.cursor = best.i; this.on.add(best, 1); } } }
    else if (c === 'Enter' || c === 'NumpadEnter') { if (this.armed !== null) { const h = this.cursor !== null && (this.cursor >= FOOD0 ? m.foods.get(this.cursor) : m.nests[this.cursor]); if (h) { this.on.cast(this.armed, h.x, h.z); this.armed = null; } } else if (this.cursor !== null && this.sel.size) this.on.send([...this.sel].filter(i => i !== this.cursor), this.cursor); }
    else if (c === 'KeyG') this.all(); else if (/^Key[ZXC]$/.test(c)) this.on.frac([0.25, 0.5, 1]['ZXC'.indexOf(c[3])]); else if (/^Digit[1-3]$/.test(c)) this.on.arm(+c[5] - 1); else if (/^Digit[4-9]$/.test(c)) this.on.emote(+c[5] - 4); else if (c === 'KeyT') this.on.faces(); else if (c === 'KeyM') this.on.mute(); else if (c === 'Space') this.on.home(); else if (c === 'KeyQ' && this.sel.size) this.on.tap(m.nests[[...this.sel][0]]); else if (!/^Key[WASD]$|^(Numpad)?(Add|Subtract)$|^Equal$|^Minus$/.test(c)) used = false;
    if (used) e.preventDefault();
  }
  all() { const m = this.on.mir(); this.sel = new Set(m.nests.filter(n => n.o === m.c).map(n => n.i)); this.on.all(this.sel.size); }
  tick(dt) { if (!this.live()) return; const k = this.keys, h = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0), v = (k.has('KeyS') ? 1 : 0) - (k.has('KeyW') ? 1 : 0), z = (k.has('Minus') || k.has('NumpadSubtract') ? 1 : 0) - (k.has('Equal') || k.has('NumpadAdd') ? 1 : 0), w = this.world; if (h || v) { w.to.x += h * w.to.d * 0.6 * dt; w.to.z += v * w.to.d * 0.6 * dt; w.bound(); } if (z) this.zoom(Math.exp(z * dt * 1.6), w.w / 2, w.h / 2); for (const i of this.sel) if (this.on.mir().nests[i]?.o !== this.on.mir().c) this.sel.delete(i); for (const i of this.from) if (this.on.mir().nests[i]?.o !== this.on.mir().c) this.from.delete(i); if (this.mode === 'send' && !this.from.size) this.drop(); }
}
export const line = (a, b) => { const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5)), x = new Float32Array(n), z = new Float32Array(n); for (let i = 0; i < n; i++) { x[i] = a.x + (b.x - a.x) * i / (n - 1); z[i] = a.z + (b.z - a.z) * i / (n - 1); } return { len: Math.max(0.1, Math.hypot(b.x - a.x, b.z - a.z)), n, x, z }; };
export { at };
