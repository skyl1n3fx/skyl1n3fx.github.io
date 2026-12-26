// Personajes y armas en pocas mallas: piezas redondeadas con color por vértice, unidas por parte móvil.
import * as T from 'three';
import { buildNewGun } from './arsenal3d.js';

const V = (x, y, z) => new T.Vector3(x, y, z), C = new T.Color(), Q = new T.Quaternion(), Y = V(0, 1, 0), M1 = new T.Matrix4(), NM = new T.Matrix3();
export class Masa {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  mete(pos, nor, idx, color, m) {
    const k = this.p.length / 3, v = V(0, 0, 0); C.set(color); if (m) NM.getNormalMatrix(m);
    for (let j = 0; j < pos.length; j += 3) { v.fromArray(pos, j); if (m) v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromArray(nor, j); if (m) v.applyMatrix3(NM); v.normalize(); this.n.push(v.x, v.y, v.z); this.c.push(C.r, C.g, C.b); }
    for (const j of idx) this.i.push(j + k); return this;
  }
  // Bloque con cantos redondeados: 44 triángulos. `a` ensancha o angosta la tapa de arriba [x, z]
  bloque(w, h, d, x, y, z, color, { r = Math.min(w, h, d) * 0.22, a = [1, 1], rx = 0, ry = 0, rz = 0 } = {}) {
    const H = [w / 2, h / 2, d / 2], P = [], N = [], I = [], id = (s, e) => ((s[0] > 0 ? 1 : 0) | (s[1] > 0 ? 2 : 0) | (s[2] > 0 ? 4 : 0)) * 3 + e;
    for (let q = 0; q < 8; q++) { const s = [q & 1 ? 1 : -1, q & 2 ? 1 : -1, q & 4 ? 1 : -1]; for (let e = 0; e < 3; e++) { const p = s.map((k, i) => k * (H[i] - (i === e ? 0 : r))), k = (p[1] + H[1]) / h, n = s.map((g, i) => (i === e ? g : g * 0.12)); p[0] *= 1 + (a[0] - 1) * k; p[2] *= 1 + (a[1] - 1) * k; P.push(...p); N.push(...n); } }
    const tri = (A, B, D) => { const p = j => V(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]), c = p(A), n = p(B).sub(c).cross(p(D).sub(c)); n.dot(p(A).add(p(B)).add(p(D))) > 0 ? I.push(A, B, D) : I.push(A, D, B); };
    for (let e = 0; e < 3; e++) { const u = (e + 1) % 3, v = (e + 2) % 3; for (const g of [-1, 1]) { const f = (b, c) => { const s = []; s[e] = g; s[u] = b; s[v] = c; return id(s, e); }; tri(f(-1, -1), f(1, -1), f(1, 1)); tri(f(-1, -1), f(1, 1), f(-1, 1)); }
      for (const b of [-1, 1]) for (const c of [-1, 1]) { const f = (g, k) => { const s = []; s[e] = g; s[u] = b; s[v] = c; return id(s, k); }; tri(f(-1, u), f(1, u), f(1, v)); tri(f(-1, u), f(1, v), f(-1, v)); } }
    for (let q = 0; q < 8; q++) tri(q * 3, q * 3 + 1, q * 3 + 2);
    return this.mete(P, N, I, color, M1.makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z));
  }
  geo(g, color, m) { const x = g.index ? [...g.index.array] : [...Array(g.attributes.position.count).keys()]; this.mete(g.attributes.position.array, g.attributes.normal.array, x, color, m); g.dispose(); return this; }
  tubo(a, b, r0, r1, color, seg = 8) { const d = b.clone().sub(a), l = d.length(); return this.geo(new T.CylinderGeometry(r1, r0, l, seg), color, M1.compose(a.clone().add(b).multiplyScalar(0.5), Q.setFromUnitVectors(Y, d.divideScalar(l)), V(1, 1, 1))); }
  bola(x, y, z, rx, ry, rz, color, seg = 10, corte = Math.PI) { return this.geo(new T.SphereGeometry(1, seg, Math.max(4, Math.round(seg * 0.6 * corte / Math.PI)), 0, 6.2832, 0, corte), color, M1.makeScale(rx, ry, rz).setPosition(x, y, z)); }
  torno(pts, color, seg, x, y, z, rx = 0, sz = 1) { const m = new T.Matrix4().makeRotationX(rx).scale(V(1, 1, sz)).setPosition(x, y, z); return this.geo(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg), color, m); }
  malla(mat, sombra = true) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); const m = new T.Mesh(g, mat); m.castShadow = sombra; m.receiveShadow = true; return m; }
}
const tono = (c, k) => new T.Color(c).multiplyScalar(k);

