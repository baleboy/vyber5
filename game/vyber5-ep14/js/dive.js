// The docking, flown by the player: up and over the giant in one loop, then nose first down into its open head.
// Off the line at the decision height, the Hawk breaks away and comes round again; the third time the beam pulls it in.
import { THREE, v3, clamp, lerp, smooth, ease, G } from './engine.js';
import { SEAT as SLOT, SHAFT } from './vyber_e.js';
import { AUTO, rnd } from './core.js';
import { A } from './audio.js';
const PI = Math.PI, X1 = v3(1, 0, 0);
// attitude of a jet flying along f in the plane x = 0: its left wing stays on +x, so a pull-up becomes an inside loop
const att = (f, q = new THREE.Quaternion()) => { const n = f.clone().setX(f.x * .3).normalize(), up = n.clone().cross(X1).normalize(), l = up.clone().cross(n); return q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(l, up, n)); };
const DOWN = att(v3(0, -1, 0));

export async function diveIn(X, v, j, fl, shout) {
  const { k, cam, ui, fx, e } = X; v.root.updateMatrixWorld(true);
  const H = (...p) => v.head.root.localToWorld(v3(...p)), slot = H(SLOT.p.x, SLOT.p.y, SLOT.p.z), TOP = 82, GO = slot.y + 4.4; // GO: decision height
  const pos = j.root.position.clone(), qj = j.root.quaternion.clone(), qc = att(v3(0, 0, 1)), l0 = G.uLight.value.clone(), l1 = v3(-.35, .8, .5).normalize();
  // camera: rides behind the tail; it turns a little later than the jet does
  const cp = cam.p.clone().sub(pos), cl = cam.l.clone().sub(pos), off = v3(0, 1.45, -4.3), loo = v3(0, .1, 16); let blend = 0, far = 1, hold = null; const UPV = v3();
  const view = (dt, stiff = 5.5) => { qc.slerp(qj, 1 - Math.exp(-dt * stiff)); blend = Math.min(1, blend + dt / .6); const w = smooth(blend), o = off.clone().multiplyScalar(far).applyQuaternion(qc), l = loo.clone().applyQuaternion(qc); o.lerpVectors(cp, o, w); l.lerpVectors(cl, l, w); cam.job++; cam.follow = null; cam.p.copy(hold ?? pos).add(o); cam.l.copy(hold ?? pos).add(l); cam.up = UPV.set(0, 1, 0).applyQuaternion(qc); cam.roll = 0; };
  const put = (bank = 0, pitch = 0, yaw = 0) => { j.root.position.copy(pos); j.root.quaternion.copy(qj).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, bank, 'YXZ'))); };
  // clouds to fall through, and four blue beams that stand on the open slot
  const puff = () => { const a = rnd(PI * 2), r = rnd(4.5, 11); fx.dust(v3(pos.x + Math.cos(a) * r, pos.y - rnd(24, 34), pos.z + Math.sin(a) * r), 2, rnd(1.6, 3.2), '#f4fbff', 1.1, .8); };
  const beams = [[-.2, .32], [.2, .32], [-.2, .62], [.2, .62]].map(([x, z]) => { const b = fx.beam(H(x, SHAFT.floor + .03, z), v3(slot.x + x * 1.6, TOP, slot.z + (z - SLOT.p.z) * 1.6), .07, { col: '#2f8cff', core: '#c8f0ff', zig: .1 }); b.m.visible = false; return b; }); const lit = a => { v.head.lamps(a); beams.forEach(b => { b.a = a * .4; b.m.visible = a > .01; }); };
  // blue gates down the line of the beam
  const gates = []; const gate = (y, x, z) => { const m = fx.mesh(new THREE.TorusGeometry(1.35, .06, 8, 40), new THREE.MeshBasicMaterial({ color: '#7fd8ff', transparent: true, opacity: .9 })); m.rotation.x = PI / 2; m.position.set(slot.x + x, y, slot.z + z); gates.push({ m, x, z, y }); }, clear = () => { gates.forEach(g => { g.m.parent?.remove(g.m); g.m.geometry.dispose(); g.m.material.dispose(); }); gates.length = 0; };
  const over = () => X.skipping;
  // fly a curve in d seconds
  const fly = async (pts, d, { roll = 0, a = 0, b = 1, m = ease.io, stiff } = {}) => { const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); let t = 0; await k.until(() => t >= d || over(), (_, __, dt) => { t += dt; const q = clamp(t / d), u = lerp(a, b, m(q)); pos.copy(c.getPointAt(u)); att(c.getTangentAt(clamp(u, .001, .999)), qj); put(roll * smooth(q)); far = lerp(far, 1, 1 - Math.exp(-dt * 2)); G.uLight.value.lerp(l1, 1 - Math.exp(-dt * 1.5)).normalize(); view(dt, stiff); }); };
  const lin = q => q, crown = [v3(0, 62, 11.5), v3(0, TOP - 3, 9.4), v3(0, TOP + 1.5, 5.6), v3(0, TOP - 2, 1.8), v3(slot.x, TOP - 9, slot.z)];

  // ---- pull up over the head, straight into the sky
  A.sfx('whoosh', .9); A.sfx('launch', .7, 1.3); fl.set(1.5); X.sl.set(.3, 0, '#ffffff');
  await fly([pos.clone(), v3(pos.x * .5, 14.6, -4), v3(0, 16.6, 4), v3(0, 23, 10), v3(0, 34, 11.6), v3(0, 62, 11.5)], 1.75, { m: q => q * (.55 + .45 * q) });
  if (!over()) await shout(); fl.set(1.3);
  let res = null, tries = 0; const p1 = new THREE.CatmullRomCurve3([v3(0, 34, 11.6), ...crown], false, 'centripetal');
  // ---- over the top: the world turns, and there it is, far below
  while (!res && !over()) {
    tries++; const easy = tries > 2; A.sfx('swing', .7, .8); let lamp = 0; k.tween(1.2, q => { lamp = q; lit(q * .8); });
    if (tries === 1) await fly([v3(0, 48, 11.5), ...crown], 1.7, { m: q => lerp(q, smooth(q), .5) }); if (over()) break;
    // the dive
    A.sfx('launch', .8, 1.2); A.loop('wind', .5, 1.1); ui.hint('<b>ARROWS</b> STEER — NOSE INTO THE OPEN HEAD!', true); const ga = rnd(6.28), gb = rnd(6.28), gs = [0, 1, 2, 3].map(i => 1 - i * .24); gs.forEach((f, i) => gate(66 - i * 11.5, Math.sin(ga + i * 1.7) * 2.7 * f, Math.cos(ga + i * 1.3) * 2.0 * f));
    let x = pos.x - slot.x, z = pos.z - slot.z, vx = Math.cos(gb) * 2, vz = Math.sin(gb) * 2, sp = 9, t = 0, bank = 0, pit = 0, cl2 = 0, state = 0, off2 = 9, say = false;
    const mark = ui.layer((g, _, W, Hh, u) => { if (state || over() || t < .35) return; const pr = p => { const q = p.clone().project(e.cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * Hh, q.z]; }, d = pos.y - slot.y, top = slot.y + .6, a = pr(v3(slot.x, top, slot.z)), n = pr(v3(pos.x, top + d * .12, pos.z)), ok = Math.hypot(x, z) < .55, s = Math.max(u * 3, u * 96 / Math.max(6, d)); g.save(); g.globalAlpha = clamp((t - .35) * 4); g.lineJoin = 'round'; for (const [col, w] of [['rgba(20,6,14,.8)', 1.4], [ok ? '#7dffdc' : '#ffc917', .7]]) { g.strokeStyle = col; g.lineWidth = u * w; g.beginPath(); for (const [i, l] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.moveTo(a[0] + i * s, a[1] + l * s * .4); g.lineTo(a[0] + i * s, a[1] + l * s); g.lineTo(a[0] + i * s * .4, a[1] + l * s); } g.stroke(); g.beginPath(); g.arc(n[0], n[1], u * 1.7, 0, 7); for (const [i, l] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(n[0] + i * u * 1.7, n[1] + l * u * 1.7); g.lineTo(n[0] + i * u * 3, n[1] + l * u * 3); } g.stroke(); } g.restore(); });
    await k.until(() => state || over(), (_, __, dt) => {
      t += dt; const d0 = pos.y - slot.y; sp = d0 < 15 ? lerp(sp, 7.5, 1 - Math.exp(-dt * 2.6)) : Math.min(19, sp + dt * 2.3); const y = pos.y - sp * dt, d = y - slot.y, near = clamp(1 - (d - 3) / 16); let ax = X.in.ax, ay = X.in.ay; const nx = gates.find(g => !g.done);
      if (AUTO) { const gx = nx ? nx.x : 0, gz = nx ? nx.z : 0; ax = clamp((x - gx) * 1.6 + vx * .5, -1, 1); ay = clamp((gz - z) * 1.6 - vz * .5, -1, 1); }
      // gusts on top of a steady crosswind
      const wind = (1 - near) * (easy ? .3 : tries > 1 ? .75 : 1), wx = (Math.sin(ga + t * 1.35) * 3.6 + Math.cos(gb) * 4.6) * wind, wz = (Math.cos(ga * 1.7 + t * 1.05) * 3.0 + Math.sin(gb) * 3.8) * wind; vx += (-ax * 21 + wx - vx * 2.8) * dt; vz += (ay * 21 + wz - vz * 2.8) * dt; x = clamp(x + vx * dt, -6, 6); z = clamp(z + vz * dt, -5, 6);
      // the beam takes hold of a jet that is on the line
      const h = Math.hypot(x, z), grip = easy ? 1.6 + near * 5 : h < 1.0 ? near * 3.2 : 0; x *= Math.exp(-grip * dt); z *= Math.exp(-grip * dt); if (grip) { vx *= Math.exp(-grip * .6 * dt); vz *= Math.exp(-grip * .6 * dt); }
      pos.set(slot.x + x, y, slot.z + z); qj.copy(DOWN); bank = lerp(bank, -vx * .085, 1 - Math.exp(-dt * 9)); pit = lerp(pit, -vz * .05, 1 - Math.exp(-dt * 9)); put(bank + Math.sin(t * 38) * .008, pit, vx * .035);
      for (const g of gates) if (!g.done && y < g.y) { g.done = 1; if (Math.hypot(g.x - x, g.z - z) < 1.45) { X.sync += .012; ui.setSync(X.sync, 1); A.sfx('ring', .8, 1.1 + gates.indexOf(g) * .07); fx.ring(g.m.position, 2.4, '#58b8ff', .3, { flat: true }); g.m.visible = false; } else { A.sfx('bad', .25); g.m.material.opacity = .25; } }
      cl2 -= dt; if (cl2 < 0 && y > 40) { cl2 = .2; puff(); } lit(lamp * (.65 + .35 * Math.sin(t * 16))); far = lerp(1, .62, smooth(near)); X.sl.set(.2 + clamp((sp - 9) / 11) * .28, 0, '#ffffff'); cam.fov = lerp(cam.fov, 54 + clamp((sp - 9) / 11) * 10, 1 - Math.exp(-dt * 3)); fl.set(1.1 + near * .6); if (A.loops.wind) A.loops.wind.g.gain.value = .4 + sp / 40;
      if (y < GO + 9 && !say) { say = true; ui.hint(); } if (y < GO) { off2 = Math.hypot(x, z); state = easy || off2 < .95 ? 1 : 2; if (state === 1) res = tries === 1 && off2 < .5 ? 'perfect' : easy ? 'miss' : 'good'; }
      G.uLight.value.lerp(l1, 1 - Math.exp(-dt * 2)).normalize(); view(dt, 7);
    });
    mark.off(); ui.hint(); clear(); if (over()) break;
    if (state === 1) { // home: the camera lets go and watches him go in
      const y0 = pos.y, x0 = pos.x, z0 = pos.z, d = .42; A.sfx('whoosh', 1, .8); hold = pos.clone(); let t2 = 0; await k.until(() => t2 >= d || over(), (_, __, dt) => { t2 += dt; const q = clamp(t2 / d), w = smooth(q * 1.5); pos.set(lerp(x0, slot.x, w), lerp(y0, slot.y, q * (.55 + .45 * q)), lerp(z0, slot.z, w)); hold.y = lerp(y0, slot.y + 1.6, q * q); far = lerp(.62, .56, q); loo.y = lerp(.1, -3.2, smooth(q)); hold.x = lerp(x0, slot.x, w); hold.z = lerp(z0, slot.z, w); qj.copy(DOWN); put(bank * (1 - w), pit * (1 - w), 0); view(dt, 7); });
    } else { // off the line: break away past his face and go round again
      ui.showGrade('miss', 'OFF THE LINE!'); A.sfx('alarm', .35); e.addShake(.7); fl.set(1.7); const y0 = pos.y, s = Math.sign(x || 1); k.tween(.5, q => lit(.8 * (1 - q)));
      await fly([pos.clone(), v3(pos.x + s * .8, y0 - 2.0, pos.z + 1.4), v3(pos.x * .8 + s * 1.5, y0 - 1.6, slot.z + 6), v3(s, y0 + 5, slot.z + 11.5), v3(0, 40, 12), ...crown], 3.3, { m: q => lerp(q, smooth(q), .35), stiff: 6.5 }); fl.set(1.3);
    }
  }
  clear(); beams.forEach(b => b.end()); v.head.lamps(0); A.unloop('wind', .2); X.sl.set(0); ui.hint(); cam.up = null; G.uLight.value.copy(l0); j.root.rotation.set(0, 0, 0);
  if (!over()) { X.sync += { perfect: .05, good: .03, miss: .01 }[res]; ui.setSync(X.sync, 1); } return over() ? null : res;
}
