// Herramientas de modelado: junta muchas piezas en una sola malla con color por vértice, y dibuja texturas.
import * as T from 'three';
const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3(), n3 = new T.Matrix3(), col = new T.Color();

// Dos niveles de detalle: con lod=true cada pieza se guarda también en versión sencilla (this.lo) y las dos viajan en
// la misma geometría, una detrás de otra; al dibujar se elige el tramo. uv lleva [rugosidad, metal] en las mallas fundidas.
export class Builder {
  constructor(lod = false, fine = .3) { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.stack = []; this.base = new T.Matrix4(); this.lo = lod ? new Builder() : null; this.fine = fine; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { this.stack.push(this.base.clone()); this.base.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(s, s, s))); return this; }
  pop() { this.base = this.stack.pop(); return this; }
  // color: hex, función (x,y,z)->hex en coordenadas locales de la pieza, o null si la pieza ya trae sus colores
  add(g, color, x = 0, y = 0, z = 0, r = null, s = 1) {
    e.set(r?.[0] || 0, r?.[1] || 0, r?.[2] || 0); q.setFromEuler(e); Array.isArray(s) ? s3.set(...s) : s3.setScalar(s);
    m4.compose(v.set(x, y, z), q, s3).premultiply(this.base); n3.getNormalMatrix(m4);
    if (!g.boundingSphere) g.computeBoundingSphere(); const size = g.boundingSphere.radius * m4.getMaxScaleOnAxis();
    this.put(g.lod && size < this.fine ? g.lod(.62) : g, color); if (this.lo) this.lo.put(g.lod ? g.lod(size < .6 ? .42 : size < 3 ? .52 : size < 8 ? .7 : .9) : g, color); return this;
  }
  put(g, color) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, off = this.p.length / 3, fn = typeof color === 'function'; if (!fn && color !== null) col.set(color);
    for (let i = 0; i < P.count; i++) {
      if (fn) col.set(color(P.getX(i), P.getY(i), P.getZ(i))); else if (color === null) col.fromBufferAttribute(C, i);
      v.fromBufferAttribute(P, i).applyMatrix4(m4); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(col.r, col.g, col.b); this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(off + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(off + i);
  }
  quad(a, b, c, d, n, uv, color = 0xffffff) { // a,b,c,d en sentido antihorario visto desde n
    const o = this.p.length / 3; col.set(color); [a, b, c, d].forEach((k, i) => { this.p.push(...k); this.n.push(...n); this.c.push(col.r, col.g, col.b); this.u.push(...uv[i]); }); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); return this;
  }
  fuse(b, rough, metal = 0) { // suma otra malla anotando su material en uv
    const cat = (A, B) => { const off = A.p.length / 3; for (const k of ['p', 'n', 'c']) for (const x of B[k]) A[k].push(x); for (let i = 0; i < B.p.length / 3; i++) A.u.push(rough, metal); for (const x of B.i) A.i.push(off + x); };
    cat(this, b); if (this.lo) cat(this.lo, b.lo || b); return this;
  }
  geo() {
    const L = this.lo, nv = this.p.length / 3, j = (a, b) => (L ? a.concat(b) : a), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(j(this.p, L?.p), 3)); g.setAttribute('normal', new T.Float32BufferAttribute(j(this.n, L?.n), 3)); g.setAttribute('color', new T.Float32BufferAttribute(j(this.c, L?.c), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(j(this.u, L?.u), 2));
    g.setIndex(j(this.i, L?.i.map(k => k + nv))); g.computeBoundingSphere(); if (L) { g.userData.lod = [this.i.length, L.i.length]; g.setDrawRange(0, this.i.length); } return g;
  }
  // Parte la malla en celdas para que la cámara y las sombras descarten lo que no se ve
  chunks(mat, size = 64, cast = true, recv = true, name = 'x') {
    const g = new T.Group(), cells = {}, split = (B, slot) => {
      const { p, n, c, u, i: ix } = B, by = {}; for (let k = 0; k < ix.length; k += 3) (by[Math.floor(p[ix[k] * 3] / size) + ',' + Math.floor(p[ix[k] * 3 + 2] / size)] ||= []).push(ix[k], ix[k + 1], ix[k + 2]);
      for (const k in by) { const top = (cells[k] ||= new Builder(!!this.lo)), b = slot ? top.lo : top, map = new Map(); for (const v of by[k]) { let w = map.get(v); if (w === undefined) { map.set(v, w = b.p.length / 3); b.p.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); b.n.push(n[v * 3], n[v * 3 + 1], n[v * 3 + 2]); b.c.push(c[v * 3], c[v * 3 + 1], c[v * 3 + 2]); b.u.push(u[v * 2], u[v * 2 + 1]); } b.i.push(w); } }
    };
    split(this, 0); if (this.lo) split(this.lo, 1); for (const k in cells) { const m = cells[k].mesh(mat, cast, recv); m.name = name + ':' + k; m.matrixAutoUpdate = false; g.add(m); } return g;
  }
  mesh(mat, cast = true, recv = true) { const m = levels(new T.Mesh(this.geo(), mat)); m.castShadow = cast; m.receiveShadow = recv; return m; }
}
// Elige el tramo de la geometría al dibujar: m.low para lo lejano; las sombras siempre usan el sencillo
export function levels(m) {
  const set = low => { const r = m.geometry.userData.lod; if (r) m.geometry.setDrawRange(low ? r[0] : 0, low ? r[1] : r[0]); };
  m.low = false; m.onBeforeRender = () => set(m.low); m.onBeforeShadow = () => set(true); return m;
}

