// VYBER 5, design "E": the full robot, measured off art/robot/vyber_E2.png (front and back views).
// 1 unit = 187.5 px of the front view at 3x. Feet at y 0, top of the helmet at y 10. Face +Z. Same joint names as vyber.js.
import { THREE } from './engine.js';
import { Loft, loft, panel, plate, cyl, ball, box, Kit } from './geo.js';
import { Rig, POSE } from './rig.js';
import { PAL_E, SEAT, solid, buildHeadE, buildJetE } from './vyber_e.js';

const PI = Math.PI, P = PAL_E, spow = (v, e) => Math.sign(v) * Math.abs(v) ** e, lerp = (a, b, t) => a + (b - a) * t, cl = x => Math.min(1, Math.max(0, x));
const curve = pts => y => { if (y <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (y - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; };
export const HEAD_K = .736;                                                   // head units -> robot units
export const J = { hips: 5.73, waist: 6.45, chest: 7.0, neck: 8.92, hip: 5.53, sh: 8.4, arm: 1.45, fore: 1.62, thigh: 2.0, shin: 2.72, foot: .92 };

// point on a loft at angle a (0 = front, towards +x), lifted by o
const on = (L, a, y, o = 0) => { const r = L.at(y), e = 2 / r.n; return [r.ox + (r.rx + o) * spow(Math.sin(a), e), y, r.oz + (r.rz + o) * spow(Math.cos(a), e)]; };
// armour plate wrapped round a loft from angle a0 to a1, between heights lo(a) and hi(a)
const wrap = (L, a0, a1, lo, hi, o = .04, th = .07, nu = 40, nv = 5) => { const f = typeof lo === 'function' ? lo : () => lo, g = typeof hi === 'function' ? hi : () => hi, m = (f((a0 + a1) / 2) + g((a0 + a1) / 2)) / 2; return solid((u, v) => { const a = lerp(a0, a1, u); return on(L, a, lerp(f(a), g(a), v), o); }, th, nu, nv, [0, m, 0]); };
// faceted convex block from cross-sections along z: [z, half width below, half width above, y0, y1]
function block(secs) {
  const R = secs.map(([z, w, t, y0, y1, k = .55]) => { const m = lerp(y0, y1, k); return [[-w, y0], [w, y0], [w, m], [t, y1], [-t, y1], [-w, m]].map(p => new THREE.Vector3(p[0], p[1], z)); }), T = [], C = new THREE.Vector3(); let n = 0; R.flat().forEach(p => { C.add(p); n++; }); C.divideScalar(n);
  const tri = (a, b, c) => { const nn = b.clone().sub(a).cross(c.clone().sub(a)); if (nn.lengthSq() < 1e-12) return; nn.dot(a.clone().add(b).add(c).divideScalar(3).sub(C)) < 0 ? T.push(a, c, b) : T.push(a, b, c); };
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < 6; j++) { const q = (j + 1) % 6; tri(R[i][j], R[i][q], R[i + 1][j]); tri(R[i + 1][j], R[i][q], R[i + 1][q]); }
  for (const r of [R[0], R[R.length - 1]]) for (let j = 1; j < 5; j++) tri(r[0], r[j], r[j + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.flatMap(p => [p.x, p.y, p.z]), 3)); g.computeVertexNormals(); return g;
}
// bend a flat plate in depth
const bend = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + f(p.getX(i), p.getY(i))); g.computeVertexNormals(); return g; };

