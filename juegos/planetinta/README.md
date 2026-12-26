# Planetinta

Gotas de pintura con ojos corren sobre un planeta diminuto y lo pintan de su color. Rodea una zona con tu pintura y todo lo de adentro es tuyo. Gana quien cubra más planeta en dos minutos.

Es 3D, multijugador, corre entero en el navegador y no tiene servidor propio.

## Jugar

- **Jugar ahora** entra a una partida pública abierta o abre una.
- **Crear sala** da un código de cinco letras y un enlace para compartir.
- **Entrar con código** y **Solo con bots** hacen lo que dicen.

Caben hasta 8 personas. Los bots completan seis gotas y ceden su lugar, con su territorio, a quien llega. Si no hay conexión, la partida sigue con bots y avisa.

| Control | Teclado y ratón | Táctil |
|---|---|---|
| Girar | A / D, flechas o mover el ratón | Arrastrar el dedo |
| Frenar | S o flecha abajo | Arrastrar hacia abajo |
| Embestir | Espacio, Mayús o clic | Botón grande |
| Gestos | 1 a 4 | Botón ^o^ |
| Pausa y ajustes | Esc o P | Botón de pausa |

## Planetas

Cada ronda viaja al siguiente. En el menú se puede elegir el de partida tocando su nombre.

| Planeta | Regla |
|---|---|
| Migajón | El de siempre, liso |
| Luna Colador | Los cráteres se saltan, no se pintan, y su borde cierra lazos |
| Doña Sortija | Las losetas del cinturón dorado valen triple |

## Reglas

- El planeta tiene 2562 losetas. Un lazo captura hasta 160 de una vez. Antes de cerrarlo, las losetas que ganarías se llenan de tu color, con la cifra y el camino hasta el cierre.
- Un rival dentro de una captura de 12 losetas o más queda salpicado 2,2 segundos.
- La embestida recarga en 3 segundos, salpica a quien toque y termina en un manchón.
- Potenciadores: brocha ancha, turbo, bomba y escudo.
- Sobre tu color corres más; sobre el ajeno, menos.
- Al terminar, "Otra ronda ya" arranca la revancha en cuanto la piden todas las personas; si no, empieza sola a los 15 segundos.

## Desarrollo

No hay compilación: GitHub Pages puede servir la raíz de `main` tal cual.

```sh
npm install                          # solo para pruebas y servidor local
PORT=8101 BROKER=9101 npm start      # http://localhost:8101/?broker=9101
npm test                             # reglas, validación y una ronda entera de bots
npm run e2e                          # navegadores reales (requiere Playwright y lo anterior en marcha)
```

| Archivo | Qué hace |
|---|---|
| `js/sphere.js` | Losetas y movimiento sobre la esfera |
| `js/worlds.js` | Los tres planetas: cráteres, oro y cuánto vale cada loseta |
| `js/foresee.js` | Previsión del lazo que se puede cerrar, sin DOM |
| `js/match.js`, `js/bots.js` | Árbitro y bots, sin DOM |
| `js/mirror.js` | Copia validada que lleva cada navegador |
| `js/net.js` | WebRTC con PeerJS, salas y relevo de anfitrión |
| `js/planet.js`, `js/drops.js`, `js/fx.js`, `js/look.js` | Dibujo |
| `js/main.js`, `js/hud.js`, `js/input.js`, `js/audio.js` | Cámara, interfaz, controles y sonido |

La partida vive en el navegador de quien la abre; si se va, otra persona hereda la sala con el planeta y el reloj como estaban. PeerJS solo presenta a los navegadores entre sí. En redes que bloquean WebRTC la conexión puede fallar. Como el anfitrión es un jugador más, no hay protección contra un anfitrión tramposo.

## Licencias

En `vendor/`: three.js y PeerJS (MIT), tipografías Modak y Grandstander (SIL OFL 1.1).
