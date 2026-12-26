// Taller de modelado: juntar formas con color por vértice en pocas mallas, y los materiales con aspecto de comida.
import * as T from 'three';
export const COLORS = ['#dc3522', '#2a5fd0', '#f2a90f', '#12998a', '#8d3aa8', '#f2719f', '#9b8873']; // seis colonias y las silvestres
export const TEAM = COLORS.map(c => new T.Color(c)), INK = '#35190f';
export const TEAM_NAMES = ['Tomate', 'Arándano', 'Mostaza', 'Menta', 'Ciruela', 'Frambuesa', 'Silvestre'];
export function rng(s = 1) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const H = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }, sm = t => t * t * (3 - 2 * t);
export function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k), L = (a, b, t) => a + (b - a) * t; return L(L(L(H(i, j, k), H(i + 1, j, k), u), L(H(i, j + 1, k), H(i + 1, j + 1, k), u), v), L(L(H(i, j, k + 1), H(i + 1, j, k + 1), u), L(H(i, j + 1, k + 1), H(i + 1, j + 1, k + 1), u), v), w); }

const NOISE = `
float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// grain: relieve de miga; rim: contraluz cálido que da el aspecto de fotografía de comida
export function paint(m, { grain = 0, freq = 3, rim = 0.35, pores = 0 } = {}) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;' + NOISE);
    if (grain) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 q=vO*${freq.toFixed(2)};float a=nn(q)+.5*nn(q*2.3);vec3 g=vec3(nn(q+vec3(.2,0,0))+.5*nn((q+vec3(.2,0,0))*2.3)-a,nn(q+vec3(0,.2,0))+.5*nn((q+vec3(0,.2,0))*2.3)-a,nn(q+vec3(0,0,.2))+.5*nn((q+vec3(0,0,.2))*2.3)-a);normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*${grain.toFixed(2)});
      diffuseColor.rgb*=1.-${pores.toFixed(2)}*smoothstep(.75,.35,a);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{float f=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6);outgoingLight+=f*${rim.toFixed(2)}*(diffuseColor.rgb*.8+vec3(.2,.13,.07));}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => ['k', grain, freq, rim, pores].join(); return m;
}
export const MAT = {
  miga: paint(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }), { grain: 1.5, freq: 3.4, pores: 0.28 }),
  crema: paint(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), { grain: 0.35, freq: 1.2 }),
  brillo: paint(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.17 }), { rim: 0.5 }),
  metal: paint(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 1 }), { rim: 0.2 }),
  mate: paint(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { rim: 0.25 }),
  vidrio: paint(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.04, transparent: true, opacity: 0.32, depthWrite: false }), { rim: 1.2 }),
};
const M4 = new T.Matrix4(), QT = new T.Quaternion(), EU = new T.Euler(), V = new T.Vector3(), N3 = new T.Matrix3(), C1 = new T.Color(), C2 = new T.Color(), C3 = new T.Color();
export class Kit {
  constructor() { this.parts = {}; }
  // o: p posición, r giro, s escala, c2 segundo color, mix(x,y,z) mezcla 0..1 en coordenadas propias
  add(mat, geo, color, o = {}) {
    const L = (this.parts[mat] ||= { p: [], n: [], c: [], i: [], k: 0 }), s = o.s ?? 1, S = Array.isArray(s) ? s : [s, s, s], [px, py, pz] = o.p || [0, 0, 0], [rx, ry, rz] = o.r || [0, 0, 0];
    M4.compose(V.set(px, py, pz).clone(), QT.setFromEuler(EU.set(rx, ry, rz, 'YXZ')), new T.Vector3(...S)); if (o.m) M4.premultiply(o.m); N3.getNormalMatrix(M4);
    const P = geo.attributes.position, N = geo.attributes.normal; C1.set(color); if (o.c2) C2.set(o.c2);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); C3.copy(C1); if (o.mix) C3.lerp(C2, Math.max(0, Math.min(1, o.mix(x, y, z)))); V.set(x, y, z).applyMatrix4(M4); L.p.push(V.x, V.y, V.z); V.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(N3).normalize(); L.n.push(V.x, V.y, V.z); L.c.push(C3.r, C3.g, C3.b); }
    if (geo.index) for (const q of geo.index.array) L.i.push(q + L.k); else for (let i = 0; i < P.count; i++) L.i.push(i + L.k); L.k += P.count; return this;
  }
  geo(mat) { const L = this.parts[mat], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(L.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(L.c, 3)); g.setIndex(L.i); return g; }
  build(shadow = true) { const g = new T.Group(); for (const k in this.parts) { const m = new T.Mesh(this.geo(k), MAT[k]); m.castShadow = shadow && k !== 'vidrio'; m.receiveShadow = true; g.add(m); } return g; }
}
export const ball = (r = 1, a = 20, b = 14) => new T.SphereGeometry(r, a, b), tube = (a, b, h, n = 24, cap = false) => new T.CylinderGeometry(a, b, h, n, 1, cap), box = (x, y, z, n = 1) => new T.BoxGeometry(x, y, z, n, n, n), ring = (r, t, a = 14, b = 40, arc = 6.2832) => new T.TorusGeometry(r, t, a, b, arc);
export const lathe = (pts, n = 40, a = 0, l = 6.2832) => { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(Math.max(0.0001, p[0]), p[1])), n, a, l); return g; };
export const round = (x, y, z, r, seg = 5) => { const g = new T.BoxGeometry(x, y, z, seg * 2, seg * 2, seg * 2), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const c = new T.Vector3(Math.max(-x / 2 + r, Math.min(x / 2 - r, V.x)), Math.max(-y / 2 + r, Math.min(y / 2 - r, V.y)), Math.max(-z / 2 + r, Math.min(z / 2 - r, V.z))), d = V.clone().sub(c); if (d.lengthSq() > 1e-9) { d.normalize(); n.setXYZ(i, d.x, d.y, d.z); p.setXYZ(i, c.x + d.x * r, c.y + d.y * r, c.z + d.z * r); } } return g; };
export function warp(g, f) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); f(V, i); p.setXYZ(i, V.x, V.y, V.z); } g.computeVertexNormals(); return g; }
export const lumpy = (g, amp, f, s = 0) => warp(g, v => { const k = (noise(v.x * f + s, v.y * f + 9, v.z * f) - 0.5) * 2 * amp, l = v.length() || 1; v.multiplyScalar(1 + k / l); });
export const shape = (pts, depth, bevel = 0.05) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 12 }); };
export const pipe = (pts, r, n = 40, m = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, m, false);
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h); return c; }
export function tex(c, { srgb = true, rep = 1 } = {}) { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; return t; }
