// The inside of the Hawk: consoles that work, and Takeshi's gloves on them. Everything here is measured in the space of his seat (x to his left, y up, z to the nose);
// one unit is about a third of a metre of the full-size jet.
import { THREE, v3, lerp } from './engine.js';
import { Kit, paint, plate, box, cyl, ball } from './geo.js';
import { HAND } from './human.js';
const PI = Math.PI, B = .012;
const SHELL = paint('#4a5578', '#232a48', .3), FACE = paint('#23283f', '#12142a', .2), TRIM = paint('#9aa6bd', '#55607f', .5), TICK = paint('#eaf6ff', '#a8c4dc', 0), ZONE = paint('#ff3a2a', '#a01420', 0, 4, 1), LAMP = paint('#ffcf5a', '#9a6a20', 0, 4, 1), CYAN = paint('#8fe9ff', '#3f8fd0', 0, 3, 1), HANDLE = paint('#e5281e', '#8c0f22', .6), GOLD = paint('#ffc61a', '#c4741a', .5);
// the needle sweeps from lower left to lower right as he sees it; the red stretch is where to let go
export const DIAL = { a0: 2.3, a1: -2.3, lo: .78, hi: .94 };
const TILT = .21;

export function buildCockpit(j) {
  const q = new Kit(), g = new THREE.Group(); g.position.set(0, 0, .215); g.scale.setScalar(.098); g.add(q.root); j.b.body.add(g);
  const sec = (pts, w, x, m, bone = 'root', bev = .03) => q.add(bone, plate(pts, w, bev), m, { r: [0, -PI / 2, 0], p: [x, 0, 0] }); // a section drawn in (z, y), w wide
  // dashboard with its hood
  sec([[1.24, -.85], [1.49, .36], [1.24, .47], [1.26, .55], [1.84, .62], [1.84, -.85]], 2.5, 0, SHELL); sec([[1.222, -.80], [1.455, .32], [1.50, .32], [1.27, -.80]], 2.3, 0, FACE, 'root', .005);
  q.add('root', box(2.52, .05, .07, B), GOLD, { p: [0, .53, 1.25] });
  const on = (x, y, o = 0) => ({ p: [x, y, 1.24 + (y + .85) * .2066 - .02 - o], r: [TILT * .97, 0, 0] }); // a place on the face of the dashboard
  const disc = (x, y, r, h, m, o) => { const s = on(x, y, o); q.add('root', cyl(r, r, h, 32), m, { p: s.p, r: [-PI / 2 + TILT * .97, 0, 0] }); };
  // small gauges, a radar and rows of lamps
  for (const [x, y, r] of [[-.26, .10, .16], [-.26, -.27, .16], [1.05, .12, .14], [1.05, -.20, .14]]) { disc(x, y, r, .05, TRIM); disc(x, y, r * .84, .06, FACE); const s = on(x, y, .07); q.add('root', box(r * .1, r * .9, .01, .002), TICK, { p: [s.p[0] - r * .2, s.p[1] + r * .2, s.p[2]], r: [TILT, 0, r * 5] }); for (let i = 0; i < 5; i++) { const a = -1.2 + i * .6; q.add('root', box(.012, .03, .01, .002), TICK, { p: [x + Math.sin(a) * r * .68, y + Math.cos(a) * r * .68, s.p[2] + Math.cos(a) * r * .14 - .005], r: [TILT, 0, -a] }); } }
  { const s = on(-.86, .0, .03); q.add('root', box(.52, .44, .05, .02), TRIM, { ...s }); q.add('root', box(.46, .38, .05, .01), CYAN, { ...on(-.86, .0, .045) }); for (const [x, y, w, h] of [[-.86, .0, .44, .012], [-.86, .0, .012, .36], [-.95, .08, .05, .05], [-.74, -.07, .04, .04]]) q.add('root', box(w, h, .05, .002), FACE, { ...on(x, y, .052) }); }
  for (let i = 0; i < 6; i++) q.add('root', box(.085, .07, .04, .01), i % 3 === 1 ? CYAN : i % 3 ? HANDLE : LAMP, on(-1.06 + i * .115, -.36, .02)); for (let i = 0; i < 6; i++) q.add('root', box(.05, .09, .05, .01), TRIM, on(-1.06 + i * .115, -.52, .03));
  // the big dial: thrust
  const DX = .42, DY = -.16, R = .44; disc(DX, DY, R, .07, TRIM, .01); disc(DX, DY, R * .9, .08, FACE, .015);
  const dl = (a, r, o) => { const s = on(DX + Math.sin(-a) * r, DY + Math.cos(a) * r, o); return { p: s.p, r: [TILT, 0, a] }; }, ang = v => lerp(DIAL.a0, DIAL.a1, v); // x runs to his left, so a clockwise dial turns the other way here
  for (let i = 0; i <= 20; i++) q.add('root', box(i % 5 ? .012 : .022, i % 5 ? .04 : .075, .02, .002), TICK, dl(-ang(i / 20), R * .76, .105));
  q.bone('zone', 'root', 0, 0, 0); for (let i = 0; i <= 8; i++) q.add('zone', box(.05, .13, .02, .002), ZONE, dl(-ang(lerp(DIAL.lo, DIAL.hi, i / 8)), R * .72, .11));
  { const s = on(DX, DY, .125); q.bone('hubT', 'root', ...s.p); q.bones.hubT.rotation.x = TILT; q.bone('needle', 'hubT', 0, 0, 0); q.add('needle', plate([[-.022, -.08], [.022, -.08], [.006, R * .82], [-.006, R * .82]], .02, .004), LAMP); q.add('needle', cyl(.045, .045, .03, 16), TRIM, { p: [0, 0, .015], r: [-PI / 2, 0, 0] }); }
  // side consoles
  for (const s of [-1, 1]) { sec([[-.3, -1.0], [-.3, -.52], [1.3, -.40], [1.3, -1.0]], .62, s * 1.22, SHELL); q.add('root', box(.5, .02, 1.5, .005), FACE, { p: [s * 1.22, -.45, .5], r: [-.075, 0, 0] }); for (let i = 0; i < 4; i++) q.add('root', box(.07, .04, .07, .01), i % 2 ? CYAN : LAMP, { p: [s * 1.05 + i * .11, -.475, .12], r: [-.075, 0, 0] }); }
  // the four switches, each on its own bone so that it can move and light up by itself
  const sw = {}; const mk = (n, p, base) => { q.bone(n + 'B', 'root', ...p); q.bone(n, n + 'B', 0, 0, 0); base(n); sw[n] = { bone: q.bones[n], at: v3(...p), v: 0 }; };
  const slot = (w, l) => n => { q.add(n + 'B', box(w, .05, l, .015), GOLD); for (let i = 0; i < 3; i++) q.add(n + 'B', box(w * 1.02, .052, l * .1, .004), FACE, { p: [0, 0, l * (-.3 + i * .3)] }); };
  const lever = n => { slot(.26, .5)(n); q.add(n, cyl(.035, .03, .34, 12), TRIM); q.add(n, ball(.1), LAMP, { p: [0, .4, 0] }); };
  mk('right', [-1.2, -.43, .66], lever); mk('left', [.80, .60, 1.50], lever); // one on the console under his right hand, one on top of the dash for his left
  mk('up', [-.42, .60, 1.52], n => { slot(.62, .3)(n); for (const x of [-.18, .18]) q.add(n, cyl(.028, .028, .22, 10), TRIM, { p: [x, -.06, 0] }); q.add(n, cyl(.065, .065, .5, 14), LAMP, { p: [-.25, .18, 0], r: [0, 0, -PI / 2] }); });
  mk('down', [-.02, -.56, 1.24], n => { slot(.5, .1)(n); for (const x of [-.14, .14]) q.add(n, cyl(.028, .028, .22, 10), TRIM, { p: [x, .0, .05], r: [-PI / 2, 0, 0] }); q.add(n, cyl(.065, .065, .42, 14), LAMP, { p: [-.21, .0, -.17], r: [0, 0, -PI / 2] }); });
  // the throttle under his left hand
  q.bone('thrB', 'root', 1.2, -.41, .92); q.add('thrB', box(.3, .06, .62, .02), GOLD); q.add('thrB', box(.1, .062, .54, .005), FACE); q.bone('thr', 'thrB', 0, -.05, 0); for (const x of [-.06, .06]) q.add('thr', box(.03, .42, .06, .008), TRIM, { p: [x, .22, 0] }); q.add('thr', cyl(.07, .07, .36, 16), HANDLE, { p: [-.18, .46, 0], r: [0, 0, -PI / 2] }); for (const x of [-.18, .18]) q.add('thr', cyl(.078, .078, .03, 16), GOLD, { p: [x - .015, .46, 0], r: [0, 0, -PI / 2] });
  q.bake({ hi: .5 }); q.emis(0, 0, .9, .25); const mat = n => q.bones[n].children.find(o => o.isMesh).material.uniforms.uEmis.value;
  const C = { g, q, sw, needle: v => { q.bones.needle.rotation.z = -ang(v); }, zone: v => { mat('zone').w = v; }, lit: (n, v) => { mat(n).w = v; }, lever: v => { q.bones.thr.rotation.x = lerp(-.55, .5, v); } };
  const MV = { left: v => { sw.left.bone.rotation.x = lerp(-.75, .1, v); }, right: v => { sw.right.bone.rotation.x = lerp(.55, -.55, v); }, up: v => { sw.up.bone.position.y = v * .2; }, down: v => { sw.down.bone.position.z = -v * .2; } };
  C.flip = (n, v) => { sw[n].v = v; MV[n](v); }; C.reset = () => { for (const n in sw) { C.flip(n, 0); C.lit(n, .15); } C.needle(0); C.lever(0); C.zone(.35); };
  // where the glove takes hold
  const KN = { left: [0, .4, 0], right: [0, .4, 0], up: [0, .2, 0], down: [0, 0, -.19] }; C.knob = n => g.worldToLocal(sw[n].bone.localToWorld(v3(...KN[n]))); C.grip = () => g.worldToLocal(q.bones.thr.localToWorld(v3(.07, .46, 0)));
  C.reset(); return C;
}

