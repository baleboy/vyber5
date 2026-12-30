// Docking test: the pose is a pure function of time, so it can be scrubbed; effects fire on cues while playing.
import { Engine, THREE, G, clamp, lerp, smooth, ease, v3 } from './engine.js';
import { FX, SpeedLines } from './fx.js';
import { A } from './audio.js';
import { loadTex, skyDome, waterMat } from './world.js';
import { buildHeadE, buildJetE, SEAT, SHAFT } from './vyber_e.js';
import { buildVyberE, HEAD_K, J } from './vyber_body.js';

const $ = s => document.querySelector(s), S = 4, END = 10.5;
const e = new Engine($('#gl')), fx = new FX(e), sl = new SpeedLines(e), world = new THREE.Group(), neck = new THREE.Group(); e.scene.add(world); world.scale.setScalar(S);
const head = buildHeadE(), jet = buildJetE(), body = buildVyberE(); world.add(body.root, neck); body.head.root.visible = false; body.root.scale.setScalar(1 / HEAD_K); body.root.position.y = -J.neck / HEAD_K; body.rig.idle = 0; body.rig.apply(); neck.add(head.root, jet.root); e.fx.add(jet.glass);
e.shadowSize = 13; e.shadowFocus.set(0, 3, 0);
const MOOD = { day: { l: [.5, .75, .55], fog: '#a8cfe8', lt: '#ffffff', st: '#ffffff' }, red: { l: [-.5, .62, .6], fog: '#c0503c', lt: '#fff0dc', st: '#e0b0cc' } };
const sky = {}; let mood = 'day'; const setMood = m => { mood = m; const q = MOOD[m]; G.uLight.value.set(...q.l).normalize(); G.uFogCol.value.set(q.fog); G.uFogNear.value = 200; G.uFogFar.value = 2000; G.uLitTint.value.set(q.lt); G.uShadeTint.value.set(q.st); for (const k in sky) sky[k].visible = k.startsWith(m); $('#sky').textContent = 'Sky: ' + (m === 'day' ? 'day' : 'battle'); };

// ---------- choreography ----------
const seg = (t, a, b, f = smooth) => f(clamp((t - a) / (b - a)));
const C = { over: 1.3, near: 2.75, lock: 3.08, crest: 3.75, clack: 4.02, seat: 4.7, level: 5.95, eyes: 6.7, end: 7.75 };
const PH = [[0, 'Approach'], [C.over, 'Nose over'], [1.65, 'Dive!'], [C.lock, 'Locked'], [C.crest, 'Tail fin becomes the crest'], [C.seat, 'Seat turns 90°'], [C.level, 'Pilot faces forward'], [C.eyes, 'Awake'], [C.end, 'Vyber 5']];
// One unbroken flight path: in from behind, over the top, and straight down into the head. The nose follows the path.
const X0 = SEAT.p.z, path = new THREE.CatmullRomCurve3([v3(4.6, .6, -11), v3(3.4, 4.6, -7.5), v3(1.1, 8.8, -3.6), v3(.1, 9.9, -1.3), v3(0, 9.0, X0 - .1), v3(0, 7.4, X0), v3(0, 4.5, X0), v3(0, SEAT.p.y, X0)], false, 'centripetal'); path.arcLengthDivisions = 600; const LEN = path.getLength();
// distance still to go at each moment: hangs for a beat at the top, then falls faster and faster
const KEY = [[0, LEN], [.8, 13.2], [C.over, 9.9], [1.65, 8.3], [2.2, 5.9], [C.near, 2.7], [C.lock, 0]];
function togo(t) { if (t >= C.lock) return 0; const n = KEY.length, m = i => (KEY[i + 1][1] - KEY[i][1]) / (KEY[i + 1][0] - KEY[i][0]), sl = i => i === 0 ? m(0) : i === n - 1 ? m(n - 2) : 2 * m(i - 1) * m(i) / (m(i - 1) + m(i)); let i = 0; while (t > KEY[i + 1][0]) i++; const h = KEY[i + 1][0] - KEY[i][0], q = (t - KEY[i][0]) / h, a = q * q; return KEY[i][1] * (2 * a * q - 3 * a + 1) + sl(i) * h * (a * q - 2 * a + q) + KEY[i + 1][1] * (3 * a - 2 * a * q) + sl(i + 1) * h * (a * q - a); }
let burn = 1, beamA = 0;
function pose(t) {
  const j = jet.root, u = clamp(1 - togo(t) / LEN), g = path.getTangentAt(Math.min(u, .9999)); j.position.copy(path.getPointAt(u));
  const straight = seg(t, C.over + .2, C.over + .6); j.rotation.order = 'YXZ'; j.rotation.set(lerp(Math.atan2(-g.y, Math.max(0, Math.hypot(g.x, g.z))), SEAT.rx, straight), Math.atan2(g.x, Math.max(.05, g.z)) * (1 - straight), Math.PI * 2 * seg(t, .15, 1.15) + (t < C.lock ? Math.sin(t * 40) * .012 * straight : 0));
  jet.crest(seg(t, C.crest, C.clack, ease.in2)); jet.engines(seg(t, C.crest, C.clack)); jet.seat(seg(t, C.seat, C.level, ease.io));
  burn = t < C.lock ? lerp(1.0, 1.6, seg(t, C.over, 1.8)) : Math.max(0, 1 - (t - C.lock) * 5) * .8; jet.burn(clamp(burn * 1.4));
  beamA = seg(t, .5, .8) * (1 - seg(t, C.near, C.lock)); head.lamps(t < C.lock ? .35 + .65 * beamA * (.6 + .4 * Math.sin(t * 16)) : 0);
  const on = t - C.eyes; head.eyes(on < 0 ? 0 : on < .09 ? .8 : on < .17 ? .1 : on < .55 ? lerp(1.9, 1.05, (on - .17) / .38) : 1.05);
  // asleep the head hangs a little; it rises once the pilot faces forward. Small dips when things hit.
  const hit = (c, k) => t > c ? Math.exp(-(t - c) * 9) * Math.sin((t - c) * 30) * k : 0;
  neck.rotation.x = lerp(.14, -.05, seg(t, C.eyes + .25, C.eyes + .95, ease.back)) + hit(C.lock, .13) + hit(C.clack, .012); neck.position.y = -Math.abs(hit(C.lock, .16));
}

