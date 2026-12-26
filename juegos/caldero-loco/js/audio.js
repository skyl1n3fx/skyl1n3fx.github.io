// Todo el sonido se sintetiza con WebAudio; no hay archivos de audio.
let ac = null, fxOut, muOut, noise, vol = 0.7, mus = 0.4, next = 0, beat = 0, tense = false, amb = null;
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
  fxOut = ac.createGain(); fxOut.gain.value = vol; fxOut.connect(comp); muOut = ac.createGain(); muOut.gain.value = mus * 0.5; muOut.connect(comp);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  amb = [['bandpass', 420, 2.2], ['highpass', 1900, 0.4]].map(([t, f, q]) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = t; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(fxOut); s.start(); return g.gain; });
  next = ac.currentTime + 0.1; setInterval(sequence, 60);
}
export function setVolume(v) { vol = v; if (fxOut) fxOut.gain.value = v; }
export function setMusic(v) { mus = v; if (muOut) muOut.gain.value = v * 0.5; }
export function setTense(v) { tense = v; }
export function ambience(boil, fire) { if (amb) { amb[0].setTargetAtTime(boil * 0.05, ac.currentTime, 0.4); amb[1].setTargetAtTime(fire * 0.035 * (0.6 + Math.random() * 0.8), ac.currentTime, 0.06); } }
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume().then(() => (next = ac.currentTime + 0.1)); });

