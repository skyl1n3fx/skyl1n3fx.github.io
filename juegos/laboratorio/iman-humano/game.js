// Imán humano: polos opuestos se atraen, iguales se repelen. Acércate con uno y cambia de golpe para lanzar.
const W = 1600, H = 1000, CX = 800, CY = 490, r = 36, TAU = Math.PI * 2, ALC = 400, TINTA = '#1f2430', PAPEL = '#f1e4c6', ROJO = '#e2452c', AZUL = '#2f86de', OCRE = '#e9a93a';
const POZOS = [[-250, 0, 70], [250, 0, 70]];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), lim = (v, a, b) => Math.max(a, Math.min(b, v)), polo = p => (p > 0 ? ROJO : AZUL);

// Distancia al vacío: negativa si hay suelo, positiva fuera. f es lo que queda de plataforma
function placa(x, y, f) { const hx = 620 * f, hy = 365 * f, R = 130 * f, qx = Math.abs(x - CX) - hx + R, qy = Math.abs(y - CY) - hy + R; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - R; }
function vacio(x, y, f) { let d = placa(x, y, f); for (const [px, py, q] of POZOS) d = Math.max(d, q - Math.hypot(x - CX - px, y - CY - py)); return d; }
function haciaVacio(x, y, f) { const gx = vacio(x + 2, y, f) - vacio(x - 2, y, f), gy = vacio(x, y + 2, f) - vacio(x, y - 2, f), l = Math.hypot(gx, gy) || 1; return [gx / l, gy / l]; }

function mover(j, ent, dt, f) {
  const k = 1 - Math.exp(-12 * dt), s = Math.exp(-3 * dt); j.vx += (ent.x * 300 - j.vx) * k; j.vy += (ent.y * 300 - j.vy) * k; j.ex *= s; j.ey *= s; j.x += (j.vx + j.ex) * dt; j.y += (j.vy + j.ey) * dt; if (Math.hypot(ent.x, ent.y) > 0.2) j.a = Math.atan2(ent.y, ent.x);
  const d = vacio(j.x, j.y, f), m = d + 16; if (m > 0 && d < 30) { const [gx, gy] = haciaVacio(j.x, j.y, f); if (j.ex * gx + j.ey * gy < 210) { j.x -= gx * m; j.y -= gy * m; } } // andando nadie se cae
}
const nace = (e, u) => { let q = null, m = -1; for (let i = 0; i < 20; i++) { const p = { x: u.entre(CX - 420, CX + 420), y: u.entre(CY - 220, CY + 220) }; if (vacio(p.x, p.y, e.f) > -80) continue; let d = 999; for (const o of Object.values(e.jugadores)) if (o.vivo) d = Math.min(d, dist(o, p)); if (d > m) { m = d; q = p; } } return q || { x: CX, y: CY }; };
const pieza = (id, e, u) => { let x, y, i = 0; do { x = u.entre(CX - 480, CX + 480); y = u.entre(CY - 270, CY + 270); } while (vacio(x, y, e.f) > -70 && i++ < 30); return { id, x, y, vx: 0, vy: 0, a: u.entre(0, TAU), p: id % 2 ? 1 : -1, k: id % 4, z: 1, de: null, sol: 0 }; };
const vivos = e => Object.keys(e.jugadores).filter(id => e.jugadores[id].vivo);

