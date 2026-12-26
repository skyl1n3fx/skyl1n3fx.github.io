# Garabatos vivos

Dibuja una criatura en 40 segundos, ponle patas y mira cómo cobra vida. Su forma y su peso son reales: el trazo se convierte en un cuerpo blando que corre, empuja y se cae por su cuenta. Fiesta para 2 a 8 en el navegador, sin servidor propio.

## Jugar

- **Jugar ahora** entra en una mesa pública abierta o abre una.
- **Crear sala** da un código de cinco letras y un enlace. Mientras llegan los demás ya se puede dibujar.
- **Entrar con código** y **Solo con bots** hacen lo que dicen.

Los bots, con garabatos inventados, completan seis criaturas y ceden su sitio a quien llega. Si no hay conexión, se juega con bots y se avisa.

| Control | Teclado y ratón | Táctil |
|---|---|---|
| Impulso (saltar, abalanzarse, tirar) | Espacio, W, flecha arriba o clic | Botón izquierdo o media pantalla izquierda |
| Acción (golpe, girar, clavar las patas) | X, D, flecha derecha, Mayús o clic derecho | Botón derecho o media pantalla derecha |
| Gestos | 1 a 4 | Los cuatro de abajo |
| Pausa y ajustes | Esc o P | Botón de pausa |
| En la mesa de dibujo | 1 a 4 útiles, Z deshacer, Espacio prueba el salto | Arrastrar piezas, o tocarlas para que se coloquen solas |

## Una partida

1. **Dibujo.** Cada trazo y cada pieza gastan tinta. Bolígrafo ligero, cera pesada. Quien no quiera dibujar elige una muestra y la retoca.
2. **Cuatro pruebas:** carrera de obstáculos, sumo sobre una goma que se gasta, salto de cuadernos con la tinta subiendo y tirón de cuerda al compás.
3. **Retoques** entre pruebas con la tinta ganada. Quien queda último gana un poco más.
4. **Votación, diplomas y galería**, que se puede guardar como imagen.

Qué hace cada pata: la bota agarra y da fuerza, la zanca pasa por encima de cosas, el muelle salta y la rueda corre. Las alas planean y el gorro acorta los mareos.

## Desarrollo

No hay compilación: GitHub Pages puede servir la raíz de `main` tal cual, también en una subruta.

```sh
npm install                          # solo para pruebas y servidor local
PORT=8131 BROKER=9131 npm start      # http://localhost:8131/?broker=9131
npm test                             # reglas, física, validación y una partida entera de bots
npm run e2e                          # dos navegadores reales (requiere Playwright y lo anterior en marcha)
```

| Archivo | Qué hace |
|---|---|
| `js/doodle.js` | Formato del garabato, límites, tinta, forma física, muestras y bots dibujantes |
| `js/critter.js` | Cuerpo blando, patas y choques |
| `js/trials.js` | Las cuatro pruebas y cómo las juegan los bots |
| `js/match.js` | Árbitro: fases, puntos, votos y premios |
| `js/mirror.js` | Validación de lo que manda el anfitrión, predicción propia e interpolación ajena |
| `js/net.js` | WebRTC con PeerJS, salas y relevo de anfitrión |
| `js/ink.js`, `js/draw.js`, `js/scene.js`, `js/title.js` | Trazo tembloroso, criaturas, decorados y rótulo |
| `js/editor.js`, `js/main.js`, `js/input.js`, `js/audio.js` | Mesa de dibujo, interfaz, controles y sonido |

La partida vive en el navegador de quien la abre. Si se va, otra persona hereda la sala con los garabatos y los puntos, y la prueba en curso se repite. PeerJS solo presenta a los navegadores entre sí; en redes que bloquean WebRTC la conexión puede fallar. Como el anfitrión es un jugador más, no hay protección contra un anfitrión tramposo.

## Licencias

En `vendor/`: PeerJS (MIT), tipografías Darumadrop One y Gochi Hand (SIL OFL 1.1).
