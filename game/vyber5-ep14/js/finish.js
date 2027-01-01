// The way into the finish: up through the clouds to the Star Blade (skycatch.js) and back down through them, into the V-slash (vslash.js).
// Clouds close over the camera while the sky is changed, so that the street, the sky and the street again read as one flight.
import { THREE, v3, clamp, lerp, smooth, fxMaterial } from './engine.js';
import { burners, VP, mix } from './cast.js';
import { skyCatch } from './skycatch.js';
import { A } from './audio.js';
const PI = Math.PI;
export const ROAD = ['#8f8a96', '#4a4458'];

// where the blade points, moved smoothly: point(dir, face) at once, sweep(dir, seconds, face) over time
export const pointer = (X, aim) => { const bl = { d: v3(0, 1, 0), f: [0, 0, 1] }, point = (d, f = bl.f) => { bl.d.set(...d).normalize(); bl.f = f; aim(bl.d.toArray(), f); }, sweep = (to, d, f = bl.f, ez = 'out') => { const a = bl.d.clone(), b = v3(...to).normalize(), id = bl.id = (bl.id ?? 0) + 1; return X.k.tween(d, q => { if (id !== bl.id) return; const r = a.clone().lerp(b, q); if (r.lengthSq() < .01) r.set(0, 1, .1); point(r.toArray(), f); }, ez); }; return { point, sweep }; };
export const jetsOf = (X, V, len) => burners(X, V, V.b.chest, V.jetPts, { len, w: .8, r: [.3, 0, 0] });

// cloud across the whole picture: a = how much of it is covered, dir = which way it streams (1: he climbs, -1: he falls)
export function makeVeil(X) {
  const mt = fxMaterial(`uniform float uA,uDir,uT; vec2 h2(vec2 c){ return fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5); }
    // one bank of round lobes, each lit from above; x = how far inside the cloud we are, y = its light
    vec2 bank(vec2 p,float s,float v,float cov,float k){ vec2 q=p*s+vec2(k*7.3,uT*v+k*3.1), c=floor(q); float H=-9.,L=-9.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=c+vec2(i,j), o=h2(g+k*17.); float big=texture(uNoise,g*.043+k*.31).r, R=(.42+.5*o.x)*smoothstep(1.02-cov*1.35,1.3-cov*1.35,big+.18); vec2 d=q-g-.5-(h2(g+3.+k)-.5)*.7; float h=R-length(d*vec2(.92,1.)); if(h>H) H=h; if(h>0.) L=max(L,d.y/max(R,.1)*.62-d.x/max(R,.1)*.16+h*.35); } return vec2(H,L); }
    void main(){ vec2 p=(vUv-.5)*vec2(1.9,1.); float n=texture(uNoise,p*.55+vec2(0.,uT*.12)).r-.5, m=texture(uNoise,p*1.5+vec2(.3,uT*.3)).g-.5; p+=vec2(n,m*.5)*.06; vec3 c=vec3(.62,.32,.40); float al=smoothstep(.93,1.,uA);
      for(int i=0;i<4;i++){ float f=float(i); vec2 b=bank(p,4.6-f*.95,1.5+f*.8,uA*1.08-f*.05,f); if(b.x>0.){ float l=b.y+n*.45+m*.08; vec3 t=l>.44?vec3(1.,.89,.68):l>.1?vec3(.98,.70,.48):l>-.22?vec3(.85,.47,.41):vec3(.64,.33,.40); float e=smoothstep(0.,.035,b.x); c=mix(c,t,e); al=max(al,e); } } if(al<.01) discard; o=vec4(c,al); }`, { uA: { value: 0 }, uDir: { value: 1 }, uT: { value: 0 } }, { add: false, depthTest: false, vert: 'out vec2 vUv; out vec3 vW; void main(){ vUv=uv; vW=vec3(0.); gl_Position=vec4(position.xy,0.,1.); }' });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mt); m.frustumCulled = false; m.renderOrder = 60; m.visible = false;
  const o = { a: 0, set(a, dir) { o.a = a; mt.uniforms.uA.value = a; if (dir) mt.uniforms.uDir.value = dir; const n = X.real.t; mt.uniforms.uT.value += Math.min(.05, Math.max(0, n - (o.n ?? n))) * mt.uniforms.uDir.value; o.n = n; m.visible = a > .01; if (m.parent !== X.fx.root) X.fx.root.add(m); }, open: (d = .6) => { o.set(1); return X.k.tween(d, q => o.set(1 - q), 'lin').then(() => m.parent?.remove(m)); }, off() { o.set(0); m.parent?.remove(m); } }; return o;
}

