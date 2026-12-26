// Hockey lunar: dos equipos, un disco que flota, un gancho para robarlo y porterías voladoras.
const W = 1700, H = 950, R = 34, RD = 27, HH = 108, FONDO = 88, ALCANCE = 470, META = 5, DUR = 90, TAU = Math.PI * 2, TINTA = '#24262e', HUESO = '#ece6d8', EQ = ['#f26430', '#2a55a8'], EQ2 = ['#ffb48f', '#9cc0ff'];
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
// Suelo: un cuenco con ondulaciones
const suelo = x => 838 - 150 * Math.abs((x - 850) / 850) ** 5 + Math.cos((x - 850) * 0.0125) * 17, normal = x => { const d = (suelo(x + 4) - suelo(x - 4)) / 8, l = Math.hypot(d, 1); return [d / l, -1 / l]; };
function limites(o, r, bote) {
  let g = 0; if (o.x < r + 20) { o.x = r + 20; if (o.vx < 0) { g = -o.vx; o.vx *= -bote; } } if (o.x > W - r - 20) { o.x = W - r - 20; if (o.vx > 0) { g = o.vx; o.vx *= -bote; } } if (o.y < r + 26) { o.y = r + 26; if (o.vy < 0) { g = -o.vy; o.vy *= -bote; } }
  const s = suelo(o.x) - r; if (o.y > s) { o.y = s; const [nx, ny] = normal(o.x), v = o.vx * nx + o.vy * ny; if (v < 0) { g = -v; o.vx -= nx * v * (1 + bote); o.vy -= ny * v * (1 + bote); } o.pie = 0.12; } return g;
}
function mover(j, x, y, dt) {
  for (const c of ['rec', 'mareo', 'pie', 'garra']) j[c] = Math.max(0, j[c] - dt); const m = j.mareo > 0 ? 0.15 : 1; j.empuje = y < -0.2 && m === 1;
  if (j.pie > 0 && y < -0.3 && m === 1) { j.vy = Math.min(j.vy, -330); j.pie = 0; }
  j.vx += x * 1250 * m * dt; j.vy += (420 + (y < 0 ? y * 1330 : y * 800) * m) * dt; if (j.ge === 3) { const d = Math.hypot(j.gx - j.x, j.gy - j.y) || 1; if (d > 60) { j.vx += (j.gx - j.x) / d * 2300 * dt; j.vy += (j.gy - j.y) / d * 2300 * dt; } }
  const v = Math.hypot(j.vx, j.vy), f = Math.exp(-dt * (v > 620 ? 3.2 : 1.7)); j.vx *= f; j.vy *= f; j.x += j.vx * dt; j.y += j.vy * dt; if (Math.abs(x) > 0.2) j.cara = Math.sign(x); limites(j, R, 0.25);
}
// Las porterías suben y bajan cada vez más deprisa y al final se sueltan hacia el centro
function porteria(e, i) { const f = e.fz, a = 190 + Math.min(60, e.t * 1.2), x = 150 + e.suelta * (170 + Math.sin(f * 0.6 + i) * 120); return { x: i ? W - x : x, y: 440 + Math.sin(f + i * Math.PI) * a }; }
const suelta = (j) => { j.ge = 0; j.go = null; };
function apunta(e, j, m) {
  if (m.px !== null && m.px !== undefined) return Math.atan2(m.py - j.y, m.px - j.x); const l = Math.hypot(m.x, m.y); return l > 0.25 ? Math.atan2(m.y, m.x) : null;
}
function saque(e, u) { e.disco.d = { x: W / 2, y: 120, vx: u.entre(-60, 60), vy: 0 }; e.ult = null; for (const id in e.jugadores) if (e.jugadores[id].ge === 2) suelta(e.jugadores[id]); }

