// The docking, exactly as approved in docktest.html: the Hawk loops over the giant, dives nose first into the open head, the seat turns, the eyes light.
// Filmed large (one head unit = 4) so that the ink lines keep their weight.
import { THREE, G, clamp, lerp, smooth, ease, v3 } from './engine.js';
import { waterMat } from './world.js';
import { SEAT, SHAFT } from './vyber_e.js';
import { HEAD_K, J } from './vyber_body.js';
import { burners } from './cast.js';
import { A } from './audio.js';

const S = 4, seg = (t, a, b, f = smooth) => f(clamp((t - a) / (b - a)));
const C = { over: 1.3, near: 2.75, lock: 3.08, crest: 3.75, clack: 4.02, seat: 4.7, level: 5.95, eyes: 6.7, end: 7.75, cut: 9.9 };
const X0 = SEAT.p.z, path = new THREE.CatmullRomCurve3([v3(4.6, .6, -11), v3(3.4, 4.6, -7.5), v3(1.1, 8.8, -3.6), v3(.1, 9.9, -1.3), v3(0, 9.0, X0 - .1), v3(0, 7.4, X0), v3(0, 4.5, X0), v3(0, SEAT.p.y, X0)], false, 'centripetal'); path.arcLengthDivisions = 600; const LEN = path.getLength();
const KEY = [[0, LEN], [.8, 13.2], [C.over, 9.9], [1.65, 8.3], [2.2, 5.9], [C.near, 2.7], [C.lock, 0]];
function togo(t) { if (t >= C.lock) return 0; const n = KEY.length, m = i => (KEY[i + 1][1] - KEY[i][1]) / (KEY[i + 1][0] - KEY[i][0]), sl = i => i === 0 ? m(0) : i === n - 1 ? m(n - 2) : 2 * m(i - 1) * m(i) / (m(i - 1) + m(i)); let i = 0; while (t > KEY[i + 1][0]) i++; const h = KEY[i + 1][0] - KEY[i][0], q = (t - KEY[i][0]) / h, a = q * q; return KEY[i][1] * (2 * a * q - 3 * a + 1) + sl(i) * h * (a * q - 2 * a + q) + KEY[i + 1][1] * (3 * a - 2 * a * q) + sl(i + 1) * h * (a * q - a); }
// shots, in head units measured from the neck: from, to, position a/b, target a/b, lens a/b, speed lines, own camera
const SH = [
  [0, 1.42, [-1.5, -.5, 5.6], [-1.3, -.7, 5.8], [.9, 2.0, -3], [0, 4.0, 0], 58, 62, [.1, 0]],
  [1.42, 2.28, null, null, null, null, 50, 58, [.4, 0], (k, p) => [v3(lerp(.7, .25, k), p.y + lerp(3.3, 2.7, k), p.z + lerp(1.9, 1.25, k)), v3(0, 1, lerp(.2, .35, k)), v3(0, 0, -1)]],
  [2.28, 2.74, [.95, .95, 2.7], [.8, .95, 2.5], [0, 4.4, .5], [0, 3.3, .5], 66, 62, [.4, 0]],
  [2.74, 3.55, [2.0, 2.2, 4.1], [1.75, 2.0, 3.7], [0, 2.05, .3], [0, 1.6, .3], 46, 41, [.25, 1, 1.57]],
  [3.55, 4.5, [-.9, 1.7, 3.9], [-.6, 1.4, 3.6], [0, 1.2, .3], [0, 1.15, .3], 38, 38],
  [4.5, 6.55, [.62, 1.4, 2.05], [.2, 1.1, 1.9], [0, 1.04, .62], [0, 1.03, .62], 30, 26],
  [6.55, 7.6, [.2, .3, 3.3], [.12, .25, 2.95], [0, .62, .4], [0, .8, .4], 36, 36],
  [7.6, 99, [-2.1, -.4, 4.8], [-1.6, -.9, 6.6], [0, .85, 0], [0, .35, 0], 42, 46],
];
// lock: start at the moment the nose hits the socket (the player has flown the rest)
export async function dockFilm(X, V, lock = false) {
  const { k, cam, fx, e } = X; X.mood('day'); G.uFogNear.value = 200; G.uFogFar.value = 2000; const sea = X.filmSea ??= (() => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), waterMat('#2f86b8', '#8fd0e8', .02)); m.rotation.x = -Math.PI / 2; m.position.y = -48.4; g.add(m); return g; })();
  X.use(sea, X.dome('day', { vTop: 1.12, y: -230, rot: 3.1 })); V.reset(); V.root.visible = true; V.root.rotation.set(0, 0, 0); X.root.add(V.root); V.root.scale.setScalar(S / HEAD_K); V.root.position.set(0, -J.neck * S / HEAD_K, 0); V.rig.idle = 0; V.rig.set({ ...V.rig.target }); const jet = V.jet, neck = V.b.neck, rest = neck.userData.rest.y; e.shadowSize = 13; e.shadowFocus.set(0, 3, 0); V.eyes(0);
  const H = (...p) => V.head.root.localToWorld(v3(...p)), fl = burners(X, jet, jet.b.nac, [[.175, .035, -.43], [-.175, .035, -.43]], { len: 1, w: .08 }), beams = [[-.2, .32], [.2, .32], [-.2, .62], [.2, .62]].map(at => { const b = fx.beam(v3(), v3(0, 1, 0), .09, { col: '#2f8cff', core: '#c8f0ff', zig: .2 }); b.at = at; return b; });
  let t = lock ? C.lock - .004 : 0, beamA = 0;
  const pose = () => {
    const j = jet.root, u = clamp(1 - togo(t) / LEN), g = path.getTangentAt(Math.min(u, .9999)); j.position.copy(path.getPointAt(u)); const st = seg(t, C.over + .2, C.over + .6); j.rotation.order = 'YXZ'; j.rotation.set(lerp(Math.atan2(-g.y, Math.max(0, Math.hypot(g.x, g.z))), SEAT.rx, st), Math.atan2(g.x, Math.max(.05, g.z)) * (1 - st), Math.PI * 2 * seg(t, .15, 1.15) + (t < C.lock ? Math.sin(t * 40) * .012 * st : 0));
    jet.crest(seg(t, C.crest, C.clack, ease.in2)); jet.engines(seg(t, C.crest, C.clack)); jet.seat(seg(t, C.seat, C.level, ease.io)); const burn = t < C.lock ? lerp(1.0, 1.6, seg(t, C.over, 1.8)) : Math.max(0, 1 - (t - C.lock) * 5) * .8; jet.burn(clamp(burn * 1.4)); fl.set(burn);
    beamA = seg(t, .5, .8) * (1 - seg(t, C.near, C.lock)); V.head.lamps(t < C.lock ? .35 + .65 * beamA * (.6 + .4 * Math.sin(t * 16)) : 0); const on = t - C.eyes; V.eyes(on < 0 ? 0 : on < .09 ? .8 : on < .17 ? .1 : on < .55 ? lerp(1.9, 1.05, (on - .17) / .38) : 1.05);
    const hit = (c, a) => t > c ? Math.exp(-(t - c) * 9) * Math.sin((t - c) * 30) * a : 0; neck.rotation.set(lerp(.14, -.05, seg(t, C.eyes + .25, C.eyes + .95, ease.back)) + hit(C.lock, .13) + hit(C.clack, .012), 0, 0); neck.position.y = rest - Math.abs(hit(C.lock, .16)) * HEAD_K; V.root.updateMatrixWorld(true);
    const jy = t < 1.6 ? 9 : j.position.y - .75; beams.forEach(b => { const [x, z] = b.at; b.from.copy(H(x, SHAFT.floor + .03, z)); b.to.copy(H(x * .8, Math.max(jy, SHAFT.floor + .1), z)); b.a = beamA * .5; b.m.visible = beamA > .01; });
    const s = SH.find(s => t < s[1]), q = s[1] > 90 ? smooth((t - s[0]) / 2.3) : clamp((t - s[0]) / (s[1] - s[0])), m = (a, b) => v3(...a).lerp(v3(...b), q); let p, l, up = null; if (s[9]) [p, l, up] = s[9](q, j.position); else { p = m(s[2], s[3]); l = m(s[4], s[5]); } cam.job++; cam.follow = null; cam.roll = 0; cam.p.copy(p.multiplyScalar(S)); cam.l.copy(l.multiplyScalar(S)); cam.up = up; cam.fov = lerp(s[6], s[7], q); const ln = t < C.lock && s[8]; X.sl.set(ln ? ln[0] : 0, ln?.[1] ?? 0, '#ffffff', ln?.[2] ?? 0);
  };
  const steam = sz => { for (const [x, y, z] of [[-.4, 1.35, .45], [.4, 1.35, .45], [-.36, 1.1, .62], [.36, 1.1, .62], [-.3, 1.45, .1], [.3, 1.45, .1]]) fx.dust(H(x, y, z), 1, sz, '#f4fbff', .6, 2.6); };
  const CUES = [
    [.02, () => A.sfx('jet', .5, 1.1)], [.5, () => A.sfx('charge', .4, 1.3)], [C.over, () => A.sfx('swing', .7, .8)], [1.6, () => A.sfx('launch', .8, 1.2)], [2.3, () => A.sfx('whoosh', 1, .8)],
    [C.lock, () => { A.sfx('dock', 1.4); A.sfx('boom_s', .9); A.sfx('clang', .9); e.addShake(1.6); X.flash('#fff6d0', .85, .3); steam(1.05); for (const x of [-1, 1]) { fx.sparks(H(.3 * x, 1.3, .5), 18, '#ffe08a', 20, .6, 1.1); fx.sparks(H(.68 * x, .98, .27), 12, '#ffe08a', 14, .5, .8); } fx.ring(H(0, 1.25, .5), 9, '#fff0b0', .4, { flat: false }); }],
    [C.crest, () => { A.sfx('servo', .9, 1.5); A.sfx('swing', .7, 1.3); }], [C.clack, () => { A.sfx('clunk', 1.2); e.addShake(.35); fx.glint(H(0, 2.04, .05), 5, '#fff', .55); }], [C.seat, () => A.sfx('servo', .8, .9)], [C.level, () => { A.sfx('clunk', .6, 1.6); A.sfx('ok', .5); }],
    [C.eyes, () => { A.sfx('eyes', 1.1); X.flash('#fff2a0', .5, .35); for (const x of [-1, 1]) fx.glint(H(x * .3, .56, .75), 5.5, '#fff6b0', .7); }], [C.eyes + .3, () => A.sfx('power', .8)], [C.end, () => { A.sfx('boom_s', .7); e.addShake(.4); }],
  ];
  pose(); await k.until(() => t >= C.cut || X.skipping, (_, __, dt) => { const a = t; t += dt; pose(); for (const [c, f] of CUES) if (a < c && t >= c) f(); });
  fl.kill(); beams.forEach(b => b.end()); X.sl.set(0); cam.up = null; neck.position.y = rest; neck.rotation.set(0, 0, 0); e.shadowSize = 14; e.shadowFocus.set(0, 5, 0); V.reset();
}
