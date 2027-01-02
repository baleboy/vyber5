// What happens around Takeshi in the chute: Nagisa, who shares it for a moment on her way to the Swallow, and the pipe that bursts when the base is hit.
import { THREE, G, v3, clamp, lerp, smooth, fxMaterial } from './engine.js';
import { A } from './audio.js';
import { rnd } from './core.js';

// ---------- Nagisa: drawings on cards that always face the camera ----------
const IMG = n => new URL('../assets/img/' + n, import.meta.url).href, TEX = {};
const pic = n => new Promise((r, x) => new THREE.TextureLoader().load(IMG(n), t => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; r(t); }, undefined, x));
export const loadSlide = async () => { [TEX.slide, TEX.run] = await Promise.all([pic('nagisa_slide.webp'), pic('nagisa_run.webp'), new Promise(r => { const m = new Image(); m.onload = m.onerror = r; m.src = IMG('nagisa_tease.webp'); })]); };
// hair: the part of the drawing that streams, stirred twelve times a second
const card = (map, n, w, h, hair) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uTime12: G.uTime12, uLitTint: G.uLitTint, map: { value: map }, uK: { value: 0 }, uN: { value: n }, uFlip: { value: 0 } },
  vertexShader: 'out vec2 vUv; out float vZ; void main(){ vUv=uv; vec4 v=modelViewMatrix*vec4(position,1.); vZ=-v.z; gl_Position=projectionMatrix*v; }',
  fragmentShader: `uniform sampler2D map; uniform float uTime12,uK,uN,uFlip; uniform vec3 uLitTint; in vec2 vUv; in float vZ; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
    void main(){ vec2 p=vUv; if(uFlip>.5) p.x=1.-p.x; float h=${hair}, t=uTime12*15.; p+=vec2(sin(p.y*17.+t),sin(p.x*21.-t*1.2)*1.3)*.011*h; p=clamp(p,.004,.996);
      vec4 c=texture(map,vec2((p.x+uK)/uN,p.y)); if(c.a<.5) discard; o0=vec4(c.rgb*uLitTint,0.); o1=vec4(0.,0.,1.37,vZ); }`,
})); m.frustumCulled = false; m.visible = false; m.show = (k, flip = 0) => { m.visible = true; m.material.uniforms.uK.value = k; m.material.uniforms.uFlip.value = flip; }; return m; };

