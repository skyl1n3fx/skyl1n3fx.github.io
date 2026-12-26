# Puerto Pólvora

Shooter 3D multijugador que corre entero en el navegador. Un puerto de cerros con casas de colores, ocho armas, siete modos, todoterrenos y rondas de cuatro minutos. (⌐■_■)

## Jugar

- **Jugar ahora**: entra en una partida pública o abre una si no hay ninguna. Los bots ocupan los puestos libres.
- **Crear sala**: partida privada con un código de 5 letras y un enlace para invitar. Mientras esperas practicas con bots; al llegar el primer invitado empieza una ronda nueva.
- **Solo con bots**: sin conexión con nadie, y la pausa detiene la partida.
- **Bots**: tranquilos, con oficio, bravos o leyenda, y de 0 a 11. Vale para tus partidas a solas y las salas que abras.
- **Mapa**: Puerto, Varadero, Salitrera, Glaciar, Combate Naval de Iquique, Puente Alto, Palafitos o La Mina; o todos por turnos, uno por ronda. La partida pública siempre rota.
- **Modo**: se elige junto al mapa para tus partidas a solas y las salas que abras. *Variados* y la partida pública cambian de modo en cada ronda.
- Caben hasta 12 personas por sala. Arriba se ve cuántas hay y la demora de tu conexión.

| Modo | Cómo se gana |
| --- | --- |
| Todos contra todos | más bajas al acabar el tiempo |
| Carrera de armas | cada baja cambia tu arma: pasas por las ocho y la duodécima baja es con el corvo |
| Escopetas y cohetes | solo esas dos armas y cohetes sin límite, más bajas |
| Puntería lunar | francotirador y poca gravedad, más bajas |
| Duelo por equipos | 40 bajas entre todo el equipo |
| Dominio | tres zonas que suman mientras son tuyas, hasta 150 |
| Convoy | recoger la carga en todoterreno y llevarla a tu base, siete veces. Se juega en El Salar |

Los equipos son ▲ Rojos y ● Azules, con símbolo además de color. No hay fuego amigo: balas, arpones y granadas pasan entre compañeros. Los lados se igualan al entrar o salir gente. El todoterreno lleva conductor y artillero, atropella a los rivales y estalla si recibe demasiado daño.

La primera partida trae un tutorial de siete pasos que no interrumpe. Al final de cada ronda hay resumen, apodo, récord propio y revancha inmediata si todos la piden.

Hay granadas en Todos contra todos, Duelo, Dominio y Convoy; en los demás modos ni granadas ni cajas verdes. Granadas, arpones y corvo también dañan a los vehículos.

| Tecla | Acción |
| --- | --- |
| WASD | moverse |
| Espacio / Mayús | saltar / deslizarse |
| Clic / clic derecho | disparar / apuntar |
| R, 1 a 8, rueda, Q | recargar, elegir arma, arma siguiente, arma anterior |
| G | lanzar una granada sin soltar el arma |
| E / Q en Convoy | subir o bajar del todoterreno / cambiar de puesto |
| F | usar una palanca, campana o detonador |
| Tab / Esc | marcador / pausa |
| L | copiar el enlace de la sala |
| Enter o clic | revancha, al final de la ronda |

En el móvil hay controles táctiles y una ayuda de puntería suave que se apaga en la pausa. Un cohete a los pies te hace saltar más alto.

## Armas

| Arma | Para qué | A su distancia ideal mata en |
| --- | --- | --- |
| 1 Fusil | sirve para todo | 0,49 s a 15 m |
| 2 Escopeta | dentro de las bodegas | un tiro a 5 m |
| 3 Francotirador | desde lejos y quieto | 1,67 s a 30 m, un tiro a la cabeza |
| 4 Lanzacohetes | despejar un sitio | 0,35 s a 12 m |
| 5 Revólver | tiro lento y preciso que premia la cabeza | 0,65 s a 16 m |
| 6 Subfusil | correr y pelear de cerca | 0,47 s a 7 m |
| 7 Arpón | mucho daño, con caída y un tiro por recarga | 1,82 s a 14 m, un tiro a la cabeza |
| 8 Corvo | embestida corta; por la espalda, un tajo | 0,50 s a 2 m |

