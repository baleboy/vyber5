// Sculpts Nagisa (art/characters/heroine_nagisa_v2.png, plain clothes) as a plain figure with her own build and skeleton; every detail
// comes from the drawings laid over it (js/drawn.js). Same method and units as js/human_build.js.  Run:  node tools/nagisa_build.mjs
import { F, mesh, Skin } from '../js/human_build.js'; import { gzipSync } from 'node:zlib'; import { writeFileSync } from 'node:fs';
const { PI, H, mn, mx, ab, cl, lerp, ss, ell, con, smin, smax, uni, sym, pl, handF, FING, TH, smoothN } = F;
// ---------- skeleton: shoulders, arms and hands smaller than his, legs the same length ----------
const AZ = .5, LZ = .05, go = (p, z, l) => [p[0] + Math.sin(z) * l, p[1] - Math.cos(z) * l, p[2]], HS = .84, CH = 8.39;
const S0 = [.80, 7.80, -.05], E0 = go(S0, AZ, 1.38), W0 = go(E0, AZ, 1.26), H0 = [.37, 5.1, 0], K0 = go(H0, LZ, 2.0), A0 = go(K0, LZ, 2.32);
const SK = { hips: [null, 0, 5.15, 0], waist: ['hips', 0, 6.0, 0], chest: ['waist', 0, 6.75, 0], neck: ['chest', 0, 8.08, -.08], head: ['neck', 0, 8.58, -.05] };
for (const [s, k] of [['L', 1], ['R', -1]]) { const m = p => [p[0] * k, p[1], p[2]]; SK['cl' + s] = ['chest', ...m([.16, 7.92, 0])]; SK['sh' + s] = ['cl' + s, ...m(S0), AZ * k]; SK['el' + s] = ['sh' + s, ...m(E0), AZ * k]; SK['wr' + s] = ['el' + s, ...m(W0), AZ * k]; SK['hip' + s] = ['hips', ...m(H0), LZ * k]; SK['kn' + s] = ['hip' + s, ...m(K0), LZ * k]; SK['an' + s] = ['kn' + s, ...m(A0), LZ * k]; SK['toe' + s] = ['an' + s, ...m([A0[0] + .03, .2, .55]), LZ * k];
  const w = q => { const c = Math.cos(AZ), n = Math.sin(AZ); return [W0[0] + (q[0] * c - q[1] * n) * HS, W0[1] + (q[0] * n + q[1] * c) * HS, W0[2] + q[2] * HS]; };
  FING.forEach(([x, y, z, L], i) => { let pr = 'wr' + s; for (let j = 0; j < 3; j++) { const b = 'f' + s + i + j; SK[b] = [pr, ...m(w([x - j * .012, y - L * [0, .46, .77][j], z])), AZ * k]; pr = b; } }); let pr = 'wr' + s; for (let j = 0; j < 3; j++) { const b = 't' + s + j; SK[b] = [pr, ...m(w(TH[j])), AZ * k]; pr = b; } }
SK.hairF = ['head', 0, 9.75, .3]; SK.hairB = ['head', 0, 9.0, -.55]; SK.hairL = ['head', .5, 9.2, .1]; SK.hairR = ['head', -.5, 9.2, .1];
SK.hc0 = ['head', 0, CH + .42, -.42]; SK.hc1 = ['hc0', 0, CH - .22, -.56]; SK.hc2 = ['hc1', 0, CH - .85, -.70]; // the long hair hangs on a chain of its own
const inB = b => { const [, X, Y, Z, r = 0] = SK[b], c = Math.cos(r), n = Math.sin(r); return (x, y, z) => { const a = x - X, d = y - Y; return [a * c + d * n, -a * n + d * c, z - Z]; }; }, loc = (b, f) => { const q = inB(b); return (x, y, z) => { const p = q(x, y, z); return f(p[0], p[1], p[2]); }; };
const both = f => (x, y, z) => f(ab(x), y, z), name = (S, n) => { S.T.forEach(t => t[3] = n); return S; };

