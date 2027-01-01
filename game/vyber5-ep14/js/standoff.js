// STANDOFF, kept for the test bench: one stroke. Settle into the stance, let it come, do not bite on the feints.
import { v3, clamp, lerp, smooth } from './engine.js';
import { VP, EP, mix } from './cast.js';
import { A } from './audio.js';
import { AUTO, rnd } from './core.js';
import { pointer } from './finish.js';
const PI = Math.PI, damp = (a, b, r, dt) => lerp(a, b, 1 - Math.exp(-dt * r));
export const HOMEX = -15, FAR = 25; // where he waits, and where it starts its run

// the beast at a gallop: forelegs together, hind legs together, the spine working between them
const gallop = (ph, base) => { const F = (o, x) => { const s = Math.sin(ph + o), c = Math.cos(ph + o); return x ? [-.1 - .75 * s, .15 + .8 * Math.max(0, c)] : [.05 - .7 * s, .1 + .7 * Math.max(0, c)]; }; const [a, b] = F(0, 1), [c, d] = F(.45, 1), [f, g] = F(PI, 0), [h, i] = F(PI + .4, 0); return { ...base, p: [0, -.1 + .45 * Math.max(0, Math.sin(ph + .8)), 0], body: [.1 * Math.sin(ph + 1.4), 0, 0], fhL: [a, 0, .1], fkL: [b, 0, -.1], fhR: [c, 0, -.1], fkR: [d, 0, .1], rhL: [f, 0, 0], rkL: [g, 0, 0], rhR: [h, 0, 0], rkR: [i, 0, 0] }; };
export const galloping = (X, M) => base => { let ph = 0, acc = 0, last = 0; return (dt, rate) => { ph += dt * rate; acc += dt; if (acc > 1 / 12) { acc %= 1 / 12; M.rig.set(gallop(ph, base)); } const n = Math.floor(ph / PI); if (n !== last) { last = n; A.sfx('step', 1.1, .7); X.e.addShake(.3); const p = M.root.position; X.fx.dust(v3(p.x + rnd(-3, 3), .3, p.z + rnd(-2, 2)), 4, 2.4, '#c09a84', .7, 3); } }; };

