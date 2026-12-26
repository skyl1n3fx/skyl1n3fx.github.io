// Física compartida: el anfitrión la usa para mandar y el invitado para adelantarse. Sin DOM y sin azar.
import { TUNNEL, WAGONS, TICK } from './train.js';
export const B = { L: 1, R: 2, J: 4, D: 8, P: 16, H: 32 }, DIRS = 64; // bits de cada pulsación; por encima va la dirección del gancho
export const TALL = 62, LOW = 34, HALF = 15, REACH = 470, RUN = 430;
export const FIELDS = ['x', 'y', 'vx', 'vy', 'fc', 'gw', 'gp', 'co', 'jb', 'pb', 'sl', 'cr', 'dp', 'stun', 'inv', 'pt', 'pcd', 'hk', 'ha', 'hl', 'hh', 'hd', 'hcd', 'wet', 'zero', 'dead', 'para', 'n', 'val', 'bank'];
export const newRunner = (id, x, y = 0) => { const p = { id }; for (const f of FIELDS) p[f] = 0; p.x = x; p.y = y; p.fc = 1; p.gw = p.gp = p.ha = -1; return p; };
export const pack = p => FIELDS.map(f => Math.round(p[f] * 100) / 100);
export const unpack = (a, o = {}) => { for (let i = 0; i < FIELDS.length; i++) o[FIELDS[i]] = a[i]; return o; };
export const press = (o, dir = 0) => (o.l ? B.L : 0) | (o.r ? B.R : 0) | (o.j ? B.J : 0) | (o.d ? B.D : 0) | (o.p ? B.P : 0) | (o.h ? B.H : 0) | (((dir % DIRS) + DIRS) % DIRS) << 6;
export const dirOf = (dx, dy) => Math.round(Math.atan2(dy, dx) / (2 * Math.PI) * DIRS + DIRS) % DIRS;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), near = (v, to, by) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

