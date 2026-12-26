# 共用材質圖集 1024x1024，4x4 格。R=明度細節 G=裂縫/透光遮罩 B=高度
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
N = 256
rng = np.random.default_rng(7)
def fbm(n, sx, sy=None, oct=5, seed=0, tile=True):
    sy = sy or sx; r = np.random.default_rng(seed); out = np.zeros((n, n)); amp = 1; tot = 0
    y, x = np.mgrid[0:n, 0:n] / n
    for o in range(oct):
        gx, gy = max(1, int(sx * 2 ** o)), max(1, int(sy * 2 ** o)); g = r.random((gy, gx)); fx, fy = x * gx, y * gy; ix, iy = fx.astype(int), fy.astype(int); tx, ty = fx - ix, fy - iy
        tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty); a = g[iy % gy, ix % gx]; b = g[iy % gy, (ix + 1) % gx]; c = g[(iy + 1) % gy, ix % gx]; d = g[(iy + 1) % gy, (ix + 1) % gx]
        out += amp * ((a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty); tot += amp; amp *= .5
    return out / tot
def voronoi(n, k, seed, sx=1, sy=1):
    r = np.random.default_rng(seed); p = r.random((k, 2)); y, x = np.mgrid[0:n, 0:n] / n; d1 = np.full((n, n), 9.); d2 = d1.copy()
    for px, py in p:
        dx = np.abs(x - px); dx = np.minimum(dx, 1 - dx) * sx; dy = np.abs(y - py); dy = np.minimum(dy, 1 - dy) * sy; d = np.hypot(dx, dy); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    return d1, d2 - d1
def warp(a, amt, seed):
    n = a.shape[0]; u = fbm(n, 4, seed=seed) - .5; v = fbm(n, 4, seed=seed + 1) - .5; y, x = np.mgrid[0:n, 0:n]
    return a[((y + v * amt * n).astype(int)) % n, ((x + u * amt * n).astype(int)) % n]
cl = lambda a: np.clip(a, 0, 1)
def sm(a, b, x): t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t)
y, x = np.mgrid[0:N, 0:N] / N
cells = {}
# 0 紙：纖維、皺褶、水漬；G 透光厚薄
fib = fbm(N, 6, 60, 4, 1) * .5 + fbm(N, 60, 6, 4, 2) * .5; wr = np.abs(warp(fbm(N, 5, seed=3), .25, 4) - .5) * 2; st = fbm(N, 3, seed=5)
cells[0] = (cl(.72 + .3 * (fib - .5) - .22 * (1 - sm(0, .12, wr)) - .18 * sm(.55, .7, st)), cl(.35 + .9 * (fbm(N, 4, seed=6) - .35) + .3 * (fib - .5)), cl(.5 + .4 * (wr - .3)))
# 1 木：直紋、節、裂
kx = x + .05 * np.sin(y * 9) + .1 * (fbm(N, 2, seed=8) - .5); g = fbm(N, 16, 1.2, 4, 9); rings = warp(fbm(N, 9, 1, 3, 10), .06, 13); d = np.hypot((x - .6) * 1.0, (y - .35) * .6); knot = np.exp(-(d / .06) ** 2); crk = sm(.80, .9, fbm(N, 11, 1, 3, 11) + .12 * fbm(N, 5, seed=12))
cells[1] = (cl(.62 + .42 * (g - .5) + .55 * (rings - .5) - .35 * knot - .5 * crk), cl(crk * 1.2), cl(.6 + .5 * (g - .5) - .6 * crk))
# 2 石：鑿痕、坑、裂縫
b = fbm(N, 5, seed=14); fi = fbm(N, 30, seed=15); _, e = voronoi(N, 9, 16); e = warp(e, .12, 17); ck = 1 - sm(.0, .035, e); ck *= sm(.35, .6, fbm(N, 3, seed=18)); pit = sm(.68, .78, fbm(N, 24, oct=3, seed=19))
cells[2] = (cl(.62 + .5 * (b - .5) + .3 * (fi - .5) - .08 * pit - .45 * ck), ck, cl(.6 + .6 * (b - .5) + .25 * (fi - .5) - .10 * pit - .7 * ck))
# 3 羽：中軸與斜向羽枝
c = np.abs(x - .5); bar = cl(.5 + .9 * (warp(fbm(N, 3, 18, 3, 20), .04, 44) - .5) + .28 * np.sin((y * 9 - c * 7) * 2 * np.pi + 4 * fbm(N, 3, seed=20))); shaft = np.exp(-(c / .025) ** 2); split = sm(.72, .8, fbm(N, 3, 14, 3, 21)) * sm(.1, .3, c)
cells[3] = (cl(.40 + .24 * bar + .34 * shaft + .22 * sm(.34, .5, c) - .3 * split), cl(sm(.36, .5, c) + shaft * .35), cl(.5 + .3 * bar - .4 * split))
# 4 布：織紋、縱褶、下襬紋樣
wv = fbm(N, 26, 26, 3, 45); fold = fbm(N, 6, 1, 3, 22); hem = sm(.90, .93, y) * (1 - sm(.96, .985, y)); wave = (np.abs(((x * 12) % 1) - .5) + np.abs(((y * 24) % 1) - .5) < .36) * sm(.80, .82, y) * (1 - sm(.885, .895, y))
cells[4] = (cl(.55 + .28 * (wv - .5) + .75 * (fold - .5) + .3 * hem + .22 * wave), cl(hem + wave * .8), cl(.5 + .8 * (fold - .5)))
# 5 樹皮：深溝，溝底燒紅
r1 = warp(fbm(N, 6, 1.4, 4, 23), .12, 24); rid = 1 - np.abs(r1 - .5) * 2; gro = sm(.80, .95, rid); fine = fbm(N, 22, 5, 3, 25); hot = gro * sm(.42, .62, fbm(N, 4, 3, 3, 26))
cells[5] = (cl(.62 + .4 * (fine - .5) - .5 * gro + .15 * (fbm(N, 3, seed=27) - .5)), hot, cl(.75 - .7 * gro + .3 * (fine - .5)))
# 6 火：向上收束的亮帶
fl = fbm(N, 7, 2.2, 4, 28); cells[6] = (cl(.55 + .7 * (fl - .4) + .25 * (1 - y)), cl(.5 + .9 * (fl - .42)), cl(fl))
# 7 金屬：刮痕與鏽
sc = fbm(N, 3, 70, 3, 29); pat = sm(.5, .62, fbm(N, 6, seed=30)); cells[7] = (cl(.66 + .3 * (sc - .5) - .3 * pat), cl(pat * .0 + .15 * (sc > .72)), cl(.6 - .3 * pat))
# 8 毛
hr = fbm(N, 26, 3, 3, 31); hr2 = fbm(N, 12, 3, 3, 32); cells[8] = (cl(.55 + .55 * (hr - .5) + .35 * (hr2 - .5)), cl(sm(.62, .74, hr2)), cl(hr))
# 9 符紙：墨線咒文（自創筆畫）
im = Image.new('L', (N, N), 0); dr = ImageDraw.Draw(im); R = np.random.default_rng(33)
dr.rectangle((22, 14, N - 22, N - 14), outline=230, width=5); dr.ellipse((92, 26, 164, 98), outline=255, width=9); dr.ellipse((118, 52, 138, 72), fill=255); cy = 108
for k in range(5):
    w = R.integers(44, 84); dr.line((128 - w, cy, 128 + w * .9, cy - 5), fill=255, width=10); dr.line((128 + R.integers(-30, 30), cy - 4, 128 + R.integers(-50, 50), cy + 24), fill=255, width=9); cy += 24
