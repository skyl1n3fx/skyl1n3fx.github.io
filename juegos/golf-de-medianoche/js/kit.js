// Taller: texturas pintadas en canvas, materiales y un constructor que funde piezas en pocas mallas.
import * as T from 'three';
export const U = { ball: { value: new T.Vector3(0, -99, 0) }, occ: { value: 0 }, time: { value: 0 } };
const col = new T.Color(), m4 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), v = new T.Vector3(), v1 = new T.Vector3(), nm = new T.Matrix3();
let seed = 7; export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; export const reseed = s => { seed = s * 7919 + 11; };

// Todo lo que tape la bola se vuelve calado en vez de estorbar
export function dress(m, { occ = true, felt = false } = {}) {
  m.onBeforeCompile = s => {
    s.uniforms.uBall = U.ball; s.uniforms.uOcc = U.occ;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wpz = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpz = instanceMatrix*wpz;\n#endif\nvWp=(modelMatrix*wpz).xyz;');
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec3 uBall; uniform float uOcc;');
    if (occ) f = f.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if(uOcc>0.){ vec3 ab=uBall-cameraPosition; float L=length(ab); vec3 d=ab/L; float t=dot(vWp-cameraPosition,d); if(t<L-.28){ float r=length(vWp-cameraPosition-d*t); float k=1.-smoothstep(.16,.62,r); vec2 g=floor(gl_FragCoord.xy); float h=fract(52.9829189*fract(dot(g,vec2(.06711056,.00583715)))); if(h<k*1.15*uOcc) discard; } }`);
    if (felt) f = f.replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.5); outgoingLight+=diffuseColor.rgb*fr*.85+vec3(.02)*fr;\n#include <opaque_fragment>');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'g' + occ + felt; return m;
}
export function canvas(w, h, draw, { repeat = null, srgb = true, aniso = 8 } = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); } t.anisotropy = aniso; return t; }
const css = (c, k = 1) => { col.set(c); return `rgb(${[col.r, col.g, col.b].map(x => Math.round(Math.min(1, x ** (1 / 2.2) * k) * 255)).join(',')})`; };
function grain(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = rnd() < .5 ? `rgba(0,0,0,${a * rnd()})` : `rgba(255,255,255,${a * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }

const M = {}; export const mats = M;
export function initKit(env) {
  reseed(3);
  const feltT = canvas(256, 256, (g, w, h) => { g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h); grain(g, w, h, 9000, .1); for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},.06)`; g.beginPath(); const x = rnd() * w, y = rnd() * h, a = rnd() * 6.3; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke(); } }, { repeat: [1, 1] });
  const woodT = canvas(512, 128, (g, w, h) => { g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { const y = rnd() * h, a = rnd() * .2; g.strokeStyle = rnd() < .65 ? `rgba(40,15,0,${a})` : `rgba(255,245,220,${a})`; g.lineWidth = .5 + rnd() * 2.4; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * Math.PI * 2 / w + i) * 3 + Math.sin(x * Math.PI * 6 / w + i * 2) * 1.2); g.stroke(); } for (let i = 0; i < 3; i++) { const x = 60 + rnd() * 390, y = 20 + rnd() * 90; for (let r = 12; r > 1; r -= 2.4) { g.strokeStyle = 'rgba(50,20,0,.22)'; g.beginPath(); g.ellipse(x, y, r * 2, r * .7, 0, 0, 7); g.stroke(); } } }, { repeat: [1, 1] });
  const std = o => new T.MeshStandardMaterial({ envMap: env, envMapIntensity: .55, vertexColors: true, ...o });
  M.felt = dress(std({ map: feltT, roughness: 1, envMapIntensity: .25 }), { occ: false, felt: true });
  M.wood = dress(std({ map: woodT, roughness: .42 })); M.matte = dress(std({ roughness: .8 })); M.satin = dress(std({ roughness: .32 })); M.brass = dress(std({ roughness: .27, metalness: 1, envMapIntensity: 1.5 })); M.steel = dress(std({ roughness: .34, metalness: .85, envMapIntensity: .62 }));
  M.velvet = dress(std({ roughness: .95 }), { felt: true }); M.glow = dress(new T.MeshBasicMaterial({ vertexColors: true })); M.glass = new T.MeshStandardMaterial({ color: 0xbfe0e6, transparent: true, opacity: .13, roughness: .05, metalness: .2, envMap: env, envMapIntensity: 1.6, depthWrite: false }); M.flat = dress(std({ roughness: .9, side: T.DoubleSide }));
  // Parqué en espiga: tablas de 1x4 que se cruzan
  M.floorT = canvas(512, 512, (g, w) => {
    const u = w / 16, tone = ['#a8713f', '#96612f', '#b67f4c', '#8a5629', '#a06a38', '#ad7745']; g.fillStyle = '#6d4220'; g.fillRect(0, 0, w, w);
    const tab = (x, y, W, H, c) => { for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) { g.fillStyle = c; g.fillRect(x * u + ox + .8, y * u + oy + .8, W * u - 1.6, H * u - 1.6); g.fillStyle = 'rgba(255,220,170,.13)'; g.fillRect(x * u + ox + .8, y * u + oy + .8, W > H ? W * u - 1.6 : 2, W > H ? 2 : H * u - 1.6); } };
    for (let d = 0; d < 16; d++) for (let k = 0; k < 2; k++) { const x = (d + k * 8) % 16, y = d; tab(x, y, 4, 1, tone[(d * 5 + k * 3) % 6]); tab((x + 4) % 16, y - 3 + 0, 1, 4, tone[(d * 7 + k * 2 + 1) % 6]); } grain(g, w, w, 7000, .07); }, { repeat: [1, 1] });
  M.halo = canvas(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  M.beamT = canvas(64, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(255,255,255,.9)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  return M;
}

// Primitivas
export const box = (x, y, z) => new T.BoxGeometry(x, y, z), sph = (a = 20, b = 14, ...r) => new T.SphereGeometry(1, a, b, ...r), cyl = (r0, r1, h, n = 18, open = false, hs = 1) => new T.CylinderGeometry(r0, r1, h, n, hs, open), cone = (r, h, n = 14) => new T.ConeGeometry(r, h, n), tor = (R, r, a = 8, b = 26, arc = 6.2832) => new T.TorusGeometry(R, r, a, b, arc), lathe = (pts, n = 24) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
export const tube = (pts, r, n = 16, k = 7, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed), n, r, k, closed);
export function taper(pts, r0, r1, n = 14, k = 7) { const g = tube(pts, 1, n, k), c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), P = g.attributes.position; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = typeof r0 === 'function' ? r0(i / n) : r0 + (r1 - r0) * i / n; for (let j = 0; j <= k; j++) { const a = i * (k + 1) + j; P.setXYZ(a, o.x + (P.getX(a) - o.x) * r, o.y + (P.getY(a) - o.y) * r, o.z + (P.getZ(a) - o.z) * r); } } g.computeVertexNormals(); return g; }
export function rbox(x, y, z, r = .04, s = 2) { const a = new T.Shape(), w = x / 2 - r, h = y / 2 - r; a.moveTo(-w, -h); a.lineTo(w, -h); a.lineTo(w, h); a.lineTo(-w, h); a.closePath(); const g = new T.ExtrudeGeometry(a, { depth: Math.max(.001, z - 2 * r), bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: s }); g.translate(0, 0, -(z / 2 - r)); return g; }
export function plate(pts, depth, bevel = .02, holes = [], seg = 2) { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); for (const h of holes) { const p = new T.Path(); p.absellipse(h[0], h[1], h[2], h[3], 0, 6.2832, true, h[4] || 0); s.holes.push(p); } const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 14 }); g.translate(0, 0, -depth / 2); return g; }

export class Builder {
  constructor() { this.b = {}; }
  // color: número o función (x,y,z) en coordenadas del mundo. rot [x,y,z], esc número o vector
  add(mat, g, color, p = [0, 0, 0], rot = null, esc = 1, uv = 1) {
    const B = this.b[mat] ||= { p: [], n: [], c: [], u: [], i: [] }, base = B.p.length / 3; if (!g.attributes.normal) g.computeVertexNormals();
    q.setFromEuler(eu.set(...(rot || [0, 0, 0]), 'YXZ')); m4.compose(v.set(...p), q, typeof esc === 'number' ? v1.set(esc, esc, esc) : v1.set(...esc)); if (this.M) m4.premultiply(this.M); nm.getNormalMatrix(m4); const P = g.attributes.position, N = g.attributes.normal, V = g.attributes.uv, f = typeof color === 'function'; if (!f) col.set(color); const flip = m4.determinant() < 0;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m4); if (f) col.set(color(v.x, v.y, v.z, P.getX(i), P.getY(i), P.getZ(i))); B.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); B.n.push(v.x, v.y, v.z); B.c.push(col.r, col.g, col.b); B.u.push(V ? V.getX(i) * uv : 0, V ? V.getY(i) * uv : 0); }
    const I = g.index, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const a = base + (I ? I.getX(i) : i), b = base + (I ? I.getX(i + 1) : i + 1), c = base + (I ? I.getX(i + 2) : i + 2); flip ? B.i.push(a, c, b) : B.i.push(a, b, c); } g.dispose(); return this;
  }
  // Cuadrilátero con sombreado plano; k: tono por vértice
  quad(mat, a, b, c, d, color, uv = null, k = null) {
    if (this.M) [a, b, c, d] = [a, b, c, d].map(p => v.set(...p).applyMatrix4(this.M).toArray());
    const B = this.b[mat] ||= { p: [], n: [], c: [], u: [], i: [] }, o = B.p.length / 3, e1 = v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), e2 = v1.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = e1.cross(e2).normalize(); col.set(color);
    [a, b, c, d].forEach((p, i) => { const s = k ? k[i] : 1; B.p.push(...p); B.n.push(n.x, n.y, n.z); B.c.push(col.r * s, col.g * s, col.b * s); if (uv) B.u.push(...uv[i]); else B.u.push(0, 0); }); B.i.push(o, o + 1, o + 2, o, o + 2, o + 3); return this;
  }
  at(p, ry = 0, s = 1, fn, rx = 0, rz = 0) { const old = this.M, M2 = new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s, s, s)); this.M = old ? old.clone().multiply(M2) : M2; fn(this); this.M = old; return this; }
  group({ cast = true, receive = true } = {}) {
    const G = new T.Group(); for (const [k, B] of Object.entries(this.b)) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(B.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(B.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(B.u, 2)); g.setIndex(B.i); const m = new T.Mesh(g, M[k]); m.castShadow = cast && k !== 'glow' && k !== 'glass' && k !== 'felt'; m.receiveShadow = receive && k !== 'glow'; if (k === 'glass') m.renderOrder = 5; G.add(m); } this.b = {}; return G;
  }
}
export function sprite(color, size, op = 1) { const s = new T.Sprite(new T.SpriteMaterial({ map: M.halo, color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; }
export function beam(color, r0, r1, h, op = .2) { const m = new T.Mesh(new T.CylinderGeometry(r0, r1, h, 24, 1, true), new T.MeshBasicMaterial({ map: M.beamT, color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.renderOrder = 6; return m; }
export { css };
