// Rebaño: dos equipos de perros pastores y doscientas ovejas que solo quieren estar juntas y lejos de ti.
const W = 1800, H = 1000, N = 200, NEGRA = 12, CA = 350, Y0 = 235, Y1 = 765, P0 = 375, P1 = 625, rp = 30, ro = 17, TAU = Math.PI * 2, TINTA = '#23301a', CREMA = '#fbf4dc', EQ = ['#d9482b', '#2f62c9'], CLARO = ['#f7b9a4', '#b4cdf5'], LADRA = 300;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), limita = (v, a, b) => Math.max(a, Math.min(b, v)), espejo = l => [...l, ...l.map(([a, b, c, d]) => [W - a, b, W - c, d])];
const VALLAS = espejo([[0, Y0, CA, Y0], [0, Y1, CA, Y1], [CA, Y0, CA, P0], [CA, P1, CA, Y1]]), PUERTA = [{ x: CA, y: 500 }, { x: W - CA, y: 500 }];
const enCorral = (x, y) => (y < Y0 || y > Y1 ? -1 : x < CA ? 0 : x > W - CA ? 1 : -1);

const G = 64, CABEZA = new Int16Array(32 * 20), SIG = new Int16Array(N); // rejilla de vecinas
function choca(o, q, rocas, vk = 'vx', vl = 'vy') { // vallas y pajares
  if (o.x < CA + 45 || o.x > W - CA - 45) for (const [x0, y0, x1, y1] of VALLAS) { const dx = x1 - x0, dy = y1 - y0, t = limita(((o.x - x0) * dx + (o.y - y0) * dy) / (dx * dx + dy * dy), 0, 1), px = o.x - x0 - dx * t, py = o.y - y0 - dy * t, d = Math.hypot(px, py), m = q + 9; if (d < m) { const nx = d ? px / d : 1, ny = d ? py / d : 0, v = o[vk] * nx + o[vl] * ny; o.x += nx * (m - d); o.y += ny * (m - d); if (v < 0) { o[vk] -= nx * v; o[vl] -= ny * v; } } }
  for (const p of rocas) { const d = Math.hypot(o.x - p.x, o.y - p.y) || 1, m = p.r + q; if (d < m) { o.x = p.x + (o.x - p.x) / d * m; o.y = p.y + (o.y - p.y) / d * m; } }
  if (o.y < Y0 || o.y > Y1) { const m = CA + q + 9; if (o.x < m) { o.x = m; if (o[vk] < 0) o[vk] = 0; } else if (o.x > W - m) { o.x = W - m; if (o[vk] > 0) o[vk] = 0; } } // las esquinas son bosque
  o.x = limita(o.x, q + 12, W - q - 12); o.y = limita(o.y, q + 34, H - q - 12);
}
function mover(j, ent, dt, rocas) {
  const v = j.mareo > 0 ? 0 : 410, f = 1 - Math.exp(-(j.mareo > 0 ? 3 : 9) * dt); j.vx += (ent.x * v - j.vx) * f; j.vy += (ent.y * v - j.vy) * f; j.x += j.vx * dt; j.y += j.vy * dt; if (Math.hypot(ent.x, ent.y) > 0.2 && j.mareo <= 0) j.a = Math.atan2(ent.y, ent.x);
  j.rec = Math.max(0, j.rec - dt); j.mareo = Math.max(0, j.mareo - dt); choca(j, rp - 6, rocas);
}
const reglas = {
  crear(u) {
    const k = u.elige([-1, 1]), rocas = [{ x: 900 - 190, y: 500 - k * 250, r: 58 }, { x: 900 + 190, y: 500 + k * 250, r: 58 }], ov = [], vo = [];
    for (let i = 0; i < N; i++) { const a = u.entre(0, TAU), d = Math.sqrt(u.rng()) * 300, c = i % 2 ? 1 : -1; ov.push(900 + Math.cos(a) * d * 0.55 * 1, 500 + c * 40 + Math.sin(a) * d * 1.1); vo.push(0, 0); } ov[NEGRA * 2] = 900; ov[NEGRA * 2 + 1] = 500;
    return { jugadores: {}, rocas, ov, vo, sus: Array(N).fill(0), cuenta: [0, 0], equipos: [0, 0] };
  },
  entrar(e, j) { const q = j.i % 2, s = q ? -1 : 1, k = Math.floor(j.i / 2); e.equipos[q]++; e.jugadores[j.id] = { eq: q, x: PUERTA[q].x + s * 110, y: 500 + [0, -110, 110][k % 3], vx: 0, vy: 0, a: q ? Math.PI : 0, rec: 0, mareo: 0 }; },
  salir(e, id) { const j = e.jugadores[id]; if (j) e.equipos[j.eq]--; delete e.jugadores[id]; },
  tick(e, dt, ent, u) {
    const ids = Object.keys(e.jugadores), P = ids.map(i => e.jugadores[i]), { ov, vo, sus } = e;
    for (const id of ids) {
      const j = e.jugadores[id], m = ent[id]; if (!m) continue; mover(j, m, dt, e.rocas);
      if (m.pulso.a && j.rec <= 0 && j.mareo <= 0) {
        j.rec = 2.2 * limita(e.equipos[j.eq] / Math.max(1, e.equipos[1 - j.eq]), 0.6, 1.2); let n = 0;
        for (let i = 0; i < N; i++) { const x = ov[i * 2] - j.x, y = ov[i * 2 + 1] - j.y, d = Math.hypot(x, y) || 1; if (d > LADRA) continue; const f = 560 * (1.15 - d / LADRA); vo[i * 2] += x / d * f; vo[i * 2 + 1] += y / d * f; sus[i] = 0.9; n++; }
        for (const o of ids) { const q = e.jugadores[o], d = dist(j, q); if (q.eq === j.eq || d > 210) continue; q.mareo = 0.7; q.vx = (q.x - j.x) / (d || 1) * 880; q.vy = (q.y - j.y) / (d || 1) * 880; u.emitir('rueda', { id: o, x: q.x, y: q.y }); }
        u.emitir('guau', { id, x: j.x, y: j.y, n });
      }
    }
    for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) { const d = dist(P[a], P[b]) || 1; if (d < rp * 1.7) { const h = (rp * 1.7 - d) / 2, x = (P[b].x - P[a].x) / d * h, y = (P[b].y - P[a].y) / d * h; P[a].x -= x; P[a].y -= y; P[b].x += x; P[b].y += y; } }
    // Ovejas: juntarse, no pisarse, huir del perro
    CABEZA.fill(-1); for (let i = 0; i < N; i++) { const k = (ov[i * 2 + 1] / G | 0) * 32 + (ov[i * 2] / G | 0); SIG[i] = CABEZA[k]; CABEZA[k] = i; }
    const cu = [0, 0], o = { x: 0, y: 0, vx: 0, vy: 0 };
    for (let i = 0; i < N; i++) {
      o.x = ov[i * 2]; o.y = ov[i * 2 + 1]; o.vx = vo[i * 2]; o.vy = vo[i * 2 + 1]; const cor = enCorral(o.x, o.y), gx = o.x / G | 0, gy = o.y / G | 0; let ax = 0, ay = 0, n = 0, mx = 0, my = 0, wx = 0, wy = 0;
      for (let b = Math.max(0, gy - 1); b <= gy + 1; b++) for (let a = Math.max(0, gx - 1); a <= gx + 1; a++) for (let q = CABEZA[b * 32 + a]; q >= 0; q = SIG[q]) { if (q === i) continue; const x = ov[q * 2] - o.x, y = ov[q * 2 + 1] - o.y, d = Math.sqrt(x * x + y * y) || 1; if (d < 34) { const f = (34 - d) * 42; ax -= x / d * f; ay -= y / d * f; } if (d < 100) { n++; mx += x; my += y; wx += vo[q * 2]; wy += vo[q * 2 + 1]; } }
      if (n) { ax += mx / n * 1.6; ay += my / n * 1.6; const s = sus[i] > 0 ? 1.6 : 2.6; ax += (wx / n - o.vx) * s; ay += (wy / n - o.vy) * s; }
      let miedo = 0; for (const p of P) { if (cor === p.eq) continue; const x = o.x - p.x, y = o.y - p.y, d = Math.hypot(x, y) || 1, R = cor >= 0 ? 95 : i === NEGRA ? 250 : 175; if (d < R) { const f = (1 - d / R); miedo = Math.max(miedo, f); ax += x / d * f * 2300; ay += y / d * f * 2300; } }
      if (cor >= 0 && sus[i] <= 0) { ax += ((cor ? W - CA * 0.45 : CA * 0.45) - o.x) * 0.9; ay += (500 - o.y) * 0.15; }
      sus[i] = Math.max(0, sus[i] - dt); if (miedo > 0.25) sus[i] = Math.max(sus[i], 0.35); const roce = sus[i] > 0 ? 1.7 : 3.4; if (sus[i] <= 0 && u.rng() < dt * 0.5) { ax += u.entre(-1, 1) * 2600; ay += u.entre(-1, 1) * 2600; }
      const X0 = o.y < Y0 || o.y > Y1 ? CA + 70 : 60; if (o.x < X0 || o.x > W - X0) ax += o.x < X0 ? 500 : -500; if (o.y < 85) ay += 700; if (o.y > H - 65) ay -= 700;
      o.vx += (ax - o.vx * roce) * dt; o.vy += (ay - o.vy * roce) * dt; const v = Math.hypot(o.vx, o.vy), M = sus[i] > 0.5 ? 560 : i === NEGRA ? 330 : 270; if (v > M) { o.vx *= M / v; o.vy *= M / v; }
      o.x += o.vx * dt; o.y += o.vy * dt; choca(o, ro, e.rocas); ov[i * 2] = o.x; ov[i * 2 + 1] = o.y; vo[i * 2] = o.vx; vo[i * 2 + 1] = o.vy;
      const z = enCorral(o.x, o.y); if (z >= 0) cu[z] += i === NEGRA ? 15 : 1; if (z !== cor && (z < 0 || cor < 0)) u.emitir(i === NEGRA ? 'negra' : z < 0 ? 'sale' : 'entra', { x: Math.round(o.x), y: Math.round(o.y), q: z < 0 ? cor : z, z });
    }
    if (e.reloj > 0 && (cu[0] !== e.cuenta[0] || cu[1] !== e.cuenta[1])) e.cuenta = cu;
  },
  resultado(e) { if (e.reloj > 0) return null; const [a, b] = e.cuenta, p = {}, g = a === b ? -1 : a > b ? 0 : 1; for (const id in e.jugadores) p[id] = e.cuenta[e.jugadores[id].eq]; return { puntos: p, ganadores: Object.keys(p).filter(id => e.jugadores[id].eq === g), frase: `Corral rojo ${a}, corral azul ${b}.` }; },
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id], G = PUERTA[j.eq], s = j.eq ? -1 : 1, B = PUERTA[1 - j.eq]; m.t = (m.t ?? u.entre(0, 0.5)) - dt; m.plan = (m.plan ?? 0) - dt; m.e ??= { x: 0, y: 0, a: false }; m.e.a = false; if (m.t > 0) return m.e; m.t = u.entre(0.1, 0.22); const { ov } = e;
    const libre = i => enCorral(ov[i * 2], ov[i * 2 + 1]) < 0, amigos = Object.keys(e.jugadores).filter(o => o !== id && e.jugadores[o].eq === j.eq).map(o => e.jugadores[o]);
    if (m.plan <= 0 || m.i === undefined || (!m.roba && !libre(m.i))) {
      m.plan = u.entre(3, 6); m.roba = e.cuenta[1 - j.eq] > 25 && u.rng() < (e.cuenta[1 - j.eq] > e.cuenta[j.eq] ? 0.3 : 0.12) * (e.cuenta[0] + e.cuenta[1] > 165 ? 2.2 : 1); let best = 1e9; m.i = 0;
      for (let k = 0; k < 26; k++) { const i = Math.floor(u.rng() * N); if (!libre(i)) continue; const p = { x: ov[i * 2], y: ov[i * 2 + 1] }, c = dist(p, j) + dist(p, G) * 0.45 - (i === NEGRA ? 250 : 0) + (amigos.some(o => dist(o, p) < 260) ? 260 : 0); if (c < best) { best = c; m.i = i; } } if (best === 1e9) m.roba = true;
    }
    let tx, ty; const rival = Object.values(e.jugadores).find(o => o.eq !== j.eq && dist(o, j) < 180);
    if (m.roba) { const fondo = 1 - j.eq ? W - 60 : 60, dentro = enCorral(j.x, j.y) === 1 - j.eq; tx = dentro ? fondo : B.x + s * -20; ty = 500; if (!dentro && Math.abs(j.y - 500) > 90 && Math.abs(j.x - B.x) < 160) tx = B.x - s * 160; if (dentro && Math.abs(j.x - fondo) < 60) { m.e.a = j.rec <= 0; m.roba = u.rng() < 0.85; } }
    else {
      let x = 0, y = 0, n = 0; const X = ov[m.i * 2], Y = ov[m.i * 2 + 1]; for (let i = 0; i < N; i++) if (Math.hypot(ov[i * 2] - X, ov[i * 2 + 1] - Y) < 150 && libre(i)) { x += ov[i * 2]; y += ov[i * 2 + 1]; n++; } x /= n || 1; y /= n || 1; if (!n) { x = X; y = Y; }
      const dg = Math.hypot(G.x - x, G.y - y) || 1, ux = (G.x - x) / dg, uy = (G.y - y) / dg, atras = (j.x - x) * ux + (j.y - y) * uy, lado = (j.x - x) * -uy + (j.y - y) * ux; const D = 95 + Math.sqrt(n) * 13;
      if (atras < -30 && Math.abs(lado) < 130) { tx = x - ux * (D * 0.55); ty = y - uy * (D * 0.55); if (n > 5 && Math.abs(lado) < 80 && j.rec <= 0 && u.rng() < 0.4 && dg < 900) m.e.a = true; } else if (atras > -30) { const q = lado > 0 ? 1 : -1; tx = x - ux * D - uy * q * 230; ty = y - uy * D + ux * q * 230; } else { tx = x - ux * D; ty = y - uy * D; }
      const c = enCorral(j.x, j.y); if (c >= 0) { const q = PUERTA[c]; tx = q.x + (c ? -120 : 120); ty = 500; if (Math.abs(j.y - 500) > 90) tx = q.x + (c ? 60 : -60); }
    }
    if (rival && j.rec <= 0 && u.rng() < 0.3) m.e.a = true; for (const p of e.rocas) if (dist(p, j) < p.r + 60) { tx += (j.y - p.y) * 1.5; ty -= (j.x - p.x) * 1.5; }
    const dx = tx - j.x, dy = limita(ty, 60, H - 40) - j.y, l = Math.hypot(dx, dy) || 1, f = Math.min(1, l / 60); m.e.x = dx / l * f; m.e.y = dy / l * f; return m.e;
  },
  // Solo viaja lo que se ve: posiciones redondeadas
  instantanea: e => ({ ...e, ov: e.ov.map(Math.round), vo: undefined, sus: undefined }),
  restaurar: e => ({ ...e, ov: [...e.ov], vo: Array(N * 2).fill(0), sus: Array(N).fill(0) }),
};

