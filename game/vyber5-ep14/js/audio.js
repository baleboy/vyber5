// Audio: looping score, effects, and dialogue with an envelope follower for lip flaps.
const SFX = ['boom_s', 'boom_l', 'hit', 'clang', 'step', 'clunk', 'dock', 'whoosh', 'swing', 'jet', 'ignite', 'launch', 'servo', 'beam', 'charge', 'thunder', 'rocket', 'slash', 'sword', 'eyes', 'cursor', 'ok', 'bad', 'ring', 'perfect', 'alarm', 'laser', 'roar', 'wind', 'power', 'splash', 'acid', 'crowd', 'shield'];
const BGM = ['theme', 'final', 'alert', 'launch', 'battle', 'crisis', 'ending', 'titlecard'];
const VO = ['n1', 'n2', 'n3', 'n4', 'v1', 'v2', 'v3', 'v4', 'v5', 'o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7', 'p1', 'p2', 'p3', 'k1', 't1', 'a1', 'a2', 'a3', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8', 'h9', 'h10', 'h11', 'h12', 'h12b', 'h12c', 'h12d', 'h12e', 'h13', 'h14', 'h14b', 'h15', 'h16', 'h17', 'h20', 'h21', 'h22', 'h23', 'h24', 'o8', 'o9', 'o10', 'o11', 'o12', 'o13', 'o14', 'o15', 'o16', 'o17', 'p4', 'p5', 'k2', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'a4', 'o18', 'o19', 'v6'];
class Audio {
  constructor() { this.buf = {}; this.loops = {}; this.voLevel = 0; }
  init() {
    if (this.c) return; const c = this.c = new (window.AudioContext || window.webkitAudioContext)();
    this.master = c.createGain(); this.master.gain.value = .9; const lim = c.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .18; this.master.connect(lim); lim.connect(c.destination);
    const b = v => { const g = c.createGain(); g.gain.value = v; g.connect(this.master); return g; }; this.mus = b(.5); this.duck = c.createGain(); this.duck.connect(this.mus); this.fx = b(.62); this.vo = b(1.15);
    this.an = c.createAnalyser(); this.an.fftSize = 512; this.vo.connect(this.an); this.ad = new Float32Array(512);
  }
  resume() { this.init(); if (this.c.state !== 'running') this.c.resume(); }
  async load(onp) {
    this.init(); const all = [...SFX.map(n => ['sfx/' + n, n]), ...BGM.map(n => ['bgm/' + n, 'm_' + n]), ...VO.map(n => ['vo/' + n, 'v_' + n])]; let d = 0;
    await Promise.all(all.map(async ([p, k]) => { try { const r = await fetch('vyber5-ep14/assets/audio/' + p + '.ogg'); this.buf[k] = await this.c.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('audio', p, e.message); } onp?.(++d / all.length); }));
  }
  src(k, out, { vol = 1, rate = 1, loop = false, when = 0 } = {}) { const b = this.buf[k]; if (!b || !this.c) return null; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; s.playbackRate.value = rate; s.loop = loop; g.gain.value = vol; s.connect(g); g.connect(out); s.start(this.c.currentTime + when); return { s, g, stop: (t = .1) => { try { g.gain.setTargetAtTime(0, this.c.currentTime, t / 3); s.stop(this.c.currentTime + t * 2); } catch { } } }; }
  sfx(k, vol = 1, rate = 1, when = 0) { return this.src(k, this.fx, { vol, rate: rate * (.97 + Math.random() * .06), when }); }
  loop(k, vol = 1, rate = 1) { this.loops[k]?.stop(); return this.loops[k] = this.src(k, this.fx, { vol, rate, loop: true }); }
  unloop(k, t = .3) { this.loops[k]?.stop(t); delete this.loops[k]; }
  music(k, { fade = .4, loop = true, vol = 1 } = {}) { if (this.cur === k) return; this.now?.stop(fade); this.cur = k; this.now = k ? this.src('m_' + k, this.duck, { vol, loop }) : null; }
  say(k) { this.voice?.stop(.05); this.voice = this.src('v_' + k, this.vo); const d = this.buf['v_' + k]?.duration ?? 0; if (this.c && d) { const t = this.c.currentTime, g = this.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(.5, t, .06); g.setTargetAtTime(1, t + d, .25); } return d; }
  hush() { this.voice?.stop(.05); this.voice = null; if (this.c) { const g = this.duck.gain; g.cancelScheduledValues(this.c.currentTime); g.setTargetAtTime(1, this.c.currentTime, .2); } }
  tick() { if (!this.an) return; this.an.getFloatTimeDomainData(this.ad); let s = 0; for (const v of this.ad) s += v * v; this.voLevel = Math.max(Math.sqrt(s / 512) * 4, this.voLevel * .72); }
  // 0 closed, 1 half, 2 wide
  get mouth() { return this.voLevel > .55 ? 2 : this.voLevel > .14 ? 1 : 0; }
}
export const A = new Audio();
