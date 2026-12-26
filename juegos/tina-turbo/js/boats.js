// Tinas y corredores. Cada personaje son dos mallas (cuerpo+tina y cabeza) con color por vértice.
import * as T from 'three';
import { Builder, levels, sph, cyl, cone, tor, lathe, rbox, tube, vmat } from './kit.js';
import { tubShell, duck } from './house.js';
const PI = Math.PI, W = 0xfffdf6, INK = 0x1c1d26, GOLD = 0xe8b04a;
// tina, faja, motor, color de identidad (minimapa y nombres)
export const LOOK = [
  { tub: 0xf08a86, band: W, motor: 0xb8433f, ui: '#e8655f' }, { tub: 0x24508f, band: GOLD, motor: GOLD, ui: '#2458a8' },
  { tub: 0xf29b38, band: W, motor: 0x7a4524, ui: '#e88a1f' }, { tub: 0x5fb548, band: 0xf6cf5a, motor: 0x2c7a3c, ui: '#4a9e35' },
  { tub: 0xf6cf5a, band: 0xd8412f, motor: 0xd8412f, ui: '#d9a512' }, { tub: 0x7ec8c9, band: 0xf08a86, motor: W, ui: '#2ba3a6' },
  { tub: 0xd8412f, band: 0xf6cf5a, motor: 0x24508f, ui: '#d8412f' }, { tub: 0xf4f1e6, band: 0x2a3346, motor: 0x2a3346, ui: '#3c4760' },
];
const eyes = (B, x, y, z, r, p = .5, lid = null) => { for (const d of [-1, 1]) { B.add(sph(14, 10), 0xffffff, d * x, y, z, null, r); B.add(sph(12, 8), INK, d * (x - r * .12), y, z + r * .62, null, r * p); B.add(sph(8, 6), 0xffffff, d * x - r * .1, y + r * .28, z + r * 1.02, null, r * .16); if (lid) B.add(new T.SphereGeometry(1.08, 14, 8, 0, 6.3, 0, PI * .5), lid, d * x, y + r * .06, z, [.35, 0, d * -.28], r); } };
const arms = (B, c, r = .15, hand = c) => { for (const d of [-1, 1]) { B.add(tube([[d * .46, 1.32, -.42], [d * .66, 1.12, -.02], [d * .34, 1.3, .38]], r, 10, 8), c); B.add(sph(12, 8), hand, d * .32, 1.33, .42, null, r * 1.35); } };

