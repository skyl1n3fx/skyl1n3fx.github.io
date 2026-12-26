// Cuerda común: una cordada sube una pared antes de que anochezca. Quien se suelta cuelga de los demás; quien se aferra los salva.
const W = 1100, H = 5400, SUELO = H - 120, CIMA = 260, L = 235, r = 26, TAU = Math.PI * 2, TIEMPO = 160, G = 1450, TINTA = '#26323f', CREMA = '#fdf3dd', ROJO = '#e4572e';
const limita = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const banda = (e, x, y) => e.hielo.find(b => y > b.y && y < b.y + b.h && !(x > b.a && x < b.b));
const vecinos = (e, id) => { const i = e.orden.indexOf(id); return [e.orden[i - 1], e.orden[i + 1]].filter(Boolean).map(k => e.jugadores[k]).filter(Boolean); };
const enAire = j => j.est !== 't';

const reglas = {
  crear(u) {
    const hielo = [], campos = [SUELO]; for (let i = 1; i < 5; i++) campos.push(SUELO - i * 1000);
    // Entre campamento y campamento, dos o tres placas de hielo: las finas se saltan, las gruesas tienen un paso
    for (let i = 0; i < 5; i++) { const n = i < 1 ? 1 : i < 3 ? 2 : 3, base = campos[i], alto = 1000 / (n + 1) * (i === 0 ? 1 : 1); for (let k = 1; k <= n; k++) { const fina = (i + k) % 2 === 1, h = fina ? 92 + i * 9 : n === 3 ? 125 : 170 + i * 25, g = 250 - i * 14, a = u.entre(110, W - 110 - g), y = base - alto * k - h / 2; if (y < CIMA + 90) continue; hielo.push({ y: Math.round(y), h, a: fina ? 0 : Math.round(a), b: fina ? 0 : Math.round(a + g) }); } }
    return { jugadores: {}, orden: [], hielo, campos, base: SUELO, rocas: [], nr: 0, sig: 5, hecho: false, viento: { t: 11, d: 1 } };
  },
  entrar(e, j) { const i = e.orden.length; e.orden.push(j.id); let x = W / 2 + (j.i - (j.n - 1) / 2) * 150, y = e.base; if (j.tarde && i) { const p = e.jugadores[e.orden[i - 1]]; x = limita(p.x + 60, 60, W - 60); y = p.y; } e.jugadores[j.id] = { x, y, vx: 0, vy: 0, est: 't', ag: false, f: 1, t: 0, tira: 0, bien: 0, mira: 1, paso: 0 }; },
  salir(e, id) { delete e.jugadores[id]; e.orden = e.orden.filter(o => o !== id); },
  tick(e, dt, ent, u) {
    if (e.hecho) return;
    const ids = e.orden, J = ids.map(i => e.jugadores[i]);
    ids.forEach((id, i) => {
      const j = J[i], m = ent[id]; if (!m) return; j.t += dt; const arriba = j.y <= CIMA + 6; if (Math.abs(m.x) > 0.2) j.mira = Math.sign(m.x);
      if (j.est === 't') {
        const v0 = j.ag; j.ag = m.a && j.f > 0; if (j.ag && !v0) u.emitir('aferra', { id, x: j.x, y: j.y });
        if (j.ag) j.f -= dt * 0.1; else { const v = (j.f < 0.15 ? 90 : 160); j.x += m.x * v * dt; j.y += m.y * v * (m.y > 0 ? 1.25 : 1) * dt; j.paso += Math.hypot(m.x, m.y) * v * dt; if (!j.tira) j.f = Math.min(1, j.f + dt * (e.campos.some(y => Math.abs(y - j.y) < 40) || arriba ? 0.9 : 0.17)); }
        if (m.pulso.b && j.f > 0.12) { const l = Math.hypot(m.x, m.y), x = l > 0.3 ? m.x / l : 0, y = l > 0.3 ? m.y / l : -1; j.est = 's'; j.ag = false; j.t = 0; j.f -= 0.12; j.vx = x * 520; j.vy = y < -0.3 ? -790 * Math.max(0.75, -y) : y * 300 - 280; u.emitir('salta', { id, x: j.x, y: j.y }); }
        else if (banda(e, j.x, j.y) && j.y < e.base - 4) suelta(j, u, id, 'resbala');
        if (j.f <= 0) { j.f = 0; suelta(j, u, id, 'cansa'); }
      } else {
        j.ag = false; j.vy += G * dt; j.vx += m.x * 900 * dt; j.vx *= Math.exp(-0.7 * dt); j.vy *= Math.exp(-0.35 * dt); j.x += j.vx * dt; j.y += j.vy * dt; j.f = Math.min(1, j.f + dt * 0.12);
        const roca = !banda(e, j.x, j.y); if (roca && ((j.est === 's' && (j.vy > 20 || j.t > 0.6)) || (j.est === 'c' && m.a && (J.length < 2 ? j.t > 0.5 : j.t > 0.9 && Math.hypot(j.vx, j.vy) < 270)))) { const antes = j.est; j.est = 't'; j.vx = j.vy = 0; j.f = Math.max(j.f, 0.2); j.t = 0; u.emitir('agarra', { id, x: j.x, y: j.y, c: antes === 'c' ? 1 : 0 }); } else if (j.est === 's' && j.vy > 60) { j.est = 'c'; u.emitir('resbala', { id, x: j.x, y: j.y }); }
      }
      j.tira = 0; j.x = limita(j.x, 62, W - 62); if (j.y < CIMA) { j.y = CIMA; j.vy = Math.max(0, j.vy); }
      if (j.y >= e.base) { if (enAire(j)) { u.emitir('suelo', { id, x: j.x, y: e.base }); j.est = 't'; j.f = Math.max(j.f, 0.6); } j.y = e.base; j.vx = j.vy = 0; }
    });
    // La cuerda: quien se aferra es un clavo; quien trepa se deja arrastrar; quien cuelga, cuelga
    for (let k = 0; k < 6; k++) for (let i = 0; i + 1 < J.length; i++) {
      const a = J[i], b = J[i + 1], d = dist(a, b) || 1; if (d <= L) continue; const nx = (b.x - a.x) / d, ny = (b.y - a.y) / d, w = q => (enAire(q) ? 1 : q.ag ? 0 : 0.045), wa = w(a), wb = w(b), s = wa + wb; if (!s) continue; const ex = d - L;
      if (k === 0) for (const [q, o, id, s1] of [[a, b, ids[i], 1], [b, a, ids[i + 1], -1]]) if (enAire(o) && !enAire(q) && o.y > q.y) { const v = Math.max(0, (o.vx * nx + o.vy * ny) * s1); if (v > 330) { q.f -= q.ag ? 0.07 : Math.min(0.75, v / 1300); u.emitir('tiron', { id, x: q.x, y: q.y, ag: q.ag ? 1 : 0, v }); } q.tira = 1; }
      a.x += nx * ex * wa / s; a.y += ny * ex * wa / s; b.x -= nx * ex * wb / s; b.y -= ny * ex * wb / s;
      if (enAire(a)) { const v = a.vx * nx + a.vy * ny; if (v < 0) { a.vx -= nx * v; a.vy -= ny * v; } } if (enAire(b)) { const v = b.vx * nx + b.vy * ny; if (v > 0) { b.vx -= nx * v; b.vy -= ny * v; } }
    }
    ids.forEach((id, i) => { // sostener a los demás cansa; el que cuelga puede trepar por la cuerda
      const j = J[i], m = ent[id]; if (!m) return; if (j.tira) { let n = 0; for (const s of [-1, 1]) for (let k = i + s; J[k] && enAire(J[k]); k += s) n++; j.f -= dt * (j.ag ? 0.035 : 0.16) * n; j.bien += dt * n; if (j.f <= 0) { j.f = 0; suelta(j, u, id, 'cansa'); } }
      if (j.est === 'c' && m.y < -0.3 && j.t > 1 && Math.hypot(j.vx, j.vy) < 420) for (const s of [-1, 1]) { const o = J[i + s]; if (o && !enAire(o) && o.y < j.y - 20) { const d = dist(o, j); if (d > 46) { j.x += (o.x - j.x) / d * 150 * dt; j.y += (o.y - j.y) / d * 150 * dt; j.vy = Math.min(j.vy, 30); j.vx *= 0.94; } break; } }
      j.x = limita(j.x, 62, W - 62); if (j.y > e.base) j.y = e.base;
    });
    for (const y of e.campos) if (y < e.base && J.length && J.every(j => j.y <= y + 12)) { e.base = y; u.emitir('campo', { y }); }
    // Piedras: avisan, caen y solo tumban a quien no está aferrado
    const V = e.viento, vt = V.t; if (J.length && J.every(j => j.y < SUELO - 500)) V.t -= dt; if (vt > 1.5 && V.t <= 1.5) { V.d = u.elige([-1, 1]); u.emitir('avisoviento', { d: V.d }); } if (vt > 0 && V.t <= 0) u.emitir('viento', { d: V.d });
    if (V.t <= 0) { ids.forEach((id, i) => { const j = J[i]; if (j.y <= CIMA + 8 || j.y >= e.base - 34) return; if (enAire(j)) j.vx += V.d * 1300 * dt; else if (!j.ag && V.t < -0.18) { suelta(j, u, id, 'vuela'); j.vx = V.d * 380; } }); if (V.t < -1.6) V.t = u.entre(10, 15); }
    const alto = Math.min(...J.map(j => j.y)); e.sig -= dt; if (e.sig <= 0 && J.length && alto > CIMA + 120) { const j = u.elige(J), sube = 1 - (alto - CIMA) / (SUELO - CIMA); e.sig = u.entre(2.2, 3.6) - sube * 0.9; e.rocas.push({ id: ++e.nr, x: Math.round(limita(j.x + u.entre(-50, 50), 90, W - 90)), y: Math.max(-200, alto - 640), v: 0, av: 1, q: Math.round(u.entre(26, 42)) }); u.emitir('aviso', { x: e.rocas.at(-1).x, y: alto }); }
    const bajo = Math.max(...J.map(j => j.y)); for (const p of e.rocas) {
      if (p.av > 0) { p.av -= dt; continue; } p.v = Math.min(820, p.v + 1500 * dt); p.y += p.v * dt;
      ids.forEach((id, i) => { const j = J[i]; if (p.fin || Math.hypot(p.x - j.x, p.y - j.y) > p.q + r - 4) return; p.fin = true; if (j.ag) { j.f -= 0.08; u.emitir('para', { id, x: j.x, y: j.y - 20 }); } else { if (!enAire(j)) suelta(j, u, id, 'pedrada'); else u.emitir('pedrada', { id, x: j.x, y: j.y }); j.vy = 180; j.vx = (j.x > p.x ? 1 : -1) * 160; } });
      if (p.y > bajo + 700) p.fin = true;
    } if (e.rocas.some(p => p.fin)) e.rocas = e.rocas.filter(p => !p.fin);
  },
  resultado(e) { const J = Object.values(e.jugadores), si = J.length && J.every(j => j.y <= CIMA + 14 && j.est === 't'); if (!si && e.reloj > 0) return null; const p = {}; for (const id in e.jugadores) p[id] = Math.round(e.jugadores[id].bien); const pc = Math.round((SUELO - Math.max(...J.map(j => j.y))) / (SUELO - CIMA) * 100); e.hecho = true; return { puntos: p, exito: !!si, ganadores: si ? Object.keys(p) : [], frase: si ? `Cumbre con ${Math.ceil(e.reloj)} segundos de luz.` : `Se hizo de noche al ${pc} % de la subida.` }; },
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id]; m.t = (m.t ?? 0) - dt; m.e ??= { x: 0, y: 0, a: false, b: false }; m.e.b = false; m.oye = (m.oye ?? 0) - dt; if (m.t > 0) return m.e; m.t = u.entre(0.07, 0.17); const E = m.e; E.x = E.y = 0; E.a = false; const V = vecinos(e, id);
    if (j.est === 'c') { E.a = !banda(e, j.x, j.y) && j.t > 0.5; E.y = -1; const b = banda(e, j.x, j.y); if (b?.b) E.x = Math.sign((b.a + b.b) / 2 - j.x); return E; } if (j.est === 's') { E.y = -1; return E; }
    if (V.some(o => o.est === 'c')) { m.vio = (m.vio ?? (u.rng() < 0.22 ? -0.6 : -0.12)) + 0.12; if (m.vio > 0 && j.f > 0.04) { E.a = true; return E; } } else m.vio = undefined; if (V.some(o => o.est === 's') && j.f > 0.3) { E.a = u.rng() < 0.7; return E; }
    const vi = e.viento; if (vi.t < 1.5) { if (m.v === undefined || vi.t > 1.2 && m.v < 0) m.v = u.rng() < 0.2 ? 0 : u.entre(0.3, 1.1); if (vi.t < m.v - 0.2 || vi.t < -0.45) { E.a = true; return E; } } else m.v = -1;
    for (const p of e.rocas) if (m.roca !== p.id && Math.abs(p.x - j.x) < 85 && p.y < j.y && (p.av < 0.5 || p.y > j.y - 420)) { m.roca = p.id; m.lento = u.rng() < 0.3; m.hasta = 1.4; } if (m.hasta > 0) { m.hasta -= 0.12; const p = e.rocas.find(q => q.id === m.roca); if (p && p.y < j.y + 50 && !m.lento) { E.a = p.y > j.y - 460; if (!E.a) E.x = p.x > j.x ? -1 : 1; if (E.a) return E; } }
    if (j.y <= CIMA + 5) return E; if (j.f < (m.desc ? 0.6 : 0.22)) { m.desc = true; return E; } m.desc = false;
    const ab = V.filter(o => o.y > j.y + 150 && dist(o, j) > L * 0.84); if (ab.length) { if (V.some(o => o.y < j.y - 150)) return E; E.a = false; return E; }
    E.y = -1; const s = e.hielo.filter(b => b.y + b.h < j.y + 6).sort((a, b) => b.y - a.y)[0]; const d = s ? j.y - s.y - s.h : 1e9;
    if (s && d < 210) { if (s.b) { const g = limita(j.x, s.a + 55, s.b - 55), k = g - j.x; if (Math.abs(k) > 6) E.x = limita(k / 40, -1, 1); if (d < 34 && Math.abs(k) > 12) E.y = 0; } else if (d < 34) { E.y = 0; if (j.f > 0.5 && !V.some(enAire) && !V.some(o => o.y > j.y + 95) && u.rng() < 0.35) { E.y = -1; E.b = true; m.t = 0.3; } } }
    const den = e.hielo.find(b => b.b && j.y > b.y - 20 && j.y < b.y + b.h + 20); if (den) { const k = limita(j.x, den.a + 45, den.b - 45) - j.x; if (Math.abs(k) > 3) E.x = limita(k / 30, -1, 1); }
    if (!E.x) for (const o of V) if (Math.abs(o.x - j.x) < 60 && Math.abs(o.y - j.y) < 70 && !den && !(s && d < 210)) E.x = o.x > j.x || (o.x === j.x && j.x > W / 2) ? -0.5 : 0.5; if (j.x < 120) E.x = Math.max(E.x, 0); const l = Math.hypot(E.x, E.y); if (l > 1) { E.x /= l; E.y /= l; } return E;
  },
};
function suelta(j, u, id, t) { j.est = 'c'; j.ag = false; j.t = 0; j.vx = 0; j.vy = 60; u.emitir(t, { id, x: j.x, y: j.y }); }

