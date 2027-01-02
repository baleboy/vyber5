// VYBER 5, design "E" (see art/robot/vyber_E2.png): head with a docking slot, and the Hawk that fills it.
// Units match vyber.js: the head sits on the 'neck' bone, face towards +Z. The jet flies nose +Z.
import { DrawnRiki } from './drawn.js';
import { humanReady, buildRikiSeat } from './human.js';
import { THREE, fxMaterial } from './engine.js';
import { Loft, loft, panel, plate, cyl, ball, box, horn, Kit, paint } from './geo.js';

const PI = Math.PI, rad = d => d * PI / 180, spow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
export const PAL_E = {
  black: paint('#2b3036', '#0f1114', .4), black2: paint('#272c31', '#0b0c0f', .6), steel: paint('#c2c9cc', '#79858c', .6), steel2: paint('#9aa3a8', '#566168', .5), dark: paint('#4d565c', '#20252a', .6), face: paint('#b3babd', '#6c777e', .3), face2: paint('#87929a', '#4c565e', .3), slate: paint('#5b666d', '#343c43', .55),
  red: paint('#d23a2b', '#8a211f', .6), redV: paint('#d23a2b', '#8a211f', .6, 2, 1), gold: paint('#e6b554', '#a06a2e', .6), cape: paint('#8a2b33', '#501a21', .15), cape2: paint('#74262d', '#46171d', .1), dome: paint('#e8a035', '#a8611f', .95), gem: paint('#3a86bd', '#173f63', 1), ink: paint('#15141f', '#08070f', 0), matte: paint('#2b3036', '#0f1114', 0), eye: paint('#4a4230', '#241f1a', 0, 1, .8), lamp: paint('#29405a', '#152238', 0, 3, 1),
  skin: paint('#f6c39a', '#c9805f', 0), amber: paint('#f0a63c', '#b8661c', .3), white: paint('#eef1f5', '#93a2c6', .35), scarf: paint('#ffd23a', '#c98a1e', 0),
  glass: paint('#7e9db4', '#33485f', .9), fire: paint('#5a3a30', '#2a1a1c', 0, 4, 1),
};
const P = PAL_E, V = (...a) => new THREE.Vector3(...a);

// thick shell from a surface f(u,v) -> [x,y,z]; c = a point on the inside
export function solid(f, th, nu, nv, c = [0, 0, 0]) {
  const C = V(...c), e = 1e-3, pts = [], nor = []; let sg = 0; const F = (u, v) => V(...f(u, v));
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = F(u, v), du = F(Math.min(1, u + e), v).sub(F(Math.max(0, u - e), v)), dv = F(u, Math.min(1, v + e)).sub(F(u, Math.max(0, v - e))), n = du.cross(dv), o = p.clone().sub(C); if (n.length() < 1e-9) n.set(0, 0, 0); else n.normalize(); sg += n.dot(o); pts.push(p); nor.push(n); }
  const s = sg >= 0 ? 1 : -1, w = nv + 1, Q = [], I = []; nor.forEach((n, i) => { n.multiplyScalar(s); if (!n.lengthSq()) n.copy(pts[i]).sub(C).normalize(); });
  const inn = pts.map((p, i) => p.clone().addScaledVector(nor[i], -th)), push = p => (Q.push(p.x, p.y, p.z), Q.length / 3 - 1), tri = (a, b, d, fl) => fl ? I.push(a, d, b) : I.push(a, b, d);
  for (const [S, fl] of [[pts, s < 0], [inn, s > 0]]) { const b = Q.length / 3; S.forEach(push); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * w + j; tri(a, a + w, a + 1, fl); tri(a + 1, a + w, a + w + 1, fl); } }
  const rim = (ids, back) => { const b = Q.length / 3; ids.forEach(i => { push(pts[i]); push(inn[i]); }); for (let k = 0; k < ids.length - 1; k++) { const a = pts[ids[k]], q = pts[ids[k + 1]], r = inn[ids[k]], n = q.clone().sub(a).cross(r.clone().sub(a)), out = a.clone().sub(pts[back[k]]), fl = n.dot(out) < 0, m = b + k * 2; tri(m, m + 2, m + 1, fl); tri(m + 1, m + 2, m + 3, fl); } };
  const R = n => [...Array(n + 1).keys()]; rim(R(nv), R(nv).map(j => w + j)); rim(R(nv).map(j => nu * w + j), R(nv).map(j => (nu - 1) * w + j)); rim(R(nu).map(i => i * w), R(nu).map(i => i * w + 1)); rim(R(nu).map(i => i * w + nv), R(nu).map(i => i * w + nv - 1));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// ---------- shared geometry of helmet, slot and docked jet ----------