const reglas = {
  crear(u) { const e = { jugadores: {}, chatarra: [], f: 1 }; for (let i = 0; i < 12; i++) { const c = pieza(i, e, u); c.z = 0; e.chatarra.push(c); } return e; },
  entrar(e, j, u) { const a = j.i / j.n * TAU + 0.4, p = j.tarde ? nace(e, u) : { x: CX + Math.cos(a) * 440, y: CY + Math.sin(a) * 240 }; e.jugadores[j.id] = { ...p, vx: 0, vy: 0, ex: 0, ey: 0, a: a + Math.PI, polo: j.i % 2 ? 1 : -1, rec: 0, gol: 0, puntos: 0, vivo: true, vuelve: 0, ult: null, ultT: 0, inm: 1 }; },
  salir(e, id) { delete e.jugadores[id]; for (const o of Object.values(e.jugadores)) if (o.ult === id) o.ult = null; for (const c of e.chatarra) if (c.de === id) c.de = null; },
  tick(e, dt, ent, u) {
    if (e.reloj < 40) e.f = Math.max(0.74, e.f - dt * 0.0075);
    for (const id in e.jugadores) {
      const j = e.jugadores[id], m = ent[id]; if (!m) continue;
      if (!j.vivo) { j.vuelve -= dt; if (j.vuelve <= 0) { Object.assign(j, nace(e, u), { vx: 0, vy: 0, ex: 0, ey: 0, vivo: true, inm: 1.3, ult: null, gol: 0, rec: 0 }); u.emitir('nace', { id, x: j.x, y: j.y }); } continue; }
      for (const c of ['rec', 'gol', 'inm', 'ultT']) j[c] = Math.max(0, j[c] - dt); if (!j.ultT) j.ult = null;
      if (m.pulso.a && j.rec <= 0) { j.polo *= -1; j.rec = 0.55; j.gol = 0.26; j.inm = 0; u.emitir('polo', { id, x: j.x, y: j.y, p: j.polo }); }
      mover(j, m, dt, e.f);
    }
    const V = vivos(e);
    // Fuerza entre personas. Quien acaba de cambiar pega el tirón y aguanta mejor el retroceso
    for (let p = 0; p < V.length; p++) for (let q = p + 1; q < V.length; q++) {
      const A = e.jugadores[V[p]], B = e.jugadores[V[q]], d = dist(A, B) || 1, nx = (B.x - A.x) / d, ny = (B.y - A.y) / d;
      if (d < r * 2) { const h = (r * 2 - d) / 2; A.x -= nx * h; A.y -= ny * h; B.x += nx * h; B.y += ny * h; }
      if (d > ALC || A.inm > 0 || B.inm > 0) continue; const g = A.gol > 0 || B.gol > 0, s = A.polo === B.polo ? 1 : -1, F = 860 * (1 - d / ALC) * (g ? 5.2 : 1) * s * dt, fa = A.gol > 0 && !(B.gol > 0) ? 0.28 : 1, fb = B.gol > 0 && !(A.gol > 0) ? 0.28 : 1;
      if (s < 0 && d < r * 2 + 6) continue; A.ex -= nx * F * fa; A.ey -= ny * F * fa; B.ex += nx * F * fb; B.ey += ny * F * fb;
      if (d < 330) { if (A.gol > 0 || !B.ult) { B.ult = V[p]; B.ultT = 3; } if (B.gol > 0 || !A.ult) { A.ult = V[q]; A.ultT = 3; } }
      if (g && s > 0 && d < 190 && !A.dado && !B.dado) { A.dado = B.dado = 1; u.emitir('lanza', { de: A.gol > B.gol ? V[p] : V[q], para: A.gol > B.gol ? V[q] : V[p], x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }); }
    }
    for (const id of V) { const j = e.jugadores[id]; if (j.gol <= 0) j.dado = 0; }
    // Chatarra: se pega a quien tiene el polo contrario y sale disparada cuando cambia
    for (const c of e.chatarra) {
      if (c.z > 0) { c.z = Math.max(0, c.z - dt * 1.1); if (c.z === 0) u.emitir('cae', { x: c.x, y: c.y }); continue; }
      if (c.sol > 0) { c.sol -= dt; if (c.sol <= 0) Object.assign(c, pieza(c.id, e, u)); continue; }
      for (const id of V) {
        const j = e.jugadores[id], d = dist(j, c) || 1; if (d > 330 || j.inm > 0) continue; const nx = (c.x - j.x) / d, ny = (c.y - j.y) / d, s = j.polo === c.p ? 1 : -1, F = 2300 * (1 - d / 330) * (j.gol > 0 ? (s > 0 ? 3.2 : 1.6) : 1) * s * dt;
        const v = (c.vx - j.vx) * nx + (c.vy - j.vy) * ny, m = r + 22;
        if (d < m) {
          c.x = j.x + nx * m; c.y = j.y + ny * m; if (v < -330 && c.de && c.de !== id) { const k = Math.min(780, -v * 0.85); j.ex -= nx * k; j.ey -= ny * k; j.ult = c.de; j.ultT = 3; u.emitir('chatarrazo', { id, de: c.de, x: c.x, y: c.y, f: k }); c.vx *= -0.3; c.vy *= -0.3; c.de = null; }
          else if (v < 0) { c.vx -= v * nx * 1.05; c.vy -= v * ny * 1.05; if (s < 0) { const q = 1 - Math.exp(-9 * dt); c.vx += (j.vx + j.ex - c.vx) * q; c.vy += (j.vy + j.ey - c.vy) * q; } }
        }
        if (s < 0 && d < m + 3) continue; c.vx += nx * F; c.vy += ny * F; if (j.gol > 0 && s > 0 && d < 170) c.de = id;
      }
      const v = Math.hypot(c.vx, c.vy); if (v > 1250) { c.vx *= 1250 / v; c.vy *= 1250 / v; } if (v < 240) c.de = null; const s = Math.exp(-1.5 * dt); c.vx *= s; c.vy *= s; c.x += c.vx * dt; c.y += c.vy * dt; c.a += v * dt * 0.012;
      if (vacio(c.x, c.y, e.f) > 8) { c.sol = 2; u.emitir('fuera', { x: c.x, y: c.y, k: c.k, p: c.p, vx: c.vx, vy: c.vy }); }
    }
    for (let i = 0; i < e.chatarra.length; i++) for (let k = i + 1; k < e.chatarra.length; k++) { const a = e.chatarra[i], b = e.chatarra[k]; if (a.sol > 0 || b.sol > 0) continue; const d = dist(a, b) || 1; if (d < 42) { const h = (42 - d) / 2 / d; a.x -= (b.x - a.x) * h; a.y -= (b.y - a.y) * h; b.x += (b.x - a.x) * h; b.y += (b.y - a.y) * h; } }
    for (const id of V) {
      const j = e.jugadores[id]; if (vacio(j.x, j.y, e.f) < 14) continue; j.vivo = false; j.vuelve = 1.7; const o = e.jugadores[j.ult]; if (o) o.puntos++; else j.puntos = Math.max(0, j.puntos - 1);
      u.emitir('vacio', { id, de: o ? j.ult : null, x: j.x, y: j.y, vx: j.vx + j.ex, vy: j.vy + j.ey, p: j.polo });
    }
  },
  resultado: e => (e.reloj <= 0 ? { puntos: Object.fromEntries(Object.entries(e.jugadores).map(([id, j]) => [id, j.puntos])) } : null),
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id]; m.t = (m.t ?? 0) - dt; if (m.t > 0) { m.e.a = false; return m.e; } m.t = u.entre(0.07, 0.17); m.e = { x: 0, y: 0, a: false }; if (!j.vivo) return m.e;
    const aqui = vacio(j.x, j.y, e.f), [gx, gy] = haciaVacio(j.x, j.y, e.f), otros = vivos(e).filter(k => k !== id && !(e.jugadores[k].inm > 0)).map(k => e.jugadores[k]);
    if (!m.ob || !m.ob.vivo || (m.cam = (m.cam ?? 2) - 0.12) < 0 || !otros.includes(m.ob)) { m.cam = u.entre(1.5, 4); m.ob = otros.sort((a, b) => dist(a, j) - dist(b, j) + vacio(b.x, b.y, e.f) - vacio(a.x, a.y, e.f))[u.rng() < 0.45 ? 1 : 0] || otros[0]; }
    let x = 0, y = 0; const o = m.ob;
    if (o) {
      const [ox, oy] = haciaVacio(o.x, o.y, e.f), X = o.x - ox * 95 - j.x, Y = o.y - oy * 95 - j.y, l = Math.hypot(X, Y) || 1, d = dist(o, j) || 1, al = ((o.x - j.x) * ox + (o.y - j.y) * oy) / d; x = X / l; y = Y / l;
      if (l < 30) { x *= 0.4; y *= 0.4; }
      if (j.rec <= 0) { if (j.polo !== o.polo && d < 175 && al > 0.45) m.e.a = u.rng() < 0.4; else if (j.polo === o.polo && d < 340 && d > 170) m.e.a = u.rng() < 0.12; }
      // con chatarra pegada y alguien delante, dispara
      if (j.rec <= 0 && d < 380 && e.chatarra.some(c => c.p !== j.polo && c.sol <= 0 && dist(c, j) < 75 && ((c.x - j.x) * (o.x - j.x) + (c.y - j.y) * (o.y - j.y)) / 60 / d > 0.75)) m.e.a ||= u.rng() < 0.35;
    }
    for (const q of otros) { const d = dist(q, j) || 1; if (q !== o && d < 150) { x += (j.x - q.x) / d * 0.6; y += (j.y - q.y) / d * 0.6; } }
    if (aqui > -130) { const g = (aqui + 130) / 80; x -= gx * g * 1.7; y -= gy * g * 1.7; x += -gy * 0.3; y += gx * 0.3; if (j.ex * gx + j.ey * gy > 200 && j.rec <= 0 && otros.some(q => q.polo === j.polo && dist(q, j) < 240) && u.rng() < 0.3) m.e.a = true; }
    const l = Math.hypot(x, y); if (l > 0.12) { m.e.x = x / Math.max(1, l); m.e.y = y / Math.max(1, l); } return m.e;
  },
};

