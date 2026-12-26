# 雕塑用材質：每個都是 fn(P 位置, N 法線, ao 遮蔽, cav 凹凸(+凸 -凹), t 沿管線位置) → 底色、發光、光滑、微高度
import numpy as np
from sculpt import noise, vor, warp, crack, ss, cl, lerp, F32, TAU
from lib import P as C, mix, hexc
def col(h): return hexc(h) if isinstance(h, str) else np.asarray(h, float)
def m(reg):
    def d(f): f.reg = reg; return f
    return d
def mixc(a, b, t): return a * (1 - t)[:, None] + b * t[:, None]
def stone(base=(.20, .24, .29), cr=.55, cf=4.6, cw=.030, moss=.0, glow_ao=.25, seed=0, reg='stone', carve=None, wear=1., grain=1.):
    """石雕：大塊色差、鑿痕、凸稜磨白、凹處積黑、發光裂縫、朝上處長苔"""
    base = col(base)
    @m(reg)
    def f(P, N, ao, cav, t):
        n1 = noise(P, 3.2, 3, seed); n2 = noise(P, 14, 3, seed + 5); n3 = noise(P, 46, 2, seed + 9); v = .62 + .55 * (n1 - .5) + .42 * (n2 - .5) + .28 * grain * (n3 - .5); c = base[None] * (v * (.55 + .45 * ao))[:, None]
        w = ss(.12, .75, cav) * (.5 + .9 * n2) * wear; c = mixc(c, base[None] * 2.35 + .05, cl(w)); d = ss(-.10, -.75, cav); c = c * (1 - .62 * d)[:, None]; h = .0045 * (n2 - .5) + .0022 * grain * (n3 - .5) + .006 * (n1 - .5); g = np.zeros(len(P))
        if cr > 0: k = crack(P, cf, cw, seed + 3, .16) * ss(.36, .56, noise(P, 2.6, 2, seed + 11)); g = k * cr; c = c * (1 - .75 * k)[:, None]; h = h - .014 * k
        if moss > 0: q = ss(.15, .75, N[:, 2]) * ss(.62 - moss * .5, .80 - moss * .5, n1 * .6 + n2 * .4) * (1 - g); mc = mixc(np.array([[.035, .085, .050]]), np.array([[.13, .22, .105]]), n3); c = mixc(c, mc, q); h = h + .007 * q * (.5 + n3)
        if carve: k2 = carve(P); h = h - .010 * k2; c = c * (1 - .45 * k2)[:, None]
        return dict(rgb=c, glow=g, gloss=.18 + .20 * cl(w), h=h)
    return f
def flat(c, gloss=.3, glow=0., reg='plain', var=.25, f=9, bump=.002, seed=0, edge=.5, dark=.4):
    c = col(c)
    @m(reg)
    def q(P, N, ao, cav, t): n = noise(P, f, 3, seed); a = c[None] * (1 + var * 2 * (n - .5))[:, None]; a = a * (1 - dark * ss(-.1, -.8, cav))[:, None]; a = mixc(a, a * 1.7 + .02, edge * ss(.15, .8, cav)); return dict(rgb=a, glow=glow, gloss=gloss, h=bump * n)
    return q
def gold(gloss=.86, glow=0., seed=0, tarn=.5):
    @m('metal')
    def q(P, N, ao, cav, t): n = noise(P, 8, 3, seed); s = noise(P, 60, 2, seed, (1, 1, .15)); a = np.array([[.95, .52, .12]]) * (.80 + .35 * n + .12 * (s - .5))[:, None]; k = cl(ss(-.02, -.5, cav) + ss(.55, .25, ao) * .7) * tarn * 1.5; a = mixc(a, np.array([[.16, .075, .022]]), cl(k)); a = mixc(a, np.array([[1., .82, .46]]), ss(.2, .8, cav) * .8); return dict(rgb=a, glow=glow, gloss=gloss - .35 * cl(k), h=.0015 * (s - .5) - .002 * k)
    return q
