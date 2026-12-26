// Todo el sonido se sintetiza; no hay archivos de audio.
let ac = null, out, noise, vol = 0.6, sea;
export function unlock() {
  if (ac) { ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); const comp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = vol; out.connect(comp).connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  sea = ac.createBufferSource(); sea.buffer = noise; sea.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = ac.createGain(); g.gain.value = 0.035; const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 0.11; lg.gain.value = 0.02; l.connect(lg).connect(g.gain); l.start(); sea.connect(f).connect(g).connect(out); sea.start();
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
  boom(d, t) { burst(d, t, 1.1, 900, 0.3, 1.5, 'lowpass', 60); tone(d, t, 0.6, 95, 26, 1.4); },
  hit(d, t) { tone(d, t, 0.06, 900, 700, 0.22, 'triangle'); }, head(d, t) { tone(d, t, 0.14, 1900, 1500, 0.26, 'triangle'); tone(d, t, 0.2, 2850, 2700, 0.1); },
  kill(d, t) { [523, 784, 1047].forEach((f, i) => tone(d, t + i * 0.06, 0.16, f, f, 0.2, 'triangle')); },
  hurt(d, t) { tone(d, t, 0.14, 180, 80, 0.4, 'square'); burst(d, t, 0.08, 700, 1, 0.3); }, dead(d, t) { tone(d, t, 0.7, 300, 50, 0.4, 'sawtooth'); },
  empty(d, t) { burst(d, t, 0.03, 3200, 5, 0.3); }, reload(d, t) { burst(d, t, 0.05, 1500, 4, 0.35); }, reload2(d, t) { burst(d, t, 0.04, 2400, 5, 0.4); burst(d, t + 0.09, 0.05, 1300, 4, 0.4); },
  item(d, t) { [660, 880, 1320].forEach((f, i) => tone(d, t + i * 0.05, 0.12, f, f, 0.16, 'square')); }, step(d, t) { burst(d, t, 0.05, 420 + Math.random() * 200, 1, 0.1); }, land(d, t) { burst(d, t, 0.1, 260, 0.8, 0.35, 'lowpass'); }, slide(d, t) { burst(d, t, 0.5, 1100, 0.7, 0.2, 'bandpass', 300); },
  swap(d, t) { burst(d, t, 0.05, 2000, 3, 0.16); }, tick(d, t) { tone(d, t, 0.06, 1000, 1000, 0.12, 'square'); }, end(d, t) { [392, 523, 659, 784, 1047].forEach((f, i) => tone(d, t + i * 0.12, 0.4, f, f, 0.18, 'triangle')); },
};
export function play(name, at) { if (!ac || ac.state !== 'running' || (at && at.dist > 90)) return; S[name](dest(at), ac.currentTime); }
