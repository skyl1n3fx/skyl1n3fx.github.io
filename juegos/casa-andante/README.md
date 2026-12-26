# Casa Andante

Cooperativo para navegador, de 1 a 4 personas. Una casa vieja con patas mecánicas huye de una tormenta por un mundo de papel recortado: hay que caminar, echar carbón, disparar la chimenea, atrapar globos, parar rayos con un paraguas gigante y tapar goteras, y siempre hay más estaciones que manos. Los bots completan la tripulación.

Tres regiones, tres jefes, un arreglo votado entre región y región, y unos diez minutos de viaje si la casa aguanta.

## Jugar

- **Jugar ahora** te sienta con quien esté viajando; si no hay nadie, abres tú la casa y los bots ayudan mientras llega gente.
- **Crear sala** da un código y un enlace. Mientras esperan, la casa ya se puede recorrer.
- **Entrar con código** para la sala de otra persona.
- **Solo con bots** funciona sin internet una vez cargada la página. Se puede pausar (también se pausa al cambiar de pestaña) y la votación y el final esperan sin reloj.

| Acción | Teclado y ratón | Con los dedos |
| --- | --- | --- |
| Moverse, subir y bajar | A D W S o flechas | Palanca izquierda |
| Saltar | Espacio | Saltar |
| Tomar, echar, clavar, entrar y salir de una estación | E | Usar |
| Apuntar | Ratón, o A D W S | Palanca, o tocar el blanco |
| Disparar, lanzar la red, empujar con el paraguas | Clic o Espacio | El mismo botón, que cambia de nombre |
| Pedir un bot en una estación | 1 a 6, o clic en la estación | Tocar la estación |
| Pausa y ajustes | Esc | Botón de arriba |

En las patas: A y D caminan y frenan, Espacio salta con la casa entera y S la agacha. Todo gasta presión, y la presión es carbón.

Dificultad: Paseo perdona a quien está aprendiendo, Viaje pide que cada persona haga algo, Temporal pide equipo.

## Desarrollo

Es una página estática sin compilación: basta servir la carpeta, también desde una subruta.

```
npm install          # solo para las pruebas
npm start            # http://localhost:8111
npm test             # reglas: viajes completos de bots, mensajes tramposos, relevo de anfitrión

BROKER=9111 npm start    # además, un intermediario PeerJS local
npm run e2e              # dos navegadores reales (Playwright); acepta 1, 2 o 3 para correr una parte
```

`http://localhost:8111/?broker=9111` usa el intermediario local; ese parámetro solo se lee en localhost.

| Archivo | Qué hace |
| --- | --- |
| `js/data.js` | Medidas de la casa, estaciones, regiones, mejoras, camino |
| `js/crew.js` | Cómo se mueve un tripulante y qué puede hacer donde está |
| `js/world.js` | La casa, la tormenta, bichos, disparos, jefes |
| `js/bots.js` | Qué urge y quién va |
| `js/match.js` | Fases, personas, votos, validación de lo que mandan los invitados |
| `js/check.js`, `js/mirror.js` | Validación de lo que manda el anfitrión e interpolación |
| `js/net.js` | Salas, partida pública y relevo sobre PeerJS |
| `js/paper.js`, `art.js`, `artkit.js`, `icons.js`, `scene.js` | El papel recortado, dibujado por código al cargar |
| `js/render.js`, `fx.js` | Cámara, capas, luz y partículas |
| `js/audio.js` | Música y efectos sintetizados |
| `js/hud.js`, `input.js`, `main.js` | Pantalla, mandos y unión de todo |

Las reglas no tocan el DOM. El navegador que abre la sala simula y decide; si se va, otro sigue desde la misma altura del viaje. Quien lleva la sala podría hacer trampas: es el precio de no tener servidor.

La conexión entre navegadores usa el intermediario público de PeerJS solo para presentarlos. En redes que bloquean WebRTC directo no se podrá entrar a la sala de otra persona, y el juego sigue con bots.

## Licencias de terceros

- PeerJS, MIT (`vendor/LICENSE-peerjs`)
- Grenze Gotisch y Grenze, SIL Open Font License 1.1 (`vendor/LICENSE-grenze-gotisch`, `vendor/LICENSE-grenze`)

Todo el dibujo y el sonido se generan con código de este repositorio.
