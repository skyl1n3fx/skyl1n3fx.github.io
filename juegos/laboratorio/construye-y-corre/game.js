// Construye y corre: cada vuelta todos colocan una pieza y luego hay que cruzar lo que ha quedado.
const C = 50, NX = 32, NY = 18, W = NX * C, H = NY * C, TAU = Math.PI * 2, TINTA = '#2c2a4a', PAPEL = '#f6ecd0', ROJO = '#e4572e';
const PW = 16, PH = 22, VUELTAS = 5, META = 12, T_PONER = 11, T_CORRER = 24;
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), dentro = (j, q, m = 0) => j.x + PW - m > q.x0 && j.x - PW + m < q.x1 && j.y + PH - m > q.y0 && j.y - PH + m < q.y1;

// w y h en casillas. mata: se muere al tocarla. solida: se pisa
const TIPOS = {
  tabla: { n: 'Tablón', w: 3, h: 1, solida: 1, p: 5 }, movil: { n: 'Balsa', w: 3, h: 1, p: 3 }, resorte: { n: 'Muelle', w: 1, h: 1, solida: 1, p: 3 }, ventilador: { n: 'Ventilador', w: 2, h: 1, solida: 1, p: 2 },
  sierra: { n: 'Sierra', w: 2, h: 2, p: 4 }, pinchos: { n: 'Pinchos', w: 2, h: 1, p: 3 }, canon: { n: 'Cañón', w: 1, h: 1, solida: 1, p: 4 }, mazo: { n: 'Mazo', w: 1, h: 1, p: 3 }, dinamita: { n: 'Dinamita', w: 2, h: 2, p: 1 },
};
// Terrenos: bloques [x, y, ancho, alto] en casillas; el primero es la salida y el último la meta
const NIVELES = [
  [[0, 11, 5, 7], [8, 12, 3, 1], [13, 11, 4, 7], [20, 12, 3, 1], [27, 10, 5, 8]],
  [[0, 7, 5, 11], [8, 12, 4, 6], [15, 10, 3, 1], [21, 12, 3, 6], [27, 10, 5, 8]],
  [[0, 13, 5, 5], [8, 13, 3, 1], [14, 12, 3, 6], [20, 10, 3, 1], [27, 8, 5, 10]],
];
const talla = (t, g) => (t === 'tabla' && g % 2 ? [1, 3] : [TIPOS[t].w, TIPOS[t].h]);
const casilla = (t, g, x, y) => { const [w, h] = talla(t, g); return [lim(Math.round(x / C - w / 2), 0, NX - w), lim(Math.round(y / C - h / 2), 1, NY - h)]; };

// Geometría ya calculada de un recorrido; se rehace cuando cambia la lista de piezas
const cache = new WeakMap();
function geo(e) {
  let M = cache.get(e.piezas); if (M && M.terreno === e.terreno) return M; M = { terreno: e.terreno, sol: [], mov: [], sierra: [], pincho: [], canon: [], vent: [], mazo: [] };
  for (const [x, y, w, h] of e.terreno) M.sol.push({ x0: x * C, y0: y * C, x1: (x + w) * C, y1: (y + h) * C + 200 });
  for (const p of e.piezas) {
    const [w, h] = talla(p.t, p.g), q = { x0: p.x * C, y0: p.y * C, x1: (p.x + w) * C, y1: (p.y + h) * C, id: p.id, d: p.d, t: p.t }, cx = (q.x0 + q.x1) / 2, cy = (q.y0 + q.y1) / 2;
    if (TIPOS[p.t].solida) M.sol.push(q); if (p.t === 'movil') M.mov.push(q); if (p.t === 'pinchos') M.pincho.push({ ...q, x0: q.x0 + 9, x1: q.x1 - 9, y0: q.y0 + 14 });
    if (p.t === 'sierra') M.sierra.push({ x: cx, y: cy, f: p.id * 1.7, d: p.d }); if (p.t === 'ventilador') M.vent.push({ x0: q.x0, x1: q.x1, y0: q.y0 - 7 * C, y1: q.y0 }); if (p.t === 'mazo') M.mazo.push({ x: cx, y: cy, f: p.id * 1.3, d: p.d }); if (p.t === 'canon') M.canon.push({ x: cx, y: cy, s: p.g % 2 ? 1 : -1, f: p.id * 0.61, d: p.d, id: p.id });
  }
  for (const c of M.canon) { let l = 0; for (; l < 1500; l += 10) { const x = c.x + c.s * (30 + l); if (x < 6 * C || x > 26 * C || M.sol.some(q => q.id !== c.id && x > q.x0 && x < q.x1 && c.y + 12 > q.y0 && c.y - 12 < q.y1)) break; } c.l = l; }
  cache.set(e.piezas, M); return M;
}
const vaiven = (q, t) => Math.sin(t * 1.5 + q.id * 2.1) * 95;
const sierraEn = (s, t) => ({ x: s.x + Math.sin(t * 1.9 + s.f) * 62, y: s.y, r: 46, d: s.d, q: 'sierra' });
const mazoEn = (m, t) => { const a = Math.sin(t * 2.5 + m.f) * 1.25; return { x: m.x + Math.sin(a) * 150, y: m.y + Math.cos(a) * 150, r: 36, d: m.d, a, s: Math.sign(Math.cos(t * 2.5 + m.f)) }; };
function balas(c, t) { const l = [], P = 1.9; for (let v = (t + c.f) % P; v * 400 < c.l; v += P) l.push({ x: c.x + c.s * (30 + v * 400), y: c.y, r: 14, d: c.d, q: 'canon', v }); return l; }

