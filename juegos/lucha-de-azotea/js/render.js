// Vista: cámara, luchadores, efectos y rótulos sobre el lienzo.
import { ST, BLAST, FIGHTERS, EMOTES } from './data.js';
import { Puppet, drawItem, drawChancla, portrait } from './puppet.js';
import { Scenery } from './scenery.js';
import { INK, PAPER, RED, YEL, BLUE, TEAL, PINK, ORANGE, SLOT, mk, dots, star, poster } from './print.js';
const { sin, cos, PI, min, max, abs, hypot, random } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rr = (a, b) => a + random() * (b - a);
const NP = 420, WORDS = ['¡ZAS!', '¡TOMA!', '¡PUM!', '¡CUAS!', '¡MOLE!', '¡ZOCO!'];

export class View {
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.cam = { x: 0, y: -160, z: .8, cx: 0, cy: 0 }; this.pad = 0; this.padB = 0; this.padT = 0; this.padR = 0; this.shake = 0; this.shakeOn = true; this.scenes = []; this.pup = []; this.slots = []; this.me = -1; this.q = 1; this.avg = 14;
    this.p = Array.from({ length: NP }, () => ({ on: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, life: 1, k: 0, c: INK, r: 4, a: 0, va: 0, g: 0 })); this.pi = 0; this.words = []; this.flash = null; this.lastFlash = -9; this.beams = []; this.bub = new Map(); this.time = 0; this.heads = new Map(); this.punch = 0; this.trails = [];
    this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() { const d = min(2, window.devicePixelRatio || 1) * this.q; this.W = innerWidth; this.H = innerHeight; this.d = d; this.c.width = Math.round(this.W * d); this.c.height = Math.round(this.H * d); }
  scene(i) { return this.scenes[i] ||= new Scenery(i); }
  setup(stage, slots, me) { this.sc = this.scene(stage); this.me = me; this.slots = slots; this.pup = slots.map((s, i) => this.pup[i] && this.pup[i].k === s.k && this.pup[i].pal === s.pal ? this.pup[i] : Object.assign(new Puppet(s.k, s.pal), { pal: s.pal })); }
  reset() { this.words = []; this.beams = []; this.flash = null; this.trails = []; this.bub.clear(); for (const p of this.p) p.on = 0; for (const p of this.pup) { p.mood = ''; p.chain = null; } }

  add(k, x, y, vx, vy, life, c, r, g = 0) { const p = this.p[this.pi = (this.pi + 1) % NP]; p.on = 1; p.k = k; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.t = 0; p.life = life; p.c = c; p.r = r; p.g = g; p.a = random() * 6; p.va = rr(-9, 9); return p; }
  puff(x, y, n, dir = 0, s = 1) { for (let i = 0; i < n; i++) this.add(1, x + rr(-10, 10), y - rr(0, 8), dir * rr(30, 160) * s + rr(-70, 70) * s, -rr(10, 90) * s, rr(.25, .5), PAPER, rr(5, 11) * s); }
  burst(x, y, L, c) { const n = clamp(L / 70, 5, 20) | 0; for (let i = 0; i < n; i++) { const a = random() * 7, v = rr(.3, 1) * (180 + L * .5); this.add(0, x, y, cos(a) * v, sin(a) * v, rr(.18, .42), i % 3 ? c : PAPER, rr(3, 7)); } for (let i = 0; i < 5; i++) { const a = random() * 7, v = 300 + L * .4; this.add(2, x, y, cos(a) * v, sin(a) * v, rr(.14, .24), PAPER, rr(18, 40)); } this.add(3, x, y, 0, 0, L > 900 ? .24 : .15, L > 900 ? YEL : PAPER, clamp(22 + L * .045, 28, 105)); }
  bump(v) { if (this.shakeOn) this.shake = min(26, max(this.shake, v)); }

