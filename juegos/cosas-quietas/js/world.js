// Escena, luces, objetos instanciados, personajes y efectos.
import * as T from 'three';
import { ShopView } from './shopview.js';
import { propGeo, TINTS } from './props.js';
import { Goblin, Guard, eyesGeo, COLORS } from './people.js';
import { ink, outline, canvasTex, U } from './kit.js';
import { TYPES, DUENDE, SHOPS, W, D, H } from './shops.js';
import { FX } from './fx.js';
import { free } from './phys.js';
const CAP = 40, m = new T.Matrix4(), mb = new T.Matrix4(), q = new T.Quaternion(), q2 = new T.Quaternion(), v = new T.Vector3(), v2 = new T.Vector3(), s = new T.Vector3(), c = new T.Color(), Y = new T.Vector3(0, 1, 0), ax = new T.Vector3(), sph = new T.Sphere(), fr = new T.Frustum(), pm = new T.Matrix4();
const HALO = { lampara: [.38, .34], lampie: [1.32, .5], farol: [.2, .26], candelabro: [.47, .24], casita: [.4, .22], radio: [.22, .18] };
// Dónde lleva los ojitos cada cosa: [alto, adelante, tamaño]
const EYE = { taburete: [.45, .24, 1], silla: [.7, -.17, 1.2], planta: [.17, .2, 1.1], despertador: [.13, .06, .95], farol: [.2, .1, .95], libros: [.17, .15, 1], tetera: [.13, .185, 1.1], lampara: [.4, .19, 1.1], jarron: [.27, .175, 1.1], candelabro: [.21, .035, .8], globo: [.33, .2, 1.1], gramofono: [.09, .21, 1.1], relojpie: [1.32, .185, 1.7], butaca: [.76, -.13, 2], baul: [.16, .265, 1.5], radio: [.16, .11, 1.1], lampie: [1.32, .235, 1.4], maniqui: [1.16, .165, 1.5], espejo: [.86, .03, 1.7], jaula: [.3, .22, 1.1], paraguero: [.24, .165, 1], maleta: [.2, .11, 1.2], escribir: [.17, -.01, 1], oso: [.465, .13, .95], caballito: [.45, .24, 1.3], tambor: [.16, .225, 1.1], trompo: [.2, .19, 1], robot: [.45, .1, .95], tren: [.17, .235, .9], bloques: [.27, .09, .95], pelota: [.24, .225, 1.1], casita: [.34, .21, 1.3], sorpresa: [.14, .155, 1], cohete: [.46, .15, 1], pato: [.335, .15, .9], matrioska: [.325, .1, .85], xilofono: [.1, .15, .9], tentetieso: [.41, .125, .95], elefante: [.39, .24, 1.05], regalo: [.15, .22, 1.2] };
// Postura de una cosa: gira sobre su centro y se apoya siempre en el canto
export function pose(out, o, r, h, sx = 1, sy = 1) { const a = Math.hypot(o.tx, o.tz); q.setFromAxisAngle(Y, o.yaw); if (a > 1e-4) { ax.set(o.tz / a, 0, -o.tx / a); q.premultiply(q2.setFromAxisAngle(ax, a)); } const lift = Math.abs(Math.cos(a)) * h / 2 + Math.abs(Math.sin(a)) * r; v2.set(0, -h / 2 * sy, 0).applyQuaternion(q); v.set(o.x + v2.x, o.y + lift * sy + v2.y, o.z + v2.z); return out.compose(v, q, s.set(sx, sy, sx)); }