function driver(c, B, H) { // B cuerpo, H cabeza (origen en el cuello)
  if (c === 0) { // Doña Espuma: abuela de gorra de baño y lentes
    B.add(sph(), 0x3f9c94, 0, 1.02, -.45, null, [.56, .62, .5]); arms(B, 0xf2c2a2); for (let i = 0; i < 7; i++) B.add(sph(10, 8), 0xffffff, Math.cos(i * .5) * .42, 1.4 - Math.abs(i - 3) * .02, -.45 + Math.sin(i * .5) * .4, null, .09);
    H.add(sph(24, 18), 0xf2c2a2, 0, .42, 0, null, [.54, .5, .5]); H.add(sph(24, 14), 0xf6cf5a, 0, .62, -.06, null, [.62, .48, .58]); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; H.add(sph(8, 6), 0xffe9a0, Math.cos(a) * .58, .5, -.04 + Math.sin(a) * .54, null, .1); } for (const [x, y, z] of [[.3, .95, .2], [-.3, .92, .25], [0, 1.08, -.1], [.42, .8, -.3], [-.45, .8, -.2]]) H.add(sph(8, 6), 0xe8655f, x, y, z, null, .08);
    eyes(H, .19, .42, .4, .13); for (const d of [-1, 1]) { H.add(tor(.16, 6.3, 8, 20), 0xb8433f, d * .2, .42, .5, null, .17); H.add(sph(10, 8), 0xf0938a, d * .32, .24, .38, null, .09); } H.add(sph(10, 8), 0xe8a98a, 0, .3, .52, null, .09); H.add(tor(.25, PI, 6, 12), 0xb8433f, 0, .2, .46, [0, 0, PI], .12);
  } else if (c === 1) { // Buzo Benito: escafandra de latón
    B.add(sph(), 0xd98a3a, 0, 1.02, -.45, null, [.6, .64, .54]); arms(B, 0xd98a3a, .18, 0x5a3a24); B.add(cyl(.46, .56, .2, 20), GOLD, 0, 1.46, -.45);
    H.add(sph(26, 20), GOLD, 0, .46, 0, null, .6); H.add(tor(.16, 6.3, 10, 24), 0xb87a22, 0, .46, .46, null, .36); H.add(sph(20, 14), 0x9fe0e0, 0, .46, .34, null, [.34, .34, .24]); for (const d of [-1, 1]) { H.add(tor(.2, 6.3, 8, 18), 0xb87a22, d * .54, .46, 0, [0, PI / 2, 0], .2); H.add(sph(12, 8), 0x9fe0e0, d * .5, .46, 0, null, [.12, .18, .18]); H.add(sph(10, 8), INK, d * .13, .5, .54, null, [.055, .085, .05]); } for (let i = 0; i < 8; i++) H.add(sph(8, 6), 0x9a641a, Math.cos(i * PI / 4) * .36, .46 + Math.sin(i * PI / 4) * .36, .52, null, .045); H.add(tor(.3, PI, 6, 10), INK, 0, .4, .56, [0, 0, PI], .07); H.add(cyl(.12, .12, .3, 12), 0xb87a22, 0, 1.1, -.1); H.add(tube([[0, 1.2, -.1], [.1, 1.5, -.4], [-.1, 1.3, -.9], [0, .7, -1.2]], .08, 16, 8), 0xd8412f);
  } else if (c === 2) { // Nutria Nacha
    const f = 0x8a5630, l = 0xe8c79c; B.add(sph(), f, 0, 1.02, -.45, null, [.52, .66, .48]); B.add(sph(), l, 0, 1.05, -.2, null, [.36, .5, .3]); arms(B, f); B.add(rbox(.8, .16, .8, .08), 0xd8412f, 0, 1.44, -.42);
    H.add(sph(24, 18), f, 0, .42, 0, null, [.56, .48, .5]); H.add(sph(20, 14), l, 0, .28, .32, null, [.34, .24, .26]); H.add(sph(12, 8), INK, 0, .4, .58, null, [.12, .09, .08]); eyes(H, .24, .54, .36, .12, .62); for (const d of [-1, 1]) { H.add(sph(10, 8), f, d * .46, .76, -.05, null, .14); H.add(sph(10, 8), l, d * .47, .77, .04, null, .08); for (const k of [-1, 0, 1]) H.add(cyl(.012, .008, .42, 4), W, d * .44, .28 + k * .07, .44, [0, d * -.5, PI / 2 + k * .16]); } H.add(rbox(.16, .14, .05, .02, 1), W, 0, .13, .5); H.add(tor(.09, 6.3, 6, 24), 0x2a3346, 0, .7, .02, [1.2, 0, 0], .5); for (const d of [-1, 1]) { H.add(cyl(.17, .17, .12, 16), GOLD, d * .2, .86, .3, [PI / 2 - .5, 0, 0]); H.add(cyl(.13, .13, .14, 16), 0x9fe0e0, d * .2, .865, .31, [PI / 2 - .5, 0, 0]); }
  } else if (c === 3) { // Rana Renata
    const g = 0x6cc04a, l = 0xe6f2b4; B.add(sph(), g, 0, 1.0, -.45, null, [.6, .6, .5]); B.add(sph(), l, 0, 1.0, -.18, null, [.44, .46, .3]); arms(B, g, .12, 0x8ed65e);
    H.add(sph(24, 18), g, 0, .32, 0, null, [.66, .4, .54]); H.add(sph(20, 14), l, 0, .2, .1, null, [.58, .26, .46]); H.add(tor(.06, PI, 8, 22), 0x2c7a3c, 0, .36, .16, [PI * .5 + .35, 0, 0], [.5, .4, 1]); for (const d of [-1, 1]) { H.add(sph(16, 12), g, d * .34, .68, .12, null, .24); H.add(sph(10, 8), 0xf0938a, d * .46, .3, .36, null, [.1, .07, .06]); } eyes(H, .34, .7, .2, .19, .5); H.add(sph(), 0xd8412f, 0, .82, -.18, null, [.12, .1, .1]); for (const d of [-1, 1]) H.add(cone(14), 0xd8412f, d * .24, .84, -.18, [0, 0, d * PI / 2], [.18, .36, .1]);
  } else if (c === 4) { // Don Bigote: calvo, bigotón y tirantes
    const k = 0xeeb58e; B.add(sph(), W, 0, 1.02, -.45, null, [.66, .66, .56]); for (let i = 0; i < 4; i++) B.add(tor(.05, 6.3, 6, 26), 0x24508f, 0, .84 + i * .16, -.45, [PI / 2, 0, 0], [.665 * Math.sqrt(1 - ((i - 1) * .26) ** 2), .57 * Math.sqrt(1 - ((i - 1) * .26) ** 2), .6]); arms(B, k, .18);
    H.add(sph(24, 18), k, 0, .44, 0, null, [.52, .54, .5]); for (const d of [-1, 1]) { H.add(sph(10, 8), k, d * .52, .42, 0, null, [.1, .15, .1]); H.add(tube([[0, .32, .54], [d * .22, .24, .56], [d * .46, .28, .46], [d * .62, .5, .4]], .1, 14, 8), 0x5a3018); H.add(sph(8, 6), 0x5a3018, d * .62, .5, .4, null, .07); H.add(rbox(.24, .08, .08, .03, 1), 0x5a3018, d * .2, .72, .44, [0, 0, d * .2]); H.add(sph(10, 8), 0xe88f78, d * .34, .34, .36, null, .1); } H.add(sph(14, 10), 0xe88f78, 0, .42, .54, null, .14); eyes(H, .19, .56, .4, .11, .55); H.add(sph(10, 8), 0xffffff, .2, .84, .22, null, [.1, .05, .08]);
    H.add(tube([[.5, .2, .3], [.62, .3, .1], [.64, .8, -.05], [.62, 1.3, -.08]], .06, 14, 8), 0xf6cf5a); H.add(cyl(.075, .075, .2, 10), 0xd8412f, .62, 1.32, -.08);
  } else if (c === 5) { // Gata Tina: odia el agua, turbante de toalla
    const g = 0x9aa3ad, l = 0xf3f1ea; B.add(sph(), g, 0, 1.0, -.45, null, [.5, .62, .46]); B.add(sph(), l, 0, 1.06, -.2, null, [.32, .42, .28]); arms(B, g, .12, l);
    H.add(sph(24, 18), g, 0, .4, 0, null, [.58, .47, .48]); for (const d of [-1, 1]) { H.add(sph(12, 8), l, d * .12, .26, .42, null, [.17, .13, .12]); H.add(cone(12), g, d * .42, .82, .12, [0, 0, d * -.35], [.18, .34, .12]); H.add(cone(12), 0xf0a6a0, d * .42, .81, .17, [0, 0, d * -.35], [.11, .22, .09]); for (const k of [-1, 1]) H.add(cyl(.012, .008, .46, 4), W, d * .44, .28 + k * .05, .42, [0, d * -.4, PI / 2 + k * .14]); } H.add(sph(10, 8), 0xe8655f, 0, .35, .54, null, [.07, .05, .05]); eyes(H, .23, .5, .36, .15, .55, 0x7d8792); H.add(tor(.2, PI, 6, 10), INK, 0, .15, .5, null, .09);
    H.add(tor(.36, 6.3, 12, 26), 0xf7a7a0, 0, .78, -.1, [1.35, 0, 0], [.4, .38, .5]); H.add(sph(), 0xf9bdb6, 0, .98, -.18, [.3, 0, 0], [.36, .3, .36]); H.add(sph(12, 10), 0xf7a7a0, .1, 1.2, -.2, [0, 0, -.5], [.2, .16, .2]);
  } else if (c === 6) { // Pulpo Paco: ocho brazos fuera de la tina
    const o = 0xf07a4a, l = 0xffc9a0; B.add(sph(), o, 0, .98, -.45, null, [.56, .56, .5]); arms(B, o, .13); for (const [x, z, d] of [[.86, -.7, 1], [-.86, -.7, -1], [.9, .2, 1], [-.9, .2, -1]]) { B.add(tube([[d * .3, 1, -.4], [d * .72, 1.35, z], [d * 1.08, 1.0, z + .1], [d * 1.12, .55, z + .3], [d * 1.36, .4, z + .5]], .14, 18, 8), o); for (let i = 0; i < 3; i++) B.add(sph(8, 6), l, d * (1.2 + i * .03), .9 - i * .2, z + .15 + i * .1, null, .07); }
    H.add(sph(26, 20), o, 0, .6, -.06, [-.15, 0, 0], [.6, .72, .6]); for (const [x, y, z] of [[.3, 1.05, .2], [-.34, .95, .15], [.05, 1.24, .05], [-.12, 1.02, .42]]) H.add(sph(10, 8), 0xd8552a, x, y, z, null, .08); eyes(H, .24, .5, .42, .17, .5); H.add(tor(.35, 6.3, 8, 16), 0xb8433f, 0, .2, .5, null, .09); H.add(cyl(.34, .36, .16, 20), W, .1, 1.3, -.08, [-.1, 0, -.15]); H.add(cyl(.27, .3, .2, 20), W, .12, 1.42, -.1, [-.1, 0, -.15]); H.add(tor(.1, 6.3, 6, 24), 0x24508f, .1, 1.3, -.08, [PI / 2 - .1, .15, 0], .35);
  } else { // Pingüino Íñigo, con pajarita
    const k = 0x2a3346; B.add(sph(), k, 0, 1.0, -.45, null, [.58, .66, .52]); B.add(sph(), W, 0, 1.0, -.22, null, [.42, .54, .34]); for (const d of [-1, 1]) B.add(sph(14, 10), k, d * .58, 1.1, .0, [-.9, 0, d * .25], [.13, .5, .22]); for (const d of [-1, 1]) B.add(cone(12), 0xd8412f, d * .13, 1.42, .1, [0, 0, d * PI / 2], [.14, .24, .08]);
    H.add(sph(24, 18), k, 0, .44, 0, null, [.52, .52, .5]); for (const d of [-1, 1]) H.add(sph(16, 12), W, d * .17, .42, .2, null, [.24, .3, .32]); H.add(cone(14), 0xf39a2d, 0, .36, .66, [PI / 2, 0, 0], [.16, .36, .11]); eyes(H, .19, .52, .42, .1, .65); for (let i = 0; i < 3; i++) H.add(cone(8), 0xf6cf5a, (i - 1) * .1, 1.0, -.08, [-.5, 0, (1 - i) * .5], [.06, .3, .05]); H.add(cyl(.2, .2, .03, 18), 0xd8412f, 0, .0, .1);
  }
}

