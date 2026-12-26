// Todo lo que pasa en el viaje: la casa, el camino, los bichos, los jefes y los golpes. Corre en el anfitrión.
// Los bichos se mueven en el marco de la casa (x relativa a ella), así la casa puede ir rápido o lento sin dejarlos atrás.
import { GROUND, CROUCH, FY, SPOTS, STATIONS, ST, CARRY, CANNON, NET, SHIELD, umbrella, WALK, HOUSE_G, HOUSE_J, FOE_HP, FOE_R, ATK_T, REGIONS, makeRoad, clamp, near } from './data.js';
import { stepCrew, contextOf, stun, newCrew, travel } from './crew.js';
import { think } from './bots.js';
// Según cuántas personas: cuánto aprieta el viaje y cuánto duele cada golpe (por dificultad). La gente rinde menos que un bot mientras aprende,
// así que con más personas y menos bots los golpes duelen menos. LAST: con la casa por caerse, los tablones aguantan algo más.
const PEOPLE = [.94, .84, .85, .87, .9], SOFT = [[.85, .58, .42, .31, .22], [1, .68, .54, .44, .37], [1, .7, .72, .76, .8]], LAST = [.5, .7, 1], LVL = [.76, 1.06, 1.18], TAU = Math.PI * 2;

export class World {
  constructor({ seed = 1, level = 1, people = 1, rnd = Math.random, ups = [], hp, region = 0, x = 0, stars = 0, boss = false, crew } = {}) {
    this.rnd = rnd; this.seed = seed; this.level = level; this.ups = new Set(ups); this.id = 1; this.ev = []; this.t = 0; this.stars = stars;
    this.crew = crew || [0, 1, 2, 3].map(newCrew); this.setPeople(people);
    this.house = { x, vx: 0, y: 0, vy: 0, cr: 0, hp: 100, max: 100 + (this.ups.has('vigas') ? 30 : 0), steam: 55, coal: 12 }; if (hp) this.house.hp = Math.min(this.house.max, hp);
    this.fire = SPOTS.map(() => 0); this.leak = SPOTS.map(() => 0); this.umb = { a: 0, cd: 0, bash: 0, open: false }; this.cat = { x: 200, f: 1, m: 0, t: 6, s: -1 };
    this.start(region, x, boss);
  }
  has(k) { return this.ups.has(k); }
  setPeople(n) { this.people = n; this.soft = SOFT[this.level][clamp(n, 0, 4)]; this.k = PEOPLE[clamp(n, 0, 4)] * LVL[this.level] * [.86, 1, 1.06][this.r || 0]; }
  start(r, x = 0, boss = false) {
    this.r = r; this.R = REGIONS[r]; this.setPeople(this.people); this.road = makeRoad(this.seed, r).map(f => ({ ...f, hp: f.k === 'wall' ? Math.round(9 + 4 * this.k + r * 2) : 1, done: f.x < x + 200 ? 1 : 0 }));
    Object.assign(this.house, { x: boss ? this.R.len : x, vx: 0, y: 0, vy: 0, cr: 0 }); this.foes = []; this.shots = []; this.loot = []; this.boss = null; this.net = { s: 0, x: 0, y: 0, vx: 0, vy: 0, got: null, d: 0 };
    this.wave = 7; this.gift = 5; this.storm = this.house.x - 1700; this.stormT = 3; this.fallT = 0; this.cd = 0; this.won = false; this.lost = false; this.calm = 0;
    if (this.has('despensa')) this.house.coal = 40; else if (r) this.house.coal = Math.max(this.house.coal, 12);
    for (const c of this.crew) { c.st = -1; }
  }
  E(...a) { this.ev.push(a.map(v => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))); }
  seats() { const s = [0, 0, 0, 0, 0, 0]; for (const c of this.crew) if (c.st >= 0) s[c.st] = 1; return s; }
  view() { return { fire: this.fire, leak: this.leak, coal: this.house.coal, seats: this.seats() }; }
  lift() { return this.house.y - this.house.cr * CROUCH; } // cuánto está la casa por encima de lo normal
  at(i) { return this.crew.find(c => c.st === i); }
  prog() { return clamp(this.house.x / this.R.len, 0, 1); }

  // ---------- Daños ----------
  grit() { return this.soft * (this.house.hp < this.house.max * .35 ? LAST[this.level] : 1); }
  hurt(n, x, y, kind, chance = 1) {
    const h = this.house; if (this.won || this.lost) return; n *= 1.25 * Math.sqrt(this.k) * this.grit(); h.hp -= n; this.E('hurt', x, y, n);
    if (kind && this.rnd() < chance) { const arr = kind === 'fire' ? this.fire : this.leak, ly = y + this.lift(); let b = -1, d = 1e9; SPOTS.forEach((s, i) => { if (arr[i] || (kind === 'fire' && this.leak[i])) return; const q = Math.hypot(s.x - x, (FY[s.f] - 60 - ly) * 1.4) + this.rnd() * 60; if (q < d) { d = q; b = i; } }); if (b >= 0) kind === 'fire' ? this.ignite(b) : this.hole(b); }
    if (h.hp <= 0) { h.hp = 0; this.lost = true; }
  }
  ignite(i) { if (this.fire[i] || this.leak[i]) return; this.fire[i] = 1; this.E('fire', i); }
  hole(i) { if (this.leak[i]) return; this.leak[i] = this.has('martillo') ? 2 : 4; if (this.fire[i]) { this.fire[i] = 0; this.E('out', i); } this.E('leak', i); }
  covers(x, y) { if (!this.umb.open) return false; const U = umbrella(this.umb.a), R = this.shieldR(), ux = U.x, uy = U.y - this.lift(), dx = x - ux, dy = y - uy; return dx * dx + dy * dy < R * R && dx * U.nx + dy * U.ny > -70; }
  roofed(x) { if (!this.umb.open || Math.abs(this.umb.a) > 1.15) return false; return Math.abs(umbrella(this.umb.a).x - x) < this.shieldR() + 25; }
  shieldR() { return SHIELD.r * (this.has('hierro') ? 1.42 : 1); }
  inside(x, y) { const l = y + this.lift(); return l < 10 && (l > -300 ? Math.abs(x) < 385 : l > -455 ? Math.abs(x) < 315 : l > -520 && Math.abs(x) < 150); }

  // ---------- Lo que hace cada tripulante ----------
  act(c) {
    if (c.cool > 0 || this.lost) return; const q = contextOf(c, this.view()), h = this.house, i = c.slot; if (!q) return; c.cool = .16;
    switch (q.k) {
      case 'leave': c.st = -1; c.hold = c.mv = c.cr = 0; break;
      case 'coal': if (c.st < 0) { h.coal--; c.carry = CARRY.carbon; this.E('take', i, 1); } break;
      case 'feed': c.carry = 0; h.steam = Math.min(100, h.steam + 14); c.s.coal++; this.E('feed', i); break;
      case 'bucket': case 'fill': c.carry = CARRY.cubo; c.n = this.has('cubo') ? 4 : 2; this.E('take', i, 2); break;
      case 'hammer': c.carry = CARRY.martillo; this.E('take', i, 3); break;
      case 'douse': { c.n--; const S = SPOTS[q.s]; c.f = S.x < c.x ? -1 : 1; this.E('splash', S.x, FY[S.f], i); SPOTS.forEach((s, j) => { if (this.fire[j] && s.f === S.f && Math.abs(s.x - S.x) < (this.has('cubo') ? 200 : 30)) { this.fire[j] = 0; c.s.douse++; h.hp = Math.min(h.max, h.hp + 1); this.E('out', j); } }); break; }
      case 'fix': c.cool = .27; this.leak[q.s]--; c.f = SPOTS[q.s].x < c.x ? -1 : 1; if (this.leak[q.s] <= 0) { this.leak[q.s] = 0; c.s.fix++; h.hp = Math.min(h.max, h.hp + 3); this.E('fix', q.s, i); } else this.E('tap', q.s, i); break;
      case 'sit': { const o = this.at(q.i); if (o && !o.bot) { c.cool = .4; break; } if (o) o.st = -1; if (c.carry) c.carry = 0; Object.assign(c, { st: q.i, hold: 0, mv: 0, cr: 0, vx: 0, vy: 0, aim: q.i === ST.canon ? .9 : q.i === ST.red ? 1.1 : this.umb.a }); this.E('sit', i, q.i); break; }
      case 'drop': c.carry = 0; this.E('drop', i); break;
    }
  }
  press(c) { // botón principal estando en una estación
    if (this.lost) return;
    if (c.st === ST.patas) this.jump(c); else if (c.st === ST.red) this.throwNet(c); else if (c.st === ST.paraguas) this.bash(c);
  }
  jump(c) { const h = this.house; if (h.y > 0 || h.vy || this.fallT > 0) return; if (h.steam < 2) return this.E('dry'); h.vy = HOUSE_J * (this.has('zancos') ? 1.12 : 1); h.steam = Math.max(0, h.steam - 2.5); if (c.mv > 0) h.vx = Math.max(h.vx, 225); this.E('jump'); }
  throwNet(c) { const n = this.net; if (n.s) return; const v = this.has('larga') ? 1250 : 950; Object.assign(n, { s: 1, x: NET.x, y: NET.y - this.lift(), vx: Math.sin(c.aim) * v, vy: -Math.cos(c.aim) * v, d: 0, got: null }); this.E('net', n.x, n.y, c.aim); }
  bash(c) {
    const u = this.umb; if (u.cd > 0) return; u.cd = 1.5; u.bash = .22; const U = umbrella(u.a), y = U.y - this.lift(); this.E('bash', U.x, y, u.a);
    for (const f of this.foes) if (Math.hypot(f.x - U.x - U.nx * 60, f.y - y - U.ny * 60) < this.shieldR() + 70) { f.stun = 1.6; f.vx = U.nx * 420; f.vy = U.ny * 420 - 60; f.m = 0; f.t = 2; this.damage(f, 1, c); }
    for (const s of this.shots) if (s.k !== 'bala' && s.k !== 'rayo' && Math.hypot(s.x - U.x, s.y - y) < this.shieldR() + 80) { s.dead = 1; c.s.block++; this.E('block', s.x, s.y); }
  }
  damage(f, n, by) { f.hp -= n; this.E('hit', f.x, f.y, f.id); if (f.hp <= 0 && !f.dead) { f.dead = 1; if (by) by.s.kill++; this.E('kill', f.x, f.y, f.k); if (this.rnd() < .22) this.addLoot(this.rnd() < .5 ? 'estrella' : 'carbon', f.x, f.y); } }

  // ---------- Paso de la simulación ----------
  tick(dt) {
    this.t += dt; const h = this.house; if (this.lost) return;
    for (const c of this.crew) { c.cool -= dt; c.inv -= dt; if (c.bot) think(this, c, dt); }
    this.walk(dt); this.stations(dt); this.damages(dt); this.sky(dt); this.stepShots(dt); this.stepLoot(dt); this.stepNet(dt); this.stepCat(dt);
    if (this.boss) this.stepBoss(dt); else { this.stepStorm(dt); if (h.x >= this.R.len && h.y === 0) this.enterBoss(); }
  }
  walk(dt) {
    const h = this.house, c = this.at(ST.patas), kites = this.foes.filter(f => f.k === 'cometa' && f.m === 1).length;
    if (this.fallT > 0) { this.fallT -= dt; h.vx = 95; h.x += h.vx * dt; if (this.fallT <= 0) { h.y = 0; h.vy = 0; this.E('land', 1); } else h.y = -120 * Math.sin(Math.PI * clamp(this.fallT / 1.9, 0, 1)); return; }
    const mv = c ? c.mv : 0, pow = h.steam > 0 ? .62 + .38 * Math.min(1, h.steam / 45) : .2, V = WALK * (this.has('zancos') ? 1.16 : 1) * pow * (1 - .5 * h.cr) * (kites ? Math.max(.3, 1 - .35 * kites) : 1);
    h.cr = near(h.cr, c && c.cr && h.y === 0 ? 1 : 0, dt * 4.5);
    if (h.y > 0 || h.vy > 0) { h.vy -= HOUSE_G * dt; h.y += h.vy * dt; if (h.y <= 0) { h.y = 0; h.vy = 0; h.vx = Math.min(h.vx, V); this.E('land', 0); } } else h.vx = near(h.vx, mv > 0 ? V : mv < 0 ? -55 : 0, 190 * dt);
    h.x += h.vx * dt; if (h.x < 0) h.x = 0; if (this.boss) h.x = Math.max(this.R.len - 200, h.x);
    h.steam = Math.max(0, h.steam - dt * (.35 + (Math.abs(h.vx) > 20 ? 1.5 : 0)) * (this.has('caldera') ? .67 : 1));
    this.coalT = (this.coalT || 0) + dt; if (this.coalT > 5) { this.coalT = 0; if (h.coal < 4) h.coal++; }
    for (const f of this.road) {
      if (f.done) continue; const d = f.x - h.x; if (d > 700) break;
      if (f.k === 'gap') { if (h.y < 12 && d < 0 && -d < f.w && h.vy <= 0) { this.fallT = 1.9; f.done = 1; this.E('fall'); this.hurt(11, 60, 0, 'leak'); this.hurt(3, -200, 0, 'leak'); this.shakeCrew(); } else if (-d > f.w + 20) f.done = 1; }
      else if (f.k === 'log') { if (Math.abs(d) < 105 && h.y < 45) { f.done = 2; h.vx = -40; this.E('crash', f.x); this.hurt(7, 100, 0, 'leak', .6); this.shakeCrew(); } else if (d < -110) f.done = 1; }
      else if (f.k === 'hang') { if (Math.abs(d) < 170 && h.cr < .55) { f.done = 2; h.vx = 0; this.E('crash', f.x); this.hurt(8, 0, FY[3], 'leak'); this.shakeCrew(3); } else if (d < -190) f.done = 1; }
      else if (f.k === 'wall' && d < 530) { h.x = f.x - 530; if (h.vx > 0) h.vx = 0; }
    }
  }
  shakeCrew(floor = -1) { for (const c of this.crew) if (c.st < 0 && c.inv <= 0 && (floor < 0 || c.fl === floor)) this.knock(c, c.f); }
  knock(c, dir) { c.inv = 1.6; if (c.carry === CARRY.carbon) c.carry = 0; this.E('stun', c.slot, dir); if (c.bot) stun(c, dir); }
  stations(dt) {
    const h = this.house, g = this.at(ST.canon); this.cd -= dt;
    if (g && g.hold && this.cd <= 0) {
      this.cd = h.steam > 1 ? .48 : 1.1; h.steam = Math.max(0, h.steam - .4); const a = clamp(g.aim, CANNON.lo, CANNON.hi);
      for (const o of this.has('gemelo') ? [-.055, .055] : [0]) { const x = CANNON.x + Math.sin(a + o) * CANNON.len, y = CANNON.y - Math.cos(a + o) * CANNON.len - this.lift(); this.shots.push({ id: this.id++, k: 'bala', x, y, vx: Math.sin(a + o) * 980, vy: -Math.cos(a + o) * 980, t: 2.2, by: g }); }
      this.E('shot', CANNON.x + Math.sin(a) * CANNON.len, CANNON.y - Math.cos(a) * CANNON.len - this.lift(), a);
    }
    const p = this.at(ST.paraguas), u = this.umb; u.open = !!p; u.cd -= dt; u.bash -= dt; if (p) u.a = near(u.a, clamp(p.aim, -SHIELD.max, SHIELD.max), 3.6 * dt);
  }
  damages(dt) {
    const h = this.house, k = Math.sqrt(this.k); let d = 0; this.spread = (this.spread || 0) + dt;
    for (let i = 0; i < SPOTS.length; i++) { if (this.leak[i]) d += .26; if (this.fire[i]) { this.fire[i] = Math.min(3, this.fire[i] + dt * .12); d += .34 + .16 * this.fire[i]; const s = SPOTS[i]; for (const c of this.crew) if (c.inv <= 0 && c.st < 0 && c.lad < 0 && c.fl === s.f && Math.abs(c.x - s.x) < 27 && c.y > FY[s.f] - 34) { this.knock(c, c.x < s.x ? -1 : 1); } } }
    if (this.spread > 7.5) { this.spread = 0; const on = SPOTS.map((_, i) => i).filter(i => this.fire[i] > 1.6); if (on.length && on.length < 7) { const i = on[Math.floor(this.rnd() * on.length)], j = [i - 1, i + 1].filter(q => SPOTS[q] && SPOTS[q].f === SPOTS[i].f && !this.fire[q]); if (j.length) this.ignite(j[Math.floor(this.rnd() * j.length)]); } }
    if (d) { h.hp -= d * k * this.grit() * dt; if (h.hp <= 0) { h.hp = 0; this.lost = true; } }
  }
  stepStorm(dt) {
    const h = this.house; this.storm = Math.max(this.storm + (56 + 6 * this.k) * dt, h.x - 2300); const inS = this.storm > h.x - 430; if (inS && !this.wet) this.E('storm'); this.wet = inS;
    if (inS) { this.stormT -= dt; if (this.stormT <= 0) { this.stormT = 3.4 / this.k; this.bolt(-250 + this.rnd() * 500, 1.5); } }
  }
  bolt(x, t = 1.7) { this.shots.push({ id: this.id++, k: 'rayo', x, y: -700, vx: 0, vy: 0, t }); }

  // ---------- Bichos ----------
  sky(dt) {
    if (!this.boss) {
      this.wave -= dt; const h = this.house, left = this.R.len - h.x;
      if (this.wave <= 0 && left > 500 && this.foes.length < 6 + this.r * 2) { const p = this.prog(), n = 1 + (this.rnd() < (.15 + p * .7 + this.r * .2) * this.k ? 1 : 0) + (this.rnd() < (p * .6 + this.r * .15 - .2) * this.k ? 1 : 0); for (let i = 0; i < n; i++) this.spawn(null, i); this.wave = this.R.every * (.8 + this.rnd() * .5) / this.k * (1.15 - p * .3); }
      this.gift -= dt; if (this.gift <= 0) { this.gift = 8 + this.rnd() * 5; const q = this.rnd(); this.addLoot(h.coal < 6 || q < .42 ? 'carbon' : q < .66 ? 'caja' : 'estrella'); }
    }
    for (const f of this.foes) this.stepFoe(f, dt);
    this.foes = this.foes.filter(f => !f.dead && f.life > 0);
  }
  spawn(kind, i = 0) {
    if (!kind) { let s = 0; for (const k in this.R.foes) s += this.R.foes[k]; let q = this.rnd() * s; for (const k in this.R.foes) if ((q -= this.R.foes[k]) <= 0) { kind = k; break; } }
    const side = kind === 'cuervo' && this.rnd() < .3 ? -1 : 1, f = { id: this.id++, k: kind, x: side * (1050 + i * 130), y: -480 - this.rnd() * 220, vx: 0, vy: 0, hp: FOE_HP[kind], t: 1.6 + this.rnd() * 1.4, m: 0, n: 0, stun: 0, life: 45, hx: side * (430 + this.rnd() * 260), hy: -430 - this.rnd() * 230 };
    if (kind === 'nube') { f.hy = -625; f.hx = -180 + this.rnd() * 360; } else if (kind === 'polilla') { f.hy = -590 - this.rnd() * 40; f.hx = -220 + this.rnd() * 440; } else if (kind === 'pez') { f.hx = 560 + this.rnd() * 200; f.hy = -330 - this.rnd() * 220; } else if (kind === 'cometa') { f.hx = 440; f.hy = -120 - this.rnd() * 240; }
    if (this.boss && kind === 'pez') { f.hx = 300 + this.rnd() * 60; f.hy = -610; } // que no se esconda detrás del jefe
    this.foes.push(f); return f;
  }
  stepFoe(f, dt) {
    f.life -= dt; f.t -= dt; if (f.stun > 0) { f.stun -= dt; f.vy += 260 * dt; f.vx *= 1 - dt * 1.5; f.x += f.vx * dt; f.y = Math.min(f.y + f.vy * dt, GROUND - 40); return; }
    const go = (x, y, s) => { const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy) || 1, v = Math.min(s, d * 2.4); f.vx += (dx / d * v - f.vx) * Math.min(1, dt * 3.2); f.vy += (dy / d * v - f.vy) * Math.min(1, dt * 3.2); f.x += f.vx * dt; f.y += f.vy * dt; return d; };
    const bye = f.life < 6;
    if (f.k === 'cuervo') {
      if (f.m === 0) { go(f.hx + Math.sin(this.t * 1.3 + f.id) * 60, f.hy + Math.cos(this.t * 1.7 + f.id) * 40, bye ? 500 : 330); if (bye) f.hx = -1500; else if (f.t <= 0 && Math.abs(f.x) < 760) { f.m = 1; f.t = .85; const s = SPOTS[Math.floor(this.rnd() * SPOTS.length)]; f.tx = s.x * .9; f.ty = FY[s.f] - 60; } }
      else if (f.m === 1) { f.vx *= 1 - 4 * dt; f.vy = -40; f.y += f.vy * dt; f.x += f.vx * dt; if (f.t <= 0) { const y = f.ty - this.lift(), d = Math.hypot(f.tx - f.x, y - f.y) || 1; f.vx = (f.tx - f.x) / d * 640; f.vy = (y - f.y) / d * 640; f.m = 2; f.t = 2.2; } }
      else if (f.m === 2) {
        f.x += f.vx * dt; f.y += f.vy * dt;
        if (this.covers(f.x, f.y)) { const c = this.at(ST.paraguas); if (c) c.s.block++; this.E('block', f.x, f.y); f.stun = 1.8; f.vx *= -.5; f.vy = -120; f.m = 0; f.t = 3; this.damage(f, 1, c); }
        else if (this.inside(f.x, f.y)) { this.hurt(4, f.x, f.y, 'leak', .85); f.m = 0; f.n++; f.t = 2.4 + this.rnd() * 2; f.vx *= -.6; f.vy = -260; f.hx = -f.hx; if (f.n > 2) f.life = 6; } else if (f.t <= 0) { f.m = 0; f.t = 2; }
      }
    } else if (f.k === 'polilla') { if (bye) f.hx = -1500; const d = go(f.hx + Math.sin(this.t * .9 + f.id) * 150, f.hy + Math.sin(this.t * 2.3) * 26, 260); if (f.t <= 0 && Math.abs(f.x) < 330 && d < 260) { f.t = 3.6 / Math.sqrt(this.k); this.shots.push({ id: this.id++, k: 'brasa', x: f.x, y: f.y + 34, vx: 0, vy: 40, t: 5 }); } }
    else if (f.k === 'nube') { go(f.hx, f.hy, 210); if (f.m === 0 && f.t <= 0 && Math.abs(f.x - f.hx) < 40) { f.m = 1; f.t = 2.5; this.bolt(f.x, 2.5); } else if (f.m === 1 && f.t <= 0) { f.m = 0; f.t = 1.6; if (++f.n > 2 || bye) { f.hx = -1500; f.t = 99; } else f.hx = -260 + this.rnd() * 520; } if (f.hx < -1400 && f.x < -1100) f.life = 0; }
    else if (f.k === 'pez') { if (bye) f.hx = 1500; go(f.hx + Math.sin(this.t + f.id) * 50, f.hy + Math.sin(this.t * 1.6 + f.id) * 60, 240); if (f.m === 0 && f.t <= 0 && f.x < 860 && !bye) { f.m = 1; f.t = .8; } else if (f.m === 1 && f.t <= 0) { f.m = 0; f.t = 3.4 / Math.sqrt(this.k); this.lob(f.x - 40, f.y, 'aceite'); } }
    else if (f.k === 'cometa') { if (f.m === 0) { const d = go(f.hx, f.hy - this.lift(), 300); if (d < 40 && this.covers(f.x, f.y)) { f.stun = 1; f.vx = 300; } else if (d < 26) { f.m = 1; this.E('hit', f.x, f.y, f.id); } } else { f.x = f.hx + Math.sin(this.t * 3 + f.id) * 6; f.y = f.hy - this.lift(); f.life += dt; } }
  }
  lob(x, y, k) { const T = 1.5 + this.rnd() * .3, s = SPOTS[Math.floor(this.rnd() * SPOTS.length)], g = 420, tx = s.x, ty = FY[s.f] - 50; this.shots.push({ id: this.id++, k, x, y, vx: (tx - x) / T, vy: (ty - y - g * T * T / 2) / T, t: 4 }); }
  stepShots(dt) {
    const shield = this.at(ST.paraguas);
    for (const s of this.shots) {
      s.t -= dt;
      if (s.k === 'rayo') { if (s.t <= 0) { s.dead = 1; const b = this.roofed(s.x); this.E('bolt', s.x, b ? 1 : 0); if (b) { if (shield) shield.s.block++; } else if (this.has('pararrayos')) { this.house.steam = Math.min(100, this.house.steam + 14); this.hurt(1.5, s.x, FY[3]); } else { this.hurt(6, s.x, FY[2] - 20, 'fire'); for (const c of this.crew) if (c.fl === 3 && c.st < 0 && Math.abs(c.x - s.x) < 70 && c.inv <= 0) this.knock(c, c.x < s.x ? -1 : 1); } } continue; }
      if (s.t <= 0 || s.y > GROUND) { s.dead = 1; if (s.y > GROUND) this.E('boom', s.x, GROUND, 0); continue; }
      s.vy += (s.k === 'bala' ? 340 : s.k === 'aceite' ? 420 : s.k === 'brasa' ? 160 : 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.k === 'bala') {
        for (const f of this.foes) if (!f.dead && Math.hypot(f.x - s.x, f.y - s.y) < FOE_R[f.k] + 16) { s.dead = 1; f.vx += s.vx * .12; if (s.by) s.by.s.hits++; this.damage(f, 1, s.by); this.E('boom', s.x, s.y, 1); break; }
        if (!s.dead) for (const o of this.shots) if ((o.k === 'brasa' || o.k === 'aceite') && Math.hypot(o.x - s.x, o.y - s.y) < 44) { o.dead = s.dead = 1; this.E('boom', o.x, o.y, 1); break; }
        if (!s.dead && this.boss) this.hitBoss(s);
        if (!s.dead) for (const w of this.road) if (w.k === 'wall' && !w.done) { const wx = w.x - this.house.x; if (wx > 900) break; if (Math.abs(s.x - wx) < 60 && s.y > -330) { s.dead = 1; if (s.by) s.by.s.hits++; w.hp--; this.E('wall', wx, s.y, w.hp <= 0 ? 1 : 0); if (w.hp <= 0) w.done = 2; break; } }
      } else if (this.covers(s.x, s.y)) { s.dead = 1; if (shield) shield.s.block++; this.E('block', s.x, s.y); }
      else if (this.inside(s.x, s.y)) { s.dead = 1; if (s.k === 'pluma') this.hurt(2.6, s.x, s.y, 'leak', .34); else if (s.k === 'granizo') this.hurt(2.4, s.x, s.y, 'leak', .4); else this.hurt(2.5, s.x, s.y, 'fire'); }
    }
    this.shots = this.shots.filter(s => !s.dead);
  }

  // ---------- Red y regalos ----------
  addLoot(k, x = 1050, y = -40 - this.rnd() * 330) { this.loot.push({ id: this.id++, k, x, y, vy: 0, p: this.rnd() * TAU }); }
  stepLoot(dt) { for (const l of this.loot) { if (l.held) continue; l.x -= (72 + Math.max(0, this.house.vx) * .55) * dt; l.y += Math.sin(this.t * 1.6 + l.p) * 22 * dt; if (l.y < -430) l.y += 40 * dt; if (l.y > 90) l.y -= 40 * dt; if (l.x < 30 && !this.netted(l)) l.y -= 260 * dt; if (l.x < -1100 || l.y < -1000) l.dead = 1; } this.loot = this.loot.filter(l => !l.dead); }
  netted(l) { return this.net.got === l; }
  stepNet(dt) {
    const n = this.net, R = this.has('larga') ? 74 : 50, hx = NET.x, hy = NET.y - this.lift(); if (!n.s) return;
    if (n.s === 1) {
      n.x += n.vx * dt; n.y += n.vy * dt; n.d += Math.hypot(n.vx, n.vy) * dt;
      const g = this.loot.find(l => Math.hypot(l.x - n.x, l.y - n.y) < R + 28) || this.foes.find(f => (f.k === 'cometa' || f.k === 'polilla' || f.k === 'cuervo') && Math.hypot(f.x - n.x, f.y - n.y) < R + 26); const b = this.boss;
      if (g) { n.got = g; n.s = 2; g.held = true; if (g.hp) { g.stun = 9; g.life = 9; } this.E('hit', n.x, n.y, g.id); }
      else if (b && b.k === 1 && b.mode === 'aviso' && b.atk === 'brillo' && Math.hypot(b.x - 118 - n.x, b.y - 150 - n.y) < R + 60) { n.s = 2; this.stagger(); }
      else if (n.d > NET.reach * (this.has('larga') ? 1.35 : 1) || n.y > GROUND) n.s = 2;
    } else {
      const dx = hx - n.x, dy = hy - n.y, d = Math.hypot(dx, dy), v = (this.has('larga') ? 1500 : 1050) * (n.got ? .72 : 1); if (d < v * dt + 8) { const g = n.got; n.s = 0; n.got = null; if (g) this.take(g); else this.E('miss'); } else { n.x += dx / d * v * dt; n.y += dy / d * v * dt; if (n.got) { n.got.x = n.x; n.got.y = n.y + 18; } }
    }
  }
  take(g) {
    const h = this.house, c = this.at(ST.red); if (c) c.s.loot++; g.dead = 1; const k = g.hp !== undefined ? 3 : g.k === 'carbon' ? 0 : g.k === 'caja' ? 1 : 2;
    if (k === 0) h.coal = Math.min(this.has('despensa') ? 48 : 24, h.coal + 5); else if (k === 1) { h.hp = Math.min(h.max, h.hp + 9); this.E('heal', 9); } else if (k === 2) this.stars++; else { if (c) c.s.kill++; this.E('kill', g.x, g.y, g.k); } this.E('got', k);
  }
  stepCat(dt) {
    if (!this.has('gato')) return; const c = this.cat; c.t -= dt; const F = FY; c.y ??= F[1]; c.fl ??= 1;
    if (c.m === 0) { if (c.t <= 0) { const l = this.leak.findIndex(v => v > 0); if (l >= 0) { c.s = l; c.m = 1; } else { c.t = 2; c.tx = -200 + this.rnd() * 400; } } if (c.tx !== undefined) { const d = c.tx - c.x; if (Math.abs(d) > 6) { c.f = Math.sign(d); c.x += c.f * 60 * dt; } } }
    else if (c.m === 1) { const s = SPOTS[c.s], d = s.x - c.x; if (!this.leak[c.s]) { c.m = 0; c.t = 1; } else if (c.fl !== s.f) { c.hop = (c.hop || 0) + dt; if (c.hop > .8) { c.fl += Math.sign(s.f - c.fl); c.hop = 0; c.x = clamp(c.x, -130, 130); this.E('cat', 1); } } else if (Math.abs(d) > 6) { c.f = Math.sign(d); c.x += c.f * 150 * dt; } else { c.m = 2; c.t = 3; } }
    else if (c.t <= 0) { if (this.leak[c.s]) { this.leak[c.s] = 0; this.house.hp = Math.min(this.house.max, this.house.hp + 3); this.E('fix', c.s, -1); this.E('cat', 0); } c.m = 0; c.t = 7; }
  }

  // ---------- Jefes ----------
  enterBoss() { const B = this.R.boss, hp = Math.round(B.hp * this.k * 1.05); this.boss = { k: this.r, name: B.name, x: 1250, y: -330, hp, max: hp, mode: 'entra', atk: null, t: 3.2, T: 3.2, n: 0, last: null, q: 0 }; this.foes.forEach(f => { f.life = Math.min(f.life, 5.9); }); this.gift = 6; this.E('boss', this.r); }
  open(t) { const b = this.boss; b.mode = 'abierta'; b.t = b.T = t; }
  stagger() { this.E('flash', 1); this.boss.y0 = this.boss.y; this.open(5); }
  hitBoss(s) {
    const b = this.boss; if (b.mode === 'muere' || b.mode === 'entra') return; const lure = b.k === 1 && b.mode === 'aviso' && b.atk === 'brillo';
    if (lure && Math.hypot(b.x - 118 - s.x, b.y - 150 - s.y) < 66) { s.dead = 1; if (s.by) s.by.s.hits++; b.q++; this.E('hit', s.x, s.y, 0); if (b.q >= 2) this.stagger(); return; }
    if (((b.x - s.x) / 1.15) ** 2 + (b.y - s.y) ** 2 > 145 * 145) return; s.dead = 1; const d = b.mode === 'abierta' ? 2 : 1; b.hp -= d; if (s.by) s.by.s.hits++; this.E('hit', s.x, s.y, d === 2 ? -2 : -1); this.E('boom', s.x, s.y, 1);
    if (b.hp <= 0) { b.hp = 0; b.mode = 'muere'; b.t = b.T = 3.4; this.shots = this.shots.filter(o => o.k === 'bala'); this.foes.forEach(f => (f.life = Math.min(f.life, 5.5))); this.E('bye', b.k); }
  }
  stepBoss(dt) {
    const b = this.boss, u = () => 1 - clamp(b.t / b.T, 0, 1), h = this.house, hard = b.hp < b.max * .5 ? .82 : 1; b.t -= dt;
    const home = () => { b.x += (620 + Math.sin(this.t * .7) * 45 - b.x) * Math.min(1, dt * 2.4); b.y += (-330 + Math.sin(this.t * 1.1) * 38 - b.y) * Math.min(1, dt * 2.4); };
    this.gift -= dt; if (this.gift <= 0) { this.gift = 13; this.addLoot(h.coal < 6 || this.rnd() < .5 ? 'carbon' : 'caja'); }
    b.w = (b.w ?? 13) - dt; if (b.w <= 0 && b.mode !== 'muere') { b.w = 13 / this.k; if (this.foes.length < 3 + b.k) this.spawn(null); }
    if (b.mode === 'entra') { home(); if (b.t <= 0) { b.mode = 'vuela'; b.t = b.T = 1.2; } }
    else if (b.mode === 'vuela') { home(); if (b.t <= 0) { const L = REGIONS[b.k].boss.atk.filter(a => a !== b.last && !(a === 'llama' && this.foes.length > 2)); b.atk = b.last = b.n === 0 ? REGIONS[b.k].boss.atk[0] : L[Math.floor(this.rnd() * L.length)]; b.n++; b.mode = 'aviso'; b.t = b.T = ATK_T[b.atk][0] * (hard < 1 ? .9 : 1); b.q = 0; b.ax = -210 + this.rnd() * 420; this.E('roar', b.k); } }
    else if (b.mode === 'aviso') {
      if (b.atk === 'bajo') { b.x += (820 - b.x) * dt * 2.2; b.y += (80 - b.y) * dt * 3; } else if (b.atk === 'alto') { b.x += (820 - b.x) * dt * 2.2; b.y += (-640 - b.y) * dt * 3; } else if (b.atk === 'traga') { b.x += (560 - b.x) * dt * 2; b.y += (-150 - b.y) * dt * 2; } else home();
      if (b.t <= 0) { b.mode = 'ataque'; b.t = b.T = ATK_T[b.atk][1]; b.hit = 0; b.q = 0; b.c = 0; if (b.atk === 'bajo' || b.atk === 'alto') { b.x0 = b.x; this.E('sweep', b.atk === 'bajo' ? 0 : 1); } }
    } else if (b.mode === 'ataque') {
      const p = u(), every = (n, f) => { while (b.q < n && p >= b.q / n) { f(b.q); b.q++; } };
      if (b.atk === 'plumas') { home(); every(3, j => { for (let i = -2; i <= 2; i++) { const a = Math.atan2(-230 - b.y, -b.x) + i * .13 + (j - 1) * .1; this.shots.push({ id: this.id++, k: 'pluma', x: b.x - 60, y: b.y, vx: Math.cos(a) * 470, vy: Math.sin(a) * 470, t: 4 }); } this.E('net', b.x, b.y, 9); }); }
      else if (b.atk === 'bajo' || b.atk === 'alto') { b.x = b.x0 + (-1250 - b.x0) * p; b.y += ((b.atk === 'bajo' ? 80 : -640) - b.y) * dt * 6; if (!b.hit && Math.abs(b.x) < 160) { if (b.atk === 'bajo' ? h.y < 60 : h.cr < .55) { b.hit = 1; this.E('crash', h.x); this.hurt(12, 40, b.atk === 'bajo' ? 0 : FY[3], 'leak'); this.hurt(2, -180, b.atk === 'bajo' ? 0 : FY[2], 'leak'); this.shakeCrew(); } } }
      else if (b.atk === 'llama') { home(); every(this.k > 1.05 ? 3 : 2, () => this.spawn('cuervo')); }
      else if (b.atk === 'aceite') { home(); every(5, () => this.lob(b.x - 120, b.y + 20, 'aceite')); }
      else if (b.atk === 'traga') { const leg = this.at(ST.patas); b.c += leg && leg.mv < 0 ? -dt * .6 : dt; b.x += (520 - b.x) * dt; if (b.c > 1.7 && !b.hit) { b.hit = 1; b.t = Math.min(b.t, .5); this.E('chomp'); this.hurt(12, 360, FY[1], 'leak'); this.hurt(2, 320, FY[0], 'leak'); this.shakeCrew(); } }
      else if (b.atk === 'brillo') { home(); every(1, () => { this.E('flash', 0); this.hurt(3, 200, FY[1], 'fire'); this.hurt(3, -100, FY[2], 'fire'); for (const c of this.crew) if (c.st < 0) this.knock(c, -1); }); }
      else if (b.atk === 'puno') { home(); if (p > .45 && !b.hit) { b.hit = 1; if (this.roofed(b.ax)) { this.E('fist', b.ax, 1); const c = this.at(ST.paraguas); if (c) c.s.block += 3; b.y0 = b.y; return this.open(4.5); } this.E('fist', b.ax, 0); this.hurt(11, b.ax, FY[2], 'leak'); this.hurt(2, b.ax, FY[1], 'leak'); this.shakeCrew(); } }
      else if (b.atk === 'rayos') { home(); every(hard < 1 ? 5 : 4, () => this.bolt(-290 + this.rnd() * 580, 1.5)); }
      else if (b.atk === 'granizo') { home(); every(14, () => { const a = 2.2 + this.rnd() * .5; this.shots.push({ id: this.id++, k: 'granizo', x: 150 + this.rnd() * 800, y: -900, vx: Math.cos(a) * 480, vy: Math.sin(a) * 560, t: 4 }); }); }
      if (b.t <= 0) { if (b.atk === 'bajo' || b.atk === 'alto') { b.x = 1150; b.y = -500; } this.open((b.atk === 'llama' ? .6 : 2.3) * hard); }
    } else if (b.mode === 'abierta') { home(); if (b.t <= 0) { b.mode = 'vuela'; b.t = b.T = 1.3 * hard; } }
    else if (b.mode === 'muere') { b.y += dt * 60 * (1 + u() * 5); if (b.t <= 0) this.won = true; }
  }
}
export { travel };
