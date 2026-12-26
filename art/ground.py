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
def save(i, alb, hgt, pave, moss, wet, q=74):
    a = np.hstack([cl(alb), cl(hgt)]); Image.fromarray((a * 255).astype(np.uint8)).save(f'assets/g{i}a.webp', quality=q, method=6)
    m = np.dstack([cl(pave), cl(moss), cl(wet)]); Image.fromarray((m * 255).astype(np.uint8)).resize((256, 512), Image.BOX).save(f'assets/g{i}m.webp', quality=88, method=6)
    Image.fromarray((a * 255).astype(np.uint8)).resize((1024, 1024)).save(f'.tmp/g{i}.png')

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
    pave, br, hs, ed = shade_slabs(P, r, 5); chip = sm(.30, .62, n2 * .7 + n1 * .5 + (1 - ed) * .32 - .18); ck = cracks(9, 34, .020) * sm(.35, .6, n1); ck2 = cracks(19, 90, .016) * sm(.5, .65, n3)
    pv = cl(pave * (1 - .85 * sm(.62, .74, n2 * .6 + (1 - ed) * .5 * (n1 > .5)))); soil = .24 + .30 * (n1 - .5) + .34 * (n2 - .5); hsoil = .20 + .22 * (n1 - .3) + .16 * (n2 - .5)
    ruts = np.exp(-((abs(X) - 7.6 - wx * .5) / .5) ** 2) * .07
    for a, cx, cz in ((.6, -12, -20), (2.4, 13, -8), (4.2, -13, 14), (1.4, 12.5, 24), (3.6, -11, 33), (5.1, 12, -33)):  # 樹根由兩側伸進來
        for k in range(6): an = a + k * 1.05; L = 4.5 + 2 * np.sin(k * 2.3); t = cl(((X - cx) * np.cos(an) + (Z - cz) * np.sin(an)) / L); d = abs(-(X - cx) * np.sin(an) + (Z - cz) * np.cos(an) + .5 * np.sin(t * 7 + k) * t + wx * .25); w = .22 * (1 - t) + .03; m = (t > 0) & (t < 1); rt = np.where(m, np.sqrt(cl(1 - (d / w) ** 2)), 0) * sm(1, .7, t); hsoil = np.maximum(hsoil, hsoil + rt * .5); soil = np.maximum(soil, rt * (.34 + .2 * n2))
    ring = sum(np.exp(-((R - q) / .05) ** 2) for q in (2.65, 4.55, 6.25)); sig = np.exp(-(abs(np.sin(np.arctan2(X, Z - 2) * 4)) * R / .12) ** 2) * (R < 1.0)
    stone = br * (.70 + .30 * n2 + .20 * n1) * (1 - .28 * chip) * (.72 + .28 * np.minimum(1, ed * 1.6)); lf = leaves(r, 7000, lambda x, z: .04 + .5 * float(4.2 < abs(x) < 8.5) + .16 * (abs(x) > 8) + .35 * max(0, np.sin(z * .4 + x * .3)) ** 4)
    alb = np.where(pv > 0, soil * (1 - pv) + stone * pv, soil) - .34 * np.maximum(ck * pv, ck2 * .5) - .25 * sig - ruts; hgt = hsoil * (1 - pv) + (hs * .85 + .10 - .10 * chip + .05 * (n2 - .5)) * pv - .35 * ck * pv - .2 * ck2 * pv - ruts - .15 * sig
    alb = alb * (1 - lf * .75) + lf * .62; hgt = hgt + lf * .10
    moss = sm(.50, .70, n1 * .55 + n3 * .45 + .16 * (1 - ed) * pave + .10 * sm(4, 9, abs(X)) - .22 * (R < 2.6)); wet = sm(.58, .66, 1 - hgt * .55 - n3 * .42 + .06 * (n1 - .5)) * (1 - pv * .5); wet = np.maximum(wet, .5 * sm(.6, .75, n3))
    save(0, alb, hgt, pv, moss, wet)

