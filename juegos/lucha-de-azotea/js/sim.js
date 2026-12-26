// Simulación de la pelea. Pura: sin DOM ni reloj propio, 60 pasos por segundo.
// stepFighter() solo toca a un luchador: así el invitado puede adelantar su propio movimiento
// y volver a calcularlo cuando llega la verdad del anfitrión. Los choques los decide World.step().
import { B, ST, BLAST, FIGHTERS, ATK, AI, SPEC, ITEMS, STAGES, MV } from './data.js';

export const DT = 1 / 60, G = 2200, FALL = 940, FAST = 1320, RUN = 385, MAX_ITEMS = 4;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sgn = v => v < 0 ? -1 : 1;
const appr = (v, to, d) => v < to ? Math.min(to, v + d) : Math.max(to, v - d);

// Campos que viajan por la red, en orden. Los decimales se recortan a una cifra.
export const FIELDS = ['x', 'y', 'vx', 'vy', 'fc', 'st', 't', 'at', 'gr', 'pl', 'dj', 'ad', 'inv', 'hs', 'hst', 'pct', 'lives', 'cd', 'ch', 'jb', 'co', 'drop', 'prev', 'hold', 'by', 'itk', 'itu', 'buf', 'bt', 'dc', 'lc', 'lg', 'boost', 'dx', 'dy', 'thr', 'spin', 'kos'];
export const pack = f => FIELDS.map(k => Math.round(f[k] * 10) / 10);
export const unpack = (a, f = {}) => { for (let i = 0; i < FIELDS.length; i++) f[FIELDS[i]] = a[i]; return f; };

export function newFighter(id, k, x, y, lives) {
  return { id, k, x, y, px: x, py: y, vx: 0, vy: 0, fc: x > 0 ? -1 : 1, st: ST.FREE, t: 0, at: 0, gr: 0, pl: -1, dj: 1, ad: 1, inv: 0, hs: 0, hst: 0, pct: 0, lives, cd: 0, ch: 0, jb: 0, co: 0, drop: 0, prev: 0,
    hold: -1, by: -1, itk: 0, itu: 0, buf: 0, bt: 0, dc: 0, lc: 0, lg: 0, boost: 0, dx: 0, dy: 0, thr: 0, spin: 0, kos: 0,
    mask: 0, mash: 0, last: -1, lastT: 0, body: 0, dealt: 0, falls: 0, outAt: 0, doom: 0 };
}

export function platAt(p, tick) {
  if (!p.move) return p;
  const a = Math.sin((tick / p.move.per + p.move.ph) * Math.PI * 2), c = (1 - Math.cos((tick / p.move.per + p.move.ph) * Math.PI * 2)) / 2;
  return { x: p.x + p.move.ax * c, y: p.y + p.move.ay * a, w: p.w };
}
const TANK = { w: 84, h: 98 };
export { TANK };

// Suelos de un sentido: plataformas (índice i) y tapas de tinacos vivos (100 + i)
function eachPlat(w, fn) {
  const s = w.stage;
  for (let i = 0; i < s.plats.length; i++) { const p = platAt(s.plats[i], w.tick), q = s.plats[i].move ? platAt(s.plats[i], w.tick - 1) : p; if (fn(i, p.x, p.y, p.w, q.y)) return; }
  for (let i = 0; i < s.tanks.length; i++) if (w.tanks[i] > 0) { const t = s.tanks[i]; if (fn(100 + i, t.x - TANK.w / 2, t.y - TANK.h, TANK.w, t.y - TANK.h)) return; }
}

const go = (f, st) => { f.st = st; f.t = 0; f.mask = 0; };
function attack(w, f, at) { go(f, ST.ATK); f.at = at; f.buf = 0; const a = ATK[at]; if (a.lunge && f.gr) f.vx = f.fc * Math.max(a.lunge * FIGHTERS[f.k].speed, Math.abs(f.vx) * 0.6); w.emit('swing', f.id, f.x, f.y, at); }

function land(w, f, y, pl) {
  const v = f.vy; f.y = y; f.vy = 0; f.gr = 1; f.pl = pl; f.dj = 1; f.ad = 1; f.co = 6; f.lg = 0;
  if (v > 260) w.emit('land', f.id, f.x, y, Math.round(v));
}