// ---------------------------------------------------------------- dibujo: cartel constructivista, papel, rojo, azul y acero
const circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); }, borde = (c, g = 6, col = TINTA) => { c.lineWidth = g; c.strokeStyle = col; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
function forma(c, f, m = 0) { c.beginPath(); c.roundRect(CX - 620 * f + m, CY - 365 * f + m, 1240 * f - m * 2, 730 * f - m * 2, Math.max(10, 130 * f - m)); }
function signo(c, x, y, t, p, col = '#fff') { c.fillStyle = col; c.fillRect(x - t, y - t * 0.32, t * 2, t * 0.64); if (p > 0) c.fillRect(x - t * 0.32, y - t, t * 0.64, t * 2); }
function fondo(c, v) {
  const s = v.visible; c.fillStyle = PAPEL; c.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0); const g = Math.sin(v.t * 0.13) * 0.07; c.save(); c.translate(CX, CY); c.rotate(-0.42 + g);
  c.fillStyle = '#d95138'; c.fillRect(-2600, -900, 2600, 700); c.fillStyle = OCRE; c.fillRect(-2600, -150, 5200, 64); c.fillStyle = '#4d8fc4'; c.fillRect(0, 160, 2600, 700); c.fillStyle = TINTA; c.fillRect(-2600, 330, 2600, 26); c.fillRect(-2600, 380, 2600, 12); c.fillRect(0, -420, 2600, 26); c.fillRect(0, -470, 2600, 12); c.restore();
}
function suelo(c, v, k) {
  const f = v.e.f; c.save(); c.translate(26, 62); forma(c, f); c.fillStyle = 'rgba(31,36,48,.32)'; c.fill(); c.restore();
  c.save(); c.translate(0, 34); forma(c, f); c.fillStyle = '#151922'; c.fill(); c.restore(); forma(c, f); c.fillStyle = OCRE; c.fill(); borde(c, 8);
  c.save(); forma(c, f, 4); c.clip(); c.fillStyle = TINTA; for (let i = -14; i < 40; i++) { c.beginPath(); c.moveTo(i * 60, 80); c.lineTo(i * 60 + 30, 80); c.lineTo(i * 60 - 370, 900); c.lineTo(i * 60 - 400, 900); c.fill(); } c.restore();
  forma(c, f, 26); c.fillStyle = '#c9c4b4'; c.fill(); borde(c, 6); c.save(); c.clip();
  c.strokeStyle = '#a49f90'; c.lineWidth = 4; for (let x = 200; x < 1500; x += 200) { c.beginPath(); c.moveTo(x, 90); c.lineTo(x, 900); c.stroke(); } for (const y of [CY - 180, CY, CY + 180]) { c.beginPath(); c.moveTo(150, y); c.lineTo(1450, y); c.stroke(); }
  c.fillStyle = '#8f8a7c'; for (let x = 200; x < 1500; x += 200) for (const y of [CY - 180, CY, CY + 180]) for (const [a, b] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) { circ(c, x + a, y + b, 4); c.fill(); }
  c.lineWidth = 16; c.strokeStyle = '#dcd8ca'; circ(c, CX, CY, 118); c.stroke(); c.restore();
  for (const [x, y, q] of POZOS) { circ(c, CX + x, CY + y, q + 15); c.fillStyle = OCRE; c.fill(); borde(c, 6); c.save(); circ(c, CX + x, CY + y, q); c.clip(); c.fillStyle = '#10131a'; c.fillRect(CX + x - 90, CY + y - 90, 180, 180); c.fillStyle = '#d95138'; circ(c, CX + x, CY + y + 34, q); c.fill(); c.restore(); circ(c, CX + x, CY + y, q); borde(c, 6); }
}
// Lo que se ve de la fuerza: hilos que unen o arcos que se dan la espalda
function campo(c, a, b, t, f) {
  const d = dist(a, b), at = a.polo !== b.polo, g = Math.atan2(b.y - a.y, b.x - a.x), fz = 1 - d / ALC; c.save(); c.translate(a.x, a.y); c.rotate(g); c.globalAlpha = Math.min(1, 0.2 + fz * 2); c.lineCap = 'round';
  if (at) for (const s of [-1, 0, 1]) { c.beginPath(); c.moveTo(30, s * 14); c.quadraticCurveTo(d / 2, s * (34 + 22 * fz), d - 30, s * 14); c.setLineDash([16, 14]); c.lineDashOffset = -t * 90; c.lineWidth = 11; c.strokeStyle = TINTA; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#ffd75e'; c.stroke(); }
  else for (const [x, s] of [[d / 2 - 12, -1], [d / 2 + 12, 1]]) for (let i = 0; i < 2; i++) { const o = i * 24 + (t * 46 % 24), q = 26 + fz * 34; if (o > d / 2 - 44) continue; c.beginPath(); c.moveTo(x + s * (o + 16), -q); c.quadraticCurveTo(x + s * (o - 6), 0, x + s * (o + 16), q); c.lineWidth = 11; c.strokeStyle = TINTA; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#fff'; c.stroke(); }
  c.restore();
}
function persona(c, v, k, id, j, esc = 1, giro = 0) {
  const col = polo(j.polo), mio = id === v.yo, vel = Math.hypot(j.vx, j.vy), paso = Math.sin(v.t * 19 + j.x * 0.02) * Math.min(1, vel / 160), dx = Math.cos(j.a), dy = Math.sin(j.a), sq = j.gol > 0 ? 1.22 : 1;
  c.save(); c.translate(j.x, j.y); if (esc === 1) { c.fillStyle = 'rgba(31,36,48,.35)'; c.beginPath(); c.ellipse(0, 32, 44, 18, 0, 0, TAU); c.fill(); if (mio) { c.setLineDash([15, 11]); c.lineDashOffset = -v.t * 40; circ(c, 0, 0, 62); borde(c, 7, '#fff'); c.setLineDash([]); } }
  c.scale(esc * sq, esc * (2 - sq)); c.rotate(giro + dx * Math.min(0.18, vel / 2000)); c.translate(0, -8);
  if (j.inm > 0 && Math.sin(v.t * 30) > 0) c.globalAlpha = 0.45;
  // herradura de pie sobre sus dos puntas
  c.beginPath(); c.moveTo(-24, 30 + paso * 6); c.lineTo(-24, -4); c.arc(0, -4, 24, Math.PI, 0); c.lineTo(24, 30 - paso * 6); borde(c, 36); borde(c, 24, col);
  c.lineCap = 'butt'; for (const s of [-1, 1]) { const y = 30 - s * paso * 6; c.fillStyle = TINTA; c.fillRect(s * 24 - 18, y - 4, 36, 22); c.fillStyle = '#f7f4ea'; c.fillRect(s * 24 - 12, y + 1, 24, 11); }
  for (const s of [-1, 1]) { circ(c, s * 12 + dx * 7, -17 + dy * 5, 10.5); c.fillStyle = '#fff'; c.fill(); borde(c, 4); circ(c, s * 12 + dx * 10.5, -17 + dy * 8.5, 4.5); c.fillStyle = TINTA; c.fill(); }
  // casco con el color de cada quien y su signo
  c.beginPath(); c.moveTo(-37, -31); c.lineTo(37, -31); c.arc(0, -33, 30, 0, Math.PI, true); c.closePath(); c.fillStyle = k.color(id); c.fill(); borde(c, 6); signo(c, 0, -46, 12, j.polo, TINTA); c.restore();
  if (esc === 1 && !v.demo) k.etiqueta(c, j.x, j.y + 66, id, { tam: 22, color: TINTA, borde: '#fff' });
}
function chatarra(c, q, z = 0, esc = 1) {
  const col = polo(q.p); if (z > 0) { c.fillStyle = 'rgba(31,36,48,.4)'; circ(c, q.x, q.y, 26 * (1 - z * 0.6)); c.fill(); } c.save(); c.translate(q.x, q.y - z * z * 900); c.rotate(q.a); c.scale(esc, esc); c.beginPath();
  if (q.k === 0) for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * TAU / 6) * 25, Math.sin(i * TAU / 6) * 25); else if (q.k === 1) for (let i = 0; i < 32; i++) { const a = i * TAU / 32, l = i % 4 < 2 ? 26 : 19; c.lineTo(Math.cos(a) * l, Math.sin(a) * l); } else if (q.k === 2) c.roundRect(-17, -24, 34, 48, 7); else { c.moveTo(-26, -9); c.lineTo(6, -9); c.lineTo(6, -20); c.lineTo(24, -20); c.lineTo(24, 20); c.lineTo(6, 20); c.lineTo(6, 9); c.lineTo(-26, 9); }
  c.closePath(); c.fillStyle = '#e9e5d8'; c.fill(); borde(c, 6); c.rotate(-q.a); const o = q.k === 3 ? 6 : 0; circ(c, o * Math.cos(q.a), o * Math.sin(q.a), 13); c.fillStyle = col; c.fill(); signo(c, o * Math.cos(q.a), o * Math.sin(q.a), 8, q.p); c.restore();
}
let caidos = [];

