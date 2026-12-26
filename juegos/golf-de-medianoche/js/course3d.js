// Dibujo de los hoyos: tapete, bordes de nogal con filo de latón y todos los cuerpos que se mueven.
import * as T from 'three';
import { Builder, box, sph, cyl, cone, tor, lathe, tube, taper, rbox, plate, rnd, mats, canvas, dress } from './kit.js';
import { TH, CUP_R, clamp } from './geom.js';
export const FLOOR = -1, WOOD = 0x7a4526, DARK = 0x4c2a18, BRASS = 0xe0ac4c, BONE = 0xf0e2c4;
const sh = (c, k) => { const x = new T.Color(c); return x.multiplyScalar(k).getHex(); };

function border(b, w, look, base) {
  const { a, b: e, ao, bo, h } = w, up = (p, y) => [p[0], p[1] + y, p[2]], lerp = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k], L = Math.hypot(e[0] - a[0], e[2] - a[2]), u0 = (a[0] + a[2]) * .6, u1 = u0 + L * .5, bv = .035;
  // el lado visible depende del sentido del contorno
  const c = [(e[0] - a[0]), (e[2] - a[2])], o = [ao[0] - a[0], ao[2] - a[2]], flip = c[0] * o[1] - c[1] * o[0] < 0, Q = (p0, p1, p2, p3, col, uv, k) => (flip ? b.quad('wood', p1, p0, p3, p2, col, uv && [uv[1], uv[0], uv[3], uv[2]], k && [k[1], k[0], k[3], k[2]]) : b.quad('wood', p0, p1, p2, p3, col, uv, k));
  const ia = lerp(a, ao, bv / TH), ib = lerp(e, bo, bv / TH), oa = lerp(a, ao, 1 - bv / TH), ob = lerp(e, bo, 1 - bv / TH), W = look.wood || WOOD;
  Q(up(e, -.02), up(a, -.02), up(a, h - bv), up(e, h - bv), W, [[u1, 0], [u0, 0], [u0, .3], [u1, .3]], [.55, .55, 1, 1]);
  Q(up(e, h - bv), up(a, h - bv), up(ia, h), up(ib, h), sh(W, 1.35), [[u1, .3], [u0, .3], [u0, .35], [u1, .35]]);
  Q(up(ib, h), up(ia, h), up(oa, h), up(ob, h), sh(W, 1.12), [[u1, .4], [u0, .4], [u0, .7], [u1, .7]]);
  Q(up(ob, h), up(oa, h), up(ao, h - bv), up(bo, h - bv), sh(W, 1.35), [[u1, .7], [u0, .7], [u0, .75], [u1, .75]]);
  const low = base ? FLOOR : a[1] - .12, low2 = base ? FLOOR : e[1] - .12;
  Q(up(bo, h - bv), up(ao, h - bv), [ao[0], low, ao[2]], [bo[0], low2, bo[2]], sh(W, .85), [[u1, 0], [u0, 0], [u0, 1], [u1, 1]], [1, 1, .5, .5]);
  if (w.capA) { const s = [a, ao, up(ao, h - .01), up(a, h - .01)]; b.quad('wood', s[0], s[1], s[2], s[3], W); b.quad('wood', s[1], s[0], s[3], s[2], W); } if (w.capB) { const s = [e, bo, up(bo, h - .01), up(e, h - .01)]; b.quad('wood', s[0], s[1], s[2], s[3], W); b.quad('wood', s[1], s[0], s[3], s[2], W); }
  const m0 = lerp(a, ao, .38), m1 = lerp(e, bo, .38), n0 = lerp(a, ao, .62), n1 = lerp(e, bo, .62), y = h + .003; if (!flip) b.quad('brass', up(m0, y), up(m1, y), up(n1, y), up(n0, y), look.trim || BRASS); else b.quad('brass', up(m1, y), up(m0, y), up(n0, y), up(n1, y), look.trim || BRASS);
}

