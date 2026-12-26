// Sala: el árbitro de una partida. Puro (sin DOM ni red), así que se prueba con Node.
// Manda en quién está, en qué fase vamos y en qué entradas son válidas; las reglas del prototipo solo ven su propio estado.
export const VERSION = 1, HZ = 20;
const LETRAS = ['a', 'b', 'c', 'd'], NOMBRES = ['Rulo', 'Pipa', 'Chispa', 'Moka', 'Tito', 'Nube', 'Coco', 'Lima', 'Brasa', 'Pulga', 'Tofu', 'Zurdo', 'Menta', 'Gofio', 'Tuerca', 'Miga'];

export function azar(semilla) {
  let a = semilla | 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const acota = (v, a, b) => Math.max(a, Math.min(b, v));
export const nombreLimpio = n => (typeof n === 'string' ? n.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14) : '') || 'Alguien';
const num = (v, a, b, si = 0) => (Number.isFinite(v) ? acota(v, a, b) : si);
export const redondo = o => JSON.stringify(o, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v));

// Entrada común: palanca x,y (longitud máxima 1); puntero px,py en unidades del mundo o null; p = puntero apretado; a,b,c,d = botones
export function entradaBase(def, m) {
  m = m && typeof m === 'object' ? m : {};
  let x = num(m.x, -1, 1), y = num(m.y, -1, 1); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  const { w, h } = def.mundo, e = { x, y, px: null, py: null, p: m.p === true };
  if (Number.isFinite(m.px) && Number.isFinite(m.py)) { e.px = acota(m.px, -w, 2 * w); e.py = acota(m.py, -h, 2 * h); }
  for (const k of LETRAS) e[k] = m[k] === true;
  return e;
}
export function validar(def, m) {
  const base = entradaBase(def, m); if (!def.reglas.validarEntrada) return base;
  let e; try { e = def.reglas.validarEntrada(m && typeof m === 'object' ? m : {}, base); } catch { e = null; }
  return e && typeof e === 'object' ? e : base;
}

// foto: partida que se hereda al relevar al anfitrión. auto: 'demo' (menú), 'linea' (nadie tiene que pulsar para seguir) o false
export class Sala {
  constructor(def, { semilla = (Math.random() * 2 ** 31) | 0, plazas = def.plazas ?? def.max, auto = false, foto = null, yo = null } = {}) {
    this.def = def; this.rng = azar(semilla); this.plazas = acota(plazas, def.min, def.max); this.auto = auto;
    this.lista = []; this.cuentaId = 0; this.fase = 'sala'; this.resta = 0; this.ronda = 0; this.h = 0; this.e = null; this.fin = null; this.eventos = []; this.nEvento = 0; this.jugado = 0;
    this.entrada = {}; this.pulso = {}; this.memoria = {}; this.acuse = {};
    const rng = this.rng;
    this.u = { rng, entre: (a, b) => a + rng() * (b - a), elige: l => l[Math.floor(rng() * l.length)], emitir: (t, d = {}, para = null) => this.emitir(t, d, para) };
    if (foto) this.heredar(foto, yo);
  }
  emitir(t, d, para = null) { this.eventos.push({ i: ++this.nEvento, h: this.h, t, d, para }); }

