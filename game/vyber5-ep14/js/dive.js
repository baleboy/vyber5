// The docking, flown by the player in one unbroken take: out of the canyon, along a line of light rings that climbs over the sleeping giant,
// over the top, and nose first down into its open head. dock.js picks the camera up where this lets go of it.
// Off the line at the decision height, the Hawk breaks away and comes round again; the third time the beam pulls it in.
import { THREE, v3, clamp, lerp, smooth, ease, G } from './engine.js';
import { SEAT as SLOT, SHAFT } from './vyber_e.js';
import { AUTO, rnd } from './core.js';
import { holoRing, unholo, cross, corners, label, HUD } from './hud.js';
import { gorge } from './world.js';
import { A } from './audio.js';
const PI = Math.PI, X1 = v3(1, 0, 0), damp = (r, dt) => 1 - Math.exp(-dt * r);
// attitude of a jet flying along f in the plane x = 0: its left wing stays on +x, whatever the nose does
const att = (f, q = new THREE.Quaternion()) => { const n = f.clone().setX(f.x * .3).normalize(), up = n.clone().cross(X1).normalize(), l = up.clone().cross(n); return q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(l, up, n)); };

export async function diveIn(X, v, j, fl, shout) {
  const { k, cam, ui, fx, e } = X, over = () => X.skipping; v.root.updateMatrixWorld(true);
  const H = (...p) => v.head.root.localToWorld(v3(...p)), slot = H(SLOT.p.x, SLOT.p.y, SLOT.p.z), GO = slot.y + 4.4, zs = slot.z; // GO: decision height
  // the line: s metres along it, then x to the side and b towards the jet's back
  const C = new THREE.CatmullRomCurve3([v3(0, 33, -108), v3(0, 34.5, -88), v3(0, 38, -62), v3(0, 44, -37), v3(0, 52, -15), v3(0, 55.6, -6.2), v3(0, 54.6, -1.6), v3(0, 50, zs - .1), v3(0, 44, zs), v3(0, 30, zs), v3(0, slot.y, zs)], false, 'centripetal'); C.arcLengthDivisions = 800; const L = C.getLength(), sY = y => L - (y - slot.y), S1 = L - (50 - slot.y), S0 = S1 - 13; // S0..S1: over the top
  const ext = s => { const z = -108 + s; return v3(gorge(z), 33 + s * .085 - 7 * smooth(-s / 60), z); }; // before the line: down in the canyon
  const at = s => s < 0 ? ext(s) : C.getPointAt(clamp(s / L)), tan = s => s < 0 ? ext(s + .5).sub(ext(s - .5)).normalize() : C.getTangentAt(clamp(s / L, 0, .9999)), up = v3(), n = v3();
  let s = -92, sp = 15, x = 0, b = 0, vx = 0, vb = 0, bank = 0, pit = 0, t = 0, tries = 1, res = null, off = 9, hits = 0, total = 0, told = 0, lamp = 0, cl = 0, clock = 0;
  const pos = v3(), qj = new THREE.Quaternion(), qc = new THREE.Quaternion(), l0 = v3(.4, .75, -.6).normalize(), l1 = v3(-.35, .8, .5).normalize();
  const put = (bk = 0, pt = 0, yw = 0) => { j.root.position.copy(pos); j.root.quaternion.copy(qj).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pt, yw, bk, 'YXZ'))); };
  // camera: rides behind the tail and turns a little later than the jet; on the way in it keeps an eye on the giant below
  const eye = v3(0, 1.45, -4.3), look = v3(0, .1, 16), UP = v3(); let far = 1, hold = null, w0 = 0, start = null, fov = 52;
  const view = (dt, stiff = 5.5) => {
    qc.slerp(qj, damp(stiff, dt)); const c = hold ?? pos, p = eye.clone().multiplyScalar(far).applyQuaternion(qc).add(c), l = look.clone().applyQuaternion(qc).add(c), dive = smooth((s - S0 + 6) / 14), g = slot.clone().sub(p), far2 = g.length(), dir = l.clone().sub(p); UP.set(0, 1, 0).applyQuaternion(qc);
    if (!hold) { dir.normalize(); g.normalize(); const w = .5 * (1 - dive) * smooth((far2 - 12) / 20) * smooth((dir.dot(g) - .5) / .4); dir.lerp(g, w).normalize(); l.copy(p).addScaledVector(dir, 20); }
    if (start && w0 < 1) start(p, l, w0); cam.job++; cam.follow = null; cam.p.copy(p); cam.l.copy(l); cam.up = w0 < 1 ? null : UP; cam.roll = 0; cam.fov = lerp(cam.fov, fov, damp(3, dt));
  };
  const puff = () => { const a = rnd(PI * 2), r = rnd(4.5, 11); fx.dust(v3(pos.x + Math.cos(a) * r, pos.y - rnd(20, 30), pos.z + Math.sin(a) * r), 2, rnd(1.6, 3.0), '#f4fbff', 1.1, .8); };
  // four blue beams stand on the open slot
  const beams = [[-.2, .32], [.2, .32], [-.2, .62], [.2, .62]].map(([x, z]) => { const q = fx.beam(H(x, SHAFT.floor + .03, z), v3(slot.x + x * 1.6, 60, slot.z + (z - SLOT.p.z) * 1.6), .07, { col: '#2f8cff', core: '#c8f0ff', zig: .1 }); q.m.visible = false; return q; }), lit = a => { v.head.lamps(a); beams.forEach(q => { q.a = a * .4; q.m.visible = a > .01; }); };
  // the rings: one line, all the way in
  const rings = [], ring = (s, x, b) => { const f = tan(s), q = att(f), m = holoRing(1.42, { near: 2.2, w: .03 }); up.set(0, 1, 0).applyQuaternion(q); m.position.copy(at(s)).addScaledVector(up, b).x += x; m.quaternion.copy(q); fx.root.add(m); rings.push({ m, s, x, b }); }, clear = () => { rings.forEach(r => unholo(r.m)); rings.length = 0; };
  { const g0 = rnd(6.28), g1 = rnd(6.28), at = [38, 50, 62, 74, 86, S0 + 5, S1 + 1, S1 + 9.5, S1 + 17.5, S1 + 25]; at.forEach((s, i) => { const f = s < S0 ? 1 : s < S1 + 2 ? .55 : lerp(.8, .2, (s - S1) / 26); ring(s, Math.sin(g0 + i * 1.8) * 3.3 * f, Math.cos(g1 + i * 1.35) * 2.0 * f); }); total = rings.length; }
  // the sight: brackets on the open head, a cross where the nose is pointing
  const prj = p => { const q = p.clone().project(e.cam); return [(q.x + 1) / 2, (1 - q.y) / 2, q.z < 1]; };
  const sight = ui.layer((g, _, W, Hh, u) => { if (res || over() || w0 < 1 || hold) return; const d = pos.distanceTo(slot), a = prj(slot.clone().setY(slot.y + .6)), dv = smooth((s - S0) / 12), nose = pos.clone().addScaledVector(n.set(0, 0, 1).applyQuaternion(j.root.quaternion), lerp(16, d * .88, dv)), q = prj(nose), ok = dv > .5 && Math.hypot(x, b) < .55, col = ok ? HUD.green : HUD.amber, z = Math.max(u * 3, u * 96 / Math.max(6, d)); g.globalAlpha = smooth((clock - 1.2) / .5); if (a[2]) { corners(g, a[0] * W, a[1] * Hh, z, u * .42, col); if (dv < .5) label(g, `VYBER 5  ${Math.round(d * 3)} m`, a[0] * W + z + u * 1.6, a[1] * Hh, u * 2.6, HUD.white); } if (q[2]) cross(g, q[0] * W, q[1] * Hh, u * 1.8, u * .42, col); });

  // ---- the camera leaves the giant's face, looks up over his head, and there comes the Hawk
  { const p0 = cam.p.clone(), l00 = cam.l.clone(), mid = v3(-6.5, 19, 7), far0 = v3(4, 30, -125); cam.fov = 52;
    start = (p, l, w) => { const c = pos, q = smooth((w - .34) / .66), r = smooth(w / .42), a = p0.clone().lerp(mid, r); const P1 = c.clone().add(v3(-11, 2, 15)), P2 = c.clone().add(v3(-9, 2.4, -2)), i = 1 - q; const P = a.multiplyScalar(i * i * i).addScaledVector(P1, 3 * i * i * q).addScaledVector(P2, 3 * i * q * q).addScaledVector(p, q * q * q); const T = l00.clone().lerp(far0, smooth(w / .36)).lerp(c, smooth((w - .3) / .2)).lerp(l, smooth((w - .72) / .28)); p.copy(P); l.copy(T); }; }
  j.root.visible = false; let out = false; A.sfx('whoosh', .7, .7); ui.hint('<b>ARROWS</b> FLY THROUGH THE RINGS', true);

  while (!res && !over()) {
    const easy = tries > 2, ga = rnd(6.28), gb = rnd(6.28); let state = 0; if (tries === 1) { qj.copy(att(tan(0))); qc.copy(qj); }
    await k.until(() => state || over(), (_, __, dt) => {
      t += dt; clock += dt; if (w0 < 1) w0 = Math.min(1, w0 + dt / 2.5);
      if (!out) { out = true; j.root.visible = true; A.sfx('jet', .8, .9); } if (out === true && s > -14) { out = 2; A.sfx('whoosh', 1, .9); }
      // speed: cruise, ease over the top, then fall; the last metres are slow
      const D = smooth((s - S0) / (S1 - S0)), d = L - s; if (s < S0 + 4) sp = lerp(sp, s < S0 - 16 ? 17.5 : 12, damp(1.6, dt)); else sp = d < 15 ? lerp(sp, 7.5, damp(2.6, dt)) : Math.min(18.5, sp + dt * 3.4); if (out) s = Math.min(L - .01, s + (sp * (tries === 1 && w0 < 1 ? lerp(1.35, 1, w0) : 1) + (tries === 1 ? 118 * (1 - smooth(clock / 1.45)) : 0)) * dt);
      const near = clamp(1 - (d - 3) / 16) * D, nx = rings.find(r => !r.done); let ax = X.in.ax, ay = X.in.ay; if (w0 < .85) ax = ay = 0;
      X.ask = { k: 'aim', x: x - (nx ? nx.x : 0), y: (nx ? nx.b : 0) - b };
      if (AUTO) { const gx = nx ? nx.x : 0, gb = nx ? nx.b : 0; ax = clamp((x - gx) * 1.6 + vx * .5, -1, 1); ay = clamp((gb - b) * 1.6 - vb * .5, -1, 1); }
      // gusts on top of a steady crosswind, strongest in the dive
      const wind = (1 - near) * lerp(.55, easy ? .3 : tries > 1 ? .75 : 1, D) * smooth((clock - 2.4) / 1.5), wx = (Math.sin(ga + t * 1.35) * 3.6 + Math.cos(gb) * 4.2 * D) * wind, wb = (Math.cos(ga * 1.7 + t * 1.05) * 3.0 + Math.sin(gb) * 3.4 * D) * wind;
      vx += (-ax * 22 + wx - vx * 2.9) * dt; vb += (ay * 21 + wb - vb * 2.9) * dt; x = clamp(x + vx * dt, -6, 6); b = clamp(b + vb * dt, -5, 5);
      // the beam takes hold of a jet that is on the line
      const h = Math.hypot(x, b), grip = D < 1 ? 0 : easy ? 1.6 + near * 5 : h < 1.0 ? near * 3.2 : 0; if (grip) { const q = Math.exp(-grip * dt); x *= q; b *= q; vx *= Math.exp(-grip * .6 * dt); vb *= Math.exp(-grip * .6 * dt); }
      att(tan(s), qj); up.set(0, 1, 0).applyQuaternion(qj); pos.copy(at(s)).addScaledVector(up, b); pos.x += x;
      bank = lerp(bank, -vx * .085, damp(9, dt)); pit = lerp(pit, -vb * .05, damp(9, dt)); const roll = tries === 1 ? Math.sin(clamp((w0 - .45) / .5) * PI) * .5 : 0; put(bank + roll + Math.sin(t * 38) * .008, pit, vx * .035);
      for (const r of rings) if (!r.done && s > r.s - .3) { r.done = 1; if (Math.hypot(r.x - x, r.b - b) < 1.5) { hits++; if (tries === 1) { X.sync += .168 / total; ui.setSync(X.sync, 1); } A.sfx('ring', .8, 1 + hits * .05); fx.ring(r.m.position, 2.3, '#58b8ff', .3, { flat: D > .5 }); r.m.visible = false; } else { A.sfx('bad', .25); r.m.hud.uA.value = .25; } }
      if (s > S0 - 13 && !told && tries === 1) { told = 1; ui.hint(); shout?.(); } if (told === 1 && s > S0 - 1) { told = 1.5; A.sfx('launch', .8, 1.2); A.sfx('swing', .7, .8); A.loop('wind', .3, 1.1); } if (told < 2 && s > S1 + 2) { told = 2; ui.hint('NOSE INTO THE OPEN HEAD!', true); } if (told === 2 && d < 14) { told = 3; ui.hint(); }
      lamp = Math.min(1, lamp + (s > S0 - 24 ? dt : 0)); lit(lamp * (.65 + .35 * Math.sin(t * 16))); cl -= dt; if (cl < 0 && D > .3 && pos.y > 34) { cl = .2; puff(); }
      far = lerp(far, lerp(lerp(1.12, 1, D), .62, smooth(near)), damp(4, dt)); fov = 52 + D * clamp((sp - 9) / 10) * 11; X.sl.set(lerp(.14, .2 + clamp((sp - 9) / 11) * .26, D), 0, '#ffffff'); fl.set(1.05 + D * .3 + near * .5); if (A.loops.wind) A.loops.wind.g.gain.value = .15 + D * (.25 + sp / 45);
      if (D >= 1 && pos.y < GO) { off = Math.hypot(x, b); state = easy || off < .95 ? 1 : 2; if (state === 1) res = tries === 1 && off < .5 ? 'perfect' : easy ? 'miss' : 'good'; }
      G.uLight.value.copy(l0).lerp(l1, D).normalize(); view(dt, lerp(5, 7, D));
    });
    if (over()) break; clear();
    if (state === 1) { // home: the camera lets go and watches him go in
      const y0 = pos.y, x0 = pos.x, z0 = pos.z, d = .42; A.sfx('whoosh', 1, .8); hold = pos.clone(); const l = v3(...look.toArray()); let q2 = 0; await k.until(() => q2 >= d || over(), (_, __, dt) => { q2 += dt; const q = clamp(q2 / d), w = smooth(q * 1.5); pos.set(lerp(x0, slot.x, w), lerp(y0, slot.y, q * (.55 + .45 * q)), lerp(z0, slot.z, w)); hold.set(lerp(x0, slot.x, w), lerp(y0, slot.y + 1.6, q * q), lerp(z0, slot.z, w)); far = lerp(.62, .56, q); look.y = lerp(l.y, -3.2, smooth(q)); put(bank * (1 - w), pit * (1 - w), 0); view(dt, 7); });
    } else { // off the line: break away past his face, loop, and come down again
      ui.showGrade('miss', 'OFF THE LINE!'); A.sfx('alarm', .35); e.addShake(.7); fl.set(1.7); const y0 = pos.y, sg = Math.sign(x || 1), lp = new THREE.CatmullRomCurve3([pos.clone(), v3(pos.x + sg * .8, y0 - 2.0, pos.z + 1.4), v3(pos.x * .8 + sg * 1.5, y0 - 1.6, slot.z + 6), v3(sg, y0 + 5, slot.z + 11.5), v3(0, 34, 12), v3(0, 48, 10), v3(0, 54.5, 5.6), v3(0, 52, 1.8), v3(0, 46, zs)], false, 'centripetal'); let q2 = 0;
      await k.until(() => q2 >= 1 || over(), (_, __, dt) => { q2 = Math.min(1, q2 + dt / 3.1); const u = lerp(q2, smooth(q2), .35); pos.copy(lp.getPointAt(u)); att(lp.getTangentAt(clamp(u, .001, .999)), qj); put(); far = lerp(far, 1, damp(2, dt)); lit(lerp(.8, .3, Math.sin(q2 * PI))); view(dt, 6.5); });
      tries++; s = sY(46); x = b = vx = vb = 0; bank = pit = 0; sp = 10; fl.set(1.2); const g = rnd(6.28); vx = Math.cos(g) * 1.6; vb = Math.sin(g) * 1.6; for (let i = 0; i < 3; i++) ring(S1 + 9.5 + i * 7.6, Math.sin(g + i * 1.7) * (1.7 - i * .6), Math.cos(g + i * 1.3) * (1.3 - i * .5));
    }
  }
  X.ask = null;  clear(); sight.off(); beams.forEach(q => q.end()); v.head.lamps(0); A.unloop('wind', .2); X.sl.set(0); ui.hint(); j.root.visible = true;
  if (over()) { cam.up = null; j.root.rotation.set(0, 0, 0); return null; }
  X.sync += { perfect: .1, good: .06, miss: .02 }[res]; ui.setSync(X.sync, 1); return res;
}