const geos = [], mat = {};
function parts(c) {
  if (geos[c]) return geos[c]; const L = LOOK[c], B = new Builder(true, .12), H = new Builder(true, .1);
  tubShell(B, 3.3, 1.86, 1.08, L.tub, W, W, 28);
  for (let k = 0; k < 30; k++) { const a = k / 30 * PI * 2, e = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .82; if (k % 2) B.add(sph(8, 6), L.band, e * .9, .56 + Math.max(0, -Math.sin(a)) ** 2 * .22, Math.sin(a) * 1.6, null, .085); }
  let s = c * 97 + 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = Math.sqrt(r()); B.add(sph(8, 6), r() < .8 ? 0xffffff : 0xe2f6f6, Math.cos(a) * d * .62, .86 + r() * .16, Math.sin(a) * d * 1.18 + .02, null, .13 + r() * .16); }
  // grifo en la proa, volante de llave y motor fueraborda
  B.add(cyl(.09, .11, .5, 12), GOLD, 0, 1.24, 1.42); B.add(tube([[0, 1.42, 1.42], [0, 1.6, 1.36], [0, 1.6, 1.12], [0, 1.44, 1.04]], .085, 12, 8), GOLD); for (const d of [-1, 1]) B.add(sph(10, 8), d < 0 ? 0xd8412f : 0x2458a8, d * .24, 1.28, 1.42, null, .11); B.add(cyl(.04, .04, .5, 8), GOLD, 0, 1.28, 1.42, [0, 0, PI / 2]);
  B.add(tor(.14, 6.3, 8, 22), 0xd8412f, 0, 1.3, .46, [-1.0, 0, 0], .3); B.add(cyl(.05, .05, .6, 8), GOLD, 0, 1.08, .58, [.55, 0, 0]); for (let i = 0; i < 2; i++) B.add(cyl(.04, .04, .58, 6), 0xd8412f, 0, 1.3, .46, [-1.0 + PI / 2, i * PI / 2, 0]);
  B.add(rbox(.62, .62, .58, .2), L.motor, 0, 1.5, -1.82); B.add(rbox(.64, .1, .6, .05), L.band, 0, 1.46, -1.82); B.add(cyl(.14, .12, .9, 10), 0x4a5560, 0, .9, -1.88); B.add(sph(12, 8), 0x4a5560, 0, .42, -1.9, null, [.13, .13, .26]); B.add(cyl(.07, .07, .16, 10), W, 0, 1.86, -1.82); B.add(cyl(.09, .12, .34, 10), 0x4a5560, .28, 1.62, -2.05, [-.6, 0, 0]);
  driver(c, B, H); return (geos[c] = [B.geo(), H.geo()]);
}

