// Miles de hormigas en una sola llamada de dibujo. Cada una se deduce del grupo al que pertenece:
// el servidor de la partida nunca manda posiciones sueltas.
import * as T from 'three';
import { Kit, ball, TEAM, canvas, rng } from './kit.js';
import { WIDE, GAP } from './sim.js';
const MAX = 8000, HN = 4096, H = new Float32Array(HN * 4), rr = rng(99); for (let i = 0; i < H.length; i++) H[i] = rr();
const DIAL = new Float32Array(HN * 2); for (let i = 0; i < HN; i++) { DIAL[i * 2] = Math.cos(i / HN * 6.28318); DIAL[i * 2 + 1] = Math.sin(i / HN * 6.28318); }
const cs = a => DIAL[((a * 651.8986) & 4095) * 2], sn = a => DIAL[((a * 651.8986) & 4095) * 2 + 1];
export const mound = d => d > 1.75 ? 0 : 0.85 * Math.pow(1 - (d / 1.75) ** 2, 1.3);

// Hormiga mirando a +z, de una unidad de largo. `part`: 0 cuerpo, ±1..3 patas, 4 antenas, 5 miga, 6 casco. `tint`: cuánto toma el color de su colonia.
function model(fine) {
  const P = [], N = [], A = [], I = []; let k = 0; const add = (g, part, tint, m) => { if (m) g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); A.push(part, tint); } if (g.index) for (const q of g.index.array) I.push(q + k); else for (let i = 0; i < p.count; i++) I.push(i + k); k += p.count; };
  const M = (x, y, z, a, b, c, rx = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, 0)), new T.Vector3(a, b, c)), [u, v] = fine ? [10, 7] : [5, 3];
  add(ball(1, u, v), 0, 1, M(0, 0.21, -0.29, 0.165, 0.15, 0.235, 0.12)); add(ball(1, fine ? 8 : 4, fine ? 6 : 3), 0, 0.55, M(0, 0.19, 0.03, 0.085, 0.085, 0.13)); add(ball(1, u, v - 1), 0, 0.8, M(0, 0.21, 0.29, 0.125, 0.105, 0.125, -0.1));
  if (fine) for (const s of [-1, 1]) { add(ball(1, 6, 4), 0, -1, M(s * 0.085, 0.25, 0.35, 0.03, 0.035, 0.035)); }
  const limb = (pts, w, part) => { for (let i = 0; i < pts.length - 1; i++) { const a = new T.Vector3(...pts[i]), b = new T.Vector3(...pts[i + 1]), d = b.clone().sub(a), l = d.length(), g = new T.CylinderGeometry(w * 0.7, w, l, fine ? 4 : 3, 1, true); g.applyMatrix4(new T.Matrix4().compose(a.add(b).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1))); add(g, part, 0.12); } };
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { const z = 0.1 - j * 0.08, q = [0.2, 0.02, -0.26][j]; limb(fine ? [[s * 0.05, 0.17, z], [s * 0.24, 0.27, z + q * 0.5], [s * 0.4, 0, z + q]] : [[s * 0.05, 0.22, z], [s * 0.4, 0, z + q]], fine ? 0.024 : 0.032, s * (j + 1)); }
  if (fine) for (const s of [-1, 1]) limb([[s * 0.04, 0.27, 0.36], [s * 0.12, 0.38, 0.45], [s * 0.15, 0.33, 0.6]], 0.016, 4);
  add(fine ? new T.IcosahedronGeometry(0.19, 0) : new T.OctahedronGeometry(0.2, 0), 5, 0, M(0, 0.42, 0.42, 1.1, 0.85, 1)); add(new T.SphereGeometry(1, fine ? 10 : 5, fine ? 4 : 2, 0, 6.2832, 0, 1.7), 6, 0, M(0, 0.24, 0.28, 0.165, 0.17, 0.16));
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aP', new T.Float32BufferAttribute(A, 2)); g.setIndex(I); return g;
}

