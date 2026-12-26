// Luchadores articulados: huesos, poses por estado y dibujo por capas de tinta.
import { ST, ATK, AI, FIGHTERS } from './data.js';
import { INK, PAPER, RED, YEL, BLUE, TEAL, PINK, GREEN, ORANGE, dots, star } from './print.js';
const PI = Math.PI, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;

// lean, cadera x, cadera y, cabeza, brazo cercano (hombro, codo), brazo lejano, pierna cercana (cadera, rodilla), pierna lejana, giro
const KEYS = ['lean', 'hx', 'hy', 'head', 'a1', 'a2', 'b1', 'b2', 'l1', 'l2', 'k1', 'k2', 'rot'];
const P = (...v) => v;
const POSE = {
  guard: P(.14, 0, 2, 0, .55, 1.95, 1.0, 1.75, -.42, -.35, .55, -.55, 0),
  crouch: P(.55, -2, 17, -.3, .8, 1.9, 1.2, 1.5, -1.0, -1.35, 1.15, -1.7, 0),
  up: P(.05, 0, 0, -.15, -1.95, -.75, 2.05, .7, .25, -.9, -.35, -.35, 0),
  fall: P(.12, 0, 0, .15, -1.9, -.6, 2.0, .5, -.5, -.5, .75, -.9, 0),
  tuck: P(1.1, 0, 0, .5, 1.1, 1.3, 1.3, 1.2, 1.7, -2.1, 1.9, -2.2, 0),
  held: P(-.1, 0, 0, -.3, 2.6, .3, 2.9, .2, .2, -.4, -.1, -.5, 0),
  hold: P(-.08, 0, 5, -.1, -2.45, -.5, 2.55, .5, -.5, -.4, .6, -.6, 0),
  ledge: P(-.1, 0, 0, -.35, 2.9, .1, 3.05, .05, .1, -.35, -.15, -.6, 0),
  hurt: P(-.55, 0, 0, -.5, 1.9, .5, 1.5, .4, .9, -.4, .4, -.7, 0),
  lying: P(-1.45, 0, 24, .1, -1.6, -.3, -1.2, .4, 1.4, -.3, 1.7, -.9, 0),
  charge: P(-.34, -7, 9, .1, -1.75, -1.35, 1.25, 1.1, -.75, -.5, .55, -.85, 0),
  grab: P(.6, 5, 5, -.35, 1.45, .25, 1.7, .1, -.75, -.25, .75, -.8, 0),
  // golpes: [anticipación, impacto]
  jab1: [P(-.1, -3, 3, 0, .2, 2.3, -.5, 2.2, -.45, -.3, .5, -.5, 0), P(.32, 6, 3, -.1, -.5, 1.7, 1.62, .02, -.6, -.2, .7, -.7, 0)],
  jab2: [P(.1, 0, 3, 0, -.9, 2.1, .8, 2.0, -.45, -.3, .5, -.5, 0), P(.42, 8, 4, -.2, 1.66, .02, -.4, 1.9, -.75, -.15, .75, -.8, 0)],
  jab3: [P(-.3, -4, 5, .1, .6, 2, .8, 1.8, -.2, -1.5, .3, -.5, 0), P(-.5, 4, 1, .45, -.6, 1, .5, 1.4, 1.75, -.05, -.15, -.15, 0)],
  lazo: [P(-.25, -8, 5, 0, -1.7, -.5, .8, 1.6, -.7, -.4, .7, -.9, 0), P(.55, 10, 6, -.4, 1.75, .1, -.9, 1.0, -.95, -.15, .8, -.95, 0)],
  gancho: [P(.6, 2, 16, -.2, .9, 1.7, .1, .5, -.8, -1.1, 1, -1.5, 0), P(-.22, 3, -5, -.55, -.9, .9, 2.85, .1, -.25, -.05, .2, -.35, 0)],
  barrida: [P(.7, -3, 20, -.4, .9, 1.4, -.9, .3, .4, -1.8, 1.2, -1.9, 0), P(-.35, -4, 21, .3, -.9, -.2, -.6, .5, 1.62, 0, .9, -1.9, 0)],
  patada: [P(-.1, 0, 0, 0, .8, 1.8, 1, 1.6, 1.3, -2, .5, -1.2, 0), P(-.62, 4, 0, .5, -.9, .9, -.3, 1.2, 1.62, 0, .35, -1.7, 0)],
  tijera: [P(.4, 0, 6, -.3, .9, 1.7, .6, 1.9, .9, -1.8, 1.2, -1.9, 0), P(-1.05, 2, 0, .7, -1.2, .4, -.8, .6, 2.6, 0, 1.6, -1.2, 0)],
  codazo: [P(-.4, 0, 0, -.2, 2.7, 1.6, 1.9, .9, .9, -1.4, .3, -1.2, 0), P(1.15, 0, 4, -.6, 1.0, 1.9, -1.4, .4, -.9, -.6, -.5, -1.4, 0)],
  cargado: [P(-.4, -9, 8, .1, -2.2, -.7, 1.3, 1.1, -.75, -.5, .55, -.85, 0), P(.7, 14, 8, -.5, 1.72, 0, -1.3, .5, -1.05, -.05, .9, -1.1, 0)],
  tiro: [P(-.3, -4, 8, -.2, 3.2, .1, 3.5, 0, -.5, -.6, .6, -.8, 0), P(.75, 9, 6, -.4, 1.5, .1, 1.8, 0, -.9, -.2, .8, -.9, 0)],
  arma: [P(-.35, -6, 5, 0, 3.6, .3, 3.3, .3, -.6, -.4, .6, -.8, 0), P(.72, 10, 7, -.4, 1.3, .1, 1.55, .1, -.95, -.1, .85, -1, 0)],
  arroja: [P(-.4, -6, 4, 0, -2.4, -.7, 1.2, .9, -.6, -.4, .6, -.8, 0), P(.6, 8, 5, -.4, 1.5, 0, -.8, .8, -.95, -.1, .8, -.9, 0)],
  spin: P(0, 0, 2, 0, 1.57, 0, -1.57, 0, .22, -.5, -.18, -.3, 0),
  seat: P(-.35, 0, 6, .3, -2.4, -.5, 2.5, .5, 1.5, -1.2, 1.7, -1.4, 0),
  dive: P(1.5, 0, 0, -1.2, 2.95, 0, -.6, -.1, -.1, -.1, -.45, -.5, 0),
  win: P(-.1, 0, 0, -.2, -2.1, -.6, 2.2, .6, -.3, -.1, .35, -.2, 0),
  flex: P(-.12, 0, 1, -.1, 1.75, 1.7, -1.75, -1.7, -.35, -.1, .4, -.25, 0),
  hips: P(-.05, 0, 0, 0, -.75, 1.75, .85, -1.75, -.26, -.06, .3, -.12, 0),
  sad: P(.75, -3, 14, .75, .25, .3, .5, .2, -.75, -.9, 1.0, -1.5, 0),
};
const ATKPOSE = ATK.map(a => POSE[a.n] || POSE.arma);

