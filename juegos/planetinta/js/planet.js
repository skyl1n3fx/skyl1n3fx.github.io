// El planeta: todas las losetas en una sola malla. Una textura guarda por loseta (color, color previo, instante, tipo)
// y el sombreador las hace saltar y dar la vuelta en onda cuando cambian de dueño.
import * as T from 'three';
import { sphere } from './match.js';
import { tangent, cross, dot, randomDir } from './sphere.js';
import { R, PALETTE, join, ball, clay } from './look.js';
const W = 64, H = Math.ceil(sphere.n / W);

const TILE_GLSL = /* glsl */`
uniform highp sampler2D uTiles; uniform float uTime; uniform vec3 uPal[9];
vec4 tileData(float id){ int i=int(id+.5); return texelFetch(uTiles, ivec2(i%${W}, i/${W}), 0); }
// x: altura del salto, y: giro (0..1), z: mezcla de color
vec3 tileAnim(vec4 d){ float t=uTime-d.z; if(t<0.||t>1.6) return vec3(0.,0.,step(0.,t));
  float big=step(.5,d.w)*step(d.w,2.5); float len=mix(.3,.62,big), k=clamp(t/len,0.,1.);
  float h=sin(k*3.1416)*mix(.16,1.15,big); float s=max(0.,t-len); h-=exp(-s*7.)*sin(s*17.)*mix(.05,.2,big)*step(len,t);
  float e=k*k*(3.-2.*k); return vec3(h, big*e, smoothstep(.1,mix(.5,.6,big),k)); }`;

export class Planet {
  constructor(scene) {
    this.data = new Float32Array(W * H * 4); this.vis = new Uint8Array(sphere.n);
    for (let i = 0; i < sphere.n; i++) this.data[i * 4 + 2] = -10;
    this.tex = new T.DataTexture(this.data, W, H, T.RGBAFormat, T.FloatType); this.tex.needsUpdate = true;
    this.near = Array.from({ length: 8 }, () => new T.Vector4(0, 0, 0, 0));
    this.u = { uTiles: { value: this.tex }, uTime: { value: 0 }, uPal: { value: PALETTE.map(c => new T.Vector3(c.r, c.g, c.b)) }, uNear: { value: this.near }, uEye: { value: new T.Vector3() }, uMe: { value: new T.Vector4() } }; // uMe.w: 1 si hay que despejar la vista
    this.group = new T.Group(); scene.add(this.group);
    this.group.add(this.tiles(), this.props());
    const core = new T.Mesh(new T.SphereGeometry(R - 0.2, 64, 48), clay('#c9a98a')); core.receiveShadow = true; this.group.add(core);
  }

