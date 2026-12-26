// Luz del escenario: volumen de cielo, faroles y rebote de color; sombra fija del sol; bordes biselados, desgaste, pozas y bruma.
// Al importarlo se instala en todos los MeshStandardMaterial y MeshBasicMaterial: una malla nueva no tiene que hacer nada para recibirlo.
import * as T from 'three';

const V3 = T.Vector3, val = value => ({ value });
// Uniformes compartidos por todos los materiales; los cambia grafica.js al pasar de un mapa a otro
export const U = {
  lzVol: val(null), lzOri: val(new V3()), lzTam: val(new V3(1, 1, 1)), lzSom: val(null), lzSomM: val(new T.Matrix4()), lzSomK: val(0), lzTex: val(1 / 2048),
  lzOjo: val(new T.Vector4()), lzSol: val(new V3(0, 1, 0)), lzTibio: val(new T.Color(1, 1, 1)), lzBaja: val(0), lzRincon: val(new T.Color(0.6, 0.6, 0.7)), lzPoza: val(0), lzCielo: val(new T.Color(0.3, 0.5, 0.6)), lzBorde: val(new T.Color(1, 0.9, 0.75)), lzRuido: val(null), lzClaro: val(1),
};
let nivel = 1; // 1 baja, 2 media, 3 alta
export const setNivel = n => (nivel = n);

