// Escena: luces, reflejos, cámara y todo lo que se mueve sobre el agua.
import * as T from 'three';
import { Water, noiseTex } from './water.js';
import { buildHouse, floaters, duck, PODIUM } from './house.js';
import { BoatView, itemGeo, LOOK } from './boats.js';
import { FX } from './fx.js';
import { Builder, sph, cyl, cone, tor, rbox, tube, vmat, canvasTex } from './kit.js';
import { GLSL } from './waves.js';
import { Cull } from './cull.js';
import { ITEMS, CHARS } from './race.js';
const v = new T.Vector3(), v2 = new T.Vector3(), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s1 = new T.Vector3(1, 1, 1);

// Niveles: ligera, media, normal, alta. pr: resolución máxima; sh: mapa de sombras; far y boat: metros desde los que basta el modelo sencillo
const TIER = [{ pr: .8, sh: 0, far: 0, boat: 8, grass: .5 }, { pr: 1, sh: 1024, far: 2, boat: 11, grass: 1 }, { pr: 1.5, sh: 2048, far: 12, boat: 16, grass: 1 }, { pr: 2, sh: 2048, far: 50, boat: 60, grass: 1 }];
export const TIERS = ['ligera', 'media', 'normal', 'alta'];
export class World {
  constructor(canvas, tr) {
    this.tr = tr; const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    const S = this.s = new T.Scene(); S.fog = new T.Fog(0xcfeceb, 130, 560); this.cam = new T.PerspectiveCamera(62, 1, .3, 1400); this.quality = 'auto'; this.q = TIER[2]; this.pr = Math.min(devicePixelRatio || 1, 1.5); this.ft = 16; this.fc = 0;
    S.environment = this.env(); S.environmentIntensity = .5;
    S.add(new T.HemisphereLight(0xe8fbff, 0xd9c19a, .95)); const sun = this.sun = new T.DirectionalLight(0xffedc4, 2.75); this.sd = new T.Vector3(-.5, .95, .5).normalize(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 260 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; S.add(sun, sun.target);
    const tex = noiseTex(); this.water = new Water(S, tr, tex); buildHouse(S, tr, tex, this.water.u); this.cull = new Cull(S, tr); this.fx = new FX(S, this.water.u, tr.len);
    this.boats = new Map(); this.movers(); this.extras(); this.icons = {}; this.resize(); addEventListener('resize', () => this.resize());
    this.shake = 0; this.cp = new T.Vector3(-118, 30, -10); this.cl = new T.Vector3(-118, 15, -70); this.fov = 62; this.cy = 0;
  }
  env() { // cuarto luminoso con ventanas, para los reflejos de la porcelana y el agua
    const s = new T.Scene(), g = new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ vec3 c=mix(vec3(.95,.86,.7),vec3(.42,.74,.92),smoothstep(-.1,.75,d.y)); c=mix(vec3(.22,.55,.56),c,smoothstep(-.35,.02,d.y)); gl_FragColor=vec4(c,1.); }' })); s.add(g);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .4, w = new T.Mesh(new T.PlaneGeometry(9, 17), new T.MeshBasicMaterial({ color: new T.Color(6, 5.6, 4.6) })); w.position.set(Math.cos(a) * 32, 15, Math.sin(a) * 32); w.lookAt(0, 6, 0); s.add(w); }
    const p = new T.PMREMGenerator(this.r), t = p.fromScene(s, .02).texture; p.dispose(); return t;
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  // Primera apuesta según la tarjeta gráfica; después manda lo que se mide
  guess() { const g = this.r.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); return /swiftshader|llvmpipe|basic render|software/i.test(n) ? 0 : /intel|uhd|iris|mali|adreno|powervr|radeon\(tm\) (graphics|vega)/i.test(n) || matchMedia('(pointer: coarse)').matches ? 1 : 2; }
  setQuality(k, last) { this.quality = k; this.cap = 2; this.hold = 6; this.good = 0; this.setTier(k === 'alta' ? 3 : k === 'media' ? 1 : k === 'baja' ? 0 : last ?? this.guess()); }
  setTier(i) {
    this.tier = i; const q = this.q = TIER[i], sh = this.sun.shadow; this.pr = Math.min(devicePixelRatio || 1, q.pr); this.sun.castShadow = !!q.sh; if (q.sh && sh.mapSize.x !== q.sh) { sh.mapSize.set(q.sh, q.sh); sh.map?.dispose(); sh.map = null; }
    this.cull.grass(q.grass); this.resize(); this.onTier?.(i);
  }
  adapt(ms) { // primero ajusta la resolución y, si no alcanza, cambia de nivel
    if (this.quality !== 'auto' || ms > 1500 || ms <= 0) return; this.ft += (Math.min(ms, 150) - this.ft) * .06; this.el = (this.el || 0) + ms; if (++this.fc < 50 && this.el < 1600 || this.fc < 8) return; this.fc = this.el = 0; const top = Math.min(devicePixelRatio || 1, this.q.pr); let n = this.pr;
    if (this.ft > 20.5) { this.good = 0; this.hold = Math.min(60, this.hold * 1.6); if (n > top * .78) n *= .87; else if (this.tier > 0) { this.cap = this.tier - 1; return this.setTier(this.cap); } else n = Math.max(.55, n * .87); }
    else if (this.ft < 17.8 && ++this.good > this.hold) { this.good = 0; if (n < top) n = Math.min(top, n * 1.1); else if (this.tier < this.cap) return this.setTier(this.tier + 1); }
    if (n !== this.pr) { this.pr = n; this.resize(); }
  }

