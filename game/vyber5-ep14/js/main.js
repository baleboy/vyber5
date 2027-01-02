// VYBER 5 — episode 14. Flow, moods, title cards, main loop.
import { Engine, THREE, G, v3, clamp, lerp, ease } from './engine.js';
import { Clock, Input, Director, AUTO, SPEED, rnd } from './core.js';
import { FX, Backdrop, SpeedLines } from './fx.js';
import { UI, loadImages, IMG } from './ui.js';
import { A } from './audio.js';
import * as W from './world.js';
import { makeVyber, makeHawk, makeBeast, makeSwallow, makeDrill, makeRiki, glassTick, burners, VP, EP, DPOSE } from './cast.js';
import { loadDrawn, loadNagisa } from './drawn.js';
import { loadSlide } from './slide.js';
import * as L from './launch.js';
import { scramble } from './scramble.js';
import { ignition } from './ignite.js';
import { battle, epilogue } from './battle.js';

const qs = new URLSearchParams(location.search), $ = s => document.querySelector(s);
const e = new Engine($('#gl')), k = new Clock(), real = new Clock(), input = new Input(), cam = new Director(e, k), ui = new UI($('#ui'), $('#ink'), k, input);
const X = window.X = { e, k, real, cam, ui, in: input, sync: 0, actors: new Set(), skipping: false, canSkip: false, root: new THREE.Group(), kills: 0 };
e.scene.add(X.root); X.fx = new FX(e); X.bd = new Backdrop(e); X.sl = new SpeedLines(e); X.smokeG = new THREE.Group(); X.smokeG.visible = false; e.fx.add(X.smokeG);

// ---------- staging helpers ----------
const domes = {}, tex = {};
X.dome = (n, o = {}) => domes[n + JSON.stringify(o)] ??= W.skyDome(tex[n], o);
X.use = (...gs) => { X.fx.clear(); X.bdHide?.(); X.root.clear(); X.actors.clear(); X.smokeG.visible = false; gs.forEach(g => { g.visible = true; X.root.add(g); }); };
X.actor = a => { X.actors.add(a); if (!a.root.parent) X.root.add(a.root); return a; };
X.smokes = on => { if (!X.smokeG.children.length) for (const [x, z, h, w] of [[-34, -44, 50, 9], [28, -58, 54, 10], [62, -96, 70, 15], [-70, -90, 74, 16], [-12, -110, 80, 17], [90, -30, 60, 12], [-95, 10, 60, 13], [40, 60, 52, 10]]) { const m = X.fx.smokeColumn(v3(x, 0, z), h, w); X.smokeG.add(m); } X.smokeG.visible = on; };
// backdrop: hide the set, keep the actors
{ const show = X.bd.show.bind(X.bd), hide = X.bd.hide.bind(X.bd); let hid = [], sm = false; const isActor = o => { for (const a of X.actors) if (a.root === o) return true; return false; };
  X.bdHide = () => { hid.forEach(m => m.visible = true); hid = []; if (X.bd.m.visible && sm) X.smokeG.visible = true; hide(); };
  X.bd.show = (...a) => { if (X.bd.m.visible) X.bdHide(); sm = X.smokeG.visible; X.smokeG.visible = false; const walk = o => { if (isActor(o)) return; if (o.isMesh && o.visible) { o.visible = false; hid.push(o); } [...o.children].forEach(walk); }; walk(X.root); show(...a); }; X.bd.hide = X.bdHide; X.back = X.bd.show; X.unback = X.bdHide; }
