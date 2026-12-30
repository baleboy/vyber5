// The hands-on half of the duel. battle.js stages the films; everything the player does with the stick in between is here.
//   attack:  guide() the fist, chain() the lightning, burn() with the ray, lockOn() with the Swallow, clamp() with the Drill
//   defence: evade() blows by reading them, acid() on the street, barrier() against the Hell-Core, grabbed() in the claw
// Each one returns 'perfect' | 'good' | 'miss' (attack) or a 0..1 score (defence). Doing nothing always fails.
import { THREE, v3, clamp, lerp } from './engine.js';
import { VP, EP, DPOSE, mix } from './cast.js';
import { A } from './audio.js';
import { AUTO, rnd } from './core.js';
const PI = Math.PI, INK = '#14060e', CREAM = '#fff8e0', YEL = '#ffc917', RED = '#e2231a';
const DIRS = ['left', 'right', 'up', 'down'], OPP = { left: 'right', right: 'left', up: 'down', down: 'up' }, VEC = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

export function makeDuel(X, H) {
  const { k, cam, ui, fx, e } = X, { V, M, S, D, kn, P, st, VX, EX, SX } = H;
  const seen = {}, soft = () => 1 + Math.min(.36, .12 * st.falls); // after a fall the beast gives a little more time
  const proj = p => { const q = p.clone().project(e.cam); return [(q.x + 1) / 2, (1 - q.y) / 2, q.z < 1]; };
  const log = (w, g) => { (st.log ??= []).push([w, g]); return g; };

  // ---- input: one event per push of the stick, whatever the device
  const prev = {}; let edgeAt = -1, edges = [];
  function pushed() {
    if (edgeAt === k.t) return edges; edgeAt = k.t; edges = [];
    const now = { left: X.in.ax < -.55, right: X.in.ax > .55, up: X.in.ay > .55, down: X.in.ay < -.55 };
    for (const d of DIRS) { if ((now[d] && !prev[d]) || X.in.hit(d)) edges.push(d); prev[d] = now[d]; }
    return edges;
  }
  // the first time a control turns up, the picture holds for a moment so that it can be read
  async function brief(id, html, pause = 1.3) { ui.hint(html, true); if (!seen[id]) { seen[id] = 1; if (!AUTO) { X.in.hits.clear(); await k.wait(pause); } } }
  const endBrief = () => { X.ask = null; ui.hint(); ui.ph.classList.remove('on'); }, life = () => { ui.setP(P); ui.ph.classList.add('on'); }; // his own gauges stay in sight while he defends

  // ---- drawing
  function arrow(g, x, y, r, dir, col, { ink = INK, a = 1 } = {}) {
    const [dx, dy] = VEC[dir]; g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(Math.atan2(dy, dx)); g.beginPath(); g.moveTo(r, 0); g.lineTo(.05 * r, -.85 * r); g.lineTo(.05 * r, -.36 * r); g.lineTo(-.85 * r, -.36 * r); g.lineTo(-.85 * r, .36 * r); g.lineTo(.05 * r, .36 * r); g.lineTo(.05 * r, .85 * r); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = ink; g.lineWidth = r * .34; g.stroke(); g.fillStyle = col; g.fill(); g.restore();
  }
  function text(g, s, x, y, size, col = '#fff', al = 'center') { g.font = `800 ${size}px Barlow`; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = size * .34; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }
  function brackets(g, x, y, r, col, w, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); for (const [c, lw] of [[INK, w * 2.2], [col, w]]) { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(r, r * .45); g.lineTo(r, r); g.lineTo(r * .45, r); g.stroke(); } } g.restore(); }
  function cross(g, x, y, r, col, w) { for (const [c, lw] of [[INK, w * 2.4], [col, w]]) { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, 0, 7); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + a * r * .6, y + b * r * .6); g.lineTo(x + a * r * 1.5, y + b * r * 1.5); } g.stroke(); } }
  function bar(g, x, y, w, h, v, cols, u) { g.save(); g.transform(1, 0, -.3, 1, y * .3, 0); g.fillStyle = CREAM; g.fillRect(x - u * .7, y - u * .7, w + u * 1.4, h + u * 1.4); g.fillStyle = INK; g.fillRect(x, y, w, h); const gr = g.createLinearGradient(x, 0, x + w, 0); cols.forEach((c, i) => gr.addColorStop(i / Math.max(1, cols.length - 1), c)); g.fillStyle = gr; g.fillRect(x, y + h * .14, w * clamp(v), h * .72); g.restore(); }
  const G3 = (v, good, perfect) => v >= perfect ? 'perfect' : v >= good ? 'good' : 'miss';

  // ================= ATTACK =================

  // Spiral Knuckle: fly the fist down the avenue, past what the beast spits at it, into the marked seam
  async function guide({ wary = 0, phase = 1, spin }) {
    const X0 = -70, X1 = H.skin().x - 4.6, T = 2.9, n = 3 + wary * 2 + (phase - 1), at = Array.from({ length: n }, (_, i) => .35 + i * (1.75 / n)), globs = [];
    let y = 7 + rnd(1.5, 3) * (rnd() > .5 ? 1 : -1), z = rnd(2.5, 4) * (rnd() > .5 ? 1 : -1), vy = 0, vz = 0, x = X0, pow = 1, stun = 0, i = 0; const ph = rnd(6), sw = 1.4 + wary * .8 + (phase - 1) * .4, w = 1.45 + wary * .35;
    M.root.position.x = EX; const tgt = () => H.skin(), wob = T0 => { M.root.position.z = Math.sin(ph + T0 * w) * sw; };
    wob(0); cam.job++; cam.follow = null; let tt = tgt();
    const place = () => { kn.root.position.set(x, y, z); kn.root.rotation.set(vz * .05, -vz * .035, PI / 2 + vy * .035); };
    const view = snap => { const a = snap ? 1 : .2; cam.p.lerp(v3(x - 10.5, lerp(y, 7, .45) + 2.1, lerp(z, 0, .45)), a); cam.p.x = x - 10.5; cam.l.lerp(v3(x + 22, lerp(y, 6.6, .6), lerp(z, 0, .6)), a); cam.fov = 58; cam.roll = -vz * .006; };
    place(); view(true);
    const L = ui.layer((g, t, W, H2, u) => {
      const p = proj(tt), r = Math.max(u * 3.2, u * 60 / Math.max(6, tt.x - x)); brackets(g, p[0] * W, p[1] * H2, Math.min(r, u * 13), stun > 0 ? '#a9b4d8' : YEL, u * .7, Math.sin(t * 3) * .1);
      const q = proj(v3(tt.x, y, z)), hot = Math.hypot(tt.y - y, tt.z - z) < 1; cross(g, q[0] * W, q[1] * H2, u * 2.6, hot ? '#7dffb0' : '#fff', u * .6); g.strokeStyle = 'rgba(255,248,224,.45)'; g.lineWidth = u * .3; g.setLineDash([u * 1.4, u * 1.4]); g.beginPath(); g.moveTo(p[0] * W, p[1] * H2); g.lineTo(q[0] * W, q[1] * H2); g.stroke(); g.setLineDash([]);
      for (const o of globs) if (!o.dead) { const c = proj(o.m.position); if (c[2]) brackets(g, c[0] * W, c[1] * H2, u * clamp(90 / Math.max(4, o.m.position.x - x), 2.4, 14), RED, u * .55, t * 3); }
    });
    await brief('guide', '<b>ARROWS</b> STEER THE FIST INTO THE MARK — DODGE THE ACID!', 1.5);
    await k.tween(T, (q, kq, dt) => {
      const t = q * T; x = lerp(X0, X1, q); wob(t); tt = tgt(); stun -= dt; let ax = X.in.ax, ay = X.in.ay;
      if (AUTO) { let gy = tt.y, gz = tt.z; for (const o of globs) if (!o.dead && o.m.position.x - x < 20 && o.m.position.x > x && Math.hypot(o.y - y, o.z - z) < 2.6) { gz = o.z + (o.z > 0 ? -3.4 : 3.4); } ax = clamp((gz - z) * .9, -1, 1); ay = clamp((gy - y) * .9, -1, 1); }
      const c = stun > 0 ? .25 : 1; vz = lerp(vz, ax * 9.5 * c, 1 - Math.exp(-dt * 9)); vy = lerp(vy, ay * 8 * c, 1 - Math.exp(-dt * 9)); z = clamp(z + (vz + Math.sin(ph * 3 + t * 2.1) * 1.8) * dt, -5.6, 5.6); y = clamp(y + (vy + Math.cos(ph + t * 1.7) * 1.3) * dt, 2.2, 11.5); place(); view(); spin(dt); X.ask = { k: 'aim', x: tt.z - z, y: tt.y - y };
      if (i < n && t >= at[i]) { i++; const o = v3(EX - 5, 8.5, M.root.position.z); const m = fx.glow(o, 4, '#a8ff50', 0, 1.8); A.sfx('acid', .6, 1.3); fx.glow(o, 7, '#d8ff9a', .18, 1); globs.push({ m, y0: o.y, z0: o.z, y: clamp(y + vy * .1 + rnd(-.8, .8), 2.4, 11), z: clamp(z + vz * .1 + rnd(-.8, .8), -5.4, 5.4), x0: o.x, t: 0, dead: false }); }
      for (const o of globs) { if (o.dead) continue; o.t += dt; const gx = o.x0 - o.t * 22, f = clamp(o.t / .55); o.m.position.set(gx, lerp(o.y0, o.y, f), lerp(o.z0, o.z, f)); if (gx < x + 1.4) { o.dead = true; o.m.parent?.remove(o.m); if (Math.hypot(o.m.position.y - y, o.m.position.z - z) < 1.7) { pow *= .78; stun = .32; vz += (z > o.z ? 1 : -1) * 9; vy += (y > o.y ? 1 : -1) * 5; A.sfx('hit', 1); A.sfx('acid', .8, 1.4); e.addShake(1); fx.sparks(kn.root.position.clone().add(v3(3, 0, 0)), 22, '#c8ff6a', 20, .4, 1.4); X.flash('#b8ff5a', .35, .2); ui.stamp('-20%', 'miss low', 'POWER'); } else A.sfx('whoosh', .5, 1.5); } }
    }, 'lin');
    L.off(); endBrief(); globs.forEach(o => o.m.parent?.remove(o.m)); const d = Math.hypot(tt.y - y, tt.z - z), g = d < 1 ? 'perfect' : d < 2.3 ? 'good' : 'miss', off = [clamp(y - tt.y, -1.6, 1.6), clamp(z - tt.z, -2.4, 2.4)]; M.root.position.z = 0; cam.roll = 0; ui.showGrade(g, { perfect: 'DEAD CENTRE!!', good: 'HIT!', miss: 'OFF THE MARK...' }[g]); return { g: log('knuckle', g), pow, off };
  }

  // Vyber Thunder: answer each strike with the stick. Red ones are reversed.
  async function chain({ wary = 0, phase = 1, onHit }) {
    const n = 5 + (phase - 1) + wary, seq = []; for (let i = 0; i < n; i++) { let d; do d = DIRS[rnd(4) | 0]; while (d === seq[i - 1]?.d); seq.push({ d, rev: i > 0 && rnd() < (phase === 1 ? 0 : .3) + wary * .3 }); } if (wary && !seq.some(s => s.rev)) seq[2].rev = true;
    // the answer never repeats the last one, so a held stick is never mistaken for a new push
    for (let i = 1; i < n; i++) { const an = s => s.rev ? OPP[s.d] : s.d; if (an(seq[i]) === an(seq[i - 1])) seq[i].rev = !seq[i].rev; }
    let i = 0, t0 = 0, ok = 0, live = false; const lead = (phase === 1 ? .88 : .74) * soft();
    const L = ui.layer((g, t, W, H2, u) => { const step = u * Math.min(21, 118 / n), x0 = W * .5 - step * (n - 1) / 2, y = H2 * .74; seq.forEach((s, j) => { const x = x0 + j * step, on = j === i, r = u * (on ? 8 : 4.4); if (j < i) { g.globalAlpha = .9; arrow(g, x, y, r, s.d, s.ok ? '#7dffb0' : '#6a6478'); g.globalAlpha = 1; return; } if (j > i + 1) { g.globalAlpha = .5; g.fillStyle = INK; g.beginPath(); g.arc(x, y, u * 1.6, 0, 7); g.fill(); g.globalAlpha = 1; return; } g.globalAlpha = on ? 1 : .55; g.fillStyle = s.rev ? '#5a0818' : 'rgba(20,6,14,.75)'; g.beginPath(); g.arc(x, y, r * 1.45, 0, 7); g.fill(); arrow(g, x, y, r, s.d, s.rev ? '#ff4a3a' : YEL); if (on && live) { g.strokeStyle = s.rev ? '#ff8a7a' : '#fff'; g.lineWidth = u * .9; g.beginPath(); g.arc(x, y, r * 1.6, -PI / 2, -PI / 2 + PI * 2 * clamp(1 - (k.t - t0) / lead)); g.stroke(); if (s.rev) text(g, 'REVERSE', x, y - r * 2, u * 3.6, '#ff8a7a'); } g.globalAlpha = 1; }); });
    await brief('chain', seq.some(s => s.rev) ? '<b>ARROWS</b> CALL THE LIGHTNING — RED MEANS THE OPPOSITE WAY!' : '<b>ARROWS</b> CALL THE LIGHTNING, IN ORDER!', 1.5); if (seq.some(s => s.rev) && !seen.rev) { seen.rev = 1; if (!AUTO) await k.wait(.8); }
    live = true; for (i = 0; i < n; i++) { const s = seq[i], want = s.rev ? OPP[s.d] : s.d; t0 = k.t; let got = null; X.ask = { k: 'dir', d: want, id: i + t0 }; await k.until(() => { const p = pushed(); if (AUTO && k.t - t0 > .2) got = want; else if (p.length) got = p.includes(want) && p.length === 1 ? want : p[0]; return got || k.t - t0 > lead; }); s.ok = got === want; if (s.ok) { ok++; onHit(want, i, n); } else { A.sfx('bad', .7); e.addShake(.3); } await k.wait(.1); }
    await k.wait(.12); L.off(); endBrief(); const g = G3(ok / n, .6, 1); ui.showGrade(g, { perfect: 'FULL CHARGE!!', good: ok + ' / ' + n, miss: 'IT SLIPS AWAY...' }[g]); return { g: log('thunder', g), k: ok / n };
  }

  // Photon Blazer: hold the ray on the core while the beast weaves and the recoil drags the sight away
  async function burn({ wary = 0, phase = 1, bm, o, hitFx }) {
    const T = 3.1, ph = rnd(6), amp = 1.8 + (phase - 1) * .4 + wary * .7, w = 1.2 + (phase - 1) * .15 + wary * .4; let on = 0, t = 0, tick = 0, az = rnd(2.6, 3.6) * (rnd() > .5 ? 1 : -1), ay = rnd(-1, 1.5), vz = 0, vy = 0; const y0 = H.skin().y, aim = v3(), core = () => H.skin();
    let c = core(), good = false; aim.set(c.x, y0 + ay, az); const wob = q => { M.root.position.z = Math.sin(ph + q * w) * amp + Math.sin(ph * 2 + q * w * 2.3) * .5; };
    const L = ui.layer((g, t2, W, H2, u) => { const p = proj(c), q = proj(aim); brackets(g, p[0] * W, p[1] * H2, u * 7, good ? '#7dffb0' : YEL, u * .8, good ? t2 * 2 : 0); cross(g, q[0] * W, q[1] * H2, u * 2.8, good ? '#7dffb0' : '#fff', u * .7); bar(g, W * .5 - u * 28, H2 * .86, u * 56, u * 4.4, on / (T * .82), ['#e2231a', '#ff8a1c', '#fff0a0'], u); g.fillStyle = CREAM; g.fillRect(W * .5 - u * 28 + u * 56 * .34 / .82, H2 * .86 - u * .6, u * .6, u * 5.6); });
    wob(0); await brief('burn', '<b>ARROWS</b> HOLD THE RAY ON THE CORE — IT KICKS!', .9);
    await k.tween(T, (q, _, dt) => {
      t = q * T; wob(t); c = core(); let ax = X.in.ax, iy = X.in.ay; if (AUTO) { ax = clamp((c.z - aim.z) * 1.4, -1, 1); iy = clamp((c.y - aim.y) * 1.4, -1, 1); }
      vz = lerp(vz, ax * 7.2, 1 - Math.exp(-dt * 10)); vy = lerp(vy, iy * 6, 1 - Math.exp(-dt * 10)); aim.x = c.x; aim.z = clamp(aim.z + (vz + Math.sin(ph * 5 + t * 2.6) * 2.0) * dt, -7, 7); aim.y = clamp(aim.y + (vy + Math.cos(ph * 3 + t * 2.1) * 1.5) * dt, 2, 12);
      good = Math.hypot(aim.z - c.z, aim.y - c.y) < 1.85; if (good) on += dt; X.ask = { k: 'aim', x: c.z - aim.z, y: c.y - aim.y }; bm.to.copy(aim); if (!good) bm.to.x += 14; M.rig.jit = good ? .06 : 0; tick += dt; if (tick > .13) { tick = 0; e.addShake(good ? .45 : .15); hitFx(good, bm.to); }
    }, 'lin'); L.off(); endBrief(); M.root.position.z = 0; const g = G3(on / T, .34, .64); ui.showGrade(g, { perfect: 'BURN IT ALL!!', good: 'HIT!', miss: 'NOT ENOUGH HEAT...' }[g]); return { g: log('blazer', g), k: on / T };
  }

  // Swallow Vulcan: sweep the sight over every mark, then fire
  async function lockOn({ phase = 1, vulcan }) {
    const b = M.b, all = [() => M.eye(), () => b.c1L.localToWorld(v3(0, 0, 0)), () => b.c1R.localToWorld(v3(0, 0, 0)), () => H.skin(), () => b.fhL.localToWorld(v3(0, -1.2, .6)), () => b.fhR.localToWorld(v3(0, -1.2, .6)), () => M.blade()], pts = all.slice(0, 5 + (phase > 1 ? 2 : 0)).map(f => ({ f, on: 0 })), T = (4 + (phase > 1 ? .8 : 0)) * soft();
    let sx = .5, sy = .3, vx = 0, vy = 0, fired = false, t = 0; const R = .072; cam.job++; cam.follow = null; const jet = q => { S.root.position.set(lerp(-30, -9, q), lerp(11.6, 6.8, q) - (sy - .5) * 1.6, (sx - .5) * 11 + 1.4); S.root.rotation.order = 'YXZ'; S.root.rotation.set(.2 + (sy - .5) * .3, PI / 2 - (sx - .5) * .35, -vx * .5); }, view = q => { cam.p.set(lerp(-57, -34, q), lerp(20.5, 15.6, q), 3.2); cam.l.set(EX - 2, 5.2, 0); cam.fov = lerp(19, 27, q); cam.roll = vx * .05; }; jet(0); view(0);
    const L = ui.layer((g, t2, W, H2, u) => { for (const p of pts) { const q = proj(p.f()); if (p.on) { brackets(g, q[0] * W, q[1] * H2, u * 3.6, RED, u * .8, PI / 4 + Math.max(0, .2 - (t - p.on)) * 8); } else brackets(g, q[0] * W, q[1] * H2, u * 2.6, '#fff', u * .5, 0); } cross(g, sx * W, sy * H2, R * H2, '#8fd8ff', u * .6); const n = pts.filter(p => p.on).length; text(g, `LOCK ${n} / ${pts.length}`, W * .5, H2 * .86, u * 5, n === pts.length ? '#7dffb0' : '#fff'); bar(g, W * .5 - u * 20, H2 * .92, u * 40, u * 2, 1 - t / T, ['#59c8ff', '#ffffff'], u * .7); });
    await brief('lock', '<b>ARROWS</b> PAINT EVERY MARK, THEN <b>SPACE</b> TO FIRE!', 1.5);
    await k.until(() => fired || t >= T, (_, tt, dt) => {
      t += dt; let ax = X.in.ax, ay = X.in.ay; const left = pts.filter(p => !p.on); if (AUTO && left.length) { const q = left.map(p => proj(p.f())).sort((a, b2) => Math.hypot(a[0] - sx, a[1] - sy) - Math.hypot(b2[0] - sx, b2[1] - sy))[0]; ax = clamp((q[0] - sx) * 14, -1, 1); ay = clamp((sy - q[1]) * 14, -1, 1); }
      vx = lerp(vx, ax, 1 - Math.exp(-dt * 14)); vy = lerp(vy, ay, 1 - Math.exp(-dt * 14)); sx = clamp(sx + vx * .62 * dt, .06, .94); sy = clamp(sy - vy * .85 * dt, .06, .94); jet(clamp(t / T)); view(clamp(t / T)); M.root.position.z = Math.sin(t * 1.5) * 1.2;
      { const q = left.map(p => proj(p.f())).sort((a, c) => Math.hypot(a[0] - sx, a[1] - sy) - Math.hypot(c[0] - sx, c[1] - sy))[0]; X.ask = q ? { k: 'aim', x: (q[0] - sx) * 30, y: (sy - q[1]) * 20 } : { k: 'ok' }; } const asp = innerWidth / innerHeight; for (const p of left) { const q = proj(p.f()); if (Math.hypot((q[0] - sx) * asp, q[1] - sy) < R) { p.on = t; A.sfx('cursor', 1, 1.3 + pts.filter(o => o.on).length * .12); } } if (X.in.hit('ok') && t > .25 || (left.length === 0 && t > .3 && (AUTO || t > T - .4))) fired = true;
    });
    L.off(); endBrief(); const n = pts.filter(p => p.on).length, g = n === pts.length ? 'perfect' : n >= 3 ? 'good' : 'miss'; let i = 0; for (let r = 0; r < 2; r++) for (const p of pts) if (p.on) { vulcan(p.f(), i++); e.addShake(.25); await k.wait(.045); } ui.showGrade(g, { perfect: 'ALL TARGETS!!', good: n + ' / ' + pts.length, miss: 'TOO FEW...' }[g]); cam.roll = 0; M.root.position.z = 0; return log('nagisa', g);
  }

  // Drill grapple: the beast throws its weight about; lean against it to keep the grip
  async function clamped({ phase = 1 }) {
    const T = 3.6; let v = 0, vel = 0, f = 0, next = 0, inside = 0, t = 0, slip = false; const Z = .36;
    const L = ui.layer((g, t2, W, H2, u) => { const w = u * 78, x = W * .5 - w / 2, y = H2 * .83, h = u * 5; g.fillStyle = CREAM; g.fillRect(x - u * .8, y - u * .8, w + u * 1.6, h + u * 1.6); g.fillStyle = '#7a1020'; g.fillRect(x, y, w, h); g.fillStyle = '#2f9a5a'; g.fillRect(x + w * (.5 - Z / 2), y, w * Z, h); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, y, w, h * .3); const nx = x + w * (.5 + v / 2); g.beginPath(); g.moveTo(nx, y + h * 1.2); g.lineTo(nx - u * 3, y - u * 4.6); g.lineTo(nx + u * 3, y - u * 4.6); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = u * 1.6; g.stroke(); g.fillStyle = Math.abs(v) < Z ? '#fff' : '#ff8a7a'; g.fill(); if (Math.abs(f) > .4) arrow(g, W * .5 + Math.sign(f) * (w / 2 + u * 9), y + h / 2, u * 4.6, f > 0 ? 'right' : 'left', '#ff4a3a', { a: .7 + .3 * Math.sin(t2 * 30) }); text(g, 'GRIP', x - u * 1, y - u * 5, u * 4, YEL, 'left'); bar(g, W * .5 - u * 14, H2 * .93, u * 28, u * 1.7, 1 - t / T, ['#ffd070', '#fff'], u * .6); });
    await brief('clamp', '<b>◀</b><b>▶</b> PUSH AGAINST THE RED ARROW — KEEP THE GRIP IN THE GREEN!', 1.4); vel = rnd() > .5 ? .5 : -.5;
    await k.until(() => t >= T, (_, tt, dt) => {
      t += dt; next -= dt; if (next <= 0) { f = (rnd() > .28 ? -Math.sign(f || rnd(-1, 1)) : Math.sign(f || 1)) * rnd(1.5, 2.2 + phase * .3); next = rnd(.5, .85); A.sfx('clang', .5, 1.1); e.addShake(.5); fx.sparks(D.claw(f > 0 ? 'R' : 'L'), 8, '#ffd070', 14, .4, 1.2); }
      let ax = X.in.ax; if (AUTO) ax = clamp(-(v * 3 + vel * .8 + f * .4), -1, 1); vel += (f + ax * 4.6 + v * 1.1) * dt; vel *= Math.exp(-dt * 2.6); X.ask = { k: 'aim', x: -(v + vel * .3) * 4, y: 0 }; v = clamp(v + vel * dt, -1, 1); if (Math.abs(v) >= 1) { vel = 0; } if (Math.abs(v) < Z) inside += dt; M.root.rotation.z = v * .07; M.root.position.z = v * 1.3; D.root.position.z = -.6 + v * .8; D.root.rotation.x = v * .05; M.rig.jit = .05 + Math.abs(v) * .06;
    }); L.off(); endBrief(); M.rig.jit = 0; M.root.rotation.z = 0; M.root.position.z = 0; D.root.position.z = -.6; D.root.rotation.x = 0; const g = G3(inside / T, .5, .8); ui.showGrade(g, { perfect: 'IRON GRIP!!', good: 'HELD!', miss: 'IT TORE LOOSE!' }[g]); return log('goro', g);
  }

  // ================= DEFENCE =================
  // the robot under the player's hand: duck, jump, step aside, guard
  const JUMP = { ...VP.guard, hipL: [-1.0, .1, .2], knL: [1.35, 0, 0], hipR: [-.6, -.1, -.2], knR: [1.2, 0, 0], waist: [.1, 0, 0], air: 1 }, DUCK = mix(VP.kneel, { chest: [.45, 0, 0], waist: [.35, 0, 0], neck: [-.35, 0, 0], shL: [-1.7, 0, .3], elL: [-1.2, 0, 0], shR: [-1.7, 0, -.3], elR: [-1.2, 0, 0] }), LEN = { duck: .62, jump: .66, left: .6, right: .6, guard: .6 }, MOVE = { up: 'jump', down: 'duck', left: 'left', right: 'right' };
  function pilot({ free = false } = {}) {
    const b = { act: null, t: 0, q: null, stun: 0, z0: 0, want: null, blow: 0 }; const go = a => { b.act = a; b.t = 0; b.z0 = V.root.position.z; if (a === 'duck') { V.rig.to(DUCK, .09, 'out'); A.sfx('servo', .7, 1.5); } else if (a === 'jump') { V.air = true; V.rig.to(JUMP, .1, 'out'); V.jets(1); A.sfx('jet', .5, 1.6); fx.dust(v3(VX, .3, V.root.position.z), 5, 2.2, '#c09a84', .6, 4); } else if (a === 'guard') { V.rig.to(VP.block, .06, 'out'); A.sfx('servo', .6, 1.8); } else { V.rig.to(mix(VP.guard, { waist: [.1, 0, a === 'left' ? .14 : -.14] }), .08, 'out'); A.sfx('whoosh', .7, 1.2); } }, end = () => { if (b.act === 'jump') { V.air = false; V.jets(0); V.root.position.y = 0; A.sfx('step', .8); e.addShake(.3); fx.dust(v3(VX, .3, V.root.position.z), 4, 2, '#c09a84', .6, 4); } b.act = null; V.rig.to(VP.guard, .12); };
    b.stop = () => { if (b.act) end(); V.root.position.z = 0; V.root.rotation.x = 0; V.root.position.y = 0; };
    b.hurt = () => { if (b.act) end(); b.stun = .3; b.q = null; V.rig.to(VP.hit, .06); };
    b.tick = dt => {
      const p = pushed(); let a = X.in.hit('ok') ? 'guard' : null; for (const d of p) if (!free || d === 'up' || d === 'down') a = MOVE[d]; if (free && a === 'duck') a = null; if (AUTO && b.want) { a = b.want; b.want = null; }
      if (b.stun > 0) { b.stun -= dt; if (b.stun <= 0) V.rig.to(VP.guard, .15); if (a) b.q = a; }
      else if (b.act) { b.t += dt; if (a && b.t > LEN[b.act] * .5) b.q = a; const q = clamp(b.t / LEN[b.act]); if (b.act === 'jump') V.root.position.y = 5.4 * Math.sin(PI * q); if (!free && (b.act === 'left' || b.act === 'right')) { const s = b.act === 'left' ? -1 : 1, f = q < .28 ? Math.sin(q / .28 * PI / 2) : q < .7 ? 1 : 1 - (q - .7) / .3; V.root.position.z = s * 4.3 * f; V.root.rotation.x = s * .16 * f; } if (q >= 1) { end(); if (b.q) { go(b.q); b.q = null; } } }
      else if (a || b.q) { go(a ?? b.q); b.q = null; }
      if (free && !(b.act === 'guard') && b.stun <= 0) { let ax = X.in.ax; if (AUTO) ax = b.ax ?? 0; b.vz = lerp(b.vz ?? 0, ax * 10.5 * (b.act === 'jump' ? .6 : 1), 1 - Math.exp(-dt * 11)); V.root.position.z = clamp(V.root.position.z + b.vz * dt, -6, 6); V.root.rotation.x = b.vz * .014; b.st = (b.st ?? 0) + Math.abs(b.vz) * dt; if (b.st > 2.4 && !b.act) { b.st = 0; A.sfx('step', .5, 1.2); e.addShake(.12); fx.dust(v3(VX, .3, V.root.position.z), 2, 1.6, '#c09a84', .5, 3); } }
    };
    // is he out of the way right now?
    b.is = a => b.act === a && b.t > .05 && b.t < LEN[a] - (a === 'jump' ? .1 : .13); b.guarding = () => b.act === 'guard' && b.t < .5; b.fresh = () => b.t < .17; return b;
  }
  const gm = () => (H.guard() ? .45 : 1) * (H.numb() ? .5 : 1);
  function wound(v, how, pal = 0, heavy = false) { const p = H.chestV().setZ(V.root.position.z + .4); v *= gm(); if (how === 'block') { H.hurtP(v * .45, 'GUARD'); P.sp = Math.min(100, P.sp + 4); A.sfx('shield', .8); A.sfx('hit', .7); fx.sparks(p, 14, '#cfefff', 18, .5, 1.4); fx.ring(p, 4, '#8fe6ff', .35, { flat: false }); e.addShake(.6); } else { H.hurtP(v, how || 'DIRECT HIT!'); P.sp = Math.min(100, P.sp + 7); if (heavy) X.impact(.1); A.sfx('hit', 1.2); A.sfx('boom_s', .8); H.flashHit(V, heavy ? 2 : 1); fx.explosion(p, heavy ? 3.6 : 2.2, { pal, dur: .5 }); fx.sparks(p, 20, '#ffd080', 22, .6, 1.8); fx.debris(p, 5, { col: ['#3b3d4c', '#b8202a'], sp: 12, size: .35 }); e.addShake(1.3); } ui.setP(P); }

  // Blows to read. A red stroke shows where the next one will pass, and it lands when the stroke is complete.
  const ANSWER = { high: 'duck', low: 'jump', left: 'right', right: 'left' }, KEY = { high: 'down', low: 'up', left: 'right', right: 'left' }, WORD = { high: 'DUCK!', low: 'JUMP!', left: 'STEP ASIDE!', right: 'STEP ASIDE!' };
  const STROKE = { high: [v3(VX + 2, 7.6, 7), v3(VX + 2, 7.6, -7)], low: [v3(VX + 2, .7, -7.6), v3(VX + 2, .7, 7.6)], left: [v3(VX + 2, 13.5, -1.1), v3(VX + 2, .2, -1.1)], right: [v3(VX + 2, 13.5, 1.1), v3(VX + 2, .2, 1.1)] };
  const SWEEP0 = { ...EP.wind, c0R: [.1, -.5, 1.25], c1R: [.1, 0, .3], c2R: [-.35, -.6, 0], body: [0, .16, 0] }, SWEEP1 = { ...EP.slash, c0R: [.75, .5, .05], c1R: [.35, 0, -.2], c2R: [-.7, .5, 0], body: [.05, -.2, 0] };
  async function blow(b, kind, lead, base, { feint = null, teach = false } = {}) {
    const yaw = -PI / 2, T = lead + (feint ? .5 * soft() : 0), sw = feint ? T - .74 * soft() : 0; let cur = feint ?? kind, t = 0, done = false, res = null, c0 = 0, struck = false; const n0 = k.t;
    const pose = (c, d) => { if (c === 'high') { M.rig.to(SWEEP0, d, 'back'); k.tween(d, q => { M.root.rotation.y = lerp(yaw, yaw - .34, q); }); } else if (c === 'low') { M.rig.to({ ...EP.tail, p: [0, -.5, 0] }, d, 'back'); k.tween(d, q => { M.root.rotation.y = lerp(yaw, yaw + .5, q); }); } else { M.rig.to(EP.wind, d, 'back'); k.tween(d, q => { M.root.rotation.y = yaw; M.root.position.z = (c === 'left' ? -1.7 : 1.7) * q; }); } fx.glint(c === 'low' ? v3(M.root.position.x, 2.5, 3) : M.blade(), 4.5, '#ffd0d8', .35); A.sfx(c === 'low' ? 'swing' : 'sword', .7, c === 'high' ? 1.25 : 1); };
    const L = ui.layer((g, t2, W, H2, u) => { const [a, z] = STROKE[cur], A0 = proj(a), B0 = proj(z), q = clamp((t - c0) / (T - c0)), x0 = A0[0] * W, y0 = A0[1] * H2, x1 = B0[0] * W, y1 = B0[1] * H2, l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l, ny = (x1 - x0) / l; const seg = (q1, w, col, al) => { g.globalAlpha = al; g.fillStyle = col; const mx = lerp(x0, x1, q1), my = lerp(y0, y1, q1); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + mx) / 2 + nx * w, (y0 + my) / 2 + ny * w, mx + nx * w * .55, my + ny * w * .55); g.lineTo(mx - nx * w * .55, my - ny * w * .55); g.quadraticCurveTo((x0 + mx) / 2 - nx * w, (y0 + my) / 2 - ny * w, x0, y0); g.fill(); g.globalAlpha = 1; };
      if (done) { const f = clamp((t - T) / .16); if (f < 1) seg(1, u * 3.4 * (1 - f), '#fff', 1 - f); return; } seg(1, u * 2.5, INK, .5); seg(1, u * 1.9, '#ff9a8a', .35); seg(q, u * 3, INK, .9); seg(q, u * 2.1, q > .8 ? '#fff' : '#ff3a2a', 1); const hx = lerp(x0, x1, q), hy = lerp(y0, y1, q); g.fillStyle = '#fff'; g.beginPath(); g.arc(hx, hy, u * 1.7, 0, 7); g.fill();
      if (teach && !struck) { const p = proj(v3(VX, 6, V.root.position.z)); arrow(g, W * .5, H2 * .8, u * (6 + Math.sin(t2 * 14) * .5), KEY[cur], YEL); text(g, WORD[cur], W * .5, H2 * .91, u * 4.6, '#fff'); } });
    pose(cur, Math.min(.34, lead * .42)); let sp = false, au = false;
    await k.until(() => t >= T, (_, tt, dt) => {
      t += dt; if (feint && t >= sw && cur !== kind) { cur = kind; c0 = sw - .1; M.root.position.z = 0; pose(kind, .16); A.sfx('eyes', .7, 1.4); }
      X.ask = { k: 'dodge', d: KEY[cur], left: T - t, id: 'b' + c0 + T + n0 }; if (AUTO && !au && t > T - .26) { au = true; b.want = ANSWER[kind]; }
      if (!sp && t > T - (kind === 'low' ? .3 : .13)) { sp = struck = true; if (kind === 'high') { M.rig.to(SWEEP1, .13, 'in2'); k.tween(.2, q => { M.root.rotation.y = lerp(yaw - .34, yaw + .4, q); }, 'in2'); A.sfx('slash', 1.1); } else if (kind === 'low') { k.tween(.58, q => { M.root.rotation.y = lerp(yaw + .5, yaw - PI * 2, q); }, 'io'); A.sfx('whoosh', 1.2, .7); A.sfx('swing', 1, .7); } else { M.rig.to(EP.slash, .12, 'in2'); A.sfx('slash', 1.1, .9); } }
    });
    done = true; if (kind === 'high') fx.slash(v3(VX + 5, 7.4, 0), 9, { a0: 3.4, a1: -.3, tilt: [-PI / 2 + .16, 0, 0], col: '#e9b8ff', w: .4, dur: .35 }); else if (kind === 'low') { for (let i = -3; i <= 3; i++) fx.dust(v3(VX + 3, .3, i * 2), 2, 2.4, '#c09a84', .6, 4); fx.debris(v3(VX + 3, .4, 0), 8, { sp: 11, size: .4 }); e.addShake(.7); } else { const s = kind === 'left' ? -1.1 : 1.1; fx.slash(v3(VX + 5, 6, s), 8, { a0: 1.9, a1: -1.6, tilt: [0, -PI / 2 + .5, 0], col: '#e9b8ff', w: .4, dur: .35 }); fx.dust(v3(VX + 2.5, .3, s), 6, 2.4, '#c09a84', .7, 5); fx.debris(v3(VX + 2.5, .4, s), 9, { sp: 13, size: .45 }); A.sfx('boom_s', .6); e.addShake(.8); }
    if (b.is(ANSWER[kind])) { res = 'clean'; const just = b.t < .24; P.sp = Math.min(100, P.sp + (just ? 7 : 4)); A.sfx(just ? 'perfect' : 'ok', .7, just ? 1.2 : 1); if (just) { ui.stamp('JUST!', 'perfect trick'); X.flash('#dff4ff', .3, .15); } } else if (b.guarding()) { if (b.fresh()) { res = 'parry'; P.sp = Math.min(100, P.sp + 9); ui.stamp('PARRY!!', 'perfect trick'); A.sfx('shield', 1.3); A.sfx('clang', 1, 1.3); const p = H.chestV(); fx.ring(p, 6, '#8fe6ff', .45, { flat: false }); fx.sparks(p, 26, '#cfefff', 24, .6, 1.8); X.flash('#cfeaff', .6, .2); e.addShake(.8); } else { res = 'block'; wound(base, 'block'); } } else { res = 'hit'; wound(base, '', 0, true); b.hurt(); }
    ui.setP(P); k.wait(.2).then(() => L.off()); return res;
  }
  // the battle camera: over the robot's shoulder, the beast filling the end of the street
  const shoulder = (h = 8.8, ly = 5.7) => { cam.cut([VX - 12.5, h, 8.6], [2.4, ly, -.4], 54); cam.track((c, dt) => { const z = V.root.position.z, y = V.root.position.y; c.p.lerp(v3(VX - 12.5, h + y * .15, 8.6 + z * .35), 1 - Math.exp(-dt * 6)); c.l.lerp(v3(2.4, ly + y * .12, -.4 + z * .22), 1 - Math.exp(-dt * 6)); }); };
  async function evade({ phase = 1, turn = 1 }) {
    const n = phase === 1 ? (turn < 4 ? 3 : 4) : 5, lead = (phase === 1 ? 1.12 - Math.min(.16, turn * .03) : .88) * soft(), base = phase === 1 ? 78 : 74, kinds = ['high', 'low', 'left', 'right'], list = []; for (let i = 0; i < n; i++) { let c; do c = kinds[rnd(4) | 0]; while (c === list[i - 1]); list.push(c); } if (!list.includes('low')) list[n - 1] = 'low';
    shoulder(); life(); const b = pilot(), off = k.every((_, t, dt) => b.tick(dt)); await brief('evade', '<b>ARROWS</b> GET OUT OF THE WAY OF THE RED STROKE &nbsp; <b>SPACE</b> GUARD', 1.9);
    let good = 0, clean = 0; for (let i = 0; i < n && P.hp > 0; i++) { const c = list[i], id = 'b_' + c; seen[id] = (seen[id] ?? 0) + 1; let fe = null; if (phase === 2 && i > 0 && rnd() < .38) do fe = kinds[rnd(4) | 0]; while (fe === c); const r = await blow(b, c, i && rnd() < .3 ? lead * .88 : lead, base, { feint: fe, teach: seen[id] <= 2 }); good += r === 'clean' || r === 'parry' ? 1 : r === 'block' ? .5 : 0; if (r === 'clean' || r === 'parry') clean++; await k.wait(c === 'low' ? .34 : .22); M.root.rotation.y = -PI / 2; const z0 = M.root.position.z; k.tween(.12, q => { M.root.position.z = z0 * (1 - q); }); M.rig.to(EP.guard, .14); await k.wait(.14); }
    await k.wait(.25); off(); b.stop(); endBrief(); cam.job++; cam.follow = null; log('evade', clean + '/' + n); return { score: good / n, all: clean === n };
  }

  // Acid: shells fall where the robot stands and where it is heading; then the jet sweeps along the ground
  async function acid({ phase = 1, turn = 1 }) {
    const n = phase === 1 ? 6 + Math.min(2, turn >> 2) : 10, gap = (phase === 1 ? .5 : .37) * soft(), fly = .98 * soft(), R = 1.9, base = phase === 1 ? 52 : 46, globs = []; let hits = 0, i = 0, t = 0, sweep = null, cue = 0; const n0 = k.t; shoulder(12.5, 3.6); life(); const b = pilot({ free: true });
    const disc = (g, W, H2, z, r) => { g.beginPath(); for (let a = 0; a <= 20; a++) { const p = proj(v3(VX + Math.cos(a / 20 * PI * 2) * r, .1, z + Math.sin(a / 20 * PI * 2) * r)); g[a ? 'lineTo' : 'moveTo'](p[0] * W, p[1] * H2); } g.closePath(); };
    const L = ui.layer((g, t2, W, H2, u) => { for (const o of globs) if (!o.dead) { const q = clamp(o.t / fly); disc(g, W, H2, o.z, R); g.fillStyle = 'rgba(120,232,58,.34)'; g.fill(); g.strokeStyle = INK; g.lineWidth = u * 1.3; g.stroke(); g.strokeStyle = q > .75 ? '#fff' : '#c8ff6a'; g.lineWidth = u * .7; g.stroke(); disc(g, W, H2, o.z, R * q); g.fillStyle = 'rgba(232,255,150,.6)'; g.fill(); } if (cue) { const p = proj(v3(VX + 1, .2, cue > 0 ? -7 : 7)), q = proj(v3(VX + 1, .2, cue > 0 ? 7 : -7)); g.strokeStyle = INK; g.lineWidth = u * 3; g.beginPath(); g.moveTo(p[0] * W, p[1] * H2); g.lineTo(q[0] * W, q[1] * H2); g.stroke(); g.strokeStyle = '#c8ff6a'; g.lineWidth = u * 1.5; g.setLineDash([u * 4, u * 2.5]); g.lineDashOffset = -t2 * u * 60; g.stroke(); g.setLineDash([]); arrow(g, W * .5, H2 * .82, u * (5.6 + Math.sin(t2 * 14) * .5), 'up', YEL); text(g, 'JUMP!', W * .5, H2 * .92, u * 4.6); } });
    const off = k.every((_, tt, dt) => { if (AUTO) { let a = 0; const z = V.root.position.z, near = globs.filter(o => !o.dead && Math.abs(o.z - z) < R + 1.4).sort((p, q) => q.t - p.t)[0]; if (near) { let s = Math.sign(z - near.z) || 1; if (near.z + s * (R + 1.5) > 5.8) s = -1; if (near.z + s * (R + 1.5) < -5.8) s = 1; a = s; } else a = clamp(-z * .2, -.3, .3); b.ax = a; if (sweep && Math.abs(sweep.z - z) < 4.4 && !sweep.j) { sweep.j = 1; b.want = 'jump'; } } b.tick(dt); });
    await brief('acid', '<b>◀</b><b>▶</b> KEEP MOVING! &nbsp; <b>▲</b> JUMP &nbsp; <b>SPACE</b> GUARD', 1.6);
    const total = n * gap + fly + .1; await k.until(() => t >= total || P.hp <= 0, (_, tt, dt) => {
      t += dt; while (i < n && t >= i * gap) { const z = V.root.position.z, m0 = M.mouth(), lead = i % 3 === 0 ? 0 : i % 3 === 1 ? (b.vz ?? 0) * fly * .55 : rnd(-3, 3), tz = clamp(z + lead, -5.8, 5.8); i++; const m = fx.glow(m0, 4.6, '#a8ff50', 0, 1.8); globs.push({ m, z: tz, o: m0, t: 0 }); A.sfx('acid', .6, 1.4); M.rig.to(i % 2 ? EP.cannon : EP.guard, .1); fx.glow(m0, 6, '#e0ffa0', .15, 1); }
      { const z = V.root.position.z, o = globs.filter(o => !o.dead && Math.abs(o.z - z) < R + .5).sort((p, q) => q.t - p.t)[0]; X.ask = { k: 'aim', x: o ? ((Math.sign(z - o.z) || 1) * (Math.abs(o.z + (Math.sign(z - o.z) || 1) * 2.6) > 6 ? -1 : 1)) * 3 : 0, y: 0 }; }
      for (const o of globs) { if (o.dead) continue; o.t += dt; const q = clamp(o.t / fly); o.m.position.set(lerp(o.o.x, VX, q), lerp(o.o.y, 1, q) + Math.sin(q * PI) * 8, lerp(o.o.z, o.z, q)); if (q >= 1) { o.dead = 1; o.m.parent?.remove(o.m); fx.explosion(v3(VX, 1, o.z), 3, { pal: 1, dur: .55 }); fx.ring(v3(VX, .2, o.z), 4, '#c8ff6a', .4); A.sfx('splash', .5, 1.2); e.addShake(.35); if (Math.abs(V.root.position.z - o.z) < R && V.root.position.y < 2.6) { if (b.guarding()) { hits += .5; wound(base, 'block', 1); } else { hits++; wound(base, '', 1); b.hurt(); } } } }
    });
    globs.forEach(o => o.m.parent?.remove(o.m));
    for (let r = 0; r < (phase === 1 ? 1 : 2) && P.hp > 0; r++) { const s = (rnd() > .5 ? 1 : -1); cue = s; M.rig.to(EP.cannon, .2, 'back'); A.sfx('charge', .5, 1.4); await k.wait(.62 * soft()); const bm = fx.beam(M.mouth(), v3(VX + 1, .3, -8 * s), .6, { col: '#7ae83a', core: '#f4ffd0', zig: 1 }); A.sfx('acid', 1.3); sweep = { z: -8 * s }; let hit = false, dst = 0; await k.tween(.95 * soft(), (q, _, dt) => { const z = lerp(-8 * s, 8 * s, q); sweep.z = z; X.ask = { k: 'dodge', d: 'up', left: (V.root.position.z - z) * s / 16 * .95 * soft(), id: 'sw' + r + n0 }; bm.from.copy(M.mouth()); bm.to.set(VX + .6, .3, z); dst += dt; if (dst > .05) { dst = 0; fx.sparks(bm.to.clone(), 5, '#d8ff9a', 12, .35, 1); fx.dust(bm.to.clone(), 1, 2.2, '#a8c884', .5, 3); e.addShake(.15); } if (!hit && Math.abs(z - V.root.position.z) < 1.1) { hit = true; if (V.root.position.y > 1.5) { A.sfx('perfect', .6, 1.2); P.sp = Math.min(100, P.sp + 6); } else if (b.guarding()) { hits += .5; wound(base * 1.6, 'block', 1); } else { hits++; wound(base * 1.6, '', 1); b.hurt(); } } }, 'lin'); cue = 0; sweep = null; bm.end(); await k.wait(.28); }
    await k.wait(.3); L.off(); off(); b.stop(); endBrief(); cam.job++; cam.follow = null; ui.setP(P); if (!hits) P.sp = Math.min(100, P.sp + 10); log('acid', hits); return { score: clamp(1 - hits / (n * .5)), all: hits === 0 };
  }

  // Hell-Core Blaster: the barrier burns out if it is held all the time. Raise it for the pulses, let go between them.
  async function barrier({ phase = 2 }) {
    const pulses = []; let c = .75; for (const d of [.42, .42, .55, .4, 1.15]) { pulses.push([c, c + d]); c += d + rnd(.5, .95) * soft(); } const T = c + .1, base = 330; let B = 1, broken = 0, t = 0, cov = 0, need = 0, up = false, lost = 0, tick = 0, bm = null, was = false; V.rig.set(VP.guard);
    cam.cut([-1.5, 5.2, 21], [.6, 6.0, 0], 58); let gl = 0;
    const L = ui.layer((g, t2, W, H2, u) => { bar(g, W * .57 - u * 30, H2 * .84, u * 60, u * 5, B, broken > 0 ? ['#6a6478', '#8a8498'] : B < .3 ? ['#ff4a3a', '#ff8a1c'] : ['#2f8fff', '#9fe8ff'], u); text(g, broken > 0 ? 'BARRIER DOWN!' : 'BARRIER', W * .57, H2 * .8, u * 4, broken > 0 ? '#ff8a7a' : '#fff'); const tx = W * .57 - u * 40, tw = u * 80, ty = H2 * .95; g.fillStyle = INK; g.fillRect(tx - u, ty - u * 1.4, tw + u * 2, u * 2.8); for (const [a, b] of pulses) { const xa = tx + tw * .12 + (a - t) * u * 26, xb = tx + tw * .12 + (b - t) * u * 26, l = clamp(xa, tx, tx + tw), r = clamp(xb, tx, tx + tw); if (r > l) { g.fillStyle = '#ff2a4a'; g.fillRect(l, ty - u, r - l, u * 2); } } g.fillStyle = '#fff'; g.fillRect(tx + tw * .12 - u * .4, ty - u * 2.2, u * .8, u * 4.4); });
    life(); await brief('barrier', 'HOLD <b>SPACE</b> — BARRIER UP FOR EACH BLAST, LET GO IN BETWEEN!', 1.9);
    await k.until(() => t >= T || P.hp <= 0, (_, tt, dt) => {
      t += dt; const p = pulses.find(q => t >= q[0] && t < q[1]), soon = pulses.find(q => t < q[0] && q[0] - t < .35); broken -= dt; X.ask = { k: 'hold', on: !!p }; let hold = X.in.held('ok'); if (AUTO) hold = !!p || (soon && soon[0] - t < .06); up = hold && broken <= 0; if (up !== was) { was = up; V.rig.to(up ? VP.block : VP.guard, .08, 'out'); A.sfx(up ? 'shield' : 'servo', up ? .7 : .4, 1.2); }
      B = clamp(B + (up ? -(p ? .62 : .5) * (H.guard() ? .6 : 1) : .42) * dt); if (up && B <= 0) { broken = .9; A.sfx('clang', 1, .7); fx.sparks(H.chestV(), 30, '#9fe8ff', 24, .7, 2); ui.stamp('BARRIER BROKEN', 'miss low'); }
      const sp = H.chestV().add(v3(1.5, 0, 0)); gl += dt; if (up && gl > .05) { gl = 0; fx.glow(sp, 9, '#7fdcff', .12, .7); fx.ring(sp, 4.4, '#9fe8ff', .16, { flat: false, w: .1 }); } M.core(p ? 2.4 : soon ? 2 : 1.3);
      if (p && !bm) { bm = fx.beam(H.core().add(v3(-.7, 0, 0)), H.chestV(), .4, { col: '#ff2a4a', core: '#ffe9e0', zig: 1 }); bm.head = 1.02; A.sfx('beam', 1.1, .85); e.addShake(.7); } if (!p && bm) { bm.end(); bm = null; } if (bm) bm.w = lerp(bm.w, 1.7, .3);
      if (p) { need += dt; tick += dt; if (up) { cov += dt; if (tick > .1) { tick = 0; fx.sparks(sp, 9, '#cfefff', 20, .4, 1.5); e.addShake(.3); } } else { lost += dt; if (tick > .16) { tick = 0; wound(base * .16 / 2.94, 'HIT!'); } } } else tick = 1;
    });
    bm?.end(); L.off(); endBrief(); const s = need ? cov / need : 0, g = G3(s, .5, .88); if (P.hp > 0) ui.showGrade(g, { perfect: 'NOT A SCRATCH!!', good: 'HELD!', miss: 'BURNED...' }[g]); if (g === 'perfect') P.sp = Math.min(100, P.sp + 18); ui.setP(P); log('barrier', s.toFixed(2)); return { score: s, all: g === 'perfect' };
  }

  // Death Claw: caught. Wrench from side to side before it squeezes the life out
  async function grabbed({ phase = 2 }) {
    let v = 0, last = '', t = 0, hurtT = 0, tm = 0; const T = 5.2; V.rig.to(mix(VP.hit, { air: 1 }), .12); V.air = true; const y0 = 2.2; cam.cut([-2.5, 4.2, 17.5], [-3.6, 6.6, 0], 50); A.sfx('clang', 1.2, .7); X.impact(.12); e.addShake(1.2); V.root.position.y = y0;
    const L = ui.layer((g, t2, W, H2, u) => { const a = Math.sin(t2 * 11) > 0; arrow(g, W * .58 - u * 42, H2 * .85, u * (last === 'left' ? 4.4 : a ? 7 : 5.6), 'left', last === 'left' ? '#8a8498' : YEL); arrow(g, W * .58 + u * 42, H2 * .85, u * (last === 'right' ? 4.4 : a ? 5.6 : 7), 'right', last === 'right' ? '#8a8498' : YEL); bar(g, W * .58 - u * 32, H2 * .825, u * 64, u * 5.6, v, ['#e2231a', '#ff8a1c', '#fff0a0'], u); });
    life(); await brief('grab', '<b>◀</b> <b>▶</b> <b>◀</b> <b>▶</b> LEFT, RIGHT, LEFT — WRENCH FREE!', .7);
    await k.until(() => v >= 1 || t >= T || P.hp <= 0, (_, tt, dt) => { t += dt; tm += dt; X.ask = { k: 'shake' }; const p = pushed(); let d = p.includes('left') ? 'left' : p.includes('right') ? 'right' : null; if (AUTO && tm > .14) { d = last === 'left' ? 'right' : 'left'; tm = 0; } if (d && d !== last) { last = d; v += .1; const s = d === 'left' ? -1 : 1; V.root.rotation.z = s * .1; V.root.position.x = VX + s * .35; A.sfx('servo', .5, 1.2 + v); e.addShake(.3); fx.sparks(M.palm(), 5, '#ffd070', 12, .35, 1); } v = Math.max(0, v - dt * .2); hurtT += dt; if (hurtT > .7) { hurtT = 0; wound(34, 'CRUSH'); } });
    L.off(); endBrief(); V.root.rotation.z = 0; V.root.position.set(VX, 0, 0); V.air = false; const free = v >= 1; if (free) { ui.stamp('BREAK FREE!!', 'perfect'); A.sfx('perfect'); X.impact(.12); fx.explosion(M.palm(), 3, { dur: .5 }); M.rig.to(EP.hit, .08, 'out'); V.rig.to(VP.roar, .12, 'back'); P.sp = Math.min(100, P.sp + 14); } else if (P.hp > 0) { wound(90, 'SLAMMED!', 0, true); V.rig.to(VP.hit, .08); fx.dust(v3(VX, .3, 0), 10, 3, '#c09a84', 1, 7); } ui.setP(P); log('grab', free ? t.toFixed(1) : 'no'); return { score: free ? clamp(1.25 - t / T) : 0, all: free && t < 2.6 };
  }

  return { guide, chain, burn, lockOn, clamped, evade, acid, barrier, grabbed, soft };
}
