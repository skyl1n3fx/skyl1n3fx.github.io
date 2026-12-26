// Piloto automático: sigue la trazada con adelanto, derrapa en curvas y esquiva jabones.
import { clamp } from './track.js';
export const newBrain = (rnd, skill = rnd()) => ({ skill, lane: (rnd() - 0.5) * 3, wob: rnd() * 9, cut: -1, cutAt: -1, itemAt: 0, dr: 0, itemDr: 0, inp: { steer: 0, gas: 1, brake: 0, drift: false } });

export function drive(a, b, tr, t, soaps, rnd, gap = 0) {
  const i = a.inp, sp = Math.hypot(b.vx, b.vz), look = 7 + sp * (0.5 + 0.12 * a.skill);
  // ¿Toma el atajo? Se decide una vez al acercarse
  for (let c = 0; c < tr.cuts.length; c++) { const k = tr.cuts[c], d = tr.delta(b.s, k.s0); if (d > 0 && d < 30 && a.cutAt !== c) { a.cutAt = c; a.cut = rnd() < 0.12 + 0.3 * a.skill ? c : -1; } }
  let tx, tz;
  if (a.cut >= 0 && b.cut !== a.cut && tr.delta(b.s, tr.cuts[a.cut].s0) < -18) a.cut = -1;
  const k = a.cut >= 0 ? tr.cuts[a.cut] : null, dl = tr.delta(b.s, k ? k.s0 : 0);
  if (k && dl < look && tr.delta(b.s, k.s1) > 12) { // apunta por dentro del atajo
    const prog = clamp((b.s - k.s0) / (k.s1 - k.s0), 0, 1), lk = b.cut === a.cut ? 9 : Math.max(6, look - Math.max(0, dl)); const q = k.p[Math.min(k.p.length - 1, Math.round((prog * k.len + lk) / k.step))]; tx = q.x; tz = q.z;
  } else {
    if (k && tr.delta(b.s, k.s1) <= 12) a.cut = -1;
    const s = b.s + look; const w = tr.at(s).w - 2.2; let d = tr.lineAt(s) + a.lane + Math.sin(t * 0.6 + a.wob) * (1.6 - a.skill);
    for (const o of soaps) { const ds = tr.delta(b.s, o.s); if (ds > 0 && ds < 26 && Math.abs(o.d - d) < 2.6 && a.skill > 0.3) d = o.d + (o.d > 0 ? -3.2 : 3.2); }
    for (const o of tr.posts) { const ds = tr.delta(b.s, o.s); if (ds > -3 && ds < 24 && Math.abs(o.d - d) < o.r + 2) d = o.d + (o.d > 0 ? -1 : 1) * (o.r + 2.2); }
    const q = tr.at(s, clamp(d, -w, w)); tx = q.x; tz = q.z;
  }
  // Persecución pura: giro necesario para pasar por el punto
  let e = Math.atan2(Math.sin(b.yaw) * 0.6 * sp + b.vx, Math.cos(b.yaw) * 0.6 * sp + b.vz); if (sp < 6) e = b.yaw;
  const dist = Math.hypot(tx - b.x, tz - b.z) || 1; e = Math.atan2(tx - b.x, tz - b.z) - e; e = Math.atan2(Math.sin(e), Math.cos(e));
  const wr = clamp(-2 * Math.max(sp, 10) * Math.sin(clamp(e, -1.5, 1.5)) / dist * 1.12, -2.6, 2.6), q = tr.at(b.s + sp * 0.8), r = tr.at(b.s + sp * 0.35);
  if (!a.dr) { if (a.skill > 0.3 && sp > 18 && b.cut < 0 && a.cut < 0 && b.boost < 0.2 && t > a.itemDr && Math.abs(wr) > 0.85 && Math.sign(wr) === Math.sign(r.k) && Math.abs(r.k) > 0.02 && Math.abs(q.k) > 0.018) a.dr = Math.sign(wr); }
  else if (wr * a.dr < 0.3 || b.spin > 0 || sp < 13) { a.dr = 0; a.itemDr = t + 0.8; }
  i.drift = !!a.dr; i.steer = clamp(a.dr ? a.dr * (wr * a.dr - 1.32) / 0.78 : wr / 1.62, -1, 1); if (a.dr && !b.drift) i.steer = a.dr;
  i.gas = clamp(0.62 + 0.36 * a.skill + clamp(gap * 0.003, -0.12, 0.2), 0.4, 1); i.brake = 0;
  if (Math.abs(wr) > 2.1 && sp > 15) { i.gas = 0; i.brake = 0.5; }
  return i;
}
