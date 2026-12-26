// Datos del juego: controles, luchadores, golpes, objetos y azoteas. Sin DOM.
// Unidades: píxeles del mundo, y hacia abajo, 60 pasos por segundo.
export const B = { L: 1, R: 2, U: 4, D: 8, J: 16, H: 32, G: 64, E: 128, S: 256 }, INPUT_MAX = 511;
export const ST = { FREE: 0, ATK: 1, CHG: 2, DODGE: 3, GRAB: 4, HOLD: 5, HELD: 6, HURT: 7, SPEC: 8, LEDGE: 9, DEAD: 10, RESP: 11, OUT: 12 };
export const BLAST = { l: -1180, r: 1180, t: -1000, b: 560 };

export const FIGHTERS = [
  { key: 'trompo', name: 'Trompo Loco', kind: 'Equilibrado', bio: 'Aprendió a pelear girando en la feria. Nunca se ha mareado, o eso dice.',
    sp: 'Remolino', spDesc: 'Gira y arrastra a todo el que toque. Dale dirección mientras da vueltas.',
    speed: 1, air: 1, jump: 1, weight: 0.99, pow: 0.98, w: 46, h: 94, cd: 300, stats: [3, 3, 3] },
  { key: 'chancla', name: 'Doña Chancla', kind: 'Distancia', bio: 'Tres décadas de puntería. La chancla siempre vuelve, y vuelve enojada.',
    sp: 'Chancla que vuelve', spDesc: 'Lanza la chancla en línea recta: pega al ir y también al regresar.',
    speed: 0.95, air: 1.02, jump: 1, weight: 0.98, pow: 1, w: 44, h: 92, cd: 200, stats: [3, 3, 3] },
  { key: 'tamal', name: 'Gran Tamal', kind: 'Peso pesado', bio: 'Envuelto en hoja y recién salido de la olla. Cae despacio pero cae.',
    sp: 'Sentón de vapor', spDesc: 'Salta y se deja caer: la onda de vapor manda a volar a los de alrededor.',
    speed: 0.86, air: 0.9, jump: 0.98, weight: 1.145, pow: 1.085, w: 62, h: 104, cd: 320, stats: [5, 1, 5] },
  { key: 'colibri', name: 'La Colibrí', kind: 'Veloz', bio: 'Pesa lo que un suspiro y pica como avispa. Si parpadeas, ya te pegó.',
    sp: 'Picada', spDesc: 'Sale disparada hacia donde apuntes, incluso hacia arriba para volver a la azotea.',
    speed: 1.2, air: 1.18, jump: 1.05, weight: 0.945, pow: 1.005, w: 40, h: 86, cd: 230, stats: [2, 5, 1] },
];

// st: anticipación, ac: cuadros activos, tot: total. ang en grados (0 al frente, 90 arriba, -90 abajo).
export const ATK = [
  { n: 'jab1', st: 4, ac: 3, tot: 15, dmg: 3, kb: 190, kg: 60, ang: 35, x: 46, y: -62, r: 27, lunge: 90 },
  { n: 'jab2', st: 4, ac: 3, tot: 16, dmg: 3, kb: 200, kg: 70, ang: 40, x: 50, y: -64, r: 27, lunge: 120 },
  { n: 'jab3', st: 6, ac: 4, tot: 27, dmg: 5, kb: 380, kg: 420, ang: 42, x: 54, y: -52, r: 32, lunge: 200 },
  { n: 'lazo', st: 8, ac: 5, tot: 29, dmg: 9, kb: 400, kg: 620, ang: 36, x: 52, y: -68, r: 33, lunge: 420 },
  { n: 'gancho', st: 6, ac: 6, tot: 28, dmg: 8, kb: 440, kg: 560, ang: 84, x: 22, y: -106, r: 38, lunge: 0 },
  { n: 'barrida', st: 6, ac: 4, tot: 24, dmg: 6, kb: 330, kg: 330, ang: 66, x: 52, y: -14, r: 28, lunge: 160 },
  { n: 'patada', st: 6, ac: 9, tot: 28, dmg: 8, kb: 370, kg: 560, ang: 38, x: 38, y: -40, r: 34, air: 1 },
  { n: 'tijera', st: 6, ac: 6, tot: 28, dmg: 8, kb: 400, kg: 560, ang: 82, x: 10, y: -110, r: 38, air: 1 },
  { n: 'codazo', st: 10, ac: 9, tot: 36, dmg: 10, kb: 360, kg: 520, ang: -78, x: 8, y: -4, r: 34, air: 1 },
  { n: 'cargado', st: 5, ac: 5, tot: 34, dmg: 11, kb: 460, kg: 720, ang: 38, x: 60, y: -62, r: 40, lunge: 380, heavy: 1 },
  { n: 'tiro', st: 7, ac: 1, tot: 24, dmg: 0, kb: 0, kg: 0, ang: 0, x: 0, y: 0, r: 0 },
  { n: 'silla', st: 9, ac: 5, tot: 32, dmg: 13, kb: 430, kg: 720, ang: 42, x: 66, y: -66, r: 42, lunge: 160, heavy: 1, air: 1 },
  { n: 'escalera', st: 11, ac: 9, tot: 38, dmg: 11, kb: 420, kg: 640, ang: 40, x: 84, y: -56, r: 54, lunge: 90, heavy: 1, air: 1 },
  { n: 'arroja', st: 6, ac: 1, tot: 22, dmg: 0, kb: 0, kg: 0, ang: 0, x: 0, y: 0, r: 0, air: 1 },
];
export const AI = Object.fromEntries(ATK.map((a, i) => [a.n, i]));

