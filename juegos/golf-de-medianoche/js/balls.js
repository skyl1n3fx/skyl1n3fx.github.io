// Las ocho bolas: cada una con su dibujo y su sombrero, que no rueda aunque la bola sí.
import * as T from 'three';
import { Builder, box, sph, cyl, cone, tor, lathe, taper, rbox, plate, canvas, dress, mats } from './kit.js';
import { R } from './geom.js';
import { BRASS } from './course3d.js';
const PI = Math.PI;
export const BALLS = [
  { name: 'Bombín', c: 0xd23a34, c2: '#f8ead0', ui: '#c22f2d', ink: '#fff' }, { name: 'Salacot', c: 0xf2b92c, c2: '#8a4a1c', ui: '#e3a412', ink: '#2c1a10' }, { name: 'Nemes', c: 0x2a62b8, c2: '#f0c04a', ui: '#2558a8', ink: '#fff' }, { name: 'Vigilante', c: 0x2f9458, c2: '#f4ecd4', ui: '#237a46', ink: '#fff' },
  { name: 'Minero', c: 0xea7a2c, c2: '#3a2a24', ui: '#d5641a', ink: '#fff' }, { name: 'Chistera', c: 0xee8fae, c2: '#7a2440', ui: '#df7197', ink: '#2c1a10' }, { name: 'Corona', c: 0xf6efe0, c2: '#b3243a', ui: '#efe4cb', ink: '#2c1a10' }, { name: 'Caballero', c: 0x35b5b0, c2: '#1d4a5a', ui: '#1f9c98', ink: '#fff' },
];
const HAT = [
  b => { b.add('matte', cyl(.72, .72, .05, 28), 0x2c2430, [0, .0, 0]); b.add('matte', tor(.7, .06, 8, 28), 0x2c2430, [0, .03, 0], [PI / 2, 0, 0]); b.add('matte', sph(24, 12, 0, 6.3, 0, PI / 2), 0x3a3040, [0, 0, 0], null, [.52, .6, .52]); b.add('velvet', cyl(.535, .545, .14, 28), 0xd23a34, [0, .09, 0]); },
  b => { b.add('matte', lathe([[0, .62], [.2, .6], [.42, .45], [.5, .2], [.52, .06], [.84, -.1], [.82, -.13], [.5, 0], [0, 0]], 28), 0xe9d6a6); b.add('matte', cyl(.525, .535, .12, 28), 0x8a4a1c, [0, .1, 0]); b.add('brass', sph(10, 8), BRASS, [0, .64, 0], null, .07); },
  b => { b.add('satin', sph(26, 14, 0, 6.3, 0, PI / 2), (x, y, z) => (Math.floor(Math.atan2(x, z) * 5 + 40) % 2 ? 0xf0bb4a : 0x2a62b8), [0, -.1, 0], null, [.72, .66, .74]); for (const s of [-1, 1]) b.add('satin', plate([[0, 0], [.3, -.05], [.42, .6], [.12, .7]], .3, .03), (x, y) => (Math.floor(y * 9 + 30) % 2 ? 0xf0bb4a : 0x2a62b8), [s * .5, -.68, -.12], [0, s < 0 ? PI : 0, 0]); b.add('brass', sph(8, 8), 0xf0bb4a, [0, .32, .62], null, [.07, .18, .08]); },
  b => { b.add('matte', cyl(.62, .5, .26, 28), 0x27406a, [0, .28, 0]); b.add('matte', cyl(.5, .52, .22, 28), 0x1b2d4c, [0, .1, 0]); b.add('satin', sph(20, 8, 0, 6.3, 0, PI / 2), 0x14181f, [0, .0, .36], [.35, 0, 0], [.48, .08, .42]); b.add('brass', plate([[-.12, .12], [0, .2], [.12, .12], [.08, -.08], [0, -.16], [-.08, -.08]], .04, .02), 0xffd98a, [0, .28, .58]); },
  b => { b.add('satin', sph(24, 12, 0, 6.3, 0, PI / 2), 0xf2c22e, [0, -.02, 0], null, [.66, .58, .7]); b.add('satin', cyl(.76, .78, .06, 28), 0xf2c22e, [0, .0, .04]); b.add('satin', rbox(.12, .1, 1.2, .04), 0xd8a21a, [0, .52, 0], null, [1, .8, .7]); b.add('steel', cyl(.17, .2, .16, 18), 0x59626a, [0, .28, .66], [PI / 2, 0, 0]); b.add('glow', cyl(.14, .14, .03, 18), 0xfff3c4, [0, .28, .76], [PI / 2, 0, 0]); },
  b => { b.add('satin', cyl(.78, .78, .06, 30), 0x3a2240, [0, 0, 0]); b.add('satin', cyl(.56, .46, .82, 30), 0x3a2240, [0, .42, 0]); b.add('velvet', cyl(.485, .475, .16, 30), 0xee8fae, [0, .12, 0]); b.add('satin', cyl(.57, .57, .03, 30), 0x54345a, [0, .84, 0]); },
  b => { b.add('brass', cyl(.5, .48, .2, 28, true), 0xffd05a, [0, .1, 0]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b.add('brass', cone(.13, .36, 4), 0xffd05a, [Math.sin(a) * .49, .34, Math.cos(a) * .49], [0, a, 0], [1, 1, .4]); b.add('satin', sph(8, 6), i % 2 ? 0xd23a34 : 0x2a62b8, [Math.sin(a) * .5, .52, Math.cos(a) * .5], null, .07); } b.add('velvet', sph(18, 8, 0, 6.3, 0, PI / 2), 0xb3243a, [0, .08, 0], null, [.44, .34, .44]); b.add('satin', tor(.5, .08, 8, 28), 0xfdf6e4, [0, .02, 0], [PI / 2, 0, 0]); },
  b => { b.add('steel', sph(24, 12, 0, 6.3, 0, PI / 2), 0xd6dee3, [0, -.12, 0], null, [.7, .76, .74]); b.add('steel', tor(.7, .06, 8, 28), 0xaab4ba, [0, -.1, 0], [PI / 2, 0, 0]); b.add('brass', box(.06, .5, .08), BRASS, [0, .2, .66], [-.5, 0, 0]); b.add('velvet', taper([[0, .6, .1], [0, .95, -.1], [0, .9, -.5], [0, .45, -.8]], .07, .2, 14, 8), 0xd23a34); },
];
const tex = i => canvas(256, 128, (g, w, h) => {
  const o = BALLS[i], c = '#' + new T.Color(o.c).getHexString(); g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = o.c2; g.lineWidth = 13;
  if (i === 0) { g.fillRect(0, 50, w, 28); } else if (i === 1) for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(22 + k * 43, k % 2 ? 44 : 84, 11, 13, 0, 0, 7); g.fill(); } else if (i === 2) { for (let k = 0; k < 8; k++) g.fillRect(k * 32, 0, 13, h); } else if (i === 3) { for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) g.fillRect(x * 32, y * 32, 32, 32); }
  else if (i === 4) { g.fillRect(0, 26, w, 16); g.fillRect(0, 86, w, 16); } else if (i === 5) { g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, 64 + Math.sin(x / w * PI * 8) * 20); g.stroke(); } else if (i === 6) { for (let k = 0; k < 4; k++) { g.beginPath(); const x = 32 + k * 64; for (let j = 0; j < 10; j++) { const a = j / 10 * 6.283 - PI / 2, r = j % 2 ? 10 : 25; g.lineTo(x + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); } } else { g.beginPath(); for (let x = -8; x <= w + 8; x += 16) g.lineTo(x, (x / 16) % 2 ? 44 : 84); g.stroke(); }
});
const geo = new T.SphereGeometry(R, 32, 22), T2 = [];
const q = new T.Quaternion(), ax = new T.Vector3(), up = new T.Vector3(0, 1, 0);
export class BallView {
  constructor(i) {
    this.look = i; const m = dress(new T.MeshPhysicalMaterial({ map: T2[i] ||= tex(i), roughness: .24, clearcoat: .6, clearcoatRoughness: .1, envMap: mats.brass.envMap, envMapIntensity: .6 }), { occ: false }); this.lead = 0; this.mat = m;
    this.root = new T.Group(); this.ball = new T.Mesh(geo, m); this.ball.castShadow = true; this.ball.receiveShadow = true; this.root.add(this.ball);
    this.hat = new T.Group(); const b = new Builder(); HAT[i](b); const g = b.group(); g.scale.setScalar(R * 1.12); g.position.y = R * .74; this.hat.add(g); this.root.add(this.hat); this.px = this.pz = 0; this.vy = 0; this.lx = this.lz = 0; this.jump = 0; this.jv = 0; this.yaw = PI; this.first = true;
  }
  update(x, y, z, dt, heavy, holed) {
    const r = this.root; if (this.first) { this.px = x; this.pz = z; this.first = false; } const dx = x - this.px, dz = z - this.pz, d = Math.hypot(dx, dz), v = dt > 0 ? d / dt : 0; this.px = x; this.pz = z; r.position.set(x, y, z);
    if (d > 1e-5 && d < .6) { ax.set(dz / d, 0, -dx / d); q.setFromAxisAngle(ax, d / R); this.ball.quaternion.premultiply(q); }
    // El sombrero se inclina con la aceleración y da un brinco con los golpes
    const k = 1 - Math.exp(-dt * 9), tx = d < .6 && dt ? Math.min(.55, Math.max(-.55, dz / dt * .06)) : 0, tz = d < .6 && dt ? Math.min(.55, Math.max(-.55, -dx / dt * .06)) : 0; this.lx += (tx - this.lx) * k; this.lz += (tz - this.lz) * k; this.jv += (-this.jump * 190 - this.jv * 11) * dt; this.jump = Math.max(-.02, this.jump + this.jv * dt); this.hat.rotation.set(-this.lx, 0, -this.lz); this.hat.position.y = this.jump;
    if (v > .4 && d < .6) { const a = Math.atan2(dx, dz); this.yaw += Math.atan2(Math.sin(a - this.yaw), Math.cos(a - this.yaw)) * (1 - Math.exp(-dt * 6)); } this.hat.children[0].rotation.y = this.yaw;
    this.lead += ((heavy ? 1 : 0) - this.lead) * (1 - Math.exp(-dt * 10)); this.mat.color.setScalar(1 - this.lead * .62); this.mat.metalness = this.lead * .8; r.scale.setScalar(1 + this.lead * .16);
  }
  pop(v) { this.jv += v; }
  dispose() { this.root.removeFromParent(); }
}
