// Copia de la partida en cada navegador. Valida todo lo que cuenta el anfitrión (es otro navegador) y adelanta a la criatura propia. Sin DOM.
import { DT } from './critter.js';
import { CLASSES, KINDS } from './trials.js';
import { cleanDoodle, rigOf, SAMPLES, INK0 } from './doodle.js';
import { cleanName, PHASES, SEATS, EMOTES, DIPLOMAS } from './match.js';
const fin = (v, a, b) => typeof v === 'number' && v >= a && v <= b, seatId = v => Number.isInteger(v) && v >= 0 && v < SEATS, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const EVENTS = ['land', 'jump', 'act', 'hit', 'drop', 'crack', 'plop', 'tack', 'boing', 'bonk', 'fall', 'goal', 'ko', 'turn', 'flap', 'rip', 'dunk', 'pull', 'fin'], LOCAL = new Set(['land', 'jump', 'act', 'drop', 'plop', 'tack', 'boing', 'bonk', 'turn', 'flap', 'dunk', 'pull', 'goal', 'fall']);

// Devuelve el mensaje saneado o null. Nada llega a la partida sin pasar por aquí.
export function cleanHost(m) {
  if (!m || typeof m !== 'object') return null;
  const people = r => (Array.isArray(r) ? r.slice(0, SEATS).filter(p => p && seatId(p.id)).map(p => ({ id: p.id, name: cleanName(p.name), bot: !!p.bot, pt: int(p.pt, 0, 999) ? p.pt : 0, ink: int(p.ink, 0, 400) ? p.ink : INK0, ok: !!p.ok, g: int(p.g, 0, 99) ? p.g : 0 })) : null);
  const phase = o => {
    if (!PHASES.includes(m.ph) || !fin(m.left, -1, 60) || !int(m.idx, 0, 3) || !Array.isArray(m.plan) || m.plan.length !== 4 || !m.plan.every(k => KINDS.includes(k)) || !int(m.no, 1, 1e6) || !int(m.seed, 0, 2 ** 32)) return null;
    Object.assign(o, { ph: m.ph, left: m.left, idx: m.idx, plan: m.plan.slice(), no: m.no, seed: m.seed });
    if (Array.isArray(m.list)) { o.list = m.list.slice(0, SEATS).filter(x => Array.isArray(x) && seatId(x[0]) && int(x[1], 0, 1)).map(x => [x[0], x[1]]); if (new Set(o.list.map(x => x[0])).size !== o.list.length) return null; }
    if (m.ph === 'result') { if (!Array.isArray(m.rank)) return null; o.rank = [...new Set(m.rank.filter(seatId))]; o.won = int(m.won, -1, 1) ? m.won : -1; }
    if (m.ph === 'awards') { const a = m.aw; if (!a || !Array.isArray(a.wins) || !Array.isArray(a.dip) || !Array.isArray(a.rank)) return null; o.aw = { wins: [0, 1, 2].map(i => (Array.isArray(a.wins[i]) && seatId(a.wins[i][0]) && int(a.wins[i][1], 1, 8) ? a.wins[i].slice(0, 2) : null)), dip: a.dip.slice(0, SEATS).filter(x => Array.isArray(x) && seatId(x[0]) && int(x[1], 0, DIPLOMAS.length - 1)).map(x => [x[0], x[1]]), rank: [...new Set(a.rank.filter(seatId))] }; }
    return o;
  };
  switch (m.t) {
    case 'full': case 'wait': return { t: m.t };
    case 'hi': { const r = people(m.r), o = phase({ t: 'hi' }); if (!o || !r || !seatId(m.id) || !r.some(p => p.id === m.id)) return null; return { ...o, id: m.id, r }; }
    case 'r': { const r = people(m.r); return r && { t: 'r', r }; }
    case 'ph': return phase({ t: 'ph' });
    case 'd': { const d = seatId(m.id) && cleanDoodle(m.d, 401); return d ? { t: 'd', id: m.id, d } : null; }
    case 'k': return fin(m.left, -1, 60) ? { t: 'k', left: m.left } : null;
    case 'w': {
      if (!fin(m.T, 0, 600) || !Array.isArray(m.c) || !Array.isArray(m.x)) return null;
      const c = m.c.slice(0, SEATS).filter(x => Array.isArray(x) && x.length === 10 && seatId(x[0]) && x.every(v => fin(v, -1e8, 1e8)) && fin(x[1], -2e4, 1.2e5) && fin(x[2], -1e5, 2e4) && fin(x[3], -3200, 3200) && fin(x[4], -4e3, 4e3) && fin(x[5], -4e3, 4e3) && fin(x[6], -1e4, 1e4)).map(x => ({ id: x[0], x: x[1] / 10, y: x[2] / 10, a: x[3] / 1000, vx: x[4], vy: x[5], w: x[6] / 100, fl: x[7] | 0, score: x[8], ack: x[9] | 0 }));
      return { t: 'w', T: m.T, c, x: m.x.slice(0, 48).map(v => (fin(v, -1e6, 1e6) ? v : 0)) };
    }
    case 'e': return Array.isArray(m.e) ? { t: 'e', e: m.e.slice(0, 60).filter(e => e && EVENTS.includes(e.k)).map(e => { const o = { k: e.k }; for (const k of ['id', 'by']) if (seatId(e[k])) o[k] = e[k]; for (const k of ['x', 'y', 'f', 'q', 'i']) if (fin(e[k], -1e5, 1e5)) o[k] = e[k]; return o; }).filter(e => e.k === 'fin' || e.k === 'crack' || e.k === 'rip' || seatId(e.id)) } : null;
    case 'em': return seatId(m.id) && int(m.i, 0, EMOTES.length - 1) ? { t: 'em', id: m.id, i: m.i } : null;
  }
  return null;
}

