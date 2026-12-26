// Pictogramas recortados de cada estación: tablero, globos de aviso y ayuda.
import { Sheet, poly, blob, svg, join, box } from './paper.js';
const D = {
  patas: s => { s.line(svg('M9 5 L5 18 L11 30'), s.k, 5); s.line(svg('M23 5 L19 18 L25 30'), s.k, 5); s.line(svg('M7 31 l10 0 M21 31 l10 0 M4 5 l26 0'), s.k, 5); },
  caldera: s => s.tint(svg('M17 2 Q31 15 28 25 Q25 34 17 34 Q9 34 6 25 Q5 17 11 12 Q12 17 15 18 Q15 9 17 2 z'), s.k).tint(svg('M17 20 Q23 25 21 29 Q17 33 13 29 Q12 25 17 20 z'), s.b),
  canon: s => { s.line(svg('M9 28 L25 9'), s.k, 12); s.tint(blob(9, 27, 9, 9, 12), s.k); s.tint(blob(9, 27, 3.4, 3.4, 9), s.b); s.tint(blob(31, 4, 4, 4, 9), s.k); },
  red: s => { s.line(blob(20, 14, 11, 11, 14), s.k, 3.6); s.line(svg('M14 6 L14 22 M20 4 L20 24 M26 6 L26 22 M11 10 L30 10 M10 17 L30 17'), s.k, 1.7); s.line(svg('M12 22 L3 32'), s.k, 5); },
  paraguas: s => { s.tint(svg('M2 18 Q4 4 17 4 Q30 4 32 18 Q28 14 24.500 18 Q21 14 17 18 Q13 14 9.500 18 Q6 14 2 18 z'), s.k); s.line(svg('M17 16 L17 29 Q17 33 21 33 Q24 33 24 29'), s.k, 3.4); },
  reparar: s => { s.line(svg('M10 32 L22 14'), s.k, 5.500); s.tint(poly(12, 6, 26, 2, 33, 10, 29, 15, 24, 12, 18, 19, 11, 14), s.k); },
};
export function iconOf(key, color = '#2a1c18', back = '#f0dfb6', px = 48) { const s = new Sheet(-3, -3, 40, 41, px / 40); s.k = color; s.b = back; D[key](s); return s.c; }
export { join, box };
