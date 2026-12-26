// Impostor del museo: entre decenas de visitantes, algunos son personas. Roban cuadros, disimulan y se señalan.
const W = 1600, H = 900, N = 38, MURO = 190, VEL = 128, ROBO = 0.95, REC = 3.2, TAU = Math.PI * 2, TINTA = '#231a1c', CREMA = '#f6e6c8', GRANA = '#7d2e3b', ORO = '#e8b84a';
const TABIQUES = [[290, 470, 430, 42], [880, 470, 430, 42]], limita = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const SITIOS = [...Array(7)].map((_, i) => [155 + i * 215, MURO]).concat([[395, 512], [615, 512], [985, 512], [1205, 512]]);
const DIR = [...Array(8)].map((_, i) => [Math.cos(i * TAU / 8), Math.sin(i * TAU / 8)]);

// Todo el mundo anda igual: misma velocidad y ocho direcciones. Nadie se delata por cómo se mueve.
function andar(g, d, dt) {
  g.x += DIR[d][0] * VEL * dt; g.y += DIR[d][1] * VEL * dt; g.x = limita(g.x, 40, W - 40); g.y = limita(g.y, MURO + 26, H - 34);
  for (const [x, y, w, h] of TABIQUES) { const x0 = x - 20, x1 = x + w + 20, y0 = y - 14, y1 = y + h + 24; if (g.x <= x0 || g.x >= x1 || g.y <= y0 || g.y >= y1) continue; const m = Math.min(g.x - x0, x1 - g.x, g.y - y0, y1 - g.y); if (m === g.y - y0) g.y = y0; else if (m === y1 - g.y) g.y = y1; else if (m === g.x - x0) g.x = x0; else g.x = x1; }
}
const octante = (x, y) => (Math.hypot(x, y) < 0.3 ? -1 : (Math.round(Math.atan2(y, x) / (TAU / 8)) + 8) % 8);
function pasea(j, ent, dt) { const d = j.quieto > 0 ? -1 : octante(ent.x, ent.y); j.m = d >= 0 ? 1 : 0; if (d >= 0) { j.d = d; andar(j, d, dt); } }
// Rumbo hacia un punto, rodeando los tabiques
function rumbo(g, t) {
  let tx = t.x, ty = t.y; for (const [x, y, w, h] of TABIQUES) { const cy = y + h / 2; if ((g.y < cy) === (ty < cy)) continue; const f = (cy - g.y) / (ty - g.y || 1), X = g.x + (tx - g.x) * f; if (X > x - 45 && X < x + w + 45) { const L = x - 58, R = x + w + 58; tx = Math.abs(g.x - L) + Math.abs(tx - L) < Math.abs(g.x - R) + Math.abs(tx - R) ? L : R; if (Math.abs(g.x - tx) > 16) ty = g.y; } }
  const dx = tx - g.x, dy = ty - g.y; if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return -1; return Math.abs(dx) < 10 ? (dy > 0 ? 2 : 6) : Math.abs(dy) < 10 ? (dx > 0 ? 0 : 4) : dx > 0 ? (dy > 0 ? 1 : 7) : (dy > 0 ? 3 : 5);
}
const cerca = (c, g) => Math.abs(g.x - c.x) < 62 && g.y > c.y && g.y < c.y + 88;
const mirador = (u, c) => ({ x: c.x + u.entre(-48, 48), y: c.y + u.entre(34, 78) });
function destino(e, u) { if (u.rng() < 0.74) return mirador(u, u.elige(e.cuadros)); return { x: u.entre(80, W - 80), y: u.elige([u.entre(300, 430), u.entre(600, H - 60)]) }; }
function npc(e, g, m, dt, u) {
  if ((m.p -= dt) > 0) { g.m = 0; return; } m.n -= dt; if (!m.t) { m.t = destino(e, u); m.n = 16; } let d = rumbo(g, m.t); if (d !== g.d && g.m && d >= 0 && (m.gira = (m.gira ?? 0) + dt) < 0.12) d = g.d; else m.gira = 0;
  if (d < 0 || m.n <= 0) { m.t = null; m.p = u.rng() < 0.2 ? u.entre(0.2, 0.7) : u.entre(1.3, 5.5); g.m = 0; if (g.y < MURO + 120 || (g.y > 512 && g.y < 612)) g.d = 6; return; } g.m = 1; g.d = d; andar(g, d, dt); if (u.rng() < dt * 0.06) m.p = u.entre(0.3, 1.2);
}
// A quién señalaría: lo más cercano hacia donde mira
function objetivo(gente, yo, x, y, d) { let b = -1, best = 1e9; const [ux, uy] = DIR[d]; gente.forEach((g, i) => { if (i === yo) return; const dx = g.x - x, dy = g.y - y, l = Math.hypot(dx, dy) || 1, cs = (dx * ux + dy * uy) / l; if (l > 215 || (l > 60 && cs < 0.35)) return; const s = l * (1.5 - cs * 0.6); if (s < best) { best = s; b = i; } }); return b; }
function cuerpoLibre(e, u, lejos) { const oc = new Set(Object.values(e.jugadores).map(j => j.cuerpo)); let l = e.gente.map((g, i) => i).filter(i => !oc.has(i)); if (lejos) { const k = l.filter(i => dist(e.gente[i], lejos) > 420); if (k.length) l = k; } return u.elige(l); }
function encarna(e, j, i) { const g = e.gente[i]; j.cuerpo = i; j.x = g.x; j.y = g.y; j.d = g.d; j.m = 0; }

