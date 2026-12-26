// Tinta invisible: nadie se ve. Correr deja huellas, golpear te delata y quedarse quieto gotea.
const W = 1600, H = 900, r = 27, TAU = Math.PI * 2, TINTA = '#12203a', PAPEL = '#cfe4d8', META = 15, ALCANCE = 128, VIDA = 3.1, GOLPE = 0.5;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), dif = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function mover(j, ent, dt, piedras) {
  const f = 1 - Math.exp(-(j.suelto > 0 ? 4 : 13) * dt); j.vx += (ent.x * 320 - j.vx) * f; j.vy += (ent.y * 320 - j.vy) * f; j.x += j.vx * dt; j.y += j.vy * dt; if (Math.hypot(ent.x, ent.y) > 0.2) j.a = Math.atan2(ent.y, ent.x);
  j.x = Math.max(r + 14, Math.min(W - r - 14, j.x)); j.y = Math.max(r + 14, Math.min(H - r - 14, j.y));
  for (const p of piedras) { const d = Math.hypot(j.x - p.x, j.y - p.y) || 1, m = p.r + r; if (d < m) { j.x = p.x + (j.x - p.x) / d * m; j.y = p.y + (j.y - p.y) / d * m; } }
  for (const c of ['suelto', 'rec', 'golpe']) j[c] = Math.max(0, j[c] - dt);
}
function sitio(e, u) { // el hueco más lejos de todos
  let mejor = null, m = -1; for (let i = 0; i < 14; i++) { const p = { x: u.entre(110, W - 110), y: u.entre(110, H - 110) }; if (e.piedras.some(q => dist(p, q) < q.r + 50)) continue; let d = 1e9; for (const o of Object.values(e.jugadores)) if (o.vivo && typeof o.x === 'number') d = Math.min(d, dist(p, o)); if (d > m) { m = d; mejor = p; } } return mejor || { x: W / 2, y: 110 };
}
const nace = (e, u, puntos = 0) => ({ ...sitio(e, u), vx: 0, vy: 0, a: u.entre(0, TAU), vivo: true, vuelve: 0, rec: 0.3, golpe: 0, suelto: 0, puntos, quieto: 0, anda: 0, pie: 1 });
function pisa(e, u, id, x, y, a, p) { e.huellas.push({ x, y, a, p, d: id, t: 0 }); u.emitir('huella', { x: Math.round(x), y: Math.round(y), a, p }); }