// Un paso de una persona. Lo usan el árbitro, la predicción y los bots para pensar. out recibe lo que ha pasado
function mover(j, x, a, dt, M, t, out) {
  for (const c of ['suelo', 'buf', 'golpe']) j[c] = Math.max(0, j[c] - dt);
  const b = j.sobre && M.mov.find(q => q.id === j.sobre); if (b) j.x += vaiven(b, t) - vaiven(b, t - dt);
  if (a && !j.ap) j.buf = 0.12; j.ap = a; if (Math.abs(x) > 0.25) j.cara = Math.sign(x);
  if (j.golpe <= 0) j.vx += (x * 345 - j.vx) * (1 - Math.exp(-(j.suelo > 0 ? 17 : 8) * dt));
  if (j.buf > 0 && j.suelo > 0) { j.vy = -775; j.buf = j.suelo = 0; j.sube = true; out?.('salto'); }
  else if (j.buf > 0 && j.pared) { j.vy = -720; j.vx = -j.pared * 430; j.golpe = 0.15; j.buf = 0; j.sube = true; out?.('salto'); }
  if (j.sube && !a && j.vy < -270) { j.vy = -270; j.sube = false; } j.vy += 2000 * dt; if (j.vy > 0) j.sube = false;
  for (const v of M.vent) if (j.x + PW > v.x0 && j.x - PW < v.x1 && j.y > v.y0 && j.y < v.y1) { j.vy = Math.max(-470, j.vy - 4600 * dt); j.sube = false; }
  j.vy = Math.min(j.vy, j.pared && x * j.pared > 0.3 ? 200 : 900);
  const mov = M.mov.map(q => { const d = vaiven(q, t); return { ...q, x0: q.x0 + d, x1: q.x1 + d }; }), S = mov.length ? M.sol.concat(mov) : M.sol;
  j.pared = 0; j.sobre = 0; j.x += j.vx * dt; for (const q of S) if (dentro(j, q, 0.01)) { const s = j.x < (q.x0 + q.x1) / 2; j.x = s ? q.x0 - PW : q.x1 + PW; j.pared = s ? 1 : -1; j.vx = 0; }
  if (!j.pared) for (const q of S) if (x && dentro({ x: j.x + Math.sign(x) * 3, y: j.y }, q, 0.01)) j.pared = Math.sign(x);
  const va = j.vy; j.y += j.vy * dt; for (const q of S) if (dentro(j, q, 0.01)) {
    if (va >= 0) { j.y = q.y0 - PH; if (q.t === 'resorte') { j.vy = -1190; j.sube = false; j.suelo = 0; out?.('resorte', q); } else { if (va > 420) out?.('cae'); j.vy = 0; j.suelo = 0.09; if (q.t === 'movil') j.sobre = q.id; } } else { j.y = q.y1 + PH; j.vy = 0; }
  }
  if (j.x < PW) { j.x = PW; j.vx = 0; } if (j.x > W - PW) j.x = W - PW; if (j.suelo > 0) j.pared = 0;
  if (j.y > H + 60) return { d: null, q: 'hueco' };
  for (const q of M.pincho) if (dentro(j, q, 3)) return { d: q.d, q: 'pinchos' };
  const toca = q => { const ex = lim(q.x, j.x - PW, j.x + PW) - q.x, ey = lim(q.y, j.y - PH, j.y + PH) - q.y; return ex * ex + ey * ey < (q.r - 4) ** 2; };
  for (const s of M.sierra) { const q = sierraEn(s, t); if (toca(q)) return q; } for (const c of M.canon) if (Math.abs(c.y - j.y) < 40) for (const q of balas(c, t)) if (toca(q)) return q;
  if (j.golpe < 0.2) for (const m of M.mazo) { const q = mazoEn(m, t); if (toca(q)) { j.vx = q.s * 780; j.vy = -430; j.golpe = 0.45; j.suelo = 0; j.sube = false; j.x += q.s * 10; j.de = q.d; out?.('mazo', q); } }
  return null;
}

// Se puede colocar si no pisa nada, ni la salida ni la meta, y si queda algún camino abierto
function cabe(e, t, g, cx, cy) {
  const [w, h] = talla(t, g); if (t === 'dinamita') return e.piezas.some(p => { const [a, b] = talla(p.t, p.g); return cx < p.x + a && cx + w > p.x && cy < p.y + b && cy + h > p.y; });
  if (cx < 6 || cx + w > 26 || cy < 2 || cy + h > NY) return false; const pisa = (x, y, a, b) => cx < x + a && cx + w > x && cy < y + b && cy + h > y;
  if (e.terreno.some(q => pisa(...q)) || e.piezas.some(p => pisa(p.x, p.y, ...talla(p.t, p.g)))) return false;
  if (!TIPOS[t].solida) return true; return campo({ terreno: e.terreno, piezas: [...e.piezas, { t, g, x: cx, y: cy }] })[(e.terreno[0][1] - 1) * NX + 2] < 900;
}
// Distancia a la bandera desde cada casilla, rodeando paredes y encareciendo lo peligroso
function campo(e) {
  const c = new Float32Array(NX * NY).fill(1), D = new Float32Array(NX * NY).fill(999), [mx, my] = e.terreno.at(-1);
  const pon = (x, y, w, h, v) => { for (let i = Math.max(0, x); i < Math.min(NX, x + w); i++) for (let k = Math.max(0, y); k < Math.min(NY, y + h); k++) c[k * NX + i] = Math.max(c[k * NX + i], v); };
  for (let k = NY - 3; k < NY; k++) pon(0, k, NX, 1, 3); for (const q of e.terreno) pon(...q, 1e3); for (const p of e.piezas) { const [w, h] = talla(p.t, p.g); if (TIPOS[p.t].solida) pon(p.x, p.y, w, h, 1e3); else if (p.t !== 'movil') pon(p.x, p.y, w, h, 4); }
  let cola = [(my - 1) * NX + mx + 2]; D[cola[0]] = 0;
  while (cola.length) { const n = []; for (const i of cola) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i % NX + a, y = (i / NX | 0) + b, k = y * NX + x; if (x < 0 || y < 0 || x >= NX || y >= NY || c[k] > 900 || D[i] + c[k] >= D[k] - 0.01) continue; D[k] = D[i] + c[k]; n.push(k); } cola = n; } return D;
}
const camino = new WeakMap(), lejos = (D, j) => { const x = lim(j.x / C - 0.5, 0, NX - 1.01), y = lim(j.y / C - 0.5, 0, NY - 1.01), i = x | 0, k = y | 0, a = D[k * NX + i], b = D[k * NX + i + 1], f = x - i; return a > 900 ? b : b > 900 ? a : a + (b - a) * f; };

