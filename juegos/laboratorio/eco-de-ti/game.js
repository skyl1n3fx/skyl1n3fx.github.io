// Eco de ti: seis duelos cortos. Cada uno queda grabado y vuelve en los siguientes como un eco que se mueve y dispara igual.
const W = 1600, H = 900, r = 30, TAU = Math.PI * 2, HZ = 12, ACTOS = 6, DURA = 12, REBO = 1.7, REC = 0.55, BALA = 660, TINTA = '#23303d', PAPEL = '#e9dfc7', NARANJA = '#e2582b';
const MUROS = [[800, 450, 130, 92, 'pozo'], [470, 270, 60, 150, 'paja'], [1130, 630, 60, 150, 'paja'], [520, 660, 170, 58, 'caja'], [1080, 240, 170, 58, 'caja'], [800, 150, 58, 70, 'barril'], [800, 750, 58, 70, 'barril'], [240, 450, 58, 100, 'barril'], [1360, 450, 58, 100, 'barril']];
const BASES = [[130, 150, 1], [1470, 750, -1], [1470, 150, 1], [130, 750, -1]];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), lim = (v, a, b) => Math.max(a, Math.min(b, v)), vivos = e => Object.keys(e.jugadores).filter(id => e.jugadores[id].vivo);
const enMuro = (x, y, m) => MUROS.find(q => Math.abs(x - q[0]) < q[2] / 2 + m && Math.abs(y - q[1]) < q[3] / 2 + m);
function seVen(a, b) { const n = Math.ceil(dist(a, b) / 24); for (let i = 1; i < n; i++) if (enMuro(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, 8)) return false; return true; }
const salida = (i, n) => { const [x, y, s] = BASES[i % 4]; return { x: x + (n % 2) * 74 * (x < 800 ? 1 : -1), y: y + Math.floor(n / 2) * 74 * s }; }; // en cada duelo se sale un paso más allá

function mover(j, ent, dt) {
  const f = 1 - Math.exp(-14 * dt); j.vx += (ent.x * 290 - j.vx) * f; j.vy += (ent.y * 290 - j.vy) * f; j.x = lim(j.x + j.vx * dt, 46, W - 46); j.y = lim(j.y + j.vy * dt, 62, H - 46);
  for (const q of MUROS) { const dx = j.x - q[0], dy = j.y - q[1], hw = q[2] / 2 + r - 5, hh = q[3] / 2 + r - 5; if (Math.abs(dx) < hw && Math.abs(dy) < hh) { if (hw - Math.abs(dx) < hh - Math.abs(dy)) j.x = q[0] + Math.sign(dx || 1) * hw; else j.y = q[1] + Math.sign(dy || 1) * hh; } }
  if (Number.isFinite(ent.px) && Number.isFinite(ent.py)) j.a = Math.atan2(ent.py - j.y, ent.px - j.x); else if (Math.hypot(ent.x, ent.y) > 0.2) j.a = Math.atan2(ent.y, ent.x);
}
// Lee una cinta en el instante t
function lee(m, t) { const n = m.length / 3 - 1, q = lim(t * HZ, 0, n), i = Math.min(n, Math.floor(q)), k = Math.min(n, i + 1), f = q - i; let da = (m[k * 3 + 2] - m[i * 3 + 2]) / 100; da = Math.atan2(Math.sin(da), Math.cos(da)); return { x: m[i * 3] + (m[k * 3] - m[i * 3]) * f, y: m[i * 3 + 1] + (m[k * 3 + 1] - m[i * 3 + 1]) * f, a: m[i * 3 + 2] / 100 + da * f }; }
const cinta = (e, q) => e['c' + q.n]?.[q.de];
function dispara(e, u, de, x, y, a, eco) { const bx = x + Math.cos(a) * 40, by = y + Math.sin(a) * 40; if (enMuro(bx, by, 2)) return; e.balas.push({ id: ++e.nb, x: bx, y: by, vx: Math.round(Math.cos(a) * BALA), vy: Math.round(Math.sin(a) * BALA), de, eco, reb: 1, t: 0 }); u.emitir('tiro', { id: de, x: bx, y: by, a, eco }); }
function abre(e, u) { // empieza un duelo
  e.acto++; e.f = 'duelo'; e.t = 0; e.fin = 0; e.balas = []; e.graba = {}; let i = 0; for (const id in e.jugadores) { const j = e.jugadores[id]; Object.assign(j, salida(j.i, e.acto - 1), { vx: 0, vy: 0, vivo: true, gorro: true, rec: 0.6, inm: 0.7 }); j.a = Math.atan2(H / 2 - j.y, W / 2 - j.x); e.graba[id] = { m: [], d: [] }; i++; }
  for (const q of e.ecos) { const c = cinta(e, q); q.vivo = !!c?.m.length; q.k = 0; q.fin = !q.vivo; q.roto = 0; if (q.vivo) Object.assign(q, lee(c.m, 0)); } u.emitir('acto', { n: e.acto });
}
function cierra(e, u) { // guarda las cintas y rebobina
  const c = {}; for (const id in e.jugadores) { const g = e.graba[id]; if (!g || g.m.length < 9) continue; c[id] = g; e.ecos.push({ id: e.acto + id, de: id, n: e.acto, x: g.m.at(-3), y: g.m.at(-2), a: g.m.at(-1) / 100, vivo: true, k: 0, fin: false, roto: 0 }); } e['c' + e.acto] = c;
  if (e.acto >= ACTOS) { e.f = 'fin'; return; } e.f = 'rebobina'; e.t = 0; e.largo = Math.max(1, ...e.ecos.map(q => (cinta(e, q)?.m.length ?? 3) / 3 / HZ)); e.balas = []; for (const id in e.jugadores) e.jugadores[id].vivo = false; u.emitir('rebobina', { n: e.acto });
}

