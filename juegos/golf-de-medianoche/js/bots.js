// Bots: prueban golpes en la misma física, eligen el que más acerca al hoyo por la ruta y luego les tiembla el pulso.
import { newBall, step, shoot, HZ } from './physics.js';
export const BOT_NAMES = ['Doña Cripta', 'Fósil Félix', 'Tía Ánfora', 'Conde Ámbar', 'Lady Trilobita', 'Don Pergamino', 'Sor Vitrina', 'Capitán Moho', 'Abuela Cuarzo', 'Barón Polilla', 'Señor Bronce', 'Niña Eclipse'];
const gauss = rnd => (rnd() + rnd() + rnd() + rnd() - 2) * 0.87;
export const newBrain = (rnd, skill = 0.1 + rnd() * 0.75) => ({ skill, plan: null, item: 0, nap: 0 });
const T = newBall([0, 0, 0]), aim = [0, 0, 0];

// Una vuelta de pensar: evalúa un golpe candidato. Devuelve {a, p} cuando toca golpear.
export function think(ai, c, b, k, rnd, fog) {
  if (!ai.plan) {
    c.left(b.x, b.y, b.z, aim); const base = Math.atan2(aim[0] - b.x, aim[2] - b.z), far = Math.hypot(aim[0] - b.x, aim[2] - b.z);
    ai.plan = { at: k + Math.round(HZ * (1.5 + rnd() * 2.4 + (1 - ai.skill) * 1.4)), base, far, n: 0, best: 1e9, a: base, p: Math.min(1, 0.25 + far * 0.07), here: c.left(b.x, b.y, b.z) };
  }
  const P = ai.plan;
  if (k >= P.at) { ai.plan = null; const f = fog ? 3 : 1, s = (1 - ai.skill) * 0.075 + 0.006; return { a: P.a + gauss(rnd) * s * f, p: Math.max(0.04, Math.min(1, P.p * (1 + gauss(rnd) * (0.03 + (1 - ai.skill) * 0.16) * f))) }; }
  if (P.n++ > 26 + ai.skill * 46) return null;
  // Al principio busca ancho; luego afina alrededor de lo mejor que encontró
  const local = P.n > 24 && P.best < 1e8, a = local ? P.a + gauss(rnd) * 0.05 : P.base + (P.n < 4 ? (P.n - 2) * 0.03 : gauss(rnd) * (P.n % 3 ? 0.35 : 1.1)), p = Math.max(0.05, Math.min(1, local ? P.p + gauss(rnd) * 0.1 : P.n < 4 ? 0.2 + P.far * 0.09 : 0.12 + rnd() * 0.88));
  Object.assign(T, b); T.ev = 0; const f0 = T.fell; shoot(T, a, p); let n = 0; const max = HZ * 7;
  while (n < max && !T.rest && !T.holed && T.fell === f0) { step(T, c, P.at + n); n++; }
  const v = T.holed ? -1 + p * 0.1 : T.fell > f0 ? P.here + 4 : c.left(T.x, T.y, T.z) + 0.4; if (v < P.best) { P.best = v; P.a = a; P.p = p; }
  return null;
}