export class Mirror {
  // host: Match cuando esta pestaña es la anfitriona; entonces la prueba se comparte tal cual y no hace falta predecir
  constructor(host = null, on = () => {}) { this.host = host; this.on = on; this.id = null; this.ps = new Map(); this.phase = 'lobby'; this.left = 0; this.idx = 0; this.no = 1; this.plan = KINDS; this.trial = null; this.buf = []; this.hist = []; this.tick = 1; this.bits = 0; this.sent = -1; this.off = null; this.now = 0; this.rank = []; this.won = -1; this.aw = null; this.seed = 1; }
  get me() { return this.ps.get(this.id); }
  get kind() { return this.plan[this.idx]; }
  people(r) { const keep = new Set(); for (const p of r) { keep.add(p.id); const o = this.ps.get(p.id) || { d: SAMPLES[p.id % 8].d, rig: rigOf(SAMPLES[p.id % 8].d) }; this.ps.set(p.id, Object.assign(o, p)); } for (const id of this.ps.keys()) if (!keep.has(id)) this.ps.delete(id); }
  recv(m) {
    if (!m) return;
    if (m.t === 'hi') { this.id = m.id; this.people(m.r); this.enter(m); this.on('hi'); }
    else if (m.t === 'r') { this.people(m.r); this.on('people'); }
    else if (m.t === 'd') { const p = this.ps.get(m.id); if (p) { p.d = m.d; p.rig = rigOf(m.d); this.on('doodle', m.id); } }
    else if (m.t === 'ph') this.enter(m);
    else if (m.t === 'k') this.left = m.left;
    else if (m.t === 'w') this.snap(m);
    else if (m.t === 'e') { for (const e of m.e) if (this.host || e.id !== this.id || !LOCAL.has(e.k)) this.fire(e); }
    else if (m.t === 'em') this.on('emote', m);
  }
  fire(e) { this.on('ev', e); if (!this.host && this.trial) { if (e.k === 'hit') { const c = this.trial.cs.get(e.id); if (c && e.id === this.id) { c.squish(Math.min(600, (e.f || 200) * 1.1), 1, 0); c.stun = Math.max(c.stun, 0.3); } } if (e.k === 'crack') { const b = this.trial.boxes.find(b => b.i === e.i); if (b) b.off = true; } if (e.k === 'fin') this.trial.over = DT; } }
  enter(m) {
    this.phase = m.ph; this.left = m.left; this.idx = m.idx; this.no = m.no; this.plan = m.plan; this.seed = m.seed; if (m.rank) { this.rank = m.rank; this.won = m.won; } if (m.aw) this.aw = m.aw;
    if (this.host) this.trial = this.host.trial; else if (m.ph === 'intro' || (m.ph === 'trial' && !this.trial) || (m.ph === 'result' && !this.trial && m.list)) this.build(m); else if (!['trial', 'result', 'retouch'].includes(m.ph)) this.trial = null;
    if (m.ph === 'trial' && this.trial && !this.host) { this.trial.frozen = false; this.trial.t = 0; this.buf.length = 0; this.off = null; }
    if (m.t !== 'hi') this.on('phase', m); // el saludo avisa por su cuenta, una sola vez
  }
  build(m) { if (!m.list?.length) return; this.trial = new CLASSES[this.kind]({ seed: m.seed, auth: false, own: this.id, list: m.list.map(([id, team]) => ({ id, team, rig: this.ps.get(id)?.rig || rigOf(SAMPLES[0].d), bot: false })) }); this.buf = []; this.hist = []; this.off = null; }

