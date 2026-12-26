// Hormigueros: montones de migas con un palillo y su bandera. La silueta dice el tipo y el banderín, de quién es.
import * as T from 'three';
import { Kit, MAT, TEAM, COLORS, ball, tube, lathe, lumpy, box, ring, round, rng, canvas, tex } from './kit.js';
import { mound } from './ants.js';
import { BREED, FORT, ACID } from './maps.js';

// Emblemas: además del color, cada colonia se distingue por su dibujo
export function emblem(g, c, x, y, s) {
  g.beginPath(); if (c === 0) { g.arc(x, y, s, 0, 7); } else if (c === 1) { for (const [a, b] of [[-0.5, 0.35], [0.5, 0.35], [0, -0.5]]) { g.moveTo(x + a * s + s * 0.52, y + b * s); g.arc(x + a * s, y + b * s, s * 0.52, 0, 7); } } else if (c === 2) { g.moveTo(x, y - s * 1.05); g.lineTo(x + s, y + s * 0.8); g.lineTo(x - s, y + s * 0.8); } else if (c === 3) { g.moveTo(x, y - s * 1.1); g.quadraticCurveTo(x + s * 1.3, y, x, y + s * 1.1); g.quadraticCurveTo(x - s * 1.3, y, x, y - s * 1.1); } else if (c === 4) { g.rect(x - s * 0.8, y - s * 0.8, s * 1.6, s * 1.6); } else { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.5 : s * 1.15; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } } g.closePath(); g.fill();
}
const flagTex = []; const cloth = c => { if (flagTex[c]) return flagTex[c]; const m = flagTex[c] = new T.MeshStandardMaterial({ map: tex(canvas(256, 160, (g, w, h) => { g.fillStyle = COLORS[c]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < w; i += 6) g.fillRect(i, 0, 2, h); if (c < 6) { g.fillStyle = '#fffaf0'; emblem(g, c, 96, 80, 44); } })), side: T.DoubleSide, roughness: 0.8, emissive: '#ffffff', emissiveIntensity: 0.32 }); m.emissiveMap = m.map; return m; };

function pile(type) {
  const k = new Kit(), r = rng(type * 31 + 7), prof = []; for (let i = 0; i <= 16; i++) { const d = 0.34 + i / 16 * 1.46; prof.push([d, mound(d)]); } prof.unshift([0.24, 0.62], [0, 0.4]);
  k.add('miga', lumpy(lathe(prof.reverse(), 40), 0.09, 3, type * 5), '#c98d48', { c2: '#f0cf94', mix: (x, y, z) => Math.sin(x * 9 + z * 7) * 0.4 + y * 0.6 }); k.add('mate', new T.CircleGeometry(0.33, 20), '#2a140b', { p: [0, 0.78, 0], r: [-Math.PI / 2, 0, 0] });
  for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = 0.7 + r() * 1.35, s = 0.06 + r() * 0.13; k.add('miga', lumpy(ball(1, 6, 4), 0.25, 1.4, i), ['#e2b06a', '#c98d48', '#f4dcae'][i % 3], { p: [Math.cos(a) * d, mound(d) + s * 0.35, Math.sin(a) * d], s: [s * 1.3, s, s], r: [r() * 3, r() * 3, 0] }); }
  if (type === BREED) for (let i = 0; i < 15; i++) { const a = i * 2.4, d = 0.42 + (i % 3) * 0.17; k.add('brillo', ball(0.17, 12, 8), '#fffaf0', { p: [Math.cos(a) * d, mound(d) + 0.13, Math.sin(a) * d], s: [0.85, 0.8, 1.35], r: [0, a * 1.7, 0], c2: '#ffdf9e', mix: (x, y) => -y * 3 }); }
  if (type === FORT) { for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283, d = 1.12; k.add('mate', lathe([[0, 0], [0.17, 0.05], [0.2, 0.45], [0.12, 0.85], [0, 1.02]], 9), i % 2 ? '#a65f2a' : '#bb7433', { p: [Math.cos(a) * d, 0.32, Math.sin(a) * d], s: [1, 1.05, 0.62], r: [0, -a + Math.PI / 2, 0], c2: '#e0a35c', mix: (x, y) => Math.sin(x * 60) * 0.35 + y * 0.3 }); } } // muralla de almendras
  if (type === ACID) { k.add('miga', lumpy(lathe([[0.42, 2.5], [0.55, 2.55], [0.56, 2.35], [0.46, 2.0], [0.55, 1.2], [0.85, 0.5]].reverse(), 26), 0.05, 4), '#b97a3a', { c2: '#e8c07e', mix: (x, y) => Math.sin(y * 14) }); k.add('mate', new T.CircleGeometry(0.43, 20), '#33400d', { p: [0, 2.42, 0], r: [-Math.PI / 2, 0, 0] }); k.add('brillo', ball(0.47, 20, 14), '#a5cf1f', { p: [0, 2.62, 0], s: [1, 0.92, 1], c2: '#e3f57a', mix: (x, y) => y * 1.8 }); for (const [a, y] of [[0.4, 2.1], [2.4, 1.8], [4.4, 1.95]]) k.add('brillo', ball(0.1, 8, 8), '#a5cf1f', { p: [Math.cos(a) * 0.52, y, Math.sin(a) * 0.52], s: [0.9, 2.1, 0.9] }); }
  return k;
}
const GEO = []; const parts = t => { if (!GEO[t]) { const k = pile(t); GEO[t] = Object.keys(k.parts).map(m => [k.geo(m), MAT[m]]); } return GEO[t]; };
const pole = (() => { const g = tube(0.045, 0.045, 3.3, 6); g.translate(0, 1.65, 0); return g; })(), flagGeo = (() => { const g = new T.PlaneGeometry(1.75, 1.05, 12, 1); g.translate(0.88, 0, 0); return g; })(), crownKit = (() => { const k = new Kit(); k.add('metal', lathe([[0.3, 0], [0.34, 0.06], [0.33, 0.26], [0.3, 0.26]], 20), '#f3c04a'); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; k.add('metal', new T.ConeGeometry(0.12, 0.34, 6), '#f3c04a', { p: [Math.cos(a) * 0.32, 0.38, Math.sin(a) * 0.32] }); k.add('brillo', ball(0.055, 8, 6), '#d8242f', { p: [Math.cos(a) * 0.32, 0.58, Math.sin(a) * 0.32] }); } return k; })();
const haloGeo = new T.RingGeometry(1.78, 2.06, 56); haloGeo.rotateX(-Math.PI / 2);

