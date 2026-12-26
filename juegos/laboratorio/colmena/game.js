// Colmena: un enjambre de 200 abejas sigue tu cursor. Las flores tomadas dan miel; divídelo para guardar una flor o atacar por dos lados.
const W = 1800, H = 1060, TOPE = 200, DUR = 100, TAU = Math.PI * 2, TINTA = '#2b1d0e', CREMA = '#fff3cf';
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), radio = n => 24 + Math.sqrt(Math.max(0, n)) * 5.4, vel = n => 275 + (TOPE - n) * 0.85;
const g2 = j => ({ x: j.x2, y: j.y2, n: j.n2 });
function ir(o, x, y, v, dt) { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy) || 1, q = Math.min(v, d * 5), f = 1 - Math.exp(-dt * 7); o.vx += (dx / d * q - o.vx) * f; o.vy += (dy / d * q - o.vy) * f; o.x = lim(o.x + o.vx * dt, 40, W - 40); o.y = lim(o.y + o.vy * dt, 40, H - 40); }
function mover(j, ent, dt) { if (ent.px === null || ent.px === undefined) ir(j, j.x, j.y, 1, dt); else ir(j, ent.px, ent.py, vel(j.n), dt); }
// Todos los grupos de abejas de la mesa: cada persona tiene uno, o dos si se ha dividido
function grupos(e) { const l = []; for (const id in e.jugadores) { const j = e.jugadores[id]; if (j.vuelve > 0) continue; l.push({ id, k: 1, x: j.x, y: j.y, n: j.n }); if (j.div) l.push({ id, k: 2, x: j.x2, y: j.y2, n: j.n2 }); } return l; }
const chocan = (a, b) => dist(a, b) < (radio(a.n) + radio(b.n)) * 0.82;
function nacer(j, n) { Object.assign(j, { x: j.cx, y: j.cy, vx: 0, vy: 0, n, div: 0, n2: 0, x2: j.cx, y2: j.cy, vuelve: 0 }); }