  tiles() {
    const pos = [], nor = [], cen = [], info = [], idx = [];
    sphere.dirs.forEach((c, i) => {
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
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('aCen', new T.Float32BufferAttribute(cen, 3)); g.setAttribute('aInfo', new T.Float32BufferAttribute(info, 2)); g.setIndex(idx);
    const m = this.mat = new T.MeshStandardMaterial({ roughness: 0.8 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 aCen; attribute vec2 aInfo; varying vec3 vPaint; varying float vWet; varying vec3 vObj; varying float vRing; ${TILE_GLSL}
        vec3 rotA(vec3 v, vec3 k, float a){ return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a)); }`)
        .replace('#include <beginnormal_vertex>', `
        vec4 td=tileData(aInfo.x); vec3 an=tileAnim(td); float own=step(.5,td.x), was=step(.5,td.y); float wetK=mix(was,own,an.z);
        float hsh=fract(sin(aInfo.x*12.9898)*43758.5453);
        vec3 axis=normalize(cross(aCen, normalize(vec3(hsh-.5,.7-hsh,hsh*hsh-.3)))); float turn=an.y*6.28318;
        vec3 objectNormal=normalize(mix(normal, aCen, .35*wetK*step(aInfo.y,2.5))); if(an.y>0.) objectNormal=rotA(objectNormal,axis,turn);`)
        .replace('#include <begin_vertex>', `
        vec3 base=aCen*${R.toFixed(1)}; vec3 rel=position-base; float up=dot(rel,aCen); rel=(rel-aCen*up)*mix(.95,1.035,wetK)*(1.-.12*min(1.,max(0.,an.x)))+aCen*up;
        if(an.y>0.) rel=rotA(rel,axis,turn);
        float relief=(hsh-.5)*.05+wetK*.07;
        vec3 transformed=base+rel+aCen*(an.x+relief*step(aInfo.y,2.5)); vObj=position; vRing=aInfo.y;
        vec3 cA=uPal[int(td.y+.5)], cB=uPal[int(td.x+.5)]; vPaint=mix(cA,cB,an.z)*(.95+.1*hsh); vPaint=mix(vPaint, vec3(1.), .35*clamp(an.x*.6,0.,1.)*step(.5,td.w)); vWet=wetK;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vPaint; varying float vWet; varying vec3 vObj; varying float vRing;
        float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float vn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <color_fragment>', `diffuseColor.rgb=vPaint*mix(1.,.62,smoothstep(1.7,2.9,vRing)*(1.-.45*vWet));`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(.88,.36,vWet);`)
        .replace('#include <normal_fragment_maps>', `
        { vec3 q=vObj*2.6; float e=.12; float n0=vn(q); vec3 gr=vec3(vn(q+vec3(e,0,0))-n0, vn(q+vec3(0,e,0))-n0, vn(q+vec3(0,0,e))-n0)/e;
          normal=normalize(normal-(viewMatrix*vec4(gr,0.)).xyz*mix(.26,.16,vWet)); }`);
    };
    const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; mesh.frustumCulled = false; return mesh;
  }

  // Arbolitos, hongos y flores de plastilina: toman el color de su loseta y se aplastan al paso de las gotas
  props() {
    const cyl = (a, b, h, x = 0, y = 0, z = 0) => new T.CylinderGeometry(a, b, h, 10).translate(x, y + h / 2, z), group = new T.Group();
    const cone = (r, h, y) => new T.ConeGeometry(r, h, 14).translate(0, y + h / 2, 0);
    const petals = Array.from({ length: 5 }, (_, i) => [ball(0.1, Math.cos(i * 1.2566) * 0.14, 0.42, Math.sin(i * 1.2566) * 0.14, 1, 0.6, 1, 6), '#ffffff', 1]);
    const kinds = [
      [55, join([[cyl(0.07, 0.1, 0.4), '#a8764f'], [ball(0.34, 0, 0.68, 0), '#a9d8b4', 1], [ball(0.2, 0.2, 0.5, 0.08), '#a9d8b4', 1], [ball(0.18, -0.16, 0.86, -0.06), '#c0e4c4', 1]])],
      [45, join([[cyl(0.06, 0.09, 0.25), '#a8764f'], [cone(0.32, 0.5, 0.18), '#8ecbb0', 1], [cone(0.24, 0.42, 0.48), '#a3d9bd', 1], [cone(0.15, 0.34, 0.76), '#bce6cb', 1]])],
      [45, join([[cyl(0.08, 0.11, 0.26), '#fff6e6'], [ball(0.25, 0, 0.27, 0, 1, 0.68, 1), '#f7b9a4', 1], [ball(0.055, 0.1, 0.41, 0.09, 1, 0.6, 1, 6), '#fff6e6'], [ball(0.05, -0.11, 0.41, 0.03, 1, 0.6, 1, 6), '#fff6e6'], [ball(0.04, 0, 0.42, -0.12, 1, 0.6, 1, 6), '#fff6e6']])],
      [110, join([[cyl(0.022, 0.03, 0.42), '#7cbf8a'], ...petals, [ball(0.075, 0, 0.45, 0, 1, 0.8, 1, 6), '#ffd65a']])],
      [40, join([[ball(0.24, 0, 0.09, 0, 1.2, 0.75, 1, 8), '#ddd0c0'], [ball(0.14, 0.24, 0.05, 0.1, 1, 0.8, 1, 8), '#cfc0ae']])],
    ];
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute float aMask, aTile; uniform vec4 uNear[8]; uniform vec3 uEye; uniform vec4 uMe; ${TILE_GLSL}`)
        .replace('#include <begin_vertex>', `vec3 transformed=position; vec4 td=tileData(aTile); vec3 an=tileAnim(td); vec3 root=instanceMatrix[3].xyz; float flat_=0.;
        for(int i=0;i<8;i++){ float d=distance(root,uNear[i].xyz); flat_=max(flat_,uNear[i].w*(1.-smoothstep(.55,1.15,d))); }
        { vec3 a=root*1.07-uEye, b=uMe.xyz-uEye; float k=clamp(dot(a,b)/dot(b,b),0.,.97); flat_=max(flat_,uMe.w*(1.-smoothstep(.75,1.35,distance(a,b*k)))*(1.-smoothstep(.9,.97,k))); } // lo que tapa a tu gota se agacha
        transformed.y*=1.-.86*flat_; transformed.xz*=1.+.5*flat_; transformed.y*=1.+.45*an.x; transformed.y+=an.x+.05;`)
        .replace('#include <color_vertex>', `#include <color_vertex>
        { vec4 t2=tileData(aTile); vec3 a2=tileAnim(t2); vec3 A=t2.y>.5?mix(uPal[int(t2.y+.5)],vec3(1.),.16):vColor.rgb, B=t2.x>.5?mix(uPal[int(t2.x+.5)],vec3(1.),.16):vColor.rgb; vColor.rgb=mix(vColor.rgb, mix(A,B,a2.z), aMask); }`);
    };
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, used = new Set(), M = new T.Matrix4(), v = a => new T.Vector3(...a);
    for (const [n, g] of kinds) {
      const mesh = new T.InstancedMesh(g, mat, n), tile = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let t; do { t = sphere.nearest(randomDir(rnd)); } while (used.has(t)); used.add(t); tile[i] = t;
        const c = sphere.dirs[t], x = tangent(c, randomDir(rnd)), z = cross(x, c), k = 0.8 + rnd() * 0.5;
        M.makeBasis(v(x), v(c), v(z)).scale(new T.Vector3(k, k * (0.9 + rnd() * 0.3), k)).setPosition(c[0] * R, c[1] * R, c[2] * R); mesh.setMatrixAt(i, M);
      }
      g.setAttribute('aTile', new T.InstancedBufferAttribute(tile, 1)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; group.add(mesh);
    }
    return group;
  }

  // Cambia el color visible de una loseta; delay retrasa el salto para formar la onda
  set(i, o, kind = 0, delay = 0) {
    if (this.vis[i] === o) return false;
    const d = this.data, k = i * 4, t = this.u.uTime.value; if (d[k + 2] <= t) d[k + 1] = d[k];
    d[k] = o; d[k + 2] = t + delay; d[k + 3] = kind; this.vis[i] = o; this.dirty = true; return true;
  }
  wave(tiles, from, o, kind) { const c = sphere.dirs[from]; let far = 0; for (const i of tiles) { const a = Math.acos(Math.min(1, dot(c, sphere.dirs[i]))) * (kind === 3 ? 0.35 : 0.8); far = Math.max(far, a); this.set(i, o, kind, a); } return far; }
  load(owner) { for (let i = 0; i < sphere.n; i++) { if (this.vis[i] === owner[i]) continue; const k = i * 4; this.data[k] = this.data[k + 1] = owner[i]; this.data[k + 2] = -10; this.vis[i] = owner[i]; } this.dirty = true; }
  update(t) { this.u.uTime.value = t; if (this.dirty) { this.tex.needsUpdate = true; this.dirty = false; } }
}

// Cielo pastel cuyo color depende de hacia dónde se mire, para orientarse, con nubes y vecinos de plastilina.
export function sky(scene) {
  const dome = new T.Mesh(new T.SphereGeometry(140, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false,
    uniforms: { uUp: { value: new T.Vector3(0, 1, 0) } }, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 uUp; void main(){ vec3 n=normalize(d); float h=dot(n,uUp); 
      vec3 lo=mix(vec3(1.,.90,.76),vec3(1.,.84,.80),smoothstep(-.6,.7,n.x)), mi=mix(vec3(.80,.93,.94),vec3(.99,.93,.84),smoothstep(-.5,.9,n.z)), hi=mix(vec3(.50,.79,.93),vec3(.58,.84,.86),smoothstep(-.6,.6,n.y));
      vec3 c=mix(lo,mi,smoothstep(-.55,-.02,h)); c=mix(c,hi,smoothstep(0.,.75,h)); gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
    }`.replace('gl_FragColor=vec4(c,1.);', 'gl_FragColor=vec4(pow(c,vec3(2.2)),1.);').replace(' #include', '\n#include') }));
  dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  const cloudG = join([[ball(1, 0, 0, 0, 1.2, 0.8, 1), '#fff'], [ball(0.75, 1.1, -0.1, 0.1, 1, 0.8, 1), '#fff'], [ball(0.7, -1.1, -0.12, -0.1, 1, 0.8, 1), '#fff'], [ball(0.5, 1.8, -0.25, 0, 1, 0.7, 1), '#fff'], [ball(0.55, 0.35, 0.5, 0.1), '#fff']]);
  const N = 16, cl = new T.InstancedMesh(cloudG, clay('#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.38 }), N), orb = Array.from({ length: N }, (_, i) => { const p = randomDir(), a = tangent(p, randomDir()); return { p, a, h: 17.5 + (i % 5) * 1.7, v: 0.012 + Math.random() * 0.02, s: 0.7 + Math.random() * 0.7, t: Math.random() * 6 }; }); cl.frustumCulled = false; scene.add(cl);
  // Planetas vecinos
  const far = new T.Group(), toy = [['#f7a58f', 5, [1, 0.35, 0.4], '#fff0dc'], ['#8fd0c4', 3.4, [-0.8, -0.3, 0.7], 0], ['#ffd884', 6.5, [-0.3, 0.8, -0.9], '#f6a4bf'], ['#a9c6f2', 4.2, [0.4, -0.9, -0.3], 0], ['#f4b6cf', 3.6, [0.1, 0.2, 1], '#ffffff'], ['#c9e29a', 4.6, [-1, 0.1, -0.4], 0]];
  for (const [c, r, d, ring] of toy) {
    const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(r, 32, 24), clay(c, { emissive: c, emissiveIntensity: 0.28 })));
    for (let i = 0; i < 7; i++) { const q = randomDir(), m = new T.Mesh(new T.SphereGeometry(r * (0.14 + (i % 3) * 0.06), 14, 10), clay(new T.Color(c).multiplyScalar(0.88), { emissive: c, emissiveIntensity: 0.2 })); m.position.set(...q).multiplyScalar(r * 0.94); g.add(m); }
    if (ring) { const t = new T.Mesh(new T.TorusGeometry(r * 1.55, r * 0.13, 10, 48), clay(ring, { emissive: ring, emissiveIntensity: 0.25 })); t.rotation.set(1.2, 0.3, 0); g.add(t); }
    g.position.set(...d).normalize().multiplyScalar(62); far.add(g);
  }
  scene.add(far);
  const M = new T.Matrix4(), v = a => new T.Vector3(...a); let shown = 1;
  return { dome, update(t, up, show, eye) {
    dome.material.uniforms.uUp.value.set(...up); shown += (show - shown) * 0.05; far.children.forEach((g, i) => (g.rotation.y = t * 0.05 * (i % 2 ? 1 : -1)));
    orb.forEach((o, i) => { const a = t * o.v + o.t, c = Math.cos(a), s = Math.sin(a), p = o.p.map((x, k) => x * c + o.a[k] * s), f = o.p.map((x, k) => -x * s + o.a[k] * c); M.makeBasis(v(f), v(p), v(cross(f, p))).scale(new T.Vector3().setScalar(Math.max(0.001, o.s * shown * Math.min(1, Math.max(0, (Math.hypot(p[0] * o.h - eye.x, p[1] * o.h - eye.y, p[2] * o.h - eye.z) - 5) / 5))))).setPosition(p[0] * o.h, p[1] * o.h, p[2] * o.h); cl.setMatrixAt(i, M); }); cl.instanceMatrix.needsUpdate = true;
  } };
}
