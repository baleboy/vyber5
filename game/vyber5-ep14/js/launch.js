// Act 1: the attack, the scramble, and the launch — chute, ignition, flight, "Vyber ON!"
import { THREE, G, v3, clamp, lerp, smooth, ease, fxMaterial, mulberry } from './engine.js';
import * as W from './world.js';
import { PAL } from './vyber.js';
import { buildSaucer } from './enemy.js';
import { makeVyber, makeHawk, makeBeast, makeSwallow, makeRiki, burners, VP, EP, HPOSE, mix } from './cast.js';
import { freezeHuman, HAND } from './human.js';
import { dockFilm } from './dock.js';
import { diveIn } from './dive.js';
import { holoRing, unholo, cross, corners, HUD } from './hud.js';
import { Kit, torus, plate, ball, box, paint, cyl } from './geo.js';
import { A } from './audio.js';
import { AUTO, rnd } from './core.js';
const PI = Math.PI;

// ======================= PROLOGUE =======================
export async function prologue(X) {
  const { k, cam, ui, fx, e } = X; await X.cine(async () => {
    const c = X.city ??= W.buildCity(); X.mood('day'); X.use(c.g, X.dome('day', { vTop: .5, y: -10 })); A.music(null);
    // 1. peaceful harbour town
    X.towerFall(0); X.fade(0, .8); cam.cut([40, 26, 46], [-10, 6, -40], 42); cam.move([18, 17, 40], [-22, 11, -60], 5.6, 'lin'); const nar = ui.narrate('The peaceful harbor city of Minato... Its sky has turned the color of blood!', 'n1', .3);
    await k.wait(2.35); A.sfx('thunder', .9); X.flash('#ff3a20', .95, .7); X.mood('red'); X.use(c.g, X.dome('red', { vTop: .5, y: -10 })); A.music('alert'); X.smokes(false); e.addShake(.5); await nar;
    // 2. impact: something falls from the sky
    const g = X.enemy ??= makeBeast(); g.phase2(0); g.rig.idle = 1; X.actor(g); g.root.position.set(6, 0, -14); g.root.rotation.y = -.15; g.root.visible = false; g.rig.set(EP.down);
    cam.cut([-6, 1.6, 21], [3, 9, -10], 46); const b = fx.beam(v3(40, 90, -60), v3(6, 0, -12), 2.2, { col: '#ff4a20', dur: .5 }); await k.wait(.32); A.sfx('boom_l'); X.flash('#fff2d0', 1, .5); e.addShake(1.5); for (let i = 0; i < 7; i++) fx.explosion(v3(4 + rnd(-7, 7), rnd(1, 6), -6 + rnd(-3, 3)), rnd(3.5, 6), { dur: rnd(.9, 1.5), delay: i * .07 }); fx.debris(v3(4, 1, -4), 18, { sp: 20, size: .8 }); fx.dust(v3(4, 1, -4), 12, 6, '#8a6a70', 2.6, 9);
    await k.wait(.55); g.root.visible = true; g.emis = 0; g.kit.each(u => u.uTintC.value.set('#2a1430')); g.rig.to(EP.stand, .9); cam.move([-5, 1.5, 17], [4.5, 7.4, -7], 2.4, 'out'); await k.wait(.8); A.sfx('eyes', .7, .7); k.tween(.7, q => g.kit.each(u => u.uTintC.value.setRGB(lerp(.16, 1, q), lerp(.08, 1, q), lerp(.19, 1, q)))); await k.wait(.25); g.rig.to(EP.rear, .4, 'back'); A.sfx('roar', 1.1); e.addShake(.9); X.sl.set(.7, 0, '#ffd0a0'); await k.wait(1.15); X.sl.set(0);
    // 3. it tramples the city
    cam.cut([13, 1.2, 7.5], [5, 3.4, -4], 52, -.06); g.root.rotation.y = .3; g.root.position.set(3, 0, -11); g.rig.set(EP.stand); g.rig.to(EP.stomp, .4); await k.wait(.46); g.rig.to(EP.slash, .13, 'in'); await k.wait(.12); A.sfx('step', 1.3); A.sfx('boom_s', .8); e.addShake(1.1); for (const x of [1, 7]) fx.dust(v3(x, .5, -3), 8, 3.4, '#b08a78', 1.2, 5); fx.debris(v3(5, .5, 0), 16, { sp: 14, size: .55 }); fx.explosion(v3(-5, 1.5, -12), 5, { delay: .1 }); fx.explosion(v3(12, 2, -14), 5, { delay: .3 }); await k.wait(.5); g.rig.to(EP.tail, .3, 'back'); A.sfx('swing', .8, .7); await k.wait(.55);
    // 4. command from the fortress
    const th = ui.insert('bg_throne', { char: 'Bvillain', at: .75, dur: 7, z: [1.12, 1.0], pan: [.02, 0] }); X.flash('#7a20c0', .7, .3); await ui.say('villain', 'Go, Demon-Star Beast Gildora! Crush the Earthlings beneath your feet!', 'v1', { nf: true, jp: 'ゆけ！魔星獣ギルドラ！地球人どもを踏みつぶせ！' }); th.off();
    // 5. the harbour burns
    { const tp = X.city.tower.position, dx = tp.x + 3, dz = tp.z; g.root.position.set(3, 0, 0); g.root.rotation.y = Math.atan2(dx - 6, dz); g.rig.set(EP.cannon); g.cannon(1); const u = v3(dx, 0, dz).normalize(), sd = v3(-u.z, 0, u.x), cp = v3(3, 0, 0).addScaledVector(u, -21).addScaledVector(sd, 11); cam.cut([cp.x, 12.5, cp.z], [tp.x * .62 + 4, 13, tp.z * .62], 40); cam.move([cp.x + u.x * 2, 13.2, cp.z + u.z * 2], [tp.x * .7 + 4, 15, tp.z * .7], 2.2, 'lin'); A.sfx('charge', .7, 1.2); fx.charge(() => g.mouth(), { col: '#b8ff5a', r: 4, dur: .35, n: 18, size: 5 }); await k.wait(.42); const m = g.mouth(), hitP = v3(tp.x, 17, tp.z); A.sfx('acid', 1); fx.beam(m, hitP, 1.0, { col: '#8aff40', core: '#f4ffd0', dur: .8, zig: 1 }); e.addShake(.5); await k.wait(.32); A.sfx('boom_l'); e.addShake(1); X.flash('#fff0c0', .5, .3); for (let i = 0; i < 11; i++) fx.explosion(v3(tp.x + rnd(-4, 4), 4 + i * 3, tp.z + 3), rnd(5, 9), { delay: i * .05, dur: 1.2 }); fx.debris(hitP, 16, { sp: 18, size: .9, col: ['#e0442c', '#f2e8da'] }); await k.wait(.3); k.tween(1.1, q => X.towerFall(q), 'in2').then(() => { A.sfx('boom_l', .9, .8); fx.dust(v3(tp.x - 8, 1, tp.z), 12, 7, '#9a7a80', 2, 8); }); await k.wait(1.55); g.cannon(0); }
  }); X.enemy.root.visible = false;
}