const reglas = {
  crear: u => ({ jugadores: {}, disco: { d: { x: W / 2, y: 260, vx: 0, vy: 0 } }, porterias: [{ x: 150, y: 440 }, { x: W - 150, y: 440 }], tantos: [0, 0], fz: u.entre(0, TAU), t: 0, suelta: 0, pausa: 0, ult: null, oro: false }),
  entrar(e, { id, i, n }) { const q = i % 2; e.jugadores[id] = { q, x: q ? W - 420 - (i >> 1) * 130 : 420 + (i >> 1) * 130, y: 640, vx: 0, vy: 0, cara: q ? -1 : 1, rec: 0, mareo: 0, pie: 0, garra: 0, ge: 0, gx: 0, gy: 0, gvx: 0, gvy: 0, gt: 0, go: null, goles: 0, empuje: false }; },
  salir(e, id) { delete e.jugadores[id]; for (const k in e.jugadores) if (e.jugadores[k].go === id) suelta(e.jugadores[k]); },
  tick(e, dt, ent, u) {
    const D = e.disco.d, J = e.jugadores, ids = Object.keys(J); if (Math.floor(e.t * 60) % 2) ids.reverse(); e.t += dt; e.fz += dt * (0.8 + Math.min(1, e.t / 70) * 0.75); const s0 = e.suelta; if (e.t > DUR - 32) e.suelta = Math.min(1, e.suelta + dt * 0.4); if (!s0 && e.suelta) u.emitir('sueltan'); if (!e.oro && e.t >= DUR) { e.oro = true; if (e.tantos[0] === e.tantos[1]) u.emitir('oro'); }
    const P = [porteria(e, 0), porteria(e, 1)], ant = e.porterias; e.porterias = P;
    for (const id of ids) {
      const j = J[id], m = ent[id]; if (!m) continue; mover(j, m.x, m.y, dt); const a = apunta(e, j, m);
      if (m.pulso.b && j.rec <= 0 && j.mareo <= 0) { j.rec = 1.3; const l = Math.hypot(m.x, m.y), z = l > 0.25 ? Math.atan2(m.y, m.x) : a ?? (j.cara > 0 ? 0 : Math.PI); j.vx += Math.cos(z) * 760; j.vy += Math.sin(z) * 760; j.emb = 0.3; u.emitir('embiste', { id, x: j.x, y: j.y, a: z }); }
      j.emb = Math.max(0, (j.emb ?? 0) - dt);
      if (j.mareo > 0) { if (j.ge) suelta(j); continue; }
      if (m.pulso.a && !j.ge && j.garra <= 0) { // el gancho busca el disco si casi apuntas a él
        const t = dist(j, D) / 2300, aD = Math.atan2(D.y + D.vy * t - j.y, D.x + D.vx * t - j.x), z = a === null || Math.abs(dif(a, aD)) < (m.px === null ? 1.1 : 0.32) ? aD : a; j.ge = 1; j.gt = 0; j.gx = j.x; j.gy = j.y; j.gvx = Math.cos(z) * 1750; j.gvy = Math.sin(z) * 1750; u.emitir('gancho', { id, x: j.x, y: j.y });
      }
      if (j.ge) {
        j.gt += dt;
        if (j.ge === 1) {
          j.gx += j.gvx * dt; j.gy += j.gvy * dt; if (Math.hypot(j.gx - D.x, j.gy - D.y) < RD + 24 && e.pausa <= 0) { j.ge = 2; j.gt = 0; e.ult = id; u.emitir('pesca', { id, x: D.x, y: D.y }); }
          else { for (const o of ids) if (o !== id && J[o].q !== j.q && Math.hypot(j.gx - J[o].x, j.gy - J[o].y) < R + 16) { const q = J[o], d = dist(j, q) || 1; q.vx += (j.x - q.x) / d * 560; q.vy += (j.y - q.y) / d * 560 - 90; q.mareo = 0.55; suelta(j); j.garra = 0.5; u.emitir('tiron', { id, o, x: q.x, y: q.y }); break; } }
          if (j.ge === 1 && (j.gx < 22 || j.gx > W - 22 || j.gy < 28 || j.gy > suelo(j.gx))) { j.gx = lim(j.gx, 22, W - 22); j.gy = lim(j.gy, 28, suelo(j.gx)); j.ge = 3; j.gt = 0; u.emitir('clava', { x: j.gx, y: j.gy }); }
          if (j.ge === 1 && dist(j, { x: j.gx, y: j.gy }) > ALCANCE) { suelta(j); j.garra = 0.22; }
        } else if (j.ge === 3) { if (!m.a || j.gt > 1.1) { suelta(j); j.garra = 0.1; } }
        else {
          j.gx = D.x; j.gy = D.y; const d = dist(j, D) || 1, nx = (j.x - D.x) / d, ny = (j.y - D.y) / d;
          if (d > 74) { D.vx += nx * 2600 * dt; D.vy += ny * 2600 * dt; const v = (D.vx - j.vx) * nx + (D.vy - j.vy) * ny; if (v > 620) { D.vx -= nx * (v - 620); D.vy -= ny * (v - 620); } } else { const f = 1 - Math.exp(-dt * 9); D.vx += (j.vx - D.vx) * f; D.vy += (j.vy - D.vy) * f; }
          if (d > ALCANCE + 60) { suelta(j); j.garra = 0.3; u.emitir('rompe', { x: D.x, y: D.y }); }
          else if (!m.a || j.gt > 2.6) { // soltar es tirar: hacia donde apuntas, con algo de ayuda hacia la portería
            const g = P[1 - j.q], aG = Math.atan2(g.y - D.y, g.x - D.x), z = a === null || Math.abs(dif(a, aG)) < (m.px === null ? 0.7 : 0.16) ? aG : a, f = lim(1.25 - d / 330, 0.3, 1); if (!m.a) { D.vx = D.vx * 0.3 + Math.cos(z) * 1080 * f; D.vy = D.vy * 0.3 + Math.sin(z) * 1080 * f - 40; e.ult = id; u.emitir('tiro', { id, x: D.x, y: D.y, a: z, f }); } else u.emitir('rompe', { x: D.x, y: D.y }); suelta(j); j.garra = 0.35;
          }
        }
      }
    }
    // Choques entre personas y con el disco
    for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
      const p = J[ids[a]], q = J[ids[b]], d = dist(p, q) || 1; if (d > R * 2) continue; const nx = (q.x - p.x) / d, ny = (q.y - p.y) / d, h = (R * 2 - d) / 2, v = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny; p.x -= nx * h; p.y -= ny * h; q.x += nx * h; q.y += ny * h; if (v > 0) { p.vx -= nx * v * 0.8; p.vy -= ny * v * 0.8; q.vx += nx * v * 0.8; q.vy += ny * v * 0.8; }
      if (p.q !== q.q && (p.emb > 0 || q.emb > 0)) { const pega = p.emb >= (q.emb ?? 0), t = pega ? q : p, s = pega ? 1 : -1; t.mareo = 0.9; t.vx += nx * 330 * s; t.vy += ny * 330 * s - 120; suelta(t); p.emb = q.emb = 0; u.emitir('choque', { id: ids[pega ? a : b], o: ids[pega ? b : a], x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }); }
    }
    if (e.pausa > 0) { e.pausa -= dt; if (e.pausa <= 0) { saque(e, u); u.emitir('saque', { x: W / 2, y: 120 }); } return; }
    const n = 2, h = dt / n; for (let i = 0; i < n; i++) {
      D.vy += 150 * h; const f = Math.exp(-h * 0.22), v = Math.hypot(D.vx, D.vy); D.vx *= f; D.vy *= f; if (v > 1400) { D.vx *= 1400 / v; D.vy *= 1400 / v; } D.x += D.vx * h; D.y += D.vy * h; const g = limites(D, RD, 0.86); if (g > 170) u.emitir('bota', { x: D.x, y: D.y, f: g });
      for (const id of ids) { const j = J[id], d = dist(j, D) || 1; if (d > R + RD) continue; const nx = (D.x - j.x) / d, ny = (D.y - j.y) / d, v = (D.vx - j.vx) * nx + (D.vy - j.vy) * ny; D.x = j.x + nx * (R + RD); D.y = j.y + ny * (R + RD); if (v < 0) { const k = j.ge === 2 ? 1 : 1.75; D.vx -= nx * v * k; D.vy -= ny * v * k; if (v < -170) u.emitir('para', { x: D.x, y: D.y, f: -v }); e.ult = id; } }
      for (let i = 0; i < 2; i++) {
        const g = P[i], s = i ? -1 : 1, lx = (D.x - g.x) * s, ly = D.y - g.y, vy = (g.y - ant[i].y) / (dt || 1); if (lx < -FONDO - RD || lx > RD + 14 || Math.abs(ly) > HH + RD + 14) continue;
        for (const k of [-1, 1]) { const px = g.x, py = g.y + k * HH, d = Math.hypot(D.x - px, D.y - py) || 1; if (d < RD + 12) { const nx = (D.x - px) / d, ny = (D.y - py) / d, v = D.vx * nx + (D.vy - vy) * ny; D.x = px + nx * (RD + 12); D.y = py + ny * (RD + 12); if (v < 0) { D.vx -= nx * v * 1.8; D.vy -= ny * v * 1.8; if (v < -200) u.emitir('palo', { x: px, y: py }); } } }
        if (lx < -8 && Math.abs(ly) > HH - 6) { const k = Math.sign(ly); D.y = g.y + k * (HH + RD + 1); D.vy = k * Math.max(90, Math.abs(D.vy) * 0.8) + vy; } else if (lx < -FONDO) { D.x = g.x - s * (FONDO + RD + 1); D.vx = -s * Math.abs(D.vx) * 0.8; }
        else if (lx < -14 && Math.abs(ly) <= HH - 6) {
          const q = 1 - i; e.tantos = e.tantos.map((t, z) => t + (z === q)); const de = e.ult && J[e.ult]?.q === q ? e.ult : null; if (de) J[de].goles++; e.pausa = 1.7; for (const id of ids) if (J[id].ge === 2) suelta(J[id]); for (const id of ids) { const o = J[id], d = Math.hypot(o.x - g.x, o.y - g.y) || 1, z = Math.max(0, 1 - d / 700); o.vx += (o.x - g.x) / d * 800 * z; o.vy += (o.y - g.y) / d * 800 * z; }
          D.vx = D.vy = 0; D.x = g.x - s * 45; u.emitir('gol', { q, id: de, x: g.x, y: g.y, t: e.tantos }); return;
        }
      }
    }
  },
  resultado(e) {
    const [a, b] = e.tantos; if (a < META && b < META && !(e.t >= DUR && (a !== b || e.t > DUR + 17))) return null; if (e.pausa > 1) return null; const puntos = {}, g = []; for (const id in e.jugadores) { puntos[id] = e.jugadores[id].goles; if (a !== b && e.jugadores[id].q === (a > b ? 0 : 1)) g.push(id); } return { puntos, ganadores: g, frase: `Naranja ${a}, azul ${b}` };
  },
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id], D = e.disco.d; m.t = (m.t ?? 0) - dt; if (!j) return {}; m.e ??= { x: 0, y: 0, a: false, b: false, px: null, py: null };
    if (m.t > 0) { m.e.b = false; return m.e; } m.t = u.entre(0.06, 0.15); const E = m.e, mios = Object.keys(e.jugadores).filter(k => e.jugadores[k].q === j.q), lleva = Object.keys(e.jugadores).find(k => e.jugadores[k].ge === 2), P = e.porterias[j.q], G = e.porterias[1 - j.q], s = j.q ? -1 : 1; E.b = false;
    const cerca = mios.slice().sort((a, b) => dist(e.jugadores[a], D) - dist(e.jugadores[b], D))[0], va = (x, y, f = 1) => { const dx = x - j.x - j.vx * 0.3, dy = y - j.y - j.vy * 0.3, l = Math.hypot(dx, dy) || 1, z = Math.min(1, l / 70) * f; E.x = dx / l * z; E.y = dy / l * z - 0.3 * (l < 200); };
    if (j.ge === 2) { // con el disco: acercarse y soltar mirando a la portería
      const d = Math.hypot(G.x - D.x, G.y - D.y), cl = Math.hypot(j.x - D.x, j.y - D.y); va(G.x - s * -330 * -1, G.y + (m.des ??= u.entre(-90, 90))); E.px = Math.round(G.x + u.entre(-10, 10)); E.py = Math.round(G.y + (e.porterias[1 - j.q].y - (m.py ?? G.y)) * 2 + u.entre(-75, 75)); m.py = G.y;
      E.a = !((cl < 130 && (d < 620 || (j.gt > 1.1 && u.rng() < 0.3)) && (D.x - G.x) * s < 0 && u.rng() < 0.4) || j.gt > 2.3); return E;
    }
    E.px = Math.round(D.x + D.vx * 0.12 + u.entre(-22, 22)); E.py = Math.round(D.y + D.vy * 0.12 + u.entre(-22, 22)); if (j.ge === 0) E.a = false; if (e.pausa > 0) { va(W / 2 - s * (260 + mios.indexOf(id) * 160), 520); return E; }
    const suyo = lleva && e.jugadores[lleva].q !== j.q, nuestro = lleva && !suyo, d = dist(j, D);
    if (nuestro && lleva !== id) { va(lerp(D.x, G.x, 0.55), G.y + (j.y > G.y ? 190 : -190), 0.8); const r = Object.values(e.jugadores).find(o => o.q !== j.q && dist(o, j) < 200); if (r && j.rec <= 0 && u.rng() < 0.12) { va(r.x, r.y); E.b = true; } return E; }
    if (cerca !== id && mios.length > 1) { const x = lerp(P.x, D.x, 0.25), y = lerp(P.y, D.y, 0.3); va(x, y); if (d < 400 && !j.ge && u.rng() < 0.14) E.a = true; return E; }
    const z = Math.min(0.6, d / 800); va(D.x + D.vx * z - s * 30, D.y + D.vy * z); if (!j.ge && d < 420 && j.garra <= 0 && u.rng() < 0.3) E.a = true; if (suyo) { const r = e.jugadores[lleva]; if (dist(j, r) < 230 && j.rec <= 0 && u.rng() < 0.22) { va(r.x, r.y); E.b = true; } } return E;
  },
};
const lerp = (a, b, f) => a + (b - a) * f;