function move(w, f) {
  const c = FIGHTERS[f.k], hw = c.w / 2, s = w.stage, hurt = f.st === ST.HURT;
  if (f.gr && f.pl >= 0 && f.pl < 100 && s.plats[f.pl]?.move) { const a = platAt(s.plats[f.pl], w.tick - 1), b = platAt(s.plats[f.pl], w.tick); f.x += b.x - a.x; f.y = b.y; }
  const ox = f.x, oy = f.y;
  f.x += f.vx * DT; f.y += f.vy * DT;
  // Cuerdas del ring: solo frenan de adentro hacia afuera
  for (const r of s.vropes) {
    if (f.y > r.top && f.y < 6 && (f.x + hw * r.s * 0.6 - r.x) * r.s >= 0 && (ox + hw * r.s * 0.6 - r.x) * r.s < 26 && f.vx * r.s > 0) {
      if (hurt && Math.abs(f.vx) > 1250) continue;
      const v = Math.abs(f.vx); if (v < 60) { f.x = r.x - hw * r.s * 0.6; f.vx = 0; continue; }
      f.x = r.x - hw * r.s * 0.6 - r.s; f.vx = -r.s * clamp(v * 1.15, 480, 980); f.boost = 34; if (!hurt && f.st !== ST.SPEC) f.fc = -r.s;
      w.emit('rope', f.id, r.x, f.y - 50, Math.round(v));
    }
  }
  // Paredes de los edificios
  for (const b of s.solids) {
    if (f.y > b.y + 8 && f.x + hw > b.x && f.x - hw < b.x + b.w && oy > b.y + 2) {
      const left = ox < b.x + b.w / 2; f.x = left ? b.x - hw : b.x + b.w + hw;
      if (hurt && Math.abs(f.vx) > 300) { f.vx *= -0.65; w.emit('bounce', f.id, left ? b.x : b.x + b.w, f.y - 40, 0); } else f.vx = 0;
    }
  }
  // Suelos
  let ground = false;
  if (f.vy >= 0 || f.gr) {
    for (const b of s.solids) if (oy <= b.y + 10 && f.y >= b.y - (f.gr ? 2 : 0) && f.x + hw * 0.6 > b.x && f.x - hw * 0.6 < b.x + b.w) {
      ground = true; if (hurt && f.vy > 420) { f.y = b.y; f.vy *= -0.5; f.vx *= 0.8; f.gr = 0; w.emit('bounce', f.id, f.x, b.y, Math.round(f.vy)); ground = false; } else if (!f.gr) land(w, f, b.y, -1); else { f.y = b.y; f.vy = 0; f.pl = -1; } break;
    }
    if (!ground && !f.drop && f.vy >= 0) eachPlat(w, (i, x, y, pw, y0) => {
      if (oy <= y0 + 3 && f.y >= y - (f.gr && f.pl === i ? 3 : 0) && f.x + hw * 0.5 > x && f.x - hw * 0.5 < x + pw) {
        if (hurt && f.vy > 420) { f.y = y; f.vy *= -0.5; f.vx *= 0.8; w.emit('bounce', f.id, f.x, y, 0); return true; }
        ground = true; if (!f.gr) land(w, f, y, i); else { f.y = y; f.vy = 0; f.pl = i; } return true;
      }
    });
    if (!ground && f.vy > 0 && !f.drop) for (const r of s.hropes) if (oy <= r.y && f.y >= r.y && f.x > r.x1 && f.x < r.x2 && !(f.prev & B.D && !hurt)) {
      f.y = r.y - 1; const jump = !hurt && f.prev & (B.J | B.U); f.vy = -clamp(f.vy * 0.95 + (jump ? 340 : 60), jump ? 1080 : 640, 1240); f.dj = 1; f.ad = 1; f.gr = 0; f.boost = 40;
      if (f.st === ST.SPEC && f.k === 2) { go(f, ST.FREE); f.thr = 0; } // el sentón rebota en vez de quedarse clavado en la cuerda
      if (f.st === ST.ATK && ATK[f.at].air) go(f, ST.FREE);
      w.emit('rope', f.id, f.x, r.y, Math.round(-f.vy)); break;
    }
  }
  if (!ground && f.gr) { f.gr = 0; f.pl = -1; }
}

function grav(f, k = 1, max = FALL) { f.vy = Math.min(max, f.vy + G * k * DT); }
function jump(w, f, c) {
  if (f.gr || f.co > 0) { f.vy = -805 * c.jump; f.gr = 0; f.pl = -1; f.co = 0; f.jb = 0; w.emit('jump', f.id, f.x, f.y, 0); return true; }
  if (f.dj > 0) { f.dj--; f.vy = -760 * c.jump; f.jb = 0; const d = (f.prev & B.R ? 1 : 0) - (f.prev & B.L ? 1 : 0); if (d) f.vx = d * Math.max(Math.abs(f.vx) * 0.7, 250 * c.air); f.spin = 1; w.emit('dj', f.id, f.x, f.y, 0); return true; }
  return false;
}

