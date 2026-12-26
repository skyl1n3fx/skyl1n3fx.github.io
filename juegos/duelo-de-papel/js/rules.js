// Reglas puras de un duelo: qué jugadas valen y qué pasa cuando todas se abren a la vez. Sin DOM ni red.
import { CARDS, PAT, IX } from './cards.js';
export const N = 5, HAND = 5, INK = 3, INKMAX = 7, SECRETS = 3, MAXF = 9, LASTROUND = 26, BEHIND = 8;
// Lados: 0 abajo, 1 izquierda, 2 arriba, 3 derecha
export const SIDES = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };
export const GOAL = { 2: 32, 3: 26, 4: 22 };
export const EXTRA = { 2: [0, 0], 3: [0, 0, 0], 4: [0, 0, 0, 0] };
export const lampsFor = n => n === 2 ? [[0, 2], [2, 2], [4, 2]] : n === 3 ? [[2, 2], [1, 1], [1, 3], [4, 2]] : [[2, 2], [1, 1], [3, 1], [3, 3], [1, 3]];
export const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
export const homeOf = (side, x, y) => side === 0 ? y === N - 1 : side === 1 ? x === 0 : side === 2 ? y === 0 : x === N - 1;
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const figAt = (S, x, y) => S.figs.find(f => f.x === x && f.y === y);
// ¿Puede el jugador i desplegar una figura ahí? En su orilla o al lado de una figura suya.
export function canUnfold(S, i, x, y) {
  if (!inside(x, y) || figAt(S, x, y)) return false;
  return homeOf(S.ps[i].side, x, y) || S.figs.some(f => f.o === i && Math.abs(f.x - x) + Math.abs(f.y - y) === 1);
}
export function canPlay(S, i, card, x, y) {
  if (!inside(x, y)) return false; const c = CARDS[card];
  if (c.k === 'fig') return canUnfold(S, i, x, y);
  if (c.k === 'secreto') return !figAt(S, x, y) && !S.secs.some(s => s.o === i && s.x === x && s.y === y);
  return true;
}
export const stepReach = f => { const t = CARDS[f.c].tr; return f.tied || t === 'brota' ? 0 : t === 'alas' ? 2 : 1; };
export function canStep(S, i, f, x, y) {
  if (!f || f.o !== i || !inside(x, y)) return false; const d = Math.abs(f.x - x) + Math.abs(f.y - y), g = figAt(S, x, y);
  return d > 0 && d <= stepReach(f) && !(g && g.o === i);
}
// Deja solo lo legal de una jugada. pl: [índice de la mano, x, y]; st: [figura, x, y]
export function cleanPlan(S, i, plan) {
  const out = { pl: [], st: [] }, p = S.ps[i]; let ink = p.ink, steps = 1, secs = S.secs.filter(s => s.o === i).length; const used = new Set(), cells = new Set(), hid = new Set(), moved = new Set();
  const int = Number.isInteger, three = a => Array.isArray(a) && a.length === 3 && a.every(int);
  for (const a of Array.isArray(plan?.st) ? plan.st.slice(0, 12) : []) {
    if (!three(a) || moved.has(a[0])) continue; const f = S.figs.find(q => q.id === a[0]), key = a[1] + a[2] * N;
    if (!canStep(S, i, f, a[1], a[2]) || cells.has(key)) continue;
    if (CARDS[f.c].tr !== 'libre') { if (!steps) continue; steps--; }
    moved.add(f.id); cells.add(key); out.st.push([a[0], a[1], a[2]]);
  }
  for (const a of Array.isArray(plan?.pl) ? plan.pl.slice(0, HAND + 1) : []) {
    if (!three(a) || used.has(a[0]) || a[0] < 0 || a[0] >= p.hand.length) continue; const card = p.hand[a[0]], c = CARDS[card], key = a[1] + a[2] * N;
    if (c.c > ink || !canPlay(S, i, card, a[1], a[2])) continue;
    if (c.k === 'fig') { if (cells.has(key)) continue; cells.add(key); }
    if (c.k === 'secreto') { if (hid.has(key) || secs >= SECRETS) continue; hid.add(key); secs++; }
    ink -= c.c; used.add(a[0]); out.pl.push([a[0], a[1], a[2]]);
  }
  return out;
}