dr.line((128, 100, 126, 236), fill=255, width=11); dr.arc((70, 180, 186, 250), 10, 170, fill=255, width=9)
gl = np.asarray(im.filter(ImageFilter.GaussianBlur(1.4))) / 255.; gl = cl(gl * (.7 + .6 * fbm(N, 20, seed=34)))
cells[9] = (cl(.86 + .2 * (fib - .5) - .72 * gl - .12 * sm(.5, .7, st)), gl, cl(.5 + .2 * fib))
# 10 苔
m1 = fbm(N, 10, seed=35); m2 = fbm(N, 40, seed=36); cells[10] = (cl(.5 + .7 * (m1 - .5) + .5 * (m2 - .5)), cl(sm(.66, .74, m2) * .5), cl(m1))
# 11 面具：漆面細冰裂
_, e2 = voronoi(N, 40, 37); ic = 1 - sm(0, .012, warp(e2, .05, 38)); cells[11] = (cl(.84 + .16 * (fbm(N, 3, seed=39) - .5) - .22 * ic), ic * .4, cl(.6 - .2 * ic))
# 12 瓦：魚鱗狀
ty = (y * 8) % 1; row = np.floor(y * 8); tx = ((x * 8 + (row % 2) * .5) % 1) - .5; arc = np.hypot(tx, (ty - .1) * .9); tl = sm(.5, .44, arc); cells[12] = (cl(.32 + .38 * tl * (.6 + .5 * ty) + .3 * (fbm(N, 20, seed=40) - .5)), cl(1 - tl) * .3, cl(tl * ty))
# 13 繩
rp = .5 + .5 * np.sin((x * 3 + y * 14) * 2 * np.pi); cells[13] = (cl(.50 + .24 * rp + .22 * (fbm(N, 40, seed=41) - .5)), 0 * x, .3 + .4 * rp)
# 14 強裂縫
_, e3 = voronoi(N, 14, 42); e3 = warp(e3, .16, 43); c3 = 1 - sm(.0, .05, e3); cells[14] = (cl(.55 + .4 * (b - .5) - .4 * c3 + .2 * (fi - .5)), c3, cl(.7 - .7 * c3))
# 15 素面
cells[15] = (cl(.8 + .18 * (b - .5) + .1 * (fi - .5)), 0 * x, .5 + 0 * x)
A = np.zeros((1024, 1024, 3))
for k, (r, g2, bb) in cells.items():
    X, Y = (k % 4) * N, (k // 4) * N; A[Y:Y + N, X:X + N] = np.dstack([r, g2, bb])
os.makedirs('assets', exist_ok=True); Image.fromarray((A * 255).astype(np.uint8)).save('assets/atlas.webp', quality=88, method=6); Image.fromarray((A * 255).astype(np.uint8)).save('.tmp/atlas.png')
print('atlas', os.path.getsize('assets/atlas.webp'))
