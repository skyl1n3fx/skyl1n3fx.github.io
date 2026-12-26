// Dibuja criaturas y piezas. Las piezas son parte del mismo cuaderno: boli, rotulador y cera.
import { N, SCALE, COLORS, TOOLS, PARTS, rigOf } from './doodle.js';
import { INK, RED, PEN, PAPER, wax, hatch, curve, stroke, fill, line, poly, rect, oval, jit, toolStyle, text } from './ink.js';
const S = Math.sin, K = Math.cos;

// Pose en reposo para miniaturas y editor
export function still(rig, x = 0, y = 0, face = 1) { const P = new Float64Array(N * 2); for (let i = 0; i < N; i++) { const j = face < 0 ? (N / 2 - i + N) % N : i; P[i * 2] = x + face * rig.qx[j]; P[i * 2 + 1] = y + rig.qy[j]; } return { rig, P, x, y, a: 0, face, phase: 0, act: 0, stun: 0, ground: true, vx: 0, vy: 0, inv: 0, turned: 0 }; }
// Mezcla los dos últimos pasos de la física para que el movimiento sea continuo a cualquier tasa de refresco
const lerpP = new Float64Array(N * 2), pose = {};
export function poseOf(c, k) { for (let i = 0; i < N * 2; i++) lerpP[i] = c.O[i] + (c.P[i] - c.O[i]) * k; const da = Math.atan2(S(c.a - c.oa), K(c.a - c.oa)); return Object.assign(pose, { rig: c.rig, P: lerpP, x: c.ox + (c.x - c.ox) * k, y: c.oy + (c.y - c.oy) * k, a: c.oa + da * k, face: c.face, phase: c.phase, act: c.act, stun: c.stun, ground: c.ground, vx: c.vx, vy: c.vy, inv: c.inv, turned: c.turned || 0, brace: c.brace, glide: c.glide, used: c.used, c }); }

const at = (q, sk) => { const { P, x, y, face } = q, m = N / 2, i = face < 0 ? (m - sk[0] + N) % N : sk[0], j = face < 0 ? (m - sk[0] - 1 + N) % N : (sk[0] + 1) % N; return [x + sk[1] * (P[i * 2] - x) + sk[2] * (P[j * 2] - x), y + sk[1] * (P[i * 2 + 1] - y) + sk[2] * (P[j * 2 + 1] - y)]; };
const buf = [];
function path(g, q, st, seed, amp) { buf.length = 0; for (const sk of st.sk) { const p = at(q, sk); buf.push(p[0], p[1]); } curve(g, buf, seed, amp, st.closed); }

// env: { t, ground(x, y, max) } ; opt: { still, alpha }
export function drawCritter(g, q, env = {}) {
  const { rig, face, a } = q, t = env.t || 0; g.save();
  if (q.turned > 0) { g.translate(q.x, 0); g.scale(1 - 0.92 * q.turned, 1); g.translate(-q.x, 0); }
  if (q.inv > 0 && !q.stun && Math.floor(t * 14) % 2) g.globalAlpha = 0.45;
  for (const p of rig.parts) if (p.def.k === 'alas') { const [x, y] = at(q, p.sk), f = q.glide ? 0.2 + S(t * 9) * 0.12 : q.ground ? 0.55 + S(t * 3) * 0.06 : S(t * 26) * 0.7; wing(g, x, y, a, face, f - 0.25, 0.8); }
  const legs = rig.legs.length ? feet(q, env) : [];
  legs.forEach((l, i) => i % 2 && leg(g, l, face, t));
  // Cuerpo: papel, relleno a rayones y encima el trazo tal como se dibujó
  let filled = false; rig.strokes.forEach((s, i) => { if (!s.closed) return; filled = true; path(g, q, s, i, 0.4); fill(g, PAPER); g.save(); g.translate(q.x, q.y); g.rotate(a); fill(g, hatch(COLORS[s.c]), s.t === 0 ? 0.45 : 0.8); g.restore(); });
  if (!filled) { buf.length = 0; for (let i = 0; i < N * 2; i++) buf.push(q.P[i]); curve(g, buf, 3, 0.4, true); fill(g, PAPER, 0.75); }
  rig.strokes.forEach((s, i) => { path(g, q, s, i, s.t === 2 ? 0.5 : 0.6); const w = TOOLS[s.t].w * SCALE * (s.t === 0 ? 1.25 : 1.05); g.save(); g.translate(q.x, q.y); g.rotate(a); stroke(g, toolStyle(s.c, s.t), w, s.t === 1 ? 0.93 : 1); g.restore(); });
  legs.forEach((l, i) => i % 2 || leg(g, l, face, t));
  const ext = q.act > 0 ? S(Math.PI * Math.min(1, (0.3 - q.act) / 0.24)) : q.brace ? -0.25 : 0; for (const p of rig.arms) { const [x, y] = at(q, p.sk); weapon(g, p.def.k, x, y, a, face, Math.max(ext, -0.3), t); }
  const mood = { t, stun: q.stun > 0, up: q.vy < -200, down: q.vy > 260 && !q.ground, act: q.act > 0, face, lx: Math.max(-1, Math.min(1, q.vx / 160)), ly: Math.max(-1, Math.min(1, q.vy / 400)) };
  for (const p of rig.parts) { const c = p.def.cat; if (c === 'cara' || p.def.k === 'gorro' || p.def.k === 'cuernos') { const [x, y] = at(q, p.sk); part(g, p.k, x, y, a, face, mood, 1, p.x * 7 | 0); } }
  if (q.stun > 0) for (let i = 0; i < 3; i++) { const u = t * 7 + i * 2.1; star(g, q.x + K(u) * 26, q.y - rig.rad - 12 + S(u) * 7, 5, '#f4c11c'); }
  g.restore();
}
export function star(g, x, y, r, c) { const p = []; for (let i = 0; i < 10; i++) { const u = i / 5 * Math.PI - Math.PI / 2, k = i % 2 ? r * 0.45 : r; p.push(x + K(u) * k, y + S(u) * k); } poly(g, p, { f: c, w: 1.6, amp: 0.4 }); }

