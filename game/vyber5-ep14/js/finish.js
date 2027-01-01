// The end of the duel. Up through the clouds to the Star Blade (skycatch.js), back down through them, and one stroke.
// Clouds close over the camera while the sky is changed, so that the street, the sky and the street again read as one flight.
import { THREE, v3, clamp, lerp, smooth, fxMaterial } from './engine.js';
import { burners, VP, EP, DPOSE, mix } from './cast.js';
import { skyCatch } from './skycatch.js';
import { A } from './audio.js';
import { AUTO, rnd } from './core.js';
const PI = Math.PI, damp = (a, b, r, dt) => lerp(a, b, 1 - Math.exp(-dt * r));
export const HOMEX = -15, FAR = 25; // where he waits, and where it starts its run
const ROAD = ['#8f8a96', '#4a4458'];

// the beast at a gallop: forelegs together, hind legs together, the spine working between them
const gallop = (ph, base) => { const F = (o, x) => { const s = Math.sin(ph + o), c = Math.cos(ph + o); return x ? [-.1 - .75 * s, .15 + .8 * Math.max(0, c)] : [.05 - .7 * s, .1 + .7 * Math.max(0, c)]; }; const [a, b] = F(0, 1), [c, d] = F(.45, 1), [f, g] = F(PI, 0), [h, i] = F(PI + .4, 0); return { ...base, p: [0, -.1 + .45 * Math.max(0, Math.sin(ph + .8)), 0], body: [.1 * Math.sin(ph + 1.4), 0, 0], fhL: [a, 0, .1], fkL: [b, 0, -.1], fhR: [c, 0, -.1], fkR: [d, 0, .1], rhL: [f, 0, 0], rkL: [g, 0, 0], rhR: [h, 0, 0], rkR: [i, 0, 0] }; };
export const galloping = (X, M) => base => { let ph = 0, acc = 0, last = 0; return (dt, rate) => { ph += dt * rate; acc += dt; if (acc > 1 / 12) { acc %= 1 / 12; M.rig.set(gallop(ph, base)); } const n = Math.floor(ph / PI); if (n !== last) { last = n; A.sfx('step', 1.1, .7); X.e.addShake(.3); const p = M.root.position; X.fx.dust(v3(p.x + rnd(-3, 3), .3, p.z + rnd(-2, 2)), 4, 2.4, '#c09a84', .7, 3); } }; };