export function makeFinish(X, H) {
  const { k, cam, fx, e } = X, { V, S, sword, aim, seize } = H, over = () => X.skipping, veil = makeVeil(X);

  // ---- straight up out of the street, with the camera on his heels, into the cloud
  async function rise(x0) {
    V.air = false; V.root.rotation.order = 'YXZ'; V.root.rotation.set(0, PI / 2, 0); V.root.position.set(x0, 0, 0); V.rig.set(VP.guard); V.rig.to({ ...VP.guard, p: [0, -1.5, 0], hips: [.5, 0, 0], neck: [-.5, 0, 0], hipL: [-1.3, .1, .2], knL: [1.5, 0, 0], anL: [-.3, 0, -.1], hipR: [-1.1, -.1, -.2], knR: [1.5, 0, 0], anR: [-.5, 0, .1], shL: [.5, 0, .5], shR: [.5, 0, -.5], elL: [-.5, 0, 0], elR: [-.5, 0, 0] }, .2, 'out');
    const a = v3(x0 - 12, 2, 6.5), b = v3(x0 + 9, 6.2, -1), pos = v3(); let f = null, t = 0, up = false; cam.job++; cam.follow = null; cam.up = null; cam.p.copy(a); cam.l.copy(b); cam.fov = 54; cam.roll = 0; V.jets(.6); A.sfx('charge', .5, 1.3);
    await k.until(() => t >= 1.75 || over(), (_, __, dt) => {
      t += dt; const s = clamp((t - .3) / 1.45), y = 104 * s ** 2.3; if (!up && t > .3) { up = true; f = jetsOf(X, V, 7); V.air = true; V.jets(1.4); V.rig.to(VP.fly, .2, 'out'); A.sfx('launch', 1.3); A.sfx('jet', 1, 1.2); e.addShake(1.3); fx.dust(v3(x0, .4, 0), 12, 4.5, '#c09a84', 1.4, 9); fx.ring(v3(x0, .3, 0), 11, '#ffe0b0', .5); fx.debris(v3(x0, .3, 0), 12, { col: ROAD, sp: 11, size: .5 }); }
      V.root.position.set(x0 + s * 6, y, 0); V.root.rotation.x = -1.0 * smooth(s * 5); pos.copy(V.root.position); const w = smooth(s * 2.6); cam.p.lerpVectors(a, pos.clone().add(v3(-11.5, lerp(0, -5, s), 5.5 * (1 - s))), w); cam.l.lerpVectors(b, pos.clone().add(v3(3, 9, 0)), smooth(s * 4)); cam.fov = 54 + s * 8; X.sl.set(s * .4, 1, '#fff', 1.57); veil.set(smooth((s - .72) / .26), 1);
    });
    f?.kill(); X.sl.set(0); veil.set(1, 1);
  }
  const clouds = d => veil.open(d);

  return { rise, clouds, veil, catchBlade: () => skyCatch(X, { V, S, sword, seize, aim, veil, dive: DIVE, hands: H.hands }) };
}
export const DIVE = mix(VP.fly, { air: 1, shR: [.5, 0, -.5], elR: [-.3, 0, 0], shL: [.5, 0, .5], elL: [-.3, 0, 0], neck: [-.95, 0, 0] });

export const KNEEL = { ...VP.guard, p: [0, -2.1, 0], hips: [.35, 0, 0], waist: [.2, 0, 0], chest: [.1, 0, 0], neck: [-.45, 0, 0], shR: [.5, -.2, -.7], elR: [-.4, 0, 0], shL: [-.5, 0, .5], elL: [-.5, 0, 0], hipL: [-1.3, .2, .35], knL: [1.7, 0, 0], anL: [-.4, 0, -.3], hipR: [-.7, -.2, -.4], knR: [1.6, 0, 0], anR: [-.85, 0, .3], air: 0 };