export const DOME = { rx: .69, ry: .69, rz: .77, y0: .78, z0: .02, n: 2.15 };
const D = DOME, DC = [0, D.y0, D.z0];
const domePt = (u, f) => { const e = 2 / D.n, s = Math.abs(Math.cos(u)) ** e; return [D.rx * spow(Math.sin(u), e), D.y0 + D.ry * s * spow(Math.sin(f), e), D.z0 + D.rz * s * spow(Math.cos(f), e)]; };
const uOf = x => Math.asin((x / D.rx) ** (D.n / 2));
const domeVal = p => Math.abs(p[0] / D.rx) ** D.n + (p[1] > D.y0 ? Math.abs((p[1] - D.y0) / D.ry) ** D.n : 0) + Math.abs((p[2] - D.z0) / D.rz) ** D.n;
const domeSurf = { z: (x, y, dir = 1) => D.z0 + dir * D.rz * Math.max(0, 1 - Math.abs(x / D.rx) ** D.n - (y > D.y0 ? Math.abs((y - D.y0) / D.ry) ** D.n : 0)) ** (1 / D.n) };
// The shaft: a vertical well in the forehead, open at the top and at the front. The jet dives in nose first.
const SW = .27, ZB = .2, FLOOR = .79;            // half width, back wall, floor height
export const SEAT = { p: V(0, 1.24, .47), rx: PI / 2 };   // jet axis vertical, its back (canopy side) facing forward
export const SHAFT = { w: SW, back: ZB, floor: FLOOR };
const WZ = SEAT.p.z - .2;                        // plane of the wings once docked, behind the black fins
// dome outline in the plane z = const, a from 0 (top) to PI/2 (side)
const slice = (z, a, off = 0) => { const e = 2 / D.n, k = (1 - Math.abs((z - D.z0) / D.rz) ** D.n) ** (1 / D.n); return [(D.rx * k + off) * spow(Math.sin(a), e), D.y0 + (D.ry * k + off) * spow(Math.cos(a), e), z]; };