// cloud across the whole picture: a = how much of it is covered, dir = which way it streams (1: he climbs, -1: he falls)
export function makeVeil(X) {
  const mt = fxMaterial(`uniform float uA,uDir,uT; vec2 h2(vec2 c){ return fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5); }
    // one bank of round lobes, each lit from above; x = how far inside the cloud we are, y = its light
    vec2 bank(vec2 p,float s,float v,float cov,float k){ vec2 q=p*s+vec2(k*7.3,uT*v+k*3.1), c=floor(q); float H=-9.,L=-9.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=c+vec2(i,j), o=h2(g+k*17.); float big=texture(uNoise,g*.043+k*.31).r, R=(.42+.5*o.x)*smoothstep(1.02-cov*1.35,1.3-cov*1.35,big+.18); vec2 d=q-g-.5-(h2(g+3.+k)-.5)*.7; float h=R-length(d*vec2(.92,1.)); if(h>H) H=h; if(h>0.) L=max(L,d.y/max(R,.1)*.62-d.x/max(R,.1)*.16+h*.35); } return vec2(H,L); }
    void main(){ vec2 p=(vUv-.5)*vec2(1.9,1.); float n=texture(uNoise,p*.55+vec2(0.,uT*.12)).r-.5, m=texture(uNoise,p*1.5+vec2(.3,uT*.3)).g-.5; p+=vec2(n,m*.5)*.06; vec3 c=vec3(.62,.32,.40); float al=smoothstep(.93,1.,uA);
      for(int i=0;i<4;i++){ float f=float(i); vec2 b=bank(p,4.6-f*.95,1.5+f*.8,uA*1.08-f*.05,f); if(b.x>0.){ float l=b.y+n*.45+m*.08; vec3 t=l>.44?vec3(1.,.89,.68):l>.1?vec3(.98,.70,.48):l>-.22?vec3(.85,.47,.41):vec3(.64,.33,.40); float e=smoothstep(0.,.035,b.x); c=mix(c,t,e); al=max(al,e); } } if(al<.01) discard; o=vec4(c,al); }`, { uA: { value: 0 }, uDir: { value: 1 }, uT: { value: 0 } }, { add: false, depthTest: false, vert: 'out vec2 vUv; out vec3 vW; void main(){ vUv=uv; vW=vec3(0.); gl_Position=vec4(position.xy,0.,1.); }' });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mt); m.frustumCulled = false; m.renderOrder = 60; m.visible = false;
  const o = { a: 0, set(a, dir) { o.a = a; mt.uniforms.uA.value = a; if (dir) mt.uniforms.uDir.value = dir; const n = X.real.t; mt.uniforms.uT.value += Math.min(.05, Math.max(0, n - (o.n ?? n))) * mt.uniforms.uDir.value; o.n = n; m.visible = a > .01; if (m.parent !== X.fx.root) X.fx.root.add(m); }, open: (d = .6) => { o.set(1); return X.k.tween(d, q => o.set(1 - q), 'lin').then(() => m.parent?.remove(m)); }, off() { o.set(0); m.parent?.remove(m); } }; return o;
}

