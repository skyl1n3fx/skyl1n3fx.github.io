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
// Aspecto de cada planeta: masa sin pintar, corazón, cráteres o cinturón, y cielo [bajo a, bajo b, medio a, medio b, alto a, alto b]
export const SKIN = [
  { map: '#ecdcc3', clay: CLAY, core: '#c9a98a', deep: '#c9a98a', ground: '#f0c8a4', sky: [[1, 0.90, 0.76], [1, 0.84, 0.80], [0.80, 0.93, 0.94], [0.99, 0.93, 0.84], [0.50, 0.79, 0.93], [0.58, 0.84, 0.86]] },
  { map: '#d3dae8', clay: '#dfe4ee', core: '#a3aec4', deep: '#66749a', ground: '#b9c6de', sky: [[0.99, 0.93, 0.80], [0.93, 0.93, 0.90], [0.74, 0.86, 0.95], [0.84, 0.91, 0.95], [0.40, 0.62, 0.86], [0.47, 0.70, 0.88]] },
  { map: '#cbe0ca', clay: '#d3e6d2', core: '#8fae98', deep: '#8fae98', ground: '#e9b98d', sky: [[1, 0.87, 0.62], [1, 0.80, 0.62], [1, 0.86, 0.72], [0.99, 0.90, 0.74], [0.97, 0.66, 0.52], [0.96, 0.72, 0.56]] },
];
export const GOLD = '#f2b632';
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
