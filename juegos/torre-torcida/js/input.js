// Teclado, ratón y dedo. Todos acaban en las mismas órdenes sobre la torre propia.
export class Input {
  // act: { tower(), rival(x, y), aim(id), world(x), magic(i), emote(i), cycle(), busy(), px(), used(kind) }
  constructor(cv, act) {
    this.keys = new Set(); this.rep = 0; this.touch = null; this.down = false; const on = (t, f, o) => addEventListener(t, f, o); this.act = act;
    on('keydown', e => {
      if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey || act.busy()) return; const T = act.tower(), c = e.code; if (/^(Arrow|Space|Tab)/.test(c)) e.preventDefault(); if (e.repeat || !T) return; this.keys.add(c); const d = this.dir();
      if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(c)) { T.move(d || (c === 'ArrowLeft' || c === 'KeyA' ? -1 : 1)); this.rep = 0.17; act.used('move'); }
      else if (c === 'ArrowUp' || c === 'KeyW' || c === 'KeyX') { T.rotate(-1); act.used('turn'); } else if (c === 'KeyZ') { T.rotate(1); act.used('turn'); }
      else if (c === 'Space') { T.cut(); act.used('cut'); } else if (c === 'ArrowDown' || c === 'KeyS') act.used('fast'); else if (c === 'KeyQ') act.magic(0); else if (c === 'KeyE') act.magic(1); else if (c === 'Tab') act.cycle(); else if (/^Digit[1-4]$/.test(c)) act.emote(+c[5] - 1);
    });
    on('keyup', e => this.keys.delete(e.code)); on('blur', () => { this.keys.clear(); this.touch = null; this.down = false; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      if (act.busy()) return; const r = act.rival(e.clientX, e.clientY); if (r) return act.aim(r); const T = act.tower(); if (!T) return;
      if (e.pointerType === 'mouse') { if (e.button === 2) { T.cut(); act.used('cut'); } else if (e.button === 0) { T.rotate(-1); act.used('turn'); } else if (e.button === 1) { e.preventDefault(); this.down = true; } return; }
      if (this.touch) { T.rotate(-1); act.used('turn'); return; } // segundo dedo: gira sin soltar
      cv.setPointerCapture?.(e.pointerId); this.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: T.tx || 0, piece: T.active, at: performance.now(), far: 0, mode: 0 };
    });
    on('pointermove', e => {
      const T = act.tower(); if (!T || act.busy()) return; if (e.pointerType === 'mouse') { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0 && e.target === cv) { T.aim(act.world(e.clientX)); act.used('move'); } return; }
      const t = this.touch; if (!t || t.id !== e.pointerId) return; const dx = e.clientX - t.x, dy = e.clientY - t.y; t.far = Math.max(t.far, Math.hypot(dx, dy)); if (T.active !== t.piece) { t.piece = T.active; t.tx = T.tx || 0; t.x = e.clientX; t.y = e.clientY; t.mode = 0; this.down = false; return; }
      if (!t.mode && t.far > 9) t.mode = Math.abs(dx) > Math.abs(dy) * 0.8 ? 1 : dy > 0 ? 2 : 3; if (t.mode === 1) { T.aim(t.tx + dx / act.px() * 1.1); act.used('move'); if (dy > 90) this.down = true; } if (t.mode === 2) { this.down = dy > 24; if (Math.abs(dx) > 34) { t.mode = 1; t.x = e.clientX; t.tx = T.tx; this.down = false; } }
    });
    const up = e => { const t = this.touch; if (!t || t.id !== e.pointerId) { if (e.button === 1) this.down = false; return; } this.touch = null; this.down = false; const T = act.tower(), ms = performance.now() - t.at, dy = e.clientY - t.y; if (!T || act.busy() || e.type === 'pointercancel') return; if (t.far < 12 && ms < 350) { T.rotate(-1); act.used('turn'); } else if (t.mode === 2 && ms < 260 && dy > 45) { T.cut(); act.used('cut'); } else if (t.mode === 2) act.used('fast'); };
    on('pointerup', up); on('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); const n = performance.now(); if (n - (this.wh || 0) < 130 || act.busy()) return; this.wh = n; act.tower()?.rotate(e.deltaY > 0 ? -1 : 1); act.used('turn'); }, { passive: false });
  }
  dir() { const k = this.keys; return (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0); }
  update(dt) { const T = this.act.tower(); if (!T) return; T.fast = !this.act.busy() && (this.down || this.keys.has('ArrowDown') || this.keys.has('KeyS')); const d = this.act.busy() ? 0 : this.dir(); if (d && (this.rep -= dt) <= 0) { this.rep = 0.055; T.move(d); } }
}