// Formas base compartidas. lod(k) da la misma forma con menos segmentos.
const cache = {}, memo = (k, f) => cache[k] || (cache[k] = f()), seg = (n, k, min) => (n <= min ? n : Math.max(min, Math.round(n * k))), lod = (g, f) => { g.lod = f; return g; };
export const sph = (a = 20, b = 14) => memo('s' + a + b, () => lod(new T.SphereGeometry(1, a, b), k => sph(seg(a, k, 6), seg(b, k, 4))));
export const cyl = (rt = 1, rb = 1, h = 1, n = 20, open = false) => memo('c' + [rt, rb, h, n, open], () => lod(new T.CylinderGeometry(rt, rb, h, n, 1, open), k => cyl(rt, rb, h, seg(n, k, 6), open)));
export const cone = (n = 20) => memo('k' + n, () => lod(new T.ConeGeometry(1, 1, n), k => cone(seg(n, k, 6))));
export const tor = (r = .2, arc = Math.PI * 2, a = 10, b = 28) => memo('t' + [r, arc, a, b], () => lod(new T.TorusGeometry(1, r, a, b, arc), k => tor(r, arc, seg(a, k, 4), seg(b, k, 10))));
const own = (g, f) => { const c = {}; return lod(g, k => (c[k] ||= f(k))); };
export const lathe = (pts, n = 28) => own(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n), k => lathe(pts, seg(n, k, 8)));
export function rbox(w, h, d, r = .15, seg = 3) { // caja redondeada
  return memo('b' + [w, h, d, r, seg], () => {
    if (seg < 1 || r <= .02) return new T.BoxGeometry(w, h, d); r = Math.min(r, w / 2, h / 2, d / 2); const g = new T.BoxGeometry(1, 1, 1, seg * 2 + 1, seg * 2 + 1, seg * 2 + 1), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2], k = seg * 2 + 1;
    for (let i = 0; i < P.count; i++) {
      const c = [P.getX(i), P.getY(i), P.getZ(i)], inn = [], off = [];
      for (let a = 0; a < 3; a++) { const j = Math.round((c[a] + .5) * k), low = j <= seg; const t = low ? j / seg - 1 : (j - seg - 1) / seg; inn[a] = (low ? -1 : 1) * (H[a] - r); off[a] = Math.tan(t * Math.PI / 4); }
      const l = Math.hypot(...off) || 1; P.setXYZ(i, inn[0] + off[0] / l * r, inn[1] + off[1] / l * r, inn[2] + off[2] / l * r); N.setXYZ(i, off[0] / l, off[1] / l, off[2] / l);
    } return lod(g, () => rbox(w, h, d, r, r > Math.min(w, h, d) * .3 ? 1 : 0));
  });
}
export const tube = (pts, r, n = 24, m = 8) => own(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, m), k => tube(pts, r, seg(n, k, 5), seg(m, k, 4)));

