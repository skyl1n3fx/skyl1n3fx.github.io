// Azoteas: cielo, ciudad, público y edificios. Lo fijo se imprime una vez en lienzos aparte.
import { STAGES } from './data.js';
import { platAt, TANK } from './sim.js';
import { INK, PAPER, RED, YEL, BLUE, TEAL, PINK, GREEN, ORANGE, mk, rngOf, halftone, dots, star, poster } from './print.js';
const { sin, cos, PI, min, max, abs, floor } = Math;

const LOOK = [
  { sky: '#1d5274', top: '#102c46', low: ORANGE, low2: YEL, far: '#123450', mid: '#0f2a42', crowd: ['#173e5c', '#2b6484', '#c98b3f'], wall: '#c24a30', wall2: '#8d2f22', lip: PAPER, win: YEL, moon: [.72, .27, .15] },
  { sky: '#1c7571', top: '#0c3b42', low: YEL, low2: PAPER, far: '#10504f', mid: '#0c3f42', crowd: ['#115250', '#2b8d83', '#d9a238'], wall: '#e0a02a', wall2: '#a8641c', lip: PAPER, win: '#fbe7a8', moon: [.2, .24, .1] },
  { sky: '#a5362c', top: '#4d1618', low: PINK, low2: YEL, far: '#6e2122', mid: '#561a1c', crowd: ['#6b2021', '#b04a3a', '#e0a83c'], wall: '#1f5f7c', wall2: '#153f57', lip: PAPER, win: YEL, moon: [.78, .2, .12] },
];

