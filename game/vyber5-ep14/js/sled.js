// The rocket sleds that carry the pilots down the chutes: a slim white hull with a pointed nose, two swept fins, a round windshield and one rocket.
// Measures are the chute's own: z runs forward, y up, the origin lies on the lane under the driver's knees.
import { THREE, clamp, fxMaterial } from './engine.js';
import { PAL } from './vyber.js';
import { Kit, plate, box, cyl, torus, ball, paint } from './geo.js';
import { HPOSE, HAND } from './human.js';
const PI = Math.PI;
// hull: [z, half width, half height, centre]
const HULL = [[-1.42, .34, .28, .53], [-1.1, .47, .36, .50], [-.6, .565, .40, .46], [.1, .575, .38, .43], [.6, .53, .35, .40], [1.0, .44, .29, .365], [1.45, .29, .2, .32], [1.8, .15, .115, .285], [2.02, .035, .03, .265]];
const hullAt = z => { let i = 0; while (i < HULL.length - 2 && z > HULL[i + 1][0]) i++; const P = [HULL[Math.max(0, i - 1)], HULL[i], HULL[i + 1], HULL[Math.min(HULL.length - 1, i + 2)]], t = clamp((z - P[1][0]) / (P[2][0] - P[1][0])); return [1, 2, 3].map(c => { const [a, b, d, e] = P.map(p => p[c]), h = P[2][0] - P[1][0], m0 = (d - a) / (P[2][0] - P[0][0] || 1) * h, m1 = (e - b) / (P[3][0] - P[1][0] || 1) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * d + (t3 - t2) * m1; }); };
// a stretch of the hull; open: the angle from the top at which the cockpit's rim lies, in: how far inside the skin
function shell(z0, z1, { open = 0, inn = 0, nz = 14, na = 30, caps = false } = {}) {
  const P = [], I = []; for (let i = 0; i <= nz; i++) { const z = z0 + (z1 - z0) * i / nz, [w, h, y] = hullAt(z), o = typeof open === 'function' ? open(z) : open; for (let j = 0; j <= na; j++) { const a = o + (2 * PI - 2 * o) * j / na, c = Math.cos(a), s = Math.sin(a), e = .84; P.push(Math.sign(s) * Math.abs(s) ** e * (w - inn), y + Math.sign(c) * Math.abs(c) ** e * (h - inn), z); if (i < nz && j < na) { const q = i * (na + 1) + j, r = q + na + 1; inn > .03 ? I.push(q, q + 1, r, r, q + 1, r + 1) : I.push(q, r, q + 1, r, r + 1, q + 1); } } }
  if (caps) for (const [i, f] of [[0, 1], [nz, 0]]) { const b = P.length / 3, [, , y] = hullAt(i ? z1 : z0); P.push(0, y, i ? z1 : z0); for (let j = 0; j <= na; j++) { const q = (i * (na + 1) + j) * 3; P.push(P[q], P[q + 1], P[q + 2]); } for (let j = 0; j < na; j++) f ? I.push(b, b + 1 + j, b + 2 + j) : I.push(b, b + 2 + j, b + 1 + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const rim = (z0, z1, open, r) => s => { const q = []; for (let i = 0; i <= 14; i++) { const z = z0 + (z1 - z0) * i / 14, [w, h, y] = hullAt(z), a = open(z), e = .84; q.push(new THREE.Vector3(s * Math.sin(a) ** e * (w - .02), y + Math.cos(a) ** e * (h - .02), z)); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 20, r, 8); g.deleteAttribute('uv'); return g; };

// where the driver's hips are, how far he leans back, how he sits and where his hands are
export const DRIVE = { y: .47, z: -.42, rec: -.16 };
export const sledPose = (q = 0, up = 0) => ({ ...HPOSE.seat, hips: [0, 0, q * .10], waist: [.10, -q * .06, q * .16], chest: [.12 - up * .1, -q * .10, q * .18], neck: [.06 + up * .05, -q * .12, -q * .26], hipL: [-1.60, .02, .05], hipR: [-1.60, -.02, -.05], knL: [.62, 0, 0], knR: [.62, 0, 0], anL: [.75, 0, 0], anR: [.75, 0, 0], gL: [.98, -1.0, 1.95, -.2], gR: [-.98, -1.0, 1.95, -.2], hL: HAND.grip, hR: HAND.grip });

export class Sled {
  constructor(X, { pink = false } = {}) {
    const C = pink ? paint('#e8638c', '#98315a', .7) : PAL.red, W = PAL.white, D = PAL.dark, N = PAL.navy, S = PAL.silver, k = this.kit = new Kit(), A = k.add.bind(k, 'root'), m = { mirror: true }; this.X = X; this.root = k.root;
    const open = z => .62 + .62 * clamp((z + .92) / .3) * clamp((.86 - z) / .34);
    A(shell(1.06, 2.02, { caps: true }), C); A(shell(.98, 1.06, { nz: 2, inn: -.012 }), PAL.yellow); A(shell(.78, .98, { nz: 4, caps: true, inn: .012 }), W); A(shell(-.95, .86, { open, nz: 26 }), W, { id: .52 }); A(shell(-.95, .86, { open, nz: 26, inn: .045 }), N, { id: .47 }); A(shell(-1.42, -.88, { caps: true, inn: .012 }), W);
    for (const s of [1, -1]) A(rim(-.95, .86, open, .035)(s), C, { id: .6 });
    // the two fins: they grow out of the flanks beside the seat and sweep up past the rocket
    const fin = [[-.62, .30], [-.30, .62], [.35, .86], [.98, 1.12], [1.62, 1.44], [1.52, 1.02], [1.36, .62], [1.18, .34], [.3, .22]], tip = [[1.06, 1.16], [1.66, 1.46], [1.565, 1.08]];
    for (const o of [{}, m]) { A(plate(fin, .10, .03), W, { p: [.60, 0, 0], r: [0, PI / 2, .0], ...o }); A(plate(tip, .135, .02), C, { p: [.60, 0, 0], r: [0, PI / 2, 0], ...o }); A(plate([[.1, .5], [.95, .88], [1.3, 1.02], [1.12, .6], [.2, .42]], .135, .02), C, { p: [.60, 0, 0], r: [0, PI / 2, 0], ...o });
      A(cyl(.055, .055, 2.5, 10), S, { p: [.36, .06, -1.25], r: [PI / 2, 0, 0], ...o }); A(ball(.056), S, { p: [.36, .06, 1.25], ...o }); for (const z of [-.95, .75]) A(box(.07, .22, .16, .02), D, { p: [.36, .15, z], ...o });
      A(box(.13, .2, .13, .03), D, { p: [.37, .56, .26], r: [-.3, 0, 0], ...o }); A(cyl(.032, .032, .2, 8), PAL.black, { p: [.37, .62, .22], r: [-.35, 0, 0], ...o }); A(ball(.045), PAL.fire, { p: [.37, .85, .14], ...o }); }
    // seat, dash, and the rocket behind
    A(box(.62, .62, .14, .05), N, { p: [0, .72, -.86], r: [-.14, 0, 0] }); A(box(.34, .2, .12, .04), C, { p: [0, 1.1, -.93], r: [-.14, 0, 0] });
    A(box(.78, .2, .1, .03), D, { p: [0, .66, .78], r: [-.5, 0, 0] }); for (let i = 0; i < 4; i++) A(ball(.042), i % 2 ? PAL.glow : PAL.fire, { p: [-.24 + i * .16, .70, .71] });
    A(cyl(.27, .3, .7, 28), S, { p: [0, .62, -1.72], r: [PI / 2, 0, 0] }); A(torus(.3, .045, PI * 2, 32), C, { p: [0, .62, -1.38] }); A(torus(.285, .05, PI * 2, 32), D, { p: [0, .62, -1.72] }); A(cyl(.24, .2, .02, 28), PAL.black, { p: [0, .62, -1.735], r: [PI / 2, 0, 0] }); A(cyl(.17, .17, .02, 24), paint('#7a2a14', '#3a1020', 0, 3, 1), { p: [0, .62, -1.75], r: [PI / 2, 0, 0] });
    k.bake({ side: THREE.DoubleSide }); k.emis(0, 0, 0, 1);
    // the windshield: a clear bubble with a white hoop
    { const h = torus(1, .045, PI, 30); h.scale(.50, .74, 1); const j = new Kit(); j.add('root', h, W, { p: [0, .58, .30], r: [-.12, 0, 0] }); j.bake({ side: THREE.DoubleSide }); this.root.add(j.root);
      const g = new THREE.SphereGeometry(1, 32, 20, 0, PI, 0, PI / 2); g.scale(.50, .74, .62); this.glass = new THREE.Mesh(g, fxMaterial('void main(){ float e=abs(vUv.x-.5)*2.; float s=smoothstep(.0,.02,vUv.x*1.3+vUv.y*.5-.62)*(1.-smoothstep(.10,.12,vUv.x*1.3+vUv.y*.5-.62)); o=vec4(mix(vec3(.72,.90,1.),vec3(1.),s),.10+.16*pow(e,3.)+s*.22); }', {}, { add: false })); this.glass.matrixAutoUpdate = false; this.glass.frustumCulled = false; this.glass.renderOrder = 2; this.gm = new THREE.Matrix4().makeTranslation(0, .58, .30); X.fx.root.add(this.glass); }
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3.9), fxMaterial('void main(){ float d=length(vUv-.5)*2.; if(d>1.) discard; o=vec4(.05,.06,.20,.5*(1.-smoothstep(.55,.98,d))); }', {}, { add: false })); this.shade.rotation.x = -PI / 2; this.shade.position.y = .035; this.shade.matrixAutoUpdate = true; this.sm = new THREE.Matrix4().makeRotationX(-PI / 2).setPosition(0, .03, .1); this.shade.matrixAutoUpdate = false; this.shade.frustumCulled = false; X.fx.root.add(this.shade);
    this.flames = [X.fx.flame(this.root, { p: [0, .62, -1.74], r: [PI / 2, 0, 0], len: 1.5, w: .27, ...(pink ? { col: '#ff6a9a' } : {}) })]; this.burn(0); this.visible = true;
  }
  set visible(v) { this.root.visible = this.glass.visible = this.shade.visible = v; } get visible() { return this.root.visible; }
  // the rocket: 0 out, 1 full
  burn(v) { this.fire = v; const f = this.flames[0]; f.a = Math.min(1.2, v * 1.6); f.len = .25 + 1.35 * v; f.w = .2 + .08 * v; this.kit.each(u => u.uEmis.value.z = v * 1.6); }
  // after every move of the root
  sync() { this.root.updateMatrixWorld(true); this.glass.matrix.multiplyMatrices(this.root.matrixWorld, this.gm); this.glass.matrixWorldNeedsUpdate = true; this.shade.matrix.multiplyMatrices(this.root.matrixWorld, this.sm); this.shade.matrixWorldNeedsUpdate = true; }
  // the driver's hips and attitude, for a figure that is moved by its hips
  seat(p, q, rec = DRIVE.rec) { p.set(0, DRIVE.y, DRIVE.z).applyQuaternion(this.root.quaternion).add(this.root.position); q.copy(this.root.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), rec)); }
  off() { this.flames.forEach(f => { f.a = 0; f.kill(); f.dead = true; }); this.glass.parent?.remove(this.glass); this.shade.parent?.remove(this.shade); this.root.parent?.remove(this.root); this.root.traverse(o => o.geometry?.dispose()); this.kit.mats.forEach(m => m.dispose()); this.glass.geometry.dispose(); this.glass.material.dispose(); this.shade.geometry.dispose(); this.shade.material.dispose(); }
}