// ---------- cameras (head units) ----------
// last entry of a shot: speed lines [strength, mode, direction], or a function that places the camera itself
const SH = [
  [0, 1.42, [-1.5, -.5, 5.6], [-1.3, -.7, 5.8], [.9, 2.0, -3], [0, 4.0, 0], 58, 62, [.1, 0]],
  [1.42, 2.28, null, null, null, null, 50, 58, [.4, 0], (t, k) => { const p = jet.root.position; return [v3(lerp(.7, .25, k), p.y + lerp(3.3, 2.7, k), p.z + lerp(1.9, 1.25, k)), v3(0, 1, lerp(.2, .35, k)), v3(0, 0, -1)]; }],
  [2.28, 2.74, [.95, .95, 2.7], [.8, .95, 2.5], [0, 4.4, .5], [0, 3.3, .5], 66, 62, [.4, 0]],
  [2.74, 3.55, [2.0, 2.2, 4.1], [1.75, 2.0, 3.7], [0, 2.05, .3], [0, 1.6, .3], 46, 41, [.25, 1, 1.57]],
  [3.55, 4.5, [-.9, 1.7, 3.9], [-.6, 1.4, 3.6], [0, 1.2, .3], [0, 1.15, .3], 38, 38],
  [4.5, 6.55, [.62, 1.4, 2.05], [.2, 1.1, 1.9], [0, 1.04, .62], [0, 1.03, .62], 30, 26],
  [6.55, 7.6, [.2, .3, 3.3], [.12, .25, 2.95], [0, .62, .4], [0, .8, .4], 36, 36],
  [7.6, 8.7, [-2.1, -.4, 4.8], [-1.7, -.7, 5.9], [0, .85, 0], [0, .5, 0], 42, 44],
  [8.7, 99, [-5.2, -9.6, 15.5], [-4.4, -9.9, 17.5], [0, -4.4, 0], [0, -4.8, 0], 50, 50],
];
let view = 'movie', yaw = .6, pit = .35, dist = 5.2; const VW = { side: [PI2(1), .02, 5.0], top: [0, 1.45, 5.2], front: [0, .02, 5.0], q: [.6, .35, 5.2] }; function PI2(k) { return Math.PI / 2 * k; }
function camera(t) {
  const c = e.cam; let p, l, f, up = null, ln = null;
  if (view === 'movie') { const s = SH.find(s => t < s[1]), k = s[1] > 90 ? smooth((t - s[0]) / 2.4) : clamp((t - s[0]) / (s[1] - s[0])), m = (a, b) => v3(...a).lerp(v3(...b), k); if (s[9]) [p, l, up] = s[9](t, k); else { p = m(s[2], s[3]); l = m(s[4], s[5]); } f = lerp(s[6], s[7], k); if (s[8] && t < C.lock) ln = s[8]; }
  else { l = v3(0, 1.2, .1); p = v3(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)).multiplyScalar(dist).add(l); f = 38; }
  c.position.copy(p.multiplyScalar(S)); up ? c.up.copy(up) : c.up.set(0, 1, 0); sl.set(ln ? ln[0] : 0, ln?.[1] ?? 0, '#ffffff', ln?.[2] ?? 0); c.lookAt(l.multiplyScalar(S)); const F = f * (c.aspect < 1.4 ? 1.25 : 1); if (c.fov !== F) { c.fov = F; c.updateProjectionMatrix(); }
}