def ferry():   # 木棧道＋淺水泥底
    r = np.random.default_rng(23); n1 = big(6, 12, 5, 31); n2 = big(30, 60, 4, 32); n3 = big(3, 6, 4, 33); P = []; ang = []
    def deck(cx, cz, L, half, horiz, miss):   # 一條棧道：板子橫鋪
        t = 0.
        while t < L:
            w = r.uniform(.42, .66); u = t + w / 2; gap = r.random() < miss(u); 
            if not gap:
                a0, a1 = -half + r.uniform(-.35, .3), half + r.uniform(-.3, .35); brk = r.random(); 
                if brk < .10: a1 = r.uniform(-half * .2, half * .7)
                elif brk < .20: a0 = r.uniform(-half * .7, half * .2)
                sk = r.uniform(-.05, .05); g = .035; q = [(a0, t + g - sk), (a1, t + g + sk), (a1 + r.uniform(-.12, .12), t + w * .5 + sk), (a1, t + w - g + sk), (a0, t + w - g - sk), (a0 + r.uniform(-.12, .12), t + w * .5)]
                P.append([(cx + z, cz + x) if horiz else (cx + x, cz + z) for x, z in q]); ang.append(horiz)
            t += w
    deck(0, -40, 80, 5.0, False, lambda u: .05 + .5 * (abs(u - 22) < 1.1) + .45 * (abs(u - 61) < .9))
    for cz, cx, L in ((-19, 5.4, 11.5), (17.5, 5.4, 9.0)): deck(cx, cz, L, 2.0, True, lambda u: .10 + .4 * (u > L - 2))
    for cz, cx, L in ((-3, -16.6, 11.2), (27, -14.5, 9.1)): deck(cx, cz, L, 1.8, True, lambda u: .10 + .4 * (u < 2))
    pave, br, hs, ed = shade_slabs(P, r, 6, tilt=.12, lo=.45, hi=.98); hz = big(4, 160, 4, 41); hx_ = big(80, 8, 4, 42)   # 木紋：順著板子方向
    grain = np.where(abs(X) < 5.7, big(5, 400, 3, 43) * .6 + hz * .4, big(200, 10, 3, 44)); nail = np.zeros((H, W))
    beam = sum(np.exp(-((X - q) / .16) ** 2) for q in (-4.4, 0, 4.4)); wood = br * (.52 + .62 * (grain - .15)) * (.70 + .30 * np.minimum(1, ed * 1.8)) * (1 - .18 * beam) - .25 * sm(.66, .8, n1) 
    bank = sm(13.5, 19.5, abs(X) + 2.6 * (n3 - .5) * 2 + 1.0 * np.sin(Z * .35)); mud = .30 + .5 * (n1 - .5) + .35 * (n2 - .5) + .25 * bank; roots = cracks(27, 26, .018, .16); mud = mud + .10 * roots; sil = sm(.5, .7, n2) * .14; hm = .06 + .30 * bank + .12 * (n1 - .5) + .06 * (n2 - .5) + .05 * roots
    pv = cl(pave * (1 - .7 * sm(.70, .78, n2 * .7 + (1 - ed) * .4))); lf = leaves(r, 1800, lambda x, z: .15 + .5 * float(3.6 < abs(x) < 5.6), (.10, .18))
    alb = mud * (1 - pv) + wood * pv + sil * (1 - pv); hgt = cl(hm) * (1 - pv) + (.62 + .30 * (hs - .5) + .10 * (grain - .5)) * pv; alb = alb * (1 - lf * .6) + lf * .5 * .75
    moss = sm(.52, .72, n1 * .5 + n3 * .5 + .22 * (1 - ed) * pave + .10 * sm(3.4, 5.2, abs(X))); depth = cl((1 - bank * 1.15) * (.75 + .5 * (n3 - .3))) * (1 - pv)
    save(1, alb, hgt, pv, moss, depth)