// ======================= COMMAND CENTRE =======================
export async function base(X) {
  const { k, ui } = X; await X.cine(async () => {
    A.music(null); X.fade(0, .15); const bg = ui.insert('bg_command', { dur: 14, z: [1.02, 1.14], pan: [.0, .0] }); A.loop('alarm', .32); const al = k.every(() => { X.e.post.tint.setRGB(1, 1, 1); });
    bg.show('Bnagisa', .2); await ui.say('nagisa', 'Doctor! A Demon-Star Beast has broken into the city!', 'o1', { nf: true, jp: '博士！魔星獣が市街地に侵入しました！' });
    bg.show('Bprof', -.2); await ui.say('prof', "And Goro?! Where the blazes is Goro?!", 'p4', { nf: true, jp: 'ゴローは！ゴローはどうした！' });
    bg.show('Bnagisa', .2); await ui.say('nagisa', "No answer. You know him, Doctor. That man doesn't take orders.", 'o9', { nf: true, jp: '応答なし。博士、あの人は命令なんか聞きませんよ。' });
    bg.show('Bprof', -.2); await ui.say('prof', 'Riki, my boy! Launch Vyber 5!', 'p1', { nf: true, jp: 'リキくん！バイバー・ファイブ、発進じゃ！' });
    A.unloop('alarm', .5); A.music('launch', { fade: .05 }); bg.show('Briki', .1); X.flash('#fff', .5, .2); await ui.say('riki', 'You got it! Leave it to me, Doctor!', 'h1', { nf: true, jp: 'おう！まかせてくれ、博士！' });
    bg.show('Bnagisa', .2); await ui.say('nagisa', "I'll take the Swallow up! I've got your back!", 'o8', { nf: true, jp: 'スワローで出るわ！援護はまかせて！' }); al(); bg.off();
  });
}

// ======================= SHARED BY THE SCRAMBLE AND THE IGNITION =======================
// where the Hawk stands, how big it is, and how big Riki has to be to fit its seat
export const SEAT = { JS: 3.4, y: 1.8, z: .745, PS: .098 * .6 * 3.4, reset(H) { H.b.clampL.position.set(3.6, H.b.clampL.position.y, -1.75); H.b.clampR.position.set(-3.6, H.b.clampR.position.y, -1.75); H.b.doorL.position.x = H.b.doorR.position.x = 0; H.b.cradle.position.z = 0; } };
// the catapult: where the track ends, and where the waterfall hangs
export const TRACK = { end: 98, fall: 168 };
// the ground crew: mechanics in orange, waving him off
export function crowd(X) {
  const H = X.hangar; if (H.crew) return;
    const wv = (z, e, y = 0) => ({ ...HPOSE.rest, gR: undefined, gL: undefined, waist: [0, y, .06], chest: [-.1, y, .08], neck: [-.18, y, 0], shR: [-.25, 0, -2.55 + z], elR: [-.35 + e, 0, 0], hR: HAND.open, shL: [.1, 0, .22], elL: [-.35, 0, 0], hL: HAND.relax }), fz = freezeHuman([wv(-.16, 0, .1), wv(.28, -.35, -.06), { ...HPOSE.rest, gL: undefined, shL: [-.2, 0, .3], elL: [-1.5, 0, 0], hL: HAND.grip }], { paint: (c, g) => { const q = {}; c.getHSL(q); if (/hair/.test(g)) c.setHSL(.62, .25, q.l * .35); else if (g === 'civ' && q.s > .35 && (q.h < .03 || q.h > .95)) c.setHSL(.075, .85, clamp(q.l * 1.18)); else if (g === 'civ' && q.s > .3 && q.h > .1 && q.h < .2) c.setHSL(.6, .3, q.l * .8); } });;
  X.crewFz = fz; H.crew = [[5.6, 0, 10.5, -2.5, 1], [-5.9, 0, 8.6, 2.6, 1], [6.6, 0, -4.6, -1.9, 0], [-6.9, 0, -3.2, 1.8, 0], [10.4, 5.3, 4, -1.8, 1], [-10.4, 5.3, 9, 1.9, 1], [10.4, 5.3, 17, -2.1, 1], [-10.4, 5.3, 1.6, 1.5, 0], [-6.4, 0, 21, 2.4, 1]].map(([x, y, z, ry, w], i) => { const f = fz.make(); f.root.scale.setScalar(.2); f.root.position.set(x, y, z); f.root.rotation.y = ry; f.root.updateMatrixWorld(true); H.g.add(f.root); return { ...f, w, i }; });
}

