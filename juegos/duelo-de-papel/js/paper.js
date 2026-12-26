// El papel: tintes, material que se dobla en la tarjeta gráfica y texturas pintadas al arrancar.
import * as T from 'three';
import { facets } from './figures.js';
export const DYES = [
  { n: 'Rubia', hex: '#c63d2b', deep: '#8f2419', pale: '#eeb6a4' },
  { n: 'Añil', hex: '#2f5688', deep: '#1c3560', pale: '#a9c0d8' },
  { n: 'Cúrcuma', hex: '#dc961a', deep: '#a1660a', pale: '#f3d694' },
  { n: 'Musgo', hex: '#64853a', deep: '#40591f', pale: '#c3d1a2' },
];
export const CREAM = '#f4ead7', INKC = '#2b2622';
const col = h => new T.Color(h);
export const clock = { value: 0 };

const FOLD = `
attribute vec3 flatp; attribute vec4 aux; attribute vec3 bary; varying vec3 vB; varying vec3 vO; varying float vTone;
uniform float uFold; uniform float uCrush; uniform float uFlap; uniform float uSeed; uniform float uTime;
float backOut(float t){ float s=1.9; t-=1.; return t*t*((s+1.)*t+s)+1.; }
vec3 fold(vec3 p){
  float d=aux.y; float t=clamp(uFold*1.75-d*.75,0.,1.); float e=backOut(t);
  vec3 q=mix(flatp,p,e); float w=(1.-t)*1.1*step(.0001,uFold); float c=cos(w),s=sin(w); q.xz=mat2(c,-s,s,c)*q.xz; q.y+=sin(t*3.1416)*.1*aux.z;
  float wing=smoothstep(.16,.62,abs(p.x))*uFlap*t; q.y+=wing*(sin(uTime*(3.2+uSeed)+uSeed*9.)*.055+.012); q.y+=sin(uTime*1.7+uSeed*7.)*.006*p.y*t;
  vec3 h=fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453)-.5;
  vec3 ball=vec3(0.,.17,0.)+normalize(h+.001)*(.13+.07*fract(h.x*91.7)); return mix(q,ball,uCrush);
}`;
export function paperMaterial(dye, seed = 0.3) {
  const c = typeof dye === 'number' ? DYES[dye] : dye, u = { uFold: { value: 1 }, uCrush: { value: 0 }, uFlap: { value: 1 }, uSeed: { value: seed }, uTime: clock, uA: { value: col(c.hex) }, uB: { value: col(CREAM) }, uC: { value: col(c.deep) }, uPat: { value: typeof dye === 'number' ? dye : 0 }, uGlow: { value: 0 }, uAlpha: { value: 1 } };
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.92, metalness: 0, flatShading: true });
  m.userData.u = u; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FOLD).replace('#include <begin_vertex>', 'vec3 transformed=fold(position); vB=bary; vO=position; vTone=aux.x;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vB; varying vec3 vO; varying float vTone; uniform vec3 uA,uB,uC; uniform float uPat,uGlow,uAlpha,uSeed;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      float washi(vec2 q){ if(uPat<.5){ vec2 g=q*vec2(1.,2.); float r=floor(g.y); g.x+=mod(r,2.)*.5; vec2 f=vec2(fract(g.x)-.5,fract(g.y)); return step(.5,fract(length(f*vec2(1.,.5))*5.5)); }
        if(uPat<1.5){ vec2 f=fract(q)-.5; return step(.27,length(f)); } if(uPat<2.5) return step(.45,fract(q.x*.7+q.y*.7)); vec2 f=floor(q*1.2); return mod(f.x+f.y,2.); }`)
      .replace('#include <color_fragment>', `
      vec3 base=vTone<.5?uA:vTone<1.5?uB:mix(uB,uC,washi(vec2(vO.x+vO.z*.6,vO.y+vO.z*.5)*9.)*.86);
      float fib=n2(vO.xy*vec2(38.,9.)+vO.z*20.)*.5+n2(vO.zy*vec2(70.,60.))*.5; base*=.9+.2*fib;
      float ed=min(vB.x,min(vB.y,vB.z)); float line=1.-smoothstep(0.,fwidth(ed)*1.6+.004,ed); base=mix(base,min(base*1.25+.13,vec3(1.)),line*.55);
      diffuseColor.rgb=base; diffuseColor.a=uAlpha;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(uGlow+.06);');
  }; m.customProgramCacheKey = () => 'papel'; return m;
}
export function foldDepth(u) { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FOLD).replace('#include <begin_vertex>', 'vec3 transformed=fold(position); vB=bary; vO=position; vTone=aux.x;'); }; m.customProgramCacheKey = () => 'papel-sombra'; return m; }

