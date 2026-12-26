// Territorio de cuerda: al correr de poste en poste vas atando cuerda. Figura cerrada, toldo tuyo. Un tijeretazo lo tira abajo.
const W = 1600, H = 1000, r = 25, TAU = Math.PI * 2, L = 325, TOCA = 46, ALCANCE = 84, TINTA = '#33241a', CREMA = '#fbf0dc';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), acota = (v, a, b) => Math.max(a, Math.min(b, v)), medio = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const lado = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x), cruza = (a, b, c, d) => lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0;
const alSegmento = (p, a, b) => { const x = b.x - a.x, y = b.y - a.y, t = acota(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1); return { x: a.x + x * t, y: a.y + y * t }; };
const dentro = (p, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > p.y) !== (P[j].y > p.y) && p.x < (P[j].x - P[i].x) * (p.y - P[i].y) / (P[j].y - P[i].y) + P[i].x) s = !s; return s; };
const pol = (e, z) => z.p.map(i => e.postes[i]), misma = (q, a, b) => (q.a === a && q.b === b) || (q.a === b && q.b === a), hayDe = (e, d, a, b) => e.cuerdas.some(q => q.d === d && misma(q, a, b));

function mover(j, ent, dt) {
  const f = 1 - Math.exp(-(j.golpe > 0 ? 3 : 12) * dt), v = j.golpe > 0 ? 90 : 335; j.vx += (ent.x * v - j.vx) * f; j.vy += (ent.y * v - j.vy) * f; j.x = acota(j.x + j.vx * dt, r + 16, W - r - 16); j.y = acota(j.y + j.vy * dt, r + 24, H - r - 16); if (Math.hypot(ent.x, ent.y) > 0.2) j.a = Math.atan2(ent.y, ent.x);
  j.rec = Math.max(0, j.rec - dt); j.golpe = Math.max(0, j.golpe - dt);
}
// Caras cerradas del dibujo que forman las cuerdas de una persona
function figuras(e, d) {
  const P = e.postes, V = {}; for (const q of e.cuerdas) if (q.d === d) { (V[q.a] ??= []).push(q.b); (V[q.b] ??= []).push(q.a); } for (const k in V) V[k].sort((a, b) => Math.atan2(P[a].y - P[k].y, P[a].x - P[k].x) - Math.atan2(P[b].y - P[k].y, P[b].x - P[k].x));
  const visto = new Set(), out = []; for (const k in V) for (const n of V[k]) { let a = +k, b = n; if (visto.has(a + '>' + b)) continue; const p = []; let s = 0; for (let i = 0; i < 400 && !visto.has(a + '>' + b); i++) { visto.add(a + '>' + b); p.push(a); s += P[a].x * P[b].y - P[b].x * P[a].y; const l = V[b], c = l[(l.indexOf(a) - 1 + l.length) % l.length]; a = b; b = c; } if (s > 2000) out.push({ d, p, ar: s / 2, k: d + ':' + [...p].sort((x, y) => x - y).join('.') }); }
  out.sort((a, b) => b.ar - a.ar); return out.filter((z, i) => !out.slice(0, i).some(o => z.p.some(q => !o.p.includes(q)) && z.p.filter(q => !o.p.includes(q)).every(q => dentro(P[q], pol(e, o)))));
}
const suma = (e, d) => e.zonas.reduce((t, z) => t + (z.d === d ? z.ar : 0), 0);
function rehacer(e, u, autor) {
  const antes0 = suma(e, autor); let mayor = null, tragadas = 0;
  for (let vuelta = 0; vuelta < 4; vuelta++) {
    const antes = new Set(e.zonas.map(z => z.k)); e.zonas = Object.keys(e.jugadores).flatMap(d => figuras(e, d)); const nuevas = e.zonas.filter(z => !antes.has(z.k)); let come = 0;
    // Lo ajeno que queda dentro de una figura nueva se pierde, y también la cuerda suelta que pisa su borde
    for (const z of nuevas) { const p = pol(e, z); if (z.d === autor && (!mayor || z.ar > mayor.ar)) mayor = z; e.cuerdas = e.cuerdas.filter(q => { if (q.d === z.d) return true; const m = medio(e.postes[q.a], e.postes[q.b]), borde = hayDe(e, z.d, q.a, q.b); if (borde ? !z.p.includes(q.a) || !z.p.includes(q.b) || enZona(e, q) : !dentro(m, p)) return true; if (!borde) { come++; tragadas++; } u.emitir('rompe', { d: q.d, a: q.a, b: q.b, x: m.x, y: m.y, por: z.d, traga: true }); return false; }); }
    if (!come) break;
  }
  const gana = (suma(e, autor) - antes0) / e.total * 100; if (mayor && gana > 0.5) { const c = centro(pol(e, mayor)); u.emitir('cierra', { d: autor, x: c.x, y: c.y, ar: gana, n: tragadas }); }
}
const enZona = (e, q) => e.zonas.some(z => z.d === q.d && z.p.some((v, i) => misma(q, v, z.p[(i + 1) % z.p.length])));
const centro = p => ({ x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length });
// ¿Se puede atar? Devuelve '' o el motivo
function pega(e, d, a, b) { const P = e.postes; if (a === b || dist(P[a], P[b]) > L) return 'lejos'; if (hayDe(e, d, a, b)) return 'ya'; const compartida = e.cuerdas.some(q => misma(q, a, b)); if (compartida) return ''; for (const q of e.cuerdas) if (![q.a, q.b].includes(a) && ![q.a, q.b].includes(b) && cruza(P[a], P[b], P[q.a], P[q.b])) return 'cruza'; const m = medio(P[a], P[b]); if (e.zonas.some(z => z.d !== d && dentro(m, pol(e, z)))) return 'ajeno'; return ''; }

