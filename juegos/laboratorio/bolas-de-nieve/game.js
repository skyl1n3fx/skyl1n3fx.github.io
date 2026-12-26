// Bolas de nieve: rodar engorda, el más grande se lleva pegado al pequeño y el sol persigue a quien va ganando.
const W = 1900, H = 1080, Q = 50, CW = W / Q, CH = Math.ceil(H / Q), TAU = Math.PI * 2, R0 = 25, MIN = 17, VENTAJA = 1.15, NOCHE = '#1f3a57', SOL = '#f28f3b';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), acota = (v, a, b) => Math.max(a, Math.min(b, v)), suma = (r, area) => Math.sqrt(r * r + area);
const COSAS = { valla: 21, trineo: 24, muñeco: 29, oveja: 26, pino: 40, cabaña: 72 }, tipos = ['valla', 'valla', 'trineo', 'muñeco', 'muñeco', 'oveja', 'oveja', 'oveja', 'pino', 'pino', 'pino', 'pino', 'pino', 'cabaña', 'cabaña'];
const libres = e => Object.keys(e.jugadores).filter(id => !e.jugadores[id].en);

function mover(j, ent, dt) {
  const vel = acota(345 - j.r * 1.15, 190, 330), f = 1 - Math.exp(-dt * (j.suelto > 0 ? 1.3 : acota(6.5 - j.r * 0.03, 3, 6))); j.vx += (ent.x * vel - j.vx) * f; j.vy += (ent.y * vel - j.vy) * f; j.x += j.vx * dt; j.y += j.vy * dt; j.suelto = Math.max(0, j.suelto - dt);
  const m = j.r + 12; if (j.x < m || j.x > W - m) { j.vx *= -0.5; j.x = acota(j.x, m, W - m); } if (j.y < m + 16 || j.y > H - m) { j.vy *= -0.5; j.y = acota(j.y, m + 16, H - m); }
}
function hueco(e, u, r) { let p; for (let i = 0; i < 25; i++) { p = { x: u.entre(90, W - 90), y: u.entre(110, H - 90) }; if (e.cosas.every(c => dist(c, p) > c.r + r + 24) && Object.values(e.jugadores).every(j => dist(j, p) > j.r + r + 90)) break; } return p; }
const libera = (e, id, u) => { const j = e.jugadores[id], g = e.jugadores[j.en], a = u.entre(0, TAU); j.en = null; j.r = j.queda ?? R0; j.inmune = 1.8; j.suelto = 0.35; if (g) { j.x = acota(g.x + Math.cos(a) * (g.r + 45), 60, W - 60); j.y = acota(g.y + Math.sin(a) * (g.r + 45), 70, H - 60); } j.vx = Math.cos(a) * 620; j.vy = Math.sin(a) * 620; u.emitir('sale', { id, x: j.x, y: j.y }); };

