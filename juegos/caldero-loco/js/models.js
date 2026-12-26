// Modelos: ingredientes, cuencos, cocineros de barro, el dragón y la clientela.
import * as T from 'three';
import { Pot, C, TEAM, GL, MATE, SEMI, METAL, LUZ, CLAY, make, rand } from './kit.js';
import { isIng, isBowl, isDirty, ingOf, stateOf, liqOf, solidsOf, pour, mix, css } from './items.js';

export const LOOKS = [
  { name: 'Tetera', color: '#d5502f', dark: '#a93a20', prof: [[0.0, 0.05], [0.2, 0.05], [0.3, 0.13], [0.365, 0.3], [0.34, 0.45], [0.25, 0.56], [0.17, 0.6], [0, 0.61]], face: [0.38, 0.325], top: 0.6 },
  { name: 'Jarra', color: '#2f6fb3', dark: '#1f4f88', prof: [[0, 0.05], [0.21, 0.05], [0.3, 0.14], [0.32, 0.32], [0.25, 0.5], [0.22, 0.6], [0.27, 0.7], [0.22, 0.7], [0, 0.66]], face: [0.38, 0.28], top: 0.67 },
  { name: 'Azucarero', color: '#eab02c', dark: '#bf831a', prof: [[0, 0.05], [0.22, 0.05], [0.35, 0.14], [0.395, 0.3], [0.35, 0.43], [0.25, 0.5], [0, 0.52]], face: [0.32, 0.375], top: 0.5 },
  { name: 'Pimentero', color: '#5f9e4c', dark: '#3f7433', prof: [[0, 0.05], [0.29, 0.05], [0.31, 0.14], [0.23, 0.3], [0.27, 0.46], [0.29, 0.56], [0.24, 0.66], [0, 0.72]], face: [0.48, 0.25], top: 0.69 },
  { name: 'Mortero', color: '#e58f86', dark: '#bb5f5a', prof: [[0, 0.05], [0.24, 0.05], [0.24, 0.12], [0.29, 0.22], [0.35, 0.46], [0.385, 0.58], [0.34, 0.6], [0, 0.55]], face: [0.38, 0.315], top: 0.56 },
  { name: 'Lechera', color: '#f0e7d2', dark: '#8fa9b8', prof: [[0, 0.05], [0.31, 0.05], [0.355, 0.13], [0.35, 0.36], [0.24, 0.52], [0.2, 0.6], [0.24, 0.68], [0.19, 0.68], [0, 0.64]], face: [0.32, 0.335], top: 0.65 },
];