// ---------- clothes ----------
const torso = [ell([0, 7.12, -.04], [.64, .92, .43]), ell([0, 7.62, -.06], [.72, .38, .37]), ell([.25, 7.17, .24], [.27, .29, .25]), ell([0, 6.2, 0], [.49, .8, .345]), con([.1, 8.3, -.11], [.76, 7.88, -.07], .13, .16)];
const pelvis = [ell([0, 6.1, 0], [.50, .7, .36]), ell([0, 5.34, -.01], [.71, .54, .45]), ell([.33, 5.1, -.21], [.37, .43, .34])];
const tor = both((x, y, z) => { let d = 9; for (const f of torso) d = smin(d, f(x, y, z), .18); return d; });
const neck = uni(.1, con([0, 7.9, -.12], [0, 8.8, -.06], .215, .195), con([0, 7.7, -.08], [0, 8.05, -.1], .34, .24));
const armU = loc('shL', uni(.1, ell([0, -.06, 0], [.255, .36, .27]), con([0, -.1, 0], [0, -1.38, 0], .205, .165))), armF = loc('elL', uni(.08, con([0, .02, 0], [0, -1.24, 0], .172, .125), ell([.03, -.34, .02], [.172, .42, .18])));
const foot = loc('anL', uni(.1, con([0, .25, -.05], [0, -.4, -.1], .17, .18), con([0, -.34, -.1], [.015, -.62, .5], .17, .125), ell([.02, -.62, .55], [.175, .15, .42]), ell([0, -.55, -.16], [.165, .26, .19])));
function shoes() { const sole = loc('anL', (x, y, z) => mx(ab(y + .72) - .05, (H((x - .01) / .18, (z - .24) / .74) - 1) * .18)), heel = loc('anL', (x, y, z) => mx(ab(y + .7) - .09, H(x / .15, (z + .2) / .17) * .15 - .15)); return name(mesh(both((x, y, z) => mx(smin(mn(foot(x, y, z), heel(x, y, z)), sole(x, y, z), .05), -y, y - 1.15)), [-1.1, -.1, -.8], [1.1, 1.3, 1.3], .036), 'shoeN'); }
function trousers() {
  const up = loc('hipL', uni(.14, con([.02, -.1, 0], [0, -2.0, .02], .40, .265), ell([0, -.75, .06], [.335, .85, .33]), ell([.06, .0, -.02], [.36, .55, .40])));
  const fl = loc('knL', (x, y, z) => { const t = -y / 2.32, r = t < 0 ? .255 : lerp(.255, .53, cl(t) ** 1.3), rz = r * (1 + .08 * cl(t)); return (H(x / r, (z + .02 - .06 * cl(t)) / rz) - 1) * r; }), hem = inB('anL');
  const T = name(mesh(both((x, y, z) => { let d = 9; for (const f of pelvis) d = smin(d, f(x, y, z), .16); d = smin(d, up(x, y, z), .12); d = smin(d, smax(fl(x, y, z), y - 3.35, .1), .12) - .02; const q = hem(x, y, z); d = smax(d, -(q[1] + .34 - .1 * ss(-.2, .5, q[2])), .015); return smax(d, y - 6.02, .02); }), [-1.6, .2, -1.0], [1.6, 6.2, 1.0], .052), 'pants'); return T.paint('leather', (x, y) => 5.76 - y);
}
const open = pl([5.7, .30], [6.3, .30], [7.0, .33], [7.6, .30], [8.0, .2], [8.3, .18]); // how far the jacket stands open
function top() {
  const cuff = inB('elL'), knot = uni(.07, ell([0, 7.92, .27], [.13, .1, .1]), both(con([.05, 7.88, .30], [.15, 7.60, .42], .07, .05)));
  const J = name(mesh((x, y, z) => { const a = ab(x); let d = smin(tor(x, y, z) - .085, ell([0, 6.3, 0], [.70, .78, .47])(x, y, z), .16); d = smin(d, smin(armU(a, y, z) - .045, armF(a, y, z) - .065, .1), .13); if (a < 1.3) d = smax(d, 5.72 - .06 * ss(.1, -.4, z) - y, .03); d = smax(d, y - 8.16 + .2 * z + .3 * mx(0, a - .4), .12);
    { const r = H(x / 1.12, z + .09), c = smax(smax(ab(r - .46 + .42 * (y - 8.1)) - .06, mx(y - 8.34 + .5 * ss(.05, .5, z), 7.82 - y), .04), .16 + .2 * (8.3 - y) - a + 2 * mn(0, z), .05); d = smin(d, c, .05); } d = smin(d, knot(x, y, z), .05); // the wide collar and the neckerchief
    const q = cuff(a, y, z); return a > 1.2 ? smax(d, -(q[1] + 1.17), .02) : d; }, [-2.7, 5.2, -1.0], [2.7, 8.5, 1.0], .046), 'denim');
  const aw = (x, y, z) => mn(armU(ab(x), y, z), armF(ab(x), y, z)) - .03 < tor(x, y, z) - .05;
  J.paint('blouse', (x, y, z) => z < 0 ? .05 : mx(ab(x) - open(y), aw(x, y, z) ? .05 : -1)).paint('cream', (x, y, z) => mx(7.86 - .28 * ss(.0, .4, z) * ss(.5, .2, ab(x)) - y, ab(x) - .62)).paint('leather', (x, y, z) => mx(y - 5.98, 5.74 - y, ab(x) - .30, .1 - z));
  const N = name(mesh((x, y, z) => smax(smax(neck(x, y, z), 7.7 - y, .02), y - 8.62 - .1 * z, .02), [-.5, 7.5, -.5], [.5, 8.8, .5], .045), 'skinN'); return [J, N];
}
const hand = () => name(mesh(loc('wrL', (x, y, z) => handF(x / HS, y / HS, z / HS) * HS), [W0[0] - .4, W0[1] - 1.0, -.5], [W0[0] + .8, W0[1] + .25, .55], .02), 'skinN');

