// Ladrones de gravedad: cualquiera puede girar la gravedad de toda la mansión. La joya flota y no espera.
const W = 1600, H = 900, B = 44, r = 32, TAU = Math.PI * 2, META = 10, REC = 2.8, TINTA = '#1d1512', CREMA = '#f7e7c6', ORO = '#e9c46a', GRANA = '#8c2f39';
const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), limita = (v, a, b) => Math.max(a, Math.min(b, v));
const PLANOS = [
  [[250, 240, 190, 40], [560, 330, 40, 200], [700, 180, 200, 40], [1160, 240, 190, 40], [1000, 370, 40, 200], [700, 680, 200, 40], [250, 620, 190, 40], [1160, 620, 190, 40], [150, 380, 40, 140], [1410, 380, 40, 140]],
  [[300, 170, 40, 200], [1260, 530, 40, 200], [470, 440, 210, 40], [920, 420, 210, 40], [600, 200, 200, 40], [800, 660, 200, 40], [1180, 200, 230, 40], [190, 660, 230, 40], [560, 600, 40, 160], [1000, 140, 40, 160]],
  [[230, 260, 230, 40], [1140, 600, 230, 40], [1130, 170, 40, 220], [430, 510, 40, 220], [740, 390, 120, 120], [610, 200, 40, 170], [950, 530, 40, 170], [180, 480, 40, 150], [1380, 270, 40, 150]],
];
const MUEBLES = [['piano', 62], ['sillon', 48], ['jarron', 36]];

