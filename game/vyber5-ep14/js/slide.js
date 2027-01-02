// What happens around Takeshi on his way down: Nagisa, who races him in the chute beside his until hers turns off to the Swallow, and the pipes that burst when the base is hit.
import { THREE, v3, clamp, lerp, smooth, fxMaterial } from './engine.js';
import { A } from './audio.js';
import { rnd } from './core.js';
import { makeNagisa, HPOSE } from './cast.js';
import { runPose } from './human.js';
import { Sled, sledPose, DRIVE } from './sled.js';

const IMG = n => new URL('../assets/img/' + n, import.meta.url).href, HIP = 5.4, NS = .282, rx = a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a);
export const loadSlide = () => new Promise(r => { const m = new Image(); m.onload = m.onerror = r; m.src = IMG('nagisa_tease.webp'); });
export const SEAT_S = 5.4; // where the two sleds wait inside the mouths, measured at the driver's hips

// ---------- a sled on the wall of a chute: th up the wall, yaw and roll from the steering ----------
export function setSled(C, sled, s, th, { at, yaw = 0, roll = 0, lift = 0 } = {}) {
  const f = C.frame(s), c = at ? at(s, f) : f.c, d = f.up.clone().multiplyScalar(-Math.cos(th)).addScaledVector(f.side, Math.sin(th)), sd = f.side.clone().multiplyScalar(Math.cos(th)).addScaledVector(f.up, Math.sin(th)), t = f.t.clone(); if (at) t.copy(at(s + .8)).sub(at(s - .8)).normalize(); const n = d.clone().negate().addScaledVector(t, d.dot(t)).normalize(); sd.copy(n).cross(t).normalize();
  sled.root.position.copy(c).addScaledVector(d, C.R - .06 - lift).addScaledVector(t, -DRIVE.z); sled.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(sd, n, t)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, roll))); sled.sync(); return f;
}

