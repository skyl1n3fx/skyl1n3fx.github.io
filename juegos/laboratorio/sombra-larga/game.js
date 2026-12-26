// Sombra larga: vampiros en una plaza al sol. Solo la sombra de los edificios protege, y el sol no se está quieto.
const W = 1600, H = 1000, X0 = 130, X1 = 1470, Y0 = 120, Y1 = 900, CX = 800, CY = 510, r = 31, TAU = Math.PI * 2, NOCHE = '#3a2140', SOMBRA = '#7a4569', ARENA = '#f6bd6c', CAL = '#fff0d2', BRASA = '#e2482a';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), lim = (v, a, b) => Math.max(a, Math.min(b, v)), vivos = e => Object.keys(e.jugadores).filter(id => e.jugadores[id].vivo);

// Hacia dónde cae la sombra de un edificio, según el ángulo del sol y su altura
const caida = (e, b, a = e.sol) => { const l = b.z * b.alto * e.largo; return [Math.cos(a) * l, Math.sin(a) * l]; };
function corta(x, y, X, Y, b, m = 0) { // ¿el segmento toca el rectángulo?
  let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[x, X - x, b.x - b.w / 2 - m, b.x + b.w / 2 + m], [y, Y - y, b.y - b.h / 2 - m, b.y + b.h / 2 + m]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; } let a = (lo - p) / d, c = (hi - p) / d; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return false; } return true;
}
function aLaSombra(e, x, y, a = e.sol) {
  for (const b of e.casas) { if (b.z < 0.08) continue; const [dx, dy] = caida(e, b, a); if (corta(x, y, x - dx, y - dy, b)) return true; }
  for (const id in e.jugadores) { const j = e.jugadores[id]; if (!j.vivo && j.abre > 0 && Math.hypot(j.x - x, j.y - y) < 74) return true; } return false;
}
function mover(j, ent, dt, casas) {
  const f = 1 - Math.exp(-(j.suelto > 0 ? 2.2 : 12) * dt); j.vx += (ent.x * 310 - j.vx) * f; j.vy += (ent.y * 310 - j.vy) * f; j.x += j.vx * dt; j.y += j.vy * dt; if (Math.hypot(ent.x, ent.y) > 0.2) j.a = Math.atan2(ent.y, ent.x);
  j.x = lim(j.x, X0 + r, X1 - r); j.y = lim(j.y, Y0 + r, Y1 - r);
  for (const b of casas) if (b.z > 0.12) { const hw = b.w / 2 + r - 4, hh = b.h / 2 + r - 4, dx = j.x - b.x, dy = j.y - b.y; if (Math.abs(dx) < hw && Math.abs(dy) < hh) { if (hw - Math.abs(dx) < hh - Math.abs(dy)) j.x = b.x + Math.sign(dx || 1) * hw; else j.y = b.y + Math.sign(dy || 1) * hh; } }
  j.suelto = Math.max(0, j.suelto - dt); j.rec = Math.max(0, j.rec - dt);
}
function empujar(j, x, y, t) { j.vx += x; j.vy += y; j.suelto = Math.max(j.suelto, t); }