X.flash = (c, a = 1, d = .3) => { e.post.flash.set(c); e.post.flashA = a; const id = X.fid = (X.fid ?? 0) + 1; return real.tween(d, q => { if (id === X.fid) e.post.flashA = a * (1 - q); }, 'out2'); };
X.fade = (to, d = .3, c = '#000') => { e.post.fadeCol.set(c); const f = e.post.fade; return k.tween(d, q => { e.post.fade = lerp(f, to, q); }, 'lin'); };
X.impact = (d = .14) => { e.post.impact = 1; e.post.invert = 0; k.wait(d * .6).then(() => { e.post.invert = 1; return k.wait(d * .4); }).then(() => { e.post.impact = 0; e.post.invert = 0; }); };
// the harbour tower: 0 whole, 1 broken and leaning over the roofs
X.towerFall = q => { const t = X.city?.tower; if (!t) return; t.userData.y ??= t.position.y; t.rotation.set(0, 0, q * .5); t.position.y = t.userData.y - q * 5; };
X.music = (n, o) => A.music(n, o);
// keep only the part of an actor on one side of a plane (or of two): n = normal, p = a point on it, s = 1 keeps what lies below n
X.slice = (a, n, p, s, n2, p2, s2) => a.kit.mats.forEach(m => { const on = (u, n, p, s) => { if (!n) u.set(0, 0, 0, -9999); else { const q = n.clone().multiplyScalar(s); u.set(q.x, q.y, q.z, q.dot(p)); } }; on(m.uniforms.uClip.value, n, p, s); on(m.uniforms.uClip2.value, n2, p2, s2); const side = n ? THREE.DoubleSide : THREE.FrontSide; if (m.side !== side) { m.side = side; m.needsUpdate = true; } });
X.cine = async f => { X.canSkip = true; ui.skipE.classList.add('on'); try { await f(); } finally { X.skipHit(); X.canSkip = false; ui.skipE.classList.remove('on'); } };
X.skipHit = () => { X.skipping = ui.skipping = A.skip = false; };
{ const sfx = A.sfx.bind(A), say = A.say.bind(A); A.sfx = (...a) => A.skip ? null : sfx(...a); A.say = n => A.skip || n == null ? 0 : say(n); }

const MOODS = {
  day: { l: [.5, .75, .55], pl: '#fff8e8', ps: '#7484b4', fog: '#a8cfe8', n: 60, f: 520, lt: '#ffffff', st: '#ffffff', sh: 1 },
  valley: { l: [.45, .8, -.42], pl: '#fff8e8', ps: '#7e90bc', fog: '#a8d2ea', n: 60, f: 420, lt: '#ffffff', st: '#ffffff', sh: 0 },
  red: { l: [-.5, .62, .6], pl: '#ffb98a', ps: '#5a3a68', fog: '#c0503c', n: 50, f: 420, lt: '#fff0dc', st: '#e0b0cc', sh: 1 },
  sun: { l: [-.55, .35, .5], pl: '#ffc890', ps: '#70406a', fog: '#e08848', n: 200, f: 1200, lt: '#fff0d8', st: '#e8a8b8', sh: 1 },
  dusk: { l: [-.7, .42, .55], pl: '#ffcf98', ps: '#70507e', fog: '#e8a060', n: 60, f: 480, lt: '#fff0d8', st: '#dca8c0', sh: 1 },
  silo: { l: [-.1, .92, -.3], pl: '#f0f4ff', ps: '#7078b0', fog: '#3a4690', n: 70, f: 430, lt: '#ffffff', st: '#dcdfff', sh: 0 },
  base: { l: [.2, .9, -.35], pl: '#e8ecff', ps: '#6a70a8', fog: '#1c1e52', n: 26, f: 120, lt: '#ffffff', st: '#d8dcff', sh: 0 },
  // the way out: shaft, lake bed, cave, and the bright mist behind the waterfall
  shaft: { l: [.25, .8, -.5], pl: '#ffe9cc', ps: '#6a6ea8', fog: '#15163e', n: 70, f: 520, lt: '#fff4e4', st: '#d4d8ff', sh: 0 },
  deep: { l: [.15, .95, -.2], pl: '#dff6ff', ps: '#5a86b8', fog: '#1f6f9e', n: 60, f: 520, lt: '#eafaff', st: '#b4d4f4', sh: 0 },
  cave: { l: [.2, .85, -.45], pl: '#e2f6ff', ps: '#5078a8', fog: '#7fd0e6', n: 40, f: 440, lt: '#f0fbff', st: '#b4d0f0', sh: 0 },
  mist: { l: [.1, .5, .85], pl: '#f4fdff', ps: '#8a98cc', fog: '#dff6ff', n: 20, f: 300, lt: '#ffffff', st: '#dce8ff', sh: 0 },
  hangar: { l: [.32, .85, .32], pl: '#f0f2ff', ps: '#7880b4', fog: '#5a6aa0', n: 34, f: 170, lt: '#ffffff', st: '#e4e6ff', sh: 1 },
};
X.mood = n => { const m = MOODS[n]; G.uLight.value.set(...m.l).normalize(); G.uPaintLit.value.set(m.pl); G.uPaintShade.value.set(m.ps); G.uFogCol.value.set(m.fog); G.uFogNear.value = m.n; G.uFogFar.value = m.f; G.uLitTint.value.set(m.lt); G.uShadeTint.value.set(m.st); G.uShadowOn.value = m.sh; };

