// La casa de muñecas inundada: cauce de porcelana, cuartos, muebles gigantes y jardín. Todo fundido en pocas mallas.
import * as T from 'three';
import { Builder, levels, fusedMat, sph, cyl, cone, tor, lathe, rbox, tube, vmat, azulejo, checker, hexTile, wallpaper, wood, canvasTex, drawAzulejo } from './kit.js';
import { SUNGLSL } from './water.js';
const PI = Math.PI, W = 0xfdfaf2, GOLD = 0xe2a93b, COB = 0x2458a8, RED = 0xd8412f, BUT = 0xf6cf5a, MINT = 0x9fd8c4, PINK = 0xf3a6a0, STEEL = 0xc9d3d8;
export const PODIUM = { x: -86, z: 26, y: -2.2 };
let sd = 5; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];

export function buildHouse(scene, tr, tex, U) {
  const free = (x, z, r) => { if (Math.hypot(x - PODIUM.x, z - PODIUM.z) < 17 + r) return false; const L = tr.locate(x, z); if (L.m > -r - 2.2) return false; for (const c of tr.cuts) for (const q of c.p) if ((q.x - x) ** 2 + (q.z - z) ** 2 < (r + q.w + 2) ** 2) return false; return !occ.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + r); }, occ = free.occ = [];
  // Porcelana, madera y metal acaban en una sola malla por celda; lo que no da sombra, en otra
  const mat = fusedMat(), E = new Builder(true), M = new Builder(true), X = new Builder(true), all = new Builder(true), calm = new Builder(true);
  all.fuse(trough(scene, tr), .16); calm.fuse(shells(scene), .5); floors(scene, tex, U);
  bathroom(E, M, X); stairsHall(E, M, X, scene); kitchen(E, M, X, free); garden(E, M, X, free, tr, scene, calm); gates(scene, tr, E, M, X);
  scene.add(all.fuse(E, .16).fuse(M, .75).fuse(X, .22, .85).chunks(mat, 56, true, true, 'a'), calm.chunks(mat, 130, false, true, 'b')); sky(scene);
}

// ---------- cauce ----------
function trough(scene, tr) {
  const rim = new Builder(), clad = new Builder(), L = {}, knobs = [];
  const prof = r => { const h = .95 + r * .55; return [[-.02, -1.8], [0, h - .5], [.12, h - .16], [.42, h], [.85, h + .02], [1.16, h - .16], [1.26, h - .5], [1.1, h - .8]]; };
  const pn = [[-1, 0], [-1, .1], [-.75, .65], [-.2, 1], [.25, 1], [.8, .6], [1, 0], [.8, -.6]], WHITE = new T.Color(W), BLUE = new T.Color(0x3f78c4);
  const sweep = (p, closed) => {
    const n = p.length; let ac = 0; const acc = p.map((q, i) => (ac += i ? Math.hypot(q.x - p[i - 1].x, q.z - p[i - 1].z) : 0));
    for (const sg of [-1, 1]) {
      let prev = null, first = null;
      for (let i = 0; i < (closed ? n + 1 : n); i++) {
        const q = p[i % n], nx = -q.tz * sg, nz = q.tx * sg, ex = q.x + nx * q.w, ez = q.z + nz * q.w; tr.locate(ex, ez, q.s, L); const cur = L.m > .25 ? null : { rim: rim.p.length / 3, clad: clad.p.length / 3 };
        if (cur) {
          const P = prof(q.r), al = acc[i % n] + (i === n ? tr.step : 0), stripe = Math.floor(al / 3) % 2;
          P.forEach(([o, y], k) => { rim.p.push(ex + nx * o, q.y + y, ez + nz * o); rim.n.push(nx * pn[k][0], pn[k][1], nz * pn[k][0]); const c = (k === 3 || k === 4) && stripe && Math.abs(q.k || 0) > .017 ? BLUE : WHITE; rim.c.push(c.r, c.g, c.b); rim.u.push(0, 0); });
          const top = q.y + P[7][1], h = 3.4 + q.r; [[1.1, top, 1, 0], [1.05, top - h, 1, 0], [.3, top - h - .5, 0, -1], [-q.w, top - h - .5, 0, -1]].forEach(([o, y, a, b], k) => { clad.p.push(ex + nx * o, y, ez + nz * o); clad.n.push(nx * a, b, nz * a); clad.c.push(1, 1, 1); clad.u.push(al / 1.7, k === 0 ? 2 : k === 1 ? 0 : k === 2 ? -.3 : -4); });
          if (prev) { const f = (B, a, b, m) => { for (let k = 0; k < m; k++) { const t = [a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1]; if (sg > 0) for (let z = 0; z < 6; z += 3) [t[z + 1], t[z + 2]] = [t[z + 2], t[z + 1]]; B.i.push(...t); } }; f(rim, prev.rim, cur.rim, 7); f(clad, prev.clad, cur.clad, 3); }
          else if (i) knobs.push([ex + nx * .6, q.y + .7 + q.r * .5, ez + nz * .6]);
        } else if (prev) knobs.push([ex + nx * .6, q.y + .7 + q.r * .5, ez + nz * .6]);
        prev = cur; if (!i) first = cur;
      }
    }
  };
  sweep(tr.p, true); for (const c of tr.cuts) sweep(c.p, false);
  for (const [x, y, z] of knobs) { rim.add(cyl(1.15, 1.3, 3, 16), W, x, y - 1.2, z); rim.add(sph(18, 12), 0xf2b632, x, y + .7, z, null, 1.12); }
  const t = azulejo(); scene.add(clad.chunks(new T.MeshStandardMaterial({ map: t, roughness: .25, envMapIntensity: .7 }), 90, true, true, 'c')); return rim;
}

