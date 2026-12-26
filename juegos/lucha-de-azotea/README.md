# Lucha de Azotea

Pelea de plataformas en 2D para hasta seis personas, en el navegador. Cada golpe sube el porcentaje de daño, y con él lo lejos que sales volando. Quien sale de la pantalla pierde una vida; gana la última persona de pie.

![Menú del juego](docs/captura.jpg)

## Jugar

- **Jugar ahora**: entra a una sala pública o abre una. Los bots llenan los lugares libres y se los ceden a quien llegue.
- **Crear sala**: da un código de cinco letras y un enlace para compartir.
- **Entrar con código** y **Solo con bots** (cuatro niveles: Tranquilos, Bravos, Rudos y Leyendas).
- **Entrenar un minuto**: nueve pruebas cortas, de correr a tu primer remate.

En sala pública, a quien no toca nada durante 30 segundos se le avisa; a los 45 un bot pelea por él hasta que vuelva, y a los dos minutos y medio sale de la sala.

Si no hay conexión con otras personas, el juego lo avisa y sigue contra bots.

| Acción | Teclas | Detalle |
| --- | --- | --- |
| Moverte | A D o flechas | |
| Saltar | W, Espacio | otra vez en el aire: salto doble |
| Agacharte | S | baja de una plataforma o cae más rápido |
| Golpe | J o clic | cambia con la dirección; mantén para cargar |
| Agarrar | K o clic derecho | rival, silla, piñata o escalera; otra vez para lanzar |
| Esquivar | L o Shift | ruedas, o te impulsas en el aire |
| Especial | E o I | distinto en cada luchador |
| Burla | 1 a 4 | |
| Pausa | Esc | controles, volumen y sacudidas |

También hay controles táctiles. Con un mando se juega y se recorren los menús: palanca, A salta, X golpea, B agarra, Y especial, RB esquiva, Start pausa.

Luchadores: **Trompo Loco** (equilibrado), **Doña Chancla** (distancia), **Gran Tamal** (peso pesado) y **La Colibrí** (veloz). Azoteas: Vecindad La Esperanza, Mercado de la Feria y Cine Estrella.

## Cómo está hecho

Sitio estático, sin compilar: se sirve tal cual (por ejemplo con GitHub Pages desde la raíz de `main`). Todo el dibujo y el sonido se hacen con código.

- `js/sim.js`, `js/bots.js`, `js/match.js`, `js/data.js`: la pelea, los bots, la sala y los datos. Sin DOM.
- `js/drill.js`: el entrenamiento, una sala con una lista de pruebas.
- `js/net.js`: WebRTC con PeerJS. El navegador de quien abre la sala decide todo y valida lo que recibe; si se va, otra persona retoma la misma sala. El servidor público de PeerJS solo presenta a los navegadores.
- `js/check.js`: revisa lo que el invitado recibe del anfitrión.
- `js/guest.js`: adelanta tu movimiento y suaviza el de los demás.
- `js/puppet.js`, `js/scenery.js`, `js/render.js`, `js/print.js`: luchadores, azoteas, cámara y trama de imprenta.
- `js/audio.js`, `js/input.js`, `js/main.js`: sonido, controles e interfaz.

En redes muy cerradas (algunas empresas o datos móviles) WebRTC puede no conectar, porque no hay servidor TURN propio.

## Desarrollo

```
npm install
npm start          # http://localhost:8080
npm test           # simulación, bots y sala
```

Las pruebas incluyen peleas de bots en serie que vigilan el equilibrio entre luchadores y que cada nivel le gane al anterior. Si cambias pesos o fuerzas en `js/data.js`, córrelas.

Prueba con dos navegadores (requiere Playwright): `BROKER=9000 npm start` y, en otra terminal, `node test/net.e2e.cjs`.

## Licencias de terceros

PeerJS (MIT) y las tipografías Holtwood One SC y Sofia Sans Extra Condensed (SIL OFL). Sus textos están en `vendor/`.