export function drawCourse(c, look) {
  const b = new Builder(), felt = look.felt, edge = sh(felt, .8);
  for (const p of c.pieces) {
    const Fc = p.felt === 'tabla' ? 0xb98350 : felt, mat = p.felt === 'tabla' ? 'wood' : 'felt';
    if (p.k === 'slab') {
      const flat = p.h.every(y => y === p.h[0]), hasCup = flat && Math.abs(p.h[0] - c.cup[1]) < .01 && inside(p.p, c.cup[0], c.cup[2]);
      const paint = (x, y, z) => { let d = 9; for (const w of p.walls) d = Math.min(d, segd(x, z, w.a, w.b)); return d < .04 ? sh(Fc, .62) : Fc; };
      if (hasCup) { const s = new T.Shape(p.p.map(q => new T.Vector2(q[0], -q[1]))), h = new T.Path(); h.absarc(c.cup[0], -c.cup[2], CUP_R, 0, 6.2832, true); s.holes.push(h); const g = new T.ShapeGeometry(s, 24); g.rotateX(-Math.PI / 2); g.translate(0, p.h[0], 0); world(g); b.add(mat, g, Fc); }
      else for (const t of p.tris) { let [i, j, k] = t; const V = n => [p.p[n][0], p.h[n], p.p[n][1]], g = new T.BufferGeometry(); const A = V(i), B = V(j), C = V(k), up = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) > 0; g.setAttribute('position', new T.Float32BufferAttribute(up ? [...A, ...B, ...C] : [...A, ...C, ...B], 3)); g.computeVertexNormals(); world(g); b.add(mat, g, Fc); }
      for (const w of p.walls) { border(b, w, look, p.base); shade(b, w, felt); }
      // Faldón en los lados abiertos
      const n = p.p.length, area = p.p.reduce((s, a, i) => { const q = p.p[(i + 1) % n]; return s + a[0] * q[1] - q[0] * a[1]; }, 0);
      for (let i = 0; i < n; i++) { if (p.walls.some(w => w.a[0] === p.p[i][0] && w.a[2] === p.p[i][1])) continue; const j = (i + 1) % n, low = p.base ? FLOOR : null, A = [p.p[i][0], p.h[i], p.p[i][1]], B = [p.p[j][0], p.h[j], p.p[j][1]], A2 = [A[0], low ?? A[1] - .1, A[2]], B2 = [B[0], low ?? B[1] - .1, B[2]]; if (area > 0) b.quad('wood', A, B, B2, A2, look.wood || WOOD, [[0, 0], [1, 0], [1, 1], [0, 1]], [.9, .9, .45, .45]); else b.quad('wood', B, A, A2, B2, look.wood || WOOD, [[0, 0], [1, 0], [1, 1], [0, 1]], [.9, .9, .45, .45]); }
      if (!p.base) { for (const t of p.tris) { const [i, j, k] = t.map(n => [p.p[n][0], p.h[n] - .1, p.p[n][1]]); b.quad('wood', i, j, k, k, DARK); b.quad('wood', i, k, j, j, DARK); } }
    } else if (p.k === 'bar') for (const w of p.walls) border(b, w, look, false);
    else if (p.k === 'wedge') { const A = [p.x0, p.y0 + .004, p.z0], B = [p.x1, p.y0 + .004, p.z0], C = [p.x1, p.y1, p.z1], D = [p.x0, p.y1, p.z1], d = q => [q[0], p.y0 - .1, q[2]], uv = q => [q[0] * .5, q[2] * .5]; b.quad('wood', A, B, C, D, 0xb98350, [uv(A), uv(B), uv(C), uv(D)]); b.quad('wood', B, d(B), d(C), C, WOOD); b.quad('wood', A, D, d(D), d(A), WOOD); b.quad('wood', D, C, d(C), d(D), DARK); for (let i = 0; i < 3; i++) { const z = p.z0 + (p.z1 - p.z0) * (.25 + i * .22), y = k => p.y0 + (p.y1 - p.y0) * k + .012, k0 = .25 + i * .22, xm = (p.x0 + p.x1) / 2; b.add('brass', box(.34, .012, .05), BRASS, [xm - .13, y(k0 + .04), z - .06], [.34, .6, 0]); b.add('brass', box(.34, .012, .05), BRASS, [xm + .13, y(k0 + .04), z - .06], [.34, -.6, 0]); } }
    else if (p.k === 'bowl') {
      const g = new T.BufferGeometry(), P = [], I = [], n = 72, m = 16; for (let j = 0; j <= m; j++) { const d = CUP_R + (p.r - CUP_R) * j / m; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; P.push(p.cx + Math.sin(a) * d, p.y + p.depth * (d / p.r) ** 2, p.cz + Math.cos(a) * d); if (i < n && j < m) { const o = j * (n + 1) + i; I.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } } }
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); world(g); const tones = [felt, look.felt2 || edge]; b.add('felt', g, (x, y, z) => tones[Math.floor(Math.hypot(x - p.cx, z - p.cz) / p.r * 8.01) % 2]); for (const w of p.walls) border(b, w, look, true);
    } else if (p.k === 'sweep') {
      const at = (f, x, y) => [0, 1, 2].map(i => f.p[i] + f.s[i] * x + f.u[i] * y), a = p.w / 2, o = a + .07, H = p.wallH; let L = 0;
      for (let i = 0; i < p.fr.length - 1; i++) { const f = p.fr[i], g = p.fr[i + 1], l = Math.hypot(f.p[0] - g.p[0], f.p[1] - g.p[1], f.p[2] - g.p[2]), c1 = Math.floor(i / 2) % 2 ? felt : (look.felt2 || edge); b.quad('felt', at(f, -a, 0), at(f, a, 0), at(g, a, 0), at(g, -a, 0), c1, [[0, L], [p.w * .5, L], [p.w * .5, L + l * .5], [0, L + l * .5]]); b.quad('wood', at(f, a, -.05), at(f, -a, -.05), at(g, -a, -.05), at(g, a, -.05), WOOD); for (const s of [-1, 1]) { const q = (A, B, C, D, m, col) => (s < 0 ? b.quad(m, A, B, C, D, col) : b.quad(m, B, A, D, C, col)); q(at(f, s * a, H), at(f, s * a, 0), at(g, s * a, 0), at(g, s * a, H), 'brass', BRASS); q(at(f, s * o, H), at(f, s * a, H), at(g, s * a, H), at(g, s * o, H), 'brass', BRASS); q(at(f, s * o, -.05), at(f, s * o, H), at(g, s * o, H), at(g, s * o, -.05), 'brass', 0xb8853a); } L += l * .5; }
    }
  }
  for (const z of c.zones) if (z.kind === 'boost') for (let i = 0; i < 4; i++) { const zz = z.z1 - .22 - i * .38, x = (z.x0 + z.x1) / 2; for (const s of [-1, 1]) b.add('glow', box(.46, .012, .1), i % 2 ? 0xffd46b : 0xff9d3c, [x + s * .17, c.tee[1] + .012, zz], [0, s * -.62, 0]); }
  // El hoyo: aro de latón y vaso
  const [cx, cy, cz] = c.cup; b.add('brass', tor(CUP_R + .012, .018, 8, 40), BRASS, [cx, cy + .004, cz], [Math.PI / 2, 0, 0]); const g = cyl(CUP_R, CUP_R, .32, 28, true); g.scale(-1, 1, 1); b.add('matte', g, 0x2a1c14, [cx, cy - .16, cz]); b.add('matte', cyl(CUP_R, CUP_R, .01, 28), 0x140d0a, [cx, cy - .32, cz]);
  // Salida: alfombrilla
  b.add('matte', rbox(1.9, .012, .62, .004, 1), sh(felt, .55), [c.tee[0], c.tee[1] + .004, c.tee[2] + .12]); b.add('brass', box(1.9, .014, .03), BRASS, [c.tee[0], c.tee[1] + .006, c.tee[2] - .2]);
  const G = b.group(); G.add(flag(c)); return G;
}
function world(g) { const P = g.attributes.position, u = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { u[i * 2] = P.getX(i) * .55; u[i * 2 + 1] = P.getZ(i) * .55; } g.setAttribute('uv', new T.BufferAttribute(u, 2)); }
const segd = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], k = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(a[0] + dx * k - x, a[2] + dz * k - z); };
export function inside(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
// Franja más oscura al pie de cada borde: sombra de contacto barata
function shade(b, w, felt) { const d = .16 / TH, i = (p, q) => [p[0] - (q[0] - p[0]) * d, p[1] + .004, p[2] - (q[2] - p[2]) * d], A = [w.a[0], w.a[1] + .004, w.a[2]], B = [w.b[0], w.b[1] + .004, w.b[2]], A2 = i(w.a, w.ao), B2 = i(w.b, w.bo), n = (B[0] - A[0]) * (A2[2] - A[2]) - (B[2] - A[2]) * (A2[0] - A[0]), uv = q => [q[0] * .55, q[2] * .55]; if (n < 0) b.quad('felt', A, B, B2, A2, felt, [A, B, B2, A2].map(uv), [.5, .5, .97, .97]); else b.quad('felt', B, A, A2, B2, felt, [B, A, A2, B2].map(uv), [.5, .5, .97, .97]); }

function flag(c) {
  const g = new T.Group(), b = new Builder(); b.add('brass', cyl(.016, .016, 1.5, 8), BRASS, [0, .5, 0]); b.add('brass', sph(10, 8), BRASS, [0, 1.27, 0], null, .035); g.add(b.group());
  const t = canvas(128, 96, x => { x.fillStyle = '#b3243a'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#f7e7c4'; x.font = '800 74px Grenze'; x.textAlign = 'center'; x.fillText(c.i + 1, 50, 72); }), pg = new T.PlaneGeometry(.6, .42, 10, 1); pg.translate(.31, 1.02, 0); const P = pg.attributes.position; for (let i = 0; i < P.count; i++) { const k = P.getX(i) / .6; P.setY(i, 1.02 + (P.getY(i) - 1.02) * (1 - k * .75)); }
  const m = new T.Mesh(pg, dress(new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .8 }))); m.castShadow = true; g.add(m); g.userData.cloth = m; g.position.set(...c.cup); g.name = 'flag'; return g;
}

// ---------- cuerpos ----------
const teeth = (b, z0, z1, x, y, n, len, up) => { for (let i = 0; i < n; i++) { const k = i / (n - 1), l = len * (.75 + .4 * Math.sin(i * 2.4) ** 2); for (const s of [-1, 1]) b.add('satin', cone(.05, l, 8), 0xfff6e0, [s * x, y + (up ? l / 2 : -l / 2), z0 + (z1 - z0) * k], [up ? 0 : Math.PI, 0, 0]); } };
export function skull(b) { // cráneo de tiranosaurio, hocico hacia +z
  const D = 0x2c1d18, prof = [[-.15, -.1], [.1, -.32], [.5, -.3], [.75, -.42], [1.4, -.4], [1.72, -.4], [1.8, -.26], [1.76, -.02], [1.6, .12], [1.2, .2], [1.02, .42], [.72, .5], [.35, .5], [.0, .4], [-.2, .2]];
  for (const s of [-1, 1]) { b.add('satin', plate(prof, .1, .05, [[1.42, -.07, .25, .13, -.12], [.34, .06, .14, .2, .3], [.98, -.04, .1, .14]]), (x, y, z) => (y < .5 ? 0xe6d3ab : BONE), [s * .84, 0, -.02], [0, -Math.PI / 2 - s * .07, 0]); b.add('matte', plate([[.15, -.2], [1.75, -.22], [1.75, .1], [.15, .3]], .03, 0), D, [s * .74, 0, 0], [0, -Math.PI / 2 - s * .07, 0]); }
  b.add('satin', sph(26, 16), BONE, [0, .02, 1.28], null, [.7, .34, .92]); b.add('satin', sph(26, 16), BONE, [0, .2, .4], null, [.8, .52, .66]); b.add('satin', taper([[-.84, -.24, 1.5], [-.7, -.26, 1.95], [-.36, -.25, 2.17], [0, -.24, 2.22], [.36, -.25, 2.17], [.7, -.26, 1.95], [.84, -.24, 1.5]], .16, .16, 30, 12), BONE); b.add('satin', sph(22, 14), BONE, [0, -.04, 1.9], null, [.62, .28, .3]);
  for (const s of [-1, 1]) {
    b.add('matte', sph(16, 12), D, [s * .5, .38, .93], null, [.25, .24, .17]); b.add('glow', sph(16, 12), 0xffb23e, [s * .5, .37, 1.03], null, .125); b.add('glow', sph(10, 8), 0xfff2c0, [s * .47, .41, 1.12], null, .05); b.add('satin', tor(.25, .065, 8, 24), BONE, [s * .5, .38, 1.0], [-.1, s * .25, 0]);
    b.add('satin', taper([[s * .16, .5, 1.12], [s * .46, .69, 1.0], [s * .86, .56, .66]], .1, .09, 14, 8), BONE); b.add('matte', sph(14, 10), D, [s * .24, .1, 2.09], [0, s * .3, s * .5], [.12, .075, .07]); b.add('satin', sph(12, 8), BONE, [s * .3, .3, 1.55], null, [.1, .08, .2]);
  }
  teeth(b, .8, 1.65, .84, -.38, 7, .3); for (let i = 0; i < 8; i++) { const a = (i - 3.5) * .4; b.add('satin', cone(.062, .3 + (i % 2) * .08, 8), 0xfff6e0, [Math.sin(a) * .74, -.52, 1.72 + Math.cos(a) * .46], [Math.PI, 0, 0]); }
}
const bust = (b, y) => { b.add('satin', lathe([[0, 0], [.2, 0], [.17, .04], [.09, .1], [.08, .16], [.2, .24], [.22, .3], [.1, .36], [.07, .42], [.07, .47]]), 0xf3eadb, [0, y, 0]); b.add('satin', sph(16, 12), 0xf3eadb, [0, y + .58, 0], null, [.12, .15, .14]); b.add('satin', cone(.025, .08, 6), 0xf3eadb, [0, y + .57, .15], [-.4, 0, 0]); b.add('satin', sph(14, 10), 0xe0d3bd, [0, y + .64, -.03], null, [.135, .12, .14]); };
const planetTex = {
  jupiter: () => canvas(256, 128, (g, w, h) => { const c = ['#c9814b', '#f0d6ab', '#b5623a', '#eac592', '#d99b62', '#f5e2c0', '#a9553a', '#e3b27a']; for (let y = 0; y < h; y++) { g.fillStyle = c[Math.floor(y / h * 13 + Math.sin(y * .4) * .4) % 8]; for (let x = 0; x < w; x += 4) g.fillRect(x, y + Math.sin(x * .049 * 1) * 2, 4, 2); } g.fillStyle = '#a33d28'; g.beginPath(); g.ellipse(160, 84, 20, 10, 0, 0, 7); g.fill(); g.strokeStyle = '#f5e2c0'; g.lineWidth = 2; g.stroke(); }),
  saturno: () => canvas(256, 128, (g, w, h) => { const c = ['#e6c98a', '#f2dfae', '#d9b26c', '#edd39a']; for (let y = 0; y < h; y++) { g.fillStyle = c[Math.floor(y / 11) % 4]; g.fillRect(0, y, w, 1); } }),
  tierra: () => canvas(256, 128, (g, w, h) => { g.fillStyle = '#2f7fb8'; g.fillRect(0, 0, w, h); g.fillStyle = '#5fa04e'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(rnd() * w, 25 + rnd() * 80, 8 + rnd() * 20, 5 + rnd() * 13, rnd() * 3, 0, 7); g.fill(); } g.fillStyle = '#f4f6f2'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 9, w, 9); }),
};
const VIEWS = {
  craneo: b => skull(b),
  vertebra: b => { b.add('satin', cyl(.27, .3, .46, 20), BONE, [0, .02, 0]); b.add('satin', tor(.25, .05, 8, 24), 0xe3cfa4, [0, .25, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 3; i++) b.add('satin', rbox(.1, .14, .3, .04), 0xe3cfa4, [Math.sin(i * 2.1) * .33, .08, Math.cos(i * 2.1) * .33], [0, i * 2.1, 0]); b.add('matte', cyl(.12, .12, .02, 16), 0x8b6d48, [0, .26, 0]); },
  cola: b => { const p = k => [Math.sin(k * 5) * .02, k < .55 ? -.5 * k / .55 : -.5 - .12 * (k - .55) / .45, -3.1 * k]; for (let i = 0; i < 17; i++) { const k = i / 16.5, r = .2 * (1 - k * .62), P = p(k); b.add('satin', cyl(r * .82, r, .15, 12), i % 2 ? BONE : 0xe3cfa4, P, [Math.PI / 2 + .1, 0, 0]); b.add('satin', cone(r * .45, r * 1.5, 6), BONE, [P[0], P[1] + r * 1.15, P[2]], [-.35, 0, 0]); } },
  tapa: b => { b.add('matte', rbox(1, .98, .13, .05), 0xe0a63a, [.5, 0, 0], null, [1.25, 1, 1]); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) b.add('matte', box(1.16, .06, .02), [0x1f6f86, 0xb8402e][i % 2], [.64, -.36 + i * .18, s * .07]); b.add('matte', sph(12, 8), 0xf6e3b4, [.64, .02, s * .07], null, [.2, .11, .03]); b.add('matte', sph(10, 8), 0x14222b, [.64, .02, s * .09], null, [.08, .09, .03]); } b.add('brass', cyl(.05, .05, 1.1, 10), BRASS, [0, 0, 0]); },
  momia: b => { b.add('brass', rbox(.88, 1.36, .1, .04), 0xf0bb4a, [.45, 0, 0]); for (let i = 0; i < 6; i++) b.add('matte', box(.7, .05, .02), [0x1f6f86, 0xb8402e, 0x2f7d57][i % 3], [.45, -.55 + i * .13, .06]); b.add('satin', sph(16, 12), 0xf0c888, [.45, .4, .05], null, [.17, .2, .08]); for (const s of [-1, 1]) { b.add('matte', sph(8, 6), 0x14222b, [.45 + s * .06, .43, .125], null, [.035, .016, .012]); b.add('matte', plate([[0, 0], [.13, .06], [.14, .42], [0, .5]], .05, .01), 0x1f6f86, [.45 + s * .15, .16, .04], [0, s < 0 ? Math.PI : 0, 0]); } },
  hacha: b => { b.add('wood', cyl(.04, .05, 2.6, 10), 0x6b3a20, [0, -1.3, 0]); b.add('steel', plate([[-.07, .22], [-.3, .16], [-.46, .34], [-.5, 0], [-.44, -.28], [-.2, -.35], [0, -.38], [.2, -.35], [.44, -.28], [.5, 0], [.46, .34], [.3, .16], [.07, .22]], .05, .03), 0xc7d0d6, [0, -2.72, 0]); b.add('brass', cyl(.08, .08, .3, 12), BRASS, [0, -2.55, 0]); b.add('brass', sph(12, 8), BRASS, [0, 0, 0], null, .12); b.add('velvet', rbox(.1, .3, .1, .03), 0xb3243a, [0, -.5, 0]); },
  puente: b => { for (let i = 0; i < 8; i++) b.add('wood', rbox(2.4, .15, .3, .02), i % 2 ? 0x9a6238 : 0x87522d, [0, -.08, .17 + i * .318], null, 1); for (const s of [-1, 1]) { b.add('steel', box(.09, .03, 2.5), 0x777f86, [s * 1.02, .004, 1.28]); for (let i = 0; i < 8; i++) b.add('brass', sph(8, 6), BRASS, [s * 1.02, .02, .17 + i * .318], null, .03); } },
  escudo: (b, m) => { const r = m.parts[0].r; b.add('wood', cyl(r, r, .5, 28), 0x5a3018, [0, 0, 0]); b.add('brass', tor(r, .035, 8, 32), BRASS, [0, .1, 0], [Math.PI / 2, 0, 0]); b.add('velvet', cyl(r * .99, r * .99, .02, 28), 0x27609a, [0, .3, 0]); for (let i = 0; i < 4; i++) b.add('brass', box(.06, .02, r * .95), BRASS, [Math.sin(i * 1.571) * r * .48, .315, Math.cos(i * 1.571) * r * .48], [0, i * 1.571, 0]); b.add('brass', sph(14, 10), BRASS, [0, .31, 0], null, [.12, .08, .12]); },
  busto: b => { b.add('wood', rbox(.68, .8, .6, .03), 0x5a3018); b.add('brass', box(.7, .03, .62), BRASS, [0, .36, 0]); b.at([0, .4, 0], 0, 1.15, x => bust(x, 0)); },
  movil: b => { b.add('brass', cyl(.05, .05, 2.7, 10), BRASS, [0, 0, 0], [0, 0, Math.PI / 2]); b.add('brass', cyl(.03, .03, 4, 8), BRASS, [0, 2, 0]); b.add('satin', sph(22, 16), 0xd8452e, [1.35, 0, 0], null, .24); b.add('satin', sph(22, 16), 0x2466a8, [-1.35, 0, 0], null, .24); b.add('brass', tube([[-.9, 1.5, 0], [0, 1.75, 0], [1, 1.4, 0]], .02), BRASS); b.add('satin', plate([[0, 0], [.4, .1], [.3, .5], [-.1, .4]], .02, .01), 0xf0b52e, [.8, .95, 0]); b.add('satin', plate([[0, 0], [.35, .15], [.2, .45], [-.15, .3]], .02, .01), 0x20242c, [-1, 1.05, 0]); },
  pedestal: b => { b.add('satin', lathe([[0, -.4], [.36, -.4], [.36, -.3], [.27, -.24], [.25, .2], [.33, .28], [.33, .38], [0, .38]], 28), 0xe9dcc3); b.add('brass', tor(.27, .02), BRASS, [0, -.2, 0], [Math.PI / 2, 0, 0]); b.add('satin', new T.TorusKnotGeometry(.17, .055, 70, 10), 0x2f8d78, [0, .68, 0]); },
  luna: (b, m) => { const r = m.parts[0].r; b.add('matte', sph(20, 14), (x, y, z) => (Math.sin(x * 23 + y * 11) * Math.sin(z * 19 - y * 13) > .35 ? 0xa9a699 : 0xe6e2d2), [0, 0, 0], null, r); },
  vagoneta: b => { const s = [[-.42, 0], [-.62, .46], [.62, .46], [.42, 0]]; b.add('steel', plate(s, .72, .03), 0xb5553a, [0, .3, 0]); b.add('steel', box(1.36, .07, .9), 0x59626a, [0, .76, 0]); b.add('matte', box(1.16, .06, .7), 0x2a211c, [0, .78, 0]); for (let i = 0; i < 9; i++) b.add('satin', new T.IcosahedronGeometry(.14 + rnd() * .07, 0), [0x3fa7a0, 0xf0b52e, 0xd8574a, 0x7a6b5c][i % 4], [-.42 + (i % 5) * .21, .84 + rnd() * .08, (i % 2 - .5) * .34], [rnd() * 3, rnd() * 3, 0]); for (const x of [-.32, .32]) for (const z of [-.33, .33]) { b.add('steel', cyl(.14, .14, .07, 18), 0x3b4147, [x, .15, z], [Math.PI / 2, 0, 0]); b.add('brass', cyl(.05, .05, .09, 10), BRASS, [x, .15, z], [Math.PI / 2, 0, 0]); } b.add('steel', box(1.1, .1, .5), 0x3b4147, [0, .26, 0]); for (const s2 of [-1, 1]) { b.add('brass', cyl(.09, .07, .1, 14), BRASS, [s2 * .68, .5, 0], [0, 0, Math.PI / 2]); b.add('glow', cyl(.075, .075, .02, 14), 0xffe3a0, [s2 * .74, .5, 0], [0, 0, Math.PI / 2]); } },
  barril: b => { b.add('wood', lathe([[0, -.42], [.27, -.42], [.33, -.15], [.34, 0], [.33, .15], [.27, .42], [0, .42]], 20), 0xa86a36); for (const y of [-.26, .26]) b.add('steel', tor(.315, .025, 6, 26), 0x59626a, [0, y, 0], [Math.PI / 2, 0, 0]); b.add('velvet', box(.3, .2, .02), 0xb3243a, [0, 0, .335]); },
  newton: b => { b.add('steel', sph(26, 18), 0xe4e9ec, [0, -1.55, 0], null, .2); for (const s of [-1, 1]) b.add('brass', cyl(.008, .008, 1.72, 5), BRASS, [0, -.72, s * .3], [s * .36, 0, 0]); },
  peonza: b => { b.add('wood', rbox(2.5, .2, .14, .05), 0xe04f2e); for (const s of [-1, 1]) b.add('satin', sph(16, 12), 0xf6c52f, [s * 1.2, 0, 0], null, .13); b.add('brass', cyl(.06, .06, 2.4, 12), BRASS, [0, 1.2, 0]); },
  pendulo: b => { b.add('wood', box(.07, 2.7, .05), 0x6b3a20, [0, -1.4, 0]); b.add('brass', cyl(.36, .36, .14, 36), 0xf0bb4a, [0, -2.9, 0], [Math.PI / 2, 0, 0]); b.add('brass', tor(.33, .035, 8, 36), 0xb8853a, [0, -2.9, .07]); b.add('brass', sph(12, 8), BRASS, [0, 0, 0], null, .12); },
  minutero: b => hand(b, 4.3, .13, 0x1e2f3a, 1), horario: b => hand(b, 2.85, .17, 0x1e2f3a, 1.35),
  segundero: b => { b.add('satin', rbox(.08, .1, 5.2, .02), 0xc23a2b, [0, 0, -2.3]); b.add('satin', tor(.2, .045, 8, 26), 0xc23a2b, [0, 0, -4.1], [Math.PI / 2, 0, 0]); b.add('satin', cyl(.17, .17, .1, 20), 0xc23a2b, [0, 0, .5]); },
  eje: b => { b.add('brass', cyl(.4, .5, .8, 32), BRASS); b.add('brass', cyl(.3, .4, .12, 32), 0xf0bb4a, [0, .45, 0]); b.add('satin', sph(16, 10), 0xc23a2b, [0, .52, 0], null, [.14, .08, .14]); },
  engranaje: b => { b.add('brass', cyl(1.02, 1.02, .16, 44), 0xb8853a, [0, -.075, 0]); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; b.add('brass', box(.17, .16, .22), 0xb8853a, [Math.sin(a) * 1.07, -.075, Math.cos(a) * 1.07], [0, a, 0]); } for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; b.add('matte', cyl(.19, .19, .012, 20), 0x3a2a1c, [Math.sin(a) * .66, .007, Math.cos(a) * .66]); } b.add('brass', tor(.92, .018, 6, 44), 0xffd98a, [0, .006, 0], [Math.PI / 2, 0, 0]); b.add('brass', cyl(.2, .2, .02, 20), 0xffd98a, [0, .012, 0]); },
  campana: b => { b.add('brass', lathe([[0, .3], [.1, .29], [.17, .2], [.19, -.02], [.27, -.24], [.27, -.28], [0, -.28]], 26), 0xf0bb4a); b.add('brass', sph(10, 8), BRASS, [0, .33, 0], null, .05); },
  giratoria: b => { for (const r of [0, Math.PI / 2]) { b.add('wood', rbox(2.1, .12, .1, .03), 0x6b3a20, [0, .5, 0], [0, r, 0]); b.add('wood', rbox(2.1, .16, .1, .03), 0x6b3a20, [0, -.45, 0], [0, r, 0]); b.add('glass', box(2.04, .85, .03), 0xffffff, [0, .05, 0], [0, r, 0]); for (const s of [-1, 1]) b.add('brass', cyl(.035, .035, 1.1, 10), BRASS, [Math.cos(r) * s * 1.02, 0, Math.sin(r) * s * 1.02]); } b.add('brass', cyl(.09, .09, 1.5, 16), BRASS, [0, .15, 0]); b.add('brass', sph(14, 10), BRASS, [0, .95, 0], null, .13); },
  satelite: b => { b.add('satin', sph(20, 14), 0xd8452e, [0, 0, 0], null, .25); b.add('brass', tor(.25, .02, 6, 26), BRASS, [0, 0, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i++) b.add('brass', cyl(.012, .012, .5, 5), BRASS, [Math.sin(i * 1.57) * .2, .22, Math.cos(i * 1.57) * .2], [Math.cos(i * 1.57) * .7, 0, -Math.sin(i * 1.57) * .7]); },
};
function hand(b, L, w, c, k) { b.add('satin', plate([[-w * .7, .5], [-w, L * .55], [-w * 1.7, L * .72], [0, L], [w * 1.7, L * .72], [w, L * .55], [w * .7, .5]], .24, .04), c, [0, 0, 0], [-Math.PI / 2, 0, 0]); b.add('brass', box(.05, .012, L * .6), BRASS, [0, .165, -L * .45]); b.add('brass', tor(w * 1.1 * k, .02, 6, 20), BRASS, [0, .165, -L * .74], [Math.PI / 2, 0, 0]); }
function globe(r, tex, m) { const g = new T.Mesh(new T.SphereGeometry(r, 40, 28), dress(new T.MeshStandardMaterial({ map: tex, roughness: .55, envMap: mats.brass.envMap, envMapIntensity: .4 }))); g.castShadow = g.receiveShadow = true; return g; }

