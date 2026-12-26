// Dibujo de cada cuadro: mural de fondo, islotes rivales, torre propia y todo lo que vuela.
import { Stamps, paintSky, paintCloud, PAD, INK, GLAZE, COBALT, TEAM } from './art.js';
import { KINDS, F, SCAFFOLD, BIRD, PIECES, BIG } from './pieces.js';
import { SPAWN } from './tower.js';
import { Fx } from './fx.js';
import { HOLD } from './match.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k);
const DISPLAY = 'Berkshire, serif', TEXT = 'Alegreya, sans-serif';

export class View {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d', { alpha: false }); this.fx = new Fx(); this.vis = new Map(); this.cam = { y: 0 }; this.shake = 0; this.pr = 1; this.hits = []; this.streaks = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), v: 0.5 + Math.random(), l: 0.5 + Math.random() })); this.clouds = []; this.mainX = 0.5; this.lift = 0; }

  resize(w, h, pr) {
    const first = this.w !== w || this.h !== h; this.w = w; this.h = h; this.pr = pr; this.cv.width = Math.round(w * pr); this.cv.height = Math.round(h * pr);
    if (first) { const q = Math.min(1.25, Math.max(1, pr)); this.sky = paintSky(Math.ceil(w * q), Math.ceil(h * 1.12 * q), q); if (!this.clouds.length) this.clouds = [3, 8, 14].map((s, i) => ({ c: paintCloud(420, s, 1), x: i * 0.41, y: [0.16, 0.34, 0.74][i], v: [0.006, 0.01, 0.014][i], s: [0.26, 0.2, 0.34][i] })); }
    this.tall = w / h < 0.85; this.low = !this.tall && h < 480; this.layout();
    document.documentElement.style.setProperty('--S', this.S + 'px'); document.documentElement.style.setProperty('--strip', this.slots[0].y + 25 + 'px'); const u = Math.min(130, Math.round(this.S * pr)); if (!this.big || Math.abs(this.big.u - u) > u * 0.12) this.big = new Stamps(u); const v = Math.max(8, Math.round(this.s * pr)); if (!this.mini || Math.abs(this.mini.u - v) > v * 0.12) this.mini = new Stamps(v);
  }
  layout() {
    const { w, h } = this;
    if (this.tall) { this.S = Math.min(w / 11.2, h / 20); this.s = Math.min(w / 5 / 6.6, h * 0.2 / 17); this.base = h * 0.85; this.slots = [0, 1, 2, 3, 4].map(i => ({ x: (i + 0.5) * w / 5, y: 62 + this.s * 17.2 + 6 })); }
    else { this.S = h / (this.low ? 15 : 16); this.base = h * (this.low ? 0.9 : 0.86); const side = w / 2 - this.S * 6.2; this.s = Math.min(h * 0.56 / 18, side / 3 / 5.7, (w * 0.3) / 3 / 5.7); const c = this.s * 6.1; this.slots = [{ x: w - c * 0.56, y: h * 0.77 }, { x: c * 0.56, y: h * 0.77 }, { x: w - c * 1.56, y: h * 0.7 }, { x: c * 1.56, y: h * 0.7 }, { x: w - c * 2.56, y: h * 0.77 }]; }
  }
  warm() { // estampas listas antes de que hagan falta, unas pocas por cuadro
    const n = this.warmed = (this.warmed || 0) + 1; if (n < PIECES * 3) { this.big.piece(n % PIECES, Math.floor(n / PIECES), 0); this.mini.piece(n % PIECES, Math.floor(n / PIECES), 0); }
  }
  frame(id, x, base, S, camY, main) { const t = this.t; return { id, S, w: this.w, h: this.h, main, X: (u, y) => x + (u + Math.sin(t * 0.8 + id) * 0.0005 * Math.max(0, y) ** 2) * S, Y: y => base - (y - camY) * S, stamps: main ? this.big : this.mini }; }
  state(pid, b) { const k = pid * 1000 + b.id; let s = this.vis.get(k); if (!s) { s = { born: this.t, sq: 0, seen: 0, folk: null, mood: 0 }; this.vis.set(k, s); } s.seen = this.t; return s; }
  bump(pid, b, v) { this.state(pid, b).sq = Math.min(1, 0.3 + v * 0.08); }
  reset() { this.vis.clear(); this.fx.clear(); }

