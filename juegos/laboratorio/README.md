# Laboratorio de juegos

Prototipos multijugador para validar ideas. Página estática, sin compilación: se publica la carpeta tal cual.

- `index.html` y `lista.json`: la portada. Solo muestra los juegos con `"listo": true` y su captura `img/<id>.jpg`.
- `kit/`: todo lo común (red, salas, bots, relevo, menús, cámara, entrada, sonido, efectos). La API está en [kit/README.md](kit/README.md).
- `<id>/index.html` y `<id>/game.js`: un prototipo.
- `vendor/`: PeerJS y tipografías libres, con sus licencias.

## Probar

```
npm install                                   # solo el intermediario local de pruebas
npm start                                     # http://localhost:8200/<id>/?broker=9200
npm test                                      # kit y rondas de bots de todos los terminados
ID=<id> node --test test/bots.test.js         # rondas de bots de uno
NODE_PATH=/opt/node-tools/node_modules ID=<id> WEB=8200 BROKER=9200 node test/red.cjs
NODE_PATH=/opt/node-tools/node_modules ID=<id> WEB=8200 node test/captura.cjs <carpeta>
```

Los votos de la portada se guardan solo en el navegador de cada persona; "Copiar mis votos" los pasa a texto.
