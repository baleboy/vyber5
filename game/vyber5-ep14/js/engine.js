// VYBER 5 — anime renderer.
// One geometry pass writes colour + (normal, id, viewZ). A composite pass turns that into
// "cel over gouache": painted (Kuwahara) backgrounds, ink lines on cels. FX are drawn on top
// like optical transmitted-light passes, then the whole frame goes through a film finish.
import * as THREE from '../lib/three.module.js';
export { THREE };
THREE.ColorManagement.enabled = false;

const FS_VERT = `out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

// ---------- shared uniforms ----------
export const G = {
  uTime: { value: 0 }, uTime12: { value: 0 },
  uLight: { value: new THREE.Vector3(0.5, 0.8, 0.6).normalize() },
  uLitTint: { value: new THREE.Color(1, 1, 1) },
  uShadeTint: { value: new THREE.Color(1, 1, 1) },
  uPaintLit: { value: new THREE.Color(1, 1, 1) },
  uPaintShade: { value: new THREE.Color(0.45, 0.45, 0.62) },
  uFogCol: { value: new THREE.Color(0.7, 0.8, 0.9) },
  uFogNear: { value: 40 }, uFogFar: { value: 400 },
  uFlashCol: { value: new THREE.Color(0, 0, 0) },      // coloured light from beams / explosions
  uFlashPos: { value: new THREE.Vector3() }, uFlashR: { value: 30 },
  uShadowMap: { value: null }, uShadowMat: { value: new THREE.Matrix4() }, uShadowOn: { value: 1 },
  uNoise: { value: null },
};

function makeNoiseTexture(n = 256) {
  // tileable value noise, 4 channels / 4 frequencies
  const data = new Uint8Array(n * n * 4);
  const rnd = mulberry(77);
  const freqs = [4, 16, 48, 128];
  freqs.forEach((f, c) => {
    const g = new Float32Array(f * f).map(() => rnd());
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = x / n * f, fy = y / n * f, ix = fx | 0, iy = fy | 0;
      let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = g[iy % f * f + ix % f], b = g[iy % f * f + (ix + 1) % f], d = g[(iy + 1) % f * f + ix % f], e = g[(iy + 1) % f * f + (ix + 1) % f];
      data[(y * n + x) * 4 + c] = 255 * ((a + (b - a) * tx) * (1 - ty) + (d + (e - d) * tx) * ty);
    }
  });
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
G.uNoise.value = makeNoiseTexture();

const LIGHT_GLSL = `
uniform vec3 uLight,uLitTint,uShadeTint,uFlashCol,uFlashPos,uFogCol; uniform float uFogNear,uFogFar,uFlashR,uShadowOn,uTime,uTime12;
uniform sampler2D uShadowMap,uNoise; uniform mat4 uShadowMat;
float shadowAt(vec3 wp, vec3 n){
  if(uShadowOn<.5) return 1.;
  vec4 s=uShadowMat*vec4(wp+n*.07,1.); vec3 p=s.xyz/s.w*.5+.5;
  if(p.x<0.||p.y<0.||p.x>1.||p.y>1.||p.z>1.) return 1.;
  float a=0.; vec2 t=vec2(1./2048.);
  for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*t; a+=step(p.z-.0012,texture(uShadowMap,p.xy+o).r); }
  return a*.25;
}
vec2 octa(vec3 n){ n/=abs(n.x)+abs(n.y)+abs(n.z); vec2 e=n.xy; if(n.z<0.) e=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); return e; }
`;

// ---------- CEL material (robots, jet, characters' machinery) ----------
export function celMaterial(opts = {}) {
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: opts.side ?? THREE.FrontSide,
    uniforms: {
      ...G,
      uHi: { value: opts.hi ?? .12 },   // how much paint colour stays in the highlight
      uEmis: { value: new THREE.Vector4(1, 0, 0, 0) },
      uEmisCol: { value: [new THREE.Color(1, .95, .5), new THREE.Color(1, .5, .2), new THREE.Color(.5, .9, 1), new THREE.Color(1, .2, .3)] },
      uClip: { value: new THREE.Vector4(0, 0, 0, -9999) }, uClip2: { value: new THREE.Vector4(0, 0, 0, -9999) }, uSeam: { value: new THREE.Vector4() }, uSeamR: { value: new THREE.Vector3() }, uTintC: { value: new THREE.Color(1, 1, 1) }, uHit: { value: 0 }, uDissolve: { value: 0 }, uCrack: { value: new THREE.Vector4(0, 0, 0, 0) }, uIdOff: { value: Math.random() },
      uFogK: { value: opts.fog ?? 0.35 }, uThr: { value: opts.thr ?? 0.12 },
    },
    vertexShader: `
      in vec3 color; in vec3 aShade; in vec4 aInfo;
      out vec3 vC,vS,vN,vW,vNw; out vec4 vI; out float vZ;
      void main(){ vC=color; vS=aShade; vI=aInfo;
        vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vNw=normalize(mat3(modelMatrix)*normal);
        vN=normalize(normalMatrix*normal); vec4 v=viewMatrix*w; vZ=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: LIGHT_GLSL + `
      uniform vec4 uEmis; uniform vec3 uEmisCol[4]; uniform vec4 uClip,uClip2,uCrack,uSeam; uniform vec3 uSeamR; uniform vec3 uTintC; uniform float uHit,uDissolve,uIdOff,uFogK,uThr,uHi;
      in vec3 vC,vS,vN,vW,vNw; in vec4 vI; in float vZ;
      layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
      // distance to the nearest edge of a broken-up solid: where the cracks run
      vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.103,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
      float rift(vec3 p){ vec3 i=floor(p),f=p-i; float a=9.,b=9.; for(int x=-1;x<2;x++) for(int y=-1;y<2;y++) for(int z=-1;z<2;z++){ vec3 g=vec3(x,y,z),q=g+h3(i+g)-f; float d=dot(q,q); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return sqrt(b)-sqrt(a); }
      void main(){
        vec3 N=normalize(vNw); if(!gl_FrontFacing) N=-N;
        if(uClip.w>-9000.){ if(dot(vW,uClip.xyz)>uClip.w) discard; if(uClip2.w>-9000.&&dot(vW,uClip2.xyz)>uClip2.w) discard; if(!gl_FrontFacing){ float hh=texture(uNoise,vW.xy*.2+uTime12).g; o0=vec4(mix(vec3(1.,.45,.1),vec3(1.,.95,.6),step(.5,hh)),.9); o1=vec4(0.,0.,1.5,vZ); return; } }
        if(uSeamR.z>0.){ vec2 q=vW.xy-uSeam.xy; float a1=dot(q,vec2(-uSeam.z,uSeam.w)), a2=dot(q,uSeam.zw), d1=abs(dot(q,uSeam.wz)), d2=abs(dot(q,vec2(-uSeam.w,uSeam.z))), hn=texture(uNoise,vW.xy*.31+uTime12).g*.12; float d=9.; if(a1>uSeamR.x) d=d1; if(a2>0.&&a2<uSeamR.y) d=min(d,d2); if(d<.1+hn){ o0=vec4(d<.03+hn*.5?vec3(1.,.97,.8):vec3(1.,.42,.1),.9); o1=vec4(0.,0.,1.5,vZ); return; } }
        if(uDissolve>0.){ float d=texture(uNoise,vW.xy*.09+vW.z*.05).g; if(d<uDissolve) discard; }
        vec3 V=normalize(cameraPosition-vW);
        float ndl=dot(N,uLight);
        float fw=fwidth(ndl)*.8+.004;
        float lit=smoothstep(uThr-fw,uThr+fw,ndl);
        lit*=smoothstep(.35,.65,shadowAt(vW,N));
        vec3 base=vC*uLitTint, sh=vS*uShadeTint;
        vec3 c=mix(sh,base,lit);
        // deep "BL" shadow on gloss parts: a painted black band turning away from light
        float gloss=vI.y;
        if(gloss>.25){
          float b=smoothstep(-.42-fw,-.42+fw,ndl); c=mix(c*mix(1.,.42,gloss),c,b);
          vec3 H=normalize(uLight+V); float s=dot(N,H); float thr=mix(.985,.955,gloss); float fs=fwidth(s)+.0006;
          float hi=smoothstep(thr-fs,thr+fs,s)*lit; 
          c=mix(c,mix(vec3(1.),vC,uHi),hi*.95);
          // secondary soft reflection strip, one paint step up
          float r=dot(N,normalize(uLight+vec3(0.,.25,0.)+V*.4)); float fr=fwidth(r)+.002;
          float st=smoothstep(.80-fr,.80+fr,r)*lit; c=mix(c,min(c*1.16+.055,vec3(1.)),st*gloss);
        }
        // light from beams/explosions, hard edged
        vec3 fd=uFlashPos-vW; float fl=length(fd); float fnd=dot(N,fd/max(fl,.001));
        float fk=smoothstep(.12,.2,fnd)*clamp(1.-fl/uFlashR,0.,1.);
        c+=uFlashCol*fk*(.35+.65*vC);
        float em=0.; int ch=int(vI.z+.5);
        if(ch>0){ float e=uEmis[ch-1]; c=mix(c,uEmisCol[ch-1],clamp(e,0.,1.)); em=max(e,0.)*vI.w; }
        c*=uTintC;
        if(uCrack.w>0.){ float R=uCrack.w-length(vW-uCrack.xyz); if(R>0.){ vec3 w=vW*.62; w*=1.25; w+=(texture(uNoise,vW.xy*.05+vW.z*.04).rgb-.5)*.45; float rw=rift(w); if(rw<min(.02+R*.008,.075)||(rw<.2&&rift(w*2.7+5.)<.05)) c=vec3(.05,.03,.05); } }
        c=mix(c,vec3(1.),uHit);
        float f=smoothstep(uFogNear,uFogFar,vZ)*uFogK; c=mix(c,uFogCol,f);
        o0=vec4(c,em); o1=vec4(octa(normalize(vN)),fract(vI.x+uIdOff*.37)*.98+.01+1.,vZ);
      }`,
  });
  return m;
}