export class World {
  constructor(train) {
    this.train = train; this.det = new Array(WAGONS).fill(-1); this.tailAt = 20 * 60; this.players = []; this.loot = []; this.events = [];
    const n = train.wagons.length; this.K = new Float64Array(n); this.K1 = new Float64Array(n); this.X = new Float64Array(n); this.Y = new Float64Array(n); this.X1 = new Float64Array(n); this.Y1 = new Float64Array(n); this.gone = new Uint8Array(n); this.at(-200);
  }
  get tail() { let i = 0; while (i < WAGONS && this.det[i] >= 0) i++; return i; }
  // Lo que se aleja un vagón suelto, en píxeles
  slip(i, t) { const d = i < WAGONS ? this.det[i] : -1; if (d < 0 || t <= d) return [0, 0]; const s = (t - d) / 60; return [-(70 * s + 330 * s * s), 42 * s * s * s]; }
  // Segundos que faltan para que el portal llegue a x; negativo dentro del túnel; 99 si no hay ninguno
  eta(x, t = this.tick) { let best = 99; for (const t0 of this.train.tunnels) { const e = (this.train.end + 500 - x) / TUNNEL.V + (t0 - t) / 60; if (e > -TUNNEL.dur && e < best) best = e; } return best; }
  // 1 desplegado, 0 plegado: todo lo alto se guarda antes de entrar al túnel
  fold(i, t) { const w = this.train.wagons[i], x = w.x + w.w / 2; let k = 1; for (const t0 of this.train.tunnels) { const e = (this.train.end + 500 - x) / TUNNEL.V + (t0 - t) / 60; if (e < 1 && e > -TUNNEL.dur - 0.9) k = Math.min(k, e > 0 ? clamp((e - 0.35) / 0.6, 0, 1) : clamp((-e - TUNNEL.dur - 0.25) / 0.6, 0, 1)); } return k * k * (3 - 2 * k); }
  at(t) {
    this.tick = t;
    for (let i = 0; i < this.K.length; i++) { const a = this.slip(i, t), b = this.slip(i, t - 1), x = this.train.wagons[i].x; this.X[i] = x + a[0]; this.Y[i] = a[1]; this.X1[i] = x + b[0]; this.Y1[i] = b[1]; this.K[i] = this.fold(i, t); this.K1[i] = this.fold(i, t - 1); this.gone[i] = a[1] > 200 ? 1 : 0; }
  }
  sway(p, t) { return p.amp ? p.amp * Math.sin(t / p.per * Math.PI * 2) : 0; }
  over(x, pad = 0) { for (let i = 0; i < this.X.length; i++) if (!this.gone[i] && x > this.X[i] - pad && x < this.X[i] + this.train.wagons[i].w + pad) return i; return -1; }
  // Mueve un cuerpo {x,y,vx,vy,gw,gp} con choques. Devuelve true si quedó apoyado.
  move(b, dx, dy, hw, h, thru) {
    if (b.gw >= 0) { const i = b.gw; dx += this.X[i] - this.X1[i]; dy += this.Y[i] - this.Y1[i]; const p = b.gp >= 0 && this.train.wagons[i].plats[b.gp]; if (p) dx += this.sway(p, this.tick) - this.sway(p, this.tick - 1); }
    const x0 = b.x, y0 = b.y; b.x += dx; b.wall = 0; b.gw = b.gp = -1; let ground = false; const lo = Math.min(x0, b.x) - 60, hi = Math.max(x0, b.x) + 60;
    for (let pass = 0; pass < 2; pass++) {
      if (pass) b.y += dy;
      for (let i = 0; i < this.X.length; i++) {
        const w = this.train.wagons[i]; if (this.gone[i] || this.X[i] > hi || this.X[i] + w.w < lo) continue; const X = this.X[i], Y = this.Y[i], k = this.K[i], Y1 = this.Y1[i], k1 = this.K1[i];
        for (const s of w.solids) {
          const top = Y - (s.top > 0 ? s.top * k : s.top), bot = Y - (s.bot > 0 ? s.bot * k : s.bot), l = X + s.x, r = l + s.w; if (s.top > 0 && k < 0.05) continue;
          if (!pass) { if (b.y > top + 16 && b.y - h < bot && b.x + hw > l && b.x - hw < r) { if (x0 <= l - hw + 24 && x0 < (l + r) / 2) { b.x = l - hw; b.wall = 1; } else if (x0 >= r + hw - 24) { b.x = r + hw; b.wall = -1; } } }
          else if (b.x + hw > l + 1 && b.x - hw < r - 1) {
            const t1 = Y1 - (s.top > 0 ? s.top * k1 : s.top), b1 = Y1 - (s.bot > 0 ? s.bot * k1 : s.bot);
            if (b.y >= top && y0 <= t1 + 17 && b.vy >= 0) { b.y = top; b.gw = i; b.gp = -1; ground = true; }
            else if (b.y - h < bot && y0 - h >= b1 - 12 && b.y > bot && b.vy < 0) { b.y = bot + h; b.vy = 0; }
          }
        }
        if (pass && k > 0.1 && b.vy >= 0 && !thru) for (let j = 0; j < w.plats.length; j++) {
          const p = w.plats[j], top = Y - p.h * k, t1 = Y1 - p.h * k1, l = X + p.x + this.sway(p, this.tick); if (b.x + hw * 0.6 > l && b.x - hw * 0.6 < l + p.w && b.y >= top && y0 <= t1 + 2) { b.y = top; b.gw = i; b.gp = j; ground = true; }
        }
      }
    }
    if (ground) b.vy = 0; if (b.wall) b.vx = 0;
    if (b.x > this.train.end - 70) { b.x = this.train.end - 70; b.vx = Math.min(0, b.vx); } return ground;
  }
  anchorAt(i) { const a = this.train.anchors[i]; return a && !this.gone[a.w] && this.K[a.w] > 0.6 ? [this.X[a.w] + a.x, this.Y[a.w] - a.h * this.K[a.w]] : null; }
  // La argolla que atraparía el gancho si se lanzara ahora
  aim(p, dir) {
    let best = -1, bs = 1e9; const a = dir / DIRS * Math.PI * 2, ax = Math.cos(a), ay = Math.sin(a), n = this.train.anchors.length;
    for (let i = 0; i < n; i++) { const q = this.anchorAt(i); if (!q) continue; const dx = q[0] - p.x, dy = q[1] - (p.y - 44), d = Math.hypot(dx, dy); if (d > REACH || d < 30 || dy > -30) continue; const c = (dx * ax + dy * ay) / d; if (c < 0.55) continue; const s = d * (1.9 - c); if (s < bs) { bs = s; best = i; } }
    return best;
  }
  ev(...e) { if (!this.mute) this.events.push(e); }