// tapering spike through horizontal outlines [y, [[x,z]...]], ending in one point
function spire(secs) {
  const R = secs.map(([y, q]) => q.map(([x, z]) => V(x, y, z))), T = [], tri = (a, b, c, o) => { const n = b.clone().sub(a).cross(c.clone().sub(a)); if (n.lengthSq() < 1e-12) return; n.dot(a.clone().add(b).add(c).divideScalar(3).sub(o)) < 0 ? T.push(a, c, b) : T.push(a, b, c); };
  for (let i = 0; i < R.length - 1; i++) { const A = R[i], B = R[i + 1], o = V(0, 0, 0); [...A, ...B].forEach(p => o.add(p)); o.divideScalar(A.length + B.length); for (let j = 0; j < A.length; j++) { const q = (j + 1) % A.length; if (B.length === 1) tri(A[j], A[q], B[0], o); else { tri(A[j], A[q], B[j], o); tri(B[j], A[q], B[q], o); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.flatMap(p => [p.x, p.y, p.z]), 3)); g.computeVertexNormals(); return g;
}

export function buildHeadE() {
  const k = new Kit(); k.bone('head', 'root', 0, 0, 0); const add = (g, m, o) => k.add('head', g, m, o), two = (g, m, o = {}) => { add(g, m, o); add(g, m, { ...o, mirror: true }); };
  // ---- helmet: two half shells with the slot between them
  add(solid((u, v) => domePt(uOf(SW) + (PI / 2 - uOf(SW)) * u, PI * v), .05, 14, 40, DC), P.black, { id: .11 }); add(solid((u, v) => domePt(uOf(SW) + (PI / 2 - uOf(SW)) * u, PI * v), .05, 14, 40, DC), P.black, { id: .11, mirror: true });
  const cut = p => [p[0], p[1], Math.min(p[2], ZB)];
  add(solid((u, v) => { const x = -SW + 2 * SW * u, q = domePt(uOf(Math.abs(x)), PI * v); q[0] = x; return cut(q); }, .05, 6, 60, DC), P.black, { id: .11 });
  { const n = 44, q = [], ix = []; for (let i = 0; i <= n; i++) { const p = domePt(uOf(SW), PI * i / n), c = cut(p); q.push(SW - .003, p[1], p[2], SW - .003, c[1], c[2]); if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(ix); g.computeVertexNormals(); let s = 0; for (let i = 0; i < g.attributes.normal.count; i++) s += g.attributes.normal.getX(i); if (s > 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); } two(g, P.dark, { id: .3 }); }
  // shaft: back wall with rails and lamps, floor with the nose socket
  add(box(SW * 2, .66, .03, .006), P.dark, { p: [0, 1.09, ZB + .012] });
  for (let i = 0; i < 4; i++) add(box(.22, .04, .03, .008), P.steel2, { p: [0, .98 + i * .11, ZB + .035] });
  for (const x of [-.2, .2]) { add(box(.05, .5, .05, .012), P.steel2, { p: [x, 1.12, ZB + .04] }); for (let i = 0; i < 4; i++) add(ball(.024, 1, 1, 12), P.lamp, { p: [x, .95 + i * .115, ZB + .072] }); }
  add(box(SW * 2, .04, .5, .01), P.dark, { p: [0, FLOOR - .02, .46] }); add(loft([[0, .2, .2], [.03, .2, .2, 2, 0, 0, 1], [.031, .16, .16]], { seg: 28, sub: 1 }), P.steel, { p: [0, FLOOR, .5] }); add(cyl(.155, .155, .036, 24), P.ink, { p: [0, FLOOR, .5] });
  // slits that the fixed wings slot into
  { const a0 = Math.asin((SW / D.rx) ** (D.n / 2)), a1 = 1.2; for (const [w, o, m] of [[.062, .012, P.steel2], [.042, .018, P.ink]]) two(solid((u, v) => slice(WZ + (v - .5) * 2 * w, a0 + (a1 - a0) * u, o), .03, 24, 2, [0, .8, WZ]), m); }
  // ---- sides, back and the layered neck guard
  const wrap = (a0, r0, r1) => (u, v) => { const a = rad(a0) + (2 * PI - 2 * rad(a0)) * u, L = i => r0[i] + (r1[i] - r0[i]) * v, e = 2 / 2.3; return [L(1) * spow(Math.sin(a), e), L(0), L(3) + L(2) * spow(Math.cos(a), e)]; };
  add(solid(wrap(70, [.8, .69, .77, .02], [.26, .67, .74, .0]), .06, 40, 6, [0, .5, 0]), P.black, { id: .11 });
  add(solid(wrap(72, [.36, .7, .77, -.01], [.12, .8, .88, -.05]), .05, 36, 4, [0, .3, 0]), P.black2);
  add(solid(wrap(80, [.17, .77, .85, -.04], [-.1, .92, 1.0, -.1]), .05, 36, 4, [0, .1, 0]), P.black);
  // ---- face: flat planes, measured off the sheet (head units, right half; mirrored)
  const pl = (...p) => x => { x = Math.abs(x); if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p[p.length - 1][1]; }, sf = f => ({ z: f });
  add(new Loft([[-.3, .16, .16, 2.2, 0, .5], [-.05, .26, .26, 2.3, 0, .38], [.25, .37, .34, 2.4, 0, .27], [.5, .45, .36, 2.4, 0, .24], [.765, .47, .42, 2.4, 0, .26]], { seg: 40 }), P.face2);
  // eyes: narrow slanted blades of light, deep in black sockets, with a red lower lid
  const lid = pl([0, .5], [.07, .475], [.32, .415], [.5, .575], [.56, .62]), ez = pl([0, .73], [.3, .675], [.5, .5], [.58, .4]), ES = sf(ez);
  two(panel(ES, 0, .55, x => lid(x) - .01, .8, .0, { nx: 30, ny: 6 }), P.ink); two(panel(ES, .07, .53, lid, x => lid(x) + .038, .028, { nx: 40, ny: 2 }), P.red);
  two(panel(ES, .115, .47, pl([.115, .528], [.3, .474], [.345, .488], [.47, .632]), pl([.115, .54], [.2, .572], [.47, .642]), .022, { nx: 40, ny: 4 }), P.eye);
  // cheeks: one plane to the front, one to the side
  const top = x => .275 - .37 * Math.abs(x); two(panel(sf(pl([.05, .775], [.335, .69])), .05, .335, x => top(x) - .03, x => lid(x) - .004, .02, { nx: 16, ny: 6 }), P.face, { id: .61 });
  two(panel(sf(pl([.335, .69], [.5, .4])), .337, .5, pl([.335, .12], [.5, .2]), x => lid(x) - .004, .018, { nx: 14, ny: 6 }), P.face2, { id: .66 });
  // nose: a long three-sided wedge
  add(spire([[.6, [[-.028, .8], [.028, .8], [.062, .7], [-.062, .7]]], [.292, [[-.05, .955], [.05, .955], [.125, .75], [-.125, .75]]], [.25, [[0, .8]]]]), P.face, { id: .57 });
  // mouth guard: narrow and tall, peaked under the nose, tapering to the chin; five slits
  const mz = pl([0, .915], [.225, .87], [.29, .72]), MS = sf((x, y) => mz(x) - .2 * Math.max(0, -.02 - y) - .1 * Math.max(0, y - .1));
  add(panel(MS, -.29, .29, pl([0, -.44], [.245, -.13], [.29, -.06]), top, .02, { nx: 58, ny: 14 }), P.face, { id: .52 });
  two(panel(sf(pl([.29, .7], [.42, .4])), .288, .42, pl([.288, -.07], [.42, .02]), x => top(x) + .01, .018, { nx: 8, ny: 6 }), P.face2, { id: .63 });
  for (const [x, y0, y1] of [[0, -.0, .2], [.095, -.045, .17], [-.095, -.045, .17], [.185, -.085, .135], [-.185, -.085, .135]]) { const w = .0185; add(panel(MS, x - w, x + w, q => y0 + .012 * (Math.abs(q - x) / w) ** 3, q => y1 - .012 * (Math.abs(q - x) / w) ** 3, .026, { nx: 6, ny: 6 }), P.ink, { id: .05 }); }
  // chin: a sharp ridged diamond cutting up into the guard
  for (const [y, z] of [[-.05, .925], [-.485, .85]]) add(spire([[-.24, [[0, .955], [.168, .835], [0, .6], [-.168, .835]]], [y, [[0, z]]]]), P.face, { id: .49 });
  // red cheek guards: a strip beside the eye, stepping forward, then running down to a point
  two(panel(sf(pl([.31, .7], [.36, .66], [.6, .1])), .315, .6, pl([.315, -.27], [.53, .1], [.6, .36]), pl([.315, .275], [.36, .305], [.485, .425], [.492, .72], [.6, .72]), .06, { nx: 80, ny: 10 }), P.red, { id: .36 });
  // ears: steel discs and red spikes
  two(cyl(.235, .2, .13, 28), P.steel, { p: [.64, .6, .02], r: [0, 0, -PI / 2] }); two(cyl(.13, .12, .06, 24), P.dark, { p: [.76, .6, .02], r: [0, 0, -PI / 2] });
  two(loft([[0, .105, .105], [.12, .1, .1], [.9, .004, .004]], { seg: 20 }), P.red, { p: [.79, .6, .02], r: [0, 0, -PI / 2 + .06] });
  // golden brow: a V that belongs to the robot; the jet's nose closes its centre
  const gLo = pl([0, .515], [.12, .648], [.5, .955]); two(panel(domeSurf, 0, .6, pl([0, .545], [.1, .56], [.5, .665], [.6, .69]), x => Math.max(.82, gLo(x) + .05), .035, { nx: 30, ny: 6 }), P.black, { id: .13 });
  two(panel(domeSurf, 0, .5, gLo, pl([0, .7], [.2, .9], [.5, 1.18]), .075, { nx: 24, ny: 5 }), P.gold, { id: .77 });
  // broad black fins growing out of the helmet, gold leading edges. The wings drop into the gap between front and rear part.
  two(spire([[.7, [[.45, .67], [.62, .52], [.7, .335], [.52, .335]]], [1.1, [[.455, .64], [.605, .5], [.665, .335], [.53, .335]]], [1.4, [[.47, .59], [.61, .49], [.665, .335], [.54, .335]]], [1.66, [[.5, .5], [.58, .44], [.605, .335], [.55, .335]]], [1.9, [[.555, .35]]]]), P.black, { id: .13 });
  two(spire([[.7, [[.58, .195], [.7, .195], [.72, -.36], [.6, -.36]]], [1.12, [[.57, .195], [.68, .195], [.68, -.2], [.58, -.2]]], [1.7, [[.56, .19]]]]), P.black, { id: .13 });
  two(spire([[.97, [[.385, .73], [.51, .69], [.53, .58], [.4, .58]]], [1.14, [[.41, .7], [.5, .68], [.52, .58], [.43, .58]]], [1.45, [[.475, .6], [.52, .59], [.53, .5], [.49, .5]]], [1.86, [[.54, .4]]]]), P.gold, { id: .77 });
  // neck
  add(cyl(.5, .4, .72, 32), P.steel2, { p: [0, -.62, -.02] }); for (const a of [.62, 1.35, 2.3]) two(box(.05, .72, .05, .01), P.dark, { p: [.45 * Math.sin(a), -.26, -.02 + .45 * Math.cos(a)], r: [-.14 * Math.cos(a), a, 0] });
  k.bake({ hi: .5 }); k.emis(0, 0, 0, 0); k.each(u => u.uEmisCol.value[0].setRGB(1, .7, .2)); return { kit: k, root: k.root, b: k.bones, eyes: a => k.emis(a), lamps: a => k.emis(undefined, undefined, a) };
}

// ---------- the Hawk. Docked nose-down: nose = brow point, canopy = forehead cockpit, fin = crest, fixed wings = helmet wings ----------
export function buildJetE() {
  const k = new Kit(), f = { r: [PI / 2, 0, 0] }, CY = .045; k.bone('body', 'root', 0, 0, 0); k.bone('fin', 'body', 0, .03, -.1); k.bone('nac', 'body', 0, 0, 0);
  // hull in three pieces: nose, open cockpit tub, tail block (loft axis = flight axis, last value = drop)
  k.add('body', loft([[.4, .19, .155, 2.5, 0, CY], [.5, .16, .135, 2.2, 0, CY], [.64, .105, .095, 1.8, 0, CY * .9], [.88, .004, .004, 1.6, 0, .02]], { seg: 32 }), P.red, { ...f, id: .2 });
  k.add('body', loft([[-.17, .13, .1, 2.6, 0, CY], [-.12, .18, .15, 2.8, 0, CY], [.02, .21, .17, 2.6, 0, CY]], { seg: 32 }), P.red, { ...f, id: .2 });
  const tub = (o, a0) => (u, v) => { const a = rad(a0) + rad(360 - 2 * a0) * u, e = 2 / 2.55, q = v * v; return [(.21 - .02 * q + o) * spow(Math.sin(a), e), -CY + (.17 - .015 * q + o) * spow(Math.cos(a), e), .01 + .4 * v]; };
  k.add('body', solid(tub(0, 62), .02, 40, 5, [0, -CY, .2]), P.red, { id: .2 }); k.add('body', solid(tub(-.022, 64), .008, 40, 3, [0, -CY, .2]), P.ink);
  for (const z of [.028, .396]) k.add('body', plate([[-.17, -.17], [.17, -.17], [.18, .02], [.1, .1], [-.1, .1], [-.18, .02]], .014, .003), P.dark, { p: [0, 0, z] });
  // canopy rail
  { const c = new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 2 * PI; return V(.192 * spow(Math.sin(a), .8), .058 + .075 * Math.abs(Math.cos(a)) ** 3, .21 + .215 * spow(Math.cos(a), .85)); }), true), g = new THREE.TubeGeometry(c, 60, .017, 8, true); g.deleteAttribute('uv'); k.add('body', g, P.gold); }
  k.add('body', plate([[-.05, .42], [.05, .42], [0, .72]], .05, .012), P.gold, { p: [0, .075, 0], r: [PI / 2 + .13, 0, 0] });
  // belly strake, wing roots
  for (const x of [1, -1]) {
    const m = { mirror: x < 0 };
    k.add('body', box(.09, .06, .36, .02), P.red, { p: [.2, -.17, .16], ...m, id: .26 });
    // engines: slide forward when docked
    k.add('nac', loft([[-.36, .07, .07], [-.33, .088, .088, 2, 0, 0, 1], [-.14, .092, .092], [-.05, .07, .07], [-.01, .02, .02]], { seg: 20 }), P.red, { p: [.175, .035, 0], r: [PI / 2, 0, 0], ...m });
    k.add('nac', cyl(.075, .068, .07, 20), P.dark, { p: [.175, .035, -.42], r: [PI / 2, 0, 0], ...m }); k.add('nac', cyl(.056, .056, .012, 16), P.fire, { p: [.175, .035, -.428], r: [PI / 2, 0, 0], ...m });
    // plain swept wing, fixed. Drawn as it stands docked: x outward, y up (= aft in flight)
    const w = { r: [-PI / 2, 0, 0], ...m };
    k.add('body', plate([[-.04, -.18], [.06, -.17], [.84, .12], [1.13, .56], [.88, .36], [-.04, .36]], .065, .018), P.gold, { ...w, p: [.2, -.2, .28] });
    for (const x0 of [.44, .64]) k.add('body', plate([[x0, .25], [x0, .345], [x0 + .18, .345], [x0 + .18, .25]], .08, .008), P.gold, { ...w, p: [.2, -.2, .28] });
    // intakes beside the cockpit
    k.add('body', box(.085, .13, .3, .012), P.gold, { p: [.223, -.1, .2], ...m }); k.add('body', box(.055, .095, .01, .002), P.ink, { p: [.223, -.1, .353], ...m });
  }
  // crest fin, drawn as it stands docked: x forward, y up, around its hinge
  const cr = { r: [0, -PI / 2, PI / 2] };
  k.add('fin', plate([[.1, -.03], [.105, .1], [.06, .28], [-.06, .47], [-.24, .62], [-.47, .74], [-.36, .52], [-.33, .3], [-.36, .1], [-.4, -.01], [-.15, .0]], .1, .03), P.red, cr);
  k.add('fin', plate([[.04, .06], [.02, .24], [-.08, .4], [-.24, .52], [-.24, .26], [-.27, .06]], .125, .02), paint('#b81d1a', '#6e0c1e', .5), cr); k.add('fin', cyl(.045, .045, .13, 16), P.dark, { p: [-.065, 0, 0], r: [0, 0, -PI / 2] });
  k.bake({ hi: .4 }); k.emis(0, 0, 0, 1); const b = k.bones, J = { kit: k, root: k.root, b };
  // canopy glass: drawn in the effects pass, so the pilot shows through it
  const gg = loft([[-.03, .04, .04], [.02, .13, .15], [.11, .178, .215], [.23, .186, .228], [.33, .165, .2], [.42, .1, .125], [.47, .012, .012]], { seg: 36 }); gg.rotateX(PI / 2);
  J.glass = new THREE.Mesh(gg, fxMaterial(`in vec3 vN; in vec3 vP; void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float f=1.-abs(dot(N,V)); float s=vP.x*.75+vP.z*.6; float st=step(.0,s)*step(s,.045)+step(.075,s)*step(s,.092); st*=step(.02,vP.y); float e=smoothstep(.62,.9,f); vec3 c=mix(vec3(.55,.82,.95),vec3(.9,.98,1.),st); c=mix(c,vec3(.16,.3,.45),e*.6); o=vec4(c,max(.13+.45*e,st*.5)); }`, {}, { add: false, vert: `out vec2 vUv; out vec3 vW; out vec3 vN; out vec3 vP; void main(){ vUv=uv; vP=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }` }));
  J.glass.material.side = THREE.FrontSide; J.glass.matrixAutoUpdate = false; J.glass.renderOrder = 2; J.glass.frustumCulled = false; gg.computeBoundingBox(); const HB = gg.boundingBox, HG = new THREE.Vector3(0, HB.min.y, HB.min.z), HM = new THREE.Matrix4(), HT = new THREE.Matrix4(); J.open = 0; /* canopy hinged at its rear edge: 0 shut, 1 up */ J.sync = () => { J.glass.matrix.copy(b.body.matrixWorld); if (J.open > 0) J.glass.matrix.multiply(HT.makeTranslation(HG)).multiply(HM.makeRotationX(-J.open * 1.05)).multiply(HT.makeTranslation(-HG.x, -HG.y, -HG.z)); };
  J.pilot = humanReady() ? buildRikiSeat(o => new DrawnRiki(o)) : buildRikiE(); J.visor = J.pilot.visor; b.body.add(J.pilot.root); J.pilot.root.position.set(0, .0, .215); J.pilot.root.scale.setScalar(.098);
  J.crest = a => { b.fin.rotation.x = rad(72) * (1 - a); }; J.engines = a => { b.nac.position.z = .1 * a; }; J.seat = a => { J.pilot.root.rotation.x = -PI / 2 * a; J.pilot.legs?.(a); };
  J.burn = a => k.emis(undefined, undefined, undefined, a); J.crest(0); J.engines(0); J.seat(0); return J;
}

