// Los bots miran el tablero cada cierto tiempo y dan las mismas órdenes que una persona.
import { BREED, FORT, ACID } from './maps.js';
export const BOT_NAMES = ['Doña Corteza', 'Bizcocho', 'Canela', 'Don Grano', 'Azucena', 'Pan Rallado', 'Hojaldre', 'Mazapán', 'Sésamo', 'Buñuela', 'Polvorón', 'Tostada'];
const NONE = 6, FOOD0 = 100, SPEED = 3.4, d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function think(m, c, level, rnd) {
  const mine = m.nests.filter(n => n.o === c); if (!mine.length) return; const held = Array(7).fill(0); for (const n of m.nests) held[n.o]++; const lead = Math.max(...held.slice(0, 6)); const smart = level === 2, late = m.left < 45;
  const coming = i => { let foe = 0, own = 0; for (const w of m.waves) if (w.b === i) w.o === c ? own += w.n * w.str : foe += w.n * w.str; return { foe, own }; };
  // 1. Defender: refuerza lo que está por caer
  if (level > 0) for (const n of mine) { const k = coming(n.i); if (k.foe > n.n + k.own + 8) { const h = mine.filter(q => q !== n && q.n > 60 && d(q, n) < 16).sort((a, b) => d(a, n) - d(b, n))[0]; if (h) { m.go(c, h.i, n.i, 0.5); if (!smart) return; } } }
  if (m.cols[c].pw && rnd() < [0.05, 0.12, 0.3][level]) powers(m, c, mine, level, rnd);
  // 2. Comida cercana
  if (rnd() < [0.25, 0.5, 0.75][level]) for (const f of m.foods) {
    if (f.o === c && f.n > 48) continue; const going = m.waves.reduce((s, w) => s + (w.o === c && w.b === f.i ? w.n : 0), 0); if (going > 40) continue;
    const h = mine.filter(n => n.n > 120 && d(n, f) < (level ? 13 : 9)).sort((a, b) => d(a, f) - d(b, f))[0]; if (h && (f.o === 6 || f.n < h.n * 0.4)) { m.go(c, h.i, f.i, 0.5); if (!smart) return; break; }
  }
  // 3. Atacar: el mejor botín por hormiga gastada
  let best = null; for (const t of m.nests) {
    if (t.o === c) continue; const k = coming(t.i); if (k.own > t.n * 1.3) continue; const near = mine.filter(n => n.n > (n.base ? 120 : 48)).sort((a, b) => d(a, t) - d(b, t)).slice(0, [1, 2, 4][level]); if (!near.length) continue;
    const far = d(near[near.length - 1], t), need = (t.n + (t.o === NONE ? 0 : far / SPEED * 3.6)) * m.guard(t) * 1.12 + 12 - k.own, have = near.reduce((s, n) => s + n.n * (n.type === FORT ? 1.4 : 1) * 0.5, 0), all = late ? have * 2 - 28 : have * 1.05;
    if (all < need) continue; const worth = t.cap / 200 * (t.type === BREED ? 1.5 : 1.15) * (t.o === NONE ? 1.15 : (smart ? 1.1 : 0.9) * (held[t.o] === lead && held[c] < lead ? 1.5 : 1) * (held[t.o] < 3 ? 0.7 : 1)), v = worth * 200 / (need + 52) / (1 + d(near[0], t) / 13) * (0.75 + rnd() * (level ? 0.35 : 1));
    if (!best || v > best.v) best = { v, t, near, f: have > need ? 0.5 : 1, need };
  }
  if (best && (best.v > [0.5, 0.42, 0.34][level] || late || mine.every(n => n.n > n.cap * 0.8))) { let q = 0; for (const n of best.near) { if (q > best.need) break; const w = m.go(c, n.i, best.t.i, best.f); if (w) q += w.n * w.str; } return; }
  // 4. Sin blanco: juntar hormigas en el frente o cambiar el tipo de hormiguero
  const front = n => Math.min(...m.nests.filter(t => t.o !== c).map(t => d(t, n)), 99), by = [...mine].sort((a, b) => front(a) - front(b)); if (by.length > 1 && front(by[0]) < 90) { const back = by[by.length - 1]; if (back.n > back.cap * 0.85 && by[0].n < by[0].cap * 1.2) m.go(c, back.i, by[0].i, 0.5); }
  if (level && mine.length > 3 && rnd() < 0.2) { const breed = mine.filter(n => n.type === BREED).length; if (breed < mine.length * 0.45) { const n = by[by.length - 1]; if (n.type !== BREED && n.n > 180) m.morph(c, n.i, BREED); } else { const n = by[0]; if (n.type === BREED && n.n > 220 && breed > 2) m.morph(c, n.i, rnd() < 0.5 ? FORT : ACID); } }
}
function powers(m, c, mine, level, rnd) {
  const pw = m.cols[c].pw, foes = m.nests.filter(n => n.o !== c && n.o !== NONE), time = 360 - m.left; if (time < 40 || !foes.length) return; const big = [...foes].sort((a, b) => b.n - a.n)[0], j = () => (rnd() - 0.5) * [5, 2, 0.6][level];
  if (pw & 4 && big.n > 240) return m.power(c, 2, big.x + j(), big.z + j());
  if (pw & 1 && mine.length > 2 && time > 70) { const h = [...mine].sort((a, b) => near(b) - near(a))[0]; return m.power(c, 0, h.x + j(), h.z + j()); }
  if (pw & 2) { const t = mine.find(n => m.waves.some(w => w.b === n.i && w.o !== c && w.n > 60)); if (t) return m.power(c, 1, t.x + j(), t.z + j()); }
  function near(n) { return mine.reduce((s, q) => s + (d(q, n) < 8 ? q.cap : 0), 0); }
}
