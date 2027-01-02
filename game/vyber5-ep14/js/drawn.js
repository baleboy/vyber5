// Takeshi as a plain figure that wears the drawing. Front, back and both sides, and four of the head, are laid over the figure
// in its bind pose, straight on, and stay with it when it moves. Geometry: tools/bake_simple.mjs, textures: tools/riki_wear_atlas.py.
import { THREE } from './engine.js';
import { loadHuman, Human } from './human.js';

// what each drawing covers, in units of the figure: centre and half height; the head drawings are square
export const BODY = { c: 5.5, h: 5.9, a: .75 }, HEAD = { c: 9.78, h: 1.5, a: 1 };
const inflate = async url => { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); let b = new Uint8Array(await r.arrayBuffer()); if (b[0] === 0x1f && b[1] === 0x8b) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); return b; };
let READY = null;
const pic = n => new Promise((r, x) => new THREE.TextureLoader().load(new URL('../assets/img/' + n, import.meta.url).href, t => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; r(t); }, undefined, x));
// the plain figure and its drawings; call once, before the first DrawnRiki
export const loadDrawn = (art = true) => READY ??= (async () => { const D = await loadHuman(); await loadSimple(D); const q = art ? await Promise.all(['body', 'face', 'hair', 'suit', 'shout', 'smile'].map(n => pic(`riki_wear_${n}.webp`))) : null; return { D, tex: q && { body: q[0], face: q[1], hair: q[2], suit: q[3], shout: q[4], smile: q[5] } }; })().then(o => LOADED = o);
let LOADED = null;
async function loadSimple(D) {
  const b = await inflate(new URL('../assets/models/riki_simple.bin.gz', import.meta.url)), n = new DataView(b.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), o = 4 + n, f = b.buffer;
  for (const p of h.parts) { const v = p.nv; p.P = new Int16Array(f, o + p.P, v * 3); p.N = new Int16Array(f, o + p.N, v * 3); p.X = new Uint8Array(f, o + p.X, v * 4); p.Y = new Uint8Array(f, o + p.Y, v * 4); p.M = new Uint8Array(f, o + p.M, v); p.I = new Uint32Array(f, o + p.I, p.ni); D.parts.push(p); }
}
// what lies behind the shoulder pads is hidden in the drawings and keeps its plain paint, like the pads themselves and bare skin
const outline = p => { const q = p.paints.map(t => /^pad/.test(t)), c = []; for (let i = 0; i < p.nv; i++) if (q[p.M[i]] && p.P[i * 3] > 0) c.push([p.P[i * 3] / 3000, p.P[i * 3 + 1] / 3000]); c.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = l => { const o = []; for (const a of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (a[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (a[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(a); } o.pop(); return o; }; return [...half(c), ...half(c.reverse())]; };
const under = (h, x, y) => { x = Math.abs(x); return h.every((a, i) => { const b = h[(i + 1) % h.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / l > -.14; }); };
const ARM = /^(sh|el|wr|f|t)[LR]/;
export class DrawnRiki extends Human {
  constructor(o = {}) {
    const suit = o.outfit === 'suit'; super({ ...o, outfit: suit ? 'suit' : 'civS' }); const { D, tex } = LOADED; for (const g of ['head', 'headOpen', 'hairLow', 'helmet', 'carried', 'hairSide', 'hairTop']) this.show(g, false);
    for (const p of D.parts) if (p.group === 'headS' || p.group === 'handS' && !suit) this.part(p); this.helmet(!!o.helmet);  this.show('hairSide', true);
    const pads = suit && outline(D.parts.find(p => p.group === 'suit' && p.paints.includes('pad'))), arm = this.names.map(n => ARM.test(n) ? 1 : 0); this.worn = [];
    for (const q of this.parts) { const k = { civS: 0, suit: 0, headS: 1, hairTop: 2, hairSide: 2, hairLow: 2 }[q.group]; if (k === undefined || q.p.paints.join() === 'glove') continue; const { p, mesh } = q, n = p.nv, B = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3), cel = p.paints.map(t => /^(skin|pad)/.test(t));
      for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { B[i * 3 + c] = p.P[i * 3 + c] / 3000; N[i * 3 + c] = p.N[i * 3 + c] / 32767; } let a = 0; for (let j = 0; j < 4; j++) a += arm[p.X[i * 4 + j]] * p.Y[i * 4 + j] / 255; K[i * 3] = p.paints[p.M[i]] === 'shoe' ? -1 : k; K[i * 3 + 1] = a; K[i * 3 + 2] = cel[p.M[i]] || pads && k === 0 && (B[i * 3 + 1] > 8.35 || under(pads, B[i * 3], B[i * 3 + 1])) ? 1 : 0; }
      mesh.geometry.setAttribute('aB', new THREE.BufferAttribute(B, 3)); mesh.geometry.setAttribute('aBn', new THREE.BufferAttribute(N, 3)); mesh.geometry.setAttribute('aK', new THREE.BufferAttribute(K, 3)); if (k === 1) mesh.onBeforeRender = this.glass; this.worn.push(mesh); }
    if (tex) this.wear({ ...tex, body: suit ? tex.suit : tex.body }); this.refresh(true);
  }
  mouth(o) { // 0 closed, 1 shouting, 2 smiling
    super.mouth(o); this.show('head', false); this.show('headOpen', false); this.show('headS', true); if (this.paper) this.paper.uniforms.tFace.value = LOADED.tex[['face', 'shout', 'smile'][+o]]; }
  // the head turns like a drawn one: seen from the side it takes the side drawing for the whole face, otherwise the front one
  wear({ body, face, hair }) {
    const m = this.mat.clone(); for (const k in this.mat.uniforms) m.uniforms[k] = this.mat.uniforms[k]; this.view = { value: new THREE.Vector3(0, 0, 1) }; Object.assign(m.uniforms, { tBody: { value: body }, tFace: { value: face }, tHair: { value: hair }, uSoft: { value: .55 }, uView: this.view });
    m.vertexShader = m.vertexShader.replace('out vec3 vC', 'in vec3 aB,aBn; in vec3 aK; out vec3 vB,vBn,vK; out vec3 vC').replace('vC=color;', 'vC=color; vB=aB; vBn=aBn; vK=aK;');
    const f = v => `(${v.toFixed(4)})`;
    // every picture holds four views: front and back above, his left and his right below
    m.fragmentShader = m.fragmentShader.replace('in vec4 vI;', `in vec4 vI; in vec3 vB,vBn,vK; uniform sampler2D tBody,tFace,tHair; uniform float uSoft; uniform vec3 uView;
      vec3 look(float i,float u,float lod){ bool b=vK.x<.5; float y=vK.x<-.5?min(vB.y,.40):vB.y, v=b?(y-${f(BODY.c - BODY.h)})/${f(BODY.h * 2)}:(vB.y-${f(HEAD.c - HEAD.h)})/${f(HEAD.h * 2)}; vec2 q=vec2(mod(i,2.)+clamp(u,.01,.99),(i<1.5?1.:0.)+clamp(v,.01,.99))*.5; return b?textureLod(tBody,q,lod).rgb:vK.x<1.5?textureLod(tFace,q,lod).rgb:textureLod(tHair,q,lod).rgb; }
      vec3 drawn(){ bool bd=vK.x<.5, fc=!bd&&vK.x<1.5; float w=bd?${f(BODY.h * BODY.a * 2)}:${f(HEAD.h * 2)}, ppu=bd?${f(1664 / BODY.h / 2)}:${f(1024 / HEAD.h / 2)}; float lod=max(0.,log2(max(length(dFdx(vB)),length(dFdy(vB)))*ppu)-.35);
        vec3 n=normalize(vBn); float fx=vB.x/w, fz=vB.z/w, side=1.; if(bd) side=mix(.95,0.,smoothstep(.35,.65,vK.y))*(1.-smoothstep(2.9,3.3,vB.y)*step(vB.y,5.5)*step(vB.x*n.x,0.)); else if(fc) side=mix(.36,60.,step(.86,abs(uView.x)))*step(-.3,n.z*1.);
        float k=smoothstep(-.06,.06,abs(n.x)*side-abs(n.z)); vec3 a=n.z>0.?look(0.,.5+fx,lod):look(1.,.5-fx,lod), b=n.x>0.?look(2.,.5-fz,lod):look(3.,.5+fz,lod); return mix(a,b,k); }`)
      .replace('vec3 base=vC*uLitTint, sh=vS*uShadeTint;', 'vec3 dr=drawn(), ds=dr*mix(vec3(1.),vec3(.66,.56,.72),uSoft); if(vK.z>.5){ dr=vC; ds=vS; } vec3 base=dr*uLitTint, sh=ds*uShadeTint;').replace('float gloss=vI.y;', 'float gloss=0.;');
    this.paper = m; this.worn.forEach(q => { q.material = m; });
  }
  // call with the camera before drawing, so the head knows which way it is seen
  face(cam) { if (this.view) { const c = this.b.head.worldToLocal(cam.position.clone()); this.view.value.copy(c.normalize()); } }
}