export function makeFinish(X, H) {
  const { k, cam, ui, fx, e } = X, { V, M, S, D, sword, aim, core, seize } = H, over = () => X.skipping, hands = H.hands ?? (bot => AUTO ? { held: false, ...bot() } : { held: X.in.held('ok') }), LAG = H.lag ?? 0, galloper = galloping(X, M), veil = makeVeil(X);
  // where the blade points, moved smoothly
  const bl = { d: v3(0, 1, 0), f: [0, 0, 1] }; const point = (d, f = bl.f) => { bl.d.set(...d).normalize(); bl.f = f; aim(bl.d.toArray(), f); }, sweep = (to, d, f = bl.f, ez = 'out') => { const a = bl.d.clone(), b = v3(...to).normalize(), id = bl.id = (bl.id ?? 0) + 1; return k.tween(d, q => { if (id !== bl.id) return; const r = a.clone().lerp(b, q); if (r.lengthSq() < .01) r.set(0, 1, .1); point(r.toArray(), f); }, ez); };
  const jets = len => burners(X, V, V.b.chest, V.jetPts, { len, w: .8, r: [.3, 0, 0] });

  // ---- straight up out of the street, with the camera on his heels, into the cloud
  async function rise(x0) {
    V.air = false; V.root.rotation.order = 'YXZ'; V.root.rotation.set(0, PI / 2, 0); V.root.position.set(x0, 0, 0); V.rig.set(VP.guard); V.rig.to({ ...VP.guard, p: [0, -1.5, 0], hips: [.5, 0, 0], neck: [-.5, 0, 0], hipL: [-1.3, .1, .2], knL: [1.5, 0, 0], anL: [-.3, 0, -.1], hipR: [-1.1, -.1, -.2], knR: [1.5, 0, 0], anR: [-.5, 0, .1], shL: [.5, 0, .5], shR: [.5, 0, -.5], elL: [-.5, 0, 0], elR: [-.5, 0, 0] }, .2, 'out');
    const a = v3(x0 - 12, 2, 6.5), b = v3(x0 + 9, 6.2, -1), pos = v3(); let f = null, t = 0, up = false; cam.job++; cam.follow = null; cam.up = null; cam.p.copy(a); cam.l.copy(b); cam.fov = 54; cam.roll = 0; V.jets(.6); A.sfx('charge', .5, 1.3);
    await k.until(() => t >= 1.75 || over(), (_, __, dt) => {
      t += dt; const s = clamp((t - .3) / 1.45), y = 104 * s ** 2.3; if (!up && t > .3) { up = true; f = jets(7); V.air = true; V.jets(1.4); V.rig.to(VP.fly, .2, 'out'); A.sfx('launch', 1.3); A.sfx('jet', 1, 1.2); e.addShake(1.3); fx.dust(v3(x0, .4, 0), 12, 4.5, '#c09a84', 1.4, 9); fx.ring(v3(x0, .3, 0), 11, '#ffe0b0', .5); fx.debris(v3(x0, .3, 0), 12, { col: ROAD, sp: 11, size: .5 }); }
      V.root.position.set(x0 + s * 6, y, 0); V.root.rotation.x = -1.0 * smooth(s * 5); pos.copy(V.root.position); const w = smooth(s * 2.6); cam.p.lerpVectors(a, pos.clone().add(v3(-11.5, lerp(0, -5, s), 5.5 * (1 - s))), w); cam.l.lerpVectors(b, pos.clone().add(v3(3, 9, 0)), smooth(s * 4)); cam.fov = 54 + s * 8; X.sl.set(s * .4, 1, '#fff', 1.57); veil.set(smooth((s - .72) / .26), 1);
    });
    f?.kill(); X.sl.set(0); veil.set(1, 1);
  }
  const clouds = d => veil.open(d);

  // ---- and down again: the cloud opens over the city, and he comes in over the avenue to land in front of it
  const KNEEL = { ...VP.guard, p: [0, -2.1, 0], hips: [.35, 0, 0], waist: [.2, 0, 0], chest: [.1, 0, 0], neck: [-.45, 0, 0], shR: [.5, -.2, -.7], elR: [-.4, 0, 0], shL: [-.5, 0, .5], elL: [-.5, 0, 0], hipL: [-1.3, .2, .35], knL: [1.7, 0, 0], anL: [-.4, 0, -.3], hipR: [-.7, -.2, -.4], knR: [1.6, 0, 0], anR: [-.85, 0, .3], air: 0 };
  const EYE = v3(HOMEX - 17, 4.4, 5.6), AIM = v3(HOMEX + 14, 6.4, -1);
  async function land() {
    const C = new THREE.CubicBezierCurve3(v3(-104, 92, 0), v3(-56, 40, 0), v3(-30, 5, 0), v3(HOMEX, 0, 0)), off = v3(), P = v3(), T = v3(), U = v3(), c = v3(), dur = 1.65; M.root.visible = true; M.root.position.set(FAR, 0, 0); M.root.rotation.set(0, -PI / 2, 0); M.rig.set(EP.pinned); M.core(1.4); D.root.visible = true; D.root.rotation.order = 'YXZ'; D.root.position.set(FAR - 12.5, 0, -.6); D.root.rotation.set(0, PI / 2 + .04, 0); D.rig.set(DPOSE.grip);
    V.root.visible = true; V.root.rotation.order = 'YXZ'; V.air = true; V.wings(1); V.rig.set(DIVE); V.jets(1.2); const f = jets(5); cam.job++; cam.follow = null; cam.up = null; A.sfx('jet', 1.1, 1.3); let t = 0, flare = false;
    const put = q => { const u = 1 - (1 - q) ** 1.25; C.getPoint(u, P); C.getTangent(Math.min(u, .999), T); U.set(-T.y, T.x, 0); const w = smooth((q - .74) / .24), pit = Math.atan2(-T.y, T.x); V.root.rotation.set(lerp(pit + .1, 0, w), PI / 2, 0); V.root.updateWorldMatrix(true, true); off.copy(V.b.chest.getWorldPosition(v3())).sub(V.root.position); c.copy(P).add(v3(0, 6.5, 0)); V.root.position.copy(c).sub(off).lerp(P, w); const b = T.clone().multiplyScalar(w * .6 - 1).add(v3(0, .5 * (1 - w) + w * .3, 0)); if (!flare) point(b.toArray(), [0, 0, 1]);
      const z = smooth((q - .42) / .58); cam.p.copy(c).addScaledVector(T, -17).addScaledVector(U, 6.6).lerp(EYE, z); cam.l.copy(c).addScaledVector(T, 30).addScaledVector(U, 3).lerp(AIM, z); cam.fov = lerp(60, 50, z); cam.p.x = Math.min(cam.p.x, c.x - 14); cam.roll = 0; X.sl.set(.3 * (1 - z), 0, '#ffe8d8'); };
    put(0); await k.until(() => t >= dur || over(), (_, __, dt) => { t += dt; const q = clamp(t / dur); if (!flare && q > .76) { flare = true; V.rig.to({ ...KNEEL, p: [0, -.6, 0] }, .2, 'out'); sweep([-.35, -.5, .45], .25, [0, 0, 1]); } put(q); });
    f.kill(); V.jets(0); X.sl.set(0); V.air = false; V.root.position.set(HOMEX, 0, 0); V.root.rotation.set(0, PI / 2, 0); cam.p.copy(EYE); cam.l.copy(AIM); cam.fov = 50; if (over()) { D.root.visible = false; return; }
    V.rig.to(KNEEL, .08, 'out'); A.sfx('boom_s', 1.3, .8); A.sfx('step', 1.6, .6); e.addShake(1.6); const g = v3(HOMEX, .3, 0); fx.debris(g, 24, { col: ROAD, sp: 13, size: .6 }); fx.ring(g, 12, '#ffe0b0', .5); for (let j = 0; j < 12; j++) { const a = j / 12 * 2 * PI; fx.dust(v3(HOMEX + Math.cos(a) * 3.5, .3, Math.sin(a) * 3), 1, 3, '#c09a84', 1, 4); } await k.wait(.45); if (over()) { D.root.visible = false; return; }
    // the drill has held it this long, and no longer
    M.rig.to(EP.roar, .18, 'back'); A.sfx('roar', 1.2, .85); D.kit.each(u => u.uTintC.value.set('#8c7f86')); const d0 = D.root.position.clone(); A.sfx('hit', 1.3, .8); A.sfx('clang', 1.2, .7); e.addShake(1); fx.sparks(d0.clone().add(v3(3, 5, 1)), 26, '#ffe08a', 24, .6, 1.8); fx.explosion(d0.clone().add(v3(1, 4, 1)), 3, { dur: .6 });
    await k.tween(.55, q => { D.root.position.set(lerp(d0.x, 9, q), Math.sin(q * PI) * 4, lerp(d0.z, 7.4, q)); D.root.rotation.set(0, PI / 2 + .04 + q * 1.5, Math.sin(q * PI) * -.5 - q * .1); }, 'lin'); D.rig.to(DPOSE.drive, .2); A.sfx('boom_s', 1.1); e.addShake(.9); fx.dust(D.root.position.clone(), 8, 3.4, '#c09a84', 1, 5); fx.debris(D.root.position.clone(), 10, { col: ['#3f62a4', '#24242e'], sp: 12, size: .5 });
    V.rig.to(LOOSE, .5, 'io'); sweep(REST, .5); M.rig.to(EP.guard, .4);
  }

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

  return { rise, clouds, veil, catchBlade: () => skyCatch(X, { V, S, sword, seize, aim, veil, dive: DIVE, hands: H.hands }), land, standoff };
}
const DIVE = mix(VP.fly, { air: 1, shR: [.5, 0, -.5], elR: [-.3, 0, 0], shL: [.5, 0, .5], elL: [-.3, 0, 0], neck: [-.95, 0, 0] });