export class BoatView {
  constructor(scene, c) {
    mat.m ||= vmat({ roughness: .2, envMapIntensity: .85 }); this.root = new T.Group(); this.tilt = new T.Group(); this.root.add(this.tilt);
    this.body = levels(new T.Mesh(undefined, mat.m)); this.head = levels(new T.Mesh(undefined, mat.m)); this.head.position.set(0, 1.45, -.42); this.body.castShadow = this.head.castShadow = true; this.body.receiveShadow = true; this.tilt.add(this.body, this.head);
    mat.bub ||= new T.MeshPhysicalMaterial({ color: 0xdffcff, transparent: true, opacity: .3, roughness: .04, metalness: 0, envMapIntensity: 2.2, iridescence: 1, iridescenceIOR: 1.5, depthWrite: false }); mat.sg ||= new T.SphereGeometry(2.45, 28, 20);
    this.bub = new T.Mesh(mat.sg, mat.bub); this.bub.position.y = 1.1; this.bub.visible = false; this.root.add(this.bub);
    this.sq = 0; this.sv = 0; this.roll = 0; this.pit = 0; this.hy = 0; this.shT = 0; this.dress(c); if (scene) scene.add(this.root);
  }
  dress(c) { if (this.c === c) return; this.c = c; const g = parts(c); this.body.geometry = g[0]; this.head.geometry = g[1]; }
  ghost() { // el fantasma del contrarreloj: la misma tina, de agua y espuma
    mat.gh ||= new T.MeshStandardMaterial({ vertexColors: true, color: 0xbfeeff, emissive: 0x8fdcf0, emissiveIntensity: .35, roughness: .3, transparent: true, opacity: .55 }); this.body.material = this.head.material = mat.gh; this.body.castShadow = this.head.castShadow = this.body.receiveShadow = false; this.body.renderOrder = this.head.renderOrder = 4; return this;
  }
  detail(low) { this.body.low = this.head.low = low; }
  squash(v) { this.sv -= v; }
  // s: {x,y,z,yaw,wr,spin,drift,pit,rol,air,shield}
  update(s, dt, t) {
    this.root.position.set(s.x, s.y - .5, s.z); const k = 1 - Math.exp(-dt * 11); this.root.rotation.y = s.yaw + (s.spinA || 0) + (s.driftA || 0);
    this.roll += (s.rol - this.roll) * k; this.pit += (s.pit - this.pit) * k; this.tilt.rotation.set(this.pit, 0, this.roll);
    this.sv += (-this.sq * 260 - this.sv * 13) * dt; this.sq += this.sv * dt; const q = Math.max(-.35, Math.min(.35, this.sq)); this.tilt.scale.set(1 - q * .5, 1 + q, 1 - q * .5);
    this.hy += ((s.wr || 0) * -.32 - this.hy) * k; this.head.rotation.set(this.pit * -.5 + Math.sin(t * 9 + this.c) * .025, this.hy, this.roll * -.6 + (s.spin > 0 ? Math.sin(t * 22) * .25 : 0)); this.head.position.y = 1.45 + Math.max(-.12, Math.min(.2, -q * .7));
    this.shT += ((s.shield ? 1 : 0) - this.shT) * (1 - Math.exp(-dt * 9)); this.bub.visible = this.shT > .02; if (this.bub.visible) { const w = 1 + Math.sin(t * 6) * .025; this.bub.scale.set(this.shT * w, this.shT * (2 - w), this.shT * w); }
  }
  dispose() { this.root.removeFromParent(); }
}