  // Un suceso de la simulación
  event(e) {
    const [t, id, x, y, a, b] = e, P = this.pup[id], sc = this.sc; if (!sc) return;
    if (t === 'hit') { const c = SLOT[b] || RED; this.burst(x, y, a, c); if (P) { P.shake = clamp(a / 90, 2, 13); P.squash(a > 700 ? -5 : -2.5); } this.bump(a / 95); sc.cheer = max(sc.cheer, clamp(a / 1100, .2, .9)); if (a > 760) this.word(x, y - (a > 1330 ? 150 : 60), WORDS[(random() * WORDS.length) | 0], a); if (a > 1330 && this.shakeOn && this.time - this.lastFlash > 1.6) { this.flash = { x, y, t: 0, id, by: b }; this.lastFlash = this.time; this.punch = .12; } }
    else if (t === 'land') { this.puff(x, y, a > 700 ? 6 : 3, 0, a > 700 ? 1.2 : .8); if (P) P.squash(-clamp(a / 260, 1, 4.6)); }
    else if (t === 'jump') { this.puff(x, y, 4); if (P) P.squash(4.2); } else if (t === 'dj') { this.add(4, x, y, 0, 0, .28, PAPER, 34); if (P) P.squash(3); }
    else if (t === 'dodge') this.puff(x, y, 4, -a); else if (t === 'bounce') { this.puff(x, y, 7, 0, 1.3); this.bump(5); if (P) P.squash(-4); }
    else if (t === 'rope') { sc.rope(sc.s.hropes.findIndex(r => abs(r.y - y) < 4 && x >= r.x1 && x <= r.x2), x, a); sc.sideRope(x, a); if (P) P.squash(-3.5); for (let i = 0; i < 5; i++) this.add(2, x, y, rr(-220, 220), rr(-200, 60), .2, YEL, 18); }
    else if (t === 'tank') { if (id >= 0) sc.tankHit[id] = 1; for (let i = 0; i < 5; i++) this.add(5, x, y, rr(-160, 160), rr(-220, -40), .6, '#8ecbd6', rr(3, 6), 900); }
    else if (t === 'water') { for (let i = 0; i < 46; i++) this.add(5, x + rr(-30, 30), y + rr(-30, 30), rr(-560, 560), rr(-620, 60), rr(.5, 1), i % 3 ? '#8ecbd6' : PAPER, rr(4, 11), 1300); for (let i = 0; i < 8; i++) this.add(6, x, y, rr(-420, 420), rr(-560, -100), .9, [BLUE, RED, '#d99022'][sc.si], rr(8, 15), 1300); this.bump(11); this.word(x, y - 70, '¡SPLASH!', 900); sc.cheer = 1; }
    else if (t === 'boom') { for (let i = 0; i < 52; i++) { const q = random() * 7, v = rr(120, 720); this.add(6, x, y, cos(q) * v, sin(q) * v - 160, rr(.6, 1.3), [PINK, YEL, TEAL, RED, PAPER, ORANGE][i % 6], rr(4, 8), 760); } this.add(3, x, y, 0, 0, .26, PINK, 130); this.bump(14); this.word(x, y - 60, '¡PIÑATAZO!', 1200); sc.cheer = 1; sc.firework(); }
    else if (t === 'break') { for (let i = 0; i < 12; i++) this.add(6, x, y, rr(-300, 300), rr(-420, 0), .8, a === 2 ? YEL : a === 1 ? PINK : '#c9c0aa', rr(4, 9), 1200); }
    else if (t === 'vapor') { for (let i = 0; i < 26; i++) { const s = i & 1 ? 1 : -1; this.add(1, x + s * 20, y - rr(0, 14), s * rr(120, 620), -rr(0, 170), rr(.35, .7), PAPER, rr(9, 20)); } this.add(4, x, y, 0, 0, .3, PAPER, 170); this.bump(13); }
    else if (t === 'candy') { for (let i = 0; i < 7; i++) this.add(0, x, y, rr(-120, 120), rr(-220, -30), .5, PINK, 4); this.word(x, y - 40, '−7', 300, TEAL); }
    else if (t === 'spec') { this.add(4, x, y - 45, 0, 0, .26, SLOT[id], 70); if (P) P.squash(3); }
    else if (t === 'ledge') this.puff(x, y, 3); else if (t === 'held') { if (P) P.shake = 5; } else if (t === 'throw' && P) P.squash(3);
    else if (t === 'resp') { this.add(4, x, y - 40, 0, 0, .4, YEL, 90); if (P) { P.chain = null; } }
    else if (t === 'ko') { const s = this.view(); const X = clamp(x, s.l, s.r), Y = clamp(y, s.t, s.b); const ang = Math.atan2(-160 - Y, -X); this.beams.push({ x: X, y: Y, a: ang, t: 0, c: SLOT[id] }); for (let i = 0; i < 40; i++) { const q = ang + rr(-.45, .45), v = rr(300, 1300); this.add(6, X, Y, cos(q) * v, sin(q) * v, rr(.5, 1.2), [SLOT[id], YEL, PAPER][i % 3], rr(5, 10), 500); } this.bump(22); sc.cheer = 1; sc.firework(1); setTimeout(() => sc.firework(1), 260); this.word(clamp(X, s.l + 200 / this.cam.z, s.r - 200 / this.cam.z), clamp(Y, s.t + 120 / this.cam.z, s.b - 170 / this.cam.z), '¡FUERA!', 1700, SLOT[id]); }
  }
  word(x, y, txt, L, c) { if (this.words.length > 5) this.words.shift(); this.words.push({ x, y, txt, t: 0, s: clamp(24 + L * .022, 26, 62), r: rr(-.16, .16), c: c || (L > 1100 ? RED : YEL), big: L > 1000 }); }
  emote(i, n) { this.bub.set(i, { n, t: 0 }); }
  view() { const c = this.cam; return { l: c.x - c.cx / c.z, r: c.x + (this.W - c.cx) / c.z, t: c.y - c.cy / c.z, b: c.y + (this.H - c.cy) / c.z }; }