  // Un paso de un corredor con sus botones
  step(p, bits) {
    if (p.dead > 0) { p.dead--; return; }
    const was = p.pb, hit = b => (bits & b) && !(was & b), dir = bits >> 6; p.pb = bits & 63;
    for (const k of ['inv', 'pcd', 'hcd', 'dp', 'jb', 'co', 'pt']) if (p[k] > 0) p[k]--;
    const free = p.stun <= 0; if (!free) p.stun--; const mx = free ? ((bits & B.R) ? 1 : 0) - ((bits & B.L) ? 1 : 0) : 0, down = free && (bits & B.D) > 0;
    const i = this.over(p.x), W = i >= 0 ? this.train.wagons[i] : null, X = i >= 0 ? this.X[i] : 0, Y = i >= 0 ? this.Y[i] : 0, k = i >= 0 ? this.K[i] : 1; let grounded = p.gw >= 0;
    if (mx && p.pt <= 0 && p.sl <= 0) p.fc = mx;
    if (hit(B.J) && free) p.jb = 8;
    // Terreno: agua, gravedad cero, chorro de vapor
    const wet = W?.water && p.x > X + W.water.x - 6 && p.x < X + W.water.x + W.water.w + 6 && p.y > Y - W.water.h + 4 && p.y < Y + 185 ? 1 : 0; if (wet !== p.wet) { this.ev('splash', p.id, wet); p.wet = wet; if (wet && p.vy > 0) p.vy *= 0.45; }
    p.zero = W?.zero && k > 0.5 && p.x > X + W.zero.x && p.x < X + W.zero.x + W.zero.w && p.y < Y - 4 && p.y > Y - W.zero.h ? 1 : 0;
    const steam = W?.up && k > 0.5 && p.x > X + W.up.x - 20 && p.x < X + W.up.x + W.up.w + 20 && p.y > Y - W.up.h && p.y < Y - 60;
    // Marcha
    if (free && down && grounded && !(was & B.D) && Math.abs(p.vx) > 230 && p.sl <= 0 && !wet) { p.sl = 30; p.vx = Math.sign(p.vx) * Math.max(590, Math.abs(p.vx)); this.ev('slide', p.id); }
    if (p.sl > 0) { p.sl--; if (!grounded && p.sl < 20) p.sl = 0; }
    p.cr = p.sl > 0 || (down && grounded) || (!free && this.eta(p.x) < 0.1) ? 1 : 0;
    const load = 1 - Math.min(0.2, p.n * 0.02), top = (p.wet ? 270 : p.zero ? 360 : p.cr ? 170 : RUN) * load;
    if (p.sl > 0) p.vx = near(p.vx, 0, 5);
    else if (p.hk === 1) p.vx += mx * 15;
    else { const acc = !free ? (grounded ? 14 : 3) : grounded ? (mx ? 58 : 46) : p.zero ? 14 : p.wet ? 24 : mx ? 34 : 9; if (mx && Math.sign(p.vx) === mx && Math.abs(p.vx) > top) p.vx = near(p.vx, mx * top, grounded ? 12 : 3); else p.vx = near(p.vx, mx * top, acc); }
    // Salto
    if (grounded) { p.co = 7; p.para = 0; }
    if (p.jb > 0 && free) {
      if (down && grounded && p.gp >= 0) { p.dp = 12; p.jb = 0; p.co = 0; }
      else if (p.co > 0 || p.wet) { const surf = p.wet && p.y < Y + 74; p.vy = p.wet ? (surf ? -760 : -330) : -770; p.jb = p.co = 0; grounded = false; p.sl = 0; this.ev(p.wet && !surf ? 'swim' : 'jump', p.id); }
      else if (p.hk === 1) { this.drop(p, true); p.jb = 0; }
    }
    if (free && !(bits & B.J) && (was & B.J) && p.vy < -300 && !p.wet && p.hk !== 1 && p.vy > -790) p.vy *= 0.55;
    // Gravedad
    let g = 35.5; if (p.vy > 0) g = 39; if (down && !grounded) g = 58;
    if (p.zero) { p.vy = near(p.vy, 0, 3); g = 1.6; if (bits & B.J && free) g = -20; if (down) g = 20; p.vy = clamp(p.vy, -780, 340); if (p.vy < -330) p.vy += 12; } else if (p.wet) { g = 7; if (p.vy > 190) p.vy = near(p.vy, 190, 40); if (down) g = 20; if (p.vy < -340) p.vy += 4; }
    if (steam) { g = -52; if (p.vy < -760) g = 0; }
    p.vy = Math.min(p.vy + g, p.para ? 210 : 1080);
    // Empujón
    if (hit(B.P) && free && p.pcd <= 0 && p.hk !== 1) { p.pt = 13; p.pcd = 34; if (mx) p.fc = mx; p.vx = p.fc * Math.max(p.wet ? 330 : 560, Math.abs(p.vx)); if (!grounded) p.vy = Math.min(p.vy, -90); this.ev('push', p.id); }
    // Gancho
    if (hit(B.H) && free && p.hcd <= 0) {
      if (p.hk === 1) this.drop(p, true);
      else { const a = this.aim(p, dir); p.hd = dir; p.hh = 0; if (a >= 0) { const q = this.anchorAt(a); p.hk = 1; p.ha = a; p.hl = Math.hypot(q[0] - p.x, q[1] - p.y + 44); p.hcd = 8; this.ev('hook', p.id); } else { p.hk = 2; p.hl = 0; p.hcd = 42; this.ev('throw', p.id); } }
    }
    if (p.hk === 2) { p.hl = ++p.hh < 11 ? p.hl + 40 : p.hl - 52; if (p.hh > 10 && p.hl <= 0) { p.hk = 0; p.hl = 0; } }
    let dx = p.vx * TICK, dy = p.vy * TICK;
    if (p.hk === 1) {
      const q = this.anchorAt(p.ha); if (!q || !free) this.drop(p, false);
      else {
        p.hh++; if (p.hl > 168) p.hl = Math.max(168, p.hl - 11); const tx = p.x + dx - q[0], ty = p.y + dy - 44 - q[1], d = Math.hypot(tx, ty) || 1, nx = tx / d, ny = ty / d;
        if (d > p.hl) { dx = q[0] + nx * p.hl - p.x; dy = q[1] + ny * p.hl + 44 - p.y; const vr = p.vx * nx + p.vy * ny; if (vr > 0) { p.vx -= nx * vr; p.vy -= ny * vr; } }
        if (p.hh > 9 && !(bits & B.H) && was & B.H) this.drop(p, true); // si lo mantenía apretado, soltar es soltarse
        else if (p.hh > 14 && Math.abs(nx) > 0.72 && Math.sign(p.vx) === Math.sign(nx) && !(bits & B.H)) this.drop(p, true); // un toque basta: se suelta solo al final del vaivén
      }
    }
    const fall = p.vy, pre = grounded; dy = clamp(dy, -30, 30); dx = clamp(dx, -30, 30); grounded = this.move(p, dx, dy, HALF, p.cr ? LOW : TALL, p.dp > 0);
    if (grounded && !pre && fall > 260) this.ev('land', p.id, Math.round(fall));
    // Trampas del vagón
    if (W && k > 0.5) {
      if (grounded) for (const b of W.belts) if (p.x > X + b.x && p.x < X + b.x + b.w && p.gp < 0) p.x += b.v * TICK;
      for (const s of W.springs) if (p.vy >= 0 && p.x > X + s.x - 6 && p.x < X + s.x + s.w + 6 && p.y > Y - s.h * k && p.y < Y + 6) { p.vy = -s.v; p.y = Y - s.h * k; p.gw = p.gp = -1; p.co = 0; p.sl = 0; this.ev('spring', p.id, W.i); }
      if (p.inv <= 0) for (const f of W.flames) if (this.lit(f) > 0 && p.x > X + f.x - 4 && p.x < X + f.x + f.w + 4 && p.y > Y - f.h && p.y < Y + 6) { p.vy = -640; p.vx = -p.fc * 230; p.stun = 20; p.inv = 80; p.gw = p.gp = -1; this.ev('burn', p.id); }
    }
    const e = this.eta(p.x); if (e < 0 && p.inv <= 0 && p.y - (p.cr ? LOW : TALL) < -TUNNEL.ceil && p.y > -900) { p.vx = -760; p.vy = 160; p.stun = 44; p.inv = 170; p.hk = 0; p.sl = 0; this.ev('bonk', p.id); }
    if (p.y > 230) p.hk = p.hk === 1 ? 1 : 0;
  }
  lit(f, t = this.tick) { const q = (((t + f.ph) % f.per) + f.per) % f.per; return q < f.on ? 1 : q > f.per - 36 ? -1 : 0; } // 1 llama, -1 a punto
  drop(p, boost) { p.hk = 0; p.ha = -1; p.hl = 0; p.hcd = 14; if (boost) { p.vx = clamp(p.vx * 1.18 + p.fc * 60, -900, 900); p.vy = Math.min(p.vy - 250, -430); this.ev('fling', p.id); } }

