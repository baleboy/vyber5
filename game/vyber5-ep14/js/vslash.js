// The final blow: two strokes that make a V, while Goro holds the beast down.
// One flight again: out of the cloud and straight into the first stroke, down through its chest; feet on the ground at the point of the V; and up through its hips.
// The same hand for both: hold to charge the blade, and let go as the beast strikes. First its scythe, then its tail. Before its blade flashes is too early.
import { v3, clamp, lerp, smooth } from './engine.js';
import { VP, EP, DPOSE, mix } from './cast.js';
import { A } from './audio.js';
import { AUTO, rnd } from './core.js';
import { pointer, jetsOf, DIVE, KNEEL, ROAD } from './finish.js';
const PI = Math.PI, damp = (a, b, r, dt) => lerp(a, b, 1 - Math.exp(-dt * r)), ANG = 1.0, CC = Math.cos(ANG), SS = Math.sin(ANG);
// the V itself: its point, and the normals of its two arms, both towards the inside
export const VEE = { p: v3(14, 1.4, 0), a: [v3(-CC, SS, 0), v3(CC, SS, 0)], n: [v3(SS, CC, 0), v3(-SS, CC, 0)] };
// the burning line on its hide: r1 = how far down the first arm has got (from the top), r2 = how far up the second
export const scar = (beasts, r1, r2, heat = 1) => { for (const m of beasts) m.kit.mats.forEach(q => { q.uniforms.uSeam.value.set(VEE.p.x, VEE.p.y, CC, SS); q.uniforms.uSeamR.value.set(r1, r2, heat); }); };

const tail = (up, side, tip = up, bend = side) => Object.fromEntries(Array.from({ length: 10 }, (_, i) => ['t' + i, i < 5 ? [up, side, 0] : [tip, bend, 0]])); // how far it curls up and to the near side: first half, second half
const arm = (o, p) => ({ ...o, c0R: p.c0R, c1R: p.c1R, c2R: p.c2R });
const HELD = EP.pinned, RAISE = arm(mix(HELD, { jaw: [.9, 0, 0], n0: [-.6, .2, 0], n1: [-.2, .1, 0] }), EP.wind), SWING = arm(RAISE, EP.slash), FLINCH = mix(HELD, { jaw: [.95, 0, 0], n0: [-.75, -.2, 0], n1: [-.4, -.1, 0], head: [-.3, .2, .2] });
const TAIL_UP = mix(FLINCH, tail(.3, -.2, -.1, .2)), TAIL_SHY = mix(FLINCH, tail(.17, -.09, .3)), TAIL_HIT = mix(FLINCH, tail(.35, -.45, -.05, .15));
const COIL_AIR = mix(DIVE, { shR: [-2.5, 0, -.5], elR: [-.5, 0, 0], shL: [-2.3, 0, .1], elL: [-.9, 0, -.4], waist: [0, -.25, 0] }), CUT_AIR = mix(DIVE, { shR: [-.7, 0, .5], elR: [-.1, 0, 0], shL: [-.5, 0, -.1], elL: [-.6, 0, -.3], waist: [.1, .5, 0], neck: [-.7, -.2, 0] });
const LOW = mix(KNEEL, { p: [0, -2.9, .3], hips: [.75, 0, 0], hipL: [-1.9, .2, .4], knL: [2.0, 0, 0], anL: [-.75, 0, -.3], hipR: [-.55, -.2, -.45], knR: [1.7, 0, 0], anR: [-1.1, 0, .3], waist: [.25, -.5, 0], chest: [.2, -.35, 0], neck: [-1.1, .4, 0], shR: [.6, -.3, -.6], elR: [-.3, 0, 0], shL: [-.4, -.4, -.3], elL: [-1.2, 0, -.4] }), RISE = mix(VP.fly, { air: 1, shR: [-2.9, 0, -.2], elR: [-.1, 0, 0], neck: [-.6, 0, 0] });