  // o: { mir, T, mode, main, dt, t, aim, showAim, calm }
  draw(o) {
    const { g, w, h } = this, { mir, T, dt } = o; this.t = o.t; this.o = o; this.fx.update(dt); if (this.vis.size > 700) for (const [k, s] of this.vis) if (this.t - s.seen > 3) this.vis.delete(k);
    const M = mir.M, me = mir.id, mainP = mir.players.get(o.main) || mir.players.values().next().value; if (!mainP) return;
    const bodies = p => p.id === me && T ? [...T.bodies.values()] : [...p.b.values()], mb = bodies(mainP); let top = 0; for (const b of mb) if (!(b.fl & F.act) && b.kind !== BIRD && b.kind < PIECES) top = Math.max(top, this.topOf(b));
    // La cámara sube con la torre; al empezar baja desde la meta para enseñarla
    let goal = Math.max(0, top - (this.tall ? 4.4 : this.low ? 3.4 : 3.6)); if (mir.phase === 'end' || mir.phase === 'final' || o.mode === 'menu') goal = Math.max(0, top - (o.mode === 'menu' ? (this.tall ? 5.5 : 6.5) : 7)); if (mir.phase === 'ready' && o.mode === 'game' && M.goal) { const k = ease(clamp((o.introT - 0.7) / 2, 0, 1)); goal = (M.goal - 6) * (1 - k); this.cam.y += (goal - this.cam.y) * Math.min(1, dt * 7); } else this.cam.y += (goal - this.cam.y) * Math.min(1, dt * 2.6);
    const party = this.tall && o.mode === 'game' && (mir.phase === 'end' || mir.phase === 'final'); this.lift += ((party ? 1 : this.tall && o.mode === 'menu' ? 0.56 : 0) - this.lift) * Math.min(1, dt * 4);
    this.shake = Math.max(0, this.shake - dt * 2.4); const j = this.shake ** 2 * 11, jx = Math.sin(this.t * 71) * j, jy = Math.cos(this.t * 83) * j, mx = w * (this.mainX += ((this.tall ? 0.5 : o.mode === 'menu' ? 0.72 : mir.phase === 'end' || mir.phase === 'final' ? (this.low ? 0.72 : 0.56) : 0.5) - this.mainX) * (dt > 0.09 || !this.set ? 1 : Math.min(1, dt * 5))); this.set = true;
    g.setTransform(this.pr, 0, 0, this.pr, 0, 0); const sh = h * 0.12, off = clamp(this.cam.y / 18, 0, 1); g.drawImage(this.sky, 0, -sh + sh * off, w, h * 1.12);
    for (const c of this.clouds) { c.x = (c.x + c.v * dt * (T?.wind > 0 ? 7 : 1)) % 1.4; const cw = Math.max(w, h) * c.s; g.globalAlpha = 0.9; g.drawImage(c.c, c.x * w * 1.0 - cw * 0.5 - w * 0.12, c.y * h + this.cam.y * 6 * c.s * 4, cw, cw / 2); } g.globalAlpha = 1;
    // Rivales
    const others = [...mir.players.values()].filter(p => p !== mainP).sort((a, b) => a.c - b.c); this.hits.length = 0;
    const rivals = () => {
    if (this.tall && o.mode === 'game') { const y = this.slots[0].y + 25; g.fillStyle = 'rgba(226,235,232,.9)'; g.fillRect(0, 0, w, y); g.strokeStyle = 'rgba(28,54,114,.35)'; g.lineWidth = 1.5; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); g.setLineDash([]); }
    if (!(this.tall && o.mode === 'menu')) others.forEach((p, i) => { const s = this.slots[i]; if (!s || (o.mode === 'menu' && s.x < w * 0.52)) return; const f = this.frame(p.id, s.x, s.y + Math.sin(this.t * 0.7 + i * 2) * 2, this.s, 0, false); this.hits.push({ id: p.id, x: s.x, y: s.y, r: this.s * 3.2, h: this.s * 17 }); this.tower(f, p, bodies(p), o); this.label(f, p, s, o); });
    };
    if (!this.tall) rivals();
    this.wind(o, mir, 0);
    // Torre principal
    const f = this.frame(mainP.id, mx + jx, this.base * (1 - 0.63 * this.lift) + jy, this.S, this.cam.y, true); this.main = f; if (o.mode === 'game' && M.goal) this.cloud(f, M.goal, mainP.hold); this.tower(f, mainP, mb, o, top); if (o.mode === 'game' && M.line && mir.phase !== 'final') this.rope(f, M.line, top > M.line);
    if (T && mainP.id === me && o.mode === 'game' && mir.phase !== 'final') { this.next(f, T, mir); if (mir.phase === 'play' && top > 0.5 && M.goal) this.mark(f, top); }
    if (this.tall && !party) rivals(); this.wind(o, mir, 1); this.bubble(f, mb); this.pops(f);
    const fog = g.createLinearGradient(0, h * 0.93, 0, h); fog.addColorStop(0, 'rgba(253,247,235,0)'); fog.addColorStop(1, 'rgba(253,247,235,.85)'); g.fillStyle = fog; g.fillRect(0, h * 0.93, w, h * 0.07);
  }
  topOf(b) { if (b.y1 !== undefined) return b.y1; const K = KINDS[b.kind], c = Math.cos(b.a), s = Math.sin(b.a); let m = -99; for (const p of K.loc) for (let i = 0; i < p.length; i += 2) m = Math.max(m, s * p[i] + c * p[i + 1]); return b.y + m * b.s; }

  tower(f, p, bodies, o, top) {
    const { g } = this, S = f.S, st = f.stamps, isl = st.islet(p.c), iw = 7.4 * S, X = f.X(0, 0), Y = f.Y(0); if (Y < this.h + 40 || !f.main) g.drawImage(isl, X - iw / 2, Y - 3 * S, iw, iw);
    if (!f.main && o.mode === 'game' && o.mir.phase !== 'final') { const M = o.mir.M, y = M.goal || M.line; if (y) { g.strokeStyle = M.goal ? "#e29a2d" : '#c4503a'; g.lineWidth = Math.max(1.5, S * 0.14); g.setLineDash([S * 0.5, S * 0.35]); g.beginPath(); g.moveTo(X - 2.7 * S, f.Y(y)); g.lineTo(X + 2.7 * S, f.Y(y)); g.stroke(); g.setLineDash([]); if (M.goal) { const c = st.cloudGoal(); g.drawImage(c, X - 2.6 * S, f.Y(y) - 1.0 * S, 5.2 * S, 1.36 * S); } } }
    const act = bodies.find(b => b.fl & F.act);
    if (act && f.main && p.id === o.mir.id) { // sombra guía: dónde caerá
      let x0 = 9, x1 = -9; const c = Math.cos(act.a), s = Math.sin(act.a); for (const q of KINDS[act.kind].loc) for (let i = 0; i < q.length; i += 2) { const x = act.x + (c * q[i] - s * q[i + 1]) * act.s; x0 = Math.min(x0, x); x1 = Math.max(x1, x); } const a = f.X(x0, act.y), b = f.X(x1, act.y), y = f.Y(act.y), l = g.createLinearGradient(0, y, 0, y + 9 * S); l.addColorStop(0, 'rgba(255,255,255,.5)'); l.addColorStop(1, 'rgba(255,255,255,.1)'); g.fillStyle = l; g.fillRect(a, y, b - a, this.h - y); g.strokeStyle = 'rgba(28,54,114,.35)'; g.lineWidth = 1.3; g.setLineDash([3, 6]); g.beginPath(); g.moveTo(a, y); g.lineTo(a, this.h); g.moveTo(b, y); g.lineTo(b, this.h); g.stroke(); g.setLineDash([]);
    }
    for (const b of bodies) if (b.kind === SCAFFOLD) { g.strokeStyle = '#8b5f33'; g.lineWidth = Math.max(1, S * 0.09); const yb = Math.min(this.h + 20, f.Y(-0.4)), y = f.Y(b.y); g.beginPath(); const xs = [-0.8, 0.8].map(d => f.X(b.x + d, b.y)); for (const x of xs) { g.moveTo(x, y); g.lineTo(x, yb); } for (let q = y, k = 0; q < yb - S; q += S * 1.6, k++) { g.moveTo(xs[k % 2], q); g.lineTo(xs[1 - k % 2], Math.min(yb, q + S * 1.6)); } g.stroke(); }
    const sorted = bodies.length > 1 ? bodies.slice().sort((a, b) => (a.kind === BIRD) - (b.kind === BIRD) || (a.fl & F.act) - (b.fl & F.act)) : bodies; for (const b of sorted) this.piece(f, p, b, o);
    this.fx.draw(g, f, st);
  }

  piece(f, p, b, o) {
    const { g } = this, S = f.S * b.s, K = KINDS[b.kind], y = f.Y(b.y), x = f.X(b.x, b.y); if (y < -4 * S || y > this.h + 4 * S) { if (!(b.fl & F.act)) return; }
    const s = this.state(p.id, b), st = f.stamps, c = st.piece(b.kind, b.id % 3, b.fl); if (b.fl & F.act) this.balloon(f, p, b, x, y);
    s.sq = Math.max(0, s.sq - o.dt * 3.4); const q = Math.sin(s.sq * 9) * s.sq * 0.09, grow = b.fl & F.act ? Math.min(1, (this.t - s.born) * 5 + 0.3) : 1;
    g.save(); g.translate(x, y); g.rotate(-b.a); g.scale((1 + q) * grow, (1 - q) * grow); if (b.kind === BIRD && (b.dir || 1) < 0) g.scale(-1, 1);
    const ox = (-K.cx - PAD) * S, oy = -(K.h + PAD - K.cy) * S; g.drawImage(c, ox, oy, (K.w + PAD * 2) * S, (K.h + PAD * 2) * S);
    if (b.kind === 9) { const h = this.t * 0.5 + b.id + b.a * 3, cx = (1 - K.cx) * S, cy = (K.cy - 1) * S; g.strokeStyle = INK; g.lineCap = 'round'; for (const [a, l, k] of [[h, 0.5, 0.07], [h / 12, 0.33, 0.1]]) { g.lineWidth = S * k; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * l * S, cy - Math.cos(a) * l * S); g.stroke(); } }
    if (b.kind === BIRD) { const a = Math.sin(this.t * 9) * 0.35 - 0.2; g.save(); g.translate(-0.12 * S, -0.05 * S); g.rotate(a); g.fillStyle = '#3f6fb4'; g.strokeStyle = INK; g.lineWidth = Math.max(1, S * 0.05); g.beginPath(); g.ellipse(-0.12 * S, 0, 0.38 * S, 0.2 * S, 0.25, 0, TAU); g.fill(); g.stroke(); g.restore(); }
    // Vecinos
    if (K.win.length && !(b.fl & F.act)) {
      s.folk ||= K.win.map((_, i) => ({ n: (b.id * 7 + i * 5 + p.c * 3) % 15, pop: 0, at: this.t + 0.5 + Math.random() * 2.5, stay: Math.random() < 0.75 }));
      const tilt = Math.abs(Math.sin(b.a / 2 * 1)) , px = s.x ?? b.x, py = s.y ?? b.y, v = Math.hypot(b.x - px, b.y - py) / Math.max(0.004, o.dt); s.x = b.x; s.y = b.y; s.fear = Math.max((s.fear || 0) - o.dt * 0.8, v > 1.2 ? 1.6 : 0, Math.abs(b.w || 0) > 0.8 ? 1.2 : 0); const mood = s.fear > 0 ? 2 : (this.t * 0.7 + b.id) % 3 < 0.09 ? 3 : (s.joy || 0) > this.t || (tilt < 0.1 && (b.id + Math.floor(this.t / 4)) % 4 === 0) ? 1 : 0;
      K.win.forEach(([wx, wy], i) => { const q = s.folk[i], up = s.fear > 0 || (this.t > q.at && (q.stay || (this.t + q.n) % 9 < 5)); q.pop += ((up ? 1 : 0) - q.pop) * Math.min(1, o.dt * 8); if (q.pop < 0.04) return; const im = st.person(q.n, mood), z = 0.58 * S, h = z * q.pop, k = q.pop, fl = Math.abs(b.a % TAU); g.save(); const X = (wx - K.cx) * S, Y = (K.cy - wy + 0.25) * S; if (fl > 2.4 && fl < 3.9) { g.translate(X, Y - 0.25 * S); g.rotate(Math.PI); g.translate(-X, -Y + 0.25 * S); } g.drawImage(im, 0, 0, im.width, im.height * k, X - z / 2, Y - h, z, h); g.restore(); });
    }
    g.restore();
    if (f.main || S > 12) { if (b.kind === 6 && !(b.fl & F.act) && Math.random() < o.dt * 1.6) { const a = b.a, r = (K.h - K.cy) * b.s; this.fx.add(p.id, 'smoke', b.x - Math.sin(a) * r, b.y + Math.cos(a) * r, { vx: 0.35, vy: 0.9, life: 2.2, size: 0.2 }); } if (b.fl & F.soap && Math.random() < o.dt * 1.2) this.fx.add(p.id, 'ring', b.x + Math.random() - 0.5, b.y + 0.4, { vy: 1, life: 0.9, size: 0.22, col: '#d9f4f6' }); }
  }
  balloon(f, p, b, x, y) {
    const { g } = this, S = f.S, K = KINDS[b.kind], r = Math.max(K.w, K.h) * 0.5 * b.s, sw = Math.sin(this.t * 1.8 + p.id) * 0.12 * S, by = y - (r + 0.75) * S, n = b.s > 1 ? 2 : 1; g.strokeStyle = INK; g.lineWidth = Math.max(0.8, S * 0.028); g.beginPath(); const c = Math.cos(b.a), s = Math.sin(b.a), hw = Math.min(K.w, 2.4) * 0.38 * b.s;
    if (!b.cut) for (const d of [-1, 1]) { g.moveTo(x + sw, by); g.lineTo(x + d * hw * S * Math.max(0.35, Math.abs(c)), y - 0.18 * S); } g.stroke(); if (b.cut) return;
    for (let i = 0; i < n; i++) { const k = 1 + 0.02 * Math.sin(this.t * 3), w = 1.7 * S * k, h = 2.1 * S * k, d = n > 1 ? (i - 0.5) * 1.1 * S : 0; g.save(); g.translate(x + sw + d, by); g.rotate(sw / S * 0.6 + (n > 1 ? (i - 0.5) * 0.35 : 0)); g.drawImage(f.stamps.balloon(p.c), -w / 2, -h, w, h); g.restore(); }
  }
  label(f, p, s, o) {
    const { g } = this, M = o.mir.M, y = s.y + (this.tall ? 17 : this.s * 4.1 + 12), px = this.tall ? 12.5 : this.low ? 12 : 15; if (o.mode !== 'game') return; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    let name = p.name; g.font = `800 ${px}px ${TEXT}`; const wide = this.tall ? this.w / 5 - 6 : this.s * 5.9; while (name.length > 3 && g.measureText(name).width > wide) name = name.slice(0, -2) + '…'; this.ink(name, s.x, y, p.out ? '#7c86a0' : INK, 3.5);
    const val = p.out && !M.line ? 'fuera' : M.goal ? p.h.toFixed(1).replace('.', ',') + ' m' : M.k === 'recreo' ? '' : p.placed + (M.pieces ? ' de ' + M.pieces : p.placed === 1 ? ' pieza' : ' piezas'); if (o.mir.phase !== 'final' && !this.tall && val) { g.font = `500 ${px - 1}px ${TEXT}`; this.ink(val, s.x, y + px, p.out ? '#8d5a4c' : COBALT, 3); } else if (this.tall && val && o.mir.phase !== 'final') { g.font = `800 11px ${TEXT}`; this.ink(val, s.x, 60, COBALT, 3); }
    if (M.lives && !p.out && o.mir.phase === 'play') for (let i = 0; i < M.lives; i++) { g.fillStyle = i < M.lives - p.lost ? '#d8553c' : 'rgba(28,54,114,.22)'; g.beginPath(); g.arc(s.x + (i - (M.lives - 1) / 2) * 8, f.Y(-0.95), 2.8, 0, TAU); g.fill(); }
    if (o.showAim === p.id) { const Y = f.Y(Math.max(3, p.h + 1.6)) + Math.sin(this.t * 6) * 3; g.fillStyle = '#c4503a'; g.strokeStyle = GLAZE; g.lineWidth = 2.5; g.beginPath(); g.moveTo(s.x, Y + 13); g.lineTo(s.x - 10, Y - 3); g.lineTo(s.x + 10, Y - 3); g.closePath(); g.stroke(); g.fill(); }
    const b = this.fx.talk.get(p.id); if (b && b.id === -1) this.balloonText(b, s.x, f.Y(Math.max(1.5, p.h + 0.8)), 13);
  }
  ink(t, x, y, col, lw = 4) { const { g } = this; g.lineJoin = 'round'; g.strokeStyle = 'rgba(253,249,239,.92)'; g.lineWidth = lw; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }

  cloud(f, y, hold) {
    const { g } = this, S = f.S, Y = f.Y(y), c = f.stamps.cloudGoal(), k = hold > 0 ? 1 + Math.sin(this.t * 14) * 0.012 : 1, w = 13 * S * k, x = f.X(0, 0); if (Y < -4 * S || Y > this.h + S) return;
    if (hold > 0) { g.globalAlpha = 0.5; g.fillStyle = '#ffe9a8'; g.beginPath(); g.ellipse(x, Y - S * 0.6, w * 0.52, S * 2.2, 0, 0, TAU); g.fill(); g.globalAlpha = 1; } g.globalAlpha = 0.96; g.drawImage(c, x - w / 2 + Math.sin(this.t * 0.4) * 0.15 * S, Y - 2.75 * S * k, w, 3.4 * S * k); g.globalAlpha = 1;
    g.strokeStyle = '#e29a2d'; g.lineWidth = Math.max(2, S * 0.07); g.setLineDash([S * 0.35, S * 0.22]); g.beginPath(); g.moveTo(x - 6 * S, Y); g.lineTo(x + 6 * S, Y); g.stroke(); g.setLineDash([]); g.font = `${Math.round(S * 0.72)}px ${DISPLAY}`; g.textAlign = 'left'; g.textBaseline = 'middle'; this.ink(y + ' m', Math.max(8, x - 5.9 * S), Y - S * 0.55, '#a9682c');
    if (hold > 0) { const r = S * 0.95, q = clamp(hold / HOLD, 0, 1), cy = Y - S * 1.9; g.lineWidth = S * 0.3; g.strokeStyle = 'rgba(28,54,114,.18)'; g.beginPath(); g.arc(x + 4.7 * S, cy, r, 0, TAU); g.stroke(); g.strokeStyle = '#e29a2d'; g.beginPath(); g.arc(x + 4.7 * S, cy, r, -Math.PI / 2, -Math.PI / 2 + q * TAU); g.stroke(); }
  }
  rope(f, y, bad) { // la cuerda de tender que no se puede pasar
    const { g } = this, S = f.S, Y = f.Y(y), x = f.X(0, 0), a = x - 5.2 * S, b = x + 5.2 * S; g.strokeStyle = '#8b5f33'; g.lineWidth = S * 0.13; g.beginPath(); for (const q of [a, b]) { g.moveTo(q, Y - 0.35 * S); g.lineTo(q, Math.min(this.h, f.Y(-0.4) + S)); } g.stroke(); g.strokeStyle = bad ? '#d23c26' : '#c4503a'; g.lineWidth = Math.max(2, S * 0.075); g.beginPath(); g.moveTo(a, Y); g.lineTo(b, Y); g.stroke();
    const cl = ['#f8f5ec', '#e2673f', '#2c69b8', '#f8f5ec', '#e3a52b', '#3f8f78']; for (let i = 0; i < 6; i++) { const u = i < 3 ? a + (0.55 + i * 0.72) * S : b - (0.55 + (i - 3) * 0.72) * S, s = Math.sin(this.t * 2.2 + i) * 0.1; g.save(); g.translate(u, Y); g.transform(1, 0, s, 1, 0, 0); g.fillStyle = cl[i]; g.strokeStyle = INK; g.lineWidth = Math.max(1, S * 0.035); g.beginPath(); if (i % 3 === 0) { g.moveTo(-0.3 * S, 0); g.lineTo(0.3 * S, 0); g.lineTo(0.42 * S, 0.22 * S); g.lineTo(0.24 * S, 0.3 * S); g.lineTo(0.24 * S, 0.72 * S); g.lineTo(-0.24 * S, 0.72 * S); g.lineTo(-0.24 * S, 0.3 * S); g.lineTo(-0.42 * S, 0.22 * S); } else if (i % 3 === 1) { g.moveTo(-0.24 * S, 0); g.lineTo(0.24 * S, 0); g.lineTo(0.28 * S, 0.75 * S); g.lineTo(0.05 * S, 0.75 * S); g.lineTo(0, 0.3 * S); g.lineTo(-0.05 * S, 0.75 * S); g.lineTo(-0.28 * S, 0.75 * S); } else g.rect(-0.27 * S, 0, 0.54 * S, 0.6 * S); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  }
  mark(f, top) { const { g } = this, S = f.S, y = f.Y(top), x = f.X(0, top) - 4.6 * S; g.strokeStyle = 'rgba(28,54,114,.4)'; g.lineWidth = 1.5; g.setLineDash([2, 6]); g.beginPath(); g.moveTo(x + 1.3 * S, y); g.lineTo(x + 3 * S, y); g.stroke(); g.setLineDash([]); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${Math.round(Math.max(17, S * 0.55))}px ${DISPLAY}`; this.ink(top.toFixed(1).replace('.', ',') + ' m', x + 0.2 * S, y, COBALT); }
  next(f, T, mir) {
    const { g } = this, i = T.next, M = mir.M, me = mir.me; if (T.over || me?.out || mir.phase === 'end' || (M.pieces && i >= M.pieces)) return; const k = T.kindAt(i), K = KINDS[k], S = this.S * (this.tall ? 0.5 : 0.56), x = this.tall ? this.w - 2 * S - 4 : f.X(0, 0) + 5.05 * this.S, y = (this.tall ? this.slots[0].y + 50 : this.low ? 62 : 74) + 2.6 * S, sw = Math.sin(this.t * 1.3) * 0.05;
    g.save(); g.translate(x, y - 1 * S); g.rotate(sw); g.drawImage(this.big.balloon(mir.me?.c ?? 0), -0.55 * S, -1.6 * S, 1.1 * S, 1.36 * S); g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -0.24 * S); g.lineTo(-0.5 * S, 0.75 * S); g.moveTo(0, -0.24 * S); g.lineTo(0.5 * S, 0.75 * S); g.stroke(); const c = this.big.piece(k, i % 3, 0), z = K.h > 2.4 ? 0.8 : 1; g.drawImage(c, -(K.w / 2 + PAD) * S * z, (0.55 - PAD * z) * S, (K.w + 2 * PAD) * S * z, (K.h + 2 * PAD) * S * z); g.restore();
    g.font = `500 ${this.tall ? 13 : 15}px ${TEXT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; this.ink('Después', x, y - 2.75 * S + 2, INK, 3.5);
  }
  wind(o, mir, layer) {
    const { g, w, h } = this, me = mir.players.get(o.main), W = me && ((o.T && me.id === mir.id ? o.T.wind : me.wind) > 0), dir = W ? (me.id === mir.id && o.T ? o.T.windDir : me.dir) : 1, n = W ? 34 : 8; if (layer !== (W ? 1 : 0)) return; g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const s = this.streaks[i]; s.x += s.v * o.dt * (W ? 1.5 : 0.13) * dir; if (s.x > 1.35) { s.x = -0.3; s.y = Math.random(); } if (s.x < -0.35) { s.x = 1.3; s.y = Math.random(); } const x = s.x * w, y = s.y * h * 0.85 + 20, L = s.l * w * (W ? 0.17 : 0.12); g.globalAlpha = W ? 0.75 : 0.5; g.strokeStyle = i % 3 ? '#fffdf6' : '#8fb6dc'; g.lineWidth = (i % 3 ? 2.6 : 1.5) * (this.tall ? 0.8 : 1); g.beginPath(); g.moveTo(x - dir * L, y + Math.sin(this.t + i) * 7); g.bezierCurveTo(x - dir * L * 0.6, y - 14, x - dir * L * 0.3, y + 12, x, y); if (i % 2) g.bezierCurveTo(x + dir * 20, y - 7, x + dir * 17, y - 23, x + dir * 5, y - 19); g.stroke(); if (W && i % 4 === 0) { g.fillStyle = '#7da27a'; g.beginPath(); g.ellipse(x + dir * 40, y + 20 * Math.sin(this.t * 5 + i), 7, 3, this.t * 6 + i, 0, TAU); g.fill(); } }
    g.globalAlpha = 1;
    if (layer === 1 || !W) for (const s of this.hits) { const p = mir.players.get(s.id); if (p && p.wind > 0) { g.strokeStyle = '#fffdf6'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { const k = (this.t * 0.9 + i * 0.37) % 1, x = s.x + p.dir * (k * 2 - 1) * s.r * 1.2, y = s.y - (0.1 + i * 0.13) * s.h; g.globalAlpha = Math.sin(k * Math.PI); g.beginPath(); g.moveTo(x - p.dir * 22, y); g.quadraticCurveTo(x - p.dir * 10, y - 6, x, y); g.stroke(); } g.globalAlpha = 1; } }
  }
  pops(f) { const { g } = this; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const p of this.fx.pops) { const k = p.t, s = k < 0.14 ? 0.5 + k / 0.14 * 0.65 : k < 0.24 ? 1.15 - (k - 0.14) * 1.5 : 1, x = clamp(f.X(p.x, p.y), 90, this.w - 90), y = clamp(f.Y(p.y) - k * 26, 90, this.h - 60); g.globalAlpha = clamp((1.5 - k) * 3, 0, 1); g.save(); g.translate(x, y); g.rotate(-0.05); g.scale(s, s); g.font = `${Math.round((this.tall ? 25 : 31) * p.size)}px ${DISPLAY}`; this.ink(p.text, 0, 0, p.col, 7); g.restore(); } g.globalAlpha = 1; }
  bubble(f, bodies) { const b = this.fx.talk.get(f.id); if (!b) return; const o = b.id >= 0 && bodies.find(q => q.id === b.id); if (b.id >= 0 && !o) return; const x = o ? f.X(o.x, o.y) : f.X(-3.1, 1), y = o ? f.Y(this.topOf(o)) - 4 : f.Y(1.6); if (y > this.h || y < 40) return; this.balloonText(b, x, y, this.tall ? 14 : 16); }
  balloonText(b, x, y, px) {
    const { g } = this, k = Math.min(1, b.t * 7) * Math.min(1, (b.time - b.t) * 6), s = k < 1 ? k : 1; g.font = `800 ${px}px ${TEXT}`; const w = g.measureText(b.text).width / 2 + 12, h = px * 0.95; x = clamp(x, w + 6, this.w - w - 6); g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = GLAZE; g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-5, -10); g.lineTo(0, 0); g.lineTo(8, -10); g.bezierCurveTo(w * 0.8, -8, w + 5, -10, w, -10 - h); g.bezierCurveTo(w + 3, -12 - h * 2, w * 0.4, -10 - h * 2.05, 0, -11 - h * 2); g.bezierCurveTo(-w * 0.6, -9 - h * 2, -w - 6, -12 - h * 2, -w, -10 - h); g.bezierCurveTo(-w - 4, -8, -w * 0.5, -10, -5, -10); g.closePath(); g.fill(); g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, -10 - h); g.restore();
  }
  // Qué rival hay bajo el dedo, y a qué ladrillo corresponde una coordenada de pantalla
  rivalAt(x, y) { return this.hits.find(q => Math.abs(q.x - x) < q.r && y < q.y + 34 && y > q.y - q.h)?.id ?? null; }
  toWorld(x) { return this.main ? (x - this.main.X(0, 0)) / this.S : 0; }
}
export { SPAWN, BIG };