// slide from one mood to another within a shot
{ const c0 = new THREE.Color(), c1 = new THREE.Color(), a = v3(), b = v3(); X.moodMix = (m, n, q) => { const A0 = MOODS[m], B0 = MOODS[n], C = (u, k) => u.value.copy(c0.set(A0[k])).lerp(c1.set(B0[k]), q); G.uLight.value.copy(a.set(...A0.l).normalize().lerp(b.set(...B0.l).normalize(), q)).normalize(); C(G.uPaintLit, 'pl'); C(G.uPaintShade, 'ps'); C(G.uFogCol, 'fog'); C(G.uLitTint, 'lt'); C(G.uShadeTint, 'st'); G.uFogNear.value = lerp(A0.n, B0.n, q); G.uFogFar.value = lerp(A0.f, B0.f, q); }; }

// ---------- lettering cards ----------
function word(g, t, x, y, size, step, o) { [...t].forEach((c, i) => ui.letter(g, c, x + i * size * step, y, size, o)); }
function logo(g, W2, H2, u, t, cx = .5, cy = .3, sc = 1) {
  const q = ease.out(clamp(t / .5)); g.save(); g.translate(W2 * cx, H2 * cy); g.scale(sc, sc); g.rotate(-.05); g.transform(1, 0, -.13, 1, 0, 0); const s = u * 20 * lerp(2.2, 1, q); g.globalAlpha = q;
  const ch = ['バ', 'イ', 'バ', 'ー'], st = s * .88; ch.forEach((c, i) => ui.letter(g, c, (i - 2.05) * st, (i % 2) * u * .8, s * (1 - .02 * i), { fill: ['#ff5a3a', '#c80f1c'], ex: '#ffc61a', rim: '#fff6da', ink: '#12081c', depth: .16 }));
  ui.letter(g, '5', 2.12 * st, -u * .8, s * 1.5, { fill: ['#fff3a0', '#ffb012'], ex: '#c80f1c', rim: '#ffffff', ink: '#12081c', depth: .16 });
  const q2 = ease.out(clamp((t - .45) / .3)); if (q2 > 0) { g.globalAlpha = q2; g.font = `800 ${u * 7.2}px Barlow`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const s2 = 'V Y B E R   F I V E'; g.lineWidth = u * 2.4; g.strokeStyle = '#12081c'; g.strokeText(s2, -u * 3, u * 16.6); g.fillStyle = '#fff6da'; g.fillText(s2, -u * 3, u * 16.6); } g.restore();
}
async function title() {
  X.mood('dusk'); const c = X.city ??= W.buildCity(); X.towerFall(0); X.use(c.g, X.dome('end', { vTop: .5, y: -10, rot: -.15 })); const V = X.vyber ??= makeVyber(X); V.reset(); X.actor(V); X.root.add(V.root); V.root.visible = true; V.root.rotation.set(0, -.28, 0); V.root.position.set(0, 0, 0); V.wings(.6); V.rig.set(VP.akimbo); e.shadowSize = 16; e.shadowFocus.set(0, 5, 0); e.post.fade = 1; X.fade(0, .8);  cam.track(q => { const t = real.t * .12; q.p.set(1.2 + Math.sin(t) * 1.2, 1.2 + Math.sin(t * .7) * .2, 13.2); q.l.set(-4.2, 6.8, 0); q.fov = 52; });
  const cv = ui.layer((g, t, W2, H2, u) => logo(g, W2, H2, u, t, .3, .36, .78)); const d = document.createElement('div'); d.className = 'title'; d.innerHTML = `<div class="ps">${input.touch ? 'TAP TO START' : 'PRESS SPACE'}</div><div class="ct">${input.touch ? 'Drag on the left to steer · tap on the right to act · tap SKIP to skip a scene' : 'ARROWS / WASD move · SPACE action · TAB skip scene · V 4:3 TV frame · F fullscreen · M mute'}<br>Voices — VOICEVOX: 青山龍星 / ちび式じい / 麒ヶ島宗麟 / 剣崎雌雄 / 中部つるぎ / 白上虎太郎 / 玄野武宏</div>`; ui.root.append(d);
  A.music('theme', { vol: .9 }); const t0 = real.t; await k.until(() => input.hit('ok') || input.hit('skip') || (AUTO && real.t - t0 > 3)); input.hits.clear(); A.resume(); A.sfx('ok'); A.say('t1'); A.music('theme', { vol: .9 }); X.flash('#fff', .8, .4); V.rig.to(VP.roar, .2, 'back'); e.addShake(.5); await k.wait(1.0); await X.fade(1, .35); d.remove(); cv.off(); V.root.visible = false;
}
async function episodeCard() {
  X.mood('red'); X.towerFall(1); X.use(X.city.g, X.dome('red', { vTop: .5, y: -10 })); X.smokes(true); const g0 = X.enemy ??= makeBeast(); g0.white(); X.actor(g0); X.root.add(g0.root); g0.root.visible = true; g0.root.rotation.set(0, -.5, 0); g0.rig.set(EP.guard); g0.phase2(0); e.post.postcard = 1; e.post.fade = 0; X.flash('#fff', .8, .3); A.music(null, { fade: .1 }); A.music('titlecard', { loop: false, fade: .01 }); g0.root.position.set(9.5, 0, -9); cam.cut([-1, 2, 18.5], [2.2, 6.6, 0], 48); cam.move([-1.4, 2, 17], [2.6, 6.8, 0], 6, 'lin'); await X.cine(async () => {
    k.wait(1.7).then(() => A.say('n2')); const l = ui.layer((g, t, W2, H2, u) => { const q = clamp(t / .25); g.globalAlpha = q; g.fillStyle = 'rgba(30,6,20,.0)'; const o = { fill: ['#fff6da', '#fff0c0'], ex: '#a01018', rim: '#e2231a', ink: '#12060c', depth: .09 }; g.save(); g.translate(W2 * .055, H2 * .15); word(g, '第14話', u * 5, 0, u * 7.5, .92, { ...o, rim: '#12060c' }); g.restore(); const a = '炎の都市!!', b = '必殺スターブレード'; const rv = (s, x, y, sz, st, t0) => [...s].forEach((c, i) => { const p = clamp((t - t0 - i * .06) / .14); if (p > 0) { g.globalAlpha = p; ui.letter(g, c, x + i * sz * st, y, sz * lerp(1.8, 1, ease.in2(p)), o); } }); rv(a, W2 * .085, H2 * .42, u * 17, .95, .5); rv(b, W2 * .08, H2 * .67, u * 12.5, .93, 1.5); g.globalAlpha = clamp((t - 2.4) / .3); g.font = `800 ${u * 5}px Barlow`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = u * 1.8; g.strokeStyle = '#12060c'; const s = 'EPISODE 14 — CITY IN FLAMES! UNLEASH THE STAR BLADE!'; g.strokeText(s, W2 * .055, H2 * .865); g.fillStyle = '#ffd23a'; g.fillText(s, W2 * .055, H2 * .865); }); await k.wait(6.2); await X.fade(1, .25); l.off(); }); e.post.postcard = 0; g0.root.visible = false;
}
async function results() {
  const S = clamp(X.sync), b = X.st ?? { guard: 0, guards: 0, shout: 0, shouts: 0, weak: 0, dmg: 0, falls: 0 }, pc = (a, n) => n ? a / n : .5;
  // the launch counts for a third, the duel for two
  const duel = clamp(.35 * pc(b.guard, b.guards) + .35 * pc(b.shout, b.shouts) + .3 * clamp(1 - b.dmg / 900) - .22 * b.falls), sc = S * .33 + duel * .67, r = sc >= .85 ? 'S' : sc >= .68 ? 'A' : sc >= .45 ? 'B' : 'C'; k.wait(.5).then(() => A.say('n4')); const l = ui.layer((g, t, W2, H2, u) => { g.fillStyle = `rgba(20,4,16,${.45 * clamp(t)})`; g.fillRect(0, 0, W2, H2); const o = { fill: ['#fff6da', '#ffe08a'], ex: '#a01018', rim: '#e2231a', ink: '#12060c', depth: .1 };['つ', 'づ', 'く'].forEach((c, i) => { const p = clamp((t - .3 - i * .22) / .18); if (p > 0) { g.globalAlpha = p; ui.letter(g, c, W2 * .64 + i * u * 23, H2 * .3, u * 22 * lerp(1.7, 1, ease.in2(p)), o); } }); g.globalAlpha = clamp((t - 1.2) / .3); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const T = (s, x, y, z, c = '#fff', f = 'Barlow', wt = 800) => { g.font = `${wt} ${u * z}px ${f}`; g.lineWidth = u * z * .34; g.strokeStyle = '#12060c'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }; T('TO BE CONTINUED', W2 * .66, H2 * .48, 5, '#ffd23a'); g.globalAlpha = clamp((t - 1.8) / .3); T('MISSION REPORT', W2 * .07, H2 * .2, 4.4, '#ffd23a'); T(`Launch sync   ${Math.round(S * 100)}%`, W2 * .07, H2 * .31, 5); T(`Saucers downed   ${X.kills}`, W2 * .07, H2 * .39, 5); T(`Weapon handling   ${Math.round(pc(b.shout, b.shouts) * 100)}%`, W2 * .07, H2 * .47, 5); T(`Defence   ${Math.round(pc(b.guard, b.guards) * 100)}%`, W2 * .07, H2 * .55, 5); T(b.falls ? `Got back up   ${b.falls}×` : `Damage taken   ${Math.round(b.dmg)}`, W2 * .07, H2 * .63, 5); T('RANK', W2 * .43, H2 * .2, 4.4, '#ffd23a'); ui.letter(g, r, W2 * .463, H2 * .37, u * 22, { fill: ['#fff3a0', '#ffb012'], ex: '#c80f1c' }); g.globalAlpha = clamp((t - 2.8) / .3); T('NEXT TIME:', W2 * .07, H2 * .72, 4, '#ffd23a'); T('“The Demon Beneath the Sea! Drill Vyber, Dive!”', W2 * .07, H2 * .795, 5.4); if (Math.floor(t * 1.6) % 2 && t > 4) T(input.touch ? 'TAP TO CONTINUE' : 'PRESS SPACE', W2 * .07, H2 * .9, 3.6, '#ffffff'); }); const t0 = k.t; if (AUTO) window.DONE = 1; await k.until(() => k.t - t0 > 3.5 && input.hit('ok')); A.sfx('ok'); await X.fade(1, .5); l.off(); e.post.postcard = 0; A.music(null);
}