// ---------- Armas ----------
const K = { acero: 0x4a525c, negro: 0x22262b, madera: 0xa35a26, bronce: 0xd8a13c, rojo: 0xd2452f, oliva: 0x66753f, mar: 0x1f8a94, vidrio: 0x7fe0f4, crema: 0xf0e2c4 };
const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.18 });
const caño = (g, r, z0, z1, x, y, c, r2 = r, seg = 10) => g.tubo(V(x, y, z0), V(x, y, z1), r, r2, c, seg);
// El cañón apunta a -Z; el origen queda en la empuñadura. Las miras conservan su altura: de ella depende apuntar.
const TIPOS = [
  g => { // fusil
    g.bloque(0.062, 0.1, 0.4, 0, 0.062, -0.11, K.acero, { r: 0.012 }).bloque(0.05, 0.028, 0.36, 0, 0.122, -0.11, K.negro, { r: 0.008 }); for (let k = 0; k < 5; k++) g.bloque(0.044, 0.012, 0.02, 0, 0.138, -0.24 + k * 0.045, K.negro, { r: 0.003 });
    g.bloque(0.064, 0.084, 0.25, 0, 0.058, -0.43, K.madera, { r: 0.018 }); for (const x of [-0.033, 0.033]) for (let k = 0; k < 3; k++) g.bloque(0.006, 0.02, 0.045, x, 0.066, -0.36 - k * 0.07, K.negro, { r: 0.002 });
    caño(g, 0.014, -0.54, -0.84, 0, 0.066, K.acero); caño(g, 0.01, -0.5, -0.68, 0, 0.1, K.acero); caño(g, 0.024, -0.78, -0.87, 0, 0.066, K.negro); caño(g, 0.027, -0.81, -0.825, 0, 0.066, K.acero); g.bloque(0.014, 0.075, 0.016, 0, 0.1, -0.72, K.negro, { r: 0.003 });
    g.bloque(0.046, 0.14, 0.06, 0, -0.05, 0.02, K.madera, { r: 0.014, rx: 0.3 }).bloque(0.05, 0.1, 0.24, 0, 0.035, 0.2, K.madera, { r: 0.016, rx: -0.1 }).bloque(0.054, 0.13, 0.024, 0, 0.02, 0.325, K.negro, { r: 0.008 });
    g.bloque(0.05, 0.012, 0.03, 0, 0.16, 0.02, K.negro, { r: 0.003 }); for (const x of [-0.021, 0.021]) g.bloque(0.01, 0.04, 0.026, x, 0.147, 0.02, K.negro, { r: 0.003 }); g.torno([[0.026, -0.004], [0.032, -0.004], [0.032, 0.004], [0.026, 0.004]], K.negro, 10, 0, 0.004, -0.045, 0, 1); return { tip: 0.88 };
  },
  g => { // escopeta
    g.bloque(0.068, 0.106, 0.28, 0, 0.052, -0.05, K.acero, { r: 0.014 }).bloque(0.012, 0.03, 0.09, 0.034, 0.06, -0.05, K.bronce, { r: 0.003 }); for (const x of [-0.022, 0.022]) caño(g, 0.021, -0.17, -0.79, x, 0.08, K.acero); caño(g, 0.019, -0.17, -0.63, 0, 0.035, K.negro); g.bloque(0.092, 0.05, 0.02, 0, 0.07, -0.7, K.negro, { r: 0.006 });
    g.bloque(0.052, 0.14, 0.06, 0, -0.04, 0.09, K.madera, { r: 0.016, rx: 0.45 }).bloque(0.054, 0.11, 0.28, 0, 0.004, 0.24, K.madera, { r: 0.018, rx: -0.2 }).bloque(0.056, 0.13, 0.03, 0, -0.03, 0.38, K.rojo, { r: 0.009, rx: -0.2 });
    for (let k = 0; k < 4; k++) g.tubo(V(0.046, 0.025, -0.12 + k * 0.045), V(0.046, 0.075, -0.12 + k * 0.045), 0.014, 0.014, K.rojo, 8).tubo(V(0.046, 0.01, -0.12 + k * 0.045), V(0.046, 0.026, -0.12 + k * 0.045), 0.0145, 0.0145, K.bronce, 8); g.bola(0, 0.108, -0.775, 0.007, 0.007, 0.007, K.bronce, 6); return { tip: 0.8 };
  },
  g => { // francotirador
    g.bloque(0.058, 0.095, 0.4, 0, 0.05, -0.08, K.mar, { r: 0.016 }).bloque(0.052, 0.056, 0.38, 0, 0.035, -0.42, K.mar, { r: 0.016 }).bloque(0.04, 0.014, 0.5, 0, 0.1, -0.12, K.negro, { r: 0.004 }); caño(g, 0.017, -0.5, -1.22, 0, 0.065, K.acero, 0.012); g.bloque(0.05, 0.044, 0.11, 0, 0.065, -1.26, K.negro, { r: 0.01 });
    caño(g, 0.031, 0.1, -0.2, 0, 0.155, K.negro, 0.031, 12); caño(g, 0.032, -0.2, -0.28, 0, 0.155, K.negro, 0.045, 12); caño(g, 0.039, 0.08, 0.13, 0, 0.155, K.negro, 0.034, 12); caño(g, 0.04, -0.2795, -0.2815, 0, 0.155, K.vidrio, 0.04, 12); g.bloque(0.024, 0.03, 0.03, 0, 0.196, -0.06, K.negro, { r: 0.006 }); for (const z of [-0.14, 0.03]) g.bloque(0.036, 0.055, 0.03, 0, 0.12, z, K.acero, { r: 0.006 });
    g.bloque(0.048, 0.14, 0.056, 0, -0.04, 0.05, K.mar, { r: 0.015, rx: 0.35 }).bloque(0.05, 0.11, 0.3, 0, 0.02, 0.26, K.mar, { r: 0.018, rx: -0.06 }).bloque(0.04, 0.03, 0.14, 0, 0.082, 0.28, tono(K.mar, 1.3), { r: 0.01 }).bloque(0.052, 0.145, 0.026, 0, 0, 0.415, K.negro, { r: 0.008 }); for (const x of [-1, 1]) g.tubo(V(x * 0.02, 0.02, -0.56), V(x * 0.075, -0.17, -0.52), 0.007, 0.006, K.negro, 6).bola(x * 0.075, -0.17, -0.52, 0.011, 0.011, 0.011, K.negro, 6); return { tip: 1.32 };
  },
  g => { // lanzacohetes
    caño(g, 0.076, 0.28, -0.7, 0, 0.1, K.oliva, 0.076, 16); caño(g, 0.078, -0.66, -0.78, 0, 0.1, K.bronce, 0.102, 16); caño(g, 0.078, 0.24, 0.46, 0, 0.1, K.negro, 0.112, 16); for (const z of [-0.52, 0.08]) caño(g, 0.081, z, z - 0.045, 0, 0.1, K.crema, 0.081, 16); caño(g, 0.08, -0.6, -0.615, 0, 0.1, K.rojo, 0.08, 16);
    g.bloque(0.052, 0.14, 0.06, 0, -0.03, 0, K.madera, { r: 0.015, rx: 0.3 }).bloque(0.046, 0.12, 0.052, 0, -0.02, -0.34, K.madera, { r: 0.014 }).bloque(0.07, 0.03, 0.2, 0, 0.012, 0.16, K.madera, { r: 0.01 }).bloque(0.028, 0.07, 0.1, -0.09, 0.2, -0.2, K.negro, { r: 0.008 }).bloque(0.02, 0.04, 0.006, -0.09, 0.205, -0.252, K.vidrio, { r: 0.002 }); return { tip: 0.9 };
  },
];
const cargador = [
  () => { const g = new Masa(); g.bloque(0.04, 0.12, 0.074, 0, -0.055, 0, K.rojo, { r: 0.008, rx: -0.12 }).bloque(0.04, 0.1, 0.073, 0, -0.15, -0.02, K.rojo, { r: 0.008, rx: -0.36 }).bloque(0.044, 0.022, 0.078, 0, -0.198, -0.038, K.negro, { r: 0.005, rx: -0.4 }); return [g, [0, 0.02, -0.17]]; }, null,
  () => [new Masa().bloque(0.044, 0.09, 0.085, 0, 0, 0, K.negro, { r: 0.008 }), [0, -0.02, -0.14]],
  () => { const g = new Masa(); g.tubo(V(0, 0, 0.1), V(0, 0, -0.14), 0.064, 0.012, K.rojo, 12).tubo(V(0, 0, 0.2), V(0, 0, 0.1), 0.05, 0.06, K.acero, 12).bola(0, 0, -0.14, 0.014, 0.014, 0.02, K.bronce, 6); return [g, [0, 0.1, -0.78]]; },
];
const cerrojo = [
  () => [new Masa().bloque(0.03, 0.02, 0.05, 0, 0, 0, K.bronce, { r: 0.006 }), [0.04, 0.09, -0.1]],
  () => { const g = new Masa().bloque(0.078, 0.06, 0.2, 0, 0, 0, K.madera, { r: 0.02 }); for (let k = 0; k < 5; k++) g.bloque(0.082, 0.05, 0.012, 0, -0.002, -0.07 + k * 0.035, tono(K.madera, 0.55), { r: 0.004 }); return [g, [0, 0.03, -0.42]]; },
  () => [new Masa().tubo(V(0, 0, 0), V(0.085, -0.03, 0), 0.008, 0.008, K.bronce, 6).bola(0.09, -0.032, 0, 0.014, 0.014, 0.014, K.negro, 8), [0.02, 0.07, 0.02]], null,
];
export function buildGun(i, mat = metal) {
  if (i > 3) return buildNewGun(i);
  const g = new T.Group(), base = new Masa(), { tip } = TIPOS[i](base), pone = f => { if (!f) return null; const [q, at] = f(), m = q.malla(mat); m.position.set(...at); g.add(m); return m; }; g.add(base.malla(mat));
  const mag = pone(cargador[i]), move = pone(cerrojo[i]); g.userData = { tip, mag, move, magY: mag ? mag.position.y : 0, moveZ: move ? move.position.z : 0 }; return g;
}
// Para los rivales basta una sola malla por arma, y la geometría se comparte entre todos
const unidas = []; const matRival = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1 }); matRival.defines.LZ_RIVAL = '';
export function armaUnida(i) {
  if (i > 3) return buildNewGun(i);
  if (!unidas[i]) { const g = new Masa(), { tip } = TIPOS[i](g); for (const f of [cargador[i], cerrojo[i]]) if (f) { const [q, at] = f(), k = g.p.length / 3; for (let j = 0; j < q.p.length; j += 3) g.p.push(q.p[j] + at[0], q.p[j + 1] + at[1], q.p[j + 2] + at[2]); g.n.push(...q.n); g.c.push(...q.c); g.i.push(...q.i.map(v => v + k)); } unidas[i] = { geo: g.malla(matRival).geometry, tip }; }
  const m = new T.Mesh(unidas[i].geo, matRival); m.castShadow = m.receiveShadow = true; m.userData = { tip: unidas[i].tip, comun: true }; return m;
}
let geoCohete = null; // compartida: hay uno por disparo
export function buildRocket() { if (!geoCohete) { const g = new Masa(); g.tubo(V(0, 0, 0.05), V(0, 0, -0.27), 0.09, 0.015, K.rojo, 12).tubo(V(0, 0, 0.3), V(0, 0, 0.05), 0.066, 0.075, K.acero, 12).tubo(V(0, 0, 0.12), V(0, 0, 0.08), 0.08, 0.08, K.crema, 12); for (const r of [0, Math.PI / 2]) g.bloque(0.34, 0.016, 0.13, 0, 0, 0.26, K.crema, { r: 0.004, rz: r }); geoCohete = g.malla(metal).geometry; } const m = new T.Mesh(geoCohete, metal); m.castShadow = true; return m; }
// Brazo en primera persona: la manga toma el color del jugador
const vuelta = { manga: null, mano: null };
export function brazo(manga, guante) {
  if (!vuelta.manga) { const s = new Masa(), h = new Masa(); s.tubo(V(0, 0, 0.44), V(0, 0, 0.1), 0.062, 0.05, 0xffffff, 12).torno([[0.05, -0.02], [0.06, -0.015], [0.06, 0.02], [0.05, 0.025]], 0x8a8a8a, 12, 0, 0, 0.1, Math.PI / 2); h.bloque(0.082, 0.088, 0.1, 0, 0, 0.01, 0xffffff, { r: 0.026 }); for (let k = 0; k < 4; k++) h.bloque(0.02, 0.034, 0.05, -0.03 + k * 0.02, 0.036, -0.045, 0xf2f2f2, { r: 0.008, rx: 0.5 }); h.bloque(0.026, 0.03, 0.07, 0.046, 0.01, -0.02, 0xf2f2f2, { r: 0.01, ry: 0.3 }).tubo(V(0, 0, 0.1), V(0, 0, 0.04), 0.044, 0.04, 0xe8e8e8, 10); vuelta.manga = s.malla(manga).geometry; vuelta.mano = h.malla(guante).geometry; }
  manga.vertexColors = guante.vertexColors = true; const g = new T.Group(); g.add(new T.Mesh(vuelta.manga, manga), new T.Mesh(vuelta.mano, guante)); return g;
}

