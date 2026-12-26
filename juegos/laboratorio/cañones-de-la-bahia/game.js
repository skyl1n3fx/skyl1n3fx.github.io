// Cañones de la bahía: todos apuntan a la vez, disparan a la vez, y cada bala se come un trozo de isla.
const W = 1600, H = 900, PX = 8, N = W / PX + 1, G = 640, VMAX = 1120, MAR0 = 772, TAU = Math.PI * 2, TINTA = '#1c3144', ROJO = '#d1495b', CREMA = '#fff0d9', CORAZONES = 4, BOCA = 58;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), acota = (v, a, b) => Math.max(a, Math.min(b, v)), vivos = e => Object.keys(e.jugadores).filter(id => e.jugadores[id].vivo);
const alto = (s, x) => { const i = acota(x / PX, 0, N - 1), a = Math.floor(i), b = Math.min(N - 1, a + 1); return s[a] + (s[b] - s[a]) * (i - a); };
const boca = (j, ang) => ({ x: j.x + Math.cos(ang) * BOCA, y: j.y - 30 + Math.sin(ang) * BOCA }), rapidez = f => 330 + f * (VMAX - 330);
const vuela = (b, dt, v) => { b.vx += v * 235 * dt; b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt; };
function turno(e, u) { e.turno++; e.paso = 'apunta'; e.t = e.turno === 1 ? 11 : 9; e.viento = Math.round(acota(e.turno === 1 ? u.entre(-0.35, 0.35) : e.viento * 0.4 + u.entre(-0.9, 0.9), -1, 1) * 20) / 20; if (e.turno > 5) e.meta = Math.max(430, e.meta - 48); for (const id in e.jugadores) e.jugadores[id].listo = false; if (e.turno % 2 === 0 && !e.caja) e.caja = { x: Math.round(u.entre(420, W - 420)), y: Math.round(u.entre(190, 330)) }; u.emitir('turno', { n: e.turno, sube: e.turno > 5 }); }
function hiere(e, id, n, u, por) { const j = e.jugadores[id]; if (!j.vivo) return; j.vidas = Math.max(0, j.vidas - n); if (por && por !== id && e.jugadores[por]) e.jugadores[por].dado += n; u.emitir('duele', { id, n, x: j.x, y: j.y, por }); if (j.vidas <= 0) cae(e, id, u, 'revienta'); }
function cae(e, id, u, como) { const j = e.jugadores[id]; if (!j.vivo) return; j.vivo = false; j.vidas = 0; j.orden = e.turno; u.emitir(como, { id, x: j.x, y: Math.min(j.y, e.mar) }); }
function explota(e, x, y, R, u, d) {
  let toca = false; const s = e.suelo.slice(); for (let i = 0; i < N; i++) { const dx = i * PX - x; if (Math.abs(dx) >= R) continue; const h = Math.sqrt(R * R - dx * dx); if (s[i] < y - h - 10) { s[i] = Math.round(s[i] + h * 1.5); toca = true; } else if (y + h > s[i]) { s[i] = Math.round(y + h); toca = true; } } if (toca) e.suelo = s.map(v => Math.min(v, H + 60)); u.emitir('boom', { x, y, R, d });
  for (const id of vivos(e)) { const j = e.jugadores[id], c = { x: j.x, y: j.y - 24 }, q = Math.hypot(c.x - x, c.y - y) || 1; if (q > R + 42) continue; j.vx += (c.x - x) / q * 210 * (1.2 - q / (R + 42)); j.vy = -170; j.aire = true; hiere(e, id, q < 46 ? 2 : 1, u, d); }
}

