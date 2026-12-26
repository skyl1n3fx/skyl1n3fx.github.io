// Mapa (cajas alineadas a los ejes), física y grafo de navegación. Sin dependencias.
import { C, kit, MAPS } from './maps.js';
import { SALAR, salar } from './salar.js';
export const HALF = 32;
export const STEP = 0.55;
export const COLORS = C;

export function buildMap() {
  const { solids, windows, B, crate, contX, contZ, wallX, wallZ } = kit();

  // Terrazas del cerro
  B(-32, -32, 32, -16, -1, 3, 'stone', C.piedra);
  B(16, -32, 32, -24, 3, 6, 'stone', 0xc9a08a);
  B(-32, -32, -16, -24, 3, 6, 'stone', 0x9fb0a6);
  // Escaleras de la plaza a la terraza y de la terraza a los miradores
  for (const [a, b] of [[-25, -20], [-11, -8], [8, 11], [20, 25]])
    for (let i = 0; i < 5; i++) B(a, -16, b, -11 - i, i * 0.5, (i + 1) * 0.5, 'stone', i % 2 ? 0xd98b5f : 0xe9c46a, { stair: true });
  for (let i = 0; i < 5; i++) {
    B(11 + i, -31, 16, -27, 3 + i * 0.5, 3.5 + i * 0.5, 'stone', i % 2 ? 0x6fb3b8 : 0xe58a8f, { stair: true });
    B(-16, -31, -11 - i, -27, 3 + i * 0.5, 3.5 + i * 0.5, 'stone', i % 2 ? 0x7dbb9a : 0xe9c46a, { stair: true });
  }
  // Parapetos
  for (const [a, b] of [[-32, -25], [-20, -11], [-8, -1.5], [1.5, 8], [11, 20], [25, 32]]) {
    const m = (a + b) / 2, half = Math.min(2.6, (b - a) / 2 - 0.2);
    B(m - half, -16.4, m + half, -16, 3, 3.95, 'stone', C.crema);
  }
  B(16.0, -24.4, 25, -24, 6, 6.95, 'stone', C.crema); B(-25, -24.4, -16, -24, 6, 6.95, 'stone', C.crema);
  // Subidas alternativas a los miradores
  crate(28.5, -22.9, 3, 1.4); crate(29.9, -22.9, 3, 1.4); crate(29.9, -22.9, 4.4, 1.2);
  crate(-28.5, -22.9, 3, 1.4); crate(-29.9, -22.9, 3, 1.4); crate(-29.9, -22.9, 4.4, 1.2);

  // Estación central, con puente a la terraza
  wallX(-5, 5, -4.8, 0, 2.7, C.crema, [[-1.5, 1.5]]);
  wallX(-5, 5, 4.8, 0, 2.7, C.crema, [[-1.5, 1.5]]);
  wallZ(-5, 5, -4.8, 0, 2.7, C.crema, [[-3.6, -2, 2.1, 1.1], [-1, 1.5]]);
  wallZ(-5, 5, 4.8, 0, 2.7, C.crema, [[-1.5, 1], [2, 3.6, 2.1, 1.1]]);
  B(-5.4, -5.4, 5.4, 5.4, 2.7, 3, 'wood', C.teal);
  B(-1.5, -16, 1.5, -5.4, 2.7, 3, 'wood', C.madera);
  for (const x of [-1.5, 1.38]) B(x, -14.5, x + 0.12, -7, 3, 3.9, 'rail', C.oscuro);
  B(-5.4, 5.1, -1.5, 5.4, 3, 3.95, 'wood', C.rojo); B(1.5, 5.1, 5.4, 5.4, 3, 3.95, 'wood', C.rojo);
  crate(-3.6, 0.5, 3); crate(3.4, -1.5, 3, 1.1);
  crate(3.2, 3.2, 0, 1.1);

  // Patio de contenedores
  contX(-14, -4, C.rojo); contX(-14, -4, C.azul, 2.6); contZ(-9.5, 5, C.mostaza);
  contX(14, 4, C.teal); contX(14, 4, C.naranja, 2.6); contZ(9.5, -6.5, C.rojo);
  contZ(-20, 1, C.menta); contZ(20.5, -3, C.azul);
  contX(-6, 13, C.naranja); contX(5, 17, C.menta); contZ(12.5, 14.5, C.rojo); contZ(-12.5, 18, C.azul);
  crate(-9.4, -2.2); crate(-7.4, 6.8); crate(9.4, 2.2); crate(12.9, -7); crate(-2, 13); crate(8.9, 17.2);
  crate(-17.8, 3.5); crate(17.6, -5); crate(0, 9.4, 0, 1.1); crate(-15, 0.6, 0, 1.1); crate(15, -0.4, 0, 1.1);

  // Bodegas del muelle
  for (const [s, color, trim] of [[-1, C.rosa, C.rojo], [1, C.mostaza, C.azul]]) {
    const x0 = s < 0 ? -30 : 18, x1 = x0 + 12;
    wallX(x0, x1, 8, 0, 4, color, [[x0 + 1.5, x0 + 4.5], [x0 + 7, x0 + 9.5, 2.1, 1.1]]);
    wallX(x0, x1, 21, 0, 4, color, [[x0 + 2.5, x0 + 5, 2.1, 1.1], [x0 + 7.5, x0 + 10.5]]);
    wallZ(8, 21, x0, 0, 4, color, [[13, 16]]);
    wallZ(8, 21, x1, 0, 4, color, [[10, 12, 2.1, 1.1], [14, 17]]);
    B(x0 - 0.5, 7.5, x1 + 0.5, 21.5, 4, 4.3, 'metal', trim);
    crate(x0 + 3, 18); crate(x0 + 3, 18, 1.3, 1); crate(x0 + 9, 11.5); crate(x0 + 6, 14.5, 0, 1.1);
  }
  // Micros estacionadas
  B(-28.5, -7, -26, 2, 0, 2.7, 'bus', 0xf2efe6, { bus: C.azul }); B(26, -7, 28.5, 2, 0, 2.7, 'bus', 0xf2efe6, { bus: C.rojo });
  // Muelle
  crate(-6, 25); crate(-7.4, 25.2); crate(-6.6, 25.1, 1.3, 1.1); crate(7, 24.5); crate(16, 26.5); crate(-17, 26);
  for (let x = -30; x < 30; x += 4) B(x + 0.05, 30.4, x + 3.95, 30.6, 0, 1, 'rail', C.crema);

  const spawns = [[-29, -20, 3], [29, -20, 3], [-13, -21, 3], [13, -21, 3], [-29, -28, 6], [29, -28, 6], [-29, 27, 0], [29, 27, 0], [0, 27, 0], [-24, 12, 0], [24, 12, 0], [-23, -9, 0], [23, -9, 0], [-30.5, 5, 0], [30.5, 5, 0], [0, 21, 0]].map(([x, z, y]) => ({ x, y, z }));
  const pickups = [[0, 0, 3, 'rk'], [-24.5, 18.5, 0, 'rk'], [27, -25.5, 6, 'rk'], [0, 0, 0, 'hp'], [24.5, 18.5, 0, 'hp'], [-27, -25.5, 6, 'hp'], [0, -20, 3, 'hp'], [0, 25.5, 0, 'hp']].map(([x, z, y, type]) => ({ x, y, z, type }));
  return { solids, windows, spawns, pickups };
}

