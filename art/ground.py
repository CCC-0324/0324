# 三個場景的地面：每關一張不重複的 40×80 m 地圖（明度｜高度）＋低解析材質遮罩（R 鋪面 G 苔 B 積水），加一張共用細節貼圖。
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from atlas import fbm, voronoi, warp, sm, cl
W, H = 1024, 2048; SX, SZ = 40., 80.; PX = W / SX
Z, X = np.mgrid[0:H, 0:W]; X = (X + .5) / W * SX - SX / 2; Z = (Z + .5) / H * SZ - SZ / 2
def big(sx, sy, oct=5, seed=0):   # 非正方形雜訊
    r = np.random.default_rng(seed); out = np.zeros((H, W)); amp = 1; tot = 0; yy, xx = np.mgrid[0:H, 0:W]; yy = yy / H; xx = xx / W
    for o in range(oct):
        gx, gy = int(sx * 2 ** o), int(sy * 2 ** o); g = r.random((gy + 1, gx + 1)).astype(np.float32); fx, fy = xx * gx, yy * gy; ix, iy = fx.astype(int), fy.astype(int); tx, ty = fx - ix, fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty)
        out += amp * ((g[iy, ix] * (1 - tx) + g[iy, ix + 1] * tx) * (1 - ty) + (g[iy + 1, ix] * (1 - tx) + g[iy + 1, ix + 1] * tx) * ty); tot += amp; amp *= .5
    return out / tot
def blur(a, r): return np.asarray(Image.fromarray((cl(a) * 65535).astype(np.uint16).astype(np.int32), 'I').convert('F').filter(ImageFilter.GaussianBlur(r)) if False else Image.fromarray((cl(a) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))) / 255.
def poly_layer(polys, ss=2):
    """多邊形 → 編號圖（0=無）"""
    im = Image.new('I', (W * ss, H * ss), 0); d = ImageDraw.Draw(im); q = lambda p: ((p[0] + SX / 2) * PX * ss, (p[1] + SZ / 2) * PX * ss)
    for k, p in enumerate(polys): d.polygon([q(v) for v in p], fill=k + 1)
    return np.asarray(im)
