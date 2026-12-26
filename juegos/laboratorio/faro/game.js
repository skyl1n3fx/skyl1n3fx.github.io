// Faro: por turnos, una persona gira el haz que congela y las demás cruzan el mar a oscuras.
const W = 1700, H = 1000, CX = 850, CY = 470, RB = 27, ANCHO = 0.2, TURNO = 20, AVISO = 2.8, TAU = Math.PI * 2, NOCHE = '#274c5e', TINTA = '#0d1b22', LUZ = '#ffcf56', CREMA = '#fbeecb', ROJO = '#e2502f';
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), ISLA = { x: CX, y: CY + 62, r: 92 };

function remar(j, ent, dt, rocas) {
  for (const c of ['hielo', 'inmune', 'nace']) j[c] = Math.max(0, j[c] - dt); const q = j.hielo > 0 || j.nace > 0, l = q ? 0 : Math.hypot(ent.x, ent.y), v = ent.a ? 350 : 205, f = 1 - Math.exp(-dt * (q ? 5 : 4.2));
  j.vx += ((q ? 0 : ent.x * v) - j.vx) * f; j.vy += ((q ? 0 : ent.y * v) - j.vy) * f; if (l > 0.2) j.a += dif(Math.atan2(ent.y, ent.x), j.a) * (1 - Math.exp(-dt * 7)); j.x += j.vx * dt; j.y += j.vy * dt; j.fuerte = !q && l > 0.2 && !!ent.a;
  for (const p of [ISLA, ...rocas]) { const d = dist(j, p) || 1, m = p.r + RB - 5; if (d < m) { j.x = p.x + (j.x - p.x) / d * m; j.y = p.y + (j.y - p.y) / d * m; } } j.y = lim(j.y, 40, H - 40); j.x = Math.max(50, j.x);
}
// El haz pesa: acelera y frena
function girar(j, ent, dt) {
  let meta = null; const l = Math.hypot(ent.x, ent.y); if (l > 0.25) meta = Math.atan2(ent.y, ent.x); else if (ent.px !== null && ent.px !== undefined) meta = Math.atan2(ent.py - CY, ent.px - CX);
  const w = meta === null ? 0 : lim(dif(meta, j.a) * 7, -1.9, 1.9); j.w += lim(w - j.w, -11 * dt, 11 * dt); j.a = dif(j.a + j.w * dt, 0); j.x = CX; j.y = CY;
}
function tapada(x, y, rocas) { const dx = x - CX, dy = y - CY, d = Math.hypot(dx, dy) || 1; return rocas.some(p => { const t = ((p.x - CX) * dx + (p.y - CY) * dy) / d; return t > 0 && t < d - 12 && Math.abs((p.x - CX) * dy - (p.y - CY) * dx) / d < p.r - 4; }); }
const alumbra = (a, o, rocas) => Math.abs(dif(Math.atan2(o.y - CY, o.x - CX), a)) < ANCHO + 14 / (dist(o, { x: CX, y: CY }) + 1) && !tapada(o.x, o.y, rocas);
function zarpa(j, i, n) { Object.assign(j, { x: 70, y: 130 + (i + 0.5) / n * (H - 260), vx: 0, vy: 0, a: 0, w: 0, frio: 0, hielo: 0, inmune: 0, nace: 0, fuerte: false, ola: 0 }); }
function turno(e, u) {
  const ids = e.orden.filter(id => e.jugadores[id]); let i = e.i + 1; while (i < e.orden.length && !e.jugadores[e.orden[i]]) i++; e.i = i; if (i >= e.orden.length) { e.fase = 'fin'; return; } e.faro = e.orden[i]; e.fase = 'aviso'; e.t = AVISO; e.destello = 0; e.recarga = 0; e.rastros = []; e.sale = 0;
  const b = ids.filter(id => id !== e.faro); b.forEach((id, k) => zarpa(e.jugadores[id], (k + i) % b.length, b.length)); Object.assign(e.jugadores[e.faro], { x: CX, y: CY, a: Math.PI, w: 0, hielo: 0, frio: 0, nace: 0, inmune: 0, fuerte: false }); u.emitir('turno', { id: e.faro });
}

