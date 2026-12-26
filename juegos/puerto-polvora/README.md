# Puerto Pólvora

Shooter 3D multijugador que corre entero en el navegador. Un puerto de cerros con casas de colores, cuatro armas y rondas de cuatro minutos. (⌐■_■)

## Jugar

- **Jugar ahora**: entra en una partida pública o abre una si no hay ninguna. Los bots ocupan los puestos libres.
- **Crear sala**: partida privada con un código de 5 letras y un enlace para invitar. Mientras esperas practicas con bots; al llegar el primer invitado empieza una ronda nueva.
- **Solo con bots**: sin conexión con nadie, y la pausa detiene la partida.
- **Bots**: tranquilos, con oficio, bravos o leyenda, y de 0 a 11. Vale para tus partidas a solas y las salas que abras.
- **Mapa**: Puerto, Varadero, Salitrera, Glaciar, Combate Naval de Iquique o Puente Alto; o todos por turnos, uno por ronda. La partida pública siempre rota.
- Caben hasta 12 personas por sala. Arriba se ve cuántas hay y la demora de tu conexión.

La primera partida trae un tutorial de seis pasos que no interrumpe. Al final de cada ronda hay resumen, apodo, récord propio y revancha inmediata si todos la piden.

| Tecla | Acción |
| --- | --- |
| WASD | moverse |
| Espacio / Mayús | saltar / deslizarse |
| Clic / clic derecho | disparar / apuntar |
| R, 1 a 4, Q | recargar, elegir arma, arma anterior |
| Tab / Esc | marcador / pausa |
| L | copiar el enlace de la sala |
| Enter o clic | revancha, al final de la ronda |

En el móvil hay controles táctiles y una ayuda de puntería suave que se apaga en la pausa. Un cohete a los pies te hace saltar más alto.

## Publicar en GitHub Pages

No hay compilación. En **Settings → Pages**, elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`.

## Cómo funciona

GitHub Pages solo sirve archivos, así que no hay servidor de juego. Los navegadores se conectan entre sí por WebRTC con [PeerJS](https://peerjs.com), cuyo intermediario público solo sirve para que se encuentren. Quien abre la sala hace de árbitro (`js/match.js`); si se va, otro jugador toma el relevo y empieza una ronda nueva.

Límites que conviene conocer:

- Depende del intermediario gratuito de PeerJS. Si no responde, se juega con bots.
- Algunas redes corporativas o móviles bloquean las conexiones directas.
- Cada jugador calcula su movimiento y sus impactos, y el árbitro comprueba velocidad, muros, cadencia, daño y que la bala pasara cerca; las explosiones las reparte él. Basta entre amigos, pero no frena a un tramposo decidido, menos aún si es el anfitrión.
- Al cambiar de anfitrión la ronda empieza de cero. Si el anterior se cayó de golpe, el relevo puede tardar hasta un minuto.
- Al conectarse entre sí, los navegadores de una sala pueden ver la dirección IP de los demás.

## Desarrollo

```bash
npm install
npm start            # http://localhost:8080
npm test             # mapa, física, reglas, mensajes y una ronda completa de bots
BROKER=9121 PORT=8121 npm start # con intermediario local: abre http://localhost:8121/?broker=9121
node test/net.e2e.cjs  # dos navegadores contra ese servidor (necesita playwright)
node test/shots.cjs    # capturas en shots/
```

| Archivo | Contenido |
| --- | --- |
| `js/world.js` | el puerto, colisiones y rutas de los bots |
| `js/maps.js` | piezas y los demás mapas |
| `js/themes.js` | cielo, luz y decorado de cada mapa |
| `js/match.js` | reglas, daño, reapariciones y bots |
| `js/weapons.js` | armas e impactos |
| `js/net.js` | salas, conexión y relevo |
| `js/valid.js` | revisión de lo que manda el anfitrión |
| `js/coach.js` | tutorial de la primera partida |
| `js/audio.js` | sonido y música, sintetizados |
| `js/scene.js`, `js/actors.js`, `js/fx.js` | escenario, personajes, armas y efectos |
| `js/main.js` | control, cámara, HUD y menú |

`vendor/` incluye three.js, PeerJS y la tipografía Saira con sus licencias.