function salida(e, j, i, n) { j.x = 60 + (i + 0.5) / n * 150; j.y = e.terreno[0][1] * C - PH; Object.assign(j, { vx: 0, vy: 0, suelo: 0.1, buf: 0, golpe: 0, pared: 0, sobre: 0, ap: false, sube: false, cara: 1, muerto: false, llego: 0, de: null }); }
function repartir(e, u) {
  e.fase = 'poner'; e.t = T_PONER; e.vuelta++; const ids = Object.keys(e.jugadores), bolsa = []; for (const t in TIPOS) for (let i = 0; i < TIPOS[t].p; i++) if (t !== 'dinamita' || e.piezas.length > 5) bolsa.push(t);
  let ant = null; ids.forEach((id, i) => { let t; do t = u.elige(bolsa); while (t === ant); if (e.vuelta === 1 && i % 2 === 0) t = u.elige(['tabla', 'movil', 'tabla', 'resorte']); ant = t; Object.assign(e.jugadores[id], { x: 700 + (i - (ids.length - 1) / 2) * 130, y: 330 + (i % 2) * 90, pieza: t, giro: 0, puesta: false, muerto: false, llego: 0, vx: 0, vy: 0 }); }); u.emitir('turno', { v: e.vuelta });
}
function cuentas(e, u) {
  const J = Object.values(e.jugadores), llegan = J.filter(j => j.llego).sort((a, b) => a.llego - b.llego); e.facil = llegan.length === J.length && J.length > 1;
  for (const j of llegan) { const p = e.facil ? (j === llegan[0] ? 1 : 0) : j === llegan[0] ? 3 : 2; j.gano += p; } for (const j of J) j.puntos += j.gano;
  e.fase = 'cuentas'; e.t = 3.4; u.emitir('cuentas', { facil: e.facil, n: llegan.length });
}

const reglas = {
  crear: u => ({ jugadores: {}, terreno: u.elige(NIVELES), piezas: [], fase: 'poner', t: T_PONER, reloj: T_PONER, vuelta: 0, orden: 0, cuentaId: 0, rel: [0], facil: false }),
  entrar(e, j) { const q = e.jugadores[j.id] = { puntos: 0, gano: 0, pieza: 'tabla', giro: 0, puesta: true, rx: null, ry: null }; salida(e, q, j.i, j.n); if (j.tarde) q.muerto = true; },
  salir(e, id) { delete e.jugadores[id]; }, empezar(e, u) { repartir(e, u); },
  tick(e, dt, ent, u) {
    const ids = Object.keys(e.jugadores), J = e.jugadores; e.t -= dt; e.rel = [e.rel[0] + dt]; e.reloj = Math.max(0, e.t);
    if (e.fase === 'poner') {
      for (const id of ids) {
        const j = J[id], m = ent[id]; if (!m || j.puesta) continue; cursor(j, m, dt); if (m.pulso.b) { j.giro++; u.emitir('gira', { id }); }
        const [cx, cy] = casilla(j.pieza, j.giro, j.x, j.y), fin = e.t <= 0; if (!m.pulso.a && !fin) continue;
        if (!cabe(e, j.pieza, j.giro, cx, cy)) { if (!fin) u.emitir('no', { id, x: j.x, y: j.y }); continue; }
        const [w, h] = talla(j.pieza, j.giro); j.puesta = true; if (j.pieza === 'dinamita') { e.piezas = e.piezas.filter(p => { const [a, b] = talla(p.t, p.g); return !(cx < p.x + a && cx + w > p.x && cy < p.y + b && cy + h > p.y); }); u.emitir('dinamita', { x: (cx + 1) * C, y: (cy + 1) * C }); }
        else { e.piezas = [...e.piezas, { id: ++e.cuentaId, t: j.pieza, g: j.giro % 2, x: cx, y: cy, d: id }]; u.emitir('pon', { id, x: (cx + w / 2) * C, y: (cy + h / 2) * C, w, t: j.pieza }); }
      }
      if (e.t <= 0 || ids.every(id => J[id].puesta)) { e.fase = 'correr'; e.t = T_CORRER; e.orden = 0; ids.forEach((id, i) => { salida(e, J[id], i, ids.length); J[id].gano = 0; }); u.emitir('corre'); } return;
    }
    if (e.fase === 'correr') {
      const M = geo(e), [mx, my] = e.terreno.at(-1);
      for (const id of ids) {
        const j = J[id], m = ent[id]; if (!m || j.muerto || j.llego) continue; const x0 = j.x;
        const f = mover(j, m.x, m.a || !!m.pulso.a, dt, M, e.rel[0], (t, q) => u.emitir(t, { id, x: j.x, y: j.y, s: q?.s ?? 0 })); if (Math.abs(j.x - x0) > 1 && j.suelo > 0) j.paso = 1; if (j.suelo > 0 && j.golpe <= 0) j.de = null;
        if (f) { j.muerto = true; const d = f.d ?? j.de; if (d && d !== id && J[d]) J[d].gano++; u.emitir('muere', { id, x: j.x, y: Math.min(j.y, H - 20), q: f.q, d: d && d !== id ? d : null }); }
        else if (j.x > (mx + 2) * C - 20 && j.y < my * C && j.y > (my - 4) * C) { j.llego = ++e.orden; j.x = (mx + 2.7 + (j.llego - 1) * 0.42) * C; j.y = my * C - PH; j.vx = j.vy = 0; u.emitir('llega', { id, x: j.x, y: j.y, n: j.llego }); }
      }
      if (e.t <= 0 || ids.every(id => J[id].muerto || J[id].llego)) cuentas(e, u); return;
    }
    if (e.t <= 0 && e.vuelta < VUELTAS && Math.max(...ids.map(id => J[id].puntos)) < META) repartir(e, u);
  },
  resultado(e) { if (e.fase !== 'cuentas' || e.t > 0) return null; const p = {}; let m = 0; for (const id in e.jugadores) m = Math.max(m, p[id] = e.jugadores[id].puntos); return e.vuelta >= VUELTAS || m >= META ? { puntos: p } : null; },
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id]; if (!j) return {};
    if (e.fase === 'poner') {
      if (j.puesta) return {}; if (m.v !== e.vuelta) { m.v = e.vuelta; m.esp = u.entre(0.3, 1.6); m.meta = sitio(e, j, u); m.plan = null; m.g = false; }
      if (!m.meta || !cabe(e, j.pieza, m.meta.g, m.meta.x, m.meta.y)) m.meta = sitio(e, j, u); if ((m.esp -= dt) > 0 || !m.meta) return {};
      const [w, h] = talla(j.pieza, m.meta.g), dx = (m.meta.x + w / 2) * C - j.x, dy = (m.meta.y + h / 2) * C - j.y, l = Math.hypot(dx, dy); if (j.giro % 2 !== m.meta.g) { m.g = !m.g; return { b: m.g }; }
      if (l < 12) { m.ap = !m.ap; return { a: m.ap }; } const f = Math.min(1, l / 90) * 0.8; return { x: dx / l * f, y: dy / l * f };
    }
    if (e.fase !== 'correr' || j.muerto || j.llego) { m.plan = null; return {}; }
    if (m.r !== e.vuelta) { m.r = e.vuelta; m.sal = u.entre(0.05, 1.2); m.plan = null; } if ((m.sal -= dt) > 0) return {};
    // Prueba jugadas en su cabeza y sigue la mejor. A veces no mira una trampa
    m.t = (m.t ?? 0) - dt; if (m.plan) m.plan.t += dt;
    if (!m.plan || m.t <= 0) {
      m.t = u.entre(0.13, 0.24); const M = geo(e); let D = camino.get(M); if (!D) camino.set(M, D = campo(e)); if ((m.ciego = (m.ciego ?? 0) - 1) < 0) m.ciego = u.rng() < 0.16 ? 4 : 0;
      const V = m.ciego > 0 ? { ...M, sierra: [], canon: [], mazo: [], pincho: u.rng() < 0.5 ? [] : M.pincho } : M, ps = m.plan ? [m.plan] : []; let mejor = -1e9;
      for (let i = 0; i < 15; i++) ps.push({ t: 0, a: i < 3 ? 0 : u.entre(0, 0.45), s: u.entre(0.1, 0.42), d: u.rng() < 0.86 ? 1 : u.elige([-1, 0]), c: u.entre(0.2, 1), f: u.elige([1, 1, 1, 0, -1]), no: i % 5 === 4 }); let q = ps[0];
      for (const p of ps) { const k = { ...j }; let mal = 0, tt = 0; for (; tt < 1.35; tt += 1 / 30) { const o = orden(p, p.t + tt); if (mover(k, o.x, o.a, 1 / 30, V, e.rel[0] + tt)) { mal = 60 - tt * 20; break; } } const n = -lejos(D, k) - mal - (k.suelo > 0 || k.pared ? 0 : 2.2 + Math.max(0, k.vy) / 260) + (p === m.plan ? 0.35 : 0); if (n > mejor) { mejor = n; q = p; } } m.plan = q;
    }
    return orden(m.plan, m.plan.t);
  },
};
const orden = (p, t) => ({ x: t < p.c ? p.d : p.d * p.f, y: 0, a: !p.no && t >= p.a && t < p.a + p.s });
function cursor(j, m, dt) { if (m.px !== null && m.px !== undefined && (m.px !== j.rx || m.py !== j.ry)) { j.rx = m.px; j.ry = m.py; j.x = m.px; j.y = m.py; } j.x = lim(j.x + m.x * 780 * dt, 0, W); j.y = lim(j.y + m.y * 780 * dt, 0, H); }
function sitio(e, j, u) {
  let r = null, mejor = -1e9; const ayuda = ['tabla', 'movil', 'resorte', 'ventilador'].includes(j.pieza);
  for (let i = 0; i < 26; i++) {
    const g = ['tabla', 'canon'].includes(j.pieza) && u.rng() < (j.pieza === 'tabla' ? 0.25 : 0.4) ? 1 : 0, [w, h] = talla(j.pieza, g), x = Math.floor(u.entre(6, 26 - w)), y = Math.floor(u.entre(5, 15)); if (!cabe(e, j.pieza, g, x, y)) continue;
    const bajo = e.terreno.find(q => x + w / 2 > q[0] && x + w / 2 < q[0] + q[2]), alto = bajo ? bajo[1] - y - h : 99; let n = u.entre(0, 3);
    if (ayuda) n += bajo ? 0 : 4 - Math.abs(y - 11) * 0.8; else n += j.pieza === 'pinchos' ? (alto === 0 ? 6 : -3) : j.pieza === 'mazo' ? (alto >= 3 && alto <= 5 ? 5 : 0) : j.pieza === 'canon' ? (y > 7 && y < 13 ? 4 : 0) : alto < 3 ? 3 : 2 - Math.abs(y - 9.5) * 0.5; if (n > mejor) { mejor = n; r = { x, y, g }; }
  } return r;
}

