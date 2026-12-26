// Lo que se ve en el salar: costra de sal, lagunas de colores, volcanes nevados, flamencos y polvo.
import * as T from 'three';
import { land, motes } from './themes.js';
export const PONDS = [[-24, -24.5, 3.4, 0x2fb7b0], [24, 24.5, 3.4, 0x2fb7b0], [-38, 25, 3.6, 0xd98a7a], [38, -25, 3.6, 0xd98a7a], [0, -23, 3, 0x57c9b8], [0, 23, 3, 0x57c9b8], [-20, 44, 4.4, 0x2fb7b0], [20, -44, 4.4, 0x2fb7b0]];
export const VISTA = { // tarde clara de altura
  own: true, sun: new T.Vector3(-0.5, 0.56, 0.62).normalize(), light: [0xffe3bd, 3.5], hemi: [0xbfdcf0, 0xe8d6c6, 2], fog: [0xe9d3c4, 95, 520], exposure: 0.96, key: [0xffe3bd, 3.3], fill: [0xc4e0f0, 0xc8a890, 1.9],
  sky: { low: 0xf3cdb4, mid: 0x6fa9cf, top: 0x174a86, glow: 0xffe2b8, disc: 0.9993, stars: 0, clouds: 0xfff3ea, cover: 0.9, aurora: 0 }, decorate,
};
const crust = (g, s) => { // polígonos de sal: distancia al borde de una celda de Voronoi que se repite
  const N = 7, r = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); }, px = Array.from({ length: N * N }, (_, i) => [(i % N) + 0.15 + r(i) * 0.7, Math.floor(i / N) + 0.15 + r(i + 99) * 0.7]), im = g.createImageData(s, s);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const u = x / s * N, v = y / s * N; let a = 9, b = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const cx = Math.floor(u) + i, cy = Math.floor(v) + j, p = px[((cy + N) % N) * N + ((cx + N) % N)], d = Math.hypot(p[0] + (cx - ((cx + N) % N)) - u, p[1] + (cy - ((cy + N) % N)) - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const e = b - a, k = (y * s + x) * 4, n = r(x * 1.7 + y * 311) * 8, w = e < 0.05 ? 252 : e < 0.11 ? 196 + e * 160 : 226 + Math.min(12, e * 22); im.data[k] = w - n * 0.4; im.data[k + 1] = w - 4 - n; im.data[k + 2] = w - 10 - n; im.data[k + 3] = 255;
  } g.putImageData(im, 0, 0);
};
function decorate(id, { scene, b, rnd, T0, world }) {
  const moving = [], H = world.half, mat = (c, r = 0.85, o) => new T.MeshStandardMaterial({ color: c, roughness: r, ...o });
  const map = T0(512, crust); map.repeat.set(26, 26); const floor = new T.Mesh(new T.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), mat(0xfffaf2, 0.95, { map })); floor.receiveShadow = true; scene.add(floor);
  // Lagunas: solo color, se cruzan sin frenar
  const pond = (x, z, r, c) => { const rim = new T.Shape(), wob = i => 1 + 0.13 * Math.sin(i * 0.9 + x) + 0.08 * Math.sin(i * 2.1 + z); for (let i = 0; i <= 30; i++) { const a = i / 30 * 6.2832, q = r * wob(i % 30); i ? rim.lineTo(Math.cos(a) * q, Math.sin(a) * q) : rim.moveTo(q, 0); } for (const [k, y, m] of [[1.14, 0.012, mat(0xffffff, 0.9)], [1, 0.022, mat(c, 0.55)], [0.78, 0.03, mat(new T.Color(c).multiplyScalar(0.72), 0.12)]]) { const o = new T.Mesh(new T.ShapeGeometry(rim).rotateX(-Math.PI / 2), m); o.scale.set(k, 1, k); o.position.set(x, y, z); o.receiveShadow = true; scene.add(o); } };
  for (const p of PONDS) pond(...p); for (const [x, z, r, c] of [[-74, -20, 11, 0xd98a7a], [78, 14, 13, 0x2fb7b0], [-30, -78, 12, 0x2fb7b0], [36, -74, 9, 0xd98a7a], [-10, 82, 14, 0x57c9b8]]) pond(x, z, r, c);
  // Rampas de tierra: lo que se ve es una cuña lisa; por debajo hay peldaños de 16 cm
  for (const r of world.ramps) { const g = new T.BufferGeometry(), a = r.x, c = r.x + r.d * r.l, w = r.w / 2, h = r.h + 0.03, q = [[a, 0.02, r.z - w], [a, 0.02, r.z + w], [c, h, r.z + w], [c, h, r.z - w], [c, 0, r.z - w], [c, 0, r.z + w]], f = [[0, 1, 2], [0, 2, 3], [3, 2, 5], [3, 5, 4], [0, 3, 4], [1, 5, 2]]; g.setAttribute('position', new T.Float32BufferAttribute(f.flatMap(t => t.flatMap(i => q[i])), 3)); g.computeVertexNormals(); const m = new T.Mesh(g, mat(0xb08a6c, 0.95, { side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; scene.add(m); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const k = (i + 0.5) / 4; b.flat.box(a + r.d * r.l * k - 0.3, r.h * k - 0.05, r.z + s * (w - 0.35) - 0.12, a + r.d * r.l * k + 0.3, r.h * k + 0.14, r.z + s * (w - 0.35) + 0.12, i % 2 ? 0xf4ead2 : 0xe0a63a); } }
  // Cordillera: volcanes con nieve y llano que se levanta a lo lejos
  scene.add(land((x, z) => { const o = Math.max(0, Math.hypot(x, z) - 120); return o ? Math.min(30, o * 0.16 * (0.6 + 0.4 * Math.sin(x * 0.03 + z * 0.05))) - 0.4 : -0.8; }, 0xe6d3c2, 0xa8785e, rnd, 640, 70));
  for (const [x, z, h, r] of [[-150, -210, 92, 120], [40, -260, 118, 150], [210, -150, 74, 110], [-250, 20, 70, 120], [250, 90, 88, 130], [-140, 220, 78, 130], [90, 250, 96, 140]]) {
    const g = new T.ConeGeometry(r, h, 40, 14, true), P = g.attributes.position, cols = [], c = new T.Color(); for (let i = 0; i < P.count; i++) { const k = P.getY(i) / h + 0.5, a = Math.atan2(P.getZ(i), P.getX(i)), f = (1 - k) ** 1.5 / Math.max(0.03, 1 - k) * (1 + 0.1 * Math.sin(a * 7 + x)), q = Math.max(f, 0.12 / Math.max(0.06, 1 - k) * 0.5); P.setX(i, P.getX(i) * q); P.setZ(i, P.getZ(i) * q); c.set(0x8d6a5c).lerp(new T.Color(0xc79a80), 1 - k); if (k > 0.66 + 0.09 * Math.sin(a * 9 + z)) c.set(0xf7f4f0); cols.push(c.r, c.g, c.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.position.set(x, h / 2 - 3, z); scene.add(m);
  }
  // Flamencos en las lagunas de fuera
  const fl = []; for (const [x, z] of [[-74, -20], [78, 14], [-30, -78], [36, -74], [-10, 82]]) for (let i = 0; i < 7; i++) fl.push([x + rnd() * 14 - 7, z + rnd() * 14 - 7, rnd() * 6.28, 0.9 + rnd() * 0.4]);
  const parts = [[new T.SphereGeometry(0.42, 10, 8).scale(0.72, 0.68, 1.15).translate(0, 1.55, 0), 0xf08a94], [new T.CylinderGeometry(0.05, 0.07, 0.9, 6).rotateX(-0.35).translate(0, 2.05, -0.62), 0xf4a5aa], [new T.SphereGeometry(0.13, 8, 6).translate(0, 2.5, -0.82), 0xf4a5aa], [new T.ConeGeometry(0.06, 0.24, 6).rotateX(-2.2).translate(0, 2.42, -1), 0x2a2a2c], [new T.BoxGeometry(0.04, 1.3, 0.04).translate(0.08, 0.65, 0), 0xe06a78], [new T.BoxGeometry(0.04, 1.3, 0.04).translate(-0.08, 0.65, 0.1), 0xe06a78]], M = new T.Matrix4(), Q = new T.Quaternion(), U = new T.Vector3(0, 1, 0);
  for (const [g, c] of parts) { const m = new T.InstancedMesh(g, mat(c, 0.8), fl.length); fl.forEach(([x, z, a, s], i) => m.setMatrixAt(i, M.compose(new T.Vector3(x, 0, z), Q.setFromAxisAngle(U, a), new T.Vector3(s, s, s)))); m.frustumCulled = false; scene.add(m); }
  // Bases: suelo pintado, bidones y banderín
  for (const s of [-1, 1]) { const c = s < 0 ? 0xd2452f : 0x2b6fc0; for (let i = 0; i < 6; i++) b.flat.box(s * 47.6 - 0.35, 0.01, -7.5 + i * 3 - 0.9, s * 47.6 + 0.35, 0.05, -7.5 + i * 3 + 0.9, i % 2 ? 0xf4ead2 : c); for (const [x, z] of [[53.2, -7.6], [53.2, 7.4], [52.4, 8.2]]) { const o = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 1, 14), mat(c, 0.5)); o.position.set(x * s, 0.5, z); o.castShadow = true; scene.add(o); } for (const z of [-15, 15]) { b.flat.box(s * 38.5 - 0.07, 1.2, z - 0.07, s * 38.5 + 0.07, 5, z + 0.07, 0x3a3f42); b.flat.box(s < 0 ? -38.4 : 36.8, 3.9, z - 0.03, s < 0 ? -36.8 : 38.4, 4.9, z + 0.03, c); } }
  for (let i = 0; i < 70; i++) { const s = rnd() < 0.5 ? -1 : 1, a = (rnd() * 2 - 1) * H, q = 0.4 + rnd() * 1.2, o = H + 2 + rnd() * 30, [x, z] = rnd() < 0.5 ? [a, s * o] : [s * o, a]; b.stone.box(x - q, 0, z - q, x + q, q * 1.1, z + q, rnd() < 0.7 ? 0xf4f1ea : 0x9a7a66); }
  const dust = motes(260, 0.1, 0xfff4e2, 0.45, rnd); scene.add(dust); moving.push(t => (dust.position.x = ((t * 2.2) % 30) - 15)); return t => { for (const f of moving) f(t); };
}
