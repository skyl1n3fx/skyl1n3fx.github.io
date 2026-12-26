// Lo que rodea a los mapas nuevos: cielo, luz, suelo y decorado de cada lugar. Nada de esto estorba a las balas.
import * as T from 'three';
import { BARRIO, MAPS } from './maps.js';
import * as chiloe from './themes-chiloe.js';
import * as mina from './themes-mina.js';

const V = (x, y, z) => new T.Vector3(x, y, z), dir = (x, y, z) => V(x, y, z).normalize();
export const THEMES = {
  1: { // luna alta sobre la playa
    sun: dir(-0.45, 0.62, -0.5), light: [0xb4ceff, 3.6], hemi: [0x86aad8, 0x6b5c48, 2.9], fog: [0x2c4d69, 45, 260], exposure: 1.4, key: [0xc4dcff, 2.5], fill: [0x86a6d0, 0x6a5038, 1.7],
    sky: { low: 0x3f6f88, mid: 0x17314f, top: 0x071226, glow: 0x9fc4ea, disc: 0.9992, stars: 1, clouds: 0x2c4a66, cover: 0.62, aurora: 0 }, ground: ['sand', 0xa39678],
  },
  2: { // mediodía seco
    sun: dir(0.5, 0.78, 0.42), light: [0xfff0d0, 4], hemi: [0xbfe2f2, 0xd09a5c, 1.7], fog: [0xf0d3a4, 70, 420], exposure: 0.84, key: [0xfff0d0, 3.6], fill: [0xcfe9f5, 0xc08d55, 2],
    sky: { low: 0xf2d5a2, mid: 0x5fb0cf, top: 0x1c5f9c, glow: 0xfff0c8, disc: 0.9994, stars: 0, clouds: 0xffffff, cover: 0.92, aurora: 0 }, ground: ['sand', 0xe2b377],
  },
  3: { // crepúsculo polar
    sun: dir(0.68, 0.36, 0.5), light: [0xffc7a8, 2.7], hemi: [0x9fd6ea, 0x7f9fc0, 1.75], fog: [0x86aac6, 45, 300], exposure: 0.92, key: [0xffd6c0, 2.7], fill: [0xaedcf0, 0x8fa8c4, 2],
    sky: { low: 0xf0b8a0, mid: 0x4a7ea8, top: 0x122a56, glow: 0xffb48a, disc: 0.9992, stars: 0.7, clouds: 0xd9b9bf, cover: 0.8, aurora: 1 }, ground: ['snow', 0xdcecf4],
  },
  4: { // mañana de otoño en la bahía
    sun: dir(-0.5, 0.6, -0.42), light: [0xfff0d6, 3.7], hemi: [0xc4dde8, 0x8a7a62, 1.9], fog: [0xcfd3cb, 60, 380], exposure: 0.88, key: [0xfff0d6, 3.3], fill: [0xc4dde8, 0x8a7a62, 1.9], wet: true,
    sky: { low: 0xe2d9c4, mid: 0x8fb4c4, top: 0x3f7396, glow: 0xffe9c0, disc: 0.9993, stars: 0, clouds: 0xf3eee2, cover: 0.68, aurora: 0 },
  },
  5: { // tarde de invierno después de la lluvia: el sol pega de frente en la cordillera
    sun: dir(-0.6, 0.5, 0.62), light: [0xffd9a4, 3.7], hemi: [0xb7cfe6, 0xb9a48c, 1.65], fog: [0xe9c9ac, 70, 420], exposure: 0.86, key: [0xffdcae, 3.2], fill: [0xc0d6ea, 0xb08a68, 1.9],
    sky: { low: 0xf3cda4, mid: 0x7fb2d0, top: 0x2b659c, glow: 0xffd09a, disc: 0.9992, stars: 0, clouds: 0xffeeda, cover: 0.78, aurora: 0 }, ground: ['stone', 0xb9b0a0],
  },
};
// Mapas con archivo propio: se enganchan por nombre, sea cual sea su puesto en la lista
const OWN = { Palafitos: chiloe, 'La Mina': mina };
for (const [i, m] of MAPS.entries()) if (OWN[m.name]) THEMES[i] = OWN[m.name].theme;

export function sky(S, sun, uT) {
  const c = k => ({ value: new T.Color(S[k]) }), n = v => ({ value: v });
  const m = new T.Mesh(new T.SphereGeometry(700, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false,
    uniforms: { sun: n(sun), t: uT, low: c('low'), mid: c('mid'), top: c('top'), glow: c('glow'), cl: c('clouds'), disc: n(S.disc), stars: n(S.stars), cover: n(S.cover), aur: n(S.aurora) },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 sun,low,mid,top,glow,cl;uniform float t,disc,stars,cover,aur;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=0.,k=.5;for(int i=0;i<4;i++){a+=n(p)*k;p=p*2.1+3.;k*=.5;}return a;}
      void main(){vec3 e=normalize(d);float y=max(e.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.32,y));c=mix(c,top,smoothstep(.22,.95,y));
      float s=max(dot(e,sun),0.);c+=glow*pow(s,9.)*.3;c+=glow*pow(s,120.)*.35;c+=vec3(1.,.97,.9)*smoothstep(disc,disc+.0004,s)*2.4;
      if(stars>0.){vec2 g=vec2(atan(e.z,e.x)*70.,e.y*90.);vec2 q=fract(g)-.5;float r=h(floor(g));c+=vec3(.85,.93,1.)*step(.955,r)*smoothstep(.16,0.,length(q))*stars*smoothstep(.06,.4,y)*(.6+.4*sin(t*2.+r*300.));}
      if(aur>0.){float a=0.;for(int i=0;i<3;i++){float k=float(i);vec2 u=e.xz/(y+.28);float w=u.y*1.3+sin(u.x*1.4+t*.11+k*2.)*.55+n(vec2(u.x*2.+t*.08,k*7.))*.6+k*.7+.8;a+=exp(-w*w*16.)*(.5+.5*n(vec2(u.x*9.-t*.35,k)));}
        c+=mix(vec3(.12,.95,.62),vec3(.5,.35,.95),smoothstep(.3,.85,y))*a*.75*smoothstep(.1,.3,y)*smoothstep(1.,.6,y);}
      vec2 u=e.xz/(y+.14)*1.1+t*.006;float q=smoothstep(cover-.25,cover+.12,fb(u))*smoothstep(.02,.16,y);c=mix(c,cl,q*.75);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; return m;
}

// Relieve alrededor de la plaza de juego: queda por debajo de ella y sube al alejarse
export function land(height, c1, c2, rnd, size = 520, n = 90) {
  const g = new T.PlaneGeometry(size, size, n, n).rotateX(-Math.PI / 2), P = g.attributes.position, cols = [], a = new T.Color(c1), b = new T.Color(c2), c = new T.Color();
  for (let i = 0; i < P.count; i++) { const h = height(P.getX(i), P.getZ(i)); P.setY(i, h); c.copy(a).lerp(b, Math.min(1, Math.max(0, h / 34)) * 0.8 + rnd() * 0.2); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); const q = g.toNonIndexed(); q.computeVertexNormals();
  const m = new T.Mesh(q, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; return m;
}
const out = (x, z, r = 36) => Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - r);
const wave = (x, z) => 0.5 + 0.28 * Math.sin(x * 0.045 + z * 0.02) + 0.22 * Math.sin(z * 0.06 - x * 0.03);

// Puntos que flotan o caen dentro de la zona de juego: nieve, polvo, niebla baja
export function motes(n, size, color, opacity, rnd) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = rnd() * 80 - 40; p[i * 3 + 1] = rnd() * 22; p[i * 3 + 2] = rnd() * 80 - 40; }
  const m = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(p, 3)), new T.PointsMaterial({ size, color, transparent: true, opacity, depthWrite: false })); m.frustumCulled = false;
  // Redondos y con tope de tamaño: uno pegado a la cámara no debe tapar la vista
  m.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\ngl_PointSize=min(gl_PointSize,scale*.022);'); s.fragmentShader = s.fragmentShader.replace('#include <map_particle_fragment>', 'diffuseColor.a*=smoothstep(.5,.2,length(gl_PointCoord-.5));'); }; return m;
}