const reglas = {
  crear(u, { n }) {
    const casas = []; for (let f = 0; f < 3; f++) for (let c = 0; c < 4; c++) casas.push({ id: casas.length, x: Math.round(300 + c * 333 + u.entre(-38, 38)), y: Math.round(262 + f * 248 + u.entre(-22, 22)), w: Math.round(u.entre(125, 185)), h: Math.round(u.entre(84, 118)), alto: Math.round(u.entre(100, 150)), k: (c + f * 3) % 4, z: 0, meta: 0, av: 0 });
    const q = [...casas].sort(() => u.rng() - 0.5); for (let i = 0; i < Math.min(6, 2 + Math.ceil(n / 3)); i++) q[i].z = q[i].meta = 1;
    return { jugadores: {}, casas, sol: u.entre(0, TAU), giro: u.elige([-1, 1]), vel: 0.1, largo: 1.95, t: 0, obra: 5, vuelta: u.entre(18, 26), fuera: 0, vidas: n <= 3 ? 3 : 1 };
  },
  entrar(e, j) { const c = e.casas.filter(b => b.z > 0.5), b = c[j.i % c.length] || e.casas[0], [dx, dy] = caida(e, b), s = j.i >= c.length ? 1 : -1; e.jugadores[j.id] = { x: b.x + dx * 0.65 + dy * 0.12 * s, y: b.y + dy * 0.65 - dx * 0.12 * s, vx: 0, vy: 0, a: Math.PI / 2, vivo: !j.tarde, orden: j.tarde ? 0 : 99, calor: 0, sol: false, suelto: 0, rec: 0, abre: 0, vidas: e.vidas, inm: 0 }; },
  salir(e, id) { delete e.jugadores[id]; }, activo: (e, id) => !!e.jugadores[id]?.vivo,
  tick(e, dt, ent, u) {
    e.t += dt; const meta = e.giro * (0.17 + Math.min(0.2, e.t * 0.0028)); e.vel += (meta - e.vel) * (1 - Math.exp(-dt * 2)); e.sol = (e.sol + e.vel * dt) % TAU; e.largo = Math.max(0.62, 1.95 - e.t * 0.0165);
    if ((e.vuelta -= dt) <= 0) { e.vuelta = u.entre(13, 22); e.giro *= -1; u.emitir('vuelta', {}); }
    // Obras: un edificio tiembla y se hunde, otro brota
    if ((e.obra -= dt) <= 0) { e.obra = Math.max(4, 7 - e.t * 0.04); const altas = e.casas.filter(b => b.meta === 1 && b.av <= 0), quiere = Math.min(6, 2 + Math.ceil(vivos(e).length / 4)); if (altas.length) u.elige(altas).av = 1.5; const n = altas.length - 1, bajas = e.casas.filter(b => b.meta === 0 && b.z < 0.01); if (n < quiere && bajas.length) { const b = u.elige(bajas); b.meta = 1; u.emitir('brota', { x: b.x, y: b.y }); } }
    for (const b of e.casas) { if (b.av > 0 && (b.av -= dt) <= 0) { b.av = 0; b.meta = 0; u.emitir('hunde', { x: b.x, y: b.y }); } b.z = b.meta > b.z ? Math.min(1, b.z + dt * 0.75) : Math.max(b.meta, b.z - dt * 0.75); }
    for (const id in e.jugadores) {
      const j = e.jugadores[id], m = ent[id]; if (!m) continue;
      if (!j.vivo) { j.rec = Math.max(0, j.rec - dt); const ab = j.abre; j.abre = Math.max(0, j.abre - dt); const f = 1 - Math.exp(-6 * dt); j.vx += (m.x * 400 - j.vx) * f; j.vy += (m.y * 400 - j.vy) * f; j.x = lim(j.x + j.vx * dt, X0, X1); j.y = lim(j.y + j.vy * dt, Y0, Y1); if (Math.hypot(m.x, m.y) > 0.2) j.a = Math.atan2(m.y, m.x); if (m.pulso.a && j.rec <= 0 && ab <= 0) { j.abre = 1.6; j.rec = 5; u.emitir('abre', { id, x: j.x, y: j.y }); } continue; }
      mover(j, m, dt, e.casas); j.inm = Math.max(0, j.inm - dt);
      if (m.pulso.a && j.rec <= 0) { j.rec = 1.3; const l = Math.hypot(m.x, m.y), a = l > 0.2 ? Math.atan2(m.y, m.x) : j.a; j.a = a; empujar(j, Math.cos(a) * 600, Math.sin(a) * 600, 0.17); u.emitir('embiste', { id, x: j.x, y: j.y, a }); }
    }
    const V = vivos(e);
    for (let p = 0; p < V.length; p++) for (let q = p + 1; q < V.length; q++) {
      const a = e.jugadores[V[p]], b = e.jugadores[V[q]], d = dist(a, b) || 1; if (d > r * 2 + 4) continue; const nx = (b.x - a.x) / d, ny = (b.y - a.y) / d, h = Math.max(0, r * 2 - d) / 2; a.x -= nx * h; a.y -= ny * h; b.x += nx * h; b.y += ny * h;
      const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny, imp = va - vb; if (imp < 420) continue; const g = va > -vb, s = g ? 1 : -1, G = g ? b : a, P = g ? a : b, k = Math.min(760, imp * 1.05); P.vx *= 0.15; P.vy *= 0.15; P.suelto = 0; G.vx = G.vy = 0; empujar(G, nx * k * s, ny * k * s, 0.34);
      u.emitir('choque', { id: g ? V[q] : V[p], de: g ? V[p] : V[q], x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    }
    const quema = 0.36 + Math.min(0.5, e.t * 0.006);
    for (const id of V) {
      const j = e.jugadores[id], s = !aLaSombra(e, j.x, j.y); if (s && !j.sol && e.t > 1) u.emitir('sol', { id, x: j.x, y: j.y }); j.sol = s; j.calor = lim(j.calor + (s ? quema * (e.t < 3 || j.inm > 0 ? 0.25 : 1) : -0.13) * dt, 0, 1);
      if (j.calor >= 1 && j.vidas > 1) { // en mesas pequeñas hay varias vidas: vuelve en la sombra más despejada
        u.emitir('ceniza', { id, x: j.x, y: j.y, q: --j.vidas }); let m = -1; for (const b of e.casas) { if (b.z < 0.5 || b.av > 0 || !b.meta) continue; const [dx, dy] = caida(e, b), x = b.x + dx * 0.8, y = b.y + dy * 0.8, d = Math.min(...V.filter(k => k !== id).map(k => Math.hypot(e.jugadores[k].x - x, e.jugadores[k].y - y))) - (x < X0 || x > X1 || y < Y0 || y > Y1 ? 900 : 0) + 1000; if (d > m) { m = d; j.x = lim(x, X0 + r, X1 - r); j.y = lim(y, Y0 + r, Y1 - r); } }
        Object.assign(j, { vx: 0, vy: 0, calor: 0, suelto: 0, rec: 0.3, inm: 2 }); continue;
      }
      if (j.calor >= 1 && vivos(e).length > 1) { j.vivo = false; j.orden = ++e.fuera; j.vidas = 0; j.rec = 1.5; j.abre = 0; u.emitir('ceniza', { id, x: j.x, y: j.y }); }
    }
  },
  resultado(e) {
    const V = vivos(e); if (V.length > 1) return null; const ids = Object.keys(e.jugadores), g = V[0] ?? ids.sort((a, b) => e.jugadores[b].orden - e.jugadores[a].orden)[0];
    return { ganadores: g ? [g] : [], puntos: Object.fromEntries(ids.map(id => [id, id === g ? ids.length - 1 : Math.max(0, e.jugadores[id].orden - 1)])) };
  },
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id]; m.t = (m.t ?? 0) - dt; if (m.t > 0) { m.e.a = false; return m.e; } m.t = u.entre(0.09, 0.2); m.e = { x: 0, y: 0, a: false }; const otros = vivos(e).filter(k => k !== id).map(k => e.jugadores[k]);
    if (!j.vivo) { m.am ??= u.rng(); const o = otros.sort((a, b) => a.x * m.am - b.x * m.am)[Math.floor(m.am * otros.length)]; if (o) { const d = dist(o, j) || 1; if (d > 30) { m.e.x = (o.x - j.x) / d; m.e.y = (o.y - j.y) / d; } m.e.a = d < 50 && o.sol && u.rng() < 0.3; } return m.e; }
    const fut = e.sol + e.vel * 0.9, bien = (x, y) => aLaSombra(e, x, y) && aLaSombra(e, x, y, fut), hueco = (x, y) => otros.reduce((s, o) => s + Math.max(0, 1 - Math.hypot(o.x - x, o.y - y) / 85) * 160, 0);
    // El mejor sitio de sombra: cerca, duradero y sin gente
    let mejor = null, mc = 1e9; const prueba = (x, y) => { if (x < X0 + r || x > X1 - r || y < Y0 + r || y > Y1 - r || !bien(x, y) || e.casas.some(b => b.z > 0.12 && Math.abs(x - b.x) < b.w / 2 + r - 6 && Math.abs(y - b.y) < b.h / 2 + r - 6)) return; const c = Math.hypot(x - j.x, y - j.y) + hueco(x, y); if (c < mc) { mc = c; mejor = { x, y }; } };
    prueba(j.x, j.y); for (const b of e.casas) { if (b.z < 0.3 || b.av > 0 || (b.meta === 0)) continue; const [dx, dy] = caida(e, b, e.sol + e.vel * 0.5); for (let i = 0; i < 4; i++) { const s = u.entre(0.3, 1.02), w = u.entre(-0.42, 0.42); prueba(b.x + dx * s + w * b.w * Math.abs(Math.sin(e.sol)), b.y + dy * s + w * b.h * Math.abs(Math.cos(e.sol))); } }
    if (mejor) {
      let X = mejor.x, Y = mejor.y; const tapa = e.casas.find(b => b.z > 0.12 && corta(j.x, j.y, X, Y, b, r - 8));
      if (tapa) { let c = 1e9, q = null; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = tapa.x + sx * (tapa.w / 2 + r + 8), y = tapa.y + sy * (tapa.h / 2 + r + 8), k = Math.hypot(x - j.x, y - j.y) + Math.hypot(x - X, y - Y) + (corta(j.x, j.y, x, y, tapa, r - 8) ? 400 : 0); if (k < c && Math.hypot(x - j.x, y - j.y) > 12) { c = k; q = [x, y]; } } if (q) [X, Y] = q; }
      const l = Math.hypot(X - j.x, Y - j.y); if (l > 12) { const v = Math.min(1, l / 40); m.e.x = (X - j.x) / l * v; m.e.y = (Y - j.y) / l * v; }
    }
    // Si alguien comparte la sombra y al empujarle acaba al sol, se empuja
    if (j.rec <= 0 && j.calor < 0.7) { const o = otros.find(o => { const d = dist(o, j) || 1; return d < 165 && !aLaSombra(e, o.x + (o.x - j.x) / d * 150, o.y + (o.y - j.y) / d * 150); }); if (o && u.rng() < 0.17) { const d = dist(o, j); m.e = { x: (o.x - j.x) / d, y: (o.y - j.y) / d, a: true }; } }
    return m.e;
  },
};