// Un cuerpo cuadrado contra marco y muros, eje por eje. Devuelve la velocidad con la que chocó.
function eje(o, k, q, dt, muros) {
  const v = 'v' + k, x = k === 'x'; o[k] += o[v] * dt; let g = 0; const L = x ? W : H;
  if (o[k] < B + q) { g = o[v]; o[k] = B + q; o[v] = 0; } else if (o[k] > L - B - q) { g = o[v]; o[k] = L - B - q; o[v] = 0; }
  for (const [mx, my, mw, mh] of muros) {
    if (o.x + q <= mx || o.x - q >= mx + mw || o.y + q <= my || o.y - q >= my + mh) continue; const a = x ? mx : my, l = x ? mw : mh; g = o[v]; o[k] = o[v] > 0 || (o[v] === 0 && o[k] < a + l / 2) ? a - q : a + l + q; o[v] = 0;
  }
  return g;
}
// Paso compartido por árbitro, predicción y cálculo de los bots
function caer(o, lat, dt, e, q, vmax = 1120) {
  const [gx, gy] = DIR[e.g], h = gx !== 0, vg = h ? 'vx' : 'vy', vl = h ? 'vy' : 'vx', s = h ? gx : gy;
  o[vg] += s * 2700 * dt; if (o[vg] * s > vmax) o[vg] = s * vmax; o[vl] += (lat * 450 - o[vl]) * (1 - Math.exp(-(o.suelo ? 15 : 5) * dt));
  const cx = eje(o, 'x', q, dt, e.muros), cy = eje(o, 'y', q, dt, e.muros), c = (h ? cx : cy) * s, antes = o.suelo; o.suelo = c > 0; return !antes && c > 420 ? c : 0;
}
function mover(j, ent, dt, e) {
  j.rec = Math.max(0, j.rec - dt); j.mareo = Math.max(0, j.mareo - dt); j.duro = Math.max(0, j.duro - dt); const lat = j.mareo > 0 ? 0 : DIR[e.g][0] ? ent.y : ent.x; if (Math.abs(lat) > 0.2) j.mira = Math.sign(lat); j.anda = j.suelo && Math.abs(lat) > 0.2; return caer(j, lat, dt, e, r);
}
// Hacia dónde girará: donde empujas; sin empujar (o empujando al suelo), al techo
function destino(g, x, y) { let d = (g + 2) % 4; if (Math.hypot(x, y) > 0.3) { const h = DIR[g][0] !== 0, enG = h ? Math.abs(x) : Math.abs(y), enL = h ? Math.abs(y) : Math.abs(x); const usaX = enG >= enL * 0.8 ? h : !h, q = usaX ? (x > 0 ? 1 : 3) : (y > 0 ? 0 : 2); if (q !== g) d = q; } return d; }
function nuevaJoya(e, u) {
  let m = null, best = -1e9; for (let i = 0; i < 40; i++) {
    const p = { x: u.entre(170, W - 170), y: u.entre(150, H - 150) }; if (e.muros.some(([x, y, w, h]) => p.x > x - 62 && p.x < x + w + 62 && p.y > y - 62 && p.y < y + h + 62)) continue;
    const d = Object.values(e.jugadores).map(j => dist(j, p)), min = Math.min(700, ...d), s = Math.min(min, 420) - (d.length ? (Math.max(...d) - min) * 0.35 : 0) + u.entre(0, 140) - (e.joya ? Math.max(0, 420 - dist(e.joya, p)) : 0); if (s > best) { best = s; m = p; }
  }
  e.joya = { x: Math.round((m || { x: 800 }).x), y: Math.round((m || { y: 160 }).y), t: 1.3, n: (e.joya?.n ?? 0) + 1 };
}
const reglas = {
  crear(u) {
    const muros = u.elige(PLANOS), cosas = MUEBLES.map(([tipo, q], i) => ({ id: i, tipo, q, x: [800, 250, 1350][i], y: H - B - q, vx: 0, vy: 0, suelo: true })); return { jugadores: {}, muros, cosas, g: 0, bloqueo: 0, por: null, joya: null };
  },
  entrar(e, j, u) { e.jugadores[j.id] = { x: W * (j.i + 1) / (j.n + 1) + 1, y: H - B - r, vx: 0, vy: 0, suelo: true, anda: false, mira: j.i < j.n / 2 ? 1 : -1, rec: 0.5, mareo: 0, duro: 0, puntos: 0 }; if (j.tarde) { e.jugadores[j.id].x = u.entre(200, W - 200); e.jugadores[j.id].y = 90; } },
  salir(e, id) { delete e.jugadores[id]; }, empezar(e, u) { nuevaJoya(e, u); },
  tick(e, dt, ent, u) {
    e.bloqueo = Math.max(0, e.bloqueo - dt); const ids = Object.keys(e.jugadores);
    for (const id of ids) {
      const j = e.jugadores[id], m = ent[id]; if (!m) continue;
      if (m.pulso.a && j.mareo <= 0) { if (j.rec <= 0 && e.bloqueo <= 0) { e.g = destino(e.g, m.x, m.y); e.por = id; e.bloqueo = 0.65; j.rec = REC; for (const o of ids) e.jugadores[o].suelo = false; for (const c of e.cosas) c.suelo = false; u.emitir('gira', { id, g: e.g, x: j.x, y: j.y }); } else u.emitir('aun', {}, id); }
      const c = mover(j, m, dt, e); if (c) u.emitir('cae', { x: j.x, y: j.y, g: e.g, f: c });
    }
    const [gx, gy] = DIR[e.g], enG = o => o.vx * gx + o.vy * gy;
    for (const c of e.cosas) {
      const v0 = enG(c), f = caer(c, 0, dt, e, c.q, 980); if (f) u.emitir('trasto', { x: c.x, y: c.y, g: e.g, q: c.q, k: c.tipo });
      for (const o of e.cosas) { if (o === c) continue; const k = gx ? 'y' : 'x', d = c[k] - o[k]; if (Math.abs(c.x - o.x) < c.q + o.q && Math.abs(c.y - o.y) < c.q + o.q) c['v' + k] += (d >= 0 ? 1 : -1) * 900 * dt; }
      for (const id of ids) { const j = e.jugadores[id]; if (j.duro > 0 || Math.abs(c.x - j.x) > c.q + r - 12 || Math.abs(c.y - j.y) > c.q + r - 12 || v0 - enG(j) < 330) continue; golpea(j, 1.15, gx, gy, c); u.emitir('aplasta', { id, x: j.x, y: j.y, k: c.tipo }); }
    }
    for (let p = 0; p < ids.length; p++) for (let q = p + 1; q < ids.length; q++) {
      const a = e.jugadores[ids[p]], b = e.jugadores[ids[q]], dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > r * 2 || Math.abs(dy) > r * 2) continue; const rel = enG(a) - enG(b), alto = (dx * gx + dy * gy) * Math.sign(rel);
      if (Math.abs(rel) > 340 && alto > 0) { const [enc, deb, id, de] = rel > 0 ? [a, b, ids[q], ids[p]] : [b, a, ids[p], ids[q]]; if (deb.duro > 0) continue; golpea(deb, 0.8, gx, gy, enc); enc.vx = -gx * 520 + (gx ? 0 : enc.vx); enc.vy = -gy * 520 + (gy ? 0 : enc.vy); enc.suelo = false; u.emitir('pisa', { id, de, x: deb.x, y: deb.y }); }
      else { const k = gx ? 'vy' : 'vx', s = (gx ? dy : dx) >= 0 ? 1 : -1; a[k] -= s * 3200 * dt; b[k] += s * 3200 * dt; }
    }
    const J = e.joya; J.t = Math.max(0, J.t - dt); if (J.t > 0) return;
    let g = null, m = r + 34; for (const id of ids) { const d = dist(e.jugadores[id], J); if (d < m) { m = d; g = id; } }
    if (g) { const j = e.jugadores[g]; j.puntos++; u.emitir('joya', { id: g, x: J.x, y: J.y, n: j.puntos }); nuevaJoya(e, u); }
  },
  resultado(e) { const p = {}; let m = 0; for (const id in e.jugadores) m = Math.max(m, p[id] = e.jugadores[id].puntos); return m >= META || e.reloj <= 0 ? { puntos: p } : null; },
  // Imagina unas cuantas caídas y elige la que más acerca. Se equivoca al ojo, como cualquiera.
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id], J = e.joya; m.t = (m.t ?? u.entre(0.2, 0.7)) - dt; m.e ??= { x: 0, y: 0, a: false }; m.e.a = false; if (m.n !== J.n) { m.n = J.n; m.t = Math.max(m.t, u.entre(0.5, 1.5)); m.ojo = { x: u.entre(-75, 75), y: u.entre(-75, 75) }; } if (m.t > 0 || j.mareo > 0) return m.e; m.t = u.entre(0.16, 0.34); m.ojo.x *= 0.88; m.ojo.y *= 0.88; const M = { x: J.x + m.ojo.x, y: J.y + m.ojo.y };
    const prueba = (g, lat) => { const o = { x: j.x, y: j.y, vx: j.vx, vy: j.vy, suelo: g === e.g && j.suelo }, E = { g, muros: e.muros }; let s = 1e9; for (let i = 0; i < 32; i++) { caer(o, lat, 1 / 24, E, r); const d = dist(o, M), v = d < r + 20 ? i * 9 - 400 : d + i * 5; if (v < s) s = v; if (d < r + 20) break; } return s + u.entre(0, 130); };
    let mejor = 1e9, el = null; for (let g = 0; g < 4; g++) { if (g !== e.g && (j.rec > 0 || e.bloqueo > 0.1)) continue; for (const lat of [-1, 0, 1]) { const s = prueba(g, lat) + (g !== e.g ? 60 : 0); if (s < mejor) { mejor = s; el = { g, lat }; } } }
    // Si otro está a punto de llegar, le mueve el suelo
    if (el.g === e.g && j.rec <= 0 && mejor > 0 && u.rng() < 0.3) for (const o in e.jugadores) if (o !== id && dist(e.jugadores[o], J) < 260) { el = { g: (e.g + u.elige([1, 2, 3])) % 4, lat: 0 }; break; }
    if (el.g !== e.g) { const [x, y] = DIR[el.g]; m.e = { x, y, a: true }; m.t = 0.12; } else m.e = DIR[e.g][0] ? { x: 0, y: el.lat, a: false } : { x: el.lat, y: 0, a: false }; return m.e;
  },
};
function golpea(j, t, gx, gy, de) { j.mareo = t; j.duro = t + 1.6; const s = (gx ? j.y - de.y : j.x - de.x) >= 0 ? 1 : -1; if (gx) j.vy = s * 420; else j.vx = s * 420; }

