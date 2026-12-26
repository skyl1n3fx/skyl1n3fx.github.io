# Kit de prototipos

`arrancar(def)` recibe la definición de un juego y pone todo lo demás: partida pública, sala con código y enlace, bots que rellenan y ceden sitio, relevo de anfitrión, instantáneas e interpolación, predicción, menú con el juego vivo detrás, cuenta atrás, resultado, revancha, pausa, volumen, controles, sonido, partículas y cámara.

Un prototipo son dos archivos. `game.js` **no puede tocar el DOM al importarse**: las pruebas lo cargan en Node. Copia `bomba-caliente/index.html` y cambia título y descripción.

## Ejemplo completo

```js
// monedas/game.js: gana quien recoge más monedas en 60 segundos
const W = 1600, H = 900, r = 34;
const mover = (j, ent, dt) => { j.x = Math.max(r, Math.min(W - r, j.x + ent.x * 380 * dt)); j.y = Math.max(r, Math.min(H - r, j.y + ent.y * 380 * dt)); };

export default {
  id: 'monedas', titulo: 'Monedas', frase: 'Recoge más que nadie en un minuto.',
  min: 2, max: 6, plazas: 4, duracion: 60, letra: 'Titan One', borde: 'onda',
  colores: { fondo: '#2f7f6f', panel: '#fff6df', tinta: '#17302b', acento: '#ffb627', sobre: '#17302b', jugadores: ['#e4572e', '#2f6fde', '#f2c14e', '#8e4fc9', '#2bb673', '#ff7fa5'] },
  mundo: { w: W, h: H },
  controles: { palanca: true, botones: [{ id: 'a', texto: 'Saltar', ayuda: 'Saltar lejos', teclas: ['Space'], raton: 0 }], texto: { palanca: 'Correr' } },
  reglas: {
    crear: u => ({ jugadores: {}, monedas: Array.from({ length: 6 }, (_, id) => ({ id, x: u.entre(80, W - 80), y: u.entre(80, H - 80) })) }),
    entrar(e, j) { const a = j.i / j.n * Math.PI * 2; e.jugadores[j.id] = { x: W / 2 + Math.cos(a) * 300, y: H / 2 + Math.sin(a) * 300, puntos: 0, rec: 0 }; },
    salir(e, id) { delete e.jugadores[id]; },
    tick(e, dt, ent, u) {
      for (const id in e.jugadores) {
        const j = e.jugadores[id], m = ent[id]; mover(j, m, dt); j.rec = Math.max(0, j.rec - dt);
        if (m.pulso.a && j.rec <= 0) { j.rec = 2; mover(j, m, 0.4); u.emitir('salto', { x: j.x, y: j.y }); }
        for (const c of e.monedas) if (Math.hypot(c.x - j.x, c.y - j.y) < r + 20) { j.puntos++; u.emitir('moneda', { id, x: c.x, y: c.y }); c.x = u.entre(80, W - 80); c.y = u.entre(80, H - 80); }
      }
    },
    bot(e, id) { const j = e.jugadores[id], c = [...e.monedas].sort((a, b) => Math.hypot(a.x - j.x, a.y - j.y) - Math.hypot(b.x - j.x, b.y - j.y))[0], d = Math.hypot(c.x - j.x, c.y - j.y) || 1; return { x: (c.x - j.x) / d, y: (c.y - j.y) / d }; },
    resultado: e => (e.reloj <= 0 ? { puntos: Object.fromEntries(Object.entries(e.jugadores).map(([id, j]) => [id, j.puntos])) } : null),
  },
  interpolar: { jugadores: ['x', 'y'] },
  predecir(j, ent, dt) { mover(j, ent, dt); },
  marcador: (e, id) => ({ puntos: e.jugadores[id]?.puntos ?? 0 }),
  recarga: (e, id) => ({ a: (e.jugadores[id]?.rec ?? 0) / 2 }),
  dibujar(c, v, k) {
    c.fillStyle = '#3f9c88'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffb627';
    for (const m of v.e.monedas) { c.beginPath(); c.arc(m.x, m.y, 20, 0, 7); c.fill(); }
    for (const id in v.e.jugadores) { const j = v.e.jugadores[id]; c.fillStyle = k.color(id); c.beginPath(); c.arc(j.x, j.y, r, 0, 7); c.fill(); k.etiqueta(c, j.x, j.y + 56, id); }
  },
  alEvento({ t, d }, v, k) {
    if (t === 'moneda') { k.sonar('moneda', { x: d.x }); k.estallido({ x: d.x, y: d.y, color: '#ffb627', n: 12 }); if (d.id === v.yo) k.sacudir(0.2); }
    if (t === 'salto') { k.sonar('salto', { x: d.x }); k.anillo({ x: d.x, y: d.y }); }
  },
};
```

