# Tina Turbo

Carreras 3D de tinas de baño a motor por un río que atraviesa una casa gigante inundada: baño, escalera convertida en rápidos, pasillo, cocina con platos como rampas y jardín. Hasta 8 corredores y 3 vueltas, en el navegador y sin instalar nada.

## Jugar

- **Jugar ahora** entra a una carrera pública. Los bots llenan las tinas libres y ceden su lugar cuando llega alguien.
- **Crear sala** abre una sala privada con un código de 5 letras y un enlace para copiar.
- **Entrar con código** o abrir el enlace te lleva a esa sala.
- **Solo con bots** funciona sin conexión entre jugadores. Si no hay red, el juego cae aquí y lo avisa.
- **Contrarreloj** es una tina sola, sin objetos, contra el fantasma de tu mejor carrera. El fantasma se guarda en tu navegador; la primera vez corres contra el de la casa.

| Tecla | Acción |
| --- | --- |
| W o flecha arriba | Acelerar |
| A y D, o flechas | Girar |
| Espacio o Mayús | Derrape: al soltarlo da turbo según la espuma (amarilla, naranja, roja) |
| E o clic | Usar objeto |
| Q | Lanzar el jabón hacia adelante |
| S o flecha abajo | Frenar y retroceder |
| C | Mirar atrás |
| R | Pedir rescate |
| H | Bocina |
| M | Silencio |
| Esc o P | Pausa |

Pegarse a la estela de otra tina carga el **rebufo**: al llenarse da un turbo. Sirve igual en cualquier puesto.

En Ajustes se puede conducir con el ratón. En el móvil se gira arrastrando a la izquierda y hay botones de derrape y freno. También funciona un mando.

## Cómo está hecho

Sitio estático, sin compilación ni servidor propio. Se publica tal cual en GitHub Pages desde la raíz.

- `js/track.js`: la pista, una curva cerrada de ancho variable con tres atajos, rampas, objetos y la trazada de los bots.
- `js/waves.js`: la altura del agua. Una sola tabla de olas alimenta la física y genera el GLSL del shader.
- `js/physics.js`: conducción, derrape, saltos, muros, choques y rescate.
- `js/race.js`: el árbitro. Corre en el navegador del anfitrión, valida todo lo que llega y decide vueltas, objetos y golpes.
- `js/valid.js`: revisa en el invitado todo lo que manda el anfitrión.
- `js/ai.js`: los bots, que siguen la trazada con distinto nivel.
- `js/net.js`: WebRTC con PeerJS. Si se va el anfitrión, otra persona toma la sala y la carrera sigue desde el mismo punto: cada quien recupera su tina si vuelve en 25 segundos.
- `js/ghost.js`: graba, guarda y repite el fantasma del contrarreloj.
- `js/cull.js` y `js/visible.js`: qué piezas de la casa se ven desde cada tramo del río y con cuánto detalle. La tabla la calcula `test/hornear.cjs`; hay que rehacerla si cambia la casa (mientras tanto se dibuja todo).
- `js/house.js`, `water.js`, `boats.js`, `fx.js`, `scene.js`: lo que se ve, todo modelado con código.
- `js/audio.js`: motor, golpes y música sintetizados con WebAudio.

El primer contacto entre jugadores pasa por el intermediario público de PeerJS. Después los datos van directos entre navegadores; algunas redes muy cerradas pueden impedir esa conexión.

## Rendimiento

La casa son mallas fundidas por celdas con dos niveles de detalle en la misma geometría. Hay cuatro niveles de calidad: ligera, media, normal y alta. En automático el juego apuesta por uno según la tarjeta gráfica, mide los cuadros, ajusta la resolución y cambia de nivel si no alcanza; recuerda el último para la próxima visita.

## Desarrollo

```
npm install
npm start            # http://localhost:8103
npm test             # lógica y una carrera entera de bots
BROKER=9103 npm start                 # con intermediario local
NODE_PATH=<carpeta con playwright> node test/net.e2e.cjs   # dos navegadores
NODE_PATH=<carpeta con playwright> node test/relevo.e2e.cjs   # tres, con relevo a mitad de carrera
RUTA=/juegos/tina-turbo/ npm start    # imita la subruta donde se publica
```

## Licencias

three.js y PeerJS (MIT), tipografías Shrikhand y Sansita (SIL OFL). Los textos están en `vendor/`.
