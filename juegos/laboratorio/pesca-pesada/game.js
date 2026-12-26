// Pesca pesada: engancha monstruos que te arrastran, roba cruzando sedales y vuelve al faro antes de hundirte por el peso.
const W = 1600, H = 1000, CX = 800, CY = 500, ISLA = 78, MUELLE = 178, r = 36, TOPE = 100, DOBLE = 80, TAU = Math.PI * 2, TINTA = '#0b2b33', AGUA = '#1f7a8c', ESPUMA = '#f6ecd2', NARANJA = '#f4823a', ROJO = '#d63a2a';
const PESO = [12, 28, 45, 72], FUERZA = [90, 230, 400, 620], CUERPO = [24, 32, 36, 58], NOMBRE = ['Pez globo', 'Pulpo', 'Serpiente', 'Ballena'];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), lim = (v, a, b) => Math.max(a, Math.min(b, v)), dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), aflote = e => Object.keys(e.jugadores).filter(id => e.jugadores[id].vivo);
const rabia = p => p.fase % 1 < 0.3 + p.k * 0.07; // a ratos el monstruo tira con furia: ahí hay que soltar

function mover(j, ent, dt, e) {
  const v = 275 * (1 - 0.48 * Math.min(1.15, j.carga / TOPE)), f = 1 - Math.exp(-2.6 * dt); j.vx += (ent.x * v - j.vx) * f; j.vy += (ent.y * v - j.vy) * f;
  const p = j.hilo && e.peces.find(q => q.id === j.hilo.p); if (p) { const d = dist(p, j) || 1, F = FUERZA[p.k] * (rabia(p) ? 1 : 0.35) * lim((d - j.hilo.l + 90) / 90, 0, 1.6) * dt; j.vx += (p.x - j.x) / d * F; j.vy += (p.y - j.y) / d * F; }
  j.x += j.vx * dt; j.y += j.vy * dt; if (Math.hypot(ent.x, ent.y) > 0.15) j.a += dif(Math.atan2(ent.y, ent.x), j.a) * (1 - Math.exp(-7 * dt));
  if (j.x < 60 || j.x > W - 60) { j.x = lim(j.x, 60, W - 60); j.vx *= -0.3; } if (j.y < 80 || j.y > H - 60) { j.y = lim(j.y, 80, H - 60); j.vy *= -0.3; }
  const d = Math.hypot(j.x - CX, j.y - CY) || 1, m = ISLA + r - 6; if (d < m) { j.x = CX + (j.x - CX) / d * m; j.y = CY + (j.y - CY) / d * m; }
}
function pez(e, u, borde) { const g = e.peces.filter(p => p.k === 3).length, q = u.rng(), k = g < 2 && q < 0.17 ? 3 : q < 0.38 ? 2 : q < 0.68 ? 1 : 0; let x, y, i = 0; do { x = u.entre(110, W - 110); y = u.entre(130, H - 110); } while (Math.hypot(x - CX, y - CY) < (k > 1 ? 380 : 270) && i++ < 30); if (borde) { if (u.rng() < 0.6) x = u.rng() < 0.5 ? -50 : W + 50; else y = u.rng() < 0.5 ? -50 : H + 50; } e.peces.push({ id: ++e.np, k, x, y, a: u.entre(0, TAU), g: 0, fase: u.rng(), de: null, inm: 0 }); }
function suelta(e, id) { const j = e.jugadores[id]; if (!j.hilo) return null; const p = e.peces.find(q => q.id === j.hilo.p); j.hilo = null; if (p) { p.de = null; p.inm = 0.8; } return p; }
function caja(e, u, j, peso) { const a = u.entre(0, TAU); e.cajas.push({ id: ++e.np, x: lim(j.x + Math.cos(a) * 70, 70, W - 70), y: lim(j.y + Math.sin(a) * 70, 90, H - 70), k: PESO.indexOf(peso), t: 14, z: 0.7 }); }
const suma = j => { j.carga = j.bodega.reduce((s, k) => s + PESO[k], 0); };