// Un cuadro de un luchador con su entrada. No mira a los demás.
export function stepFighter(w, f, inp) {
  const c = FIGHTERS[f.k], press = inp & ~f.prev, was = f.prev; f.prev = inp; f.px = f.x; f.py = f.y;
  if (press & (B.J | B.U)) f.jb = 7; else if (f.jb) f.jb--;
  const ask = press & (B.H | B.G | B.E | B.S); if (ask) { f.buf = ask & B.S || ask & B.E || ask & B.G || B.H; f.bt = 8; } else if (f.bt && !--f.bt) f.buf = 0;
  if (f.st === ST.DEAD) return;
  if (f.hs > 0) { f.hs--; return; }
  f.t++;
  for (const k of ['inv', 'cd', 'dc', 'lc', 'boost', 'drop']) if (f[k] > 0) f[k]--;
  if (!f.gr && f.co > 0) f.co--;
  const dir = (inp & B.R ? 1 : 0) - (inp & B.L ? 1 : 0), up = inp & B.U, dn = inp & B.D;

  switch (f.st) {
    case ST.OUT: if (f.t >= 80) { go(f, ST.RESP); f.x = f.px = f.dx; f.y = f.py = -430; f.vx = f.vy = 0; f.pct = 0; f.inv = 300; w.emit('resp', f.id, f.x, f.y, 0); } return;
    case ST.RESP: if ((f.t > 25 && press) || f.t > 160) { go(f, ST.FREE); f.inv = 100; f.dj = 1; f.ad = 1; f.gr = 0; if (press & (B.J | B.U)) { f.vy = -600; f.jb = 0; } } else f.y = -430 + Math.min(1, f.t / 40) * 60; return;
    case ST.HELD: return;
    case ST.HURT: {
      grav(f, f.t < 6 ? 0.2 : 0.75, 1500); f.vx *= f.gr ? 0.9 : 0.986; if (dir) f.vx += dir * 420 * DT;
      if (f.t >= f.hst) { go(f, ST.FREE); f.dj = Math.max(f.dj, 1); break; }
      if (f.t > 12 && f.gr && f.buf === B.E) { go(f, ST.FREE); break; }
      break;
    }
    case ST.LEDGE:
      f.vx = f.vy = 0;
      if (f.jb && f.t > 5) { f.vy = -800 * c.jump; f.jb = 0; go(f, ST.FREE); f.lc = 26; w.emit('jump', f.id, f.x, f.y, 0); } else if (dn && press || f.t > 200) { go(f, ST.FREE); f.lc = 26; f.vy = 120; } else return;
      break;
    case ST.DODGE:
      if (f.dy === 0 && f.dx === 0) { f.vx *= 0.7; if (!f.gr) grav(f, 0.6); } else { const k = f.t < 14 ? 1 : 0.86; if (f.t >= 14) { f.vx *= k; f.vy *= k; } if (f.gr) f.vy = 0; else if (f.t > 14) grav(f, 0.6); }
      if (f.t >= (f.gr ? 24 : 27)) { go(f, ST.FREE); f.dc = 20; }
      break;
    case ST.CHG: {
      f.vx = appr(f.vx, 0, 1700 * DT); grav(f); f.ch = Math.min(60, f.ch + 1); if (dir) f.fc = dir;
      if (!f.gr) { go(f, ST.FREE); break; }
      if (f.jb && jump(w, f, c)) { go(f, ST.FREE); break; }
      if (f.buf === B.E) { go(f, ST.FREE); break; }
      if (!(inp & B.H) || f.t > 95) { const ch = f.ch; attack(w, f, AI.cargado); f.ch = ch; }
      break;
    }
    case ST.GRAB: f.vx = appr(f.vx, 0, 1500 * DT); grav(f); if (f.t >= 26) go(f, ST.FREE); break;
    case ST.HOLD:
      f.vx = appr(f.vx, dir * 130, 2000 * DT); grav(f);
      if (f.t > 8 && (press & (B.G | B.H) || f.buf & (B.G | B.H))) { f.thr = up ? 2 : dn ? 3 : dir && dir !== f.fc ? 1 : 0; f.buf = 0; go(f, ST.ATK); f.at = AI.tiro; w.emit('swing', f.id, f.x, f.y, AI.tiro); }
      break;
    case ST.SPEC: special(w, f, c, inp, dir, up, dn); break;
    case ST.ATK: {
      const a = ATK[f.at];
      if (f.gr) { if (a.air && f.at !== AI.silla && f.at !== AI.escalera && f.at !== AI.arroja && f.t > 2) { f.t = Math.max(f.t, a.tot - 5); } f.vx = appr(f.vx, 0, (f.t < a.st + a.ac ? 900 : 1900) * DT); } else { if (dir) f.vx = appr(f.vx, dir * RUN * c.air, 1100 * DT); if (f.at === AI.codazo && f.t < 9) f.vy = Math.min(f.vy, 60); }
      grav(f, 1, f.at === AI.codazo ? FAST : FALL);
      // encadenar golpes rápidos
      if ((f.at === AI.jab1 || f.at === AI.jab2) && f.t > a.st + a.ac && f.buf === B.H) { if (dir) f.fc = dir; attack(w, f, f.at + 1); break; }
      if (f.t >= a.tot) { const chg = f.gr && inp & B.H && was & B.H && !f.itk && f.at !== AI.cargado && !a.air; go(f, chg ? ST.CHG : ST.FREE); f.ch = 0; if (chg) w.emit('chg', f.id, f.x, f.y, 0); }
      break;
    }
  }
  if (f.st === ST.FREE) free(w, f, c, inp, press, dir, up, dn);
  move(w, f);
  // Colgarse de la cornisa
  if (f.st === ST.FREE && !f.gr && f.vy > -80 && !f.lc && !dn) for (const b of w.stage.solids) for (const s of [-1, 1]) {
    const ex = s < 0 ? b.x : b.x + b.w, out = (f.x - ex) * s;
    if (out > 0 && out < c.w / 2 + 22 && f.y - c.h * 0.85 > b.y - 34 && f.y - c.h * 0.85 < b.y + 34 && !w.stage.hropes.some(r => Math.abs(r.y - b.y) < 40 && ex + s * 20 > r.x1 && ex + s * 20 < r.x2)) {
      go(f, ST.LEDGE); f.x = ex + s * c.w / 2; f.y = b.y + c.h * 0.85; f.vx = f.vy = 0; f.fc = -s; f.dj = 1; f.ad = 1; if (!f.lg) { f.inv = Math.max(f.inv, 34); f.lg = 1; } w.emit('ledge', f.id, ex, b.y, 0); return;
    }
  }
}