const eyes = (o, y, z, g = 0.075, s = 0.05) => { for (const k of [-1, 1]) { o.ball(s, C.tinta, GL, k * g, y, z, 0.85, 1.15, 0.5); o.ball(s * 0.36, '#ffffff', LUZ, k * g + s * 0.28, y + s * 0.42, z + s * 0.45); } };
const leafG = (() => { const g = new T.SphereGeometry(1, 8, 8).toNonIndexed(); return g; })();
const leaf = (o, color, x, y, z, rx, ry, rz, s = 0.1) => o.add(leafG, color, SEMI, x, y, z, rx, ry, rz, s * 0.55, s * 0.14, s);
const RAWG = [
  o => { o.spin([[0, 0], [0.1, 0], [0.12, 0.06], [0.085, 0.2], [0, 0.2]], C.leche, SEMI, 0, 0, 0); o.spin([[0, 0.15], [0.14, 0.15], [0.235, 0.17], [0.245, 0.22], [0.2, 0.33], [0.1, 0.4], [0, 0.415]], C.tomate, GL, 0, 0, 0); for (const [a, h, r] of [[0.4, 0.31, 0.05], [2.2, 0.3, 0.045], [4.1, 0.31, 0.05], [5.3, 0.24, 0.035], [1.3, 0.23, 0.035], [3.2, 0.23, 0.035]]) { const d = h > 0.28 ? 0.17 : 0.23; o.ball(r, '#fff3df', SEMI, Math.cos(a) * d, h, Math.sin(a) * d, 1, 0.55); } o.ball(0.05, '#fff3df', SEMI, 0, 0.41, 0, 1, 0.45); eyes(o, 0.1, 0.105, 0.045, 0.026); },
  o => { o.ball(0.19, C.sol, GL, 0, 0.19, 0, 1.12, 0.98, 0.98); o.ball(0.06, C.sol, GL, 0.22, 0.19, 0, 1, 0.8); o.ball(0.06, C.sol, GL, -0.22, 0.19, 0, 1, 0.8); leaf(o, C.hoja, 0.03, 0.4, 0.02, 0.3, 0.8, 0.3, 0.13); o.cyl(0.015, 0.02, 0.06, C.madera3, MATE, 0, 0.39, 0); eyes(o, 0.21, 0.175, 0.06, 0.034); },
  o => { o.ball(0.19, C.baya, GL, 0, 0.185, 0, 1, 0.95); for (let i = 0; i < 5; i++) { const a = i * 1.257; o.add(CONE, '#1e3f86', SEMI, Math.cos(a) * 0.065, 0.375, Math.sin(a) * 0.065, Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7, 0.035, 0.07, 0.035); } eyes(o, 0.2, 0.17, 0.062, 0.036); },
  o => { o.spin([[0, 0], [0.12, 0.02], [0.185, 0.1], [0.18, 0.19], [0.1, 0.31], [0.035, 0.42], [0, 0.47]], '#f8f4e6', [0.15, 0, 0.32], 0, 0, 0); o.ball(0.05, '#d5deea', GL, 0.06, 0.14, 0.15, 1, 1, 0.4); },
  o => { for (let i = 0; i < 7; i++) { const a = i * 0.9, t = 0.35 + (i % 3) * 0.16; leaf(o, [C.hoja, C.hoja3, C.hoja2][i % 3], Math.sin(a) * 0.09, 0.16 + (i % 2) * 0.04, Math.cos(a) * 0.09, -1.2 + t, a, 0, 0.2); } leaf(o, C.hoja3, 0, 0.23, 0, -1.4, 0.4, 0, 0.19); o.cyl(0.05, 0.035, 0.08, '#dfeebc', SEMI, 0, 0.04, 0); },
  o => { o.ball(0.2, C.masa, SEMI, 0, 0.14, 0, 1.15, 0.72, 0.95); o.ball(0.05, C.leche, MATE, 0.06, 0.27, 0.02, 1.6, 0.3); },
];
const CONE = new T.ConeGeometry(1, 1.6, 6).toNonIndexed(), CUTC = [C.tomate, C.sol, C.baya, C.luna, C.hoja3, C.masa];
const RAWCUT = [['#fff3df', C.tomate], ['#fff0b0', C.sol], [], [], [C.hoja, C.hoja3]];
function pile(o, k) { const r = rand(k * 97 + 11), l = RAWCUT[k] || []; for (let i = 0; i < 9; i++) { const a = i * 2.4, d = i < 6 ? 0.13 : 0.05, y = i < 6 ? 0.045 : 0.115; if (k === 4) leaf(o, l[i % 2], Math.cos(a) * d, y + 0.01, Math.sin(a) * d, r() - 0.5, r() * 6, r() - 0.5, 0.11); else o.box(0.12, 0.08, 0.1, l[i % 3 === 0 ? 0 : 1] || CUTC[k], GL, Math.cos(a) * d, y, Math.sin(a) * d, 0.025, 0, r() * 6, (r() - 0.5) * 0.5); } }
export function slice(o, x, y, z, ry, s = 1) { o.ball(0.1 * s, C.pan, SEMI, x, y, z, 1.15, 1, 0.42, 0.35, ry); o.ball(0.08 * s, '#f7dfae', MATE, x, y + 0.003, z + 0.02, 1.1, 1, 0.35, 0.35, ry); }
export const BOWLP = [[0, 0.02], [0.09, 0.02], [0.1, 0], [0.12, 0.03], [0.21, 0.1], [0.255, 0.19], [0.262, 0.2], [0.24, 0.2], [0.2, 0.12], [0.1, 0.05], [0, 0.045]];
function bowl(o, dirt) { o.spin(BOWLP, (x, y) => (y > 0.18 ? C.cobre2 : y < 0.045 ? C.barro : dirt ? '#d9c8a2' : C.leche), GL, 0, 0, 0); if (dirt) { o.ball(0.08, '#8a6a42', SEMI, 0.05, 0.07, 0.02, 1.4, 0.3); o.ball(0.03, '#8a6a42', SEMI, 0.2, 0.17, 0.12); o.ball(0.026, '#8a6a42', SEMI, -0.23, 0.15, 0.06); } }
function filled(o, code) {
  bowl(o); if (pour(code)) o.cyl(0.225, 0.2, 0.03, css(mix(liqOf(code))), [0.12, 0, 0.12], 0, 0.158, 0, 0, 0, 0, 20);
  const s = solidsOf(code), low = pour(code) ? 0.19 : 0.12; if (s.includes('4')) for (let i = 0; i < 5; i++) leaf(o, i % 2 ? C.hoja3 : C.hoja, -0.09 + Math.cos(i * 1.4) * 0.075, low + 0.04 + (i % 2) * 0.03, -0.03 + Math.sin(i * 1.4) * 0.07, -0.7 + (i % 3) * 0.3, i * 1.3, 0, 0.13); if (s.includes('5')) { slice(o, 0.11, low + 0.09, -0.05, -0.5); slice(o, 0.13, low + 0.07, 0.05, -0.2, 0.9); }
}
function can(o) { o.cyl(0.16, 0.18, 0.26, C.cobre, METAL, 0, 0.13, 0, 0, 0, 0, 18); o.ring(0.165, 0.014, C.laton, METAL, 0, 0.25, 0); o.ring(0.18, 0.012, C.laton, METAL, 0, 0.03, 0); o.cyl(0.022, 0.035, 0.34, C.cobre, METAL, 0, 0.2, 0.26, 0.95); o.cyl(0.07, 0.03, 0.05, C.laton, METAL, 0, 0.31, 0.41, 0.95); o.ring(0.12, 0.018, C.cobre2, METAL, 0, 0.22, -0.18, 0, Math.PI / 2, 0); }
export function build(o, code, alive) {
  if (code === 'w') return can(o);
  if (isDirty(code)) { const n = Math.min(4, +code[1]); for (let i = 0; i < n; i++) { const b = o.base.clone(); o.base.multiply(new T.Matrix4().makeTranslation((i % 2) * 0.02, i * 0.1, 0)); bowl(o, true); o.base.copy(b); } return; }
  if (isBowl(code)) return filled(o, code); const k = ingOf(code), s = stateOf(code);
  if (s === 1) return pile(o, k); if (s === 2) { o.ball(0.22, C.pan, SEMI, 0, 0.13, 0, 1.15, 0.72, 0.8); for (const x of [-0.12, 0, 0.12]) o.ball(0.03, '#f8dfa8', MATE, x, 0.27 - Math.abs(x) * 0.22, 0, 0.7, 0.6, 2.7, 0, 0.4); return; }
  if (s === 3) { for (const [x, y, z, r] of [[0, 0.1, 0, 0.13], [0.1, 0.07, 0.06, 0.08], [-0.1, 0.07, 0.03, 0.09], [0.02, 0.07, -0.11, 0.08]]) o.ball(r, C.carbon, MATE, x, y, z, 1, 0.85); return; }
  if (alive) { for (const x of [-0.07, 0.07]) { o.cyl(0.018, 0.018, 0.12, C.tinta, MATE, x, 0.05, 0); o.ball(0.04, C.tinta, SEMI, x, 0.015, 0.025, 0.9, 0.6, 1.3); } const b = o.base.clone(); o.base.multiply(new T.Matrix4().makeTranslation(0, 0.09, 0)); RAWG[k](o); o.base.copy(b); return; }
  RAWG[k](o);
}
const geos = new Map();
export function itemGeo(code, alive = false) { const key = code + (alive ? '!' : ''); let g = geos.get(key); if (!g) { const o = new Pot(); build(o, code, alive); geos.set(key, (g = o.geo())); if (geos.size > 260) { const [k, old] = geos.entries().next().value; old.dispose(); geos.delete(k); } } return g; }
export function itemMesh() { const m = new T.Mesh(EMPTYG, CLAY); m.castShadow = true; m.receiveShadow = true; m.visible = false; return m; }
const EMPTYG = new T.BufferGeometry();