  // ---- quién está ----
  humanos() { return this.lista.filter(j => !j.bot); }
  de(id) { return this.lista.find(j => j.id === id); }
  nuevo(nombre, bot) {
    const usados = new Set(this.lista.map(j => j.color)); let color = 0; while (usados.has(color)) color++;
    const j = { id: 'j' + ++this.cuentaId, nombre, color, bot, gana: 0, listo: false }; this.lista.push(j); return j;
  }
  nombreBot() { const usados = new Set(this.lista.map(j => j.nombre)), l = NOMBRES.filter(n => !usados.has(n)); return l.length ? this.u.elige(l) : 'Bot'; }
  // Quien llega toma el sitio de un bot (mejor uno que siga en juego), con su cuerpo y sus puntos. Sin bots, entra como nuevo.
  meter(nombre, antes = null) {
    const bots = this.lista.filter(j => j.bot), vivo = b => { try { return !this.e || !this.def.reglas.activo || this.def.reglas.activo(this.e, b.id); } catch { return true; } };
    let j = bots.find(b => b.id === antes) || bots.find(vivo) || bots[0];
    if (j) { if (j.id !== antes) j.gana = 0; j.bot = false; j.nombre = nombre; j.listo = false; }
    else { if (this.lista.length >= this.def.max) return null; j = this.nuevo(nombre, false); if (this.e && this.fase !== 'sala') this.def.reglas.entrar(this.e, this.ficha(j, true), this.u); }
    delete this.entrada[j.id]; delete this.pulso[j.id]; delete this.acuse[j.id]; return j.id;
  }
  // Quien se va deja un bot con su cuerpo; el sobrante se retira al empezar la ronda siguiente
  sacar(id) {
    const j = this.de(id); if (!j || j.bot) return;
    j.bot = true; j.nombre = this.nombreBot(); j.listo = false; this.memoria[id] = {}; delete this.entrada[id]; delete this.pulso[id]; delete this.acuse[id];
    if (this.fase === 'sala') this.ajustar();
  }
  ponerPlazas(n) { this.plazas = acota(n, this.def.min, this.def.max); if (this.fase === 'sala') this.ajustar(); }
  ajustar() {
    const meta = Math.max(this.plazas, this.def.min);
    for (let i = this.lista.length - 1; i >= 0 && this.lista.length > meta; i--) if (this.lista[i].bot) this.lista.splice(i, 1);
    while (this.lista.length < meta) this.nuevo(this.nombreBot(), true);
  }
  ficha(j, tarde = false) { return { id: j.id, i: this.lista.indexOf(j), n: this.lista.length, bot: j.bot, tarde }; }

  // ---- fases: sala > cuenta > juego > cierre > fin ----
  empezar(cuenta = 3.2) {
    this.ajustar(); this.ronda++; this.fin = null; this.memoria = {}; this.pulso = {}; this.jugado = 0;
    const r = this.def.reglas; this.e = r.crear(this.u, { ronda: this.ronda, n: this.lista.length }); this.e.jugadores ??= {};
    if (this.def.duracion) this.e.reloj = this.def.duracion;
    for (const j of this.lista) { j.listo = false; this.memoria[j.id] = {}; r.entrar(this.e, this.ficha(j), this.u); }
    r.empezar?.(this.e, this.u); this.fase = 'cuenta'; this.resta = cuenta;
  }
  heredar(foto, yo) {
    this.lista = foto.lista.map(j => ({ ...j, bot: true, listo: false, nombre: j.bot || j.id === yo ? j.nombre : this.nombreBot() }));
    this.cuentaId = Math.max(0, ...this.lista.map(j => +j.id.slice(1) || 0)); this.ronda = foto.ronda; this.fase = foto.fase; this.resta = foto.resta; this.fin = foto.fin; this.jugado = foto.jugado || 0;
    const r = this.def.reglas; for (const j of this.lista) this.memoria[j.id] = {};
    // Con información oculta nadie tiene la foto completa: la ronda empieza de nuevo
    if (r.instantanea && !r.restaurar) { if (this.fase === 'sala') return; this.empezar(); return; }
    this.e = r.restaurar ? r.restaurar(foto.e, this.u) : foto.e; if (!this.e && this.fase !== 'sala') this.empezar();
  }
  foto() { return { e: this.e, lista: this.lista, fase: this.fase, resta: this.resta, ronda: this.ronda, fin: this.fin, jugado: this.jugado }; }

  // ---- entradas ----
  recibir(id, m) {
    const j = this.de(id); if (!j || j.bot || !m || typeof m !== 'object') return;
    if (m.t === 'e') { this.poner(id, validar(this.def, m.e)); if (Number.isInteger(m.n)) this.acuse[id] = { n: m.n, h: this.h }; }
    else if (m.t === 'listo' && this.fase === 'fin') { j.listo = true; }
  }
  // Guarda los toques cortos: un botón apretado y soltado entre dos pasos no se pierde
  poner(id, e) {
    const v = this.entrada[id] || {}, p = (this.pulso[id] ??= {}); for (const k of ['p', ...LETRAS]) if (e[k] && !v[k]) p[k] = true;
    this.entrada[id] = e;
  }
  lee(id) { const e = this.entrada[id] || entradaBase(this.def), p = this.pulso[id] || {}; this.pulso[id] = {}; return { ...e, pulso: p }; }

