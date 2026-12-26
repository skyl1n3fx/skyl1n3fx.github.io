// Todo el sonido se sintetiza: motor fueraborda, agua, golpes de porcelana y una canción de surf.
let ac, out, mus, fx, nz, eng, wat, riv; const N = {};
export const vol = { fx: .8, mus: .5 };
export function start() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ac.destination); fx = ac.createGain(); fx.connect(out); mus = ac.createGain(); mus.connect(out); apply();
  nz = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  eng = motor(); riv = motor(); const s = loop(), f = flt('bandpass', 700, .6), g = gain(0); s.connect(f).connect(g).connect(fx); wat = { f, g }; s.start();
  setInterval(seq, 60);
}
export function apply() { if (!ac) return; fx.gain.value = vol.fx; mus.gain.value = vol.mus * .5; }
export const suspend = on => { if (ac) on ? ac.suspend() : ac.resume(); };
const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; }, flt = (t, f, q = 1) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }, loop = () => { const s = ac.createBufferSource(); s.buffer = nz; s.loop = true; return s; };
function motor() { const a = ac.createOscillator(), b = ac.createOscillator(), l = ac.createOscillator(), lg = gain(.35), am = gain(.6), f = flt('lowpass', 420, 2), g = gain(0), p = ac.createStereoPanner(); a.type = 'sawtooth'; b.type = 'square'; l.type = 'square'; l.connect(lg).connect(am.gain); const bg = gain(.35); a.connect(am); b.connect(bg).connect(am); am.connect(f).connect(g).connect(p).connect(fx); a.start(); b.start(); l.start(); return { a, b, l, f, g, p }; }
export function engine(sp, boost, air, on, rs = 0, rd = 99, pan = 0) {
  if (!ac) return; const t = ac.currentTime, set = (m, s, v, b) => { const h = 38 + s * 2.6 + (b ? 34 : 0); m.a.frequency.setTargetAtTime(h, t, .06); m.b.frequency.setTargetAtTime(h * .5, t, .06); m.l.frequency.setTargetAtTime(7 + s * .75, t, .06); m.f.frequency.setTargetAtTime(260 + s * 26 + (b ? 700 : 0), t, .08); m.g.gain.setTargetAtTime(v, t, .08); };
  set(eng, sp * (air ? 1.35 : 1), on ? .13 + (boost ? .05 : 0) : 0, boost); set(riv, rs, on ? .11 * Math.max(0, 1 - rd / 28) : 0, false); riv.p.pan.setTargetAtTime(pan, t, .1); wat.g.gain.setTargetAtTime(on && !air ? Math.min(.17, sp * .0055) : .012, t, .1); wat.f.frequency.setTargetAtTime(420 + sp * 34, t, .1);
}
function tone(f, t0, d, v, type = 'sine', f2 = f, dst = fx, a = .004) { const o = ac.createOscillator(), g = gain(0); o.type = type; o.frequency.setValueAtTime(f, t0); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + d); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(.0005, t0 + d); o.connect(g).connect(dst); o.start(t0); o.stop(t0 + d + .03); }
function noise(t0, d, v, type, f, q = 1, f2 = f, dst = fx) { const s = loop(), b = flt(type, f, q), g = gain(0); b.frequency.setValueAtTime(f, t0); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t0 + d); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.0005, t0 + d); s.connect(b).connect(g).connect(dst); s.start(t0, Math.random()); s.stop(t0 + d + .03); }
const clonk = (t, v, f = 620) => [1, 2.76, 5.4, 8.1].forEach((k, i) => tone(f * k, t, .5 / (i + 1), v / (i * 1.6 + 1)));
const quack = (t, v, f = 520) => { tone(f, t, .13, v, 'sawtooth', f * .7); tone(f * 1.9, t, .1, v * .4, 'square', f * 1.2); };
const SFX = {
  golpe: (t, v) => { clonk(t, .22 * v, 480 + Math.random() * 200); noise(t, .16, .3 * v, 'lowpass', 900); }, tina: (t, v) => { clonk(t, .26 * v, 340 + Math.random() * 90); tone(110, t, .16, .4 * v, 'sine', 50); }, agua: (t, v) => { noise(t, .5, .5 * v, 'bandpass', 1500, .5, 350); tone(150, t, .2, .35 * v, 'sine', 45); },
  salto: t => { noise(t, .14, .14, 'highpass', 1400); tone(240, t, .1, .12, 'sine', 420); }, carga: (t, v) => tone(330 * v, t, .16, .16, 'triangle', 660 * v), turbo: t => { noise(t, .7, .4, 'bandpass', 500, .8, 3200); tone(140, t, .5, .22, 'sawtooth', 460); }, chorro: t => { noise(t, .5, .4, 'bandpass', 900, .7, 3600); tone(420, t, .22, .12, 'triangle', 980); },
  caja: t => { [660, 880, 1320].forEach((f, i) => tone(f, t + i * .05, .18, .14, 'triangle')); noise(t, .35, .13, 'highpass', 4500); }, listo: t => { tone(880, t, .1, .14, 'triangle'); tone(1175, t + .07, .2, .14, 'triangle'); }, tic: t => tone(1300, t, .03, .07, 'square'),
  pato: (t, v) => { quack(t, .24 * v); quack(t + .15, .2 * v, 560); }, jabon: (t, v) => { tone(300, t, .5, .22 * v, 'sine', 1500); tone(900, t + .1, .35, .12 * v, 'sine', 300); }, burbuja: t => { tone(260, t, .3, .2, 'sine', 780); tone(520, t + .08, .3, .12, 'sine', 1100); }, pop: (t, v) => { tone(900, t, .07, .3 * v, 'sine', 1900); noise(t, .06, .3 * v, 'highpass', 2500); }, ola: (t, v) => { noise(t, 1.7, .7 * v, 'lowpass', 220, .7, 1500); tone(60, t, 1.2, .4 * v, 'sine', 95); }, destapador: (t, v) => { tone(130, t, .16, .4 * v, 'sine', 520); noise(t + .1, .1, .3 * v, 'bandpass', 1000, 4, 2600); }, giro: (t, v) => { for (let i = 0; i < 6; i++) tone(700 - i * 70, t + i * .11, .1, .11 * v, 'triangle', 900 - i * 70); },
  tres: t => { tone(523, t, .25, .3, 'triangle'); tone(1046, t, .4, .14); }, ya: t => { [784, 1047, 1319, 1568].forEach(f => tone(f, t, .8, .15, 'triangle')); noise(t, .6, .25, 'bandpass', 800, .6, 4000); }, vuelta: t => [784, 988, 1175].forEach((f, i) => tone(f, t + i * .09, .25, .18, 'triangle')), ultima: t => [784, 784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * .1, .25, .2, 'triangle')),
  gana: t => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, t + i * .13, .35, .2, 'triangle'); tone(f / 2, t + i * .13, .3, .12, 'square'); }), pierde: t => [392, 370, 349, 330].forEach((f, i) => tone(f, t + i * .24, i === 3 ? .8 : .24, .16, 'sawtooth', i === 3 ? 290 : f)), boton: t => { tone(620, t, .06, .13, 'sine', 940); }, guante: t => { tone(300, t, .16, .22, 'sine', 90); noise(t, .1, .22, 'bandpass', 700, 3); },
};
export const HORNS = [[440, 554], [130, 164], [620, 780], [300, 220], [196, 247], [820, 640], [262, 330], [349, 440]];
export function horn(c, v = 1) { if (ac) { const t = ac.currentTime, [a, b] = HORNS[c]; tone(a, t, .34, .15 * v, 'sawtooth', a * .97); tone(b, t, .34, .12 * v, 'square', b * .97); } }
export function sfx(k, v = 1) { if (!ac || v < .04) return; const t = ac.currentTime; if (t - (N[k] || -9) < .06) return; N[k] = t; SFX[k]?.(t, Math.min(1, v)); }

