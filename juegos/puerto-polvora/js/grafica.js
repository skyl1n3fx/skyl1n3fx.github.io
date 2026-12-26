// Calidad por niveles, sombras en dos capas y orden de dibujo. main.js solo llama a mapa(), dibuja() y lento().
import * as T from 'three';
import { U, setNivel, hornea, ruido } from './luz.js';
import { Post } from './post.js';
import { materiales } from './scene.js';

const store = { get() { try { return localStorage.getItem('pp-gfx'); } catch { return null; } }, set(v) { try { localStorage.setItem('pp-gfx', v); } catch {} } };
export const NIVELES = ['auto', 'baja', 'media', 'alta'], NOMBRES = ['Automática', 'Baja', 'Media', 'Alta'];

// Clave de color por mapa: sombras, luces, saturación, contraste y viñeta (los valores de partida salen de arte/). `rincon` tiñe lo que no ve el cielo.
const TONOS = {
  base: { som: [0.92, 0.97, 1.08], alt: [1.03, 1, 0.96], sat: 1.12, con: 0.26, vin: 0.1, rincon: 0x7f8596, tibio: [1.12, 1, 0.86], baja: 0.05, poza: 0, borde: 0xffe8c4, faro: 1, rebote: 0.5, brillo: 0.08, rayo: 0.6 },
  0: { som: [0.95, 0.94, 1.1], alt: [1.03, 1, 0.99], sat: 1.16, con: 0.28, rincon: 0x9a80a2, tibio: [1.1, 0.86, 0.6], baja: 0.1, poza: 0.12, faro: 0.9, rebote: 0.6, rayo: 1 },
  1: { som: [0.87, 0.98, 1.12], alt: [1.05, 1, 0.94], sat: 1.08, con: 0.28, vin: 0.2, rincon: 0x4c6796, tibio: [1.7, 1.7, 1.6], baja: 0.12, poza: 0.47, borde: 0x9fd0ff, faro: 3.4, rebote: 0.35, brillo: 0.13, rayo: 0.5 },
  2: { som: [0.92, 0.97, 1.08], alt: [1.03, 1, 0.97], sat: 1.12, con: 0.18, rincon: 0x9c94a0, tibio: [1.1, 1.04, 0.92], baja: 0.05, borde: 0xfff0d0, faro: 0.8, rebote: 0.7, rayo: 0.5 },
  3: { som: [0.88, 0.97, 1.12], alt: [1.05, 1, 0.97], sat: 1.2, con: 0.36, rincon: 0x5d74a4, tibio: [1.55, 1.05, 0.88], baja: 0.05, borde: 0xffd8c0, faro: 2.6, rebote: 0.4, brillo: 0.1, rayo: 0.8 },
  4: { som: [0.93, 0.98, 1.06], alt: [1.04, 1, 0.95], sat: 1.12, con: 0.28, rincon: 0x7c7a80, tibio: [1.1, 0.99, 0.82], baja: 0.14, faro: 1, rebote: 0.6, rayo: 0.7 },
  5: { som: [0.92, 0.95, 1.12], alt: [1.04, 1, 0.96], sat: 1.14, con: 0.26, rincon: 0x7f86a6, tibio: [1.12, 0.95, 0.74], baja: 0.06, poza: 0.2, faro: 1.1, rebote: 0.6, rayo: 0.7 },
  6: { som: [0.92, 1, 1.06], alt: [1.03, 1, 0.96], sat: 1.16, con: 0.22, rincon: 0x71878c, tibio: [1.08, 1.03, 0.92], baja: 0.12, borde: 0xe8f4f0, faro: 1.5, rebote: 0.5, rayo: 0.35 },
  7: { som: [0.95, 0.98, 1.06], alt: [1.04, 1, 0.94], sat: 1.12, con: 0.2, vin: 0.16, rincon: 0x6a5a50, tibio: [1, 1, 1], baja: 0, borde: 0xffc88a, faro: 1.4, rebote: 0.3, brillo: 0.12, rayo: 0 },
  90: { som: [0.94, 0.97, 1.08], alt: [1.02, 1, 0.98], sat: 1.14, con: 0.24, rincon: 0xa0a0b4, tibio: [1.1, 1, 0.9], baja: 0.04, faro: 0.8, rebote: 0.7, rayo: 0.5 },
};
export const ponTono = (id, t) => (TONOS[id] = { ...TONOS[id], ...t }); // para mapas nuevos