export class World {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    const S = this.s = new T.Scene(); S.background = new T.Color(0x17323a); this.cam = new T.PerspectiveCamera(58, 1, .08, 60); this.quality = 'auto'; this.top = Math.min(devicePixelRatio || 1, 1.5); this.pr = this.top; this.ft = 15; this.fc = 0; this.off = [0, 0];
    S.add(this.hemi = new T.HemisphereLight(0x4f8a96, 0x5a3626, 1)); const moon = this.moon = new T.DirectionalLight(0x9fd0d8, 1.25); moon.position.set(-5, 10, 15); moon.target.position.set(0, 0, 1); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 9, bottom: -9, near: 1, far: 34 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .03; moon.shadow.autoUpdate = false; S.add(moon, moon.target);
    this.spots = [...Array(4)].map((_, i) => { const l = new T.SpotLight(0xffe2a6, 0, 13, .43, .55, 1.15); if (!i) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = .25; l.shadow.bias = -.0012; l.shadow.normalBias = .02; } S.add(l, l.target); return l; });
    this.shop = new ShopView(S); this.mats = { inst: ink({ inst: 1, local: 1 }), instLine: outline({ inst: 1 }), local: ink({ local: 1 }), line: outline({ w: .0085 }) };
    this.props = TYPES.map((t, i) => { const g = propGeo(i), a = new T.InstancedBufferAttribute(new Float32Array(CAP * 3), 3); a.setUsage(T.DynamicDrawUsage); g.setAttribute('iTint', a); const o = new T.InstancedMesh(g, this.mats.inst, CAP), l = new T.InstancedMesh(g, this.mats.instLine, CAP); l.instanceMatrix = o.instanceMatrix; o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.castShadow = o.receiveShadow = true; o.frustumCulled = l.frustumCulled = false; o.count = l.count = 0; S.add(o, l); return { o, l, a, g, n: 0, tints: TINTS[t.k].map(h => new T.Color(h)) }; });
    this.gobs = new Map(); this.guards = new Map(); this.fx = new FX(S);
    const blob = canvasTex(64, 64, g => { const k = g.createRadialGradient(32, 32, 2, 32, 32, 31); k.addColorStop(0, 'rgba(18,8,4,.85)'); k.addColorStop(.55, 'rgba(18,8,4,.5)'); k.addColorStop(1, 'rgba(18,8,4,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); }, false);
    this.blobs = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, opacity: .8 }), 260); this.blobs.frustumCulled = false; this.blobs.renderOrder = 1; S.add(this.blobs);
    this.glow = new T.Mesh(this.props[0].g, outline({ color: 0xffd257, w: .026, glow: 1 })); this.glow.visible = false; this.glow.matrixAutoUpdate = false; this.glow.renderOrder = 3; S.add(this.glow);
    const eg = eyesGeo(); this.eyes = [...Array(9)].map(() => { const e = new T.Mesh(eg, this.mats.local); e.visible = false; S.add(e); return e; });
    // Haces de linterna
    const cg = new T.ConeGeometry(1, 1, 28, 1, true).translate(0, -.5, 0).rotateX(-Math.PI / 2); this.beams = [...Array(4)].map(() => { const b = new T.Mesh(cg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: .2 }, t: U.uTime }, vertexShader: 'varying vec3 p; varying vec3 n, e; void main(){ p = position; vec4 mv = modelViewMatrix * vec4(position,1.); n = normalize(normalMatrix * vec3(position.xy, -.35)); e = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }', fragmentShader: 'uniform float k, t; varying vec3 p, n, e; void main(){ float z = p.z, f = pow(abs(dot(normalize(n), e)), 1.6); float a = k * f * pow(1. - z, 1.7) * smoothstep(0., .03, z); a *= .85 + .15 * sin(p.x * 9. + t * .7 + z * 13.); gl_FragColor = vec4(vec3(1., .82, .5) * a, a); }' })); b.visible = false; b.renderOrder = 6; b.frustumCulled = false; S.add(b); return b; });
    this.shakeV = 0; this.suck = new Map(); addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  setQuality(k) { this.quality = k; const d = devicePixelRatio || 1; this.top = k === 'alta' ? Math.min(d, 2) : k === 'baja' ? Math.min(d, .7) : Math.min(d, 1.5); this.pr = this.top; const low = k === 'baja'; this.moon.castShadow = !low; this.spots[0].castShadow = !low; this.low = low; this.resize(); }
  adapt(ms) { if (this.quality !== 'auto' || ms > 400 || ms <= 0) return; this.ft += (ms - this.ft) * .06; if (++this.fc < 45) return; this.fc = 0; let n = this.pr; if (this.ft > 20) n = Math.max(.6, n * .86); else if (this.ft < 13.5 && n < this.top) n = Math.min(this.top, n * 1.07); if (this.pr <= .61 && this.ft > 25) { if (this.moon.castShadow) this.moon.castShadow = false; else if (this.spots[0].castShadow) this.spots[0].castShadow = false; else this.low = true; } if (n !== this.pr) { this.pr = n; this.resize(); } }
  bump(k) { this.shakeV = Math.max(this.shakeV, k); }
  // 1 = tienda encendida al anochecer; 0 = noche de búsqueda, mandan las linternas
  mood(k, dt = 9) { this.md = this.md === undefined ? k : this.md + (k - this.md) * Math.min(1, dt * 1.6); const x = this.md; U.uLampK.value = .19 + .65 * x; this.hemi.intensity = .58 + .34 * x; this.moon.intensity = .62 + .48 * x; U.uRim.value.setRGB(.42 - .1 * x, .4 - .1 * x, .36 - .12 * x); this.r.toneMappingExposure = 1.14; }
  setShop(id) { this.shop.show(id); }
  reset() { for (const g of this.gobs.values()) g.dispose(); this.gobs.clear(); for (const g of this.guards.values()) g.dispose(); this.guards.clear(); this.fx.clear(); }

  /* view: { things: Map, guards: Map, players: Map, guard: bool, mine: {tid, x,y,z,yaw,tx,tz}|null, owners: Map tid→color, target, tk, jar } */
  draw(view, dt, t) {
    U.uTime.value = t; const cam = this.cam, S = SHOPS[this.shop.id]; if (this.shakeV > 0) { this.shakeV = Math.max(0, this.shakeV - dt * 2.4); const k = this.shakeV * this.shakeV * .09; cam.position.x += Math.sin(t * 73) * k; cam.position.y += Math.sin(t * 91) * k; }
    cam.updateMatrixWorld(); pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    // Guardianes, linternas y aspiradoras
    const list = [...view.guards.values()], cx = cam.position.x, cz = cam.position.z; const pull = new Map(); this.suck = pull;
    for (const [id, g] of this.guards) if (!view.guards.has(id) || view.players.get(id)?.c !== g.c) { g.dispose(); this.guards.delete(id); }
    list.sort((a, b) => (b.id === view.me) - (a.id === view.me) || Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz));
    list.forEach((g, i) => {
      const p = view.players.get(g.id); if (!p) return; let rig = this.guards.get(g.id); if (!rig) this.guards.set(g.id, (rig = new Guard(this.s, p.c, this.mats))); const vac = g.fl & 1, stun = g.fl & 2, sp = rig.lx === undefined ? 0 : Math.hypot(g.x - rig.lx, g.z - rig.lz) / Math.max(dt, .004); rig.lx = g.x; rig.lz = g.z; rig.update(g, dt, { speed: Math.min(6, sp), vac, stun, cheer: view.cheer === 'g' ? 1 : 0 });
      const near = Math.hypot(cx - g.x, cz - g.z); rig.root.visible = !(g.id === view.me && near < .75);
      if (i < 4) { const l = this.spots[i], b = this.beams[i], cp = Math.cos(g.pitch), on = stun ? (Math.sin(t * 31) > .2 ? .25 : 0) : 1; g.flash = Math.max(0, (g.flash || 0) - dt * 2.2); l.position.copy(rig.eye); v.set(Math.sin(g.yaw) * cp, Math.sin(g.pitch), Math.cos(g.yaw) * cp); l.target.position.copy(rig.eye).addScaledVector(v, 4); l.intensity = (view.lights ?? 1) * on * (36 + g.flash * 110); l.angle = .43 + g.flash * .2; const len = Math.min(6.5, free(rig.eye.x, rig.eye.y, rig.eye.z, v.x, v.y, v.z, 6.5, S.boxes, 0) + .4); b.visible = on > 0; b.position.copy(rig.eye); b.lookAt(v2.copy(rig.eye).add(v)); b.scale.set(len * .42, len * .42, len); b.material.uniforms.k.value = (g.id === view.me ? .13 : .34) * on + g.flash * .4; }
      if (vac) { this.fx.vac(rig.tip, g.yaw, g.pitch, dt); if (g.aim) { g.pk = Math.min(1, (g.pk || 0) + dt / .95); pull.set(g.aim, { k: g.pk, to: rig.tip }); } else g.pk = 0; } else g.pk = 0;
    });
    for (let i = list.length; i < 4; i++) { this.spots[i].intensity = 0; this.beams[i].visible = false; }
    // Cosas
    for (const p of this.props) p.n = 0; let nb = 0, ne = 0; const seen = new Set(); this.glow.visible = false;
    for (const o of view.things.values()) {
      const own = o.id === view.mine?.tid, w = own ? view.mine : o, T_ = TYPES[o.ty];
      if (o.ty === DUENDE) { if (own && view.jar) continue; seen.add(o.id); let g = this.gobs.get(o.id); if (!g || g.c !== o.v) { g?.dispose(); this.gobs.set(o.id, (g = new Goblin(this.s, o.v, this.mats))); g.sq = -.5; } const sp = g.lx === undefined ? 0 : Math.hypot(w.x - g.lx, w.z - g.lz) / Math.max(dt, .004); g.lx = w.x; g.lz = w.z; g.update(w, dt, { speed: Math.min(8, sp), air: own ? !view.mine.gr : false, cheer: view.cheer === 'd' ? 1 : 0 }); g.root.visible = !(own && view.near); if (nb < 260) { m.makeScale(.5, 1, .5).setPosition(w.x, Math.max(.02, this.floor(w, S) + .012), w.z); this.blobs.setMatrixAt(nb++, m); } continue; }
      const r = T_.r, h = T_.h; if (own ? view.near : o.id !== view.target && Math.hypot(cx - w.x, cz - w.z) < r + .3 && cam.position.y > w.y - .25 && cam.position.y < w.y + h + .25) continue; /* pegado al objetivo solo tapa la vista */ const P = this.props[o.ty], pl = pull.get(o.id), age = t - (o.born ?? 0), pop = !view.guard && age < .4 && o.fresh !== 0 ? 1 + Math.sin(age * 26) * Math.exp(-age * 9) * .4 : 1; let sx = 1 / Math.sqrt(pop), sy = pop, u = w;
      if (own && view.sq) { sy *= 1 + view.sq; sx *= 1 - view.sq * .5; }
      if (pl) { const k = pl.k, e = k * k * k; u = { x: w.x + (pl.to.x - w.x) * e * .8 + (Math.sin(t * 90 + o.id) * .025) * k, y: w.y + (pl.to.y - h / 2 - w.y) * e * .8 + Math.abs(Math.sin(t * 70)) * .03 * k, z: w.z + (pl.to.z - w.z) * e * .8 + (Math.cos(t * 83 + o.id) * .025) * k, yaw: w.yaw + e * 4, tx: w.tx, tz: w.tz }; sy *= 1 + .25 * k - e * .7; sx *= 1 - .15 * k - e * .55; }
      sph.center.set(u.x, u.y + h / 2, u.z); sph.radius = Math.max(r, h) + .5; if (P.n < CAP && fr.intersectsSphere(sph)) { pose(m, u, r, h, sx, sy); P.o.setMatrixAt(P.n, m); const k = P.tints[o.v % P.tints.length]; P.a.array[P.n * 3] = k.r; P.a.array[P.n * 3 + 1] = k.g; P.a.array[P.n * 3 + 2] = k.b; P.n++;
        if (o.id === view.target) { this.glow.visible = true; this.glow.geometry = P.g; this.glow.matrix.copy(m); this.glow.material.uniforms.k.value = .75 + Math.sin(t * 6) * .25; }
        if (nb < 260) { const y = this.floor(u, S); mb.makeScale(r * 2.7, 1, r * 2.7).setPosition(u.x, y + .012, u.z); this.blobs.setMatrixAt(nb++, mb); }
        const hl = HALO[T_.k]; if (hl) this.fx.halo(u.x, u.y + hl[0], u.z, hl[1], .3);
        const oc = view.owners?.get(o.id); if (oc !== undefined && ne < 9) { const e = this.eyes[ne++], K = this.eyeAt(o.ty); q2.copy(q); v.set(0, K[0] * sy, K[1] * sx).applyQuaternion(q2); e.visible = true; e.position.setFromMatrixPosition(m).add(v); e.quaternion.copy(q2); const bl = Math.sin(t * 1.3 + o.id) > .97 || Math.sin(t * .9 + o.id * 2) > .985 ? .1 : 1; const z2 = K[2]; e.scale.set(z2, z2 * bl, z2); } }
    }
    for (let i = ne; i < 9; i++) this.eyes[i].visible = false; for (const [id, g] of this.gobs) if (!seen.has(id)) { g.dispose(); this.gobs.delete(id); }
    for (const P of this.props) { P.o.count = P.n; P.l.count = this.low ? 0 : P.n; P.o.visible = P.n > 0; P.l.visible = P.n > 0 && !this.low; if (P.n) { P.o.instanceMatrix.needsUpdate = true; P.a.needsUpdate = true; } }
    for (const g of list) if (nb < 260) { m.makeScale(1.05, 1, 1.05).setPosition(g.x, .015, g.z); this.blobs.setMatrixAt(nb++, m); } this.blobs.count = nb; this.blobs.instanceMatrix.needsUpdate = true;
    for (const [x, y, z, , k] of S.lamps) this.fx.halo(x, y, z, .95 + k * .25, .26);
    this.moon.shadow.needsUpdate = (this.fr_ = (this.fr_ || 0) + 1) % 3 === 1; /* la luna no se mueve: su sombra, un fotograma de cada tres */ this.fx.update(dt, t, cam); this.r.render(this.s, cam);
  }
  eyeAt(ty) { // apoya los ojos justo sobre la cara delantera de la figura
    const c = (this.eyeC ||= []); if (c[ty]) return c[ty]; const K = EYE[TYPES[ty].k], ray = new T.Raycaster(), M = new T.Mesh(this.props[ty].g, new T.MeshBasicMaterial({ side: T.DoubleSide })), z = []; ray.layers.enableAll();
    for (const x of [-.055, .055]) for (const y of [-.02, .02]) { ray.set(new T.Vector3(x * K[2], K[0] + y * K[2], 3), new T.Vector3(0, 0, -1)); const h = ray.intersectObject(M)[0]; if (h && Math.abs(h.point.z - K[1]) < .3) z.push(h.point.z); }
    return (c[ty] = z.length > 1 ? [K[0], Math.max(...z) + .004 * K[2], K[2]] : K);
  }
  floor(o, S) { let y = 0; for (const b of S.boxes) if (o.x > b[0] && o.x < b[3] && o.z > b[2] && o.z < b[5] && b[4] <= o.y + .06 && b[4] > y) y = b[4]; return y; }
}
export { COLORS };
