# Expreso Estrella

Correrías sobre los techos de un tren que cruza el espacio de estación en estación. Hasta seis pasajeros en el navegador, sin cuentas ni servidor propio.

El viaje dura tres minutos y tiene cuatro paradas. Lo que llevas a la espalda se convierte en puntos en cada estación; si caes o te golpean, lo sueltas. Mientras tanto la cola del tren se desengancha vagón a vagón, y el último siempre lleva una estrella que vale 50. Se compite por la carga y se coopera por el botín: entre todos ganan hasta tres estrellas.

Cada semilla arma un tren distinto con siete clases de vagón: carga, invernadero (hojas y flores que rebotan), acuario (se nada), cocina (llamaradas), biblioteca (estantes y libros voladores), jaula de gravedad cero y correo (cintas y trampolín neumático). En los túneles todo lo alto se pliega y hay que agacharse.

## Controles

| Acción | Teclado | Ratón | Táctil |
| --- | --- | --- | --- |
| Correr | A D o flechas | | Pulgar izquierdo |
| Saltar | Espacio, W o arriba | | Botón grande |
| Agacharse, barrer en carrera | S o abajo | | Palanca abajo |
| Gancho: colgarse, atrapar, rescatar | E, K o Mayús | Clic izquierdo, apuntando | Ancla |
| Empujar | F o J | Clic derecho | Flecha |
| Gestos | 1 a 4 | | Cara |
| Pausa | Escape o P | | Botón de pausa |

Con teclado y táctil el gancho apunta solo: a quien cae, al farol de delante o a la carga fuera de alcance.

## Probar en local

```
npm install
PORT=8141 BROKER=9141 npm start   # sitio e intermediario PeerJS local
npm test                          # reglas, con partidas enteras de bots
npm run e2e                       # dos navegadores reales; PARTE=1, 2 o 3 corre un solo tramo y BASE cambia la dirección
```

Abre `http://localhost:8141/?broker=9141` para usar el intermediario local; sin ese parámetro usa el público de PeerJS. El sitio es estático: basta con servir la carpeta, también desde una subruta.

## Cómo está hecho

- `js/train.js`, `sim.js`, `journey.js`, `bots.js`, `match.js`: el tren por semilla, la física a 60 pasos por segundo y las reglas. No tocan el DOM.
- `js/net.js`: WebRTC con PeerJS. El navegador de quien abre la sala hace de anfitrión, simula y valida todo. Si se va, otro toma el relevo con el tren como estaba.
- `js/check.js`: lo que manda el anfitrión también se revisa antes de usarlo.
- `js/client.js`: adelanta al corredor propio, corrige con cada paquete y suaviza a los demás.
- `js/ink.js`, `wagons.js`, `sky.js`, `cast.js`, `fx.js`, `view.js`: Canvas 2D. Cada vagón y cada telón se dibuja una vez con su grano de imprenta y después solo se copia.
- `js/audio.js`: efectos y música sintetizados con WebAudio.

El intermediario solo presenta a los jugadores. En redes muy cerradas puede no lograrse la conexión directa; entonces el juego lo dice y sigue con bots.

Tipografías Emblema One y Jost (OFL) y PeerJS (MIT), con sus licencias en `vendor/`.
