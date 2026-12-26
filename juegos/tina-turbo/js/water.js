// El río: cinta de agua a lo largo de la pista, con el oleaje de waves.js en el vértice y espuma, cáusticas y baldosas en el fragmento.
import * as T from 'three';
import { GLSL, phases, bigState, BIG } from './waves.js';

// R: red de cáusticas, G: ruido suave, B: burbujas de espuma. Se repite sin costuras.
export function noiseTex(S = 256) {
  let sd = 11; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), cells = n => Array.from({ length: n * n }, (_, i) => [((i % n) + .1 + rnd() * .8) / n, (Math.floor(i / n) + .1 + rnd() * .8) / n]);
  const A = 7, B = 17, ca = cells(A), cb = cells(B), G = 8, gr = [...Array(3)].map((_, o) => Array.from({ length: (G << o) ** 2 }, rnd)), d = new Uint8Array(S * S * 4);
  const vor = (c, n, x, y) => { let a = 9, b = 9; const ix = Math.floor(x * n), iy = Math.floor(y * n); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = c[((iy + j + n) % n) * n + (ix + i + n) % n]; let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const l = Math.hypot(dx, dy) * n; if (l < a) { b = a; a = l; } else if (l < b) b = l; } return [a, b]; };
  const vn = (x, y) => { let r = 0, am = .55; gr.forEach((g, o) => { const n = G << o, fx = x * n, fy = y * n, ix = Math.floor(fx), iy = Math.floor(fy); let u = fx - ix, w = fy - iy; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const at = (i, j) => g[(j % n) * n + (i % n)]; r += am * ((at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - w) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * w); am *= .5; }); return r; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, w = y / S, wx = (u + .02 * Math.sin(w * 12.566)) % 1, wy = (w + .02 * Math.sin(u * 12.566) + 1) % 1, a = vor(ca, A, (wx + 1) % 1, wy), b = vor(cb, B, u, w), i = (y * S + x) * 4; d[i] = 255 * Math.max(0, 1 - (a[1] - a[0]) * 2.6) ** 1.6; d[i + 1] = 255 * vn(u, w); d[i + 2] = 255 * Math.min(1, b[0] * 1.15); d[i + 3] = 255; }
  const t = new T.DataTexture(d, S, S); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// Sol por las ventanas: manchas de luz con la sombra de los travesaños. x, z, medio ancho, medio largo, giro
export const SUN = [[-128, -72, 11, 17, .35], [-92, -112, 9, 13, .35], [-44, -76, 9, 14, .35], [20, -48, 10, 15, .35], [78, -54, 9, 14, .35], [140, -92, 11, 16, .35], [196, -78, 11, 16, .35], [170, -34, 10, 14, .35]];
export const SUNGLSL = `float sunPatch(vec2 p){ float r=0.0; vec2 q; ${SUN.map(([x, z, w, l, a]) => `q=p-vec2(${x.toFixed(1)},${z.toFixed(1)}); q=vec2(${Math.cos(a).toFixed(3)}*q.x+${Math.sin(a).toFixed(3)}*q.y,-${Math.sin(a).toFixed(3)}*q.x+${Math.cos(a).toFixed(3)}*q.y)/vec2(${w.toFixed(1)},${l.toFixed(1)}); if(abs(q.x)<1.1&&abs(q.y)<1.1){ vec2 b=smoothstep(vec2(1.0),vec2(.93),abs(q)); vec2 mm=abs(fract(q*vec2(1.0,1.5)+.5)-.5); vec2 m=smoothstep(vec2(.035,.045),vec2(.075,.1),mm); r=max(r,b.x*b.y*m.x*m.y); }`).join(' ')} return r; }`;