// ---------- effects ----------
let flames = [], beams = [];
const H = (...p) => neck.localToWorld(v3(...p));
function rig() { fx.clear(); flames = [-1, 1].map(x => fx.flame(jet.b.nac, { p: [.175 * x, .035, -.43], r: [Math.PI / 2, 0, 0], len: 1, w: .08 })); beams = [[-.2, .32], [.2, .32], [-.2, .62], [.2, .62]].map(at => { const b = fx.beam(v3(), v3(0, 1, 0), .09, { col: '#2f8cff', core: '#c8f0ff', zig: .2 }); b.at = at; return b; }); }
const flash = { a: 0, d: .3 }, snd = (n, v = 1, r = 1) => A.c?.state === 'running' && playing && A.sfx(n, v, r), boom = (c, a, d) => { e.post.flash.set(c); flash.a = a; flash.d = d; };
const steam = sz => { for (const [x, y, z] of [[-.4, 1.35, .45], [.4, 1.35, .45], [-.36, 1.1, .62], [.36, 1.1, .62], [-.3, 1.45, .1], [.3, 1.45, .1]]) fx.dust(H(x, y, z), 1, sz, '#f4fbff', .6, 2.6); };
const CUES = [
  [.02, () => snd('jet', .5, 1.1)], [.5, () => snd('charge', .4, 1.3)], [C.over, () => snd('swing', .7, .8)], [1.6, () => snd('launch', .8, 1.2)], [2.3, () => snd('whoosh', 1, .8)],
  [C.lock, () => { snd('dock', 1.4); snd('boom_s', .9); snd('clang', .9); e.addShake(1.6); boom('#fff6d0', .85, .22); steam(1.05); for (const x of [-1, 1]) { fx.sparks(H(.3 * x, 1.3, .5), 18, '#ffe08a', 20, .6, 1.1); fx.sparks(H(.68 * x, .98, .27), 12, '#ffe08a', 14, .5, .8); } fx.ring(H(0, 1.25, .5), 9, '#fff0b0', .4, { flat: false }); }],
  [C.crest, () => { snd('servo', .9, 1.5); snd('swing', .7, 1.3); }], [C.clack, () => { snd('clunk', 1.2); e.addShake(.35); fx.glint(H(0, 2.04, .05), 5, '#fff', .55); }],
  [C.seat, () => snd('servo', .8, .9)], [C.level, () => { snd('clunk', .6, 1.6); snd('ok', .5); }],
  [C.eyes, () => { snd('eyes', 1.1); boom('#fff2a0', .5, .3); for (const x of [-1, 1]) fx.glint(H(x * .3, .56, .75), 5.5, '#fff6b0', .7); }], [C.eyes + .3, () => snd('power', .8)], [C.end, () => { snd('boom_s', .7); e.addShake(.4); }],
];

