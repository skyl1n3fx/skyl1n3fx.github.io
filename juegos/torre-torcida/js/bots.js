// Constructores automáticos: miran el perfil de su torre, eligen hueco y mueven la pieza como lo haría una persona.
import { KINDS, F } from './pieces.js';
import { REACH } from './tower.js';
export const BOT_NAMES = ['Doña Cornisa', 'Yeso', 'Plomada', 'Maese Teja', 'Azulita', 'Ladrillín', 'Tía Gárgola', 'Alféizar', 'Dintel', 'Capitel'];
export const LEVELS = [
  { name: 'Aprendices', rate: 0.42, noise: 2.2, slip: 0.24, fast: 0.1, magic: 0.25, lag: 1.1 },
  { name: 'Albañiles', rate: 0.24, noise: 0.9, slip: 0.08, fast: 0.5, magic: 0.6, lag: 0.4 },
  { name: 'Maestros', rate: 0.13, noise: 0.15, slip: 0.015, fast: 1, magic: 0.95, lag: 0 },
];
const Q = Math.PI / 2, memo = new Map();

// Perfil inferior de cada pieza para sus cuatro giros, en octavos de ladrillo y medido desde el punto de giro
function under(kind, rot, s) {
  const key = kind * 8 + rot + (s > 1 ? 1000 : 0); let r = memo.get(key); if (r) return r;
  const K = KINDS[kind], c = Math.round(Math.cos(rot * Q)), n = Math.round(Math.sin(rot * Q)), ps = K.loc.map(p => { const o = []; for (let i = 0; i < p.length; i += 2) { const x = (p[i] - K.pv[0]) * s, y = (p[i + 1] - K.pv[1]) * s; o.push(c * x - n * y, n * x + c * y); } return o; });
  const xs = ps.flatMap(p => p.filter((_, i) => i % 2 === 0)), x0 = Math.min(...xs), x1 = Math.max(...xs), a = Math.floor(x0 * 8 + 1e-6), z = Math.ceil(x1 * 8 - 1e-6), bot = [], up = [], top = Math.max(...ps.flatMap(p => p.filter((_, i) => i % 2)));
  for (let q = a; q < z; q++) { const x = (q + 0.5) / 8; let m = 99, M = -99; for (const p of ps) for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, d = p[j] - p[i]; if (Math.abs(d) < 1e-6 || (x - p[i]) * (x - p[j]) > 0) continue; const y = p[i + 1] + (p[j + 1] - p[i + 1]) * (x - p[i]) / d; m = Math.min(m, y); M = Math.max(M, y); } bot.push(m); up.push(M); }
  r = { a, bot, up, top, com: (-K.pv[0] * c + K.pv[1] * n) * s }; memo.set(key, r); return r;
}

export function plan(T, noise = 0, rnd = Math.random) {
  const b = T.active, H = T.profile(), o = (REACH + 2) * 8, now = T.top(); let best = null;
  for (let r = 0; r < 4; r++) {
    const u = under(b.kind, r, b.s);
    for (let tx = -4; tx <= 4; tx += 0.5) {
      const at = o + tx * 8 + u.a; if (at < 0 || at + u.bot.length > H.length) continue;
      let y = -99; for (let i = 0; i < u.bot.length; i++) if (u.bot[i] < 90 && H[at + i] - u.bot[i] > y) y = H[at + i] - u.bot[i]; if (y < -50) continue;
      let lo = 1e9, hi = -1e9, touch = 0, hole = 0; for (let i = 0; i < u.bot.length; i++) { if (u.bot[i] > 90) continue; const g = y + u.bot[i] - H[at + i]; if (g < 0.1) { const x = tx + (u.a + i + 0.5) / 8; touch++; lo = Math.min(lo, x); hi = Math.max(hi, x); } else hole += Math.min(g, 1.2); }
      let rough = 0, prev = null; for (let q = o - 22; q < o + 22; q++) { const i = q - at, v = i >= 0 && i < u.up.length && u.up[i] > -90 ? Math.max(H[q], y + u.up[i]) : Math.max(H[q], -1); if (prev !== null) rough += Math.min(1.5, Math.abs(v - prev)); prev = v; }
      const cx = tx + u.com, room = Math.min(cx - lo, hi - cx), nt = Math.max(now, y + u.top);
      let c = nt * 1.1 + (y + u.top) * 0.5 + rough * 0.55 + hole * 0.12 - touch * 0.06 + Math.abs(cx) * 0.25 + (room < 0.05 ? 14 : room < 0.35 ? 4 : 0) + (rnd() - 0.5) * noise * 2;
      if (T.M.line && y + u.top > T.M.line) c += 12; if (Math.abs(cx) > 2.2) c += 4;
      if (!best || c < best.c) best = { c, tx, r, y };
    }
  }
  return best;
}

export const newBrain = level => ({ L: LEVELS[level] || LEVELS[1], id: -1, rest: -1, goal: null, at: 0.4, spell: 1 });
export function think(T, B, dt, rnd = Math.random) {
  const b = T.active; if (!b) { T.fast = false; if (B.id !== B.rest) { B.rest = B.id; T.wait += B.L.lag * (0.6 + rnd() * 0.8); } return; } // se toma su respiro antes de pedir otra pieza
  if (b.id !== B.id) { B.id = b.id; B.goal = plan(T, B.L.noise, rnd); B.at = 0.25 + rnd() * B.L.rate * 2; B.quick = rnd() < B.L.fast; B.r = B.goal ? (B.goal.r === 3 ? -1 : B.goal.r) : 0; B.off = rnd() < B.L.slip ? (rnd() < 0.5 ? -0.5 : 0.5) : 0; T.fast = false; }
  const G = B.goal; if (!G) return; if ((B.at -= dt) > 0) { if (T.fast && T.py - G.y < 1.6) T.fast = false; return; } B.at = B.L.rate * (0.7 + rnd() * 0.6);
  const turn = Math.round(T.ta / Q), x = G.tx + B.off; if (turn !== B.r) T.rotate(Math.sign(B.r - turn)); else if (Math.abs(T.tx - x) > 0.01) T.move(Math.sign(x - T.tx)); else T.fast = B.quick && T.py - G.y > 1.6;
}
export const wantsWhite = T => { const l = [...T.bodies.values()].filter(b => b !== T.active && b.touched); return l.some(b => b.fl & F.set && !b.asleep && Math.abs(b.w) > 0.25); };
