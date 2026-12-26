// Los nueve hoyos. Cada `build` levanta piezas con la geometría de geom.js; los cuerpos móviles son funciones puras del reloj.
import { Course, R, clamp } from './geom.js';
const { sin, cos, PI, abs, floor } = Math, TAU = PI * 2, H = PI / 2;
export const ease = k => k * k * (3 - 2 * k);
const put = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o[0] = x; o[1] = y; o[2] = z; o[3] = rx; o[4] = ry; o[5] = rz; };
// Vaivén con pausas: 0 cerrado, 1 abierto. per: periodo; tramos en segundos
export const gate = (t, per, open, move, ph = 0) => { const u = (((t + ph) % per) + per) % per; return u < move ? ease(u / move) : u < move + open ? 1 : u < 2 * move + open ? 1 - ease((u - move - open) / move) : 0; };
const ring = (cx, cz, rx, rz, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + sin(a) * rx, cz + cos(a) * rz]; });

export const ITEMS = {
  resorte: { name: 'Resorte', txt: 'Tu bola pega un salto y espanta a las vecinas.' },
  niebla: { name: 'Niebla', txt: 'Cubre el hoyo de bruma para los demás.' },
  pesada: { name: 'Bola de plomo', txt: 'Diez segundos arrollando sin que te muevan.' },
  iman: { name: 'Imán', txt: 'Arrastra hacia ti las bolas cercanas.' },
};