// ---------- boot ----------
let tv = false; function layout() { const w = innerWidth, h = innerHeight, r = tv ? 4 / 3 : Math.min(2.1, Math.max(4 / 3, w / h)); let W2 = w, H2 = w / r; if (H2 > h) { H2 = h; W2 = h * r; } const s = $('#stage'); s.style.width = W2 + 'px'; s.style.height = H2 + 'px'; e.resize(W2, H2); ui.resize(W2, H2, Math.min(devicePixelRatio || 1, 2)); }
addEventListener('resize', layout); layout();

async function step(dt) {
  input.tick(); if (input.hit('tv')) { tv = !tv; layout(); } if (input.hit('full')) document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); if (input.hit('mute') && A.master) A.master.gain.value = A.master.gain.value ? 0 : .9;
  if (input.hit('skip') && X.canSkip) { X.skipping = ui.skipping = A.skip = true; A.hush(); }
  real.tick(dt); if (X.skipping) { for (let i = 0; i < 40 && X.skipping; i++) { k.tick(1 / 20); X.fx.update(1 / 20); await 0; await 0; await 0; } for (const a of X.actors) { a.tick ? a.tick(.1) : a.rig?.update(.1); } } else { k.tick(dt * k.scale); X.fx.update(dt); for (const a of X.actors) { a.tick ? a.tick(dt) : a.rig?.update(dt); } }
  for (let i = 0; i < 6; i++) await 0; // let the scene get all the way to its next shot before this frame is drawn
  ui.tick(dt); cam.update(dt, real.t); glassTick(e); e.render(dt);
}
let last = 0, busy = false, slow = 0; async function frame(t) { requestAnimationFrame(frame); if (busy || window.MANUAL) return; busy = true; const dt = Math.min(.05, (t - last) / 1000 || .016) * SPEED; const rdt = (t - last) / 1000; last = t; try { await step(dt); } catch (er) { console.error(er); } busy = false;
  // adaptive resolution keeps the action smooth on modest GPUs
  if (rdt < .2) { slow = lerp(slow, rdt, .03); if (slow > .024 && e.quality > .55 && real.t - (X.qT ?? 0) > 2.5) { e.quality *= .86; X.qT = real.t; slow = .016; layout(); } } }
