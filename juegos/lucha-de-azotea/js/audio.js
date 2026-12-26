// Todo el sonido se sintetiza: golpes, campana, público y una cumbia de feria.
export class Sound {
  constructor(set) { this.set = set; this.cheerV = 0; this.last = {}; }
  start() {
    if (this.a) { if (this.a.state === 'suspended') this.a.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const a = this.a = new AC(), c = a.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.connect(a.destination); this.out = a.createGain(); this.out.connect(c); this.sfx = a.createGain(); this.mus = a.createGain(); this.sfx.connect(this.out); this.mus.connect(this.out);
    const n = this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // rumor del público: ruido filtrado en la zona de la voz
    this.crowd = a.createGain(); this.crowd.gain.value = 0; for (const [f, q, g] of [[520, 1.2, .5], [1150, 1.6, .35], [2300, 2, .12]]) { const s = a.createBufferSource(); s.buffer = n; s.loop = true; s.playbackRate.value = .7 + Math.random() * .4; const b = a.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const k = a.createGain(); k.gain.value = g; const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = .7 + Math.random() * 2; lg.gain.value = g * .4; l.connect(lg).connect(k.gain); l.start(); s.connect(b).connect(k).connect(this.crowd); s.start(0, Math.random()); } this.crowd.connect(this.sfx);
    this.vol(); this.next = a.currentTime + .1; this.step = 0; this.timer = setInterval(() => this.music(), 60);
    document.addEventListener('visibilitychange', () => { this.out.gain.setTargetAtTime(document.hidden ? 0 : 1, a.currentTime, .05); });
  }
  vol() { if (!this.a) return; const t = this.a.currentTime; this.sfx.gain.setTargetAtTime(this.set.sfx ** 2 * 1.1, t, .03); this.mus.gain.setTargetAtTime(this.set.mus ** 2 * .55, t, .05); }
  env(g, t, v, d, at = .002) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + at + d); }
  tone(f0, f1, d, v, type = 'sine', t = this.a.currentTime, to = this.sfx, at) { const o = this.a.createOscillator(), g = this.a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); this.env(g, t, v, d, at); o.connect(g).connect(to); o.start(t); o.stop(t + d + .05); }
  hiss(f0, f1, d, v, q = 1, type = 'bandpass', t = this.a.currentTime, to = this.sfx, at) { const s = this.a.createBufferSource(), b = this.a.createBiquadFilter(), g = this.a.createGain(); s.buffer = this.noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); this.env(g, t, v, d, at); s.connect(b).connect(g).connect(to); s.start(t, Math.random() * 1.5); s.stop(t + d + .05); }
  bell(n = 1) { if (!this.a) return; for (let k = 0; k < n; k++) { const t = this.a.currentTime + k * .24; for (const [f, v, d] of [[880, .3, 1.5], [1318, .2, 1.1], [2217, .16, .8], [3520, .09, .4]]) this.tone(f, f * .998, d, v, 'sine', t); this.hiss(4000, 2500, .03, .4, .7, 'highpass', t); } }
  cheer(v) { this.cheerV = Math.max(this.cheerV, v); }
  tick(dt) { if (!this.a) return; this.cheerV = Math.max(.12, this.cheerV - dt * .5); this.crowd.gain.setTargetAtTime(this.quiet ? .02 : this.cheerV * .5, this.a.currentTime, .08); }
  ui(k = 0) { if (!this.a) return; if (k) { this.tone(160, 70, .12, .5, 'triangle'); this.hiss(1800, 500, .07, .35); } else this.hiss(2600, 1600, .03, .12, 2); }
  event(e, me) {
    if (!this.a) return; const [t, id, , , a] = e, now = this.a.currentTime, k = t + (t === 'hit' ? id : ''); if (now - (this.last[k] || 0) < .035) return; this.last[k] = now; const mine = id === me, m = mine ? 1 : .6, r = .92 + Math.random() * .16;
    if (t === 'hit') { const p = Math.min(1, a / 1400); this.tone(190 * r - p * 60, 42, .1 + p * .25, .6 + p * .5, 'sine'); this.hiss(1500 * r - p * 700, 260, .07 + p * .14, .55 + p * .5, .8); if (p > .5) { this.tone(75, 32, .42, .8, 'triangle'); this.hiss(500, 120, .3, .5, .6, 'lowpass'); } this.cheer(p * 1.1); }
    else if (t === 'swing') this.hiss(a > 8 ? 700 : 1300, a > 8 ? 2400 : 3200, a > 8 ? .16 : .09, .2 * m, 1.6, 'bandpass', now, this.sfx, .02);
    else if (t === 'jump') { this.tone(210 * r, 430, .11, .16 * m, 'triangle'); this.hiss(700, 300, .06, .14 * m); } else if (t === 'dj') { this.tone(330 * r, 720, .12, .17 * m, 'triangle'); this.hiss(1400, 3200, .1, .1 * m); }
    else if (t === 'land') { this.tone(110, 50, .08, Math.min(.5, a / 1500) * m, 'sine'); this.hiss(420, 160, .06, .2 * m, .7, 'lowpass'); } else if (t === 'dodge') this.hiss(2600, 700, .16, .22 * m, 1.4);
    else if (t === 'rope') { for (let i = 0; i < 2; i++) this.tone(95 + i * 48, 190 + i * 96, .3, .34, i ? 'triangle' : 'sawtooth', now + i * .012); } else if (t === 'grab') this.hiss(900, 1900, .07, .14 * m); else if (t === 'held') { this.hiss(400, 200, .1, .5, .7, 'lowpass'); this.tone(240, 140, .12, .25, 'square'); }
    else if (t === 'throw') { this.hiss(500, 2600, .2, .32, 1.3, 'bandpass', now, this.sfx, .03); } else if (t === 'tank') { this.tone(130 * r, 82, .3, .5, 'triangle'); this.tone(310 * r, 240, .12, .2, 'square'); } else if (t === 'water') { this.hiss(2600, 300, .9, .9, .5); this.hiss(700, 120, .6, .7, .6, 'lowpass'); for (let i = 0; i < 7; i++) this.tone(500 + Math.random() * 900, 1500, .07, .12, 'sine', now + .1 + i * .07); this.cheer(1); }
    else if (t === 'boom') { this.hiss(1100, 90, .5, 1, .5, 'lowpass'); this.tone(120, 30, .5, .9); for (let i = 0; i < 9; i++) this.tone(900 + Math.random() * 1400, 900, .06, .12, 'triangle', now + .06 + i * .045); this.cheer(1.1); } else if (t === 'break') { this.hiss(2400, 700, .16, .5, .9); this.hiss(1200, 500, .1, .4, 1, 'bandpass', now + .07); }
    else if (t === 'pick') this.tone(420, 640, .07, .2 * m, 'square'); else if (t === 'candy') { this.tone(760, 760, .07, .2 * m, 'triangle'); this.tone(1140, 1140, .1, .2 * m, 'triangle', now + .07); }
    else if (t === 'spec') { if (a === 0) for (let i = 0; i < 6; i++) this.hiss(900, 2200, .11, .24 * m, 2, 'bandpass', now + .1 + i * .1, this.sfx, .04); else if (a === 3) { this.tone(1500, 2900, .1, .14 * m, 'sawtooth'); this.hiss(1500, 5200, .24, .3 * m, 2, 'bandpass', now + .06); } else if (a === 2) this.tone(120, 260, .3, .3 * m, 'triangle'); else this.hiss(1200, 2600, .12, .2 * m, 2); }
    else if (t === 'vapor') { this.tone(80, 28, .5, 1); this.hiss(3800, 900, .7, .6, .6, 'highpass'); this.cheer(.7); } else if (t === 'ko') { this.tone(90, 26, .8, 1, 'triangle'); this.hiss(900, 60, .9, 1, .5, 'lowpass'); this.hiss(3000, 500, .4, .4); this.cheer(1.6); } else if (t === 'resp' && mine) { this.tone(392, 392, .1, .18, 'triangle'); this.tone(587, 587, .16, .18, 'triangle', now + .1); } else if (t === 'gift') { this.tone(700, 1500, .3, .12, 'sine'); this.cheer(.4); } else if (t === 'chg' && mine) this.tone(90, 300, .9, .12, 'sawtooth');
  }
  // Cumbia en la menor, 16 pasos por compás
  music() {
    const a = this.a; if (!a || a.state !== 'running') return; if (this.next < a.currentTime - .3) this.next = a.currentTime + .05; const fast = this.fight ? 1 : 0, S = 60 / (92 + fast * 12) / 4;
    while (this.next < a.currentTime + .16) {
      const s = this.step++, t = this.next, q = s % 16, bar = (s >> 4) % 8, CH = [[45, 52, 57, 60, 64], [45, 52, 57, 60, 64], [43, 50, 55, 59, 62], [43, 50, 55, 59, 62], [41, 48, 53, 57, 60], [41, 48, 53, 57, 60], [40, 47, 52, 56, 59], [40, 47, 52, 56, 62]][bar], hz = m => 440 * 2 ** ((m - 69) / 12); this.next += S;
      if (q % 8 === 0) this.tone(hz(CH[0] - 0), hz(CH[0]), .3, .5, 'triangle', t, this.mus, .008); if (q % 8 === 4) this.tone(hz(CH[1]), hz(CH[1]), .16, .42, 'triangle', t, this.mus, .008); if (q % 8 === 6) this.tone(hz(CH[1] - 0), hz(CH[1]), .16, .36, 'triangle', t, this.mus, .008);
      if (q % 4 === 0) this.hiss(5200, 7600, .13, .13, 1.6, 'bandpass', t, this.mus, .05); else if (q % 4 > 1) this.hiss(7600, 6400, .035, .11, 2, 'bandpass', t, this.mus); // güira
      if (q === 0 || q === 8) this.tone(118, 48, .16, .5, 'sine', t, this.mus); if (q === 6 || q === 14 || q === 15) this.tone(q === 15 ? 330 : 250, 190, .1, .22, 'sine', t, this.mus);
      if (q % 8 === 2 || q % 8 === 6) for (const m of CH.slice(2)) this.tone(hz(m + 12), hz(m + 12), .09, .06, 'square', t, this.mus, .006); // teclado a contratiempo
      const L = (s >> 7) % 3; if (L) { const M = L === 1 ? [0, -1, 2, 3, -1, 4, 3, 2, -1, 2, 0, -1, 2, -1, -1, -1] : [4, -1, 4, 3, -1, 2, -1, 3, 4, -1, -1, 2, 3, 2, 0, -1], n = M[(q + (bar & 1) * 5) % 16]; if (n >= 0) { const m = [CH[2], CH[2] + 2, CH[3], CH[4], CH[2] + 12][n] + 12; for (const d of [.997, 1.004]) this.tone(hz(m) * d, hz(m) * d, S * 1.7, .055, 'sawtooth', t, this.mus, .015); } }
    }
  }
}
