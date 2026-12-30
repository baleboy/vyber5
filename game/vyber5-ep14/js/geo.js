// Geometry kit: smooth super-ellipse lofts, surface-hugging panels, bevelled plates.
import { THREE, celMaterial } from './engine.js';

const cr = (a, b, c, d, t) => .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
const K = ['y', 'rx', 'rz', 'n', 'ox', 'oz'];
const D = { rx: 1, rz: 1, n: 2, ox: 0, oz: 0 };
// rings: [y, rx, rz, n, ox, oz, crease]
const ring = a => Array.isArray(a) ? { y: a[0], rx: a[1], rz: a[2] ?? a[1], n: a[3] ?? 2, ox: a[4] ?? 0, oz: a[5] ?? 0, c: a[6] ?? 0 } : { ...D, ...a };

export function sampleRings(rs, sub = 5) {
  // returns array of smooth segments (split at creases)
  const segs = []; let cur = [];
  rs.forEach((r, i) => { cur.push(r); if (r.c && i > 0 && i < rs.length - 1) { segs.push(cur); cur = [r]; } }); segs.push(cur);
  return segs.map(s => {
    if (s.length < 3) sub = Math.min(sub, 3);
    const o = [];
    for (let i = 0; i < s.length - 1; i++) for (let k = 0; k < sub; k++) {
      const t = k / sub, p0 = s[Math.max(0, i - 1)], p1 = s[i], p2 = s[i + 1], p3 = s[Math.min(s.length - 1, i + 2)], q = {};
      for (const key of K) q[key] = cr(p0[key], p1[key], p2[key], p3[key], t); o.push(q);
    }
    o.push(s[s.length - 1]); return o;
  });
}
export class Loft {
  constructor(rings, { seg = 28, sub = 5, cap = true } = {}) {
    this.rings = rings.map(ring); this.segs = sampleRings(this.rings, sub); this.flat = this.segs.flat();
    const P = [], I = [];
    const pt = (r, j) => { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / r.n; return [r.ox + r.rx * Math.sign(c) * Math.abs(c) ** e, r.y, r.oz + r.rz * Math.sign(s) * Math.abs(s) ** e]; };
    for (const sg of this.segs) {
      const b = P.length / 3; sg.forEach(r => { for (let j = 0; j < seg; j++) P.push(...pt(r, j)); });
      for (let i = 0; i < sg.length - 1; i++) for (let j = 0; j < seg; j++) { const a = b + i * seg + j, c = b + i * seg + (j + 1) % seg; I.push(a, a + seg, c, c, a + seg, c + seg); }
    }
    if (cap) for (const [r, up] of [[this.flat[0], 0], [this.flat[this.flat.length - 1], 1]]) {
      if (r.rx < .003) continue; const b = P.length / 3; P.push(r.ox, r.y, r.oz); for (let j = 0; j < seg; j++) P.push(...pt(r, j));
      for (let j = 0; j < seg; j++) { const a = b + 1 + j, c = b + 1 + (j + 1) % seg; up ? I.push(b, c, a) : I.push(b, a, c); }
    }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  }
  at(y) { const f = this.flat; if (y <= f[0].y) return f[0]; for (let i = 1; i < f.length; i++) if (f[i].y >= y) { const a = f[i - 1], b = f[i], t = (y - a.y) / Math.max(1e-6, b.y - a.y), q = {}; for (const k of K) q[k] = a[k] + (b[k] - a[k]) * t; return q; } return f[f.length - 1]; }
  // z on the front (dir=1) / back (-1) of the surface
  z(x, y, dir = 1) { const r = this.at(y), u = Math.min(1, Math.abs((x - r.ox) / r.rx)); return r.oz + dir * r.rz * Math.max(0, 1 - u ** r.n) ** (1 / r.n); }
}
export const loft = (rings, o) => new Loft(rings, o).g;

