# Caldero Loco

Cocina caótica en una posada mágica, para hasta cuatro personas en el navegador. Atrapa ingredientes que se escapan, pícalos, mézclalos en calderos cuyos colores se mezclan de verdad y sirve los cuencos antes de que arda la posada. Hay seis cocinas cortas, de una a tres estrellas cada una, y un modo dos contra dos.

Es un sitio estático: no hay compilación ni servidor propio, y funciona desde cualquier subcarpeta.

## Jugar en tu equipo

```sh
npm install                          # solo hace falta para el intermediario de pruebas
PORT=8142 BROKER=9142 npm start
```

Abre `http://localhost:8142/?broker=9142`. Sin `?broker=` se usa el intermediario público de PeerJS, igual que en la versión publicada.

## Controles

| Acción | Teclado | Ratón | Táctil |
| --- | --- | --- | --- |
| Moverse | WASD o flechas | clic en el suelo | arrastrar el dedo por la pantalla |
| Coger y dejar | Espacio o J | clic en la pieza | botón de la mano |
| Picar, fregar, regar | mantener E o K | clic en la pieza | mantener el botón de usar |
| Lanzar | mantener E, apuntar y soltar | clic derecho | mantener el botón de usar y soltar |
| Correr | Mayús o L | | botón de correr |
| Gestos | 1 a 4 | botón de la cara | botón de la cara |
| Pausa | Esc o P | botón de pausa | botón de pausa |

## Cómo está hecho

- `js/items.js`, `kitchens.js`, `rules.js`, `match.js`, `bots.js`: las reglas, sin navegador. Se prueban con Node.
- `js/net.js`: salas por WebRTC. El intermediario solo presenta a los jugadores; quien abre la cocina hace de anfitrión, decide todo y revisa cada mensaje. Si se va, otro jugador hereda la cocina tal como estaba.
- `js/mirror.js`: la copia que ve cada jugador. También revisa lo que manda el anfitrión y adelanta el resultado de las acciones propias.
- `js/bots.js`: los ayudantes. La flecha que guía la primera partida usa la misma cabeza.
- `js/stage.js`, `models.js`, `kit.js`, `fx.js`: la cocina en three.js, modelada por código.
- `js/overlay.js`, `icons.js`, `hud.js`: pedidos e iconos dibujados en lienzo.
- `js/audio.js`: música y efectos sintetizados con WebAudio.

El anfitrión vive en un navegador, así que las partidas públicas no están protegidas contra un anfitrión tramposo.

## Pruebas

```sh
npm test                             # reglas, bots y mensajes, sin navegador
PORT=8142 BROKER=9142 npm start      # en otra terminal, para la siguiente
npm run e2e                          # dos navegadores reales, requiere playwright
```

Con `BASE=http://localhost:8142/una/subruta/` la prueba apunta a otra dirección. `PARTE=1`, `2` o `3` ejecuta solo un tramo de la prueba de red, y `SHOTS=shots` guarda capturas.

## Licencias

three.js y PeerJS (MIT) y las tipografías Caprasimo y Rosario (SIL OFL 1.1) están en `vendor/` con sus licencias.