// ---------- Personajes ----------
// Seis siluetas; el color del jugador siempre manda en torso y cabeza. Miran hacia -Z y miden lo mismo que las cajas de antes: los impactos no cambian.
const HUESO = 0xf4ead2, CUERO = 0x3a2a1e, PIEL = [0xe0a57e, 0x9c6644, 0xc98c62, 0xf0c3a0, 0x74492f];
export function persona(tinte, n) {
  const ab = new T.Color(tinte), os = tono(ab, 0.5), cl = ab.clone().lerp(C.set(0xffffff), 0.25), tipo = n % 6, piel = PIEL[n % PIEL.length], piel2 = tono(piel, 0.88), pant = [0x35424e, 0x3d5560, 0x6b4a2e, os, 0x3a2f48, 0x2b3c50][tipo], bota = [0x3a2a1e, 0x2c5a44, 0x2b1a12, 0x2a211c, 0x1c1714, 0x20242a][tipo];
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }); mat.defines.LZ_RIVAL = '';
  const muslo = new Masa(), pierna = new Masa(), t = new Masa(), h = new Masa(), a = new Masa(), palido = ab.clone().lerp(new T.Color(HUESO), 0.35), camisa = tipo === 3 || tipo === 4 ? palido : ab, grueso = tipo === 5 ? 1.2 : tipo === 1 ? 1.1 : 1;
  muslo.tubo(V(0, 0.02, 0), V(0, -0.38, -0.01), 0.115, 0.086, pant).bola(0, -0.38, -0.01, 0.088, 0.088, 0.088, pant, 8);
  pierna.tubo(V(0, 0, 0), V(0, -0.2, 0.01), 0.086, 0.076, pant).tubo(V(0, -0.14, 0.01), V(0, -0.34, 0.01), 0.1, 0.082, bota).torno([[0.1, -0.016], [0.112, -0.01], [0.112, 0.014], [0.098, 0.02]], tono(bota, 1.5), 8, 0, -0.14, 0.01).bloque(0.15, 0.13, 0.31, 0, -0.325, -0.045, bota, { r: 0.04, a: [0.84, 0.82] }).bloque(0.16, 0.035, 0.33, 0, -0.38, -0.05, 0x15110f, { r: 0.01 });
  // Torso en cuña
  t.bloque(0.42, 0.2, 0.28, 0, 0.03, 0, tipo === 0 || tipo === 5 ? os : pant, { r: 0.06 }).bloque(0.42, 0.42, 0.29, 0, 0.31, 0, ab, { r: 0.07, a: [1.27, 1.06] }).bloque(0.45, 0.06, 0.31, 0, 0.125, 0, CUERO, { r: 0.015 }).bloque(0.085, 0.07, 0.02, 0, 0.125, -0.16, K.bronce, { r: 0.008 }).tubo(V(0, 0.48, 0.01), V(0, 0.62, 0), 0.075, 0.07, piel, 8);
  if (tipo === 0) { t.bloque(0.024, 0.36, 0.02, 0, 0.32, -0.158, HUESO, { r: 0.004 }).bloque(0.5, 0.05, 0.312, 0, 0.27, 0, HUESO, { r: 0.012, a: [1.03, 1] }); for (const s of [-1, 1]) t.bloque(0.13, 0.1, 0.03, s * 0.13, 0.4, -0.15, os, { r: 0.01 }); t.torno([[0.08, 0], [0.13, 0.015], [0.125, 0.07], [0.08, 0.1]], cl, 10, 0, 0.5, 0).bloque(0.06, 0.05, 0.16, 0.06, 0.53, 0.16, cl, { r: 0.015, rx: 0.5 }); }
  if (tipo === 1) { t.torno([[0.3, -0.34], [0.3, -0.31], [0.225, 0.1], [0.235, 0.16]], ab, 14, 0, 0, 0, 0, 0.86).torno([[0.31, 0.0], [0.33, 0.01], [0.27, 0.17], [0.1, 0.23]], os, 14, 0, 0.32, 0, 0, 0.74); for (let k = 0; k < 4; k++) t.bola(0, 0.3 - k * 0.14, -0.185 - k * 0.022, 0.018, 0.018, 0.014, K.bronce, 6); }
  if (tipo === 2) { const f = (r0, y0, r1, y1, c) => t.torno([[r1, y1], [r0, y0]], c, 16, 0, 0, 0, 0, 0.78); f(0.09, 0.56, 0.27, 0.46, ab); f(0.27, 0.46, 0.345, 0.33, ab); f(0.345, 0.33, 0.365, 0.27, HUESO); f(0.365, 0.27, 0.385, 0.21, os); f(0.385, 0.21, 0.4, 0.17, HUESO); f(0.4, 0.17, 0.425, 0.07, ab); t.torno([[0.41, 0.08], [0.425, 0.07]], os, 16, 0, 0, 0, 0, 0.78); }
  if (tipo === 3) { t.bloque(0.44, 0.17, 0.3, 0, 0.44, 0, palido, { r: 0.05, a: [1.2, 1] }).bloque(0.29, 0.3, 0.03, 0, 0.33, -0.155, cl, { r: 0.012 }).bloque(0.14, 0.09, 0.02, 0, 0.36, -0.176, os, { r: 0.008 }); for (const s of [-1, 1]) t.bloque(0.055, 0.05, 0.35, s * 0.13, 0.515, 0, ab, { r: 0.014 }).bola(s * 0.12, 0.46, -0.175, 0.02, 0.02, 0.012, K.bronce, 6); t.bloque(0.03, 0.17, 0.035, 0.24, 0.02, 0.04, 0x9aa0a8, { r: 0.008 }); }
  if (tipo === 4) { t.bloque(0.12, 0.4, 0.02, 0, 0.33, -0.158, HUESO, { r: 0.006 }); for (let k = 0; k < 3; k++) t.bola(0.075, 0.24 + k * 0.09, -0.165, 0.014, 0.014, 0.01, K.bronce, 6); const c = V(0, 0.34, 0.19), e = V(0, 0.34, 0.43); t.tubo(c, e, 0.3, 0.3, ab, 18).tubo(V(0, 0.34, 0.18), V(0, 0.34, 0.225), 0.32, 0.32, K.bronce, 18).tubo(V(0, 0.34, 0.4), V(0, 0.34, 0.442), 0.32, 0.32, K.bronce, 18).tubo(V(0, 0.34, 0.44), V(0, 0.34, 0.448), 0.285, 0.285, HUESO, 18); for (let k = 0; k < 10; k++) { const g = k * 0.6283, q = g + 0.3; t.tubo(V(Math.cos(g) * 0.303, 0.34 + Math.sin(g) * 0.303, 0.22), V(Math.cos(q) * 0.303, 0.34 + Math.sin(q) * 0.303, 0.4), 0.008, 0.008, HUESO, 4); } }
  if (tipo === 5) { t.bloque(0.5, 0.26, 0.37, 0, 0.0, 0, ab, { r: 0.09 }).bloque(0.5, 0.36, 0.35, 0, 0.3, 0, ab, { r: 0.11, a: [1.12, 1] }).bloque(0.51, 0.05, 0.375, 0, 0.13, 0, os, { r: 0.015 }).bloque(0.03, 0.5, 0.02, 0, 0.2, -0.185, HUESO, { r: 0.005 }); for (const s of [-1, 1]) t.bloque(0.13, 0.12, 0.04, s * 0.15, 0.0, -0.185, os, { r: 0.014 }); }
  if (tipo === 0 || tipo === 5 || tipo === 3) { t.bloque(0.34, 0.4, 0.17, 0, 0.32, 0.23, os, { r: 0.05, a: [0.9, 0.9] }).bloque(0.32, 0.1, 0.19, 0, 0.52, 0.22, tono(ab, 0.75), { r: 0.035 }).tubo(V(-0.2, 0.09, 0.24), V(0.2, 0.09, 0.24), 0.07, 0.07, 0xd9c49a, 10); for (const s of [-1, 1]) t.bloque(0.045, 0.34, 0.31, s * 0.16, 0.36, 0.005, tono(ab, 0.38), { r: 0.012 }); }
  // Cabeza
  h.bloque(0.27, 0.31, 0.28, 0, 0.17, 0, piel, { r: 0.075, a: [1.06, 1] }).bloque(0.052, 0.07, 0.06, 0, 0.175, -0.15, piel2, { r: 0.016 }); for (const s of [-1, 1]) { h.bola(s * 0.145, 0.18, 0.01, 0.022, 0.042, 0.032, piel2, 6); if (tipo !== 5) h.bola(s * 0.068, 0.218, -0.138, 0.021, 0.029, 0.012, 0x14100e, 8).bloque(0.066, 0.018, 0.022, s * 0.068, 0.262, -0.142, tipo === 1 ? 0xe9e2d2 : 0x241510, { r: 0.005, rz: -s * 0.14 }); }
  if (tipo === 0 || tipo === 3) h.bloque(0.08, 0.016, 0.014, 0, 0.1, -0.142, tono(piel, 0.5), { r: 0.004 });
  if (tipo === 1) h.bloque(0.25, 0.15, 0.2, 0, 0.055, -0.065, 0xe9e2d2, { r: 0.05 }).bloque(0.16, 0.04, 0.05, 0, 0.125, -0.15, 0xe9e2d2, { r: 0.014 }); if (tipo === 2 || tipo === 4) for (const s of [-1, 1]) h.bloque(0.09, 0.034, 0.034, s * 0.043, 0.118, -0.148, 0x1c120c, { r: 0.01, rz: -s * 0.25 }); if (tipo === 2) h.torno([[0.1, -0.03], [0.165, -0.01], [0.15, 0.06], [0.1, 0.08]], os, 12, 0, 0.01, 0);
  if (tipo === 0) h.bola(0, 0.29, 0, 0.185, 0.17, 0.2, ab, 14, 1.62).torno([[0.18, 0], [0.215, -0.006], [0.215, 0.012], [0.18, 0.022]], ab, 16, 0, 0.29, -0.01, 0, 1.1).bloque(0.045, 0.05, 0.36, 0, 0.435, 0, cl, { r: 0.015 }).bloque(0.2, 0.02, 0.1, 0, 0.288, -0.22, ab, { r: 0.006 });
  if (tipo === 1) h.torno([[0.17, 0], [0.285, -0.055], [0.295, -0.045], [0.18, 0.03], [0.165, 0.11], [0.1, 0.18], [0, 0.195]], ab, 16, 0, 0.29, 0.02, 0.12);
  if (tipo === 2) h.torno([[0.16, -0.005], [0.33, 0.005], [0.355, 0.03], [0.33, 0.022], [0.17, 0.016]], ab, 18, 0, 0.3, 0).torno([[0.172, 0], [0.165, 0.07]], os, 16, 0, 0.3, 0).torno([[0.165, 0.06], [0.145, 0.17], [0.1, 0.195], [0.06, 0.175], [0, 0.18]], ab, 16, 0, 0.3, 0);
  if (tipo === 3) { for (const [x, y, z, r] of [[0, 0.37, 0.03, 0.17], [-0.12, 0.3, 0.05, 0.12], [0.12, 0.3, 0.05, 0.12], [0, 0.22, 0.13, 0.13]]) h.bola(x, y, z, r, r, r, 0x3a1c12, 10); h.torno([[0.165, -0.022], [0.178, -0.02], [0.178, 0.02], [0.165, 0.022]], ab, 14, 0, 0.305, -0.005, -0.14); for (const s of [-1, 1]) h.tubo(V(s * 0.065, 0.33, -0.14), V(s * 0.068, 0.34, -0.2), 0.052, 0.05, K.bronce, 10).tubo(V(s * 0.068, 0.34, -0.2), V(s * 0.068, 0.341, -0.204), 0.04, 0.04, K.vidrio, 10); }
  if (tipo === 4) h.bola(0, 0.31, 0, 0.165, 0.17, 0.17, ab, 14, 1.6).torno([[0.155, 0], [0.225, 0.0], [0.245, 0.025], [0.225, 0.016], [0.16, 0.012]], ab, 16, 0, 0.305, 0).torno([[0.17, 0], [0.168, 0.04]], os, 14, 0, 0.312, 0).bloque(0.012, 0.2, 0.05, 0.165, 0.42, 0.03, K.bronce, { r: 0.004, rx: 0.25, rz: -0.1 });
  if (tipo === 5) h.bola(0, 0.2, 0.045, 0.215, 0.235, 0.2, ab, 14).torno([[0.13, -0.03], [0.19, -0.045], [0.225, 0], [0.19, 0.05], [0.13, 0.035]], 0xefe6d6, 14, 0, 0.19, -0.105, Math.PI / 2).bloque(0.27, 0.1, 0.06, 0, 0.215, -0.14, 0x14161a, { r: 0.025 }).bloque(0.225, 0.062, 0.03, 0, 0.218, -0.165, K.vidrio, { r: 0.012 });
  // Brazos, ya puestos sobre el arma
  const der = V(0.14, -0.13, -0.35), izq = V(0.125, -0.07, -0.68), guante = [0xd9b56a, 0x35505c, piel, CUERO, piel, 0x20242a][tipo];
  for (const [s, mano, codo] of [[1, der, V(0.37, -0.25, -0.1)], [-1, izq, V(-0.25, -0.27, -0.36)]]) { const ho = V(s * 0.275, 0.0, 0), mu = codo.clone().lerp(mano, 0.78); a.bola(ho.x, ho.y, ho.z, 0.108 * grueso, 0.105 * grueso, 0.108 * grueso, camisa, 10).tubo(ho, codo, 0.094 * grueso, 0.074 * grueso, camisa).bola(codo.x, codo.y, codo.z, 0.074 * grueso, 0.074 * grueso, 0.074 * grueso, camisa, 8).tubo(codo, mu, 0.072 * grueso, 0.058 * grueso, tipo === 3 ? piel : camisa).tubo(codo.clone().lerp(mano, 0.66), codo.clone().lerp(mano, 0.8), 0.068 * grueso, 0.068 * grueso, os).bloque(0.105, 0.1, 0.12, mano.x, mano.y + 0.005, mano.z, guante, { r: 0.034 }); }
  return { mat, muslo: muslo.malla(mat), pierna: pierna.malla(mat), torso: t.malla(mat), cabeza: h.malla(mat), brazos: a.malla(mat) };
}