export function forearmE(k, bone, sx) {
  const m = { mirror: sx < 0 }, L = new Loft([[-1.62, .44, .46, 2.5], [-1.5, .53, .55, 2.6], [-1.05, .57, .59, 2.6], [-.5, .52, .54, 2.6], [-.12, .45, .47, 2.6], [-.02, .38, .4, 2.5]], { seg: 40 });
  k.add(bone, L, P.steel, { ...m, id: .52 });
  // elbow: ribbed hinge at the front, amber disc behind
  k.add(bone, cyl(.27, .27, .6, 24), P.dark, { p: [-.3, .02, 0], r: [0, 0, -PI / 2] }); for (let i = 0; i < 4; i++) k.add(bone, box(.46, .085, .1, .02), i % 2 ? P.steel2 : P.slate, { p: [0, .2 - i * .1, .24 + i * .06], r: [-.5, 0, 0] });
  k.add(bone, cyl(.24, .22, .16, 26), P.gold, { p: [.06, .1, -.3], r: [-PI / 2, 0, 0], ...m }); k.add(bone, cyl(.15, .14, .04, 24), P.dome, { p: [.06, .1, -.45], r: [-PI / 2, 0, 0], ...m });
  // red band, stepping up to a block on the outside; separate cuff
  k.add(bone, wrap(L, -PI, PI, -1.17, -.88, .025, .05, 60, 3), P.red, { ...m, id: .31 }); k.add(bone, wrap(L, .75, 2.35, -1.17, -.5, .04, .06, 20, 4), P.red, { ...m, id: .31 });
  k.add(bone, wrap(L, -PI, PI, -1.56, -1.21, .035, .05, 60, 4), P.steel, { ...m, id: .58 }); k.add(bone, wrap(L, -.75, .55, a => -.82, a => -.16 - .05 * Math.abs(a), .03, .05, 16, 4), P.steel, { ...m, id: .55 });
  // golden blade
  const b = { p: [0, 0, -.02], ...m };
  k.add(bone, plate([[.46, -1.34], [.74, -1.0], [.98, -.52], [1.07, -.05], [1.05, .3], [.92, .74], [.87, .42], [.8, .12], [.7, -.12], [.46, -.32]], .15, .035), P.gold, b);
  k.add(bone, plate([[.54, -1.24], [.74, -.98], [.98, -.5], [1.065, -.05], [1.045, .3], [.925, .7], [.95, .3], [.92, -.06], [.81, -.52]], .22, .05), P.gold, b);
}
export function fistE(k, bone, sx) {
  const m = { mirror: sx < 0 }; k.add(bone, loft([[-.24, .33, .35, 2.4], [-.06, .36, .38, 2.4], [.1, .36, .38, 2.4]], { seg: 28 }), P.black, m);
  k.add(bone, box(.58, .5, .8, .1), P.black, { p: [.04, -.4, 0], ...m });                                            // back of the hand
  for (let i = 0; i < 4; i++) { const z = .3 - i * .2, d = i === 0 || i === 3 ? .03 : 0; k.add(bone, box(.56, .27, .185, .05), P.black, { p: [.0, -.68 + d, z], ...m }); k.add(bone, box(.2, .36, .18, .05), P.black2, { p: [-.27, -.56 + d, z], ...m }); }
  k.add(bone, box(.19, .42, .2, .05), P.black2, { p: [-.2, -.45, .45], r: [0, 0, .55], ...m }); k.add(bone, box(.17, .24, .18, .05), P.black2, { p: [-.03, -.62, .46], r: [0, 0, 1.1], ...m });
}

