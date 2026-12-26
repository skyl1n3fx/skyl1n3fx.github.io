// Las seis cocinas y su geometría: plano, suelos que giran, mesas que vuelan y choques. Sin DOM.
// Letras del plano: # encimera · w encimera de la regadera · k tabla · o caldero · f fregadero · p cuencos limpios · r cuencos sucios
//   s S ventanillas (equipo 0 y 1) · x cubo · 0-5 cesta del ingrediente · n barril de bayas · D boca del dragón · d su cuerpo · . suelo · espacio = vacío
const LEGEND = '#wkofprsSx012345nDd';
const PLANS = [
  { name: 'Posada del Alba', hint: 'Pica, hierve y sirve', wash: false,
    map: ['#0p#s#S#p1#', 'w.........x', 'k.........k', '#...#o#...#', 'k...#o#...k', '#.........#', '...........', '...........'],
    menu: ['b3000', 'b0300', 'b2100', 'b1200'], every: 15, max: 4 },
  { name: 'Patio de las Bayas', hint: 'Las bayas se escapan', wash: true,
    map: ['#0#srpS#1##', 'w.........x', 'k...o#o...k', 'k...#f#...k', '#..........', '..........n', '...........', '...........'],
    menu: ['b0030', 'b2010', 'b1020', 'b0210', 'b0120', 'b2100', 'b1200'], every: 15, max: 4 },
  { name: 'El Torno', hint: 'El suelo da media vuelta', wash: true,
    map: ['#0#srpS#1##', 'w.........x', 'f..........', '#..........', '4..ok#ko...', '#..........', '..........n', '...........'],
    disc: { x: 5, y: 4, r: 2.56, hold: 9, turn: 1.6 },
    menu: ['b00004', 'b03004', 'b2100', 'b02104', 'b0120', 'b30004', 'b1110'], every: 14, max: 5 },
  { name: 'Mesas al Vuelo', hint: 'Lanza de orilla a orilla', wash: true,
    map: ['#0k1   rsS#', 'w...   ...x', 'k...   ...p', '#...   ...f', '4...   ...o', '#...   ...o', '...........', 'n...   #k#.'],
    fly: [{ pts: [[4, 2], [6, 2]], hold: 3, go: 2 }, { pts: [[6, 4], [4, 4]], hold: 3, go: 2 }],
    menu: ['b00004', 'b1200', 'b00304', 'b2010', 'b01204', 'b0210', 'b30004'], every: 15, max: 5 },
  { name: 'Don Brasas', hint: 'El dragón hornea, pero se enfada', wash: true,
    map: ['#5rsdddS#0#', 'w...dDd...1', '4.........x', 'k..o#.#o..k', '#....#....#', 'f..........', 'p.........n', '...........'],
    menu: ['b00005', 'b000045', 'b30005', 'b1200', 'b20105', 'b02104', 'b10205', 'b030045'], every: 15, max: 5 },
  { name: 'Desayuno de Luna', hint: 'Todo a la vez', wash: true,
    map: ['#5rsdddS#0#', '1...dDd...3', 'k.........k', '4.........#', 'w...o#o...x', 'f.........#', 'p.........n', '...........'],
    disc: { x: 5, y: 4, r: 1.6, hold: 8, turn: 1.4 }, fly: [{ pts: [[8, 3], [8, 6]], hold: 5, go: 3 }],
    menu: ['b2001', 'b1002', 'b00215', 'b02014', 'b01115', 'b000045', 'b1101', 'b02105', 'b100245', 'b1110'], every: 14, max: 5 },
];
export const COUNT = PLANS.length, TEAMS = 2, R = 0.29, TIME = 150;
export const teamOf = c => (c === 'S' ? 1 : 0);