const reglas = {
  crear(u) {
    const g = u.elige([-1, 1]), piedras = [{ x: W / 2, y: H / 2, r: 74 }]; for (const [x, y, q] of [[390, 250 * 1, 58], [470, 0, 46]]) { const yy = y ? y : 240; piedras.push({ x: W / 2 - x, y: H / 2 - g * yy * (y ? 0.72 : -0.75), r: q }, { x: W / 2 + x, y: H / 2 + g * yy * (y ? 0.72 : -0.75), r: q }); }
    return { jugadores: {}, piedras, huellas: [], oculto: false };
  },
  entrar(e, j, u) { e.jugadores[j.id] = nace(e, u); }, salir(e, id) { delete e.jugadores[id]; }, activo: (e, id) => !!e.jugadores[id]?.vivo,
  tick(e, dt, ent, u) {
    if (!e.oculto) { e.oculto = true; for (const id in e.jugadores) u.emitir('puf', { x: e.jugadores[id].x, y: e.jugadores[id].y }); }
    for (const h of e.huellas) h.t += dt; while (e.huellas.length && e.huellas[0].t > VIDA) e.huellas.shift();
    const golpes = [];
    for (const id in e.jugadores) {
      const j = e.jugadores[id], m = ent[id]; if (!m) continue;
      if (!j.vivo) { if ((j.vuelve -= dt) <= 0) { e.jugadores[id] = nace(e, u, j.puntos); u.emitir('naces', { x: e.jugadores[id].x, y: e.jugadores[id].y }, id); } continue; }
      const x = j.x, y = j.y; mover(j, m, dt, e.piedras); const d = Math.hypot(j.x - x, j.y - y); j.anda += d;
      if (j.anda > 44) { j.anda = 0; j.pie = -j.pie; const a = Math.atan2(j.y - y, j.x - x); pisa(e, u, id, j.x - Math.sin(a) * 11 * j.pie, j.y + Math.cos(a) * 11 * j.pie, a, j.pie); }
      j.quieto = d < 40 * dt ? j.quieto + dt : 0; if (j.quieto > 2.6) { j.quieto = 0.9; pisa(e, u, id, j.x + u.entre(-9, 9), j.y + u.entre(-9, 9), 0, 0); }
      if (m.pulso.a && j.rec <= 0) { j.rec = 0.95; j.golpe = GOLPE; j.suelto = 0.16; j.vx += Math.cos(j.a) * 620; j.vy += Math.sin(j.a) * 620; j.quieto = 0; golpes.push(id); u.emitir('tajo', { id, x: j.x, y: j.y, a: j.a }); }
    }
    // El tajo muerde durante su primer instante
    for (const id in e.jugadores) {
      const j = e.jugadores[id]; if (!j.vivo || j.golpe < GOLPE - 0.13) continue;
      for (const o in e.jugadores) {
        const q = e.jugadores[o]; if (o === id || !q.vivo) continue; const d = dist(j, q), a = Math.atan2(q.y - j.y, q.x - j.x); if (d > ALCANCE || (d > r * 1.6 && dif(a, j.a) > 1.15)) continue;
        if (q.golpe > GOLPE - 0.2 && dif(a + Math.PI, q.a) < 1.15) { for (const [p, s] of [[j, -1], [q, 1]]) { p.vx = Math.cos(a) * 760 * s; p.vy = Math.sin(a) * 760 * s; p.suelto = 0.3; p.golpe = GOLPE - 0.21; } u.emitir('choque', { x: (j.x + q.x) / 2, y: (j.y + q.y) / 2 }); continue; } // dos tajos a la vez: rebotan
        q.vivo = false; q.vuelve = 1.7; q.golpe = 0; j.puntos++; j.rec = Math.min(j.rec, 0.45); u.emitir('toque', { de: id, a: o, x: q.x, y: q.y, g: a, n: j.puntos });
      }
    }
  },
  resultado(e) { const p = {}; let m = 0; for (const id in e.jugadores) m = Math.max(m, p[id] = e.jugadores[id].puntos); return m >= META || e.reloj <= 0 ? { puntos: p } : null; },
  // El bot juega limpio: solo mira huellas frescas ajenas y a quien acaba de golpear
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id]; m.t = (m.t ?? 0) - dt; m.pausa = Math.max(0, (m.pausa ?? 0) - dt); if (m.t > 0 && m.e) { m.e.a = false; return m.e; } m.t = u.entre(0.1, 0.24); m.e = { x: 0, y: 0, a: false }; if (!j?.vivo) { m.meta = null; return m.e; }
    let ve = null, mejor = 1e9; for (const h of e.huellas) { if (h.d === id || h.t > 0.95 || h.t < 0.12) continue; const x = h.x + Math.cos(h.a) * (h.p ? 300 * h.t * 0.8 : 0), y = h.y + Math.sin(h.a) * (h.p ? 300 * h.t * 0.8 : 0), d = Math.hypot(x - j.x, y - j.y) + h.t * 180; if (d < mejor) { mejor = d; ve = { x, y }; } }
    for (const o in e.jugadores) { const q = e.jugadores[o]; if (o !== id && q.vivo && q.golpe > 0 && dist(j, q) < mejor) { mejor = dist(j, q); ve = q; } }
    if (ve && mejor < 560) {
      const x = ve.x - j.x + u.entre(-26, 26), y = ve.y - j.y + u.entre(-26, 26), d = Math.hypot(x, y) || 1; m.pausa = 0; m.e.x = x / d; m.e.y = y / d; m.meta = null;
      if (d < 165 && j.rec <= 0) m.e.a = u.rng() < 0.55; else if (d < 190 && j.rec > 0.25) { m.e.x *= -1; m.e.y *= -1; } return m.e;
    }
    if (m.pausa > 0) return m.e; if (!m.meta || dist(j, m.meta) < 60 || (m.harto = (m.harto ?? 0) + 0.17) > 4) { m.meta = sitio(e, u); m.harto = 0; if (u.rng() < 0.4) m.pausa = u.entre(0.5, 2.2); }
    const d = dist(j, m.meta) || 1; m.e.x = (m.meta.x - j.x) / d; m.e.y = (m.meta.y - j.y) / d;
    for (const p of e.piedras) { const q = dist(j, p); if (q < p.r + 75) { const s = (p.x - j.x) * m.e.y - (p.y - j.y) * m.e.x > 0 ? 1 : -1; m.e.x += (j.x - p.x) / q * 0.6 - (j.y - p.y) / q * 0.8 * s; m.e.y += (j.y - p.y) / q * 0.6 + (j.x - p.x) / q * 0.8 * s; } } const l = Math.hypot(m.e.x, m.e.y) || 1; m.e.x /= Math.max(1, l); m.e.y /= Math.max(1, l); return m.e;
  },
  // Nadie recibe dónde están los demás: ni mirando la red se puede hacer trampa
  instantanea(e, para) { if (!e.oculto) return { ...e, huellas: [] }; const js = {}; for (const id in e.jugadores) { const j = e.jugadores[id]; js[id] = id === para || (j.vivo && j.golpe > 0) ? j : { vivo: j.vivo, puntos: j.puntos, golpe: 0 }; } return { ...e, huellas: [], jugadores: js }; },
  // El relevo conserva puntos y reloj, y reparte otra vez a quien no se veía
  restaurar(e, u) { const s = { ...e, huellas: [], jugadores: {} }; for (const id in e.jugadores) { const j = e.jugadores[id]; s.jugadores[id] = typeof j.x === 'number' && j.vivo ? j : nace(s, u, j.puntos); } return s; },
};

