// VYBER 5, its command jet "Hawk Vyber" and the pilot figure.
import { THREE } from './engine.js';
import { Loft, loft, panel, plate, cyl, ball, box, torus, horn, Kit, paint } from './geo.js';
import { Rig, POSE } from './rig.js';

export const PAL = {
  navy: paint('#2a3fae', '#141a5e', .8), white: paint('#e9edf2', '#8f9fc4', .35), red: paint('#e5281e', '#8c0f22', .7), yellow: paint('#ffc61a', '#c4741a', .5),
  dark: paint('#33354f', '#14142a', .9), silver: paint('#cfd8e4', '#7484ac', .8), black: paint('#1c1b2c', '#0b0a16', .6), eye: paint('#5c5236', '#2e2a22', 0, 1, 1.1), chest: paint('#f03222', '#96101e', .9, 2, 1), glass: paint('#59d3f0', '#1f6fb0', .9), glow: paint('#8fe9ff', '#3f8fd0', 0, 3, 1), skin: paint('#f6c39a', '#c9805f', 0), orange: paint('#f58a1e', '#a8461a', .4), fire: paint('#ffb050', '#e06020', 0, 4, 1),
};
const P = PAL, PI = Math.PI;

export function fist(k, bone, sx, mat = P.red, mat2 = P.red) {
  const m = { mirror: sx < 0 };
  k.add(bone, loft([[-.62, .3, .3, 3], [-.45, .42, .4, 3.4], [-.18, .4, .36, 3], [0, .3, .28, 2.4]]), mat, m);
  for (let i = 0; i < 4; i++) k.add(bone, box(.27, .3, .2, .05), mat2, { p: [-.1 + 0, -.6 + (i === 0 || i === 3 ? .025 : 0), .3 - i * .2], r: [0, 0, 0], s: [1.9, 1, .92], ...m });
  for (let i = 0; i < 4; i++) k.add(bone, box(.22, .26, .185, .05), mat2, { p: [-.36, -.42, .3 - i * .2], ...m });
  k.add(bone, loft([[-.24, .1, .1], [0, .13, .12], [.22, .11, .1]]), mat2, { p: [-.33, -.3, .4], r: [.2, .3, 1.2], ...m });
}
export function forearmParts(k, bone, sx) {
  const m = { mirror: sx < 0 };
  k.add(bone, ball(.4), P.dark);
  const L = new Loft([[-1.75, .5, .5], [-1.62, .62, .62, 2, 0, 0, 1], [-1.4, .66, .66], [-.9, .6, .6], [-.4, .47, .47], [-.15, .4, .4]]);
  k.add(bone, L, P.navy, m);
  k.add(bone, loft([[-1.72, .57, .57], [-1.7, .72, .72, 2, 0, 0, 1], [-1.48, .74, .74, 2, 0, 0, 1], [-1.44, .6, .6]]), P.red, m);
  k.add(bone, loft([[-.42, .47, .47], [-.4, .55, .55, 2, 0, 0, 1], [-.26, .52, .52, 2, 0, 0, 1], [-.24, .4, .4]]), P.white, m);
  // outrigger fins
  k.add(bone, plate([[0, -.35], [.42, .28], [.36, -.62], [0, -1.02]], .1, .03), P.yellow, { p: [.52, -.38, 0], ...m });
}
export function legParts(k, sx) {
  const S = sx > 0 ? 'L' : 'R', m = { mirror: sx < 0 };
  k.add('hip' + S, ball(.52), P.dark, m);
  k.add('hip' + S, loft([[-2.05, .44, .46], [-1.5, .54, .58], [-.8, .62, .66], [-.1, .56, .6], [.12, .4, .42]]), P.white, m);
  k.add('kn' + S, ball(.46), P.dark, m);
  const shin = new Loft([[-2.05, .78, .92, 2.3, 0, .02], [-1.75, .76, .86, 2.2, 0, 0, 0], [-1.2, .66, .72], [-.5, .6, .64], [0, .54, .56], [.22, .44, .46]]);
  k.add('kn' + S, shin, P.navy, m);
  k.add('kn' + S, loft([[-2.12, .8, .95, 2.3, 0, .02], [-2.1, .9, 1.06, 2.3, 0, .02, 1], [-1.72, .86, .98, 2.3, 0, .02, 1], [-1.68, .74, .82, 2.3]]), P.red, m);
  // knee guard + shin blade
  k.add('kn' + S, plate([[-.3, -.3], [0, -.62], [.3, -.3], [.36, .22], [0, .5], [-.36, .22]], .24, .06), P.yellow, { p: [0, .02, .58], r: [-.05, 0, 0], ...m });
  k.add('kn' + S, panel(shin, -.2, .2, x => -1.66 + Math.abs(x) * .6, x => -.75 - Math.abs(x) * .8, .07), P.white, m);
  k.add('kn' + S, plate([[0, 0], [.4, -.5], [.34, -1.25], [0, -1.35]], .09, .025), P.yellow, { p: [.6, -.35, -.1], ...m });
  k.add('an' + S, loft([[-.42, .7, 1.12, 2.6, 0, .34, 1], [-.28, .72, 1.14, 2.6, 0, .34], [-.05, .5, .74, 2.3, 0, .12], [.2, .42, .5, 2, 0, 0]]), P.red, m);
  k.add('an' + S, loft([[-.43, .74, .52, 2.6, 0, 1.06, 1], [-.2, .7, .5, 2.4, 0, 1.0], [.02, .48, .3, 2.2, 0, .84]]), P.navy, m);
}