const VERT = '\nvec4 lzQ=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nlzQ=instanceMatrix*lzQ;\n#endif\nvLzP=(modelMatrix*lzQ).xyz;\n#ifdef LZ_BORDE\nvLzB=borde;\n#endif\n';
const BRUMA = `
#ifdef USE_FOG
#if LZ<2
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth));
#else
  vec3 lzD=vLzP-cameraPosition;float lzL=length(lzD);lzD/=max(lzL,.001);
  float lzF=smoothstep(fogNear,fogFar,vFogDepth);
  lzF=max(lzF,lzBaja*(1.-exp(-lzL*.03))*exp(-max(vLzP.y,0.)*.16));
  float lzA=max(dot(lzD,lzSol),0.);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*mix(vec3(1.),lzTibio,lzA*lzA*lzA),lzF);
#endif
#endif
`;
const COMUN = 'varying vec3 vLzP;uniform vec3 lzSol,lzTibio;uniform float lzBaja;\n';
const PARS = `${COMUN}
#ifdef LZ_BORDE
varying vec4 vLzB;
#endif
uniform highp sampler3D lzVol;uniform highp sampler2DShadow lzSom;uniform mat4 lzSomM;uniform vec3 lzOri,lzTam,lzRincon,lzCielo,lzBorde;uniform vec4 lzOjo;uniform float lzSomK,lzPoza,lzTex;uniform sampler2D lzRuido;
vec4 lzLuz(vec3 p){vec3 q=(p-lzOri)*lzTam;vec4 c=texture(lzVol,q);c.rgb*=c.rgb*3.;
#if LZ<2
  return c;
#endif
  vec3 e=smoothstep(vec3(0.),vec3(.03,.05,.03),q)*smoothstep(vec3(0.),vec3(.03,.05,.03),1.-q);return mix(vec4(0.,0.,0.,1.),c,e.x*e.y*e.z);}
float lzSolar(vec3 p){vec3 s=(lzSomM*vec4(p,1.)).xyz;if(lzSomK<.5||s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;s.z-=.0005;
#if LZ>2
  float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;vec2 r=vec2(cos(a),sin(a))*lzTex*1.1,t=vec2(-r.y,r.x);
  return (texture(lzSom,vec3(s.xy+r,s.z))+texture(lzSom,vec3(s.xy-r,s.z))+texture(lzSom,vec3(s.xy+t*.55,s.z))+texture(lzSom,vec3(s.xy-t*.55,s.z)))*.25;
#else
  return texture(lzSom,s);
#endif
}
`;
// Superficie: bisel, desgaste y pozas. Va después de calcular la normal
const SUP = `
vec3 lzN=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz);
bool lzMano=lzOjo.w>.5;float lzMoja=0.;
vec4 lzV=lzMano?lzLuz(lzOjo.xyz):lzLuz(vLzP+lzN*.42);
#if LZ>1&&defined(LZ_BORDE)
{ bool pl=abs(lzN.y)>.7;vec3 lu=pl?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),lzN)),lv=pl?vec3(0.,0.,-sign(lzN.y)):vec3(0.,1.,0.);
  vec4 lzB=max(vLzB,0.);float lejos=length(fwidth(vLzP)),cerca=smoothstep(.1,.02,lejos);vec2 g=vec2(dot(vLzP,lu),dot(vLzP,lv));
  vec4 r1=texture(lzRuido,g*.09+lzN.xz*.37),r2=texture(lzRuido,g*.43+.2);float man=r1.r;
  float an=min(.05,.22*min(lzB.x+lzB.y,lzB.z+lzB.w));vec4 e=clamp(1.-lzB/an,0.,1.);
  normal=normalize(normal+(viewMatrix*vec4(lu*(e.y-e.x)+lv*(e.w-e.z),0.)).xyz*cerca*.85);
  float m=min(min(lzB.x,lzB.y),min(lzB.z,lzB.w));
  diffuseColor.rgb*=.87+man*.32;
  float gasto=smoothstep(.09,0.,m+(r2.g-.42)*.2)*cerca;
#ifdef LZ_METAL
  float oxi=smoothstep(.56,.86,texture(lzRuido,vec2(g.x*.31,g.y*.05)).b+.34*exp(-lzB.w*1.1)+.3*exp(-lzB.z*2.2)-.16)*step(abs(lzN.y),.7);
  oxi*=smoothstep(.0,.09,dot(diffuseColor.rgb,vec3(.33)))*.8+.2; // en el fierro negro el óxido apenas se nota: si no, parece fuego
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.052,.026)*(.7+r2.r*.7),oxi*.6);roughnessFactor=mix(roughnessFactor,.95,oxi);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+.05,gasto*.55*(1.-oxi));
#else
  diffuseColor.rgb*=1.+gasto*.3;
#endif
  if(!pl)diffuseColor.rgb*=1.-.3*exp(-lzB.z*(2.6+r2.r*2.));
  if(lzPoza>0.&&lzN.y>.9&&vLzP.y<.05&&vLzP.y>-.1){lzMoja=smoothstep(.0,.05,texture(lzRuido,vLzP.xz*.043+.11).r-1.+lzPoza)*step(.55,lzV.a+.2);float hum=smoothstep(-.13,.0,texture(lzRuido,vLzP.xz*.043+.11).r-1.+lzPoza);
    diffuseColor.rgb*=mix(1.,.55,hum);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5,lzMoja);roughnessFactor=mix(mix(roughnessFactor,.55,hum),.12,lzMoja);normal=normalize(mix(normal,nonPerturbedNormal,lzMoja));}
}
#endif
#ifdef LZ_RIVAL
{ float f=1.-max(dot(normal,normalize(vViewPosition)),0.);totalEmissiveRadiance+=(lzBorde*.22+diffuseColor.rgb*.75)*f*f*f*(.55+min(length(vViewPosition)*.025,.8))+diffuseColor.rgb*.06;}
#endif
`;
const LUCES = `
{ float a=lzV.a;
#ifdef LZ_RIVAL
  a=.35+.65*a;
#endif
  reflectedLight.indirectDiffuse*=mix(lzRincon,vec3(1.),a);reflectedLight.indirectSpecular*=a;
  reflectedLight.indirectDiffuse+=lzV.rgb*diffuseColor.rgb;
#if LZ>1&&defined(LZ_BORDE)
  if(lzMoja>.01){vec3 vv=normalize(vLzP-cameraPosition),rr=reflect(vv,vec3(0.,1.,0.));float fr=.1+.9*pow(1.-max(-vv.y,0.),4.);
    vec3 far=lzLuz(vLzP+rr*2.6).rgb+lzLuz(vLzP+rr*5.5).rgb*1.6;
    reflectedLight.indirectSpecular+=lzMoja*fr*(lzCielo*(.35+.65*lzV.a)+far*1.4);}
#endif
}
`;
const SOLAR = 'float lzS=1.;\n#if NUM_DIR_LIGHTS>0\nif(lzMano)lzS=mix(.22,1.,lzSolar(lzOjo.xyz));\n#ifdef USE_SHADOWMAP\nelse if(receiveShadow)lzS=lzSolar(vLzP+lzN*.05);\n#endif\n#endif\n';
const trozo = T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=lzS;directLight.visible=lzS>.004;').replace(/RE_Direct\( directLight/g, 'if(directLight.visible)RE_Direct( directLight'); // una luz que no llega no se calcula
// Una sola muestra de sombra para personajes en Baja
const una = T.ShaderChunk.shadowmap_pars_fragment.replace(/shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogel[\s\S]*?\) \* 0\.2;/, 'shadow = texture( shadowMap, shadowCoord.xyz );');

