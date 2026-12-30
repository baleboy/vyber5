// Viewer for Gildora: compare with the drawing, try poses.
import { Engine, THREE, G, clamp, lerp, v3 } from './engine.js';
import { POSE } from './rig.js';
import { buildGildoraF, BPOSE } from './beast.js';
import { loadTex, skyDome, waterMat } from './world.js';
import { buildVyberE } from './vyber_body.js';

const $ = s => document.querySelector(s), e = new Engine($('#gl')), V = buildGildoraF(); e.scene.add(V.root); let hero = null, heroOn = false;
e.shadowSize = 15; e.shadowFocus.set(0, 4, 0); G.uLight.value.set(-.45, .7, .6).normalize(); G.uFogCol.value.set('#cfc4b0'); G.uFogNear.value = 120; G.uFogFar.value = 400; G.uLitTint.value.set('#ffffff'); G.uShadeTint.value.set('#ffffff');
let yaw = .75, pit = .1, dist = 50, ty = 6, turn = false; const press = (b, on) => b.setAttribute('aria-pressed', on);
const VIEWS = { Sheet: [.75, .1, 50, 6], Side: [Math.PI / 2, .03, 62, 5.6], Front: [.12, .05, 50, 6], Back: [Math.PI - .5, .2, 60, 5], Head: [.95, .02, 19, 7.6] }, POSES = { Stand: BPOSE.stand, Threat: BPOSE.threat, Roar: BPOSE.roar, 'Scythe up': BPOSE.scytheUp, 'Scythe hit': BPOSE.scytheHit, Grab: BPOSE.grab, Fire: BPOSE.fire, 'Tail whip': BPOSE.tailWhip, Hit: BPOSE.hit };
let tz = 0; const setView = n => { [yaw, pit, dist, ty] = VIEWS[n]; tz = n === 'Head' ? 7.8 : n === 'Side' ? -2.8 : 0; };
let pose = 'Threat'; const setPose = (n, d = .45) => { pose = n; d ? V.rig.to(POSES[n], d) : V.rig.set(POSES[n]); document.querySelectorAll('#poses button').forEach(b => press(b, b.textContent === n)); };
for (const [id, set, f] of [['#views', VIEWS, setView], ['#poses', POSES, setPose]]) for (const n in set) { const b = document.createElement('button'); b.textContent = n; b.style.marginRight = '6px'; b.onclick = () => f(n); $(id).append(b); }
$('#turn').onclick = () => { turn = !turn; press($('#turn'), turn); }; $('#true').onclick = () => { const on = V.phase === 1; V.phase2(on); press($('#true'), on); }; const showHero = on => { heroOn = on; if (on && !hero) { hero = buildVyberE(); hero.rig.set(POSE.guard); hero.root.position.set(-1.2, .1, 15.5); hero.root.rotation.y = Math.PI; e.scene.add(hero.root); e.fx.add(hero.jet.glass); } if (hero) hero.root.visible = hero.jet.glass.visible = on; press($('#hero'), on); if (on) { [yaw, pit, dist, ty] = [1.35, .05, 76, 6]; tz = 3; } else setView('Sheet'); }; $('#hero').onclick = () => showHero(!heroOn); $('#draw').onclick = () => { const r = $('#ref'); r.hidden = !r.hidden; press($('#draw'), !r.hidden); };
// one finger turns, two fingers zoom
const cv = $('#gl'), pts = new Map(); const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.onpointerdown = ev => { pts.set(ev.pointerId, [ev.clientX, ev.clientY]); cv.setPointerCapture(ev.pointerId); };
cv.onpointermove = ev => { const p = pts.get(ev.pointerId); if (!p) return; const g0 = pts.size === 2 ? gap() : 0; pts.set(ev.pointerId, [ev.clientX, ev.clientY]); if (pts.size === 2) { dist = clamp(dist * g0 / Math.max(20, gap()), 5, 90); return; } if (pts.size > 2) return; yaw -= (ev.clientX - p[0]) * .008; pit = clamp(pit + (ev.clientY - p[1]) * .006, -.3, 1.4); };
cv.onpointerup = cv.onpointercancel = ev => pts.delete(ev.pointerId); cv.addEventListener('wheel', ev => { ev.preventDefault(); dist = clamp(dist * Math.exp(ev.deltaY * .001), 5, 90); }, { passive: false });
const size = () => e.resize(innerWidth, innerHeight); addEventListener('resize', size); size();
function step(dt) {
  if (turn) yaw += dt * .5; V.rig.update(dt); if (heroOn) hero.rig.update(dt); G.uLight.value.set(Math.sin(yaw - .75) * .75, .72, Math.cos(yaw - .75) * .75).normalize(); const c = e.cam; c.position.set(Math.sin(yaw) * Math.cos(pit) * dist, Math.max(.3, ty + Math.sin(pit) * dist), tz + Math.cos(yaw) * Math.cos(pit) * dist); c.lookAt(0, ty, tz); const tall = innerWidth < innerHeight; if (!$('#ref').hidden) tall ? c.translateY(dist * .1) : c.translateX(-dist * .13);
  // narrow screens: widen the lens so the whole width still fits
  const fov = 2 * Math.atan(Math.tan(.2094) * Math.max(1, 1.3 * innerHeight / innerWidth)) * 180 / Math.PI; if (Math.abs(c.fov - fov) > .01) { c.fov = fov; c.updateProjectionMatrix(); }
  V.root.updateMatrixWorld(true); if (heroOn) { hero.root.updateMatrixWorld(true); hero.glassSync(); } e.render(dt);
}
let last = 0; function loop(n) { requestAnimationFrame(loop); const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; if (!window.MANUAL) step(dt); }
(async () => {
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), waterMat('#b9ae98', '#c4b9a4', .0)); paper.rotation.x = -Math.PI / 2; e.scene.add(paper); e.scene.background = new THREE.Color('#cfc4b0');
  const bk = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), waterMat('#cdc3ae', '#cdc3ae', .0)); e.scene.add(bk);
  setPose('Threat', 0); window.TEST = { V, step, setPose, setView, look: (...a) => { [yaw, pit, dist, ty] = a; }, cam: () => [yaw, pit, dist].map(x => +x.toFixed(2)), hero: showHero, z: v => { tz = v; }, ref: on => { $('#ref').hidden = !on; } }; window.SCENE = 'ready'; $('#msg').hidden = true; requestAnimationFrame(loop);
})();
