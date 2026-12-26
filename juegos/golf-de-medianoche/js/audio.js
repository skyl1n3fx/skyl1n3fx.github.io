// Todo el sonido se sintetiza: madera, latón, paño, campanillas y un vals nocturno de caja de música.
let ac, out, mus, fx, nz, roll, rv; const N = {};
export const vol = { fx: .8, mus: .5 };
export function start() {
  if (ac) { if (ac.state === 'suspended' && !held) ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; out.connect(ac.destination); fx = gain(1); fx.connect(out); mus = gain(1); mus.connect(out);
  nz = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Eco de sala grande
  const ir = ac.createBuffer(2, ac.sampleRate * 1.9, ac.sampleRate); for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * (1 - i / b.length) ** 3.2; } rv = ac.createConvolver(); rv.buffer = ir; const rg = gain(.2), s2 = gain(.16); rv.connect(out); fx.connect(rg).connect(rv); mus.connect(s2).connect(rv);
  const s = loop(), f = flt('bandpass', 420, .8), g = gain(0); s.connect(f).connect(g).connect(fx); s.start(); roll = { f, g }; apply(); setInterval(seq, 60);
}
let held = false; export function apply() { if (!ac) return; fx.gain.value = vol.fx; mus.gain.value = vol.mus * .55; }
export const suspend = on => { held = on; if (ac) on ? ac.suspend() : ac.resume(); };
const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; }, flt = (t, f, q = 1) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }, loop = () => { const s = ac.createBufferSource(); s.buffer = nz; s.loop = true; return s; };
export function rolling(v, on) { if (!ac) return; const t = ac.currentTime; roll.g.gain.setTargetAtTime(on ? Math.min(.2, v * .026) : 0, t, .05); roll.f.frequency.setTargetAtTime(260 + v * 95, t, .05); }
function tone(f, t0, d, v, type = 'sine', f2 = f, dst = fx, a = .003) { const o = ac.createOscillator(), g = gain(0); o.type = type; o.frequency.setValueAtTime(f, t0); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + d); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(.0004, t0 + d); o.connect(g).connect(dst); o.start(t0); o.stop(t0 + d + .03); }
function noise(t0, d, v, type, f, q = 1, f2 = f, dst = fx) { const s = loop(), b = flt(type, f, q), g = gain(0); b.frequency.setValueAtTime(f, t0); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t0 + d); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.0004, t0 + d); s.connect(b).connect(g).connect(dst); s.start(t0, Math.random()); s.stop(t0 + d + .03); }
const bell = (f, t, v, d = .9, dst = fx) => { tone(f, t, d, v, 'sine', f, dst); tone(f * 3, t, d * .45, v * .28, 'sine', f * 3, dst); tone(f * 5.4, t, d * .2, v * .14, 'sine', f * 5.4, dst); };
const SFX = {
  golpe: (t, v) => { noise(t, .035, .7 * v, 'bandpass', 2400, 1.1); tone(780, t, .07, .5 * v, 'triangle', 330); tone(210, t, .12, .5 * v, 'sine', 85); if (v > .7) noise(t, .22, .16, 'bandpass', 900, .7, 300); },
  madera: (t, v) => { tone(330 + Math.random() * 90, t, .09, .5 * v, 'triangle', 170); tone(740, t, .04, .22 * v, 'sine', 500); noise(t, .03, .35 * v, 'bandpass', 1500, 1); },
  laton: (t, v) => { bell(620 + Math.random() * 240, t, .2 * v, .6); noise(t, .03, .3 * v, 'highpass', 3000); },
  bola: (t, v) => { tone(1650, t, .05, .42 * v, 'sine', 1250); tone(2900, t, .03, .2 * v); noise(t, .02, .35 * v, 'highpass', 3500); },
  piso: (t, v) => { tone(150, t, .1, .5 * v, 'sine', 65); noise(t, .06, .22 * v, 'lowpass', 700); },
  hoyo: (t, v) => { [0, .07, .125, .165].forEach((d, i) => { tone(520 - i * 60, t + d, .06, (.45 - i * .08) * v, 'triangle', 300); noise(t + d, .02, .25 * v, 'bandpass', 1900, 1); }); [659, 784, 988, 1319].forEach((f, i) => bell(f, t + .2 + i * .075, .17 * v)); },
  hoyoAjeno: (t, v) => { [0, .07, .125].forEach((d, i) => tone(480 - i * 60, t + d, .06, .28 * v, 'triangle', 280)); bell(784, t + .2, .08 * v); },
  as: t => { [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => bell(f, t + .15 + i * .07, .2, 1.4)); [262, 330, 392].forEach(f => tone(f, t + .6, 1.3, .12, 'sawtooth', f, fx, .05)); noise(t + .6, 1.4, .14, 'highpass', 5200); },
  labio: t => { tone(900, t, .1, .2, 'triangle', 1300); tone(300, t + .06, .1, .25, 'triangle', 200); }, cae: t => { tone(620, t, .5, .22, 'triangle', 120); noise(t + .42, .12, .3, 'lowpass', 500); },
  cuadro: (t, v) => { [440, 554, 740, 988].forEach((f, i) => tone(f, t + i * .035, .4, .13 * v, 'sine', f * 1.5)); noise(t, .4, .22 * v, 'bandpass', 500, 1.5, 3600); }, turbo: t => { noise(t, .5, .32, 'bandpass', 400, 1, 3200); tone(180, t, .45, .2, 'sawtooth', 620); },
  resorte: (t, v) => { for (let i = 0; i < 5; i++) tone(240 + i * 90, t + i * .035, .16, .2 * v, 'triangle', 520 + i * 130); }, niebla: (t, v) => { noise(t, 1.5, .3 * v, 'lowpass', 250, .5, 1100); tone(196, t, 1.2, .1 * v, 'sine', 147, fx, .3); }, pesada: (t, v) => { tone(120, t, .5, .6 * v, 'sine', 42); bell(210, t, .24 * v, 1.2); noise(t, .1, .4 * v, 'lowpass', 500); }, iman: (t, v) => { for (let i = 0; i < 9; i++) tone(150 + (i % 2) * 40, t + i * .06, .09, .16 * v, 'square', 210); tone(90, t, .8, .2 * v, 'sawtooth', 180); },
  cuenta: t => bell(660, t, .16, .3), ya: t => { [523, 659, 784].forEach(f => bell(f * 2, t, .13, 1)); noise(t, .3, .16, 'bandpass', 1800, .8, 4200); }, prisa: t => { tone(1900, t, .025, .13, 'square'); tone(1300, t + .09, .02, .05, 'square'); }, boton: t => { tone(520, t, .05, .16, 'triangle', 760); noise(t, .02, .1, 'highpass', 4000); }, papel: t => { noise(t, .26, .32, 'highpass', 1800, .7, 5200); noise(t + .05, .2, .22, 'bandpass', 3000, .7); }, cara: t => { tone(700, t, .07, .13, 'sine', 1000); tone(1000, t + .07, .09, .11, 'sine', 1300); }, sala: t => { [392, 494, 587].forEach((f, i) => bell(f * 2, t + i * .1, .11, .9)); }, reloj: t => { [0, .55, 1.1].forEach(d => { bell(262, t + d, .28, 2.2); tone(131, t + d, 1.6, .16); }); },
  gana: t => [523, 659, 784, 1047, 988, 1047, 1319, 1568].forEach((f, i) => { bell(f, t + i * .14, .2, .9); tone(f / 2, t + i * .14, .2, .08, 'triangle'); }), pierde: t => [440, 415, 392, 330].forEach((f, i) => bell(f, t + i * .22, .16, i === 3 ? 1.6 : .5)),
};
export function sfx(k, v = 1) { if (!ac || ac.state !== 'running' || v < .04) return; const t = ac.currentTime; if (t - (N[k] || -9) < .045) return; N[k] = t; SFX[k]?.(t, Math.min(1, v)); }