const reglas = {
  crear: () => ({ jugadores: {}, ecos: [], balas: [], graba: {}, nb: 0, acto: 0, f: 'duelo', t: 0, fin: 0, largo: 1 }),
  entrar(e, j) { let i = j.i; const usa = new Set(Object.values(e.jugadores).map(q => q.i)); while (usa.has(i % 4)) i++; e.jugadores[j.id] = { i: i % 4, x: 800, y: 330, vx: 0, vy: 0, a: 0, vivo: false, gorro: true, rec: 0, inm: 0, puntos: 0 }; },
  salir(e, id) { delete e.jugadores[id]; delete e.graba[id]; e.ecos = e.ecos.filter(q => q.de !== id); },
  empezar(e, u) { abre(e, u); },
  tick(e, dt, ent, u) {
    if (e.f === 'fin') return; e.t += dt;
    if (e.f === 'rebobina') { const T = e.largo * Math.max(0, 1 - e.t / (REBO - 0.2)) ** 1.4; for (const q of e.ecos) { const c = cinta(e, q); if (c) Object.assign(q, lee(c.m, T), { vivo: true }); } if (e.t >= REBO) abre(e, u); return; }
    for (const id in e.jugadores) {
      const j = e.jugadores[id], m = ent[id], g = e.graba[id]; if (!m || !j.vivo || !g) continue; mover(j, m, dt); j.rec = Math.max(0, j.rec - dt); j.inm = Math.max(0, j.inm - dt);
      if ((m.p || m.pulso.p) && j.rec <= 0) { j.rec = REC; dispara(e, u, id, j.x, j.y, j.a, false); g.d.push(Math.round(e.t * 100), Math.round(j.x), Math.round(j.y), Math.round(j.a * 100)); }
      while (g.m.length / 3 <= e.t * HZ) g.m.push(Math.round(j.x), Math.round(j.y), Math.round(j.a * 100));
    }
    for (const q of e.ecos) {
      const c = cinta(e, q); if (!c || q.fin) continue; Object.assign(q, lee(c.m, e.t)); if (!q.vivo && (q.roto -= dt) <= 0) { q.vivo = true; u.emitir('vuelve', { id: q.de, x: q.x, y: q.y }); } while (q.k < c.d.length && c.d[q.k] / 100 <= e.t) { if (q.vivo) dispara(e, u, q.de, c.d[q.k + 1], c.d[q.k + 2], c.d[q.k + 3] / 100, true); q.k += 4; }
      if (e.t * HZ > c.m.length / 3 + 1) { q.vivo = false; q.fin = true; u.emitir('apaga', { id: q.de, x: q.x, y: q.y }); }
    }
    const quedan = [];
    for (const b of e.balas) {
      b.t += dt; let viva = b.t < 2.2; b.x += b.vx * dt; if (b.x < 24 || b.x > W - 24 || enMuro(b.x, b.y, 4)) { b.x -= b.vx * dt; b.vx *= -1; if (b.reb-- <= 0) viva = false; else u.emitir('rebote', { x: b.x, y: b.y }); }
      b.y += b.vy * dt; if (viva && (b.y < 40 || b.y > H - 24 || enMuro(b.x, b.y, 4))) { b.y -= b.vy * dt; b.vy *= -1; if (b.reb-- <= 0) viva = false; else u.emitir('rebote', { x: b.x, y: b.y }); }
      if (viva) for (const id in e.jugadores) {
        const j = e.jugadores[id]; if (!j.vivo || j.inm > 0 || id === b.de || Math.hypot(j.x - b.x, j.y - 6 - b.y) > r + 7) continue;
        if (j.gorro) { j.gorro = false; j.inm = 0.7; viva = false; const o = e.jugadores[b.de]; if (o) o.puntos++; u.emitir('gorro', { id, de: b.de, eco: b.eco, x: j.x, y: j.y, a: Math.atan2(b.vy, b.vx) }); break; } // el primer balazo se lleva el sombrero
        j.vivo = false; viva = false; const o = e.jugadores[b.de]; if (o) o.puntos += 3; u.emitir('cae', { id, de: b.de, eco: b.eco, x: j.x, y: j.y, a: Math.atan2(b.vy, b.vx) }); break;
      }
      // Un eco roto se rehace al rato y sigue su cinta: la arena no se vacía. Entre ecos no se hacen daño.
      if (viva && !b.eco) for (const q of e.ecos) { if (!q.vivo || q.de === b.de || Math.hypot(q.x - b.x, q.y - 6 - b.y) > r + 5) continue; q.vivo = false; q.roto = 2.6; viva = false; u.emitir('rompe', { id: q.de, de: b.de, x: q.x, y: q.y }); break; }
      if (viva) quedan.push(b);
    } e.balas = quedan;
    const V = vivos(e); if (V.length < 2 && !e.fin) { e.fin = e.t; if (V[0]) { e.jugadores[V[0]].puntos++; u.emitir('queda', { id: V[0], x: e.jugadores[V[0]].x, y: e.jugadores[V[0]].y }); } } if (e.t >= DURA || (e.fin && e.t > e.fin + 1.1)) cierra(e, u);
  },
  resultado: e => (e.f === 'fin' ? { puntos: Object.fromEntries(Object.entries(e.jugadores).map(([id, j]) => [id, j.puntos])) } : null),
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id], s = (m.e ??= { x: 0, y: 0, px: null, py: null, p: false }); if (e.f !== 'duelo' || !j.vivo) { m.b = null; return { x: 0, y: 0 }; } m.t = (m.t ?? 0) - dt; if (m.t > 0) return s; m.t = u.entre(0.07, 0.15);
    const obj = [...vivos(e).filter(k => k !== id).map(k => e.jugadores[k]), ...e.ecos.filter(q => q.vivo && q.de !== id)], ve = obj.filter(o => seVen(j, o)).sort((a, b) => dist(a, j) - dist(b, j) + (a.puntos === undefined ? 160 : 0) - (b.puntos === undefined ? 160 : 0)), o = ve[0]; s.p = false; let x = 0, y = 0;
    if (o) { // apunta con adelanto y mal pulso
      if (m.o !== o) { m.o = o; m.err = u.entre(-0.2, 0.2); m.listo = u.entre(0.15, 0.45); m.ant = null; } const d = dist(o, j), v = m.ant ? [(o.x - m.ant[0]) / (e.t - m.ant[2] || 1), (o.y - m.ant[1]) / (e.t - m.ant[2] || 1)] : [0, 0], tv = d / BALA * 0.8; m.ant = [o.x, o.y, e.t]; m.err *= 0.93; const a = Math.atan2(o.y + v[1] * tv - j.y, o.x + v[0] * tv - j.x) + m.err + u.entre(-0.07, 0.07);
      s.px = j.x + Math.cos(a) * 300; s.py = j.y + Math.sin(a) * 300; m.listo -= 0.11; s.p = m.listo <= 0 && u.rng() < 0.75; m.lado ??= u.elige([-1, 1]); if (u.rng() < 0.06) m.lado *= -1; const w = d > 430 ? 0.7 : d < 260 ? -0.7 : 0; x = (o.x - j.x) / d * w - (o.y - j.y) / d * 0.8 * m.lado; y = (o.y - j.y) / d * w + (o.x - j.x) / d * 0.8 * m.lado;
    } else { if (!m.b || Math.hypot(m.b.x - j.x, m.b.y - j.y) < 70 || u.rng() < 0.03) { const l = obj.length ? u.elige(obj) : { x: 800, y: 450 }; m.b = { x: lim(l.x + u.entre(-200, 200), 90, W - 90), y: lim(l.y + u.entre(-200, 200), 100, H - 90) }; } const d = Math.hypot(m.b.x - j.x, m.b.y - j.y) || 1; x = (m.b.x - j.x) / d; y = (m.b.y - j.y) / d; s.px = s.py = null; }
    for (const b of e.balas) { if (b.de === id) continue; const dx = j.x - b.x, dy = j.y - b.y, q = (dx * b.vx + dy * b.vy) / BALA; if (q < 0 || q > 330) continue; const l = (dx * -b.vy + dy * b.vx) / BALA; if (Math.abs(l) < 58) { const g = Math.sign(l || 1) * 1.8; x += -b.vy / BALA * g; y += b.vx / BALA * g; } }
    const q = enMuro(j.x + x * 40, j.y + y * 40, r); if (q) { x += (j.x - q[0]) / 100; y += (j.y - q[1]) / 100; if (Math.abs(x) < 0.3) x += 0.6 * (m.lado || 1); }
    const l = Math.max(1, Math.hypot(x, y)); s.x = x / l; s.y = y / l; return s;
  },
  // Lo que se está grabando es largo y no hace falta para jugar: no viaja. Quien releva sigue grabando desde ahí.
  instantanea: e => ({ ...e, graba: undefined }),
  restaurar(e) { e.graba = {}; for (const id in e.jugadores) { const j = e.jugadores[id], m = []; if (e.f === 'duelo') { while (m.length / 3 <= e.t * HZ) m.push(Math.round(j.x), Math.round(j.y), Math.round(j.a * 100)); if (j.vivo) e.graba[id] = { m, d: [] }; } } return e; },
};

