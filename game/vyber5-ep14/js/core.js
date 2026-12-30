// Game clock, input, camera director.
import { THREE, G, ease, clamp, lerp, v3 } from './engine.js';
import { A } from './audio.js';
const qs = new URLSearchParams(location.search);
export const AUTO = qs.has('auto');           // demo pilot: plays the episode by itself
export const SPEED = +(qs.get('speed') || 1);

export class Clock {
  constructor() { this.t = 0; this.jobs = new Set(); this.scale = 1; }
  tick(dt) { this.t += dt; for (const j of [...this.jobs]) { j.t += dt; const k = j.d ? clamp(j.t / j.d) : 1; j.f?.(k, j.t, dt); if (j.stop || (j.cond ? j.cond() : k >= 1)) { this.jobs.delete(j); j.r(); } } }
  wait(d) { return new Promise(r => this.jobs.add({ t: 0, d: Math.max(d, .0001), r })); }
  tween(d, f, e = ease.io) { e = typeof e === 'string' ? ease[e] : e; return new Promise(r => this.jobs.add({ t: 0, d: Math.max(d, .0001), f: (k, t, dt) => f(e(k), k, dt), r })); }
  // run every frame until cond() is true
  until(cond, f) { return new Promise(r => this.jobs.add({ t: 0, cond, f, r })); }
  every(f) { const j = { t: 0, cond: () => false, f, r() { } }; this.jobs.add(j); return () => { j.stop = true; this.jobs.delete(j); }; }
}

export class Input {
  constructor() {
    this.down = new Set(); this.hits = new Set(); this.next = new Set(); this.ax = 0; this.ay = 0; this.mouse = { x: 0, y: 0, moved: 0 };
    const map = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'ok', Enter: 'ok', KeyZ: 'ok', NumpadEnter: 'ok', KeyX: 'back', Escape: 'back', Backspace: 'back', Tab: 'skip', KeyV: 'tv', KeyM: 'mute', KeyF: 'full' };
    addEventListener('keydown', e => { const k = map[e.code]; if (!k || e.metaKey || e.ctrlKey) return; e.preventDefault(); if (!e.repeat) this.next.add(k); this.down.add(k); A.c && A.resume(); });
    addEventListener('keyup', e => { const k = map[e.code]; if (k) this.down.delete(k); }); addEventListener('blur', () => this.down.clear());
    addEventListener('pointerdown', e => { if (e.target.closest?.('[data-ui]')) return; this.next.add('ok'); this.down.add('ok'); A.c && A.resume(); }); addEventListener('pointerup', () => this.down.delete('ok'));
  }
  tick() {
    this.hits = this.next; this.next = new Set(); const gp = navigator.getGamepads?.()[0];
    let x = (this.down.has('right') ? 1 : 0) - (this.down.has('left') ? 1 : 0), y = (this.down.has('up') ? 1 : 0) - (this.down.has('down') ? 1 : 0);
    if (gp) { const b = i => gp.buttons[i]?.pressed; this.gp ??= {}; const m = { 0: 'ok', 1: 'back', 12: 'up', 13: 'down', 14: 'left', 15: 'right', 9: 'skip' }; for (const [i, k] of Object.entries(m)) { if (b(i) && !this.gp[i]) { this.hits.add(k); this.down.add(k); } if (!b(i) && this.gp[i]) this.down.delete(k); this.gp[i] = b(i); } if (Math.abs(gp.axes[0]) > .2) x = gp.axes[0]; if (Math.abs(gp.axes[1]) > .2) y = -gp.axes[1]; }
    this.ax = clamp(x, -1, 1); this.ay = clamp(y, -1, 1);
  }
  hit(k) { return this.hits.has(k); }
  held(k) { return this.down.has(k); }
  press(k) { this.next.add(k); }
}

// Camera director: cuts, moves, orbits. Everything is position + look-at + fov + roll.
export class Director {
  constructor(e, clock) { this.e = e; this.k = clock; this.p = v3(0, 5, 30); this.l = v3(0, 5, 0); this.fov = 40; this.roll = 0; this.job = 0; this.hand = .0; this.follow = null; }
  cut(p, l, fov = 40, roll = 0) { this.job++; this.follow = null; this.p.set(...p); this.l.set(...l); this.fov = fov; this.roll = roll; return this; }
  move(p, l, d, e = 'io', fov = this.fov, roll = this.roll) { const id = ++this.job; this.follow = null; const p0 = this.p.clone(), l0 = this.l.clone(), f0 = this.fov, r0 = this.roll, p1 = v3(...(p ?? p0.toArray())), l1 = v3(...(l ?? l0.toArray())); return this.k.tween(d, k => { if (id !== this.job) return; this.p.lerpVectors(p0, p1, k); this.l.lerpVectors(l0, l1, k); this.fov = lerp(f0, fov, k); this.roll = lerp(r0, roll, k); }, e); }
  orbit(c, r, a0, a1, y0, y1, d, e = 'io', { ly = 0, fov = this.fov, r1 = r, roll = 0 } = {}) { const id = ++this.job; this.follow = null; this.fov = fov; this.roll = roll; return this.k.tween(d, k => { if (id !== this.job) return; const a = lerp(a0, a1, k), R = lerp(r, r1, k); this.p.set(c[0] + Math.sin(a) * R, lerp(y0, y1, k), c[2] + Math.cos(a) * R); this.l.set(c[0], c[1] + ly, c[2]); }, e); }
  track(f) { this.job++; this.follow = f; }
  update(dt, t) { if (this.follow) this.follow(this, dt); const c = this.e.cam; c.up.set(0, 1, 0); c.position.copy(this.p); if (this.up) c.up.copy(this.up); c.lookAt(this.l); if (this.hand) { c.rotateX(Math.sin(t * 1.3) * .004 * this.hand); c.rotateY(Math.sin(t * .9 + 2) * .005 * this.hand); } if (this.roll) c.rotateZ(this.roll); const f = this.fov * (this.e.cam.aspect < 1.5 ? 1.12 : 1); if (Math.abs(c.fov - f) > .001) { c.fov = f; c.updateProjectionMatrix(); } }
}
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
