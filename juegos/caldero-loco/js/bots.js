// Ayudantes de cocina. plan() decide el siguiente paso útil para cualquiera (también guía a quien juega por primera vez);
// think() lo ejecuta caminando, picando, lanzando y sirviendo como lo haría una persona.
import { grid, flood, cell, around, route, clear, where, step, isVoid } from './kitchens.js';
import { ING, EMPTY, DOSES, isIng, isBowl, isDirty, ingOf, stateOf, mustChop, potReady, plateReady, pour, liqOf, solidsOf, total, within, canBecome, addDose, RAW, COAL } from './items.js';
import { deal, work, gap, REACH, GRAB, SPEED } from './rules.js';
export const BOT_NAMES = ['Doña Sopera', 'Pocillo', 'Cucharón', 'Tía Fuente', 'Salserita', 'Don Jarro'];
const FLAT = '#w';

// w: partida o copia remota (K, st, t, players, loose, orders [{c,left}]). p: quien decide. busy: trabajos ya tomados por otros
export function plan(w, p, busy = new Set()) {
  const K = w.K, g = grid(K, w.t), dist = flood(K, g, cell(K, p)), b = { x: 0, y: 0, a: 0 }, h = p.hold, st = w.st, others = [...w.players.values()].filter(q => q !== p && q.id !== p.id);
  const mine = s => w.mode !== 'duelo' || s.team === undefined || s.team === p.team, free = k => !busy.has(k);
  const reach = i => { where(K, K.st[i], w.t, b); let d = 999; for (const c of around(K, g, b)) d = Math.min(d, dist[c]); return d; }, D = st.map((s, i) => (s.c === 'd' ? 999 : reach(i)));
  const near = (l, extra = () => 0) => { let r = null, v = 900; for (const s of l) { const d = D[s.i] + extra(s); if (d < v) { v = d; r = s; } } return r; };
  const go = (s, act = 'grab', key = '', more) => ({ s: s.i, act, key: key || act + s.i, ...more }), rest = (s, key = 'wait') => (s ? { s: s.i, act: 'wait', key: key + p.id } : null);
  // En el duelo cada equipo empieza por la mitad de los pedidos: así no cocinan los dos el mismo y tiran uno
  const mineFirst = o => (w.mode === 'duelo' && o.id % 2 !== p.team ? 1000 : 0) + o.left;
  const orders = w.orders.slice().sort((x, y) => mineFirst(x) - mineFirst(y)).map(o => ({ c: o.c, left: o.left })), pots = st.filter(s => s.c === 'o' && mine(s)), boards = st.filter(s => s.c === 'k');
  const racks = st.filter(s => s.c === 'p'), clean = racks.reduce((n, s) => n + (s.n < 0 ? 9 : s.n), 0), fires = st.filter(s => s.fire > 0), dragon = st.find(s => s.c === 'D'), flat = st.filter(s => FLAT.includes(s.c) && !s.item && !s.fire);

  // Reparto: qué cuenco y qué caldero van para cada pedido
  const bowls = []; if (isBowl(h)) bowls.push({ code: h, me: true }); for (const q of others) if (isBowl(q.hold) && (w.mode !== 'duelo' || q.team === p.team)) bowls.push({ code: q.hold, who: q }); for (const s of st) if (isBowl(s.item)) bowls.push({ code: s.item, s });
  bowls.sort((x, y) => (y.code.length + pour(y.code)) - (x.code.length + pour(x.code)));
  for (const x of bowls) { if (x.code === EMPTY) continue; const o = orders.find(q => !q.bowl && q.c === x.code) || orders.find(q => !q.bowl && canBecome(x.code, q.c)); if (o) { o.bowl = x; x.o = o; } }
  const want = new Map(); let wet = orders.filter(o => pour(o.c) && !(o.bowl && pour(o.bowl.code))); // pedidos que aún necesitan caldero
  for (const s of pots) if (s.pr < 2 && !s.fire && total(s.liq) === DOSES) { const o = wet.find(q => liqOf(q.c) === s.liq && !q.pot); if (o) { o.pot = s; want.set(s.i, s.liq); } }
  const partial = pots.filter(s => s.pr < 2 && !s.fire && total(s.liq) < DOSES && total(s.liq)); for (const s of partial) { const o = wet.find(q => !q.pot && within(s.liq, liqOf(q.c))); if (o) { o.pot = s; want.set(s.i, liqOf(o.c)); } }
  for (const o of wet) if (!o.pot) { const s = near(pots.filter(q => q.pr < 2 && !q.fire && !total(q.liq) && !want.has(q.i))); if (s) { o.pot = s; want.set(s.i, liqOf(o.c)); } }
  for (const s of partial) if (!want.has(s.i)) { const l = K.menu.map(liqOf).find(c => total(c) && within(s.liq, c)); if (l) want.set(s.i, l); }
  // Lo que falta de cada ingrediente, descontando lo que ya está en camino (sin contar lo mío)
  const need = [0, 0, 0, 0, 0, 0], miss = [0, 0, 0, 0, 0, 0]; for (const [i, l] of want) for (let k = 0; k < 4; k++) need[k] += +l[k] - +st[i].liq[k]; for (const o of orders) for (const k of [4, 5]) if (solidsOf(o.c).includes('' + k) && !(o.bowl && solidsOf(o.bowl.code).includes('' + k))) need[k]++;
  const usable = x => isIng(x) && stateOf(x) !== COAL; for (let k = 0; k < 6; k++) miss[k] = need[k];
  for (const s of st) if (usable(s.item) && (s.c !== 'k' || true)) miss[ingOf(s.item)]--; for (const q of others) if (usable(q.hold) && (w.mode !== 'duelo' || q.team === p.team)) miss[ingOf(q.hold)]--; for (const l of w.loose.values()) if (l.fly && !l.alive && usable(l.item)) miss[ingOf(l.item)]--;
  const potFor = k => near(pots.filter(s => want.has(s.i) && total(s.liq) < DOSES && +want.get(s.i)[k] > +s.liq[k]), s => -total(s.liq) * 1.5);

  // ----- Con algo en la mano -----
  if (h === 'w') { const f = near(fires); if (f) return go(f, 'use', 'fuego'); const s = near(st.filter(q => q.c === 'w' && !q.item)) || near(flat); return s ? go(s) : null; }
  if (h && fires.length && free('fuego') && !others.some(q => q.hold === 'w') && st.some(q => q.item === 'w')) { const f = near(flat); if (f) return go(f, 'grab', 'fuego'); } // hay fuego y nadie con la regadera: suelta lo que lleva
  if (isDirty(h)) { const s = near(st.filter(q => q.c === 'f')); return s ? go(s) : null; }
  if (isIng(h)) {
    const k = ingOf(h), trash = near(st.filter(s => s.c === 'x')), junk = trash ? go(trash) : null; if (stateOf(h) === COAL) return junk;
    if (p.snack && dragon && !dragon.item) return go(dragon);
    if (mustChop(h)) { if (miss[k] <= 0 && need[k] <= 0) { const c = near(st.filter(s => s.c === '' + k)); return c ? go(c) : junk; } const s = near(boards.filter(q => !q.item && !q.fire && free('grab' + q.i)), q => (st[q.i] && K.st[q.i].x > K.w / 2 === p.x > K.w / 2 ? 0 : 1)); return s ? go(s) : rest(near(boards)) || junk; }
    if (h === 'i50') return dragon && !dragon.item ? go(dragon) : need[k] > 0 ? rest(dragon) : junk;
    if (potReady(h)) { const s = potFor(k); if (s) return go(s, 'grab', 'dosis' + s.i + p.id, { toss: true }); if (need[k] <= 0 && !orders.some(o => +o.c[k + 1] > 0)) return junk; const f = near(flat, q => (pots.length ? Math.abs(K.st[q.i].x - K.st[pots[0].i].x) * 0.3 : 0)); return f ? go(f) : junk; }
    if (plateReady(h)) { const x = bowls.find(q => q.s && q.o && solidsOf(q.o.c).includes(h[1]) && !solidsOf(q.code).includes(h[1]) && D[q.s.i] < 900); if (x) return go(x.s); const r = near(racks.filter(s => s.n)); if (r && orders.some(o => !o.bowl && solidsOf(o.c).includes(h[1]))) return go(r); const f = near(flat); return f ? go(f) : junk; }
    return junk;
  }
  if (isBowl(h)) {
    const x = bowls.find(q => q.me), park = () => { const f = near(flat); return f ? go(f) : null; }; let o = x.o;
    if (h === EMPTY) o = orders.find(q => q.pot && !q.bowl && q.pot.pr >= 1) || orders.find(q => q.pot && !q.bowl && total(q.pot.liq) === DOSES) || orders.find(q => !q.bowl && !pour(q.c));
    if (!o) { if (h === EMPTY) { const r = near(racks); return r ? go(r) : park(); } const t = near(st.filter(s => s.c === 'x')); return t ? go(t) : park(); }
    if (h === o.c) { const s = near(st.filter(q => (q.c === 's' || q.c === 'S') && mine(q))); return s ? go(s) : null; }
    for (const k of solidsOf(o.c)) if (!solidsOf(h).includes(k)) { const s = near(st.filter(q => plateReady(q.item) && q.item[1] === k && !q.fire)); if (s) return go(s); }
    if (pour(o.c) && !pour(h)) { const s = near(pots.filter(q => q.liq === liqOf(o.c) && total(q.liq) === DOSES && !q.fire && q.pr < 2)); if (s) return s.pr >= 1 ? go(s) : s.pr > 0.55 || h === EMPTY ? rest(s, 'espera') : park(); }
    return park();
  }
  // ----- Con las manos libres: el trabajo más urgente y más cercano -----
  const L = [], put = (base, job, d) => { if (job && d < 900 && free(job.key)) L.push([base + d * 0.9, job]); };
  if (fires.length) { const c = st.find(s => s.item === 'w'); if (c) put(-100, go(c, 'grab', 'fuego'), D[c.i]); else for (const l of w.loose.values()) if (l.item === 'w') put(-100, { l: l.id, act: 'grab', key: 'fuego' }, dist[cell(K, l)]); }
  const carriers = others.filter(q => q.hold === EMPTY).length; let ready = pots.filter(s => want.get(s.i) === s.liq && s.pr >= 0.75 && s.pr < 2 && !s.fire).slice(carriers);
  for (const s of ready) { const o = orders.find(q => q.pot === s), x = o && o.bowl && o.bowl.s; if (x) put(-42, go(x, 'grab', 'sirve' + s.i), D[x.i]); else if (!(o && o.bowl)) { const r = near(racks.filter(q => q.n)); if (r) put(-40 - Math.max(0, s.pr - 1) * 30, go(r, 'grab', 'sirve' + s.i), D[r.i]); } }
  for (const x of bowls) if (x.s && x.o && !x.s.fire) { if (x.code === x.o.c) put(-50, go(x.s), D[x.s.i]); else for (const k of solidsOf(x.o.c)) if (!solidsOf(x.code).includes(k) && st.some(q => plateReady(q.item) && q.item[1] === k)) put(-30, go(x.s), D[x.s.i]); } else if (x.s && !x.o && x.code !== EMPTY && x.s.c !== 'w' && flat.length < 4) put(6, go(x.s), D[x.s.i]);
  for (const s of st) {
    if (s.fire > 0) continue; const it = s.item;
    if (s.c === 'k' && mustChop(it) && !others.some(q => q.use && q.use.s === s.i)) put(-20, go(s, 'use', 'pica' + s.i), D[s.i]);
    if ((s.c === 'k' || FLAT.includes(s.c) || s.c === 'T') && isIng(it)) {
      if (stateOf(it) === COAL) put(2, go(s), D[s.i]); else if (potReady(it) && potFor(ingOf(it))) put(-25, go(s), D[s.i]); else if (mustChop(it) && s.c !== 'k' && need[ingOf(it)] > 0) put(-10, go(s), D[s.i]);
      else if (plateReady(it) && need[+it[1]] > 0 && (racks.some(q => q.n) || bowls.some(q => q.s && q.o && solidsOf(q.o.c).includes(it[1])))) put(-15, go(s), D[s.i]); else if (s.c === 'k' && !mustChop(it) && boards.every(q => q.item)) put(1, go(s), D[s.i]); }
    if (s.c === 'o' && mine(s) && s.pr >= 2) put(-30, go(s, 'use', 'limpia' + s.i), D[s.i]);
    if (s.c === 'o' && mine(s) && total(s.liq) && s.pr < 2 && !want.has(s.i) && (total(s.liq) < DOSES || s.pr >= 1) && wet.some(o => !o.pot)) put(-6, go(s, 'use', 'limpia' + s.i), D[s.i]);
    if (s.c === 'r' && s.n > 0) put(clean < 2 ? -22 : s.n > 1 ? -4 : 4, go(s), D[s.i]);
    if (s.c === 'f' && s.n > 0 && !others.some(q => q.use && q.use.s === s.i)) put(clean < 2 ? -24 : -3, go(s, 'use', 'friega'), D[s.i]);
    if (s.c === 'D') { if (s.item === 'i52') put(-35, go(s), D[s.i]); else if (!s.item && s.n > 0.62) { const c = near(st.filter(q => '0134'.includes(q.c))); if (c) put(-32, { ...go(c, 'grab', 'golosina'), snack: true }, D[c.i]); } }
  }
  const slots = boards.filter(s => !s.item && !s.fire).length - others.filter(q => mustChop(q.hold)).length;
  for (let k = 0; k < 6; k++) {
    let n = miss[k]; for (let j = 0; j < 4; j++) if (busy.has('trae' + k + '.' + j)) n--; if (n <= 0) continue; let key = ''; for (let j = 0; j < 4 && !key; j++) if (!busy.has('trae' + k + '.' + j)) key = 'trae' + k + '.' + j;
    if (ING[k].chop && slots <= 0) continue; if (k === 5 && dragon && (dragon.item || others.some(q => q.hold === 'i50'))) continue;
    const c = near(st.filter(s => s.c === '' + k)); if (c) put(k > 3 ? -1 : 0, go(c, 'grab', key), D[c.i]);
    for (const l of w.loose.values()) if (!l.fly && isIng(l.item) && ingOf(l.item) === k && stateOf(l.item) !== COAL) put(k === 2 ? 0 : -3, { l: l.id, act: 'grab', key }, dist[cell(K, l)]);
  }
  for (const l of w.loose.values()) if (!l.fly && (isBowl(l.item) || isDirty(l.item) || (l.item === 'w' && !fires.length))) put(1, { l: l.id, act: 'grab', key: 'suelo' + l.id }, dist[cell(K, l)]);
  L.sort((x, y) => x[0] - y[0]); return L.length ? L[0][1] : null;
}