  movers() {
    const S = this.s, tr = this.tr, mt = this.mt = vmat({ roughness: .22, envMapIntensity: .9 });
    // Bombas de baño
    const B = new Builder(), sp = (x, y, z) => { const n = Math.sin(x * 7 + y * 3) + Math.sin(y * 9 - z * 5) + Math.sin(z * 8 + x * 4); return n > .9 ? 0xfff3c4 : n > -.4 ? 0xf79aa0 : 0xf6cf5a; }; B.add(sph(20, 13), sp, 0, 0, 0, null, .98); B.add(tor(.07, 6.3, 5, 22), 0xffffff, 0, 0, 0, [Math.PI / 2, 0, 0], 1.0); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = -.7 + i * .18, r = Math.sqrt(1 - y * y); B.add(sph(10, 7), 0xffffff, Math.cos(a) * r, y, Math.sin(a) * r, null, .13); }
    this.boxI = new T.InstancedMesh(B.geo(), mt, tr.boxes.length); this.boxI.castShadow = true; this.boxI.frustumCulled = false; S.add(this.boxI); this.boxS = tr.boxes.map(() => 1);
    this.soapI = new T.InstancedMesh(itemGeo('jabon'), mt, 24); this.soapI.castShadow = true; this.soapI.frustumCulled = false; S.add(this.soapI);
    this.duckI = new T.InstancedMesh(itemGeo('pato'), mt, 8); this.duckI.castShadow = true; this.duckI.frustumCulled = false; S.add(this.duckI); this.duckV = new Map();
    const D = new Builder(); duck(D, 0, -.35, 0, 0, 1.75); this.fl = floaters(tr); this.flI = new T.InstancedMesh(D.geo(), mt, this.fl.length); this.flI.castShadow = true; this.flI.frustumCulled = false; S.add(this.flI);
    // Chorros: flechas de espuma que corren sobre el agua
    const pos = [], uv = [], st = [], ix = []; for (const p of tr.pads) { const o = pos.length / 3; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 4; j++) { const c = tr.at(p.s + (i / 12 * 2 - 1) * (p.hl + .8), p.d + (j / 4 * 2 - 1) * (p.hw + .3)), L = tr.locate(c.x, c.z, p.s); pos.push(c.x, c.y, c.z); uv.push(j / 4, i / 12); st.push(L.r, L.s); if (i && j) { const k = o + i * 5 + j; ix.push(k, k - 6, k - 1, k, k - 5, k - 6); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('st', new T.Float32BufferAttribute(st, 2)); g.setIndex(ix);
    const pm = new T.ShaderMaterial({ uniforms: this.water.u, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `${GLSL(tr.len)} attribute vec2 st; varying vec2 u; void main(){ u=uv; vec3 p=position; p.y+=swell(p.xz)*st.x+bigH(st.y)+.09; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `uniform float uTime; varying vec2 u; void main(){ float x=abs(u.x-.5)*2.; float k=fract(u.y*3.-uTime*2.6+x*.55); float a=smoothstep(.0,.06,k)*smoothstep(.55,.47,k)*smoothstep(1.,.88,x); float pl=smoothstep(1.,.9,x)*smoothstep(0.,.06,u.y)*smoothstep(1.,.94,u.y); vec3 c=mix(vec3(.93,.36,.02),vec3(1.,.95,.72),a); gl_FragColor=vec4(c,pl*(.9+.1*a));\n#include <colorspace_fragment>\n }` });
    this.pads = new T.Mesh(g, pm); this.pads.frustumCulled = false; this.pads.renderOrder = 2; S.add(this.pads);
    // Destapadores: cuerda y ventosa
    const pg = itemGeo('destapador'); this.plugs = [...Array(3)].map(() => { const o = new T.Mesh(pg, mt), l = new T.Mesh(new T.CylinderGeometry(.07, .07, 1, 6).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0xfff3dc, roughness: .8 })); o.visible = l.visible = false; o.castShadow = true; S.add(o, l); return { o, l, t: 0 }; });
  }
  extras() {
    // Guante de goma del rescate
    const B = new Builder(), Y = 0xf6c52e; B.add(rbox(1.5, 1.5, .8, .38, 4), Y, 0, 0, 0); for (let i = 0; i < 4; i++) B.add(tube([[-.55 + i * .37, -.6, 0], [-.62 + i * .41, -1.3, .1], [-.55 + i * .37, -1.75, .55]], .2, 10, 10), Y); for (let i = 0; i < 4; i++) B.add(sph(10, 8), Y, -.55 + i * .37, -1.75, .55, null, .2); B.add(tube([[.65, 0, 0], [1.15, -.4, .2], [1.1, -1.0, .6]], .22, 10, 10), Y); B.add(sph(10, 8), Y, 1.1, -1, .6, null, .22); B.add(cyl(.95, .62, 1.6, 22), Y, 0, 1.3, 0); B.add(tor(.12, 6.3, 8, 24), 0xe2a51c, 0, 2.05, 0, [Math.PI / 2, 0, 0], .95); B.add(cyl(.5, .5, 60, 14), 0xeeb58e, 0, 31, 0);
    const g = B.geo(); this.gloves = [...Array(3)].map(() => { const o = new T.Mesh(g, this.mt); o.visible = false; this.s.add(o); return o; });
    // Podio de jabones en el jardín
    const P = new Builder(true), F = PODIUM; [[0, 4.6, 0xf7a7a0], [-6.4, 3, 0xbfe6d6], [6.4, 2, 0xf8e3a0]].forEach(([x, h, c], i) => { P.add(rbox(6, h, 5, .9, 5), c, F.x + x, F.y + h / 2, F.z); P.add(rbox(4, .3, 3, .14, 2), 0xffffff, F.x + x, F.y + h, F.z); for (let k = 0; k < 6; k++) P.add(sph(12, 8), 0xffffff, F.x + x + Math.cos(k * 2.1 + i) * 3.2, F.y + .5 + (k % 3) * .5, F.z + 2.6 + Math.sin(k) * .4, null, .35 + (k % 3) * .2); }); this.podium = P.mesh(this.mt); this.podium.name = 'podio'; this.s.add(this.podium);
    this.digits = [1, 2, 3].map((n, i) => { const t = canvasTex(128, 128, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = '#d8412f'; c.font = '104px Shrikhand, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, w / 2 - 4, w / 2 + 4); }, false), o = new T.Mesh(new T.PlaneGeometry(2.4, 2.4), new T.MeshBasicMaterial({ map: t, transparent: true })); o.position.set(F.x + [0, -6.4, 6.4][i], F.y + [2.7, 1.6, 1.1][i], F.z + 2.52); this.s.add(o); return o; });
  }

  // Iconos y retratos dibujados con los mismos modelos del juego
  portraits() {
    const S = 208, rt = new T.WebGLRenderTarget(S, S, { samples: 4 }), sc = new T.Scene(), c = new T.PerspectiveCamera(30, 1, .1, 50), px = new Uint8Array(S * S * 4), out = { chars: [], items: {} };
    sc.environment = this.s.environment; sc.environmentIntensity = .42; sc.add(new T.HemisphereLight(0xffffff, 0xd8c096, .95)); const d = new T.DirectionalLight(0xfff0d0, 1.7); d.position.set(-2, 4, 5); sc.add(d); const G = Array.from({ length: 256 }, (_, i) => Math.round(255 * (i / 255 <= .0031308 ? i / 255 * 12.92 : 1.055 * (i / 255) ** (1 / 2.4) - .055)));
    const shot = () => { this.r.setRenderTarget(rt); this.r.setClearColor(0, 0); this.r.clear(); this.r.render(sc, c); this.r.readRenderTargetPixels(rt, 0, 0, S, S, px); const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = ((S - 1 - y) * S + x) * 4, b = (y * S + x) * 4; for (let k = 0; k < 3; k++) im.data[b + k] = G[px[a + k]]; im.data[b + 3] = px[a + 3]; } g.putImageData(im, 0, 0); return cv.toDataURL(); };
    for (let i = 0; i < CHARS; i++) { const b = new BoatView(sc, i); b.root.rotation.y = .32; c.position.set(0, 2.3, 6.2); c.lookAt(0, 1.72, 0); c.fov = 21; c.updateProjectionMatrix(); out.chars.push(shot()); b.dispose(); }
    for (const k of ITEMS) { const o = new T.Mesh(itemGeo(k), this.mt); o.rotation.set(.25, k === 'ola' ? -.15 : -.6, k === 'destapador' ? -.4 : 0); sc.add(o); c.fov = 30; c.updateProjectionMatrix(); const f = { destapador: [.8, 6.2], pato: [.1, 6.4], jabon: [.05, 5], ola: [.25, 6.6], burbuja: [-.1, 6.4] }[k]; c.position.set(0, f[0] + .6, f[1]); c.lookAt(0, f[0], 0); out.items[k] = shot(); sc.remove(o); }
    this.r.setRenderTarget(null); rt.dispose(); return (this.icons = out);
  }

  boat(id, c) { let b = this.boats.get(id); if (!b) { b = new BoatView(this.s, c); this.boats.set(id, b); } b.dress(c); return b; }
  tag(b, name, color) { // cartelito con el nombre
    if (b.tagName === name + color) return; b.tagName = name + color; if (b.tag) { b.tag.removeFromParent(); b.tag.material.map.dispose(); b.tag.material.dispose(); b.tag = null; } if (!name) return;
    const t = canvasTex(320, 64, (g, w, h) => { g.font = '700 34px Sansita, sans-serif'; const l = Math.min(w - 8, g.measureText(name).width + 34); g.fillStyle = color; g.beginPath(); g.roundRect((w - l) / 2, 6, l, h - 12, 26); g.fill(); g.fillStyle = '#fffdf6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, h / 2 + 2, w - 40); }, false);
    b.tag = new T.Sprite(new T.SpriteMaterial({ map: t, depthWrite: false, fog: false })); b.tag.scale.set(5, 1, 1); b.tag.position.y = 4; b.tag.renderOrder = 8; b.root.add(b.tag);
  }
  ghost(c) { if (c === null) { this.gh?.dispose(); this.gh = null; return null; } if (!this.gh) this.gh = new BoatView(this.s, c).ghost(); this.gh.dress(c); return this.gh; }
  dropBoat(id) { const b = this.boats.get(id); if (b) { this.tag(b, '', ''); b.dispose(); this.boats.delete(id); } }

  things(t, dt, boxOn, soaps, ducks, bigs) {
    const tr = this.tr, H = (x, z, s) => { const L = tr.locate(x, z, s, tmp); return tr.water(x, z, L, t, bigs); };
    let nb = 0; const cam = this.cam.position; tr.boxes.forEach((b, i) => { const k = this.boxS[i] += ((boxOn[i] ? 1 : 0) - this.boxS[i]) * Math.min(1, dt * (boxOn[i] ? 7 : 16)); if (k < .02 || (b.x - cam.x) ** 2 + (b.z - cam.z) ** 2 > 14400) return; this.boxI.setMatrixAt(nb++, m.compose(v.set(b.x, H(b.x, b.z, b.s) + 1.05 + Math.sin(t * 2.4 + i) * .14, b.z), q.setFromEuler(e.set(.3, t * 1.5 + i, .2)), v2.setScalar(k * 1.08))); }); this.boxI.count = nb; this.boxI.instanceMatrix.needsUpdate = true;
    this.soapI.count = Math.min(24, soaps.length); this.duckI.count = Math.min(8, ducks.length); for (let i = 0; i < this.soapI.count; i++) { const o = soaps[i]; o.k = Math.min(1, (o.k || 0) + dt * 4); this.soapI.setMatrixAt(i, m.compose(v.set(o.x, H(o.x, o.z, o.s) + .22, o.z), q.setFromEuler(e.set(Math.sin(t * 2 + i) * .15, o.id + t * .4, Math.cos(t * 1.7 + i) * .15)), v2.setScalar(.95 * o.k))); } this.soapI.instanceMatrix.needsUpdate = true;
    let n = 0; for (const [id, x, z, s, yaw] of ducks) { if (n > 7) break; let d = this.duckV.get(id); if (!d) this.duckV.set(id, d = { x, z, yaw }); const vx = Math.sin(yaw) * 47, vz = Math.cos(yaw) * 47; d.x += vx * dt; d.z += vz * dt; const k = 1 - Math.exp(-dt * 9); d.x += (x - d.x) * k; d.z += (z - d.z) * k; d.yaw = yaw; const y = H(d.x, d.z, s); this.duckI.setMatrixAt(n++, m.compose(v.set(d.x, y + .55 + Math.abs(Math.sin(t * 14)) * .15, d.z), q.setFromEuler(e.set(-.15, yaw, Math.sin(t * 17) * .16)), s1)); if (Math.random() < dt * 50) { this.fx.patch(d.x, tmp.y, d.z, 1.3, .8, tmp.r, tmp.s); this.fx.drop(d.x, y + .2, d.z, (Math.random() - .5) * 5, 3, (Math.random() - .5) * 5, .2, .5); } } for (const id of this.duckV.keys()) if (!ducks.some(d => d[0] === id)) this.duckV.delete(id); this.duckI.instanceMatrix.needsUpdate = true;
    nb = 0; this.fl.forEach((o, i) => { if ((o.x - cam.x) ** 2 + (o.z - cam.z) ** 2 < 14400) this.flI.setMatrixAt(nb++, m.compose(v.set(o.x, H(o.x, o.z, o.s) - .1, o.z), q.setFromEuler(e.set(Math.sin(t * 1.3 + i) * .08, i * 2 + Math.sin(t * .4) * .5, Math.cos(t * 1.1 + i) * .1)), v2.setScalar(o.r / 2))); }); this.flI.count = nb; this.flI.instanceMatrix.needsUpdate = true;
  }
  rope(i, a, b, k) { const p = this.plugs[i % 3]; p.o.visible = p.l.visible = k > 0; if (k <= 0) return; v.set(a.x, a.y + 1.2, a.z); v2.set(b.x, b.y + .9, b.z); const f = Math.min(1, k); v2.lerpVectors(v, v2, f); p.o.position.copy(v2); p.l.position.copy(v).add(v2).multiplyScalar(.5); p.l.lookAt(v2); p.l.scale.set(1, 1, v.distanceTo(v2)); p.o.quaternion.copy(p.l.quaternion); p.o.rotateX(-Math.PI / 2); p.o.scale.setScalar(.75); p.o.rotateX(Math.PI); }
  glove(i, b, k) { const g = this.gloves[i]; g.visible = !!b; if (b) { g.position.set(b.x, b.y + 4 + Math.max(0, k - 1.45) * 26 + Math.max(0, .35 - k) * 60, b.z); g.rotation.y = b.yaw; } }
  render(t, bigs, focus, dt) {
    this.cull.update(this.cam, this.q.far); const c = this.cam.position, pd = Math.hypot(c.x - PODIUM.x, c.z - PODIUM.z); this.podium.visible = pd < 90; this.podium.low = pd > 40; for (const d of this.digits) d.visible = pd < 60; for (const b of this.boats.values()) b.detail(b.root.position.distanceTo(c) > this.q.boat);
    this.water.update(t, bigs); this.fx.update(dt);
    const T1 = this.sun.target.position, st = 124 / this.sun.shadow.mapSize.x * 8; T1.set(Math.round(focus.x / st) * st, focus.y, Math.round(focus.z / st) * st); this.sun.position.copy(T1).addScaledVector(this.sd, 130);
    this.r.render(this.s, this.cam);
  }
}
const tmp = {};
export { LOOK };