const SK = ['#d39a63', '#b97a48', '#e2ad78', '#9a6238'];
// Paletas: a principal, b segunda, c acento, s piel
export const PALS = [
  [{ a: RED, b: YEL, c: PAPER, s: SK[0] }, { a: BLUE, b: PAPER, c: YEL, s: SK[1] }, { a: INK, b: ORANGE, c: YEL, s: SK[2] }],
  [{ a: PINK, b: TEAL, c: PAPER, s: SK[1] }, { a: '#7a3d74', b: YEL, c: PAPER, s: SK[0] }, { a: TEAL, b: RED, c: YEL, s: SK[2] }],
  [{ a: GREEN, b: '#ecd193', c: RED, s: SK[2] }, { a: '#a8402a', b: '#e8c27a', c: TEAL, s: SK[0] }, { a: '#36608c', b: '#d9d3b6', c: YEL, s: SK[1] }],
  [{ a: TEAL, b: ORANGE, c: YEL, s: SK[0] }, { a: '#7a3d74', b: PINK, c: PAPER, s: SK[3] }, { a: YEL, b: RED, c: INK, s: SK[1] }],
];
export const palOf = (k, p) => PALS[k][p % 3];
// Proporciones
const BODY = [
  { hip: 36, th: 18, sh: 19, tor: 27, sw: 15, wa: 10.5, ua: 16, fa: 16, ar: 6.6, lr: 7.6, fist: 8.2, boot: 9, head: 16.5 },
  { hip: 34, th: 17, sh: 18, tor: 26, sw: 13, wa: 12, ua: 16, fa: 16, ar: 6, lr: 8, fist: 7.6, boot: 8, head: 16 },
  { hip: 32, th: 15, sh: 18, tor: 35, sw: 20, wa: 25, ua: 17, fa: 17, ar: 8.6, lr: 10, fist: 11, boot: 11, head: 17 },
  { hip: 38, th: 19, sh: 20, tor: 22, sw: 11.5, wa: 7.5, ua: 16, fa: 17, ar: 4.8, lr: 6, fist: 6.2, boot: 7, head: 14.5 },
];

export class Puppet {
  constructor(k, pal = 0) { this.k = k; this.p = palOf(k, pal); this.cur = POSE.guard.slice(); this.sx = 1; this.sy = 1; this.vs = 0; this.fc = 1; this.turn = 1; this.phase = 0; this.time = Math.random() * 9; this.shake = 0; this.wasSt = -1; this.chain = null; this.blink = 2; this.mood = ''; this.show = 0; this.rotA = 0; }
  squash(v) { this.vs += v; }

