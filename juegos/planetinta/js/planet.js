// El planeta: todas las losetas en una sola malla. Una textura guarda por loseta (color, color previo, instante, tipo)
// y el sombreador las hace saltar y dar la vuelta en onda cuando cambian de dueño.
import * as T from 'three';
import { sphere, WORLDS, CRATERS, AXIS } from './worlds.js';
import { Sphere, tangent, cross, dot, angle, randomDir } from './sphere.js';
import { R, PALETTE, SKIN, GOLD, join, ball, clay } from './look.js';
const W = 64, H = Math.ceil(sphere.n / W);

const TILE_GLSL = /* glsl */`
uniform highp sampler2D uTiles, uAura; uniform float uTime, uGrow; uniform vec3 uPal[10]; uniform vec4 uShock[3]; uniform float uForce[3];
vec4 tileData(float id){ int i=int(id+.5); return texelFetch(uTiles, ivec2(i%${W}, i/${W}), 0); }
vec2 aura(float id){ int i=int(id+.5); return texelFetch(uAura, ivec2(i%${W}, i/${W}), 0).xy*vec2(1.,255.); } // x: promesa de captura, y: tipo de loseta
// Onda que recorre el suelo tras un lazo grande
float shock(vec3 d){ float h=0.; for(int i=0;i<3;i++){ if(uForce[i]<=0.) continue; float f=(uTime-uShock[i].w)*1.7, x=acos(clamp(dot(d,uShock[i].xyz),-1.,1.))-f; h+=uForce[i]*exp(-x*x*70.)*exp(-f*1.5)*step(0.,f); } return h; }
// x: altura del salto, y: giro (0..1), z: mezcla de color
vec3 tileAnim(vec4 d){ float t=uTime-d.z; if(t<0.||t>1.6) return vec3(0.,0.,step(0.,t));
  float big=step(.5,d.w)*step(d.w,2.5); float len=mix(.3,.62,big), k=clamp(t/len,0.,1.);
  float h=sin(k*3.1416)*mix(.16,1.15,big); float s=max(0.,t-len); h-=exp(-s*7.)*sin(s*17.)*mix(.05,.2,big)*step(len,t);
  float e=k*k*(3.-2.*k); return vec3(h, big*e, smoothstep(.1,mix(.5,.6,big),k)); }`;

const gold = new T.Color(GOLD);
export class Planet {
  constructor(scene) {
    this.data = new Float32Array(W * H * 4); this.vis = new Uint8Array(sphere.n); this.world = WORLDS[0]; this.sets = [];
    this.aura = new Uint8Array(W * H * 2); this.auraT = new T.DataTexture(this.aura, W, H, T.RGFormat, T.UnsignedByteType); this.glow = new Map(); this.want = new Set(); this.wave_ = 0;
    for (let i = 0; i < sphere.n; i++) this.data[i * 4 + 2] = -10;
    this.tex = new T.DataTexture(this.data, W, H, T.RGBAFormat, T.FloatType); this.tex.needsUpdate = true;
    this.near = Array.from({ length: 8 }, () => new T.Vector4(0, 0, 0, 0));
    this.u = { uTiles: { value: this.tex }, uTime: { value: 0 }, uPal: { value: [...PALETTE, PALETTE[0]].map(c => new T.Vector3(c.r, c.g, c.b)) }, uAura: { value: this.auraT }, uGrow: { value: 1 }, uMine: { value: new T.Color() }, uShock: { value: [0, 1, 2].map(() => new T.Vector4(0, 1, 0, -9)) }, uForce: { value: [0, 0, 0] }, uNear: { value: this.near }, uEye: { value: new T.Vector3() }, uMe: { value: new T.Vector4() } }; // uMe.w: 1 si hay que despejar la vista
    this.group = new T.Group(); scene.add(this.group);
    this.group.add(this.tiles()); this.propMat = this.propShader(); this.frustum = new T.Frustum(); this.tmp = new T.Sphere(); this.pm = new T.Matrix4(); this.tick = 0; this.set3d(WORLDS[0]);
  }