  camera(st, dt, focus, close) {
    const c = this.cam, W = this.W - this.pad - this.padR, H = this.H - this.padB - this.padT, a = st.f.filter(f => f.st !== ST.DEAD && f.st !== ST.OUT), small = W < 700; let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
    for (const f of focus ? [focus] : a) { const lead = f.vx * .12; l = min(l, f.x + min(0, lead)); r = max(r, f.x + max(0, lead)); t = min(t, f.y - 100); b = max(b, f.y); }
    if (l > r) { l = -400; r = 400; t = -260; b = 0; }
    const mx = focus ? 170 : close ? 150 : small ? 130 : 240, my = focus ? 120 : close ? 62 : 150; l = clamp(l - mx, BLAST.l - 40, BLAST.r); r = clamp(r + mx, BLAST.l, BLAST.r + 40); t = clamp(t - my, BLAST.t - 60, 0); b = clamp(b + my + 40, close ? 40 : 120, BLAST.b + 60);
    let z = clamp(min(W / (r - l), H / (b - t)), small ? .3 : .4, (focus || close ? 2.1 : 1.35) * clamp(H / 800, .55, 1.5)); const k = 1 - Math.exp(-(focus ? 3.2 : 4.6) * dt); c.z += (z * (1 + this.punch) - c.z) * k; this.punch *= Math.exp(-6 * dt);
    c.x += ((l + r) / 2 - c.x) * k; c.y += ((t + b) / 2 - c.y) * k; c.cx = this.pad + W / 2; c.cy = this.padT + H / 2;
  }

