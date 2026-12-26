# Doblez

Duelo de cartas vivas para 2 a 4 personas, en el navegador y sin instalar nada. Cada quien elige en secreto, en 12 segundos, qué cartas pone sobre una hoja de 5x5. Al sellar todos, las cartas se levantan en origami y actúan a la vez.

## Cómo se juega

- Cada ronda llegan 3 gotas de tinta (se guardan hasta 7) y dos cartas (hasta 5 en la mano).
- Una figura se despliega en tu orilla o al lado de una figura tuya. Además, una de tus figuras puede dar un paso.
- La fuerza es un solo número: lo que aguanta y con lo que choca. Si dos figuras caen en la misma casilla, queda la más fuerte y pierde lo que valía la otra.
- La rejilla de la carta dice dónde golpea. Todas golpean a la vez, salvo la que lleva "Primero".
- Los gestos ocurren una vez. Los secretos quedan doblados: el rival ve el papel, no lo que hay dentro.
- Al cerrar la ronda, cada farol ocupado da 1 punto y el de la luciérnaga da 3. Un aro avisa a qué farol volará después.
- Quien va 8 puntos por detrás recibe una gota más. Gana quien llega primero a la meta: 32 entre dos, 26 entre tres, 22 entre cuatro.

Tres mazos de doce cartas (Bandada, Arboleda y Teatrillo) y tres cartas invitadas que se eligen antes de empezar.

| Teclado y ratón | Táctil |
| --- | --- |
| Arrastra una carta a su casilla, o elígela con 1 a 5 y coloca con flechas e Intro | Arrastra, o toca la carta y después la casilla |
| Tab elige una figura para su paso. Z deshace. Intro o R sella | Toca tu figura y su destino. El botón redondo sella |
| V muestra los golpes rivales, G los gestos, Esc la pausa | Toca una figura ajena para ver dónde golpea |

## Red

No hay servidor de juego. PeerJS presenta a los navegadores y los datos van directos por WebRTC hasta quien hace de anfitrión, que decide y valida todo. A cada asiento solo se le manda lo que puede ver: su mano, cuántas cartas tienen los demás y las jugadas una vez abiertas. Si el anfitrión se va, otra persona hereda la mesa con el tablero, los puntos y las tintas. Las manos de quienes no vuelven se reparten de nuevo.

Límite conocido: el anfitrión es un navegador más, así que alguien que modifique su propio programa podría mirar las jugadas que custodia. Entre amistades basta; para competir en serio haría falta un servidor.

## Desarrollo

Sitio estático, sin compilación. Sirve la carpeta con cualquier servidor web.

```
npm install                          # solo para las pruebas (intermediario local)
PORT=8143 BROKER=9143 npm start      # http://localhost:8143/?broker=9143
npm test                             # reglas, partidas enteras de bots y validación de mensajes
npm run sim -- 300 2 1               # simula duelos para equilibrar: cuántos, jugadores, nivel
npm run e2e                          # dos navegadores de verdad (requiere playwright)
```

- `js/cards.js`, `js/rules.js`, `js/match.js`, `js/bots.js`: el juego, en módulos puros sin DOM.
- `js/valid.js`: lo que un invitado acepta de un anfitrión. `js/net.js`: salas, partida pública y relevo.
- `js/figures.js`: las 36 figuras, dobladas a mano en coordenadas. `js/paper.js` y `js/scene.js`: papel, luz y animación.
- `js/hud.js`, `js/main.js`, `js/logo.js`, `js/audio.js`: interfaz, entrada, título y sonido sintetizado.

## Licencias

three.js y PeerJS (MIT). Kaisei Decol y Zen Maru Gothic (SIL OFL 1.1). Los textos completos están en `vendor/`.
