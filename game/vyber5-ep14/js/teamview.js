// Viewer for the team's machines: Nagisa's Swallow Vyber and Goro's Drill Vyber.
import { Engine, THREE, G, clamp, lerp, v3 } from './engine.js';
import { POSE } from './rig.js';
import { waterMat } from './world.js';
import { buildSwallow, buildDrill, buildStarBlade, DPOSE } from './vehicles.js';
import { buildGildoraF, BPOSE } from './beast.js';
import { buildVyberE } from './vyber_body.js';

const $ = s => document.querySelector(s), e = new Engine($('#gl')), S = buildSwallow(), D = buildDrill(), B = buildStarBlade(); e.scene.add(S.root, D.root, B.root); let cast = null, castOn = false, cur = '';
G.uLight.value.set(-.45, .7, .6).normalize(); G.uFogCol.value.set('#cfc4b0'); G.uFogNear.value = 140; G.uFogFar.value = 420; G.uLitTint.value.set('#ffffff'); G.uShadeTint.value.set('#ffffff');
let yaw = .75, pit = .4, dist = 22, ty = 4, tz = 0, turn = false, T = 0; const press = (b, on) => b.setAttribute('aria-pressed', on), tween = (x, y, dt, r = 7) => x + (y - x) * (1 - Math.exp(-dt * r));
const VIEWS = { Sheet: [.68, .5], Side: [Math.PI / 2, .02], Top: [Math.PI / 2, 1.4], Front: [0, .02], Back: [Math.PI - .55, .3] }, setView = n => { [yaw, pit] = VIEWS[n]; };
const st = { clamp: 0, cl: 0, bank: 0, bk: 0, fire: 0, jet: .7, jt: .7, spin: 0, sp: 0, roll: 0, rl: 0 };
const ACT = {
  Cruise: ['s', () => Object.assign(st, { clamp: 0, bank: 0, jet: .7 })], 'Bank hard': ['s', () => Object.assign(st, { bank: 1, jet: 1.6 })], 'Fire cannons': ['s', () => { st.fire = 1.6; }], 'Star Blade': ['s', () => Object.assign(st, { clamp: 1, bank: 0 })],
  Drive: ['d', () => { D.rig.to(DPOSE.drive, .4); st.roll = 5; st.spin = 0; }], 'Drill charge': ['d', () => { D.rig.to(DPOSE.drive, .25); st.roll = 12; st.spin = 16; }], 'Arms up': ['d', () => { D.rig.to(DPOSE.raise, .35, 'back'); st.roll = 0; st.spin = 0; }], Reach: ['d', () => { D.rig.to(DPOSE.reach, .3); st.roll = 0; }], Grip: ['d', () => { D.rig.to(DPOSE.grip, .16, 'back'); st.roll = 0; st.spin = 0; }],
};
let act = ''; const setAct = n => { act = n; ACT[n][1](); if (cur !== ACT[n][0]) show(ACT[n][0]); document.querySelectorAll('#poses button').forEach(b => press(b, b.textContent === n)); };
const show = w => { cur = w; const s = w === 's'; castOn = false; if (cast) cast.forEach(o => o.root.visible = false); if (cast) cast[0].jet.glass.visible = false; press($('#line'), false); S.root.visible = s; D.root.visible = !s; S.root.position.set(0, 4.2, 0); S.root.rotation.set(0, 0, 0); D.root.position.set(0, 0, 0); D.root.rotation.set(0, 0, 0); [dist, ty, tz] = s ? [21, 4, -.6] : [31, 2.2, .6]; e.shadowSize = 9; e.shadowFocus.set(0, 2, 0); $('#ref').src = 'vyber5-ep14/assets/img/ref_' + (s ? 'swallow' : 'drill') + '.webp'; document.querySelectorAll('#poses button').forEach(b => b.hidden = ACT[b.textContent][0] !== w); press($('#mS'), s); press($('#mD'), !s); };
const line = () => { castOn = !castOn; if (!castOn) { show(cur); setAct(cur === 's' ? 'Cruise' : 'Drive'); return; } if (!cast) { const H = buildVyberE(), M = buildGildoraF(); H.rig.set(POSE.guard); M.rig.set(BPOSE.threat); e.fx.add(H.jet.glass); cast = [H, M]; e.scene.add(H.root, M.root); } const [H, M] = cast; for (const o of [H, M, S, D]) o.root.visible = true; H.jet.glass.visible = true; H.root.position.set(-1, .1, -15); H.root.rotation.y = 0; M.root.position.set(1, 0, 17); M.root.rotation.y = Math.PI; D.root.position.set(7, 0, -5); S.root.position.set(-3, 13.5, -7); st.clamp = 0; [yaw, pit, dist, ty, tz] = [Math.PI / 2 - .18, .07, 106, 7, 9]; e.shadowSize = 26; e.shadowFocus.set(0, 3, 2); press($('#line'), true); };
for (const n in VIEWS) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => setView(n); $('#views').append(b); } for (const n in ACT) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => setAct(n); $('#poses').append(b); }
for (const [id, t, w, a] of [['mD', 'Goro’s drill', 'd', 'Drive'], ['mS', 'Nagisa’s swallow', 's', 'Cruise']]) { const b = document.createElement('button'); b.id = id; b.textContent = t; b.onclick = () => { show(w); setAct(a); setView('Sheet'); }; $('#tools').prepend(b); }
$('#turn').onclick = () => { turn = !turn; press($('#turn'), turn); }; $('#line').onclick = line; $('#draw').onclick = () => { const r = $('#ref'); r.hidden = !r.hidden; press($('#draw'), !r.hidden); };
// one finger turns, two fingers zoom
const cv = $('#gl'), pts = new Map(); const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.onpointerdown = ev => { pts.set(ev.pointerId, [ev.clientX, ev.clientY]); cv.setPointerCapture(ev.pointerId); };
cv.onpointermove = ev => { const p = pts.get(ev.pointerId); if (!p) return; const g0 = pts.size === 2 ? gap() : 0; pts.set(ev.pointerId, [ev.clientX, ev.clientY]); if (pts.size === 2) { dist = clamp(dist * g0 / Math.max(20, gap()), 5, 120); return; } if (pts.size > 2) return; yaw -= (ev.clientX - p[0]) * .008; pit = clamp(pit + (ev.clientY - p[1]) * .006, -.3, 1.5); };
cv.onpointerup = cv.onpointercancel = ev => pts.delete(ev.pointerId); cv.addEventListener('wheel', ev => { ev.preventDefault(); dist = clamp(dist * Math.exp(ev.deltaY * .001), 5, 120); }, { passive: false });
const size = () => e.resize(innerWidth, innerHeight); addEventListener('resize', size); size();
function step(dt) {
  T += dt; if (turn) yaw += dt * .5; st.cl = tween(st.cl, st.clamp, dt); st.bk = tween(st.bk, st.bank, dt, 4); st.jt = tween(st.jt, st.jet, dt); st.sp = tween(st.sp, st.spin, dt, 3); st.rl = tween(st.rl, st.roll, dt, 3); st.fire = Math.max(0, st.fire - dt);
  S.clamps(st.cl); S.jets(st.jt); S.recoil(st.fire > 0 ? (st.fire * 7) % 1 : 0); S.root.rotation.z = -st.bk * .8 + Math.sin(T * .9) * .03; if (!castOn) S.root.position.y = 4.2 + Math.sin(T * 1.3) * .1;
  B.root.visible = S.root.visible && st.cl > .5; if (B.root.visible) { S.root.updateMatrixWorld(true); B.root.position.copy(S.root.localToWorld(v3(0, -1.0, -4.0))); B.root.quaternion.copy(S.root.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0))); }
  D.spin = st.sp; D.speed = st.rl; D.tick(dt); D.b.body.position.y = st.rl > .5 ? Math.abs(Math.sin(T * 13)) * .035 : 0; if (castOn) cast.forEach(o => o.rig.update(dt)); G.uLight.value.set(Math.sin(yaw - .75) * .75, .72, Math.cos(yaw - .75) * .75).normalize(); const c = e.cam; c.position.set(Math.sin(yaw) * Math.cos(pit) * dist, Math.max(.3, ty + Math.sin(pit) * dist), tz + Math.cos(yaw) * Math.cos(pit) * dist); c.up.set(0, 1, 0); c.lookAt(0, ty, tz); const tall = innerWidth < innerHeight; if (!$('#ref').hidden) tall ? c.translateY(dist * .1) : c.translateX(-dist * .13);
  // narrow screens: widen the lens so the whole width still fits
  const fov = 2 * Math.atan(Math.tan(.2094) * Math.max(1, 1.3 * innerHeight / innerWidth)) * 180 / Math.PI; if (Math.abs(c.fov - fov) > .01) { c.fov = fov; c.updateProjectionMatrix(); }
  if (castOn) { cast[0].root.updateMatrixWorld(true); cast[0].glassSync(); } e.render(dt);
}
let last = 0; function loop(n) { requestAnimationFrame(loop); const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; if (!window.MANUAL) step(dt); }
(async () => {
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), waterMat('#b9ae98', '#c4b9a4', .0)); paper.rotation.x = -Math.PI / 2; e.scene.add(paper); e.scene.background = new THREE.Color('#cfc4b0');
  const bk = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), waterMat('#cdc3ae', '#cdc3ae', .0)); e.scene.add(bk);
  show('s'); setAct('Cruise'); setView('Sheet'); window.TEST = { S, D, B, step, setView, setAct, line, look: (...a) => { [yaw, pit, dist, ty] = a; }, cam: () => [yaw, pit, dist].map(x => +x.toFixed(2)) }; window.SCENE = 'ready'; $('#msg').hidden = true; requestAnimationFrame(loop);
})();
