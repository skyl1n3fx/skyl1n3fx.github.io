// Bomba caliente: la bomba se pasa al tocar a alguien y nadie sabe cuándo explota.
const W = 1600, H = 1000, CX = 800, CY = 520, R0 = 425, r = 43, TAU = Math.PI * 2, TINTA = '#1b1420', CREMA = '#fff3d6', ROJO = '#e8281e';
const lerp = (a, b, f) => a + (b - a) * Math.max(0, Math.min(1, f)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const vivos = e => Object.keys(e.jugadores).filter(id => e.jugadores[id].vivo);

// Paso de una persona; lo comparten el árbitro y la predicción local
function mover(j, ent, dt, lleva, R) {
  const vel = (lleva ? 395 : 345) * (j.lento > 0 ? 0.25 : 1) * (j.prisa > 0 ? 1.25 : 1), k = j.suelto > 0 ? 1.6 : 11, f = 1 - Math.exp(-k * dt);
  j.vx += (ent.x * vel - j.vx) * f; j.vy += (ent.y * vel - j.vy) * f; j.x += j.vx * dt; j.y += j.vy * dt; if (Math.hypot(ent.x, ent.y) > 0.2) j.a = Math.atan2(ent.y, ent.x);
  for (const c of ['lento', 'prisa', 'suelto', 'rec', 'inmune']) j[c] = Math.max(0, j[c] - dt);
  const d = Math.hypot(j.x - CX, j.y - CY), m = R - 14; if (d > m && d < m + 70 && (j.suelto <= 0 || (j.vx * (j.x - CX) + j.vy * (j.y - CY)) / d < 330)) { j.x = CX + (j.x - CX) / d * m; j.y = CY + (j.y - CY) / d * m; } // andando nadie se cae: hay que empujarle fuerte
}
function empujar(j, x, y, t = 0.32) { j.vx += x; j.vy += y; j.suelto = Math.max(j.suelto, t); }
function ruleta(e, u, t = 1.5) { const V = vivos(e); e.bomba = { id: null, apunta: V.length > 1 ? u.elige(V) : null, t, salto: 0, calor: 0 }; }
function eliminar(e, id, u, como) { const j = e.jugadores[id]; if (!j.vivo || vivos(e).length < 2) return;
  // Con poca gente hay varias vidas: vuelve cerca del centro, a salvo un momento
  if (--j.vidas > 0) { u.emitir(como, { id, x: j.x, y: j.y, queda: j.vidas }); const a = u.entre(0, TAU); Object.assign(j, { x: CX + Math.cos(a) * e.R * 0.45, y: CY + Math.sin(a) * e.R * 0.45, vx: 0, vy: 0, suelto: 0, lento: 0, inmune: 1.2 }); return; }
  j.vivo = false; j.orden = ++e.fuera; j.ang = Math.atan2(j.y - CY, j.x - CX); j.rec = 1; u.emitir(como, { id, x: j.x, y: j.y }); }

const reglas = {
  crear: (u, { n }) => ({ jugadores: {}, vidas: n <= 3 ? 3 : n <= 6 ? 2 : 1, R: R0, meta: R0, fuera: 0, n: 0, mecha: 0, bomba: { id: null, apunta: null, t: 1, salto: 0, calor: 0 } }),
  entrar(e, j) {
    e.n++; const a = -Math.PI / 2 + j.i / j.n * TAU;
    e.jugadores[j.id] = { x: CX + Math.cos(a) * 290, y: CY + Math.sin(a) * 290, vx: 0, vy: 0, a: a + Math.PI, vivo: !j.tarde, vidas: e.vidas, orden: j.tarde ? 0 : 99, ang: a, lento: 0, prisa: 0, suelto: 0, rec: 0, inmune: 0 };
  },
  salir(e, id) { delete e.jugadores[id]; if (e.bomba.id === id) e.bomba.id = null; },
  activo: (e, id) => !!e.jugadores[id]?.vivo,
  empezar(e, u) { ruleta(e, u, 1.2); },
  tick(e, dt, ent, u) {
    const V = vivos(e), B = e.bomba;
    for (const id in e.jugadores) {
      const j = e.jugadores[id], m = ent[id]; if (!m) continue;
      if (!j.vivo) { soplar(e, id, j, m, dt, u); continue; }
      mover(j, m, dt, B.id === id, e.R);
      if (m.pulso.a && j.rec <= 0) { j.rec = 1.5; const l = Math.hypot(m.x, m.y), a = l > 0.2 ? Math.atan2(m.y, m.x) : j.a; j.a = a; empujar(j, Math.cos(a) * 640, Math.sin(a) * 640, 0.2); j.lento = 0; u.emitir('embiste', { id, x: j.x, y: j.y, a }); }
    }
    // Choques: el que viene rápido manda a volar al otro
    for (let p = 0; p < V.length; p++) for (let q = p + 1; q < V.length; q++) {
      const a = e.jugadores[V[p]], b = e.jugadores[V[q]], d = dist(a, b) || 1; if (d > r * 2 + 5) continue;
      const nx = (b.x - a.x) / d, ny = (b.y - a.y) / d, h = Math.max(0, r * 2 - d) / 2; a.x -= nx * h; a.y -= ny * h; b.x += nx * h; b.y += ny * h;
      const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny, imp = va - vb;
      if (imp > 700) { const k = imp * 0.42; empujar(va > -vb ? a : b, nx * k * (va > -vb ? -0.9 : 0.9), ny * k * (va > -vb ? -0.9 : 0.9), 0.12); empujar(va > -vb ? b : a, nx * k * (va > -vb ? 1 : -1), ny * k * (va > -vb ? 1 : -1), 0.2); u.emitir('choque', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, f: imp }); }
      const de = B.id === V[p] ? V[p] : B.id === V[q] ? V[q] : null; if (!de) continue; const para = de === V[p] ? V[q] : V[p], D = e.jugadores[de], P = e.jugadores[para];
      if (P.inmune > 0) continue; B.id = para; D.inmune = 0.8; D.prisa = 0.6; P.lento = 0.38; P.rec = Math.min(P.rec, 0.4); u.emitir('pasa', { de, para, x: P.x, y: P.y });
    }
    // La bomba. El tictac se acelera pero miente: no depende de la mecha
    if (B.id) {
      e.mecha -= dt; B.calor += dt; B.salto -= dt; if (B.salto <= 0) { B.salto = lerp(0.62, 0.17, B.calor / 11) * u.entre(0.7, 1.35); u.emitir('tic', { c: B.calor }); }
      if (e.mecha <= 0) {
        const id = B.id, j = e.jugadores[id]; eliminar(e, id, u, 'pum');
        for (const o of vivos(e)) { const q = e.jugadores[o], d = dist(j, q) || 1, f = Math.max(0, 1 - d / 330); if (f) empujar(q, (q.x - j.x) / d * f * 900, (q.y - j.y) / d * f * 900, 0.18 + f * 0.2); }
        encoger(e, u); ruleta(e, u);
      }
    } else if (V.length > 1) {
      B.t -= dt; B.salto -= dt; if (B.salto <= 0) { B.salto = lerp(0.3, 0.07, B.t / 1.2); const o = V.filter(id => id !== B.apunta); B.apunta = u.elige(o.length ? o : V); u.emitir('ruleta', { id: B.apunta }); }
      if (B.t <= 0 && e.jugadores[B.apunta]?.vivo) { B.id = B.apunta; B.calor = 0; B.salto = 0.4; e.mecha = u.entre(5, 8 + V.length); e.jugadores[B.id].lento = 0.3; u.emitir('toca', { id: B.id, x: e.jugadores[B.id].x, y: e.jugadores[B.id].y }); }
    }
    e.meta = Math.max(150, e.meta - dt * (V.length <= 2 ? (e.vidas > 1 ? 5 : 9) : 2.2)); e.R += (e.meta - e.R) * (1 - Math.exp(-dt * 2.2));
    for (const id of vivos(e)) { const j = e.jugadores[id]; if (Math.hypot(j.x - CX, j.y - CY) > e.R + 8 && vivos(e).length > 1) { eliminar(e, id, u, 'cae'); encoger(e, u); if (B.id === id || B.apunta === id) ruleta(e, u); } }
    if (vivos(e).length < 2) { e.bomba.id = e.bomba.apunta = null; }
  },
  resultado(e) {
    const V = vivos(e); if (V.length > 1) return null; const ids = Object.keys(e.jugadores), g = V[0] ?? ids.sort((a, b) => e.jugadores[b].orden - e.jugadores[a].orden)[0];
    const puntos = {}; for (const id of ids) puntos[id] = id === g ? ids.length - 1 : Math.max(0, e.jugadores[id].orden - 1); return { ganadores: [g], puntos };
  },
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id], B = e.bomba; m.t = (m.t ?? 0) - dt; if (m.t > 0) { m.e.a = false; return m.e; }
    m.t = u.entre(0.08, 0.2); m.e = { x: 0, y: 0, a: false }; if (!j) return m.e;
    if (!j.vivo) { // fantasma: busca a alguien cerca del borde y sopla
      const o = vivos(e).map(k => e.jugadores[k]).sort((a, b) => Math.hypot(b.x - CX, b.y - CY) - Math.hypot(a.x - CX, a.y - CY))[0]; if (!o) return m.e;
      const a = Math.atan2(CY - o.y, CX - o.x) + (m.des ??= u.entre(-0.5, 0.5)), x = CX + Math.cos(a) * 400 - j.x, y = CY + Math.sin(a) * 400 - j.y, l = Math.hypot(x, y) || 1; m.e.x = x / l; m.e.y = y / l; m.e.a = l < 130 && u.rng() < 0.12; return m.e;
    }
    const otros = vivos(e).filter(k => k !== id), c = Math.hypot(j.x - CX, j.y - CY); let x = 0, y = 0; m.giro ??= u.elige([-1, 1]); if (u.rng() < 0.03) m.giro *= -1;
    if (B.id === id) {
      const p = otros.filter(k => !(e.jugadores[k].inmune > 0)).map(k => e.jugadores[k]).sort((a, b) => dist(j, a) - dist(j, b))[0];
      if (p) { const d = dist(j, p), t = Math.min(0.45, d / 600), X = p.x + p.vx * t - j.x, Y = p.y + p.vy * t - j.y, l = Math.hypot(X, Y) || 1; x = X / l; y = Y / l; m.e.a = d < 235 && j.rec <= 0 && c < e.R - 60 && u.rng() < 0.45; }
    } else {
      const q = e.jugadores[B.id ?? '']; if (q) { const d = dist(j, q) || 1, w = Math.max(0, 1 - d / 420) * 2.2, nx = (j.x - q.x) / d, ny = (j.y - q.y) / d; x += nx * w - ny * w * 0.5 * m.giro; y += ny * w + nx * w * 0.5 * m.giro; m.e.a = d < 150 && j.rec <= 0 && c < e.R - 150 && u.rng() < 0.3; }
      for (const k of otros) { const o = e.jugadores[k], d = dist(j, o) || 1; if (d < 130) { x += (j.x - o.x) / d * 0.5; y += (j.y - o.y) / d * 0.5; } }
      x += Math.cos(j.a + m.giro * 0.7) * 0.3; y += Math.sin(j.a + m.giro * 0.7) * 0.3;
      // de vez en cuando se anima a empujar a quien está al borde
      const borde = otros.map(k => e.jugadores[k]).find(o => Math.hypot(o.x - CX, o.y - CY) > e.R - 90 && dist(o, j) < 210 && c < Math.hypot(o.x - CX, o.y - CY) - 40); if (borde && j.rec <= 0 && u.rng() < 0.12) { const d = dist(j, borde) || 1; x = (borde.x - j.x) / d; y = (borde.y - j.y) / d; m.e.a = true; }
    }
    if (m.e.a) { const l = Math.hypot(x, y) || 1; if (Math.hypot(j.x + x / l * 190 - CX, j.y + y / l * 190 - CY) > e.R - 25) m.e.a = false; }
    const g = Math.max(0, (c - e.R + 165) / 110); x += (CX - j.x) / (c || 1) * g * 2; y += (CY - j.y) / (c || 1) * g * 2; const l = Math.hypot(x, y); if (l > 0.15) { m.e.x = x / Math.max(1, l); m.e.y = y / Math.max(1, l); } return m.e;
  },
  // La mecha es secreta: no sale del anfitrión. Quien lo releva enciende otra.
  instantanea: e => ({ ...e, mecha: undefined }),
  restaurar: (e, u) => ({ ...e, mecha: u.entre(3, 8) }),
};
function encoger(e, u) { const n = Math.max(1, e.n - 1), q = vivos(e).length - 1; e.meta = Math.min(e.meta, R0 * (0.5 + 0.5 * q / n)); u.emitir('encoge', { R: e.R }); }
// Quien ya cayó sigue jugando: vuela alrededor y sopla hacia dentro
function soplar(e, id, j, m, dt, u) {
  j.rec = Math.max(0, j.rec - dt); const rr = e.R + 105, l = Math.hypot(m.x, m.y); if (l > 0.15) { const w = Math.atan2(m.y, m.x) - j.ang; j.ang += Math.sin(w) * l * dt * 430 / rr; }
  const f = 1 - Math.exp(-dt * 6); j.x += (CX + Math.cos(j.ang) * rr - j.x) * f; j.y += (CY + Math.sin(j.ang) * rr - j.y) * f; j.a = j.ang + Math.PI; j.vx = j.vy = 0;
  if (!m.pulso.a || j.rec > 0) return; j.rec = 3.2; u.emitir('sopla', { id, x: j.x, y: j.y, a: j.a });
  for (const o of vivos(e)) { const q = e.jugadores[o], d = dist(j, q) || 1, dx = (q.x - j.x) / d, dy = (q.y - j.y) / d; if (d < 430 && dx * Math.cos(j.a) + dy * Math.sin(j.a) > 0.82) empujar(q, dx * 520 * (1.15 - d / 430), dy * 520 * (1.15 - d / 430), 0.35); }
}