  snap(m) {
    if (this.host || !this.trial) return; const T = this.trial; T.load(m.x);
    const d = this.now - m.T; this.off = this.off === null || Math.abs(d - this.off) > 0.5 ? d : this.off + (d - this.off) * (d < this.off ? 0.3 : 0.02); // reloj del anfitrión visto desde aquí
    this.buf.push(m); if (this.buf.length > 24) this.buf.shift();
    if (!T.frozen) { const e = m.T - T.t; if (Math.abs(e) > 0.4) T.t = m.T; else T.t += e * 0.08; }
    const s = m.c.find(c => c.id === this.id), c = T.cs.get(this.id); if (!s || !c) return;
    c.score = s.score; if (s.fl & 128) c.done ||= T.t || 1; const out = !!(s.fl & 64), back = c.out && !out; c.out = out;
    // Corrige a la criatura propia por la diferencia entre lo que el anfitrión vio y lo que aquí pasó en ese mismo instante
    const h = this.hist.find(h => h.k === s.ack) || this.hist[this.hist.length - 1]; if (!h) return;
    const ex = s.x - h.x, ey = s.y - h.y, evx = s.vx - h.vx, evy = s.vy - h.vy; let ea = s.a - h.a; ea = Math.atan2(Math.sin(ea), Math.cos(ea));
    if (!!(s.fl & 1) !== h.left) { if (!this.faceBad) this.faceBad = this.tick; else if (this.tick - this.faceBad > 16) { c.flip(); this.faceBad = 0; } } else this.faceBad = 0;
    if (back || Math.hypot(ex, ey) > 130) { c.put(s.x, s.y, s.a); c.kick(s.vx, s.vy, s.w); this.hist.length = 0; if (s.fl & 16) c.inv = 0.5; return; }
    const kick = Math.hypot(evx, evy), kp = Math.hypot(ex, ey) > 40 ? 0.35 : 0.14, kv = kick > 160 ? 0.75 : 0.14; c.move(ex * kp, ey * kp, ea * kp); c.kick(evx * kv, evy * kv, 0); if (s.fl & 4 && kick > 160) c.stun = Math.max(c.stun, 0.12);
    for (const q of this.hist) { q.x += ex * kp; q.y += ey * kp; q.a += ea * kp; q.vx += evx * kv; q.vy += evy * kv; }
  }

  // Un paso fijo: el invitado simula lo suyo y coloca a los demás un poco en el pasado
  step(delay = 0.1) {
    this.now += DT; this.left = this.phase === 'lobby' || this.phase === 'trial' ? this.left : Math.max(0, this.left - DT); const T = this.trial; if (this.host || !T) return;
    if (['intro', 'trial', 'result'].includes(this.phase) && this.off !== null) {
      const at = this.now - this.off - delay, b = this.buf; let i = b.length - 1; while (i > 0 && b[i].T > at) i--; const A = b[i], C = b[i + 1];
      for (const c of T.cs.values()) {
        if (c.id === this.id || !A) continue; const p = A.c.find(x => x.id === c.id), q = C?.c.find(x => x.id === c.id); if (!p) continue; let g = p;
        if (q && Math.hypot(q.x - p.x, q.y - p.y) < 220) { const k = Math.max(0, Math.min(1, (at - A.T) / (C.T - A.T || 1))), m = (u, v) => u + (v - u) * k; let da = q.a - p.a; da = Math.atan2(Math.sin(da), Math.cos(da)); const flip = (p.fl ^ q.fl) & 1; g = { x: m(p.x, q.x), y: m(p.y, q.y), a: flip ? p.a : p.a + da * k, vx: m(p.vx, q.vx), vy: m(p.vy, q.vy), w: m(p.w, q.w), fl: p.fl, score: p.score }; }
        else if (!C && !(p.fl & 64)) { const e = Math.min(0.12, Math.max(0, at - p.T || at - A.T)); g = { ...p, x: p.x + p.vx * e, y: p.y + (p.fl & 2 ? 0 : p.vy * e) }; }
        c.tgt = g;
      }
    }
    if (T.ropeTo !== undefined) T.rope += (T.ropeTo - T.rope) * 0.14;
    T.step(); this.tick++; const c = T.cs.get(this.id); if (c) { this.hist.push({ k: this.tick, x: c.x, y: c.y, a: c.a, vx: c.vx, vy: c.vy, left: c.face < 0 }); if (this.hist.length > 90) this.hist.shift(); }
    for (const e of T.ev.splice(0)) this.fire(e);
  }
  // Traduce los botones a un mensaje cuando cambian (o cada décima de segundo, para el reloj)
  press(bits) {
    if (this.phase !== 'trial' || !this.trial || this.id === null) { this.sent = -1; return null; }
    const T = this.trial, edge = bits & ~this.bits; this.bits = bits; if (!this.host) T.input(this.id, bits, edge & 1 ? T.t : undefined);
    if (bits === this.sent && this.tick - (this.sentAt || 0) < 6) return null; const m = { t: 'i', b: bits, k: this.tick }; if (edge & 1 && this.kind === 'cuerda') m.at = Math.round(T.t * 1000) / 1000; if (this.host && bits === this.sent) return null; this.sent = bits; this.sentAt = this.tick; return m;
  }
}