// ---------- Takeshi in his seat (1 unit = a tenth of the jet's), turning about his chest ----------
export function buildRikiE() {
  const k = new Kit(), add = (g, m, o) => k.add('root', g, m, o), two = (g, m, o = {}) => { add(g, m, o); add(g, m, { ...o, mirror: true }); }, tube = (pts, r0, r1) => horn(pts, r0, r1, { n: 8, seg: 14 });
  // seat on its side pivots
  add(box(1.5, 2.5, .28, .08), P.dark, { p: [0, -.35, -.72] }); add(box(1.0, .66, .26, .08), P.dark, { p: [0, 1.1, -.76] }); add(box(1.4, .26, 1.2, .06), P.dark, { p: [0, -1.52, -.1] });
  two(box(.16, .5, 1.5, .05), P.steel2, { p: [.86, -.95, -.05] }); two(cyl(.3, .3, .55, 20), P.steel, { p: [.95, -.5, -.3], r: [0, 0, -PI / 2] });
  // body
  const t = new Loft([[-1.4, .48, .36, 2.3], [-.9, .46, .34, 2.3], [-.2, .66, .44, 2.4], [.22, .7, .42, 2.4], [.46, .3, .28]], { seg: 28 }); add(t, P.red);
  for (const x of [1, -1]) add(panel(t, .02, .5, q => -.62 + q * 1.1, q => -.36 + q * 1.05, .05, { nx: 8, ny: 3 }), P.gold, { mirror: x < 0, id: .6 }); add(ball(.09), P.lamp, { p: [0, -.4, .5] });
  add(loft([[.3, .4, .38], [.36, .47, .45, 2, 0, .02], [.52, .42, .42, 2, 0, .03], [.6, .32, .32]]), P.scarf); add(plate([[-.12, .3], [.16, .34], [.3, -.36], [.05, -.3]], .1, .03), P.scarf, { p: [.12, .12, .5], r: [-.1, 0, .1] });
  two(ball(.34, .85, 1), P.white, { p: [.8, .16, 0] }); two(tube([[.84, .02, .0], [.92, -.4, .08], [.86, -.72, .3]], .21, .18), P.red); two(tube([[.88, -.72, .24], [.72, -.72, .62], [.52, -.66, .95]], .22, .18), P.white); two(ball(.2), P.white, { p: [.5, -.64, .98] });
  add(tube([[-.62, -.6, 1.08], [0, -.66, 1.12], [.62, -.6, 1.08]], .08, .08), P.dark); two(tube([[.34, -1.25, .05], [.4, -1.12, .6], [.42, -1.16, 1.1]], .27, .22), P.red);
  // head: helmet, face behind an amber visor
  const hp = { p: [0, 1.0, .02] }, h = new Loft([[-.42, .3, .32], [-.3, .48, .5], [.05, .62, .66], [.4, .58, .64], [.64, .36, .42], [.74, .02, .02]], { seg: 32 }); add(h, P.red, hp);
  const fc = new Loft([[-.52, .1, .12, 2, 0, .36], [-.4, .24, .24, 2.1, 0, .32], [-.1, .43, .38, 2.2, 0, .3], [.3, .46, .4, 2.2, 0, .3], [.36, .4, .36, 2.2, 0, .28]], { seg: 28 }); add(fc, P.skin, hp);
  const F = (x0, x1, lo, hi, th, m, o = {}) => two(panel(fc, x0, x1, lo, hi, th, { nx: 8, ny: 4 }), m, { ...hp, ...o });
  F(0, .42, -.1, .3, .015, P.amber, { id: .33 }); F(.06, .35, x => -.05 + x * .1, x => .12 + x * .2, .03, P.white); F(.12, .27, x => -.05 + x * .1, x => .12 + x * .2, .045, paint('#2fb56c', '#15703f', .4)); F(.16, .23, x => -.02 + x * .1, x => .08 + x * .2, .055, P.ink); F(.03, .39, x => .12 + x * .26, x => .185 + x * .34, .06, P.ink); F(0, .12, -.335, -.315, .02, P.ink);
  two(plate([[-.1, .16], [.1, .2], [.12, -.3], [-.02, -.42]], .12, .03), P.white, { p: [.47, .82, .44], r: [0, -.95 + PI / 2, 0] });
  F(0, .47, .29, .4, .07, P.white, { id: .8 }); two(plate([[0, -.06], [.2, .1], [.62, .66], [.12, .24], [0, .16]], .1, .03), P.gold, { p: [0, 1.36, .72], r: [-.15, .35, 0] }); two(cyl(.2, .18, .12, 18), P.white, { p: [.6, 1.0, 0], r: [0, 0, -PI / 2] });
  k.bake(); k.emis(0, 0, .9, 0); return { kit: k, root: k.root };
}