const reglas = {
  crear(u) {
    const oro = new Set([Math.floor(u.rng() * 7), 7 + Math.floor(u.rng() * 4)]), e = { jugadores: {}, cuadros: SITIOS.map(([x, y], id) => ({ id, x, y, v: oro.has(id) ? 3 : 1, hay: true, t: 0, r: 0, k: Math.floor(u.rng() * 1000) })), gente: [], pinta: [], mente: [], botin: 0 };
    for (let i = 0; i < N; i++) { const p = destino(e, u); e.gente.push({ x: p.x, y: p.y, d: 6, m: 0, v: 0 }); e.mente.push({ p: u.entre(0, 4), n: 9, t: null }); e.pinta.push([Math.floor(u.rng() * 9), Math.floor(u.rng() * 7), Math.floor(u.rng() * 4), Math.floor(u.rng() * 3), Math.floor(u.rng() * 5)]); } return e;
  },
  entrar(e, j, u) { const q = e.jugadores[j.id] = { puntos: 0, cuerpo: -1, x: 800, y: 700, d: 2, m: 0, rec: 1.5, quieto: 0, robo: 0, cual: -1, fuera: 0, pillo: 0 }; encarna(e, q, cuerpoLibre(e, u)); }, salir(e, id) { delete e.jugadores[id]; },
  tick(e, dt, ent, u) {
    const de = {}; for (const id in e.jugadores) if (e.jugadores[id].cuerpo >= 0) de[e.jugadores[id].cuerpo] = id;
    e.gente.forEach((g, i) => { g.v = Math.max(0, g.v - dt); if (de[i] === undefined) npc(e, g, e.mente[i], dt, u); });
    for (const c of e.cuadros) { c.r = 0; if (!c.hay && (c.t -= dt) <= 0) { c.hay = true; c.k = Math.floor(u.rng() * 1000); u.emitir('cuelga', { x: c.x, y: c.y }); } }
    for (const id in e.jugadores) {
      const j = e.jugadores[id], m = ent[id]; if (!m) continue; j.rec = Math.max(0, j.rec - dt); j.quieto = Math.max(0, j.quieto - dt);
      if (j.fuera > 0) { if ((j.fuera -= dt) <= 0) { j.fuera = 0; encarna(e, j, cuerpoLibre(e, u, j)); u.emitir('eres', { x: j.x, y: j.y }, id); } continue; }
      const g = e.gente[j.cuerpo]; pasea(j, m, dt); g.x = j.x; g.y = j.y; g.d = j.d; g.m = j.m;
      const c = m.a && !j.m && j.quieto <= 0 ? e.cuadros.find(q => q.hay && cerca(q, j)) : null;
      if (c) { if (j.cual !== c.id) { j.cual = c.id; j.robo = 0; } j.robo += dt; c.r = Math.max(c.r, j.robo / ROBO); if (j.robo >= ROBO) { c.hay = false; c.t = u.entre(11, 16); j.puntos += c.v; j.robo = 0; e.botin++; u.emitir('robo', { x: c.x, y: c.y, v: c.v }); u.emitir('mio', { x: c.x, y: c.y, v: c.v }, id); } } else { j.robo = 0; j.cual = -1; }
      if (m.pulso.b && j.rec <= 0 && j.quieto <= 0) {
        const i = objetivo(e.gente, j.cuerpo, j.x, j.y, j.d); if (i < 0) { u.emitir('nadie', {}, id); continue; } j.rec = REC; const o = e.gente[i], v = Object.keys(e.jugadores).find(q => e.jugadores[q].cuerpo === i), a = { x: j.x, y: j.y, x2: o.x, y2: o.y };
        if (v) { const q = e.jugadores[v], b = Math.min(3, q.puntos); q.puntos -= b; j.puntos += b + 1; j.pillo++; q.fuera = 2.4; q.cuerpo = -1; q.robo = 0; u.emitir('pillado', { ...a, id, v, b: b + 1, c: i }); const s = u.elige([60, W - 60]); o.x = s; o.y = H - 60; o.m = 0; e.mente[i] = { p: 0.4, n: 9, t: null }; o.v = 0; }
        else { j.puntos = Math.max(0, j.puntos - 1); j.quieto = 1.5; g.v = 3.5; e.mente[i].p = Math.max(e.mente[i].p, 1.4); u.emitir('error', { ...a, id }); }
      }
    }
  },
  resultado(e) { if (e.reloj > 0) return null; const p = {}; for (const id in e.jugadores) p[id] = e.jugadores[id].puntos; return { puntos: p, frase: e.botin === 1 ? 'Falta 1 cuadro.' : `Desaparecieron ${e.botin} cuadros.` }; },
  // Juega limpio: solo sospecha por lo que se ve (quién estaba al lado de un hueco, quién acaba de señalar)
  bot(e, id, m, u, dt) {
    const j = e.jugadores[id]; m.e ??= { x: 0, y: 0, a: false, b: false }; m.e.a = m.e.b = false; if (j.fuera > 0 || j.cuerpo < 0) { m.t = null; m.so = {}; m.e.x = m.e.y = 0; return m.e; } m.so ??= {}; m.hay ??= e.cuadros.map(c => c.hay); m.cal ??= u.entre(0.48, 1.15);
    e.cuadros.forEach((c, i) => { if (m.hay[i] && !c.hay && dist(c, j) < 640 && m.mio !== i) { const l = e.gente.map((g, k) => k).filter(k => k !== j.cuerpo && !e.gente[k].m && cerca(c, e.gente[k])); for (const k of l) m.so[k] = (m.so[k] || 0) + 1 / l.length; } m.hay[i] = c.hay; if (c.hay && m.mio === i) m.mio = -1; });
    e.gente.forEach((g, k) => { if (g.v > 3.3 && k !== j.cuerpo && dist(g, j) < 700) m.so[k] = Math.max(m.so[k] || 0, u.rng() < 0.02 ? 1.4 : 0); }); for (const k in m.so) m.so[k] *= 1 - dt * 0.035;
    m.p = (m.p ?? u.entre(0.5, 3)) - dt; let el = -1, s = m.cal; for (const k in m.so) if (m.so[k] > s && +k !== j.cuerpo && dist(e.gente[k], j) < 620) { s = m.so[k]; el = +k; }
    let t = null; if (el >= 0 && j.rec <= 0) { const g = e.gente[el]; t = { x: g.x, y: g.y }; if (dist(g, j) < 175 && objetivo(e.gente, j.cuerpo, j.x, j.y, j.d) === el) { m.apunta = (m.apunta ?? u.entre(0.1, 0.5)) - dt; if (m.apunta <= 0) { m.e.b = true; m.apunta = null; m.so[el] = 0; m.e.x = m.e.y = 0; return m.e; } } if (dist(g, j) < 45) { m.e.x = m.e.y = 0; return m.e; } }
    else {
      if (m.p > 0) { m.e.x = m.e.y = 0; const c = e.cuadros[m.c]; if (c?.hay && cerca(c, j) && m.p < m.roba) { m.e.a = true; m.p = Math.max(m.p, 0.05); m.mio = m.c; } else if (c && !c.hay && m.e.a === false && m.p < m.roba) { m.roba = -1; m.p = u.entre(0.2, 1.6); } return m.e; }
      if (!m.t) { let b = 1e9; m.c = -1; for (const c of e.cuadros) { if (!c.hay) continue; const q = dist(c, j) * u.entre(0.5, 1.5) - c.v * 160; if (q < b) { b = q; m.c = c.id; } } m.t = m.c >= 0 && u.rng() < 0.85 ? mirador(u, e.cuadros[m.c]) : (m.c = -1, destino(e, u)); m.n = 14; } t = m.t; if ((m.n -= dt) <= 0) m.t = null;
    }
    const d = rumbo(j, t); if (d < 0) { m.t = null; m.roba = m.c >= 0 ? u.entre(0.05, 1.2) : -1; m.p = m.c >= 0 ? m.roba + u.entre(0.2, 1.6) : u.entre(0.6, 2.6); m.e.x = m.e.y = 0; return m.e; } m.k = (m.k ?? 0) - dt; if (m.d === undefined || m.k <= 0) { m.d = d; m.k = 0.12; } m.e.x = DIR[m.d][0]; m.e.y = DIR[m.d][1]; return m.e;
  },
  // Nadie recibe qué visitante es cada persona: solo el suyo
  instantanea(e, para) { const js = {}; for (const id in e.jugadores) { const j = e.jugadores[id]; js[id] = id === para ? j : { puntos: j.puntos, fuera: j.fuera > 0 ? 1 : 0 }; } return { ...e, jugadores: js, mente: undefined, gente: e.gente.map(g => ({ x: Math.round(g.x), y: Math.round(g.y), d: g.d, m: g.m, v: g.v > 0 ? Math.round(g.v * 5) / 5 : 0 })) }; },
  restaurar(e, u) { const s = { ...e, jugadores: {}, gente: e.gente.map(g => ({ ...g })), mente: e.gente.map(() => ({ p: u.entre(0, 3), n: 9, t: null })) }; for (const id in e.jugadores) { const j = e.jugadores[id]; if (typeof j.x === 'number') s.jugadores[id] = { ...j }; } for (const id in e.jugadores) if (!s.jugadores[id]) { reglas.entrar(s, { id }, u); s.jugadores[id].puntos = e.jugadores[id].puntos; } return s; },
};

