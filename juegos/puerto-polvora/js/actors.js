// Armas y personajes, modelados con primitivas.
import * as T from 'three';
import { buildNewGun } from './arsenal3d.js';
export const TINTS = ['#e2452b', '#1fa3b5', '#f3b229', '#3f6fd1', '#ee7f9b', '#58b368', '#a35fc4', '#f4f0e4', '#ff8a3c', '#7a5b45', '#b9e04a', '#2f3b8f'];

const M = (c, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const steel = M(0x2c3036, 0.38, 0.65), dark = M(0x17191c, 0.6, 0.3), wood = M(0x8f5227, 0.55), brass = M(0xd8a13c, 0.35, 0.75), red = M(0xc8402b, 0.5), olive = M(0x5d6b45, 0.7), teal = M(0x1f7f8c, 0.5), glass = M(0x7fd4e8, 0.1, 0.2), cream = M(0xf0e2c4, 0.6);
const box = (g, w, h, d, x, y, z, m, rx = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
const tube = (g, r, len, x, y, z, m, r2 = r, seg = 12) => { const o = new T.Mesh(new T.CylinderGeometry(r2, r, len, seg), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); g.add(o); return o; };

// El cañón apunta a -Z; el origen queda en la empuñadura.
export function buildGun(i) {
  if (i > 3) return buildNewGun(i);
  const g = new T.Group(); let tip = 0.7, mag = null, move = null;
  if (i === 0) {
    box(g, 0.06, 0.1, 0.42, 0, 0.06, -0.12, steel); box(g, 0.05, 0.03, 0.4, 0, 0.125, -0.12, dark); box(g, 0.055, 0.075, 0.24, 0, 0.055, -0.43, wood);
    tube(g, 0.014, 0.3, 0, 0.07, -0.68, steel); tube(g, 0.024, 0.07, 0, 0.07, -0.83, dark); box(g, 0.045, 0.13, 0.055, 0, -0.05, 0.02, wood, 0.3);
    box(g, 0.045, 0.09, 0.22, 0, 0.03, 0.2, wood, -0.12); box(g, 0.047, 0.12, 0.02, 0, 0.018, 0.315, dark);
    mag = new T.Group(); box(mag, 0.036, 0.15, 0.07, 0, -0.07, 0, red, -0.15); box(mag, 0.036, 0.08, 0.07, 0, -0.17, -0.022, red, -0.35); mag.position.set(0, 0.02, -0.17); g.add(mag);
    box(g, 0.012, 0.04, 0.012, 0, 0.12, -0.72, dark); box(g, 0.05, 0.012, 0.02, 0, 0.16, 0.02, dark); for (const x of [-0.02, 0.02]) box(g, 0.01, 0.035, 0.02, x, 0.15, 0.02, dark); move = box(g, 0.02, 0.02, 0.05, 0.04, 0.09, -0.1, brass); tip = 0.88;
  } else if (i === 1) {
    box(g, 0.065, 0.1, 0.28, 0, 0.05, -0.05, steel); for (const x of [-0.022, 0.022]) tube(g, 0.021, 0.62, x, 0.08, -0.48, steel); tube(g, 0.018, 0.46, 0, 0.035, -0.4, dark);
    move = box(g, 0.075, 0.06, 0.2, 0, 0.03, -0.42, wood); box(g, 0.05, 0.13, 0.055, 0, -0.04, 0.09, wood, 0.45); box(g, 0.05, 0.1, 0.26, 0, 0.0, 0.24, wood, -0.2); box(g, 0.052, 0.12, 0.02, 0, -0.03, 0.37, red, -0.2);
    for (let k = 0; k < 4; k++) { const s = tube(g, 0.013, 0.06, 0.045, 0.06, -0.12 + k * 0.045, red); s.rotation.x = 0; } tube(g, 0.006, 0.01, 0, 0.11, -0.78, brass); tip = 0.8;
  } else if (i === 2) {
    box(g, 0.055, 0.09, 0.4, 0, 0.05, -0.08, teal); box(g, 0.05, 0.05, 0.36, 0, 0.035, -0.42, teal); tube(g, 0.016, 0.72, 0, 0.065, -0.88, steel, 0.012); box(g, 0.05, 0.05, 0.1, 0, 0.065, -1.26, dark);
    tube(g, 0.032, 0.3, 0, 0.155, -0.06, dark); tube(g, 0.032, 0.07, 0, 0.155, -0.24, dark, 0.045); tube(g, 0.04, 0.004, 0, 0.155, -0.277, glass); for (const z of [-0.14, 0.04]) box(g, 0.03, 0.05, 0.03, 0, 0.11, z, steel);
    box(g, 0.045, 0.13, 0.05, 0, -0.04, 0.05, teal, 0.35); box(g, 0.045, 0.1, 0.28, 0, 0.02, 0.26, teal, -0.06); box(g, 0.047, 0.14, 0.02, 0, 0, 0.41, dark); mag = box(g, 0.04, 0.09, 0.08, 0, -0.02, -0.14, dark);
    move = new T.Group(); const h = tube(move, 0.008, 0.09, 0.05, 0, 0, brass); h.rotation.set(0, 0, 1.2); move.position.set(0.02, 0.07, 0.02); g.add(move); for (const x of [-1, 1]) box(g, 0.012, 0.2, 0.012, x * 0.05, -0.05, -0.56, dark).rotation.z = x * 0.35; tip = 1.32;
  } else {
    tube(g, 0.075, 0.95, 0, 0.1, -0.22, olive, 0.075, 16); tube(g, 0.1, 0.1, 0, 0.1, -0.72, brass, 0.085, 16); tube(g, 0.075, 0.14, 0, 0.1, 0.31, dark, 0.075, 16); tube(g, 0.105, 0.06, 0, 0.1, 0.4, dark, 0.085, 16);
    for (const z of [-0.5, 0.1]) tube(g, 0.08, 0.04, 0, 0.1, z, cream, 0.08, 16); box(g, 0.05, 0.14, 0.055, 0, -0.03, 0, wood, 0.3); box(g, 0.045, 0.12, 0.05, 0, -0.02, -0.34, wood); box(g, 0.02, 0.09, 0.05, -0.085, 0.2, -0.2, dark);
    mag = new T.Group(); tube(mag, 0.06, 0.2, 0, 0, 0, red, 0.012, 12); tube(mag, 0.05, 0.12, 0, 0, 0.14, steel); mag.position.set(0, 0.1, -0.78); g.add(mag); tip = 0.9;
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { tip, mag, move, magY: mag ? mag.position.y : 0, moveZ: move ? move.position.z : 0 };
  return g;
}

export function buildRocket() { const g = new T.Group(); tube(g, 0.09, 0.3, 0, 0, -0.1, red, 0.015); tube(g, 0.07, 0.25, 0, 0, 0.17, steel); for (const r of [0, Math.PI / 2]) { const f = box(g, 0.32, 0.015, 0.12, 0, 0, 0.27, cream); f.rotation.z = r; } return g; }

export function label(text, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
  g.font = '700 54px "Saira Semi Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = 'rgba(16,30,36,.85)'; g.strokeText(text, 256, 50); g.fillStyle = color; g.fillText(text, 256, 50);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthWrite: false, fog: false })); s.scale.set(1.9, 0.356, 1); return s;
}

const skins = [0xe0a57e, 0x9c6644, 0xc98c62, 0xf0c3a0, 0x74492f];
export class Actor {
  constructor(p, scene) {
    this.id = p.id; this.scene = scene; this.root = new T.Group(); this.body = new T.Group(); this.root.add(this.body);
    const color = p.tint || TINTS[p.c % TINTS.length]; this.tint = color; // tint: color del equipo
    const tint = new T.Color(color), coat = M(tint, 0.75), deep = M(tint.clone().multiplyScalar(0.55), 0.8), skin = M(skins[p.id % skins.length], 0.7), pants = M(0x2f3b45, 0.85), boot = M(0x1d1a18, 0.7), bone = M(0xf4ead2, 0.8);
    this.coat = coat; const b = this.body;
    this.legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * 0.13, 0.78, 0); l.rotation.order = 'YXZ'; box(l, 0.19, 0.46, 0.22, 0, -0.22, 0, pants); box(l, 0.17, 0.24, 0.19, 0, -0.5, 0, pants); box(l, 0.2, 0.17, 0.33, 0, -0.69, -0.05, boot); b.add(l); return l; });
    this.top = new T.Group(); this.top.position.y = 0.78; b.add(this.top); const t = this.top;
    box(t, 0.52, 0.5, 0.32, 0, 0.3, 0, coat); box(t, 0.56, 0.16, 0.36, 0, 0.03, 0, deep); box(t, 0.54, 0.07, 0.34, 0, 0.13, 0, boot); box(t, 0.1, 0.09, 0.02, 0, 0.13, -0.18, brass); box(t, 0.09, 0.44, 0.02, 0, 0.33, -0.165, bone);
    box(t, 0.36, 0.4, 0.16, 0, 0.32, 0.22, deep); // mochila
    this.head = new T.Group(); this.head.position.y = 0.6; t.add(this.head); const h = this.head;
    box(h, 0.3, 0.32, 0.3, 0, 0.18, 0, skin); box(h, 0.32, 0.13, 0.32, 0, 0.09, -0.012, bone); box(h, 0.07, 0.07, 0.05, 0, 0.19, -0.165, skin);
    for (const x of [-0.075, 0.075]) box(h, 0.045, 0.055, 0.02, x, 0.23, -0.152, boot);
    const style = p.id % 3; // gorro de lana, jockey o casco
    if (style === 0) { box(h, 0.34, 0.09, 0.34, 0, 0.31, 0, deep); box(h, 0.3, 0.13, 0.3, 0, 0.4, 0, coat); box(h, 0.1, 0.09, 0.1, 0, 0.5, 0, bone); }
    else if (style === 1) { box(h, 0.33, 0.12, 0.33, 0, 0.35, 0, coat); box(h, 0.29, 0.03, 0.2, 0, 0.31, -0.24, deep); }
    else { const c = new T.Mesh(new T.SphereGeometry(0.215, 14, 8, 0, 7, 0, Math.PI / 2), coat); c.position.y = 0.29; h.add(c); box(h, 0.4, 0.03, 0.48, 0, 0.29, -0.03, coat); }
    this.arms = new T.Group(); this.arms.position.set(0, 0.44, 0); t.add(this.arms);
    const arm = (x, tx, tz) => { const a = new T.Group(); a.position.set(x, 0, 0); const len = Math.hypot(tx - x, tz, 0.1); box(a, 0.15, 0.15, len, 0, 0, -len / 2, coat); box(a, 0.12, 0.12, 0.12, 0, 0, -len, skin); a.lookAt(new T.Vector3(tx, -0.1, tz)); a.rotateY(Math.PI); this.arms.add(a); };
    arm(0.3, 0.14, -0.36); arm(-0.3, 0.1, -0.62);
    this.guns = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const g = buildGun(i); g.position.set(0.14, -0.06, -0.36); g.visible = false; this.arms.add(g); return g; });
    this.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    this.tag = label((p.mark ? p.mark + ' ' : '') + p.name, color); this.tag.position.y = 2.25; this.root.add(this.tag);
    this.shield = new T.Mesh(new T.SphereGeometry(1.15, 18, 12), new T.MeshBasicMaterial({ color: 0xfff1c9, transparent: true, opacity: 0.18, depthWrite: false })); this.shield.position.y = 0.95; this.root.add(this.shield);
    this.buf = []; this.phase = 0; this.pos = new T.Vector3(); this.fl = 0; this.w = 0; this.alive = false; this.flash = 0; this.fall = 0; this.root.visible = false; this.life = -1; this.rec = 0; this.cheer = false; this.hip = 0; this.kick = 0;
    scene.add(this.root);
  }
  push(at, s) { if (s[9] !== this.life) { this.buf.length = 0; this.life = s[9]; } this.buf.push({ at, x: s[1], y: s[2], z: s[3], yaw: s[4], pitch: s[5], w: s[6], fl: s[7] }); if (this.buf.length > 30) this.buf.shift(); }
  spawn(m) { this.alive = true; this.fall = 0; this.buf.length = 0; this.life = m.life; this.pos.set(m.x, m.y, m.z); this.yaw = m.yaw; this.pitch = 0; this.root.visible = true; this.body.rotation.set(0, 0, 0); this.vx = this.vz = 0; this.body.position.set(0, 0, 0); this.shieldT = 2.5; this.tag.visible = true; }
  die(from) { // cae alejándose de quien disparó
    this.alive = false; this.fall = 0.001; const a = from ? Math.atan2(from.x - this.pos.x, from.z - this.pos.z) - (this.yaw || 0) : Math.PI; this.dx = Math.sin(a); this.dz = Math.cos(a); this.tag.visible = false; this.shield.visible = false; }
  update(dt, at) {
    if (!this.alive) {
      if (this.fall) { this.fall += dt; const t = this.fall, k = Math.min(1, t * 2.3), e = k * k, back = t > 0.44 && t < 0.62 ? Math.sin((t - 0.44) / 0.18 * Math.PI) * 0.1 : 0; this.body.rotation.set(-this.dz * (1.5 * e - back), 0, this.dx * (1.5 * e - back)); this.body.position.set(-this.dx * 0.8 * k, 0.16 * k + Math.sin(k * Math.PI) * 0.35, -this.dz * 0.8 * k); this.arms.rotation.x += dt * 2 * (1 - k); this.legs.forEach((l, i) => (l.rotation.x += ((i ? 0.5 : -0.25) - l.rotation.x) * Math.min(1, dt * 9))); this.coat.emissive.setScalar(0); if (this.fall > 2.2) this.body.position.y -= (this.fall - 2.2) * 1.2; if (this.fall > 2.9) this.root.visible = false; }
      return;
    }
    const b = this.buf; let ox = this.pos.x, oz = this.pos.z;
    if (b.length) {
      let i = b.length - 1; while (i > 0 && b[i].at > at) i--;
      const p = b[i], q = b[i + 1] || p, k = q === p ? 0 : Math.min(1, Math.max(0, (at - p.at) / (q.at - p.at)));
      this.pos.set(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k);
      this.yaw = p.yaw + Math.atan2(Math.sin(q.yaw - p.yaw), Math.cos(q.yaw - p.yaw)) * k; this.pitch = p.pitch + (q.pitch - p.pitch) * k; this.w = q.w; this.fl = q.fl;
    }
    const s0 = Math.min(1, dt * 14), vx = this.vx += ((this.pos.x - ox) / (dt || 1) - this.vx) * s0, vz = this.vz += ((this.pos.z - oz) / (dt || 1) - this.vz) * s0, sp = Math.min(12, Math.hypot(vx, vz)), slide = this.fl & 1 && !this.cheer;
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    this.phase += sp * dt * 1.55; const f = -Math.sin(this.yaw) * vx - Math.cos(this.yaw) * vz, sw = Math.min(1, sp / 6) * 0.85 * (f < -0.5 ? -1 : 1), air = !(this.fl & 2) && !this.cheer, side = Math.cos(this.yaw) * vx - Math.sin(this.yaw) * vz;
    // Las piernas miran hacia donde corre; el torso, hacia donde apunta
    const hip = sp > 1 && !slide ? Math.max(-1.1, Math.min(1.1, f < -0.5 ? Math.atan2(side, -f) : -Math.atan2(side, Math.max(0.01, f)))) : 0; this.hip += (hip - this.hip) * Math.min(1, dt * 10); this.legs.forEach(l => (l.rotation.y = this.hip));
    this.legs.forEach((l, i) => { const a = slide ? 1.35 : air ? (i ? 0.7 : -0.4) : Math.sin(this.phase + i * Math.PI) * sw; l.rotation.x += (a - l.rotation.x) * Math.min(1, dt * 18); });
    const drop = this.cheer ? Math.abs(Math.sin(at * 6)) * 0.34 : slide ? -0.5 : Math.abs(Math.sin(this.phase)) * 0.05 * sw; this.body.position.y += (drop - this.body.position.y) * Math.min(1, dt * 16);
    this.top.rotation.x = slide ? 0.25 : -0.022 * Math.max(-6, Math.min(8, f)); this.top.rotation.z = -0.016 * side; this.top.rotation.y = this.hip * 0.1; this.rec *= Math.exp(-dt * 14);
    this.head.rotation.x = this.pitch * 0.8 - this.top.rotation.x; this.arms.rotation.x = this.cheer ? -0.55 + Math.sin(at * 6) * 0.2 : this.pitch - this.top.rotation.x + this.rec * 0.25 + (sp > 6 && !(this.fl & 4) ? Math.sin(this.phase * 2) * 0.05 : 0);
    this.guns.forEach((g, i) => (g.visible = i === this.w));
    this.flash = Math.max(0, this.flash - dt * 6); this.coat.emissive.setScalar(this.flash * 0.7);
    if (this.shieldT > 0) this.shieldT -= dt; this.shield.visible = this.shieldT > 0;
  }
  muzzle(out) { const g = this.guns[this.w]; return g.localToWorld(out.set(0, 0.08, -g.userData.tip)); }
  dispose() { this.scene.remove(this.root); this.tag.material.map.dispose(); this.root.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
}