export function drawMover(m) {
  let g; const r = m.parts[0].r;
  if (planetTex[m.view] || m.view === 'globo') {
    g = new T.Group(); g.add(globe(r, planetTex[m.view === 'globo' ? 'tierra' : m.view]())); const b = new Builder();
    if (m.view === 'saturno') { b.add('brass', cyl(r * 1.95, r * 1.95, .012, 60), 0xd9b26c, [0, 0, 0], [.3, 0, .12]); }
    if (m.view === 'globo') b.add('brass', tor(r * 1.09, .045, 8, 48), BRASS, [0, 0, 0], [0, 0, .4]);
    g.add(b.group()); if (m.view === 'saturno') { const old = g.children[1]; g.remove(old); const rt = canvas(256, 256, x => { for (let i = 0; i < 18; i++) { x.strokeStyle = ['#d9b26c', '#f2dfae', '#a97b45', 'rgba(0,0,0,0)', '#e6c98a'][i % 5]; x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 78 + i * 2.7, 0, 7); x.stroke(); } }), rg = new T.Mesh(new T.PlaneGeometry(r * 3.7, r * 3.7), dress(new T.MeshStandardMaterial({ map: rt, alphaTest: .4, side: T.DoubleSide, roughness: .6 }))); rg.rotation.set(-1.25, .18, 0); rg.castShadow = true; g.add(rg); }
  } else { const b = new Builder(); VIEWS[m.view](b, m); g = b.group(); }
  g.rotation.order = 'YXZ'; return g;
}
export { teeth, bust };