// plate that hugs a loft: x from x0..x1, y between lo(x)..hi(x), raised by th
export function panel(L, x0, x1, lo, hi, th = .05, { nx = 14, ny = 10, dir = 1, inset = .3 } = {}) {
  const P = [], I = [], v = (x, y, h) => { const z = L.z(x, y, dir), e = .02; const dx = (L.z(x + e, y, dir) - L.z(x - e, y, dir)) / (2 * e), dy = (L.z(x, y + e, dir) - L.z(x, y - e, dir)) / (2 * e); let n = [-dx * dir, -dy * dir, dir]; const l = Math.hypot(...n) || 1; n = Number.isFinite(l) && l < 12 ? n.map(a => a / l) : [Math.sign(x), 0, 0]; return [x + n[0] * h, y + n[1] * h, z + n[2] * h]; };
  const f = typeof lo === 'function' ? lo : () => lo, g = typeof hi === 'function' ? hi : () => hi;
  const flip = (dir < 0) !== (x1 < x0);
  const tri = (a, b, c) => flip ? I.push(a, c, b) : I.push(a, b, c);
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const x = x0 + (x1 - x0) * i / nx, a = f(x), b = g(x); P.push(...v(x, a + (b - a) * j / ny, th)); }
  const w = ny + 1; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * w + j; tri(a, a + w, a + 1); tri(a + 1, a + w, a + w + 1); }
  // skirt
  const rim = []; for (let i = 0; i <= nx; i++) rim.push([i, 0]); for (let j = 1; j <= ny; j++) rim.push([nx, j]); for (let i = nx - 1; i >= 0; i--) rim.push([i, ny]); for (let j = ny - 1; j >= 1; j--) rim.push([0, j]);
  const b = P.length / 3; rim.forEach(([i, j]) => { const x = x0 + (x1 - x0) * i / nx, a = f(x), c = g(x), y = a + (c - a) * j / ny; P.push(...v(x, y, th), ...v(x, y, -.03)); });
  const m = rim.length; for (let k = 0; k < m; k++) { const a = b + k * 2, c = b + ((k + 1) % m) * 2; tri(a, a + 1, c); tri(c, a + 1, c + 1); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); return G;
}
// bevelled extruded plate from 2D points (XY plane, centred on z). curve=true → smooth outline
export function plate(pts, depth = .1, bevel = .03, curve = false) {
  const s = new THREE.Shape(); if (curve) { s.moveTo(...pts[0]); s.splineThru(pts.slice(1).concat([pts[0]]).map(p => new THREE.Vector2(...p))); } else { s.moveTo(...pts[0]); pts.slice(1).forEach(p => s.lineTo(...p)); s.closePath(); }
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -depth / 2 + bevel); g.deleteAttribute('uv'); return g;
}
export const cyl = (r1, r2, h, seg = 24, o = {}) => loft([[0, r1], [h * .5, (r1 + r2) / 2], [h, r2]].map(a => [a[0], a[1], a[1]]), { seg, sub: 1, ...o });
export const ball = (r, sy = 1, sz = 1, seg = 24) => { const g = new THREE.SphereGeometry(r, seg, 16); g.scale(1, sy, sz); g.deleteAttribute('uv'); return g; };
export const box = (w, h, d, b = .04) => plate([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, b);
export const torus = (R, r, a = Math.PI * 2, seg = 28) => { const g = new THREE.TorusGeometry(R, r, 10, seg, a); g.deleteAttribute('uv'); return g; };
// horn: tapering tube along a curve
export function horn(pts, r0, r1 = .01, { seg = 12, n = 16, flat = 1 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), F = c.computeFrenetFrames(n), P = [], I = [];
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), r = Array.isArray(r0) ? r0[0] : r0, rr = (r + (r1 - r) * t ** 1.15); for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2, x = Math.cos(a) * rr, y = Math.sin(a) * rr * flat; P.push(p.x + F.normals[i].x * x + F.binormals[i].x * y, p.y + F.normals[i].y * x + F.binormals[i].y * y, p.z + F.normals[i].z * x + F.binormals[i].z * y); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
  const e = P.length / 3; P.push(...c.getPointAt(0).toArray()); for (let j = 0; j < seg; j++) I.push(e, (j + 1) % seg, j);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// paint: c lit colour, s shade colour, g gloss, e emissive channel(1..4), k glow
export const paint = (c, s, g = 0, e = 0, k = 1) => ({ c: new THREE.Color(c), s: new THREE.Color(s), g, e, k });

let idn = 0;
const nextId = () => (idn = (idn + 0.61803) % 1);

// Collects parts per bone and bakes them to one mesh per bone.
export class Kit {
  constructor() { this.bones = {}; this.parts = {}; this.root = new THREE.Group(); this.bones.root = this.root; this.mats = []; }
  bone(name, parent, x, y, z) { const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); g.userData.rest = g.position.clone(); this.bones[parent].add(g); this.bones[name] = g; return g; }
  add(bone, geo, mat, { p = [0, 0, 0], r = [0, 0, 0], s = 1, id, mirror = false } = {}) {
    if (geo.g) geo = geo.g; geo = geo.clone();
    const M = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    if (mirror) M.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1));
    geo.applyMatrix4(M); if (geo.index && M.determinant() < 0) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
    else if (!geo.index && M.determinant() < 0) { const a = geo.attributes.position.array, n = geo.attributes.normal.array; for (const q of [a, n]) for (let i = 0; i < q.length; i += 9) for (let k = 0; k < 3; k++) { const t = q[i + k]; q[i + k] = q[i + 3 + k]; q[i + 3 + k] = t; } }
    (this.parts[bone] ??= []).push({ geo, mat, id: id ?? nextId() }); return this;
  }
  bake(opts = {}) {
    for (const [b, list] of Object.entries(this.parts)) {
      let nv = 0, ni = 0; list.forEach(({ geo }) => { nv += geo.attributes.position.count; ni += geo.index ? geo.index.count : geo.attributes.position.count; });
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), S = new Float32Array(nv * 3), F = new Float32Array(nv * 4), I = new Uint32Array(ni); let o = 0, io = 0;
      for (const { geo, mat, id } of list) {
        const n = geo.attributes.position.count; P.set(geo.attributes.position.array, o * 3); N.set(geo.attributes.normal.array, o * 3);
        for (let i = 0; i < n; i++) { const k = o + i; C[k * 3] = mat.c.r; C[k * 3 + 1] = mat.c.g; C[k * 3 + 2] = mat.c.b; S[k * 3] = mat.s.r; S[k * 3 + 1] = mat.s.g; S[k * 3 + 2] = mat.s.b; F[k * 4] = id; F[k * 4 + 1] = mat.g; F[k * 4 + 2] = mat.e; F[k * 4 + 3] = mat.k; }
        if (geo.index) for (let i = 0; i < geo.index.count; i++) I[io++] = geo.index.array[i] + o; else for (let i = 0; i < n; i++) I[io++] = o + i;
        o += n; geo.dispose();
      }
      const g = new THREE.BufferGeometry(); const A = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s)); A('position', P, 3); A('normal', N, 3); A('color', C, 3); A('aShade', S, 3); A('aInfo', F, 4); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
      const m = celMaterial(opts); this.mats.push(m); const mesh = new THREE.Mesh(g, m); mesh.layers.enable(1); mesh.name = 'mesh_' + b; this.bones[b].add(mesh);
    }
    this.parts = {}; return this;
  }
  each(f) { this.mats.forEach(m => f(m.uniforms)); }
  emis(x, y, z, w) { this.each(u => u.uEmis.value.set(x ?? u.uEmis.value.x, y ?? u.uEmis.value.y, z ?? u.uEmis.value.z, w ?? u.uEmis.value.w)); }
}
