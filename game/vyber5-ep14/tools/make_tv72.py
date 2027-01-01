"""Sound effects in the manner of early-70s robot shows: oscillators, filtered noise and struck metal, then tape and a spring echo.
Everything is synthesised here; nothing is sampled. usage: python tools/make_tv72.py [OUT_DIR]   (numpy, scipy, soundfile)"""
import sys, pathlib, numpy as np, scipy.signal as sg, soundfile as sf
SR = 32000; R = np.random.default_rng(72); PI2 = 2 * np.pi
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parents[1] / 'assets/audio/tv72'; out.mkdir(parents=True, exist_ok=True)
T = lambda d: np.arange(int(d * SR)) / SR
def curve(d, *pts, log=False):  # breakpoints (time, value)
    t, v = zip(*pts); y = np.interp(T(d), t, np.log(v) if log else v); return np.exp(y) if log else y
def bp(x, lo, hi, o=2): return sg.sosfilt(sg.butter(o, [max(lo, 20), min(hi, SR * .49)], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sg.sosfilt(sg.butter(o, f, fs=SR, output='sos'), x)
def noise(d): return R.standard_normal(int(d * SR))
def osc(f, kind='sin', d=None):
    f = np.full(int(d * SR), float(f)) if np.isscalar(f) else f; p = np.cumsum(f) / SR
    return {'sin': lambda: np.sin(PI2 * p), 'saw': lambda: 2 * (p % 1) - 1, 'sq': lambda: np.sign(np.sin(PI2 * p)), 'tri': lambda: 2 * np.abs(2 * (p % 1) - 1) - 1}[kind]()
def moving(x, f, q=6):  # resonant band-pass whose centre follows f (state variable filter)
    lo = bd = 0.; y = np.empty_like(x); F = 2 * np.sin(np.pi * np.clip(f, 30, SR * .16) / SR); d = 1 / q
    for i in range(len(x)): lo += F[i] * bd; hi = x[i] - lo - d * bd; bd += F[i] * hi; y[i] = bd
    return y * d ** .5
def metal(d, base, n=14, dec=.5, hi=2.7, seed=0):  # a struck plate: inharmonic partials, the high ones die first
    r = np.random.default_rng(seed); t = T(d); y = np.zeros_like(t)
    for i in range(n): f = base * (1 + i * hi / n + r.random() * .4) ** 1.35; y += np.sin(PI2 * f * t * (1 + .002 * np.sin(PI2 * 5 * t)) + r.random() * 6) * np.exp(-t / (dec * (.35 + r.random()) / (1 + i * .09))) / (1 + i * .12)
    return y / n ** .5
def put(y, x, at, g=1.):
    i = int(at * SR); n = min(len(x), len(y) - i)
    if n > 0: y[i:i + n] += x[:n] * g
    return y
def spring(d=1.1, seed=3):  # two coiled springs: every bounce is a falling chirp
    r = np.random.default_rng(seed); ir = np.zeros(int(d * SR))
    for gap, g in ((.037, 1), (.047, .8)):
        for k in range(1, int(d / gap)):
            L = .012 + k * .004; c = np.sin(PI2 * np.cumsum(np.geomspace(4200, 260, int(L * SR))) / SR) * np.hanning(int(L * SR)); put(ir, c, k * gap + r.random() * .002, g * (-1) ** k * np.exp(-k * gap * 3.6))
    return ir / np.sqrt((ir ** 2).sum())
SPR = spring()
def tape(x, wet=.25, drive=1.8, lo=70, hi=7200, tail=.7, gain=.89, fade=.16):
    x = np.concatenate([x, np.zeros(int(tail * SR))]); x = x / (np.abs(x).max() + 1e-9)
    w = sg.fftconvolve(x, SPR)[:len(x)]; x = x + wet * w / (np.abs(w).max() + 1e-9); t = np.arange(len(x)) / SR
    x = np.interp(t + .0006 * np.sin(PI2 * 1.1 * t) + .00012 * np.sin(PI2 * 7.3 * t), t, x); x = np.tanh(x * drive) / np.tanh(drive); x = bp(x, lo, hi, 2); x += bp(R.standard_normal(len(x)), 900, 5000) * .0016
    n = int(fade * SR); x[-n:] *= np.linspace(1, 0, n); return x / np.abs(x).max() * gain
def loop(x, cross=.25):  # make the end run into the beginning
    n = int(cross * SR); a = x[:-n].copy(); w = np.linspace(0, 1, n); a[:n] = a[:n] * np.sqrt(w) + x[-n:] * np.sqrt(1 - w); return a
def save(name, x): x = np.clip(x, -1, 1); sf.write(out / f'{name}.ogg', x, SR, format='OGG', subtype='VORBIS'); print(f'{name:9s} {len(x) / SR:5.2f} s')
exp = lambda d, k: np.exp(-T(d) / k)

# --- weight: a foot the size of a bus, then the armour settling on it
def stomp(deep=1.):
    d = .8; y = osc(curve(d, (0, 120 * deep), (.05, 62 * deep), (.5, 38 * deep)), 'sin') * exp(d, .13) * 1.5; put(y, lp(noise(.18), 500) * exp(.18, .04), 0, 2.2)
    put(y, metal(.6, 310 * deep, 12, .12, seed=5), .012, .55); put(y, bp(noise(.3), 1000, 3800) * exp(.3, .07), .05, .3); put(y, metal(.35, 620 * deep, 8, .08, seed=9), .17, .22); return y
save('stomp', tape(stomp(), .22, 2.2)); save('stompb', tape(stomp(.72), .3, 2.6))
# --- menace: a slow groan of metal; a harsh band between 1 and 4 kHz that swells and sags
d = 2.6; n = noise(d); g = moving(n, curve(d, (0, 900), (.7, 2100), (1.5, 1500), (2.2, 2600), (d, 1200)), 9) + .7 * moving(n, curve(d, (0, 1700), (1, 3300), (1.9, 2300), (d, 3000)), 12); stick = .55 + .45 * np.sign(np.sin(PI2 * np.cumsum(curve(d, (0, 17), (1, 34), (1.8, 21), (d, 40))) / SR)); stick = lp(stick, 120)
g = g * stick * curve(d, (0, 0), (.3, .9), (1.2, .7), (1.7, 1), (d, 0)); g += .25 * osc(curve(d, (0, 150), (1, 205), (d, 120)), 'saw') * stick * curve(d, (0, 0), (.4, 1), (d, 0)); save('groan', tape(g, .35, 1.6))
# --- eyes: the rising glassy gleam
d = .95; f = curve(d, (0, 700), (.22, 2500), (d, 2950), log=True) * (1 + .018 * np.sin(PI2 * 13 * T(d))); save('gleam', tape((osc(f) + .5 * osc(f * 1.505) + .25 * osc(f * 2.76)) * (.75 + .25 * np.sin(PI2 * 27 * T(d))) * curve(d, (0, 0), (.05, 1), (.3, .8), (d, 0)), .5, 1.2, tail=1))
# --- launch: a thump, then a tearing sweep that falls away with the roar behind it
def launch(hi=1900, lo=130):
    d = 1.25; y = osc(curve(d, (0, 190), (.07, 60), (d, 42))) * exp(d, .12) * 1.6; f = curve(d, (0, lo * 2), (.07, hi), (.5, hi * .36), (d, lo), log=True); s = osc(f, 'saw') * .6 + osc(f * 1.01, 'sq') * .3; y += lp(s, 3600) * (.6 + .4 * np.sin(PI2 * 46 * T(d))) * curve(d, (0, 0), (.03, .8), (.5, .4), (d, 0)); y += bp(noise(d), 300, 3600) * curve(d, (0, .2), (.05, .9), (.4, .55), (d, 0)) * .8; return y
save('launch', tape(launch(), .4, 2.1)); save('knuckle', tape(launch(2600, 180), .45, 2.3))
# --- flight: flame that flutters (loop)
d = 2.2; t = T(d); y = bp(noise(d), 180, 1500) * (.65 + .35 * np.sin(PI2 * 23 * t + 2 * np.sin(PI2 * 3.1 * t))) + .5 * moving(noise(d), 1500 + 500 * np.sin(PI2 * 1.9 * t), 4) + .16 * osc(118 + 7 * np.sin(PI2 * 2.3 * t), 'saw'); save('fly', loop(tape(y, .15, 1.9, tail=.0, fade=.001)))
# --- it goes past the ear
d = .75; f = curve(d, (0, 980), (.3, 900), (.42, 430), (d, 330)); y = (lp(osc(f, 'saw') * .5 + osc(f * .5, 'saw') * .4, 2600) + 1.1 * moving(noise(d), f * 2.1, 3)) * curve(d, (0, 0), (.28, .55), (.36, 1), (.5, .5), (d, 0)); save('pass', tape(y, .3, 1.8))
# --- steel on steel
def clang(b=520, s=1): d = 1.3; y = metal(d, b, 18, .42, seed=s) * 1.1; put(y, lp(noise(.12), 900) * exp(.12, .03), 0, 1.6); put(y, osc(curve(.25, (0, 170), (.25, 60))) * exp(.25, .07), 0, 1.2); put(y, bp(noise(.08), 1500, 6500) * exp(.08, .015), 0, .9); return y
save('clang', tape(clang(), .4, 2.4)); save('clamp', tape(put(put(np.zeros(int(1.5 * SR)), clang(760, 4), 0), clang(430, 6), .085, .9), .35, 2.8)); save('bounce', tape(clang(940, 8), .45, 2.0))
# --- the grip: steel being pressed out of shape (loop), and the ratchet when it lets go for a moment
d = 2.4; pulses = np.zeros(int(d * SR)); at = .0
while at < d - .03: put(pulses, bp(noise(.03), 700, 5200) * exp(.03, .006), at, .5 + R.random()); at += R.uniform(.018, .06)
y = moving(pulses + .25 * noise(d) * 1, 1250 + 450 * np.sin(PI2 * .9 * T(d)) + 120 * np.sin(PI2 * 7 * T(d)), 11) + .6 * moving(pulses, 2700 + 300 * np.sin(PI2 * 1.3 * T(d) + 1), 14) + .12 * osc(88 + 5 * np.sin(PI2 * 1.7 * T(d)), 'saw'); save('squeeze', loop(tape(y, .25, 2.2, tail=0, fade=.001)))
d = .5; y = np.zeros(int(d * SR))
for i in range(6): put(y, metal(.12, 900 - i * 60, 6, .03, seed=20 + i) + bp(noise(.12), 1500, 5000) * exp(.12, .008), .02 + i * .055, 1 - i * .1)
save('ratchet', tape(y, .2, 1.8, tail=.3))
# --- torn loose: a long rip, snapping cables
d = 1.1; y = moving(noise(d), curve(d, (0, 700), (.35, 1900), (.5, 3400), (d, 900)), 3) * (.5 + .5 * np.sign(np.sin(PI2 * np.cumsum(curve(d, (0, 28), (.5, 95), (d, 40))) / SR))) * curve(d, (0, .2), (.45, 1), (.55, .6), (d, 0)); y += .5 * osc(curve(d, (0, 240), (.5, 560), (d, 150)), 'saw') * curve(d, (0, .1), (.45, .8), (.6, .2), (d, 0))
for a in (.47, .53, .62, .76): put(y, bp(noise(.07), 2000, 7000) * exp(.07, .012), a, 1.3)
put(y, clang(480, 11), .5, .9); save('tear', tape(y, .35, 2.6))
# --- the beast: a growl under tape speed, and the breath before the fire
def roar(d, lo, hi, seed): t = T(d); f = curve(d, (0, lo), (.18 * d, hi), (.6 * d, hi * .82), (d, lo * .7)) * (1 + .05 * np.sin(PI2 * 6.1 * t)); m = np.sin(PI2 * np.cumsum(f * .497) / SR); s = np.tanh(3 * (osc(f * (1 + .35 * m), 'saw') + .6 * osc(f * 1.52, 'sq'))); b = bp(s, 220, 900) + .8 * moving(s, curve(d, (0, 700), (.3 * d, 1700), (d, 800)), 4) + .35 * bp(noise(d), 800, 3600) * (.5 + .5 * m); return b * curve(d, (0, 0), (.06, 1), (.7 * d, .8), (d, 0))
save('roar', tape(roar(1.9, 70, 168, 1), .5, 2.6, tail=1)); save('growl', tape(roar(.55, 62, 96, 2), .3, 2.4, tail=.4))
d = .8; y = moving(noise(d), curve(d, (0, 420), (d, 2300), log=True), 5) * curve(d, (0, .1), (d * .92, 1), (d, 0)) + .35 * osc(curve(d, (0, 90), (d, 380), log=True), 'saw') * curve(d, (0, 0), (d * .9, 1), (d, 0)); save('breath', tape(y, .25, 2, tail=.35))
d = 1.0; y = bp(noise(d), 120, 2400) * curve(d, (0, 1), (.15, .9), (d, 0)) + .6 * osc(curve(d, (0, 420), (.25, 120), (d, 60), log=True), 'saw') * curve(d, (0, 1), (d, 0)); save('spit', tape(y, .4, 2.6))
# --- the end of it: a dull blow inside the skull, cracks running, everything going at once
d = .5; y = osc(curve(d, (0, 240), (.06, 85), (d, 45))) * exp(d, .09) * 1.4; put(y, lp(noise(.2), 1300) * exp(.2, .05), 0, 1.3); put(y, metal(.3, 380, 8, .05, seed=31), 0, .5); save('skull', tape(y, .12, 2.8, tail=.25))
d = 1.1; y = np.zeros(int(d * SR)); at = .0; gap = .12
while at < d - .06: L = .05; put(y, bp(noise(L), R.uniform(700, 1600), R.uniform(3000, 6500)) * exp(L, R.uniform(.004, .014)), at, R.uniform(.5, 1.2)); put(y, metal(.06, R.uniform(700, 1900), 4, .02, seed=int(at * 1e4)), at, .5); at += gap * R.uniform(.5, 1.3); gap = max(.016, gap * .9)
y += moving(noise(d), curve(d, (0, 500), (d, 1500)), 8) * curve(d, (0, 0), (d, .5)); save('crack', tape(y, .25, 2.2, tail=.25))
d = 3.2; y = lp(noise(d), 260, 2) * exp(d, .75) * 3 + bp(noise(d), 200, 2200) * exp(d, .42) * 1.3; y += osc(curve(d, (0, 110), (.15, 46), (d, 30))) * exp(d, .5) * 1.4
for a, q in ((.0, 1.2), (.16, .8), (.3, .9), (.52, .6), (.78, .45)): put(y, lp(noise(.5), 1500) * exp(.5, .08), a, q * 1.6); put(y, bp(noise(.25), 1200, 6000) * exp(.25, .03), a, q * .7)
for i in range(16): put(y, metal(.4, R.uniform(300, 1500), 6, .07, seed=50 + i), .5 + i * .11 + R.random() * .08, .28 * (1 - i / 20))
save('blast', tape(y, .3, 3.4, lo=45, tail=.8))
d = .9; y = np.zeros(int(d * SR))
for i in range(26): put(y, bp(noise(.05), 800, 5600) * exp(.05, .01) + .6 * metal(.05, R.uniform(600, 2200), 4, .015, seed=90 + i), .02 + (i / 26) ** 1.5 * .55, 1.1 - i * .03)
put(y, stomp(), 0, 1.1); save('crush', tape(y, .22, 2.8))
# --- joints, an arm coming up, and the fist locking home
d = .5; f = curve(d, (0, 190), (.1, 410), (.38, 430), (d, 240)); save('servo', tape((lp(osc(f, 'saw'), 2400) + .4 * osc(f * 2.01, 'sq') * .5) * curve(d, (0, 0), (.04, .8), (.4, .7), (d, 0)) + .2 * bp(noise(d), 1500, 4000), .2, 1.6, tail=.3))
d = .9; y = np.zeros(int(d * SR)); put(y, clang(330, 41)[:int(.7 * SR)], .0, 1); put(y, clang(900, 42)[:int(.3 * SR)], .13, .45); save('lock', tape(y, .25, 2.2))
