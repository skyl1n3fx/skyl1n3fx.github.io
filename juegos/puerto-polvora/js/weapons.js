// Datos de las armas y pruebas de impacto. Sin dependencias: lo usan el cliente, el anfitrión y los tests.
export const WEAPONS = [
  { name: 'Fusil', dmg: 19, head: 1.8, delay: 0.094, mag: 30, reload: 1.7, spread: 0.014, ads: 0.003, pellets: 1, auto: true, fov: 55, kick: 0.012, near: 28, far: 60, min: 0.55 },
  { name: 'Escopeta', dmg: 15, head: 1.2, delay: 0.85, mag: 6, reload: 2.1, spread: 0.058, ads: 0.044, pellets: 9, auto: false, fov: 62, kick: 0.05, near: 6, far: 20, min: 0.15 },
  { name: 'Francotirador', dmg: 85, head: 2, delay: 1.25, mag: 5, reload: 2.5, spread: 0.06, ads: 0, pellets: 1, auto: false, fov: 20, kick: 0.06, near: 200, far: 201, min: 1 },
  { name: 'Lanzacohetes', dmg: 100, head: 1, delay: 1, mag: 1, reload: 1.3, spread: 0, ads: 0, pellets: 1, auto: false, fov: 60, kick: 0.05, near: 200, far: 201, min: 1, rocket: true },
  // mob: con qué soltura se corre con ella en la mano. Las reglas propias del arpón (bolt) y el corvo (melee) están en arsenal.js
  { name: 'Revólver', dmg: 38, head: 2.2, delay: 0.4, mag: 6, reload: 1.9, spread: 0.03, ads: 0.002, pellets: 1, auto: false, fov: 50, kick: 0.036, near: 24, far: 48, min: 0.6 },
  { name: 'Subfusil', dmg: 14, head: 1.4, delay: 0.06, mag: 32, reload: 1.5, spread: 0.026, ads: 0.014, pellets: 1, auto: true, fov: 64, kick: 0.008, near: 9, far: 24, min: 0.35, mob: 1.08 },
  { name: 'Arpón', dmg: 90, head: 1.4, delay: 1.15, mag: 1, reload: 1.25, spread: 0, ads: 0, pellets: 1, auto: false, fov: 50, kick: 0.03, near: 200, far: 201, min: 1, bolt: true },
  { name: 'Corvo', dmg: 55, head: 1, delay: 0.5, mag: 1, reload: 1, spread: 0, ads: 0, pellets: 1, auto: false, fov: 78, kick: 0, near: 200, far: 201, min: 1, melee: true, reach: 2.4, mob: 1.14 },
];
export const ROCKET_SPEED = 36, SPLASH = 4.6, MAX_ROCKETS = 6;
export const BODY_R = 0.44, HEAD_R = 0.27;
export const heightOf = slide => (slide ? 1.1 : 1.8);

export function falloff(w, dist) {
  const k = Math.min(1, Math.max(0, (dist - w.near) / (w.far - w.near)));
  return 1 - k * (1 - w.min);
}

// Distancia de un punto al segmento a-b
export function toSegment(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = dx * dx + dy * dy + dz * dz;
  const k = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / l)) : 0;
  return Math.hypot(a.x + dx * k - p.x, a.y + dy * k - p.y, a.z + dz * k - p.z);
}

export const dirOf = (yaw, pitch) => {
  const c = Math.cos(pitch);
  return { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c };
};

// Escopeta: uno al centro y ocho en dos coronas, con un poco de juego. Así el daño depende de apuntar y de la distancia, no de la suerte
export const pelletDir = (d, amount, i, rnd = Math.random) => {
  const a = i * 2.3999 + rnd() * 0.5, r = !i ? 0 : (i % 2 ? 0.45 : 0.9) + (rnd() - 0.5) * 0.15;
  return offset(d, a, r * amount);
};

export function spreadDir(d, amount, rnd = Math.random) {
  return amount ? offset(d, rnd() * Math.PI * 2, Math.sqrt(rnd()) * amount) : d;
}

function offset(d, a, r) {
  // Base perpendicular a la dirección de tiro
  const h = Math.hypot(d.x, d.z) || 1e-6, rx = -d.z / h, rz = d.x / h;
  const ux = -rz * d.y, uy = rz * d.x - rx * d.z, uz = rx * d.y;
  const c = Math.cos(a) * r, s = Math.sin(a) * r;
  const o = { x: d.x + rx * c + ux * s, y: d.y + uy * s, z: d.z + rz * c + uz * s };
  const l = Math.hypot(o.x, o.y, o.z);
  return { x: o.x / l, y: o.y / l, z: o.z / l };
}

// Rayo contra un jugador (p.x, p.y, p.z = pies). Devuelve { t, head } o null.
export function rayPlayer(o, d, p, slide, maxT) {
  const h = heightOf(slide), headY = p.y + h - 0.2;
  let best = null;
  {
    const ox = o.x - p.x, oy = o.y - headY, oz = o.z - p.z;
    const b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - HEAD_R * HEAD_R;
    const q = b * b - c;
    if (q >= 0) { const t = -b - Math.sqrt(q); if (t > 0 && t < maxT) best = { t, head: true }; }
  }
  const ox = o.x - p.x, oz = o.z - p.z;
  const a = d.x * d.x + d.z * d.z;
  if (a > 1e-9) {
    const b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - BODY_R * BODY_R, q = b * b - a * c;
    if (q >= 0) {
      const t = (-b - Math.sqrt(q)) / a, y = o.y + d.y * t;
      if (t > 0 && t < maxT && y >= p.y && y <= p.y + h - 0.38 && (!best || t < best.t)) best = { t, head: false };
    }
  }
  return best;
}

// Daño de explosión sobre un jugador, o 0. `world` tapa la onda expansiva.
export function splashDamage(world, at, p, slide) {
  const cy = p.y + heightOf(slide) / 2;
  const dx = p.x - at.x, dy = cy - at.y, dz = p.z - at.z, dist = Math.hypot(dx, dy, dz);
  if (dist > SPLASH) return 0;
  if (dist > 0.8) {
    const hit = world.raycast(at, { x: dx / dist, y: dy / dist, z: dz / dist }, dist - 0.3);
    if (hit) return 0;
  }
  return Math.round(WEAPONS[3].dmg * Math.min(1, 1.25 - dist / SPLASH));
}
