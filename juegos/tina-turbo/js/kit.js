// Herramientas de modelado: junta muchas piezas en una sola malla con color por vértice, y dibuja texturas.
import * as T from 'three';
const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3(), n3 = new T.Matrix3(), col = new T.Color();

export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.stack = []; this.base = new T.Matrix4(); }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { this.stack.push(this.base.clone()); this.base.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(s, s, s))); return this; }
  pop() { this.base = this.stack.pop(); return this; }
  // o: { p:[x,y,z], r:[x,y,z], s:n|[x,y,z] }; color: hex o función (x,y,z)->hex en coordenadas locales de la pieza
  add(g, color, x = 0, y = 0, z = 0, r = null, s = 1) {
    e.set(r?.[0] || 0, r?.[1] || 0, r?.[2] || 0); q.setFromEuler(e); Array.isArray(s) ? s3.set(...s) : s3.setScalar(s);
    m4.compose(v.set(x, y, z), q, s3).premultiply(this.base); n3.getNormalMatrix(m4);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, off = this.p.length / 3, fn = typeof color === 'function'; if (!fn) col.set(color);
    for (let i = 0; i < P.count; i++) {
      if (fn) col.set(color(P.getX(i), P.getY(i), P.getZ(i)));
      v.fromBufferAttribute(P, i).applyMatrix4(m4); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(col.r, col.g, col.b); this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(off + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(off + i);
    return this;
  }
  quad(a, b, c, d, n, uv, color = 0xffffff) { // a,b,c,d en sentido antihorario visto desde n
    const o = this.p.length / 3; col.set(color); [a, b, c, d].forEach((k, i) => { this.p.push(...k); this.n.push(...n); this.c.push(col.r, col.g, col.b); this.u.push(...uv[i]); }); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); return this;
  }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  // Parte la malla en celdas para que la cámara y las sombras descarten lo que no se ve
  chunks(mat, size = 64, cast = true, recv = true) {
    const cells = {}, g = new T.Group(), { p, n, c, u, i: ix } = this; for (let k = 0; k < ix.length; k += 3) (cells[Math.floor(p[ix[k] * 3] / size) + ',' + Math.floor(p[ix[k] * 3 + 2] / size)] ||= []).push(ix[k], ix[k + 1], ix[k + 2]);
    for (const k in cells) { const b = new Builder(), map = new Map(); for (const v of cells[k]) { let w = map.get(v); if (w === undefined) { map.set(v, w = b.p.length / 3); b.p.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); b.n.push(n[v * 3], n[v * 3 + 1], n[v * 3 + 2]); b.c.push(c[v * 3], c[v * 3 + 1], c[v * 3 + 2]); b.u.push(u[v * 2], u[v * 2 + 1]); } b.i.push(w); } const m = b.mesh(mat, cast, recv); m.matrixAutoUpdate = false; g.add(m); }
    return g;
  }
  mesh(mat, cast = true, recv = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}

// Formas base compartidas
const cache = {}, memo = (k, f) => cache[k] || (cache[k] = f());
export const sph = (a = 20, b = 14) => memo('s' + a + b, () => new T.SphereGeometry(1, a, b));
export const cyl = (rt = 1, rb = 1, h = 1, n = 20, open = false) => memo('c' + [rt, rb, h, n, open], () => new T.CylinderGeometry(rt, rb, h, n, 1, open));
export const cone = (n = 20) => memo('k' + n, () => new T.ConeGeometry(1, 1, n));
export const tor = (r = .2, arc = Math.PI * 2, a = 10, b = 28) => memo('t' + [r, arc, a, b], () => new T.TorusGeometry(1, r, a, b, arc));
export const lathe = (pts, n = 28) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n);
export function rbox(w, h, d, r = .15, seg = 3) { // caja redondeada
  return memo('b' + [w, h, d, r, seg], () => {
    r = Math.min(r, w / 2, h / 2, d / 2); const g = new T.BoxGeometry(1, 1, 1, seg * 2 + 1, seg * 2 + 1, seg * 2 + 1), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2], k = seg * 2 + 1;
    for (let i = 0; i < P.count; i++) {
      const c = [P.getX(i), P.getY(i), P.getZ(i)], inn = [], off = [];
      for (let a = 0; a < 3; a++) { const j = Math.round((c[a] + .5) * k), low = j <= seg; const t = low ? j / seg - 1 : (j - seg - 1) / seg; inn[a] = (low ? -1 : 1) * (H[a] - r); off[a] = Math.tan(t * Math.PI / 4); }
      const l = Math.hypot(...off) || 1; P.setXYZ(i, inn[0] + off[0] / l * r, inn[1] + off[1] / l * r, inn[2] + off[2] / l * r); N.setXYZ(i, off[0] / l, off[1] / l, off[2] / l);
    } return g;
  });
}
export const tube = (pts, r, n = 24, m = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, m);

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