const reglas = {
  crear(u, { n }) { const e = { jugadores: {}, peces: [], cajas: [], np: 0, cupo: 6 + n }; for (let i = 0; i < e.cupo; i++) pez(e, u, false); return e; },
  entrar(e, j) { const a = j.i / j.n * TAU - 0.5; e.jugadores[j.id] = { x: CX + Math.cos(a) * 215, y: CY + Math.sin(a) * 215, vx: 0, vy: 0, a, puntos: 0, carga: 0, bodega: [], hilo: null, cana: null, rec: 0, corte: 0, agua: 0, vivo: true, vuelve: 0, golpe: 0 }; },
  salir(e, id) { suelta(e, id); delete e.jugadores[id]; },
  tick(e, dt, ent, u) {
    for (const id in e.jugadores) {
      const j = e.jugadores[id], m = ent[id]; if (!m) continue;
      if (!j.vivo) { if ((j.vuelve -= dt) <= 0) { const a = u.entre(0, TAU); Object.assign(j, { x: CX + Math.cos(a) * 190, y: CY + Math.sin(a) * 190, vx: 0, vy: 0, a, vivo: true, agua: 0, rec: 0.5, golpe: 1 }); u.emitir('nace', { id, x: j.x, y: j.y }); } continue; }
      mover(j, m, dt, e); for (const c of ['rec', 'corte', 'golpe']) j[c] = Math.max(0, j[c] - dt);
      // Lanzar: busca el monstruo más a mano hacia donde mira la barca
      if (m.pulso.a && !j.hilo && !j.cana && j.rec <= 0) { let q = null, c = 1e9; for (const p of e.peces) { if (p.de || p.inm > 0) continue; const d = dist(p, j) - CUERPO[p.k], w = Math.abs(dif(Math.atan2(p.y - j.y, p.x - j.x), j.a)); if (d > 300 || w > 1.25) continue; const s = d + w * 130; if (s < c) { c = s; q = p; } } const x = q ? q.x : j.x + Math.cos(j.a) * 230, y = q ? q.y : j.y + Math.sin(j.a) * 230; j.cana = { x, y, t: 0.26, p: q ? q.id : 0 }; j.rec = 0.7; u.emitir('lanza', { id, x: j.x, y: j.y }); }
      if (j.cana && (j.cana.t -= dt) <= 0) { const p = e.peces.find(q => q.id === j.cana.p); if (p && !p.de && dist(p, j.cana) < 90) { p.de = id; p.g = 0; p.fase = 0; j.hilo = { p: p.id, l: Math.max(190, dist(p, j)), t: 0 }; u.emitir('pica', { id, k: p.k, x: p.x, y: p.y }); } else u.emitir('nada', { id, x: j.cana.x, y: j.cana.y }); j.cana = null; }
      const h = j.hilo; if (h) {
        const p = e.peces.find(q => q.id === h.p); if (!p) { j.hilo = null; continue; } const R = rabia(p);
        if (m.a) { h.l -= 92 * (1 - PESO[p.k] / 190) * (R ? 0.3 : 1) * dt; h.t += (R ? 1.15 : -0.1) * dt; } else { h.t -= 0.8 * dt; if (R) h.l += 48 * dt; } h.t = lim(h.t, 0, 1); h.l = lim(h.l, 40, 380);
        if (h.t >= 1) { suelta(e, id); j.rec = 0.6; u.emitir('rompe', { id, x: (j.x + p.x) / 2, y: (j.y + p.y) / 2 }); }
        else if (dist(p, j) < 62 + CUERPO[p.k] * 0.5 && h.l < 100 + CUERPO[p.k] * 0.4) { j.hilo = null; e.peces.splice(e.peces.indexOf(p), 1); j.bodega.push(p.k); suma(j); j.rec = 0.25; u.emitir('sube', { id, k: p.k, x: p.x, y: p.y, c: j.carga }); }
      }
      // Faro: se cobra todo; con la barca casi llena, el doble
      if (j.carga && Math.hypot(j.x - CX, j.y - CY) < MUELLE) { const x2 = j.carga >= DOBLE, v = j.carga * (x2 ? 2 : 1); j.puntos += v; u.emitir('cobra', { id, v, x2, n: j.bodega.length, x: j.x, y: j.y }); j.bodega = []; j.carga = 0; j.agua = 0; }
      if (j.carga > TOPE) { const antes = j.agua; j.agua += dt / 4.5 * (0.6 + (j.carga - TOPE) / 40); if (Math.floor(antes * 6) !== Math.floor(j.agua * 6)) u.emitir('glu', { id, x: j.x, y: j.y }); } else j.agua = Math.max(0, j.agua - dt * 0.3);
      if (j.agua >= 1) { suelta(e, id); for (const k of j.bodega) caja(e, u, j, PESO[k]); j.bodega = []; j.carga = 0; j.vivo = false; j.cana = null; j.vuelve = 2.6; u.emitir('hunde', { id, x: j.x, y: j.y }); }
    }
    const V = aflote(e);
    // Cruzar un sedal ajeno con la barca: si vas sin nada enganchado, el monstruo pasa a ser tuyo
    for (const id of V) {
      const j = e.jugadores[id]; if (j.corte > 0) continue; for (const o of V) {
        const q = e.jugadores[o]; if (o === id || !q.hilo) continue; const p = e.peces.find(z => z.id === q.hilo.p); if (!p || p.inm > 0) continue; const dx = p.x - q.x, dy = p.y - q.y, L = Math.hypot(dx, dy) || 1, t = ((j.x - q.x) * dx + (j.y - q.y) * dy) / L; if (t < 52 || t > L - 8 || Math.abs((j.x - q.x) * dy - (j.y - q.y) * dx) / L > 24) continue;
        suelta(e, o); q.rec = 0.7; q.corte = 2.2; j.corte = 1.2; const roba = !j.hilo; if (roba) { j.cana = null; p.de = id; p.inm = 2.4; j.hilo = { p: p.id, l: dist(p, j) + 20, t: 0 }; } u.emitir('corta', { id, a: o, roba, x: j.x, y: j.y }); break;
      }
    }
    // Choques: a quien va cargado y recibe el golpe se le cae algo por la borda
    for (let a = 0; a < V.length; a++) for (let b = a + 1; b < V.length; b++) {
      const A = e.jugadores[V[a]], B = e.jugadores[V[b]], d = dist(A, B) || 1; if (d > r * 2) continue; const nx = (B.x - A.x) / d, ny = (B.y - A.y) / d, h = (r * 2 - d) / 2; A.x -= nx * h; A.y -= ny * h; B.x += nx * h; B.y += ny * h; const va = A.vx * nx + A.vy * ny, vb = B.vx * nx + B.vy * ny, imp = va - vb; if (imp <= 0) continue; A.vx -= nx * imp * 0.9; A.vy -= ny * imp * 0.9; B.vx += nx * imp * 0.9; B.vy += ny * imp * 0.9;
      if (imp < 150) continue; const g = va > -vb, P = g ? B : A; u.emitir('choca', { id: g ? V[b] : V[a], de: g ? V[a] : V[b], x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }); if (P.golpe <= 0 && P.bodega.length) { P.golpe = 1.5; const k = P.bodega.pop(); suma(P); caja(e, u, P, PESO[k]); }
    }
    for (const c of e.cajas) { c.t -= dt; c.z = Math.max(0, c.z - dt); if (c.z > 0) continue; for (const id of V) { const j = e.jugadores[id]; if (c.t > 0 && dist(c, j) < r + 24) { j.bodega.push(c.k); suma(j); c.t = -1; u.emitir('recoge', { id, k: c.k, x: c.x, y: c.y }); } } } e.cajas = e.cajas.filter(c => c.t > 0);
    for (const p of e.peces) {
      p.inm = Math.max(0, p.inm - dt); const j = e.jugadores[p.de]; p.fase += dt / (j ? 1.9 + p.k * 0.25 : 3);
      if (j?.hilo) { const R = rabia(p), d = dist(p, j) || 1, a = Math.atan2(p.y - j.y, p.x - j.x) + Math.sin(p.fase * 5.1) * 0.9; p.a += dif(a, p.a) * (1 - Math.exp(-5 * dt)); const v = R ? 170 + p.k * 14 : 60; p.x += Math.cos(p.a) * v * dt; p.y += Math.sin(p.a) * v * dt; const q = dist(p, j); if (q > j.hilo.l) { const s = (q - j.hilo.l) * (1 - Math.exp(-9 * dt)); p.x += (j.x - p.x) / q * s; p.y += (j.y - p.y) / q * s; } p.x = lim(p.x, 40, W - 40); p.y = lim(p.y, 70, H - 45); }
      else { p.g += (u.rng() - 0.5) * dt * 9; p.g *= 0.985; let a = p.a + p.g * dt; const c = Math.hypot(p.x - CX, p.y - CY); if (p.x < 100 || p.x > W - 100 || p.y < 120 || p.y > H - 100) a += dif(Math.atan2(CY - p.y, CX - p.x), a) * dt * 2.4; else if (c < 270) a += dif(Math.atan2(p.y - CY, p.x - CX), a) * dt * 3; p.a = a; const v = 62 - p.k * 5; p.x += Math.cos(a) * v * dt; p.y += Math.sin(a) * v * dt; }
      const c = Math.hypot(p.x - CX, p.y - CY) || 1; if (c < 118) { p.x = CX + (p.x - CX) / c * 118; p.y = CY + (p.y - CY) / c * 118; }
    }
    if (e.peces.length < e.cupo && u.rng() < dt * 1.3) pez(e, u, true);
  },
  resultado: e => (e.reloj <= 0 ? { puntos: Object.fromEntries(Object.entries(e.jugadores).map(([id, j]) => [id, j.puntos])) } : null),
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id]; m.t = (m.t ?? 0) - dt; if (m.t > 0) return m.e; m.t = u.entre(0.08, 0.2); m.e = { x: 0, y: 0, a: false }; if (!j.vivo) return m.e; m.codicia ??= u.entre(66, 102); const casa = Math.hypot(j.x - CX, j.y - CY); let X, Y, w = 1;
    const p = j.hilo && e.peces.find(q => q.id === j.hilo.p);
    if (p) { const R = rabia(p); m.terco ??= u.entre(0.3, 1.03); m.e.a = R ? j.hilo.t < m.terco && u.rng() < 0.85 : j.hilo.t < 0.85; const a = Math.atan2(CY - j.y, CX - j.x), g = casa < 330 ? -160 : 60; X = j.x + Math.cos(a) * g + (j.x - p.x) * 0.5; Y = j.y + Math.sin(a) * g + (j.y - p.y) * 0.5; w = 0.8; }
    else if (j.carga >= m.codicia || j.agua > 0 || (j.carga > 0 && e.reloj < casa / 150 + 4)) { X = CX; Y = CY; }
    else {
      const V = aflote(e).filter(k => k !== id).map(k => e.jugadores[k]); let c = 1e9, q = null;
      for (const o of V) { const z = o.hilo && e.peces.find(k => k.id === o.hilo.p); if (!z || j.corte > 0 || (m.pica ??= u.rng()) < 0.25) continue; const x = o.x + (z.x - o.x) * 0.6, y = o.y + (z.y - o.y) * 0.6, d = Math.hypot(x - j.x, y - j.y) - PESO[z.k] * 2.5; if (d < 190 && d < c) { c = d; q = { x: x + (x - j.x) * 0.3, y: y + (y - j.y) * 0.3 }; } }
      for (const k of e.cajas) { const d = dist(k, j) - 130; if (d < c && j.carga + PESO[k.k] < TOPE + 8) { c = d; q = k; } }
      for (const z of e.peces) { if (z.de || z.x < 20 || z.x > W - 20 || z.y < 20 || z.y > H - 20 || j.carga + PESO[z.k] > (m.temple ??= u.entre(96, 150))) continue; const d = dist(z, j) - PESO[z.k] * 2.4; if (d < c) { c = d; q = z; } }
      if (q) { X = q.x; Y = q.y; if (q.fase !== undefined) { const d = dist(q, j); if (d < 235 && Math.abs(dif(Math.atan2(q.y - j.y, q.x - j.x), j.a)) < 0.6 && j.rec <= 0) m.e.a = u.rng() < 0.5; if (d < 120) w = 0.2; } } else { X = CX; Y = CY; if (casa < 260) w = 0; }
    }
    let x = X - j.x, y = Y - j.y; const l = Math.hypot(x, y) || 1; x /= l; y /= l; if (casa < 260 && X !== CX && (x * (CX - j.x) + y * (CY - j.y)) / casa > 0.4) { const s = Math.sign(x * (j.y - CY) - y * (j.x - CX)) || 1; x += (j.y - CY) / casa * s * 1.6; y -= (j.x - CX) / casa * s * 1.6; }
    const n = Math.max(1, Math.hypot(x, y)); m.e.x = x / n * w; m.e.y = y / n * w; return m.e;
  },
};

