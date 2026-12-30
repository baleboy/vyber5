// Viewer for the full robot: compare with the drawing, try poses.
import { Engine, THREE, G, clamp, lerp, v3 } from './engine.js';
import { POSE } from './rig.js';
import { loadTex, skyDome, waterMat } from './world.js';
import { buildVyberE, POSE_E } from './vyber_body.js';

const $ = s => document.querySelector(s), e = new Engine($('#gl')), V = buildVyberE(); e.scene.add(V.root); e.fx.add(V.jet.glass);
e.shadowSize = 9; e.shadowFocus.set(0, 5, 0); G.uLight.value.set(-.45, .7, .6).normalize(); G.uFogCol.value.set('#cfc4b0'); G.uFogNear.value = 60; G.uFogFar.value = 400; G.uLitTint.value.set('#ffffff'); G.uShadeTint.value.set('#ffffff');
let yaw = -.12, pit = .02, dist = 31, ty = 4.5, turn = false, wing = 0, wingT = 0; const press = (b, on) => b.setAttribute('aria-pressed', on);
const VIEWS = { Front: [-.12, .02, 31, 4.5], Back: [Math.PI - .1, .02, 31, 4.5], Side: [Math.PI / 2, .02, 31, 4.5], Hero: [.55, -.16, 26, 4.8], Head: [-.32, .0, 5.6, 9.0] }, POSES = { Drawing: POSE_E.sheet, Guard: POSE.guard, Akimbo: POSE.akimbo, Victory: POSE.roar, Punch: POSE.knuckleFire, Kneel: POSE_E.kneel, Flying: POSE.fly };
const setView = n => { [yaw, pit, dist, ty] = VIEWS[n]; };
// keep the lower foot on the ground, whatever the pose
const box = v3(); function ground(name) { V.root.position.y = 0; V.root.updateMatrixWorld(true); let m = 9; for (const S of ['L', 'R']) { m = Math.min(m, V.b['kn' + S].localToWorld(box.set(0, -.2, .72)).y); for (const z of [-.9, 1.6]) m = Math.min(m, V.b['an' + S].localToWorld(box.set(0, -.92, z)).y); } V.root.position.y = -m; }
let pose = 'Drawing'; const setPose = (n, d = .45) => { pose = n; d ? V.rig.to(POSES[n], d) : V.rig.set(POSES[n]); document.querySelectorAll('#poses button').forEach(b => press(b, b.textContent === n)); };
for (const [id, set, f] of [['#views', VIEWS, setView], ['#poses', POSES, setPose]]) for (const n in set) { const b = document.createElement('button'); b.textContent = n; b.style.marginRight = '6px'; b.onclick = () => f(n); $(id).append(b); }
$('#turn').onclick = () => { turn = !turn; press($('#turn'), turn); }; $('#wing').onclick = () => { wingT = 1 - wingT; press($('#wing'), !!wingT); }; let docked = true; press($('#jet'), true); $('#jet').onclick = () => { docked = !docked; V.dock(docked); V.eyes(docked ? 1.05 : 0); press($('#jet'), docked); }; $('#draw').onclick = () => { const r = $('#ref'); r.hidden = !r.hidden; press($('#draw'), !r.hidden); };
const cv = $('#gl'); let drag = null; cv.onpointerdown = ev => { drag = [ev.clientX, ev.clientY]; cv.setPointerCapture(ev.pointerId); }; cv.onpointermove = ev => { if (!drag) return; yaw -= (ev.clientX - drag[0]) * .008; pit = clamp(pit + (ev.clientY - drag[1]) * .006, -.3, 1.4); drag = [ev.clientX, ev.clientY]; }; cv.onpointerup = cv.onpointercancel = () => drag = null; cv.addEventListener('wheel', ev => { ev.preventDefault(); dist = clamp(dist * Math.exp(ev.deltaY * .001), 3, 60); }, { passive: false });
const size = () => e.resize(innerWidth, innerHeight); addEventListener('resize', size); size();
function step(dt) {
  if (turn) yaw += dt * .5; wing += (wingT - wing) * Math.min(1, dt * 5); V.wings(wing); V.rig.update(dt); if (pose !== 'Flying') ground(); else V.root.position.y = lerp(V.root.position.y, 1, .1);
  G.uLight.value.set(Math.sin(yaw - .75) * .75, .72, Math.cos(yaw - .75) * .75).normalize(); const c = e.cam; c.position.set(Math.sin(yaw) * Math.cos(pit) * dist, Math.max(.3, ty + Math.sin(pit) * dist), Math.cos(yaw) * Math.cos(pit) * dist); c.lookAt(0, ty, 0); if (!$('#ref').hidden) c.translateX(-dist * .13); if (c.fov !== 24) { c.fov = 24; c.updateProjectionMatrix(); }
  V.root.updateMatrixWorld(true); V.glassSync(); e.render(dt);
}
let last = 0; function loop(n) { requestAnimationFrame(loop); const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; if (!window.MANUAL) step(dt); }
(async () => {
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), waterMat('#b9ae98', '#c4b9a4', .0)); paper.rotation.x = -Math.PI / 2; e.scene.add(paper); e.scene.background = new THREE.Color('#cfc4b0');
  const bk = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), waterMat('#cdc3ae', '#cdc3ae', .0)); e.scene.add(bk);
  setPose('Drawing', 0); V.rig.idle = .6; window.TEST = { V, step, setPose, setView, look: (...a) => { [yaw, pit, dist, ty] = a; }, wing: a => { wing = wingT = a; }, ref: on => { $('#ref').hidden = !on; } }; window.SCENE = 'ready'; requestAnimationFrame(loop);
})();