const geos = {};
export function figureGeometry(id) {
  if (geos[id]) return geos[id]; const { tris, hi } = facets(id), n = tris.length, pos = new Float32Array(n * 9), fl = new Float32Array(n * 9), aux = new Float32Array(n * 12), ba = new Float32Array(n * 9);
  tris.forEach((t, i) => t.p.forEach((p, j) => { const k = i * 9 + j * 3, [x, y, z] = p; pos.set(p, k);
    let a = x, b = z - (y / hi - 0.4) * 0.35; const L = Math.max(Math.abs(a), Math.abs(b), 0.001), r = Math.min(0.46, 0.14 + Math.hypot(x, z, y * 0.55) * 0.42); a = a / L * r; b = b / L * r; fl.set([a, 0.012 + 0.02 * y, b], k);
    aux.set([t.tone, Math.min(1, y / hi * 0.8 + Math.abs(x) * 0.35), 1 + (j - 1) * 0.3, 0], i * 12 + j * 4); ba[k + j] = 1; }));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('flatp', new T.BufferAttribute(fl, 3)); g.setAttribute('aux', new T.BufferAttribute(aux, 4)); g.setAttribute('bary', new T.BufferAttribute(ba, 3)); g.computeVertexNormals(); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.4, 0), 1.4); g.userData.hi = hi; return geos[id] = g;
}