// ---------------------------------------------------------------- dibujo: estampa japonesa, plana, con línea de tinta y espuma
const circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); }, borde = (c, g = 5, col = TINTA) => { c.lineWidth = g; c.strokeStyle = col; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
function mar(c, v, k) {
  const l = k.capa('olas', 480, 240, q => { q.fillStyle = AGUA; q.fillRect(0, 0, 480, 240); q.lineWidth = 3; for (let f = 0; f < 11; f++) for (let x = -1; x < 9; x++) { const X = x * 60 + (f % 2 ? 30 : 0), Y = f * 24 - 6; for (const [s, col] of [[30, '#2a8a9b'], [21, '#1f7a8c'], [12, '#2a8a9b']]) { q.beginPath(); q.arc(X, Y + 30, s, Math.PI, 0); q.fillStyle = col; q.fill(); } q.beginPath(); q.arc(X, Y + 30, 30, Math.PI, 0); q.strokeStyle = '#196a7a'; q.stroke(); } });
  const s = v.visible, ox = (v.t * 9) % 480, oy = Math.sin(v.t * 0.5) * 8; for (let x = Math.floor((s.x0 - ox) / 480); x * 480 + ox < s.x1; x++) for (let y = Math.floor((s.y0 - 10) / 240); y * 240 < s.y1 + 10; y++) c.drawImage(l, x * 480 + ox, y * 240 + oy, 481, 241);
}
function orilla(c, v) { // garras de espuma en el borde del mundo
  const s = v.visible;
  for (const [y, g] of [[36, 1], [H - 8, -1]]) { c.beginPath(); c.moveTo(s.x0 - 60, y - g * 2500); for (let x = Math.floor(s.x0 / 80) * 80 - 80; x < s.x1 + 160; x += 80) { const q = Math.sin(v.t * 1.3 + x) * 7; c.lineTo(x, y - g * 14); c.quadraticCurveTo(x + 8, y + g * (26 + q), x + 34, y + g * (24 + q)); c.quadraticCurveTo(x + 24, y + g * (12 + q), x + 40, y + g * 6); c.quadraticCurveTo(x + 52, y + g * (22 + q), x + 70, y + g * (15 + q)); c.quadraticCurveTo(x + 60, y, x + 80, y - g * 14); } c.lineTo(s.x1 + 60, y - g * 2500); c.closePath(); c.fillStyle = ESPUMA; c.fill(); borde(c, 5); }
}
function isla(c, v) {
  const p = (v.t * 0.5) % 1; circ(c, CX, CY + 6, MUELLE); c.fillStyle = 'rgba(246,236,210,.16)'; c.fill(); c.setLineDash([26, 18]); c.lineDashOffset = v.t * 26; borde(c, 7, ESPUMA); c.setLineDash([]); c.globalAlpha = 1 - p; circ(c, CX, CY + 6, 96 + p * 60); borde(c, 5, ESPUMA); c.globalAlpha = 1;
  c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i * TAU / 40, l = 92 + Math.sin(a * 7 + v.t * 1.4) * 5; c.lineTo(CX + Math.cos(a) * l, CY + 8 + Math.sin(a) * l * 0.86); } c.fillStyle = ESPUMA; c.fill(); borde(c, 5);
  c.beginPath(); for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + 0.2, l = i % 2 ? 78 : 68; c.lineTo(CX + Math.cos(a) * l, CY + 4 + Math.sin(a) * l * 0.8); } c.closePath(); c.fillStyle = '#c9a06a'; c.fill(); borde(c, 5); c.beginPath(); c.ellipse(CX - 8, CY - 8, 50, 32, 0, 0, TAU); c.fillStyle = '#7fae5a'; c.fill();
  // haz y faro
  const g = v.t * 0.9; c.fillStyle = 'rgba(255,226,140,.2)'; for (const s of [0, Math.PI]) { c.beginPath(); c.moveTo(CX, CY - 120); c.lineTo(CX + Math.cos(g + s - 0.1) * 760, CY - 40 + Math.sin(g + s - 0.1) * 560); c.lineTo(CX + Math.cos(g + s + 0.1) * 760, CY - 40 + Math.sin(g + s + 0.1) * 560); c.fill(); }
  const t = (y0, y1, a, b, col) => { c.beginPath(); c.moveTo(CX - a, CY + y0); c.lineTo(CX + a, CY + y0); c.lineTo(CX + b, CY + y1); c.lineTo(CX - b, CY + y1); c.closePath(); c.fillStyle = col; c.fill(); borde(c, 5); }; t(12, -28, 30, 27, ESPUMA); t(-28, -64, 27, 24, ROJO); t(-64, -98, 24, 21, ESPUMA); t(-98, -106, 32, 32, TINTA); t(-106, -134, 17, 17, '#ffd766'); t(-134, -156, 27, 3, ROJO);
}
// Los monstruos: sombra bajo el agua si están libres; a todo color cuando pican
function monstruo(c, p, v, libre) {
  const t = v.t + p.id, col = libre ? '#125361' : ['#f4b23a', '#d63a2a', '#58a35c', '#2d4a78'][p.k], g = (q = 5) => { c.fillStyle = col; c.fill(); if (!libre) borde(c, q); }, R = !libre && rabia(p), ondu = R ? 1.8 : 1; c.save(); c.translate(p.x, p.y); if (R) c.translate(Math.sin(v.t * 60) * 3, Math.cos(v.t * 53) * 3); c.rotate(p.a);
  if (p.k === 0) { c.beginPath(); c.moveTo(-16, 0); c.lineTo(-40, -15 + Math.sin(t * 9) * 6); c.lineTo(-34, 0); c.lineTo(-40, 15 + Math.sin(t * 9) * 6); c.closePath(); g(); c.beginPath(); for (let i = 0; i < 22; i++) { const a = i * TAU / 22, l = i % 2 ? 22 : 29; c.lineTo(Math.cos(a) * l, Math.sin(a) * l * 0.85); } c.closePath(); g(4); }
  else if (p.k === 1) { for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-6, i * 8); c.quadraticCurveTo(-34, i * 15 + Math.sin(t * 6 * ondu + i) * 12, -60, i * 13 + Math.cos(t * 6 * ondu + i) * 10); if (!libre) borde(c, 17); borde(c, 9, col); } c.beginPath(); c.ellipse(10, 0, 33, 27, 0, 0, TAU); g(); }
  else if (p.k === 2) { const pts = []; for (let i = 0; i < 11; i++) pts.push([24 - i * 14, Math.sin(t * 5 * ondu - i * 0.75) * (4 + i * 1.9)]); const linea = () => { c.beginPath(); pts.forEach(q => c.lineTo(q[0], q[1])); }; if (!libre) { linea(); borde(c, 40); } linea(); borde(c, 30, col); if (!libre) for (let i = 2; i < 11; i += 2) { c.fillStyle = '#f4d28a'; circ(c, pts[i][0], pts[i][1], 6); c.fill(); } c.beginPath(); c.ellipse(32, pts[0][1], 25, 20, 0, 0, TAU); g(); c.beginPath(); c.moveTo(20, pts[0][1] - 14); c.lineTo(4, pts[0][1] - 32); c.lineTo(34, pts[0][1] - 18); c.moveTo(20, pts[0][1] + 14); c.lineTo(4, pts[0][1] + 32); c.lineTo(34, pts[0][1] + 18); g(); }
  else { const q = Math.sin(t * 4 * ondu) * 12; c.beginPath(); c.moveTo(-60, 0); c.quadraticCurveTo(-92, -4 + q, -122, -40 + q); c.quadraticCurveTo(-104, q, -122, 40 + q); c.quadraticCurveTo(-92, 4 + q, -60, 0); g(6); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(8, s * 38); c.quadraticCurveTo(-14, s * 74, -36, s * 66); c.lineTo(-22, s * 36); g(6); } c.beginPath(); c.moveTo(76, 0); c.bezierCurveTo(70, -56, -20, -62, -78, 0); c.bezierCurveTo(-20, 62, 70, 56, 76, 0); g(6); if (!libre) { c.strokeStyle = '#c9dbe2'; c.lineWidth = 4; for (const y of [-14, 0, 14]) { c.beginPath(); c.moveTo(66 - Math.abs(y), y); c.lineTo(14, y * 1.3); c.stroke(); } } }
  const ex = [10, 18, 36, 40][p.k], ey = [9, 11, 9, 28][p.k]; for (const s of [-1, 1]) { circ(c, ex, s * ey, libre ? 4 : 7); c.fillStyle = libre ? '#8fc6cb' : '#fff'; c.fill(); if (!libre) { borde(c, 3); circ(c, ex + 2, s * ey, 3); c.fillStyle = R ? ROJO : TINTA; c.fill(); } } c.restore();
  if (R && Math.sin(v.t * 22) > -0.3) { c.save(); c.translate(p.x, p.y - CUERPO[p.k] - 40); c.beginPath(); c.moveTo(-9, -24); c.lineTo(9, -24); c.lineTo(5, 6); c.lineTo(-5, 6); c.closePath(); c.fillStyle = '#ffd766'; c.fill(); borde(c, 5); circ(c, 0, 18, 6); c.fillStyle = '#ffd766'; c.fill(); borde(c, 5); c.restore(); }
}
function sedal(c, v, k, j, p, col) {
  const t = j.hilo.t, R = rabia(p), ax = j.x + Math.cos(j.a) * 8, ay = j.y - 58, mx = (ax + p.x) / 2, my = (ay + p.y) / 2 + (R ? 0 : 26), s = R ? Math.sin(v.t * 70) * (4 + t * 9) : 0; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx + s, my + s, p.x, p.y); borde(c, 11); borde(c, 5, t > 0.6 ? (Math.sin(v.t * 40) > 0 ? '#fff' : '#ff5a3c') : t > 0.25 ? '#ffc23d' : ESPUMA);
}
function barca(c, v, k, id, j) {
  const col = k.color(id), hondo = lim(j.carga / TOPE, 0, 1) * 9 + j.agua * 20, dx = Math.cos(j.a), dy = Math.sin(j.a), gira = dx * 0.06 + Math.sin(v.t * 2.6 + j.x * 0.01) * 0.05 + (j.agua > 0 ? Math.sin(v.t * 7) * 0.09 * j.agua : 0), s = dx < 0 ? -1 : 1, an = 0.72 + 0.28 * Math.abs(dx);
  c.save(); c.translate(j.x, j.y); if (id === v.yo) { c.setLineDash([15, 11]); c.lineDashOffset = -v.t * 40; c.beginPath(); c.ellipse(0, 8, 70, 40, 0, 0, TAU); borde(c, 6, ESPUMA); c.setLineDash([]); }
  c.beginPath(); c.ellipse(0, 16, 56 * an, 19, 0, 0, TAU); c.fillStyle = 'rgba(11,43,51,.4)'; c.fill(); if (j.golpe > 0 && Math.sin(v.t * 35) > 0) c.globalAlpha = 0.6; c.translate(0, hondo + Math.sin(v.t * 3 + j.y) * 2); c.rotate(gira); c.scale(s * an * 1.14, 1.14);
  // mástil con farol, pescador con sombrero de paja del color de cada quien, y la carga asomando
  c.beginPath(); c.moveTo(-26, 0); c.lineTo(-26, -70); borde(c, 9); borde(c, 4, '#c9743a'); c.beginPath(); c.moveTo(-26, -70); c.lineTo(-56 - Math.sin(v.t * 5) * 3, -58 + Math.sin(v.t * 5) * 3); c.lineTo(-26, -44); c.closePath(); c.fillStyle = col; c.fill(); borde(c, 5);
  c.beginPath(); c.moveTo(-6, 4); c.quadraticCurveTo(-6, -24, 10, -24); c.quadraticCurveTo(26, -24, 26, 4); c.closePath(); c.fillStyle = '#2f5d8a'; c.fill(); borde(c, 5); circ(c, 11, -30, 13); c.fillStyle = '#f3cfa2'; c.fill(); borde(c, 5); c.fillStyle = TINTA; if (dy > -0.75) { circ(c, 12, -29, 2.4); c.fill(); circ(c, 20, -29, 2.4); c.fill(); }
  c.beginPath(); c.moveTo(-15, -34); c.quadraticCurveTo(10, -44, 11, -62); c.quadraticCurveTo(14, -44, 38, -34); c.quadraticCurveTo(11, -26, -15, -34); c.fillStyle = col; c.fill(); borde(c, 5); if (!j.hilo) { c.beginPath(); c.moveTo(22, -12); c.lineTo(52, -44); borde(c, 7); borde(c, 3, '#c9743a'); }
  j.bodega.slice(0, 7).forEach((q, i) => { c.fillStyle = ['#f4b23a', '#d63a2a', '#58a35c', '#2d4a78'][q]; c.beginPath(); c.ellipse(-34 + (i % 4) * 11, -6 - Math.floor(i / 4) * 12 - q * 2, 11 + q * 2, 9 + q * 2, 0.5, 0, TAU); c.fill(); borde(c, 4); });
  c.beginPath(); c.moveTo(-54, -10); c.quadraticCurveTo(0, 8, 58, -16); c.quadraticCurveTo(48, 22, 22, 24); c.lineTo(-34, 24); c.quadraticCurveTo(-50, 18, -54, -10); c.fillStyle = NARANJA; c.fill(); c.save(); c.clip(); c.fillStyle = ESPUMA; c.fillRect(-70, 9, 140, 5); c.restore(); borde(c, 6); c.restore();
  // agua que tapa el casco según el peso
  c.beginPath(); c.ellipse(j.x, j.y + 27, 52 * an, 8 + hondo * 0.3, 0, 0, TAU); c.fillStyle = 'rgba(31,122,140,.75)'; c.fill(); c.beginPath(); for (const q of [-1, 0, 1]) { c.moveTo(j.x + q * 32 - 15, j.y + 24); c.quadraticCurveTo(j.x + q * 32, j.y + 15 + Math.sin(v.t * 5 + q) * 3, j.x + q * 32 + 15, j.y + 24); } borde(c, 5, ESPUMA);
  if (j.carga && !v.demo) { // báscula: de 80 a 100 kilos se cobra doble; más, se hunde
    const w = 88, x = j.x - w / 2, y = j.y - 104, f = Math.min(1.12, j.carga / TOPE); c.beginPath(); c.roundRect(x - 5, y - 5, w * 1.14 + 10, 21, 6); c.fillStyle = TINTA; c.fill(); c.fillStyle = '#2f8f83'; c.fillRect(x + w * 0.8, y, w * 0.2, 11); c.fillStyle = '#7d2a24'; c.fillRect(x + w, y, w * 0.14, 11); c.fillStyle = f > 1 ? (Math.sin(v.t * 25) > 0 ? '#fff' : '#ff5a3c') : f >= 0.8 ? '#8ff0b0' : '#ffc23d'; c.fillRect(x, y, w * f, 11); if (f >= 0.8) { c.font = `34px ${k.letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const q = f > 1 ? '¡Se hunde!' : '×2'; c.lineWidth = 9; c.strokeStyle = TINTA; c.lineJoin = 'round'; c.strokeText(q, j.x, y - 24); c.fillStyle = f > 1 ? '#ff7a5c' : '#8ff0b0'; c.fillText(q, j.x, y - 24); }
  }
  if (!v.demo) k.etiqueta(c, j.x, j.y + 58, id, { tam: 22, color: TINTA, borde: ESPUMA });
}

export default {
  id: 'pesca-pesada', titulo: 'Pesca pesada', frase: 'Suelta cuando tire, recoge cuando afloje y vuelve al faro antes de hundirte.', min: 2, max: 6, plazas: 5, duracion: 100, letra: 'Chango', cifras: 'Lilita One', borde: 'onda', demo: 9,
  colores: { fondo: AGUA, panel: ESPUMA, tinta: TINTA, acento: ROJO, sobre: ESPUMA, jugadores: ['#e8402e', '#ffd23f', '#7fd0e8', '#f7f2e6', '#ff9ac0', '#9bd158'] },
  mundo: { w: W, h: H }, margen: 1, interpolar: { jugadores: ['x', 'y', '~a'], peces: ['x', 'y', '~a', 'fase'] }, reglas,
  controles: { palanca: true, botones: [{ id: 'a', texto: 'Caña', ayuda: 'Lanzar; mantén para recoger', teclas: ['Space'], raton: 0 }], texto: { palanca: 'Navegar y cruzar sedales para robar' } },
  camara(v) { const j = v.e.jugadores[v.yo]; return v.vertical && j && v.fase !== 'fin' ? { x: lim(j.x, 440, 1160), y: lim(j.y, 420, 580), ancho: 860, alto: 960 } : { x: CX, y: CY, ancho: 1560, alto: 990 }; },
  predecir(j, ent, dt, e) { if (j.vivo) mover(j, ent, dt, e); },
  marcador: (e, id) => ({ puntos: e.jugadores[id]?.puntos ?? 0 }), puntosTexto: p => `${p} kg`, recarga: (e, id) => ({ a: e.jugadores[id]?.hilo ? e.jugadores[id].hilo.t : (e.jugadores[id]?.rec ?? 0) / 0.7 }),
  dibujar(c, v, k) {
    const { e } = v; mar(c, v, k); for (const p of e.peces) if (!p.de) monstruo(c, p, v, true); orilla(c, v); const V = aflote(e);
    for (const id of V) { const j = e.jugadores[id], vel = Math.hypot(j.vx, j.vy); if (vel > 70 && Math.random() < 0.3) k.estallido({ x: j.x - j.vx / vel * 44, y: j.y + 18 - j.vy / vel * 16, n: 1, color: ESPUMA, vel: 40, vida: 0.7, tam: 9 }); }
    for (const q of e.cajas) { const y = q.y + Math.sin(v.t * 3 + q.id) * 5 - Math.sin(q.z / 0.7 * Math.PI) * 60; if (q.t < 3 && Math.sin(v.t * 20) > 0) continue; c.save(); c.translate(q.x, y); circ(c, 0, 9, 32); c.fillStyle = 'rgba(246,236,210,.45)'; c.fill(); c.scale(1 + q.k * 0.12, 1 + q.k * 0.12); c.rotate(Math.sin(v.t * 2 + q.id) * 0.15); c.beginPath(); c.roundRect(-20, -18, 40, 34, 5); c.fillStyle = '#c9743a'; c.fill(); borde(c, 5); c.fillStyle = ['#f4b23a', '#d63a2a', '#58a35c', '#2d4a78'][q.k]; c.fillRect(-15, -7, 30, 12); borde(c, 0.1); c.restore(); }
    const l = [[CY + 20, () => isla(c, v)]]; for (const p of e.peces) if (p.de) l.push([p.y, () => monstruo(c, p, v, false)]); for (const id of V) l.push([e.jugadores[id].y, () => barca(c, v, k, id, e.jugadores[id])]);
    l.sort((a, b) => a[0] - b[0]); for (const q of l) q[1]();
    for (const id of V) { const j = e.jugadores[id], p = j.hilo && e.peces.find(q => q.id === j.hilo.p); if (p) { sedal(c, v, k, j, p); if (rabia(p) && Math.random() < 0.6) k.estallido({ x: p.x, y: p.y, n: 2, color: [ESPUMA, '#9fd6d8'], vel: 300, vida: 0.5, tam: 11, grav: 500, rumbo: -Math.PI / 2, abanico: 2 }); } if (j.cana) { const f = 1 - j.cana.t / 0.26, x = j.x + (j.cana.x - j.x) * f, y = j.y - 40 + (j.cana.y - j.y + 40) * f - Math.sin(f * Math.PI) * 80; c.beginPath(); c.moveTo(j.x, j.y - 55); c.quadraticCurveTo((j.x + x) / 2, y - 60, x, y); borde(c, 9); borde(c, 4, ESPUMA); circ(c, x, y, 9); c.fillStyle = ROJO; c.fill(); borde(c, 4); } }
  },
  alEvento({ t, d }, v, k) {
    const yo = v.yo, mio = d.id === yo, X = lim(d.x, 260, 1340), chap = (n = 14, vel = 340) => k.estallido({ x: d.x, y: d.y, n, color: [ESPUMA, '#9fd6d8', '#fff'], vel, vida: 0.6, tam: 14, grav: 700, rumbo: -Math.PI / 2, abanico: 2.4 });
    if (t === 'lanza') k.sonar('zas', { x: d.x, vol: mio ? 0.6 : 0.25, tono: 1.3 });
    else if (t === 'nada') { k.sonar('gota', { x: d.x, vol: mio ? 0.8 : 0.3 }); chap(6, 200); }
    else if (t === 'pica') { k.sonar('chof', { x: d.x, vol: mio ? 1 : 0.4 }); if (mio) k.sonar('campana', { tono: 1.6, vol: 0.5 }); chap(8 + d.k * 6, 380 + d.k * 70); k.anillo({ x: d.x, y: d.y, color: ESPUMA, a: 90 + d.k * 30, grosor: 14 }); if (mio) { k.sacudir(0.2 + d.k * 0.14); k.rotulo({ x: X, y: d.y - 90, texto: `¡${NOMBRE[d.k]}! ${PESO[d.k]} kg`, color: ESPUMA, borde: TINTA, tam: 34 + d.k * 5, vida: 1 }); } }
    else if (t === 'rompe') { k.sonar('tajo', { x: d.x, vol: mio ? 1 : 0.35 }); if (mio) { k.sonar('no'); k.sacudir(0.5); k.rotulo({ x: X, y: d.y - 50, texto: '¡Se rompió!', color: '#ff7a5c', borde: TINTA, tam: 50 }); } k.estallido({ x: d.x, y: d.y, n: 8, color: ['#fff', '#ff5a3c'], forma: 'chispa', vel: 480, vida: 0.3 }); }
    else if (t === 'sube') { k.sonar('chof', { x: d.x, vol: mio ? 0.8 : 0.3, tono: 1.3 }); k.sonar('empuje', { x: d.x, tono: 0.8, vol: mio ? 1 : 0.3 }); chap(10 + d.k * 5, 420); if (mio) { k.sacudir(0.2 + d.k * 0.1); k.rotulo({ x: X, y: d.y - 120, texto: `+${PESO[d.k]} kg`, color: d.c > TOPE ? '#ff7a5c' : '#ffd766', borde: TINTA, tam: 48 }); } }
    else if (t === 'corta') { k.sonar('tajo', { x: d.x }); k.sonar('zas', { x: d.x }); k.estallido({ x: d.x, y: d.y - 20, n: 20, color: ['#fff', '#ffd766', ROJO], forma: 'chispa', vel: 700, tam: 14, vida: 0.4 }); k.anillo({ x: d.x, y: d.y, color: '#fff', a: 130, grosor: 16 }); k.sacudir(mio || d.a === yo ? 0.65 : 0.2); const txt = d.a === yo ? (d.roba ? '¡Te lo robaron!' : '¡Te cortaron!') : d.roba ? '¡Robado!' : '¡Cortado!'; k.rotulo({ x: X, y: d.y - 110, texto: txt, color: k.color(d.id), borde: TINTA, tam: mio || d.a === yo ? 64 : 40, giro: -0.08, vida: 1.1 }); }
    else if (t === 'choca') { k.sonar('golpe', { x: d.x, tono: 0.7, vol: 0.8 }); chap(12, 360); k.sacudir(mio || d.de === yo ? 0.45 : 0.12); }
    else if (t === 'recoge') { k.sonar('gota', { x: d.x }); k.sonar('clic', { x: d.x }); if (mio) k.rotulo({ x: X, y: d.y - 80, texto: `+${PESO[d.k]} kg`, color: '#ffd766', borde: TINTA, tam: 38 }); }
    else if (t === 'cobra') { for (let i = 0; i < Math.min(5, d.n + (d.x2 ? 2 : 0)); i++) setTimeout(() => k.sonar('moneda', { x: d.x, tono: 1 + i * 0.12, vol: mio ? 0.9 : 0.25 }), i * 70); k.estallido({ x: d.x, y: d.y - 20, n: d.x2 ? 34 : 14, color: ['#ffd766', '#fff', k.color(d.id)], forma: 'estrella', vel: 520, tam: 16, grav: 400, vida: 0.9 }); k.anillo({ x: CX, y: CY, color: k.color(d.id), de: 90, a: 220, grosor: 20 }); if (mio && d.x2) k.sacudir(0.4); k.rotulo({ x: X, y: d.y - 100, texto: (d.x2 ? '¡Doble! +' : '+') + d.v, color: d.x2 ? '#8ff0b0' : '#ffd766', borde: TINTA, tam: mio ? (d.x2 ? 72 : 54) : 32, vida: 1.2 }); }
    else if (t === 'glu') { k.sonar('gota', { x: d.x, tono: 0.5, vol: mio ? 1 : 0.3 }); chap(5, 180); }
    else if (t === 'hunde') { k.sonar('chof', { x: d.x, tono: 0.5 }); k.sonar('caida', { x: d.x, tono: 0.6 }); chap(40, 620); k.sacudir(mio ? 0.9 : 0.4); k.anillo({ x: d.x, y: d.y, color: ESPUMA, a: 240, grosor: 26, vida: 0.7 }); k.rotulo({ x: X, y: d.y - 60, texto: mio ? '¡Te hundió el peso!' : '¡Glu, glu!', color: ESPUMA, borde: TINTA, tam: mio ? 58 : 44, vida: 1.4 }); }
    else if (t === 'nace') k.anillo({ x: d.x, y: d.y, color: k.color(d.id), de: 110, a: 20, grosor: 12 });
  },
};
