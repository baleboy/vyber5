// The Star Blade, caught in flight, in one take from behind him: up out of the clouds, Nagisa over his head, the blade away, and down after it.
// Flown like the docking: a cross shows where his open hand is heading, brackets sit on the hilt. He gains on it while the cross is inside them.
// Nothing is lost for good: off the mark it only draws away, and the clouds come nearer. By the time they reach the clouds he has it anyway.
import { THREE, v3, clamp, lerp, smooth, fxMaterial } from './engine.js';
import { burners, VP, mix } from './cast.js';
import { cross, corners, label, HUD } from './hud.js';
import { BB_VERT } from './fx.js';
import { A } from './audio.js';
import { AUTO, rnd } from './core.js';
const PI = Math.PI, damp = (a, b, r, dt) => lerp(a, b, 1 - Math.exp(-dt * r)), T0 = 1.5, T1 = 3.1, FAR = 46, LATE = 12.5, FLOW = 78;
// a cumulus: a heap of round lobes on a flatter foot, each one lit on top; two tones and a rim, like the painted sky behind
const PUFF = `uniform float uA,uSeed; float h(float i){ return fract(sin(i*12.99+uSeed*78.2)*437.5); }
void main(){ vec2 p=(vUv-.5)*2.; float n=texture(uNoise,p*.21+uSeed).r*.6+texture(uNoise,p*.6+uSeed).r*.4-.5; float D=-9.,T=-9.; for(float i=0.;i<9.;i++){ float u=(i+.5)/4.5-1., r=mix(.16,.40,(1.-u*u)*(.45+.55*h(i))); vec2 c=vec2(u*.66,-.30+r*.55+h(i+20.)*.34*(1.-u*u)); vec2 q=p-c; float d=r-length(q)+n*.13; if(d>D){ D=d; } float l=q.y/r*.75-q.x/r*.25+d/r*.35; if(d>0.) T=max(T,l+c.y*.9); } D=min(D,p.y+.52+n*.3); if(D<0.) discard;
  float l=T+n*.55; vec3 c=l>.62?vec3(1.,.9,.68):l>.22?vec3(.98,.68,.45):l>-.12?vec3(.83,.42,.38):vec3(.55,.27,.38); c*=.95+n*.22; o=vec4(c,uA*smoothstep(0.,.035,D)); }`;
const SEA = `uniform vec2 uGo; uniform vec3 uEye; uniform float uA; float H(vec2 p){ return texture(uNoise,p*.0011).r*.5+texture(uNoise,p*.0031+.37).r*.32+texture(uNoise,p*.0085+.7).r*.18; }
void main(){ vec2 p=vW.xz+uGo; p+=(vec2(texture(uNoise,p*.006).g,texture(uNoise,p*.006+.5).g)-.5)*26.; float n=H(p), m=H(p+vec2(5.,-13.)), g=texture(uNoise,p*.028).r-.5, f=length(vW-uEye); float l=(n-m)*3.4+(n-.5)*1.1+g*.14; vec3 c=mix(vec3(.37,.19,.34),vec3(.50,.25,.37),smoothstep(-.16,-.13,l)); c=mix(c,vec3(.68,.34,.37),smoothstep(.06,.09,l)); c=mix(c,vec3(.90,.55,.42),smoothstep(.25,.28,l)); c=mix(c,vec3(.93,.5,.33),smoothstep(140.,760.,f)*.92); o=vec4(c,uA*(1.-smoothstep(1100.,1400.,f))); }`;