export class Grafica {
  constructor(renderer, scene, cam, vscene, vcam, pide = store.get()) {
    Object.assign(this, { r: renderer, scene, cam, vscene, vcam }); U.lzRuido.value = ruido(); this.post = new Post(); this.pide = NIVELES.includes(pide) ? pide : 'auto'; this.et = null; this.cuadro = 0; this.sombra = null; this.V = new T.Vector3(); this.D = new T.Vector3();
    this.nivel = 0; this.pon(this.pide, false); this.panel();
  }
  // Primer cálculo según el equipo; después, lento() baja un escalón si no alcanza
  sugiere() {
    const gl = this.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), q = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), nucleos = navigator.hardwareConcurrency || 4;
    if (/swiftshader|llvmpipe|software|basic render/i.test(q)) return 1; if (matchMedia('(pointer:coarse)').matches) return nucleos >= 6 ? 2 : 1;
    return /intel|uhd|mali|adreno|powervr/i.test(q) && !/arc/i.test(q) || nucleos < 4 ? 2 : 3;
  }
  pon(pide, guarda = true) { this.pide = pide; if (guarda) store.set(pide); this.aplica(pide === 'auto' ? this.auto ||= this.sugiere() : NIVELES.indexOf(pide)); this.marca?.(); }
  aplica(n) {
    if (n === this.nivel) return; this.nivel = n; setNivel(n); const M = materiales();
    for (const k in M) if (M[k].userData.relieve) M[k].normalMap = n > 1 ? M[k].userData.relieve : null;
    M.glow.color.setScalar(n > 1 ? 3.2 : 1); const vistos = new Set(), v = o => { for (const m of [].concat(o.material || [])) if (!vistos.has(m)) { vistos.add(m); m.needsUpdate = true; } }; this.scene.traverse(v); this.vscene.traverse(v); for (const k in M) M[k].needsUpdate = true;
    if (n < 2) this.post.suelta(); this.post.rayos(n > 2);
    const e = this.et; if (e?.fija && n > 1 && e.fija.mapa.width < this.lado) this.rehaz(); // al subir de nivel, sombra fija más fina
  }
  get lado() { return Math.min(this.nivel > 1 && !matchMedia('(pointer:coarse)').matches ? 4096 : 2048, this.r.capabilities.maxTextureSize); } // sombra fija
  get tope() { return [1, 1.75, 1.25, 1.75][this.nivel]; } // densidad máxima de píxeles
  lento() { if (this.pide !== 'auto' || this.nivel < 2) return false; this.auto = this.nivel - 1; this.aplica(this.auto); this.marca?.(); return true; }

  // Algo del escenario cambió de sitio (un temblor mueve cajas): hay que volver a dibujar la sombra fija
  rehaz() { const e = this.et; if (!e?.fija || !e.root.visible) return; this.suelta(e); this.et = null; this.mapa(e, this.world); }

  mapa(et, world) {
    if (et === this.et) return; if (this.et) this.suelta(this.et); this.et = et; this.world = world; const t = this.t = { ...TONOS.base, ...TONOS[world.id] };
    et.luz ||= hornea(world, et.focos || [], t.faro, t.rebote);
    const sol = et.sol ||= et.root.children.find(o => o.isDirectionalLight); if (!et.fija) this.fija(et, sol); const F = et.fija;
    U.lzVol.value = et.luz.tex; U.lzOri.value.copy(et.luz.ori); U.lzTam.value.copy(et.luz.tam); if (F.mapa) { U.lzSom.value = F.mapa.depthTexture; U.lzSomM.value.copy(F.m); U.lzSomK.value = 1; U.lzTex.value = 1 / F.mapa.width; } else { U.lzSom.value = null; U.lzSomK.value = 0; }
    U.lzSol.value.copy(et.dir); U.lzTibio.value.setRGB(...t.tibio); U.lzBaja.value = t.baja; U.lzRincon.value.set(t.rincon); U.lzBorde.value.set(t.borde); U.lzPoza.value = t.poza; U.lzCielo.value.copy(et.fog.color);
    const p = this.post.u; p.som.value.setRGB(...t.som); p.alt.value.setRGB(...t.alt); p.sat.value = t.sat; p.con.value = t.con; p.vin.value = t.vin; p.brillo.value = t.brillo; p.solC.value.copy(sol.color);
  }
  // El escenario no se mueve: su sombra se dibuja una vez. Desde ahí la luz solo sigue a personajes y objetos, en un mapa chico.
  fija(et, sol) {
    const cosas = new Set((et.items || []).map(i => i.g)), quietos = [], chica = () => { s.mapSize.setScalar(1024); Object.assign(s.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 20, far: 130 }); s.camera.updateProjectionMatrix(); if (!sol.target.parent) et.root.add(sol.target); };
    const vista = ['left', 'right', 'top', 'bottom', 'near', 'far'].reduce((v, k) => ((v[k] = sol.shadow.camera[k]), v), {}), s = sol.shadow; et.dir = sol.position.clone().normalize();
    if (et.propia) { et.fija = { mapa: null, quietos, vista }; return chica(); } // un mapa con luz propia sigue dando sombra entero
    // Lo que se mueve solo (el metro, la grúa) no entra en la sombra fija: se compara el mapa en dos momentos
    const donde = t => { et.tick(t); et.root.updateMatrixWorld(true); const l = new Map(); et.root.traverse(o => o.castShadow && l.set(o, o.matrixWorld.elements.join())); return l; }, antes = donde(1), luego = donde(4.7); for (const [o, m] of luego) if (antes.get(o) !== m) cosas.add(o);
    const junta = o => { if (cosas.has(o)) return; if (o.castShadow && !o.isLight) quietos.push(o); o.children.forEach(junta); }; junta(et.root);
    const fuera = this.scene.children.filter(o => o !== et.root && o.visible).concat([...cosas].filter(o => o.visible)), r = this.r, rt = new T.WebGLRenderTarget(1, 1); fuera.forEach(o => (o.visible = false));
    s.camera.updateProjectionMatrix(); s.mapSize.setScalar(this.lado); r.shadowMap.needsUpdate = true; const f = this.cam.far; this.cam.far = 0.1; this.cam.updateProjectionMatrix(); r.setRenderTarget(rt); r.render(this.scene, this.cam); r.setRenderTarget(null); rt.dispose(); this.cam.far = f; this.cam.updateProjectionMatrix();
    et.fija = { mapa: s.map, m: s.matrix.clone(), quietos, vista }; s.map = null; fuera.forEach(o => (o.visible = true)); quietos.forEach(o => (o.castShadow = false));
    chica();
  }
  // Solo el mapa en uso guarda su sombra fija: cinco de 4096 ocuparían cientos de megas de video
  suelta(et) {
    const s = et.sol.shadow; U.lzSom.value = null; U.lzSomK.value = 0; et.fija.mapa?.dispose(); s.map?.dispose(); s.map = null; et.fija.quietos.forEach(o => (o.castShadow = true)); Object.assign(s.camera, et.fija.vista); s.camera.updateProjectionMatrix(); et.sol.position.copy(et.dir).multiplyScalar(80); et.sol.target.position.set(0, 0, 0); et.sol.target.updateMatrixWorld(); et.fija = null;
  }
  dibuja(arma, ahora = 0) {
    const { r, scene, cam, vscene, vcam, et, post, V, D } = this, con = this.nivel > 1;
    // La luz avanza de a píxeles enteros de sombra para que los bordes no tiemblen
    if (this.nivel > 1 || !(this.cuadro++ % 2)) { const sol = et.sol, paso = 46 / 1024 * 4; cam.getWorldDirection(D); D.y = 0; V.copy(cam.position).addScaledVector(D.normalize(), 13); V.set(Math.round(V.x / paso) * paso, Math.round(V.y / 4) * 4, Math.round(V.z / paso) * paso); sol.target.position.copy(V); sol.position.copy(V).addScaledVector(et.dir, 75); r.shadowMap.needsUpdate = true; }
    if (con) { const s = r.getDrawingBufferSize(post.u.tam.value); post.prepara(s.x, s.y, this.nivel > 2 ? 4 : 2); post.rt.texture.generateMipmaps = !arma; r.setRenderTarget(post.rt); }
    U.lzClaro.value = con ? Math.min(10, 1 / r.toneMappingExposure) : 1; U.lzOjo.value.w = 0; r.clear(); r.render(scene, cam);
    if (arma) { U.lzOjo.value.set(cam.position.x, cam.position.y, cam.position.z, 1); post.rt && (post.rt.texture.generateMipmaps = true); r.clearDepth(); r.render(vscene, vcam); U.lzOjo.value.w = 0; }
    if (!con) return;
    V.copy(cam.position).addScaledVector(et.dir, 100).project(cam); cam.getWorldDirection(D); const f = D.dot(et.dir), m = Math.max(Math.abs(V.x), Math.abs(V.y));
    post.u.sol.value.set(V.x * 0.5 + 0.5, V.y * 0.5 + 0.5, 0); post.u.rayo.value = f > 0.2 ? this.t.rayo * T.MathUtils.smoothstep(f, 0.2, 0.7) * (1 - T.MathUtils.smoothstep(m, 1.1, 1.8)) : 0; post.u.t.value = ahora % 7;
    r.setRenderTarget(null); r.render(post.esc, post.cam);
  }
  // Selector en la pausa
  panel() {
    const antes = document.getElementById('aidl'); if (!antes) return; const l = document.createElement('label'), s = document.createElement('select'), n = document.createElement('small'); l.htmlFor = s.id = 'gfx'; l.textContent = 'Gráficos';
    NIVELES.forEach((v, i) => s.add(new Option(NOMBRES[i], v))); s.onchange = () => { this.pon(s.value); this.cambio?.(); }; antes.before(l, s);
    this.marca = () => { s.value = this.pide; s.options[0].textContent = this.pide === 'auto' ? `Automática (${NOMBRES[this.nivel].toLowerCase()})` : NOMBRES[0]; }; this.marca();
  }
}
