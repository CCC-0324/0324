# 介面用的墨與紙：乾筆刷、墨圈、墨暈、紙、印泥。輸出帶透明的 webp，給 CSS 當遮罩
import numpy as np
from PIL import Image, ImageFilter
R = np.random.default_rng(108)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise1(n, f, seed):  # 平滑一維雜訊，長度 n、f 個節點
    r = np.random.default_rng(seed).random(f + 3); x = np.linspace(0, f, n); i = x.astype(int); t = x - i; t = t * t * (3 - 2 * t); return r[i] * (1 - t) + r[i + 1] * t
def noise2(h, w, fy, fx, seed, wrap=False):
    r = np.random.default_rng(seed).random((fy + 1, fx + 1));
    if wrap: r[-1] = r[0]; r[:, -1] = r[:, 0]
    im = Image.fromarray((r * 255).astype('uint8')); 
    y = np.linspace(0, fy, h, endpoint=False); x = np.linspace(0, fx, w, endpoint=False); iy, ix = y.astype(int), x.astype(int); ty, tx = (y - iy)[:, None], (x - ix)[None]; ty = ty * ty * (3 - 2 * ty); tx = tx * tx * (3 - 2 * tx)
    return (r[iy][:, ix] * (1 - tx) + r[iy][:, ix + 1] * tx) * (1 - ty) + (r[iy + 1][:, ix] * (1 - tx) + r[iy + 1][:, ix + 1] * tx) * ty