const reglas = {
  crear(u, { n }) {
    const e = { jugadores: {}, suelo: Array(N).fill(H + 60), balas: [], caja: null, viento: 0, mar: MAR0, meta: MAR0, turno: 0, paso: 'apunta', t: 9, nb: 0, sitios: [] };
    const hueco = (W - 300) / Math.max(1, n - 1), islas = []; for (let i = 0; i < n; i++) islas.push({ x: Math.round(150 + i * hueco + u.entre(-14, 14)), y: Math.round(u.entre(430, 640)), a: 86, p: 120 }); e.sitios = islas.map(q => q.x);
    if (n < 4) for (let i = 0; i < n - 1; i++) islas.push({ x: 150 + hueco * (i + 0.5) + u.entre(-50, 50), y: u.entre(430, 600), a: n === 2 ? 60 : 30, p: 105 });
    for (let i = 0; i < N; i++) { const x = i * PX; for (const q of islas) { const d = Math.max(0, Math.abs(x - q.x) - q.a) / q.p, y = q.y + d ** 1.7 * (H + 40 - q.y) + (d > 0 ? Math.sin(x * 0.05 + q.x) * 12 : 0); e.suelo[i] = Math.round(Math.min(e.suelo[i], y)); } } return e;
  },
  entrar(e, j, u) { const x = e.sitios[j.i % e.sitios.length] ?? W / 2; e.jugadores[j.id] = { x, y: alto(e.suelo, x), vx: 0, vy: 0, aire: false, vidas: j.tarde ? 0 : CORAZONES, vivo: !j.tarde, orden: 0, ang: x < W / 2 ? -0.8 : -Math.PI + 0.8, fza: 0.5, listo: false, triple: false, dado: 0 }; },
  salir(e, id) { delete e.jugadores[id]; }, activo: (e, id) => !!e.jugadores[id]?.vivo,
  empezar(e, u) { turno(e, u); },
  validarEntrada(m, b) { const n = (v, a, c, d) => (Number.isFinite(v) ? acota(v, a, c) : d); return { ...b, ang: n(m.ang, -4, 4, null), fza: n(m.fza, 0, 1, null), listo: m.listo === true, tn: n(m.tn, 0, 999, 0) }; },
  tick(e, dt, ent, u) {
    if (e.mar > e.meta) e.mar = Math.max(e.meta, e.mar - 26 * dt); const V = vivos(e);
    for (const id of V) {
      const j = e.jugadores[id], m = ent[id]; if (e.paso === 'apunta' && m && m.tn === e.turno && Number.isFinite(m.ang) && Number.isFinite(m.fza)) { j.ang = m.ang; j.fza = m.fza; if (m.listo && !j.listo) u.emitir('listo', { id, x: j.x, y: j.y }); j.listo = m.listo; }
      const s = alto(e.suelo, j.x); if (j.y < s - 2 || j.aire) { j.vy += 900 * dt; j.y += j.vy * dt; if (j.y >= s && j.vy >= 0) { if (j.vy > 260) u.emitir('cae', { x: j.x, y: s }); j.y = s; j.vy = 0; j.aire = false; } } else j.y = s;
      const pend = alto(e.suelo, j.x + 12) - alto(e.suelo, j.x - 12); if (!j.aire) { if (Math.abs(pend) > 26) j.vx += Math.sign(pend) * 330 * dt; j.vx *= Math.exp(-dt * 5); } j.x = acota(j.x + j.vx * dt, 24, W - 24); if (j.y > e.mar + 4) cae(e, id, u, 'hunde');
    }
    if (e.paso === 'apunta') {
      e.t -= dt; if (V.length && V.every(id => e.jugadores[id].listo)) e.t = Math.min(e.t, 0.45);
      if (e.t <= 0) { e.paso = 'vuelo'; e.t = 1.1; for (const id of V) { const j = e.jugadores[id]; for (const k of j.triple ? [-0.11, 0, 0.11] : [0]) { const b = boca(j, j.ang), v = rapidez(j.fza); e.balas.push({ id: ++e.nb, d: id, x: b.x, y: b.y, vx: Math.cos(j.ang + k) * v, vy: Math.sin(j.ang + k) * v, t: 0 }); } j.triple = false; u.emitir('fuego', { id, x: j.x + Math.cos(j.ang) * BOCA, y: j.y - 30 + Math.sin(j.ang) * BOCA, a: j.ang }); } }
      return;
    }
    const q = dt / 3; for (let k = 0; k < 3; k++) for (const b of e.balas) {
      if (b.fin) continue; vuela(b, q, e.viento); b.t += q; if (b.x < -500 || b.x > W + 500) { b.fin = true; continue; }
      const o = e.balas.find(o => o !== b && !o.fin && o.d !== b.d && dist(o, b) < 34); if (o) { b.fin = o.fin = true; u.emitir('duelo', { x: (o.x + b.x) / 2, y: (o.y + b.y) / 2 }); continue; }
      if (e.caja && dist(e.caja, b) < 52) { u.emitir('premio', { ...e.caja, id: b.d }); if (e.jugadores[b.d]) e.jugadores[b.d].triple = true; e.caja = null; b.fin = true; continue; }
      if (V.some(id => { const j = e.jugadores[id]; return j.vivo && (id !== b.d || b.t > 0.3) && Math.hypot(b.x - j.x, b.y - j.y + 26) < 40; }) || (b.x >= 0 && b.x <= W && b.y > alto(e.suelo, b.x) && b.y < e.mar + 20)) { b.fin = true; explota(e, Math.round(b.x), Math.round(b.y), 78, u, b.d); }
      else if (b.y > e.mar) { b.fin = true; u.emitir('agua', { x: b.x, y: e.mar }); }
    }
    e.balas = e.balas.filter(b => !b.fin); if (!e.balas.length && !V.some(id => e.jugadores[id].aire && e.jugadores[id].vivo)) { e.t -= dt; if (e.t <= 0 && vivos(e).length > 1) turno(e, u); }
  },
  resultado(e) {
    const V = vivos(e); if (V.length > 1 || e.balas.length || (e.paso === 'vuelo' && V.length && e.t > 0.6)) return null; const p = {}, ids = Object.keys(e.jugadores), m = Math.max(...ids.map(id => e.jugadores[id].orden)); for (const id of ids) p[id] = e.jugadores[id].dado;
    return { puntos: p, ganadores: V.length ? V : ids.filter(id => e.jugadores[id].orden === m), frase: V.length ? '' : 'Se hundieron a la vez.' };
  },
  // Prueba tiros mentalmente y elige el mejor, pero el pulso le tiembla: afina con cada turno
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id], s = { x: 0, y: 0, px: null, py: null, p: false, ang: m.ang ?? j?.ang ?? 0, fza: m.fza ?? 0.5, listo: false, tn: e.turno }; if (!j?.vivo || e.paso !== 'apunta') return s;
    if (m.turno !== e.turno) {
      m.turno = e.turno; m.espera = u.entre(1.6, 5.5); const O = vivos(e).filter(o => o !== id); if (!O.length) return s; if (!e.jugadores[m.presa]?.vivo || u.rng() < 0.25) { m.presa = u.elige(O); m.n = 0; } m.n = (m.n ?? 0) + 1; const cajon = e.caja && u.rng() < 0.22, o = cajon ? { x: e.caja.x, y: e.caja.y + 26 } : e.jugadores[m.presa]; let mejor = 1e9;
      for (let i = 0; i < 70; i++) { const dir = o.x > j.x ? 1 : -1, a = -u.entre(0.25, 1.4), ang = dir > 0 ? a : -Math.PI - a, f = u.entre(0.15, 1), b = boca(j, ang), v = rapidez(f); b.vx = Math.cos(ang) * v; b.vy = Math.sin(ang) * v; let d = 1e9; for (let t = 0; t < 4; t += 0.04) { vuela(b, 0.04, e.viento); d = Math.min(d, Math.hypot(b.x - o.x, b.y - o.y + 26)); if (b.y > e.mar || (b.x > 0 && b.x < W && b.y > alto(e.suelo, b.x))) break; } if (d < mejor) { mejor = d; m.a1 = ang; m.f1 = f; } }
      const t = 0.17 * 0.78 ** (m.n - 1) + 0.03, g = () => u.rng() + u.rng() - 1; m.a1 += g() * t * 1.6; m.f1 = acota(m.f1 + g() * t * 1.5, 0, 1); m.ang = m.a1; m.fza = m.f1;
    }
    m.espera -= dt; s.ang = m.ang; s.fza = m.fza; s.listo = m.espera < 0; return s;
  },
  // Lo que apunta cada cual es secreto hasta que suenan los cañones
  instantanea(e, para) { if (e.paso !== 'apunta') return e; const js = {}; for (const id in e.jugadores) js[id] = id === para ? e.jugadores[id] : { ...e.jugadores[id], ang: e.jugadores[id].x < W / 2 ? -0.7 : -Math.PI + 0.7, fza: 0.5 }; return { ...e, jugadores: js }; },
  restaurar: e => e,
};