function build(p, id) {
  const w = p.map[0].length, h = p.map.length, st = [], voids = [];
  p.map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === ' ') return voids.push({ x, y, a: 0 });
    if (!LEGEND.includes(c)) return;
    const s = { i: st.length, c, x, y, disc: false, fly: null }; if (p.disc && Math.hypot(x - p.disc.x, y - p.disc.y) < p.disc.r - 0.4) s.disc = true; st.push(s);
  }));
  (p.fly || []).forEach(f => st.push({ i: st.length, c: 'T', x: f.pts[0][0], y: f.pts[0][1], disc: false, fly: f }));
  let pot = 0; for (const s of st) if (s.c === 'o') s.team = pot++ % 2; else if (s.c === 's' || s.c === 'S') s.team = teamOf(s.c);
  return { id, name: p.name, hint: p.hint, wash: p.wash, menu: p.menu, every: p.every, max: p.max, w, h, st, voids, disc: p.disc || null, map: p.map, moving: st.filter(s => s.disc || s.fly).map(s => s.i) };
}
export const KITCHENS = PLANS.map(build);
export const kitchenOf = i => KITCHENS[Number.isInteger(i) && i >= 0 && i < COUNT ? i : 0];

const ease = k => k * k * (3 - 2 * k);
export function discAngle(K, t) { const d = K.disc; if (!d) return 0; const P = d.hold + d.turn, n = Math.floor(t / P), k = Math.max(0, t - n * P - d.hold) / d.turn; return (n + ease(Math.min(1, k))) * Math.PI / 2; }
export const discIn = (K, t) => { const d = K.disc, P = d.hold + d.turn; return d.hold - (t % P); }; // segundos hasta el próximo giro; negativo si gira
export function flyK(f, t) { const P = (f.hold + f.go) * 2, u = t % P; return u < f.hold ? 0 : u < f.hold + f.go ? ease((u - f.hold) / f.go) : u < f.hold * 2 + f.go ? 1 : 1 - ease((u - f.hold * 2 - f.go) / f.go); }
// Dónde está una pieza en el instante t (centro y giro)
export function where(K, s, t, o = {}) {
  if (s.disc) { const d = K.disc, a = discAngle(K, t), c = Math.cos(a), n = Math.sin(a), x = s.x - d.x, y = s.y - d.y; o.x = d.x + x * c - y * n; o.y = d.y + x * n + y * c; o.a = a; }
  else if (s.fly) { const k = flyK(s.fly, t), [p, q] = s.fly.pts; o.x = p[0] + (q[0] - p[0]) * k; o.y = p[1] + (q[1] - p[1]) * k; o.a = 0; }
  else { o.x = s.x; o.y = s.y; o.a = 0; }
  return o;
}
const W = { x: 0, y: 0, a: 0 };
// Saca un círculo de una caja de 1x1 girada. Devuelve cuánto estaba metido.
function eject(p, b, r) {
  const c = Math.cos(b.a), n = Math.sin(b.a), dx = p.x - b.x, dy = p.y - b.y, lx = dx * c + dy * n, ly = -dx * n + dy * c;
  const qx = Math.max(-0.5, Math.min(0.5, lx)), qy = Math.max(-0.5, Math.min(0.5, ly)); let ox = lx - qx, oy = ly - qy, d = Math.hypot(ox, oy), deep;
  if (d >= r) return 0;
  if (d > 1e-6) { deep = r - d; ox *= deep / d; oy *= deep / d; }
  else { const sx = 0.5 - Math.abs(lx), sy = 0.5 - Math.abs(ly); if (sx < sy) { ox = Math.sign(lx || 1) * (sx + r); oy = 0; deep = sx + r; } else { ox = 0; oy = Math.sign(ly || 1) * (sy + r); deep = sy + r; } }
  p.x += ox * c - oy * n; p.y += ox * n + oy * c; return deep;
}
const near = (p, b) => Math.abs(p.x - b.x) < 1.05 && Math.abs(p.y - b.y) < 1.05;
export function pushOut(K, t, p, r = R, voids = true) {
  let deep = 0;
  for (let k = 0; k < 2; k++) {
    for (const s of K.st) { const b = where(K, s, t, W); if (near(p, b)) deep = Math.max(deep, eject(p, b, r)); }
    if (voids) for (const v of K.voids) if (near(p, v)) deep = Math.max(deep, eject(p, v, r * 0.6));
    p.x = Math.max(-0.5 + r, Math.min(K.w - 0.5 - r, p.x)); p.y = Math.max(-0.5 + r, Math.min(K.h - 0.5 - r, p.y));
  }
  return deep;
}
// Lleva a quien va montado en el suelo giratorio
export function carry(K, t, dt, p) {
  if (!K.disc || Math.hypot(p.x - K.disc.x, p.y - K.disc.y) > K.disc.r) return 0;
  const a = discAngle(K, t) - discAngle(K, t - dt); if (!a) return 0; const c = Math.cos(a), n = Math.sin(a), x = p.x - K.disc.x, y = p.y - K.disc.y;
  p.x = K.disc.x + x * c - y * n; p.y = K.disc.y + x * n + y * c; return a;
}
// Un paso de cuerpo entero: arrastre, avance y choques. Al rozar una encimera se desliza a paso completo.
export function step(K, t, dt, p, vx, vy) {
  carry(K, t, dt, p); const x = p.x, y = p.y, want = Math.hypot(vx, vy) * dt; p.x += vx * dt; p.y += vy * dt; pushOut(K, t, p);
  if (want > 0.001) { const mx = p.x - x, my = p.y - y, got = Math.hypot(mx, my), f = mx * vx + my * vy; if (f > 0 && got > want * 0.45 && got < want * 0.96) { p.x = x + mx / got * want; p.y = y + my / got * want; pushOut(K, t, p); } }
  return p;
}
export const isVoid = (K, x, y) => K.voids.some(v => Math.abs(v.x - x) < 0.5 && Math.abs(v.y - y) < 0.5);
export const inside = (K, x, y) => x > -0.5 && y > -0.5 && x < K.w - 0.5 && y < K.h - 0.5;