Los tiempos son la media de `node test/ttk.js`, que simula a una persona contra un rival que esquiva. Aparte hay dos granadas por vida: rebotan, estallan a los 1,7 segundos o al tocar a un rival, y las cajas verdes las reponen.

## Eventos de mapa

En cada ronda ocurren uno o dos eventos, con aviso sonoro, un texto corto y una cuenta atrás. Lo que puede matar se marca antes en el suelo.

- **Generales:** camanchaca (casi no se ve), temblor (la mira tiembla y caen cajas), gravedad ligera, apagón con linternas que también delatan y lluvia de suministros (vida, munición y cohetes).
- **Puerto Pólvora:** la grúa suelta un contenedor, que se queda un rato como cobertura.
- **El Varadero:** la marea frena a quien va por abajo; el faro busca, deslumbra y marca a quien ilumina.
- **La Salitrera:** un tren cruza por la vía; la niebla es una tormenta de arena.
- **Estación Glaciar:** se quiebra el hielo y el agua hace daño; la niebla es una ventisca.
- **Combate de Iquique:** andanada de la Esmeralda contra el Huáscar, o al revés.
- **Puente Alto y Palafitos:** los generales.
- **La Mina:** los generales sin suministros, porque hay techo; la niebla es una polvareda.

El contenedor, el faro, el tren, el hielo y las dos andanadas también se provocan con una palanca del mapa. Quien la usa pierde el escudo y queda a la vista de todos unos segundos. La luz verde indica que está lista; después descansa 50 segundos. En el móvil aparece un botón al acercarse.

El anfitrión puede quitar los eventos en la pausa, con la casilla *Eventos de mapa*.

## Publicar en GitHub Pages