function free(w, f, c, inp, press, dir, up, dn) {
  const max = RUN * (f.gr ? c.speed : c.air) * (f.itk === 3 ? 0.86 : 1), acc = f.gr ? 4200 : 2300;
  if (f.gr) { if (dir) { f.fc = dir; f.vx = Math.abs(f.vx) > max && f.vx * dir > 0 ? appr(f.vx, dir * max, 900 * DT) : appr(f.vx, dir * max, acc * DT); } else f.vx = appr(f.vx, 0, (f.boost ? 700 : 3000) * DT); }
  else { if (dir) f.vx = Math.abs(f.vx) > max && f.vx * dir > 0 ? appr(f.vx, dir * max, 500 * DT) : appr(f.vx, dir * max, acc * DT); else f.vx = appr(f.vx, 0, 500 * DT); }
  if (dn && !f.gr && f.vy > -60) { f.vy = Math.max(f.vy, 700); grav(f, 1.6, FAST); } else grav(f, f.vy < 0 && !(inp & (B.J | B.U)) && f.t > 3 && !f.spin ? 1.75 : 1);
  if (f.gr) f.spin = 0; else if (f.vy > 0) f.spin = 0;
  if (press & B.D && f.gr && f.pl >= 0) { f.drop = 9; f.gr = 0; f.y += 4; f.vy = 120; }
  if (f.buf) {
    const b = f.buf;
    if (b === B.S && !f.cd) { f.buf = 0; go(f, ST.SPEC); f.dx = f.dy = 0; f.cd = c.cd; if (dir) f.fc = dir; f.dx = dir; f.dy = up ? -1 : dn ? 1 : 0; if (f.k === 3) { if (!f.dx && !f.dy) { f.dx = f.fc; f.dy = 0; } } w.emit('spec', f.id, f.x, f.y, f.k); return; }
    if (b === B.E && !f.dc && (f.gr || f.ad)) {
      f.buf = 0; go(f, ST.DODGE); f.inv = Math.max(f.inv, 17); let dy = f.gr ? 0 : up ? -1 : dn ? 1 : 0; const n = Math.hypot(dir, dy) || 1; f.dx = dir; f.dy = dy;
      if (f.gr) f.vx = dir * 560; else { f.ad = 0; if (dir || dy) { f.vx = dir / n * 640; f.vy = dy / n * 640; } else f.vy *= 0.3; }
      w.emit('dodge', f.id, f.x, f.y, dir); return;
    }
    if (b === B.G) { f.buf = 0; if (dir) f.fc = dir; if (f.itk) { f.thr = up ? 2 : dn ? 3 : 0; attack(w, f, AI.arroja); } else { go(f, ST.GRAB); w.emit('grab', f.id, f.x, f.y, 0); } return; }
    if (b === B.H) {
      if (dir && f.gr) f.fc = dir;
      if (f.itk === 2) { f.thr = up ? 2 : dn ? 3 : 0; attack(w, f, AI.arroja); return; }
      if (f.itk) { if (dir) f.fc = dir; attack(w, f, f.itk === 1 ? AI.silla : AI.escalera); return; }
      if (f.gr) { attack(w, f, up ? AI.gancho : dn ? AI.barrida : dir ? AI.lazo : AI.jab1); return; }
      if (dir && !up && !dn) f.fc = dir;
      attack(w, f, up ? AI.tijera : dn ? AI.codazo : AI.patada); return;
    }
  }
  if (f.jb) jump(w, f, c);
}

function special(w, f, c, inp, dir, up, dn) {
  const t = f.t, end = SPEC[f.k].tot;
  if (f.k === 0) { // remolino: cada vuelta puede volver a pegar
    if (t === 39 || (t < 39 && t % 9 === 0)) f.mask = 0;
    if (t < 6) { f.vx *= 0.8; f.vy = Math.min(f.vy, 60); } else { f.vx = appr(f.vx, (dir || f.fc) * 560, 2600 * DT); if (dir) f.fc = dir; if (!f.gr) { f.vy = up && t < 30 ? appr(f.vy, -330, 5200 * DT) : Math.min(f.vy + 500 * DT, 170); } else f.vy = 60; }
  } else if (f.k === 1) { // chancla: el proyectil lo crea el anfitrión en el cuadro 10
    if (t === 1 && !f.gr) f.vy = -470; f.vx = appr(f.vx, 0, 900 * DT); grav(f, 0.8);
  } else if (f.k === 2) { // sentón: sube, se detiene y cae
    if (t === 5) { f.vy = f.gr || f.co ? -860 : -640; f.gr = 0; f.pl = -1; f.thr = 0; }
    if (t < 5) { f.vx *= 0.8; grav(f); } else if (f.thr === 0) { f.vx = appr(f.vx, dir * 260, 2200 * DT); grav(f, 1); if (f.vy > -60) { f.thr = 1; f.vy = 1500; f.vx *= 0.3; } } else if (f.thr === 1) { f.vy = 1500; if (f.gr) { f.thr = 2; f.t = 62; f.vy = 0; f.vx = 0; } else if (t > 59) f.t = 59; } else f.vx = 0;
    if (f.thr < 2 && t > 5) { if (f.y > BLAST.b) go(f, ST.FREE); return; }
  } else { // picada
    const n = Math.hypot(f.dx, f.dy) || 1; if (t < 6) { f.vx *= 0.6; f.vy *= 0.6; } else if (t < 19) { f.vx = f.dx / n * 940; f.vy = f.dy / n * 860; if (f.dx) f.fc = sgn(f.dx); if (f.gr && f.dy < 0) { f.gr = 0; f.pl = -1; } } else { f.vx *= 0.86; f.vy *= 0.86; }
  }
  if (t >= end) { go(f, ST.FREE); f.thr = 0; }
}