def fire(c0, c1, g0=.95, g1=.35, reg='flame', axis=None, seed=0, streak=(6, 6, 1.5), con=1.):
    """火：根部白熱、往外轉深、向上拉絲；發光量＝熱度，顏色由 shader 依階級給。axis(P,t)->0..1 由根到尖"""
    @m(reg)
    def q(P, N, ao, cav, t):
        k = axis(P, t) if axis else t; w = warp(P, .16, 4, seed); n = noise(w, 3.0, 3, seed, streak); n2 = noise(w, 7., 2, seed + 5, streak); s = ss(.36, .64, n * .7 + n2 * .3); g = lerp(g0, g1, cl(k + .25 * (n2 - .5))) * (1 - con * .55 * (1 - s)); a = np.broadcast_to(np.array([[.5, .5, .5]]), (len(P), 3)); return dict(rgb=a, glow=cl(g), gloss=0., h=.016 * (s - .5))
    return q
def paper(c=(.80, .74, .60), glow=.6, ribs=None, seed=0, stain=.6, axis=2, zc=.5, zr=.4):
    """燈籠紙：竹骨壓痕、纖維、水漬、透光不均（中段最亮）"""
    c = col(c)
    @m('paper')
    def q(P, N, ao, cav, t):
        f = noise(P, 40, 2, seed, (1, 1, .12)) * .5 + noise(P, 26, 2, seed + 3, (.2, .2, 1.6)) * .5; b = noise(P, 5, 3, seed + 7); r = ribs(P) if ribs else np.zeros(len(P)); a = c[None] * (.74 + .42 * f + .35 * (b - .5))[:, None]; sp = ss(.58, .74, noise(P, 7, 3, seed + 21)) * stain; a = mixc(a, a * np.array([[.52, .40, .26]]), sp); a = a * (1 - .55 * r)[:, None]; e = 1 - cl(np.abs(P[:, axis] - zc) / zr) ** 2 * .75; g = glow * e * (.55 + .9 * b) * (1 - .55 * r) * (1 - .45 * sp) * (.7 + .3 * ao); return dict(rgb=a, glow=cl(g), gloss=.22, h=.0035 * (f - .5) + .009 * r + .006 * (b - .5))
    return q
def wood(c=(.17, .105, .062), glowc=0., seed=0, st=(9, 9, 1), gloss=.25, crackw=.5):
    c = col(c)
    @m('wood')
    def q(P, N, ao, cav, t): Q = warp(P, .06, 3, seed); g = noise(Q, 5.5, 4, seed, st); r = .5 + .5 * np.sin(noise(Q, 1.6, 2, seed + 4, st) * 46); k = ss(.66, .76, noise(Q, 4., 3, seed + 8, st)) * crackw; a = c[None] * (.62 + .85 * (g - .5) + .40 * r)[:, None]; a = a * (1 - .75 * k)[:, None] * (.6 + .4 * ao)[:, None]; a = mixc(a, c[None] * 2.4 + .03, ss(.15, .8, cav) * .65); a = a * (1 - .5 * ss(-.1, -.7, cav))[:, None]; return dict(rgb=a, glow=k * glowc, gloss=gloss, h=.005 * (g - .5) + .003 * (r - .5) - .010 * k)
    return q