const reglas = {
  crear(u) {
    const r = []; let v = 0; while (r.length < 9 && v++ < 600) { const p = { x: Math.round(u.entre(290, W - 290)), y: Math.round(u.entre(70, H - 70)), r: Math.round(u.entre(36, 60)) }; if (dist(p, ISLA) < 270 || r.some(q => dist(p, q) < 215)) continue; r.push(p); }
    return { jugadores: {}, rocas: r, orden: [], i: -1, faro: null, fase: 'aviso', t: AVISO, reloj: TURNO, destello: 0, recarga: 0, rastros: [], sale: 0 };
  },
  entrar(e, { id, i, n }) { const j = e.jugadores[id] = { puntos: 0, hielos: 0 }; zarpa(j, i, n); e.orden.push(id); }, salir(e, id) { delete e.jugadores[id]; }, empezar(e, u) { e.orden = e.orden.map(id => [u.rng(), id]).sort((a, b) => a[0] - b[0]).map(q => q[1]); turno(e, u); },
  tick(e, dt, ent, u) {
    if (e.fase === 'fin') return; const J = e.jugadores, F = J[e.faro]; e.t -= dt; e.reloj = e.fase === 'aviso' ? TURNO : Math.max(0, e.t); e.rastros = e.rastros.map(r => ({ ...r, t: r.t + dt })).filter(r => r.t < 1.5); if (!F) return turno(e, u);
    if (e.fase === 'aviso') { if (e.t <= 0) { e.fase = 'cruce'; e.t = TURNO; u.emitir('zarpan'); } return; }
    const mf = ent[e.faro]; if (mf) { girar(F, mf, dt); if (mf.pulso.a && e.recarga <= 0) { e.recarga = 6; e.destello = 0.7; u.emitir('destello', { id: e.faro }); } } e.recarga = Math.max(0, e.recarga - dt); e.destello = Math.max(0, e.destello - dt);
    const B = Object.keys(J).filter(id => id !== e.faro); for (const id of B) {
      const j = J[id], m = ent[id]; if (!m) continue; const helado = j.hielo > 0; remar(j, { x: m.x, y: m.y, a: m.a }, dt, e.rocas); if (helado && j.hielo <= 0) { j.inmune = 1.4; u.emitir('suelta', { id, x: j.x, y: j.y }); }
      if (j.fuerte) { j.ola += dt; if (j.ola > 0.38) { j.ola = 0; e.rastros = [...e.rastros, { x: Math.round(j.x), y: Math.round(j.y), t: 0 }]; } }
      const luz = j.hielo <= 0 && j.inmune <= 0 && j.nace <= 0 && j.x > 135 && alumbra(F.a, j, e.rocas); j.frio = lim(j.frio + (luz ? dt / 0.5 : -dt / 0.8), 0, 1); if (j.frio >= 1) { j.frio = 0; j.hielo = 2.2; j.vx *= 0.3; j.vy *= 0.3; F.puntos++; u.emitir('hiela', { id, de: e.faro, x: j.x, y: j.y }); }
      if (j.x > W - 120) { j.puntos += 2; u.emitir('llega', { id, x: j.x, y: j.y }); zarpa(j, e.sale++ % 5, 5); j.nace = 0.7; }
    }
    for (let a = 0; a < B.length; a++) for (let b = a + 1; b < B.length; b++) { const p = J[B[a]], q = J[B[b]], d = dist(p, q) || 1; if (d > RB * 2 + 4) continue; const nx = (q.x - p.x) / d, ny = (q.y - p.y) / d, h = (RB * 2 + 4 - d) / 2; p.x -= nx * h; p.y -= ny * h; q.x += nx * h; q.y += ny * h; for (const [o, s, r] of [[p, q, B[b]], [q, p, B[a]]]) if (o.hielo > 0 && o.hielo < 1.95 && s.hielo <= 0) { o.hielo = 0; o.inmune = 1.4; u.emitir('rescata', { id: r, a: o === p ? B[a] : B[b], x: o.x, y: o.y }); } }
    if (e.t <= 0) turno(e, u);
  },
  resultado(e) { if (e.fase !== 'fin') return null; return { puntos: Object.fromEntries(Object.entries(e.jugadores).map(([id, j]) => [id, j.puntos])) }; },
  // El faro solo recibe los barcos que ilumina: mirar la red no ayuda
  instantanea(e, id) { if (id !== e.faro || e.fase !== 'cruce' || e.destello > 0) return e; const J = {}, a = e.jugadores[id].a; for (const k in e.jugadores) { const j = e.jugadores[k]; J[k] = k === id || j.hielo > 0 || j.x < 135 || alumbra(a, j, e.rocas) ? j : { puntos: j.puntos, oculto: true }; } return { ...e, jugadores: J }; },
  restaurar(e) { const s = { ...e, jugadores: {} }; let i = 0; for (const id in e.jugadores) { const j = e.jugadores[id]; s.jugadores[id] = typeof j.x === 'number' ? j : { puntos: j.puntos, hielos: 0 }; if (typeof j.x !== 'number') zarpa(s.jugadores[id], i, 6); i++; } return s; },
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id], F = e.jugadores[e.faro]; m.e ??= { x: 0, y: 0, a: false, px: null, py: null }; m.t = (m.t ?? 0) - dt; if (!j || !F || e.fase !== 'cruce') { m.e.a = false; m.e.x = m.e.y = 0; return m.e; } if (m.t > 0) return m.e; const E = m.e;
    if (id === e.faro) { // barre, persigue lo que alumbra y va hacia las olas que ve
      m.t = u.entre(0.12, 0.24); E.x = E.y = 0; E.a = false; const ve = Object.keys(e.jugadores).filter(k => k !== id && e.jugadores[k].hielo <= 0 && e.jugadores[k].inmune <= 0 && e.jugadores[k].x > 150 && (e.destello > 0 || alumbra(j.a, e.jugadores[k], e.rocas))).map(k => e.jugadores[k]).sort((a, b) => Math.abs(dif(Math.atan2(a.y - CY, a.x - CX), j.a)) - Math.abs(dif(Math.atan2(b.y - CY, b.x - CX), j.a)))[0], ola = e.rastros.filter(r => r.t > 0.15 && !tapada(r.x, r.y, e.rocas)).sort((a, b) => a.t - b.t)[0], ap = (o, r) => { E.px = Math.round(o.x + u.entre(-r, r)); E.py = Math.round(o.y + u.entre(-r, r)); };
      if (ve) { ap({ x: ve.x + ve.vx * 0.15, y: ve.y + ve.vy * 0.15 }, 25); m.nada = 0; } else if (ola && u.rng() < 0.75) { ap(ola, 70); m.nada = 0; } else { m.nada = (m.nada ?? 0) + 0.18; m.s ??= u.elige([-1, 1]); if (u.rng() < 0.05) m.s *= -1; const a = j.a + m.s * 0.3; E.px = Math.round(CX + Math.cos(a) * 500); E.py = Math.round(CY + Math.sin(a) * 500); if (m.nada > 1.2 && e.recarga <= 0 && u.rng() < 0.3) E.a = true; } return E;
    }
    m.t = u.entre(0.09, 0.2); m.ruta ??= u.elige([-1, 1]); if (j.x < 90) m.ruta = u.rng() < 0.7 ? (j.y < CY ? -1 : 1) : m.ruta; m.valor ??= u.entre(0.5, 1); const aj = Math.atan2(j.y - CY, j.x - CX), g = dif(aj, F.a), viene = g * F.w > 0.05, cerca = Math.abs(g) < 0.95 && (viene || Math.abs(g) < 0.36), dentro = tapada(j.x, j.y, e.rocas);
    let x, y; const Y = lim(j.x > 480 && j.x < 1150 ? CY + m.ruta * (300 + (m.des ??= u.entre(0, 110))) : j.y + m.ruta * 40, 90, H - 90); x = 1; y = lim((Y - j.y) / 160, -1, 1); E.a = !cerca && Math.abs(g) > 1.1 * m.valor;
    const h = Object.values(e.jugadores).find(o => o !== j && o !== F && o.hielo > 1 && dist(o, j) < 190); if (h && !cerca) { x = h.x - j.x; y = h.y - j.y; }
    if (cerca && j.x > 150) { // esconderse detrás de la roca más cercana, o huir girando con el haz
      const s = e.rocas.map(p => { const d = dist(p, { x: CX, y: CY }), f = (d + p.r + 38) / d; return { x: CX + (p.x - CX) * f, y: CY + (p.y - CY) * f }; }).filter(p => p.y > 40 && p.y < H - 40).sort((a, b) => dist(a, j) - dist(b, j))[0]; m.oculto = (m.oculto ?? 0) + 0.15; if (m.oculto > 1.6 * m.valor) { E.a = true; if (m.oculto > 3.2) m.oculto = 0; } else if (dentro) { x = y = 0; } else if (s && dist(s, j) < 170 && s.x > j.x - 60) { x = s.x - j.x; y = s.y - j.y; E.a = true; } else { const k = Math.sign(g) || 1; x = -Math.sin(aj) * k * 0.5 + 0.9; y = Math.cos(aj) * k * 0.7; E.a = true; } }
    for (const p of [ISLA, ...e.rocas]) { const d = dist(p, j); if (d < p.r + 75 && !(cerca && dentro)) { const k = (p.x - j.x) * y - (p.y - j.y) * x > 0 ? 1 : -1; x += ((j.x - p.x) / d) * 0.5 - ((j.y - p.y) / d) * 0.9 * k; y += ((j.y - p.y) / d) * 0.5 + ((j.x - p.x) / d) * 0.9 * k; } }
    const l = Math.hypot(x, y); E.x = l > 0.05 ? x / Math.max(1, l) : 0; E.y = l > 0.05 ? y / Math.max(1, l) : 0; if (l > 1) { E.x = x / l; E.y = y / l; } return E;
  },
};