function toca(sh, completo) {
  Object.assign(sh.uniforms, U); const L = `#define LZ ${nivel}\n`;
  sh.vertexShader = L + 'varying vec3 vLzP;\n#ifdef LZ_BORDE\nattribute vec4 borde;varying vec4 vLzB;\n#endif\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>' + VERT);
  let f = sh.fragmentShader.replace('#include <fog_fragment>', BRUMA);
  if (completo) f = f.replace('#include <shadowmap_pars_fragment>', () => (nivel < 2 ? una : '#include <shadowmap_pars_fragment>')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + SUP).replace('#include <lights_fragment_begin>', () => SOLAR + trozo).replace('#include <aomap_fragment>', '#include <aomap_fragment>' + LUCES).replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,9.);'); // un solo punto desbocado ensuciaría todo el resplandor
  sh.fragmentShader = L + (completo ? PARS : COMUN) + f;
}
for (const [K, completo] of [[T.MeshStandardMaterial, true], [T.MeshBasicMaterial, false]]) {
  K.prototype.onBeforeCompile = function (sh) { if (completo || nivel > 1) toca(sh, completo); if (!completo) aviso(sh, this); };
  K.prototype.customProgramCacheKey = function () { return 'lz' + nivel + (this.toneMapped ? '' : 'c') + (Object.hasOwn(this, 'onBeforeCompile') ? this.onBeforeCompile : ''); };
}
// Avisos, linternas y marcas (toneMapped: false) conservan su brillo aunque la pasada final oscurezca todo, como en un apagón
function aviso(sh, m) { if (m.toneMapped) return; sh.uniforms.lzClaro = U.lzClaro; sh.fragmentShader = 'uniform float lzClaro;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb*=lzClaro;'); }
for (const K of [T.SpriteMaterial, T.PointsMaterial, T.LineBasicMaterial]) {
  K.prototype.onBeforeCompile = function (sh) { aviso(sh, this); };
  K.prototype.customProgramCacheKey = function () { return (this.toneMapped ? '' : 'c') + (Object.hasOwn(this, 'onBeforeCompile') ? this.onBeforeCompile : ''); };
}