// ---------- Cocineros: cacharros de barro esmaltado con gorro ----------
const parts = LOOKS.map(() => null);
function shell(k) {
  if (parts[k]) return parts[k]; const L = LOOKS[k], o = new Pot(), wavy = (x, z) => 0.2 + 0.035 * Math.sin(Math.atan2(z, x) * 5) + 0.02 * Math.sin(Math.atan2(z, x) * 9 + 1);
  const P = []; for (let i = 0; i < L.prof.length - 1; i++) for (let j = 0; j < 4; j++) { const [a, b] = [L.prof[i], L.prof[i + 1]], u = j / 4, p0 = L.prof[Math.max(0, i - 1)], p3 = L.prof[Math.min(L.prof.length - 1, i + 2)], cr = m => 0.5 * (2 * a[m] + (b[m] - p0[m]) * u + (2 * p0[m] - 5 * a[m] + 4 * b[m] - p3[m]) * u * u + (3 * a[m] - p0[m] - 3 * b[m] + p3[m]) * u * u * u); P.push([Math.max(0, cr(0)), cr(1)]); } P.push(L.prof.at(-1));
  o.spin(P, (x, y, z) => (y > wavy(x, z) ? L.color : C.barro), GL, 0, 0, 0, 0, 0, 0, 1, 40);
  if (k === 0) { o.cyl(0.045, 0.075, 0.24, L.color, GL, 0.4, 0.38, 0, 0, 0, -0.75); o.ring(0.05, 0.016, L.dark, GL, 0.485, 0.46, 0, 0.8, 0, 0.6); o.ring(0.13, 0.03, L.color, GL, -0.36, 0.34, 0, 0, 0, 1.4, 3.6); }
  if (k === 1) { o.ring(0.16, 0.033, L.color, GL, 0, 0.42, -0.27, 0, Math.PI / 2, 0); o.ball(0.08, L.color, GL, 0, 0.68, 0.24, 0.9, 0.5, 1.1); for (let i = 0; i < 12; i++) o.ball(0.022, C.leche, GL, Math.cos(i * 0.5236) * 0.225, 0.58, Math.sin(i * 0.5236) * 0.225); }
  if (k === 2) { for (const s of [-1, 1]) o.ring(0.1, 0.03, L.color, GL, s * 0.38, 0.32, 0, 0, 0, s > 0 ? -1.6 : 1.6, 3.3); o.ring(0.345, 0.016, C.leche, GL, 0, 0.435, 0); }
  if (k === 3) { o.ring(0.235, 0.024, C.laton, METAL, 0, 0.3, 0); }
  if (k === 4) { o.ring(0.365, 0.03, L.dark, GL, 0, 0.585, 0); o.cyl(0.035, 0.05, 0.36, C.leche, GL, -0.24, 0.72, -0.12, 0.2, 0, 0.5); o.ball(0.055, C.leche, GL, -0.33, 0.88, -0.09); }
  if (k === 5) { for (const [a, y] of [[1.4, 0.2], [2.5, 0.36], [3.6, 0.24], [4.6, 0.38], [5.6, 0.22], [0.5, 0.4]]) o.ball(0.075, L.dark, GL, Math.cos(a) * 0.32, y, Math.sin(a) * 0.32, 1, 0.9, 1); o.ring(0.15, 0.03, L.color, GL, 0, 0.42, -0.27, 0, Math.PI / 2, 0); }
  const [fy, fz] = L.face; for (const s of [-1, 1]) o.ball(0.04, '#f0958a', SEMI, s * 0.17, fy - 0.075, fz - 0.035, 1.1, 0.7, 0.5, 0, s * 0.4);
  const face = new Pot(); for (const s of [-1, 1]) { face.ball(0.088, '#fffaf0', GL, s * 0.09, 0, 0, 0.9, 1.1, 0.6, 0, s * 0.22); face.ball(0.05, C.tinta, GL, s * 0.082, -0.004, 0.042, 0.9, 1.15, 0.5); face.ball(0.018, '#ffffff', LUZ, s * 0.082 + 0.018, 0.022, 0.066); }
  const hat = new Pot(); hat.cyl(0.17, 0.155, 0.13, '#fffaf0', MATE, 0, 0.05, 0, 0, 0, 0, 20); for (let i = 0; i < 6; i++) hat.ball(0.115, '#fffaf0', MATE, Math.cos(i * 1.047) * 0.12, 0.18, Math.sin(i * 1.047) * 0.12, 1, 0.95); hat.ball(0.14, '#fffdf6', MATE, 0, 0.24, 0, 1, 0.75);
  const hand = new Pot(); hand.ball(0.075, C.barro, GL, 0, 0, 0); hand.ball(0.035, C.barro, GL, 0.02, 0.045, 0.045); const foot = new Pot(); foot.ball(0.085, C.barro2, GL, 0, 0.035, 0.03, 0.95, 0.62, 1.35);
  const mouth = new Pot(); mouth.ball(0.03, '#5a2417', SEMI, 0, 0, 0, 1.2, 0.8, 0.5);
  return (parts[k] = { body: o.geo(), face: face.geo(), hat: hat.geo(), hand: hand.geo(), foot: foot.geo(), mouth: mouth.geo(), scarf: TEAM.map(c => { const s = new Pot(); s.ring(0.21, 0.045, c, MATE, 0, 0, 0); s.add(CONE, c, MATE, 0.05, -0.07, 0.2, 2.9, 0.3, 0.2, 0.06, 0.09, 0.025); return s.geo(); }) });
}
const mesh = (g, cast = true) => { const m = new T.Mesh(g, CLAY); m.castShadow = cast; m.receiveShadow = true; return m; };
export class Chef {
  constructor(scene, look, team) {
    const G = shell(look), L = LOOKS[look]; this.look = look; this.team = team; this.root = new T.Group(); this.tilt = new T.Group(); this.root.add(this.tilt); this.scene = scene;
    this.body = mesh(G.body); this.face = mesh(G.face, false); this.face.position.set(0, L.face[0], L.face[1]); this.mouth = mesh(G.mouth, false); this.mouth.position.set(0, L.face[0] - 0.115, L.face[1] + 0.012); this.hat = mesh(G.hat); this.hat.position.set(0, L.top, -0.02); this.hat.rotation.z = -0.12;
    this.tilt.add(this.body, this.face, this.mouth, this.hat); if (team !== null) { const s = mesh(G.scarf[team]); s.position.y = L.top - 0.06; s.scale.setScalar(look === 4 || look === 2 ? 1.25 : 1); this.tilt.add(s); }
    this.hands = [mesh(G.hand), mesh(G.hand)]; this.tilt.add(...this.hands); this.feet = [mesh(G.foot), mesh(G.foot)]; this.root.add(...this.feet); this.item = itemMesh(); this.tilt.add(this.item); this.code = null; this.itemS = 1; this.itemV = 0;
    this.walk = 0; this.sq = 0; this.sv = 0; this.a = 0; this.blink = 2; this.reach = 0; this.lean = 0; this.hatV = 0; this.hatA = 0; this.root.scale.setScalar(1.2); scene.add(this.root);
  }
  kick(v) { this.sv += v; } grab() { this.reach = 1; }
  hold(code) { if (code === this.code) return; this.code = code; this.item.visible = !!code; if (code) { this.item.geometry = itemGeo(code); this.itemS = 0.55; this.itemV = 0; } }
  // o: { x, y, fx, fy, speed, work, dash, party, sad, water }
  update(o, dt, t) {
    const want = Math.atan2(o.fx, o.fy); let d = ((want - this.a + Math.PI * 5) % (Math.PI * 2)) - Math.PI; this.a += d * Math.min(1, dt * 16); this.root.position.set(o.x, o.up || 0, o.y); this.root.rotation.y = this.a;
    const sp = Math.min(1.6, o.speed / 4); this.walk += dt * (6 + sp * 9) * (sp > 0.05 ? 1 : 0); const w = this.walk, on = Math.min(1, sp * 2.5);
    // Muelles en pasos cortos: con pocos fotogramas por segundo no deben dispararse
    for (let k = Math.ceil(dt * 90), h = dt / k; k--;) { this.sv += (-this.sq * 260 - this.sv * 15) * h; this.sq += this.sv * h; this.hatV += (-this.hatA * 120 - this.hatV * 7 + d * 30 + this.sv * 0.6) * h; this.hatA += this.hatV * h; this.itemV += ((1 - this.itemS) * 320 - this.itemV * 17) * h; this.itemS += this.itemV * h; } this.sq = Math.max(-0.32, Math.min(0.4, this.sq)); const br = Math.sin(t * 2.2 + this.look) * 0.012, party = o.party ? Math.abs(Math.sin(t * 7 + this.look)) : 0; const sy = 1 + this.sq + br + Math.abs(Math.sin(w)) * 0.05 * on;
    this.tilt.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); this.lean += ((o.dash ? 0.5 : sp * 0.13) - this.lean) * Math.min(1, dt * 12); this.tilt.rotation.set(this.lean + (o.work ? 0.12 + Math.sin(t * 31) * 0.05 : 0) + (o.sad ? 0.22 : 0), 0, Math.sin(w) * 0.09 * on + (party ? Math.sin(t * 7 + this.look) * 0.12 : 0)); this.tilt.position.y = 0.06 + Math.abs(Math.sin(w)) * 0.07 * on + party * 0.28;
    this.hatA = Math.max(-0.5, Math.min(0.5, this.hatA)); this.hat.rotation.z = -0.12 + this.hatA * 0.7; this.hat.rotation.x = -this.lean * 0.5;
    this.feet.forEach((f, i) => { const s = i ? 1 : -1, p = w + (i ? Math.PI : 0); f.position.set(s * 0.13, Math.max(0, Math.sin(p)) * 0.12 * on + party * 0.2, Math.cos(p) * 0.15 * on); });
    this.reach = Math.max(0, this.reach - dt * 5); const r = Math.sin(this.reach * Math.PI) * 0.16, L = LOOKS[this.look], R = L.face[1] + 0.06;
    this.hands.forEach((h, i) => { const s = i ? 1 : -1; if (this.code) h.position.set(s * 0.2, 0.4, R + 0.1 + r); else if (o.work === 'chop') h.position.set(s * 0.14, i ? 0.52 + Math.abs(Math.sin(t * 16)) * 0.22 : 0.5, R + 0.16); else if (o.work) h.position.set(s * 0.13 + Math.cos(t * 14 + i * 3) * 0.05, 0.46 + Math.sin(t * 14 + i * 3) * 0.06, R + 0.18); else if (party) h.position.set(s * 0.4, 0.62 + party * 0.2, 0.05); else h.position.set(s * (0.37 + this.lean * 0.05), 0.3 + Math.sin(w + (i ? 0 : 3)) * 0.05 * on, 0.04 + Math.sin(w + (i ? 0 : 3)) * 0.14 * on + r); });
    this.item.scale.setScalar(Math.max(0.4, Math.min(1.5, this.itemS))); this.item.position.set(0, 0.4 + (o.water ? 0.1 : 0), R + 0.19 + r); this.item.rotation.x = o.water ? 0.45 + Math.sin(t * 20) * 0.05 : 0;
    if ((this.blink -= dt) < -0.13) this.blink = 1.5 + Math.random() * 3; this.face.scale.y = this.blink < 0 ? 0.12 : o.sad ? 0.7 : 1 + party * 0.1; this.mouth.scale.setScalar(o.work || party || o.dash ? 1.6 : 1);
  }
  dispose() { this.scene.remove(this.root); }
}

