// Las gotas: cuerpo de pintura fresca, ojos saltones, patitas y un adorno por color.
import * as T from 'three';
import { R, COL, INK, clay, wet, join, ball } from './look.js';
import { cross, dot } from './sphere.js';
import { FL } from './match.js';
const V = (a, b, c) => new T.Vector3(a, b, c);
// Perfil de gota, con la punta que luego se dobla en el sombreador
const prof = [[0, 0], [0.2, 0.01], [0.37, 0.07], [0.48, 0.2], [0.52, 0.36], [0.5, 0.52], [0.43, 0.68], [0.33, 0.83], [0.23, 0.97], [0.15, 1.1], [0.09, 1.21], [0.045, 1.29], [0, 1.32]];
const bodyG = new T.LatheGeometry(new T.SplineCurve(prof.map(p => new T.Vector2(...p))).getPoints(36), 32);
const white = wet('#fffdf6', { roughness: 0.15 }), black = wet('#2a1a14', { roughness: 0.1 }), shine = new T.MeshBasicMaterial({ color: '#ffffff' });
const eyeG = new T.SphereGeometry(0.17, 20, 16), pupG = new T.SphereGeometry(0.098, 16, 12).scale(1, 1.12, 0.5), dotG = new T.SphereGeometry(0.032, 8, 6), footG = ball(0.15, 0, 0, 0.05, 0.9, 0.62, 1.3), lidG = new T.SphereGeometry(0.182, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const mouthG = new T.SphereGeometry(0.075, 14, 10), bubbleG = new T.SphereGeometry(0.92, 32, 24);
const vmat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
const cyl = (a, b, h, x = 0, y = 0, z = 0) => new T.CylinderGeometry(a, b, h, 14).translate(x, y, z), tor = (r, t, y, tilt = 0) => new T.TorusGeometry(r, t, 10, 24).rotateX(Math.PI / 2 + tilt).translate(0, y, 0);
const LEAF = '#5cbf5a', CREAM = '#fff3df';
const HATS = [ // un adorno por ranura de color; [piezas]
  [[cyl(0.02, 0.03, 0.2, 0, 1.4, 0), LEAF], [ball(0.13, 0.13, 1.5, 0, 1.2, 0.35, 0.7), LEAF], [ball(0.13, -0.13, 1.5, 0, 1.2, 0.35, 0.7), LEAF]], // brote de tomate
  [[tor(0.42, 0.07, 0.72), CREAM], [ball(0.13, 0.12, 0.7, -0.45, 1.2, 0.8, 0.5), CREAM], [ball(0.13, -0.12, 0.7, -0.45, 1.2, 0.8, 0.5), CREAM]], // pañoleta
  [[new T.ConeGeometry(0.22, 0.42, 16).translate(0, 1.32, 0), '#ee6a8b'], [ball(0.08, 0, 1.55, 0), CREAM], [tor(0.21, 0.04, 1.12), CREAM]], // cucurucho
  [[cyl(0.27, 0.3, 0.2, 0, 1.02, 0), '#e2574b'], [cyl(0.42, 0.42, 0.05, 0, 0.94, 0.08), '#e2574b'], [tor(0.3, 0.03, 0.98), CREAM]], // sombrerito
  [[ball(0.17, 0.17, 1.12, -0.02, 1.1, 0.8, 0.5), '#5a8fe0'], [ball(0.17, -0.17, 1.12, -0.02, 1.1, 0.8, 0.5), '#5a8fe0'], [ball(0.075, 0, 1.12, 0.02), '#ffd65a']], // moño
  [[tor(0.44, 0.05, 0.68), '#ffb13d'], [ball(0.19, 0.46, 0.62, 0, 0.55, 1, 1), '#ffb13d'], [ball(0.19, -0.46, 0.62, 0, 0.55, 1, 1), '#ffb13d'], [new T.TorusGeometry(0.47, 0.045, 10, 24, Math.PI).translate(0, 0.66, 0), '#ffb13d']], // audífonos
  [[cyl(0.035, 0.05, 0.16, 0, 1.36, 0), '#7a5a35'], [ball(0.1, 0.1, 1.4, 0, 1.3, 0.35, 0.7), LEAF], [new T.TorusGeometry(0.07, 0.018, 8, 16, 4).translate(-0.09, 1.42, 0), LEAF]], // tallo de zapallo
  [[cyl(0.015, 0.015, 0.36, 0.16, 1.2, 0), INK], [cyl(0.015, 0.015, 0.36, -0.16, 1.2, 0), INK], [ball(0.075, 0.16, 1.42, 0), '#ffd65a'], [ball(0.075, -0.16, 1.42, 0), '#ffd65a']], // antenas
].map(p => join(p));
const HAT_Y = [1.32, 0.7, 1.15, 0.98, 1.1, 0.68, 1.32, 1.12], TOP = [0.28, 0, 0.28, 0, 0.05, 0, 0.2, 0.15]; // altura donde se apoya cada adorno y cuánto sobresale de la punta
const crownG = join([[cyl(0.25, 0.21, 0.14, 0, 0, 0), '#ffce3a'], ...[0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.2566; return [[new T.ConeGeometry(0.08, 0.2, 8).translate(Math.cos(a) * 0.2, 0.15, Math.sin(a) * 0.2), '#ffce3a'], [ball(0.04, Math.cos(a) * 0.21, 0.26, Math.sin(a) * 0.21, 1, 1, 1, 6), '#fff3df']]; })]);
const crownM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35 });

