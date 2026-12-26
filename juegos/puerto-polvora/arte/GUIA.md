# Guía de arte de Puerto Pólvora

Las láminas de esta carpeta marcan el rumbo; no son capturas. Se dibujan con código: maquetas 3D con muchas pasadas de luz y una capa de pinceladas encima. Nada de ese proceso corre en el juego. Lo que sí puede pasar al juego está al final, por orden de prioridad.

## Idea central

Un puerto chileno hecho de zinc pintado, con luz de teatro. Formas simples, color valiente, una sola historia por mapa. Tres reglas:

1. **La luz elige.** En cada mapa hay una zona encendida y otra en sombra, y eso se puede jugar.
2. **La silueta manda.** Personajes, armas y techos se reconocen en negro.
3. **El rojo se gana.** El rojo puro marca algo que importa: un techo clave, una recarga, una bandera, un aviso.

## Paleta

Base común, la misma del menú:

| Nombre | Color | Uso |
| --- | --- | --- |
| Rojo zinc | `#c8402b` | techos, cargadores, avisos |
| Mostaza | `#e9a92c` | señales, bordes, jaula del todoterreno |
| Verde mar | `#1f7f8c` | sombra pintada, metal, equipo contrario al rojo |
| Hueso | `#f0e2c4` | marcos, letreros, ropa de contraste |
| Tinta | `#14262d` | texto y contornos; nunca negro puro |

Por mapa, sobre esa base:

| Mapa | Dominante | Contraste | Sombra |
| --- | --- | --- | --- |
| Puerto | naranja de tarde `#ffb066` | verde mar | ciruela `#9a6f8c` |
| Varadero | azul de luna `#2f6a74` | farol `#ffa24a` | `#0a1c38` |
| Salitrera | ocre `#e2b06c` | cielo turquesa `#62b4c8` | verde gris frío |
| Glaciar | azul hielo `#b4d2e6` | rojo de la estación `#d2452f` | `#0b2a4a` |
| Iquique | arena velada `#dcb47c` | banderas y agua `#0a4048` | café de casco `#2a2420` |
| Puente Alto | gris azulado `#8d8a98` | toldos, murales, mostaza | azul de tarde |

Proporción: dos tercios dominante, un cuarto sombra, el resto contraste.

## Luz

- Una luz principal con dirección clara y un relleno del color opuesto. En el juego el sol ya es así; falta separar más las sombras.
- Puerto y Puente Alto: sol bajo, a unos 17°. Salitrera: sol alto, a unos 48°. Varadero: luna por detrás del casco.
- La distancia aclara y toma el color del cielo; hacia el sol, la bruma se entibia.
- Cada farol tibio debe servir para algo: una entrada, una munición, un cruce.
- Cuatro valores bastan. Si la lámina en gris no se entiende, el color no la salva.

## Materiales

- **Zinc**: canaleta con relieve, brillo ancho, óxido que chorrea desde los bordes. Pintura gastada, no sucia.
- **Madera**: la veta sigue el largo de la pieza. Bordes más oscuros.
- **Piedra y adobe**: mate, con manchas grandes. Nada de ruido fino.
- **Hielo**: caras planas, azul adentro, blanco arriba.
- **Suelo mojado**: solo en Varadero y Puente Alto, en pozas grandes.
- **Tela**: toldos, ropa tendida y banderines. Es lo que se mueve en un mapa quieto.

## Formas

- Casas: caja, zócalo, marco claro, techo corto. La gracia está en la acumulación.
- Personajes: unas 6,5 cabezas de alto, hombros en cuña, manos y botas grandes. Un accesorio que cambie el contorno: bombo, poncho, sueste, capucha, casco, pelo.
- Armas: un color por arma y una forma por función. Madera el fusil, culata roja la escopeta, verde mar el francotirador, tubo oliva el lanzacohetes.
- Todoterreno: ruedas grandes, frente hueso, jaula mostaza. El escudo es bajo y partido para que la artillera se vea.
- **Iquique**: buques y banderas con cuidado. Sin caricaturas, sin sangre y sin personas reales. Los dos bandos reciben el mismo trato. Las proporciones son interpretadas; conviene revisarlas con una fuente histórica antes de llamarlas fieles.

## Mejoras para el juego, por prioridad

**Estado.** Ya están en el juego, aunque no siempre como se describen aquí: 1, 2, 3, 4, 5, 6, 7, 8, 10 y 12; del 13, solo las pozas, en Media y Alta. Quedan por hacer 9, 11 y 14, y los reflejos del agua. La lista conserva el texto original, escrito antes de programarlas.

La meta es 60 fps en un portátil con gráfica integrada. Los costos son estimaciones a partir del código, no mediciones: hay que medir cada paso en un equipo real, porque aquí solo se dibujó por software.

### Primero: lo que libera tiempo