export class Ants {
  constructor(scene) {
    this.a = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(T.DynamicDrawUsage); this.b = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(T.DynamicDrawUsage); this.n = 0; this.last = 0; this.u = { uT: { value: 0 }, uC: { value: TEAM }, uK: { value: 1 } };
    const m = new T.MeshStandardMaterial({ roughness: 0.32 }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec2 aP;attribute vec4 iA,iB;uniform float uT,uK;uniform vec3 uC[7];varying vec3 vTint;`).replace('#include <beginnormal_vertex>', `
        vec3 P=position,Nn=normal;float pt=aP.x,ph=iB.x,sc=iB.z*uK,fl=iB.w;float dead=step(4.,fl);fl-=dead*4.;float helm=step(2.,fl);fl-=helm*2.;float crumb=step(1.,fl);int tm=int(iB.y+.5);
        vec3 tc=tm>6?vec3(.045,.018,.012):uC[tm];
        if(abs(pt)>.5&&abs(pt)<3.5){float w=sin(ph*13.+(mod(abs(pt),2.)*3.1416)+(pt>0.?0.:3.1416))*(1.-dead);float o=smoothstep(.06,.4,abs(P.x));P.z+=w*.13*o;P.y+=max(0.,cos(ph*13.+(mod(abs(pt),2.)*3.1416)+(pt>0.?0.:3.1416)))*.07*o*(1.-dead);if(dead>.5){P.x*=.6;P.y+=o*.16;}}
        if(pt>3.5&&pt<4.5)P.x+=sin(uT*9.+ph*7.)*.05*smoothstep(.36,.6,P.z);
        if(pt>4.5&&pt<5.5&&crumb<.5||pt>5.5&&helm<.5)P=vec3(0.);
        if(pt<.5)P.y+=abs(sin(ph*13.))*.012;
        if(dead>.5){P.y=.4-P.y;Nn.y=-Nn.y;}
        float ca=cos(iA.w),sa=sin(iA.w);P=vec3(ca*P.x+sa*P.z,P.y,-sa*P.x+ca*P.z)*sc;Nn=vec3(ca*Nn.x+sa*Nn.z,Nn.y,-sa*Nn.x+ca*Nn.z);
        vTint=aP.y<-.5?vec3(.02,.01,.01):pt>5.5?vec3(.36,.16,.06):pt>4.5?vec3(1.,.93,.76):mix(tc*.2+vec3(.03,.012,.006),tc,aP.y);
        vec3 objectNormal=Nn;`).replace('#include <begin_vertex>', 'vec3 transformed=P+iA.xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <color_fragment>', 'diffuseColor.rgb=vTint;').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.16+pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*(diffuseColor.rgb*.5+vec3(.1,.07,.04));\n#include <opaque_fragment>');
    };
    this.geo = [model(false), model(true)]; for (const g of this.geo) { g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); } this.mesh = new T.Mesh(this.geo[0], m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
    // Sombra de contacto: un borrón alargado hacia donde da la luz
    const q = new T.InstancedBufferGeometry(), p = new T.PlaneGeometry(1, 1); q.setAttribute('position', p.attributes.position); q.setIndex(p.index); q.setAttribute('iA', this.a); q.setAttribute('iB', this.b); this.shade = new T.Mesh(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: this.u, vertexShader: 'attribute vec4 iA,iB;uniform float uK;varying vec2 v;void main(){v=position.xy*2.;float c=cos(iA.w),s=sin(iA.w);vec2 q=vec2(position.x*.95,position.y*1.35)*iB.z*uK;vec3 p=vec3(c*q.x+s*q.y+.13*iB.z,iA.y+.03,-s*q.x+c*q.y+.09*iB.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec2 v;void main(){float a=smoothstep(1.,.15,length(v));gl_FragColor=vec4(.2,.1,.05,a*.42);}' })); this.shade.frustumCulled = false; this.shade.renderOrder = 1; scene.add(this.shade, this.mesh);
  }
  // Con zoom no se calculan las que quedan fuera de cuadro
  view(cam) { const e = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements; this.V = [e, p]; }
  out(x, z, r) { if (!this.V) return false; const [e, p] = this.V, vx = e[0] * x + e[8] * z + e[12], vy = e[1] * x + e[9] * z + e[13], vz = -(e[2] * x + e[10] * z + e[14]); return Math.abs(vx * p[0] - vz * p[8]) > vz + r * p[0] || Math.abs(vy * p[5] - vz * p[9]) > vz + r * p[5]; }
  fine(on) { this.mesh.geometry = this.geo[on ? 1 : 0]; }
  begin(t) { this.n = 0; this.u.uT.value = t; this.t = t; }
  put(x, y, z, a, ph, team, s, fl) { const n = this.n; if (n >= MAX) return; const i = n * 4, A = this.a.array, B = this.b.array; A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = a; B[i] = ph; B[i + 1] = team; B[i + 2] = s; B[i + 3] = fl; this.n++; }
  end() { const n = this.n; for (const g of this.geo) g.instanceCount = n; this.shade.geometry.instanceCount = n; for (const a of [this.a, this.b]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }

  // Las que están en casa: ronda alrededor del montículo, más nerviosas si las atacan
  home(n, t, fort) {
    if (this.out(n.x, n.z, 5)) return;
    const q = Math.min(1200, n.d), hot = n.heat > 0 ? 2.4 : 1, salt = n.i * 37; let k = 0, cap = 0, r0 = 1.5, v = 0, spin = 0, step = 0;
    for (let i = 0, ring = -1; i < q; i++, k++) {
      if (k >= cap) { ring++; k = 0; r0 += ring ? 0.4 : 0.34; cap = Math.floor(6.283 * r0 / 0.56); step = 6.28318 / cap; const w = H[(ring * 29 + salt) & 4095]; v = (0.32 + w * 0.4) * (ring % 2 ? 1 : -1); spin = t * v * 1 / r0 + w * 6; }
      const h = ((i + salt) & 4095) * 4, h1 = H[h], h2 = H[h + 1], h3 = H[h + 2], climb = H[h + 3] < 0.1; let r = climb ? 0.45 + 1.1 * (0.5 + 0.5 * sn(t * 0.23 + h1 * 40)) : r0 + 0.16 * sn(t * 0.7 * hot + h1 * 50) + (h2 - 0.5) * 0.2; const a = k * step + spin + (0.55 * step + (hot > 1 ? 0.12 : 0)) * sn(t * (0.5 + h2) * hot + h3 * 40), c = cs(a + 628.3185), s = sn(a + 628.3185), born = Math.min(1, (q - i) * 0.12);
      this.put(n.x + c * r, climb ? mound(r) : 0, n.z + s * r, -a + (v > 0 ? 0 : Math.PI) + 0.45 * sn(t * 1.3 * hot + h2 * 60) * (climb ? 4 : 1), t * Math.abs(v) * 1.1 * hot + h1 * 9, n.o, (0.82 + h2 * 0.2) * born, fort ? 2 : 0);
    }
  }
  // Las que van en fila
  file(w, t, nests, clash) {
    const r = w.route; if (!r.ang) { r.ang = new Float32Array(r.n); for (let i = 0; i < r.n; i++) { const a = Math.max(0, i - 1), b = Math.min(r.n - 1, i + 1); r.ang[i] = Math.atan2(r.x[b] - r.x[a], r.z[b] - r.z[a]); if (i) { while (r.ang[i] - r.ang[i - 1] > Math.PI) r.ang[i] -= 6.28319; while (r.ang[i] - r.ang[i - 1] < -Math.PI) r.ang[i] += 6.28319; } } }
    const g = w.gone, n = w.dn, first = Math.ceil(g), last = Math.min(first + 900, g + n), out = !w.flip, inn = w.b < 100, fight = w.fl & 5, wait = w.fl & 8, len = r.len, k = (r.n - 1) / len, helm = w.m ? 2 : 0; let hide = false;
    for (let i = first; i < last; i++) {
      const lane = (i * 5) % WIDE, h = ((i + w.k * 11 + w.a * 101) & 4095) * 4, h1 = H[h], h2 = H[h + 1], back = (i - g) / WIDE * GAP + h1 * 0.18; let s = w.ds - back; if (s < 0.05) continue; if (s > len) s = len;
      const f = s * k, j = Math.min(r.n - 2, f | 0), u = f - j, a = r.ang[j] + (r.ang[j + 1] - r.ang[j]) * u, c = cs(a + 628.3185), sp = sn(a + 628.3185), pinch = Math.min(1, s / 2.2) * (inn && !fight ? Math.min(1, (len - s) / 2 + 0.12) : 1); let lat = ((lane - (WIDE - 1) / 2) * 0.33 + 0.12 * sn(t * 1.3 + h2 * 40)) * (0.2 + 0.8 * pinch), x = r.x[j] + (r.x[j + 1] - r.x[j]) * u + c * lat, z = r.z[j] + (r.z[j + 1] - r.z[j]) * u - sp * lat, y = 0; if (i % WIDE === 0) hide = this.out(x, z, 2); if (hide) continue; let ang = a + 0.18 * sn(t * 2.1 + h1 * 70), ph = s * 1.05 + h1 * 3;
      if (out && s < 1.75) y = mound(s); if (inn && len - s < 1.75) y = Math.max(y, mound(len - s));
      if (fight || wait) { let near = wait ? 0.5 : w.fl & 4 ? Math.max(0, 1 - back / 2.4) : 0; if (w.fl & 1) for (let q = 0; q < clash.length; q += 2) { const d = Math.abs(clash[q] / 10 - x) + Math.abs(clash[q + 1] / 10 - z); if (d < 3) near = Math.max(near, 1 - d / 3); } if (near > 0) { const e = near * 0.75; x += sn(t * 7 * (0.6 + h1) + h2 * 90) * e * (0.6 + 0.5 * Math.abs(lat)); z += cs(t * 6.3 * (0.6 + h2) + h1 * 90 + 60) * e; y += near * 0.16 * Math.max(0, sn(t * 13 + h1 * 80)); ang += near * 2.2 * sn(t * 5 + h2 * 77); ph += t * 1.6 * near; } if (wait) ph += t * 0.4; }
      this.put(x, y, z, ang, ph, w.o, 0.94 + h2 * 0.2, helm + (h1 < 0.16 ? 1 : 0));
    }
  }
  // Las que cargan comida: apretadas alrededor, empujando hacia donde va
  haul(f, r, t, w) { const n = f.dn, mv = Math.hypot(f.vx || 0, f.vz || 0), dir = Math.atan2(f.vx || 0, f.vz || 0); for (let i = 0; i < n; i++) { const h = ((i + f.i * 7) & 4095) * 4, h1 = H[h], a = i * 2.39996 + 0.1 * sn(t * 2 + h1 * 60), q = r + 0.1 + Math.floor(i / (r * 13)) * 0.42 + H[h + 1] * 0.2, x = f.x + cs(a + 628.3185) * q, z = f.z + sn(a + 628.3185) * q, go = Math.min(1, mv / 1.2), face = Math.atan2(f.x - x, f.z - z); this.put(x, 0, z, go > 0.4 ? dir + 0.3 * sn(t * 3 + h1 * 50) : face, t * (0.35 + go * 1.5) + h1 * 5, f.o, 1, 0); } }
}

// Hormigas que escriben: el título del menú y las caras del final. Cada una camina hasta su sitio y ahí se queda mordisqueando.
export class Writing {
  constructor(scene) { this.scene = scene; this.pts = []; this.t0 = 0; this.team = 7; this.px = new Float32Array(0); this.mat = new T.MeshStandardMaterial({ color: '#c4142c', roughness: 0.14, transparent: true, envMapIntensity: 1.6 }); this.mesh = new T.Mesh(new T.PlaneGeometry(1, 1), this.mat); this.mesh.rotation.x = -Math.PI / 2; this.mesh.position.y = 0.05; this.mesh.receiveShadow = true; this.mesh.visible = false; this.mesh.renderOrder = 0; scene.add(this.mesh); }
  // lines: textos; w: ancho en el suelo; x, z: centro
  set(lines, { x, z, w, team = 7, jam = '#c4142c', font, count = 1500, seed = 3, now = 0, walk = true, lead = 0.86, y = 0.05 }) {
    const key = JSON.stringify([lines, team, count, lead, font]); this.mesh.position.set(x, y, z); this.y = y; this.x = x; this.z = z; this.walk = walk;
    if (key !== this.key) {
      this.key = key; this.t0 = now; const W = 1024, S = 200, pad = 50, m = canvas(4, 4, () => {}).getContext('2d'); m.font = font.replace('{}', S); const wide = Math.max(...lines.map(l => m.measureText(l).width)), fs = S * (W - pad * 2) / wide, L = fs * lead, HH = Math.ceil(L * (lines.length - 1) + fs * 1.22 + pad); this.ratio = HH / W;
      const draw = (g, blur, fill) => { g.save(); g.fillStyle = '#000'; g.fillRect(0, 0, W, HH); g.filter = blur ? `blur(${blur}px)` : 'none'; g.fillStyle = g.strokeStyle = fill; g.lineJoin = 'round'; g.lineWidth = 7; g.font = font.replace('{}', fs); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; lines.forEach((l, i) => { const Y = pad / 2 + fs * 0.88 + i * L; g.strokeText(l, W / 2, Y); g.fillText(l, W / 2, Y); }); const r = rng(seed); for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(r() * W, r() * HH, 2 + r() * r() * 8, 0, 7); g.fill(); } g.restore(); };
      const sharp = canvas(W, HH, g => draw(g, 1.2, '#fff')), soft = canvas(W, HH, g => draw(g, 9, '#fff')), a = sharp.getContext('2d').getImageData(0, 0, W, HH).data, b = soft.getContext('2d').getImageData(0, 0, W, HH).data;
      const nor = canvas(W, HH, g => { const d = g.createImageData(W, HH), hgt = (X, Y) => Math.sqrt(b[(Math.max(0, Math.min(HH - 1, Y)) * W + Math.max(0, Math.min(W - 1, X))) * 4] / 255); for (let Y = 0; Y < HH; Y++) for (let X = 0; X < W; X++) { const i = (Y * W + X) * 4, dx = (hgt(X - 2, Y) - hgt(X + 2, Y)) * 3.4, dy = (hgt(X, Y + 2) - hgt(X, Y - 2)) * 3.4, l = Math.hypot(dx, dy, 1); d.data[i] = 128 + dx / l * 127; d.data[i + 1] = 128 + dy / l * 127; d.data[i + 2] = 128 + 127 / l; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); });
      for (const k of ['alphaMap', 'normalMap']) this.mat[k]?.dispose(); this.mat.alphaMap = new T.CanvasTexture(sharp); this.mat.normalMap = new T.CanvasTexture(nor); this.mat.needsUpdate = true;
      const r = rng(seed), c = [], step = Math.sqrt(W * HH / 60000); for (let Y = step; Y < HH - step; Y += step) for (let X = step; X < W - step; X += step) { const X1 = X + (r() - 0.5) * step, Y1 = Y + (r() - 0.5) * step, i = ((Y1 | 0) * W + (X1 | 0)) * 4; if (a[i] > 200 && b[i] > 200) c.push([X1 / W - 0.5, (Y1 - HH / 2) / W, 0]); else if (a[i] < 90 && b[i] > 62) c.push([X1 / W - 0.5, (Y1 - HH / 2) / W, 1]); }
      for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } c.sort((p, q) => q[2] - p[2]); const edge = c.filter(p => p[2]).slice(0, Math.floor(count * 0.9)), mid = c.filter(p => !p[2]).slice(0, count - edge.length); this.pts = [...edge, ...mid].map(p => ({ u: p[0], v: p[1], a: r() * 6.28, f: r() * 26 + 12, d: r() * 1.6, ox: 0, oz: 0, s: 0.72 + r() * 0.22 }));
    }
    this.mat.color.set(jam); this.team = team; this.w = w; this.mesh.scale.set(w, w * this.ratio, 1); this.mesh.visible = true;
  }
  hide() { this.mesh.visible = false; this.key = null; this.pts = []; }
  draw(ants, t, dt, mouse) {
    if (!this.mesh.visible) return; const age = t - this.t0, grow = this.walk ? Math.min(1, age / 0.9) : 1; this.mat.opacity = grow;
    for (const p of this.pts) {
      let x = this.x + p.u * this.w, z = this.z + p.v * this.w, a = p.a + 0.4 * Math.sin(t * 0.8 + p.d * 9), ph = t * 0.16 + p.d; const k = this.walk ? Math.max(0, 1 - Math.max(0, age - p.d * 0.5) / 1.7) : 0;
      if (k > 0) { const e = k * k * (3 - 2 * k), d = e * p.f, b = p.a * 1.7; x += Math.cos(b) * d; z += Math.sin(b) * d * 0.7; a = Math.atan2(-Math.cos(b), -Math.sin(b) * 0.7) + 0.3 * Math.sin(t * 5 + p.d * 30); ph = t * 5 + p.d; }
      if (mouse) { const dx = x + p.ox - mouse.x, dz = z + p.oz - mouse.z, d = Math.hypot(dx, dz); if (d < 3.2 && d > 0.01) { const f = (3.2 - d) * 9 * dt; p.ox += dx / d * f; p.oz += dz / d * f; a = Math.atan2(dx, dz); ph = t * 6 + p.d; } } p.ox *= 1 - dt * 1.4; p.oz *= 1 - dt * 1.4; if (Math.abs(p.ox) + Math.abs(p.oz) > 0.25) { if (!mouse) a = Math.atan2(-p.ox, -p.oz); ph = t * 4 + p.d; }
      ants.put(x + p.ox, this.y, z + p.oz, a, ph, this.team, p.s, 0);
    }
  }
}
