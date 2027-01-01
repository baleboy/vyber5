// The ignition and the way out: Riki's hands on the switches, the catapult, and the long run out of the base.
import { THREE, v3, clamp, lerp, smooth, ease, mulberry } from './engine.js';
import * as W from './world.js';
import { PAL } from './vyber.js';
import { makeHawk, burners } from './cast.js';
import { HAND } from './human.js';
import { SEAT, TRACK, crowd } from './launch.js';
import { buildCockpit, pilotArms, DIAL } from './cockpit.js';
import { circle, HUD } from './hud.js';
import { Kit, cyl, ball, box, paint, torus } from './geo.js';
import { buildTunnel, escape, project, MOUTH } from './tunnel.js';
import { IMG } from './ui.js';
import { A } from './audio.js';
import { AUTO, rnd } from './core.js';
const PI = Math.PI;
// where the camera stands in the cockpit, always behind him: over his right shoulder; over his left, looking out at the doors, then down at the dash; closer to the dial
const VIEW = { right: [[-1.02, 1.86, -.24], [-.74, -.42, 1.25]], door: [[.9, 1.74, -.42], [.1, .9, 1.9]], back: [[1.02, 1.8, -.2], [0, .2, 1.8]], throttle: [[.72, 1.12, .34], [.56, -.1, 1.32]] };
const LOOK = { left: [.02, .22], right: [.16, -.36], up: [.02, -.2], down: [.28, -.05] };

// his eyes, in a band across the top of the picture, while his hands do the rest
function strip(ui) { const im = IMG.eyes_0, L = ui.layer((g, t, W, H, u) => { if (!im?.width) return; const q = ease.out(clamp(t / .13)), c = H * .165, h = H * .125 * q, sl = u * 3; g.beginPath(); g.moveTo(-9, c - h + sl); g.lineTo(W + 9, c - h - sl); g.lineTo(W + 9, c + h - sl); g.lineTo(-9, c + h + sl); g.closePath(); g.lineJoin = 'miter'; g.strokeStyle = '#14060e'; g.lineWidth = u * 2.6; g.stroke(); g.strokeStyle = '#fff8e0'; g.lineWidth = u * 1.5; g.stroke(); g.clip(); const w = W * (1.04 + t * .025), s = w / im.width, j = u * .25; g.drawImage(im, (W - w) / 2 + (Math.random() - .5) * j, c - im.height * s * .525 + (Math.random() - .5) * j, w, im.height * s); }); return L; }