1. **Sombras en dos capas.** Hoy `main.js` rehace el mapa de sombras de 2048 completo en cada fotograma, o en uno de cada dos si baja la calidad. El escenario no se mueve: hornear su sombra una vez por mapa y dejar un mapa de 1024 que siga al jugador solo para personajes y objetos. *Archivos:* `scene.js`, `main.js`. *Costo:* negativo, ahorra. *Esfuerzo:* medio.
2. **Unir las piezas de cada personaje.** Cada uno se dibuja con unas 40 mallas sueltas, contando el arma, y otra vez en las sombras. Juntarlas por parte móvil (torso, cabeza, brazos, dos piernas, arma) con color por vértice deja unas 6. *Archivos:* `actors.js`. *Costo:* negativo. *Esfuerzo:* medio.

### Después: lo que más se nota

3. **Rincones oscuros horneados.** Subdividir las caras grandes de `Batch` y oscurecer sus vértices junto al suelo y a los muros, con unos pocos rayos contra `world.solids` al cargar. Es lo que más acerca el juego a las láminas. *Costo por fotograma:* casi nulo; suma algo de carga y de triángulos. *Esfuerzo:* medio.
4. **Bruma con dirección y altura.** Cambiar la niebla lineal por una que se entibia hacia el sol y se acumula abajo. Son unas diez líneas en el trozo de niebla de three.js. *Archivos:* `scene.js`, `themes.js`. *Costo:* bajo. *Esfuerzo:* bajo.
5. **Curva de color por mapa.** Tinte de sombras, tinte de luces, contraste y saturación en el paso final de cada material, sin otra pasada de pantalla. Los valores de partida están en `tono`, en `test/arte/laminas/*.js`. *Costo:* bajo. *Esfuerzo:* bajo.
6. **Siluetas nuevas.** Cambiar las cajas por formas redondeadas y añadir los seis accesorios. Depende del punto 2. Las zonas de impacto no cambian. *Archivos:* `actors.js`. *Costo:* bajo. *Esfuerzo:* medio.
7. **Contraluz en los rivales.** Un borde claro según el ángulo de vista, más visible en Varadero y en las sombras del Puerto. Ayuda a jugar, no solo a mirar. *Costo:* bajo. *Esfuerzo:* bajo.

### Luego: oficio

8. **Relieve en zinc, madera y adoquín.** Mapas de normales pequeños (256) hechos por código. Solo en esos tres materiales. *Costo:* bajo a medio en pantalla completa; apagarlo cuando baje la calidad. *Esfuerzo:* bajo.
9. **Cielos con banco de nubes.** Pintar el cielo una vez en una textura al cargar y mover solo las nubes altas. Permite nubes mejores que las de ahora con menos cálculo. *Archivo:* `themes.js`. *Costo:* neutro o negativo. *Esfuerzo:* medio.
10. **Faroles que iluminan.** Sumar su color a los vértices cercanos al cargar, en vez de usar luces dinámicas. Clave en Varadero y Glaciar. *Costo:* nulo por fotograma. *Esfuerzo:* bajo si ya está el punto 3.
11. **Casas con más oficio.** Marcos, repisas, balcones y techos con alero en la primera fila; las lejanas siguen simples. *Costo:* bajo, todo va en la misma malla. *Esfuerzo:* bajo.
12. **Humo con volumen.** Bocanadas con un atlas pintado de 4 cuadros, sombra abajo y luz arriba. Para cohetes, chimeneas y piques. Limitar las que tapan la pantalla. *Archivo:* `fx.js`. *Costo:* medio. *Esfuerzo:* medio.
13. **Reflejos baratos.** En agua y pozas, el color del cielo más una columna estirada bajo cada farol. *Costo:* bajo. *Esfuerzo:* medio.
14. **Tela al viento.** Toldos, banderines y ropa movidos en el sombreador de vértices. *Costo:* bajo. *Esfuerzo:* bajo.

### No conviene

- El filtro de pincel de las láminas en tiempo real: ensucia la puntería y es caro.
- Reflejo completo del escenario en el agua: dibuja todo dos veces.
- Oclusión en espacio de pantalla y luz volumétrica: se parecen a los puntos 3 y 4 y cuestan mucho más.
- Muchas luces puntuales con sombra.

Si solo hay tiempo para tres cosas: 1, 3 y 4.

## Volver a dibujar las láminas

```bash
BROKER=9174 PORT=8174 node test/serve.js
node test/arte/render.cjs puerto todo          # luz y pintura; unos minutos sin tarjeta gráfica
node test/arte/render.cjs puerto todo 7 960    # prueba rápida en shots/arte/
node test/arte/render.cjs puerto pintura       # solo repinta la última luz
node test/arte/render.cjs color pintura        # al final: usa las otras láminas
```

| Archivo | Contenido |
| --- | --- |
| `test/arte/laminas/` | una lámina por archivo: cámara, luz, color y maqueta |
| `test/arte/estudio.js` | pasadas de luz, bruma, agua y curva de color |
| `test/arte/pinta.js` | pinceladas, resplandor y grano |
| `test/arte/kit.js`, `piezas.js`, `materiales.js`, `cielo.js` | geometría, construcciones, texturas y cielo |
| `test/arte/figura.js`, `armas.js`, `vehiculo.js` | personajes, armas y todoterreno |

Las maquetas usan three.js, igual que el juego, así que personajes, armas y vehículo sirven de punto de partida. Tienen demasiados triángulos para copiarlos tal cual.