// ---------------------------------------------------------------- dibujo: cartel de viajes de los años treinta
const TECLA = { ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', ArrowUp: 'mas', KeyW: 'mas', ArrowDown: 'menos', KeyS: 'menos', Space: 'fija', Enter: 'fija' }, teclas = new Set(); let oye = false, movio = false;
function oido() { if (oye) return; oye = true; addEventListener('pointermove', () => { movio = true; }); addEventListener('keydown', e => { const t = TECLA[e.code]; if (!t || /INPUT|BUTTON/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (t !== 'fija' || !e.repeat) teclas.add(t); }); addEventListener('keyup', e => { if (TECLA[e.code] !== 'fija') teclas.delete(TECLA[e.code]); }); addEventListener('blur', () => teclas.clear()); }
let mira = { tn: 0, ang: -0.8, fza: 0.5, listo: false, pone: false, ini: null }, estelas = {}, mia = [], nubes = [], hojas = [];
const circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); }, dado = s => () => (s = (s * 16807) % 2147483647) / 2147483647, linea = (c, g, col) => { c.lineWidth = g; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
function cielo(c, v) {
  const s = v.visible, sx = 1130, sy = 455; c.fillStyle = '#f0c7a0'; c.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0); for (const [q, col] of [[900, '#f3cfa6'], [680, '#f6d8ae'], [480, '#fae2b7'], [330, '#fdecc6']]) { circ(c, sx, sy, q); c.fillStyle = col; c.fill(); }
  c.fillStyle = 'rgba(255,246,220,.55)'; for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + v.t * 0.012; c.beginPath(); c.moveTo(sx, sy); c.arc(sx, sy, 1700, a, a + 0.09); c.fill(); } circ(c, sx, sy, 205); c.fillStyle = '#ef7b4d'; c.fill(); c.save(); c.clip(); c.fillStyle = '#e45f4a'; c.fillRect(sx - 210, sy + 40, 420, 200); c.fillStyle = '#fdecc6'; for (let i = 0; i < 6; i++) c.fillRect(sx - 210, sy + 30 + i * 32, 420, 4 + i * 3); c.restore();
  // costa lejana con su faro
  const z = dado(9); for (const [y, col, al] of [[700, '#c98d86', 190], [735, '#7f7d8c', 120]]) { c.fillStyle = col; c.beginPath(); c.moveTo(s.x0, H); for (let x = Math.floor(s.x0 / 130) * 130 - 130; x <= s.x1 + 130; x += 130) c.lineTo(x, y - (0.3 + 0.7 * Math.abs(Math.sin(x * 0.0071 + y))) * al); c.lineTo(s.x1, H); c.fill(); } c.save(); c.translate(222, 0); c.fillStyle = CREMA; c.beginPath(); c.moveTo(556, 745); c.lineTo(566, 560); c.lineTo(594, 560); c.lineTo(604, 745); c.fill(); c.fillStyle = ROJO; c.fillRect(561, 640, 38, 28); c.fillRect(564, 590, 32, 22); c.fillRect(558, 552, 44, 9); c.fillStyle = TINTA; c.fillRect(569, 530, 22, 22); c.beginPath(); c.moveTo(562, 531); c.lineTo(598, 531); c.lineTo(580, 510); c.fill(); c.restore();
}
// El viento se ve: nubes, rachas y hojas corren a su velocidad
function viento(c, v) {
  const e = v.e, s = v.visible, an = s.x1 - s.x0, w = e.viento; if (!nubes.length) for (let i = 0; i < 9; i++) nubes.push({ x: Math.random() * W, y: 70 + i * 34, l: 90 + Math.random() * 130, p: 0.5 + Math.random() * 0.6 }); if (!hojas.length) for (let i = 0; i < 26; i++) hojas.push({ x: Math.random() * W, y: 80 + Math.random() * 560, f: Math.random() * 9, q: 0.7 + Math.random() * 0.7 });
  const vuelta = (x, m) => (x < s.x0 - m ? x + an + 2 * m : x > s.x1 + m ? x - an - 2 * m : x);
  for (const n of nubes) { n.x = vuelta(n.x + w * 150 * n.p * v.dt, 260); c.fillStyle = '#fff6e4'; c.beginPath(); c.roundRect(n.x - n.l, n.y, n.l * 2, 19, 10); c.roundRect(n.x - n.l * 0.55, n.y - 16, n.l * 1.25, 22, 11); c.roundRect(n.x - n.l * 0.2, n.y + 13, n.l * 1.5, 13, 7); c.fill(); }
  for (const h of hojas) { h.x = vuelta(h.x + w * 520 * h.q * v.dt, 40); const y = h.y + Math.sin(v.t * 2.2 + h.f) * 16, l = Math.abs(w) * 78 * h.q; c.beginPath(); c.moveTo(h.x, y); c.quadraticCurveTo(h.x - Math.sign(w) * l * 0.5, y - 6, h.x - Math.sign(w) * l, y + 3); linea(c, 3.5, 'rgba(255,250,236,.85)'); c.save(); c.translate(h.x, y); c.rotate(v.t * 3 * h.q + h.f); c.fillStyle = h.f > 4 ? ROJO : '#2f7f78'; c.beginPath(); c.ellipse(0, 0, 9, 4, 0, 0, TAU); c.fill(); c.restore(); }
}
function mar(c, v, cerca) { // olas de escama
  const s = v.visible, m = v.e.mar; for (const [d, col, vel, al] of cerca ? [[14, '#2a6076', 34, 1], [58, '#24566b', -46, 1], [110, '#204b60', 60, 1], [175, '#1c4055', -70, 1], [250, '#1e384d', 80, 1], [340, TINTA, -60, 1]].filter(q => m + q[0] < s.y1 + 20) : [[-14, '#3f8b93', -20, 1]]) { const y = m + d; c.fillStyle = col; c.globalAlpha = al; c.beginPath(); c.moveTo(s.x0, s.y1 + 5); const p = 74, o = ((v.t * vel + d * 7) % p + p) % p; for (let x = Math.floor(s.x0 / p) * p - p + o; x < s.x1 + p; x += p) { c.lineTo(x, y + 9); c.quadraticCurveTo(x + p * 0.5, y - 17 + Math.sin(v.t * 1.6 + x * 0.01 + d) * 5, x + p, y + 9); } c.lineTo(s.x1, s.y1 + 5); c.fill(); c.globalAlpha = 1; { c.beginPath(); for (let x = Math.floor(s.x0 / p) * p - p + o; x < s.x1 + p; x += p) { c.moveTo(x + 12, y + 3); c.quadraticCurveTo(x + p * 0.5, y - 12 + Math.sin(v.t * 1.6 + x * 0.01 + d) * 5, x + p - 12, y + 3); } linea(c, 3.5, 'rgba(255,240,217,.6)'); } }
}
function islas(c, v) { // al romperse asoman los estratos
  const s = v.e.suelo, linde = () => { c.beginPath(); c.moveTo(0, H + 80); for (let i = 0; i < N; i++) c.lineTo(i * PX, s[i]); c.lineTo(W, H + 80); c.closePath(); }; c.save(); linde(); c.clip(); c.fillStyle = '#e8a765'; c.fillRect(0, 0, W, H + 80); const E = ['#d98a55', '#f2c283', '#c56a4b', '#e8a765', '#a4524a', '#d98a55', '#7e4349'];
  for (let i = 0; i < 16; i++) { c.fillStyle = E[i % 7]; c.beginPath(); const y = 440 + i * 34; c.moveTo(0, y); for (let x = 0; x <= W; x += 40) c.lineTo(x, y + Math.sin(x * 0.012 + i * 1.7) * 13); c.lineTo(W, H + 80); c.lineTo(0, H + 80); c.fill(); }
  linde(); linea(c, 40, '#2f7f78'); linde(); linea(c, 17, '#58a98a'); c.restore(); linde(); linea(c, 6, TINTA);
}
function canon(c, v, k, id, j, ang) {
  const yo = id === v.yo, col = k.color(id), z = v.vertical ? 1.55 : 1.12, izq = Math.cos(ang) < 0, w = v.e.viento; c.save(); c.translate(j.x, j.y); if (!j.vivo) { c.restore(); return; }
  c.scale(z, z); const rec = estelas['r' + id] ? Math.max(0, 1 - (v.t - estelas['r' + id]) / 0.35) : 0;
  // bandera: marca el viento
  c.save(); c.translate(izq ? 27 : -27, 0); c.beginPath(); c.moveTo(0, 2); c.lineTo(0, -88); linea(c, 9, TINTA); linea(c, 3.5, CREMA); const f = Math.abs(w), dd = w < 0 ? -1 : 1; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(dd * i * 5.6 * (0.35 + f * 0.65), -86 + i * (1 - f) * 3.6 + Math.sin(v.t * (4 + f * 14) - i * 0.9) * i * 0.75); for (let i = 8; i >= 0; i--) c.lineTo(dd * i * 5.6 * (0.35 + f * 0.65), -60 + i * (1 - f) * 3.6 + Math.sin(v.t * (4 + f * 14) - i * 0.9) * i * 0.75); c.closePath(); c.fillStyle = col; linea(c, 5, TINTA); c.fill(); c.restore();
  // capitana o capitán con su bicornio
  c.save(); c.translate(izq ? 20 : -20, -14 + Math.sin(v.t * 5 + j.x) * 1.4); c.fillStyle = TINTA; c.beginPath(); c.roundRect(-13, -8, 26, 24, 8); c.fill(); c.fillStyle = col; c.beginPath(); c.roundRect(-9.5, -5, 19, 20, 5); c.fill(); circ(c, 0, -17, 12.5); c.fillStyle = '#ffd9b8'; c.fill(); linea(c, 4, TINTA); c.fillStyle = TINTA; for (const s of [-4, 4]) { circ(c, s + (izq ? -3 : 3), -16, 2); c.fill(); } c.beginPath(); c.moveTo(-20, -22); c.quadraticCurveTo(0, -48, 20, -22); c.quadraticCurveTo(0, -29, -20, -22); c.fill(); c.fillStyle = col; circ(c, 0, -31, 4.5); c.fill(); c.restore();
  // cañón
  c.save(); c.translate(0, -27); c.rotate(ang); c.translate(-rec * 17, 0); c.beginPath(); c.moveTo(-20, -15); c.lineTo(44, -11); c.lineTo(46, -16); c.lineTo(56, -16); c.lineTo(56, 16); c.lineTo(46, 16); c.lineTo(44, 11); c.lineTo(-20, 15); c.quadraticCurveTo(-32, 0, -20, -15); c.closePath(); c.fillStyle = j.triple ? '#e9b44c' : '#46607a'; linea(c, 7, TINTA); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-16, -9, 58, 5); c.fillStyle = col; c.fillRect(2, -13, 9, 26); c.restore();
  for (const x of [-15, 15]) { circ(c, x, -11, 14); c.fillStyle = '#9a5b3a'; c.fill(); linea(c, 5, TINTA); circ(c, x, -11, 4); c.fillStyle = TINTA; c.fill(); }
  // corazones
  if (v.fase !== 'fin') for (let i = 0; i < CORAZONES; i++) { c.save(); c.translate((i - 1.5) * 23, -112); const l = i < j.vidas; c.scale(1.05, 1.05); c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-15, -3, -9, -14, 0, -6); c.bezierCurveTo(9, -14, 15, -3, 0, 8); c.closePath(); linea(c, 6, TINTA); c.fillStyle = l ? ROJO : '#c9b9a6'; c.fill(); c.restore(); }
  if (j.listo && v.e.paso === 'apunta') { c.save(); c.translate(0, -140); c.beginPath(); c.moveTo(-11, 0); c.lineTo(-3, 9); c.lineTo(13, -10); linea(c, 13, TINTA); linea(c, 6, '#8fe0a8'); c.restore(); } c.restore(); if (!v.demo) k.etiqueta(c, j.x, j.y + 28, id, { tam: 25, color: yo ? ROJO : TINTA, borde: CREMA });
}
function caja(c, v, q) { const y = q.y + Math.sin(v.t * 1.7) * 9; c.save(); c.translate(q.x, y); c.rotate(v.e.viento * 0.16); c.beginPath(); c.moveTo(-17, 8); c.lineTo(-30, -36); c.moveTo(17, 8); c.lineTo(30, -36); linea(c, 4, TINTA); c.beginPath(); c.arc(0, -38, 45, Math.PI, 0); for (let i = 0; i < 3; i++) c.quadraticCurveTo(45 - i * 30 - 15, -50, 15 - i * 30, -38); c.closePath(); c.fillStyle = ROJO; linea(c, 7, TINTA); c.fill(); c.save(); c.clip(); c.fillStyle = CREMA; c.fillRect(-15, -90, 30, 60); c.restore(); c.fillStyle = '#e9b44c'; c.beginPath(); c.roundRect(-24, 4, 48, 38, 5); linea(c, 7, TINTA); c.fill(); c.fillStyle = TINTA; for (const [x, z] of [[-11, 28], [11, 28], [0, 15]]) { circ(c, x, z, 6.5); c.fill(); } c.restore(); }

