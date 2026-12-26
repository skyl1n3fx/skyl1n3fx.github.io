// Sonido sintetizado: patitas, mordiscos, ácido, pisotones y un vals de merienda con cuerdas pellizcadas y silbido.
let ac, out, fx, mus, nz, legs; const last = {};
export const vol = { fx: 0.8, mus: 0.45 };
export function start() {
  if (ac) { if (ac.state === 'suspended' && !off) ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); out = ac.createDynamicsCompressor(); out.threshold.value = -15; out.connect(ac.destination); fx = gain(0); fx.connect(out); mus = gain(0); mus.connect(out); apply();
  nz = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const b = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate), q = b.getChannelData(0); for (let k = 0; k < 230; k++) { const at = Math.floor(Math.random() * (q.length - 500)), v = 0.2 + Math.random() * 0.8; for (let i = 0; i < 260; i++) q[at + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / 38); } // patitas
  const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = flt('bandpass', 3400, 0.7); legs = gain(0); s.connect(f).connect(legs).connect(fx); s.start(); setInterval(seq, 70);
}
let off = false; export const hush = on => { off = on; if (ac) on ? ac.suspend() : ac.resume(); };
export function apply() { if (!ac) return; fx.gain.value = vol.fx; mus.gain.value = vol.mus * 0.55; }
export const march = v => { if (ac) legs.gain.setTargetAtTime(Math.min(0.16, v), ac.currentTime, 0.25); };
const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; }, flt = (t, f, q = 1) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; };
let dst = null, bus = null; const to = () => dst || fx;
function tone(f, t, d, v, type = 'sine', f2 = f, a = 0.004, o2 = to()) { const o = ac.createOscillator(), g = gain(0); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0005, t + d); o.connect(g).connect(o2); o.start(t); o.stop(t + d + 0.03); return o; }
function hiss(t, d, v, type, f, q = 1, f2 = f, o2 = to(), a = 0.002) { const s = ac.createBufferSource(); s.buffer = nz; s.loop = true; const b = flt(type, f, q), g = gain(0); b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(b).connect(g).connect(o2); s.start(t, Math.random()); s.stop(t + d + 0.05); }
const crunch = (t, v, n = 3) => { for (let i = 0; i < n; i++) hiss(t + i * 0.045, 0.05, v * (0.6 + Math.random() * 0.5), 'bandpass', 1400 + Math.random() * 1600, 1.2); };
const S = {
  tomar: (t, x) => { tone(300 + x * 40, t, 0.09, 0.2, 'triangle', 460 + x * 40); hiss(t, 0.04, 0.1, 'highpass', 3000); }, sumar: (t, x) => tone([392, 440, 523, 587, 659, 784, 880][Math.min(6, x)], t, 0.14, 0.2, 'triangle'),
  enviar: (t, x) => { for (let i = 0; i < 7; i++) hiss(t + i * 0.028, 0.03, 0.2, 'bandpass', 1800 + i * 260, 3); tone(330, t, 0.16, 0.18, 'triangle', 660); }, nada: t => { tone(190, t, 0.12, 0.2, 'triangle', 130); }, boton: t => { tone(520, t, 0.05, 0.14, 'triangle', 780); hiss(t, 0.02, 0.08, 'highpass', 4000); },
  captura: t => { [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.06, 0.24, 0.2, 'triangle')); tone(130, t, 0.18, 0.4, 'sine', 60); crunch(t, 0.25); }, perdida: t => { tone(330, t, 0.2, 0.2, 'triangle', 220); tone(247, t + 0.14, 0.34, 0.22, 'triangle', 147); }, cae: t => { tone(200, t, 0.12, 0.2, 'sine', 90); crunch(t, 0.12, 2); },
  morder: (t, x) => { crunch(t, 0.4, 5); [659, 784, 988, 1175].forEach((f, i) => tone(f, t + 0.1 + i * 0.055, 0.2, 0.15, 'triangle')); }, comida: t => { tone(880, t, 0.1, 0.1, 'sine', 300); tone(120, t + 0.32, 0.12, 0.25, 'sine', 60); }, pelea: t => { hiss(t, 0.05, 0.16, 'bandpass', 900 + Math.random() * 2400, 2.5); tone(260 + Math.random() * 200, t, 0.04, 0.06, 'square'); },
  acido: t => { tone(700, t, 0.1, 0.13, 'sine', 1300); hiss(t + 0.4, 0.4, 0.16, 'highpass', 3800, 0.8, 1500); }, tipo: t => { crunch(t, 0.25, 6); tone(262, t, 0.3, 0.2, 'triangle', 523); }, cubo: t => tone(1500 + Math.random() * 1500, t, 0.09, 0.09, 'triangle'), azucar: t => { for (let i = 0; i < 9; i++) tone([1047, 1319, 1568, 2093][i % 4] * (i > 4 ? 2 : 1), t + i * 0.06, 0.25, 0.07, 'sine'); },
  arana: t => { tone(90, t, 0.3, 0.5, 'sine', 40); for (let i = 0; i < 5; i++) tone(180 - i * 12, t + i * 0.07, 0.08, 0.16, 'sawtooth', 120); }, baja: t => tone(1400, t, 0.9, 0.12, 'sine', 240), sombra: t => { tone(1100, t, 2.1, 0.16, 'sine', 170); tone(55, t, 2.1, 0.3, 'sine', 75); }, pisoton: t => { tone(105, t, 0.9, 0.95, 'sine', 26); hiss(t, 0.5, 0.75, 'lowpass', 700, 0.7, 90); hiss(t, 0.09, 0.5, 'highpass', 1200); crunch(t + 0.1, 0.35, 8); },
  tic: t => { tone(980, t, 0.05, 0.14, 'triangle'); }, tres: t => { tone(523, t, 0.16, 0.25, 'triangle'); hiss(t, 0.03, 0.15, 'bandpass', 2400, 2); }, ya: t => { [523, 659, 784, 1047].forEach(f => tone(f, t, 0.6, 0.13, 'triangle')); hiss(t, 0.4, 0.2, 'bandpass', 900, 0.7, 4200); }, prisa: t => [784, 784, 1047].forEach((f, i) => tone(f, t + i * 0.13, 0.2, 0.2, 'triangle')), emote: t => { tone(700, t, 0.07, 0.13, 'sine', 980); tone(980, t + 0.08, 0.1, 0.13, 'sine', 760); },
  gana: t => [523, 659, 784, 1047, 880, 1047, 1319, 1568].forEach((f, i) => { tone(f, t + i * 0.12, 0.4, 0.2, 'triangle'); tone(f / 2, t + i * 0.12, 0.3, 0.1, 'triangle'); }), pierde: t => [440, 392, 349, 294].forEach((f, i) => tone(f, t + i * 0.26, i > 2 ? 0.9 : 0.3, 0.18, 'triangle', i > 2 ? 270 : f)),
};
// v: fuerza 0..1, pan: -1..1, x: dato propio de cada sonido
export function sfx(k, v = 1, pan = 0, x = 0) { if (!ac || ac.state !== 'running' || v < 0.05) return; const t = ac.currentTime; if (t - (last[k] ?? -9) < ({ pelea: 0.05, cubo: 0.04, acido: 0.09, sumar: 0 }[k] ?? 0.06)) return; last[k] = t; const g = gain(Math.min(1, v)), p = ac.createStereoPanner ? ac.createStereoPanner() : gain(1); if (p.pan) p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); g.connect(p).connect(fx); dst = g; S[k]?.(t, x); dst = null; setTimeout(() => p.disconnect(), 3500); }

