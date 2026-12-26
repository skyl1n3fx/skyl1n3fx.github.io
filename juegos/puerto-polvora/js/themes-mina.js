// Decorado de La Mina: roca tallada, vetas de cobre, entibado, rieles y faroles.
// La luz de los faroles se calcula una vez y se guarda en una textura: alumbran cincuenta por el precio de uno, y con sombras de roca.
import * as T from 'three';
import { PISOS } from './maps-mina.js';

const V = (x, y, z) => new T.Vector3(x, y, z), VERDE = 0x3fc79a, NARANJA = 0xf08a35, FUEGO = [1, 0.56, 0.22], N = 64, CAPAS = [1.3, 5.6, 10.5];
export const theme = {
  propia: true, // su luz horneada y sus sombras son suyas; ver grafica.js
  sun: V(0.26, 0.92, 0.22).normalize(), light: [0xe6f0ff, 5], hemi: [0xf4e6d2, 0xb8967a, 3.4], fog: [0x17130f, 14, 95], exposure: 1.12, key: [0xffd09a, 2.7], fill: [0xc9a988, 0x6a4a32, 1.5], ground: ['sand', 0x8a6f55],
  sky: { low: 0xbcd4e4, mid: 0x9cc4e0, top: 0x7fb2da, glow: 0xffffff, disc: 2, stars: 0, clouds: 0xffffff, cover: 0.6, aurora: 0 },
  tour: (t, cam, to) => { const a = t * 0.7 + 2.2; cam.set(Math.cos(a) * 12, 10.8 + Math.sin(t * 1.3) * 0.5, Math.sin(a) * 12); to.set(-Math.cos(a) * 3, 3.6, -Math.sin(a) * 3); },
  mats: (base, tex, world) => (mats ||= materiales(base, tex, world)),
};
let mats = null; const uCasco = { value: 1 }, uT = { value: 0 };
const libre = (world, x, p, z) => x >= -32 && x < 32 && z >= -32 && z < 32 && (p > 3 ? x >= -5 && x < 4 && z >= -5 && z < 4 : !world.roca[p][(z + 32) * N + x + 32]);
const azar = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
const giro = l => l.flatMap(o => [o, o.map((v, i) => (i === 0 || i === 2 ? -v : v))]);

// Marcos de madera en las galerías; de uno de cada dos cuelga un farol
const TUNEL = [[-25, -2, -12, 2, 0], [-29, -22, -25, -5, 0], [-26, 3, -22, 23, 0], [-25, -27, -9, -23, 0], [-22, 23, -9, 27, 0], [-30, 5, -16, 8, 2], [-23, -20, -20, 5, 2], [-20, -23, -9, -20, 2], [-3, -17, 3, -12, 0], [-17, 20, -14, 23, 0]];
function marcos(world) {
  const l = [];
  for (const [a, b, c, d, p] of TUNEL) for (const s of [1, -1]) {
    const X = c - a > d - b, L = X ? c - a : d - b, n = Math.max(1, Math.round(L / 3.4));
    for (let i = 0; i < n; i++) { const m = (X ? a : b) + Math.floor((i + 0.5) * L / n) + 0.5, lados = X ? [[m, b - 0.5], [m, d + 0.5]] : [[a - 0.5, m], [c + 0.5, m]]; if (lados.some(([x, z]) => libre(world, Math.floor(s * x), p, Math.floor(s * z)))) continue;
      l.push({ X, s, x0: X ? s * m : Math.min(s * a, s * c), x1: X ? s * m : Math.max(s * a, s * c), z0: X ? Math.min(s * b, s * d) : s * m, z1: X ? Math.max(s * b, s * d) : s * m, y: PISOS[p][0], h: 3.55, farol: i % 2 === 0 }); }
  }
  return l;
}
// Faroles: x, y, z, alcance, fuerza, color
function luces(world) {
  const l = marcos(world).filter(m => m.farol).map(m => [(m.x0 + m.x1) / 2, m.y + m.h - 0.62, (m.z0 + m.z1) / 2, 11, 2.3, FUEGO]);
  l.push(...giro([[-15.4, 6.6, -4.6, 15, 3, FUEGO], [-15.4, 6.6, 11.5, 13, 2.6, FUEGO], [-4, 6.7, -15.4, 15, 3, FUEGO], [9.5, 6.7, -15.4, 13, 2.6, FUEGO], [-11.4, 2.5, -5.6, 13, 2.8, FUEGO], [-7.6, 2.5, -11.4, 12, 2.2, FUEGO], [-2, 10.4, -8.9, 15, 2.6, FUEGO], [-11, 10.4, -6.9, 14, 2.4, FUEGO], [-19.6, 10.6, -6, 13, 2.6, FUEGO], [0, 2.9, -2.35, 11, 2.4, FUEGO],
    [-5.5, 5.9, -23, 14, 3.2, FUEGO], [4.6, 2.7, -20.5, 11, 2.2, FUEGO], [9.8, 6.9, -20.5, 10, 2, FUEGO], [-15, 2.7, 17, 11, 2.8, FUEGO], [-28, 6.8, 12.5, 11, 2.4, FUEGO], [-29.6, 2.2, 18.6, 8, 1.8, FUEGO], [-9.6, 2.5, 13.4, 8, 1.6, FUEGO],
    [-9.8, 1, -8.4, 9, 1.5, [0.18, 0.95, 0.65]], [-23.8, 1, 26.4, 6, 0.9, [0.18, 0.95, 0.65]], [-28.6, 1, -26, 6, 0.9, [0.2, 0.95, 0.65]]]));
  return l;
}