  // f: estado de la simulación (o uno inventado para menús). dt en segundos
  update(f, dt) {
    this.time += dt; const t = f.t, sp = Math.hypot(f.vx, f.vy); let to = POSE.guard, k = 18, rot = 0, spinX = 1; this.air = !f.gr; this.f = f;
    if (this.mood) { to = POSE[this.mood]; k = 9; if (this.mood === 'win') { to = to.slice(); to[2] += Math.abs(sin(this.time * 7)) * -9; to[4] += sin(this.time * 14) * .2; to[6] += cos(this.time * 14) * .2; } else if (this.mood === 'sad') { to = to.slice(); to[3] += sin(this.time * 1.6) * .06; } else { to = to.slice(); to[2] += sin(this.time * 3) * 1.1; to[0] += sin(this.time * 1.5) * .03; } }
    else switch (f.st) {
      case ST.ATK: { const a = ATK[f.at], q = ATKPOSE[f.at]; if (t <= a.st) { to = q[0]; k = 42; } else if (t <= a.st + a.ac + 6) { to = q[1]; k = 60; } else { to = POSE.guard; k = 13; } if (f.at === AI.codazo && t > a.st) rot = .15; break; }
      case ST.CHG: { to = POSE.charge.slice(); const j = f.ch / 60; to[4] += sin(this.time * 60) * .12 * j; to[0] -= j * .18; to[2] += j * 4 + sin(this.time * 70) * j * 1.6; k = 22; break; }
      case ST.DODGE: if (f.gr || f.dx || f.dy) { to = POSE.tuck; rot = f.dx ? Math.min(1, t / 22) * PI * 2 * (f.dx * f.fc) : 0; k = 40; } else { to = POSE.crouch; k = 40; } break;
      case ST.GRAB: to = t < 6 ? POSE.crouch : POSE.grab; k = 40; break;
      case ST.HOLD: to = POSE.hold; k = 26; if (Math.abs(f.vx) > 30) to = this.legs(to, f, dt); break;
      case ST.HELD: to = POSE.held.slice(); to[4] += sin(this.time * 22) * .5; to[8] += sin(this.time * 19) * .6; to[10] += cos(this.time * 21) * .6; rot = -PI / 2; k = 24; break;
      case ST.HURT: if (f.gr && t > 5 && sp < 240) { to = POSE.lying; k = 16; } else { to = POSE.hurt.slice(); const w = this.time * 26; to[4] += sin(w) * .5; to[6] += cos(w * .9) * .5; to[8] += sin(w * .8) * .4; to[10] += cos(w) * .4; k = 30; if (sp > 520) this.rotA += -clamp(sp / 95, 4, 15) * dt; rot = this.rotA; } break;
      case ST.LEDGE: to = POSE.ledge.slice(); to[8] += sin(this.time * 3) * .15; to[10] += sin(this.time * 3 + .6) * .15; k = 26; break;
      case ST.SPEC:
        if (f.k === 0) { to = t < 6 ? POSE.crouch : POSE.spin; k = 40; if (t >= 6 && t < 47) { spinX = cos(t * .72); spinX = (spinX < 0 ? -1 : 1) * Math.max(.34, Math.abs(spinX)); rot = sin(t * .4) * .08; } }
        else if (f.k === 1) { to = POSE.arroja[t < 10 ? 0 : 1]; k = t < 10 ? 26 : 55; if (t > 20) to = POSE.guard; }
        else if (f.k === 2) { to = f.thr === 1 ? POSE.seat : f.thr === 2 ? POSE.crouch : t < 5 ? POSE.crouch : POSE.up; k = 34; }
        else { to = t < 6 ? POSE.tuck : POSE.dive; k = 46; if (t >= 6) rot = f.dx ? Math.atan2(f.dy, Math.abs(f.dx)) : f.dy * PI / 2; if (t > 19) { to = POSE.fall; rot = 0; } } break;
      default:
        if (!f.gr) { to = f.vy < 40 ? POSE.up : POSE.fall; k = 14; if (f.spin && f.vy < 60) { to = POSE.tuck; k = 34; rot = clamp((f.vy + 760) / 760, 0, 1) * PI * 2; } }
        else if (Math.abs(f.vx) > 40) { to = this.legs(POSE.guard, f, dt); k = 26; }
        else if (f.prev & 8) { to = POSE.crouch; k = 26; }
        else { to = POSE.guard.slice(); const b = sin(this.time * 5.2); to[2] += b * 1.6; to[4] += b * .07; to[6] -= b * .07; to[0] += sin(this.time * 2.6) * .025; }
    }
    if (f.st !== ST.HURT) this.rotA = 0;
    if (f.itk && (f.st === ST.FREE || f.st === ST.DODGE) && !this.mood) { to = to.slice(); if (f.itk === 2) { to[4] = 2.7; to[5] = .3; to[6] = 3.4; to[7] = -.3; } else { to[4] = -.3 + sin(this.phase) * .1; to[5] = 1.9; } }
    const hit = f.hs > 0; if (hit && f.st === ST.HURT) k = 60; else if (hit) k = 90;
    const e = 1 - Math.exp(-k * dt); for (let i = 0; i < 12; i++) this.cur[i] += (to[i] - this.cur[i]) * e;
    this.rot = rot + this.cur[12];
    // aplastar y estirar: resorte más la velocidad
    this.vs += ((1 - this.sy) * 380 - this.vs * 17) * dt; this.sy = clamp(this.sy + this.vs * dt, .62, 1.4);
    let st = this.air && f.st !== ST.HURT && f.st !== ST.HELD ? clamp(Math.abs(f.vy) / 5200, 0, .16) : 0; this.ey = this.sy + st; this.ex = 1 / Math.sqrt(this.ey);
    if (this.fc !== f.fc) this.fc = f.fc; this.turn += (this.fc - this.turn) * (1 - Math.exp(-30 * dt)); this.flip = spinX === 1 ? (Math.abs(this.turn) < .25 ? .25 * Math.sign(this.fc) : this.turn) : spinX * f.fc || .1;
    this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 3;
    this.wasSt = f.st;
  }
  legs(base, f, dt) { // ciclo de carrera
    const s = Math.abs(f.vx) / 385, dir = Math.sign(f.vx) * f.fc; this.phase += Math.abs(f.vx) * dt * .044 * dir; const a = this.phase, to = base.slice(), m = clamp(s, .4, 1.15);
    to[8] = .12 + sin(a) * .95 * m; to[9] = -.35 - Math.max(0, cos(a)) * 1.25 * m; to[10] = .12 - sin(a) * .95 * m; to[11] = -.35 - Math.max(0, -cos(a)) * 1.25 * m; to[2] += Math.abs(cos(a)) * -4 * m + 3;
    if (base === POSE.guard) { to[0] = .34 * m * (dir || 1); to[3] = -.22 * m; to[4] = -sin(a) * 1.0; to[5] = 1.55; to[6] = sin(a) * 1.0; to[7] = 1.55; } return to;
  }

