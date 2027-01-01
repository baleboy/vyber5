// What Nagisa throws him on the way through the canyon: a capsule under a small parachute, and the barrier that one of them carries.
import { THREE, v3, clamp, lerp, ease, fxMaterial } from './engine.js';
import { Kit, paint, cyl, ball, torus } from './geo.js';
export const SUPPLY = {
  triple: { t: 'TRIPLE VULCAN', c: '#ffc61a', d: '#c4741a' },
  shield: { t: 'BARRIER', c: '#4fd8ff', d: '#1f7fc0' },
  strike: { t: 'SWALLOW STRIKE', c: '#ff6aa8', d: '#b02a68' },
};
const made = {};
export function supply(id) {
  if (made[id]) return made[id]; const D = SUPPLY[id], q = new Kit(), W = paint('#f4f6fb', '#9aa6c8', .5), B = paint(D.c, D.d, .4), K = paint('#2b3160', '#151a38', .3), c = [Math.PI / 2, 0, 0];
  q.add('root', cyl(.62, .62, 1.3, 20), W, { p: [0, -.65, 0] }); q.add('root', ball(.62), B, { p: [0, .62, 0] }); q.add('root', ball(.62), B, { p: [0, -.62, 0] }); q.add('root', cyl(.68, .68, .36, 20), B, { p: [0, -.18, 0] }); for (const y of [-.52, .52]) q.add('root', torus(.64, .07, Math.PI * 2, 24), K, { r: c, p: [0, y, 0] });
  q.bone('chute', 'root', 0, .9, 0); for (let i = 0; i < 8; i++) { const g = new THREE.SphereGeometry(1.75, 4, 6, i * Math.PI / 4, Math.PI / 4, 0, Math.PI * .42); g.deleteAttribute('uv'); q.add('chute', g, i % 2 ? W : B, { p: [0, 1.5, 0] }); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4, n = Math.hypot(1.65, 1.9); q.add('chute', cyl(.03, .03, n, 5), K, { p: [0, 0, 0], r: [Math.sin(a) * .715, 0, -Math.cos(a) * .715] }); }
  q.bake({ side: THREE.DoubleSide }); return made[id] = { root: q.root, chute: q.bones.chute, D };
}
// a bubble of light; set(level) with 0 = gone
export function barrier(fx) {
  const m = fx.mesh(new THREE.SphereGeometry(1, 40, 24), fxMaterial(`in vec3 vN; uniform float uA,uT,uHitA; void main(){ vec3 V=normalize(cameraPosition-vW); float f=1.-abs(dot(normalize(vN),V)); vec2 g=vec2(vUv.x*26.,vUv.y*15.); g.x+=mod(floor(g.y),2.)*.5; vec2 h=abs(fract(g)-.5); float l=smoothstep(.40,.48,max(h.x,h.y)); float s=smoothstep(.1,.0,abs(fract(vUv.y-uT*.5)-.5)); o=vec4(mix(vec3(.45,.9,1.),vec3(1.),uHitA),(.03+smoothstep(.62,1.,f)*.5+l*(.05+.22*s)+uHitA*.35)*uA); }`, { uA: { value: 0 }, uT: { value: 0 }, uHitA: { value: 0 } }, { add: false, vert: `out vec2 vUv; out vec3 vW; out vec3 vN; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }` })); m.visible = false; let a = 0, on = 0, h = 0, t = 0; const u = m.material.uniforms;
  return { up() { on = 1; a = 0; }, hit() { h = 1; }, down() { on = 0; h = 1; }, tick(p, dt) { t += dt; a = clamp(a + dt * (on ? 3.5 : -3)); h = Math.max(0, h - dt * 3); m.visible = a > 0; m.position.copy(p); m.scale.setScalar(3.0 * (on ? ease.back?.(a) ?? a : 1 + (1 - a) * .5)); u.uA.value = on ? 1 : a; u.uT.value = t; u.uHitA.value = h; }, end() { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); } };
}

// the Swallow Strike: n missiles on curving trails of light, all in one ribbon mesh. Everything is placed relative to z, which rushes on.
export function volley(fx, n) {
  const N = 16, P = new Float32Array(n * N * 6), U = new Float32Array(n * N * 4), I = []; for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) { const a = (i * N + j) * 2; U.set([0, j / (N - 1), 1, j / (N - 1)], a * 2); if (j < N - 1) I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I);
  const m = fx.mesh(g, fxMaterial(`void main(){ float w=1.-abs(vUv.x-.5)*2., h=vUv.y; float b=smoothstep(0.,.45,w)*h*h; vec3 c=mix(vec3(1.,.22,.52),vec3(1.,.95,.98),smoothstep(.35,.9,w)*smoothstep(.3,1.,h)); o=vec4(c*b*1.5,b*.9); }`)); m.renderOrder = 7; const p = v3(), l = v3(), d = v3(), s = v3();
  return { tick(ms, z, mid, cam) { for (let i = 0; i < n; i++) { const M = ms[i], on = M.a && M.q > 0 && M.q < 1.45; for (let j = 0; j < N; j++) { const o = (i * N + j) * 6; if (!on) { P.fill(0, o, o + 6); continue; }
      const q = clamp(M.q - .42 * (1 - j / (N - 1))), e = q * q * (.4 + .6 * q) + q * (1 - q) * .55, i1 = 1 - e, [ax, ay, az] = M.a, tx = M.f.x, ty = M.f.y, tz = M.f.z - z, b = 3 * i1 * i1 * e, c = 3 * i1 * e * e, a = i1 ** 3, t = e ** 3, rz = a * az + b * (az + 6) + c * lerp(az, tz, .6) + t * tz;
      p.set(mid(z + rz) + a * ax + b * (ax + M.bx) + c * (tx + M.bx * .7) + t * tx, a * ay + b * (ay + M.by) + c * (ty + M.by * .6) + t * ty, z + rz); if (!j) l.copy(p).z -= 1; d.subVectors(p, l); if (d.lengthSq() < 1e-6) d.set(0, 0, 1); s.subVectors(cam, p).cross(d).normalize().multiplyScalar(.12 + .42 * j / N); P[o] = p.x - s.x; P[o + 1] = p.y - s.y; P[o + 2] = p.z - s.z; P[o + 3] = p.x + s.x; P[o + 4] = p.y + s.y; P[o + 5] = p.z + s.z; l.copy(p); } } g.attributes.position.needsUpdate = true; },
    end() { m.parent?.remove(m); g.dispose(); m.material.dispose(); } };
}
