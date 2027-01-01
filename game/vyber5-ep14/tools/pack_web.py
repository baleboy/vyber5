"""Copy the game for a web page / phone: sound as MP3 (older iPhones cannot decode Ogg) in one file, sounds.bin, model without the .gz name, no viewers.
usage: python tools/pack_web.py OUT_DIR [PAGE.html]    (needs the soundfile package; PAGE packs a test bench such as finalelab.html as the index)"""
import sys, shutil, re, io, json, pathlib, soundfile as sf
src = pathlib.Path(__file__).resolve().parents[2]; out = pathlib.Path(sys.argv[1]).resolve(); g = 'vyber5-ep14'
assert src not in out.parents and out != src, 'choose a folder outside the game'
assert not out.exists() or not any(out.iterdir()), 'folder is not empty'
page = sys.argv[2] if len(sys.argv) > 2 else 'index.html'
SKIP = {'beastview.js', 'docktest.js', 'humanview.js', 'robotview.js', 'teamview.js', 'human_build.js'} | ({'finalelab.js', 'standoff.js', 'dayfight.js', 'fx72.js'} - {'finalelab.html': {'finalelab.js', 'standoff.js'}, 'dayfight.html': {'dayfight.js', 'fx72.js'}}.get(page, set()))
DAY = page == 'dayfight.html'; ART = None if page in ('index.html', 'finale.html') else r'cutC_' if DAY else r'(nagp|goro|riki)_|sky_red'
snd, idx = bytearray(), {}
def cp(a, b): b.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(a, b)
for f in (src / g).rglob('*'):
    if not f.is_file(): continue
    r = f.relative_to(src); s = f.suffix
    if 'tools' in r.parts or f.name in SKIP or f.name.startswith(('.', 'ref_')): continue
    if ART and s == '.webp' and not re.match(ART, f.name): continue
    if s == '.ogg' and ('tv72' in r.parts) != DAY and not (DAY and ('sfx' in r.parts or f.stem in ('battle', 'ending'))): continue
    if s == '.LICENSE': cp(f, out / r.with_name('three-LICENSE.txt')); continue
    if s == '.ogg':
        d, sr = sf.read(f); m = io.BytesIO(); sf.write(m, d, sr, format='MP3', subtype='MPEG_LAYER_III'); idx['/'.join(f.with_suffix('').parts[-2:])] = [len(snd), len(m.getvalue())]; snd += m.getvalue()
    elif s == '.gz': cp(f, out / r.with_suffix(''))
    elif f.name == 'audio.js': continue
    elif f.name == 'human.js': t = out / r; t.parent.mkdir(parents=True, exist_ok=True); t.write_text(f.read_text().replace('riki.bin.gz', 'riki.bin'))
    else: cp(f, out / r)
A = out / g / 'assets' / 'sounds.bin'; A.write_bytes(snd); j = (src / g / 'js' / 'audio.js').read_text()
for a, b in [("const r = await fetch('vyber5-ep14/assets/audio/' + p + '.ogg'); this.buf[k] = await this.c.decodeAudioData(await r.arrayBuffer());", "const [o, n] = IDX[p]; this.buf[k] = await this.c.decodeAudioData((await (pak ??= fetch('vyber5-ep14/assets/sounds.bin').then(r => r.arrayBuffer()))).slice(o, o + n));")]: assert j.count(a) == 1, a; j = j.replace(a, b)
(out / g / 'js' / 'audio.js').write_text('const IDX = ' + json.dumps(idx, separators=(',', ':')) + ';\nlet pak = null;\n' + j)
h = (src / page).read_text(); about = 'One-minute test fight between a giant robot and a mechanical dragon in the style of an early 1970s television cartoon: dodge a flying claw, tear it off, and hold your fire until the beast opens its mouth. Arrows or drag to move, Space or tap to act.' if DAY else 'The last minutes of a 1970s-style super-robot episode, playable: fly up through the clouds, catch the giant sword a jet lets go of, dive back into the city and cut the mechanical dragon open with two strokes that form a V, while a friend holds it down. Arrows or drag to steer, hold and release Space or the right side to strike.' if page == 'finale.html' else 'Playable episode of an original 1970s-style super-robot show: an escape chute, a jet launch and docking, then a turn-based duel between a giant robot and a mechanical dragon. Steer with arrows or by dragging, shout with Space or a tap. Cel-shaded browser game, about five minutes, like a playable retro robot anime.'
h = re.sub(r'(</title>)', r'\1\n<meta name="claude:search" content="' + about + '">', h); (out / 'index.html').write_text(h)
n = [f for f in out.rglob('*') if f.is_file()]; print(len(n), 'files', round(sum(f.stat().st_size for f in n) / 1e6, 1), 'MB')