  joints() {
    const b = BODY[this.k], c = this.cur, z = {}, end = (x, y, a, l) => [x + sin(a) * l, y + cos(a) * l];
    const hx = c[1], hy = -b.hip + c[2]; z.hip = [hx, hy]; const L = c[0]; z.neck = [hx + sin(L) * b.tor, hy - cos(L) * b.tor];
    const ha = L * .45 + c[3]; z.ha = ha; z.head = [z.neck[0] + sin(L * .6 + c[3] * .4) * b.head * .74, z.neck[1] - cos(L * .6) * b.head * .74];
    const sx = cos(L) * b.sw * .55, sy = sin(L) * b.sw * .55; z.s1 = [z.neck[0] - sx + sin(L) * -5, z.neck[1] - sy + 5]; z.s2 = [z.neck[0] + sx + sin(L) * -5, z.neck[1] + sy + 5];
    z.e1 = end(...z.s1, c[4] + L * .5, b.ua); z.h1 = end(...z.e1, c[4] + L * .5 + c[5], b.fa); z.w1 = c[4] + L * .5 + c[5];
    z.e2 = end(...z.s2, c[6] + L * .5, b.ua); z.h2 = end(...z.e2, c[6] + L * .5 + c[7], b.fa); z.w2 = c[6] + L * .5 + c[7];
    const q = b.wa * .42; z.p1 = [hx - q, hy + 2]; z.p2 = [hx + q, hy + 2];
    z.k1 = end(...z.p1, c[8], b.th); z.f1 = end(...z.k1, c[8] + c[9], b.sh); z.k2 = end(...z.p2, c[10], b.th); z.f2 = end(...z.k2, c[10] + c[11], b.sh);
    // en el suelo, los pies nunca se hunden
    if (!this.air) for (const f of ['f1', 'f2']) if (z[f][1] > -4) z[f][1] = -4;
    z.t1 = c[8] + c[9]; z.t2 = c[10] + c[11]; return z;
  }

  draw(g, x, y, scale = 1, o = {}) {
    const z = this.joints(), b = BODY[this.k], p = this.p, sc = scale;
    g.save(); g.translate(x, y); g.scale(sc, sc);
    if (this.shake > 0) g.translate((Math.random() - .5) * this.shake, (Math.random() - .5) * this.shake * .5);
    const mid = -b.hip - 8; g.translate(0, mid); g.rotate(this.rot * this.fc); g.translate(0, -mid); g.scale(this.flip * this.ex, this.ey);
    g.lineJoin = g.lineCap = 'round';
    if (o.sil) { this.parts(g, z, b, 2, o.sil); g.restore(); return; }
    if (o.mine) { this.hw = 16; this.parts(g, z, b, 1, INK); this.hw = 11; } // el tuyo: borde amarillo grueso con filo negro
    if (!o.noHalo) this.parts(g, z, b, 1, o.halo || PAPER); this.hw = 6.5;
    this.parts(g, z, b, 0);
    if (o.flash) { g.globalAlpha = o.flash; this.parts(g, z, b, 2, PAPER); g.globalAlpha = 1; }
    g.restore();
    // cintas de la máscara, en coordenadas del dibujo
  }
  headAt(x, y, sc = 1) { const z = this.joints(), a = this.rot * this.fc, mid = -BODY[this.k].hip - 8, px = (z.head[0] - sin(z.ha) * -2) * this.flip * this.ex, py = z.head[1] * this.ey - mid; return [x + (px * cos(a) - py * sin(a)) * sc, y + (mid + px * sin(a) + py * cos(a)) * sc]; }
  ribbon(g, x, y, sc, dt, wind = 0) {
    const [hx, hy] = this.headAt(x, y, sc), r = BODY[this.k].head * sc * .8, ax = hx - this.flip * r, ay = hy + 1; let c = this.chain;
    if (!c || Math.hypot(c[0][0] - ax, c[0][1] - ay) > 160 * sc) c = this.chain = Array.from({ length: 5 }, (_, i) => [ax - this.fc * i * 7 * sc, ay + i * 3 * sc, ax - this.fc * i * 7 * sc, ay + i * 3 * sc]);
    const L = 7.5 * sc; c[0][0] = ax; c[0][1] = ay; const h = Math.min(dt, .03) * 60;
    for (let i = 1; i < 5; i++) { const q = c[i], vx = (q[0] - q[2]) * .86, vy = (q[1] - q[3]) * .86; q[2] = q[0]; q[3] = q[1]; q[0] += vx * h + (wind + sin(this.time * 6 + i) * .12 - this.fc * .25) * sc * h; q[1] += vy * h + .34 * sc * h; const a = c[i - 1], dx = q[0] - a[0], dy = q[1] - a[1], d = Math.hypot(dx, dy) || 1; q[0] = a[0] + dx / d * L; q[1] = a[1] + dy / d * L; }
    g.lineJoin = g.lineCap = 'round'; for (const s of [0, 1]) { const w = [[PAPER, 10], [INK, 7.4], [this.p.b, 3.6]]; for (const [col, lw] of w) { g.strokeStyle = col; g.lineWidth = lw * sc; g.beginPath(); g.moveTo(c[0][0], c[0][1]); for (let i = 1; i < 5 - s; i++) g.lineTo(c[i][0] + s * i * 1.5 * sc, c[i][1] + s * i * 4 * sc); g.stroke(); } }
  }

