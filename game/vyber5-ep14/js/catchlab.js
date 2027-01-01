// Three ways to catch the Star Blade when Nagisa lets it go. Takes for the test bench in finalelab.js; not part of the episode.
// The blade is a thing with weight: it turns about its own middle, drifts, and rings off the road if nobody is under it.
import { THREE, v3, clamp, lerp, smooth } from './engine.js';
import { burners, VP, EP, mix } from './cast.js';
import { A } from './audio.js';
import { rnd } from './core.js';
const PI = Math.PI, MID = 3.1, ROAD = ['#8f8a96', '#4a4458'];

export default function catches(H) {
  const { X, V, M, S, sword, stage, facing, beastAt, core, take, point, sweep, tip, hands, teach, line, stop, hurt, runner, galloper, stride, fire, planted, brandish, damp, over, LAG } = H, { k, cam, fx, e } = X;
  // the blade in the air: c is its middle, a its angle in the plane you look at (0 = hilt down), ax the axis it turns about
  const fallen = ax => { const o = { c: v3(), a: 0, hilt: v3(), put() { sword.root.visible = true; sword.root.rotation.set(0, 0, 0); if (ax === 'x') sword.root.rotation.x = o.a; else sword.root.rotation.z = o.a; o.hilt.set(0, -MID, 0).applyEuler(sword.root.rotation).add(o.c); sword.root.position.copy(o.hilt); } }; return o; };
  const free = () => { S.clamps(0); X.root.attach(sword.root); sword.root.scale.setScalar(1.15); };
  // wherever the turning is, have the hilt come down just as it gets to him
  const phase = (w, t) => -w * t;
  const ring = p => { A.sfx('clang', 1.5, .8); A.sfx('hit', .7, .7); e.addShake(.9); fx.sparks(p, 26, '#ffe0a0', 20, .5, 1.5); fx.debris(p, 8, { col: ROAD, sp: 10, size: .45 }); fx.dust(p, 5, 2.2, '#c09a84', .7, 3); };
  const grab = async (d, f) => { take(d); point(d, f); A.sfx('dock', 1.3, 1.2); A.sfx('sword', 1.3); X.impact(.1); e.addShake(.8); fx.glint(tip(), 9, '#fff', .5); await stop(.16); };
  const LEAP = { ...VP.reach, hips: [.1, .1, 0], waist: [-.05, .1, 0], chest: [-.18, .2, .1], neck: [-.45, -.1, 0], shL: [.5, 0, .7], elL: [-1.1, 0, 0], hipL: [-1.0, .1, .12], knL: [1.5, 0, 0], hipR: [.35, 0, -.1], knR: [.7, 0, 0], air: 1 };
  const jetS = (len = 3.6) => burners(X, S, S.b.body, S.flameAt, { len, w: .36, col: '#7ab8ff' });

  // ================================================================ 1. GO LONG
  // Gildora is on his heels. Nagisa comes over the top of both and lets it go ahead of him, like a long pass. He runs at us.
  async function golong() {
    stage(); let x = 96, z = 0, vz = 0, y = 0, vy = 0, t = 0, gap = 30, stun = 0, safe = 0, hits = 0, drops = 0, got = false, lost = false, acc = 0, sp = 19, i = 0, rel = 24, seg = null, said = false;
    V.root.visible = true; M.root.visible = true; M.rig.idle = 0; M.rig.set(EP.guard); const run = runner(), gal = galloper(EP.guard), F = fire(), B = fallen('x'), TR = 2.5, W = 4.1; S.root.visible = true; S.carry(true); S.root.scale.setScalar(1.15); const sf = jetS();
    const zj = rnd(-1, 1) * 2, side = Math.random() < .5 ? -1 : 1; let cz = 0; const view = dt => { cz = damp(cz, z, 4, dt); cam.p.set(x - 18, 2.8 + y * .1, cz * .55 + 3.2); const up = seg ? clamp((B.c.y - 9) / 13) : t > .9 ? clamp((t - .9) * 1.2) : 0; view.u = damp(view.u ?? 0, up, 4, dt); cam.l.set(x + 12, 7.4 + view.u * 9, cz * .5 + .4); cam.fov = 60; cam.roll = vz * .003; };
    const put = () => { V.root.position.set(x, y, z); V.root.rotation.set(0, -PI / 2 + vz * .03, vz * .012); M.root.position.set(x + gap, 0, damp(M.root.position.z, z * .6, 2, .016)); }; put(); view(1); e.post.fade = 0; e.shadowSize = 24; X.music('final', { fade: .1 }); line('riki', 'Nagisa! Throw it long!', 1.5); teach('<b>◀</b><b>▶</b> RUN UNDER IT &nbsp; <b>SPACE</b> LEAP', 1.5);
    const toss = (y0, v, g, zt, T) => { const z0 = seg ? B.c.z : S.root.position.z; seg = { t: 0, y0, v, g, z0, zt, T, r0: rel }; };
    await k.until(() => got || lost || over(), (_, __, dt) => {
      t += dt; stun = Math.max(0, stun - dt); safe -= dt; const c = hands(() => { let g = 0; if (seg) { const q = V.fist(); g = (seg.zt + (B.hilt.z - B.c.z) * .6 - q.z) * 1.1 - vz * .08; } for (const b of F.L) if (b.p.x > x && b.p.x - x < 26 && Math.abs(b.p.z - z) < 3) g = b.side ??= z > 0 ? -1 : 1; const due = seg && !seg.was && B.c.y < 24 - LAG * .1 && (seg.v - seg.g * seg.t) < 0; return { ax: clamp(g, -1, 1), held: !!due && y === 0 }; });
      const air = y > 0; vz += ((stun ? 0 : c.ax) * (air ? 75 : 125) - vz * (air ? 4 : 7)) * dt; z = clamp(z + vz * dt, -7, 7); sp = damp(sp, stun ? 9 : 19, 5, dt); gap = clamp(gap + (stun ? -11 : air ? -1 : .7) * dt, 15, 30); x -= sp * dt;
      if (c.ok && !air && !stun) { vy = 23; A.sfx('jet', .9, 1.4); V.jets(1.3); fx.dust(v3(x, .3, z), 6, 2.3, '#c09a84', .6, 3); V.air = true; V.rig.to(LEAP, .12, 'out'); }
      if (vy || air) { y += vy * dt; vy -= 38 * dt; if (y <= 0) { y = vy = 0; V.air = false; V.jets(0); A.sfx('step', 1.2, .8); e.addShake(.5); fx.dust(v3(x, .3, z), 6, 2.4, '#c09a84', .6, 4); } }
      if (stun > .1) { if (V.rig.target !== VP.hit) V.rig.set(VP.hit); } else if (y <= 0) { run(dt, 9.5, { lean: .3 }); if (seg) V.b.neck.rotation.x = -.5; }
      gal(dt, 10.5); put();
      // her pass: in over the beast's back, low over his head, and out over ours
      const jr = t < TR ? lerp(165, 24, t / TR) : 24 - (t - TR) * 62; if (jr > -120) { S.root.position.set(x + jr, 25.5 + Math.max(0, jr - 24) * .12 + Math.max(0, -jr) * .25, zj + Math.sin(t * 2) * .8); S.root.rotation.set(0, -PI / 2, Math.sin(t * 2 + 1) * .16 + Math.max(0, t - TR - .2) * 2.4); } else if (S.root.visible) { S.root.visible = false; }
      if (!seg && t > TR) { free(); toss(24.5, 7.5, 14, clamp(z * .2 + side * rnd(3.4, 6), -6.2, 6.2), 1.75); B.w0 = t + 1.72; A.sfx('clang', .8, 1.5); A.sfx('swing', 1, .7); A.sfx('jet', 1.3, 1.2); line('nagp', 'Star Blade — catch!', 1.2); }
      if (seg) { seg.t += dt; const q = clamp(seg.t / seg.T); rel = lerp(seg.r0, 0, 1 - (1 - q) ** 1.5); B.c.set(x - .5 + rel, seg.y0 + seg.v * seg.t - .5 * seg.g * seg.t ** 2, lerp(seg.z0, seg.zt, smooth(q)) + Math.sin(t * 3.1) * .5 * (1 - q)); B.a = W * (t - B.w0); sword.root.scale.setScalar(lerp(1.05, 1.75, clamp((rel - 1) / 12))); B.put(); acc += dt; if (acc > .2) { acc = 0; A.sfx('swing', .4, .8); fx.glint(sword.root.localToWorld(v3(0, 5, 0)), 6, '#fff6d8', .25); }
        // hand and hilt
        const h = V.fist(), dy = B.hilt.y - h.y, dz = B.hilt.z - h.z, near = Math.hypot(dy, dz); if (y > 0 && near < 5) { z += clamp(dz, -1, 1) * dt * 7; } if (y > .4 && near < 3.1 && rel < 6) got = true;
        if (!got && B.c.y < 3.2 && seg.v - seg.g * seg.t < 0) { ring(v3(B.c.x, .4, B.c.z)); drops++; gap = Math.max(15, gap - 4); if (drops > 2) lost = true; else { seg.was = 0; const s = B.c.z > 0 ? -1 : 1; toss(3.2, drops === 1 ? 24 : 21.5, 21, clamp(B.c.z + s * rnd(3.5, 6), -6, 6), 1.3); seg.r0 = rel = -.6; B.w0 = t + 1.68 - (drops - 1) * .2; if (drops === 1) line('nagp', "It's still up! Get it!", 1.1); } } }
      if (i < 3 && t > [.4, 1.2, 2.0][i]) { i++; M.b.jaw && A.sfx('roar', .6, 1.2); const a = M.mouth(), L = a.distanceTo(v3(x, 4, z)), T = L / 44; F.shoot(a, v3(x - sp * T, 3.6, z), 44 + sp, 1.5); }
      F.tick(dt, b => { if (b.p.x < x - 13 || b.p.y < .4) { if (b.p.y < .6) fx.explosion(b.p.clone(), 2.2, { dur: .4 }); return true; } if (Math.abs(b.p.x - x) < 2 && Math.abs(b.p.z - z) < 1.9 && y < 4.5) { if (safe > 0) return true; hits++; stun = .55; safe = 1; hurt(b.p.clone()); return true; } if (b.p.x < x && !b.w) { b.w = 1; A.sfx('whoosh', .8, .9); } });
      X.sl.set(.07, 0, '#fff0e0'); view(dt);
    });
    F.clear(); X.sl.set(0); X.fx.update(0); sf.kill(); S.root.visible = false; if (over()) return;
    if (lost) { const px = x - 5; V.air = false; V.root.position.set(px + 3.4, 0, 0); M.root.position.set(px + 30, 0, 0); M.rig.to(EP.guard, .2); V.root.rotation.set(0, -PI / 2, 0); cam.job++; cam.cut([px - 15, 4.6, 8.4], [px + 4, 6.8, 0], 52); facing(px - 3.4); await planted(px); if (over()) return; await brandish(5.8, 16.5, 50); return { v: 0, s: 'It hit the road three times. He pulled it out' }; }
    const high = y > 3.4; await grab([.1, 1, .25], [-1, 0, 0]); ui0(); if (over()) return;
    // down, round on one heel, blade scoring the road, and there it is: the thing that was behind him
    const x1 = x, z1 = z; V.jets(0); await k.until(() => y <= 0 || over(), (_, __, dt) => { vy = Math.min(vy, 4) - 60 * dt; y = Math.max(0, y + vy * dt); x -= sp * dt; gap = Math.max(17, gap); gal(dt, 10.5); V.root.position.set(x, y, z); M.root.position.set(x + gap, 0, M.root.position.z); view(dt); }); if (over()) return;
    V.air = false; A.sfx('step', 1.5, .7); e.addShake(1); fx.dust(v3(x, .3, z), 9, 3, '#c09a84', .9, 5); V.rig.to(VP.swordSlash, .12, 'out'); sweep([-.35, -.5, .8], .12, [0, 1, 0]); const xa = x, cp = cam.p.clone(), cl = cam.l.clone(), mz = M.root.position.z, ma = M.root.position.x; M.rig.to({ ...EP.guard, p: [0, -.7, .4] }, .2); A.sfx('clang', .8, .5);
    await k.tween(1.05, q => { const o = 1 - (1 - q) ** 2.2; x = xa - 9 * o; V.root.position.set(x, 0, z); V.root.rotation.set(0, -PI / 2 + PI * smooth(q * 1.25), 0); const a = -PI * smooth(q * 1.25); point([Math.cos(a + .5) * -.9, -.42, Math.sin(a + .5) * -.9], [0, 1, 0]); if (q < .7) { const p = tip(); fx.sparks(v3(p.x, .2, p.z), 3, '#ffd080', 11, .35, 1); fx.dust(v3(x, .3, z), 1, 2, '#c09a84', .6, 2); } M.root.position.set(lerp(ma, xa + 11.5, o), 0, mz); if (Math.random() < .5) fx.dust(v3(M.root.position.x - 4, .4, rnd(-4, 4)), 1, 3, '#c09a84', .9, 3); const w = smooth(q); cam.p.lerpVectors(cp, v3(x - 15, 5.2, z + 8.5), w); cam.l.lerpVectors(cl, v3(x + 12, 7.8, z - .6), w); cam.fov = lerp(60, 52, w); cam.roll = 0; }, 'lin');
    if (over()) return; M.rig.to(EP.roar, .25, 'out'); A.sfx('roar', 1.1); e.addShake(.5); V.rig.to(VP.swordHigh, .3, 'back'); sweep([.1, 1, -.1], .3, [0, 0, 1]); await k.wait(.5); if (over()) return; fx.glint(tip(), 12, '#fff', .8); A.sfx('eyes', 1, 1.3); await k.wait(1.1);
    return { v: !drops && !hits ? 2 : drops < 2 ? 1 : 0, s: (drops ? `Off the bounce${drops > 1 ? ', the second one' : ''}` : high ? 'Out of the air at full stretch' : 'Out of the air') + (hits ? `, after ${hits} burn${hits > 1 ? 's' : ''}` : '') };
  }
  const ui0 = () => X.ui.hint();

  // ================================================================ 2. THE LONG DROP
  // We fall with it, from her clamps to his hand. He is a speck in the road, and has to be under us when we get there.
  async function longdrop() {
    stage(); facing(-18); beastAt(34); M.rig.set(EP.guard); V.rig.set(VP.guard); const B = fallen('z'), F = fire(), run = runner(), Y0 = 176; let t = 0, x = -18, z = 0, vx = 0, vz = 0, yaw = PI / 2, stun = 0, safe = 0, hits = 0, got = false, lost = false, reach = 0, drops = 0, low = false, seg = null, i = 0, tries = 0, acc = 0, vy = 0;
    const gust = [rnd(9, 14) * (Math.random() < .5 ? -1 : 1), 0, 0]; gust[1] = -gust[0] * rnd(.9, 1.3); gust[2] = -gust[1] * .8; let wx = 0, wz = 0, zt = rnd(-4.5, 4.5); const S0 = v3(-18 + rnd(-4, 4), Y0, 0); B.c.copy(S0); S.root.visible = true; S.carry(true); S.root.scale.setScalar(1.15); const sf = jetS();
    // her belly, the clamps, and nothing underneath
    V.root.visible = M.root.visible = true; e.shadowSize = 20; const jet = u => { S.root.position.set(S0.x + u, Y0 + 2 + Math.max(0, u) ** 1.5 * .01, 0); S.root.rotation.set(0, PI / 2, Math.sin(k.t * 2) * .05 - Math.max(0, u) * .012); }; jet(-36); X.music('final', { fade: .1 }); A.loop('wind', .8, 1.1); A.sfx('jet', 1, 1.1); line('nagp', "I can't get any lower! Riki, it's coming down!", 1.9); teach('<b>ARROWS</b> RUN UNDER IT &nbsp; <b>SPACE</b> CLOSE HIS HAND', 3.6); e.post.fade = 0; cam.job++; cam.fov = 52; cam.up = v3(0, 1, 0);
    await k.tween(1.25, q => { jet(-36 + q * 36); const p = S.root.position; cam.p.set(p.x - 5 + q * 4, p.y - 2.2 + q * 1.5, 15 - q * 2.5); cam.l.set(p.x + 1 - q, p.y - 1 - q * 1.5, 0); cam.up.set(0, 1, 0); }, 'lin'); if (over()) { sf.kill(); return; }
    free(); A.sfx('clang', 1, 1.4); A.sfx('swing', 1, .7); const c0 = cam.p.clone(), l0 = cam.l.clone(); let ju = 0; B.c.copy(sword.root.position); const WZ = 3.3, END = 6.1; B.w0 = END - .02;
    const up = v3(), pz = v3(), lk = v3(); e.shadowFocus.set(x, 4, z);
    await k.until(() => got || lost || over(), (_, __, dt) => {
      t += dt; stun = Math.max(0, stun - dt); safe -= dt; reach = Math.max(0, reach - dt); const palm = V.root.position.clone().add(v3(0, 12.4, 0));
      const c = hands(() => { const tx = B.c.x + (seg ? 0 : wx * .25), tz = B.c.z; let gx = (tx - x) * .55 - vx * .07, gz = (tz - z) * .7 - vz * .07; for (const b of F.L) if (b.p.distanceTo(v3(x, b.p.y, z)) < 13 && b.p.y < 22) { gz = (b.p.z > z ? -1 : 1) * 2; } const h = B.hilt.clone().sub(palm); return { ax: clamp(gx, -1, 1), ay: clamp(-gz, -1, 1), held: low && h.length() < 2.6 + LAG * .25 && !reach }; });
      const mv = stun ? 0 : low ? .75 : 1; vx += (c.ax * 150 * mv - vx * 6) * dt; vz += (-c.ay * 120 * mv - vz * 6.5) * dt; x = clamp(x + vx * dt, -95, 26); z = clamp(z + vz * dt, -6.8, 6.8); const v = Math.hypot(vx, vz);
      if (v > 3 && !stun) { const a = Math.atan2(vx, vz); let d = a - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * Math.min(1, dt * 9); } V.root.position.set(x, 0, z); V.root.rotation.set(0, yaw, 0);
      if (stun > .1) { if (V.rig.target !== VP.hit) V.rig.set(VP.hit); } else if (reach > 0) ; else if (v > 3) run(dt, 2 + v * .36, { lean: .22 }); else { const g = low ? mix(VP.guard, { neck: [-.55, 0, 0], chest: [-.1, 0, 0], shR: [-1.5, 0, -.5], elR: [-1.1, 0, 0] }) : VP.guard; if (run.p !== low || V.rig.target.air) { run.p = low; } V.rig.to(g, .15); if (low) yaw = damp(yaw, FACE, 9, dt); }
      // the wind has it; the longer it falls the faster it goes
      if (!seg) { const n = Math.min(2, Math.floor(t / 1.9)); wx = damp(wx, t > 5.1 ? 0 : gust[n], 1.6, dt); wz = (zt * Math.sin(Math.min(t, 5) * .9) - B.c.z) * 1.2; B.c.x = clamp(B.c.x + wx * dt, -52, 12); B.c.z += wz * dt; B.c.y = sword0 - 11 * t - 2.72 * t * t; } else { seg.t += dt; B.c.set(lerp(seg.x0, seg.xt, clamp(seg.t / 1.6)), 3.2 + seg.v * seg.t - 10.5 * seg.t ** 2, lerp(seg.z0, seg.zt, clamp(seg.t / 1.6))); }
      B.a = WZ * (t - B.w0) * (seg ? 1.25 : 1); B.put(); acc += dt; if (acc > .42) { acc = 0; A.sfx('swing', low ? .7 : .35, .7 + clamp(t / 8)); if (!low) fx.glint(sword.root.localToWorld(v3(0, 6, 0)), 5, '#fff6d8', .3); }
      ju += dt; if (ju < 1.4) jet(ju * 75); else S.root.visible = false;
      if (!low && B.c.y < 44) { low = true; A.sfx('whoosh', 1, .6); } k.scale = damp(k.scale, low && B.c.y < 42 ? (seg ? .7 : .42) : 1, 9, dt / Math.max(.2, k.scale));
      // from above, over the end of the blade; then round and down beside him, without letting go of it
      const w0 = smooth(clamp(t / .9)), w = Math.max(view2.w ?? 0, smooth(clamp((44 - B.c.y) / 24))); view2.w = w; pz.set(B.c.x, B.c.y + 20, B.c.z + .1); lk.set(B.c.x, B.c.y - 30, B.c.z); pz.lerpVectors(c0, pz, w0); lk.lerpVectors(l0, lk, w0); up.set(0, 1, 0).lerp(v3(0, 0, -1), w0); const sx = (x + B.c.x) / 2; pz.lerp(v3(sx - 2.2, 5.6, 17.5 + z * .3), w); lk.lerp(v3(sx, lerp(12, 9.5, drops ? 1 : 0), z), w); up.lerp(v3(0, 1, 0), w).normalize(); cam.p.copy(pz); cam.l.copy(lk); cam.up.copy(up); cam.fov = lerp(52, 58, w); cam.roll = 0; e.shadowFocus.set(x, 4, z);
      // his hand
      const d = B.hilt.distanceTo(palm), flat = Math.hypot(B.hilt.x - palm.x, B.hilt.z - palm.z); if (low && flat < 4.5 && !stun) { x += clamp(B.hilt.x - palm.x, -1, 1) * dt * 7; z += clamp(B.hilt.z - palm.z, -1, 1) * dt * 7; }
      if (c.ok && low && !reach && !stun) { tries++; yaw = FACE; V.root.rotation.y = yaw; V.rig.to({ ...VP.reach, air: 0, hipL: [-.3, .1, .2], knL: [.35, 0, 0], anL: [0, 0, -.2], hipR: [.1, -.1, -.2], knR: [.15, 0, 0], anR: [-.2, 0, .2] }, .05, 'out'); A.sfx('swing', .8, 1.2); if (d < 4.1) got = true; else reach = .32; }
      if (!got && B.c.y < 3.2 && (!seg || seg.v - 21 * seg.t < 0)) { ring(v3(B.c.x, .4, B.c.z)); drops++; if (drops > 2) lost = true; else { const s = B.c.x > x ? -1 : 1; seg = { t: 0, v: drops === 1 ? 24 : 21, x0: B.c.x, xt: clamp(B.c.x + s * rnd(3, 7), -90, 20), z0: B.c.z, zt: clamp(B.c.z + rnd(-3, 3), -5, 5) }; B.w0 = t + 1.75 - (drops - 1) * .25; if (drops === 1) line('nagp', "It's still up! Get it!", 1.1); } }
      if (i < 3 && t > [1.1, 2.3, 3.5][i]) { i++; M.rig.to(EP.cannon, .12); k.wait(.5).then(() => M.rig.to(EP.guard, .3)); const a = core(), T = a.distanceTo(v3(x, 4, z)) / 42; F.shoot(a, v3(x + vx * T * .6, 3, clamp(z + vz * T * .4, -6.5, 6.5)), 42, 2); }
      F.tick(dt, b => { const l = Math.hypot(b.p.x - x, b.p.z - z); if (l < 2.3 && b.p.y < 11) { if (safe > 0) return true; hits++; stun = .6; safe = 1.2; vx -= 14; hurt(b.p.clone()); return true; } if (b.p.y < .5) { fx.explosion(b.p.clone().setY(.6), 3, { dur: .5 }); fx.debris(b.p, 6, { col: ROAD, sp: 9, size: .5 }); return true; } return b.t > 4; });
    });
    view2.w = 0; F.clear(); A.unloop('wind'); ui0(); S.root.visible = false; sf.kill(); cam.up = null; if (over()) { k.scale = 1; return; }
    if (lost) { k.scale = 1; facing(x - 3.4); cam.cut([x - 12, 4, 10], [x + 1, 6, 0], 52); await planted(x); if (over()) return; await brandish(5.8, 16.5, 50); return { v: 0, s: 'It hit the road three times. He pulled it out' }; }
    // all that height arrives in his arm, and goes through him into the road
    k.scale = 1; await grab([.05, 1, .05], [0, 0, 1]); if (over()) return; x = V.root.position.x; V.rig.to({ ...VP.guard, p: [0, -2.1, 0], hips: [.35, 0, 0], waist: [.2, 0, 0], chest: [.1, 0, 0], neck: [-.35, 0, 0], shR: [-2.2, 0, -.35], elR: [-.9, 0, 0], shL: [.3, 0, .8], elL: [-.6, 0, 0], hipL: [-1.3, .2, .35], knL: [1.7, 0, 0], anL: [-.4, 0, -.3], hipR: [-.7, -.2, -.4], knR: [1.6, 0, 0], anR: [-.85, 0, .3] }, .1, 'out'); A.sfx('boom_s', 1.2); A.sfx('step', 1.5, .6); e.addShake(1.3); fx.debris(v3(x, .3, z), 20, { col: ROAD, sp: 10, size: .5 }); for (let j = 0; j < 12; j++) { const a = j / 12 * 6.283; fx.dust(v3(x + Math.cos(a) * 3, .3, z + Math.sin(a) * 2.5), 1, 2.6, '#c09a84', .9, 3); } cam.move([x - 1.5, 5.4, z + 15], [x, 7.4, z], .5, 'out', 54); await k.wait(.75); if (over()) return; await brandish(5.8, 16.5, 50);
    return { v: !drops && !hits && tries < 2 ? 2 : drops < 2 ? 1 : 0, s: (drops ? `Off the bounce${drops > 1 ? ', the second one' : ''}` : 'Straight into his palm') + (hits ? `, after ${hits} burn${hits > 1 ? 's' : ''}` : tries > 1 ? ', at the second grab' : '') };
  }
  const view2 = { w: 0 }, sword0 = 172, FACE = .95;

  // ================================================================ 3. JUMP BALL
  // It comes down between the two of them, and the beast wants it as well.
  async function jumpball() {
    stage(); const B = fallen('z'), OX = -58, HX = OX - 11, BX = OX + 17, EXB = OX + 20; let x = HX, y = 0, vx = 0, vy = 0, t = 0, got = false, lost = false, bx = BX, by = 0, bvy = 0, leapt = false, early = 0, by0 = 0, n = 0, acc = 0, wob = 0; facing(x); beastAt(bx); M.rig.idle = .3; M.rig.set(EP.guard); V.rig.set(VP.guard); S.root.visible = true; S.carry(true); S.root.scale.setScalar(1.3); const sf = jetS(5), Y0 = 98, VY = 20.5, drift = rnd(-3.2, 3.2), W = 3.1, TE = (Y0 - 23) / VY; B.w0 = TE;
    const fe = [rnd(.9, 1.3), rnd(2.0, 2.5)].slice(0, 1 + (Math.random() < .75)); X.music('final', { fade: .1 }); A.loop('wind', .5, .8); let pan = 0; const look = () => { cam.p.set(OX + .5, 7, 30 - pan * 1.5); cam.l.set(OX + 2, lerp(58, 12, pan), lerp(-22, 0, pan)); cam.fov = 54; }; look(); e.shadowSize = 24; e.shadowFocus.set(OX, 5, 0); e.post.fade = 0; S.root.scale.setScalar(2.1); line('nagp', 'Star Blade — now!', 1.1);
    A.sfx('jet', 1.1, 1.1); await k.tween(1.0, q => { S.root.position.set(OX + lerp(-78, 1, q), Y0 + 2, lerp(-34, -6, q)); S.root.rotation.set(0, PI / 2 - .33, -.12); cam.l.set(OX + lerp(-14, 2, q), 58, -22); }, 'lin'); if (over()) { sf.kill(); return; }
    free(); A.sfx('clang', .9, 1.4); teach('<b>◀</b><b>▶</b> STEP &nbsp; <b>SPACE</b> LEAP — BEFORE IT DOES', 2.8); const s0 = S.root.position.clone(), c0 = sword.root.position.clone();
    await k.until(() => got || lost || over(), (_, __, dt) => {
      t += dt; const c = hands(() => { const h = V.fist(), T = (B.c.y - MID - 22) / VY; return { ax: y > 0 ? clamp((B.hilt.x - h.x) * .8, -1, 1) : clamp((B.c.x - 3.0 - x) * .5, -1, 1), held: T < .5 + LAG / 30 && y === 0 && t > .5 }; });
      // the blade
      const u = clamp(t / 1.2); sword.root.scale.setScalar(lerp(1.9, 1.05, clamp(t / 3))); B.c.set(lerp(c0.x, OX + drift, smooth(u)) + Math.sin(t * 1.3) * .5, Y0 - VY * t, lerp(c0.z, 0, smooth(u))); B.a = W * (t - B.w0); B.put(); acc += dt; if (acc > .4) { acc = 0; A.sfx('swing', .35 + clamp(t / 5) * .5, .75); fx.glint(sword.root.localToWorld(v3(0, 6, 0)), 6, '#fff6d8', .3); }
      S.root.position.set(s0.x + t * 80, s0.y + t * t * 12, s0.z + t * 20); S.root.visible = t < 1.4; pan = smooth(clamp((t - .15) / 1.25)); look(); cam.l.y += clamp((y + by) * .25, 0, 4); cam.fov = 54 - clamp((t - 2.4) / 1) * 3;
      // him
      const air = y > 0; vx += ((c.ax) * (air ? 60 : 90) - vx * (air ? 3 : 7)) * dt; x = clamp(x + vx * dt, OX - 17, OX + 4); if (c.ok && !air) { vy = 31; y = .01; V.air = true; V.jets(1.4); V.rig.to(LEAP, .12, 'out'); A.sfx('jet', 1.1, 1.3); A.sfx('step', 1, 1.2); e.addShake(.4); fx.dust(v3(x, .3, 0), 8, 2.6, '#c09a84', .8, 4); n++; }
      if (air || vy > 0) { y += vy * dt; vy -= 48 * dt; if (y <= 0) { y = vy = 0; V.air = false; V.jets(0); V.rig.to(VP.guard, .15); A.sfx('step', 1.2, .8); e.addShake(.5); fx.dust(v3(x, .3, 0), 6, 2.4, '#c09a84', .7, 4); early++; } } else { wob += Math.abs(vx) * dt; if (Math.abs(vx) > 2) { if (wob > 2.6) { wob = 0; A.sfx('step', .6, 1); fx.dust(v3(x, .3, 0), 2, 1.5, '#c09a84', .5, 2); } } if (V.rig.target !== VP.guard && V.rig.target !== LOOK) V.rig.to(LOOK, .2); else if (pan > .6 && V.rig.target === VP.guard) V.rig.to(LOOK, .3); } V.root.position.set(x, y, 0); V.root.rotation.set(0, PI / 2, -vx * .008);
      // and it: it crouches, and sometimes that is all it does
      if (fe.length && t > fe[0]) { fe.shift(); M.rig.to({ ...EP.guard, p: [0, -1.1, -.3], n0: [-.2, 0, 0], jaw: [.5, 0, 0] }, .16, 'out'); A.sfx('roar', .6, 1.3); k.wait(.34).then(() => !leapt && M.rig.to(EP.guard, .2)); }
      const HY = B.c.y - MID; if (!leapt && HY < 41 && HY > 0) { leapt = true; M.rig.to({ ...EP.guard, p: [0, -1.5, -.4], n0: [-.25, 0, 0], jaw: [.6, 0, 0] }, .18, 'out'); A.sfx('roar', 1.1, .9); k.wait(.3).then(() => { if (over() || got) return; bvy = 27; M.rig.to({ ...EP.rear, c0L: [-.9, 0, -.2], c1L: [.15, 0, 0] }, .16, 'out'); A.sfx('step', 1.4, .6); e.addShake(.7); fx.dust(v3(bx, .4, 0), 9, 3.4, '#c09a84', 1, 5); }); }
      if (bvy || by > 0) { by += bvy * dt; bvy -= 44 * dt; bx = damp(bx, B.c.x + 8.5, 5, dt); if (by <= 0) { by = bvy = 0; } } M.root.position.set(bx, by, 0);
      k.scale = damp(k.scale, (y > 0 && vy > -16 && HY < 34) ? .36 : 1, 12, dt / Math.max(.2, k.scale));
      const h = V.fist(), dx = B.hilt.x - h.x, dy = B.hilt.y - h.y, d = Math.hypot(dx, dy); if (y > 0 && d < 6) x += clamp(dx, -1, 1) * dt * 7; if (y > 1 && d < 2.9) { got = true; by0 = HY; } else if (HY < 15.5) lost = true;
    });
    A.unloop('wind'); ui0(); S.root.visible = false; sf.kill(); k.scale = 1; if (over()) return;
    if (lost) { // its claw gets there first and bats the thing out of the sky
      const p = B.c.clone(); M.rig.to(EP.slash, .1, 'in2'); ring(p); fx.ring(p, 6, '#fff0b0', .4, { flat: false }); const px = OX - 7; k.until(() => by <= 0, (_, __, dt) => { bvy = Math.min(0, bvy) - 60 * dt; by = Math.max(0, by + bvy * dt); M.root.position.set(bx, by, 0); }).then(() => { M.rig.to(EP.guard, .3); A.sfx('step', 1.4, .6); e.addShake(.8); k.tween(.6, q => M.root.position.x = lerp(bx, EXB, q), 'out'); }); V.jets(0); const y0 = y, x0 = x; await k.tween(.55, q => { B.c.set(lerp(p.x, px, q), lerp(p.y, 7, q) + Math.sin(q * PI) * 7, 0); B.a += .32; B.put(); V.root.position.set(lerp(x0, px - 3.4, q), Math.max(0, y0 * (1 - q * 2.2)), 0); }, 'lin'); V.air = false; facing(px - 3.4); await planted(px, false); if (over()) return; await brandish(5.8, 16.5, 50); return { v: 0, s: early ? 'He went up too soon, and its claw got there first' : 'Its claw got there first' }; }
    await grab([.25, 1, .1], [0, 0, 1]); if (over()) return;
    // he comes down feet first, on its face
    V.jets(1.2); M.rig.to({ ...EP.rear, jaw: [.9, 0, 0] }, .1); const p0 = V.root.position.clone(), KICK = { ...LEAP, hips: [-.55, 0, 0], chest: [.1, 0, 0], neck: [.25, 0, 0], shR: [-2.6, 0, -.5], elR: [-.3, 0, 0], hipL: [-1.0, 0, .1], knL: [.25, 0, 0], anL: [.3, 0, 0], hipR: [-1.0, 0, -.1], knR: [.25, 0, 0], anR: [.3, 0, 0] }; V.rig.to(KICK, .12, 'out'); sweep([-.5, 1, .1], .14); const hd = M.b.head.getWorldPosition(v3()); await k.tween(.26, q => { V.root.position.set(lerp(p0.x, hd.x - 7.2, q), lerp(p0.y, hd.y - 4.2, q * q), 0); V.root.rotation.z = lerp(0, 0, q); M.root.position.y = by * (1 - q * .4); }, 'lin'); if (over()) return;
    A.sfx('hit', 1.5, .7); A.sfx('boom_s', 1.2); X.impact(.1); e.addShake(1.6); fx.ring(hd, 8, '#fff0b0', .4, { flat: false }); fx.sparks(hd, 30, '#ffe0a0', 24, .6, 1.8); M.rig.to(EP.hit, .08, 'out'); await stop(.14); const k0 = V.root.position.clone(), m0 = M.root.position.clone(); V.rig.to({ ...LEAP, hips: [.5, 0, 0], hipL: [-1.5, 0, .1], knL: [1.9, 0, 0], hipR: [-1.5, 0, -.1], knR: [1.9, 0, 0], shR: [-1.2, 0, -.9], elR: [-.4, 0, 0] }, .15);
    let th = false; await k.tween(.8, q => { V.root.position.set(lerp(k0.x, HX - 1, q), k0.y * (1 - q) + Math.sin(q * PI) * 6, 0); V.root.rotation.set(0, PI / 2, 0); V.root.rotation.x = -smooth(q) * 2 * PI; V.root.position.y += (1 - Math.cos(q * 2 * PI)) * 2.5; const g = clamp(q * 1.7); M.root.position.set(lerp(m0.x, m0.x + 7, g), m0.y * (1 - g * g), 0); if (g >= 1 && !th) { th = true; M.rig.to(EP.down, .12, 'out'); A.sfx('boom_s', 1.3, .7); e.addShake(1.4); fx.dust(v3(M.root.position.x, .4, 0), 12, 4, '#c09a84', 1.2, 7); } cam.l.y = damp(cam.l.y, 9.5, 4, .016); }, 'lin'); if (over()) return;
    V.air = false; V.jets(0); V.root.rotation.set(0, PI / 2, 0); V.root.position.y = 0; V.rig.to({ ...VP.swordAfter }, .1, 'out'); sweep([.5, -.55, .4], .1); A.sfx('step', 1.5, .7); e.addShake(1); fx.dust(v3(HX - 1, .3, 0), 9, 3, '#c09a84', .9, 5); await k.wait(.5); if (over()) return; await brandish(5.8, 16.5, 50); return { v: early ? 1 : 2, s: early ? 'At the second jump, a hand ahead of it' : `Out of its reach, ${Math.round(by0)} m up` };
  }
  const LOOK = mix(VP.guard, { neck: [-.5, 0, 0], chest: [-.12, 0, 0] });

  return [
    { id: 'golong', set: 0, n: 'Go long', d: 'Gildora is right behind you. Nagisa throws it over your shoulder: run under it and leap.', c: '<b>LEFT / RIGHT</b> run under it, <b>SPACE</b> leap', f: golong },
    { id: 'longdrop', set: 0, n: 'The long drop', d: 'You fall with the blade. Vyber is a speck in the street, and the wind is moving you. Get Vyber underneath.', c: '<b>ARROWS</b> run, <b>SPACE</b> close the hand', f: longdrop },
    { id: 'jumpball', set: 0, n: 'Jump ball', d: 'It comes down between you and the beast. Go up first, but not too early.', c: '<b>LEFT / RIGHT</b> step and steer in the air, <b>SPACE</b> leap', f: jumpball },
  ];
}