def cloth(c=(.05, .07, .13), trim=None, trimf=None, seed=0, weave=60, gloss=.14, pat=None, patc=(.8, .5, .15), glow=0.):
    c = col(c)
    @m('cloth')
    def q(P, N, ao, cav, t):
        n = noise(P, 5, 3, seed); w = noise(P, weave, 1, seed + 2); a = c[None] * (.75 + .55 * n + .25 * (w - .5))[:, None] * (.55 + .45 * ao)[:, None]; a = mixc(a, a * 1.9 + .012, ss(.1, .7, cav) * .7); a = a * (1 - .45 * ss(-.05, -.6, cav))[:, None]; g = np.zeros(len(P)); gl = np.full(len(P), gloss)
        if trimf is not None: k = trimf(P, t); a = mixc(a, col(trim)[None] * (.7 + .5 * n)[:, None], k); gl = gl + .45 * k
        if pat is not None: k = pat(P, t); a = mixc(a, col(patc)[None] * (.8 + .4 * n)[:, None], k); g = g + k * glow
        return dict(rgb=a, glow=g, gloss=gl, h=.0016 * (w - .5) + .003 * (n - .5))
    return q
def fur(c=(.72, .80, .86), c2=(.30, .42, .56), dirf=None, seed=0, st=(1, .22, .5), gloss=.25, glow=None):
    c, c2 = col(c), col(c2)
    @m('fur')
    def q(P, N, ao, cav, t): h1 = noise(warp(P, .05, 7, seed), 17, 3, seed, st); n = noise(P, 4, 2, seed + 4); k = cl(.25 + .9 * (h1 - .35) + .5 * (n - .5) + .3 * N[:, 2]); a = mixc(c2[None], c[None], k) * (.55 + .45 * ao)[:, None]; a = mixc(a, c[None] * 1.15, ss(.2, .8, cav) * .5); a = a * (1 - .5 * ss(-.1, -.7, cav))[:, None]; g = 0. if glow is None else glow(P, N, ao, cav); return dict(rgb=a, glow=g, gloss=gloss, h=.008 * (h1 - .5))
    return q
def mask(c=(.86, .87, .85), marks=None, markc=(.05, .55, .55), markg=.0, eyes=None, seed=0, gloss=.55):
    """漆面具：上釉白底、細冰裂、畫上去的紋樣。marks(P)->0..1；eyes(P)->0..1 發光"""
    c = col(c)
    @m('skin')
    def q(P, N, ao, cav, t):
        n = noise(P, 5, 3, seed); ic = crack(P, 9, .010, seed + 2, .05) * ss(.45, .62, noise(P, 3, 2, seed + 6)); a = c[None] * (.88 + .22 * (n - .5))[:, None] * (.62 + .38 * ao)[:, None]; a = a * (1 - .28 * ic)[:, None]; a = a * (1 - .40 * ss(-.08, -.6, cav))[:, None]; g = np.zeros(len(P)); h = -.004 * ic
        if marks: k = marks(P); a = mixc(a, col(markc)[None] * (.8 + .4 * n)[:, None], k); g = g + markg * k
        if eyes: k = eyes(P); a = mixc(a, np.array([[.9, 1., 1.]]), k); g = np.maximum(g, k)
        return dict(rgb=a, glow=g, gloss=gloss, h=h)
    return q
def feather(c=(.035, .045, .075), hi=(.10, .20, .30), tip=None, seed=0, glow=0., st=(6, 1, 6), gloss=.45):
    c, hi = col(c), col(hi)
    @m('feather')
    def q(P, N, ao, cav, t): n = noise(P, 4, 2, seed); b = noise(P, 22, 2, seed + 3, (1, .3, 1)); a = mixc(c[None], hi[None], cl(.15 + .7 * (b - .35) + .5 * ss(0, .7, cav))) * (.55 + .45 * ao)[:, None]; k = tip(P, t) if tip else np.zeros(len(P)); return dict(rgb=a, glow=glow * k, gloss=gloss, h=.005 * (b - .5) + .002 * n)
    return q