// b: lotes de cajas por material. Devuelve lo que hay que mover en cada fotograma.
export function decorate(id, { scene, b, rnd, pick, uT, water, T0, world }) {
  const moving = [], cyl = (r0, r1, h, x, y, z, c, seg = 10) => { const m = new T.Mesh(new T.CylinderGeometry(r0, r1, h, seg), new T.MeshStandardMaterial({ color: c, roughness: 0.85 })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const lamp = (x, y, z, c = 0xffd28a, h = 3.4) => { b.flat.box(x - 0.06, y, z - 0.06, x + 0.06, y + h, z + 0.06, 0x20282e); b.flat.box(x - 0.26, y + h, z - 0.26, x + 0.26, y + h + 0.1, z + 0.26, 0x20282e); b.glow.box(x - 0.17, y + h - 0.42, z - 0.17, x + 0.17, y + h, z + 0.17, c); };
  const halos = [], halo = (x, y, z, c, s) => halos.push([x, y, z, c, s]);

  if (OWN[MAPS[id].name]) OWN[MAPS[id].name].decorate({ scene, b, rnd, pick, uT, water, T0, world, moving, cyl, lamp, halo, land, motes, wave });
  else if (id === 1) {
    scene.add(land((x, z) => (z > 30 ? -3.5 : out(x, z) ? Math.min(30, out(x, z) * 0.42 * (0.5 + wave(x, z))) - 0.4 : -0.6), 0x5d5746, 0x2d3d3c, rnd));
    const sea = water(0x04161f, 0x0d3d4c, 0x86b4d6); sea.position.set(0, -1.2, 300); scene.add(sea);
    // Proa, popa, mástiles y chimenea del Doña Marta
    for (let i = 0; i < 7; i++) { const w = 5.6 - i * 0.78; for (const [s, y1] of [[1, 3.4 + i * 0.34], [-1, 3.2 + i * 0.12]]) b.metal.box(s > 0 ? 15 + i : -15.8 - i * 0.8, 0.02 + i * 0.3, -w, s > 0 ? 16 + i : -15 - i * 0.8, y1, w, i % 2 ? 0x8d4229 : 0x9c4a2c); }
    cyl(0.16, 0.24, 13, -9.8, 9.5, 0, 0x5b4634); cyl(0.09, 0.09, 8, -9.8, 11, 0, 0x5b4634).rotation.z = Math.PI / 2; cyl(0.9, 1.05, 3.6, 8.4, 7.8, 1.9, 0xc8402b, 16); cyl(0.94, 0.94, 0.6, 8.4, 8.9, 1.9, 0xefe3c6, 16);
    // Barcos lejanos escorados en la arena y en el agua
    for (const [x, y, z, s, r, c] of [[-54, 1, 20, 1, 0.35, 0x39746e], [56, 2, 6, 1.2, -0.3, 0xb56b2d], [-36, -1, 58, 1.5, 0.2, 0x7c3b28], [34, -1, 66, 1.8, -0.16, 0x2f5966], [-60, 6, -30, 1.1, 0.4, 0xa8a08c]]) {
      const g = new T.Group(), add = (w, h, d, X, Y, Z, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: k, roughness: 0.8 })); m.position.set(X, Y, Z); g.add(m); };
      add(18, 4, 6, 0, 1, 0, c); add(3, 4.6, 3.6, 10, 1.6, 0, c); add(18.2, 0.5, 6.2, 0, 3.2, 0, 0xd8ccb0); add(5, 3.4, 4.4, -5, 5, 0, 0xd8ccb0); add(0.4, 11, 0.4, 3, 8, 0, 0x4a3a2c); g.scale.setScalar(s); g.position.set(x, y, z); g.rotation.set(r, x * 0.03, r * 0.4); scene.add(g);
    }
    // Faro que barre la playa
    cyl(1.9, 2.8, 17, 40, 14, -44, 0xefe3c6, 18); for (const y of [9, 15]) cyl(2.55 - (y - 6) * 0.045, 2.7 - (y - 6) * 0.045, 2.8, 40, y, -44, 0xc8402b, 18); cyl(1.5, 1.5, 2.2, 40, 23.6, -44, 0xfff0c0, 12).material.emissive.set(0xffd98a); cyl(0.2, 2, 1.6, 40, 25.5, -44, 0xc8402b, 12);
    const haz = new T.ConeGeometry(9, 90, 20, 8, true).translate(0, -45, 0); haz.setAttribute('color', new T.Float32BufferAttribute([...Array(haz.attributes.position.count * 3)].map((_, i) => (1 + haz.attributes.position.getY(Math.floor(i / 3)) / 90) ** 2), 3)); haz.rotateZ(Math.PI / 2); // la luz se pierde a lo lejos
    const beam = new T.Mesh(haz, new T.MeshBasicMaterial({ color: 0xffe6a8, vertexColors: true, transparent: true, opacity: 0.05, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); beam.position.set(40, 23.6, -44); scene.add(beam); moving.push(t => (beam.rotation.y = t * 0.35));
    for (const [x, y, z] of [[-15.6, 0, -8], [15.6, 0, 8], [-10.6, 3, -4.6], [3.4, 3, 4.8], [-20, 3, -25], [20, 3, -25], [0, 3, -31], [-7, 0, 22.5], [9, 0, 24], [-20, 0, 9.5], [19.6, 0, -9]]) { lamp(x, y, z); halo(x, y + 3.2, z, 0xffc46a, 3.6); }
    for (let i = 0; i < 26; i++) { const x = rnd() * 60 - 30, z = 29 + rnd() * 1.2; b.wood.box(x, 0, z, x + 0.25, 0.6 + rnd() * 1.2, z + 0.25, 0x5b4634); }
    const fog = motes(260, 0.16, 0xcfe4ff, 0.35, rnd); scene.add(fog); moving.push(t => (fog.position.x = Math.sin(t * 0.05) * 6));
  } else if (id === 2) {
    scene.add(land((x, z) => { const o = out(x, z); return o ? Math.min(62, Math.pow(o, 1.18) * 0.2 * (0.35 + wave(x, z) * 1.3)) - 0.5 : -0.6; }, 0xd9a868, 0x9a5a3c, rnd));
    for (const z of [-0.75, 0.75]) b.flat.box(-120, 0, z - 0.06, 120, 0.09, z + 0.06, 0x6a6f70); for (let x = -119; x < 120; x += 1.1) b.wood.box(x, 0, -1.3, x + 0.35, 0.05, 1.3, 0x6b4a2e);
    for (const [a, z] of [[-31, -23], [-20.5, -13], [13, 20.5], [23, 31], [-9.5, -3], [3, 9.5]]) for (const x of [a + 1, z - 1]) for (const s of [-1.53, 1.3]) b.flat.box(x - 0.45, 0, s, x + 0.45, 0.8, s + 0.23, 0x26282a);
    for (let y = 1; y < 17; y += 4) b.flat.box(24.4, y, -29.6, 28.6, y + 0.3, -25.4, 0x4a4f55); b.stone.box(24.2, 16.4, -29.8, 28.8, 17.3, -25.2, 0x8d4a34);
    // Molino de viento, postes de telégrafo, cactus y la fila de casas vacías
    const mill = new T.Group(); for (let i = 0; i < 10; i++) { const p = new T.Mesh(new T.BoxGeometry(0.5, 2.6, 0.05), new T.MeshStandardMaterial({ color: i % 2 ? 0xe9ddc0 : 0xb5482e, side: T.DoubleSide })); p.position.y = 1.7; const h = new T.Group(); h.rotation.z = i * Math.PI / 5; h.add(p); mill.add(h); }
    mill.position.set(-38, 13, -20); mill.rotation.y = 0.9; scene.add(mill); moving.push(t => (mill.children.forEach((h, i) => (h.rotation.z = i * Math.PI / 5 + t * 0.9)))); for (const [x, z] of [[-39, -21], [-37, -21], [-39, -19], [-37, -19]]) cyl(0.1, 0.16, 14, x, 6, z, 0x6b4a2e, 6);
    for (let x = -100; x <= 100; x += 20) { cyl(0.12, 0.16, 8, x, 4 + (Math.abs(x) > 36 ? 1 : 0), 34, 0x5e432c, 6); b.wood.box(x - 1, 7.4, 33.9, x + 1, 7.6, 34.1, 0x5e432c); }
    const cactus = (x, z, s) => { const y = Math.max(0, out(x, z) * 0.12); for (const [dx, h, r] of [[0, 3.4, 0.32], [-0.75, 1.5, 0.2], [0.75, 1.2, 0.2]]) { cyl(r * s, r * s, h * s, x + dx * s, y + (dx ? 1.9 : 1.5) * s, z, 0x4e7a4b, 7); if (dx) cyl(r * s, r * s, 0.75 * s, x + dx * s * 0.5, y + 1.35 * s, z, 0x4e7a4b, 7).rotation.z = Math.PI / 2; } };
    for (const [x, z, s] of [[-37, 12, 1.2], [37, 20, 1.5], [-45, 28, 1], [44, -8, 1.3], [-20, 38, 1.1], [14, 40, 1.4], [38, -36, 1]]) cactus(x, z, s);
    for (let i = 0; i < 9; i++) { const x = -40 + i * 10, y = 1; b.stone.box(x - 3, -2, -43, x + 3, y + 3 + rnd() * 1.6, -37, pick([0xd9a566, 0xf1dfbb, 0xcf7f57])); for (const d of [-1.6, 0.9]) b.flat.box(x + d, y + 0.8, -37.05, x + d + 0.8, y + 2.1, -36.95, 0x3a2b20); }
    for (const [x, z] of [[-24, 7.4], [23, 7.4], [-1, 6.4], [-6, -22.6], [7.5, -22.6]]) { b.wood.box(x - 1.6, 2.35, z, x + 1.6, 2.95, z + 0.12, 0x7b5a3a); b.flat.box(x - 1.35, 2.52, z - 0.02, x + 1.35, 2.78, z + 0.14, 0xf1dfbb); }
    const dust = motes(320, 0.12, 0xffe6b8, 0.5, rnd); scene.add(dust); moving.push(t => (dust.position.x = ((t * 1.6) % 30) - 15));
    const weed = [...Array(3)].map((_, i) => { const m = new T.Mesh(new T.IcosahedronGeometry(0.45, 1), new T.MeshStandardMaterial({ color: 0x9a7445, wireframe: true })); scene.add(m); return [m, i]; });
    moving.push(t => { for (const [m, i] of weed) { const x = ((t * (2.4 + i * 0.5) + i * 27) % 76) - 38; m.position.set(x, 0.45 + Math.abs(Math.sin(t * 2.6 + i)) * 0.5, [4.4, 21.6, -12.6][i]); m.rotation.z = -x / 0.45; } });
  } else if (id === 4) {
    const sea = water(0x0b3340, 0x1f6a70, 0xc8d8d4, 0.9); sea.position.set(0, 0.9, 0); scene.add(sea);
    // Cordillera de la costa, duna y puerto de Iquique al norte
    scene.add(land((x, z) => { const o = Math.max(0, -z - 78); return o ? Math.min(95, 2 + Math.max(0, o - 26) * 1.15 * (0.55 + wave(x, z) * 0.8)) + 26 * Math.exp(-((x - 60) ** 2) / 900 - ((z + 112) ** 2) / 200) : -8; }, 0xc9a071, 0x8a6248, rnd, 640, 110));
    for (let i = 0; i < 90; i++) { const x = -150 + rnd() * 300, z = -86 - rnd() * 24, h = 4 + rnd() * 5; b.wood.box(x - 3, 0, z - 3, x + 3, 2 + h, z + 3, pick([0xf0e2c4, 0xd9b98a, 0x9fb8b0, 0xd08a62, 0xe5cf9c, 0xb7c3c7])); b.flat.box(x - 3.3, 2 + h, z - 3.3, x + 3.3, 2.4 + h, z + 3.6, 0x7a5a42); for (const d of [-1.7, 0.7]) b.flat.box(x + d, h - 1, z + 2.98, x + d + 1, h + 0.8, z + 3.06, 0x33424a); }
    b.wood.box(-12, 0, -90, -7, 9, -85, 0xf4ecd8); b.wood.box(-11.4, 9, -89.4, -7.6, 15, -85.6, 0xf4ecd8); b.wood.box(-10.8, 15, -88.8, -8.2, 20, -86.2, 0xf4ecd8); b.flat.box(-10.2, 16.4, -86.25, -8.8, 17.8, -86.1, 0x2b3a42); cyl(0.05, 1.9, 4, -9.5, 22, -87.5, 0x3f7f86, 8); // torre del reloj
    // Proa y popa de los barcos, por fuera de lo jugable
    for (let i = 0; i < 6; i++) { const w = 5 - i * 0.78; b.wood.box(-21 - i * 0.9, 0.2 + i * 0.35, 10 - w, -20 - i * 0.9, 5.5 + i * 0.16, 10 + w, 0x2b2622); if (i < 3) b.wood.box(20 + i * 0.7, 0.3 + i * 0.7, 10 - w, 20.7 + i * 0.7, 5.5, 10 + w, 0x2b2622); b.metal.box(-5 + i * 0.7, 0, -30.6 - i * 0.6, 5 - i * 0.7, 2.5, -30 - i * 0.6, 0x4b4f52); }
    b.wood.box(-20, 3.72, 4.93, 20, 3.95, 5, 0xe9c46a); b.wood.box(-20, 3.72, 15, 20, 3.95, 15.07, 0xe9c46a); cyl(0.16, 0.3, 12, -28.5, 8.2, 10, 0xa87a48).rotation.z = 1.2;
    // Arboladura: vergas, velas aferradas, jarcias y cofas
    const line = [], rope = (a, z) => line.push(a, z), yard = (x, y, z, L) => { cyl(0.13, 0.13, L, x, y, z, 0x8a6440, 6).rotation.x = Math.PI / 2; const s = cyl(0.3, 0.3, L * 0.86, x, y + 0.28, z, 0xeee5cf, 7); s.rotation.x = Math.PI / 2; };
    for (const [x, top, w] of [[-4.4, 22, 13], [4.4, 25, 14], [16.5, 20, 10]]) { yard(x, top * 0.55, 10, w); yard(x, top * 0.76, 10, w * 0.78); yard(x, top * 0.93, 10, w * 0.55); cyl(1.1, 0.8, 0.3, x, top * 0.62, 10, 0x8a6440, 10); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = V(x - 1.6 + i * 0.8, 5, 10 + s * 5); rope(q, V(x, top * 0.62, 10 + s * 0.6)); if (i < 4) for (let k = 1; k < 9; k++) { const u = k / 9, f = j => V(x - 1.6 + j * 0.8, 5, 10 + s * 5).lerp(V(x, top * 0.62, 10 + s * 0.6), u); rope(f(i), f(i + 1)); } } }
    for (const [a, z] of [[V(-33, 10.4, 10), V(-4.4, 21, 10)], [V(-4.4, 21, 10), V(4.4, 15, 10)], [V(4.4, 24, 10), V(-4.4, 14, 10)], [V(4.4, 24, 10), V(16.5, 13, 10)], [V(16.5, 19, 10), V(21, 6, 10)], [V(0, 18, -12.2), V(-4.8, 2.6, -18)], [V(0, 18, -12.2), V(4.8, 2.6, -18)], [V(0, 18, -12.2), V(0, 2.6, 1)]]) rope(a, z);
    scene.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(line), new T.LineBasicMaterial({ color: 0x2a2119 }))); yard(0, 12, -12.2, 8);
    cyl(2.75, 2.75, 0.2, 0, 5.02, -8, 0x4b4f52, 20);
    // Banderas al viento: la chilena en la Esmeralda y la peruana en el Huáscar
    const flag = (x, y, z, w, h, draw) => { const g = new T.PlaneGeometry(w, h, 14, 4).translate(w / 2, 0, 0), m = new T.Mesh(g, new T.MeshStandardMaterial({ map: T0(256, draw), side: T.DoubleSide, roughness: 0.9 })), o = Float32Array.from(g.attributes.position.array); m.position.set(x, y, z); m.castShadow = true; scene.add(m); moving.push(t => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(o[i * 3] * 1.7 - t * 5) * 0.09 * o[i * 3]); P.needsUpdate = true; g.computeVertexNormals(); }); };
    flag(16.6, 18.3, 10, 4.2, 2.8, (g, s) => { g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, s, s / 2); g.fillStyle = '#c8281f'; g.fillRect(0, s / 2, s, s / 2); g.fillStyle = '#1f3f8a'; g.fillRect(0, 0, s / 3, s / 2); g.fillStyle = '#f6f3ec'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 0.075 : 0.19; g.lineTo(s / 6 + Math.cos(a) * r * s * 0.67, s / 4 + Math.sin(a) * r * s); } g.fill(); });
    flag(0.1, 17.4, -12.2, 3.8, 2.5, (g, s) => { ['#b8202a', '#f6f3ec', '#b8202a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * s / 3, 0, s / 3 + 1, s); }); });
    // Humo de las chimeneas y piques de artillería a lo lejos
    const puff = T0(64, (g, s) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
    for (const [x, y, z, c] of [[0, 8.8, 10, 0x4a443e], [0, 9.2, -19.5, 0x2f2c2a]]) for (let i = 0; i < 14; i++) { const o = new T.Sprite(new T.SpriteMaterial({ map: puff, color: c, transparent: true, depthWrite: false })); scene.add(o); moving.push(t => { const k = (t * 0.09 + i / 14) % 1; o.position.set(x + k * 15 + Math.sin(i * 3 + t * 0.4) * k * 1.6, y + k * 11, z + k * 3); o.scale.setScalar(1.6 + k * 7); o.material.opacity = 0.5 * (1 - k) * Math.min(1, k * 9); }); }
    for (let i = 0; i < 3; i++) { const o = new T.Sprite(new T.SpriteMaterial({ map: puff, color: 0xf4fbfb, transparent: true, depthWrite: false })); scene.add(o); moving.push(t => { const c = (t + i * 4.3) / 9, k = (c % 1) * 4, q = Math.floor(c) * 2.4 + i * 2; o.visible = k < 1; o.position.set(Math.cos(q) * 48, 0.9 + Math.sin(k * 3.14) * 5, Math.sin(q) * 40 + 8); o.scale.set(2.6, 1 + Math.sin(k * 3.14) * 11, 1); o.material.opacity = Math.max(0, Math.sin(k * 3.14)) ** 0.7; }); }
    for (let i = 0; i < 40; i++) { const x = rnd() * 60 - 30, z = rnd() * 60 - 30; b.wood.box(x, 0.86, z, x + 0.3 + rnd() * 1.6, 0.98, z + 0.25, 0x6b5038); }
  } else if (id === 5) puenteAlto({ scene, b, rnd, pick, T0, cyl, moving, lamp, halo });
  else {
    scene.add(land((x, z) => { const o = out(x, z); return o ? Math.min(74, Math.pow(o, 1.22) * 0.24 * (0.2 + wave(x, z) * 1.5)) - 0.5 : -0.6; }, 0xe6f1f7, 0x9cc4da, rnd));
    // Lago helado con grietas
    const lake = new T.Mesh(new T.CircleGeometry(15.5, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: T0(512, (g, s) => { g.fillStyle = '#bfe3f0'; g.fillRect(0, 0, s, s); for (let i = 0; i < 60; i++) { let x = rnd() * s, y = rnd() * s, a = rnd() * 6; g.strokeStyle = `rgba(255,255,255,${0.2 + rnd() * 0.5})`; g.lineWidth = 0.6 + rnd() * 2.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += rnd() - 0.5; x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y); } g.stroke(); } }), color: 0x9fd4e8, roughness: 0.16, metalness: 0.1 }));
    lake.position.set(0, 0.03, 13.5); lake.receiveShadow = true; scene.add(lake);
    // Agujas de hielo, antenas, radar que gira y globo sonda
    const im = new T.MeshStandardMaterial({ color: 0xa6dcf0, roughness: 0.25, flatShading: true });
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, r = 46 + rnd() * 60, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 5 + rnd() * 17, m = new T.Mesh(new T.ConeGeometry(1.6 + rnd() * 3, h, 5), im); m.position.set(x, h * 0.35 + out(x, z) * 0.1, z); m.rotation.set(rnd() * 0.3, rnd() * 6, rnd() * 0.3); scene.add(m); }
    const dish = new T.Group(), bowl = new T.Mesh(new T.SphereGeometry(2, 20, 8, 0, 6.3, 0, 1).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0xf2f7fa, side: T.DoubleSide })); bowl.position.z = 1.6; dish.add(bowl); dish.position.set(-24, 7, 0); scene.add(dish); cyl(0.12, 0.2, 1.6, -24, 6.2, 0, 0x55646e, 8); moving.push(t => { dish.rotation.y = t * 0.5; });
    for (const [x, z, y, h] of [[24.5, -2, 5.5, 7], [-19, 3, 5.5, 5], [0, -31, 3, 9]]) { cyl(0.05, 0.12, h, x, y + h / 2, z, 0x39454d, 6); const l = new T.Mesh(new T.SphereGeometry(0.16, 8, 6), new T.MeshBasicMaterial({ color: 0xff4a35 })); l.position.set(x, y + h, z); scene.add(l); moving.push(t => (l.visible = Math.sin(t * 3 + x) > 0)); }
    const ball = new T.Mesh(new T.SphereGeometry(2.6, 24, 16), new T.MeshStandardMaterial({ color: 0xf08a2c, roughness: 0.5 })); scene.add(ball); moving.push(t => ball.position.set(-16 + Math.sin(t * 0.1) * 3, 24 + Math.sin(t * 0.4), -40)); 
    for (const [x0, z0, x1, z1] of [[-6, -5, 6, 5], [-27, -5, -17, 5], [17, -5, 27, 5]]) for (const z of [z0 - 0.03, z1 - 0.05]) for (const x of [x0 + 0.25, x1 - 1.15]) b.glow.box(x, 4.45, z, x + 0.9, 4.95, z + 0.08, 0xffe0a0);
    for (const [x, z] of [[-3, 11], [3, 11], [-24.6, 11], [24.6, 11], [-14, -13], [14, -13.5], [-20, 26], [19.5, 27]]) { lamp(x, 0, z, 0xffb060, 2.6); halo(x, 2.4, z, 0xffa04a, 2.6); }
    for (let i = 0; i < 14; i++) { const x = -31 + i * 4.7; b.flat.box(x, 0, 30, x + 0.1, 1.5, 30.1, 0xd2452f); }
    const snow = motes(900, 0.13, 0xffffff, 0.85, rnd); scene.add(snow); const P = snow.geometry.attributes.position, y0 = Float32Array.from(P.array);
    moving.push(t => { for (let i = 0; i < P.count; i++) { P.array[i * 3 + 1] = (((y0[i * 3 + 1] - t * (1.1 + (i % 5) * 0.2)) % 22) + 22) % 22; P.array[i * 3] = y0[i * 3] + Math.sin(t * 0.6 + i) * 0.7; } P.needsUpdate = true; });
  }
  if (halos.length) { // resplandor de los faroles
    const m = T0(64, (g, s) => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); for (const [k, a] of [[0, 0.7], [0.1, 0.3], [0.22, 0.1], [0.4, 0.03], [0.65, 0.006], [1, 0]]) r.addColorStop(k, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(0, 0, s, s); });
    for (const [x, y, z, c, s] of halos) { const o = new T.Sprite(new T.SpriteMaterial({ map: m, color: c, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.75, fog: false })); o.position.set(x, y, z); o.scale.setScalar(s); scene.add(o); }
  }
  return t => { for (const f of moving) f(t); };
}

