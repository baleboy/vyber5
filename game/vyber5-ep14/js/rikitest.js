// Test: Riki as a plain figure that wears the drawing. Four drawings (front, back, both sides) and four of the head are laid
// over the figure in its bind pose, straight on, and stay with it when it moves. The current model stands next to it.
import { Engine, THREE, G, clamp, smooth } from './engine.js';
import { loadHuman, Human, HPOSE, runPose } from './human.js';
import { waterMat } from './world.js';
const PI = Math.PI, UP = new THREE.Vector3(0, 1, 0);

// what each drawing covers, in units of the figure: centre and half height; the head drawings are square
export const BODY = { c: 5.5, h: 5.9, a: .75 }, HEAD = { c: 9.78, h: 1.5, a: 1 };
const inflate = async url => { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); let b = new Uint8Array(await r.arrayBuffer()); if (b[0] === 0x1f && b[1] === 0x8b) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); return b; };
async function loadSimple(D) {
  const b = await inflate(new URL('../assets/models/riki_simple.bin.gz', import.meta.url)), n = new DataView(b.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), o = 4 + n, f = b.buffer;
  for (const p of h.parts) { const v = p.nv; p.P = new Int16Array(f, o + p.P, v * 3); p.N = new Int16Array(f, o + p.N, v * 3); p.X = new Uint8Array(f, o + p.X, v * 4); p.Y = new Uint8Array(f, o + p.Y, v * 4); p.M = new Uint8Array(f, o + p.M, v); p.I = new Uint32Array(f, o + p.I, p.ni); D.parts.push(p); }
}
const ARM = /^(sh|el|wr|f|t)[LR]/;
export class PaperRiki extends Human {
  constructor(D, tex) {
    super({ outfit: 'civS' }); for (const g of ['head', 'headOpen', 'hairLow', 'helmet', 'carried', 'hairSide', 'hairTop']) this.show(g, false);
    for (const p of D.parts) if (['handS', 'headS'].includes(p.group)) this.part(p); this.show('hairTop', true); this.show('hairSide', true);
    const arm = this.names.map(n => ARM.test(n) ? 1 : 0); this.worn = [];
    for (const q of this.parts) { const k = { civS: 0, headS: 1, hairTop: 2, hairSide: 2 }[q.group]; if (k === undefined) continue; const { p, mesh } = q, n = p.nv, B = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { B[i * 3 + c] = p.P[i * 3 + c] / 3000; N[i * 3 + c] = p.N[i * 3 + c] / 32767; } let a = 0; for (let j = 0; j < 4; j++) a += arm[p.X[i * 4 + j]] * p.Y[i * 4 + j] / 255; K[i * 2] = p.paints[p.M[i]] === 'shoe' ? -1 : k; K[i * 2 + 1] = a; }
      mesh.geometry.setAttribute('aB', new THREE.BufferAttribute(B, 3)); mesh.geometry.setAttribute('aBn', new THREE.BufferAttribute(N, 3)); mesh.geometry.setAttribute('aK', new THREE.BufferAttribute(K, 2)); this.worn.push(mesh); }
    if (tex) this.wear(tex); this.refresh(true);
  }
  // the head turns like a drawn one: seen from the side it takes the side drawing for the whole face, otherwise the front one
  wear({ body, face, hair }) {
    const m = this.mat.clone(); for (const k in this.mat.uniforms) m.uniforms[k] = this.mat.uniforms[k]; this.view = { value: new THREE.Vector3(0, 0, 1) }; Object.assign(m.uniforms, { tBody: { value: body }, tFace: { value: face }, tHair: { value: hair }, uSoft: { value: .55 }, uView: this.view });
    m.vertexShader = m.vertexShader.replace('out vec3 vC', 'in vec3 aB,aBn; in vec2 aK; out vec3 vB,vBn; out vec2 vK; out vec3 vC').replace('vC=color;', 'vC=color; vB=aB; vBn=aBn; vK=aK;');
    const f = v => `(${v.toFixed(4)})`;
    // every picture holds four views: front and back above, his left and his right below
    m.fragmentShader = m.fragmentShader.replace('in vec4 vI;', `in vec4 vI; in vec3 vB,vBn; in vec2 vK; uniform sampler2D tBody,tFace,tHair; uniform float uSoft; uniform vec3 uView;
      vec3 look(float i,float u,float lod){ bool b=vK.x<.5; float y=vK.x<-.5?min(vB.y,.40):vB.y, v=b?(y-${f(BODY.c - BODY.h)})/${f(BODY.h * 2)}:(vB.y-${f(HEAD.c - HEAD.h)})/${f(HEAD.h * 2)}; vec2 q=vec2(mod(i,2.)+clamp(u,.01,.99),(i<1.5?1.:0.)+clamp(v,.01,.99))*.5; return b?textureLod(tBody,q,lod).rgb:vK.x<1.5?textureLod(tFace,q,lod).rgb:textureLod(tHair,q,lod).rgb; }
      vec3 drawn(){ bool bd=vK.x<.5, fc=!bd&&vK.x<1.5; float w=bd?${f(BODY.h * BODY.a * 2)}:${f(HEAD.h * 2)}, ppu=bd?${f(1664 / BODY.h / 2)}:${f(1024 / HEAD.h / 2)}; float lod=max(0.,log2(max(length(dFdx(vB)),length(dFdy(vB)))*ppu)-.35);
        vec3 n=normalize(vBn); float fx=vB.x/w, fz=vB.z/w, side=1.; if(bd) side=mix(.95,0.,smoothstep(.35,.65,vK.y)); else if(fc) side=mix(.36,60.,step(.86,abs(uView.x)))*step(-.3,n.z*1.);
        float k=smoothstep(-.06,.06,abs(n.x)*side-abs(n.z)); vec3 a=n.z>0.?look(0.,.5+fx,lod):look(1.,.5-fx,lod), b=n.x>0.?look(2.,.5-fz,lod):look(3.,.5+fz,lod); return mix(a,b,k); }`)
      .replace('vec3 base=vC*uLitTint, sh=vS*uShadeTint;', 'vec3 dr=drawn(); vec3 base=dr*uLitTint, sh=dr*mix(vec3(1.),vec3(.66,.56,.72),uSoft)*uShadeTint;').replace('float gloss=vI.y;', 'float gloss=0.;');
    this.paper = m; this.worn.forEach(q => { q.material = m; });
  }
  face(cam) { if (this.view) { const c = this.b.head.worldToLocal(cam.position.clone()); this.view.value.copy(c.normalize()); } }
}

