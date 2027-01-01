// Effects animation: hand-drawn style explosions, optical beams, lightning, speed-line backdrops.
import { THREE, G, fxMaterial, v3, clamp, lerp, smooth, ease, celMaterial, paintMaterial } from './engine.js';
import { plate, Kit, paint } from './geo.js';
const C = c => new THREE.Color(c);
const PG = new THREE.PlaneGeometry(1, 1);

export const BB_VERT = `out vec2 vUv; out vec3 vW; uniform float uRot; void main(){ vUv=uv; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); float sx=length(modelMatrix[0].xyz), sy=length(modelMatrix[1].xyz); vec2 p=position.xy*vec2(sx,sy); float cs=cos(uRot),sn=sin(uRot); p=mat2(cs,sn,-sn,cs)*p; c.xy+=p; vW=vec3(0.); gl_Position=projectionMatrix*c; }`;

const EXPL = `uniform float uK,uSeed,uSmoke,uPal; 
vec4 N(vec2 p){ return texture(uNoise,p); }
void main(){ vec2 p=(vUv-.5)*2.; float k=floor(uK*14.+.001)/14.; // drawn on twos
  float a=atan(p.y,p.x), r=length(p);
  vec2 q=p*.16+uSeed; float puff=N(q*1.1+vec2(0.,-k*.16)).r*.55+N(q*2.6+vec2(0.,-k*.3)).r*.3+N(q*1.7+.4).g*.22;
  float lob=abs(sin(a*3.5+uSeed*9.+puff*5.))*.10+abs(sin(a*6.+uSeed*17.-puff*4.))*.07;
  float R=mix(.18,.86,1.-pow(1.-k,3.2)); float d=r+ (puff-.5)*.42 + lob*.8 - lob*.2; d/=R;
  if(d>1.) discard;
  float heat=1.-d*.55-k*1.15+ (puff-.5)*.9; 
  // burning away
  float hole=N(p*.22+uSeed*2.).g+N(p*.6-uSeed).r*.4; if(k>.55&&hole>mix(1.35,.32,(k-.55)/.45)) discard;
  vec3 c; float g=0.;
  vec3 w=vec3(1.,.99,.9),y=vec3(1.,.86,.28),og=vec3(.98,.5,.1),rd=vec3(.8,.16,.09),dk=vec3(.23,.12,.17),dk2=vec3(.36,.24,.27);
  if(uPal>.5&&uPal<1.5){ y=vec3(.85,1.,.4); og=vec3(.45,.85,.2); rd=vec3(.12,.45,.2); dk=vec3(.1,.16,.2); dk2=vec3(.18,.28,.26);} 
  if(uPal>1.5){ y=vec3(.7,.95,1.); og=vec3(.35,.65,1.); rd=vec3(.2,.28,.8); dk=vec3(.14,.12,.35); dk2=vec3(.3,.3,.6);} 
  if(heat>.62){c=w;g=1.1;} else if(heat>.38){c=y;g=.75;} else if(heat>.12){c=og;g=.4;} else if(heat>-.12){c=rd;g=.12;} else { c=N(q*2.2+.2).r>.52?dk2:dk; if(uSmoke<.5) discard; }
  float ed=smoothstep(.95,.975,d); c=mix(c,vec3(.12,.04,.07),ed*step(heat,.38)); // ink line
  o=vec4(c,1.); }`;