const reglas = {
  crear(u) {
    const f = [{ id: 0, x: W / 2, y: H / 2, g: 3 }]; let v = 0; while (f.length < 13 && v++ < 900) { const x = u.entre(170, W / 2), y = u.entre(150, H - 150), s = [{ x, y }, { x: W - x, y: H - y }]; if (W / 2 - x < 140 || f.some(q => s.some(p => dist(p, q) < 235))) continue; for (const p of s) f.push({ id: f.length, ...p, g: 1 }); }
    return { jugadores: {}, flores: f.map(q => ({ ...q, x: Math.round(q.x), y: Math.round(q.y) })), toma: f.map(() => ({ d: null, p: 0, q: null })), pinzas: {} };
  },
  entrar(e, { id, i, n }) { const a = -Math.PI / 2 + (i + (n === 4 ? 0.5 : 0)) / n * TAU, j = e.jugadores[id] = { cx: Math.round(W / 2 + Math.cos(a) * (n === 2 ? 0 : 700) - (n === 2 ? (i ? -700 : 700) : 0)), cy: Math.round(H / 2 + Math.sin(a) * (n === 2 ? 0 : 410)), puntos: 0, flores: 0 }; nacer(j, TOPE); },
  salir(e, id) { delete e.jugadores[id]; for (const t of e.toma) { if (t.d === id) { t.d = null; t.p = 0; } if (t.q === id) t.q = null; } },
  tick(e, dt, ent, u) {
    const J = e.jugadores; for (const id in J) {
      const j = J[id], m = ent[id]; if (!m) continue; if (j.vuelve > 0) { if ((j.vuelve -= dt) <= 0) { nacer(j, 60); u.emitir('renace', { id, x: j.cx, y: j.cy }); } continue; }
      mover(j, m, dt);
      if (m.pulso.a) { if (!j.div && j.n >= 24) { j.div = 1; j.n2 = j.n / 2; j.n /= 2; j.x2 = j.x; j.y2 = j.y; u.emitir('divide', { id, x: j.x, y: j.y }); } else if (j.div === 1) { j.div = 2; u.emitir('llama', { id, x: j.x2, y: j.y2 }); } }
      if (j.div === 2) { const o = { x: j.x2, y: j.y2, vx: 0, vy: 0 }, d = dist(j, o) || 1, v = Math.min(d, 620 * dt); j.x2 += (j.x - o.x) / d * v; j.y2 += (j.y - o.y) / d * v; if (d < 60) { j.n += j.n2; j.n2 = 0; j.div = 0; u.emitir('junta', { id, x: j.x, y: j.y }); } }
      const falta = TOPE - j.n - j.n2; if (falta > 0) { const c = Math.hypot(j.x - j.cx, j.y - j.cy) < 130; j.n += Math.min(falta, dt * (1.2 + j.flores * 0.7 + (c ? 17 : 0))); }
    }
    // Peleas: cada abeja se lleva por delante a otras. Atacar por dos lados a la vez duele el triple
    const G = grupos(e), pinza = {}; for (const a of G) {
      const c = G.filter(b => b.id !== a.id && chocan(a, b)); if (!c.length) continue; let d = 0; for (const b of c) { const o = c.find(z => z.id === b.id && z.k !== b.k); let f = 1; if (o) { const w = Math.abs(Math.atan2(Math.sin(Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(o.y - a.y, o.x - a.x)), Math.cos(Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(o.y - a.y, o.x - a.x)))); if (w > 1.75) { f = 3; pinza[a.id] = b.id; } } d += b.n * 0.19 * f; }
      const j = J[a.id]; if (a.k === 1) j.n -= d * dt; else j.n2 -= d * dt; a.por = c.sort((p, q) => q.n - p.n)[0].id;
    }
    const quedan = {}; for (const id in e.pinzas) if (e.pinzas[id] > dt) quedan[id] = e.pinzas[id] - dt; for (const id in pinza) { if (!e.pinzas[id]) u.emitir('pinza', { id: pinza[id], a: id, x: J[id].x, y: J[id].y }); quedan[id] = 2; } e.pinzas = quedan;
    for (const a of G) {
      const j = J[a.id]; if (a.k === 2 && j.div && j.n2 < 5) { j.div = 0; j.n2 = 0; u.emitir('cae', { id: a.id, x: a.x, y: a.y, de: a.por }); }
      if (a.k === 1 && j.n < 5) { if (j.div && j.n2 >= 5) { j.x = j.x2; j.y = j.y2; j.n = j.n2; j.n2 = 0; j.div = 0; u.emitir('cae', { id: a.id, x: a.x, y: a.y, de: a.por }); } else { j.n = j.n2 = 0; j.div = 0; j.vuelve = 2.6; const b = a.por && J[a.por], r = Math.min(20, Math.floor(j.puntos * 0.25)); if (b) { b.puntos += r; j.puntos -= r; } u.emitir('muere', { id: a.id, x: a.x, y: a.y, de: a.por ?? null, r }); } }
    }
    // Flores: las toma el enjambre más numeroso que tenga encima; si hay pelea, no avanza
    const V = grupos(e); for (const id in J) J[id].flores = 0;
    e.toma = e.toma.map((t, i) => {
      const f = e.flores[i], c = V.filter(g => dist(g, f) < 70 + radio(g.n) * 0.45).sort((a, b) => b.n - a.n), g = c[0], o = c.find(z => z.id !== g.id), r = { ...t, q: null };
      if (g && !(o && o.n > g.n * 0.4)) { const v = dt * (0.16 + g.n / 260) / (f.g === 3 ? 2 : 1); if (r.d === g.id) { if (r.p < 1) { r.p = Math.min(1, r.p + v); r.q = g.id; } } else { r.q = g.id; r.p -= r.d ? v * 1.3 : 9; if (r.p <= 0) { if (t.d) u.emitir('pierde', { id: t.d, x: f.x, y: f.y }); r.d = g.id; r.p = 0; } } if (r.p >= 1 && t.p < 1) u.emitir('florece', { id: g.id, x: f.x, y: f.y, g: f.g }); }
      else if (!g && r.d && r.p < 1 && t.p < 1) { r.p -= dt * 0.12; if (r.p <= 0) { r.d = null; r.p = 0; } } if (r.d && r.p >= 1 && J[r.d]) { J[r.d].puntos += dt * f.g; J[r.d].flores += f.g; } return r;
    });
  },
  resultado(e) { return e.reloj <= 0 ? { puntos: Object.fromEntries(Object.entries(e.jugadores).map(([id, j]) => [id, Math.floor(j.puntos)])) } : null; },
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id]; m.e ??= { px: null, py: null, a: false }; m.t = (m.t ?? u.entre(0, 0.3)) - dt; m.e.a = false; if (!j || j.vuelve > 0) { m.f = null; return m.e; } if (m.t > 0) return m.e; m.t = u.entre(0.14, 0.3); m.osa ??= u.entre(0.8, 1.35);
    const G = grupos(e).filter(g => g.id !== id), va = (x, y) => { m.e.px = Math.round(x + u.entre(-14, 14)); m.e.py = Math.round(y + u.entre(-14, 14)); }, cerca = G.slice().sort((a, b) => dist(j, a) - dist(j, b))[0], d = cerca ? dist(j, cerca) : 1e9, total = j.n + j.n2;
    if (m.pinza) { // rodear: una mitad espera y la otra da la vuelta
      const o = G.find(g => g.id === m.pinza && g.k === 1); m.pt -= 0.2; if (!o || !j.div || m.pt < 0 || dist(j, o) > 520) { m.pinza = null; m.llama = 0.2; } else { const a = Math.atan2(o.y - j.y2, o.x - j.x2); va(o.x + Math.cos(a) * 95, o.y + Math.sin(a) * 95); return m.e; }
    }
    if (j.div === 1 && !m.pinza) { m.llama = (m.llama ?? u.entre(3, 6)) - 0.22; const s = g2(j); if (m.llama < 0 || G.some(g => dist(g, s) < 220 && g.n > s.n) || (cerca && d < 260 && cerca.n > j.n)) { m.e.a = true; m.llama = null; m.sep = u.entre(3, 7); } }
    if (total < 62 || (m.cura && total < 150)) { m.cura = true; va(j.cx, j.cy); return m.e; } m.cura = false;
    if (cerca && d < 330 && cerca.n > j.n * 1.25 * m.osa) { va(j.x + (j.x - cerca.x) * 2 + (j.cx - j.x) * 0.5, j.y + (j.y - cerca.y) * 2 + (j.cy - j.y) * 0.5); m.f = null; return m.e; }
    if (cerca && d < 300 && j.n > cerca.n * 1.15 / m.osa && total > 80 && cerca.k === 1) { if (!j.div && j.n > 120 && d < 210 && u.rng() < 0.3) { m.e.a = true; m.pinza = cerca.id; m.pt = 4; } va(cerca.x, cerca.y); return m.e; }
    const vale = i => { const f = e.flores[i], t = e.toma[i]; if (t.d === id && t.p >= 1) return -1e9; const r = G.filter(g => dist(g, f) < 200).reduce((s, g) => s + g.n, 0); return f.g * 170 + (t.d && t.d !== id ? 90 : 0) - dist(j, f) - Math.max(0, r - j.n * 0.8) * 5 - (e.toma[i].q === id && j.div && Math.hypot(j.x2 - f.x, j.y2 - f.y) < 90 ? 900 : 0); };
    m.sep = (m.sep ?? 2) - 0.22; const mejor = e.flores.map((f, i) => i).sort((a, b) => vale(b) - vale(a))[0]; if (m.f === null || m.f === undefined || vale(m.f) < vale(mejor) - 130 || vale(m.f) < -5e8) { // deja media tropa acabando la flor y sale a por otra
      const fa = m.f !== null && m.f !== undefined && e.flores[m.f]; if (fa && !j.div && j.n > 90 && dist(j, fa) < 90 && m.sep < 0 && vale(m.f) > -5e8) { m.e.a = true; m.llama = u.entre(2.5, 5); } m.f = mejor; }
    const f = e.flores[m.f]; if (!j.div && dist(j, f) < 70 && j.n > 110 && m.sep < 0 && e.toma[m.f].p < 0.5 && (!cerca || d > 420)) { m.e.a = true; m.sep = u.entre(4, 9); m.llama = u.entre(2, 4); }
    if (vale(m.f) < -5e8) va(j.cx, j.cy); else va(f.x, f.y); return m.e;
  },
};

