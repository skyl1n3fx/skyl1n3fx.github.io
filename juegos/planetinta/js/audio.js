// Todo el sonido se sintetiza con WebAudio; no hay archivos de audio.
let ac = null, fxOut, muOut, noise, vol = 0.7, mus = 0.4, next = 0, beat = 0, tense = false;
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
  fxOut = ac.createGain(); fxOut.gain.value = vol; fxOut.connect(comp); muOut = ac.createGain(); muOut.gain.value = mus * 0.5; muOut.connect(comp);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  next = ac.currentTime + 0.1; setInterval(sequence, 60);
}
export function setVolume(v) { vol = v; if (fxOut) fxOut.gain.value = v; }
export function setMusic(v) { mus = v; if (muOut) muOut.gain.value = v * 0.5; }
export function setTense(v) { tense = v; }
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume().then(() => (next = ac.currentTime + 0.1)); });

function burst(to, t, dur, a, b, q, gain, type = 'bandpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, b), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(0.02, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f).connect(g).connect(to); s.start(t, Math.random() * 0.4); s.stop(t + dur); }
function tone(to, t, dur, a, b, gain, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur * 0.8); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.02); }
const mar = (to, t, f, g) => { tone(to, t, 0.5, f, f, g); tone(to, t, 0.12, f * 4, f * 4, g * 0.35); };
const SCALE = [0, 2, 4, 7, 9], note = (i, base = 262) => base * 2 ** (Math.floor(i / 5) + SCALE[((i % 5) + 5) % 5] / 12);

