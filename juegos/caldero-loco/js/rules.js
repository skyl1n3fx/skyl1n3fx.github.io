// Qué pasa al coger, dejar y usar. Lo usan igual el anfitrión, los bots y la respuesta inmediata del invitado.
import { ING, EMPTY, DOSES, isIng, isBowl, isDirty, ingOf, stateOf, mustChop, potReady, plateReady, addDose, addSolid, pour, liqOf, total, RAW, CHOPPED, BAKED, COAL } from './items.js';
import { where, R } from './kitchens.js';

export const COOK = 7, BURN = 13, CHOP = 1.3, WASH = 1.1, DUMP = 0.8, BAKE = 6, REACH = 0.8, GRAB = 1.1;
export const SPEED = 4.3, DASH_V = 11, DASH_T = 0.17, DASH_CD = 0.75;
export const NO = { chop: 1, full: 2, order: 3, busy: 4, bowl: 5, hot: 6, plain: 7, wait: 8, wash: 9 };
const no = why => ({ no: why });
const FLAT = c => c === '#' || c === 'w' || c === 'T';

// Resultado de «coger/dejar» con lo que hay en la mano. null = nada que hacer; { no } = no se puede y por qué.
// Si se puede: { hold, set: cambios de la pieza, ev } y marcas especiales (serve, shake, snack).
export function deal(st, hold) {
  if (st.fire > 0 && st.item !== 'w') return no(NO.hot);
  const c = st.c, it = st.item;
  if (FLAT(c) || c === 'k') {
    if (!hold) return it ? { hold: it, set: { item: null, pr: 0 }, ev: 'pick' } : null;
    if (!it) { if (c === 'k' && !isIng(hold)) return no(NO.plain); return { hold: null, set: { item: hold, pr: 0 }, ev: 'drop' }; }
    if (isBowl(hold) && plateReady(it)) { const b = addSolid(hold, it); return b ? { hold: b, set: { item: null, pr: 0 }, ev: 'plate' } : no(NO.full); }
    if (isBowl(it) && plateReady(hold)) { const b = addSolid(it, hold); return b ? { hold: null, set: { item: b }, ev: 'plate' } : no(NO.full); }
    if (isBowl(it) && isBowl(hold) && !solid(it) && !solid(hold) && pour(it) && !pour(hold)) return { hold: it, set: { item: hold }, ev: 'pick' };
    if (isBowl(it) && mustChop(hold)) return no(NO.chop);
    return no(NO.full);
  }
  if (c >= '0' && c <= '5') { const raw = 'i' + c + RAW; return !hold ? { hold: raw, set: {}, ev: 'basket' } : hold === raw ? { hold: null, set: {}, ev: 'drop' } : no(NO.full); }
  switch (c) {
    case 'p':
      if (!hold) return st.n ? { hold: EMPTY, set: st.n > 0 ? { n: st.n - 1 } : {}, ev: 'pick' } : no(NO.wash);
      if (hold === EMPTY) return { hold: null, set: st.n >= 0 ? { n: st.n + 1 } : {}, ev: 'drop' };
      if (plateReady(hold) && st.n) return { hold: addSolid(EMPTY, hold), set: st.n > 0 ? { n: st.n - 1 } : {}, ev: 'plate' };
      return no(mustChop(hold) ? NO.chop : NO.plain);
    case 'r': return !hold && st.n > 0 ? { hold: 'd' + Math.min(9, st.n), set: { n: Math.max(0, st.n - 9) }, ev: 'pick' } : isDirty(hold) ? { hold: null, set: { n: st.n + +hold[1] }, ev: 'drop' } : hold ? no(NO.plain) : null;
    case 'f': return isDirty(hold) ? { hold: null, set: { n: st.n + +hold[1] }, ev: 'soak' } : hold ? no(NO.plain) : st.n ? no(NO.wait) : null;
    case 'o':
      if (!hold) return total(st.liq) ? no(NO.bowl) : null;
      if (isIng(hold)) { if (st.pr >= 2 || total(st.liq) >= DOSES) return no(NO.full); if (!potReady(hold)) return no(mustChop(hold) && ING[ingOf(hold)].pig >= 0 ? NO.chop : NO.plain); return { hold: null, set: { liq: addDose(st.liq, ingOf(hold)), pr: 0 }, ev: 'dose' }; }
      if (isBowl(hold)) { if (st.pr >= 2) return no(NO.wash); if (total(st.liq) < DOSES || st.pr < 1) return no(NO.wait); if (pour(hold)) return no(NO.full); return { hold: 'b' + st.liq + solid(hold), set: { liq: '0000', pr: 0 }, ev: 'ladle' }; }
      return no(NO.plain);
    case 's': case 'S': return isBowl(hold) ? { serve: true } : hold ? no(NO.bowl) : null;
    case 'x': return isIng(hold) ? { hold: null, set: {}, ev: 'trash' } : isBowl(hold) && hold !== EMPTY ? { hold: EMPTY, set: {}, ev: 'trash' } : hold ? no(NO.plain) : null;
    case 'n': return !hold ? { shake: true } : hold === 'i20' ? { hold: null, set: {}, ev: 'drop' } : no(NO.full);
    case 'D':
      if (it) { const done = stateOf(it) === BAKED; if (!hold) return done ? { hold: it, set: { item: null, pr: 0 }, ev: 'pick' } : no(NO.wait); if (isBowl(hold) && done) { const b = addSolid(hold, it); return b ? { hold: b, set: { item: null, pr: 0 }, ev: 'plate' } : no(NO.full); } return no(NO.busy); }
      if (hold === 'i50') return { hold: null, set: { item: hold, pr: 0 }, ev: 'feed' };
      return isIng(hold) && stateOf(hold) !== COAL ? { hold: null, set: {}, ev: 'snack', snack: true } : hold ? no(NO.plain) : null;
  }
  return null;
}
const solid = b => b.slice(5);
// «Usar» mantenido: qué trabajo hace en esa pieza
export function work(st, hold) {
  if (hold || !st || st.fire > 0) return null;
  if (st.c === 'k' && mustChop(st.item)) return 'chop';
  if (st.c === 'f' && st.n > 0) return 'wash';
  if (st.c === 'o' && total(st.liq) && (st.pr >= 2 || !(total(st.liq) === DOSES && st.pr < 1))) return 'dump';
  return null;
}

