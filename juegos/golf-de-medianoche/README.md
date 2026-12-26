# Golf de Medianoche

Minigolf 3D para el navegador, de una a ocho personas y todas golpeando a la vez. El museo ya cerró, pero las piezas siguen despiertas: hay que cruzar la boca de un dinosaurio, esquivar sarcófagos y subirse al reloj mayor antes de que se acaben los 55 segundos de cada hoyo.

## Jugar

Es una página estática, sin compilación. Sirve la carpeta con cualquier servidor (`npm start` abre uno en `http://localhost:8112`) o súbela tal cual a un alojamiento estático; funciona dentro de una subcarpeta.

- **Jugar ahora**: entra a una partida pública o abre una si no hay.
- **Crear sala**: da un código de cinco caracteres y un enlace. Se practica en el primer hoyo mientras llega la gente.
- **Entrar con código** y **Solo con bots**.

Los huecos se llenan con bots. Sin conexión, el juego lo avisa y sigue con bots.

## Controles

| | Ratón y teclado | Pantalla táctil |
|---|---|---|
| Golpear | Arrastrar hacia atrás y soltar, o A y D para apuntar y Espacio para cargar | Un dedo: tirar hacia atrás y soltar |
| Cámara | Botón derecho y rueda; W y S la inclinan | Dos dedos |
| Objeto del hoyo | E | Botón rojo |
| Gestos | 1 a 4 | Botón de la carita |
| Pausa o cancelar tiro | Esc | Botón de pausa |

## Puntos

Embocar a la primera vale 100, a la segunda 75, a la tercera 55, y así hacia abajo. Los cuatro primeros en llegar suman 30, 20, 12 y 6. Hay ocho golpes como máximo. Un hoyo en uno tiene repetición.

## Los nueve hoyos

1. La cena del gigante, Fósiles
2. El sarcófago inquieto, Egipto
3. Guardia de acero, Armería
4. Cuadros de ida y vuelta, Pinacoteca
5. Órbita de terciopelo, Planetario
6. Turno de vagonetas, La mina
7. El rizo imposible, Sala de la gravedad
8. A las doce en punto, El reloj mayor
9. Última ronda, Gran vestíbulo

Cada uno trae un objeto de un solo uso: resorte, niebla, bola de plomo o imán.

## Cómo está hecho

- `js/physics.js`, `js/geom.js` y `js/courses.js`: física de paso fijo a 120 Hz y los hoyos. Los obstáculos dependen solo del reloj de la partida, así que todos ven lo mismo.
- `js/match.js`: el árbitro. Vive en el navegador de quien abre la partida, valida cada golpe y rebobina hasta medio segundo para respetar el instante en que se dio. `js/bots.js` juega con la misma física.
- `js/net.js` y `js/valid.js`: salas por WebRTC con PeerJS, comprobación de los mensajes recibidos y relevo si se va el anfitrión.
- `js/main.js`, `js/scene.js` y compañía: predicción de tu bola, cámara, sala, sonido sintetizado y marcador.

El emparejamiento usa el servicio público de PeerJS. No hay servidor de retransmisión, por lo que algunas redes muy cerradas no podrán conectarse entre sí. Quien hace de anfitrión manda sobre la partida: el juego valida a los invitados, pero no puede impedir que un anfitrión modifique su copia.

## Pruebas

```sh
npm test                                   # física, reglas y una partida entera de bots
npm install && BROKER=9112 npm start       # servidor con intermediario local
NODE_PATH=<carpeta con playwright> node test/net.e2e.cjs   # dos navegadores
node test/equilibrio.mjs 5                 # estadísticas de bots por hoyo
node test/rutas.mjs 4                      # busca hoyos en uno
```

Para jugar contra el intermediario local se añade `?broker=9112` a la dirección.

## Licencias de terceros

three.js y PeerJS (MIT), Grenze Gotisch y Alegreya Sans (SIL OFL 1.1). Los textos completos están en `vendor/`.
