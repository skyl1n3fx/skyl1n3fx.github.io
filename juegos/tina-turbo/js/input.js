// Teclado, ratón, mando y pantalla táctil, reunidos en un solo estado.
export const K = { steer: 0, gas: 0, brake: 0, drift: false, look: false };
const down = new Set(), M = { x: 0, on: false, drift: false, brake: false }, Tch = { on: false, id: null, x0: 0, st: 0, drift: false, brake: false };
let act = () => {}, st = 0, live = () => false, padB = 0; export const cfg = { mode: 'teclado' }; export const isTouch = matchMedia('(pointer: coarse)').matches;
const MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'j', ShiftLeft: 'j', ShiftRight: 'j', KeyC: 'c' }, ACT = { KeyE: 'item', Enter: 'item', KeyQ: 'back', KeyR: 'rescue', KeyH: 'horn', Escape: 'pause', KeyP: 'pause', KeyM: 'mute' };
export function init(canvas, onAct, isLive) {
  act = onAct; live = isLive;
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.code === 'Escape' || e.code === 'KeyM') { if (!e.repeat) act(ACT[e.code]); return; } if (!live()) return; if (MAP[e.code]) { down.add(MAP[e.code]); e.preventDefault(); } else if (ACT[e.code]) { e.preventDefault(); if (!e.repeat) act(ACT[e.code]); } });
  addEventListener('keyup', e => down.delete(MAP[e.code])); addEventListener('blur', () => { down.clear(); M.drift = M.brake = false; });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') M.x = Math.max(-1, Math.min(1, (e.clientX / innerWidth - .5) * 3)); });
  canvas.addEventListener('pointerdown', e => {
    if (!live()) return; if (e.pointerType === 'mouse') { if (cfg.mode === 'raton') { if (e.button === 0) M.drift = true; if (e.button === 2) act('item'); } else if (e.button === 0) act('item'); return; }
    if (Tch.id === null && e.clientX < innerWidth * .55) { Tch.id = e.pointerId; Tch.x0 = e.clientX; Tch.st = 0; stick(e.clientX, e.clientY, 0); }
  });
  addEventListener('pointermove', e => { if (e.pointerId === Tch.id) { const r = 56, d = e.clientX - Tch.x0; if (Math.abs(d) > r * 1.4) Tch.x0 = e.clientX - Math.sign(d) * r * 1.4; Tch.st = Math.max(-1, Math.min(1, d / r)); stick(null, null, Tch.st); } });
  const up = e => { M.drift = false; if (e.pointerId === Tch.id) { Tch.id = null; Tch.st = 0; document.getElementById('palanca').hidden = true; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());
  if (isTouch) { Tch.on = true; document.body.classList.add('tactil'); for (const [id, k] of [['t-derrape', 'drift'], ['t-freno', 'brake']]) { const b = document.getElementById(id); b.addEventListener('pointerdown', e => { e.preventDefault(); Tch[k] = true; b.classList.add('on'); b.setPointerCapture(e.pointerId); }); const f = () => { Tch[k] = false; b.classList.remove('on'); }; b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f); } }
}
export const autoGas = () => Tch.on || cfg.mode === 'raton'; // ahí se acelera solo
function stick(x, y, v) { const p = document.getElementById('palanca'); if (x !== null) { p.hidden = false; p.style.left = x + 'px'; p.style.top = y + 'px'; } p.firstElementChild.style.transform = `translate(${v * 34}px,0)`; }
export function read(dt) {
  let s = (down.has('r') ? 1 : 0) - (down.has('l') ? 1 : 0), g = down.has('u') ? 1 : 0, b = down.has('d') ? 1 : 0, j = down.has('j'), an = false;
  if (cfg.mode === 'raton' && !Tch.on) { if (!s) { s = Math.abs(M.x) < .06 ? 0 : M.x; an = true; } if (!b) g = 1; j ||= M.drift; }
  if (Tch.on) { s = s || Tch.st; an = true; b = b || (Tch.brake ? 1 : 0); g = b ? 0 : 1; j ||= Tch.drift; }
  const p = navigator.getGamepads?.()[0]; let look = down.has('c');
  if (p) { const x = p.axes[0] || 0; if (Math.abs(x) > .15) { s = x; an = true; } const B = i => p.buttons[i]?.pressed; if (B(7) || B(0)) g = 1; if (B(6) || B(1)) b = 1; if (B(5)) j = true; if (B(3)) look = true; const n = (B(2) ? 1 : 0) | (B(4) ? 2 : 0) | (B(9) ? 4 : 0); if (n & ~padB & 3) act('item'); if (n & ~padB & 4) act('pause'); padB = n; }
  st += (s - st) * (1 - Math.exp(-dt * (an ? 18 : 11))); K.steer = Math.abs(st) < .02 ? 0 : st; if (j && Math.abs(s) > .3) K.steer = Math.sign(s) * Math.max(.4, Math.abs(K.steer)); K.gas = g; K.brake = b; K.drift = j; K.look = look; return K;
}
