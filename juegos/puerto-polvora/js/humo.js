// Humo y fuego con volumen: bocanadas pintadas que se encienden, se enfrían y suben. Una sola llamada de dibujo. También las quemaduras del suelo.
import * as T from 'three';
const N = 220, rr = (a, b) => a + Math.random() * (b - a);
// Atlas de 4 bocanadas: rojo = luz de arriba, verde = calor del centro, alfa = forma
function atlas() {
  const c = document.createElement('canvas'), S = 128; c.width = c.height = S * 2; const g = c.getContext('2d'); let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 4; k++) { const cx = (k % 2 + 0.5) * S, cy = ((k >> 1) + 0.5) * S; g.save(); g.beginPath(); g.rect(cx - S / 2, cy - S / 2, S, S); g.clip();
    const B = [...Array(34)].map((_, i) => { const a = rnd() * 6.283, d = i ? Math.sqrt(rnd()) * S * 0.27 : 0; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.92, S * (0.08 + rnd() * 0.11) * (1.25 - d / S * 1.6)]; }).sort((a, b) => b[1] - a[1]);
    for (const [x, y, r] of B) { const h = Math.max(0, 1 - Math.hypot(x - cx, y - cy) / (S * 0.36)), q = g.createRadialGradient(x - r * 0.25, y - r * 0.4, r * 0.1, x, y, r), v = 0.62 + (cy - y) / S * 0.9, G = Math.round(90 + 165 * h), col = (z, a) => `rgba(${Math.round(255 * Math.max(0, Math.min(1, z)))},${G},0,${a})`; q.addColorStop(0, col(v + 0.22, 0.7)); q.addColorStop(0.5, col(v, 0.5)); q.addColorStop(0.8, col(v - 0.16, 0.2)); q.addColorStop(1, col(v - 0.2, 0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.restore(); }
  const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t;
}
export class Humo {
  constructor(scene) {
    this.p = [...Array(N)].map(() => ({ life: 0 })); this.i = 0; this.n = 0;
    const q = new T.InstancedBufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); this.A = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.B = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.C = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const [k, a] of [['pa', this.A], ['pb', this.B], ['pc', this.C]]) { a.setUsage(T.DynamicDrawUsage); q.setAttribute(k, a); } q.instanceCount = 0;
    this.u = { m: { value: atlas() }, luz: { value: new T.Color(1.6, 1.45, 1.25) }, som: { value: new T.Color(0.42, 0.44, 0.55) } };
    this.o = new T.Mesh(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'attribute vec4 pa,pb,pc;varying vec2 v;varying vec4 k;varying vec3 c;varying float up,alto;void main(){float s=sin(pb.x),o=cos(pb.x);vec2 q=mat2(o,s,-s,o)*position.xy;up=q.y;vec2 f=vec2(mod(pb.w,2.),floor(pb.w*.5));v=(position.xy*.49+.5+f)*.5;k=pb;c=pc.rgb;alto=(pa.y+(q.x*viewMatrix[1][0]+q.y*viewMatrix[1][1])*pa.w-pc.w)/min(.45,pa.w);vec4 w=viewMatrix*vec4(pa.xyz,1.);w.xy+=q*pa.w;k.w=smoothstep(.5,1.6,-w.z);gl_Position=projectionMatrix*w;}',
      fragmentShader: `uniform sampler2D m;uniform vec3 luz,som;varying vec2 v;varying vec4 k;varying vec3 c;varying float up,alto;
        void main(){vec4 t=texture2D(m,v);float a=smoothstep(.05,.95,t.a)*k.y*k.w*smoothstep(0.,1.,alto);if(a<.01)discard;float l=clamp(t.r*.7+up*.3+.12,0.,1.);vec3 o=c*mix(som,luz,l);
        float h=clamp(k.z*(.3+t.g*.55+t.r*.45)-.14,0.,1.);o=mix(o,mix(vec3(1.5,.16,.02),vec3(4.,1.7,.32),h*h)*(.35+h*.8),smoothstep(0.,.3,h));gl_FragColor=vec4(o,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` })); this.o.frustumCulled = false; this.o.renderOrder = 5; scene.add(this.o);
    // Quemaduras
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(14,10,8,.85)'); r.addColorStop(0.45, 'rgba(20,14,10,.6)'); r.addColorStop(1, 'rgba(20,14,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); g.translate(64, 64); for (let i = 0; i < 26; i++) { g.rotate(0.2417 + (i % 3) * 0.06); g.fillStyle = `rgba(14,10,8,${0.1 + (i * 7 % 10) * 0.025})`; g.beginPath(); g.moveTo(10, -4); g.lineTo(40 + (i * 13) % 22, 0); g.lineTo(10, 4); g.fill(); }
    const t = new T.CanvasTexture(cv); this.q = [...Array(8)].map(() => { const o = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 })); o.visible = false; scene.add(o); return { o, life: 0 }; }); this.qi = 0;
  }
  // piso: altura del suelo, para que la bocanada se desvanezca al tocarlo en vez de cortarse. calor: 1 fuego que se apaga, 0 humo frío
  echa(x, y, z, vx, vy, vz, d0, d1, life, color, { calor = 0, alfa = 0.8, sube = 0.6, freno = 2.5, piso = -99 } = {}) { const p = this.p[this.i]; this.i = (this.i + 1) % N; const c = p.c ||= new T.Color(); c.set(color); Object.assign(p, { x, y, z, vx, vy, vz, d0, d1, life, max: life, calor, alfa, sube, freno, piso, rot: rr(0, 6.28), gira: rr(-0.7, 0.7), f: Math.floor(Math.random() * 4) }); }
  quema(p, n, d) { const q = this.q[this.qi++ % 8]; q.o.position.set(p.x + n.nx * 0.02, p.y + n.ny * 0.02, p.z + n.nz * 0.02); q.o.lookAt(q.o.position.x + n.nx, q.o.position.y + n.ny, q.o.position.z + n.nz); q.o.rotateZ(rr(0, 6)); q.o.scale.setScalar(d); q.o.visible = true; q.life = 14; }
  limpia() { for (const p of this.p) p.life = 0; for (const q of this.q) { q.life = 0; q.o.visible = false; } }
  update(dt) {
    let n = 0; const { A, B, C } = this;
    for (const p of this.p) { if (p.life <= 0) continue; if ((p.life -= dt) <= 0) continue; const k = Math.exp(-p.freno * dt), t = 1 - p.life / p.max; p.vx *= k; p.vz *= k; p.vy = p.vy * k + p.sube * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.gira * dt; const e = 1 - (1 - t) ** 2.4;
      A.array.set([p.x, p.y, p.z, p.d0 + (p.d1 - p.d0) * e], n * 4); B.array.set([p.rot, p.alfa * Math.min(1, t * (p.calor ? 14 : 5)) * Math.min(1, (1 - t) * 1.7), p.calor * Math.max(0, 1 - t * 1.7), p.f], n * 4); C.array.set([p.c.r, p.c.g, p.c.b, p.piso], n * 4); n++; }
    this.o.geometry.instanceCount = n; this.o.visible = n > 0; if (n) for (const a of [A, B, C]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    for (const q of this.q) if (q.life > 0) { q.life -= dt; q.o.material.opacity = Math.min(1, q.life / 3); if (q.life <= 0) q.o.visible = false; }
  }
}