## Definición

| Campo | Qué es |
| --- | --- |
| `id`, `titulo`, `frase` | `id` = nombre de la carpeta. `frase`: cómo se juega, en una línea; sale en el menú y en la cuenta atrás |
| `min`, `max`, `plazas` | Personas; `plazas` = cuántos hay en la mesa contando bots (por defecto `max`) |
| `duracion` | Segundos. Si existe, el kit crea y descuenta `e.reloj` y lo muestra. Tope absoluto de una partida: 300 s |
| `colores` | `fondo`, `panel`, `tinta`, `acento`, `sobre` (texto sobre el acento) y `jugadores` (uno por persona, mínimo `max`) |
| `letra`, `cifras` | Tipografía de títulos y, si sus números se leen mal, otra para los números. Están en `letras.css` |
| `borde` | Canto del panel: `recto`, `comic`, `rasgado`, `onda` |
| `mundo`, `margen`, `demo` | Tamaño del mundo, aire alrededor (1.03) y segundos que se adelanta la partida del menú (5) |
| `controles` | `palanca`, `puntero` (booleanos), `botones: [{ id: 'a'..'d', texto, ayuda, teclas, raton }]`, `texto: { palanca, puntero }` |
| `interpolar` | Colecciones de `e` que se suavizan: `['x', 'y', '~a']` (`~` = ángulo) para objetos por id o listas de objetos; `'lista'` para listas planas de números |
| `salto` | Distancia a partir de la cual un movimiento es un teletransporte y no se suaviza (200) |
| `cierre` | Segundos entre el final y el resultado (1.8). `tick` sigue corriendo con entradas neutras |
| `puntosTexto(p)` | Texto de los puntos en la tabla final |
| `version` | Súbela si cambias el estado de forma incompatible |

## Reglas (puras: sin DOM, sin `Math.random`, sin reloj)

`u` trae `u.rng()`, `u.entre(a, b)`, `u.elige(lista)` y `u.emitir(tipo, datos, soloPara?)`. El estado `e` es JSON sencillo y **debe** tener `e.jugadores[id]`; las posiciones van en `x` e `y`.

- `crear(u, { ronda, n })`: el estado sin personas. `entrar(e, { id, i, n, bot, tarde }, u)`: una vez por persona; `tarde` si llega con la ronda empezada. `salir(e, id, u)`. `empezar(e, u)`: opcional, ya con todos dentro.
- Normalmente quien llega **hereda el cuerpo de un bot** y quien se va lo deja, así que `entrar` y `salir` casi nunca se llaman a media ronda. `activo(e, id)` (opcional) dice si ese cuerpo sigue en juego, para no heredar a un eliminado.
- `tick(e, dt, ent, u)`: `dt` varía (hasta 1/30). `ent[id]` = `{ x, y, px, py, p, a, b, c, d, pulso }`. `x, y` nunca pasan de longitud 1. `px, py` en unidades del mundo, o `null` si aún no hay puntero. `p` = puntero apretado. `pulso.a` es cierto solo en el paso en que se aprieta: úsalo para acciones; los toques cortos no se pierden. No conserves referencias a `ent`.
- `bot(e, id, memoria, u, dt)`: devuelve una entrada como la de una persona. `memoria` es suya durante la ronda. Que tarde en reaccionar y falle a veces; y que no use información que una persona no vería.
- `resultado(e, u)`: `null` mientras se juega; al final `{ puntos: { id: n }, ganadores?: [ids], frase?, exito? }`. Sin `ganadores` ganan los de más puntos (con cero puntos, empate). `exito: true/false` solo en cooperativos.
- `validarEntrada(cruda, base)`: solo para campos propios (por ejemplo `fuerza`). Devuelve `{ ...base, fuerza }` con cada campo acotado: `cruda` viene de la red.
- `instantanea(e, id)`: solo si hay información oculta. Devuelve lo que puede saber esa persona (`id` es `null` en el menú). El propio anfitrión también ve solo eso; al terminar la ronda se ve todo.
- `restaurar(e, u)`: con `instantanea`, reconstruye un estado completo a partir de lo que veía un invitado. Si no existe, al relevar al anfitrión la ronda empieza de nuevo.