// ---------- Don Brasas: el dragón que hace de horno ----------
const CAP = new T.SphereGeometry(1, 18, 9, 0, 6.2832, 0, Math.PI / 2).toNonIndexed(), DR = '#3f9482', DR2 = '#2c7264', PANZA = '#f0dcb0';
export class Dragon {
  constructor(parent, x, z) {
    this.g = new T.Group(); this.g.position.set(x, 0, z); parent.add(this.g); const b = new Pot(); // la boca queda en (0, 0, 0) mirando a +z; el cuerpo, detrás
    b.box(3.02, 0.5, 1.0, C.barro2, SEMI, 0, 0.25, -1, 0.08); b.box(3.06, 0.1, 1.04, C.barro, GL, 0, 0.52, -1, 0.04); b.box(0.98, 0.44, 0.98, C.barro2, SEMI, 0, 0.22, 0, 0.08); for (const s of [-1, 1]) b.box(0.96, 0.52, 0.96, C.barro2, SEMI, s, 0.26, 0, 0.08), b.box(1, 0.1, 1, C.barro, GL, s, 0.54, 0, 0.04);
    b.ball(0.95, DR, GL, 0, 0.95, -1, 1.28, 0.86, 0.6); for (const s of [-1, 1]) { b.ball(0.4, DR, GL, s * 0.98, 0.78, -0.62, 1, 0.85, 1.05); b.ball(0.24, DR, GL, s * 0.98, 0.66, 0, 0.95, 0.6, 1.5); for (let i = -1; i < 2; i++) b.add(CONE, C.leche, GL, s * 0.98 + i * 0.12, 0.62, 0.36, 1.5, 0, 0, 0.04, 0.09, 0.04); b.ball(0.5, DR2, SEMI, s * 0.95, 1.5, -1.15, 1.1, 0.75, 0.12, 0, 0, s * 0.6); }
    for (let i = 0; i < 5; i++) b.add(CONE, C.cobre, METAL, 0, 1.72 - i * i * 0.02, -0.75 - i * 0.18, -0.3 - i * 0.1, 0, 0, 0.09, 0.14, 0.05); for (const [x, y, z, r] of [[0.55, 1.62, -0.72, 0.13], [-0.5, 1.66, -0.7, 0.1], [0.86, 1.4, -0.6, 0.1], [-0.82, 1.42, -0.6, 0.14], [0.3, 1.42, -0.5, 0.08]]) b.ball(r, '#7cc0a4', GL, x, y, z, 1, 0.8, 0.45, -0.6); b.ball(0.3, DR, GL, 1.42, 0.68, -1.1, 0.9, 0.5, 1.3); b.ball(0.2, DR, GL, 1.36, 0.68, -0.72, 0.9, 0.5, 1.4, 0, -0.5); b.add(CONE, C.cobre, METAL, 1.2, 0.7, -0.48, 1.3, 0, 0.5, 0.13, 0.2, 0.06); this.body = b.mesh(); this.g.add(this.body);
    this.head = new T.Group(); this.head.position.set(0, 0.86, -0.4); this.g.add(this.head); const h = new Pot();
    h.ball(0.5, DR, GL, 0, 0.36, 0.05, 1.06, 0.7, 0.95); h.ball(0.4, DR, GL, 0, 0.27, 0.46, 1.08, 0.5, 0.9); for (const s of [-1, 1]) { h.ball(0.09, DR2, GL, s * 0.17, 0.42, 0.76, 1, 0.8, 1); h.ball(0.035, '#7a2d17', MATE, s * 0.17, 0.44, 0.835); h.cyl(0.02, 0.085, 0.42, C.cobre, METAL, s * 0.34, 0.86, -0.2, -0.5, 0, -s * 0.35); h.ball(0.2, DR2, SEMI, s * 0.62, 0.42, -0.12, 1.2, 0.6, 0.25, 0, s * 0.5, s * 0.35); for (let i = 0; i < 4; i++) h.add(CONE, C.leche, GL, s * (0.12 + i * 0.09), 0.08 + i * 0.012, 0.76 - i * i * 0.028, Math.PI, 0, 0, 0.035, 0.055, 0.035); }
    this.head.add(h.mesh()); this.lids = []; for (const s of [-1, 1]) { const e = new Pot(); e.ball(0.16, '#fff6df', GL, 0, 0, 0, 1, 1, 0.8); e.ball(0.08, '#c8541c', GL, -s * 0.015, -0.01, 0.09, 1, 1.1, 0.6); e.ball(0.045, C.tinta, GL, -s * 0.015, -0.01, 0.13, 0.7, 1.2, 0.5); e.ball(0.018, '#fff', LUZ, 0.02, 0.04, 0.155); const m = e.mesh(); m.position.set(s * 0.25, 0.63, 0.33); this.head.add(m); const l = new Pot(); l.add(CAP, DR2, GL, 0, 0, 0, 0, 0, 0, 0.184, 0.175, 0.165); const lm = l.mesh(); lm.position.copy(m.position); lm.position.z -= 0.012; this.lids.push(lm); this.head.add(lm); const w = new Pot(); w.box(0.3, 0.075, 0.1, DR2, GL, 0, 0, 0, 0.03); const bm = w.mesh(); bm.position.set(s * 0.25, 0.8, 0.42); bm.userData.s = s; this.lids.push(bm); this.head.add(bm); }
    this.jaw = new T.Group(); this.jaw.position.set(0, 0.62, -0.3); this.g.add(this.jaw); const j = new Pot(); j.ball(0.42, DR, GL, 0, -0.05, 0.4, 1.05, 0.42, 1.05); j.ball(0.38, '#8d2f1d', SEMI, 0, 0.045, 0.42, 1, 0.3, 0.98); j.ball(0.26, '#e0705c', GL, 0, 0.1, 0.46, 1, 0.26, 1.15); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) j.add(CONE, C.leche, GL, s * (0.2 + i * 0.08), 0.12, 0.76 - i * i * 0.045, 0, 0, 0, 0.035, 0.05, 0.035); this.jaw.add(j.mesh());
    this.glow = new T.Mesh(new T.SphereGeometry(0.3, 12, 8), new T.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.6 })); this.glow.position.set(0, 0.82, -0.25); this.glow.scale.set(1.1, 0.6, 0.8); this.g.add(this.glow); this.open = 0; this.shake = 0; this.nod = 0;
  }
  roar() { this.shake = 1.4; } bite() { this.nod = 1; }
  update(st, dt, t) {
    const baking = st.item === 'i50', ready = !!st.item && !baking, mad = Math.max(0, (st.n - 0.45) / 0.55), roar = this.shake > 0; this.shake = Math.max(0, this.shake - dt); this.nod = Math.max(0, this.nod - dt * 3);
    const goal = roar ? 0.72 : baking ? 0.12 + Math.abs(Math.sin(t * 6)) * 0.13 : ready ? 0.62 : 0.36 + Math.sin(t * 1.4) * 0.05; this.open += (goal - this.open) * Math.min(1, dt * 10); this.head.rotation.x = -this.open * 0.85 + Math.sin(this.nod * 9) * 0.1 * this.nod; this.jaw.rotation.x = this.open * 0.1; this.head.rotation.z = Math.sin(t * (1 + mad * 9)) * (0.03 + mad * 0.03) + (roar ? Math.sin(t * 60) * 0.05 : 0); this.body.scale.y = 1 + Math.sin(t * 1.9) * 0.012;
    this.lids.forEach((l, i) => { if (i % 2) { l.rotation.z = l.userData.s * (0.1 + mad * 0.5) * (mad > 0 ? 1 : -1); l.position.y = 0.82 - mad * 0.07; } else { l.rotation.x = Math.sin(t * 0.9) > 0.985 ? 1.45 : ready || roar ? -0.35 : 0.42 - mad * 0.25; } });
    this.glow.material.opacity = roar ? 1 : baking ? 0.75 + Math.sin(t * 9) * 0.2 : 0.28 + mad * 0.4; this.glow.scale.setScalar(roar ? 1.5 : 1);
  }
}
// Clientela que asoma por la ventanilla
export function guest(k) {
  const o = new Pot(), c = ['#7d9c5b', '#b9775a', '#6b8fa6', '#c9a15a'][k % 4]; o.spin([[0, 0], [0.34, 0], [0.36, 0.2], [0.3, 0.5], [0.2, 0.72], [0.09, 0.9], [0, 0.96]], c, MATE, 0, 0, 0); o.ball(0.21, k % 2 ? '#f0d2ad' : '#e3b48e', SEMI, 0, 0.44, 0.16, 1.05, 1, 0.75); eyes(o, 0.47, 0.31, 0.08, 0.035); o.ball(0.04, k % 2 ? '#d98a6c' : '#c8745a', SEMI, 0, 0.41, 0.33); if (k % 2) o.ball(0.13, '#fbf3e0', MATE, 0, 0.32, 0.27, 1.1, 0.9, 0.5); return o.mesh();
}