export function buildVyber({ docked = true } = {}) {
  const k = new Kit();
  k.bone('hips', 'root', 0, 4.95, 0); k.bone('waist', 'hips', 0, .45, 0); k.bone('chest', 'waist', 0, .55, 0); k.bone('neck', 'chest', 0, 2.38, .02);
  for (const [S, x] of [['L', 1], ['R', -1]]) {
    k.bone('sh' + S, 'chest', x * 2.02, 1.72, 0); k.bone('el' + S, 'sh' + S, x * .1, -1.62, 0); k.bone('wr' + S, 'el' + S, 0, -1.68, 0); k.bones['wr' + S].scale.setScalar(1.22);
    k.bone('hip' + S, 'hips', x * .66, -.25, 0); k.bone('kn' + S, 'hip' + S, 0, -2.08, 0); k.bone('an' + S, 'kn' + S, 0, -2.2, 0);
    k.bone('wing' + S, 'chest', x * .5, 1.5, -.85);
  }
  // ---- hips
  const hip = new Loft([[-.72, .3, .42, 2.4], [-.45, .72, .62, 2.5], [.0, 1.0, .74, 2.6], [.35, .9, .68, 2.4], [.5, .74, .58]]); k.add('hips', hip, P.red);
  k.add('hips', loft([[.2, .92, .7, 2.4], [.22, 1.03, .8, 2.4, 0, 0, 1], [.46, 1.0, .77, 2.4, 0, 0, 1], [.48, .8, .6, 2.4]]), P.yellow);
  k.add('hips', plate([[-.36, .2], [-.2, .34], [.2, .34], [.36, .2], [0, -.36]], .2, .05), P.yellow, { p: [0, .3, .82] });
  k.add('hips', plate([[-.2, .13], [-.12, .2], [.12, .2], [.2, .13], [0, -.2]], .1, .03), P.red, { p: [0, .3, .93] });
  k.add('hips', panel(hip, -.42, .42, x => -.62 + Math.abs(x) * .75, .16, .04), P.white);
  // ---- waist (ribbed)
  for (let i = 0; i < 3; i++) k.add('waist', loft([[0, .72 + i * .05, .56 + i * .03, 2.3], [.03, .8 + i * .05, .62 + i * .03, 2.3, 0, 0, 1], [.2, .82 + i * .06, .64 + i * .03, 2.3, 0, 0, 1], [.23, .74 + i * .05, .56, 2.3]]), i === 1 ? P.silver : P.white, { p: [0, i * .22 - .05, 0] });
  // ---- chest
  const ch = new Loft([[-.12, .92, .66, 2.4], [.25, 1.12, .8, 2.5], [.9, 1.52, 1.02, 2.7, 0, .05], [1.5, 1.74, 1.1, 2.8, 0, .06], [1.98, 1.66, .98, 2.8, 0, .02], [2.28, 1.15, .74, 2.5], [2.42, .62, .5, 2.2]], { seg: 44 });
  k.add('chest', ch, P.navy);
  // the V: two heat-ray plates
  for (const sx of [1, -1]) {
    const hi = x => 1.98 - (1 - Math.min(1, x / 1.5)) * .5 - .0 * x, lo = x => .42 + Math.max(0, x - .06) * .78;
    k.add('chest', panel(ch, .035, 1.5, x => lo(x) - .1, x => hi(x) + .1, .1, { nx: 18 }), P.yellow, { mirror: sx < 0 });
    k.add('chest', panel(ch, .11, 1.42, x => lo(x) + .03, x => hi(x) - .01, .2, { nx: 18 }), P.chest, { mirror: sx < 0 });
    k.add('chest', panel(ch, .2, .82, x => .3 + (x - .1) * .62, x => .37 + (x - .1) * .66, .05, { nx: 8, ny: 2 }), P.dark, { mirror: sx < 0 });
  }
  k.add('chest', plate([[-.3, .16], [-.16, .3], [.16, .3], [.3, .16], [0, -.34]], .16, .04), P.yellow, { p: [0, 1.86, 1.12], r: [-.2, 0, 0] });
  k.add('chest', loft([[2.2, .72, .58, 2.2], [2.24, .82, .7, 2.2, 0, 0, 1], [2.5, .66, .56, 2.2, 0, 0, 1], [2.52, .5, .42]]), P.red);
  // back pack
  k.add('chest', box(1.5, 1.5, .5, .12), P.dark, { p: [0, 1.25, -1.1] });
  for (const x of [1, -1]) { k.add('chest', cyl(.3, .22, .75), P.silver, { p: [.42 * x, .3, -1.25], r: [.2, 0, 0] }); k.add('chest', cyl(.2, .2, .1), P.fire, { p: [.42 * x, .27, -1.255], r: [.2, 0, 0] }); }
  // ---- head
  k.add('neck', cyl(.34, .36, .5), P.dark, { p: [0, -.15, 0] });
  const hd = new Loft([[.02, .34, .4, 2.3, 0, .06], [.25, .54, .56, 2.4, 0, .04], [.62, .66, .69, 2.3], [1.0, .66, .7, 2.2], [1.24, .55, .6, 2.1], [1.34, .44, .5, 2]], { seg: 36 }); k.add('neck', hd, P.navy, {});
  const face = new Loft([[-.1, .1, .16, 2, 0, .5], [.02, .27, .3, 2.2, 0, .42], [.2, .42, .42, 2.2, 0, .33], [.5, .52, .5, 2.2, 0, .26], [.86, .52, .52, 2.2, 0, .22], [.98, .46, .48, 2.2, 0, .2]], { seg: 32 }); k.add('neck', face, P.silver);
  // stern brow
  for (const sx of [1, -1]) {
    const mi = { mirror: sx < 0 };
    k.add('neck', panel(face, .03, .47, x => .52 + x * .16, x => .84 - x * .02, .03, { nx: 10 }), P.black, mi);
    k.add('neck', panel(face, .075, .445, x => .565 + x * .2, x => .60 + Math.min(x - .06, .2) * .62 + x * .16, .07, { nx: 10, ny: 4 }), P.eye, mi);
    k.add('neck', plate([[0, .0], [.56, .24], [.62, .42], [.3, .36], [0, .22]], .2, .04), P.navy, { p: [.0, .72, .72], r: [0, .42, 0], ...mi });
    k.add('neck', plate([[.0, -.42], [.18, -.3], [.24, .3], [.1, .5], [-.06, .42]], .42, .06), P.white, { p: [.55, .42, .34], r: [0, -.15 + PI / 2, .06], s: [1.1, 1, .5], ...mi });
    k.add('neck', cyl(.3, .26, .2), P.yellow, { p: [.62, .66, -.02], r: [0, 0, -PI / 2], ...mi }); k.add('neck', cyl(.17, .12, .28), P.red, { p: [.64, .66, -.02], r: [0, 0, -PI / 2], ...mi });
    k.add('neck', panel(face, .1, .19, .05, .3, .025, { nx: 3 }), P.black, mi); k.add('neck', panel(face, .25, .32, .1, .3, .025, { nx: 3 }), P.black, mi);
  }
  k.add('neck', panel(face, -.045, .045, .03, .3, .025, { nx: 3 }), P.black);
  k.add('neck', plate([[-.09, 0], [.09, 0], [.035, .34], [-.035, .34]], .14, .03), P.silver, { p: [0, .36, .78], r: [-.18, 0, 0] });
  k.add('neck', plate([[-.2, .0], [.2, .0], [.12, -.16], [-.12, -.16]], .22, .04), P.red, { p: [0, .02, .68] });
  // cockpit cradle on the crown
  k.add('neck', loft([[1.2, .5, .56], [1.22, .6, .66, 2, 0, 0, 1], [1.38, .52, .58, 2, 0, 0, 1], [1.4, .4, .46]]), P.red);
  k.add('neck', cyl(.41, .41, .05), P.black, { p: [0, 1.33, 0] });
  k.add('neck', cyl(.2, .2, .06), P.glow, { p: [0, 1.34, 0] });
  // ---- arms
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const m = { mirror: sx < 0 };
    k.add('sh' + S, loft([[-.62, .52, .62, 2.2, .1], [-.55, .74, .82, 2.3, .12, 0, 1], [-.05, .88, .92, 2.3, .14], [.42, .78, .8, 2.2, .06], [.72, .36, .38, 2, -.02], [.78, .02, .02, 2, -.04]]), P.red, m);
    k.add('sh' + S, loft([[-.6, .8, .88, 2.3, .13], [-.58, .86, .95, 2.3, .13, 0, 1], [-.4, .9, .97, 2.3, .14, 0, 1], [-.38, .8, .9, 2.3, .14]]), P.yellow, m);
    k.add('sh' + S, horn([[.55, .28, 0], [.98, .5, 0], [1.22, .98, 0]], .26, .01), P.yellow, m);
    k.add('sh' + S, loft([[-1.6, .4, .4], [-1.2, .47, .48], [-.7, .46, .48], [-.2, .4, .4]]), P.white, { p: [sx * .1, 0, 0] });
    forearmParts(k, 'el' + S, sx); fist(k, 'wr' + S, sx, P.white, P.red);
    legParts(k, sx);
    // folding wings
    k.add('wing' + S, plate([[0, .25], [1.5, 1.7], [4.6, 3.1], [3.7, 1.6], [3.75, .7], [2.5, .55], [2.2, -.35], [1.2, -.2], [.6, -.8], [0, -.5]], .12, .03), P.red, m);
    k.add('wing' + S, plate([[0, .25], [1.5, 1.7], [4.6, 3.1], [1.6, 1.28], [.1, -.05]], .2, .04), P.yellow, m);
  }
  k.bake();
  const rig = new Rig(k); rig.set(POSE.stand);
  const V = { kit: k, rig, root: k.root, b: k.bones };
  V.wings = a => { for (const [S, x] of [['L', 1], ['R', -1]]) { const w = k.bones['wing' + S]; w.visible = a > .01; w.scale.set(.15 + .85 * a, .3 + .7 * a, 1); w.rotation.set(0, x * .35 * (1 - a) + x * .22, x * (1 - a) * -1.1); } }; V.wings(0);
  V.eyes = a => k.emis(a); V.chestGlow = a => k.emis(undefined, a); V.jets = a => k.emis(undefined, undefined, undefined, a);
  k.emis(1, 0, 1, 0);
  if (docked) { V.jet = buildJet(); V.jet.dock(1); V.jet.root.scale.setScalar(.92); V.jet.root.position.set(0, 1.42, .12); V.jet.root.rotation.x = .16; k.bones.neck.add(V.jet.root); }
  return V;
}

