// Todo el sonido se sintetiza; no hay archivos de audio.
import { newSounds } from './arsenal-sonidos.js';
let ac = null, out, noise, vol = 0.6, sea, echo, band, mus = 0.5, mood = 'menu', beat = 0, nextAt = 0;
export function unlock() {
  if (ac) { ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); setInterval(waltz, 200); const comp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = vol; out.connect(comp).connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  sea = ac.createBufferSource(); sea.buffer = noise; sea.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = ac.createGain(); g.gain.value = 0.035; const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 0.11; lg.gain.value = 0.02; l.connect(lg).connect(g.gain); l.start(); sea.connect(f).connect(g).connect(out); sea.start();
  // Eco del cerro para disparos y explosiones
  const ir = ac.createBuffer(2, ac.sampleRate * 1.3, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < q.length; i++) { const t = i / ac.sampleRate; lp += ((Math.random() * 2 - 1) - lp) * 0.28; q[i] = lp * (Math.exp(-t * 6) + (t > 0.19 ? 0.35 * Math.exp(-(t - 0.19) * 7) : 0)); } }
  echo = ac.createGain(); echo.gain.value = 0.34; const cv = ac.createConvolver(); cv.buffer = ir; echo.connect(cv).connect(out);
  band = ac.createGain(); band.gain.value = mus * 0.5; const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2400; band.connect(soft).connect(out);
}
export function setMusic(v) { mus = v; if (band) band.gain.setTargetAtTime(v * 0.5, ac.currentTime, 0.1); }
export function setMood(m) { mood = m; } // 'menu', 'pelea', 'final' (últimos segundos) o 'nada'