// ---------- the race: down the corridor side by side, into the sleds, and on through the twin chutes to the split ----------
// s is how far her hips are along the chute, counted from its mouth; before it she is still running
export class Race {
  constructor(X, C, D0) {
    this.X = X; this.C = C; this.D0 = D0; const p = this.n = X.nagisa ??= makeNagisa(X); X.root.add(p.root); X.actor(p); p.ride = true; p.rig.idle = .4; p.rig.jit = 0; p.rig.fps = 24; p.root.rotation.order = 'XYZ'; p.root.scale.setScalar(NS); p.root.visible = true; p.hp = null;
    this.sled = new Sled(X, { pink: true }); X.root.add(this.sled.root); setSled(C, this.sled, SEAT_S, 0, { at: C.twin.at });
    this.p = v3(D0.x - C.twin.gap(0), D0.y + HIP * NS, D0.z - 90); this.q = new THREE.Quaternion(); this.w = v3(0, 1, -7); this.st = 'wait'; this.t = 0; this.s = null; this.v = 9; this.ph = 1.2; this.th = 0; this.vt = 0; this.pace = 26; this.me0 = null; this.first = null; this.lk = 9; this.pose(runPose(0)); this.put();
  }
  pose(p) { const r = this.n.rig; r.from = r.target = p; r.t = 1; }
  put() { const p = this.n.root; p.position.copy(this.p).sub(v3(0, HIP * NS, 0).applyQuaternion(this.q)); p.quaternion.copy(this.q); this.n.wind.copy(this.w); }
  start(me) { this.s = me - 5; this.st = 'run'; }
  get gap() { return this.s - this.me0; }
  // the sleds wait for nobody: both figures come down the same way
  go(st) { this.st = st; this.t = 0; this.p0 = this.p.clone(); this.q0 = this.q.clone(); }
  // me: how far he is, on the same scale
  tick(dt, me) {
    this.me0 = me; if (this.s === null || this.done || dt <= 0) return; const { C, D0, X, p, q } = this, T = C.twin, d = this.gap, rig = this.n.rig, x = D0.x - T.gap(0), fl = D0.y, ARM = 1.55; this.t += dt; const t = this.t;
    if (this.st === 'run') { // a fair opponent: her own pace, and a rope between the two that keeps the race close
      this.v = lerp(this.v, clamp(12.3 - d * (d < -2.5 ? 1.1 : .5), 6.2, 15.5), 1 - Math.exp(-4 * dt)); this.s += this.v * dt; this.ph += this.v * dt * 2 * Math.PI / 5.7; const k = Math.floor(this.ph / Math.PI + .2); if (k !== this.foot) { this.foot = k; A.sfx('step', .13, 2.3); X.fx.dust(v3(x, fl + .06, D0.z + this.s - .3), 1, .24, '#cfd8f0', .3, .5); }
      this.pose(runPose(this.ph, clamp((this.v - 7) / 7))); p.set(x, fl + HIP * NS, D0.z + this.s); this.w.set(Math.sin(this.ph) * 2, .2, -1.5 - this.v * .22); if (this.s > -2.0) { rig.to(HPOSE.hang, .16); this.go('grab'); A.sfx('clunk', .5, 1.7); } }
    else if (this.st === 'grab' || this.st === 'swing') { const at = a => v3(x, fl + 3.42 - Math.cos(a) * ARM, D0.z - 1.1 - Math.sin(a) * ARM), a0 = .55;
      if (this.st === 'grab') { const k = clamp(t / .17); p.lerpVectors(this.p0, at(a0), k); q.slerpQuaternions(this.q0, rx(a0 * .8), k); if (k >= 1) { rig.to(HPOSE.swing, .3, 'io'); this.go('swing'); A.sfx('swing', .5, 1.2); } }
      else { const k = clamp(t / .44), a = lerp(a0, -1.12, k * k * (3 - 2 * k)); p.copy(at(a)); q.copy(rx(a * .95)); if (k >= 1) { rig.to(sledPose(0, 1), .3); this.go('drop'); } } this.s = p.z - D0.z; }
    else if (this.st === 'drop') { const k = clamp(t / .36), P = v3(), Q = new THREE.Quaternion(); this.sled.seat(P, Q); p.lerpVectors(this.p0, P, k); p.y = lerp(this.p0.y, P.y, k * k) + Math.sin(k * Math.PI) * .12; q.slerpQuaternions(this.q0, Q, smooth(k)); this.s = p.z - D0.z; if (k >= 1) { this.go('sit'); A.sfx('clunk', .5, 1.4); this.s = SEAT_S; this.v = 0; } }
    else { // the rocket lights a moment after she lands
      const sit = this.st === 'sit'; if (sit && t > .42) { this.st = 'ride'; this.v = 15; A.sfx('ignite', .5, 1.5); } this.sled.burn(sit ? clamp((t - .34) * 8) : clamp(.75 + (this.v - this.pace) * .03, .5, 1));
      if (!sit) { this.pace = lerp(this.pace, this.top ?? 44.4, 1 - Math.exp(-.42 * dt)); this.v = lerp(this.v, this.pace - d * (d < -2 ? 2.2 : d > 4 ? 1.5 : .22), 1 - Math.exp(-4 * dt)); this.s += this.v * dt; } const s = this.s; if (s > T.end - 3) { this.done = true; this.n.root.visible = false; this.sled.visible = false; return; }
      const L = T.line(s + this.v * .06) + Math.sin(s * .07) * .05 * smooth((s - 12) / 10); this.vt = lerp(this.vt, (L - this.th) * 7, 1 - Math.exp(-8 * dt)); this.th += this.vt * dt; const shake = sit ? 0 : Math.sin(s * 1.9) * .006; setSled(C, this.sled, s, this.th, { at: T.at, yaw: -this.vt * .1, roll: this.vt * .07 + shake }); this.sled.seat(p, q); const f = C.frame(s); this.w.copy(f.t).multiplyScalar(-3.5 - this.v * .055).addScaledVector(f.up, .6).addScaledVector(f.side, this.vt * 2.5);
      // she leans with the bends, and looks back at him when she leads
      const back = this.first === 'nagisa' || d > 2.2 && s > 30, k = Math.round(clamp(this.vt * .5, -1, 1) * 3) / 3 + (back ? 10 : 0); if (k !== this.lk) { this.lk = k; const o = sledPose(back ? k - 10 : k); if (back) Object.assign(o, { chest: [.05, .35, .05], neck: [0, .95, -.05], gL: undefined, shL: [-.5, 0, 2.35], elL: [-.5, 0, 0], hL: [.06, .04, .05, .08, .16, -.25, .05] }); rig.to(o, .3); }
      if (!sit && Math.random() < dt * 18) { const g = this.sled.root, P = v3(Math.random() < .5 ? -.36 : .36, .05, -1.2).applyQuaternion(g.quaternion).add(g.position); X.fx.sparks(P, 2, '#ffd0e0', 4, .22, .4); } }
    this.put();
  }
  hide() { this.done = true; this.n.root.visible = false; this.sled.off(); }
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