  // st: { tick, f, items, shots, tanks }, ya interpolado
  draw(st, dt, { focus = null, names = true, moods = null, close = false } = {}) {
    const g = this.g, sc = this.sc; if (!sc) return; this.time += dt; const slow = this.flash ? .15 : 1; dt = min(dt, .05); this.camera(st, dt, focus, close);
    this.shake *= Math.exp(-9 * dt); const c = this.cam, sx = sin(this.time * 71) * this.shake, sy = cos(this.time * 83) * this.shake; g.setTransform(this.d, 0, 0, this.d, 0, 0);
    const F = this.flash; if (F) { F.t += dt; if (F.t > .16) this.flash = null; }
    const cam = { x: c.x, y: c.y, z: c.z, cx: c.cx + sx * .4, cy: c.cy + sy * .4 };
    if (this.flash) this.rays(g, F); else sc.back(g, this.W, this.H, cam, dt);
    g.save(); g.translate(c.cx + sx, c.cy + sy); g.scale(c.z, c.z); g.translate(-c.x, -c.y);
    const sil = this.flash ? INK : null; sc.world(g, st.tick, st.tanks, dt, sil); for (const b of [...this.beams]) this.beam(g, b, dt);
    for (const it of st.items) { g.save(); g.translate(it.x, it.y + (it.k === 0 && !it.live ? 0 : 0)); g.rotate(it.k === 2 && !it.live ? it.r + PI / 2 * .92 : it.r); const s = it.k === 3 ? .8 + sin(this.time * 6 + it.id) * .07 : 1.05; g.scale(s, s); drawItem(g, it.k, 1, sil || PAPER); drawItem(g, it.k, sil ? 2 : 0, sil, it.id); g.restore(); }
    // luchadores: los que atacan van delante
    const ord = st.f.map((f, i) => i).filter(i => this.pup[i] && st.f[i].st !== ST.DEAD && st.f[i].st !== ST.OUT).sort((a, b) => (st.f[a].st === ST.ATK) - (st.f[b].st === ST.ATK) || (a === this.me) - (b === this.me));
    for (const i of ord) this.fighter(g, st.f[i], this.pup[i], i, dt, sil, moods);
    for (const s of st.shots) { g.save(); g.translate(s.x, s.y); g.rotate(this.time * 26 * Math.sign(s.vx || 1)); g.scale(1.25, 1.25); drawChancla(g, sil || TEAL); g.restore(); if (random() < .6) this.add(2, s.x, s.y, -s.vx * .2, 0, .16, PAPER, 26); }
    this.particles(g, dt, !!this.flash); this.drawWords(g, dt);
    if (names) { this.tagR = []; for (const i of [...ord].reverse().sort((a, b) => (b === this.me) - (a === this.me) || a - b)) this.tag(g, st.f[i], i, dt); }
    g.restore(); if (names) this.pointers(g, st);
  }
  rays(g, F) { g.fillStyle = RED; g.fillRect(0, 0, this.W, this.H); const c = this.cam, X = c.cx + (F.x - c.x) * c.z, Y = c.cy + (F.y - c.y) * c.z, R = this.W + this.H; g.fillStyle = YEL; g.beginPath(); for (let i = 0; i < 18; i++) { const a = i * PI / 9 + F.x; g.moveTo(X, Y); g.lineTo(X + cos(a) * R, Y + sin(a) * R); g.lineTo(X + cos(a + .17) * R, Y + sin(a + .17) * R); } g.fill(); g.fillStyle = PAPER; star(g, X, Y, 190 * c.z + 60, 14, .72, F.x); g.fill(); }
  beam(g, b, dt) { b.t += dt; const p = b.t / .7; if (p > 1) { this.beams.splice(this.beams.indexOf(b), 1); return; } const L = 900 * (1 - (1 - p) ** 4), w = .34 * (1 - p); for (const [k, col] of [[1.25, INK], [1.08, b.c], [.7, YEL], [.36, PAPER]]) { g.fillStyle = col; g.beginPath(); g.moveTo(b.x - cos(b.a) * 60, b.y - sin(b.a) * 60); for (let i = 0; i <= 8; i++) { const a = b.a - w * k + w * k * i / 4, l = L * (i & 1 ? .8 : 1) * (.6 + k * .4); g.lineTo(b.x + cos(a) * l, b.y + sin(a) * l); } g.closePath(); g.fill(); } }