// ======================= IGNITION =======================
// One take again: from the landing the camera slips in behind him under the closing canopy, over one shoulder, then the other, and is dragged out of the door behind the jet.
export async function ignition(X) {
  const { k, cam, ui, fx, e } = X, on = X.seated; X.seated = false; X.mood('hangar'); const H = X.hangar ??= W.buildHangar(), S = X.siloSet ??= W.buildSilo(); X.use(H.g, S.g); const j = X.jet ??= makeHawk(X), JS = SEAT.JS; e.shadowSize = 14; e.shadowFocus.set(0, 3, 0); j.fly(); j.burn(0); j.root.scale.setScalar(JS); j.root.position.set(0, SEAT.y, 0); j.root.rotation.set(0, 0, 0); H.g.add(j.root); j.lid = true; j.open = 1; j.pilot.root.visible = true; SEAT.reset(H); crowd(X); X.ask = null;
  // outside the blast door: a rock chamber, and in its far wall the round mouth of the tunnel
  // The catapult track runs on over the ledge to its very end, where two hydraulic buffers wait. After that there is only air.
  const day = X.ledge ??= (() => {
    const g = new THREE.Group(), q = new Kit(), st = paint('#7f8fb4', '#46557e', .5), r = mulberry(5), E = TRACK.end, len = E - 44.5, mid = 44.5 + len / 2, far = MOUTH.z;
    q.add('root', box(34, 1.2, len, .1), st, { p: [0, -.62, mid] }); q.add('root', box(34, 26, 3, .2), st, { p: [0, -14, E - 1.6] });
    for (const x of [-1, 1]) {
      q.add('root', box(.5, .25, len + .6, .05), PAL.silver, { p: [x * 1.3, .1, mid - .3] }); q.add('root', box(.7, .12, len + .6, .03), PAL.yellow, { p: [x * 3, .05, mid - .3] });
      for (let z = 48; z < E - 2; z += 6) q.add('root', box(.5, .22, 1.6, .06), PAL.glow, { p: [x * 4.4, .08, z] });
      for (let i = 0; i < 12; i++) q.add('root', new THREE.DodecahedronGeometry(6 + r() * 3.4, 0), st, { p: [x * (18.5 + r() * 3.5), -8 + r() * 18, 50 + i * 8.2], r: [r() * 3, r() * 3, 0], s: [1, 1.7, 1] });
      q.add('root', box(8, 70, far - 44, .1), st, { p: [x * 28, 0, (far + 44) / 2] });
      for (let i = 0; i < 6; i++) q.add('root', box(2.6, .3, .9, .04), i % 2 ? PAL.dark : PAL.yellow, { p: [x * (4.6 + i * 2.5), .1, E - .5] });
      // buffers: a fat red cylinder, and the ram that takes the blow
      q.add('root', cyl(.62, .62, 2.6, 22), PAL.red, { p: [x * .95, .62, E - 3.0], r: [PI / 2, 0, 0] }); q.add('root', cyl(.7, .7, .4, 22), PAL.dark, { p: [x * .95, .62, E - 3.1], r: [PI / 2, 0, 0] }); q.add('root', box(1.5, 1.3, .7, .1), PAL.navy, { p: [x * .95, .5, E - .5] });
      q.add('root', cyl(.12, .12, 2.6, 10), PAL.yellow, { p: [x * 5.6, 0, E - 3] }); q.add('root', ball(.42), PAL.fire, { p: [x * 5.6, 2.8, E - 3] });
    }
    q.bone('ram', 'root', 0, 0, 0); for (const x of [-1, 1]) q.add('ram', cyl(.3, .3, 2.2, 16), PAL.silver, { p: [x * .95, .62, E - 5.0], r: [PI / 2, 0, 0] }); q.add('ram', box(3.3, .95, .5, .12), PAL.yellow, { p: [0, .62, E - 5.1] }); for (const x of [-1.1, 0, 1.1]) q.add('ram', box(.5, .97, .52, .04), PAL.dark, { p: [x, .62, E - 5.1] });
    for (let z = 46; z < E - 6; z += 4) q.add('root', box(3.4, .16, .7, .03), PAL.dark, { p: [0, .04, z] });
    q.add('root', box(64, 8, far - 44, .1), st, { p: [0, 27, (far + 44) / 2] });
    { const s = new THREE.Shape(), c = new THREE.Path(), R = MOUTH.R; s.moveTo(-34, -40); s.lineTo(34, -40); s.lineTo(34, 34); s.lineTo(-34, 34); s.closePath(); c.absarc(0, 0, R, 0, PI * 2, true); s.holes.push(c); const wl = new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: false, curveSegments: 48 }); wl.deleteAttribute('uv'); q.add('root', wl, paint('#5b69ac', '#2f3a7c', .3), { p: [0, MOUTH.y, far - 1] });
      q.add('root', torus(R + .6, 1.1, PI * 2, 56), PAL.silver, { p: [0, MOUTH.y, far - 1.4] }); for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; q.add('root', box(2.9, 2.2, .8, .1), i % 2 ? PAL.yellow : PAL.dark, { p: [Math.cos(a) * (R + 2.7), MOUTH.y + Math.sin(a) * (R + 2.7), far - 1.5], r: [0, 0, a + PI / 2] }); } }
    q.bake(); q.emis(0, 0, 1, 1.4); g.add(q.root);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(80, 120), W.waterMat('#2a4f86', '#7fb4e0', .06)); pool.rotation.x = -PI / 2; pool.position.set(0, -24, far - 40); g.add(pool);
    return Object.assign(g, { ram: q.bones.ram });
  })(); day.ram.position.z = 0; day.visible = false; X.root.add(day); const T = X.tunnel ??= buildTunnel(); T.g.visible = false; T.lamp.count = 0; T.lake.visible = false; X.root.add(T.g); const fl = burners(X, j, j.b.nac, [[.175, .035, -.43], [-.175, .035, -.43]], { len: 1.0, w: .085 }); fl.set(.01);
  X.crewOff?.(); X.crewOff = null; let crT = 0; const crew = k.every((_, t, dt) => { crT += dt; for (const c of H.crew) c.show(c.w ? (Math.floor(crT * 5 + c.i * .37) & 1) : 2); });
  // ---- the cockpit. The camera lives in the space of his seat (see cockpit.js) and stays behind him.
  const C = X.cockpit ??= buildCockpit(j), arms = pilotArms(C, j); C.g.visible = true; C.reset(); j.root.updateMatrixWorld(true); const near = e.cam.near; e.cam.near = .03; e.cam.updateProjectionMatrix();
  const loc = (x, y, z) => C.g.localToWorld(v3(x, y, z)), cs = { p: v3(), l: v3(), fov: 38, sh: 0 }; if (!on) cam.cut([-3.35, 3.2, 3.3], [0, 2.2, .75], 38); e.post.fade = on ? 0 : e.post.fade; if (!on) X.fade(0, .15);
  cs.p.copy(C.g.worldToLocal(cam.p.clone())); cs.l.copy(C.g.worldToLocal(cam.l.clone())); cs.fov = cam.fov; let inside = true, cjob = 0;
  cam.up = null; cam.track(c => { if (!inside) return; c.p.copy(loc(cs.p.x, cs.p.y, cs.p.z)); c.l.copy(loc(cs.l.x, cs.l.y, cs.l.z)); c.fov = cs.fov; c.roll = 0; });
  // round a point just ahead of his chest
  const AX = .35, go = (p, l, d, fov = cs.fov, hop = 0, m = 'io') => { const id = ++cjob, P0 = cs.p.clone(), L0 = cs.l.clone(), f0 = cs.fov, a0 = Math.atan2(P0.x, P0.z - AX), r0 = Math.hypot(P0.x, P0.z - AX), a1 = Math.atan2(p[0], p[2] - AX), r1 = Math.hypot(p[0], p[2] - AX); let da = a1 - a0; da -= Math.round(da / (2 * PI)) * 2 * PI; return k.tween(d, q => { if (id !== cjob) return; const a = a0 + da * q, r = lerp(r0, r1, q) + Math.sin(q * PI) * Math.min(.9, Math.abs(da) * .35); cs.p.set(Math.sin(a) * r, lerp(P0.y, p[1], q) + Math.sin(q * PI) * hop, AX + Math.cos(a) * r); cs.l.lerpVectors(L0, v3(...l), q); cs.fov = lerp(f0, fov, q); }, m); };
  let armT = k.every((_, t, dt) => { arms.tick(dt); });
  // under the closing canopy and in
  ui.launchHud('点火シークエンス', 'Stage 2 · Ignition'); ui.setSync(X.sync); await k.wait(on ? .05 : .3); ui.say('pilot', 'Hawk Vyber — engines, ignition!', 'h4', { jp: 'ホークバイバー、エンジン点火！', min: 1, hold: -.4, mini: true }); A.sfx('servo', .8, 1.2); arms.look(.04, -.14); arms.pose(.3); go(...VIEW.right, 1.25, 62); await k.wait(.35); await k.tween(.85, q => { j.open = 1 - q; }, 'io'); j.open = 0; A.sfx('dock', .5, 1.5); A.sfx('clunk', .6, 1.6); e.addShake(.12); fx.glint(loc(-.7, 1.2, 2.3), .4, '#fff', .45);
  // four switches. Each one lights up where it stands, and works something you can see through the glass
  const seq = [['right', '▶', 'CLAMPS'], ['left', '◀', 'TURBINES'], ['up', '▲', 'BLAST DOORS'], ['down', '▼', 'BOOSTERS']]; let ok = 0; const buf = []; // a switch pressed during the previous move still counts
  const tag = document.createElement('div'); tag.className = 'swt'; tag.dataset.ui = 1; tag.innerHTML = '<i><b></b><span></span></i>'; tag.onpointerdown = ev => { ev.stopPropagation(); X.in.press(tag.dataset.k); }; ui.root.append(tag); let cur = -1, wait = false; const prj = project(X);
  const mark = ui.layer((g, t, W2, H2, u) => { if (cur < 0 || X.skipping) { tag.classList.remove('on'); return; } const n = seq[cur][0], p = C.knob(n), s = prj(loc(p.x, p.y, p.z)), x = clamp(s[0], .1, .9), y = clamp(s[1], .16, .86), r = u * (5.2 + Math.sin(t * 9) * .5); circle(g, x * W2, y * H2, r, u * .5, HUD.amber); circle(g, x * W2, y * H2, r * (1.7 - (t * 1.1 % 1) * .7), u * .25, HUD.white, .6); tag.style.left = x * 100 + '%'; tag.style.top = y * 100 + '%'; });
  const show = i => { cur = i; if (i < 0) { tag.classList.remove('on'); return; } tag.dataset.k = seq[i][0]; tag.querySelector('b').textContent = seq[i][1]; tag.querySelector('span').textContent = seq[i][2]; tag.classList.remove('on'); void tag.offsetWidth; tag.classList.add('on'); };
  const hand = { left: 'left', right: 'right', up: 'right', down: 'right' };
  const act = [
    () => { A.sfx('clunk'); k.tween(.35, q => { H.b.clampL.position.x = 3.6 + q * 2.4; H.b.clampR.position.x = -3.6 - q * 2.4; }, 'back'); fx.dust(v3(3, 1, -1), 4, .9, '#dfe6f4', .7, 1); fx.dust(v3(-3, 1, -1), 4, .9, '#dfe6f4', .7, 1); fx.dust(v3(-2.3, 1.6, 2.6), 5, .7, '#eef3fc', .8, 2.4); e.addShake(.2); },
    () => { A.sfx('ignite', .8); j.burn(1.2); k.tween(.5, q => fl.set(.5 * q)); A.loop('jet', .35, .8); e.addShake(.25); for (const x of [-1, 1]) fx.glow(v3(x * .6, 2.05, -1.3), 2.6, '#ff9a3c', .5, .9); fx.light('#ffb060', v3(0, 2.4, -2.6), 9); },
    () => { day.visible = T.g.visible = true; k.tween(1.5, q => { T.lamp.count = Math.floor(T.lamps * q / 4) * 4; X.moodMix('hangar', 'shaft', q * .35); }, 'in'); A.sfx('dock', .9); A.sfx('servo'); k.tween(.9, q => { H.b.doorL.position.x = q * 13; H.b.doorR.position.x = -q * 13; }, 'io'); },
    () => { A.sfx('ignite', 1, 1.25); k.tween(.4, q => fl.set(.5 + .5 * q)); e.addShake(.5); A.loop('jet', .6, 1); for (const x of [-1, 1]) fx.dust(v3(x * 6, .4, -1), 4, 1.5, '#e8dcc8', .9, 2.5); },
  ];
  for (let i = 0; i < 4; i++) {
    const n = seq[i][0]; if (X.skipping) { act[i](); continue; }
    if (i === 1) go(...VIEW.door, .8, 62, .45); if (i === 3) { go(...VIEW.back, .45, 62); arms.left(C.grip()); }
    C.lit(n, 1.2); { const s = hand[n], K = C.knob(n), hover = K.clone().lerp(v3(s === 'left' ? .7 : -.7, .0, .5), .3); hover.y += .12; arms[s](hover, { hand: HAND.open }); arms.look(...LOOK[n]); arms.pose(.26); } if (i === 1) k.wait(.66).then(() => cur === -1 && buf.length === 0 && wait && show(i)); else show(i); wait = true;
    const t0 = k.t; let miss = 0; await k.until(() => { while (buf.length) if (buf.shift() === n) { ok++; return true; } if (AUTO && k.t - t0 > (i === 1 ? 1 : .45)) return true; if (X.skipping) return true; for (const b of ['left', 'right', 'up', 'down']) if (X.in.hit(b)) { if (b === n) { if (k.t - t0 < (i === 1 ? 2.1 : 1.4) && !miss) ok++; return true; } miss = 1; A.sfx('bad', .5); } return k.t - t0 > 6; }); if (AUTO) ok = i + 1;
    // the glove goes down on it
    wait = false; show(-1); { const s = hand[n]; arms[s](C.knob(n), { hand: HAND.grip }); arms.pose(.09); await k.wait(.07); A.sfx('ok', .7); A.sfx('clunk', .5, 1.7); act[i](); C.lit(n, .5); k.tween(.13, q => { C.flip(n, q); arms[s](C.knob(n), { hand: HAND.grip }); arms.pose(.05); }, 'out'); }
    const t1 = k.t, d = [.5, .55, .6, .4][i]; await k.until(() => { if (i < 3) for (const b of ['left', 'right', 'up', 'down']) if (X.in.hit(b)) buf.push(b); return X.skipping || k.t - t1 > d; });
  }
  mark.off(); tag.remove(); X.sync += ok * .03; ui.setSync(X.sync);
  // the throttle: hold, watch the needle, let go in the red
  let thrust = 'good', push = 0;
  if (!X.skipping) {
    go(...VIEW.throttle, .55, 66); arms.left(C.grip()); arms.right(null); arms.look(.12, .22); arms.pose(.2); ui.hint('HOLD <b>SPACE</b> — LET GO IN THE RED!'); let v = 0, held = false, done = false, over = 0, eyes = null; const t0 = k.t;
    await k.until(() => done || X.skipping, (_, t, dt) => {
      const h = AUTO ? v < .86 : X.in.held('ok'); if (h) { held = true; v = Math.min(1, v + dt * (.40 + v * .5)); over = v >= 1 ? over + dt : 0; if (over > .6) done = true; } else if (held) done = true; else if (k.t - t0 > 6) done = true;
      const hot = v > DIAL.lo && v < DIAL.hi; push = v; C.needle(clamp(v + (v > .1 ? Math.sin(t * 50) * .006 : 0))); C.lever(v); C.zone(hot ? 1.4 : .5 + Math.sin(t * 12) * .25); arms.left(C.grip()); arms.look(.14 - v * .1, .22 - v * .18); arms.pose(.06); fl.set(1 + v * .8); if (A.loops.jet) A.loops.jet.s.playbackRate.value = 1 + v * .9; e.shake = Math.max(e.shake, v * .3); cs.sh = v;
      if (v > .42 && !eyes) { eyes = strip(ui); A.sfx('eyes', .7); }
    }); eyes?.off(); ui.hint(); const g = v > DIAL.lo && v < DIAL.hi ? 'perfect' : v > .6 ? 'good' : 'miss'; if (!X.skipping) { X.flash('#fff', .35, .12); ui.showGrade(g, { perfect: 'PERFECT THRUST!!', good: 'LIFT-OFF!', miss: 'WEAK START...' }[g]); } X.sync += { perfect: .08, good: .04, miss: 0 }[g]; ui.setSync(X.sync); thrust = g;
  }
  arms.lean([-.16, 0, 0]); arms.look(-.12, 0); arms.pose(.18); inside = false; cam.follow = null;
  // LAUNCH, as on a carrier: the shuttle drags the jet down the whole track and stops dead against the buffers; the jet does not.
  A.sfx('launch', 1.2); A.say('h5'); A.loop('wind', .2, .8); e.addShake(1); for (const x of [-1, 1]) for (let i = 0; i < 3; i++) fx.dust(v3(x * (1.6 + i), .4, -3 - i * 2), 3, 1.8, '#f2ece0', 1, 3); cam.job++; cam.follow = null;
  {
    const cp = cam.p.clone(), cf = cam.fov, Z1 = TRACK.end - 7.75, T1 = 1.75, V1 = Z1 * 2.1 / T1, dip = { perfect: .7, good: 1.5, miss: 3.0 }[thrust]; let t = 0, z = 0, zj = 0, hit = 0, vj = V1, st = 0, off = 0;
    await k.until(() => zj > MOUTH.z - 18 || X.skipping, (_, __, dt) => {
      t += dt; const q = clamp(t / T1);
      if (!hit) { // on the shuttle
        z = zj = Z1 * q ** 2.1; st -= dt; if (st < 0) { st = .045; fx.dust(v3(rnd(-.4, .4), .25, z - 2.6), 1, .8 + q, '#f4f8ff', .7, 1.6); if (q > .45) for (const x of [-1, 1]) fx.sparks(v3(x * 1.3, .3, z - 1.6), 3, '#ffd070', 12, .3, .7); }
        j.root.position.set(0, SEAT.y + Math.sin(t * 60) * .02 * q, z); j.root.rotation.set(0, 0, Math.sin(t * 47) * .012 * q); e.shake = Math.max(e.shake, .12 + q * .3); if (A.loops.wind) A.loops.wind.g.gain.value = .1 + q * .6;
        if (q >= 1) { hit = .0001; A.sfx('clang', 1.5, .7); A.sfx('boom_s', 1.1, .8); A.sfx('dock', 1); A.sfx('launch', .9, 1.35); e.addShake(2.2); X.flash('#fff4d8', .35, .16); for (const x of [-1, 1]) { fx.sparks(v3(x * 1.2, .7, Z1 + 2.6), 34, '#ffe08a', 30, .7, 1.6); fx.dust(v3(x * 1.6, .7, Z1 + 2.4), 5, 1.7, '#f4f8ff', .9, 6); fx.dust(v3(x * 2.6, .5, Z1 - .5), 3, 1.3, '#f4f8ff', .8, 5); } fx.ring(v3(0, 1.2, Z1 + 2.6), 5, '#fff0c0', .3, { flat: false }); }
      } else { // the shuttle has stopped; he is flying
        hit += dt; vj += dt * (hit < .22 ? -30 : 95); zj += vj * dt * .62; off = zj - Z1; const s = smooth(off / 34); const y = SEAT.y - Math.sin(clamp(off / 58) * PI) * dip + smooth((off - 40) / 60) * 5; j.root.position.set(0, y, zj); j.root.rotation.set(Math.sin(clamp(off / 26) * PI) * .07 * dip - smooth((off - 22) / 34) * .2, 0, Math.sin(clamp(hit / .7) * PI) * -.1); fl.set(1.5 + smooth(hit / .25) * .7); X.sl.set(.6 * Math.exp(-hit * 7), 0, '#fff');
      }
      // the shuttle rams the buffers, rebounds and settles
      const push = hit ? Math.exp(-hit * 7) * Math.sin(Math.min(hit * 26, PI) + Math.max(0, hit * 26 - PI) * .8) : 0; H.b.cradle.position.z = (hit ? Z1 : z) + (hit ? push * 1.15 : 0); day.ram.position.z = hit ? Math.max(0, push * 1.15) + (1 - Math.exp(-hit * 40)) * .25 : 0;
      // the camera rides the shuttle: it hangs back under the thrust and is thrown forward when everything stops
      const lag = smooth(q * 1.15) * 1.5, lurch = hit ? (Math.exp(-hit * 4.2) * Math.sin(hit * 11) * 3.4 + smooth(hit / .5) * 1.0) : 0, w = smooth(t / .9); cam.p.set(lerp(cp.x, 3.5, w), lerp(cp.y, 4.7, w) - (hit ? Math.exp(-hit * 6) * Math.sin(hit * 14) * .5 : 0), (hit ? Z1 : z) + lerp(cp.z, -9.6, w) - lag * (hit ? Math.exp(-hit * 8) : 1) + lurch);
      const f = hit ? smooth(hit / .35) : 0; cam.l.set(lerp(0, 0, f), lerp(lerp(2.3, 1.6, w), j.root.position.y + .3, f), Math.max(6, (hit ? Z1 : z) + lerp(6, 13, w)) * (1 - f) + zj * f); cam.fov = lerp(cf, 66, smooth(q)) - (hit ? (1 - Math.exp(-hit * 5)) * 12 : 0); cam.roll = hit ? Math.exp(-hit * 6) * Math.sin(hit * 17) * .05 : 0; if (!hit) X.sl.set(smooth((q - .3) / .6) * .34, 0, '#fff');
    });
    day.ram.position.z = 0; T.g.visible = true; T.lamp.count = T.lamps; arms.look(0, 0); arms.pose(.3); if (!X.skipping) await escape(X, T, j, fl, { z: zj, v: vj * .62, y: j.root.position.y }); A.unloop('wind', .3);
  }
  armT(); arms.done(); C.g.visible = false; e.cam.near = near; e.cam.updateProjectionMatrix();
  X.flash('#ffffff', 1, .4); if (!X.skipping) A.sfx('splash', .8, .8); cam.roll = 0; cam.up = null; T.g.visible = false; fl.kill(); crew(); X.sl.set(0); H.g.remove(j.root); j.lid = true; j.open = 0; j.pilot.root.visible = true; X.skipHit();
}