// ---------------------------------------------------------------- dibujo: grabado de montaña al atardecer
const circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); }, linea = (c, g = 5, col = TINTA) => { c.strokeStyle = col; c.lineWidth = g; c.lineJoin = c.lineCap = 'round'; c.stroke(); }, caja = (c, x, y, w, h, q) => { c.beginPath(); c.roundRect(x, y, w, h, q); };
const mez = (a, b, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join(''), cielo = (l, f) => { const x = limita(f, 0, 0.999) * (l.length - 1), i = Math.floor(x); return mez(l[i], l[i + 1], x - i); };
const az = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, borde = (y, s) => (s < 0 ? 34 : W - 34) + (az(Math.floor(y / 90), s) - 0.5) * 46;
let tension = {}, nieve = [];
function pared(c, v, f) {
  const s = v.visible, C = 104, a = Math.floor(s.y0 / C) - 1, b = Math.ceil(s.y1 / C) + 1, osc = [cielo(['#6d8ea8', '#7a86a0', '#a07083', '#5a5478'], f), cielo(['#7c9db5', '#8d97ae', '#b98189', '#675f86'], f), cielo(['#5f7f99', '#6c7892', '#8a5f78', '#4c4869'], f)], P = (i, k) => [i * C - 40 + (az(i, k) - 0.5) * 62, k * C + (az(k, i + 50) - 0.5) * 62];
  c.save(); c.beginPath(); const y0 = Math.max(CIMA - 10, a * C); c.moveTo(borde(y0, -1), y0); for (let y = y0; y <= b * C; y += 90) c.lineTo(borde(y, -1), y); for (let y = b * C; y >= y0; y -= 90) c.lineTo(borde(y, 1), y); c.closePath(); c.fillStyle = osc[0]; c.fill(); linea(c, 14); c.clip();
  for (let k = Math.max(a, 1); k < b; k++) for (let i = -1; i < 12; i++) { const p = P(i, k), q = P(i + 1, k), t = P(i + 1, k + 1), u = P(i, k + 1), z = az(i * 3, k * 7); c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.lineTo(...u); c.closePath(); c.fillStyle = osc[z < 0.35 ? 1 : z < 0.7 ? 0 : 2]; c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = 1.5; c.stroke(); c.beginPath(); c.moveTo(...q); c.lineTo(...t); c.lineTo(...u); c.closePath(); c.fillStyle = osc[z < 0.5 ? 2 : 0]; c.fill(); c.strokeStyle = c.fillStyle; c.stroke(); if (z > 0.8) { c.beginPath(); c.moveTo(u[0], u[1]); c.quadraticCurveTo((u[0] + t[0]) / 2, u[1] - 34, t[0], t[1]); c.closePath(); c.fillStyle = cielo(['#ffffff', '#fff4e6', '#ffd9c4', '#c9c3e6'], f); c.fill(); } else if (z < 0.16) { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo((q[0] + t[0]) / 2 + 12, (q[1] + t[1]) / 2); c.lineTo(t[0] - 6, t[1]); linea(c, 4, cielo(['#466178', '#525c76', '#6d4660', '#3a3655'], f)); } }
  for (const q of v.e.hielo) { if (q.y > s.y1 || q.y + q.h < s.y0) continue; for (const [x0, x1] of q.b ? [[-20, q.a], [q.b, W + 20]] : [[-20, W + 20]]) hielo(c, x0, q.y, x1, q.y + q.h, v.t, !q.b); } c.restore();
}
function hielo(c, x0, y0, x1, y1, t) {
  c.beginPath(); c.moveTo(x0, y0); for (let x = x0; x < x1; x += 46) c.lineTo(Math.min(x1, x + 23), y0 + (az(x, y0) - 0.5) * 20); c.lineTo(x1, y0); c.lineTo(x1, y1); for (let x = x1; x > x0 + 20; x -= 44) { c.lineTo(x - 12, y1 - 4); c.lineTo(x - 22, y1 + 16 + az(x, y1) * 26); c.lineTo(x - 32, y1 - 4); } c.lineTo(x0, y1); c.closePath(); c.fillStyle = '#c4f0f7'; c.fill(); linea(c, 7); c.save(); c.clip(); c.fillStyle = '#eefcff'; for (let x = x0 - 60; x < x1; x += 130) { c.beginPath(); c.moveTo(x, y1 + 30); c.lineTo(x + 34, y1 + 30); c.lineTo(x + 34 + (y1 - y0) * 0.8, y0 - 20); c.lineTo(x + (y1 - y0) * 0.8, y0 - 20); c.fill(); } const b = (t * 260) % 2200 - 300; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(b, y1 + 40); c.lineTo(b + 46, y1 + 40); c.lineTo(b + 46 + (y1 - y0), y0 - 30); c.lineTo(b + (y1 - y0), y0 - 30); c.fill(); c.restore();
}
function campo(c, y, hecho, t) {
  caja(c, 70, y + 30, W - 140, 20, 6); c.fillStyle = '#c98b4e'; c.fill(); linea(c, 6); for (let x = 130; x < W - 80; x += 120) { c.beginPath(); c.moveTo(x, y + 50); c.lineTo(x - 18, y + 78); linea(c, 7); c.beginPath(); c.moveTo(x, y + 32); c.lineTo(x, y + 48); linea(c, 4); }
  c.beginPath(); c.moveTo(116, y + 30); c.lineTo(182, y - 50); c.lineTo(250, y + 30); c.closePath(); c.fillStyle = '#f2b134'; c.fill(); linea(c, 6); c.beginPath(); c.moveTo(166, y + 30); c.lineTo(182, y - 18); c.lineTo(200, y + 30); c.closePath(); c.fillStyle = TINTA; c.fill();
  c.beginPath(); c.moveTo(W - 160, y + 30); c.lineTo(W - 160, y - 84); linea(c, 8); c.beginPath(); c.moveTo(W - 160, y - 84); c.quadraticCurveTo(W - 120, y - 94 + Math.sin(t * 5) * 6, W - 84, y - 72 + Math.sin(t * 5 + 1) * 6); c.lineTo(W - 160, y - 46); c.closePath(); c.fillStyle = hecho ? '#43aa6b' : CREMA; c.fill(); linea(c, 5);
}
function escalador(c, v, k, id, j) {
  const col = k.color(id), cae = j.est !== 't', col2 = mez(col, TINTA, 0.35), a = j.paso * 0.06, s = Math.sin(a), tiem = j.f < 0.3 && !cae ? Math.sin(v.t * 60) * 2.4 : 0; c.save(); c.translate(j.x + tiem, j.y); if (id === v.yo) { circ(c, 0, 0, 50); c.fillStyle = 'rgba(253,243,221,.35)'; c.fill(); linea(c, 5, CREMA); } if (cae) c.rotate(limita(j.vx / 700, -0.7, 0.7) + Math.sin(v.t * 9) * 0.15); c.scale(1.1, 1.1); const F = cae ? v.t * 16 : 0;
  const m = cae ? [[-24, -18 + Math.sin(F) * 14], [24, -18 - Math.sin(F) * 14]] : j.ag ? [[-22, -30], [22, -30]] : [[-19, -30 + s * 13], [19, -30 - s * 13]], p = cae ? [[-14 + Math.sin(F) * 7, 36], [14 + Math.sin(F + 2) * 7, 34]] : j.ag ? [[-21, 27], [21, 27]] : [[-13, 31 - s * 9], [13, 31 + s * 9]];
  for (const [x, y] of p) { c.beginPath(); c.moveTo(Math.sign(x) * 8, 10); c.lineTo(x, y); linea(c, 17); linea(c, 9, '#4b3f55'); circ(c, x, y, 7); c.fillStyle = '#8a4f2e'; c.fill(); linea(c, 4); } for (const [x, y] of m) { c.beginPath(); c.moveTo(Math.sign(x) * 13, -6); c.lineTo(x, y); linea(c, 17); linea(c, 9, col); circ(c, x, y, 7.5); c.fillStyle = CREMA; c.fill(); linea(c, 4); }
  caja(c, -18, -17, 36, 38, 13); c.fillStyle = col; c.fill(); linea(c, 5); caja(c, -14, -9, 28, 25, 7); c.fillStyle = col2; c.fill(); linea(c, 4); circ(c, 0, 21, 5); c.fillStyle = '#f2b134'; c.fill(); linea(c, 3.5);
  circ(c, 0, -24, 15); c.fillStyle = '#f0bd94'; c.fill(); linea(c, 5); c.beginPath(); c.arc(0, -27, 16, Math.PI, 0); c.closePath(); c.fillStyle = CREMA; c.fill(); linea(c, 5); circ(c, 0, -43, 5); c.fillStyle = col; c.fill(); linea(c, 3.5); const X = j.mira * 4; for (const q of [-1, 1]) { circ(c, q * 5.5 + X, -21, cae ? 3.6 : 2.5); c.fillStyle = TINTA; c.fill(); } if (cae) { circ(c, X, -13, 3.6); c.fill(); } c.restore();
  if (j.ag) { c.strokeStyle = '#f2b134'; c.lineWidth = 5; for (const q of [-1, 1]) for (let i = -1; i < 2; i++) { const g = -0.9 + i * 0.4; c.beginPath(); c.moveTo(j.x + q * (24 + Math.cos(g) * 14), j.y - 32 + Math.sin(g) * 14); c.lineTo(j.x + q * (24 + Math.cos(g) * 25), j.y - 32 + Math.sin(g) * 25); c.stroke(); } }
  if (j.f < 0.97) { caja(c, j.x - 34, j.y - 74, 68, 13, 6); c.fillStyle = TINTA; c.fill(); caja(c, j.x - 31, j.y - 71, 62 * Math.max(0.06, j.f), 7, 3); c.fillStyle = j.f < 0.3 ? ROJO : j.f < 0.6 ? '#f2b134' : '#5fc27e'; c.fill(); }
}

export default {
  id: 'cuerda-comun', titulo: 'Cuerda común', frase: 'Trepen juntos hasta la cumbre. Si alguien cae, aférrate fuerte: cuelga de ti.', min: 1, max: 4, plazas: 3, duracion: TIEMPO, letra: 'Lilita One', borde: 'rasgado',
  colores: { fondo: '#a9c6d9', panel: CREMA, tinta: TINTA, acento: ROJO, sobre: CREMA, jugadores: ['#e4572e', '#2f8fd0', '#f2b134', '#4aa564'] },
  mundo: { w: W, h: H }, margen: 1, demo: 14, reglas, salto: 260, interpolar: { jugadores: ['x', 'y'], rocas: ['x', 'y'] },
  controles: { palanca: true, botones: [{ id: 'a', texto: 'Aferrar', ayuda: 'Mantener: aguantar tirones y piedras, o agarrarse si cuelgas', teclas: ['Space', 'KeyJ'], raton: 0 }, { id: 'b', texto: 'Saltar', ayuda: 'Saltar el hielo', teclas: ['ShiftLeft', 'KeyK', 'Enter'], raton: 2 }], texto: { palanca: 'Trepar' } },
  camara(v) { const J = Object.values(v.e.jugadores); if (!J.length) return null; const y = J.reduce((a, j) => a + j.y, 0) / J.length, yo = v.e.jugadores[v.yo]; if (v.vertical && yo && v.fase !== 'fin') return { x: limita(yo.x, 390, W - 390), y: (y + yo.y) / 2 - 90, ancho: 760, alto: 900 }; return { x: W / 2, y: y - 60, ancho: 960, alto: 740 }; },
  predecir(j, ent, dt, e, yo) { if (j.est !== 't' || ent.a) return; const x = j.x + ent.x * 160 * dt, y = j.y + ent.y * 160 * dt; if (vecinos(e, yo).some(o => Math.hypot(o.x - x, o.y - y) > L - 3) || y > e.base || y < CIMA) return; j.x = limita(x, 62, W - 62); j.y = y; j.paso += Math.hypot(ent.x, ent.y) * 160 * dt; },
  marcador: (e, id) => ({ puntos: Math.max(0, Math.round((SUELO - (e.jugadores[id]?.y ?? SUELO)) / 10)) + ' m' }), puntosTexto: p => (p ? `sostuvo ${p} s` : 'no sostuvo a nadie'), alEmpezar() { tension = {}; nieve = []; },
  dibujar(c, v, k) {
    const { e } = v, s = v.visible, f = 1 - (e.reloj ?? TIEMPO) / TIEMPO, w = s.x1 - s.x0, h = s.y1 - s.y0, g = c.createLinearGradient(0, s.y0, 0, s.y1); g.addColorStop(0, cielo(['#8fc3e0', '#a9c6d9', '#f0a06a', '#3b3a66'], f)); g.addColorStop(1, cielo(['#e8f3f2', '#f7e3bd', '#ffd08a', '#c65f6a'], f)); c.fillStyle = g; c.fillRect(s.x0, s.y0, w, h);
    // el sol es el reloj: baja con el tiempo
    const sx = s.x0 + w * 0.93, sy = s.y0 + h * (0.16 + f * 0.8); circ(c, sx, sy, 58); c.fillStyle = cielo(['#fff3c4', '#ffd977', '#ff7b45', '#e4472e'], f); c.fill(); circ(c, sx, sy, 82); c.globalAlpha = 0.25; c.fill(); c.globalAlpha = 1;
    for (const [q, al, col] of [[0.25, 260, cielo(['#c3d9e4', '#cbd3dd', '#d98f80', '#5d4f7c'], f)], [0.5, 150, cielo(['#9dbccd', '#a5b3c4', '#b26f78', '#463e69'], f)]]) { const b = s.y1 - 110 + (SUELO - s.y1) * 0.05 * q; c.beginPath(); c.moveTo(s.x0, s.y1 + 9); for (let i = 0; i <= 14; i++) c.lineTo(s.x0 + w * i / 14, b - (i % 2 ? al : al * 0.35) * (0.6 + az(i, q * 9))); c.lineTo(s.x1, s.y1 + 9); c.fillStyle = col; c.fill(); }
    pared(c, v, f); if (s.y1 > SUELO + 40) { c.fillStyle = '#f4fafc'; c.fillRect(s.x0, SUELO + 50, w, s.y1 - SUELO); c.beginPath(); c.moveTo(s.x0, SUELO + 50); c.lineTo(s.x1, SUELO + 50); linea(c, 7); }
    if (s.y0 < CIMA + 60) { c.beginPath(); c.moveTo(10, CIMA + 60); c.quadraticCurveTo(140, CIMA - 10, 330, CIMA + 26); c.lineTo(W - 330, CIMA + 26); c.quadraticCurveTo(W - 120, CIMA - 10, W - 10, CIMA + 60); for (let x = W - 40; x > 40; x -= 80) c.quadraticCurveTo(x - 10, CIMA + 100 + az(x, 3) * 30, x - 50, CIMA + 66); c.closePath(); c.fillStyle = '#fff'; c.fill(); linea(c, 8); c.beginPath(); c.moveTo(W / 2, CIMA + 26); c.lineTo(W / 2, CIMA - 150); linea(c, 13); linea(c, 6, CREMA); c.beginPath(); c.moveTo(W / 2 + 4, CIMA - 148); c.quadraticCurveTo(W / 2 + 70, CIMA - 168 + Math.sin(v.t * 6) * 10, W / 2 + 140, CIMA - 140 + Math.sin(v.t * 6 + 1) * 10); c.lineTo(W / 2 + 134, CIMA - 78 + Math.sin(v.t * 6 + 1) * 10); c.quadraticCurveTo(W / 2 + 70, CIMA - 100 + Math.sin(v.t * 6) * 10, W / 2 + 4, CIMA - 82); c.closePath(); c.fillStyle = ROJO; c.fill(); linea(c, 7); }
    for (const y of e.campos) if (y > s.y0 - 120 && y < s.y1 + 120) campo(c, y, y >= e.base, v.t);
    // cuerda: floja hace panza; tensa se pone roja y vibra
    for (let i = 0; i + 1 < e.orden.length; i++) { const a = e.jugadores[e.orden[i]], b = e.jugadores[e.orden[i + 1]]; if (!a || !b) continue; const d = dist(a, b), t = limita((d - L * 0.86) / (L * 0.14), 0, 1), fl = Math.sqrt(Math.max(0, L * L - d * d)) * 0.5, cu = t > 0.9 && (enAire(a) || enAire(b)), vib = cu ? Math.sin(v.t * 70) * 4 : 0; c.beginPath(); c.moveTo(a.x, a.y + 20); c.quadraticCurveTo((a.x + b.x) / 2 + vib, (a.y + b.y) / 2 + 20 + fl, b.x, b.y + 20); linea(c, 13); linea(c, 6.5, cu ? ROJO : '#ffd977'); }
    for (const p of e.rocas) { if (p.av > 0) { const y = s.y0 + 96, q = 1 + Math.sin(v.t * 22) * 0.12; c.save(); c.translate(p.x, y); c.scale(q, q); c.beginPath(); c.moveTo(0, 48); c.lineTo(-44, -30); c.lineTo(44, -30); c.closePath(); c.fillStyle = '#f2b134'; c.fill(); linea(c, 8); c.font = `52px ${k.letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = TINTA; c.fillText('!', 0, -3); c.restore(); continue; } c.save(); c.translate(p.x, p.y); c.strokeStyle = 'rgba(253,243,221,.7)'; c.lineWidth = 7; for (const x of [-16, 0, 16]) { c.beginPath(); c.moveTo(x, -p.q - 14); c.lineTo(x, -p.q - 60 - Math.abs(x)); c.stroke(); } c.rotate(p.y * 0.012 + p.id); c.beginPath(); for (let i = 0; i < 8; i++) { const q = p.q * (0.82 + az(i, p.id) * 0.36); c.lineTo(Math.cos(i * TAU / 8) * q, Math.sin(i * TAU / 8) * q); } c.closePath(); c.fillStyle = '#4b4657'; c.fill(); linea(c, 6); c.beginPath(); c.arc(-4, -6, p.q * 0.5, 2.6, 4.6); linea(c, 6, '#8c8599'); c.restore(); }
    for (const id of e.orden) if (id !== v.yo && e.jugadores[id]) escalador(c, v, k, id, e.jugadores[id]); if (e.jugadores[v.yo]) escalador(c, v, k, v.yo, e.jugadores[v.yo]); if (!v.demo) for (const id in e.jugadores) k.etiqueta(c, e.jugadores[id].x, e.jugadores[id].y + 62, id, { tam: 21, color: TINTA, borde: CREMA });
  },
  // copos en pantalla y consejos según lo que pase
  hud(c, v, k, { w, h }) {
    while (nieve.length < 40) nieve.push({ x: Math.random(), y: Math.random(), q: 1 + Math.random() * 2.5 }); c.fillStyle = 'rgba(255,255,255,.85)'; for (const n of nieve) { n.y += v.dt * (0.05 + n.q * 0.03); n.x -= v.dt * 0.04; if (n.y > 1) n.y = 0; if (n.x < 0) n.x = 1; circ(c, n.x * w, n.y * h, n.q); c.fill(); }
    const vi = v.e.viento, letra = q => { c.font = `${Math.min(q, w * 0.085)}px ${k.letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; };
    if (vi.t < 0) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const y = (i * 0.137 % 1) * h, x = ((v.t * (1.6 + i % 4 * 0.3) + i * 0.31) % 1.3 - 0.15) * w, X = vi.d > 0 ? x : w - x, l = 60 + i % 5 * 30; c.lineWidth = 3 + i % 3; c.beginPath(); c.moveTo(X, y); c.bezierCurveTo(X - vi.d * l * 0.3, y - 12, X - vi.d * l * 0.7, y + 12, X - vi.d * l, y); c.stroke(); } }
    if (vi.t < 1.5 && vi.t > -1 && v.fase === 'juego') { const q = 1 + Math.sin(v.t * 16) * 0.05; c.save(); c.translate(w / 2, h * 0.24); c.scale(q, q); letra(62); c.lineWidth = 14; c.strokeStyle = TINTA; c.strokeText('¡Ráfaga! ¡Aférrense!', 0, 0); c.fillStyle = vi.t < 0 ? ROJO : '#ffd977'; c.fillText('¡Ráfaga! ¡Aférrense!', 0, 0); c.restore(); }
    const j = v.e.jugadores[v.yo]; if (!j || v.fase !== 'juego') return; const V = vecinos(v.e, v.yo), cu = V.some(o => o.est === 'c'), t = j.est === 'c' ? (v.uso === 'tactil' ? 'Cuelgas: mantén Aferrar sobre la roca' : 'Cuelgas: mantén Espacio sobre la roca') : cu && !j.ag ? '¡Aférrate, que cuelga de ti!' : ''; if (!t) return;
    const y = v.vertical ? 76 : 74; c.font = `${v.vertical ? 20 : 25}px ${k.letra}`; const an = c.measureText(t).width + 36; caja(c, w / 2 - an / 2, y - 22, an, 44, 10); c.fillStyle = cu ? ROJO : TINTA; c.fill(); c.fillStyle = CREMA; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, y + 1);
  },
  alEvento({ t, d }, v, k) {
    const mio = d.id === v.yo, dice = (texto, color = CREMA, tam = 46) => k.rotulo({ x: limita(d.x, 160, W - 160), y: d.y - 76, texto, color, borde: TINTA, tam, vida: 0.9, giro: -0.06 });
    if (t === 'aferra') { k.sonar('empuje', { x: d.x, tono: 1.6, vol: mio ? 0.7 : 0.25 }); k.estallido({ x: d.x, y: d.y - 34, n: 6, color: ['#f2b134', CREMA], forma: 'chispa', vel: 260, vida: 0.25, tam: 7 }); }
    else if (t === 'salta') { k.sonar('salto', { x: d.x, vol: 0.8 }); k.estallido({ x: d.x, y: d.y + 24, n: 8, color: ['#fff', '#d6e4ee'], forma: 'humo', tam: 13, vel: 210, vida: 0.4 }); }
    else if (t === 'agarra') { k.sonar('golpe', { x: d.x, tono: 1.7, vol: 0.5 }); k.estallido({ x: d.x, y: d.y - 20, n: 8, color: ['#d6e4ee', '#7c9db5'], forma: 'cuadro', tam: 7, vel: 260, grav: 900 }); if (d.c) dice('¡Salvado!', '#9be3ae'); }
    else if (t === 'resbala' || t === 'cansa' || t === 'vuela') { k.sonar('caida', { x: d.x }); k.sacudir(mio ? 0.45 : 0.25); dice(t === 'cansa' ? '¡Sin fuerza!' : t === 'vuela' ? '¡Me voy!' : '¡Resbala!', '#c4f0f7', 52); }
    else if (t === 'pedrada') { k.sonar('golpe', { x: d.x, tono: 0.7 }); k.sonar('caida', { x: d.x, vol: 0.5 }); k.sacudir(mio ? 0.7 : 0.45); k.estallido({ x: d.x, y: d.y - 20, n: 20, color: ['#4b4657', '#8c8599', '#fff'], forma: 'cuadro', tam: 13, vel: 520, grav: 1100, vida: 0.8 }); dice('¡Pedrada!', '#ffb199', 56); }
    else if (t === 'para') { k.sonar('roto', { x: d.x, tono: 0.6, vol: 0.7 }); k.sacudir(0.3); k.estallido({ x: d.x, y: d.y - 20, n: 20, color: ['#4b4657', '#8c8599', '#f2b134'], forma: 'cuadro', tam: 11, vel: 560, grav: 1100, vida: 0.7 }); dice('¡Ni se mueve!', '#ffd977'); }
    else if (t === 'tiron') { if (v.t - (tension[d.id] ?? -9) < 0.5) return; tension[d.id] = v.t; k.sonar((q, n, m, { nota, soplo }) => { nota(q, n, { de: 95, a: 210, dur: 0.24, vol: 0.5, onda: 'sawtooth' }); nota(q, n, { de: 420, a: 300, dur: 0.3, vol: 0.14, onda: 'triangle' }); soplo(q, n, { de: 1600, a: 500, dur: 0.12, vol: 0.5 }); }, { x: d.x }); k.sacudir(mio ? 0.6 : 0.4); k.anillo({ x: d.x, y: d.y, color: d.ag ? '#ffd977' : ROJO, a: 120, grosor: 14 }); dice(d.ag ? '¡Te tengo!' : '¡Tirón!', d.ag ? '#ffd977' : '#ffb199'); }
    else if (t === 'suelo') { k.sonar('golpe', { x: d.x, tono: 0.6 }); k.sacudir(0.35); k.estallido({ x: d.x, y: d.y + 26, n: 14, color: '#fff', forma: 'humo', tam: 22, vel: 300, vida: 0.6 }); }
    else if (t === 'aviso') { k.sonar('tic', { x: d.x, tono: 0.7 }); k.sonar((q, n, m, { soplo }) => soplo(q, n, { de: 140, a: 320, dur: 0.8, vol: 0.5, filtro: 'lowpass' }), { x: d.x }); }
    else if (t === 'avisoviento') k.sonar((q, n, m, { nota, soplo }) => { soplo(q, n, { de: 260, a: 900, dur: 1.5, vol: 0.5, q: 4 }); nota(q, n, { de: 880, dur: 0.16, vol: 0.2, onda: 'triangle' }); nota(q, n + 0.22, { de: 880, dur: 0.16, vol: 0.2, onda: 'triangle' }); });
    else if (t === 'viento') { k.sonar((q, n, m, { soplo }) => { soplo(q, n, { de: 500, a: 1800, dur: 1.7, vol: 1.1, q: 2 }); soplo(q, n + 0.3, { de: 1500, a: 400, dur: 1.4, vol: 0.7, q: 3 }); }); k.sacudir(0.35); }
    else if (t === 'campo') { k.sonar('ya'); k.rotulo({ x: W / 2, y: d.y - 130, texto: '¡Campamento!', color: '#9be3ae', borde: TINTA, tam: 82, vida: 1.6 }); k.estallido({ x: W / 2, y: d.y - 60, n: 34, color: ['#f2b134', '#43aa6b', ROJO, '#fff'], forma: 'cuadro', tam: 12, vel: 700, vida: 1.1, grav: 500 }); }
  },
};
