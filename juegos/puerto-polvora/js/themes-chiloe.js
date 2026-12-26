// Decorado de Palafitos: tejuelas, tejados, botes, cerros verdes, bruma y lluvia fina.
import * as T from 'three';

const V = (x, y, z) => new T.Vector3(x, y, z), VIVOS = [0xd1432f, 0xeeb02f, 0x2f7fb5, 0x3f9c5a, 0xe9792b, 0x46b3b8, 0xc8506a, 0xf2ecdc, 0x7d5a9a, 0x8fbf4a], TEJAS = [0x6d4a3c, 0x59616a, 0x7b3f35, 0x4f5a55];
export const theme = {
  sun: V(-0.5, 0.62, 0.6).normalize(), light: [0xfff0d2, 2.7], hemi: [0xcfe0e4, 0x8f8068, 2], fog: [0xb4c5c6, 26, 235], exposure: 0.95, key: [0xfff0d8, 2.8], fill: [0xcfe0e4, 0x8f8068, 2], wet: true,
  sky: { low: 0xc3d0cf, mid: 0x9fb4ba, top: 0x5f7f90, glow: 0xffe6bc, disc: 2, stars: 0, clouds: 0xdfe6e6, cover: 0.5, aurora: 0 },
  // La cámara del menú rodea el fogón por el sur y mira a la iglesia
  tour: (t, cam, to) => { cam.set(Math.sin(t * 0.8) * 15, 9.2 + Math.sin(t * 1.7) * 0.9, 21 + Math.cos(t * 1.1) * 4); to.set(Math.sin(t * 0.8) * -3, 4.6, -9); },
  mats: (base, tex) => ({ ...base, tejuela: (tejuela ||= new T.MeshStandardMaterial({ map: tex(512, dibujaTejuela), vertexColors: true, roughness: 0.8 })) }),
};
let tejuela = null;
function dibujaTejuela(g, s) { // hileras de tejuelas de alerce con punta redonda, diamante o recta
  g.fillStyle = '#8a8580'; g.fillRect(0, 0, s, s); const n = 12, h = s / n, m = 16, w = s / m;
  for (let r = n; r >= -1; r--) for (let c = -1; c <= m; c++) {
    const v = 206 + ((r * 37 + ((c + m) % m) * 53 + 77) % 49), x = c * w + (r & 1 ? w / 2 : 0), y = r * h; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.beginPath();
    g.moveTo(x + 1.5, y - 4); g.lineTo(x + w - 1.5, y - 4); g.lineTo(x + w - 1.5, y + h * 0.72); (r & 3) < 2 ? g.quadraticCurveTo(x + w / 2, y + h * 1.42, x + 1.5, y + h * 0.72) : (g.lineTo(x + w / 2, y + h * 1.1), g.lineTo(x + 1.5, y + h * 0.72)); g.fill();
    const q = g.createLinearGradient(0, y, 0, y + h * 0.5); q.addColorStop(0, 'rgba(0,0,0,.34)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x, y, w, h * 0.5);
  }
}

// Cuatro puntos en orden: calcula la normal y, si se pide, dibuja las dos caras
function cara(b, p, q, r, s, color, doble) {
  const n = V().subVectors(q, p).cross(V().subVectors(s, p)); if (n.lengthSq() < 1e-9) n.subVectors(r, q).cross(V().subVectors(s, q)); n.normalize(); const a = v => [v.x, v.y, v.z], u = p.distanceTo(q) / 2, h = p.distanceTo(s) / 2, c = new T.Color(color), uv = [0, 0, u, 0, u, h, 0, h];
  b.quad(a(p), a(q), a(r), a(s), a(n), uv, c); if (doble) b.quad(a(s), a(r), a(q), a(p), [-n.x, -n.y, -n.z], uv, c);
}
// Techo a dos aguas con alero, tapacanes y hastiales del color de la casa
function tejado(b, { x0, z0, x1, z1, y, eje, color }, muro, alero = 0.45, k = 0.5) {
  const X = eje === 'x', m = X ? (z0 + z1) / 2 : (x0 + x1) / 2, d = X ? m - z0 : m - x0, [l0, l1] = X ? [x0, x1] : [z0, z1], P = (l, o, h) => (X ? V(l, h, m + o) : V(m - o, h, l)), top = y - 0.25 + d * k, low = y - 0.25 - alero * k;
  for (const [e, t] of [[0, 0.02], [1, -0.13]]) for (const s of [1, -1]) { const a = P(l0 - alero, s * (d + alero), low + t), c = P(l1 + alero, s * (d + alero), low + t), f = P(l1 + alero, 0, top + t), g = P(l0 - alero, 0, top + t); (s > 0) === !e ? cara(e ? b.wood : b.tejuela, a, c, f, g, e ? 0x8a6f52 : color) : cara(e ? b.wood : b.tejuela, c, a, g, f, e ? 0x8a6f52 : color); }
  for (const [l, s] of [[l0 - alero, -1], [l1 + alero, 1]]) for (const q of [1, -1]) cara(b.flat, P(l, q * (d + alero), low - 0.2), P(l, 0, top - 0.2), P(l, 0, top + 0.05), P(l, q * (d + alero), low + 0.05), 0xf2ecdc, true);
  for (const l of [l0 + 0.02, l1 - 0.02]) cara(b.tejuela, P(l, -d, y - 0.3), P(l, d, y - 0.3), P(l, 0, top - 0.1), P(l, 0, top - 0.1), muro, true);
}
// Casco de bote: cuadernas de popa a proa, regala clara y cubierta un poco más abajo
function casco(b, { x, z, y, L, W, H, color, eje, plano, obra }) {
  const n = 9, P = (t, s, h) => (eje === 'x' ? V(x + t * L / 2, y + h, z + s) : V(x + s, y + h, z - t * L / 2)), an = t => W / 2 * (t > 0 ? Math.pow(1 - Math.pow(t, 2.6), 0.6) : 1 - 0.28 * t * t), alto = t => H + (plano ? 0.05 + 0.5 * Math.pow(Math.max(0, Math.abs(t) - 0.55), 1.3) : 0.55 * t * t * (t > 0 ? 1 : 0.4) - 0.1);
  for (let i = 0; i < n; i++) { const t = -1 + 2 * i / n, u = -1 + 2 * (i + 1) / n, piso = plano ? H - 0.01 : H - 0.45;
    for (const s of [1, -1]) {
      if (obra && i % 2 && s > 0) { cara(b.wood, P(t, s * an(t) * 0.5, 0), P(t + 0.05, s * an(t) * 0.5, 0), P(t + 0.05, s * an(t), alto(t)), P(t, s * an(t), alto(t)), 0x9a6b3c, true); continue; } // costillas a la vista
      for (const [f, g, c] of [[0, 0.52, 0x3a2f2a], [0.52, 0.86, color], [0.86, 1, 0xf2ecdc]]) { const w = (v, k) => s * an(v) * (0.55 + 0.45 * k); cara(b.wood, P(t, w(t, f), alto(t) * f), P(u, w(u, f), alto(u) * f), P(u, w(u, g), alto(u) * g), P(t, w(t, g), alto(t) * g), c, true); }
    }
    cara(b.wood, P(t, an(t) * 0.93, piso), P(u, an(u) * 0.93, piso), P(u, -an(u) * 0.93, piso), P(t, -an(t) * 0.93, piso), 0xb08a5c, true);
  }
  cara(b.wood, P(-1, -an(-1) * 0.55, 0), P(-1, an(-1) * 0.55, 0), P(-1, an(-1), alto(-1)), P(-1, -an(-1), alto(-1)), color, true);
  if (!plano) for (const t of [-0.45, 0.1]) cara(b.wood, P(t, an(t), H - 0.12), P(t + 0.12, an(t), H - 0.12), P(t + 0.12, -an(t), H - 0.12), P(t, -an(t), H - 0.12), 0xd9b98a, true);
}

const loma = (x, z) => { // el pueblo trepa por el norte; al sur, otra isla en la bruma
  const n = Math.max(0, -z - 31), s = Math.max(0, z - 105), w = 0.55 + 0.25 * Math.sin(x * 0.043 + 1) + 0.2 * Math.sin(x * 0.021 - z * 0.05);
  if (n) return Math.min(2.2, n * 1.2) - (Math.abs(x) > 34 && z > -40 ? 3 : 0) + Math.min(52, Math.max(0, n - 12) * 0.62) * w + 1.6 * Math.sin(x * 0.12) * Math.min(1, n / 20);
  return s ? Math.min(46, s * 0.7) * (0.5 + 0.4 * Math.sin(x * 0.03 + 2) + 0.15 * Math.sin(x * 0.09)) - 1 : -6;
};

export function decorate({ scene, b, rnd, pick, uT, water, T0, world, moving, cyl, lamp, halo, land }) {
  const mar = water(0x1d4a4e, 0x3f7f78, 0xd6e2e0, 0.35); mar.position.y = 0.9; scene.add(mar);
  scene.add(land(loma, 0x6fa048, 0x3f6f45, rnd, 620, 100));

  // Tejados, hastiales y ventanas de lo jugable
  const muroDe = c => { const s = world.solids.find(s => s.kind === 'tejuela' && s.x0 < c.x1 && s.x1 > c.x0 && s.z0 < c.z1 && s.z1 > c.z0 && s.y1 <= c.y && s.y1 > c.y - 1); return s ? s.color : 0xf2ecdc; };
  for (const c of world.casas) { tejado(b, c, muroDe(c)); b.wood.box(c.x0 + 0.05, c.y - 0.34, c.z0 + 0.05, c.x1 - 0.05, c.y - 0.28, c.z1 - 0.05, 0xb39a78); }
  // Por dentro, tablas de alerce claras; la iglesia, con piso, arcos y velas
  for (const c of world.casas) for (const s of world.solids) if (s.kind === 'tejuela' && s.x0 >= c.x0 && s.x1 <= c.x1 && s.z0 >= c.z0 && s.z1 <= c.z1 && s.y1 <= c.y && s.x1 - s.x0 > 0.3) {
    const e = 0.03, X = s.z1 - s.z0 < 0.41 && (s.z0 === c.z0 || s.z1 === c.z1), k = c.x1 - c.x0 === 10 ? 0xe6cf9f : 0xd2a870; if (X) { const n = s.z0 === c.z0; b.wood.box(Math.max(s.x0, c.x0 + 0.1), s.y0, n ? s.z1 : s.z0 - e, Math.min(s.x1, c.x1 - 0.1), s.y1, n ? s.z1 + e : s.z0, k); } else if (s.x1 - s.x0 < 0.41) { const n = s.x0 === c.x0; b.wood.box(n ? s.x1 : s.x0 - e, s.y0, Math.max(s.z0, c.z0 + 0.1), n ? s.x1 + e : s.x0, s.y1, Math.min(s.z1, c.z1 - 0.1), k); }
  }
  b.wood.box(-4.6, 2.5, -30.6, 4.6, 2.515, -20, 0xa9794a); for (const z of [-28.3, -25.5, -22.7]) { for (const x of [-4.58, 4.38]) b.flat.box(x, 2.5, z - 0.12, x + 0.2, 6.16, z + 0.12, 0xf2ecdc); b.flat.box(-4.4, 5.9, z - 0.12, 4.4, 6.16, z + 0.12, 0x2f7fb5); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.flat.box(Math.min(s * (4.4 - i * 0.5), s * (3.9 - i * 0.5)), 5.45 + i * 0.16, z - 0.12, Math.max(s * (4.4 - i * 0.5), s * (3.9 - i * 0.5)), 5.92, z + 0.12, 0x2f7fb5); b.glow.box(-0.2, 5.2, z - 0.2, 0.2, 5.5, z + 0.2, 0xffdf9a); b.flat.box(-0.03, 5.5, z - 0.03, 0.03, 5.9, z + 0.03, 0x3a3430); }
  b.tejuela.box(-2.2, 2.5, -30.55, 2.2, 5.9, -30.45, 0x2f7fb5); halo(0, 4.6, -29.6, 0xffc070, 5);
  for (const c of world.botes) casco(b, c);
  // Marcos blancos en todo hueco: se reconocen por el dintel que dejó el muro
  for (const s of world.solids) if (s.kind === 'tejuela' && s.y1 - s.y0 < 1.35 && s.y1 - s.y0 > 0.3) {
    const X = s.x1 - s.x0 > s.z1 - s.z0, L = X ? s.x1 - s.x0 : s.z1 - s.z0, g = Math.min(s.x1 - s.x0, s.z1 - s.z0); if (Math.abs(g - 0.4) > 0.01 || L > 3.3) continue;
    const abajo = world.solids.find(o => o !== s && o.kind === 'tejuela' && o.x0 === s.x0 && o.z0 === s.z0 && o.x1 === s.x1 && o.z1 === s.z1 && o.y1 < s.y0), dintel = !!abajo, puerta = !dintel && !world.solids.some(o => o !== s && o.x0 === s.x0 && o.z0 === s.z0 && o.x1 === s.x1 && o.z1 === s.z1 && o.y0 > s.y1); if (!dintel && !puerta) continue;
    const y0 = dintel ? abajo.y1 : s.y0 - 2.7, put = (a, y, c, h, e = 0.07) => (X ? b.flat.box(s.x0 + a, y, s.z0 - e, s.x0 + c, h, s.z1 + e, 0xf2ecdc) : b.flat.box(s.x0 - e, y, s.z0 + a, s.x1 + e, h, s.z0 + c, 0xf2ecdc));
    put(-0.12, s.y0 - 0.02, L + 0.12, s.y0 + 0.14); if (dintel) put(-0.12, y0 - 0.1, L + 0.12, y0 + 0.02, 0.12); put(-0.12, y0, 0.02, s.y0); put(L - 0.02, y0, L + 0.12, s.y0);
  }
  for (const s of world.solids) if (s.kind === 'sand' && s.y1 > 2) for (let i = 0; i < 26; i++) { const x = s.x0 + 0.4 + rnd() * (s.x1 - s.x0 - 0.8), z = s.z0 + 0.4 + rnd() * (s.z1 - s.z0 - 0.8); if (world.overlap(x, s.y1 + 0.05, z, 0.2, 0.3)) continue; const h = 0.12 + rnd() * 0.22; b.flat.box(x, s.y1, z, x + 0.07, s.y1 + h, z + 0.07, pick([0x86b552, 0x5c8a3a, 0xe8d25a])); b.flat.box(x + 0.12, s.y1, z + 0.08, x + 0.18, s.y1 + h * 0.7, z + 0.14, 0x86b552); }

  // Iglesia: agujas, cornisas, óculo y campana
  const blanco = 0xf2ecdc, lila = 0x7d5a9a, ama = 0xe8b93a;
  for (const y of [5.6, 8.85]) b.flat.box(-3.15, y, -20.05, 3.15, y + 0.18, -13.85, blanco); for (const x of [-5.1, 4.9]) b.flat.box(x, 6, -31.1, x + 0.2, 6.2, -20, blanco);
  const aguja = (x, z, r, y, h, c, seg = 8) => { const m = cyl(0.03, r, h, x, y + h / 2, z, c, seg); m.rotation.y = Math.PI / seg; return m; };
  b.tejuela.box(-2, 12.2, -19, 2, 14.4, -15, ama); b.flat.box(-2.25, 14.3, -19.25, 2.25, 14.55, -14.75, blanco); aguja(0, -17, 2.7, 14.5, 7.2, 0x8c3f34); b.flat.box(-0.06, 21, -17.06, 0.06, 23, -16.94, blanco); b.flat.box(-0.5, 22.2, -17.05, 0.5, 22.32, -16.95, blanco);
  for (const [x, z] of [[-3, -20], [3, -20], [-3, -14], [3, -14]]) aguja(x, z, 0.5, 12.2, 2, lila, 4);
  for (const z of [-14.94, -19.06]) { const r = new T.Mesh(new T.CircleGeometry(0.8, 20), new T.MeshBasicMaterial({ color: 0xffdf9a })); r.position.set(0, 13.3, z + (z > -16 ? 0.02 : -0.02)); if (z < -16) r.rotation.y = Math.PI; scene.add(r); }
  for (const x of [-1.6, 0, 1.6]) { b.flat.box(x - 0.5, 6.4, -14.02, x + 0.5, 8.2, -13.93, blanco); b.glow.box(x - 0.36, 6.55, -13.95, x + 0.36, 8.05, -13.9, 0xf6cf86); b.flat.box(x - 0.03, 6.55, -13.92, x + 0.03, 8.05, -13.88, blanco); b.flat.box(x - 0.36, 7.25, -13.92, x + 0.36, 7.31, -13.88, blanco); }
  const campana = new T.Group(), bm = new T.Mesh(new T.CylinderGeometry(0.22, 0.5, 0.75, 14), new T.MeshStandardMaterial({ color: 0xc89a3c, roughness: 0.35, metalness: 0.7 })); bm.position.y = -0.55; campana.add(bm); campana.position.set(0, 11.8, -17); scene.add(campana); moving.push(t => (campana.rotation.x = Math.sin(t * 1.4) * 0.16));
  b.flat.box(-0.08, 3.6, -30, 0.08, 5.4, -29.85, 0x6f4d30); b.flat.box(-0.5, 4.7, -30, 0.5, 4.86, -29.85, 0x6f4d30); for (const x of [-1, 0.9]) b.glow.box(x, 3.6, -29.9, x + 0.1, 3.95, -29.8, 0xffe0a0);

  // La minga: troncos, y el yugo que espera a los bueyes
  for (let x = -20.5; x < -13; x += 1.8) b.wood.box(x - 0.2, 2.5, -29.8, x + 0.2, 2.88, -21.2, 0x7a5c3c);
  const buey = (x, z) => { b.flat.box(x - 1.1, 3.2, z - 0.4, x + 1, 4.2, z + 0.4, 0x8a5a3a); b.flat.box(x + 0.9, 3.6, z - 0.25, x + 1.6, 4.3, z + 0.25, 0xa87448); b.flat.box(x + 1.1, 4.3, z - 0.55, x + 1.25, 4.4, z + 0.55, 0xf0e6cc); for (const [p, q] of [[-0.9, -0.3], [-0.9, 0.1], [0.6, -0.3], [0.6, 0.1]]) b.flat.box(x + p, 2.5, z + q, x + p + 0.22, 3.3, z + q + 0.22, 0x6b4429); };
  buey(-36, -23.4); buey(-36, -25.6);

  // Palafitos de adorno por la costa y al fondo del canal
  const casa = (x, z, w, d, y, h, frente, pilote, col = pick(VIVOS)) => {
    const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y: y + h + 0.3, eje: frente[0] === 'z' ? 'z' : 'x', color: pick(TEJAS) }, [eje, s] = frente; b.tejuela.box(c.x0, y, c.z0, c.x1, y + h + 0.05, c.z1, col); tejado(b, c, col, 0.35, 0.8);
    const len = eje === 'z' ? w : d, e = eje === 'z' ? (s > 0 ? c.z1 : c.z0) : s > 0 ? c.x1 : c.x0, put = (o, hw, y0, y1, t, k, kind = 'flat') => { const [p, q] = s > 0 ? [e, e + t] : [e - t, e]; eje === 'z' ? b[kind].box(x + o - hw, y0, p, x + o + hw, y1, q, k) : b[kind].box(p, y0, z + o - hw, q, y1, z + o + hw, k); };
    for (let f = 0; f < Math.max(1, Math.floor(h / 2.6)); f++) for (const o of [-len * 0.27, len * 0.27]) { const luz = rnd() < 0.45, yy = y + 0.9 + f * 2.6; put(o, 0.62, yy - 0.12, yy + 1.32, 0.07, blanco); put(o, 0.48, yy, yy + 1.2, 0.1, luz ? 0xffd58a : 0x33505c, luz ? 'glow' : 'flat'); }
    put(0, 0.45, y, y + 2, 0.09, pick([0x5d4a38, blanco, 0x2f4a59]));
    if (pilote) { put(0, len / 2 + 0.3, y - 0.25, y, 2, 0x8a7558, 'wood'); const X0 = c.x0 - (eje === 'x' && s < 0 ? 1.8 : 0), X1 = c.x1 + (eje === 'x' && s > 0 ? 1.8 : 0), Z1 = c.z1 + (eje === 'z' && s > 0 ? 1.8 : 0); for (let i = 0; i <= 3; i++) for (let k = 0; k <= 2; k++) { const px = X0 + (X1 - X0) * i / 3, pz = c.z0 + (Z1 - c.z0) * k / 2; b.wood.box(px - 0.12, -1, pz - 0.12, px + 0.12, y, pz + 0.12, 0x5d4a38); } }
  };
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) casa(s * (38.5 + i * 7.1), -31.5 - Math.sin(i * 0.7) * 3, 5.6 + rnd() * 1.2, 7, 2.6 + rnd() * 0.5, rnd() < 0.55 ? 5.2 : 2.9, ['z', 1], true);
  for (let i = 0; i < 24; i++) { const x = -150 + i * 12.6 + rnd() * 4; casa(x, 107 + rnd() * 3, 6.5, 7, 2.4, rnd() < 0.5 ? 5.2 : 2.9, ['z', -1], false); }
  for (let i = 0; i < 74; i++) { const x = -105 + rnd() * 210, z = -40 - Math.pow(rnd(), 1.5) * 62; if (Math.abs(x) < 9 && z > -48) continue; casa(x, z, 5 + rnd() * 2, 5 + rnd() * 2, Math.max(1, loma(x, z) - 0.6), 3 + Math.floor(rnd() * 2) * 2.6, ['z', 1], false); }

  // Bosque: cipreses y arrayanes en dos mallas repetidas, más los troncos
  const hoja = new T.MeshStandardMaterial({ roughness: 1, flatShading: true }), N = 430, pino = new T.InstancedMesh(new T.ConeGeometry(1.5, 6, 6), hoja, N), copa = new T.InstancedMesh(new T.IcosahedronGeometry(1.7, 0), hoja, N), tronco = new T.InstancedMesh(new T.CylinderGeometry(0.16, 0.24, 3, 5), new T.MeshStandardMaterial({ color: 0x5d4a38, roughness: 1 }), N * 2), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), C = new T.Color(); let ip = 0, ic = 0, it = 0;
  const arbol = (x, y, z, k, pinar) => { Q.setFromEuler(E.set(rnd() * 0.12, rnd() * 6, rnd() * 0.12)); const S = V(k * (0.85 + rnd() * 0.3), k, k * (0.85 + rnd() * 0.3)); C.set(pick(pinar ? [0x2f6b45, 0x3a7a4a, 0x28583f] : [0x5b9a48, 0x77ad4c, 0x4a8650])); const m = pinar ? pino : copa, i = pinar ? ip++ : ic++; m.setMatrixAt(i, M.compose(V(x, y + (pinar ? 4 : 3.4) * k, z), Q, S)); m.setColorAt(i, C); tronco.setMatrixAt(it++, M.compose(V(x, y + 1 * k, z), Q, V(k, k, k))); };
  for (const [x, z, y, k] of [[-31, -31, 4.5, 1], [31, -31.4, 5, 1.05], [21, -31.5, 5, 0.9], [-9.5, -31.4, 2.5, 1.1], [18, -31.6, 2.5, 1], [-23, -31.5, 2.5, 1], [8.8, -31.5, 2.5, 1.2]]) arbol(x, y, z, k, rnd() < 0.5);
  for (let i = 0; i < 760; i++) { const x = -190 + rnd() * 380, sur = rnd() < 0.3, z = sur ? 116 + rnd() * 50 : -41 - rnd() * 105, h = loma(x, z); if (h < 1.5 || (sur ? ip : ic) >= N - 8 || ip >= N - 8 || ic >= N - 8) continue; arbol(x, h - 0.4, z, 0.9 + rnd() * 0.9, rnd() < 0.55); }
  pino.count = ip; copa.count = ic; tronco.count = it; for (const m of [pino, copa, tronco]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }

  // Fogón: brasas, llamas, humo y curanto; humo también en las chimeneas
  const puff = T0(64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  for (let i = 0; i < 6; i++) { const a = i * 1.05; b.wood.box(Math.cos(a) * 0.45 - 0.1, 3.2, Math.sin(a) * 0.45 - 0.35, Math.cos(a) * 0.45 + 0.1, 3.38, Math.sin(a) * 0.45 + 0.35, 0x3a2a20); } b.glow.box(-0.5, 3.18, -0.5, 0.5, 3.3, 0.5, 0xff7a2a);
  const fuego = new T.MeshBasicMaterial({ color: 0xffa53a, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, fog: false }); for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.ConeGeometry(0.24, 0.95, 5), fuego); m.position.set(Math.cos(i * 1.3) * 0.26, 3.7, Math.sin(i * 1.3) * 0.26); scene.add(m); moving.push(t => { const k = 0.75 + 0.35 * Math.sin(t * 9 + i * 2.1) + 0.15 * Math.sin(t * 23 + i); m.scale.set(1, k, 1); m.position.y = 3.25 + 0.47 * k; }); } halo(0, 3.9, 0, 0xff8a3a, 5);
  const humo = (x, y, z, n, c, alto, op) => { for (let i = 0; i < n; i++) { const o = new T.Sprite(new T.SpriteMaterial({ map: puff, color: c, transparent: true, depthWrite: false })); scene.add(o); moving.push(t => { const k = (t * 0.07 + i / n) % 1; o.position.set(x + k * k * alto * 0.9 + Math.sin(i * 3 + t * 0.4) * k, y + k * alto, z - k * 2); o.scale.setScalar(0.8 + k * alto * 0.5); o.material.opacity = op * (1 - k) * Math.min(1, k * 7); }); } };
  humo(0, 6.9, 0, 7, 0xdfe3e2, 10, 0.42); humo(-26, 10.4, 0.5, 4, 0xe8ecec, 7, 0.34); humo(26, 7.4, 11.5, 4, 0xe8ecec, 7, 0.34);
  b.stone.box(-26.3, 9, 0.2, -25.7, 10.5, 0.8, 0x8d6a58); b.stone.box(25.7, 6, 11.2, 26.3, 7.5, 11.8, 0x8d6a58);

  // Lancha velera: vela, jarcia y ropa tendida entre las casas
  const cuerda = [], soga = (a, z, baja = 0) => { let u = a; for (let i = 1; i <= 8; i++) { const p = a.clone().lerp(z, i / 8); p.y -= Math.sin(i / 8 * Math.PI) * baja; cuerda.push(u, p); u = p; } };
  soga(V(26, 11, 25), V(26, 2, 19.6)); soga(V(26, 11, 25), V(24, 1.6, 26)); soga(V(26, 11, 25), V(28, 1.6, 26)); soga(V(26, 10.8, 25), V(26, 2, 29.4));
  cyl(0.08, 0.08, 4.6, 26, 3.4, 27.3, 0xa87a48, 6).rotation.x = Math.PI / 2; { const g = new T.PlaneGeometry(4.3, 6.4, 8, 8), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) + 2.15, y = P.getY(i) + 3.2, k = 1 - y / 6.4 * 0.75; P.setXYZ(i, x * k, y, Math.sin(x * k * 0.75) * 0.45); } g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xc8703a, roughness: 0.95, side: T.DoubleSide })); m.position.set(26, 3.7, 25.2); m.rotation.y = -Math.PI / 2; m.castShadow = true; scene.add(m); }
  const trapo = [], tela = []; const tender = (a, z, n) => { soga(a, z, 0.45); const d = V().subVectors(z, a).normalize().multiplyScalar(0.31); for (let i = 1; i < n; i++) { const k = i / n, p = a.clone().lerp(z, k); p.y -= Math.sin(k * Math.PI) * 0.45; trapo.push([p, d, 0.6 + rnd() * 0.5]); C.set(pick(VIVOS)); for (let q = 0; q < 6; q++) tela.push(C.r, C.g, C.b); } };
  tender(V(-30.8, 5.05, -5.2), V(-23.2, 5.05, -5.2), 9); tender(V(23.2, 5.05, 7), V(30.8, 5.05, 7), 9);
  const ropa = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(trapo.length * 18), 3)).setAttribute('color', new T.Float32BufferAttribute(tela, 3)), new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.95 })), RP = ropa.geometry.attributes.position; ropa.frustumCulled = false; scene.add(ropa);
  moving.push(t => { trapo.forEach(([p, d, h], i) => { const w = 0.12 + Math.sin(t * 2.2 + i * 0.9) * 0.16, v = [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]; for (let q = 0; q < 6; q++) RP.setXYZ(i * 6 + q, p.x + d.x * v[q][0], p.y - 0.02 - h * v[q][1], p.z + d.z * v[q][0] + w * v[q][1] * h); }); RP.needsUpdate = true; ropa.geometry.computeVertexNormals(); });
  // Banderines de fiesta desde el campanario: los colores del pueblo contra el gris
  const pico = [], tinta = []; const feston = (a, z, baja) => { soga(a, z, baja); const n = Math.round(a.distanceTo(z) / 0.85), d = V().subVectors(z, a).setY(0).normalize().multiplyScalar(0.22); for (let i = 1; i < n; i++) { const k = i / n, p = a.clone().lerp(z, k); p.y -= Math.sin(k * Math.PI) * baja; C.set(VIVOS[i % 7]); for (const q of [p.clone().sub(d), p.clone().add(d), p.clone().setY(p.y - 0.5)]) { pico.push(q.x, q.y, q.z); tinta.push(C.r, C.g, C.b); } } };
  feston(V(-3, 11.6, -14), V(-22.55, 8.1, -3.4), 2); feston(V(3, 11.6, -14), V(22.55, 8.1, -3.4), 2); feston(V(-1, 11.6, -14), V(-3, 7.6, -1), 1); feston(V(1, 11.6, -14), V(3, 7.6, -1), 1); feston(V(-22.55, 8.1, 4.4), V(3, 7.6, 1), 2); feston(V(22.55, 8.1, 4.4), V(9, 5.3, 20.5), 1.4);
  scene.add(new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pico, 3)).setAttribute('color', new T.Float32BufferAttribute(tinta, 3)), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })), new T.LineSegments(new T.BufferGeometry().setFromPoints(cuerda), new T.LineBasicMaterial({ color: 0x3a3430 })));

  // Pescante del muelle, redes, boyas, faroles
  b.wood.box(12.9, 2.5, 20.9, 13.3, 7.6, 21.3, 0x5d4a38); b.wood.box(12.9, 7.2, 20.95, 17.6, 7.5, 21.25, 0x5d4a38); soga(V(17.4, 7.2, 21.1), V(17.4, 4.6, 21.1)); b.wood.box(16.9, 3.8, 20.6, 17.9, 4.6, 21.6, 0x6c8a8f);
  for (let i = 0; i < 34; i++) { const s = pick([-1, 1]), a = [s * (19.2 + rnd() * 0.3), 2.3, -17 + rnd() * 35]; b.flat.box(a[0] - 0.16, a[1] - 0.55, a[2] - 0.16, a[0] + 0.16, a[1] - 0.2, a[2] + 0.16, pick([0xe9792b, 0xeeb02f, 0xd1432f])); }
  for (const [x, y, z, h] of [[-19.3, 2.5, -5.4, 2.6], [-19.3, 2.5, 9.5, 2.6], [19.3, 2.5, -9.5, 2.6], [19.3, 2.5, 5.4, 2.6], [-7.7, 2.5, -5.7, 2.4], [7.7, 2.5, 5.7, 2.4], [-7.5, 2.5, -12.4, 2.8], [7.5, 2.5, -12.4, 2.8], [2.3, 2.5, 18.3, 2.6], [13.7, 2.5, 26.7, 2.6], [-12.6, 1, 26, 2.6], [-10.5, 2.5, -21, 2.8], [19, 2.5, -21, 2.8]]) { lamp(x, y, z, 0xffcf80, h); halo(x, y + h - 0.2, z, 0xffb860, 3.4); }
  for (const s of [-1, 1]) for (const [y, z] of [[4.8, -10.5], [4.8, 0.5], [7.8, 0.5], [4.8, 11.5]]) { b.glow.box(s * 27 - 0.18, y, z - 0.18, s * 27 + 0.18, y + 0.3, z + 0.18, 0xffd58a); if (z === 0.5) halo(s * 27, y, z, 0xffb050, 3); }

  // Cisnes de cuello negro que derivan por el canal
  const lote = new b.flat.constructor(); lote.box(-0.5, -0.02, -0.28, 0.5, 0.38, 0.28, 0xf6f4ee); lote.box(0.43, 0.22, -0.07, 0.57, 0.98, 0.07, 0x1d1d1f); lote.box(0.44, 0.9, -0.08, 0.76, 1.06, 0.08, 0x1d1d1f); lote.box(0.75, 0.9, -0.06, 0.9, 1, 0.06, 0xd1432f); const cisne = lote.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), false); cisne.matrixAutoUpdate = true;
  for (let i = 0; i < 5; i++) { const g = cisne.clone(); scene.add(g); moving.push(t => { const a = t * 0.05 + i * 0.22, r = 46 + i * 1.6; g.position.set(Math.sin(a) * r * 0.9, 0.9 + Math.sin(t * 1.5 + i) * 0.04, 58 + Math.cos(a) * 14 + i); g.rotation.y = Math.atan2(Math.sin(a) * 14, Math.cos(a) * r * 0.9); }); }

  // Bancos de bruma que cruzan despacio, por fuera del combate cercano
  for (let i = 0; i < 9; i++) { const o = new T.Sprite(new T.SpriteMaterial({ map: puff, color: 0xd4dfdf, transparent: true, depthWrite: false, opacity: 0.3, fog: false })), z = i < 7 ? -46 - i * 9 : 48 + (i - 7) * 12, y = i < 7 ? 6 + i * 2.6 : 4 + i; o.scale.set(80, 13 + (i % 3) * 5, 1); scene.add(o); moving.push(t => o.position.set(((t * (0.7 + (i % 4) * 0.22) + i * 47) % 260) - 130, y, z)); }
  lluvia(scene, world, uT, rnd);
}