export default {
  id: 'cañones-de-la-bahia', titulo: 'Cañones de la bahía', frase: 'Todos apuntan a la vez. Calcula el viento y hunde las otras islas.', min: 2, max: 4, plazas: 4, letra: 'Righteous', borde: 'recto', demo: 13.2, cierre: 2.2,
  colores: { fondo: '#f0c7a0', panel: CREMA, tinta: TINTA, acento: ROJO, sobre: '#fff8ec', jugadores: ['#d1495b', '#2779b8', '#e9a13b', '#3d8f63'] },
  mundo: { w: W, h: H }, margen: 1, salto: 260, controles: { puntero: true, botones: [{ id: 'a', texto: 'Flechas', ayuda: 'Girar y dar fuerza. Espacio fija el tiro', teclas: ['Flechas'] }], texto: { puntero: 'Apuntar. Suelta para fijar el tiro' } },
  reglas, interpolar: { jugadores: ['x', 'y'], balas: ['x', 'y'] }, marcador: (e, id) => ({ puntos: e.jugadores[id]?.vidas ?? 0, fuera: !e.jugadores[id]?.vivo }), puntosTexto: p => (p ? `quitó ${p}` : 'no dio a nadie'),
  alEmpezar() { oido(); teclas.clear(); movio = false; mira = { tn: 0, ang: -0.8, fza: 0.5, listo: false, pone: false, ini: null }; estelas = {}; mia = []; },
  // Ratón: el cañón sigue al puntero y el clic fija. Dedo: arrastra desde cualquier sitio hacia donde quieras tirar
  leer(ent, v) {
    const e = v?.e, j = e?.jugadores?.[v.yo]; if (!j) return; if (mira.tn !== e.turno) { const nuevo = mira.tn === 0; mira.tn = e.turno; mira.listo = false; mira.pone = false; if (nuevo) { mira.ang = j.ang; mira.fza = j.fza; } }
    if (e.paso !== 'apunta' || v.fase !== 'juego') teclas.delete('fija');
    else if (teclas.size) { // teclado: gira, regula la fuerza y fija; el ratón vuelve a mandar cuando se mueve
      movio = false; const s = v.dt || 0.016, g = teclas.has('der') - teclas.has('izq'), f = teclas.has('mas') - teclas.has('menos'); if (g || f) { mira.listo = false; mira.ang = Math.atan2(Math.sin(mira.ang + g * 1.1 * s), Math.cos(mira.ang + g * 1.1 * s)); mira.fza = acota(mira.fza + f * 0.45 * s, 0, 1); } if (teclas.delete('fija')) mira.listo = !mira.listo;
    } else if (ent.px !== null && (movio || ent.p || mira.pone)) {
      const dedo = v.uso === 'tactil'; if (ent.p && !mira.pone) { mira.pone = true; mira.ini = { x: ent.px, y: ent.py }; mira.lejos = !dedo; mira.listo = false; }
      if (mira.pone || (!dedo && !mira.listo)) { const o = dedo ? mira.ini : { x: j.x, y: j.y - 30 }, dx = ent.px - o.x, dy = ent.py - o.y, d = Math.hypot(dx, dy), tope = dedo ? 135 / v.esc : 560; if (d > (dedo ? 14 / v.esc : 30)) { mira.lejos = true; mira.ang = Math.atan2(dy, dx); mira.fza = acota(d / tope, 0, 1); } }
      if (!ent.p && mira.pone) { mira.pone = false; mira.listo = !!mira.lejos; }
    }
    ent.ang = Math.round(mira.ang * 1000) / 1000; ent.fza = Math.round(mira.fza * 1000) / 1000; ent.listo = mira.listo; ent.tn = e.turno;
  },
  dibujar(c, v, k) {
    const { e } = v, yo = e.jugadores[v.yo], ap = e.paso === 'apunta' && v.fase !== 'fin'; cielo(c, v); viento(c, v); mar(c, v, false); islas(c, v); if (e.caja) caja(c, v, e.caja);
    // la estela de tu último tiro se queda para corregir
    if (yo?.vivo && ap && mia.length) { c.fillStyle = k.color(v.yo); c.globalAlpha = 0.6; for (const t of mia) for (let i = 0; i < t.length; i += 2) { circ(c, t[i].x, t[i].y, 4); c.fill(); } c.globalAlpha = 1; }
    const loc = mira.tn === e.turno && ap && v.fase === 'juego'; for (const id in e.jugadores) canon(c, v, k, id, e.jugadores[id], id === v.yo && loc ? mira.ang : e.jugadores[id].ang);
    if (yo?.vivo && loc) { const b = boca(yo, mira.ang), vel = rapidez(mira.fza); b.vx = Math.cos(mira.ang) * vel; b.vy = Math.sin(mira.ang) * vel; for (let i = 0; i < 13; i++) { for (let q = 0; q < 3; q++) vuela(b, 0.016, e.viento); const r = (v.vertical ? 13 : 10) * (1 - i * 0.055); circ(c, b.x, b.y, r + 4); c.fillStyle = TINTA; c.fill(); circ(c, b.x, b.y, r); c.fillStyle = mira.listo ? '#8fe0a8' : CREMA; c.fill(); }
      const z = v.vertical ? 1.6 : 1, x = yo.x - 62 * z, y = yo.y + 48; c.beginPath(); c.roundRect(x, y, 124 * z, 20 * z, 10 * z); c.fillStyle = TINTA; c.fill(); c.beginPath(); c.roundRect(x + 4, y + 4, Math.max(12, 116 * z * mira.fza), 20 * z - 8, 6 * z); c.fillStyle = mira.fza > 0.8 ? ROJO : '#e9b44c'; c.fill(); }
    for (const b of e.balas) { const t = (estelas[b.id] ??= (b.d === v.yo ? (mia.push([]), mia.at(-1)) : [])), u = t.at(-1); if (!u || dist(u, b) > 15) t.push({ x: b.x, y: b.y }); c.beginPath(); for (const p of t.slice(-22)) c.lineTo(p.x, p.y); linea(c, 13, 'rgba(255,248,232,.75)'); linea(c, 5, k.color(b.d)); circ(c, b.x, b.y, 15); c.fillStyle = TINTA; c.fill(); circ(c, b.x - 4, b.y - 5, 4.5); c.fillStyle = '#fff'; c.fill(); }
    mar(c, v, true);
  },
  hud(c, v, k, { w, h }) {
    const e = v.e; if (v.fase !== 'juego') return; const s = Math.min(1, w / 760), x = w / 2, y = v.vertical ? 116 : 32 + 40 * s, n = Math.round(Math.abs(e.viento) * 10), yo = e.jugadores[v.yo]; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    // veleta: flecha tan larga como fuerte sople
    c.save(); c.translate(x, y); c.scale(0.8 + 0.2 * s, 0.8 + 0.2 * s); c.fillStyle = TINTA; c.beginPath(); c.roundRect(-112, -21, 224, 42, 21); c.fill(); const l = 14 + Math.abs(e.viento) * 62, d = Math.sign(e.viento) || 1; if (n) { c.save(); c.translate(-26, 0); c.scale(d, 1); c.fillStyle = '#e9b44c'; c.beginPath(); c.moveTo(-l, -5); c.lineTo(l - 16, -5); c.lineTo(l - 16, -14); c.lineTo(l + 4, 0); c.lineTo(l - 16, 14); c.lineTo(l - 16, 5); c.lineTo(-l, 5); c.fill(); c.restore(); } c.fillStyle = CREMA; c.font = '800 17px Schibsted'; c.fillText(n ? String(n) : 'Sin viento', n ? 82 : 0, 1); c.restore();
    if (e.paso === 'apunta') { const t = Math.ceil(e.t), txt = !yo?.vivo ? 'Apuntan…' : mira.listo ? 'Fijado' : v.uso === 'tactil' ? 'Arrastra y suelta' : 'Apunta y haz clic', q = Math.min(38, w / 13); c.font = `${q}px ${k.letra}`; c.lineWidth = q * 0.26; c.strokeStyle = CREMA; c.fillStyle = t <= 3 ? ROJO : TINTA; const y2 = y + 26 + q * 0.75; c.strokeText(`${txt}  ${t}`, x, y2); c.fillText(`${txt}  ${t}`, x, y2);
      if (v.uso === 'tactil' && v.vertical && yo?.vivo) { const Y = h * 0.79, R = 74; c.setLineDash([12, 10]); circ(c, x, Y, R); linea(c, 4, 'rgba(255,240,217,.75)'); c.setLineDash([]); const l = mira.pone ? mira.fza * R : 18 + 26 * Math.abs(Math.sin(v.t * 2)), a = mira.ang, X = x + Math.cos(a) * l, Z = Y + Math.sin(a) * l; c.beginPath(); c.moveTo(x, Y); c.lineTo(X, Z); linea(c, 8, '#e9b44c'); circ(c, X, Z, 15); c.fillStyle = mira.listo ? '#8fe0a8' : '#e9b44c'; c.fill(); } }
  },
  alEvento({ t, d }, v, k) {
    const yo = d.id === v.yo;
    if (t === 'turno') { if (d.n > 1) k.sonar('silbato', { vol: 0.4 }); if (d.sube) { k.sonar('campana', { tono: 0.6 }); k.rotulo({ x: W / 2, y: 330, texto: '¡Sube la marea!', color: ROJO, borde: CREMA, tam: 74, vida: 1.5 }); } }
    else if (t === 'listo') k.sonar('clic', { x: d.x, tono: yo ? 1.2 : 0.8 });
    else if (t === 'fuego') { if (yo) mia = []; estelas['r' + d.id] = v.t; k.sonar('golpe', { x: d.x, tono: 0.6 }); k.sonar('pum', { x: d.x, tono: 1.6, vol: 0.4 }); k.estallido({ x: d.x, y: d.y, n: 14, color: ['#fff6e4', '#e6cdb0'], forma: 'humo', vel: 330, tam: 26, vida: 0.8, rumbo: d.a, abanico: 0.9 }); k.estallido({ x: d.x, y: d.y, n: 10, color: ['#e9b44c', ROJO], forma: 'chispa', vel: 760, tam: 9, vida: 0.3, rumbo: d.a, abanico: 0.6 }); k.sacudir(0.35); }
    else if (t === 'boom') { k.sonar('pum', { x: d.x }); k.sacudir(0.75); k.acercar(0.035); k.estallido({ x: d.x, y: d.y, n: 34, color: ['#d98a55', '#c56a4b', '#f2c283', '#58a98a'], forma: 'cuadro', vel: 760, vida: 1.1, tam: 15, grav: 1100, rumbo: -Math.PI / 2, abanico: 2.6 }); k.estallido({ x: d.x, y: d.y, n: 14, color: ['#fff6e4', '#ef7b4d', '#e6cdb0'], forma: 'humo', vel: 260, vida: 0.9, tam: 48 }); k.anillo({ x: d.x, y: d.y, color: CREMA, a: d.R * 1.9, grosor: 24 }); }
    else if (t === 'agua') { k.sonar('chof', { x: d.x }); k.estallido({ x: d.x, y: d.y, n: 28, color: [CREMA, '#3f8b93', '#a9d6d3'], vel: 620, vida: 0.9, tam: 12, grav: 1300, rumbo: -Math.PI / 2, abanico: 0.8 }); }
    else if (t === 'duele') { const m = d.por === v.yo && !yo; k.sonar('roto', { x: d.x, tono: 0.7 }); k.rotulo({ x: d.x, y: d.y - 150, texto: d.n > 1 ? (yo ? '¡De lleno!' : '¡En el blanco!') : `−${d.n}`, color: yo ? ROJO : m ? '#2f7f78' : TINTA, borde: CREMA, tam: yo || m ? 64 : 50, vida: 1.2 }); if (yo) k.sacudir(1); }
    else if (t === 'hunde') { k.sonar('chof', { x: d.x, tono: 0.6 }); k.sonar('caida', { x: d.x }); k.rotulo({ x: d.x, y: d.y - 90, texto: '¡Al agua!', color: CREMA, borde: TINTA, tam: 66, vida: 1.5 }); k.estallido({ x: d.x, y: d.y, n: 40, color: [CREMA, '#3f8b93', '#a9d6d3'], vel: 720, vida: 1.1, tam: 15, grav: 1200, rumbo: -Math.PI / 2, abanico: 1.3 }); k.sacudir(0.5); }
    else if (t === 'revienta') { k.sonar('caida', { x: d.x }); k.estallido({ x: d.x, y: d.y - 30, n: 26, color: [k.color(d.id), TINTA, '#9a5b3a'], forma: 'cuadro', vel: 820, vida: 1.2, tam: 17, grav: 1000 }); }
    else if (t === 'duelo') { k.sonar('roto', { x: d.x, tono: 1.4 }); k.sonar('pum', { x: d.x, tono: 2, vol: 0.4 }); k.estallido({ x: d.x, y: d.y, n: 30, color: [CREMA, '#e9b44c', ROJO], forma: 'estrella', vel: 640, tam: 16, vida: 0.7 }); k.rotulo({ x: d.x, y: d.y - 40, texto: '¡Choque!', color: TINTA, borde: CREMA, tam: 56 }); k.sacudir(0.4); }
    else if (t === 'premio') { k.sonar('moneda', { x: d.x }); k.sonar('roto', { x: d.x }); k.estallido({ x: d.x, y: d.y, n: 24, color: ['#e9b44c', ROJO, CREMA], forma: 'cuadro', vel: 520, tam: 13, grav: 600, vida: 0.9 }); k.rotulo({ x: d.x, y: d.y - 30, texto: `${yo ? 'Tu próximo tiro' : k.nombre(d.id)}: triple`, color: TINTA, borde: CREMA, tam: 46, vida: 1.5 }); }
    else if (t === 'cae') { k.sonar('empuje', { x: d.x }); k.estallido({ x: d.x, y: d.y, n: 9, color: '#e6cdb0', forma: 'humo', vel: 180, tam: 18 }); }
  },
};