const reglas = {
  crear(u) { const e = { jugadores: {}, campo: Array(CW * CH).fill(100), cosas: [], sol: { x: -260, y: -200, r: 150 }, nc: 0 }; for (const k of tipos) e.cosas.push({ id: ++e.nc, k, r: COSAS[k], ...hueco(e, u, COSAS[k]) }); return e; },
  entrar(e, j) { const a = -2.4 + j.i / j.n * TAU, p = { x: W / 2 + Math.cos(a) * 640, y: H / 2 + Math.sin(a) * 360 }; e.cosas = e.cosas.filter(c => dist(c, p) > c.r + 60); e.jugadores[j.id] = { ...p, vx: 0, vy: 0, r: R0, en: null, t: 0, rec: 0, inmune: 0, suelto: 0, choque: 0, pega: [], comidos: 0 }; },
  salir(e, id) { delete e.jugadores[id]; for (const o in e.jugadores) if (e.jugadores[o].en === id) e.jugadores[o].en = null; },
  tick(e, dt, ent, u) {
    const S = e.sol, F = libres(e).sort((a, b) => e.jugadores[b].r - e.jugadores[a].r), L = e.jugadores[F[0]], av = 1 - e.reloj / 75;
    if (L) { const d = dist(S, L) || 1, v = 75 + 75 * av; if (d > 8) { S.x += (L.x - S.x) / d * v * dt; S.y += (L.y - S.y) / d * v * dt; } } S.r = 150 + 110 * av;
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const i = y * CW + x; if (Math.hypot(x * Q + 25 - S.x, y * Q + 25 - S.y) < S.r) e.campo[i] = Math.max(0, e.campo[i] - 160 * dt); else if (e.campo[i] < 100) e.campo[i] += 6 * dt; }
    for (const id in e.jugadores) {
      const j = e.jugadores[id], m = ent[id]; if (!m) continue; for (const c of ['rec', 'inmune', 'choque']) j[c] = Math.max(0, j[c] - dt);
      if (j.en) { const g = e.jugadores[j.en]; if (g) { j.x = g.x; j.y = g.y; } j.t -= dt; if (m.pulso.a) { j.t -= 0.22; u.emitir('patalea', { id, x: j.x, y: j.y }); } if (j.t <= 0 || !g) libera(e, id, u); continue; }
      mover(j, m, dt); const v = Math.hypot(j.vx, j.vy);
      if (m.pulso.a && j.rec <= 0) { j.rec = 1.25; const l = Math.hypot(m.x, m.y), dx = l > 0.2 ? m.x / l : j.vx / (v || 1), dy = l > 0.2 ? m.y / l : j.vy / (v || 1), q = Math.max(MIN, j.r * 0.91), a = j.r * j.r - q * q; j.r = q; j.vx = dx * 690; j.vy = dy * 690; j.suelto = 0.3; if (a > 60) e.cosas.push({ id: ++e.nc, k: 'nieve', r: 9 + q * 0.12, a: a * 0.7, t: 6, x: acota(j.x - dx * (q + 34), 20, W - 20), y: acota(j.y - dy * (q + 34), 40, H - 20) }); u.emitir('suelta', { id, x: j.x, y: j.y, a: Math.atan2(dy, dx) }); }
      // Engorda con la nieve que pisa
      const w = Math.max(28, j.r * 0.85), x0 = Math.max(0, Math.floor((j.x - w) / Q)), x1 = Math.min(CW - 1, Math.floor((j.x + w) / Q)), y0 = Math.max(0, Math.floor((j.y - w) / Q)), y1 = Math.min(CH - 1, Math.floor((j.y + w) / Q)); let come = 0;
      if (v > 40) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (Math.hypot(x * Q + 25 - j.x, y * Q + 25 - j.y) < w) { const i = y * CW + x, q = Math.min(e.campo[i], 900 * dt); e.campo[i] -= q; come += q; }
      j.r = suma(j.r, come * 0.25);
      if (dist(j, S) < S.r) { j.r = Math.max(MIN, j.r - (3 + j.r * 0.15) * dt); j.sol = true; } else j.sol = false;
      for (const c of e.cosas) {
        const d = dist(j, c) || 1; if (d > j.r + c.r * 0.8) continue;
        if (j.r >= c.r * 0.95) { c.fuera = true; j.r = suma(j.r, c.a ?? c.r * c.r * 0.42); if (c.k !== 'nieve') { j.pega.push(c.k); if (j.pega.length > 9) j.pega.shift(); } u.emitir('traga', { id, k: c.k, x: c.x, y: c.y, r: c.r }); }
        else { const nx = (j.x - c.x) / d, ny = (j.y - c.y) / d, vn = j.vx * nx + j.vy * ny; j.x = c.x + nx * (j.r + c.r * 0.8); j.y = c.y + ny * (j.r + c.r * 0.8); if (vn < 0) { j.vx -= nx * vn * 1.6; j.vy -= ny * vn * 1.6; if (vn < -130) u.emitir('topa', { x: c.x + nx * c.r, y: c.y + ny * c.r }); } }
      }
      e.cosas = e.cosas.filter(c => !c.fuera && !(c.t !== undefined && (c.t -= dt) <= 0));
    }
    if (e.cosas.filter(c => c.k !== 'nieve').length < 13 && u.rng() < dt * 0.45) { const k = u.elige(tipos), p = hueco(e, u, COSAS[k]); e.cosas.push({ id: ++e.nc, k, r: COSAS[k], ...p }); }
    const V = libres(e);
    for (let p = 0; p < V.length; p++) for (let q = p + 1; q < V.length; q++) {
      let g = V[p], c = V[q]; if (e.jugadores[g].r < e.jugadores[c].r) [g, c] = [c, g]; const G = e.jugadores[g], C = e.jugadores[c]; if (G.en || C.en) continue; const d = dist(G, C) || 1; if (d > G.r + C.r) continue;
      if (G.r > C.r * VENTAJA && C.inmune <= 0) { if (d > G.r + C.r * 0.45) continue; G.r = suma(G.r, C.r * C.r * 0.55); G.comidos++; C.en = g; C.t = 2.8; C.queda = Math.max(R0, C.r * 0.62); C.pega = []; C.vx = C.vy = 0; u.emitir('atrapa', { g, c, x: C.x, y: C.y, r: C.r }); for (const o in e.jugadores) if (e.jugadores[o].en === c) libera(e, o, u); continue; }
      const nx = (C.x - G.x) / d, ny = (C.y - G.y) / d, h = (G.r + C.r - d) / 2; G.x -= nx * h; G.y -= ny * h; C.x += nx * h; C.y += ny * h; const k = (G.vx - C.vx) * nx + (G.vy - C.vy) * ny;
      if (k > 0) { G.vx -= nx * k; G.vy -= ny * k; C.vx += nx * k * 1.1; C.vy += ny * k * 1.1; if (k > 120 && G.choque <= 0 && C.choque <= 0) { G.choque = C.choque = 0.5; G.suelto = C.suelto = 0.25; G.r = Math.max(MIN, G.r * 0.97); C.r = Math.max(MIN, C.r * 0.97); u.emitir('choca', { x: G.x + nx * G.r, y: G.y + ny * G.r, f: k }); } }
    }
  },
  resultado(e) { if (e.reloj > 0) return null; const p = {}; for (const id in e.jugadores) p[id] = Math.round(e.jugadores[id].en ? 0 : e.jugadores[id].r * 4); return { puntos: p }; },
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id]; m.t = (m.t ?? 0) - dt; if (m.t > 0 && m.e) { m.e.a = false; return m.e; } m.t = u.entre(0.1, 0.24); m.e = { x: 0, y: 0, a: false }; if (!j) return m.e; if (j.en) { m.e.a = u.rng() < 0.6; return m.e; }
    let x = 0, y = 0, presa = null, dp = 1e9; const S = e.sol, ds = dist(j, S) || 1;
    for (const o of libres(e)) { if (o === id) continue; const q = e.jugadores[o], d = dist(j, q) - j.r - q.r; if (q.r > j.r * 1.1 && d < 210) { const f = (230 - d) / 90; x += (j.x - q.x) / (d + 60) * f; y += (j.y - q.y) / (d + 60) * f; if (d < 75 && j.rec <= 0 && u.rng() < 0.3) m.e.a = true; } else if (j.r > q.r * 1.2 && !(q.inmune > 0.3) && d < 330 && d < dp && dist(q, S) > S.r) { dp = d; presa = q; } }
    if (ds < S.r + 70) { const f = ds < S.r ? 2.4 : 1.2; x += (j.x - S.x) / ds * f; y += (j.y - S.y) / ds * f; }
    if (Math.hypot(x, y) < 0.5 && presa) { const k = 0.3, X = presa.x + presa.vx * k - j.x, Y = presa.y + presa.vy * k - j.y, l = Math.hypot(X, Y) || 1; x += X / l * 1.4; y += Y / l * 1.4; m.e.a = dp < 130 && j.rec <= 0 && j.r * 0.91 > presa.r * 1.17 && u.rng() < 0.4; }
    else { // busca nieve virgen y cosas que quepan
      let mejor = -1e9, A = 0; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + u.entre(-0.2, 0.2); let s = Math.cos(a - (m.a ?? 0)) * 60; for (const l of [60, 120, 190, 270]) { const X = j.x + Math.cos(a) * (l + j.r * 0.5), Y = j.y + Math.sin(a) * (l + j.r * 0.5); if (X < 30 || Y < 40 || X > W - 30 || Y > H - 30) { s -= 90; continue; } s += e.campo[Math.floor(Y / Q) * CW + Math.floor(X / Q)] ?? 0; if (Math.hypot(X - S.x, Y - S.y) < S.r + 30) s -= 130; for (const c of e.cosas) if (Math.hypot(X - c.x, Y - c.y) < c.r + 25) s += j.r > c.r ? c.r * 5 : -110; } if (s > mejor) { mejor = s; A = a; } } m.a = A; x += Math.cos(A) * 0.8; y += Math.sin(A) * 0.8;
    }
    if (j.x < 130) x += 0.8; if (j.x > W - 130) x -= 0.8; if (j.y < 130) y += 0.8; if (j.y > H - 130) y -= 0.8; const l = Math.hypot(x, y) || 1; m.e.x = x / l; m.e.y = y / l; return m.e;
  },
  // El mapa de nieve exacto solo lo necesita el árbitro; cada pantalla pinta sus surcos
  instantanea: e => ({ ...e, campo: undefined }), restaurar: e => ({ ...e, campo: Array(CW * CH).fill(60) }),
};

