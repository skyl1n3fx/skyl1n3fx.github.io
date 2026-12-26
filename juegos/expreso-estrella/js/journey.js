// El viaje visto por quien manda: carga, bandidos, estaciones, enganches y golpes. Sin DOM.
import { buildTrain, firstLoot, rng, ROUND, STOPS, WAGONS, VAL, TYPES, TUNNEL } from './train.js';
import { World, newRunner, LOW, TALL, HALF, DIRS } from './sim.js';
export const SIZE = 6, ST = { fall: 0, walk: 1, wind: 2, lunge: 3, stun: 4, fly: 5, saw: 6 };
export const BAD = [{ hp: 1, v: 165, h: 48, hw: 16 }, { hp: 3, v: 115, h: 74, hw: 25 }, { hp: 1, v: 210, h: 44, hw: 18 }]; // de cuerda, barril, volador
export const GOALS = [1200, 2400, 3600]; // puntos de toda la tripulación para una, dos y tres estrellas
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Journey {
  constructor(seed, keep) {
    this.train = buildTrain(seed); this.w = new World(this.train); this.rnd = rng(keep ? seed ^ keep.tick : seed ^ 0x51ce); this.loot = this.w.loot; this.loot.push(...(keep ? keep.loot : firstLoot(this.train))); this.nid = 1 + this.loot.reduce((m, l) => Math.max(m, l.id), 0);
    this.bad = []; this.nb = 1; this.nextBad = 9 * 60; this.stats = []; this.ev = this.w.events; this.crew = 0;
    for (let i = 0; i < SIZE; i++) { const W = this.train.wagons[1 + (i % 2)], p = newRunner(i, 0); p.x = W.x + 40 + i * 24; const f = this.w.floor(p.x, -1); p.y = f ?? 0; if (W.water || p.y > 0) p.x = W.x + 30 + i * 9, p.y = 0; this.w.players.push(p); this.stats.push({ bad: 0, saved: 0, falls: 0, stars: 0, shoves: 0 }); }
    if (keep) { this.w.det = keep.det.slice(); this.w.tailAt = keep.tailAt; this.nextBad = keep.tick + 240; this.w.at(keep.tick); keep.rows.forEach((r, i) => Object.assign(this.w.players[i], r)); }
    else this.star(0);
  }
  add(k, a, x, y, vx = 0, vy = 0, fl = 0, by = -1) { if (this.loot.length > 110) return; const l = { id: this.nid++, k, a, x, y, vx: Math.round(vx), vy: Math.round(vy), fl, by, lock: by >= 0 ? 45 : 14 }; this.loot.push(l); this.ev.push(['mas', l.id, k, a, Math.round(x), Math.round(y), l.vx, l.vy, fl]); }
  star(i) { const w = this.train.wagons[i]; this.add(3, 0, this.w.X[i] + (w.water ? 48 : 60), -92, 0, 0, 1); } // cada furgón de cola estrena una estrella
  spill(p, n, up = -480) { n = Math.min(n, p.n); if (!n) return 0; const each = p.val / p.n; let left = n; const y = Math.min(p.y - 30, -20), x = p.y > 60 && p.safe ? p.safe : p.x; while (left--) { const k = each >= 35 ? 3 : each >= 15 ? 2 : each >= 7.5 ? 1 : 0; this.add(k, 0, x, y, (this.rnd() - 0.5) * 520, up - this.rnd() * 260, 0, p.id); p.val = Math.max(0, p.val - VAL[k]); p.n--; } if (!p.n) p.val = 0; return n; }
  living() { return this.w.players.filter(p => !p.dead); }

  tick(moves) { // moves(i): lista de botones que toca aplicar a cada corredor en este instante
    const w = this.w; w.at(w.tick + 1); const t = w.tick;
    this.coupling(t); STOPS.forEach((s, k) => s === t && this.stop(k)); if (t > this.nextBad && t < ROUND - 300) this.board(t); if (t > 0 && t % 64 === 0 && w.eta(this.train.end) > 3 && this.loot.length - this.w.tail < 26) this.supply();
    for (const p of w.players) {
      const n = w.events.length; for (const b of moves(p.id)) w.step(p, b);
      for (const e of w.events.slice(n)) { if (e[0] === 'bonk') this.spill(p, Math.ceil(p.n / 3)); else if (e[0] === 'burn') this.spill(p, 1); }
      if (p.dead === 1) this.back(p); else if (!p.dead) { if (p.gw >= 0 && w.det[p.gw] < 0) p.safe = clamp(p.x, w.X[p.gw] + 60, w.X[p.gw] + this.train.wagons[p.gw].w - 60); if (p.y > 420) this.fell(p); }
    }
    for (const p of w.players) if (!p.dead) this.fight(p);
    for (let i = this.bad.length; i--;) if (this.robot(this.bad[i])) this.bad.splice(i, 1);
    for (let i = this.loot.length; i--;) { const l = this.loot[i]; if (l.lock > 0) l.lock--; w.stepLoot(l); if (l.y > 460) { this.loot.splice(i, 1); continue; } for (const p of w.players) if (!p.dead && p.stun <= 0 && Math.abs(p.x - l.x) < 36 && l.y > p.y - 84 && l.y < p.y + 22 && (l.lock <= 0 || (l.by !== p.id && l.lock < 34 && l.by >= 0))) { this.take(p, i, 0); break; } }
  }
  take(p, i, how) { const l = this.loot[i]; this.loot.splice(i, 1); p.n++; p.val += VAL[l.k]; if (l.k === 3) this.stats[p.id].stars++; this.ev.push(['toma', p.id, l.id, l.k, how]); }
  fell(p) { this.spill(p, Math.min(8, p.n), -560); p.n = p.val = 0; p.dead = 130; p.hk = p.stun = p.sl = p.pt = 0; p.gw = p.gp = -1; this.stats[p.id].falls++; this.ev.push(['cae', p.id, Math.round(p.x)]); }
  back(p) { const w = this.w, i = clamp(Math.max(w.tail + 1, w.over(p.safe || 0, 200)), 0, WAGONS), W = this.train.wagons[i]; p.dead = 0; p.x = w.X[i] + (W.water ? 50 : W.w * 0.45); p.y = -560; p.vx = 0; p.vy = 100; p.para = 1; p.inv = 150; p.wet = p.zero = 0; this.ev.push(['vuelve', p.id]); }

  coupling(t) {
    const w = this.w, i = w.tail; if (i >= WAGONS - 1) return;
    if (w.tailAt - t > 90 && this.bad.some(b => b.st === ST.saw && b.gw === i)) w.tailAt--;
    if (t < w.tailAt) return; w.det[i] = t; const left = WAGONS - 2 - i; w.tailAt = left > 0 ? t + Math.max(300, Math.round((ROUND - 240 - t) / left)) : ROUND * 2; w.at(t); this.ev.push(['suelta', i]); this.star(i + 1);
  }
  stop(k) {
    let all = 0, n = 0; const live = this.living(); for (const p of live) if (p.n) n++; const full = n === SIZE ? 25 : 0;
    for (const p of live) { if (p.n) { const v = p.val + full; p.bank += v; all += v; this.ev.push(['entrega', p.id, v, p.n]); } p.n = p.val = 0; } this.crew = this.w.players.reduce((s, p) => s + p.bank, 0); this.ev.push(['parada', k, all, full ? 1 : 0]);
    if (k < 3) for (let m = 0; m < 22; m++) this.supply();
  }
  supply() { // un bulto cae del cielo sobre alguno de los vagones que quedan
    const i = Math.min(WAGONS, this.w.tail + (this.w.tail < WAGONS - 1 ? 1 : 0) + Math.floor(this.rnd() * (WAGONS + 1 - this.w.tail))), W = this.train.wagons[i], q = this.rnd(); this.add(q < 0.3 ? 2 : q < 0.65 ? 1 : 0, TYPES.indexOf(W.type) % 7, W.x + W.w * (0.2 + this.rnd() * 0.6), -620 - this.rnd() * 260, 0, 60);
  }
  board(t) {
    const w = this.w, live = this.living(), wild = t > STOPS[1] && t < STOPS[1] + 20 * 60; this.nextBad = t + (wild ? 120 : 280 - Math.min(130, t / 60)) * (0.8 + this.rnd() * 0.5); if (this.bad.length >= (wild ? 8 : 6) || !live.length || w.eta(live[0].x) < 3.5) return;
    const p = live[Math.floor(this.rnd() * live.length)], i = clamp(w.over(p.x + 300 + this.rnd() * 700, 200), w.tail, WAGONS), W = this.train.wagons[i], q = this.rnd(), k = t > 40 * 60 && q < 0.22 ? 1 : t > 25 * 60 && q < 0.5 ? 2 : 0;
    const b = { id: this.nb++, k, x: W.x + W.w * (0.25 + this.rnd() * 0.5), y: -640, vx: 0, vy: 90, f: -1, st: k === 2 ? ST.fly : ST.fall, t: 0, hp: BAD[k].hp, n: 0, val: 0, gw: -1, gp: -1, age: 0 }; this.bad.push(b); this.ev.push(['aborda', b.id, k]);
  }

  // Empujones, barridos y ganchos lanzados
  fight(p) {
    const w = this.w, S = this.stats[p.id];
    if ((p.pt > 2 && p.pt < 12) || p.sl > 6) {
      const slide = p.pt <= 2, reach = slide ? 34 : 62;
      const hits = (x, y, h, hw) => (x - p.x) * p.fc > -14 && (x - p.x) * p.fc < reach + hw && y > p.y - TALL && y - h < p.y + 8;
      for (const q of w.players) if (q !== p && !q.dead && q.inv <= 0 && hits(q.x, q.y, q.cr ? LOW : TALL, HALF)) { q.vx = p.fc * (slide ? 330 : 660); q.vy = slide ? -260 : -350; q.stun = slide ? 22 : 30; q.inv = 62; q.hk = 0; q.sl = 0; q.gw = q.gp = -1; q.last = p.id; const n = this.spill(q, slide ? 1 : Math.min(4, Math.ceil(q.n / 3))); S.shoves++; this.ev.push(['golpe', q.id, p.id, n]); }
      for (const b of this.bad) if (!(b.no > w.tick) && hits(b.x, b.y, BAD[b.k].h, BAD[b.k].hw)) { b.no = w.tick + 16; this.smash(b, p, slide ? 1 : 1); }
    }
    if (p.hk === 2 && p.hl > 0 && p.hh < 14) {
      const a = p.hd / DIRS * Math.PI * 2, ax = Math.cos(a), ay = Math.sin(a), ox = p.x, oy = p.y - 44, touch = (x, y, r) => { const s = clamp((x - ox) * ax + (y - oy) * ay, 0, p.hl); return Math.hypot(ox + ax * s - x, oy + ay * s - y) < r; };
      for (let i = this.loot.length; i--;) if (touch(this.loot[i].x, this.loot[i].y - 14, 40) && this.loot[i].lock <= 0) { this.take(p, i, 1); p.hh = Math.max(p.hh, 11); }
      for (const q of w.players) if (q !== p && !q.dead && q.inv <= 0 && touch(q.x, q.y - 30, 38)) { const help = q.y > 34 || (q.gw < 0 && w.floor(q.x, q.y) === null), dx = p.x - q.x; q.vx = help ? dx * 1.35 : Math.sign(dx) * 560; q.vy = help ? -900 - Math.max(0, q.y - p.y) * 1.1 : -330; q.stun = help ? 4 : 20; q.inv = 50; q.hk = 0; q.gw = q.gp = -1; if (help) { p.bank += 15; S.saved++; } this.ev.push([help ? 'rescate' : 'tiron', q.id, p.id]); p.hh = Math.max(p.hh, 11); break; }
      for (const b of this.bad) if (!(b.no > w.tick) && touch(b.x, b.y - 24, 40)) { b.no = w.tick + 20; b.vx = Math.sign(p.x - b.x) * 460; b.vy = -240; b.st = ST.stun; b.t = b.k === 2 ? 90 : 45; b.gw = -1; this.ev.push(['pesca', b.id, p.id]); p.hh = Math.max(p.hh, 11); break; }
    }
  }
  smash(b, p, n) {
    b.hp -= n; b.vx = p.fc * (b.k === 1 ? 260 : 560); b.vy = -300; b.gw = b.gp = -1; b.st = ST.stun; b.t = 40; this.ev.push(['lata', b.id, p.id, b.hp > 0 ? 1 : 0, Math.round(b.x), Math.round(b.y), b.k]); if (b.hp > 0) return;
    this.stats[p.id].bad++; this.loose(b); this.add(b.k === 1 ? 2 : 1, 6, b.x, Math.min(b.y - 20, -10), p.fc * 120, -430); b.dead = true;
  }
  loose(b) { for (let i = 0; i < Math.min(6, b.n); i++) { const k = b.val >= 50 ? 3 : b.val >= 20 ? 2 : b.val >= 10 ? 1 : 0; b.val -= VAL[k]; this.add(k, 0, b.x, Math.min(b.y - 24, -10), (this.rnd() - 0.5) * 420, -420 - this.rnd() * 200); } b.n = b.val = 0; }

  robot(b) {
    if (b.dead || b.y > 460 || b.y < -900) return true; const w = this.w, K = BAD[b.k]; b.t--; b.age++;
    const live = this.living(); let q = null, d = 1e9; for (const p of live) { const e = Math.hypot(p.x - b.x, (p.y - b.y) * 1.5) + (p.inv > 0 ? 200 : 0); if (e < d) { d = e; q = p; } }
    const e = w.eta(b.x), low = e < 0.5; // también ellos se agachan en los túneles
    const rob = (p, n) => { const y = Math.min(n, p.n), v = y ? Math.round(p.val / p.n * y) : 0; p.n -= y; p.val -= v; if (!p.n) { p.val = 0; } b.n += y; b.val += v; };
    if (b.st === ST.fly) {
      if (b.n) { b.vy = Math.max(b.vy - 9, -190); b.vx += (b.f * 120 - b.vx) * 0.03; }
      else if (q) { const dive = Math.abs(q.x - b.x) < 150 && b.age % 260 > 150 && !low, ty = low ? -34 : dive ? q.y - 34 : Math.min(q.y, 0) - 175; b.f = q.x > b.x ? 1 : -1; b.vx += (clamp((q.x - b.x) * 2, -K.v, K.v) - b.vx) * 0.06; b.vy += (clamp((ty - b.y) * 3, -240, 260) - b.vy) * 0.09; if (q.inv <= 0 && q.stun <= 0 && Math.abs(q.x - b.x) < 30 && b.y > q.y - 80 && b.y < q.y + 6) { if (q.n) { rob(q, 2); this.ev.push(['roba', b.id, q.id]); } b.age = 0; b.vy = -260; q.inv = 40; } }
      b.x += b.vx / 60; b.y += b.vy / 60; return false;
    }
    b.vy = Math.min(b.vy + 34, b.st === ST.fall ? 230 : 1000); const g = w.move(b, clamp(b.vx / 60, -28, 28), clamp(b.vy / 60, -28, 28), K.hw, low ? 30 : K.h, false);
    if (b.st === ST.fall) { if (g) { b.st = ST.walk; b.t = 0; } return false; }
    if (b.st === ST.stun) { if (g) b.vx *= 0.86; if (b.t <= 0 && (g || b.k === 2)) b.st = b.k === 2 ? ST.fly : ST.walk; return false; }
    if (b.st === ST.wind) { b.vx *= 0.8; if (b.t <= 0) { b.st = ST.lunge; b.t = 17; b.vx = b.f * (b.k ? 700 : 560); } return false; }
    if (b.st === ST.lunge) { for (const p of live) if (p.inv <= 0 && Math.abs(p.x - b.x) < K.hw + 20 && p.y > b.y - K.h && p.y - (p.cr ? LOW : TALL) < b.y - 4 && !(p.pt > 2)) { p.vx = b.f * (b.k ? 640 : 480); p.vy = -330; p.stun = 26; p.inv = 80; p.hk = 0; p.gw = p.gp = -1; this.spill(p, b.k ? 3 : 2); this.ev.push(['topa', p.id, b.id]); } if (b.t <= 0) { b.st = ST.walk; b.t = 46; } return false; }
    if (!g && b.gw < 0) return false;
    // Decide: robar lo suelto, topar a alguien o ir a serrar el enganche de cola
    const tail = w.tail, saw = (b.n >= 3 || b.age > 900) && b.gw >= 0; let goal = null, bd = 460; if (saw) goal = w.X[tail] + 70; else for (let i = this.loot.length; i--;) { const l = this.loot[i], x = Math.abs(l.x - b.x); if (l.y > b.y - 60 && l.y < b.y + 20) { if (x < K.hw + 14 && l.lock <= 0 && b.n < 6) { b.n++; b.val += VAL[l.k]; this.loot.splice(i, 1); this.ev.push(['mete', b.id, l.id]); } else if (x < bd) { bd = x; goal = l.x; } } }
    if (saw && b.gw === tail && Math.abs(b.x - goal) < 40) { b.st = ST.saw; b.vx = 0; b.f = -1; }
    if (b.st === ST.saw) { if (b.gw !== tail || (q && d < 80)) b.st = ST.walk; else return false; }
    if (q && !low && b.t <= 0 && Math.abs(q.x - b.x) < (b.k ? 170 : 125) && Math.abs(q.y - b.y) < 46) { b.f = q.x > b.x ? 1 : -1; b.st = ST.wind; b.t = b.k ? 38 : 28; this.ev.push(['avisa', b.id]); return false; }
    if (goal === null && q) goal = q.x; if (goal === null) goal = b.x; const s = Math.abs(goal - b.x) < 8 ? 0 : Math.sign(goal - b.x); if (s) b.f = s; b.vx = s * K.v * (low ? 0.3 : 1);
    if (s && g) { const no = w.floor(b.x + s * 42, b.y - 10) === null; if (no) { if (w.floor(b.x + s * 235, b.y - 60) !== null) { b.vy = -720; b.vx = s * 370; b.gw = -1; b.y -= 1; b.st = ST.stun; b.t = 0; } else b.vx = 0; } else if (b.wall) { b.vy = -690; b.vx = s * K.v; b.gw = -1; } }
    return false;
  }
  rank() { return this.w.players.map((p, i) => ({ i, pts: p.bank, ...this.stats[i] })).sort((a, b) => b.pts - a.pts || a.falls - b.falls || a.i - b.i); }
  starsWon() { return GOALS.filter(g => this.crew >= g).length; }
}