  // mode 0: color; 1: borde de papel; 2: silueta
  parts(g, z, b, mode, col) {
    const p = this.p, K = this.k, halo = mode === 1, sil = mode === 2;
    const cap = (a, r1, c, r2) => { const dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy) || .01, an = Math.atan2(dy, dx), be = Math.acos(clamp((r1 - r2) / d, -1, 1)); g.moveTo(a[0] + r1 * cos(an + be), a[1] + r1 * sin(an + be)); g.arc(a[0], a[1], r1, an + be, an - be + PI * 2); g.arc(c[0], c[1], r2, an - be, an + be); g.closePath(); };
    const paint = (fill, path, lw = 5) => { g.beginPath(); path(); if (sil) { g.fillStyle = col; g.fill(); return; } g.strokeStyle = halo ? col : INK; g.lineWidth = halo ? lw + (this.hw || 6.5) : lw; g.stroke(); if (!halo) { g.fillStyle = fill; g.fill(); } };
    const shade = (path, x, y, w, h) => { if (mode) return; g.save(); g.beginPath(); path(); g.clip(); g.fillStyle = dots(g, INK, 4.2, 1.05); g.fillRect(x, y, w, h); g.restore(); };
    const leg = (hp, kn, ft, ta, far) => {
      const skin = K === 2 ? p.a : K === 1 ? p.s : K === 3 ? p.a : p.s, tights = K === 0 ? p.a : skin;
      paint(tights, () => { cap(hp, b.lr * 1.2, kn, b.lr); cap(kn, b.lr, ft, b.lr * .78); });
      if (!mode) { g.fillStyle = skin; g.beginPath(); cap(kn, b.lr * .97, ft, b.lr * .74); g.fill(); g.fillStyle = tights; g.beginPath(); cap(hp, b.lr * 1.2, kn, b.lr * .98); g.fill(); }
      // bota o chancla
      const m = [mix(kn[0], ft[0], .42), mix(kn[1], ft[1], .42)], fx = cos(ta), fy = -sin(ta), toe = [ft[0] + fx * b.boot * 1.05, ft[1] + fy * b.boot * 1.05];
      if (K === 1) { paint(p.s, () => cap(ft, 5.4, toe, 4.6)); if (!(this.f?.st === ST.SPEC && this.f.t > 9 && !far) && !(this.noShoe && !far)) paint(p.b, () => { g.save(); g.translate((ft[0] + toe[0]) / 2, (ft[1] + toe[1]) / 2); g.rotate(-ta); g.roundRect(-10, 2.4, 20, 4.4, 2.2); g.restore(); }, 4); if (!mode) { g.strokeStyle = p.b; g.lineWidth = 3.6; g.beginPath(); g.moveTo(ft[0] + fx * 2 + sin(ta) * -5, ft[1] + fy * 2 - cos(ta) * 5); g.lineTo(toe[0], toe[1]); g.stroke(); } }
      else { const bc = K === 0 ? p.b : K === 2 ? p.b : p.b; paint(bc, () => { cap(m, b.lr * .98, ft, b.lr * .9); cap(ft, b.boot * .72, toe, b.boot * .56); }); if (!mode) { g.fillStyle = bc; g.beginPath(); cap(m, b.lr * .98, ft, b.lr * .9); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); for (const q of [.55, .72, .88]) { const X = mix(kn[0], ft[0], q), Y = mix(kn[1], ft[1], q); g.moveTo(X + fx * 1, Y + fy); g.lineTo(X + fx * b.lr * .85, Y + fy * b.lr * .85); } g.stroke(); } }
      if (K === 0) { paint(p.b, () => { g.moveTo(kn[0] + b.lr * .8, kn[1]); g.arc(kn[0], kn[1], b.lr * .8, 0, 7); }, 3.6); }
    };
    const arm = (s, e, h, wa, far) => {
      const sk = K === 3 ? p.a : p.s; if (K === 3) { // plumas
        const n = 5; paint(far ? p.b : p.c, () => { g.moveTo(s[0], s[1]); for (let i = 0; i <= n; i++) { const t = i / n, X = t < .5 ? mix(s[0], e[0], t * 2) : mix(e[0], h[0], t * 2 - 1), Y = t < .5 ? mix(s[1], e[1], t * 2) : mix(e[1], h[1], t * 2 - 1), l = 9 + sin(t * PI) * 10; g.lineTo(X - 6 - l * .55, Y + l); g.lineTo(X, Y + 3); } g.lineTo(h[0], h[1]); g.lineTo(e[0], e[1]); g.closePath(); }, 4);
      }
      paint(sk, () => { cap(s, b.ar * 1.25, e, b.ar); cap(e, b.ar, h, b.ar * .86); }); if (!mode) { g.fillStyle = sk; g.beginPath(); cap(s, b.ar * 1.25, e, b.ar); g.fill(); }
      const w = [mix(e[0], h[0], .45), mix(e[1], h[1], .45)]; paint(K === 1 ? PAPER : p.b, () => cap(w, b.ar * 1.02, [mix(e[0], h[0], .82), mix(e[1], h[1], .82)], b.ar * 1.1), 4);
      if (K === 2) paint(p.a, () => { g.moveTo(s[0] + b.ar * 1.6, s[1]); g.arc(s[0], s[1], b.ar * 1.6, 0, 7); }, 4.4);
      paint(p.s, () => { g.moveTo(h[0] + b.fist, h[1]); g.arc(h[0], h[1], b.fist, 0, 7); }); if (!mode) { g.strokeStyle = INK; g.lineWidth = 1.7; g.beginPath(); const cx = h[0] + sin(wa) * b.fist * .3, cy = h[1] + cos(wa) * b.fist * .3, nx = cos(wa), ny = -sin(wa); for (const q of [-.42, 0, .42]) { g.moveTo(cx + nx * q * b.fist, cy + ny * q * b.fist); g.lineTo(cx + nx * q * b.fist + sin(wa) * b.fist * .55, cy + ny * q * b.fist + cos(wa) * b.fist * .55); } g.stroke(); }
    };
    leg(z.p2, z.k2, z.f2, z.t2, true); arm(z.s2, z.e2, z.h2, z.w2, true);
    leg(z.p1, z.k1, z.f1, z.t1, false);
    this.torso(g, z, b, mode, col, paint, shade); this.face(g, z, b, mode, col, paint, shade);
    if (!mode || sil || halo) this.item(g, z, b, mode, col, paint);
    arm(z.s1, z.e1, z.h1, z.w1, false);
  }

  torso(g, z, b, mode, col, paint, shade) {
    const p = this.p, K = this.k, [hx, hy] = z.hip, [nx, ny] = z.neck, a = Math.atan2(nx - hx, hy - ny), H = Math.hypot(nx - hx, ny - hy), s = b.sw, w = b.wa;
    g.save(); g.translate(hx, hy); g.rotate(a);
    const body = K === 2 ? () => { g.moveTo(-w * .7, 8); g.bezierCurveTo(-w * 1.35, 0, -w * 1.15, -H * .8, -s * .8, -H - 2); g.quadraticCurveTo(0, -H - 8, s * .8, -H - 2); g.bezierCurveTo(w * 1.2, -H * .8, w * 1.45, 0, w * .75, 8); g.quadraticCurveTo(0, 14, -w * .7, 8); } : () => { g.moveTo(-w, 6); g.bezierCurveTo(-w * .95, -H * .35, -s * 1.15, -H * .6, -s, -H + 1); g.quadraticCurveTo(-s * .5, -H - 5, 0, -H - 4); g.quadraticCurveTo(s * .6, -H - 5, s * 1.05, -H + 1); g.bezierCurveTo(s * 1.25, -H * .55, w * 1.02, -H * .35, w, 6); g.quadraticCurveTo(0, 11, -w, 6); };
    paint(K === 0 ? p.s : K === 2 ? p.b : p.a, body);
    if (!mode) {
      g.save(); g.beginPath(); body(); g.clip();
      if (K === 0) { g.fillStyle = p.a; g.fillRect(-30, -3, 60, 20); g.fillStyle = p.b; g.beginPath(); g.moveTo(-s * .9, -H - 6); g.lineTo(-s * .35, -H - 6); g.lineTo(w, 2); g.lineTo(w * .3, 2); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(s * .1, -H * .62); g.quadraticCurveTo(s * .7, -H * .5, s * 1.1, -H * .68); g.moveTo(s * .55, -H * .42); g.lineTo(s * .5, -H * .1); g.stroke(); }
      if (K === 1) { g.fillStyle = PAPER; g.beginPath(); g.roundRect(-w * .55, -H * .74, w * 1.7, H + 6, 4); g.fill(); g.fillStyle = dots(g, p.b, 7, 1.7); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke(); g.fillStyle = p.b; g.fillRect(-20, -5, 40, 5); g.beginPath(); g.moveTo(-w * .4, -H * .7); g.lineTo(-w * .2, -H - 6); g.moveTo(w * 1, -H * .7); g.lineTo(w * .6, -H - 6); g.lineWidth = 4; g.strokeStyle = PAPER; g.stroke(); }
      if (K === 2) { g.strokeStyle = INK; g.lineWidth = 1.7; g.beginPath(); for (const q of [-.75, -.4, .02, .45, .85]) { g.moveTo(q * s * .7, -H - 4); g.bezierCurveTo(q * w * 1.3, -H * .7, q * w * 1.35, -H * .2, q * w * .8, 12); } g.stroke(); g.fillStyle = p.a; g.beginPath(); g.moveTo(-40, -H - 10); g.lineTo(40, -H - 10); g.lineTo(26, -H * .62); g.lineTo(12, -H * .8); g.lineTo(2, -H * .56); g.lineTo(-10, -H * .8); g.lineTo(-24, -H * .6); g.closePath(); g.fill(); g.stroke(); }
      if (K === 3) { g.fillStyle = p.c; g.beginPath(); g.moveTo(-2, -H - 6); g.lineTo(s * 1.4, -H - 6); g.lineTo(s * 1.4, -H * .4); g.quadraticCurveTo(2, -H * .1, w * .6, 9); g.lineTo(20, 9); g.lineTo(20, -H); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(s * .55, -H * .8 + i * 5.5, 4, .3, 2.8); g.stroke(); } }
      g.fillStyle = dots(g, INK, 4.2, 1.05); g.fillRect(-40, -H - 8, 40 - s * .35, H + 26); g.restore();
    }
    // cinturón
    if (K === 2) { if (!mode) { g.strokeStyle = INK; g.lineWidth = 7.5; const l = () => { g.beginPath(); g.moveTo(-w * 1.02, -H * .22); g.quadraticCurveTo(2, -H * .08, w * 1.1, -H * .24); g.stroke(); }; l(); g.strokeStyle = p.c; g.lineWidth = 3.8; l(); g.fillStyle = p.c; star(g, w * .55, -H * .15, 8, 4, .5, 0); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.fill(); } }
    else { paint(p.b, () => g.roundRect(-w * 1.08, -2, w * 2.16, 8, 2.5), 4); if (!mode) { g.fillStyle = K === 1 ? PAPER : YEL; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.ellipse(w * .4, 2, 6, 5.6, 0, 0, 7); g.stroke(); g.fill(); } }
    if (K === 3) paint(p.b, () => { g.moveTo(-w, 0); g.lineTo(-w - 15, 13); g.lineTo(-w - 6, 11); g.lineTo(-w - 10, 20); g.lineTo(-w + 5, 7); g.closePath(); }, 4);
    g.restore();
  }

  face(g, z, b, mode, col, paint, shade) {
    const p = this.p, K = this.k, r = b.head, f = this.f || {}, hurt = f.st === ST.HURT || f.st === ST.HELD || this.mood === 'sad', mad = f.st === ST.ATK || f.st === ST.CHG || f.st === ST.SPEC;
    g.save(); g.translate(z.head[0], z.head[1]); g.rotate(z.ha);
    // detrás de la cabeza
    if (K === 0) paint('#b9b2a2', () => { g.moveTo(-4.5, -r + 2); g.lineTo(-2, -r - 13); g.lineTo(2, -r - 13); g.lineTo(4.5, -r + 2); g.closePath(); }, 4.4);
    if (K === 2) { paint(p.b, () => { g.moveTo(0, -r + 3); for (const [x, y] of [[-15, -r - 9], [-7, -r - 8], [-6, -r - 20], [1, -r - 11], [8, -r - 20], [9, -r - 8], [16, -r - 9]]) g.lineTo(x, y); g.closePath(); }, 5); paint(p.c, () => g.roundRect(-7, -r - 5, 14, 6, 3), 4); }
    if (K === 3) for (const [a, l, c] of [[-2.5, 15, p.b], [-2.05, 19, p.c], [-1.6, 15, p.b]]) paint(c, () => { g.moveTo(cos(a - .28) * r * .8, sin(a - .28) * r * .8); g.quadraticCurveTo(cos(a - .2) * (r + l * .7), sin(a - .2) * (r + l * .7), cos(a - .12) * (r + l), sin(a - .12) * (r + l)); g.quadraticCurveTo(cos(a + .25) * (r + l * .5), sin(a + .25) * (r + l * .5), cos(a + .28) * r * .8, sin(a + .28) * r * .8); g.closePath(); }, 4.4);
    if (K === 1) for (const [x, y, a] of [[-12, -r + 1, -.7], [0, -r - 5, 0], [12, -r + 1, .7]]) { g.save(); g.translate(x, y); g.rotate(a); paint(p.b, () => g.roundRect(-7.5, -5, 15, 10, 4), 4.4); if (!mode) { g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); for (const q of [-3.5, 0, 3.5]) { g.moveTo(q, -4.5); g.lineTo(q, 4.5); } g.stroke(); } g.restore(); }
    if (K === 3) paint(p.b, () => { const o = mad ? 3 : 1; g.moveTo(r * .72, -3); g.quadraticCurveTo(r + 10, -2 - o * .4, r + 23, 3); g.quadraticCurveTo(r + 8, 5 + o, r * .7, 7 + o); g.closePath(); }, 4.4);
    const head = () => { g.moveTo(-r, -1); g.bezierCurveTo(-r, -r * 1.35, r * .96, -r * 1.35, r, -1); g.bezierCurveTo(r * 1.02, r * .75, r * .5, r * 1.06, r * .12, r * 1.05); g.bezierCurveTo(-r * .55, r * 1.05, -r, r * .7, -r, -1); };
    paint(p.a, head);
    if (!mode) {
      g.save(); g.beginPath(); head(); g.clip();
      if (K === 0) { g.strokeStyle = p.b; g.lineWidth = 5; for (const q of [-13, -3.2, 10]) { g.beginPath(); g.moveTo(-r - 2, q - 2); g.quadraticCurveTo(0, q + 8, r + 2, q - 2); g.stroke(); } }
      if (K === 1) { g.fillStyle = p.b; g.beginPath(); g.moveTo(-r, -2); g.quadraticCurveTo(-4, -15, 3, -9); g.quadraticCurveTo(10, -15, r + 2, -6); g.lineTo(r + 2, 3); g.quadraticCurveTo(8, 8, 3, 2); g.quadraticCurveTo(-3, 8, -r, 4); g.fill(); g.fillStyle = p.c; star(g, 3, -r * .85, 4, 4, .4, 0); g.fill(); }
      if (K === 2) { g.fillStyle = p.b; g.beginPath(); g.moveTo(2, -r * 1.2); g.quadraticCurveTo(r * 1.6, -r * .6, r * 1.1, r * .7); g.lineTo(-2, r * 1.2); g.quadraticCurveTo(-r * .9, 0, 2, -r * 1.2); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(); }
      if (K === 3) { g.fillStyle = p.c; g.beginPath(); g.moveTo(r * 1.1, -r * .5); g.quadraticCurveTo(0, -r * .7, -r * .7, -2); g.quadraticCurveTo(0, r * .2, r, r * .45); g.fill(); g.fillStyle = p.b; g.beginPath(); g.ellipse(-1, r * .95, r, 6, 0, 0, 7); g.fill(); }
      g.fillStyle = dots(g, INK, 4.2, 1.05); g.beginPath(); g.moveTo(-r, -r * 1.2); g.quadraticCurveTo(-r * .35, 0, -r * .2, r * 1.2); g.lineTo(-r * 1.2, r * 1.2); g.lineTo(-r * 1.2, -r); g.fill(); g.restore();
      // ojos
      const ey = K === 3 ? -2.5 : -2, open = this.blink < 0 && !mad ? .15 : 1;
      for (const [x, w] of [[r * .02, 5.4], [r * .62, 4.4]]) {
        g.save(); g.translate(x, ey); if (hurt) { g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(-3.6, -3.6); g.lineTo(3.6, 3.6); g.moveTo(3.6, -3.6); g.lineTo(-3.6, 3.6); g.stroke(); g.restore(); continue; }
        g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); const s = x < 3 ? 1 : -1; g.moveTo(-w, (mad ? -3.5 : -1) * s * open); g.quadraticCurveTo(-w * .2, -5.6 * open, w, (mad ? 3 : 1) * s * -open * (s > 0 ? -.2 : 1)); g.quadraticCurveTo(0, 5.8 * open, -w, (mad ? -3.5 : -1) * s * open); g.closePath(); g.stroke(); g.fill(); if (open > .5) { g.fillStyle = INK; g.beginPath(); g.arc(1.6, .3, 2.1, 0, 7); g.fill(); } g.restore();
      }
      // boca
      if (K !== 3) { g.fillStyle = p.s; g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); const my = r * .55; if (hurt || mad) { g.ellipse(r * .36, my, 5.6, hurt ? 4.8 : 3.8, 0, 0, 7); g.stroke(); g.fillStyle = INK; g.fill(); g.fillStyle = PAPER; g.fillRect(r * .36 - 3.6, my - (hurt ? 4 : 2.8), 7.2, 2.4); } else { g.ellipse(r * .36, my, 6.2, 3.4, 0, 0, 7); g.stroke(); g.fill(); g.beginPath(); g.moveTo(r * .36 - 4, my); g.quadraticCurveTo(r * .36 + 1, my + (this.mood === 'win' || this.mood === 'hips' ? 3 : -.4), r * .36 + 4.6, my - 1); g.lineWidth = 1.8; g.stroke(); } }
      if (K === 1) { g.fillStyle = YEL; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(-r * .62, r * .72, 3.2, 0, 7); g.stroke(); g.fill(); }
    }
    g.restore();
  }

  item(g, z, b, mode, col, paint) {
    const f = this.f; if (!f || !f.itk) return; const two = f.itk === 2;
    const X = two ? (z.h1[0] + z.h2[0]) / 2 : z.h1[0], Y = two ? (z.h1[1] + z.h2[1]) / 2 - 20 : z.h1[1]; g.save(); g.translate(X, Y); if (!two) g.rotate(PI - z.w1 + (f.itk === 3 ? 0 : .1)); 
    if (!two) g.translate(0, f.itk === 3 ? -34 : -20);
    drawItem(g, f.itk - 1, mode, col); g.restore();
  }
}

