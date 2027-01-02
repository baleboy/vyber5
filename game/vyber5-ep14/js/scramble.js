// Act 1b: the scramble, one unbroken take. Run-up -> grips -> rocket sled -> leap -> change in mid-air -> skydive -> into the Hawk's seat.
// Takeshi is one body all the way: a point (his hips), an attitude and a size. Each stage only moves that body; the camera is a chain of shots that melt into each other.
import { THREE, G, v3, clamp, lerp, smooth, ease, mulberry } from './engine.js';
import * as W from './world.js';
const SY = W.SILO.H;
import { PAL } from './vyber.js';
import { makeHawk, makeRiki, HPOSE } from './cast.js';
import { runPose } from './human.js';
import { SEAT } from './launch.js';
import { Kit, torus, plate, box, paint } from './geo.js';
import { trace, label, HUD } from './hud.js';
import { Race, showoff, makeJet, setSled, SEAT_S } from './slide.js';
import { Sled, sledPose, DRIVE } from './sled.js';
import { A } from './audio.js';
import { AUTO, rnd } from './core.js';
const PI = Math.PI, HIP = 5.4, XA = v3(1, 0, 0), YA = v3(0, 1, 0), ZA = v3(0, 0, 1), UP = v3(0, 1, 0);
const rx = a => new THREE.Quaternion().setFromAxisAngle(XA, a), ry = a => new THREE.Quaternion().setFromAxisAngle(YA, a), rz = a => new THREE.Quaternion().setFromAxisAngle(ZA, a);
const damp = (k, dt) => 1 - Math.exp(-k * dt), SIT = DRIVE.rec;

// ---------- the camera: every shot is a function that fills {p, l, up, fov}; go() melts the running one into the next ----------
class Take {
  constructor(cam, k) { this.cam = cam; this.k = k; this.f = null; cam.track(() => { if (!this.f) return; const o = this.f(); cam.p.copy(o.p); cam.l.copy(o.l); cam.up = o.up; cam.fov = o.fov; cam.roll = o.roll ?? 0; }); }
  go(f, d = 0, e = ease.io) { const a = this.f, t0 = this.k.t; if (!a || !d) { this.f = f; return; } const o = { p: v3(), l: v3(), up: v3() }; const g = () => { const q = clamp((this.k.t - t0) / d); if (q >= 1) { if (this.f === g) this.f = f; return f(); } const w = e(q), A0 = a(), B = f(); o.p.lerpVectors(A0.p, B.p, w); o.l.lerpVectors(A0.l, B.l, w); o.up.lerpVectors(A0.up, B.up, w).normalize(); o.fov = lerp(A0.fov, B.fov, w); o.roll = lerp(A0.roll ?? 0, B.roll ?? 0, w); return o; }; this.f = g; }
}