function shoulder(k, S, sx) {
  const m = { mirror: sx < 0 }, sh = 'sh' + S, pad = 'pad' + S;
  k.add(sh, ball(.55, 1, 1, 32), P.black, { ...m, id: .11 }); k.add(sh, loft([[-.74, .4, .42, 2.4], [-.68, .46, .48, 2.5], [-.3, .5, .52, 2.4], [0, .46, .5]], { seg: 32 }), P.black, { ...m, id: .11 });
  k.add(sh, loft([[-1.27, .3, .32, 2.6], [-1.19, .42, .44, 2.7], [-.8, .43, .45, 2.7], [-.62, .4, .42, 2.6]], { seg: 32 }), P.slate, m);
  // the shell: inner edge hugs the shoulder ball, golden rim sweeps under the arm and up to a point
  const A = [[-.3, .3, .44], [-.24, -.2, .6], [-.08, -.3, .64], [.2, .0, .62], [.44, .3, .34], [.34, .38, 0]], B = [[-.47, .3, .44], [-.42, -.46, .64], [-.05, -.68, .74], [.7, -.3, .64], [1.07, .42, .36], [1.08, 1.16, 0]], KS = [0, .17, .34, .6, .82, 1];
  const at = (Q, s) => { let i = 0; while (i < 4 && s > KS[i + 1]) i++; const t = (s - KS[i]) / (KS[i + 1] - KS[i]); return [0, 1, 2].map(c => lerp(Q[i][c], Q[i + 1][c], t)); };
  const f = (u, v, o = 0) => { const d = u < .5 ? 1 : -1, s = 1 - Math.abs(u - .5) * 2, a = at(A, s), b = at(B, s), bow = Math.sin(PI * v) * .07 * (1 - s * .4); const c = [0, 1, 2].map(i => lerp(a[i], b[i], v)); c[2] += (bow + o) * (1 - s ** 8); c[1] -= Math.sin(PI * v) * .12 * s ** 3; return [c[0], c[1], c[2] * d]; };
  const len = u => { const s = 1 - Math.abs(u - .5) * 2, a = at(A, s), b = at(B, s); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }, rim = u => 1 - Math.min(.9, .17 / Math.max(.17, len(u)));
  for (const [u0, u1] of [[0, .5], [.5, 1]]) { const U = u => lerp(u0, u1, u), c = [.3, .1, 0]; k.add(pad, solid((u, v) => f(U(u), v * .98), .05, 60, 10, c), P.red, { ...m, id: .35 }); k.add(pad, solid((u, v) => f(U(u), lerp(rim(U(u)), 1.01, v), .045), .06, 60, 3, c), P.gold, { ...m, id: .75 }); }
}