// ---------------------------------------------------------------- dibujo: cartel del oeste en papel, tinta petróleo y naranja
const circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); }, borde = (c, g = 6, col = TINTA) => { c.lineWidth = g; c.strokeStyle = col; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
function patio(q) {
  q.fillStyle = '#d9a566'; q.fillRect(0, 0, W, H); let s = 7; const z = () => (s = (s * 16807) % 2147483647) / 2147483647; q.lineCap = 'round';
  for (let i = 0; i < 90; i++) { q.fillStyle = i % 2 ? '#e3b478' : '#cf9958'; q.beginPath(); q.ellipse(z() * W, z() * H, 60 + z() * 130, 10 + z() * 20, 0, 0, TAU); q.fill(); }
  q.strokeStyle = '#a8713c'; q.lineWidth = 4; for (let i = 0; i < 70; i++) { const x = z() * W, y = z() * H; for (let k = 0; k < 3; k++) { q.beginPath(); q.moveTo(x + k * 9, y); q.lineTo(x + k * 9 + 8, y - 13); q.stroke(); } }
  q.strokeStyle = '#c08a4c'; q.lineWidth = 9; q.setLineDash([3, 22]); circ(q, 800, 450, 300); q.stroke(); q.setLineDash([]);
  // valla
  q.fillStyle = '#8a4b2c'; q.strokeStyle = TINTA; q.lineWidth = 6; const palo = (x, y, w, h) => { q.beginPath(); q.roundRect(x, y, w, h, 5); q.fill(); q.stroke(); }; palo(4, 20, W - 8, 13); palo(4, H - 20, W - 8, 14); palo(6, 12, 13, H - 18); palo(W - 19, 12, 13, H - 18); q.fillStyle = '#b5673a'; for (let x = 6; x < W; x += 114) { palo(x, 4, 18, 40); palo(x, H - 40, 18, 38); }
}
function muro(c, [x, y, w, h, t]) {
  c.fillStyle = 'rgba(35,48,61,.3)'; c.beginPath(); c.roundRect(x - w / 2 - 2, y - h / 2 + 14, w + 18, h + 4, 12); c.fill(); c.save(); c.translate(x - w / 2, y - h / 2 - 14); const H2 = h + 14; c.beginPath(); c.roundRect(0, 0, w, H2, t === 'barril' ? 16 : 7);
  c.fillStyle = { pozo: '#7f97a0', paja: '#f0c24b', caja: '#a65a30', barril: '#8a4b2c' }[t]; c.fill(); c.save(); c.clip(); c.strokeStyle = TINTA; c.lineWidth = 4;
  if (t === 'paja') { c.strokeStyle = '#c98f26'; for (let i = 0; i < 26; i++) { const a = (i * 37) % w, b = (i * 53) % H2; c.beginPath(); c.moveTo(a, b); c.lineTo(a + 14, b + 5); c.stroke(); } c.strokeStyle = TINTA; for (const f of [0.3, 0.7]) { c.beginPath(); c.moveTo(0, H2 * f); c.lineTo(w, H2 * f); c.stroke(); } }
  else if (t === 'caja') { c.fillStyle = '#c3773f'; c.fillRect(0, 0, w, 44); for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(w * i / 4, 0); c.lineTo(w * i / 4, H2); c.stroke(); } c.beginPath(); c.moveTo(0, 46); c.lineTo(w, 46); c.stroke(); }
  else if (t === 'barril') { c.fillStyle = '#b5673a'; c.beginPath(); c.ellipse(w / 2, 24, w / 2 - 7, 17, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = TINTA; c.fillRect(0, H2 * 0.56, w, 7); c.fillRect(0, H2 * 0.8, w, 7); }
  else { for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { c.beginPath(); c.roundRect(k * 28 - (i % 2) * 14, i * 28, 28, 28, 5); c.stroke(); } c.fillStyle = TINTA; c.beginPath(); c.ellipse(w / 2, H2 / 2 - 8, w * 0.36, H2 * 0.29, 0, 0, TAU); c.fill(); c.fillStyle = '#3f8fa3'; c.beginPath(); c.ellipse(w / 2, H2 / 2, w * 0.29, H2 * 0.18, 0, 0, TAU); c.fill(); }
  c.restore(); c.beginPath(); c.roundRect(0, 0, w, H2, t === 'barril' ? 16 : 7); borde(c, 6); c.restore();
}
// El mismo pistolero sirve para la persona (tinta y relleno) y para sus ecos (una sola tinta a rayas)
function pistolero(c, col, a, t, vel, eco, gorro = true) {
  const dx = Math.cos(a), dy = Math.sin(a), p = Math.sin(t * 19) * vel, lin = eco ? null : TINTA, tras = dy < -0.2;
  const pone = (f, g = 6) => { c.fillStyle = eco ? col : f; c.fill(); if (lin) borde(c, g, lin); }, arma = () => { c.save(); c.translate(dx * 10, 2); c.rotate(a); c.beginPath(); c.roundRect(10, -6, 32, 11, 3); pone('#5d7280', 5); c.beginPath(); c.arc(12, 0, 8, 0, TAU); pone('#f2c9a0', 5); c.restore(); };
  c.beginPath(); c.ellipse(-10, 29 + p * 5, 9, 7, 0, 0, TAU); pone(TINTA, 0.1); c.beginPath(); c.ellipse(10, 29 - p * 5, 9, 7, 0, 0, TAU); pone(TINTA, 0.1); if (tras) arma();
  c.beginPath(); c.moveTo(-13, -14); c.lineTo(13, -14); c.quadraticCurveTo(30, 10, 27, 24); c.quadraticCurveTo(0, 33, -27, 24); c.quadraticCurveTo(-30, 10, -13, -14); pone(col); if (!eco) { c.save(); c.clip(); c.fillStyle = PAPEL; c.fillRect(-40, 9, 80, 6); c.fillStyle = TINTA; c.fillRect(-40, 17, 80, 3); c.restore(); }
  c.beginPath(); c.arc(0, -18, 17, 0, TAU); pone('#f2c9a0'); if (!eco && !tras) { c.fillStyle = TINTA; for (const s of [-1, 1]) { circ(c, s * 6 + dx * 6, -18, 3.2); c.fill(); } c.beginPath(); c.moveTo(-10 + dx * 5, -9); c.quadraticCurveTo(dx * 5, -15, 10 + dx * 5, -9); c.lineWidth = 5; c.strokeStyle = TINTA; c.stroke(); }
  if (gorro) { c.beginPath(); c.ellipse(0, -28, 34, 9, dx * 0.08, 0, TAU); pone(col); c.beginPath(); c.moveTo(-17, -29); c.quadraticCurveTo(-17, -52, -7, -50); c.quadraticCurveTo(0, -45, 7, -50); c.quadraticCurveTo(17, -52, 17, -29); c.closePath(); pone(col); if (!eco) { c.fillStyle = TINTA; c.fillRect(-16, -34, 32, 6); } }
  else { c.beginPath(); c.moveTo(-18, -20); c.quadraticCurveTo(-20, -40, -8, -36); c.lineTo(-4, -44); c.lineTo(2, -37); c.lineTo(9, -43); c.quadraticCurveTo(22, -36, 18, -20); c.quadraticCurveTo(0, -32, -18, -20); pone(TINTA, 3); }
  if (!tras) arma();
}
function eco(c, v, k, q) {
  const e = v.e, col = k.color(q.de), mio = q.de === v.yo, m = cinta(e, q)?.m; // lo que hará: su rastro futuro
  if (m && e.f === 'duelo') { c.fillStyle = col; for (let i = 1; i < 7; i++) { const t = e.t + i * 0.14; if (t * HZ > m.length / 3) break; const p = lee(m, t); c.globalAlpha = 0.75 - i * 0.1; circ(c, p.x, p.y + 20, 5.5 - i * 0.4); c.fill(); } c.globalAlpha = 1; }
  c.save(); c.translate(q.x, q.y); c.fillStyle = 'rgba(35,48,61,.2)'; c.beginPath(); c.ellipse(0, 30, 28, 9, 0, 0, TAU); c.fill(); c.globalAlpha = 0.85;
  c.beginPath(); const o = (v.t * 22) % 9; for (let y = -64 + o; y < 46; y += 9) c.rect(-62, y, 124, 6.2); c.clip(); pistolero(c, col, q.a, v.t + q.n, 0.7, true); c.restore();
  c.fillStyle = mio ? TINTA : PAPEL; circ(c, q.x, q.y + 8, 11); c.fill(); borde(c, 3); c.font = `800 15px Schibsted, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = mio ? PAPEL : TINTA; c.fillText(q.n, q.x, q.y + 9);
}
let restos = [];

export default {
  id: 'eco-de-ti', titulo: 'Eco de ti', frase: 'Lo que hagas en este duelo se repetirá en los siguientes como un eco que dispara.', min: 2, max: 4, plazas: 4, letra: 'Rye', cifras: 'Alfa Slab One', borde: 'rasgado', demo: 48,
  colores: { fondo: '#a8713c', panel: PAPEL, tinta: TINTA, acento: NARANJA, sobre: '#fff6e0', jugadores: ['#e2432a', '#1f8a9c', '#f7d23c', '#7a4fa8'] },
  mundo: { w: W, h: H }, margen: 1, interpolar: { jugadores: ['x', 'y', '~a'], ecos: ['x', 'y', '~a'], balas: ['x', 'y'] }, reglas,
  controles: { palanca: true, puntero: true, botones: [], texto: { palanca: 'Moverte', puntero: 'Apuntar y disparar' } },
  camara(v) { const j = v.e.jugadores[v.yo]; return v.vertical && j && v.fase !== 'fin' ? { x: lim(j.x, 420, 1180), y: lim(j.y, 400, 500), ancho: 800, alto: 960 } : { x: W / 2, y: H / 2 - 8, ancho: W + 20, alto: H + 40 }; },
  predecir(j, ent, dt, e) { if (j.vivo && e.f === 'duelo') mover(j, ent, dt); },
  marcador: (e, id) => ({ puntos: e.jugadores[id]?.puntos ?? 0 }), puntosTexto: p => (p === 1 ? '1 punto' : `${p} puntos`),
  alEmpezar() { restos = []; },
  dibujar(c, v, k) {
    const { e } = v, s = v.visible; c.fillStyle = '#a8713c'; c.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0); c.fillStyle = '#9c6532'; for (let x = Math.floor(s.x0 / 90) * 90; x < s.x1; x += 90) c.fillRect(x, s.y0, 40, s.y1 - s.y0); c.drawImage(k.capa('patio', W, H, patio), 0, 0, W, H);
    restos = restos.filter(q => (q.t += v.dt) < 6); for (const q of restos) { c.save(); const f = Math.min(1, q.t * 3); c.globalAlpha = Math.min(1, (6 - q.t) * 2); c.translate(q.x + Math.cos(q.a) * 70 * f, q.y + Math.sin(q.a) * 50 * f - Math.sin(f * Math.PI) * 60 + 18); c.rotate(f * 5); c.beginPath(); c.ellipse(0, 0, 34, 9, 0, 0, TAU); c.fillStyle = q.c; c.fill(); borde(c, 5); c.beginPath(); c.roundRect(-16, -22, 32, 20, 9); c.fill(); borde(c, 5); c.restore(); }
    const l = MUROS.map(q => [q[1] + q[3] / 2 - 20, () => muro(c, q)]); for (const q of e.ecos) if (q.vivo) l.push([q.y, () => eco(c, v, k, q)]);
    for (const id of vivos(e)) { const j = e.jugadores[id]; l.push([j.y + 1, () => { c.save(); c.translate(j.x, j.y); if (id === v.yo) { c.setLineDash([14, 11]); c.lineDashOffset = -v.t * 40; c.beginPath(); c.ellipse(0, 24, 52, 26, 0, 0, TAU); borde(c, 7, '#fff6e0'); c.setLineDash([]); } c.fillStyle = 'rgba(35,48,61,.4)'; c.beginPath(); c.ellipse(0, 30, 34, 12, 0, 0, TAU); c.fill(); if (j.inm > 0 && Math.sin(v.t * 40) > 0) c.globalAlpha = 0.5; c.scale(1.14, 1.14); pistolero(c, k.color(id), j.a, v.t, Math.min(1, Math.hypot(j.vx, j.vy) / 150), false, j.gorro); c.restore(); if (!v.demo) k.etiqueta(c, j.x, j.y + 58, id, { tam: 22, color: TINTA, borde: '#fff6e0' }); }]); }
    l.sort((a, b) => a[0] - b[0]); for (const q of l) q[1]();
    for (const b of e.balas) { const a = Math.atan2(b.vy, b.vx); c.save(); c.translate(b.x, b.y); c.rotate(a); c.lineCap = 'round'; c.lineWidth = 17; c.strokeStyle = TINTA; c.beginPath(); c.moveTo(-20, 0); c.lineTo(6, 0); c.stroke(); c.lineWidth = b.eco ? 8 : 10; c.strokeStyle = k.color(b.de); c.stroke(); circ(c, 6, 0, 4); c.fillStyle = '#fff'; c.fill(); c.restore(); }
    // rollo de cinta: cuánto queda de este duelo
    const w = 520, x = 800 - w / 2, f = e.f === 'rebobina' ? Math.max(0, 1 - e.t / (REBO - 0.2)) : lim(e.t / DURA, 0, 1); c.fillStyle = TINTA; c.beginPath(); c.roundRect(x - 78, 2, w + 156, 36, 9); c.fill(); c.fillStyle = '#54697a'; c.fillRect(x, 13, w, 14); c.fillStyle = NARANJA; c.fillRect(x, 13, w * f, 14); for (let i = 0; i <= 12; i++) { c.fillStyle = TINTA; c.fillRect(x + w * i / 12 - 2, 13, 4, 14); }
    for (const q of [x - 38, x + w + 38]) { c.save(); c.translate(q, 20); c.rotate(e.f === 'rebobina' ? -v.t * 22 : v.t * 3); circ(c, 0, 0, 14); c.fillStyle = PAPEL; c.fill(); c.fillStyle = TINTA; for (let i = 0; i < 3; i++) { circ(c, Math.cos(i * TAU / 3) * 7, Math.sin(i * TAU / 3) * 7, 3.6); c.fill(); } c.restore(); }
  },
  encima(c, v, k) {
    const e = v.e; if (e.f !== 'rebobina' || v.fase !== 'juego') return; const s = v.visible; c.fillStyle = 'rgba(233,223,199,.34)'; c.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0); c.fillStyle = 'rgba(255,246,224,.55)'; for (let i = 0; i < 7; i++) { const y = s.y0 + ((i * 263 - v.t * 1500) % (s.y1 - s.y0) + (s.y1 - s.y0)) % (s.y1 - s.y0); c.fillRect(s.x0, y, s.x1 - s.x0, 5 + (i % 3) * 7); }
    const x = (s.x0 + s.x1) / 2, y = 440, t = Math.min(s.x1 - s.x0, 1400); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; for (const [q, g, dy] of [[`Duelo ${e.acto + 1} de ${ACTOS}`, t * 0.085, 0], ['Vuelven tus ecos', t * 0.042, t * 0.085]]) { c.font = `${g}px ${k.letra}`; c.lineWidth = g * 0.24; c.strokeStyle = TINTA; c.strokeText(q, x, y + dy); c.fillStyle = dy ? '#ffd98a' : '#fff6e0'; c.fillText(q, x, y + dy); } for (const g of [-1, 0]) { c.beginPath(); const q = x + g * 58 + 26 - (v.t * 90) % 14; c.moveTo(q + 28, y - t * 0.12); c.lineTo(q - 24, y - t * 0.12 + 30); c.lineTo(q + 28, y - t * 0.12 + 60); c.closePath(); c.fillStyle = NARANJA; c.fill(); borde(c, 8); }
  },
  alEvento({ t, d }, v, k) {
    const yo = v.yo;
    if (t === 'tiro') { k.sonar((s, q, tono, { nota, soplo }) => { soplo(s, q, { de: 3000, a: 300, dur: 0.12, vol: 0.55, filtro: 'lowpass' }); nota(s, q, { de: 340 * tono, a: 70, dur: 0.1, vol: 0.4, onda: 'square' }); }, { x: d.x, vol: d.eco ? 0.22 : d.id === yo ? 0.8 : 0.4, tono: d.eco ? 1.6 : 1 }); k.estallido({ x: d.x + Math.cos(d.a) * 14, y: d.y + Math.sin(d.a) * 14, n: d.eco ? 3 : 7, color: ['#fff6e0', '#ffc23d', NARANJA], forma: 'chispa', vel: 420, vida: 0.2, tam: 13, rumbo: d.a, abanico: 1 }); if (!d.eco) k.estallido({ x: d.x, y: d.y, n: 2, color: '#fff6e0', forma: 'humo', vel: 60, tam: 14, vida: 0.4 }); if (d.id === yo && !d.eco) k.sacudir(0.2); }
    else if (t === 'rebote') { k.sonar('tic', { x: d.x, tono: 1.6, vol: 0.4 }); k.estallido({ x: d.x, y: d.y, n: 4, color: '#fff6e0', forma: 'chispa', vel: 260, vida: 0.2, tam: 8 }); }
    else if (t === 'gorro') { restos.push({ x: d.x, y: d.y - 30, a: d.a, t: 0, c: k.color(d.id) }); k.sonar('empuje', { x: d.x }); k.sonar('salto', { x: d.x, tono: 1.4 }); k.sacudir(d.id === yo ? 0.6 : 0.25); k.estallido({ x: d.x, y: d.y - 30, n: 14, color: ['#fff6e0', '#ffc23d'], forma: 'estrella', vel: 460, tam: 14 }); k.anillo({ x: d.x, y: d.y - 20, color: '#fff6e0', a: 110, grosor: 14 }); if (d.id === yo || d.de === yo) k.rotulo({ x: lim(d.x, 260, 1340), y: Math.max(130, d.y - 90), texto: d.id === yo ? '¡Tu sombrero!' : '¡Sin sombrero! +1', color: k.color(d.de), borde: TINTA, tam: 44, vida: 0.9 }); }
    else if (t === 'cae') {
      const col = k.color(d.id); k.sonar('golpe', { x: d.x }); k.sonar('caida', { x: d.x, vol: 0.5 }); k.sacudir(d.id === yo ? 0.9 : 0.5); k.acercar(0.04); k.estallido({ x: d.x, y: d.y, n: 26, color: [col, '#fff6e0', TINTA], vel: 640, tam: 16, rumbo: d.a, abanico: 2.4 }); k.estallido({ x: d.x, y: d.y + 10, n: 12, color: ['#e3b478', '#fff6e0'], forma: 'humo', vel: 200, vida: 1, tam: 32 }); k.anillo({ x: d.x, y: d.y, color: '#fff6e0', a: 190, grosor: 22 });
      if (d.de === yo) k.sonar('moneda'); const txt = d.id === yo ? (d.eco ? '¡Te dio un eco!' : '¡Caíste!') : d.de === yo ? (d.eco ? '¡Tu eco acertó! +3' : '¡Le diste! +3') : `${k.nombre(d.de)} +3`; k.rotulo({ x: lim(d.x, 330, 1270), y: Math.max(130, d.y - 90), texto: txt, color: k.color(d.de), borde: TINTA, tam: d.id === yo || d.de === yo ? 58 : 36, vida: 1.2 });
    }
    else if (t === 'rompe') { k.sonar('roto', { x: d.x, vol: d.de === yo ? 0.6 : 0.25 }); k.estallido({ x: d.x, y: d.y, n: 14, color: [k.color(d.id), '#fff6e0'], forma: 'cuadro', vel: 380, tam: 11 }); k.anillo({ x: d.x, y: d.y, color: k.color(d.id), a: 80, grosor: 10 }); }
    else if (t === 'vuelve') { k.anillo({ x: d.x, y: d.y, color: k.color(d.id), de: 90, a: 15, grosor: 9, vida: 0.35 }); k.sonar('gota', { x: d.x, vol: 0.25, tono: 0.7 }); }
    else if (t === 'apaga') k.estallido({ x: d.x, y: d.y, n: 8, color: k.color(d.id), forma: 'humo', vel: 90, tam: 16 });
    else if (t === 'queda') { k.sonar('campana', { x: d.x, tono: 1.5, vol: 0.6 }); k.rotulo({ x: lim(d.x, 330, 1270), y: Math.max(130, d.y - 90), texto: d.id === yo ? '¡En pie! +1' : 'En pie +1', color: k.color(d.id), borde: TINTA, tam: 40, vida: 1 }); }
    else if (t === 'rebobina') { restos = []; k.sonar((s, q, tono, { nota, soplo }) => { for (let i = 0; i < 22; i++) nota(s, q + i * 0.065, { de: 500 + i * 70 + (i % 2) * 260, a: 900 + i * 60, dur: 0.06, vol: 0.09, onda: 'sawtooth' }); soplo(s, q, { de: 900, a: 5000, dur: 1.5, vol: 0.22 }); }); }
    else if (t === 'acto' && d.n > 1) { k.sonar('campana', { tono: 1 }); k.sonar('ya', { vol: 0.5 }); }
  },
};