// ---------- Luz guardada: tres alturas de 64 x 64 m; a la izquierda el color, a la derecha de dónde viene ----------
function hornear(world) {
  const W = N * 2, H = N * 3, col = new Float32Array(N * H * 3), dir = new Float32Array(N * H * 3), aire = (x, y, z) => { const p = y >= 14 ? 4 : y >= 8 ? 3 : y >= 4 ? 2 : y >= 3.4 ? 1 : 0; return libre(world, Math.floor(x), p, Math.floor(z)); };
  for (const [lx, ly, lz, R, I, c] of luces(world)) for (let k = 0; k < 3; k++) { const y = CAPAS[k], dy = ly - y; if (Math.abs(dy) >= R) continue;
    for (let z = Math.max(-32, Math.floor(lz - R)); z < Math.min(32, lz + R); z++) for (let x = Math.max(-32, Math.floor(lx - R)); x < Math.min(32, lx + R); x++) {
      const dx = lx - x - 0.5, dz = lz - z - 0.5, d = Math.hypot(dx, dy, dz); if (d > R || !aire(x, y, z)) continue; let ve = 1; const n = Math.ceil(d / 0.45); for (let i = 1; i < n; i++) if (!aire(lx - dx * i / n, ly - dy * i / n, lz - dz * i / n)) { ve = 0.05; break; }
      const f = I * ve * (1 - d * d / R / R) ** 2 / (1 + d * d * 0.13) * 1.55, q = ((k * N + z + 32) * N + x + 32) * 3, u = f / Math.max(d, 0.4); for (let i = 0; i < 3; i++) col[q + i] += f * c[i]; dir[q] += dx * u; dir[q + 1] += (dy + 0.4) * u; dir[q + 2] += dz * u; } }
  // Rebote: la luz se reparte entre celdas vecinas y llena la roca contigua, para que el borde no salga negro
  for (let paso = 0; paso < 3; paso++) for (const [A, m] of [[col, 0.5], [dir, 0]]) { const o = Float32Array.from(A); for (let k = 0; k < 3; k++) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const q = (k * N + z) * N + x, a = aire(x - 32, CAPAS[k], z - 32); let n = 0; const s = [0, 0, 0]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + i >= 0 && x + i < N && z + j >= 0 && z + j < N && (aire(x + i - 32, CAPAS[k], z + j - 32) || paso)) { n++; for (let e = 0; e < 3; e++) s[e] += o[((k * N + z + j) * N + x + i) * 3 + e]; } if (n) for (let e = 0; e < 3; e++) A[q * 3 + e] = a ? o[q * 3 + e] * (1 - m * 0.5) + s[e] / n * m * 0.5 : s[e] / n; } }
  const out = new Uint16Array(W * H * 4), h = T.DataUtils.toHalfFloat, uno = h(1);
  for (let y = 0; y < H; y++) for (let x = 0; x < N; x++) { const q = (y * N + x) * 3, a = (y * W + x) * 4, b = a + N * 4, l = Math.hypot(dir[q], dir[q + 1], dir[q + 2]) || 1; for (let e = 0; e < 3; e++) { out[a + e] = h(col[q + e]); out[b + e] = h(dir[q + e] / l); } out[a + 3] = out[b + 3] = uno; }
  const t = new T.DataTexture(out, W, H, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

function materiales(base, tex, world) {
  const uL = { value: hornear(world) }, veta = `
    vec3 q=vW;float g=map2.r-.75,a=abs(sin(q.x*.29+q.z*.21+1.7*sin(q.y*.5+q.x*.19)+.9*sin(q.z*.43+q.y*.2))+g*.35),o=abs(sin(q.x*.23-q.z*.31+1.5*sin(q.y*.62+q.z*.17+2.)+.8*sin(q.x*.51))+g*.35),muro=1.-.75*smoothstep(.6,.9,vWN.y);
    float ma=smoothstep(-.15,.35,sin(q.x*.17+1.)+sin(q.z*.15+q.y*.1)*.8),mo=smoothstep(-.1,.4,sin(q.z*.19+2.)+sin(q.x*.13-1.)*.8);verde=smoothstep(.17,.07,a)*ma*muro;naranja=smoothstep(.15,.06,o)*mo*muro*(1.-verde);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.42,.27)*(.6+map2.r*.7),verde);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.25,.045)*(.55+map2.r*.7),naranja);`;
  const vestir = (m, roca) => { const u = m.userData; m.userData = {}; const o = m.clone(); m.userData = u; o.normalMap = null; o.onBeforeCompile = s => { Object.assign(s.uniforms, { uL, uCasco, uTm: uT });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vWN;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wM=vec4(transformed,1.);vec3 wN=normal;
      #ifdef USE_INSTANCING
      wM=instanceMatrix*wM;wN=mat3(instanceMatrix)*wN;
      #endif
      vW=(modelMatrix*wM).xyz;vWN=normalize(mat3(modelMatrix)*wN);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW,vWN;uniform sampler2D uL;uniform float uCasco,uTm;float verde=0.,naranja=0.;
      vec2 celda(vec3 p,float k){return vec2(clamp((p.x+32.)/64.,.008,.992)*.5,(clamp((p.z+32.)/64.,.008,.992)+k)/3.);}
      vec3 farol(vec3 p,vec3 n){float k=p.y<${CAPAS[1].toFixed(1)}?clamp((p.y-${CAPAS[0].toFixed(1)})/${(CAPAS[1] - CAPAS[0]).toFixed(1)},0.,1.):1.+clamp((p.y-${CAPAS[1].toFixed(1)})/${(CAPAS[2] - CAPAS[1]).toFixed(1)},0.,1.);
        k=p.y>3.6&&p.y<5.6?1.:p.y<=3.6?0.:k;float i=min(floor(k),1.),f=k-i;vec2 a=celda(p,i),b=celda(p,i+1.),e=vec2(.5,0.);
        vec3 c=mix(texture2D(uL,a).rgb,texture2D(uL,b).rgb,f),d=mix(texture2D(uL,a+e).rgb,texture2D(uL,b+e).rgb,f);return c*(.3+.95*max(dot(n,normalize(d+vec3(0.,.001,0.))),0.));}`)
      .replace('#include <color_fragment>', '#include <color_fragment>' + (roca ? '\n{vec3 map2=texture2D(map,vMapUv).rgb;' + veta + '}' : ''))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {vec3 n=normalize(vWN);reflectedLight.indirectDiffuse*=vec3(.075,.095,.14);vec3 v=normalize(vViewPosition);float l=length(vViewPosition),haz=smoothstep(.72,.98,v.z)+.14;
      reflectedLight.directDiffuse+=diffuseColor.rgb*(farol(vW+n*.45,n)*(1.+.05*sin(uTm*7.+vW.x*.4+vW.z*.3))+vec3(1.,.74,.46)*uCasco*haz*.8*(.35+.65*max(dot(normal,v),0.))/(1.+l*l*.022));
      totalEmissiveRadiance+=vec3(.02,.30,.19)*verde*.22+vec3(.55,.17,.03)*naranja*.16;}`); };
    o.customProgramCacheKey = () => 'mina' + (roca ? 'r' : ''); return o; };
  const o = {}; for (const k in base) o[k] = k === 'glow' ? base[k] : vestir(base[k]);
  const piedra = tex(512, (g, s) => { g.fillStyle = '#cfcac4'; g.fillRect(0, 0, s, s); for (let i = 0; i < 1500; i++) { const x = azar(i, 1, 2) * s, y = azar(i, 3, 4) * s, r = 3 + azar(i, 5, 6) * 26, v = azar(i, 7, 8) < 0.5 ? '40,30,24' : '255,246,232'; g.fillStyle = `rgba(${v},${azar(i, 9, 1) * 0.075})`; g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(x + Math.cos(k * 1.3 + i) * r * (0.6 + azar(i, k, 1) * 0.6), y + Math.sin(k * 1.3 + i) * r * (0.6 + azar(i, k, 2) * 0.6)); g.fill(); } for (let i = 0; i < 26; i++) { let x = azar(i, 2, 1) * s, y = azar(i, 4, 3) * s, a = azar(i, 6, 5) * 6; g.strokeStyle = `rgba(30,20,14,${0.2 + azar(i, 1, 1) * 0.35})`; g.lineWidth = 1 + azar(i, 8, 1) * 2.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += azar(i, k, 7) - 0.5; g.lineTo(x += Math.cos(a) * 24, y += Math.sin(a) * 24); } g.stroke(); } });
  o.roquerio = vestir(new T.MeshStandardMaterial({ map: piedra, vertexColors: true, roughness: 0.94 }), true); delete o.cobble; delete o.snow; o.liso = vestir(new T.MeshStandardMaterial({ roughness: 0.8 }));
  o.cristal = new T.MeshStandardMaterial({ roughness: 0.25, emissive: 0xffffff, emissiveIntensity: 0.3 }); o.cristal.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=diffuseColor.rgb;'); };
  return o;
}