// ======================= IGNITION =======================
// One take again: the canopy comes down, then the camera glides round the jet from switch to switch and is dragged out of the door behind it.
export async function ignition(X) {
  const { k, cam, ui, fx, e } = X, on = X.seated; X.seated = false; X.mood('hangar'); const H = X.hangar ??= W.buildHangar(), S = X.siloSet ??= W.buildSilo(); X.use(H.g, S.g); const j = X.jet ??= makeHawk(X), JS = SEAT.JS; e.shadowSize = 14; e.shadowFocus.set(0, 3, 0); j.fly(); j.burn(0); j.root.scale.setScalar(JS); j.root.position.set(0, SEAT.y, 0); j.root.rotation.set(0, 0, 0); H.g.add(j.root); j.lid = true; j.open = 1; j.pilot.root.visible = true; SEAT.reset(H); crowd(X);
  // outside the blast door: a wet stone ledge and the back of the great waterfall
  // The catapult track runs on over the ledge to its very end, where two hydraulic buffers wait. After that there is only air.
  const day = X.ledge ??= (() => {
    const g = new THREE.Group(), q = new Kit(), st = paint('#7f8fb4', '#46557e', .5), r = mulberry(5), E = TRACK.end, len = E - 44.5, mid = 44.5 + len / 2, far = TRACK.fall;
    q.add('root', box(34, 1.2, len, .1), st, { p: [0, -.62, mid] }); q.add('root', box(34, 26, 3, .2), st, { p: [0, -14, E - 1.6] });
    for (const x of [-1, 1]) {
      q.add('root', box(.5, .25, len + .6, .05), PAL.silver, { p: [x * 1.3, .1, mid - .3] }); q.add('root', box(.7, .12, len + .6, .03), PAL.yellow, { p: [x * 3, .05, mid - .3] });
      for (let z = 48; z < E - 2; z += 6) q.add('root', box(.5, .22, 1.6, .06), PAL.glow, { p: [x * 4.4, .08, z] });
      for (let i = 0; i < 14; i++) q.add('root', new THREE.DodecahedronGeometry(6 + r() * 3.4, 0), st, { p: [x * (18.5 + r() * 3.5), -8 + r() * 18, 50 + i * 8.2], r: [r() * 3, r() * 3, 0], s: [1, 1.7, 1] });
      q.add('root', box(8, 70, far - 44, .1), st, { p: [x * 28, 0, (far + 44) / 2] });
      for (let i = 0; i < 6; i++) q.add('root', box(2.6, .3, .9, .04), i % 2 ? PAL.dark : PAL.yellow, { p: [x * (4.6 + i * 2.5), .1, E - .5] });
      // buffers: a fat red cylinder, and the ram that takes the blow
      q.add('root', cyl(.62, .62, 2.6, 22), PAL.red, { p: [x * .95, .62, E - 3.0], r: [PI / 2, 0, 0] }); q.add('root', cyl(.7, .7, .4, 22), PAL.dark, { p: [x * .95, .62, E - 3.1], r: [PI / 2, 0, 0] }); q.add('root', box(1.5, 1.3, .7, .1), PAL.navy, { p: [x * .95, .5, E - .5] });
      q.add('root', cyl(.12, .12, 2.6, 10), PAL.yellow, { p: [x * 5.6, 0, E - 3] }); q.add('root', ball(.42), PAL.fire, { p: [x * 5.6, 2.8, E - 3] });
    }
    q.bone('ram', 'root', 0, 0, 0); for (const x of [-1, 1]) q.add('ram', cyl(.3, .3, 2.2, 16), PAL.silver, { p: [x * .95, .62, E - 5.0], r: [PI / 2, 0, 0] }); q.add('ram', box(3.3, .95, .5, .12), PAL.yellow, { p: [0, .62, E - 5.1] }); for (const x of [-1.1, 0, 1.1]) q.add('ram', box(.5, .97, .52, .04), PAL.dark, { p: [x, .62, E - 5.1] });
    for (let z = 46; z < E - 6; z += 4) q.add('root', box(3.4, .16, .7, .03), PAL.dark, { p: [0, .04, z] });
    q.add('root', box(64, 8, far - 44, .1), st, { p: [0, 27, (far + 44) / 2] }); q.bake(); q.emis(0, 0, 1, 1.4); g.add(q.root);
    const w = W.waterfall(96, 110); w.rotation.y = PI; w.position.set(0, 6, far); g.add(w); const sky = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), W.waterMat('#d8f1ff', '#f4fcff', .01)); sky.rotation.y = PI; sky.position.set(0, 6, far + 9); g.add(sky); const sea = new THREE.Mesh(new THREE.PlaneGeometry(80, 120), W.waterMat('#2f79ae', '#d6f2fb', .06)); sea.rotation.x = -PI / 2; sea.position.set(0, -27, far - 40); g.add(sea);
    return Object.assign(g, { ram: q.bones.ram, w });
  })(); day.w.material.uniforms.uOpen.value = -1; day.ram.position.z = 0; day.visible = false; X.root.add(day); const fl = burners(X, j, j.b.nac, [[.175, .035, -.43], [-.175, .035, -.43]], { len: 1.0, w: .085 }); fl.set(.01);
  X.crewOff?.(); X.crewOff = null; let crT = 0; const crew = k.every((_, t, dt) => { crT += dt; for (const c of H.crew) c.show(c.w ? (Math.floor(crT * 5 + c.i * .37) & 1) : 2); });
  // camera moves go round the jet, not through it
  const swing = (p, l, d, fov = cam.fov, m = 'io') => { const id = ++cam.job; cam.follow = null; const a0 = Math.atan2(cam.p.x, cam.p.z), r0 = Math.hypot(cam.p.x, cam.p.z), y0 = cam.p.y, l0 = cam.l.clone(), f0 = cam.fov, a1 = Math.atan2(p[0], p[2]), r1 = Math.hypot(p[0], p[2]); let da = a1 - a0; da -= Math.round(da / (2 * PI)) * 2 * PI; return k.tween(d, q => { if (id !== cam.job) return; const a = a0 + da * q, r = lerp(r0, r1, q) + Math.sin(q * PI) * Math.min(1.6, Math.abs(da) * .7); cam.p.set(Math.sin(a) * r, lerp(y0, p[1], q), Math.cos(a) * r); cam.l.set(lerp(l0.x, l[0], q), lerp(l0.y, l[1], q), lerp(l0.z, l[2], q)); cam.fov = lerp(f0, fov, q); }, m); };
  if (!on) { X.fade(0, .15); cam.cut([-3.35, 3.2, 3.3], [0, 2.2, .75], 38); } else e.post.fade = 0;
  // the canopy closes over him
  ui.launchHud('点火シークエンス', 'Stage 2 · Ignition'); ui.setSync(X.sync); await k.wait(on ? .1 : .4); A.sfx('servo', .8, 1.2); swing([-2.5, 2.95, 3.3], [0, 2.3, .8], 1.15, 32); await k.tween(.75, q => { j.open = 1 - q; }, 'io'); j.open = 0; A.sfx('dock', .5, 1.5); A.sfx('clunk', .6, 1.6); e.addShake(.12); fx.glint(v3(-.3, 2.7, 1.4), 2.4, '#fff', .45);
  const line = ui.say('pilot', 'Hawk Vyber — engines, ignition!', 'h4', { jp: 'ホークバイバー、エンジン点火！', min: 1 }); await k.wait(.55); swing([-8.2, 3.3, 5.0], [.3, 2.5, .4], 1.5, 40); await line;
  // four switches, then the throttle: the camera is already on its way to the part each switch works
  const seq = [['left', '◀', 'CLAMPS'], ['right', '▶', 'TURBINES'], ['up', '▲', 'BLAST DOORS'], ['down', '▼', 'BOOSTERS']]; let ok = 0; const buf = []; // a switch pressed during the previous cut still counts
  const keys = document.createElement('div'); keys.style.cssText = 'position:absolute;left:50%;bottom:calc(var(--u)*8);transform:translateX(-50%);display:flex;gap:calc(var(--u)*2.4)'; keys.innerHTML = seq.map(s => `<div data-ui data-k="${s[0]}" style="pointer-events:auto;text-align:center;font:800 calc(var(--u)*2.3)/1 Barlow;-webkit-text-stroke:calc(var(--u)*.6) #120a16;paint-order:stroke fill"><div class="ky" style="width:calc(var(--u)*11);height:calc(var(--u)*11);margin:0 auto calc(var(--u)*1.2);display:grid;place-items:center;font-size:calc(var(--u)*6);background:#120a16;outline:calc(var(--u)*.5) solid #fff6e2;transform:skewX(-8deg);-webkit-text-stroke:0">${s[1]}</div>${s[2]}</div>`).join(''); ui.root.append(keys); const K = [...keys.querySelectorAll('.ky')]; keys.querySelectorAll('[data-k]').forEach(q => q.onpointerdown = e => { e.stopPropagation(); X.in.press(q.dataset.k); });
  const view = [() => swing([-7.4, 3.0, 2.4], [-2.2, 1.6, -1.2], .7, 42), () => swing([-3.0, 2.9, -6.6], [0, 1.9, -1.0], .7, 40), () => swing([0, 3.5, -9.4], [0, 3.6, 26], .7, 48), () => swing([0, 1.6, -11], [0, 2.1, 6], .6, 48)];
  const act = [
    async () => { A.sfx('clunk'); k.tween(.35, q => { H.b.clampL.position.x = 3.6 + q * 2.4; H.b.clampR.position.x = -3.6 - q * 2.4; }, 'back'); fx.dust(v3(3, 1, 0), 4, .9, '#dfe6f4', .7, 1); fx.dust(v3(-3, 1, 0), 4, .9, '#dfe6f4', .7, 1); },
    async () => { A.sfx('ignite', .8); j.burn(1.2); k.tween(.5, q => fl.set(.5 * q)); A.loop('jet', .35, .8); e.addShake(.25); },
    async () => { day.visible = true; A.sfx('dock', .9); A.sfx('servo'); k.tween(.8, q => { H.b.doorL.position.x = q * 13; H.b.doorR.position.x = -q * 13; }, 'io'); X.flash('#eaf6ff', .55, .8); G.uFlashCol.value.set('#fff'); },
    async () => { A.sfx('ignite', 1, 1.25); k.tween(.4, q => fl.set(.5 + .5 * q)); e.addShake(.6); A.loop('jet', .6, 1); for (const x of [-1, 1]) fx.dust(v3(x * 6, .4, -1), 4, 1.5, '#e8dcc8', .9, 2.5); },
  ];
  for (let i = 0; i < 4; i++) {
    if (!X.skipping) view[i]();
    K.forEach((q, n) => { q.style.background = n < i ? '#ffc917' : n === i ? '#e2231a' : '#120a16'; q.style.color = n < i ? '#120a16' : '#fff'; q.style.transform = `skewX(-8deg) scale(${n === i ? 1.16 : 1})`; }); const t0 = k.t; let miss = 0; await k.until(() => { while (buf.length) if (buf.shift() === seq[i][0]) { ok++; return true; } if (AUTO && k.t - t0 > .4) return true; if (X.skipping) return true; for (const b of ['left', 'right', 'up', 'down']) if (X.in.hit(b)) { if (b === seq[i][0]) { if (k.t - t0 < 1.4 && !miss) ok++; return true; } miss = 1; A.sfx('bad', .5); } return k.t - t0 > 6; }); if (AUTO) ok = i + 1; A.sfx('ok', .8); act[i](); { const t1 = k.t, d = i === 3 ? .55 : .62; await k.until(() => { if (i < 3) for (const b of ['left', 'right', 'up', 'down']) if (X.in.hit(b)) buf.push(b); return k.t - t1 > d; }); }
  }
  keys.remove(); X.sync += ok * .03; ui.setSync(X.sync); const tv = k.t - .4; if (!X.skipping) swing([0, 1.5, -11], [0, 2.3, 6], .4, 48);
  // throttle: hold & release in the zone
  let thrust = 'good';
  if (!X.skipping) {
    ui.hint('HOLD <b>SPACE</b> — RELEASE IN THE RED!'); let v = 0, held = false, done = false, over = 0; const L = ui.layer((g, t, W2, H2, u) => { const x = W2 * .5 - u * 34, y = H2 * .74, w = u * 68, h = u * 5.5; g.save(); g.transform(1, 0, -.3, 1, y * .3, 0); g.fillStyle = '#fff6e2'; g.fillRect(x - u, y - u, w + u * 2, h + u * 2); g.fillStyle = '#120a16'; g.fillRect(x, y, w, h); g.fillStyle = '#5a1420'; g.fillRect(x + w * .78, y, w * .16, h); g.fillStyle = v > .78 && v < .94 ? '#fff' : '#ffc917'; g.fillRect(x, y + h * .2, w * v, h * .6); g.fillStyle = '#ff3a2a'; g.fillRect(x + w * .78, y, u * .5, h); g.fillRect(x + w * .94, y, u * .5, h); g.restore(); });
    const t0 = k.t; await k.until(() => done, (_, t, dt) => { const h = AUTO ? v < .86 : X.in.held('ok'); if (h) { held = true; v = Math.min(1, v + dt * (.42 + v * .55)); over = v >= 1 ? over + dt : 0; if (over > .6) done = true; } else if (held) done = true; else if (k.t - t0 > 6) done = true; fl.set(1 + v * .8); if (A.loops.jet) A.loops.jet.s.playbackRate.value = 1 + v * .9; e.shake = Math.max(e.shake, v * .4); if (k.t - tv > .75) { cam.p.z = lerp(cam.p.z, -11 - v * 1.6, 1 - Math.exp(-dt * 5)); cam.fov = lerp(cam.fov, 48 + v * 8, 1 - Math.exp(-dt * 5)); }; }); L.off(); ui.hint(); const g = v > .78 && v < .94 ? 'perfect' : v > .6 ? 'good' : 'miss'; ui.showGrade(g, { perfect: 'PERFECT THRUST!!', good: 'LIFT-OFF!', miss: 'WEAK START...' }[g]); X.sync += { perfect: .08, good: .04, miss: 0 }[g]; ui.setSync(X.sync); thrust = g;
  }
  // LAUNCH, as on a carrier: the shuttle drags the jet down the whole track and stops dead against the buffers; the jet does not.
  A.sfx('launch', 1.2); A.say('h5'); A.loop('wind', .2, .8); e.addShake(1); for (const x of [-1, 1]) for (let i = 0; i < 3; i++) fx.dust(v3(x * (1.6 + i), .4, -3 - i * 2), 3, 1.8, '#f2ece0', 1, 3); cam.job++; cam.follow = null;
  {
    const cp = cam.p.clone(), cf = cam.fov, Z1 = TRACK.end - 7.75, T1 = 1.75, V1 = Z1 * 2.1 / T1, dip = { perfect: .7, good: 1.5, miss: 3.0 }[thrust]; let t = 0, z = 0, zj = 0, hit = 0, vj = V1, st = 0, off = 0, thru = 0;
    await k.until(() => zj > TRACK.fall + 6 || X.skipping, (_, __, dt) => {
      t += dt; const q = clamp(t / T1);
      if (!hit) { // on the shuttle
        z = zj = Z1 * q ** 2.1; st -= dt; if (st < 0) { st = .045; fx.dust(v3(rnd(-.4, .4), .25, z - 2.6), 1, .8 + q, '#f4f8ff', .7, 1.6); if (q > .45) for (const x of [-1, 1]) fx.sparks(v3(x * 1.3, .3, z - 1.6), 3, '#ffd070', 12, .3, .7); }
        j.root.position.set(0, SEAT.y + Math.sin(t * 60) * .02 * q, z); j.root.rotation.set(0, 0, Math.sin(t * 47) * .012 * q); e.shake = Math.max(e.shake, .12 + q * .3); if (A.loops.wind) A.loops.wind.g.gain.value = .1 + q * .6;
        if (q >= 1) { hit = .0001; A.sfx('clang', 1.5, .7); A.sfx('boom_s', 1.1, .8); A.sfx('dock', 1); A.sfx('launch', .9, 1.35); e.addShake(2.2); X.flash('#fff4d8', .35, .16); for (const x of [-1, 1]) { fx.sparks(v3(x * 1.2, .7, Z1 + 2.6), 34, '#ffe08a', 30, .7, 1.6); fx.dust(v3(x * 1.6, .7, Z1 + 2.4), 5, 1.7, '#f4f8ff', .9, 6); fx.dust(v3(x * 2.6, .5, Z1 - .5), 3, 1.3, '#f4f8ff', .8, 5); } fx.ring(v3(0, 1.2, Z1 + 2.6), 5, '#fff0c0', .3, { flat: false }); }
      } else { // the shuttle has stopped; he is flying
        hit += dt; vj += dt * (hit < .22 ? -30 : 95); zj += vj * dt * .62; off = zj - Z1; const s = smooth(off / 34); const y = SEAT.y - Math.sin(clamp(off / 58) * PI) * dip + smooth((off - 40) / 60) * 5; j.root.position.set(0, y, zj); j.root.rotation.set(Math.sin(clamp(off / 26) * PI) * .07 * dip - smooth((off - 22) / 34) * .2, 0, Math.sin(clamp(hit / .7) * PI) * -.1); fl.set(1.5 + smooth(hit / .25) * .7); X.sl.set(.6 * Math.exp(-hit * 7), 0, '#fff');
        if (!thru && zj > TRACK.fall - 5) { thru = 1; A.sfx('splash', 1.1, .9); fx.dust(v3(0, y, TRACK.fall - 2), 12, 4, '#eafaff', .9, 8); } if (thru) day.w.material.uniforms.uOpen.value = Math.min(.16, day.w.material.uniforms.uOpen.value < 0 ? .02 : day.w.material.uniforms.uOpen.value + dt * .5);
      }
      // the shuttle rams the buffers, rebounds and settles
      const push = hit ? Math.exp(-hit * 7) * Math.sin(Math.min(hit * 26, PI) + Math.max(0, hit * 26 - PI) * .8) : 0; H.b.cradle.position.z = (hit ? Z1 : z) + (hit ? push * 1.15 : 0); day.ram.position.z = hit ? Math.max(0, push * 1.15) + (1 - Math.exp(-hit * 40)) * .25 : 0;
      // the camera rides the shuttle: it hangs back under the thrust and is thrown forward when everything stops
      const lag = smooth(q * 1.15) * 1.5, lurch = hit ? (Math.exp(-hit * 4.2) * Math.sin(hit * 11) * 3.4 + smooth(hit / .5) * 1.0) : 0, w = smooth(t / .9); cam.p.set(lerp(cp.x, 3.5, w), lerp(cp.y, 4.7, w) - (hit ? Math.exp(-hit * 6) * Math.sin(hit * 14) * .5 : 0), (hit ? Z1 : z) + lerp(cp.z, -9.6, w) - lag * (hit ? Math.exp(-hit * 8) : 1) + lurch);
      const f = hit ? smooth(hit / .35) : 0; cam.l.set(lerp(0, 0, f), lerp(lerp(2.3, 1.6, w), j.root.position.y + .3, f), Math.max(6, (hit ? Z1 : z) + lerp(6, 13, w)) * (1 - f) + zj * f); cam.fov = lerp(cf, 66, smooth(q)) - (hit ? (1 - Math.exp(-hit * 5)) * 12 : 0); cam.roll = hit ? Math.exp(-hit * 6) * Math.sin(hit * 17) * .05 : 0; if (!hit) X.sl.set(smooth((q - .12) / .5) * .6, 0, '#fff');
    });
    A.unloop('wind', .3); day.ram.position.z = 0;
  }
  X.flash('#ffffff', 1, .4); if (!X.skipping) A.sfx('splash', .8, .8); cam.roll = 0; fl.kill(); crew(); X.sl.set(0); H.g.remove(j.root); j.lid = true; j.open = 0; j.pilot.root.visible = true; X.skipHit();
}

