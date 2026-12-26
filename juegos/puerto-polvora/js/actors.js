// Personajes en movimiento: posición entre avisos, gestos y etiqueta. Los modelos están en modelos.js.
import * as T from 'three';
import { persona, armaUnida } from './modelos.js';
export { buildGun, buildRocket, brazo } from './modelos.js';
export const TINTS = ['#e2452b', '#1fa3b5', '#f3b229', '#3f6fd1', '#ee7f9b', '#58b368', '#a35fc4', '#f4f0e4', '#ff8a3c', '#7a5b45', '#b9e04a', '#2f3b8f'];

export function label(text, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
  g.font = '700 54px "Saira Semi Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = 'rgba(16,30,36,.85)'; g.strokeText(text, 256, 50); g.fillStyle = color; g.fillText(text, 256, 50);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthWrite: false, fog: false })); s.scale.set(1.9, 0.356, 1); return s;
}

export class Actor {
  constructor(p, scene) {
    this.id = p.id; this.scene = scene; this.root = new T.Group(); this.body = new T.Group(); this.root.add(this.body);
    const color = this.tint = p.tint || TINTS[p.c % TINTS.length]; // tint: color del equipo
    const m = persona(color, p.id), b = this.body; this.coat = m.mat;
    // Cada pierna dobla la rodilla: muslo y, colgando de él, la pantorrilla
    this.knees = []; this.legs = [-1, 1].map(s => { const l = new T.Group(), k = new T.Mesh(m.pierna.geometry, m.mat), u = new T.Mesh(m.muslo.geometry, m.mat); l.position.set(s * 0.12, 0.78, 0); l.rotation.order = 'YXZ'; k.position.set(0, -0.38, -0.01); for (const o of [k, u]) o.castShadow = o.receiveShadow = true; l.add(u, k); this.knees.push(k); b.add(l); return l; });
    this.top = new T.Group(); this.top.position.y = 0.78; b.add(this.top); this.top.add(m.torso);
    this.head = m.cabeza; this.head.position.y = 0.6; this.top.add(this.head);
    this.arms = m.brazos; this.arms.position.y = 0.44; this.top.add(this.arms);
    this.guns = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const g = armaUnida(i); g.position.set(0.14, -0.06, -0.36); g.visible = false; this.arms.add(g); return g; });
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
      if (this.fall) { this.fall += dt; const t = this.fall, k = Math.min(1, t * 2.3), e = k * k, back = t > 0.44 && t < 0.62 ? Math.sin((t - 0.44) / 0.18 * Math.PI) * 0.1 : 0; this.body.rotation.set(-this.dz * (1.5 * e - back), 0, this.dx * (1.5 * e - back)); this.body.position.set(-this.dx * 0.8 * k, 0.16 * k + Math.sin(k * Math.PI) * 0.35, -this.dz * 0.8 * k); this.arms.rotation.x += dt * 2 * (1 - k); this.legs.forEach((l, i) => (l.rotation.x += ((i ? 0.5 : -0.25) - l.rotation.x) * Math.min(1, dt * 9))); this.knees.forEach((l, i) => (l.rotation.x += ((i ? -0.9 : -0.3) - l.rotation.x) * Math.min(1, dt * 7))); this.coat.emissive.setScalar(0); if (this.fall > 2.2) this.body.position.y -= (this.fall - 2.2) * 1.2; if (this.fall > 2.9) this.root.visible = false; }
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
    this.knees.forEach((l, i) => { const a = slide ? (i ? -0.15 : -0.75) : air ? (i ? -1.15 : -0.8) : -0.06 - Math.max(0, Math.cos(this.phase + i * Math.PI) * (f < -0.5 ? -1 : 1) + 0.25) * Math.abs(sw) * 1.15; l.rotation.x += (a - l.rotation.x) * Math.min(1, dt * 18); });
    const drop = this.cheer ? Math.abs(Math.sin(at * 6)) * 0.34 : slide ? -0.5 : Math.abs(Math.sin(this.phase)) * 0.05 * sw; this.body.position.y += (drop - this.body.position.y) * Math.min(1, dt * 16);
    this.top.rotation.x = slide ? 0.25 : -0.022 * Math.max(-6, Math.min(8, f)); this.top.rotation.z = -0.016 * side; this.top.rotation.y = this.hip * 0.1; this.rec *= Math.exp(-dt * 14);
    this.head.rotation.x = this.pitch * 0.8 - this.top.rotation.x; this.arms.rotation.x = this.cheer ? -0.55 + Math.sin(at * 6) * 0.2 : this.pitch - this.top.rotation.x + this.rec * 0.25 + (sp > 6 && !(this.fl & 4) ? Math.sin(this.phase * 2) * 0.05 : 0);
    this.guns.forEach((g, i) => (g.visible = i === this.w));
    this.flash = Math.max(0, this.flash - dt * 6); this.coat.emissive.setScalar(this.flash * 0.7);
    if (this.shieldT > 0) this.shieldT -= dt; this.shield.visible = this.shieldT > 0;
  }
  muzzle(out) { const g = this.guns[this.w]; return g.localToWorld(out.set(0, 0.08, -g.userData.tip)); }
  dispose() { this.scene.remove(this.root); this.tag.material.map.dispose(); this.root.traverse(o => { if (o.isMesh && !o.userData.comun) o.geometry.dispose(); }); this.coat.dispose(); }
}