// ---------------------------------------------------------------- dibujo: tarde de verano a la témpera, sin contornos
const circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); };
const COL = [['#fff0d2', '#d8bfa0', '#c9583b'], ['#e98a5b', '#b85f45', '#f7dfae'], ['#f7dfae', '#cfa985', '#2f8f83'], ['#d9705f', '#a24a4c', '#ffe9c2']];
function casco(p) { p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const m = q => { const s = []; for (const v of q) { while (s.length > 1 && (s.at(-1)[0] - s.at(-2)[0]) * (v[1] - s.at(-2)[1]) - (s.at(-1)[1] - s.at(-2)[1]) * (v[0] - s.at(-2)[0]) <= 0) s.pop(); s.push(v); } s.pop(); return s; }; return [...m(p), ...m([...p].reverse())]; }
function plaza(c, v, k) {
  const s = v.visible; c.fillStyle = '#e59a52'; c.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0);
  c.drawImage(k.capa('plaza', W, H, q => {
    q.fillStyle = '#d57f42'; q.beginPath(); q.roundRect(X0 - 34, Y0 - 24, X1 - X0 + 68, Y1 - Y0 + 66, 40); q.fill(); q.fillStyle = ARENA; q.beginPath(); q.roundRect(X0 - 14, Y0 - 14, X1 - X0 + 28, Y1 - Y0 + 28, 26); q.fill();
    q.save(); q.clip(); for (let y = 0; y < 24; y++) for (let x = 0; x < 40; x++) { const n = (x * 7 + y * 13 + x * y) % 5; q.fillStyle = n === 0 ? '#fccb80' : n === 1 ? '#f0b160' : ARENA; q.beginPath(); q.roundRect(X0 - 14 + x * 36 + (y % 2) * 18, Y0 - 14 + y * 36, 33, 33, 6); q.fill(); }
    q.strokeStyle = '#ffe0a3'; q.lineWidth = 12; for (const l of [70, 120]) { circ(q, CX, CY, l); q.stroke(); } q.restore();
  }), 0, 0, W, H);
}
function sombras(c, e) {
  c.save(); c.beginPath(); c.roundRect(X0 - 14, Y0 - 14, X1 - X0 + 28, Y1 - Y0 + 28, 26); c.clip(); c.beginPath(); const mancha = p => { p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
  for (const b of e.casas) { if (b.z < 0.03) continue; const [dx, dy] = caida(e, b), p = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = b.x + sx * b.w / 2, y = b.y + sy * b.h / 2; p.push([x, y], [x + dx, y + dy]); } mancha(casco(p)); }
  for (const id in e.jugadores) { const j = e.jugadores[id]; if (!j.vivo && j.abre > 0) { c.moveTo(j.x + 74, j.y); c.arc(j.x, j.y, 74, 0, TAU); } }
  c.fillStyle = SOMBRA; c.fill(); c.save(); c.clip(); c.fillStyle = '#6b3a60'; for (let y = 0; y < 24; y++) for (let x = (y % 2); x < 40; x += 3) { c.beginPath(); c.roundRect(X0 - 14 + x * 36 + (y % 2) * 18, Y0 - 14 + y * 36, 33, 33, 6); c.fill(); } c.restore(); c.restore();
}
const alza = b => 10 + b.z * b.alto * 0.24;
function casa(c, b, t) {
  if (b.z < 0.02) return; const h = alza(b) * Math.min(1, b.z * 1.4), tb = b.av > 0 ? Math.sin(t * 70) * 4 : b.meta !== b.z ? Math.sin(t * 60) * 2 : 0, x = b.x - b.w / 2 + tb, y = b.y - b.h / 2, [cl, os, te] = COL[b.k];
  c.fillStyle = os; c.beginPath(); c.roundRect(x, y + b.h - h - 8, b.w, h + 8, 5); c.fill(); c.fillStyle = NOCHE; const n = Math.floor(b.w / 36); if (b.z > 0.5) for (let i = 0; i < n; i++) { c.beginPath(); c.roundRect(x + b.w / n * (i + 0.5) - 8, y + b.h - h + 9, 16, h - 13, [8, 8, 0, 0]); c.fill(); }
  c.save(); c.translate(x, y - h); c.fillStyle = cl; c.beginPath(); c.roundRect(0, 0, b.w, b.h, 7); c.fill();
  if (b.k === 0) { c.fillStyle = te; c.fillRect(9, 9, b.w - 18, b.h - 18); c.fillStyle = '#a9432e'; for (let i = 9; i < b.w - 16; i += 16) c.fillRect(i, 9, 6, b.h - 18); c.fillStyle = '#e87b55'; c.fillRect(9, b.h / 2 - 5, b.w - 18, 9); }
  else if (b.k === 2) { c.fillStyle = '#e7c791'; c.fillRect(10, 10, b.w - 20, b.h - 20); circ(c, b.w / 2, b.h / 2, b.h * 0.37); c.fillStyle = te; c.fill(); circ(c, b.w / 2 - 9, b.h / 2 - 9, b.h * 0.2); c.fillStyle = '#58b8a4'; c.fill(); circ(c, b.w / 2, b.h / 2, 6); c.fillStyle = CAL; c.fill(); }
  else { c.fillStyle = b.k === 1 ? '#d2734c' : '#c25c52'; c.fillRect(10, 10, b.w - 20, b.h - 20); c.fillStyle = te; if (b.k === 1) { c.fillRect(22, 22, 34, 30); circ(c, b.w - 38, b.h - 34, 17); c.fill(); c.fillStyle = '#8f4637'; circ(c, b.w - 38, b.h - 34, 9); c.fill(); } else { c.fillRect(20, b.h / 2 - 2, b.w - 40, 4); ['#2f8f83', CAL, '#f4a83a'].forEach((q, i) => { c.fillStyle = q; c.fillRect(26 + i * (b.w - 70) / 2.4, b.h / 2, 20, 24); }); } }
  c.restore();
}
function vampiro(c, v, k, id, j) {
  const col = k.color(id), vel = Math.hypot(j.vx, j.vy), an = Math.min(1, vel / 200), p = Math.sin(v.t * 18) * an, dx = Math.cos(j.a), dy = Math.sin(j.a), arde = j.sol && v.fase !== 'cuenta'; c.save(); c.translate(j.x + (arde ? Math.sin(v.t * 60) * 2.5 : 0), j.y);
  c.fillStyle = 'rgba(58,33,64,.45)'; c.beginPath(); c.ellipse(0, 22, 32, 13, 0, 0, TAU); c.fill(); if (id === v.yo) { c.setLineDash([13, 10]); c.lineDashOffset = -v.t * 40; c.beginPath(); c.ellipse(0, 18, 50, 28, 0, 0, TAU); c.lineWidth = 7; c.strokeStyle = CAL; c.stroke(); c.setLineDash([]); }
  if (j.inm > 0 && Math.sin(v.t * 30) > 0) c.globalAlpha = 0.4; c.translate(0, -Math.abs(p) * 6); const ab = j.suelto > 0 ? 18 : 0;
  // capa: triángulo ancho con picos, cuello alto
  c.fillStyle = col; c.beginPath(); c.moveTo(-17, -24); c.lineTo(17, -24); c.lineTo(38 + ab - dx * an * 14, 22); for (let i = 1; i < 5; i++) { const x = 38 + ab - dx * an * 14 - i * (76 + ab * 2) / 4; c.quadraticCurveTo(x + (38 + ab) / 4, 13 + p * 4, x, 22 + (i % 2 ? p * 5 : 0)); } c.closePath(); c.fill();
  c.fillStyle = NOCHE; c.beginPath(); c.moveTo(-10 + dx * 5, -18); c.lineTo(10 + dx * 5, -18); c.lineTo(13 + dx * 4, 21); c.lineTo(-13 + dx * 4, 21); c.fill();
  c.fillStyle = col; c.beginPath(); c.moveTo(-31, -44); c.lineTo(-14, -8); c.lineTo(14, -8); c.lineTo(31, -44); c.lineTo(0, -16); c.fill();
  const cara = arde ? (Math.sin(v.t * 26) > 0 ? '#ff9a5a' : '#ffd0a0') : '#fdf3ea'; for (const s of [-1, 1]) { c.fillStyle = cara; c.beginPath(); c.moveTo(s * 17, -42); c.lineTo(s * 33, -52); c.lineTo(s * 19, -30); c.fill(); } circ(c, 0, -38, 21); c.fill();
  c.fillStyle = NOCHE; c.beginPath(); c.arc(0, -40, 22, Math.PI + 0.1, -0.1); c.quadraticCurveTo(12, -46, 0, -36); c.quadraticCurveTo(-12, -46, -21, -42); c.fill();
  if (dy > -0.6) { for (const s of [-1, 1]) { if (arde) { c.fillStyle = '#fff'; circ(c, s * 8 + dx * 5, -33, 6.5); c.fill(); c.fillStyle = NOCHE; circ(c, s * 8 + dx * 5, -33, 2.5); c.fill(); } else { c.fillStyle = NOCHE; circ(c, s * 8 + dx * 6, -33 + dy * 2, 4); c.fill(); } } c.fillStyle = arde ? NOCHE : BRASA; c.beginPath(); c.ellipse(dx * 6, -23, arde ? 6 : 6, arde ? 5 : 2, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(dx * 6 + s * 5 - 2.5, -23); c.lineTo(dx * 6 + s * 5 + 2.5, -23); c.lineTo(dx * 6 + s * 5, -16); c.fill(); } }
  c.restore();
  if (j.calor > 0.03) { const w = 66, y = j.y - 84; c.fillStyle = NOCHE; c.beginPath(); c.roundRect(j.x - w / 2 - 4, y - 4, w + 8, 18, 9); c.fill(); c.fillStyle = j.calor > 0.65 && Math.sin(v.t * 24) > 0 ? '#fff' : j.calor > 0.65 ? '#ff5a30' : '#ffc23d'; c.beginPath(); c.roundRect(j.x - w / 2, y, Math.max(10, w * j.calor), 10, 5); c.fill(); }
}
function murcielago(c, v, k, id, j) {
  const col = k.color(id), a = Math.sin(v.t * 16), y = j.y - 78 + Math.sin(v.t * 3 + j.x * 0.01) * 6; c.save(); c.translate(j.x, y); c.fillStyle = NOCHE; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 8, 0); c.lineTo(s * 40, -16 - a * 12); c.lineTo(s * 36, 6 - a * 4); c.lineTo(s * 25, 2); c.lineTo(s * 17, 13); c.fill(); c.beginPath(); c.moveTo(s * 4, -10); c.lineTo(s * 13, -27); c.lineTo(s * 15, -8); c.fill(); } circ(c, 0, 0, 16); c.fill(); c.fillStyle = '#fff'; for (const s of [-1, 1]) { circ(c, s * 6, -2, 4); c.fill(); }
  if (j.abre > 0) { const q = Math.min(1, (1.6 - j.abre) * 7, j.abre * 6); c.translate(0, -34); c.scale(q, q); c.fillStyle = CAL; c.fillRect(-3, -8, 6, 36); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? CAL : col; c.beginPath(); c.moveTo(0, -50); c.quadraticCurveTo(-74 + i * 24.6, -44, -74 + i * 24.6, 0); c.quadraticCurveTo(-62 + i * 24.6, -11, -49.4 + i * 24.6, 0); c.quadraticCurveTo(-49.4 + i * 24.6, -44, 0, -50); c.fill(); } } else { c.fillStyle = col; c.beginPath(); c.roundRect(-4, -46, 8, 26, 4); c.fill(); }
  c.restore(); if (id === v.yo) k.etiqueta(c, j.x, y + 32, id, { tam: 22, color: CAL, borde: NOCHE });
}
let frito = 0;