// ---------------------------------------------------------------- dibujo: grabado en linóleo a tres tintas
const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); }, trazo = (c, g = 6, s = TINTA) => { c.lineWidth = g; c.strokeStyle = s; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
function mar(q, fondo, claro, oscuro) { let z = 5; const az = () => (z = (z * 16807) % 2147483647) / 2147483647; q.fillStyle = fondo; q.fillRect(0, 0, 600, 600); for (let y = 0; y < 20; y++) for (let x = 0; x < 9; x++) { const X = x * 67 + (y % 2) * 33, Y = y * 30 + 15, l = 13 + (az() * 12), s = az() < 0.72; for (const [dx, dy] of [[0, 0], [600, 0], [-600, 0]]) { q.beginPath(); q.moveTo(X + dx - l, Y + dy + 4); q.quadraticCurveTo(X + dx, Y + dy - 9, X + dx + l, Y + dy + 4); trazo(q, s ? 4 : 6, s ? claro : oscuro); } } }
function tapiz(c, v, l) { const s = v.visible, d = (v.t * 14) % 600; for (let x = Math.floor((s.x0 + d) / 600); x * 600 - d < s.x1; x++) for (let y = Math.floor(s.y0 / 600); y * 600 < s.y1; y++) c.drawImage(l, x * 600 - d, y * 600, 601, 601); }
function haz(c, a, rocas) { // el haz se corta en las rocas y deja sombra
  c.beginPath(); c.moveTo(CX, CY); for (let i = 0; i <= 56; i++) { const r = a - ANCHO + i / 56 * ANCHO * 2, x = Math.cos(r), y = Math.sin(r); let l = 2400; for (const p of rocas) { const t = (p.x - CX) * x + (p.y - CY) * y, h = Math.abs((p.x - CX) * y - (p.y - CY) * x); if (t > 0 && h < p.r) l = Math.min(l, t - Math.sqrt(p.r * p.r - h * h) * 0.2); } c.lineTo(CX + x * l, CY + y * l); } c.closePath();
}
function roca(c, p, i, luz) {
  const pts = (k, o = 0) => { c.beginPath(); for (let h = 0; h < 11; h++) { const a = h * TAU / 11 + i, r = p.r * k * (0.9 + 0.16 * Math.sin(h * 5.3 + i * 2)); c.lineTo(p.x + Math.cos(a) * r, p.y + o + Math.sin(a) * r * 0.94); } c.closePath(); }; pts(1.24, 6); c.fillStyle = CREMA; c.globalAlpha = 0.5; c.fill(); c.globalAlpha = 1; pts(1.05); c.fillStyle = TINTA; c.fill(); c.save(); c.clip(); c.strokeStyle = luz ? LUZ : '#5f8696'; c.lineWidth = 5; c.lineCap = 'round'; for (let h = -3; h < 4; h++) { c.beginPath(); c.moveTo(p.x + h * 16 - 14, p.y - p.r * 0.7 + Math.abs(h) * 10); c.lineTo(p.x + h * 16 - 24, p.y - p.r * 0.1 + Math.abs(h) * 6); c.stroke(); } c.restore();
}
function barco(c, v, k, id, j, luz) {
  const col = k.color(id), q = Math.sin(v.t * (j.fuerte ? 15 : 8)) * Math.min(1, Math.hypot(j.vx, j.vy) / 90), yo = id === v.yo; c.save(); c.translate(j.x, j.y); if (yo) { c.setLineDash([13, 11]); c.lineDashOffset = -v.t * 40; circ(c, 0, 0, 58); trazo(c, 5, luz ? TINTA : CREMA); c.setLineDash([]); } if (j.nace > 0) c.globalAlpha = 0.5; if (j.hielo > 0) c.translate(Math.sin(v.t * 45) * (j.hielo < 0.7 ? 3 : 0), 0); c.rotate(j.a); c.scale(1.3, 1.3);
  for (const s of [-1, 1]) { c.save(); c.translate(-1, s * 11); c.rotate(s * (0.35 + q * 0.6)); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, s * 24); trazo(c, 6, CREMA); trazo(c, 3); c.beginPath(); c.ellipse(0, s * 26, 4, 8, 0, 0, TAU); c.fillStyle = CREMA; c.fill(); trazo(c, 2.5); c.restore(); }
  const casco = () => { c.beginPath(); c.moveTo(33, 0); c.bezierCurveTo(18, -19, -14, -18, -27, -12); c.lineTo(-27, 12); c.bezierCurveTo(-14, 18, 18, 19, 33, 0); c.closePath(); }; casco(); trazo(c, 10, CREMA); casco(); c.fillStyle = col; c.fill(); trazo(c, 5); c.save(); c.scale(0.66, 0.6); casco(); c.fillStyle = TINTA; c.fill(); c.restore(); c.save(); c.translate(-3 + q * 3, 0); circ(c, 0, 0, 11); c.fillStyle = CREMA; c.fill(); trazo(c, 4); circ(c, -1, 0, 6); c.fillStyle = col; c.fill(); trazo(c, 3); c.restore(); circ(c, 22, 0, 3.6); c.fillStyle = LUZ; c.fill(); c.restore();
  if (j.frio > 0.02) { c.beginPath(); c.arc(j.x, j.y, 48, -Math.PI / 2, -Math.PI / 2 + TAU * j.frio); trazo(c, 13); trazo(c, 7, '#bfeaf5'); }
  if (j.hielo > 0) { c.save(); c.translate(j.x + Math.sin(v.t * 45) * (j.hielo < 0.7 ? 3 : 0), j.y); c.beginPath(); for (const [x, y] of [[-46, -28], [-12, -48], [34, -40], [52, -6], [40, 36], [4, 48], [-40, 36], [-54, 2]]) c.lineTo(x, y); c.closePath(); c.fillStyle = 'rgba(191,234,245,.74)'; c.fill(); trazo(c, 6); c.beginPath(); c.moveTo(-46, -28); c.lineTo(-18, -14); c.lineTo(-12, -48); c.moveTo(-18, -14); c.lineTo(20, -18); c.lineTo(34, -40); c.moveTo(20, -18); c.lineTo(52, -6); trazo(c, 4, '#fff'); c.restore(); }
  if (!v.demo) k.etiqueta(c, j.x, j.y + 62, id, { tam: 24, color: TINTA, borde: CREMA });
}
function torre(c, v, k, id) {
  circ(c, ISLA.x, ISLA.y + 6, ISLA.r + 14); c.fillStyle = 'rgba(251,238,203,.5)'; c.fill(); c.beginPath(); for (let h = 0; h < 14; h++) { const a = h * TAU / 14, r = ISLA.r * (0.95 + 0.09 * Math.sin(h * 4.1)); c.lineTo(ISLA.x + Math.cos(a) * r, ISLA.y + Math.sin(a) * r * 0.9); } c.closePath(); c.fillStyle = TINTA; c.fill(); c.strokeStyle = '#5f8696'; c.lineWidth = 5; for (let h = 0; h < 8; h++) { const a = 0.3 + h * 0.36; c.beginPath(); c.moveTo(ISLA.x + Math.cos(a) * 58, ISLA.y + Math.sin(a) * 50); c.lineTo(ISLA.x + Math.cos(a) * 76, ISLA.y + Math.sin(a) * 66); c.stroke(); }
  c.save(); c.beginPath(); c.moveTo(CX - 27, CY + 12); c.lineTo(CX + 27, CY + 12); c.lineTo(CX + 44, CY + 98); c.quadraticCurveTo(CX, CY + 114, CX - 44, CY + 98); c.closePath(); c.fillStyle = CREMA; c.fill(); c.save(); c.clip(); c.fillStyle = id ? k.color(id) : ROJO; for (const y of [22, 66]) { c.beginPath(); c.moveTo(CX - 60, CY + y + 12); c.lineTo(CX + 60, CY + y - 4); c.lineTo(CX + 60, CY + y + 18); c.lineTo(CX - 60, CY + y + 34); c.fill(); } c.restore(); c.stroke(); trazo(c, 6); c.beginPath(); c.roundRect(CX - 38, CY + 6, 76, 13, 5); c.fillStyle = TINTA; c.fill(); circ(c, CX, CY - 2, 25); c.fillStyle = LUZ; c.fill(); trazo(c, 6); circ(c, CX, CY - 2, 11); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.moveTo(CX - 30, CY - 22); c.lineTo(CX, CY - 52); c.lineTo(CX + 30, CY - 22); c.closePath(); c.fillStyle = TINTA; c.fill(); c.restore();
  if (id && !v.demo) k.etiqueta(c, CX, CY + 138, id, { tam: 26, color: TINTA, borde: LUZ });
}
let banda = 0, quien = null, olas = 0;

