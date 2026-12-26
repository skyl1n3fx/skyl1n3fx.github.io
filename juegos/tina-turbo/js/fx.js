// Efectos con reservas fijas. Las gotas y la espuma se animan en la GPU: en cada emisión solo se escribe una ranura.
import * as T from 'three';
import { GLSL } from './waves.js';
const ND = 1400, NF = 620, col = new T.Color(), rr = (a, b) => a + Math.random() * (b - a);
export class FX {
  constructor(scene, U, len) {
    this.scene = scene; this.t = 0; this.u = { ...U, uNow: { value: 0 } }; const q = new T.PlaneGeometry(1, 1), mk = (n, attrs) => { const g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); for (const k in attrs) { const a = new T.InstancedBufferAttribute(new Float32Array(n * attrs[k]), attrs[k]); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = n; return g; };
    // Gotas: tiro parabólico
    this.dg = mk(ND, { a0: 4, a1: 4, a2: 4 }); this.di = 0;
    const dm = new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `attribute vec4 a0,a1,a2; uniform float uNow; varying vec2 u; varying vec3 c; varying float vk; void main(){ float t=uNow-a0.w, L=fract(a2.w)*10.0, sz=floor(a2.w)*.01, k=t/L; vk=k; u=position.xy*2.; c=a2.rgb; if(k<0.||k>1.){ gl_Position=vec4(2.,2.,2.,1.); return; } vec3 p=a0.xyz+a1.xyz*t*(1.-.18*k); p.y-=a1.w*t*t*.5; vec4 m=viewMatrix*vec4(p,1.); vec3 vv=mat3(viewMatrix)*vec3(a1.x,a1.y-a1.w*t,a1.z); float st=clamp(length(vv.xy)*.035,0.,.9); vec2 dir=normalize(vv.xy+vec2(.001)); vec2 o=position.xy*sz*(k<.12?k/.12:1.-pow(k,3.)*.85); o*=smoothstep(1.2,5.,-m.z); m.xy+=vec2(-dir.y,dir.x)*o.x*(1.-st*.3)+dir*o.y*(1.+st); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec2 u; varying vec3 c; varying float vk; void main(){ float r=dot(u,u); if(r>1.) discard; float h=smoothstep(.45,.0,length(u-vec2(-.3,.35))); vec3 o=c*(.72+.28*sqrt(1.-r)+.1*u.y)+h*.35; gl_FragColor=vec4(o,smoothstep(1.,.8,r)*.95);\n#include <colorspace_fragment>\n }` });
    this.drops = new T.Mesh(this.dg, dm); this.drops.frustumCulled = false; this.drops.renderOrder = 6; scene.add(this.drops);
    // Espuma: manchas que cabalgan las olas
    this.fg = mk(NF, { b0: 4, b1: 4, b2: 2 }); this.fi = 0;
    const fm = new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: `${GLSL(len)} attribute vec4 b0,b1; attribute vec2 b2; uniform float uNow; varying vec2 u; varying float vk,vs; void main(){ float t=uNow-b0.w,k=t/b1.y; vk=k; vs=b2.x*7.; u=position.xy*2.; if(k<0.||k>1.){ gl_Position=vec4(2.,2.,2.,1.); return; } float s=b1.x*(.45+.85*sqrt(k)),a=b2.x; vec2 o=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy*s; vec2 p=b0.xz+o; float y=b0.y+swell(p)*b1.z+bigH(b1.w)+.05; gl_Position=projectionMatrix*viewMatrix*vec4(p.x,y,p.y,1.); }`,
      fragmentShader: `uniform sampler2D uTex; varying vec2 u; varying float vk,vs; void main(){ float r=length(u); vec4 n=texture2D(uTex,u*.2+vs); float b=n.b*.8+n.g*.35, ring=smoothstep(1.,.72,r)*(.55+.45*smoothstep(.1,.7,r)); float a=smoothstep(b-.06,b+.05,ring*(1.08-vk*1.0)); if(a<.02) discard; gl_FragColor=vec4(.97,1.,.99,a*.92*(1.-vk*vk));\n#include <colorspace_fragment>\n }` });
    this.foam = new T.Mesh(this.fg, fm); this.foam.frustumCulled = false; this.foam.renderOrder = 3; scene.add(this.foam);
  }
  drop(x, y, z, vx, vy, vz, size = .2, life = .7, c = 0xf4fffd, g = 20) {
    const i = this.di; this.di = (i + 1) % ND; const A = this.dg.attributes; col.set(c); A.a0.setXYZW(i, x, y, z, this.t); A.a1.setXYZW(i, vx, vy, vz, g); A.a2.setXYZW(i, col.r, col.g, col.b, Math.max(1, Math.round(size * 100)) + Math.min(.98, life / 10)); this.dd = true;
  }
  patch(x, y, z, size, life, rough, s) { const i = this.fi; this.fi = (i + 1) % NF; const A = this.fg.attributes; A.b0.setXYZW(i, x, y, z, this.t); A.b1.setXYZW(i, size, life, rough, s); A.b2.setXY(i, Math.random() * 6.28, 0); this.fd = true; }
  splash(x, y, z, v, n = 22) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = rr(.3, 1) * (2 + v * .35); this.drop(x + Math.cos(a) * .9, y, z + Math.sin(a) * 1.1, Math.cos(a) * r, rr(2, 5) + v * .32, Math.sin(a) * r, rr(.14, .42), rr(.5, 1), i % 4 ? 0xffffff : 0x9deee6); } }
  burst(x, y, z, cs, n = 26, v = 8) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, e = rr(-.2, 1.3), c = Math.cos(e); this.drop(x, y, z, Math.cos(a) * c * v * rr(.4, 1), Math.sin(e) * v * rr(.4, 1) + 2, Math.sin(a) * c * v * rr(.4, 1), rr(.14, .38), rr(.4, .9), cs[i % cs.length], 14); } }
  confetti(x, y, z, r) { this.drop(x + rr(-r, r), y, z + rr(-r, r), rr(-1, 1), rr(-1, 1), rr(-1, 1), rr(.15, .3), rr(3, 4.5), [0xd8412f, 0xf6cf5a, 0x2458a8, 0x37a39a, 0xffffff, 0xf7a7a0][Math.floor(Math.random() * 6)], 2.4); }
  update(dt) { this.t += dt; if (this.t > 3000) this.t = 0; this.u.uNow.value = this.t; if (this.dd) { for (const k of ['a0', 'a1', 'a2']) this.dg.attributes[k].needsUpdate = true; this.dd = false; } if (this.fd) { for (const k of ['b0', 'b1', 'b2']) this.fg.attributes[k].needsUpdate = true; this.fd = false; } }
}