function leg(k, S, sx) {
  const m = { mirror: sx < 0 }, hip = 'hip' + S, kn = 'kn' + S, an = 'an' + S;
  // hip: ribbed sleeve, then the slate thigh
  k.add(hip, ball(.5, 1, 1, 28), P.dark, m); for (let i = 0; i < 3; i++) k.add(hip, loft([[0, .5, .54], [.02, .56, .6, 2.2, 0, 0, 1], [.09, .56, .6, 2.2, 0, 0, 1], [.11, .5, .54]], { seg: 36 }), i % 2 ? P.dark : P.steel2, { p: [.02, -.18 + i * .11, 0], r: [0, 0, -.42], ...m });
  k.add(hip, loft([[-1.78, .34, .36, 2.4], [-1.66, .42, .46, 2.5], [-1.2, .54, .58, 2.5], [-.6, .58, .63, 2.5], [-.25, .57, .62, 2.5], [-.12, .5, .55, 2.4]], { seg: 40 }), P.slate, m);
  // knee: amber dome, golden side rings, ribbed joint
  k.add(kn, ball(.4, 1.05, 1, 28), P.dark, m); for (let i = 0; i < 5; i++) k.add(kn, box(.6, .11, .14, .03), i % 2 ? P.dark : P.steel2, { p: [0, .3 - i * .15, -.34 - .1 * Math.sin(i / 4 * PI)], r: [(i - 2) * .3, 0, 0] });
  k.add(kn, loft([[-.1, .36, .46], [0, .4, .5, 2, 0, 0, 1], [.08, .37, .47]], { seg: 36 }), P.black, { p: [0, .0, .36], r: [PI / 2, 0, 0] }); k.add(kn, ball(.36, 1.24, .86, 36), P.dome, { p: [0, 0, .42] });
  for (const x of [1, -1]) { k.add(kn, cyl(.22, .2, .16, 26), P.gold, { p: [.38 * x, .02, -.02], r: [0, 0, -PI / 2 * x] }); k.add(kn, cyl(.12, .12, .02, 22), P.dome, { p: [.54 * x, .02, -.02], r: [0, 0, -PI / 2 * x] }); }
  // shin: black tube flaring to the ankle, open below and arched over the foot, in a silver frame
  const L = new Loft([[-2.95, .84, .96, 2.5, 0, .03], [-2.5, .79, .9, 2.5, 0, .02], [-1.7, .69, .76, 2.5], [-.8, .62, .68, 2.5], [-.05, .61, .66, 2.5]], { seg: 48 }), F = (a, w) => Math.max(0, 1 - Math.abs(a) / w), Bk = a => Math.max(0, 1 - (PI - Math.abs(a)) / .8);
  const lo = a => -2.84 + .62 * F(a, 1.15) ** .8 + .2 * Math.min(1, Bk(a) * 1.6), hi = a => -.08 - .5 * F(a, .85) - .3 * Math.min(1, Bk(a) * 2);
  k.add(kn, wrap(L, -PI, PI, lo, hi, 0, .08, 84, 12), P.black, { ...m, id: .11 }); k.add(kn, loft([[-2.4, .5, .56], [-.3, .42, .46]], { seg: 24 }), P.ink);
  const Fr = { ...m, id: .52 }, ridge = a => .11 * Math.max(0, 1 - Math.abs(a) / .34);
  k.add(kn, solid((u, v) => { const a = lerp(-1.75, 1.75, u), y = lerp(lo(a) - .02, hi(a) + .03, v), top = cl((y + .62) / .06), bot = 1 - cl((y - lo(a) - .36) / .06); return on(L, a, y, .05 + ridge(a) * (1 - top) * (1 - bot) + .035 * Math.max(top, bot)); }, .08, 72, 44, [0, -1.4, 0]), P.steel, Fr);
  const w = curve([[0, .95], [.2, .3], [.74, .27], [.9, .62], [1, .85]]); for (const x of [1, -1]) k.add(kn, solid((u, v) => { const a = lerp(w(v), 1.76, u), y = lerp(lo(a) + .42, -.64, v); return on(L, x * a, y, .072); }, .04, 20, 26, [0, -1.4, 0]), P.black, { ...m, id: x > 0 ? .11 : .12 });
  // back: the same frame in black, with a hatch
  k.add(kn, wrap(L, 1.68, 2 * PI - 1.68, a => lo(a > PI ? a - 2 * PI : a) - .02, a => lo(a > PI ? a - 2 * PI : a) + .42, .1, .12, 40, 4), P.black2, { ...m, id: .17 }); k.add(kn, wrap(L, 1.68, 2 * PI - 1.68, a => lo(a > PI ? a - 2 * PI : a) + .3, -.5, .055, .08, 40, 6), P.black, { ...m, id: .11 }); k.add(kn, wrap(L, 2.5, 2 * PI - 2.5, -2.1, -.75, .085, .06, 16, 4), P.black2, { ...m, id: .19 }); k.add(kn, wrap(L, 1.68, 2 * PI - 1.68, -.6, a => hi(a > PI ? a - 2 * PI : a) + .05, .1, .12, 40, 4), P.black2, { ...m, id: .21 });
  // foot: a round boot, red instep between black heel and domed toe cap
  k.add(an, ball(.42), P.dark); for (let i = 0; i < 3; i++) k.add(an, loft([[0, .44, .48], [.09, .44, .48]], { seg: 24 }), i % 2 ? P.dark : P.steel2, { p: [0, .02 + i * .1, 0] });
  const Q = { seg: 48, sub: 6 };
  k.add(an, loft([[-.92, .6, 1.2, 2.35, 0, .3], [-.89, .66, 1.26, 2.35, 0, .3], [-.76, .67, 1.27, 2.35, 0, .3], [-.73, .62, 1.21, 2.35, 0, .3]], Q), P.black2, { ...m, id: .3 });                                         // sole
  k.add(an, loft([[-.8, .6, .56, 2.3, 0, -.36], [-.5, .62, .58, 2.3, 0, -.37], [-.2, .57, .54, 2.2, 0, -.35], [-.04, .46, .44, 2.1, 0, -.31], [.02, .3, .3, 2, 0, -.28]], Q), P.black, m);                                    // heel
  k.add(an, loft([[-.8, .56, .86, 2.4, 0, .42], [-.5, .56, .8, 2.4, 0, .38], [-.2, .53, .66, 2.3, 0, .28], [.08, .48, .52, 2.2, 0, .17], [.34, .4, .38, 2, 0, .06]], Q), P.red, m);                                         // instep
  k.add(an, loft([[-.8, .62, .6, 2.3, 0, .93], [-.66, .635, .62, 2.25, 0, .92], [-.5, .61, .6, 2.2, 0, .885], [-.36, .54, .54, 2.1, 0, .83], [-.25, .42, .43, 2, 0, .77], [-.18, .25, .26, 2, 0, .71], [-.16, .02, .02, 2, 0, .69]], Q), P.black, { ...m, id: .23 }); // toe cap: a low dome
}