  // Carga suelta: cae, rueda un poco y se queda
  stepLoot(l) {
    if (l.fl) { const i = this.over(l.x); if (l.w === undefined) l.w = i; if (l.w >= 0 && this.det[l.w] >= 0) { l.x += this.X[l.w] - this.X1[l.w]; l.y += this.Y[l.w] - this.Y1[l.w]; } return; }
    if (l.rest && this.det[l.gw] === undefined | this.det[l.gw] < 0 && this.K[l.gw] === this.K1[l.gw]) return; if (l.gw === undefined) l.gw = l.gp = -1;
    l.vy = Math.min(l.vy + 30, 800); const v = l.vy, g = this.move(l, l.vx * TICK, l.vy * TICK, 10, 20, false); if (g) { if (v > 260) { l.vy = -v * 0.35; l.gw = -1; } l.vx *= 0.8; } l.rest = g && Math.abs(l.vx) < 4 && v < 260 && !(l.gp >= 0 && this.train.wagons[l.gw].plats[l.gp].amp); if (l.wall) l.vx = -l.vx * 0.5;
  }
  // El suelo más alto por debajo de un punto, o null si solo hay vacío
  floor(x, y, hw = 6) {
    let best = null; for (let i = 0; i < this.X.length; i++) { const w = this.train.wagons[i]; if (this.gone[i] || x < this.X[i] - hw || x > this.X[i] + w.w + hw) continue; const k = this.K[i]; for (const s of w.solids) { const t = this.Y[i] - (s.top > 0 ? s.top * k : s.top); if (x > this.X[i] + s.x - hw && x < this.X[i] + s.x + s.w + hw && t >= y - 4 && (best === null || t < best)) best = t; } for (const p of w.plats) { const t = this.Y[i] - p.h * k, l = this.X[i] + p.x + this.sway(p, this.tick); if (x > l - hw && x < l + p.w + hw && t >= y - 4 && (best === null || t < best)) best = t; } } return best;
  }
}