// ---------------------------------------------------------------- dibujo: cartel espacial de los setenta
const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); }, trazo = (c, g = 6) => { c.lineWidth = g; c.strokeStyle = TINTA; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
function cielo(c, v, k) {
  const s = v.visible; c.fillStyle = '#86c3b6'; c.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0);
  // sol a franjas y planeta con anillo
  c.save(); circ(c, 1230, 330, 235); c.clip(); c.fillStyle = '#f7c65b'; c.fillRect(900, 0, 700, 700); c.fillStyle = '#86c3b6'; for (let i = 0; i < 6; i++) c.fillRect(900, 340 + i * 42, 700, 5 + i * 5); c.restore();
  c.save(); c.translate(400, 270); c.rotate(-0.32); circ(c, 0, 0, 118); c.fillStyle = '#e5806a'; c.fill(); c.save(); c.clip(); c.fillStyle = '#f3a58c'; for (const [y, h] of [[-90, 26], [-34, 18], [22, 34]]) c.fillRect(-130, y, 260, h); c.restore(); c.lineWidth = 17; c.strokeStyle = HUESO; c.beginPath(); c.ellipse(0, 0, 205, 44, 0, -0.42, Math.PI + 0.42); c.stroke(); c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, 232, 56, 0, -0.4, Math.PI + 0.4); c.stroke(); c.restore();
  c.fillStyle = HUESO; for (let i = 0; i < 70; i++) { const x = (i * 397) % 2600 - 450, y = (i * 211) % 720 - 60, r = 4 + i % 4 * 2.5 + Math.sin(v.t * 2 + i) * 1.4; c.beginPath(); for (let q = 0; q < 8; q++) { const a = q * TAU / 8, l = q % 2 ? r * 0.32 : r * 1.5; c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } c.fill(); }
}
function luna(c, v, k) {
  const perfil = (o = 0) => { c.beginPath(); c.moveTo(-1200, 2400); c.lineTo(-1200, suelo(20) + o); for (let x = 20; x <= W - 20; x += 20) c.lineTo(x, suelo(x) + o); c.lineTo(W + 1200, suelo(W - 20) + o); c.lineTo(W + 1200, 2400); c.closePath(); };
  // montes lejanos
  c.beginPath(); c.moveTo(-900, 2000); for (let x = -900; x <= 2600; x += 90) c.lineTo(x, 720 + Math.sin(x * 0.011) * 46 + Math.sin(x * 0.031 + 2) * 30); c.lineTo(2600, 2000); c.closePath(); c.fillStyle = '#5b998f'; c.fill();
  perfil(); c.fillStyle = '#d9d3c5'; c.fill(); c.save(); c.clip(); perfil(26); c.fillStyle = '#c3bcad'; c.fill(); c.fillStyle = '#aaa294'; for (let i = 0; i < 420; i++) { const x = (i * 173) % 2900 - 600, y = suelo(lim(x, 20, W - 20)) + 40 + (i * 89) % 330, r = lim((y - suelo(lim(x, 20, W - 20))) / 48, 1.5, 6); circ(c, x, y, r); c.fill(); }
  for (const [x, r] of [[250, 70], [640, 48], [980, 92], [1390, 60]]) { const y = suelo(x) + 62; c.beginPath(); c.ellipse(x, y, r, r * 0.3, 0, 0, TAU); c.fillStyle = '#a39b8c'; c.fill(); trazo(c, 5); c.beginPath(); c.ellipse(x, y + r * 0.1, r * 0.8, r * 0.16, 0, 0, TAU); c.fillStyle = '#8d8577'; c.fill(); } c.restore(); perfil(); trazo(c, 9);
  // cúpula de cristal
  c.lineWidth = 9; c.strokeStyle = HUESO; c.beginPath(); c.moveTo(18, suelo(20)); c.lineTo(18, 66); c.quadraticCurveTo(18, 22, 62, 22); c.lineTo(W - 62, 22); c.quadraticCurveTo(W - 18, 22, W - 18, 66); c.lineTo(W - 18, suelo(W - 20)); c.stroke(); c.lineWidth = 3; c.strokeStyle = TINTA; c.stroke();
}
function tablero(c, v, k) {
  const g = golT > 0 ? 1 + Math.sin(golT * 26) * 0.05 * golT : 1; c.save(); c.translate(W / 2, 430); c.scale(g, g); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `190px ${k.letra}`; for (const i of [0, 1]) { const x = i ? 165 : -165; c.save(); c.translate(x, 0); c.fillStyle = TINTA; c.beginPath(); c.roundRect(-122, -112, 260, 240, 30); c.fill(); c.fillStyle = EQ[i]; c.beginPath(); c.roundRect(-132, -122, 260, 240, 30); c.fill(); trazo(c, 9); c.fillStyle = HUESO; c.fillText(v.e.tantos[i], 0, 8); c.restore(); } c.restore();
}
function porton(c, v, i) {
  const g = v.e.porterias[i], s = i ? -1 : 1, T = v.t; c.save(); c.translate(g.x, g.y); c.scale(s, 1); // boca hacia +x
  c.beginPath(); c.moveTo(0, -HH); c.lineTo(-FONDO, -HH + 14); c.lineTo(-FONDO, HH - 14); c.lineTo(0, HH); c.closePath(); c.fillStyle = 'rgba(236,230,216,.82)'; c.fill(); c.save(); c.clip(); c.lineWidth = 3; c.strokeStyle = 'rgba(36,38,46,.45)'; for (let q = -260; q < 260; q += 24) { c.beginPath(); c.moveTo(-FONDO, q); c.lineTo(0, q + 90); c.moveTo(-FONDO, q + 90); c.lineTo(0, q); c.stroke(); } c.restore();
  c.beginPath(); c.moveTo(0, -HH); c.lineTo(-FONDO, -HH + 10); c.lineTo(-FONDO, HH - 10); c.lineTo(0, HH); c.lineWidth = 27; c.strokeStyle = TINTA; c.lineJoin = c.lineCap = 'round'; c.stroke(); c.lineWidth = 14; c.strokeStyle = EQ[i]; c.stroke(); for (const k of [-1, 1]) { circ(c, 0, k * HH, 17); c.fillStyle = HUESO; c.fill(); trazo(c, 6); }
  c.beginPath(); c.moveTo(-FONDO + 14, HH + 8); c.lineTo(-FONDO / 2, HH + 44 + Math.sin(T * 40) * 9); c.lineTo(-14, HH + 8); c.closePath(); c.fillStyle = '#f7c65b'; c.fill(); trazo(c, 5); c.restore();
}
function cable(c, x0, y0, x1, y1, col, tenso, T) { const d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d, tr = () => { c.beginPath(); c.moveTo(x0, y0); for (let i = 1; i <= 14; i++) { const f = i / 14, o = Math.sin(f * 15 + T * 40) * (tenso ? 2 : 9) * Math.sin(f * Math.PI); c.lineTo(x0 + (x1 - x0) * f + nx * o, y0 + (y1 - y0) * f + ny * o); } }; tr(); c.lineCap = 'round'; c.lineWidth = 13; c.strokeStyle = TINTA; c.stroke(); tr(); c.lineWidth = 6; c.strokeStyle = col; c.stroke(); }
function astro(c, v, k, id, j) {
  const col = EQ[j.q], yo = id === v.yo; if (j.ge) { cable(c, j.x, j.y, j.gx, j.gy, j.ge === 2 && j.gt > 1.8 && Math.sin(v.t * 40) > 0 ? '#fff' : EQ2[j.q], j.ge > 1, v.t); if (j.ge !== 2) { const a = Math.atan2(j.gy - j.y, j.gx - j.x); c.save(); c.translate(j.gx, j.gy); c.rotate(a); for (const s of [-1, 1]) { c.beginPath(); c.arc(4, s * 9, 13, s * -2.4, s * 0.7, s < 0); trazo(c, 8); } c.restore(); } }
  c.save(); c.translate(j.x, j.y); if (yo) { c.setLineDash([14, 12]); c.lineDashOffset = -v.t * 40; circ(c, 0, 0, 56); c.lineWidth = 5; c.strokeStyle = HUESO; c.stroke(); c.setLineDash([]); }
  if (j.mareo > 0) c.rotate(v.t * 13); else c.rotate(lim(j.vx / 1500, -0.42, 0.42)); c.scale(1.12, 1.12); const f = j.cara;
  if (j.empuje) { c.beginPath(); c.moveTo(-f * 30, 14); c.lineTo(-f * 23, 40 + Math.random() * 16); c.lineTo(-f * 14, 14); c.closePath(); c.fillStyle = '#f7c65b'; c.fill(); trazo(c, 4); }
  c.beginPath(); c.roundRect(f > 0 ? -34 : 14, -14, 20, 32, 6); c.fillStyle = HUESO; c.fill(); trazo(c, 5); const p = Math.sin(v.t * 5 + j.x * 0.01) * 4; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 9, 18); c.lineTo(s * 11 - lim(j.vx / 60, -8, 8), 35 + s * p); c.lineWidth = 17; c.strokeStyle = TINTA; c.lineCap = 'round'; c.stroke(); c.lineWidth = 8; c.strokeStyle = col; c.stroke(); }
  c.beginPath(); c.roundRect(-21, -8, 42, 34, 14); c.fillStyle = col; c.fill(); trazo(c, 5.5); circ(c, 0, -17, 25); c.fillStyle = HUESO; c.fill(); trazo(c, 5.5); c.beginPath(); c.ellipse(f * 6, -17, 17, 14, 0, 0, TAU); c.fillStyle = TINTA; c.fill();
  c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath(); if (j.mareo > 0) c.rect(f * 7 + s * 7 - 4, -19, 8, 3); else c.ellipse(f * 8 + s * 6, -18, 3.4, 5.5, 0, 0, TAU); c.fill(); } c.beginPath(); c.arc(f * 6, -17, 20, -2.5, -1.7); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); c.restore(); if (!v.demo) k.etiqueta(c, j.x, j.y + 62, id, { tam: 23, color: TINTA, borde: HUESO });
}
let centro = W / 2, golT = 0, golQ = 0, rastro = [];