def bridge():   # 斷橋：白石橋面，邊緣崩落成缺口，之外全是雲
    r = np.random.default_rng(37); n1 = big(6, 12, 5, 51); n2 = big(30, 60, 4, 52); n3 = big(3, 6, 4, 53); hw = 9.7; P = []; R = np.hypot(X, Z - 3)
    P += [p for p in rows(r, -40, 40, -6.95, 6.95, 1.5, 2.1, 1.5, 2.6, .03, lambda x, z: 1.0 if np.hypot(x, z - 3) < 6.9 or abs(x) > 6.9 else .012, .02)]
    P = [[(float(np.clip(x, -6.95, 6.95)), z) for x, z in p] for p in P]
    for s_ in (-1, 1):  # 兩側回紋鑲邊與外緣大石
        z = -40
        while z < 40: L = r.uniform(1.6, 2.6); P.append(wob([(s_ * 7.08, z + .03), (s_ * 7.98, z + .03), (s_ * 7.98, z + L - .03), (s_ * 7.08, z + L - .03)], r, .02)); z += L
        z = -40.4
        while z < 40: L = r.uniform(1.9, 3.1); P.append(wob([(s_ * 8.12, z + .03), (s_ * 9.8, z + .03), (s_ * 9.8, z + L - .03), (s_ * 8.12, z + L - .03)], r, .03)); z += L
    for k, (r0, r1, n) in enumerate(((2.3, 3.6, 16), (3.7, 5.3, 24), (5.4, 6.6, 36))):
        for q in range(n): a0, a1 = (q + .5 * k) / n * 6.2832 + .03 / r0, (q + 1 + .5 * k) / n * 6.2832 - .03 / r0; m = 4; P.append(wob([(np.sin(a0 + (a1 - a0) * t / m) * r1, 3 + np.cos(a0 + (a1 - a0) * t / m) * r1) for t in range(m + 1)] + [(np.sin(a1 - (a1 - a0) * t / m) * r0, 3 + np.cos(a1 - (a1 - a0) * t / m) * r0) for t in range(m + 1)], r, .012))
    P.append([(np.sin(k / 36 * 6.2832) * 2.2, 3 + np.cos(k / 36 * 6.2832) * 2.2) for k in range(36)])
    pave, br, hs, ed = shade_slabs(P, r, 7, tilt=.06, lo=.70, hi=1.0); base = np.maximum(pave, .0)
    # 浮雕：圓心雲渦、外圈捲雲、鑲邊回紋、大板上的淺雲紋
    im = Image.new('L', (W * 2, H * 2), 0); d = ImageDraw.Draw(im); q = lambda x, z: ((x + SX / 2) * PX * 2, (z + SZ / 2) * PX * 2)
    def spiral(cx, cz, R0, turns, a0, sg, w): pts = [q(cx + np.cos(a0 + sg * t * turns * 6.283) * R0 * (1 - t) ** .8, cz + np.sin(a0 + sg * t * turns * 6.283) * R0 * (1 - t) ** .8) for t in np.linspace(0, .97, 60)]; d.line(pts, fill=255, width=int(w * PX * 2), joint='curve')
    for k in range(6): a = k / 6 * 6.283; spiral(np.cos(a) * 1.25, 3 + np.sin(a) * 1.25, .72, 1.4, a, 1, .10)
    for k in range(12): a = (k + .5) / 12 * 6.283; spiral(np.cos(a) * 4.5, 3 + np.sin(a) * 4.5, .62, 1.3, a + 2, 1 if k % 2 else -1, .09)
    for k in range(36): a = k / 36 * 6.283; d.line([q(np.cos(a) * 5.75, 3 + np.sin(a) * 5.75), q(np.cos(a + .05) * 6.3, 3 + np.sin(a + .05) * 6.3)], fill=255, width=5)
    for s_ in (-1, 1):
        for k in range(-40, 40): x0 = s_ * 9.62; u = lambda a, b: q(s_ * (7.21 + a * .64), k + b * .94); d.line([u(0, 0), u(1, 0), u(1, .72), u(.32, .72), u(.32, .34), u(.68, .34)], fill=255, width=6)
    for cz in (-31, -23, -15, 15, 23, 31):
        for cx in (-4.3, 0, 4.3):
            if abs(cx) > 0 or cz % 2: spiral(cx, cz, 1.15, 1.6, cz, 1 if cx <= 0 else -1, .12); spiral(cx + (1.5 if cx <= 0 else -1.5), cz + .5, .65, 1.2, cz + 2, -1 if cx <= 0 else 1, .10); d.line([q(cx - 1.6, cz + 1.25), q(cx - .6, cz + 1.0), q(cx + .8, cz + 1.3), q(cx + 1.8, cz + 1.05)], fill=255, width=6, joint='curve')
    car = blur(np.asarray(im.resize((W, H), Image.BOX)) / 255., 1.0); car = car * sm(.36, .46, n1 * .6 + n2 * .4 + .08)   # 風化磨掉一些
    # 橋緣崩口
    bite = np.zeros((H, W)); 
    for cx, cz, rr in ((10.6, -27, 3.0), (-10.8, -12, 3.2), (10.9, 8, 2.8), (-10.4, 21, 2.4), (10.6, 30, 3.2), (-10.6, 35, 2.4), (-11, -33, 3.0), (10.7, -9, 2.0), (-10.9, 4, 2.0)): bite = np.maximum(bite, sm(1.25, .75, (np.hypot(X - cx, (Z - cz) * .8) + 1.5 * (n1 - .5) + .5 * (n2 - .5)) / rr))
    ends = sm(-1, 1, (abs(Z) - 38.2 - 3.0 * (n1 - .5) - 1.6 * (big(14, 28, 2, 57) - .5)) / .35); solid = sm(hw + .06, hw - .06, abs(X) + .32 * (n2 - .5)) * (1 - np.where(bite > .5, 1, 0)) * (1 - np.where(ends > .5, 1, 0)); solid = blur(solid, 1.2)
    ck = cracks(39, 22, .012, .12) * sm(.42, .62, n3); ck2 = cracks(47, 70, .010) * sm(.55, .7, n1); near = blur(1 - solid, 26); ck = cl(ck + ck2 * sm(.12, .4, near) * 1.2)
    chip = sm(.5, .72, n2 * .7 + (1 - ed) * .30); alb = br * (.80 + .16 * n2 + .14 * n1) * (.74 + .26 * np.minimum(1, ed * 1.8)) * (1 - .15 * chip) - .36 * ck; alb = np.where(pave > .3, alb, .16 + .2 * n2); alb = alb - .20 * car * (.7 + .3 * n2) + .05 * blur(car, 3)
    hgt = np.where(pave > .3, .55 + .32 * (hs - .5), .40) - .20 * ck - .16 * car - .05 * chip; hgt = cl(np.maximum(hgt, .34)) * solid; moss = sm(.60, .78, n1 * .5 + n3 * .5 + .18 * (1 - ed)); wet = sm(.60, .70, n3 * .7 + n1 * .3 + .10 * (.55 - hgt))
    save(2, cl(alb), hgt, solid, moss, wet, 78)

