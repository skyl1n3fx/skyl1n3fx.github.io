// Todo el sonido se sintetiza con WebAudio: cerámica, cuerdas pulsadas, viento y vecinos. No hay archivos de audio.
let ac = null, fxOut, muOut, noise, pluckB, vol = 0.8, mus = 0.45, next = 0, beat = 0, tense = 0;
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.connect(ac.destination);
  fxOut = ac.createGain(); fxOut.gain.value = vol; fxOut.connect(comp); muOut = ac.createGain(); muOut.gain.value = mus * 0.55; muOut.connect(comp);
  const sr = ac.sampleRate; noise = ac.createBuffer(1, sr, sr); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Cuerda pulsada (Karplus-Strong) en la 220; las demás notas salen cambiando la velocidad
  pluckB = ac.createBuffer(1, sr * 1.8, sr); const p = pluckB.getChannelData(0), n = Math.round(sr / 220); let last = 0; for (let i = 0; i < n; i++) { last = last * 0.45 + (Math.random() * 2 - 1) * 0.55; p[i] = last; } for (let i = n; i < p.length; i++) p[i] = (p[i - n] + p[i - n + 1]) * 0.4975; for (let i = 0; i < p.length; i++) p[i] *= Math.min(1, (p.length - i) / 4000);
  next = ac.currentTime + 0.15; setInterval(sequence, 60);
}
export function setVolume(v) { vol = v; if (fxOut) fxOut.gain.value = v; }
export function setMusic(v) { mus = v; if (muOut) muOut.gain.value = v * 0.55; }
export function setTense(v) { tense = v; }
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume().then(() => (next = ac.currentTime + 0.1)); });

function burst(to, t, dur, a, b, q, gain, type = 'bandpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(0.012, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f).connect(g).connect(to); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02); }
function tone(to, t, dur, a, b, gain, type = 'sine', at = 0.006) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + dur * 0.85); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + at); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.02); }
function pluck(to, t, f, gain) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = pluckB; s.playbackRate.value = f / 220; g.gain.value = gain; s.connect(g).connect(to); s.start(t); }
function voice(to, t, dur, f0, f1, vow, gain) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.06); g.gain.setValueAtTime(gain, t + dur * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur); for (const [f, q] of vow) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; o.connect(b).connect(g); } g.connect(to); o.start(t); o.stop(t + dur + 0.02); }
const AH = [[750, 7], [1150, 8]], OH = [[480, 7], [850, 8]], clink = (d, t, f, g) => { tone(d, t, 0.22, f, f, g); tone(d, t, 0.1, f * 2.76, f * 2.76, g * 0.5); tone(d, t, 0.05, f * 5.4, f * 5.4, g * 0.3); };
const N = (s, b = 220) => b * 2 ** (s / 12), PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