// ---------- PAINT material (backgrounds) ----------
export function paintMaterial(o = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: o.side ?? THREE.FrontSide, defines: { ...(o.map ? { MAP: 1 } : {}), ...(o.unlit ? { UNLIT: 1 } : {}), ...(o.vc ? { VC: 1 } : {}), ...(o.shadow ? { SHADOW: 1 } : {}), ...(o.inst ? { INST: 1 } : {}) },
    uniforms: { ...G, uCol: { value: new THREE.Color(o.color ?? '#ffffff') }, uShade: { value: new THREE.Color(o.shade ?? '#777799') }, map: { value: o.map ?? null }, uRough: { value: o.rough ?? .16 }, uScale: { value: o.scale ?? .05 }, uGlowK: { value: o.glow ?? 0 }, uFogM: { value: o.fog ?? 1 }, uLine: { value: o.line ?? .45 }, uFogUp: { value: o.fogUp ?? 0 } },
    vertexShader: `
      #ifdef VC
      in vec3 color; out vec3 vCol;
      #endif
      out vec3 vNw,vW,vN; out vec2 vUv; out float vZ,vId;
      void main(){ vUv=uv; mat4 M=modelMatrix;
        #ifdef USE_INSTANCING
          M=modelMatrix*instanceMatrix;
        #endif
        #ifdef VC
          vCol=color;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vId=fract(instanceColor.r*7.3+instanceColor.g*3.1);
        #else
          vId=fract(M[3].x*.137+M[3].z*.071);
        #endif
        vec4 w=M*vec4(position,1.); vW=w.xyz; vNw=normalize(mat3(M)*normal); vN=normalize(mat3(viewMatrix)*vNw);
        vec4 v=viewMatrix*w; vZ=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: LIGHT_GLSL + `
      uniform vec3 uCol,uShade,uPaintLit,uPaintShade; uniform sampler2D map; uniform float uRough,uScale,uGlowK,uFogM,uLine,uFogUp;
      #ifdef VC
      in vec3 vCol;
      #endif
      in vec3 vNw,vW,vN; in vec2 vUv; in float vZ,vId;
      layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
      void main(){
        vec3 N=normalize(vNw); if(!gl_FrontFacing) N=-N;
        vec3 t=uCol; float al=1.;
        #ifdef MAP
          vec4 mt=texture(map,vUv); t*=mt.rgb; al=mt.a; if(al<.5) discard;
        #endif
        #ifdef VC
          t*=vCol;
        #endif
        vec3 a=abs(N); vec2 q=a.y>max(a.x,a.z)?vW.xz:(a.x>a.z?vW.zy:vW.xy);
        vec4 n1=texture(uNoise,q*uScale), n2=texture(uNoise,q*uScale*3.7+.3);
        float br=(n1.g*.5+n1.b*.3+n2.b*.2)-.5;
        #ifdef UNLIT
          vec3 c=t*(1.+br*uRough);
        #else
          float ndl=dot(N,uLight)+br*.35;
          float lit=smoothstep(-.02,.16,ndl);
          #ifdef SHADOW
            lit*=smoothstep(.3,.7,shadowAt(vW,N)+br*.3);
          #endif
          vec3 c=mix(t*uShade*uPaintShade*1.6,t*uPaintLit,lit);
          c*=1.+br*uRough*2.; c+=vec3(.05,.02,-.04)*(n1.r-.5)*uRough*4.;
        #endif
        vec3 fd=uFlashPos-vW; float fl=length(fd); c+=uFlashCol*t*max(dot(N,fd/max(fl,.001)),0.)*clamp(1.-fl/uFlashR,0.,1.);
        float f=smoothstep(uFogNear,uFogFar,vZ-uFogUp*vW.y)*uFogM; c=mix(c,uFogCol,f);
        o0=vec4(c,uGlowK); o1=vec4(octa(normalize(vN)),vId*.4+.5*step(.01,uLine)+.02,vZ);
      }`,
  });
}
// already-painted artwork (AI/hand painted plates): no kuwahara, no line
export function plateMaterial(tex, o = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: o.side ?? THREE.DoubleSide, depthWrite: o.depthWrite ?? false, depthTest: o.depthTest ?? true,
    uniforms: { map: { value: tex }, uCol: { value: new THREE.Color(o.color ?? '#fff') }, uOff: { value: new THREE.Vector2(0, 0) }, uRep: { value: new THREE.Vector2(1, 1) }, uGlow: { value: o.glow ?? 0 } },
    vertexShader: `out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uCol; uniform vec2 uOff,uRep; uniform float uGlow; in vec2 vUv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
      void main(){ vec4 t=texture(map,vUv*uRep+uOff); if(t.a<.5) discard; o0=vec4(t.rgb*uCol,uGlow); o1=vec4(0.,0.,0.,9000.); }`,
  });
}

// ---------- FX materials (drawn over the composited frame) ----------
export function fxMaterial(frag, uniforms = {}, o = {}) {
  const add = o.add ?? true;
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, depthTest: o.depthTest ?? true, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: add ? THREE.OneFactor : THREE.SrcAlphaFactor, blendDst: add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: add ? THREE.OneFactor : THREE.ZeroFactor, blendDstAlpha: add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...G, ...uniforms },
    vertexShader: o.vert ?? `out vec2 vUv; out vec3 vW; void main(){ vUv=uv; mat4 M=modelMatrix;
      #ifdef USE_INSTANCING
        M=modelMatrix*instanceMatrix;
      #endif
      vec4 w=M*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `in vec2 vUv; in vec3 vW; out vec4 o; uniform float uTime,uTime12; uniform sampler2D uNoise;\n` + frag,
  });
}