def detail():   # 512 可平鋪：R 石面細孔 G 碎礫土 B 落葉與苔粒
    n = 512; f = fbm(n, 8, seed=61); g = fbm(n, 40, seed=62, oct=4); d1, e1 = voronoi(n, 260, 63); d2, _ = voronoi(n, 700, 64); st = cl(.5 + .55 * (g - .5) + .35 * (f - .5) - .5 * sm(.012, .004, d1) - .25 * sm(.010, .0, warp(e1, .03, 65)) * sm(.5, .7, f)); pb = np.sqrt(cl(1 - (d1 / .030) ** 2)); pb2 = np.sqrt(cl(1 - (d2 / .016) ** 2)); so = cl(.30 + .35 * (g - .5) + .45 * pb * sm(.45, .6, f) + .28 * pb2)
    r = np.random.default_rng(66); im = Image.new('L', (n * 3, n * 3), 0); dr = ImageDraw.Draw(im)
    for k in range(900): x, y = r.uniform(0, n, 2); a = r.uniform(0, 6.28); L = r.uniform(7, 15); w = L * .36; c, s = np.cos(a), np.sin(a); v = int(r.uniform(70, 255)); [dr.polygon([(x + ox + p * c - q * s, y + oy + p * s + q * c) for p, q in ((0, -L), (w, 0), (0, L), (-w, 0))], fill=v) for ox in (0, n, 2 * n) for oy in (0, n, 2 * n)]
    lf = np.asarray(im.crop((n, n, 2 * n, 2 * n))) / 255.; Image.fromarray((np.dstack([st, so, cl(lf * .8 + .2 * g)]) * 255).astype(np.uint8)).save('assets/gdetail.webp', quality=86, method=6)
if __name__ == '__main__':
    import os; which = sys.argv[1:] or ['detail', 'temple', 'ferry', 'bridge']
    for k in which:
        if k in globals(): globals()[k](); print(k)
    print({f: os.path.getsize('assets/' + f) for f in sorted(os.listdir('assets')) if f[0] == 'g'})