function feet(q, env) {
  const { rig, face, a } = q, n = rig.legs.length; return rig.legs.map((l, i) => {
    const [hx, hy] = at(q, l.sk), k = l.def.k, st = 7 + l.def.clear * 0.45, ph = q.phase * (k === 'bota' ? 1.35 : k === 'zanca' ? 0.8 : 1.1) + (i % 2) * Math.PI + (i >> 1) * 1.1, sp = Math.min(1, Math.abs(q.vx) / 90); let fx = hx, fy = hy + l.L * 0.93, hit = null;
    if (q.ground) { hit = env.ground?.(hx, hy, l.L + 14); if (hit) fy = Math.max(hy + 8, hit.y); if (k === 'rueda') fx = hx; else if (k === 'muelle') { fy -= Math.max(0, S(ph)) * 7 * sp; fx += K(ph) * 3 * sp * face; } else { fx += K(ph) * st * sp * face - 2 * face; fy -= Math.max(0, S(ph)) * (5 + l.def.clear * 0.3) * sp; } }
    else { const d = q.vy < 0 ? 1 : 0.4; fx += (-q.vx * 0.03 + K(q.phase * 1.6 + i * 2) * 5) * (k === 'rueda' ? 0.2 : 1) - S(a) * l.L * 0.6; fy = hy + l.L * (0.72 + 0.24 * d) * (k === 'muelle' ? 1.12 : 1); }
    return { k, hx, hy, fx, fy, ph: q.phase, i };
  });
}
function leg(g, { k, hx, hy, fx, fy, ph, i }, face, t) {
  if (k === 'bota') { line(g, hx, hy, fx - face, fy - 7, { c: INK, w: 5, s: i, amp: 0.4 }); poly(g, [fx - 6 * face, fy - 11, fx + face, fy - 11, fx + 3 * face, fy - 6.5, fx + 11 * face, fy - 5, fx + 11.5 * face, fy, fx - 6 * face, fy], { f: wax('#d8402f'), w: 1.8, amp: 0.4, s: i }); }
  else if (k === 'zanca') { const mx = (hx + fx) / 2 + face * (8 + Math.abs(fx - hx) * 0.3), my = (hy + fy) / 2 - 2; g.beginPath(); g.moveTo(hx, hy); g.lineTo(mx, my); g.lineTo(fx, fy - 2); stroke(g, INK, 3.6); g.beginPath(); g.moveTo(fx - 3 * face, fy - 1); g.lineTo(fx + 10 * face, fy - 1); stroke(g, '#ef8a1d', 4.4); g.beginPath(); g.arc(mx, my, 2.8, 0, 7); fill(g, INK); }
  else if (k === 'muelle') { const n = 5, p = [hx, hy]; for (let j = 1; j < n * 2; j++) { const u = j / (n * 2); p.push(hx + (fx - hx) * u + (j % 2 ? 6 : -6), hy + (fy - 3 - hy) * u); } p.push(fx, fy - 3); curve(g, p, i, 0.3, false); stroke(g, '#5f6b7d', 3); line(g, fx - 8, fy - 1.5, fx + 8, fy - 1.5, { c: INK, w: 4, amp: 0.2 }); }
  else { const r = 9, y = fy - r, u = ph * 1.2 * face; line(g, hx, hy, fx, y, { c: INK, w: 3.6, s: i, amp: 0.3 }); oval(g, fx, y, r, r, { f: wax('#7d848f'), w: 3.2, s: i, amp: 0.4 }); for (let j = 0; j < 3; j++) { const e = u + j * 2.1; g.beginPath(); g.moveTo(fx, y); g.lineTo(fx + K(e) * r * 0.8, y + S(e) * r * 0.8); stroke(g, PAPER, 1.6); } }
}
function wing(g, x, y, a, face, f, s = 1) { g.save(); g.translate(x, y); g.rotate(a); g.scale(face * s, s); for (const k of [0.75, 1]) { g.save(); g.rotate(f * k + (1 - k) * 0.8); curve(g, [0, 0, -12, -20, -34, -34, -50, -30, -46, -20, -52, -14, -44, -6, -46, 2, -32, 4, -14, 8], 4, 0.6, true); fill(g, PAPER); fill(g, hatch('#2ba3b5'), 0.5); stroke(g, PEN, 2.2); g.restore(); } g.restore(); }

