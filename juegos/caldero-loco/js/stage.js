// La cocina en 3D: casa de muñecas de barro esmaltado, con luz de mañana entrando por la izquierda.
import * as T from 'three';
import { Pot, C, TEAM, GL, MATE, SEMI, METAL, LUZ, CLAY, canvasTex, rand } from './kit.js';
import { build, itemGeo, itemMesh, Dragon, guest, BOWLP } from './models.js';
import { where, discAngle } from './kitchens.js';
import { mix, total, isIng, stateOf } from './items.js';
export const TOP = 0.86;
const topY = c => (c === 'k' ? 0.93 : c === 'D' ? 0.82 : c === 'o' ? 0.98 : c === 'T' ? 0.9 : c === 'p' ? 0.88 : TOP);
const HALL = [
  { wall: '#f5ead2', tile: '#8fb59a', cab: C.salvia, cab2: C.salvia2, floor: ['#cc8259', '#c4794f', '#d38c63', '#bd7149'], dot: ['#f3e8d0', '#5f8f73'] },
  { wall: '#eef0dc', tile: '#6f9fae', cab: '#7ba9b5', cab2: '#5c8c99', floor: ['#d9a06b', '#d2955f', '#dfaa77', '#ca8b55'], dot: ['#f3e8d0', '#2f6fb3'] },
  { wall: '#f4e2c8', tile: '#c9704b', cab: '#dcb36a', cab2: '#c0934a', floor: ['#a9b795', '#a0b08c', '#b2bf9f', '#98a884'], dot: ['#f3e8d0', '#c9704b'] },
  { wall: '#eee9d6', tile: '#5b9a83', cab: '#d98f78', cab2: '#bd7059', floor: ['#c9b084', '#c2a87b', '#d0b88e', '#baa072'], dot: ['#fbf4e4', '#4c8a34'] },
  { wall: '#efdcc0', tile: '#3f7f70', cab: '#5d9b86', cab2: '#447f6c', floor: ['#b9694a', '#b16141', '#c17353', '#a95a3c'], dot: ['#f0c869', '#f3e8d0'] },
  { wall: '#dfe6e2', tile: '#8d9fc0', cab: '#93a7c4', cab2: '#7288aa', floor: ['#d3b7a0', '#cbae96', '#dac0aa', '#c4a68d'], dot: ['#fbf4e4', '#7288aa'] },
];
function cabinet(o, H, x, z, top = true) {
  o.box(0.9, 0.12, 0.9, '#4a4636', MATE, x, 0.06, z, 0.02); o.box(1, 0.66, 1, H.cab, GL, x, 0.43, z, 0.035);
  o.box(0.74, 0.46, 0.04, H.cab2, GL, x, 0.43, z + 0.495, 0.02); o.box(0.62, 0.34, 0.04, H.cab, GL, x, 0.43, z + 0.505, 0.02); o.ball(0.04, C.cobre, METAL, x + 0.22, 0.5, z + 0.54); o.box(0.04, 0.46, 0.74, H.cab2, GL, x + 0.495, 0.43, z, 0.02); o.box(0.04, 0.34, 0.62, H.cab, GL, x + 0.505, 0.43, z, 0.02); o.ball(0.04, C.cobre, METAL, x + 0.54, 0.5, z - 0.22);
  if (top) o.box(1.03, 0.1, 1.03, C.leche, GL, x, 0.81, z, 0.035);
}
function piece(o, H, s, x, z) {
  const c = s.c;
  if (c === '#' || c === 'w') { cabinet(o, H, x, z); if (c === 'w') { o.cyl(0.3, 0.3, 0.02, C.cobre2, METAL, x, 0.865, z, 0, 0, 0, 20); } }
  else if (c === 'k') { cabinet(o, H, x, z); o.box(0.84, 0.07, 0.66, C.madera, SEMI, x - 0.02, 0.89, z, 0.03); for (const d of [-0.2, 0, 0.2]) o.box(0.8, 0.004, 0.012, C.madera2, MATE, x - 0.02, 0.926, z + d, 0.002); o.box(0.1, 0.02, 0.3, '#e8ece6', METAL, x + 0.33, 0.94, z - 0.1, 0.008, 0, 0.12); o.box(0.05, 0.045, 0.2, C.madera3, SEMI, x + 0.36, 0.95, z + 0.16, 0.02, 0, 0.12); }
  else if (c === 'o') {
    o.box(1, 0.5, 1, C.piedra, MATE, x, 0.25, z, 0.05); o.box(1.03, 0.07, 1.03, C.piedra2, MATE, x, 0.51, z, 0.03); for (const [a, b, r] of [[0, 0.5, 0], [0.5, 0, Math.PI / 2]]) { o.box(0.5, 0.3, 0.05, '#3a2a22', MATE, x + a, 0.22, z + b, 0.02, 0, r); o.box(0.38, 0.1, 0.06, '#ff8a2c', LUZ, x + a, 0.14, z + b, 0.03, 0, r); }
    o.spin([[0, 0.55], [0.22, 0.55], [0.38, 0.64], [0.445, 0.79], [0.42, 0.93], [0.385, 0.99], [0.44, 1.03], [0.445, 1.06], [0.4, 1.06], [0.355, 1.0], [0.38, 0.9], [0.37, 0.78]], C.cobre, METAL, x, 0, z, 0, 0, 0, 1, 26); o.ring(0.425, 0.018, C.laton, METAL, x, 0.9, z); for (const k of [-1, 1]) o.ring(0.085, 0.022, C.laton, METAL, x + k * 0.33, 0.93, z - k * 0.33, 0, Math.PI / 4, 0);
  }
  else if (c === 'f') { cabinet(o, H, x, z, false); for (const k of [-1, 1]) { o.box(1.03, 0.1, 0.16, C.leche, GL, x, 0.81, z + k * 0.435, 0.03); o.box(0.16, 0.1, 1.03, C.leche, GL, x + k * 0.435, 0.81, z, 0.03); } o.box(0.74, 0.04, 0.74, C.cobre2, METAL, x, 0.77, z, 0.01); o.cyl(0.03, 0.035, 0.34, C.laton, METAL, x - 0.42, 1.0, z - 0.42); o.ring(0.11, 0.026, C.laton, METAL, x - 0.34, 1.16, z - 0.34, 0, -Math.PI / 4, 0, Math.PI); o.ball(0.05, C.crema, GL, x - 0.3, 0.9, z - 0.46); }
  else if (c === 'p') { cabinet(o, H, x, z); o.box(0.8, 0.03, 0.8, C.madera, SEMI, x, 0.87, z, 0.012); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) o.cyl(0.02, 0.02, 0.32, C.madera2, SEMI, x + a * 0.33, 1.0, z + b * 0.33); }
  else if (c === 'r') { cabinet(o, H, x, z); o.box(0.86, 0.05, 0.86, C.madera2, SEMI, x, 0.88, z, 0.02); for (const k of [-1, 1]) o.box(0.06, 0.09, 0.86, C.madera3, SEMI, x + k * 0.41, 0.92, z, 0.02); o.box(0.5, 0.02, 0.16, '#b9cfc0', MATE, x, 0.91, z + 0.24, 0.01, 0, 0.2); }
  else if (c === 's' || c === 'S') {
    const col = TEAM[s.team]; cabinet(o, H, x, z); o.box(0.9, 0.03, 0.84, C.madera, SEMI, x, 0.875, z, 0.012);
    for (const k of [-1, 1]) o.box(0.09, 1.3, 0.12, C.madera2, SEMI, x + k * 0.5, 1.5, z - 0.46, 0.02); for (let i = 0; i < 6; i++) { o.box(0.19, 0.03, 0.62, i % 2 ? C.leche : col, MATE, x - 0.475 + i * 0.19, 2.12, z - 0.2, 0.01, 0.42); o.ball(0.095, i % 2 ? C.leche : col, MATE, x - 0.475 + i * 0.19, 1.985, z + 0.075, 1, 1, 0.2, 0.42); }
    o.cyl(0.13, 0.13, 0.03, C.madera3, SEMI, x + 0.34, 0.9, z + 0.32); o.ball(0.1, C.laton, METAL, x + 0.34, 0.92, z + 0.32, 1, 0.9); o.ball(0.025, C.laton, METAL, x + 0.34, 1.02, z + 0.32);
  }
  else if (c === 'x') { o.spin([[0, 0], [0.28, 0], [0.36, 0.1], [0.43, 0.35], [0.4, 0.62], [0.37, 0.7], [0.45, 0.76], [0.45, 0.82], [0.38, 0.82], [0.33, 0.7], [0, 0.55]], (a, y) => (y < 0.62 ? C.barro : y < 0.71 ? '#2b1d16' : C.barro2), SEMI, x, 0, z, 0, 0, 0, 1, 24); const b = o.base.clone(); o.base.multiply(new T.Matrix4().makeTranslation(x, 0, z).multiply(new T.Matrix4().makeRotationY(Math.PI / 4))); for (const k of [-1, 1]) { o.ball(0.085, C.leche, GL, k * 0.13, 0.5, 0.39, 1, 1, 0.5); o.ball(0.042, C.tinta, GL, k * 0.12, 0.49, 0.44); o.ball(0.095, C.barro2, SEMI, k * 0.13, 0.55, 0.385, 1.05, 0.6, 0.6); } o.ball(0.2, '#5a2417', SEMI, 0, 0.26, 0.355, 1, 0.38, 0.4); o.box(0.07, 0.07, 0.04, C.leche, GL, -0.07, 0.31, 0.43, 0.02); o.box(0.07, 0.07, 0.04, C.leche, GL, 0.06, 0.31, 0.43, 0.02); o.base.copy(b); }
  else if (c >= '0' && c <= '5') {
    cabinet(o, H, x, z); const k = +c; if (k === 3) { o.spin([[0, 0.86], [0.26, 0.86], [0.38, 0.98], [0.4, 1.12], [0.3, 1.22], [0.34, 1.28], [0.3, 1.28], [0.26, 1.2], [0, 1.18]], (a, y) => (y > 1.05 ? '#8d9fc0' : C.leche), GL, x, 0, z); }
    else { o.spin([[0, 0.86], [0.34, 0.86], [0.4, 0.95], [0.43, 1.08], [0.45, 1.09], [0.45, 1.12], [0.39, 1.12], [0.37, 0.98], [0, 0.96]], (a, y, b) => (Math.floor(Math.atan2(a, b) * 5 + y * 26) % 2 ? C.madera : C.madera2), MATE, x, 0, z, 0, 0, 0, 1, 30); }
    const M = o.base.clone(); for (const [a, b, r, y] of k === 3 ? [[0, 0, 0.4, 1.16]] : [[-0.17, -0.14, 0.3, 1], [0.18, -0.12, 1.4, 1], [0.02, 0.18, 0.7, 1.0], [0, 0, 0.9, 1.14]]) { o.base.multiply(new T.Matrix4().makeTranslation(x + a, y, z + b).multiply(new T.Matrix4().makeRotationY(r))); build(o, 'i' + k + '0'); o.base.copy(M); }
  }
  else if (c === 'n') { o.spin([[0, 0], [0.33, 0], [0.41, 0.22], [0.42, 0.42], [0.39, 0.66], [0.35, 0.8], [0.3, 0.8], [0.3, 0.6], [0, 0.6]], (a, y, b) => (y > 0.59 && Math.hypot(a, b) < 0.32 ? '#3d2717' : Math.floor(Math.atan2(a, b) * 2.6) % 2 ? C.madera : C.madera2), SEMI, x, 0, z, 0, 0, 0, 1, 30); for (const [y, r] of [[0.16, 0.395], [0.62, 0.402]]) o.ring(r, 0.024, C.cobre, METAL, x, y, z); const M = o.base.clone(); for (const [a, b] of [[-0.12, 0.05], [0.13, 0.07], [0, -0.14]]) { o.base.multiply(new T.Matrix4().makeTranslation(x + a, 0.62, z + b)); build(o, 'i20'); o.base.copy(M); } }
}
const flameG = new T.LatheGeometry([[0, 0], [0.16, 0.05], [0.2, 0.17], [0.13, 0.34], [0.05, 0.5], [0, 0.6]].map(p => new T.Vector2(...p)), 9);

