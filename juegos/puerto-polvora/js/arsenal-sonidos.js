// Sonidos de las armas nuevas, con los mismos sintetizadores que audio.js
export const newSounds = (burst, tone) => ({
  shot4(d, t) { burst(d, t, 0.24, 3000, 0.4, 0.85, 'lowpass', 220); tone(d, t, 0.18, 240, 46, 0.75); burst(d, t, 0.025, 6200, 0.8, 0.4); tone(d, t + 0.2, 0.03, 1500, 1100, 0.07, 'square'); },
  shot5(d, t) { burst(d, t, 0.07, 3800, 0.6, 0.42, 'lowpass', 900); tone(d, t, 0.055, 330, 110, 0.3); burst(d, t + 0.022, 0.02, 4200, 5, 0.14); },
  shot6(d, t) { tone(d, t, 0.32, 196, 118, 0.5, 'triangle'); tone(d, t, 0.16, 590, 300, 0.16, 'sawtooth'); burst(d, t, 0.05, 1500, 2, 0.5); burst(d, t + 0.02, 0.35, 2600, 1.2, 0.22, 'bandpass', 700); },
  corte(d, t) { burst(d, t, 0.17, 900, 1.6, 0.5, 'bandpass', 4600); burst(d, t + 0.05, 0.12, 5200, 4, 0.12, 'bandpass', 2600); },
  tajo(d, t) { burst(d, t, 0.09, 1500, 1, 0.55, 'lowpass', 300); tone(d, t, 0.1, 260, 90, 0.35, 'triangle'); tone(d, t, 0.12, 3100, 2500, 0.06); },
  clava(d, t) { burst(d, t, 0.07, 800, 1.5, 0.6); tone(d, t, 0.26, 155, 140, 0.22, 'triangle'); },
  lanza(d, t) { tone(d, t, 0.05, 2700, 2300, 0.12, 'triangle'); burst(d, t + 0.09, 0.16, 700, 1.2, 0.3, 'bandpass', 2000); },
  rebote(d, t) { tone(d, t, 0.07, 1250, 820, 0.18, 'triangle'); burst(d, t, 0.04, 2100, 3, 0.22); },
});