// Zona de golpe activa de un luchador en este cuadro, o null
export function hitbox(f) {
  if (f.hs > 0) return null;
  const c = FIGHTERS[f.k], z = c.h / 94;
  if (f.st === ST.ATK) {
    const a = ATK[f.at]; if (!a.r || f.t <= a.st || f.t > a.st + a.ac) return null;
    const ch = f.at === AI.cargado ? f.ch / 60 : 0;
    return { x: f.x + f.fc * a.x * z, y: f.y + a.y * z, r: a.r * z * (1 + ch * 0.15), dmg: a.dmg * (1 + ch * 0.9), kb: a.kb + ch * 130, kg: a.kg * (1 + ch * 0.45), ang: a.ang, dir: f.fc, heavy: a.heavy, m: f.at };
  }
  if (f.st === ST.SPEC) {
    if (f.k === 0 && f.t > 6 && f.t < 47) { const last = f.t > 38; return { x: f.x, y: f.y - 48, r: 58, dmg: last ? 6 : 2.5, kb: last ? 430 : 210, kg: last ? 620 : 20, ang: last ? 48 : 55, dir: f.fc, heavy: last, m: MV.SPEC }; }
    if (f.k === 2 && f.thr === 1) return { x: f.x, y: f.y - 24, r: 46, dmg: 11, kb: 330, kg: 420, ang: -70, dir: f.fc, heavy: 1, m: MV.SPEC + 2 };
    if (f.k === 3 && f.t > 5 && f.t < 20) return { x: f.x + f.fc * 14, y: f.y - 46, r: 40, dmg: 10, kb: 400, kg: 640, ang: f.dy < 0 ? 72 : f.dy > 0 ? -60 : 34, dir: f.fc, heavy: 1, m: MV.SPEC + 3 };
  }
  return null;
}
const circRect = (x, y, r, rx, ry, rw, rh) => { const dx = x - clamp(x, rx, rx + rw), dy = y - clamp(y, ry, ry + rh); return dx * dx + dy * dy < r * r; };
export const touches = (x, y, r, f) => { const c = FIGHTERS[f.k], h = f.st === ST.HURT && f.gr ? c.h * 0.6 : f.gr && f.prev & B.D && f.st === ST.FREE ? c.h * 0.7 : c.h; return circRect(x, y, r, f.x - c.w / 2, f.y - h, c.w, h); };
const outside = f => f.x < BLAST.l || f.x > BLAST.r || f.y > BLAST.b || (f.y < BLAST.t && f.st === ST.HURT);
export const KO_HS = 20, LAST_HS = 46; // cuadros que se detiene la acción en un remate
export const playing = f => f.st !== ST.DEAD && f.st !== ST.OUT && f.st !== ST.RESP;

export class World {
  constructor({ stage = 0, fighters = [], lives = 3, items = true, seed = 1 } = {}) {
    this.stage = STAGES[stage]; this.si = stage; this.tick = 0; this.seed = seed >>> 0 || 1; this.events = []; this.withItems = items;
    this.f = fighters.map((k, i) => newFighter(i, k, this.stage.spawns[i % 6], 0, lives));
    for (const f of this.f) { f.gr = 1; f.dx = this.stage.spawns[f.id % 6] * 0.4; }
    this.tanks = this.stage.tanks.map(() => 22); this.tankBack = this.stage.tanks.map(() => 0);
    this.items = []; this.shots = []; this.nid = 1; this.nextItem = 320; this.freeze = 0;
  }
  rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  emit(t, id, x, y, a = 0, b = 0) { if (this.events.length < 90) this.events.push([t, id, Math.round(x), Math.round(y), a, b]); }

  addFighter(k, lives) { const f = newFighter(this.f.length, k, 0, -430, lives); f.st = ST.RESP; f.inv = 200; f.dx = this.stage.spawns[f.id % 6] * 0.4; f.x = f.px = f.dx; this.f.push(f); return f; }

  release(f, hop = true) { // suelta a quien tenga agarrado
    const v = this.f[f.hold]; f.hold = -1; if (v && v.st === ST.HELD) { go(v, ST.FREE); v.by = -1; v.vy = hop ? -330 : 0; v.vx = -f.fc * -120; v.inv = Math.max(v.inv, 12); }
    if (f.st === ST.HOLD) go(f, ST.FREE);
  }
  dropItem(f, vx = 0) { if (!f.itk) return; this.items.push({ id: this.nid++, k: f.itk - 1, x: f.x, y: f.y - 60, vx: vx || this.rnd() * 200 - 100, vy: -380, r: 0, live: 0, by: -1, u: f.itu, t: 0 }); f.itk = 0; f.itu = 0; }

  hit(v, h, by, stop = true) {
    if (v.inv > 0 || !playing(v)) return false;
    const doomed = v.st === ST.HURT && v.doom, c = FIGHTERS[v.k], a = this.f[by], p = a ? FIGHTERS[a.k].pow : 1, boost = a && a.boost > 0 && h.heavy !== undefined ? 1.12 : 1;
    if (v.hold >= 0) this.release(v); if (v.st === ST.HELD) { const o = this.f[v.by]; if (o) { o.hold = -1; if (o.st === ST.HOLD) go(o, ST.FREE); } v.by = -1; }
    const dmg = h.dmg * p * 1.15; v.pct = Math.min(999, v.pct + dmg); if (a && a !== v) { a.dealt += dmg; v.last = by; v.lastT = 480; }
    let L = (h.kb + h.kg * 1.25 * v.pct / 100) * (h.fix ? 1 : p * boost) / c.weight, ang = h.ang;
    const di = (v.prev & B.U ? 1 : 0) - (v.prev & B.D ? 1 : 0); if (ang > 0) ang = clamp(ang + di * 9, 5, 100);
    if (ang < 0 && v.gr) { ang = -ang; L *= 0.75; }
    const rad = ang * Math.PI / 180; go(v, ST.HURT); v.vx = Math.cos(rad) * L * h.dir; v.vy = -Math.sin(rad) * L; v.gr = 0; v.pl = -1; v.hst = Math.round(clamp(8 + L * 0.034, 10, 70)); v.fc = -h.dir || 1; v.ad = 1; v.dj = 1; v.body = h.body || 0; v.boost = 0; v.buf = 0;
    const hs = stop ? Math.round(clamp(3 + dmg * 0.55 + (L > 1150 ? 6 : 0), 3, 17)) : 3; v.hs = hs; if (a && stop) a.hs = hs;
    if (L > 760 && v.itk) this.dropItem(v);
    this.emit('hit', v.id, h.x, h.y, Math.round(L), by);
    v.doom = a && a !== v && L > 700 && this.lethal(v) ? 1 : 0; if (v.doom && !doomed) this.finisher(v, a, h); // rematar a quien ya va volando no cuenta dos veces
    return true;
  }
  // ¿Este golpe saca a la víctima aunque luche por volver? Se adelanta su vuelo en una copia.
  lethal(v) {
    const g = { ...v, hs: 0 }, w = { stage: this.stage, tick: this.tick, tanks: this.tanks, emit() {} }, back = v.vx > 0 ? B.L : B.R;
    for (let i = 0; i < v.hst && g.st === ST.HURT; i++) { w.tick++; stepFighter(w, g, back); if (outside(g)) return true; if (this.stage.tanks.some((t, i) => this.tanks[i] > 0 && circRect(g.x, g.y - 45, 30, t.x - TANK.w / 2, t.y - TANK.h, TANK.w, TANK.h))) return false; }
    return false;
  }
  // Remate: los dos se quedan clavados un instante. Si con él se acaba la pelea, se detiene toda la azotea.
  finisher(v, a, h) {
    const last = v.lives === 1 && this.f.every(o => o === v || o === a || o.st === ST.DEAD);
    if (last) { this.freeze = LAST_HS; for (const o of this.f) o.hs = LAST_HS; } else { v.hs = Math.max(v.hs, KO_HS); if (a.hs) a.hs = Math.max(a.hs, KO_HS); }
    this.emit('remate', v.id, h.x, h.y, a.id, (h.m || 0) + (last ? 100 : 0));
  }