export class Drop {
  constructor(scene, c) {
    this.c = c; this.g = new T.Group(); this.in = new T.Group(); this.g.add(this.in); scene.add(this.g);
    this.bend = { value: new T.Vector2() }; const m = this.mat = wet(COL[c]);
    m.onBeforeCompile = s => { s.uniforms.uBend = this.bend; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uBend;').replace('#include <begin_vertex>', 'vec3 transformed=position; { float k=max(0.,position.y-.45); transformed.xz+=uBend*k*k; transformed.y-=length(uBend)*k*k*.35; }'); };
    const add = (g, mat, p, cast = true) => { const o = new T.Mesh(g, mat); o.castShadow = cast; p.add(o); return o; };
    this.body = add(bodyG, m, this.in); this.hat = new T.Group(); this.in.add(this.hat); add(HATS[c], vmat, this.hat).position.y = -HAT_Y[c];
    this.face = new T.Group(); this.in.add(this.face); this.eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * 0.19, 0.7, 0.36); add(eyeG, white, e); const p = new T.Group(); e.add(p); const b = add(pupG, black, p, false); b.position.z = 0.135; const d = add(dotG, shine, p, false); d.position.set(0.035, 0.05, 0.185); const l = add(lidG, m, e, false); this.face.add(e); return { e, p, l }; });
    this.mouth = add(mouthG, black, this.face, false); this.mouth.position.set(0, 0.47, 0.5);
    this.feet = [-1, 1].map(s => { const f = add(footG, clay(COL[c].clone().multiplyScalar(0.72)), this.in); f.position.set(s * 0.21, 0.06, 0); return f; });
    this.bubble = add(bubbleG, new T.MeshPhysicalMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.32, roughness: 0.05, clearcoat: 1, depthWrite: false }), this.g, false); this.bubble.position.y = 0.6; this.bubble.visible = false;
    this.crown = add(crownG, crownM, this.g); this.crown.visible = false;
    this.sy = 1; this.vy = 0; this.st = 0; this.run = 0; this.blink = 2; this.flat = 0; this.big = 1; this.look = [0, 0]; this.pf = null; this.lean = 0; this.seen = Math.random() * 9; this.hop = 0;
  }
  kick(v) { this.vy += v; }

  // s: { p, f, fl, speed, look: dirección hacia la que mira, scale, party, leader }
  update(s, dt, t) {
    const { p, f, fl } = s, l = cross(p, f), splat = !!(fl & FL.splat), dash = !!(fl & FL.dash), m = new T.Matrix4().makeBasis(V(...l), V(...p), V(...f));
    this.g.quaternion.setFromRotationMatrix(m);
    const turn = this.pf ? dot(this.pf, l) / Math.max(dt, 0.004) : 0; this.pf = f; this.lean += (Math.max(-1, Math.min(1, turn * 0.22)) - this.lean) * Math.min(1, dt * 9);
    // Muelle de aplastar y estirar
    this.flat += ((splat ? 1 : 0) - this.flat) * Math.min(1, dt * (splat ? 20 : 9));
    const goal = 1 - this.flat * 0.86; for (let k = Math.ceil(dt / 0.012), h = dt / k; k--;) { this.vy += ((goal - this.sy) * 260 - this.vy * 15) * h; this.sy = Math.max(0.1, Math.min(2, this.sy + this.vy * h)); }
    this.st += ((dash ? 1 : 0) - this.st) * Math.min(1, dt * 16);
    const moving = splat ? 0 : Math.min(1.4, s.speed); this.run += dt * (6 + moving * 11) * (moving > 0.05 ? 1 : 0);
    const hop = moving > 0.05 && !dash ? Math.abs(Math.sin(this.run)) * 0.15 : 0, idle = moving > 0.05 ? 0 : Math.sin(t * 3 + this.seen) * 0.025;
    const party = s.party ? Math.abs(Math.sin(t * 5 + this.seen)) * 0.55 : 0;
    this.big += (((fl & FL.wide) ? 1.35 : 1) * (s.scale || 1) - this.big) * Math.min(1, dt * 6); this.g.scale.setScalar(this.big);
    const h = R + 0.1 + (hop + party) * this.big; this.g.position.set(p[0] * h, p[1] * h, p[2] * h);
    const sy = this.sy + idle - this.st * 0.24 + (hop - 0.07) * 0.5, sx = 1 / Math.sqrt(Math.max(0.3, sy)); this.in.scale.set(sx * (1 - this.st * 0.1), sy, sx * (1 + this.st * 0.5)); this.in.rotation.set(this.st * 0.35 + moving * 0.08, s.spin || 0, this.lean * 0.38);
    this.bend.value.set(this.lean * 0.55 + Math.sin(this.run) * 0.12, -0.25 - moving * 0.32 - this.st * 0.7 + Math.cos(t * 2.1 + this.seen) * 0.08);
    // El adorno sigue la punta doblada con la misma curva que usa el sombreador
    const bx = this.bend.value.x, bz = this.bend.value.y, bl = Math.hypot(bx, bz), hk = HAT_Y[this.c] - 0.45, h2 = hk * hk;
    this.hat.position.set(bx * h2, HAT_Y[this.c] - bl * h2 * 0.35, bz * h2); this.hat.rotation.set(Math.atan(bz * hk * 1.6), 0, -Math.atan(bx * hk * 1.6));
    this.feet.forEach((o, i) => { const a = this.run + i * Math.PI; o.position.z = Math.cos(a) * 0.24 * Math.min(1, moving); o.position.y = 0.06 + Math.max(0, Math.sin(a)) * 0.16 * Math.min(1, moving); });
    // Cara: parpadeo, mirada y boca
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 3; const shut = splat ? 0.85 : this.blink < 0 ? 1 : dash ? 0.45 : 0.12;
    let gx = 0, gy = 0; if (s.look) { gx = Math.max(-1, Math.min(1, dot(s.look, l) * 1.3)); gy = Math.max(-0.5, Math.min(0.9, dot(s.look, p))); } this.look[0] += (gx - this.look[0]) * Math.min(1, dt * 8); this.look[1] += (gy - this.look[1]) * Math.min(1, dt * 8);
    for (const e of this.eyes) { e.p.rotation.set(-this.look[1] * 0.6, this.look[0] * 0.7, 0); e.l.rotation.x = -1.5 + shut * 1.9; e.e.scale.setScalar(1 + this.flat * 0.35 + (dash ? 0.12 : 0)); e.e.scale.y /= Math.max(0.35, this.sy) ** 0.7; }
    this.face.rotation.y = this.look[0] * 0.25; const open = splat ? 1.5 : dash ? 1.7 : party ? 1.4 : 0.7; this.mouth.scale.set(party ? 1.5 : 1, open, 0.5);
    const blinkInv = fl & FL.inv && !splat && !s.party ? 0.5 + 0.5 * Math.sin(t * 26) : 0; this.mat.emissive.copy(COL[this.c]).multiplyScalar(blinkInv * 0.55);
    this.bubble.visible = !!(fl & FL.shield); if (this.bubble.visible) this.bubble.scale.setScalar(1 + Math.sin(t * 5) * 0.03);
    this.crown.visible = !!s.leader && !splat; if (s.leader) { this.crown.position.set(bx * 0.75 * sx, (1.32 - bl * 0.26 + TOP[this.c]) * sy + 0.1 + Math.sin(t * 3) * 0.03, bz * 0.75 * sx); this.crown.rotation.y = t * 1.4; }
  }
  dispose(scene) { scene.remove(this.g); this.mat.dispose(); this.bubble.material.dispose(); for (const f of this.feet) f.material.dispose(); }
}