// ======================= INTERCEPTION FLIGHT =======================
export async function flight(X) {
  const { k, cam, ui, fx, e } = X; X.mood('valley'); const V = X.valley ??= W.buildValley(); const dome = X.dome('day', { vTop: .5, y: -30 }); X.use(V.g, dome); const j = X.jet ??= makeHawk(X); X.root.add(j.root); j.root.scale.setScalar(1.7); j.fly(); let z = 30, px = 0, py = 14, vx = 0, vy = 0, t = 0, cd = 0, hurt = 0, inv = 0, got = 0, kills = 0; const mid = z => { const w = z / W.VPER * PI * 2; return (Math.sin(w * 2) * 14 + Math.sin(w * 3 + 1) * 8) * .8; }; const fl = burners(X, j, j.b.nac, [[.175, .035, -.43], [-.175, .035, -.43]], { len: 1.1, w: .085 }), N = X.swallow ??= makeSwallow(X), nf = burners(X, N, N.root, N.flameAt, { len: 2.4, w: .28 }); X.root.add(N.root); N.root.scale.setScalar(.66); N.root.visible = false; N.carry(false); const nz = { on: 0, x: 9, y: 26, z: -40, vx: 0, cd: 0, tg: null, n: 0, roll: 0 };
  e.post.fade = 0; // burst through the waterfall
  const wf = W.waterfall(70, 80); wf.position.set(mid(30), 26, 34); X.root.add(wf); wf.material.uniforms.uOpen.value = 0; V.set(0); j.root.position.set(mid(30), 16, 10); cam.cut([mid(60) + 5, 15, 74], [mid(34), 17, 30], 44); ui.launchHud('ホークバイバー発進', 'Stage 3 · Intercept the saucers'); await k.wait(.3); A.sfx('splash', 1.1); fx.dust(v3(mid(34), 17, 36), 12, 4, '#eafaff', .9, 6); k.tween(.5, q => { wf.material.uniforms.uOpen.value = q * .32; }); k.tween(1.1, q => { j.root.position.set(lerp(mid(30), mid(95), q), lerp(16, 15, q), lerp(20, 100, q)); }, 'lin'); await k.wait(.45); cam.move([mid(60) + 3, 14, 70], [mid(110), 16, 120], .6, 'io', 54); await k.wait(.6);
  z = 100; ui.say('nagisa', 'Riki! Enemy saucers dead ahead!', 'o2', { jp: 'リキ！前方に敵円盤！', radio: true, min: 1.6 }).then(() => X.skipping || ui.say('pilot', 'Out of my way!', 'h6', { jp: 'じゃまだ！どけえっ！', radio: true, min: 1 })).then(() => k.until(() => t > 6.2 || X.skipping)).then(() => { if (X.skipping || t > D) return; nz.on = 1; nz.z = -34; A.sfx('jet', .7, 1.35); return ui.say('nagp', `Swallow Vyber, joining up! Let's go, Riki!`, 'o10', { jp: 'スワローバイバー、合流！いくわよ、リキ！', radio: true, min: 1.6 }); }).then(() => k.until(() => nz.n > 1 || t > 18 || X.skipping)).then(() => X.skipping || t > D - 2 || ui.say('nagp', 'Got one! Keep up!', 'o11', { jp: 'もらった！遅れないで！', radio: true, min: 1 })); ui.hint('<b>ARROWS</b> FLY &nbsp; <b>SPACE</b> PHOTON VULCAN', true); k.wait(4.5).then(() => ui.hint());
  const foes = [], shots = [], balls = [], rings = []; const plan = [[1, 'v', 3], [3.6, 'r'], [5.2, 'l', 4], [8.0, 'r'], [9.4, 'c', 5], [12.6, 'r'], [13.6, 'v', 5], [16.2, 'r'], [17.2, 'l', 5], [19.6, 'r'], [20.4, 'c', 6]]; let total = 0; plan.forEach(p => total += p[1] === 'r' ? 1 : p[2]); const D = 25; let pi = 0; X.saucers ??= []; const mkF = () => { const f = X.saucers.find(s => !s.used) ?? (() => { const s = buildSaucer(); X.saucers.push(s); return s; })(); f.used = true; f.root.visible = true; X.root.add(f.root); f.root.scale.setScalar(1.9); f.kit.each(u => u.uTintC.value.setRGB(1.5, 1.3, 1.5)); return f; }; X.saucers.forEach(s => s.used = false);
  // gun sight ahead of the nose, brackets around whatever the vulcans would pick
  let aimT = null; const prj = p => { const q = p.clone().project(e.cam); return [(q.x + 1) / 2, (1 - q.y) / 2, q.z]; }, sight = ui.layer((g, _, W2, H2, u) => { if (!j.root.visible || X.skipping) return; const col = aimT ? HUD.red : HUD.amber, a = prj(v3(mid(z + 46) + px, py, z + 46)); cross(g, a[0] * W2, a[1] * H2, u * 3.4, u * .42, col); if (aimT && !aimT.dead) { const b = prj(aimT.f.root.position), s = Math.max(u * 3.2, u * 420 / Math.max(20, aimT.z - z)); corners(g, b[0] * W2, b[1] * H2, s, u * .42, col); } });
  const ballMat = () => fx.glow(v3(), 2.6, '#a8ff50', 0, 1.3); const jp = v3();
  await k.until(() => t > D || X.skipping, (_, __, dt) => {
    t += dt; const spd = 74; z += spd * dt; V.set(z); dome.position.set(mid(z), -30, z); let ax = -X.in.ax, ay = X.in.ay; if (AUTO) { const r = rings.find(r => !r.done && r.z > z + 4), f = foes.filter(f => !f.dead && f.z > z + 12).sort((a, b) => a.z - b.z)[0], q = r && r.z < z + 90 ? r : f; if (q) { ax = clamp((q.x - px) * .4 - vx * .05, -1, 1); ay = clamp((q.y - py) * .4 - vy * .05, -1, 1); } }
    vx = lerp(vx, ax * 21, 1 - Math.exp(-dt * 6)); vy = lerp(vy, ay * 16, 1 - Math.exp(-dt * 6)); px = clamp(px + vx * dt, -12, 12); py = clamp(py + vy * dt, 5, 22); jp.set(mid(z) + px, py, z); j.root.position.copy(jp); const hd = Math.atan2(mid(z + 6) - mid(z), 6); j.root.rotation.set(-vy * .022, hd + vx * .012, -vx * .045 + (hurt > 0 ? Math.sin(t * 40) * .3 * hurt : 0)); hurt = Math.max(0, hurt - dt); inv -= dt; j.root.visible = !(inv > 0 && Math.floor(t * 16) % 2);
    // spawn
    while (pi < plan.length && plan[pi][0] < t) { const [, ty, n] = plan[pi++]; const Z = z + 170; if (ty === 'r') { const m = holoRing(2.7, { near: 6 }); fx.root.add(m); rings.push({ m, x: rnd(-8, 8), y: rnd(8, 18), z: z + 150 }); } else for (let i = 0; i < n; i++) { const f = mkF(); foes.push({ f, ty, i, n, bx: ty === 'v' ? (i - (n - 1) / 2) * 5 : ty === 'l' ? -9 + i * 4.5 : Math.cos(i / n * 6.28) * 6, by: ty === 'v' ? 13 + Math.abs(i - (n - 1) / 2) * 1.8 : ty === 'l' ? 8 + i * 2.2 : 13 + Math.sin(i / n * 6.28) * 5, z: Z + (ty === 'l' ? i * 9 : 0), a: 0, cd: rnd(1.2, 2.6) }); } }
    for (const r of rings) { if (r.done) continue; r.m.position.set(mid(r.z) + r.x, r.y, r.z); r.m.rotation.z += dt * 1.5; if (r.z < z + 1) { r.done = 1; if (Math.hypot(r.x - px, r.y - py) < 3.1) { got++; X.sync += .30 / total * 1.3; ui.setSync(X.sync, 1); A.sfx('ring'); fx.ring(jp.clone().add(v3(0, 0, 8)), 5, '#ffe89a', .4, { flat: false }); fx.glint(jp.clone().add(v3(0, 1, 6)), 5, '#ffe070'); } unholo(r.m); } }
    for (const f of foes) { if (f.dead) continue; f.a += dt; f.z += (spd - 44) * dt; const w = f.ty === 'c' ? f.a * 1.6 : 0; f.x = f.ty === 'c' ? Math.cos(f.i / f.n * 6.28 + w) * 7 : f.bx + Math.sin(f.a * 2 + f.i) * 2; f.y = f.ty === 'c' ? 13 + Math.sin(f.i / f.n * 6.28 + w) * 5 : f.by + Math.cos(f.a * 2.4 + f.i) * 1.2; f.f.root.position.set(mid(f.z) + f.x, f.y, f.z); f.f.root.rotation.z = Math.sin(f.a * 2 + f.i) * .35; f.f.root.rotation.x = .25; f.f.b.ring.rotation.y += dt * 4; f.cd -= dt; if (f.cd < 0 && f.z > z + 45 && balls.length < 5) { f.cd = 3; const m = fx.glow(f.f.root.position, 3, '#a8ff50', 0, 1.6); balls.push({ m, p: f.f.root.position.clone(), v: v3(0, 0, 0), tx: px, ty: py, z0: f.z, x0: f.x, y0: f.y, z: f.z }); A.sfx('laser', .35, .6); } if (f.z < z - 6 || (Math.abs(f.z - z) < 2.2 && Math.hypot(f.x - px, f.y - py) < 2.4)) { const col = f.z >= z - 2.5; f.dead = 1; f.f.root.visible = false; if (col && inv <= 0) hit(f.f.root.position); } }
    for (const b of balls) { if (b.dead) continue; b.z += (spd - 105) * dt; const q = clamp((b.z0 - b.z) / Math.max(1, b.z0 - z - 0)); const kx = clamp((b.z0 - b.z) / Math.max(1, (b.z0 - b.z) + (b.z - z))); b.m.position.set(mid(b.z) + lerp(b.x0, b.tx, kx), lerp(b.y0, b.ty, kx), b.z); b.m.scale.setScalar(3 + Math.sin(t * 40) * .5); if (b.z < z + 1) { b.dead = 1; if (Math.hypot(b.tx - px, b.ty - py) < 1.7 && inv <= 0) hit(jp); b.m.parent?.remove(b.m); } }
    for (let i = balls.length - 1; i >= 0; i--) if (balls[i].dead) balls.splice(i, 1);
    // vulcan with gentle homing
    cd -= dt; let tg = null, bd = 5.5; for (const f of foes) if (!f.dead && f.z > z + 8 && f.z < z + 150) { const d = Math.hypot(f.x - px, f.y - py) + (f.z - z) * .01; if (d < bd) { bd = d; tg = f; } } aimT = tg; if ((X.in.held('ok') || AUTO) && cd <= 0) { cd = .13; A.sfx('laser', .32); for (const s of [-1, 1]) { const m = fx.mesh(new THREE.BoxGeometry(.16, .16, 6), fxMaterial('void main(){ o=vec4(1.,.85,.4,1.)*vec4(1.6,1.3,.8,1.); }')); shots.push({ m, x: px + s * .9, y: py - .1, z: z + 4, tg, l: 0 }); } }
    for (const s of shots) { s.z += (spd + 190) * dt; s.l += dt; if (s.tg && !s.tg.dead) { const q = 1 - Math.exp(-dt * 9); s.x = lerp(s.x, s.tg.x, q); s.y = lerp(s.y, s.tg.y, q); } s.m.position.set(mid(s.z) + s.x, s.y, s.z); for (const f of foes) if (!f.dead && Math.abs(f.z - s.z) < 5 && Math.hypot(f.x - s.x, f.y - s.y) < 2.3) { s.l = 9; kills++; kill(f); break; } if (s.l > .8) { s.m.parent?.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); s.dead = 1; } } for (let i = shots.length - 1; i >= 0; i--) if (shots[i].dead) shots.splice(i, 1);
    // Nagisa: sweeps in over his shoulder, then keeps station ahead and picks her own targets
    if (nz.on) { N.root.visible = true; const wx = clamp(px * -.55 + (nz.tg && !nz.tg.dead ? (nz.tg.x - px) * .35 : 0), -11, 11) + (px >= 0 ? -5 : 5), q = 1 - Math.exp(-dt * 1.6), ox = nz.x; nz.x = lerp(nz.x, wx, q); nz.vx = lerp(nz.vx, (nz.x - ox) / Math.max(dt, .001), .15); nz.y = lerp(nz.y, clamp(py + 4.5, 12, 24), q); nz.z = lerp(nz.z, 19 + Math.sin(t * .8) * 3, 1 - Math.exp(-dt * 1.3)); if (nz.z < 8 && nz.z > -20) nz.roll = Math.min(PI * 2, nz.roll + dt * 7); N.root.position.set(mid(z + nz.z) + nz.x, nz.y, z + nz.z); N.root.rotation.set(-.03, hd + nz.vx * .012, -nz.vx * .055 + nz.roll);
      nz.cd -= dt; if (nz.z > 10 && nz.cd < 0) { if (!nz.tg || nz.tg.dead) nz.tg = foes.filter(f => !f.dead && f.z > z + 45 && f.z < z + 120).sort((a, b) => Math.abs(b.x - px) - Math.abs(a.x - px))[0]; if (nz.tg) { nz.cd = 2.6; const f = nz.tg; f.mark = 1; for (let i = 0; i < 6; i++) k.wait(i * .07).then(() => { if (f.dead) return; const a = N.muzzle(i), b = fx.beam(a, a.clone().lerp(f.f.root.position, .96), .16, { col: '#ff7ab0', core: '#ffffff', dur: .07 }); fx.glow(a, 1.6, '#ff9ac0', .1, 1.2); N.recoil(i % 2); A.sfx('laser', .2, 1.35); if (i === 5) { nz.n++; kill(f); } }); } } }
    cam.job++; const cz = z - 9.5; cam.p.lerp(v3(mid(cz) + px * .72, py * .8 + 4.6, cz), 1); cam.l.set(mid(z + 28) + px * .82, py * .88 + 1.6, z + 28); cam.fov = 56; cam.roll = -vx * .0022; X.sl.set(.22, 0, '#ffffff'); wf.visible = false;
  });
  function kill(f) { if (f.dead) return; f.dead = 1; f.f.root.visible = false; X.sync += .30 / total; ui.setSync(X.sync, 1); A.sfx('boom_s', .7, 1.15); const p = f.f.root.position; fx.explosion(p.clone(), 3.6, { dur: .7 }); fx.sparks(p.clone(), 12, '#ffd080', 22, .5, 2); fx.debris(p.clone(), 5, { col: ['#7b3aa0', '#381a5c'], sp: 14, size: .7, floor: -50 }); }
  function hit(p) { hurt = .7; inv = 1.4; e.addShake(1); A.sfx('hit'); A.sfx('boom_s', .7); fx.explosion(p.clone(), 1.8, { dur: .5 }); X.sync = Math.max(0, X.sync - .02); ui.setSync(X.sync); X.flash('#ff4020', .35, .25); }
  X.skipHit(); sight.off(); rings.forEach(r => unholo(r.m)); j.root.visible = true; X.sl.set(0); cam.roll = 0; ui.hint(); foes.forEach(f => f.f.root.visible = false); balls.forEach(b => b.m.parent?.remove(b.m)); shots.forEach(s => s.m.parent?.remove(s.m)); X.kills = kills; j.root.rotation.set(0, 0, 0);
  // Nagisa stays with the stragglers; he peels away. The valley keeps rushing by: everything is placed relative to z, which never stops.
  // One move: the camera slides past Nagisa, looks back at the two of them, then follows Riki up and over.
  if (!X.skipping) {
    const n0 = N.root.position, two = nz.on, nx = two ? n0.x - mid(n0.z) : px, ny = two ? n0.y : py, nd = two ? n0.z - z : 12, s0 = nx > px ? -1 : 1, L0 = G.uLight.value.clone(), L1 = v3(s0 * .5, .75, .6).normalize(), at = (x, y, d) => v3(mid(z + d) + x, y, z + d), rx = lerp(nx + s0 * 8, nx * .4 + s0 * 8, .5);
    const cpA = [px * .72, py * .8 + 4.6, -9.5], clA = [px * .82, py * .88 + 1.6, 28], cpB = [nx + s0 * 4.2, ny + 1.5, nd + 9], clB = [nx + s0 * 2.4, ny - 1.0, nd - 6]; let u = 0, up = -1, told = false, fd = null; const w = two ? ui.say('nagp', 'The sky is clear! Go, Riki!', 'o12', { jp: '空は片づいた！行って、リキ！', radio: true, min: 1 }) : k.wait(.2); w.then(() => { told = true; });
    await k.until(() => up > 1.36 || X.skipping, (_, __, dt) => {
      u += dt; z += 74 * dt; if (up < 0 && (two ? u > 2.7 && (told || u > 4) : u > .3)) { up = 0; A.sfx('whoosh', 1, .9); A.sfx('jet', .8, 1.2); } if (up >= 0) up += dt; if (up > 1.1 && !fd) fd = X.fade(1, .22);
      const q = two ? ease.io(clamp(u / 1.25)) : 0, c = clamp(up / 1.35), c2 = c * c, hd = Math.atan2(mid(z + 6) - mid(z), 6), bank = Math.atan2(mid(z + 14) - 2 * mid(z) + mid(z - 14), 14) * -1.4;
      V.set(z - 170 * smooth(q * 1.6) * (1 - smooth(c * 1.4 - .3))); dome.position.set(mid(z), -30, z); G.uLight.value.lerpVectors(L0, L1, q).normalize();
      if (two) { const wag = Math.sin(clamp((u - 1.35) / 1.3) * PI * 2) * .5; N.root.position.copy(at(nx + Math.sin(u * 1.7) * .5, ny + Math.sin(u * 2.3) * .45, nd + Math.sin(u * 1.1) * .8)); N.root.rotation.set(Math.cos(u * 2.3) * -.03, hd, bank + wag); }
      const x = lerp(px, two ? rx : px, q), y = lerp(py, two ? ny - 2.2 : py, q), dz = lerp(0, two ? nd - 9 : 0, q); j.root.position.copy(at(x + s0 * c2 * 7 + Math.sin(u * 1.4 + 1) * .5 * q, y + Math.sin(u * 2 + 2) * .4 * q + c2 * 30, dz + c2 * 74)); j.root.rotation.set(-smooth(c * 1.5) * .75, hd, bank - s0 * smooth(c * 1.2) * 1.1 + s0 * Math.sin(clamp((u - 1.9) / .7) * PI) * .3);
      // past her wing on the outside, turning back; then up after him
      const side = Math.sin(q * PI) * s0 * 7, lk = smooth(clamp(q * 1.5)), P = at(lerp(cpA[0], cpB[0], q) + side, lerp(cpA[1], cpB[1], q) + Math.sin(q * PI) * 1.2, lerp(cpA[2], cpB[2], q) + Math.max(0, u - 1.25) * .5), T = at(lerp(clA[0], clB[0], lk), lerp(clA[1], clB[1], lk), lerp(clA[2], clB[2], lk)); if (up >= 0) T.lerp(j.root.position, smooth(c * 2.6));
      cam.job++; cam.follow = null; cam.p.copy(P); cam.l.copy(T); cam.fov = lerp(56, 52, q) + c * 8; cam.roll = 0; X.sl.set(.16 + c * .3, 0, '#ffffff');
    });
    X.sl.set(0);
  }
  await X.fade(1, .12); fl.kill(); nf.kill(); X.root.remove(N.root); N.root.rotation.set(0, 0, 0);
}