def dist_edge(ids, ss=2, n=7):   # 離邊緣的距離（像素，近似）
    m = np.zeros(ids.shape, np.float32); a = ids; cur = a > 0
    for k in range(n * ss // 2):
        s = 2; e = cur.copy()
        for dy, dx in ((s, 0), (-s, 0), (0, s), (0, -s)): e &= (np.roll(a, (dy, dx), (0, 1)) == a) & np.roll(cur, (dy, dx), (0, 1))
        cur = e; m += cur
    return m / (n * ss // 2)
def down(a, ss=2): return a.reshape(H, ss, W, ss).mean((1, 3))
def wob(p, r, amt): return [(x + r.uniform(-amt, amt), z + r.uniform(-amt, amt)) for x, z in p]
def rows(r, z0, z1, x0, x1, hmin, hmax, wmin, wmax, gap, miss, amt=.05, edge=None):
    """不規則石板：一列列、寬窄不一、缺角、缺塊"""
    out = []; z = z0
    while z < z1:
        h = r.uniform(hmin, hmax); x = x0 + r.uniform(-.5, .3)
        while x < x1:
            w = r.uniform(wmin, wmax); cz = z + h / 2; cx = x + w / 2
            if r.random() > miss(cx, cz):
                c = [r.uniform(.03, .16) if r.random() < .8 else r.uniform(.2, .5) for _ in range(4)]; a, b, e, f = x + gap, z + gap, x + w - gap, z + h - gap; c = [min(q, w * .4, h * .4) for q in c]
                p = [(a + c[0], b), (e - c[1], b), (e, b + c[1]), (e, f - c[2]), (e - c[2], f), (a + c[3], f), (a, f - c[3]), (a, b + c[0])]; out.append(wob(p, r, amt))
            x += w
        z += h
    return out
def shade_slabs(polys, r, seed, tilt=.22, lo=.5, hi=.95):
    ids = poly_layer(polys); n = len(polys) + 1; e = dist_edge(ids); br = r.uniform(lo, hi, n); br[0] = 0; gx = r.normal(0, tilt, n); gz = r.normal(0, tilt, n); cx = np.array([0] + [np.mean([v[0] for v in p]) for p in polys]); cz = np.array([0] + [np.mean([v[1] for v in p]) for p in polys]); base = r.uniform(.55, .85, n)
    ss = 2; ZZ, XX = np.mgrid[0:H * ss, 0:W * ss]; XX = (XX + .5) / (W * ss) * SX - SX / 2; ZZ = (ZZ + .5) / (H * ss) * SZ - SZ / 2; hgt = np.where(ids > 0, base[ids] + gx[ids] * (XX - cx[ids]) * .35 + gz[ids] * (ZZ - cz[ids]) * .35, 0)
    hgt = hgt * (.45 + .55 * np.minimum(1, e * 1.9) ** .6); return down((ids > 0).astype(np.float32)), down(br[ids]), down(hgt), down(np.where(ids > 0, e, 0))
def cracks(seed, k, width, amt=.10):   # 大裂縫：扭曲的 voronoi 邊
    n = 512; _, e = voronoi(n, k, seed, 1, 1); e = warp(e, amt, seed + 5); im = Image.fromarray((cl(1 - sm(0, width, e)) * 255).astype(np.uint8)).resize((W, H // 2), Image.BICUBIC); a = np.asarray(im) / 255.; return np.vstack([a, a[::-1, ::-1]])
def leaves(r, n, prob, size=(.10, .20)):   # 落葉圖：每片一個小葉形
    ss = 2; im = Image.new('L', (W * ss, H * ss), 0); d = ImageDraw.Draw(im); c = 0
    while c < n:
        x, z = r.uniform(-SX / 2, SX / 2), r.uniform(-SZ / 2, SZ / 2)
        if r.random() > prob(x, z): continue
        a = r.uniform(0, 6.28); L = r.uniform(*size); w = L * r.uniform(.28, .45); ca, sa = np.cos(a), np.sin(a); pts = [(0, -L), (w, -L * .2), (w * .7, L * .5), (0, L), (-w * .7, L * .4), (-w, -L * .25)]; d.polygon([((x + p * ca - q * sa + SX / 2) * PX * ss, (z + p * sa + q * ca + SZ / 2) * PX * ss) for p, q in pts], fill=int(r.uniform(110, 255))); c += 1
    return np.asarray(im.resize((W, H), Image.BOX)) / 255.
def save(i, alb, hgt, pave, moss, wet, q=74, sand=None):
    a = np.hstack([cl(alb), cl(hgt)]); Image.fromarray((a * 255).astype(np.uint8)).save(f'assets/g{i}a.webp', quality=q, method=6)
    m = np.dstack([cl(pave), cl(moss), cl(wet)] + ([1 - .5 * cl(sand)] if sand is not None else [])); Image.fromarray((m * 255).astype(np.uint8)).resize((256, 512), Image.BOX).save(f'assets/g{i}m.webp', quality=88, method=6, alpha_quality=90)
    Image.fromarray((a * 255).astype(np.uint8)).resize((1024, 1024)).save(f'.tmp/g{i}.png')

def line_im(): im = Image.new('L', (W * 2, H * 2), 0); return im, ImageDraw.Draw(im), lambda x, z: ((x + SX / 2) * PX * 2, (z + SZ / 2) * PX * 2)
def lotus(d, q, cx, cz, r0, r1, n, w=.05, ph=0, rib=True):   # 蓮瓣一圈的陰刻線：瓣尖朝外
    for k in range(n):
        a = (k + ph) / n * 6.2832; hw = 3.1416 / n * .92; f = lambda t, s: (a + s * hw * (1 - t) ** .55 * (1 + .25 * t), r0 + (r1 - r0) * t); P = [f(t, -1) for t in np.linspace(0, 1, 12)] + [f(t, 1) for t in np.linspace(1, 0, 12)]; d.line([q(cx + np.sin(b) * r, cz + np.cos(b) * r) for b, r in P], fill=255, width=max(2, int(w * PX * 2)), joint='curve')
        if rib: d.line([q(cx + np.sin(b) * r, cz + np.cos(b) * r) for b, r in (f(.25, 0), f(.78, 0))], fill=170, width=max(2, int(w * PX * 1.3)))
GROCKS = ((-10.2, 11.6, 1.3), (-12.6, -11.4, 1.5), (-11.6, 0.6, 1.5), (12.4, 12.6, 1.2), (-10.8, 25.6, 1.4), (10.4, -24.0, 1.4), (-12.0, -27.0, 1.2), (11.8, 27.4, 1.5), (12.1, -4.6, 2.5))   # 庭石（最後一個是石佛頭），排版在 layout.js 要一致
def garden(n1, n2, n3):   # 枯山水：砂紋繞著祭壇與庭石一圈圈盪開，其餘直耙
    wx = (big(7, 14, 3, 71) - .5); R = np.hypot(X, Z - 2); ax = abs(X) + 1.5 * wx; bed = sm(6.7, 7.1, ax) * sm(14.9, 14.3, ax + 1.2 * np.sin(Z * .21 + 1)) * sm(8.05, 8.35, R + .5 * wx); gapz = np.minimum(abs(Z - 19.5 + 3.2 * wx + 1.1 * np.sin(X * .55)), abs(Z + 17.5 + 3.0 * wx - 1.0 * np.sin(X * .5 + 1))); bed = bed * sm(.7, 1.2, gapz + .8 * (n2 - .5)) * sm(36, 34.5, abs(Z) + 2 * wx)
    dist = X + .28 * np.sin(Z * .55) + .12 * np.sin(Z * 1.3 + 2); da = R - 8.2; near = da < 1.95; dist = np.where(near, da, dist); isl = np.zeros((H, W)); lim = 9 * np.ones((H, W)); lim = np.where(near, 1.95 - da, lim)
    for cx, cz, r in GROCKS: d = np.hypot(X - cx, (Z - cz) * 1.08) - r + .25 * wx; w = 1.62; m = d < w; dist = np.where(m, d, dist); lim = np.where(m, w - d, np.minimum(lim, np.abs(d - w))); isl = np.maximum(isl, sm(.10, -.10, d))
    wave = .5 + .5 * np.cos(dist / .28 * 6.2832); wave = np.where(lim < .10, .25, wave ** .8); keep = sm(.58, .46, n2 * .5 + n3 * .5)   # 風把部分砂紋抹平
    return bed, .5 + (wave - .5) * (.22 + .78 * keep), isl
def temple():
    r = np.random.default_rng(11); n1 = big(6, 12, 5, 1); n2 = big(30, 60, 4, 2); n3 = big(3, 6, 4, 3); wx = (big(5, 10, 3, 4) - .5) * 2.2; R = np.hypot(X, Z - 2)
    edge = lambda x, z: .55 * sm(4.1, 5.6, abs(x) + .5 * np.sin(z * .7) + .35 * np.sin(z * 1.9)) + .05
    def miss(x, z): rr = np.hypot(x, z - 2); return 1.0 if rr < 7.4 else min(1, edge(x, z) + (.55 if np.sin(z * .37 + 1) * np.cos(x * .8 + z * .2) > .78 else 0) + (1 if abs(x) > 5.4 else 0))
    P = rows(r, -40, 40, -5.6, 5.6, .85, 1.5, .8, 2.1, .035, miss)
    for s in (-1, 1):  # 路緣石
        z = -40
        while z < 40:
            L = r.uniform(1.2, 2.4)
            if r.random() > .28 and abs(z + L / 2 - 2) > 8: P.append(wob([(s * 5.15, z + .05), (s * 5.55, z + .05), (s * 5.55, z + L - .05), (s * 5.15, z + L - .05)], r, .05))
            z += L
    # 中央圓形祭壇：三圈放射石板
    for k, (r0, r1, n) in enumerate(((1.15, 2.6, 12), (2.7, 4.5, 20), (4.6, 6.2, 28), (6.3, 7.1, 40))):
        for q in range(n):
            if r.random() < (.02, .06, .12, .22)[k]: continue
            a0, a1 = (q + .5 * k) / n * 6.2832 + .035 / r0, (q + 1 + .5 * k) / n * 6.2832 - .035 / r0; m = 4; P.append(wob([(np.sin(a0 + (a1 - a0) * t / m) * r1, 2 + np.cos(a0 + (a1 - a0) * t / m) * r1) for t in range(m + 1)] + [(np.sin(a1 - (a1 - a0) * t / m) * r0, 2 + np.cos(a1 - (a1 - a0) * t / m) * r0) for t in range(m + 1)], r, .025))
    P.append([(np.sin(k / 24 * 6.2832) * 1.05, 2 + np.cos(k / 24 * 6.2832) * 1.05) for k in range(24)])
    for _ in range(230):  # 兩側散落的碎石板
        x = r.uniform(5, 18) * r.choice([-1, 1]); z = r.uniform(-39, 39); s = r.uniform(.12, .55) * (1.3 if abs(x) < 9 else .8); k = r.integers(4, 7); a = r.uniform(0, 6.28); P.append([(x + np.cos(a + j / k * 6.28) * s * r.uniform(.6, 1.1), z + np.sin(a + j / k * 6.28) * s * r.uniform(.6, 1.1)) for j in range(k)])
    bed, rip, isl = garden(n1, n2, n3)   # 砂庭內緣排一列緣石，缺幾塊、歪幾塊
    for s_ in (-1, 1):
        for z in np.arange(-36, 36, .52):
            row = bed[int((z + SZ / 2) * PX)]; xs = np.arange(W)[(row > .5) & (np.sign(X[0]) == s_)]
            if not len(xs) or r.random() < .26: continue
            x = X[0][xs[0] if s_ > 0 else xs[-1]] - s_ * .05; a = r.normal(0, .16); hx, hz = r.uniform(.13, .20), r.uniform(.17, .25); P.append(wob([(x + u * np.cos(a) - v * np.sin(a), z + u * np.sin(a) + v * np.cos(a)) for u, v in ((-hx, -hz), (hx, -hz), (hx, hz), (-hx, hz))], r, .03))
    pave, br, hs, ed = shade_slabs(P, r, 5); chip = sm(.30, .62, n2 * .7 + n1 * .5 + (1 - ed) * .32 - .18); ck = cracks(9, 34, .020) * sm(.35, .6, n1); ck2 = cracks(19, 90, .016) * sm(.5, .65, n3)
    pv = cl(pave * (1 - .85 * sm(.62, .74, n2 * .6 + (1 - ed) * .5 * (n1 > .5)))); soil = .24 + .30 * (n1 - .5) + .34 * (n2 - .5); hsoil = .20 + .22 * (n1 - .3) + .16 * (n2 - .5)
    ruts = np.exp(-((abs(X) - 7.6 - wx * .5) / .5) ** 2) * .07
    for a, cx, cz in ((.6, -12, -20), (2.4, 13, -8), (4.2, -13, 14), (1.4, 12.5, 24), (3.6, -11, 33), (5.1, 12, -33)):  # 樹根由兩側伸進來
        for k in range(6): an = a + k * 1.05; L = 4.5 + 2 * np.sin(k * 2.3); t = cl(((X - cx) * np.cos(an) + (Z - cz) * np.sin(an)) / L); d = abs(-(X - cx) * np.sin(an) + (Z - cz) * np.cos(an) + .5 * np.sin(t * 7 + k) * t + wx * .25); w = .22 * (1 - t) + .03; m = (t > 0) & (t < 1); rt = np.where(m, np.sqrt(cl(1 - (d / w) ** 2)), 0) * sm(1, .7, t); hsoil = np.maximum(hsoil, hsoil + rt * .5); soil = np.maximum(soil, rt * (.34 + .2 * n2))
    im, dr, q = line_im(); lotus(dr, q, 0, 2, 1.12, 2.52, 8, .06); lotus(dr, q, 0, 2, 2.75, 4.40, 16, .055, .5); lotus(dr, q, 0, 2, 4.68, 6.10, 24, .045); [dr.ellipse((*q(np.sin(k) * rr - .10, 2 + np.cos(k) * rr - .10), *q(np.sin(k) * rr + .10, 2 + np.cos(k) * rr + .10)), outline=255, width=4) for rr, nn in ((0, 1), (.36, 6), (.72, 12)) for k in np.arange(nn) / nn * 6.2832]
    for cz in (-31, -21, 16.5, 28): lotus(dr, q, 0, cz, .55, 1.45, 8, .05); lotus(dr, q, 0, cz, 1.55, 2.35, 16, .04, .5, False); dr.ellipse((*q(-.45, cz - .45), *q(.45, cz + .45)), outline=255, width=5)
    car = blur(np.asarray(im.resize((W, H), Image.BOX)) / 255., .7) * sm(.34, .50, n1 * .6 + n2 * .4 + .08)   # 風化磨掉一些
    stone = br * (.74 + .24 * n2 + .20 * n1) * (1 - .22 * chip) * (.80 + .20 * np.minimum(1, ed * 1.6)); lf = leaves(r, 5200, lambda x, z: .03 + .5 * float(4.6 < abs(x) < 7.4) + .22 * float(abs(x) > 14) + .30 * max(0, np.sin(z * .4 + x * .3)) ** 6)
    bed = bed * (1 - pv) * (1 - isl); fr = sm(.05, .5, bed)
    soil = soil * (1 - fr) + (.50 + .20 * (n1 - .5) + .16 * (n2 - .5) + .09 * (rip - .5)) * fr; hsoil = hsoil * (1 - fr) + (.30 + .10 * (rip - .5) + .05 * (n2 - .5)) * fr; hsoil = hsoil + isl * .16 * (.6 + .8 * n2)
    alb = np.where(pv > 0, soil * (1 - pv) + stone * pv, soil) - .30 * np.maximum(ck * pv, ck2 * .5 * (1 - fr)) - .26 * car * pv - ruts * (1 - fr); hgt = hsoil * (1 - pv) + (hs * .85 + .10 - .10 * chip + .04 * (n2 - .5)) * pv - .35 * ck * pv - .2 * ck2 * pv - ruts * (1 - fr) - .16 * car * pv
    lfk = lf * (1 - .55 * fr); alb = alb * (1 - lfk * .75) + lfk * .62; hgt = hgt + lfk * .10
    moss = sm(.50, .70, n1 * .55 + n3 * .45 + .16 * (1 - ed) * pave + .12 * sm(5.5, 9, abs(X)) - .22 * (R < 2.6)) * (1 - fr); moss = np.maximum(moss, isl); edge_m = sm(.02, .30, bed) * sm(.98, .5, bed); moss = np.maximum(moss, edge_m * .9); moss = np.maximum(moss, .85 * sm(1.1, .2, abs(R - 7.55)) * (1 - pv))
    pud = np.zeros((H, W)); wq = big(10, 20, 4, 77) - .5
    for cx, cz, rx, rz in ((2.9, 9.0, 2.6, 1.3), (-3.6, -8.2, 2.3, 1.2), (3.2, -16.5, 2.1, 1.4), (-2.8, 21.5, 2.6, 1.4), (-3.2, -25.0, 2.4, 1.3)): pud = np.maximum(pud, 1 - (np.hypot((X - cx) / rx, (Z - cz) / rz) + .62 * wq))
    wet = cl(pud * .95) * (1 - fr)
    save(0, alb, hgt, pv, moss, wet, 74, bed)

def ferry():   # 木棧道＋淺水。中央一座渡口平台，北側一段沉進水裡，看得到水下的板子
    r = np.random.default_rng(23); n1 = big(6, 12, 5, 31); n2 = big(30, 60, 4, 32); n3 = big(3, 6, 4, 33); P = []; Q = []
    def deck(out, cx, cz, L, half, horiz, miss, wd=(.86, 1.24), g=.040):   # 一條棧道：板子橫鋪
        t = 0.
        while t < L:
            w = min(r.uniform(*wd), L - t + .02); u = t + w / 2
            if r.random() >= miss(u):
                a0, a1 = -half + r.uniform(-.22, .16), half + r.uniform(-.16, .22); brk = r.random()
                if brk < .07: a1 = r.uniform(-half * .1, half * .7)
                elif brk < .14: a0 = r.uniform(-half * .7, half * .1)
                sk = r.uniform(-.025, .025); q = [(a0, t + g - sk), (a1, t + g + sk), (a1 + r.uniform(-.10, .10), t + w * .5 + sk), (a1, t + w - g + sk), (a0, t + w - g - sk), (a0 + r.uniform(-.10, .10), t + w * .5)]
                out.append([(cx + z, cz + x) if horiz else (cx + x, cz + z) for x, z in q])
            t += w
    HW = 4.1; deck(P, 0, -40, 28.6, HW, False, lambda u: .03 + .6 * (abs(u - 15) < 1.0)); deck(Q, 0, -11.4, 11.2, HW, False, lambda u: .16); deck(P, 0, -11.0, 1.6, HW, False, lambda u: .3); deck(P, 0, -1.4, 1.5, HW, False, lambda u: .2)
    deck(P, -6.6, 4.9, 13.2, 4.75, True, lambda u: .015, (.95, 1.25)); deck(P, 0, 9.75, 30.3, HW, False, lambda u: .03 + .6 * (abs(u - 13) < 1.0) + .5 * (abs(u - 23) < .9))
    for cz, cx, L in ((-19, 4.5, 12.4), (17.5, 4.5, 9.9)): deck(P, cx, cz, L, 1.9, True, lambda u: .06 + .4 * (u > L - 2))
    for cz, cx, L in ((-16, -16.6, 12.1), (27, -14.5, 10.0)): deck(P, cx, cz, L, 1.7, True, lambda u: .06 + .4 * (u < 2))
    nb = len(P); beam_ = []
    for s_ in (-1, 1):   # 兩側壓條與平台外框
        for z0, z1, x in ((-40, -11.6, 3.62), (10.0, 40, 3.62)):
            z = z0
            while z < z1: L = min(r.uniform(3.2, 5.6), z1 - z); (r.random() > .10) and beam_.append(wob([(s_ * x - .15, z + .04), (s_ * x + .15, z + .04), (s_ * x + .15, z + L - .04), (s_ * x - .15, z + L - .04)], r, .02)); z += L
        beam_.append(wob([(s_ * 6.55 - .20, .2), (s_ * 6.55 + .20, .2), (s_ * 6.55 + .20, 9.6), (s_ * 6.55 - .20, 9.6)], r, .02)); beam_ += [wob([(-6.3, 4.9 + s_ * 4.55 - .19), (6.3, 4.9 + s_ * 4.55 - .19), (6.3, 4.9 + s_ * 4.55 + .19), (-6.3, 4.9 + s_ * 4.55 + .19)], r, .02)]
    pave, br, hs, ed = shade_slabs(P, r, 6, tilt=.07, lo=.62, hi=.90); pb, bb, hb, eb = shade_slabs(beam_, r, 16, tilt=.03, lo=.80, hi=.96); ps, bs, hs2, es = shade_slabs(Q, r, 26, tilt=.12, lo=.5, hi=.9)
    ver = np.where((abs(X) < 6.9) & (abs(Z - 4.9) < 5) | (abs(X) > 4.6), 1, 0); grain = np.where(ver > 0, big(230, 10, 3, 44), big(9, 460, 3, 43)); gr2 = np.where(ver > 0, big(60, 5, 3, 46), big(5, 120, 3, 45)); g2 = grain * .55 + gr2 * .45
    im, dr, q = line_im()   # 釘頭與平台中央的渦紋
    for p in P: xs = [v[0] for v in p]; zs = [v[1] for v in p]; lng = max(xs) - min(xs) > max(zs) - min(zs); [dr.ellipse((*q(cx - .05, cz - .05), *q(cx + .05, cz + .05)), fill=255) for cx, cz in ([(min(xs) + .75, np.mean(zs) + d) for d in (-.2, .2)] + [(max(xs) - .75, np.mean(zs) + d) for d in (-.2, .2)] if lng else [(np.mean(xs) + d, min(zs) + .75) for d in (-.2, .2)] + [(np.mean(xs) + d, max(zs) - .75) for d in (-.2, .2)])]
    im2, d2_, q2 = line_im()
    for rr in (3.35, 3.05, 1.15): d2_.ellipse((*q2(-rr, 4.9 - rr), *q2(rr, 4.9 + rr)), outline=255, width=6 if rr > 3.2 else 4)
    for k in range(10):   # 波濤紋
        a = k / 10 * 6.2832; [d2_.arc((*q2(np.sin(a) * 2.1 - rr, 4.9 + np.cos(a) * 2.1 - rr), *q2(np.sin(a) * 2.1 + rr, 4.9 + np.cos(a) * 2.1 + rr)), 0, 360, fill=255, width=4) for rr in (.62, .40, .18)]
    nail = np.asarray(im.resize((W, H), Image.BOX)) / 255.; car = np.asarray(im2.resize((W, H), Image.BOX)) / 255. * sm(.36, .52, n1 * .6 + n2 * .4 + .10)
    wood = br * (.72 + .30 * (g2 - .5)) * (.84 + .16 * np.minimum(1, ed * 1.8)) + .10 * (n1 - .5) - .30 * nail - .10 * car; wbeam = bb * (.86 + .36 * (big(60, 5, 3, 48) - .5)) * (.72 + .28 * np.minimum(1, eb * 1.6))
    bank = sm(14.5, 19.8, abs(X) + 2.6 * (n3 - .5) * 2 + 1.0 * np.sin(Z * .35)); mud = .28 + .5 * (n1 - .5) + .35 * (n2 - .5) + .25 * bank; roots = cracks(27, 26, .018, .16); mud = mud + .10 * roots; hm = .06 + .30 * bank + .12 * (n1 - .5) + .06 * (n2 - .5) + .05 * roots
    sunk = bs * (.75 + .5 * (big(9, 460, 3, 49) - .5)) * (.6 + .4 * np.minimum(1, es * 1.6)); mud = mud * (1 - ps) + ps * (.30 + .75 * sunk); hm = hm * (1 - ps) + ps * (.26 + .06 * hs2)
    pv = np.maximum(cl(pave * (1 - .6 * sm(.72, .80, n2 * .7 + (1 - ed) * .4))), pb); lf = leaves(r, 1300, lambda x, z: .10 + .5 * float(3.0 < abs(x) < 4.4), (.09, .16)) * pave
    alb = mud * (1 - pv) + wood * pv; alb = alb * (1 - pb) + wbeam * pb; hgt = cl(hm) * (1 - pv) + (.62 + .16 * (hs - .5) + .07 * (g2 - .5) - .08 * nail - .06 * car) * pv; hgt = hgt * (1 - pb) + (.80 + .08 * (hb - .5)) * pb; alb = alb * (1 - lf * .6) + lf * .42
    moss = sm(.52, .72, n1 * .5 + n3 * .5 + .22 * (1 - ed) * pave + .14 * sm(3.0, 4.4, abs(X))) * (1 - .6 * (np.hypot(X, Z - 4.9) < 3.5)); near = np.asarray(Image.fromarray((np.maximum(pave, ps) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(70))) / 255.; depth = cl((1 - bank * 1.15) * (1.02 - 1.25 * near + .25 * (n3 - .5))) * (1 - pv)
    save(1, alb, hgt, pv, moss, depth)

HOLES = [(-7.5, -10.9, 7.5, 2.9), (7.7, -10.7, 7.0, 3.0), (.3, -11.0, 1.7, .95), (-10.4, -2.4, 5.0, 3.4), (10.6, 2.8, 4.7, 3.4), (-10.2, 10.8, 5.4, 3.6), (8.8, 17.8, 7.4, 3.2), (-10.5, 25.4, 4.8, 3.2), (10.4, 31, 5.2, 3.4), (10.6, -18.8, 4.4, 2.8), (-9.4, -25, 6.4, 3.4), (10.4, -31, 4.6, 3.)]   # 與 layout.js 的 HOLES 一致
def hole(x, z, k=1.): return min(((x - cx) / (rx * k)) ** 2 + ((z - cz) / (rz * k)) ** 2 for cx, cz, rx, rz in HOLES)
def bridge():   # 斷橋：白石橋面沿著石縫崩成幾段；缺掉的石板另外記下輪廓，軍團走到時由月光補出來
    r = np.random.default_rng(37); n1 = big(6, 12, 5, 51); n2 = big(30, 60, 4, 52); n3 = big(3, 6, 4, 53); hw = 9.7; DR = 4.7; G = .02
    P = [p for p in rows(r, -40, 40, -6.95, 6.95, 1.5, 2.1, 1.6, 2.7, G, lambda x, z: 1.0 if np.hypot(x, z - 3) < DR + .35 or abs(x) > 6.9 else 0, .015)]
    P = [[(float(np.clip(x, -6.95, 6.95)), z) for x, z in p] for p in P]
    for s_ in (-1, 1):
        z = -40
        while z < 40: L = r.uniform(1.6, 2.6); P.append(wob([(s_ * 7.03, z + G), (s_ * 7.98, z + G), (s_ * 7.98, z + L - G), (s_ * 7.03, z + L - G)], r, .015)); z += L
        z = -40.4
        while z < 40: L = r.uniform(1.9, 3.1); P.append(wob([(s_ * 8.05, z + G), (s_ * 9.8, z + G), (s_ * 9.8, z + L - G), (s_ * 8.05, z + L - G)], r, .02)); z += L
    for k, (r0, r1, n) in enumerate(((1.55, 2.5, 14), (2.56, 3.6, 20), (3.66, DR, 30))):
        for q in range(n): a0, a1 = (q + .5 * k) / n * 6.2832 + .02 / r0, (q + 1 + .5 * k) / n * 6.2832 - .02 / r0; m = 4; P.append(wob([(np.sin(a0 + (a1 - a0) * t / m) * r1, 3 + np.cos(a0 + (a1 - a0) * t / m) * r1) for t in range(m + 1)] + [(np.sin(a1 - (a1 - a0) * t / m) * r0, 3 + np.cos(a1 - (a1 - a0) * t / m) * r0) for t in range(m + 1)], r, .01))
    P.append([(np.sin(k / 36 * 6.2832) * 1.5, 3 + np.cos(k / 36 * 6.2832) * 1.5) for k in range(36)])
    mid = lambda p: (np.mean([v[0] for v in p]), np.mean([v[1] for v in p])); gone = [hole(*mid(p)) < 1 + r.uniform(-.22, .22) for p in P]; keep = [p for p, g in zip(P, gone) if not g]; lost = [p for p, g in zip(P, gone) if g]
    pave, br, hs, ed = shade_slabs(keep, r, 7, tilt=.07, lo=.66, hi=1.0); gp, gb, _, ge = shade_slabs(lost, r, 8, tilt=0, lo=.0, hi=1.)
    # 浮雕：圓心雲渦、外圈捲雲、鑲邊回紋、大板上的淺雲紋
    im = Image.new('L', (W * 2, H * 2), 0); d = ImageDraw.Draw(im); q = lambda x, z: ((x + SX / 2) * PX * 2, (z + SZ / 2) * PX * 2)
    def spiral(cx, cz, R0, turns, a0, sg, w): pts = [q(cx + np.cos(a0 + sg * t * turns * 6.283) * R0 * (1 - t) ** .8, cz + np.sin(a0 + sg * t * turns * 6.283) * R0 * (1 - t) ** .8) for t in np.linspace(0, .97, 60)]; d.line(pts, fill=255, width=int(w * PX * 2), joint='curve')
    for k in range(5): a = k / 5 * 6.283; spiral(np.cos(a) * .84, 3 + np.sin(a) * .84, .50, 1.3, a, 1, .08)
    for k in range(10): a = (k + .5) / 10 * 6.283; spiral(np.cos(a) * 3.08, 3 + np.sin(a) * 3.08, .44, 1.2, a + 2, 1 if k % 2 else -1, .08)
    for k in range(30): a = k / 30 * 6.283; d.line([q(np.cos(a) * 3.9, 3 + np.sin(a) * 3.9), q(np.cos(a + .06) * 4.45, 3 + np.sin(a + .06) * 4.45)], fill=255, width=5)
    for s_ in (-1, 1):
        for k in range(-40, 40): u = lambda a, b: q(s_ * (7.18 + a * .64), k + b * .94); d.line([u(0, 0), u(1, 0), u(1, .72), u(.32, .72), u(.32, .34), u(.68, .34)], fill=255, width=6)
    for cz in (-34, -22, -16.4, 11.4, 23, 29.5, 35):
        for cx in (-4.3, 0, 4.3):
            if abs(cx) > 0 or cz % 2: spiral(cx, cz, 1.05, 1.6, cz, 1 if cx <= 0 else -1, .11); spiral(cx + (1.4 if cx <= 0 else -1.4), cz + .5, .60, 1.2, cz + 2, -1 if cx <= 0 else 1, .09); d.line([q(cx - 1.6, cz + 1.25), q(cx - .6, cz + 1.0), q(cx + .8, cz + 1.3), q(cx + 1.8, cz + 1.05)], fill=255, width=6, joint='curve')
    c0 = blur(np.asarray(im.resize((W, H), Image.BOX)) / 255., 1.0); car = c0 * sm(.36, .46, n1 * .6 + n2 * .4 + .06)
    up = lambda a, f, k: np.asarray(Image.fromarray((cl(a) * 255).astype(np.uint8)).filter(f(k))) / 255.; solid = up(up(pave, ImageFilter.MaxFilter, 9), ImageFilter.MinFilter, 7); hf = np.min([((X - cx) / rx) ** 2 + ((Z - cz) / rz) ** 2 for cx, cz, rx, rz in HOLES], 0); solid = np.maximum(solid, ((hf > 1.24) & (up(gp, ImageFilter.MaxFilter, 5) < .5)).astype(float)); ghost0 = gp   # 石縫填實，崩口沿著石板邊
    ends = sm(-1, 1, (abs(Z) - 38.2 - 3.0 * (n1 - .5) - 1.6 * (big(14, 28, 2, 57) - .5)) / .35); solid = solid * sm(hw + .06, hw - .06, abs(X) + .32 * (n2 - .5)) * (1 - np.where(ends > .5, 1, 0)); near = blur(1 - solid, 26); bitten = near * 1.5 + .55 * (n2 - .5) + .30 * (big(120, 240, 2, 58) - .5); solid = blur(solid * (1 - sm(.70, .76, bitten)), .9)   # 邊角啃缺
    ck = cracks(39, 16, .010, .12) * sm(.42, .62, n3); ck2 = cracks(47, 60, .010) * sm(.10, .34, near); ck = cl(ck + ck2)
    chip = sm(.5, .72, n2 * .7 + (1 - ed) * .30); alb = br * (.80 + .20 * n2 + .20 * n1) * (.86 + .14 * np.minimum(1, ed * 1.8)) * (1 - .12 * chip) - .30 * ck; alb = np.where(pave > .3, alb, .34 + .2 * n2); alb = alb - .15 * car * (.7 + .3 * n2) + .05 * blur(car, 3)
    line = cl(1 - ge * 3.2) * (gp > .5); ghost = np.maximum(line, .62 * c0 * (gp > .5)) * .72 + .28 * gb * (gp > .5)   # 沒了的石板：高位是輪廓與雲紋，低位是每塊的亂數
    hgt = np.where(pave > .3, .57 + .30 * (hs - .5), .47) - .16 * ck - .13 * car - .05 * chip; hgt = cl(np.maximum(hgt, .34)) * solid; alb = cl(alb) * solid + ghost * (1 - solid) * .96; moss = sm(.60, .78, n1 * .5 + n3 * .5 + .18 * (1 - ed)); wet = sm(.58, .68, n3 * .7 + n1 * .3 + .10 * (.55 - hgt)) * solid + (1 - solid) * gb
    save(2, cl(alb), hgt, solid, moss, wet, 80)

def detail():   # 512 可平鋪：R 石面細孔 G 碎礫土 B 落葉與苔粒
    n = 512; f = fbm(n, 8, seed=61); g = fbm(n, 40, seed=62, oct=4); d1, e1 = voronoi(n, 260, 63); d2, _ = voronoi(n, 700, 64); h1 = fbm(n, 34, 10, 4, 67); h2 = fbm(n, 70, seed=68, oct=3); st = cl(.52 + .42 * (g - .5) + .34 * (f - .5) + .42 * (h1 - .5) + .30 * (h2 - .5) - .30 * sm(.70, .82, h2 * .6 + g * .4) - .22 * sm(.008, .0, warp(e1, .03, 65)) * sm(.5, .7, f)); pb = np.sqrt(cl(1 - (d1 / .030) ** 2)); pb2 = np.sqrt(cl(1 - (d2 / .016) ** 2)); so = cl(.30 + .35 * (g - .5) + .45 * pb * sm(.45, .6, f) + .28 * pb2)
    r = np.random.default_rng(66); im = Image.new('L', (n * 3, n * 3), 0); dr = ImageDraw.Draw(im)
    for k in range(900): x, y = r.uniform(0, n, 2); a = r.uniform(0, 6.28); L = r.uniform(7, 15); w = L * .36; c, s = np.cos(a), np.sin(a); v = int(r.uniform(70, 255)); [dr.polygon([(x + ox + p * c - q * s, y + oy + p * s + q * c) for p, q in ((0, -L), (w, 0), (0, L), (-w, 0))], fill=v) for ox in (0, n, 2 * n) for oy in (0, n, 2 * n)]
    lf = np.asarray(im.crop((n, n, 2 * n, 2 * n))) / 255.; Image.fromarray((np.dstack([st, so, cl(lf * .8 + .2 * g)]) * 255).astype(np.uint8)).save('assets/gdetail.webp', quality=86, method=6)
if __name__ == '__main__':
    import os; which = sys.argv[1:] or ['detail', 'temple', 'ferry', 'bridge']
    for k in which:
        if k in globals(): globals()[k](); print(k)
    print({f: os.path.getsize('assets/' + f) for f in sorted(os.listdir('assets')) if f[0] == 'g'})
