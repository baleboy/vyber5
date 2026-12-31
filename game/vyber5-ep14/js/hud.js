// Head-up projections: guide rings, lane arrows and gun sights. Thin light in the air, never an object: no ink, no body, and you see through it.
import { THREE, fxMaterial } from './engine.js';
export const HUD = { cyan: '#8fe6ff', amber: '#ffd868', red: '#ff8674', green: '#8affc4', white: '#eaf8ff' };

const QUAD = new THREE.PlaneGeometry(1, 1), PAD = 1.3;
const mesh = m => { const q = new THREE.Mesh(QUAD, m); q.renderOrder = 4; q.frustumCulled = false; q.hud = m.uniforms; return q; };
// a guide ring of radius r facing z. hud.uA: strength, hud.uCol: colour. `mark`: a small V in the middle that points the way
export function holoRing(r, { col = HUD.cyan, a = 1, w = .035, ticks = 4, mark = 0, near = 2 } = {}) {
  const q = mesh(fxMaterial(`uniform vec3 uCol; uniform float uA,uW,uTk,uMark,uNear; float ln(float d,float w){ float f=fwidth(d); w=max(w,f*.9); return 1.-smoothstep(w,w+f*1.4,abs(d)); }
    void main(){ vec2 p=(vUv-.5)*2.*${PAD.toFixed(2)}; float d=length(p), an=atan(p.y,p.x), t=uTime;
      float s=fract((an+t*.7)/6.2832*uTk), g=ln(d-1.,uW)*.85;                                                   // the line
      g+=ln(d-.88,uW*.35)*step(.5,fract((an-t*.5)/6.2832*uTk*6.))*.4;                                            // a dashed inner scale
      g+=ln(d-1.12,uW*.9)*step(abs(s-.5),.09)*.75;                                                               // brackets that travel round it
      g+=exp(-abs(d-1.)*13.)*.20+(1.-smoothstep(.9,1.,d))*.045;                                                  // glow, and a breath of light inside
      if(uMark>.5){ vec2 m=p*vec2(1.,1.)+vec2(0.,.1); float v=abs(m.x)*.95-m.y-.18; g+=ln(v,.05)*step(abs(m.x),.42)*.7; }
      float dz=length(vW-cameraPosition); g*=.86+.14*sin(vW.y*9.+t*20.); g*=uA*smoothstep(uNear*.35,uNear*1.5,dz); if(g<.004) discard; o=vec4(mix(uCol,vec3(1.),clamp(g-.55,0.,.6)),min(g,.8)); }`,
    { uCol: { value: new THREE.Color(col) }, uA: { value: a }, uW: { value: w }, uTk: { value: ticks }, uMark: { value: mark }, uNear: { value: near } }, { add: false }));
  q.scale.setScalar(r * 2 * PAD); return q;
}
// speed arrows lying on a lane: w wide (x), l long (z), running towards +z
export function holoPad(w, l, { col = '#7dffdc', a = 1 } = {}) {
  const g = new THREE.Group(), q = mesh(fxMaterial(`uniform vec3 uCol; uniform float uA; void main(){ vec2 p=vec2(abs(vUv.x-.5)*2.,vUv.y); float y=p.y*3.+p.x*.55-uTime*2.2, f=fract(y), aa=fwidth(y)*1.2; float c=smoothstep(.28,.28+aa,f)*(1.-smoothstep(.66,.66+aa,f))*(1.-smoothstep(.86,.9,p.x)); float e=(1.-smoothstep(.03,.05,abs(p.x-.96)));
      float g=c*.6+e*.5+.10; g*=smoothstep(0.,.14,p.y)*(1.-smoothstep(.86,1.,p.y))*uA; if(g<.004) discard; o=vec4(uCol,g); }`, { uCol: { value: new THREE.Color(col) }, uA: { value: a } }, { add: false }));
  q.rotation.x = -Math.PI / 2; q.rotation.z = Math.PI; q.scale.set(w, l, 1); g.add(q); g.hud = q.hud; return g;
}
export const unholo = m => { m.parent?.remove(m); m.traverse(o => o.material?.dispose()); };

// ---------- the same light on the flat overlay ----------
// path() draws into g; the line is a thin bright core in a soft glow, with only a breath of shade so that it reads against white clouds
export function trace(g, col, w, path, a = 1) {
  const a0 = g.globalAlpha; g.save(); g.lineJoin = 'round'; g.beginPath(); path();
  for (const [c, l, k] of [['#0a1838', 2.6, .16], [col, 3.4, .16], [col, 1, .72]]) { g.strokeStyle = c; g.lineWidth = w * l; g.globalAlpha = a0 * k * a; g.stroke(); } g.restore();
}
const X4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], C4 = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
export const circle = (g, x, y, r, w, col, a) => trace(g, col, w, () => { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }, a);
export const cross = (g, x, y, r, w, col, a) => trace(g, col, w, () => { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); for (const [i, j] of X4) { g.moveTo(x + i * r * .6, y + j * r * .6); g.lineTo(x + i * r * 1.5, y + j * r * 1.5); } }, a);
export const corners = (g, x, y, s, w, col, a, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); trace(g, col, w, () => { for (const [i, j] of C4) { g.moveTo(i * s, j * s * .45); g.lineTo(i * s, j * s); g.lineTo(i * s * .45, j * s); } }, a); g.restore(); };
export const line = (g, x0, y0, x1, y1, w, col, a) => trace(g, col, w, () => { g.moveTo(x0, y0); g.lineTo(x1, y1); }, a);
export const label = (g, s, x, y, size, col, al = 'left') => { g.save(); g.font = `800 ${size}px Barlow`; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; const a = g.globalAlpha; g.globalAlpha = a * .3; g.strokeStyle = '#0a1838'; g.lineWidth = size * .22; g.strokeText(s, x, y); g.globalAlpha = a * .85; g.fillStyle = col; g.fillText(s, x, y); g.restore(); };