export async function vSlash(X, { V, M, D, sword, aim, FI, say = () => { }, onInk = () => { } }) {
  const { k, cam, ui, fx, e } = X, over = () => X.skipping, hands = bot => X.testHands ? X.testHands(bot) : AUTO ? bot() : { held: X.in.held('ok') }, { point, sweep } = pointer(X, aim), P = VEE.p, EX = P.x, ZV = 5.4, FX = EX - 3.2; // where his feet come down
  const base = v3(EX, 4.9, 0), c = v3(), off = v3(), T = v3(), U = v3(), side = { p: v3(EX - 1, 6.4, 27), l: v3(EX - .5, 7.6, 0) };
  // him on one arm of the V: gap = how far his chest is from its point, up = 1 on the second arm, w = how upright he is
  const put = (gap, up = 0, z = 0, bank = 0, w = 0, lift = 0) => { const a = VEE.a[up], pit = up ? -ANG : ANG; T.copy(a).multiplyScalar(up ? 1 : -1); U.set(-T.y, T.x, 0); V.root.rotation.set((pit + .1) * (1 - w), PI / 2, bank); V.root.updateWorldMatrix(true, true); off.copy(V.b.chest.getWorldPosition(v3())).sub(V.root.position); c.copy(base).addScaledVector(a, gap).addScaledVector(U, lift); c.z = z; V.root.position.copy(c).sub(off); if (w) V.root.position.lerp(v3(FX, 0, z), w); };
  // behind him, but to one side and well above his back, so that what he is diving at stays in clear view
  const behind = (dt, back = 17, r = 9) => { const q = 1 - Math.exp(-dt * r); cam.p.lerp(v3().copy(c).addScaledVector(T, -back).addScaledVector(U, 8.2).add(v3(0, 0, -2.6)), q); cam.l.lerp(v3().copy(c).addScaledVector(T, 30).addScaledVector(U, -3.4).add(v3(0, 0, .6)), q); };
  let gap = 168;
  // the two of them at the other end of it: it heaves, Goro hangs on
  let strain = 0, ac = 0, slip = 0; const hold = k.every((_, __, dt) => { strain += dt; ac -= dt; const h = Math.sin(strain * 9) * .14 + Math.sin(strain * 23) * .07; M.root.position.x = EX + h + slip * .2; D.root.position.x = EX - 12.5 + h * .7 - slip; if (ac < 0) { ac = rnd(.1, .3); fx.sparks(D.claw(rnd() > .5 ? 'L' : 'R'), 5, '#ffd070', 12, .35, 1); fx.dust(v3(D.root.position.x - 4, .3, rnd(-3, 2)), 1, 2.2, '#c09a84', .7, 2); } });
  M.root.visible = D.root.visible = V.root.visible = true; M.root.position.set(EX, 0, 0); M.root.rotation.set(0, -PI / 2, 0); M.rig.set(HELD); M.core(1.4); M.rig.jit = .05; D.root.rotation.order = 'YXZ'; D.root.position.set(EX - 12.5, 0, -.6); D.root.rotation.set(0, PI / 2 + .04, 0); D.rig.set(DPOSE.grip); D.speed = 9; D.spin = 20; D.bump = .8; scar([M], 99, 0, 0);
  V.root.rotation.order = 'YXZ'; V.air = true; V.wings(1); V.rig.set(DIVE); V.jets(1.3); let f = jetsOf(X, V, 5); cam.job++; cam.follow = null; cam.up = null; cam.roll = 0;
  const glow = fx.glow(v3(), 9, '#9fd8ff', 0, 0), shine = (p, dt) => { glow.position.copy(sword.root.localToWorld(v3(0, 5, 0))); glow.scale.setScalar(7 + p * 3); glow.material.uniforms.uA.value = p * (.42 + Math.sin(k.t * 22) * .08); if (p > .1 && rnd() < dt * 14) fx.sparks(sword.root.localToWorld(v3(0, rnd(2, 8), 0)), 2, '#bfe8ff', 5, .3, .6); };
  const quit = () => { hold(); f?.kill(); glow.parent?.remove(glow); X.sl.set(0); X.ask = null; ui.hint(); k.scale = 1; V.jets(0); M.rig.jit = 0; A.unloop('wind', .2); };
  const smack = p => { X.impact(.1); A.sfx('hit', 1.3); A.sfx('boom_s', .9); e.addShake(1.7); fx.explosion(p, 3.4, { dur: .5 }); fx.sparks(p, 24, '#ffd080', 22, .5, 1.8); V.kit.each(u => u.uHit.value = .8); k.wait(.09).then(() => V.kit.each(u => u.uHit.value = 0)); };
  const clash = p => { X.impact(.08); A.sfx('clang', 1.5, .9); A.sfx('hit', .8); e.addShake(1.2); fx.glint(p, 10, '#fff', .4); fx.sparks(p, 40, '#ffe08a', 26, .6, 1.8); };
  // ink: two or three drawings of it, black on white, with the cut so far burning through them
  const ink = async (arms, hold1, seen) => {
    V.root.visible = seen; const all = [V, M, D, sword]; X.back('#fff8e8', '#ffffff', '#ffffff', { mode: 1 }); for (const q of all) q.kit.each(u => u.uTintC.value.set('#0a0406')); M.core(0); M.eyes(0); glow.visible = false; const bs = arms.map(i => { const a = VEE.a[i], far = P.clone().addScaledVector(a, 26).setZ(8), pt = P.clone().setZ(8), b = i ? fx.beam(pt, far, .8, { col: '#ff3a20', core: '#fff' }) : fx.beam(far, pt, .8, { col: '#ff3a20', core: '#fff' }); if (i === arms.at(-1)) b.tick = q => { b.head = clamp(q / .1) * 1.02; }; return b; });
    await k.wait(hold1); e.post.invert = 1; await k.wait(.1); e.post.invert = 0; await k.wait(.1); e.post.invert = 1; await k.wait(.06); e.post.invert = 0; X.unback(); bs.forEach(b => b.end()); for (const q of all) q.kit.each(u => u.uTintC.value.set('#fff')); D.kit.each(u => u.uTintC.value.set('#b8a8a4')); M.core(1.4); M.eyes(1); glow.visible = V.root.visible = true;
  };
  // hold, wait, let go: gives 'perfect' | 'good' | 'early' | 'late'. st() tells how far the beast has got: 0 nothing yet, 1 raising it, 2 it has flashed and is coming; near() = 0..1 through that
  const judge = (C, held, st, near, dt) => { if (held && !C.was) { C.was = true; C.onHold(); A.sfx('servo', 1, .8); A.sfx('charge', .5, 1.5); } if (C.was) C.power = Math.min(1, C.power + dt / .55); if (C.was && !held) { C.was = false; if (st === 2 && C.power > .3) return near > .3 ? 'perfect' : 'good'; if (st === 1 && C.power > .3) return 'early'; C.power = 0; C.onDrop(); } return near >= 1 ? 'late' : null; };
  const grades = [], word = X.in.touch ? '<b>HOLD</b>' : 'HOLD <b>SPACE</b>';

  // ---- the first arm: down
  let tries = 0, res = null; A.sfx('jet', 1.1, 1.3); A.loop('wind', .7, 1.1); point([-.3, .9, .3], [0, 0, 1]); put(gap); behind(1, 17, 99); cam.fov = 62; say('hold'); ui.hint(`${word} CHARGE — LET GO AS THE SCYTHE COMES DOWN`, true); if (!AUTO) X.in.hits.clear();
  while (!over()) {
    tries++; res = null; const help = tries > 3; let st = 0, flash = rnd(26, 33), fake = tries === 1 ? rnd() < .5 : rnd() < .35, z = 0; const C = { power: 0, was: false, onHold: () => { V.rig.to(COIL_AIR, .22, 'out'); sweep([-.55, .75, -.35], .22, [0, 0, 1]); }, onDrop: () => { V.rig.to(DIVE, .25); sweep([-.3, .9, .3], .25, [0, 0, 1]); } };
    await k.until(() => res || over(), (_, __, dt) => {
      gap -= 62 * dt; const near = st === 2 ? clamp((flash - gap) / (flash - 10)) : 0, want = gap < 54 ? .34 : 1; k.scale = damp(k.scale, want, 10, Math.max(dt, .016));
      if (st === 0 && gap < 54) { st = 1; M.rig.to(RAISE, .14, 'out'); A.sfx('roar', .9, 1.1); } if (fake && st === 1 && gap < flash + 11) { fake = false; M.rig.to(arm(RAISE, EP.guard), .07, 'out').then(() => st === 1 && M.rig.to(RAISE, .1)); A.sfx('clang', .7, 1.2); e.addShake(.3); }
      if (st === 1 && gap < flash) { st = 2; fx.glint(M.blade(), 15, '#ffffff', .25); A.sfx('sword', 1.1, 1.3); M.rig.to(SWING, .34, 'in2'); }
      const bot = () => ({ held: !(st === 2 && near > .45) }), h = help ? bot() : hands(bot); X.ask = { k: 'hold', on: !(st === 2 && near > .1), st }; res = judge(C, h.held, st, near, dt); z = damp(z, st ? .8 : 0, 3, dt);
      put(gap, 0, z, Math.sin(k.t * 1.7) * .05 - C.power * .12); behind(dt, lerp(17, 14, C.power), 14); shine(C.power, dt); cam.fov = damp(cam.fov, 62 - C.power * 5 - smooth((80 - gap) / 45) * 11, 4, dt); X.sl.set(st ? .16 : .34, 0, '#ffe8d8'); f.set(1 + C.power * .4);
    });
    if (over()) break; k.scale = 1;
    if (res === 'perfect' || res === 'good') { grades.push(help ? 'miss' : tries > 1 ? 'good' : res); break; }
    // thrown back up the way he came, and round for another pass
    const hit = v3(c.x + 3, c.y + 1, c.z + 1); if (res === 'early') { V.rig.to(CUT_AIR, .07, 'out'); sweep([.5, -.6, .3], .08, [0, 0, 1]); M.rig.to(SWING, .07, 'in2'); await k.wait(.07); clash(hit); } else { smack(hit); V.rig.to(mix(VP.hit, { air: 1 }), .07); } if (tries < 3) say(res, 'scythe'); slip = Math.min(1.8, slip + .6); const g0 = gap; M.rig.to(HELD, .5); X.sl.set(0);
    await k.tween(.95, (q, _, dt) => { gap = lerp(g0, 92, q); put(gap, 0, Math.sin(q * PI) * 5, smooth(q) * 2 * PI, 0, Math.sin(q * PI) * 3); behind(dt, 23, 40); shine(0, dt); if (q > .55 && V.rig.target !== DIVE) { V.rig.to(DIVE, .25); sweep([-.3, .9, .3], .25, [0, 0, 1]); A.sfx('jet', 1, 1.4); } }, 'out');
  }
  if (over()) { quit(); return { grade: 'good', tries }; }
  ui.hint(); X.ask = null; if (tries === 1) say('one'); A.sfx('slash', 1.5); A.sfx('jet', 1, 1.6); V.rig.to(CUT_AIR, .1, 'out'); sweep([.62, -.55, .5], .12, [0, 0, 1]); M.rig.to(SWING, .05); { const g0 = gap, a = cam.p.clone(), b = cam.l.clone(), f0 = cam.fov, z0 = c.z; await k.tween(.2, q => { const w = smooth(q); gap = lerp(g0, 6, q); put(gap, 0, lerp(z0, ZV, w), -.5 * w); cam.p.lerpVectors(a, side.p, w); cam.l.lerpVectors(b, side.l, w); cam.fov = lerp(f0, 50, w); X.sl.set(.5 * (1 - q), 0, '#fff'); scar([M], lerp(20, 7, q), 0); }, 'lin'); }
  X.sl.set(0); e.addShake(1); A.sfx('hit', 1.2, .7); await ink([0], .22, false); if (over()) { quit(); return { grade: 'good', tries }; }
  M.rig.to(FLINCH, .12, 'out'); A.sfx('roar', 1.3, .8); { const a = gap; let down = false; await k.tween(.16, q => { gap = lerp(a, 0, q); const w = smooth((q - .3) / .7); put(gap, 0, ZV, -.5 * (1 - w), w); scar([M], lerp(7, 0, q), 0); if (!down && q > .35) { down = true; k.tween(.15, v => V.wings(1 - v)); V.rig.to(LOW, .09, 'out'); sweep([-.45, -.3, .8], .12, [0, 1, 0]); } }, 'lin'); }
  f.kill(); f = null; V.jets(.3); V.air = false; V.root.rotation.set(0, PI / 2, 0); V.root.position.set(FX, 0, ZV); A.sfx('boom_s', 1.3, .8); A.sfx('step', 1.5, .6); e.addShake(1.5); { const g = v3(FX, .3, ZV); fx.debris(g, 22, { col: ROAD, sp: 13, size: .55 }); fx.ring(g, 11, '#ffe0b0', .5); for (let i = 0; i < 9; i++) fx.dust(v3(g.x + rnd(-4, 4), .3, g.z + rnd(-1, 2)), 1, 2.8, '#c09a84', .9, 3); for (let i = 0; i < 5; i++) k.wait(i * .06).then(() => fx.sparks(P.clone().addScaledVector(VEE.a[0], 2 + i * 2).setZ(2.6), 10, '#ffb060', 14, .5, 1.3)); }

  // ---- the second arm: up. He is at the point of the V, low, with the tail over him
  const LO = { p: v3(EX - 5.5, 2.1, 21), l: v3(EX + 2.4, 8.5, 0) }; let n = 0; res = null;
  while (!over()) {
    n++; res = null; const help = n > 3; let t = 0, st = 0, near = 0, flash = rnd(1.15, 1.9) + (n === 1 ? .35 : 0), fake = rnd() < (n === 1 ? .6 : .4) ? flash * .62 : 99; const SW = .8; V.rig.to(LOW, .2); sweep([-.45, -.3, .8], .2, [0, 1, 0]); M.rig.to(TAIL_SHY, .45, 'io'); if (n === 1) { say('two'); ui.hint(`${word} CHARGE AGAIN — LET GO AS THE TAIL COMES DOWN`, true); }
    const C = { power: 0, was: false, onHold: () => { V.rig.to(mix(LOW, { p: [0, -3.2, .3], waist: [.35, -.7, 0], chest: [.2, -.5, 0], shR: [.9, -.4, -.5] }), .25, 'out'); sweep([-.8, -.16, .45], .25, [0, 1, 0]); }, onDrop: () => { V.rig.to(LOW, .2); sweep([-.45, -.3, .8], .2, [0, 1, 0]); } };
    await k.until(() => res || over(), (_, __, dt) => {
      t += dt; if (st === 0 && t > .4) { st = 1; M.rig.to(TAIL_UP, .35, 'back'); A.sfx('servo', .8, .6); A.sfx('whoosh', .7, .6); } if (t > fake && st === 1) { fake = 99; M.rig.to(mix(TAIL_UP, tail(.27, -.27, -.1, .2)), .12, 'out').then(() => st === 1 && M.rig.to(TAIL_UP, .2, 'back')); A.sfx('whoosh', .8, .9); }
      if (st === 1 && t > flash + .4) { st = 2; t = 0; k.scale = .55; ui.hint(); fx.glint(M.b.mace.getWorldPosition(v3()), 15, '#ffffff', .3); A.sfx('sword', 1.1, 1.1); M.rig.to(TAIL_HIT, SW * .6, 'in'); } if (st === 2) near = clamp(t / (SW * .6));
      const bot = () => ({ held: !(st === 2 && near > .45) }), h = help ? bot() : hands(bot); X.ask = { k: 'hold', on: !(st === 2 && near > .1), st }; res = judge(C, h.held, st, near, dt); shine(C.power, dt); V.jets(.3 + C.power); const q = 1 - Math.exp(-dt * 5), w = C.power; cam.p.lerp(v3(LO.p.x + w * 1.6, LO.p.y - w * .7, LO.p.z - w * 1.2), q); cam.l.lerp(LO.l, q); cam.fov = damp(cam.fov, 54 - w * 4, 4, dt); e.addShake(C.power * .02);
    });
    if (over()) break; k.scale = 1; if (res === 'perfect' || res === 'good') { grades.push(help ? 'miss' : n > 1 ? 'good' : res); break; }
    if (res === 'early') { V.rig.to(VP.swordHigh, .08, 'out'); sweep([.5, .8, .3], .08, [0, 0, 1]); M.rig.to(TAIL_HIT, .09, 'in2'); await k.wait(.09); clash(v3(FX + 3, 9, ZV)); } else { M.rig.to(TAIL_HIT, .05, 'in'); await k.wait(.05); smack(v3(FX + 2, 7, ZV)); } V.rig.to(VP.hit, .08); if (n < 3) say(res, 'tail'); slip = Math.min(3, slip + .6); M.rig.to(FLINCH, .5);
    await k.tween(.4, q => { V.root.position.x = FX - 6 * q; }, 'out'); await k.wait(.15); V.rig.to(LOW, .25); await k.tween(.35, q => { V.root.position.x = FX - 6 + 6 * q; });
  }
  if (over()) { quit(); return { grade: 'good', tries: tries + n }; }
  const grade = grades.includes('miss') ? 'miss' : grades.every(g => g === 'perfect') ? 'perfect' : 'good';
  ui.hint(); X.ask = null; A.sfx('slash', 1.6); A.sfx('launch', 1.2); V.air = true; k.tween(.15, v => V.wings(v)); V.jets(1.5); f = jetsOf(X, V, 8); V.rig.to(RISE, .09, 'out'); sweep([.5, .84, .1], .12, [0, 0, 1]); fx.ring(v3(FX, .3, ZV), 12, '#ffe0b0', .5); fx.debris(v3(FX, .3, ZV), 14, { col: ROAD, sp: 13, size: .5 });
  { const a = cam.p.clone(), b = cam.l.clone(), f0 = cam.fov; await k.tween(.2, q => { const w = smooth(q); gap = lerp(0, 15, q); put(gap, 1, ZV, .4 * w, 1 - smooth(q * 3)); cam.p.lerpVectors(a, side.p, w); cam.l.lerpVectors(b, side.l, w); cam.fov = lerp(f0, 54, w); scar([M], 0, lerp(0, 14, q)); }, 'in'); }
  e.addShake(1.4); A.sfx('hit', 1.4, .6); onInk(grade); await ink([0, 1], .46, true); M.rig.to(FLINCH, .1); A.sfx('roar', 1.3, .7); A.sfx('jet', 1.2, 1.5);
  // and away up the sky, with the V burning below him
  for (let i = 0; i < 6; i++) k.wait(i * .07).then(() => fx.sparks(P.clone().addScaledVector(VEE.a[1], 1 + i * 2).setZ(2.6), 12, '#ffb060', 16, .5, 1.4)); await k.tween(.85, (q, _, dt) => { gap = lerp(15, 50, q); put(gap, 1, ZV - q * 3, .4 - q * 1.2); cam.l.lerp(v3(EX + 5, 11, 0), 1 - Math.exp(-dt * 4)); cam.p.lerp(v3(EX - 2, 4.4, 29), 1 - Math.exp(-dt * 4)); scar([M], 0, lerp(14, 30, q)); }, 'out');
  quit(); return { grade, tries: tries + n };
}