// ---------- HAWK VYBER: nose +Z. wings fold up into the robot's crest ----------
export function buildJet() {
  const k = new Kit(); k.bone('body', 'root', 0, 0, 0); for (const [S, x] of [['L', 1], ['R', -1]]) k.bone('w' + S, 'body', x * .2, .02, -.05);
  const f = { r: [PI / 2, 0, 0] };
  const fu = new Loft([[-.82, .16, .13, 2.2], [-.7, .24, .2, 2.4], [-.2, .3, .24, 2.4, 0, .0], [.3, .25, .2, 2.3, 0, .02], [.7, .15, .12, 2.2, 0, .05], [1.0, .05, .04, 2, 0, .07], [1.08, .004, .004, 2, 0, .075]]);
  k.add('body', fu, P.red, f);
  k.add('body', loft([[.62, .185, .15, 2.2, 0, .05], [.66, .18, .145, 2.2, 0, .05], [.9, .1, .085, 2, 0, .065], [1.12, .004, .004, 2, 0, .075]]), P.white, f);
  k.add('body', loft([[-.14, .1, .06, 2, 0, -.2], [.0, .165, .16, 2, 0, -.2], [.25, .15, .15, 2, 0, -.17], [.5, .08, .06, 2, 0, -.12], [.56, .01, .01, 2, 0, -.1]]), P.glass, f);
  k.add('body', loft([[-.2, .12, .1, 2.2, 0, -.19], [-.05, .185, .17, 2.2, 0, -.19, 0], [-.02, .18, .165, 2.2, 0, -.19]]), P.white, f);
  k.add('body', plate([[-.05, 0], [.05, 0], [.05, .1], [-.05, .1]], .5, .02), P.yellow, { p: [0, .24, -.4] });
  for (const [S, x] of [['L', 1], ['R', -1]]) {
    const m = { mirror: x < 0 };
    // main wing in XZ plane; when folded this is a horn of the V crest
    k.add('w' + S, plate([[0, .5], [.35, .28], [1.72, -.62], [1.82, -.86], [1.0, -.5], [.35, -.52], [0, -.5]], .085, .025), P.yellow, { r: [PI / 2, 0, 0], ...m });
    k.add('w' + S, plate([[.1, .28], [.35, .1], [1.1, -.42], [.42, -.36], [.1, -.36]], .12, .02), P.red, { r: [PI / 2, 0, 0], ...m });
    k.add('body', loft([[-.95, .1, .1], [-.93, .13, .13, 2, 0, 0, 1], [-.55, .14, .14], [-.2, .1, .1], [-.1, .02, .02]]), P.navy, { p: [.27 * x, 0, 0], ...f });
    k.add('body', cyl(.09, .09, .04, 16), P.fire, { p: [.27 * x, 0, -.94], ...f });
    k.add('body', plate([[0, 0], [.42, 0], [.02, .5], [-.16, .52]], .05, .015), P.navy, { p: [.27 * x, .08, -.5], r: [0, PI / 2, 0], s: [1, 1, 1] });
  }
  k.bake(); k.emis(0, 0, 0, 1);
  const J = { kit: k, root: k.root, b: k.bones };
  J.dock = a => { for (const [S, x] of [['L', 1], ['R', -1]]) { const w = k.bones['w' + S]; w.rotation.order = 'ZYX'; w.rotation.set(a * PI * .46, 0, x * a * .5); w.scale.setScalar(1 + a * .18); } };
  J.glass = (r, g, b) => 0; J.dock(0); return J;
}