  tiles() {
    const pos = [], nor = [], cen = [], info = [], coarse = new Sphere(1), lots = coarse.dirs.map(() => []);
    sphere.dirs.forEach((c, i) => {
      const idx = lots[coarse.nearest(c)];
      const cs = sphere.corners[i], n = cs.length, b = pos.length / 3;
      const put = (dir, h, nn, ring) => { pos.push(dir[0] * h, dir[1] * h, dir[2] * h); const l = Math.hypot(...nn); nor.push(nn[0] / l, nn[1] / l, nn[2] / l); cen.push(...c); info.push(i, ring); };
      const lerp = (q, k) => c.map((v, j) => v + (q[j] - v) * k), out = (q, k) => { const o = q.map((v, j) => v - c[j]), l = Math.hypot(...o); return c.map((v, j) => v + o[j] / l * k); };
      put(c, R + 0.035, c, 0);
      for (const q of cs) put(lerp(q, 0.72), R + 0.02, out(q, 0.16), 1);
      for (const q of cs) put(lerp(q, 0.94), R - 0.06, out(q, 1.1), 2);
      for (const q of cs) put(lerp(q, 0.96), R - 0.34, out(q, 6), 3);
      put(c, R - 0.34, c.map(v => -v), 4);
      for (let k = 0; k < n; k++) { const m = (k + 1) % n, a = b + 1, d = a + n, e = d + n; idx.push(b, a + k, a + m, a + k, d + k, d + m, a + k, d + m, a + m, d + k, e + k, e + m, d + k, e + m, d + m, e + n, e + m, e + k); }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('aCen', new T.Float32BufferAttribute(cen, 3)); g.setAttribute('aInfo', new T.Float32BufferAttribute(info, 2));
    const m = this.mat = new T.MeshStandardMaterial({ roughness: 0.8 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 aCen; attribute vec2 aInfo; varying float vAura, vKind; varying vec3 vPaint; varying float vWet; varying vec3 vObj; varying float vRing; ${TILE_GLSL}
        vec3 rotA(vec3 v, vec3 k, float a){ return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a)); }`)
        .replace('#include <beginnormal_vertex>', `
        vec4 td=tileData(aInfo.x); vec3 an=tileAnim(td); float own=step(.5,td.x), was=step(.5,td.y)*step(td.y,8.5); float wetK=mix(was,own,an.z);
        float hsh=fract(sin(aInfo.x*12.9898)*43758.5453);
        vec3 axis=normalize(cross(aCen, normalize(vec3(hsh-.5,.7-hsh,hsh*hsh-.3)))); float turn=an.y*6.28318;
        vec3 objectNormal=normalize(mix(normal, aCen, .35*wetK*step(aInfo.y,2.5))); if(an.y>0.) objectNormal=rotA(objectNormal,axis,turn);`)
        .replace('#include <begin_vertex>', `
        vec3 base=aCen*${R.toFixed(1)}; vec3 rel=position-base; float up=dot(rel,aCen); rel=(rel-aCen*up)*mix(.95,1.035,wetK)*(1.-.12*min(1.,max(0.,an.x)))+aCen*up;
        if(an.y>0.) rel=rotA(rel,axis,turn);
        vec2 au=aura(aInfo.x); vAura=au.x; vKind=au.y; float sk=shock(aCen);
        float relief=(hsh-.5)*.05+wetK*.07+step(2.5,au.y)*.2+sk*.75+au.x*(.1+.07*sin(uTime*7.+hsh*2.));
        vec3 transformed=(base+rel+aCen*(an.x+relief*step(aInfo.y,2.5)+sk*.6*step(2.5,aInfo.y)))*(abs(au.y-1.)<.5?0.:1.); vObj=position; vRing=aInfo.y;
        vec3 cA=uPal[int(td.y+.5)], cB=uPal[int(td.x+.5)]; vPaint=mix(cA,cB,an.z)*(.95+.1*hsh); vPaint=mix(vPaint, vec3(1.), .35*clamp(an.x*.6,0.,1.)*step(.5,td.w)); vPaint=mix(vPaint,vec3(1.),min(.55,sk*.8)); vWet=wetK;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vPaint; varying float vWet, vAura, vKind; varying vec3 vObj; varying float vRing; uniform vec3 uMine;
        float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float vn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <color_fragment>', `diffuseColor.rgb=vPaint; float gem=0.;
        if(abs(vKind-2.)<.4){ vec3 au=vec3(${gold.r.toFixed(3)},${gold.g.toFixed(3)},${gold.b.toFixed(3)}); diffuseColor.rgb=mix(mix(diffuseColor.rgb,au,.62),diffuseColor.rgb,vWet); diffuseColor.rgb*=1.-.3*smoothstep(.5,.46,vRing); gem=smoothstep(.43,.38,vRing); diffuseColor.rgb=mix(diffuseColor.rgb,au*1.15,gem); }
        float k=vAura*1.9, dab=vAura>.01?1.-smoothstep(k-.09,k,vRing):0.; diffuseColor.rgb=mix(diffuseColor.rgb, mix(uMine,vec3(1.),.12+.3*smoothstep(k-.34,k-.06,vRing)), dab*.86); // la promesa crece en cada loseta como una gota que cae
        diffuseColor.rgb*=mix(1.,.62,smoothstep(1.7,2.9,vRing)*(1.-.45*vWet));`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(mix(.88,.36,vWet),.34,max(dab,gem));`)
        .replace('#include <normal_fragment_maps>', `
        { vec3 q=vObj*2.6; float e=.12; float n0=vn(q); vec3 gr=vec3(vn(q+vec3(e,0,0))-n0, vn(q+vec3(0,e,0))-n0, vn(q+vec3(0,0,e))-n0)/e;
          normal=normalize(normal-(viewMatrix*vec4(gr,0.)).xyz*mix(.26,.16,vWet)); }`);
    };
    // Las losetas se dibujan por parches para no enviar a la tarjeta la cara oculta del planeta
    const all = new T.Group(); this.patches = []; g.setIndex(lots.flat()); let from = 0;
    lots.forEach((l, i) => { const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); q.setDrawRange(from, l.length); from += l.length; const d = coarse.dirs[i]; q.boundingSphere = new T.Sphere(new T.Vector3(...d).multiplyScalar(R), 4.4); const o = new T.Mesh(q, m); o.receiveShadow = true; all.add(o); this.patches.push([o, d]); });
    return all;
  }

  propShader() {
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute float aMask, aTile; uniform vec4 uNear[8]; uniform vec3 uEye; uniform vec4 uMe; ${TILE_GLSL}`)
        .replace('#include <begin_vertex>', `vec3 transformed=position; vec4 td=tileData(aTile); vec3 an=tileAnim(td); vec3 root=instanceMatrix[3].xyz; float flat_=0.;
        for(int i=0;i<8;i++){ float d=distance(root,uNear[i].xyz); flat_=max(flat_,uNear[i].w*(1.-smoothstep(.55,1.15,d))); }
        { vec3 a=root*1.07-uEye, b=uMe.xyz-uEye; float k=clamp(dot(a,b)/dot(b,b),0.,.97); flat_=max(flat_,uMe.w*(1.-smoothstep(.75,1.35,distance(a,b*k)))*(1.-smoothstep(.9,.97,k))); } // lo que tapa a tu gota se agacha
        transformed.y*=1.-.86*flat_; transformed.xz*=1.+.5*flat_; transformed.y*=1.+.45*an.x; transformed*=uGrow; transformed.y+=an.x+.05+shock(normalize(root))*1.5;`)
        .replace('#include <color_vertex>', `#include <color_vertex>
        { vec4 t2=tileData(aTile); vec3 a2=tileAnim(t2); vec3 A=t2.y>.5&&t2.y<8.5?mix(uPal[int(t2.y+.5)],vec3(1.),.16):vColor.rgb, B=t2.x>.5?mix(uPal[int(t2.x+.5)],vec3(1.),.16):vColor.rgb; vColor.rgb=mix(vColor.rgb, mix(A,B,a2.z), aMask); }`);
    };
    return mat;
  }

  // Arbolitos, hongos y flores de plastilina: toman el color de su loseta y se aplastan al paso de las gotas
  props(world) {
    const cyl = (a, b, h, x = 0, y = 0, z = 0) => new T.CylinderGeometry(a, b, h, 8).translate(x, y + h / 2, z), group = new T.Group();
    const star = (r, d) => { const p = new T.Shape(Array.from({ length: 10 }, (_, i) => new T.Vector2(Math.sin(i * 0.6283) * (i % 2 ? r * 0.52 : r), Math.cos(i * 0.6283) * (i % 2 ? r * 0.52 : r)))); return new T.ExtrudeGeometry(p, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }).translate(0, 0.76, -d / 2); };
    const cone = (r, h, y) => new T.ConeGeometry(r, h, 14).translate(0, y + h / 2, 0);
    const petals = Array.from({ length: 5 }, (_, i) => [ball(0.1, Math.cos(i * 1.2566) * 0.14, 0.42, Math.sin(i * 1.2566) * 0.14, 1, 0.6, 1, 5), '#ffffff', 1]);
    const flower = (stem, mid) => join([[cyl(0.022, 0.03, 0.42), stem], ...petals, [ball(0.075, 0, 0.45, 0, 1, 0.8, 1, 5), mid]]), rock = (a, b) => join([[ball(0.24, 0, 0.09, 0, 1.2, 0.75, 1, 7), a], [ball(0.14, 0.24, 0.05, 0.1, 1, 0.8, 1, 6), b]]);
    const kinds = [() => [
      [55, join([[cyl(0.07, 0.1, 0.4), '#a8764f'], [ball(0.34, 0, 0.68, 0), '#a9d8b4', 1], [ball(0.2, 0.2, 0.5, 0.08, 1, 1, 1, 8), '#a9d8b4', 1], [ball(0.18, -0.16, 0.86, -0.06, 1, 1, 1, 8), '#c0e4c4', 1]])],
      [45, join([[cyl(0.06, 0.09, 0.25), '#a8764f'], [cone(0.32, 0.5, 0.18), '#8ecbb0', 1], [cone(0.24, 0.42, 0.48), '#a3d9bd', 1], [cone(0.15, 0.34, 0.76), '#bce6cb', 1]])],
      [45, join([[cyl(0.08, 0.11, 0.26), '#fff6e6'], [ball(0.25, 0, 0.27, 0, 1, 0.68, 1), '#f7b9a4', 1], [ball(0.055, 0.1, 0.41, 0.09, 1, 0.6, 1, 5), '#fff6e6'], [ball(0.05, -0.11, 0.41, 0.03, 1, 0.6, 1, 5), '#fff6e6'], [ball(0.04, 0, 0.42, -0.12, 1, 0.6, 1, 5), '#fff6e6']])],
      [110, flower('#7cbf8a', '#ffd65a')], [40, rock('#ddd0c0', '#cfc0ae')],
    ], () => [ // luna: cristales romos, piedras y estrellas de cartón clavadas con un palito
      [55, join([[new T.CylinderGeometry(0.1, 0.17, 0.62, 6).translate(0, 0.28, 0), '#bcd3f0', 1], [new T.ConeGeometry(0.1, 0.18, 6).translate(0, 0.68, 0), '#e4effc', 1], [new T.CylinderGeometry(0.07, 0.11, 0.36, 6).rotateZ(-0.5).translate(0.2, 0.16, 0.04), '#a9c3e8', 1], [new T.CylinderGeometry(0.05, 0.09, 0.28, 6).rotateZ(0.6).translate(-0.17, 0.12, -0.05), '#cfe0f6', 1]])],
      [60, rock('#c2cbdc', '#adb8cd')],
      [42, join([[cyl(0.025, 0.03, 0.62), '#a8764f'], [star(0.26, 0.09), '#ffd977', 1]])],
      [34, join([[cyl(0.03, 0.045, 0.34), '#f6f1e4'], [ball(0.17, 0, 0.42, 0, 1, 1, 1, 8), '#f4c3d2', 1], [new T.TorusGeometry(0.25, 0.03, 6, 18).rotateX(1.25).translate(0, 0.42, 0), '#fff6e6']])],
    ], () => [ // sortija: cactus, paletas de caramelo y flores
      [48, join([[ball(0.19, 0, 0.42, 0, 1, 2.1, 1, 9), '#7fc79a', 1], [ball(0.1, 0.25, 0.5, 0, 1, 1.7, 1, 7), '#93d3aa', 1], [ball(0.09, 0.17, 0.36, 0, 1.4, 0.8, 0.9, 6), '#93d3aa', 1], [ball(0.09, -0.23, 0.34, 0, 1, 1.5, 1, 7), '#93d3aa', 1], [ball(0.08, 0, 0.85, 0, 1.2, 0.7, 1.2, 6), '#ff9db0']])],
      [46, join([[cyl(0.03, 0.035, 0.5), '#fff6e6'], [new T.CylinderGeometry(0.27, 0.27, 0.12, 18).rotateX(Math.PI / 2).translate(0, 0.7, 0), '#ff9a8a', 1], [new T.TorusGeometry(0.15, 0.035, 6, 18, 5).translate(0, 0.7, 0.06), '#fff6e6'], [new T.TorusGeometry(0.15, 0.035, 6, 18, 5).translate(0, 0.7, -0.06), '#fff6e6']])],
      [100, flower('#6fb27f', '#f08a4a')], [44, rock('#e6cfae', '#d6b98f')],
    ]][world.id]();
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, used = new Set(), M = new T.Matrix4(), v = a => new T.Vector3(...a);
    for (const [n, g] of kinds) {
      const mesh = new T.InstancedMesh(g, this.propMat, n), tile = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let t; do { t = sphere.nearest(randomDir(rnd)); } while (used.has(t) || world.kind[t]); used.add(t); tile[i] = t;
        const c = sphere.dirs[t], x = tangent(c, randomDir(rnd)), z = cross(x, c), k = 0.8 + rnd() * 0.5;
        M.makeBasis(v(x), v(c), v(z)).scale(new T.Vector3(k, k * (0.9 + rnd() * 0.3), k)).setPosition(c[0] * R, c[1] * R, c[2] * R); mesh.setMatrixAt(i, M);
      }
      g.setAttribute('aTile', new T.InstancedBufferAttribute(tile, 1)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData = { m: mesh.instanceMatrix.array.slice(), t: tile.slice() }; group.add(mesh);
    }
    return group;
  }

  // Prepara un planeta distinto: suelo, adornos, cráteres y anillo. Se guardan para no rehacerlos en cada ronda
  set3d(world) {
    if (this.now) this.now.visible = false; this.world = world; const s = SKIN[world.id];
    const g = this.sets[world.id] ||= (() => { const g = new T.Group(), props = this.props(world); g.add(this.core(world, s), props); if (world.id === 2) g.add(ring()); g.userData.props = props; this.group.add(g); return g; })();
    g.visible = true; this.now = g; this.tick = 0;
    for (let i = 0; i < sphere.n; i++) this.aura[i * 2 + 1] = world.kind[i]; this.calmAura(); this.auraT.needsUpdate = true;
    const c = new T.Color(s.clay), p = this.u.uPal.value; p[9] = p[0]; p[0] = new T.Vector3(c.r, c.g, c.b);
  }
  // Llegada a un planeta nuevo: todas las losetas dan la vuelta en una gran onda y los adornos vuelven a brotar
  arrive(world, from) {
    if (world === this.world) return this.wave(sphere.dirs.keys(), from, 0, 3); const t = this.u.uTime.value, c = sphere.dirs[from], d = this.data; this.set3d(world); this.born = t;
    for (let i = 0; i < sphere.n; i++) { const k = i * 4; d[k + 1] = this.vis[i] || 9; d[k] = this.vis[i] = 0; d[k + 2] = t + angle(c, sphere.dirs[i]) * 0.42; d[k + 3] = 1; } this.dirty = true;
  }
  // Corazón del planeta; donde hay cráteres se hunde en cuencos lisos
  core(world, s) {
    const moon = world.id === 1, g = new T.SphereGeometry(1, moon ? 120 : 48, moon ? 76 : 32), p = g.attributes.position, col = [], a = new T.Color(s.core), b = new T.Color(s.deep), c = new T.Color();
    for (let i = 0; i < p.count; i++) { const d = [p.getX(i), p.getY(i), p.getZ(i)]; let h = 0; if (moon) for (const [q, r] of CRATERS) { const k = 1 - Math.min(1, angle(d, q) / (r * 1.04)); h = Math.max(h, k * k * (3 - 2 * k) ** 1.4 * (0.6 + r * 5)); } c.lerpColors(a, b, Math.min(1, h * 1.1)); col.push(c.r, c.g, c.b); p.setXYZ(i, ...d.map(v => v * (R - 0.2 - h))); }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); if (moon) g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })); m.receiveShadow = true; return m;
  }
  // La promesa: losetas que ganarías si cierras por ahí. k de 0 a 1 según lo cerca que estés de cerrar
  promise(tiles, k) { this.want = tiles ? new Set(tiles) : NONE; this.near_ = k; if (tiles) for (const t of tiles) if (!this.glow.has(t)) this.glow.set(t, 0); }
  calmAura() { for (const t of this.glow.keys()) this.aura[t * 2] = 0; this.glow.clear(); this.want = NONE; }
  shock(dir, force) { const i = this.wave_ = (this.wave_ + 1) % 3; this.u.uShock.value[i].set(...dir, this.u.uTime.value); this.u.uForce.value[i] = force; }
  // Descarta lo que queda tras el horizonte o fuera de cuadro
  cull(cam) {
    const e = cam.position, h = e.length(), dir = [e.x / h, e.y / h, e.z / h], far = Math.acos(Math.min(1, R / h));
    const low = Math.cos(Math.min(3.1, far + 0.5 + 0.34)); for (const [o, d] of this.patches) o.visible = dot(d, dir) > low;
    if (this.tick++ % 3) return; const f = this.frustum.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), lim = Math.cos(Math.min(3.1, far + 0.56)), s = this.tmp; s.radius = 3;
    for (const o of this.now.userData.props.children) { const { m, t } = o.userData, M = o.instanceMatrix.array, A = o.geometry.attributes.aTile; let n = 0; for (let i = 0; i < t.length; i++) { const d = sphere.dirs[t[i]]; if (dot(d, dir) < lim) continue; s.center.set(d[0] * R, d[1] * R, d[2] * R); if (!f.intersectsSphere(s)) continue; for (let k = 0; k < 16; k++) M[n * 16 + k] = m[i * 16 + k]; A.array[n++] = t[i]; } o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = A.needsUpdate = true; }
  }

  // Cambia el color visible de una loseta; delay retrasa el salto para formar la onda
  set(i, o, kind = 0, delay = 0) {
    if (this.vis[i] === o || this.world.hole[i]) return false;
    const d = this.data, k = i * 4, t = this.u.uTime.value; if (d[k + 2] <= t) d[k + 1] = d[k];
    d[k] = o; d[k + 2] = t + delay; d[k + 3] = kind; this.vis[i] = o; this.dirty = true; return true;
  }
  wave(tiles, from, o, kind) { const c = sphere.dirs[from]; let far = 0; for (const i of tiles) { const a = Math.acos(Math.min(1, dot(c, sphere.dirs[i]))) * (kind === 3 ? 0.35 : 0.8); far = Math.max(far, a); this.set(i, o, kind, a); } return far; }
  load(owner, world) { if (world !== this.world) this.set3d(world); for (let i = 0; i < sphere.n; i++) { if (this.vis[i] === owner[i]) continue; const k = i * 4; this.data[k] = this.data[k + 1] = owner[i]; this.data[k + 2] = -10; this.vis[i] = owner[i]; } this.dirty = true; }
  update(t, dt = 0.016) {
    this.u.uTime.value = t; this.u.uGrow.value = Math.min(1, Math.max(0, (t - (this.born ?? -9) - 0.5) / 0.9)); const g = this.u.uGrow.value; if (g < 1) this.u.uGrow.value = Math.max(0.001, 1 + 2.7 * (g - 1) ** 3 + 1.7 * (g - 1) ** 2);
    if (this.glow.size) { for (const [i, v] of this.glow) { const on = this.want.has(i) && !this.gone(i), to = on ? 0.3 + this.near_ * 0.7 : 0, n = v + (to - v) * Math.min(1, dt * (on ? 7 : 14)); if (!on && n < 0.02) { this.glow.delete(i); this.aura[i * 2] = 0; } else { this.glow.set(i, n); this.aura[i * 2] = n * 255; } } this.auraT.needsUpdate = true; }
    if (this.dirty) { this.tex.needsUpdate = true; this.dirty = false; } }
  gone(i) { return this.vis[i] === this.mine + 1; }
}
const NONE = new Set();


// Anillo de Doña Sortija: tres bandas de masa y guijarros de caramelo alrededor
function ring() {
  const g = new T.Group(), P = [], C = [], c = new T.Color(), bands = [[20.5, 22.3, '#ffe9c4'], [22.6, 24.9, '#f6a98c'], [25.2, 26.1, '#ffd98a']], n = 96;
  for (const [a, b, hex] of bands) { c.set(hex); for (let i = 0; i < n; i++) { const u = i / n * 6.28319, v = (i + 1) / n * 6.28319, q = (r, k) => [Math.cos(k) * r, 0, Math.sin(k) * r]; for (const x of [q(a, u), q(b, u), q(b, v), q(a, u), q(b, v), q(a, v)]) { P.push(...x); C.push(c.r, c.g, c.b); } } }
  const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(P, 3)); f.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.add(new T.Mesh(f, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false })));
  const N = 90, m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), clay('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.12 }), N), o = new T.Object3D(); m.frustumCulled = false;
  for (let i = 0; i < N; i++) { const a = i * 2.39996, r = 20.6 + (i * 0.618 % 1) * 5.4, s = 0.16 + (i * 0.37 % 1) * 0.42; o.position.set(Math.cos(a) * r, Math.sin(i * 7) * 0.35, Math.sin(a) * r); o.scale.set(s * 1.2, s, s); o.rotation.set(i, i * 2, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(['#fff3df', '#f3917a', '#ffce6a', '#8fd0b4'][i % 4])); }
  g.add(m); g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...AXIS)); return g;
}

// Cielo pastel cuyo color depende de hacia dónde se mire, para orientarse, con nubes y vecinos de plastilina.
export function sky(scene) {
  const dome = new T.Mesh(new T.SphereGeometry(140, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false,
    uniforms: { uUp: { value: new T.Vector3(0, 1, 0) }, uSky: { value: SKIN[0].sky.map(c => new T.Vector3(...c)) } }, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 uUp, uSky[6]; void main(){ vec3 n=normalize(d); float h=dot(n,uUp); 
      vec3 lo=mix(uSky[0],uSky[1],smoothstep(-.6,.7,n.x)), mi=mix(uSky[2],uSky[3],smoothstep(-.5,.9,n.z)), hi=mix(uSky[4],uSky[5],smoothstep(-.6,.6,n.y));
      vec3 c=mix(lo,mi,smoothstep(-.55,-.02,h)); c=mix(c,hi,smoothstep(0.,.75,h)); gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
    }`.replace('gl_FragColor=vec4(c,1.);', 'gl_FragColor=vec4(pow(c,vec3(2.2)),1.);').replace(' #include', '\n#include') }));
  dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  const cloudG = join([[ball(1, 0, 0, 0, 1.2, 0.8, 1), '#fff'], [ball(0.75, 1.1, -0.1, 0.1, 1, 0.8, 1), '#fff'], [ball(0.7, -1.1, -0.12, -0.1, 1, 0.8, 1), '#fff'], [ball(0.5, 1.8, -0.25, 0, 1, 0.7, 1), '#fff'], [ball(0.55, 0.35, 0.5, 0.1), '#fff']]);
  const N = 14, cl = new T.InstancedMesh(cloudG, clay('#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.38 }), N), orb = Array.from({ length: N }, (_, i) => { const p = randomDir(), a = tangent(p, randomDir()); return { p, a, h: 17.5 + (i % 5) * 1.7, v: 0.012 + Math.random() * 0.02, s: 0.7 + Math.random() * 0.7, t: Math.random() * 6 }; }); cl.frustumCulled = false; scene.add(cl);
  // Planetas vecinos
  const far = new T.Group(), toy = [['#f7a58f', 5, [1, 0.35, 0.4], '#fff0dc'], ['#8fd0c4', 3.4, [-0.8, -0.3, 0.7], 0], ['#ffd884', 6.5, [-0.3, 0.8, -0.9], '#f6a4bf'], ['#a9c6f2', 4.2, [0.4, -0.9, -0.3], 0], ['#f4b6cf', 3.6, [0.1, 0.2, 1], '#ffffff'], ['#c9e29a', 4.6, [-1, 0.1, -0.4], 0]];
  for (const [c, r, d, ring] of toy) {
    const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(r, 26, 18), clay(c, { emissive: c, emissiveIntensity: 0.28 })));
    for (let i = 0; i < 7; i++) { const q = randomDir(), m = new T.Mesh(new T.SphereGeometry(r * (0.14 + (i % 3) * 0.06), 10, 7), clay(new T.Color(c).multiplyScalar(0.88), { emissive: c, emissiveIntensity: 0.2 })); m.position.set(...q).multiplyScalar(r * 0.94); g.add(m); }
    if (ring) { const t = new T.Mesh(new T.TorusGeometry(r * 1.55, r * 0.13, 8, 36), clay(ring, { emissive: ring, emissiveIntensity: 0.25 })); t.rotation.set(1.2, 0.3, 0); g.add(t); }
    g.position.set(...d).normalize().multiplyScalar(62); far.add(g);
  }
  scene.add(far);
  const M = new T.Matrix4(), v = a => new T.Vector3(...a); let shown = 1, was = 0, goal = SKIN[0].sky; const S = new T.Vector3(), sky6 = dome.material.uniforms.uSky.value;
  return { dome, world(w, now) { goal = SKIN[w.id].sky; if (now) goal.forEach((c, i) => sky6[i].set(...c)); }, update(t, up, show, eye) {
    goal.forEach((c, i) => sky6[i].lerp(S.set(...c), 1 - Math.exp(-Math.min(0.2, t - was) * 3))); was = t;
    dome.material.uniforms.uUp.value.set(...up); shown += (show - shown) * 0.05; far.children.forEach((g, i) => (g.rotation.y = t * 0.05 * (i % 2 ? 1 : -1)));
    orb.forEach((o, i) => { const a = t * o.v + o.t, c = Math.cos(a), s = Math.sin(a), p = o.p.map((x, k) => x * c + o.a[k] * s), f = o.p.map((x, k) => -x * s + o.a[k] * c); M.makeBasis(v(f), v(p), v(cross(f, p))).scale(new T.Vector3().setScalar(Math.max(0.001, o.s * shown * Math.min(1, Math.max(0, (Math.hypot(p[0] * o.h - eye.x, p[1] * o.h - eye.y, p[2] * o.h - eye.z) - 5) / 5))))).setPosition(p[0] * o.h, p[1] * o.h, p[2] * o.h); cl.setMatrixAt(i, M); }); cl.instanceMatrix.needsUpdate = true;
  } };
}