const B = { x: 0, y: 0, a: 0 };
// Distancia de un punto al borde de la pieza
export function gap(K, s, t, x, y) { const b = where(K, s, t, B), c = Math.cos(b.a), n = Math.sin(b.a), dx = x - b.x, dy = y - b.y; return Math.hypot(Math.max(0, Math.abs(dx * c + dy * n) - 0.5), Math.max(0, Math.abs(-dx * n + dy * c) - 0.5)); }
// Lo que tiene delante alguien que mira hacia (fx, fy): { s: índice } o { l: id del suelo }. Prefiere aquello con lo que se puede hacer algo.
export function target(w, p, hold) {
  let best = null, bs = 9; const K = w.K;
  for (const s of K.st) {
    const st = w.st[s.i], b = where(K, s, w.t, B), dx = b.x - p.x, dy = b.y - p.y; if (Math.abs(dx) > 1.7 || Math.abs(dy) > 1.7) continue;
    if (s.c === 'd' || (s.c === '#' && !hold && !st.item && !(st.fire > 0))) continue;
    const g = gap(K, s, w.t, p.x, p.y); if (g > REACH) continue;
    const d = Math.hypot(dx, dy) || 1, dot = (dx * p.fx + dy * p.fy) / d; if (dot < 0.1 && g > R + 0.12) continue;
    let sc = g + (1 - dot) * 0.7; const r = deal(st, hold); if ((r && !r.no) || (!hold && work(st, hold))) sc -= 0.28; else if (!r) sc += 0.2;
    if (hold === 'w' && st.fire > 0) sc -= 0.6;
    if (sc < bs) { bs = sc; best = { s: s.i }; }
  }
  if (!hold) for (const l of w.loose.values()) { if (l.fly) continue; const dx = l.x - p.x, dy = l.y - p.y, d = Math.hypot(dx, dy); if (d > GRAB) continue; const sc = d * 0.45 + (1 - (dx * p.fx + dy * p.fy) / (d || 1)) * 0.3 - 0.15; if (sc < bs) { bs = sc; best = { l: l.id }; } }
  return best;
}
export { CHOPPED };
