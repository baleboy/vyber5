// Overlay: dialogue, cut-ins with giant lettering, timing rings, battle HUD & menus.
import { circle, HUD } from './hud.js';
import { clamp, lerp, ease, mulberry } from './engine.js';
import { A } from './audio.js';
import { AUTO, rnd } from './core.js';
const el = (c, h = '', p) => { const d = document.createElement('div'); d.className = c; d.innerHTML = h; p?.append(d); return d; };
export const IMG = {};
export async function loadImages(list, onp) { let n = 0; await Promise.all(list.map(k => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => { onp?.(++n / list.length); r(); }; i.src = `vyber5-ep14/assets/img/${k}.webp`; IMG[k] = i; }))); }
export const CAST = {
  riki: { n: 'Takeshi', jp: '轟タケシ', img: 'riki' }, pilot: { n: 'Takeshi', jp: '轟タケシ', img: 'pilot' }, grit: { n: 'Takeshi', jp: '轟タケシ', img: 'grit' },
  prof: { n: 'Dr. Kamiya', jp: '神谷博士', img: 'prof' }, nagisa: { n: 'Nagisa', jp: '渚', img: 'nagisa' }, nagp: { n: 'Nagisa', jp: '渚', img: 'nagp' }, goro: { n: 'Goro', jp: 'ゴロー', img: 'goro' }, villain: { n: 'General Morgas', jp: 'モルガス将軍', img: 'villain', evil: 1 },
};