// Lluvia fina: cada gota conoce la altura de lo que tiene debajo, así que bajo techo no llueve. Todo se mueve en la tarjeta gráfica.
function lluvia(scene, world, uT, rnd, n = 2600) {
  const pos = new Float32Array(n * 6), dat = new Float32Array(n * 6), spl = new Float32Array(n * 3), sd = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = rnd() * 68 - 34, z = rnd() * 68 - 34; let y = 0.92; for (const s of world.solids) if (s.kind !== 'none' && s.y1 > y && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) y = s.y1; const f = rnd();
    for (const k of [0, 1]) { pos.set([x, y, z], i * 6 + k * 3); dat.set([k, f, 0.8 + (i % 7) * 0.06], i * 6 + k * 3); } spl.set([x, y + 0.03, z], i * 3); sd[i] = f; }
  const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3)).setAttribute('d', new T.BufferAttribute(dat, 3));
  const m = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: uT }, vertexShader: 'attribute vec3 d;uniform float t;varying float o;void main(){vec3 p=position;float h=24.-p.y,f=fract(d.y-t*d.z*.62*24./h);p.y+=f*h+d.x*.62;p.x+=f*h*.09+d.x*.055;vec4 q=viewMatrix*vec4(p,1.);o=(.1+.34*d.x)*smoothstep(.4,2.,-q.z)*smoothstep(42.,8.,-q.z);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float o;void main(){gl_FragColor=vec4(.9,.96,.98,o);}' }));
  const c = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(spl, 3)).setAttribute('s', new T.BufferAttribute(sd, 1)), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: uT }, vertexShader: 'attribute float s;uniform float t;varying float k;void main(){k=fract(s*7.+t*1.9);vec4 q=viewMatrix*vec4(position,1.);gl_PointSize=min(26.,(.3+k)*130./-q.z);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float k;void main(){vec2 p=gl_PointCoord*2.-1.;p.y*=2.4;float r=length(p),a=smoothstep(.62,.8,r)*smoothstep(1.,.84,r)*(1.-k)*.5;if(a<.02)discard;gl_FragColor=vec4(.93,.98,1.,a);}' }));
  m.frustumCulled = c.frustumCulled = false; scene.add(m, c);
}