export function think(m, p, dt) {
  const a = p.ai, K = m.K, pace = a.pace ||= 0.6 + m.rnd() * 0.08; a.wait -= dt; a.age = (a.age || 0) + dt;
  let vx = 0, vy = 0;
  if (a.wait <= 0 && !(a.job && a.job.act === 'use' && p.use)) {
    a.wait = 0.22 + m.rnd() * 0.12; const busy = new Set(); for (const q of m.players.values()) if (q !== p && q.ai?.job && (m.mode !== 'duelo' || q.team === p.team || !/^(sirve|dosis)/.test(q.ai.job.key))) busy.add(q.ai.job.key);
    const j = plan(m, p, busy); if (!a.job || !j || a.job.key !== j.key || a.job.s !== j.s || a.job.l !== j.l) { a.age = 0; a.path = null; } a.job = j; if (j?.snack) p.snack = true; else if (!p.hold) p.snack = false; a.path = null;
  }
  const j = a.job;
  if (j && (a.wait <= 0.34 || a.age > 0.01)) {
    const l = j.l !== undefined ? m.loose.get(j.l) : null, s = j.s !== undefined ? K.st[j.s] : null; if (!l && !s) { a.job = null; p.use = null; return; }
    const b = s ? where(K, s, m.t) : l, d = s ? gap(K, s, m.t, p.x, p.y) : Math.hypot(l.x - p.x, l.y - p.y), dx = b.x - p.x, dy = b.y - p.y, D = Math.hypot(dx, dy) || 1, close = l ? GRAB * 0.8 : j.act === 'use' && p.hold === 'w' ? 1.5 : j.act === 'wait' ? 1.1 : a.age > 1.6 ? 0.88 : 0.6;
    const settled = s ? D < 1.18 || a.age > 1.6 || (d < close && Math.min(Math.abs(dx), Math.abs(dy)) < 0.42) : d < close;
    if ((d < close && settled) || (j.act === 'use' && p.hold === 'w' && d < close) || (j.act === 'wait' && d < close)) {
      a.stuck = 0; const k = Math.min(1, dt * 14); p.fx += (dx / D - p.fx) * k; p.fy += (dy / D - p.fy) * k; const f = Math.hypot(p.fx, p.fy) || 1; p.fx /= f; p.fy /= f;
      if (j.act === 'wait') { p.use = null; }
      else if (j.act === 'use') { const st = m.st[j.s], on = p.hold === 'w' ? st.fire > 0 : work(st, p.hold); if (on) p.use = { s: j.s }; else { p.use = null; a.job = null; a.wait = 0.1; } }
      else if ((a.hand = (a.hand ?? 0.12) - dt) <= 0) { a.hand = 0.14 + m.rnd() * 0.14; const ok = m.grab(p, l ? { l: j.l } : { s: j.s }); a.wait = ok ? 0.45 + m.rnd() * 0.6 : 0.4 + m.rnd() * 0.3; a.job = null; a.age = 0; if (!ok) a.fail = (a.fail || 0) + 1; }
    } else {
      p.use = null; const g = grid(K, m.t);
      // Lanzamiento: si el caldero queda a tiro y a pie hay mucha vuelta
      if (j.toss && s && D > 1.6 && D < 5.2 && (a.aim = (a.aim ?? 0.5) - dt) < 0) { a.aim = 0.6; const from = cell(K, p), dd = flood(K, g, from); let foot = 999; for (const c of around(K, g, b)) foot = Math.min(foot, dd[c]); if (foot > D + 2.2 || (foot > 3 && m.rnd() < 0.3)) { p.fx = dx / D; p.fy = dy / D; m.toss(p, dx / D, dy / D); a.job = null; a.wait = 0.35; return; } }
      const from = cell(K, p); if (!a.path && !(a.repath > 0)) { a.repath = 0.15; let to = -1, bd = 999; const dd = flood(K, g, from); for (const c of l ? [cell(K, l)] : around(K, g, b)) if (dd[c] < bd) { bd = dd[c]; to = c; } a.path = to >= 0 ? route(K, g, from, to) : null; if (a.path && !a.path.length) a.path = [[to % K.w, (to / K.w) | 0]]; if (!a.path) { a.path = null; a.wait = Math.min(a.wait, 0.3); } }
      a.repath = (a.repath || 0) - dt;
      if (a.path) { while (a.path.length > 1 && (Math.hypot(a.path[0][0] - p.x, a.path[0][1] - p.y) < 0.18 || clear(K, g, p.x, p.y, a.path[1][0], a.path[1][1]))) a.path.shift(); let [tx, ty] = a.path[0]; if (l && a.path.length === 1) { tx = l.x; ty = l.y; } const ex = tx - p.x, ey = ty - p.y, e = Math.hypot(ex, ey); if (e > 0.04) { const v = SPEED * pace * Math.min(1, e * 5 + 0.25); vx = ex / e * v; vy = ey / e * v; } }
    }
  } else { p.use = null; if (m.t > (a.homeAt || 0)) { a.homeAt = m.t + 0.5; const h = m.spawnAt(p.seat), g = grid(K, m.t); a.home = Math.hypot(h.x - p.x, h.y - p.y) > 0.6 ? route(K, g, cell(K, p), cell(K, h)) : null; } const q = a.home && a.home[0]; if (q) { const ex = q[0] - p.x, ey = q[1] - p.y, e = Math.hypot(ex, ey); if (e < 0.15) a.home.shift(); else { vx = ex / e * SPEED * 0.4; vy = ey / e * SPEED * 0.4; } } }
  const x = p.x, y = p.y; step(K, m.t, dt, p, vx, vy); const sp = Math.hypot(vx, vy);
  if (sp > 0.5) { const k = Math.min(1, dt * 12); p.fx += (vx / sp - p.fx) * k; p.fy += (vy / sp - p.fy) * k; const f = Math.hypot(p.fx, p.fy) || 1; p.fx /= f; p.fy /= f; if (Math.hypot(p.x - x, p.y - y) < sp * dt * 0.25) { if ((a.stuck += dt) > 0.5) { a.stuck = 0; a.path = null; const r = m.rnd() * 6.28; step(K, m.t, 0.12, p, Math.cos(r) * 4, Math.sin(r) * 4); } } else a.stuck = Math.max(0, a.stuck - dt * 2); }
}