// ---------------------------------------------------------------- dibujo: viñeta de tebeo
const trazo = (c, g = 7) => { c.lineWidth = g; c.strokeStyle = TINTA; c.lineJoin = c.lineCap = 'round'; c.stroke(); }, circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); };
const oscuro = (h, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
function fondo(c, v, k) {
  const l = k.capa('trama', 600, 600, q => { q.fillStyle = '#ffc21f'; q.fillRect(0, 0, 600, 600); q.fillStyle = '#ff9d12'; for (let y = 0; y < 21; y++) for (let x = -1; x < 21; x++) { circ(q, x * 30 + (y % 2 ? 15 : 0), y * 30, 8.5); q.fill(); } });
  const s = v.visible; for (let x = Math.floor(s.x0 / 600); x * 600 < s.x1; x++) for (let y = Math.floor(s.y0 / 600); y * 600 < s.y1; y++) c.drawImage(l, x * 600, y * 600, 601, 601);
  // rayos de viñeta que giran despacio detrás de la mesa
  c.fillStyle = '#ffdc66'; const g = v.t * 0.05; for (let i = 0; i < 14; i++) { const a = g + i * TAU / 14; c.beginPath(); c.moveTo(CX, CY); c.lineTo(CX + Math.cos(a) * 1900, CY + Math.sin(a) * 1900); c.lineTo(CX + Math.cos(a + 0.2) * 1900, CY + Math.sin(a + 0.2) * 1900); c.fill(); }
}
function mesa(c, v) {
  const R = v.e.R, tiembla = Math.abs(v.e.R - v.e.meta) > 6 ? Math.sin(v.t * 60) * 3 : 0, x = CX + tiembla;
  c.fillStyle = 'rgba(27,20,32,.9)'; circ(c, x, CY + 92, R + 4); c.fill(); c.fillStyle = oscuro(ROJO, 0.72); c.beginPath(); c.arc(x, CY, R, 0, Math.PI); c.lineTo(x - R, CY + 58); c.arc(x, CY + 58, R, Math.PI, 0, true); c.closePath(); c.fill(); trazo(c, 9);
  c.lineWidth = 6; for (let i = 1; i < 14; i++) { const a = i * Math.PI / 14; c.beginPath(); c.moveTo(x + Math.cos(a) * R, CY + Math.sin(a) * R); c.lineTo(x + Math.cos(a) * R, CY + Math.sin(a) * R + 58); c.stroke(); }
  circ(c, x, CY, R); c.fillStyle = ROJO; c.fill(); trazo(c, 9); circ(c, x, CY, R - 24); c.fillStyle = CREMA; c.fill(); c.save(); c.clip();
  c.fillStyle = '#ffe3a6'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.moveTo(x, CY); c.arc(x, CY, R, a, a + TAU / 24); c.fill(); } c.restore();
  circ(c, x, CY, R - 24); trazo(c, 5); circ(c, x, CY, 62); c.fillStyle = '#ffc21f'; c.fill(); trazo(c, 6);
}
function persona(c, v, k, id, j) {
  const col = k.color(id), lleva = v.e.bomba.id === id, apunta = !v.e.bomba.id && v.e.bomba.apunta === id, vel = Math.hypot(j.vx, j.vy), paso = Math.sin(v.t * 20 + j.x * 0.02) * Math.min(1, vel / 200), dx = Math.cos(j.a), dy = Math.sin(j.a);
  c.save(); c.translate(j.x, j.y); c.scale(r / 36, r / 36); c.fillStyle = 'rgba(27,20,32,.28)'; c.beginPath(); c.ellipse(0, 26, 38, 22, 0, 0, TAU); c.fill();
  if (id === v.yo) { c.setLineDash([14, 11]); c.lineDashOffset = -v.t * 40; c.beginPath(); c.arc(0, 6, 53, 0, TAU); c.lineWidth = 6; c.strokeStyle = TINTA; c.stroke(); c.setLineDash([]); }
  c.fillStyle = TINTA; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 15, 28 + s * paso * 7, 13, 9, 0, 0, TAU); c.fill(); }
  c.translate(0, -8 - Math.abs(paso) * 5); if (lleva) c.translate(Math.sin(v.t * 55) * 2.5, 0); c.rotate(dx * Math.min(0.2, vel / 2400)); const g = j.suelto > 0 ? 1.12 : 1; c.scale(g, 2 - g);
  circ(c, 0, 0, 36); c.fillStyle = col; c.fill(); c.save(); c.clip(); c.fillStyle = oscuro(col, 0.72); circ(c, 0, 0, 72); c.arc(-10, -12, 41, 0, TAU, true); c.fill(); c.restore(); circ(c, 0, 0, 36); trazo(c, 6.5);
  const ojo = lleva ? 13.5 : 10.5; for (const s of [-1, 1]) { circ(c, s * 13 + dx * 9, -5 + dy * 9, ojo); c.fillStyle = '#fff'; c.fill(); trazo(c, 4); circ(c, s * 13 + dx * 13, -5 + dy * 14, lleva ? 3.5 : 5); c.fillStyle = TINTA; c.fill(); }
  if (dy > -0.5) { c.beginPath(); if (lleva) { c.ellipse(dx * 9, 17 + dy * 4, 9, 7, 0, 0, TAU); c.fillStyle = TINTA; c.fill(); } else { c.arc(dx * 9, 10 + dy * 5, 7, 0.2, Math.PI - 0.2); trazo(c, 4); } }
  c.restore();
  if (lleva) bomba(c, v, j.x, j.y - 100, 41); else if (apunta) { c.save(); c.translate(j.x, j.y - 98 + Math.sin(v.t * 18) * 6); c.beginPath(); c.moveTo(-24, -26); c.lineTo(24, -26); c.lineTo(0, 14); c.closePath(); c.fillStyle = ROJO; c.fill(); trazo(c, 6); c.restore(); }
  if (!v.demo) k.etiqueta(c, j.x, j.y + 68, id, { tam: 22, color: TINTA, borde: CREMA });
}
function bomba(c, v, x, y, q) {
  const cal = Math.min(1, v.e.bomba.calor / 11), lat = 1 + (0.06 + cal * 0.13) * Math.max(0, Math.sin(v.t * (7 + cal * 17))), s = lat; c.save(); c.translate(x, y); c.rotate(Math.sin(v.t * 11) * 0.12); c.scale(s, s);
  c.beginPath(); c.moveTo(10, -q); c.quadraticCurveTo(22, -q - 26, 38, -q - 14); c.lineWidth = 12; c.strokeStyle = TINTA; c.lineCap = 'round'; c.stroke(); c.lineWidth = 5; c.strokeStyle = CREMA; c.stroke();
  circ(c, 0, 0, q); c.fillStyle = lat > 1.06 ? ROJO : '#3a2f45'; c.fill(); trazo(c, 7); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-12, -13, 8, 5, -0.7, 0, TAU); c.fill(); c.fillStyle = TINTA; c.fillRect(2, -q - 8, 18, 13);
  c.translate(38, -q - 14); c.rotate(v.t * 9); c.fillStyle = '#ffdc66'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, l = i % 2 ? 8 : 20 + Math.sin(v.t * 40 + i) * 4; c.lineTo(Math.cos(a) * l, Math.sin(a) * l); } c.closePath(); c.fill(); trazo(c, 4); c.restore();
}
function fantasma(c, v, k, id, j) {
  c.save(); c.translate(j.x, j.y + Math.sin(v.t * 3 + j.ang) * 8); c.scale(1.25, 1.25); if (id === v.yo) { c.setLineDash([14, 11]); circ(c, 0, 0, 52); c.lineWidth = 6; c.strokeStyle = TINTA; c.stroke(); c.setLineDash([]); }
  const dx = Math.cos(j.a), dy = Math.sin(j.a); c.beginPath(); c.arc(0, -6, 27, Math.PI, 0); c.lineTo(27, 24); for (let i = 1; i <= 4; i++) c.lineTo(27 - i * 13.5, i % 2 ? 14 : 24 + Math.sin(v.t * 6 + i) * 3); c.closePath(); c.fillStyle = '#fff'; c.fill(); trazo(c, 6);
  c.beginPath(); c.arc(0, -6, 27, Math.PI + 0.35, -0.35); c.closePath(); c.fillStyle = k.color(id); c.fill(); trazo(c, 5); for (const s of [-1, 1]) { circ(c, s * 9 + dx * 6, 0 + dy * 5, 4.5); c.fillStyle = TINTA; c.fill(); } circ(c, dx * 9, 11 + dy * 4, j.rec > 2.8 ? 7 : 3); c.fill(); c.restore();
  if (id === v.yo) k.etiqueta(c, j.x, j.y + 50, id, { tam: 22, color: TINTA, borde: CREMA });
}
// Globo de tebeo con puntas
function globo(c, x, y, t, f, letra) {
  const s = f < 0.12 ? f / 0.12 * 1.2 : f < 0.2 ? 1.2 - (f - 0.12) * 2.5 : 1; c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-0.1); if (f > 0.8) c.globalAlpha = (1 - f) * 5;
  for (const [q, col] of [[230, ROJO], [165, '#ffdc66']]) { c.beginPath(); for (let i = 0; i < 28; i++) { const a = i * TAU / 28, l = q * (i % 2 ? 0.66 : 0.95 + Math.sin(i * 7.3) * 0.17); c.lineTo(Math.cos(a) * l * 1.18, Math.sin(a) * l * 0.86); } c.closePath(); c.fillStyle = col; c.fill(); trazo(c, 9); }
  c.font = `118px ${letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 22; c.strokeStyle = TINTA; c.strokeText(t, 0, 6); c.fillStyle = '#fff'; c.fillText(t, 0, 6); c.restore();
}
let globos = [], trozos = [];

export default {
  id: 'bomba-caliente', titulo: 'Bomba caliente', frase: 'Toca a alguien para pasarle la bomba. Nadie sabe cuándo explota.', min: 2, max: 8, plazas: 6, letra: 'Bangers', borde: 'comic',
  colores: { fondo: '#ffc21f', panel: CREMA, tinta: TINTA, acento: ROJO, sobre: CREMA, jugadores: ['#1e6fe0', '#1da65a', '#ff6fa8', '#ff7a1a', '#19bccb', '#7b45c9', '#a6ce2b', '#9a5b33'] },
  mundo: { w: W, h: H }, margen: 1, demo: 3.5,
  controles: { palanca: true, botones: [{ id: 'a', texto: 'Embestir', ayuda: 'Empujar o escapar', teclas: ['Space'], raton: 0 }], texto: { palanca: 'Correr' } },
  camara: v => ({ x: CX, y: CY + 12, ancho: v.e.R * 2 + 90, alto: v.e.R * 2 + (v.fase === 'fin' ? 330 : 190) }),
  reglas, interpolar: { jugadores: ['x', 'y', '~a'] },
  predecir(j, ent, dt, e, yo) { if (j.vivo) mover(j, ent, dt, e.bomba.id === yo, e.R); },
  marcador: (e, id) => ({ fuera: !e.jugadores[id]?.vivo, ...(e.vidas > 1 ? { puntos: '♥'.repeat(Math.max(0, e.jugadores[id]?.vidas ?? 0)) } : null) }), puntosTexto: p => (p ? `superó a ${p}` : ''),
  recarga: (e, id) => ({ a: (e.jugadores[id]?.rec ?? 0) / (e.jugadores[id]?.vivo ? 1.5 : 3.2) }),
  alEmpezar() { globos = []; trozos = []; },
  dibujar(c, v, k) {
    const { e } = v; fondo(c, v, k); mesa(c, v);
    trozos = trozos.filter(t => (t.t += v.dt) < 1.1); for (const t of trozos) { c.save(); c.translate(t.x + t.vx * t.t, t.y + t.t * t.t * 620); c.rotate(t.w * t.t); c.beginPath(); c.moveTo(-26, -13); c.lineTo(22, -18); c.lineTo(28, 12); c.lineTo(-14, 19); c.closePath(); c.fillStyle = t.c; c.fill(); trazo(c, 5); c.restore(); }
    const ids = Object.keys(e.jugadores).sort((a, b) => e.jugadores[a].y - e.jugadores[b].y); for (const id of ids) if (!e.jugadores[id].vivo) fantasma(c, v, k, id, e.jugadores[id]); for (const id of ids) if (e.jugadores[id].vivo) persona(c, v, k, id, e.jugadores[id]);
    const j = e.jugadores[e.bomba.id]; if (j && Math.random() < 0.7) k.estallido({ x: j.x + 40, y: j.y - 160, n: 1, color: ['#ffdc66', '#ff7a1a', '#fff'], vel: 160, vida: 0.35, tam: 7, forma: 'chispa', grav: 500 });
  },
  encima(c, v, k) { globos = globos.filter(g => (g.t += v.dt) < 0.95); for (const g of globos) globo(c, g.x, g.y, g.texto, g.t / 0.95, k.letra); },
  // Quien lleva la bomba lo ve en toda la pantalla
  hud(c, v, k, { w, h }) { if (v.e.bomba.id !== v.yo || v.fase !== 'juego') return; const g = 10 + 7 * Math.sin(v.t * (8 + Math.min(14, v.e.bomba.calor * 1.4))); c.strokeStyle = ROJO; c.lineWidth = g * 2; c.strokeRect(0, 0, w, h); },
  alEvento({ t, d }, v, k) {
    const mio = d.id === v.yo || d.para === v.yo;
    if (t === 'tic') k.sonar('tic', { tono: 0.9 + Math.min(0.8, d.c * 0.06) });
    else if (t === 'ruleta') k.sonar('clic', { tono: 1.2, vol: 0.7 });
    else if (t === 'toca') { k.sonar('campana', { x: d.x, tono: 1.3 }); k.anillo({ x: d.x, y: d.y, color: ROJO, a: 170, grosor: 16 }); k.rotulo({ x: d.x, y: d.y - 200, texto: mio ? '¡La tienes tú!' : '¡Corran!', color: '#fff', borde: TINTA, tam: 62 }); }
    else if (t === 'pasa') { k.sonar('golpe', { x: d.x, tono: 1.3 }); k.sonar('zas', { x: d.x, vol: 0.5 }); k.estallido({ x: d.x, y: d.y, n: 14, color: ['#fff', '#ffdc66', ROJO], forma: 'estrella', tam: 15, vel: 460 }); k.anillo({ x: d.x, y: d.y, color: '#fff', a: 130, grosor: 14 }); k.sacudir(mio || d.de === v.yo ? 0.5 : 0.22); if (mio || d.de === v.yo || v.demo) k.rotulo({ x: d.x, y: d.y - 190, texto: mio ? '¡Quema!' : d.de === v.yo ? '¡Toda tuya!' : '¡Tuya!', color: mio ? '#ffdc66' : '#fff', borde: TINTA, tam: mio ? 64 : 48, giro: -0.08, vida: 0.7 }); }
    else if (t === 'embiste') { k.sonar('zas', { x: d.x, vol: 0.7 }); k.estallido({ x: d.x, y: d.y + 14, n: 7, color: ['#fff', '#ffe3a6'], forma: 'humo', tam: 20, vel: 220, rumbo: d.a + Math.PI, abanico: 1.2 }); }
    else if (t === 'choque') { k.sonar('empuje', { x: d.x, vol: Math.min(1, d.f / 700) }); k.estallido({ x: d.x, y: d.y, n: 6, color: '#fff', forma: 'chispa', vel: 420, vida: 0.3 }); k.sacudir(Math.min(0.3, d.f / 2600)); }
    else if (t === 'pum') { k.sonar('pum', { x: d.x }); k.sacudir(1); k.acercar(0.09); globos.push({ x: d.x, y: d.y - 30, t: 0, texto: '¡PUM!' }); k.estallido({ x: d.x, y: d.y, n: 40, color: [TINTA, '#ff7a1a', ROJO, '#ffdc66'], vel: 900, vida: 0.9, tam: 20 }); k.estallido({ x: d.x, y: d.y, n: 16, color: ['#fff', '#d9cbb0'], vel: 420, vida: 1.2, tam: 46, forma: 'humo' }); k.anillo({ x: d.x, y: d.y, color: '#fff', a: 420, grosor: 34, vida: 0.5 }); }
    else if (t === 'cae') { k.sonar('caida', { x: d.x }); k.sacudir(0.35); k.rotulo({ x: d.x, y: d.y - 40, texto: '¡Aaah!', color: '#fff', borde: TINTA, tam: 56 }); }
    else if (t === 'encoge') { k.sonar('roto', { tono: 0.5, vol: 0.6 }); for (let i = 0; i < 22; i++) { const a = Math.random() * TAU; trozos.push({ x: CX + Math.cos(a) * d.R, y: CY + Math.sin(a) * d.R, vx: Math.cos(a) * 130, w: (Math.random() - 0.5) * 9, t: -Math.random() * 0.15, c: i % 2 ? ROJO : CREMA }); } }
    else if (t === 'sopla') { k.sonar('zas', { x: d.x, tono: 0.5 }); k.estallido({ x: d.x + Math.cos(d.a) * 40, y: d.y + Math.sin(d.a) * 40, n: 22, color: ['#fff', '#e8f4ff'], forma: 'humo', tam: 24, vel: 900, vida: 0.55, rumbo: d.a, abanico: 0.8 }); }
  },
};