// Texturas dibujadas
export function canvasTex(w, h, draw, rep = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
const COB = '#1f4e9e', COB2 = '#5b8fd0', CREAM = '#fbf7ea';
export function drawAzulejo(g, S) { // una baldosa que casa con sus vecinas
  g.fillStyle = CREAM; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  const u = S / 100; g.save(); g.scale(u, u);
  for (let k = 0; k < 4; k++) {
    g.save(); g.translate(50, 50); g.rotate(k * Math.PI / 2); g.translate(-50, -50);
    g.strokeStyle = COB; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 38, 0, Math.PI / 2); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 46, 0, Math.PI / 2); g.stroke();
    g.fillStyle = COB2; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 24, 0, Math.PI / 2); g.fill(); g.fillStyle = '#f2b632'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 11, 0, Math.PI / 2); g.fill();
    g.fillStyle = COB; g.beginPath(); g.moveTo(50, 50); g.quadraticCurveTo(38, 32, 50, 14); g.quadraticCurveTo(62, 32, 50, 50); g.fill();
    g.fillStyle = COB2; g.save(); g.translate(50, 50); g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, -17, 4.5, 11, 0, 0, 7); g.fill(); g.restore();
    g.restore();
  }
  g.fillStyle = '#f2b632'; g.beginPath(); g.arc(50, 50, 7, 0, 7); g.fill(); g.strokeStyle = COB; g.lineWidth = 2; g.stroke(); g.restore();
  g.strokeStyle = 'rgba(120,150,170,.55)'; g.lineWidth = S * .018; g.strokeRect(0, 0, S, S);
}
export const azulejo = () => canvasTex(256, 256, (g, S) => drawAzulejo(g, S));
export const checker = (a, b, grout = 'rgba(90,60,40,.25)', n = 2) => canvasTex(256, 256, (g, S) => { const k = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * k, j * k, k, k); g.strokeStyle = grout; g.lineWidth = 3; g.strokeRect(i * k, j * k, k, k); } });
export const hexTile = () => canvasTex(256, 222, (g, w, h) => {
  g.fillStyle = '#a9ccd0'; g.fillRect(0, 0, w, h); const R = w / 6, H = h / 2;
  const hex = (x, y, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i * Math.PI / 3) * R * .94, y + Math.sin(i * Math.PI / 3) * R * .94); g.fill(); };
  for (let i = -1; i < 5; i++) for (let j = -1; j < 4; j++) hex(i * R * 1.5, j * H + (i & 1 ? H / 2 : 0), i === 1 && j === 1 ? '#2f63ae' : (i === 5 ? '#2f63ae' : '#f7fbf8'));
});
export const wallpaper = (bg, st, dot) => canvasTex(256, 256, (g, S) => {
  g.fillStyle = bg; g.fillRect(0, 0, S, S); g.fillStyle = st; g.fillRect(0, 0, S / 4, S); g.fillRect(S / 2, 0, S / 4, S); g.fillStyle = dot;
  for (const [x, y] of [[32, 64], [160, 192]]) for (let k = 0; k < 5; k++) { g.save(); g.translate(x, y); g.rotate(k * 1.257); g.beginPath(); g.ellipse(0, -11, 5, 9, 0, 0, 7); g.fill(); g.restore(); }
});
export const wood = (a, b) => canvasTex(256, 256, (g, S) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * S / 4, S, S / 4); g.strokeStyle = 'rgba(60,25,5,.18)'; g.lineWidth = 1.5; for (let k = 0; k < 5; k++) { const y = i * S / 4 + 8 + k * 12; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(S * .3, y + 5, S * .6, y - 5, S, y); g.stroke(); } g.fillStyle = 'rgba(50,20,5,.4)'; g.fillRect(0, i * S / 4, S, 2); g.fillRect((i * 97) % S, i * S / 4, 2, S / 4); } });
export const vmat = (o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, ...o });
// Material de las mallas fundidas: la rugosidad y el metal vienen por vértice, así porcelana, madera y latón salen en una sola llamada
export const fusedMat = () => { const m = new T.MeshStandardMaterial({ vertexColors: true }); m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR=uv;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMR;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMR.y;'); }; return m; };