// ---------------------------------------------------------------- dibujo: mansión de grana y oro en corte
const circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); }, linea = (c, col, g) => { c.strokeStyle = col; c.lineWidth = g; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
const caja = (c, x, y, w, h, q) => { c.beginPath(); c.roundRect(x, y, w, h, q); };
let giros = {}, lamp = 0, lampV = 0, polvo = 0, joyaT = 0, joyaN = 0;
function sala(c, muros) {
  c.fillStyle = '#a63c45'; c.fillRect(0, 0, W, H);
  // papel pintado de volutas
  for (let y = 0; y < 9; y++) for (let x = 0; x < 15; x++) { c.save(); c.translate(x * 115 + (y % 2 ? 57 : 0), y * 108 + 40); c.fillStyle = '#b84d50'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 34); c.bezierCurveTo(s * 44, 22, s * 40, -18, s * 12, -14); c.bezierCurveTo(s * 26, -4, s * 16, 12, 0, 4); c.fill(); } c.beginPath(); c.moveTo(0, -40); c.quadraticCurveTo(13, -20, 0, -6); c.quadraticCurveTo(-13, -20, 0, -40); c.fill(); circ(c, 0, 44, 5); c.fill(); c.restore(); }
  // retratos de la familia, siempre atentos
  const puestos = muros.map(([x, y, w, h]) => [x + w / 2, y + h / 2, w - 20, h - 20]);
  for (const [x, y, w, h, f, p] of [[340, 450, 120, 150, '#2f5d62', 0], [1260, 450, 120, 150, '#4b3b6b', 1], [800, 320, 150, 110, '#356859', 2], [800, 580, 150, 110, '#7a4a2b', 3], [420, 330, 120, 150, '#2f5d62', 0], [1140, 560, 120, 150, '#4b3b6b', 1], [560, 640, 120, 150, '#2f5d62', 0], [1030, 260, 120, 150, '#7a4a2b', 1]]) {
    if (puestos.some(([X, Y, w2, h2]) => Math.abs(X - x) < (w + w2) / 2 + 30 && Math.abs(Y - y) < (h + h2) / 2 + 30)) continue; puestos.push([x, y, w, h]);
    c.save(); c.translate(x, y); caja(c, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 8); c.fillStyle = '#c4933c'; c.fill(); linea(c, '#6d2530', 5); c.fillStyle = f; c.fillRect(-w / 2, -h / 2, w, h); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.clip(); c.fillStyle = '#d99b6c'; circ(c, 0, -4, 25); c.fill(); c.fillStyle = TINTA; c.beginPath(); c.ellipse(0, h / 2 + 6, 46, 34, 0, 0, TAU); c.fill();
    if (p % 2) { c.beginPath(); c.ellipse(0, -26, 30, 14, 0, 0, TAU); c.fill(); } else { c.fillRect(-19, -58, 38, 34); c.fillRect(-32, -29, 64, 8); } c.fillStyle = '#fff'; circ(c, -9, -3, 6); c.fill(); circ(c, 9, -3, 6); c.fill(); c.fillStyle = TINTA; circ(c, -7, -1, 3); c.fill(); circ(c, 11, -1, 3); c.fill(); c.beginPath(); c.moveTo(-12, 11); c.quadraticCurveTo(0, 5, 12, 11); linea(c, TINTA, 4); c.restore();
  }
  c.strokeStyle = 'rgba(29,21,18,.22)'; c.lineWidth = 34; c.strokeRect(B + 14, B + 14, W - B * 2 - 28, H - B * 2 - 28);
  // marco de madera con filo de oro: los cuatro lados son suelo
  c.fillStyle = '#5b2a1e'; c.beginPath(); c.rect(-30, -30, W + 60, H + 60); c.rect(B, B, W - 2 * B, H - 2 * B); c.fill('evenodd'); c.strokeStyle = '#7c3d28'; c.lineWidth = 6; for (let i = 0; i <= 20; i++) { const x = B + i * (W - 2 * B) / 20; c.beginPath(); c.moveTo(x, -30); c.lineTo(x, B); c.moveTo(x, H - B); c.lineTo(x, H + 30); c.stroke(); } for (let i = 0; i <= 11; i++) { const y = B + i * (H - 2 * B) / 11; c.beginPath(); c.moveTo(-30, y); c.lineTo(B, y); c.moveTo(W - B, y); c.lineTo(W + 30, y); c.stroke(); }
  c.strokeStyle = ORO; c.lineWidth = 9; c.strokeRect(B - 4, B - 4, W - 2 * B + 8, H - 2 * B + 8); c.strokeStyle = TINTA; c.lineWidth = 4; c.strokeRect(B - 10, B - 10, W - 2 * B + 20, H - 2 * B + 20);
  for (const [x, y, w, h] of muros) { caja(c, x + 9, y + 12, w, h, 8); c.fillStyle = 'rgba(29,21,18,.35)'; c.fill(); caja(c, x, y, w, h, 8); c.fillStyle = '#5b2a1e'; c.fill(); linea(c, TINTA, 9); linea(c, ORO, 5); caja(c, x + 11, y + 11, w - 22, h - 22, 4); c.fillStyle = '#7c3d28'; c.fill(); }
}
function lampara(c, x, y, a) {
  c.save(); c.translate(x, y); circ(c, 0, 0, 13); c.fillStyle = '#c4933c'; c.fill(); linea(c, TINTA, 4); c.rotate(a); c.beginPath(); c.moveTo(0, 8); c.lineTo(0, 74); linea(c, TINTA, 9); linea(c, ORO, 4); c.beginPath(); c.moveTo(-54, 74); c.quadraticCurveTo(0, 124, 54, 74); linea(c, TINTA, 15); linea(c, ORO, 8);
  for (const s of [-54, 0, 54]) { const Y = s ? 74 : 96; c.fillStyle = CREMA; caja(c, s - 6, Y - 26, 12, 28, 3); c.fill(); linea(c, TINTA, 3); c.fillStyle = '#ffd977'; c.beginPath(); c.moveTo(s - 9, Y - 28); c.quadraticCurveTo(s - 8, Y - 44, s, Y - 54); c.quadraticCurveTo(s + 8, Y - 44, s + 9, Y - 28); c.closePath(); c.fill(); } c.restore();
}
function mueble(c, o, a) {
  c.save(); c.translate(o.x, o.y); c.rotate(a); const q = o.q; c.lineJoin = 'round';
  if (o.tipo === 'piano') { caja(c, -q, -q, q * 2, q * 1.55, 9); c.fillStyle = '#2b2530'; c.fill(); linea(c, TINTA, 6); caja(c, -q + 10, -q + 10, q * 2 - 20, 32, 5); c.fillStyle = '#4a3d50'; c.fill(); c.fillStyle = CREMA; c.fillRect(-q - 5, -4, q * 2 + 10, 20); c.strokeStyle = TINTA; c.lineWidth = 3; c.strokeRect(-q - 5, -4, q * 2 + 10, 20); c.fillStyle = TINTA; for (let i = 0; i < 9; i++) c.fillRect(-q + 5 + i * 13.6, -4, 6, 12); c.fillStyle = '#c4933c'; for (const s of [-1, 1]) c.fillRect(s * (q - 13) - 7, q * 0.55, 14, q * 0.45); }
  else if (o.tipo === 'sillon') { c.fillStyle = '#2f7f79'; caja(c, -q * 0.72, -q, q * 1.44, q * 1.5, 24); c.fill(); linea(c, TINTA, 6); c.fillStyle = '#4aa59b'; caja(c, -q * 0.6, 4, q * 1.2, 28, 10); c.fill(); linea(c, TINTA, 5); for (const s of [-1, 1]) { caja(c, s > 0 ? q - 27 : -q, -10, 27, q * 0.95, 13); c.fillStyle = '#2f7f79'; c.fill(); linea(c, TINTA, 5); } c.fillStyle = '#c4933c'; for (const s of [-1, 1]) { circ(c, s * (q - 14), q - 6, 7); c.fill(); } c.fillStyle = ORO; for (const [x, y] of [[-14, -26], [14, -26], [0, -10]]) { circ(c, x, y, 4); c.fill(); } }
  else { c.beginPath(); c.moveTo(-13, -q); c.lineTo(13, -q); c.quadraticCurveTo(8, -q + 16, 26, -4); c.quadraticCurveTo(34, 20, 14, q); c.lineTo(-14, q); c.quadraticCurveTo(-34, 20, -26, -4); c.quadraticCurveTo(-8, -q + 16, -13, -q); c.closePath(); c.fillStyle = '#dfeee8'; c.fill(); linea(c, TINTA, 6); c.strokeStyle = '#2f6fa8'; c.lineWidth = 6; c.beginPath(); c.moveTo(-26, 3); c.quadraticCurveTo(-13, 14, 0, 3); c.quadraticCurveTo(13, -8, 27, 3); c.stroke(); }
  c.restore();
}
function ladron(c, v, k, id, j, dt) {
  const g = v.e.g, meta = [0, -Math.PI / 2, Math.PI, Math.PI / 2][g]; let a = giros[id] ?? meta, d = meta - a; d = Math.atan2(Math.sin(d), Math.cos(d)); a = giros[id] = a + d * (1 - Math.exp(-dt * 11));
  const col = k.color(id), paso = j.anda ? Math.sin(v.t * 22) : 0, vG = Math.abs(DIR[g][0] ? j.vx : j.vy), est = j.suelo ? 1 : 1 + Math.min(0.2, vG / 5000), lado = [1, -1, -1, 1][g] * j.mira; // hacia dónde mira, visto desde sus pies
  c.save(); c.translate(j.x, j.y); if (id === v.yo) { circ(c, 0, 0, 52); c.fillStyle = 'rgba(255,236,190,.3)'; c.fill(); linea(c, CREMA, 5); } c.rotate(a); if (j.mareo > 0) c.rotate(Math.sin(v.t * 30) * 0.16); c.scale(1.12 / est, 1.12 * est);
  c.fillStyle = TINTA; for (const s of [-1, 1]) { c.beginPath(); if (j.suelo) c.ellipse(s * 11 + 3 * lado, 27 - Math.max(0, s * paso) * 7, 10, 6, 0, 0, TAU); else c.ellipse(s * 15, 25 - s * Math.sin(v.t * 18) * 5, 7, 10, s * 0.5, 0, TAU); c.fill(); }
  // saco al hombro, más gordo con cada joya
  const sq = 13 + Math.min(6, j.puntos) * 2; circ(c, -lado * 23, 2, sq); c.fillStyle = '#b98d52'; c.fill(); linea(c, TINTA, 4); if (j.puntos) { c.fillStyle = '#6fe0cf'; c.beginPath(); c.moveTo(-lado * 23, -sq - 9); c.lineTo(-lado * 23 + 8, -sq); c.lineTo(-lado * 23 - 8, -sq); c.fill(); }
  caja(c, -21, -22, 42, 48, 18); c.fillStyle = CREMA; c.fill(); c.save(); c.clip(); c.fillStyle = '#3a2b2f'; for (let y = 2; y < 30; y += 13) c.fillRect(-30, y, 60, 6); c.fillStyle = '#f0b98a'; c.fillRect(-30, -30, 60, 29); c.restore(); caja(c, -21, -22, 42, 48, 18); linea(c, TINTA, 5);
  c.fillStyle = TINTA; caja(c, -21, -17, 42, 15, 6); c.fill(); for (const s of [-1, 1]) { circ(c, s * 9 + lado * 4, -10, 6.2); c.fillStyle = '#fff'; c.fill(); if (j.mareo > 0) { c.strokeStyle = TINTA; c.lineWidth = 2.5; const X = s * 9 + lado * 4; c.beginPath(); c.moveTo(X - 3, -13); c.lineTo(X + 3, -7); c.moveTo(X + 3, -13); c.lineTo(X - 3, -7); c.stroke(); } else { circ(c, s * 9 + lado * 6.5, -10, 2.8); c.fillStyle = TINTA; c.fill(); } }
  c.beginPath(); c.moveTo(-23, -17); c.quadraticCurveTo(-23, -42, 0, -42); c.quadraticCurveTo(23, -42, 23, -17); c.closePath(); c.fillStyle = col; c.fill(); linea(c, TINTA, 5); c.fillStyle = col; circ(c, 0, -44, 7); c.fill(); linea(c, TINTA, 4); c.restore();
  if (j.mareo > 0) for (let i = 0; i < 3; i++) { const q = v.t * 6 + i * TAU / 3; c.fillStyle = ORO; circ(c, j.x + Math.cos(q) * 38 - DIR[g][0] * 48, j.y + Math.sin(q) * 38 * (DIR[g][0] ? 1 : 0.35) - DIR[g][1] * 48, 6); c.fill(); }
}
function gema(c, v) {
  const J = v.e.joya; if (J.n !== joyaN) { joyaN = J.n; joyaT = 0; } joyaT += v.dt; const f = J.t > 0 ? 1 - J.t / 1.3 : 1, y = J.y + Math.sin(v.t * 3) * 7; c.save(); c.translate(J.x, y);
  c.save(); c.rotate(v.t * 0.7); c.fillStyle = 'rgba(255,233,170,.55)'; for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(-9, -36); c.lineTo(0, -36 - 46 * f - Math.sin(v.t * 6 + i) * 7); c.lineTo(9, -36); c.fill(); } c.restore();
  if (J.t > 0) { circ(c, 0, 0, 46 + J.t * 190); c.globalAlpha = f; linea(c, '#8ff0dd', 9); c.globalAlpha = 1; } c.scale(f, f); c.rotate(Math.sin(v.t * 2) * 0.12);
  const P = [[-34, -12], [-19, -32], [19, -32], [34, -12], [0, 36]]; c.beginPath(); P.forEach(p => c.lineTo(...p)); c.closePath(); c.fillStyle = '#3fc9b4'; c.fill(); c.fillStyle = '#9af4e4'; c.beginPath(); c.moveTo(-19, -32); c.lineTo(19, -32); c.lineTo(12, -12); c.lineTo(-12, -12); c.fill(); c.fillStyle = '#1f9a8a'; c.beginPath(); c.moveTo(12, -12); c.lineTo(34, -12); c.lineTo(0, 36); c.fill(); c.fillStyle = '#e8fffa'; c.beginPath(); c.moveTo(-34, -12); c.lineTo(-19, -32); c.lineTo(-12, -12); c.fill(); c.beginPath(); P.forEach(p => c.lineTo(...p)); c.closePath(); linea(c, TINTA, 6); c.restore();
}
function flecha(c, x, y, d, col, s = 1) { c.save(); c.translate(x, y); c.rotate(Math.atan2(DIR[d][1], DIR[d][0])); c.scale(s, s); c.beginPath(); c.moveTo(-14, -9); c.lineTo(4, -9); c.lineTo(4, -21); c.lineTo(28, 0); c.lineTo(4, 21); c.lineTo(4, 9); c.lineTo(-14, 9); c.closePath(); c.fillStyle = col; c.fill(); linea(c, TINTA, 5); c.restore(); }
let empuje = { x: 0, y: 0 };