// explosion needs separate glow → write through alpha trick: normal blend colour, then a second additive glow quad
export class FX {
  constructor(engine) { this.e = engine; this.root = new THREE.Group(); engine.fx.add(this.root); this.cel = new THREE.Group(); engine.scene.add(this.cel); this.list = []; }
  clear() { this.gn = 0; for (const f of this.list) f.kill?.(); this.list = []; this.root.clear(); this.cel.clear(); G.uFlashCol.value.setRGB(0, 0, 0); }
  add(o) { this.list.push(o); return o; }
  update(dt) {
    G.uFlashCol.value.multiplyScalar(Math.exp(-dt * 9));
    for (let i = this.list.length - 1; i >= 0; i--) { const f = this.list[i]; if (f.up(dt) === false || f.dead) { f.kill?.(); this.list.splice(i, 1); } }
  }
  mesh(geo, mat, par = this.root) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; par.add(m); return m; }
  timed(dur, obj, fn, end) { let t = 0; return this.add({ up: dt => { t += dt; const k = t / dur; if (k >= 1) return false; fn(k, t, dt); }, kill: () => { (Array.isArray(obj) ? obj : [obj]).forEach(o => { o.parent?.remove(o); o.geometry !== PG && o.geometry?.dispose?.(); o.material?.dispose?.(); }); end?.(); } }); }
  light(col, pos, r = 30) { G.uFlashCol.value.set(col); G.uFlashPos.value.copy(pos); G.uFlashR.value = r; }

  explosion(p, size = 4, { dur = .85, pal = 0, smoke = 1, light = true, delay = 0 } = {}) {
    const go = () => {
      const m = this.mesh(PG, fxMaterial(EXPL, { uK: { value: 0 }, uSeed: { value: Math.random() * 7 }, uSmoke: { value: smoke }, uPal: { value: pal }, uRot: { value: Math.random() * 6 } }, { add: false, vert: BB_VERT })); m.position.copy(p); m.scale.setScalar(size * 2.2); m.renderOrder = 5;
      const gl = this.glow(p, size * 3.2, pal === 1 ? '#a8ff50' : pal === 2 ? '#70b8ff' : '#ff9a3c', dur * .5, .62 / (1 + (this.gn ?? 0) * .8)); this.gn = (this.gn ?? 0) + 1; this.after(dur * .5, () => { this.gn--; });
      if (light) this.light(pal === 1 ? '#9fe060' : pal === 2 ? '#88b8ff' : '#ffb060', p, size * 6);
      this.timed(dur, m, k => { m.material.uniforms.uK.value = k; m.position.y += .012 * size * (k > .4 ? 1 : 0); });
    };
    if (delay) this.after(delay, go); else go();
  }
  after(t, f) { this.add({ up: dt => { t -= dt; if (t <= 0) { f(); return false; } } }); }
  glow(p, size, col, dur = .3, a = 1) {
    const m = this.mesh(PG, fxMaterial(`uniform vec3 uC; uniform float uA; void main(){ float r=length(vUv-.5)*2.; float g=pow(max(0.,1.-r),2.2)*uA; o=vec4(uC*g,g*.6); }`, { uC: { value: C(col) }, uA: { value: a }, uRot: { value: 0 } }, { vert: BB_VERT, depthTest: false })); m.position.copy(p); m.scale.setScalar(size); m.renderOrder = 6;
    if (dur) this.timed(dur, m, k => { m.material.uniforms.uA.value = a * (1 - k) ** 1.5; }); return m;
  }
  // four-point anime glint
  glint(p, size = 3, col = '#ffffff', dur = .5) {
    const m = this.mesh(PG, fxMaterial(`uniform vec3 uC; uniform float uA; void main(){ vec2 p=(vUv-.5)*2.; float a=max(0.,1.-abs(p.x))*max(0.,1.-abs(p.y)); float s=.012/(abs(p.x)+.012)*pow(max(0.,1.-abs(p.y)),2.)+.012/(abs(p.y)+.012)*pow(max(0.,1.-abs(p.x)),2.); vec2 q=mat2(.707,.707,-.707,.707)*p*1.9; if(abs(q.x)<1.&&abs(q.y)<1.) s+=.4*(.012/(abs(q.x)+.012)*pow(max(0.,1.-abs(q.y)),2.)+.012/(abs(q.y)+.012)*pow(max(0.,1.-abs(q.x)),2.)); float c=smoothstep(.22,.0,length(p)); float g=(s*1.4+c*1.4)*uA; o=vec4(mix(uC,vec3(1.),clamp(g-.5,0.,1.))*g,g); }`, { uC: { value: C(col) }, uA: { value: 1 }, uRot: { value: 0 } }, { vert: BB_VERT, depthTest: false })); m.position.copy(p); m.renderOrder = 9;
    this.timed(dur, m, k => { m.scale.setScalar(size * (.3 + Math.sin(Math.min(1, k * 1.2) * Math.PI) * 1)); m.material.uniforms.uRot.value = k * .9; m.material.uniforms.uA.value = 1 - k * k; }); return m;
  }
  ring(p, size = 6, col = '#fff2c0', dur = .5, { flat = true, w = .12 } = {}) {
    const m = this.mesh(PG, fxMaterial(`uniform vec3 uC; uniform float uK,uWd; void main(){ float r=length(vUv-.5)*2.; float e=mix(.15,.96,1.-pow(1.-uK,2.5)); float n=texture(uNoise,vec2(atan(vUv.y-.5,vUv.x-.5)*.6,uK*.3)).g; float b=smoothstep(uWd*(1.-uK)*(.6+n),0.,abs(r-e)); o=vec4(uC*b,b*.7)*(1.-uK); }`, { uC: { value: C(col) }, uK: { value: 0 }, uWd: { value: w * 2 }, uRot: { value: 0 } }, flat ? {} : { vert: BB_VERT })); m.position.copy(p); m.scale.setScalar(size * 2); if (flat) m.rotation.x = -Math.PI / 2;
    this.timed(dur, m, k => { m.material.uniforms.uK.value = k; }); return m;
  }
  sparks(p, n = 14, col = '#ffe08a', sp = 16, dur = .5, len = 1.2) {
    const g = new THREE.BufferGeometry(), P = new Float32Array(n * 18); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const uv = new Float32Array(n * 12); for (let i = 0; i < n; i++) uv.set([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1], i * 12); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = this.mesh(g, fxMaterial(`uniform vec3 uC; uniform float uA; void main(){ float w=1.-abs(vUv.x-.5)*2.; float g=smoothstep(0.,.5,w)*uA; o=vec4(mix(uC,vec3(1.),w*.6)*g,g*.9); }`, { uC: { value: C(col) }, uA: { value: 1 } }));
    const S = Array.from({ length: n }, () => ({ v: v3(Math.random() - .5, Math.random() - .35, Math.random() - .5).normalize().multiplyScalar(sp * (.4 + Math.random())), p: p.clone() })), cam = this.e.cam, a = v3(), b = v3(), s = v3(), dir = v3();
    this.timed(dur, m, (k, t, dt) => { S.forEach((q, i) => { q.v.y -= 22 * dt; q.p.addScaledVector(q.v, dt); dir.copy(q.v).normalize(); b.copy(q.p).addScaledVector(dir, -len * (1 - k)); s.subVectors(cam.position, q.p).cross(dir).normalize().multiplyScalar(.07 * (1 - k * .5) * Math.max(1, len)); P.set([q.p.x - s.x, q.p.y - s.y, q.p.z - s.z, q.p.x + s.x, q.p.y + s.y, q.p.z + s.z, b.x, b.y, b.z, b.x, b.y, b.z, b.x, b.y, b.z, b.x, b.y, b.z], i * 18); }); g.attributes.position.needsUpdate = true; m.material.uniforms.uA.value = 1.2 - k; });
  }
  debris(p, n = 8, { col = ['#8a8494', '#4a4458'], sp = 12, size = .5, dur = 1.6, floor = 0 } = {}) {
    this._mats ??= {}; const key = col.join(); const mat = this._mats[key] ??= (() => { const k = new Kit(); k.add('root', new THREE.DodecahedronGeometry(1, 0).deleteAttribute('uv'), paint(col[0], col[1])); k.bake(); return k.root.children[0]; })();
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(mat.geometry, mat.material); m.layers.enable(1); m.scale.set(size * (.3 + Math.random()), size * (.3 + Math.random() * .7), size * (.3 + Math.random())); m.position.copy(p); this.cel.add(m); const v = v3((Math.random() - .5) * 2, Math.random() * 1.5 + .2, (Math.random() - .5) * 2).multiplyScalar(sp * (.4 + Math.random() * .6)), r = v3(Math.random() * 9, Math.random() * 9, 0); let t = 0, st = 0;
      this.add({ up: dt => { t += dt; v.y -= 26 * dt; m.position.addScaledVector(v, dt); st += dt; if (st > 1 / 12) { m.rotation.x += r.x * st; m.rotation.y += r.y * st; st = 0; } if (m.position.y < floor && v.y < 0) { v.y *= -.35; v.x *= .5; v.z *= .5; } return t < dur; }, kill: () => this.cel.remove(m) }); }
  }
  dust(p, n = 6, size = 2.5, col = '#d8c4a0', dur = 1, spread = 3) {
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random(), m = this.mesh(PG, fxMaterial(`uniform float uK,uSeed; uniform vec3 uC; void main(){ vec2 p=(vUv-.5)*2.; float k=floor(uK*10.)/10.; float n=texture(uNoise,p*.2+uSeed).r*.6+texture(uNoise,p*.5+uSeed).r*.3; float d=length(p)+(n-.45)*.7; if(d>.8) discard; float h=texture(uNoise,p*.3-uSeed).g+texture(uNoise,p*.7).r*.3; if(h>mix(1.4,.25,k)) discard; vec3 c=n+p.y*.35>.42?uC:uC*vec3(.68,.62,.72); o=vec4(c,.94); }`, { uK: { value: 0 }, uSeed: { value: Math.random() * 9 }, uC: { value: C(col) }, uRot: { value: Math.random() * 6 } }, { add: false, vert: BB_VERT })); m.position.copy(p); m.renderOrder = 3; const s = size * (.7 + Math.random() * .6);
      this.timed(dur * (.7 + Math.random() * .5), m, k => { const q = 1 - (1 - k) ** 2.5; m.position.set(p.x + Math.cos(a) * spread * q, p.y + size * .3 * q, p.z + Math.sin(a) * spread * q); m.scale.setScalar(s * (.5 + q)); m.material.uniforms.uK.value = k; }); }
  }
  // straight optical beam with ragged hot core
  beam(from, to, w, { col = '#ff5a20', core = '#fff6d8', dur = 0, zig = .0 } = {}) {
    const m = this.mesh(new THREE.PlaneGeometry(1, 1), fxMaterial(`uniform vec3 uC,uC2; uniform float uA,uLen,uZig,uHead; void main(){ float x=vUv.x*uLen; float n=texture(uNoise,vec2(x*.035-uTime12*3.1,.3+uTime12)).b-.5; float n2=texture(uNoise,vec2(x*.11-uTime12*5.7,.7)).b-.5; float y=(vUv.y-.5)*2.+ (n*.25+n2*.12)*uZig; float e=1.-smoothstep(uHead-.02,uHead,vUv.x); float a=abs(y); float core=1.-smoothstep(.26+n2*.1,.34+n2*.1,a); float mid=1.-smoothstep(.5+n*.14,.56+n*.14,a); float ha=pow(max(0.,1.-a),1.6)*.55; vec3 c=uC*ha+mix(uC,uC2,.35)*mid*.75+uC2*core; float g=(ha+mid*.6+core)*uA*e; o=vec4(c*uA*e,g*.75); }`, { uC: { value: C(col) }, uC2: { value: C(core) }, uA: { value: 1 }, uLen: { value: 1 }, uZig: { value: zig }, uHead: { value: 1.02 } }));
    m.renderOrder = 7; const o = { m, from: from.clone(), to: to.clone(), w, a: 1, head: 1.02 }, cam = this.e.cam, d = v3(), s = v3(), n = v3();
    const lay = () => { d.subVectors(o.to, o.from); const L = d.length(); d.normalize(); n.copy(o.from).lerp(o.to, .5); s.subVectors(cam.position, n).normalize(); const y = v3().crossVectors(s, d).normalize(), z = v3().crossVectors(d, y); m.matrixAutoUpdate = false; m.matrix.makeBasis(d.clone().multiplyScalar(L), y.multiplyScalar(o.w * 2), z).setPosition(n); m.material.uniforms.uLen.value = L; m.material.uniforms.uA.value = o.a; m.material.uniforms.uHead.value = o.head; };
    let t = 0; o.up = dt => { t += dt; o.tick?.(t, dt); lay(); if (dur && t > dur) return false; }; o.kill = () => { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); }; o.end = () => { o.dead = true; }; lay(); return this.add(o);
  }
  // redrawn-every-frame lightning
  bolt(from, to, { col = '#8fd0ff', w = .28, segs = 8, amp = 1.4, dur = .5, forks = 2, end = null } = {}) {
    const mk = (n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 18), 3)); const uv = new Float32Array(n * 12); for (let i = 0; i < n; i++) uv.set([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1], i * 12); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return this.mesh(g, fxMaterial(`uniform vec3 uC; uniform float uA; void main(){ float a=abs(vUv.x-.5)*2.; float c=1.-smoothstep(.2,.25,a); float md=1.-smoothstep(.46,.52,a); float h=pow(1.-a,2.)*.22; vec3 q=uC*(h+md*.8)+vec3(1.)*c; o=vec4(q*uA,(h*.3+md*.12+c*.2)*uA); }`, { uC: { value: C(col) }, uA: { value: 1 } })); };
    const N = 1 + forks, ms = Array.from({ length: N }, () => mk(segs)); const o = { from: from.clone(), to: to.clone(), a: 1 }; let t = 0, ac = 1, cam = this.e.cam;
    const draw = () => ms.forEach((m, f) => { const P = m.geometry.attributes.position.array, A = o.from.clone(), B = o.to.clone(); if (f) { const k = .15 + Math.random() * .6; A.lerp(o.to, k); B.lerp(o.from, Math.random() * .3).add(v3((Math.random() - .5) * 9, (Math.random() - .5) * 6, (Math.random() - .5) * 9)); } const d = v3().subVectors(B, A), pts = [], am = Math.min(amp, d.length() * .11); for (let i = 0; i <= segs; i++) { const p = A.clone().addScaledVector(d, i / segs); if (i && i < segs) p.add(v3((Math.random() - .5), (Math.random() - .5), (Math.random() - .5)).multiplyScalar(am * 2)); pts.push(p); }
      const W = w * (f ? .55 : 1) * 2; const nr = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(segs, i + 1)]; return v3().subVectors(b, a).cross(v3().subVectors(cam.position, p)).normalize().multiplyScalar(W * (f ? 1 - i / segs : 1)); });
      for (let i = 0; i < segs; i++) { const a = pts[i], b = pts[i + 1], x = nr[i], y = nr[i + 1]; P.set([a.x - x.x, a.y - x.y, a.z - x.z, a.x + x.x, a.y + x.y, a.z + x.z, b.x - y.x, b.y - y.y, b.z - y.z, a.x + x.x, a.y + x.y, a.z + x.z, b.x + y.x, b.y + y.y, b.z + y.z, b.x - y.x, b.y - y.y, b.z - y.z], i * 18); } m.geometry.attributes.position.needsUpdate = true; m.material.uniforms.uA.value = o.a * (Math.random() < .15 ? .3 : 1); });
    o.up = dt => { t += dt; ac += dt; if (ac > 1 / 15) { ac = 0; draw(); } if (t > dur) return false; }; o.kill = () => { ms.forEach(m => { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); }); end?.(); }; o.end = () => o.dead = true; draw(); return this.add(o);
  }
  // sword arc
  slash(center, R, { a0 = 2.4, a1 = -1.0, tilt = [0, 0, 0], col = '#bfe8ff', dur = .4, w = .35 } = {}) {
    const g = new THREE.RingGeometry(R * (1 - w), R, 60, 1, 0, Math.PI * 2); const m = this.mesh(g, fxMaterial(`uniform vec3 uC; uniform float uK,uA0,uA1,uW; void main(){ vec2 p=(vUv-.5)*2.; float r=length(p), a=atan(p.y,p.x); float head=mix(uA0,uA1,min(1.,uK*2.4)); float t=(a-head)/(uA0-uA1); if(a<head-.0&&uA0>uA1) discard; if(a>uA0) discard; float tail=mix(1.,.0,smoothstep(0.,1.,t))*(1.-smoothstep(.4,1.,uK)); float e=(r-(1.-uW))/uW; float th=smoothstep(1.-tail,1.-tail+.12,e); float g=th*(1.-smoothstep(.93,1.,e)*.0); o=vec4(mix(uC,vec3(1.),smoothstep(.5,.95,e))*g*1.2,g); }`, { uC: { value: C(col) }, uK: { value: 0 }, uA0: { value: a0 }, uA1: { value: a1 }, uW: { value: w } }, { depthTest: false })); m.position.copy(center); m.rotation.set(...tilt); m.renderOrder = 8; this.timed(dur, m, k => { m.material.uniforms.uK.value = k; }); return m;
  }
  // jet flame cone attached to an object
  flame(parent, { p = [0, 0, 0], r = [0, 0, 0], len = 3, w = .5, col = '#ff8a30', core = '#fff4c8' } = {}) {
    const g = new THREE.PlaneGeometry(1, 1); g.translate(0, -.5, 0); const mat = fxMaterial(`uniform vec3 uC,uC2; uniform float uA; void main(){ float y=1.-vUv.y; float n=texture(uNoise,vec2(vUv.x*.3+uTime12*1.7,y*.3-uTime12*4.)).g; float w=(1.-y)*(.75+.25*n)+.0; float a=abs(vUv.x-.5)*2.; float L=.7+.3*n; if(y>L) discard; float b=1.-smoothstep(w*.75,w,a); float c=1.-smoothstep(w*.3,w*.42,a+y*.25); vec3 q=uC*b*.85+uC2*c; o=vec4(q*uA,(b*.5+c)*uA); }`, { uC: { value: C(col) }, uC2: { value: C(core) }, uA: { value: 1 } }); const h = new THREE.Group(); h.position.set(...p); h.rotation.set(...r); const o = { h, a: 1, len, w };
    const ms = [0, Math.PI / 2].map(a => { const m = new THREE.Mesh(g, mat); m.rotation.y = a; m.frustumCulled = false; m.renderOrder = 7; this.root.add(m); return m; }); parent.add(h);
    o.up = () => { h.updateWorldMatrix(true, false); const vis = o.a > .01 && isVis(h); ms.forEach((m, i) => { m.visible = vis; m.matrixAutoUpdate = false; m.matrix.copy(h.matrixWorld).multiply(new THREE.Matrix4().makeRotationY(i * Math.PI / 2)).scale(new THREE.Vector3(o.w * 2, o.len * (.9 + Math.random() * .2), 1)); }); mat.uniforms.uA.value = o.a; if (!h.parent) return false; }; o.kill = () => { ms.forEach(m => m.parent?.remove(m)); h.parent?.remove(h); }; return this.add(o);
  }
  // smoke column (painted) for burning city
  smokeColumn(p, h = 30, w = 6, col = '#3a2c3c', fire = true) {
    const m = this.mesh(PG, fxMaterial(`uniform vec3 uC; uniform float uSeed,uFire; void main(){ float t=floor(uTime*8.)/8.; vec2 u=vUv; float y=u.y; float sway=(texture(uNoise,vec2(uSeed,y*.35-t*.05)).r-.5)*.5*y+y*y*.22; float x=(u.x-.38-sway)*2.; float n=texture(uNoise,vec2(x*.16+uSeed,y*.55-t*.09)).g*.6+texture(uNoise,vec2(x*.3-uSeed,y*1.3-t*.16)).g*.4; float w=.12+y*.42; float d=abs(x)/w+(n-.5)*1.1; if(d>.9||y>.98-n*.3) discard; float a=smoothstep(1.,.45,y); vec3 c=n+x*-.3>.5?uC*1.75+vec3(.1,.04,.03):uC; if(uFire>.5&&y<.16&&n>.42+y*2.2) { c=n>.6?vec3(1.,.85,.35):vec3(.95,.4,.1);} c=mix(c,uC*1.3+vec3(.45,.15,.08),smoothstep(.22,.0,y)*.6*uFire); o=vec4(c,a*.97); }`, { uC: { value: C(col) }, uSeed: { value: Math.random() * 9 }, uFire: { value: fire ? 1 : 0 }, uRot: { value: 0 } }, { add: false, vert: BB_VERT })); m.position.set(p.x, p.y + h / 2, p.z); m.scale.set(w * 2.4, h, 1); m.renderOrder = -5; return m;
  }
  // particles that converge onto a point (charge up)
  charge(getP, { col = '#ffe08a', r = 6, dur = 1, n = 26, size = 5 } = {}) {
    const P0 = Array.from({ length: n }, () => ({ d: v3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(r * (.6 + Math.random() * .6)), t: Math.random() })); const g = new THREE.BufferGeometry(), P = new Float32Array(n * 18), uv = new Float32Array(n * 12); for (let i = 0; i < n; i++) uv.set([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1], i * 12); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = this.mesh(g, fxMaterial(`uniform vec3 uC; void main(){ float w=1.-abs(vUv.x-.5)*2.; o=vec4(mix(uC,vec3(1.),w*.5)*w,w*.8); }`, { uC: { value: C(col) } }, { depthTest: false })); m.renderOrder = 8; const gl = this.glow(getP(), .1, col, 0, 1), cam = this.e.cam;
    this.timed(dur, [m, gl], (k, t) => { const c = getP(); P0.forEach((q, i) => { const s = (q.t + t * 1.8) % 1, a = c.clone().addScaledVector(q.d, (1 - s) ** 1.4), b = c.clone().addScaledVector(q.d, Math.min(1, (1 - s) ** 1.4 + .22 * (1 - s))), n2 = v3().subVectors(b, a).cross(v3().subVectors(cam.position, a)).normalize().multiplyScalar(.05 + .05 * s); P.set([a.x - n2.x, a.y - n2.y, a.z - n2.z, a.x + n2.x, a.y + n2.y, a.z + n2.z, b.x, b.y, b.z, b.x, b.y, b.z, b.x, b.y, b.z, b.x, b.y, b.z], i * 18); }); g.attributes.position.needsUpdate = true; gl.position.copy(c); gl.scale.setScalar(size * .55 * (.3 + k * .9) * (1 + Math.sin(t * 50) * .1)); this.light(col, c, 14); });
  }
}
const isVis = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };

// ---------- camera-locked painted backdrop: hides the set behind speed lines, as in attack cuts ----------
export class Backdrop {
  constructor(e) {
    this.e = e; this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { ...G, c0: { value: C('#200830') }, c1: { value: C('#c02020') }, c2: { value: C('#ffd050') }, uMode: { value: 0 }, uDir: { value: 0 }, uC: { value: new THREE.Vector2(0, 0) }, uSpd: { value: 1 }, uAsp: { value: 1.78 }, uDen: { value: 1 } },
      vertexShader: `out vec2 p; void main(){ p=position.xy; gl_Position=vec4(position.xy,.9999,1.); }`,
      fragmentShader: `in vec2 p; uniform vec3 c0,c1,c2; uniform float uMode,uDir,uSpd,uAsp,uTime,uTime12,uDen; uniform vec2 uC; uniform sampler2D uNoise; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
      void main(){ vec2 q=p*vec2(uAsp,1.); vec3 c; float t=floor(uTime*18.)/18.;
        if(uMode<.5){ float cs=cos(uDir),sn=sin(uDir); vec2 r=mat2(cs,-sn,sn,cs)*q; float a=texture(uNoise,vec2(r.x*.035-t*1.3*uSpd,r.y*.55*uDen)).b, b=texture(uNoise,vec2(r.x*.02-t*2.1*uSpd+.5,r.y*1.4*uDen)).a, d=texture(uNoise,vec2(r.x*.05-t*.6*uSpd,r.y*.2)).g; 
          c=mix(c0,c1,smoothstep(.25,.75,d*.6+.5-abs(r.y)*.45)); c=mix(c,c1*1.15,step(.6,a)); c=mix(c,c2,step(.66,b)*step(.45,a)); c=mix(c,c0*.6,step(.68,1.-a)); }
        else { vec2 r=q-uC*vec2(uAsp,1.); float an=atan(r.y,r.x)/6.2832, l=length(r); float a=texture(uNoise,vec2(an*2.,.13+floor(t*12.)*.17)).b, b=texture(uNoise,vec2(an*3.,.57+floor(t*12.)*.23)).a; c=mix(c1,c0,smoothstep(.2,1.7,l)); float len=.35+a*.8; c=mix(c,c2,step(.6,b)*smoothstep(len,len+.04,l)); c=mix(c,c0*.5,step(.62,a)*smoothstep(.55+b*.5,.6+b*.5,l)); c=mix(c,mix(c2,vec3(1.),.4),smoothstep(.55,.0,l)*.75); }
        o0=vec4(c,0.); o1=vec4(0.,0.,0.,9000.); }`,
    })); this.m.frustumCulled = false; this.m.renderOrder = -90; this.m.visible = false; e.scene.add(this.m);
  }
  show(c0, c1, c2, { mode = 0, dir = 0, spd = 1, c = [0, 0], den = 1 } = {}) { const u = this.m.material.uniforms; u.c0.value.set(c0); u.c1.value.set(c1); u.c2.value.set(c2); u.uMode.value = mode; u.uDir.value = dir; u.uSpd.value = spd; u.uC.value.set(...c); u.uDen.value = den; u.uAsp.value = this.e.cam.aspect; this.m.visible = true; }
  hide() { this.m.visible = false; }
}
// ---------- foreground speed lines (screen space, ink or light) ----------
export class SpeedLines {
  constructor(e) { this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fxMaterial(`uniform float uA,uMode,uAsp,uDir,uDark; uniform vec3 uC; void main(){ vec2 q=(vUv*2.-1.)*vec2(uAsp,1.); float t=floor(uTime*20.); float g; if(uMode<.5){ float an=atan(q.y,q.x)/6.2832,l=length(q); float a=texture(uNoise,vec2(an*3.,t*.137)).a,b=texture(uNoise,vec2(an*5.,t*.311)).b; g=step(.6,a)*smoothstep(1.35-b*.7,1.75-b*.5,l+.35); } else { float cs=cos(uDir),sn=sin(uDir); vec2 r=mat2(cs,-sn,sn,cs)*q; float a=texture(uNoise,vec2(r.x*.02-t*.21,r.y*1.3+t*.05)).a; float b=texture(uNoise,vec2(r.x*.06-t*.33,r.y*.8)).b; g=step(.66,a)*step(.35,b)*smoothstep(.15,.8,abs(r.y)); } g*=uA; o=uDark>.5?vec4(uC,g):vec4(uC*g,g*.4); }`, { uA: { value: 0 }, uMode: { value: 0 }, uAsp: { value: 1.78 }, uDir: { value: 0 }, uDark: { value: 0 }, uC: { value: C('#ffffff') } }, { depthTest: false, vert: `out vec2 vUv; out vec3 vW; void main(){ vUv=uv; vW=vec3(0.); gl_Position=vec4(position.xy,0.,1.); }` })); this.m.frustumCulled = false; this.m.renderOrder = 50; e.fx.add(this.m); this.u = this.m.material.uniforms; this.e = e; this.m.visible = false; }
  set(a, mode = 0, col = '#ffffff', dir = 0) { this.u.uA.value = a; this.u.uMode.value = mode; this.u.uC.value.set(col); this.u.uDir.value = dir; this.u.uAsp.value = this.e.cam.aspect; this.m.visible = a > .01; }
}