// ---------------------------------------------------------------- dibujo: cartulina recortada sobre papel cuadriculado
const trazo = (c, g = 5) => { c.lineWidth = g; c.strokeStyle = TINTA; c.lineJoin = c.lineCap = 'round'; c.stroke(); }, circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
// Recorte de papel: sombra dura, relleno y tinta
function recorte(c, camino, col, g = 5) { c.save(); c.translate(7, 8); c.beginPath(); camino(); c.fillStyle = 'rgba(44,42,74,.24)'; c.fill(); c.restore(); c.beginPath(); camino(); c.fillStyle = col; c.fill(); trazo(c, g); }
function papel(c, v, k) {
  const l = k.capa('papel', 500, 500, q => { q.fillStyle = PAPEL; q.fillRect(0, 0, 500, 500); q.lineWidth = 1.6; q.strokeStyle = '#d9c99d'; for (let i = 0; i <= 500; i += 50) { q.beginPath(); q.moveTo(i, 0); q.lineTo(i, 500); q.moveTo(0, i); q.lineTo(500, i); q.stroke(); } q.lineWidth = 0.7; for (let i = 0; i < 500; i += 10) { q.globalAlpha = 0.5; q.beginPath(); q.moveTo(i, 0); q.lineTo(i, 500); q.moveTo(0, i); q.lineTo(500, i); q.stroke(); } });
  const s = v.visible; for (let x = Math.floor(s.x0 / 500); x * 500 < s.x1; x++) for (let y = Math.floor(s.y0 / 500); y * 500 < s.y1; y++) c.drawImage(l, x * 500, y * 500, 500.6, 500.6);
  // garabatos a lápiz: sol, nubes y montañas de cole
  c.save(); c.globalAlpha = 0.9; circ(c, 1330, 170, 74); c.fillStyle = '#f6c445'; c.fill(); trazo(c, 5); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + Math.sin(v.t * 0.7) * 0.12; c.beginPath(); c.moveTo(1330 + Math.cos(a) * 94, 170 + Math.sin(a) * 94); c.lineTo(1330 + Math.cos(a) * (118 + i % 2 * 14), 170 + Math.sin(a) * (118 + i % 2 * 14)); trazo(c, 6); }
  for (const [x, y, z] of [[260, 170, 1], [830, 110, 0.75], [1010, 290, 0.6]]) { const X = x + Math.sin(v.t * 0.2 + x) * 22; c.beginPath(); c.arc(X, y, 44 * z, Math.PI * 0.8, Math.PI * 1.6); c.arc(X + 56 * z, y - 20 * z, 48 * z, Math.PI * 1.2, Math.PI * 1.9); c.arc(X + 116 * z, y + 4 * z, 38 * z, Math.PI * 1.4, Math.PI * 0.4); c.closePath(); c.fillStyle = '#fffdf4'; c.fill(); trazo(c, 4); }
  c.beginPath(); c.moveTo(-600, 900); for (const [x, y] of [[-300, 640], [80, 800], [330, 560], [620, 780], [880, 610], [1180, 800], [1430, 590], [1720, 790], [2200, 620], [2300, 900]]) c.lineTo(x, y); c.lineTo(2300, 2600); c.lineTo(-600, 2600); c.closePath(); c.fillStyle = '#a9cfc0'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#5b9a87'; c.stroke(); c.restore();
}
function terreno(c, v) {
  v.e.terreno.forEach(([x, y, w, h], i, L) => {
    const X = x * C, Y = y * C, A = w * C, B = h > 3 ? 1800 : h * C, col = i === 0 ? '#c98f4e' : i === L.length - 1 ? '#c98f4e' : '#d8a463'; recorte(c, () => c.rect(X - (i ? 0 : 900), Y, A + (i ? 0 : 900) + (i === L.length - 1 ? 900 : 0), B), col, 6);
    c.save(); c.beginPath(); c.rect(X - (i ? 0 : 900), Y, A + (i ? 0 : 900) + (i === L.length - 1 ? 900 : 0), B); c.clip(); c.strokeStyle = 'rgba(120,72,28,.35)'; c.lineWidth = 4; for (let q = Y + 34; q < Y + B; q += 22) { c.beginPath(); for (let p = X - (i ? 0 : 900); p <= X + A + 900; p += 11) c.lineTo(p, q + (p / 11 & 1 ? 5 : -5)); c.stroke(); } c.fillStyle = '#7dbb6a'; c.fillRect(X - 900, Y, A + 1800, 15); c.restore(); c.beginPath(); c.moveTo(X - (i ? 0 : 900), Y + 16); c.lineTo(X + A + (i === L.length - 1 ? 900 : 0), Y + 16); trazo(c, 4);
  });
  const [mx, my] = v.e.terreno.at(-1), x = (mx + 2) * C, y = my * C; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 180); trazo(c, 11); recorte(c, () => { c.moveTo(x + 4, y - 180); for (let i = 0; i <= 8; i++) c.lineTo(x + 4 + i * 15, y - 180 + Math.sin(v.t * 6 - i * 0.7) * i * 1.3); for (let i = 8; i >= 0; i--) c.lineTo(x + 4 + i * 15, y - 104 + Math.sin(v.t * 6 - i * 0.7) * i * 1.3); c.closePath(); }, ROJO, 5); c.fillStyle = '#fff'; c.save(); c.translate(x + 64, y - 142 + Math.sin(v.t * 6 - 3) * 5); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - Math.PI / 2, r = i % 2 ? 11 : 25; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.restore();
}
// Dibuja una pieza en su casilla. col: papel del dueño
function pieza(c, t, g, x, y, id, T, col, M) {
  const [w, h] = talla(t, g), X = x * C, Y = y * C, A = w * C, B = h * C, cx = X + A / 2, cy = Y + B / 2;
  if (t === 'tabla') { recorte(c, () => c.rect(X, Y + 2, A, B - 4), col); c.strokeStyle = 'rgba(44,42,74,.4)'; c.lineWidth = 3; for (let i = 1; i < 3; i++) { c.beginPath(); if (g % 2) { c.moveTo(X + 6, Y + i * 50); c.lineTo(X + A - 6, Y + i * 50 - 6); } else { c.moveTo(X + i * 50, Y + 8); c.lineTo(X + i * 50 - 6, Y + B - 8); } c.stroke(); } for (const [a, b] of [[X + 12, Y + 14], [X + A - 12, Y + B - 14]]) { circ(c, a, b, 4); c.fillStyle = TINTA; c.fill(); } }
  else if (t === 'movil') { const d = id ? vaiven({ id }, T) : 0; if (id) { c.setLineDash([3, 14]); c.beginPath(); c.moveTo(cx - 95, cy); c.lineTo(cx + 95, cy); trazo(c, 5); c.setLineDash([]); } recorte(c, () => { c.moveTo(X + d, Y); c.lineTo(X + A + d, Y); c.lineTo(X + A - 18 + d, Y + B - 8); c.lineTo(X + 18 + d, Y + B - 8); c.closePath(); }, col); c.fillStyle = '#fffdf4'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + d + s * 16, Y + 10); c.lineTo(cx + d + s * 42, Y + 21); c.lineTo(cx + d + s * 16, Y + 32); c.closePath(); c.fill(); trazo(c, 3); } }
  else if (t === 'resorte') { const q = M?.bote?.[id] > T - 0.25 ? 12 : 0; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(cx + (i % 2 ? 15 : -15), Y + 14 - q + i * (30 + q) / 5); trazo(c, 6); recorte(c, () => c.rect(X, Y - q, A, 13), col, 5); recorte(c, () => c.rect(X + 3, Y + 41, A - 6, 9), '#fffdf4', 4); }
  else if (t === 'pinchos') { recorte(c, () => { c.moveTo(X, Y + B); for (let i = 0; i < 5; i++) { c.lineTo(X + 10 + i * 20, Y + 6); c.lineTo(X + (i + 1) * 20, Y + 34); } c.lineTo(X + A, Y + B); c.closePath(); }, col); c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(X + 10 + i * 20, Y + 8); c.lineTo(X + 14 + i * 20, Y + 20); c.lineTo(X + 6 + i * 20, Y + 20); c.fill(); } }
  else if (t === 'sierra') { const q = id ? sierraEn({ x: cx, y: cy, f: id * 1.7 }, T) : { x: cx, y: cy }; c.beginPath(); c.moveTo(cx - 62, cy); c.lineTo(cx + 62, cy); trazo(c, 9); c.save(); c.translate(q.x, q.y); c.rotate(T * 11); recorte(c, () => { for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.lineTo(Math.cos(a) * 50, Math.sin(a) * 50); c.lineTo(Math.cos(a + 0.36) * 36, Math.sin(a + 0.36) * 36); } c.closePath(); }, '#fffdf4', 5); circ(c, 0, 0, 21); c.fillStyle = col; c.fill(); trazo(c, 4); circ(c, 8, 0, 4); c.fillStyle = TINTA; c.fill(); c.restore(); }
  else if (t === 'canon') { const s = g % 2 ? 1 : -1, f = id ? (T + id * 0.61) % 1.9 : 1, r = f < 0.14 ? 9 : f > 1.5 ? -5 : 0; recorte(c, () => { c.moveTo(cx - s * 22, cy - 19); c.lineTo(cx + s * (32 - r), cy - 14); c.lineTo(cx + s * (32 - r), cy + 14); c.lineTo(cx - s * 22, cy + 19); c.closePath(); }, col); recorte(c, () => c.rect(cx + s * (28 - r) - 5, cy - 19, 11, 38), TINTA, 3); circ(c, cx - s * 8, cy + 14, 13); c.fillStyle = '#fffdf4'; c.fill(); trazo(c, 5); }
  else if (t === 'ventilador') { recorte(c, () => { c.moveTo(X, Y + 12); c.lineTo(X + A, Y + 12); c.lineTo(X + A - 12, Y + B); c.lineTo(X + 12, Y + B); c.closePath(); }, col); c.save(); c.translate(cx, Y + 6); c.scale(Math.cos(T * 19), 1); recorte(c, () => c.ellipse(0, 0, 47, 7, 0, 0, TAU), '#fffdf4', 4); c.restore(); if (id) { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const p = (T * 0.9 + i * 0.37) % 1, z = X + 10 + (i * 37 % 80); c.globalAlpha = 1 - p; c.beginPath(); c.moveTo(z, Y - p * 330); c.lineTo(z, Y - p * 330 - 34); c.stroke(); } c.globalAlpha = 1; } }
  else if (t === 'mazo') { const q = mazoEn({ x: cx, y: cy, f: (id || 0) * 1.3 }, id ? T : Math.PI * 0.32); c.beginPath(); c.moveTo(cx, cy); c.lineTo(q.x, q.y); trazo(c, 12); c.save(); c.translate(q.x, q.y); c.rotate(-q.a); recorte(c, () => c.roundRect(-43, -29, 86, 58, 12), col, 5); c.fillStyle = '#fffdf4'; c.fillRect(-43 + 14, -27, 9, 54); c.fillRect(20, -27, 9, 54); c.restore(); circ(c, cx, cy, 14); c.fillStyle = '#fffdf4'; c.fill(); trazo(c, 5); }
  else if (t === 'dinamita') { for (let i = -1; i < 2; i++) recorte(c, () => c.roundRect(cx - 11 + i * 23, cy - 26, 22, 60, 5), ROJO, 4); c.fillStyle = '#fffdf4'; c.fillRect(cx - 34, cy - 4, 68, 13); c.beginPath(); c.moveTo(cx, cy - 26); c.quadraticCurveTo(cx + 6, cy - 46, cx + 24, cy - 42); trazo(c, 4); }
}
// Corredores: bolsas de papel con patas
function bolsa(c, v, k, id, j) {
  const col = k.color(id), aire = j.suelo <= 0, an = Math.sin(v.t * 26 + j.x * 0.02) * Math.min(1, Math.abs(j.vx) / 160); c.save(); c.translate(j.x, j.y); if (j.golpe > 0.15) c.rotate(v.t * 16); else c.rotate(lim(j.vx / 2600, -0.16, 0.16)); c.scale(1.28, 1.28);
  for (const s of [-1, 1]) { const f = aire ? s * 5 : s * an * 9; c.beginPath(); c.moveTo(s * 6, 8); c.lineTo(s * 6 + f, 17); c.lineTo(s * 6 + f + j.cara * 5, 17); trazo(c, 4); }
  const e = aire ? lim(1 - j.vy / 5000, 0.9, 1.16) : 1 + Math.abs(an) * 0.05; c.scale(2 - e, e); recorte(c, () => { c.moveTo(-14, 10); c.lineTo(-15, -17); for (let i = 0; i <= 5; i++) c.lineTo(-15 + i * 6, -17 - (i % 2 ? 5 : 0)); c.lineTo(14, 10); c.closePath(); }, col, 3.6);
  const m = j.cara * 4; for (const s of [-1, 1]) { circ(c, m + s * 5.5, -6, 4.6); c.fillStyle = '#fff'; c.fill(); trazo(c, 2); circ(c, m + s * 5.5 + j.cara * 1.5, -6 + (aire ? Math.sign(j.vy) : 0), 2); c.fillStyle = TINTA; c.fill(); } c.beginPath(); if (j.llego) { c.arc(m, 1, 5, 0, Math.PI); c.fillStyle = TINTA; c.fill(); } else { c.moveTo(m - 3, 3); c.lineTo(m + 4, 3); trazo(c, 2.4); } c.restore();
}
let centro = W / 2, bolas = [], bote = {};