// ---------------------------------------------------------------- dibujo: museo de grabado antiguo, visitantes de papel recortado
const circ = (c, x, y, q) => { c.beginPath(); c.arc(x, y, q, 0, TAU); }, linea = (c, g = 4, col = TINTA) => { c.strokeStyle = col; c.lineWidth = g; c.lineJoin = c.lineCap = 'round'; c.stroke(); }, caja = (c, x, y, w, h, q) => { c.beginPath(); c.roundRect(x, y, w, h, q); }, poli = (c, l) => { c.beginPath(); for (const p of l) c.lineTo(...p); c.closePath(); };
const ABRIGO = ['#3f6f6a', '#b5543c', '#d9a441', '#4a5d8c', '#8a4a6b', '#6d7f45', '#c9b08c', '#54433f', '#d98c7a'], PIEL = ['#f3c9a2', '#d79a6c', '#9c6240', '#f0b795'], PELO = ['#3a2620', '#a8562c', '#d8b25e', '#8d8784', '#1f1a22'];
let paso = [], prev = null, gestos = [], hueco = 0;
function sala(c) {
  // espiga de madera
  c.fillStyle = '#dcb98c'; c.fillRect(-500, 0, W + 1000, H + 500); for (let y = 0; y < 26; y++) for (let x = -8; x < 36; x++) { const X = x * 60, Y = 150 + y * 34, k = (x + 40) % 2; c.fillStyle = ['#d3ab7a', '#e3c398', '#c99f6e'][(x * 7 + y * 5 + 300) % 3]; poli(c, k ? [[X, Y], [X + 60, Y + 30], [X + 60, Y + 62], [X, Y + 32]] : [[X, Y + 30], [X + 60, Y], [X + 60, Y + 32], [X, Y + 62]]); c.fill(); c.strokeStyle = '#b98d5e'; c.lineWidth = 2; c.stroke(); }
  c.fillStyle = 'rgba(35,26,28,.16)'; c.fillRect(-500, MURO, W + 1000, 26);
  // alfombra
  for (const [q, col] of [[0, '#5d1f2d'], [14, ORO], [22, GRANA]]) { caja(c, 560 + q, 640 + q, 480 - q * 2, 190 - q * 2, 10); c.fillStyle = col; c.fill(); } for (let i = 0; i < 7; i++) { poli(c, [[620 + i * 60, 705], [646 + i * 60, 735], [620 + i * 60, 765], [594 + i * 60, 735]]); c.fillStyle = i % 2 ? ORO : '#a8485a'; c.fill(); }
  // pared
  c.fillStyle = GRANA; c.fillRect(-500, -400, W + 1000, MURO + 400); c.fillStyle = '#8a3745'; for (let x = -500; x < W + 500; x += 56) c.fillRect(x, -400, 26, MURO + 400); c.fillStyle = '#4c1b27'; c.fillRect(-500, MURO - 34, W + 1000, 34); c.fillStyle = ORO; c.fillRect(-500, MURO - 40, W + 1000, 7); c.fillStyle = TINTA; c.fillRect(-500, MURO - 3, W + 1000, 6); c.fillStyle = CREMA; c.fillRect(-500, -46, W + 1000, 26); c.fillStyle = '#d9bd8c'; for (let x = -500; x < W + 500; x += 34) c.fillRect(x, -20, 18, 12); c.fillStyle = TINTA; c.fillRect(-500, -48, W + 1000, 4);
  for (const x of [-26, W + 26]) { c.fillStyle = '#ead3aa'; c.fillRect(x - 34, -20, 68, H + 10); c.strokeStyle = TINTA; c.lineWidth = 5; c.strokeRect(x - 34, -20, 68, H + 10); c.strokeStyle = '#c9a878'; c.lineWidth = 6; for (const k of [-16, 0, 16]) { c.beginPath(); c.moveTo(x + k, 0); c.lineTo(x + k, H - 40); c.stroke(); } c.fillStyle = '#d9bd8c'; c.fillRect(x - 44, H - 40, 88, 50); c.strokeStyle = TINTA; c.lineWidth = 5; c.strokeRect(x - 44, H - 40, 88, 50); }
}
function tabique(c, [x, y, w, h]) { c.fillStyle = 'rgba(35,26,28,.22)'; c.fillRect(x + 8, y + h, w + 8, 14); c.fillStyle = '#ead3aa'; c.fillRect(x, y - 96, w, 26); c.fillStyle = '#8a3745'; c.fillRect(x, y - 74, w, h + 74); c.fillStyle = '#4c1b27'; c.fillRect(x, y + h - 16, w, 16); c.fillStyle = ORO; c.fillRect(x, y + h - 20, w, 5); c.strokeStyle = TINTA; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeRect(x, y - 96, w, h + 96); c.beginPath(); c.moveTo(x, y - 72); c.lineTo(x + w, y - 72); c.stroke(); }
const MOTIVO = [
  (c, z) => { c.fillStyle = '#f0a35e'; c.fillRect(-50, -40, 100, 80); circ(c, 14, -4, 17); c.fillStyle = '#f7e3a1'; c.fill(); c.fillStyle = '#2f6f7a'; c.fillRect(-50, 8, 100, 40); poli(c, [[-30, 12], [6, 12], [-2, 22], [-22, 22]]); c.fillStyle = '#7a2e2a'; c.fill(); poli(c, [[-12, 9], [-12, -22], [8, 9]]); c.fillStyle = '#fff6df'; c.fill(); },
  c => { c.fillStyle = '#eadfc4'; c.fillRect(-50, -40, 100, 80); for (const [x, y, q, k] of [[-18, -6, 24, '#d9482b'], [16, 8, 20, '#2f5d8c'], [6, -20, 11, '#e8b84a']]) { circ(c, x, y, q); c.fillStyle = k; c.fill(); } c.beginPath(); c.moveTo(-44, 30); c.lineTo(40, -32); linea(c, 4); },
  c => { c.fillStyle = '#3d5a4c'; c.fillRect(-50, -40, 100, 80); c.fillStyle = '#23303d'; poli(c, [[-32, 44], [-20, 14], [20, 14], [32, 44]]); c.fill(); c.beginPath(); c.ellipse(0, -8, 17, 22, 0, 0, TAU); c.fillStyle = '#e6b48c'; c.fill(); c.beginPath(); c.arc(0, -14, 19, Math.PI, 0); c.fillStyle = '#2a1c1c'; c.fill(); for (const s of [-1, 1]) { circ(c, s * 7, -7, 2.4); c.fill(); } c.beginPath(); c.moveTo(-6, 5); c.quadraticCurveTo(2, 9, 8, 3); linea(c, 2.5); },
  c => { c.fillStyle = '#c7d9d2'; c.fillRect(-50, -40, 100, 80); poli(c, [[-50, 30], [-18, -26], [10, 18], [24, -6], [50, 26], [50, 44], [-50, 44]]); c.fillStyle = '#4d6b7c'; c.fill(); poli(c, [[-27, -10], [-18, -26], [-8, -10], [-18, -4]]); c.fillStyle = '#fff'; c.fill(); c.fillStyle = '#8aa35a'; c.fillRect(-50, 28, 100, 14); },
  c => { c.fillStyle = '#efc7b0'; c.fillRect(-50, -40, 100, 80); c.fillStyle = '#7a4a3a'; c.fillRect(-50, 18, 100, 24); c.beginPath(); c.moveTo(0, -22); c.bezierCurveTo(12, -8, 24, 4, 20, 18); c.quadraticCurveTo(0, 36, -20, 18); c.bezierCurveTo(-24, 4, -12, -8, 0, -22); c.fillStyle = '#a9b83c'; c.fill(); c.beginPath(); c.moveTo(0, -20); c.lineTo(5, -32); linea(c, 4); },
  c => { c.fillStyle = '#41335c'; c.fillRect(-50, -40, 100, 80); circ(c, 26, -20, 11); c.fillStyle = '#f7e3a1'; c.fill(); c.fillStyle = TINTA; c.beginPath(); c.ellipse(-6, 22, 24, 20, 0, 0, TAU); c.fill(); circ(c, -6, -6, 16); c.fill(); poli(c, [[-20, -12], [-20, -30], [-8, -20]]); c.fill(); poli(c, [[8, -12], [8, -30], [-4, -20]]); c.fill(); for (const s of [-1, 1]) { circ(c, -6 + s * 6, -7, 3.5); c.fillStyle = '#e8b84a'; c.fill(); } },
];
function cuadro(c, q, v, yo) {
  const x = q.x, y = q.y - (q.y > 300 ? 62 : 102), e = q.y > 300 ? 0.8 : 1.12, o = q.v > 1; c.save(); c.translate(x + (q.r ? Math.sin(v.t * 55) * 2.6 * q.r : 0), y); if (q.r) c.rotate(Math.sin(v.t * 41) * 0.03 * q.r + 0.05 * q.r); c.scale(e, e);
  if (!q.hay) { c.fillStyle = 'rgba(35,26,28,.35)'; c.fillRect(-56, -46, 112, 92); c.setLineDash([9, 8]); c.strokeStyle = CREMA; c.lineWidth = 3; c.strokeRect(-56, -46, 112, 92); c.setLineDash([]); circ(c, 0, -34, 4); c.fillStyle = CREMA; c.fill(); c.font = '800 34px Schibsted, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 6); c.restore(); return; }
  c.fillStyle = 'rgba(35,26,28,.4)'; c.fillRect(-54, -42, 118, 98); caja(c, -62, -52, 124, 104, 6); c.fillStyle = o ? ORO : '#a8763f'; c.fill(); linea(c, 5); if (o) { for (const [a, b] of [[-62, -52], [62, -52], [-62, 52], [62, 52]]) { circ(c, a, b, 11); c.fillStyle = '#ffdc7c'; c.fill(); linea(c, 4); } } c.save(); c.beginPath(); c.rect(-50, -40, 100, 80); c.clip(); if (q.k % 2) c.scale(-1, 1); MOTIVO[q.k % MOTIVO.length](c, q.k); c.restore(); c.strokeStyle = TINTA; c.lineWidth = 4; c.strokeRect(-50, -40, 100, 80);
  if (o) { const b = (v.t * 90 + x) % 420; if (b < 130) { c.save(); c.beginPath(); c.rect(-62, -52, 124, 104); c.clip(); c.fillStyle = 'rgba(255,255,255,.5)'; poli(c, [[b - 80, 60], [b - 58, 60], [b - 10, -60], [b - 32, -60]]); c.fill(); c.restore(); } } c.restore();
}
function visitante(c, v, g, p, i, x, y) {
  const [ab, go, pi, al, pe] = p, m = g.m, b = m ? Math.abs(Math.sin(paso[i])) : 0, sw = m ? Math.sin(paso[i]) : 0, [ux, uy] = DIR[g.d], esp = uy < -0.5, col = ABRIGO[ab], h = [0, 5, -4][al], bal = m ? 0 : Math.sin(v.t * 1.7 + i) * 0.8; c.save(); c.translate(x, y); c.scale(1.16, 1.16); c.fillStyle = 'rgba(35,26,28,.26)'; c.beginPath(); c.ellipse(2, 1, 20, 7, 0, 0, TAU); c.fill();
  c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 6, -14); c.lineTo(s * 6 + sw * s * 5 * Math.abs(ux), -2 - Math.max(0, sw * s) * 5); linea(c, 8.5); } c.translate(0, -b * 3 + bal);
  c.beginPath(); c.moveTo(-9, -46 - h); c.quadraticCurveTo(-17, -44 - h, -18, -11); c.quadraticCurveTo(0, -6, 18, -11); c.quadraticCurveTo(17, -44 - h, 9, -46 - h); c.closePath(); c.fillStyle = col; c.fill(); linea(c, 4);
  if (!esp) { c.beginPath(); c.moveTo(ux * 5, -44 - h); c.lineTo(ux * 6, -10); linea(c, 2.5); for (const q of [-34, -24]) { circ(c, ux * 6 + 5, q - h * 0.5, 1.8); c.fillStyle = CREMA; c.fill(); } } else { c.beginPath(); c.moveTo(-7, -14); c.lineTo(-7, -26); c.moveTo(7, -14); c.lineTo(7, -26); linea(c, 2.5); }
  if (go % 3 === 0) { c.beginPath(); c.moveTo(-10, -44 - h); c.quadraticCurveTo(0, -36 - h, 10, -44 - h); linea(c, 8, ['#d9482b', CREMA, '#e8b84a'][ab % 3]); }
  const Y = -57 - h; circ(c, 0, Y, 12.5); c.fillStyle = g.v > 0 ? '#e8584a' : PIEL[pi]; c.fill(); linea(c, 4); const pl = PELO[pe];
  if (esp && go !== 6) { circ(c, 0, Y - 1, 11); c.fillStyle = pl; c.fill(); } else { c.fillStyle = TINTA; for (const s of [-1, 1]) { circ(c, s * 4.4 + ux * 5, Y + 1 + uy * 2, 1.9); c.fill(); } if (go === 6) { c.beginPath(); c.moveTo(-7 + ux * 5, Y + 6); c.quadraticCurveTo(ux * 5, Y + 2, 7 + ux * 5, Y + 6); linea(c, 4.5, pl); } }
  if (go === 0) { caja(c, -10, Y - 24, 20, 15, 3); c.fillStyle = '#3a2b2f'; c.fill(); linea(c, 3.5); c.beginPath(); c.moveTo(-16, Y - 8); c.lineTo(16, Y - 8); linea(c, 6); } else if (go === 1) { c.beginPath(); c.ellipse(-2, Y - 10, 15, 7, -0.15, 0, TAU); c.fillStyle = '#b5343f'; c.fill(); linea(c, 3.5); circ(c, -3, Y - 18, 2.4); c.fill(); } else if (go === 2) { c.beginPath(); c.arc(0, Y - 2, 13, Math.PI, 0); c.closePath(); c.fillStyle = pl; c.fill(); linea(c, 3.5); circ(c, 0, Y - 17, 6.5); c.fillStyle = pl; c.fill(); linea(c, 3.5); } else if (go === 3) { c.beginPath(); c.ellipse(0, Y - 6, 22, 6, 0, 0, TAU); c.fillStyle = '#e9d29b'; c.fill(); linea(c, 3.5); c.beginPath(); c.arc(0, Y - 7, 11, Math.PI, 0); c.closePath(); c.fill(); linea(c, 3.5); c.beginPath(); c.moveTo(-10, Y - 10); c.lineTo(10, Y - 10); linea(c, 4, '#b5343f'); } else if (go === 4) { c.beginPath(); c.arc(0, Y - 2, 13, Math.PI * 0.95, 0.05 * Math.PI); c.closePath(); c.fillStyle = pl; c.fill(); linea(c, 3.5); } else if (go === 5) { c.beginPath(); c.arc(0, Y - 3, 13, Math.PI, 0); c.closePath(); c.fillStyle = '#5b6b8c'; c.fill(); linea(c, 3.5); c.beginPath(); c.moveTo(ux * 6, Y - 4); c.lineTo(ux * 6 + (ux < 0 ? -15 : 15), Y - 3); linea(c, 5); }
  c.restore();
}
function mano(c, x, y, a, s, col) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); caja(c, -30, -13, 24, 26, 5); c.fillStyle = col; c.fill(); linea(c, 5); caja(c, -8, -15, 32, 30, 12); c.fillStyle = CREMA; c.fill(); linea(c, 5); caja(c, 14, -13, 38, 12, 6); c.fill(); linea(c, 5); c.restore(); }