const shared = [];
export const theWorld = (i = 0) => (shared[i] ||= new World(i).buildNav()); // basta con uno para el dibujo, el árbitro y los bots; los eventos lo cambian un rato con tune() y lo devuelven igual

export class World {
  constructor(id = 0) { this.id = id; Object.assign(this, { half: HALF }, id === SALAR ? salar() : id ? MAPS[id].build() : buildMap()); }

  overlap(x, y, z, r, h) {
    for (const b of this.solids)
      if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && y + h > b.y0 && y < b.y1) return b;
    return null;
  }

  // Devuelve { t, nx, ny, nz } del primer sólido (o el suelo y=0) antes de maxT.
  raycast(o, d, maxT = 200) {
    let best = maxT, hit = null;
    if (d.y < 0 && o.y >= 0) { const t = -o.y / d.y; if (t < best) { best = t; hit = [0, 1, 0]; } }
    for (const b of this.solids) {
      if (b.kind === 'none') continue;
      let t0 = 0, t1 = best, ax = -1, sg = 0;
      const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1], oo = [o.x, o.y, o.z], dd = [d.x, d.y, d.z];
      let ok = true;
      for (let i = 0; i < 3; i++) {
        if (Math.abs(dd[i]) < 1e-9) { if (oo[i] < lo[i] || oo[i] > hi[i]) { ok = false; break; } continue; }
        let a = (lo[i] - oo[i]) / dd[i], c = (hi[i] - oo[i]) / dd[i], s = -1;
        if (a > c) { [a, c] = [c, a]; s = 1; }
        if (a > t0) { t0 = a; ax = i; sg = s; }
        if (c < t1) t1 = c;
        if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 < best) { best = t0; hit = [0, 0, 0]; if (ax >= 0) hit[ax] = sg; else hit[1] = 1; }
    }
    return hit && { t: best, nx: hit[0], ny: hit[1], nz: hit[2] };
  }

  clear(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz);
    return l < 0.01 || !this.raycast(a, { x: dx / l, y: dy / l, z: dz / l }, l);
  }

  // Avanza un cuerpo. wish = dirección deseada (longitud <= 1), en coordenadas del mundo.
  move(b, wish, jump, slide, dt) {
    const R = 0.4, wade = b.y < 0.3 && (this.water || this.soft?.some(q => Math.hypot(q[0] - b.x, q[1] - b.z) < q[2]));
    if (slide && !wade && b.ground && !b.sliding && !b.slideLock && Math.hypot(b.vx, b.vz) > 4) {
      const v = Math.hypot(b.vx, b.vz), k = Math.min(13, v * 1.55) / v;
      b.vx *= k; b.vz *= k; b.sliding = 0.75;
    }
    if (b.sliding) {
      b.sliding = Math.max(0, b.sliding - dt);
      if (!slide || jump) b.sliding = 0;
      if (!b.sliding) {
        if (this.overlap(b.x, b.y + 0.02, b.z, R - 0.01, 1.78)) b.sliding = 0.05; // no hay sitio para levantarse
        else b.slideLock = 0.35;
      }
    } else if (b.slideLock) b.slideLock = Math.max(0, b.slideLock - (slide ? 0 : dt));
    const h = b.sliding ? 1.1 : 1.8, speed = wade ? 4.2 : 8.2; // en el agua se avanza a media marcha
    const k = b.sliding ? 0.6 * dt : b.ground ? Math.min(1, 13 * dt) : (wish.x || wish.z ? Math.min(1, 2.6 * dt) : 0);
    b.vx += (wish.x * speed - b.vx) * k; b.vz += (wish.z * speed - b.vz) * k;
    const walked = b.ground && !jump && b.vy <= 0;
    if (jump && b.ground) { b.vy = 8.3; b.ground = false; }
    b.vy = Math.max(-40, b.vy - (b.grav || 22) * (this.grav ?? 1) * dt); // la gravedad del modo, y la del evento en curso

    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy), Math.abs(b.vz)) * dt / 0.3));
    const s = dt / steps;
    for (let n = 0; n < steps; n++) {
      for (const ax of ['x', 'z']) {
        const v = ax === 'x' ? 'vx' : 'vz', old = b[ax];
        b[ax] += b[v] * s;
        const o = this.overlap(b.x, b.y + 0.001, b.z, R, h);
        if (!o) continue;
        const up = o.y1 - b.y;
        if (up <= STEP && b.vy <= 0.1 && !this.overlap(b.x, o.y1 + 0.001, b.z, R, h)) { b.y = o.y1; b.vy = 0; b.ground = true; continue; }
        b[ax] = old; b[v] = 0;
      }
      b.y += b.vy * s;
      const o = this.overlap(b.x, b.y, b.z, R, h);
      if (o) {
        if (b.vy <= 0) { b.y = o.y1; b.ground = true; } else b.y = o.y0 - h - 0.001;
        b.vy = 0;
      } else if (b.y <= 0) { b.y = 0; b.vy = 0; b.ground = true; } else if (b.vy < -1.5) b.ground = false;
    }
    // Al bajar un escalón se sigue pisando el suelo en vez de caer a saltitos
    if (walked && b.vy < 0) { const f = this.floor(b.x, b.y, b.z, R); if (b.y - f <= STEP + 0.02) { b.y = f; b.vy = 0; b.ground = true; } }
  }

  floor(x, y, z, r) { // altura del suelo bajo unos pies en y
    let f = 0;
    for (const b of this.solids) if (b.y1 <= y + 0.01 && b.y1 > f && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) f = b.y1;
    return f;
  }

  // Rejilla de 1 m con varias alturas por celda
  buildNav() {
    const cells = new Map(), nodes = [], H = this.half;
    for (let cx = -H; cx < H; cx++) for (let cz = -H; cz < (H > HALF ? H : 30); cz++) {
      const x = cx + 0.5, z = cz + 0.5, ys = new Set([0]);
      for (const b of this.solids) if (b.kind !== 'none' && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) ys.add(b.y1);
      for (const y of ys) {
        if (this.overlap(x, y + 0.02, z, 0.42, 1.8)) continue;
        const n = { i: nodes.length, x, y, z, to: [] };
        nodes.push(n);
        const k = cx + ',' + cz; (cells.get(k) || cells.set(k, []).get(k)).push(n);
      }
    }
    const at = (x, z) => cells.get(Math.floor(x) + ',' + Math.floor(z)) || [];
    const link = (a, dx, dz) => at(a.x + dx, a.z + dz).filter(b => b.y - a.y <= STEP && a.y - b.y <= 7 && !this.overlap((a.x + b.x) / 2, Math.max(a.y, b.y) + 0.02, (a.z + b.z) / 2, 0.4, 1.8) && (a.y - b.y < 0.6 || !this.overlap(b.x, b.y + 0.02, b.z, 0, a.y - b.y + 1.8))); // al bajar de un salto, que no haya un piso en medio
    for (const a of nodes) {
      const side = {};
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const l = link(a, dx, dz); side[dx + ',' + dz] = l.some(b => Math.abs(b.y - a.y) < 0.1);
        for (const b of l) a.to.push([b.i, (this.water && b.y < 0.3 ? 2.6 : 1) + Math.abs(b.y - a.y) * (a.y - b.y > 3.3 ? 1.5 : 0.4)]);
      }
      for (const dx of [1, -1]) for (const dz of [1, -1]) if (side[dx + ',0'] && side['0,' + dz])
        for (const b of link(a, dx, dz)) if (Math.abs(b.y - a.y) < 0.1) a.to.push([b.i, this.water && b.y < 0.3 ? 3.7 : 1.42]);
    }
    this.nodes = nodes; this.cells = at;
    // Solo son destinos válidos los nodos alcanzables desde la plaza
    const seen = new Set([this.nearest({ x: 0, y: 0, z: 21 }).i]), q = [...seen];
    while (q.length) for (const [j] of nodes[q.pop()].to) if (!seen.has(j)) { seen.add(j); q.push(j); }
    this.goals = [...seen].map(i => nodes[i]);
    this.reach = seen;
    return this;
  }

  nearest(p, open, only) { // open: prefiere un nodo al que se llegue en línea recta; only: solo entre esos nodos
    let best = null, bd = 1e9;
    for (let r = 0; r <= 3 && bd > 4; r++) /* si en su casilla solo hay otro piso, se sigue buscando */ for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++)
      for (const n of this.cells(p.x + dx, p.z + dz)) {
        if (this.toll?.[n.i] === Infinity) continue;
        const d = Math.hypot(n.x - p.x, n.z - p.z) + Math.abs(n.y - p.y) * 3 + (n.y > p.y + STEP ? 5 : 0);
        if (d < bd && (!only || only.has(n.i)) && (!open || this.free(p, n))) { bd = d; best = n; }
      }
    return best;
  }

  free(p, n) { // ¿cabe el cuerpo entre un punto y otro cercano?
    const y = Math.max(p.y, n.y) + 0.02, k = Math.ceil(Math.hypot(n.x - p.x, n.z - p.z) / 0.3) || 1;
    for (let i = 1; i <= k; i++) if (this.overlap(p.x + (n.x - p.x) * i / k, y, p.z + (n.z - p.z) * i / k, 0.35, 1.7)) return false;
    return true;
  }

  path(from, to, exit) { // exit: por dónde salir si el sitio de partida no enlaza con nada
    const a = exit || this.nearest(from, true) || this.nearest(from), z = this.nearest(to);
    if (!a || !z) return [];
    const { nodes } = this, g = new Map([[a.i, 0]]), prev = new Map(), done = new Set(), heap = [[0, a.i]];
    const push = e => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    while (heap.length) {
      const [, i] = pop();
      if (i === z.i) { const out = []; for (let k = i; k !== undefined; k = prev.get(k)) out.push(nodes[k]); return out.reverse(); }
      if (done.has(i)) continue; done.add(i);
      for (const [j, c] of nodes[i].to) {
        const d = g.get(i) + c + (this.toll ? this.toll[j] : 0); // toll: lo que cuesta de más por un evento
        if (d < (g.get(j) ?? 1e9)) { g.set(j, d); prev.set(j, i); push([d + Math.hypot(nodes[j].x - z.x, nodes[j].z - z.z), j]); }
      }
    }
    const n = !exit && this.nearest(from, false, this.reach), way = n && n !== a ? this.path(from, to, n) : []; // subido a una caja sin bajada: se tira hacia lo más cercano
    return way.length ? [n, ...way] : [];
  }
}