export default {
  id: 'ladrones-de-gravedad', titulo: 'Ladrones de gravedad', frase: 'Empuja hacia un lado y gira: toda la sala cae hacia allí. Quien junte diez joyas gana.', min: 2, max: 4, plazas: 4, duracion: 120, letra: 'Caprasimo', cifras: 'Lilita One', borde: 'recto',
  colores: { fondo: '#5b2a1e', panel: CREMA, tinta: TINTA, acento: GRANA, sobre: CREMA, jugadores: ['#3f8fe0', '#f2902f', '#57b85a', '#e06bb0'] },
  mundo: { w: W, h: H }, margen: 1.01, demo: 7, reglas, interpolar: { jugadores: ['x', 'y'], cosas: ['x', 'y'] },
  controles: { palanca: true, botones: [{ id: 'a', texto: 'Girar', ayuda: 'Girar la gravedad hacia donde empujas', teclas: ['Space', 'Enter'], raton: 0 }], texto: { palanca: 'Correr' } },
  camara(v) { const j = v.e.jugadores[v.yo]; if (!v.vertical || !j || v.fase === 'fin') return null; const w = 860, h = 1000; return { x: limita((j.x + v.e.joya.x) / 2, Math.max(w / 2, j.x - w * 0.4), Math.min(W - w / 2, Math.max(w / 2, j.x + w * 0.4))), y: H / 2, ancho: w, alto: h - 90 }; },
  leer(ent) { empuje = { x: ent.x, y: ent.y }; }, predecir(j, ent, dt, e) { mover(j, ent, dt, e); },
  marcador: (e, id) => ({ puntos: e.jugadores[id]?.puntos ?? 0 }), puntosTexto: p => (p === 1 ? '1 joya' : p + ' joyas'), recarga: (e, id) => ({ a: (e.jugadores[id]?.rec ?? 0) / REC }),
  alEmpezar() { giros = {}; lamp = lampV = polvo = 0; joyaN = 0; },
  dibujar(c, v, k) {
    const { e } = v, dt = v.dt, meta = [0, -Math.PI / 2, Math.PI, Math.PI / 2][e.g]; let d = meta - lamp; d = Math.atan2(Math.sin(d), Math.cos(d)); lampV += (d * 70 - lampV * 5) * dt; lamp += lampV * dt; polvo = Math.max(0, polvo - dt);
    const s = v.visible; c.fillStyle = '#5b2a1e'; c.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0); c.drawImage(k.capa('sala', W + 60, H + 60, q => { q.translate(30, 30); sala(q, e.muros); }, JSON.stringify(e.muros)), -30, -30, W + 60, H + 60);
    if (polvo > 0) { const [gx, gy] = DIR[e.g]; c.lineCap = 'round'; c.strokeStyle = CREMA; c.globalAlpha = Math.min(0.6, polvo); c.lineWidth = 6; for (let i = 0; i < 34; i++) { const p = ((i * 0.618) % 1 + (0.7 - polvo) * 1.5 * (0.6 + (i % 5) * 0.15)) % 1, q = (i * 0.377) % 1, x = gx ? (gx > 0 ? p : 1 - p) * W : q * W, y = gy ? (gy > 0 ? p : 1 - p) * H : q * H, l = 90; c.beginPath(); c.moveTo(x, y); c.lineTo(x - gx * l, y - gy * l); c.stroke(); } c.globalAlpha = 1; }
    lampara(c, 215, 190, lamp); lampara(c, 1385, 190, lamp * 1); lampara(c, 215, 710, lamp); lampara(c, 1385, 710, lamp);
    for (const o of e.cosas) mueble(c, o, lamp); gema(c, v);
    for (const id in e.jugadores) if (id !== v.yo) ladron(c, v, k, id, e.jugadores[id], dt); const yo = e.jugadores[v.yo]; if (yo) { ladron(c, v, k, v.yo, yo, dt); if (yo.rec <= 0 && yo.mareo <= 0 && v.fase === 'juego') { const q = destino(e.g, empuje.x, empuje.y), l = 78 + Math.sin(v.t * 9) * 5; flecha(c, yo.x + DIR[q][0] * l, yo.y + DIR[q][1] * l, q, ORO); } else if (v.fase === 'juego') { c.beginPath(); c.arc(yo.x, yo.y, 52, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - yo.rec / REC)); linea(c, ORO, 8); } }
    if (!v.demo) for (const id in e.jugadores) { const j = e.jugadores[id]; k.etiqueta(c, j.x, limita(j.y + (e.g === 0 ? -76 : 66), 22, H - 14), id, { tam: 22, color: TINTA, borde: CREMA }); }
  },
  alEvento({ t, d }, v, k) {
    const mio = d.id === v.yo;
    if (t === 'gira') { polvo = 0.7; const [gx, gy] = DIR[d.g]; k.sonar((q, n, m, { nota, soplo }) => { soplo(q, n, { de: 180, a: 1500, dur: 0.38, vol: 0.9, q: 1 }); nota(q, n, { de: 70, a: 190, dur: 0.32, vol: 0.5, onda: 'triangle' }); nota(q, n + 0.05, { de: 320, a: 240, dur: 0.2, vol: 0.07, onda: 'sawtooth' }); }, { x: d.x }); k.sacudir(mio ? 0.42 : 0.3); k.anillo({ x: d.x, y: d.y, color: k.color(d.id), a: 170, grosor: 18, vida: 0.4 }); k.estallido({ x: d.x, y: d.y, n: 14, color: [ORO, CREMA], forma: 'chispa', vel: 800, rumbo: Math.atan2(gy, gx), abanico: 0.9, tam: 12 }); }
    else if (t === 'aun') k.sonar('no');
    else if (t === 'cae') { k.sonar('empuje', { x: d.x, vol: Math.min(0.6, d.f / 1500), tono: 1.2 }); const [gx, gy] = DIR[d.g]; k.estallido({ x: d.x + gx * r, y: d.y + gy * r, n: 6, color: '#e8c9a0', forma: 'humo', tam: 13, vel: 240, vida: 0.4, rumbo: Math.atan2(-gy, -gx), abanico: 2.8 }); }
    else if (t === 'trasto') { const [gx, gy] = DIR[d.g]; k.sacudir(d.q / 260); k.estallido({ x: d.x + gx * d.q, y: d.y + gy * d.q, n: 9, color: ['#e8c9a0', CREMA], forma: 'humo', tam: 20, vel: 330, vida: 0.5, rumbo: Math.atan2(-gy, -gx), abanico: 2.8 }); if (d.k === 'piano') k.sonar((q, n, m, { nota, soplo }) => { soplo(q, n, { de: 900, a: 80, dur: 0.3, vol: 0.7, filtro: 'lowpass' }); [110, 139, 165, 208, 233, 311].forEach((f, i) => nota(q, n + i * 0.008, { de: f, dur: 0.8 - i * 0.07, vol: 0.13, onda: 'triangle' })); }, { x: d.x, vol: 0.8 }); else if (d.k === 'jarron') k.sonar('campana', { x: d.x, tono: 2.4, vol: 0.5 }); else k.sonar('golpe', { x: d.x, tono: 0.6, vol: 0.5 }); }
    else if (t === 'aplasta' || t === 'pisa') { k.sonar('golpe', { x: d.x, tono: t === 'pisa' ? 1.5 : 0.8 }); k.sacudir(mio ? 0.6 : 0.3); k.estallido({ x: d.x, y: d.y, n: 14, color: [ORO, '#fff'], forma: 'estrella', tam: 15, vel: 480 }); if (mio || d.de === v.yo || (v.demo && t === 'aplasta')) k.rotulo({ x: d.x, y: d.y - 60, texto: t === 'pisa' ? '¡Boing!' : d.k === 'piano' ? '¡Pianazo!' : d.k === 'sillon' ? '¡Sillonazo!' : '¡Jarronazo!', color: CREMA, borde: TINTA, tam: 44, giro: -0.08 }); }
    else if (t === 'joya') { k.sonar('moneda', { x: d.x }); k.sonar('roto', { x: d.x, tono: 1.4, vol: 0.4 }); k.sacudir(mio ? 0.5 : 0.25); k.acercar(0.03); k.estallido({ x: d.x, y: d.y, n: 30, color: ['#9af4e4', '#3fc9b4', '#fff', ORO], forma: 'cuadro', tam: 13, vel: 650, vida: 0.8 }); k.anillo({ x: d.x, y: d.y, color: '#9af4e4', a: 210, grosor: 20 }); k.rotulo({ x: d.x, y: d.y - 40, texto: d.n === META ? '¡Botín!' : d.n === META - 1 ? '¡Le falta una!' : mio ? '¡Mía!' : '+1', color: mio ? '#9af4e4' : CREMA, borde: TINTA, tam: 56 }); }
  },
};
