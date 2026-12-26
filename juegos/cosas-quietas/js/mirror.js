// Copia local de la partida. El anfitrión es otro navegador: cada campo se comprueba antes de usarse.
import { TYPES, DUENDE, typeOk, SHOPS } from './shops.js';
import { cleanName, SIZE } from './match.js';
import { wrap, blocked } from './phys.js';
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, id = v => int(v, 1, 1e9), XYZ = (x, y, z) => num(x, -11, 11) && num(y, -1, 6) && num(z, -9, 9);
const PH = ['lobby', 'hide', 'seek', 'end', 'final'], KINDS = ['puf', 'son', 'golpe', 'silbo', 'toc', 'rueda', 'risa', 'hipo', 'destello', 'puaj', 'trampa', 'atasco', 'caza', 'travesura', 'cebo', 'fijo', 'nocabe', 'libre', 'lista', 'cosquillas', 'gesto'];
export class Mirror {
  constructor(on = () => {}) { this.on = on; this.id = 0; this.players = new Map(); this.things = new Map(); this.guards = new Map(); this.gob = new Map(); this.ph = 'lobby'; this.left = 0; this.no = 0; this.shop = 0; this.off = null; this.me = null; this.body = null; this.res = null; this.ack = 0; this.game = 0; }
  get mine() { return this.players.get(this.id); }
  isGuard(p = this.mine) { return !!p && this.ph !== 'lobby' && p.tm === this.no % 2; }
  roster(r) {
    if (!Array.isArray(r) || r.length > SIZE) return false; const keep = new Set();
    for (const o of r) { if (!o || !id(o.id) || !int(o.c, 0, 7) || !int(o.tm, 0, 1)) continue; keep.add(o.id); const p = this.players.get(o.id) || { id: o.id }; Object.assign(p, { name: cleanName(o.name), bot: !!o.bot, c: o.c, tm: o.tm, sc: num(o.sc, 0, 1e6) ? Math.round(o.sc) : 0 }); this.players.set(o.id, p); }
    for (const k of this.players.keys()) if (!keep.has(k)) { this.players.delete(k); this.guards.delete(k); this.gob.delete(k); } return true;
  }
  stage(m) { if (!PH.includes(m.ph) || !num(m.left, -1, 1e4) || !int(m.no, 0, 9) || !int(m.shop, 0, SHOPS.length - 1)) return false; this.ph = m.ph; this.left = m.left; this.no = m.no; this.shop = m.shop; this.game = int(m.game, 0, 1e6) ? m.game : 0; return true; }
  recv(m, now) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hi') { if (!int(m.id, 0, 1e9) || !this.roster(m.r) || !this.stage(m)) return; this.id = m.id; this.clear(); this.on('hi'); }
    else if (m.t === 'roster') { if (this.roster(m.r)) this.on('roster'); }
    else if (m.t === 'phase') {
      if (!this.stage(m)) return; this.roster(m.r); this.res = null;
      if (this.ph === 'end' || this.ph === 'final') this.res = Array.isArray(m.res) ? m.res.slice(0, SIZE).filter(o => o && this.players.has(o.id) && num(o.pts, 0, 1e6) && int(o.got, 0, 999) && int(o.fell, 0, 999) && typeOk(o.ty) && XYZ(o.x, o.y, o.z)).map(o => ({ id: o.id, pts: o.pts, got: o.got, fell: o.fell, g: !!o.g, tid: o.tid | 0, ty: o.ty, v: int(o.v, 0, 7) ? o.v : 0, x: o.x, y: o.y, z: o.z })) : []; else this.clear();
      this.on('phase');
    } else if (m.t === 's') this.snap(m, now);
    else if (m.t === 'e') { if (!KINDS.includes(m.k)) return; if (m.x !== undefined && !XYZ(m.x, m.y, m.z)) return; for (const k of ['id', 'g', 'd']) if (m[k] !== undefined && k !== 'd' && !this.players.has(m[k])) return; if (m.ty !== undefined && !typeOk(m.ty)) return; if ((m.k === 'caza' || m.k === 'trampa') && !this.players.has(m.d)) return; if ((m.k === 'caza' || m.k === 'puaj' || m.k === 'trampa') && !this.players.has(m.g)) return; if (m.n !== undefined && !num(m.n, 0, 999)) return; if (m.k === 'gesto' && !int(m.i, 0, 3)) return; this.on('e', m); }
  }
  clear() { this.things.clear(); this.guards.clear(); this.gob.clear(); this.off = null; this.me = null; this.body = null; }
  snap(m, now) {
    if (!num(m.at, 0, 1e9) || !num(m.left, -1, 1e4)) return; this.left = m.left; const d = now - m.at; this.off = this.off === null || Math.abs(d - this.off) > .6 ? d : Math.min(this.off + .0006, d);
    if (Array.isArray(m.g)) { const seen = new Set(); for (const a of m.g.slice(0, SIZE)) { if (!Array.isArray(a) || !this.players.has(a[0]) || !XYZ(a[1], a[2], a[3]) || !num(a[4], -99, 99) || !num(a[5], -2, 2) || !int(a[6], 0, 7) || !int(a[7], 0, 1e6)) continue; seen.add(a[0]); let g = this.guards.get(a[0]); if (!g) this.guards.set(a[0], g = { id: a[0], buf: [], x: a[1], y: a[2], z: a[3], yaw: a[4], pitch: a[5] }); g.fl = a[6]; g.aim = a[7]; g.buf.push([m.at, a[1], a[2], a[3], a[4], a[5]]); if (g.buf.length > 24) g.buf.shift(); } for (const k of this.guards.keys()) if (!seen.has(k)) this.guards.delete(k); }
    if (Array.isArray(m.d)) { this.gob.clear(); for (const a of m.d.slice(0, SIZE)) if (Array.isArray(a) && this.players.has(a[0]) && int(a[1], 0, 1e6) && int(a[2], 0, 3)) this.gob.set(a[0], { id: a[0], tid: a[1], fl: a[2], by: a[3] | 0, pts: num(a[4], 0, 1e6) ? a[4] : 0 }); }
    if (Array.isArray(m.rm)) for (const k of m.rm.slice(0, 600)) this.things.delete(k);
    if (Array.isArray(m.th)) for (const a of m.th.slice(0, 600)) {
      if (!Array.isArray(a) || !id(a[0]) || !typeOk(a[1]) || !int(a[2], 0, 7) || !XYZ(a[3], a[4], a[5]) || !num(a[6], -7, 7) || !num(a[7], -7, 7) || !num(a[8], -7, 7) || (this.things.size > 500 && !this.things.has(a[0]))) continue;
      const s = [m.at, a[3], a[4], a[5], a[6], a[7], a[8]]; let o = this.things.get(a[0]); if (!o) { this.things.set(a[0], { id: a[0], ty: a[1], v: a[2], x: s[1], y: s[2], z: s[3], yaw: s[4], tx: s[5], tz: s[6], buf: [s], born: now, w: 1 }); continue; }
      const l = o.buf.at(-1); if (Math.hypot(l[1] - s[1], l[3] - s[3]) > 1.2) o.buf.length = 0; else if (m.at - l[0] > .12) o.buf.push([m.at - .05, ...l.slice(1)]); o.buf.push(s); if (o.buf.length > 24) o.buf.shift();
    }
    const M = m.me; if (Array.isArray(M) && M.length < 12 && M.every(v => num(v, -1e5, 1e6))) this.me = this.isGuard() ? (M.length === 6 ? { energy: M[0], stun: M[1], fcd: M[2], suck: M[3], pts: M[4], got: M[5] } : null) : M.length === 10 && typeOk(M[1]) ? { tid: M[0], ty: M[1], v: M[2] & 7, breath: M[3], decoys: M[4], kcd: M[5], jar: M[6], pull: M[7], pts: M[8], by: M[9] } : null;
    const b = m.b; if (Array.isArray(b) && b.length === 17 && b.every(v => num(v, -99, 99)) && XYZ(b[0], b[1], b[2])) { const K = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'dt', 'cd', 'gr', 'lock', 'still', 'slow', 'r', 'h', 'sp', 'jv', 'yaw'], o = {}; K.forEach((k, i) => (o[k] = b[i])); this.body = o; this.ack = int(m.ack, 0, 1e9) ? m.ack : 0; this.on('body'); }
  }
  // Posiciones suavizadas, un poco en el pasado
  sample(now, delay) {
    const at = now - (this.off ?? 0) - delay;
    for (const o of this.things.values()) {
      const b = o.buf; if (!b.length) continue; while (b.length > 2 && b[1][0] <= at) b.shift(); const p = b[0], q = b[1]; if (!q) { [, o.x, o.y, o.z, o.yaw, o.tx, o.tz] = p; continue; }
      if (q[0] <= at) { [, o.x, o.y, o.z, o.yaw, o.tx, o.tz] = q; if (b.length === 2) b.shift(); continue; }
      const k = Math.max(0, (at - p[0]) / (q[0] - p[0] || 1)); o.x = p[1] + (q[1] - p[1]) * k; o.y = p[2] + (q[2] - p[2]) * k; o.z = p[3] + (q[3] - p[3]) * k; o.yaw = p[4] + wrap(q[4] - p[4]) * k; const sn = Math.hypot(q[5] - p[5], q[6] - p[6]) > 3.4; o.tx = sn ? q[5] : p[5] + (q[5] - p[5]) * k; o.tz = sn ? q[6] : p[6] + (q[6] - p[6]) * k;
    }
    for (const g of this.guards.values()) { const b = g.buf; while (b.length > 2 && b[1][0] <= at) b.shift(); const p = b[0], q = b[1]; if (!p) continue; if (!q) { [, g.x, g.y, g.z, g.yaw, g.pitch] = p; continue; } const k = Math.max(0, Math.min(1.2, (at - p[0]) / (q[0] - p[0] || 1))); g.x = p[1] + (q[1] - p[1]) * k; g.y = p[2] + (q[2] - p[2]) * k; g.z = p[3] + (q[3] - p[3]) * k; g.yaw = p[4] + wrap(q[4] - p[4]) * k; g.pitch = p[5] + (q[5] - p[5]) * Math.min(1, k); }
  }
  // Cosa a la que apunta la mirada: o = origen, d = dirección unitaria, desde = cuerpo propio
  aim(o, d, from, reach, guard, boxes) {
    let best = null, bs = 1e9; for (const t of this.things.values()) {
      if (t.id === this.me?.tid || (!guard && t.ty === DUENDE)) continue; const T = TYPES[t.ty], h = T ? T.h : .58, r = T ? T.r : .2, x = t.x - o.x, y = t.y + h / 2 - o.y, z = t.z - o.z; if (Math.hypot(t.x - from.x, t.y + h / 2 - from.y - (guard ? .9 : .3), t.z - from.z) > reach + r) continue;
      const a = x * d.x + y * d.y + z * d.z; if (a < .3) continue; const px = x - d.x * a, py = y - d.y * a, pz = z - d.z * a, side = Math.max(0, Math.hypot(px, pz) - r) + Math.max(0, Math.abs(py) - h / 2), s = side / (a * .065 + .07); if (s > 1) continue; const v = s + a * .06; if (v < bs) { if (guard && blocked(from.x, from.y + 1.1, from.z, t.x, t.y + h / 2, t.z, boxes)) continue; bs = v; best = t; }
    } return best;
  }
}
