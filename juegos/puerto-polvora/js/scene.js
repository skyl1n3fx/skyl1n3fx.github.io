// Todo lo que se ve del puerto: mapa jugable, cerros, mar, grúa, barco y cielo.
import * as T from 'three';
import { COLORS as C } from './world.js';
import { THEMES, decorate, sky as skyOf } from './themes.js';
import { SALAR } from './salar.js';
import { VISTA } from './salar-vista.js';
import { relieve } from './luz.js';

const PAINT = [0xc8402b, 0x1f7f8c, 0xe9a92c, 0x2c5fa3, 0xe58a8f, 0x7dbb9a, 0xf0e2c4, 0xe06f2b, 0x9c5a86, 0xd9d3c3, 0x5b9bbf, 0xf2c84b];
export const SUN = new T.Vector3(-0.62, 0.42, 0.6).normalize();
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = a => a[Math.floor(rnd() * a.length)];

function tex(size, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  return t;
}
const speckle = (g, s, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * a})`; const r = 1 + rnd() * 5; g.fillRect(rnd() * s, rnd() * s, r, r); } };

// Texturas claras que se multiplican por el color de cada caja. 1 repetición = 2 m.
const TEX = {
  metal: () => tex(256, (g, s) => { // zinc acanalado
    for (let i = 0; i < 8; i++) { const w = s / 8, l = g.createLinearGradient(i * w, 0, (i + 1) * w, 0); l.addColorStop(0, '#8f8f8f'); l.addColorStop(0.3, '#fff'); l.addColorStop(0.6, '#e2e2e2'); l.addColorStop(1, '#8a8a8a'); g.fillStyle = l; g.fillRect(i * w, 0, w + 1, s); }
    speckle(g, s, 260, 0.07);
    for (let i = 0; i < 14; i++) { const x = rnd() * s, l = 20 + rnd() * 90; const q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(110,60,25,.35)'); q.addColorStop(1, 'rgba(110,60,25,0)'); g.save(); g.translate(x, rnd() * s * 0.6); g.fillStyle = q; g.fillRect(0, 0, 3 + rnd() * 5, l); g.restore(); }
  }),
  wood: () => tex(256, (g, s) => {
    for (let i = 0; i < 6; i++) { const w = s / 6, v = 215 + rnd() * 40; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(0, i * w, s, w); g.fillStyle = 'rgba(40,20,5,.55)'; g.fillRect(0, i * w, s, 3); for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(70,40,15,${rnd() * 0.18})`; g.fillRect(rnd() * s, i * w + rnd() * w, 40 + rnd() * 120, 1.5); } }
  }),
  stone: () => tex(256, (g, s) => { g.fillStyle = '#eee'; g.fillRect(0, 0, s, s); speckle(g, s, 1500, 0.1); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 2; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) g.strokeRect(c * s / 2 + (r % 2) * s / 4 - s / 4, r * s / 4, s / 2, s / 4); }),
  sand: () => tex(256, (g, s) => { g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, s, s); speckle(g, s, 2200, 0.09); g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(${i % 2 ? '0,0,0' : '255,255,255'},.07)`; g.beginPath(); for (let x = 0; x <= s; x += 8) g.lineTo(x, (i + 0.5) * s / 9 + Math.sin(x / s * 6.283 + i) * 7); g.stroke(); } }),
  snow: () => tex(256, (g, s) => { g.fillStyle = '#f6f6f6'; g.fillRect(0, 0, s, s); for (let i = 0; i < 40; i++) { const x = rnd() * s, y = rnd() * s, q = 14 + rnd() * 40, l = g.createRadialGradient(x, y, 1, x, y, q); l.addColorStop(0, `rgba(${rnd() < 0.5 ? '170,195,215' : '255,255,255'},.35)`); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, s, s); } speckle(g, s, 500, 0.05); }),
  cobble: () => tex(512, (g, s) => { g.fillStyle = '#8b8278'; g.fillRect(0, 0, s, s); const n = 12, w = s / n; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const v = 205 + rnd() * 50; g.fillStyle = `rgb(${v},${v - 8 * rnd()},${v - 16 * rnd()})`; g.beginPath(); g.roundRect(((c + (r % 2) * 0.5) * w) % s + 2, r * w + 2, w - 4, w - 4, 9); g.fill(); } speckle(g, s, 1200, 0.1); }),
};

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
let vecino = null; // función que dice si al otro lado de un borde hay más muro
function vecinos(world) {
  const H = world.half, S = (world.base || world).solids.filter(s => s.kind !== 'none' && s.kind !== 'rail' && s.kind !== 'bus'), G = new Map(); for (const s of S) for (let x = Math.floor(s.x0 / 4); x <= s.x1 / 4; x++) for (let z = Math.floor(s.z0 / 4); z <= s.z1 / 4; z++) { const k = x * 1000 + z; G.get(k)?.push(s) || G.set(k, [s]); }
  return (a, b, dentro, n) => { // a-b es el borde; `dentro` queda hacia el otro lado de la cara
    const m = [0, 1, 2].map(i => (a[i] + b[i]) / 2); if (Math.abs(m[0]) > H || Math.abs(m[2]) > H) return false; const e = [0, 1, 2].map(i => b[i] - a[i]), L = dist(a, b) || 1, w = [0, 1, 2].map(i => dentro[i] - a[i]), k = (w[0] * e[0] + w[1] * e[1] + w[2] * e[2]) / L / L, o = w.map((v, i) => v - e[i] * k), l = Math.hypot(...o) || 1;
    const p = m.map((v, i) => v - o[i] / l * 0.03), en = r => { const x = p[0] + n[0] * r, y = p[1] + n[1] * r, z = p[2] + n[2] * r; return G.get(Math.floor(x / 4) * 1000 + Math.floor(z / 4))?.some(s => x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1 && z > s.z0 && z < s.z1); }; return !!(en(-0.03) || en(0.03));
  };
}
// Cosas que brillan dentro de la plaza de juego, para bañar de luz lo que tienen cerca
function focos({ p, c }, H = 35) {
  const out = []; for (let i = 0; i < p.length; i += 72) { let x = 0, y = 0, z = 0, a = [9e9, 9e9, 9e9], b = [-9e9, -9e9, -9e9]; for (let k = 0; k < 72; k++) { const v = p[i + k]; a[k % 3] = Math.min(a[k % 3], v); b[k % 3] = Math.max(b[k % 3], v); } [x, y, z] = a.map((v, k) => (v + b[k]) / 2); if (Math.abs(x) > H || Math.abs(z) > H || y > 15) continue; const farol = b[0] - a[0] < 0.5 && b[2] - a[2] < 0.5; out.push({ x, y, z, r: c[i], g: c[i + 1], b: c[i + 2], k: farol ? 1 : 0.4, R: farol ? 9 : 5 }); } return out;
}

class Batch { // junta muchas cajas en una sola malla
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.e = []; }
  quad(a, b, c, d, n, uv, col) {
    const k = this.p.length / 3;
    for (const v of [a, b, c, d]) { this.p.push(...v); this.n.push(...n); this.c.push(col.r, col.g, col.b); }
    // Distancia a cada borde de la cara; si la cara sigue en otra caja, ese borde no cuenta
    const w = dist(a, b), h = dist(a, d), t = vecino, x = t && t(b, c, a, n) ? 99 : 0, y = t && t(a, d, b, n) ? 99 : 0, z = t && t(a, b, d, n) ? 99 : 0, q = t && t(d, c, a, n) ? 99 : 0;
    this.e.push(y, w + x, z, h + q, w + y, x, z, h + q, w + y, x, h + z, q, y, w + x, h + z, q);
    this.u.push(...uv); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  box(x0, y0, z0, x1, y1, z1, color, fit = 0) {
    const col = new T.Color(color), s = 0.5, X = x1 - x0, Y = y1 - y0, Z = z1 - z0;
    const uv = (w, h) => (fit ? [0, 0, 1, 0, 1, 1, 0, 1] : [0, 0, w * s, 0, w * s, h * s, 0, h * s]);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], uv(X, Y), col);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], uv(X, Y), col);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], uv(Z, Y), col);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], uv(Z, Y), col);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], uv(X, Z), col);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], uv(X, Z), col);
  }
  gable(x0, z0, x1, z1, y, h, color) { // techo a dos aguas, cumbrera en X
    const col = new T.Color(color), m = (z0 + z1) / 2, d = (z1 - z0) / 2, l = Math.hypot(h, d), X = (x1 - x0) / 2, uv = [0, 0, X, 0, X, l / 2, 0, l / 2];
    this.quad([x0, y, z1], [x1, y, z1], [x1, y + h, m], [x0, y + h, m], [0, d / l, h / l], uv, col);
    this.quad([x1, y, z0], [x0, y, z0], [x0, y + h, m], [x1, y + h, m], [0, d / l, -h / l], uv, col);
    this.quad([x1, y, z1], [x1, y, z0], [x1, y + h, m], [x1, y + h, m], [1, 0, 0], uv, col);
    this.quad([x0, y, z0], [x0, y, z1], [x0, y + h, m], [x0, y + h, m], [-1, 0, 0], uv, col);
  }
  mesh(mat, shadow = true) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); if (this.e.length * 3 === this.p.length * 4) g.setAttribute('borde', new T.Float32BufferAttribute(this.e, 4)); // los decorados que añaden triángulos sueltos no llevan bordes
    const m = new T.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}

const hill = (x, z) => { // altura de los cerros alrededor de la bahía
  const n = Math.max(0, -z - 34), e = Math.max(0, Math.abs(x) - 34), back = Math.max(0, z - 4);
  const h = n * 0.55 + e * 0.5 * Math.max(0, 1 - back / 34);
  return Math.min(46, h) * (0.85 + 0.2 * Math.sin(x * 0.07) + 0.15 * Math.sin(z * 0.09 + x * 0.03)) + (n ? 2.5 : 0);
};

// Mar compartido por los mapas de costa
function water(uT, fog, deep, shallow, glint, sun, night) {
  return new T.Mesh(new T.PlaneGeometry(1400, 900).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: { t: uT, sun: { value: sun }, fog: { value: fog }, a: { value: new T.Color(deep) }, b: { value: new T.Color(shallow) }, r: { value: new T.Color(glint) }, k: { value: night } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform float t,k;uniform vec3 sun,fog,a,b,r;
      void main(){vec2 p=w.xz;float d=distance(cameraPosition,w);float f=1./(1.+d*.012);
      vec2 g=vec2(cos(p.x*.55+t*1.1+sin(p.y*.31+t*.6)*1.6)+.6*cos(p.x*1.7-p.y*1.1+t*1.9),cos(p.y*.73-t*.9+sin(p.x*.27)*1.8)+.6*cos(p.y*1.9+p.x*.8-t*1.6))*.11*f;
      vec3 n=normalize(vec3(g.x,1.,g.y)),v=normalize(cameraPosition-w);float fr=pow(1.-max(dot(n,v),0.),4.);
      vec3 c=mix(a,b,clamp((g.x+g.y)*1.5+.5,0.,1.));c=mix(c,r,fr*.6);c+=r*pow(max(dot(reflect(-v,n),sun),0.),120.)*k;
      c=mix(c,fog,smoothstep(120.,480.,d));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
}

// Devuelve { root, fog, tick, exposure, key, fill }: un mapa completo, listo para mostrar u ocultar
let mats = null;
const suave = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, junta = (v, n, w) => { const f = (((v * n) % 1) + 1) % 1; return suave(Math.min(f, 1 - f), 0, w); }, onda = (u, v, a, b, f = 0) => Math.sin(6.2832 * (u * a + v * b) + f);
const ALTURA = { // alturas que calzan con el dibujo de cada textura
  metal: u => 0.5 + 0.5 * Math.cos(6.2832 * (8 * u - 0.38)),
  wood: (u, v) => junta(v, 6, 0.09) + 0.05 * onda(u, v, 1, 41) + 0.04 * onda(u, v, 2, 67, 1),
  stone: (u, v) => { const r = Math.floor((1 - v) * 4); return Math.min(junta(v, 4, 0.05), junta(u - (1 - (r % 2)) * 0.25, 2, 0.025)) + 0.03 * onda(u, v, 9, 7) * onda(u, v, -5, 11); },
  sand: (u, v) => 0.5 + 0.3 * onda(0, v, 0, 9, onda(u, 0, 1, 0) * 1.4 + onda(u, 0, 3, 0) * 0.4),
  snow: (u, v) => 0.4 * onda(u, v, 1, 2) * onda(u, v, 2, -1, 2) + 0.12 * onda(u, v, 5, 3) * onda(u, v, -4, 6),
  cobble: (u, v) => { const w = 1 - v, r = Math.floor(w * 12), x = junta(u - (r % 2) / 24, 12, 0.3), y = junta(w, 12, 0.3); return Math.sqrt(x * y); },
}, FUERZA = { metal: 2.1, wood: 1.1, stone: 1.3, sand: 0.9, snow: 1.6, cobble: 1.5 };
export const materiales = () => materials();
function materials() {
  if (mats) return mats; mats = {};
  for (const k in TEX) mats[k] = new T.MeshStandardMaterial({ map: TEX[k](), vertexColors: true, roughness: k === 'metal' ? 0.62 : 0.92, metalness: k === 'metal' ? 0.12 : 0 });
  for (const k in TEX) mats[k].userData.relieve = relieve(256, ALTURA[k], FUERZA[k]);
  mats.flat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  mats.glow = new T.MeshBasicMaterial({ vertexColors: true });
  for (const k in mats) if (k !== 'glow') mats[k].defines.LZ_BORDE = ''; mats.metal.defines.LZ_METAL = '';
  return mats;
}

export function buildScene(world, parent) {
  const scene = new T.Group(), theme = world.id === SALAR ? VISTA : THEMES[world.id], mats = theme?.mats ? theme.mats(materials(), tex, world) : materials(); parent.add(scene);
  const b = Object.fromEntries(Object.keys(mats).map(k => [k, new Batch()])); vecino = vecinos(world);

  // Suelo de adoquines
  if (theme?.wet || theme?.own) { /* el fondo es el mar */ } else if (theme) b[theme.ground[0]].box(-34, -2, -34, 34, 0, 31, theme.ground[1]); else b.cobble.box(-34, -2, -18, 34, 0, 31, 0xc7b49a);
  for (const s of (world.base || world).solids) { // sin lo que un evento tenga puesto
    if (s.kind === 'none' || s.hid) continue;
    const { x0, y0, z0, x1, y1, z1, color } = s;
    if (s.kind === 'rail') { // baranda: postes y pasamanos
      const X = x1 - x0 > z1 - z0, L = X ? x1 - x0 : z1 - z0;
      b.flat.box(x0, y1 - 0.1, z0, x1, y1, z1, color); b.flat.box(x0, y0 + 0.4, z0 + (X ? 0.05 : 0), x1, y0 + 0.47, z1 - (X ? 0.05 : 0), color);
      for (let d = 0; d <= L; d += L / Math.round(L / 1.3)) { const p = Math.min(d, L - 0.1); X ? b.flat.box(x0 + p, y0, z0, x0 + p + 0.1, y1, z1, color) : b.flat.box(x0, y0, z0 + p, x1, y1, z0 + p + 0.1, color); }
      continue;
    }
    if (s.kind === 'bus') { // micro
      b.flat.box(x0, 0.45, z0, x1, y1, z1, color); b.flat.box(x0 - 0.02, 0.5, z0 - 0.02, x1 + 0.02, 1.15, z1 + 0.02, s.bus); b.flat.box(x0 - 0.02, y1 - 0.35, z0 - 0.02, x1 + 0.02, y1 - 0.2, z1 + 0.02, s.bus);
      for (let z = z0 + 0.5; z < z1 - 1; z += 1.45) b.flat.box(x0 - 0.03, 1.35, z, x1 + 0.03, 2.2, z + 1.2, 0x23343f);
      b.flat.box(x0 + 0.25, 1.35, z1 - 0.1, x1 - 0.25, 2.25, z1 + 0.04, 0x23343f);
      for (const z of [z0 + 1.6, z1 - 1.8]) for (const x of [x0 - 0.03, x1 - 0.27]) b.flat.box(x, 0, z - 0.45, x + 0.3, 0.9, z + 0.45, 0x17181a);
      b.flat.box(x0 + 0.1, 0.1, z0 + 0.3, x1 - 0.1, 0.5, z1 - 0.3, 0x17181a);
      continue;
    }
    const crate = s.kind === 'wood' && color === C.madera && x1 - x0 < 1.6;
    // En las esquinas dos muros comparten plano y parpadean: el delgado en X se retira unos milímetros
    const roce = z => (x1 - x0 < 0.5 && z1 - z0 > 0.5 && (world.base || world).solids.some(o => o !== s && (o.z0 === z || o.z1 === z) && o.x1 - o.x0 > 0.5 && o.x0 < x1 && o.x1 > x0 && o.y0 < y1 && o.y1 > y0) ? 0.006 : 0), r0 = roce(z0), r1 = roce(z1);
    b[s.kind]?.box(x0, y0, z0 + r0, x1, y1 - (r0 || r1 ? 0.004 : 0), z1 - r1, color); // las clases sin material las dibuja el decorado de su mapa
    if (crate) for (const [a, c] of [[x0, z0], [x1 - 0.12, z0], [x0, z1 - 0.12], [x1 - 0.12, z1 - 0.12]]) {
      b.wood.box(a - 0.03, y0, c - 0.03, a + 0.15, y1 + 0.02, c + 0.15, 0x7d5230);
    }
    if (crate) for (const y of [y0, y1 - 0.13]) { b.wood.box(x0 - 0.025, y, z0 - 0.025, x1 + 0.025, y + 0.13, z1 + 0.025, 0x8a5c36); }
    if (s.cont) { // marco del contenedor
      const d = new T.Color(color).multiplyScalar(0.62).getHex(), e = 0.04;
      for (const y of [y0, y1 - 0.14]) for (const X of [0, 1]) for (const Z of [0, 1]) {
        if (!Z) b.flat.box(X ? x1 - 0.12 : x0 - e, y, z0 - e, X ? x1 + e : x0 + 0.12, y + 0.14, z1 + e, d);
        if (!X) b.flat.box(x0 - e, y, Z ? z1 - 0.12 : z0 - e, x1 + e, y + 0.14, Z ? z1 + e : z0 + 0.12, d);
      }
      for (const x of [x0 - e, x1 - 0.14]) for (const z of [z0 - e, z1 - 0.14]) b.flat.box(x, y0, z, x + 0.14 + e, y1, z + 0.14 + e, d);
    }
  }
  if (theme) return themed(world, scene, b, mats, theme);
  // Baldosas de la terraza, borde del muelle, línea amarilla
  b.stone.box(-32, 2.9, -32, 32, 3.012, -16.02, 0xd9b98f);
  b.stone.box(-34, -1, 30.3, 34, 0.12, 31.2, 0xe9a92c);

  // Casas: caja de zinc, zócalo, ventanas, puerta y techo
  const house = (x, z, w, d, y, h, face, big) => {
    const col = pick(PAINT), trim = pick([0xf6efdf, 0xf6efdf, 0x2b3a42]);
    b.metal.box(x - w / 2, y - 6, z - d / 2, x + w / 2, y + h, z + d / 2, col);
    if (rnd() < 0.6) b.metal.gable(x - w / 2 - 0.3, z - d / 2 - 0.4, x + w / 2 + 0.3, z + d / 2 + 0.4, y + h, 1 + rnd() * 1.2, pick([0xa4452f, 0x6c7378, 0x8d5a45])); else b.flat.box(x - w / 2 - 0.2, y + h, z - d / 2 - 0.2, x + w / 2 + 0.2, y + h + 0.3, z + d / 2 + 0.2, trim);
    const [ax, sg] = face, len = ax === 'z' ? w : d, n = Math.max(1, Math.floor(len / 2.3));
    for (let fl = 0; fl < Math.floor(h / 2.9); fl++) for (let i = 0; i < n; i++) {
      const o = (i + 0.5) / n * len - len / 2, door = big && !fl && i === 0, wy = y + fl * 2.9 + (door ? 0 : 1), wh = door ? 2.2 : 1.3, lit = rnd() < 0.22;
      const put = (hw, y0, y1, t, c, batch) => { const e = sg * (ax === 'z' ? d / 2 : w / 2); const [p, q] = sg > 0 ? [e, e + t] : [e - t, e]; ax === 'z' ? b[batch].box(x + o - hw, y0, z + p, x + o + hw, y1, z + q, c) : b[batch].box(x + p, y0, z + o - hw, x + q, y1, z + o + hw, c); };
      put(0.62, wy - 0.1, wy + wh + 0.12, 0.08, trim, 'flat'); put(0.5, wy, wy + wh, 0.11, door ? pick(PAINT) : lit ? 0xffd58a : 0x2f4a59, lit && !door ? 'glow' : 'flat');
      if (big && fl && rnd() < 0.45) put(0.9, wy - 0.35, wy - 0.2, 0.7, trim, 'flat');
    }
  };
  for (let x = -29; x < 32; x += 6.4) house(x, -35, 6.1, 5.6, Math.abs(x) > 16 ? 6 : 3, 5.8 + Math.floor(rnd() * 2) * 2.9, ['z', 1], true);
  for (const s of [-1, 1]) for (let z = -28; z < 26; z += 6.4) house(s * 35, z, 5.6, 6.1, z < -24 ? 6 : z < -16 ? 3 : 0, 5.8 + Math.floor(rnd() * 3) * 2.9, ['x', -s], true);
  for (let i = 0; i < 620; i++) {
    const a = rnd() * Math.PI + Math.PI, r = 44 + rnd() * 90, x = Math.cos(a) * r * 1.15, z = Math.sin(a) * r * 0.95 + 14;
    if (Math.abs(x) < 39 && z > -40) continue;
    const y = hill(x, z), side = z < -Math.abs(x) * 0.6;
    house(x, z, 4 + rnd() * 3, 4 + rnd() * 2, y, 3 + Math.floor(rnd() * 3) * 2.9, side ? ['z', 1] : ['x', x > 0 ? -1 : 1]);
  }

  // Grúas del puerto
  const crane = (x, z, c) => {
    for (const dx of [-4, 4]) for (const dz of [-3, 3]) b.flat.box(x + dx - 0.4, -2, z + dz - 0.4, x + dx + 0.4, 20, z + dz + 0.4, c);
    for (const dz of [-3, 3]) { b.flat.box(x - 4, 9, z + dz - 0.3, x + 4, 9.7, z + dz + 0.3, c); b.flat.box(x - 4, 19.4, z + dz - 0.3, x + 4, 20.2, z + dz + 0.3, c); }
    for (const dx of [-1.6, 1.6]) b.flat.box(x + dx - 0.35, 20, z - 11, x + dx + 0.35, 21.2, z + 24, c);
    for (let q = z - 10; q < z + 24; q += 3) b.flat.box(x - 1.6, 20.3, q, x + 1.6, 20.6, q + 0.35, c);
    b.flat.box(x - 2.4, 20.6, z - 6, x + 2.4, 23.6, z - 1, 0xf2efe6); b.flat.box(x - 0.4, 21, z + 3, x + 0.4, 31, z + 3.8, c); b.flat.box(x - 1.2, 17.6, z + 11, x + 1.2, 19, z + 13.4, 0xf2efe6);
    b.flat.box(x - 0.06, 9, z + 12, x + 0.06, 18, z + 12.1, 0x222222); b.metal.box(x - 3, 6.4, z + 11, x + 3, 9, z + 13.5, pick(PAINT));
  };
  crane(-17, 38, 0xe06f2b); crane(19, 38, 0xe06f2b);
  // Barco portacontenedores
  b.flat.box(-46, -2, 64, 44, 5, 80, 0x8c2f26); b.flat.box(-46.1, 4.4, 63.9, 44.1, 5.4, 80.1, 0xf2efe6); b.flat.box(44, 0, 67, 52, 5.4, 77, 0x8c2f26);
  for (let x = -26; x < 40; x += 6.6) for (let z = 65; z < 78; z += 2.9) for (let y = 0, h = 1 + Math.floor(rnd() * 4); y < h; y++) b.metal.box(x, 5.4 + y * 2.6, z, x + 6.2, 7.95 + y * 2.6, z + 2.6, pick(PAINT));
  b.flat.box(-42, 5, 66, -33, 20, 78, 0xf2efe6); for (let y = 8; y < 20; y += 3) b.flat.box(-42.1, y, 65.9, -32.9, y + 1, 78.1, 0x2f4a59); b.flat.box(-40, 20, 70, -36, 25, 74, 0xe06f2b);

  // Letreros y faroles
  for (const [x, z] of [[-6.6, -8], [6.6, 8], [-15.5, -9], [15.5, -9], [-14, 9], [14.8, 24], [-14.8, 24]]) {
    b.flat.box(x - 0.07, 0, z - 0.07, x + 0.07, 4.2, z + 0.07, 0x2b3a42); b.flat.box(x - 0.28, 4.2, z - 0.28, x + 0.28, 4.3, z + 0.28, 0x2b3a42); b.glow.box(x - 0.18, 3.75, z - 0.18, x + 0.18, 4.2, z + 0.18, 0xffe2a0);
  }
  for (const k in b) if (b[k].p.length) scene.add(b[k].mesh(mats[k], k !== 'glow'));

  // Cerro
  const g = new T.PlaneGeometry(420, 300, 90, 64); g.rotateX(-Math.PI / 2); g.translate(0, 0, -60);
  const P = g.attributes.position, cols = [], c1 = new T.Color(0x9a7f52), c2 = new T.Color(0x6f8a4e), cc = new T.Color();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), h = hill(x, z); P.setY(i, h > 0.6 ? h - 0.6 : -4); cc.copy(c1).lerp(c2, rnd() * 0.7); cols.push(cc.r, cc.g, cc.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
  const ground = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); scene.add(ground);

  // Ascensor (funicular) que sube y baja por el cerro
  const rail = new T.Group(), A = new T.Vector3(3.2, 12.5, -38), Z = new T.Vector3(3.2, 34, -76);
  for (const dx of [-0.9, 0.9]) { const m = new T.Mesh(new T.BoxGeometry(0.25, 0.3, A.distanceTo(Z)), new T.MeshStandardMaterial({ color: 0x4a4f55 })); m.position.copy(A).add(Z).multiplyScalar(0.5); m.position.x += dx; m.lookAt(Z.x + dx, Z.y, Z.z); rail.add(m); }
  const car = new T.Group();
  for (const [w, h, d, y, c] of [[3, 2.6, 3, 1.9, 0xc8402b], [3.1, 1, 3.1, 2.2, 0xffe2a0], [3.4, 0.25, 3.4, 3.3, 0xf2efe6], [2.8, 0.6, 2.8, 0.4, 0x2b3a42]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: c, emissive: y === 2.2 ? 0x886622 : 0 })); m.position.y = y; car.add(m); }
  scene.add(rail, car);

  // Banderines y ampolletas entre edificios
  const flags = new T.InstancedMesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-0.22, 0, 0, 0.22, 0, 0, 0, -0.5, 0], 3)), new T.MeshBasicMaterial({ side: T.DoubleSide }), 400);
  const bulbs = new T.InstancedMesh(new T.SphereGeometry(0.07, 6, 5), new T.MeshBasicMaterial({ color: 0xfff0c0 }), 200);
  let fi = 0, bi = 0; const M = new T.Matrix4(), rope = [], q = new T.Quaternion(), E = new T.Euler();
  const string = (a, z, sag, flag) => {
    const n = Math.round(a.distanceTo(z) / (flag ? 0.7 : 1.4)); let last = null;
    for (let i = 0; i <= n; i++) {
      const k = i / n, p = a.clone().lerp(z, k); p.y -= Math.sin(k * Math.PI) * sag;
      if (last) rope.push(last, p); last = p;
      q.setFromEuler(E.set(0, -Math.atan2(z.z - a.z, z.x - a.x), 0)); M.compose(p, q, new T.Vector3(1, 1, 1));
      if (flag && fi < 400) { flags.setMatrixAt(fi, M); flags.setColorAt(fi++, new T.Color(PAINT[(i * 5) % PAINT.length])); } else if (!flag && bi < 200) bulbs.setMatrixAt(bi++, M);
    }
  };
  const v = (x, y, z) => new T.Vector3(x, y, z);
  string(v(-32, 11, -10), v(32, 11, 4), 4.5, true); string(v(-32, 10, 3), v(32, 11, -12), 4, true); string(v(-18, 4.4, 14), v(18, 4.4, 14), 0.6, false); string(v(-32, 9, 24), v(-6.6, 5.5, 24), 1, false); string(v(-20, 11, -32), v(0, 6.5, -16), 1.5, false); string(v(20, 11, -32), v(0, 6.5, -16), 1.5, false); string(v(-30, 8.5, -16), v(30, 8.5, -16), 2.5, true);
  flags.count = fi; bulbs.count = bi; flags.frustumCulled = bulbs.frustumCulled = false;
  scene.add(flags, bulbs, new T.LineSegments(new T.BufferGeometry().setFromPoints(rope), new T.LineBasicMaterial({ color: 0x3a3a3a })));

  // Mar con brillo de sol, y cielo de media tarde
  const uT = { value: 0 }, fog = new T.Color(0xf3c9a0);
  const sea = new T.Mesh(new T.PlaneGeometry(1400, 900).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: { t: uT, sun: { value: SUN }, fog: { value: fog } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform float t;uniform vec3 sun,fog;
      void main(){vec2 p=w.xz;float d=distance(cameraPosition,w);float f=1./(1.+d*.012);
      vec2 g=vec2(cos(p.x*.55+t*1.1+sin(p.y*.31+t*.6)*1.6)+.6*cos(p.x*1.7-p.y*1.1+t*1.9),cos(p.y*.73-t*.9+sin(p.x*.27)*1.8)+.6*cos(p.y*1.9+p.x*.8-t*1.6))*.11*f;
      vec3 n=normalize(vec3(g.x,1.,g.y)),v=normalize(cameraPosition-w);float fr=pow(1.-max(dot(n,v),0.),4.);
      vec3 c=mix(vec3(.02,.20,.25),vec3(.05,.40,.43),clamp((g.x+g.y)*1.5+.5,0.,1.));c=mix(c,vec3(.98,.72,.5),fr*.75);
      float s=pow(max(dot(reflect(-v,n),sun),0.),140.);c+=vec3(1.,.78,.45)*s*1.8;
      c=mix(c,fog,smoothstep(150.,560.,d));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
  sea.position.set(0, -1.6, 300); scene.add(sea);
  const sky = new T.Mesh(new T.SphereGeometry(700, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { sun: { value: SUN }, t: uT },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 sun;uniform float t;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=0.,k=.5;for(int i=0;i<5;i++){a+=n(p)*k;p=p*2.1+3.;k*=.5;}return a;}
      void main(){vec3 e=normalize(d);float y=max(e.y,0.);vec3 c=mix(vec3(1.02,.62,.32),vec3(.44,.62,.72),smoothstep(0.,.4,y));c=mix(c,vec3(.10,.31,.55),smoothstep(.25,1.,y));
      float s=max(dot(e,sun),0.);c+=vec3(1.,.6,.3)*pow(s,7.)*.35;c+=vec3(1.,.9,.7)*smoothstep(.9988,.9993,s)*3.;
      vec2 u=e.xz/(y+.13)*1.1+t*.006;float q=smoothstep(.4,.7,fb(u))*smoothstep(.01,.14,y);vec3 k=mix(vec3(.56,.36,.50),vec3(1.12,.86,.66),smoothstep(-.02,.13,fb(u)-fb(u+sun.xz*.34)+.02));c=mix(c,k+vec3(.5,.22,.06)*pow(s,5.),q*.88);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
  sky.frustumCulled = false; scene.add(sky);
  const mist = new T.Fog(fog, 60, 330);

  // Luz: sol bajo y cálido, relleno frío del cielo
  const sun = sunlight(0xffd9a8, 3.6, SUN);
  scene.add(sun, new T.HemisphereLight(0xb9d4ec, 0xb08a63, 1.9));

  // Gaviotas
  const gulls = [...Array(9)].map((_, i) => {
    const s = new T.Group(), wing = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.2, 0, 0, 0.25, 1.1, 0, 0.12], 3)), m = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide });
    const l = new T.Mesh(wing, m), r = new T.Mesh(wing, m); r.scale.x = -1; s.add(l, r); s.userData = { l, r, a: i * 0.7, R: 14 + i * 3.4, h: 15 + (i * 7) % 11, s: 0.16 + (i % 3) * 0.04 }; scene.add(s); return s;
  });

  return { root: scene, focos: focos(b.glow), fog: mist, exposure: 1, key: [0xffdcae, 3.2], fill: [0xc4e4f0, 1.9], tick: t => {
    uT.value = t;
    const k = Math.sin(t * 0.12) * 0.5 + 0.5; car.position.copy(A).lerp(Z, k * k * (3 - 2 * k));
    for (const s of gulls) { const u = s.userData, a = u.a + t * u.s; s.position.set(Math.cos(a) * u.R, u.h + Math.sin(t + u.a), 18 + Math.sin(a) * u.R); s.rotation.y = -a - Math.PI; const f = Math.sin(t * 6 + u.a) * 0.45 * (Math.sin(t * 0.7 + u.a) > 0 ? 1 : 0.15); u.l.rotation.z = f; u.r.rotation.z = -f; }
  } };
}

function sunlight(color, power, at) {
  const sun = new T.DirectionalLight(color, power); sun.position.copy(at).multiplyScalar(80);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 40, bottom: -34, near: 10, far: 170 });
  return sun;
}

function themed(world, scene, b, mats, th) {
  const uT = { value: 0 }, fog = new T.Color(th.fog[0]);
  const move = (th.decorate || decorate)(world.id, { world, scene, b, rnd, pick, uT, T0: tex, water: (a, c, g, k = 1.6) => water(uT, fog, a, c, g, th.sun, k) });
  for (const k in b) if (b[k].p.length) scene.add(b[k].mesh(mats[k], k !== 'glow'));
  const sun = sunlight(...th.light, th.sun); scene.add(skyOf(th.sky, th.sun, uT), sun, new T.HemisphereLight(...th.hemi));
  if (th.own) Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 72, bottom: -72, near: -40, far: 200 }); // El Salar es más grande
  return { root: scene, focos: focos(b.glow, world.half + 3), propia: th.propia, fog: new T.Fog(fog, th.fog[1], th.fog[2]), exposure: th.exposure, key: th.key, fill: [th.fill[0], th.fill[2]], tour: th.tour, tick: t => { uT.value = t; move(t); } };
}