  // ---- el paso del tiempo ----
  paso(dt) {
    this.h += dt; while (this.eventos.length && this.eventos[0].h < this.h - 3) this.eventos.shift();
    if (this.fase === 'sala') return;
    if (this.fase === 'fin') {
      this.resta = Math.max(0, this.resta - dt); const h = this.humanos(), todos = h.length && h.every(j => j.listo);
      if (todos || (this.resta <= 0 && (this.auto || h.some(j => j.listo)))) this.empezar(); return; // en sala privada, una persona ausente no bloquea la revancha
    }
    const r = this.def.reglas, u = this.u;
    if (this.fase === 'cuenta') { this.resta -= dt; for (const j of this.lista) this.pulso[j.id] = {}; if (this.resta <= 0) { this.fase = 'juego'; this.resta = 0; this.emitir('_ya', {}); } return; }
    const ent = {}, juega = this.fase === 'juego';
    for (const j of this.lista) {
      if (!juega) { ent[j.id] = { ...entradaBase(this.def), pulso: {} }; continue; }
      if (j.bot) this.poner(j.id, validar(this.def, r.bot(this.e, j.id, this.memoria[j.id] ??= {}, u, dt)));
      ent[j.id] = this.lee(j.id);
    }
    r.tick(this.e, dt, ent, u);
    if (juega) {
      this.jugado += dt; if (this.def.duracion) this.e.reloj = Math.max(0, this.e.reloj - dt);
      let f = r.resultado(this.e, u); if (!f && ((this.def.duracion && this.jugado > this.def.duracion + 20) || this.jugado > 300)) f = { puntos: {} }; // ninguna partida se queda colgada
      if (f) { this.fin = this.normal(f); this.fase = 'cierre'; this.resta = this.def.cierre ?? 1.8; this.emitir('_fin', {}); }
    } else if ((this.resta -= dt) <= 0) {
      this.fase = 'fin'; this.resta = this.auto === 'demo' ? 1.5 : 14; for (const id of this.fin.ganadores) { const j = this.de(id); if (j) j.gana++; }
    }
  }
  normal(f) {
    const puntos = {}; for (const j of this.lista) puntos[j.id] = num(f.puntos?.[j.id], -1e6, 1e6);
    let g = f.ganadores; if (!g) { const m = Math.max(...Object.values(puntos)); g = m > 0 ? Object.keys(puntos).filter(k => puntos[k] === m) : []; }
    return { puntos, ganadores: g.filter(id => this.de(id)), frase: String(f.frase || '').slice(0, 90), exito: f.exito ?? null };
  }
  avanzar(dt) { dt = Math.min(dt, 0.5); while (dt > 1e-6) { const d = Math.min(dt, 1 / 30); this.paso(d); dt -= d; } }
  estadoPara(id) { const r = this.def.reglas; return this.e && r.instantanea && this.fase !== 'cierre' && this.fase !== 'fin' ? r.instantanea(this.e, id) : this.e; }
  vista(id) { return { e: this.estadoPara(id), fase: this.fase, resta: this.resta, ronda: this.ronda, lista: this.lista, fin: this.fin }; }

  // ---- lo que viaja ---- memo guarda lo último enviado a cada persona: solo viajan las claves del estado que cambiaron
  paquete(id, memo) {
    if (memo.ronda !== this.ronda) { memo.ronda = this.ronda; memo.k = {}; }
    memo.k ??= {}; memo.ev ??= this.nEvento;
    const m = { t: 's', h: this.h, f: this.fase, q: this.resta, n: this.ronda, j: this.jugado }, ac = this.acuse[id]; if (ac) { m.a = ac.n; m.ad = this.h - ac.h; }
    let s = redondo(m).slice(0, -1); const lista = JSON.stringify(this.lista), fin = redondo(this.fin);
    if (lista !== memo.lista) { memo.lista = lista; s += ',"l":' + lista; }
    if (fin !== memo.fin) { memo.fin = fin; s += ',"fin":' + fin; }
    const e = this.estadoPara(id) || {}, cambios = [], fuera = [];
    for (const k in e) { if (e[k] === undefined) continue; const v = redondo(e[k]); if (v !== memo.k[k]) { memo.k[k] = v; cambios.push(JSON.stringify(k) + ':' + v); } }
    for (const k in memo.k) if (e[k] === undefined) { delete memo.k[k]; fuera.push(k); }
    if (cambios.length) s += ',"k":{' + cambios.join(',') + '}'; if (fuera.length) s += ',"x":' + JSON.stringify(fuera);
    const ev = this.eventos.filter(v => v.i > memo.ev && (v.para === null || v.para === id)); memo.ev = this.nEvento;
    if (ev.length) s += ',"ev":' + redondo(ev.map(v => [v.h, v.t, v.d]));
    return s + '}';
  }
}