## Dibujo

- `dibujar(c, v, k)`: en unidades del mundo, con la cámara puesta. `encima(c, v, k)`: igual, por encima de las partículas. `hud(c, v, k, { w, h })`: en píxeles de pantalla.
- `v`: `e` (estado suavizado), `yo` (`null` en el menú), `fase` (`cuenta`, `juego`, `cierre`, `fin`), `resta`, `ronda`, `lista`, `t`, `dt`, `demo`, `uso` (`teclado` o `tactil`), `vertical`, `esc` (píxeles por unidad), `visible` (`x0 y0 x1 y1` del mundo a la vista: pinta el fondo hasta ahí).
- `camara(v, k)`: devuelve `{ x, y, ancho, alto }` a encuadrar o `null` para ver el mundo entero. En un teléfono vertical un mundo ancho queda diminuto: si `v.vertical`, encuadra un trozo que siga a `v.yo`.
- `alEvento({ t, d }, v, k)`: sonido e impacto de cada suceso emitido. Llega a la vez que se ve. `alEmpezar(v, k)`: al cambiar de ronda, para vaciar tus listas visuales.
- `leer(ent, v, k)`: retoca la entrada local antes de enviarla (por ejemplo, calcular `ent.fuerza` al arrastrar).
- `predecir(j, ent, dt, e, yo)`: mueve a tu propio personaje sin esperar a la red; usa la misma función que `tick`. `ent` no trae `pulso`. Solo movimiento, nada de golpes ni puntos.
- `marcador(e, id)`: `{ puntos?, fuera? }` para las fichas de arriba. `recarga(e, id)`: `{ a: 0..1 }`, lo que falta para poder usar el botón.

`k`: `color(id)`, `nombre(id)`, `letra`, `etiqueta(c, x, y, id, { tam, color, borde })`, `capa(nombre, w, h, pinta, clave)` (lienzo guardado para fondos caros; se dibuja con `drawImage(k.capa(...), x, y, w, h)`), `sacudir(0..1)`, `acercar(0.05)`, `sonar(nombre, { x, tono, vol })`, `estallido({ x, y, n, color, vel, vida, tam, forma, grav, roce, rumbo, abanico })` con forma `bola`, `cuadro`, `chispa`, `estrella` o `humo`, `anillo({ x, y, color, de, a, vida, grosor })`, `rotulo({ x, y, texto, color, borde, tam, vida, sube, giro })`.

Sonidos: `clic tic golpe empuje pum zas tajo salto chof gota paso moneda roto campana silbato caida no cuenta ya victoria derrota`. Uno propio: `k.sonar((d, t, tono, { nota, soplo }) => nota(d, t, { de: 300, a: 900, dur: 0.2 }))`.

## Peso en la red

Se envía 20 veces por segundo, y solo las claves de primer nivel de `e` que cambiaron. Lo que no cambia (muros, mapa) ponlo en su propia clave: viaja una vez. Para cientos de cosas usa una lista plana de números redondeados (`[x0, y0, x1, y1…]`) con `interpolar: 'lista'`. La prueba avisa por encima de 160 KB/s.

## Antes de darlo por terminado

1. `ID=<id> node --test test/bots.test.js`: mira la duración, quién gana y cuántas veces gana quien no toca nada.
2. `ID=<id> WEB=… BROKER=… node test/red.cjs`: dos navegadores, relevo, partida pública y sin red.
3. `ID=<id> WEB=… node test/captura.cjs <carpeta>`: menú, cuenta, partida, resultado y teléfono. Con `PORTADA=<segundos>` guarda `img/<id>.jpg`.

En el navegador, `window.lab` da `ses`, `v`, `modo`, `pantalla` y `errores`.