export class Nests {
  constructor(scene) { this.scene = scene; this.list = []; this.wood = new T.MeshStandardMaterial({ color: '#e4bd7d', roughness: 0.7 }); this.halos = TEAM.map(c => new T.MeshStandardMaterial({ color: c, roughness: 0.6, transparent: true, opacity: 0.85 })); }
  load(nests) {
    for (const q of this.list) { this.scene.remove(q.g); q.flag.geometry.dispose(); } this.list = nests.map(n => {
      const g = new T.Group(); g.position.set(n.x, 0, n.z); const body = new T.Group(), flag = new T.Mesh(flagGeo.clone(), cloth(6)), p = new T.Mesh(pole, this.wood), halo = new T.Mesh(haloGeo, this.halos[6]); const s = n.base ? 1.22 : n.cap > 500 ? 1.35 : 1; body.scale.setScalar(s); halo.scale.setScalar(s); halo.position.y = 0.035; halo.receiveShadow = true;
      const mast = new T.Group(); mast.position.set(-0.75 * s, 0, -0.75 * s); mast.scale.setScalar(s); mast.rotation.z = 0.06; flag.position.y = 2.78; mast.add(p, flag); p.castShadow = flag.castShadow = true; if (n.base) { const c = crownKit.build(); c.position.y = 3.3; mast.add(c); }
      g.add(body, halo, mast); this.scene.add(g); return { g, body, flag, halo, mast, s, type: -1, o: -1, pop: 0, vel: 0, up: 1 };
    });
  }
  kick(i, v = 6) { const q = this.list[i]; if (q) q.vel = Math.max(-40, Math.min(40, q.vel + v)); }
  update(nests, dt, t) {
    nests.forEach((n, i) => {
      const q = this.list[i]; if (!q) return; if (q.type !== n.type) { q.body.clear(); for (const [g, m] of parts(n.type)) { const k = new T.Mesh(g, m); k.castShadow = k.receiveShadow = true; q.body.add(k); } if (q.type >= 0) q.vel += 7; q.type = n.type; }
      if (q.o !== n.o) { if (q.o >= 0) { q.up = 0; q.vel += 9; } q.o = n.o; q.flag.material = cloth(n.o); q.halo.material = this.halos[n.o]; }
      if (n.heat > 0) q.vel += (Math.random() - 0.5) * 40 * dt * 6; q.vel += (-q.pop * 190 - q.vel * 11) * dt; q.pop += q.vel * dt; const p = Math.max(-0.35, Math.min(0.5, q.pop)); q.body.scale.set(q.s * (1 - p * 0.45), q.s * (1 + p), q.s * (1 - p * 0.45));
      q.up = Math.min(1, q.up + dt * 2.2); q.mast.visible = n.o < 6; q.mast.scale.setScalar(q.s * (0.2 + 0.8 * q.up)); q.mast.position.y = (1 - q.up) * 4;
      if (n.o < 6) { const v = q.flag.geometry.attributes.position; for (let k = 0; k < v.count; k++) { const x = v.getX(k); v.setZ(k, Math.sin(x * 3.1 - t * 5 + i) * 0.13 * x); } v.needsUpdate = true; q.flag.geometry.computeVertexNormals(); } q.halo.visible = n.o < 6;
    });
  }
}