const Z = 1.4; // resolución de los edificios impresos
export class Scenery {
  constructor(si) {
    this.si = si; this.s = STAGES[si]; this.L = LOOK[si]; this.t = 0; this.cheer = 0; this.ropes = this.s.hropes.map(() => ({ v: 0, d: 0, x: .5 })); this.side = this.s.vropes.map(() => ({ v: 0, d: 0 })); this.works = []; this.tankHit = this.s.tanks.map(() => 0);
    this.bakeSky(); this.bakeCity(); this.bakeCrowd(); this.bakeBuildings(); this.bakeFlags();
  }
  bakeSky() {
    const c = this.skyC = mk(1440, 810), g = c.getContext('2d'), L = this.L; g.fillStyle = L.sky; g.fillRect(0, 0, 1440, 810);
    halftone(g, 0, 0, 1440, 520, 13, L.top, (x, y) => max(0, 1.05 - y / 480));
    const r = rngOf(7 + this.si); g.fillStyle = PAPER; for (let i = 0; i < 46; i++) { const s = 1.6 + r() * 4.6; star(g, r() * 1440, r() * 400, s, s > 4 ? 5 : 4, .4, r()); g.fill(); }
    halftone(g, 0, 330, 1440, 480, 13, L.low, (x, y) => max(0, (y - 360) / 330)); halftone(g, 6, 540, 1440, 270, 13, L.low2, (x, y) => max(0, (y - 590) / 420));
    const [mx, my, mr] = L.moon, X = mx * 1440, Y = my * 810, R = mr * 810; g.fillStyle = L.top; g.beginPath(); g.arc(X + 6, Y + 6, R, 0, 7); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(X, Y, R, 0, 7); g.clip(); halftone(g, X - R, Y - R, R * 2, R * 2, 9, YEL, (x, y) => max(0, ((x - X) * .6 + (y - Y) * .8) / R * .9 + .1)); g.restore();
  }
  bakeCity() {
    const W = 2600, H = 700, L = this.L, r = rngOf(31 + this.si * 5);
    this.cityC = [0, 1].map(n => { const c = mk(W, H), g = c.getContext('2d'); g.fillStyle = n ? L.mid : L.far; const col = g.fillStyle;
      for (let x = -40; x < W;) { const w = 70 + r() * 130, h = (n ? 170 : 260) + r() * (n ? 130 : 190), y = H - h; g.fillStyle = col; g.fillRect(x, y, w + 2, h);
        const q = r(); if (q < .22) { g.fillRect(x + w * .3, y - 34, 34, 34); g.beginPath(); g.ellipse(x + w * .3 + 17, y - 34, 18, 7, 0, 0, 7); g.fill(); } else if (q < .42) { g.fillRect(x + w * .5, y - 56, 4, 56); g.fillRect(x + w * .5 - 16, y - 48, 36, 3); g.fillRect(x + w * .5 - 11, y - 38, 26, 3); } else if (q < .54) { g.beginPath(); g.arc(x + w / 2, y, w * .36, PI, 0); g.fill(); g.fillRect(x + w / 2 - 2, y - w * .36 - 24, 4, 26); g.fillRect(x + w / 2 - 8, y - w * .36 - 17, 16, 4); } else if (q < .64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w / 2, y - 40); g.lineTo(x + w, y); g.fill(); }
        for (let wy = y + 20; wy < H - 20; wy += 34) for (let wx = x + 14; wx < x + w - 20; wx += 27) if (r() < (n ? .3 : .24)) { g.fillStyle = r() < .75 ? L.low2 : L.low; g.globalAlpha = n ? .75 : .5; g.fillRect(wx, wy, 11, 15); g.globalAlpha = 1; }
        x += w + (r() < .25 ? 10 + r() * 30 : 0); }
      return c; });
  }
  bakeCrowd() { // 9 personas distintas en dos posturas
    const [a, b, d] = this.L.crowd, S = 2; this.people = []; const r = rngOf(77);
    for (let i = 0; i < 9; i++) this.people.push([0, 1].map(up => { const c = mk(76 * S, 96 * S), g = c.getContext('2d'); g.scale(S, S); g.translate(38, 96); g.lineCap = 'round';
      g.strokeStyle = a; g.fillStyle = i % 3 === 1 ? b : a; const body = g.fillStyle; g.beginPath(); g.moveTo(-19, 0); g.quadraticCurveTo(-19, -31, 0, -33); g.quadraticCurveTo(19, -31, 19, 0); g.fill();
      g.strokeStyle = body; g.lineWidth = 8; g.beginPath(); if (up) { g.moveTo(-15, -22); g.lineTo(-24, -44); g.lineTo(-20, -66); g.moveTo(15, -22); g.lineTo(25, -42); g.lineTo(22, -68); } else if (i % 4 === 0) { g.moveTo(15, -20); g.lineTo(25, -30); g.lineTo(21, -47); } g.stroke();
      g.fillStyle = b; if (up) for (const [x, y] of [[-20, -68], [22, -70]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
      g.beginPath(); g.ellipse(0, -44, 11.5, 13, 0, 0, 7); g.fill();
      const k = i % 9; g.fillStyle = k % 2 ? d : a; if (k === 0) { g.beginPath(); g.ellipse(0, -53, 25, 5, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, -57, 10, 9, 0, 0, 7); g.fill(); } else if (k === 1) { g.beginPath(); g.ellipse(0, -46, 12.5, 14, 0, 0, 7); g.fill(); g.fillStyle = a; for (const x of [-5, 5]) { g.beginPath(); g.ellipse(x, -46, 3.4, 2.6, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(0, -37, 4, 2, 0, 0, 7); g.fill(); } else if (k === 2) { g.beginPath(); g.arc(0, -60, 6, 0, 7); g.arc(0, -49, 12, PI, 0); g.fill(); } else if (k === 3) { g.beginPath(); g.arc(0, -47, 12, PI, 0); g.fill(); g.fillRect(0, -49, 19, 3.4); } else if (k === 4) { g.beginPath(); g.arc(0, -48, 13, PI * .9, PI * .1); g.lineTo(13, -34); g.lineTo(8, -46); g.lineTo(-8, -46); g.lineTo(-13, -34); g.fill(); } else if (k === 5) { g.save(); g.translate(up ? 0 : 6, up ? -84 : -72); g.rotate(-.08); g.fillStyle = d; g.fillRect(-29, -10, 58, 21); g.fillStyle = a; g.font = '11.5px Holtwood'; g.textAlign = 'center'; g.fillText('¡DURO!', 0, 5); g.restore(); } else if (k === 7) { star(g, 0, -46, 15, 7, .75); g.fill(); g.fillStyle = b; g.beginPath(); g.arc(0, -43, 8, 0, 7); g.fill(); } else { g.beginPath(); g.arc(0, -49, 12, PI, 0); g.fill(); }
      g.fillStyle = dots(g, a, 5, 1.2); g.globalAlpha = .8; g.fillRect(-20, -14, 40, 14); return c; }));
    const u = this.under = mk(680, 560), q = u.getContext('2d'); q.fillStyle = this.L.mid; q.fillRect(0, 0, 680, 560); for (let y = 40; y < 420; y += 74) for (let x = 26; x < 660; x += 68) { const v = r(); q.fillStyle = v < .2 ? this.L.low2 : a; q.globalAlpha = v < .2 ? .55 : .8; q.fillRect(x, y, 30, 40); q.globalAlpha = 1; q.fillStyle = this.L.mid; q.fillRect(x + 13, y, 4, 40); } halftone(q, 0, 60, 680, 520, 14, INK, (x, y) => max(0, (y - 80) / 420));
    this.rows = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 40; i++) this.rows.push({ x: -1500 + i * 76 + (j & 1) * 38 + r() * 16, j, k: r() < .7 ? floor(r() * 5) : floor(r() * 9), ph: r() * 6, sp: .7 + r() * .8 });
  }
  bakeBuildings() {
    const s = this.s, L = this.L; this.bld = s.solids.map((b, n) => {
      const H = 640, pad = 34, c = mk((b.w + pad * 2) * Z, (H + 60) * Z), g = c.getContext('2d'); g.scale(Z, Z); g.translate(pad, 40); const w = b.w, r = rngOf(12 + n + this.si * 9);
      g.fillStyle = INK; g.fillRect(-4, 0, w + 8, H); g.fillStyle = L.wall; g.fillRect(0, 0, w, H);
      // ladrillos sueltos
      g.strokeStyle = L.wall2; g.lineWidth = 2.4; for (let i = 0; i < w / 14; i++) { const x = r() * (w - 50) + 8, y = 50 + r() * 520; g.strokeRect(floor(x / 26) * 26 + (floor(y / 13) & 1) * 13, floor(y / 13) * 13, 26, 13); }
      const facade = this.si; const win = (x, y, ww, hh, lit) => { g.fillStyle = INK; g.fillRect(x - 4, y - 4, ww + 8, hh + 8); g.fillStyle = lit ? L.win : L.wall2; g.fillRect(x, y, ww, hh); if (!lit) { g.fillStyle = dots(g, INK, 6, 1.6); g.fillRect(x, y, ww, hh); } g.fillStyle = INK; g.fillRect(x + ww / 2 - 2, y, 4, hh); g.fillRect(x, y + hh * .45, ww, 4); g.fillStyle = PAPER; g.fillRect(x - 9, y + hh + 3, ww + 18, 8); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x - 9, y + hh + 3, ww + 18, 8); };
      const cols = floor(w / 150), cw = w / cols; for (let j = 0; j < 4; j++) for (let i = 0; i < cols; i++) { const x = i * cw + cw / 2 - 29, y = 152 + j * 132, lit = r() < .6; win(x, y, 58, 78, lit); if (lit && r() < .4) { g.fillStyle = INK; g.beginPath(); g.arc(x + 18, y + 48, 10, 0, 7); g.fill(); g.fillRect(x + 4, y + 57, 28, 21); } if (r() < .35) { for (let q = 0; q < 3; q++) { const px = x + 8 + q * 21; g.fillStyle = [GREEN, RED, TEAL][q]; g.beginPath(); g.arc(px, y + 72, 10, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); } } }
      g.save(); g.beginPath(); g.rect(0, 0, w, H); g.clip(); halftone(g, 0, 170, w, H - 170, 12, INK, (x, y) => max(0, (y - 215) / 330)); g.restore();
      // rótulo bajo la cornisa
      const signs = [['LUCHA LIBRE'], ['MERCADO DE LA FERIA'], ['CINE', 'ESTRELLA']][facade], txt = signs[n % signs.length], fs = facade === 1 ? 40 : 46; g.font = `${fs}px Holtwood`; g.textAlign = 'center'; const tw = g.measureText(txt).width + 60, ty = [52, 74, 40][facade];
      g.fillStyle = INK; g.fillRect(w / 2 - tw / 2 - 5, ty - 5, tw + 10, 68); g.fillStyle = [YEL, RED, PAPER][facade]; g.fillRect(w / 2 - tw / 2, ty, tw, 58); g.fillStyle = dots(g, [ORANGE, '#a3231a', PINK][facade], 6, 1.7); g.fillRect(w / 2 - tw / 2, ty + 30, tw, 28); poster(g, txt, w / 2, ty + 29 + fs * .36, fs, [RED, YEL, RED][facade], INK, .06);
      // cornisa: lo que se pisa
      g.fillStyle = INK; g.fillRect(-20, -5, w + 40, 30); g.fillStyle = L.lip; g.fillRect(-15, 0, w + 30, 20); g.fillStyle = dots(g, [RED, ORANGE, BLUE][facade], 8, 2.2); g.fillRect(-15, 9, w + 30, 11);
      if (facade === 0) { g.fillStyle = RED; for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 25); g.lineTo(x + 20, 44); g.lineTo(x + 40, 25); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); } }
      if (facade === 1) for (let x = 0, i = 0; x < w; x += 44, i++) { g.fillStyle = i & 1 ? PAPER : RED; g.beginPath(); g.moveTo(x, 24); g.lineTo(x + 44, 24); g.lineTo(x + 44, 40); g.arc(x + 22, 40, 22, 0, PI); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke(); }
      return { c, x: b.x - pad, y: b.y - 40 };
    });
  }
  bakeFlags() { this.flags = [PINK, YEL, PAPER, TEAL, RED, ORANGE].map((col, i) => { const c = mk(120, 140), g = c.getContext('2d'); g.scale(2, 2); g.fillStyle = col; g.beginPath(); g.moveTo(4, 0); g.lineTo(56, 0); g.lineTo(56, 50); for (let k = 0; k < 6; k++) { const x = 56 - k * 52 / 6; g.quadraticCurveTo(x - 4.3, 66, x - 8.66, 50); } g.closePath(); g.fill(); g.globalCompositeOperation = 'destination-out'; if (i % 3 === 0) { g.beginPath(); g.ellipse(30, 26, 14, 15, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; g.fillStyle = col; for (const x of [24, 36]) { g.beginPath(); g.ellipse(x, 25, 4, 5, 0, 0, 7); g.fill(); } g.fillRect(24, 34, 12, 3); } else if (i % 3 === 1) { star(g, 30, 26, 16); g.fill(); } else for (let a = 0; a < 6; a++) { g.beginPath(); g.ellipse(30 + cos(a * PI / 3) * 10, 26 + sin(a * PI / 3) * 10, 6, 3.4, a * PI / 3, 0, 7); g.fill(); } g.globalCompositeOperation = 'destination-out'; for (const x of [10, 50]) for (const y of [8, 20, 32, 44]) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); } return c; }); }

  rope(i, x, v) { const r = this.ropes[i]; if (!r) return; const q = this.s.hropes[i]; r.x = (x - q.x1) / (q.x2 - q.x1); r.v = max(r.v, min(1100, v)); }
  sideRope(x, v) { const i = this.s.vropes.findIndex(r => abs(r.x - x) < 30); if (i >= 0) this.side[i].v = min(900, v); }
  firework(big) { if (this.works.length < 6) this.works.push({ x: .1 + Math.random() * .8, y: .1 + Math.random() * .3, t: 0, c: [YEL, PAPER, PINK][floor(Math.random() * 3)], n: big ? 16 : 11, r: big ? .2 : .12 }); }

  // Fondo completo (en coordenadas de pantalla)
  back(g, W, H, cam, dt, mute) {
    this.t += dt; this.cheer = max(.1, this.cheer - dt * .55); const t = this.t, k = max(W / 1440, H / 810) * 1.06, ox = -cam.x * .02;
    g.drawImage(this.skyC, (W - 1440 * k) / 2 + ox, (H - 810 * k) / 2 - 10, 1440 * k, 810 * k);
    for (const f of this.works) { f.t += dt; const p = min(1, f.t / .5), R = f.r * W * (1 - (1 - p) ** 3), a = max(0, 1 - max(0, f.t - .4) / .7); g.fillStyle = f.c; for (let r = 1; r <= 3; r++) for (let i = 0; i < f.n; i++) { const q = i / f.n * PI * 2 + r * .2, s = (4.5 - r * .4) * a * (r / 3 + .4) * (W / 1300 + .3); g.beginPath(); g.arc(f.x * W + cos(q) * R * r / 3, f.y * H + sin(q) * R * r / 3 + f.t * f.t * 40, max(0, s), 0, 7); g.fill(); } } this.works = this.works.filter(f => f.t < 1.15);
    const layer = (p, fn) => { const z = 1 + (cam.z - 1) * (p * .8 + .1), z2 = z * (.75 + p * .25); g.save(); g.translate(cam.cx - cam.x * p * z2, cam.cy - (cam.y + 120) * p * z2 + 60 * z2); g.scale(z2, z2); fn(); g.restore(); };
    layer(.2, () => g.drawImage(this.cityC[0], -1300, -420, 2600, 700)); if (this.si === 1) layer(.3, () => this.wheel(g, 330, -250, 250)); if (this.si === 2) layer(.3, () => this.bigStar(g, -360, -270));
    layer(.35, () => { g.drawImage(this.cityC[1], -1300, -330, 2600, 700); g.fillStyle = this.L.mid; g.fillRect(-2600, 360, 5200, 600); });
    layer(.68, () => this.crowd(g));
  }
  crowd(g) {
    const [a, b] = this.L.crowd, t = this.t, c = this.cheer; g.fillStyle = INK; g.fillRect(-1700, 40, 3400, 900);
    for (let j = 0; j < 3; j++) { const y = -48 + j * 42; for (const p of this.rows) if (p.j === j) { const ex = max(0, sin(t * (4 + c * 9) * p.sp + p.ph)), up = c > .45 && ex > .3 ? 1 : 0, dy = -ex * (2 + c * 22); g.drawImage(this.people[p.k][up], p.x - 38, y - 96 + dy + 14, 76, 96); } g.fillStyle = j === 2 ? this.L.mid : a; g.fillRect(-1700, y + 8, 3400, 40); g.fillStyle = b; g.fillRect(-1700, y + 8, 3400, 4); }
    for (let i = 0; i < 5; i++) g.drawImage(this.under, -1700 + i * 679, 84); g.fillStyle = INK; g.fillRect(-1700, 640, 3400, 500);
  }
  wheel(g, x, y, R) {
    const t = this.t * .16; g.strokeStyle = PAPER; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x - R * .55, y + R * 1.5); g.moveTo(x, y); g.lineTo(x + R * .55, y + R * 1.5); g.stroke(); g.lineWidth = 6; for (const r of [R, R * .84]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } g.lineWidth = 2.5; g.beginPath();
    for (let i = 0; i < 12; i++) { const a = t + i * PI / 6; g.moveTo(x, y); g.lineTo(x + cos(a) * R, y + sin(a) * R); } g.stroke(); for (let i = 0; i < 12; i++) { const a = t + i * PI / 6, X = x + cos(a) * R, Y = y + sin(a) * R; g.fillStyle = [RED, YEL, PAPER][i % 3]; g.beginPath(); g.moveTo(X - 22, Y + 12); g.lineTo(X + 22, Y + 12); g.arc(X, Y + 14, 20, 0, PI); g.fill(); g.beginPath(); g.arc(X, Y, 19, PI, 0); g.fill(); g.fillStyle = (i + floor(this.t * 3)) % 2 ? YEL : PAPER; for (let q = 0; q < 2; q++) { const b = a + .17 + q * .17; g.beginPath(); g.arc(x + cos(b) * R * .92, y + sin(b) * R * .92, 5, 0, 7); g.fill(); } } g.fillStyle = RED; star(g, x, y, 34, 8, .6, t); g.fill();
  }
  bigStar(g, x, y) { const on = floor(this.t * 2.4) % 4; g.fillStyle = this.L.mid; g.fillRect(x - 6, y, 12, 420); g.fillRect(x - 60, y + 120, 6, 300); g.fillRect(x + 54, y + 120, 6, 300); g.fillStyle = INK; star(g, x + 7, y + 7, 158); g.fill(); g.fillStyle = YEL; star(g, x, y, 155); g.fill(); g.fillStyle = RED; star(g, x, y, 118); g.fill(); g.fillStyle = PAPER; for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i & 1 ? 62 : 137; if (i % 4 !== on) { g.beginPath(); g.arc(x + cos(a) * r, y + sin(a) * r, 7, 0, 7); g.fill(); } } g.textAlign = 'center'; poster(g, 'CINE', x, y + 16, 38, PAPER, INK, .07); }

  // Edificios, plataformas, cuerdas y tinacos (en coordenadas del mundo). sil: todo en una tinta
  world(g, tick, tanks, dt, sil) {
    const s = this.s, t = this.t;
    if (!sil) this.garland(g);
    const box = (x, y, w, h, c) => { g.fillStyle = INK; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.fillStyle = sil || c; g.fillRect(x, y, w, h); };
    // soportes
    if (this.si === 0) { g.lineWidth = 9; for (const p of s.plats) for (const x of [p.x + 16, p.x + p.w - 16]) { g.fillStyle = INK; g.fillRect(x - 6, p.y, 12, -p.y); g.fillStyle = sil || '#8a8069'; g.fillRect(x - 3, p.y, 6, -p.y); } }
    if (this.si === 2) for (const p of s.plats) if (p.y > -160) { g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.moveTo(p.x + 20, p.y); g.lineTo(p.x + 20, 0); g.moveTo(p.x + p.w - 20, p.y); g.lineTo(p.x + p.w - 20, 0); g.moveTo(p.x + 20, p.y + 20); g.lineTo(p.x + p.w - 20, 0); g.stroke(); g.strokeStyle = sil || TEAL; g.lineWidth = 4; g.stroke(); } else { g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(p.x + 24, p.y); g.lineTo(-20, p.y - 700); g.moveTo(p.x + p.w - 24, p.y); g.lineTo(20, p.y - 700); g.stroke(); }
    if (this.si === 1) { const p = s.plats[0]; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(p.x + 20, p.y); g.lineTo(0, p.y - 700); g.moveTo(p.x + p.w - 20, p.y); g.lineTo(0, p.y - 700); g.stroke(); }
    // cuerdas del ring, detrás
    if (s.vropes.length) { const [a, b] = s.vropes; for (let i = 0; i < 2; i++) { const r = this.side[i]; r.v += (-r.d * 420 - r.v * 7) * dt; r.d += r.v * dt; } const dl = -this.side[0].d * .9, dr = this.side[1].d * .9; for (let j = 0; j < 3; j++) { const y = -26 - j * 26; for (const [c, w] of [[INK, 7], [sil || [PAPER, YEL, RED][j], 3.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a.x - 14, y); g.quadraticCurveTo(a.x + 60, y + dl * .4, a.x + 150, y); g.lineTo(b.x - 150, y); g.quadraticCurveTo(b.x - 60, y + dr * .4, b.x + 14, y); g.stroke(); } } for (const [q, d] of [[a, dl], [b, dr]]) { const x = q.x + q.s * 14 + d * .12; g.save(); g.translate(x, 0); g.rotate(d * .0022); box(-7, -100, 14, 100, '#8a8069'); for (let j = 0; j < 3; j++) { g.fillStyle = INK; g.beginPath(); g.roundRect(-13 - q.s * 3, -38 - j * 26, 26, 24, 6); g.fill(); g.fillStyle = sil || [RED, YEL, RED][j]; g.beginPath(); g.roundRect(-9 - q.s * 3, -34 - j * 26, 18, 16, 4); g.fill(); } g.fillStyle = INK; g.beginPath(); g.arc(0, -106, 10, 0, 7); g.fill(); g.fillStyle = sil || YEL; g.beginPath(); g.arc(0, -106, 6, 0, 7); g.fill(); g.restore(); } }
    // tendederos y cuerdas elásticas
    s.hropes.forEach((q, i) => { const r = this.ropes[i]; r.v += (-r.d * 900 - r.v * 9) * dt; r.d += r.v * dt; const w = q.x2 - q.x1, X = q.x1 + clampv(r.x, .12, .88) * w, Y = q.y + r.d * 1.4 + 7;
      if (this.si === 0) for (const x of [q.x1, q.x2]) { g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(x, q.y - 26); g.lineTo(x, 0); g.stroke(); g.strokeStyle = sil || '#8a8069'; g.lineWidth = 5; g.stroke(); } else if (this.si === 1) { const x = q.x1 < 0 ? q.x1 : q.x2, d = q.x1 < 0 ? 1 : -1; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(x, q.y - 34); g.lineTo(x, q.y + 700); g.stroke(); g.strokeStyle = sil || RED; g.lineWidth = 6; g.stroke(); const ex = q.x1 < 0 ? s.solids[0].x : s.solids[0].x + s.solids[0].w; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(x + d * w, q.y); g.lineTo(ex, q.y - 4); g.stroke(); }
      if (!sil && this.si === 0) for (let k = 0; k < 6; k++) { const u = .1 + k * .16, x = q.x1 + u * w, y = u < r.x ? q.y + (Y - q.y) * u / max(.12, r.x) : q.y + (Y - q.y) * (1 - u) / max(.12, 1 - r.x); this.cloth(g, x, y, k, sin(t * 2.2 + k) * .09 + r.d * .004); }
      for (const [c, lw] of [[INK, 11], [sil || YEL, 5.5]]) { g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); g.moveTo(q.x1, q.y); g.quadraticCurveTo((q.x1 + X) / 2, (q.y + Y) / 2 + 2, X, Y); g.quadraticCurveTo((q.x2 + X) / 2, (q.y + Y) / 2 + 2, q.x2, q.y); g.stroke(); } });
    // plataformas
    s.plats.forEach((p0, i) => { const p = platAt(p0, tick); if (p0.move) { const m = p.x + p.w / 2; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(p.x + 14, p.y); g.lineTo(m, p.y - 118); g.lineTo(p.x + p.w - 14, p.y); g.moveTo(m, p.y - 118); g.lineTo(m, p.y - 900); g.stroke(); g.fillStyle = INK; g.beginPath(); g.moveTo(p.x + 6, p.y + 12); g.lineTo(p.x + p.w - 6, p.y + 12); g.lineTo(p.x + p.w - 34, p.y + 52); g.lineTo(p.x + 34, p.y + 52); g.fill(); g.fillStyle = sil || [0, RED, TEAL][i]; g.beginPath(); g.moveTo(p.x + 14, p.y + 16); g.lineTo(p.x + p.w - 14, p.y + 16); g.lineTo(p.x + p.w - 37, p.y + 47); g.lineTo(p.x + 37, p.y + 47); g.fill(); if (!sil) { g.fillStyle = YEL; for (let k = 0; k < 5; k++) { star(g, m - 56 + k * 28, p.y + 31, 8); g.fill(); } } }
      box(p.x, p.y, p.w, 13, PAPER); if (!sil) { g.fillStyle = dots(g, [ORANGE, RED, BLUE][this.si], 7, 1.9); g.fillRect(p.x, p.y + 6, p.w, 7); if (this.si === 2 && i === 0) { box(p.x + 18, p.y + 20, p.w - 36, 40, RED); g.textAlign = 'center'; poster(g, 'HOY: LUCHA', 0, p.y + 47, 18, PAPER, INK, .06); } if (this.si === 1 && i === 0) { box(p.x + 22, p.y + 20, p.w - 44, 38, TEAL); g.textAlign = 'center'; poster(g, 'FERIA', 0, p.y + 48, 25, YEL, INK, .06); } } });
    if (sil) { g.fillStyle = sil; for (const b of s.solids) g.fillRect(b.x, b.y, b.w, 900); } else for (const b of this.bld) { g.drawImage(b.c, b.x, b.y, b.c.width / Z, b.c.height / Z); g.fillStyle = INK; g.fillRect(b.x + 30, b.y + b.c.height / Z - 2, b.c.width / Z - 60, 700); }
    s.tanks.forEach((q, i) => { this.tankHit[i] = max(0, this.tankHit[i] - dt * 4); this.tank(g, q, tanks[i] ?? 22, this.tankHit[i], i, sil); });
  }
  cloth(g, x, y, k, a) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = [PAPER, RED, YEL, TEAL, PINK, PAPER][k]; g.strokeStyle = INK; g.lineWidth = 3.4; g.lineJoin = 'round'; g.beginPath(); if (k % 3 === 0) { g.moveTo(-13, 0); g.lineTo(13, 0); g.lineTo(21, 12); g.lineTo(13, 17); g.lineTo(12, 38); g.lineTo(-12, 38); g.lineTo(-13, 17); g.lineTo(-21, 12); } else if (k % 3 === 1) { g.moveTo(-12, 0); g.lineTo(12, 0); g.lineTo(14, 32); g.lineTo(3, 32); g.lineTo(0, 13); g.lineTo(-3, 32); g.lineTo(-14, 32); } else { g.moveTo(-6, 0); g.lineTo(5, 0); g.lineTo(5, 20); g.lineTo(13, 27); g.lineTo(8, 33); g.lineTo(-6, 25); } g.closePath(); g.stroke(); g.fill(); g.restore(); }
  tank(g, q, hp, hit, i, sil) {
    const w = TANK.w, h = TANK.h, x = q.x + (hit ? sin(hit * 40) * hit * 5 : 0), y = q.y; g.lineJoin = 'round'; g.strokeStyle = INK;
    g.lineWidth = 9; g.beginPath(); for (const d of [-26, 26]) { g.moveTo(x + d, y); g.lineTo(x + d * .9, y - 16); } g.stroke(); if (hp <= 0) { g.fillStyle = INK; g.fillRect(x - 38, y - 20, 76, 7); if (!sil) { g.fillStyle = BLUE; g.beginPath(); g.moveTo(x - 32, y - 18); g.lineTo(x - 36, y - 40); g.lineTo(x - 24, y - 28); g.lineTo(x - 12, y - 46); g.lineTo(x + 2, y - 26); g.lineTo(x + 16, y - 38); g.lineTo(x + 32, y - 18); g.closePath(); g.lineWidth = 5; g.stroke(); g.fill(); } return; }
    const body = () => { g.beginPath(); g.moveTo(x - w / 2 + 3, y - 14); g.lineTo(x - w / 2 + 1, y - h + 22); g.quadraticCurveTo(x - w / 2 + 4, y - h + 8, x - 20, y - h + 7); g.lineTo(x - 18, y - h); g.lineTo(x + 18, y - h); g.lineTo(x + 20, y - h + 7); g.quadraticCurveTo(x + w / 2 - 4, y - h + 8, x + w / 2 - 1, y - h + 22); g.lineTo(x + w / 2 - 3, y - 14); g.closePath(); };
    body(); g.lineWidth = 8; g.stroke(); const col = [BLUE, RED, '#d99022'][this.si]; g.fillStyle = sil || col; g.fill(); if (sil) return; g.save(); body(); g.clip(); g.fillStyle = dots(g, INK, 6, 1.7); g.fillRect(x - w / 2, y - h, 26, h); g.restore(); g.lineWidth = 3.4; g.beginPath(); for (const d of [28, 74]) { g.moveTo(x - w / 2 + 2, y - h + d); g.lineTo(x + w / 2 - 2, y - h + d); } g.stroke(); g.fillStyle = PAPER; g.textAlign = 'center'; g.font = '19px Holtwood'; g.fillText('AGUA', x + 3, y - h + 58);
    if (hp < 21) { g.strokeStyle = PAPER; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 18, y - h + 14); g.lineTo(x + 8, y - h + 32); g.lineTo(x + 22, y - h + 44); if (hp < 12) { g.lineTo(x + 4, y - h + 66); g.lineTo(x + 14, y - 20); g.moveTo(x - 24, y - 20); g.lineTo(x - 12, y - 44); g.lineTo(x - 28, y - 56); } g.stroke(); }
  }
  garland(g) { // papel picado
    const t = this.t; for (const [x1, y1, x2, y2, sag, n] of [[-1300, -560, 60, -470, 90, 17], [-60, -470, 1300, -560, 90, 17]]) { const at = u => [x1 + (x2 - x1) * u, y1 + (y2 - y1) * u + sin(u * PI) * sag]; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 20; i++) g.lineTo(...at(i / 20)); g.stroke(); for (let i = 0; i < n; i++) { const [x, y] = at((i + .5) / n), a = sin(t * 1.7 + i * .8) * .16; g.save(); g.translate(x, y); g.transform(1, 0, a, 1, 0, 0); g.drawImage(this.flags[(i * 5 + (x1 > -100 ? 2 : 0)) % 6], -34, 0, 68, 79); g.restore(); } }
  }
}
const clampv = (v, a, b) => v < a ? a : v > b ? b : v;