// ---------- the race: down the corridor side by side, into the twin chutes, and on to the split ----------
// s is how far she is along the chute, counted from its mouth; before it she is still running
export class Race {
  constructor(X, C, D0) {
    this.X = X; this.C = C; this.D0 = D0; this.g = new THREE.Group(); X.root.add(this.g);
    this.run = card(TEX.run, 5, 2.39, 3.36, 'smoothstep(.5,.75,p.x)*smoothstep(.62,.72,p.y)*step(uK,3.5)'); this.sit = card(TEX.slide, 2, 2.1 * 768 / 741, 2.1, '(uK>.5?smoothstep(.68,.95,p.x):smoothstep(.34,.08,p.x))*smoothstep(.34,.5,p.y)');
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), fxMaterial('void main(){ float d=length(vUv-.5)*2.; if(d>1.) discard; o=vec4(.07,.07,.22,.42*(1.-smoothstep(.75,.95,d))); }', {}, { add: false })); this.blob.rotation.x = -Math.PI / 2; this.blob.visible = false; this.g.add(this.run, this.sit, this.blob); this.s = null; this.v = 11; this.ph = 0; this.pace = 24; this.me0 = null; this.mv = 11; this.first = null;
  }
  start(me) { this.s = me - 7.5; }
  get gap() { return this.s - this.me0; }
  // me: how far he is, on the same scale
  tick(dt, me) {
    if (dt > 0 && this.me0 !== null) this.mv = lerp(this.mv, clamp((me - this.me0) / dt, 0, 60), 1 - Math.exp(-8 * dt)); this.me0 = me; if (this.s === null || this.done) return; const { C, D0, X } = this, cam = X.e.cam.position, T = C.twin;
    // a fair opponent: her own pace, and a rope between the two that keeps the race close
    const d = this.gap, sliding = this.s > 1.2; if (sliding) this.pace = lerp(this.pace, 42.5, 1 - Math.exp(-.42 * dt));
    this.v = lerp(this.v, sliding ? this.pace - d * (d < -1.6 ? 2.2 : d > 4 ? 1.4 : .22) : clamp(12.1 - d * (d < -2.5 ? 1.1 : .55), 7, 18), 1 - Math.exp(-6 * dt)); this.s += this.v * dt; const s = this.s, c = this.C.frame(0).c;
    this.run.visible = this.sit.visible = this.blob.visible = false; if (s > T.end - 4) { this.done = true; return; }
    const face = (m, p, up) => { m.position.copy(p); m.up.copy(up); m.lookAt(cam); }, UP = v3(0, 1, 0), x = D0.x - T.gap(0);
    if (s < -1.9) { this.ph += this.v * dt / 1.5; const k = Math.floor(this.ph) % 4; this.run.show(k); const p = v3(x, D0.y + 1.72 + (k % 2 ? .12 : 0), D0.z + s), q = cam.clone(); q.y = p.y; this.run.position.copy(p); this.run.up.copy(UP); this.run.lookAt(q); this.blob.visible = true; this.blob.position.set(x, D0.y + .04, D0.z + s); if (k !== this.k0) { this.k0 = k; if (k % 2 === 0) { A.sfx('step', .14, 2.3); X.fx.dust(v3(x, D0.y + .06, D0.z + s - .3), 1, .24, '#cfd8f0', .3, .5); } } }
    else if (s < 1.6) { const q = clamp((s + 1.9) / 3.5); if (!this.hung) { this.hung = true; A.sfx('clunk', .5, 1.7); A.sfx('swing', .5, 1.2); } this.run.show(4); const p = v3(x, D0.y + 3.42 - 1.62 - Math.sin(Math.PI * clamp(q * 1.1)) * -.15 - smooth((q - .7) / .3) * .7, D0.z + s), w = cam.clone(); w.y = p.y; this.run.position.copy(p); this.run.up.copy(UP); this.run.lookAt(w); }
    else { const f = C.frame(s), th = C.line(s) + Math.sin(s * .09) * .06, n = f.up.clone().multiplyScalar(Math.cos(th)).addScaledVector(f.side, -Math.sin(th)), P = T.at(s, f).addScaledVector(n, -(C.R - .12)), up = n.clone().lerp(X.e.cam.up, .4).normalize();
      const hi = this.first === 'nagisa' ? s > 92 : d > .4 && s > 15 && s < 44; this.sit.show(hi ? 1 : 0, hi || s > T.to - 5 ? 0 : 1); face(this.sit, P.clone().addScaledVector(up, .92), up); if (Math.random() < dt * 20) X.fx.sparks(P, 2, '#ffd060', 4, .25, .4); }
  }
  hide() { this.done = true; this.g.parent?.remove(this.g); this.g.children.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); }
}
// her verdict on his acrobatics: a speech balloon
export function showoff(ui) {
  const d = document.createElement('div'); d.className = 'balloon'; d.innerHTML = `<svg viewBox="0 0 300 150" preserveAspectRatio="none"><path d="M92 12C170 -4 296 6 294 70C292 132 190 146 118 134C104 132 92 128 84 122L40 134L60 104C34 74 42 24 92 12Z"/></svg><img src="${IMG('nagisa_tease.webp')}" alt=""><b>SHOW-OFF!</b><i>目立ちたがり屋！</i>`; ui.root.append(d); setTimeout(() => d.remove(), 2300); A.sfx('ok', .8, 1.35);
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
