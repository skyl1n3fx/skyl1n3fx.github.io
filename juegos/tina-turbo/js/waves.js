// Altura del agua. La misma tabla alimenta la física (JS) y el shader (GLSL generado aquí),
// así que la tina flota exactamente sobre la ola que se ve.
export const WAVES = [ // kx, kz, omega, amplitud
  [0.21, 0.17, 1.35, 0.46],
  [-0.33, 0.36, 1.9, 0.30],
  [0.62, -0.44, 2.7, 0.16],
  [0.35, 1.02, 3.4, 0.10],
];
const TAU = Math.PI * 2;
export const BIG = { max: 4, speed: 44, life: 4.6, amp: 3.1, sigma: 4.6 };

export const phases = (t, out = []) => { for (let i = 0; i < 4; i++) out[i] = (WAVES[i][2] * t) % TAU; return out; };

// Oleaje de fondo, sin escalar por la bravura del tramo
export function swell(x, z, t) {
  let h = 0;
  for (let i = 0; i < 4; i++) { const w = WAVES[i]; h += w[3] * Math.sin(w[0] * x + w[1] * z - (w[2] * t) % TAU); }
  return h;
}

// Ola gigante: viaja por el recorrido desde s0. Devuelve posición y altura actuales, o null si ya rompió.
export function bigState(w, t, len) {
  const age = t - w.t0; if (age < 0 || age > BIG.life) return null;
  return { s: (w.s0 + BIG.speed * age) % len, a: BIG.amp * Math.min(1, age * 2.5, (BIG.life - age) * 1.6) };
}
export function bigHeight(s, bigs, t, len) {
  let h = 0;
  for (const w of bigs) {
    const b = bigState(w, t, len); if (!b) continue;
    let d = Math.abs(s - b.s); if (d > len / 2) d = len - d;
    h += b.a * Math.exp(-(d * d) / (2 * BIG.sigma * BIG.sigma));
  }
  return h;
}

const f = n => { const s = String(n); return /[.e]/.test(s) ? s : s + '.0'; };
export const GLSL = len => `
uniform vec4 uPh; uniform vec2 uBig[${BIG.max}];
float swell(vec2 p){ return ${WAVES.map((w, i) => `${f(w[3])}*sin(${f(w[0])}*p.x+${f(w[1])}*p.y-uPh[${i}])`).join('+')}; }
vec2 swellGrad(vec2 p){ return ${WAVES.map((w, i) => `vec2(${f(w[0])},${f(w[1])})*${f(w[3])}*cos(${f(w[0])}*p.x+${f(w[1])}*p.y-uPh[${i}])`).join('+')}; }
float bigH(float s){ float h=0.0; for(int i=0;i<${BIG.max};i++){ float d=abs(s-uBig[i].x); d=min(d,${f(len)}-d); h+=uBig[i].y*exp(-d*d/${f(2 * BIG.sigma * BIG.sigma)}); } return h; }
`;