  damageTank(i, d, by) {
    if (this.tanks[i] <= 0) return; this.tanks[i] -= d; const t = this.stage.tanks[i];
    if (this.tanks[i] > 0) return this.emit('tank', i, t.x, t.y - 50, 0);
    this.tanks[i] = 0; this.tankBack[i] = 1300; this.emit('water', i, t.x, t.y - 40, by);
    for (const v of this.f) if (v.id !== by && Math.hypot(v.x - t.x, v.y - 40 - (t.y - 40)) < 210) this.hit(v, { dmg: 5, kb: 480, kg: 180, ang: 52, dir: sgn(v.x - t.x), x: v.x, y: v.y - 50, fix: 1, m: MV.TANK }, by, false);
    if (this.withItems && this.rnd() < 0.7) this.spawnItem([0, 1, 2, 3, 3][Math.floor(this.rnd() * 5)], t.x, t.y - 60, this.rnd() * 240 - 120, -620);
  }
  spawnItem(k, x, y, vx, vy) { if (this.items.length < 14) this.items.push({ id: this.nid++, k, x, y, vx, vy, r: 0, live: 0, by: -1, u: ITEMS[k].uses, t: 0 }); }
  boom(it) { // la piñata revienta: golpe en área y dulces
    this.emit('boom', it.by, it.x, it.y, 0); const I = ITEMS[1];
    for (const v of this.f) if (v.id !== it.by && touches(it.x, it.y, 120, v)) this.hit(v, { dmg: I.dmg, kb: I.kb, kg: I.kg, ang: 50, dir: sgn(v.x - it.x), x: v.x, y: v.y - 50, heavy: 1, m: MV.PINATA }, it.by, false);
    for (let i = 0; i < 5; i++) this.spawnItem(3, it.x, it.y - 10, (i - 2) * 130 + this.rnd() * 40, -520 - this.rnd() * 180);
  }

  step(inputs) {
    this.tick++;
    for (const f of this.f) stepFighter(this, f, inputs[f.id] | 0);
    for (const f of this.f) if (playing(f)) { this.act(f); if (f.lastT > 0 && !--f.lastT) f.last = -1; if (f.body > 0) this.bodyHit(f); }
    for (const f of this.f) { const v = f.hold >= 0 ? this.f[f.hold] : null; if (v) { v.px = v.x; v.py = v.y; v.x = f.x + f.fc * 4; v.y = f.y - FIGHTERS[f.k].h * 0.92; v.vx = v.vy = 0; v.gr = 0; v.fc = f.fc; } }
    if (this.freeze > 0) this.freeze--; else { this.stepShots(); this.stepItems(); this.stepTanks(); }
    for (const f of this.f) if (playing(f) && f.st !== ST.HELD && outside(f)) this.ko(f);
  }

  ko(f) {
    if (f.hold >= 0) this.release(f); f.itk = 0; f.lives--; f.falls++; const k = this.f[f.last]; if (k && k !== f) k.kos++;
    this.emit('ko', f.id, clamp(f.x, BLAST.l, BLAST.r), clamp(f.y, BLAST.t, BLAST.b), f.last, f.lives); f.last = -1; f.lastT = 0; f.body = 0; f.vx = f.vy = 0; f.x = f.px = f.dx = this.stage.spawns[f.id % 6] * 0.4; f.y = f.py = -430; f.cd = 0; f.boost = 0;
    if (f.lives > 0) go(f, ST.OUT); else { go(f, ST.DEAD); f.lives = 0; f.outAt = this.tick; }
  }