// ---------------------------------------------------------------- dibujo: prado de cuento, lana y madera
const circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); }, linea = (c, g = 5, col = TINTA) => { c.strokeStyle = col; c.lineWidth = g; c.lineJoin = c.lineCap = 'round'; c.stroke(); }, caja = (c, x, y, w, h, q) => { c.beginPath(); c.roundRect(x, y, w, h, q); };
let prev = null, lado = [], brinco = [], bee = 0, letrero = [0, 0];
function prado(c) {
  let s = 11; const z = () => (s = (s * 16807) % 2147483647) / 2147483647; c.fillStyle = '#8fb84e'; c.fillRect(0, 0, W + 800, H + 800); c.translate(400, 400);
  for (let i = -4; i < 24; i++) if (i % 2) { c.fillStyle = '#98c157'; c.beginPath(); c.moveTo(i * 110, -400); c.lineTo(i * 110 + 110, -400); c.lineTo(i * 110 - 90, H + 400); c.lineTo(i * 110 - 200, H + 400); c.fill(); }
  for (let i = 0; i < 520; i++) { const x = z() * (W + 800) - 400, y = z() * (H + 800) - 400; c.strokeStyle = z() < 0.5 ? '#7aa33f' : '#abd06b'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 7, y - 9); c.lineTo(x, y); c.lineTo(x + 2, y - 13); c.moveTo(x, y); c.lineTo(x + 9, y - 7); c.stroke(); }
  for (let i = 0; i < 90; i++) { const x = z() * W, y = z() * H, k = ['#fff', '#f7d14a', '#f08a9b'][Math.floor(z() * 3)]; c.fillStyle = k; for (let q = 0; q < 5; q++) { circ(c, x + Math.cos(q * TAU / 5) * 5, y + Math.sin(q * TAU / 5) * 5, 3.6); c.fill(); } c.fillStyle = k === '#f7d14a' ? '#c9702a' : '#f7d14a'; circ(c, x, y, 3.2); c.fill(); }
  // paja en cada corral y seto alrededor
  for (const q of [0, 1]) { const x = q ? W - CA : 0; c.fillStyle = '#e2bd66'; c.fillRect(x, Y0, CA, Y1 - Y0); c.fillStyle = CLARO[q]; c.globalAlpha = 0.45; c.fillRect(x, Y0, CA, Y1 - Y0); c.globalAlpha = 1; for (let i = 0; i < 150; i++) { const X = x + 14 + z() * (CA - 28), Y = Y0 + 14 + z() * (Y1 - Y0 - 28), a = z() * TAU; c.strokeStyle = z() < 0.5 ? '#f6dd94' : '#c79a45'; c.lineWidth = 4; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * 20, Y + Math.sin(a) * 20); c.stroke(); } }
  const seto = (x, y) => { circ(c, x, y, 40); c.fillStyle = '#3f6b34'; c.fill(); linea(c, 6); circ(c, x - 8, y - 10, 24); c.fillStyle = '#5a8a42'; c.fill(); for (let i = 0; i < 3; i++) { circ(c, x - 18 + z() * 32, y - 18 + z() * 26, 4); c.fillStyle = z() < 0.4 ? '#e4572e' : '#7fae55'; c.fill(); } };
  for (const q of [0, 1]) for (const [a, b] of [[20, Y0 - 38], [Y1 + 46, H]]) for (let y = a; y <= b + 30; y += 44) for (let x = 0; x < CA - 20; x += 56) { const X = x + 10 + z() * 14, Y = Math.min(b, y) + z() * 10; seto(q ? W - X : X, Y); }
  for (let x = -20; x <= W + 20; x += 54) { seto(x, -8 + z() * 10); seto(x, H + 26 + z() * 8); } for (let y = 40; y < H; y += 54) if (y < Y0 - 20 || y > Y1 + 20) { seto(-24, y); seto(W + 24, y); } for (const q of [0, 1]) for (let y = Y0; y <= Y1; y += 53) { c.save(); c.translate(q ? W + 10 : -10, y); poste(c); c.restore(); }
}
function poste(c, h = 54) { caja(c, -8, -h + 8, 16, h, 5); c.fillStyle = '#a8703d'; c.fill(); linea(c, 5); }
function valla(c, [x0, y0, x1, y1]) { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 66)); if (y0 === y1) for (const h of [-14, -32]) { caja(c, Math.min(x0, x1) - 4, y0 + h, Math.abs(x1 - x0) + 8, 11, 4); c.fillStyle = '#d19a5b'; c.fill(); linea(c, 5); } for (let i = 0; i <= n; i++) { c.save(); c.translate(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); if (y0 !== y1 && i) { caja(c, -5, -(Math.abs(y1 - y0) / n) - 26, 10, Math.abs(y1 - y0) / n + 4, 4); c.fillStyle = '#d19a5b'; c.fill(); linea(c, 5); } poste(c); c.restore(); } }
function lana(c, negra, f) { // sprite de 64 x 60 mirando a la derecha
  c.translate(30, 34); const L = negra ? '#3b3644' : '#fffdf3', S = negra ? '#26222e' : '#dcd8c0'; c.fillStyle = TINTA; for (const [x, k] of [[-11, 1], [-3, -1], [7, 1], [14, -1]]) c.fillRect(x - 2.5, 8, 5, 14 + (f ? k * 3 : 0)); const B = [[-14, 0, 10], [-8, -8, 10], [3, -10, 11], [12, -4, 10], [9, 5, 10], [-3, 7, 11], [-12, 6, 9]]; for (const [x, y, q] of B) { circ(c, x, y, q + 3); c.fillStyle = TINTA; c.fill(); } for (const [x, y, q] of B) { circ(c, x, y, q); c.fillStyle = y > 3 ? S : L; c.fill(); } circ(c, 0, -2, 11); c.fillStyle = L; c.fill(); if (!negra) { c.strokeStyle = S; c.lineWidth = 3; for (const [x, y] of [[-8, -5], [4, -3]]) { c.beginPath(); c.arc(x, y, 5, 0.4, 2.6); c.stroke(); } }
  c.beginPath(); c.ellipse(21, -5, 8, 10, -0.35, 0, TAU); c.fillStyle = negra ? '#d9a441' : '#39323c'; c.fill(); linea(c, 3); c.beginPath(); c.ellipse(13, -11, 7, 3.6, 0.5, 0, TAU); c.fill(); linea(c, 2.5); circ(c, 22, -7, 2.8); c.fillStyle = '#fff'; c.fill(); circ(c, 22.8, -6.6, 1.4); c.fillStyle = TINTA; c.fill();
}
function perro(c, v, k, id, j) {
  const vel = Math.hypot(j.vx, j.vy), L = Math.cos(j.a) >= 0 ? 1 : -1, p = Math.sin(v.t * 24) * Math.min(1, vel / 180), ladra = j.rec > 1.75; c.save(); c.translate(j.x, j.y); c.fillStyle = 'rgba(35,48,26,.3)'; c.beginPath(); c.ellipse(0, 14, 40, 13, 0, 0, TAU); c.fill();
  if (id === v.yo) { c.beginPath(); c.ellipse(0, 12, 56, 30, 0, 0, TAU); c.setLineDash([16, 11]); c.lineDashOffset = -v.t * 40; linea(c, 7, CREMA); c.setLineDash([]); } c.scale(L * 1.18, 1.18); if (j.mareo > 0) c.rotate(v.t * 16); c.translate(0, -Math.abs(p) * 6); c.rotate(-p * 0.1);
  for (const [x, s] of [[-19, 1], [-12, -1], [13, 1], [20, -1]]) { c.beginPath(); c.moveTo(x, 2); c.lineTo(x + s * p * 12, 17); linea(c, 11); linea(c, 5, x > 0 ? '#fff' : '#3a3440'); }
  c.beginPath(); c.moveTo(-26, -8); c.quadraticCurveTo(-44, -14, -48, -30 + Math.sin(v.t * 14) * 7); linea(c, 14); linea(c, 7, '#3a3440'); c.beginPath(); c.ellipse(0, -8, 30, 16, 0, 0, TAU); c.fillStyle = '#3a3440'; c.fill(); linea(c, 5); c.beginPath(); c.ellipse(17, -4, 12, 13, 0, 0, TAU); c.fillStyle = '#fff'; c.fill();
  c.save(); c.translate(29, -24); if (ladra) c.rotate(-0.35); circ(c, 0, 0, 17); c.fillStyle = '#3a3440'; c.fill(); linea(c, 5); c.beginPath(); c.moveTo(-4, -15); c.lineTo(9, 15); c.lineTo(17, 5); c.lineTo(6, -16); c.fillStyle = '#fff'; c.fill(); caja(c, 8, -3, 20, 12, 6); c.fillStyle = '#fff'; c.fill(); linea(c, 4); if (ladra) { c.beginPath(); c.moveTo(10, 9); c.lineTo(27, 16); c.lineTo(9, 19); c.closePath(); c.fillStyle = '#e4572e'; c.fill(); linea(c, 4); } circ(c, 28, -1, 4.5); c.fillStyle = TINTA; c.fill(); c.beginPath(); c.moveTo(-15, -8); c.lineTo(-17, -29); c.lineTo(-1, -17); c.closePath(); c.fillStyle = '#3a3440'; c.fill(); linea(c, 5); circ(c, 6, -5, 3.6); c.fillStyle = TINTA; c.fill(); c.restore();
  c.beginPath(); c.moveTo(12, -20); c.quadraticCurveTo(24, -7, 36, -10); c.lineTo(20, 10); c.closePath(); c.fillStyle = k.color(id); c.fill(); linea(c, 5); c.restore();
}
const cartel = (c, t, x, y, tam, letra, col) => { c.font = `${tam}px ${letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = tam * 0.2; c.strokeStyle = TINTA; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };

export default {
  id: 'rebaño', titulo: 'Rebaño', frase: 'Lleva ovejas a tu corral. Corre detrás de ellas y ladra para que huyan hacia dentro.', min: 2, max: 6, plazas: 4, duracion: 75, letra: 'Bagel Fat One', cifras: 'Lilita One', borde: 'onda',
  colores: { fondo: '#8fb84e', panel: CREMA, tinta: TINTA, acento: '#d9482b', sobre: CREMA, jugadores: ['#e0452c', '#2f62c9', '#f59a2e', '#35b5cf', '#e0578f', '#7a5bd6'] },
  mundo: { w: W, h: H }, margen: 1.01, demo: 12, reglas, interpolar: { jugadores: ['x', 'y', '~a'], ov: 'lista' },
  controles: { palanca: true, botones: [{ id: 'a', texto: '¡Guau!', ayuda: 'Ladrar: asusta ovejas y tumba perros rivales', teclas: ['Space'], raton: 0 }], texto: { palanca: 'Correr' } },
  camara(v) { const j = v.e.jugadores[v.yo]; if (!v.vertical || !j || v.fase === 'fin') return null; return { x: limita(j.x + j.vx * 0.3, 440, W - 440), y: 505, ancho: 880, alto: 1000 }; },
  predecir(j, ent, dt, e) { mover(j, ent, dt, e.rocas); }, marcador: (e, id) => ({ puntos: e.cuenta[e.jugadores[id]?.eq ?? 0] }), puntosTexto: p => p + ' ovejas', recarga: (e, id) => ({ a: (e.jugadores[id]?.rec ?? 0) / 2.2 }), alEmpezar() { prev = null; letrero = [0, 0]; },
  dibujar(c, v, k) {
    const { e } = v, dt = v.dt; c.drawImage(k.capa('prado', W + 800, H + 800, prado), -400, -400, W + 800, H + 800); const mio = e.jugadores[v.yo]?.eq;
    for (const q of [0, 1]) { const x = q ? W - CA / 2 : CA / 2; letrero[q] = Math.max(0, letrero[q] - dt * 4); if (mio === q && !v.demo) { const d = q ? -1 : 1, a = PUERTA[q].x + d * (60 + Math.sin(v.t * 5) * 14); c.beginPath(); c.moveTo(a + d * 46, 462); c.lineTo(a, 500); c.lineTo(a + d * 46, 538); linea(c, 26, 'rgba(251,244,220,.75)'); } c.globalAlpha = 0.5; cartel(c, e.cuenta[q], x, 505, 150, k.letra, EQ[q]); c.globalAlpha = 1; }
    if (!prev || prev.length !== e.ov.length) { prev = [...e.ov]; lado = Array(N).fill(1).map((_, i) => (i % 2 ? 1 : -1)); brinco = Array(N).fill(0); }
    const S = [0, 1].map(f => k.capa('ov' + f, 64, 60, q => lana(q, false, f))), Z = [0, 1].map(f => k.capa('on' + f, 64, 60, q => lana(q, true, f))), cosas = []; let corren = 0;
    for (let i = 0; i < N; i++) { const x = e.ov[i * 2], y = e.ov[i * 2 + 1], dx = x - prev[i * 2], m = Math.abs(dx) + Math.abs(y - prev[i * 2 + 1]); if (m > 60) brinco[i] = 0; else brinco[i] += m * 0.075; if (Math.abs(dx) > 0.7) lado[i] = dx > 0 ? 1 : -1; if (m > dt * 200) corren++; cosas.push([y, 0, i, x]); prev[i * 2] = x; prev[i * 2 + 1] = y; }
    for (const id in e.jugadores) cosas.push([e.jugadores[id].y + 8, 1, id]); for (const p of e.rocas) cosas.push([p.y + p.r * 0.4, 2, p]); for (const w of VALLAS) cosas.push([Math.max(w[1], w[3]) + 6, 3, w]); cosas.sort((a, b) => a[0] - b[0]);
    c.fillStyle = 'rgba(35,48,26,.22)'; c.beginPath(); for (let i = 0; i < N; i++) { const x = e.ov[i * 2], y = e.ov[i * 2 + 1] + 17; c.moveTo(x + 21, y); c.ellipse(x, y, 21, 7, 0, 0, TAU); } c.fill();
    for (const [y, t, a, x] of cosas) {
      if (t === 0) { const b = Math.abs(Math.sin(brinco[a])), n = a === NEGRA, s = n ? 1.45 : 1; c.save(); c.translate(x, y - b * 8); c.scale(lado[a] * s, s); c.drawImage((n ? Z : S)[Math.sin(brinco[a]) > 0 ? 1 : 0], -30, -34, 64, 60); c.restore(); if (n) cartel(c, '15', x, y - 62, 30, k.letra, '#f7d14a'); }
      else if (t === 1) perro(c, v, k, a, e.jugadores[a]); else if (t === 3) valla(c, a);
      else { c.fillStyle = 'rgba(35,48,26,.28)'; c.beginPath(); c.ellipse(a.x + 8, a.y + 34, a.r + 12, 34, 0, 0, TAU); c.fill(); caja(c, a.x - a.r - 4, a.y - a.r - 6, a.r * 2 + 8, a.r * 2 - 4, 38); c.fillStyle = '#d9a441'; c.fill(); linea(c, 7); circ(c, a.x - 14, a.y - 8, a.r - 8); c.fillStyle = '#f0c869'; c.fill(); linea(c, 6); c.beginPath(); for (let q = 0; q < 18; q += 0.3) c.lineTo(a.x - 14 + Math.cos(q) * q * 2.5, a.y - 8 + Math.sin(q) * q * 2.5); linea(c, 5, '#b07a2c'); }
    }
    if (!v.demo) for (const id in e.jugadores) { const j = e.jugadores[id]; k.etiqueta(c, j.x, j.y + 48, id, { tam: 22, color: CREMA, borde: EQ[j.eq] }); }
    for (const q of [0, 1]) { const x = q ? W - CA / 2 : CA / 2, s = 1 + letrero[q] * 0.12; c.save(); c.translate(x, Y0 - 52); c.scale(s, s); caja(c, -150, -42, 300, 84, 18); c.fillStyle = EQ[q]; c.fill(); linea(c, 8); cartel(c, `${mio === q ? 'Tu corral' : mio === undefined ? (q ? 'Azules' : 'Rojos') : 'Rivales'}  ${e.cuenta[q]}`, 0, 3, 42, k.letra, CREMA); c.restore(); }
    if (corren > 45 && v.t > bee) { bee = v.t + 0.35 + Math.random() * 0.4; balido(k, 0.35); }
  },
  alEvento({ t, d }, v, k) {
    const mio = d.id === v.yo;
    if (t === 'guau') { for (const [q, f] of [[0, 1], [0.13, 1.15]]) k.sonar((s, n, m, { nota, soplo }) => { nota(s, n + q, { de: 520 * f, a: 170 * f, dur: 0.12, vol: 0.5, onda: 'sawtooth' }); soplo(s, n + q, { de: 1500, a: 500, dur: 0.1, vol: 0.6 }); }, { x: d.x, tono: 1, vol: mio || v.demo ? 1 : 0.6 }); balido(k, 0.5, d.x); k.sacudir(mio ? 0.45 : 0.18); for (const a of [150, 230, LADRA]) k.anillo({ x: d.x, y: d.y, color: CREMA, de: 30, a, grosor: 14, vida: 0.25 + a / 1000 }); k.rotulo({ x: d.x, y: d.y - 74, texto: d.n > 45 ? '¡GUAUUU!' : '¡Guau!', color: CREMA, borde: k.color(d.id), tam: d.n > 45 ? 78 : 56, vida: 0.7, giro: -0.1 }); }
    else if (t === 'rueda') { k.sonar('golpe', { x: d.x, tono: 1.4 }); k.estallido({ x: d.x, y: d.y, n: 14, color: ['#f7d14a', '#fff'], forma: 'estrella', tam: 15, vel: 460 }); if (mio) k.sacudir(0.6); }
    else if (t === 'entra') { letrero[d.q] = 1; k.sonar('gota', { x: d.x, tono: 0.9 + Math.random() * 0.5, vol: 0.5 }); k.estallido({ x: d.x, y: d.y, n: 3, color: ['#fff', '#f6dd94'], forma: 'humo', tam: 9, vel: 130, vida: 0.4 }); }
    else if (t === 'sale') k.sonar('no', { x: d.x, vol: 0.25, tono: 2 });
    else if (t === 'negra') { letrero[d.q] = 1; if (d.z >= 0) { k.sonar('moneda', { x: d.x }); k.sonar('campana', { x: d.x, tono: 1.8 }); k.estallido({ x: d.x, y: d.y, n: 26, color: ['#f7d14a', '#fff', EQ[d.q]], forma: 'estrella', tam: 15, vel: 520 }); k.rotulo({ x: limita(d.x, 260, W - 260), y: d.y - 90, texto: '¡Oveja negra! +15', color: '#f7d14a', borde: TINTA, tam: 60, vida: 1.4 }); k.sacudir(0.3); } else k.sonar('caida', { x: d.x, vol: 0.6 }); }
  },
};
function balido(k, vol, x) { const f = 380 + Math.random() * 260; k.sonar((s, n, m, { nota }) => { for (let i = 0; i < 7; i++) nota(s, n + i * 0.05, { de: f * (i % 2 ? 1.06 : 0.95), a: f * 0.9, dur: 0.065, vol: 0.13, onda: 'sawtooth' }); }, { vol, ...(x === undefined ? { pan: Math.random() - 0.5 } : { x }) }); }
