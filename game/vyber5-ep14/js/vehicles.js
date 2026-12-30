// The team's machines, measured off art/vehicles/swallow_N2.png and drill_G2.png.
// SWALLOW VYBER (Nagisa): 7.2 long, 46 px = 1 unit in the top view, nose +Z, origin in the fuselage.
// DRILL VYBER (Goro): 12.2 long, 4.6 high, tracks on y 0, drill +Z.  Vyber 5 is 10 high.
import { THREE, clamp } from './engine.js';
import { Loft, loft, plate, cyl, ball, box, horn, torus, Kit, paint } from './geo.js';
import { solid } from './vyber_e.js';
import { strips, limb, sheet, BeastRig } from './beast.js';

const PI = Math.PI, V = (...a) => new THREE.Vector3(...a), lerp = (a, b, t) => a + (b - a) * t, spow = (v, e) => Math.sign(v) * Math.abs(v) ** e, Zf = { r: [PI / 2, 0, 0] };
const C = {
  pink: paint('#e2627f', '#97314f', .5), white: paint('#f0f1ee', '#a5aebb', .4), teal: paint('#4a9398', '#1f4c58', .95), gold: paint('#f2b53c', '#a5631c', .6), gun: paint('#6d7279', '#34373e', .55), dark: paint('#3a3d44', '#1c1d23', .4), ink: paint('#141318', '#0a090c', 0),
  blue: paint('#3f62a4', '#21355f', .42), black: paint('#383c45', '#1a1b22', .5), steel: paint('#b3b9bd', '#666d75', .75), steel2: paint('#8d949b', '#4b5159', .6), tread: paint('#6f655e', '#38322f', .1), glass: paint('#f08a3a', '#a8481c', .95), red: paint('#d8262a', '#7a1020', .8), navy: paint('#2c3f78', '#161f42', .4), blade: paint('#cfe6f4', '#7fa9cc', .9),
  fire: paint('#5a4636', '#2a1c16', 0, 4, 1.2),
};
const lin = P => t => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
const slant = (g, q = .45) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > .5) p.setZ(i, p.getZ(i) + p.getY(i) * q); g.computeVertexNormals(); return g; };
// wing with a lens-shaped section between chord fractions v0..v1; th = thickness at the middle
function foil(span, le, te, up, v0, v1, th, { nu = 44, nv = 8, cut = 0 } = {}) {
  const P = [], I = [], M = nv * 2; for (let i = 0; i <= nu; i++) { const s = span(i / nu), a = le(s), b = te(s), c = Math.max(.001, a - b), w0 = cut ? -.05 / Math.max(.3, c) : v0, w1 = cut ? Math.min(1, cut / c) : v1, h = th * Math.min(1, c / .9) + (cut ? .03 * Math.min(1, c / .3) : 0); for (let j = 0; j < M; j++) { const t = j <= nv ? j / nv : 2 - j / nv, q = lerp(w0, w1, t), y = h * Math.sin(PI * clamp(lerp(.12, .88, q))) ** .7 * (cut || (j % nv) ? 1 : 0); P.push(s, up(s) + (j <= nv ? y : -y * .5), lerp(a, b, q)); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; I.push(a, b, a + M, b, b + M, a + M); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const h = g.toNonIndexed(); h.computeVertexNormals(); let q = 0; const p = h.attributes.position, n = h.attributes.normal; for (let i = 0; i < p.count; i++) q += n.getY(i) * (p.getY(i) - up(p.getX(i))); if (q < 0) { g.setIndex(I.reverse()); } g.computeVertexNormals(); return g;
}
const mk = k => (b, g, m, o = {}) => { k.add(b, g, m, o); k.add(b, g, m, { ...o, mirror: true }); };

// ===================== SWALLOW VYBER =====================
export function buildSwallow() {
  const k = new Kit(), two = mk(k); k.bone('body', 'root', 0, 0, 0); k.bone('gunL', 'body', 1.35, -.5, 0); k.bone('gunR', 'body', -1.35, -.5, 0); k.bone('clamp', 'body', 0, -.35, 0);
  // fuselage (loft axis = flight axis; the last value is the drop)
  const F = new Loft([[-2.95, .34, .27, 2.6], [-2, .45, .36, 2.6], [-.5, .5, .42, 2.6], [.6, .46, .42, 2.4], [1.5, .4, .37, 2.3, 0, .02], [2.3, .315, .29, 2.2, 0, .04], [2.75, .23, .215, 2, 0, .06], [3.25, .115, .11, 2, 0, .1], [3.67, .008, .008, 2, 0, .14]], { seg: 36 });
  const sf = (a, z, o = 0) => { const q = F.at(z), e = 2 / q.n; return [(q.rx + o) * spow(Math.sin(a), e), -q.oz + (q.rz + o) * spow(Math.cos(a), e), z]; };
  k.add('body', F, C.white, { ...Zf, id: .1 }); k.add('body', solid((u, v) => sf(u * 2 * PI, lerp(2.42 - .3 * Math.abs(Math.cos(u * PI)) ** 2, 3.67, v), .014), .02, 36, 12, [0, 0, 3]), C.pink, { id: .3 });
  k.add('body', solid((u, v) => { const a = (u - .5) * 2.9; return sf(a, 2.98 - Math.abs(a) * .52 - v * .34, .035); }, .03, 30, 3, [0, 0, 2.6]), C.gold, { id: .5 });
  // canopy: sill, glass, two hoops; pink spine behind it
  const cp = o => [[-.02, .2 + o, .2 + o], [.45, .29 + o, .42 + o], [.95, .3 + o, .47 + o], [1.55, .25 + o, .35 + o], [2.05, .145 + o, .17 + o], [2.3, .03 + o, .04 + o]].map(q => [q[0], q[1], q[2], 2.1, 0, -.32]);
  k.add('body', loft([[-.04, .22, .1], [.5, .335, .16], [1.6, .3, .15], [2.1, .19, .11], [2.42, .03, .03]].map(q => [...q, 2.2, 0, -.3])), C.dark, Zf); k.add('body', loft(cp(0), { seg: 32 }), C.teal, Zf);
  { const G = new Loft(cp(.022)); for (const z of [.38, .98, 1.58]) { const a = G.at(z - .035), b = G.at(z + .035); k.add('body', loft([[z - .025, a.rx, a.rz, 2.1, 0, -.32], [z + .025, b.rx, b.rz, 2.1, 0, -.32]], { seg: 32 }), C.dark, Zf); } }
  k.add('body', loft([[-1.15, .02, .04, 2, 0, -.3], [-.6, .15, .17, 2, 0, -.3], [0, .25, .34, 2, 0, -.31], [.2, .28, .41, 2.1, 0, -.32], [.24, .2, .3, 2.1, 0, -.32]]), C.pink, { ...Zf, id: .3 });
  // engine pods with pink intakes
  two('body', loft([[-2.95, .29, .27, 3, .42, .02], [-2, .37, .34, 3.2, .54, .02], [-.6, .42, .37, 3.4, .62, .03], [.3, .42, .37, 3.6, .66, .04]], { seg: 32 }), C.white, { ...Zf, id: .1 });
  const io = (w, h, x, y) => [[x - w, y - h], [x + w * .8, y - h], [x + w, y - h * .6], [x + w, y + h * .7], [x + w * .75, y + h], [x - w, y + h]];
  two('body', slant(strips([[-.15, io(.4, .37, .68, -.03)], [.25, io(.43, .4, .68, -.03)], [.95, io(.39, .34, .69, -.05)], [1.02, io(.36, .3, .69, -.06)]], { yc: -.03, xc: .68 })), C.pink, { id: .31 }); two('body', slant(strips([[.9, io(.28, .2, .69, -.08)], [1.035, io(.28, .2, .69, -.08)]], { yc: -.08, xc: .69 })), C.ink); two('body', box(.36, .05, .3, .01), C.dark, { p: [.66, .345, -.45], r: [.08, 0, 0] });
  two('body', cyl(.25, .29, .62, 24), C.dark, { p: [.4, -.02, -3.5], ...Zf }); for (const z of [-3.4, -3.2, -3.0]) two('body', torus(.285, .03, PI * 2, 24), C.gun, { p: [.4, -.02, z] }); two('body', cyl(.2, .2, .02, 20), C.fire, { p: [.4, -.02, -3.515], ...Zf });
  // sickle wings: kinked leading edge, hollow trailing edge, tips curling up
  const le = lin([[.8, .5], [1.13, .22], [2.54, -1.3], [3.13, -2.17], [3.4, -3.6]]), te = lin([[.8, -2.25], [1.13, -2.13], [1.67, -1.86], [2.2, -2.06], [2.6, -2.36], [2.95, -2.8], [3.2, -3.2], [3.4, -3.64]]), up = s => -.1 - .1 * Math.sin(clamp((s - .8) / 1.7) * PI) + .5 * clamp((s - 2.1) / 1.3) ** 2;
  const span = u => .8 + 2.6 * (1 - (1 - u) ** 1.35);
  two('body', foil(span, le, te, up, 0, 1, .1), C.white, { id: .12 }); two('body', foil(span, le, te, up, 0, 1, .1, { cut: .44, nv: 4 }), C.pink, { id: .32 });
  for (const [s0, s1, v0, v1] of [[1.25, 2.25, .62, .635], [2.25, 2.29, .36, .635], [1.75, 1.78, .3, .62]]) two('body', solid((u, v) => { const s = lerp(s0, s1, u), q = lerp(v0, v1, v); return [s, up(s) + .012 + .1 * Math.sin(PI * lerp(.12, .88, q)) ** .7, lerp(le(s), te(s), q)]; }, .02, 8, 3, [2, -1, -1.5]), C.gun, { id: .12 });
  // forked tail
  const fin = (pts, d, m, id) => { const g = plate(pts, d, .02); g.rotateY(-PI / 2); g.rotateZ(-.4); g.translate(.5, .3, 0); two('body', g, m, { id }); };
  fin([[-.75, -.12], [-1.1, .1], [-2.35, .68], [-3.85, 1.32], [-4.45, 1.42], [-6.0, 1.56], [-4.75, 1.16], [-4.1, .98], [-3.6, .4], [-3.0, 0]], .13, C.pink, .33); fin([[-2.5, .12], [-3.0, .06], [-3.62, .5], [-4.0, .98], [-4.55, 1.14], [-3.9, 1.08], [-3.3, .72]], .17, C.white, .13);
  // cannons
  for (const [b, s] of [['gunL', 1], ['gunR', -1]]) { const m = { mirror: s < 0 }; k.add(b, loft([[-1.15, .1, .1], [-1.05, .19, .19, 2.6, 0, 0, 1], [-.1, .22, .22, 2.6, 0, 0, 1], [.02, .14, .14]], { seg: 20 }), C.gun, { ...Zf, ...m }); k.add(b, box(.16, .3, .7, .03), C.dark, { p: [-.06, .2, -.6], ...m }); for (let i = 0; i < 4; i++) k.add(b, torus(.13, .035, PI * 2, 18), C.dark, { p: [0, 0, .08 + i * .1] }); k.add(b, cyl(.085, .085, 1.8, 16), C.gun, { p: [0, 0, .4], ...Zf }); k.add(b, loft([[2.1, .1, .1], [2.13, .145, .145, 2, 0, 0, 1], [2.52, .145, .145, 2, 0, 0, 1], [2.55, .1, .1]], { seg: 18 }), C.dark, Zf); k.add(b, cyl(.07, .07, .01, 14), C.fire, { p: [0, 0, 2.55], ...Zf }); }
  // clamps for the Star Blade
  for (const z of [.35, -1.05]) { k.add('clamp', box(.2, .5, .2, .03), C.gun, { p: [0, -.2, z] }); two('clamp', plate([[.02, 0], [.42, -.05], [.46, -.5], [.3, -.62], [.12, -.6], [.12, -.52], [.3, -.48], [.3, -.16], [.02, -.12]], .2, .02), C.steel2, { p: [0, -.38, z] }); }
  k.bake({ hi: .5 }); k.emis(0, 0, 0, .7); k.each(u => u.uEmisCol.value[3].set('#ffb45a'));
  const o = { kit: k, root: k.root, b: k.bones }; o.clamps = a => { k.bones.clamp.visible = a > .02; k.bones.clamp.scale.y = Math.max(.02, a); }; o.clamps(0); o.jets = a => k.emis(undefined, undefined, undefined, a);
  o.recoil = a => { k.bones.gunL.position.z = k.bones.gunR.position.z = -a * .3; }; o.SWORD = [0, -1.08, 3.2]; // where the blade hangs: position of the sword's origin
  return o;
}

// ===================== STAR BLADE =====================
// blade along +Y, origin in the grip, 10 long
export function buildStarBlade() {
  const k = new Kit(), two = mk(k); k.bone('blade', 'root', 0, 0, 0);
  k.add('root', cyl(.15, .15, 1.6, 16), C.navy, { p: [0, -1.1, 0] }); for (let i = 0; i < 5; i++) k.add('root', torus(.155, .035, PI * 2, 16), C.gold, { p: [0, -.95 + i * .32, 0], r: [PI / 2, 0, 0] }); k.add('root', loft([[-.36, .08], [-.28, .22, .22, 2, 0, 0, 1], [0, .24, .24, 2, 0, 0, 1], [.06, .15]].map(q => [q[0], q[1], q[2] ?? q[1], 2, 0, 0, q[6] ?? 0])), C.gold, { p: [0, -1.2, 0] });
  two('root', plate([[0, -.2], [.5, -.3], [.95, -.1], [1.25, .4], [1.36, 1.02], [1.02, .62], [.6, .36], [0, .42]], .26, .05), C.gold, { p: [0, .62, 0] }); k.add('root', ball(.25, 1, .85), C.red, { p: [0, .75, .06] }); k.add('root', ball(.25, 1, .85), C.red, { p: [0, .75, -.06] }); k.add('root', torus(.27, .05), C.gold, { p: [0, .75, .12] }); k.add('root', torus(.27, .05), C.gold, { p: [0, .75, -.12] });
  const e = [[-.3, 0], [0, .11], [.3, 0], [0, -.11]], sc = (y, w, t) => [y, e.map(([x, z]) => [x * w / .3, z * t])]; const g = strips([sc(1.0, .3, 1), sc(1.5, .33, 1), sc(6.6, .36, 1), sc(7.4, .4, .9), sc(8.75, .004, .05)]); g.rotateX(-PI / 2); g.scale(1, 1, 1); k.add('blade', g, C.blade);
  k.bake({ hi: .3 }); return { kit: k, root: k.root, bones: k.bones };
}

// ===================== DRILL VYBER =====================
const sym = q => [...q, ...q.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
export function buildDrill() {
  const k = new Kit(), two = mk(k); k.bone('body', 'root', 0, 0, 0); k.bone('spino', 'body', 0, 2.2, 2.65);
  // drill: cone with a spiral ridge
  const L = 4.12, R = z => 1.12 * (1 - z / L) ** .92 + .01; k.add('spino', loft(Array.from({ length: 9 }, (_, i) => [L * i / 8, R(L * i / 8 * .999)]).map(q => [q[0], q[1], q[1]]), { seg: 36 }), C.steel, { ...Zf, id: .2 });
  const hel = (u, v) => { const T = u * 2 * PI * 6.5, z = u ** .93 * (L - .25) + (v - .5) * .3 * (1 - u * .6), r = R(clamp(z, 0, L - .02)) + .2 * (1 - Math.abs(2 * v - 1)) * (1 - u * .72); return [r * Math.cos(T), r * Math.sin(T), z]; };
  { let g = sheet(hel, 300, 2), p = g.attributes.position, n = g.attributes.normal, q = 0; for (let i = 0; i < p.count; i += 7) q += p.getX(i) * n.getX(i) + p.getY(i) * n.getY(i); if (q < 0) g = sheet(hel, 300, 2, true); k.add('spino', g, C.steel2, { id: .6 }); }
  k.add('body', loft([[2.0, 1.36, 1.36], [2.1, 1.42, 1.42, 2.3, 0, 0, 1], [2.45, 1.36, 1.36, 2.2, 0, 0, 1], [2.5, 1.2, 1.2]].map(q => [q[0], q[1], q[2], q[3] ?? 2, 0, -2.2, q[6] ?? 0]), { seg: 36 }), C.white, Zf); k.add('body', cyl(1.2, 1.16, .2, 36), C.steel2, { p: [0, 2.2, 2.46], ...Zf }); k.add('body', cyl(1.1, 1.1, .02, 36), C.ink, { p: [0, 2.2, 2.66], ...Zf });
  // hull
  const H = [[2.2, [[0, 3.42], [.75, 3.34], [1.28, 2.8], [1.36, 1.8], [1.0, 1.2], [0, 1.1]]], [1.0, [[0, 3.76], [.9, 3.66], [1.5, 2.95], [1.58, 1.8], [1.2, 1.2], [0, 1.1]]], [-.6, [[0, 4.02], [1.0, 3.94], [1.66, 3.2], [1.68, 1.9], [1.3, 1.25], [0, 1.15]]], [-2.4, [[0, 3.98], [1.0, 3.9], [1.66, 3.2], [1.68, 1.95], [1.3, 1.3], [0, 1.2]]], [-4.4, [[0, 3.3], [.9, 3.24], [1.5, 2.9], [1.5, 2.0], [1.2, 1.5], [0, 1.4]]]];
  k.add('body', strips(H.map(([z, q]) => [z, sym(q)]), { yc: 2.4 }), C.blue, { id: .1 });
  // black cheeks and belly
  const at = (z, j) => { let i = 0; while (i < H.length - 2 && z < H[i + 1][0]) i++; const t = (H[i][0] - z) / (H[i][0] - H[i + 1][0]), a = H[i][1][j], b = H[i + 1][1][j]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }, mixp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], off = (p, o) => { const d = [p[0], p[1] - 2.4], l = Math.hypot(...d); return [p[0] + d[0] / l * o, p[1] + d[1] / l * o]; };
  two('body', strips([2.18, 1.0, .1].map((z, i) => { const p1 = at(z, 1), p2 = at(z, 2), p3 = at(z, 3), p4 = at(z, 4), a = mixp(p1, p2, [.1, .35, .8][i]), b = [p2, p3, mixp(p3, p4, .8)]; return [z, [off(a, .05), ...b.map(q => off(q, .05)), ...[...b].reverse().map(q => off(q, -.1)), off(a, -.1)]]; }), { yc: 2.4, xc: 1.3 }), C.black, { id: .4 });
  k.add('body', strips([[2.0, sym([[0, 1.5], [1.0, 1.5], [1.1, 1.1], [.7, .75], [0, .72]])], [-4.3, sym([[0, 1.7], [1.3, 1.7], [1.35, 1.2], [.9, .8], [0, .78]])]], { yc: 1.2 }), C.dark, { id: .42 }); two('body', plate([[-.85, .45], [.85, .45], [.6, -.4], [-.6, -.4]], .12, .03), C.steel2, { p: [1.62, 1.5, -1.05], r: [0, PI / 2, 0] });
  // gold V, standing proud of the bonnet
  k.add('body', plate([[0, -.16], [1.55, 1.95], [.66, 1.36], [0, .5], [-.66, 1.36], [-1.55, 1.95]], .22, .07), C.gold, { p: [0, 3.52, 2.38], r: [-PI / 2 + .24, 0, 0] });
  // cockpit
  k.add('body', strips([[1.0, sym([[0, 3.86], [.42, 3.84], [.62, 3.6], [.62, 3.5], [0, 3.5]])], [.1, sym([[0, 4.6], [.42, 4.58], [.78, 3.95], [.8, 3.6], [0, 3.6]])], [-1.1, sym([[0, 4.62], [.46, 4.58], [.86, 4.0], [.88, 3.6], [0, 3.6]])], [-1.9, sym([[0, 4.1], [.46, 4.06], [.8, 3.9], [.8, 3.6], [0, 3.6]])]], { yc: 3.7 }), C.blue, { id: .13 });
  for (const s of [1, -1]) k.add('body', strips([[1.06, [[.03, 3.93], [.42, 3.9], [.56, 3.66], [.03, 3.66]]], [.16, [[.03, 4.68], [.4, 4.66], [.66, 4.2], [.03, 4.2]]], [-.12, [[.03, 4.69], [.4, 4.66], [.7, 4.2], [.03, 4.2]]]], { yc: 4, xc: .2 }), C.glass, { mirror: s < 0, id: .8 + s * .05 });
  // boosters in black housings, blue side boxes with slots
  const hb = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1 - .3], [x1 - .22, y1], [x0 + .22, y1], [x0, y1 - .3]];
  two('body', strips([[-1.55, hb(.6, 1.5, 3.0, 3.85)], [-2.3, hb(.5, 1.58, 2.3, 4.42)], [-4.25, hb(.5, 1.58, 2.3, 4.42)], [-4.5, hb(.62, 1.46, 2.5, 4.2)]], { yc: 3.2, xc: 1.04 }), C.black, { id: .41 }); for (let i = 0; i < 4; i++) two('body', box(.62, .05, .16, .01), C.ink, { p: [1.04, 3.98 + i * .11, -1.78 - i * .15], r: [.6, 0, 0] });
  two('body', strips([[-1.9, hb(1.4, 1.95, 2.3, 3.4)], [-2.2, hb(1.4, 2.12, 2.1, 3.6)], [-4.2, hb(1.4, 2.12, 2.1, 3.6)], [-4.45, hb(1.4, 1.98, 2.3, 3.45)]], { yc: 2.8, xc: 1.76 }), C.blue, { id: .14 }); for (let i = 0; i < 3; i++) two('body', box(.05, .55, .14, .01), C.ink, { p: [2.12, 2.85, -3.25 - i * .32] });
  two('body', loft([[-5.4, .6, .6], [-5.32, .62, .62, 2, 0, 0, 1], [-4.95, .52, .52, 2, 0, 0, 1], [-4.94, .57, .57], [-4.5, .5, .5]].map(q => [q[0], q[1], q[2], 2, 0, 0, q[6] ?? 0]), { seg: 28 }), C.steel, { p: [1.04, 3.35, 0], ...Zf }); two('body', cyl(.5, .5, .02, 26), C.ink, { p: [1.04, 3.35, -5.42], ...Zf }); two('body', cyl(.34, .34, .02, 24), C.fire, { p: [1.04, 3.35, -5.44], ...Zf });
  // four triangular track units
  const wh = [[1.3, .48], [-1.3, .48], [0, 1.72]], WR = .46, loop = (() => { const P = [], arc = (c, a0, a1) => { for (let i = 0; i <= 6; i++) { const a = lerp(a0, a1, i / 6); P.push([c[0] + WR * Math.cos(a), c[1] + WR * Math.sin(a)]); } }, sl = Math.atan2(1.24, 1.3), n = PI / 2 - sl; arc(wh[0], -PI / 2, n); arc(wh[2], n, PI - n); arc(wh[1], PI - n, 1.5 * PI); return P; })();
  const seg = loop.map((p, i) => { const q = loop[(i + 1) % loop.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), len = seg.reduce((a, b) => a + b), on = s => { s = (s % len + len) % len; let i = 0; while (s > seg[i]) s -= seg[i++]; const p = loop[i], q = loop[(i + 1) % loop.length], t = s / seg[i]; return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), Math.atan2(q[1] - p[1], q[0] - p[0])]; };
  const NP = 17, pitch = len / NP; for (let f = 0; f < 3; f++) k.bone('tread' + f + 'o', 'body', 0, 0, 0);
  for (const [z, w] of [[1.3, 1.1], [-3.45, 1.1]]) {
    two('body', plate(loop.map(([a, b]) => [a, b]), w - .14, .02), C.tread, { p: [2.32, 0, z], r: [0, -PI / 2, 0], id: .55 }); two('body', cyl(.3, .3, .9, 18), C.dark, { p: [1.2, 1.35, z], r: [0, 0, -PI / 2] });
    two('body', plate([[-1.05, .42], [1.05, .42], [.32, 1.75], [-.32, 1.75]], .08, .03), C.steel2, { p: [2.32 + w / 2 - .05, 0, z], r: [0, PI / 2, 0] });
    for (const [a, b] of wh) { two('body', cyl(.36, .34, .14, 24), C.steel, { p: [2.32 + w / 2 - .06, b, z + a], r: [0, 0, -PI / 2] }); two('body', cyl(.16, .16, .05, 18), C.steel2, { p: [2.32 + w / 2 + .08, b, z + a], r: [0, 0, -PI / 2] }); } for (const a of [-.62, -.2, .2, .62]) two('body', cyl(.18, .17, .12, 18), C.steel, { p: [2.32 + w / 2 - .04, .26, z + a], r: [0, 0, -PI / 2] });
    for (let f = 0; f < 3; f++) for (let i = 0; i < NP; i++) { const [a, b, t] = on((i + f / 3) * pitch); two('tread' + f + 'o', box(w, .11, pitch * .8, .025), C.tread, { p: [2.32, b, z + a], r: [-t, 0, 0], id: .56 + (i % 3) * .08 }); }
  }
  // arms: rest straight forward (+Z). shoulder ball, steel upper arm, blue forearm, clawed hand
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const m = { mirror: sx < 0 }, sh = 'sh' + S, el = 'el' + S, wr = 'wr' + S; k.add('body', cyl(.62, .56, .5, 28), C.dark, { p: [1.45, 3.12, -1.2], r: [0, 0, -PI / 2], ...m });
    k.bone(sh, 'body', sx * 2.05, 3.12, -1.2); k.bone(el, sh, 0, 0, 1.75); k.bone(wr, el, 0, 0, 1.95);
    k.add(sh, ball(.7, 1, 1, 28), C.steel, m); k.add(sh, torus(.69, .05, PI * 2, 32), C.steel2, { r: [0, .5, 0], ...m }); k.add(sh, loft([[.45, .4, .4], [.6, .36, .36, 2, 0, 0, 1], [1.4, .34, .34, 2, 0, 0, 1], [1.45, .28, .28]]), C.steel, { ...Zf, ...m });
    k.add(el, cyl(.4, .4, .8, 24), C.steel2, { p: [-.4, 0, 0], r: [0, 0, -PI / 2], ...m }); k.add(el, cyl(.24, .24, .9, 20), C.dark, { p: [-.45, 0, 0], r: [0, 0, -PI / 2], ...m });
    const fb = (w, h) => [[-w, -h * .6], [-w * .6, -h], [w * .6, -h], [w, -h * .6], [w, h * .6], [w * .6, h], [-w * .6, h], [-w, h * .6]]; k.add(el, strips([[.25, fb(.36, .36)], [.42, fb(.54, .52)], [1.6, fb(.6, .58)], [1.75, fb(.48, .46)]]), C.blue, { ...m, id: .15 }); k.add(el, plate([[-.3, -.42], [.3, -.42], [.3, .42], [-.3, .42]], .06, .02), C.blue, { p: [.6, 0, 1.02], r: [0, PI / 2, 0], ...m, id: .19 });
    k.add(wr, cyl(.3, .3, .35, 20), C.dark, { p: [0, 0, -.25], ...Zf, ...m }); k.add(wr, strips([[.0, fb(.34, .3)], [.2, fb(.5, .36)], [.7, fb(.52, .34)], [.82, fb(.42, .26)]]), C.steel, { ...m, id: .22 });
    [[-.36, .16, 0], [0, .24, 0], [.36, .16, 0], [0, -.2, PI]].forEach(([x, y, a], i) => { const o = 'g' + S + i + 'o', f = 'g' + S + i, q = 'h' + S + i; k.bone(o, wr, sx * x, y, .72); k.bones[o].rotation.set(0, 0, a); k.bone(f, o, 0, 0, 0); k.bone(q, f, 0, .22, .62); k.add(f, ball(.17), C.steel2); k.add(f, limb([0, 0, .05], [0, .22, .62], [[0, .13, .13, 3], [1, .15, .15, 3]]), C.steel); k.add(q, ball(.165), C.steel2); k.add(q, horn([[0, 0, 0], [0, .06, .4], [0, -.12, .78], [0, -.45, 1.02]], .17, .012, { n: 12 }), C.steel); });
  }
  k.bake({ hi: .45 }); k.emis(0, 0, 0, .6); k.each(u => u.uEmisCol.value[3].set('#ffa04a'));
  const rig = new BeastRig(k), o = { kit: k, root: k.root, b: k.bones, rig, spin: 0, speed: 0 }; let tr = 0; rig.idle = 0;
  o.tick = dt => { rig.update(dt); k.bones.spino.rotation.z -= o.spin * dt; tr += o.speed * dt; const f = ((Math.floor(-tr / pitch * 3) % 3) + 3) % 3; for (let i = 0; i < 3; i++) k.bones['tread' + i + 'o'].visible = i === f; }; // treads crawl in three drawings, like cel animation
  o.jets = a => k.emis(undefined, undefined, undefined, a); rig.set(DPOSE.drive); o.tick(0); return o;
}
const claw = (a, b) => Object.fromEntries(['L', 'R'].flatMap(S => [0, 1, 2, 3].flatMap(i => [['g' + S + i, [a, 0, 0]], ['h' + S + i, [b, 0, 0]]]))), arms = (sh, el, wr) => ({ shL: sh, elL: el, wrL: wr, shR: [sh[0], -sh[1], -sh[2]], elR: [el[0], -el[1], -el[2]], wrR: [wr[0], -wr[1], -wr[2]] });
export const DPOSE = {
  drive: { ...arms([.75, .3, 0], [-.7, -.25, 0], [.1, 0, 0]), ...claw(.1, .45) },
  raise: { ...arms([-.25, .95, 0], [-1.0, -.5, 0], [-.1, 0, 0]), ...claw(-.35, .05) },
  reach: { ...arms([.35, .12, 0], [-.3, -.2, 0], [0, -.05, 0]), ...claw(-.45, .0) },
  grip: { p: [0, -.08, -.1], ...arms([.38, .0, 0], [-.32, -.32, 0], [0, -.12, 0]), ...claw(.35, .75) },
};
