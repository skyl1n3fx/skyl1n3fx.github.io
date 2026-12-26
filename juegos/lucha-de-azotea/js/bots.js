// Rivales controlados por la máquina. Miran el mundo y devuelven las mismas teclas que mandaría una persona.
import { B, ST, ATK, FIGHTERS } from './data.js';
import { playing, platAt } from './sim.js';

export const newBrain = (skill, rnd = Math.random) => ({ skill, rnd, wait: 0, move: 0, down: 0, tap: 0, tapT: 0, gap: 0, target: -1, retarget: 0, think: 0, chg: 0, saved: 0, mood: 0 });

function support(w, x, y) { // ¿hay algo donde caer debajo de este punto?
  for (const b of w.stage.solids) if (x > b.x - 4 && x < b.x + b.w + 4 && y <= b.y + 6) return true;
  for (const p of w.stage.plats) { const q = platAt(p, w.tick); if (x > q.x && x < q.x + q.w && y <= q.y + 4) return true; }
  for (const r of w.stage.hropes) if (x > r.x1 && x < r.x2 && y <= r.y) return true;
  return false;
}

export function think(w, f, b) {
  if (f.st === ST.DEAD || f.st === ST.OUT) return 0;
  const r = b.rnd, S = b.skill; let out = 0;
  if (b.gap > 0) b.gap--;
  const tap = (bits, n = 3) => { if (b.gap <= 0) { b.tap = bits; b.tapT = n; b.gap = n + 2; } };
  const flush = () => { if (b.tapT > 0) { b.tapT--; out |= b.tap; } return out; };
  if (f.st === ST.RESP) { if (f.t > 40 && r() < 0.03) tap(B.J); return flush(); }
  if (f.st === ST.HELD) { if (r() < 0.05 + S * 0.16) tap(r() < 0.5 ? B.L : B.R, 1); return flush(); }

  // Volver a la azotea: lo primero, siempre
  const home = w.stage.solids.reduce((a, s) => { const d = Math.max(s.x - f.x, f.x - s.x - s.w, 0); return d < a.d ? { d, s } : a; }, { d: 1e9 }).s;
  const safe = support(w, f.x, f.y);
  if (!f.gr && !safe && f.st !== ST.HURT) {
    const to = f.x < home.x + home.w / 2 ? 1 : -1, side = to > 0 ? B.R : B.L, gapX = to > 0 ? home.x - f.x : f.x - home.x - home.w; out |= side;
    if (b.saved > 0) b.saved--;
    if (f.st === ST.LEDGE) { if (f.t > 14 && r() < 0.12) tap(B.J, 8); return flush(); }
    if (f.st === ST.FREE && f.vy > 40 && b.saved <= 0 && (f.y > home.y - 30 || gapX > 260) && r() < 0.35 + S * 0.6) {
      if (f.dj > 0) { tap(B.J | side, 10); b.saved = 16; }
      else if (!f.cd && (f.k === 3 || f.k === 0 || f.k === 1) && f.y > home.y + 10) { tap(B.S | B.U | side, 4); b.saved = 24; }
      else if (f.ad && f.y > home.y + 30) { tap(B.E | B.U | side, 3); b.saved = 20; }
    }
    if (f.st === ST.SPEC && f.k === 0) out |= B.U;
    return flush();
  }
  if (f.st === ST.LEDGE) { if (f.t > 14 && r() < 0.12) tap(B.J, 8); return flush(); }
  if (f.st === ST.HURT) { if (f.gr && f.t > 12 && r() < S * 0.15) tap(B.E, 2); return flush() | (f.x > 0 ? B.L : B.R); }

  if (--b.retarget <= 0 || !w.f[b.target] || !playing(w.f[b.target])) {
    b.retarget = 60 + r() * 120; let best = 1e9; b.target = -1;
    for (const v of w.f) if (v !== f && playing(v)) { const d = Math.hypot(v.x - f.x, (v.y - f.y) * 1.4) - v.pct * 0.8 + r() * 260 + (v.inv > 60 ? 300 : 0); if (d < best) { best = d; b.target = v.id; } }
  }
  const v = w.f[b.target];
  // Leyendas: castigan al que queda vendido, con el golpe que toca según el daño y el lugar
  if (S > 1 && v && playing(v) && f.st === ST.FREE && f.gr && !v.inv && b.chg <= 0 && b.tapT <= 0 && !f.itk) {
    const d = v.x - f.x, h = v.y - f.y, sd = d > 0 ? B.R : B.L, open = v.st === ST.HURT || v.st === ST.ATK && v.t > (ATK[v.at].st + ATK[v.at].ac) || v.st === ST.GRAB || v.st === ST.SPEC;
    if (open && Math.abs(d) < 92 && h > -70 && h < 40 && r() < 0.3) { tap(B.H | (v.pct > 70 ? sd : r() < 0.5 ? B.U : sd), 2); return flush(); }
    if (v.st === ST.CHG && Math.abs(d) < 120 && r() < 0.12) { tap(B.E | sd, 2); return flush(); }
  }
  if (f.st === ST.HOLD) { if (f.t > 14 && r() < 0.12) { const d = f.x > 0 ? B.R : B.L; tap(B.G | (r() < 0.2 ? B.U : r() < 0.2 ? B.D : d), 2); } return flush(); }
  if (b.chg > 0) { b.chg--; const d = v ? v.x - f.x : 0; if (v && Math.abs(d) < 90 && b.chg > 4 && r() < 0.3) b.chg = 2; return b.chg ? B.H | (d > 0 ? B.R : B.L) : 0; }
  if (!v) { if (Math.abs(f.x - home.x - home.w / 2) > 120) out |= f.x > home.x + home.w / 2 ? B.L : B.R; return flush(); }

  let tx = v.x, ty = v.y, item = null;
  if (!f.itk) for (const it of w.items) { const d = Math.hypot(it.x - f.x, (it.y - f.y) * 1.5); if (!it.live && it.t > 60 && d < (it.k === 3 ? (f.pct > 35 ? 320 : 0) : 260) && support(w, it.x, it.y - 20) && Math.hypot(v.x - f.x, v.y - f.y) > 110) { item = it; tx = it.x; ty = it.y + 20; break; } }
  const dx = tx - f.x, dy = ty - f.y, ad = Math.abs(dx), side = dx > 0 ? B.R : B.L, away = dx > 0 ? B.L : B.R;

  // Esquivar un golpe que viene
  for (const o of w.f) if (o !== f && (o.st === ST.ATK && o.t < (ATK[o.at].st || 5) + 2 || o.st === ST.SPEC && o.t < 9) && Math.abs(o.x - f.x) < 130 && Math.abs(o.y - f.y) < 110 && (f.x - o.x) * o.fc > -20 && !f.dc && r() < S * 0.09) { tap(B.E | (r() < 0.5 ? side : r() < 0.5 ? away : 0), 2); return flush(); }

  if (--b.think <= 0) { b.think = 4 + (1 - S) * 16 * r(); b.mood = r(); b.move = ad > (item ? 14 : 58) ? Math.sign(dx) : b.mood < 0.14 ? -Math.sign(dx) : 0; if (v.inv > 40 && !item && ad < 200) b.move = -Math.sign(dx); }
  // No caminar al vacío sin motivo
  if (b.move && f.gr) { const nx = f.x + b.move * (34 + Math.abs(f.vx) * 0.16); if (!support(w, nx, f.y)) { const cross = support(w, f.x + b.move * 330, f.y) && (tx - f.x) * b.move > 150; if (cross) tap(B.J | (b.move > 0 ? B.R : B.L), 12); else b.move = 0; } }
  if (b.move) out |= b.move > 0 ? B.R : B.L;

  if (f.st === ST.FREE && b.tapT <= 0) {
    if (item && item.k !== 3 && ad < 50 && Math.abs(dy) < 90 && f.gr) { tap(B.G, 2); return flush(); }
    if (dy < -95 && ad < 260 && r() < 0.05 + S * 0.08 && (f.gr || f.dj > 0 && f.vy > 60)) tap(B.J | (b.move ? side : 0), 14);
    else if (dy > 90 && f.gr && f.pl >= 0 && r() < 0.1) tap(B.D, 2);
    else if (!item) {
      const rate = 0.05 + S * 0.16, near = ad < 86 && Math.abs(dy) < 70;
      if (f.itk && (near && r() < rate * 1.3)) tap(B.H | side, 2);
      else if (f.itk && ad > 170 && ad < 480 && Math.abs(dy) < 80 && r() < rate * 0.25) tap(B.G | side, 2);
      else if (near && r() < rate) {
        const q = r();
        if (!f.gr) tap(B.H | (dy > 40 ? B.D : side), 2);
        else if (v.pct > 75 && q < 0.35 * (0.4 + S) && v.st !== ST.FREE) { b.chg = 14 + r() * 30; return B.H | side; }
        else if (q < 0.34) tap(B.H, 2); else if (q < 0.58) tap(B.H | side, 2); else if (q < 0.68) tap(B.H | B.D, 2); else if (q < 0.78) tap(B.H | B.U, 2); else if (q < 0.93) tap(B.G | side, 2); else if (!f.cd) tap(B.S | side, 2);
      } else if (ad < 70 && dy < -60 && dy > -190 && r() < rate) tap(B.H | B.U, 2);
      else if (!f.gr && ad < 50 && dy > 40 && dy < 160 && safe && r() < rate * 0.7) tap(B.H | B.D, 2);
      else if (f.k === 1 && !f.cd && ad > 130 && ad < 560 && Math.abs(dy) < 60 && r() < rate * 0.35) tap(B.S | side, 2);
      else if (f.k === 0 && !f.cd && ad < 200 && Math.abs(dy) < 60 && r() < rate * 0.12) tap(B.S | side, 2);
      else if (f.k === 2 && !f.cd && ad < 130 && f.gr && r() < rate * 0.16 && Math.abs(f.x) < 420) tap(B.S, 2);
      else if (f.k === 3 && !f.cd && ad > 90 && ad < 260 && Math.abs(dy) < 60 && support(w, f.x + Math.sign(dx) * 270, f.y) && r() < rate * 0.2) tap(B.S | side, 2);
      else if (f.gr && ad > 120 && ad < 330 && r() < 0.008) tap(B.J | side, 9);
    }
  }
  return flush();
}
export const BOT_NAMES = ['Relámpago Pérez', 'Tía Suplex', 'El Garrafón', 'Muñeca de Trapo', 'Don Llave', 'Kid Tlapalería', 'La Comadre', 'Profe Candado', 'Mazapán', 'El Cobrador', 'Chela la Fuerte', 'Tuercas'];
