// Taller de alfarería: junta piezas simples en una sola malla con color, brillo, metal y luz propia por vértice.
import * as T from 'three';
export const C = { // esmaltes, barros, cobre y hierbas
  crema: '#f3e8d0', leche: '#fbf4e4', salvia: '#8fb59a', salvia2: '#6d9a80', bosque: '#2f5b47', barro: '#c67f55', barro2: '#a9623d', barro3: '#7e452b', cobre: '#e08a58', cobre2: '#b9623a', laton: '#e2b765', madera: '#c99a63', madera2: '#a87443', madera3: '#7d5230', hoja: '#6aa63c', hoja2: '#4c8a34', hoja3: '#93c253', tinta: '#2a2a24', carbon: '#3a3532', piedra: '#c9bda4', piedra2: '#a99c84', tomate: '#d8412c', sol: '#f7c026', baya: '#2f63bd', luna: '#f4efe0', teja: '#cf5a36', masa: '#f0d9ae', pan: '#d98d3b',
};
export const TEAM = ['#d5592f', '#2c7a78'];
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), N = new T.Matrix3(), col = new T.Color();
export const GL = [0.2, 0, 0], MATE = [0.86, 0, 0], SEMI = [0.48, 0, 0], METAL = [0.27, 1, 0], LUZ = [0.6, 0, 1.1];

const patch = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rm; varying vec3 vRM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = rm;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vRM.z;');
};
export const make = (o = {}) => { const m = new T.MeshStandardMaterial({ vertexColors: true, ...o }); m.onBeforeCompile = patch; m.customProgramCacheKey = () => 'cacharro'; return m; };
export const CLAY = make();

export class Pot { // acumulador de piezas
  constructor() { this.p = []; this.n = []; this.c = []; this.r = []; this.base = new T.Matrix4(); }
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.base.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S.setScalar(s)); return this; }
  add(g, color, fin = GL, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)).premultiply(this.base); N.getNormalMatrix(M); const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position, b = q.attributes.normal, v = P; const paint = typeof color === 'function' ? color : null; if (!paint) col.set(color);
    for (let i = 0; i < a.count; i++) { if (paint) col.set(paint(a.getX(i), a.getY(i), a.getZ(i))); v.fromBufferAttribute(a, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(b, i).applyMatrix3(N).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(col.r, col.g, col.b); this.r.push(fin[0], fin[1], fin[2]); }
    return this;
  }
  box(w, h, d, color, fin, x, y, z, r = 0.04, rx, ry, rz) { return this.add(round(w, h, d, r), color, fin, x, y, z, rx, ry, rz); }
  ball(r, color, fin, x, y, z, sx, sy, sz, rx, ry, rz) { return this.add(r < 0.052 ? BEAD : r < 0.125 ? BALL2 : BALL, color, fin, x, y, z, rx, ry, rz, r * (sx ?? 1), r * (sy ?? sx ?? 1), r * (sz ?? sx ?? 1)); }
  cyl(a, b, h, color, fin, x, y, z, rx, ry, rz, n = 14) { return this.add(tube(a, b, h, n), color, fin, x, y, z, rx, ry, rz); }
  ring(R, r, color, fin, x, y, z, rx = Math.PI / 2, ry, rz, arc = Math.PI * 2) { return this.add(donut(R, r, arc), color, fin, x, y, z, rx, ry, rz); }
  spin(pts, color, fin, x, y, z, rx, ry, rz, s, n = 22) { return this.add(new T.LatheGeometry(pts.map(q => new T.Vector2(q[0], q[1])), n), color, fin, x, y, z, rx, ry, rz, s); }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('rm', new T.Float32BufferAttribute(this.r, 3)); g.computeBoundingSphere(); return g; }
  mesh(mat = CLAY, cast = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = true; return m; }
}
const memo = (f, m = new Map()) => (...a) => { const k = a.join(); if (!m.has(k)) m.set(k, f(...a)); return m.get(k); };
const BALL = new T.SphereGeometry(1, 18, 13).toNonIndexed(), BALL2 = new T.SphereGeometry(1, 13, 9).toNonIndexed(), BEAD = new T.SphereGeometry(1, 8, 5).toNonIndexed(); // cuanto más pequeña, menos caras
const tube = memo((a, b, h, n) => new T.CylinderGeometry(a, b, h, n).toNonIndexed()), donut = memo((R, r, arc) => new T.TorusGeometry(R, r, 8, 22, arc).toNonIndexed());
// Caja de cantos redondeados: una sola franja de bisel con normales suaves
export const round = memo((w, h, d, r) => {
  const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H);
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)].map((v, k) => (v < -0.4 ? -H[k] : v < 0 ? -H[k] + r : v < 0.4 ? H[k] - r : H[k])), inn = q.map((v, k) => Math.max(-H[k] + r, Math.min(H[k] - r, v))), o = q.map((v, k) => v - inn[k]), l = Math.hypot(...o) || 1; p.setXYZ(i, ...inn.map((v, k) => v + o[k] / l * r)); n.setXYZ(i, ...o.map(v => v / l)); }
  return g.toNonIndexed();
});
export const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
export const rand = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
