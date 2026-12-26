// Previsión de lazos: hacia dónde seguir para cerrar y qué losetas ganarías. Solo orienta; quien captura es el árbitro.
import { advance, dot } from './sphere.js';
import { sphere } from './worlds.js';
export const REACH = 1.15; // hasta dónde mira, en radianes de arco
const STEP = 0.05, FAN = [1, -1, 0.65, -0.65, 0.35, -0.35, 0], mark = new Int32Array(sphere.n), seen = new Int32Array(sphere.n); let stamp = 0;

// Zonas que quedarían encerradas si además fueran mías las losetas de `extra`
function enclosed(owner, me, hole, extra, cap) {
  const s = ++stamp, out = []; for (const t of extra) mark[t] = s;
  for (const e of extra) for (const n of sphere.adj[e]) {
    if (owner[n] === me || hole[n] || mark[n] === s || seen[n] === s) continue;
    const zone = [n]; seen[n] = s; let open = false;
    for (let i = 0; i < zone.length && !open; i++) for (const k of sphere.adj[zone[i]]) {
      if (owner[k] === me || hole[k] || mark[k] === s || seen[k] === s) continue;
      seen[k] = s; zone.push(k); if (zone.length > cap) { open = true; break; }
    }
    // Una zona abierta deja marcas a medias: se completa para no confundir su resto con una zona cerrada
    if (open) for (let i = 0; i < zone.length; i++) for (const k of sphere.adj[zone[i]]) { if (owner[k] === me || hole[k] || mark[k] === s || seen[k] === s) continue; seen[k] = s; zone.push(k); }
    else out.push(...zone);
  }
  return out;
}

function follow(o, bend, { owner, me, world, brush, cap }) {
  const q = { p: o.p, f: o.f }, extra = new Set(), path = []; let tile = o.tile, out = false, was = true, tries = 0;
  for (let len = STEP; len <= REACH; len += STEP) {
    advance(q, bend * STEP, STEP); tile = sphere.nearest(q.p, tile); path.push(q.p); let touch = false;
    for (const t of sphere.within(q.p, brush, tile)) if (world.hole[t] || (owner[t] === me && !extra.has(t))) touch = true; else extra.add(t);
    if (!touch) out = true;
    if (touch && out && !was) { const tiles = enclosed(owner, me, world.hole, extra, cap); if (tiles.length >= 6) return { tiles, path, len, extra }; if (++tries > 2) return null; }
    was = touch;
  }
  return null;
}

// s: { p, f, tile, turn (-1..1) }. Prueba primero el rumbo actual y, si no cierra, el giro que más conviene
export function foresee(s, opt) {
  const near = sphere.within(s.p, 0.2, s.tile); let own = 0; for (const t of near) if (opt.owner[t] === opt.me) own++;
  if (own > near.length * 0.62) return null; // en casa no hay nada que cerrar
  const bend = opt.bend, sure = follow(s, s.turn * bend, opt); if (sure) return { ...sure, sure: true };
  let best = null, bs = 0;
  for (const k of FAN) { const r = follow(s, k * bend, opt); if (!r || r.len > 0.95 || r.tiles.length < 14) continue; const v = r.tiles.length ** 0.6 / (r.len + 0.35) * (Math.sign(k) === opt.side ? 1.3 : 1); if (v > bs) { bs = v; best = { ...r, side: Math.sign(k), k }; } }
  return best;
}
export const middle = tiles => { const c = [0, 0, 0]; for (const t of tiles) for (let k = 0; k < 3; k++) c[k] += sphere.dirs[t][k]; let b = tiles[0], bd = -9; for (const t of tiles) { const d = dot(sphere.dirs[t], c); if (d > bd) { bd = d; b = t; } } return b; };
