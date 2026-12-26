// Sonido sintetizado: papel (ruido filtrado), madera, koto de cuerda pulsada y campanillas. Nada grabado.
let ac = null, out, fxOut, musOut, noise, vol = 0.8, mus = 0.45, next = 0, beat = 0, timer = 0, tense = 0;
export function wake() {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // el navegador no deja sonar antes del primer toque
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ac.destination); fxOut = ac.createGain(); musOut = ac.createGain(); fxOut.connect(out);
    // Sala pequeña de madera: una reverberación corta
    const len = ac.sampleRate * 1.1 | 0, ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 4; } const rv = ac.createConvolver(), wet = ac.createGain(); rv.buffer = ir; wet.gain.value = 0.22; musOut.connect(out); musOut.connect(rv); fxOut.connect(rv); rv.connect(wet).connect(out);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; volume(vol, mus); timer = setInterval(sequence, 60); }
  if (ac.state === 'suspended') ac.resume();
}
export function volume(v, m) { vol = v; mus = m; if (ac) { fxOut.gain.setTargetAtTime(v * v, ac.currentTime, 0.03); musOut.gain.setTargetAtTime(m * m * 0.8, ac.currentTime, 0.05); } }
export const urgency = t => { tense = t; };
export function sleep(on) { if (!ac) return; on ? ac.suspend() : ac.resume(); }
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function hiss(to, t, d, f0, f1, q, g, type = 'bandpass', a = 0.006) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(e, t, a, g, d); s.connect(f).connect(e).connect(to); s.start(t, Math.random()); s.stop(t + d + a + 0.05); }
function tone(to, t, d, f0, f1, g, type = 'sine', a = 0.004) { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); env(e, t, a, g, d); o.connect(e).connect(to); o.start(t); o.stop(t + d + a + 0.05); }
// Cuerda pulsada (Karplus-Strong) calculada una vez por nota
const str = new Map(); function pluck(to, t, f, g) { let b = str.get(f); if (!b) { const sr = ac.sampleRate, n = Math.round(sr / f), len = sr * 1.6 | 0; b = ac.createBuffer(1, len, sr); const d = b.getChannelData(0); let lp = 0; for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.55; d[i] = lp; } for (let i = n; i < len; i++) d[i] = (d[i - n] + d[i - n + 1]) * 0.4975; str.set(f, b); } const s = ac.createBufferSource(), e = ac.createGain(); s.buffer = b; e.gain.value = g; s.connect(e).connect(to); s.start(t); }
const crackle = (d, t, n, sp, g) => { for (let i = 0; i < n; i++) hiss(d, t + Math.random() * sp, 0.018 + Math.random() * 0.03, 2600 + Math.random() * 4200, 1800, 2.2, g * (0.4 + Math.random() * 0.6)); };
const S = {
  toma(d, t) { hiss(d, t, 0.07, 2400, 5200, 1, 0.16); }, suelta(d, t) { hiss(d, t, 0.09, 3400, 1200, 1, 0.2); tone(d, t + 0.01, 0.07, 210, 120, 0.22); },
  ui(d, t) { tone(d, t, 0.05, 620, 480, 0.12, 'triangle'); hiss(d, t, 0.03, 3000, 2000, 1, 0.1); }, no(d, t) { tone(d, t, 0.1, 190, 140, 0.2, 'triangle'); tone(d, t + 0.09, 0.12, 150, 110, 0.18, 'triangle'); },
  sello(d, t) { tone(d, t, 0.13, 170, 62, 0.75); hiss(d, t, 0.06, 900, 300, 0.8, 0.4); crackle(d, t + 0.02, 4, 0.06, 0.12); }, listo(d, t) { tone(d, t, 0.09, 140, 80, 0.25); },
  desliza(d, t) { hiss(d, t, 0.26, 900, 4200, 0.8, 0.2, 'bandpass', 0.08); }, abre(d, t, n = 3) { crackle(d, t, 9 + n * 2, 0.34, 0.24); hiss(d, t + 0.2, 0.12, 1800, 500, 0.8, 0.22); tone(d, t + 0.3, 0.1, 240 - n * 16, 100, 0.2 + n * 0.03); },
  salta(d, t) { hiss(d, t, 0.14, 700, 2600, 0.9, 0.14, 'bandpass', 0.03); }, posa(d, t) { tone(d, t, 0.07, 190, 95, 0.26); hiss(d, t, 0.03, 1500, 700, 1, 0.12); }, pesa(d, t) { tone(d, t, 0.24, 105, 38, 0.8); hiss(d, t, 0.14, 420, 120, 0.7, 0.45, 'lowpass'); },
  ataca(d, t) { hiss(d, t + 0.14, 0.13, 1400, 5400, 1.2, 0.22, 'bandpass', 0.05); }, golpe(d, t, n = 1) { hiss(d, t, 0.07, 3800, 700, 0.7, 0.5); tone(d, t, 0.11, 300 - n * 34, 74, 0.42 + n * 0.08, 'triangle'); crackle(d, t + 0.01, 5, 0.08, 0.2); },
  choca(d, t) { tone(d, t, 0.32, 125, 36, 1); hiss(d, t, 0.2, 2600, 220, 0.6, 0.75); crackle(d, t + 0.02, 14, 0.2, 0.3); tone(d, t, 0.1, 480, 190, 0.3, 'square'); }, arruga(d, t) { crackle(d, t, 20, 0.3, 0.26); hiss(d, t, 0.24, 2200, 900, 0.7, 0.16); }, topa(d, t) { tone(d, t, 0.1, 170, 82, 0.4); hiss(d, t, 0.05, 900, 400, 1, 0.24); },
  coraza(d, t) { tone(d, t, 0.18, 560, 520, 0.2, 'triangle'); tone(d, t, 0.1, 1130, 1090, 0.1); }, trampa(d, t) { crackle(d, t, 10, 0.12, 0.35); tone(d, t, 0.2, 90, 320, 0.4, 'triangle'); hiss(d, t + 0.05, 0.2, 600, 5200, 1, 0.3); }, cambia(d, t) { for (let i = 0; i < 4; i++) pluck(d, t + i * 0.055, [440, 494, 587, 659][i], 0.3); },
  viento(d, t) { hiss(d, t, 0.6, 380, 1500, 1.1, 0.42, 'bandpass', 0.16); hiss(d, t + 0.1, 0.5, 2000, 5200, 1, 0.12, 'bandpass', 0.14); }, gota(d, t) { tone(d, t, 0.12, 900, 1700, 0.24); tone(d, t + 0.14, 0.14, 700, 1500, 0.2); }, tijera(d, t) { for (const q of [0.16, 0.34, 0.5]) { hiss(d, t + q, 0.05, 5200, 7800, 3, 0.4); tone(d, t + q + 0.02, 0.06, 2400, 1900, 0.06, 'square'); } }, telon(d, t) { hiss(d, t, 0.5, 300, 900, 0.7, 0.5, 'lowpass', 0.1); tone(d, t + 0.3, 0.2, 100, 50, 0.4); },
  crece(d, t) { pluck(d, t, 587, 0.22); pluck(d, t + 0.07, 784, 0.2); }, renace(d, t) { [440, 587, 659, 880, 1175].forEach((f, i) => pluck(d, t + i * 0.06, f, 0.3)); },
  punto(d, t, n = 1, i = 0) { const sc = [587, 659, 784, 880, 988, 1175, 1319]; for (let k = 0; k < Math.min(4, n); k++) { const f = sc[Math.min(6, i + k)]; tone(d, t + k * 0.07, 0.55, f, f * 0.998, 0.22); tone(d, t + k * 0.07, 0.25, f * 2.76, f * 2.75, 0.06); } },
  reloj(d, t) { tone(d, t, 0.045, 1250, 820, 0.22, 'triangle'); hiss(d, t, 0.02, 2400, 1600, 2, 0.16); }, ronda(d, t) { tone(d, t, 0.5, 210, 200, 0.16, 'triangle'); hiss(d, t, 0.2, 1200, 4200, 0.8, 0.13, 'bandpass', 0.09); },
  carta(d, t) { hiss(d, t, 0.08, 1800, 4600, 1, 0.13, 'bandpass', 0.02); }, emo(d, t) { tone(d, t, 0.07, 520, 780, 0.15); tone(d, t + 0.08, 0.09, 780, 700, 0.13); }, llega(d, t) { [392, 587, 784].forEach((f, i) => pluck(d, t + i * 0.09, f, 0.4)); },
  gana(d, t) { [392, 440, 587, 659, 784, 880, 1175, 1319].forEach((f, i) => { pluck(d, t + i * 0.1, f, 0.5); tone(d, t + i * 0.1, 0.6, f, f, 0.06); }); tone(d, t, 0.5, 98, 60, 0.6); }, pierde(d, t) { [587, 523, 440, 392, 294].forEach((f, i) => pluck(d, t + i * 0.18, f, 0.45)); },
};
const last = {};
// at: casilla de 0 a 4 para repartir el sonido entre los dos altavoces
export function play(name, x, a, b) { if (!ac || ac.state !== 'running' || vol <= 0 || !S[name]) return; const t = ac.currentTime; if (t - (last[name] ?? -1) < 0.028) return; last[name] = t; let to = fxOut; if (typeof x === 'number' && name !== 'punto') { const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.6, Math.min(0.6, (x - 2) * 0.28)); p.connect(fxOut); to = p; S[name](to, t, a, b); } else S[name](to, t, x, a); }
// Koto tranquilo en escala miyako; con prisa entra un pulso de madera
const SC = [294, 311, 392, 440, 466, 587, 622, 784, 880], LOW = [98, 147, 110, 147]; let mel = 4;
function sequence() {
  if (!ac || ac.state !== 'running' || mus <= 0) { if (ac) next = ac.currentTime + 0.1; return; } if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.2) { const st = beat % 32, bar = Math.floor(beat / 8) % 4, h = Math.random() * 0.018;
    if (st % 8 === 0) pluck(musOut, next, LOW[bar], 0.5); if (st % 8 === 4 && Math.random() < 0.6) pluck(musOut, next + h, LOW[bar] * 1.5, 0.22);
    if (Math.random() < [0.72, 0.1, 0.42, 0.24][st % 4]) { mel = Math.max(0, Math.min(8, mel + Math.round((Math.random() - 0.5) * 4))); pluck(musOut, next + h, SC[mel], 0.3 + Math.random() * 0.12); if (st % 16 === 14) for (let i = 1; i < 4; i++) pluck(musOut, next + i * 0.05, SC[Math.max(0, mel - i)], 0.14); }
    if (tense && st % 2 === 0) { tone(musOut, next, 0.05, st % 8 === 0 ? 420 : 640, 300, 0.34, 'triangle'); } if (st === 0) tone(musOut, next, 0.9, 73, 71, 0.24); next += tense ? 0.2 : 0.25; beat++; } }