// ---------- Roca: las caras que dan al aire, con los vértices corridos como si la hubieran picado ----------
function tallar(world, b) {
  const cara = [], suelo = new Set(), key = (x, y, z) => x + ',' + y + ',' + z, filas = [[0, 1.1, 2.25, 3.4], [3.4, 4], [4, 5.3, 6.65, 8], [8, 9.5, 11, 12.5, 14], [14, 15.6, 17.2]];
  for (let p = 0; p < 5; p++) for (let z = -32; z < 32; z++) for (let x = -32; x < 32; x++) { if (!libre(world, x, p, z)) continue; const Y = filas[p], y0 = Y[0], y1 = Y.at(-1);
    for (const [i, j, a, c] of [[1, 0, [x + 1, z + 1], [x + 1, z]], [-1, 0, [x, z], [x, z + 1]], [0, 1, [x, z + 1], [x + 1, z + 1]], [0, -1, [x + 1, z], [x, z]]]) if (!libre(world, x + i, p, z + j)) for (let k = 0; k < Y.length - 1; k++) cara.push([[c[0], Y[k], c[1]], [a[0], Y[k], a[1]], [a[0], Y[k + 1], a[1]], [c[0], Y[k + 1], c[1]], -1]);
    if (p && !libre(world, x, p - 1, z)) { cara.push([[x, y0, z + 1], [x + 1, y0, z + 1], [x + 1, y0, z], [x, y0, z], 1]); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) suelo.add(key(x + i, y0, z + j)); }
    if (p < 4 && !libre(world, x, p + 1, z)) cara.push([[x, y1, z], [x + 1, y1, z], [x + 1, y1, z + 1], [x, y1, z + 1], 0]); }
  const mover = ([x, y, z]) => { const s = suelo.has(key(x, y, z)), dx = (azar(x, y, z) - 0.5) * 0.42, dz = (azar(z, y, x) - 0.5) * 0.42, r = azar(x + 9, y, z - 4); let dy = 0; if (!s && y) dy = y === 14 ? r * 1.7 * (0.6 + 0.5 * Math.sin(x * 0.4) * Math.cos(z * 0.37)) : y === 3.4 || y === 8 ? r * 0.42 : (r - 0.5) * 0.5; return V(x + dx, y + dy, z + dz); };
  const tri = (p, q, r, tinte) => { const n = V().subVectors(q, p).cross(V().subVectors(r, p)).normalize(), k = b.p.length / 3, X = Math.abs(n.x), Y = Math.abs(n.y), Z = Math.abs(n.z), m = V().add(p).add(q).add(r).divideScalar(3), t = 0.82 + azar(m.x, m.y, m.z) * 0.36, e = 0.5 + 0.5 * Math.sin(m.y * 1.5 + Math.sin(m.x * 0.3) + m.z * 0.12), c = new T.Color(0x6c645d).lerp(new T.Color(0x92806f), e).multiplyScalar(t * (tinte || 1));
    for (const v of [p, q, r]) { b.p.push(v.x, v.y, v.z); b.n.push(n.x, n.y, n.z); b.c.push(c.r, c.g, c.b); Y > X && Y > Z ? b.u.push(v.x / 4, v.z / 4) : X > Z ? b.u.push(v.z / 4, v.y / 4) : b.u.push(v.x / 4, v.y / 4); } b.i.push(k, k + 1, k + 2); };
  const quad = (l, f, tinte) => { const [p, q, r, s] = l.map(f); azar(l[0][0], l[0][1] + 3, l[0][2]) < 0.5 ? (tri(p, q, r, tinte), tri(p, r, s, tinte)) : (tri(p, q, s, tinte), tri(q, r, s, tinte)); };
  for (const c of cara) quad(c.slice(0, 4), mover, c[4] === 1 ? 1.12 : 1);
  // Peñascos sueltos y el pilar central: cajas con las aristas comidas
  for (const s of world.solids) if (s.kind === 'pilar') { const n = [s.x1 - s.x0, s.y1 - s.y0, s.z1 - s.z0].map(l => Math.max(2, Math.round(l / 0.85))), alto = s.y1 > 3, P = (i, j, k) => { const u = [i / n[0], j / n[1], k / n[2]], borde = [u[0], u[2]].filter(v => v < 0.01 || v > 0.99).length, e = alto && j === n[1] ? 0 : borde > 1 ? 0.2 : 0, w = [s.x0 + u[0] * (s.x1 - s.x0), s.y0 + u[1] * (s.y1 - s.y0), s.z0 + u[2] * (s.z1 - s.z0)], h = azar(w[0], w[1], w[2]) * 0.2 + e + (!alto && j === n[1] && borde ? 0.22 : 0), cx = Math.sign(u[0] - 0.5), cz = Math.sign(u[2] - 0.5); return V(w[0] - (Math.abs(u[0] - 0.5) > 0.4 ? cx * h : 0), w[1] - (!alto && j === n[1] ? h * 0.6 : 0), w[2] - (Math.abs(u[2] - 0.5) > 0.4 ? cz * h : 0)); }, f = v => P(...v);
    for (let j = 0; j < n[1]; j++) { for (let i = 0; i < n[0]; i++) { quad([[i, j, n[2]], [i + 1, j, n[2]], [i + 1, j + 1, n[2]], [i, j + 1, n[2]]], f, 1.15); quad([[i + 1, j, 0], [i, j, 0], [i, j + 1, 0], [i + 1, j + 1, 0]], f, 1.15); } for (let k = 0; k < n[2]; k++) { quad([[n[0], j, k + 1], [n[0], j, k], [n[0], j + 1, k], [n[0], j + 1, k + 1]], f, 1.15); quad([[0, j, k], [0, j, k + 1], [0, j + 1, k + 1], [0, j + 1, k]], f, 1.15); } }
    for (let i = 0; i < n[0]; i++) for (let k = 0; k < n[2]; k++) quad([[i, n[1], k + 1], [i + 1, n[1], k + 1], [i + 1, n[1], k], [i, n[1], k]], f, 1.2); }
  return cara;
}