export async function scramble(X) {
  const { k, cam, ui, fx, e } = X; X.mood('base');
  // ---- the whole route stands before he takes the first step
  const C = X.chuteSet ??= W.buildChute(), K = X.deckSet ??= W.buildDeck(C.start), S = X.siloSet ??= W.buildSilo(), H = X.hangar ??= W.buildHangar(), j = X.jet ??= makeHawk(X), civ = X.civ ??= makeRiki(X, { outfit: 'civ' }), suit = X.pilot ??= makeRiki(X, { outfit: 'suit' });
  X.use(K.g, C.g, S.g, H.g); H.g.add(j.root); j.fly(); j.burn(0); j.root.scale.setScalar(SEAT.JS); j.root.position.set(0, SEAT.y, 0); j.root.rotation.set(0, 0, 0); j.lid = true; j.open = 1; j.pilot.root.visible = false; SEAT.reset(H);
  const B = { p: v3(), q: new THREE.Quaternion(), s: .3, act: civ, wind: v3(0, 0, -8) };
  for (const p of [civ, suit]) { X.root.add(p.root); X.actor(p); p.ride = true; p.lastM = null; p.rig.idle = .5; p.rig.jit = 0; p.rig.fps = 24; p.carry(false); p.helmet(false); p.mouth(0); p.root.visible = p === civ; p.root.rotation.order = 'XYZ'; p.mats.forEach(m => m.uniforms.uClip.value.set(0, 0, 0, -9999)); }
  const put = () => { const o = v3(0, HIP * B.s, 0).applyQuaternion(B.q); for (const p of [civ, suit]) { if (!p.root.visible) continue; p.root.scale.setScalar(B.s); p.root.position.copy(B.p).sub(o); p.root.quaternion.copy(B.q); p.wind.copy(B.wind); } };
  const pose = p => { for (const h of [civ, suit]) { h.rig.from = h.rig.target = p; h.rig.t = 1; } }, to = (p, d, m = 'out') => { for (const h of [civ, suit]) h.rig.to(p, d, m); };
  const scr = v => { const q = v.clone().project(e.cam); return [(q.x + 1) / 2, (1 - q.y) / 2, q.z < 1]; };
  // a closing ring that hangs on a thing in the world; time to go comes from the distance, not from a clock
  const prompt = (at, lead, label, togo, key = 'up') => { let on = true; X.togo = togo; const L = ui.layer((g, t, w, h, u) => { const q = togo(); if (!on || q > lead) return; const s = scr(at()); ui.ring(g, clamp(s[0], .2, .8) * w, clamp(s[1], .27, .6) * h, u * 8.5, -q, lead, label, key); }); return () => { on = false; X.togo = null; L.off(); }; };
  const tip = (...a) => { if (!X.skipping) ui.hint(...a); };
  let sync = 0; const gain = (v, pop) => { sync = Math.min(.34, sync + v); X.sync = sync; ui.setSync(sync, pop); }; X.sync = 0;
  const T = new Take(cam, k), over = () => X.skipping, fogs = q => X.moodMix('base', 'silo', q);
  let race = null, me = () => 0;
  const loop = f => { let done = false; return k.until(() => done || over(), (_, t, dt) => { if (!done && !over() && dt > 0) { done = f(t, dt) === true; put(); race?.tick(dt, me()); } }); };

  // ================= 1. the run-up =================
  const D0 = K.g.position, zBar = D0.z - W.BAR.z, fl = D0.y; let x = 0, z = D0.z - 74, v = 7.5, kick = 0, mash = 0, vx = 0, ph = 0, foot = 0, yaw = 0; e.shadowSize = 7; e.shadowFocus.set(0, fl, z); G.uShadowOn.value = 1; S.g.visible = H.g.visible = false;
  race = new Race(X, C, D0); me = () => z - D0.z; const sled = new Sled(X); X.root.add(sled.root); setSled(C, sled, SEAT_S, 0); X.in.flick = true;
  // the gauge: how fast he is, and who leads
  let gauge = () => [v * 2.4, clamp((v - 5) / 10), v > 13 ? HUD.green : HUD.white]; const meter = ui.layer((g, t, w, h, u) => { if (over()) return; const [V, q, c] = gauge(), x = w - u * 4, y = h * .165, W = u * 34; g.save(); g.textAlign = 'right'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#14060e'; if (race && race.first === null && race.s !== null) { const a = race.gap <= 0; g.font = `${u * 8}px Dela`; g.lineWidth = u * 2; g.strokeText(a ? '1ST' : '2ND', x, y + u * 13); g.fillStyle = a ? '#ffe23a' : '#ff9db8'; g.fillText(a ? '1ST' : '2ND', x, y + u * 13); } g.font = `800 ${u * 6.4}px Barlow`; g.lineWidth = u * 1.8; const T = `${Math.round(V)} KM/H`; g.strokeText(T, x, y); g.fillStyle = c; g.fillText(T, x, y); g.fillStyle = '#14060e'; g.fillRect(x - W - u * .5, y + u * 3.7, W + u, u * 2.4); g.fillStyle = c; g.fillRect(x - W, y + u * 4.2, W * q, u * 1.4); g.restore(); });
  B.p.set(D0.x, fl + HIP * .3, z); pose(runPose(0)); put(); civ.rig.apply(true); civ.settle(30);
  const orb = { az: .55, el: .1, R: 5.2, ly: .25, lz: 0, fov: 46, c: v3(), y: 0 }, ob = { p: v3(), l: v3(), up: UP, fov: 46 }, orbit = () => { ob.p.set(orb.c.x + Math.sin(orb.az) * Math.cos(orb.el) * orb.R, orb.c.y + Math.sin(orb.el) * orb.R + orb.y, orb.c.z + Math.cos(orb.az) * Math.cos(orb.el) * orb.R); ob.l.set(orb.c.x, orb.c.y + orb.ly, orb.c.z + orb.lz); ob.fov = orb.fov; return ob; };
  const cd = { p: v3(), l: v3(), up: UP, fov: 60 }, chase = () => { cd.p.set(D0.x + x * .6 - 1.5, fl + 2.75, z - 7.6); cd.l.set(D0.x + x * .8 - 1.9, fl + 2.15, z + 7); cd.fov = 54 + (v - 7) * 1.5; return cd; };
  orb.c.copy(B.p); T.go(orbit); X.fade(0, .25); k.tween(1.75, q => { orb.az = lerp(.55, PI, q); orb.el = lerp(.06, .2, q); orb.R = lerp(4.6, 6.4, q); orb.fov = lerp(44, 56, q); }, 'io').then(() => T.go(chase, .6));
  A.loop('alarm', .16); ui.launchHud('脱出シュート', 'Stage 1 · Dive to the Hawk Vyber'); ui.setSync(0); if (!over()) ui.chat('riki', 'Race you to the split, Nagisa!', null, { jp: '分かれ道まで競走だ、渚！', radio: true, min: 1.5, hold: .2 }).then(on => on && !over() && ui.chat('nagisa', "You're on!", null, { jp: '望むところよ！', radio: true, min: 1, hold: .2 })); tip('MASH <b>SPACE</b> TO RUN FASTER!', true);
  let grab = null, off = null; const go1 = () => (zBar - 1.0 - z) / v;
  await loop((t, dt) => {
    const ax = AUTO ? clamp(-Math.sin(t * 1.6) * .8 * (go1() > 1.6 ? 1 : 0)) : X.in.ax, near = clamp(1 - (go1() - .3) / 1.3);
    // every press is a push off the floor; without them he falls back to a trot. Before the grips he keeps what he has
    if (AUTO ? (mash += dt) > .155 : X.in.hit('ok')) { mash = 0; kick += .95; } const k0 = Math.min(kick, 14 * dt); kick -= k0; v = Math.min(15, v + k0 - Math.max(0, v - 6.6) * .82 * dt * (off ? 0 : 1)); z += v * dt;
    vx = lerp(vx, -ax * 7.5 * (1 - near * .8), damp(9, dt)); x += vx * dt; x = lerp(x, 0, near * damp(6, dt)); if (x > 4.1 || x < -2.3) { x = clamp(x, -2.3, 4.1); vx = 0; } if (t > 1.25 && race.s === null) race.start(me()); yaw = lerp(yaw, clamp(vx / v, -.6, .6) * .8, damp(10, dt));
    ph += v * dt * 2 * PI / 6.0; const st = Math.floor(ph / PI + .2); if (st !== foot) { foot = st; A.sfx('step', .22, 1.9 + rnd() * .2); fx.dust(v3(D0.x + x, fl + .06, z - .3), 1, .28, '#cfd8f0', .3, .5); }
    pose(runPose(ph, clamp((v - 7) / 6), yaw * .35)); B.p.set(D0.x + x, fl + HIP * .3, z); B.q.copy(ry(yaw)); B.wind.set(-vx * .5, 1.5, -v * .75); orb.c.copy(B.p); e.shadowFocus.set(D0.x + x, fl, z);
    if (!off && go1() < 1.25) { tip('<b>▲</b> — JUMP FOR THE GRIPS!', true); off = prompt(() => v3(D0.x, fl + W.BAR.y + 1.5, zBar), 1.25, 'JUMP!', go1); }
    if (off && (AUTO ? go1() < .015 : X.in.hit('up')) && go1() < .6) { grab = ui.grade(go1()); return true; } if (go1() < -.07) { grab = 'miss'; return true; }
  });
  off?.(); ui.hint(); if (over()) grab = 'miss'; ui.showGrade(grab, { perfect: 'PERFECT GRAB!!', good: 'GOT IT!', miss: '' }[grab]); gain({ perfect: .04, good: .02, miss: 0 }[grab], 1); A.unloop('alarm', .6);

  // ================= 2. the grips: up, swing, in =================
  let s = 0, th = 0, vt = 0, sp = 0, camTh = 0, cb = 5.3, ch = -.1, two = 0; // s: how far down the chute his hips are; cb, ch: how far behind and above him the camera rides
  const tube = (P, Q, o) => { const f = setSled(C, sled, s, th, { yaw: -vt * .1, roll: vt * .07 + (sp > 5 ? Math.sin(s * 1.7) * .006 : 0), ...o }); sled.seat(P, Q); return f; };
  const ct = { p: v3(), l: v3(), up: v3(0, 1, 0), fov: 62 }, inTube = () => { const b = C.frame(s - cb), a = C.frame(s + 5), a1 = camTh; const u = b.up.clone().multiplyScalar(Math.cos(a1)).addScaledVector(b.side, -Math.sin(a1)); ct.up.copy(u); ct.p.copy(b.c).addScaledVector(u, ch).addScaledVector(b.side, two * .75); ct.l.copy(a.c).addScaledVector(a.side, -two * 1.25).addScaledVector(a.up, -1.0 * Math.cos(a1)).addScaledVector(a.side, 1.0 * Math.sin(a1)); ct.fov = 60 + clamp((sp - 20) / 36) * 26; return ct; };
  me = () => B.p.z - D0.z;
  const P1 = v3(), Q1 = new THREE.Quaternion(), p0 = B.p.clone(), q0 = B.q.clone(), HP = v3(D0.x, fl + W.BAR.y, zBar), arm = 1.62;
  if (grab !== 'miss') {
    to(HPOSE.hang, .16); A.sfx('whoosh', .5, 1.3); const a0 = .62, at = a => v3(0, -Math.cos(a) * arm, -Math.sin(a) * arm).add(HP); const h0 = at(a0);
    await loop((t, dt) => { const q = clamp(t / .17); B.p.lerpVectors(p0, h0, q); B.p.y += Math.sin(q * PI) * .12; B.q.slerpQuaternions(q0, rx(a0 * .8), q); orb.c.copy(B.p); z = B.p.z; x = lerp(x, 0, q); return q >= 1; });
    A.sfx('clunk', .8, 1.5); A.sfx('swing', .7); if (grab === 'perfect') { fx.glint(HP.clone().add(v3(-.5, 0, 0)), 1.6, '#fff0b0', .3); fx.glint(HP.clone().add(v3(.5, 0, 0)), 1.6, '#fff0b0', .3); k.scale = .55; } to(HPOSE.swing, .3, 'io'); T.go(inTube, .95);
    s = -.6; await loop((t, dt) => { const q = clamp(t / .44), a = lerp(a0, -1.12, q * q * (3 - 2 * q)); B.p.copy(at(a)); B.q.copy(rx(a * .95)); z = B.p.z; B.wind.set(0, 2, -9); s = B.p.z - D0.z - .6; return q >= 1; }); k.scale = 1;
    p0.copy(B.p); q0.copy(B.q); to(sledPose(0, 1), .3); A.sfx('whoosh', .7, 1.2); s = B.p.z - D0.z;
  } else { s = B.p.z - D0.z; to(HPOSE.leap, .16); T.go(inTube, .8); e.addShake(.25); }
  // he lets go and drops into the sled that waits inside the mouth
  A.loop('wind', .0); { const s0 = s, drop = grab === 'miss' ? .62 : .38, hop = grab === 'miss' ? .9 : .12; await loop((t, dt) => { const q = clamp(t / drop); sled.seat(P1, Q1); s = lerp(s0, SEAT_S, q); B.p.lerpVectors(p0, P1, q); B.p.y = lerp(p0.y, P1.y, q * q) + Math.sin(q * PI) * hop; B.q.slerpQuaternions(q0, Q1, smooth(q)); if (grab === 'miss' && q > .55 && !B.in) { B.in = 1; to(sledPose(0, 1), .2); } return q >= 1; }); }
  s = SEAT_S; A.sfx('clunk', .9, 1.2); if (!over()) { fx.sparks(sled.root.position.clone(), 10, '#ffd060', 6, .3, .5); e.addShake(grab === 'miss' ? .5 : .25); } to(sledPose(0), .2, 'back');
  // hands on the levers, and the rocket lights
  { const wait = { perfect: .34, good: .46, miss: .8 }[grab]; let lit = false; await loop((t, dt) => { const q = clamp(t / wait); tube(B.p, B.q, { lift: -.05 * Math.sin(clamp(t / .22) * PI) }); cb = lerp(cb, 4.1, damp(5, dt)); ch = lerp(ch, -.75, damp(5, dt)); if (!lit && t > wait - .12) { lit = true; A.sfx('ignite', 1, 1.1); A.sfx('rocket', .7, 1.2); } if (lit) sled.burn(1); return q >= 1; }); }
  sp = { perfect: 30, good: 25, miss: 17 }[grab]; if (!over()) { X.flash('#ffe0b0', .4, .25); e.addShake(.55); fx.dust(sled.root.position.clone(), 5, .8, '#d6def6', .6, 2.4); } A.sfx('whoosh', 1, .9);

  // ================= 3. the chute: a run in rocket sleds. The bends throw him outwards; the bright strip in the lane is the fast way through =================
  const end = C.L, lipS = end - 3.2, hit = C.split - 172, jets = [[C.split - 122, 0], [C.split - 84, .6], [C.split - 46, 0]].map(([s, d]) => makeJet(C, s, C.line(s) + d, fx)); me = () => s;
  const BENDS = C.bends.filter(b => b[1] < C.split - 126); let bn = 0, bq = 0, bt = 0; // the last bend belongs to the steam
  let jump = null, warned = false, early = null, lq = 9, hold = 1, scr0 = 0, puff = 0, blast = 0; const go3 = () => (lipS - s) / Math.max(sp, 10), lipAt = () => { const f = C.frame(end + 3); return f.c.clone().addScaledVector(f.up, 1.2); };
  tip('<b>◀</b><b>▶</b> LEAN INTO THE BENDS — HOLD THE <b>BRIGHT STRIP</b> FOR SPEED', true); k.wait(2.3).then(() => jump === null && !warned && !blast && ui.hint());
  gauge = () => [sp * 5, clamp((sp - 14) / 42), scr0 > .3 ? HUD.red : hold > .6 ? HUD.green : HUD.white];
  A.loop('acid', 0, 2.1);
  await loop((t, dt) => {
    // on the strip he gains speed, on the painted lane he keeps some, on the bare wall he scrapes
    const ln = C.line(s), d = Math.abs(th - ln), q = clamp(1 - (d - .17) / .42); hold = lerp(hold, q, damp(7, dt)); scr0 = lerp(scr0, d > .62 ? clamp((d - .62) / .25) : 0, damp(10, dt)); puff = Math.max(0, puff - dt);
    sp = lerp(sp, puff > 0 ? 39 : lerp(27, 54, hold) - scr0 * 8, damp(puff > 0 ? 4 : scr0 > .2 ? 1.6 : hold > .6 ? .62 : .8, dt)); s += sp * dt; gain(.12 * sp * dt / end * hold * (1 - scr0));
    if (A.loops.wind) { A.loops.wind.g.gain.value = .5 + clamp(sp / 60) * .5; A.loops.wind.s.playbackRate.value = .8 + sp / 70; } if (A.loops.acid) A.loops.acid.g.gain.value = scr0 * .4;
    let ax = -X.in.ax; if (AUTO) { let g = C.line(s + sp * .1); for (const j of jets) if (j.on && j.s > s - 1 && j.s - s < sp * .75 && Math.abs(g - j.th) < .7) g = j.th + (j.th > .2 ? -.8 : .8); ax = clamp((g - th) * 5 - vt * .35, -1, 1); }
    vt += (ax * 12 - Math.sin(th) * 7 - C.bend(s) * sp * sp * .21 - vt * 4.2) * dt; th += vt * dt; { const lo = s < C.twin.to + 1 ? .25 - C.sill(s) : -1.52; if (th > 1.52 || th < lo) { th = clamp(th, lo, 1.52); vt *= -.25; } } const f = tube(B.p, B.q); camTh = lerp(camTh, th * .5, damp(4, dt)); { const g = race.gap, w = race.first === null && !race.done ? smooth((g + 7) / 3) * (1 - smooth((g - 2) / 5)) : 0; two = lerp(two, w * smooth((s - 12) / 20), damp(1.6, dt)); } cb = lerp(cb, (t < .5 ? 6.0 : 4.7) + two * 2.1, damp(3, dt)); ch = lerp(ch, .02, damp(2.5, dt)); sled.burn(puff > 0 ? .3 : .62 + .38 * hold); B.wind.copy(f.t).multiplyScalar(-7 - sp * .16).addScaledVector(f.up, 4.5);
    { const q = Math.round(clamp(vt * .42 + ax * .3, -1, 1) * 3) / 3; if (q !== lq) { lq = q; to(sledPose(q), .3); } }
    if (Math.random() < dt * (scr0 > .3 ? 40 : 22)) { const p = v3(Math.random() < .5 ? -.36 : .36, .05, -1.2).applyQuaternion(sled.root.quaternion).add(sled.root.position); fx.sparks(p, scr0 > .3 ? 4 : 3, scr0 > .3 ? '#ff8a3c' : hold > .6 ? '#d8f0ff' : '#ffd060', scr0 > .3 ? 8 : 5, .28, scr0 > .3 ? .8 : .5); } if (scr0 > .5) e.addShake(dt * 1.5);
    X.slide = { first: race.first, gap: race.gap, s, th, ln, sp, hold, scr: scr0, t, jets, ahead: C.line(s + sp * .25) };
    // each bend is judged when he comes out of it
    { const b = BENDS[bn]; if (b && s > b[0]) { bq += hold * (1 - scr0) * dt; bt += dt; if (s > b[1]) { const a = bq / bt; bn++; bq = bt = 0; if (a > .45 && !over()) { const top = a > .8; gain(top ? .0145 : .006, 1); ui.root.querySelectorAll('.stamp.trick').forEach(q => q.remove()); ui.stamp(top ? 'PERFECT LINE!' : 'GOOD LINE!', 'trick run'); A.sfx(top ? 'perfect' : 'ok', .5, 1.1); if (top) fx.glint(B.p.clone().addScaledVector(f.up, .5), 1.6, '#e8fbff', .3); } } } }
    // who is first at the split
    if (race.first === null && Math.max(s, race.s) > C.twin.to - 7) { const won = s >= race.s; race.first = won ? 'takeshi' : 'nagisa'; if (won) gain(.02, 1); if (!over()) { ui.root.querySelectorAll('.stamp.trick').forEach(q => q.remove()); ui.stamp(won ? 'TAKESHI FIRST!' : 'NAGISA FIRST!', 'trick run'); A.sfx(won ? 'perfect' : 'ring', .6); ui.chat(...(won ? ['riki', 'Too slow, Nagisa!', null, { jp: '遅いぞ、渚！', radio: true, min: 1.2, hold: .2 }] : ['nagisa', 'Too slow, Takeshi!', null, { jp: '遅いわよ、タケシ！', radio: true, min: 1.2, hold: .2 }])); } }
    // the base is hit: the lamps drop out, and the pipes overhead burst one after the other
    if (!blast && s > hit) { blast = 1; race.top = 40.5; /* she has pipes to dodge as well */ A.sfx('boom_l', .9, .8); X.flash('#ffcf9a', .45, .3); e.addShake(1.1); C.lamps(.15); tip('<b>◀</b><b>▶</b> THE PIPES ARE BLOWING — SWERVE!', true); for (let i = 0; i < 5; i++) { const g = C.frame(s + 12 + i * 9); fx.dust(g.c.clone().addScaledVector(g.up, 1.7), 2, .7, '#c9cfe6', .9, 1.6); } k.wait(.12).then(() => C.lamps(1.1)); k.wait(.24).then(() => C.lamps(.25)); k.wait(.42).then(() => C.lamps(1.3)); }
    for (const j of jets) { if (blast && !j.on && j.s - s < 64) j.burst(); j.up(dt); if (j.on && !j.hit && Math.abs(j.s - s) < .9) { if (Math.abs(j.th - th) < .35) { j.hit = true; puff = .4; vt += (th >= j.th ? 1 : -1) * 2.6; X.flash('#ffffff', .55, .35); e.addShake(.7); A.sfx('hit', .6, .8); gain(-.012); fx.dust(B.p.clone(), 5, .9, '#f2f6ff', .6, 3); } else if (!j.past) { j.past = 1; gain(.006, 1); A.sfx('whoosh', .6, 1.6); } } }
    if (blast === 1 && s > C.split - 42) { blast = 2; if (!warned) ui.hint(); }
    X.sl.set(clamp((sp - 20) / 30) * (.42 - .32 * two), 0, hold > .6 ? '#d8f4ff' : '#cfe0ff');
    if (s > end - 95) { S.g.visible = H.g.visible = true; fogs(clamp((s - end + 60) / 60) * .6); } if (s > 60) K.g.visible = false;
    if (!warned && go3() < 1.5) { warned = true; tip('<b>▲</b> — JUMP AT THE BUFFERS!', true); off = prompt(lipAt, 1.3, 'JUMP!', go3); }
    if (warned && !early && (AUTO ? go3() < .015 : X.in.hit('up')) && go3() < .7) { early = ui.grade(go3()); off(); ui.hint(); ui.showGrade(early, { perfect: 'PERFECT JUMP!!', good: 'GOOD JUMP!', miss: 'TOO EARLY!' }[early]); if (early === 'perfect') { jump = early; return true; } }
    if (s >= lipS + .7) { jump = early ?? 'miss'; if (!early) { off(); ui.hint(); ui.showGrade('miss', 'TOO LATE!'); } return true; }
  });
  off?.(); ui.hint(); jump ??= 'miss'; gain({ perfect: .05, good: .025, miss: 0 }[jump], 1); meter.off(); jets.forEach(j => j.off()); race.hide(); race = null; C.lamps(1.3); X.sl.set(0); X.in.flick = false; A.unloop('wind', .5); A.unloop('acid', .2); G.uShadowOn.value = 0;

  // ================= 4. the leap, and the change in mid-air =================
  const pw = { perfect: 1, good: .72, miss: .42 }[jump], hgt = 2.6 + 3.2 * pw + clamp((sp - 25) / 28) * 1.4; p0.copy(B.p); q0.copy(B.q); const y0 = p0.y, x0 = p0.x, z0 = p0.z; A.sfx('whoosh', 1.1, .8); if (!over()) { fx.dust(p0.clone(), 5, 1, '#dfe8ff', .5, 3); fx.ring(p0.clone(), 3, '#ffe9a8', .4, { flat: false }); e.addShake(.3); }
  { const a = s; k.tween(.1, q => { s = lerp(a, end - 2.75, q); tube(P1, Q1, { yaw: 0, roll: 0 }); }, 'lin').then(() => { if (over()) return; sled.burn(0); A.sfx('clang', .8, .9); fx.sparks(sled.root.localToWorld(v3(0, .4, .9)), 14, '#ffd060', 8, .4, .6); e.addShake(.35); }); }
  to(HPOSE.leap, .16); orb.az = PI; orb.el = .16; orb.R = 6.4; orb.fov = 62; orb.ly = .1; orb.lz = 0; orb.y = 0; orb.c.copy(B.p); const MO = v3(x0, SY + 2.35, 0), cz = cam.p.z, ex = { p: cam.p.clone(), l: v3(), up: v3(0, 1, 0), fov: cam.fov }, xp = cam.p.clone(), xl = v3(), out = q => { const w = smooth(q * 1.5); ex.p.set(lerp(xp.x, 0, w), lerp(xp.y, MO.y, w), lerp(xp.z, -11.2, 1 - (1 - q) ** 1.6)); ex.fov = lerp(xf, 66, q); return ex; }, xf = cam.fov, exit = () => { ex.l.copy(orb.c); return ex; }; T.go(exit, .22); let turn = null; const flip = jump === 'perfect' ? -2 * PI - SIT : jump === 'good' ? -SIT : -SIT + .35, dq = f => { const u = q0.clone().multiply(rx(-SIT)); return u.slerp(new THREE.Quaternion(), f); };
  let beat = 0; const TX = .56, TJ = 3.4; await loop((t, dt) => {
    // quick off the lip, then he hangs at the top as long as the change needs
    const r = 1 - Math.pow(1 - clamp(t / 1.05), 2.6), d = Math.max(0, t - 2.5); B.p.set(lerp(x0, 0, smooth(t / 1.6)), y0 + hgt * r - d * d * 7, z0 + (lerp(z0, -1.6, 1 - Math.pow(1 - clamp(t / 1.7), 2.2)) - z0)); B.vy = -14 * d;
    const fq = clamp(t / (jump === 'perfect' ? .92 : .6)), tw = jump === 'miss' ? Math.sin(t * 9) * .25 * (1 - clamp(t / 1.1)) : 0; B.q.copy(dq(smooth(fq * 1.3))).multiply(rx(SIT + flip * ease.io(fq) + (jump === 'miss' ? -.35 * smooth((t - .7) / .5) : 0))).multiply(rz(tw)); B.wind.set(2.5, 3 - r * 2 + d * 10, -3.5);
    orb.c.lerp(B.p, damp(16, dt)); const c = smooth((t - TX) / .85), c2 = smooth((t - 1.6) / 1.4);
    if (t < TX) out(t / TX); else { if (!turn) { const r = ex.p.clone().sub(orb.c), l = r.length(); turn = { az: PI, el: Math.asin(clamp(r.y / l, -1, 1)), R: l }; orb.az = PI; T.go(orbit, .12); } orb.az = lerp(turn.az, 2 * PI + .42, c) - .75 * c2; orb.el = lerp(turn.el, -.2, c) + .08 * c2; orb.R = lerp(turn.R, 4.4, c) - .45 * c2; orb.fov = lerp(66, 45, c); orb.ly = lerp(.0, .16, c); }
    X.moodMix('base', 'silo', .6 + .4 * c); G.uLight.value.lerp(v3(-.35, .5, .8).normalize(), smooth(c)).normalize();
    if (beat === 0 && t > .22) { beat = 1; if (jump === 'perfect') to(HPOSE.tuck, .2); } if (beat === 1 && t > 1.0) { beat = 2; to(HPOSE.cross, .26, 'io'); A.say('h3'); A.sfx('charge', .5, 1.6); }
    // the suit runs up his body behind a line of light
    if (beat === 2 && t > 1.55) { beat = 3; suit.root.visible = true; suit.rig.time = civ.rig.time; suit.tails.forEach(q => { q.mesh.visible = false; q.new = true; }); suit.lastM = null; X.flash('#fff6d0', .7, .3); A.sfx('power', .9, 1.2); to(HPOSE.burst, .3, 'back'); put(); suit.rig.apply(true); fx.ring(B.p.clone(), 4.5, '#ffe9a0', .5, { flat: false }); fx.sparks(B.p.clone(), 24, '#ffe08a', 11, .6, .7); ui.stamp('チェンジ!!', 'low', 'VYBER SUIT ON!'); }
    if (beat === 3) { const q = clamp((t - 1.55) / .6), n = UP.clone().applyQuaternion(B.q), foot = v3(0, -HIP * B.s, 0).applyQuaternion(B.q).add(B.p), h = lerp(-.1, 8.2, q) * B.s, w = n.dot(foot) + h; suit.mat.uniforms.uClip.value.set(n.x, n.y, n.z, w); civ.mat.uniforms.uClip.value.set(-n.x, -n.y, -n.z, -w); if (Math.random() < dt * 60) { const a = rnd(6.28); fx.sparks(foot.clone().addScaledVector(n, h).add(v3(Math.cos(a) * .5, 0, Math.sin(a) * .5)), 3, '#fff2b0', 6, .3, .5); }
      if (!B.band) { B.band = 1; } if (Math.floor(q * 6) !== B.bn) { B.bn = Math.floor(q * 6); fx.ring(foot.clone().addScaledVector(n, h), 1.5, '#fff0b0', .28); }
      if (q >= 1) { beat = 4; suit.mat.uniforms.uClip.value.set(0, 0, 0, -9999); civ.mat.uniforms.uClip.value.set(0, 0, 0, -9999); suit.tails.forEach((T2, i) => { T2.mesh.visible = true; T2.p.forEach((v, n) => { v.copy(civ.tails[i].p[n]); T2.o[n].copy(civ.tails[i].o[n]); }); T2.new = false; }); civ.root.visible = false; B.act = suit; } }
    if (beat === 4 && t > 2.32) { beat = 5; suit.helmet(true); suit.mouth(1); to(HPOSE.hero, .22, 'back'); A.sfx('clunk', .9, 1.4); A.sfx('eyes', .6, 1.3); X.flash('#fff', .35, .15); fx.glint(B.p.clone().add(v3(-.12, 1.15, .4)), 1.5, '#fff', .45); }
    X.sl.set(.42 * smooth((t - 1.1) / .4) * (1 - smooth((t - 3.0) / .4)), 0, beat >= 3 ? '#ffe9a8' : '#b8c8ff');
    return t > TJ;
  });
  sled.off(); if (over()) { suit.root.visible = true; } civ.root.visible = false; B.act = suit; for (const h of [civ, suit]) h.mats.forEach(m => m.uniforms.uClip.value.set(0, 0, 0, -9999)); suit.tails.forEach(q => { q.mesh.visible = true; }); suit.helmet(true); suit.mouth(0);

  // ================= 5. skydive =================
  X.mood('silo'); G.uLight.value.set(-.35, .5, .8).normalize(); const li0 = G.uLight.value.clone(), li1 = v3(-.25, .93, -.28).normalize(), az0 = orb.az, el0 = orb.el, rr0 = orb.R, fv0 = orb.fov, Y1 = 27; let vy = B.vy ?? -10, px = 0, pz = -1.6, ux = 0, uz = 0, pit = 0, rol = 0, trick = null, did = new Set(), n = 0, teased = false, q1 = B.q.clone(), stance = ''; A.loop('wind', .1); const gd = rnd() < .5 ? -1 : 1, ga = rnd(6.28); let aim = 9; ux = gd * (jump === 'perfect' ? 3.5 : jump === 'good' ? 5 : 6.5); // he leaves the lip with some drift, and the shaft has its own wind
  tip('<b>ARROWS</b> STEER &nbsp; <b>SPACE</b> + DIRECTION — AIR TRICKS', true); k.wait(5).then(() => ui.hint());
  const sight = ui.layer((g, t, w, h, u) => { if (B.p.y < Y1 + 6 || t < 1.0) return; const s0 = scr(v3(0, 3, .7)); if (!s0[2]) return; const d = B.p.y, r = u * (3.4 + 260 / Math.max(40, d)), a = clamp((t - 1) * 3), cx = s0[0] * w, cy = s0[1] * h, on = Math.hypot(px, pz - .5) < 1.6; g.save(); g.globalAlpha = a; g.translate(cx, cy); g.rotate(t * .5); trace(g, on ? HUD.green : HUD.amber, u * .5, () => { for (let i = 0; i < 4; i++) { const q = i * PI / 2 + .3; g.moveTo(Math.cos(q) * r, Math.sin(q) * r); g.arc(0, 0, r, q, q + .97); } }); g.rotate(-t * .5); label(g, `HAWK ${Math.round(d * .6)} m`, r + u * 1.6, 0, u * 2.8, HUD.white); g.restore(); });
  const TR = { none: ['SOMERSAULT!', XA, 2 * PI, 'tuck', .62], up: ['DIVE ROLL!', XA, 2 * PI, 'tuck', .5], down: ['BACK FLIP!', XA, -2 * PI, 'tuck', .66], left: ['BARREL ROLL!', YA, 2 * PI, 'pencil', .56], right: ['BARREL ROLL!', YA, -2 * PI, 'pencil', .56] }; let au = .9;
  await loop((t, dt) => {
    const ax = AUTO ? clamp(px * .35, -1, 1) : X.in.ax, ay = AUTO ? clamp(-pz * .35, -1, 1) : X.in.ay, near = clamp((Y1 + 19 - B.p.y) / 19), dn = smooth(t / 1.0);
    vy = lerp(vy, -(34 + Math.max(0, ay) * 13 - Math.max(0, -ay) * 9), damp(1.15, dt)); ux = lerp(ux, -ax * 11, damp(3.2, dt)); uz = lerp(uz, ay * 9, damp(3.2, dt)); { const g = (1 - near) * 2.4 * smooth(t / 1.2); px += (ux + g * Math.sin(ga + t * .55)) * dt; pz += (uz + g * .8 * Math.cos(ga + t * .43)) * dt; } if (B.p.y > 46) aim = Math.hypot(px, pz - .5); { const r = Math.hypot(px, pz); if (r > 8.4) { px *= 8.4 / r; pz *= 8.4 / r; ux *= .6; uz *= .6; } } pz = clamp(pz, -7, 5.2); px = lerp(px, 0, near * damp(6, dt)); pz = lerp(pz, .5, near * damp(6, dt)); B.p.set(px, B.p.y + vy * dt, pz);
    pit = lerp(pit, 1.36 + ay * .5, damp(5, dt)); rol = lerp(rol, ax * .75, damp(5, dt)); const body = rz(-ux * -.02).multiply(rx(pit)).multiply(ry(rol)); 
    if (!trick && (AUTO ? t > au : X.in.hit('ok')) && B.p.y > Y1 + 14) { const dir = AUTO ? ['left', 'none', 'right', 'down'][n % 4] : Math.max(Math.abs(X.in.ax), Math.abs(X.in.ay)) < .4 ? 'none' : Math.abs(X.in.ax) >= Math.abs(X.in.ay) ? (X.in.ax < 0 ? 'left' : 'right') : X.in.ay > 0 ? 'up' : 'down'; trick = { d: TR[dir], t: 0, dir }; to(HPOSE[trick.d[3]], .14); A.sfx('swing', .7, 1.2); A.sfx('whoosh', .5, 1.5); stance = 't'; au = t + 1.25; }
    if (trick) { trick.t += dt; const q = clamp(trick.t / trick.d[4]); body.multiply(new THREE.Quaternion().setFromAxisAngle(trick.d[1], trick.d[2] * ease.io(q))); if (q >= 1) { n++; const id = trick.dir === 'right' ? 'left' : trick.dir, fresh = !did.has(id); did.add(id); gain(fresh ? .012 : .003, fresh); ui.root.querySelectorAll('.stamp.trick').forEach(q => q.remove()); ui.stamp(trick.d[0], 'trick', n > 1 ? `${n} TRICKS` : ''); A.sfx('ring', .6, 1 + n * .07); fx.ring(B.p.clone(), 1.8, '#bff4ff', .3); trick = null; stance = ''; if (!teased && n >= 3 && did.size >= 2 && !over()) { teased = true; gain(.015, 1); k.wait(.25).then(() => over() || showoff(ui)); } } }
    if (!trick) { const w = ay > .45 ? 'dive' : 'sky'; if (w !== stance) { stance = w; to(HPOSE[w], .32, 'io'); } }
    B.q.slerpQuaternions(q1, body, smooth(t / .55)); B.s = lerp(.3, SEAT.PS, smooth((250 - B.p.y) / 170)); B.wind.set(-ux * .3, 13, -uz * .3 - 2); suit.rig.jit = trick ? 0 : .012;
    // over his head and in behind: from facing him to looking down past his back at the jet
    orb.az = lerp(az0, 3 * PI, dn); orb.el = lerp(el0, 1.22, smooth(t / 1.15)); const zs = B.s / .3; orb.R = lerp(rr0, 5.7 * zs + .5, dn); orb.fov = lerp(fv0, 64 + clamp((-vy - 30) / 20) * 12, dn); orb.lz = lerp(0, .75 * zs, dn); orb.ly = lerp(.16, -2.4 * zs, dn); orb.c.x = lerp(orb.c.x, B.p.x * .82, damp(6, dt)); orb.c.z = lerp(orb.c.z, B.p.z * .82, damp(6, dt)); orb.c.y = B.p.y; G.uLight.value.copy(li0).lerp(li1, dn).normalize();
    X.sl.set(clamp((-vy - 18) / 26) * .42 * dn, 0, '#dff0ff'); if (A.loops.wind) A.loops.wind.g.gain.value = .35 + clamp(-vy / 50) * .6; X.moodMix('silo', 'hangar', clamp((150 - B.p.y) / 110)); G.uShadowOn.value = B.p.y < 70 ? 1 : 0; G.uLight.value.lerp(v3(.32, .85, .32).normalize(), clamp((90 - B.p.y) / 60)).normalize();
    if (B.p.y < SY - 45) C.g.visible = false; return B.p.y < Y1;
  });
  sight.off(); ui.hint(); ui.root.querySelectorAll('.stamp.trick').forEach(q => q.remove()); suit.rig.jit = 0; const lg = aim < 1.6 ? 'perfect' : aim < 4 ? 'good' : 'miss';

  // ================= 6. feet first into the open cockpit =================
  p0.copy(B.p); q0.copy(B.q); const seat = v3(0, SEAT.y - 7.15 * SEAT.PS + HIP * SEAT.PS, SEAT.z), az1 = orb.az, el1 = orb.el, r1 = orb.R, f1 = orb.fov, ly1 = orb.ly, lz1 = orb.lz, c0 = orb.c.clone(); X.mood('hangar'); e.shadowSize = 14; e.shadowFocus.set(0, 3, 0); B.s = SEAT.PS; to(HPOSE.drop, .3, 'io'); let sat = false; j.b.body.visible = true;
  await loop((t, dt) => {
    const q = clamp(t / .92), u = 1 - Math.pow(1 - q, 1.35); if (!sat) { B.p.set(lerp(p0.x, seat.x, smooth(q * 1.3)), lerp(p0.y, seat.y, u), lerp(p0.z, seat.z, smooth(q * 1.2))); B.q.slerpQuaternions(q0, new THREE.Quaternion(), smooth(q * 1.7)); B.wind.set(0, 12 * (1 - q), -2); if (q > .62 && B.act.rig.target !== HPOSE.seat) to(HPOSE.seat, .26); }
    const c = smooth(t / 1.75), cy = lerp(c0.y, seat.y, 1 - Math.pow(1 - clamp(t / 1.02), 1.35)); orb.c.set(lerp(c0.x, 0, c), cy, lerp(c0.z, SEAT.z, c)); orb.az = lerp(az1, 4 * PI - .92, ease.io(clamp((t - .15) / 1.6))); orb.el = lerp(el1, .24, smooth((t - .3) / 1.2)); orb.R = lerp(r1, 4.3, c); orb.fov = lerp(f1, 38, c); orb.ly = lerp(ly1, .75, c); orb.lz = lerp(lz1, 0, c);
    X.sl.set(.4 * (1 - clamp(t * 1.6)), 0, '#dff0ff');
    if (q >= 1 && !sat) { sat = true; suit.root.visible = false; j.pilot.root.visible = true; A.sfx('clunk', .9); A.sfx('step', .7); e.addShake(.35); A.unloop('wind', .3); gain({ perfect: .03, good: .015, miss: 0 }[lg], 1); if (lg !== 'miss') ui.showGrade(lg, { perfect: 'PERFECT LANDING!!', good: 'NICE LANDING!' }[lg]); fx.dust(v3(0, 1.2, 0), 4, .8, '#dfe6f4', .5, 1.5); k.tween(.4, q => { j.root.position.y = SEAT.y - Math.sin(q * PI) * .12 * (1 - q); }); }
    return t > 1.8;
  });
  // hand over to the ignition with the camera standing beside the open cockpit
  if (over()) { ui.root.querySelectorAll('.stamp,.grade').forEach(q => q.remove()); orb.c.copy(seat); orb.az = 4 * PI - .92; orb.el = .24; orb.R = 4.3; orb.fov = 38; orb.ly = .75; orb.lz = 0; }
  k.scale = 1; { const o = orbit(); cam.cut(o.p.toArray(), o.l.toArray(), o.fov); cam.up = null; } j.root.position.y = SEAT.y; suit.root.visible = false; j.pilot.root.visible = true; X.sl.set(0); A.unloop('wind'); A.unloop('alarm'); A.loops.wind = null; for (const p of [civ, suit]) { p.ride = false; p.rig.jit = 0; p.rig.idle = 1; p.rig.fps = 12; p.root.rotation.set(0, 0, 0); } C.g.visible = K.g.visible = true; X.skipHit(); X.seated = true; X.sync = sync;
}
