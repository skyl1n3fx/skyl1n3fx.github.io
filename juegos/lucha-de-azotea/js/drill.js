// Entrenamiento: una pelea de un minuto contra un costal con máscara, un golpe a la vez.
// Es una sala como las demás (misma simulación), pero sin reloj y con una lista de pruebas. Sin DOM.
import { B, ST, AI } from './data.js';
import { World } from './sim.js';
import { Match } from './match.js';

// goal: cuántas veces hay que hacerlo
export const LESSONS = [
  { key: 'corre', title: 'Corre', goal: 1 },
  { key: 'salta', title: 'Salta, y otra vez en el aire', goal: 2 },
  { key: 'golpe', title: 'Pégale al Costal', goal: 3 },
  { key: 'direccion', title: 'Golpe con dirección: prueba dos distintos', goal: 2 },
  { key: 'agarre', title: 'Agárralo y lánzalo', goal: 1 },
  { key: 'esquive', title: 'Está cargando un golpe: esquívalo', goal: 1 },
  { key: 'especial', title: 'Dale con tu especial', goal: 1 },
  { key: 'vuelve', title: 'Te sacaron. ¡Vuelve a la azotea!', goal: 1 },
  { key: 'remate', title: 'Está molido: mantén Golpe y suelta', goal: 1 },
];

export class Drill extends Match {
  constructor(o) { super({ ...o, open: false }); this.i = 0; this.count = 0; this.rest = 0; this.t = 0; this.over = false; this.dist = 0; this.seen = new Set(); }
  join(name, k) { const id = super.join(name, k); this.setup(id); return id; }
  setup(id) {
    const h = this.hum.get(id); this.stage = 0; this.slots = [{ name: h.name, pid: id, k: h.k, pal: 0 }, { name: 'El Costal', pid: 0, k: 2, pal: h.k === 2 ? 1 : 0 }]; h.slot = 0;
    this.world = new World({ stage: 0, fighters: this.slots.map(s => s.k), lives: 3, items: false, seed: 5 }); this.phase = 'pelea'; this.left = 1e6; this.place(0, -140); this.place(1, 140); this.enter(0); this.state();
  }
  recv(id, m) { if (m?.t === 'emo') super.recv(id, m); else if (m?.t === 'skip' && !this.over) this.next(); }
  place(i, x, y = 0) { const f = this.world.f[i]; if (f.hold >= 0) this.world.release(f); const o = this.world.f[1 - i]; if (o.hold === i) this.world.release(o); Object.assign(f, { x, px: x, y, py: y, vx: 0, vy: 0, gr: y ? 0 : 1, pl: -1, st: ST.FREE, t: 0, dj: 1, ad: 1, inv: 0, hs: 0, cd: 0, fc: x > 0 ? -1 : 1, buf: 0, dc: 0, itk: 0 }); }
  enter(i) {
    this.i = i; this.count = this.t = this.rest = 0; this.dist = 0; this.seen.clear(); const L = LESSONS[i]; if (!L) return;
    const [a, b] = this.world.f; b.pct = L.key === 'remate' ? 230 : 0; a.pct = L.key === 'vuelve' ? 40 : 0; a.lives = 3; b.lives = L.key === 'remate' ? 1 : 3;
    if (L.key === 'vuelve') this.drop(); else if (L.key === 'remate') { this.place(0, 210); this.place(1, 330); a.fc = 1; } else if (L.key === 'especial' || L.key === 'esquive') this.regroup();
    this.tell();
  }
  drop() { this.place(0, -735, -230); this.place(1, -200); this.world.f[0].fc = 1; }
  regroup() { const [a, b] = this.world.f, x = Math.max(-300, Math.min(180, a.x)); if (a.gr && Math.abs(a.x - b.x) < 260 && b.gr && Math.abs(b.x) < 420) return; this.place(0, x); this.place(1, x + 130); a.fc = 1; }
  tell(end = false) { const L = LESSONS[Math.min(this.i, LESSONS.length - 1)]; this.send(null, { t: 'drill', i: this.i, of: LESSONS.length, key: L.key, title: L.title, n: Math.min(this.count, L.goal), goal: L.goal, end }); }
  add() { const L = LESSONS[this.i]; if (this.rest || this.count >= L.goal) return; this.count++; this.t = 0; if (this.count >= L.goal) this.rest = L.key === 'remate' ? 150 : 45; this.tell(); }
  next() { if (this.i + 1 < LESSONS.length) this.enter(this.i + 1); else { this.over = true; this.tell(true); } }