  fighter(g, f, P, i, dt, sil, moods) {
    f.k = this.slots[i].k; P.mood = moods?.[i] || ''; P.update(f, this.flash ? dt * .1 : dt); P.shake *= Math.exp(-(f.hs > 0 ? 3 : 14) * dt); if (P.shake < .4) P.shake = 0;
    if (f.st === ST.RESP) this.float(g, f, i, sil);
    if (sil) return P.draw(g, f.x, f.y, 1, { sil: this.flash.id === i ? RED : INK });
    // estela de los lanzados y de las picadas
    const sp = hypot(f.vx, f.vy); if (f.st === ST.HURT && sp > 620 && !f.hs) { this.add(1, f.x + rr(-14, 14), f.y - 45 + rr(-18, 18), 0, 0, .34, sp > 1100 ? SLOT[i] : PAPER, rr(9, 17)); }
    if (f.boost > 0 || f.st === ST.SPEC && f.k === 3 && f.t > 5) if (random() < .7) this.add(2, f.x, f.y - rr(15, 80), -f.vx * .15, -f.vy * .15, .16, YEL, 34);
    if (f.st === ST.CHG && f.ch > 12) { const j = f.ch / 60; if (random() < j) { const a = random() * 7; this.add(2, f.x + cos(a) * 80, f.y - 50 + sin(a) * 80, -cos(a) * 320, -sin(a) * 320, .18, f.ch >= 60 ? YEL : PAPER, 24); } }
    if (f.st === ST.SPEC && f.k === 0 && f.t > 5 && f.t < 47) this.spin(g, f, i);
    const blink = f.inv > 0 && f.st !== ST.DODGE && f.st !== ST.LEDGE && ((this.time * 14) | 0) % 2; P.ribbon(g, f.x, f.y, 1, dt, -f.vx * .0012); P.draw(g, f.x, f.y, 1, { halo: i === this.me ? YEL : PAPER, flash: f.hs > 0 && f.st === ST.HURT ? .75 : blink ? .45 : f.st === ST.CHG && f.ch >= 60 && ((this.time * 20) | 0) % 2 ? .5 : 0 });
    if (f.st === ST.ATK && f.t > 2) this.swoosh(g, f, i);
  }
  swoosh(g, f, i) { // arco de tinta que deja el golpe
    const A = this.sw ||= { 2: [54, -50, 40, -1], 3: [50, -70, 44, 1], 4: [16, -96, 50, -1], 5: [48, -14, 40, 1], 6: [36, -40, 44, 1], 7: [4, -100, 52, -1], 8: [6, 0, 38, 1], 9: [52, -64, 58, 1], 11: [44, -70, 62, 1], 12: [50, -60, 92, 1] }[f.at], t = f.t; this.sw = null; if (!A) return; const st = [4, 4, 6, 8, 6, 6, 6, 6, 10, 5, 7, 9, 11][f.at], p = (t - st) / 10; if (p < 0 || p > 1) return;
    g.save(); g.translate(f.x + A[0] * f.fc * .5, f.y + A[1]); g.scale(f.fc, 1); const up = f.at === 4 || f.at === 7, dn = f.at === 8, base = up ? -PI / 2 : dn ? PI / 2 : 0, a1 = base + (-1.5 + p * 1.2) * A[3], a2 = base + (.2 + min(1, p * 3) * .9) * A[3], R = A[2] * 1.45, w = R * .42 * (1 - p); g.beginPath(); const n = 10; for (let k = 0; k <= n; k++) { const a = a1 + (a2 - a1) * k / n; g.lineTo(cos(a) * R, sin(a) * R); } for (let k = n; k >= 0; k--) { const a = a1 + (a2 - a1) * k / n, r = R - w * sin(k / n * PI * .85 + .3); g.lineTo(cos(a) * r, sin(a) * r); } g.closePath(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = f.at === 9 || f.at > 10 ? YEL : PAPER; g.fill(); g.restore();
  }
  spin(g, f, i) { for (let k = 0; k < 4; k++) { const y = f.y - 14 - k * 21, w = 30 + k * 9 + (k === 3 ? -8 : 0), a = this.time * 30 + k * 1.4; for (const [c, lw] of [[INK, 9], [k & 1 ? YEL : PAPER, 4.6]]) { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.ellipse(f.x, y, w, 9, 0, a, a + 2.2); g.stroke(); g.beginPath(); g.ellipse(f.x, y, w, 9, 0, a + PI, a + PI + 1.6); g.stroke(); } } }
  float(g, f, i, sil) { const y = f.y, s = sin(this.time * 2 + i) * 4; g.strokeStyle = INK; g.lineWidth = 3; for (const [x, c, h] of [[-44, RED, 150], [-20, YEL, 180], [18, TEAL, 172], [44, PINK, 146]]) { g.beginPath(); g.moveTo(f.x + x * .9, y); g.lineTo(f.x + x + s, y - h); g.stroke(); g.beginPath(); g.ellipse(f.x + x + s, y - h - 20, 19, 24, 0, 0, 7); g.lineWidth = 6; g.stroke(); g.fillStyle = sil || c; g.fill(); g.lineWidth = 3; } g.fillStyle = INK; g.fillRect(f.x - 58, y - 4, 116, 20); g.fillStyle = sil || PAPER; g.fillRect(f.x - 54, y, 108, 12); }

  particles(g, dt, flash) {
    for (const p of this.p) { if (!p.on) continue; p.t += dt; const q = p.t / p.life; if (q >= 1) { p.on = 0; continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k < 2) { p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; } p.a += p.va * dt; if (flash && (p.k === 3 || p.k === 1)) continue; g.fillStyle = p.c;
      if (p.k === 0) { g.beginPath(); g.arc(p.x, p.y, p.r * (1 - q), 0, 7); g.fill(); }
      else if (p.k === 1) { const r = p.r * (q < .3 ? .6 + q * 1.4 : 1.02 - (q - .3) * 1.4); if (r > .5) { g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(p.x, p.y, max(0, r - 2.4), 0, 7); g.fillStyle = p.c; g.fill(); } }
      else if (p.k === 2) { const v = hypot(p.vx, p.vy) || 1, l = p.r * (1 - q); g.strokeStyle = p.c; g.lineWidth = 4 * (1 - q); g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx / v * l, p.y - p.vy / v * l); g.stroke(); }
      else if (p.k === 3) { const r = p.r * (.55 + min(1, q * 3) * .5); g.save(); g.translate(p.x, p.y); g.rotate(p.a * .1); star(g, 0, 0, r * 1.14, 9, .55, p.r); g.fillStyle = INK; g.fill(); star(g, 0, 0, r, 9, .55, p.r); g.fillStyle = p.c; g.fill(); star(g, 0, 0, r * .55, 9, .55, p.r + 1); g.fillStyle = p.c === PAPER ? YEL : PAPER; g.fill(); g.restore(); }
      else if (p.k === 4) { g.strokeStyle = p.c; g.lineWidth = 9 * (1 - q); g.beginPath(); g.ellipse(p.x, p.y, p.r * (.3 + q), p.r * (.3 + q) * .42, 0, 0, 7); g.stroke(); }
      else if (p.k === 5) { g.beginPath(); g.arc(p.x, p.y, p.r * (1 - q * .6), 0, 7); g.fill(); }
      else { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, abs(cos(p.a * 1.7)) * .8 + .2); g.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); g.restore(); } }
  }
  drawWords(g, dt) { g.textAlign = 'center'; for (const w of this.words) { w.t += dt; const p = w.t / (w.big ? .8 : .55), s = (p < .16 ? .4 + p / .16 * .85 : p < .3 ? 1.25 - (p - .16) * 1.8 : 1) * (p > .8 ? (1 - p) * 5 : 1); if (s <= 0) continue; g.save(); g.translate(w.x, w.y - p * 24); g.rotate(w.r); const z = s * clamp(.75 / this.cam.z, .9, 1.7); g.scale(z, z); g.font = `${w.s}px Holtwood`; g.lineJoin = 'round'; g.strokeStyle = PAPER; g.lineWidth = 17; g.strokeText(w.txt, 0, 0); g.strokeStyle = INK; g.lineWidth = 9; g.strokeText(w.txt, 0, 0); poster(g, w.txt, 0, 0, w.s, w.c, INK, .07); g.restore(); } this.words = this.words.filter(w => w.t < (w.big ? .8 : .55)); }

  tag(g, f, i, dt) {
    const s = this.slots[i], z = 1 / this.cam.z, h = FIGHTERS[s.k].h + (f.st === ST.RESP ? 100 : 0), y = f.y - h - (s.k === 2 || s.k === 0 ? 30 : 24) - (f.itk === 2 ? 40 : 0); g.save(); g.textAlign = 'center'; const me = i === this.me; g.font = `${me ? 17 : 15}px Sofia9`; const txt = me ? 'Tú' : s.name, w = g.measureText(txt).width + 14, P = this.pup[i], X = f.x * this.cam.z, Y = y * this.cam.z; let up = 0; // si dos rótulos se enciman, el de atrás sube
    for (let n = 0; n < 5; n++) { const r = this.tagR.find(r => abs(r.x - X) < (r.w + w) / 2 && abs(r.y - Y + up) < 21); if (!r) break; up = Y - r.y + 22; }
    this.tagR.push({ x: X, y: Y - up, w }); P.up = (P.up || 0) + (up - (P.up || 0)) * min(1, dt * 14); g.translate(f.x, y - P.up * z); g.scale(z, z);
    g.fillStyle = me ? INK : SLOT[i]; g.fillRect(-w / 2, -19, w, 19); if (me) { g.beginPath(); g.moveTo(-7, -1); g.lineTo(7, -1); g.lineTo(0, 8); g.fill(); } g.fillStyle = me ? YEL : PAPER; g.fillText(txt, 0, -4.5);
    const b = this.bub.get(i); if (b) { b.t += dt; if (b.t > 2.4) this.bub.delete(i); else { const k = min(1, b.t * 7), e = EMOTES[b.n]; g.translate(0, -30); g.scale(k, k); g.font = '20px sans-serif'; const bw = g.measureText(e).width + 26; g.fillStyle = INK; g.beginPath(); g.roundRect(-bw / 2 - 3, -39, bw + 6, 40, 12); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.roundRect(-bw / 2, -36, bw, 34, 10); g.fill(); g.fillStyle = INK; g.fillText(e, 0, -12); } } g.restore();
  }
  pointers(g, st) { // luchadores fuera de cuadro: su retrato en el borde
    const c = this.cam, m = 38; st.f.forEach((f, i) => { if (!this.pup[i] || f.st === ST.DEAD || f.st === ST.OUT) return; const X = c.cx + (f.x - c.x) * c.z, Y = c.cy + (f.y - 45 - c.y) * c.z; if (X > this.pad - 5 && X < this.W + 5 && Y > -10 && Y < this.H + 10) return; const x = clamp(X, this.pad + m, this.W - m), y = clamp(Y, m + 6, this.H - m - 90); g.fillStyle = INK; g.beginPath(); g.arc(x, y, 31, 0, 7); g.fill(); g.fillStyle = SLOT[i]; g.beginPath(); g.arc(x, y, 27, 0, 7); g.fill(); const k = this.slots[i].k + '/' + this.slots[i].pal; let h = this.heads.get(k); if (!h) { h = mk(1, 1); portrait(h, this.slots[i].k, this.slots[i].pal, 60); this.heads.set(k, h); } g.drawImage(h, x - 25, y - 28, 50, 50); });
  }
  // Baja la resolución si el equipo no llega
  adapt(ms) { if (ms > 100) return; this.avg += (ms - this.avg) * .03; this.wait = (this.wait || 0) + 1; if (this.wait < 100) return; if (this.avg > 21 && this.q > .5) { this.q = max(.5, this.q - .15); this.wait = 0; this.resize(); } else if (this.avg < 17.2 && this.q < 1 && this.wait > 900) { this.q = min(1, this.q + .1); this.wait = 0; this.resize(); } }
}
