// Paleta y materiales compartidos: pintura de colores sobre plastilina clara.
import * as T from 'three';
export const R = 10; // radio del planeta en unidades de escena
export const PAINT = [
  { name: 'Tomate', hex: '#ee3f33', on: '#fffaf0' }, { name: 'Cielo', hex: '#2585e8', on: '#fffaf0' },
  { name: 'Yema', hex: '#ffc01e', on: '#40281c' }, { name: 'Pasto', hex: '#3fae3d', on: '#fffaf0' },
  { name: 'Chicle', hex: '#ff7db4', on: '#40281c' }, { name: 'Laguna', hex: '#17b9ae', on: '#40281c' },
  { name: 'Zapallo', hex: '#ff7f1a', on: '#40281c' }, { name: 'Uva', hex: '#8a55d0', on: '#fffaf0' },
];
export const CLAY = '#f3e7d3', INK = '#40281c';
export const COL = PAINT.map(p => new T.Color(p.hex));
export const PALETTE = [new T.Color(CLAY), ...COL];
export const clay = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
export const wet = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.18, metalness: 0, ...o });

// Une piezas [geometría, color, máscara] en una sola, con color por vértice y un atributo libre aMask
export function join(parts) {
  const pos = [], nor = [], col = [], mask = [], c = new T.Color();
  for (const [g0, color, m = 0] of parts) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); c.set(color); for (let i = 0; i < g.attributes.position.count; i++) { col.push(c.r, c.g, c.b); mask.push(m); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('aMask', new T.Float32BufferAttribute(mask, 1)); return g;
}
export const ball = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, d = 10) => new T.SphereGeometry(r, d * 1.5 | 0, d).scale(sx, sy, sz).translate(x, y, z);