export function buildVyberE({ docked = true } = {}) {
  const k = new Kit(), c = 'chest', two = (b, g, mt, o = {}) => { k.add(b, g, mt, o); k.add(b, g, mt, { ...o, mirror: true }); };
  k.bone('hips', 'root', 0, J.hips, 0); k.bone('waist', 'hips', 0, J.waist - J.hips, 0); k.bone(c, 'waist', 0, J.chest - J.waist, 0); k.bone('neck', c, 0, J.neck - J.chest, 0);
  for (const [S, x] of [['L', 1], ['R', -1]]) {
    k.bone('sh' + S, c, x * 1.73, J.sh - J.chest, 0); k.bone('pad' + S, c, x * 1.73, J.sh - J.chest, 0); k.bone('el' + S, 'sh' + S, 0, -J.arm, 0); k.bone('wr' + S, 'el' + S, 0, -J.fore, 0);
    k.bone('hip' + S, 'hips', x * .7, J.hip - J.hips, 0); k.bone('kn' + S, 'hip' + S, 0, -J.thigh, 0); k.bone('an' + S, 'kn' + S, 0, -J.shin, 0); k.bone('wing' + S, c, x * .75, 1.4, -.98);
  }
  // ---- pelvis and belt
  const hip = new Loft([[-.62, .24, .34, 2.4], [-.45, .42, .5, 2.5], [-.2, .78, .66, 2.6], [.1, 1.08, .76, 2.7], [.38, 1.07, .76, 2.7], [.6, .96, .7, 2.6]], { seg: 48 }); k.add('hips', hip, P.black);
  k.add('hips', panel(hip, -.34, .34, x => -.6 + Math.abs(x) * .3, .5, .035), P.black2);
  const belt = new Loft([[.5, 1.0, .74, 2.7], [.84, .97, .72, 2.7]], { seg: 48 }); k.add('hips', wrap(belt, -PI, PI, .53, .81, .06, .12, 72, 3), P.gold, { id: .7 });
  k.add('hips', plate([[-.26, .26], [.26, .26], [.33, .05], [.2, -.24], [0, -.38], [-.2, -.24], [-.33, .05]], .14, .04), P.gold, { p: [0, .62, .82], id: .7 }); k.add('hips', cyl(.31, .28, .12, 36), P.gold, { p: [0, .62, .86], r: [PI / 2, 0, 0] }); k.add('hips', ball(.235, 1, .62, 32), P.gem, { p: [0, .62, .95] });
  // ---- waist
  const wa = new Loft([[-.05, .84, .62, 2.6], [.2, .84, .62, 2.6], [.5, .92, .67, 2.6], [.75, .96, .68, 2.6]], { seg: 44 }); k.add('waist', wa, P.slate);
  const gw = curve([[.02, .3], [.5, .47], [.85, .6]]); for (const x of [1, -1]) k.add('waist', solid((u, v) => { const y = lerp(.02, .62, v), q = gw(y) * u; return [q, y, wa.z(q, y) + .06]; }, .1, 8, 10, [0, .3, 0]), P.gold, { id: .71, mirror: x < 0 });
  // ---- chest
  const ch = new Loft([[-.08, .86, .64, 2.6], [.12, 1.06, .76, 2.7], [.55, 1.32, .93, 2.8, 0, .02], [1.0, 1.31, 1.0, 2.8, 0, .02], [1.36, 1.24, .94, 2.7], [1.52, 1.0, .74, 2.5], [1.6, .66, .5, 2.3]], { seg: 52 }); k.add(c, ch, P.black, { id: .11 });
  two(c, panel(ch, .02, 1.22, x => .62 + Math.max(0, x - .75) * .55, x => 1.42 - Math.max(0, x - .7) * .3, .09, { nx: 24, ny: 12 }), P.black, { id: .15 });        // breast plates
  two(c, panel(ch, .0, .62, x => Math.max(-.05, (x - .52) * 2.2), x => .36, .07, { nx: 14, ny: 5 }), P.gold, { id: .71 });
  // the great red V, standing off the chest, its ends sweeping up past the neck
  const vz = (x, y) => { const a = Math.abs(x); return 1.34 - .2 * Math.min(a, 1.15) - .45 * Math.max(0, a - 1.15) - .34 * cl(.8 - y); }, vp = { p: [0, 0, 0] };
  two(c, bend(plate([[0, -.25], [1.15, 1.6], [1.28, 1.93], [1.07, 2.14], [0, .8]], .2, .045), vz), P.redV, vp); two(c, bend(plate([[1.27, 1.92], [1.9, 2.42], [1.07, 2.14]], .19, .04), vz), P.redV, vp);
  // collar
  { const cf = (o, h) => (u, v) => { const a = (2 * u - 1) * PI, f = Math.max(0, 1 - Math.abs(a) / 1.2), y = 1.6 - .32 * f + h * v; return [(.86 - .2 * v + o) * Math.sin(a), y, .0 + (.72 - .14 * v + o + .14 * f) * Math.cos(a)]; }; k.add(c, solid(cf(.03, .22), .12, 64, 4, [0, 1.6, 0]), P.black, { id: .16 }); }
  // ---- backpack
  k.add(c, block([[-.86, .34, .28, .2, 1.72], [-1.38, .3, .24, .3, 1.66], [-1.5, .22, .18, .42, 1.5]].map(a => [...a, .8])), P.black, { id: .24 }); k.add(c, block([[-1.3, .2, .16, 1.05, 1.6], [-1.6, .16, .12, 1.12, 1.52]]), P.black2); k.add(c, box(.5, .24, .4, .05), P.black2, { p: [0, .12, -.86] });
  for (const x of [.52, -.52]) { k.add(c, box(.36, 1.0, .5, .08), P.black, { p: [x, 1.12, -1.08] }); k.add(c, box(.2, .56, .08, .03), P.black2, { p: [x, 1.22, -1.34] }); const n = { p: [x, .58, -1.22], r: [.75, 0, 0] }; for (let i = 0; i < 3; i++) k.add(c, cyl(.17 + i * .015, .165 + i * .015, .12, 24), i % 2 ? P.steel2 : P.dark, { p: [x, .58 - i * .085, -1.22 - i * .08], r: [.75, 0, 0] }); k.add(c, cyl(.12, .12, .02, 20), P.fire, { p: [x, .405, -1.385], r: [.75, 0, 0] }); }
  // ---- arms, legs, swept back wings
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    shoulder(k, S, sx); forearmE(k, 'el' + S, sx); fistE(k, 'wr' + S, sx); leg(k, S, sx);
    const q = pts => pts.map(([x, y]) => [x - .75, y - 8.4]), w = (pts, th, mt, z, id) => k.add('wing' + S, plate(q(pts), th, .025), mt, { mirror: sx < 0, p: [0, 0, z], id });
    w([[.66, 8.52], [1.08, 8.3], [1.28, 7.7], [1.9, 5.9], [2.36, 4.65], [2.68, 3.4], [2.72, 1.97], [2.5, 3.2], [2.14, 4.5], [1.68, 5.8], [1.1, 7.5], [.86, 7.95], [.56, 8.1]], .2, P.cape, 0, .41);
    w([[.56, 8.1], [.9, 7.95], [1.14, 7.45], [1.36, 6.8], [1.02, 6.56], [.62, 5.95], [.42, 6.7], [.15, 7.25], [.42, 7.95]], .1, P.cape, 0, .43); w([[1.36, 6.85], [1.72, 5.8], [2.18, 4.5], [1.88, 3.63], [1.5, 4.1], [1.1, 4.6], [.95, 5.2], [.77, 5.75], [.62, 5.98], [1.02, 6.6]], .09, P.cape2, 0, .45); w([[2.18, 4.5], [2.54, 3.2], [2.72, 1.97], [2.42, 2.65], [2.2, 3.1], [1.88, 3.66]], .1, P.cape, 0, .47);
    k.add('wing' + S, box(.42, .5, .3, .06), P.cape2, { p: [-.05, -.02, .06], r: [0, 0, sx * .35] });
  }
  k.bake({ hi: .52 }); k.each(u => u.uEmisCol.value[1].set('#ff9a3a')); const b = k.bones, V = { kit: k, root: k.root, b };
  V.head = buildHeadE(); V.head.root.scale.setScalar(HEAD_K); b.neck.add(V.head.root); V.jet = buildJetE(); V.head.root.add(V.jet.root); V.jet.root.position.copy(SEAT.p); V.jet.root.rotation.x = SEAT.rx;
  V.dock = a => { V.jet.root.visible = V.jet.glass.visible = !!a; V.jet.crest(1); V.jet.engines(1); V.jet.seat(1); V.jet.burn(0); }; V.dock(docked);
  // the shoulder shells follow the arms only part of the way
  const q0 = new THREE.Quaternion(); V.sync = () => { for (const S of ['L', 'R']) b['pad' + S].quaternion.copy(q0).slerp(b['sh' + S].quaternion, .35); }; V.glassSync = () => V.jet.sync();
  V.wings = a => { for (const [S, x] of [['L', 1], ['R', -1]]) b['wing' + S].rotation.set(.07 + .1 * a, x * -.12 * a, x * (.02 + 1.25 * a)); }; V.wings(0);
  V.eyes = a => V.head.eyes(a); V.chestGlow = a => k.emis(undefined, a); V.jets = a => k.emis(undefined, undefined, undefined, a); k.emis(0, 0, 0, 0); V.eyes(1.05);
  V.rig = new Rig(k); V.rig.extra = V.sync; V.rig.set(POSE_E.sheet); return V;
}
// the stance on the drawing
export const POSE_E = { sheet: { p: [0, 0, 0], shL: [.02, 0, .15], shR: [.02, 0, -.15], elL: [-.12, 0, .14], elR: [-.12, 0, -.14], hipL: [0, .1, .29], hipR: [0, -.1, -.29], knL: [0, .05, -.14], knR: [0, -.05, .14], anL: [0, .3, -.13], anR: [0, -.3, .13] },
  // one knee down; the long shins need their own angles
  kneel: { p: [0, -2.75, 0], hips: [.12, .15, 0], waist: [.12, 0, 0], chest: [.16, 0, 0], neck: [.05, 0, 0], shL: [-.95, 0, .2], elL: [-.65, 0, -.2], shR: [.1, 0, -.3], elR: [-.35, 0, 0], hipL: [-2.1, .12, .1], knL: [2.0, 0, 0], anL: [-.02, 0, -.08], hipR: [-.12, -.1, -.12], knR: [1.62, 0, 0], anR: [.35, 0, 0] } };
