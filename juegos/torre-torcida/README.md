# Torre Torcida

Hasta seis personas levantan su torre en un islote flotante con casas, balcones, bañeras, tranvías y vacas que bajan colgadas de un globo. Gana la copa quien junte más puntos en tres rondas rápidas.

Es 2D, multijugador, corre entero en el navegador y no tiene servidor propio. La física, los dibujos y el sonido están hechos en el propio juego: no hay imágenes ni archivos de audio.

## Jugar

- **Jugar ahora** entra a una partida pública abierta o abre una.
- **Crear sala** da un código de cinco letras y un enlace. Mientras se espera, quien llega construye en el recreo.
- **Entrar con código** y **Solo con bots** hacen lo que dicen.

Los bots completan seis torres y ceden la suya a quien llega. Si no hay conexión, la partida sigue con bots y avisa.

| Acción | Teclado | Ratón | Táctil |
|---|---|---|---|
| Mover | ← → o A / D | Mover el ratón | Arrastrar |
| Girar | ↑, W o X (Z al revés) | Clic o rueda | Tocar |
| Bajar rápido | ↓ o S | | Deslizar abajo y mantener |
| Cortar la cuerda | Espacio | Clic derecho | Latigazo hacia abajo |
| Magia clara / oscura | Q / E | Botones | Botones |
| Apuntar a un rival | Tab | Clic en su torre | Tocar su torre |
| Opinar | 1 a 4 | Botón ^o^ | Botón ^o^ |
| Pausa y ajustes | Esc o P | Botón | Botón |

## Rondas

- **Hasta la nube**: el primero que sube a 15 metros y aguanta dos segundos y medio.
- **Manos contadas**: gana quien antes coloca sus 18 piezas; cada una que se cae cuesta una de sus cuatro vidas.
- **Bajo la cuerda**: colocar todas las piezas posibles sin pasar la cuerda de tender. Sin magias.

Cada tres piezas firmes te ofrecen dos magias y eliges una. Para ti: hiedra (une las piezas de arriba), cemento (fija la más alta) y andamio (más sitio). Para un rival: ventolera, jabón, pieza gigante y pajarraco.

## Desarrollo

No hay compilación: GitHub Pages puede servir la raíz de `main` tal cual, también en una subruta.

```sh
npm install                          # solo para pruebas y servidor local
PORT=8133 BROKER=9133 npm start      # http://localhost:8133/?broker=9133
npm test                             # física, validación, relevo y copas enteras de bots
npm run e2e                          # dos navegadores reales (requiere Playwright y lo anterior en marcha)
```

| Archivo | Qué hace |
|---|---|
| `js/phys.js` | Cuerpos rígidos convexos, contactos, soldaduras y sueño por grupos |
| `js/pieces.js`, `js/tower.js` | Catálogo de piezas y torre de un jugador: mandos, magias y estado compacto |
| `js/match.js`, `js/bots.js` | Árbitro y bots, sin DOM |
| `js/mirror.js` | Copia validada de la partida que lleva cada navegador |
| `js/net.js` | WebRTC con PeerJS, salas y relevo de anfitrión |
| `js/art.js`, `js/view.js`, `js/fx.js` | Acuarela, azulejo, cámara y partículas |
| `js/main.js`, `js/input.js`, `js/audio.js` | Interfaz, controles y sonido |

Cada navegador simula su torre y manda solo lo que cambió, 14 veces por segundo. El anfitrión comprueba que las piezas sean las que tocaban, el ritmo, que la altura esté apoyada de verdad y que cada magia se haya concedido; y decide puntos y resultado. Si se va, otra persona hereda la sala con las torres y el reloj. PeerJS solo presenta a los navegadores entre sí, y en redes que bloquean WebRTC la conexión puede fallar. Como el anfitrión es un jugador más, no hay protección contra un anfitrión tramposo, y un invitado que modifique su navegador podría ignorar una magia que le lancen.

## Licencias

En `vendor/`: PeerJS (MIT), tipografías Berkshire Swash y Alegreya Sans (SIL OFL 1.1).