def stroke(h, w, seed, dry=.62, start=.04):
    """橫向一筆：左邊落筆飽滿，右邊漸乾，露出一根根筆毛"""
    x = np.linspace(0, 1, w)[None]; y = np.linspace(-1, 1, h)[:, None]
    mid = (noise1(w, 5, seed) - .5)[None] * .16; half = .70 + (noise1(w, 7, seed + 1) - .5)[None] * .16 + .08 * np.exp(-((x - .07) / .06) ** 2)
    hair = noise1(h, h // 5, seed + 2)[:, None] * .6 + noise1(h, h // 2, seed + 3)[:, None] * .4       # 每根筆毛一個值
    flow = noise2(h, w, h // 6, 9, seed + 4) * .6 + noise2(h, w, h // 3, 26, seed + 5) * .4
    s0 = start + .05 * noise1(h, 14, seed + 6)[:, None] + .12 * np.abs(y) ** 3; s1 = .80 + .20 * hair - .10 * np.abs(y) ** 2
    d = half - np.abs(y - mid) + (hair - .5) * .10; a = sm(0, .05, d) * sm(s0, s0 + .015, x) * sm(s1 + .02, s1 - .06, x)
    ink = 1 - sm(dry - .10, dry + .55, x) * sm(.36, .60, 1 - (hair * .55 + flow * .45)) * 1.15; ink *= .90 + .10 * flow
    return np.clip(a * ink, 0, 1)
def save(name, a, q=70):
    a = (np.clip(a, 0, 1) * 255).astype('uint8'); im = Image.merge('RGBA', [Image.new('L', a.shape[::-1], 255)] * 3 + [Image.fromarray(a)]); im.save(f'assets/u_{name}.webp', quality=20, alpha_quality=q, method=6)
save('brush', stroke(168, 560, 5))
save('brushv', np.rot90(stroke(190, 520, 41, .70, .02), -1))   # 直的一筆，上往下
# 墨圈：同一筆繞一圈
n = 288; yy, xx = np.mgrid[0:n, 0:n]; px, py = (xx + .5) / n * 2 - 1, (yy + .5) / n * 2 - 1; r = np.hypot(px, py); th = (np.arctan2(px, -py) / (2 * np.pi)) % 1
st = stroke(96, 1400, 77, .55, .0); u = (th * .985 * 1399).astype(int); v = (r - .895) / .085; vi = np.clip(((v + 1) / 2 * 95), 0, 95).astype(int); save('enso', st[vi, u] * (np.abs(v) < 1) * .55 + .45 * sm(.085, .035, np.abs(r - .895) + (noise2(n, n, 20, 20, 9) - .5) * .02) * (1 - .35 * sm(.45, .6, noise2(n, n, 60, 60, 10))))
# 墨暈：圓形墨漬，邊緣有積墨
e = .80 + .10 * (noise1(1024, 9, 21) * np.ones(1024)); e[-120:] = e[-120:] * (1 - np.linspace(0, 1, 120)) + e[0] * np.linspace(0, 1, 120); e2 = noise2(n, n, 26, 26, 22); ed = e[(th * 1023).astype(int)] + (e2 - .5) * .07; d = ed - r
save('blot', sm(0, .05, d) * (.80 + .20 * sm(.16, .02, d) - .10 * noise2(n, n, 7, 7, 23)))
# 印泥：方印，邊角缺損、中間有沒沾到的白點
n = 128; yy, xx = np.mgrid[0:n, 0:n]; px, py = np.abs((xx + .5) / n * 2 - 1), np.abs((yy + .5) / n * 2 - 1); d = .92 - (px ** 7 + py ** 7) ** (1 / 7) + (noise2(n, n, 14, 14, 31) - .5) * .10 + (noise2(n, n, 40, 40, 32) - .5) * .06
save('seal', sm(0, .05, d) * (1 - .55 * sm(.80, .90, noise2(n, n, 52, 52, 33))) * (.86 + .14 * noise2(n, n, 9, 9, 34)))
# 紙：可以接續的紋理。長短不一的纖維、雲斑、少許草屑
n = 256; base = np.zeros((n, n)); im = np.zeros((n, n))
for k in range(520):
    x, y, a = R.random() * n, R.random() * n, R.random() * 6.283; L = int(8 + R.random() ** 2 * 46); c = (R.random() - .5) * .10; s = (.5 + R.random()) * (1 if R.random() > .42 else -1)
    for i in range(L): a += c * .4 + (R.random() - .5) * .10; x += np.cos(a); y += np.sin(a); im[int(y) % n, int(x) % n] += s * .5 * np.sin((i + 1) / L * 3.14)
f = np.asarray(Image.fromarray(((np.tile(im, (3, 3)) + 2) * 60).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7)), float)[n:2 * n, n:2 * n] / 60 - 2
cl = noise2(n, n, 4, 4, 51, True) * .6 + noise2(n, n, 11, 11, 52, True) * .4; g = f * .095 + (cl - .5) * .13 + (R.random((n, n)) - .5) * .022
rgb = np.array([.925, .885, .800])[None, None] * (1 + g[..., None] * np.array([1, 1.05, 1.25])); hay = (f < -.55)[..., None]; rgb = np.where(hay, rgb * np.array([.90, .84, .72]), rgb)
Image.fromarray((np.clip(rgb, 0, 1) * 255).astype('uint8')).save('assets/u_paper.webp', quality=86, method=6)
import os; print({f: os.path.getsize('assets/' + f) for f in sorted(os.listdir('assets')) if f.startswith('u_')})
o = Image.new('RGB', (1400, 620), (70, 90, 110)); x = 10
for f, sz in [('brush', (560, 168)), ('enso', (288, 288)), ('blot', (288, 288)), ('seal', (128, 128))]:
    i = Image.open(f'assets/u_{f}.webp').resize(sz); o.paste(Image.new('RGB', sz, (20, 17, 15) if f != 'seal' else (196, 36, 58)), (x, 10), i.getchannel('A')); x += sz[0] + 12
i = Image.open('assets/u_brushv.webp').rotate(90, expand=True); o.paste(Image.new('RGB', i.size, (20, 17, 15)), (10, 320), i.getchannel('A')); p = Image.open('assets/u_paper.webp'); [o.paste(p, (560 + k * 256, 320)) for k in range(3)]
o.save('.tmp/ui_tex.jpg', quality=90)