// ---------------------------------------------------------------- lado del invitado
const FASES = ['sala', 'cuenta', 'juego', 'cierre', 'fin'], RETRASO = 0.1;
// Copia solo datos sencillos: sin claves peligrosas, textos largos ni profundidades raras. Lanza si no cuadra.
function limpio(v, prof = 0) {
  if (v === null || typeof v === 'boolean') return v; if (typeof v === 'number') return Number.isFinite(v) ? v : 0; if (typeof v === 'string') return v.slice(0, 400);
  if (prof > 7 || typeof v !== 'object') throw new Error('forma'); if (Array.isArray(v)) { if (v.length > 20000) throw new Error('forma'); return v.map(x => limpio(x, prof + 1)); }
  const o = {}; for (const k of Object.keys(v)) if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') o[k] = limpio(v[k], prof + 1); return o;
}
const clase = v => (v === null || v === undefined ? 'nada' : Array.isArray(v) ? 'lista' : typeof v);
const angulo = (a, b, f) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * f; };

export class Espejo {
  constructor(def) {
    this.def = def; this.crudo = {}; this.cola = []; this.eventos = []; this.lista = []; this.fin = null; this.ronda = -1; this.fase = 'sala'; this.resta = 0; this.jugado = 0; this.desfase = null; this.yo = null;
    this.pend = []; this.ack = -1; this.ackd = 0; this.err = { x: 0, y: 0 }; this.modelo = null;
    try { const s = new Sala(def, { semilla: 1 }); s.empezar(); this.modelo = s.e; } catch { /* sin modelo solo se comprueba la forma general */ }
  }
  // Devuelve false si el mensaje no es de fiar
  recibir(m, ahora) {
    try {
      if (!m || typeof m !== 'object' || !Number.isFinite(m.h) || !FASES.includes(m.f) || !Number.isInteger(m.n)) return false;
      if (m.n !== this.ronda) { this.ronda = m.n; this.crudo = {}; this.cola = []; this.err = { x: 0, y: 0 }; }
      if (Array.isArray(m.l)) this.lista = m.l.slice(0, this.def.max).filter(j => j && /^j\d{1,6}$/.test(j.id)).map(j => ({ id: j.id, nombre: nombreLimpio(j.nombre), color: num(j.color | 0, 0, this.def.max - 1), bot: j.bot === true, gana: num(j.gana, 0, 999), listo: j.listo === true }));
      if (m.fin === null) this.fin = null; else if (m.fin) { const f = limpio(m.fin); this.fin = { puntos: f.puntos && typeof f.puntos === 'object' ? f.puntos : {}, ganadores: Array.isArray(f.ganadores) ? f.ganadores.filter(id => this.lista.some(j => j.id === id)) : [], frase: String(f.frase || '').slice(0, 90), exito: typeof f.exito === 'boolean' ? f.exito : null }; }
      const antes = this.puedePredecir() ? this.repetir() : null;
      if (m.k && typeof m.k === 'object') for (const k of Object.keys(m.k)) {
        const v = limpio(m.k[k]), ref = this.modelo?.[k]; if (k === '__proto__') continue;
        if (this.modelo && clase(ref) !== 'nada' && clase(v) !== 'nada' && clase(ref) !== clase(v)) return false; // un tipo cambiado rompería el dibujo
        this.crudo[k] = v;
      }
      if (Array.isArray(m.x)) for (const k of m.x) delete this.crudo[k];
      this.fase = m.f; this.resta = num(m.q, 0, 60); this.jugado = num(m.j, 0, 1000); if (Number.isInteger(m.a)) { this.ack = m.a; this.ackd = num(m.ad, 0, 1); }
      const off = ahora - m.h; this.desfase = this.desfase === null || Math.abs(off - this.desfase) > 1 ? off : Math.min(off, this.desfase + 0.002); // se fía del paquete más rápido
      this.cola.push({ h: m.h, e: { ...this.crudo }, fase: this.fase, resta: this.resta, ronda: this.ronda, lista: this.lista, fin: this.fin }); if (this.cola.length > 40) this.cola.shift();
      if (Array.isArray(m.ev)) for (const v of m.ev.slice(0, 200)) if (Array.isArray(v) && typeof v[1] === 'string' && Number.isFinite(v[0])) this.eventos.push({ h: v[0], t: v[1].slice(0, 30), d: limpio(v[2] ?? {}) });
      if (antes) { while (this.pend.length && this.pend[0].n <= this.ack) this.pend.shift(); const d = this.puedePredecir() && this.repetir(); if (d) { this.err.x += antes.x - d.x; this.err.y += antes.y - d.y; if (Math.hypot(this.err.x, this.err.y) > (this.def.salto ?? 200)) this.err = { x: 0, y: 0 }; } }
      return true;
    } catch { return false; }
  }
  puedePredecir() { return !!(this.def.predecir && this.fase === 'juego' && this.crudo.jugadores?.[this.yo]); }
  anotar(n, ent, dt) { this.pend.push({ n, ent, dt }); if (this.pend.length > 120) this.pend.shift(); }
  repetir() {
    const j = structuredClone(this.crudo.jugadores[this.yo]); let ya = this.ackd;
    for (const p of this.pend) { if (p.n <= this.ack) continue; let dt = p.dt; if (ya > 0) { const q = Math.min(ya, dt); ya -= q; dt -= q; } if (dt > 0) this.def.predecir(j, p.ent, dt, this.crudo, this.yo); }
    return j;
  }
  // El mundo tal como se veía hace una décima, suavizado entre dos instantáneas; la propia persona, al instante si hay predicción
  vista(ahora, dt = 0) {
    const T = ahora - (this.desfase ?? 0) - RETRASO, c = this.cola; while (c.length > 2 && c[1].h <= T) c.shift();
    const A = c[0], B = c[1] || A; if (!A) return { e: null, fase: 'sala', resta: 0, ronda: 0, lista: this.lista, fin: null, eventos: [] };
    const f = B === A ? 0 : acota((T - A.h) / (B.h - A.h || 1), 0, 1), base = f >= 1 ? B : A, e = { ...base.e };
    if (B !== A && A.ronda === B.ronda) for (const k in this.def.interpolar || {}) e[k] = this.mezcla(A.e[k], B.e[k], this.def.interpolar[k], f);
    if (e.reloj !== undefined && B !== A) e.reloj = A.e.reloj + (B.e.reloj - A.e.reloj) * f;
    const k = Math.exp(-dt * 11); this.err.x *= k; this.err.y *= k;
    if (this.puedePredecir() && base.fase === 'juego' && e.jugadores?.[this.yo]) { const j = this.repetir(); j.x += this.err.x; j.y += this.err.y; e.jugadores = { ...e.jugadores, [this.yo]: j }; }
    const ev = []; this.eventos = this.eventos.filter(v => (v.h <= T ? (T - v.h < 2 && ev.push(v), false) : true));
    return { e, fase: base.fase, resta: base.resta, ronda: base.ronda, lista: this.lista, fin: base.fin, eventos: ev };
  }
  mezcla(a, b, campos, f) {
    if (!a || !b || a === b) return a ?? b; const salto = this.def.salto ?? 200;
    if (campos === 'lista') return Array.isArray(a) && a.length === b.length ? a.map((v, i) => (Math.abs(b[i] - v) > salto ? v : v + (b[i] - v) * f)) : a;
    const uno = (p, q) => {
      if (!p || !q || typeof p !== 'object' || typeof q !== 'object') return p; const o = { ...p }, lejos = Math.hypot((q.x ?? 0) - (p.x ?? 0), (q.y ?? 0) - (p.y ?? 0)) > salto; if (lejos) return o;
      for (const c of campos) { const g = c[0] === '~', n = g ? c.slice(1) : c; if (typeof p[n] === 'number' && typeof q[n] === 'number') o[n] = g ? angulo(p[n], q[n], f) : p[n] + (q[n] - p[n]) * f; } return o;
    };
    if (Array.isArray(a)) { const porId = a[0]?.id !== undefined ? new Map(b.map(q => [q?.id, q])) : null; return a.map((p, i) => uno(p, porId ? porId.get(p?.id) : b[i])); }
    const o = {}; for (const k in a) o[k] = uno(a[k], b[k]); return o;
  }
  foto() { return { e: structuredClone(this.crudo), lista: this.lista, fase: this.fase, resta: this.resta, ronda: this.ronda, fin: this.fin, jugado: this.jugado }; }
}
