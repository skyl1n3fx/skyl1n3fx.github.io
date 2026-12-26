// Contrarreloj: graba una carrera, la guarda en poco espacio y la vuelve a pasar como fantasma. Sin DOM ni three.js.
import { Race, theTrack } from './race.js';
export const HZ = 10, FIELDS = 4; // por muestra: x, z, altura sobre el agua y rumbo
const MAX = HZ * 600 * FIELDS, ok = v => Number.isInteger(v) && Math.abs(v) < 1e6;

export class Recorder {
  constructor() { this.d = []; this.laps = []; }
  add(t, b, water) { if (t < this.d.length / FIELDS / HZ || this.d.length >= MAX) return; this.d.push(Math.round(b.x * 20), Math.round(b.z * 20), Math.round((b.y - water) * 20), Math.round(b.yaw * 100)); }
  take(time, c) { return { v: 1, time, c, laps: this.laps.slice(), d: this.d }; }
}
// Lo guardado en el navegador puede venir roto o de otra versión: se revisa antes de usarlo
export function readGhost(g) {
  if (!g || g.v !== 1 || !(g.time > 20 && g.time < 600) || !Number.isInteger(g.c) || g.c < 0 || g.c > 7 || !Array.isArray(g.laps) || g.laps.length > 9 || !g.laps.every(x => x > 0 && x < 600)) return null;
  if (!Array.isArray(g.d) || g.d.length < FIELDS * 40 || g.d.length > MAX || g.d.length % FIELDS || !g.d.every(ok)) return null; return new Ghost(g);
}
export class Ghost {
  constructor(g) {
    Object.assign(this, { time: g.time, c: g.c, laps: g.laps, d: g.d, n: g.d.length / FIELDS, house: !!g.house, i: 0 }); const tr = theTrack(); let s = null, L = {}, p = 0; this.prog = [];
    for (let i = 0; i < this.n; i++) { tr.locate(this.d[i * FIELDS] / 20, this.d[i * FIELDS + 1] / 20, s, L); if (s === null) p = tr.delta(tr.start, L.s); else p += tr.delta(s, L.s); s = L.s; this.prog.push(p); }
  }
  at(t, out = {}) { const u = Math.max(0, Math.min(this.n - 1.001, t * HZ)), i = Math.floor(u), f = u - i, a = i * FIELDS, D = this.d, l = k => D[a + k] + ((D[a + FIELDS + k] ?? D[a + k]) - D[a + k]) * f; out.x = l(0) / 20; out.z = l(1) / 20; out.h = l(2) / 20; out.yaw = l(3) / 100; out.sp = Math.hypot((D[a + FIELDS] ?? D[a]) - D[a], (D[a + FIELDS + 1] ?? D[a + 1]) - D[a + 1]) / 20 * HZ; out.done = t > this.time; return out; }
  // Cuándo pasó el fantasma por ese punto de la carrera; restado de tu tiempo da la ventaja
  when(prog) { const P = this.prog; let i = Math.min(this.i, P.length - 2); while (i > 0 && P[i] > prog) i--; while (i < P.length - 2 && P[i + 1] <= prog) i++; this.i = i; const w = P[i + 1] - P[i]; return (i + (w > .01 ? Math.max(0, Math.min(1, (prog - P[i]) / w)) : 0)) / HZ; }
}
// Primer rival: el fantasma de la casa, una vuelta buena pero ganable que corre un bot sin nadie más
export function houseGhost(skill = .75) {
  let a = 77; const rnd = () => ((a = a * 16807 % 2147483647) / 2147483647), r = new Race({ solo: true, rnd, send: (id, m) => { if (m.t === 'lap') rec.laps.push(Math.round((r.t - r.t0) * 100) / 100); } }), rec = new Recorder(), p = [...r.ps.values()][0], L = {}; p.ai.skill = skill; p.ai.lane = 0;
  for (let i = 0; i < 60 * 260 && !p.fin; i++) { r.tick(1 / 60); if (r.phase === 'race') rec.add(r.t - r.t0, p.b, r.tr.water(p.b.x, p.b.z, r.tr.locate(p.b.x, p.b.z, p.b.s, L), r.t, [])); }
  return p.fin ? new Ghost({ ...rec.take(p.fin, 4), house: true }) : null;
}