// Vals nocturno en re menor, 24 compases: contrabajo en pizzicato, celesta y clarinete tímido
const CH = 'Dm Dm Gm Dm A7 A7 Dm A7 Dm Dm Gm Gm C7 F A7 Dm Bb Bb F F Gm Dm A7 Dm'.split(' '), RO = { Dm: 38, Gm: 43, A7: 45, C7: 36, F: 41, Bb: 46 }, TR = { Dm: [62, 65, 69], Gm: [62, 67, 70], A7: [61, 64, 67], C7: [60, 64, 70], F: [60, 65, 69], Bb: [62, 65, 70] };
const ME = '74 . 77|81 . 77|79 78 79|77 . .|76 . 73|69 73 76|74 . .|. 69 73|74 . 77|81 . 86|84 82 79|82 . .|79 . 76|72 76 79|77 76 73|74 . .|82 . 81|82 86 .|81 . 77|84 . .|82 79 74|77 74 69|73 76 79|74 . .'.split('|').map(b => b.split(' ').map(n => +n || 0));
let st = 0, nt = 0, mode = 0; export const music = m => { mode = m; }; const hz = n => 440 * 2 ** ((n - 69) / 12);
function seq() {
  if (ac.state !== 'running') return; if (nt < ac.currentTime) nt = ac.currentTime + .05;
  while (nt < ac.currentTime + .25) {
    const beat = 60 / (mode === 2 ? 178 : mode === 1 ? 148 : 126), i = st % 3, bar = Math.floor(st / 3) % 24, rep = Math.floor(st / 72) % 2, c = CH[bar], t = nt;
    if (i === 0) { tone(hz(RO[c]), t, .5, .5, 'triangle', hz(RO[c]) * .995, mus); tone(hz(RO[c]) * 2, t, .1, .1, 'sine', undefined, mus); } else for (const n of TR[c]) { tone(hz(n), t, .16, .075, 'triangle', undefined, mus); }
    const n = ME[bar][i]; if (n) { bell(hz(n + (rep ? 0 : 12)), t, .13, .8, mus); if (rep) { tone(hz(n - 12), t, beat * 1.3, .05, 'square', undefined, mus, .04); } } else if (mode && i === 1) bell(hz(TR[c][bar % 3] + 24), t + beat / 2, .035, .4, mus);
    if (mode) { noise(t, .03, i ? .05 : .025, 'highpass', 7000, 1, 7000, mus); if (mode === 2) { noise(t + beat / 2, .02, .05, 'highpass', 8000, 1, 8000, mus); if (!i) tone(70, t, .14, .4, 'sine', 45, mus); } }
    st++; nt += beat;
  }
}