  act(f) {
    const h = hitbox(f);
    if (h) {
      for (const v of this.f) if (v !== f && !(f.mask & 1 << v.id) && (touches(h.x, h.y, h.r, v) || (h.x - f.x) * f.fc > 30 && touches(f.x + (h.x - f.x) * 0.4, h.y, h.r * 0.7, v))) { f.mask |= 1 << v.id; if (this.hit(v, h, f.id) && f.itk && f.st === ST.ATK && --f.itu <= 0) { this.emit('break', f.itk - 1, h.x, h.y, 0); f.itk = 0; } }
      this.stage.tanks.forEach((t, i) => { if (this.tanks[i] > 0 && !(f.mask & 1 << 8 + i) && circRect(h.x, h.y, h.r, t.x - TANK.w / 2, t.y - TANK.h, TANK.w, TANK.h)) { f.mask |= 1 << 8 + i; f.hs = Math.max(f.hs, 4); this.damageTank(i, h.dmg, f.id); } });
      for (const it of this.items) if (it.k === 1 && !it.live && it.t > 10 && Math.hypot(it.x - h.x, it.y - h.y) < h.r + 26) { it.by = f.id; it.t = -999; }
      for (const s of this.shots) if (s.by !== f.id && Math.hypot(s.x - h.x, s.y - h.y) < h.r + 16) { s.by = f.id; s.vx = f.fc * Math.abs(s.vx || 500) * 1.1; s.t = 0; s.mask = 0; this.emit('tank', -1, s.x, s.y, 0); }
    }
    if (f.st === ST.GRAB && f.t > 5 && f.t < 11 && f.hold < 0) {
      const gx = f.x + f.fc * 40, gy = f.y - 50;
      const it = this.items.find(i => i.k !== 3 && !i.live && Math.abs(i.x - f.x) < 72 && i.y - f.y < 20 && i.y - f.y > -120);
      if (it) { this.items.splice(this.items.indexOf(it), 1); f.itk = it.k + 1; f.itu = it.u; go(f, ST.FREE); this.emit('pick', f.id, f.x, f.y - 60, it.k); return; }
      const v = this.f.find(v => v !== f && playing(v) && !v.inv && v.st !== ST.HELD && v.st !== ST.HOLD && touches(gx, gy, 30, v));
      if (v) { if (v.hold >= 0) this.release(v); go(v, ST.HELD); v.by = f.id; v.mash = 0; go(f, ST.HOLD); f.hold = v.id; f.vx = 0; v.last = f.id; v.lastT = 480; this.emit('held', v.id, v.x, v.y - 50, f.id); }
    }
    if (f.hold >= 0) {
      const v = this.f[f.hold], bits = v.prev & ~(v.pp || 0); v.pp = v.prev; if (bits) v.mash += 7;
      if (f.st === ST.HOLD && f.t + v.mash > 62 + Math.min(60, v.pct * 0.4)) { this.emit('escape', v.id, v.x, v.y, 0); this.release(f); }
      else if (f.st === ST.ATK && f.at === AI.tiro && f.t >= 7) {
        f.hold = -1; v.by = -1; v.st = ST.FREE; v.inv = 0; const th = [[42, 1, 9, 470, 560], [42, -1, 10, 500, 600], [86, 1, 8, 520, 520], [74, 1, 12, 380, 330]][f.thr] || [42, 1, 9, 470, 560];
        if (f.thr === 1) f.fc *= -1; v.x = f.x + f.fc * (f.thr < 2 ? 34 : 6); this.hit(v, { ang: th[0], dir: f.fc, dmg: th[2], kb: th[3], kg: th[4], x: v.x, y: v.y - 40, body: 34, m: MV.THROW }, f.id); this.emit('throw', f.id, f.x, f.y - 80, f.thr);
      } else if (f.st !== ST.HOLD && f.st !== ST.ATK) this.release(f);
    }
    if (f.st === ST.ATK && f.at === AI.arroja && f.t === 6 && f.itk && !f.hs) {
      const s = f.boost ? 1.2 : 1, [vx, vy] = [[f.fc * 900, -190], [0, 0], [f.fc * 60, -1050], [f.fc * 120, 800]][f.thr] || [f.fc * 900, -190];
      this.items.push({ id: this.nid++, k: f.itk - 1, x: f.x + f.fc * 30, y: f.y - 80, vx: vx * s + f.vx * 0.3, vy: vy * s, r: 0, live: 1, by: f.id, u: f.itu - 1, t: 0 }); f.itk = 0; f.itu = 0; this.emit('throw', f.id, f.x, f.y - 80, 9);
    }
    if (f.st === ST.SPEC && f.k === 1 && f.t === 10 && !f.hs) { this.shots.push({ id: this.nid++, x: f.x + f.fc * 34, y: f.y - 66, vx: f.fc * 840, vy: 0, by: f.id, own: f.id, t: 0, mask: 0 }); this.emit('throw', f.id, f.x, f.y - 66, 8); }
    if (f.st === ST.SPEC && f.k === 2 && f.thr === 2 && f.t === 63) { f.t++; this.emit('vapor', f.id, f.x, f.y, 0); for (const v of this.f) if (v !== f && !(f.mask & 1 << v.id) && Math.abs(v.x - f.x) < 175 && Math.abs(v.y - f.y) < 90) this.hit(v, { dmg: 12, kb: 430, kg: 560, ang: 62, dir: sgn(v.x - f.x), x: v.x, y: v.y - 30, heavy: 1, m: MV.SPEC + 2 }, f.id); this.stage.tanks.forEach((t, i) => { if (Math.abs(t.x - f.x) < 150 && Math.abs(t.y - f.y) < 60) this.damageTank(i, 30, f.id); }); }
  }

  bodyHit(f) { // un cuerpo lanzado también golpea
    f.body--; if (f.st !== ST.HURT) { f.body = 0; return; } if (f.hs) return;
    for (const v of this.f) if (v !== f && v.id !== f.last && touches(f.x, f.y - 45, 34, v)) { const by = f.last; f.body = 0; if (this.hit(v, { dmg: 6, kb: 360, kg: 260, ang: 45, dir: sgn(f.vx), x: v.x, y: v.y - 50, m: MV.BODY }, by, false)) f.vx *= 0.4; return; }
  }

