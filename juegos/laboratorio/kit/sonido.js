// Sonido sintetizado con WebAudio: ni un archivo de audio.
let ac = null, sal, ruido, vol = 0.7, mudo = false;
export function despertar() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); const c = ac.createDynamicsCompressor(); c.connect(ac.destination);
  sal = ac.createGain(); sal.gain.value = vol; sal.connect(c); ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export const volumen = v => { vol = v; if (sal) sal.gain.value = v; }, callar = v => { mudo = v; };
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

// nota: tono que resbala de `de` a `a` hercios. soplo: ruido filtrado que barre de `de` a `a`.
export function nota(d, t, { de = 440, a = de, dur = 0.15, vol = 0.3, onda = 'sine' }) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = onda; o.frequency.setValueAtTime(Math.max(1, de), t); o.frequency.exponentialRampToValueAtTime(Math.max(1, a), t + dur * 0.85);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.008, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(d); o.start(t); o.stop(t + dur + 0.02);
}
export function soplo(d, t, { de = 1000, a = de, dur = 0.2, vol = 0.3, q = 0.8, filtro = 'bandpass' }) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido; s.loop = true; f.type = filtro; f.Q.value = q; f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, a), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(d); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
}
const mar = (d, t, f, v) => { nota(d, t, { de: f, dur: 0.45, vol: v }); nota(d, t, { de: f * 4, dur: 0.1, vol: v * 0.35 }); };
// k = tono (1 normal, 2 una octava arriba)
export const SONIDOS = {
  clic: (d, t, k) => nota(d, t, { de: 420 * k, a: 660 * k, dur: 0.07, vol: 0.2 }),
  tic: (d, t, k) => { nota(d, t, { de: 1500 * k, a: 900 * k, dur: 0.035, vol: 0.22, onda: 'square' }); soplo(d, t, { de: 5000, dur: 0.02, vol: 0.2 }); },
  golpe: (d, t, k) => { nota(d, t, { de: 260 * k, a: 60 * k, dur: 0.16, vol: 0.6 }); soplo(d, t, { de: 1800, a: 250, dur: 0.12, vol: 0.55, filtro: 'lowpass' }); },
  empuje: (d, t, k) => { nota(d, t, { de: 180 * k, a: 90 * k, dur: 0.13, vol: 0.45, onda: 'triangle' }); soplo(d, t, { de: 700, a: 200, dur: 0.1, vol: 0.3 }); },
  pum: (d, t, k) => { soplo(d, t, { de: 2400, a: 50, dur: 1.1, vol: 1.5, q: 0.4, filtro: 'lowpass' }); nota(d, t, { de: 150 * k, a: 26, dur: 0.75, vol: 1.1 }); nota(d, t, { de: 700 * k, a: 60, dur: 0.12, vol: 0.4, onda: 'square' }); },
  zas: (d, t, k) => { soplo(d, t, { de: 700 * k, a: 5200 * k, dur: 0.16, vol: 0.7, q: 1.2 }); },
  tajo: (d, t, k) => { soplo(d, t, { de: 6000 * k, a: 900, dur: 0.14, vol: 0.8, q: 1.5 }); nota(d, t, { de: 1900 * k, a: 300, dur: 0.09, vol: 0.14, onda: 'sawtooth' }); },
  salto: (d, t, k) => nota(d, t, { de: 200 * k, a: 640 * k, dur: 0.18, vol: 0.3, onda: 'triangle' }),
  chof: (d, t, k) => { soplo(d, t, { de: 1900 * k, a: 160, dur: 0.32, vol: 0.9, filtro: 'lowpass' }); for (let i = 0; i < 4; i++) nota(d, t + 0.05 + i * 0.045, { de: 820 * k - i * 110, a: 380, dur: 0.06, vol: 0.1 }); },
  gota: (d, t, k) => nota(d, t, { de: 500 * k, a: 1300 * k, dur: 0.07, vol: 0.2 }),
  paso: (d, t, k) => soplo(d, t, { de: 900 * k, a: 300, dur: 0.05, vol: 0.14 }),
  moneda: (d, t, k) => { mar(d, t, 988 * k, 0.16); mar(d, t + 0.07, 1319 * k, 0.2); },
  roto: (d, t, k) => { soplo(d, t, { de: 3500, a: 900, dur: 0.3, vol: 0.7, filtro: 'highpass' }); [1800, 2500, 3100].forEach((f, i) => nota(d, t + i * 0.03, { de: f * k, dur: 0.18, vol: 0.1 })); },
  campana: (d, t, k) => [1, 2.76, 5.4].forEach((m, i) => nota(d, t, { de: 440 * k * m, dur: 1.1 / (i + 1), vol: 0.24 / (i + 1) })),
  silbato: (d, t, k) => { for (let i = 0; i < 6; i++) nota(d, t + i * 0.035, { de: 2300 * k, a: 2500 * k, dur: 0.05, vol: 0.16 }); },
  caida: (d, t, k) => nota(d, t, { de: 900 * k, a: 110 * k, dur: 0.75, vol: 0.28, onda: 'triangle' }),
  no: (d, t, k) => nota(d, t, { de: 210 * k, a: 150 * k, dur: 0.14, vol: 0.2, onda: 'triangle' }),
  cuenta: (d, t, k) => mar(d, t, 523 * k, 0.32), ya: (d, t, k) => [523, 659, 784, 1047].forEach(f => mar(d, t, f * k, 0.2)),
  victoria: (d, t, k) => [0, 4, 7, 12, 7, 12, 16, 19].forEach((s, i) => mar(d, t + i * 0.12, 262 * k * 2 ** (s / 12), 0.28)),
  derrota: (d, t, k) => [7, 5, 3, 0].forEach((s, i) => mar(d, t + i * 0.19, 294 * k * 2 ** (s / 12), 0.24)),
};
// pan de -1 a 1. propio: función (salida, t, tono, {nota, soplo}) para sonidos de un solo prototipo
export function sonar(nombre, { vol: v = 1, tono = 1, pan = 0, ui = false } = {}) {
  if (!ac || ac.state !== 'running' || (mudo && !ui)) return; const f = typeof nombre === 'function' ? nombre : SONIDOS[nombre]; if (!f) return;
  const g = ac.createGain(), p = ac.createStereoPanner(); g.gain.value = v; p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); g.connect(p).connect(sal); f(g, ac.currentTime, tono, { nota, soplo });
}