export default {
  id: 'sombra-larga', titulo: 'Sombra larga', frase: 'Eres un vampiro: quédate en la sombra y echa a los demás al sol.', min: 2, max: 8, plazas: 6, letra: 'Caprasimo', borde: 'onda', demo: 4,
  colores: { fondo: '#e59a52', panel: CAL, tinta: NOCHE, acento: BRASA, sobre: CAL, jugadores: ['#e2482a', '#2ba896', '#ffd23f', '#4f8df0', '#ff9ac0', '#a8d14a', '#b57bea', '#f4f0ff'] },
  mundo: { w: W, h: H }, margen: 1, interpolar: { jugadores: ['x', 'y', '~a', 'calor'], casas: ['z'] }, reglas,
  controles: { palanca: true, botones: [{ id: 'a', texto: 'Empujar', ayuda: 'Empujar a la luz', teclas: ['Space'], raton: 0 }], texto: { palanca: 'Correr' } },
  camara(v) { const j = v.e.jugadores[v.yo]; return v.vertical && j && v.fase !== 'fin' ? { x: lim(j.x, 470, 1130), y: lim(j.y, 420, 610), ancho: 800, alto: 940 } : { x: CX, y: CY, ancho: 1480, alto: 930 }; },
  predecir(j, ent, dt, e) { if (j.vivo) mover(j, ent, dt, e.casas); },
  marcador: (e, id) => ({ fuera: !e.jugadores[id]?.vivo, ...(e.vidas > 1 ? { puntos: '♥'.repeat(e.jugadores[id]?.vidas ?? 0) } : null) }), puntosTexto: p => (p ? `superó a ${p}` : ''), recarga: (e, id) => ({ a: (e.jugadores[id]?.rec ?? 0) / (e.jugadores[id]?.vivo ? 1.3 : 5) }),
  dibujar(c, v, k) {
    const { e } = v; plaza(c, v, k); sombras(c, e);
    // El sol recorre el borde de la plaza y barre con sus rayos
    const a = e.sol + Math.PI, sx = CX + Math.cos(a) * 742, sy = CY + Math.sin(a) * 452; c.save(); c.translate(sx, sy); c.fillStyle = 'rgba(255,240,190,.2)'; for (let i = -2; i <= 2; i++) { const g = e.sol + i * 0.22 + Math.sin(v.t * 0.7 + i) * 0.03; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(g - 0.05) * 1900, Math.sin(g - 0.05) * 1900); c.lineTo(Math.cos(g + 0.05) * 1900, Math.sin(g + 0.05) * 1900); c.fill(); }
    c.rotate(v.t * 0.5); c.fillStyle = '#ffe27a'; c.beginPath(); for (let i = 0; i < 28; i++) { const l = i % 2 ? 72 : 100 + Math.sin(v.t * 5 + i) * 6; c.lineTo(Math.cos(i * TAU / 28) * l, Math.sin(i * TAU / 28) * l); } c.fill(); c.rotate(-v.t * 0.5); circ(c, 0, 0, 62); c.fillStyle = BRASA; c.fill(); circ(c, 0, 0, 52); c.fillStyle = '#ff8a3c'; c.fill(); c.fillStyle = NOCHE; for (const s of [-1, 1]) { circ(c, s * 17, -6, 6); c.fill(); c.save(); c.translate(s * 17, -20); c.rotate(s * 0.4); c.fillRect(-11, -3, 22, 6); c.restore(); } c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = NOCHE; c.beginPath(); c.arc(0, 6, 17, 0.3, Math.PI - 0.3); c.stroke();
    // flecha: hacia dónde va
    const g = Math.sign(e.vel), w = a + g * 0.24; c.restore(); c.save(); c.translate(CX + Math.cos(w) * 742, CY + Math.sin(w) * 452); c.rotate(w + g * Math.PI / 2); c.fillStyle = BRASA; const q = Math.sin(v.t * 7) * 4; c.beginPath(); c.moveTo(24 + q, 0); c.lineTo(-10 + q, -22); c.lineTo(-10 + q, 22); c.fill(); c.restore();
    const l = [...e.casas.map(b => [b.y + b.h / 2 - 12, () => casa(c, b, v.t)]), ...vivos(e).map(id => [e.jugadores[id].y + 12, () => vampiro(c, v, k, id, e.jugadores[id])])].sort((a, b) => a[0] - b[0]); for (const x of l) x[1](); if (!v.demo) for (const id of vivos(e)) k.etiqueta(c, e.jugadores[id].x, e.jugadores[id].y + 48, id, { tam: 22, color: CAL, borde: NOCHE });
    for (const id in e.jugadores) if (!e.jugadores[id].vivo) murcielago(c, v, k, id, e.jugadores[id]);
    if (v.fase === 'juego') { let yo = false; for (const id of vivos(e)) { const j = e.jugadores[id]; if (!j.sol) continue; if (id === v.yo) yo = true; if (Math.random() < 0.35 + j.calor * 0.5) k.estallido({ x: j.x + (Math.random() - 0.5) * 30, y: j.y - 40, n: 1, color: j.calor > 0.6 ? ['#ffc23d', BRASA] : ['#fff', '#d9c3cf'], forma: j.calor > 0.6 ? 'bola' : 'humo', vel: 60, vida: 0.6, tam: 14, grav: -420 }); } if (yo && (frito -= v.dt) < 0) { frito = 0.12; k.sonar((s, t, tono, { soplo }) => soplo(s, t, { de: 5200, a: 3600, dur: 0.13, vol: 0.2, filtro: 'highpass' })); } }
    if (v.fase === 'juego') for (const b of e.casas) if ((b.av > 0 || (b.z !== b.meta && b.z > 0)) && Math.random() < 0.5) k.estallido({ x: b.x + (Math.random() - 0.5) * b.w, y: b.y + b.h / 2, n: 1, color: ['#fbe3b8', '#d9a26a'], forma: 'humo', vel: 90, vida: 0.7, tam: 22 });
  },
  hud(c, v, k, { w, h }) { const j = v.e.jugadores[v.yo]; if (!j?.vivo || !j.sol || v.fase !== 'juego') return; const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.hypot(w, h) * 0.55); g.addColorStop(0, 'rgba(255,120,40,0)'); g.addColorStop(1, `rgba(255,110,40,${0.35 + j.calor * 0.6})`); c.fillStyle = g; c.fillRect(0, 0, w, h); },
  alEvento({ t, d }, v, k) {
    const yo = v.yo;
    if (t === 'embiste') { k.sonar('zas', { x: d.x, vol: 0.6 }); k.estallido({ x: d.x, y: d.y + 14, n: 6, color: ['#fbe3b8', '#fff'], forma: 'humo', tam: 18, vel: 200, rumbo: d.a + Math.PI, abanico: 1.2 }); }
    else if (t === 'choque') { k.sonar('golpe', { x: d.x }); k.estallido({ x: d.x, y: d.y - 20, n: 14, color: ['#fff', '#ffc23d', k.color(d.de)], forma: 'estrella', vel: 480, tam: 15 }); k.anillo({ x: d.x, y: d.y - 20, color: '#fff', a: 110, grosor: 14 }); k.sacudir(d.id === yo || d.de === yo ? 0.5 : 0.18); if (d.id === yo || d.de === yo) k.rotulo({ x: d.x, y: d.y - 100, texto: d.de === yo ? '¡Al sol!' : '¡Eh!', color: d.de === yo ? '#ffd23f' : '#fff', borde: NOCHE, tam: 52, giro: -0.08, vida: 0.7 }); }
    else if (t === 'sol') { if (d.id === yo) k.sonar('no', { tono: 1.5, vol: 0.8 }); k.anillo({ x: d.x, y: d.y, color: '#ffe27a', a: 80, grosor: 9, vida: 0.3 }); }
    else if (t === 'ceniza') { k.sonar('pum', { x: d.x, vol: 0.55, tono: 1.4 }); k.sonar((s, q, tono, { soplo, nota }) => { soplo(s, q, { de: 900, a: 6000, dur: 0.6, vol: 0.6 }); nota(s, q, { de: 900, a: 200, dur: 0.6, vol: 0.2, onda: 'sawtooth' }); }, { x: d.x }); k.sacudir(d.id === yo ? 0.9 : 0.5); k.estallido({ x: d.x, y: d.y - 20, n: 34, color: [BRASA, '#ffc23d', '#fff'], vel: 620, vida: 0.8, tam: 17, grav: -300 }); k.estallido({ x: d.x, y: d.y, n: 18, color: [NOCHE, '#6b5a6e'], vel: 240, vida: 1.3, tam: 34, forma: 'humo', grav: -160 }); k.anillo({ x: d.x, y: d.y, color: '#ffe27a', a: 260, grosor: 28, vida: 0.5 }); k.rotulo({ x: lim(d.x, 360, 1240), y: d.y - 110, texto: d.id === yo ? (d.q ? `¡Ceniza! ${d.q === 1 ? 'Queda 1 vida' : 'Quedan ' + d.q}` : '¡Te hiciste ceniza!') : `${k.nombre(d.id)}: ceniza`, color: k.color(d.id), borde: NOCHE, tam: d.id === yo ? 58 : 44, vida: 1.3 }); if (d.id === yo && !d.q) k.rotulo({ x: lim(d.x, 330, 1270), y: d.y - 50, texto: 'Ahora repartes sombra', color: CAL, borde: NOCHE, tam: 36, vida: 2.2, sube: 30 }); }
    else if (t === 'hunde' || t === 'brota') { k.sonar((s, q, tono, { soplo, nota }) => { soplo(s, q, { de: 160, a: t === 'brota' ? 420 : 70, dur: 1, vol: 1, filtro: 'lowpass' }); nota(s, q, { de: t === 'brota' ? 50 : 90, a: t === 'brota' ? 95 : 35, dur: 0.9, vol: 0.4, onda: 'triangle' }); }, { x: d.x }); k.sacudir(0.22); }
    else if (t === 'vuelta') { k.sonar('campana', { tono: 0.8 }); k.rotulo({ x: CX, y: 300, texto: '¡El sol da la vuelta!', color: '#ffe27a', borde: NOCHE, tam: 62, vida: 1.4, sube: 20 }); }
    else if (t === 'abre') { k.sonar('salto', { x: d.x, vol: 0.7 }); k.anillo({ x: d.x, y: d.y, color: CAL, a: 90, grosor: 10 }); }
  },
};