// ---------- loop & controls ----------
let t = 0, playing = true, speed = 1, last = 0, loaded = false; const press = (b, on) => b.setAttribute('aria-pressed', on);
function seek(x) { t = clamp(x, 0, END); rig(); flash.a = 0; e.shake = 0; $('#scrub').value = t; }
function play(on) { playing = on; press($('#pause'), !on); }
function step(dt) {
  const d = playing ? dt * speed : 0, t0 = t; t = Math.min(END, t + d); pose(t); world.updateMatrixWorld(true);
  if (d) for (const [c, f] of CUES) if (t0 < c && t >= c) f();
  jet.sync(); const jy = t < 1.6 ? 9 : jet.root.position.y - .75;
  flames.forEach(f => { f.a = burn; f.len = .25 + burn * 1.0; }); beams.forEach(b => { const [x, z] = b.at; b.from.copy(H(x, SHAFT.floor + .03, z)); b.to.copy(H(x * .8, Math.max(jy, SHAFT.floor + .1), z)); b.a = beamA * .5; b.m.visible = beamA > .01; });
  flash.a = Math.max(0, flash.a - d / flash.d * .8); e.post.flashA = flash.a; fx.update(d); camera(t); e.render(d);
  $('#scrub').value = t; $('#lab').textContent = PH.filter(p => t >= p[0]).pop()[1];
}
function loop(n) { requestAnimationFrame(loop); const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; if (loaded && !window.MANUAL) step(dt); }
$('#play').onclick = () => { seek(0); play(true); }; $('#pause').onclick = () => { if (!playing && t >= END) seek(0); play(!playing); }; $('#slow').onclick = () => { speed = speed === 1 ? .25 : 1; press($('#slow'), speed !== 1); };
$('#scrub').oninput = ev => { play(false); seek(+ev.target.value); };
document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => setView(b.dataset.v)); function setView(v) { view = v; if (VW[v]) [yaw, pit, dist] = VW[v]; document.querySelectorAll('[data-v]').forEach(b => press(b, b.dataset.v === v)); }
$('#sky').onclick = () => setMood(mood === 'day' ? 'red' : 'day');
const cv = $('#gl'); let drag = null; cv.onpointerdown = ev => { drag = [ev.clientX, ev.clientY]; cv.setPointerCapture(ev.pointerId); if (view === 'movie') setView('q'); }; cv.onpointermove = ev => { if (!drag) return; yaw -= (ev.clientX - drag[0]) * .008; pit = clamp(pit + (ev.clientY - drag[1]) * .008, -1.2, 1.5); drag = [ev.clientX, ev.clientY]; }; cv.onpointerup = cv.onpointercancel = () => drag = null;
cv.addEventListener('wheel', ev => { ev.preventDefault(); if (view === 'movie') setView('q'); dist = clamp(dist * Math.exp(ev.deltaY * .001), 2.2, 14); }, { passive: false });
addEventListener('keydown', ev => { if (ev.target.tagName === 'BUTTON' && (ev.code === 'Space' || ev.code === 'Enter')) return; if (ev.code === 'Space') { ev.preventDefault(); $('#pause').click(); } if (ev.code === 'KeyR') $('#play').click(); });
addEventListener('pointerdown', () => A.resume()); addEventListener('keydown', () => A.resume());
const size = () => e.resize(innerWidth, innerHeight); addEventListener('resize', size); size();
(async () => {
  for (const [k, n] of [['day', 'day'], ['red', 'red']]) { sky[k] = skyDome(await loadTex(`vyber5-ep14/assets/img/sky_${n}.webp`), { rep: 3, vTop: 1.12, y: -230, rot: 3.1 }); e.scene.add(sky[k]); }
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), waterMat('#2f86b8', '#8fd0e8', .02)); sea.rotation.x = -Math.PI / 2; sea.position.y = -46; e.scene.add(sea); sky.day2 = sea;
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), waterMat('#4a2434', '#6b3040', .01)); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -46; e.scene.add(gnd); sky.red2 = gnd;
  A.init(); await Promise.all(['jet', 'charge', 'swing', 'ok', 'launch', 'servo', 'whoosh', 'dock', 'clang', 'clunk', 'eyes', 'power', 'boom_s'].map(async n => { try { A.buf[n] = await A.c.decodeAudioData(await (await fetch(`vyber5-ep14/assets/audio/sfx/${n}.ogg`)).arrayBuffer()); } catch (er) { console.warn('audio', n, er.message); } }));
  setMood('day'); seek(0); loaded = true; window.TEST = { seek, play, step, setView, setMood, view: (y, p, d) => { setView('q'); yaw = y; pit = p; dist = d; } }; window.SCENE = 'ready'; requestAnimationFrame(loop);
})();