// ---------------------------------------------------------------- dibujo: prado recortado y abejas de verdad (solo se simulan aquí; el árbitro cuenta grupos)
let nubes = {}, bichos = {}, caidas = [], golpeT = 0;
const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); }, trazo = (c, g = 5, s = TINTA) => { c.lineWidth = g; c.strokeStyle = s; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
const hex = (c, x, y, r, a = 0) => { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + Math.cos(a + i * TAU / 6) * r, y + Math.sin(a + i * TAU / 6) * r); c.closePath(); };
function prado(c, v, k) {
  const s = v.visible; c.fillStyle = '#276b47'; c.fillRect(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0);
  c.drawImage(k.capa('prado', W + 80, H + 80, q => {
    let z = 11; const az = () => (z = (z * 16807) % 2147483647) / 2147483647; q.translate(40, 40); q.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, w = 14 * Math.sin(i * 2.7); q.lineTo(W / 2 + lim(Math.cos(a) * 1200, -W / 2 - 12, W / 2 + 12) + w * 0.6, H / 2 + lim(Math.sin(a) * 760, -H / 2 - 12, H / 2 + 12) + w); } q.closePath(); q.fillStyle = '#4c9c63'; q.fill(); trazo(q, 10, '#1c4f34'); q.clip();
    for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) { if ((x * 7 + y * 5) % 3 === 0) continue; hex(q, x * 156, y * 90 + (x % 2 ? 45 : 0), 50, 0); q.fillStyle = (x + y * 2) % 3 ? '#57a96b' : '#439159'; q.fill(); }
    for (let i = 0; i < 520; i++) { const x = az() * W, y = az() * H, h = 9 + az() * 15; q.beginPath(); for (const d of [-5, 0, 5]) { q.moveTo(x + d * 0.4, y); q.lineTo(x + d * 1.6, y - h * (d ? 0.8 : 1)); } trazo(q, 3, az() < 0.5 ? '#2f7a4c' : '#86cb7d'); } for (let i = 0; i < 90; i++) { circ(q, az() * W, az() * H, 3 + az() * 3); q.fillStyle = az() < 0.5 ? CREMA : '#f7a9b8'; q.fill(); }
  }), -40, -40, W + 80, H + 80);
}
function flor(c, v, k, f, t, i) {
  const col = t.d ? k.color(t.d) : '#efe4c8', p = t.d ? t.p : 0, R = f.g === 3 ? 92 : 56, ab = 0.5 + p * 0.5 + Math.sin(v.t * 2 + i) * 0.025, n = f.g === 3 ? 13 : 8, q = t.q ? Math.sin(v.t * 18) * 0.03 : 0; c.save(); c.translate(f.x, f.y);
  c.fillStyle = 'rgba(20,50,30,.32)'; circ(c, 8, 12, R * 1.05); c.fill(); for (let h = 0; h < 5; h++) { c.save(); c.rotate(h * TAU / 5 + 0.4 + i); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(R * 0.8, -26, R * 1.32, 0); c.quadraticCurveTo(R * 0.8, 26, 0, 0); c.fillStyle = '#2f7a4c'; c.fill(); trazo(c, 4); c.restore(); }
  c.rotate(i + Math.sin(v.t * 0.8 + i) * 0.06 + q); for (const [e, o] of [[1, 0], [0.7, 0.5]]) for (let h = 0; h < n; h++) { c.save(); c.rotate((h + o) * TAU / n); c.scale(ab * e, ab * e); c.beginPath(); c.moveTo(R * 0.2, 0); c.bezierCurveTo(R * 0.4, -R * 0.42, R * 1.05, -R * 0.4, R * 1.12, 0); c.bezierCurveTo(R * 1.05, R * 0.4, R * 0.4, R * 0.42, R * 0.2, 0); c.fillStyle = t.d && p < 1 ? '#efe4c8' : col; c.fill(); if (e < 1) { c.fillStyle = 'rgba(255,255,255,.32)'; c.fill(); } trazo(c, 4.5); c.restore(); }
  circ(c, 0, 0, R * 0.36); c.fillStyle = '#e8902a'; c.fill(); trazo(c, 5); c.fillStyle = TINTA; for (let h = 0; h < 9; h++) { circ(c, Math.cos(h * 2.4) * h * R * 0.034, Math.sin(h * 2.4) * h * R * 0.034, 3); c.fill(); } c.restore();
  if (t.d && p < 1) { c.beginPath(); c.arc(f.x, f.y, R + 22, -Math.PI / 2, -Math.PI / 2 + TAU * p); trazo(c, 18); trazo(c, 10, k.color(t.d)); }
}
function casa(c, v, k, id, j) {
  const col = k.color(id), { cx: x, cy: y } = j; c.save(); c.translate(x, y); c.fillStyle = 'rgba(20,50,30,.32)'; c.beginPath(); c.ellipse(8, 50, 86, 26, 0, 0, TAU); c.fill(); c.setLineDash([14, 14]); circ(c, 0, 0, 130); trazo(c, 5, 'rgba(255,243,207,.5)'); c.setLineDash([]);
  [[74, 40], [70, 16], [58, -8], [40, -32], [20, -52]].forEach(([w, h], i) => { c.beginPath(); c.roundRect(-w, h - 14, w * 2, 28, 14); c.fillStyle = i % 2 ? '#e8902a' : '#f6b93b'; c.fill(); trazo(c, 6); }); c.beginPath(); c.arc(0, 54, 23, Math.PI, 0); c.closePath(); c.fillStyle = TINTA; c.fill(); c.beginPath(); c.moveTo(0, -66); c.lineTo(0, -106); trazo(c, 6); c.beginPath(); c.moveTo(0, -106); c.lineTo(42, -92 + Math.sin(v.t * 4) * 3); c.lineTo(0, -78); c.closePath(); c.fillStyle = col; c.fill(); trazo(c, 5);
  const m = Math.floor(j.puntos); c.font = `42px ${k.letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 11; c.strokeStyle = TINTA; c.strokeText(m, 0, 6); c.fillStyle = CREMA; c.fillText(m, 0, 6); c.restore();
}
// Hoja de abejas de un color: 16 rumbos por 2 posiciones de alas
function hoja(col) {
  if (bichos[col]) return bichos[col]; const l = document.createElement('canvas'), S = 48; l.width = S * 16; l.height = S * 2; const q = l.getContext('2d'); for (let a = 0; a < 16; a++) for (let w = 0; w < 2; w++) { q.save(); q.translate(a * S + S / 2, w * S + S / 2); q.rotate(a * TAU / 16); q.scale(2, 2); q.fillStyle = 'rgba(255,255,255,.88)'; for (const s of [-1, 1]) { q.beginPath(); q.ellipse(-1.5, s * (w ? 5.2 : 4), 3, w ? 4.4 : 2.6, s * 0.4, 0, TAU); q.fill(); q.lineWidth = 0.7; q.strokeStyle = TINTA; q.stroke(); } q.beginPath(); q.ellipse(0, 0, 7.2, 4.4, 0, 0, TAU); q.fillStyle = col; q.fill(); q.save(); q.clip(); q.fillStyle = TINTA; q.fillRect(-3.6, -6, 1.9, 12); q.fillRect(0.4, -6, 1.9, 12); q.fillRect(5, -6, 5, 12); q.restore(); q.lineWidth = 1.3; q.strokeStyle = TINTA; q.beginPath(); q.ellipse(0, 0, 7.2, 4.4, 0, 0, TAU); q.stroke(); q.restore(); } return bichos[col] = l;
}
function enjambre(c, v, k, id, j, G) {
  const B = nubes[id] ??= [], quiere = j.vuelve > 0 ? 0 : Math.round(j.n + j.n2), col = k.color(id); while (B.length > quiere) { const b = B.splice(Math.random() * B.length | 0, 1)[0]; if (caidas.length < 160) caidas.push({ ...b, t: 0, c: col }); } while (B.length < quiere) { const c0 = B.length ? B[B.length * Math.random() | 0] : { x: j.x, y: j.y }; B.push({ x: c0.x, y: c0.y, vx: 0, vy: 0, h: Math.random(), w: Math.random() * TAU, s: Math.random(), f: Math.random() * 9 }); }
  const l = hoja(col), dt = Math.min(v.dt, 0.033), n1 = Math.round(j.n), en = [1, 2].map(q => { const g = q === 1 ? j : { x: j.x2, y: j.y2, n: j.n2 }; return q === 2 && !j.div ? null : G.filter(o => o.id !== id && chocan(g, o)).sort((a, b) => dist(g, a) - dist(g, b))[0]; });
  B.forEach((b, i) => {
    const s = i >= n1 && j.div, X = s ? j.x2 : j.x, Y = s ? j.y2 : j.y, R = radio(s ? j.n2 : j.n), o = en[s ? 1 : 0]; let a = b.w + v.t * (0.9 + b.s * 1.7) * (b.h > 0.5 ? 1 : -1), r = R * (0.15 + 0.85 * Math.sqrt(b.h)) * (0.85 + 0.2 * Math.sin(v.t * 3 + b.f)), tx = X + Math.cos(a) * r, ty = Y + Math.sin(a) * r;
    if (o && b.s < 0.55) { tx = o.x + Math.cos(a * 3) * r * 0.7; ty = o.y + Math.sin(a * 3) * r * 0.7; } const q = 26 + b.s * 34; b.vx += ((tx - b.x) * q - b.vx * 8.5) * dt; b.vy += ((ty - b.y) * q - b.vy * 8.5) * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (Math.hypot(tx - b.x, ty - b.y) > 700) { b.x = tx; b.y = ty; }
    const g = Math.round(Math.atan2(b.vy, b.vx) / TAU * 16) & 15, w = (v.t * 22 + b.f) % 2 | 0; c.drawImage(l, g * 48, w * 48, 48, 48, b.x - 19, b.y - 19, 38, 38);
  });
}

export default {
  id: 'colmena', titulo: 'Colmena', frase: 'Llena flores para dar miel. Divide el enjambre y ataca por dos lados.', min: 2, max: 6, plazas: 4, duracion: DUR, letra: 'Titan One', borde: 'onda', demo: 9,
  colores: { fondo: '#276b47', panel: '#ffd45a', tinta: TINTA, acento: '#d9531e', sobre: '#fff6dc', jugadores: ['#ffc526', '#ff6f4e', '#8fdcff', '#ff9fd2', '#c3a1ff', '#fdf6e3'] },
  mundo: { w: W, h: H }, margen: 1.01, puntosTexto: p => `${p} de miel`,
  controles: { puntero: true, botones: [{ id: 'a', texto: 'Dividir', ayuda: 'Dividir y volver a juntar', teclas: ['Space'], raton: 0 }], texto: { puntero: 'Guiar el enjambre' } },
  leer(ent, v) { if (v?.uso === 'tactil' && !ent.p) ent.px = ent.py = null; },
  camara: v => { const j = v.e.jugadores[v.yo]; return v.vertical && j ? { x: lim(j.x, 400, W - 400), y: lim(j.y, 420, H - 420), ancho: 820, alto: 900 } : null; },
  reglas, interpolar: { jugadores: ['x', 'y', 'x2', 'y2', 'n', 'n2'] }, salto: 400,
  predecir(j, ent, dt) { if (!(j.vuelve > 0)) mover(j, ent, dt); }, marcador: (e, id) => ({ puntos: Math.floor(e.jugadores[id]?.puntos ?? 0), fuera: e.jugadores[id]?.vuelve > 0 }),
  alEmpezar() { nubes = {}; caidas = []; golpeT = 0; },
  dibujar(c, v, k) {
    const { e } = v, G = grupos(e); prado(c, v, k); e.flores.forEach((f, i) => flor(c, v, k, f, e.toma[i], i)); for (const id in e.jugadores) casa(c, v, k, id, e.jugadores[id]);
    // Gotas de miel que viajan de la flor a la colmena
    e.toma.forEach((t, i) => { const j = t.d && t.p >= 1 && e.jugadores[t.d]; if (!j) return; const f = e.flores[i], p = (v.t * 0.55 + i * 0.37) % 1, a = Math.sin(p * Math.PI) * -60; circ(c, f.x + (j.cx - f.x) * p, f.y + (j.cy - f.y) * p + a, 8 + f.g); c.fillStyle = '#ffb81f'; c.fill(); trazo(c, 3.5); });
    caidas = caidas.filter(b => (b.t += v.dt) < 0.9); for (const b of caidas) { c.save(); c.globalAlpha = 1 - b.t / 0.9; c.translate(b.x + b.vx * b.t * 0.12, b.y + b.t * b.t * 150); c.rotate(b.t * 12); c.drawImage(hoja(b.c), 0, 0, 48, 48, -17, -17, 34, 34); c.restore(); }
    const yo = e.jugadores[v.yo]; if (yo && !(yo.vuelve > 0)) { c.setLineDash([16, 13]); c.lineDashOffset = -v.t * 40; circ(c, yo.x, yo.y, radio(yo.n) + 20); trazo(c, 5, CREMA); if (yo.div) { circ(c, yo.x2, yo.y2, radio(yo.n2) + 20); trazo(c, 5, CREMA); } c.setLineDash([]); }
    for (const id in e.jugadores) enjambre(c, v, k, id, e.jugadores[id], G);
    const rot = (x, y, n, id) => { c.font = `38px ${k.letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 11; c.lineJoin = 'round'; c.strokeStyle = TINTA; c.strokeText(Math.round(n), x, y); c.fillStyle = k.color(id); c.fillText(Math.round(n), x, y); }; for (const g of G) { rot(g.x, g.y - radio(g.n) - 26, g.n, g.id); if (g.k === 1 && !v.demo) k.etiqueta(c, g.x, g.y + radio(g.n) + 26, g.id, { tam: 23, color: TINTA, borde: CREMA }); }
    if (G.some(a => a.id === v.yo && G.some(b => b.id !== v.yo && chocan(a, b))) && (golpeT -= v.dt) < 0) { golpeT = 0.12; k.sonar('tic', { tono: 0.5 + Math.random() * 0.5, vol: 0.7 }); k.sacudir(0.16); }
  },
  alEvento({ t, d }, v, k) {
    const mio = d.id === v.yo;
    if (t === 'florece') { k.sonar('moneda', { x: d.x, tono: d.g === 3 ? 0.8 : 1.1, vol: mio ? 1 : 0.4 }); k.estallido({ x: d.x, y: d.y, n: d.g === 3 ? 44 : 22, color: [k.color(d.id), CREMA, '#ffb81f'], vel: 460, tam: 13, vida: 0.9 }); k.anillo({ x: d.x, y: d.y, color: k.color(d.id), a: d.g === 3 ? 260 : 150, grosor: 20 }); if (mio) { k.sacudir(0.2); k.rotulo({ x: d.x, y: d.y - 90, texto: d.g === 3 ? '¡La reina! x3' : '¡Tuya!', color: k.color(d.id), borde: TINTA, tam: d.g === 3 ? 64 : 46 }); } }
    else if (t === 'pierde') { k.sonar('no', { x: d.x }); if (mio) k.rotulo({ x: d.x, y: d.y - 90, texto: '¡Te la quitan!', color: '#ff8a66', borde: TINTA, tam: 46 }); }
    else if (t === 'divide') { k.sonar('zas', { x: d.x, tono: 1.3, vol: mio ? 1 : 0.3 }); k.anillo({ x: d.x, y: d.y, color: k.color(d.id), a: 170, grosor: 14 }); }
    else if (t === 'llama') k.sonar('salto', { x: d.x, vol: mio ? 1 : 0.2 }); else if (t === 'junta') { k.sonar('gota', { x: d.x, vol: mio ? 1.5 : 0.4 }); k.anillo({ x: d.x, y: d.y, color: CREMA, de: 130, a: 40, grosor: 12, vida: 0.3 }); }
    else if (t === 'pinza') { k.sonar('campana', { x: d.x, tono: 1.5 }); k.sacudir(mio || d.a === v.yo ? 0.45 : 0.15); k.anillo({ x: d.x, y: d.y, color: '#fff', a: 210, grosor: 22 }); k.rotulo({ x: d.x, y: d.y - 130, texto: '¡Rodeado!', color: '#fff', borde: TINTA, tam: 62, vida: 1, giro: -0.06 }); }
    else if (t === 'cae') { k.sonar('chof', { x: d.x, vol: 0.6 }); k.anillo({ x: d.x, y: d.y, color: k.color(d.id), a: 120 }); }
    else if (t === 'muere') { k.sonar('pum', { x: d.x, tono: 1.5, vol: 0.7 }); k.sacudir(mio || d.de === v.yo ? 0.8 : 0.3); k.estallido({ x: d.x, y: d.y, n: 34, color: [k.color(d.id), TINTA, '#ffb81f'], vel: 620, vida: 0.9, tam: 14 }); k.rotulo({ x: d.x, y: d.y - 60, texto: d.de === v.yo ? `¡Enjambre barrido! +${d.r}` : mio ? '¡Sin abejas!' : '¡Barrido!', color: d.de ? k.color(d.de) : '#fff', borde: TINTA, tam: 60, vida: 1.3 }); }
    else if (t === 'renace') { k.sonar('ya', { x: d.x, vol: mio ? 0.8 : 0.2 }); k.anillo({ x: d.x, y: d.y, color: k.color(d.id), a: 160 }); }
  },
};