// Nombre de cada golpe en el cartel del remate. Del 0 al 13 son los de ATK; siguen los especiales y lo demás.
export const MOVES = ['Un manotazo', 'Un manotazo', 'Combo de tres', 'Lazo al cuello', 'Gancho al cielo', 'Barrida', 'Patada voladora', 'Tijera', 'Codazo en picada', 'Golpe cargado', '', 'Silletazo', 'Escalerazo', '',
  'Remolino', 'Chancla que vuelve', 'Sentón de vapor', 'Picada', 'Lanzamiento', 'Silla voladora', 'Escalera voladora', 'Piñatazo', 'Tinacazo', 'Choque de cuerpos'];
export const MV = { SPEC: 14, THROW: 18, SILLA: 19, ESCALERA: 20, PINATA: 21, TANK: 22, BODY: 23 };

// Duración total del especial de cada luchador (cuadros)
export const SPEC = [{ tot: 50 }, { tot: 30 }, { tot: 80 }, { tot: 26 }];

export const ITEMS = [
  { n: 'silla', name: 'Silla', uses: 3, dmg: 11, kb: 420, kg: 560, r: 26 },
  { n: 'pinata', name: 'Piñata', uses: 1, dmg: 17, kb: 520, kg: 720, r: 28 },
  { n: 'escalera', name: 'Escalera', uses: 4, dmg: 13, kb: 430, kg: 600, r: 34 },
  { n: 'dulce', name: 'Dulce', uses: 0, dmg: 0, kb: 0, kg: 0, r: 12 },
];

// solids: edificios (bajan hasta fuera de cuadro). plats: plataformas de un sentido; move = vaivén.
// hropes: cuerdas horizontales que rebotan. vropes: cuerdas del ring en los bordes.
export const STAGES = [
  { key: 'vecindad', name: 'Vecindad La Esperanza', note: 'Un ring armado entre tendederos',
    solids: [{ x: -520, y: 0, w: 1040 }],
    plats: [{ x: -390, y: -150, w: 210 }, { x: 180, y: -150, w: 210 }],
    hropes: [{ x1: -150, x2: 150, y: -262 }],
    vropes: [{ x: -486, top: -82, s: -1 }, { x: 486, top: -82, s: 1 }],
    tanks: [{ x: -285, y: -150 }, { x: 300, y: 0 }],
    spawns: [-380, 380, -230, 230, -80, 80] },
  { key: 'feria', name: 'Mercado de la Feria', note: 'Góndolas que suben y bajan',
    solids: [{ x: -440, y: 0, w: 880 }],
    plats: [{ x: -110, y: -285, w: 220 }, { x: -110, y: -140, w: 200, move: { ax: -290, ay: -40, per: 620, ph: 0 } }, { x: -90, y: -140, w: 200, move: { ax: 290, ay: 40, per: 620, ph: 0 } }],
    hropes: [{ x1: -650, x2: -480, y: 70 }, { x1: 480, x2: 650, y: 70 }],
    vropes: [],
    tanks: [{ x: 0, y: -285 }],
    spawns: [-330, 330, -200, 200, -70, 70] },
  { key: 'cine', name: 'Cine Estrella', note: 'Dos techos y una cuerda en medio',
    solids: [{ x: -620, y: 0, w: 480 }, { x: 140, y: 0, w: 480 }],
    plats: [{ x: -110, y: -170, w: 220 }, { x: -520, y: -150, w: 190 }, { x: 330, y: -150, w: 190 }],
    hropes: [{ x1: -140, x2: 140, y: 14 }],
    vropes: [],
    tanks: [{ x: -430, y: 0 }, { x: 430, y: -150 }],
    spawns: [-520, 520, -380, 380, -230, 230] },
];

export const EMOTES = ["(ง'̀-'́)ง", '(¬‿¬)', 'ヽ(°〇°)ﾉ', '(╥﹏╥)'];
export const cleanName = (n, max = 14) => (String(n ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max).trim() || 'Sin nombre');