const reglas = {
  crear(u) {
    const postes = []; for (let f = 0; f < 5; f++) for (let c = 0; c < (f % 2 ? 6 : 7); c++) postes.push({ x: Math.round(130 + (f % 2 ? 112 : 0) + c * 223 + u.entre(-34, 34)), y: Math.round(125 + f * 190 + u.entre(-30, 30)) });
    return { jugadores: {}, postes, cuerdas: [], zonas: [], nc: 0, total: 1340 * 760 };
  },
  entrar(e, j) { const [x, y] = [[90, 220], [W - 90, H - 220], [W - 90, 220], [90, H - 220]][j.i % 4]; e.jugadores[j.id] = { x, y, vx: 0, vy: 0, a: x < 800 ? 0 : Math.PI, de: null, rec: 0, golpe: 0, puntos: 0, ar: 0 }; },
  salir(e, id) { delete e.jugadores[id]; e.cuerdas = e.cuerdas.filter(q => q.d !== id); e.zonas = e.zonas.filter(z => z.d !== id); },
  tick(e, dt, ent, u) {
    const J = e.jugadores;
    for (const id in J) {
      const j = J[id], m = ent[id]; if (!m) continue; mover(j, m, dt); const p = e.postes.findIndex(q => dist(q, j) < TOCA);
      if (j.de !== null && dist(e.postes[j.de], j) > L + 18) { j.de = null; u.emitir('escapa', { id, x: j.x, y: j.y }); }
      if (p >= 0 && p !== j.de && j.golpe <= 0) {
        const de = j.de; j.de = p; if (de === null) u.emitir('coge', { id, x: e.postes[p].x, y: e.postes[p].y });
        else { const no = pega(e, id, de, p); if (!no) { e.cuerdas.push({ id: ++e.nc, d: id, a: de, b: p, h: Math.round(e.reloj) }); u.emitir('ata', { id, x: e.postes[p].x, y: e.postes[p].y }); rehacer(e, u, id); } else if (no !== 'ya') u.emitir('nopega', { id, x: e.postes[p].x, y: e.postes[p].y, no }); }
      }
      if (m.pulso.a && j.rec <= 0 && j.golpe <= 0) {
        j.rec = 2.6; u.emitir('tijera', { id, x: j.x, y: j.y, a: j.a }); let mejor = null, d0 = ALCANCE;
        for (const q of e.cuerdas) { if (q.d === id) continue; const s = alSegmento(j, e.postes[q.a], e.postes[q.b]), d = dist(j, s); if (d < d0) { d0 = d; mejor = { q, s }; } }
        for (const o in J) if (o !== id) { const q = J[o], d = dist(q, j) || 1; if (d < 105) { q.vx = (q.x - j.x) / d * 760; q.vy = (q.y - j.y) / d * 760; q.golpe = 0.55; q.de = null; u.emitir('golpea', { de: id, a: o, x: q.x, y: q.y }); } }
        if (mejor) { const { q, s } = mejor; e.cuerdas = e.cuerdas.filter(o => o !== q); const cae = e.zonas.filter(z => z.d === q.d).reduce((t, z) => t + z.ar, 0); rehacer(e, u, null); const queda = e.zonas.filter(z => z.d === q.d).reduce((t, z) => t + z.ar, 0); u.emitir('rompe', { d: q.d, a: q.a, b: q.b, x: s.x, y: s.y, por: id, cae: (cae - queda) / e.total * 100 }); }
      }
    }
    // La cuerda que no encierra nada se afloja sola
    e.cuerdas = e.cuerdas.filter(q => { if (q.h - e.reloj < 13 || enZona(e, q)) return true; u.emitir('suelta', { d: q.d, a: q.a, b: q.b }); return false; });
    const ids = Object.keys(J); for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) { const p = J[ids[a]], q = J[ids[b]], d = dist(p, q) || 1, h = r * 2 - d; if (h > 0) { const x = (q.x - p.x) / d * h / 2, y = (q.y - p.y) / d * h / 2; p.x -= x; p.y -= y; q.x += x; q.y += y; } }
    for (const id of ids) { const j = J[id]; j.ar = 0; for (const z of e.zonas) if (z.d === id) j.ar += z.ar / e.total * 100; if (e.reloj > 0) j.puntos += j.ar * 0.08 * dt; }
  },
  resultado(e) { const p = {}; let m = 0; for (const id in e.jugadores) m = Math.max(m, p[id] = Math.floor(e.jugadores[id].puntos)); return e.reloj <= 0 ? { puntos: p } : null; },
  // Elige una figura cercana que pueda cerrar, o va a cortar la que más le duele a otro
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id]; m.t = (m.t ?? u.entre(0, 0.6)) - dt; m.vida = (m.vida ?? 0) - dt; const S = (m.e ??= { x: 0, y: 0, a: false }); S.a = false; if (!j || m.t > 0) return S; m.t = u.entre(0.05, 0.12); const P = e.postes;
    if (m.que === 'corta') { const q = e.cuerdas.find(q => q.id === m.id); if (!q || m.vida < 0) m.que = null; else { const s = alSegmento(j, P[q.a], P[q.b]), t = { x: s.x * 0.75 + medio(P[q.a], P[q.b]).x * 0.25, y: s.y * 0.75 + medio(P[q.a], P[q.b]).y * 0.25 }, d = dist(j, t) || 1; S.x = (t.x - j.x) / d; S.y = (t.y - j.y) / d; if (dist(j, s) < 64 && j.rec <= 0) { S.a = true; m.que = null; } return S; } }
    if (m.que === 'ruta') { while (m.r.length && j.de === m.r[0]) { const n = m.r.shift(); if (m.r.length && pega(e, id, n, m.r[0]) && !hayDe(e, id, n, m.r[0])) m.r = []; } if (!m.r.length || m.vida < 0) m.que = null; else { const t = P[m.r[0]], d = dist(j, t) || 1; let x = (t.x - j.x) / d, y = (t.y - j.y) / d; for (let i = 0; i < P.length; i++) { if (i === m.r[0] || i === j.de) continue; const q = P[i], c = dist(q, j); if (c < TOCA + 45 && (q.x - j.x) * x + (q.y - j.y) * y > 0) { const g = (q.x - j.x) * y - (q.y - j.y) * x > 0 ? 1 : -1; x += -(q.y - j.y) / c * -g * 0.9; y += (q.x - j.x) / c * -g * 0.9; } } const l = Math.hypot(x, y) || 1; S.x = x / l; S.y = y / l;
      for (const o in e.jugadores) if (o !== id && j.rec <= 0 && dist(e.jugadores[o], j) < 92 && u.rng() < 0.12) S.a = true; return S; } }
    // decidir
    m.t = u.entre(0.12, 0.45); S.x *= 0.3; S.y *= 0.3; let val = 0; const prueba = (v, f) => { v *= u.entre(0.65, 1.35); if (v > val) { val = v; f(); } }, vec = i => P.map((_, k) => k).filter(k => k !== i && dist(P[i], P[k]) < L), sirve = (a, b) => { const q = pega(e, id, a, b); return !q || q === 'ya'; };
    const cerca = P.map((q, i) => [dist(q, j), i]).sort((a, b) => a[0] - b[0]).slice(0, 9).map(q => q[1]), figura = R => { for (let i = 0; i < R.length; i++) if (!sirve(R[i], R[(i + 1) % R.length])) return; const p = R.map(i => P[i]); let ar = 0, lar = 0, faltan = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; ar += p[i].x * q.y - q.x * p[i].y; lar += dist(p[i], q); if (!hayDe(e, id, R[i], R[(i + 1) % R.length])) faltan++; } if (!faltan) return; const c = centro(p); if (e.zonas.some(z => z.d === id && dentro(c, pol(e, z)))) return; ar = Math.abs(ar) / 2; let bono = 1; for (const q of e.cuerdas) if (q.d !== id && dentro(medio(P[q.a], P[q.b]), p)) bono += 0.25; const k = R.findIndex((_, i) => !hayDe(e, id, R[(i - 1 + R.length) % R.length], R[i])), i0 = (k - 1 + R.length) % R.length, giro = [...R.slice(i0), ...R.slice(0, i0), R[i0]]; prueba(ar * bono / (dist(P[giro[0]], j) + lar + 120), () => { m.que = 'ruta'; m.r = giro; m.vida = 9; }); };
    for (const a of cerca.slice(0, 5)) { const N = vec(a); for (const b of N) for (const c of N) if (b < c && dist(P[b], P[c]) < L) { figura([a, b, c]); } const o = N.sort((x, y) => Math.atan2(P[x].y - P[a].y, P[x].x - P[a].x) - Math.atan2(P[y].y - P[a].y, P[y].x - P[a].x)); if (o.length >= 5 && o.every((x, i) => dist(P[x], P[o[(i + 1) % o.length]]) < L)) figura(o); }
    for (const q of e.cuerdas) { if (q.d === id) continue; let ar = 0; for (const z of e.zonas) if (z.d === q.d && z.p.includes(q.a) && z.p.includes(q.b) && z.p.some((v, i) => misma(q, v, z.p[(i + 1) % z.p.length]))) ar += z.ar; if (!ar) continue; const lider = Object.values(e.jugadores).every(o => o.puntos <= e.jugadores[q.d].puntos) ? 1.25 : 0.85; prueba(ar * 0.42 * lider / (dist(j, medio(P[q.a], P[q.b])) + 260 + j.rec * 300), () => { m.que = 'corta'; m.id = q.id; m.vida = 5; }); }
    return S;
  },
};