// ---------- Puente Alto ----------
// Cordillera: relieve en arco con roca, nieve y bruma ya pintadas en cada cara
function andes(sun, haze) {
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), c = v * v * (3 - 2 * v); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - c) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * c; };
  const ridge = (x, y) => { let s = 0, k = 0.55, w = 1; for (let i = 0; i < 5; i++) { const r = (1 - Math.abs(2 * ns(x, y) - 1)) ** 2; s += r * k * w; w = Math.min(1, r * 1.6); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; k *= 0.5; } return s; };
  const N = 300, M = 48, pt = (i, j) => {
    const a = (i / N - 0.5) * 3.7, r = 215 + j / M * 265, x = Math.sin(a) * r, z = -Math.cos(a) * r, u = Math.min(1, Math.max(0, (r - 262) / 165)), lim = Math.min(1, (1.85 - Math.abs(a)) * 1.6);
    const big = (58 + 112 * ridge(x * 0.0082 + 40, z * 0.0082 + 11) + 20 * ns(x * 0.05, z * 0.05) + 22 * Math.sin(a * 3.1 + 0.9)) * u * u * (3 - 2 * u), pre = (10 + 30 * ridge(x * 0.02 + 9, z * 0.02)) * Math.min(1, Math.max(0, (r - 222) / 45)) * (1 - u * 0.6);
    return V(x, (big + pre) * lim - 3, z);
  };
  const p = [...Array(N + 1)].map((_, i) => [...Array(M + 1)].map((_, j) => pt(i, j))), pos = [], col = [], n = V(0, 0, 0), e1 = V(0, 0, 0), e2 = V(0, 0, 0), c = new T.Color(), k = new T.Color(), rock = new T.Color(0x75656a), rock2 = new T.Color(0x4f4a58), low = new T.Color(0x66745a), snow = new T.Color(0xfff6ea), blue = new T.Color(0x8ea9cf), H = new T.Color(haze);
  const tri = (A, B, C) => {
    e1.subVectors(B, A); e2.subVectors(C, A); n.crossVectors(e1, e2).normalize(); if (n.y < 0) n.negate();
    const y = (A.y + B.y + C.y) / 3, q = h2(A.x, C.z), f = Math.max(0, n.dot(sun)), line = 44 + ns(A.x * 0.03, A.z * 0.03) * 34;
    const s = Math.min(1, Math.max(0, (y - line) / 9)) * Math.min(1, Math.max(0, (n.y - 0.4 - Math.max(0, 0.24 - (y - line) * 0.006)) * 7 + 0.5));
    k.copy(blue).lerp(snow, Math.min(1, 0.1 + f * 1.2)); c.copy(rock).lerp(rock2, q * 0.7).lerp(low, Math.min(1, Math.max(0, (40 - y) / 20))).multiplyScalar(0.42 + f * 0.95); c.lerp(k, s);
    c.lerp(H, Math.min(0.8, 0.14 + 0.62 * Math.exp(-Math.max(0, y) / 30))); for (const v of [A, B, C]) { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { tri(p[i][j], p[i + 1][j], p[i + 1][j + 1]); tri(p[i][j], p[i + 1][j + 1], p[i][j + 1]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide }));
}

// Une en una sola malla las piezas fijas de un color que cuelgan de un grupo
function junta(G) {
  for (const side of [T.FrontSide, T.DoubleSide]) {
    const l = G.children.filter(m => m.isMesh && !m.isInstancedMesh && m.material.isMeshStandardMaterial && !m.material.map && !m.material.vertexColors && m.material.side === side), p = [], n = [], c = []; if (l.length < 2) continue;
    for (const m of l) { m.updateMatrix(); const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry).applyMatrix4(m.matrix), k = m.material.color; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b); G.remove(m); m.geometry.dispose(); m.material.dispose(); }
    const g = new T.BufferGeometry(); for (const [k, a] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side })); m.castShadow = m.receiveShadow = true; G.add(m);
  }
}