// Surf playero: 16 compases, bajo caminante, rasgueo a contratiempo y marimba
const CH = 'C A F G C A F G F C D G F G C C'.split(' '), RO = { C: 48, A: 45, F: 41, G: 43, D: 50 }, TR = { C: [60, 64, 67], A: [57, 60, 64], F: [57, 60, 65], G: [59, 62, 67], D: [60, 62, 66] };
const ME = '76 . 79 . 81 79 76 .|72 . 76 . 81 . 79 76|77 . 81 . 84 81 77 .|74 . 79 . 83 . 81 79|76 76 . 79 . 81 . 84|84 . 83 81 . 76 . .|81 . 81 84 . 81 77 .|79 . . . 71 72 74 .|81 . 77 . 81 . 84 .|79 . 76 . 79 . 84 .|78 . 81 . 86 . 84 81|83 . . 79 81 83 . .|84 . 81 . 77 . 81 .|83 . 79 . 74 . 79 .|84 . 79 . 76 . 79 .|72 . . . . . . .'.split('|').map(b => b.split(' ').map(n => +n || 0));
let st = 0, nt = 0, mode = 0; export const music = m => { mode = m; }; const hz = n => 440 * 2 ** ((n - 69) / 12);
function seq() {
  if (ac.state !== 'running') return; if (nt < ac.currentTime) nt = ac.currentTime + .05;
  while (nt < ac.currentTime + .25) {
    const bpm = mode === 2 ? 178 : mode === 1 ? 158 : 126, e8 = 30 / bpm, i = st % 8, bar = Math.floor(st / 8) % 16, c = CH[bar], t = nt + (i % 2 ? e8 * .14 : 0), full = mode > 0;
    if (i % 2 === 0) tone(hz(RO[c] + [0, 7, 12, 7][i / 2]), t, e8 * 1.7, .34, 'triangle', undefined, mus, .01); else for (const n of TR[c]) tone(hz(n + 12), t, .09, full ? .05 : .03, 'square', undefined, mus);
    const n = ME[bar][i]; if (n) { tone(hz(n), t, .32, .2, 'sine', undefined, mus); tone(hz(n + 24), t, .08, .05, 'sine', undefined, mus); if (full) tone(hz(n - 12), t, .2, .035, 'sawtooth', undefined, mus); }
    if (full) { if (i % 4 === 0) tone(130, t, .16, .5, 'sine', 42, mus); if (i % 4 === 2 || (bar % 4 === 3 && i > 5)) noise(t, .13, .2, 'bandpass', 1900, .7, 1900, mus); noise(t, .035, i % 2 ? .09 : .05, 'highpass', 7500, 1, 7500, mus); } else if (i % 4 === 2) noise(t, .05, .05, 'highpass', 5000, 1, 5000, mus);
    st++; nt += e8;
  }
}