// Líquido del caldero: el pigmento nuevo entra en espiral y se va mezclando con el que ya había
const LIQ = () => new T.ShaderMaterial({ uniforms: { uA: { value: new T.Color('#8cc7c2') }, uB: { value: new T.Color('#8cc7c2') }, uK: { value: 1 }, uT: { value: 0 }, uHot: { value: 0 }, uIn: { value: new T.Color('#fff') } },
  vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform vec3 uA,uB,uIn; uniform float uK,uT,uHot; varying vec2 p;
  void main(){ float r = length(p)/.385, a = atan(p.y,p.x), s = sin(a*2. + r*7. - uT*(1.1+uHot*1.6)) * .5 + .5, s2 = sin(a*3. - r*9. + uT*.9)*.5+.5;
    float k = clamp(uK,0.,1.), m = smoothstep(0.,1., k*2.2 - (1.-s)*1.1*(1.-k) - r*.2*(1.-k)); vec3 c = mix(uA,uB,m); c = mix(c, uIn, (1.-k)*(1.-k)*smoothstep(.55,.95,s)*step(k,.999)); c *= .9 + .16*s2*(.35+uHot*.65); c += pow(s*s2,3.)*.18*(.4+uHot); c = mix(c, c*.62, smoothstep(.82,1.,r));
    float g = smoothstep(.13,.0,length(p-vec2(-.13,.14))*vec2(1.).x); c += g*.35; gl_FragColor = vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
const LG = new T.CircleGeometry(0.385, 28), WG = new T.PlaneGeometry(0.72, 0.72);
// Llama de colores planos: clara abajo, encendida en medio y roja en la punta
const flameMesh = (a, b, c) => { const g = flameG.clone(), p = g.attributes.position, l = [], A = new T.Color(a), B = new T.Color(b), D = new T.Color(c), k = new T.Color(); for (let i = 0; i < p.count; i++) { const u = p.getY(i) / 0.6; u < 0.4 ? k.lerpColors(A, B, u / 0.4) : k.lerpColors(B, D, (u - 0.4) / 0.6); l.push(k.r, k.g, k.b); } g.setAttribute('color', new T.Float32BufferAttribute(l, 3)); return new T.InstancedMesh(g, new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }), 90); };

export class Stage {
  constructor(scene, fx) {
    this.scene = scene; this.fx = fx; this.g = null; this.b = { x: 0, y: 0, a: 0 }; this.garden();
    this.flames = [flameMesh('#ffb02e', '#ee5a1c', '#c9301c'), flameMesh('#fff3b0', '#ffd23e', '#ff9a2a')]; for (const f of this.flames) { f.frustumCulled = false; f.count = 0; scene.add(f); }
    this.looseM = []; for (let i = 0; i < 26; i++) { const m = itemMesh(); scene.add(m); this.looseM.push(m); } this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.v = new T.Vector3(); this.s = new T.Vector3();
  }
  garden() {
    const g = this.out = new T.Group(); this.scene.add(g); const r = rand(77), cen = new T.Vector3(5, -1.25, 3.5);
    const ground = new T.CircleGeometry(60, 48); ground.rotateX(-Math.PI / 2); const gm = new T.Mesh(ground, new T.MeshStandardMaterial({ color: '#8fa671', roughness: 1 })); gm.position.copy(cen); gm.receiveShadow = true; g.add(gm);
    const o = new Pot(); const far = (x, z, m = 1.2) => x < -1.2 - m || z < -1.2 - m || x > 11.6 + m || z > 8.6 + m;
    const bush = (x, z, s, c) => { for (let i = 0; i < 4; i++) o.ball(s * (0.7 + r() * 0.35), c, MATE, x + (r() - 0.5) * s, cen.y + s * 0.5 + r() * s * 0.4, z + (r() - 0.5) * s, 1, 0.9); };
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 9.5 + r() * 9, x = 5 + Math.cos(a) * d, z = 3.5 + Math.sin(a) * d; if (!far(x, z, 1.5) || (z - x > 4 && x + z > -1)) continue; const front = x + z > 14; bush(x, z, front ? 0.45 + r() * 0.35 : 0.9 + r() * 1.1, ['#7fa64c', '#8fb457', '#6c9646', '#98bb62'][(r() * 4) | 0]); }
    for (const [x, z, h] of [[-3.4, -3.6, 3.2], [2.2, -5, 3.6], [8, -4.6, 3.1], [-5.6, -0.6, 3.4], [13.8, -3, 3]]) { o.cyl(0.16, 0.24, h, C.madera3, MATE, x, cen.y + h / 2, z); for (let i = 0; i < 6; i++) o.ball(0.8 + r() * 0.4, ['#86ab4f', '#9abd60', '#76a049'][i % 3], MATE, x + (r() - 0.5) * 1.4, cen.y + h + r() * 1.1, z + (r() - 0.5) * 1.4); }
    for (let i = 0; i < 7; i++) o.cyl(0.42, 0.46, 0.1, C.piedra, MATE, 12.4 + i * 0.85, cen.y + 0.04, 4.4 + Math.sin(i * 1.1) * 0.5 + i * 0.7, 0, 0, 0, 9);
    for (const [x, z, k] of [[-0.2, 8.6, 0], [2.4, 8.75, 1], [9.4, 8.7, 2], [11.6, 7.4, 1], [11.7, 1, 0]]) { o.spin([[0, 0], [0.22, 0], [0.34, 0.42], [0.38, 0.5], [0.34, 0.5], [0, 0.42]], C.barro, SEMI, x, cen.y, z); if (k === 0) for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * 0.22; o.cyl(0.012, 0.016, 0.5, C.hoja2, MATE, x + Math.cos(a) * d, cen.y + 0.7, z + Math.sin(a) * d, (r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5, 5); o.ball(0.045, '#8f86c9', MATE, x + Math.cos(a) * d * 1.6, cen.y + 0.95 + r() * 0.08, z + Math.sin(a) * d * 1.6, 0.8, 2.1); } else for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 0.22; o.ball(0.16 + r() * 0.06, [C.hoja, C.hoja3, C.hoja2][i % 3], MATE, x + Math.cos(a) * d, cen.y + 0.58 + r() * 0.2, z + Math.sin(a) * d, 1, 0.8); if (k === 2) o.ball(0.05, C.tomate, GL, x + Math.cos(a) * 0.3, cen.y + 0.6 + r() * 0.2, z + Math.sin(a) * 0.3); } }
    g.add(o.mesh());
    const tuft = new Pot(); for (let i = 0; i < 4; i++) tuft.add(new T.ConeGeometry(0.04, 0.3, 4).toNonIndexed(), i % 2 ? '#8aa365' : '#96af70', MATE, (i - 1.5) * 0.06, 0.13, (i % 2) * 0.05, (i % 2 - 0.5) * 0.5, 0, (1.5 - i) * 0.3); const n = 260, im = new T.InstancedMesh(tuft.geo(), CLAY, n), fl = new Pot(); fl.cyl(0.01, 0.012, 0.22, C.hoja2, MATE, 0, 0.11, 0, 0, 0, 0, 4); for (let i = 0; i < 5; i++) fl.ball(0.05, '#fffaf0', MATE, Math.cos(i * 1.257) * 0.06, 0.24, Math.sin(i * 1.257) * 0.06, 1, 0.4); fl.ball(0.035, C.sol, MATE, 0, 0.255, 0); const fm = new T.InstancedMesh(fl.geo(), CLAY, 90), M = new T.Matrix4();
    for (const [mesh, c, s0] of [[im, n, 0.8], [fm, 90, 0.9]]) { for (let i = 0; i < c; i++) { let x, z; do { const a = r() * 6.28, d = 7 + r() ** 1.4 * 15; x = 5 + Math.cos(a) * d; z = 3.5 + Math.sin(a) * d; } while (!far(x, z, 0.3)); M.makeRotationY(r() * 6).scale(new T.Vector3().setScalar(s0 + r() * 0.8)).setPosition(x, cen.y, z); mesh.setMatrixAt(i, M); } mesh.receiveShadow = true; g.add(mesh); }
  }
  dispose() { if (!this.g) return; this.scene.remove(this.g); this.g.traverse(o => { if (o.isMesh && !o.userData.keep) { o.geometry.dispose(); if (o.material !== CLAY) { o.material.map?.dispose(); o.material.dispose(); } } }); }
  load(K, duel) {
    this.dispose(); this.K = K; const H = this.H = HALL[K.id], g = this.g = new T.Group(); this.scene.add(g); const o = new Pot(); this.extra = []; const r = rand(31 + K.id * 7), { w, h } = K, X0 = -0.5, X1 = w - 0.5, Z0 = -0.5, Z1 = h - 0.5;
    // Zócalo de piedra y suelo de barro con olambrillas pintadas
    const isV = (x, y) => x < 0 || y < 0 || x >= w || y >= h || K.map[y][x] === ' ', slab = new Pot(), pos = [], uv = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!isV(x, y)) { slab.add(BOX, r() < 0.5 ? C.piedra : '#c1b397', MATE, x, -0.66, y, 0, 0, 0, 1, 1.3, 1); for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { pos.push(x - 0.5 + a, 0, y - 0.5 + b); uv.push((x + a) / w, 1 - (y + b) / h); } }
    for (let x = 0; x < w; x++) if (!isV(x, h - 1)) slab.box(0.98, 0.16, 0.2, C.barro2, SEMI, x, -0.075, Z1 + 0.09, 0.05); for (let y = 0; y < h; y++) if (!isV(w - 1, y)) slab.box(0.2, 0.16, 0.98, C.barro2, SEMI, X1 + 0.09, -0.075, y, 0.05);
    g.add(slab.mesh()); const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); fg.computeVertexNormals(); const fl = new T.Mesh(fg, new T.MeshStandardMaterial({ map: this.floorTex(K, H, r), roughness: 0.5 })); fl.position.y = 0.004; fl.receiveShadow = true; g.add(fl);
    if (K.voids.length) { const xs = K.voids.map(v => v.x), wa = new T.Mesh(new T.PlaneGeometry(Math.max(...xs) - Math.min(...xs) + 1, 26), new T.MeshStandardMaterial({ color: '#4d9aa6', roughness: 0.3 })); wa.rotation.x = -Math.PI / 2; wa.position.set((Math.max(...xs) + Math.min(...xs)) / 2, -0.92, 4); wa.receiveShadow = true; g.add(wa); this.stream = wa; } else this.stream = null;
    this.walls(o, K, H, r);
    for (const s of K.st) if (!s.disc && !s.fly && s.c !== 'd' && s.c !== 'D') piece(o, H, s, s.x, s.y);
    g.add(o.mesh());
    // Suelo giratorio
    this.disc = null; if (K.disc) { const d = this.disc = new T.Group(), R = K.disc.r; d.position.set(K.disc.x, 0, K.disc.y); const top = new T.Mesh(new T.CircleGeometry(R, 56), new T.MeshStandardMaterial({ map: this.wheelTex(H), roughness: 0.5 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.012; top.receiveShadow = true; d.add(top); const p = new Pot(); p.add(new T.TorusGeometry(R, 0.05, 8, 60).toNonIndexed(), C.cobre, METAL, 0, 0.01, 0, Math.PI / 2, 0, 0, 1, 1, 0.8); for (let i = 0; i < 16; i++) p.ball(0.035, C.laton, METAL, Math.cos(i * 0.3927) * (R - 0.14), 0.015, Math.sin(i * 0.3927) * (R - 0.14), 1, 0.6); for (const s of K.st) if (s.disc) piece(p, H, s, s.x - K.disc.x, s.y - K.disc.y); d.add(p.mesh()); g.add(d); }
    // Mesas voladoras
    this.fly = K.st.filter(s => s.fly).map(s => { const t = new T.Group(), p = new Pot(); p.box(1.02, 0.12, 1.02, C.leche, GL, 0, 0.82, 0, 0.05); p.box(0.9, 0.08, 0.9, C.cobre, METAL, 0, 0.73, 0, 0.03); p.box(0.62, 0.02, 0.62, H.cab2, GL, 0, 0.882, 0, 0.01); p.ball(0.2, C.madera2, SEMI, 0, 0.62, 0, 1.4, 0.55); p.ball(0.07, C.laton, METAL, 0, 0.47, 0); t.add(p.mesh()); const wings = [-1, 1].map(k => { const q = new Pot(); for (let i = 0; i < 4; i++) q.ball(0.3 - i * 0.04, i % 2 ? '#fffdf5' : C.leche, MATE, k * (0.22 + i * 0.14), 0.02 * i, -0.05 + i * 0.09, 1.1, 0.16, 0.42, 0, k * 0.35); const m = q.mesh(); m.position.set(k * 0.48, 0.74, 0); t.add(m); return m; }); g.add(t); return { s, t, wings }; });
    this.dragon = null; const D = K.st.find(s => s.c === 'D'); if (D) this.dragon = new Dragon(g, D.x, D.y);
    this.guests = K.st.filter(s => s.c === 's' || s.c === 'S').map((s, i) => { const m = guest(i + K.id); m.position.set(s.x, 0.62, s.y - 1.08); g.add(m); return { m, s: s.i, hop: 0 }; });
    // Lo que cambia encima de cada pieza
    this.tops = K.st.map(s => { if (s.c === 'd') return null; const e = { c: s.c, m: itemMesh(), code: null, pop: 1, v: 0 }; e.m.userData.keep = true; g.add(e.m); if (s.c === 'o') { e.l = new T.Mesh(LG, LIQ()); e.l.rotation.x = -Math.PI / 2; e.l.userData.keep = true; g.add(e.l); e.liq = null; e.k = 1; } if (s.c === 'f') { const wm = new T.Mesh(WG, new T.MeshStandardMaterial({ color: '#8ecbd0', roughness: 0.06 })); wm.rotation.x = -Math.PI / 2; wm.position.set(s.x, 0.815, s.y); wm.userData.keep = true; g.add(wm); } return e; });
    this.duel = duel;
  }
  walls(o, K, H, r) {
    const { w, h } = K, X0 = -0.5, X1 = w - 0.5, Z0 = -0.5, Z1 = h - 0.5, TH = 0.22, HT = 2.75;
    // Tramos de muro con huecos: along = 'x' (fondo) o 'z' (izquierda)
    const wall = (along, len, holes) => { const put = (a, b, y0, y1, color, fin = MATE, t = TH, off = 0) => { if (b - a < 0.01 || y1 - y0 < 0.01) return; const c = (a + b) / 2 - 0.5, y = (y0 + y1) / 2; along === 'x' ? o.box(b - a, y1 - y0, t, color, fin, c, y, Z0 - TH / 2 + off, 0.01) : o.box(t, y1 - y0, b - a, color, fin, X0 - TH / 2 + off, y, c, 0.01); };
      let at = 0; for (const q of [...holes, null]) { const end = q ? q.a : len; put(at, end, -0.1, HT, H.wall); if (q) { put(q.a, q.b, -0.1, q.y0, H.wall); put(q.a, q.b, q.y1, HT, H.wall); at = q.b; } } // zócalo de azulejo
      for (let i = 0; i < len * 3; i++) for (let j = 0; j < 2; j++) { const a = i / 3, y = 0.92 + j * 0.3; if (holes.some(q => a + 0.33 > q.a && a < q.b && y + 0.28 > q.y0)) continue; const c = a + 1 / 6 - 0.5; const color = (i + j) % 2 ? H.tile : C.leche; along === 'x' ? o.box(0.315, 0.285, 0.04, color, GL, c, y + 0.14, Z0 + 0.015, 0.02) : o.box(0.04, 0.285, 0.315, color, GL, X0 + 0.015, y + 0.14, c, 0.02); }
      put(0, len, HT, HT + 0.16, C.madera2, SEMI, TH + 0.14); };
    const cut = K.map[0].indexOf(' '), hatch = K.st.filter(s => 'sS'.includes(s.c)).map(s => ({ a: s.x + 0.04, b: s.x + 0.96, y0: 0.86, y1: 2.05 }));
    if (cut >= 0) { const e = K.map[0].lastIndexOf(' ') + 1; hatch.push({ a: cut + 0.15, b: e - 0.15, y0: -0.1, y1: 2.1 }); } hatch.sort((a, b) => a.a - b.a); wall('x', w, hatch);
    const wins = [{ a: 1.2, b: 3.0, y0: 1.18, y1: 2.35 }, { a: h - 3.4, b: h - 1.6, y0: 1.18, y1: 2.35 }]; wall('z', h, wins);
    for (const q of wins) { const c = (q.a + q.b) / 2 - 0.5, W = q.b - q.a; for (const y of [q.y0, q.y1]) o.box(0.34, 0.09, W + 0.2, C.madera, SEMI, X0 - 0.08, y, c, 0.02); for (const z of [q.a, q.b]) o.box(0.3, q.y1 - q.y0, 0.09, C.madera, SEMI, X0 - 0.08, (q.y0 + q.y1) / 2, z - 0.5, 0.02); o.box(0.07, q.y1 - q.y0, 0.06, C.madera, SEMI, X0 - 0.1, (q.y0 + q.y1) / 2, c, 0.015); o.box(0.07, 0.06, W, C.madera, SEMI, X0 - 0.1, (q.y0 + q.y1) / 2 + 0.1, c, 0.015); for (const k of [-0.5, 0.5]) { o.spin([[0, 0], [0.07, 0], [0.11, 0.16], [0, 0.14]], C.barro, SEMI, X0 + 0.02, q.y0 + 0.04, c + k * W * 0.6); for (let i = 0; i < 5; i++) o.ball(0.07, [C.hoja, C.hoja3][i % 2], MATE, X0 + 0.02 + (r() - 0.5) * 0.12, q.y0 + 0.25 + r() * 0.1, c + k * W * 0.6 + (r() - 0.5) * 0.12); } }
    o.box(0.34, HT + 0.4, 0.34, C.madera3, SEMI, X0 - 0.06, HT / 2 + 0.05, Z0 - 0.06, 0.04); // poste de la esquina
    // Barra de cobre en el fondo con sartenes, cazos y manojos de hierbas
    const free = []; for (let x = 0; x < w; x++) if (!hatch.some(q => x + 0.98 > q.a - 0.12 && x < q.b + 0.1) && !(K.st.some(s => s.c === 'd' && s.x === x))) free.push(x);
    for (const x of free) { o.cyl(0.022, 0.022, 1, C.cobre, METAL, x, 2.42, Z0 + 0.14, 0, 0, Math.PI / 2, 8); const k = Math.floor(r() * 4), z = Z0 + 0.14; if (k === 0) { o.cyl(0.24, 0.2, 0.08, C.cobre, METAL, x, 1.88, z, Math.PI / 2, 0, 0, 20); o.box(0.05, 0.34, 0.025, C.cobre2, METAL, x, 2.24, z, 0.01); } else if (k === 1) { for (const d of [-0.22, 0.2]) herb(o, x + d, 2.4, z, r); } else if (k === 2) { o.ball(0.13, C.cobre, METAL, x - 0.2, 1.98, z, 1, 1, 0.6); o.box(0.035, 0.36, 0.02, C.cobre2, METAL, x - 0.2, 2.25, z, 0.008); herb(o, x + 0.2, 2.4, z, r); } else { for (let i = 0; i < 5; i++) o.ball(0.075, i % 2 ? '#efe4cf' : '#e3cda6', SEMI, x + (i % 2 ? 0.06 : -0.06), 2.3 - i * 0.11, z, 1, 0.95); o.cyl(0.17, 0.14, 0.07, C.cobre2, METAL, x + 0.3, 2.06, z, Math.PI / 2, 0, 0, 18); o.box(0.04, 0.26, 0.02, C.cobre, METAL, x + 0.3, 2.31, z, 0.008); } }
    // Repisa con loza entre las dos ventanas
    const m = (wins[0].b + wins[1].a) / 2 - 0.5, L = wins[1].a - wins[0].b - 0.3; if (L > 0.5) { o.box(0.26, 0.06, L, C.madera, SEMI, X0 + 0.13, 1.72, m, 0.02); for (let i = 0; i < Math.floor(L / 0.3); i++) { const z = m - L / 2 + 0.2 + i * 0.3, c = [C.leche, H.tile, C.sol, C.barro][(r() * 4) | 0]; i % 2 ? o.spin([[0, 0], [0.07, 0], [0.1, 0.1], [0.06, 0.2], [0.075, 0.25], [0, 0.23]], c, GL, X0 + 0.14, 1.75, z) : o.cyl(0.13, 0.13, 0.025, c, GL, X0 + 0.07, 1.89, z, 0, 0, Math.PI / 2 - 0.2, 18); } }
  }
  floorTex(K, H, r) {
    const S = 96; return canvasTex(K.w * S, K.h * S, (c, W, HH) => {
      for (let y = 0; y < K.h; y++) for (let x = 0; x < K.w; x++) for (const [a, b] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) { c.fillStyle = H.floor[(r() * 4) | 0]; c.fillRect((x + a) * S, (y + b) * S, S / 2, S / 2); c.fillStyle = 'rgba(255,240,215,.10)'; c.fillRect((x + a) * S + 3, (y + b) * S + 3, S / 2 - 6, 4); }
      c.strokeStyle = 'rgba(245,232,205,.5)'; c.lineWidth = 2.6; for (let x = 0; x <= K.w * 2; x++) { c.beginPath(); c.moveTo(x * S / 2, 0); c.lineTo(x * S / 2, HH); c.stroke(); } for (let y = 0; y <= K.h * 2; y++) { c.beginPath(); c.moveTo(0, y * S / 2); c.lineTo(W, y * S / 2); c.stroke(); }
      for (let y = 0; y <= K.h; y++) for (let x = 0; x <= K.w; x++) { const px = x * S, py = y * S, q = 15; c.save(); c.translate(px, py); c.rotate(Math.PI / 4); c.fillStyle = H.dot[0]; c.fillRect(-q, -q, q * 2, q * 2); c.strokeStyle = 'rgba(120,80,50,.45)'; c.lineWidth = 2; c.strokeRect(-q, -q, q * 2, q * 2); c.rotate(-Math.PI / 4); c.fillStyle = H.dot[1]; for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2); c.beginPath(); c.ellipse(0, -8, 3.6, 7, 0, 0, 7); c.fill(); c.restore(); } c.fillStyle = '#e8b13a'; c.beginPath(); c.arc(0, 0, 3.4, 0, 7); c.fill(); c.restore(); }
      // sombra de contacto alrededor de los muebles
      c.filter = 'blur(13px)'; c.fillStyle = 'rgba(70,35,20,.62)'; for (const s of K.st) if (!s.disc && !s.fly) c.fillRect(s.x * S - 7, s.y * S - 7, S + 14, S + 14); c.fillStyle = 'rgba(70,35,20,.4)'; c.fillRect(-20, -20, W + 40, 34); c.fillRect(-20, -20, 34, HH + 40); c.filter = 'none';
    });
  }
  wheelTex(H) { return canvasTex(768, 768, (c, W) => { const m = W / 2; c.fillStyle = '#c99a63'; c.fillRect(0, 0, W, W); for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? 'rgba(125,82,48,.16)' : 'rgba(255,235,200,.12)'; c.beginPath(); c.moveTo(m, m); c.arc(m, m, m, i * Math.PI / 12, (i + 1) * Math.PI / 12); c.fill(); } for (const [r, w, s] of [[0.96, 20, H.cab2], [0.88, 5, '#fbf4e4'], [0.62, 4, 'rgba(125,82,48,.5)'], [0.34, 10, H.cab2]]) { c.beginPath(); c.arc(m, m, m * r, 0, 7); c.lineWidth = w; c.strokeStyle = s; c.stroke(); } for (let i = 0; i < 4; i++) { c.save(); c.translate(m, m); c.rotate(i * Math.PI / 2 + 0.4); c.beginPath(); c.arc(0, 0, m * 0.75, 0, 0.75); c.lineWidth = 13; c.lineCap = 'round'; c.strokeStyle = 'rgba(251,244,228,.85)'; c.stroke(); const a = 0.75, x = Math.cos(a) * m * 0.75, y = Math.sin(a) * m * 0.75; c.translate(x, y); c.rotate(a + Math.PI / 2); c.beginPath(); c.moveTo(24, 0); c.lineTo(-8, -20); c.lineTo(-8, 20); c.fillStyle = 'rgba(251,244,228,.9)'; c.fill(); c.restore(); } }); }
  pop(i, v = 5) { const e = this.tops[i]; if (e) e.v += v; }
  cheer(i) { const g = this.guests.find(q => q.s === i); if (g) g.hop = 1; }
  // Posición en el mundo de la cima de una pieza
  spot(i, t, y = 0) { const s = this.K.st[i], b = where(this.K, s, t, this.b); return [b.x, topY(s.c) + y + (s.fly ? Math.sin(t * 2.4 + s.i) * 0.04 : 0), b.y]; }
  update(w, dt, t) { // w: copia de la partida; t: reloj de adorno
    const K = this.K, wt = w.t; if (this.disc) this.disc.rotation.y = -discAngle(K, wt);
    for (const f of this.fly) { const b = where(K, f.s, wt, this.b); f.t.position.set(b.x, Math.sin(wt * 2.4 + f.s.i) * 0.04, b.y); f.wings.forEach((g, i) => (g.rotation.z = (i ? 1 : -1) * (0.25 + Math.sin(t * 11) * 0.42))); }
    let nf = 0; const M = this.m;
    for (const s of K.st) {
      const e = this.tops[s.i], st = w.st[s.i]; if (!e) { continue; } const b = where(K, s, wt, this.b), y = topY(s.c) + (s.fly ? Math.sin(wt * 2.4 + s.i) * 0.04 : 0);
      let code = s.c === 'r' || s.c === 'f' ? (st.n > 0 ? 'd' + Math.min(4, st.n) : null) : s.c === 'p' ? (st.n ? 'p' + (st.n < 0 ? 5 : Math.min(6, st.n)) : null) : st.item;
      if (code !== e.code) { if (code && !(e.code && code[0] === 'p')) { e.pop = 0.6; } e.code = code; e.m.visible = !!code; if (code) e.m.geometry = code[0] === 'p' ? stack(+code[1]) : itemGeo(code); }
      for (let k = Math.ceil(dt * 90), h = dt / k; k--;) { e.v += ((1 - e.pop) * 300 - e.v * 15) * h; e.pop += e.v * h; } e.pop = Math.max(0.3, Math.min(1.7, e.pop));
      if (code) { const wob = isIng(code) && stateOf(code) === 0 && s.c !== 'k' && s.c !== 'D' ? Math.sin(t * 13 + s.i) * 0.1 : 0; e.m.position.set(b.x, y - (s.c === 'f' ? 0.12 : 0), b.y + (s.c === 'D' ? 0.02 : 0)); e.m.rotation.set(0, -b.a + (s.c === 'w' ? 0.6 : 0.5), wob); e.m.scale.set(e.pop, 2 - e.pop > 0.3 ? 1 / e.pop : 0.6, e.pop); if (s.c === 'D') e.m.scale.multiplyScalar(0.95); }
      if (e.l) {
        const u = e.l.material.uniforms, n = total(st.liq), burnt = st.pr >= 2; if (st.liq + burnt !== e.liq) { const had = e.liq; u.uA.value.copy(u.uB.value); if (burnt) u.uB.value.set('#2a221d'); else if (n) u.uB.value.setRGB(...mix(st.liq), T.SRGBColorSpace); else u.uB.value.set('#9cd0c8'); if (had && n && !burnt) { const add = [0, 1, 2, 3].findIndex(i => +st.liq[i] > +had[i]); if (add >= 0) { u.uIn.value.setRGB(...mix('0000'.slice(0, add) + '1' + '0000'.slice(add + 1)), T.SRGBColorSpace); e.k = 0; } else e.k = 0.6; } else e.k = 0; e.liq = st.liq + burnt; }
        e.k = Math.min(1, e.k + dt * 0.75); u.uK.value = e.k; u.uT.value = t; const hot = n === 3 && !burnt ? 1 : n ? 0.35 : 0; u.uHot.value += (hot - u.uHot.value) * Math.min(1, dt * 3); e.l.position.set(b.x, 0.86 + n * 0.035 + Math.max(0, Math.sin(t * 3)) * 0.004, b.y);
        if (n && !burnt && Math.random() < dt * (hot === 1 ? (st.pr > 1.5 ? 26 : 12) : 2)) { const a = Math.random() * 6.28, d = Math.random() * 0.27; this.fx.bubble(b.x + Math.cos(a) * d, 0.95 + n * 0.035, b.y + Math.sin(a) * d, u.uB.value); }
        if (hot === 1 && Math.random() < dt * (st.pr >= 1 ? 5 : 2.5)) this.fx.steam(b.x, 1.15, b.y, st.pr > 1.5 ? 0.55 : 1); if (burnt && !st.fire && Math.random() < dt * 5) this.fx.steam(b.x, 1.1, b.y, 0.3);
      }
      if (st.fire > 0) { for (let i = 0; i < 6 && nf < 90; i++) { const a = i * 1.047 + s.i, d = i ? 0.27 : 0, k = (0.6 + 0.75 * st.fire) * (1 + Math.sin(t * (9 + i) + i * 2) * 0.22) * (i ? 0.85 : 1.25); this.q.setFromAxisAngle(this.v.set(Math.sin(i), 0, Math.cos(i)), Math.sin(t * 5 + i) * 0.12); this.s.set(k * 0.85, k * 1.35, k * 0.85); const px = b.x + Math.cos(a) * d, pz = b.y + Math.sin(a) * d, py = s.c === 'o' ? 0.85 : 0.8; this.flames[0].setMatrixAt(nf, M.compose(this.v.set(px, py, pz), this.q, this.s)); this.s.multiplyScalar(0.58); this.flames[1].setMatrixAt(nf, M.compose(this.v.set(px + 0.08, py + 0.01, pz + 0.08), this.q, this.s)); nf++; } if (Math.random() < dt * 7) this.fx.steam(b.x, 1.5, b.y, 0.25); if (Math.random() < dt * 9) this.fx.spark(b.x, 1.2, b.y); }
    }
    for (const f of this.flames) { f.count = nf; f.instanceMatrix.needsUpdate = true; }
    if (this.dragon) { const D = w.st.find(s => s.c === 'D'); this.dragon.update(D, dt, t); if (D.n > 0.6 && Math.random() < dt * D.n * 5) { for (const k of [-1, 1]) this.fx.steam(K.st[D.i].x + k * 0.17, 1.35, K.st[D.i].y + 0.5, 0.45); } }
    for (const g of this.guests) { g.hop = Math.max(0, g.hop - dt * 0.8); g.m.position.y = 0.62 + Math.sin(t * 1.6 + g.s) * 0.03 + Math.abs(Math.sin(g.hop * 12)) * 0.3 * g.hop; g.m.rotation.y = Math.sin(t * 0.7 + g.s) * 0.25; }
    let i = 0; for (const l of w.loose.values()) { const m = this.looseM[i++]; if (!m) break; m.visible = true; const live = l.alive || (isIng(l.item) && l.item[2] === '0' && l.item[1] !== '3' && l.item[1] !== '5' && !l.fly), key = l.item + live; if (m.userData.k !== key) { m.userData.k = key; m.geometry = itemGeo(l.item, live); } const vx = l.x - (l.px ?? l.x), vy = l.y - (l.py ?? l.y), sp = Math.hypot(vx, vy) / Math.max(dt, 0.004); l.px = l.x; l.py = l.y; if (sp > 0.3) l.a = Math.atan2(vx, vy); const hop = live && !l.fly && sp > 0.2 ? Math.abs(Math.sin(t * 13 + l.id)) : 0; m.position.set(l.x, l.z + hop * 0.13, l.y); m.rotation.set(l.fly ? t * 9 : 0, l.a || 0, hop ? Math.sin(t * 13 + l.id) * 0.16 : 0); m.scale.setScalar(1.12); } for (; i < this.looseM.length; i++) this.looseM[i].visible = false;
    if (this.stream) this.stream.material.color.setHSL(0.515, 0.38, 0.44 + Math.sin(t * 1.5) * 0.015);
  }
}
const BOX = new T.BoxGeometry(1, 1, 1).toNonIndexed(), stacks = [];
function stack(n) { if (!stacks[n]) { const o = new Pot(); for (let i = 0; i < n; i++) o.spin(BOWLP, (x, y) => (y > 0.18 ? C.cobre2 : y < 0.045 ? C.barro : C.leche), GL, 0, i * 0.085, 0, 0, i, 0); stacks[n] = o.geo(); } return stacks[n]; }
function herb(o, x, y, z, r) { o.cyl(0.02, 0.03, 0.12, C.madera, MATE, x, y - 0.06, z, 0, 0, 0, 6); const c = [C.hoja, C.hoja3, '#8f86c9', C.hoja2][(r() * 4) | 0]; for (let i = 0; i < 9; i++) o.ball(0.06, i % 3 ? c : C.hoja2, MATE, x + (r() - 0.5) * 0.18, y - 0.2 - r() * 0.26, z + (r() - 0.5) * 0.12, 0.7, 1.5, 0.7, (r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7); }