// Rejilla de paso para los bots y para caminar con el ratón: 1 = ocupado
export function grid(K, t) {
  const g = new Uint8Array(K.w * K.h); for (const v of K.voids) g[v.y * K.w + v.x] = 1;
  for (const s of K.st) { const b = where(K, s, t, W); for (const x of new Set([Math.floor(b.x + 0.12), Math.ceil(b.x - 0.12)])) for (const y of new Set([Math.floor(b.y + 0.12), Math.ceil(b.y - 0.12)])) if (x >= 0 && y >= 0 && x < K.w && y < K.h) g[y * K.w + x] = 1; }
  return g;
}
export const cell = (K, p) => Math.max(0, Math.min(K.h - 1, Math.round(p.y))) * K.w + Math.max(0, Math.min(K.w - 1, Math.round(p.x)));
// Distancias a pie desde una celda a todas
export function flood(K, g, from) {
  const d = new Int16Array(g.length).fill(999), q = [from]; d[from] = 0;
  for (let i = 0; i < q.length; i++) { const c = q[i], x = c % K.w, y = (c / K.w) | 0; for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (nx < 0 || ny < 0 || nx >= K.w || ny >= K.h) continue; const n = ny * K.w + nx; if (g[n] || d[n] <= d[c] + 1) continue; d[n] = d[c] + 1; q.push(n); } }
  return d;
}
// Celdas desde las que se alcanza un punto
export const around = (K, g, b) => { const x = Math.round(b.x), y = Math.round(b.y); return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, c]) => a >= 0 && c >= 0 && a < K.w && c < K.h && !g[c * K.w + a]).map(([a, c]) => c * K.w + a); };
// Siguiente punto del camino hacia la celda «to», acortando en línea recta mientras no haya obstáculos
export function route(K, g, from, to) {
  const d = flood(K, g, to); if (d[from] >= 999) return null; const path = []; let c = from;
  while (c !== to) { const x = c % K.w, y = (c / K.w) | 0; let best = c; for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (nx < 0 || ny < 0 || nx >= K.w || ny >= K.h) continue; const n = ny * K.w + nx; if (d[n] < d[best]) best = n; } if (best === c) return null; c = best; path.push([c % K.w, (c / K.w) | 0]); }
  return path;
}
export function clear(K, g, ax, ay, bx, by) { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.2); for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n; for (const [ox, oy] of [[0.27, 0.27], [-0.27, 0.27], [0.27, -0.27], [-0.27, -0.27]]) { const cx = Math.round(x + ox), cy = Math.round(y + oy); if (cx < 0 || cy < 0 || cx >= K.w || cy >= K.h || g[cy * K.w + cx]) return false; } } return true; }