// Último movimiento real del ratón: las coordenadas del mundo también cambian cuando se mueve la cámara
let movio = -1e9, oye = false; const oido = () => { movio = -1e9; if (oye) return; oye = true; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') movio = performance.now(); }); };
export default {
  id: 'faro', titulo: 'Faro', frase: 'Cruza a oscuras. Cuando te toque ser el faro, congélalos con tu luz.', min: 2, max: 6, plazas: 5, letra: 'Alfa Slab One', borde: 'recto', demo: 7,
  colores: { fondo: NOCHE, panel: LUZ, tinta: TINTA, acento: ROJO, sobre: CREMA, jugadores: ['#ff7550', '#7fd6a8', '#f79cc0', '#8fb4ff', '#c98bf0', '#f4f0e2'] },
  mundo: { w: W, h: H }, margen: 1, puntosTexto: p => (p === 1 ? '1 punto' : `${p} puntos`),
  controles: { palanca: true, puntero: true, botones: [{ id: 'a', texto: 'Fuerza', ayuda: 'Remar fuerte (hace olas) o destello del faro', teclas: ['Space', 'ShiftLeft'], raton: 0 }], texto: { palanca: 'Remar', puntero: 'Girar el faro' } },
  leer(ent, v) {
    // El ratón manda desde que se mueve hasta que se usan las teclas; quieto donde quedó al pulsar Jugar no gira el faro
    if (v?.uso === 'tactil') { if (!ent.p) ent.px = ent.py = null; } else { if (ent.p) movio = performance.now(); if (Math.hypot(ent.x, ent.y) > 0.25) movio = -1e9; if (movio < 0) ent.px = ent.py = null; }
    const b = document.querySelector('.k-boton'), t = v?.yo && v.yo === v.e?.faro ? 'Destello' : 'Fuerza'; if (b && b.textContent !== t) b.textContent = t;
  },
  camara: v => { const j = v.e.jugadores[v.yo]; return v.vertical && j && typeof j.x === 'number' ? (v.yo === v.e.faro ? { x: CX, y: 500, ancho: 1240, alto: 1000 } : { x: lim(j.x + 120, 400, W - 400), y: 500, ancho: 820, alto: 960 }) : null; },
  reglas, interpolar: { jugadores: ['x', 'y', '~a'] }, salto: 260,
  predecir(j, ent, dt, e, yo) { if (e.fase !== 'cruce') return; if (yo === e.faro) girar(j, ent, dt); else remar(j, ent, dt, e.rocas); },
  marcador: (e, id) => ({ puntos: e.jugadores[id]?.puntos ?? 0 }), recarga: (e, id) => ({ a: id === e.faro ? e.recarga / 6 : 0 }),
  alEmpezar() { oido(); banda = 0; quien = null; },
  dibujar(c, v, k) {
    const { e } = v, F = e.jugadores[e.faro], cruce = e.fase === 'cruce', a = F?.a ?? 0, soy = v.yo && v.yo === e.faro; banda = Math.max(0, banda - v.dt); if (quien !== e.faro) { quien = e.faro; if (e.fase === 'aviso') banda = AVISO; }
    tapiz(c, v, k.capa('noche', 600, 600, q => mar(q, NOCHE, '#416f82', '#1b3947'))); const s = v.visible;
    // muelles
    for (const [x0, x1, i] of [[s.x0 - 50, 112, 0], [W - 112, s.x1 + 50, 1]]) { c.fillStyle = i ? ROJO : '#8b5a3a'; c.fillRect(x0, s.y0, x1 - x0, s.y1 - s.y0); for (let y = Math.floor(s.y0 / 54) * 54; y < s.y1; y += 54) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); trazo(c, 5); } const x = i ? x0 : x1; c.beginPath(); c.moveTo(x, s.y0); c.lineTo(x, s.y1); trazo(c, 10); c.save(); c.translate(i ? W - 56 : 56, H / 2); c.rotate(i ? Math.PI / 2 : -Math.PI / 2); c.font = `64px ${k.letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 16; c.strokeStyle = TINTA; c.lineJoin = 'round'; c.strokeText(i ? 'PUERTO' : 'SALIDA', 0, 0); c.fillStyle = CREMA; c.fillText(i ? 'PUERTO' : 'SALIDA', 0, 0); c.restore(); }
    if (cruce || e.fase === 'aviso') { c.save(); haz(c, a, e.rocas); c.clip(); tapiz(c, v, k.capa('luz', 600, 600, q => mar(q, LUZ, '#e9ac2c', '#fff0b8'))); c.fillStyle = 'rgba(226,80,47,.35)'; c.fillRect(W - 112, s.y0, s.x1 - W + 200, 3000); c.restore(); haz(c, a, e.rocas); trazo(c, 5); }
    if (e.destello > 0) { c.fillStyle = `rgba(255,240,184,${Math.min(0.75, e.destello * 1.3)})`; c.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0); }
    for (const r of e.rastros) { const f = r.t / 1.5; c.globalAlpha = (1 - f) * 0.95; for (const q of [0, 0.35]) { circ(c, r.x, r.y, 14 + Math.max(0, f - q * 0.5) * 95); trazo(c, 6 * (1 - f) + 1.5, CREMA); } c.globalAlpha = 1; }
    e.rocas.forEach((p, i) => roca(c, p, i, Math.abs(dif(Math.atan2(p.y - CY, p.x - CX), a)) < ANCHO)); for (const id in e.jugadores) { const j = e.jugadores[id]; if (id !== e.faro && typeof j.x === 'number' && !j.oculto) barco(c, v, k, id, j, alumbra(a, j, e.rocas)); } torre(c, v, k, e.faro);
  },
  hud(c, v, k, { w, h }) {
    const { e } = v; if (v.fase !== 'juego' || !v.yo) return; const soy = v.yo === e.faro, j = e.jugadores[v.yo]; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (e.fase === 'aviso') { const f = 1 - e.t / AVISO, g = f < 0.12 ? f / 0.12 : f > 0.92 ? (1 - f) / 0.08 : 1, t = soy ? '¡Eres el faro!' : `${k.nombre(e.faro)} es el faro`, b = soy ? 'Gira la luz y congela a quien veas' : 'Llega al puerto. Las rocas te tapan', q = Math.min(84, w / (t.length * 0.62)); c.save(); c.translate(w / 2, h * 0.42); c.scale(1, g); c.fillStyle = TINTA; c.fillRect(-w, -q * 1.35, w * 2, q * 2.6 + 10); c.fillStyle = soy ? LUZ : CREMA; c.fillRect(-w, -q * 1.35, w * 2, q * 2.6); c.fillStyle = TINTA; c.font = `${q}px ${k.letra}`; c.fillText(t, 0, -q * 0.3); c.font = `800 ${Math.min(22, w / 20)}px Schibsted, sans-serif`; c.fillText(b, 0, q * 0.72); c.restore(); return; }
    const t = soy ? 'Eres el faro' : j?.hielo > 0 ? '¡Congelado! Que te toque alguien' : `Turno ${e.i + 1} de ${e.orden.length}`, q = Math.min(17, w / 24), y = w < 520 ? 72 : 70; c.font = `800 ${q}px Schibsted, sans-serif`; const a = c.measureText(t).width + 28; c.fillStyle = TINTA; c.beginPath(); c.roundRect(w / 2 - a / 2, y - q, a, q * 2, q); c.fill(); c.fillStyle = soy ? LUZ : j?.hielo > 0 ? '#bfeaf5' : CREMA; c.fillText(t, w / 2, y + 1);
    if (j?.frio > 0.05 && !soy) { c.strokeStyle = `rgba(191,234,245,${j.frio * 0.9})`; c.lineWidth = 44 * j.frio; c.strokeRect(0, 0, w, h); }
  },
  alEvento({ t, d }, v, k) {
    const mio = d.id === v.yo, soy = v.yo && v.yo === v.e.faro;
    if (t === 'turno') k.sonar('campana', { tono: 0.7 }); else if (t === 'zarpan') { k.sonar((s, q, n, { nota }) => { nota(s, q, { de: 118, a: 112, dur: 0.9, vol: 0.5, onda: 'sawtooth' }); nota(s, q, { de: 176, a: 170, dur: 0.9, vol: 0.25, onda: 'triangle' }); }); }
    else if (t === 'hiela') { k.sonar('roto', { x: d.x, tono: 1.5 }); k.sonar('golpe', { x: d.x, tono: 1.8 }); k.estallido({ x: d.x, y: d.y, n: 24, color: ['#fff', '#bfeaf5', LUZ], forma: 'estrella', tam: 15, vel: 480, vida: 0.7 }); k.anillo({ x: d.x, y: d.y, color: '#fff', a: 150, grosor: 18 }); k.sacudir(mio ? 0.7 : soy ? 0.4 : 0.15); k.rotulo({ x: d.x, y: d.y - 80, texto: soy ? '¡Helado! +1' : mio ? '¡Brrr!' : '¡Clac!', color: '#dff6fb', borde: TINTA, tam: soy || mio ? 58 : 38 }); }
    else if (t === 'suelta' || t === 'rescata') { k.sonar('roto', { x: d.x, tono: 0.9, vol: 0.6 }); k.estallido({ x: d.x, y: d.y, n: 14, color: ['#fff', '#bfeaf5'], forma: 'cuadro', vel: 380, tam: 13, vida: 0.6 }); if (t === 'rescata') k.rotulo({ x: d.x, y: d.y - 70, texto: '¡Al rescate!', color: '#7fd6a8', borde: TINTA, tam: 44 }); }
    else if (t === 'llega') { k.sonar('moneda', { x: d.x }); k.estallido({ x: d.x, y: d.y, n: 22, color: [k.color(d.id), LUZ, CREMA], vel: 480, tam: 12, vida: 0.8, forma: 'cuadro' }); k.rotulo({ x: d.x - 70, y: d.y - 40, texto: mio ? '¡Puerto! +2' : '+2', color: k.color(d.id), borde: TINTA, tam: mio ? 62 : 48 }); if (mio) k.sacudir(0.3); }
    else if (t === 'destello') { k.sonar('zas', { tono: 0.6 }); k.sonar('campana', { tono: 2 }); k.anillo({ x: CX, y: CY, color: '#fff', a: 900, grosor: 50, vida: 0.7 }); k.sacudir(0.25); }
  },
};
