// Bots honrados: deciden solo con lo que ve su asiento (tablero, tintas y su propia mano).
// Imaginan jugadas suyas y del rival, las abren con las mismas reglas y se quedan con la que mejor sale.
import { CARDS, PAT, IX, deckOf } from './cards.js';
import { N, canPlay, canStep, cleanPlan, clash, copyBoard, stepReach } from './rules.js';
const HIDDEN = [IX.cepo, IX.remolino, IX.cambiazo];
const pick = (a, r) => a[Math.floor(r() * a.length)];

// Una jugada al azar pero con intención: despliega cerca de los faroles y da un paso útil
export function wild(S, i, r, bold = 0.8) {
  const p = S.ps[i], pl = [], st = [], hot = (x, y) => { let v = 0.4; S.lamps.forEach(([a, b], l) => { const d = Math.abs(a - x) + Math.abs(b - y), w = l === S.fly ? 3 : l === S.next ? 2 : 1; v += d === 0 ? w * 2 : d === 1 ? w * 0.7 : 0; }); return v; };
  const mine = S.figs.filter(f => f.o === i), taken = new Set();
  const choose = cells => { let t = 0; for (const c of cells) t += c[2]; let k = r() * t; for (const c of cells) if ((k -= c[2]) <= 0) return c; return cells[cells.length - 1]; };
  let steps = 1; for (const f of mine.slice().sort(() => r() - 0.5)) {
    const free = CARDS[f.c].tr === 'libre'; if ((!free && !steps) || r() > 0.85) continue; const reach = stepReach(f), cells = [];
    for (let x = Math.max(0, f.x - reach); x <= Math.min(N - 1, f.x + reach); x++) for (let y = Math.max(0, f.y - reach); y <= Math.min(N - 1, f.y + reach); y++) if (canStep(S, i, f, x, y) && !taken.has(x + y * N)) cells.push([x, y, hot(x, y)]);
    if (!cells.length) continue; const c = choose(cells), here = hot(f.x, f.y); if (r() * (here + c[2]) < here * 0.75) continue; st.push([f.id, c[0], c[1]]); taken.add(c[0] + c[1] * N); if (!free) steps--;
  }
  let ink = p.ink; for (const h of p.hand.map((_, k) => k).sort(() => r() - 0.5)) {
    const c = CARDS[p.hand[h]]; if (c.c > ink || r() > bold) continue; const cells = [];
    if (c.k === 'gesto') { const goal = S.figs.filter(f => c.id === 'rocio' ? f.o === i : f.o !== i); if (c.area === 'todo') cells.push([2, 2, 1]); else for (const f of goal) cells.push([f.x, f.y, 2]); if (c.id === 'plumas' || c.id === 'rafaga') for (const f of goal) for (const [dx, dy] of PAT.cruz) if (f.x + dx >= 0 && f.y + dy >= 0 && f.x + dx < N && f.y + dy < N) cells.push([f.x + dx, f.y + dy, 1]); }
    else for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (canPlay(S, i, p.hand[h], x, y) && !(c.k === 'fig' && taken.has(x + y * N))) cells.push([x, y, hot(x, y)]);
    if (!cells.length) continue; const at = choose(cells); pl.push([h, at[0], at[1]]); if (c.k === 'fig') taken.add(at[0] + at[1] * N); ink -= c.c;
  }
  return { pl, st };
}

function worth(B, i) {
  const v = B.ps.map(p => p.pts * 1.5 + Math.min(p.ink, 5) * 0.32 + p.hand.length * 0.25 + p.draw * 0.5);
  for (const f of B.figs) { const c = CARDS[f.c]; let near = 0; B.lamps.forEach(([x, y], l) => { const d = Math.abs(f.x - x) + Math.abs(f.y - y); near = Math.max(near, (l === B.next ? 2.4 : 1.1) / (1 + d)); });
    let hits = 0; for (const [dx, dy] of PAT[c.p]) { const x = f.x + dx, y = f.y + dy; if (x >= 0 && y >= 0 && x < N && y < N) { hits += 0.05; if (B.figs.some(g => g.o !== f.o && g.x === x && g.y === y)) hits += 0.28; } }
    v[f.o] += 0.35 + f.f * 0.42 + hits * c.h + near + (c.tr === 'tintero' ? 0.9 : c.tr === 'crece' || c.tr === 'brota' ? 0.6 : c.tr === 'farolero' ? 0.4 : 0) - (f.tied ? 0.2 : 0); }
  for (const s of B.secs) v[s.o] += 0.55;
  let top = -1e9, sum = 0; v.forEach((q, k) => { if (k !== i) { top = Math.max(top, q); sum += q; } }); return v[i] - top * 0.65 - (sum / (v.length - 1)) * 0.35;
}

// V: lo que ve el asiento i. level 0 torpe, 1 normal, 2 fino
export function think(V, i, r, level = 1) {
  const S = copyBoard(V); for (const s of S.secs) if (s.c < 0) s.c = pick(HIDDEN, r); // un papel doblado ajeno puede ser cualquiera de los tres
  // Las manos ajenas no se conocen: se imaginan con cartas de su mazo
  const mind = () => V.ps.map((p, k) => k === i ? p : { ...p, hand: Array.from({ length: p.cards ?? p.hand?.length ?? 3 }, () => pick(deckOf(p.deck), r)) });
  const worlds = [1, 2, 4][level], tries = [8, 26, 60][level], foes = [];
  for (let w = 0; w < worlds; w++) { const ps = mind(), W = { ...S, ps }; let plans = ps.map((_, k) => k === i ? null : cleanPlan(W, k, wild(W, k, r)));
    // El rival imaginado también se lo piensa un poco
    if (level) plans = plans.map((pl, k) => { if (k === i) return null; let best = pl, bv = -1e9; for (let t = 0; t < 5; t++) { const c = t ? cleanPlan(W, k, wild(W, k, r)) : pl, B = copyBoard(W); clash(B, ps.map((_, q) => q === k ? c : null)); const v = worth(B, k); if (v > bv) { bv = v; best = c; } } return best; });
    foes.push([ps, plans]); }
  let best = null, bv = -1e9;
  for (let t = 0; t < tries; t++) { const c = cleanPlan({ ...S, ps: V.ps }, i, t ? wild({ ...S, ps: V.ps }, i, r, 0.55 + r() * 0.45) : { pl: [], st: [] }); let v = 0;
    for (const [ps, plans] of foes) { const B = copyBoard({ ...S, ps }); clash(B, plans.map((p, k) => k === i ? c : p)); v += worth(B, i); }
    v = v / foes.length + r() * [2.2, 0.5, 0.05][level]; if (v > bv) { bv = v; best = c; } }
  return best;
}