// ---- Texturas ----
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
export const woodTexture = () => tex(canvas(1024, 1024, (g, w, h) => { const r = rnd(77); const planks = 4, H = h / planks;
  for (let p = 0; p < planks; p++) { const l = 79 + r() * 5; g.fillStyle = `hsl(${35 + r() * 4} ${40 + r() * 8}% ${l}%)`; g.fillRect(0, p * H, w, H); g.save(); g.beginPath(); g.rect(0, p * H, w, H); g.clip(); const cx = r() * w, cy = p * H + H * (0.3 + r() * 0.4);
    for (let i = 0; i < 46; i++) { const o = (i / 46 - 0.5) * H * 1.5; g.strokeStyle = `hsla(${26 + r() * 6},38%,${50 + r() * 14}%,${0.07 + r() * 0.18})`; g.lineWidth = 0.6 + r() * 2.4; g.beginPath(); for (let x = -10; x <= w + 10; x += 24) { const k = Math.exp(-(((x - cx) / 210) ** 2)), bow = Math.sign(o) * k * 34 * Math.exp(-Math.abs(o) / 60), y = cy + o + bow + Math.sin(x * 2 * Math.PI / w + p) * 4 + (r() - 0.5) * 0.8; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `hsla(28,40%,40%,${r() * 0.12})`; g.fillRect(r() * w, p * H + r() * H, 6 + r() * 40, 1); } g.restore(); g.fillStyle = 'rgba(84,52,22,.55)'; g.fillRect(0, p * H, w, 2.5); g.fillStyle = 'rgba(255,240,210,.5)'; g.fillRect(0, p * H + 2.5, w, 2); } }), 1);
// La hoja del tablero: fibras, marcas de doblez y cada orilla teñida con el color de quien se sienta ahí
export function paintSheet(c, seats, lamps) {
  const g = c.getContext('2d'), W = c.width, r = rnd(4242), m = W * 0.3 / 5.6, cell = (W - 2 * m) / 5; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#eee5d3'; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 1500; i++) { g.strokeStyle = r() < 0.5 ? `rgba(255,252,240,${r() * 0.5})` : `rgba(150,118,72,${r() * 0.16})`; g.lineWidth = 0.5 + r() * 1.3; const x = r() * W, y = r() * W, a = r() * 6.3, l = 8 + r() * 46; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r() * 16 - 8, y + Math.sin(a) * l * 0.5 + r() * 16 - 8, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.globalCompositeOperation = 'multiply';
  for (const { side, c: ci } of seats) { g.save(); g.translate(W / 2, W / 2); g.rotate([0, Math.PI / 2, Math.PI, -Math.PI / 2][side]); g.translate(-W / 2, -W / 2); // la tinta sube por el papel desde la orilla
    const d = DYES[ci]; for (let k = 0; k < 3; k++) { g.globalAlpha = [0.34, 0.3, 0.5][k]; g.fillStyle = [d.pale, d.pale, d.hex][k]; const top = W - [m + cell * 1.02, m + cell * 0.72, m * 0.82][k]; g.beginPath(); g.moveTo(0, W); for (let x = 0; x <= W; x += W / 60) g.lineTo(x, top + Math.sin(x * 0.02 + k * 2) * 7 + (r() - 0.5) * [26, 24, 9][k] + Math.sin(x * 0.007 + side) * 10); g.lineTo(W, W); g.fill(); } g.restore(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (let i = 0; i <= 5; i++) for (const v of [0, 1]) { const p = m + i * cell; g.save(); if (v) { g.translate(W, 0); g.rotate(Math.PI / 2); } const gr = g.createLinearGradient(0, p - 7, 0, p + 7); gr.addColorStop(0, 'rgba(120,88,46,0)'); gr.addColorStop(0.44, 'rgba(120,88,46,.42)'); gr.addColorStop(0.56, 'rgba(255,252,240,.6)'); gr.addColorStop(1, 'rgba(255,253,244,0)'); g.fillStyle = gr; g.fillRect(m * 0.2, p - 7, W - m * 0.4, 14); g.restore(); }
  for (const [x, y] of lamps) { const cx = m + (x + 0.5) * cell, cy = m + (y + 0.5) * cell; g.strokeStyle = 'rgba(178,96,30,.55)'; for (let k = 0; k < 3; k++) { g.lineWidth = [7, 2.5, 2][k]; g.beginPath(); for (let a = 0; a <= 6.4; a += 0.1) { const R = cell * [0.41, 0.35, 0.45][k] + (r() - 0.5) * 2.5; g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } g.stroke(); } }
}
export const backTexture = () => tex(canvas(128, 184, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 184); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 3; for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) for (let k = 1; k < 4; k++) { g.beginPath(); g.arc(x * 26 + (y % 2) * 13, y * 26 + 14, k * 4.4, Math.PI, 0); g.stroke(); } g.fillStyle = 'rgba(255,250,235,.95)'; g.beginPath(); g.moveTo(64, 62); g.lineTo(94, 92); g.lineTo(64, 122); g.lineTo(34, 92); g.fill(); g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(64, 62); g.lineTo(94, 92); g.lineTo(64, 122); g.fill(); }));
export const softDot = () => tex(canvas(128, 128, g => { const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.25, 'rgba(255,255,255,.55)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); }));
// Cuadro y trazo de pincel, en blanco para teñirlos después
export const brushSquare = () => tex(canvas(256, 256, g => { const r = rnd(9); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let i = 0; i < 13; i++) { g.lineWidth = 17 + r() * 8; g.globalAlpha = 0.5 + r() * 0.3; const y = 28 + i * 16.6; g.beginPath(); g.moveTo(26 + r() * 12, y + r() * 4); g.quadraticCurveTo(128, y + (r() - 0.5) * 9, 230 - r() * 12, y + r() * 4); g.stroke(); } }));
export const brushRing = () => tex(canvas(256, 256, g => { const r = rnd(5); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let k = 0; k < 26; k++) { g.globalAlpha = 0.25 + r() * 0.4; g.lineWidth = 1 + r() * 5; const R = 92 + (r() - 0.5) * 20, a = 0.5 + r() * 0.3; g.beginPath(); g.arc(128, 128, R, a, a + 5.5 - r() * 0.8); g.stroke(); } }));
export const slashTexture = () => tex(canvas(256, 64, g => { const r = rnd(31); for (let i = 0; i < 40; i++) { g.strokeStyle = '#fff'; g.globalAlpha = 0.3 + r() * 0.6; const o = (r() - 0.5) * 34, l = 1 - Math.abs(o) / 30; g.lineWidth = 1 + r() * 3.4; g.beginPath(); g.moveTo(12 + r() * 30 + Math.abs(o), 32 + o * 0.7); g.quadraticCurveTo(128, 32 + o * 1.1 - 8, 150 + 95 * l * (0.6 + r() * 0.4), 32 + o * 0.25); g.stroke(); } }));
export const markTexture = () => tex(canvas(128, 128, g => { g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 15; g.globalAlpha = 0.95; g.beginPath(); g.moveTo(40, 40); g.quadraticCurveTo(66, 60, 90, 88); g.moveTo(88, 38); g.quadraticCurveTo(62, 66, 40, 92); g.stroke(); }));
