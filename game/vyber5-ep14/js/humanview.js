// Viewer for Takeshi: compare with the design sheet, try poses.
import { Engine, THREE, G, clamp } from './engine.js';
import { loadHuman, buildRiki, HPOSE, HAND } from './human.js';
import { waterMat } from './world.js';
const $ = s => document.querySelector(s), e = new Engine($('#gl')); let H = {}, V = null, outfit = 'suit';
G.uFogCol.value.set('#cfc4b0'); G.uFogNear.value = 120; G.uFogFar.value = 400; G.uLitTint.value.set('#ffffff'); G.uShadeTint.value.set('#ffffff'); e.shadowSize = 7; e.shadowFocus.set(0, 4.5, 0);
let yaw = 0, pit = .02, dist = 30, ty = 5, tx = 0, turn = false, hel = false; const press = (b, on) => b.setAttribute('aria-pressed', on);
const VIEWS = { Sheet: [0, .02, 31, 5.2], Left: [Math.PI / 2, .03, 31, 5.2], Back: [Math.PI, .05, 31, 5.2], Face: [.45, .0, 6.4, 9.5] };
const setView = n => { [yaw, pit, dist, ty] = VIEWS[n]; }, setPose = (n, d = .5) => { d ? V.rig.to(HPOSE[n], d) : (V.rig.set(HPOSE[n]), V.settle(90)); document.querySelectorAll('#poses button').forEach(b => press(b, b.textContent === n)); };
const wear = o => { outfit = o; for (const k in H) H[k].root.visible = k === o; V = H[o]; press($('#true'), o === 'civ'); window.TEST && (TEST.V = V); };
for (const [id, set, f] of [['#views', VIEWS, setView], ['#poses', HPOSE, setPose]]) for (const n in set) { const b = document.createElement('button'); b.textContent = n; b.style.marginRight = '6px'; b.onclick = () => f(n); $(id).append(b); }
$('#turn').onclick = () => { turn = !turn; press($('#turn'), turn); }; $('#true').onclick = () => wear(outfit === 'civ' ? 'suit' : 'civ'); $('#hero').onclick = () => { hel = !hel; H.suit.helmet(hel); press($('#hero'), hel); }; $('#draw').onclick = () => { const r = $('#ref'); r.hidden = !r.hidden; press($('#draw'), !r.hidden); };
const cv = $('#gl'), pts = new Map(), gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.onpointerdown = ev => { pts.set(ev.pointerId, [ev.clientX, ev.clientY]); cv.setPointerCapture(ev.pointerId); };
cv.onpointermove = ev => { const p = pts.get(ev.pointerId); if (!p) return; const g0 = pts.size === 2 ? gap() : 0; pts.set(ev.pointerId, [ev.clientX, ev.clientY]); if (pts.size === 2) { dist = clamp(dist * g0 / Math.max(20, gap()), 4, 60); return; } if (pts.size > 2) return; yaw -= (ev.clientX - p[0]) * .008; pit = clamp(pit + (ev.clientY - p[1]) * .006, -.3, 1.4); };
cv.onpointerup = cv.onpointercancel = ev => pts.delete(ev.pointerId); cv.addEventListener('wheel', ev => { ev.preventDefault(); dist = clamp(dist * Math.exp(ev.deltaY * .001), 4, 60); }, { passive: false });
const size = () => e.resize(innerWidth, innerHeight); addEventListener('resize', size); size();
function step(dt) { if (turn) yaw += dt * .5; V.rig.update(dt); G.uLight.value.set(Math.sin(yaw + .75) * .7, .75, Math.cos(yaw + .75) * .7).normalize(); const c = e.cam; c.position.set(tx + Math.sin(yaw) * Math.cos(pit) * dist, Math.max(.2, ty + Math.sin(pit) * dist), Math.cos(yaw) * Math.cos(pit) * dist); c.lookAt(tx, ty, 0); const fov = 2 * Math.atan(Math.tan(.19) * Math.max(1, .75 * innerHeight / innerWidth)) * 180 / Math.PI; if (Math.abs(c.fov - fov) > .01) { c.fov = fov; c.updateProjectionMatrix(); } e.render(dt); }
let last = 0; function loop(n) { requestAnimationFrame(loop); const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; if (!window.MANUAL) step(dt); }
(async () => {
  await loadHuman(); H = { suit: buildRiki({ outfit: 'suit' }), civ: buildRiki({ outfit: 'civ' }) }; H.suit.wind.set(11, 4.6, -3.5); H.civ.wind.set(-11, 2.4, -2.5); H.suit.carry(true); for (const k in H) { e.scene.add(H[k].root); e.fx.add(H[k].visor); } wear('suit');
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), waterMat('#cbbfa8', '#bfb39c', .0)); paper.rotation.x = -Math.PI / 2; e.scene.add(paper); e.scene.background = new THREE.Color('#cfc4b0'); e.scene.add(new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), waterMat('#cdc3ae', '#cdc3ae', .0)));
  wear('civ'); setPose('sheetCiv', 0); wear('suit'); setPose('sheetSuit', 0); window.HANDS = HAND; window.TEST = { V, H, step, setPose, setView, wear, HPOSE, e, look: (...a) => { [yaw, pit, dist, ty, tx = 0] = a; }, hand: (s, y, p, d = 5) => { const v = V.b['f' + s + '10'].getWorldPosition(new THREE.Vector3()); G.uLight.value.set(Math.sin(y + .6), .8, Math.cos(y + .6)).normalize(); V.refresh(); e.cam.position.set(v.x + Math.sin(y) * Math.cos(p) * d, v.y + Math.sin(p) * d, v.z + Math.cos(y) * Math.cos(p) * d); e.cam.lookAt(v); e.render(.01); }, ref: on => { $('#ref').hidden = !on; } }; window.SCENE = 'ready'; $('#msg').hidden = true; requestAnimationFrame(loop);
})();