// ======================= VYBER ON! =======================
export async function docking(X) {
  const { k, cam, ui, fx, e } = X; X.mood('day'); const L = X.lake ??= W.buildLake(); X.use(L.g, X.dome('day', { vTop: .46, y: -30, rot: 2.2 })); const v = X.vyber ??= makeVyber(X); v.reset(); v.root.visible = true; v.root.rotation.set(0, 0, 0); v.root.scale.setScalar(1); v.wings(0); X.actor(v); v.dock(false); v.rig.idle = 0; v.rig.set(mix(VP.stand, { neck: [.14, 0, 0] })); v.eyes(0); L.b.plat.add(v.root); v.root.position.set(0, .02, 0); L.b.plat.position.y = -14; L.b.hL.position.x = L.b.hR.position.x = 0; L.cur.visible = false; const j = X.jet ??= makeHawk(X); j.fly(); j.root.visible = false; j.root.scale.setScalar(.736); e.shadowSize = 14; e.shadowFocus.set(0, 5, 0);
  await X.cine(async () => {
    ui.launchHud(); cam.cut([24, 13, 34], [0, 2, 0], 44); X.fade(0, .15); cam.move([19, 9, 28], [0, 1, 0], 2.2, 'io'); ui.say('prof', 'Excellent! Now raising Vyber 5!', 'p2', { jp: 'よし！バイバー・ファイブを上昇させるぞ！', radio: true, min: 2 }); await k.wait(.7); A.sfx('dock'); A.sfx('splash', 1); L.cur.visible = true; e.addShake(.5); k.tween(1.3, q => { L.b.hL.position.x = q * 9.2; L.b.hR.position.x = -q * 9.2; }, 'io'); for (let i = 0; i < 5; i++) fx.dust(v3(Math.cos(i) * 9, .5, Math.sin(i) * 9), 4, 2.4, '#e4f6ff', 1.2, 4); await k.wait(1.5);
    A.sfx('servo', 1, .6); cam.cut([5.5, 1.6, 15], [0, 2.5, 0], 50); k.tween(3.0, q => { L.b.plat.position.y = lerp(-14, 0, q); }, 'io'); e.shake = .25; cam.move([4.5, 1.4, 14], [0, 6.2, 0], 3.0, 'io'); await k.wait(1.55); cam.cut([-2.4, -1.5, 6.6], [0, 1.2, 0], 42); cam.move([-1.8, 8.6, 6.6], [0, 8.6, 0], 1.5, 'io'); await k.wait(1.55); A.sfx('clunk', 1.2); e.addShake(.8); fx.dust(v3(0, .2, 0), 8, 2.2, '#e4f6ff', 1, 7);
    cam.cut([3.2, 1.0, 12.5], [0, 6, 0], 52, .05); cam.move([-3.2, 1.0, 12.5], [0, 6.2, 0], 1.7, 'lin'); await k.wait(1.6);
  });
  // ---- one take, flown by hand: out of the waterfall, over the giant, down into the head (dive.js), and round to the cockpit (dock.js)
  e.post.fade = 0; L.b.plat.position.y = 0; L.b.hL.position.x = 9.2; L.b.hR.position.x = -9.2; X.root.add(j.root); const fl = burners(X, j, j.b.nac, [[.175, .035, -.43], [-.175, .035, -.43]], { len: 1.1, w: .085 }), lt = G.uLight.value.clone(); ui.launchHud('合体アプローチ', 'Stage 4 · Dock with Vyber 5'); ui.setSync(X.sync); A.loop('jet', .4, 1.1);
  X.canSkip = true; const got = X.skipping ? null : await diveIn(X, v, j, fl, () => ui.yell({ set: 'cutA', jp: 'バイバー|オン!!', en: 'VYBER ON!!' }));
  X.canSkip = false; X.skipHit(); if (!got) { cam.up = null; G.uLight.value.copy(lt); }
  await X.cine(async () => {
    ui.launchHud(); fl.kill(); A.unloop('jet', .1); X.root.remove(j.root); if (got) { ui.showGrade(got === 'perfect' ? 'perfect' : 'good', got === 'perfect' ? 'PERFECT DOCKING!!' : 'DOCKED!'); await dockFilm(X, v, lt); }
    // strength floods the body
    X.mood('day'); X.use(L.g, X.dome('day', { vTop: .46, y: -30, rot: 2.2 })); X.actor(v); v.reset(); v.root.visible = true; v.root.rotation.set(0, 0, 0); L.b.plat.add(v.root); v.root.position.set(0, .02, 0); v.rig.idle = 0;
    X.bd.show('#200a3a', '#c41c1c', '#ffd23a', { mode: 1, c: [0, .1] }); v.rig.set(VP.stand); v.rig.jit = .03; cam.cut([-5.6, 4.0, 11], [-.5, 6.5, .2], 46); v.rig.to(mix(VP.stand, { elR: [-1.5, 0, 0], elL: [-1.5, 0, 0], shR: [-.3, 0, -.3] }), .35, 'back'); A.sfx('clang', .8); await k.wait(.5); cam.cut([0, 3.2, 12.5], [0, 6.2, 0], 50); v.rig.to(VP.crossed, .22); await k.wait(.42); v.rig.jit = 0; v.rig.to(VP.roar, .2, 'back'); v.chestGlow(1); k.tween(.8, q => v.chestGlow(1 - q)); A.sfx('power', 1); A.sfx('boom_s', .8); e.addShake(1); X.flash('#ffffff', .8, .3); fx.ring(v3(0, 6.5, 0), 12, '#fff0b0', .7, { flat: false }); cam.move([0, 2.6, 15], [0, 6.2, 0], .8, 'out'); await k.wait(.75);
    await ui.cutin({ set: 'cutB', jp: 'バイバー|5!!', en: 'VYBER FIVE!!', vo: 'h8', cols: ['#ffffff', '#8fd0ff', '#2f6cff', '#ffd23a'], base: ['#ffffff', '#3f8cff', '#101a78'], qte: false, fill: ['#ffffff', '#ffd23a'], ex: '#1a2a9c', dur: 2.6 });
    // blast off
    X.bd.hide(); v.rig.set(VP.kneel); k.tween(.45, q => v.wings(q), 'back'); A.sfx('servo', 1, 1.5); cam.cut([6, 1.6, 13], [0, 5, 0], 50); await k.wait(.5); A.sfx('launch', 1.3); v.rig.to(VP.fly, .2); v.jets(1.3); const f1 = burners(X, v, v.b.chest, v.jetPts, { len: 6.5, w: .55 }); L.g.attach(v.root); e.addShake(1.3); for (let i = 0; i < 3; i++) fx.dust(v3(0, .5, 0), 8, 4, '#f2fbff', 1.4, 9); X.sl.set(.8, 1, '#ffffff', 1.57); v.root.rotation.x = -1.0; k.tween(1.1, q => { v.root.position.set(0, q * 60, q * 6); }, 'in2'); cam.move([5, 1.6, 12], [0, 40, 4], .9, 'in2'); await k.wait(.95); X.sl.set(0); await X.fade(1, .15); f1.kill();
  }); fl.kill(); A.unloop('jet'); ui.launchHud(); v.root.parent?.remove(v.root); v.reset(); X.sl.set(0);
}
