// After the lock, still the same take: the camera comes down from above the head, round to the cockpit as the seat turns, and back as the eyes light.
import { G, clamp, lerp, smooth, ease, v3 } from './engine.js';
import { SEAT } from './vyber_e.js';
import { HEAD_K, J } from './vyber_body.js';
import { A } from './audio.js';

// everything is measured in head units from the neck; a head unit is as large as it is in the game
const S = HEAD_K, O = v3(0, J.neck + .02, 0), seg = (t, a, b, f = smooth) => f(clamp((t - a) / (b - a)));
const C = { lock: 0, crest: .67, clack: .94, seat: 1.75, level: 2.95, eyes: 3.8, end: 4.9, cut: 7.0 };
// the camera: time, position, target, lens. The first stop is wherever the flight has left it
const KEY = [[.95, [2.0, 2.3, 3.7], [0, 1.75, .3], 46], [1.75, [1.35, 1.6, 3.0], [0, 1.15, .4], 38], [2.45, [.55, 1.32, 2.2], [0, 1.04, .62], 31], [3.15, [.16, 1.08, 2.0], [0, 1.02, .62], 28], [3.8, [.12, .5, 2.95], [0, .68, .4], 35], [4.7, [-.05, .3, 3.25], [0, .74, .4], 37], [5.9, [-1.1, -.35, 5.4], [0, .5, .1], 43], [7.0, [-1.7, -.95, 6.9], [0, .32, 0], 46]];

export async function dockFilm(X, V, light) {
  const { k, cam, fx, e } = X; V.reset(); V.root.visible = true; V.root.position.set(0, .02, 0); V.rig.idle = 0; V.rig.set({ ...V.rig.target }); V.rig.hold = true; const jet = V.jet, neck = V.b.neck, rest = neck.userData.rest.y, l0 = G.uLight.value.clone(), up0 = (cam.up ?? v3(0, 1, 0)).clone(), sh0 = e.shadowSize, sf0 = e.shadowFocus.clone(); V.eyes(0);
  const H = (...p) => V.head.root.localToWorld(v3(...p)), rel = p => p.clone().sub(O).divideScalar(S).toArray(), K = [[0, rel(cam.p), rel(cam.l), cam.fov], ...KEY], flat = K.map(q => [...q[1], ...q[2], q[3]]);
  // the look target of the flight lies far below: bring it up to the head, on the same line of sight
  { const p = v3(...K[0][1]), d = v3(...K[0][2]).sub(p).normalize(), r = p.distanceTo(v3(0, 1.3, .4)); d.multiplyScalar(r).add(p).toArray(flat[0], 3); }
  const shot = t => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], q = clamp((t - K[i][0]) / h), m = (n, c) => n <= 0 || n >= K.length - 1 ? 0 : (flat[n + 1][c] - flat[n - 1][c]) / (K[n + 1][0] - K[n - 1][0]), a = q * q, b = a * q; return flat[0].map((_, c) => (2 * b - 3 * a + 1) * flat[i][c] + (b - 2 * a + q) * h * m(i, c) + (3 * a - 2 * b) * flat[i + 1][c] + (b - a) * h * m(i + 1, c)); };
  let t = 0;
  const pose = () => {
    jet.root.position.copy(SEAT.p); jet.root.rotation.order = 'YXZ'; jet.root.rotation.set(SEAT.rx, 0, 0); jet.crest(seg(t, C.crest, C.clack, ease.in2)); jet.engines(seg(t, C.crest, C.clack)); jet.seat(seg(t, C.seat, C.level, ease.io)); jet.burn(clamp(1 - t * 5)); const on = t - C.eyes; V.eyes(on < 0 ? 0 : on < .09 ? .8 : on < .17 ? .1 : on < .55 ? lerp(1.9, 1.05, (on - .17) / .38) : 1.05);
    const hit = (c, a) => t > c ? Math.exp(-(t - c) * 9) * Math.sin((t - c) * 30) * a : 0; neck.rotation.set(lerp(.14, -.05, seg(t, C.eyes + .25, C.eyes + .95, ease.back)) + hit(C.lock, .13) + hit(C.clack, .012), 0, 0); neck.position.y = rest - Math.abs(hit(C.lock, .16)) * HEAD_K; V.root.updateMatrixWorld(true);
    const c = shot(t), w = smooth(t / .9); cam.job++; cam.follow = null; cam.roll = 0; cam.p.set(c[0], c[1], c[2]).multiplyScalar(S).add(O); cam.l.set(c[3], c[4], c[5]).multiplyScalar(S).add(O); cam.fov = c[6]; cam.up = v3(0, 1, 0).lerp(up0, 1 - w).normalize(); G.uLight.value.copy(l0).lerp(light, smooth(t / 1.2)).normalize(); e.shadowSize = lerp(sh0, 3.2, w); e.shadowFocus.copy(sf0).lerp(v3(0, J.neck + .6, 0), w);
  };
  const F = S / 4, steam = sz => { for (const [x, y, z] of [[-.4, 1.35, .45], [.4, 1.35, .45], [-.36, 1.1, .62], [.36, 1.1, .62], [-.3, 1.45, .1], [.3, 1.45, .1]]) fx.dust(H(x, y, z), 1, sz * F, '#f4fbff', .6, 2.6 * F); };
  const CUES = [
    [0, () => { A.sfx('dock', 1.4); A.sfx('boom_s', .9); A.sfx('clang', .9); e.addShake(1.3); X.flash('#fff6d0', .45, .22); steam(1.05); for (const x of [-1, 1]) { fx.sparks(H(.3 * x, 1.3, .5), 18, '#ffe08a', 20 * F, .6, 1.1 * F); fx.sparks(H(.68 * x, .98, .27), 12, '#ffe08a', 14 * F, .5, .8 * F); } fx.ring(H(0, 1.25, .5), 9 * F, '#fff0b0', .4, { flat: false }); }],
    [C.crest, () => { A.sfx('servo', .9, 1.5); A.sfx('swing', .7, 1.3); }], [C.clack, () => { A.sfx('clunk', 1.2); e.addShake(.35); fx.glint(H(0, 2.04, .05), 5 * F, '#fff', .55); }], [C.seat, () => A.sfx('servo', .8, .9)], [C.level, () => { A.sfx('clunk', .6, 1.6); A.sfx('ok', .5); }],
    [C.eyes, () => { A.sfx('eyes', 1.1); X.flash('#fff2a0', .5, .35); for (const x of [-1, 1]) fx.glint(H(x * .3, .56, .75), 5.5 * F, '#fff6b0', .7); }], [C.eyes + .3, () => A.sfx('power', .8)], [C.end, () => { A.sfx('boom_s', .7); e.addShake(.4); }],
  ];
  pose(); await k.until(() => t >= C.cut || X.skipping, (_, __, dt) => { const a = t; t += dt; pose(); for (const [c, f] of CUES) if (a <= c && t > c) f(); });
  V.rig.hold = false; X.sl.set(0); cam.up = null; neck.position.y = rest; neck.rotation.set(0, 0, 0); G.uLight.value.copy(light); e.shadowSize = 14; e.shadowFocus.set(0, 5, 0); V.reset();
}
