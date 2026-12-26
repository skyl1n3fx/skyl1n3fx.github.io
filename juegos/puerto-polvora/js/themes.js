// Lo que rodea a los mapas nuevos: cielo, luz, suelo y decorado de cada lugar. Nada de esto estorba a las balas.
import * as T from 'three';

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
};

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
function land(height, c1, c2, rnd, size = 520, n = 90) {
  const g = new T.PlaneGeometry(size, size, n, n).rotateX(-Math.PI / 2), P = g.attributes.position, cols = [], a = new T.Color(c1), b = new T.Color(c2), c = new T.Color();
  for (let i = 0; i < P.count; i++) { const h = height(P.getX(i), P.getZ(i)); P.setY(i, h); c.copy(a).lerp(b, Math.min(1, Math.max(0, h / 34)) * 0.8 + rnd() * 0.2); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); const q = g.toNonIndexed(); q.computeVertexNormals();
  const m = new T.Mesh(q, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; return m;
}
const out = (x, z, r = 36) => Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - r);
const wave = (x, z) => 0.5 + 0.28 * Math.sin(x * 0.045 + z * 0.02) + 0.22 * Math.sin(z * 0.06 - x * 0.03);

// Puntos que flotan o caen dentro de la zona de juego: nieve, polvo, niebla baja
function motes(n, size, color, opacity, rnd) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = rnd() * 80 - 40; p[i * 3 + 1] = rnd() * 22; p[i * 3 + 2] = rnd() * 80 - 40; }
  const m = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(p, 3)), new T.PointsMaterial({ size, color, transparent: true, opacity, depthWrite: false })); m.frustumCulled = false; return m;
}

// b: lotes de cajas por material. Devuelve lo que hay que mover en cada fotograma.
export function decorate(id, { scene, b, rnd, pick, uT, water, T0 }) {
  const moving = [], cyl = (r0, r1, h, x, y, z, c, seg = 10) => { const m = new T.Mesh(new T.CylinderGeometry(r0, r1, h, seg), new T.MeshStandardMaterial({ color: c, roughness: 0.85 })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  const lamp = (x, y, z, c = 0xffd28a, h = 3.4) => { b.flat.box(x - 0.06, y, z - 0.06, x + 0.06, y + h, z + 0.06, 0x20282e); b.flat.box(x - 0.26, y + h, z - 0.26, x + 0.26, y + h + 0.1, z + 0.26, 0x20282e); b.glow.box(x - 0.17, y + h - 0.42, z - 0.17, x + 0.17, y + h, z + 0.17, c); };
  const halos = [], halo = (x, y, z, c, s) => halos.push([x, y, z, c, s]);

  if (id === 1) {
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
    const beam = new T.Mesh(new T.ConeGeometry(9, 90, 20, 1, true).translate(0, -45, 0).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe6a8, transparent: true, opacity: 0.075, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); beam.position.set(40, 23.6, -44); scene.add(beam); moving.push(t => (beam.rotation.y = t * 0.35));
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
    for (let i = 0; i < 3; i++) { const o = new T.Sprite(new T.SpriteMaterial({ map: puff, color: 0xf4fbfb, transparent: true, depthWrite: false })); scene.add(o); moving.push(t => { const c = (t + i * 4.3) / 9, k = (c % 1) * 4, q = Math.floor(c) * 2.4 + i * 2; o.visible = k < 1; o.position.set(Math.cos(q) * 48, 0.9 + Math.sin(k * 3.14) * 5, Math.sin(q) * 40 + 8); o.scale.set(2.6, 1 + Math.sin(k * 3.14) * 11, 1); }); }
    for (let i = 0; i < 40; i++) { const x = rnd() * 60 - 30, z = rnd() * 60 - 30; b.wood.box(x, 0.86, z, x + 0.3 + rnd() * 1.6, 0.98, z + 0.25, 0x6b5038); }
  } else {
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
    const m = T0(64, (g, s) => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.8)'); r.addColorStop(0.25, 'rgba(255,255,255,.25)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
    for (const [x, y, z, c, s] of halos) { const o = new T.Sprite(new T.SpriteMaterial({ map: m, color: c, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.75, fog: false })); o.position.set(x, y, z); o.scale.setScalar(s); scene.add(o); }
  }
  return t => { for (const f of moving) f(t); };
}