export function weapon(g, k, x, y, a, face, e, t = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(face, 1);
  if (k === 'lapiz') { g.rotate(-0.12 * (1 - Math.max(0, e))); g.translate(-10 + e * 24, 0); poly(g, [0, -4.5, 34, -4.5, 34, 4.5, 0, 4.5], { f: wax('#f4c11c'), w: 1.8, amp: 0.4 }); poly(g, [34, -4.5, 47, 0, 34, 4.5], { f: '#f0d9b0', w: 1.8, amp: 0.3 }); poly(g, [43, -1.6, 48.5, 0, 43, 1.6], { f: INK, w: 1, amp: 0.2 }); poly(g, [-7, -4.5, 0, -4.5, 0, 4.5, -7, 4.5], { f: wax('#e8659b'), w: 1.8, amp: 0.3 }); }
  else if (k === 'regla') { g.rotate(e >= 0 ? -1.15 + e * 1.35 : -1.3); poly(g, [-4, -5, 52, -5, 52, 5, -4, 5], { f: '#e9c98d', w: 1.8, amp: 0.4 }); for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(i * 5.6, -5); g.lineTo(i * 5.6, i % 2 ? -1.5 : 1); stroke(g, INK, 1.1); } }
  else if (k === 'tijeras') { g.translate(e * 16, 0); const o = 0.42 * (e > 0.55 ? 0.1 : 1) + S(t * 5) * 0.05; for (const s of [-1, 1]) { g.save(); g.rotate(s * o); poly(g, [6, -2.6 * s, 36, 0, 6, 2.6 * s], { f: '#dfe5ec', w: 1.8, amp: 0.3 }); g.restore(); g.save(); g.rotate(-s * o * 0.7); oval(g, -7, s * 5, 7, 5, { c: RED, w: 3.4, amp: 0.3 }); g.restore(); } oval(g, 6, 0, 2, 2, { f: INK, w: 1, amp: 0.1 }); }
  else if (k === 'guante') { const l = 14 + Math.max(-4, e * 26), p = [0, 0]; for (let i = 1; i < 7; i++) p.push(l * i / 7, i % 2 ? -5 : 5); p.push(l, 0); curve(g, p, 1, 0.3, false); g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); stroke(g, '#5f6b7d', 2.4); poly(g, [l - 1, -6, l + 5, -6, l + 5, 6, l - 1, 6], { f: PAPER, w: 1.8, amp: 0.3 }); curve(g, [l + 4, -7, l + 14, -11, l + 24, -7, l + 26, 2, l + 20, 9, l + 9, 9, l + 4, 6], 2, 0.4, true); fill(g, PAPER); fill(g, wax(RED)); stroke(g, INK, 1.9); curve(g, [l + 10, 2, l + 14, -3, l + 20, -1], 2, 0.3); stroke(g, INK, 1.7); }
  g.restore();
}