export function decorate({ scene, b, world, moving, motes, rnd, T0, uT: reloj }) {
  moving.push(t => (uT.value = t)); const caras = tallar(world, b.roquerio), madera = 0x7a5a3a, M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), C = new T.Color();
  // Tapa que solo da sombra: el sol entra por el pique y por ninguna rendija
  for (const [x0, z0, x1, z1] of [[-40, -40, 40, -6], [-40, 5, 40, 40], [-40, -6, -6, 5], [5, -6, 40, 5]]) { const m = new T.Mesh(new T.BoxGeometry(x1 - x0, 0.5, z1 - z0), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.position.set((x0 + x1) / 2, 18, (z0 + z1) / 2); m.castShadow = true; scene.add(m); }
  // Entibado: dos postes, un travesaño y codales
  for (const m of marcos(world)) { const w = 0.13, y = m.y, t = y + m.h, x0 = m.x0, x1 = m.x1, z0 = m.z0, z1 = m.z1;
    if (m.X) { for (const z of [z0 + 0.13, z1 - 0.13]) b.wood.box(x0 - w, y, z - w, x0 + w, t, z + w, madera); b.wood.box(x0 - 0.17, t - 0.32, z0, x0 + 0.17, t, z1, 0x8a6843); for (const [z, s] of [[z0 + 0.26, 1], [z1 - 0.26, -1]]) for (let i = 0; i < 3; i++) b.wood.box(x0 - 0.1, t - 0.75 + i * 0.15, Math.min(z + s * i * 0.16, z + s * (i + 1) * 0.16), x0 + 0.1, t - 0.3, Math.max(z + s * i * 0.16, z + s * (i + 1) * 0.16), madera); }
    else { for (const x of [x0 + 0.13, x1 - 0.13]) b.wood.box(x - w, y, z0 - w, x + w, t, z0 + w, madera); b.wood.box(x0, t - 0.32, z0 - 0.17, x1, t, z0 + 0.17, 0x8a6843); for (const [x, s] of [[x0 + 0.26, 1], [x1 - 0.26, -1]]) for (let i = 0; i < 3; i++) b.wood.box(Math.min(x + s * i * 0.16, x + s * (i + 1) * 0.16), t - 0.75 + i * 0.15, z0 - 0.1, Math.max(x + s * i * 0.16, x + s * (i + 1) * 0.16), t - 0.3, z0 + 0.1, madera); } }
  // Faroles: jaula, llama y un solo lote de resplandores
  const hp = [], hc = [], hs = [], cable = [];
  for (const [x, y, z, , f, c] of luces(world)) { const verde = c[1] > 0.9; C.setRGB(...c); hp.push(x, y, z); hc.push(C.r, C.g, C.b); hs.push(verde ? 0 : 2.6 + f * 0.5); if (verde) continue;
    b.glow.box(x - 0.09, y - 0.14, z - 0.09, x + 0.09, y + 0.14, z + 0.09, 0xffdf9c); b.flat.box(x - 0.14, y + 0.15, z - 0.14, x + 0.14, y + 0.23, z + 0.14, 0x2a2420); b.flat.box(x - 0.13, y - 0.2, z - 0.13, x + 0.13, y - 0.14, z + 0.13, 0x2a2420); for (const i of [-0.12, 0.1]) for (const j of [-0.12, 0.1]) b.flat.box(x + i, y - 0.14, z + j, x + i + 0.02, y + 0.15, z + j + 0.02, 0x2a2420);
    const h = world.raycast({ x, y: y + 0.24, z }, { x: 0, y: 1, z: 0 }, 9); cable.push(V(x, y + 0.23, z), V(x, y + 0.24 + (h ? h.t + 0.4 : 4.5), z)); }
  const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(hp, 3)); hg.setAttribute('c', new T.Float32BufferAttribute(hc, 3)); hg.setAttribute('s', new T.Float32BufferAttribute(hs, 1));
  const halos = new T.Points(hg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: reloj }, vertexShader: 'attribute vec3 c;attribute float s;uniform float t;varying vec3 k;void main(){vec4 q=modelViewMatrix*vec4(position,1.);k=c*(.92+.08*sin(t*7.+position.x*3.+position.z))*smoothstep(75.,25.,-q.z)*smoothstep(.3,1.6,-q.z);gl_PointSize=min(520.,s*620./-q.z);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 k;void main(){float r=length(gl_PointCoord*2.-1.),a=max(0.,1.-r);if(a<=0.)discard;gl_FragColor=vec4(k*(a*a*.38+pow(a,9.)*.9),1.);}' })); halos.frustumCulled = false; scene.add(halos);

  // Rieles con durmientes que siguen la curva
  const curvas = [1, -1].flatMap(s => [[[-24, 26], [-24, 14], [-24, 3], [-26, -4], [-27.2, -8], [-27.2, -20], [-26, -24.2], [-20, -25], [-10, -25], [3, -25]], [[-23, 0], [-17.5, 0], [-12.5, -0.6], [-9, -3.4], [-5, -7], [-0.6, -9.6], [1, -12.5], [1, -15.5], [-1.4, -19], [-2.2, -22], [-2.2, -26]]].map(l => new T.CatmullRomCurve3(l.map(([x, z]) => V(s * x, 0, s * z)))));
  const durm = [], riel = []; for (const c of curvas) { const L = c.getLength(), n = Math.round(L / 0.62); let u = null; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), a = Math.atan2(t.x, t.z); durm.push(M.clone().compose(V(p.x, 0.035, p.z), Q.setFromEuler(E.set(0, a, 0)), V(1.5, 0.07, 0.24))); if (u) { const d = V().subVectors(p, u), m = V().addVectors(p, u).divideScalar(2), e = Math.atan2(d.x, d.z); for (const s of [-0.45, 0.45]) riel.push(M.clone().compose(V(m.x + Math.cos(e) * s, 0.12, m.z - Math.sin(e) * s), Q.setFromEuler(E.set(0, e, 0)), V(0.07, 0.11, d.length() + 0.04))); } u = p; } }
  const cubo = new T.BoxGeometry(1, 1, 1), repetir = (l, geo, mat, color, sombra) => { const m = new T.InstancedMesh(geo, mat, l.length); l.forEach((x, i) => { m.setMatrixAt(i, x); m.setColorAt(i, C.set(Array.isArray(color) ? color[i] : color)); }); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = !!sombra; scene.add(m); return m; };
  repetir(durm, cubo, mats.liso, 0x6a4c33); repetir(riel, cubo, mats.liso, 0x8a8078);

  // Carros: tolva, aros, ruedas y mineral hasta el tope
  const piedras = [], tono = [];
  const mineral = (x, y, z, r, c) => { piedras.push(M.clone().compose(V(x, y, z), Q.setFromEuler(E.set(rnd() * 6, rnd() * 6, rnd() * 6)), V(r, r * 0.8, r))); tono.push(c); };
  for (const c of world.carros) { const X = c.eje === 'x', bx = (l0, y0, w0, l1, y1, w1, k, m = 'metal') => (X ? b[m].box(c.x + l0, y0, c.z + w0, c.x + l1, y1, c.z + w1, k) : b[m].box(c.x + w0, y0, c.z + l0, c.x + w1, y1, c.z + l1, k)), k = c.mena ? 0x4f7a68 : 0x9a4f2c;
    bx(-1, 0.42, -0.52, 1, 0.75, 0.52, k); bx(-1.15, 0.72, -0.7, 1.15, 1.22, 0.7, k); for (const s of [-1.18, 1.1]) bx(s, 1.12, -0.73, s + 0.08, 1.26, 0.73, 0x33291f, 'flat'); for (const s of [-0.74, 0.66]) bx(-1.18, 1.12, s, 1.18, 1.26, s + 0.08, 0x33291f, 'flat'); for (const s of [-0.5, 0.42]) bx(s, 0.44, -0.72, s + 0.08, 1.2, 0.72, 0x33291f, 'flat'); for (const l of [-0.66, 0.66]) for (const s of [-0.52, 0.4]) bx(l - 0.2, 0.1, s, l + 0.2, 0.5, s + 0.12, 0x2a2420, 'flat');
    for (let i = 0; i < 15; i++) { const l = (rnd() - 0.5) * 1.9, w = (rnd() - 0.5) * 1; mineral(c.x + (X ? l : w), 1.2 + rnd() * 0.22, c.z + (X ? w : l), 0.2 + rnd() * 0.12, i % 3 ? (c.mena ? 0x35a07c : 0xc8682c) : 0x6b5a4c); } }
  // Escombros al pie de los muros y cristales de cobre en la roca
  const muros = caras.filter(c => c[4] === -1), punta = [], brillo = [];
  for (const c of muros) if (c[0][1] === 0 && rnd() < 0.55) mineral((c[0][0] + c[1][0]) / 2 + rnd() * 0.3 - 0.15, 0.03, (c[0][2] + c[1][2]) / 2 + rnd() * 0.3 - 0.15, 0.13 + rnd() * 0.24, rnd() < 0.16 ? 0x35a07c : rnd() < 0.16 ? 0xc8682c : 0x7a6553);
  for (const s of world.solids) if (s.kind === 'pilar') for (let i = 0; i < 7; i++) mineral(s.x0 - 0.1 + rnd() * (s.x1 - s.x0 + 0.2), 0.05, rnd() < 0.5 ? s.z0 : s.z1, 0.16 + rnd() * 0.2, 0x7a6553);
  repetir(piedras, new T.IcosahedronGeometry(1, 0), mats.liso, tono, true);
  let racimos = 0; for (let i = 0; i < 4000 && racimos < 64; i++) { const c = muros[Math.floor(rnd() * muros.length)], y = (c[0][1] + c[2][1]) / 2; if (y > 12) continue; racimos++; const x = (c[0][0] + c[1][0]) / 2, z = (c[0][2] + c[1][2]) / 2, nx = -(c[1][2] - c[0][2]), nz = c[1][0] - c[0][0], ver = Math.sin(x * 0.17 + 1) + Math.sin(z * 0.15) * 0.8 > 0; for (let k = 0; k < 5; k++) { const e = V(nx + (rnd() - 0.5) * 1.5, rnd() * 1.4 - 0.4, nz + (rnd() - 0.5) * 1.5).normalize(), h = 0.16 + rnd() * 0.24; punta.push(M.clone().compose(V(x + (rnd() - 0.5) * 0.5 * Math.abs(nz) - nx * 0.05, y + (rnd() - 0.5) * 0.6, z + (rnd() - 0.5) * 0.5 * Math.abs(nx) - nz * 0.05), Q.setFromUnitVectors(V(0, 1, 0), e), V(0.09, h, 0.09))); brillo.push(ver ? VERDE : NARANJA); } }
  for (const [px, pz] of [[2, 0.8], [-2, -0.9], [0.9, 2], [-1.1, -2]]) for (let k = 0; k < 7; k++) { const e = V(px === 2 || px === -2 ? px : (rnd() - 0.5) * 2, rnd() * 2, Math.abs(pz) === 2 ? pz : (rnd() - 0.5) * 2).normalize(); punta.push(M.clone().compose(V(px * 0.96 + (rnd() - 0.5) * 0.4, 0.9 + rnd() * 1.6, pz * 0.96 + (rnd() - 0.5) * 0.4), Q.setFromUnitVectors(V(0, 1, 0), e), V(0.12, 0.3 + rnd() * 0.25, 0.12))); brillo.push(px > 0 ? VERDE : NARANJA); }
  repetir(punta, new T.OctahedronGeometry(1, 0), mats.cristal, brillo);
  // Estalactitas en la bóveda
  const est = []; for (let i = 0; i < 90; i++) { const x = rnd() * 31 - 15.5, z = rnd() * 31 - 15.5, h = 0.7 + rnd() * 1.7; if (!libre(world, Math.floor(x), 3, Math.floor(z)) || (Math.abs(x + 0.5) < 5.2 && Math.abs(z + 0.5) < 5.2)) continue; est.push(M.clone().compose(V(x, 14.7 - h / 2, z), Q.setFromEuler(E.set(Math.PI, rnd() * 6, 0)), V(0.25 + rnd() * 0.3, h, 0.25 + rnd() * 0.3))); }
  repetir(est, new T.ConeGeometry(1, 1.6, 6), mats.liso, 0x8a705a);

  // Montacargas: torre de fierro, cabina que sube y baja, cables y polea
  const j = world.solids.find(s => s.kind === 'jaula'), F = 0x5f6a68, oxi = 0x9a4f2c;
  for (const x of [j.x0, j.x1 - 0.18]) for (const z of [j.z0, j.z1 - 0.18]) b.flat.box(x, 0, z, x + 0.18, 14.6, z + 0.18, oxi);
  for (let y = 0.05; y < 14; y += 1.55) for (const [a, c, d, e] of [[j.x0, j.z0, j.x1, j.z0 + 0.1], [j.x0, j.z1 - 0.1, j.x1, j.z1], [j.x0, j.z0, j.x0 + 0.1, j.z1], [j.x1 - 0.1, j.z0, j.x1, j.z1]]) b.flat.box(a, y, c, d, y + 0.12, e, oxi);
  for (let i = 1; i < 11; i++) { const x = j.x0 + (j.x1 - j.x0) * i / 11, z = j.z0 + (j.z1 - j.z0) * i / 11; for (const w of [j.z0 + 0.03, j.z1 - 0.07]) b.flat.box(x - 0.02, 0, w, x + 0.02, 14, w + 0.04, F); for (const w of [j.x0 + 0.03, j.x1 - 0.07]) b.flat.box(w, 0, z - 0.02, w + 0.04, 14, z + 0.02, F); }
  const lote = new b.flat.constructor(); for (const y of [0, 2.3]) lote.box(-1.05, y, -1.05, 1.05, y + 0.14, 1.05, 0xe9a92c); for (const x of [-1.05, 0.95]) for (const z of [-1.05, 0.95]) lote.box(x, 0, z, x + 0.1, 2.4, z + 0.1, 0xe9a92c); lote.box(-1, 0.9, -1.02, 1, 1, -0.98, 0xe9a92c); lote.box(-1, 0.9, 0.98, 1, 1, 1.02, 0xe9a92c); lote.box(-0.6, 0.14, -0.5, 0.5, 0.85, 0.5, 0x4f7a68); lote.box(-0.03, 2.4, -0.03, 0.03, 14, 0.03, 0x1c1815);
  const cabina = lote.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), false); cabina.matrixAutoUpdate = true; scene.add(cabina); moving.push(t => { const k = Math.sin(t * 0.22) * 0.5 + 0.5; cabina.position.set((j.x0 + j.x1) / 2, 0.15 + k * k * (3 - 2 * k) * 10.6, (j.z0 + j.z1) / 2); });
  // Letreros y tablas de la entrada de cada galería, y tambores
  const cartel = (x, y, z, X, txt) => { const m = new T.Mesh(new T.PlaneGeometry(2.4, 0.6), new T.MeshStandardMaterial({ map: T0(256, (g, s) => { g.fillStyle = '#d9b26a'; g.fillRect(0, 0, s, s); g.fillStyle = '#5a3a20'; g.fillRect(0, 0, s, 18); g.fillRect(0, s - 18, s, 18); g.save(); g.translate(s / 2, s / 2); g.scale(1, 3.4); g.font = '700 38px "Saira Semi Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a2412'; g.fillText(txt, 0, 2, s * 0.9); g.restore(); }), roughness: 0.9 })); m.position.set(x, y, z); X ? b.wood.box(x - (X > 0 ? 0.08 : -0.02), y - 0.32, -1.22, x + (X > 0 ? -0.02 : 0.08), y + 0.32, 1.22, madera) : b.wood.box(-1.22, y - 0.32, z < 0 ? z - 0.08 : z + 0.02, 1.22, y + 0.32, z < 0 ? z - 0.02 : z + 0.08, madera); if (X) m.rotation.y = X * Math.PI / 2; scene.add(m); };
  cartel(-11.8, 3.05, 0, 1, 'NIVEL 1 · PONIENTE'); cartel(11.8, 3.05, 0, -1, 'NIVEL 1 · ORIENTE'); cartel(0, 3.05, -11.8, 0, 'ESTACIÓN NORTE'); { const n = scene.children.length; cartel(0, 3.05, 11.8, 0, 'ESTACIÓN SUR'); scene.children[n].rotation.y = Math.PI; }
  for (const [x, z] of [[-7.9, -18.2], [-7.1, -17.8], [8.2, -21], [-18.3, 15.1], [-11.6, -4.6]]) for (const s of [1, -1]) { b.metal.box(s * x - 0.32, 0, s * z - 0.32, s * x + 0.32, 0.92, s * z + 0.32, 0xc8402b); b.flat.box(s * x - 0.335, 0.55, s * z - 0.335, s * x + 0.335, 0.68, s * z + 0.335, 0xe9c46a); }
  // Pozas de agua verde de cobre
  for (const s of [1, -1]) { const m = new T.Mesh(new T.CircleGeometry(1.5, 14).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x1fa07a, emissive: 0x0d6a4c, emissiveIntensity: 0.55, roughness: 0.08, metalness: 0.2 })); m.position.set(-9.9 * s, 0.025, -8 * s); m.scale.set(1.15, 1, 0.9); scene.add(m); }

  // Cables, murciélagos, polvo y el chorro de día que cae por el pique
  for (const s of [1, -1]) for (const [a, z, baja] of [[V(-15.9, 7.6, -11), V(-2, 11.5, -8.9), 1], [V(-15.9, 7.7, 6), V(-2, 11.5, -8.9), 1.6]]) { let u = null; for (let i = 0; i <= 10; i++) { const p = a.clone().lerp(z, i / 10); p.y -= Math.sin(i / 10 * Math.PI) * baja; p.x *= s; p.z *= s; if (u) cable.push(u, p); u = p; } }
  scene.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(cable), new T.LineBasicMaterial({ color: 0x1a1410 })));
  const nb = 9, bg = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(nb * 18), 3)), BP = bg.attributes.position, bichos = new T.Mesh(bg, new T.MeshBasicMaterial({ color: 0x120c08, side: T.DoubleSide })); bichos.frustumCulled = false; scene.add(bichos);
  moving.push(t => { for (let i = 0; i < nb; i++) { const a = t * (0.55 + (i % 3) * 0.13) + i * 1.9, r = 5 + (i % 4) * 1.6, x = Math.cos(a) * r, z = Math.sin(a * 1.3) * r, y = 12.4 + Math.sin(a * 2.1 + i) * 0.6, h = Math.atan2(Math.cos(a * 1.3) * 1.3, -Math.sin(a)), f = Math.sin(t * 17 + i) * 0.26, c = Math.cos(h), s = Math.sin(h); for (const w of [0, 1]) { const g = w ? 1 : -1; BP.setXYZ(i * 6 + w * 3, x + c * 0.16, y, z + s * 0.16); BP.setXYZ(i * 6 + w * 3 + 1, x - c * 0.16, y, z - s * 0.16); BP.setXYZ(i * 6 + w * 3 + 2, x - s * g * 0.48, y + f, z + c * g * 0.48); } } BP.needsUpdate = true; });
  const polvo = motes(700, 0.045, 0xffd9a0, 0.4, rnd), P = polvo.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, rnd() * 60 - 30, rnd() * (i % 2 ? 13 : 3.2), rnd() * 56 - 28); scene.add(polvo); moving.push(t => polvo.position.set(Math.sin(t * 0.11) * 0.8, Math.sin(t * 0.17) * 0.3, Math.cos(t * 0.09) * 0.8));
  const pg = new T.BufferGeometry(), pp = [], pa = [], d = theme.sun, cae = (x, y, z) => [x - d.x / d.y * (14 - y), y, z - d.z / d.y * (14 - y)];
  for (let k = 0; k < 7; k++) for (const X of [0, 1]) { const e = -4.8 + k * 1.45, [a, c] = X ? [[e, -5], [e, 4]] : [[-5, e], [4, e]], q = [[...a, 14], [...c, 14], [...c, 0], [...a, 0]]; for (const i of [0, 1, 2, 0, 2, 3]) { const [x, z, y] = q[i]; pp.push(...cae(x, y, z)); pa.push(i === 0 || i === 3 ? 0 : 1, y / 14); } }
  pg.setAttribute('position', new T.Float32BufferAttribute(pp, 3)); pg.setAttribute('uv', new T.Float32BufferAttribute(pa, 2));
  const haz = new T.Mesh(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: reloj }, vertexShader: 'varying vec2 v;varying vec3 w;varying float q;void main(){v=uv;w=position;vec4 p=modelViewMatrix*vec4(position,1.);q=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 v;varying vec3 w;varying float q;uniform float t;void main(){float b=smoothstep(0.,.3,v.x)*smoothstep(1.,.7,v.x),n=.75+.25*sin(w.x*1.7+w.z*1.3+t*.3)*sin(w.y*.6-t*.2+w.x);gl_FragColor=vec4(vec3(.72,.84,1.)*b*n*(.035+.09*v.y*v.y)*smoothstep(.5,4.,q),1.);}' })); haz.frustumCulled = false; scene.add(haz);
}