// Último movimiento real del ratón: las coordenadas del mundo también cambian cuando se mueve la cámara
let movio = -1e9, oye = false; const oido = () => { movio = -1e9; if (oye) return; oye = true; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') movio = performance.now(); }); };
export default {
  id: 'hockey-lunar', titulo: 'Hockey lunar', frase: 'Engancha el disco, vuela y suéltalo contra la portería, que no se queda quieta.', min: 2, max: 6, plazas: 4, duracion: DUR, letra: 'Bungee', borde: 'recto', cierre: 2.2,
  colores: { fondo: '#86c3b6', panel: HUESO, tinta: TINTA, acento: '#f26430', sobre: '#fff8ea', jugadores: ['#f26430', '#2a55a8', '#f8a04a', '#5e93e0', '#cf3d22', '#1b376f'] },
  mundo: { w: W, h: H }, margen: 1, demo: 8, puntosTexto: p => (p === 1 ? '1 gol' : `${p} goles`),
  controles: { palanca: true, puntero: true, botones: [{ id: 'a', texto: 'Gancho', ayuda: 'Mantén: enganchar. Suelta: tirar', teclas: ['Space'], raton: 0 }, { id: 'b', texto: 'Choque', ayuda: 'Embestir', teclas: ['ShiftLeft', 'KeyE'], raton: 2 }], texto: { palanca: 'Volar', puntero: 'Apuntar' } },
  // En el teléfono el gancho apunta solo. Con teclado también: un ratón quieto (donde quedó al pulsar Jugar) no cuenta
  leer(ent, v) {
    if (v?.uso === 'tactil') { if (!ent.p) ent.px = ent.py = null; return; } if (ent.p) movio = performance.now(); if (performance.now() - movio > 2000) ent.px = ent.py = null;
  },
  camara(v) { const D = v.e.disco.d, j = v.e.jugadores[v.yo]; if (v.vertical && j) return { x: lim(j.x * 0.55 + D.x * 0.45, 380, W - 380), y: 500, ancho: 800, alto: 900 }; return { x: W / 2, y: 478, ancho: W, alto: 910 }; },
  reglas, interpolar: { jugadores: ['x', 'y', 'gx', 'gy'], disco: ['x', 'y'], porterias: ['x', 'y'] }, salto: 260,
  predecir(j, ent, dt) { mover(j, ent.x, ent.y, dt); }, recarga: (e, id) => ({ b: (e.jugadores[id]?.rec ?? 0) / 1.3 }),
  alEmpezar() { golT = 0; rastro = []; oido(); },
  dibujar(c, v, k) {
    const { e } = v, D = e.disco.d; golT = Math.max(0, golT - v.dt); centro = (v.visible.x0 + v.visible.x1) / 2; cielo(c, v, k); tablero(c, v, k); luna(c, v, k); porton(c, v, 0); porton(c, v, 1);
    rastro.push([D.x, D.y]); if (rastro.length > 16) rastro.shift(); const vel = Math.hypot(D.vx, D.vy); if (vel > 380) for (let i = 1; i < rastro.length; i++) { const [x, y] = rastro[i], [a, b] = rastro[i - 1]; if (Math.hypot(x - a, y - b) > 200) continue; c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.lineWidth = i * 2.4; c.lineCap = 'round'; c.strokeStyle = HUESO; c.stroke(); }
    const s = suelo(lim(D.x, 20, W - 20)); c.fillStyle = 'rgba(36,38,46,.3)'; c.beginPath(); c.ellipse(D.x, s + 12, 34 * (1 - (s - D.y) / 1400), 8, 0, 0, TAU); c.fill(); for (const id in e.jugadores) { const j = e.jugadores[id], y = suelo(lim(j.x, 20, W - 20)); c.beginPath(); c.ellipse(j.x, y + 12, 38 * (1 - (y - j.y) / 1200), 9, 0, 0, TAU); c.fill(); }
    for (const id in e.jugadores) astro(c, v, k, id, e.jugadores[id]);
    if (e.pausa <= 0 || e.pausa > 1.62) { c.save(); c.translate(D.x, D.y); c.rotate(D.x / 60); circ(c, 0, 0, RD + 3); c.fillStyle = TINTA; c.fill(); circ(c, 0, 0, RD - 5); c.fillStyle = '#f7c65b'; c.fill(); c.fillStyle = TINTA; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, RD - 5, i * TAU / 3, i * TAU / 3 + TAU / 6); c.fill(); } c.restore(); }
  },
  encima(c, v, k) {
    if (golT <= 0) return; const f = 2 - golT, x = v.vertical ? (v.visible.x0 + v.visible.x1) / 2 : W / 2, s = (f < 0.15 ? f / 0.15 * 1.2 : f < 0.25 ? 1.2 - (f - 0.15) * 2 : 1) * (v.vertical ? 0.5 : 1); c.save(); c.globalAlpha = Math.min(1, golT * 3); c.translate(x, 400); c.rotate(-0.07); c.scale(s, s); c.fillStyle = TINTA; c.fillRect(-1300, -128, 2600, 270); c.fillStyle = EQ[golQ]; c.fillRect(-1300, -142, 2600, 262); c.font = `220px ${k.letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 30; c.lineJoin = 'round'; c.strokeStyle = TINTA; c.strokeText('¡GOOOL!', 0, 6); c.fillStyle = HUESO; c.fillText('¡GOOOL!', 0, 0); c.restore();
  },
  alEvento({ t, d }, v, k) {
    const mio = d.id === v.yo, cr = v.vertical ? centro : W / 2;
    if (t === 'gancho') k.sonar('zas', { x: d.x, tono: 1.5, vol: mio ? 0.8 : 0.35 });
    else if (t === 'pesca') { k.sonar('golpe', { x: d.x, tono: 2 }); k.anillo({ x: d.x, y: d.y, color: HUESO, a: 90, grosor: 12, vida: 0.3 }); k.estallido({ x: d.x, y: d.y, n: 8, color: HUESO, forma: 'chispa', vel: 420, vida: 0.3 }); if (mio) k.sacudir(0.25); }
    else if (t === 'tiro') { k.sonar('zas', { x: d.x, tono: 0.7 }); k.sonar('golpe', { x: d.x }); k.anillo({ x: d.x, y: d.y, color: '#f7c65b', a: 130, grosor: 18 }); k.estallido({ x: d.x, y: d.y, n: 14, color: ['#f7c65b', HUESO], forma: 'chispa', vel: 620, rumbo: d.a + Math.PI, abanico: 1.1, vida: 0.4 }); k.sacudir(mio ? 0.4 : 0.18); }
    else if (t === 'tiron' || t === 'choque') { k.sonar('golpe', { x: d.x, tono: 0.8 }); k.estallido({ x: d.x, y: d.y, n: 12, color: ['#f7c65b', HUESO], forma: 'estrella', tam: 16, vel: 460 }); k.sacudir(d.o === v.yo || mio ? 0.55 : 0.2); k.rotulo({ x: d.x, y: d.y - 70, texto: t === 'choque' ? '¡Pam!' : '¡Ven aquí!', color: HUESO, borde: TINTA, tam: 44, vida: 0.7 }); }
    else if (t === 'embiste') { k.sonar('empuje', { x: d.x }); k.estallido({ x: d.x, y: d.y, n: 9, color: [HUESO, '#f7c65b'], forma: 'humo', tam: 18, vel: 300, rumbo: d.a + Math.PI, abanico: 1 }); }
    else if (t === 'clava') { k.sonar('paso', { x: d.x, vol: 3 }); k.estallido({ x: d.x, y: d.y, n: 7, color: '#d9d3c5', forma: 'humo', tam: 13, vel: 170 }); }
    else if (t === 'rompe') { k.sonar('roto', { x: d.x, vol: 0.6 }); k.estallido({ x: d.x, y: d.y, n: 8, color: HUESO, forma: 'cuadro', vel: 260 }); }
    else if (t === 'bota') { k.sonar('empuje', { x: d.x, tono: 1.4, vol: Math.min(1, d.f / 700) }); if (d.y > 600) k.estallido({ x: d.x, y: d.y + 20, n: 8, color: ['#d9d3c5', '#aaa294'], forma: 'humo', tam: 17, vel: 190, rumbo: -Math.PI / 2, abanico: 2.4, vida: 0.9 }); }
    else if (t === 'para') { k.sonar('golpe', { x: d.x, tono: 1.5, vol: Math.min(1, d.f / 800) }); k.anillo({ x: d.x, y: d.y, color: HUESO, a: 70, vida: 0.25 }); if (d.f > 650) k.rotulo({ x: d.x, y: d.y - 80, texto: '¡Parada!', color: HUESO, borde: TINTA, tam: 42, vida: 0.7 }); }
    else if (t === 'palo') { k.sonar('campana', { x: d.x, tono: 1.6 }); k.sacudir(0.35); k.rotulo({ x: d.x, y: d.y, texto: '¡Al palo!', color: '#f7c65b', borde: TINTA, tam: 52, vida: 0.8 }); k.estallido({ x: d.x, y: d.y, n: 12, color: '#f7c65b', forma: 'chispa', vel: 600, vida: 0.35 }); }
    else if (t === 'gol') { golT = 2; golQ = d.q; k.sonar('pum', { x: d.x }); k.sonar('victoria', { vol: 0.6 }); k.sacudir(1); k.acercar(0.08); k.estallido({ x: d.x, y: d.y, n: 60, color: [EQ[d.q], EQ2[d.q], HUESO, '#f7c65b'], vel: 1100, vida: 1.3, tam: 17, forma: 'cuadro', grav: 260 }); k.anillo({ x: d.x, y: d.y, color: HUESO, a: 520, grosor: 40, vida: 0.7 }); }
    else if (t === 'saque') { k.sonar('silbato', { tono: 1.1 }); k.anillo({ x: d.x, y: d.y, color: '#f7c65b', a: 150, grosor: 16 }); }
    else if (t === 'sueltan' || t === 'oro') { k.sonar('campana', { tono: 0.8 }); k.rotulo({ x: cr, y: 250, texto: t === 'oro' ? '¡Gol de oro!' : '¡Se sueltan las porterías!', color: '#f7c65b', borde: TINTA, tam: v.vertical ? 44 : 84, vida: 1.8, sube: 20 }); }
  },
};
