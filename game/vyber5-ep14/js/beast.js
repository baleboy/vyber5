// GILDORA, design "F" (see art/beast/gildora_F.png): four-legged fortress dragon with two crane arms.
// Measured off the side view, 75 px = 1 unit. Feet at y 0, nose towards +Z, back about 6.6 high (Vyber 5 is 10).
import { THREE, ease, clamp } from './engine.js';
import { loft, plate, cyl, ball, box, horn, torus, Kit, paint } from './geo.js';
import { solid } from './vyber_e.js';

const PI = Math.PI, V = (...a) => new THREE.Vector3(...a), lerp = (a, b, t) => a + (b - a) * t, spow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
const E = {
  green: paint('#678f7c', '#304b45', .42), green2: paint('#577b6b', '#293f3a', .38), rust: paint('#94805a', '#4c4230', .3), bronze: paint('#988460', '#54442c', .45), throat: paint('#c0603f', '#6c2d23', .4), mech: paint('#76667f', '#352d3d', .5), mech2: paint('#574b60', '#282230', .4), dark: paint('#2b2731', '#121016', .3),
  bone: paint('#bda985', '#6d5b43', .3), tooth: paint('#e6dcc2', '#9a8a6c', .2), steel: paint('#b4bdc2', '#5f696f', .7), ink: paint('#131116', '#09080b', 0), mouth: paint('#5f2834', '#32131d', 0), tongue: paint('#c0707a', '#8a434f', .2),
  eye: paint('#4a3d20', '#2a2214', 0, 1, .9), core: paint('#5a1a20', '#2c0c12', .6, 2, 1.1), fire: paint('#4a3428', '#241814', 0, 3, 1.1),
};
// smooth curve through [t, value] points
const sm = P => t => { const n = P.length; if (t <= P[0][0]) return P[0][1]; if (t >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (t > P[i + 1][0]) i++; const s = k => k <= 0 || k >= n - 1 ? (k <= 0 ? (P[1][1] - P[0][1]) / (P[1][0] - P[0][0]) : (P[n - 1][1] - P[n - 2][1]) / (P[n - 1][0] - P[n - 2][0])) : (P[k + 1][1] - P[k - 1][1]) / (P[k + 1][0] - P[k - 1][0]), h = P[i + 1][0] - P[i][0], q = (t - P[i][0]) / h, a = q * q, b = a * q; return P[i][1] * (2 * b - 3 * a + 1) + s(i) * h * (b - 2 * a + q) + P[i + 1][1] * (3 * a - 2 * b) + s(i + 1) * h * (b - a); };
const flat = T => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.flatMap(p => [p.x, p.y, p.z]), 3)); g.computeVertexNormals(); return g; };
// faceted body through outlines [z, [[x,y]...]] ; open = outline not closed. Faces point away from the axis (0, yc).
export function strips(secs, { open = false, yc = 0, xc = 0, caps = true } = {}) {
  const T = [], R = secs.map(([z, q]) => q.map(([x, y]) => V(x, y, z))), tri = (a, b, c, o) => { const n = b.clone().sub(a).cross(c.clone().sub(a)); if (n.lengthSq() < 1e-12) return; n.dot(a.clone().add(b).add(c).divideScalar(3).sub(o)) < 0 ? T.push(a, c, b) : T.push(a, b, c); };
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < R[i].length - (open ? 1 : 0); j++) { const q = (j + 1) % R[i].length, m = R[i][j].clone().add(R[i][q]).add(R[i + 1][j]).add(R[i + 1][q]).divideScalar(4), o = V(xc, yc, m.z); tri(R[i][j], R[i][q], R[i + 1][j], o); tri(R[i + 1][j], R[i][q], R[i + 1][q], o); }
  const up = secs[0][0] <= secs[secs.length - 1][0] ? 1 : -1; if (caps) for (const [r, d] of [[R[0], up], [R[R.length - 1], -up]]) for (let j = 1; j < r.length - 1; j++) tri(r[0], r[j], r[j + 1], r[0].clone().add(V(0, 0, d)));
  return flat(T);
}
// loft along the line a -> b, rings [t, rx, rz]
export function limb(a, b, rings, o = {}) { const A = V(...a), B = V(...b), L = A.distanceTo(B), g = loft(rings.map(([t, rx, rz, n, ...r]) => [t * L, rx, rz ?? rx, n ?? 2, ...r]), { seg: 28, ...o }), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); g.applyQuaternion(q); g.translate(A.x, A.y, A.z); return g; }
export const sheet = (f, nu, nv, flip) => { const P = [], I = [], W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, q = [a, a + 1, a + W, a + 1, a + W + 1, a + W]; I.push(...(flip ? q.reverse() : q)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const h = g.toNonIndexed(); h.computeVertexNormals(); return h; };
const spike = (p, d, L, r) => { const D = V(...d).normalize().multiplyScalar(L); return horn([p, [p[0] + D.x * .5, p[1] + D.y * .5, p[2] + D.z * .5], [p[0] + D.x, p[1] + D.y, p[2] + D.z]], r, .008, { n: 6, seg: 12 }); };

// ---------- the barrel of the body ----------
const CY = 4, N = 2.25, top = sm([[-3.3, 4.1], [-2.9, 4.65], [-1.9, 5.75], [-.7, 6.4], [.8, 6.57], [2.1, 6.25], [2.9, 5.75], [3.4, 5.05], [3.75, 4.55], [3.95, 4.02]]), bot = sm([[-3.3, 3], [-2.9, 2.65], [-1.9, 2.25], [-.7, 2.05], [.8, 2.05], [2.1, 2.25], [2.9, 2.6], [3.4, 2.98], [3.75, 3.4], [3.95, 3.98]]), hw = sm([[-3.3, .85], [-2.9, 1.25], [-1.9, 1.9], [-.7, 2.25], [.8, 2.3], [2.1, 2.05], [2.9, 1.7], [3.4, 1.28], [3.75, .75], [3.95, .02]]);
const at = (a, z, o = 0) => { const c = Math.cos(a), h = c >= 0 ? top(z) - CY : CY - bot(z), e = 2 / N; return [(hw(z) + o) * spow(Math.sin(a), e), CY + (h + o) * spow(c, e), z]; };
const angOf = (y, z) => { const d = y - CY, h = d >= 0 ? top(z) - CY : CY - bot(z), r = clamp(Math.abs(d) / h, 0, 1); return Math.acos(Math.sign(d) * r ** (N / 2)); };
const side = (y, z, o = 0) => at(angOf(y, z), z, o)[0];
const FL = { z: 2.15, r: 1.12, y: 3.9 }, RL = { z: -1.75, r: 1.2, y: 3.7 };                       // wheel arches over the legs
const lower = z => { let y = 3.75; for (const q of [FL, RL]) { const d = Math.abs(z - q.z) / q.r; if (d < 1) y = Math.max(y, q.y + q.r * Math.sqrt(1 - d * d)); } return y; };

export const BEAST_K = 1.28;   // overall size: back at 8.4, arms well above Vyber 5's head
export const JB = { neck: 5, seg: .74, tail: 10, tseg: .95 };
export function buildGildoraF() {
  const k = new Kit(), two = (b, g, m, o = {}) => { k.add(b, g, m, o); k.add(b, g, m, { ...o, mirror: true }); };
  k.bone('body', 'root', 0, 0, 0); k.bone('plate', 'body', 0, 0, 0); k.bone('inner', 'body', 0, 0, 0);
  // ---- inner hull, ribs of machinery at the flanks, segmented belly
  k.add('body', solid((u, v) => at(u * 2 * PI, lerp(-3.3, 2.2, v), -.12), .05, 48, 30, [0, CY, 0]), E.mech2); k.add('body', strips([[2.12, Array.from({ length: 20 }, (_, i) => { const p = at(i / 20 * 2 * PI, 2.2, -.14); return [p[0], p[1]]; })], [2.2, Array.from({ length: 20 }, (_, i) => { const p = at(i / 20 * 2 * PI, 2.2, -.14); return [p[0], p[1]]; })]], { yc: CY }), E.dark);
  for (let i = 0; i < 9; i++) { const z = -1.1 + i * .27; two('body', solid((u, v) => at(lerp(1.35, 2.15, u), z + (v - .5) * .17, -.03), .08, 10, 2, [0, CY, z]), i % 2 ? E.mech2 : E.mech, { id: .3 + (i % 2) * .1 }); }
  for (let i = 0; i < 9; i++) { const z0 = -3.2 + i * .62, z1 = z0 + .66; k.add('body', solid((u, v) => at(lerp(2.0, 2 * PI - 2.0, u), lerp(z0, z1, v), .02 + .06 * v), .08, 36, 3, [0, CY, (z0 + z1) / 2]), E.throat, { id: .15 + (i % 3) * .13 }); }
  // ---- shell: dome with wheel arches, bronze trim, collar, seams, rivets
  for (const x of [1, -1]) k.add('body', solid((u, v) => { const z = lerp(-3.2, 2.95, v); return at(angOf(lower(z), z) * u, z, .1); }, .12, 26, 90, [0, CY, 0]), E.green, { mirror: x < 0, id: .11 });
  for (const q of [FL, RL]) two('body', solid((u, v) => { const f = PI * (.02 + .96 * u), R = q.r - .03 + .27 * v, y = q.y + R * Math.sin(f), z = clamp(q.z + R * Math.cos(f), -3.25, 3.2); return [side(Math.min(y, top(z) - .02), z, .17), y, z]; }, .14, 40, 3, [0, q.y, q.z]), E.bronze, { id: .7 });
  two('body', solid((u, v) => { const z = lerp(RL.z + RL.r - .1, FL.z - FL.r + .1, u), y = 3.72 + .24 * v; return [side(y, z, .16), y, z]; }, .12, 12, 2, [0, 3.8, 0]), E.bronze, { id: .7 });
  k.add('body', solid((u, v) => { const z = 2.72 + .36 * v; return at(lerp(-1.42, 1.42, u), z, .2); }, .16, 44, 3, [0, CY, 2.9]), E.bronze, { id: .72 });
  for (const z of [-.45, 1.15]) for (const x of [1, -1]) k.add('body', solid((u, v) => at(lerp(.02, angOf(3.98, z), u), z + (v - .5) * .035, .115), .03, 24, 1, [0, CY, z]), E.green2, { mirror: x < 0, id: .9 });
  const rivet = (b, p, r = .075) => two(b, ball(r, 1, 1, 10), E.bronze, { p });
  for (const a of [.35, .8, 1.2]) rivet('body', at(a, 2.9, .24)); for (const q of [FL, RL]) for (const f of [.35, .95, 1.57, 2.2, 2.8]) { const R = q.r + .1, y = q.y + R * Math.sin(f), z = q.z + R * Math.cos(f); if (z < 2.7 && z > -2.9) rivet('body', [side(Math.min(y, top(z) - .05), z, .2), y, z]); }
  // spikes: a tall row along the spine, short ones on the flanks
  for (const [z, L] of [[2.25, .85], [1.35, 1.15], [.3, 1.4], [-.8, 1.35], [-1.75, 1.1], [-2.5, .85]]) k.add('body', horn([[0, top(z) - .1, z], [0, top(z) + L * .5, z - .12], [0, top(z) + L, z - .5]], .13 + L * .15, .01, { n: 8 }), E.bone);
  for (const [a, z, L] of [[.85, 1.75, .6], [.95, -1.0, .6], [.62, -2.1, .65]]) { const p = at(a, z, .05); two('body', spike(p, [p[0], p[1] - 3.6, 0], L, .2), E.bone); }
  // exhaust pipes on the flanks
  for (const z of [.55, -.45]) { const p = at(1.08, z, .02), d = V(.85, .62, -.12).normalize(), q = t => [p[0] + d.x * t, p[1] + d.y * t, p[2] + d.z * t]; two('body', limb(q(-.1), q(.12), [[0, .36], [1, .33]]), E.bronze); two('body', limb(q(0), q(.85), [[0, .25], [.3, .25, .25, 2, 0, 0, 1], [.31, .21], [.55, .21, .21, 2, 0, 0, 1], [.56, .25], [.8, .25, .25, 2, 0, 0, 1], [.81, .29], [1, .29]]), E.mech); two('body', limb(q(.84), q(.87), [[0, .2], [1, .2]]), E.ink); }
  // worn patches where the bronze shows through
  const blot = (b, a, z, R, sd, sx, o = .13) => { const nrm = at(a, z, 1), c = at(a, z), out = V(nrm[0] - c[0], nrm[1] - c[1], 0), f = (u, v) => { const t = u * 2 * PI, q = Math.max(v, .02) * R * (1 + .34 * Math.sin(t * 3 + sd) + .24 * Math.sin(t * 5 + sd * 2.3) + .14 * Math.sin(t * 9 + sd)); return at(a + Math.sin(t) * q * .42, z + Math.cos(t) * q, o); }, g = sheet(f, 30, 4), n = g.attributes.normal; let k0 = 0; for (let i = 0; i < n.count; i++) k0 += n.getX(i) * out.x + n.getY(i) * out.y; k.add(b, k0 < 0 ? sheet(f, 30, 4, true) : g, E.rust, { mirror: sx < 0, id: .11 }); };
  for (const sx of [1, -1]) for (let i = 0; i < 17; i++) { const q = n => { const h = Math.sin((i + 1) * n + sx * 3.7) * 4375.5; return h - Math.floor(h); }, z = lerp(-2.5, 2.4, q(12.9)), a = lerp(.12, angOf(lower(z) + .25, z), q(78.2)); blot('body', a, z, .07 + .17 * q(37.7) ** 2, i * 1.7, sx); }
  // ---- breast plate (breaks away) and what is behind it: ribs and the core
  const front = (x, y, o) => { let lo = 2.05, hi = 3.95; for (let i = 0; i < 22; i++) { const z = (lo + hi) / 2, h = y >= CY ? top(z) - CY : CY - bot(z); (Math.abs(x) / hw(z)) ** N + (Math.abs(y - CY) / h) ** N < 1 ? lo = z : hi = z; } return [x * (1 + o * .3), CY + (y - CY) * (1 + o * .3), lo + o]; };
  const PW = 1.72, up = x => 3.72 + Math.abs(x) * .52, dn = x => 2.78 + Math.abs(x) ** 2 * .16;
  for (const x of [1, -1]) k.add('plate', solid((u, v) => front(u * PW, lerp(dn(u * PW), up(u * PW), v), .14), .14, 20, 14, [0, CY, 2]), E.green, { mirror: x < 0, id: .12 });
  for (const x of [1, -1]) k.add('plate', solid((u, v) => front(u * PW, up(u * PW) - .2 * v + .03, .2), .15, 22, 2, [0, CY, 2]), E.bronze, { mirror: x < 0, id: .72 }); k.add('plate', solid((u, v) => front((v - .5) * .05, lerp(dn(0), up(0) - .2, u), .15), .03, 16, 1, [0, CY, 2]), E.green2, { id: .9 });
  for (let i = 0; i < 3; i++) { const z0 = 2.38 + i * .5, z1 = Math.min(z0 + .54, 3.93); k.add('plate', solid((u, v) => at(lerp(1.75, 2 * PI - 1.75, u), lerp(z0, z1, v), .02 + .06 * (1 - v)), .08, 40, 4, [0, CY, 2.2]), E.throat, { id: .15 + (i % 3) * .13 }); }
  for (const [x, d] of [[.42, .32], [1.35, .32]]) rivet('plate', front(x, up(x) - d, .15), .085);
  k.add('inner', ball(.72, 1, 1, 32), E.core, { p: [0, 3.55, 2.95] }); k.add('inner', torus(.82, .12), E.mech, { p: [0, 3.55, 2.75] }); k.add('inner', solid((u, v) => at(lerp(.9, 2 * PI - .9, u), lerp(2.1, 2.5, v), .02), .1, 40, 3, [0, CY, 2.3]), E.green2);
  k.add('inner', limb([0, 4.6, 3.5], [0, 2.75, 3.45], [[0, .2, .14], [.2, .27, .16], [.7, .15, .12], [1, .03, .03]]), E.steel); for (let i = 0; i < 4; i++) two('inner', horn([[.08, 4.35 - i * .42, 3.55], [.75 - i * .05, 4.42 - i * .42, 3.4], [1.35 - i * .12, 4.2 - i * .4, 2.85], [1.4 - i * .14, 3.95 - i * .36, 2.2]], .115, .07, { n: 18 }), E.steel);
  // ---- neck
  const TA = 1.85; let pr = 'body';
  for (let i = 0; i < JB.neck; i++) {
    const b = 'n' + i, r0 = 1.12 - i * .105, r1 = 1.12 - (i + 1) * .105, L = JB.seg; i ? k.bone(b, pr, 0, 0, L) : k.bone(b, pr, 0, 4.72, 2.75); pr = b; const f = (a0, a1, z0, z1, o, fl = 0) => (u, v) => { const a = lerp(a0, a1, u), r = lerp(r0, r1, v) + o + fl * (1 - v); return [r * .95 * Math.sin(a), r * Math.cos(a), lerp(z0, z1, v)]; };
    k.add(b, solid(f(0, 2 * PI, -.15, L + .15, -.17), .05, 32, 3, [0, 0, L / 2]), E.mech2); k.add(b, solid(f(-TA, TA, -.1, L + .02, .02, .07), .09, 32, 3, [0, 0, L / 2]), E.green, { id: .11 + (i % 2) * .06 }); k.add(b, solid(f(2.28, 2 * PI - 2.28, -.08, L + .02, -.02, .06), .08, 24, 3, [0, 0, L / 2]), E.throat, { id: .2 + (i % 2) * .13 });
    for (const [a, r] of [[1.98, .115], [2.17, .1]]) for (let j = 0; j < 4; j++) { const q = lerp(r0, r1, (j + .5) / 4) - .04; two(b, cyl(r, r, L / 4 - .02, 12), j % 2 ? E.mech2 : E.mech, { p: [q * .95 * Math.sin(a), q * Math.cos(a), j * L / 4], r: [PI / 2, 0, 0] }); }
    rivet(b, [(r0 + .09) * .95 * Math.sin(1.55), (r0 + .09) * Math.cos(1.55), .2], .07); k.add(b, horn([[0, r0 - .05, .35], [0, r0 + .28, .28], [0, r0 + .58, .05]], .17, .01, { n: 8 }), E.bone);
  }
  // ---- head: heavy wedge skull, right half fixed, left half comes off in the true form
  k.bone('head', pr, 0, .02, JB.seg - .02); k.bones.head.scale.set(1.3, 1.36, 1.16); k.bone('faceL', 'head', 0, 0, 0); k.bone('skullL', 'head', 0, 0, 0); k.bone('jaw', 'head', 0, -.28, -.05);
  const HS = [[-.35, [[0, .6], [.3, .58], [.6, .38], [.72, .05], [.6, -.34], [0, -.3]]], [.1, [[0, .86], [.32, .82], [.74, .55], [.9, .12], [.72, -.3], [0, -.24]]], [.55, [[0, .88], [.32, .8], [.7, .44], [.84, .06], [.7, -.27], [0, -.2]]], [.95, [[0, .7], [.24, .64], [.46, .34], [.68, .02], [.58, -.18], [0, -.16]]], [1.35, [[0, .54], [.2, .5], [.36, .26], [.52, 0], [.46, -.13], [0, -.12]]], [1.75, [[0, .5], [.22, .47], [.4, .26], [.49, .02], [.45, -.2], [0, -.16]]], [2.1, [[0, .43], [.26, .41], [.46, .22], [.47, -.06], [.41, -.35], [0, -.28]]], [2.36, [[0, .27], [.21, .26], [.35, .1], [.35, -.14], [.29, -.47], [0, -.42]]], [2.48, [[0, .06], [.13, .06], [.23, -.02], [.23, -.17], [.19, -.44], [0, -.42]]]];
  const half = s => HS.map(([z, q]) => [z, q.map(([x, y]) => [x * s, y * (s > 0 ? 1 : 1)])]);
  k.add('head', strips(half(-1), { open: true, yc: .05 }), E.green, { id: .11 }); k.add('faceL', strips(half(1), { open: true, yc: .05 }), E.green, { id: .11 });
  // roof of the mouth and the cannon in the throat
  k.add('head', strips(HS.slice(1).map(([z, q]) => [z, [[-q[4][0] + .06, q[4][1] + .03], [q[4][0] - .06, q[4][1] + .03], [q[4][0] - .06, q[4][1] - .01], [-q[4][0] + .06, q[4][1] - .01]]]), { yc: -.2 }), E.mouth); for (let i = 0; i < 3; i++) k.add('head', torus(.46 - i * .05, .07), i % 2 ? E.mouth : E.mech2, { p: [0, -.44, .42 - i * .13] }); k.add('head', cyl(.34, .34, .06, 28), E.fire, { p: [0, -.44, .16], r: [PI / 2, 0, 0] }); k.add('head', box(1.05, .7, .3, .06), E.mouth, { p: [0, -.45, -.16] });
  // per side: brow, eye, cheek plates, horns, spikes, nostril, teeth
  for (const [b, s] of [['faceL', 1], ['head', -1]]) {
    const m = { mirror: s < 0 };
    k.add(b, plate([[-.32, .0], [-.1, -.17], [.22, -.13], [.42, .08], [.4, .26], [-.05, .22]], .1, .02), E.ink, { p: [.7, .33, .66], r: [0, PI / 2 - .36, 0], ...m });
    k.add(b, plate([[-.2, -.02], [-.02, -.1], [.2, -.03], [.3, .12], [.02, .09]], .1, .015), E.eye, { p: [.745, .33, .7], r: [0, PI / 2 - .36, 0], ...m });
    k.add(b, strips([[-.2, [[.38, .9], [.76, .72], [.8, .56], [.5, .6]]], [.2, [[.34, .98], [.84, .7], [.86, .54], [.5, .6]]], [.6, [[.3, .95], [.8, .56], [.8, .45], [.45, .56]]], [1.0, [[.18, .76], [.54, .42], [.54, .33], [.25, .5]]], [1.42, [[.08, .56], [.27, .43], [.28, .37], [.12, .45]]]], { yc: .6 }), E.green2, { ...m, id: .19 });
    k.add(b, strips([[-.3, [[.6, .3], [.95, .12], [.9, -.22], [.55, -.36]]], [.35, [[.6, .2], [.98, .04], [.9, -.26], [.55, -.38]]], [.8, [[.5, .06], [.74, -.04], [.7, -.22], [.5, -.26]]]], { yc: 0 }), E.green2, { ...m, id: .21 });
    k.add(b, limb([.4, .7, .1], [.62, .9, -.22], [[0, .3], [1, .27]]), E.green2, { ...m, id: .23 }); k.add(b, horn([[.52, .8, -.05], [.92, 1.02, -.55], [1.2, 1.35, -1.1], [1.26, 2.0, -1.45]], .235, .01, { n: 22 }), E.bone, m);
    k.add(b, spike([.86, .18, -.1], [.55, .1, -1], .95, .16), E.bone, m); k.add(b, spike([.8, -.16, -.2], [.4, -.25, -1], .85, .14), E.bone, m);
    k.add(b, limb([.3, .22, 1.86], [.36, .2, 2.24], [[0, .1, .1], [.4, .2, .17], [.85, .17, .15], [1, .06, .06]]), E.green, { ...m, id: .11 }); k.add(b, plate([[-.15, -.06], [.03, -.09], [.15, .04], [.08, .1], [-.06, .05]], .05, .01), E.ink, { p: [.535, .235, 2.1], r: [0, PI / 2 - .12, 0], ...m }); for (const [z, y, h] of [[.15, .86, .22], [.5, .88, .26], [.85, .72, .22]]) k.add(b, spike([.17, y - .08, z], [.25, 1, -.35], h + .08, .13), E.green2, m);
    for (const [z, h, r] of [[2.3, .42, .11], [2.1, .12, .07], [1.94, .18, .075], [1.7, .46, .125], [1.44, .16, .085], [1.24, .24, .09], [1.02, .17, .085], [.82, .2, .085]]) { const i = HS.findIndex((q, n) => n < HS.length - 1 && z >= q[0] && z <= HS[n + 1][0]), t = (z - HS[i][0]) / (HS[i + 1][0] - HS[i][0]), x = lerp(HS[i][1][4][0], HS[i + 1][1][4][0], t) - .05, y = lerp(HS[i][1][4][1], HS[i + 1][1][4][1], t); k.add(b, spike([x, y + .05, z], [.08, -1, .08], h + .05, r), E.tooth, m); }
  }
  k.add('head', horn([[0, .3, 1.72], [0, .85, 2.02], [0, 1.32, 2.12], [0, 1.82, 2.02]], .25, .01, { n: 18 }), E.bone);
  // machine skull under the left half
  { const S = half(1).map(([z, q]) => [z, q.map(([x, y]) => [x * .9, y * .93])]); k.add('skullL', strips(S, { open: true, yc: .05 }), E.steel, { id: .5 }); k.add('skullL', cyl(.33, .3, .12, 24), E.dark, { p: [.6, .3, .6], r: [0, 0, -PI / 2 + .35] }); k.add('skullL', ball(.15), E.eye, { p: [.7, .3, .66] }); k.add('skullL', torus(.32, .06), E.steel, { p: [.68, .32, .62], r: [0, PI / 2 - .15, 0] }); for (let i = 0; i < 7; i++) k.add('skullL', spike([.47 - i * .012, -.2, .75 + i * .24], [.05, -1, 0], .26, .08), E.tooth); for (let i = 0; i < 3; i++) k.add('skullL', limb([.5, .5 - i * .25, -.35], [.72, .4 - i * .22, .25], [[0, .06], [1, .06]]), E.mech); }
  // ---- lower jaw
  const JS = [[-.3, .64, .02, -.56], [.3, .68, -.06, -.62], [.9, .56, -.12, -.5], [1.5, .45, -.13, -.45], [1.95, .4, -.04, -.5], [2.2, .27, -.02, -.44]];
  k.add('jaw', strips(JS.map(([z, w, t, b]) => [z, [[-w, t], [-w * .86, t], [-w * .8, t - .1], [w * .8, t - .1], [w * .86, t], [w, t], [w * .96, (t + b) / 2], [w * .62, b], [-w * .62, b], [-w * .96, (t + b) / 2]]]), { yc: -.24, caps: false }), E.green, { id: .13 }); for (const [z, w, t, b] of [[2.19, .28, -.025, -.44], [-.27, .63, .01, -.55]]) k.add('jaw', strips([[z - .03, [[-w, t], [w, t], [w * .96, (t + b) / 2], [w * .62, b], [-w * .62, b], [-w * .96, (t + b) / 2]]], [z + .03, [[-w, t], [w, t], [w * .96, (t + b) / 2], [w * .62, b], [-w * .62, b], [-w * .96, (t + b) / 2]]]], { yc: -.2 }), E.green, { id: .13 }); k.add('jaw', strips(JS.map(([z, w, t]) => [z, [[-w * .84, t - .05], [w * .84, t - .05], [w * .8, t - .12], [-w * .8, t - .12]]]), { yc: -.3 }), E.mouth);
  k.add('jaw', loft([[0, .26, .07], [.5, .3, .1], [1.0, .25, .09], [1.3, .15, .06], [1.42, .02, .02]], { seg: 20 }), E.tongue, { p: [0, -.09, .15], r: [PI / 2 - .05, 0, 0] });
  for (const [z, h, r] of [[2.06, .15, .07], [1.86, .42, .125], [1.62, .13, .075], [1.42, .22, .09], [1.2, .16, .085], [.98, .24, .09], [.76, .16, .085]]) two('jaw', spike([lerp(.6, .33, (z - .5) / 1.7), -.12, z], [.06, 1, .04], h + .06, r), E.tooth);
  two('jaw', spike([.3, -.44, 1.9], [.12, -1, -.25], .5, .13), E.bone); two('jaw', spike([.62, -.2, .25], [.55, -.25, -.9], .75, .14), E.bone);
  // ---- tail
  pr = 'body';
  for (let i = 0; i < JB.tail; i++) {
    const b = 't' + i, R = q => lerp(1.02, .3, (q / JB.tail) ** .85), r0 = R(i), r1 = R(i + 1), L = JB.tseg; i ? k.bone(b, pr, 0, 0, -L) : k.bone(b, pr, 0, 3.62, -2.85); pr = b; const f = (a0, a1, o, fl) => (u, v) => { const a = lerp(a0, a1, u), r = lerp(r0, r1, v) + o + fl * v; return [r * Math.sin(a), r * Math.cos(a), lerp(.08, -L - .02, v)]; };
    k.add(b, solid(f(0, 2 * PI, -.14, 0), .05, 28, 2, [0, 0, -L / 2]), E.mech2); k.add(b, solid(f(-1.95, 1.95, 0, .06), .08, 28, 3, [0, 0, -L / 2]), E.green, { id: .11 + (i % 2) * .06 }); k.add(b, solid(f(1.9, 2 * PI - 1.9, -.03, .05), .07, 20, 3, [0, 0, -L / 2]), E.throat, { id: .2 + (i % 2) * .13 });
    rivet(b, [(r0 + .02) * Math.sin(1.7), (r0 + .02) * Math.cos(1.7), -.25], .06); const h = .62 - i * .035; k.add(b, horn([[0, r0 - .06, -.3], [0, r0 + h * .5, -.4], [0, r0 + h, -.68]], h * .3, .01, { n: 8 }), E.bone);
  }
  k.bone('mace', pr, 0, 0, -JB.tseg - .35); k.add('mace', ball(.72, 1, 1.3, 24), E.green, { id: .11 }); for (const [x, y, z] of [[0, 1, .1], [0, -1, .1], [1, 0, .1], [-1, 0, .1], [.75, .75, .75], [-.75, .75, .75], [.75, -.75, .75], [-.75, -.75, .75], [.75, .7, -.75], [-.75, .7, -.75], [.75, -.7, -.75], [-.75, -.7, -.75], [0, 0, -1.35]]) { const l = Math.hypot(x, y, z / 1.3); k.add('mace', spike([x / l * .62, y / l * .62, z / l * .62], [x, y, z], .75, .17), E.bone); }
  // ---- legs
  const disc = (b, p, r, w = .16) => { two2(b, cyl(r, r * .94, w, 24), E.mech, { p, r: [0, 0, -PI / 2] }); }, two2 = (b, g, m, o) => k.add(b[0], g, m, { ...o, mirror: b[1] < 0 });
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const m = { mirror: sx < 0 }, fh = 'fh' + S, fk = 'fk' + S, fa = 'fa' + S, rh = 'rh' + S, rk = 'rk' + S, ra = 'ra' + S;
    k.bone(fh, 'body', sx * 2.12, 3.95, FL.z); k.bone(fk, fh, sx * .28, -1.75, -.25); k.bone(fa, fk, sx * .08, -1.45, .5); k.bone(rh, 'body', sx * 2.0, 3.6, RL.z); k.bone(rk, rh, sx * .3, -1.5, .4); k.bone(ra, rk, sx * .05, -1.3, -.95);
    // front leg: spiked shoulder cap, mechanical upper arm, flared armour
    k.add(fh, ball(.62), E.mech, { p: [.1, -.25, 0], ...m }); k.add(fh, solid((u, v) => { const a = u * 2 * PI, b = lerp(.02, 1.72, v), r = .98; return [.12 + r * Math.sin(b) * Math.sin(a) + r * .3 * Math.cos(b), r * Math.cos(b), r * 1.02 * Math.sin(b) * Math.cos(a)]; }, .1, 36, 12, [.1, 0, 0]), E.green, { ...m, r: [0, 0, -.3], id: .14 }); k.add(fh, solid((u, v) => { const a = u * 2 * PI, b = lerp(1.6, 1.76, v), r = 1.0; return [.12 + r * Math.sin(b) * Math.sin(a) + r * .3 * Math.cos(b), r * Math.cos(b), r * 1.02 * Math.sin(b) * Math.cos(a)]; }, .1, 40, 2, [.1, 0, 0]), E.bronze, { ...m, r: [0, 0, -.3], id: .7 });
    k.add(fh, spike([.6, .75, 0], [.7, 1, 0], .75, .22), E.bone, m); k.add(fh, spike([.75, .15, .6], [.8, .15, .7], .55, .18), E.bone, m); k.add(fh, spike([.75, .15, -.6], [.8, .15, -.7], .55, .18), E.bone, m);
    k.add(fh, limb([.12, -.4, 0], [.28, -1.6, -.22], [[0, .5, .52, 2.8], [.85, .5, .52, 2.8, 0, 0, 1], [1, .36, .38, 2.6]]), E.mech, m); k.add(fh, plate([[-.42, .1], [.42, .1], [.36, -.75], [0, -.95], [-.36, -.75]], .12, .03), E.green, { p: [.72, -.72, -.08], r: [0, PI / 2, .1], ...m, id: .16 });
    k.add(fk, cyl(.4, .4, 1.1, 24), E.mech2, { p: [-.55, 0, 0], r: [0, 0, -PI / 2], ...m }); k.add(fk, cyl(.36, .33, .14, 24), E.mech, { p: [.55, 0, 0], r: [0, 0, -PI / 2], ...m }); k.add(fk, cyl(.2, .2, .04, 20), E.mech2, { p: [.68, 0, 0], r: [0, 0, -PI / 2], ...m });
    k.add(fk, limb([0, -.12, .04], [.08, -1.42, .48], [[0, .52, .54, 2.7], [.12, .62, .64, 2.7], [.5, .64, .68, 2.6], [.86, .78, .82, 2.6, 0, 0, 1], [.87, .85, .9, 2.6], [1, .87, .93, 2.6]]), E.green, { ...m, id: .12 }); k.add(fk, limb([.062, -1.12, .38], [.085, -1.5, .505], [[.5, .84, .9, 2.6], [.55, .885, .945, 2.6, 0, 0, 1], [.95, .9, .96, 2.6, 0, 0, 1], [1, .84, .9, 2.6]]), E.bronze, { ...m, id: .7 }); k.add(fk, spike([.55, -.75, .05], [.9, .35, -.45], .6, .18), E.bone, m); k.add(fk, plate([[-.36, .25], [.36, .25], [.28, -.3], [0, -.5], [-.28, -.3]], .12, .03), E.green2, { p: [.03, -.42, .84], r: [-.33, 0, 0], ...m, id: .18 });
    // rear leg: big thigh, knee guard, shank
    k.add(rh, limb([.05, .75, -.05], [.32, -1.35, .3], [[0, .3, .4], [.15, .72, .85], [.42, .92, 1.12], [.75, .74, .86], [1, .5, .56]]), E.green, { ...m, id: .14 }); k.add(rh, cyl(.46, .43, .2, 28), E.mech, { p: [1.02, -.3, .1], r: [0, 0, -PI / 2 + .08], ...m }); k.add(rh, cyl(.34, .34, .05, 24), E.mech2, { p: [1.21, -.285, .1], r: [0, 0, -PI / 2 + .08], ...m });
    k.add(rk, cyl(.38, .38, 1.15, 24), E.mech2, { p: [-.58, 0, 0], r: [0, 0, -PI / 2], ...m }); k.add(rk, cyl(.32, .3, .14, 24), E.mech, { p: [.56, 0, 0], r: [0, 0, -PI / 2], ...m }); k.add(rk, plate([[-.4, .42], [.4, .42], [.46, -.1], [.26, -.55], [-.26, -.55], [-.46, -.1]], .3, .09), E.green2, { p: [.02, .02, .42], r: [-.12, 0, 0], ...m, id: .19 });
    k.add(rk, limb([0, -.05, 0], [.05, -1.2, -.88], [[0, .52, .56], [.35, .66, .7], [.75, .56, .6], [1, .52, .54]]), E.green, { ...m, id: .12 }); k.add(ra, cyl(.34, .34, 1.15, 22), E.mech2, { p: [-.58, .02, 0], r: [0, 0, -PI / 2], ...m }); k.add(ra, cyl(.27, .25, .12, 22), E.mech, { p: [.55, .02, 0], r: [0, 0, -PI / 2], ...m });
    // feet: jointed toes with great claws
    for (const [an, h, back, sc] of [[fa, .75, .35, 1.12], [ra, .8, .3, 1]]) {
      k.add(an, strips([[-back - .2, [[-.5, -h], [.5, -h], [.52, -h + .3], [.35, .05], [-.35, .05], [-.52, -h + .3]]], [.35, [[-.68, -h], [.68, -h], [.68, -h + .32], [.42, .12], [-.42, .12], [-.68, -h + .32]]], [.8, [[-.74, -h], [.74, -h], [.74, -h + .28], [.5, -h + .52], [-.5, -h + .52], [-.74, -h + .28]]]], { yc: -h + .3 }), E.green, { ...m, id: .13 });
      for (const [x, ry, L] of [[-.62, -.42, .8], [-.2, -.1, 1], [.24, .14, 1], [.64, .5, .82]]) { const o = { p: [x, -h, .55], r: [0, ry, 0], s: sc, ...m }; k.add(an, strips([[0, [[-.22, 0], [.22, 0], [.24, .3], [.12, .54], [-.12, .54], [-.24, .3]]], [.42 * L, [[-.24, 0], [.24, 0], [.25, .3], [.13, .5], [-.13, .5], [-.25, .3]]], [.75 * L, [[-.2, 0], [.2, 0], [.21, .24], [.12, .36], [-.12, .36], [-.21, .24]]]], { yc: .22 }), E.green2, { ...o, id: .3 + x * .1 }); k.add(an, horn([[0, .2, .62 * L], [0, .27, 1.05 * L], [0, .02, 1.6 * L]], .2, .012, { n: 10 }), E.bone, o); }
      for (const x of [-.34, .02, .38]) k.add(an, spike([x, -h + .5, .55], [0, 1, .35], .32, .12), E.green2, m);
    }
  }
  // ---- crane arms: three pivots each. L (his left) carries the claw, R the scythe
  const beam = (b, L, w, d, m) => { k.add(b, plate([[-w * .5, -.05], [w * .5, -.05], [w * .58, L * .28], [w * .46, L * .5], [w * .5, L + .02], [-w * .5, L + .02], [-w * .5, L * .3]], d, .05), E.mech, { r: [0, PI / 2, 0], ...m }); for (const x of [d / 2, -d / 2]) k.add(b, box(w * .34, L * .3, .03, .008), E.ink, { p: [x, L * .72, 0], r: [0, PI / 2, 0], ...m }); k.add(b, limb([0, L * .12, -w * .72], [0, L * .55, -w * .72], [[0, .13], [1, .13]]), E.mech2, m); k.add(b, limb([0, L * .5, -w * .72], [0, L * .95, -w * .66], [[0, .065], [1, .065]]), E.steel, m); },
    piv = (b, r, w, m) => { k.add(b, cyl(r, r, w, 28), E.mech, { p: [-w / 2, 0, 0], r: [0, 0, -PI / 2], ...m }); for (const x of [1, -1]) { k.add(b, cyl(r * .68, r * .66, .06, 24), E.mech2, { p: [x * w / 2, 0, 0], r: [0, 0, -PI / 2 * x], ...m }); k.add(b, box(.03, r * 1.0, .09, .005), E.ink, { p: [x * (w / 2 + .06), 0, 0], r: [.6, 0, 0], ...m }); } };
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const m = { mirror: sx < 0 }, c = i => 'c' + i + S; k.add('body', box(1.15, .5, 1.35, .1), E.green2, { p: [1.22, 5.88, -.55], r: [0, 0, -.42], ...m, id: .25 });
    k.bone(c(0), 'body', sx * 1.32, 6.1, -.55); k.bone(c(1), c(0), 0, 2.15, 0); k.bone(c(2), c(1), 0, 2.5, 0); beam(c(0), 2.15, .72, .62, m); piv(c(0), .46, .86, m); beam(c(1), 2.5, .66, .56, m); piv(c(1), .43, .8, m); piv(c(2), .45, .82, m); k.bones[c(0)].scale.setScalar(1.15);
  }
  // scythe, drawn in the plane of the arm: x = forward, y = up
  const sy = { r: [0, -PI / 2, 0] };
  k.add('c2R', plate([[-.55, -.42], [.55, -.5], [.95, -.2], [.95, .42], [.3, .62], [-.5, .5], [-1.1, .78], [-2.1, .72], [-1.25, .36], [-.75, .05]], .5, .08), E.mech, sy);
  k.add('c2R', plate([[.7, .4], [1.7, .42], [2.8, -.05], [3.8, -1.0], [4.5, -2.3], [4.85, -3.9], [4.1, -2.7], [3.2, -1.75], [2.2, -1.1], [1.15, -.75], [.75, -.72]], .13, .045), E.steel, sy); k.add('c2R', plate([[.7, .43], [1.7, .45], [2.82, -.02], [3.83, -.98], [4.5, -2.2], [3.75, -1.4], [3.2, -.95], [2.5, -.7], [1.8, -.3], [.75, -.28]], .24, .05), E.mech, sy);
  // claw: forearm, palm with muzzle, four jointed fingers
  k.add('c2L', strips([[.2, [[-.36, -.36], [.36, -.36], [.36, .36], [-.36, .36]]], [.6, [[-.5, -.46], [.5, -.46], [.5, .46], [-.5, .46]]], [1.55, [[-.55, -.52], [.55, -.52], [.55, .52], [-.55, .52]]]]), E.mech, { id: .33 }); for (const x of [.52, -.52]) k.add('c2L', box(.24, .6, .05, .01), E.ink, { p: [x, .0, 1.05], r: [0, PI / 2, PI / 2] });
  k.bone('palm', 'c2L', 0, 0, 1.6); k.add('palm', strips([[0, [[-.42, -.42], [.42, -.42], [.42, .42], [-.42, .42]]], [.25, [[-.7, -.6], [.7, -.6], [.7, .6], [-.7, .6]]], [.85, [[-.62, -.55], [.62, -.55], [.62, .55], [-.62, .55]]]]), E.mech, { id: .37 }); k.add('palm', cyl(.32, .32, .2, 24), E.mech2, { p: [0, 0, .82], r: [PI / 2, 0, 0] }); k.add('palm', cyl(.22, .22, .04, 24), E.fire, { p: [0, 0, 1.01], r: [PI / 2, 0, 0] });
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, b = 'f' + i; k.bone(b + 'o', 'palm', Math.cos(a) * .72, Math.sin(a) * .62, .7); k.bones[b + 'o'].rotation.z = a - PI / 2; k.bone(b, b + 'o', 0, 0, 0); k.add(b, cyl(.2, .2, .44, 18), E.mech2, { p: [-.22, 0, 0], r: [0, 0, -PI / 2] }); k.add(b, limb([0, 0, 0], [0, .62, .62], [[0, .17, .17, 3], [1, .19, .19, 3]]), E.mech); k.add(b, cyl(.18, .18, .4, 18), E.mech2, { p: [-.2, .64, .64], r: [0, 0, -PI / 2] }); k.add(b, strips([[.6, [[-.15, .48], [.15, .48], [.15, .84], [-.15, .84]]], [1.15, [[-.14, .42], [.14, .42], [.12, .8], [-.12, .8]]], [1.75, [[-.02, -.02], [.02, -.02], [.02, .04], [-.02, .04]]]], { yc: .45 }), E.mech); }

  k.bake({ hi: .45, thr: .1 }); k.emis(1, 0, 1, 0); k.each(u => { u.uEmisCol.value[0].setRGB(1, .68, .16); u.uEmisCol.value[1].setRGB(1, .1, .09); u.uEmisCol.value[2].setRGB(1, .52, .12); });
  const rig = new BeastRig(k), o = { kit: k, root: k.root, b: k.bones, rig, phase: 1 };
  o.phase2 = on => { o.phase = on ? 2 : 1; for (const n of ['plate', 'faceL']) k.bones[n].visible = !on; for (const n of ['inner', 'skullL']) k.bones[n].visible = !!on; k.emis(undefined, on ? 1 : 0); }; o.phase2(0);
  o.eyes = a => k.emis(a); o.core = a => k.emis(undefined, a); o.cannon = a => k.emis(undefined, undefined, a); rig.set(BPOSE.stand); for (const n of ['fhL', 'fhR', 'rhL', 'rhR']) k.bones[n].scale.set(1.12, 1, 1.12); k.root.scale.setScalar(BEAST_K); return o;
}