// seize(): hang the blade in his fist. aim(dir, face): which way it points from then on. hands: somebody else at the controls, for tests.
export async function skyCatch(X, { V, S, sword, seize, aim, hands, veil, dive }) {
  const { k, cam, ui, fx, e } = X, over = () => X.skipping, me = hands ?? (bot => AUTO ? bot() : { ax: X.in.ax, ay: X.in.ay });
  const D = v3(), U = v3(), R = v3(1, 0, 0), C = v3(0, 6.5, 0), off = v3(), proj = p => { const q = p.clone().project(e.cam); return [(q.x + 1) / 2, (1 - q.y) / 2, q.z < 1]; };
  let t = 0, x = 0, y = -24, vx = 0, vy = 0, pitch = .75, dist = FAR, on = false, heat = 0, astray = 0, chase = 0, told = 0, near = 0, got = false, step = FAR - 6, gust = 2.2, gx = 0, gy = 0, whoo = 0, cx = 0, cy = 0, fov = 54, ga = 0, sunk = 0, called = false, close = 0;
  const a0 = rnd(6.28), a1 = rnd(6.28), b0 = rnd(6.28), hilt = v3(), from = v3(), path = v3(), REACH = mix(VP.fly, { air: 1, shR: [-2.95, 0, -.05], elR: [-.05, 0, 0], neck: [-.95, 0, 0] });
  const axes = () => { D.set(0, Math.sin(pitch), -Math.cos(pitch)); U.set(0, Math.cos(pitch), Math.sin(pitch)); }, at = (d, a, b) => C.clone().addScaledVector(D, d).addScaledVector(R, a).addScaledVector(U, b);
  const body = (bank = vx * .05) => { V.root.rotation.set(.1 - pitch - vy * .016, PI, bank); V.root.updateWorldMatrix(true, true); off.copy(V.b.chest.getWorldPosition(v3())).sub(V.root.position); V.root.position.copy(at(0, x, y)).sub(off); V.root.updateWorldMatrix(true, true); };
  const tol = d => lerp(1.45, 3.5, clamp((d - 4) / 38));

  // what goes by: a floor of cloud coming up, and loose cloud streaming past
  const sea = fx.mesh(new THREE.PlaneGeometry(3000, 3000), fxMaterial(SEA, { uGo: { value: new THREE.Vector2() }, uEye: { value: v3() }, uA: { value: 1 } }, { add: false })); sea.rotation.x = -PI / 2; sea.renderOrder = -50; let floor = -30;
  const puffs = Array.from({ length: 38 }, (_, i) => { const m = fx.mesh(new THREE.PlaneGeometry(1, 1), fxMaterial(PUFF, { uA: { value: 0 }, uSeed: { value: rnd(9) }, uRot: { value: rnd(-.3, .3) } }, { add: false, vert: BB_VERT })); m.renderOrder = -10; const p = { m, d: 0, a: 0, b: 0, s: 1 }; p.seed = first => { const w = rnd(6.28), r = rnd(lerp(22, 7, close), 66); p.a = Math.cos(w) * r * 1.25; p.b = Math.sin(w) * r * .8 - 4; p.d = first ? rnd(-20, 190) : rnd(170, 210); p.s = rnd(13, 24) * (r > 34 ? 1.8 : 1); }; p.seed(true); return p; });
  const stream = (dt, v = FLOW) => { for (const p of puffs) { p.d -= v * dt; if (p.d < -24) p.seed(); p.m.position.copy(at(p.d, p.a, p.b)); p.m.scale.set(p.s * 1.35, p.s, 1); p.m.material.uniforms.uA.value = .95 * smooth((200 - p.d) / 60) * smooth((p.d + 22) / 18); } sea.position.y = floor; sea.material.uniforms.uGo.value.y -= v * Math.cos(pitch) * dt; sea.material.uniforms.uEye.value.copy(cam.p); };
  const N = 12, tg = new THREE.PlaneGeometry(1, 1, N, 1), trail = fx.mesh(tg, fxMaterial('uniform float uA; void main(){ float a=(1.-vUv.x)*uA*(1.-abs(vUv.y*2.-1.)*.5); o=vec4(vec3(1.,.95,.8)*a,a*.5); }', { uA: { value: 0 } })), tips = [];
  const streak = (p, back) => { tips.forEach(q => q.addScaledVector(D, -back)); tips.unshift(p.clone()); tips.length = Math.min(tips.length, N + 1); const a = tg.attributes.position, u = v3(), c = v3(); for (let i = 0; i <= N; i++) { const q = tips[Math.min(i, tips.length - 1)], r = tips[Math.min(i + 1, tips.length - 1)]; u.copy(q).sub(r).cross(c.copy(cam.p).sub(q)); if (u.lengthSq() < 1e-6) u.copy(R); u.setLength(.34 * sword.root.scale.x * (1 - i / N)); a.setXYZ(i, q.x + u.x, q.y + u.y, q.z + u.z); a.setXYZ(i + N + 1, q.x - u.x, q.y - u.y, q.z - u.z); } a.needsUpdate = true; trail.material.uniforms.uA.value = .8; };
  const clear = () => { trail.parent?.remove(trail); sea.parent?.remove(sea); puffs.forEach(p => p.m.parent?.remove(p.m)); };

  // behind and above his back, a little late in everything
  const view = (dt, a = 6) => { cx = damp(cx, x, a, dt); cy = damp(cy, Math.max(y, -9), a, dt); near = damp(near, clamp(1 - (dist - 4) / 26) * (t > T1 ? 1 : 0), 3, dt); cam.p.copy(at(-17 + near * 2.5, cx * .72 + .6, cy * .6 + 6.6 - near * .6)); cam.l.copy(at(30, cx * .55, cy * .5 + lerp(3.2, .8, smooth((t - .4) / 2.4)))); cam.fov = damp(cam.fov, fov, 3, dt); cam.roll = -vx * .004; };
  const sight = ui.layer((g, _, W, Hh, u) => { if (got || over() || t < T1 - .5) return; g.globalAlpha = smooth((t - T1 + .5) / .5); const h = V.fist(), q = proj(hilt), r = proj(hilt.clone().addScaledVector(R, tol(dist))), p = proj(h.addScaledVector(D, Math.max(0, dist))), col = on ? HUD.green : HUD.amber, z = Math.max(u * 3.4, Math.abs(r[0] - q[0]) * W); corners(g, q[0] * W, q[1] * Hh, z * (1 + .05 * heat * Math.sin(k.t * 20)), u * .5, col); label(g, `${Math.max(0, Math.round(dist * 3))} m`, q[0] * W + z + u * 1.8, q[1] * Hh, u * 3, HUD.white); cross(g, p[0] * W, p[1] * Hh, u * 2, u * .5, col); g.globalAlpha = 1; });

  cam.job++; cam.follow = null; cam.up = null; cam.fov = fov; V.air = true; V.wings(1); V.rig.set(mix(VP.fly, { air: 1 })); V.root.rotation.order = 'YXZ'; V.root.visible = true; V.jets(1.3); S.root.visible = false; S.root.rotation.order = 'YXZ'; axes(); body(); view(1, 99); stream(0); const fl = burners(X, V, V.b.chest, V.jetPts, { len: 5, w: .6, r: [.3, 0, 0] }); let sf = null; A.loop('wind', .5, 1.1); A.sfx('jet', 1, 1.1); X.sl.set(.16, 0, '#fff0d8');
  await k.until(() => got || over(), (_, __, dt) => {
    t += dt; const go = t > T1; pitch = t < 1.2 ? lerp(.75, .1, smooth(t / 1.1)) : lerp(.1, -.36, smooth((t - T0 - .1) / 1.5)); axes(); close = clamp((t - T1 - LATE * .6) / (LATE * .4)); floor = t < T1 ? lerp(-9, -74, smooth(t / 2.2)) : lerp(-74, -13, clamp((t - T1) / LATE) ** 1.35);
    // the stick, and a little rough air
    const h0 = V.fist(), ex = hilt.clone().sub(h0).dot(R), ey = hilt.clone().sub(h0).dot(U), c = go || t > T1 - .6 ? me(() => ({ ax: clamp(ex * .8 - vx * .1, -1, 1), ay: clamp(ey * .8 - vy * .1, -1, 1) })) : { ax: 0, ay: 0 };
    if (t < 1.3) { y = damp(y, 0, 3.4, dt); if (!sunk && y > -11) { sunk = 1; A.sfx('splash', .5, .7); e.addShake(.5); for (let i = 0; i < 3; i++) fx.dust(at(-2 + i * 2, rnd(-3, 3), -8), 5, 5, '#ffdcae', 1.1, 8); } } else { vx += (c.ax * 62 - vx * 4.8) * dt; vy += (c.ay * 54 - vy * 4.8) * dt; x = clamp(x + vx * dt, -11, 11); y = clamp(y + vy * dt, -7, 7); }
    body(); stream(dt);
    // Nagisa: over the camera, over his head, and away once it is gone
    if (t > .35 && !called) { called = true; S.root.visible = true; S.carry(true); S.root.scale.setScalar(1.15); sf = burners(X, S, S.b.body, S.flameAt, { len: 3.4, w: .34, col: '#7ab8ff' }); A.sfx('jet', 1.3, 1.25); ui.chat('nagp', 'Takeshi! Catch! The Star Blade!', null, { jp: 'タケシ！受けとって！スターブレードよ！', min: 1.5, mini: true }); }
    if (S.root.visible) { const q = (t - .35) / (T0 - .35), o = Math.max(0, t - T0); if (t < T0) S.root.position.copy(at(lerp(-34, 23, 1 - (1 - clamp(q)) ** 1.8), lerp(5, .5, q), lerp(17, 11.5, smooth(q)))); else { if (!from.w) from.w = S.root.position.clone(); S.root.position.copy(from.w).add(v3(o * o * 26, o * 9 + o * o * 20, -o * 34)); } S.root.rotation.set(-.1 - o * .5, PI - o * .5, o * 1.9); if (o > 1.7) { S.root.visible = false; sf?.kill(); sf = null; } }
    // the blade: end over end at first, then point down, its hilt towards him, swinging in the wind of its own fall
    if (t >= T0) {
      if (!ga) { ga = 1; S.clamps(0); X.root.attach(sword.root); from.copy(sword.root.position); A.sfx('clang', .8, 1.5); A.sfx('swing', 1, .7); fx.glint(from, 7, '#fff6d8', .4); V.rig.to(REACH, .5, 'io'); }
      const s = t - T0, q = smooth(s / (T1 - T0 + .2)), calm = 1 - clamp(chase / 14) * .3; gust -= dt; if (gust < 0 && go) { gust = rnd(1.5, 2.3); const a = rnd(6.28); gx += Math.cos(a) * 3.6 * calm; gy += Math.sin(a) * 2.6 * calm; A.sfx('whoosh', .35, 1.3); } gx = damp(gx, 0, .9, dt); gy = damp(gy, 0, .9, dt);
      const late = clamp((chase - LATE + 2.5) / 2.5), sx = (Math.sin(a0 * 1.7 + s * .42) * 2.6 + Math.sin(a0 + s * .95) * 3.6 + Math.sin(a1 + s * 2.1) * 1.3) * calm + gx, sy = (Math.cos(b0 + s * .8) * 2.7 + Math.sin(a1 + s * 1.7) * 1.0) * calm + gy + 1;
      path.copy(at(dist, clamp(sx, -7.5, 7.5), clamp(sy, -4.5, 5.5))); if (late) path.addScaledVector(R, -hilt.clone().sub(h0).dot(R) * late).addScaledVector(U, -hilt.clone().sub(h0).dot(U) * late); hilt.lerpVectors(from, path, q); hilt.y += Math.sin(q * PI) * 5; const tum = (1 - smooth(s / 2.4)) * 8.5, w = .8 + .12 * Math.sin(s * 1.9), sw = Math.sin(s * 2.1 + a0) * .95;
      sword.root.visible = true; sword.root.position.copy(hilt); const d = D.clone().multiplyScalar(Math.cos(w)).addScaledVector(R, Math.sin(w) * Math.sin(sw)).addScaledVector(U, Math.sin(w) * Math.cos(sw)).normalize().applyAxisAngle(v3(.8, 0, .6), tum), f = Math.abs(d.y) > .95 ? v3(0, 0, 1) : v3(0, 1, 0), bx = d.clone().cross(f).normalize(); sword.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(bx, d, bx.clone().cross(d))); sword.root.scale.setScalar(lerp(1.05, 2.6, clamp((dist - 3) / 34) * q));
      streak(sword.root.localToWorld(v3(0, 8.4, 0)), 9 * dt); whoo += dt; if (whoo > .5) { whoo = 0; A.sfx('swing', .35, .9 + (1 - dist / FAR) * .5); fx.glint(sword.root.localToWorld(v3(0, 6, 0)), 5, '#fff6d8', .3); }
    }
    if (!told && t > T1 - .9) { told = 1; ui.hint('<b>ARROWS</b> KEEP HIS HAND ON THE HILT', true); k.wait(3).then(() => ui.hint()); }
    if (go) {
      chase += dt; const h = V.fist(), dx = hilt.clone().sub(h).dot(R), dy = hilt.clone().sub(h).dot(U), was = on; on = Math.hypot(dx, dy) < tol(dist) * (was ? 1.12 : 1); X.ask = { k: 'aim', x: dx, y: dy }; if (!on) astray += dt; heat = damp(heat, on ? 1 : 0, 5, dt); if (on && !was) A.sfx('cursor', .5, 1.5);
      const late = clamp((chase - LATE + 2.5) / 2.5); dist = clamp(dist + (lerp(2.6, -9.5, heat) - late * 12) * dt, 1.2, FAR + 4); if (dist < step) { step -= 6; A.sfx('ring', .45, 1.7 - dist / 50); } fl.set(.9 + heat * .5); V.jets(1 + heat * .5); fov = 54 + heat * 7; X.sl.set(.1 + heat * .14, 0, '#fff0d8'); e.addShake(heat * .03 + near * .03); if (A.loops.wind) A.loops.wind.g.gain.value = .35 + heat * .3 + near * .2;
      if (floor > -30 && rnd() < dt * 14) fx.dust(at(rnd(4, 30), rnd(-14, 14), floor * .6), 1, 5, '#ffdcae', .7, 3);
      if (dist < 4.2 && (on || late >= 1)) got = true;
    } view(dt, t < 1.3 ? 12 : 6);
  });
  trail.visible = false; sight.off(); ui.hint(); X.ask = null; const end = () => { fl.kill(); sf?.kill(); clear(); A.unloop('wind', .3); S.root.visible = false; X.sl.set(0); V.jets(0); cam.roll = 0; k.scale = 1; };
  if (over()) { end(); return { grade: 'good', done() { }, async plunge() { } }; }
  // the last metres belong to his hand
  const grade = astray < 1.1 ? 'perfect' : chase < LATE - 2.5 ? 'good' : 'miss', h1 = hilt.clone(), q1 = sword.root.quaternion.clone(), d1 = dist, s1 = sword.root.scale.x; k.scale = .4; A.sfx('whoosh', 1, .6);
  await k.tween(.2, (q, _, dt) => { stream(dt); body(); const h = V.fist(); sword.root.position.lerpVectors(h1, h, smooth(q)); sword.root.scale.setScalar(lerp(s1, 1.05, q)); dist = d1 * (1 - q); view(dt); }, 'in');
  k.scale = 1; if (over()) { end(); return { grade, done() { }, async plunge() { } }; } seize(); aim([D.x, D.y, D.z], [0, 1, 0]); const hd = V.fist(); X.impact(.13); A.sfx('dock', 1.3, 1.2); A.sfx('sword', 1.2); X.flash('#fff0d0', .5, .2); e.addShake(1); fx.ring(hd, 6, '#fff0b0', .5, { flat: false }); fx.sparks(hd, 26, '#ffe8b0', 22, .5, 1.6); ui.showGrade(grade, { perfect: 'PERFECT CATCH!!', good: 'GOT IT!', miss: 'JUST IN TIME!' }[grade]); await k.wait(.22);
  // out of the dive, skimming the clouds, and round to face us with the sun behind him and the blade up
  const p0 = pitch, x0 = x, y0 = y, f0 = floor, V0 = V.root.position.clone(), bk = vx * .05, cp = cam.p.clone(), cl = cam.l.clone(), cf = cam.fov, u = v3(), sg = x > 0 ? -1 : 1; let sp = 0, flip = 0, acc = 0; vx = vy = 0; A.sfx('jet', 1.2, 1.4); V.rig.to(mix(VP.fly, { air: 1, hips: [.5, 0, 0], shR: [-2.9, 0, -.3], neck: [-.5, 0, 0] }), .5, 'io');
  await k.tween(1.5, (q, _, dt) => {
    pitch = lerp(p0, .05, smooth(q * 1.5)); axes(); const w = smooth(q), tr = smooth((q - .3) / .62); floor = lerp(f0, Math.min(f0, -26), smooth((q - .2) / .8)); x = x0 * (1 - w); y = y0 * (1 - w); stream(dt, FLOW * (1 - w * .82));
    V.root.rotation.set((.1 - pitch) * (1 - tr), PI + sg * (PI - .35 * sg) * -tr, bk * (1 - w) + sg * Math.sin(tr * PI) * .55); V.root.updateWorldMatrix(true, true); off.copy(V.b.chest.getWorldPosition(v3())).sub(V.root.position); const want = at(0, x, y).sub(off); V.root.position.copy(want).lerp(v3(0, 0, 0), smooth((q - .55) / .45));
    if (!flip && q > .42) { flip = 1; V.rig.to(mix(VP.swordHigh, { air: 1 }), .45, 'io'); } u.copy(D).multiplyScalar(1 - tr).add(v3(.16 * tr - sg * Math.sin(tr * PI) * .7, tr, -.1 * tr)).normalize(); aim([u.x, u.y, u.z], [0, .2 * (1 - tr), 1]);
    acc += dt; if (q < .7 && acc > .05) { acc = 0; fx.dust(v3(rnd(-7, 7), Math.max(floor + 4, -12), rnd(-8, 6)), 1, 5, '#ffdcae', .9, 5); } const v = smooth(q * .9 + .05); cam.p.lerpVectors(cp, v3(2.8, 1.6, 19), smooth(q)); cam.l.lerpVectors(cl, v3(0, 10.6, 0), smooth(q)); cam.fov = lerp(cf, 54, v); cam.roll *= .9; X.sl.set(.3 * (1 - q), 0, '#fff0d8'); fl.set(1.3 * (1 - q * .8));
  }, 'lin');
  fl.kill(); sf?.kill(); A.unloop('wind', .6); S.root.visible = false; X.sl.set(0); V.jets(0); cam.roll = 0; V.root.position.set(0, 0, 0); V.root.rotation.set(0, .35, 0); aim([.16, 1, -.1], [0, 0, 1]); const drift = k.every((_, __, dt) => stream(dt, FLOW * .18));
  // and back the way he came: head down into the floor of cloud, until it closes over the camera
  const plunge = async () => {
    drift(); if (over()) return; V.rig.set(dive ?? REACH); V.air = true; V.jets(1.3); const f = burners(X, V, V.b.chest, V.jetPts, { len: 5, w: .8, r: [.3, 0, 0] }); pitch = -.35; x = y = cx = cy = vx = vy = near = 0; t = 9; dist = FAR; fov = 62; cam.fov = 56; cam.job++; A.sfx('jet', 1.2, 1.2); A.sfx('whoosh', 1, .7); puffs.forEach(p => p.seed(true)); let s = 0;
    await k.until(() => s >= 1.25 || over(), (_, __, dt) => { s += dt; const q = clamp(s / 1.25); pitch = lerp(-.35, -.78, smooth(q * 1.4)); axes(); floor = lerp(-66, -7, q * q); body(Math.sin(q * PI) * -.25); aim([-D.x, -D.y * .8 + .3, -D.z], [1, 0, 0]); stream(dt, FLOW * 1.25); view(dt, s < .05 ? 99 : 8); X.sl.set(.25, 0, '#fff0d8'); veil?.set(smooth((q - .7) / .27), -1); }); f.kill(); veil?.set(1, -1);
  };
  return { grade, secs: chase, plunge, done: () => { drift(); clear(); } };
}
