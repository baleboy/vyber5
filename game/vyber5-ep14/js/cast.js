// The performers: Vyber 5, the Hawk, Gildora, the Swallow, the Drill and Takeshi, each wrapped so that the scenes can direct them the same way.
import { THREE, v3, clamp } from './engine.js';
import { buildVyberE, forearmE, fistE, POSE_E, HEAD_K, J } from './vyber_body.js';
import { buildJetE } from './vyber_e.js';
import { buildGildoraF, BPOSE } from './beast.js';
import { buildSwallow, buildDrill, buildStarBlade, DPOSE } from './vehicles.js';
import { HPOSE, HAND } from './human.js';
import { DrawnRiki, DrawnNagisa } from './drawn.js';
import { POSE, mix } from './rig.js';
import { Kit } from './geo.js';
export { BPOSE, DPOSE, HPOSE, HAND, HEAD_K, J, mix };

// several kits that take tint, hit flash and the like together
const gang = (...ks) => ({ mats: ks.flatMap(k => k.mats), each: f => ks.forEach(k => k.each(f)), emis: (...a) => ks[0].emis(...a), bones: ks[0].bones, root: ks[0].root });
// glass is painted over the finished frame, so it lives in its own scene and only follows its jet
export const GLASS = [];
const shown = (o, top) => { while (o) { if (!o.visible) return false; if (o === top) return true; o = o.parent; } return false; };
export function glassTick(e) { for (const j of GLASS) { const on = j.lid !== false && shown(j.root, e.scene); j.glass.visible = on; if (on) { j.root.updateWorldMatrix(true, true); j.sync(); } const d = e.cam.position.distanceTo(j.b.body.getWorldPosition(_v)) / j.b.body.getWorldScale(_w).x; j.pilot.h.root.visible = d < 34; } }
const _v = v3(), _w = v3();
function glaze(e, j) { GLASS.push(j); e.fx.add(j.glass); if (j.visor) { j.visor.renderOrder = 1; e.fx.add(j.visor); } }

export function makeHawk(X) { const j = buildJetE(); j.kit2 = gang(j.kit, j.pilot.kit); glaze(X.e, j); j.tint = c => j.kit2.each(u => u.uTintC.value.set(c)); j.fly = () => { j.crest(0); j.engines(0); j.seat(0); j.burn(1); j.root.visible = true; j.root.rotation.order = 'YXZ'; }; return j; }

// ---------- Vyber 5: the poses of the library, with both feet kept on the ground whatever the pose ----------
const kneel = POSE_E.kneel, G2 = { shL: .1, shR: -.1 };
export const VP = { ...POSE, stand: { ...POSE_E.sheet }, kneel,
  // fists up beside the face, not in front of it; chin level so that the mask shows
  roar: { ...POSE.roar, waist: [-.06, 0, 0], chest: [-.14, 0, 0], neck: [.1, 0, 0], shL: [-.3, 0, 1.28], elL: [-1.35, 0, -1.0], shR: [-.3, 0, -1.28], elR: [-1.35, 0, 1.0] }, fly: { ...POSE.fly, air: 1 },
  akimbo: { ...POSE.akimbo, shL: [.32, -.2, .78], elL: [-1.55, 0, -.75], shR: [.32, .2, -.78], elR: [-1.55, 0, .75], hipL: [0, .12, .29], knL: [0, .05, -.14], anL: [0, .3, -.13], hipR: [0, -.12, -.29], knR: [0, -.05, .14], anR: [0, -.3, .13] },
  // lifting a fist to catch the sword
  reach: { p: [0, 0, 0], hips: [0, -.25, 0], waist: [-.1, 0, .05], chest: [-.22, -.15, .08], neck: [-.35, .1, 0], shR: [-2.75, 0, -.12], elR: [-.12, 0, 0], shL: [.3, 0, .55], elL: [-1.0, 0, 0], hipL: [-.6, .1, .15], knL: [.85, 0, 0], anL: [.4, 0, 0], hipR: [.12, 0, -.15], knR: [.35, 0, 0], anR: [.6, 0, 0], air: 1 },
};
export function makeVyber(X) {
  const V = buildVyberE({ docked: true }), body = V.kit, all = gang(V.kit, V.head.kit, V.jet.kit, V.jet.pilot.kit); V.body = body; V.kit = all; glaze(X.e, V.jet); V.air = false;
  const pts = [[0, -J.foot, .85], [0, -J.foot, -.4]], b = V.b, p = v3(), sync = V.sync;
  V.rig.extra = () => { sync(); if (V.air || V.rig.target.air) return; V.root.updateWorldMatrix(true, true); let lo = 1e9; for (const s of ['L', 'R']) { for (const q of pts) lo = Math.min(lo, V.root.worldToLocal(b['an' + s].localToWorld(p.set(...q))).y); lo = Math.min(lo, V.root.worldToLocal(b['kn' + s].localToWorld(p.set(0, .05, .5))).y); } b.hips.position.y -= lo; };
  V.jets = a => body.emis(undefined, undefined, undefined, a); V.dock(true); V.jet.pilotK = 1;
  V.reset = () => { V.root.scale.setScalar(1); V.root.rotation.order = 'XYZ'; V.root.rotation.set(0, 0, 0); V.root.position.set(0, 0, 0); V.dock(true); V.jet.root.position.set(0, 1.24, .47); V.jet.root.rotation.order = 'XYZ'; V.jet.root.rotation.set(Math.PI / 2, 0, 0); V.jet.lid = true; V.eyes(1.05); V.head.lamps(0); V.wings(0); V.jets(0); V.chestGlow(0); V.rig.idle = 1; V.rig.jit = 0; V.air = false; V.b.elR.visible = true; V.kit.each(u => { u.uTintC.value.set('#fff'); u.uHit.value = 0; }); return V; };
  V.fist = () => b.wrR.localToWorld(v3(0, -.45, 0)); V.brow = () => b.neck.localToWorld(v3(0, 1.35, .5)); V.vee = () => b.chest.localToWorld(v3(0, .95, 1.4)); V.jetPts = [[-.52, .4, -1.4], [.52, .4, -1.4]];
  return V;
}
// the fist that flies: forearm and hand of the same machine
export function makeKnuckle() { const q = new Kit(); q.bone('f', 'root', 0, 0, 0); forearmE(q, 'f', -1); q.bone('w', 'f', 0, -J.fore, 0); fistE(q, 'w', -1); q.bake({ hi: .52 }); return q; }