// ---------------------------------------------------------------- dibujo: plaza de tierra y toldos de feria
let nac = {}, vivas = new Map(), caidas = [], latigos = [], cortes = [], telas = {};
const circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); }, dado = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const tono = (h, f) => '#' + [1, 3, 5].map(i => Math.round(acota(f < 1 ? parseInt(h.slice(i, i + 2), 16) * f : 255 - (255 - parseInt(h.slice(i, i + 2), 16)) / f, 0, 255)).toString(16).padStart(2, '0')).join('');
function tela(c, col, n) { // cada persona teje su propio estampado
  if (telas[col]) return telas[col]; const t = document.createElement('canvas'), S = 64; t.width = t.height = S; const q = t.getContext('2d'); q.fillStyle = col; q.fillRect(0, 0, S, S); q.fillStyle = q.strokeStyle = CREMA; q.lineWidth = 8;
  if (n === 0) q.fillRect(0, 0, S / 2, S); else if (n === 1) { for (const [x, y] of [[16, 16], [48, 48]]) { q.beginPath(); q.arc(x, y, 9, 0, TAU); q.fill(); } } else if (n === 2) { q.beginPath(); q.moveTo(-8, 24); q.lineTo(16, 48); q.lineTo(48, 16); q.lineTo(72, 40); q.stroke(); q.lineWidth = 3; q.beginPath(); q.moveTo(-8, 8); q.lineTo(16, 32); q.lineTo(48, 0); q.lineTo(72, 24); q.stroke(); } else { q.save(); q.translate(32, 32); q.rotate(Math.PI / 4); q.fillRect(-15, -15, 30, 30); q.fillStyle = col; q.fillRect(-7, -7, 14, 14); q.restore(); }
  return (telas[col] = c.createPattern(t, 'repeat'));
}
function suelo(c) {
  const z = dado(23); c.fillStyle = '#dfa862'; c.fillRect(0, 0, W, H); for (let i = 0; i < 120; i++) { c.fillStyle = z() < 0.5 ? 'rgba(240,192,125,.5)' : 'rgba(196,136,74,.3)'; c.beginPath(); c.ellipse(z() * W, z() * H, 40 + z() * 160, 14 + z() * 46, z() * 0.5 - 0.25, 0, TAU); c.fill(); }
  c.lineCap = 'round'; for (let i = 0; i < 420; i++) { const x = z() * W, y = z() * H, a = z() * 3; c.strokeStyle = z() < 0.6 ? '#f3cd83' : '#b87a3c'; c.lineWidth = 2 + z() * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 9); c.stroke(); }
  for (let i = 0; i < 90; i++) { const x = z() * W, y = z() * H, q = 4 + z() * 8; c.fillStyle = 'rgba(80,46,20,.3)'; c.beginPath(); c.ellipse(x + 3, y + 3, q, q * 0.7, 0, 0, TAU); c.fill(); c.fillStyle = z() < 0.5 ? '#c9b194' : '#a88b6b'; c.beginPath(); c.ellipse(x, y, q, q * 0.7, 0, 0, TAU); c.fill(); }
}
function forma(c, P, f = 1, dx = 0, dy = 0) { const o = centro(P); c.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % P.length], m = medio(p, q), X = v => o.x + (v.x - o.x) * f + dx, Y = v => o.y + (v.y - o.y) * f + dy; if (!i) c.moveTo(X(p), Y(p)); const l = { x: m.x + (o.x - m.x) * 0.1, y: m.y + (o.y - m.y) * 0.1 }; c.quadraticCurveTo(X(l), Y(l), X(q), Y(q)); }); c.closePath(); }
function toldo(c, v, k, z, P, t) {
  const col = k.color(z.d), n = v.lista.find(q => q.id === z.d)?.color ?? 0, f = t < 0.3 ? 1 - (1 - t / 0.3) ** 3 * 0.9 : 1, b = t < 0.6 ? 1 + Math.sin(t * 24) * 0.035 * (1 - t / 0.6) : 1, o = centro(P);
  c.fillStyle = 'rgba(70,38,16,.3)'; forma(c, P, f, 13, 20); c.fill(); c.save(); forma(c, P, f * b); c.fillStyle = tela(c, col, n % 4); c.fill(); c.clip();
  // pliegues desde el centro y fleco
  c.strokeStyle = 'rgba(51,36,26,.16)'; c.lineWidth = 9; for (const p of P) { c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(p.x, p.y); c.stroke(); } const g = c.createRadialGradient(o.x, o.y, 10, o.x, o.y, 210); g.addColorStop(0, 'rgba(255,248,225,.36)'); g.addColorStop(1, 'rgba(255,248,225,0)'); c.fillStyle = g; c.fillRect(o.x - 220, o.y - 220, 440, 440);
  forma(c, P, f * b); c.lineWidth = 26; c.strokeStyle = tono(col, 0.72); c.stroke(); c.lineWidth = 7; c.strokeStyle = CREMA; c.setLineDash([11, 11]); c.lineCap = 'butt'; c.stroke(); c.setLineDash([]); c.restore();
}
function cuerda(c, a, b, col, { comba = 0, g = 7, viva = 0 } = {}) { const m = medio(a, b); c.lineCap = 'round'; const t = () => { c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(m.x, m.y + comba, b.x, b.y); c.stroke(); }; c.strokeStyle = TINTA; c.lineWidth = g + 6; t(); c.strokeStyle = col; c.lineWidth = g; t(); c.strokeStyle = CREMA; c.lineWidth = g * 0.42; c.setLineDash([5, 13]); c.lineDashOffset = -viva; t(); c.setLineDash([]); }
function poste(c, e, p, i, v, k) {
  const y = p.y; c.fillStyle = 'rgba(70,38,16,.34)'; c.beginPath(); c.ellipse(p.x + 15, y + 9, 26, 10, 0.2, 0, TAU); c.fill(); c.fillStyle = TINTA; c.beginPath(); c.roundRect(p.x - 14, y - 45, 28, 58, 7); c.fill(); c.fillStyle = '#8d5a30'; c.beginPath(); c.roundRect(p.x - 10, y - 41, 20, 50, 5); c.fill(); c.fillStyle = '#6f4423'; c.fillRect(p.x + 3, y - 36, 7, 44); c.fillStyle = '#e9bd80'; c.beginPath(); c.ellipse(p.x, y - 40, 11, 6, 0, 0, TAU); c.fill();
  const d = [...new Set(e.cuerdas.filter(q => q.a === i || q.b === i).map(q => q.d))]; d.forEach((id, n) => { c.fillStyle = TINTA; c.fillRect(p.x - 15, y - 9 - n * 13, 30, 13); c.fillStyle = k.color(id); c.fillRect(p.x - 13, y - 7 - n * 13, 26, 9); });
}
function persona(c, v, k, id, j) {
  const col = k.color(id), vel = Math.hypot(j.vx, j.vy), paso = Math.sin(v.t * 19) * Math.min(1, vel / 160), dx = Math.cos(j.a), dy = Math.sin(j.a); c.save(); c.translate(j.x, j.y); c.fillStyle = 'rgba(70,38,16,.34)'; c.beginPath(); c.ellipse(8, 20, 32, 14, 0, 0, TAU); c.fill();
  if (id === v.yo) { c.strokeStyle = CREMA; c.lineWidth = 6; c.setLineDash([13, 9]); c.lineDashOffset = -v.t * 35; c.beginPath(); c.ellipse(0, 15, 45, 29, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
  c.fillStyle = TINTA; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 10 + dx * s * paso * 6, 21 + s * paso * 5, 9, 6.5, 0, 0, TAU); c.fill(); }
  const carrete = () => { c.save(); c.translate(-dx * 19, -6 - dy * 11); c.fillStyle = TINTA; c.beginPath(); c.roundRect(-18, -19, 36, 38, 7); c.fill(); c.fillStyle = '#e9bd80'; c.fillRect(-15, -16, 30, 7); c.fillRect(-15, 9, 30, 7); c.fillStyle = col; c.fillRect(-11, -9, 22, 18); c.fillStyle = tono(col, 0.7); for (const y of [-5, 1, 7]) c.fillRect(-11, y, 22, 2.5); c.restore(); }; if (dy >= -0.1) carrete();
  if (j.golpe > 0) c.rotate(Math.sin(v.t * 30) * 0.25); c.translate(0, -Math.abs(paso) * 4); c.fillStyle = TINTA; c.beginPath(); c.roundRect(-20, -22, 40, 45, 17); c.fill(); c.fillStyle = CREMA; c.beginPath(); c.roundRect(-16, -18, 32, 37, 13); c.fill(); c.fillStyle = col; c.fillRect(-16, 2, 32, 9); if (dy < -0.1) carrete();
  // sombrero de paja con su cinta
  c.fillStyle = '#f0bd93'; circ(c, dx * 5, -20 + dy * 3, 15); c.fill(); c.fillStyle = TINTA; for (const s of [-1, 1]) if (dy > -0.4) { circ(c, dx * 9 + s * 5, -17 + dy * 4, 2.8); c.fill(); }
  c.fillStyle = TINTA; c.beginPath(); c.ellipse(0, -29, 31, 14, 0, 0, TAU); c.fill(); c.fillStyle = '#f7d582'; c.beginPath(); c.ellipse(0, -30, 27, 10.5, 0, 0, TAU); c.fill(); c.fillStyle = TINTA; c.beginPath(); c.ellipse(0, -36, 18, 15, 0, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(0, -35, 14.5, 11, 0, 0, TAU); c.fill(); c.fillStyle = '#f7d582'; c.beginPath(); c.ellipse(0, -40, 13.5, 9.5, 0, 0, TAU); c.fill(); c.restore();
}
function tijeras(c, q) { const f = q.t / 0.32, ab = f < 0.35 ? 0.75 : Math.max(0, 0.75 - (f - 0.35) * 5); c.save(); c.translate(q.x + Math.cos(q.a) * 26, q.y - 12 + Math.sin(q.a) * 26); c.rotate(q.a); c.globalAlpha = f > 0.75 ? (1 - f) * 4 : 1; c.scale(1.25, 1.25); for (const s of [-1, 1]) { c.save(); c.rotate(s * ab); c.fillStyle = TINTA; c.beginPath(); c.moveTo(-8, -7); c.lineTo(64, -2); c.lineTo(64, 3); c.lineTo(-8, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-4, -3.5); c.lineTo(58, 0); c.lineTo(-4, 3.5); c.fill(); c.strokeStyle = q.c; c.lineWidth = 7; circ(c, -20, s * 9, 10); c.stroke(); c.restore(); } c.restore(); }

export default {
  id: 'territorio-de-cuerda', titulo: 'Territorio de cuerda', frase: 'Corre de poste en poste. Cierra una figura y el terreno es tuyo.', min: 2, max: 4, plazas: 4, duracion: 90, letra: 'Londrina Solid', borde: 'recto',
  colores: { fondo: '#a9692f', panel: CREMA, tinta: TINTA, acento: '#2a8f6c', sobre: CREMA, jugadores: ['#d23b2b', '#1f7f8f', '#6a3fa0', '#d9488f'] },
  mundo: { w: W, h: H }, demo: 18, controles: { palanca: true, botones: [{ id: 'a', texto: 'Cortar', ayuda: 'Cortar cuerda ajena', teclas: ['Space'], raton: 0 }], texto: { palanca: 'Correr: la cuerda se ata sola' } },
  camara(v) { const j = v.e.jugadores[v.yo]; if (!v.vertical || !j || v.fase === 'fin') return null; return { x: acota(j.x, 380, W - 380), y: acota(j.y, 460, H - 460), ancho: 800, alto: 950 }; },
  reglas, interpolar: { jugadores: ['x', 'y', '~a'] }, predecir(j, ent, dt) { mover(j, ent, dt); }, marcador: (e, id) => ({ puntos: Math.floor(e.jugadores[id]?.puntos ?? 0) }), puntosTexto: p => (p === 1 ? '1 punto' : `${p} puntos`), recarga: (e, id) => ({ a: (e.jugadores[id]?.rec ?? 0) / 2.6 }),
  alEmpezar() { nac = {}; vivas = new Map(); caidas = []; latigos = []; cortes = []; },
  dibujar(c, v, k) {
    const { e } = v, P = e.postes, yo = e.jugadores[v.yo]; c.fillStyle = TINTA; c.beginPath(); c.roundRect(-12, -12, W + 24, H + 34, 40); c.fill(); c.save(); c.beginPath(); c.roundRect(0, 0, W, H, 30); c.clip(); c.drawImage(k.capa('suelo', W, H, suelo), 0, 0, W, H); c.restore();
    const ahora = new Map(); for (const z of e.zonas) { nac[z.k] ??= v.t; ahora.set(z.k, { d: z.d, P: pol(e, z), z }); } for (const [q, z] of vivas) if (!ahora.has(q)) { delete nac[q]; caidas.push({ ...z, t: 0 }); } vivas = ahora;
    caidas = caidas.filter(q => (q.t += v.dt) < 0.55); for (const q of caidas) { const f = q.t / 0.55; c.save(); c.globalAlpha = 1 - f; const n = v.lista.find(o => o.id === q.d)?.color ?? 0; forma(c, q.P, 1 - f * 0.55, 0, f * 60); c.fillStyle = tela(c, k.color(q.d), n % 4); c.fill(); c.restore(); }
    for (const [q, z] of [...vivas].sort((a, b) => b[1].z.ar - a[1].z.ar)) toldo(c, v, k, z.z, z.P, v.t - nac[q]);
    // Desde tu poste, a cuáles llega la cuerda
    if (yo && yo.de !== null && v.fase === 'juego') { const a = P[yo.de]; P.forEach((p, i) => { if (i === yo.de || dist(a, p) > L) return; const no = pega(e, v.yo, yo.de, i); if (no) return; c.strokeStyle = CREMA; c.lineWidth = 5; c.setLineDash([10, 9]); c.lineDashOffset = v.t * 26; c.beginPath(); c.ellipse(p.x, p.y + 3, TOCA - 3, (TOCA - 3) * 0.72, 0, 0, TAU); c.stroke(); c.setLineDash([]); }); }
    const junto = {}; for (const q of e.cuerdas) { const cl = Math.min(q.a, q.b) + '-' + Math.max(q.a, q.b), n = junto[cl] = (junto[cl] ?? -1) + 1, a = P[q.a], b = P[q.b]; cuerda(c, { x: a.x, y: a.y - 8 - n * 13 }, { x: b.x, y: b.y - 8 - n * 13 }, k.color(q.d)); }
    latigos = latigos.filter(q => (q.t += v.dt) < 0.4); for (const q of latigos) { const f = 1 - q.t / 0.4; c.strokeStyle = q.c; c.lineWidth = 7; c.lineCap = 'round'; for (const p of [q.a, q.b]) { c.beginPath(); c.moveTo(p.x, p.y - 8); for (let i = 1; i <= 8; i++) { const s = i / 8 * f; c.lineTo(p.x + (q.x - p.x) * s + Math.sin(i * 1.7 + q.t * 40) * 16 * i / 8, p.y - 8 + (q.y - p.y) * s + Math.cos(i * 1.3 + q.t * 36) * 16 * i / 8); } c.stroke(); } }
    for (const id in e.jugadores) { const j = e.jugadores[id]; if (j.de === null || !P[j.de]) continue; const p = P[j.de], d = dist(p, j), tira = d / L; if (tira > 0.86) { c.save(); c.translate(Math.sin(v.t * 70) * 2, 0); } cuerda(c, { x: p.x, y: p.y - 8 }, { x: j.x, y: j.y - 4 }, tira > 0.86 ? tono(k.color(id), 1.6) : k.color(id), { comba: Math.max(0, 1 - tira) * 60, viva: v.t * 40 }); if (tira > 0.86) c.restore(); }
    const l = [...P.map((p, i) => ({ y: p.y, p, i })), ...Object.keys(e.jugadores).map(id => ({ y: e.jugadores[id].y + 14, id }))].sort((a, b) => a.y - b.y); for (const q of l) q.id ? persona(c, v, k, q.id, e.jugadores[q.id]) : poste(c, e, q.p, q.i, v, k);
    for (const id in e.jugadores) if (!v.demo) k.etiqueta(c, e.jugadores[id].x, e.jugadores[id].y + 46, id, { tam: 24, color: TINTA, borde: CREMA });
    cortes = cortes.filter(q => (q.t += v.dt) < 0.32); for (const q of cortes) tijeras(c, q);
  },
  alEvento({ t, d }, v, k) {
    const yo = d.id === v.yo || d.d === v.yo || d.a === v.yo || d.de === v.yo || d.por === v.yo;
    if (t === 'ata') { k.sonar((s, q, n, { nota, soplo }) => { nota(s, q, { de: 330 * n, a: 300 * n, dur: 0.3, vol: 0.4, onda: 'triangle' }); nota(s, q, { de: 660 * n, a: 640 * n, dur: 0.18, vol: 0.14 }); soplo(s, q, { de: 2200, dur: 0.03, vol: 0.4 }); }, { x: d.x, tono: 0.85 + Math.random() * 0.35, vol: yo ? 1 : 0.45 }); k.estallido({ x: d.x, y: d.y, n: 9, color: [k.color(d.id), CREMA], vel: 250, tam: 9, vida: 0.4 }); if (yo) k.sacudir(0.12); }
    else if (t === 'cierra') { const g = Math.min(1, d.ar / 14); k.sonar('zas', { x: d.x, tono: 0.55 }); k.sonar('campana', { x: d.x, tono: 1.5 - g * 0.6, vol: yo ? 1 : 0.4 }); k.estallido({ x: d.x, y: d.y, n: 16 + g * 26, color: [k.color(d.d), CREMA, '#f7d582'], forma: 'cuadro', vel: 420 + g * 320, vida: 0.8, tam: 12, grav: 400 }); k.sacudir((yo ? 0.3 : 0.12) + g * 0.25); if (yo) k.acercar(0.03); k.rotulo({ x: d.x, y: d.y - 20, texto: `+${Math.max(1, Math.round(d.ar))} %`, color: CREMA, borde: TINTA, tam: 46 + g * 34, vida: 1.1 }); if (d.n > 1) k.rotulo({ x: d.x, y: d.y + 40, texto: `¡Traga ${d.n} cuerdas!`, color: '#f7d582', borde: TINTA, tam: 38, vida: 1.2 }); }
    else if (t === 'rompe') { const P = v.e.postes; if (P[d.a] && P[d.b]) latigos.push({ a: P[d.a], b: P[d.b], x: d.x, y: d.y, c: k.color(d.d), t: 0 }); k.sonar('tajo', { x: d.x }); if (d.cae > 0.5) k.sonar('chof', { x: d.x, tono: 0.7 }); k.estallido({ x: d.x, y: d.y, n: 14, color: [k.color(d.d), CREMA], forma: 'chispa', vel: 560, vida: 0.4, tam: 8 }); if (!d.traga) { k.sacudir(yo ? 0.5 : 0.18); if (d.cae > 0.5) k.rotulo({ x: d.x, y: d.y - 50, texto: d.d === v.yo ? '¡Te lo tiran!' : '¡Abajo!', color: d.d === v.yo ? '#ffb38a' : CREMA, borde: TINTA, tam: yo ? 62 : 44 }); } }
    else if (t === 'suelta') { const a = v.e.postes[d.a], b = v.e.postes[d.b]; if (a && b) latigos.push({ a, b, ...medio(a, b), c: k.color(d.d), t: 0 }); }
    else if (t === 'tijera') { cortes.push({ ...d, c: k.color(d.id), t: 0 }); k.sonar('tajo', { x: d.x, tono: 1.5, vol: yo ? 0.8 : 0.4 }); }
    else if (t === 'golpea') { k.sonar('golpe', { x: d.x }); k.sacudir(yo ? 0.45 : 0.15); k.estallido({ x: d.x, y: d.y, n: 12, color: ['#f7d582', CREMA], forma: 'estrella', vel: 420, tam: 13 }); }
    else if (t === 'coge') k.sonar('clic', { x: d.x, vol: yo ? 1 : 0.3 });
    else if (t === 'escapa') { if (yo) { k.sonar('no', { x: d.x }); k.rotulo({ x: d.x, y: d.y - 70, texto: 'La cuerda no llega', color: CREMA, borde: TINTA, tam: 34 }); } }
    else if (t === 'nopega' && yo) { k.sonar('no', { x: d.x }); k.rotulo({ x: d.x, y: d.y - 80, texto: d.no === 'cruza' ? 'Hay una cuerda en medio' : d.no === 'ajeno' ? 'Terreno ajeno: corta antes' : 'Demasiado lejos', color: CREMA, borde: TINTA, tam: 34 }); }
  },
};
