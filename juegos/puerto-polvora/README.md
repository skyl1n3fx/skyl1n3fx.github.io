# Puerto Pólvora

Shooter 3D multijugador que corre entero en el navegador. Un puerto de cerros con casas de colores, cuatro armas y rondas de cuatro minutos. (⌐■_■)

## Jugar

- **Jugar ahora**: entra en una partida pública o abre una si no hay ninguna. Los bots ocupan los puestos libres.
- **Crear sala**: partida privada con un código de 5 letras y un enlace para invitar.
- **Solo con bots**: sin conexión con nadie.

| Tecla | Acción |
| --- | --- |
| WASD | moverse |
| Espacio / Mayús | saltar / deslizarse |
| Clic / clic derecho | disparar / apuntar |
| R, 1 a 4, Q | recargar, elegir arma, arma anterior |
| Tab / Esc | marcador / pausa |

En el móvil hay controles táctiles. Un cohete a los pies te hace saltar más alto.

## Publicar en GitHub Pages

No hay compilación. En **Settings → Pages**, elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`.

## Cómo funciona

GitHub Pages solo sirve archivos, así que no hay servidor de juego. Los navegadores se conectan entre sí por WebRTC con [PeerJS](https://peerjs.com), cuyo intermediario público solo sirve para que se encuentren. Quien abre la sala hace de árbitro (`js/match.js`); si se va, otro jugador toma el relevo y empieza una ronda nueva.

Límites que conviene conocer:

- Depende del intermediario gratuito de PeerJS. Si no responde, se juega con bots.
- Algunas redes corporativas o móviles bloquean las conexiones directas.
- Cada jugador calcula su movimiento y sus impactos, y el árbitro valida rangos y daño por segundo. Basta entre amigos, pero no frena a un tramposo decidido.
- Al conectarse entre sí, los navegadores de una sala pueden ver la dirección IP de los demás.

## Desarrollo

```bash
npm install
npm start            # http://localhost:8080
npm test             # mapa, física, reglas y una ronda completa de bots
BROKER=9000 npm start # con intermediario local: abre http://localhost:8080/?broker=9000
```

| Archivo | Contenido |
| --- | --- |
| `js/world.js` | mapa, colisiones y rutas de los bots |
| `js/match.js` | reglas, daño, reapariciones y bots |
| `js/weapons.js` | armas e impactos |
| `js/net.js` | salas, conexión y relevo |
| `js/scene.js`, `js/actors.js`, `js/fx.js` | escenario, personajes, armas y efectos |
| `js/main.js` | control, cámara, HUD y menú |

`vendor/` incluye three.js, PeerJS y la tipografía Saira con sus licencias.