// ---------- animation: pose to pose, on twos like the robots; every bone may appear in a pose ----------
const Z = [0, 0, 0];
export class BeastRig {
  constructor(kit) { this.b = kit.bones; this.from = {}; this.target = {}; this.t = 1; this.dur = 1; this.e = ease.io; this.fps = 12; this.acc = 0; this.idle = 1; this.time = 3; this.jit = 0; this.names = Object.keys(kit.bones).filter(n => n !== 'root' && !/o$/.test(n)); }
  val(j) { const a = this.from[j] ?? Z, b = this.target[j] ?? Z, k = this.e(clamp(this.t)); return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k); }
  set(p) { this.from = this.target = p; this.t = 1; this.apply(); return this; }
  to(p, dur = .4, e = ease.io) { const s = { p: this.val('p') }; for (const n of this.names) s[n] = this.val(n); this.from = s; this.target = p; this.t = 0; this.dur = dur; this.e = typeof e === 'string' ? ease[e] : e; return new Promise(r => { this.done?.(); this.done = r; }); }
  update(dt) { if (this.hold) return; this.time += dt; let fin = null; if (this.t < 1 && (this.t += dt / this.dur) >= 1) { this.t = 1; fin = this.done; this.done = null; } this.acc += dt; if (this.acc >= 1 / this.fps || fin) { this.acc %= 1 / this.fps; this.apply(); } fin?.(); }
  apply() {
    const T = this.time, I = this.idle, br = Math.sin(T * 1.7) * I;
    for (const n of this.names) { let [x, y, z] = this.val(n), i = parseInt(n.slice(1)) || 0; if (/^n\d/.test(n)) { x += Math.sin(T * 1.5 - i * .5) * .022 * I; y += Math.sin(T * .9 - i * .4) * .03 * I; } else if (/^t\d/.test(n)) { x += Math.sin(T * 1.6 - i * .55) * .025 * I; y += Math.sin(T * 1.2 - i * .5) * .075 * I; } else if (/^c\d/.test(n)) x += Math.sin(T * 1.4 + i + (n[2] === 'L' ? 1 : 0)) * .025 * I; else if (n === 'jaw') x += (br + 1) * .02; if (this.jit) { x += (Math.random() - .5) * this.jit; z += (Math.random() - .5) * this.jit; } this.b[n].rotation.set(x, y, z); }
    const p = this.val('p'), r = this.b.body.userData.rest; this.b.body.position.set(r.x + p[0], r.y + p[1], r.z + p[2]);
  }
}
const arc = (n, c, v) => Object.fromEntries(Array.from({ length: n }, (_, i) => [c + i, v(i)]));
const NECK = arc(5, 'n', i => [[-.5, -.1, .12, .22, .2][i], 0, 0]), TAIL = arc(10, 't', i => [[-.28, .02, .08, .12, .14, .14, .12, .1, .08, .06][i], 0, 0]);
const CR = { c0L: [.0, .2, -.45], c1L: [.35, 0, -.1], c2L: [.3, .45, .15], c0R: [.15, -.1, .5], c1R: [.4, 0, .05], c2R: [.05, -.3, 0] }, OPEN = v => arc(4, 'f', () => [v, 0, 0]);
const LEGS = { fhL: [-.05, 0, .1], fkL: [0, 0, -.1], fhR: [-.05, 0, -.1], fkR: [0, 0, .1] };
export const BPOSE = {
  stand: { ...NECK, ...TAIL, ...CR, ...LEGS, ...OPEN(0), head: [.12, 0, 0], jaw: [.12, 0, 0] },
  // as drawn on the sheet: head low and roaring, arms high
  threat: { ...NECK, ...TAIL, ...LEGS, ...OPEN(-.25), n0: [-.3, .05, 0], n1: [-.02, .06, 0], n2: [.12, .06, 0], n3: [.12, .06, 0], n4: [.05, .06, 0], head: [-.05, .1, 0], jaw: [.62, 0, 0], c0L: [.0, .3, -.6], c1L: [.1, 0, -.12], c2L: [.3, 1.0, .1], c0R: [.05, -.2, .55], c1R: [.35, 0, .0], c2R: [-.12, -.35, 0] },
  roar: { ...NECK, ...TAIL, ...LEGS, ...OPEN(-.4), p: [0, .1, -.2], n0: [-.75, 0, 0], n1: [-.3, 0, 0], n2: [-.05, 0, 0], n3: [.12, 0, 0], n4: [.2, 0, 0], head: [.1, 0, 0], jaw: [.8, 0, 0], c0L: [-.1, 0, -.85], c1L: [.1, 0, -.2], c2L: [.2, .3, 0], c0R: [-.1, 0, .85], c1R: [.1, 0, .2], c2R: [-.5, -.2, 0] },
  scytheUp: { ...NECK, ...TAIL, ...LEGS, ...OPEN(0), p: [0, -.1, -.4], n0: [-.35, -.1, 0], head: [.15, .1, 0], jaw: [.3, 0, 0], ...CR, c0R: [-.35, 0, .25], c1R: [-.3, 0, 0], c2R: [-.75, 0, 0] },
  scytheHit: { ...NECK, ...TAIL, ...LEGS, ...OPEN(0), p: [0, -.15, .7], n0: [-.1, .25, 0], n1: [.05, .15, 0], head: [.1, .1, 0], jaw: [.5, 0, 0], ...CR, c0R: [1.0, .1, .2], c1R: [.35, 0, 0], c2R: [-1.25, 0, 0], fhL: [-.15, 0, .1], fhR: [-.15, 0, -.1], fkL: [.15, 0, -.1], fkR: [.15, 0, .1], rhL: [.15, 0, 0], rhR: [.15, 0, 0] },
  grab: { ...NECK, ...TAIL, ...LEGS, ...OPEN(-.55), n0: [-.35, -.2, 0], head: [.15, -.1, 0], jaw: [.35, 0, 0], ...CR, c0L: [.95, -.1, -.18], c1L: [.5, 0, 0], c2L: [-1.35, 0, 0] },
  fire: { ...NECK, ...TAIL, ...LEGS, ...OPEN(0), p: [0, -.2, -.25], n0: [-.5, 0, 0], n1: [.0, 0, 0], n2: [.18, 0, 0], n3: [.18, 0, 0], n4: [.1, 0, 0], head: [-.05, 0, 0], jaw: [.95, 0, 0], ...CR, c0L: [-.3, 0, -.6], c0R: [-.3, 0, .6] },
  tailWhip: { ...NECK, ...LEGS, ...CR, ...OPEN(0), n0: [-.3, .35, 0], n1: [0, .25, 0], n2: [.1, .2, 0], head: [.1, .15, 0], jaw: [.4, 0, 0], ...arc(10, 't', i => [[-.1, .0, .02, .03, .02, .0, 0, 0, 0, 0][i], .27, 0]) },
  hit: { ...NECK, ...TAIL, ...LEGS, ...OPEN(-.5), p: [0, -.1, -.6], n0: [-.6, .3, .1], n1: [-.3, .2, .1], n2: [-.1, .2, 0], head: [-.3, .2, .2], jaw: [.7, 0, 0], c0L: [-.6, 0, -.9], c1L: [-.3, 0, -.2], c2L: [.3, 0, 0], c0R: [-.6, 0, .7], c1R: [-.4, 0, .2], c2R: [-.6, 0, 0] },
  // crouched where it landed; rising on its hind legs with the chest bared; a claw stamped down; pinned by Goro
  down: { ...NECK, ...TAIL, ...LEGS, ...OPEN(.2), p: [0, -.75, 0], body: [.06, 0, 0], n0: [.25, .15, 0], n1: [.25, .1, 0], n2: [.15, .1, 0], n3: [.05, 0, 0], head: [.35, .1, .06], jaw: [.2, 0, 0], ...CR, c0L: [.5, 0, -.5], c1L: [.9, 0, 0], c2L: [.8, 0, 0], c0R: [.5, 0, .5], c1R: [.9, 0, 0], c2R: [.4, 0, 0], fhL: [-.55, 0, .16], fkL: [.8, 0, -.16], faL: [-.25, 0, 0], fhR: [-.55, 0, -.16], fkR: [.8, 0, .16], faR: [-.25, 0, 0], rhL: [-.4, 0, 0], rkL: [.7, 0, 0], raL: [-.3, 0, 0], rhR: [-.4, 0, 0], rkR: [.7, 0, 0], raR: [-.3, 0, 0] },
  rear: { ...NECK, ...TAIL, ...LEGS, ...OPEN(-.45), p: [0, .75, -1.7], body: [-.5, 0, 0], n0: [-.35, .1, 0], n1: [-.1, .1, 0], n2: [.1, .08, 0], n3: [.15, 0, 0], n4: [.2, 0, 0], head: [.25, .1, .05], jaw: [.75, 0, 0], c0L: [-.1, 0, -.8], c1L: [-.1, 0, -.2], c2L: [.2, .3, 0], c0R: [-.1, 0, .8], c1R: [-.1, 0, .2], c2R: [-.5, -.2, 0], fhL: [-.55, 0, .25], fkL: [1.1, 0, -.1], fhR: [-.25, 0, -.25], fkR: [.8, 0, .1], rhL: [.5, 0, .1], rhR: [.5, 0, -.1], t0: [.25, .1, 0], t1: [.2, .05, 0] },
  chest: { ...NECK, ...TAIL, ...LEGS, ...OPEN(-.3), p: [0, .35, -.9], body: [-.26, 0, 0], n0: [-.6, 0, 0], n1: [-.35, 0, 0], n2: [0, 0, 0], n3: [.25, 0, 0], n4: [.3, 0, 0], head: [.35, 0, 0], jaw: [.55, 0, 0], c0L: [-.35, 0, -.9], c1L: [.1, 0, -.2], c2L: [.3, .3, 0], c0R: [-.35, 0, .9], c1R: [.1, 0, .2], c2R: [-.4, -.2, 0], fhL: [.2, 0, .28], fkL: [.1, 0, -.1], fhR: [.2, 0, -.28], fkR: [.1, 0, .1], rhL: [.26, 0, 0], rhR: [.26, 0, 0], t0: [0, .1, 0] },
  stomp: { ...NECK, ...TAIL, ...CR, ...LEGS, ...OPEN(0), p: [0, .15, -.3], body: [-.12, 0, .06], n0: [-.2, -.2, 0], head: [.3, -.2, 0], jaw: [.4, 0, 0], fhR: [-1.15, 0, -.15], fkR: [.75, 0, .1], faR: [.4, 0, 0], rhL: [.12, 0, 0], rhR: [.12, 0, 0] },
  pinned: { ...NECK, ...TAIL, ...LEGS, ...OPEN(-.4), p: [0, -.25, -.2], body: [.05, .1, .12], n0: [-.2, .4, 0], n1: [.0, .35, 0], n2: [.1, .3, 0], n3: [.1, .1, 0], head: [.2, .3, .1], jaw: [.75, 0, 0], c0L: [-.2, 0, -.8], c1L: [-.2, 0, 0], c2L: [.2, .3, 0], c0R: [.75, .2, .45], c1R: [.75, 0, 0], c2R: [-.55, 0, 0] },
};