function puenteAlto({ scene, b, rnd, pick, T0, cyl, moving, lamp, halo }) {
  const F = b.flat, S = b.stone, lote = () => new F.constructor(), mate = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), CASAS = [0xe9d5ae, 0xd98f6c, 0xc9b48f, 0xe3b27c, 0xa9b9a4, 0xb9695a, 0xf0e2c4, 0x9db3bd, 0xd7a05c];
  scene.add(andes(THEMES[5].sun, 0xe3c8bb)); scene.add(land(() => -0.12, 0x9a937c, 0x8b8a68, rnd, 760, 40));
  // Lienzos pintados a mano: draw trabaja en metros, con el origen arriba a la izquierda
  const lienzo = (w, h, x, y, z, ry, draw, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: T0(o.px || 512, (g, s) => { g.scale(s / w, s / h); g.lineCap = g.lineJoin = 'round'; draw(g, w, h); }), roughness: 0.9, ...o.mat })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); return m; };
  const letrero = (t, w, h, x, y, z, ry, bg, fg, o) => lienzo(w, h, x, y, z, ry, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = h * 0.05; g.strokeRect(h * 0.09, h * 0.09, w - h * 0.18, h - h * 0.18); g.fillStyle = fg; g.font = `800 ${h * 0.56}px Saira, "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h * 0.54, w - h * 0.5); }, o);
  const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.closePath(); g.fill(); }, disc = (g, c, x, y, r, r2 = r, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r2, a, 0, 7); g.fill(); };

  const cordi = (g, w, y, h, c, n, k) => { const p = [[0, y + h]]; for (let i = 0; i <= n; i++) p.push([i * w / n, y + (i % 2 ? 0 : h * 0.55) + Math.sin(i * 2.7 + k) * h * 0.16]); p.push([w, y + h]); poly(g, c, p); };
  const copihue = (g, x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); for (const [d, c] of [[-0.42, '#a81f35'], [0.42, '#a81f35'], [0, '#dc3a4b']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-0.55 + d, 0.35, -0.5 + d, 1.35, d * 1.5, 1.95); g.bezierCurveTo(0.5 + d, 1.35, 0.55 + d, 0.35, 0, 0); g.fill(); } g.strokeStyle = '#f7a9a4'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, 0.35); g.lineTo(0, 1.5); g.stroke(); disc(g, '#4f8f4a', 0, 0, 0.24, 0.16); g.restore(); };
  const hoja = (g, x, y, l, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -l * 0.36, l, 0); g.quadraticCurveTo(l * 0.5, l * 0.36, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,250,220,.5)'; g.lineWidth = 0.04; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore(); };
  const rayos = (g, x, y, n, L, c) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283, d = Math.PI / n * 0.9; poly(g, c, [[x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L], [x + Math.cos(a + d) * L, y + Math.sin(a + d) * L]]); } };

  // Suelo: avenida, veredas, plaza, feria y cancha
  const piso = (x0, z0, x1, z1, y, c, k = 'flat') => b[k].box(x0, -0.3, z0, x1, y, z1, c);
  piso(-230, -21.6, 230, -13.9, 0.02, 0x56575a, 'sand'); for (let x = -200; x < 200; x += 5) piso(x, -17.05, x + 2.4, -16.9, 0.035, 0xe9dfc6); for (let z = -21.2; z < -14.2; z += 1) piso(3, z, 6.5, z + 0.5, 0.035, 0xefe9da);
  for (const z of [-21.8, -13.95]) for (const [a, c] of [[-34, 2.6], [7, 34]]) piso(a, z, c, z + 0.2, 0.1, 0xd9d2c0);
  piso(-19.5, -12, 6.6, 12.2, 0.03, 0xcf9d72, 'stone'); piso(-19.5, -1.6, 6.6, 0.6, 0.045, 0xe6cba0, 'stone'); piso(-3.6, -12, -1.4, 12.2, 0.045, 0xe6cba0, 'stone'); piso(7, -12.2, 18.8, 9, 0.03, 0x66666a, 'sand');
  piso(-19, 3.4, -7.8, 11.6, 0.06, 0x2f8f8a); for (const [x, z, r, c] of [[-16.5, 9.6, 1.4, 0xf0b62e], [-11, 6, 1.9, 0xe0633a], [-9.4, 10.2, 1.1, 0xf0b62e]]) cyl(r, r, 0.1, x, 0.03, z, c, 24);
  piso(-32, 13, -12, 31, 0.03, 0x3a7d5c); piso(-31, 14, -13, 30, 0.045, 0xb4553c); const cal = (x0, z0, x1, z1) => piso(x0, z0, x1, z1, 0.06, 0xf4ecd8);
  for (const z of [14.2, 29.7]) cal(-30.8, z, -13.2, z + 0.1); for (const x of [-30.8, -22.05, -13.3]) cal(x, 14.2, x + 0.1, 29.8); for (const [x, d] of [[-30.8, 1], [-13.2, -1]]) { cal(Math.min(x, x + 3.6 * d), 18.6, Math.max(x, x + 3.6 * d), 18.7); cal(Math.min(x, x + 3.6 * d), 25.3, Math.max(x, x + 3.6 * d), 25.4); cal(x + 3.6 * d - 0.05, 18.6, x + 3.6 * d + 0.05, 25.4); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; cal(-22 + Math.cos(a) * 2.4 - 0.12, 22 + Math.sin(a) * 2.4 - 0.12, -22 + Math.cos(a) * 2.4 + 0.12, 22 + Math.sin(a) * 2.4 + 0.12); }
  piso(-10, 12.4, 16, 31, 0.02, 0x66666a, 'sand'); for (let z = 13; z < 31; z += 4) piso(4.9, z, 5.05, z + 1.8, 0.035, 0xe9dfc6);

  // Arcos con malla, tableros y reja de la cancha
  const malla = (w, h, x, y, z, ry, paso, c, op = 1) => { const t = T0(64, (g, s) => { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(s, s); g.moveTo(s, 0); g.lineTo(0, s); g.stroke(); }); t.repeat.set(w / paso, h / paso); const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false, roughness: 0.6 })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };
  for (const [x, d] of [[-30.7, -1], [-13.3, 1]]) {
    for (const z of [20.4, 23.5]) { F.box(x - 0.06, 0, z, x + 0.06, 2.2, z + 0.12, 0xf4ecd8); F.box(Math.min(x, x + 0.8 * d), 0, z, Math.max(x, x + 0.8 * d), 0.08, z + 0.1, 0xf4ecd8); } F.box(x - 0.06, 2.1, 20.4, x + 0.06, 2.22, 23.62, 0xf4ecd8);
    malla(3.2, 2.2, x + 0.8 * d, 1.1, 22, Math.PI / 2, 0.24, 'rgba(255,250,235,.9)');
    F.box(x + 0.9 * d - 0.08, 0, 21.9, x + 0.9 * d + 0.08, 3.4, 22.1, 0x2f5f8c); F.box(x + 0.35 * d - 0.05, 2.8, 21.1, x + 0.35 * d + 0.05, 4, 22.9, 0xf4ecd8); F.box(x + 0.35 * d - 0.07, 3, 21.65, x + 0.35 * d + 0.07, 3.45, 22.35, 0xc8402b); const r = new T.Mesh(new T.TorusGeometry(0.26, 0.03, 6, 16).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0xe0633a })); r.position.set(x, 3, 22); scene.add(r);
  }
  const reja = (x0, z0, x1, z1, h = 3) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 2.4), al = x1 - x0 > z1 - z0; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; F.box(x - 0.05, 0, z - 0.05, x + 0.05, h + 0.05, z + 0.05, 0x3f6f62); } for (const y of [0.08, h]) F.box(x0 - (al ? 0 : 0.03), y - 0.03, z0 - (al ? 0.03 : 0), x1 + (al ? 0 : 0.03), y + 0.03, z1 + (al ? 0.03 : 0), 0x3f6f62); malla(L, h, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, al ? 0 : Math.PI / 2, 0.42, '#c9d2c8', 0.75); };
  reja(-32, 13.03, -21, 13.03); reja(-17, 13.03, -12.03, 13.03); reja(-12.03, 13.03, -12.03, 19); reja(-12.03, 23, -12.03, 30.8); reja(-32, 30.8, -12.03, 30.8, 4); reja(-32.1, 13.03, -32.1, 30.8, 4);
  const pelota = new T.Mesh(new T.IcosahedronGeometry(0.17, 2), new T.MeshStandardMaterial({ color: 0xf6f1e4, roughness: 0.6 })); pelota.position.set(-23.6, 0.2, 21); pelota.castShadow = true; scene.add(pelota);

  // Viaducto que sigue hacia los dos lados, con sus vigas, pilas, rieles y barandas
  S.box(-260, 4.1, -40, 260, 4.9, -32, 0xbdb7a9); S.box(-260, 4.9, -40.2, 260, 5.8, -39.9, 0xd2ccbd); F.box(-260, 3.5, -38.6, 260, 4.1, -33.4, 0x9d978a); for (const s of [-1, 1]) S.box(s > 0 ? 32 : -260, 4.2, -32.2, s > 0 ? 260 : -32, 5.8, -31.9, 0xd2ccbd);
  for (let x = -252; x <= 252; x += 18) { S.box(x - 1.1, -0.3, -37.4, x + 1.1, 3.6, -34.6, 0xaaa497); S.box(x - 1.6, 2.9, -39, x + 1.6, 3.6, -33, 0xb5afa2); }
  for (const z of [-34.75, -33.25, -38.35, -36.85]) F.box(-260, 4.9, z - 0.05, 260, 5.02, z + 0.05, 0x8a8d90); F.box(-32, 4.32, -24.99, 32, 4.86, -24.9, 0x2f7f86); F.box(-32, 4.86, -24.99, 32, 4.98, -24.88, 0xf0b62e);
  piso(-32, -32.05, 32, -31.95, -0.2, 0x8a8d90); for (const [z, c] of [[-31.55, 0xf0b62e], [-31.95, 0xe9e4d6]]) F.box(-32, 5, z, 32, 5.015, z + 0.22, c);
  // Estación: bóveda, costillas, luces y letreros
  const R = 10.9, bov = new T.Mesh(new T.CylinderGeometry(R, R, 32, 14, 1, true, Math.PI / 2 - 0.757, 1.514).rotateZ(Math.PI / 2), new T.MeshStandardMaterial({ color: 0x3c8f96, side: T.DoubleSide, roughness: 0.45, metalness: 0.2 }));
  { const P = bov.geometry.attributes.position; let c = 0, d = 0; for (let i = 0; i < P.count; i++) { c = Math.max(c, P.getY(i)); d = Math.max(d, Math.abs(P.getZ(i))); } if (c < R - 0.1) bov.geometry.rotateX(P.getZ(0) + P.getZ(P.count - 1) > 0 ? -Math.PI / 2 : Math.PI / 2); }
  bov.position.set(0, 0.6, -32.8); bov.castShadow = true; scene.add(bov);
  for (let x = -16; x <= 16; x += 4) for (let i = 0; i < 12; i++) { const a = -0.757 + i / 12 * 1.514, c = a + 0.063, m = new T.Mesh(new T.BoxGeometry(0.22, 0.24, R * 0.13), new T.MeshStandardMaterial({ color: 0xe9e4d6 })); m.position.set(x, 0.6 + Math.cos(c) * (R + 0.08), -32.8 + Math.sin(c) * (R + 0.08)); m.rotation.x = c; scene.add(m); }
  for (const x of [-12, -4, 4, 12]) F.box(x - 0.2, 4.9, -40.1, x + 0.2, 8.7, -39.8, 0x46525a); for (const x of [-9, 0, 9]) { b.glow.box(x - 1.6, 8.32, -30.4, x + 1.6, 8.4, -30.2, 0xfff0cf); }
  letrero('PUENTE ALTO', 9, 1.5, 0, 9.35, -25.05, 0, '#1f5f6b', '#fff3d6', { px: 1024 }); F.box(-4.6, 8.55, -25.35, 4.6, 10.15, -25.1, 0x174a54); letrero('METRO · BOLETERÍA', 4.6, 0.72, 0, 3.4, -24.96, 0, '#f0b62e', '#23343f'); for (const x of [-8, 8]) letrero('PUENTE ALTO', 2.8, 0.5, x, 7.6, -30, 0, '#1f5f6b', '#fff3d6', { mat: { side: T.FrontSide } });
  for (const x of [-8, 8]) { F.box(x - 1.45, 7.32, -30.12, x + 1.45, 7.88, -30.03, 0x174a54); F.box(x - 0.04, 7.8, -30.1, x + 0.04, 8.4, -30.04, 0x46525a); }

  F.box(13.1, 5.7, -31, 14, 6.8, -30.97, 0x1b2a32); for (let i = 0; i < 9; i++) F.box(13.17 + (i % 3) * 0.28, 5.78 + Math.floor(i / 3) * 0.34, -30.97, 13.37 + (i % 3) * 0.28, 6.02 + Math.floor(i / 3) * 0.34, -30.95, [0xf0b62e, 0xf4ecd8, 0x3f9a5c][(i + (i / 3 | 0)) % 3]); letrero('BEBIDAS', 1.2, 0.3, 13.7, 6.84, -30.96, 0, '#f4ecd8', '#b8402e', { px: 256 });
  for (const z of [-28.03, -25.2]) { F.box(-1, 5.05, z, 1, 7.2, z + 0.03, 0x22343d); F.box(-0.03, 5.05, z - 0.01, 0.03, 7.2, z + 0.04, 0xb9bfbf); b.glow.box(-0.3, 7.35, z - 0.01, 0.3, 7.5, z + 0.04, 0xffe2a0); } // ascensor
  letrero('SALIDA', 1.3, 0.4, -7.58, 3, -29, Math.PI / 2, '#3f9a5c', '#fff3d6', { px: 256 }); letrero('SALIDA', 1.3, 0.4, 7.58, 3, -29, -Math.PI / 2, '#3f9a5c', '#fff3d6', { px: 256 }); F.box(3.9, 1.05, -30.62, 6.9, 1.95, -30.57, 0x22343d); for (const x of [-4, 0, 4]) { b.glow.box(x - 1, 4.12, -28.6, x + 1, 4.2, -28.4, 0xfff0cf); b.glow.box(x - 0.08, 1, -28, x + 0.08, 1.04, -27.8, 0x7fe08a); }
  lienzo(8, 2.6, -2.2, 2, -31.9, 0, (g, w, h) => { g.fillStyle = '#23405f'; g.fillRect(0, 0, w, h); disc(g, '#f3b53a', w * 0.7, 0.9, 0.55); cordi(g, w, 0.4, 2.2, '#f4ecd8', 11, 1.3); cordi(g, w, 0.85, 1.9, '#4a7f9a', 11, 1.3); for (let i = 0; i < 9; i++) poly(g, ['#c8402b', '#f0b62e', '#3f9a5c'][i % 3], [[i * 0.9, h], [i * 0.9, h - 0.5], [i * 0.9 + 0.4, h - 0.8], [i * 0.9 + 0.8, h - 0.5], [i * 0.9 + 0.8, h]]); });
  // Tren: entra, frena en el andén y sigue viaje
  const coche = (dirx, tint) => {
    const q = lote(), l = lote(), G = new T.Group(); for (let i = 0; i < 5; i++) { const a = -33 + i * 13.2, z = a + 12.9, c = 1.35; q.box(a, 5.25, -c, z, 8, c, 0xe9ebe6); q.box(a + 0.2, 8, -1.1, z - 0.2, 8.25, 1.1, 0xb9bfbf); q.box(a - 0.01, 5.45, -c - 0.015, z + 0.01, 5.95, c + 0.015, tint); q.box(a, 7.72, -c - 0.015, z, 7.86, c + 0.015, tint); q.box(a + 0.4, 4.95, -1, z - 0.4, 5.3, 1, 0x26292b); if (i) q.box(a - 0.35, 5.4, -1, a + 0.05, 7.8, 1, 0x33383b);
      for (let k = 0; k < 4; k++) { const d = a + 1.15 + k * 3.1; q.box(d, 5.4, -c - 0.03, d + 1.35, 7.6, c + 0.03, 0xc6ccca); q.box(d + 0.12, 6.35, -c - 0.045, d + 0.62, 7.4, c + 0.045, 0x22343d); q.box(d + 0.73, 6.35, -c - 0.045, d + 1.23, 7.4, c + 0.045, 0x22343d); if (k < 3) l.box(d + 1.6, 6.4, -c - 0.03, d + 2.85, 7.35, c + 0.03, 0xffe9bd); } }
    for (const [x, s] of [[-33, -1], [32.7, 1]]) { q.box(Math.min(x, x + 0.35 * s), 5.35, -1.15, Math.max(x, x + 0.35 * s), 7.8, 1.15, tint); q.box(Math.min(x, x + 0.38 * s), 6.4, -0.95, Math.max(x, x + 0.38 * s), 7.5, 0.95, 0x1b2a32); for (const z of [-0.95, 0.65]) l.box(Math.min(x, x + 0.4 * s), 5.6, z, Math.max(x, x + 0.4 * s), 5.85, z + 0.3, 0xfff3cf); }
    G.add(q.mesh(mate), l.mesh(new T.MeshBasicMaterial({ vertexColors: true }), false)); scene.add(G); return G;
  };
  for (const [z, d, off, tint] of [[-34, 1, 2, 0x2f7f86], [-37.6, -1, 21, 0x2f7f86]]) { const G = coche(d, tint); G.position.z = z; moving.push(t => { const k = (t + off) % 38; G.visible = k > 1.6 && k < 25.7; const x = k < 11 ? -3 * (11 - k) ** 2 : k < 17 ? 0 : 3.4 * (k - 17) ** 2; G.position.x = x * d; }); }

  // Blocks: pisos, ventanas con protecciones, ropa tendida, antenas y estanques
  const cara = (x, s, z0, z1, ok = () => true) => { // fachada que mira a ±x
    const X = (a, c) => [Math.min(x + a * s, x + c * s), Math.max(x + a * s, x + c * s)], put = (d, ya, yb, za, zb, c, k = 'flat') => { const [p, q] = X(0, d); b[k].box(p, ya, za, q, yb, zb, c); };
    for (let f = 0; f < 4; f++) for (let z = z0 + 0.7, i = 0; z < z1 - 1.5; z += 2.35, i++) { if (!ok(f, z)) continue; const y = f * 2.5, lit = rnd() < 0.16, bal = f && (i + f) % 3 === 0;
      put(0.05, y + 0.85, y + 2.1, z - 0.08, z + 1.48, 0xf4ecd8); put(0.07, y + 0.95, y + 2, z, z + 1.4, lit ? 0xffd58a : 0x35505c, lit ? 'glow' : 'flat'); put(0.09, y + 0.95, y + 2, z + 0.67, z + 0.73, 0xf4ecd8);
      if (!f) for (let q = 0.1; q < 1.4; q += 0.2) put(0.12, y + 0.9, y + 2.05, z + q, z + q + 0.03, 0x2b3a42); else if (bal) { put(0.6, y + 0.72, y + 0.8, z - 0.2, z + 1.6, 0xb5afa2); for (const h of [0.95, 1.5]) { const [p, q] = X(0.56, 0.6); F.box(p, y + h, z - 0.2, q, y + h + 0.04, z + 1.6, 0x46525a); } for (let q = 0; q < 5; q++) if (rnd() < 0.8) { const [p, r] = X(0.6, 0.63); F.box(p, y + 0.85 + rnd() * 0.2, z - 0.1 + q * 0.33, r, y + 1.52, z + 0.16 + q * 0.33, pick([0xf4ecd8, 0xc8402b, 0x2f78b8, 0xf0b62e, 0x7dbb9a, 0xe58a8f])); } } else if (rnd() < 0.18) { put(0.35, y + 0.35, y + 0.8, z + 0.3, z + 1.1, 0xd9d6cc); } }
  };
  const bandas = (x0, z0, x1, z1, c, h = 10) => { for (let y = 2.5; y <= h; y += 2.5) F.box(x0 - 0.05, y - 0.16, z0 - 0.05, x1 + 0.05, y + (y === h ? -0.01 : 0), z1 + 0.05, c); };
  cara(-24, 1, -14, 5, (f, z) => (f || z < -13.4 || z > -8.6) && !(z > -8.6 && z < -5.4 && f % 2 === 0)); cara(-30, -1, -14, 5, (f, z) => f || z < -13.6 || z > -8.8); cara(24, -1, -14, 5, (f, z) => (f || z < -0.6 || z > 4) && !(z > -1.6 && z < 1.2 && f % 2 === 0)); cara(30, 1, -14, 5, (f, z) => f || z < -0.6 || z > 4);
  bandas(-30, -14, -24, 5, 0xb5654a); bandas(24, -14, 30, 5, 0xf0e2c4);
  for (const [x, s, n, l] of [[-24, 1, -7.6, -0.6], [24, -1, -0.6, -7.6]]) for (const [y, z] of [[2.5, l], [5, n], [7.5, l]]) { F.box(Math.min(x, x + 0.08 * s), y, z, Math.max(x, x + 0.08 * s), y + 2.05, z + 1.1, pick([0x7a3b2a, 0x2f5f8c, 0x3f7a52])); b.glow.box(Math.min(x, x + 0.16 * s), y + 2.12, z + 0.45, Math.max(x, x + 0.16 * s), y + 2.24, z + 0.65, 0xffe2a0); }
  // Barandas inclinadas de las escaleras de los blocks
  const barra = (x, y0, z0, y1, z1, g = 0.07, c = 0xb8402e) => { const m = new T.Mesh(new T.BoxGeometry(g, g, Math.hypot(y1 - y0, z1 - z0)), new T.MeshStandardMaterial({ color: c })); m.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2); m.rotation.x = -Math.atan2(y1 - y0, z1 - z0); scene.add(m); };
  for (const [f, s, za, d] of [[-24, 1, -6, 1], [24, -1, -1, -1]]) for (const [a, y, k] of [[4.05, 0, 1], [4.05, 5, 1], [2, 2.5, -1], [2, 7.5, -1]]) { const x = f + a * s, z0 = za + (k > 0 ? 0 : 5 * d), z1 = z0 + 5 * d * k; for (const h of [0.85, 1.3]) barra(x, y + h, z0, y + 2.5 + h, z1); for (let i = 0; i <= 5; i++) { const z = z0 + (z1 - z0) * i / 5, h = y + i * 0.5; F.box(x - 0.03, h - 0.1, z - 0.03, x + 0.03, h + 1.3, z + 0.03, 0xb8402e); } }
  for (const [x, z] of [[-29, -12.6], [-25.2, 1], [25, -12.7], [29.2, 4]]) { const y = 10; F.box(x - 0.03, y, z - 0.03, x + 0.03, y + 3, z + 0.03, 0x33383b); for (let i = 0; i < 4; i++) F.box(x - 0.7 + i * 0.1, y + 2.2 + i * 0.2, z - 0.015, x + 0.7 - i * 0.1, y + 2.24 + i * 0.2, z + 0.015, 0x33383b); }
  for (const [x, z] of [[-27, -12.2], [27, -4.2]]) cyl(1.02, 1.02, 0.16, x, 12.15, z, 0x5f6f76, 16);

  // Murales
  lienzo(5.7, 9.6, -27, 5, 5.08, 0, (g, w, h) => { // picaflor y copihues
    g.fillStyle = '#1d6f78'; g.fillRect(0, 0, w, h); rayos(g, 3.4, 3.2, 12, 12, '#26838a'); disc(g, '#f3b53a', 3.5, 3, 1.75); disc(g, '#f8cf6a', 3.5, 3, 1.35); cordi(g, w, 6.2, 3.4, '#174f63', 7, 1); cordi(g, w, 7.3, 2.4, '#e07a4b', 6, 2.4);
    g.strokeStyle = '#4f8f4a'; g.lineWidth = 0.13; g.beginPath(); g.moveTo(-0.1, 1.2); g.bezierCurveTo(1.6, 0.4, 1, 3.2, 1.2, 4.6); g.bezierCurveTo(1.4, 6.4, 3.4, 5.6, 4.6, 6.9); g.stroke(); for (const [x, y, l, a, c] of [[0.8, 1.1, 1.3, -0.7, '#5fa656'], [1.1, 2.6, 1.3, 2.7, '#3f8a4c'], [1.2, 4.2, 1.4, 2.4, '#5fa656'], [2.4, 5.7, 1.4, -0.9, '#5fa656'], [3.9, 6.2, 1.3, -0.5, '#3f8a4c']]) hoja(g, x, y, l, a, c);
    copihue(g, 1.25, 4.7, 0.95, 0.12); copihue(g, 2.9, 5.9, 0.85, -0.12); copihue(g, 4.7, 7, 0.8, 0.05);
    g.save(); g.translate(3.3, 3.1); g.rotate(0.35); poly(g, '#0f4f4a', [[0.5, 0.4], [2, 1.5], [1.35, 1.65], [0.2, 0.7]]); for (let i = 0; i < 6; i++) hoja(g, 0.25, 0, 1.95 - i * 0.1, -2 + i * 0.24, i % 2 ? '#7fd0b0' : '#2fa08a'); disc(g, '#1f8a6a', 0.1, 0.25, 0.85, 0.42, 0.5); disc(g, '#e9f3df', -0.12, 0.45, 0.5, 0.24, 0.6); disc(g, '#1f8a6a', -0.75, -0.28, 0.36); disc(g, '#e0442e', -0.8, -0.42, 0.3, 0.2); disc(g, '#132a2c', -0.85, -0.26, 0.07); g.strokeStyle = '#132a2c'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(-1.05, -0.2); g.quadraticCurveTo(-1.5, 0.1, -1.95, 0.62); g.stroke(); g.restore();
  }, { px: 1024 });
  lienzo(5.7, 9.6, 27, 5, 5.08, 0, (g, w, h) => { // quiltro que duerme bajo la cordillera
    g.fillStyle = '#e9824a'; g.fillRect(0, 0, w, h); rayos(g, 2.4, 3.1, 14, 12, '#f0a052'); disc(g, '#f9d777', 2.4, 3, 1.3); cordi(g, w, 2.9, 4.4, '#4a5f94', 6, 0.4); const p = i => [i * w / 6, 2.9 + (i % 2 ? 0 : 2.42) + Math.sin(i * 2.7 + 0.4) * 0.7]; for (const i of [1, 3, 5]) { const [x, y] = p(i); poly(g, '#fbf4e6', [[x, y], [x - 0.46, y + 1.2], [x - 0.18, y + 0.95], [x, y + 1.35], [x + 0.2, y + 0.9], [x + 0.46, y + 1.15]]); }
    g.fillStyle = '#23405f'; g.fillRect(0, 6.9, w, 3); for (let i = 0; i < 9; i++) disc(g, ['#f3b53a', '#dc3a4b', '#7dbb9a'][i % 3], 0.35 + i * 0.63, 9.25, 0.2);
    disc(g, '#8a5a35', 3, 7.6, 2.05, 1.15); disc(g, '#a06d42', 3.9, 7.4, 1.15, 0.95); g.strokeStyle = '#8a5a35'; g.lineWidth = 0.42; g.beginPath(); g.moveTo(4.8, 7.8); g.quadraticCurveTo(5, 8.75, 3.4, 8.6); g.stroke(); disc(g, '#a06d42', 1.75, 7.9, 0.9, 0.7, 0.2); disc(g, '#f1dcb8', 1.25, 8.2, 0.6, 0.36, 0.15); disc(g, '#23201e', 0.8, 8.05, 0.16, 0.12); poly(g, '#5f3b22', [[1.7, 7.35], [2.6, 7.2], [2.75, 8.2], [2.2, 8.1]]); g.strokeStyle = '#23201e'; g.lineWidth = 0.07; g.beginPath(); g.arc(1.45, 7.75, 0.2, 0.2, 2.9); g.stroke(); poly(g, '#dc3a4b', [[2.3, 8.25], [2.9, 7.6], [3.2, 8.3], [2.6, 8.75]]);
    g.fillStyle = '#fbf4e6'; g.font = '800 0.8px Saira, sans-serif'; g.fillText('z', 0.9, 6.7); g.font = '800 1.1px Saira, sans-serif'; g.fillText('z', 1.4, 6); 
  }, { px: 1024 });
  const muro = (g, w, h) => { g.fillStyle = '#2b6f8f'; g.fillRect(0, 0, w, h); cordi(g, w, 0.35, 2.2, '#f4ecd8', 9, 1); cordi(g, w, 0.85, 2.2, '#7a8fc0', 9, 1); cordi(g, w, 1.5, 1.7, '#e07a4b', 7, 3); g.font = `800 ${h * 0.4}px Saira, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 0.2; g.strokeStyle = '#1b2f3a'; g.strokeText('PUENTE ALTO', w / 2, h * 0.62, w * 0.92); g.fillStyle = '#f8cf4a'; g.fillText('PUENTE ALTO', w / 2, h * 0.62, w * 0.92); };
  lienzo(6, 3, -5, 1.5, 14.43, 0, muro, { px: 1024 }); lienzo(6, 3, -5, 1.5, 13.97, Math.PI, (g, w, h) => { g.fillStyle = '#7a2f4a'; g.fillRect(0, 0, w, h); rayos(g, 3, 3.4, 16, 9, '#94405a'); for (let i = 0; i < 5; i++) { hoja(g, 0.7 + i * 1.15, 0.5, 0.9, 2.2, '#5fa656'); copihue(g, 0.7 + i * 1.15, 0.5 + (i % 2) * 0.35, 0.9, (i - 2) * 0.06); } });
  lienzo(6, 2.7, 12.97, 1.35, 23, -Math.PI / 2, (g, w, h) => { g.fillStyle = '#f0b62e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const x = i * 0.78, y = j * 0.7, c = ['#c8402b', '#1f7f8c', '#f4ecd8', '#2c5fa3'][(i * 3 + j) % 4]; (i + j) % 2 ? poly(g, c, [[x, y], [x + 0.78, y], [x, y + 0.7]]) : disc(g, c, x + 0.39, y + 0.35, 0.3); } }); lienzo(6, 2.7, 13.43, 1.35, 23, Math.PI / 2, muro);
  for (const [x, ry] of [[-8.02, -Math.PI / 2], [8.02, Math.PI / 2]]) lienzo(5.4, 1.2, x, 3.55, -28.7, ry, (g, w, h) => { g.fillStyle = '#1f5f6b'; g.fillRect(0, 0, w, h); cordi(g, w, 0.15, 1.05, '#f4ecd8', 11, 2); });

  // Feria: verdura en cajones, faldones rayados y toldos a dos aguas
  const FRUTA = [0xd8321f, 0xf08a24, 0x4f8f34, 0xf2c62e, 0x8fb83a, 0x7a2f55, 0xb5452a, 0xe7dcb0], frutas = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 0.6 }), 1600), M = new T.Matrix4(), Q = new T.Quaternion(), K = new T.Color(); let fi = 0;
  const fruta = (x, y, z, r, c) => { if (fi < 1600) { frutas.setMatrixAt(fi, M.compose(V(x, y, z), Q, V(r, r, r))); frutas.setColorAt(fi++, K.set(c).multiplyScalar(0.85 + rnd() * 0.3)); } };
  BARRIO.puestos.forEach(([x, z, c], n) => {
    for (const X of [x - 0.5, x + 2.44]) for (const Z of [z - 0.28, z + 3.22]) F.box(X, 0, Z, X + 0.06, 2.95, Z + 0.06, 0x8f9698);
    for (let i = 0; i < 8; i++) { const a = z - 0.35 + i * 3.7 / 8, k = i % 2 ? 0xf6efdf : c; F.gable(x - 0.6, a, x + 2.6, a + 3.7 / 8, 3, 0.03, k); for (const X of [x - 0.63, x + 2.6]) F.box(X, 2.62, a, X + 0.03, 3, a + 3.7 / 8, k); } F.box(x - 0.6, 3.01, z - 0.35, x + 2.6, 3.06, z + 3.35, c);
    for (let i = 0; i < 4; i++) { const a = z - 0.35 + i * 0.925; F.box(x - 0.61, 3.02, a, x + 2.61, 3.075, a + 0.46, 0xf6efdf); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const X = x + 0.06 + j * 0.97, Z = z + 0.08 + i * 0.73, f = FRUTA[(n * 3 + i + j * 5) % 8], g = 0.68; b.wood.box(X, 0.95, Z, X + 0.9, 1.06, Z + g, 0xb98a55); for (const [p, q, r, s] of [[X, Z, X + 0.9, Z + 0.04], [X, Z + g - 0.04, X + 0.9, Z + g], [X, Z, X + 0.04, Z + g], [X + 0.86, Z, X + 0.9, Z + g]]) b.wood.box(p, 0.95, q, r, 1.15, s, 0xcfa46c); for (let k = 0; k < 11; k++) fruta(X + 0.14 + (k % 4) * 0.2, 1.13 + (k > 7 ? 0.1 : 0), Z + 0.13 + Math.floor(k / 4) * 0.2, 0.115, f); }
    F.box(x - 0.03, 0.42, z - 0.03, x + 2.03, 0.9, z + 3.03, [0x3f9a5c, 0xf0b62e, 0xf4ecd8, 0x2f78b8, 0xd8432f][n % 5]); F.box(x + 0.9, 1.05, z + 1.3, x + 0.94, 1.75, z + 1.34, 0x5e432c); F.box(x + 0.86, 1.5, z + 1.1, x + 0.9, 1.8, z + 1.6, 0x26292b); if (n % 3 === 0) for (let k = 0; k < 7; k++) fruta(x + (n < 5 ? -0.55 : 2.5) + rnd() * 0.3 - 0.15, 0.24, z + 0.3 + k * 0.4, 0.26, 0x3f7a34);
  });
  frutas.count = fi; frutas.receiveShadow = true; frutas.frustumCulled = false; scene.add(frutas);
  letrero('FERIA LIBRE', 4.6, 0.8, 12, 3.9, -12.1, 0, '#c8402b', '#fff3d6'); letrero('FERIA LIBRE', 4.6, 0.8, 12, 3.9, -12.16, Math.PI, '#c8402b', '#fff3d6'); for (const x of [9.6, 14.3]) F.box(x, 0, -12.18, x + 0.1, 4.3, -12.08, 0x46525a);

  // Glorieta, quiosco, juegos y bancos de la plaza
  const techo = cyl(0.3, 4.6, 1.7, -2.5, 4.95, -0.5, 0xb8402e, 8); techo.rotation.y = Math.PI / 8; cyl(0.32, 0.4, 0.5, -2.5, 6, -0.5, 0xf0b62e, 8); cyl(0.02, 0.1, 0.8, -2.5, 6.6, -0.5, 0xf0b62e, 6); for (let i = 0; i < 9; i++) for (const z of [-3.45, 2.4]) F.box(-5.45 + i * 0.68, 3.62, z, -5.05 + i * 0.68, 3.9, z + 0.06, 0xf0e2c4);
  F.box(-0.3, 2.6, -11.8, 3.3, 2.75, -8.5, 0xf0b62e); F.box(0.3, 1.05, -9.02, 2.7, 2.2, -8.96, 0x1b2a32); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) F.box(0.36 + i * 0.39, 1.12 + j * 0.52, -8.96, 0.68 + i * 0.39, 1.56 + j * 0.52, -8.93, pick([0xc8402b, 0xf4ecd8, 0x2f78b8, 0xf0b62e, 0x7dbb9a])); F.box(0.2, 0.9, -9, 2.8, 1, -8.6, 0xb07a45); letrero('QUIOSCO', 2.6, 0.5, 1.5, 2.42, -8.9, 0, '#f4ecd8', '#b8402e'); letrero('DIARIOS · BEBIDAS', 2.6, 0.5, 1.5, 1.9, -11.44, Math.PI, '#f4ecd8', '#2d6a55');
  for (const z of [6, 7.94]) { F.box(-16, 1.5, z, -15.94, 3.1, z + 0.06, 0xf0b62e); F.box(-14.06, 1.5, z, -14, 3.1, z + 0.06, 0xf0b62e); } b.metal.gable(-16.2, 5.8, -13.8, 8.2, 3.1, 0.7, 0xc8402b);
  { const m = new T.Mesh(new T.BoxGeometry(2.7, 0.08, 0.9), new T.MeshStandardMaterial({ color: 0xf0b62e, roughness: 0.4 })); m.position.set(-12.85, 0.78, 7); m.rotation.z = -0.58; m.castShadow = true; scene.add(m); }
  for (const x of [-12.6, -8.6]) for (const s of [-1, 1]) { const m = cyl(0.05, 0.05, 2.7, x, 1.25, 9 + s * 0.45, 0xc8402b, 6); m.rotation.x = -s * 0.34; } F.box(-12.7, 2.48, 8.95, -8.5, 2.58, 9.05, 0xc8402b);
  for (const [i, x] of [-11.7, -10.6, -9.5].entries()) { const g = new T.Group(), q = lote(); q.box(-0.25, -1.85, -0.12, 0.25, -1.8, 0.12, 0x26292b); for (const s of [-0.23, 0.21]) q.box(s, -1.8, -0.01, s + 0.02, 0, 0.01, 0x8f9698); g.add(q.mesh(mate)); g.position.set(x, 2.5, 9); scene.add(g); moving.push(t => (g.rotation.x = Math.sin(t * 1.7 + i * 1.9) * (i === 1 ? 0.35 : 0.12))); }
  for (const [x0, z0, x1, z1] of [[-15.9, -8.9, -11.1, -6.7], [-3.9, 6.1, 0.9, 7.9]]) { F.box(x0, 0.3, z0, x1, 0.53, z1, 0x5f8a3c); for (let i = 0; i < 90; i++) fruta(x0 + 0.15 + rnd() * (x1 - x0 - 0.3), 0.58 + rnd() * 0.12, z0 + 0.15 + rnd() * (z1 - z0 - 0.3), 0.05 + rnd() * 0.05, pick([0x4f7a34, 0x4f7a34, 0xe58a8f, 0xf0b62e, 0xf4ecd8, 0xc8402b])); } frutas.count = fi;
  for (const [x, z, a] of [[-8, 3.4, 0], [3.2, 4.8, 0], [-8.6, -10.8, 0], [1.6, -6.8, 0]]) { for (const y of [0.42, 0.7, 0.9]) b.wood.box(x - 0.9, y, y > 0.5 ? z - 0.25 : z - 0.2, x + 0.9, y + 0.08, y > 0.5 ? z - 0.19 : z + 0.25, 0xb07a45); for (const q of [-0.8, 0.72]) F.box(x + q, 0, z - 0.25, x + q + 0.08, 0.95, z + 0.2, 0x26292b); }

  // Árboles: ciruelos en flor, y verdes de vereda
  const hojas = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), 2600); let hi = 0;
  const copa = (x, y, z, s, c, n = 12) => { for (let i = 0; i < n && hi < 2600; i++) { const a = i * 2.4, r = i ? 0.45 + 0.75 * Math.sqrt(i / n) : 0, q = s * (0.62 + rnd() * 0.36); Q.setFromEuler(new T.Euler(rnd() * 3, rnd() * 3, 0)); hojas.setMatrixAt(hi, M.compose(V(x + Math.cos(a) * r * s, y + (1 - r) * s * 0.7 + rnd() * s * 0.5, z + Math.sin(a) * r * s), Q, V(q, q * 0.8, q))); hojas.setColorAt(hi++, K.set(c).multiplyScalar(0.78 + rnd() * 0.36)); } Q.identity(); };
  for (const [x, z, c] of BARRIO.arboles) { for (const [dx, dz] of [[0.6, 0.2], [-0.5, 0.4], [0.1, -0.6]]) { const m = cyl(0.07, 0.13, 1.5, x + dx * 0.6, 3.5, z + dz * 0.6, 0x6d4f38, 6); m.rotation.set(dz * 0.7, 0, -dx * 0.7); } copa(x, 4.1, z, 1.35, c); F.box(x - 0.6, 0, z - 0.6, x + 0.6, 0.07, z + 0.6, 0x6d5138); if (c > 0xf00000) for (let i = 0; i < 16; i++) { const a = rnd() * 6.3, r = 0.5 + rnd() * 1.8, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; F.box(X, 0.05, Z, X + 0.12, 0.075, Z + 0.1, 0xf6cdd6); } }

  // Micro, autos, paradero y carro de sopaipillas
  F.box(-10.03, 0.55, -20.03, 1.03, 1.15, -17.37, 0xc8402b); F.box(-10.03, 2.78, -20.03, 1.03, 2.95, -17.37, 0xc8402b); for (let x = -9.6; x < 0.2; x += 1.62) for (const z of [-20.04, -17.44]) { const p = (Math.abs(x + 8) < 0.4 || Math.abs(x + 3.1) < 0.5) && z > -18; F.box(x, p ? 0.5 : 1.3, z, x + 1.4, 2.6, z + 0.08, 0x23343f); if (p) for (const q of [0, 0.68, 1.36]) F.box(x + q, 0.5, z + 0.05, x + q + 0.05, 2.62, z + 0.1, 0xd9d6cc); }
  for (const x of [-10.05, 0.97]) F.box(x, 1.3, -19.8, x + 0.08, 2.6, -17.6, 0x23343f); for (const x of [-8.2, -1.6]) for (const z of [-20.02, -17.7]) { const m = cyl(0.48, 0.48, 0.32, x, 0.48, z + 0.16, 0x17181a, 16); m.rotation.x = Math.PI / 2; const q = cyl(0.22, 0.22, 0.36, x, 0.48, z + 0.16, 0xa9aeb0, 10); q.rotation.x = Math.PI / 2; } F.box(-9.8, 0.2, -19.8, 0.8, 0.5, -17.6, 0x1b1d1f); for (const z of [-19.7, -18]) b.glow.box(1, 0.75, z, 1.06, 0.98, z + 0.3, 0xfff0c8); letrero('PUENTE ALTO · PLAZA', 2, 0.32, 1.06, 2.45, -18.7, Math.PI / 2, '#16211f', '#ffb52e', { mat: { emissive: 0x331f00 } });
  for (const [x, z, c, tx] of BARRIO.autos) { for (const X of [x - 1.35, x + 1.35]) for (const Z of [z - 0.85, z + 0.85]) { const m = cyl(0.34, 0.34, 0.22, X, 0.34, Z, 0x17181a, 14); m.rotation.x = Math.PI / 2; } for (const s of [-1, 1]) { const Z = z + s * 0.8; F.box(x - 0.98, 1, Math.min(Z, Z + 0.02 * s), x + 0.05, 1.42, Math.max(Z, Z + 0.02 * s), 0x2b3f4a); F.box(x + 0.15, 1, Math.min(Z, Z + 0.02 * s), x + 1.15, 1.42, Math.max(Z, Z + 0.02 * s), 0x2b3f4a); } F.box(x - 1.12, 1, z - 0.7, x - 1.09, 1.42, z + 0.7, 0x2b3f4a); F.box(x + 1.29, 1, z - 0.7, x + 1.32, 1.42, z + 0.7, 0x2b3f4a); for (const s of [-0.75, 0.45]) { b.glow.box(x - 2.13, 0.62, z + s, x - 2.09, 0.8, z + s + 0.3, 0xfff0cf); F.box(x + 2.09, 0.62, z + s, x + 2.13, 0.8, z + s + 0.3, 0xb8281f); } if (tx) { F.box(x - 0.2, 1.5, z - 0.6, x + 0.2, 1.78, z + 0.6, 0xf0b62e); for (const s of [-1, 1]) letrero('COLECTIVO', 1.1, 0.24, x + 0.21 * s, 1.64, z, s * Math.PI / 2, '#f0b62e', '#1d2023'); } }
  for (const x of [-12.1, -7]) F.box(x, 0, -13.9, x + 0.1, 2.5, -13.8, 0x46525a); letrero('PARADERO', 2.4, 0.42, -9.5, 2.85, -13.95, Math.PI, '#1f5f6b', '#fff3d6'); letrero('PARADERO', 2.4, 0.42, -9.5, 2.85, -13.9, 0, '#1f5f6b', '#fff3d6'); 
  F.box(2.3, 1.1, 14.3, 4.5, 1.18, 15.7, 0xd9d6cc); F.box(2.7, 1.18, 14.6, 3.6, 1.36, 15.3, 0x33383b); for (let i = 0; i < 12; i++) F.box(2.75 + (i % 4) * 0.2, 1.36, 14.65 + Math.floor(i / 4) * 0.2, 2.91 + (i % 4) * 0.2, 1.4, 14.81 + Math.floor(i / 4) * 0.2, 0xe09a35); F.box(3.95, 1.18, 14.9, 4.0, 3, 14.95, 0x8f9698); for (let i = 0; i < 8; i++) { const m = new T.Mesh(new T.ConeGeometry(1.9, 0.6, 2, 1, true, i * Math.PI / 4, Math.PI / 4), new T.MeshStandardMaterial({ color: i % 2 ? 0xf6efdf : 0xc8402b, side: T.DoubleSide })); m.position.set(3.97, 3.05, 14.92); m.castShadow = true; scene.add(m); }
  letrero('SOPAIPILLAS', 1.9, 0.6, 3.4, 0.62, 15.63, 0, '#f0b62e', '#7a2417'); for (const x of [2.8, 4]) { const m = cyl(0.3, 0.3, 0.1, x, 0.3, 15.68, 0x17181a, 14); m.rotation.x = Math.PI / 2; } F.box(-9.1, 1.3, 25.3, -6.9, 1.4, 26.7, 0x2f5f3f);
  // Almacén: toldo, letreros, cajas y repisas llenas
  letrero('ALMACÉN DOÑA ROSA', 5.6, 0.85, 17.66, 3.48, 13.5, -Math.PI / 2, '#e0532f', '#fff3d6', { px: 1024 }); letrero('PAN AMASADO', 2, 0.7, 23.1, 1.7, 8.97, Math.PI, '#f4ecd8', '#b8402e'); letrero('HAY HIELO', 1.3, 0.6, 17.97, 1.7, 10.2, -Math.PI / 2, '#2c5fa3', '#fff3d6');
  for (let i = 0; i < 9; i++) F.box(16.7, 2.55, 10.4 + i * 0.69, 18, 2.63, 11.09 + i * 0.69, i % 2 ? 0xf6efdf : 0x3f9a5c); for (let y = 0; y < 3; y++) for (let i = 0; i < 9; i++) for (const X of [21.94, 22.6]) F.box(X, 0.15 + y * 0.6, 12.1 + i * 0.32, X + 0.06, 0.55 + y * 0.6, 12.36 + i * 0.32, pick([0xc8402b, 0xf0b62e, 0x2f78b8, 0xf4ecd8, 0x3f9a5c])); b.glow.box(22, 2.6, 13.2, 24.5, 2.68, 13.5, 0xfff0cf); for (const [y, z] of [[0, 9.9], [0.45, 9.9], [0, 17.2]]) F.box(17.2, y, z - 0.35, 17.75, y + 0.4, z + 0.35, 0xc8402b);

  // Quiltros durmiendo la siesta
  const perro = (x, y, z, r, c, s = 1) => {
    const G = new T.Group(), A = new T.Color(c), osc = A.clone().multiplyScalar(0.55).getHex(), cl = A.clone().lerp(new T.Color(0xfff0d8), 0.6).getHex(), e = (rx, ry, rz, X, Y, Z, k, a = 0, o = G) => { const m = new T.Mesh(new T.IcosahedronGeometry(1, rx > 0.15 && ry > 0.1 ? 2 : 1), new T.MeshStandardMaterial({ color: k })); m.scale.set(rx, ry, rz); m.position.set(X, Y, Z); m.rotation.y = a; m.castShadow = true; o.add(m); return m; };
    const lomo = new T.Group(); G.add(lomo); e(0.46, 0.2, 0.25, 0, 0.19, 0, c, 0, lomo); e(0.25, 0.2, 0.24, -0.3, 0.19, 0.05, c, 0, lomo); e(0.22, 0.05, 0.1, 0.05, 0.35, 0, osc, 0, lomo); e(0.18, 0.15, 0.15, 0.44, 0.17, 0.2, c, 0.6); e(0.13, 0.08, 0.08, 0.5, 0.12, 0.35, cl, -1.1); e(0.03, 0.03, 0.03, 0.55, 0.14, 0.47, 0x1b1716); for (const [X, Z] of [[0.33, 0.27], [0.55, 0.13]]) e(0.05, 0.09, 0.07, X, 0.26, Z, osc);
    e(0.26, 0.05, 0.06, 0.18, 0.06, 0.36, cl, 0.25); e(0.22, 0.05, 0.06, -0.2, 0.06, 0.33, c, -0.3); e(0.24, 0.04, 0.045, -0.42, 0.05, 0.25, osc, 1.1); G.position.set(x, y, z); G.rotation.y = r; G.scale.setScalar(s * 1.15); scene.add(G); junta(lomo); junta(G); moving.push(t => (lomo.scale.y = 1 + Math.sin(t * 1.8 + x) * 0.045));
  };
  perro(-6.4, 0.05, -13.2, 0.3, 0xb5824c); perro(2.2, 0.05, 1.7, 2.2, 0x3a322c); perro(16.9, 0.02, 14.4, 1.4, 0xd9b27c); perro(5.2, 0.02, 19.6, -0.6, 0x8a5a35, 1.05); perro(-10.6, 5, -30.9, 0.8, 0xc9b79a); perro(-11, 0.06, 21, -1.3, 0x4a4540);

  // Postes, cables enredados y luces
  const hilos = [], cable = (a, z, sag, n = 1) => { for (let k = 0; k < n; k++) { let l = null; for (let i = 0; i <= 14; i++) { const u = i / 14, p = a.clone().lerp(z, u); p.y -= Math.sin(u * Math.PI) * (sag + k * 0.22) + k * 0.16; p.z += k * 0.07; if (l) hilos.push(l, p); l = p; } } };
  const poste = (x, z, h = 8.2) => { cyl(0.11, 0.17, h, x, h / 2, z, 0x9d978a, 8); b.wood.box(x - 0.9, h - 0.75, z - 0.05, x + 0.9, h - 0.62, z + 0.05, 0x5e432c); b.wood.box(x - 0.6, h - 1.45, z - 0.05, x + 0.6, h - 1.34, z + 0.05, 0x5e432c); for (const d of [-0.8, 0.75]) F.box(x + d, h - 0.62, z - 0.04, x + d + 0.07, h - 0.45, z + 0.04, 0xd9d6cc); const m = new T.Mesh(new T.TorusGeometry(0.28, 0.035, 5, 14), new T.MeshStandardMaterial({ color: 0x26292b })); m.position.set(x + 0.2, h - 2, z + 0.14); scene.add(m); };
  const linea = [-90, -66, -42, -18.4, 7.2, 19.6, 42, 66, 90]; linea.forEach((x, i) => { poste(x, -13.2); if (i) for (const [d, y] of [[-0.8, 7.75], [0.8, 7.75], [0, 6.85]]) cable(V(linea[i - 1] + d, y, -13.2), V(x + d, y, -13.2), 0.55 + rnd() * 0.3, d ? 1 : 3); });
  poste(-11.4, 12.7); poste(17, 21.5); poste(6.9, 9.6); cable(V(-18.4, 7.4, -13.2), V(-11.4, 7.4, 12.7), 0.8, 3); cable(V(7.2, 7.4, -13.2), V(6.9, 7.4, 9.6), 0.8, 3); cable(V(6.9, 7.4, 9.6), V(-11.4, 7.3, 12.7), 0.7, 3); cable(V(6.9, 7.4, 9.6), V(17, 7.4, 21.5), 0.5, 3); cable(V(17, 7.3, 21.5), V(40, 7, 34), 0.6, 2); cable(V(-11.4, 7.3, 12.7), V(-40, 6.6, 36), 0.8, 2); for (const [x, z, X, Y, Z] of [[-18.4, -13.2, -24, 7.4, -12], [-11.4, 12.7, -24, 6.2, 4], [6.9, 9.6, 24, 7.4, 4.4], [19.6, -13.2, 24, 7.2, -11], [6.9, 9.6, 18, 2.9, 10]]) cable(V(x, 7, z), V(X, Y, Z), 0.6, 2);
  scene.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(hilos), new T.LineBasicMaterial({ color: 0x221f1e })));
  for (const [x, z] of [[-7.4, -5.4], [2, 3.9], [-19.4, 12], [-1, 17], [15, 17]]) lamp(x, 0, z, 0xffdf9e, 3.8);

  // Volantines sobre la cancha y polvo dorado
  for (const [i, c, d] of [[0, 0xc8402b, 0xf4ecd8], [1, 0x2c5fa3, 0xf0b62e], [2, 0x3f9a5c, 0xf4ecd8]]) { const m = new T.Mesh(new T.PlaneGeometry(1.7, 1.7), new T.MeshBasicMaterial({ side: T.DoubleSide, map: T0(64, (g, s) => { const h = k => '#' + k.toString(16).padStart(6, '0'); g.fillStyle = h(c); g.fillRect(0, 0, s, s); poly(g, h(d), [[0, 0], [s, 0], [0, s]]); }) })); scene.add(m); moving.push(t => { m.position.set(-14 + i * 15 + Math.sin(t * 0.5 + i * 2) * 3, 24 + i * 4 + Math.sin(t * 0.9 + i) * 1.6, -44 - i * 8); m.rotation.set(-0.3, 0, 0.785 + Math.sin(t * 1.3 + i) * 0.35); }); }
  const polvo = motes(150, 0.07, 0xffe2b0, 0.5, rnd); scene.add(polvo); moving.push(t => (polvo.position.x = Math.sin(t * 0.07) * 5));

  // El resto de la comuna: panderetas, casas pareadas, blocks y álamos
  for (const s of [-1, 1]) for (let z = -13.5; z < 31; z += 2) { const x = s * 32.2, y = z > 5 && z < 13 ? 2.1 : 2.3; S.box(x - 0.08, 0, z, x + 0.08, y, z + 1.86, 0xb9b3a5); F.box(x - 0.13, 0, z - 0.14, x + 0.13, y + 0.1, z + 0.02, 0xa39d90); }
  for (let x = -32; x < 32; x += 2) if (x < -8 || x > 7) { S.box(x, 0, -32.28, x + 1.86, 2.1, -32.12, 0xb9b3a5); F.box(x - 0.14, 0, -32.33, x + 0.02, 2.2, -32.07, 0xa39d90); }
  for (const s of [-1, 1]) { for (let z = -21.4; z < -14.4; z += 1.75) for (let i = 0; i < 4; i++) { const x = s * 32.3, a = z + i * 0.4; F.box(x - 0.24, 0, a, x + 0.24, 0.3, a + 0.4, i % 2 ? 0xf4ecd8 : 0xe0633a); F.box(x - 0.12, 0.3, a, x + 0.12, 0.95, a + 0.4, i % 2 ? 0xf4ecd8 : 0xe0633a); } letrero('CALLE CERRADA · FERIA', 3.4, 0.7, s * 32.1, 1.55, -17.9, -s * Math.PI / 2, '#f0b62e', '#1d2023'); for (const z of [-19.4, -16.5]) F.box(s * 32.2 - 0.04, 0, z, s * 32.2 + 0.04, 1.9, z + 0.08, 0x46525a); for (let z = -32; z < -22; z += 2) S.box(s * 32.2 - 0.08, 0, z, s * 32.2 + 0.08, 2.2, z + 2, 0xb9b3a5); }
  const casa = (x, z, w, d, h, e, y = 0) => { const c = pick(CASAS), k = pick([0x8f4a35, 0x6c6a68, 0xa4583a]); S.box(x - w / 2, y - 1, z - d / 2, x + w / 2, y + h, z + d / 2, c); F.gable(x - w / 2 - 0.25, z - d / 2 - 0.35, x + w / 2 + 0.25, z + d / 2 + 0.35, y + h, 1.1, k); for (let f = 0; f < Math.floor(h / 2.5); f++) for (const o of [-0.25, 0.25]) { const lit = rnd() < 0.2, q = lit ? 'glow' : 'flat', v = lit ? 0xffd58a : 0x35505c, a = f * 2.5 + 0.9 + y; if (e[0]) { const X = x + e[0] * w / 2, Z = z + o * d; F.box(X - 0.05, a - 0.08, Z - 0.68, X + 0.05, a + 1.18, Z + 0.68, 0xf4ecd8); b[q].box(X - 0.08, a, Z - 0.58, X + 0.08, a + 1.1, Z + 0.58, v); } else { const Z = z + e[1] * d / 2, X = x + o * w; F.box(X - 0.68, a - 0.08, Z - 0.05, X + 0.68, a + 1.18, Z + 0.05, 0xf4ecd8); b[q].box(X - 0.58, a, Z - 0.08, X + 0.58, a + 1.1, Z + 0.08, v); } } };
  for (const s of [-1, 1]) for (let z = -8; z < 34; z += 6) casa(s * 38.5, z, 6, 5.6, 5, [-s, 0]); for (let x = -33; x < 36; x += 6) { casa(x, 38, 5.6, 6, 5, [0, -1]); for (let q = -2.8; q < 2.8; q += 0.35) F.box(x + q, 0, 32.4, x + q + 0.05, 1.7, 32.45, 0x26292b); F.box(x - 3, 1.5, 32.38, x + 3, 1.56, 32.47, 0x26292b); }
  const monob = (x, z, w, d, h, c) => { S.box(x - w / 2, -1, z - d / 2, x + w / 2, h, z + d / 2, c); bandas(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0xf0e2c4, h); const s = z < 0 ? 1 : -1; for (let y = 0; y < h; y += 2.5) for (let q = -w / 2 + 0.9; q < w / 2 - 1; q += 2.4) { const lit = rnd() < 0.18, Z = z + s * d / 2; b[lit ? 'glow' : 'flat'].box(x + q, y + 0.9, Z - 0.07, x + q + 1.3, y + 2, Z + 0.07, lit ? 0xffd58a : 0x35505c); } };
  for (const [x, z, w, c] of [[-62, -58, 24, 0xe3b27c], [-30, -62, 20, 0xb9695a], [40, -60, 24, 0xc9b48f], [72, -56, 20, 0xd98f6c], [-64, -4, 18, 0xa9b9a4], [64, 2, 18, 0xe3b27c], [-60, 40, 20, 0xd98f6c], [62, 46, 20, 0xa9b9a4]]) monob(x, z, w, 8, 10, c);
  for (let i = 0; i < 520; i++) { const a = rnd() * 6.283, r = 52 + rnd() * 150, x = Math.round(Math.cos(a) * r / 7) * 7, z = Math.round(Math.sin(a) * r / 8) * 8 + 1.5; if ((Math.abs(x) < 46 && z > -44 && z < 46) || (z < -10 && z > -46) || (Math.abs(x) > 45 && Math.abs(x) < 80 && (Math.abs(z) < 12 || Math.abs(z) > 34 && Math.abs(z) < 68))) continue; casa(x, z, 5.6, 5.6, 2.6 + (rnd() < 0.5 ? 2.5 : 0), Math.abs(x) > Math.abs(z) ? [-Math.sign(x), 0] : [0, -Math.sign(z)]); }
  for (let i = 0; i < 70; i++) { const a = rnd() * 6.283, r = 48 + rnd() * 110, x = Math.cos(a) * r, z = Math.sin(a) * r; if ((Math.abs(x) < 43 && z > -42 && z < 43) || (z < -11 && z > -43)) continue; if (rnd() < 0.45) { cyl(0.15, 0.2, 3, x, 1.4, z, 0x6d4f38, 5); for (let k = 0; k < 4; k++) copa(x, 2.4 + k * 1.7, z, 0.95 - k * 0.14, 0x7d8f45, 3); } else { cyl(0.2, 0.28, 4, x, 2, z, 0x6d4f38, 5); copa(x, 4, z, 1.7, pick([0x5d8c48, 0x6f9a4a, 0x7fa650, 0xf2b3c4]), 8); } }
  hojas.count = hi; hojas.castShadow = true; hojas.receiveShadow = true; hojas.frustumCulled = false; scene.add(hojas); junta(scene);
}
