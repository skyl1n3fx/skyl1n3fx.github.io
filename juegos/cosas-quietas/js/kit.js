// Modelado por piezas y el «material de cuento»: color por vértice, luz de lámparas horneada, trama de tinta y contorno.
import * as T from 'three';
const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3(), n3 = new T.Matrix3(), col = new T.Color();
const cache = {}, memo = (k, f) => cache[k] || (cache[k] = f());
const sphG = (a, b) => memo('s' + a + '_' + b, () => new T.SphereGeometry(1, a, b)), cylG = (t, b, h, n) => memo('c' + [t, b, h, n], () => new T.CylinderGeometry(t, b, h, n)), torG = (r, arc, a, b) => memo('t' + [r, arc, a, b], () => new T.TorusGeometry(1, r, a, b, arc));
function boxG(w, h, d, r, seg) {
  return memo('b' + [w, h, d, r, seg], () => {
    if (r <= .006 || Math.min(w, h, d) < .026) return new T.BoxGeometry(w, h, d); // las piezas menudas no necesitan canto redondo
    r = Math.min(r, w / 2, h / 2, d / 2); const k = seg * 2 + 1, g = new T.BoxGeometry(1, 1, 1, k, k, k), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2];
    for (let i = 0; i < P.count; i++) { const c = [P.getX(i), P.getY(i), P.getZ(i)], inn = [], off = []; for (let a = 0; a < 3; a++) { const j = Math.round((c[a] + .5) * k), low = j <= seg, t = low ? j / seg - 1 : (j - seg - 1) / seg; inn[a] = (low ? -1 : 1) * (H[a] - r); off[a] = Math.tan(t * Math.PI / 4); } const l = Math.hypot(...off) || 1; P.setXYZ(i, inn[0] + off[0] / l * r, inn[1] + off[1] / l * r, inn[2] + off[2] / l * r); N.setXYZ(i, off[0] / l, off[1] / l, off[2] / l); }
    return g;
  });
}
export class Builder {
  constructor() { Object.assign(this, { p: [], n: [], o: [], c: [], uv: [], a: [], i: [], st: [], base: new T.Matrix4(), tint: 0, glow: 0 }); }
  push(x = 0, y = 0, z = 0, r = [0, 0, 0], s = 1) { this.st.push(this.base.clone()); this.base.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...r)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s))); return this; }
  pop() { this.base = this.st.pop(); return this; }
  add(g, color, x = 0, y = 0, z = 0, r = null, s = 1) {
    e.set(r?.[0] || 0, r?.[1] || 0, r?.[2] || 0); q.setFromEuler(e); Array.isArray(s) ? s3.set(...s) : s3.setScalar(s); m4.compose(v.set(x, y, z), q, s3).premultiply(this.base); n3.getNormalMatrix(m4);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, off = this.p.length / 3, fn = typeof color === 'function'; if (!fn) col.set(color); const near = new Map();
    for (let i = 0; i < P.count; i++) {
      if (fn) col.set(color(P.getX(i), P.getY(i), P.getZ(i), U ? U.getX(i) : 0)); v.fromBufferAttribute(P, i).applyMatrix4(m4); this.p.push(v.x, v.y, v.z); const key = Math.round(v.x * 2e3) + '|' + Math.round(v.y * 2e3) + '|' + Math.round(v.z * 2e3);
      v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); this.n.push(v.x, v.y, v.z); let a = near.get(key); if (!a) near.set(key, a = [0, 0, 0, []]); a[0] += v.x; a[1] += v.y; a[2] += v.z; a[3].push(off + i); this.c.push(col.r, col.g, col.b); this.a.push(this.tint, this.glow); this.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    for (const a of near.values()) { const l = Math.hypot(a[0], a[1], a[2]) || 1; for (const i of a[3]) { this.o[i * 3] = a[0] / l; this.o[i * 3 + 1] = a[1] / l; this.o[i * 3 + 2] = a[2] / l; } } // normal suavizada para el contorno
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(off + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(off + i); return this;
  }
  b(w, h, d, c, x = 0, y = 0, z = 0, r = null, rad = .02, seg = 1) { return this.add(boxG(w, h, d, rad, seg), c, x, y, z, r); }
  s(r, c, x = 0, y = 0, z = 0, rot = null, a = 14, b = 10) { return this.add(sphG(a, b), c, x, y, z, rot, r); }
  cy(t, b, h, c, x = 0, y = 0, z = 0, r = null, n = 16) { return this.add(cylG(t, b, h, n), c, x, y, z, r); }
  t(R, r, c, x = 0, y = 0, z = 0, rot = null, arc = Math.PI * 2, a = 6, b = 20) { return this.add(torG(r / R, arc, a, b), c, x, y, z, rot, R); }
  l(pts, c, x = 0, y = 0, z = 0, n = 20, r = null) { return this.add(new T.LatheGeometry(pts.map(p => new T.Vector2(Math.max(p[0], .0005), p[1])), n), c, x, y, z, r); }
  u(pts, r, c, n = 14, m = 6) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, m), c); }
  shape(f, depth, c, x = 0, y = 0, z = 0, r = null, s = 1, bevel = 0) { const sh = new T.Shape(); f(sh); return this.add(new T.ExtrudeGeometry(sh, { depth, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 8 }), c, x, y, z, r, s); }
  k(t = 1) { this.tint = t; return this; }
  g(x = 1) { this.glow = x; return this; }
  geo(shade = true) {
    const g = new T.BufferGeometry(); if (shade) { let lo = 1e9, hi = -1e9; for (let i = 1; i < this.p.length; i += 3) { lo = Math.min(lo, this.p[i]); hi = Math.max(hi, this.p[i]); } for (let i = 0; i < this.p.length / 3; i++) { const k = .74 + .26 * Math.sqrt((this.p[i * 3 + 1] - lo) / (hi - lo || 1)); for (let j = 0; j < 3; j++) this.c[i * 3 + j] *= k; } }
    for (const [k, a, n] of [['position', 'p', 3], ['normal', 'n', 3], ['on', 'o', 3], ['color', 'c', 3], ['ex', 'a', 2], ['uv', 'uv', 2]]) g.setAttribute(k, new T.Float32BufferAttribute(this[a], n)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
// ---------- Material ----------
export const U = { uLamp: { value: null }, uLampD: { value: null }, uLampK: { value: 1 }, uTime: { value: 0 }, uRim: { value: new T.Color(.35, .28, .2) }, uInk: { value: .3 } };
const ramp = (() => { const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, f = (a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; const k = .04 + .5 * f(-.06, .1) + .46 * f(.4, .62); d.fill(Math.round(k * 255), i * 4, i * 4 + 3); d[i * 4 + 3] = 255; } const t = new T.DataTexture(d, n, 1); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
// opciones: map, inst (usa tono por ejemplar), local (la trama sigue al objeto), hatch
export function ink(o = {}) {
  const { inst, local, hatch = 1, wob, ...rest } = o, m = new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...rest });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 ex; ${inst ? 'attribute vec3 iTint;' : ''} varying vec3 vW, vWN, vH, vHN; varying float vGl;`)
      .replace('#include <color_vertex>', `#include <color_vertex>\n${inst ? 'vColor.rgb *= mix(vec3(1.), iTint, ex.x);' : ''} vGl = ex.y;`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvec4 wp = vec4(transformed, 1.); vec3 wn = objectNormal;\n#ifdef USE_INSTANCING\nwp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;\n#endif\nwp = modelMatrix * wp; vW = wp.xyz; vWN = normalize(mat3(modelMatrix) * wn); vH = ${local ? 'position' : 'vW'}; vHN = ${local ? 'normal' : 'vWN'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLamp, uLampD; uniform float uLampK, uInk; uniform vec3 uRim; varying vec3 vW, vWN, vH, vHN; varying float vGl;')
      .replace('#include <opaque_fragment>', `
        vec3 N = normalize(vWN); if (!gl_FrontFacing) N = -N; vec2 lu = vec2(vW.x / 20. + .5, (vW.z / 15. + .5) * .5); float ly = clamp((vW.y - .35) / 1.5, 0., 1.);
        vec3 lc = mix(texture2D(uLamp, lu).rgb, texture2D(uLamp, lu + vec2(0., .5)).rgb, ly) * 4.; vec3 ld = normalize(mix(texture2D(uLampD, lu).rgb, texture2D(uLampD, lu + vec2(0., .5)).rgb, ly) * 2. - 1. + vec3(0., .001, 0.));
        float nl = dot(N, ld), wrapk = .2 + .42 * smoothstep(-.25, .12, nl) + .38 * smoothstep(.35, .7, nl); vec3 lampL = lc * wrapk * uLampK;
        outgoingLight += diffuseColor.rgb * lampL + diffuseColor.rgb * diffuseColor.rgb * vGl * (1.1 + uLampK * .7);
        vec3 VV = normalize(cameraPosition - vW); float rim = pow(1. - max(dot(VV, N), 0.), 3.); outgoingLight += uRim * rim * (diffuseColor.rgb * .8 + .2) * (.25 + lc * .5);
        float lum = dot(outgoingLight, vec3(.3, .55, .15)) / (dot(diffuseColor.rgb, vec3(.3, .55, .15)) + .08); vec3 an = abs(vHN); vec2 hp = an.y > .62 ? vH.xz : an.x > an.z ? vH.zy : vH.xy;
        float fd = distance(cameraPosition, vW), ln = sin((hp.x + hp.y * .82) * ${local ? '150.' : '88.'} + sin(hp.x * 17. - hp.y * 9.) * 1.1), wn2 = .5 + .5 * sin(hp.x * 31. + hp.y * 23.); float sh = smoothstep(.62, .12, lum) * smoothstep(9., 2.5, fd) * (1. - min(vGl, 1.));
        outgoingLight *= 1. - uInk * ${hatch.toFixed(2)} * sh * smoothstep(.35 + wn2 * .25, .95, ln);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'ink' + !!inst + !!local + hatch; return m;
}
// Contorno de tinta: la misma malla, inflada y vista por detrás
export function outline(o = {}) {
  const { inst, color = 0x1a0f0c, w = .0095, glow } = o, m = new T.ShaderMaterial({ side: T.BackSide, transparent: !!glow, depthWrite: !glow, uniforms: { c: { value: new T.Color(color) }, w: { value: w }, k: { value: 1 } }, vertexShader: `attribute vec3 on; uniform float w; void main(){ vec4 p = vec4(position, 1.); vec3 n = on;\n#ifdef USE_INSTANCING\n p = instanceMatrix * p; n = mat3(instanceMatrix) * n;\n#endif\n vec4 mv = modelViewMatrix * p; vec3 vn = normalize(mat3(modelViewMatrix) * n); mv.xyz += vn * w * clamp(-mv.z * .28, .55, 3.2); gl_Position = projectionMatrix * mv; }`, fragmentShader: 'uniform vec3 c; uniform float k; void main(){ gl_FragColor = vec4(c, k);\n#include <colorspace_fragment>\n}' }); return m;
}
export function canvasTex(w, h, draw, rep = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; }
// Formas sueltas que usan los objetos
Builder.prototype.half = () => class extends T.CylinderGeometry { constructor(a, b, h) { super(a, b, h, 16, 1, false, 0, Math.PI); } };
Builder.prototype.ball = (r, a, b) => new T.SphereGeometry(r, a, b);