  dummy(L, a, b) { // El Costal solo se mueve cuando la prueba lo pide
    const d = a.x - b.x, side = d > 0 ? B.R : B.L;
    if (b.gr && b.pl >= 0) return this.n % 16 < 4 ? B.D : 0; // si cayó en una plataforma, baja contigo
    if (L.key === 'esquive' && !this.rest) { const q = this.t % 170; if (q > 50 && q <= 122) return B.H | (q < 56 || b.st === ST.CHG ? side : 0); if (Math.abs(d) > 95) return side; return 0; }
    if (L.key === 'remate') return b.gr && Math.abs(d) > 78 && b.t > 10 ? side : 0;
    if (b.gr && Math.abs(b.x) > 330 && L.key !== 'remate') return b.x > 0 ? B.L : B.R; // se queda lejos de la orilla
    if (!b.gr && b.st === ST.FREE && b.y > -40 && b.vy > 0) return (this.n % 8 < 4 ? B.J : 0) | (b.x > 0 ? B.L : B.R);
    return 0;
  }
  step() {
    this.n++; const w = this.world, h = this.hum.values().next().value; if (!w || !h) return; const [a, b] = w.f, L = LESSONS[this.i]; h.budget = 140;
    if (this.over) { w.step([0, 0]); this.flushEvents(); return; }
    this.t++; const gr = a.gr, x = a.x; w.step([h.bits, this.dummy(L, a, b)]);
    for (const e of w.events) {
      const [t, id, , , at, by] = e;
      if (t === 'hit' && id === 1 && by === 0) { if (L.key === 'golpe') this.add(); else if (L.key === 'direccion' && a.st === ST.ATK && [AI.lazo, AI.gancho, AI.barrida, AI.patada, AI.tijera, AI.codazo].includes(a.at) && !this.seen.has(a.at)) { this.seen.add(a.at); this.add(); } else if (L.key === 'especial' && (a.st === ST.SPEC || w.shots.length)) this.add(); }
      else if (t === 'dj' && id === 0 && L.key === 'salta') this.add(); else if (t === 'throw' && id === 0 && at < 4 && L.key === 'agarre') this.add();
      else if (t === 'ko' && id === 1 && L.key === 'remate') this.add();
    }
    if (L.key === 'corre' && gr) { this.dist += Math.abs(a.x - x); if (this.dist > 300) this.add(); }
    if (L.key === 'esquive' && a.st === ST.DODGE && Math.abs(a.x - b.x) < 260 && (b.st === ST.ATK || b.st === ST.CHG && b.ch > 14)) this.add();
    if (L.key === 'vuelve' && !this.rest && a.gr) this.add();
    if (L.key === 'vuelve' && a.st === ST.OUT) this.drop();
    if (a.st === ST.OUT && a.t > 20) { this.place(0, 0, -200); a.pct = 0; } if (a.lives < 3) a.lives = 3;
    if (L.key !== 'remate') { if (b.st === ST.OUT && b.t > 20) this.place(1, 200, -200); b.lives = 3; if (b.pct > 60) b.pct = 60; }
    else if (!this.rest) b.pct = Math.max(230, b.pct);
    if (L.key === 'especial' && !this.rest) { if (a.cd > 70 && a.st !== ST.SPEC) a.cd = 70; if (this.t % 260 === 259) this.regroup(); }
    this.flushEvents(); if (this.rest && !--this.rest) this.next();
  }
  flushEvents() { this.onstep?.(this.world.events); this.world.events = []; }
}