// ---------- head and hair; y counted from the chin ----------
const hy = f => (x, y, z) => f(x, y - CH, z);
function head() {
  const core = uni(.14, ell([0, .93, -.07], [.465, .5, .57]), ell([0, .64, .05], [.40, .52, .44])), jaw = uni(.12, con([.255, .44, -.05], [.07, .13, .33], .09, .075), con([0, .12, .35], [.07, .13, .33], .075, .072), ell([0, .36, .17], [.31, .27, .31]), ell([.23, .56, .24], [.155, .17, .17]), ell([0, .62, .3], [.285, .3, .2])), nose = uni(.05, con([0, .66, .44], [0, .5, .525], .026, .038)), ear = both(ell([.465, .6, -.1], [.05, .14, .09]));
  const S = name(mesh(hy(uni(.05, both(uni(.05, uni(.1, core, jaw), nose)), ear)), [-.7, CH - .3, -.8], [.7, CH + 1.6, .8], .034), 'base'); smoothN(S); return S;
}
const tri = v => ab((v % 1 + 1) % 1 - .5) * 2;
function hair() {
  const cap = uni(.1, ell([0, .93, -.10], [.625, .70, .715]), ell([0, .55, -.28], [.60, .62, .52]));
  const wx = pl([-1.8, .62], [-1.3, .90], [-.8, .97], [-.3, .84], [.2, .69], [.6, .62]), cz = pl([-1.75, -.74], [-1.1, -.74], [-.6, -.66], [-.1, -.50], [.5, -.30]), tz = pl([-1.75, .13], [-1.2, .20], [-.6, .24], [-.1, .33], [.5, .42]);
  // the long part: it widens towards the shoulders and its sides come forward round them
  const long = (x, y, z) => { const w = wx(y) + .035 * Math.sin(y * 4.6 + .6), t = tz(y), g = .055 * (1 - tri(x * 1.9 + .5)) * ss(.2, -.9, y); z -= .22 * ss(.25, 1, ab(x)) * ss(.1, -.7, y); return smax(smax((H(x / w, (z - cz(y)) / t) - 1) * mn(w, t) * .9 + g, y - .55, .1), -1.22 - .46 * tri(x * 1.9) ** .8 + .30 * x * x - .1 * x - y, .05); };
  // cut for the face: under the fringe and between the long locks beside the cheeks
  const fringe = x => .765 + .075 * tri(x * 3.4 + .5) + .10 * ss(.3, .46, ab(x)), face = (x, y, z) => mx(y - fringe(x), ab(x) - .43 - .10 * ss(.3, -.1, y), .02 + .1 * ss(.5, .1, y) - z), lower = (x, y, z) => mx(y - .42 , -.12 - z); // in front of the ears nothing hangs down but the locks
  const side = both(uni(.06, con([.515, .78, .20], [.53, .40, .22], .10, .085), con([.53, .40, .22], [.47, .08, .27], .085, .03)));
  const S = name(mesh(hy((x, y, z) => { let d = smin(cap(x, y, z), long(x, y, z), .14); d = smax(d, -face(x, y, z), .035); d = smax(d, -lower(x, y, z), .05); return smin(d, side(x, y, z), .05); }), [-.95, CH - 2.0, -1.15], [.95, CH + 1.8, .8], .034), 'hairN');
  const band = (x, y, z) => mx(ab(z - .08 - .42 * (y - .7)) - lerp(.05, .085, ss(.7, 1.3, y)), .70 - y, .4 - H(x, y - .9)); S.paint('band', hy(band), { on: ['hairN'] }).raise('band', .03); return S;
}

