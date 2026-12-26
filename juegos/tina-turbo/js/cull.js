// Qué se dibuja: desde cada tramo del río solo se ven algunas partes de la casa. visible.js trae esa tabla ya calculada
// (test/hornear.cjs la rehace) y aquí se aplica cada cuadro, junto con el nivel de detalle según la distancia.
// También ordena de cerca a lejos, para que la tarjeta no pinte dos veces lo que luego queda tapado.
import { SECTOR, SEES } from './visible.js';
const NAT = /^(sky|nubes)$/;

export class Cull {
  constructor(root, tr) {
    this.tr = tr; this.list = []; this.loc = {}; this.on = true; let n = 0;
    root.traverse(o => { if (!o.isMesh || NAT.test(o.name)) return; o.name ||= 'o' + n++; o.updateWorldMatrix(true, false); if (o.isInstancedMesh ? !o.boundingSphere : !o.geometry.boundingSphere) (o.isInstancedMesh ? o : o.geometry).computeBoundingSphere(); const s = (o.isInstancedMesh ? o : o.geometry).boundingSphere.clone().applyMatrix4(o.matrixWorld); this.list.push({ o, c: s.center, r: s.radius, bits: null, water: /^w\d/.test(o.name) }); });
    this.ok = SEES.piezas === this.list.length; if (this.ok) for (const k of this.list) { const h = SEES[k.o.name]; if (h) k.bits = Uint8Array.from(h, c => parseInt(c, 16)); } // si la casa cambió y la tabla no, se dibuja todo
  }
  grass(k) { for (const { o } of this.list) if (o.isInstancedMesh && o.name[0] === 'h') { o.userData.n ??= o.count; o.count = Math.ceil(o.userData.n * k); } }
  inside(p) { const L = this.tr.locate(p.x, p.z, null, this.loc); return L.m > -.5 && p.y < L.y + 8.5 && p.y > L.y - 1 ? Math.floor(L.s / SECTOR) : -1; }
  update(cam, far) { // far: a partir de cuántos metros basta el modelo sencillo
    const p = cam.position, s = this.on && this.ok ? this.inside(p) : -1;
    for (const k of this.list) { k.o.visible = s < 0 || !k.bits || !!(k.bits[s >> 2] >> (s & 3) & 1); if (k.o.visible) { const d = k.c.distanceTo(p) - k.r; k.o.low = d > (k.o.low ? far - 2 : far + 2); if (!k.water) k.o.renderOrder = k.r > 75 ? -8 : Math.min(-9, Math.round(d / 6) - 50); } }
  }
}