export const LOOP_STEP = 0.048, loopSteps = n => Math.min(16, 3 + Math.round(n / 9));
const S = {
  blip(d, t, x) { tone(d, t, 0.07, 340 + x * 60, 620 + x * 60, 0.09); }, // pisar loseta nueva
  // Una escalera de marimba que sube tantos peldaños como grande sea el lazo, y un acorde que la remata
  loop(d, t, n) {
    const k = loopSteps(n), end = t + k * LOOP_STEP; for (let i = 0; i < k; i++) mar(d, t + i * LOOP_STEP, note(i, 294), 0.13 + 0.09 * i / k); burst(d, t, 0.25 + k * 0.035, 400, 1400 + n * 22, 0.8, 0.24);
    if (n > 20) { [0, 2, 4].forEach(i => mar(d, end, note(k + i, 294), 0.13)); tone(d, end, 0.35, 150, 60, 0.4); }
    if (n > 60) { tone(d, t, 0.6, 90, 40, 0.55); burst(d, end, 0.9, 5200, 2600, 0.6, 0.14, 'highpass'); [0, 1, 2, 3, 4].forEach(i => tone(d, end + 0.05 + i * 0.05, 0.3, note(k + i, 588), note(k + i, 588), 0.05)); }
  },
  air(d, t) { tone(d, t, 0.34, 260, 780, 0.16); tone(d, t + 0.03, 0.3, 390, 1170, 0.06, 'triangle'); }, land(d, t) { tone(d, t, 0.14, 240, 80, 0.3); burst(d, t, 0.12, 900, 200, 0.7, 0.3, 'lowpass'); },
  bet(d, t, n) { tone(d, t, 0.09, 420 + n * 3, 560 + n * 4, 0.07); }, // aparece un lazo posible
  fly(d, t) { burst(d, t, 1.3, 300, 1800, 0.7, 0.35); [0, 2, 4, 5, 7].forEach((s, i) => mar(d, t + 0.25 + i * 0.11, note(s, 262), 0.17)); },
  dash(d, t) { burst(d, t, 0.32, 500, 3200, 0.9, 0.55); tone(d, t, 0.26, 180, 720, 0.26, 'triangle'); },
  burst(d, t) { burst(d, t, 0.22, 1600, 220, 0.7, 0.7, 'lowpass'); tone(d, t, 0.16, 260, 70, 0.5); burst(d, t + 0.05, 0.12, 2600, 900, 3, 0.2); },
  splat(d, t) { burst(d, t, 0.42, 2400, 130, 0.5, 1.1, 'lowpass'); tone(d, t, 0.3, 320, 42, 0.8); for (let i = 0; i < 5; i++) tone(d, t + 0.1 + i * 0.05, 0.06, 900 - i * 90, 400, 0.08); },
  ouch(d, t) { tone(d, t, 0.6, 620, 110, 0.35, 'triangle'); burst(d, t, 0.5, 1800, 90, 0.5, 1, 'lowpass'); },
  up(d, t) { tone(d, t, 0.25, 180, 720, 0.3); tone(d, t + 0.12, 0.2, 360, 980, 0.18); },
  block(d, t) { [1320, 1760, 2210].forEach((f, i) => tone(d, t + i * 0.02, 0.5, f, f * 0.99, 0.14)); },
  item(d, t, k) { const b = [330, 440, 262, 392][k] || 330; [0, 4, 7, 12].forEach((s, i) => mar(d, t + i * 0.055, b * 2 ** (s / 12), 0.24)); },
  bomb(d, t) { burst(d, t, 0.9, 1800, 60, 0.4, 1.4, 'lowpass'); tone(d, t, 0.6, 130, 28, 1.1); },
  tick(d, t) { mar(d, t, 523, 0.3); }, go(d, t) { [523, 659, 784, 1047].forEach(f => mar(d, t, f, 0.22)); }, last(d, t) { mar(d, t, 880, 0.2); },
  no(d, t) { tone(d, t, 0.12, 220, 170, 0.16, 'triangle'); }, big(d, t) { mar(d, t, 392, 0.2); mar(d, t + 0.13, 311, 0.2); }, ready(d, t) { tone(d, t, 0.09, 700, 1100, 0.12); }, // Cada gota habla con su propia voz: x lleva el color y el gesto
  emote(d, t, x) { const c = x % 8, g = x >> 3, base = 210 * 2 ** ([5, 0, 9, 3, 12, 7, -3, 14][c] / 12), wave = c % 2 ? 'triangle' : 'sine'; [[1, 1.5, 2], [1.6, 0.8], [1, 0.94, 0.8], [1.2, 1.2, 1.8]][g % 4].forEach((k, i, l) => { const a = base * k, u = t + i * 0.105; tone(d, u, 0.12, a * 0.85, a * (g === 1 ? 0.7 : 1.15), 0.2, wave); tone(d, u, 0.1, a * 2.9, a * 2.4, 0.045, wave); }); },
  ui(d, t) { tone(d, t, 0.07, 420, 640, 0.2); },
  win(d, t) { [0, 4, 7, 12, 7, 12, 16, 19].forEach((s, i) => { mar(d, t + i * 0.13, 262 * 2 ** (s / 12), 0.28); mar(d, t + i * 0.13, 524 * 2 ** (s / 12), 0.12); }); },
  end(d, t) { [7, 4, 2, 0].forEach((s, i) => mar(d, t + i * 0.18, 330 * 2 ** (s / 12), 0.26)); },
};
// near: 1 al lado, 0 al otro lado del planeta; pan de -1 a 1
export function play(name, x = 0, near = 1, pan = 0) {
  if (!ac || ac.state !== 'running' || near < 0.05) return;
  let to = fxOut; if (near < 1 || pan) { const g = ac.createGain(), p = ac.createStereoPanner(); g.gain.value = near * near; p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); g.connect(p).connect(fxOut); to = g; }
  S[name](to, ac.currentTime, x);
}
// Musiquita de marimba: cuatro acordes con melodía al azar sobre la pentatónica
const BASS = [0, 9, 5, 7], CH = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]; let mel = 7;
function sequence() {
  if (ac.state !== 'running' || mus <= 0) { next = ac.currentTime + 0.1; return; }
  if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.18) {
    const st = beat % 16, bar = Math.floor(beat / 16) % 4, t = next + (st % 2 ? 0.02 : 0);
    if (st === 0 || st === 6 || st === 10) tone(muOut, t, 0.32, 65.4 * 2 ** (BASS[bar] / 12), 65.4 * 2 ** (BASS[bar] / 12), 0.55, 'triangle');
    if (st % 4 === 2) CH[bar].forEach(s => tone(muOut, t, 0.16, 262 * 2 ** (s / 12), 262 * 2 ** (s / 12), 0.1, 'triangle'));
    if (Math.random() < [0.8, 0.1, 0.5, 0.35][st % 4]) { mel = Math.max(3, Math.min(13, mel + Math.round((Math.random() - 0.5) * 4))); mar(muOut, t, note(mel), 0.2); }
    if (st % 2 === 0) burst(muOut, t, 0.04, 6000, 5000, 1, st % 4 ? 0.05 : 0.1, 'highpass'); if (st === 4 || st === 12) burst(muOut, t, 0.09, 1700, 1100, 1.5, 0.16);
    next += tense ? 0.105 : 0.132; beat++;
  }
}
