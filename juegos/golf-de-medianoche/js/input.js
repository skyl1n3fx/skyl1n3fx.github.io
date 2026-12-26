// Ratón, dedo y teclado. Arrastrar apunta y mide la fuerza; botón derecho o dos dedos giran la cámara.
export const K = new Set(), touch = { on: matchMedia('(pointer: coarse)').matches };
export const A = { on: false, dx: 0, dy: 0, x: 0, y: 0 }; // tirachinas en curso, en píxeles
let H = {}; const P = new Map(); let orb = null;
export function init(el, h) {
  H = h; const body = document.body, mark = t => { if (touch.on !== t) { touch.on = t; } body.classList.toggle('dedo', t); }; mark(touch.on);
  const drop = () => { if (A.on) { A.on = false; body.classList.remove('apunta'); H.cancel(); } };
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => {
    mark(e.pointerType !== 'mouse'); try { el.setPointerCapture(e.pointerId); } catch { /* el puntero ya no existe */ } P.set(e.pointerId, { x: e.clientX, y: e.clientY }); H.touch();
    if (e.pointerType === 'mouse' && e.button !== 0) { drop(); orb = { x: e.clientX, y: e.clientY }; return; }
    if (P.size === 2) { drop(); const [a, b] = [...P.values()]; orb = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; return; }
    if (P.size === 1 && H.canAim()) { Object.assign(A, { on: true, dx: 0, dy: 0, x: e.clientX, y: e.clientY }); body.classList.add('apunta'); } else if (P.size === 1) orb = { x: e.clientX, y: e.clientY };
  });
  el.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
    if (orb) { const l = [...P.values()], x = l.length > 1 ? (l[0].x + l[1].x) / 2 : p.x, y = l.length > 1 ? (l[0].y + l[1].y) / 2 : p.y; H.orbit(x - orb.x, y - orb.y); orb.x = x; orb.y = y; if (l.length > 1 && orb.d) { const d = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y); H.zoom(orb.d / Math.max(20, d)); orb.d = d; } } else if (A.on) { A.dx = e.clientX - A.x; A.dy = e.clientY - A.y; }
  });
  const up = e => { if (!P.delete(e.pointerId)) return; if (!P.size) orb = null; else if (orb) { const [r] = P.values(); orb = { x: r.x, y: r.y }; } // al levantar un dedo, la cámara no salta hacia el otro
    if (A.on) { A.on = false; body.classList.remove('apunta'); if (e.type === 'pointerup') H.release(A.dx, A.dy); else H.cancel(); } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); H.zoom(1 + Math.sign(e.deltaY) * .09); }, { passive: false });
  addEventListener('keydown', e => {
    const t = e.target.tagName; if ((t === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox') || t === 'SELECT') return; if (e.code === 'Escape' && A.on) { drop(); return; }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && H.playing()) { e.preventDefault(); document.activeElement?.blur?.(); } if (e.repeat) return; K.add(e.code); H.key(e.code);
  });
  addEventListener('keyup', e => { K.delete(e.code); if (H.playing() && e.code === 'Space') e.preventDefault(); H.keyup(e.code); });
  addEventListener('blur', () => { K.clear(); P.clear(); orb = null; drop(); H.blur(); });
}
export const cancel = () => { A.on = false; K.clear(); document.body.classList.remove('apunta'); };
