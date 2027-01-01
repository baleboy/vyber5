// Audio: looping score, effects, and a silent clock for the dialogue lines and their lip flaps.
const SFX = ['boom_s', 'boom_l', 'hit', 'clang', 'step', 'clunk', 'dock', 'whoosh', 'swing', 'jet', 'ignite', 'launch', 'servo', 'beam', 'charge', 'thunder', 'rocket', 'slash', 'sword', 'eyes', 'cursor', 'ok', 'bad', 'ring', 'perfect', 'alarm', 'laser', 'roar', 'wind', 'power', 'splash', 'acid', 'crowd', 'shield'];
const BGM = ['theme', 'final', 'alert', 'launch', 'battle', 'crisis', 'ending', 'titlecard'];
// There is no spoken dialogue. Each line keeps a length in seconds: it times the subtitles, the cut-ins and the mouth flaps.
const LINE = {n1: 4.59, n2: 4.89, n3: 9.31, n4: 1.22, v1: 6.11, v2: 5.27, v3: 4.8, v4: 5.17, v5: 4.36, o1: 3.31, o2: 1.92, o3: 3.13, o4: 3.29, o5: 2.19, o6: 1.64, o7: 1.16, p1: 3.07, p2: 3.21, p3: 2.63, t1: 3.42, a1: 3.59, a2: 3.59, a3: 3.54, h1: 2.09, h2: 2.48, h3: 3.38, h4: 2.19, h5: 3.66, h6: 1.95, h7: 3.55, h8: 4.12, h9: 2.36, h10: 1.34, h11: 1.73, h12: 2.06, h12b: 1.7, h12c: 1.35, h12d: 0.87, h12e: 4.15, h13: 3.39, h14: 3.76, h14b: 2.8, h15: 4.26, h16: 3.68, h17: 2.75, h20: 1.43, h21: 1.57, h22: 2.49, h23: 2.33, h24: 1.62, o8: 2.44, o9: 4.28, o10: 3.67, o11: 1.74, o12: 2.69, o13: 1.99, o14: 2.53, o15: 2.43, o16: 2.94, o17: 1.83, p4: 2.54, p5: 2.38, g2: 1.71, g3: 2.54, g6: 1.74, g7: 2.56, g8: 2.54, g9: 1.96, g10: 1.74, a4: 1.69, o18: 3.53, o19: 2.37, v6: 3.43};
class Audio {
  constructor() { this.buf = {}; this.loops = {}; this.line = null; }
  init() {
    if (this.c) return; const c = this.c = new (window.AudioContext || window.webkitAudioContext)();
    this.master = c.createGain(); this.master.gain.value = .9; const lim = c.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .18; this.master.connect(lim); lim.connect(c.destination);
    const b = v => { const g = c.createGain(); g.gain.value = v; g.connect(this.master); return g; }; this.mus = b(.5); this.duck = c.createGain(); this.duck.connect(this.mus); this.fx = b(.62);
  }
  resume() { this.init(); if (this.c.state !== 'running') this.c.resume(); }
  async load(onp) {
    this.init(); const all = [...SFX.map(n => ['sfx/' + n, n]), ...(window.LAB_MUSIC ?? BGM).map(n => ['bgm/' + n, 'm_' + n])]; let d = 0;
    await Promise.all(all.map(async ([p, k]) => { await this.get(p, k); onp?.(++d / all.length); }));
  }
  async get(p, k) { try { const r = await fetch('vyber5-ep14/assets/audio/' + p + '.ogg'); this.buf[k] = await this.c.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('audio', p, e.message); } }
  src(k, out, { vol = 1, rate = 1, loop = false, when = 0 } = {}) { const b = this.buf[k]; if (!b || !this.c) return null; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; s.playbackRate.value = rate; s.loop = loop; g.gain.value = vol; s.connect(g); g.connect(out); s.start(this.c.currentTime + when); return { s, g, stop: (t = .1) => { try { g.gain.setTargetAtTime(0, this.c.currentTime, t / 3); s.stop(this.c.currentTime + t * 2); } catch { } } }; }
  sfx(k, vol = 1, rate = 1, when = 0) { return this.src(k, this.fx, { vol, rate: rate * (.97 + Math.random() * .06), when }); }
  loop(k, vol = 1, rate = 1) { this.loops[k]?.stop(); return this.loops[k] = this.src(k, this.fx, { vol, rate, loop: true }); }
  unloop(k, t = .3) { this.loops[k]?.stop(t); delete this.loops[k]; }
  music(k, { fade = .4, loop = true, vol = 1 } = {}) { if (this.cur === k) return; this.now?.stop(fade); this.cur = k; this.now = k ? this.src('m_' + k, this.duck, { vol, loop }) : null; }
  len(k) { return LINE[k] ?? 0; }
  say(k) { const d = this.len(k); this.line = d ? { t0: performance.now(), d } : null; return d; }
  hush() { this.line = null; }
  // 0 closed, 1 half, 2 wide
  get mouth() { const l = this.line; if (!l) return 0; const t = (performance.now() - l.t0) / 1000; if (t > l.d - .12) return 0; const n = Math.floor(t * 9), r = Math.abs(Math.sin(n * 12.9898 + l.d * 78.233) * 43758.5453) % 1; return n % 7 === 6 ? 0 : r < .22 ? 0 : r < .6 ? 1 : 2; }
}
export const A = new Audio();