function burst(to, t, dur, a, b, q, gain, type = 'bandpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, b), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(0.015, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f).connect(g).connect(to); s.start(t, Math.random() * 0.4); s.stop(t + dur); }
function tone(to, t, dur, a, b, gain, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur * 0.8); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.02); }
const clay = (d, t, f = 900, g = 0.22) => { tone(d, t, 0.13, f, f * 0.96, g); tone(d, t, 0.08, f * 2.71, f * 2.6, g * 0.4); burst(d, t, 0.03, 3200, 1800, 1, g * 0.7); }; // golpecito de loza
const bell = (d, t, f, g = 0.2, l = 1) => { [[1, 1], [2.01, 0.5], [2.98, 0.28], [4.2, 0.13]].forEach(([k, a]) => tone(d, t, l * (1.1 - k * 0.15), f * k, f * k, g * a)); };
const squeak = (d, t, a, b, g = 0.13) => { tone(d, t, 0.1, a, b, g, 'triangle'); tone(d, t + 0.08, 0.1, b, a * 1.15, g * 0.8, 'triangle'); };
const plop = (d, t, f, g = 0.4) => { tone(d, t, 0.13, f, f * 2.6, g); burst(d, t + 0.02, 0.18, 1500, 500, 1.2, g * 0.6); };
const st = n => 2 ** (n / 12);
const S = {
  pick(d, t) { clay(d, t, 760, 0.16); tone(d, t, 0.08, 300, 520, 0.12); }, drop(d, t) { clay(d, t, 560, 0.24); tone(d, t, 0.09, 190, 90, 0.3); }, basket(d, t) { burst(d, t, 0.11, 2600, 1200, 1.5, 0.3); tone(d, t + 0.02, 0.08, 340, 560, 0.12); }, plate(d, t) { clay(d, t, 1050, 0.24); clay(d, t + 0.07, 1400, 0.16); },
  dose(d, t, n) { plop(d, t, 190 * st(n * 4), 0.5); }, boil(d, t) { [0, 1, 2, 3, 4].forEach(i => plop(d, t + i * 0.07, 220 + i * 60, 0.2)); }, done(d, t) { bell(d, t, 1319, 0.17); bell(d, t + 0.13, 1760, 0.17); }, warn(d, t) { bell(d, t, 988, 0.12, 0.4); bell(d, t + 0.11, 988, 0.12, 0.4); },
  burnt(d, t) { burst(d, t, 0.9, 900, 120, 0.6, 0.8, 'lowpass'); tone(d, t, 0.5, 200, 60, 0.4, 'triangle'); }, fire(d, t) { burst(d, t, 0.7, 500, 2600, 0.6, 0.6); burst(d, t + 0.1, 0.5, 3000, 700, 0.5, 0.3); }, out(d, t) { burst(d, t, 0.8, 6000, 1500, 0.4, 0.45, 'highpass'); tone(d, t + 0.05, 0.3, 500, 900, 0.1); },
  ladle(d, t) { plop(d, t, 260, 0.35); [0, 5, 9].forEach((k, i) => tone(d, t + 0.08 + i * 0.05, 0.16, 520 * st(k), 540 * st(k), 0.11)); },
  serve(d, t, c) { bell(d, t, 1568, 0.22); bell(d, t + 0.09, 2093, 0.2); const n = 4 + c; for (let i = 0; i < n; i++) { tone(d, t + 0.2 + i * 0.055, 0.2, 1568 * st([0, 4, 7, 12, 16, 19, 24, 28][i]) / 2, 1568 * st([0, 4, 7, 12, 16, 19, 24, 28][i]) / 2, 0.14, 'triangle'); } },
  no(d, t) { tone(d, t, 0.11, 230, 190, 0.2, 'triangle'); tone(d, t + 0.1, 0.13, 190, 150, 0.2, 'triangle'); }, shake(d, t) { for (let i = 0; i < 4; i++) burst(d, t + i * 0.05, 0.05, 900, 700, 2, 0.35); },
  cut(d, t) { burst(d, t, 0.045, 2400, 900, 1, 0.7); tone(d, t, 0.06, 420 + Math.random() * 60, 180, 0.35, 'triangle'); }, chopped(d, t) { tone(d, t, 0.12, 660, 990, 0.2); tone(d, t + 0.07, 0.15, 990, 1320, 0.15); }, rub(d, t) { squeak(d, t, 900 + Math.random() * 300, 1250, 0.05); burst(d, t, 0.12, 3500, 2200, 1, 0.12); }, clean(d, t) { squeak(d, t, 1300, 1950, 0.1); clay(d, t + 0.12, 1250, 0.18); }, soak(d, t) { plop(d, t, 160, 0.5); burst(d, t, 0.35, 1200, 400, 0.7, 0.4); },
  pour(d, t) { burst(d, t, 0.22, 800, 450, 1.3, 0.25); }, dumped(d, t) { plop(d, t, 130, 0.5); burst(d, t, 0.4, 1200, 250, 0.7, 0.4); },
  feed(d, t) { tone(d, t, 0.16, 240, 110, 0.45); burst(d, t + 0.1, 0.12, 700, 300, 1, 0.5); }, baked(d, t) { bell(d, t, 880, 0.18); tone(d, t + 0.1, 0.2, 440, 660, 0.12, 'triangle'); }, snack(d, t) { tone(d, t, 0.14, 240, 120, 0.4); tone(d, t + 0.25, 0.35, 120, 78, 0.5, 'sawtooth'); }, growl(d, t) { for (let i = 0; i < 5; i++) tone(d, t + i * 0.08, 0.13, 88 - i * 4, 60, 0.4, 'sawtooth'); }, roar(d, t) { burst(d, t, 1.1, 900, 140, 0.5, 1.2, 'lowpass'); tone(d, t, 0.9, 190, 55, 0.5, 'sawtooth'); burst(d, t + 0.25, 0.9, 700, 3200, 0.5, 0.6); },
  throw(d, t) { burst(d, t, 0.24, 700, 2600, 1, 0.35); tone(d, t, 0.2, 320, 760, 0.12); }, caught(d, t) { clay(d, t, 640, 0.25); tone(d, t, 0.12, 440, 880, 0.18); }, catch(d, t) { squeak(d, t, 700, 1500, 0.2); }, land(d, t) { tone(d, t, 0.09, 260, 120, 0.2); }, gone(d, t) { burst(d, t, 0.2, 1200, 2600, 1, 0.14); }, escape(d, t) { squeak(d, t, 900, 1700, 0.18); squeak(d, t + 0.2, 1100, 1900, 0.13); }, trash(d, t) { tone(d, t, 0.2, 320, 95, 0.45); tone(d, t + 0.19, 0.12, 130, 210, 0.3); },
  back(d, t) { clay(d, t, 830, 0.12); clay(d, t + 0.06, 700, 0.1); }, late(d, t) { [0, -3, -7].forEach((k, i) => tone(d, t + i * 0.13, 0.24, 392 * st(k), 380 * st(k), 0.24, 'triangle')); }, order(d, t) { bell(d, t, 1175, 0.12, 0.7); }, dash(d, t) { burst(d, t, 0.2, 500, 1700, 0.8, 0.34); },
  tick(d, t) { clay(d, t, 1000, 0.3); }, last(d, t) { clay(d, t, 1300, 0.24); }, go(d, t) { [0, 4, 7, 12].forEach(k => bell(d, t, 523 * st(k), 0.14, 1.2)); }, turn(d, t) { for (let i = 0; i < 7; i++) burst(d, t + i * 0.2, 0.09, 420, 260, 3, 0.45); }, star(d, t, k) { bell(d, t, 784 * st([0, 4, 7][k] || 0), 0.26, 1.3); burst(d, t, 0.2, 4000, 2000, 0.6, 0.2); }, ui(d, t) { clay(d, t, 880, 0.14); },
  emote(d, t, x) { const c = x % 8, g = x >> 3, b = 240 * st([5, 0, 9, 3, 12, 7][c] || 0); [[1, 1.5, 2], [1.5, 0.8], [1, 1.35], [1.2, 1.2, 1.8]][g % 4].forEach((k, i) => { const a = b * k; tone(d, t + i * 0.105, 0.13, a * 0.85, a * (g === 1 ? 0.7 : 1.15), 0.2, c % 2 ? 'triangle' : 'sine'); tone(d, t + i * 0.105, 0.1, a * 2.9, a * 2.4, 0.04); }); },
  win(d, t) { [0, 4, 7, 12, 9, 12, 16, 24].forEach((s, i) => { bell(d, t + i * 0.14, 392 * st(s), 0.14, 0.8); tone(d, t + i * 0.14, 0.25, 196 * st(s), 196 * st(s), 0.2, 'triangle'); }); }, end(d, t) { [7, 5, 4, 0].forEach((s, i) => tone(d, t + i * 0.2, 0.4, 262 * st(s), 262 * st(s), 0.24, 'triangle')); },
};
export function play(name, x = 0, near = 1, pan = 0) {
  if (!ac || ac.state !== 'running' || near < 0.05 || !S[name]) return;
  let to = fxOut; if (near < 1 || pan) { const g = ac.createGain(), p = ac.createStereoPanner(); g.gain.value = near; p.pan.value = Math.max(-0.7, Math.min(0.7, pan)); g.connect(p).connect(fxOut); to = g; }
  S[name](to, ac.currentTime, x);
}
// Vals de cocina: contrabajo en el uno, fuelle en dos y tres, y una cuerda pulsada que improvisa por encima
const BASS = [0, 9, 5, 7, 0, 4, 5, 7], CH = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14], [0, 4, 7], [4, 7, 11], [5, 9, 14], [7, 11, 17]], SC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; let mel = 4;
function reed(t, f, l, g) { const o = ac.createOscillator(), o2 = ac.createOscillator(), b = ac.createBiquadFilter(), a = ac.createGain(); o.type = o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.006; b.type = 'lowpass'; b.frequency.value = 1100; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.04); a.gain.linearRampToValueAtTime(0, t + l); o.connect(b); o2.connect(b); b.connect(a).connect(muOut); o.start(t); o2.start(t); o.stop(t + l); o2.stop(t + l); }
function sequence() {
  if (ac.state !== 'running' || mus <= 0) { next = ac.currentTime + 0.1; return; } if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.18) {
    const s = beat % 6, bar = Math.floor(beat / 6) % 8, sec = Math.floor(beat / 48) % 4, t = next, step = tense ? 0.122 : 0.168, up = tense ? 1.122 : 1;
    if (s === 0) { tone(muOut, t, 0.5, 98 * up * st(BASS[bar] > 6 ? BASS[bar] - 12 : BASS[bar]), 97 * up * st(BASS[bar] > 6 ? BASS[bar] - 12 : BASS[bar]), 0.6, 'triangle'); }
    if (s === 2 || s === 4) CH[bar].forEach(k => reed(t, 196 * up * st(k), 0.15, 0.028));
    if (s === 2 || s === 4) burst(muOut, t, 0.04, 5200, 4200, 1, 0.05); 
    const p = sec === 3 ? [0.4, 0, 0.3, 0, 0.3, 0][s] : [0.95, 0.12, 0.6, 0.3, 0.7, 0.35][s];
    if (Math.random() < p) { const tones = CH[bar]; mel = Math.max(1, Math.min(9, mel + Math.round((Math.random() - 0.5) * 4))); let n = SC[mel]; if (s === 0) n = tones.reduce((b, k) => (Math.abs(k % 12 - n % 12) < Math.abs(b % 12 - n % 12) ? k : b)) % 12 + (n > 11 ? 12 : 0); const f = 392 * up * st(n); tone(muOut, t, 0.34, f, f, 0.2, 'triangle'); tone(muOut, t, 0.12, f * 2, f * 2, 0.07); burst(muOut, t, 0.015, 4000, 3000, 1, 0.07); }
    next += step; beat++;
  }
}