// Vals: 16 compases de tres por cuatro en sol. Bajo pellizcado, dos golpes de cuerda y melodía silbada
const CH = 'G Em C D G Em Am D C G Am Em C G D G'.split(' '), R = { G: [43, 59, 62, 67], Em: [40, 59, 64, 67], C: [48, 60, 64, 67], D: [50, 57, 62, 66], Am: [45, 60, 64, 69] };
const ME = '74 . 79 78 79 .|76 . . 71 . .|72 . 76 74 72 .|69 . . . . .|74 . 79 78 79 .|83 . . 79 . .|76 . 81 79 76 .|78 . . 74 . .|84 . 83 81 79 .|83 . . 79 . .|81 . 79 78 76 .|79 . . 71 . .|76 . 72 76 79 .|83 . 79 . 74 .|81 . 79 78 76 78|79 . . . . .'.split('|').map(b => b.split(' ').map(n => +n || 0));
let st = 0, nt = 0, mode = 0; export const music = m => { mode = m; }; const hz = n => 440 * 2 ** ((n - 69) / 12);
const pluck = (n, t, v, d = 0.5) => { tone(hz(n), t, d, v, 'triangle', hz(n), 0.003, mus); tone(hz(n + 12), t, d * 0.35, v * 0.35, 'sine', hz(n + 12), 0.002, mus); };
function seq() {
  if (ac.state !== 'running') return; if (nt < ac.currentTime) nt = ac.currentTime + 0.05;
  while (nt < ac.currentTime + 0.3) {
    const e = 60 / [148, 172, 206][mode] / 2, i = st % 6, bar = Math.floor(st / 6) % 32, b = bar % 16, c = R[CH[b]], t = nt, two = bar > 15; if (i === 0) { pluck(c[0], t, 0.42, 0.7); if (mode) tone(82, t, 0.12, 0.35, 'sine', 45, 0.003, mus); }
    if (i === 2 || i === 4) { c.slice(1).forEach((n, j) => pluck(n, t + j * 0.012, 0.085, 0.22)); if (mode) hiss(t, 0.045, i === 4 ? 0.07 : 0.045, 'highpass', 6000, 1, 6000, mus); } if (mode === 2 && i % 2) hiss(t, 0.03, 0.05, 'highpass', 7500, 1, 7500, mus);
    const n = ME[b][i]; if (n) { const o = tone(hz(n + (two ? 12 : 0)), t, i ? e * 1.9 : e * 3.4, two ? 0.1 : 0.15, two ? 'sine' : 'triangle', undefined, 0.03, mus); if (two) { const l = ac.createOscillator(), g = gain(9); l.frequency.value = 5.6; l.connect(g).connect(o.frequency); l.start(t + 0.1); l.stop(t + e * 4); } else pluck(n - 12, t, 0.07, 0.4); }
    if (!mode && i === 0 && b % 5 === 3) for (let j = 0; j < 4; j++) tone(2600 + Math.random() * 900, t + 0.1 + j * 0.09, 0.07, 0.014, 'sine', 3400, 0.01, mus); // pájaros
    st++; nt += e;
  }
}