export function copyBoard(S) {
  return { n: S.n, round: S.round, lamps: S.lamps, fly: S.fly, next: S.next, nid: S.nid, figs: S.figs.map(f => ({ ...f })), secs: S.secs.map(s => ({ ...s })),
    ps: S.ps.map(p => ({ side: p.side, pts: p.pts, ink: p.ink, hand: p.hand, draw: 0, back: null })) };
}
const sgn = Math.sign;
// Abre todas las jugadas a la vez sobre B (se modifica) y devuelve los pasos para contarlo. No usa azar.
export function clash(B, plans) {
  const steps = [], step = (k, ev) => { if (ev.length) steps.push({ k, ev }); };
  const by = new Map(B.figs.map(f => [f.id, f])), calm = new Set(), worn = new Set(), dead = new Set(), gest = [];
  const hurt = (f, n, ev) => { // devuelve lo que de verdad perdió
    if (n <= 0 || dead.has(f.id)) return 0; if (CARDS[f.c].tr === 'coraza' && !worn.has(f.id)) { worn.add(f.id); n--; if (!n) { ev.push({ e: 'aguanta', id: f.id }); return 0; } }
    f.f = Math.max(0, f.f - n); ev.push({ e: 'pierde', id: f.id, n, f: f.f }); return n;
  };
  const sweep = ev => { // recoge a las que quedaron en cero
    for (const f of B.figs) if (f.f <= 0 && !dead.has(f.id)) {
      if (CARDS[f.c].tr === 'renace' && !f.re) { f.re = 1; f.f = 2; ev.push({ e: 'renace', id: f.id, f: 2 }); } else { dead.add(f.id); by.delete(f.id); ev.push({ e: 'cae', id: f.id }); }
    }
    if (dead.size) B.figs = B.figs.filter(f => !dead.has(f.id));
  };
  const shove = (list, ev) => { // list: [figura, dx, dy]; quien no cabe pierde 1
    const want = new Map(); for (const [f, dx, dy] of list) { if (dead.has(f.id) || stuck(f)) continue; const w = want.get(f) || [0, 0]; w[0] += dx; w[1] += dy; want.set(f, w); }
    const goes = [], full = new Set(B.figs.map(f => f.x + f.y * N)), taken = new Map();
    for (const [f, [a, b]] of want) { const dx = sgn(a), dy = sgn(b); if (!dx && !dy) continue; const x = f.x + dx, y = f.y + dy, k = x + y * N; goes.push([f, x, y, k]); taken.set(k, (taken.get(k) || 0) + 1); }
    for (const [f, x, y, k] of goes) if (!inside(x, y) || full.has(k) || taken.get(k) > 1) { ev.push({ e: 'topa', id: f.id, x: Math.sign(x - f.x), y: Math.sign(y - f.y) }); hurt(f, 1, ev); } else { f.x = x; f.y = y; ev.push({ e: 'empuja', id: f.id, x, y }); }
  };
  const stuck = f => CARDS[f.c].tr === 'brota';

  // 1. Se levantan las nuevas y quedan los papeles doblados
  const up = [], go = [];
  plans.forEach((pl, o) => { if (!pl) return; const p = B.ps[o];
    for (const [h, x, y] of pl.pl) { const card = p.hand[h], c = CARDS[card]; p.ink -= c.c;
      if (c.k === 'fig') { const f = { id: B.nid++, o, c: card, f: c.f, x, y, re: 0, tied: 0 }; B.figs.push(f); by.set(f.id, f); up.push({ e: 'alza', id: f.id, o, c: card, x, y, f: c.f }); if (c.tr === 'roba') p.draw++; }
      else if (c.k === 'secreto') { const s = { id: B.nid++, o, c: card, x, y }; B.secs.push(s); up.push({ e: 'dobla', id: s.id, o, c: card, x, y }); }
      else gest.push({ o, c: card, x, y });
    }
    if (pl.pl.length) { const used = new Set(pl.pl.map(a => a[0])); p.hand = p.hand.filter((_, k) => !used.has(k)); }
  });
  // 2. Los pasos
  plans.forEach(pl => { for (const [id, x, y] of pl?.st || []) { const f = by.get(id); if (f) go.push([f, x, y]); } });
  step('alza', up); step('paso', go.map(([f, x, y]) => { const ev = { e: 'paso', id: f.id, x, y }; f.x = x; f.y = y; return ev; }));
  // 3. Los choques: gana la más fuerte y pierde lo que valía la segunda
  const at = new Map(); for (const f of B.figs) { const k = f.x + f.y * N; at.has(k) ? at.get(k).push(f) : at.set(k, [f]); }
  const cr = []; for (const fs of at.values()) if (fs.length > 1) {
    fs.sort((a, b) => b.f - a.f); const [a, b] = fs, pins = fs.slice(1).filter(f => CARDS[f.c].tr === 'espinas').length, left = Math.max(0, a.f - b.f - pins), ids = fs.map(f => f.id);
    for (const f of fs.slice(1)) f.f = 0; a.f = left; cr.push({ e: 'choca', x: a.x, y: a.y, ids, win: left ? a.id : 0, f: left }); const sub = [];
    // En un choque solo renace quien se queda solo en la casilla
    for (const f of fs) if (f.f <= 0) { if (CARDS[f.c].tr === 'renace' && !f.re && !left && !sub.length) { f.re = 1; f.f = 2; sub.push({ e: 'renace', id: f.id, f: 2 }); } else { dead.add(f.id); by.delete(f.id); cr.push({ e: 'cae', id: f.id }); } }
    cr.push(...sub);
  }
  B.figs = B.figs.filter(f => !dead.has(f.id)); step('choque', cr);
  // 4. Los papeles doblados que alguien pisó
  const tr = []; for (const s of B.secs) { const f = B.figs.find(q => q.x === s.x && q.y === s.y && q.o !== s.o && !dead.has(q.id)); if (!f) continue; s.gone = 1; const id = CARDS[s.c].id; tr.push({ e: 'salta', id: s.id, o: s.o, c: s.c, x: s.x, y: s.y, fig: f.id });
    if (id === 'cepo') hurt(f, 3, tr);
    else if (id === 'remolino') { const p = B.ps[f.o]; dead.add(f.id); by.delete(f.id); const room = p.hand.length < HAND; if (room) (p.hand = p.hand.slice()).push(f.c); tr.push({ e: 'vuelve', id: f.id, ok: room ? 1 : 0 }); }
    else { f.o = s.o; tr.push({ e: 'cambia', id: f.id, o: s.o }); }
  }
  if (tr.length) { B.secs = B.secs.filter(s => !s.gone); sweep(tr); B.figs = B.figs.filter(f => !dead.has(f.id)); step('secreto', tr); }
  // 5. Los gestos
  for (const g of gest) if (g.c === IX.telon) calm.add(g.o);
  const ge = [], push = []; for (const g of gest) { const id = CARDS[g.c].id; ge.push({ e: 'gesto', o: g.o, c: g.c, x: g.x, y: g.y });
    if (id === 'rocio') { const f = B.figs.find(q => q.x === g.x && q.y === g.y && q.o === g.o); if (f) { f.f = Math.min(MAXF, f.f + 3); ge.push({ e: 'gana', id: f.id, f: f.f }); } }
    if (id === 'primavera') for (const f of B.figs) if (f.o === g.o && f.f < MAXF) { f.f++; ge.push({ e: 'gana', id: f.id, f: f.f }); }
  }
  for (const g of gest) { const id = CARDS[g.c].id, foes = B.figs.filter(f => f.o !== g.o && !calm.has(f.o));
    if (id === 'plumas') for (const f of foes) if (Math.abs(f.x - g.x) + Math.abs(f.y - g.y) < 2) hurt(f, 1, ge);
    if (id === 'tijeras') for (const f of foes) if (f.x === g.x && f.y === g.y) hurt(f, 3, ge);
    if (id === 'rafaga') for (const f of foes) { const dx = f.x - g.x, dy = f.y - g.y; if ((dx || dy) && Math.abs(dx) < 2 && Math.abs(dy) < 2) push.push([f, dx, dy]); }
  }
  shove(push, ge); sweep(ge); step('gesto', ge);
  // 6. Los golpes: primero las veloces, después todas las demás a la vez
  for (const quick of [true, false]) {
    const ev = [], took = new Map(), moves = [];
    for (const f of B.figs) { const c = CARDS[f.c]; if (!c.h || (c.tr === 'veloz') !== quick) continue; const to = [];
      for (const g of B.figs) if (g.o !== f.o && !calm.has(g.o) && PAT[c.p].some(([dx, dy]) => f.x + dx === g.x && f.y + dy === g.y)) {
        to.push(g.id); took.set(g, (took.get(g) || 0) + c.h); const t = CARDS[g.c].tr;
        if (t === 'espinas' && !calm.has(f.o)) took.set(f, (took.get(f) || 0) + 1); if (t === 'espejo' && !calm.has(f.o)) took.set(f, (took.get(f) || 0) + c.h);
        if (c.tr === 'empuje') moves.push([g, sgn(g.x - f.x), sgn(g.y - f.y)]); if (c.tr === 'pega') g.tied = 2;
        if (c.tr === 'ladron' && to.length === 1 && B.ps[g.o].ink > 0) { B.ps[g.o].ink--; B.ps[f.o].ink++; ev.push({ e: 'hurta', id: f.id, o: g.o }); }
      }
      if (to.length) ev.push({ e: 'golpe', id: f.id, to });
    }
    for (const [f, n] of took) hurt(f, n, ev); const first = []; sweep(first); shove(moves, ev); ev.push(...first); sweep(ev); step(quick ? 'veloz' : 'golpe', ev);
  }
  // 7. Fin de ronda: cuidar, crecer y puntuar los faroles
  const en = []; for (const f of B.figs) { const t = CARDS[f.c].tr;
    if ((t === 'crece' || t === 'brota') && f.f < 5) { f.f++; en.push({ e: 'gana', id: f.id, f: f.f }); }
    if (t === 'cura') for (const g of B.figs) if (g !== f && g.o === f.o && Math.abs(g.x - f.x) < 2 && Math.abs(g.y - f.y) < 2 && g.f < CARDS[g.c].f) { g.f++; en.push({ e: 'gana', id: g.id, f: g.f }); }
    f.tied = f.tied === 2 ? 1 : 0;
  }
  step('calma', en);
  const pt = []; B.lamps.forEach(([x, y], l) => { const f = B.figs.find(q => q.x === x && q.y === y); if (!f) return; const n = (l === B.fly ? 3 : 1) + (CARDS[f.c].tr === 'farolero' ? 1 : 0); B.ps[f.o].pts += n; pt.push({ e: 'punto', id: f.id, o: f.o, l, n }); });
  step('puntos', pt); return steps;
}
// Lo que tarda en verse cada paso, en segundos. Lo usan el anfitrión para esperar y la escena para animar.
export const PACE = { alza: 1.15, paso: 0.75, choque: 0.95, secreto: 1.25, gesto: 1.1, veloz: 0.8, golpe: 1.05, calma: 0.55, puntos: 1.1 };
export const showTime = steps => 0.35 + steps.reduce((t, s) => t + (PACE[s.k] || 0), 0);