def bark(c=(.075, .055, .055), hot=.8, seed=0, st=(5, 5, 1.2), veins=None, pale=(.20, .155, .15), hf=2.1):
    """怨墨枯木：深縱溝、溝底燒紅、節疤、凸處泛灰"""
    c = col(c)
    @m('bark')
    def q(P, N, ao, cav, t):
        Q = warp(P, .10, 3.2, seed); g = noise(Q, 4.6, 3, seed, st); r = 1 - np.abs(g - .5) * 2; gr = ss(.84, .97, r); f = noise(P, 34, 2, seed + 5, (1, 1, .4)); n = noise(P, 3, 2, seed + 9); a = c[None] * (.8 + .7 * (f - .5) + .5 * (n - .5))[:, None] * (.5 + .5 * ao)[:, None]; a = mixc(a, col(pale)[None], cl(ss(.1, .8, cav) * .55 + .16 * ss(.55, .8, f) * (1 - gr))); a = a * (1 - .8 * gr)[:, None]; h = -.016 * gr + .006 * (f - .5); q = gr * gr * ss(.56, .72, noise(P, hf, 2, seed + 13)) * hot
        if veins is not None: q = np.maximum(q, veins(P) * hot)
        return dict(rgb=a, glow=cl(q), gloss=.22, h=h)
    return q
def glowm(c, g=1., gloss=.4, reg='plain'):
    c = col(c)
    @m(reg)
    def q(P, N, ao, cav, t): return dict(rgb=np.broadcast_to(c, (len(P), 3)), glow=g, gloss=gloss, h=0. * P[:, 0])
    return q
def disc(P, c, r, soft=.012): return ss(r + soft, r - soft, np.linalg.norm(P - np.asarray(c, F32), axis=1))
def line(P, pts, w, soft=.006, sym=False, ax=(0, 2), yr=None, taper=True, smooth=True):
    """投影到平面上的筆畫（畫紋樣用）。ax 為取用的兩軸"""
    from sculpt import catmull; A = catmull([(p[0], p[1], 0) for p in pts], len(pts) * 5) if smooth and len(pts) > 2 else np.array([(p[0], p[1], 0) for p in pts], float); X = P[:, ax[0]]; X = np.abs(X) if sym else X; Y = P[:, ax[1]]; o = np.full(len(P), 9.); n = len(A) - 1
    for i in range(n):
        ex, ey = A[i + 1, 0] - A[i, 0], A[i + 1, 1] - A[i, 1]; l = ex * ex + ey * ey + 1e-12; t = np.clip(((X - A[i, 0]) * ex + (Y - A[i, 1]) * ey) / l, 0, 1); u = (i + t) / n; ww = w * (np.sin(np.pi * np.clip(u * .86 + .1, 0, 1)) ** .7 if taper else 1); o = np.minimum(o, np.hypot(X - A[i, 0] - ex * t, Y - A[i, 1] - ey * t) - ww)
    k = ss(soft, -soft, o); return k if yr is None else k * ((P[:, 1] >= yr[0]) & (P[:, 1] <= yr[1]))
def cun(f, amt=.6, fr=3.2, seed=0, hi=.5, st=(2.4, 2.4, .5)):
    """皴：在任何材質上再刷一層乾墨。直向的長筆觸壓黑，朝上的面留飛白；沿模型座標畫，不受貼圖接縫影響"""
    def q(P, N, ao, cav, t):
        r = f(P, N, ao, cav, t); Q = warp(P, .12, 1.6, seed + 21); n = noise(Q, fr, 3, seed + 31, st); b = noise(Q, fr * 7, 2, seed + 33, (st[0], st[1], st[2] * .4)); up = ss(-.2, .7, N[:, 2] * .8 + N[:, 0] * -.3)
        k = ss(.50, .60, n + .30 * (b - .5) - .10 * up) * amt; w = ss(.56, .66, 1 - n + .34 * (b - .5)) * up * hi; g = 1 - cl(np.asarray(r.get('glow', 0.)) * np.ones(len(P)) * 2)
        a = r['rgb'] * (1 - k * g)[:, None]; r['rgb'] = a + np.array([[.30, .34, .42]]) * (w * g * .55)[:, None]; return r
    q.reg = f.reg; return q
