// Pase final único: resplandor (con los niveles reducidos de la propia imagen), rayos de sol, curva de color por mapa y viñeta.
import * as T from 'three';

export class Post {
  constructor() {
    this.rt = null; this.muestras = 0;
    this.u = { im: { value: null }, tam: { value: new T.Vector2(1, 1) }, brillo: { value: 0.07 }, sol: { value: new T.Vector3() }, solC: { value: new T.Color() }, rayo: { value: 0 }, som: { value: new T.Color(1, 1, 1) }, alt: { value: new T.Color(1, 1, 1) }, sat: { value: 1 }, con: { value: 0 }, vin: { value: 0.2 }, t: { value: 0 } };
    this.mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, defines: { RAYOS: 0 },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;uniform sampler2D im;uniform vec2 tam;uniform vec3 sol,solC,som,alt;uniform float brillo,rayo,sat,con,vin,t;
        vec3 halo(float l){vec2 p=exp2(l)/tam*.75;return textureLod(im,v+vec2(p.x,p.y*.4),l).rgb+textureLod(im,v+vec2(-p.y*.4*tam.y/tam.x,p.y),l).rgb+textureLod(im,v-vec2(p.x,p.y*.4),l).rgb+textureLod(im,v+vec2(p.y*.4*tam.y/tam.x,-p.y),l).rgb;}
        void main(){
          vec3 c=textureLod(im,v,0.).rgb,b=(halo(2.5)*.4+halo(4.)*.35+halo(5.5)*.25)*.25;
          c=mix(c,b,brillo);
        #if RAYOS
          if(rayo>0.){vec2 d=(sol.xy-v)/14.;vec2 q=v+d*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float s=0.,w=1.;for(int i=0;i<13;i++){vec3 m=textureLod(im,clamp(q,0.,1.),2.5).rgb;s+=min(max(max(m.r,m.g)-.95,0.),1.6)*w;w*=.93;q+=d;}c+=solC*s*rayo*.05;}
        #endif
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          c=gl_FragColor.rgb;float l=dot(c,vec3(.299,.587,.114));
          c*=mix(som,alt,smoothstep(.05,.8,l));
          c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,sat);
          c=mix(c,c*c*(3.-2.*c),con);
          vec2 e=(v-.5)*vec2(min(tam.x/tam.y,1.4),1.);c*=1.-vin*smoothstep(.25,.95,dot(e,e)*1.7);
          c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+t)*43758.5)-.5)/170.;
          gl_FragColor=vec4(c,1.);}` });
    this.cam = new T.OrthographicCamera(); this.esc = new T.Scene(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); const m = new T.Mesh(g, this.mat); m.frustumCulled = false; this.esc.add(m);
  }
  // La imagen intermedia guarda luces más brillantes que el blanco: de ahí sale el resplandor
  prepara(w, h, muestras) {
    if (this.rt && this.muestras === muestras) { if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h); } else { this.rt?.dispose(); this.muestras = muestras; this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: muestras, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); }
    this.u.im.value = this.rt.texture; this.u.tam.value.set(w, h);
  }
  rayos(on) { on = on ? 1 : 0; if (this.mat.defines.RAYOS !== on) { this.mat.defines.RAYOS = on; this.mat.needsUpdate = true; } }
  suelta() { this.rt?.dispose(); this.rt = null; }
}