window.STEP = step;

(async () => {
  const ld = document.createElement('div'); ld.className = 'load gauge'; ld.innerHTML = '<div style="margin-bottom:1em;letter-spacing:.2em">LOADING FILM...</div><div class="t"><i style="transform:scaleX(0)"></i></div>'; ui.root.append(ld); const pr = [0, 0, 0], up = () => ld.querySelector('i').style.transform = `scaleX(${(pr[0] + pr[1] + pr[2]) / 3})`;
  // a font that does not arrive must not keep the game from starting
  await Promise.allSettled([...['Dela', 'Dela Gothic One', 'Reggae', 'Zen'].map(f => document.fonts.load(`40px "${f}"`, 'バイ5薬')), document.fonts.load('800 40px Barlow'), document.fonts.load('700 40px Barlow'), document.fonts.load('600 40px BarlowR')]);
  const imgs = []; for (const s of ['cutA', 'cutB', 'cutC', 'cutN', 'cutG', 'pilot', 'riki', 'prof', 'nagisa', 'nagp', 'goro', 'villain', 'grit']) for (let i = 0; i < 3; i++) imgs.push(`${s}_${i}`); for (const s of ['Bnagisa', 'Bprof', 'Briki', 'Bvillain']) for (let i = 0; i < 3; i++) imgs.push(`${s}_${i}`); imgs.push('eyes_0', 'bg_command_0', 'bg_throne_0', 'trio_0');
  const T = ['day', 'red', 'end']; let n = 0; await Promise.all([loadDrawn(), loadNagisa(), loadSlide(), loadImages(imgs, p => { pr[0] = p; up(); }), A.load(p => { pr[1] = p; up(); }), ...T.map(async t => { try { tex[t] = await W.loadTex(`vyber5-ep14/assets/img/sky_${t}.webp`); } catch { console.warn('tex', t); } pr[2] = ++n / T.length; up(); })]); tex.end ??= tex.red;
  ld.remove(); e.post.fade = 1; last = performance.now(); requestAnimationFrame(frame); window.READY = 1; window.go = () => { };
  const ONLY = window.FINALE && !qs.get('scene'), from = ONLY ? 'battle' : qs.get('scene'), order = ['title', 'prologue', 'card', 'base', 'chute', 'ignition', 'flight', 'docking', 'battle', 'epilogue', 'results'];
  const run = { title, prologue: () => L.prologue(X), card: episodeCard, base: () => L.base(X), chute: () => scramble(X), ignition: () => ignition(X), flight: () => L.flight(X), docking: () => L.docking(X), battle: () => battle(X), epilogue: () => epilogue(X), results };
  if (from) { X.sync = +(qs.get('sync') || .6); X.at = ONLY ? 'finisher' : qs.get('at'); X.city ??= W.buildCity(); if (['chute', 'ignition', 'flight', 'docking'].includes(from)) A.music('launch'); }
  while (ONLY) { // finale.html
    const d = document.createElement('div'); d.className = 'title'; d.innerHTML = `<div class="ps">${input.touch ? 'TAP TO START' : 'PRESS SPACE'}</div><div class="ct">The end of episode 14, from the moment Vyber 5 gets up again<br>${input.touch ? 'Drag on the left to steer · hold and let go on the right to strike · tap SKIP for the next scene' : 'ARROWS steer · hold and let go of SPACE to strike · TAB next scene · M mute'}</div>`; ui.root.append(d); e.post.fade = 1; input.hits.clear(); await k.until(() => input.hit('ok') || AUTO); d.remove();
    for (const s of ['battle', 'epilogue']) { window.SCENE = s; X.sync = .6; X.at = 'finisher'; try { await run[s](); } catch (er) { console.error('scene ' + s, er.stack || er); } X.skipHit(); } await X.fade(1, .5); A.music(null, { fade: .5 }); X.fx.clear(); window.DONE = (window.DONE ?? 0) + 1;
  }
  let i = Math.max(0, order.indexOf(from)); while (true) { for (; i < order.length; i++) { X.sceneName = order[i]; window.SCENE = order[i]; X.canSkip = ['chute', 'ignition', 'flight'].includes(order[i]); ui.play = order[i] === 'flight'; try { await run[order[i]](); } catch (er) { console.error('scene ' + order[i], er.stack || er); } X.skipHit(); if (order[i] === 'title') { X.sync = 0; X.kills = 0; } } i = 0; }
})();