const q = new URLSearchParams(location.search), $ = s => document.querySelector(s), e = new Engine($('#gl')); G.uFogCol.value.set('#cfc4b0'); G.uFogNear.value = 900; G.uFogFar.value = 2000; G.uLitTint.value.set('#ffffff'); G.uShadeTint.value.set('#ffffff'); e.shadowSize = 7; e.shadowFocus.set(0, 4.5, 0);
const tex = (n) => new Promise((r, x) => new THREE.TextureLoader().load(new URL('../assets/img/' + n, import.meta.url).href, t => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; r(t); }, undefined, x));
(async () => {
  const D = await loadHuman(); await loadSimple(D); window.THREE = THREE;
  const worn = q.has('guide') ? null : Object.fromEntries(await Promise.all(['body', 'face', 'hair'].map(async n => [n, await tex(`riki_wear_${n}.webp`)])));
  const P = new PaperRiki(D, worn); e.scene.add(P.root); window.T = { P, e, G, D, HPOSE, runPose };
  if (q.has('guide')) { // straight-on views of the bare figure, flat colours: what the drawings are made over
    P.show('wrap', false); P.tails.forEach(t => { t.mesh.visible = false; }); P.rig.idle = 0; P.rig.set(HPOSE.bind); P.rig.apply(true); P.mats.forEach(m => { m.uniforms.uThr.value = -3; }); G.uShadowOn.value = 0; G.uFogCol.value.set('#e8e4da'); e.scene.background = new THREE.Color('#e8e4da');
    const arms = P.parts.find(p => p.group === 'civS'), full = arms.mesh.geometry.index, K = arms.mesh.geometry.attributes.aK.array, cut = []; for (let i = 0; i < full.count; i += 3) { const [a, b, c] = [0, 1, 2].map(k => full.array[i + k]); if (K[a * 2 + 1] + K[b * 2 + 1] + K[c * 2 + 1] < 1.5) cut.push(a, b, c); } const bare = new THREE.BufferAttribute(new Uint32Array(cut), 1);
    window.GUIDE = (view, head) => { const F = head ? HEAD : BODY, side = view === 'left' || view === 'right', d = 400, yaw = { front: 0, back: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 }[view]; arms.mesh.geometry.setIndex(side ? bare : full); P.show('handS', !side); e.resize(innerWidth, innerHeight); e.cam.fov = 2 * Math.atan(F.h / d) * 180 / Math.PI; e.cam.near = 300; e.cam.far = 500; e.cam.updateProjectionMatrix(); e.cam.position.set(Math.sin(yaw) * d, F.c, Math.cos(yaw) * d); e.cam.lookAt(0, F.c, 0); e.render(.01); e.render(.01); }; window.SCENE = 'ready'; return; }

  const N = new Human({ outfit: 'civ' }), both = [N, P]; e.scene.add(N.root); e.fx.add(N.visor, P.visor); T.N = N;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), waterMat('#cbbfa8', '#bfb39c', .0)); ground.rotation.x = -Math.PI / 2; e.scene.add(ground); e.scene.background = new THREE.Color('#cfc4b0'); e.scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), waterMat('#cdc3ae', '#cdc3ae', .0)));
  const cv = $('#gl'); let asp = 1;
  // ---- poses: p(t) gives the pose, or a fixed one; tilt and lift place the whole figure
  const POSES = { Stand: { p: HPOSE.sheetCiv }, Run: { run: 1, wide: 1.22 }, Slide: { p: HPOSE.ride, tilt: -.42, lift: -2.9, wide: 1.35, wind: 9 }, Jump: { p: HPOSE.hero, lift: -1.1, wind: 6 }, Leap: { p: HPOSE.leap, lift: -.5, wind: 7 } }, VIEWS = { Front: [0, 5.3, 1], '3/4': [-.7, 5.3, 1], Side: [-PI / 2, 5.3, 1], Back: [PI, 5.3, 1], Face: [-.35, 9.55, .27] }, SHOW = { Both: [1, 1], Current: [1, 0], Drawn: [0, 1] };
  const S = { yaw: -.5, to: null, pit: .03, ty: 5.3, z: 1, pose: 'Stand', show: 'Both', turn: false, ph: 0, acc: 0 };
  const mark = (id, n) => document.querySelectorAll(`#${id} button`).forEach(b => b.setAttribute('aria-pressed', b.textContent === n));
  const setPose = n => { S.pose = n; const q = POSES[n]; mark('poses', n); for (const h of both) { if (q.run) { h.rig.idle = 0; h.rig.set(runPose(S.ph)); } else { h.rig.idle = 1; h.rig.set(q.p); } } place(); both.forEach(h => h.settle(60)); };
  const setView = n => { [S.to, S.ty, S.z] = VIEWS[n]; mark('views', n); if (n === 'Face' && S.pose !== 'Stand') setPose('Stand'); }, setShow = n => { S.show = n; mark('show', n); SHOW[n].forEach((v, i) => { $('#n' + i).hidden = !v; }); size(); };
  const place = () => { const q = POSES[S.pose], v = SHOW[S.show], two = v[0] && v[1], gap = S.z < .6 ? 1.75 : 3.1; both.forEach((h, i) => { h.root.visible = !!v[i]; if (i) P.visor.visible = false; h.root.position.set(two ? (i ? gap : -gap) : 0, q.lift ?? 0, 0); h.root.rotation.set(0, S.yaw, 0); h.root.rotateX(q.tilt ?? 0); const w = q.run ? 11 : q.wind; h.wind.set(...(w ? [0, 1.6, -w] : [-7, 1.6, -2.5])).applyAxisAngle(UP, S.yaw); }); };
  const size = () => { const h = Math.max(200, innerHeight - $('#bar').offsetHeight); cv.style.height = h + 'px'; asp = innerWidth / h; e.resize(innerWidth, h); };
  for (const [id, set, f] of [['poses', POSES, setPose], ['views', VIEWS, setView], ['show', SHOW, setShow]]) for (const n in set) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => f(n); $('#' + id).append(b); } $('#turn').onclick = () => { S.turn = !S.turn; $('#turn').setAttribute('aria-pressed', S.turn); };
  const pts = new Map(), dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }; cv.onpointerdown = ev => { pts.set(ev.pointerId, [ev.clientX, ev.clientY]); cv.setPointerCapture(ev.pointerId); S.to = null; mark('views', ''); };
  cv.onpointermove = ev => { const p = pts.get(ev.pointerId); if (!p) return; const d0 = pts.size === 2 ? dist() : 0; pts.set(ev.pointerId, [ev.clientX, ev.clientY]); if (pts.size === 2) { S.z = clamp(S.z * d0 / Math.max(20, dist()), .2, 1.4); S.ty = S.z > .6 ? 5.3 : S.ty + (ev.clientY - p[1]) * .012 * S.z; return; } S.yaw += (ev.clientX - p[0]) * .01; S.pit = clamp(S.pit + (ev.clientY - p[1]) * .004, -.25, 1.2); }; cv.onpointerup = cv.onpointercancel = ev => pts.delete(ev.pointerId); cv.addEventListener('wheel', ev => { ev.preventDefault(); S.z = clamp(S.z * Math.exp(ev.deltaY * .001), .2, 1.4); }, { passive: false });
  const step = dt => { if (S.to !== null) { let d = (S.to - S.yaw) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; S.yaw += d * (1 - Math.exp(-dt * 8)); if (Math.abs(d) < .004) S.to = null; } if (S.turn) { S.to = null; S.yaw += dt * .6; }
    if (POSES[S.pose].run) { S.acc += dt; while (S.acc > 1 / 12) { S.acc -= 1 / 12; S.ph += .82; both.forEach(h => h.rig.set(runPose(S.ph))); } } place(); both.forEach(h => h.root.visible && h.rig.update(dt)); G.uLight.value.set(.5, .75, .75).normalize(); e.shadowFocus.set(0, 4.5, 0); e.shadowSize = 9;
    const two = S.show === 'Both', close = S.z < .6, need = (two ? (close ? 2.9 / S.z : 6.4) : (close ? 1.5 / S.z : 4.3)) * S.z, half = Math.max(6.1 * S.z, need * (POSES[S.pose].wide ?? 1) / asp), d = 42, c = e.cam; c.fov = 2 * Math.atan(half / d) * 180 / PI; c.updateProjectionMatrix(); const off = -half * .02; c.position.set(0, S.ty - off + Math.sin(S.pit) * d, Math.cos(S.pit) * d); c.lookAt(0, S.ty - off, 0); c.updateMatrixWorld(); P.face(c); e.render(dt); };
  addEventListener('resize', size); size(); setPose('Stand'); setShow('Both'); mark('views', ''); Object.assign(T, { S, step, setPose, setView, setShow }); window.SCENE = 'ready'; $('#msg').hidden = true; let last = 0; const loop = n => { requestAnimationFrame(loop); const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; if (!window.MANUAL) step(dt); }; requestAnimationFrame(loop);
})();