No hay compilación. En **Settings → Pages**, elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`.

## Cómo funciona

GitHub Pages solo sirve archivos, así que no hay servidor de juego. Los navegadores se conectan entre sí por WebRTC con [PeerJS](https://peerjs.com), cuyo intermediario público solo sirve para que se encuentren. Quien abre la sala hace de árbitro (`js/match.js`); si se va, otro jugador toma el relevo y empieza una ronda nueva.

Límites que conviene conocer:

- Depende del intermediario gratuito de PeerJS. Si no responde, se juega con bots.
- Algunas redes corporativas o móviles bloquean las conexiones directas.
- Cada jugador calcula su movimiento y sus impactos, y el árbitro comprueba velocidad, muros, cadencia, daño, que la bala pasara cerca y que el todoterreno no salte ni atraviese muros; las explosiones las reparte él. Las granadas las simula enteras y cada arponazo lo contrasta con la trayectoria y los muros. Basta entre amigos, pero no frena a un tramposo decidido, menos aún si es el anfitrión.
- Al cambiar de anfitrión la ronda empieza de cero. Si el anterior se cayó de golpe, el relevo puede tardar hasta un minuto.
- Al conectarse entre sí, los navegadores de una sala pueden ver la dirección IP de los demás.

## Desarrollo

```bash
npm install
npm start            # http://localhost:8080
npm test             # mapa, física, reglas, mensajes y una ronda completa de bots
BROKER=9121 PORT=8121 npm start # con intermediario local: abre http://localhost:8121/?broker=9121
node test/net.e2e.cjs  # dos navegadores contra ese servidor: sala, convoy, equipos o publica (necesita playwright)
node test/shots.cjs    # capturas en shots/
node test/armas.cjs pc # capturas de las armas nuevas (también bajo, vertical y apaisado)
node test/ttk.js       # tiempo para matar de cada arma
node test/modos.cjs convoy # capturas por modo: menu, convoy, zonas, tactil, fin o juego <modo> <mapa>
node test/partida.cjs  # una persona automática juega los siete modos hasta el resultado
node --test test/modos.test.js # solo los modos: cada uno en su mapa y todos en Puente Alto
node test/events.net.cjs # dos navegadores ante los mismos eventos, con relevo de anfitrión
node test/events.ronda.cjs # dos navegadores y bots por los cinco mapas, con cambio de ronda en pleno evento
node test/events.cjs   # capturas de cada evento (VISTA=390x844 para verlos como en un teléfono)
node test/mapas.cjs 7  # capturas de un mapa, o de todos sin número
node test/graficos.cjs shots/graficos 0,1 alta  # capturas fijas por mapa, con llamadas de dibujo y triángulos
node test/arte/render.cjs puerto todo  # láminas de arte conceptual (ver arte/GUIA.md)
```

Para añadir un mapa: suma una entrada al final de `MAPS` y, si trae decorado propio, engánchalo por nombre en `OWN` (`js/themes.js`). Su tema puede definir materiales (`mats`) y el recorrido de la cámara del menú (`tour`).

| Archivo | Contenido |
| --- | --- |
| `js/world.js` | el puerto, colisiones y rutas de los bots |
| `js/maps.js` | piezas y los demás mapas |
| `js/themes.js` | cielo, luz y decorado de cada mapa |
| `js/maps-chiloe.js`, `js/themes-chiloe.js` | Palafitos: trazado y decorado |
| `js/maps-mina.js`, `js/themes-mina.js` | La Mina: excavación, roca y luz de faroles precalculada |
| `js/match.js` | reglas, daño, reapariciones y bots |
| `js/modes.js`, `js/rules.js` | modos, equipos, objetivos, carga y sus bots |
| `js/vehicles.js`, `js/carros.js` | física del todoterreno, y su modelo y cámara |
| `js/salar.js`, `js/salar-vista.js` | El Salar, el mapa de Convoy, y su decorado |
| `js/weapons.js` | armas e impactos |
| `js/arsenal.js` | arpón, corvo y granadas: trayectorias, arbitraje y bots |
| `js/arsenal3d.js`, `js/arsenal-sonidos.js` | modelos, animaciones y sonidos de las armas nuevas |
| `js/events.js` | reglas de los eventos y datos de cada mapa |
| `js/events-view.js` | dibujo, avisos y palancas de los eventos |
| `js/net.js` | salas, conexión y relevo |
| `js/valid.js` | revisión de lo que manda el anfitrión |
| `js/coach.js` | tutorial de la primera partida |
| `js/audio.js` | sonido y música, sintetizados |
| `js/scene.js`, `js/actors.js`, `js/fx.js` | escenario, personajes, armas y efectos |
| `js/modelos.js`, `js/humo.js` | formas de personajes y armas; humo, fuego y quemaduras |
| `js/luz.js` | luz horneada, sombra fija, biseles, óxido y pozas |
| `js/post.js`, `js/grafica.js` | pasada final; niveles de calidad y color de cada mapa |
| `js/main.js` | control, cámara, HUD y menú |

### Eventos en un mapa nuevo

Un mapa sin datos usa los generales. Para darle los suyos basta un campo `events` en su entrada de `MAPS`; no hay que tocar el código:

```js
events: {
  own: { grua: { spots: [[0, 20], [-9, -8]], up: 17 }, tren: { z: 19.8, len: 26, wide: 2.4, high: 3.2 } },
  levers: [{ k: 'grua', at: [11, 0, 28], say: 'Soltar un contenedor' }], // qué lanza, dónde está y qué dice
  fog: 'arena',       // camanchaca (por omisión), arena o ventisca
  no: ['temblor'],    // generales que no encajan; 'niebla' quita la suya
}
```

En `own` caben `grua`, `marea`, `faro`, `tren`, `hielo` y `andanada`; `DECL`, en `js/events.js`, tiene un ejemplo de cada una. El anfitrión solo envía tipo, semilla, hora y autor: zonas, cajas, agua y gravedad se calculan igual en cada navegador, así que quien entra a mitad ve lo mismo.

La calidad gráfica (Baja, Media, Alta) se elige sola según el equipo y se puede fijar en la pausa. Un mapa nuevo usa el color `base` de `TONOS` en `js/grafica.js` mientras no tenga el suyo.

`vendor/` incluye three.js, PeerJS y la tipografía Saira con sus licencias.
