// Las 36 cartas. Cada figura tiene un solo número (fuerza: lo que aguanta y con lo que choca),
// un dibujo de casillas donde golpea y, como mucho, una maña.
export const PAT = {
  nada: [],
  cruz: [[0, -1], [1, 0], [0, 1], [-1, 0]],
  aspa: [[-1, -1], [1, -1], [1, 1], [-1, 1]],
  corro: [[0, -1], [1, 0], [0, 1], [-1, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]],
  lejos: [[0, -2], [2, 0], [0, 2], [-2, 0]],
  caballo: [[1, -2], [2, -1], [2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2]],
  linea: [[0, -1], [1, 0], [0, 1], [-1, 0], [0, -2], [2, 0], [0, 2], [-2, 0]],
};
// Texto corto de cada maña (va en la carta) y su explicación (va en la carta ampliada)
export const TRAITS = {
  alas: ['Vuela 2', 'Su paso llega a dos casillas.'],
  coraza: ['Coraza', 'Cada ronda aguanta 1 de daño sin arrugarse.'],
  brota: ['Crece', 'Gana 1 de fuerza cada ronda, hasta 5. Tiene raíz: ni camina ni la empujan.'],
  crece: ['Crece', 'Gana 1 de fuerza cada ronda, hasta 5.'],
  cura: ['Cuida', 'Al acabar la ronda alisa 1 a tus figuras vecinas.'],
  espinas: ['Pincha', 'Quien la golpea o choca con ella pierde 1.'],
  espejo: ['Refleja', 'Devuelve el golpe a quien se lo dio.'],
  empuje: ['Empuja', 'Aparta una casilla a quien golpea. Si no cabe, 1 más de daño.'],
  veloz: ['Primero', 'Golpea antes que las demás.'],
  libre: ['Paso gratis', 'Su paso no gasta el tuyo.'],
  roba: ['+1 carta', 'Al levantarse, tomas una carta más.'],
  tintero: ['+1 tinta', 'Te da 1 de tinta cada ronda.'],
  farolero: ['+1 luz', 'Sobre un farol gana 1 punto más.'],
  renace: ['Renace', 'La primera vez que cae, vuelve con 2 de fuerza.'],
  ladron: ['Hurta tinta', 'Si golpea a alguien, le quita 1 de tinta.'],
  pega: ['Atrapa', 'A quien golpea no lo deja dar pasos la ronda siguiente.'],
};
export const DECKS = [
  { n: 'Bandada', d: 'Rápida y ligera', x: 'Vuela de farol en farol y golpea desde lejos.' },
  { n: 'Arboleda', d: 'Paciente y firme', x: 'Echa raíces, crece y no se mueve de la luz.' },
  { n: 'Teatrillo', d: 'Tramposo y teatral', x: 'Papeles doblados, hurtos y sorpresas.' },
];
const fig = (id, n, d, c, f, p, h, tr) => ({ id, n, d, c, k: 'fig', f, p, h, tr: tr || null });
const act = (k, id, n, d, c, tx, long, area) => ({ id, n, d, c, k, f: 0, p: 'nada', h: 0, tr: null, tx, long, area });
export const CARDS = [
  // Bandada
  fig('gorrion', 'Gorrión', 0, 1, 2, 'cruz', 1, 'alas'),
  fig('mariposa', 'Mariposa', 0, 1, 2, 'nada', 0, 'farolero'),
  fig('golondrina', 'Golondrina', 0, 2, 3, 'lejos', 1, 'alas'),
  fig('colibri', 'Colibrí', 0, 2, 3, 'cruz', 1, 'veloz'),
  fig('libelula', 'Libélula', 0, 2, 3, 'aspa', 1, 'libre'),
  fig('cometa', 'Cometa', 0, 2, 3, 'lejos', 1, 'roba'),
  fig('grulla', 'Grulla', 0, 3, 4, 'aspa', 1, 'alas'),
  fig('garza', 'Garza', 0, 3, 4, 'caballo', 1),
  fig('halcon', 'Halcón', 0, 4, 5, 'aspa', 2, 'alas'),
  fig('fenix', 'Fénix', 0, 5, 5, 'corro', 1, 'renace'),
  act('gesto', 'rafaga', 'Ráfaga', 0, 1, 'Aparta', 'Empuja a los rivales que rodean la casilla elegida. Si no caben, pierden 1.', 'corro'),
  act('gesto', 'plumas', 'Plumas', 0, 1, '1 de daño', 'Quita 1 a los rivales de la casilla y de sus cuatro vecinas.', 'cruz'),
  // Arboleda
  fig('caracol', 'Caracol', 1, 1, 2, 'nada', 0, 'coraza'),
  fig('bambu', 'Bambú', 1, 1, 2, 'nada', 0, 'brota'),
  fig('erizo', 'Erizo', 1, 2, 3, 'nada', 0, 'espinas'),
  fig('nenufar', 'Nenúfar', 1, 2, 1, 'nada', 0, 'tintero'),
  fig('rana', 'Rana', 1, 2, 3, 'cruz', 1),
  fig('ciervo', 'Ciervo', 1, 3, 4, 'aspa', 1, 'cura'),
  fig('carpa', 'Carpa', 1, 3, 3, 'cruz', 1, 'crece'),
  fig('tortuga', 'Tortuga', 1, 3, 3, 'cruz', 1, 'coraza'),
  fig('jabali', 'Jabalí', 1, 4, 5, 'cruz', 1, 'empuje'),
  fig('oso', 'Oso', 1, 5, 6, 'cruz', 2),
  act('gesto', 'rocio', 'Rocío', 1, 1, '+3 fuerza', 'Suma 3 de fuerza a tu figura de esa casilla.', 'uno'),
  act('gesto', 'primavera', 'Primavera', 1, 3, 'Todas +1', 'Suma 1 de fuerza a todas tus figuras.', 'todo'),
  // Teatrillo
  fig('raton', 'Ratón', 2, 1, 2, 'cruz', 1, 'roba'),
  fig('murcielago', 'Murciélago', 2, 2, 3, 'aspa', 1, 'alas'),
  fig('gato', 'Gato', 2, 2, 3, 'caballo', 1, 'libre'),
  fig('zorro', 'Zorro', 2, 3, 3, 'aspa', 1, 'ladron'),
  fig('arana', 'Araña', 2, 3, 3, 'corro', 1, 'pega'),
  fig('espejo', 'Máscara', 2, 3, 4, 'nada', 0, 'espejo'),
  fig('dragon', 'Dragón', 2, 5, 6, 'linea', 1, 'empuje'),
  act('secreto', 'cepo', 'Cepo', 2, 1, '3 de daño', 'Queda doblado. El rival que pise la casilla pierde 3.', 'uno'),
  act('secreto', 'remolino', 'Remolino', 2, 2, 'A la mano', 'Queda doblado. El rival que pise vuelve a la mano de su dueño.', 'uno'),
  act('secreto', 'cambiazo', 'Cambiazo', 2, 3, 'Es tuya', 'Queda doblado. El rival que pise pasa a ser tuyo.', 'uno'),
  act('gesto', 'tijeras', 'Tijeras', 2, 2, '3 de daño', 'Quita 3 al rival de esa casilla.', 'uno'),
  act('gesto', 'telon', 'Telón', 2, 2, 'A salvo', 'Esta ronda ningún golpe ni gesto daña a tus figuras.', 'todo'),
];
CARDS.forEach((c, i) => { c.i = i; });
export const IX = Object.fromEntries(CARDS.map(c => [c.id, c.i]));
export const deckOf = d => CARDS.filter(c => c.d === d).map(c => c.i);
export const textOf = c => c.tr ? TRAITS[c.tr][0] : c.tx || '';
export const longOf = c => c.long || (c.tr ? TRAITS[c.tr][1] : 'Sin mañas: fuerza y ya.');