  stepShots() {
    for (const s of this.shots) {
      s.t++; const o = this.f[s.own];
      if (s.t < 26) s.vx *= 0.985; else if (o && playing(o)) { const dx = o.x - s.x, dy = o.y - 55 - s.y, n = Math.hypot(dx, dy) || 1; if (s.t === 26) s.mask = 0; s.vx = appr(s.vx, dx / n * 900, 70); s.vy = appr(s.vy, dy / n * 900, 70); if (n < 42 && s.t > 32) { s.t = 999; o.cd = Math.min(o.cd, 40); this.emit('pick', o.id, o.x, o.y - 60, 9); } }
      s.x += s.vx * DT; s.y += s.vy * DT;
      for (const v of this.f) if (v.id !== s.by && v.id !== s.own && !(s.mask & 1 << v.id) && touches(s.x, s.y, 20, v)) { s.mask |= 1 << v.id; this.hit(v, { dmg: 8, kb: 340, kg: 460, ang: 42, dir: sgn(s.vx), x: s.x, y: s.y, m: MV.SPEC + 1 }, s.by, false); }
      this.stage.tanks.forEach((t, i) => { if (this.tanks[i] > 0 && !(s.mask & 1 << 8 + i) && circRect(s.x, s.y, 18, t.x - TANK.w / 2, t.y - TANK.h, TANK.w, TANK.h)) { s.mask |= 1 << 8 + i; this.damageTank(i, 8, s.by); } });
    }
    this.shots = this.shots.filter(s => s.t < 170);
  }

  stepItems() {
    if (this.withItems && --this.nextItem <= 0) {
      this.nextItem = 460 + this.rnd() * 300;
      if (this.items.filter(i => i.k !== 3).length < MAX_ITEMS - 1) { const side = this.rnd() < 0.5 ? -1 : 1, x = side * 900, b = this.stage.solids[Math.floor(this.rnd() * this.stage.solids.length)], tx = b.x + 80 + this.rnd() * (b.w - 160), k = Math.floor(this.rnd() * 3); this.spawnItem(k, x, -200, (tx - x) / 1.3, -836); this.emit('gift', k, x, -200, 0); }
    }
    for (const it of this.items) {
      it.t++; if (it.t < 0) { it.t = 1e4; this.boom(it); continue; }
      const oy = it.y, I = ITEMS[it.k], h = it.k === 3 ? 10 : 22; it.vy = Math.min(1100, it.vy + (it.live && it.vy < 300 ? 900 : 1500) * DT); it.x += it.vx * DT; it.y += it.vy * DT; it.r += (it.live ? it.vx * 0.016 : it.vx * 0.006) * DT * 10;
      if (it.vy > 0) {
        let y = null; for (const b of this.stage.solids) if (oy + h <= b.y + 8 && it.y + h >= b.y && it.x > b.x && it.x < b.x + b.w) y = b.y;
        if (y === null) eachPlat(this, (i, x, py, pw, y0) => { if (oy + h <= Math.max(y0, py) + 4 && it.y + h >= py && it.x > x && it.x < x + pw) { y = py; return true; } });
        if (y !== null) { if (it.live && it.k === 1) { it.t = 1e4; this.boom(it); continue; } it.y = y - h; it.vy = it.vy > 260 ? -it.vy * 0.35 : 0; it.vx *= it.vy ? 0.6 : 0.8; if (Math.abs(it.vx) < 160) it.live = 0; if (!it.vy && !it.live) it.r = 0; }
      }
      if (it.live) for (const v of this.f) if (v.id !== it.by && touches(it.x, it.y, I.r, v)) {
        if (it.k === 1) { it.t = 1e4; this.boom(it); break; }
        if (this.hit(v, { dmg: I.dmg, kb: I.kb, kg: I.kg, ang: 44, dir: sgn(it.vx), x: it.x, y: it.y, heavy: 1, m: it.k ? MV.ESCALERA : MV.SILLA }, it.by, false)) { it.live = 0; it.vx *= -0.25; it.vy = -420; if (it.u <= 0) { it.t = 1e4; this.emit('break', it.k, it.x, it.y, 0); } break; }
      }
      if (it.live) this.stage.tanks.forEach((t, i) => { if (this.tanks[i] > 0 && it.live && circRect(it.x, it.y, I.r, t.x - TANK.w / 2, t.y - TANK.h, TANK.w, TANK.h)) { this.damageTank(i, 30, it.by); it.vx *= -0.3; it.live = 0; if (it.k === 1) { it.t = 1e4; this.boom(it); } } });
      if (it.k === 3 && it.t > 24) for (const v of this.f) if (playing(v) && touches(it.x, it.y, 18, v)) { v.pct = Math.max(0, v.pct - 7); it.t = 1e4; this.emit('candy', v.id, it.x, it.y, 0); break; }
    }
    this.items = this.items.filter(i => i.t < (i.k === 3 ? 700 : 1500) && i.y < BLAST.b + 100);
  }

  stepTanks() {
    this.stage.tanks.forEach((t, i) => {
      if (this.tanks[i] <= 0) { if (--this.tankBack[i] <= 0) { this.tanks[i] = 22; this.emit('tankup', i, t.x, t.y - 50, 0); } return; }
      for (const f of this.f) if (f.st === ST.HURT && !f.hs && Math.hypot(f.vx, f.vy) > 820 && circRect(f.x, f.y - 45, 30, t.x - TANK.w / 2, t.y - TANK.h, TANK.w, TANK.h)) { f.vx *= 0.6; f.vy *= 0.6; f.inv = Math.max(f.inv, 2); this.damageTank(i, 99, f.last); }
    });
  }

  alive() { return this.f.filter(f => f.st !== ST.DEAD); }
  snap() {
    return { k: this.tick, f: this.f.map(pack), i: this.items.map(i => [i.id, i.k, Math.round(i.x), Math.round(i.y), Math.round(i.r * 100) / 100, i.live]), s: this.shots.map(s => [s.id, Math.round(s.x), Math.round(s.y), Math.round(s.vx), s.by]), h: this.tanks.map(h => Math.ceil(h)) };
  }
}