export function drawItem(g, k, mode = 0, col = PAPER, id = 0) {
  g.lineJoin = g.lineCap = 'round';
  const line = (pts, c, w) => { for (const [cc, ww] of mode === 1 ? [[col, w + 9]] : mode === 2 ? [[col, w]] : [[INK, w + 4.4], [c, w]]) { g.strokeStyle = cc; g.lineWidth = ww; g.beginPath(); for (const s of pts) { g.moveTo(s[0], s[1]); for (let i = 2; i < s.length; i += 2) g.lineTo(s[i], s[i + 1]); } g.stroke(); } };
  const shape = (c, path) => { g.beginPath(); path(); if (mode === 2) { g.fillStyle = col; g.fill(); return; } g.strokeStyle = mode === 1 ? col : INK; g.lineWidth = mode === 1 ? 11 : 4.6; g.stroke(); if (!mode) { g.fillStyle = c; g.fill(); } };
  if (k === 0) { line([[-12, 22, 11, -2], [12, 22, -11, -2]], '#c9c0aa', 3.6); shape(RED, () => g.roundRect(-15, -5, 30, 7, 2)); line([[-12, -4, -12, -24], [12, -4, 12, -24]], '#c9c0aa', 3.6); shape(RED, () => g.roundRect(-15, -27, 30, 12, 3)); }
  else if (k === 1) { // piñata de siete picos
    const cs = [PINK, YEL, TEAL, RED, ORANGE, PAPER, GREEN]; for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 - PI / 2; shape(cs[i], () => { g.moveTo(cos(a - .42) * 13, sin(a - .42) * 13); g.lineTo(cos(a) * 31, sin(a) * 31); g.lineTo(cos(a + .42) * 13, sin(a + .42) * 13); g.closePath(); }); if (!mode) { g.strokeStyle = cs[(i + 2) % 7]; g.lineWidth = 2; g.beginPath(); g.moveTo(cos(a) * 31, sin(a) * 31); g.lineTo(cos(a - .15) * 39, sin(a - .15) * 39); g.moveTo(cos(a) * 31, sin(a) * 31); g.lineTo(cos(a + .15) * 38, sin(a + .15) * 38); g.stroke(); } }
    shape(RED, () => g.arc(0, 0, 15, 0, 7)); if (!mode) { g.strokeStyle = YEL; g.lineWidth = 3.4; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.stroke(); g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); }
  } else if (k === 2) { line([[-9, 46, -8, -46], [9, 46, 8, -46]], YEL, 4.6); line([-34, -18, -2, 14, 30].map(y => [-8, y, 8, y]), YEL, 3.6); }
  else { const c = [PINK, YEL, TEAL, RED][id % 4]; shape(c, () => { g.moveTo(-14, -7); g.lineTo(-7, 0); g.lineTo(-14, 7); g.closePath(); g.moveTo(14, -7); g.lineTo(7, 0); g.lineTo(14, 7); g.closePath(); }); shape(c, () => g.arc(0, 0, 8, 0, 7)); if (!mode) { g.strokeStyle = PAPER; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 4, 0, 4.4); g.stroke(); } }
}
export function drawChancla(g, col = TEAL) { g.lineJoin = 'round'; for (const [c, w] of [[PAPER, 11], [INK, 5]]) { g.beginPath(); g.ellipse(0, 0, 19, 8.5, 0, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } g.fillStyle = col; g.fill(); g.fillStyle = dots(g, INK, 4.2, 1); g.beginPath(); g.ellipse(-4, 1, 11, 5, 0, 0, 7); g.fill(); for (const [c, w] of [[INK, 7], [PINK, 3.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-2, -8); g.lineTo(11, 0); g.lineTo(-2, 8); g.stroke(); } }

// Retrato para el marcador
export function portrait(canvas, k, pal, size = 64, sad = false) {
  const d = Math.min(2, window.devicePixelRatio || 1); canvas.width = canvas.height = size * d; const g = canvas.getContext('2d'), q = new Puppet(k, pal); q.mood = sad ? 'sad' : 'hips'; q.blink = 2; q.cur = POSE.hips.slice(); q.f = { st: 0 }; q.air = false; const z = q.joints(), s = size * d / 66; g.scale(s, s); g.translate((k === 3 ? 28 : 32) - z.head[0], 44 - z.head[1]); g.lineJoin = g.lineCap = 'round'; q.parts(g, z, BODY[k], 1, PAPER); q.parts(g, z, BODY[k], 0);
}