const M0 = { t: 0, lx: 0.4, ly: 0, face: 1 };
export function part(g, i, x, y, a = 0, face = 1, m = M0, s = 1, seed = 1) {
  const k = PARTS[i].k; if (PARTS[i].cat === 'armas') { g.save(); g.translate(x, y); g.scale(s, s); weapon(g, k, 0, 0, a, face, 0); g.restore(); return; }
  if (PARTS[i].cat === 'patas') { g.save(); g.translate(x, y); g.scale(s, s); const c = PARTS[i].clear; leg(g, { k, hx: 0, hy: -c, fx: 0, fy: c, ph: 0.4, i: 1 }, face); g.restore(); return; }
  g.save(); g.translate(x, y); g.rotate(a); g.scale(face * s, s);
  if (k === 'alas') { g.restore(); wing(g, x + 14 * s, y + 10 * s, a, face, 0.35, s * 0.8); return; }
  const blink = !m.stun && ((m.t * 1.1 + seed * 0.37) % 3.4) < 0.12;
  if (k === 'ojo' || k === 'enfado' || k === 'sueno') {
    const r = 8.6, px = m.lx * face * 2.6, py = m.ly * 2.6; if (m.stun) { line(g, -4.5, -4.5, 4.5, 4.5, { w: 2.6, amp: 0.3 }); line(g, 4.5, -4.5, -4.5, 4.5, { w: 2.6, amp: 0.3 }); }
    else if (blink) { line(g, -6, 1, 6, 1, { w: 2.4, amp: 0.4 }); } else { oval(g, 0, 0, r, r * (m.down ? 1.2 : 1), { f: '#ffffff', w: 2, amp: 0.4, s: seed }); g.beginPath(); g.arc(px + 1, py + (k === 'sueno' ? 2.4 : 0), 3.9, 0, 7); fill(g, INK); g.beginPath(); g.arc(px + 2.5, py - 1.5 + (k === 'sueno' ? 2 : 0), 1, 0, 7); fill(g, '#fff'); }
    if (k === 'enfado') line(g, -9, -10.5, 8, -5.5, { w: 3.2, amp: 0.3 }); if (k === 'sueno' && !m.stun && !blink) { g.beginPath(); g.arc(0, 0, r, Math.PI + 0.1, -0.1); g.closePath(); fill(g, '#b9c4d6'); stroke(g, INK, 1.8); }
  } else if (k === 'sonrisa') { const o = m.act || m.down || m.up; if (m.stun) { curve(g, [-9, 3, -4, -2, 0, 3, 4, -2, 9, 3], 3, 0.3); stroke(g, INK, 2.2); } else if (o) { oval(g, 1, 2, 6, 6.5, { f: '#7a2230', w: 2, amp: 0.4 }); g.beginPath(); g.ellipse(1, 5, 3.6, 2.6, 0, 0, 7); fill(g, '#e8659b'); } else { curve(g, [-9, -2, -4, 4, 3, 4.5, 9, -3], 3, 0.3); stroke(g, INK, 2.3); } }
  else if (k === 'dientes') { const o = m.act || m.down ? 5 : 0; rect(g, -10, -4, 20, 8 + o, { f: '#ffffff', w: 2, amp: 0.4 }); for (const q of [-5, 0, 5]) { g.beginPath(); g.moveTo(q, -4); g.lineTo(q, 4 + o); stroke(g, INK, 1.3); } g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); stroke(g, INK, 1.3); }
  else if (k === 'gorro') { poly(g, [-18, 4, -10, -6, 0, -20, 10, -6, 18, 4], { f: '#ffffff', w: 2, amp: 0.5 }); line(g, 0, -20, -1, 3, { w: 1.3, c: PEN }); line(g, -10, -4, 10, -4, { w: 1.3, c: PEN }); }
  else if (k === 'cuernos') { for (const q of [-1, 1]) { curve(g, [q * 6, 4, q * 13, -4, q * 12, -16, q * 20, -6, q * 15, 6], q + 3, 0.4, true); fill(g, PAPER); fill(g, wax('#8a5a34')); stroke(g, INK, 1.9); } }
  g.restore();
}

// Miniatura estática centrada en un lienzo
export function thumb(cv, d, { pad = 12, face = 1, t = 1 } = {}) {
  const r = rigOf(d), dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || cv.width, h = cv.clientHeight || cv.height; cv.width = w * dpr; cv.height = h * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr); fit(g, r, 0, 0, w, h, pad, face, t);
}
export function fit(g, r, X, Y, w, h, pad = 12, face = 1, t = 1, extra = {}) {
  const wide = r.rad * 2 + (r.arms.length ? 40 : 14), tall = r.bottom - r.top + r.clear + 24, s = Math.min((w - pad * 2) / wide, (h - pad * 2) / tall, 2.4); g.save(); g.translate(X + w / 2 - (r.arms.length ? 12 * s * face : 0), Y + h - pad - (r.bottom + r.clear) * s); g.scale(s, s); const q = still(r, 0, 0, face); Object.assign(q, extra); drawCritter(g, q, { t, ground: (x, y, m) => ({ y: r.bottom + r.clear }) }); g.restore();
}
