// La mesa: luz de tarde, mantel, cámara con zoom de macro y el desenfoque de fotografía en miniatura.
import * as T from 'three';
import { MAPS } from './maps.js';
import { obstacle, decor } from './food.js';
import { canvas, tex, rng, paint, noise } from './kit.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const SUN = new T.Vector3(-0.62, 0.74, -0.42).normalize();

function weave(g, w, h, n, a) { const d = g.getImageData(0, 0, w, h), p = d.data, r = rng(3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, u = (x % n) / n - 0.5, v = (y % n) / n - 0.5, over = (Math.floor(x / n) + Math.floor(y / n)) % 2, k = (over ? 0.5 - 2 * v * v * 2 - 0.1 : 0.5 - 2 * u * u * 2 - 0.1) * a + (r() - 0.5) * a * 0.5; p[i] += k * 60; p[i + 1] += k * 58; p[i + 2] += k * 50; } g.putImageData(d, 0, 0); }
const GROUND = [
  { // mantel de cuadros vichy en verde oliva
    size: 5.2, rough: 0.95, bump: 0.6, far: '#8a9a52', draw: (g, w) => { g.fillStyle = '#f7f1e6'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(126,146,96,.27)'; g.fillRect(0, 0, w / 2, w); g.fillRect(0, 0, w, w / 2); g.fillStyle = 'rgba(196,92,60,.32)'; for (const q of [0.72, 0.78]) { g.fillRect(w * q, 0, w * 0.012, w); g.fillRect(0, w * q, w, w * 0.012); } weave(g, w, w, 8, 0.9); } },
  { // hoja de cuaderno sobre madera clara
    size: 14, rough: 0.6, bump: 0.25, far: '#b98a55', draw: (g, w) => { const r = rng(11); for (let i = 0; i < 4; i++) { const c = ['#dcb27a', '#e2ba84', '#d6aa70', '#dfb680'][i]; g.fillStyle = c; g.fillRect(i * w / 4, 0, w / 4, w); for (let j = 0; j < 46; j++) { g.strokeStyle = `rgba(150,95,45,${0.05 + r() * 0.13})`; g.lineWidth = 1 + r() * 3; const x = i * w / 4 + r() * w / 4, a = r() * 14; g.beginPath(); for (let y = 0; y <= w; y += 32) g.lineTo(clamp(x + Math.sin(y / w * 6.283 + j) * a, i * w / 4 + 1, (i + 1) * w / 4 - 1), y); g.stroke(); } g.fillStyle = 'rgba(90,50,20,.45)'; g.fillRect(i * w / 4, 0, 3, w); } } },
  { // encimera de piedra verde salvia
    size: 22, rough: 0.35, bump: 0.05, far: '#8fa08c', draw: (g, w) => { const r = rng(5); g.fillStyle = '#9fb09a'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { g.fillStyle = ['rgba(250,248,235,.5)', 'rgba(70,90,72,.4)', 'rgba(200,170,120,.45)', 'rgba(130,150,128,.6)'][i % 4]; const s = 1 + r() * r() * 9; g.beginPath(); g.ellipse(r() * w, r() * w, s, s * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill(); } } },
];

const POST = { // copia, desenfoque en dos pasadas y revelado
  v: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  blur: `varying vec2 u;uniform sampler2D t;uniform vec2 d;uniform float k;vec3 g(vec2 p){vec3 c=texture2D(t,p).rgb;return c.r+c.g+c.b<1e4?min(c,vec3(24.)):vec3(0.);} // un solo píxel infinito mancharía medio cuadro
  void main(){float r=smoothstep(.24,.62,abs(u.y-.47))*k;vec3 c=g(u)*.2;c+=(g(u+d*r)+g(u-d*r))*.16;c+=(g(u+d*r*2.1)+g(u-d*r*2.1))*.12;c+=(g(u+d*r*3.3)+g(u-d*r*3.3))*.08;c+=(g(u+d*r*4.6)+g(u-d*r*4.6))*.04;gl_FragColor=vec4(c,1.);}`,
  final: `varying vec2 u;uniform sampler2D t,b;uniform float k,dim;uniform vec2 px;
  vec3 tone(vec3 c){float s=.8-.04,ds=.15;c*=1.06;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float d=1.-s;float np=1.-d*d/(p+d-s);c*=np/p;float g=1.-1./(ds*(p-np)+1.);return mix(c,vec3(np),g);}
  void main(){vec3 s=texture2D(t,u).rgb,q=texture2D(b,u).rgb;if(!(s.r+s.g+s.b<1e4))s=q;float a=abs(u.y-.47);vec3 c=mix(s,q,smoothstep(.24,.44,a)*step(.001,k));
  c+=max(vec3(0.),q-.72)*vec3(.34,.27,.17); // halo de las luces fuertes
  c=mix(c,c*c*(3.-2.*min(c,vec3(1.))),.22);c*=vec3(1.03,1.,.95);vec2 v=u-.5;c*=1.-dot(v,v)*.42;c*=1.-dim*.35;c=tone(c);
  gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c)),1.);}`,
};

export class World {
  constructor(cv) {
    const gl = this.gl = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = 1.06; gl.info.autoReset = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(30, 1, 1, 420); this.pr = 1; this.high = true; this.frame = 0;
    const sun = this.sun = new T.DirectionalLight('#ffe4bd', 2.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.06; sun.shadow.radius = 3.2; const s = sun.shadow.camera; s.left = -62; s.right = 62; s.top = 46; s.bottom = -46; s.near = 10; s.far = 190; sun.position.copy(SUN).multiplyScalar(90); this.scene.add(sun, sun.target);
    this.scene.add(new T.HemisphereLight('#cdd3ee', '#d8b080', 0.5)); this.scene.environment = this.sky(); this.scene.environmentIntensity = 0.38;
    this.leaves(); this.ground = new T.Group(); this.board = new T.Group(); this.scene.add(this.ground, this.board);
    // Cámara: punto mirado, distancia y objetivos suavizados
    this.at = { x: 0, z: 0, d: 100 }; this.to = { x: 0, z: 0, d: 100 }; this.off = { x: 0, y: 0 }; this.pitch = 1.08; this.tilt = null; this.shake = 0; this.ease = 7; this.ray = new T.Raycaster(); this.v = new T.Vector3(); this.dim = 0;
    const q = this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); q.frustumCulled = false; this.ps = new T.Scene(); this.ps.add(q); this.pc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const mk = (f, u) => new T.ShaderMaterial({ vertexShader: POST.v, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    this.mBlur = mk(POST.blur, { t: { value: null }, d: { value: new T.Vector2() }, k: { value: 1 } }); this.mEnd = mk(POST.final, { t: { value: null }, b: { value: null }, k: { value: 1 }, dim: { value: 0 }, px: { value: new T.Vector2() } });
  }
  sky() { // una ventana grande al atardecer, para los brillos
    const s = new T.Scene(), g = new T.SphereGeometry(20, 24, 16), c = [], a = new T.Color('#f3c58c'), b = new T.Color('#dbe8f2'), p = g.attributes.position, k = new T.Color(); for (let i = 0; i < p.count; i++) { k.lerpColors(a, b, clamp(p.getY(i) / 26 + 0.45, 0, 1)); c.push(k.r, k.g, k.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const pane = (x, y, z, w, h, l) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(l, l * 0.88, l * 0.68), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; for (const i of [-1, 1]) for (const j of [-1, 1]) pane(-10 + i * 1.7, 11 + j * 2, -7 - i * 2.2, 3.4, 3.4, 13); pane(9, 9, 9, 5, 3, 3);
    const m = new T.PMREMGenerator(this.gl), e = m.fromScene(s, 0.02).texture; m.dispose(); return e;
  }
  leaves() { // ramas fuera de cuadro: solo se ve su sombra moteada moviéndose por las esquinas
    const n = 460, g = new T.CircleGeometry(1, 7), m = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide }), im = this.leaf = new T.InstancedMesh(g, m, n); im.castShadow = true; im.frustumCulled = false; const r = rng(77), q = new T.Object3D(); this.leafAt = [];
    for (let i = 0; i < n; i++) { const side = i % 3, a = side === 0 ? [mix(-66, -20, r()), mix(-44, -28, r() * r())] : side === 1 ? [mix(34, 62, r()), mix(-44, 6, r())] : [mix(-64, -42, r()), mix(8, 44, r())]; const h = 26 + r() * 8; q.position.set(a[0] + SUN.x / SUN.y * h, h, a[1] + SUN.z / SUN.y * h); q.rotation.set(-1.2 + r() * 0.8, r() * 6, r()); const s = 0.55 + r() * 0.75; q.scale.set(s * 0.62, s * 1.35, 1); q.updateMatrix(); im.setMatrixAt(i, q.matrix); } this.scene.add(im);
  }
  load(n) {
    if (this.map === n) return; this.map = n; const dump = g => { g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); g.clear(); }; dump(this.ground); dump(this.board); const M = MAPS[n], G = GROUND[n]; this.scene.background = new T.Color(G.far);
    const t = this.tex ||= {}, map = t[n] ||= tex(canvas(1024, 1024, G.draw)), S = 260; map.repeat.set(S / G.size, S / G.size);
    const m = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: G.bump * 2, roughness: G.rough }), g = new T.PlaneGeometry(S, S, 130, 130); g.rotateX(-Math.PI / 2);
    if (n === 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z * 1.1), k = clamp((d - 33) / 16, 0, 1); p.setY(i, -k * (0.75 + Math.sin(x * 0.17 + z * 0.09 + Math.sin(z * 0.11) * 2) * 0.5 + (noise(x * 0.06, 1, z * 0.06) - 0.5) * 0.5)); } g.computeVertexNormals(); }
    const f = new T.Mesh(g, m); f.receiveShadow = true; this.ground.add(f); if (n) this.sheet(n);
    M.obstacles.forEach((o, i) => { const q = obstacle(o.look, i, n); if (o.x1 !== undefined) { q.position.set((o.x1 + o.x2) / 2, 0, (o.z1 + o.z2) / 2); q.rotation.y = -Math.atan2(o.z2 - o.z1, o.x2 - o.x1); const L = Math.hypot(o.x2 - o.x1, o.z2 - o.z1); if (o.look !== 'lapiz') { const w = o.look === 'tenedor' ? 7.4 : 6.2; q.children.forEach(c => { c.position.x = o.look === 'tenedor' ? -1.5 : -0.5; }); q.scale.setScalar((L + 1.4) / w); } } else { q.position.set(o.x, 0, o.z); q.rotation.y = i * 1.1 + 0.4; } this.board.add(q); });
    for (const [q, x, z, a, s] of decor(n)) { q.position.set(x, n === 0 ? -0.6 : 0, z); q.rotation.y = a; q.scale.setScalar(s); this.board.add(q); } this.sun.shadow.needsUpdate = true;
  }
  sheet(n) { // sobre qué se juega: cuaderno de puntos o tabla de cortar
    const R = 31.5, W = 2048; let map; if (n === 1) map = tex(canvas(W, W, (g, w) => { g.fillStyle = '#fdf7e8'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(110,140,150,.55)'; for (let y = 24; y < w; y += 42) for (let x = 24; x < w; x += 42) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); } g.strokeStyle = 'rgba(210,80,60,.5)'; g.lineWidth = 4; g.beginPath(); g.moveTo(170, 0); g.lineTo(170, w); g.stroke(); weave(g, w, w, 5, 0.18); }));
    else map = tex(canvas(W, W, (g, w) => { const r = rng(21); g.fillStyle = '#eccb95'; g.fillRect(0, 0, w, w); for (let b = 0; b < 9; b++) { g.fillStyle = ['rgba(255,235,195,.35)', 'rgba(190,130,70,.16)', 'rgba(230,180,110,.3)'][b % 3]; g.fillRect(0, b * w / 9, w, w / 9); for (let j = 0; j < 34; j++) { g.strokeStyle = `rgba(165,105,50,${0.06 + r() * 0.12})`; g.lineWidth = 1 + r() * 4; const y = (b + r()) * w / 9; g.beginPath(); for (let x = 0; x <= w; x += 40) g.lineTo(x, y + Math.sin(x * 0.004 + j) * 8); g.stroke(); } g.fillStyle = 'rgba(120,70,30,.3)'; g.fillRect(0, b * w / 9, w, 3); } for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(130,80,40,.16)'; g.lineWidth = 2; const x = r() * w, y = r() * w, a = r() * 0.8 - 0.4, l = 60 + r() * 220; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,252,240,${r() * 0.35})`; const a = r() * 6.28, q = w * (0.36 + r() * 0.13); g.beginPath(); g.arc(w / 2 + Math.cos(a) * q, w / 2 + Math.sin(a) * q, r() * 7, 0, 7); g.fill(); } }));
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping; const g = n === 1 ? new T.BoxGeometry(R * 2, 0.24, R * 2) : new T.CylinderGeometry(R, R, 0.5, 96), m = new T.MeshStandardMaterial({ map, roughness: n === 1 ? 0.85 : 0.6 }), side = new T.MeshStandardMaterial({ color: n === 1 ? '#f0e6cc' : '#c08a4a', roughness: 0.8 }), k = new T.Mesh(g, n === 1 ? [side, side, m, side, side, side] : [side, m, side]); k.position.y = n === 1 ? -0.12 : -0.25; k.receiveShadow = k.castShadow = true; this.ground.children[0].position.y = n === 1 ? -0.24 : -0.5; this.ground.add(k);
  }
  size(w, h, pr) { this.w = w; this.h = h; this.pr = pr; this.gl.setPixelRatio(pr); this.gl.setSize(w, h, false); this.cam.aspect = w / h; if (this.rt) { const a = Math.max(2, Math.round(w * pr)), b = Math.max(2, Math.round(h * pr)); this.rt.setSize(a, b); this.ra.setSize(a >> 1, b >> 1); this.rb.setSize(a >> 1, b >> 1); } }
  setHigh(on) { this.high = on; this.sun.castShadow = on; if (on && !this.rt) { const o = { type: T.HalfFloatType, colorSpace: T.LinearSRGBColorSpace }; this.rt = new T.WebGLRenderTarget(4, 4, { ...o, samples: 4 }); this.ra = new T.WebGLRenderTarget(4, 4, o); this.rb = new T.WebGLRenderTarget(4, 4, o); } if (this.w) this.size(this.w, this.h, this.pr); }
  fit(r = 27.5) { const t = Math.tan(this.cam.fov * Math.PI / 360), a = this.w / this.h; return Math.max(r / t * 0.94, r / t / a * 1.02); } // distancia para ver el tablero entero
  // Encuadre para que todo el tablero quede entre los píxeles `top` y `low`, sin que lo tape el marcador
  fitTo(top, low, side = 1.02) {
    const t = Math.tan(this.cam.fov * Math.PI / 360), p = 1.1, g = y => { const k = (y / this.h * 2 - 1) * t; return k / (Math.sin(p) + k * Math.cos(p)); }, a = g(top), b = g(low), Z0 = -25.5, Z1 = 24.2;
    const d = Math.max((Z1 - Z0) / (b - a), 27.5 / t / (this.w / this.h) * side); this.far = d; return { d, x: 0, z: (Z0 - a * d + Z1 - b * d) / 2 };
  }
  bound() { const m = this.fit(), t = this.to; t.d = clamp(t.d, 17, Math.max(m, this.far || 0) * 1.1); const k = clamp(1.15 - t.d / m, 0, 1), R = 30 * Math.min(1, k * 1.5 + 0.12); const l = Math.hypot(t.x, t.z); if (l > R) { t.x *= R / l; t.z *= R / l; } }
  update(dt, now) {
    const k = 1 - Math.exp(-dt * this.ease), a = this.at, b = this.to; for (const q in b) a[q] += (b[q] - a[q]) * k; this.shake = Math.max(0, this.shake - dt * 2.2);
    const m = this.fit(), p = this.pitch = this.tilt ?? mix(0.84, 1.1, clamp((a.d - 20) / (m * 0.75 - 20), 0, 1)), j = this.shake * this.shake * a.d * 0.012, sx = Math.sin(now * 61) * j, sz = Math.sin(now * 73 + 1) * j;
    this.cam.position.set(a.x + sx, Math.sin(p) * a.d, a.z + Math.cos(p) * a.d + sz); this.cam.lookAt(a.x + sx, 0, a.z + sz); if (this.off.x || this.off.y) this.cam.setViewOffset(this.w, this.h, this.off.x * this.w, this.off.y * this.h, this.w, this.h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    this.leaf.position.set(Math.sin(now * 0.7) * 0.5 + Math.sin(now * 1.9) * 0.14, 0, Math.cos(now * 0.5) * 0.4);
  }
  render() {
    const gl = this.gl; this.frame++; gl.info.reset(); if (!this.high) { gl.setRenderTarget(null); gl.render(this.scene, this.cam); return; }
    gl.shadowMap.autoUpdate = false; if (this.frame % 2 || this.frame < 5) gl.shadowMap.needsUpdate = true; const u = this.mBlur.uniforms, k = clamp(1.5 - this.at.d / 95, 0.4, 1.1) * (this.soft ?? 1), q = this.quad, r = (m, t) => { q.material = m; gl.setRenderTarget(t); gl.render(this.ps, this.pc); };
    gl.setRenderTarget(this.rt); gl.render(this.scene, this.cam); u.k.value = k; u.t.value = this.rt.texture; u.d.value.set(0.0042 * this.h / this.w, 0); r(this.mBlur, this.ra); u.t.value = this.ra.texture; u.d.value.set(0, 0.0042); r(this.mBlur, this.rb);
    const e = this.mEnd.uniforms; e.t.value = this.rt.texture; e.b.value = this.rb.texture; e.k.value = k; e.dim.value = this.dim; r(this.mEnd, null);
  }
  pick(px, py, y = 0) { const v = this.v.set(px / this.w * 2 - 1, 1 - py / this.h * 2, 0.5).unproject(this.cam), c = this.cam.position, t = (y - c.y) / (v.y - c.y); return { x: c.x + (v.x - c.x) * t, z: c.z + (v.z - c.z) * t }; }
  project(x, y, z) { const v = this.v.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
}