// Ruido de manchas que se repite sin costura: r grande, g fino, b vetas
export function ruido(n = 256) {
  let s = 77; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), out = new Uint8Array(n * n * 4);
  const capa = c => { const g = Float32Array.from({ length: c * c }, rnd); return (x, y) => { const X = x * c, Y = y * c, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, r) => g[(r % c) * c + (p % c)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const f = [4, 8, 16, 32, 64].map(capa), h = [16, 32, 64].map(capa), k = [8, 16, 32].map(capa), con = (v, z) => Math.max(0, Math.min(1, (v - 0.5) * z + 0.5));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, o = (y * n + x) * 4; out[o] = 255 * con(f[0](u, v) * 0.42 + f[1](u, v) * 0.28 + f[2](u, v) * 0.16 + f[3](u, v) * 0.09 + f[4](u, v) * 0.05, 1.7); out[o + 1] = 255 * con(h[0](u, v) * 0.5 + h[1](u, v) * 0.3 + h[2](u, v) * 0.2, 1.7); out[o + 2] = 255 * con(k[0](u, v) * 0.45 + k[1](u, v) * 0.35 + k[2](u, v) * 0.2, 1.7); out[o + 3] = 255; }
  const t = new T.DataTexture(out, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// Hornea el volumen de un mapa: cuánto cielo ve cada medio metro cúbico, qué faroles le llegan y qué color le rebota.
// focos: lista de { x, y, z, r, g, b, k } con las cosas que brillan.
const NX = 136, NZ = 136;
export function hornea(world, focos, fuerza = 1, rebote = 0.5) {
  const LADO = world.half > 35 ? 1 : 0.5, OR = [-68 * LADO, -1, -68 * LADO], solidos = (world.base || world).solids; // celdas de medio metro; de uno en El Salar
  const alto = Math.max(3, ...solidos.filter(s => s.kind !== 'none').map(s => s.y1)), NY = Math.min(32, Math.ceil((alto + 3.5) / LADO)), N = NX * NY * NZ, occ = new Float32Array(N), cr = new Float32Array(N), cg = new Float32Array(N), cb = new Float32Array(N), id = (x, y, z) => x + NX * (y + NY * z), col = new T.Color();
  occ.fill(0); for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) for (let y = 0; y < 1 / LADO; y++) occ[id(x, y, z)] = 1;
  for (const s of solidos) if (s.kind !== 'none' && s.kind !== 'rail' && !s.hid) {
    const lo = [s.x0, s.y0, s.z0].map((v, i) => Math.max(0, (v - OR[i]) / LADO)), hi = [s.x1, s.y1, s.z1].map((v, i) => Math.min([NX, NY, NZ][i], (v - OR[i]) / LADO)); col.set(s.color || 0x888888);
    for (let z = Math.floor(lo[2]); z < hi[2]; z++) { const fz = Math.min(hi[2], z + 1) - Math.max(lo[2], z); for (let y = Math.floor(lo[1]); y < hi[1]; y++) { const fy = fz * (Math.min(hi[1], y + 1) - Math.max(lo[1], y)); for (let x = Math.floor(lo[0]); x < hi[0]; x++) { const f = fy * (Math.min(hi[0], x + 1) - Math.max(lo[0], x)), i = id(x, y, z); occ[i] = Math.min(1, occ[i] + f * 1.5); cr[i] += col.r * f; cg[i] += col.g * f; cb[i] += col.b * f; } } }
  }
  // Cielo: rayos en 17 direcciones, arrastrados capa por capa desde arriba
  const vis = new Float32Array(N), D = [[0, 0, 2.2]]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) D.push([a, b, 1.1]); for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [-1, 2], [-2, -1], [1, -2]]) D.push([a, b, 0.8]);
  const total = D.reduce((s, d) => s + d[2], 0); let up = new Float32Array(NX * NZ), yo = new Float32Array(NX * NZ);
  for (const [dx, dz, w] of D) { up.fill(1); const mx = dx >> 1, mz = dz >> 1, lejos = Math.abs(dx) > 1 || Math.abs(dz) > 1;
    for (let y = NY - 1; y >= 0; y--) { for (let z = 0; z < NZ; z++) { const Z = z + dz, B = z + mz, zf = Z < 0 || Z >= NZ, bf = B < 0 || B >= NZ, i0 = NX * (y + NY * z), a0 = NX * (y + NY * B) + mx, u0 = NX * Z + dx, o0 = NX * z; for (let x = 0; x < NX; x++) { const X = x + dx, i = i0 + x; let v = zf || X < 0 || X >= NX ? 1 : up[u0 + x]; if (lejos && !bf && x + mx >= 0 && x + mx < NX) v *= 1 - occ[a0 + x]; vis[i] += w * v; yo[o0 + x] = v * (1 - occ[i]); } } [up, yo] = [yo, up]; } }
  // Faroles, ventanas y focos: solo donde les llega línea recta
  const lr = new Float32Array(N), lg = new Float32Array(N), lb = new Float32Array(N);
  for (const f of focos) { const R = f.R || 8, c = [f.x, f.y, f.z].map((v, i) => (v - OR[i]) / LADO), q = R / LADO, L = [NX, NY, NZ], a = c.map(v => Math.max(0, Math.floor(v - q))), b = c.map((v, i) => Math.min(L[i], Math.ceil(v + q)));
    for (let z = a[2]; z < b[2]; z++) for (let y = a[1]; y < b[1]; y++) for (let x = a[0]; x < b[0]; x++) { const dx = x + 0.5 - c[0], dy = y + 0.5 - c[1], dz = z + 0.5 - c[2], d = Math.hypot(dx, dy, dz); if (d >= q) continue; const i = id(x, y, z), n = Math.ceil(d); let v = 1;
      for (let k = 2; k < n && v > 0.05; k++) { const t = k / n, X = Math.floor(c[0] + dx * t), Y = Math.floor(c[1] + dy * t), Z = Math.floor(c[2] + dz * t); if (X >= 0 && Y >= 0 && Z >= 0 && X < NX && Y < NY && Z < NZ) v *= 1 - occ[id(X, Y, Z)]; }
      const m = d * LADO, u = 1 - (m / R) ** 2, e = f.k * fuerza * v * u * u / (0.6 + m * m * 0.22); lr[i] += f.r * e; lg[i] += f.g * e; lb[i] += f.b * e; } }
  // Suaviza sin que las celdas macizas ensucien a sus vecinas
  const paso = [1, NX, NX * NY], tam = [NX, NY, NZ], uno = new Float32Array(N).fill(1), tmp = new Float32Array(N);
  const borra = (A, W = uno) => { for (let e = 0; e < 3; e++) { const S = paso[e], n = tam[e], [p, q] = [0, 1, 2].filter(k => k !== e), fin = (n - 1) * S;
    for (let j = 0; j < tam[q]; j++) for (let k = 0; k < tam[p]; k++) { const b = j * paso[q] + k * paso[p]; for (let i = b, z = b + fin; i <= z; i += S) { const l = i > b ? i - S : i, r = i < z ? i + S : i, wl = W[l], wc = W[i] * 2, wr = W[r]; tmp[i] = (A[l] * wl + A[i] * wc + A[r] * wr) / (wl + wc + wr); } }
    A.set(tmp); } };
  const libre = occ.map(o => 0.02 + 0.98 * (1 - o)); borra(vis, libre); for (const A of [lr, lg, lb]) borra(A, libre); for (const A of [cr, cg, cb]) { borra(A); borra(A); }
  const out = new Uint8Array(N * 4), cod = v => Math.min(255, Math.round(255 * Math.sqrt(Math.max(0, v) / 3)));
  for (let i = 0; i < N; i++) { const a = Math.min(1, vis[i] / total), k = rebote * a; out[i * 4] = cod(lr[i] + cr[i] * k); out[i * 4 + 1] = cod(lg[i] + cg[i] * k); out[i * 4 + 2] = cod(lb[i] + cb[i] * k); out[i * 4 + 3] = 255 * Math.pow(a, 0.8); }
  const t = new T.Data3DTexture(out, NX, NY, NZ); t.format = T.RGBAFormat; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return { tex: t, ori: new V3(...OR), tam: new V3(1 / (NX * LADO), 1 / (NY * LADO), 1 / (NZ * LADO)) };
}

// Mapa de normales a partir de una función de altura en [0,1)
export function relieve(n, alto, fuerza = 1) {
  const d = new Uint8Array(n * n * 4), H = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = alto(x / n, y / n);
  const h = (x, y) => H[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (h(x - 1, y) - h(x + 1, y)) * fuerza, b = (h(x, y - 1) - h(x, y + 1)) * fuerza, l = Math.hypot(a, b, 1), o = (y * n + x) * 4; d[o] = 127.5 + 127.5 * a / l; d[o + 1] = 127.5 + 127.5 * b / l; d[o + 2] = 127.5 + 127.5 / l; d[o + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