// ---------------------------------------------------------------- dibujo: recortes de papel, prado debajo de la nieve
let surcos = null, sc = null, ant = {}, giros = {}, regen = 75, charcos = 0;
const circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); }, tri = (c, ...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
const dado = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function prado(c) {
  const z = dado(11); c.fillStyle = '#5fae57'; c.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { c.fillStyle = z() < 0.5 ? '#6dbb5f' : '#54a050'; c.beginPath(); c.ellipse(z() * W, z() * H, 60 + z() * 110, 26 + z() * 40, z() * 3, 0, TAU); c.fill(); }
  c.strokeStyle = '#3f8748'; c.lineWidth = 4; c.lineCap = 'round'; for (let i = 0; i < 520; i++) { const x = z() * W, y = z() * H; c.beginPath(); c.moveTo(x - 7, y - 11); c.lineTo(x, y); c.lineTo(x + 6, y - 13); c.stroke(); }
  for (let i = 0; i < 420; i++) { const x = z() * W, y = z() * H, col = ['#fff3c9', '#ff9d5c', '#f6d04d', '#f7a8b8'][Math.floor(z() * 4)]; c.fillStyle = col; for (let k = 0; k < 5; k++) { circ(c, x + Math.cos(k * TAU / 5) * 6, y + Math.sin(k * TAU / 5) * 6, 4.6); c.fill(); } c.fillStyle = '#c25a1e'; circ(c, x, y, 3.4); c.fill(); }
}
function manto(c) {
  const z = dado(5); c.fillStyle = '#eef7fb'; c.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { const x = z() * W, y = z() * H, a = 70 + z() * 150; c.fillStyle = '#dceef6'; c.beginPath(); c.ellipse(x, y, a, a * 0.2, -0.12, 0, TAU); c.fill(); c.fillStyle = '#f8fcfe'; c.beginPath(); c.ellipse(x - 6, y - 9, a * 0.96, a * 0.19, -0.12, 0, TAU); c.fill(); }
  c.fillStyle = '#c4dfec'; for (let i = 0; i < 500; i++) { circ(c, z() * W, z() * H, 1.5 + z() * 2.4); c.fill(); }
}
function pintaSurcos(v, k) {
  const m = k.capa('manto', W, H, manto); if (!surcos) { surcos = document.createElement('canvas'); surcos.width = W / 2; surcos.height = H / 2; sc = surcos.getContext('2d'); sc.setTransform(0.5, 0, 0, 0.5, 0, 0); sc.drawImage(m, 0, 0, W, H); }
  for (; regen - v.e.reloj > 0.4; regen -= 0.4) { sc.globalAlpha = 0.065; sc.drawImage(m, 0, 0, W, H); sc.globalAlpha = 1; } // vuelve a nevar poco a poco
  const S = v.e.sol; sc.globalCompositeOperation = 'destination-out'; sc.globalAlpha = Math.min(1, v.dt * 2.4); circ(sc, S.x, S.y, S.r * 0.93); sc.fill(); sc.globalAlpha = 1; sc.globalCompositeOperation = 'source-over'; sc.lineCap = 'round';
  const l = []; for (const id in v.e.jugadores) { const j = v.e.jugadores[id], p = ant[id]; ant[id] = j.en ? null : { x: j.x, y: j.y }; if (j.en || !p || Math.hypot(j.x - p.x, j.y - p.y) > 150) continue; l.push([p.x, p.y + j.r * 0.5, j.x, j.y + j.r * 0.5, j.r * 1.5]); }
  sc.globalCompositeOperation = 'source-atop'; for (const [a, b, x, y, w] of l) { sc.strokeStyle = 'rgba(126,176,205,.5)'; sc.lineWidth = w + 18; sc.beginPath(); sc.moveTo(a, b); sc.lineTo(x, y); sc.stroke(); } sc.globalCompositeOperation = 'destination-out'; sc.strokeStyle = '#000'; for (const [a, b, x, y, w] of l) { sc.lineWidth = w; sc.beginPath(); sc.moveTo(a, b); sc.lineTo(x, y); sc.stroke(); } sc.globalCompositeOperation = 'source-over';
}
// Cada cosa se dibuja de pie, con la base en 0,0
const DIBUJA = {
  pino(c) { c.fillStyle = '#7a4b2c'; c.fillRect(-7, -14, 14, 18); for (const [y, w, h] of [[-8, 38, 40], [-32, 31, 36], [-54, 22, 32]]) { c.fillStyle = '#1f6a55'; tri(c, -w, y, w, y, 0, y - h); c.fillStyle = '#2c8566'; tri(c, -w, y, -4, y, 0, y - h); c.fillStyle = '#fff'; tri(c, -w * 0.42, y - h * 0.56, w * 0.42, y - h * 0.56, 0, y - h - 2); } },
  muñeco(c) { c.fillStyle = '#fff'; circ(c, 0, -16, 23); c.fill(); circ(c, 0, -48, 16); c.fill(); c.fillStyle = '#cfe3ee'; c.beginPath(); c.arc(0, -16, 23, 0, 1.8); c.fill(); c.fillStyle = NOCHE; c.fillRect(-13, -72, 26, 14); c.fillRect(-19, -60, 38, 5); for (const x of [-6, 6]) { circ(c, x, -51, 2.6); c.fill(); } c.fillStyle = SOL; tri(c, 0, -48, 0, -42, 19, -43); c.fillStyle = '#c8364b'; c.fillRect(-14, -36, 28, 7); c.fillRect(5, -34, 8, 20); },
  oveja(c) { c.fillStyle = NOCHE; for (const x of [-14, -5, 8, 16]) c.fillRect(x, -10, 5, 13); c.fillStyle = '#fff8ea'; for (const [x, y, r] of [[-14, -20, 12], [0, -26, 14], [14, -20, 12], [0, -16, 14]]) { circ(c, x, y, r); c.fill(); } c.fillStyle = NOCHE; c.beginPath(); c.ellipse(25, -26, 9, 11, 0.3, 0, TAU); c.fill(); c.fillStyle = '#fff'; circ(c, 27, -28, 2.6); c.fill(); },
  valla(c) { c.fillStyle = '#a5673a'; for (const x of [-24, -5, 14]) { c.fillRect(x, -34, 10, 37); tri(c, x, -33, x + 10, -33, x + 5, -42); } c.fillStyle = '#84502c'; c.fillRect(-30, -28, 60, 6); c.fillRect(-30, -13, 60, 6); c.fillStyle = '#fff'; c.fillRect(-30, -31, 60, 4); },
  trineo(c) { c.strokeStyle = NOCHE; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-28, 0); c.lineTo(22, 0); c.quadraticCurveTo(34, -2, 31, -14); c.stroke(); c.fillStyle = '#c8364b'; c.fillRect(-28, -17, 54, 9); c.fillStyle = '#ffd37a'; c.fillRect(-20, -34, 24, 17); c.fillStyle = SOL; c.fillRect(-10, -34, 5, 17); },
  cabaña(c) { c.fillStyle = '#8f5330'; c.fillRect(-56, -56, 112, 60); c.fillStyle = '#7a4527'; for (let y = -44; y < 0; y += 15) c.fillRect(-56, y, 112, 4); c.fillStyle = '#ffce5c'; c.fillRect(-42, -40, 24, 22); c.fillStyle = NOCHE; c.fillRect(8, -44, 28, 48); c.fillRect(-32, -40, 4, 22); c.fillStyle = '#b8432f'; c.fillRect(24, -112, 17, 36); c.fillStyle = '#fff'; tri(c, -74, -50, 74, -50, 0, -108); c.fillStyle = '#d3e7f1'; tri(c, 0, -108, 74, -50, 30, -50); c.fillStyle = '#fff'; c.fillRect(21, -118, 23, 9); },
  nieve(c) { c.fillStyle = '#fff'; for (const [x, y, r] of [[-9, -6, 9], [7, -7, 10], [0, -13, 9]]) { circ(c, x, y, r); c.fill(); } },
};
const sombra = (c, x, y, w, h = w * 0.36) => { c.fillStyle = 'rgba(31,58,87,.26)'; c.beginPath(); c.ellipse(x + w * 0.25, y + 3, w * 1.12, h, 0, 0, TAU); c.fill(); };
// Puntos fijos sobre la esfera: al rodar giran de verdad
const PUNTOS = Array.from({ length: 26 }, (_, i) => { const y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
function rueda(id, dx, dy, r) { const M = (giros[id] ??= [1, 0, 0, 0, 1, 0, 0, 0, 1]), d = Math.hypot(dx, dy); if (d < 0.01 || d > 150) return M; const a = d / r, ux = -dy / d, uy = dx / d, C = Math.cos(a), S = Math.sin(a), t = 1 - C, R = [t * ux * ux + C, t * ux * uy, S * uy, t * ux * uy, t * uy * uy + C, -S * ux, -S * uy, S * ux, C], N = []; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) N[i * 3 + k] = R[i * 3] * M[k] + R[i * 3 + 1] * M[3 + k] + R[i * 3 + 2] * M[6 + k]; giros[id] = N; return N; }
const lleva = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2], M[3] * p[0] + M[4] * p[1] + M[5] * p[2], M[6] * p[0] + M[7] * p[1] + M[8] * p[2]];
function bicho(c, col, t, corre, mira, susto) { // el que empuja: gorro y abrigo de su color
  const p = Math.sin(t * 16) * 5 * corre; c.fillStyle = NOCHE; c.beginPath(); c.ellipse(-6 + p, 0, 7, 4.5, 0, 0, TAU); c.ellipse(7 - p, 0, 7, 4.5, 0, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(-15, -2); c.quadraticCurveTo(-15, -29, 0, -29); c.quadraticCurveTo(15, -29, 15, -2); c.closePath(); c.fill();
  if (susto) { c.strokeStyle = col; c.lineWidth = 7; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 11, -18); c.lineTo(s * 24, -32 + Math.sin(t * 25 + s) * 7); c.stroke(); } }
  c.fillStyle = '#ffe2c4'; circ(c, mira * 3, -32, 13); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(mira * 1.5, -35, 14.5, Math.PI, 0); c.fill(); c.fillStyle = '#fff'; c.fillRect(mira * 1.5 - 16, -38, 32, 6.5); circ(c, mira * -6, -51, 6); c.fill(); c.fillStyle = NOCHE; for (const s of [-5, 5]) { circ(c, mira * 6 + s, -30, susto ? 3.4 : 2.3); c.fill(); } if (susto) { circ(c, mira * 6, -23.5, 3.2); c.fill(); }
}
function bola(c, v, k, id, j, e) {
  const p = giros['p' + id] || j, dx = j.x - p.x, dy = j.y - p.y; giros['p' + id] = { x: j.x, y: j.y }; const r = j.r, M = rueda(id, dx, dy, r), col = k.color(id), yo = id === v.yo, vel = Math.hypot(j.vx, j.vy);
  sombra(c, j.x, j.y + r * 0.86, r); if (yo) { c.strokeStyle = SOL; c.lineWidth = 6; c.setLineDash([16, 12]); c.lineDashOffset = -v.t * 30; c.beginPath(); c.ellipse(j.x, j.y + r * 0.62, r * 1.3 + 9, r * 0.72 + 8, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
  const cosas = j.pega.map((q, i) => ({ q, p: lleva(M, PUNTOS[(i * 7 + 3) % 26]) })); for (const o in e.jugadores) if (e.jugadores[o].en === id) cosas.push({ o, p: lleva(M, PUNTOS[(parseInt(o.slice(1)) * 5) % 26]) }); cosas.sort((a, b) => a.p[2] - b.p[2]);
  const pega = q => { const a = Math.atan2(q.p[1], q.p[0]) + Math.PI / 2, f = Math.hypot(q.p[0], q.p[1]); c.save(); c.translate(j.x + q.p[0] * r * 0.94, j.y + q.p[1] * r * 0.94); c.rotate(a); if (q.o) { const s = 1.15; c.scale(s, s * (0.55 + 0.45 * f)); bicho(c, k.color(q.o), v.t, 1, 1, true); } else { const s = Math.min(0.85, r / COSAS[q.q] * 0.62); c.scale(s, s * (0.35 + 0.65 * f)); DIBUJA[q.q](c); } c.restore(); };
  for (const q of cosas) if (q.p[2] < 0) pega(q);
  circ(c, j.x, j.y, r); c.fillStyle = j.sol ? '#fff1d6' : '#fff'; c.fill(); c.save(); c.clip(); c.fillStyle = j.sol ? '#f7cf9c' : '#c3dcea'; c.beginPath(); c.arc(j.x, j.y, r * 1.4, 0, TAU); c.arc(j.x - r * 0.25, j.y - r * 0.28, r * 1.06, 0, TAU, true); c.fill();
  c.fillStyle = j.sol ? '#f2bd80' : '#a9cce0'; for (const q of PUNTOS) { const w = lleva(M, q); if (w[2] < 0.05) continue; c.beginPath(); c.ellipse(j.x + w[0] * r * 0.95, j.y + w[1] * r * 0.95, r * 0.1, r * 0.1 * (0.25 + w[2] * 0.75), Math.atan2(w[1], w[0]) + Math.PI / 2, 0, TAU); c.fill(); }
  c.strokeStyle = col; c.lineWidth = Math.max(5, r * 0.13); circ(c, j.x, j.y, r - c.lineWidth * 0.4); c.globalAlpha = 0.85; c.stroke(); c.globalAlpha = 1; c.restore(); for (const q of cosas) if (q.p[2] >= 0) pega(q);
  c.save(); c.translate(j.x, j.y - r + 4); const s = 1.05 + r * 0.004; c.scale(s, s); if (j.inmune > 0 && Math.sin(v.t * 30) > 0) c.globalAlpha = 0.45; bicho(c, col, v.t, Math.min(1, vel / 150), j.vx >= 0 ? 1 : -1, j.sol); c.restore();
  if (!v.demo) k.etiqueta(c, j.x, j.y + r + 22, id, { tam: 23, color: NOCHE, borde: '#fff' });
}
function sol(c, v) {
  const S = v.e.sol, g = c.createRadialGradient(S.x, S.y, S.r * 0.3, S.x, S.y, S.r); g.addColorStop(0, 'rgba(255,232,130,.8)'); g.addColorStop(0.8, 'rgba(255,206,84,.62)'); g.addColorStop(1, 'rgba(255,170,60,.5)'); c.fillStyle = g; circ(c, S.x, S.y, S.r); c.fill();
  c.strokeStyle = '#fff0b8'; c.lineWidth = 7; circ(c, S.x, S.y, S.r); c.stroke(); c.fillStyle = SOL; for (let i = 0; i < 18; i++) { const a = i * TAU / 18 + v.t * 0.25, l = i % 2 ? 26 : 42; c.save(); c.translate(S.x, S.y); c.rotate(a); tri(c, S.r + 9, -13, S.r + 9, 13, S.r + 9 + l, 0); c.restore(); }
}

export default {
  id: 'bolas-de-nieve', titulo: 'Bolas de nieve', frase: 'Rueda para crecer y arrolla a los más pequeños. El sol persigue a la bola más grande.', min: 2, max: 8, plazas: 6, duracion: 75, letra: 'Bagel Fat One', borde: 'onda',
  colores: { fondo: '#9fcbe0', panel: '#f6fbfd', tinta: NOCHE, acento: SOL, sobre: NOCHE, jugadores: ['#e23d3d', '#1f6fd0', '#f0a010', '#7a3fb0', '#15907a', '#e85f9c', '#8a5a32', '#4a5a6a'] },
  mundo: { w: W, h: H }, demo: 26, controles: { palanca: true, botones: [{ id: 'a', texto: 'Impulso', ayuda: 'Impulso: gastas nieve', teclas: ['Space'], raton: 0 }], texto: { palanca: 'Rodar' } },
  camara(v) { const j = v.e.jugadores[v.yo]; if (!v.vertical || !j || v.fase === 'fin') return null; return { x: acota(j.x, 370, W - 370), y: H / 2, ancho: 760, alto: H }; },
  reglas, interpolar: { jugadores: ['x', 'y', 'r'] }, predecir(j, ent, dt) { if (!j.en) mover(j, ent, dt); },
  marcador: (e, id) => { const j = e.jugadores[id]; return j ? { puntos: j.en ? 0 : Math.round(j.r * 4), fuera: !!j.en } : {}; }, puntosTexto: p => (p ? `${p} cm` : 'pegado a otra bola'), recarga: (e, id) => ({ a: (e.jugadores[id]?.rec ?? 0) / 1.25 }),
  alEmpezar(v) { surcos = null; regen = v.e?.reloj ?? 75; ant = {}; giros = {}; },
  dibujar(c, v, k) {
    const { e } = v; c.fillStyle = 'rgba(31,58,87,.35)'; c.fillRect(8, 16, W, H); c.drawImage(k.capa('prado', W, H, prado), 0, 0, W, H); pintaSurcos(v, k); c.drawImage(surcos, 0, 0, W, H); sol(c, v);
    // orilla de nieve amontonada
    c.fillStyle = '#fff'; const z = dado(3); for (const [n, f] of [[40, i => [i * W / 39, 4]], [40, i => [i * W / 39, H - 2]], [24, i => [2, i * H / 23]], [24, i => [W - 2, i * H / 23]]]) for (let i = 0; i < n; i++) { const [x, y] = f(i); circ(c, x, y, 22 + z() * 14); c.fill(); }
    const l = [...e.cosas.map(q => ({ y: q.y + q.r * 0.6, q })), ...Object.keys(e.jugadores).filter(id => !e.jugadores[id].en).map(id => ({ y: e.jugadores[id].y + e.jugadores[id].r, id }))].sort((a, b) => a.y - b.y);
    for (const { q, id } of l) { if (id) { bola(c, v, k, id, e.jugadores[id], e); continue; } sombra(c, q.x, q.y + q.r * 0.6, q.r * 0.95); c.save(); c.translate(q.x, q.y + q.r * 0.6); const s = q.k === 'nieve' ? q.r / 12 : 1; c.scale(s, s); DIBUJA[q.k](c); c.restore(); }
    if (v.fase === 'juego') for (const id in e.jugadores) { const j = e.jugadores[id]; if (j.sol && !j.en && Math.random() < v.dt * 22) k.estallido({ x: j.x + (Math.random() - 0.5) * j.r * 1.6, y: j.y + j.r * 0.5, n: 1, color: ['#6fc0e6', '#a8ddf5'], vel: 60, vida: 0.6, tam: 7, grav: 500 }); if (j.sol && id === v.yo && v.t - charcos > 0.28) { charcos = v.t; k.sonar('gota', { x: j.x, tono: 0.8 + Math.random() * 0.5 }); } }
  },
  hud(c, v, k, { w, h }) {
    const j = v.e.jugadores[v.yo]; if (!j || v.fase !== 'juego') return; const t = j.en ? '¡Machaca Impulso para soltarte!' : j.sol ? '¡Te derrites!' : ''; if (!t) return; const s = Math.min(46, w / 15) * (1 + 0.05 * Math.sin(v.t * 14));
    c.font = `${s}px ${k.letra}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = s * 0.28; c.strokeStyle = '#fff'; c.fillStyle = j.en ? NOCHE : '#d0531a'; const y = Math.max(110, h * 0.17); c.strokeText(t, w / 2, y); c.fillText(t, w / 2, y);
  },
  alEvento({ t, d }, v, k) {
    const yo = [d.id, d.g, d.c].includes(v.yo), NIEVE = ['#fff', '#dceef6', '#bfe0ee'];
    if (t === 'atrapa') { const m = d.c === v.yo; k.sonar('chof', { x: d.x, tono: 0.8 }); k.sonar('golpe', { x: d.x, tono: 0.7 }); k.estallido({ x: d.x, y: d.y, n: 34, color: NIEVE, vel: 620, vida: 0.8, tam: 16, grav: 500 }); k.anillo({ x: d.x, y: d.y, color: k.color(d.g), a: 90 + d.r * 2.4, grosor: 20 }); k.sacudir(yo ? 0.75 : 0.25); if (yo) k.acercar(0.05); if (yo || v.demo || d.r > 45) k.rotulo({ x: d.x, y: d.y - 90, texto: m ? '¡Te arrolló!' : d.g === v.yo ? `¡${k.nombre(d.c)} a bordo!` : '¡Arrollado!', color: m ? '#d0531a' : NOCHE, borde: '#fff', tam: yo ? 58 : 40, vida: 1.1 }); }
    else if (t === 'traga') { const g = d.r / 40; k.sonar(d.k === 'nieve' ? 'paso' : 'chof', { x: d.x, tono: 1.5 - g * 0.5, vol: 0.4 + g * 0.4 }); if (d.k !== 'nieve') { k.sonar('roto', { x: d.x, tono: 0.5, vol: 0.25 }); k.estallido({ x: d.x, y: d.y, n: 8 + d.r * 0.25, color: [...NIEVE, '#a5673a', '#2c8566'], vel: 380, vida: 0.6, tam: 11, grav: 500 }); if (yo) k.sacudir(0.15 + g * 0.2); if (d.k === 'cabaña') k.rotulo({ x: d.x, y: d.y - 110, texto: '¡Con casa y todo!', color: NOCHE, borde: '#fff', tam: 46 }); } }
    else if (t === 'choca') { k.sonar('empuje', { x: d.x }); k.sonar('chof', { x: d.x, vol: 0.4 }); k.estallido({ x: d.x, y: d.y, n: 18, color: NIEVE, vel: 460, vida: 0.5, tam: 13, grav: 300 }); k.sacudir(0.2); }
    else if (t === 'topa') { k.sonar('empuje', { x: d.x, vol: 0.5, tono: 1.3 }); k.estallido({ x: d.x, y: d.y, n: 7, color: NIEVE, vel: 260, tam: 9 }); }
    else if (t === 'suelta') { k.sonar('zas', { x: d.x, tono: 0.7 }); k.estallido({ x: d.x, y: d.y, n: 16, color: NIEVE, vel: 520, vida: 0.5, tam: 15, rumbo: d.a + Math.PI, abanico: 1.1 }); }
    else if (t === 'sale') { k.sonar('salto', { x: d.x, tono: 1.3 }); k.estallido({ x: d.x, y: d.y, n: 16, color: NIEVE, vel: 420, tam: 13 }); k.anillo({ x: d.x, y: d.y, color: '#fff', a: 100 }); if (yo) k.rotulo({ x: d.x, y: d.y - 70, texto: '¡Libre!', color: NOCHE, borde: '#fff', tam: 52 }); }
    else if (t === 'patalea') { k.sonar('gota', { x: d.x, tono: 1.4, vol: yo ? 1 : 0.4 }); if (yo) { k.sacudir(0.14); k.estallido({ x: d.x, y: d.y, n: 5, color: NIEVE, vel: 380, tam: 10 }); } }
  },
};