// ---------- Gildora ----------
export const EP = { stand: BPOSE.stand, guard: BPOSE.threat, roar: BPOSE.roar, wind: BPOSE.scytheUp, slash: BPOSE.scytheHit, cannon: BPOSE.fire, hit: BPOSE.hit, down: BPOSE.down, chestAtk: BPOSE.chest, rear: BPOSE.rear, stomp: BPOSE.stomp, pinned: BPOSE.pinned, tail: BPOSE.tailWhip, grab: BPOSE.grab };
export function makeBeast() {
  const M = buildGildoraF(), b = M.b, at = (n, p) => () => b[n].localToWorld(v3(...p)); M.corePos = at('body', [0, 3.6, 3.7]); M.mouth = at('head', [0, -.35, 1.9]); M.palm = at('palm', [0, 0, 1.1]); M.blade = at('c2R', [0, -3.0, 4.6]); M.bladeRoot = at('c2R', [0, .2, .9]); M.eye = at('head', [.75, .34, .75]); M.eyeR = at('head', [-.75, .34, .75]); M.eyes(1);
  M.white = () => M.kit.each(u => { u.uTintC.value.set('#fff'); u.uHit.value = 0; }); return M;
}

// ---------- the wing craft ----------
export function makeSwallow(X) {
  const S = buildSwallow(), B = S.blade = buildStarBlade(); S.root.rotation.order = 'YXZ'; S.time = 0; S.carry = on => { S.clamps(on ? 1 : 0); B.root.visible = on; if (on && B.root.parent !== S.root) { S.root.add(B.root); } if (on) { B.root.scale.setScalar(1); B.root.position.set(0, -1.0, -4.0); B.root.rotation.set(0, 0, 0); B.root.quaternion.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0))); } }; S.carry(false);
  S.guns = [[1.35, -.5, 2.7], [-1.35, -.5, 2.7]]; S.muzzle = i => S.root.localToWorld(v3(...S.guns[i & 1])); S.flameAt = [[.4, -.02, -3.55], [-.4, -.02, -3.55]]; S.jets(1); return S;
}
export function makeDrill() { const D = buildDrill(); D.tip = () => D.b.body.localToWorld(v3(0, 2.2, 6.6)); D.claw = s => D.b['wr' + s].localToWorld(v3(0, 0, 1.4)); D.flameAt = [[1.04, 3.35, -5.4], [-1.04, 3.35, -5.4]]; D.bump = 0; const t = D.tick; let T = 0; D.tick = dt => { T += dt; t(dt); if (Math.abs(D.speed) > .5 || D.bump) D.b.body.position.y += Math.abs(Math.sin(T * 13)) * .05 * (1 + D.bump * 3); }; return D; }

// ---------- Takeshi on foot ----------
// Nagisa on foot, in her own clothes
export function makeNagisa(X, o) { const p = new DrawnNagisa(o); X.e.before = [...(X.e.before ?? []), c => p.root.visible && p.face(c)]; p.wind.set(-2, .6, -4); return p; }
export function makeRiki(X, o) { const p = new DrawnRiki(o); if (p.face) X.e.before = [...(X.e.before ?? []), c => p.root.visible && p.face(c)]; if (p.visor) { X.e.fx.add(p.visor); } p.wind.set(-2, .6, -4); return p; }
// flames on any craft: v = power
export function burners(X, o, bone, at, { len = 2.6, w = .3, col, r = [Math.PI / 2, 0, 0] } = {}) { const fs = at.map(p => X.fx.flame(bone, { p, r, len, w, ...(col ? { col } : {}) })); const set = v => fs.forEach(f => { f.a = Math.min(1.3, v * 1.4); f.len = len * v; }); set(1); return { set, kill: () => fs.forEach(f => { f.a = 0; f.kill(); f.dead = true; }) }; }