// ---------- weights ----------
const SEG = { hips: [[0, 5.0, 0], [0, 5.6, 0], .45], waist: [[0, 5.95, 0], [0, 6.35, 0], .38], chest: [[0, 6.95, 0], [0, 7.7, 0], .45], neck: [[0, 8.15, -.08], [0, 8.5, -.06], .2], shL: [S0, E0, .2], elL: [E0, W0, .165], hipL: [go(H0, LZ, .25), K0, .33], knL: [K0, A0, .26], anL: [[A0[0], .7, 0], [A0[0], .25, .4], .2], toeL: [[A0[0], .22, .68], [A0[0], .18, 1.0], .18], clL: [[.35, 7.9, 0], [.74, 7.86, 0], .22] };
const near = (R, soft, pw) => { const m = mn(...R.map(r => r[1])), W = R.map(([b, d]) => [b, Math.exp(-(((d - m) / soft) ** pw))]).sort((a, b) => b[1] - a[1]).slice(0, 4), s = W.reduce((a, w) => a + w[1], 0); return W.map(([b, w]) => [b, w / s]); };
const bodyW = p => { const L = p[0] >= 0, q = [ab(p[0]), p[1], p[2]]; return near(Object.entries(SEG).map(([b, [a, c, r]]) => [/L$/.test(b) && !L ? b.slice(0, -1) + 'R' : b, con(a, c, r, r)(...q)]), .12, 1.35); };
const handW = p => { const s = p[0] >= 0 ? 'L' : 'R', q = inB('wrL')(ab(p[0]), p[1], p[2]).map(v => v / HS), R = [['wr' + s, con([0, 0, 0], [0, -.3, 0], .17, .17)(...q)]]; FING.forEach(([x, y, z, L], i) => { const t = [0, .46, .77, 1]; for (let j = 0; j < 3; j++) R.push(['f' + s + i + j, con([x, y - L * t[j] - .02, z], [x, y - L * t[j + 1], z], .06, .055)(...q)]); }); for (let j = 0; j < 3; j++) R.push(['t' + s + j, con(TH[j], TH[j + 1], .08, .06)(...q) + (j ? 0 : .03)]); return near(R, .028, 1.4); };
const hairW = p => { const x = p[0], y = p[1] - CH, z = p[2], back = ss(.05, -.25, z); const a = ss(.5, .1, y) * back, b = ss(.0, -.5, y) * back, c = ss(-.65, -1.1, y) * back, f = (1 - back) * ss(.7, .2, y) * .7; return [['head', (1 - a) * (1 - f)], [x > 0 ? 'hairL' : 'hairR', f * (1 - a)], ['hc0', a * (1 - b)], ['hc1', a * b * (1 - c)], ['hc2', a * b * c]].filter(w => w[1] > .01).slice(0, 4).map((w, _, l) => [w[0], w[1] / l.reduce((s, q) => s + q[1], 0)]); };