export class Water {
  constructor(scene, tr, tex) {
    this.tr = tr; this.u = { uPh: { value: new T.Vector4() }, uBig: { value: [...Array(BIG.max)].map(() => new T.Vector2()) }, uTime: { value: 0 }, uTex: { value: tex } };
    const mat = this.mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .09, metalness: 0, envMapIntensity: .8 }), head = `${GLSL(tr.len)}`;
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n attribute vec4 aF; attribute vec3 aM; varying vec3 vW; varying vec4 vF; varying vec3 vM; varying float vH;\n${head}`)
        .replace('#include <beginnormal_vertex>', `vec2 gr = swellGrad(position.xz)*aF.z + aF.xy*(bigH(aF.w+.6)-bigH(aF.w-.6))/1.2; vec3 objectNormal = normalize(vec3(normal.x-gr.x, normal.y, normal.z-gr.y));`)
        .replace('#include <begin_vertex>', `float sw = swell(position.xz)*aF.z, bg = bigH(aF.w); vec3 transformed = position + vec3(0.0, sw+bg, 0.0); vW = transformed; vF = aF; vM = aM; vH = sw + bg*.55;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n varying vec3 vW; varying vec4 vF; varying vec3 vM; varying float vH; uniform sampler2D uTex; uniform float uTime; float wFoam; vec2 wN; ${SUNGLSL}`)
        .replace('#include <color_fragment>', `
          vec2 fl = vF.xy*vM.z; float ph = uTime*.55, f1 = fract(ph), f2 = fract(ph+.5), wm = abs(f1*2.0-1.0);
          vec2 uvb = vW.xz*.062, o1 = -fl*(f1-.5)*.062*1.8, o2 = -fl*(f2-.5)*.062*1.8+vec2(.37,.61);
          vec4 A = mix(texture2D(uTex, uvb+o1), texture2D(uTex, uvb+o2), wm);
          vec4 B = mix(texture2D(uTex, uvb*2.3+o1*2.3), texture2D(uTex, uvb*2.3+o2*2.3), wm);
          float e=.012; vec2 uvn = uvb*1.7+vec2(uTime*.03,-uTime*.02); wN = vec2(texture2D(uTex,uvn+vec2(e,0.)).g-texture2D(uTex,uvn-vec2(e,0.)).g, texture2D(uTex,uvn+vec2(0.,e)).g-texture2D(uTex,uvn-vec2(0.,e)).g);
          float m = vM.x, inn = smoothstep(.2, 5.0, m), indoor = step(vW.z, -11.0) + step(98.0, vW.x)*step(vW.z, 12.0);
          vec3 cw = mix(vec3(.16,.70,.66), vec3(.0,.33,.42), inn); cw = mix(cw, vec3(.05,.62,.62), clamp(vH*.7, 0.0, .8));
          vec2 tp = (vW.xz + wN*5.5 - vec2(0.,vH))*.62; vec2 td = abs(fract(tp)-.5); float grout = smoothstep(.44,.485,max(td.x,td.y)); float chk = mod(floor(tp.x)+floor(tp.y),2.0);
          cw *= 1.0 + (chk*.2 - .06 - grout*.3)*(1.0-.55*inn)*smoothstep(170.0,40.0,vViewPosition.z);
          float ca = pow(A.r, 1.3)*.55 + A.r*B.r*1.3; cw += ca*vec3(.30,.58,.46)*.6;
          float bub = B.b, soft = A.g;
          float fe = smoothstep(1.5, .2, m + (soft-.5)*2.6), fc = smoothstep(.62, 1.35, vH + (soft-.5)*1.1), fr = vM.y*.86*smoothstep(.40,.68,soft+vM.y*.10);
          float fm = clamp(max(max(fe*.95, fc), fr), 0.0, 1.0); wFoam = smoothstep(1.02-fm*1.05, 1.12-fm*1.05, bub*.75+soft*.35) * step(.04, fm);
          cw = mix(cw, vec3(.96,1.0,.98), wFoam*.93);
          cw *= 1.0 + sunPatch(vW.xz)*clamp(indoor,0.,1.)*vec3(.55,.46,.26);
          diffuseColor.rgb = cw;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .7, wFoam);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (viewMatrix*vec4(wN.x,0.,wN.y,0.)).xyz*(-1.5)*(1.0-wFoam));');
    };
    this.meshes = []; const add = (p, closed, cut) => { const o = new T.Mesh(this.ribbon(p, closed, cut), mat); o.receiveShadow = true; o.frustumCulled = false; o.renderOrder = cut ? 1 : 0; o.name = 'w' + this.meshes.length; scene.add(o); return o; };
    const n = tr.n, CH = 8; for (let c = 0; c < CH; c++) { const a = Math.floor(c * n / CH), b = Math.floor((c + 1) * n / CH), pts = []; for (let i = a; i <= b; i++) { const q = tr.p[i % n]; pts.push(i >= n ? { ...q, s: q.s + tr.len } : q); } const o = add(pts, true, false); o.frustumCulled = true; o.geometry.computeBoundingSphere(); o.geometry.boundingSphere.radius += 5; this.meshes.push(o); }
    for (const c of tr.cuts) this.meshes.push(add(c.p, false, true));
  }
  ribbon(p, main, cut) {
    const N = cut ? 8 : 15, pos = [], nor = [], aF = [], aM = [], ix = [], L = {}; const skip = [];
    p.forEach((q, i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], sl = (b.y - a.y) / (Math.hypot(b.x - a.x, b.z - a.z) || 1), l = Math.hypot(1, sl);
      for (let j = 0; j <= N; j++) {
        const d = (j / N * 2 - 1) * (q.w + .5), x = q.x - q.tz * d, z = q.z + q.tx * d; this.tr.locate(x, z, q.s % this.tr.len, L);
        pos.push(x, cut ? q.y - .012 : q.y, z); nor.push(-q.tx * sl / l, 1 / l, -q.tz * sl / l); aF.push(q.tx, q.tz, q.r, q.s); aM.push(Math.max(q.w - Math.abs(d), L.m), q.rapid, q.flow);
        skip.push(cut && L.cut < 0 && L.m > 1.4);
        if (i && j) { const k = i * (N + 1) + j, t = [k, k - 1, k - N - 1, k - N - 2]; if (!t.every(v => skip[v])) ix.push(k, k - 1, k - 1 - N, k - 1, k - 2 - N, k - 1 - N); }
      }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('aF', new T.Float32BufferAttribute(aF, 4)); g.setAttribute('aM', new T.Float32BufferAttribute(aM, 3)); g.setIndex(ix); return g;
  }
  update(t, bigs) {
    const p = phases(t, tmp); this.u.uPh.value.set(p[0], p[1], p[2], p[3]); this.u.uTime.value = t % 1000;
    for (let i = 0; i < BIG.max; i++) { const b = bigs[i] && bigState(bigs[i], t, this.tr.len); this.u.uBig.value[i].set(b ? b.s : 0, b ? b.a : 0); }
  }
}
const tmp = [];