// Objetos: mallas para la pista y para el icono del jabonera del HUD
export function itemGeo(k) {
  const B = new Builder(false, .2);
  if (k === 'pato') { duck(B, 0, -.75, 0, 0, .85); B.add(cyl(.05, .05, .7, 8), 0x4a5560, 0, 1.3, .1); B.add(sph(10, 8), 0xd8412f, 0, 1.68, .1, null, .13); B.add(rbox(.5, .4, .4, .12), 0xd8412f, 0, .0, -1.15); }
  if (k === 'jabon') { B.add(rbox(1.9, .72, 1.25, .34, 5), 0xf7a7a0, 0, 0, 0); B.add(rbox(1.2, .1, .62, .05, 2), 0xfcd2cc, 0, .36, 0); B.add(rbox(1.5, .06, .9, .05, 2), 0xe8655f, 0, .325, 0); for (const [x, y, z, r] of [[.7, .4, .4, .22], [.95, .25, .2, .16], [-.8, .35, -.4, .2], [.5, .5, .55, .13], [-.95, .1, .3, .14]]) B.add(sph(12, 8), 0xffffff, x, y, z, null, r); }
  if (k === 'destapador') { B.add(lathe([[.2, .75], [.55, .62], [.85, .2], [1, -.25], [.94, -.3], [.8, .1], [.4, .5], [0, .55]], 28), 0xd8412f, 0, -.35, 0); B.add(cyl(.12, .12, 1.7, 12), 0xd9a066, 0, 1.15, 0); B.add(sph(12, 8), 0xd9a066, 0, 2, 0, null, .17); }
  if (k === 'ola') { const g = [[-1.3, -.8], [1.4, -.8], [1.1, -.4], [.9, .1], [1.0, .5]]; const s = new T.Shape(); s.moveTo(-1.5, -.8); s.lineTo(1.3, -.8); s.bezierCurveTo(.75, -.5, .55, .1, .95, .45); s.bezierCurveTo(1.15, .1, 1.55, .3, 1.35, .72); s.bezierCurveTo(1.0, 1.35, -.1, 1.3, -.5, .4); s.bezierCurveTo(-.7, -.1, -1.1, -.5, -1.5, -.8); B.add(new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, curveSegments: 14 }), (x, y) => y > .75 ? 0xffffff : y > .1 ? 0x45d0c8 : 0x0f97a6, 0, 0, -.25); for (const [x, y, r] of [[1.25, .6, .22], [1.0, .9, .24], [.6, 1.12, .22], [1.4, .35, .15], [.2, 1.12, .17]]) B.add(sph(12, 8), 0xffffff, x, y, 0, null, [r, r, r * 1.6]); }
  if (k === 'burbuja') { B.add(tor(.13, 6.3, 10, 30), 0x2458a8, 0, .45, 0, null, .72); B.add(cyl(.09, .11, 1.3, 10), 0x2458a8, 0, -.95, 0); for (const [x, y, z, r] of [[1.0, .9, .2, .32], [-.95, 1.1, 0, .24], [.75, -.1, .3, .18]]) B.add(sph(18, 12), 0xc8f3f4, x, y, z, null, r); B.add(sph(24, 16), 0xb4ecef, 0, .45, 0, null, [.68, .68, .16]); }
  return B.geo();
}