// Último movimiento real del ratón: las coordenadas del mundo también cambian cuando se mueve la cámara
// Con el dedo puesto la cámara no se mueve: si no, la pieza huiría de él
let dedo = false, plano = null;
let movio = -1e9, oye = false; const oido = () => { movio = -1e9; if (oye) return; oye = true; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') movio = performance.now(); }); };
export default {
  id: 'construye-y-corre', titulo: 'Construye y corre', frase: 'Coloca una trampa. Luego corre hasta la bandera por encima de todas.', min: 2, max: 6, plazas: 4, letra: 'Londrina Solid', borde: 'rasgado',
  colores: { fondo: '#e8d8b0', panel: '#fffaf0', tinta: TINTA, acento: ROJO, sobre: '#fffaf0', jugadores: ['#ef6a43', '#3f83d6', '#4cae6e', '#f2bb3a', '#9a63cf', '#f28bb0'] },
  mundo: { w: W, h: H }, margen: 1, demo: 9, puntosTexto: p => (p === 1 ? '1 punto' : `${p} puntos`),
  controles: { palanca: true, puntero: true, botones: [{ id: 'a', texto: 'Saltar', ayuda: 'Saltar y colocar', teclas: ['Space'], raton: 0 }, { id: 'b', texto: 'Girar', ayuda: 'Girar la pieza', teclas: ['KeyR', 'KeyE'], raton: 2 }], texto: { palanca: 'Correr y mover la pieza', puntero: 'Elegir dónde va la pieza' } },
  camara: v => { const j = v.e.jugadores[v.yo]; if (v.vertical && j) return v.e.fase === 'poner' && dedo && plano ? plano : (plano = { x: lim(j.x + 60, 330, W - 330), y: lim(j.y - 40, 400, 640), ancho: 720, alto: 700 }); return { x: W / 2, y: 505, ancho: W, alto: 810 }; },
  reglas, interpolar: { jugadores: ['x', 'y'], rel: 'lista' },
  predecir(j, ent, dt, e) { if (e.fase === 'poner') { if (!j.puesta) cursor(j, ent, dt); } else if (e.fase === 'correr' && !j.muerto && !j.llego) mover(j, ent.x, ent.a, dt, geo(e), e.rel[0]); },
  marcador: (e, id) => ({ puntos: e.jugadores[id]?.puntos ?? 0, fuera: e.fase === 'correr' && !!e.jugadores[id]?.muerto }),
  alEmpezar() { oido(); bolas = []; bote = {}; },
  leer(ent, v) {
    dedo = v?.uso === 'tactil' && ent.p; if (ent.p) movio = performance.now(); if (movio < 0 || (v?.uso === 'tactil' && !ent.p)) ent.px = ent.py = null; // el ratón quieto en el menú no arrastra la pieza
    const b = document.querySelector('.k-boton[data-k="a"]'), t = v?.e?.fase === 'poner' ? 'Colocar' : 'Saltar'; if (b && b.textContent !== t) b.textContent = t;
  },
  // Al correr, el clic no cambia nada más que el salto; al colocar, la pieza sigue al ratón
  dibujar(c, v, k) {
    const { e } = v, T = e.rel[0], M = geo(e); papel(c, v, k); centro = (v.visible.x0 + v.visible.x1) / 2;
    if (e.fase === 'poner') { c.fillStyle = 'rgba(228,87,46,.13)'; for (const [a, b] of [[-900, 6 * C], [26 * C, W + 900]]) c.fillRect(a, -900, b - a, 2700); c.setLineDash([16, 14]); for (const x of [6 * C, 26 * C]) { c.beginPath(); c.moveTo(x, -400); c.lineTo(x, 1300); c.lineWidth = 4; c.strokeStyle = ROJO; c.stroke(); } c.setLineDash([]); }
    for (const p of e.piezas) if (p.t === 'mazo') pieza(c, p.t, p.g, p.x, p.y, p.id, T, k.color(p.d)); terreno(c, v); for (const p of e.piezas) if (p.t !== 'mazo') pieza(c, p.t, p.g, p.x, p.y, p.id, T, k.color(p.d), { bote });
    for (const q of M.canon) for (const b of balas(q, T)) { circ(c, b.x, b.y, 15); c.fillStyle = TINTA; c.fill(); circ(c, b.x - 4, b.y - 5, 4); c.fillStyle = '#fff'; c.fill(); if (b.v < 0.05) k.estallido({ x: b.x, y: b.y, n: 2, color: '#fff', forma: 'humo', tam: 16, vel: 90 }); }
    for (const id in e.jugadores) { const j = e.jugadores[id]; if (e.fase === 'poner' ? false : !j.muerto) { bolsa(c, v, k, id, j.llego ? { ...j, y: j.y - Math.abs(Math.sin(v.t * 7 + j.llego)) * 22, suelo: 0, cara: -1 } : j); if (!v.demo) k.etiqueta(c, j.x, j.y - 56, id, { tam: 21, color: TINTA, borde: '#fffaf0' }); } }
    bolas = bolas.filter(b => (b.t += v.dt) < 1.5); for (const b of bolas) { c.save(); c.translate(b.x + b.vx * b.t, b.y - 420 * b.t + 900 * b.t * b.t); c.rotate(b.t * 9 * Math.sign(b.vx || 1)); recorte(c, () => { for (let i = 0; i < 9; i++) { const a = i * TAU / 9, r = i % 2 ? 24 : 17; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }, b.c, 4); c.beginPath(); c.moveTo(-9, -5); c.lineTo(2, 3); c.lineTo(9, -7); trazo(c, 3); c.restore(); }
    if (e.fase === 'poner') for (const id of Object.keys(e.jugadores).sort((a, b) => (a === v.yo) - (b === v.yo))) {
      const j = e.jugadores[id]; if (j.puesta) continue; const [cx, cy] = casilla(j.pieza, j.giro, j.x, j.y), [w, h] = talla(j.pieza, j.giro), si = cabe(e, j.pieza, j.giro, cx, cy), mio = id === v.yo; c.globalAlpha = mio ? 1 : 0.55;
      if (mio) { c.fillStyle = si ? 'rgba(76,174,110,.35)' : 'rgba(228,87,46,.45)'; c.fillRect(cx * C, cy * C, w * C, h * C); c.lineWidth = 6; c.strokeStyle = si ? '#2f8a50' : ROJO; c.setLineDash([12, 8]); c.lineDashOffset = -v.t * 30; c.strokeRect(cx * C, cy * C, w * C, h * C); c.setLineDash([]); }
      c.save(); if (mio) c.translate(0, -5 + Math.sin(v.t * 7) * 3); pieza(c, j.pieza, j.giro, cx, cy, 0, v.t, k.color(id)); c.restore(); c.globalAlpha = 1; k.etiqueta(c, (cx + w / 2) * C, cy * C - 22, id, { tam: 21, color: TINTA, borde: '#fffaf0' });
    }
  },
  hud(c, v, k, { w, h }) {
    const { e } = v, j = e.jugadores[v.yo]; if (v.fase !== 'juego' || !j) return; const t = e.fase === 'poner' ? (j.puesta ? 'Esperando a los demás' : `Coloca: ${TIPOS[j.pieza].n}`) : e.fase === 'correr' ? (j.muerto ? 'Fuera en esta vuelta' : j.llego ? '¡Llegaste!' : '¡Corre!') : e.facil ? 'Demasiado fácil: solo puntúa quien llegó antes' : 'Puntos de la vuelta', s = Math.min(30, w / 15);
    c.font = `${s}px ${k.letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const y = w < 520 ? 92 : 78, a = c.measureText(t).width + 40; c.save(); c.translate(w / 2, y); c.rotate(-0.012); c.fillStyle = '#f6c445'; c.fillRect(-a / 2, -s * 0.8, a, s * 1.6); c.fillStyle = TINTA; c.fillText(t, 0, 2); c.restore(); c.font = '800 14px Schibsted, sans-serif'; c.lineWidth = 4; c.strokeStyle = '#fffaf0'; c.fillStyle = TINTA; c.strokeText(`Vuelta ${e.vuelta} de ${VUELTAS}`, w / 2, y + s * 0.8 + 14); c.fillText(`Vuelta ${e.vuelta} de ${VUELTAS}`, w / 2, y + s * 0.8 + 14);
    if (e.fase !== 'cuentas') return; const ids = Object.keys(e.jugadores).sort((a, b) => e.jugadores[b].puntos - e.jugadores[a].puntos), f = Math.min(44, h / 12), A = Math.min(520, w - 30), Y = h / 2 - ids.length * f / 2, X = w / 2 - A / 2; c.fillStyle = 'rgba(44,42,74,.25)'; c.fillRect(X + 8, Y - 12, A, ids.length * f + 34); c.fillStyle = '#fffaf0'; c.fillRect(X, Y - 20, A, ids.length * f + 34); c.lineWidth = 5; c.strokeStyle = TINTA; c.strokeRect(X, Y - 20, A, ids.length * f + 34);
    ids.forEach((id, i) => { const q = e.jugadores[id], y = Y + i * f + f / 2, u = (A - 190) / META, p = lim((3.2 - e.t) * 1.6, 0, 1); c.font = `800 ${f * 0.4}px Schibsted, sans-serif`; c.textAlign = 'left'; c.fillStyle = TINTA; c.fillText(id === v.yo ? 'Tú' : k.nombre(id), X + 18, y); c.fillStyle = k.color(id); const z = Math.min(A - 175, (q.puntos - q.gano + q.gano * p) * u); c.fillRect(X + 118, y - f * 0.3, z, f * 0.6); c.lineWidth = 3; c.strokeRect(X + 118, y - f * 0.3, z, f * 0.6); c.fillStyle = TINTA; c.font = `${f * 0.62}px ${k.letra}`; c.fillText(q.gano ? `${q.puntos}  (+${q.gano})` : q.puntos, X + 128 + z, y + 1); });
  },
  alEvento({ t, d }, v, k) {
    const mio = d.id === v.yo;
    if (t === 'pon') { k.sonar('golpe', { x: d.x, tono: 1.2 }); k.estallido({ x: d.x, y: d.y, n: 10, color: ['#fffdf4', '#d8a463'], forma: 'cuadro', vel: 300, tam: 9, grav: 600 }); k.anillo({ x: d.x, y: d.y, color: TINTA, a: 70 + d.w * 20, grosor: 8, vida: 0.3 }); if (mio) k.sacudir(0.25); }
    else if (t === 'gira' && mio) k.sonar('clic', { tono: 1.4 }); else if (t === 'no' && mio) { k.sonar('no'); k.rotulo({ x: d.x, y: d.y - 70, texto: 'Ahí no', color: ROJO, borde: '#fffaf0', tam: 40, vida: 0.6 }); }
    else if (t === 'dinamita') { k.sonar('pum', { x: d.x }); k.sacudir(0.7); k.estallido({ x: d.x, y: d.y, n: 34, color: [ROJO, '#f6c445', TINTA], vel: 700, forma: 'cuadro', tam: 14, grav: 700 }); k.anillo({ x: d.x, y: d.y, a: 210, color: '#fff', grosor: 24 }); }
    else if (t === 'turno') k.sonar('campana', { tono: 1.2 }); else if (t === 'corre') { k.sonar('silbato'); k.rotulo({ x: v.vertical ? centro : W / 2, y: 330, texto: '¡A correr!', color: ROJO, borde: '#fffaf0', tam: v.vertical ? 90 : 130, vida: 1.1, sube: 30, giro: -0.05 }); k.acercar(0.04); }
    else if (t === 'salto') { k.sonar('salto', { x: d.x, vol: mio ? 1 : 0.35 }); k.estallido({ x: d.x, y: d.y + 20, n: 4, color: '#fffdf4', forma: 'humo', tam: 12, vel: 110, vida: 0.35 }); }
    else if (t === 'cae') { k.sonar('paso', { x: d.x, vol: mio ? 1 : 0.3 }); k.estallido({ x: d.x, y: d.y + 22, n: 4, color: '#fffdf4', forma: 'humo', tam: 10, vel: 120, vida: 0.3 }); }
    else if (t === 'resorte') { k.sonar('salto', { x: d.x, tono: 1.8 }); k.anillo({ x: d.x, y: d.y + 20, color: '#f6c445', a: 80 }); const p = v.e.piezas.find(p => p.t === 'resorte' && Math.abs(p.x * C + 25 - d.x) < 60); if (p) bote[p.id] = v.e.rel[0]; }
    else if (t === 'mazo') { k.sonar('golpe', { x: d.x, tono: 0.7 }); k.sonar('zas', { x: d.x }); k.sacudir(mio ? 0.6 : 0.25); k.estallido({ x: d.x, y: d.y, n: 12, color: ['#fff', '#f6c445'], forma: 'estrella', tam: 14, vel: 500 }); k.rotulo({ x: d.x, y: d.y - 60, texto: '¡Zas!', color: '#f6c445', borde: TINTA, tam: 60, vida: 0.6, giro: -0.15 }); }
    else if (t === 'muere') { k.sonar(d.q === 'hueco' ? 'caida' : 'roto', { x: d.x }); if (d.q !== 'hueco') k.sonar('golpe', { x: d.x }); bolas.push({ x: d.x, y: d.y, vx: (Math.random() - 0.5) * 300, t: 0, c: k.color(d.id) }); k.estallido({ x: d.x, y: d.y, n: 20, color: [k.color(d.id), '#fffdf4'], forma: 'cuadro', vel: 480, tam: 11, grav: 800, vida: 0.9 }); k.sacudir(mio ? 0.7 : 0.25); if (d.d) k.rotulo({ x: d.x, y: d.y - 50, texto: d.d === v.yo ? '¡Cayó en tu trampa! +1' : `+1 ${k.nombre(d.d)}`, color: k.color(d.d), borde: TINTA, tam: d.d === v.yo ? 56 : 40, vida: 1.2 }); }
    else if (t === 'llega') { k.sonar('moneda', { x: d.x, tono: d.n === 1 ? 1.3 : 1 }); k.estallido({ x: d.x, y: d.y - 40, n: 26, color: ['#f6c445', ROJO, '#3f83d6', '#4cae6e'], forma: 'cuadro', vel: 560, tam: 10, grav: 700, vida: 1.1 }); if (d.n === 1) k.rotulo({ x: d.x - 40, y: d.y - 150, texto: '¡Primero!', color: '#f6c445', borde: TINTA, tam: 60 }); if (mio) k.sacudir(0.3); }
    else if (t === 'cuentas') k.sonar(d.facil ? 'no' : 'victoria', { vol: 0.5 });
  },
};