// ---------- paredes ----------
function shells(scene) {
  const S = {}, B = k => S[k] || (S[k] = new Builder(k === 'trim'));
  // eje: 'x' pared a z constante que recorre x; 'z' a x constante. mn/mp: material hacia el lado negativo/positivo. holes: [a0,a1,y0,y1]
  const wall = (ax, at, a0, a1, y0, y1, holes, mn, mp, dado) => {
    const as = [a0, a1, ...holes.flatMap(h => [h[0], h[1]])].filter(v => v >= a0 && v <= a1).sort((a, b) => a - b), ys = [y0, y1, ...(dado ? [dado] : []), ...holes.flatMap(h => [h[2], h[3]])].filter(v => v >= y0 && v <= y1).sort((a, b) => a - b), th = 1.2, P = (a, y, o) => ax === 'x' ? [a, y, at + o] : [at + o, y, a], N = s => ax === 'x' ? [0, 0, s] : [s, 0, 0];
    for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      const [a, b, c, d] = [as[i], as[i + 1], ys[j], ys[j + 1]]; if (b - a < .01 || d - c < .01) continue; const ma = (a + b) / 2, my = (c + d) / 2; if (holes.some(h => ma > h[0] && ma < h[1] && my > h[2] && my < h[3])) continue;
      const put = (mat, s) => { const k = typeof mat === 'function' ? mat(my) : mat, u = k === 'azu' ? 5 : k === 'fac' ? 9 : 11, uv = [[a / u, c / u], [b / u, c / u], [b / u, d / u], [a / u, d / u]], q = [P(a, c, s * th), P(b, c, s * th), P(b, d, s * th), P(a, d, s * th)], flip = (ax === 'x') === (s < 0); flip ? B(k).quad(q[1], q[0], q[3], q[2], N(s), [uv[1], uv[0], uv[3], uv[2]]) : B(k).quad(...q, N(s), uv); };
      put(mn, -1); put(mp, 1);
    }
    const tb = B('trim'), box = (a, b, c, d, t) => ax === 'x' ? tb.add(rbox(b - a, d - c, t, .15, 1), W, (a + b) / 2, (c + d) / 2, at) : tb.add(rbox(t, d - c, b - a, .15, 1), W, at, (c + d) / 2, (a + b) / 2);
    for (const h of holes) { const [a, b, c, d, win] = h; box(a - 1.2, a + .6, c, d + .6, 3.6); box(b - .6, b + 1.2, c, d + .6, 3.6); box(a - 2, b + 2, d - .4, d + 2, 4.4); if (win) { box(a - 2, b + 2, c - 1.4, c + .4, 5); box((a + b) / 2 - .4, (a + b) / 2 + .4, c, d, 1.2); box(a, b, c + (d - c) * .6 - .4, c + (d - c) * .6 + .4, 1.2); } }
    const strip = (lo, hi, t) => { let a = a0; for (const [h0, h1] of holes.filter(h => h[2] < hi && h[3] > lo).sort((p, q) => p[0] - q[0])) { if (h0 - a > .5) box(a, h0, lo, hi, t); a = h1; } if (a1 - a > .5) box(a, a1, lo, hi, t); }; // zócalos: se cortan en puertas y ventanas
    strip(y1 - 1.8, y1 + .8, 4); if (dado) strip(dado - .5, dado + .5, 3.4); strip(y0, y0 + 2.4, 3.2);
  };
  const bath = y => y < 27 ? 'azu' : 'bath', kit = y => y < 14 ? 'kazu' : 'kit';
  // Baño (planta alta)
  wall('z', -152, -138, -12, 12, 52, [[-98, -74, 24, 44, 1], [-52, -30, 24, 44, 1]], 'fac', bath, 27);
  wall('x', -138, -152, -20, 12, 52, [[-120, -98, 28, 45, 1], [-78, -56, 28, 45, 1]], 'fac', bath, 27);
  wall('x', -12, -152, -20, 12, 52, [[-130, -106, 12, 36], [-90, -62, 24, 44, 1]], bath, 'fac', 27);
  wall('z', -20, -138, -12, 12, 52, [[-65, -35, 12, 42]], bath, 'hall', 27);
  // Bajos de la fachada del baño
  wall('x', -12, -152, -20, -2, 12, [[-86, -66, 1, 10, 1]], 'fac', 'fac'); wall('z', -152, -138, -12, -2, 12, [], 'fac', 'fac'); wall('x', -138, -152, -20, -2, 12, [], 'fac', 'fac');
  // Escalera y pasillo
  wall('x', -92, -20, 98, -2, 46, [[12, 32, 18, 38, 1], [60, 80, 14, 36, 1]], 'fac', 'hall'); wall('x', -10, -20, 98, -2, 46, [[8, 30, 18, 38, 1], [56, 82, -1, 26]], 'hall', 'fac');
  // Cocina
  wall('z', 98, -138, 14, -2, 40, [[-68, -36, -2, 32]], 'hall', kit, 14); wall('x', -138, 98, 236, -2, 40, [[132, 162, 17, 34, 1], [182, 208, 17, 34, 1]], 'fac', kit, 14); wall('z', 236, -138, 14, -2, 40, [[-90, -60, 15, 34, 1], [-40, -12, 15, 34, 1]], kit, 'fac', 14); wall('x', 14, 98, 236, -2, 40, [[148, 180, -2, 28], [196, 222, 14, 30, 1], [108, 132, 14, 30, 1]], kit, 'fac', 14);
  const rep = (t, x = 1, y = 1) => { t.repeat.set(x, y); return t; }, mk = (map, r = .8) => new T.MeshStandardMaterial({ map, roughness: r, envMapIntensity: .5 });
  const mats = {
    azu: mk(azulejo(), .28), kazu: mk(checker('#f7f1df', '#7fc4b0', 'rgba(255,255,255,.9)', 4), .3), 
    bath: mk(wallpaper('#c8ebe6', '#bbe3df', '#f8fffb')), hall: mk(wallpaper('#f8dc8c', '#f3cf72', '#e08a3c')), kit: mk(wallpaper('#fbe9cf', '#f7deba', '#e2705a')),
    fac: mk(canvasTex(256, 256, (g, S) => { g.fillStyle = '#f4b9a7'; g.fillRect(0, 0, S, S); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(150,60,50,.22)'; g.fillRect(0, i * 32, S, 4); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(0, i * 32 + 4, S, 3); } })),
  };
  for (const k in mats) { const m = S[k].mesh(mats[k], false, true); m.name = 'p:' + k; scene.add(m); } return S.trim;
}

// ---------- suelos inundados ----------
function floors(scene, tex, U) {
  const wet = (map, x0, x1, z0, z1, y, sc, deep = 1, sun = 1) => {
    map.repeat.set((x1 - x0) / sc, (z1 - z0) / sc); const m = new T.MeshStandardMaterial({ map, roughness: .14, envMapIntensity: .8 });
    m.onBeforeCompile = sh => { sh.uniforms.uTex = U.uTex; sh.uniforms.uTime = U.uTime;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform sampler2D uTex; uniform float uTime; ${SUNGLSL}`)
        .replace('#include <map_fragment>', `vec2 q=vW.xz*.035; vec2 wb=vec2(texture2D(uTex,q*1.4+uTime*.012).g,texture2D(uTex,q*1.4-uTime*.01+.4).g)-.5; vec4 tx=texture2D(map,vMapUv+wb*.035); diffuseColor*=tx;
          float ca=min(texture2D(uTex,q+uTime*vec2(.01,.006)).r+.12,texture2D(uTex,q*1.13+.5-uTime*vec2(.007,.011)).r+.12); diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.86,.86),${deep.toFixed(2)}); diffuseColor.rgb+=ca*vec3(.5,.75,.62)*.75*${deep.toFixed(2)};
          diffuseColor.rgb*=1.+sunPatch(vW.xz)*vec3(.75,.6,.3)*${sun.toFixed(1)};`); };
    const o = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2), m); o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.receiveShadow = true; scene.add(o); return o;
  };
  wet(hexTile(), -152, -20, -138, -12, 12.5, 12); wet(checker('#fdf6e6', '#3b5f78', 'rgba(255,255,255,.4)'), 48, 98, -92, -10, -1.5, 18); wet(checker('#fbf1dc', '#e08468', 'rgba(120,60,40,.35)'), 98, 236, -138, 14, -1.5, 18);
  const grass = canvasTex(256, 256, (g, S) => { g.fillStyle = '#7cc04c'; g.fillRect(0, 0, S, S); for (let i = 0; i < 900; i++) { g.strokeStyle = pick(['#6db340', '#8fd05c', '#a2db6a', '#64a83c']); g.lineWidth = 2; const x = rnd() * S, y = rnd() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-4, 4), y - rr(5, 13)); g.stroke(); } });
  const m = new T.Mesh(new T.CircleGeometry(520, 48).rotateX(-PI / 2), new T.MeshStandardMaterial({ map: grass, roughness: .95 })); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 52, uv.getY(i) * 52); m.position.set(40, -2.2, 0); m.receiveShadow = true; scene.add(m);
  const pond = wet(grass.clone(), -100, 190, 26, 124, -1.75, 20, .8, 0); pond.geometry.dispose(); pond.geometry = pondGeo(); // charcos del jardín
}
function pondGeo() { const s = new T.Shape(); const n = 60; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, r = 1 + .09 * Math.sin(a * 5) + .06 * Math.sin(a * 9 + 1); const x = Math.cos(a) * 118 * r, y = Math.sin(a) * 38 * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } const g = new T.ShapeGeometry(s, 4); g.rotateX(-PI / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 290, u.getY(i) / 98); return g; }

// ---------- piezas ----------
export function duck(B, x, y, z, ry, s, body = 0xffd23a) {
  B.push(x, y, z, ry, s); B.add(sph(24, 16), body, 0, .62, 0, null, [.95, .72, 1.2]); B.add(sph(20, 14), body, 0, .95, -1.02, [.5, 0, 0], [.5, .3, .6]); B.add(sph(24, 18), body, 0, 1.72, .55, null, .68);
  B.add(sph(16, 10), 0xf47b20, 0, 1.6, 1.2, null, [.36, .12, .36]); B.add(sph(16, 10), 0xe0601a, 0, 1.5, 1.14, null, [.28, .08, .3]);
  for (const d of [-1, 1]) { B.add(sph(12, 8), 0xffffff, d * .3, 1.92, 1.06, null, .17); B.add(sph(10, 8), 0x1b1b22, d * .31, 1.93, 1.17, null, .1); B.add(sph(16, 10), body, d * .85, .78, -.1, [0, d * .2, d * .3], [.22, .42, .7]); }
  B.pop();
}
const bottle = (B, x, y, z, s, c, cap, lab) => { B.push(x, y, z, rnd() * 6, s); B.add(memoL('bot', [[0, 0], [1, 0], [1.15, .15], [1.15, 3], [.95, 3.6], [.42, 4], [.42, 4.5], [0, 4.5]], 24), c); B.add(cyl(.55, .55, .8, 18), cap, 0, 4.8, 0); B.add(cyl(1.2, 1.2, 1.5, 24, true), lab, 0, 1.6, 0); B.add(sph(14, 10), c, 0, 1.6, 1.12, null, [.45, .45, .1]); B.pop(); };
const LC = {}; const memoL = (k, p, n) => LC[k] || (LC[k] = lathe(p, n));
const foam = (B, x, y, z, r, n) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r; B.add(sph(12, 8), pick([0xffffff, 0xf4fdff, 0xeafaf8]), x + Math.cos(a) * d, y + rr(-.3, 1) * r * .28, z + Math.sin(a) * d, null, rr(.18, .42) * r); } };

function tubGeo(L, Wd, H, out, inn, rim, n) { // tina de patas: respaldo alto en popa (−z)
  const ring = (k, r, y) => { const a = k / n * PI * 2, c = Math.cos(a), s = Math.sin(a), e = Math.sign(c) * Math.abs(c) ** .82, back = Math.max(0, -s) ** 2; return [e * Wd / 2 * r, y + back * H * .38 * Math.min(1, y / H), s * L / 2 * (r + (1 - r) * .15)]; };
  const prof = [[.5, .0, out], [.72, .05, out], [.86, .22, out], [.93, .5, out], [.96, .84, out], [1.0, .93, rim], [1.055, .975, rim], [1.05, 1.03, rim], [.98, 1.05, rim], [.9, 1.0, rim], [.87, .9, inn], [.84, .55, inn], [.74, .3, inn], [.4, .24, inn], [0, .24, inn]];
  const g = new T.BufferGeometry(), p = [], ix = []; prof.forEach(([r, y]) => { for (let k = 0; k <= n; k++) p.push(...ring(k, r, y * H)); });
  for (let j = 0; j < prof.length - 1; j++) for (let k = 0; k < n; k++) { const a = j * (n + 1) + k, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const row = n + 1, cl = [], cc = new T.Color(); for (let j = 0; j < prof.length; j++) for (let k = 0; k < row; k++) cl.push(...cc.set(prof[j][2]).toArray());
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cl, 3)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j < prof.length; j++) { const a = j * row, b = a + n, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  g.lod = k => tubGeo(L, Wd, H, out, inn, rim, Math.max(12, Math.round(n * k))); return g;
}
export function tubShell(B, L, Wd, H, out, inn, rim, n = 36, feet = true, FB = B) {
  B.add(tubGeo(L, Wd, H, out, inn, rim, n), null);
  if (feet) for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { FB.add(sph(12, 8), GOLD, x * Wd * .33, H * .02, z * L * .3, null, [Wd * .1, H * .16, Wd * .12]); FB.add(sph(12, 8), GOLD, x * Wd * .4, -H * .16, z * L * .34, null, [Wd * .09, H * .1, Wd * .13]); }
}

function bathroom(E, M, X) {
  const F = 12.5;
  // La tina madre, de donde sale toda el agua
  E.push(-72, F + 4, -36, PI / 2); tubShell(E, 46, 24, 19, 0xf6a9a4, W, 0xffffff, 48, true, X); E.pop(); foam(E, -72, F + 21, -36, 10, 60); foam(E, -58, F + 22, -34, 6, 26); foam(E, -84, F + 21, -37, 6, 24);
  duck(E, -88, F + 23, -33, 1.2, 4.6); X.push(-45, F + 22, -36); X.add(cyl(1, 1, 12, 18), GOLD, 0, 2, 0); X.add(tube([[0, 8, 0], [-1, 11, 0], [-5, 12, 0], [-8, 10, 0], [-8, 8, 0]], .9, 24, 12), GOLD); for (const d of [-1, 1]) { X.add(cyl(.5, .5, 5, 10), GOLD, 0, 5, d * 2.5, [PI / 2, 0, 0]); X.add(sph(), d < 0 ? RED : COB, 0, 5, d * 5.4, null, 1.4); } X.pop();
  // Lavabo de pedestal sobre el atajo
  E.push(-88, F, -100); E.add(lathe([[4.6, 0], [4.8, 1], [3, 3], [2.4, 9], [2.6, 14], [5, 18], [11, 21], [13.5, 25], [14, 28], [13, 28.6], [12, 27.6], [9, 23.5], [0, 22.5]], 40), (x, y) => y > 27.8 ? 0xffffff : W); X.add(tube([[-88, F + 28, -111], [-88, F + 35, -110], [-88, F + 36, -104], [-88, F + 32, -102]], .9, 24, 12), STEEL); E.pop();
  X.add(tube([[-88, F, -108], [-88, F + 10, -108], [-86, F + 15, -106]], 1, 12, 10), STEEL);
  // Inodoro
  E.push(-34, F, -122, -.7); E.add(lathe([[5, 0], [5.4, 1], [3.6, 5], [4.4, 9], [8, 13], [8.8, 15], [0, 15]], 36), W, 0, 0, 3, null, [1, 1, 1.25]); E.add(tor(.16), 0xe8b04a, 0, 15.6, 3, [PI / 2, 0, 0], [7.6, 9.4, 6]); E.add(rbox(17, 15, 7, 1.6), W, 0, 20, -9); E.add(rbox(18, 2, 8, .9), 0xffffff, 0, 28, -9); E.add(sph(), GOLD, 5, 25, -5, null, [1.6, .6, .6]); E.pop();
  // Frascos, vaso con cepillos, jabones
  for (const [x, z, s, c, k, l] of [[-138, -124, 4.2, 0x37a39a, GOLD, 0xfdf3d8], [-144, -112, 3.4, RED, W, 0xfde7c0], [-141, -60, 3.6, BUT, COB, W], [-143, -92, 3, 0x7cc6d9, W, W], [-36, -92, 3.6, COB, BUT, 0xfdf3d8], [-30, -78, 2.8, PINK, W, W], [-98, -58, 3, 0x37a39a, W, BUT]]) bottle(E, x, F, z, s, c, k, l);
  E.push(-101, F, -20, 0, 1.4); E.add(lathe([[0, 0], [4, 0], [4.4, 1], [4.4, 10], [3.9, 10], [3.8, 1], [0, 1]], 30), (x, y) => y > 6.5 && y < 8.5 ? COB : W); for (const [a, c] of [[.25, RED], [-.3, 0x37a39a]]) { E.push(a * 6, 1, 0, 0, 1, 0, -a); E.add(rbox(.9, 18, .7, .3), c, 0, 9, 0); E.add(rbox(1.3, 4.4, 1.6, .3), W, 0, 18, .6); E.pop(); } E.pop();
  for (const [x, z, c, a] of [[-100, -46, PINK, .3], [-37, -70, MINT, 1.2], [-139, -34, 0xf8e3a0, .1]]) { E.add(rbox(8, 3.2, 5.4, 1.4, 5), c, x, F + 1.8, z, [0, a, 0]); E.add(rbox(5, .5, 2.6, .25), W, x, F + 3.4, z, [0, a, 0]); foam(E, x + 3, F + 2.6, z, 3, 9); }
  // Toallas colgadas
  for (const [z, c, d] of [[-128, COB, W], [-104, RED, 0xfdf3d8]]) { X.add(cyl(.35, .35, 20, 10), GOLD, -24, F + 26, z, [PI / 2, 0, 0]); for (let i = 0; i < 12; i++) M.add(rbox(1.4, 1.7, 14, .5, 1), i > 7 && i < 10 ? d : c, -24.4 - Math.sin(i * .5) * .25, F + 25 - i * 1.55, z); }
  // Cortina de baño a rayas
  for (let i = 0; i < 22; i++) M.add(cyl(.9, 1.1, 30, 8), i % 4 < 2 ? 0xfff3df : RED, -96 + i * 1.6 * .55, F + 25, -20 + Math.sin(i * 1.4) * 1); X.add(cyl(.4, .4, 60, 10), GOLD, -72, F + 40, -20, [0, 0, PI / 2]);
  foam(E, -124, F + 1, -116, 7, 22); foam(E, -140, F + 1, -75, 5, 16); foam(E, -30, F + .5, -104, 5, 14);
}

function stairsHall(E, M, X, scene) {
  const st = new Builder(), n = 10, dx = 68 / n; for (let i = 0; i <= n; i++) { const y = 14 * (1 - i / n) - 1.5, x = -18 + i * dx - dx * .28; st.add(new T.BoxGeometry(1, 1, 1), 0xffffff, x, y / 2 - 1, -51, null, [dx + .8, y + 2, 82]); st.add(rbox(dx + 1.6, 1, 82, .4, 1), 0xffe2b0, x, y - .1, -51); }
  const wt = wood('#c98a4b', '#bd7c3f'); wt.repeat.set(3, 1); scene.add(st.mesh(new T.MeshStandardMaterial({ map: wt, vertexColors: true, roughness: .55 }), false, true));
  for (const z of [-68, -32]) { const a = [], P = (x, y) => [x, y, z]; for (let i = 0; i < 22; i++) { const x = -16 + i * 3.15, y = 14 * (1 - (x + 18) / 68) - 1; E.push(x, y, z); E.add(memoL('bal', [[0, 0], [.75, 0], [.75, .8], [.4, 1.4], [.8, 3], [.7, 4.4], [.32, 6.6], [.6, 7.4], [.6, 8], [0, 8]], 12), W); E.pop(); } for (const [x, y] of [[-18, 21.6], [20, 13.6], [51, 7.2]]) a.push(P(x, y)); M.add(tube(a, .85, 20, 10), 0x9a5527); E.add(cyl(1.7, 1.9, 13, 16), W, 53, 4, z); M.add(sph(), 0x9a5527, 53, 12, z, null, 2.4); }
  // Cuadros
  const frames = [[-4, 34, 9, 11], [40, 27, 11, 9], [48, 12, 8, 10], [88, 27, 9, 11]]; frames.forEach(([x, y, w, h], i) => { M.add(rbox(w + 2.4, h + 2.4, 1.2, .5, 2), i % 2 ? 0x9a5527 : GOLD, x, y, -90); const t = canvasTex(256, 300, (g, W2, H2) => portrait(g, W2, H2, i), false); const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .7 })); o.position.set(x, y, -89.3); scene.add(o); });
  // Reloj de pie
  M.push(68, -1.5, -84); M.add(rbox(12, 7, 8, .6), 0x8a4a22, 0, 3.5, 0); M.add(rbox(9, 20, 6, .5), 0xa85e2c, 0, 16, 0); M.add(rbox(12, 12, 8, 1), 0x8a4a22, 0, 31, 0); M.add(cone(4), 0x8a4a22, 0, 40, 0, [0, PI / 4, 0], [9, 6, 6]); M.pop(); E.add(cyl(4.6, 4.6, .6, 32), 0xfff6e0, 68, 29.5, -79.8, [PI / 2, 0, 0]); X.add(tor(.09), GOLD, 68, 29.5, -79.5, null, 4.7); M.add(rbox(.5, 3.6, .3, .1, 1), 0x222831, 68, 31, -79.2); M.add(rbox(.5, 2.6, .3, .1, 1), 0x222831, 69, 29, -79.2, [0, 0, -1.2]); X.add(cyl(2, 2, .5, 24), GOLD, 68, 12, -80.6, [PI / 2, 0, 0]); X.add(cyl(.2, .2, 10, 8), GOLD, 68, 17, -80.6);
  // Zapatillas, paraguas y mueble del pasillo
  for (const [x, z, a, c] of [[60, -28, .4, RED], [70, -22, .1, RED]]) { M.push(x, -1.5, z, a, 1.25); M.add(rbox(5, 1.2, 13, .6), W, 0, .8, 0); M.add(sph(20, 14), c, 0, 2, 3.4, null, [2.5, 2.4, 3.6]); M.add(sph(20, 14), c, 0, 3, -2.8, null, [2.3, 3.8, 3.8]); M.add(sph(16, 10), 0x7c1f18, 0, 5.6, -3, null, [1.6, 1.5, 2.3]); M.add(sph(14, 10), W, 0, 1.7, 5.6, null, [2.2, 1.4, 1.6]); for (let i = 0; i < 4; i++) M.add(cyl(.28, .28, 3.4, 8), W, 0, 4 + i * .55, 2.8 - i * 1.1, [0, 0, PI / 2]); M.pop(); }
  E.push(91, -1.5, -20); E.add(lathe([[0, 0], [3.4, 0], [3.8, 9], [3.3, 9], [3, 1], [0, 1]], 26), (x, y) => y > 4 && y < 6 ? BUT : COB); for (const [a, c] of [[.2, RED], [-.22, MINT]]) { E.push(a * 5, 1, 0, 0, 1, 0, -a); M.push(91 + a * 5, -.5, -20, 0, 1, 0, -a); M.add(cone(14), c, 0, 9, 0, [PI, 0, 0], [2.1, 13, 2.1]); M.add(tube([[0, 15, 0], [0, 19, 0], [1, 20.4, 0], [2.3, 20, 0], [2.4, 18.6, 0]], .4, 16, 8), 0x8a4a22); M.pop(); E.pop(); } E.pop();
}
function portrait(g, w, h, i) { // retratos de familia: patos muy serios
  g.fillStyle = ['#3e7d78', '#8c3b33', '#27507f', '#c58b2c'][i]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(w / 2, h * .45, w * .38, h * .4, 0, 0, 7); g.fill();
  g.fillStyle = ['#2b2b35', '#f3e6cf', '#7c1f18', '#234'][i]; g.beginPath(); g.ellipse(w / 2, h * 1.02, w * .4, h * .34, 0, 0, 7); g.fill(); g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(w / 2, h * .46, w * .23, h * .22, 0, 0, 7); g.fill(); g.fillRect(w * .4, h * .5, w * .2, h * .24);
  g.fillStyle = '#f47b20'; g.beginPath(); g.ellipse(w / 2, h * .53, w * .14, h * .045, 0, 0, 7); g.fill(); g.fillStyle = '#1b1b22'; for (const d of [-1, 1]) { g.beginPath(); g.arc(w / 2 + d * w * .09, h * .42, 8, 0, 7); g.fill(); }
  g.fillStyle = '#20242c'; g.strokeStyle = '#20242c'; g.lineWidth = 7; if (i === 0) { g.fillRect(w * .3, h * .25, w * .4, 10); g.fillRect(w * .37, h * .08, w * .26, h * .18); } if (i === 1) { g.beginPath(); g.moveTo(w * .5, h * .57); g.quadraticCurveTo(w * .36, h * .54, w * .28, h * .6); g.moveTo(w * .5, h * .57); g.quadraticCurveTo(w * .64, h * .54, w * .72, h * .6); g.stroke(); } if (i === 2) { g.strokeStyle = '#e2a93b'; g.beginPath(); g.arc(w * .59, h * .42, 20, 0, 7); g.stroke(); } if (i === 3) { g.fillStyle = '#fff'; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(w * .32 + k * w * .06, h * .28 - Math.sin(k / 6 * PI) * 16, 16, 0, 7); g.fill(); } }
}

function kitchen(E, M, X, free) {
  const F = -1.5;
  // Mesa sobre el río, con mantel a cuadros
  const cx = 164, cz = -76, hx = 27, hz = 19, H = 27; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { let x = cx + a * (hx - 4), z = cz + b * (hz - 3); if (!free(x, z, 1.6)) { for (let r = 1; r < 34 && !free(x, z, 1.6); r++) for (let k = 0; k < 26; k++) { const X2 = cx + a * (hx - 4) + Math.cos(k / 4) * r, Z2 = cz + b * (hz - 3) + Math.sin(k / 4) * r; if (Math.abs(X2 - cx) < hx - 1 && Math.abs(Z2 - cz) < hz - 1 && free(X2, Z2, 1.6)) { x = X2; z = Z2; break; } } } M.add(memoL('leg', [[0, 0], [1.2, 0], [1.5, 1.4], [1, 3], [1.5, 9], [2, 20], [1.2, 22], [1.9, 24], [1.9, 29], [0, 29]], 18), 0xb8702f, x, F, z); free.occ.push([x, z, 1.8]); }
  M.add(rbox(hx * 2, 2, hz * 2, .8), 0xc98a4b, cx, H, cz);
  const nx = 18, nz = 12, R = 0xe2503c; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const c = (i + j) % 2 ? 0xfff8ea : R; M.add(rbox(hx * 2.04 / nx, .3, hz * 2.04 / nz, .02, 1), c, cx - hx * 1.02 + (i + .5) * hx * 2.04 / nx, H + 1.15, cz - hz * 1.02 + (j + .5) * hz * 2.04 / nz); }
  for (let i = 0; i < nx; i++) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) M.add(rbox(hx * 2.04 / nx, 3, .3, .02, 1), (i + k) % 2 ? 0xfff8ea : R, cx - hx * 1.02 + (i + .5) * hx * 2.04 / nx, H - .3 - k * 3, cz + s * (hz * 1.02 + .1 + k * .25), [s * -.1, 0, 0]);
  for (let j = 0; j < nz; j++) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) M.add(rbox(.3, 3, hz * 2.04 / nz, .02, 1), (j + k) % 2 ? 0xfff8ea : R, cx + s * (hx * 1.02 + .1 + k * .25), H - .3 - k * 3, cz - hz * 1.02 + (j + .5) * hz * 2.04 / nz, [0, 0, s * .1]);
  E.push(cx - 8, H + 1.3, cz, .5); E.add(sph(28, 20), COB, 0, 5.4, 0, null, [6, 5.2, 6]); E.add(sph(24, 10), W, 0, 9.4, 0, null, [3.2, 1.6, 3.2]); E.add(sph(), BUT, 0, 11.3, 0, null, .9); E.add(tube([[5, 4, 0], [8, 5, 0], [9, 8, 0], [11, 9.6, 0]], 1, 16, 10), COB); E.add(tor(.13, PI), COB, -5.4, 5.4, 0, [0, 0, PI / 2], 3); E.pop();
  E.push(cx + 14, H + 1.3, cz + 8); E.add(memoL('cup', [[0, .3], [1.8, .3], [3.6, 2.4], [4.1, 5.6], [3.8, 5.6], [3.2, 2.6], [0, 1]], 28), PINK); E.add(tor(.16), PINK, 4.8, 3.2, 0, null, 1.7); E.add(memoL('sauc', [[0, 0], [3, 0], [6, 1], [6, 1.3], [0, .4]], 32), W); E.pop();
  // Encimera, cocina y ventana
  const cab = (x0, x1, z0, z1, h, c) => { M.add(rbox(x1 - x0, h, z1 - z0, .5, 2), c, (x0 + x1) / 2, F + h / 2, (z0 + z1) / 2); E.add(rbox(x1 - x0 + 1, 1.6, z1 - z0 + 1.4, .6, 2), W, (x0 + x1) / 2, F + h + .8, (z0 + z1) / 2); for (let x = x0 + 5.5; x < x1 - 4; x += 11) { M.add(rbox(9.4, h - 4, .8, .3, 2), 0xb9e4d4, x, F + h / 2, z1 + .2); X.add(sph(), GOLD, x + 3.4, F + h * .7, z1 + 1, null, .7); } };
  cab(100, 150, -137, -124.5, 16, MINT); cab(172, 214, -137, -124.5, 16, MINT);
  E.push(161, F, -131.5); E.add(rbox(20, 17, 13, 1), RED, 0, 8.5, 0); M.add(rbox(15, 8, .6, .5), 0x3a2a26, 0, 7, 6.6); X.add(cyl(.4, .4, 14, 8), STEEL, 0, 12.4, 7.6, [0, 0, PI / 2]); for (let i = 0; i < 4; i++) E.add(cyl(.9, .9, .8, 14), W, -6 + i * 4, 15.2, 6.8, [PI / 2, 0, 0]); X.add(cyl(5, 5, 6, 28), STEEL, -4, 20.4, 0); X.add(tor(.1), STEEL, -4, 23.4, 0, [PI / 2, 0, 0], 5); E.pop();
  // Refrigerador
  E.push(223, F, -124, -PI / 2 * .25); E.add(rbox(18, 34, 14, 3, 5), 0x8ed0c0, 0, 17, 0); E.add(rbox(17.6, .5, 14.4, .2), W, 0, 23, 0); X.add(cyl(.6, .6, 8, 10), STEEL, 6.4, 28, 7.6); X.add(cyl(.6, .6, 9, 10), STEEL, 6.4, 15, 7.6); for (const [x, y, c] of [[-4, 29, RED], [-1, 26.6, BUT], [-5, 17, COB]]) E.add(sph(12, 8), c, x, y, 7.1, null, [.9, .9, .4]); E.pop();
  // Ollas del atajo, tazas apiladas, huevera, leche, cucharas
  const pot = (x, z, s, c) => { if (!free(x, z, 4.2 * s)) return; free.occ.push([x, z, 4.4 * s]); E.push(x, F, z, rnd() * 6, s); E.add(memoL('pot', [[0, 0], [3.8, 0], [4.3, .6], [4.3, 7], [4.6, 7.4], [4.2, 7.6], [0, 7.6]], 30), c); E.add(memoL('lid', [[4.4, 0], [4.2, .8], [2.4, 1.8], [0, 2.1]], 30), c, 0, 7.6, 0); E.add(sph(), W, 0, 10.2, 0, null, .8); for (const d of [-1, 1]) E.add(tor(.22), W, d * 4.9, 5.8, 0, [PI / 2, 0, 0], [1.2, 1.2, 1]); E.pop(); };
  pot(154, -89, 1.15, RED); pot(168, -86, 1.3, 0x37a39a); pot(178, -83, .9, BUT); pot(150, -61, 1.1, COB); pot(168, -56, 1.5, RED); pot(137, -62, .8, BUT); pot(172, -44, 1.1, 0x37a39a);
  for (const [x, z, n, c] of [[112, -95, 4, [PINK, W, MINT, BUT]], [123, -108, 3, [COB, W, RED]], [222, -50, 4, [W, RED, W, MINT]]]) for (let i = 0; i < n; i++) { E.push(x + rr(-.6, .6), F + i * 6.4, z, rnd() * 6, 1.5); E.add(memoL('cup'), c[i]); E.add(tor(.16), c[i], 4.8, 3.2, 0, null, 1.7); E.pop(); }
  M.push(120, F, -14, .5); M.add(rbox(12, 24, 12, .3, 1), 0xfffaf0, 0, 12, 0); M.add(rbox(12.1, 8, 12.1, .3, 1), 0x3b8fd0, 0, 9, 0); M.add(cone(4), 0xfffaf0, 0, 27, 0, [0, PI / 4, 0], [8.4, 6.5, 8.4]); M.add(rbox(12, 3, 1, .2, 1), 0xfffaf0, 0, 31, 0); M.pop();
  E.push(140, F, -28, .4); E.add(memoL('bowl', [[0, 0], [4, 0], [7, 3], [9, 8], [8.4, 8], [6, 3.4], [0, 1.6]], 36), (x, y) => y > 5 ? COB : W); for (const [x, z, c] of [[-3, 0, RED], [3, 2, 0x9cc93c], [1, -4, 0xf39a2d], [0, 3, RED]]) { E.add(sph(), c, x, 7.4, z, null, 4); M.add(cyl(.2, .3, 2, 6), 0x5a3a1c, x, 11.6, z); } E.pop();
  for (const [x, z, a] of [[208, -20, .3], [214, -28, 1], [204, -8, 2]]) { E.push(x, F, z, a, 1.7); E.add(memoL('lem', [[0, -2], [.5, -1.7], [1.6, -.9], [1.9, 0], [1.6, .9], [.5, 1.7], [0, 2]], 24), 0xfad93c, 0, 1.9, 0, [0, 0, 1.4]); E.pop(); }
  X.push(224, F, -80, .2, 1, -.24); X.add(cyl(.6, .9, 34, 10), STEEL, 0, 17, 0); X.add(sph(24, 14), STEEL, 0, 38, 0, null, [4, 6, 1]); X.pop();
  for (let i = 0; i < 9; i++) M.add(rbox(3, 3, 3, .35, 2), 0xfffdf6, 131 + rr(-6, 6), F + 1.5 + (i > 6 ? 3 : 0), -3 + rr(-4, 4), [0, rnd() * 6, 0]);
}

function garden(E, M, X, free, tr, scene, calm) {
  const F = -2.2;
  // Macetas que sostienen la canaleta de subida
  for (let s = tr.nearest(-30, 90); s < tr.nearest(-118, -6); s += 15) { const q = tr.at(s), top = q.y - 4.2; if (top - F < 1) continue; for (const d of [-q.w * .62, q.w * .62]) { let y = F, k = 0; const x = q.x - q.tz * d, z = q.z + q.tx * d; while (y < top) { const h = Math.min(4.4, top - y + .6), c = pick([0xcf6a3c, 0xd97a48, 0xbf5a30]); M.push(x, y, z); M.add(cyl(2.7, 1.9, h, 18), c, 0, h / 2, 0); M.add(cyl(3, 3, 1, 18), c, 0, h - .5, 0); M.pop(); y += h - .3; k++; } } }
  // Tronco hueco sobre el atajo
  const cut = tr.cuts[2], a = Math.floor(cut.p.length * .26), b = Math.floor(cut.p.length * .78), log = new Builder(), ns = 14, ring = [];
  for (const [r, inn] of [[8.2, 0], [6.7, 1]]) for (let i = a; i <= b; i++) { const q = cut.p[i], rw = []; for (let k = 0; k <= ns; k++) { const t = -.32 + k / ns * (PI + .64), R = r * (1 + .025 * Math.sin(k * 5 + i * .15)), o = Math.cos(t) * R, y = Math.sin(t) * R + .2; rw.push(log.p.length / 3); log.p.push(q.x - q.tz * o, y, q.z + q.tx * o); const g = inn ? -1 : 1; log.n.push(-q.tz * Math.cos(t) * g, Math.sin(t) * g, q.tx * Math.cos(t) * g); const c = new T.Color(inn ? 0xb9834e : (k % 3 ? 0x8a5a33 : 0x744824)); log.c.push(c.r, c.g, c.b); log.u.push(0, 0); if (i > a && k) { const p = ring.at(-1), t2 = [p[k - 1], rw[k - 1], rw[k], p[k - 1], rw[k], p[k]]; if (!inn) t2.reverse(); log.i.push(...t2); } } ring.push(rw); if (i === b) ring.length = 0; }
  scene.add(log.mesh(vmat({ roughness: .85, side: T.DoubleSide }))); for (const i of [a, b]) { const q = cut.p[i]; M.add(tor(.105, PI + .5, 8, 30), 0xe2b57c, q.x, .2, q.z, [0, Math.atan2(q.tx, q.tz), 0], 7.45); } for (const [i, o] of [[a + 9, .5], [a + 24, -.5], [b - 8, .2]]) { const q = cut.p[i]; mush(E, q.x - q.tz * o * 8, 7.6, q.z + q.tx * o * 8, 1); }
  // Gnomo, regadera, manta de picnic
  M.push(62, F, 8, .3, 2.1); M.add(cyl(2.2, 2.7, 5, 20), COB, 0, 3.6, 0); M.add(cyl(2.75, 2.75, .7, 20), 0x4a2c17, 0, 3, 0); X.add(rbox(1.2, 1, .4, .1, 1), GOLD, 62, F + 6.3, 14); M.add(sph(), 0xf4c2a0, 0, 7, 0, null, 1.9); M.add(sph(), W, 0, 5.6, .9, null, [2, 2.4, 1.4]); M.add(sph(), 0xe88f78, 0, 7.1, 1.9, null, .5); M.add(cone(20), RED, 0, 10.8, -.1, [-.08, 0, 0], [2.2, 6.2, 2.2]); for (const d of [-1, 1]) { M.add(sph(), 0x4a2c17, d * 1.2, .7, .8, null, [1, .8, 1.6]); M.add(sph(), 0x1b1b22, d * .7, 7.5, 1.7, null, .2); M.add(sph(), COB, d * 2.5, 4.2, .5, [0, 0, d * .5], [.8, 1.9, .8]); } M.pop();
  X.push(-20, F, 40, -.6, 1.7); X.add(cyl(5, 5.6, 11, 28), 0x5fa8a0, 0, 5.5, 0); X.add(tube([[5, 3, 0], [9, 6, 0], [13, 12, 0]], 1, 12, 10), 0x5fa8a0); X.add(cone(20), GOLD, 13.6, 12.9, 0, [0, 0, 2.55], [2.2, 3, 2.2]); X.add(tor(.1, PI), 0x5fa8a0, -1, 10.5, 0, null, 5.4); X.pop();
  for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) M.add(rbox(4, .3, 4, .02, 1), (i + j) % 2 ? 0xfff8ea : COB, 0 + i * 4 - 4, F + .25, 6 + j * 4 - 4); M.add(rbox(12, 8, 8, 1), 0xc98a4b, 10, F + 4.2, 16, [0, .4, 0]); M.add(tor(.08, PI), 0xa8662c, 10, F + 8, 16, [0, .4, 0], 5.4); E.add(sph(28, 20), 0x3c8f45, 24, F + 5, 12, null, [6.4, 5.2, 5.2]); for (let k = 0; k < 8; k++) E.add(tor(.05, PI), 0x24602f, 24, F + 5, 12, [k * PI / 8, 0, PI / 2], [5.25, 6.45, 5]);
  // Manguera
  const hose = []; for (let i = 0; i < 40; i++) { const u = i / 39; hose.push([-64 + Math.sin(i * .7) * 9 * (1 - u) + u * 30, F + .8 + (i % 6 === 0 ? .4 : 0), 6 + Math.cos(i * .7) * 9 * (1 - u) + u * 20]); } E.add(tube(hose, .8, 200, 8), 0x2f9d57);
  // Setas, flores, hierba y cerca
  for (let i = 0, n = 0; i < 300 && n < 26; i++) { const x = rr(-140, 230), z = rr(20, 150), s = rr(.8, 2.6); if (!free(x, z, 3 * s)) continue; mush(E, x, F, z, s); n++; }
  flora(scene, free); const fw = new Builder(true); for (let i = 0; i < 150; i++) { const a2 = -.35 + i / 149 * (PI + .7), x = 40 + Math.cos(a2) * 250, z = 10 + Math.sin(a2) * 165; fw.push(x, F, z, -a2 + PI / 2); fw.add(rbox(4, 17, .8, 0), 0xfffdf4, 0, 8.5, 0); fw.add(cone(4), 0xfffdf4, 0, 18, 0, [0, PI / 4, 0], [2.8, 3, .8]); if (i % 1 === 0) { fw.add(rbox(6.4, 1.4, .8, 0), 0xf3ecd8, 0, 5, -.7); fw.add(rbox(6.4, 1.4, .8, 0), 0xf3ecd8, 0, 13, -.7); } fw.pop(); } calm.fuse(fw, .8);
  const tb = new Builder(true); for (let i = 0; i < 26; i++) { const a2 = -.5 + i / 25 * (PI + 1), R = rr(1.12, 1.45), x = 40 + Math.cos(a2) * 265 * R, z = 5 + Math.sin(a2) * 178 * R, s = rr(14, 26); tb.add(cyl(.18, .26, 3, 8), 0x8a5a33, x, s * 1, z, null, [s, s, s]); for (let k = 0; k < 7; k++) tb.add(sph(12, 9), pick([0x5ea743, 0x74bb4c, 0x4f9640, 0x8ccc5a]), x + rr(-1, 1) * s, s * rr(2, 3.2), z + rr(-1, 1) * s, null, s * rr(.7, 1.1)); } calm.fuse(tb, .95);
}
function mush(E, x, y, z, s, w = 1) { // w: ancho del sombrero; en la pista va angosto para no tapar la vista
  const c = pick([RED, 0xe58a2f, RED]); E.push(x, y, z, rnd() * 6, s); E.add(memoL('must', [[0, 0], [1.1, 0], [.8, 1], [.75, 2.6], [0, 2.8]], 16), 0xfff3dc); E.add(memoL('musc', [[2.6, 2.3], [2.7, 2.6], [2.2, 3.6], [1.2, 4.3], [0, 4.5], [0, 4.5]], 22), c, 0, 0, 0, null, [w, 1, w]); E.add(memoL('musu', [[0, 2.4], [2.6, 2.3]], 22), 0xffe9c8, 0, 0, 0, null, [w, 1, w]); for (let k = 0; k < 7; k++) { const a = k * 2.4, r = k ? 1.7 : 0; E.add(sph(10, 6), 0xffffff, Math.cos(a) * r * w, 4.4 - r * r * .3, Math.sin(a) * r * w, null, [.42 * w, .22, .42 * w]); } E.pop(); }
function flora(scene, free) {
  const blade = new Builder(true), leaf = new T.ConeGeometry(1, 1, 4, 1, true); leaf.lod = () => leaf; for (const [x, r, h] of [[0, 0, 1], [.35, -.35, .75], [-.35, .4, .8]]) blade.add(leaf, (a, b) => b > 0 ? 0xa9e06c : 0x4f9640, x, h / 2, 0, [0, 0, r], [.16, h, .05]);
  const inst = (B, list, mat, id) => { const g = B.geo(), CH = 60, cells = {}; for (const o of list) (cells[Math.floor(o[0] / CH) + ',' + Math.floor(o[2] / CH)] ||= []).push(o); const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color(); for (const k in cells) { const L = cells[k], I = levels(new T.InstancedMesh(g, mat, L.length)); I.name = id + ':' + k; L.forEach(([x, y, z, s, a, co], i) => { I.setMatrixAt(i, m.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(rr(-.1, .1), a, rr(-.1, .1))), new T.Vector3(s, s, s))); I.setColorAt(i, c.set(co || 0xffffff)); }); I.castShadow = false; I.receiveShadow = true; I.computeBoundingSphere(); scene.add(I); } };
  const gr = [], fl = []; for (let i = 0; i < 5200 && gr.length < 1700; i++) { const x = rr(-150, 235), z = rr(-8, 140); if (z < 18 && x > 96) continue; if (z < 0 && x < -100) continue; if (free(x, z, .8)) gr.push([x, -2.2, z, rr(2.4, 6), rnd() * 6, pick([0xffffff, 0xe6ffd0, 0xd0f0b0])]); }
  inst(blade, gr, vmat({ roughness: .9 }), 'h');
  for (const [pet, mid, n, sz] of [[0xffffff, 0xf6c02c, 46, 1], [0xf47c8c, 0xfff0b0, 34, .8], [0xf39a2d, 0x7a3a16, 26, 1.2]]) { const B = new Builder(true); B.add(cyl(.12, .16, 9, 7), 0x4f9640, 0, 4.5, 0); B.add(sph(10, 6), 0x5fb046, .9, 3, 0, [0, 0, .5], [1.2, .14, .5]); B.add(sph(10, 6), 0x5fb046, -.8, 4.6, .2, [0, 0, -.6], [1, .14, .45]); B.push(0, 9, 0, 0, sz, .5); for (let k = 0; k < 11; k++) { const a = k / 11 * PI * 2; B.add(sph(10, 6), pet, Math.cos(a) * 1.7, .1, Math.sin(a) * 1.7, [0, -a, .15], [1.15, .16, .46]); } B.add(sph(14, 8), mid, 0, .25, 0, null, [.95, .5, .95]); B.pop(); const L = []; for (let i = 0; i < 900 && L.length < n; i++) { const x = rr(-145, 235), z = rr(0, 145); if (z < 24 && x > 92) continue; if (z < 4 && x < -98) continue; if (free(x, z, 2.4)) L.push([x, -2.2, z, rr(1, 2.1), rnd() * 6]); } inst(B, L, vmat({ roughness: .7 }), 'f' + n); }
}

// ---------- meta, chorros, platos, obstáculos ----------
function gates(scene, tr, E, M, X) {
  const g = tr.at(tr.start), a = Math.atan2(g.tx, g.tz); // dos cepillos gigantes sostienen la toalla de meta
  for (const d of [-1, 1]) { E.push(g.x - g.tz * d * (g.w + 2.6), 12.5, g.z + g.tx * d * (g.w + 2.6), a); E.add(rbox(1.7, 24, 1.3, .6), d < 0 ? RED : 0x1f9c94, 0, 12, 0); E.add(rbox(1.9, 5.6, 1.1, .4), W, 0, 21, -1.2); for (let i = 0; i < 5; i++) E.add(rbox(1.7, .8, 1.6, .2, 1), i === 2 ? COB : W, 0, 19 + i, -2.1); E.pop(); }
  const t = canvasTex(1024, 256, (c, w, h) => { c.fillStyle = '#fdf6e6'; c.fillRect(0, 0, w, h); const k = 32; for (let i = 0; i < w / k; i++) for (let j = 0; j < h / k; j++) if ((j < 2 || j > 5) && (i + j) % 2) { c.fillStyle = '#20407c'; c.fillRect(i * k, j * k, k, k); } c.fillStyle = '#d8412f'; c.font = '118px Shrikhand, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Tina Turbo', w / 2, h / 2 + 4); }, false);
  const cloth = new T.PlaneGeometry(g.w * 2 + 5, 5.6, 40, 5), P = cloth.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, Math.sin(x * 1.3) * .22 * (1 - y / 5)); P.setY(i, y - Math.cos(x / (g.w + 2.5) * PI / 2) * .8); } cloth.computeVertexNormals();
  const o = new T.Mesh(cloth, new T.MeshStandardMaterial({ map: t, side: T.FrontSide, roughness: .85 })), o2 = o.clone(); o.position.set(g.x, 30.8, g.z); o.rotation.y = a + PI; o2.position.set(g.x + g.tx * .1, 30.8, g.z + g.tz * .1); o2.rotation.y = a; o.castShadow = true; scene.add(o, o2); X.add(cyl(.4, .4, g.w * 2 + 9, 12), GOLD, g.x, 33.6, g.z, [0, a, PI / 2]);
  for (const p of tr.plates) { E.push(p.x, p.y - .15 + p.h / 2, p.z, Math.atan2(p.tx, p.tz), 1, -Math.atan2(p.h, p.r * 2)); const l = Math.hypot(p.r, p.h / 2) / p.r; E.add(lathe([[0, -.5], [p.r * .6, -.5], [p.r, 0], [p.r, .12], [p.r * .72, -.1], [0, -.1]], 44), (x, y, z) => { const r = Math.hypot(x, z) / p.r; return r > .97 ? COB : r > .7 && r < .74 ? COB : W; }, 0, 0, 0, null, l); for (let k = -1; k < 2; k++) for (const d of [-1, 1]) E.add(rbox(.55, .1, 2.1, .05, 1), RED, d * .62, -.02, k * 1.9 + .1, [0, -d * .72, 0]); E.pop(); E.add(cyl(p.r * .4, p.r * .55, 3, 20), W, p.x + p.tx * p.r * .3, p.y - 1, p.z + p.tz * p.r * .3); }
  for (const o of tr.posts) { const y = o.y - .4; if (o.kind === 'frasco') bottle(E, o.x, y - 1, o.z, o.r / 1.15, 0x37a39a, GOLD, W); else if (o.kind === 'hongo') mush(E, o.x, y - 1.5, o.z, o.r / 1.15, .62); else if (o.kind === 'limon') { E.add(sph(24, 16), 0xfad93c, o.x, y + 1, o.z, null, o.r * 1.02); E.add(sph(), 0xfad93c, o.x, y + 2.9, o.z, null, .5); } else if (o.kind === 'taza') { E.push(o.x, y - .6, o.z, 2, o.r / 3.9); E.add(memoL('cup'), RED); E.add(tor(.16), RED, 4.6, 3.2, 0, null, 1.7); E.add(cyl(3.6, 3.6, .3, 24), 0x7a4524, 0, 4.9, 0); E.pop(); } }
}
export const floaters = tr => tr.posts.filter(p => p.kind === 'pato'); // estos se mecen: los dibuja la escena

function sky(scene) {
  const m = new T.Mesh(new T.SphereGeometry(900, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ float h=clamp(d.y*1.6+.06,0.,1.); vec3 c=mix(vec3(.80,.93,.92),vec3(.20,.58,.82),pow(h,.62)); float s=max(0.,dot(normalize(d),normalize(vec3(-.5,.72,.48)))); c+=vec3(1.,.86,.55)*(pow(s,260.)*1.2+pow(s,14.)*.16); gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n\n#include <colorspace_fragment>\n }' })); m.renderOrder = 10; m.name = 'sky'; scene.add(m);
  const B = new Builder(); for (let i = 0; i < 20; i++) { const a = rnd() * 6.28, R = rr(420, 640), y = rr(120, 260), s = rr(16, 34); for (let k = 0; k < 6; k++) B.add(sph(11, 8), 0xffffff, 40 + Math.cos(a) * R + rr(-1.6, 1.6) * s, y + rr(-.2, .5) * s, Math.sin(a) * R + rr(-1.6, 1.6) * s, null, [s * rr(.7, 1.2), s * rr(.5, .9), s * rr(.7, 1.2)]); }
  const nb = new T.Mesh(B.geo(), new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9fc4d4, emissiveIntensity: .55, fog: false })); nb.name = 'nubes'; scene.add(nb);
}