// ---------------------------------------------------------------- dibujo: tinta sobre papel de arroz verdoso
let huellas = [], manchas = [], tajos = [];
const circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); };
function papel(c) {
  let s = 7; const z = () => (s = (s * 16807) % 2147483647) / 2147483647; c.fillStyle = PAPEL; c.fillRect(0, 0, W, H); c.lineCap = 'round';
  for (let i = 0; i < 900; i++) { const x = z() * W, y = z() * H, a = z() * TAU, l = 14 + z() * 50; c.strokeStyle = z() < 0.5 ? 'rgba(255,255,255,.4)' : 'rgba(64,116,98,.13)'; c.lineWidth = 0.8 + z() * 1.8; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + z() * 16, y + Math.sin(a) * l * 0.5 + z() * 16, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  // marco a brocha seca
  c.strokeStyle = TINTA; for (let k = 0; k < 26; k++) { c.globalAlpha = 0.35 + z() * 0.6; c.lineWidth = 1.5 + z() * 4; const o = 9 + z() * 13; for (const [x0, y0, x1, y1] of [[o, o, W - o, o], [W - o, o, W - o, H - o], [W - o, H - o, o, H - o], [o, H - o, o, o]]) { const i = z() * 0.05, f = 1 - z() * 0.12; c.beginPath(); c.moveTo(x0 + (x1 - x0) * i, y0 + (y1 - y0) * i); c.lineTo(x0 + (x1 - x0) * f + z() * 4, y0 + (y1 - y0) * f + z() * 4); c.stroke(); } } c.globalAlpha = 1;
}
function huella(c, h) {
  const f = h.t / VIDA, s = h.t < 0.12 ? 1.5 - h.t * 4 : 1; c.save(); c.translate(h.x, h.y); c.globalAlpha = (1 - f) ** 0.8 * 0.95; c.fillStyle = TINTA;
  if (!h.p) { circ(c, 0, 0, 13 * s); c.fill(); for (let i = 0; i < 6; i++) { circ(c, Math.cos(i * 1.1) * 21, Math.sin(i * 1.1) * 21, 3.4); c.fill(); } }
  else { c.rotate(h.a); c.scale(s * 1.25, s * 1.25 * h.p); c.beginPath(); c.ellipse(-3, 0, 11, 7.5, 0, 0, TAU); c.fill(); for (const [x, y, q] of [[12, -6.5, 3.6], [14.5, 0, 3.9], [11.5, 6.5, 3.3]]) { circ(c, x, y, q); c.fill(); } } c.restore();
}
function mancha(c, m) {
  const f = Math.min(1, m.t / 0.16), e = 1 - (1 - f) ** 3; c.save(); c.translate(m.x, m.y); c.rotate(m.a); c.scale(e, e); c.fillStyle = m.c; c.globalAlpha = m.t < 0.5 ? 1 : 0.8; c.beginPath(); for (const [x, y, q] of m.b) { c.moveTo(x + q, y); c.arc(x, y, q, 0, TAU); } c.fill(); c.restore();
}
function nuevaMancha(x, y, a, col) { const z = Math.random, b = [[0, 0, 50]]; for (let i = 0; i < 11; i++) { const w = i / 11 * TAU + z() * 0.4; b.push([Math.cos(w) * 40, Math.sin(w) * 40, 13 + z() * 15]); } for (let i = 0; i < 17; i++) { const w = (z() - 0.5) * 1.3, d = 70 + z() * 125; b.push([Math.cos(w) * d, Math.sin(w) * d, 15 * (1 - d / 215) + 2 + z() * 4]); } return { x, y, a, c: col, b, t: 0 }; }
function tajo(c, t) { // media luna a brocha
  const f = t.t / 0.34, g = Math.min(1, t.t / 0.09); c.save(); c.translate(t.x, t.y); c.rotate(t.a); c.globalAlpha = f > 0.4 ? (1 - f) / 0.6 : 1;
  for (const [q, col] of [[1, TINTA], [0.8, t.c]]) { c.fillStyle = col; const a0 = -1.25, a1 = a0 + 2.5 * g; c.beginPath(); c.arc(0, 0, ALCANCE + 14, a0, a1); c.arc(-26, 0, ALCANCE - 8 + (1 - q) * 80, a1, a0, true); c.closePath(); c.fill(); }
  c.strokeStyle = TINTA; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, ALCANCE + 24 + i * 7, -0.9 + i * 0.12, (-0.9 + 1.7 * g) - i * 0.2); c.stroke(); } c.restore();
}
function ninja(c, v, k, id, j, tenue) {
  const col = k.color(id), dx = Math.cos(j.a), dy = Math.sin(j.a), g = j.golpe > 0 ? 1 - j.golpe / GOLPE : 1; c.save(); c.translate(j.x, j.y); c.globalAlpha = tenue ? 0.5 : 1;
  // cinta al viento
  c.strokeStyle = col; c.lineWidth = 9; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-dx * 20, -12 - dy * 14); c.quadraticCurveTo(-dx * 40 - dy * 10 * s, -14 - dy * 32 + dx * 10 * s, -dx * 60 + Math.sin(v.t * 11 + s) * 8, -10 - dy * 48 + s * 9 + Math.cos(v.t * 9 + s) * 6); c.stroke(); }
  c.fillStyle = TINTA; c.beginPath(); c.moveTo(0, -r - 9); c.bezierCurveTo(r + 9, -r, r + 9, r + 5, 0, r + 5); c.bezierCurveTo(-r - 9, r + 5, -r - 9, -r, 0, -r - 9); c.fill();
  c.save(); c.clip(); c.fillStyle = col; c.fillRect(-50, -20 - 3, 100, 9); c.restore(); c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 9.5 + dx * 8, -2 + dy * 8, 7, 8, 0, 0, TAU); c.fill(); } c.fillStyle = TINTA; for (const s of [-1, 1]) { circ(c, s * 9.5 + dx * 11, -2 + dy * 11, 3.6); c.fill(); }
  // el arma es un pincel
  if (!tenue) { c.rotate(j.a - 1.3 + 2.4 * Math.min(1, g * 4)); c.fillStyle = '#b98645'; c.fillRect(24, -5, 52, 10); c.fillStyle = col; c.beginPath(); c.moveTo(74, -10); c.quadraticCurveTo(100, -10, 116, 0); c.quadraticCurveTo(100, 10, 74, 10); c.closePath(); c.fill(); c.strokeStyle = TINTA; c.lineWidth = 4; c.stroke(); } c.restore();
}