// cut-in framing per cel: focus x, eyes y, shout y (fractions of the image)
const CUTF = { cutA: [.435, .50, .50], cutB: [.40, .46, .46], cutC: [.48, .47, .47], cutN: [.48, .47, .47], cutG: [.47, .47, .47], Briki: [.50, .28, .30], Bnagisa: [.54, .32, .34], Bprof: [.507, .27, .29], Bvillain: [.50, .35, .37] };
const TOUCH = () => window.INPUT?.touch, CLEAR = /^(cut|B)/;
export class UI {
  constructor(root, ink, k, input) {
    this.root = root; this.c = ink; this.g = ink.getContext('2d'); this.k = k; this.in = input; this.layers = new Set(); this.frame = 0; this.acc = 0;
    this.d = el('dlg', `<div class="bar2"></div><div class="bar"></div><div class="bar3"></div><div class="pt"><div class="f"></div><div class="g"><img><img><img></div></div><div class="who"></div><div class="txt"></div><div class="jp"></div>`, root);
    this.nar = el('nar', '', root); this.hintE = el('hint', '', root); this.skipE = el('skip', 'TAB ▸ SKIP', root); this.skipE.dataset.ui = 1; this.skipE.style.pointerEvents = 'auto'; this.skipE.onpointerdown = e => { e.stopPropagation(); this.in.press('skip'); };
    this.lh = el('lh', '<div class="n"></div><div class="s"></div>', root); this.sync = el('sync', '<div class="l"><span>LAUNCH SYNC</span><span class="v">0%</span></div><div class="t"><i style="transform:scaleX(0)"></i></div>', root);
    this.eh = el('hud ehud', '<div class="n"><small></small><span></span></div><div class="t"><u></u><i></i></div><div class="st"></div>', root);
    this.ph = el('hud phud', '<div class="n">バイバー5</div>' + [['hp', 'HP'], ['en', 'EN'], ['sp', '気合']].map(([a, b]) => `<div class="gb ${a}"><div class="k">${b}</div><div class="t"><u></u><i></i></div><div class="v"></div></div>`).join(''), root);
    this.menuE = el('menu', '', root);
    this.portrait = this.d.querySelectorAll('.pt img');
  }
  resize(w, h, px) { this.w = w; this.h = h; this.c.width = Math.round(w * px); this.c.height = Math.round(h * px); this.u = this.c.height / 100; this.root.style.setProperty('--u', h / 100 + 'px'); }
  tick(dt) {
    if (this.d.classList.contains('on') && this.cur) { const m = this.cur.talk ? A.mouth : 0; this.acc2 = (this.acc2 ?? 0) + dt; if (this.acc2 > 1 / 12) { this.acc2 = 0; this.portrait.forEach((p, i) => p.classList.toggle('on', i === m)); } }
    this.acc += dt; const g = this.g; if (this.layers.size || this.dirty) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); for (const l of this.layers) { l.t += dt; g.save(); l.draw(g, l.t, this.c.width, this.c.height, this.u); g.restore(); } this.dirty = this.layers.size > 0; }
  }
  layer(draw) { const l = { t: 0, draw }; this.layers.add(l); return { l, off: () => { this.layers.delete(l); this.dirty = true; } }; }
  // ---- dialogue: waits for the voice, or for the player to move on
  async say(who, txt, vo, { nf = false, jp = '', radio = false, min = 1.1, hold = .25, keep = false, mini = false } = {}) {
    const c = CAST[who], id = this.sayId = (this.sayId ?? 0) + 1; const d = this.d; d.classList.remove('radio', 'evil'); d.classList.toggle('nf', nf); if (radio) d.classList.add('radio'); d.classList.toggle('mini', mini || (radio && !!this.play)); if (c.evil) d.classList.add('evil');
    this.portrait.forEach((p, i) => { const s = IMG[c.img + '_' + i] ?? IMG[c.img + '_0']; if (s) p.src = s.src; p.classList.toggle('on', i === 0); }); d.querySelector('.who').innerHTML = `${c.n}<i>${c.jp}</i>`; d.querySelector('.bar3').style.width = `calc(${d.querySelector('.who').offsetWidth}px + var(--u)*9)`; d.querySelector('.txt').textContent = txt; d.querySelector('.jp').textContent = jp;
    d.classList.add('on'); const len = vo ? A.say(vo) : 0; this.cur = { talk: true }; const t0 = this.k.t, need = Math.max(min, len + hold, .5 + txt.length * .045); await this.k.until(() => this.k.t - t0 > need || (this.k.t - t0 > .35 && (this.in.hit('ok') || this.skipping))); if (id !== this.sayId) return; if (this.k.t - t0 < need) A.hush(); if (!keep) { d.classList.remove('on'); await this.k.wait(.1); }
  }
  hush() { this.d.classList.remove('on'); }
  // non-blocking radio chatter during play
  chat(who, txt, vo, o = {}) { const id = this.chatId = (this.chatId ?? 0) + 1; return this.say(who, txt, vo, { radio: true, ...o }).then(() => id === this.chatId); }
  async narrate(txt, vo, extra = .4) { this.nar.textContent = txt; this.nar.classList.add('on'); const len = Math.max(vo ? A.say(vo) : 0, txt.length * .05); const t0 = this.k.t; await this.k.until(() => this.k.t - t0 > len + extra || (this.k.t - t0 > .5 && (this.in.hit('ok') || this.skipping))); this.nar.classList.remove('on'); }
  hint(h, up) { if (h && TOUCH()) h = h.replace(/HOLD <b>SPACE<\/b>/g, '<b>TOUCH</b> &amp; HOLD').replace(/(<b>SPACE<\/b> ?)+/g, '<b>TAP</b> ').replace(/(<b>[◀▶]<\/b> ?){2,}|<b>ARROWS<\/b>/g, '<b>DRAG</b> ').replace(/MASH <b>TAP<\/b> ?/g, '<b>TAP</b> FAST ').replace(/<b>▲<\/b> (JUMP|—)/g, '<b>SWIPE UP</b> $1').replace(/<b>▲<\/b><b>▼<\/b> CHOOSE &nbsp; <b>TAP<\/b> UNLEASH!/g, '<b>TAP</b> A WEAPON'); if (h) { this.hintE.classList.toggle('up', !!up); this.hintE.innerHTML = h; this.hintE.classList.add('on'); } else this.hintE.classList.remove('on'); }
  stamp(t, cls = '', sub = '') { const s = el('stamp ' + cls, t + (sub ? `<small>${sub}</small>` : ''), this.root); setTimeout(() => s.remove(), 850); }
  launchHud(n, s) { if (n) { this.lh.querySelector('.n').textContent = n; this.lh.querySelector('.s').textContent = s; this.lh.classList.add('on'); this.sync.classList.add('on'); } else { this.lh.classList.remove('on'); this.sync.classList.remove('on'); } }
  setSync(v, pop) { if (pop) { this.sync.classList.remove('pop'); void this.sync.offsetWidth; this.sync.classList.add('pop'); } this.sync.querySelector('i').style.transform = `scaleX(${clamp(v)})`; this.sync.querySelector('.v').textContent = Math.round(clamp(v) * 100) + '%'; }

  // ---- lettering
  letter(g, ch, x, y, size, { fill = ['#ffe65a', '#ff7a14'], ex = '#8a0f18', rim = '#fff8e0', ink = '#14060e', depth = .13, font = 'Dela', w = 1, rot = false } = {}) {
    // rot: the long-vowel bar turns upright in vertical lettering; the extrusion must still fall down-right
    g.save(); if (rot) { g.translate(x, y); g.rotate(Math.PI / 2); x = y = 0; } const off = (a, b2) => rot ? [x + b2, y - a] : [x + a, y + b2];
    g.font = `${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const s = size * w, D = Math.max(3, Math.round(size * depth));
    g.strokeStyle = ink; g.lineWidth = s * .26; g.strokeText(ch, ...off(D * .7, D * .9)); g.strokeText(ch, x, y); g.strokeStyle = ex; g.lineWidth = s * .14; for (let i = D; i > 0; i -= Math.max(1, D / 8)) g.strokeText(ch, ...off(i * .7, i * .9)); g.strokeStyle = rim; g.lineWidth = s * .13; g.strokeText(ch, x, y); g.strokeStyle = ink; g.lineWidth = s * .045; g.strokeText(ch, x, y);
    const gr = rot ? g.createLinearGradient(-size * .5, 0, size * .5, 0) : g.createLinearGradient(0, y - size * .5, 0, y + size * .5); gr.addColorStop(0, fill[0]); gr.addColorStop(.5, fill[0]); gr.addColorStop(.52, fill[1]); gr.addColorStop(1, fill[1]); g.fillStyle = gr; g.fillText(ch, x, y); g.restore();
  }
  // hand-inked radial speed lines
  rays(g, W, H, cx, cy, cols, seed, { n = 90, r0 = .22, base } = {}) {
    if (base) { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, W * .7); gr.addColorStop(0, base[0]); gr.addColorStop(.35, base[1]); gr.addColorStop(1, base[2]); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    const r = mulberry(seed), R = Math.hypot(W, H); for (let i = 0; i < n; i++) { const a = r() * 6.283, w = .004 + r() ** 2 * .035, q = W * (r0 + r() * .3); g.fillStyle = cols[r() * cols.length | 0]; g.beginPath(); g.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * .8); g.lineTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R); g.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R); g.fill(); }
  }
  streaks(g, W, H, cols, seed, { n = 80, base, dir = 1 } = {}) { if (base) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, base[2]); gr.addColorStop(.5, base[1]); gr.addColorStop(1, base[2]); g.fillStyle = gr; g.fillRect(0, 0, W, H); } const r = mulberry(seed); for (let i = 0; i < n; i++) { const y = r() * H, h = (1 + r() ** 3 * 16) * H / 900, l = W * (.2 + r() * .9), x = r() * W * 1.4 - W * .3; g.fillStyle = cols[r() * cols.length | 0]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - h); g.lineTo(x + l * 1.05, y); g.lineTo(x + l, y + h); g.fill(); } }

  /* The shout: hero close-up, lip-synced, with the weapon name slamming in. Returns timing grade of the shout press. */
  async cutin({ set = 'cutA', jp, en, vo, cols, base, lines = 'rays', qte = true, dur, fill, ex, tilt = -.1, focus = [.5, .5], hold = .15, small = false }) {
    const n0 = this.seen ??= {}, again = qte && n0[en]; n0[en] = 1; const D = again ? 1.75 : dur ?? Math.min(3.0, (A.len(vo) || 2.6) - .45); this.root.classList.add('cut'); this.root.querySelectorAll('.dmg').forEach(q => q.remove()); let grade = null, gt = 0, frame = 0, seed = 1, af = 0; A.say(vo); A.sfx('whoosh', .9);
    const cols2 = jp.split('|').map(c => c.match(/!!|./gu)), total = cols2.reduce((a, c) => a + c.length, 0), target = again ? .95 : Math.min(1.45, D * .55), R0 = again ? .8 : 1.15; let slam = -1;
    const L = this.layer((g, t, W, H, u) => {
      const f = Math.floor(t * 12); if (f !== frame) { frame = f; seed = f * 7 + 3; af = Math.max(A.mouth, 0); }
      const open = ease.out(clamp(t / .16)), close = t > D ? ease.in(clamp((t - D) / .14)) : 0, k = open * (1 - close);
      // slanted full-width panel
      const hh = H * .62 * k, cy = H * .47, sl = W * .5 * Math.tan(tilt); g.save(); const quad = m => { g.beginPath(); g.moveTo(-10, cy - hh - m + -sl); g.lineTo(W + 10, cy - hh - m + sl); g.lineTo(W + 10, cy + hh + m + sl); g.lineTo(-10, cy + hh + m - sl); g.closePath(); };
      g.fillStyle = '#fff8e4'; quad(u * 1.6); g.fill(); g.fillStyle = '#14060e'; quad(u * .7); g.fill(); quad(0); g.clip();
      lines === 'rays' ? this.rays(g, W, H, W * focus[0], H * focus[1], cols, seed, { base }) : this.streaks(g, W, H, cols, seed, { base });
      // eyes first, then the camera snaps back to the full-throated shout
      const im = IMG[`${set}_${af}`] ?? IMG[`${set}_0`]; if (im?.width) { const p0 = ease.in2(clamp((t - .3) / .12)), z = lerp(1.62, 1.0, p0) + t * .014 + (af === 2 ? .012 : 0), sh = af === 2 ? u * .7 : u * .15, iw = W * 1.09 * z, ih = iw * im.height / im.width, fx = CUTF[set]?.[0] ?? .5, fy = lerp(CUTF[set]?.[1] ?? .28, CUTF[set]?.[2] ?? .46, p0), ty = lerp(.44, .3, p0); const x = clamp(W * lerp(.5, .425, p0) - iw * fx, W - iw + u, -u), y = clamp(H * ty - ih * fy, H - ih + u, -u); g.drawImage(im, x + (rnd() - .5) * sh * .8 + lerp(W * .1, 0, ease.out(clamp(t / .18))), y + (rnd() - .5) * sh, iw, ih);
        // foreground light streaks over the cel
        g.globalAlpha = .8; g.globalCompositeOperation = 'screen'; this.rays(g, W, H, W * focus[0], H * focus[1], [cols[0] + '', '#ffffff'], seed + 5, { n: 16, r0: .48 }); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      g.restore();
      // lettering
      // two upright columns, read right to left, like the title cards of the period
      let id = 0; const dir = -.055; g.save(); g.translate(W * .84, H * .44); g.transform(1, Math.tan(dir), 0, 1, 0, 0);
      cols2.forEach((col, ci) => { const size = Math.min(H * .215, H * .86 / col.length), st = size * .98, cx = ci === 0 ? W * .062 : -W * .062, y0 = -(cols2[0].length === col.length ? col.length : Math.max(cols2[0].length, 4.2)) * 0 - H * .36 + ci * H * .035 + size * .4;
        col.forEach((ch, i) => { const n = id++, ti = .16 + n * Math.min(.085, .75 / total), q = clamp((t - ti) / .13); if (q <= 0) return; if (n > slam) { slam = n; if (n % 2 === 0) A.sfx('hit', .16, 1.6); } const k2 = lerp(3.4, 1, ease.in2(q)) * (1 - close * .4), jit = q >= 1 ? u * .25 : 0; g.globalAlpha = q * (1 - close); this.letter(g, ch, cx + (rnd() - .5) * jit, y0 + i * st + (rnd() - .5) * jit, size * k2 * (ch === '!!' ? .86 : 1), { fill, ex, rot: ch === 'ー' }); }); }); g.restore();
      if (en) { const q = clamp((t - .6) / .16); if (q > 0) { g.save(); g.globalAlpha = q * (1 - close); g.font = `800 ${u * 13}px Barlow`; const fs = u * 13 * Math.min(1, W * .62 / g.measureText(en).width); g.font = `800 ${fs}px Barlow`; g.translate(W * .035 - (1 - q) * W * .3, H * .9); g.rotate(-.055); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .34; g.strokeStyle = '#14060e'; g.strokeText(en, fs * .05, fs * .06); g.strokeText(en, 0, 0); g.lineWidth = fs * .13; g.strokeStyle = ex ?? '#8a0f18'; g.strokeText(en, 0, 0); g.fillStyle = '#fff6da'; g.fillText(en, 0, 0); g.restore(); } }
      // shout ring
      if (qte && !grade && t < target + .3) this.ring(g, W * .115, H * .22, u * 7.5, t - target, R0, 'SHOUT!');
    });
    if (qte) await this.k.until(() => { gt = L.l.t; if (AUTO && !grade && gt > target - .01) { grade = 'perfect'; return true; } if (this.in.hit('ok') && gt > .3) { grade = this.grade(gt - target); return true; } if (gt > target + .3) { grade = 'miss'; return true; } return false; });
    if (qte) this.showGrade(grade, { perfect: 'BURNING SHOUT!!', good: 'GOOD SHOUT!', miss: '' }[grade]);
    await this.k.until(() => L.l.t > D + hold || this.skipping); L.off(); this.root.classList.remove('cut'); this.root.querySelectorAll('.stamp').forEach(s => s.remove()); return grade ?? 'good';
  }
  // a shout that does not stop the game: his face in a slanted strip at the side, the words beside it, and gone
  yell({ set, jp, en, dur = 1.35, cols = ['#ffffff', '#ffd23a', '#ff8a1c', '#e2231a'], base = ['#fff6c0', '#ffb01e', '#b4141c'] }) {
    A.sfx('whoosh', .8); A.sfx('power', .4); const cs = jp.split('|').map(c => c.match(/!!|./gu)); let slam = -1;
    const L = this.layer((g, t, W, H, u) => {
      if (t > dur || this.skipping) { L.off(); return; } const k = ease.out(clamp(t / .14)) * (1 - ease.in(clamp((t - dur + .16) / .16))), f = Math.floor(t * 12), pw = W * .30, x0 = -pw * 1.25 * (1 - k), sl = W * .055; g.save(); const quad = m => { g.beginPath(); g.moveTo(x0 - 20, -5); g.lineTo(x0 + pw + sl + m, -5); g.lineTo(x0 + pw - sl + m, H + 5); g.lineTo(x0 - 20, H + 5); g.closePath(); };
      g.fillStyle = '#fff8e4'; quad(u * 1.5); g.fill(); g.fillStyle = '#14060e'; quad(u * .6); g.fill(); quad(0); g.clip(); this.rays(g, W, H, x0 + pw * .5, H * .45, cols, f * 7 + 3, { base }); const im = IMG[`${set}_2`] ?? IMG[`${set}_0`]; if (im?.width) { const z = H * 1.22 / im.height * (1.05 + t * .03), cf = CUTF[set] ?? [.5, .5]; g.drawImage(im, x0 + pw * .5 - im.width * z * cf[0] + (rnd() - .5) * u * .6, H * .5 - im.height * z * cf[1] + (rnd() - .5) * u * .6, im.width * z, im.height * z); } g.restore();
      let id = 0; cs.forEach((c, ci) => { const size = H * .115; c.forEach((ch, i) => { const n = id++, q = clamp((t - .12 - n * .045) / .1); if (q <= 0) return; if (n > slam) { slam = n; if (n % 2 === 0) A.sfx('hit', .12, 1.6); } g.globalAlpha = q * k; this.letter(g, ch, pw + W * (-.012 + (ci ? 0 : .064)), H * .22 + ci * H * .05 + i * size * .98, size * lerp(2.6, 1, ease.in2(q)), { rot: ch === 'ー' }); }); }); g.globalAlpha = 1;
      const q = clamp((t - .4) / .12); if (en && q > 0) { const fs = u * 8.5; g.save(); g.globalAlpha = q * k; g.font = `800 ${fs}px Barlow`; g.translate(W * .025, H * .91); g.rotate(-.055); g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = fs * .34; g.strokeStyle = '#14060e'; g.strokeText(en, 0, 0); g.lineWidth = fs * .13; g.strokeStyle = '#8a0f18'; g.strokeText(en, 0, 0); g.fillStyle = '#fff6da'; g.fillText(en, 0, 0); g.restore(); }
    });
  }
  // three pilots, three slanted panels, one shout
  async trio({ jp, en, vo, dur }) {
    const D = dur ?? 2.7, P = [['cutG', '#ffd23a', '#3f62a4', .47, .47], ['cutA', '#fff0a0', '#e2231a', .435, .5], ['cutN', '#ffffff', '#e2627f', .48, .47]]; this.root.classList.add('cut'); let gr = null, gt = 0, slam = -1, spoke = 0; const cols2 = jp.split('|').map(c => c.match(/!!|./gu)), target = 1.45, tw = .95; A.sfx('whoosh', .9);
    const L = this.layer((g, t, W, H, u) => { const seed = Math.floor(t * 12) * 7, af = t > .8 ? A.mouth : 0, close = t > D ? ease.in(clamp((t - D) / .14)) : 0; g.fillStyle = '#14060e'; g.globalAlpha = 1 - close; g.fillRect(0, 0, W, H);
      P.forEach(([set, c0, c1, fx, fy], i) => { const q = ease.out(clamp((t - i * .16) / .16)); if (q <= 0) return; const sl = W * .07, x0 = W * i / 3 - (i ? 0 : sl), x1 = W * (i + 1) / 3 + (i === 2 ? sl : 0), dy = (1 - q) * H * (i % 2 ? -1 : 1), g0 = u * .7; g.save(); g.translate(0, dy); g.beginPath(); g.moveTo(x0 + sl + g0, -2); g.lineTo(x1 + sl - g0, -2); g.lineTo(x1 - sl - g0, H + 2); g.lineTo(x0 - sl + g0, H + 2); g.closePath(); g.fillStyle = '#fff8e4'; g.fill(); g.clip(); const cx = (x0 + x1) / 2; this.rays(g, W, H, cx, H * .42, ['#ffffff', c0, c1], seed + i, { base: [c0, c1, '#1a0818'], n: 70 }); const im = IMG[`${set}_${af}`] ?? IMG[`${set}_0`]; if (im?.width) { const s = H * 1.24 / im.height * (1.12 - .12 * ease.out(clamp((t - i * .16) / .4)) + t * .012), sh = af === 2 ? u * .5 : 0; g.drawImage(im, cx - im.width * s * fx + (rnd() - .5) * sh, H * .43 - im.height * s * fy + (rnd() - .5) * sh, im.width * s, im.height * s); } g.restore(); });
      let id = 0; cols2.forEach((col, ci) => { const size = Math.min(H * .2, W * .92 / col.length); col.forEach((ch, i) => { const n = id++, q = clamp((t - tw - n * .06) / .12); if (q <= 0) return; if (n > slam) { slam = n; if (n % 2 === 0) A.sfx('hit', .16, 1.6); } g.globalAlpha = q * (1 - close); this.letter(g, ch, W * .5 + (i - (col.length - 1) / 2) * size * .95 + (ci ? 1 : -1) * W * .03, H * (.66 + ci * .19) - i * u * .7, size * lerp(3, 1, ease.in2(q)), { fill: ['#ffffff', '#ffd23a'], ex: '#b01018' }); }); }); g.globalAlpha = 1; if (!gr && t < target + .3) this.ring(g, W * .345, H * .13, u * 6.4, t - target, 1.15, 'SHOUT!'); });
    await this.k.until(() => { gt = L.l.t; if (!spoke && gt > tw - .1) { spoke = 1; A.say(vo); } if (this.skipping) { gr = 'good'; return true; } if (AUTO && gt > target - .01) { gr = 'perfect'; return true; } if (this.in.hit('ok') && gt > .4) { gr = this.grade(gt - target); return true; } if (gt > target + .3) { gr = 'miss'; return true; } return false; }); this.showGrade(gr, { perfect: 'THREE HEARTS AS ONE!!', good: 'GOOD SHOUT!', miss: '' }[gr]);
    await this.k.until(() => L.l.t > D + .15 || this.skipping); L.off(); this.root.classList.remove('cut'); this.root.querySelectorAll('.stamp').forEach(s => s.remove()); return gr;
  }
  grade(dt) { const a = Math.abs(dt); return a < .085 ? 'perfect' : a < .22 ? 'good' : 'miss'; }
  showGrade(gr, txt) { if (gr === 'perfect') { this.stamp(txt || 'PERFECT!!', 'perfect'); A.sfx('perfect', .9); } else if (gr === 'good') { this.stamp(txt || 'GOOD!'); A.sfx('ok', .9); } else { if (txt !== '') this.stamp(txt || 'MISS...', 'miss'); A.sfx('bad', .5); } }
  ring(g, x, y, r, dt, lead, label, key) {
    const k = clamp(-dt / lead, 0, 1), rr = r * (1 + k * 2.4), hot = Math.abs(dt) < .1; g.save(); g.translate(x, y); g.lineCap = 'round'; g.fillStyle = hot ? 'rgba(255,216,104,.5)' : 'rgba(20,10,34,.42)'; g.beginPath(); g.arc(0, 0, r * .9, 0, 7); g.fill(); circle(g, 0, 0, r, r * .07, HUD.white); circle(g, 0, 0, rr, r * .09, hot ? HUD.white : HUD.amber, 1.2); g.fillStyle = '#fff'; g.font = `800 ${r * .5}px Barlow`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (key === 'up') { g.beginPath(); g.moveTo(0, -r * .5); g.lineTo(r * .46, r * .06); g.lineTo(r * .18, r * .06); g.lineTo(r * .18, r * .48); g.lineTo(-r * .18, r * .48); g.lineTo(-r * .18, r * .06); g.lineTo(-r * .46, r * .06); g.fill(); } else g.fillText(TOUCH() ? 'TAP' : 'SPACE', -r * .02, r * .03); if (label) { g.font = `800 ${r * .55}px Barlow`; g.lineJoin = 'round'; g.lineWidth = r * .2; g.strokeStyle = '#14060e'; g.strokeText(label, 0, r * 1.75); g.fillStyle = '#ffc917'; g.fillText(label, 0, r * 1.75); } g.restore();
  }
  // stand-alone timing prompt; resolves to grade + offset
  async timing(lead, { x = .5, y = .5, size = 8.5, label = '', early = .45 } = {}) {
    let g0 = null; const L = this.layer((g, t, W, H, u) => { if (!g0) this.ring(g, W * x, H * y, u * size, t - lead, lead, label); }); await this.k.until(() => { const t = L.l.t; if (AUTO && t > lead - .012) { g0 = 'perfect'; return true; } if (this.in.hit('ok') && t > lead - early - .3) { g0 = this.grade(t - lead); return true; } if (t > lead + .25) { g0 = 'miss'; return true; } return false; }); L.off(); return g0;
  }
  // full-frame illustrated insert (eyes, crowd...)
  insert(set, { cols = ['#ffb020', '#ff5a10'], pan = [0, 0], z = [1.05, 1.15], dur = 2, tint, band = null, char = null, at = 0, x = .64, oy = 0, rays = null } = {}) {
    let fr = 0, m = 0; const L = this.layer((g, t, W, H, u) => { const f = Math.floor(t * 12); if (f !== fr) { fr = f; m = A.mouth; } const im = IMG[`${set}_${m}`] ?? IMG[`${set}_0`]; if (!im?.width) return; const k = clamp(t / dur), zz = lerp(z[0], z[1], k); if (band) { const o = ease.out(clamp(t / .14)); g.beginPath(); const c = H * band[0], h = H * band[1] * o; g.moveTo(0, c - h + u * 4); g.lineTo(W, c - h - u * 4); g.lineTo(W, c + h - u * 4); g.lineTo(0, c + h + u * 4); g.closePath(); g.fillStyle = '#fff8e0'; g.strokeStyle = '#fff8e0'; g.lineWidth = u * 1.6; g.stroke(); g.clip(); } if (CLEAR.test(set)) { const gr = g.createRadialGradient(W * .5, H * .4, 0, W * .5, H * .4, W * .7); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H); if (rays) this.rays(g, W, H, W * .5, H * .45, rays, Math.floor(t * 12) + 5, { n: 50 }); } const s = Math.max(W / im.width, H / im.height) * zz, w = im.width * s, h = im.height * s; g.drawImage(im, (W - w) / 2 + lerp(pan[0], 0, k) * W, clamp((H - h) / 2 + (lerp(pan[1], 0, k) + oy) * H, H - h, 0), w, h);
      // cel of the speaker over the painted background
      const L0 = L.l ?? L, C = L0.char ?? (char ? (L0.char = { set: char, x: 0 }) : null); if (C && t > at) { C.t0 ??= t; const ci = IMG[`${C.set}_${m}`] ?? IMG[`${C.set}_0`], q = ease.out(clamp((t - C.t0) / .16)); if (ci?.width) { { const s2 = Math.max(W / ci.width, H / ci.height) * (1.02 + (t - C.t0) * .010), j = m === 2 ? u * .25 : 0; g.drawImage(ci, (W - ci.width * s2) / 2 + (Math.random() - .5) * j + (C.x ?? 0) * W * (1 - q), (H - ci.height * s2) / 2 + (1 - q) * H * .1, ci.width * s2, ci.height * s2); } } } if (tint) { g.globalCompositeOperation = 'overlay'; g.fillStyle = tint; g.fillRect(0, 0, W, H); } }); L.show = (set, x) => { (L.l ?? L).char = { set, x }; }; return L;
  }
  // ---- battle
  dmg(p, v, cls = '', sub = '') { const d = el('dmg ' + cls, `${v}${sub ? `<small>${sub}</small>` : ''}`, this.root); d.style.left = p[0] * 100 + '%'; d.style.top = p[1] * 100 + '%'; setTimeout(() => d.remove(), 1100); }
  banner(jp, en) { const b = el('ban', `<div class="b"></div><div class="n">${jp}</div><div class="e">${en}</div>`, this.root); return () => b.remove(); }
  hud(on) { this.eh.classList.toggle('on', on); this.ph.classList.toggle('on', on); }
  setP(s) { for (const [k, m] of [['hp', s.hpM], ['en', 100], ['sp', 100]]) { const b = this.ph.querySelector('.' + k), r = clamp(s[k] / m); b.querySelector('i').style.transform = b.querySelector('u').style.transform = `scaleX(${r})`; b.querySelector('.v').textContent = Math.max(0, Math.round(s[k])); b.classList.toggle('full', k === 'sp' && r >= 1); } }
  setE(s) { this.eh.querySelector('.n small').textContent = s.en_; this.eh.querySelector('.n span').textContent = s.jp; const r = clamp(s.hp / s.hpM); this.eh.querySelector('i').style.transform = this.eh.querySelector('u').style.transform = `scaleX(${r})`; this.eh.querySelector('.st').innerHTML = s.note ?? ''; }
  async menu(title, items, pick) {
    const m = this.menuE; let i = items.findIndex(x => !x.no && !x.lock); m.classList.toggle('many', items.length > 6); m.innerHTML = `<div class="hd">${title}</div>` + items.map((x, j) => `<div class="it ${x.no ? 'no' : ''} ${x.lock ? 'lock no' : ''} ${x.fin ? 'fin' : ''} ${x.call ? 'call ' + x.call : ''}" data-ui data-i="${j}" style="animation-delay:${j * .035}s"><div class="bg2"></div><div class="bg"></div><div class="nm">${x.jp}</div><div class="en">${x.en}</div>${x.cost ? `<div class="co"><small>EN</small>${x.cost}</div>` : x.sp ? `<div class="co sp"><small>気合</small>${x.sp}</div>` : x.call ? `<div class="co cl"><small>${x.cd ? 'WAIT' : 'CALL'}</small>${x.cd || '!'}</div>` : ''}</div>`).join('') + '<div class="desc"></div>';
    const els = [...m.querySelectorAll('.it')], de = m.querySelector('.desc'); const sel = j => { i = j; els.forEach((e, q) => e.classList.toggle('sel', q === i)); de.innerHTML = items[i].desc; }; if (!this.ptr) { this.ptr = { x: -1, y: -1 }; addEventListener('pointermove', ev => { this.ptr.x = ev.clientX; this.ptr.y = ev.clientY; }); }
    m.classList.add('on'); de.style.minHeight = ''; { let h = 0; for (const x of items) { de.innerHTML = x.desc; h = Math.max(h, de.offsetHeight); } de.style.minHeight = h + 'px'; } sel(i); let done = null; /* room for the longest text */ els.forEach(e => { e.onpointermove = ev => { const P = this.ptr; if (P && P.x === ev.clientX && P.y === ev.clientY) return; /* the list moved, not the pointer */ if (+e.dataset.i !== i) { sel(+e.dataset.i); A.sfx('cursor', .5); } }; e.onpointerdown = ev => { ev.stopPropagation(); sel(+e.dataset.i); this.in.press('ok'); }; });
    const t0 = this.k.t; await this.k.until(() => { if (this.in.hit('down')) { sel((i + 1) % items.length); A.sfx('cursor', .5); } if (this.in.hit('up')) { sel((i + items.length - 1) % items.length); A.sfx('cursor', .5); } if (AUTO && this.k.t - t0 > 1.3) { sel(pick?.() ?? i); done = i; return true; } if (this.in.hit('ok') && this.k.t - t0 > .25) { if (items[i].no || items[i].lock) { A.sfx('bad', .6); return false; } done = i; return true; } return false; }); A.sfx('ok', .8); m.classList.remove('on'); return items[done];
  }
}