const S = {
  move(d, t) { clink(d, t, 1250, 0.035); }, turn(d, t) { burst(d, t, 0.09, 900, 2200, 1.2, 0.1); tone(d, t, 0.07, 520, 760, 0.05, 'triangle'); },
  land(d, t, [kind, v]) { // cada cosa suena a lo que es
    const g = Math.min(1, 0.35 + v * 0.06); burst(d, t, 0.14, 700, 120, 0.7, g, 'lowpass'); tone(d, t, 0.13, 150, 55, g * 0.8);
    if (kind === 8) voice(d, t + 0.05, 0.62, 165, 118, [[320, 6], [780, 8]], 0.55); else if (kind === 9) [1, 2.01, 2.8, 4.1].forEach((k, i) => tone(d, t, 1.4 - i * 0.25, 262 * k, 262 * k, 0.2 / (i + 1))); else if (kind === 4) for (const q of [0, 0.13]) clink(d, t + 0.05 + q, 1760, 0.17); else if (kind === 7) [310, 742, 1190].forEach((f, i) => tone(d, t, 0.7 - i * 0.15, f, f * 0.98, 0.15)); else clink(d, t + 0.01, 620 + kind * 40, 0.13);
  },
  set(d, t, n) { const s = PENTA[Math.min(10, n)]; pluck(d, t, N(s, 440), 0.35); if (n > 2) pluck(d, t + 0.07, N(s + 7, 440), 0.25); }, hit(d, t, v) { burst(d, t, 0.1, 900, 160, 0.8, Math.min(0.5, v * 0.05), 'lowpass'); clink(d, t, 500 + Math.random() * 500, Math.min(0.12, v * 0.015)); },
  cut(d, t) { burst(d, t, 0.05, 5200, 3000, 2, 0.5, 'highpass'); burst(d, t + 0.05, 0.05, 4200, 2500, 2, 0.4, 'highpass'); tone(d, t + 0.05, 0.5, 700, 1500, 0.05); burst(d, t + 0.06, 0.35, 700, 2400, 1, 0.16); },
  lost(d, t) { tone(d, t, 0.8, 900, 130, 0.17, 'triangle'); voice(d, t + 0.05, 0.6, 330, 190, AH, 0.35); voice(d, t + 0.12, 0.6, 262, 160, OH, 0.3); burst(d, t + 0.7, 0.4, 900, 200, 0.6, 0.25, 'lowpass'); },
  crash(d, t) { for (let i = 0; i < 9; i++) { const q = t + i * 0.045 + Math.random() * 0.05; burst(d, q, 0.16, 1500, 150, 0.6, 0.45, 'lowpass'); clink(d, q, 380 + Math.random() * 900, 0.1); } tone(d, t, 0.6, 95, 35, 0.8); },
  offer(d, t) { [0, 7, 12, 16].forEach((s, i) => pluck(d, t + i * 0.05, N(s, 523), 0.28)); },
  hiedra(d, t) { for (let i = 0; i < 9; i++) burst(d, t + i * 0.05, 0.06, 2600 + i * 200, 1700, 3, 0.2); [0, 4, 7, 11, 14].forEach((s, i) => pluck(d, t + i * 0.07, N(s, 330), 0.3)); }, cemento(d, t) { burst(d, t, 0.5, 420, 90, 0.7, 0.9, 'lowpass'); tone(d, t, 0.35, 120, 48, 0.8); clink(d, t + 0.18, 300, 0.25); }, andamio(d, t) { for (let i = 0; i < 4; i++) { burst(d, t + i * 0.09, 0.05, 1500, 700, 2, 0.5); tone(d, t + i * 0.09, 0.07, 420 + i * 60, 300, 0.25, 'triangle'); } },
  viento(d, t) { for (const o of [0, 0.7, 1.7]) burst(d, t + o, 2, 260, 900, 1.6, 0.5); }, jabon(d, t) { for (let i = 0; i < 9; i++) tone(d, t + i * 0.055, 0.08, 500 + Math.random() * 900, 1500 + Math.random() * 700, 0.09); }, gigante(d, t) { tone(d, t, 0.7, 60, 170, 0.55, 'triangle'); tone(d, t, 0.7, 90, 255, 0.2, 'square'); }, pajaro(d, t) { for (const o of [0, 0.17, 0.42]) voice(d, t + o, 0.14, 720, 430, [[1500, 6], [2600, 8]], 0.4); },
  hop(d, t) { voice(d, t, 0.1, 640, 420, [[1500, 6], [2600, 8]], 0.22); }, sent(d, t) { burst(d, t, 0.3, 500, 2600, 1, 0.3); [12, 7, 3].forEach((s, i) => pluck(d, t + i * 0.06, N(s, 262), 0.28)); },
  tick(d, t) { pluck(d, t, 440, 0.45); }, go(d, t) { [0, 4, 7, 12].forEach(s => pluck(d, t, N(s, 440), 0.32)); }, last(d, t) { clink(d, t, 980, 0.14); }, hold(d, t, k) { pluck(d, t, N(PENTA[Math.min(10, k)], 523), 0.4); },
  no(d, t) { tone(d, t, 0.12, 200, 150, 0.16, 'triangle'); }, ui(d, t) { clink(d, t, 860, 0.12); }, emote(d, t) { voice(d, t, 0.13, 380, 560, OH, 0.3); }, out(d, t) { [7, 3, 0, -5].forEach((s, i) => pluck(d, t + i * 0.16, N(s, 262), 0.4)); },
  win(d, t) { [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((s, i) => { pluck(d, t + i * 0.11, N(s, 262), 0.42); pluck(d, t + i * 0.11, N(s + 12, 262), 0.2); }); for (let i = 0; i < 5; i++) voice(d, t + 0.9 + Math.random() * 0.15, 0.8, 260 + i * 60, 330 + i * 70, AH, 0.12); }, end(d, t) { [12, 9, 5, 7, 4, 0].forEach((s, i) => pluck(d, t + i * 0.15, N(s, 262), 0.35)); },
};
export function play(name, x = 0, near = 1, pan = 0) {
  if (!ac || ac.state !== 'running' || near < 0.04 || !S[name]) return; let to = fxOut;
  if (near < 1 || pan) { const g = ac.createGain(), p = ac.createStereoPanner(); g.gain.value = near; p.pan.value = Math.max(-0.85, Math.min(0.85, pan)); g.connect(p).connect(fxOut); to = g; } S[name](to, ac.currentTime + 0.002, x);
}
// Vals de cuerda: bajo, dos acordes y una melodía que pasea por la escala
const CH = [[0, [4, 7, 12]], [-3, [0, 4, 9]], [5, [5, 9, 12]], [-5, [2, 7, 11]], [0, [4, 7, 12]], [4, [4, 8, 11]], [-3, [0, 4, 9]], [-5, [5, 7, 11]]], SC = [0, 2, 4, 5, 7, 9, 11]; let mel = 9;
function sequence() {
  if (ac.state !== 'running' || mus <= 0) { next = ac.currentTime + 0.1; return; } if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.2) {
    const st = beat % 6, bar = Math.floor(beat / 6) % 8, [b, c] = CH[bar], t = next; if (st === 0) pluck(muOut, t, N(b, 131), 0.5); if (st === 2 || st === 4) c.forEach((s, i) => pluck(muOut, t + i * 0.012, N(s, 262), 0.14));
    if (Math.random() < [0.85, 0.25, 0.6, 0.2, 0.6, 0.35][st]) { mel = Math.max(6, Math.min(16, mel + Math.round((Math.random() - 0.5) * 4.4))); let s = SC[mel % 7] + 12 * Math.floor(mel / 7); if (st === 0) { const o = c.map(x => x + 12 * Math.round((s - x) / 12)); s = o.reduce((p, q) => Math.abs(q - s) < Math.abs(p - s) ? q : p); } pluck(muOut, t, N(s, 262), 0.34); }
    next += [0.2, 0.17, 0.145][tense]; beat++;
  }
}