export default {
  id: 'iman-humano', titulo: 'Imán humano', frase: 'Atrae con el polo contrario, cambia de golpe y lánzalos al vacío.', min: 2, max: 6, plazas: 5, duracion: 90, letra: 'Dela Gothic One', borde: 'recto', demo: 4,
  colores: { fondo: PAPEL, panel: PAPEL, tinta: TINTA, acento: ROJO, sobre: '#fff7e2', jugadores: ['#ffd02e', '#58c26a', '#ff9ec4', '#fbfaf3', '#a98be0', '#ff9a3d'] },
  mundo: { w: W, h: H }, margen: 1, interpolar: { jugadores: ['x', 'y', '~a'], chatarra: ['x', 'y', 'a', 'z'] }, reglas,
  controles: { palanca: true, botones: [{ id: 'a', texto: 'Polo', ayuda: 'Cambiar de polo', teclas: ['Space'], raton: 0 }], texto: { palanca: 'Caminar' } },
  camara(v) { const j = v.e.jugadores[v.yo]; return v.vertical && j && v.fase !== 'fin' ? { x: lim(j.x, 500, 1100), y: lim(j.y, 330, 650), ancho: 780, alto: 900 } : { x: CX, y: CY + 8, ancho: 1330, alto: 850 }; },
  predecir(j, ent, dt, e) { if (j.vivo) mover(j, ent, dt, e.f); },
  marcador: (e, id) => ({ puntos: e.jugadores[id]?.puntos ?? 0 }), puntosTexto: p => (p === 1 ? '1 lanzado' : `${p} lanzados`), recarga: (e, id) => ({ a: (e.jugadores[id]?.rec ?? 0) / 0.55 }),
  alEmpezar() { caidos = []; },
  dibujar(c, v, k) {
    const { e } = v; fondo(c, v);
    caidos = caidos.filter(q => (q.t += v.dt) < 0.9); const cae = d => { for (const q of caidos) if (q.dentro === d) { const s = 1 - q.t / 0.9; q.x += q.vx * v.dt * 0.6; q.y += q.vy * v.dt * 0.6 + q.t * 420 * v.dt; if (q.id) persona(c, v, k, q.id, q, s, q.t * 8); else chatarra(c, { ...q, a: q.t * 9 }, 0, s); } };
    cae(false); suelo(c, v, k); cae(true);
    const V = vivos(e); for (let i = 0; i < V.length; i++) for (let q = i + 1; q < V.length; q++) { const a = e.jugadores[V[i]], b = e.jugadores[V[q]]; if (dist(a, b) < (V[i] === v.yo || V[q] === v.yo ? 345 : 230) && !(a.inm > 0) && !(b.inm > 0)) campo(c, a, b, v.t); }
    const l = [...e.chatarra.filter(q => q.sol <= 0).map(q => [q.y + (q.z > 0 ? 900 : 0), () => chatarra(c, q, q.z)]), ...V.map(id => [e.jugadores[id].y, () => persona(c, v, k, id, e.jugadores[id])])].sort((a, b) => a[0] - b[0]); for (const q of l) q[1]();
    for (const q of e.chatarra) if (q.sol <= 0 && q.de && Math.hypot(q.vx, q.vy) > 420) k.estallido({ x: q.x, y: q.y, n: 1, color: ['#fff', polo(q.p)], vel: 60, vida: 0.3, tam: 12, forma: 'bola' });
  },
  alEvento({ t, d }, v, k) {
    const yo = v.yo;
    if (t === 'polo') { k.sonar((s, q, tono, { nota }) => { nota(s, q, { de: d.p > 0 ? 130 : 420, a: d.p > 0 ? 420 : 110, dur: 0.2, vol: 0.32, onda: 'sawtooth' }); nota(s, q, { de: 60, a: 45, dur: 0.18, vol: 0.5 }); }, { x: d.x, vol: d.id === yo ? 1 : 0.5 }); k.anillo({ x: d.x, y: d.y, color: polo(d.p), de: 30, a: 200, grosor: 22, vida: 0.38 }); k.anillo({ x: d.x, y: d.y, color: '#fff', de: 20, a: 150, grosor: 8, vida: 0.3 }); if (d.id === yo) k.sacudir(0.2); }
    else if (t === 'lanza') { k.sonar('golpe', { x: d.x }); k.sonar('zas', { x: d.x, tono: 1.2 }); k.estallido({ x: d.x, y: d.y, n: 18, color: ['#fff', '#ffd75e', TINTA], forma: 'chispa', vel: 800, tam: 13, vida: 0.4 }); k.sacudir(d.de === yo || d.para === yo ? 0.55 : 0.25); }
    else if (t === 'chatarrazo') { k.sonar('campana', { x: d.x, tono: 0.7, vol: 0.7 }); k.sonar('golpe', { x: d.x }); k.estallido({ x: d.x, y: d.y, n: 14, color: ['#ffd75e', '#fff'], forma: 'estrella', vel: 480, tam: 14 }); k.rotulo({ x: d.x, y: d.y - 70, texto: '¡Clonc!', color: '#fff', borde: TINTA, tam: 42, giro: -0.1, vida: 0.6 }); k.sacudir(d.id === yo ? 0.6 : 0.2); }
    else if (t === 'vacio') {
      caidos.push({ id: d.id, x: d.x, y: d.y, vx: d.vx, vy: d.vy, a: 0, polo: d.p, gol: 0, inm: 0, t: 0, dentro: placa(d.x, d.y, v.e.f) < 0 }); k.sonar('caida', { x: d.x }); k.sacudir(d.id === yo || d.de === yo ? 0.7 : 0.35); k.anillo({ x: d.x, y: d.y, color: '#fff', a: 160, grosor: 18 }); k.estallido({ x: d.x, y: d.y, n: 14, color: [polo(d.p), k.color(d.id)], vel: 480, tam: 13 });
      const x = lim(d.x, 260, 1340), y = lim(d.y, 170, 850); if (d.de) { k.sonar('moneda', { x: d.x, vol: d.de === yo ? 1 : 0.4 }); const txt = d.de === yo ? '¡Fuera! +1' : d.id === yo ? 'Te lanzaron' : `+1 ${k.nombre(d.de)}`; k.rotulo({ x, y: y - 40, texto: txt, color: k.color(d.de), borde: TINTA, tam: d.de === yo || d.id === yo ? 60 : 40, vida: 1.2 }); } else k.rotulo({ x, y: y - 40, texto: 'Se cayó', color: '#fff', borde: TINTA, tam: 38 });
    }
    else if (t === 'fuera') { caidos.push({ x: d.x, y: d.y, vx: d.vx, vy: d.vy, k: d.k, p: d.p, t: 0, dentro: placa(d.x, d.y, v.e.f) < 0 }); }
    else if (t === 'cae') { k.sonar('empuje', { x: d.x, vol: 0.35, tono: 1.6 }); k.estallido({ x: d.x, y: d.y + 14, n: 6, color: '#fff', forma: 'humo', tam: 16, vel: 160 }); }
    else if (t === 'nace') { k.sonar('gota', { x: d.x, vol: 0.6 }); k.anillo({ x: d.x, y: d.y, color: k.color(d.id), de: 130, a: 20, grosor: 14 }); }
  },
};