// ---------- renderer ----------
export class Engine {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.autoClear = false; this.r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.fx = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(40, 16 / 9, .1, 3000);
    this.scale = 1; this.quality = 1;
    this.shadowCam = new THREE.OrthographicCamera(-14, 14, 14, -14, .1, 120); this.shadowFocus = new THREE.Vector3(0, 5, 0); this.shadowSize = 14;
    this.shadowCam.layers.set(1);
    const dt = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType); dt.minFilter = dt.magFilter = THREE.NearestFilter;
    this.rtS = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: dt }); G.uShadowMap.value = dt;
    this.shadowMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera(); this.quad.frustumCulled = false;
    this.post = { flash: new THREE.Color(1, 1, 1), flashA: 0, invert: 0, bw: 0, impact: 0, fade: 0, fadeCol: new THREE.Color(0, 0, 0), tint: new THREE.Color(1, 1, 1), sat: 1, zoomBlur: 0, zoomC: new THREE.Vector2(.5, .5), postcard: 0, grain: 1, bloom: 1, line: 1, vig: 1, wave: 0, pixel: 0 };
    this.mk(); this.t = 0; this.shake = 0; this.shakeV = new THREE.Vector2();
    this.updaters = new Set();
  }
  mk() {
    const S = (frag, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FS_VERT, fragmentShader: `precision highp float; in vec2 vUv; out vec4 o;\n` + frag, uniforms: u, depthTest: false, depthWrite: false });
    this.mComp = S(`
      uniform sampler2D tC,tG,uNoise; uniform vec2 uPx; uniform float uLineW,uTime12,uLineA; uniform vec3 uInk;
      vec3 dec(vec2 e){ vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); return normalize(n); }
      vec3 kuwa(vec2 uv, float R){
        vec3 best=vec3(0.); float bv=1e9;
        for(int k=0;k<4;k++){ vec2 d=vec2(float(k&1)*2.-1.,float(k>>1)*2.-1.); vec3 m=vec3(0.),s=vec3(0.); float w=0.;
          for(int i=0;i<4;i++) for(int j=0;j<4;j++){ vec2 q=uv+vec2(float(i),float(j))*d*uPx*R; float id=texture(tG,q).z; if(id>1.) continue; vec3 c=texture(tC,q).rgb; m+=c; s+=c*c; w+=1.; }
          if(w<1.) continue; m/=w; s=abs(s/w-m*m); float v=s.x+s.y+s.z; if(v<bv){ bv=v; best=m; } }
        return bv>1e8?texture(tC,uv).rgb:best; }
      void main(){
        vec4 g=texture(tG,vUv); vec4 c0=texture(tC,vUv); vec3 c=c0.rgb; bool cel=g.z>1.; 
        if(!cel && g.z>.001){ vec4 nb=texture(uNoise,vUv*vec2(3.1,1.9)); float R=clamp(1.7+nb.g*1.2,1.,3.)*uPx.y*0.+1.25*(uLineW/1.6)*(1.+nb.g); c=kuwa(vUv+(nb.ba-.5)*uPx*3.,R); }
        // ink
        vec4 nz=texture(uNoise,vUv*vec2(5.3,3.)+floor(uTime12*6.)*.37); 
        float z=g.w; float th=uLineW*clamp(24./(z+9.),.52,1.45)*(.82+nz.g*.5);
        vec3 n=dec(g.xy); float celE=0.,bgE=0.;
        for(int i=0;i<8;i++){ float a=float(i)*.7854+.39; vec2 d=vec2(cos(a),sin(a)); float r=(i&1)==0?1.:.72;
          vec4 h=texture(tG,vUv+d*uPx*th*r);
          bool hc=h.z>1.;
          if(cel||hc){
            float nearZ=min(z,h.w);
            float e=step(.004,abs(h.z-g.z));
            float ne=hc&&cel?smoothstep(.36,.62,1.-dot(n,dec(h.xy))):0.;
            float de=smoothstep(.02,.05,abs(h.w-z)/max(nearZ,1.)-abs(n.z)*0.);
            de*=step(.35,abs(h.w-z));
            float k=max(max(e,ne*.9),de);
            if(!cel&&hc) k=1.; 
            celE+=k;
          } else if(g.z>.45&&h.z>.45){ float e=max(step(.004,abs(h.z-g.z)),smoothstep(.3,.6,1.-dot(n,dec(h.xy)))); bgE+=e*smoothstep(260.,20.,z); }
        }
        float E=smoothstep(.6,2.6,celE)*(.86+.14*nz.b)*uLineA; float B=smoothstep(1.,4.,bgE)*.38*(.5+nz.a);
        c=mix(c,c*.32+vec3(.02,.0,.03),B);
        c=mix(c,uInk,E);
        o=vec4(c,c0.a*(1.-E));
      }`, { tC: { value: null }, tG: { value: null }, uNoise: G.uNoise, uPx: { value: new THREE.Vector2() }, uLineW: { value: 1.6 }, uLineA: { value: 1 }, uTime12: G.uTime12, uInk: { value: new THREE.Color(.045, .03, .07) } });
    this.mBright = S(`uniform sampler2D t; uniform vec2 uPx; void main(){ vec4 a=vec4(0.); for(int i=0;i<4;i++){ vec4 c=texture(t,vUv+(vec2(float(i&1),float(i>>1))-.5)*uPx*2.); float l=dot(c.rgb,vec3(.3,.59,.11)); a+=vec4(min(c.rgb,vec3(1.))*(clamp(c.a,0.,1.)*.8+smoothstep(.93,1.1,l)*.16),1.); } o=a/4.; }`, { t: { value: null }, uPx: { value: new THREE.Vector2() } });
    this.mBlur = S(`uniform sampler2D t; uniform vec2 d; void main(){ vec3 a=texture(t,vUv).rgb*.227; a+=(texture(t,vUv+d*1.385).rgb+texture(t,vUv-d*1.385).rgb)*.316; a+=(texture(t,vUv+d*3.23).rgb+texture(t,vUv-d*3.23).rgb)*.0703; o=vec4(a,1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.mFinal = S(`
      uniform sampler2D t,b1,b2,b3,uNoise; uniform vec2 uPx,uZoomC,uRes; uniform float uTime,uTime12,flashA,invert,bw,impact,fade,sat,zoomBlur,postcard,grain,bloom,vig,wave; uniform vec3 flash,fadeCol,tint; uniform vec2 uWeave;
      float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float L(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
      vec3 fxaa(vec2 uv){
        vec3 m=texture(t,uv).rgb; vec3 a=texture(t,uv+vec2(-1.,-1.)*uPx).rgb,b=texture(t,uv+vec2(1.,-1.)*uPx).rgb,c=texture(t,uv+vec2(-1.,1.)*uPx).rgb,d=texture(t,uv+vec2(1.,1.)*uPx).rgb;
        float la=L(a),lb=L(b),lc=L(c),ld=L(d),lm=L(m); float mn=min(lm,min(min(la,lb),min(lc,ld))),mx=max(lm,max(max(la,lb),max(lc,ld)));
        vec2 dir=vec2(-((la+lb)-(lc+ld)),((la+lc)-(lb+ld))); float rd=max((la+lb+lc+ld)*.03125,.0078); float rc=1./(min(abs(dir.x),abs(dir.y))+rd); dir=clamp(dir*rc,-8.,8.)*uPx;
        vec3 A=.5*(texture(t,uv+dir*(1./3.-.5)).rgb+texture(t,uv+dir*(2./3.-.5)).rgb); vec3 B=A*.5+.25*(texture(t,uv-dir*.5).rgb+texture(t,uv+dir*.5).rgb); float lB=L(B); return (lB<mn||lB>mx)?A:B; }
      void main(){
        vec2 uv=vUv+uWeave;
        if(wave>0.) uv.x+=sin(uv.y*40.+uTime*30.)*.006*wave;
        vec3 c;
        if(zoomBlur>.001){ c=vec3(0.); for(int i=0;i<10;i++){ c+=texture(t,mix(uv,uZoomC,float(i)/10.*zoomBlur)).rgb; } c/=10.; }
        else c=fxaa(uv);
        vec3 bl=texture(b1,uv).rgb*.55+texture(b2,uv).rgb*.65+texture(b3,uv).rgb*.75;
        c=min(c,vec3(1.25)); c=min(c+bl*bloom*(1.-min(c,vec3(1.))*.35),vec3(1.12));
        // halation / diffusion filter
        // postcard memory (Dezaki-style still): painted, pastel hatching
        if(postcard>0.){
          // gouache-and-pastel still: dab-shaped averaging, tone steps, chalk hatching, heavier contour
          vec2 fl=texture(uNoise,uv*vec2(1.6,.9)).rg-.5; vec2 dr=normalize(fl+vec2(.02,.35)); vec3 q=vec3(0.); vec2 jt=(texture(uNoise,uv*vec2(3.2,1.8)).gr-.5)*.006;
          for(int i=-3;i<=3;i++) q+=texture(t,uv+jt+dr*float(i)*vec2(.0011,.002)).rgb; q/=7.;
          float l=L(q); float st=floor(l*8.+.5)/8.; q*=mix(1.,(st+.04)/(l+.04),.75);
          float ha=texture(uNoise,vec2(uv.x*1.78+uv.y,uv.y-uv.x*1.78)*vec2(5.5,.55)).b; float hb=texture(uNoise,uv*vec2(3.6,2.)).b;
          q+=vec3(1.,.93,.8)*smoothstep(.56,.72,ha)*.13*smoothstep(.1,.5,l); q*=.93+.14*hb; q=mix(vec3(l),q,1.18);
          float ed=0.; for(int i=0;i<4;i++){ vec2 o2=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*uPx*2.2; ed+=abs(L(texture(t,uv+jt+o2).rgb)-l); } q=mix(q,vec3(.07,.03,.09),smoothstep(.35,.9,ed)*.7);
          vec2 vp=vUv-.5; q=mix(q,q*vec3(1.05,.8,.62),smoothstep(.12,.5,dot(vp,vp)*1.6)*.6);
          c=mix(c,q,postcard); }
        float l=L(c);
        c=mix(vec3(l),c,sat);
        // faded print: warm highlights, slightly green-blue shadows, lifted black
        c*=mix(tint,vec3(1.),smoothstep(.82,1.02,max(c.r,max(c.g,c.b)))); c=mix(c,c*c*(3.-2.*c),.12);
        c=c*vec3(.985,.965,.925)+vec3(.022,.018,.034);
        if(bw>0.){ float k=smoothstep(.42,.5,L(c)); c=mix(c,vec3(k),bw); }
        if(impact>0.){ float k=smoothstep(.40,.46,L(c)); vec3 q=mix(vec3(.03,.0,.12),vec3(1.,.97,.85),k); q=mix(q,vec3(.9,.08,.05),step(.3,L(c))*step(L(c),.46)); c=mix(c,q,impact); }
        if(invert>0.) c=mix(c,1.-c,invert);
        vec2 p=vUv-.5; c*=1.-vig*dot(p,p)*.42;
        // grain & dust on 12fps film clock
        float fr=floor(uTime12*12.+.5);
        vec2 gp=floor(gl_FragCoord.xy/max(1.,uRes.y/900.));
        float gr=h1(gp+fr*17.3)-.5; float gc=texture(uNoise,vUv*vec2(6.4,3.6)*1.7+vec2(h1(vec2(fr,1.)),h1(vec2(fr,2.)))).a-.5;
        c+=(gr*.045+gc*.035)*grain*(1.1-l*.6);
        float du=h1(vec2(fr,9.)); if(du>.86){ vec2 dp=vec2(h1(vec2(fr,3.)),h1(vec2(fr,4.))); vec2 dd=(vUv-dp)*vec2(1.78,1.); float r=length(dd+.004*(texture(uNoise,vUv*8.).rg-.5)); c=mix(c,vec3(du>.93?.95:.08),smoothstep(.0035,.002,r)*.7*grain); }
        c=mix(c,flash,flashA); c=mix(c,fadeCol,fade);
        o=vec4(c,1.);
      }`, { t: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, uNoise: G.uNoise, uPx: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2() }, uTime: G.uTime, uTime12: G.uTime12, uZoomC: { value: this.post.zoomC }, uWeave: { value: new THREE.Vector2() }, ...Object.fromEntries(['flashA', 'invert', 'bw', 'impact', 'fade', 'sat', 'zoomBlur', 'postcard', 'grain', 'bloom', 'vig', 'wave'].map(k => [k, { value: 0 }])), flash: { value: this.post.flash }, fadeCol: { value: this.post.fadeCol }, tint: { value: this.post.tint } });
  }
  resize(w, h) {
    this.w = w; this.h = h;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const outH = Math.min(h * dpr, 1440), k = outH / h;
    this.r.setPixelRatio(1); this.r.setSize(Math.round(w * k), Math.round(h * k), false);
    const s = (dpr < 1.5 ? 1.4 : 1.1) * this.quality; let H = Math.round(Math.min(outH * s, 1700)), W = Math.round(H * w / h); this.W = W; this.H = H; this.outW = Math.round(w * k); this.outH = Math.round(h * k);
    for (const x of ['rtG', 'rtC', 'b1', 'b1b', 'b2', 'b2b', 'b3', 'b3b']) this[x]?.dispose();
    this.depth?.dispose();
    this.depth = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    this.rtG = new THREE.WebGLRenderTarget(W, H, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: this.depth });
    this.rtG.textures[0].minFilter = this.rtG.textures[0].magFilter = THREE.LinearFilter;
    this.rtC = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthTexture: this.depth });
    const B = d => new THREE.WebGLRenderTarget(Math.max(2, W / d | 0), Math.max(2, H / d | 0), { type: THREE.HalfFloatType, depthBuffer: false });
    this.b1 = B(4); this.b1b = B(4); this.b2 = B(10); this.b2b = B(10); this.b3 = B(26); this.b3b = B(26);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  pass(mat, rt) { this.quad.material = mat; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); }
  addShake(a) { this.shake = Math.min(1.6, this.shake + a); }
  render(dt) {
    const r = this.r; this.t += dt; G.uTime.value = this.t; G.uTime12.value = Math.floor(this.t * 12) / 12; r.info.reset();
    // camera shake (post-transform so callers can own the camera)
    this.shake *= Math.exp(-dt * 5.5);
    const cam = this.cam, sx = Math.sin(this.t * 71) * this.shake, sy = Math.sin(this.t * 89 + 1) * this.shake;
    cam.updateMatrixWorld();
    const keep = cam.quaternion.clone();
    if (this.shake > .002) { cam.rotateX(sy * .018); cam.rotateY(sx * .018); cam.rotateZ(sx * sy * .01); cam.updateMatrixWorld(); }
    // shadows
    const L = G.uLight.value, sc = this.shadowCam, z = this.shadowSize; sc.left = -z; sc.right = z; sc.top = z; sc.bottom = -z; sc.updateProjectionMatrix();
    sc.position.copy(this.shadowFocus).addScaledVector(L, 60); sc.lookAt(this.shadowFocus); sc.updateMatrixWorld(); sc.matrixWorldInverse.copy(sc.matrixWorld).invert();
    G.uShadowMat.value.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse);
    const bg = this.scene.background; this.scene.background = null;
    if (G.uShadowOn.value > .5) { this.scene.overrideMaterial = this.shadowMat; r.setRenderTarget(this.rtS); r.setClearColor(0xffffff, 1); r.clear(); const v = G.uShadowMap.value; G.uShadowMap.value = null; r.render(this.scene, sc); G.uShadowMap.value = v; this.scene.overrideMaterial = null; }
    // geometry
    r.setRenderTarget(this.rtG); r.setClearColor(G.uFogCol.value, 0); r.clear(); r.render(this.scene, cam);
    // composite
    const c = this.mComp.uniforms; c.tC.value = this.rtG.textures[0]; c.tG.value = this.rtG.textures[1]; c.uPx.value.set(1 / this.W, 1 / this.H); c.uLineW.value = this.H / 1080 * 2.0 * this.post.line;
    this.pass(this.mComp, this.rtC);
    // fx
    r.setRenderTarget(this.rtC); r.render(this.fx, cam);
    cam.quaternion.copy(keep);
    // bloom
    const br = this.mBright.uniforms; br.t.value = this.rtC.texture; br.uPx.value.set(1 / this.W, 1 / this.H); this.pass(this.mBright, this.b1);
    const bl = (src, tmp, dst, k) => { const u = this.mBlur.uniforms; u.t.value = src.texture; u.d.value.set(k / tmp.width, 0); this.pass(this.mBlur, tmp); u.t.value = tmp.texture; u.d.value.set(0, k / tmp.height); this.pass(this.mBlur, dst); };
    bl(this.b1, this.b1b, this.b1, 1); bl(this.b1, this.b2b, this.b2, 1.2); bl(this.b2, this.b3b, this.b3, 1.3);
    const f = this.mFinal.uniforms, P = this.post; f.t.value = this.rtC.texture; f.b1.value = this.b1.texture; f.b2.value = this.b2.texture; f.b3.value = this.b3.texture; f.uPx.value.set(1 / this.W, 1 / this.H); f.uRes.value.set(this.outW, this.outH);
    for (const k of ['flashA', 'invert', 'bw', 'impact', 'fade', 'sat', 'zoomBlur', 'postcard', 'grain', 'bloom', 'vig', 'wave']) f[k].value = P[k];
    const fr = Math.floor(this.t * 12); f.uWeave.value.set(Math.sin(fr * 1.7) * .00035, Math.sin(fr * 2.3 + 1) * .0005);
    this.pass(this.mFinal, null);
  }
}

// ---------- tiny async timeline helpers ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const ease = {
  lin: t => t, in: t => t * t * t, out: t => 1 - (1 - t) ** 3, io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, in2: t => t * t, out2: t => 1 - (1 - t) ** 2,
  back: t => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; }, snap: t => 1 - (1 - t) ** 6, inx: t => t ** 6,
};
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
