// What happens around Takeshi in the chute: Nagisa, who shares it for a moment on her way to the Swallow, and the pipe that bursts when the base is hit.
import { THREE, G, v3, clamp, lerp, smooth, fxMaterial } from './engine.js';
import { A } from './audio.js';
import { rnd } from './core.js';

// ---------- Nagisa: two drawings on a card that always faces the camera. 0 greets him, 1 turns off to the right ----------
let TEX = null;
export const loadSlide = () => TEX ??= new Promise((r, x) => new THREE.TextureLoader().load(new URL('../assets/img/nagisa_slide.webp', import.meta.url).href, t => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; r(TEX = t); }, undefined, x));
export function makeNagisaSlide() {
  const H = 2.1, m = new THREE.Mesh(new THREE.PlaneGeometry(H * 768 / 741, H), new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uTime12: G.uTime12, uLitTint: G.uLitTint, map: { value: TEX }, uK: { value: 0 } },
    vertexShader: 'out vec2 vUv; out float vZ; void main(){ vUv=uv; vec4 v=modelViewMatrix*vec4(position,1.); vZ=-v.z; gl_Position=projectionMatrix*v; }',
    // the hair flies: only the side of the drawing where it streams is stirred, twelve times a second
    fragmentShader: `uniform sampler2D map; uniform float uTime12,uK; uniform vec3 uLitTint; in vec2 vUv; in float vZ; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
      void main(){ vec2 p=vUv; float h=uK<.5?smoothstep(.68,.95,p.x):smoothstep(.34,.08,p.x); h*=smoothstep(.34,.5,p.y); float t=uTime12*15.; p+=vec2(sin(p.y*17.+t),sin(p.x*21.-t*1.2)*1.3)*.011*h; p=clamp(p,.004,.996);
        vec4 c=texture(map,vec2((p.x+1.-uK)*.5,p.y)); if(c.a<.5) discard; o0=vec4(c.rgb*uLitTint,0.); o1=vec4(0.,0.,1.37,vZ); }`,
  })); m.frustumCulled = false; m.visible = false; return m;
}
// where she is when her way along the chute is s: out of the first side tube, along the right wall, into the second
export function nagisaAt(C, s, th) {
  const [a, b] = C.sides, f = C.frame(s), d = f.up.clone().multiplyScalar(-Math.cos(th)).addScaledVector(f.side, Math.sin(th)), M = f.c.clone().addScaledVector(d, C.R - .12), n = d.negate();
  const q = s < 80 ? a : b, x = (s < 80 ? a.s0 - s : s - b.s0) / Math.cos(.4); if (x <= 0) return { p: M, n };
  const F = q.o.clone().addScaledVector(q.a, x).addScaledVector(q.up, -(q.r - .12)), w = smooth(x / 6.5); return { p: M.lerp(F, w), n: n.lerp(q.up, w).normalize() };
}

// ---------- steam: a jet from a burst pipe overhead down to the lane ----------
const CONE = `uniform float uA; float N(vec2 p){ return texture(uNoise,p).g; }
  void main(){ float y=1.-vUv.y, x=(vUv.x-.5)*2., w=mix(.13,.92,pow(y,.8)), t=uTime; float n=N(vec2(x*.22+.3,y*.34-t*1.5))*.55+N(vec2(x*.7,y*1.1-t*2.4))*.45; float d=abs(x)/w; float a=1.-smoothstep(.45+n*.5,.62+n*.5,d); a*=smoothstep(0.,.03,y)*(1.-smoothstep(.93,1.,y)*.4)*uA; if(a<.01) discard;
    float s=step(.52,n+.16*(1.-d)); o=vec4(mix(vec3(.70,.78,.95),vec3(1.,1.,1.),s),a*(.72+.22*s)); }`;
export function makeJet(C, s, th, fx) {
  const top = th > 0 ? 2.62 : -2.62, at = (a, r) => { const f = C.frame(s); return f.c.clone().addScaledVector(f.up, -Math.cos(a) * r).addScaledVector(f.side, Math.sin(a) * r); }, p = at(top, C.R - .2), q = at(th, C.R - .05), dir = q.clone().sub(p), L = dir.length(), g = new THREE.Group(), u = { uA: { value: 0 } };
  const y = dir.clone().normalize().negate(), f = C.frame(s), x = f.t.clone().cross(y).normalize(); for (const k of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, L), fxMaterial(CONE, u, { add: false })); m.material.uniforms.uA = u.uA; m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(k ? f.t : x, y, k ? x.clone().negate() : f.t)); m.frustumCulled = false; m.renderOrder = 3 - k; g.add(m); }
  g.position.copy(p).add(q).multiplyScalar(.5); g.visible = false; fx.root.add(g); let acc = 0;
  return { s, th, p, q, g, on: false, hit: false, burst() { this.on = true; g.visible = true; fx.explosion(p, 1.1, { dur: .5 }); fx.sparks(p, 16, '#ffd070', 9, .5, .9); fx.debris(p, 6, { col: ['#d9482c', '#d99a28', '#2a2f6e'], sp: 5, size: .07, floor: q.y }); A.sfx('hit', .5, 1.4); A.sfx('acid', .7, 1.7); },
    up(dt) { if (!this.on) return; u.uA.value = lerp(u.uA.value, 1, 1 - Math.exp(-9 * dt)); acc += dt; if (acc > .07) { acc = 0; fx.dust(q.clone().add(v3(rnd(.5), .1, rnd(.5))), 1, .55, '#eef3ff', .45, 2.2); } }, off() { g.parent?.remove(g); g.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); } };
}
