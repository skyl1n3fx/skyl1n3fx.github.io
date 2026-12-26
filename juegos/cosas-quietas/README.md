# Cosas Quietas

Escondite de objetos en 3D para hasta ocho personas, en una tienda de antigüedades y una juguetería de noche. Se juega en el navegador, sin instalar nada.

Los duendes se transforman en cualquier cosa del local y tratan de no moverse. Los guardianes, con linterna y aspiradora, buscan la tetera que ayer no estaba.

## Cómo va la partida

1. **Esconderse, 25 s.** Los duendes eligen forma y sitio. Los guardianes pasean por el local tal como estaba y lo memorizan.
2. **Buscar, 2 min.** Entran los guardianes. El viento también ha movido un par de cosas: no todo lo raro es un duende.
3. **Se encienden las luces** y se ve quién era qué. Cambian los papeles y el local, y se suman los puntos.

Los sitios libres los ocupan bots de los dos papeles.

| Puntos | |
| --- | --- |
| Duende | por cada segundo escondido; travesura cerca de un guardián, hasta 40 (la mitad si repites cosa o no dejas pasar 10 s); señuelo picado, 40; ronda sin caer, 60 |
| Guardián | cada duende al frasco, 100 |

Quieto no se te nota nada, pero el aliento se acaba y te entra hipo. Aspirar algo inocente gasta energía; sin energía, la aspiradora se atasca un rato. A quien cae en el frasco le toca esperar 9 s y vuelve a salir por una ratonera.

## Controles

| | Duende | Guardián |
| --- | --- | --- |
| WASD y ratón | andar y mirar | andar y mirar |
| Clic | convertirte en lo que miras | mantener para aspirar |
| F | quedarte quieto o soltarte | |
| E | travesura | destello |
| C | dejar un señuelo | |
| Mayús | escapar rodando | |
| Q, R o rueda | girar | |
| X | volver a ser duende | |
| Espacio | saltar | saltar |
| 1 a 4 | gestos | gestos |
| Esc o P | pausa y ajustes | pausa y ajustes |

En pantalla táctil: mitad izquierda para andar, mitad derecha para mirar, y botones para lo demás.

## Ponerlo en marcha

Es un sitio estático, sin compilación. Sirve la carpeta con cualquier servidor; todas las rutas son relativas, así que funciona también en una subruta.

```
npm install   # solo para las pruebas: intermediario local de PeerJS
npm start     # web en http://localhost:8132 e intermediario en el puerto 9132
npm test      # reglas, secreto y validación
npm run e2e   # dos navegadores reales, con npm start en marcha
```

Con `?broker=9132`, y solo en localhost, la página usa el intermediario local en lugar del público.

## Cómo está hecho

- `js/match.js`, `phys.js`, `bots.js`, `nav.js`, `shops.js`: reglas sin DOM. Corren en el navegador del anfitrión y en las pruebas.
- `js/net.js`: WebRTC con PeerJS. Partida pública, sala con código, relevo si se va el anfitrión y reloj en un Worker para que la pestaña oculta no congele la sala.
- `js/mirror.js`: copia local, que comprueba cada mensaje del anfitrión.
- `js/main.js`, `input.js`, `hud.js`, `audio.js`: predicción, cámara, controles, interfaz y sonido sintetizado.
- `js/world.js`, `kit.js`, `props.js`, `people.js`, `shopview.js`, `fx.js`: la escena, modelada por código.

**Qué sabe un guardián.** Su navegador recibe las cosas que tiene a la vista, todas con la misma forma: número al azar, tipo, color, posición e inclinación. Nunca llega quién es un duende; cada transformación estrena número y la lista va ordenada por él. Quien hace de anfitrión sí tiene la partida completa en su memoria: es el precio de no usar servidor.

## Licencias

En `vendor/`: three.js y PeerJS (MIT), tipografías Mystery Quest y Averia Serif Libre (SIL OFL 1.1), cada una con su licencia.
