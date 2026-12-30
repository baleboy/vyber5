// Demon-Star Beast GILDORA (魔星獣ギルドラ) and the Zoldian saucers.
import { THREE } from './engine.js';
import { Loft, loft, panel, plate, cyl, ball, box, torus, horn, Kit, paint } from './geo.js';
import { Rig } from './rig.js';
const PI = Math.PI;
const E = {
  purple: paint('#7b3aa0', '#381a5c', .6), green: paint('#7fb23a', '#2f5a34', .5), bone: paint('#efe0b0', '#a5835a', .35), dark: paint('#2e2440', '#120b22', .8), blade: paint('#d3dbe8', '#6a789e', .9), orange: paint('#f08a24', '#963a1c', .5),
  eye: paint('#ff5a2a', '#c02010', 0, 1, 1.2), mouth: paint('#5a0c1c', '#2a0410', 0), teeth: paint('#f6efd8', '#b09a78', .2), core: paint('#ff2a3a', '#8a0a20', .9, 2, 1.3), maroon: paint('#a02848', '#4c1030', .6), glow: paint('#c9ff6a', '#6aa020', 0, 3, 1.2),
};
export function buildGildora() {
  const k = new Kit();
  k.bone('hips', 'root', 0, 4.35, 0); k.bone('waist', 'hips', 0, .4, 0); k.bone('chest', 'waist', 0, .4, .0); k.bone('neck', 'chest', 0, 3.25, .75); k.bone('jaw', 'chest', 0, .95, .85);
  k.bone('mask', 'chest', 0, 0, 0); k.bone('coreB', 'chest', 0, 2.05, 1.5);
  k.bone('shL', 'chest', 2.35, 2.5, .1); k.bone('elL', 'shL', .15, -1.75, 0); k.bone('wrL', 'elL', 0, -1.75, 0);
  k.bone('shR', 'chest', -2.35, 2.5, .1); k.bone('elR', 'shR', -.15, -1.75, 0); k.bone('wrR', 'elR', 0, -1.75, 0);
  for (const [S, x] of [['L', 1], ['R', -1]]) { k.bone('hip' + S, 'hips', x * .95, -.15, 0); k.bone('kn' + S, 'hip' + S, x * .1, -1.8, .1); k.bone('an' + S, 'kn' + S, 0, -1.95, 0); }
  k.bone('t0', 'hips', 0, -.1, -.8); let pr = 't0'; for (let i = 1; i < 7; i++) { k.bone('t' + i, pr, 0, 0, -.82); pr = 't' + i; }
  // hips / waist
  k.add('hips', loft([[-.8, .5, .6, 2.4], [-.4, 1.1, .85, 2.4], [.2, 1.2, .9, 2.4], [.55, .9, .7]]), E.dark);
  for (const x of [1, -1]) k.add('hips', plate([[0, .4], [1.1, .3], [1.25, -.4], [.7, -1.25], [.15, -.6]], .3, .08), E.orange, { p: [.2, -.1, .85], r: [-.15, .35, 0], mirror: x < 0 });
  k.add('hips', plate([[-.42, .5], [.42, .5], [.36, -.7], [0, -1.35], [-.36, -.7]], .3, .08), E.bone, { p: [0, -.05, 1.02], r: [-.1, 0, 0] });
  k.add('waist', loft([[-.1, .95, .75], [.2, 1.0, .8], [.6, 1.2, .9]]), E.green);
  // great barrel chest with a face in it
  const ch = new Loft([[-.1, 1.0, .8, 2.3], [.4, 1.55, 1.15, 2.4, 0, .1], [1.2, 2.05, 1.5, 2.4, 0, .15], [2.1, 2.3, 1.55, 2.5, 0, .1], [2.85, 2.05, 1.35, 2.4, 0, -.05], [3.4, 1.2, .95, 2.2, 0, -.1], [3.7, .5, .5, 2, 0, -.05]], { seg: 48 });
  k.add('chest', ch, E.purple);
  // belly maw
  k.add('chest', panel(ch, -1.45, 1.45, x => .42 + x * x * .27, x => 1.38 - Math.abs(x) * .1 + x * x * .08, .05, { nx: 26 }), E.mouth);
  for (let i = 0; i < 7; i++) { const x = -1.26 + i * .42; k.add('chest', panel(ch, x, x + .4, X => 1.34 + X * X * .06 - .62 * (1 - Math.abs((X - x - .2) / .2)) - .05, X => 1.42 - Math.abs(X) * .1 + X * X * .08, .14, { nx: 8, ny: 4 }), E.teeth); }
  for (let i = 0; i < 6; i++) { const x = -1.02 + i * .34; k.add('chest', panel(ch, x, x + .33, X => .36 + X * X * .27, X => .5 + X * X * .27 + .42 * (1 - Math.abs((X - x - .165) / .165)), .13, { nx: 8, ny: 4 }), E.teeth); }
  k.add('chest', panel(ch, -1.62, 1.62, x => 1.36 - Math.abs(x) * .1 + x * x * .08, x => 1.58 - Math.abs(x) * .1 + x * x * .06, .2, { nx: 26, ny: 3 }), E.green);
  k.add('chest', panel(ch, -1.62, 1.62, x => .2 + x * x * .3, x => .4 + x * x * .29, .2, { nx: 26, ny: 3 }), E.green);
  // mask over the core: angry demon eyes (phase 1) — shatters in phase 2
  const mk = new Loft([[1.5, 1.7, 1.42, 2.4, 0, .28], [2.0, 1.9, 1.55, 2.4, 0, .22], [2.6, 1.75, 1.45, 2.4, 0, .12], [3.0, 1.35, 1.15, 2.3, 0, .1]], { seg: 40 });
  k.add('mask', panel(mk, -1.5, 1.5, x => 1.56 + Math.abs(x) * .1, x => 2.85 - Math.abs(x) * .28, .1, { nx: 24 }), E.bone);
  for (const x of [1, -1]) {
    k.add('mask', panel(mk, .2, 1.25, X => 1.84 + X * .2, X => 2.1 + X * .42, .16, { nx: 12 }), E.dark, { mirror: x < 0 });
    k.add('mask', panel(mk, .34, 1.12, X => 1.94 + X * .2, X => 2.02 + X * .38, .2, { nx: 12, ny: 4 }), E.eye, { mirror: x < 0 });
    k.add('mask', horn([[.75, 2.55, 1.5], [1.15, 2.95, 2.0], [1.1, 3.6, 2.35]], .27, .01), E.orange, { mirror: x < 0 });
  }
  k.add('mask', plate([[-.16, 0], [.16, 0], [.05, .75], [-.05, .75]], .3, .05), E.orange, { p: [0, 1.72, 1.86], r: [-.12, 0, 0] });
  // core (phase 2)
  k.add('coreB', ball(.98, 1, .55), E.dark); k.add('coreB', torus(.86, .16), E.orange, { p: [0, 0, .3] }); k.add('coreB', ball(.74, 1, .62), E.core, { p: [0, 0, .3] }); k.add('coreB', plate([[-.12, -.5], [0, -.62], [.12, -.5], [.12, .5], [0, .62], [-.12, .5]], .1, .02), E.dark, { p: [0, 0, .76] });
  // head: horned skull
  const hd = new Loft([[-.35, .28, .35, 2.2, 0, .3], [-.05, .46, .52, 2.2, 0, .22], [.35, .62, .7, 2.2, 0, .06], [.75, .66, .74, 2.1], [1.1, .48, .56, 2.1, 0, -.02], [1.28, .02, .02]], { seg: 32 }); k.add('neck', hd, E.bone);
  for (const x of [1, -1]) {
    k.add('neck', panel(hd, .1, .52, X => .3 + X * .12, X => .5 + X * .4, .04), E.dark, { mirror: x < 0 }); k.add('neck', panel(hd, .19, .42, X => .4 + X * .12, X => .44 + X * .32, .08, { ny: 3 }), E.eye, { mirror: x < 0 });
    k.add('neck', horn([[.45, .85, 0], [1.15, 1.05, -.05], [1.65, 1.75, .1], [1.35, 2.6, .45]], .3, .01, { n: 22 }), E.maroon, { mirror: x < 0 });
    for (let i = 0; i < 3; i++) k.add('neck', torus(.27 - i * .045, .045, PI * 2, 16), E.orange, { p: [.68 + i * .3, .93 + i * .15 + (i > 1 ? .1 : 0), -.02], r: [0, PI / 2 - .1, .2 + i * .15], mirror: x < 0 });
    k.add('neck', panel(hd, .05, .13, .02, .2, .03, { nx: 3 }), E.dark, { mirror: x < 0 });
    for (let i = 0; i < 2; i++) k.add('neck', plate([[-.07, 0], [.07, 0], [0, -.26]], .1, .02), E.teeth, { p: [.1 + i * .16, -.12 + i * .03, .72 - i * .08], mirror: x < 0 });
  }
  k.add('neck', loft([[-.7, .75, .7], [-.4, .62, .62], [0, .45, .5]]), E.green, { p: [0, 0, -.15] });
  // back spines
  for (let i = 0; i < 4; i++) k.add('chest', horn([[0, 0, 0], [0, .35, -.55], [0, .95, -.85]], .32 - i * .04, .01), E.orange, { p: [0, 3.2 - i * .85, -1.0 - (i === 1 || i === 2 ? .3 : 0)], r: [-.35 * i, 0, 0] });
  // shoulders
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const m = { mirror: sx < 0 };
    k.add('sh' + S, loft([[-.75, .72, .8, 2.3, .1], [-.68, .98, 1.02, 2.3, .12, 0, 1], [0, 1.14, 1.12, 2.2, .1], [.6, .85, .85, 2.1, 0], [.92, .02, .02]]), E.purple, m);
    k.add('sh' + S, loft([[-.74, .98, 1.02, 2.3, .12], [-.7, 1.08, 1.12, 2.3, .12, 0, 1], [-.45, 1.12, 1.16, 2.3, .12, 0, 1], [-.42, 1, 1, 2.3, .12]]), E.bone, m);
    k.add('sh' + S, horn([[.5, .5, 0], [1.2, .8, 0], [1.7, 1.55, -.05]], .4, .01), E.orange, m); k.add('sh' + S, horn([[.1, .75, .4], [.3, 1.15, .6], [.45, 1.6, .55]], .22, .01), E.orange, m); k.add('sh' + S, horn([[.1, .75, -.4], [.3, 1.15, -.6], [.45, 1.6, -.65]], .22, .01), E.orange, m);
    for (let i = 0; i < 4; i++) k.add('sh' + S, torus(.46, .16, PI * 2, 20), i % 2 ? E.dark : E.green, { p: [sx * .12, -.75 - i * .27, 0], r: [PI / 2, 0, 0] });
    k.add('sh' + S, loft([[-1.8, .42, .42], [-.5, .42, .42]]), E.dark, { p: [sx * .12, 0, 0] });
    // legs
    k.add('hip' + S, ball(.62), E.dark); k.add('hip' + S, loft([[-1.9, .55, .6], [-1.1, .82, .88], [-.3, .85, .9], [.15, .5, .5]]), E.green, m);
    for (let i = 0; i < 2; i++) k.add('hip' + S, loft([[0, .6, .6], [.04, .92 - i * .02, .98 - i * .02, 2, 0, 0, 1], [.22, .93, .99, 2, 0, 0, 1], [.26, .6, .6]]), E.purple, { p: [0, -.55 - i * .55, 0] });
    const sh = new Loft([[-1.85, .95, 1.05, 2.3], [-1.2, .92, .98, 2.3], [-.5, .7, .75], [.1, .62, .66], [.35, .4, .4]]); k.add('kn' + S, sh, E.purple, m); k.add('kn' + S, horn([[0, .0, .5], [0, .2, .95], [0, .75, 1.25]], .34, .01), E.orange); k.add('kn' + S, panel(sh, -.35, .35, x => -1.6 + Math.abs(x) * .5, x => -.55 - Math.abs(x) * .6, .08), E.bone);
    k.add('an' + S, loft([[-.42, .9, 1.05, 2.3, 0, .1, 1], [-.2, .92, 1.05, 2.3, 0, .1], [.1, .7, .8]]), E.dark);
    for (let i = -1; i < 2; i++) k.add('an' + S, horn([[0, 0, .6], [0, .12, 1.15], [0, -.32, 1.75]], .34, .02), E.bone, { p: [i * .52, -.12, 0], r: [0, i * .35, 0] });
    k.add('an' + S, horn([[0, 0, -.5], [0, .05, -.9], [0, -.32, -1.3]], .26, .02), E.bone);
  }
  // LEFT: giant scythe
  k.add('elL', ball(.52), E.dark); k.add('elL', loft([[-1.8, .62, .7, 2.3], [-1.5, .74, .84, 2.3], [-.6, .6, .66], [-.1, .44, .44]]), E.purple); k.add('elL', loft([[-1.85, .7, .78, 2.3], [-1.82, .84, .94, 2.3, 0, 0, 1], [-1.5, .86, .96, 2.3, 0, 0, 1], [-1.47, .7, .7]]), E.orange);
  k.add('wrL', plate([[-.32, .1], [.35, .1], [.62, -.6], [.7, -1.5], [.42, -2.6], [-.3, -3.6], [-1.35, -4.25], [-.72, -3.3], [-.42, -2.3], [-.38, -1.3]], .22, .06, true), E.blade, { r: [0, PI / 2, 0] });
  k.add('wrL', plate([[-.3, .1], [.4, .1], [.72, -.6], [.82, -1.5], [.55, -2.6], [-.1, -3.45], [.25, -2.5], [.35, -1.5], [.2, -.7]], .34, .06, true), E.maroon, { r: [0, PI / 2, 0] });
  k.add('wrL', ball(.42), E.dark);
  // RIGHT: triple claw with cannon
  k.add('elR', ball(.52), E.dark); k.add('elR', loft([[-1.8, .85, .85], [-1.2, .92, .92], [-.5, .66, .66], [-.1, .44, .44]]), E.purple); k.add('elR', loft([[-1.95, .75, .75], [-1.92, 1.0, 1.0, 2, 0, 0, 1], [-1.5, 1.02, 1.02, 2, 0, 0, 1], [-1.47, .8, .8]]), E.bone);
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + .78; k.add('elR', horn([[.85, 0, 0], [1.25, .1, 0], [1.6, .45, 0]], .2, .01), E.orange, { p: [0, -1.1, 0], r: [0, a, 0] }); }
  k.add('wrR', cyl(.34, .3, .5), E.dark, { p: [0, -.6, 0] }); k.add('wrR', cyl(.22, .22, .06), E.glow, { p: [0, -.64, 0] });
  for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; k.add('wrR', horn([[.5, .1, 0], [.95, -.6, 0], [.82, -1.35, 0], [.2, -1.85, 0]], .3, .02, { n: 20 }), E.blade, { r: [0, a, 0] }); }
  // tail
  for (let i = 0; i < 7; i++) { const s = 1 - i * .11; k.add('t' + i, loft([[0, .4 * s, .4 * s], [.03, .56 * s, .5 * s, 2, 0, 0, 1], [.7, .5 * s, .44 * s], [.85, .3 * s, .3 * s]]), i % 2 ? E.green : E.purple, { r: [-PI / 2, 0, 0] }); if (i < 6) k.add('t' + i, plate([[-.18, 0], [.18, 0], [0, .5 * s]], .1, .02), E.orange, { p: [0, .38 * s, -.35], r: [0, PI / 2, 0] }); }
  k.add('t6', plate([[0, .5], [.5, 0], [.28, -.2], [0, -1.3], [-.28, -.2], [-.5, 0]], .16, .04), E.blade, { p: [0, 0, -.9], r: [PI / 2, 0, 0] });
  k.bake({ thr: .16 }); k.emis(1, 1, 0, 0); k.each(u => { u.uEmisCol.value[0].set('#ff7a30'); u.uEmisCol.value[1].set('#ff3a4a'); u.uEmisCol.value[2].set('#d6ff70'); });
  const rig = new Rig(k); rig.set(EPOSE.stand); rig.idleSpeed = .8;
  rig.extra = t => { for (let i = 0; i < 7; i++) { const b = k.bones['t' + i]; b.rotation.set(i === 0 ? -.35 : .16 + Math.sin(t * 2.2 - i * .6) * .1, Math.sin(t * 1.7 - i * .55) * .2, 0); } };
  const o = { kit: k, rig, root: k.root, b: k.bones };
  o.phase2 = on => { k.bones.mask.visible = !on; k.bones.coreB.visible = !!on; }; o.phase2(0); o.phase = 1;
  o.cannon = a => k.emis(undefined, undefined, a); o.core = a => k.emis(undefined, a);
  return o;
}
export const EPOSE = {
  stand: { chest: [.12, 0, 0], shL: [-.1, 0, .32], elL: [-.35, 0, 0], shR: [-.1, 0, -.32], elR: [-.4, 0, 0], hipL: [-.15, .15, .16], knL: [.3, 0, 0], anL: [-.15, 0, -.16], hipR: [-.15, -.15, -.16], knR: [.3, 0, 0], anR: [-.15, 0, .16] },
  guard: { p: [0, -.25, 0], hips: [0, -.3, 0], chest: [.22, .1, 0], neck: [-.15, .1, 0], shL: [-.55, 0, .75], elL: [-1.35, 0, 0], shR: [-.7, 0, -.5], elR: [-.95, 0, 0], hipL: [-.1, .1, .28], knL: [.45, 0, 0], anL: [-.35, 0, -.26], hipR: [-.55, -.1, -.26], knR: [.6, 0, 0], anR: [-.05, 0, .24] },
  roar: { p: [0, -.2, 0], waist: [-.15, 0, 0], chest: [-.25, 0, 0], neck: [-.35, 0, 0], shL: [-.7, 0, 1.5], elL: [-1.0, 0, 0], shR: [-.7, 0, -1.4], elR: [-1.1, 0, 0], hipL: [-.3, .2, .3], knL: [.5, 0, 0], anL: [-.2, 0, -.3], hipR: [-.3, -.2, -.3], knR: [.5, 0, 0], anR: [-.2, 0, .3] },
  wind: { p: [0, -.3, -.4], hips: [0, .5, 0], waist: [0, .3, 0], chest: [.0, .35, 0], neck: [0, -.9, 0], shL: [-2.2, .2, .9], elL: [-1.3, 0, 0], shR: [-.9, 0, -.4], elR: [-1.0, 0, 0], hipL: [.15, .1, .28], knL: [.5, 0, 0], anL: [-.6, 0, -.26], hipR: [-.6, -.1, -.26], knR: [.6, 0, 0], anR: [0, 0, .24] },
  slash: { p: [0, -.75, .7], hips: [.15, -.55, 0], waist: [.2, -.3, 0], chest: [.3, -.35, 0], neck: [-.3, .95, 0], shL: [-1.25, -.7, .1], elL: [-.2, 0, 0], shR: [.3, 0, -.9], elR: [-.8, 0, 0], hipL: [-1.05, .1, .2], knL: [1.0, 0, 0], anL: [0, 0, -.2], hipR: [.5, -.1, -.26], knR: [.4, 0, 0], anR: [-.7, 0, .24] },
  cannon: { p: [0, -.4, 0], hips: [0, .45, 0], waist: [0, .2, 0], chest: [.0, .2, 0], neck: [0, -.75, 0], shL: [-.4, 0, .9], elL: [-1.2, 0, 0], shR: [-1.45, .45, 0], elR: [-.1, 0, 0], hipL: [.15, .1, .28], knL: [.4, 0, 0], anL: [-.5, 0, -.26], hipR: [-.6, -.1, -.26], knR: [.6, 0, 0], anR: [0, 0, .24] },
  chestAtk: { p: [0, -.45, 0], waist: [-.1, 0, 0], chest: [-.22, 0, 0], neck: [.1, 0, 0], shL: [.3, 0, 1.3], elL: [-1.2, 0, 0], shR: [.3, 0, -1.3], elR: [-1.2, 0, 0], hipL: [-.4, .2, .34], knL: [.6, 0, 0], anL: [-.2, 0, -.34], hipR: [-.4, -.2, -.34], knR: [.6, 0, 0], anR: [-.2, 0, .34] },
  hit: { p: [0, -.3, -.6], waist: [-.2, .2, 0], chest: [-.35, .25, .12], neck: [-.45, -.2, .2], shL: [-.4, 0, 1.3], elL: [-.6, 0, 0], shR: [-.3, 0, -1.35], elR: [-.7, 0, 0], hipL: [-.5, .1, .25], knL: [.35, 0, 0], anL: [.1, 0, -.2], hipR: [.3, -.2, -.3], knR: [.55, 0, 0], anR: [-.6, 0, .25] },
  down: { p: [0, -1.7, 0], hips: [.15, 0, 0], waist: [.2, 0, 0], chest: [.35, .1, 0], neck: [.4, 0, .2], shL: [-.5, 0, .4], elL: [-.6, 0, 0], shR: [-.7, 0, -.3], elR: [-.3, 0, 0], hipL: [-1.4, .2, .25], knL: [1.7, 0, 0], anL: [-.3, 0, -.2], hipR: [-.2, -.2, -.25], knR: [1.8, 0, 0], anR: [.3, 0, 0] },
};
export function buildSaucer() {
  const k = new Kit(); k.bone('body', 'root', 0, 0, 0); k.bone('ring', 'body', 0, 0, 0);
  k.add('body', loft([[-.5, .3, .3], [-.42, .55, .55, 2, 0, 0, 1], [-.2, 1.1, 1.1], [0, 1.6, 1.6, 2, 0, 0, 1], [.22, .95, .95], [.5, .55, .55]], { seg: 32 }), E.purple); k.add('body', loft([[.4, .6, .6], [.7, .5, .5], [.95, .02, .02]]), E.glow); k.add('body', cyl(.3, .3, .06), E.eye, { p: [0, -.56, 0] });
  for (let i = 0; i < 3; i++) k.add('ring', horn([[1.4, 0, 0], [2.0, 0, .3], [2.3, 0, 1.0]], .24, .01), E.orange, { r: [0, i * PI * 2 / 3, 0] }); for (let i = 0; i < 6; i++) k.add('ring', ball(.13), E.eye, { p: [Math.cos(i * PI / 3) * 1.2, .16, Math.sin(i * PI / 3) * 1.2] });
  k.bake(); k.emis(1, 0, 1, 0); k.each(u => { u.uEmisCol.value[0].set('#ff7a30'); u.uEmisCol.value[2].set('#d6ff70'); }); return { kit: k, root: k.root, b: k.bones };
}