export function makeStandoff(X, H) {
  const { k, cam, ui, fx, e } = X, { V, M, sword, aim } = H, over = () => X.skipping, hands = H.hands ?? (bot => AUTO ? { held: false, ...bot() } : { held: X.in.held('ok') }), LAG = H.lag ?? 0, galloper = galloping(X, M), { point, sweep } = pointer(X, aim);
  const EYE = v3(HOMEX - 17, 4.4, 5.6), AIM = v3(HOMEX + 14, 6.4, -1);
  // ---- STANDOFF: one stroke. Settle into the stance, let it come, do not bite on the feints.
  // blade low behind him, weight on the front foot
  const COIL = { p: [0, -.75, .1], hips: [.12, -.75, 0], waist: [.12, -.2, 0], chest: [.14, -.25, 0], neck: [-.2, 1.1, 0], shR: [.35, -.3, -.35], elR: [-.55, 0, .2], shL: [-.55, -.35, -.2], elL: [-1.35, 0, -.4], hipL: [-1.0, .35, .35], knL: [1.05, 0, 0], anL: [-.1, 0, -.25], hipR: [.45, -.3, -.35], knR: [.55, 0, 0], anR: [-.8, 0, .3] }, LOOSE = mix(VP.swordAfter, { neck: [0, -.3, 0] }), REST = [.35, -.62, .5], CUT = [-.42, -.2, .9];
  const hurt = p => { A.sfx('hit', 1.2); A.sfx('boom_s', .9); e.addShake(1.8); fx.explosion(p, 3.6, { dur: .5 }); fx.sparks(p, 22, '#ffd080', 22, .5, 1.8); V.kit.each(u => u.uHit.value = .8); k.wait(.09).then(() => V.kit.each(u => u.uHit.value = 0)); };
  // flown: he has just landed, and the camera is already there. Gives { grade, tries }
  async function standoff({ flown = false, say = () => { } } = {}) {
    let bars = 0, tries = 0, won = null; const L = ui.layer((g, _, W, Hh) => { g.fillStyle = '#050308'; const h = Hh * .1 * bars; g.fillRect(0, 0, W, h); g.fillRect(0, Hh - h, W, h + 1); }); X.music(null, { fade: .5 }); A.loop('wind', .8, .8); k.tween(.8, q => { bars = q; }); V.root.position.set(HOMEX, 0, 0); V.root.rotation.set(0, PI / 2, 0); V.air = false; if (!flown) { V.rig.set(LOOSE); point(REST, [0, 0, 1]); }
    say('start'); ui.hint(X.in.touch ? '<b>HOLD</b> TAKE THE STANCE — LET GO TO STRIKE' : 'HOLD <b>SPACE</b> TAKE THE STANCE — LET GO TO STRIKE', true); k.wait(4).then(() => ui.hint()); if (!AUTO) X.in.hits.clear();
    while (won === null && !over()) {
      tries++; const help = tries > 3; let power = 0, was = false, state = 'prowl', T = rnd(1.5, 2.4) + (flown && tries === 1 ? .9 : 0), mx = FAR, mz = 0, res = null, t = 0, vx = 0, feints = tries === 1 ? 1 + (rnd() * 2 | 0) : help ? 0 : rnd() * 3 | 0, em = 0; V.rig.to(LOOSE, .3); sweep(REST, .3, [0, 0, 1]); M.rig.to(EP.guard, .3); const go = galloper(mix(EP.wind, { n0: [.35, 0, 0], n1: [.1, 0, 0], head: [-.1, 0, 0], jaw: [.75, 0, 0] })), fake = galloper(EP.guard); const glow = fx.glow(V.fist(), 5, '#9fd8ff', 0, 0);
      cam.job++; cam.follow = null; const view = dt => { const w = smooth(power); cam.p.lerp(v3(HOMEX - 14.5 + w, 3.3 - w * 1.1, 5.4), 1 - Math.exp(-dt * 4)); cam.l.lerp(v3(HOMEX + 14, 6.1, -.6), 1 - Math.exp(-dt * 4)); cam.fov = damp(cam.fov, 48 - w * 7, 3, dt); }; if (tries === 1 && !flown) { cam.p.copy(EYE); cam.l.copy(AIM); cam.fov = 50; }
      await k.until(() => res || over(), (_, __, dt) => {
        t += dt; T -= dt; const gap = mx - HOMEX, c = help ? { held: !(state === 'charge' && gap < 11) } : hands(() => ({ held: !(state === 'charge' && gap < 11 + LAG * .5) && t > .4 })); X.ask = { k: 'hold', on: !(state === 'charge' && gap < 12) }; if (c.held && !was) { was = true; V.rig.to(COIL, .35, 'out'); sweep(CUT, .35, [0, 1, 0]); A.sfx('servo', 1, .8); }
        if (was) { power = Math.min(1, power + dt / .8); em += dt; if (em > .12) { em = 0; fx.sparks(sword.root.localToWorld(v3(0, rnd(2, 8), 0)), 2, '#bfe8ff', 5, .3, .6); } } glow.position.copy(sword.root.localToWorld(v3(0, 5, 0))); glow.scale.setScalar(9); glow.material.uniforms.uA.value = power * (.45 + Math.sin(t * 22) * .08);
        // the beast: prowls, tries him with short rushes (head high, core dark), and then it means it (head down, core ablaze)
        if (state === 'prowl') { mz = damp(mz, Math.sin(t * .9) * 2.4, 2, dt); mx = damp(mx, FAR, 1.5, dt); if (T < 0) { if (feints-- > 0) { state = 'feint'; T = .62; A.sfx('roar', .8, 1.2); } else { state = 'tell'; T = .5; M.rig.to(mix(EP.down, { ...['c0R', 'c1R', 'c2R'].reduce((o, n) => (o[n] = EP.wind[n], o), {}), jaw: [.8, 0, 0] }), .3, 'out'); A.sfx('charge', .9, 1.3); k.tween(.5, q => M.core(1.2 + q * 3)); } } }
        else if (state === 'feint') { mx -= 17 * dt; fake(dt, 11); if (T < 0) { state = 'back'; T = .55; M.rig.to(EP.roar, .16, 'back'); A.sfx('step', 1.3, .6); e.addShake(.6); fx.dust(v3(mx - 4, .4, mz), 8, 3, '#c09a84', .9, 5); } }
        else if (state === 'back') { if (T < 0) { mx += 13 * dt; fake(dt, -8); if (mx > FAR) { state = 'prowl'; T = rnd(.7, 1.9); M.rig.to(EP.guard, .25); } } }
        else if (state === 'tell') { mz = damp(mz, 0, 6, dt); if (T < 0) { state = 'charge'; A.sfx('roar', 1.3, .8); } }
        else if (state === 'charge') { vx = Math.min(33, vx + 70 * dt); mx -= vx * dt; go(dt, 15); X.sl.set(.2, 0, '#ffd0b0'); if (tries > 2 && gap < 22) k.scale = .5; if (gap < 6.5) res = 'late'; }
        M.root.position.set(mx, 0, mz); if (was && !c.held) { was = false; if (power < .45) { power = 0; V.rig.to(LOOSE, .2); sweep(REST, .2, [0, 0, 1]); } else res = state === 'charge' && gap < 15.5 ? 'cut' : 'early'; if (res === 'cut') won = tries > 1 ? help ? 'miss' : 'good' : gap < 12.5 ? 'perfect' : 'good'; } if (state === 'charge' && gap < 16) e.addShake(.08); view(dt);
      });
      glow.parent?.remove(glow); X.sl.set(0); k.scale = 1; if (over()) break; ui.hint();
      if (res === 'cut') { V.rig.to(VP.swordSlash, .08, 'out'); sweep([1, .12, -.3], .1, [0, 1, 0]); A.sfx('slash', 1.5); A.sfx('jet', 1, 1.6); const x0 = V.root.position.x; fx.slash(v3(x0 + 7, 5.6, 0), 11, { a0: 2.9, a1: -.6, tilt: [-1.2, 0, 0], col: '#dff4ff', dur: .4 }); X.impact(.1); await k.tween(.1, q => { V.root.position.x = x0 + q * 7; }, 'out'); break; }
      // it reads him: thrown back up the street, and it starts again
      if (res === 'early') { V.rig.to(VP.swordSlash, .08, 'out'); sweep([1, -.1, -.3], .1, [0, 1, 0]); A.sfx('slash', 1.1); fx.slash(v3(HOMEX + 5, 5.6, 0), 8, { a0: 2.9, a1: -.6, tilt: [-1.2, 0, 0], dur: .3 }); await k.wait(.3); if (over()) break; const x0 = mx, g = galloper(EP.wind); await k.tween(Math.max(.18, (x0 - HOMEX - 9) / 60), (q, _, dt) => { M.root.position.x = lerp(x0, HOMEX + 9, q); g(dt, 15); }, 'in'); M.rig.set(EP.wind); }
      M.rig.to(EP.slash, .07, 'in2'); await k.wait(.06); X.impact(.1); hurt(v3(HOMEX + 2, 6, .5)); V.rig.to(VP.hit, .08); if (tries < 3) say(res); await k.tween(.45, q => { V.root.position.x = HOMEX - 6 * q; }, 'out'); const m0 = M.root.position.x, back = galloper(EP.guard); k.tween(.4, q => { V.root.position.x = HOMEX - 6 * (1 - q); }); await k.tween(1.0, (q, _, dt) => { M.root.position.x = lerp(m0, FAR, q); back(dt, -10); }); M.core(1.2);
    }
    X.ask = null; ui.hint(); A.unloop('wind', .1); L.off(); X.sl.set(0); k.scale = 1; return { grade: won ?? 'good', tries };
  }

  return { standoff };
}