export default {
  id: 'tinta-invisible', titulo: 'Tinta invisible', frase: 'Nadie se ve: sigue las huellas. Un golpe, un toque.', min: 2, max: 8, plazas: 5, duracion: 80, letra: 'Yuji Boku', cifras: 'Lilita One', borde: 'rasgado',
  colores: { fondo: '#5d9a86', panel: '#f1f7f2', tinta: TINTA, acento: '#e5391c', sobre: '#ffffff', jugadores: ['#e5391c', '#1f55d8', '#f0a800', '#d6448c', '#0c8a50', '#7b3aa8', '#00a3bd', '#96521e'] },
  mundo: { w: W, h: H }, demo: 14,
  controles: { palanca: true, botones: [{ id: 'a', texto: 'Golpear', ayuda: 'Golpear (te delata)', teclas: ['Space'], raton: 0 }], texto: { palanca: 'Correr' } },
  // En un teléfono vertical la hoja no cabe entera a buen tamaño: la vista te sigue
  camara(v) { const j = v.e.jugadores[v.yo]; if (!v.vertical || !j || v.fase === 'fin') return null; const a = 1050, x = typeof j.x === 'number' ? j.x : W / 2; return { x: Math.max(a / 2 - 20, Math.min(W - a / 2 + 20, x)), y: H / 2, ancho: a, alto: H }; },
  reglas, interpolar: { jugadores: ['x', 'y', '~a'] }, predecir(j, ent, dt, e) { if (j.vivo && typeof j.x === 'number') mover(j, ent, dt, e.piedras); },
  marcador: (e, id) => ({ puntos: e.jugadores[id]?.puntos ?? 0 }), puntosTexto: p => (p === 1 ? '1 toque' : `${p} toques`), recarga: (e, id) => ({ a: (e.jugadores[id]?.rec ?? 0) / 0.95 }),
  alEmpezar() { huellas = []; manchas = []; tajos = []; },
  dibujar(c, v, k) {
    const { e } = v; c.fillStyle = 'rgba(18,32,58,.35)'; c.fillRect(14, 18, W, H); c.drawImage(k.capa('papel', W, H, papel), 0, 0, W, H);
    for (const m of manchas) { m.t += v.dt; mancha(c, m); } huellas = huellas.filter(h => (h.t += v.dt) < VIDA); for (const h of huellas) huella(c, h);
    for (const p of e.piedras) { c.fillStyle = 'rgba(18,32,58,.3)'; circ(c, p.x + 8, p.y + 12, p.r); c.fill(); c.fillStyle = '#31455f'; circ(c, p.x, p.y, p.r); c.fill(); c.fillStyle = '#0b1526'; circ(c, p.x, p.y, p.r * 0.74); c.fill(); c.strokeStyle = '#8fb0c2'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(p.x, p.y, p.r * 0.55, 3.5, 4.6); c.stroke(); }
    const todos = !e.oculto || v.fase === 'cierre' || v.fase === 'fin';
    for (const id in e.jugadores) { const j = e.jugadores[id]; if (!j.vivo || typeof j.x !== 'number') continue; const yo = id === v.yo, ve = todos || j.golpe > 0; if (!ve && !yo) continue; ninja(c, v, k, id, j, !ve); if ((yo && !ve) || todos) { k.etiqueta(c, j.x, j.y + 52, id, { tam: 21, color: TINTA, borde: PAPEL }); } }
    tajos = tajos.filter(t => (t.t += v.dt) < 0.34); for (const t of tajos) tajo(c, t);
  },
  hud(c, v, k, { w, h }) { const j = v.e.jugadores[v.yo]; if (!j || j.vivo || v.fase !== 'juego') return; c.font = `${Math.min(58, w / 9)}px ${k.letra}`; c.textAlign = 'center'; c.lineWidth = 10; c.lineJoin = 'round'; c.strokeStyle = PAPEL; c.fillStyle = TINTA; c.strokeText('¡Te borraron!', w / 2, h * 0.24); c.fillText('¡Te borraron!', w / 2, h * 0.24); },
  alEvento({ t, d }, v, k) {
    if (t === 'huella') { huellas.push({ x: d.x, y: d.y, a: d.a, p: d.p, t: 0 }); k.sonar(d.p ? 'paso' : 'gota', { x: d.x, tono: 0.8 + Math.random() * 0.5, vol: d.p ? 0.8 : 0.9 }); }
    else if (t === 'puf' || t === 'naces') { k.estallido({ x: d.x, y: d.y, n: 14, color: [TINTA, '#41597a'], forma: 'humo', tam: 24, vel: 190, vida: 0.7 }); k.sonar(t === 'puf' ? 'zas' : 'gota', { x: d.x, tono: 0.6, vol: 0.5 }); if (t === 'naces') k.anillo({ x: d.x, y: d.y, color: TINTA, a: 120, grosor: 9 }); }
    else if (t === 'tajo') { tajos.push({ x: d.x, y: d.y, a: d.a, c: k.color(d.id), t: 0 }); k.sonar('tajo', { x: d.x, tono: 0.9 + Math.random() * 0.25 }); if (d.id === v.yo) k.sacudir(0.16); }
    else if (t === 'choque') { k.sonar('roto', { x: d.x, tono: 1.3 }); k.sacudir(0.45); k.estallido({ x: d.x, y: d.y, n: 18, color: ['#fff', '#f0a800'], forma: 'chispa', vel: 800, vida: 0.35, tam: 9 }); k.rotulo({ x: d.x, y: d.y - 60, texto: '¡Clac!', color: TINTA, borde: PAPEL, tam: 52 }); }
    else if (t === 'toque') { const col = k.color(d.a), yo = d.de === v.yo || d.a === v.yo; manchas.push(nuevaMancha(d.x, d.y, d.g, col)); if (manchas.length > 40) manchas.shift(); k.estallido({ x: d.x, y: d.y, n: 30, color: [col, col, TINTA], vel: 820, vida: 0.7, tam: 13, rumbo: d.g, abanico: 2 }); k.sonar('chof', { x: d.x }); k.sonar('golpe', { x: d.x, vol: 0.8 }); k.sacudir(yo ? 0.75 : 0.3); if (yo) k.acercar(0.05); k.rotulo({ x: d.x, y: d.y - 80, texto: d.de === v.yo ? '¡Tocado!' : k.nombre(d.a), color: d.de === v.yo ? '#e5391c' : TINTA, borde: PAPEL, tam: d.de === v.yo ? 66 : 46 }); }
  },
};
