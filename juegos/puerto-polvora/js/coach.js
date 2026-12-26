// Tutorial de la primera partida: una orden cada vez, que se tacha al cumplirla. Nunca detiene el juego.
const K = t => ({ k: t }), S = [
  { key: [K('W'), K('A'), K('S'), K('D'), ' para moverte, el ratón para mirar'], tap: 'Arrastra a la izquierda para moverte y a la derecha para mirar', on: ['stick'], done: s => s.walked > 5 && s.turned > 0.6 },
  { key: [K('Clic'), ' dispara. Apunta a la cabeza'], tap: 'El botón rojo dispara. Arrástralo para apuntar sin soltar', on: ['tfire'], done: s => s.shots > 2 },
  { key: ['Mantén ', K('Clic der.'), ' para apuntar mejor'], tap: 'La lupa apunta y afina el tiro', on: ['tads'], done: s => s.aimed > 0.4 },
  { key: [K('Espacio'), ' salta y ', K('Mayús'), ' corriendo te desliza'], tap: 'Con las flechas saltas y te deslizas', on: ['tjump', 'tslide'], done: s => s.slid || s.jumps > 1 },
  { key: [K('1'), ' a ', K('8'), ' o la rueda cambian de arma'], tap: 'Toca un arma para cambiarla', on: ['slots'], done: s => s.swaps > 0 },
  { key: [K('G'), ' lanza una granada: rebota y estalla'], tap: 'Este botón lanza una granada: rebota y estalla', on: ['tnade'], done: s => s.nades > 0 },
  { key: ['Las cajas blancas curan y las verdes dan cohetes y granadas'], tap: 'Las cajas blancas curan y las verdes dan cohetes y granadas', on: [], done: (s, t) => t > 5 },
];
export class Coach {
  constructor(el, { touch, finished, sound }) { this.el = el; this.touch = touch; this.finished = finished; this.sound = sound; this.i = -1; this.end = 0; }
  start() { this.s = { walked: 0, turned: 0, shots: 0, aimed: 0, slid: false, jumps: 0, swaps: 0, nades: 0 }; this.i = -1; this.next(); }
  stop() { this.mark(false); this.i = -1; this.s = null; this.el.className = ''; }
  mark(on) { for (const id of S[this.i]?.on || []) document.getElementById(id).classList.toggle('hint', on && this.touch); }
  next() {
    this.mark(false); this.i++; this.t = 0; this.end = 0; const p = S[this.i]; if (!p) { this.stop(); this.finished(); return; }
    this.el.replaceChildren(...(this.touch ? [p.tap] : p.key).map(x => { if (typeof x === 'string') return document.createTextNode(x); const k = document.createElement('kbd'); k.textContent = x.k; return k; }));
    this.el.className = 'on'; this.mark(true);
  }
  update(dt) {
    if (!this.s) return; this.t += dt;
    if (this.end) { if ((this.end -= dt) <= 0) this.next(); return; }
    if (S[this.i].done(this.s, this.t) && this.t > 0.8) { this.end = 0.7; this.el.className = 'on did'; this.sound(); } else if (this.t > 14) this.next();
  }
}
