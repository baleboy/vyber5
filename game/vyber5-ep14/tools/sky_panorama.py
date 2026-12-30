"""Full-circle skies from one painted plate, without mirrored neighbours: pieces of the plate at different sizes, some turned round,
joined along the path where the two paintings differ least. The whole plate sits in the middle (straight ahead), so there is one sun.
usage: python tools/sky_panorama.py SRC_DIR OUT_DIR    (SRC_DIR holds sky_day/red/end.webp as painted)"""
import sys, numpy as np
from PIL import Image
W, H = 8192, 768
# (from, to, zoom): from > to means turned round
RECIPE = [(0, 1, 1.0), (0, .5, 1.35), (1, .66, 1.3), (.49, .06, 1.2), (.65, .985, 1.5)]
def piece(im, a, b, z):
    w, h = im.size; x0, x1 = sorted((a, b)); c = im.crop((int(x0 * w), 0, int(x1 * w), h)); s = H / h * z
    c = c.resize((int(c.width * s), int(h * s)), Image.LANCZOS); c = c.crop((0, c.height - H, c.width, c.height)); c = c.transpose(Image.FLIP_LEFT_RIGHT) if a > b else c
    return np.asarray(c.convert('RGB')).astype('float32')
def blur(x, r=45):
    for ax in (0, 1):
        for _ in range(2):
            p = np.concatenate([np.repeat(x.take([0], ax), r + 1, ax), x, np.repeat(x.take([-1], ax), r, ax)], ax).cumsum(ax, dtype='float64'); L = x.shape[ax]; x = ((p.take(range(2 * r + 1, 2 * r + 1 + L), ax) - p.take(range(0, L), ax)) / (2 * r + 1)).astype('float32')
    return x
def join(A, B, n):
    a, b = A[:, -n:], B[:, :n]; d = np.abs(a - b).sum(2); d = sum(np.roll(d, k, 1) for k in range(-3, 4)) + 2 * np.abs(np.linspace(-1, 1, n))[None] ** 8 * 400; c = d.copy()
    for y in range(1, H):
        p = c[y - 1]; c[y] += np.minimum(p, np.minimum(np.r_[1e9, p[:-1]], np.r_[p[1:], 1e9]))
    x = int(c[-1].argmin()); m = np.zeros((H, n), 'float32'); xs = np.arange(n)
    for y in range(H - 1, -1, -1):
        m[y] = np.clip((xs - x) / 10 + .5, 0, 1)
        if y: lo, hi = max(0, x - 1), min(n, x + 2); x = lo + int(c[y - 1][lo:hi].argmin())
    # broad colour fades over a wide band, brush detail changes sharply along the path
    m = m[..., None]; la, lb = blur(a), blur(b); t = np.linspace(0, 1, n)[None, :, None]; wide = np.clip(blur(np.repeat(m, 3, 2)) * .6 + .4 * t, 0, 1); wide = wide * np.clip(t * 8, 0, 1) * 1.0; wide = np.maximum(wide, np.clip((t - .875) * 8, 0, 1))
    return np.concatenate([A[:, :-n], la * (1 - wide) + lb * wide + (a - la) * (1 - m) + (b - lb) * m, B[:, n:]], 1)
for n in ('day', 'red', 'end'):
    im = Image.open(f'{sys.argv[1]}/sky_{n}.webp').convert('RGB'); im = im.crop((8, 0, im.width - 24, im.height)); P = [piece(im, *r) for r in RECIPE]; k = 340; out = P[0]
    for p in P[1:]: out = join(out, p, min(k, p.shape[1] // 3))
    # close the circle, then turn it so the whole plate is centred
    q = join(out[:, out.shape[1] // 2:], out[:, :out.shape[1] // 2], k); c0 = q.shape[1] - (out.shape[1] // 2) + P[0].shape[1] // 2; q = np.roll(q, q.shape[1] // 2 - c0, 1)
    Image.fromarray(np.clip(q, 0, 255).astype('uint8')).resize((W, H), Image.LANCZOS).save(f'{sys.argv[2]}/sky_{n}.webp', quality=86, method=6); print(n, q.shape, 'units', round(q.shape[1] / P[0].shape[1], 2))