// ---------- the pilot, full figure (seen in motion) ----------
export function buildPilot() {
  const k = new Kit(), W = P.white, R = P.red, B = P.navy, Y = P.yellow;
  k.bone('hips', 'root', 0, 4.9, 0); k.bone('waist', 'hips', 0, .3, 0); k.bone('chest', 'waist', 0, .55, 0); k.bone('neck', 'chest', 0, 1.75, 0);
  for (const [S, x] of [['L', 1], ['R', -1]]) { k.bone('sh' + S, 'chest', x * 1.02, 1.3, 0); k.bone('el' + S, 'sh' + S, x * .02, -1.4, 0); k.bone('wr' + S, 'el' + S, 0, -1.3, 0); k.bone('hip' + S, 'hips', x * .45, -.2, 0); k.bone('kn' + S, 'hip' + S, 0, -2.05, 0); k.bone('an' + S, 'kn' + S, 0, -2.1, 0); }
  k.add('hips', loft([[-.6, .3, .36, 2.3], [-.3, .66, .5, 2.3], [.1, .72, .5, 2.3], [.4, .6, .42]]), R);
  k.add('hips', loft([[.14, .7, .5, 2.3], [.16, .75, .54, 2.3, 0, 0, 1], [.36, .69, .5, 2.3, 0, 0, 1], [.38, .6, .4]]), Y); k.add('hips', box(.36, .26, .1, .03), W, { p: [0, .26, .54] });
  k.add('waist', loft([[-.05, .58, .42], [.3, .6, .43], [.65, .72, .48]]), R);
  const ch = new Loft([[-.1, .66, .46], [.5, .92, .6, 2.4], [1.1, 1.06, .62, 2.5], [1.5, .8, .5, 2.2], [1.75, .36, .34]]); k.add('chest', ch, R);
  for (const m of [false, true]) k.add('chest', panel(ch, .02, .95, x => .35 + x * .7, x => .75 + x * .62, .035), W, { mirror: m });
  k.add('chest', loft([[1.5, .5, .44], [1.55, .56, .48, 2, 0, 0, 1], [1.82, .44, .4, 2, 0, 0, 1], [1.84, .3, .3]]), Y);
  // helmet
  const h = new Loft([[.0, .4, .42], [.2, .58, .62], [.65, .74, .8], [1.1, .7, .78], [1.42, .46, .52], [1.56, .02, .02]], { seg: 32 }); k.add('neck', h, R);
  const fc = new Loft([[.02, .16, .2, 2, 0, .34], [.18, .4, .4, 2.1, 0, .3], [.55, .55, .52, 2.1, 0, .3], [.95, .5, .5, 2.1, 0, .3]]); k.add('neck', fc, P.skin);
  k.add('neck', panel(h, -.5, .5, x => .92 - Math.abs(x) * .1, x => 1.12 - Math.abs(x) * .1, .06), W);
  k.add('neck', panel(fc, -.5, .5, .5, .93, .09, { nx: 16 }), P.glass);
  k.add('neck', plate([[-.1, -.1], [.1, -.1], [.03, .62], [-.03, .62]], .16, .03), Y, { p: [0, 1.18, .72], r: [-.35, 0, 0] });
  for (const x of [1, -1]) { k.add('neck', cyl(.24, .2, .14), Y, { p: [.7 * x, .6, 0], r: [0, 0, -x * PI / 2] }); k.add('neck', plate([[0, 0], [.7, .5], [.2, .34]], .06, .015), W, { p: [.72, .62, -.05], r: [0, .9, .3], mirror: x < 0 }); }
  k.add('neck', cyl(.28, .3, .3), W, { p: [0, -.1, 0] });
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const m = { mirror: sx < 0 };
    k.add('sh' + S, loft([[-.35, .4, .42], [0, .46, .46, 2, .02], [.3, .3, .3]]), W, m); k.add('sh' + S, loft([[-1.45, .24, .25], [-.8, .31, .32], [-.1, .34, .34]]), R, m);
    k.add('el' + S, loft([[-1.3, .34, .34], [-1.28, .4, .4, 2, 0, 0, 1], [-.6, .34, .34], [-.52, .32, .32, 2, 0, 0, 1], [-.5, .25, .26], [.1, .26, .26]]), W, m);
    k.add('wr' + S, loft([[-.5, .2, .26, 2.6], [-.25, .27, .3, 2.6], [0, .2, .22]]), W, m);
    k.add('hip' + S, loft([[-2.1, .32, .34], [-1.1, .43, .46], [-.1, .46, .5], [.15, .3, .3]]), R, m);
    k.add('kn' + S, loft([[-2.1, .3, .34], [-1.3, .4, .42], [-.55, .42, .44], [-.42, .46, .48, 2, 0, 0, 1], [-.4, .33, .35], [.15, .3, .32]]), W, m); k.add('kn' + S, loft([[-.5, .43, .45], [-.48, .5, .52, 2, 0, 0, 1], [-.32, .5, .52, 2, 0, 0, 1], [-.3, .34, .36]]), Y, m);
    k.add('an' + S, loft([[-.35, .32, .62, 2.5, 0, .22, 1], [-.15, .33, .62, 2.5, 0, .2], [.1, .27, .32]]), W, m);
  }
  // scarf, two ribbons driven procedurally
  k.bone('scarf', 'chest', 0, 1.62, -.38);
  k.bake(); const rig = new Rig(k); return { kit: k, rig, root: k.root, b: k.bones };
}