// ---------- final proportions and packing ----------
const LEG = 1.085, UP = 5.0 * (LEG - 1), HK = .99, HC = [0, 8.45, -.05], warp = p => [p[0], p[1] < 5 ? p[1] * LEG : p[1] + UP, p[2]], warpHead = p => warp(p.map((v, i) => HC[i] + (v - HC[i]) * HK));
const parts = [], chunks = []; let off = 0; const put = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4, o = off; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; return o; }, bones = Object.keys(SK);
const add = (group, list, W, wp = warp) => { const P = [], N = [], X = [], Y = [], M = [], I = [], paints = [];
  for (const sk of list) { const map = new Map(), wc = new Map(); for (const [a, b, c, m] of sk.T) { let pi = paints.indexOf(m); if (pi < 0) pi = paints.push(m) - 1; const q = [a, b, c].map(i => { const k = i * 64 + pi; if (map.has(k)) return map.get(k); const p0 = sk.P[i], p = wp(p0); if (!wc.has(i)) wc.set(i, W(p0)); const w = wc.get(i), n = P.length / 3; for (let j = 0; j < 3; j++) { P.push(Math.round(p[j] * 3000)); N.push(Math.round(mx(-1, mn(1, sk.N[i][j])) * 32767)); } const v = w.map(e => Math.round(e[1] * 255)); v[0] += 255 - v.reduce((s, e) => s + e, 0); for (let j = 0; j < 4; j++) { X.push(w[j] ? bones.indexOf(w[j][0]) : 0); Y.push(v[j] ?? 0); } M.push(pi); map.set(k, n); return n; }); if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) I.push(...q); } }
  parts.push({ group, nv: M.length, ni: I.length, paints, P: put(new Int16Array(P)), N: put(new Int16Array(N)), X: put(new Uint8Array(X)), Y: put(new Uint8Array(Y)), M: put(new Uint8Array(M)), I: put(new Uint32Array(I)) }); console.log(group, M.length, 'v', I.length / 3, 't', paints.join(' ')); };
add('civN', [shoes(), trousers(), ...top()], bodyW); { const h = hand(); add('handN', [h, h.mirror()], handW); } add('headN', [head()], () => [['head', 1]], warpHead); add('hairN', [hair()], hairW, warpHead);
const BN = Object.fromEntries(bones.map(b => { const [pr, x, y, z, r] = SK[b], p = (/^(head|hair|hc)/.test(b) ? warpHead : warp)([x, y, z]); return [b, [pr, ...p.map(v => +v.toFixed(4)), ...(r ? [r] : [])]]; }));
const hd = Buffer.from(JSON.stringify({ bones: BN, parts })), pad = Buffer.alloc((4 - hd.length % 4) % 4, 32), len = Buffer.alloc(4); len.writeUInt32LE(hd.length + pad.length); const all = gzipSync(Buffer.concat([len, hd, pad, ...chunks]), { level: 9 }); writeFileSync(new URL('../assets/models/nagisa.bin.gz', import.meta.url), all); console.log((all.length / 1e6).toFixed(2), 'MB');