const defs = [
  { name: 'La cena del gigante', room: 'Fósiles', par: 2, item: 'resorte', tee: [0, 0, 8], cup: [1.1, 0, -9], cam: [6, 5, 9],
    route: [[0, 0, 8], [0, 0, 2.2], [-0.55, 0, -1], [0, 0, -5], [1.1, 0, -9]],
    build(c) {
      c.slab([[-1.2, 8.8], [1.2, 8.8], [1.2, -4.6], ...ring(0, -7.6, 3, 3, PI * 0.13, TAU - PI * 0.13, 26).map(([x, z]) => [x, z]), [-1.2, -4.6]]);
      // Mandíbula: baja de golpe y descansa abierta
      c.body('craneo', [{ s: 'box', h: [0.95, 0.12, 0.12], at: [0, -0.62, 2.0] }, { s: 'box', h: [0.95, 0.4, 0.95], at: [0, 0.1, 1.1] }], (t, o) => { const g = gate(t, 4.2, 2.3, 0.3, 1.2); put(o, 0, 0.82, 2.9, 0.06 - 0.42 * g, 0, 0); });
      c.body('vertebra', [{ s: 'cyl', r: 0.3, hy: 0.3 }], [0.2, 0.2, -1]);
      // La cola barre la sala del hoyo
      c.body('cola', [{ s: 'cap', a: [0, 0, 0], b: [0, -0.5, -1.7], r: 0.2 }, { s: 'cap', a: [0, -0.5, -1.7], b: [0, -0.62, -3.1], r: 0.11 }], (t, o) => put(o, 0, 0.78, -5.2, 0, sin(t * 0.9) * 0.95, 0));
    } },
  { name: 'El sarcófago inquieto', room: 'Egipto', par: 3, item: 'niebla', tee: [0, 0, 8], cup: [10.4, 0.8, -2.2], cam: [-3, 6, 10],
    route: [[0, 0, 8], [0, 0, 1], [0, 0, -2.2], [6, 0, -2.2], [10.4, 0.8, -2.2]],
    build(c) {
      c.slab([[-1.2, 8.8], [1.2, 8.8], [1.2, -1], [6, -1], [6, -3.4], [-0.1, -3.4], [-1.2, -3.4]], { open: [3] });
      c.slab([[6, -1, 0], [8, -1, 0.8], [8, -3.4, 0.8], [6, -3.4, 0]], { open: [1, 3] });
      c.slab([[8, -0.4], [12, -0.4], [12, -4], [8, -4], [8, -3.4], [8, -1]], { y: 0.8, open: [4] });
      const door = (x, z, w, ry, sg, ph, per = 3.6) => c.body('tapa', [{ s: 'box', h: [w / 2, 0.5, 0.07], at: [w / 2, 0, 0] }], (t, o) => { const g = gate(t, per, 1.1, 0.5, ph); put(o, x, 0.56, z, 0, ry + sg * g * 1.45, 0); });
      door(-1.1, 4.6, 1.25, H, -1, 0); door(1.1, 1.6, 1.25, H, 1, 1.7); door(3.4, -3.3, 1.35, 0, 1, 0.6, 4.4);
      // El sarcófago dorado del fondo se traga la bola y la devuelve en el altar
      const on = t => gate(t, 5, 2.4, 0.35, 0.4) > 0.6;
      c.portal({ x: 0.1, y: 0, z: -3.4, dir: 0, w: 0.9, h: 1.4 }, { x: 8.0, y: 0.8, z: -2.2, dir: H, w: 0.9, h: 1.4 }, { on, color: 0, min: 2.6 });
      c.body('momia', [{ s: 'box', h: [0.45, 0.7, 0.05], at: [0.45, 0, 0] }], (t, o) => { const g = gate(t, 5, 2.4, 0.35, 0.4); put(o, -0.35, 0.72, -3.32, 0, -2.1 * g, 0); });
    } },
  { name: 'Guardia de acero', room: 'Armería', par: 3, item: 'pesada', tee: [0, 0, 9], cup: [-1.2, 0, -8.7], cam: [6, 5, 10],
    route: [[0, 0, 9], [0, 0, 3], [0, 0, -3], [0, 0, -5.6], [-1.2, 0, -8.7]],
    build(c) {
      c.slab([[-1.2, 9.8], [1.2, 9.8], [1.2, -3], [-1.2, -3]], { open: [2] });
      for (const [i, z] of [6, 3.4, 0.8].entries()) c.body('hacha', [{ s: 'box', h: [0.42, 0.34, 0.06], at: [0, -2.72, 0] }, { s: 'box', h: [0.05, 1.2, 0.05], at: [0, -1.3, 0] }], (t, o) => put(o, 0, 3.12, z, 0, 0, 0.62 * sin(t * 2.1 + i * 1.9)));
      // Puente levadizo con bisagra en el castillo
      c.body('puente', [{ s: 'box', h: [1.2, 0.08, 1.28], at: [0, -0.08, 1.28] }], (t, o) => { const g = 1 - gate(t, 6, 3.4, 0.7, 0.5); put(o, 0, 0, -5.55, -1.15 * g, 0, 0); });
      c.slab([[-1.2, -5.55], [1.2, -5.55], [2.6, -6.6], [2.6, -9.8], [-2.6, -9.8], [-2.6, -6.6]], { open: [0] });
      c.body('escudo', [{ s: 'cyl', r: 0.42, hy: 0.3 }], [0.1, 0.25, -7.6], { bounce: 1.05 }); c.body('escudo', [{ s: 'cyl', r: 0.3, hy: 0.3 }], [1.5, 0.25, -8.6], { bounce: 1.05 });
    } },
  { name: 'Cuadros de ida y vuelta', room: 'Pinacoteca', par: 3, item: 'iman', tee: [0, 0, 8], cup: [1.3, 0, -7], cam: [2, 8, 11],
    route: [[0, 0, 8], [-1.4, 0, 3.3], [1.3, 0, -1.6, 1], [1.3, 0, -7]],
    build(c) {
      c.slab([[-2.6, 8.8], [2.6, 8.8], [2.6, 3], [-2.6, 3]]);
      c.slab([[5, 6], [9, 6], [9, -2.4], [5, -2.4]]);
      c.slab([[-3, -1.2], [2.8, -1.2], [2.8, -8], [-3, -8]]);
      const g = { w: 1.05, h: 1.1 };
      c.portal({ x: -1.4, y: 0, z: 3, dir: 0, ...g }, { x: 1.3, y: 0, z: -1.2, dir: PI, ...g }, { two: true, color: 0 });
      c.portal({ x: 1.3, y: 0, z: 3, dir: 0, ...g }, { x: 7, y: 0, z: 6, dir: PI, ...g }, { two: true, color: 1 });
      c.portal({ x: 7, y: 0, z: -2.4, dir: 0, ...g }, { x: -3, y: 0, z: -5.6, dir: H, ...g }, { two: true, color: 2 });
      c.portal({ x: -2.6, y: 0, z: 6, dir: H, ...g }, { x: 2.6, y: 0, z: 6, dir: -H, ...g }, { two: true, color: 3 });
      c.body('busto', [{ s: 'box', h: [0.34, 0.4, 0.3] }], (t, o) => put(o, -1.3 + 0.66 * sin(t * 1.3), 0.42, 4.1));
      c.body('movil', [{ s: 'box', h: [1.35, 0.1, 0.06] }, { s: 'sph', r: 0.24, at: [1.35, 0, 0] }, { s: 'sph', r: 0.24, at: [-1.35, 0, 0] }], (t, o) => put(o, 1.0, 0.27, -4.3, 0, t * 0.9, 0));
      c.body('pedestal', [{ s: 'cyl', r: 0.34, hy: 0.4 }], [7, 0.35, 1.8]);
      c.body('busto', [{ s: 'box', h: [0.34, 0.4, 0.3] }], (t, o) => put(o, 7 + 1.2 * sin(t * 1.1), 0.42, -0.6));
    } },
  { name: 'Órbita de terciopelo', room: 'Planetario', par: 2, item: 'resorte', tee: [0, 0, 9.4], cup: [0.2, 0, -5.4], cam: [7, 7, 9],
    route: [[0, 0, 9.4], [0.3, 0, 4.5], [0.6, 0, 0], [0.2, 0, -5.4]],
    build(c) {
      c.slab([[-1, 10.2], [1, 10.2], ...ring(0, 0, 4.4, 6.8, PI * 0.0735, TAU - PI * 0.0735, 44)]);
      const pl = (view, x, z, r, wr, g) => { c.well(x, 0, z, wr, g); c.body(view, [{ s: 'sph', r }], (t, o) => put(o, x, r * 0.62, z, 0, t * 0.3, 0), { bounce: 0.9 }); };
      pl('jupiter', -1.7, 2.2, 0.85, 2.5, 8); pl('saturno', 1.9, -1.6, 0.68, 2.3, 7.5); pl('tierra', -1.9, -3.9, 0.45, 1.6, 6);
      c.body('luna', [{ s: 'sph', r: 0.24 }], (t, o) => put(o, -1.7 + sin(t * 0.8) * 1.75, 0.24, 2.2 + cos(t * 0.8) * 1.75), { bounce: 1 });
      c.body('luna', [{ s: 'sph', r: 0.2 }], (t, o) => put(o, 1.9 + sin(-t * 1.1) * 1.5, 0.2, -1.6 + cos(-t * 1.1) * 1.5), { bounce: 1 });
    } },
  { name: 'Turno de vagonetas', room: 'La mina', par: 3, item: 'pesada', tee: [0, 1.2, 9], cup: [-1.1, 0, -10], cam: [7, 6, 8],
    route: [[0, 1.2, 9], [0, 1.2, 5], [0, 0, 1.4], [-0.3, 0, -3.9], [-0.4, 0, -7.4], [-1.1, 0, -10]],
    build(c) {
      c.slab([[-1.2, 9.8], [1.2, 9.8], [1.2, 5], [-1.2, 5]], { y: 1.2, open: [2] });
      c.slab([[-1.2, 5, 1.2], [1.2, 5, 1.2], [1.2, 1.4, 0], [-1.2, 1.4, 0]], { open: [0, 2] });
      c.slab([[-1.2, 1.4], [1.2, 1.4], [1.2, -5.2], [0.62, -5.2], [-1.2, -5.2]], { open: [0, 2] , wallH: 0.32 }, );
      const cart = (z, ph, sg) => c.body('vagoneta', [{ s: 'box', h: [0.62, 0.36, 0.4], at: [0, 0.42, 0] }], (t, o) => { const g = gate(t, 5.2, 1.5, 1.1, ph); put(o, sg * (-3.1 + 6.2 * g), 0, z); }, { bounce: 0.9 });
      cart(-0.4, 0, 1); cart(-2.6, 2.2, -1);
      // Dos caminos: el tablón de la derecha o el salto de la izquierda
      c.slab([[0.62, -5.2], [1.2, -5.2], [1.2, -7.4], [0.62, -7.4]], { open: [0, 1, 2, 3], base: false, felt: 'tabla' });
      c.slab([[-2.4, -7.4], [0.62, -7.4], [1.2, -7.4], [2.4, -7.4], [2.4, -11], [-2.4, -11]], { open: [0, 1, 2] });
      c.wedge(-1.0, 0.3, -4.1, -5.18, 0, 0.42);
      c.body('barril', [{ s: 'cyl', r: 0.34, hy: 0.42 }], [0.5, 0.4, -9.2]);
    } },
  { name: 'El rizo imposible', room: 'Sala de la gravedad', par: 2, item: 'niebla', tee: [0, 0.9, 10], cup: [1.3, 0, -5.7], cam: [8, 6, 8],
    route: [[0, 0.9, 10], [0, 0.9, 3.4], [1.3, 0.9, 1.5], [1.3, 0.9, -2.6], [1.3, 0, -5.7]],
    build(c) {
      c.slab([[-1, 10.8], [1, 10.8], [1, 5.2], [0.5, 4.6], [0.5, 3], [-0.5, 3], [-0.5, 4.6], [-1, 5.2]], { y: 0.9, open: [4] });
      c.zone('boost', -0.5, 0.5, 3.1, 4.7, [0, -1]);
      c.loop(0, 0.9, 3, 1.15, 1.0, 1.3);
      c.slab([[0.8, 3], [1.8, 3], [1.8, -2.62], [0.8, -2.62]], { y: 0.9, open: [0, 2] });
      c.bowl(1.3, -5.7, 3.12, 0, 0.9, [0, 0.165]);
      // Cuna de Newton: las bolas de los extremos se turnan
      for (let i = 0; i < 5; i++) c.body('newton', [{ s: 'sph', r: 0.2, at: [0, -1.55, 0] }], (t, o) => { const u = sin(t * 2.2), a = i === 0 ? Math.min(0, u) : i === 4 ? Math.max(0, u) : 0; put(o, (i - 2) * 0.4, 0.9 + 1.78, 7.4, 0, 0, a * 0.95); }, { bounce: 0.9, tag: i });
      c.body('peonza', [{ s: 'box', h: [1.25, 0.1, 0.07] }], (t, o) => put(o, 1.3, 0.62, -5.7, 0, t * 1.1, 0));
    } },
  { name: 'A las doce en punto', room: 'El reloj mayor', par: 3, item: 'iman', tee: [0, 0, 9.4], cup: [0, 0, -4.3], cam: [7, 8, 9],
    route: [[0, 0, 9.4], [0, 0, 5.4], [2.4, 0, 0.6], [0, 0, -4.3]],
    build(c) {
      c.slab([[-0.95, 10.2], [0.95, 10.2], ...ring(0, 0, 5.6, 5.6, PI * 0.0545, TAU - PI * 0.0545, 48)]);
      c.body('pendulo', [{ s: 'cyl', r: 0.36, hy: 0.09, at: [0, -2.9, 0] }, { s: 'box', h: [0.04, 1.3, 0.04], at: [0, -1.4, 0] }], (t, o) => put(o, 0, 3.32, 7.2, 0, 0, 0.42 * sin(t * PI)));
      const tick = (t, n) => { const f = floor(t), k = Math.min(1, (t - f) * 5); return (f + ease(k)) * TAU / n; };
      c.body('minutero', [{ s: 'box', h: [0.13, 0.17, 2.1], at: [0, 0, -2.3] }], (t, o) => put(o, 0, 0.22, 0, 0, -t * 0.32, 0), { bounce: 0.4 });
      c.body('horario', [{ s: 'box', h: [0.17, 0.17, 1.35], at: [0, 0, -1.5] }], (t, o) => put(o, 0, 0.22, 0, 0, 2.4 - t * 0.12, 0), { bounce: 0.4 });
      c.body('segundero', [{ s: 'box', h: [0.05, 0.1, 2.5], at: [0, 0, -2.4] }], (t, o) => put(o, 0, 0.62, 0, 0, -tick(t, 24), 0));
      c.body('eje', [{ s: 'cyl', r: 0.5, hy: 0.5 }], [0, 0.4, 0]);
      c.body('engranaje', [{ s: 'cyl', r: 1.15, hy: 0.1, at: [0, -0.09, 0] }], (t, o) => put(o, 3.3, 0.01, 1.6, 0, t * 1.1, 0)); c.body('engranaje', [{ s: 'cyl', r: 1.15, hy: 0.1, at: [0, -0.09, 0] }], (t, o) => put(o, -3.3, 0.01, -1.6, 0, -t * 1.1, 0));
      for (const x of [-0.75, 0.75]) c.body('campana', [{ s: 'cyl', r: 0.26, hy: 0.3 }], [x, 0.28, -3.5], { bounce: 1.1 });
    } },
  { name: 'Última ronda', room: 'Gran vestíbulo', par: 3, item: 'pesada', tee: [0, 2, 11], cup: [0, 1, -9.2], cam: [7, 9, 10],
    route: [[0, 2, 11], [0, 2, 9], [0, 0.4, 5], [1.9, 0.4, 0], [1.6, 0.4, -3.4], [1.3, 1, -6.4], [0, 1, -9.2]],
    build(c) {
      c.slab([[-1.2, 11.8], [1.2, 11.8], [1.2, 9], [-1.2, 9]], { y: 2, open: [2] });
      for (let i = 0; i < 4; i++) c.slab([[-1.2, 9 - i * 0.8], [1.2, 9 - i * 0.8], [1.2, 8.2 - i * 0.8], [-1.2, 8.2 - i * 0.8]], { y: 1.68 - i * 0.32, open: [0, 2], wallH: 0.5 });
      c.slab([[-1.2, 5.8], [1.2, 5.8], [1.2, 4], [3.2, 2.4], [3.2, -3.4], [2.1, -3.4], [0.5, -3.4], [-0.5, -3.4], [-2.1, -3.4], [-3.2, -3.4], [-3.2, 2.4], [-1.2, 4]], { y: 0.4, open: [0, 5, 7] });
      // Puerta giratoria
      c.body('giratoria', [{ s: 'box', h: [1.02, 0.55, 0.05] }, { s: 'box', h: [0.05, 0.55, 1.02] }], (t, o) => put(o, 0, 1.0, 4.6, 0, t * 0.75, 0), { bounce: 0.5 });
      c.body('globo', [{ s: 'sph', r: 1.15 }], (t, o) => put(o, 0, 1.15, 0.2, 0, t * 0.25, 0), { bounce: 0.9 });
      c.body('satelite', [{ s: 'sph', r: 0.26 }], (t, o) => put(o, sin(t * 0.85) * 1.95, 0.66, 0.2 + cos(t * 0.85) * 1.95), { bounce: 1 });
      for (const s of [1, -1]) c.slab(s > 0 ? [[0.5, -3.4, 0.4], [2.1, -3.4, 0.4], [2.1, -5.6, 1], [0.5, -5.6, 1]] : [[-2.1, -3.4, 0.4], [-0.5, -3.4, 0.4], [-0.5, -5.6, 1], [-2.1, -5.6, 1]], { open: [0, 2] });
      c.slab([[-2.1, -5.6], [-0.5, -5.6], [0.5, -5.6], [2.1, -5.6], [2.7, -6.6], [2.7, -10.2], [-2.7, -10.2], [-2.7, -6.6]], { y: 1, open: [0, 2] });
      c.body('craneo', [{ s: 'box', h: [0.95, 0.12, 0.12], at: [0, -0.62, 2.0] }, { s: 'box', h: [0.95, 0.4, 0.95], at: [0, 0.1, 1.1] }], (t, o) => { const g = gate(t, 4.6, 2.5, 0.35, 0.8); put(o, 0, 1.82, -9.95, 0.06 - 0.42 * g, 0, 0); });
      const g = { w: 1.05, h: 1.1 }; c.portal({ x: -3.2, y: 0.4, z: 0.2, dir: H, ...g }, { x: -2.7, y: 1, z: -8.2, dir: H, ...g }, { color: 0, two: true });
    } },
];
const cache = [];
export const HOLES = defs.length, INFO = defs.map(d => ({ name: d.name, room: d.room, par: d.par, item: d.item }));
export const course = i => cache[i] || (cache[i] = new Course({ ...defs[i], i }));
// Sitios de salida: en abanico, sin tocarse
export const teeSpot = (c, n) => [c.tee[0] + ((n % 4) - 1.5) * 0.42, c.tee[1] + R, c.tee[2] + (n < 4 ? -0.1 : 0.35)];
export { clamp, abs };
