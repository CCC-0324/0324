# 特效貼圖：sprites 512（4x4 格 128px）、decals 1024（4x4 格 256px）、noise 256（四通道可平鋪）
import numpy as np, math, os
from PIL import Image, ImageDraw, ImageFilter
from atlas import fbm, voronoi, warp, sm, cl
M = 128; y, x = (np.mgrid[0:M, 0:M] + .5) / M * 2 - 1; r = np.hypot(x, y); a = np.arctan2(y, x); T = 2 * np.pi
edge = sm(1, .86, np.maximum(abs(x), abs(y)))
n1 = fbm(M, 4, seed=101); n2 = fbm(M, 8, seed=102); n3 = fbm(M, 3, 6, seed=103)
def draw(fn, n=M, ss=4, blur=0): im = Image.new('L', (n * ss, n * ss), 0); fn(ImageDraw.Draw(im), n * ss); im = im.resize((n, n), Image.LANCZOS); im = im.filter(ImageFilter.GaussianBlur(blur)) if blur else im; return np.asarray(im) / 255.
P = {}
P[0] = (np.exp(-r * r * 5.5) * sm(1, .7, r), np.exp(-r * r * 30))
P[1] = (np.exp(-(abs(x) / .16) ** 1.5) * sm(1, .0, abs(y)) ** 1.3, np.exp(-(abs(x) / .06) ** 2) * sm(.8, 0, abs(y)))
pf = sm(.95, .15, r + (n1 - .5) * 1.1 + (n2 - .5) * .5); P[2] = (pf * edge, cl(n1 * 1.4 - .2) * pf)
fy = (1 - y) / 2; w = .55 * np.sin(np.pi * np.clip(fy * .92 + .08, 0, 1)) ** .8 * (1 - fy ** 2 * .75); dx = abs(x + .25 * np.sin(fy * 5 + n1 * 3) * fy); fl = sm(1.05, .55, dx / (w + .02) + (n3 - .5) * .7); P[3] = (fl * edge, sm(.75, .1, dx / (w + .02)) * (1 - fy) ** .7 * edge)
P[4] = (draw(lambda d, s: d.polygon([(s * .16, s * .84), (s * .30, s * .44), (s * .24, s * .30), (s * .52, s * .05), (s * .60, s * .34), (s * .80, s * .46), (s * .50, s * .62), (s * .44, s * .80)], fill=255)), draw(lambda d, s: d.polygon([(s * .30, s * .44), (s * .24, s * .30), (s * .52, s * .05), (s * .44, s * .46), (s * .24, s * .74)], fill=255)))   # 尖銳裂片，迎光面較亮
P[5] = (draw(lambda d, s: d.polygon([(s * .5 + s * .30 * math.sin(math.pi * t) * k * (1 - .3 * t), s * (.06 + .88 * t)) for k, seq in ((1, [i / 12 for i in range(13)]), (-1, [1 - i / 12 for i in range(13)])) for t in seq], fill=255)), np.exp(-(x / .06) ** 2) * sm(.9, .6, abs(y)))
P[6] = (np.exp(-((r - .78) / .07) ** 2) + .25 * sm(.2, .78, r) * (r < .78), np.exp(-((r - .78) / .03) ** 2))
fe = draw(lambda d, s: d.polygon([(s * (.5 + k * .22 * math.sin(math.pi * t) ** .7 * (1 if k > 0 else .75) + .10 * math.sin(t * 3)), s * (.05 + .9 * t)) for k, seq in ((1, [i / 14 for i in range(15)]), (-1, [1 - i / 14 for i in range(15)])) for t in seq], fill=255)); P[7] = (fe * (.75 + .25 * np.sin((y * 26 + abs(x) * 24))), fe * np.exp(-((x - .1) / .05) ** 2))
P[8] = (draw(lambda d, s: d.rectangle((s * .28, s * .08, s * .72, s * .92), fill=255)), draw(lambda d, s: [d.line((s * .5, s * .18, s * .5, s * .82), fill=255, width=s // 18), d.ellipse((s * .4, s * .2, s * .6, s * .38), outline=255, width=s // 26), d.line((s * .36, s * .5, s * .64, s * .48), fill=255, width=s // 22), d.line((s * .38, s * .64, s * .62, s * .66), fill=255, width=s // 22)]))
P[9] = (cl(np.exp(-(abs(np.sin(a * 3.5 + n1 * 9)) * r / .10) ** 1.2) * sm(1, .1, r) + np.exp(-r * r * 20)), np.exp(-r * r * 40))
cr = np.hypot(x + .28, y); P[10] = (cl(sm(.98, .84, r) * sm(.80, .98, np.hypot(x + .34, y * .96) / .98) * sm(1.0, .5, abs(y))), cl(sm(.98, .90, r) * sm(.92, 1.02, np.hypot(x + .34, y * .96) / .98) * sm(.95, .3, abs(y))))
P[11] = (sm(.62, .50, r + (fbm(M, 5, seed=110) - .5) * .9 + .12 * np.sin(a * 7 + n1 * 6)) * edge, n2)
P[12] = (cl(np.exp(-((r - .7) / .10) ** 2) * (.4 + .6 * sm(-.5, 1, -x - y)) + np.exp(-((x + .3) ** 2 + (y + .3) ** 2) * 60)), 0 * x)
P[13] = (sm(.9, .0, r) ** 2 * cl(n2 * 1.6 - .2) * edge, n2)
P[14] = (cl(np.exp(-abs(x) / .035) * sm(1, 0, abs(y)) ** 2 + np.exp(-abs(y) / .035) * sm(1, 0, abs(x)) ** 2 + np.exp(-r * r * 26)), np.exp(-r * r * 60))
hd = np.hypot(x / .42, (y - .38) / .42); tl = sm(1, .2, abs(x + .18 * np.sin(y * 4)) / (.40 * sm(-.95, .4, y) + .01)) * (y < .4); P[15] = (cl(np.maximum(sm(1.1, .5, hd), tl) * sm(-1, -.4, y)), sm(.8, .1, hd))
S = np.zeros((512, 512, 3))
for k, (p, q) in P.items(): X, Y = (k % 4) * M, (k // 4) * M; S[Y:Y + M, X:X + M] = np.dstack([cl(p), cl(q), .5 * np.ones((M, M))])
Image.fromarray((S * 255).astype(np.uint8)).save('assets/sprites.webp', quality=92, method=6); Image.fromarray((S * 255).astype(np.uint8)).save('.tmp/sprites.png')

N = 256; y, x = (np.mgrid[0:N, 0:N] + .5) / N * 2 - 1; r = np.hypot(x, y); a = np.arctan2(y, x); u = a / T + .5; n1 = fbm(N, 5, seed=120); n2 = fbm(N, 16, seed=121)
D = {}; ring = lambda c, w: np.exp(-((r - c) / w) ** 2); C = lambda s, t, R: (s * (.5 + .5 * R * math.cos(t)), s * (.5 + .5 * R * math.sin(t)))
def L(d, s, p, q, w, f=255): d.line((*p, *q), fill=f, width=max(1, int(s * w)))
def arc(d, s, R, w, a0=0, a1=360, f=255): q = s * .5 * R; d.arc((s / 2 - q, s / 2 - q, s / 2 + q, s / 2 + q), a0, a1, fill=f, width=max(1, int(s * w)))
D[0] = (cl(ring(.82, .042) * (.7 + .6 * n1) + .20 * sm(.45, .82, r) * (r < .82) * n1), ring(.86, .025))
# 1 地裂：由中心放射的折線
def crack(d, s):
    R = np.random.default_rng(5)
    for k in range(9):
        t = k / 9 * T + R.uniform(-.2, .2); p = C(s, t, .06); w = .020
        for j in range(1, 7): t += R.uniform(-.28, .28); q = C(s, t, .06 + j * .15 * R.uniform(.85, 1.1)); L(d, s, p, q, w * (1 - j / 8)); (j in (2, 4)) and L(d, s, q, C(s, t + R.uniform(-.5, .5), .2 + j * .16), w * .4); p = q
ck = draw(crack, N); D[1] = (cl(ck + .5 * draw(crack, N, blur=5) * 1.6), ck)
# 2 術士符陣：雙環、七角星、環帶咒字（自創筆畫）
def glyph(d, s, t, R, h, seed):
    g = np.random.default_rng(seed); c = np.array(C(s, t, R)); e = np.array([math.cos(t), math.sin(t)]); f = np.array([-e[1], e[0]]); H = s * h; pt = lambda i, j: tuple(c + e * (j - .5) * H + f * (i - .5) * H * .8)
    d.line((*pt(.5, .0), *pt(.5, 1)), fill=255, width=max(1, int(s * .006)))
    for _ in range(3): j = g.uniform(.1, .9); d.line((*pt(g.uniform(0, .4), j), *pt(g.uniform(.6, 1), j + g.uniform(-.12, .12))), fill=255, width=max(1, int(s * .006)))
    if g.random() < .5: q = pt(.5, g.uniform(.2, .8)); k = H * .18; d.ellipse((q[0] - k, q[1] - k, q[0] + k, q[1] + k), outline=255, width=max(1, int(s * .005)))
def rune(n, st, seed, inner):
    def f(d, s):
        arc(d, s, .97, .012); arc(d, s, .92, .005); arc(d, s, .70, .008)
        for k in range(n): glyph(d, s, k / n * T, .81, .072, seed + k)
        for k in range(st): L(d, s, C(s, k / st * T - T / 4, .69), C(s, (k + inner) / st * T - T / 4, .69), .007)
        arc(d, s, .30, .008); arc(d, s, .12, .012)
        for k in range(st): t = (k + .5) / st * T - T / 4; q = C(s, t, .52); d.ellipse((q[0] - s * .012, q[1] - s * .012, q[0] + s * .012, q[1] + s * .012), fill=255)
    return f
v = draw(rune(18, 7, 200, 3), N); D[2] = (v, cl(sm(1, .95, r) * (.35 + .65 * sm(.2, 1, r)))); v = draw(rune(24, 8, 300, 3), N)
def slam(d, s):
    arc(d, s, .97, .022); arc(d, s, .60, .010)
    for k in range(12): t = k / 12 * T; d.polygon([C(s, t - .10, .90), C(s, t + .10, .90), C(s, t, .66)], fill=255)
    for k in range(4): t = k / 4 * T + T / 8; L(d, s, C(s, t, .16), C(s, t, .56), .016); arc(d, s, .32, .012, math.degrees(t) - 28, math.degrees(t) + 28)
D[3] = (draw(slam, N), cl(sm(1, .96, r) * (.4 + .6 * sm(.1, 1, r))))
sp = (u * 3 + np.log(r + .05) * .55) % 1; D[4] = (cl(sm(.45, .75, r) * sm(1, .9, r) * (.35 + sm(.55, .0, sp) * 1.0) * (.55 + n2)), cl(ring(.90, .045) * (.5 + n1)))
D[5] = (sm(.80, .62, r + (warp(fbm(N, 4, seed=130), .2, 131) - .5) * 1.0 + .06 * np.sin(a * 9)) * sm(1, .9, r), n1)
D[6] = (cl(ring(.92, .02) + .7 * ring(.76, .015) + .45 * ring(.60, .012) + .28 * ring(.44, .01)) * (.75 + .25 * np.sin(a * 24)), 0 * x)
D[7] = (cl(np.exp(-r * r * 4) * sm(1, .8, r) * .8 + ring(.7, .05) * .5), np.exp(-r * r * 12))
v = draw(rune(12, 5, 400, 2), N); D[8] = (cl(v + draw(rune(12, 5, 400, 2), N, blur=3) * .6), cl(sm(1, .9, r) * .4))
ar = (y * 4 + abs(x) * 1.2) % 1; D[9] = (cl(sm(.86, .94, abs(x)) * sm(1, .97, abs(x)) + sm(.0, .12, ar) * sm(.34, .2, ar) * sm(.9, .7, abs(x)) * .8), sm(1, .9, abs(x)))
rp = np.hypot(x, y); D[10] = (cl((((rp * 7) % 1) < .22) * .6 + ring(.96, .02)) * sm(.95, .8, abs(np.arctan2(x, -y)) / .92), sm(1, .9, abs(np.arctan2(x, -y)) / .92) * sm(1, .97, rp))
D[11] = (cl(ring(.90, .018) * (np.sin(a * 40) > -.4) + ring(.82, .01)), 0 * x)
# 12 破浪尖頭 13 焦痕 14 爪痕弧 15 三巴紋符陣
px = x - .0; bow = .62 - 1.05 * np.abs(y) ** 1.35; dl = bow - px; D[12] = (cl(np.exp(-(np.maximum(dl, 0) / .075) ** 1.0) * (dl > -.012) * sm(.95, .35, abs(y)) + .5 * np.exp(-((dl - .26) / .035) ** 2) * sm(.8, .2, abs(y))) * sm(-.9, .1, px), cl(np.exp(-((dl - .012) / .022) ** 2) * sm(.9, .3, abs(y))))   # 12 破浪尖頭，朝 +x
def tomoe(d, s):
    arc(d, s, .965, .016); arc(d, s, .925, .006); arc(d, s, .62, .010); arc(d, s, .585, .004)
    for k in range(16):   # 一圈符紙
        t = k / 16 * T; e = np.array([math.cos(t), math.sin(t)]); f = np.array([-e[1], e[0]]); c = lambda i, j: tuple(np.array(C(s, t, .775)) + (e * j + f * i) * s * .5)
        d.polygon([c(-.05, -.10), c(.05, -.10), c(.05, .10), c(-.05, .10)], outline=255, width=max(1, int(s * .006))); d.line((*c(0, -.07), *c(0, .07)), fill=255, width=max(1, int(s * .008)))
        for j in (-.035, .005, .04): d.line((*c(-.028, j), *c(.028, j + .012 * (-1) ** k)), fill=255, width=max(1, int(s * .006)))
    for k in range(3):    # 三巴紋
        for j in range(60): u_ = j / 59; t = k / 3 * T + u_ * 2.25; q = C(s, t, .255 + .235 * u_ ** .8); w_ = s * .5 * (.165 * (1 - u_) ** .85 + .004); d.ellipse((q[0] - w_, q[1] - w_, q[0] + w_, q[1] + w_), fill=255)
tm = draw(tomoe, N); D[13] = (cl(sm(.95, .2, r + (n1 - .5) * .8)) * .9, cl(sm(.6, .72, n2) * sm(.8, .2, r)))
c = [np.exp(-((np.hypot(x + .55, y) - (.75 + k * .17)) / (.030 * sm(1, .2, abs(y)) + .002)) ** 2) * sm(.85, .3, abs(y)) for k in range(3)]; D[14] = (cl(sum(c)), 0 * x); D[15] = (tm, cl(draw(tomoe, N, blur=4) * 1.4))
A = np.zeros((1024, 1024, 3))
for k, (p, q) in D.items(): X, Y = (k % 4) * N, (k // 4) * N; A[Y:Y + N, X:X + N] = np.dstack([cl(p), cl(q), .5 * np.ones((N, N))])
Image.fromarray((A * 255).astype(np.uint8)).save('assets/decals.webp', quality=88, method=6); Image.fromarray((A * 255).astype(np.uint8)).save('.tmp/decals.png')
K = 256; _, v2 = voronoi(K, 40, 140); Z = np.dstack([fbm(K, 4, seed=141), fbm(K, 8, seed=142), cl(v2 * 6)]); lo, hi = Z.min((0, 1)), Z.max((0, 1)); Image.fromarray(((Z - lo) / (hi - lo) * 255).astype(np.uint8)).save('assets/noise.webp', quality=92, method=6)
print({f: os.path.getsize('assets/' + f) for f in ('sprites.webp', 'decals.webp', 'noise.webp')})
