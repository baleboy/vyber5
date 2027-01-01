// Pose-to-pose animation, shown "on twos" (12 drawings a second) like limited TV animation.
import { THREE, ease, clamp } from './engine.js';

export const JOINTS = ['hips', 'waist', 'chest', 'neck', 'shL', 'elL', 'wrL', 'shR', 'elR', 'wrR', 'hipL', 'knL', 'anL', 'hipR', 'knR', 'anR'];
const Z3 = [0, 0, 0];
export class Rig {
  constructor(kit) {
    this.kit = kit; this.root = kit.root; this.b = kit.bones; this.cur = {}; this.from = {}; this.target = {}; this.pos = [0, 0, 0]; this.t = 1; this.dur = 1; this.e = ease.io;
    this.fps = 12; this.acc = 0; this.idle = 1; this.time = Math.random() * 9; this.jit = 0; this.extra = null; this.hold = false; this.idleSpeed = 1;
    this.set({});
  }
  set(p) { this.target = p; this.from = p; this.t = 1; this.apply(true); return this; }
  to(p, dur = .4, e = ease.io) { this.from = this.snapshot(); this.target = p; this.t = 0; this.dur = dur; this.e = typeof e === 'string' ? ease[e] : e; return new Promise(r => { this.done?.(); this.done = r; }); }
  snapshot() { const o = {}; for (const j of JOINTS) o[j] = this.val(j); o.p = this.val('p'); return o; }
  val(j) { const a = this.from[j] ?? Z3, b = this.target[j] ?? Z3, k = this.e(clamp(this.t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  // hold: a scene poses the joints itself, so the drawings on twos must not overwrite them
  update(dt) {
    if (this.hold) return; this.time += dt; if (this.t < 1) { this.t += dt / this.dur; if (this.t >= 1) { this.t = 1; const d = this.done; this.done = null; this._fin = d; } }
    this.acc += dt; if (this.acc >= 1 / this.fps || this._fin) { this.acc %= 1 / this.fps; this.apply(); }
    if (this._fin) { const d = this._fin; this._fin = null; d(); }
  }
  apply() {
    const br = Math.sin(this.time * 2.1 * this.idleSpeed) * this.idle, br2 = Math.sin(this.time * 2.1 * this.idleSpeed - .7) * this.idle;
    for (const j of JOINTS) {
      const b = this.b[j]; if (!b) continue; const v = this.val(j); let [x, y, z] = v;
      if (j === 'chest') x += br * .022; if (j === 'shL') { z += br2 * .028; x += br * .015; } if (j === 'shR') { z -= br2 * .028; x += br * .015; } if (j === 'neck') x -= br * .02;
      if (this.jit) { x += (Math.random() - .5) * this.jit; z += (Math.random() - .5) * this.jit; }
      b.rotation.set(x, y, z);
    }
    const p = this.val('p'), h = this.b.hips; if (h) { const r = h.userData.rest; h.position.set(r.x + p[0], r.y + p[1] + br * .03, r.z + p[2]); }
    this.extra?.(this.time);
  }
}
export const mix = (...ps) => Object.assign({}, ...ps);
const T = Math.PI;
// ---------- Pose library ----------
export const POSE = {
  stand: { shL: [.05, 0, .22], shR: [.05, 0, -.22], elL: [-.35, 0, 0], elR: [-.35, 0, 0], hipL: [0, 0, .13], hipR: [0, 0, -.13], anL: [0, 0, -.13], anR: [0, 0, .13] },
  // fighting stance, three-quarter crouch
  guard: { p: [0, -.32, 0], hips: [.05, .35, 0], waist: [.06, -.1, 0], chest: [.05, -.15, 0], neck: [-.05, -.15, 0], shL: [-.75, 0, .35], elL: [-1.45, 0, -.35], shR: [-.25, 0, -.5], elR: [-1.55, 0, .3], hipL: [-.5, .1, .28], knL: [.62, 0, 0], anL: [-.15, 0, -.24], hipR: [.12, -.2, -.36], knR: [.45, 0, 0], anR: [-.5, 0, .3] },
  tall: { p: [0, -.05, 0], chest: [-.1, 0, 0], neck: [.02, 0, 0], shL: [.12, 0, .42], shR: [.12, 0, -.42], elL: [-.55, 0, -.15], elR: [-.55, 0, .15], hipL: [0, .15, .24], hipR: [0, -.15, -.24], anL: [0, 0, -.24], anR: [0, 0, .24] },
  akimbo: { chest: [-.12, 0, 0], shL: [.25, -.35, .85], elL: [-1.75, 0, -.55], shR: [.25, .35, -.85], elR: [-1.75, 0, .55], hipL: [0, .15, .22], hipR: [0, -.15, -.22], anL: [0, 0, -.22], anR: [0, 0, .22] },
  // victory guts-pose
  roar: { p: [0, -.35, 0], waist: [-.1, 0, 0], chest: [-.28, 0, 0], neck: [-.2, 0, 0], shL: [-.55, 0, 1.0], elL: [-1.75, 0, -.4], shR: [-.55, 0, -1.0], elR: [-1.75, 0, .4], hipL: [-.4, .3, .36], knL: [.6, 0, 0], anL: [-.2, 0, -.34], hipR: [-.4, -.3, -.36], knR: [.6, 0, 0], anR: [-.2, 0, .34] },
  // rocket knuckle
  knuckleWind: { p: [0, -.5, -.3], hips: [0, -.55, 0], waist: [.05, -.35, 0], chest: [.05, -.45, 0], neck: [0, 1.1, 0], shL: [-1.35, 0, .2], elL: [-.35, 0, 0], shR: [.55, 0, -.65], elR: [-2.1, 0, .2], hipL: [-.55, .2, .25], knL: [.7, 0, 0], anL: [-.15, 0, -.2], hipR: [.2, 0, -.4], knR: [.45, 0, 0], anR: [-.6, 0, .35] },
  knuckleFire: { p: [0, -.55, .5], hips: [.05, .55, 0], waist: [.1, .3, 0], chest: [.05, .35, 0], neck: [-.1, -1.05, 0], shL: [.35, 0, .6], elL: [-1.9, 0, 0], shR: [-1.5, .55, -.12], elR: [-.02, 0, 0], hipL: [-.7, .1, .2], knL: [.75, 0, 0], anL: [0, 0, -.2], hipR: [.45, -.2, -.3], knR: [.25, 0, 0], anR: [-.6, 0, .25] },
  // chest beam
  chestOpen: { p: [0, -.3, 0], waist: [-.12, 0, 0], chest: [-.3, 0, 0], neck: [.15, 0, 0], shL: [.35, .5, 1.05], elL: [-1.15, 0, .15], shR: [.35, -.5, -1.05], elR: [-1.15, 0, -.15], hipL: [-.32, .3, .36], knL: [.5, 0, 0], anL: [-.18, 0, -.34], hipR: [-.32, -.3, -.36], knR: [.5, 0, 0], anR: [-.18, 0, .34] },
  crossed: { p: [0, -.35, 0], waist: [.1, 0, 0], chest: [.12, 0, 0], neck: [.1, 0, 0], shL: [-1.25, .55, -.25], elL: [-1.55, 0, -.55], shR: [-1.15, -.55, .25], elR: [-1.55, 0, .55], hipL: [-.4, .3, .3], knL: [.6, 0, 0], anL: [-.2, 0, -.3], hipR: [-.4, -.3, -.3], knR: [.6, 0, 0], anR: [-.2, 0, .3] },
  // thunder: one finger to the sky
  skyR: { p: [0, -.15, 0], hips: [0, -.2, 0], chest: [-.18, -.1, .1], neck: [-.25, .2, 0], shR: [-3.0, 0, .02], elR: [-.05, 0, 0], shL: [.25, 0, .6], elL: [-1.2, 0, 0], hipL: [-.1, .2, .26], hipR: [.1, -.2, -.26], knL: [.15, 0, 0], anL: [0, 0, -.25], anR: [0, 0, .25] },
  pointR: { p: [0, -.45, .2], hips: [.05, .5, 0], waist: [.05, .2, 0], chest: [.05, .25, 0], neck: [-.05, -.8, 0], shR: [-1.55, .55, 0], elR: [0, 0, 0], shL: [.4, 0, .7], elL: [-1.6, 0, 0], hipL: [-.6, .1, .2], knL: [.7, 0, 0], anL: [0, 0, -.2], hipR: [.4, -.2, -.3], knR: [.25, 0, 0], anR: [-.6, 0, .25] },
  // sword
  swordDraw: { p: [0, -.4, 0], hips: [0, -.35, 0], waist: [0, -.3, 0], chest: [.05, -.35, 0], neck: [0, .85, 0], shR: [-.9, -.9, .45], elR: [-1.5, 0, .9], shL: [-.7, .2, .35], elL: [-1.6, 0, -.6], hipL: [-.5, .2, .3], knL: [.65, 0, 0], anL: [-.1, 0, -.28], hipR: [.1, 0, -.4], knR: [.45, 0, 0], anR: [-.5, 0, .35] },
  swordHigh: { p: [0, -.2, 0], hips: [0, -.25, 0], waist: [-.1, 0, 0], chest: [-.28, -.1, 0], neck: [.05, .3, 0], shR: [-2.75, .25, .25], elR: [-.5, 0, 0], shL: [-2.7, -.25, -.3], elL: [-.75, 0, -.35], hipL: [-.45, .1, .22], knL: [.5, 0, 0], anL: [0, 0, -.2], hipR: [.25, -.1, -.3], knR: [.3, 0, 0], anR: [-.5, 0, .28] },
  swordSlash: { p: [0, -.95, .7], hips: [.2, .35, 0], waist: [.3, .25, 0], chest: [.35, .2, 0], neck: [-.4, -.3, 0], shR: [-.75, .35, .35], elR: [-.15, 0, 0], shL: [-.9, -.3, -.35], elL: [-.5, 0, -.35], hipL: [-1.25, .1, .2], knL: [1.25, 0, 0], anL: [.0, 0, -.2], hipR: [.65, -.1, -.25], knR: [.55, 0, 0], anR: [-.9, 0, .2] },
  swordAfter: { p: [0, -.1, 0], hips: [0, .4, 0], chest: [-.05, .1, 0], neck: [.1, .2, 0], shR: [-.62, 0, -.42], elR: [-.12, 0, 0], shL: [.2, 0, .42], elL: [-.75, 0, 0], hipL: [-.1, .2, .2], hipR: [.12, -.2, -.24], anL: [0, 0, -.2], anR: [0, 0, .24] },
  // damage
  hit: { p: [0, -.45, -.5], waist: [-.25, .15, 0], chest: [-.35, .2, .1], neck: [-.35, -.2, .15], shL: [-.5, 0, 1.0], elL: [-.7, 0, 0], shR: [-.3, 0, -1.15], elR: [-.9, 0, 0], hipL: [-.55, .1, .25], knL: [.45, 0, 0], anL: [.1, 0, -.2], hipR: [.35, -.2, -.3], knR: [.65, 0, 0], anR: [-.7, 0, .25] },
  block: { p: [0, -.55, 0], hips: [.1, .1, 0], waist: [.12, 0, 0], chest: [.15, 0, 0], neck: [.1, 0, 0], shL: [-1.5, .5, .1], elL: [-1.9, 0, -.5], shR: [-1.4, -.5, -.1], elR: [-1.9, 0, .5], hipL: [-.65, .2, .25], knL: [.9, 0, 0], anL: [-.2, 0, -.2], hipR: [.05, -.2, -.35], knR: [.65, 0, 0], anR: [-.6, 0, .3] },
  kneel: { p: [0, -1.95, 0], hips: [.18, .2, 0], waist: [.2, 0, 0], chest: [.3, 0, 0], neck: [.35, 0, 0], shL: [-.6, 0, .25], elL: [-.5, 0, 0], shR: [-.45, 0, -.35], elR: [-.25, 0, 0], hipL: [-1.5, .1, .15], knL: [1.62, 0, 0], anL: [-.25, 0, -.1], hipR: [-.1, -.1, -.15], knR: [1.75, 0, 0], anR: [.5, 0, 0] },
  fly: { p: [0, 0, 0], hips: [1.15, 0, 0], waist: [-.1, 0, 0], chest: [-.2, 0, 0], neck: [-.75, 0, 0], shR: [-2.8, 0, -.12], elR: [-.1, 0, 0], shL: [.2, 0, .35], elL: [-.6, 0, 0], hipL: [.05, 0, .12], hipR: [.12, 0, -.12], knL: [.12, 0, 0], knR: [.35, 0, 0], anL: [.6, 0, 0], anR: [.6, 0, 0] },
};