export default {
  id: 'impostor-del-museo', titulo: 'Impostor del museo', frase: 'Haz de visitante, roba cuadros y señala a quien no lo sea. Si te equivocas, quedas en evidencia.', min: 2, max: 6, plazas: 4, duracion: 120, letra: 'Abril Fatface', cifras: 'Schibsted', borde: 'recto',
  colores: { fondo: '#5d1f2d', panel: CREMA, tinta: TINTA, acento: GRANA, sobre: CREMA, jugadores: ['#e0572f', '#2f7fd0', '#e8b02c', '#3f9c5c', '#b35ac0', '#2fb3b0'] },
  mundo: { w: W, h: H }, margen: 1.02, demo: 6, reglas, interpolar: { jugadores: ['x', 'y'], gente: ['x', 'y'] },
  controles: { palanca: true, botones: [{ id: 'a', texto: 'Robar', ayuda: 'Mantener junto a un cuadro: robarlo', teclas: ['Space', 'KeyJ'] }, { id: 'b', texto: 'Señalar', ayuda: 'Señalar a la persona marcada', teclas: ['KeyE', 'KeyK', 'Enter'], raton: 0 }], texto: { palanca: 'Pasear' } },
  camara(v) { const j = v.e.jugadores[v.yo]; if (!v.vertical || !j || v.fase === 'fin') return { x: W / 2, y: H / 2 - 4, ancho: W + 60, alto: H + 40 }; return { x: limita(j.x, 380, W - 380), y: H / 2, ancho: 760, alto: H + 20 }; },
  predecir(j, ent, dt) { if (j.fuera > 0) return; j.quieto = Math.max(0, j.quieto - dt); pasea(j, ent, dt); },
  marcador: (e, id) => ({ puntos: e.jugadores[id]?.puntos ?? 0 }), puntosTexto: p => p + (p === 1 ? ' punto' : ' puntos'), recarga: (e, id) => { const j = e.jugadores[id]; return { a: 0, b: (j?.rec ?? 0) / REC }; }, alEmpezar() { paso = []; prev = null; gestos = []; hueco = 0; },
  dibujar(c, v, k) {
    const { e } = v, dt = v.dt; c.drawImage(k.capa('sala', W + 1000, H + 900, q => { q.translate(500, 400); sala(q); }), -500, -400, W + 1000, H + 900); for (const q of e.cuadros) if (q.y < 300) cuadro(c, q, v);
    const yo = e.jugadores[v.yo], mi = yo && !(yo.fuera > 0) ? yo.cuerpo ?? -1 : -1, G = e.gente.map((g, i) => (i === mi ? { ...g, x: yo.x, y: yo.y, d: yo.d, m: yo.m } : g)); if (!prev) prev = G.map(g => g.x + g.y);
    G.forEach((g, i) => { paso[i] = (paso[i] ?? i) + (g.m ? dt * 9.5 : 0); }); const ob = mi >= 0 && v.fase === 'juego' && !(yo.rec > 0) && !(yo.quieto > 0) ? objetivo(G, mi, yo.x, yo.y, yo.d) : -1;
    if (mi >= 0) { c.beginPath(); c.ellipse(yo.x, yo.y + 1, 32, 14, 0, 0, TAU); c.fillStyle = k.color(v.yo); c.fill(); linea(c, 4); } if (ob >= 0) { c.beginPath(); c.ellipse(G[ob].x, G[ob].y + 1, 34, 15, 0, 0, TAU); c.setLineDash([12, 9]); c.lineDashOffset = -v.t * 30; linea(c, 5, '#fff'); c.setLineDash([]); }
    const cosas = G.map((g, i) => [g.y, 0, i]); for (const t of TABIQUES) cosas.push([t[1] + t[3], 1, t]); cosas.sort((a, b) => a[0] - b[0]); for (const [, t, a] of cosas) if (t) { tabique(c, a); for (const q of e.cuadros) if (q.y > 300 && q.x > a[0] && q.x < a[0] + a[2]) cuadro(c, q, v); } else { visitante(c, v, G[a], e.pinta[a], a, G[a].x, G[a].y); if (G[a].v > 0) { c.font = `46px ${k.letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = TINTA; const Y = G[a].y - 108 + Math.sin(v.t * 14) * 4; c.strokeText('¡!', G[a].x, Y); c.fillStyle = '#ff8b6b'; c.fillText('¡!', G[a].x, Y); } }
    if (mi >= 0) { // solo tú ves esta flecha
      const y = yo.y - 112 + Math.sin(v.t * 5) * 6; poli(c, [[yo.x - 17, y - 16], [yo.x + 17, y - 16], [yo.x, y + 10]]); c.fillStyle = k.color(v.yo); c.fill(); linea(c, 5, CREMA); if (v.fase === 'juego') { const q = e.cuadros.find(z => z.hay && cerca(z, yo)); if (yo.robo > 0) { c.beginPath(); c.arc(yo.x, y - 40, 19, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, yo.robo / ROBO)); linea(c, 14); linea(c, 8, ORO); } else if (q && !yo.m) nota(c, q.x, q.y + (q.y > 300 ? 10 : -26), v.uso === 'tactil' ? 'Mantén Robar' : 'Mantén Espacio', v); }
      if (v.fase === 'cuenta') { circ(c, yo.x, yo.y - 40, 95 + Math.sin(v.t * 6) * 10); linea(c, 14); linea(c, 7, k.color(v.yo)); }
    }
    if (ob >= 0) nota(c, G[ob].x, G[ob].y + 26, v.uso === 'tactil' ? 'Señalar' : 'E: señalar', v);
    if (v.fase === 'cierre' || v.fase === 'fin') for (const id in e.jugadores) { const j = e.jugadores[id]; if (!(j.cuerpo >= 0) || typeof j.x !== 'number') continue; c.beginPath(); c.ellipse(j.x, j.y - 40, 40, 60, 0, 0, TAU); linea(c, 11); linea(c, 6, k.color(id)); k.etiqueta(c, j.x, j.y + 34, id, { tam: 30, color: TINTA, borde: CREMA }); }
  },
  encima(c, v, k) {
    gestos = gestos.filter(g => (g.t += v.dt) < 1.5); for (const g of gestos) { const a = Math.atan2(g.y2 - g.y, g.x2 - g.x), l = Math.min(1, g.t * 7), d = Math.hypot(g.x2 - g.x, g.y2 - g.y), q = Math.max(30, d - 70) * l, bueno = g.k === 'pillado'; c.globalAlpha = Math.min(1, (1.5 - g.t) * 4); if (bueno) { c.fillStyle = 'rgba(255,240,190,.5)'; poli(c, [[g.x2 - 150, -60], [g.x2 + 150, -60], [g.x2 + 62, g.y2 + 8], [g.x2 - 62, g.y2 + 8]]); c.fill(); visitante(c, { t: v.t }, { d: 2, m: 0, v: 1 }, g.pinta, 0, g.x2 + Math.sin(v.t * 40) * 3, g.y2 + Math.max(0, g.t - 0.9) ** 2 * -900); } c.beginPath(); c.moveTo(g.x, g.y - 48); c.lineTo(g.x + Math.cos(a) * q, g.y - 48 + Math.sin(a) * q); linea(c, 17); linea(c, 9, k.color(g.id)); mano(c, g.x + Math.cos(a) * q, g.y - 48 + Math.sin(a) * q, a, 1.05, k.color(g.id)); c.globalAlpha = 1; }
  },
  hud(c, v, k, { w, h }) {
    const j = v.e.jugadores[v.yo]; hueco = Math.max(0, hueco - v.dt); if (hueco > 0) { const g = Math.min(1, hueco * 2) * (0.5 + 0.5 * Math.sin(v.t * 18)); c.globalAlpha = g * 0.55; c.fillStyle = '#ff5a45'; c.fillRect(0, 0, w, 9); c.fillRect(0, h - 9, w, 9); c.fillRect(0, 0, 9, h); c.fillRect(w - 9, 0, 9, h); c.globalAlpha = 1; }
    if (!j || !(j.fuera > 0) || v.fase !== 'juego') return; c.fillStyle = 'rgba(35,26,28,.55)'; c.fillRect(0, 0, w, h); c.font = `${Math.min(58, w * 0.075)}px ${k.letra}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = CREMA; c.fillText('¡Te descubrieron!', w / 2, h * 0.42); c.font = '800 20px Schibsted, sans-serif'; c.fillText('Ahora serás otro visitante. Búscate.', w / 2, h * 0.42 + 48);
  },
  alEvento({ t, d }, v, k) {
    const mio = d.id === v.yo || d.v === v.yo;
    if (t === 'robo') { hueco = 0.9; const y = d.y - (d.y > 300 ? 62 : 102); k.sonar((q, n, m, { nota }) => { for (let i = 0; i < 6; i++) nota(q, n + i * 0.11, { de: i % 2 ? 660 : 880, dur: 0.1, vol: 0.16, onda: 'square' }); }, { x: d.x, vol: 0.9 }); k.sonar('tajo', { x: d.x, vol: 0.7 }); k.sacudir(0.3); k.estallido({ x: d.x, y, n: 18, color: [ORO, CREMA, '#a8763f'], forma: 'cuadro', tam: 10, vel: 380, grav: 600 }); k.anillo({ x: d.x, y, color: '#ff8b6b', a: 170, grosor: 16, vida: 0.6 }); k.rotulo({ x: limita(d.x, 150, W - 150), y: Math.max(40, y - 10), texto: d.v > 1 ? '¡El de oro!' : '¡Robo!', color: d.v > 1 ? '#ffdc7c' : CREMA, borde: TINTA, tam: d.v > 1 ? 58 : 46, sube: 30, vida: 1.2 }); }
    else if (t === 'mio') { k.sonar('moneda', { x: d.x }); const j = v.e.jugadores[v.yo]; if (j) k.rotulo({ x: j.x, y: j.y - 150, texto: '+' + d.v, color: '#ffdc7c', borde: TINTA, tam: 54 }); }
    else if (t === 'pillado') { gestos.push({ ...d, k: t, t: 0, pinta: v.e.pinta[d.c] || v.e.pinta[0] }); k.sonar('silbato', { x: d.x2 }); k.sonar('golpe', { x: d.x2 }); k.sacudir(mio ? 0.8 : 0.45); k.acercar(0.05); k.estallido({ x: d.x2, y: d.y2 - 50, n: 26, color: [ORO, '#fff', k.color(d.v)], forma: 'estrella', tam: 15, vel: 560 }); k.rotulo({ x: limita(d.x2, 220, W - 220), y: d.y2 - 150, texto: d.v === v.yo ? '¡Te pillaron!' : `¡Era ${k.nombre(d.v)}!`, color: '#ffdc7c', borde: TINTA, tam: 62, vida: 1.7, sube: 30 }); k.rotulo({ x: d.x, y: d.y - 130, texto: '+' + d.b, color: CREMA, borde: TINTA, tam: 48, vida: 1.3 }); }
    else if (t === 'error') { gestos.push({ ...d, k: t, t: 0 }); k.sonar('no', { x: d.x, vol: 2 }); k.sonar((q, n, m, { nota }) => [330, 311, 294, 262].forEach((f, i) => nota(q, n + 0.15 + i * 0.16, { de: f, dur: 0.18, vol: 0.2, onda: 'sawtooth' })), { x: d.x, vol: 0.7 }); k.sacudir(mio ? 0.5 : 0.2); k.rotulo({ x: limita(d.x2, 200, W - 200), y: d.y2 - 130, texto: '¡Oiga, yo no!', color: CREMA, borde: TINTA, tam: 48, vida: 1.4, sube: 30 }); if (d.id === v.yo) k.rotulo({ x: d.x, y: d.y - 150, texto: '¡Todos te miran! −1', color: '#ff8b6b', borde: TINTA, tam: 44, vida: 1.6, sube: 20 }); }
    else if (t === 'nadie') k.sonar('no'); else if (t === 'cuelga') k.sonar('empuje', { x: d.x, vol: 0.4 });
    else if (t === 'eres') { k.sonar('campana', { x: d.x, tono: 1.5 }); for (const a of [120, 220, 340]) k.anillo({ x: d.x, y: d.y - 40, color: k.color(v.yo), de: a, a: 40, grosor: 14, vida: 0.4 + a / 500 }); }
  },
};
function nota(c, x, y, t, v) { const s = Math.max(22, 13 / v.esc); c.font = `800 ${s}px Schibsted, sans-serif`; const a = c.measureText(t).width + s; caja(c, x - a / 2, y - s * 0.8, a, s * 1.6, s * 0.4); c.fillStyle = TINTA; c.fill(); c.fillStyle = CREMA; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 1); }