// His arms. reach() turns a place in the cockpit into a grip for the arm rig: the wrist stops a palm short of it.
export function pilotArms(C, j) {
  const h = j.pilot.h, rig = h.rig, keep = { pose: rig.target, fps: rig.fps, idle: rig.idle }, c = v3(), s = v3(), d = v3(); rig.fps = 24; rig.idle = .35;
  const reach = (side, p, { swing = 0, back = .42, up = 0 } = {}) => { C.g.updateWorldMatrix(true, false); c.copy(p); C.g.localToWorld(c); h.b.chest.updateWorldMatrix(true, false); h.b.chest.worldToLocal(c); s.copy(h.b['sh' + side].userData.rest).add(h.b['cl' + side].position); d.copy(c).sub(s).normalize(); c.addScaledVector(d, -back); return [c.x, c.y + up, c.z, swing]; };
  let L = null, R = null, neck = [.02, 0, 0], chest = null;
  const pose = (d = .16, e = 'out') => rig.to({ ...keep.pose, neck, ...(chest ? { chest } : {}), ...(L ? { gL: L.g, hL: L.h, wrL: L.w } : {}), ...(R ? { gR: R.g, hR: R.h, wrR: R.w } : {}) }, d, e);
  return { h, rig, pose, left: (p, o = {}) => { L = p ? { g: reach('L', p, o), h: o.hand ?? HAND.grip, w: o.wr ?? [0, 0, 0] } : null; }, right: (p, o = {}) => { R = p ? { g: reach('R', p, o), h: o.hand ?? HAND.grip, w: o.wr ?? [0, 0, 0] } : null; }, look: (x, y, z = 0) => { neck = [x, y, z]; }, lean: v => { chest = v; }, tick: dt => rig.update(dt), done: () => { rig.fps = keep.fps; rig.idle = keep.idle; rig.set(keep.pose); h.refresh(true); } };
}
