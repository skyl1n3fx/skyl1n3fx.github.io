// Escena: luces de vitrina, luna por el ventanal, cámara y calidad adaptativa.
import * as T from 'three';
import { initKit, mats, U, sprite } from './kit.js';
import { drawCourse, drawMover } from './course3d.js';
import { buildRoom, LOOKS, frame, picture } from './rooms.js';
import { BallView, BALLS } from './balls.js';
import { FX } from './fx.js';
import { course } from './courses.js';
import { DT } from './physics.js';
import { Builder, cyl, tor } from './kit.js';
const o6 = new Float64Array(6), v = new T.Vector3(), v2 = new T.Vector3(), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export class World {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.2; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setClearColor(0x1b2740);
    const S = this.s = new T.Scene(); S.fog = new T.Fog(0x24345a, 18, 60); this.cam = new T.PerspectiveCamera(48, 1, .1, 120); initKit(this.env()); S.environment = null;
    this.hemi = new T.HemisphereLight(0xb8c8ff, 0x9a6c4c, 1.6); S.add(this.hemi); const k = this.key = new T.SpotLight(0xffdca4, 4.6, 0, .72, .9, 0); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.camera.near = 6; k.shadow.camera.far = 40; k.shadow.bias = -.0004; k.shadow.normalBias = .025; S.add(k, k.target); this.moon = new T.DirectionalLight(0x9cb8ff, .85); S.add(this.moon, this.moon.target);
    this.rooms = []; this.hole = -1; this.fx = new FX(S); this.balls = new Map(); this.quality = 'auto'; this.pr = Math.min(devicePixelRatio || 1, 1.5); this.ft = 16; this.fc = 0; this.shake = 0; this.t = 0;
    this.pos = new T.Vector3(6, 5, 9); this.look = new T.Vector3(); this.resize(); addEventListener('resize', () => this.resize());
  }
  env() { const s = new T.Scene(), q = (c, i, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); }; s.add(new T.Mesh(new T.SphereGeometry(30, 20, 14), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ gl_FragColor=vec4(mix(vec3(.30,.17,.09),mix(vec3(.42,.30,.2),vec3(.14,.17,.28),smoothstep(0.,.9,d.y)),smoothstep(-.3,.1,d.y)),1.); }' }))); for (let i = 0; i < 6; i++) { const a = i * 1.047; q(0xffd08a, 7, 3.4, 5, [Math.cos(a) * 14, 5 + (i % 2) * 3, Math.sin(a) * 14]); } q(0xffe6b8, 9, 7, 7, [2, 16, 1]); q(0x9cb8ff, 5, 5, 9, [0, 7, -16]); const p = new T.PMREMGenerator(this.r), t = p.fromScene(s, .03).texture; p.dispose(); return t; }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 62 : 48; this.cam.updateProjectionMatrix(); }
  setQuality(k) { this.quality = k; const d = devicePixelRatio || 1; this.pr = k === 'alta' ? Math.min(d, 2) : k === 'baja' ? Math.min(d, .75) : Math.min(d, 1.5); this.key.castShadow = k !== 'baja'; this.resize(); }
  adapt(ms) { if (this.quality !== 'auto' || ms > 400 || ms <= 0) return; this.ft += (ms - this.ft) * .06; if (++this.fc < 50) return; this.fc = 0; const top = Math.min(devicePixelRatio || 1, 1.5); let n = this.pr; if (this.ft > 20.5) n = Math.max(.6, n * .86); else if (this.ft < 14 && n < top) n = Math.min(top, n * 1.08); if (this.pr <= .61 && this.ft > 26 && this.key.castShadow) this.key.castShadow = false; if (n !== this.pr) { this.pr = n; this.resize(); } }

  build(i) {
    if (this.rooms[i]) return this.rooms[i]; const c = course(i), L = LOOKS[i], g = new T.Group(), room = buildRoom(i, c, L); g.add(room, drawCourse(c, L)); const mv = c.movers.map(m => { const o = drawMover(m); g.add(o); return o; }), flag = g.getObjectByName('flag');
    // Cuadros mágicos: el lienzo de cada marco enseña el destino con el mismo dibujo en ambos lados
    const pt = []; if (i === 3 || i === 8) { const b = new Builder(), seen = []; for (const p of c.portals) for (const s of [p.a, p.b]) { const m = frame(b, g, p.color + 4 * (p.color % 2), [s.x + Math.sin(s.dir) * .02, s.y + .72, s.z + Math.cos(s.dir) * .02], s.dir, 1.02, 1.36, [0x4a8fd0, 0xd8574a, 0xf0c23a, 0x3fa776][p.color]); m.material.emissiveIntensity = .4; const h = sprite([0x7fb8ff, 0xff9a80, 0xffe08a, 0x8fe0b0][p.color], 2.5, .35); h.position.set(s.x + Math.sin(s.dir) * .25, s.y + .7, s.z + Math.cos(s.dir) * .25); g.add(h); pt.push({ m, h }); } g.add(b.group()); }
    g.visible = false; this.s.add(g); g.traverse(o => { if (o.isMesh && !mv.some(m => m === o || m.children.includes(o))) { o.matrixAutoUpdate = true; } }); return (this.rooms[i] = { g, c, mv, room, flag, pt, L });
  }
  setHole(i) {
    if (this.hole === i) return; if (this.hole >= 0) this.rooms[this.hole].g.visible = false; const R = this.build(i); R.g.visible = true; this.hole = i; this.cur = R; const { cx, cz, W, D } = R.room.userData, b = R.room.userData.box, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2;
    this.key.position.set(x - 6, 19, z + 5); this.key.target.position.set(x, 0, z); const rad = Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 + 2.5; this.key.angle = Math.min(1, Math.atan(rad / 19.5)); this.key.shadow.camera.fov = this.key.angle * 114; this.key.color.set(0xffdca4); this.moon.position.set(cx + 4, 12, cz - 14); this.moon.target.position.set(cx, 0, cz); this.moon.color.set(R.L.sky); this.key.shadow.needsUpdate = true; this.fx.clear();
    const f = new T.Color(R.L.wall).lerp(new T.Color(0x24345a), .72); this.s.fog.color.copy(f); this.r.setClearColor(f);
  }
  movers(k) { const R = this.cur; if (!R) return; const t = k * DT; R.c.movers.forEach((m, i) => { m.pose(t, o6); const o = R.mv[i]; o.position.set(o6[0], o6[1], o6[2]); o.rotation.set(o6[3], o6[4], o6[5]); }); for (const f of R.room.userData.live) f(t); R.pt.forEach((p, i) => { p.h.material.opacity = .28 + Math.sin(t * 2.4 + i) * .1; }); const c = R.flag.userData.cloth.geometry.attributes.position; if (c) R.flag.userData.cloth.rotation.y = Math.sin(t * 1.3) * .18; }
  ball(id, look) { let b = this.balls.get(id); if (b && b.look !== look) { b.dispose(); b = null; } if (!b) { b = new BallView(look); this.balls.set(id, b); this.s.add(b.root); } return b; }
  dropBall(id) { this.balls.get(id)?.dispose(); this.balls.delete(id); }
  render(dt, calm) {
    this.t += dt; const c = this.cam; c.position.copy(this.pos); if (this.shake > 0 && !calm) { const s = this.shake * .07; c.position.x += (Math.random() - .5) * s; c.position.y += (Math.random() - .5) * s; } this.shake = Math.max(0, this.shake - dt * 3.2); c.lookAt(this.look); this.fx.update(dt, this.t, c, this.look); this.r.render(this.s, c);
  }
  occ(k) { U.occ.value += (k - U.occ.value) * .15; if (U.occ.value < .01) U.occ.value = 0; }
  focus(x, y, z) { U.ball.value.set(x, y, z); }
  podium(n) { // tres tambores de terciopelo delante del hoyo final
    if (!n) { if (this.pod) this.pod.visible = false; return; } if (!this.pod) { const b = new Builder(); [[0, .62], [-1.05, .42], [1.05, .26]].forEach(([x, h], i) => { b.add('velvet', cyl(.46, .48, h, 40), [0xb3243a, 0x27609a, 0x2f8a5c][i], [x, 1 + h / 2, -7.6]); b.add('brass', tor(.47, .03, 8, 44), 0xf0bb4a, [x, 1 + h, -7.6], [Math.PI / 2, 0, 0]); b.add('brass', tor(.48, .03, 8, 44), 0xf0bb4a, [x, 1.03, -7.6], [Math.PI / 2, 0, 0]); }); this.pod = b.group(); this.s.add(this.pod); } this.pod.visible = true;
  }
  project(x, y, z, o) { v.set(x, y, z).project(this.cam); o.x = (v.x + 1) / 2 * innerWidth; o.y = (1 - v.y) / 2 * innerHeight; o.ok = v.z < 1; return o; }
  // Retratos de las bolas para la interfaz
  portraits(px = 128) {
    const s = new T.Scene(), c = new T.PerspectiveCamera(26, 1, .05, 10), out = []; s.add(new T.HemisphereLight(0xffffff, 0xc08a60, 1.9)); const d = new T.DirectionalLight(0xfff0d0, 2.6); d.position.set(-1, 2, 2); s.add(d); const oldA = this.r.getClearAlpha(), old = this.r.getClearColor(new T.Color()).clone(); this.r.setPixelRatio(1); this.r.setSize(px, px, false); this.r.setClearColor(0, 0);
    // el lienzo principal no tiene transparencia: se recorta con una pasada a un destino aparte
    const rt = new T.WebGLRenderTarget(px, px, { samples: 4, colorSpace: T.SRGBColorSpace }), buf = new Uint8Array(px * px * 4), cv = document.createElement('canvas'); cv.width = cv.height = px; const g = cv.getContext('2d'); const sh = this.r.shadowMap.enabled; this.r.shadowMap.enabled = false;
    for (let i = 0; i < 8; i++) { const b = new BallView(i); b.hat.children[0].rotation.y = .35; b.ball.rotation.set(.25, .5, 0); s.add(b.root); c.position.set(0, .2, .78); c.lookAt(0, .035, 0); this.r.setRenderTarget(rt); this.r.clear(); this.r.render(s, c); this.r.readRenderTargetPixels(rt, 0, 0, px, px, buf); const im = g.createImageData(px, px); for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) { const a = ((px - 1 - y) * px + x) * 4, e = (y * px + x) * 4, al = buf[a + 3]; for (let k = 0; k < 3; k++) { im.data[e + k] = buf[a + k]; } im.data[e + 3] = al; } g.putImageData(im, 0, 0); out.push(cv.toDataURL()); s.remove(b.root); }
    this.r.setRenderTarget(null); rt.dispose(); this.r.shadowMap.enabled = sh; this.r.setClearColor(old, oldA || 1); this.resize(); return out;
  }
}
export { U, BALLS, LOOKS, T, clamp };
