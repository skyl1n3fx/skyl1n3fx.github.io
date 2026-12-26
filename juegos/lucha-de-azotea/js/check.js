// Lo que llega del anfitrión también se revisa: tipos, rangos y tamaños. Sin DOM.
import { FIGHTERS, STAGES, EMOTES, cleanName } from './data.js';
import { FIELDS } from './sim.js';
const PH = ['elige', 'cuenta', 'pelea', 'final'], num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e9, int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const list = (a, max, ok) => Array.isArray(a) && a.length <= max && a.every(ok), row = n => a => Array.isArray(a) && a.length === n && a.every(num);
const at = n => FIELDS.indexOf(n), LIM = [[at('st'), 0, 12], [at('at'), 0, 13], [at('lives'), 0, 9], [at('hold'), -1, 5], [at('itk'), 0, 4], [at('pl'), -1, 110]];
const fighter = a => row(FIELDS.length)(a) && LIM.every(([i, lo, hi]) => int(a[i], lo, hi));

export function saneOpts(o) { const r = {}; if (int(o?.fill, 2, 6)) r.fill = o.fill; if (int(o?.lives, 1, 5)) r.lives = o.lives; if (int(o?.skill, 0, 3)) r.skill = o.skill; return r; }
export function saneState(m) {
  const k = v => int(v, 0, FIGHTERS.length - 1), id = v => int(v, 0, 1e9);
  if (!PH.includes(m.ph) || !num(m.left) || !int(m.stage, 0, STAGES.length - 1) || !id(m.host)) return null;
  if (!list(m.hum, 6, h => h && id(h.id) && k(h.k) && int(h.vote, -1, STAGES.length - 1) && int(h.slot, -1, 5)) || !list(m.slots, 6, s => s && id(s.pid) && k(s.k) && int(s.pal, 0, 5))) return null;
  if (m.ph !== 'elige' && m.slots.length < 1) return null;
  const okRank = list(m.rank, 6, r => r && int(r.i, 0, m.slots.length - 1) && k(r.k) && id(r.pid) && num(r.kos) && num(r.falls) && num(r.dealt)); if (m.ph === 'final' && !(okRank && m.rank.length)) return null;
  const nm = o => ({ ...o, name: cleanName(o.name, 20) });
  return { t: 'st', ph: m.ph, left: m.left, stage: m.stage, host: m.host, hum: m.hum.map(h => ({ ...nm(h), ready: h.ready === true, away: h.away === true })), slots: m.slots.map(nm), opts: { fill: 4, lives: 3, skill: 1, ...saneOpts(m.opts) }, rank: okRank ? m.rank.map(nm) : null };
}
export const saneSnap = m => int(m.k, 0, 1e9) && num(m.l) && list(m.f, 6, fighter) && list(m.i, 30, a => row(6)(a) && int(a[1], 0, 3)) && list(m.s, 30, row(5)) && list(m.h, 6, num) && list(m.e, 400, e => Array.isArray(e) && e.length <= 8 && typeof e[0] === 'string' && e.slice(1).every(num));
export const saneEmote = m => int(m.slot, 0, 5) && int(m.i, 0, EMOTES.length - 1);
