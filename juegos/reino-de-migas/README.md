# Reino de Migas

Estrategia rápida de hormigas sobre un mantel de picnic, para una a seis personas en el navegador. Cada quien dirige una colonia: manda filas de hormigas de una casa a otra, empuja la comida hasta su hormiguero y se queda con el mantel antes de que pasen seis minutos.

No hay nada que compilar ni cuentas que crear. Es una página estática que funciona desde cualquier carpeta de un servidor web.

## Cómo se juega

- **Arrastra** desde un hormiguero tuyo hasta otro lugar y saldrá una fila. Si el gesto pasa por varias casas tuyas, salen de todas. Al apuntar a una casa ajena, el juego dice si alcanzan para tomarla.
- **La comida grande** se empuja entre muchas. Si llega a tu casa, da población. Un rival puede quitártela por el camino.
- **Tres tipos de hormiguero**, que se cambian por 80 hormigas: el criadero cría rápido, el cuartel resiste más y sus filas pegan más fuerte, y la torre de ácido dispara a las filas que pasan.
- **Tres poderes**, uno de cada por partida: lluvia de azúcar, araña aliada y sombra de zapato. El zapato avisa antes de caer y también aplasta a las tuyas.
- Gana la única colonia en pie, la que domina el mantel o la que tiene más casas al acabar el tiempo.

| Acción | Ratón | Dedos | Teclado |
| --- | --- | --- | --- |
| Mandar hormigas | Arrastrar | Arrastrar | `Tab`, flechas e `Intro` |
| Cambiar de tipo | Clic en tu casa | Toque en tu casa | `Q` con la casa elegida |
| Pocas, mitad o todas | Galletas de abajo | Galletas de abajo | `Z` `X` `C` |
| Poderes | Clic y señalar, o arrastrar | Arrastrar al mantel | `1` `2` `3` |
| Elegir todas tus casas | Botón de puntos | Botón de puntos | `G` |
| Mover la vista | Arrastrar el mantel | Arrastrar el mantel | `W` `A` `S` `D` |
| Acercar | Rueda | Pellizco | `+` `-` |
| Ver todo o volver a casa | | | `Espacio` |
| Gestos | Botón `^o^` | Botón `^o^` | `T`, o del `4` al `9` |
| Pausa y silencio | Botón de pausa | Botón de pausa | `Esc` y `M` |

## En compañía

- **Jugar ahora** entra en una partida abierta o abre una nueva. Los sitios libres los ocupan bots.
- **Crear sala** da un código de cinco caracteres y un enlace para compartir.
- **Entrar con código** entra en la sala de otra persona.
- **Solo con bots** permite elegir mapa, rivales y carácter: tranquilas, despiertas o voraces.

Las partidas van de navegador a navegador por WebRTC con PeerJS. Se usa el intermediario público de PeerJS solo para que los jugadores se encuentren. No hay servidores de retransmisión, así que algunas redes de empresa o móviles pueden impedir la conexión; en ese caso el juego lo dice y sigue con bots.

Una persona hace de anfitriona: su navegador simula la partida y comprueba cada orden. Si se va, otra toma el relevo con el tablero como estaba. Quien hace de anfitriona podría hacer trampas si modifica su propia copia: es un juego entre amistades, no una competición.

## Cómo está hecho

| Archivo | Qué hace |
| --- | --- |
| `js/sim.js` | Reglas y partida, sin pantalla ni red |
| `js/maps.js`, `js/nav.js` | Mapas simétricos y caminos que rodean los obstáculos |
| `js/bots.js` | Decisiones de los bots |
| `js/mirror.js` | Copia de la partida que ve cada jugador, con respuesta inmediata a sus órdenes |
| `js/valid.js` | Revisión de todo lo que llega del anfitrión |
| `js/net.js` | Salas, conexión y relevo |
| `js/ants.js` | Miles de hormigas en una sola tanda de dibujo |
| `js/world.js`, `js/food.js`, `js/nests.js`, `js/fx.js` | Mesa, luz, comida, hormigueros y efectos |
| `js/hud.js`, `js/input.js`, `js/main.js` | Interfaz, controles y unión de todo |
| `js/audio.js` | Sonido y música sintetizados al momento |

Por la red no viajan hormigas sueltas, solo filas: su camino, cuántas son y por dónde va la cabeza. Cada navegador calcula lo mismo a partir de eso, y una partida de seis colonias ocupa entre 4 y 5 KB por segundo.

## Desarrollo

```sh
npm install        # solo para el intermediario de las pruebas
npm start          # http://localhost:8113
npm test           # reglas, mapas, bots y mensajes
BROKER=9113 npm start
NODE_PATH=<carpeta con playwright> node test/net.e2e.cjs   # dos navegadores
```

En `localhost`, `?broker=9113` usa el intermediario local y `?ciego` no dibuja, para probar en equipos sin tarjeta gráfica.

## Licencias

Todo lo que se ve y se oye se genera con código. En `vendor/` van, con sus licencias, three.js y PeerJS (MIT) y las letras Spicy Rice y Overlock (SIL Open Font License).
