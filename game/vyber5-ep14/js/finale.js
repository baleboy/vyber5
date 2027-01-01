// The last minute of the duel, in the player's hands: catch the Star Blade, dive through the last blasts, find the seam and cut.
// Nothing here can be lost for good: a miss comes round again, and the third time the machine helps. The grade remembers.
import { THREE, v3, clamp, lerp, smooth } from './engine.js';
import { VP, EP, mix } from './cast.js';
import { circle as ring, line } from './hud.js';
import { A } from './audio.js';
import { skyCatch } from './skycatch.js';
import { AUTO, rnd } from './core.js';
const PI = Math.PI, INK = '#14060e', YEL = '#ffc917', GRN = '#7dffb0';
export const SEAM = Math.atan2(.55, .83); // the angle the beast comes apart at in the film that follows

export function makeFinale(X, H) {
  const { k, cam, ui, fx, e } = X, { V, M, S, sword, st, EX, aim, core } = H, over = () => X.skipping;
  const proj = p => { const q = p.clone().project(e.cam); return [(q.x + 1) / 2, (1 - q.y) / 2, q.z < 1]; };
  const WORTH = { perfect: 1, good: .5, miss: 0 }, mark = (w, g) => { (st.log ??= []).push([w, g]); st.shouts++; st.shout += WORTH[g]; return g; };
  const brief = async (html, pause) => { ui.hint(html, true); if (!AUTO) { X.in.hits.clear(); await k.until((t0 => () => over() || k.t - t0 > pause)(k.t)); } };
  const stroke = (g, x0, y0, x1, y1, w, col) => line(g, x0, y0, x1, y1, w * .75, col), circle = (g, x, y, r, w, col) => ring(g, x, y, r, w * .7, col);
  const word = (g, s, x, y, z, col) => { g.font = `800 ${z}px Barlow`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = z * .34; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
  const KEY = () => X.in.touch ? 'TAP' : 'SPACE';

  // ================= 1. THE CATCH =================
  // after it through the sky, with his hand on the hilt (skycatch.js). Gives back a call that clears the clouds away.
  async function catchBlade(seize) { const r = await skyCatch(X, { V, S, sword, seize, aim }); if (!over()) mark('catch', r.grade); return r.done; }

  // ================= 2. THE DIVE =================
  // straight down its throat: a thin red line shows where the next blast will pass
  async function dive() {
    const T = 4.1, A0 = v3(-78, 50, 0), B0 = v3(-9, 9.5, 0), dir = B0.clone().sub(A0).normalize(), pos = A0.clone(), off = v3(), shots = [], at = [.4, 1.15, 1.85, 2.5]; let y = rnd(-1.5, 1.5), z = rnd(2.5, 4) * (rnd() > .5 ? 1 : -1), vy = 0, vz = 0, i = 0, hits = 0, t = 0, stun = 0;
    M.root.visible = V.root.visible = true; M.rig.set(EP.chestAtk); V.air = true; V.rig.set(mix(VP.fly, { air: 1 })); V.root.rotation.order = 'YXZ'; aim(dir.toArray(), [0, 0, 1]); V.jets(1.3); M.core(2);
    const place = () => { V.root.rotation.set(.62 - vy * .02, PI / 2 - vz * .02, -vz * .045); V.root.updateWorldMatrix(true, true); off.copy(V.b.chest.getWorldPosition(v3())).sub(V.root.position); V.root.position.copy(pos).add(v3(0, y, z)).sub(off); }, me = () => v3(pos.x, pos.y + y, pos.z + z);
    const view = a => { const p = me(); cam.p.lerp(v3(pos.x, 0, 0).addScaledVector(dir, -17).setY(pos.y + 14 + y * .5).setZ(z * .5), a); cam.p.x = pos.x - 15; cam.l.lerp(v3(EX - 4, 6.5, 0).lerp(p, .12), a); cam.fov = 54; cam.roll = -vz * .006; };
    cam.job++; cam.follow = null; pos.copy(A0); place(); view(1); X.sl.set(.1, 0, '#ffffff'); A.sfx('jet', 1.1, 1.3);
    const L = ui.layer((g, _, W, Hh, u) => { if (over()) return; for (const s of shots) if (!s.done && !s.hot) { const d = s.b.clone().sub(s.a).normalize(), f = Math.max(4, s.a.distanceTo(me()) + 4), a = proj(s.a), b = proj(s.a.clone().addScaledVector(d, f)); g.setLineDash([u * 5, u * 3]); g.lineDashOffset = -s.t * u * 60; stroke(g, a[0] * W, a[1] * Hh, b[0] * W, b[1] * Hh, u * 1.1, s.t > .4 ? '#fff' : '#ff3a3a'); g.setLineDash([]); } const p = proj(core()), q = proj(core().add(v3(0, y, z))), hot = Math.hypot(y, z) < 1.5, r = u * (4 + 4 * t / T); circle(g, p[0] * W, p[1] * Hh, r, u * .8, hot ? GRN : YEL); stroke(g, q[0] * W - u * 3.4, q[1] * Hh, q[0] * W + u * 3.4, q[1] * Hh, u * .7, hot ? GRN : '#fff'); stroke(g, q[0] * W, q[1] * Hh - u * 3.4, q[0] * W, q[1] * Hh + u * 3.4, u * .7, hot ? GRN : '#fff'); });
    await brief('<b>ARROWS</b> DIVE AT THE CORE — KEEP OFF THE RED LINES!', 1.2);
    await k.until(() => t >= T || over(), (_, __, dt) => {
      t += dt; stun -= dt; const q = clamp(t / T); pos.lerpVectors(A0, B0, q * (.8 + .2 * q)); let ax = X.in.ax, ay = X.in.ay; const live = shots.filter(s => !s.done);
      const dist = s => { const d = s.b.clone().sub(s.a).normalize(), r = me().sub(s.a); return r.sub(d.multiplyScalar(r.dot(d))); };
      let wy = -y, wz = -z; for (const s of live) { const r = dist(s), l = Math.hypot(r.y, r.z); if (l < 3.6) { const n = l > .15 ? [r.y / l, r.z / l] : [0, z > 0 ? -1 : 1]; wy = n[0] * 4; wz = n[1] * 4 || (z > 0 ? -4 : 4); } } if (AUTO) { ax = clamp(wz, -1, 1); ay = clamp(wy, -1, 1); } X.ask = { k: 'aim', x: wz, y: wy };
      const c = stun > 0 ? .2 : 1; vz += (ax * 60 * c + Math.sin(t * 2.3) * 4 - vz * 5) * dt; vy += (ay * 52 * c + Math.cos(t * 1.9) * 3 - vy * 5) * dt; z = clamp(z + vz * dt, -8, 8); y = clamp(y + vy * dt, -4.5, 7); place(); view(1 - Math.exp(-dt * 7)); M.core(2 + Math.sin(t * 20) * .5);
      if (i < at.length && t >= at[i]) { i++; const a = core().add(v3(-.7, 0, 0)), p = me().add(v3(0, vy * .12, vz * .12)).add(dir.clone().multiplyScalar(9)), d = p.sub(a).normalize(), b = a.clone().addScaledVector(d, 130); const m = fx.beam(a, b, .09, { col: '#ff2a4a', core: '#ff9aa8' }); A.sfx('eyes', .6, 1.5); shots.push({ a, b, m, t: 0, done: false }); }
      for (const s of live) { s.t += dt; if (s.t > .6 && !s.hot) { s.hot = true; A.sfx('beam', .9, 1.2); e.addShake(.4); } if (s.hot) s.m.w = lerp(s.m.w, 1.25, .4); if (s.hot && !s.hit && s.t > .66) { const r = dist(s); if (r.length() < 1.8) { s.hit = 1; hits++; stun = .3; const n = r.length() > .1 ? r.normalize() : v3(0, 1, 0); vy += n.y * 14; vz += n.z * 14; A.sfx('hit', 1.2); A.sfx('boom_s', .8); e.addShake(1.3); fx.sparks(me(), 24, '#ffd080', 24, .5, 1.8); V.kit.each(u => u.uHit.value = .8); k.wait(.08).then(() => V.kit.each(u => u.uHit.value = 0)); } } if (s.t > .88) { s.done = true; s.m.end(); } }
    });
    shots.forEach(s => s.m.end()); L.off(); ui.hint(); X.ask = null; cam.roll = 0; V.jets(0); V.kit.each(u => u.uHit.value = 0); if (over()) return 'good';
    const d = Math.hypot(y, z), g = !hits && d < 1.8 ? 'perfect' : hits <= 2 && d < 4.4 ? 'good' : 'miss'; ui.showGrade(g, { perfect: 'NOTHING CAN STOP HIM!!', good: 'THROUGH!', miss: 'BADLY SHAKEN...' }[g]); return mark('dive', g);
  }

  // ================= 3. THE CUT =================
  // time stands still. Two lines through the heart of the beast: the seam, and the blade. Lay one on the other and strike.
  async function cut(shaken) {
    let tries = 0, res = null; const mid = v3(EX - 3.4, 6.4, 0), lineTo = (a, l) => v3(mid.x + Math.cos(a) * l, mid.y + Math.sin(a) * l, 0); e.post.sat = .45;
    while (!res && !over()) {
      tries++; const easy = tries > 2, T = (shaken === 'miss' ? 3.6 : 4.8) + (easy ? 1 : 0), ph = rnd(6.28), w = tries > 1 ? .9 : 1.25, amp = tries > 1 ? .16 : .28; let a = SEAM + (rnd() > .5 ? 1 : -1) * rnd(.8, 1.2), v = 0, t = 0, seam = SEAM, late = false, bad = false;
      V.root.position.set(-1.6, 0, 1); V.root.rotation.set(0, PI / 2, 0); V.rig.set(mix(VP.swordHigh, { air: 0 })); V.air = false; M.rig.set(EP.guard); M.rig.to(EP.wind, .5, 'back'); M.rig.idle = .3; cam.cut([3.6, 5.6, 24.5], [5.4, 6.8, 0], 52, -.03); cam.move([3.6, 5.6, 21.5], [5.6, 6.8, 0], T + 1, 'lin'); X.sl.set(.16, 0, '#fff'); A.sfx('charge', .6, .6); const point = () => aim([Math.cos(a), Math.sin(a), .02], [0, 0, 1]); point();
      const L = ui.layer((g, _, W, Hh, u) => { if (res || bad || over()) return; const P = q => { const s = proj(q); return [s[0] * W, s[1] * Hh]; }, err = Math.abs(a - seam), hot = err < .23, s0 = P(lineTo(seam, -8.5)), s1 = P(lineTo(seam, 8.5)), b0 = P(lineTo(a, -9.5)), b1 = P(lineTo(a, 9.5)); g.globalAlpha = .75 + .25 * Math.sin(t * 16); stroke(g, ...s0, ...s1, u * 1.7, '#ff8a1c'); g.globalAlpha = 1; stroke(g, ...b0, ...b1, u * .8, err < .075 ? '#ffffff' : hot ? GRN : '#cfe8ff'); const c = P(mid); circle(g, c[0], c[1], u * 3, u * .8, hot ? GRN : '#fff'); if (hot) word(g, KEY() + '!', W * .3, Hh * .8, u * 7, GRN); const q = 1 - t / T; g.fillStyle = INK; g.fillRect(W * .5 - u * 31, Hh * .92 - u, u * 62, u * 4); g.fillStyle = q < .3 ? '#ff4a3a' : '#fff0a0'; g.fillRect(W * .5 - u * 30, Hh * .92, u * 60 * clamp(q), u * 2); });
      await brief('<b>◀</b><b>▶</b> TURN THE BLADE ONTO THE SEAM — <b>SPACE</b> CUT!', tries === 1 ? 1.5 : .3);
      await k.until(() => res || late || bad || over(), (_, __, dt) => {
        t += dt; seam = SEAM + Math.sin(ph + t * w) * amp; let ax = X.in.ax, ok = X.in.hit('ok'); const err = seam - a; if (AUTO) { ax = clamp(-err * 7, -1, 1); ok = t > .8 && Math.abs(err) < .05; } X.ask = { k: 'cut', x: -err * 9, err: Math.abs(err), on: Math.abs(err) < .17 };
        v = lerp(v, -ax * 1.15 + Math.sin(ph * 2 + t * 2.7) * (easy ? 0 : .2), 1 - Math.exp(-dt * 9)); a = clamp(a + v * dt, SEAM - 1.5, SEAM + 1.5); if (easy) a = lerp(a, seam, 1 - Math.exp(-dt * 1.6)); point(); M.core(1.6 + Math.sin(t * 12) * .5);
        if (ok) { const d = Math.abs(seam - a); if (d < .23) res = tries === 1 && d < .075 ? 'perfect' : 'good'; else bad = true; } else if (t >= T) late = true;
      });
      L.off(); X.ask = null; if (over()) break; if (!res && easy) res = 'miss';
      if (!res) { // the edge bites on armor and the scythe throws it back
        e.post.sat = 1; const hp = v3(EX - 7, 7, 1.6); ui.showGrade('miss', late ? 'TOO LATE!' : 'NOT ALONG THE SEAM!'); V.rig.to(VP.swordSlash, .1, 'out'); aim([1, -.42, .12], [0, 0, 1]); M.rig.to(EP.slash, .12, 'in2'); A.sfx('slash', 1.2); await k.wait(.12); X.impact(.14); A.sfx('clang', 1.5); e.addShake(1.5); fx.sparks(hp, 40, '#ffe08a', 28, .8, 2.4); fx.ring(hp, 7, '#fff0b0', .45, { flat: false }); const x0 = V.root.position.x; V.rig.to(VP.hit, .1); fx.dust(v3(-3, .4, 1), 8, 2.6, '#c09a84', .9, 6); await k.tween(.5, q => { V.root.position.x = x0 - 5.5 * q; }, 'out'); M.rig.to(EP.roar, .2, 'back'); A.sfx('roar', 1, .9); await k.wait(.35); V.rig.to(mix(VP.swordHigh, { air: 0 }), .25, 'back'); aim([.16, 1, -.1], [0, 0, 1]); A.sfx('jet', 1, 1.5); await k.tween(.4, q => { V.root.position.x = x0 - 5.5 * (1 - q); }, 'in2'); e.post.sat = .45; }
    }
    ui.hint(); X.ask = null; X.sl.set(0); e.post.sat = 1; M.rig.idle = 1; const g = res ?? 'good'; if (!over()) { mark('cut', g); ui.showGrade(g, { perfect: 'ONE STROKE!!', good: 'CUT!!', miss: 'WITH ALL HIS STRENGTH!' }[g]); } return g;
  }
  return { catchBlade, dive, cut };
}