// Vals porteño en re menor: bajo, dos rasgueos y, en el menú y al final, un acordeón
const CH = [[38, 62, 65, 69], [43, 62, 67, 70], [45, 61, 64, 67], [38, 62, 65, 69], [46, 62, 65, 70], [41, 60, 65, 69], [45, 61, 64, 67], [38, 62, 65, 69]];
const AIR = [[74, 0, 77], [79, 77, 74], [76, 0, 73], [74, 0, 0], [77, 0, 74], [72, 77, 0], [76, 73, 69], [74, 0, 0], [81, 0, 77], [79, 0, 82], [81, 79, 76], [77, 0, 74], [74, 77, 82], [81, 0, 77], [76, 0, 73], [74, 0, 0]];
const hz = n => 440 * 2 ** ((n - 69) / 12);
function pluck(n, t, g, dur = 0.5) { const o = ac.createOscillator(), a = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = hz(n); f.type = 'lowpass'; f.frequency.setValueAtTime(1900, t); f.frequency.exponentialRampToValueAtTime(260, t + dur * 0.7); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(f).connect(a).connect(band); o.start(t); o.stop(t + dur); }
function reed(n, t, dur, g) { for (const d of [-7, 7]) { const o = ac.createOscillator(), a = ac.createGain(); o.type = 'square'; o.frequency.value = hz(n); o.detune.value = d; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.06); a.gain.setValueAtTime(g, t + dur * 0.7); a.gain.linearRampToValueAtTime(0, t + dur); o.connect(a).connect(band); o.start(t); o.stop(t + dur + 0.02); } }
function waltz() {
  if (ac.state !== 'running' || !mus || mood === 'nada' || document.hidden) { nextAt = 0; return; }
  if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.05;
  const full = mood !== 'pelea', k = full ? 1 : 0.55;
  while (nextAt < ac.currentTime + 0.5) {
    const len = mood === 'final' ? 0.3 : 0.42, bar = Math.floor(beat / 3), b = beat % 3, c = CH[bar % 8];
    if (!b) pluck(c[0] + (bar % 2 && !full ? 7 : 0), nextAt, 0.34 * k, 0.9); else for (let i = 1; i < 4; i++) pluck(c[i] - 12, nextAt + i * 0.012, 0.085 * k, 0.32);
    const m = full && Math.floor(bar / 16) % 2 === 0 && AIR[bar % 16][b]; if (m) reed(m, nextAt, len * (AIR[bar % 16][b + 1] ? 0.95 : 1.8), 0.035);
    nextAt += len; beat++;
  }
}
export function setVolume(v) { vol = v; if (out) out.gain.value = v; }
// at: { dist, pan } relativo al oyente
function dest(at) { if (!at) return out; const g = ac.createGain(), p = ac.createStereoPanner(), f = ac.createBiquadFilter(); g.gain.value = 1 / (1 + at.dist * 0.11); p.pan.value = Math.max(-0.9, Math.min(0.9, at.pan)); f.type = 'lowpass'; f.frequency.value = Math.max(700, 14000 - at.dist * 260); g.connect(f).connect(p).connect(out); return g; }
function burst(to, t, dur, freq, q, gain, type = 'bandpass', end = freq) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, end), t + dur); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + dur); }
function tone(to, t, dur, a, b, gain, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(to); o.start(t); o.stop(t + dur); }
const S = {
  shot0(d, t) { burst(d, t, 0.13, 2600, 0.5, 0.6, 'lowpass', 500); tone(d, t, 0.1, 210, 55, 0.5); burst(d, t, 0.03, 5000, 1, 0.3); },
  shot1(d, t) { burst(d, t, 0.32, 1900, 0.4, 0.95, 'lowpass', 180); tone(d, t, 0.2, 150, 38, 0.9); burst(d, t + 0.32, 0.06, 1800, 3, 0.18); burst(d, t + 0.46, 0.06, 2300, 3, 0.18); },
  shot2(d, t) { burst(d, t, 0.6, 3400, 0.4, 0.9, 'lowpass', 160); tone(d, t, 0.25, 260, 40, 0.8); tone(d, t, 0.12, 1400, 300, 0.12, 'sawtooth'); burst(d, t + 0.55, 0.05, 2600, 4, 0.16); burst(d, t + 0.75, 0.05, 2000, 4, 0.16); },
  shot3(d, t) { burst(d, t, 0.5, 500, 0.6, 0.8, 'bandpass', 1800); tone(d, t, 0.25, 110, 50, 0.7); },
  shot20(d, t) { burst(d, t, 0.1, 2000, 0.5, 0.55, 'lowpass', 300); tone(d, t, 0.09, 150, 45, 0.6); burst(d, t, 0.025, 4200, 1, 0.22); }, crash(d, t) { burst(d, t, 0.22, 700, 0.6, 0.8, 'lowpass', 120); tone(d, t, 0.16, 120, 48, 0.5, 'square'); burst(d, t + 0.05, 0.12, 2600, 3, 0.2); }, point(d, t) { [523, 659, 784].forEach((f, i) => tone(d, t + i * 0.09, 0.24, f, f, 0.2, 'triangle')); }, lost(d, t) { [440, 349].forEach((f, i) => tone(d, t + i * 0.13, 0.24, f, f, 0.18, 'triangle')); },
  boom(d, t) { burst(d, t, 1.1, 900, 0.3, 1.5, 'lowpass', 60); tone(d, t, 0.6, 95, 26, 1.4); burst(d, t, 0.05, 4200, 0.6, 0.7); for (let i = 0; i < 5; i++) burst(d, t + 0.25 + Math.random() * 0.5, 0.05, 1500 + Math.random() * 2500, 3, 0.1); },
  whiz(d, t) { burst(d, t, 0.16, 5200, 5, 0.5, 'bandpass', 1300); }, ping(d, t) { burst(d, t, 0.04, 3600, 4, 0.22); tone(d, t, 0.18, 2300 + Math.random() * 900, 1700, 0.05); }, thud(d, t) { burst(d, t, 0.06, 700, 1.5, 0.3); }, ok(d, t) { tone(d, t, 0.1, 784, 784, 0.12, 'triangle'); tone(d, t + 0.08, 0.16, 1175, 1175, 0.12, 'triangle'); },
  hit(d, t) { tone(d, t, 0.06, 900, 700, 0.22, 'triangle'); }, head(d, t) { tone(d, t, 0.14, 1900, 1500, 0.26, 'triangle'); tone(d, t, 0.2, 2850, 2700, 0.1); },
  kill(d, t) { [523, 784, 1047].forEach((f, i) => tone(d, t + i * 0.06, 0.16, f, f, 0.2, 'triangle')); },
  hurt(d, t) { tone(d, t, 0.14, 180, 80, 0.4, 'square'); burst(d, t, 0.08, 700, 1, 0.3); }, dead(d, t) { tone(d, t, 0.7, 300, 50, 0.4, 'sawtooth'); },
  empty(d, t) { burst(d, t, 0.03, 3200, 5, 0.3); }, reload(d, t) { burst(d, t, 0.05, 1500, 4, 0.35); }, reload2(d, t) { burst(d, t, 0.04, 2400, 5, 0.4); burst(d, t + 0.09, 0.05, 1300, 4, 0.4); }, load(d, t) { burst(d, t, 0.045, 900 + Math.random() * 300, 3, 0.4); tone(d, t, 0.05, 320, 200, 0.12, 'square'); },
  item(d, t) { [660, 880, 1320].forEach((f, i) => tone(d, t + i * 0.05, 0.12, f, f, 0.16, 'square')); }, step(d, t) { burst(d, t, 0.05, 420 + Math.random() * 200, 1, 0.1); }, land(d, t) { burst(d, t, 0.1, 260, 0.8, 0.35, 'lowpass'); }, slide(d, t) { burst(d, t, 0.5, 1100, 0.7, 0.2, 'bandpass', 300); },
  // Eventos de mapa
  alarma(d, t) { for (let i = 0; i < 3; i++) { tone(d, t + i * 0.34, 0.17, 620, 620, 0.16, 'square'); tone(d, t + 0.17 + i * 0.34, 0.17, 465, 465, 0.16, 'square'); } }, palanca(d, t) { burst(d, t, 0.07, 900, 3, 0.7); burst(d, t + 0.12, 0.1, 420, 2, 0.8); tone(d, t + 0.12, 0.2, 140, 70, 0.4, 'square'); },
  campana(d, t) { for (const i of [0, 0.42]) for (const [f, g] of [[880, 0.3], [1320, 0.16], [2217, 0.1], [2960, 0.05]]) tone(d, t + i, 1.1, f, f * 0.998, g); }, bocina(d, t) { for (const f of [233, 294, 349]) { tone(d, t, 0.9, f, f * 0.985, 0.14, 'sawtooth'); } burst(d, t, 0.9, 1800, 0.8, 0.1); }, ruedas(d, t) { burst(d, t, 0.08, 300, 1.2, 0.5); burst(d, t + 0.05, 0.05, 1900, 3, 0.2); tone(d, t, 0.16, 62, 45, 0.6); },
  temblor(d, t) { burst(d, t, 1.1, 140, 0.6, 1.3, 'lowpass', 50); tone(d, t, 1, 44, 30, 0.8); for (let i = 0; i < 4; i++) burst(d, t + Math.random() * 0.8, 0.05, 900 + Math.random() * 1500, 4, 0.12); }, golpe(d, t) { burst(d, t, 0.8, 600, 0.4, 1.5, 'lowpass', 50); tone(d, t, 0.5, 110, 34, 1.3); for (const f of [311, 467, 741]) tone(d, t, 0.9, f, f * 0.97, 0.12, 'triangle'); }, grua(d, t) { for (let i = 0; i < 9; i++) burst(d, t + i * 0.13, 0.06, 1300, 6, 0.25); tone(d, t, 1.3, 90, 130, 0.22, 'sawtooth'); },
  viento(d, t) { burst(d, t, 1.8, 500 + Math.random() * 500, 1.6, 0.22, 'bandpass', 380); }, ola(d, t) { burst(d, t, 2.6, 900, 0.4, 0.5, 'lowpass', 160); }, faro(d, t) { tone(d, t, 1.4, 98, 92, 0.35, 'sawtooth'); tone(d, t, 1.4, 147, 139, 0.2, 'sawtooth'); }, grieta(d, t) { for (let i = 0; i < 6; i++) burst(d, t + Math.random() * 0.4, 0.04, 2600 + Math.random() * 2400, 5, 0.5); tone(d, t, 0.3, 900, 180, 0.15, 'triangle'); }, hielo(d, t) { burst(d, t, 0.6, 3200, 0.6, 0.8, 'highpass', 900); tone(d, t, 0.35, 160, 48, 0.8); burst(d, t + 0.15, 0.9, 700, 0.5, 0.6, 'lowpass', 200); }, canon(d, t) { burst(d, t, 0.9, 700, 0.3, 1.2, 'lowpass', 60); tone(d, t, 0.45, 120, 32, 1.1); },
  swap(d, t) { burst(d, t, 0.05, 2000, 3, 0.16); }, tick(d, t) { tone(d, t, 0.06, 1000, 1000, 0.12, 'square'); }, end(d, t) { [392, 523, 659, 784, 1047].forEach((f, i) => tone(d, t + i * 0.12, 0.4, f, f, 0.18, 'triangle')); },
};
Object.assign(S, newSounds(burst, tone));
export function play(name, at) {
  if (!ac || ac.state !== 'running' || (at && at.dist > 90)) return; let d = dest(at);
  if (/^(shot|boom)/.test(name)) { if (d === out) { d = ac.createGain(); d.connect(out); } d.connect(echo); }
  S[name](d, ac.currentTime);
}
// Motor: un solo oscilador que sigue al vehículo que más se oye. v: 0 apagado, 1 a fondo y encima
let mot = null;
export function engine(v, rev = v) {
  if (!ac || ac.state !== 'running') return;
  if (!mot) { if (v < 0.03) return; const o = ac.createOscillator(), q = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; q.type = 'square'; f.type = 'lowpass'; g.gain.value = 0; o.connect(f); q.connect(f); f.connect(g).connect(out); o.start(); q.start(); mot = { o, q, f, g }; }
  const t = ac.currentTime, h = 38 + rev * 74; mot.o.frequency.setTargetAtTime(h, t, 0.07); mot.q.frequency.setTargetAtTime(h * 0.503, t, 0.07); mot.f.frequency.setTargetAtTime(240 + rev * 900, t, 0.08); mot.g.gain.setTargetAtTime(v < 0.03 ? 0 : 0.03 + v * 0.1, t, 0.09);
}
