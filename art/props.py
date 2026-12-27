# 場景物件（靜態）。單位公尺，腳底 z=0。glow 由場景依「軍團是否靠近」調整。
import math, random
from mathutils import Vector, Euler, Matrix, noise
import numpy as np
from lib import *
S, Cc = math.sin, math.cos
def rot(x, y, z): return Euler([math.radians(a) for a in (x, y, z)]).to_matrix()
STONE = mix(P['slate'], P['fog'], .55) * .95; STONEL = mix(P['fog'], P['moon'], .30) * .85; MOSS = mix(mix(P['slate'], P['cyan'], .13), P['gold'], .05) * .62; TIMBER = mix(mix(P['ink'], P['blood'], .13), P['slate'], .25) * 1.35; WOODG = mix(P['slate'], P['paper'], .16) * .75; TILE = mix(P['night'], P['slate'], .85) * 1.25; BARK = mix(P['ink'], P['slate'], .65) * 1.2; DEAD = mix(P['slate'], P['gold'], .16) * .8; NEEDLE = mix(P['slate'], P['cyan'], .12) * .75; WHITE = mix(P['fog'], P['moon'], .62) * .95; PAPER = P['paper'] * .75; BRONZE = mix(P['slate'], P['cyan'], .22) * .85
def mossy(c, k=.6): return lambda p, uv: mix(np.asarray(c) * (.82 + .30 * noise.noise(p * 2.1)), MOSS, k * smooth(.05, .5, noise.noise(p * 1.3 + Vector((5, 2, 1))) + .25 * uv[1]))
def st(m, size, c, r=(0, 0, 0), col=STONE, reg='stone', bev=.16, tp=(.95, .95), j=.015, lo=False, k=.6, **kw): m.slab(size, c, rot(*r), bevel=bev, taper=tp, jitter=j, lo=lo, col=mossy(col, k), region=reg, sharp=30, **kw)
def beam(m, a, b, r, col=TIMBER, seg=8, reg='wood', bands=(), bc=BRONZE, taper=.95):
    a, b = Vector(a), Vector(b); m.tube([a, a.lerp(b, .5), b], [r, r, r * taper], seg, col=lambda p, uv: np.asarray(col) * (.78 + .35 * noise.noise(p * 3)), region=reg, sharp=40, rep=(1, 2))
    for t in bands: q = a.lerp(b, t); d = (b - a).normalized(); m.tube([q - d * .05, q + d * .05], r * 1.12, seg, col=bc, region='metal', sharp=30)
def roof(m, w, d, h, at, R=rot(0, 0, 0), nu=10, nv=8, lift=.35, thick=.09, cut=None, col=TILE, ridge=True):
    """翹簷瓦頂：兩坡，簷角上翹"""
    A = Vector(at)
    def f(u, v): x = (u - .5) * w; y = (v - .5) * d; s = abs(v - .5) * 2; z = h * (1 - s) ** 1.35 + lift * (abs(u - .5) * 2) ** 5 * s ** 2 + lift * .35 * s ** 6; return A + R @ Vector((x * (1 + .05 * s), y, z))
    vs = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; uv = [(i / nu, abs(j / nv - .5) * 2) for j in range(nv + 1) for i in range(nu + 1)]; c = nu + 1; fs = [(j * c + i, j * c + i + 1, (j + 1) * c + i + 1, (j + 1) * c + i) for j in range(nv) for i in range(nu) if not (cut and cut((i + .5) / nu, (j + .5) / nv))]
    up = R @ Vector((0, 0, 1)); m.add(vs, fs, uv, col=mossy(col, .8), region='tile', sharp=50, rep=(2, 1)); m.add([p - up * thick for p in vs], [tuple(reversed(q)) for q in fs], uv, col=np.asarray(TIMBER) * .5, region='wood', sharp=50)
    for j in (0, nv): pts = [f(i / nu, j / nv) - up * thick * .5 for i in range(nu + 1)]; ok = [i for i in range(nu) if not (cut and cut((i + .5) / nu, .02 if j == 0 else .98))]; ok and m.tube([pts[i] for i in range(ok[0], ok[-1] + 2)], thick * .75, 4, col=np.asarray(col) * 1.5, region='stone')
    if ridge:
        lo = 0 if not cut else next((i for i in range(nu) if not cut((i + .5) / nu, .5)), nu); hi = nu if not cut else max([i for i in range(nu) if not cut((i + .5) / nu, .5)] + [0]) + 1
        if hi > lo:
            m.tube([f(lerp(lo / nu, hi / nu, k / 6), .5) + up * (.10 + (.16 * (abs(lerp(lo / nu, hi / nu, k / 6) - .5) * 2) ** 4)) for k in range(7)], .15, 6, flat=1.3, col=np.asarray(col) * 1.6, region='stone')
            for e in ([0] if lo == 0 else []) + ([1] if hi == nu else []): m.cloud(f(e, .5) + up * .38, .30, 1.15, .09, lambda q: R @ Vector((q.x * (1 if e else -1), 0, q.y)), seg=9, sides=4, col=np.asarray(col) * 1.7, region='stone')
    return f
def hexl(m, prof, at=(0, 0, 0), T=None, n=6, lift=0, col=STONE, k=.5, reg='stone', **kw):   # 六角石構件：稜角分明；lift 讓角落上翹（笠）
    O = Vector(at)
    def f(p, u, v): a = math.atan2(p.y, p.x); c = abs(((a / TAU * n) % 1) - .5) * 2; r = math.hypot(p.x, p.y); q = Vector((p.x, p.y, p.z + lift * c ** 4 * smooth(.18, .5, r))); return O + (T @ q if T else q)
    m.lathe(prof, n * (2 if lift else 1), fn=f, col=mossy(col, k), region=reg, sharp=24, **kw)
def petals(m, r0, r1, z0, z1, n, at=(0, 0, 0), T=None, col=STONEL):   # 覆蓮座
    O = Vector(at); q = lambda a, r, z: O + (T @ Vector((Cc(a) * r, S(a) * r, z)) if T else Vector((Cc(a) * r, S(a) * r, z)))
    for k in range(n): a = k / n * TAU; w = TAU / n * .46; m.add([q(a - w, r0, z1), q(a, r0 * 1.04, z1 + .02), q(a + w, r0, z1), q(a - w * 1.05, (r0 + r1) / 2, lerp(z1, z0, .35) + .02), q(a, (r0 + r1) / 2 * 1.10, lerp(z1, z0, .30) + .05), q(a + w * 1.05, (r0 + r1) / 2, lerp(z1, z0, .35) + .02), q(a, r1, z0)], [(0, 3, 4, 1), (1, 4, 5, 2), (3, 6, 4), (4, 6, 5)], [(0, 1), (.5, 1), (1, 1), (0, .5), (.5, .5), (1, .5), (.5, 0)], col=mossy(col, .35), region='stone', sharp=20)
def firebox(m, L, r, z0, z1, glow=1, n=6):   # 火袋：六根角柱、窗、裡面的魂火
    for k in range(n): a = (k + .5) / n * TAU; q = Vector((Cc(a) * r, S(a) * r, 0)); m.tube([L(q + Vector((0, 0, z0))), L(q + Vector((0, 0, z1)))], .042, 4, col=mossy(STONEL, .2), region='stone', sharp=20)
    for z in (z0 + .03, z1 - .03): m.lathe([(r * .92, z - .025), (r * 1.06, z - .025), (r * 1.06, z + .025), (r * .92, z + .025)], n, start=.5 / n * TAU, fn=lambda p, u, v: L(Vector(p)), close=(False, False), col=mossy(STONEL, .2), region='stone', sharp=20)
    if glow: m.lathe([(.04, z0), (r * .62, z0 + .06), (r * .70, (z0 + z1) / 2), (r * .45, z1 - .05), (.02, z1)], 6, fn=lambda p, u, v: L(Vector(p)), col=P['frost'], glow=1, region='flame', close=(False, False))
def cap(m, L, R, z, h, T=None, moss=.8):   # 六角笠：弧面、翹角、蕨手、寶珠
    hexl(m, [(R * .52, z - .02), (R * .97, z), (R, z + .05), (R * .74, z + h * .34), (R * .44, z + h * .66), (R * .22, z + h * .9), (R * .16, z + h)], at=L(Vector((0, 0, 0))), T=T, lift=R * .26, col=STONE * 1.12, k=moss * .55)
    for k in range(6): a = k / 6 * TAU + TAU / 12 * 0; q = Vector((Cc(a) * R * .99, S(a) * R * .99, z + R * .26 + .05)); m.tube([L(q), L(q + Vector((Cc(a) * .07, S(a) * .07, .07))), L(q + Vector((Cc(a) * .02, S(a) * .02, .13)))], [.05, .04, .02], 4, col=mossy(STONEL, .3), region='stone')
    m.lathe([(R * .20, z + h - .02), (R * .26, z + h + .05), (R * .13, z + h + .09), (R * .22, z + h + .20), (R * .17, z + h + .32), (.01, z + h + .46)], 8, fn=lambda p, u, v: L(Vector(p)), col=mossy(STONEL, .3), region='stone', sharp=40)
def toro(broken=False):   # 春日燈籠：六角基壇、覆蓮、圓竿帶節、中台、火袋、翹角笠、寶珠
    m = Mesh(301 + broken); hexl(m, [(.50, 0), (.52, .04), (.50, .16), (.44, .18)], k=.9); petals(m, .20, .42, .18, .31, 9)
    if broken:
        m.lathe([(.17, .30), (.15, .55), (.19, .60), (.19, .66), (.15, .70), (.155, .94), (.09, 1.02)], 9, col=mossy(STONE, .4), region='stone', sharp=30)
        T = rot(68, 8, 32); O = Vector((.72, -.42, .34)); L = lambda p: O + T @ Vector(p); hexl(m, [(.18, -.06), (.36, .02), (.38, .10), (.28, .14)], at=O, T=T); T2 = rot(158, 14, 70); O2 = Vector((-.55, .62, .52)); cap(m, lambda p: O2 + T2 @ Vector(p), .60, 0, .34, T2)
        for k in range(5): a = k * 1.35 + 1; st(m, (.22, .14, .12), (Cc(a) * .75, S(a) * .68, .05), (k * 9, 0, k * 40), lo=True)
        return m
    m.lathe([(.17, .30), (.145, .56), (.185, .61), (.195, .66), (.185, .71), (.145, .76), (.17, 1.04)], 10, col=mossy(STONE, .35), region='stone', sharp=30)
    T = rot(2.5, -2, 0); O = Vector((0, 0, 1.0)); L = lambda p: O + T @ Vector(p); petals(m, .17, .37, .16, .05, 9, O, T); hexl(m, [(.30, .13), (.40, .16), (.40, .23), (.31, .25)], at=O, T=T, k=.3); firebox(m, L, .265, .25, .72); cap(m, L, .53, .72, .34, T)
    for k in range(3): a = k * 2.2 + 1; st(m, (.18, .13, .10), (Cc(a) * .62, S(a) * .58, .04), (0, 0, k * 40), lo=True)
    return m
def yukimi():   # 雪見燈籠：三足、矮身、大笠
    m = Mesh(303); L = lambda p: Vector(p)
    for k in range(4): a = k / 4 * TAU + .5; m.tube([(Cc(a) * .26, S(a) * .26, .62), (Cc(a) * .50, S(a) * .50, .50), (Cc(a) * .58, S(a) * .58, .26), (Cc(a) * .50, S(a) * .50, .0)], [.12, .11, .08, .11], 5, col=mossy(STONE, .6), region='stone', sharp=30)
    hexl(m, [(.30, .54), (.46, .60), (.46, .68), (.34, .71)], k=.4); firebox(m, L, .36, .71, 1.12); cap(m, L, .80, 1.12, .32, None, 1.0); return m
def shide(m, at, d, L=.9, w=.20):   # 紙垂：之字折的白紙，隨風擺
    at = Vector(at); d = Vector(d).normalized(); f = Vector((0, 0, 1)).cross(d).normalized(); n = 4; h = L / (n - .4)   # 兩條紙從中間往外一階一階摺出去，摺面一深一淺
    for s in (-1, 1):
        for k in range(n): o = d * s * (w * .10 + w * .52 * k) + f * (.035 * (k % 2) + .02 * s); zt = -h * .74 * k; sl = .13 * w; q = d * s * w * .72; m.add([at + o + Vector((0, 0, zt)), at + o + q + Vector((0, 0, zt - sl)), at + o + q * 1.04 + f * .03 + Vector((0, 0, zt - h - sl)), at + o + f * .03 + Vector((0, 0, zt - h))], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], col=PAPER * (2.3 if k % 2 == 0 else 1.55), flut=lambda p, uv, k=k: min(1, (k + uv[1]) / n * .85), region='paper')
def rope(m, pts, r, tassels=(), sh=()):   # 注連繩：中段粗、兩股絞
    pts = [Vector(p) for p in pts]; n = len(pts) - 1; at = lambda t: pts[min(n - 1, int(t * n))].lerp(pts[min(n - 1, int(t * n)) + 1], t * n - min(n - 1, int(t * n)))
    for ph in (0, math.pi):
        c = []; N = 26
        for k in range(N + 1): t = k / N; q = at(t); d = (at(min(1, t + .02)) - at(max(0, t - .02))).normalized(); sd = d.cross(Vector((0, 0, 1))).normalized(); up = sd.cross(d); a = t * TAU * 5.5 + ph; rr = r * (.55 + .75 * S(math.pi * t)); c.append(q + (sd * Cc(a) + up * S(a)) * rr * .55)
        m.tube(c, lambda t: r * (.50 + .55 * S(math.pi * t)), 5, col=lambda p, uv: mix(P['paper'], P['gold'], .35) * (.56 + .26 * noise.noise(p * 5)), region='rope', rep=(1, 6), sharp=60)
    for t in tassels: q = at(t); m.lathe([(.05, 0), (.10, -.10), (.17, -.52), (.03, -.50)], 7, center=q, col=mix(P['paper'], P['gold'], .35) * .66, region='rope', flut=lambda p, uv: uv[1] * .5, close=(False, False))
    for t in sh: q = at(t); shide(m, q + Vector((0, 0, -r)), at(min(1, t + .05)) - at(max(0, t - .05)))
def gate():   # 倒塌的牌樓：左柱立、右柱斷、橫樑斜搭，掛著粗注連繩與紙垂
    m = Mesh(310); LAC = mix(P['slate'], P['paper'], .16) * 1.15
    for sx, H in ((-1, 5.4), (1, 3.0)):
        x = sx * 4.6; hexl(m, [(.98, 0), (1.0, .10), (.96, .34), (.86, .38)], (x, 0, 0), n=8, k=.9); petals(m, .56, .90, .38, .58, 12, (x, 0, 0)); beam(m, (x, 0, .5), (x + .10 * sx, .05, H), .44, LAC, 12, bands=(.10, .84) if sx < 0 else (.16,), bc=mix(BRONZE, P['gold'], .35))
        for sy in (-1, 1): st(m, (.34, .30, 1.7), (x, sy * .74, 1.15), (sy * 13, 0, 0), STONEL, k=.5); m.cloud((x, sy * .98, .75), .30, 1.2, .08, lambda q, sy=sy: Vector((0, q.x * sy, q.y)), seg=9, sides=4, col=mossy(STONEL, .3), region='stone')
    for k in range(7): a = k / 7 * TAU; m.tube([(4.7 + Cc(a) * .30, S(a) * .30, 2.9), (4.72 + Cc(a) * .33, S(a) * .33, 3.25 + .35 * S(k * 3))], [.15, .01], 4, col=TIMBER * 1.5, region='wood')
    beam(m, (-6.3, 0, 4.95), (-.9, .02, 4.78), .30, LAC, 8, bands=(.06, .26), bc=mix(BRONZE, P['gold'], .35)); beam(m, (-5.7, 0, 3.95), (1.7, -.10, 3.25), .25, LAC, 8, bands=(.10,)); beam(m, (-1.0, .02, 4.78), (3.4, -.45, 1.2), .29, LAC, 8, bands=(.5,)); beam(m, (3.0, -1.9, .28), (7.6, -.8, .32), .30, LAC, 8, bands=(.4,))
    m.slab((2.0, .16, 1.05), (-1.5, -.16, 4.10), rot(-6, 9, 0), bevel=.3, col=LAC * 1.1, region='wood'); m.slab((1.66, .10, .74), (-1.5, -.24, 4.10), rot(-6, 9, 0), bevel=.2, lo=True, col=mix(P['ink'], P['lamp'], .10) * 1.2, region='wood')
    G2 = (((( .50, 1.0), (.55, .89)), ((.06, .83), (.94, .86)), ((.36, .80), (.22, .55), (.05, .38)), ((.23, .56), (.22, .02)), ((.60, .80), (.49, .60), (.34, .44)), ((.54, .66), (.85, .67), (.74, .40), (.36, .02)), ((.52, .50), (.62, .41)), ((.50, .38), (.70, .18), (.98, .01))), (((.34, .98), (.08, .74)), ((.37, .72), (.05, .42)), ((.24, .56), (.24, .0)), ((.50, .87), (.93, .88)), ((.43, .61), (.98, .62)), ((.75, .61), (.74, .05), (.61, .11))))   # 匾額上的「夜行」兩字，金漆
    for q, ch in enumerate(G2):
        for sk in ch: m.tube([Vector((-1.5, -.24, 4.10)) + rot(-6, 9, 0) @ Vector((-.74 + .78 * q + .66 * x, -.075, -.31 + .62 * y)) for x, y in sk], lambda t: .046 - .016 * t, 4, .45, up=(0, 1, 0), col=Vector((1.0, .47, .15)) * 1.9, region='cloth', sharp=80)   # 不用金屬：背光時金屬全黑，字就看不見；偏橙是抵銷夜裡的藍光，不然會變綠
    for k in range(8): x = -5.9 + k * .64; st(m, (.36, .74, .18), (x, 0, 5.32), (0, 0, 0), LAC * 1.2, 'wood', lo=True, k=.1); st(m, (.22, 1.1, .15), (x, 0, 5.48), (0, 0, 0), LAC * 1.1, 'wood', lo=True, k=.1)
    roof(m, 6.6, 2.9, 1.05, (-4.0, 0, 5.55), rot(0, 2.5, 0), 14, 8, .75, .12, cut=lambda u, v: u > .78 and S(v * 9) > -.3); roof(m, 3.0, 2.2, .7, (6.4, 1.9, .65), rot(24, -20, 35), 7, 6, .5, cut=lambda u, v: u < .3 and v > .6)
    R = random.Random(4)
    for k in range(14): a = R.uniform(0, TAU); r = R.uniform(.9, 2.6); st(m, (R.uniform(.25, .6), R.uniform(.2, .45), R.uniform(.12, .28)), (5.2 + Cc(a) * r, S(a) * r, .08), (R.uniform(-20, 20), R.uniform(-20, 20), R.uniform(0, 180)), TILE * 1.5 if k % 3 else STONE, 'stone', lo=True)
    rope(m, [(-4.6, -.55, 3.9), (-3.2, -.70, 3.0), (-1.4, -.74, 2.55), (.4, -.72, 2.55), (1.8, -.62, 2.85), (2.9, -.52, 3.0), (4.6, -.45, 2.8)], .22, (.18, .5, .82), (.10, .27, .40, .60, .73, .90)); m.ao_dist = 1.4; return m
def buddha():   # 半埋的石佛頭：仰面，閉目，苔從一側爬上來；裂縫在軍團靠近時透光
    m = Mesh(380); T = rot(-40, 8, -4); O = Vector((0, 0, 1.12)); K = 1.78; g = lambda x, s: math.exp(-(x / s) ** 2)
    def face(x, z): 
        d = 0; X = abs(x); d += .035 * g(z - (.335 + .05 * Cc((X - .26) * 6)), .035) * smooth(.60, .40, X) * smooth(.02, .10, X); d -= .085 * g(X - .29, .17) * g(z - .19, .095); d += .070 * g(X - .29, .150) * g(z - .150, .062); sl = z - (.105 + .55 * (X - .29) ** 2); d -= .030 * g(sl, .014) * smooth(.17, .12, abs(X - .29))
        t = smooth(.30, -.10, z) * smooth(-.17, -.10, z); d += (.05 + .155 * t) * g(x, .050 + .045 * t) * smooth(-.18, -.11, z) * smooth(.46, .30, z); d += .075 * g(X - .095, .042) * g(z + .105, .045)
        d += .062 * g(x, .17) * g(z + .300 - .02 * Cc(x * 18), .036); d += .066 * g(x, .135) * g(z + .405, .042); d -= .040 * g(x, .19) * g(z + .350 + .03 * (x / .2) ** 2, .013); d -= .022 * g(x, .03) * g(z + .22, .05); d += .055 * g(x, .16) * g(z + .60, .10); d += .030 * g(X - .40, .16) * g(z + .12, .16); return d
    nu, nv = 48, 40; vs = []; uv = []
    def hd(a, e):
        x, y, z = S(a) * Cc(e), -Cc(a) * Cc(e), S(e); jw = 1 - .24 * smooth(-.05, -.95, z); p = Vector((x * .80 * jw, y * (.90 if y < 0 else .98), z * 1.05)); p.y += .05 * smooth(-.3, -.9, z)
        if y < 0: p.y -= face(p.x, p.z) * smooth(0, .35, -y) * 1.5
        return p * (1 + .010 * noise.noise(p * 6))
    au = lambda u: abs(2 * u - 1) ** 1.45 * (1 if u > .5 else -1) * math.pi   # 格線往臉的正面集中
    for j in range(nv + 1):
        for i in range(nu + 1): e = lerp(-1.25, 1.5708, j / nv); vs.append(O + T @ (hd(au(i / nu), e) * K)); uv.append((i / nu, j / nv))
    c = nu + 1; fs = [(j * c + i, j * c + i + 1, (j + 1) * c + i + 1, (j + 1) * c + i) for j in range(nv) for i in range(nu)]
    def colr(p, q):
        i = min(nu, round(q[0] * nu)); a, e = au(q[0]), lerp(-1.25, 1.5708, q[1]); l = hd(a, e); X = abs(l.x); dk = 1.0
        if l.y < 0: dk -= .72 * g(l.z - (.105 + .55 * (X - .29) ** 2), .026) * smooth(.19, .13, abs(X - .29)); dk -= .62 * g(l.x, .20) * g(l.z + .350 + .03 * (l.x / .2) ** 2, .024); dk -= .30 * g(X - .27, .16) * g(l.z - .235, .035); dk -= .28 * g(X - .13, .03) * g(l.z - .02, .13); dk -= .25 * g(l.x, .12) * g(l.z + .475, .03); dk += .22 * g(l.x, .05) * smooth(-.12, .0, l.z) * smooth(.40, .28, l.z)
        b = STONEL * 1.05 * (.86 + .22 * noise.noise(p * 1.6)) * dk; return mix(b, MOSS * 1.1, .80 * smooth(.02, .42, noise.noise(p * .9 + Vector((3, 0, 1))) * .7 + (l.x * .55 + .05)))
    m.add(vs, fs, uv, col=colr, region='stone', glow=.16, rep=(3, 2), sharp=70)
    for k in range(74):   # 螺髮
        q = k / 74; e = .44 + 1.10 * q ** .62; a = k * 2.39996; zz = S(e)
        if -Cc(a) < -.05 and zz < .60 + .10 * S(a) ** 2: continue
        p = hd(a, e); nrm = Vector((p.x / .64, p.y / .85, p.z / 1.1)).normalized(); Q = nrm.to_track_quat('Z', 'Y').to_matrix(); m.lathe([(.112, -.02), (.095, .05), (.0, .11)], 6, fn=lambda v, u, w, p=p, Q=Q: O + T @ ((p + Q @ Vector(v)) * K), col=mossy(STONE * .92, .7), region='stone', sharp=50, close=(False, False))
    m.blob(.34 * K, O + T @ (Vector((0, .10, 1.10)) * K), 1, (1, 1, .8), rot=T, col=mossy(STONE * .92, .7), region='stone')
    m.blob(.052 * K, O + T @ (Vector((0, -.865, .455)) * K), 1, col=P['frost'], glow=1, region='flame')   # 白毫
    for sx in (-1, 1):   # 長耳
        m.tube([O + T @ (Vector(q) * K) for q in ((sx * .70, -.10, .34), (sx * .84, -.12, .26), (sx * .88, -.14, .0), (sx * .80, -.18, -.28), (sx * .74, -.20, -.54), (sx * .66, -.18, -.60))], [.08 * K, .11 * K, .09 * K, .08 * K, .10 * K, .04 * K], 7, flat=.8, col=mossy(STONEL * 1.15, .3), region='stone', sharp=50)
    R = random.Random(9)
    for k in range(16): a = R.uniform(0, TAU); r = R.uniform(1.6, 2.7); s = R.uniform(.25, .75); st(m, (s * 1.3, s, s * .6), (Cc(a) * r, S(a) * r + .2, s * .12), (R.uniform(-20, 20), R.uniform(-20, 20), R.uniform(0, 180)), STONEL * R.uniform(.8, 1.05), lo=k > 5, k=.8)
    m.ao_dist = 1.4; return m
def bell():   # 掉落的梵鐘：側倒、裂一道口，裡面有魂光
    m = Mesh(385); T = rot(-101, 0, 0); O = Vector((0, .2, 1.02)); BZ = mix(BRONZE, P['gold'], .12) * 1.15; f = lambda p, u=0, v=0: O + T @ (Vector(p) - Vector((0, 0, 1.2))); cm = lambda p, uv: mix(BZ * (.8 + .4 * noise.noise(p * 2.4)), MOSS, .55 * smooth(.05, .45, noise.noise(p * 1.7)))
    crack = lambda u, v: abs(u - .80 - .03 * S(v * 14)) < .022 and v < .52
    m.lathe([(1.02, 0), (1.08, .03), (1.07, .16), (1.0, .20), (.97, .52), (1.0, .55), (1.0, .62), (.95, .66), (.92, 1.12), (.95, 1.15), (.95, 1.22), (.90, 1.25), (.86, 1.75), (.74, 2.0), (.46, 2.14), (.0, 2.18)], 24, fn=f, hole=crack, col=cm, region='metal', sharp=26, close=(False, False)); m.lathe([(.96, .02), (.88, .9), (.70, 1.7), (.0, 1.8)], 12, fn=f, col=P['ink'] * 1.5, region='metal', close=(False, False)); m.lathe([(.02, .30), (.20, .40), (.34, .62), (.30, .86), (.12, 1.05), (.02, 1.12)], 10, fn=f, wob=.15, col=P['frost'] * .8, glow=.8, region='flame', close=(False, False))
    for r in range(4):
        for k in range(12):
            if k % 3 == 2: continue
            a = k / 12 * TAU; z = 1.36 + r * .11; m.lathe([(.040, 0), (.034, .05), (.0, .07)], 5, fn=lambda v, u, w, a=a, z=z: f(Vector((Cc(a), S(a), 0)) * (.885 - .02 * r) + Vector((0, 0, z)) + rot(0, 90, math.degrees(a)) @ Vector(v)), col=BZ * 1.5, region='metal', close=(False, False))
    for a in (.4, .4 + math.pi): m.lathe([(.17, 0), (.15, .03), (.09, .05), (.0, .06)], 10, fn=lambda v, u, w, a=a: f(Vector((Cc(a) * .97, S(a) * .97, .42)) + rot(0, 90, math.degrees(a)) @ Vector(v)), col=BZ * 1.5, region='metal', close=(False, False))
    m.tube([f((-.30, 0, 2.08)), f((-.34, 0, 2.40)), f((0, 0, 2.58)), f((.34, 0, 2.40)), f((.30, 0, 2.08))], [.09, .10, .13, .10, .09], 6, col=BZ * 1.3, region='metal')
    for k in range(8): a = k * .8; st(m, (.5, .35, .2), (Cc(a) * 1.7, S(a) * 1.3, .06), (6 * S(k), 6, k * 37), STONE, lo=True, k=.9)
    beam(m, (-1.9, -1.3, .16), (1.5, -1.75, .20), .16, bands=(.2,)); m.ao_dist = 1.1; return m
def cedar():   # 神木殘幹：盤根、繫注連繩，頂端雷劈成尖
    m = Mesh(390); R = m.rng; f = lambda a: 1 + .16 * S(a * 5 + 1) + .10 * S(a * 9 + 2)
    prof = [(1.70, 0), (1.35, .25), (1.10, .7), (.98, 1.4), (.92, 2.4), (.88, 3.4), (.80, 4.3), (.60, 4.9)]
    def fn(p, u, v): a = u * TAU; r = math.hypot(p.x, p.y) * (1 + (f(a) - 1) * (1.7 - v)); z = p.z + (1.5 * abs(S(a * 1.5 + .6)) ** 2 + .5 * S(a * 7)) * smooth(.80, 1, v); return Vector((Cc(a + p.z * .05) * r + .10 * p.z * .6, S(a + p.z * .05) * r, z))
    m.lathe(prof, 22, fn=fn, col=lambda p, uv: mix(BARK * (1.0 + .5 * noise.noise(p * 2)), MOSS * 1.1, .75 * smooth(.0, .4, noise.noise(p * .8 + Vector((1, 0, 2))) + .25 * (1 - uv[1]))), region='bark', rep=(4, 3), sharp=50, close=(False, False)); m.lathe([(.80, 4.2), (.5, 3.9), (0, 3.7)], 12, col=DEAD * .5, region='wood', close=(False, False))
    for k in range(9): a = k / 9 * TAU + .3 * S(k * 2); L = 1.5 + 1.0 * R.random(); m.tube([Vector((Cc(a) * 1.0, S(a) * 1.0, .75)), Vector((Cc(a + .1) * 1.7, S(a + .1) * 1.7, .34)), Vector((Cc(a + .28) * (1.7 + L * .5), S(a + .28) * (1.7 + L * .5), .10)), Vector((Cc(a + .2) * (1.7 + L), S(a + .2) * (1.7 + L), -.08))], [.42, .28, .17, .03], 6, cap=False, col=lambda p, uv: mix(BARK, MOSS, .5 * smooth(0, .4, noise.noise(p))), region='bark')
    for k in range(4): a = k * 1.7 + .4; b = Vector((Cc(a) * .8, S(a) * .8, 2.9 + k * .35)); m.tube([b, b + Vector((Cc(a) * .9, S(a) * .9, .35)), b + Vector((Cc(a + .3) * 1.7, S(a + .3) * 1.7, .25))], [.17, .10, .01], 5, cap=False, col=BARK * 1.1, region='bark')
    rope(m, [(Cc(k / 10 * TAU) * 1.12 + .10, S(k / 10 * TAU) * 1.12, 1.95 - .10 * S(k / 10 * TAU)) for k in range(11)], .15, (), (.62, .70, .78, .86)); m.ao_dist = 1.5; return m
def fern():   # 蕨：羽葉向四周垂下
    m = Mesh(395); R = m.rng
    for k in range(12):
        a = k / 12 * TAU + R.uniform(-.2, .2); L = R.uniform(.40, .85); d = Vector((Cc(a), S(a), 0)); s = Vector((-S(a), Cc(a), 0)); c = MOSS * R.uniform(.55, .95); pt = lambda t: d * (L * t) + Vector((0, 0, L * (.95 * t - 1.05 * t * t) + .02)); w = lambda t: .092 * L / .7 * (S(math.pi * (t * .88 + .10)) ** .8)
        vs = []; uv = []; n = 3
        for j in range(n + 1): t = j / n; q = pt(t); vs += [q - s * w(t) - Vector((0, 0, .03)), q + Vector((0, 0, .02)), q + s * w(t) - Vector((0, 0, .03))]; uv += [(0, t), (.5, t), (1, t)]
        m.add(vs, [f for j in range(n) for f in ((j * 3, j * 3 + 1, j * 3 + 4, j * 3 + 3), (j * 3 + 1, j * 3 + 2, j * 3 + 5, j * 3 + 4))], uv, col=lambda p, q, c=c: np.asarray(c) * (.45 + .75 * q[1]) * (1.12 if q[0] == .5 else .92), flut=lambda p, q: q[1] * .5, region='feather')
    return m
def rock(seed=0):   # 庭石：一大二小，苔帽
    m = Mesh(397 + seed); R = m.rng
    for r, c, sq in (((.95, (0, 0, .30), (1.15, .85, .95)), (.55, (1.05, -.35, .14), (1.2, .9, .7)), (.38, (-.85, -.65, .08), (1.1, 1.0, .7))) if not seed else ((.80, (0, 0, .16), (1.5, 1.0, .62)), (.42, (-1.15, .30, .10), (1.0, 1.1, .8)))): m.blob(r, c, 4 if r > .5 else 2, sq, amp=.55, freq=1.9, cut=None, col=lambda p, uv: mix(STONE * (.80 + .3 * noise.noise(p * 2)), MOSS * 1.1, .9 * smooth(.30, .62, uv[1] * .7 + .30 + .45 * noise.noise(p * 2.6))), region='stone', sharp=44)
    return m
def pine(seed=1, needles=True):
    m = Mesh(320 + seed); R = m.rng; pts = [Vector((0, 0, -.2))]; d = Vector((.25 * S(seed), .2, 1)).normalized()
    for k in range(9): d = (d + Vector((R.uniform(-.42, .42), R.uniform(-.42, .42), .14))).normalized(); pts.append(pts[-1] + d * (.82 - .03 * k))
    m.tube(pts, lambda t: .40 * (1 - t) ** .8 + .06, 8, twist=2, col=lambda p, uv: BARK * (.8 + .4 * uv[1]), region='bark', tone=.3, cap=False, rep=(1, 3), sharp=50)
    for k in range(5): a = k / 5 * TAU + .4; m.tube([Vector((Cc(a) * .2, S(a) * .2, .40)), Vector((Cc(a) * .55, S(a) * .55, .16)), Vector((Cc(a + .3) * 1.15, S(a + .3) * 1.15, -.05))], [.20, .13, .02], 5, cap=False, col=BARK, region='bark')
    for k in range(9):
        b = pts[3 + k * 6 // 9]; a = k * 2.4 + seed; L = 2.1 - .13 * k + .5 * R.random(); e = b + Vector((Cc(a) * L, S(a) * L, .5 + .5 * R.random())); md = b.lerp(e, .5) + Vector((0, 0, .30 * S(k * 2) + .1)); m.tube([b, md, e], [.13 - .008 * k, .08, .015], 5, cap=False, col=BARK * 1.1, region='bark')
        for q in (.55, .8): c = b.lerp(e, q); aa = a + (1 if q < .7 else -1) * 1.0; m.tube([c, c + Vector((Cc(aa) * .7, S(aa) * .7, .28))], [.04, .004], 3, cap=False, col=BARK, region='bark')
        if needles:   # 針葉一片片疊成雲：扁圓頂＋外緣一圈針
            for q, (t, rr) in enumerate(((1.0, .78), (.70, .62)) if k % 2 == 0 else ((1.0, .66),)):
                c = b.lerp(e, t) + Vector((0, 0, .10 + .16 * q)); r = rr * (.85 + .4 * R.random()); n = 9; cc = mix(NEEDLE, P['night'], .35) * (.50 + .30 * R.random()); ph = R.random() * 6
                top = lambda p, uv, cc=cc: np.asarray(cc) * (.55 + .95 * uv[1]); ring = lambda f, z, w: [c + Vector((Cc(j / n * TAU + ph) * r * f * (1 + w * S(j * 2.7 + ph)), S(j / n * TAU + ph) * r * f * (1 + w * S(j * 2.7 + ph)), z)) for j in range(n)]
                A, B = ring(.92, -.05, .18), ring(.52, .16 * r + .04, .12); m.add(A + B + [c + Vector((0, 0, .26 * r + .05))], [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)] + [(n + j, n + (j + 1) % n, 2 * n) for j in range(n)], [(j / n, .25) for j in range(n)] + [(j / n, .7) for j in range(n)] + [(.5, 1)], col=top, flut=.32, region='moss', rep=(3, 1), sharp=70)
                for j in range(n): an = (j + .5) / n * TAU + ph; d = Vector((Cc(an), S(an), 0)); s2 = Vector((-S(an), Cc(an), 0)) * r * .24; m.add([c + d * r * .72 - s2 + Vector((0, 0, .03)), c + d * r * .72 + s2 + Vector((0, 0, .03)), c + d * r * (1.28 + .2 * S(j * 3.1)) + Vector((0, 0, -.12))], [(0, 1, 2)], [(0, .2), (1, .2), (.5, .9)], col=np.asarray(cc) * 1.15, flut=.45, region='moss')
    m.ao_dist = 1.2; return m
def wall():   # 殘牆：石基、灰泥剝落、瓦頂塌一角
    m = Mesh(330); st(m, (5.2, .72, .42), (0, 0, .21), (0, 0, 0), k=.9)
    def top(x): return 2.0 - .95 * smooth(.5, 2.2, x) - .10 * S(x * 5)
    n = 13; pts = [(-2.5 + 5 * k / n, top(-2.5 + 5 * k / n)) for k in range(n + 1)]
    for sy in (-1, 1): m.sheet(lambda u, v, sy=sy: Vector((-2.5 + 5 * u, sy * (.25 + .02 * S(u * 30 + v * 9)), .40 + (top(-2.5 + 5 * u) - .40) * v)), n, 4, col=lambda p, uv: mix(mix(WHITE * .55, STONE, .5 * smooth(-.1, .4, noise.noise(p * 1.8))), MOSS, .8 * smooth(1.2, .3, p.z)), region='stone', rep=(2, 1), sharp=50)
    m.sheet(lambda u, v: Vector((-2.5 + 5 * u, (v - .5) * .5, top(-2.5 + 5 * u))), n, 1, col=STONE * .8, region='stone'); [m.sheet(lambda u, v, x=x: Vector((x, (v - .5) * .5, .4 + (top(x) - .4) * u)), 3, 1, col=STONE * .8, region='stone') for x in (-2.5, 2.5)]
    roof(m, 3.2, 1.15, .32, (-1.05, 0, 2.0), rot(0, 1, 0), 8, 6, .10, .06, cut=lambda u, v: u > .82 and v < .5)
    for k in range(7): st(m, (.38, .28, .14), (1.0 + k * .28, -.55 - .25 * S(k * 2), .07), (8 * S(k), 6, k * 37), TILE * 1.5, 'tile', lo=True)
    m.ao_dist = 1.0; return m
def hall():   # 遠處的大殿：石階、列柱、塌陷的重簷
    m = Mesh(340)
    for k in range(5): st(m, (15 - k * .9, 3.6 - k * .62, .32), (0, 1.6 + k * .1, .16 + k * .30), (0, 0, 0), k=.8)
    st(m, (16, 9, 1.5), (0, 7.4, .75), (0, 0, 0), k=.7)
    for k in range(6):
        x = -6 + k * 2.4; H = 4.2 if k != 4 else 2.2; m.lathe([(.52, 1.5), (.50, 1.7), (.36, 1.82)], 8, center=(x, 4.2, 0), col=STONE, region='stone'); beam(m, (x, 4.2, 1.7), (x + (.0 if k != 4 else .3), 4.2, 1.6 + H), .30, bands=(.08, .9) if k != 4 else ())
        st(m, (.9, .9, .24), (x, 4.2, 1.7 + H), (0, 0, 0), TIMBER * 1.3, 'wood', lo=True, k=.2)
    beam(m, (-7.2, 4.2, 5.95), (3.2, 4.2, 5.95), .26); beam(m, (3.0, 4.2, 5.9), (6.6, 3.6, 3.7), .25)
    for x in (-4.8, -2.4, 0, 2.4): m.slab((2.0, .12, 3.4), (x, 6.2, 3.3), rot(0, 0, 0), bevel=.1, lo=True, col=TIMBER * .55, region='wood'); [m.slab((.62, .06, .9), (x + dx, 6.12, 3.7), rot(0, 0, 0), bevel=.1, lo=True, col=P['cyan'] * .5, glow=.42, region='paper') for dx in (-.42, .42)]
    roof(m, 18, 9, 2.6, (-.6, 6.6, 6.2), rot(0, 1.5, 0), 16, 10, 1.5, .22, cut=lambda u, v: u > .74 + .08 * S(v * 11) and v < .72); roof(m, 11, 5.2, 1.8, (-2.0, 7.2, 8.8), rot(0, -2.5, 0), 12, 8, 1.1, .2, cut=lambda u, v: u > .86)
    st(m, (12, 4.5, 1.6), (-2, 7.2, 8.3), (0, -1, 0), TIMBER * .8, 'wood', k=.2); roof(m, 5, 3.2, 1.0, (8.6, 1.8, 1.0), rot(16, 24, 30), 8, 6, .7, .15, cut=lambda u, v: u < .25 and v > .5)
    for sx in (-1, 1): m.blob(.7, (sx * 5.0, -.6, 1.75), 1, (.9, 1, 1), amp=.5, col=mossy(STONE), region='stone'); st(m, (1.5, 1.7, 1.2), (sx * 5.0, -.5, .6))
    m.ao_dist = 2.6; return m
def rubble(seed=0):
    m = Mesh(350 + seed); R = m.rng
    for k in range(9): a = R.uniform(0, TAU); r = .95 * math.sqrt(R.random()); s = R.uniform(.22, .62) * (1.15 - r * .5); st(m, (s * 1.3, s, s * .7), (Cc(a) * r, S(a) * r, s * .22), (R.uniform(-25, 25), R.uniform(-25, 25), R.uniform(0, 180)), STONE * R.uniform(.8, 1.2) if k % 4 else TILE * 1.4, 'stone' if k % 4 else 'tile', lo=k > 4, k=.8)
    m.tube([(-.6, .2, .3), (.1, -.1, .5), (.9, -.3, .16)], .10, 6, col=TIMBER, region='wood') if seed else None
    for k in range(5): a = k * 1.3; leaf(m, (Cc(a) * .5, S(a) * .5, .02), (Cc(a) * .6, S(a) * .6, 1), (Cc(a), S(a), 0), .5, .10, 'root', DEAD, 0, 'fur', flut=.6, curve=-.2)
    return m
def grass():
    m = Mesh(360); R = m.rng
    for k in range(13):
        a = R.uniform(0, TAU); r = .24 * R.random(); L = R.uniform(.28, .72); w = R.uniform(.030, .055); b = Vector((Cc(a) * r, S(a) * r, 0)); h = Vector((Cc(a), S(a), 0)); s = Vector((-S(a), Cc(a), 0)) * w; c = mix(DEAD * .62, NEEDLE * .9, R.random()); q = lambda t: b + h * (L * .85 * t * t) + Vector((0, 0, L * (1.0 * t - .42 * t * t)))
        m.add([q(0) - s, q(0) + s, q(.5) + s * .85, q(.5) - s * .85, q(.82) + s * .5, q(.82) - s * .5, q(1.08)], [(0, 1, 2, 3), (3, 2, 4, 5), (5, 4, 6)], [(0, 0), (1, 0), (1, .5), (0, .5), (1, .8), (0, .8), (.5, 1)], col=lambda p, uv: np.asarray(c) * (.40 + .60 * uv[1]), flut=lambda p, uv: uv[1], region='fur')
    return m
def stele():
    m = Mesh(370); st(m, (1.5, 1.0, .4), (0, 0, .2), (0, 0, 4)); m.blob(.5, (0, -.1, .42), 1, (1.3, 1.0, .5), amp=.3, cut=-.3, col=mossy(STONE), region='stone'); m.blob(.2, (0, -.72, .52), 1, (.9, 1.2, .8), amp=.2, col=mossy(STONE), region='stone')
    m.slab((.95, .22, 1.9), (0, .06, 1.55), rot(-5, 4, 0), bevel=.35, taper=(.94, .9), jitter=.02, col=mossy(STONE * 1.1, .5), region='stone'); m.slab((.62, .06, 1.2), (0, -.09, 1.52), rot(-5, 4, 0), bevel=.1, lo=True, col=STONE * .6, region='talisman')
    m.lathe([(.12, 0), (.30, .10), (.34, .26), (.10, .40)], 8, center=(.08, .05, 2.42), squash=(1.7, .5), wob=.2, col=mossy(STONE), region='stone'); return m
def burner():  # 殿前大香爐，缺一足、傾斜
    m = Mesh(375); T = rot(7, -6, 0); f = lambda p, u=0, v=0: T @ Vector(p) + Vector((0, 0, -.04)); st(m, (2.3, 2.3, .35), (0, 0, .17)); m.lathe([(.35, .85), (.75, .95), (.98, 1.25), (1.0, 1.5), (.88, 1.62), (1.06, 1.72), (1.06, 1.84), (.86, 1.84), (.70, 1.60), (.0, 1.5)], 14, fn=f, wob=.02, col=lambda p, uv: mix(BRONZE, MOSS, .5 * smooth(0, .4, noise.noise(p * 2))), region='metal', sharp=35)
    for k in range(3): a = k / 3 * TAU + .5; m.tube([f((Cc(a) * .55, S(a) * .55, 1.0)), f((Cc(a) * .80, S(a) * .80, .7)), f((Cc(a) * .66, S(a) * .66, .32))], [.18, .13, .16], 6, col=BRONZE, region='metal')
    for sx in (-1, 1): m.tube([f((sx * 1.0, 0, 1.75)), f((sx * 1.28, 0, 2.0)), f((sx * 1.15, 0, 2.35)), f((sx * .85, 0, 2.25))], .08, 5, col=BRONZE, region='metal')
    m.lathe([(.55, 1.62), (.3, 1.72), (.02, 1.75)], 8, fn=f, col=P['frost'] * .5, glow=.5, region='flame'); return m
# ---- 沉水渡口 ----
DRIFT = mix(WOODG, P['fog'], .35) * 1.15; ROT = mix(P['ink'], P['slate'], .8) * 1.2; ALG = mix(MOSS, P['cyan'], .07); HULL = mix(P['ink'], P['slate'], .55) * 1.7
def wet(c, h=.35): return lambda p, uv: mix(np.asarray(c) * (.80 + .35 * noise.noise(p * 2.3)), ALG * .7, .75 * smooth(h, -.05, p.z + .15 * noise.noise(p * 3)))
def plk(m, a, b, w, t, col=DRIFT, roll=0, **k):   # 一塊板：沿 a→b
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; R = d.to_track_quat('X', 'Z').to_matrix() @ rot(roll, 0, 0); m.slab((L, w, t), (a + b) / 2, R, bevel=.12, taper=(.97, .92), jitter=.02, lo=True, col=wet(col), region='wood', sharp=30, **k)
def plamp():   # 歪木樁掛紙燈
    m = Mesh(401); pts = [(0, 0, -.3), (.05, .02, .9), (.02, .05, 1.8), (.14, .02, 2.55)]; m.tube(pts, lambda t: .13 - .04 * t, 7, twist=.6, col=wet(DRIFT, .5), region='bark', rep=(1, 2)); m.tube([(-.25, .05, 2.28), (.12, .02, 2.42), (.62, -.03, 2.50), (.82, -.05, 2.42)], [.05, .06, .045, .03], 5, col=wet(DRIFT), region='wood'); m.tube([(.10, .02, 1.85), (.34, 0, 2.15), (.50, -.02, 2.46)], .03, 4, col=ROT, region='wood')
    for z in (1.15, 1.23, 1.31): m.lathe([(.135, z - .035), (.16, z), (.135, z + .035)], 7, center=(.03, .03, 0), col=PAPER * .55, region='rope', close=(False, False))
    m.tube([(.15, .1, 1.2), (.30, .2, .85), (.22, .25, .45), (.35, .3, .1)], .022, 4, col=PAPER * .5, region='rope'); c = Vector((.76, -.05, 1.86)); m.tube([c + Vector((0, 0, .55)), c + Vector((0, 0, .30))], .012, 3, col=ROT, region='rope')
    m.lathe([(.10, .30), (.13, .27), (.13, .24)], 8, center=c, col=ROT, region='wood'); m.lathe([(.12, .25), (.215, .15), (.25, 0), (.215, -.16), (.12, -.26)], 10, center=c, rib=.03, ribn=5, wob=.05, close=(False, False), hole=lambda u, v: Cc(u * TAU - 1) > .88 and v < .5, col=lambda p, uv: PAPER * (.5 if round(uv[1] * 4) % 2 else 1), glow=lambda p, uv: .75 if round(uv[1] * 4) % 2 else 1, region='paper'); m.lathe([(.12, -.24), (.13, -.27), (.06, -.31)], 8, center=c, col=ROT, region='wood'); m.tube([c + Vector((0, 0, -.30)), c + Vector((.03, 0, -.42)), c + Vector((.05, .02, -.58))], [.012, .035, .006], 4, col=PAPER * .7, region='fur', flut=lambda p, uv: uv[1])
    m.sheet(lambda u, v: c + Vector((-.10 + .14 * (u - .5), -.24 - .03 * v, .02 - .42 * v)), 1, 4, col=P['paper'], glow=.12, region='talisman', flut=lambda p, uv: uv[1]); return m
def wlantern():   # 漂流水燈：木筏上一盞方紙燈
    m = Mesh(403); [plk(m, (-.36, y, .05), (.36, y, .05), .17, .07) for y in (-.27, -.09, .09, .27)]; [plk(m, (x, -.36, .10), (x, .36, .10), .07, .05) for x in (-.25, .25)]
    m.lathe([(.25, .12), (.30, .20), (.31, .55), (.27, .64)], 4, start=TAU / 8, close=(False, False), col=lambda p, uv: P['paper'] * (1.0 - .15 * uv[1]), glow=lambda p, uv: 1 - .35 * uv[1], region='paper', sharp=30)
    for k in range(4): a = (k + .5) / 4 * TAU; m.tube([(Cc(a) * .265, S(a) * .265, .10), (Cc(a) * .325, S(a) * .325, .56), (Cc(a) * .29, S(a) * .29, .70)], .018, 3, col=ROT, region='wood')
    m.lathe([(.29, .62), (.31, .66), (.27, .68)], 4, start=TAU / 8, close=(False, False), col=ROT * 1.3, region='wood', sharp=20); return m
def mpost():   # 繫船樁兩根
    m = Mesh(402)
    for x, y, h, r, tx in ((0, 0, .95, .15, .08), (.95, .3, .62, .13, -.12)): m.tube([(x, y, -.4), (x + tx * .4, y, h * .5), (x + tx, y + .04, h)], [r * 1.1, r, r * .92], 8, twist=.4, col=wet(DRIFT, .4), region='bark', sharp=45); m.lathe([(r * 1.02, h * .55), (r * 1.3, h * .60), (r * 1.3, h * .72), (r * 1.02, h * .78)], 8, center=(x + tx * .6, y + .02, 0), col=PAPER * .5, region='rope', close=(False, False))
    m.tube([(.05, 0, .62), (.35, .2, .22), (.7, .25, .26), (.92, .3, .44)], .035, 4, col=PAPER * .5, region='rope'); return m
def boat(cover=False):   # 半沉的木船
    m = Mesh(405 + cover); L, Bm = (4.6, .82) if not cover else (5.6, 1.05); T = rot(9, -7, 0) if not cover else rot(-5, 6, 0); O = Vector((0, 0, .02))
    def hull(u, v, off=0):   # u 沿船長 v 沿橫剖面
        x = (u - .5) * L; e = abs(u - .5) * 2; w = (Bm - off) * (1 - e ** 3.2) ** .6 + .05; a = (v - .5) * 2; y = w * (1 if a > 0 else -1) * abs(a) ** .62; z = .62 * abs(a) ** 1.6 + .55 * e ** 3 * (.4 + .6 * abs(a)) - .30 + off * .6; return O + T @ Vector((x, y, z))
    gone = lambda u, v: (.62 < u < .74 and v < .32) or (u > .9 and v > .75); nu, nv = 14, 8
    for off, c in ((0, HULL), (.07, HULL * .75)):
        vs = [hull(i / nu, j / nv, off) for j in range(nv + 1) for i in range(nu + 1)]; n = nu + 1; fs = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(nv) for i in range(nu) if not gone((i + .5) / nu, (j + .5) / nv)]; m.add(vs, fs, [(j / nv, i / nu) for j in range(nv + 1) for i in range(nu + 1)], col=wet(c * 1.1, .12), region='wood', sharp=40, rep=(2, 2))
    for s in (0, 1): m.tube([hull(i / 12, s, .02) + Vector((0, 0, .02)) for i in range(13) if not gone(i / 12, s)], .05, 5, col=wet(DRIFT * 1.2, .1), region='wood')
    for u in (.22, .38, .54, .68, .82): m.tube([hull(u, v, .08) for v in (.04, .2, .35, .5, .65, .8, .96)], .035, 4, col=wet(DRIFT, .1), region='wood')
    for u in (.30, .60): plk(m, hull(u, .06, .05), hull(u, .94, .05), .28, .05)
    if cover:
        def arch(u, v): a = v * math.pi; return O + T @ Vector((-1.3 + 2.3 * u, -Cc(a) * (Bm * .92), .30 + S(a) * 1.05 + .04 * S(u * 9)))
        m.sheet(arch, 8, 9, col=lambda p, uv: mix(DEAD, ROT, .35 + .3 * noise.noise(p * 2)), region='wood', rep=(2, 2), sharp=60); [m.tube([arch(u, v / 8) + Vector((0, 0, .015)) for v in range(9)], .03, 4, col=DRIFT, region='wood') for u in (0, .33, .66, 1)]
    else: m.tube([O + T @ Vector((-1.2, -.5, .5)), O + T @ Vector((.6, .9, .7)), O + T @ Vector((2.2, 1.9, .3))], .04, 5, col=DRIFT, region='wood'); plk(m, O + T @ Vector((2.0, 1.75, .36)), O + T @ Vector((2.7, 2.25, .10)), .26, .04)
    return m
def lotus(k=0):   # 殘荷
    m = Mesh(410 + k); R = m.rng
    for q in range(6 - k):
        a = R.uniform(0, TAU); r = R.uniform(.1, .75); b = Vector((Cc(a) * r, S(a) * r, -.1)); h = R.uniform(.7, 1.45); d = Vector((R.uniform(-.35, .35), R.uniform(-.35, .35), 0)); bend = q % 3 == 2; top = b + d * h + Vector((0, 0, h)); pts = [b, b.lerp(top, .5) + d * .15, top] if not bend else [b, b + Vector((0, 0, h * .62)) + d * .1, b + Vector((0, 0, h * .60)) + d * 1.1, b + Vector((0, 0, .08)) + d * 1.5]
        m.tube(pts, .016, 4, col=DEAD * .8, region='bark', flut=lambda p, uv: uv[1] * .5); e = Vector(pts[-1])
        if q % 3 == 0: m.lathe([(.02, -.02), (.09, .05), (.12, .12), (.11, .14), (.02, .12)], 7, center=e, col=DEAD * 1.1, region='bark', sharp=40)
        elif q % 3 == 1:   # 皺縮下垂的枯葉
            n = 12; rr = R.uniform(.34, .52); f = lambda i, j: e + Vector((Cc(i / n * TAU) * rr * j / 3, S(i / n * TAU) * rr * j / 3, .06 * (j / 3) - (.34 + .16 * S(i * 1.7 + q)) * (j / 3) ** 2.2 + .05 * S(i * 3.1) * j / 3)); vs = [e] + [f(i, j) for j in (1, 2, 3) for i in range(n)]; fs = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + (j - 1) * n + i, 1 + j * n + i, 1 + j * n + (i + 1) % n, 1 + (j - 1) * n + (i + 1) % n) for j in (1, 2) for i in range(n) if not (j == 2 and i in (3, 8))]; m.add(vs, fs, [(.5, 0)] + [(i / n, j / 3) for j in (1, 2, 3) for i in range(n)], col=lambda p, uv: mix(DEAD * 1.0, ALG * .8, .5 * (1 - uv[1])) * (.8 + .5 * uv[1]), region='fur', flut=lambda p, uv: .3 + .4 * uv[1], sharp=60)
    return m
def pads():   # 浮葉
    m = Mesh(415); R = m.rng
    for q in range(7):
        a = q * 2.4; r = .28 + .34 * math.sqrt(q); c = Vector((Cc(a) * r, S(a) * r, .035 + .006 * q)); rr = R.uniform(.22, .42); n = 16; g = R.uniform(0, TAU); vs = [c] + [c + Vector((Cc(g + .25 + i / n * 5.8) * rr, S(g + .25 + i / n * 5.8) * rr, .03 + .05 * max(0, S(i * 1.3 + q)))) for i in range(n + 1)]; m.add(vs, [(0, i + 1, i + 2) for i in range(n)], [(.5, 0)] + [(i / n, 1) for i in range(n + 1)], col=lambda p, uv, q=q: mix(MOSS * .95, DEAD * .5, .15 + .45 * (q % 3 == 0) * uv[1]) * (.55 + .45 * uv[1]), region='bark', sharp=60)   # 葉脈放射狀；羽毛紋會變成一圈圈的假漣漪
    return m
def reed():
    m = Mesh(418); R = m.rng
    for k in range(13):
        a = R.uniform(0, TAU); r = .35 * R.random(); L = R.uniform(.9, 1.9); w = R.uniform(.02, .035); b = Vector((Cc(a) * r, S(a) * r, -.05)); d = Vector((Cc(a) * .28, S(a) * .28, 1)); s = Vector((-S(a), Cc(a), 0)) * w; c = mix(DEAD, NEEDLE, R.random() * .8); md = b + d * L * .6; tp = b + d * L + Vector((Cc(a) * .25 * L, S(a) * .25 * L, -.10 * L)); m.add([b - s, b + s, md + s * .8, md - s * .8, tp], [(0, 1, 2, 3), (3, 2, 4)], [(0, 0), (1, 0), (1, .5), (0, .5), (.5, 1)], col=lambda p, uv, c=c: np.asarray(c) * (.45 + .9 * uv[1]), flut=lambda p, uv: uv[1], region='fur')
        if k % 3 == 0: e = b + d * L * .95; m.tube([e, e + Vector((Cc(a) * .05, S(a) * .05, .14)), e + Vector((Cc(a) * .12, S(a) * .12, .27))], [.012, .04, .006], 4, col=mix(DEAD, P['gold'], .2), region='fur', flut=.9)
    return m
def pavilion():   # 水上渡亭
    m = Mesh(420)
    for x in (-2.6, 0, 2.6):
        for y in (-1.8, 1.8): m.tube([(x * 1.03, y * 1.03, -.5), (x, y, 1.0)], .16, 6, col=wet(DRIFT, .5), region='bark'); H = 3.4 if (x, y) != (2.6, -1.8) else 2.2; beam(m, (x, y, 1.0), (x, y, H), .14, DRIFT, 7, 'bark')
    for k in range(9): plk(m, (-3.2 + k * .78, -2.2 - .1 * S(k * 3), 1.02 + .02 * S(k)), (-3.2 + k * .78 + .04 * S(k * 2), 2.2 + .15 * S(k), 1.02), .70, .10) if k != 6 else None
    for y in (-1.8, 1.8): beam(m, (-3.1, y, 3.35), (3.1, y, 3.35 - (.5 if y < 0 else 0)), .11, DRIFT)
    m.sheet(lambda u, v: Vector((-2.4 + 2.2 * u, 1.75, 1.1 + 2.1 * v)), 3, 2, col=P['cyan'] * .4, glow=.38, region='paper'); roof(m, 8.0, 5.8, 1.7, (0, 0, 3.4), rot(3, 3, 0), 12, 8, .8, .12, cut=lambda u, v: u > .78 and v < .42); m.lathe([(.12, 5.1), (.22, 5.2), (.10, 5.35), (.15, 5.5), (.01, 5.8)], 8, col=BRONZE, region='metal')
    for x in (-3.4, 3.2): c = Vector((x, -2.5, 2.7)); m.tube([c + Vector((0, 0, .5)), c + Vector((0, 0, .22))], .012, 3, col=ROT, region='rope'); m.lathe([(.10, .22), (.22, .10), (.22, -.10), (.10, -.24)], 8, center=c, close=(False, False), col=PAPER, glow=.9, region='paper')
    for k in range(5): plk(m, (-.7 + .02 * k, -2.3 - k * .42, .92 - k * .20), (.7, -2.3 - k * .42, .92 - k * .20), .34, .07)
    m.ao_dist = 1.6; return m
def wreck():   # 沉船：船首、斜桅、破帆
    m = Mesh(425); O = Vector((0, 0, -.6)); T = rot(14, -16, 0)
    def hull(u, v): e = u; w = 2.1 * (1 - e ** 2.4) ** .7 + .06; a = (v - .5) * 2; return O + T @ Vector((-3.2 + 7.5 * u, w * (1 if a > 0 else -1) * abs(a) ** .6, 1.9 * abs(a) ** 1.5 + 1.5 * e ** 2.6 * (.3 + .7 * abs(a)) - .4))
    nu, nv = 13, 9; n = nu + 1; gone = lambda u, v: noise.noise(Vector((u * 6, v * 5, 3))) > .22 and u < .75
    for q in (0, 1): m.add([hull(i / nu, j / nv) * (1 - .03 * q) for j in range(nv + 1) for i in range(nu + 1)], [((j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i))[::1 if not q else -1] for j in range(nv) for i in range(nu) if not gone((i + .5) / nu, (j + .5) / nv)], [(j / nv, i / nu) for j in range(nv + 1) for i in range(nu + 1)], col=wet(HULL * (1.1 - .3 * q), .5), region='wood', sharp=40, rep=(3, 2))
    for k in range(7): m.tube([hull(.08 + k * .13, v) for v in (.0, .15, .3, .5, .7, .85, 1.0)], .07, 5, col=wet(DRIFT, .4), region='wood')
    for s in (0, 1): m.tube([hull(i / 10, s) for i in range(11)], .09, 5, col=wet(DRIFT * 1.2, .4), region='wood')
    a, b = Vector((-.4, 0, 0)), Vector((-2.3, 1.2, 7.0)); m.tube([a, a.lerp(b, .5), b], [.20, .16, .08], 7, col=wet(DRIFT, .6), region='bark'); bz = lambda t: a.lerp(b, t); m.tube([bz(.82) + Vector((-1.7, -.6, .35)), bz(.82), bz(.82) + Vector((1.8, .6, -.25))], .07, 5, col=DRIFT, region='wood'); m.tube([bz(.42) + Vector((-1.5, -.6, -.1)), bz(.42), bz(.42) + Vector((1.5, .55, -.35))], .06, 5, col=DRIFT, region='wood')
    def sail(u, v): A = bz(.82) + Vector((1.7, .6, .05)) * (u * 2 - 1); B_ = bz(.42) + Vector((1.45, .55, -.2)) * (u * 2 - 1); p = A.lerp(B_, v); return p + Vector((.25, -.55, 0)) * S(u * math.pi) * S(v * 2.4)
    nn, mm = 8, 7; m.add([sail(i / nn, j / mm) for j in range(mm + 1) for i in range(nn + 1)], [(j * (nn + 1) + i, j * (nn + 1) + i + 1, (j + 1) * (nn + 1) + i + 1, (j + 1) * (nn + 1) + i) for j in range(mm) for i in range(nn) if noise.noise(Vector((i * .8, j * .9, 1))) < .20 and not (j == mm - 1 and i % 2)], [(i / nn, j / mm) for j in range(mm + 1) for i in range(nn + 1)], col=lambda p, uv: mix(PAPER, P['fog'], .55) * (.6 + .4 * uv[0]), region='cloth', flut=lambda p, uv: uv[1] * .6, sharp=60)
    m.ao_dist = 1.4; return m
def wgate():   # 渡口牌坊
    m = Mesh(430)
    for s in (-1, 1): m.tube([(s * 5.7, 0, -.5), (s * 5.55, 0, 2.4), (s * 5.35 + (.2 if s > 0 else 0), 0, 5.0)], [.34, .29, .24], 9, twist=.5, col=wet(mix(TIMBER, DRIFT, .4) * 1.2, .7), region='bark', rep=(1, 3)); beam(m, (s * 6.6, .4, -.3), (s * 5.6, .05, 2.4), .13, DRIFT); [m.lathe([(.30, z - .06), (.36, z), (.30, z + .06)], 9, center=(s * 5.5, 0, 0), col=PAPER * .5, region='rope', close=(False, False)) for z in (2.7, 2.84)]
    m.tube([(-7.0, 0, 5.0), (-3.5, 0, 4.72), (0, 0, 4.60), (3.6, 0, 4.66), (6.8, 0, 4.80)], [.17, .24, .26, .24, .16], 7, flat=1.2, col=wet(mix(TIMBER, DRIFT, .3) * 1.25), region='wood', rep=(1, 4)); m.tube([(-5.5, 0, 3.72), (0, 0, 3.62), (5.4, 0, 3.58)], .16, 6, col=wet(TIMBER * 1.2), region='wood', rep=(1, 3)); roof(m, 13.6, 1.5, .42, (0, 0, 4.98), rot(0, -1.0, 0), 14, 6, .5, .08, cut=lambda u, v: .56 < u < .68 and v > .4)
    m.slab((1.9, .14, 1.0), (0, -.14, 4.12), rot(-8, 3, 0), bevel=.3, col=TIMBER * 1.3, region='wood'); m.slab((1.55, .08, .70), (0, -.22, 4.12), rot(-8, 3, 0), lo=True, bevel=.2, col=P['ink'] * 2.6, region='crack')
    rope(m, [(-5.2, -.30, 3.7), (-3.4, -.42, 3.05), (-1.6, -.48, 2.72), (0, -.50, 2.62), (1.7, -.46, 2.72), (3.4, -.40, 3.0), (5.1, -.30, 3.6)], .20, (.17, .5, .83), (.09, .26, .38, .62, .74, .91))
    m.ao_dist = 1.2; return m
# ---- 斷橋雲海 ----
def white(c=WHITE, k=.25): return lambda p, uv: mix(np.asarray(c) * (.86 + .28 * noise.noise(p * 1.7)), mix(P['fog'], P['cyan'], .15) * .8, k * smooth(.0, .5, noise.noise(p * 1.1 + Vector((3, 1, 7)))))
def ws(m, size, c, r=(0, 0, 0), tp=(.95, .95), lo=False, reg='stone', **k): m.slab(size, c, rot(*r), bevel=.14, taper=tp, jitter=.012, lo=lo, col=white(), region=reg, sharp=30, **k)
def balu(b=False):   # 白石欄杆一段 2.6 m
    m = Mesh(440 + b); ws(m, (2.7, .46, .16), (0, 0, .08))
    for x, h in ((-1.25, 1.18), (1.25, 1.18 if not b else .55)):
        ws(m, (.26, .26, h), (x, 0, h / 2 + .1), tp=(.94, .94))
        if h > 1: m.lathe([(.10, h + .08), (.17, h + .14), (.12, h + .20), (.18, h + .30), (.17, h + .42), (.09, h + .52), (.01, h + .60)], 8, center=(x, 0, 0), col=white(), region='stone', sharp=40)
    if not b:
        m.tube([(-1.2, 0, 1.02), (0, 0, 1.0), (1.2, 0, 1.02)], .085, 6, flat=1.2, col=white(), region='stone'); ws(m, (2.3, .13, .44), (0, 0, .44))
        for x in (-.62, 0, .62): m.cloud((x, -.075, .44), .15, 1.1 * (1 if x else -1), .035, lambda q: Vector((q.x, 0, q.y)), seg=7, sides=3, col=white(WHITE * 1.1), region='stone', cap=False); m.lathe([(.05, .66), (.10, .74), (.06, .84), (.09, .92)], 6, center=(x, 0, 0), col=white(), region='stone')
    else:
        m.tube([(-1.2, 0, 1.02), (-.55, 0, .98), (-.35, .02, .92)], [.085, .085, .05], 6, flat=1.2, col=white(), region='stone'); ws(m, (1.1, .13, .40), (-.62, 0, .42)); ws(m, (.8, .16, .30), (.45, .5, .10), (78, 10, 24), lo=True); ws(m, (.3, .28, .24), (.95, -.45, .12), (20, 30, 50), lo=True); ws(m, (.22, .2, .18), (.4, -.4, .08), (0, 10, 20), lo=True)
    return m
def pillar(b=False):   # 雲柱（華表式）
    m = Mesh(445 + b); H = 5.6 if not b else 2.5; ws(m, (1.7, 1.7, .4), (0, 0, .2), (0, 0, 6)); m.lathe([(.78, .4), (.80, .52), (.62, .62), (.66, .74), (.50, .84)], 10, col=white(), region='stone', sharp=35)
    m.lathe([(.46, .8), (.44, H * .5), (.41, H)], 12, wob=.03, col=white(), region='stone', sharp=45, close=(False, True), rep=(1, 2)); n = 26 if not b else 12; m.tube([(Cc(k * .62) * (.47 - .002 * k), S(k * .62) * (.47 - .002 * k), .95 + k * (.165)) for k in range(n)], lambda t: .11 * (1 - .6 * t) + .02, 5, col=white(WHITE * 1.12, .1), region='tile', cap=True)   # 盤繞的浮雕
    if not b:
        m.sheet(lambda u, v: Vector((-1.5 + 3 * u, -.05 * S(u * 9), H - .75 + .42 * v + .30 * abs(u - .5) * 2 * abs(u - .5) * 2)), 10, 2, thick=.16, col=white(), region='stone'); [m.cloud((s * 1.42, 0, H - .30), .24, 1.2 * s, .06, lambda q: Vector((q.x, 0, q.y)), seg=9, sides=4, col=white(), region='stone') for s in (-1, 1)]
        m.lathe([(.42, H), (.66, H + .10), (.68, H + .22), (.42, H + .30), (.34, H + .36)], 12, col=white(), region='stone', sharp=35); m.blob(.34, (0, 0, H + .62), 1, (.95, 1.15, 1.0), amp=.45, freq=2.2, col=white(), region='stone'); m.blob(.20, (.02, -.30, H + .92), 1, (1, 1.2, .9), amp=.4, col=white(), region='stone')
    else:
        for k in range(6): a = k * 1.05; ws(m, (.3, .26, .36), (Cc(a) * .28, S(a) * .28, H + .02 + .12 * S(k * 2)), (10 * S(k), 12, k * 50), lo=True)
        m.tube([(1.2, -.3, .40), (2.4, -.9, .38), (3.4, -1.4, .36)], .41, 10, twist=.3, col=white(), region='stone'); [ws(m, (.4, .3, .25), (1.0 + k * .6, .5 - .5 * k, .12), (20, k * 30, k * 60), lo=True) for k in range(4)]
    m.ao_dist = 1.0; return m
def crag(m, r, h, at=(0, 0, 0), seed=0, pave=False):   # 浮島：參差的崖緣、層層剝落的倒錐岩、頂面起伏長草；pave 時頂面是碎裂的鋪石
    O = Vector(at); n = 26 if r > 5 else 20; sd = Vector((seed * 3.1 + r, 1.7, 4.2)); edge = lambda a: r * (1 + .16 * noise.noise(Vector((Cc(a) * 1.6, S(a) * 1.6, 0)) + sd) + .09 * noise.noise(Vector((Cc(a) * 4, S(a) * 4, 3)) + sd))
    rings = [(.0, .0), (.30, .0), (.58, .0), (.82, .0), (.95, -.02), (1.0, -.06), (.93, -.13), (.96, -.20), (.80, -.32), (.78, -.40), (.56, -.56), (.50, -.66), (.27, -.84), (.03, -1.)]; vs = []; uv = []
    for j, (k, z) in enumerate(rings):
        for i in range(n + 1):
            a = (i % n) / n * TAU; q = k * edge(a) * (1 + (.18 * noise.noise(Vector((Cc(a) * 2.6, S(a) * 2.6, z * 5)) + sd) if j > 5 else 0)); p = Vector((Cc(a) * q, S(a) * q, z * h)); p.z += (.05 * r * noise.noise(p * (.9 if r > 5 else 1.4) + sd) * (k > .1) + .02) if j < 5 else .05 * h * noise.noise(p * .8 + sd); vs.append(O + p); uv.append((i / n, j / (len(rings) - 1)))
    c = n + 1; fs = [(j * c + i, j * c + i + 1, (j + 1) * c + i + 1, (j + 1) * c + i) if j else (i, c + i, c + i + 1) for j in range(len(rings) - 1) for i in range(n)]; fs = [tuple(reversed(f)) if len(f) == 4 else f for f in fs]
    def col(p, q):
        t = q[1] * (len(rings) - 1); g = .72 + .5 * noise.noise(p * 1.9 + sd)
        if t < 4.5: base = mix(STONE * .62, MOSS * .85, smooth(-.25, .35, noise.noise(p * 1.1 + sd) + .3 * (t > 2.5))); return base * g
        return mix(mix(STONE * .85, WHITE * .5, .35), P['night'] * 1.3, .15 + .75 * smooth(.35, 1., q[1])) * g * (.75 + .5 * abs(Cc(p.z * 5.5 / max(1, h * .3))))
    m.add(vs, fs, uv, col=col, region='stone', sharp=28, rep=(4, 6))
def palace():   # 浮空殿宇殘骸
    m = Mesh(450); crag(m, 8.4, 6); W2 = WHITE * .9
    ws(m, (12.5, 8.6, .9), (0, .6, .4)); ws(m, (11.2, 7.4, .7), (0, .8, 1.1)); [ws(m, (3.6, .5, .28), (0, -3.6 - .45 * k, 1.25 - .30 * k)) for k in range(4)]
    for k in range(6):
        for y in (-1.9, 3.3): x = -4.6 + k * 1.84; H = 3.6 if not (k > 3 and y < 0) else 1.6 + .5 * (k == 4); m.lathe([(.30, 1.4), (.32, 1.55), (.22, 1.65), (.20, 1.4 + H)], 8, center=(x, y, 0), col=mix(P['blood'] * .35, P['ink'], .3) * 1.1 + .02, region='wood', close=(False, True))
    m.slab((9.4, 4.2, 3.0), (-.2, 1.2, 2.9), rot(0, 0, 0), lo=True, bevel=.04, col=mix(P['ink'], P['slate'], .5) * 1.3, region='wood')
    for x in (-3.7, -1.85, 0, 1.85): m.slab((1.2, .08, 1.9), (x, -.95, 2.7), rot(0, 0, 0), lo=True, col=P['frost'] * .7, glow=.62, region='paper')
    R2 = mix(P['slate'], P['ink'], .30) * .95; roof(m, 13.4, 8.6, 2.3, (-.2, .8, 5.0), rot(0, 2, 0), 14, 9, 1.5, .2, col=R2, cut=lambda u, v: u > .72 + .06 * S(v * 12) and v < .55); m.slab((7.8, 3.4, 1.1), (-.8, 1.0, 7.2), rot(0, 2, 0), lo=True, col=mix(P['ink'], P['slate'], .6) * 1.2, region='wood'); roof(m, 9.4, 5.6, 1.9, (-.8, 1.0, 7.7), rot(0, 2, 0), 12, 8, 1.2, .18, col=R2); [m.slab((.7, .07, .6), (-3.6 + k * 1.4, -.74, 7.2), rot(0, 2, 0), lo=True, col=P['frost'] * .6, glow=.55, region='paper') for k in range(5)]
    for k in range(9): a = k * 2.4; ws(m, (.8 + .4 * S(k), .6, .5), (Cc(a) * 7.0, S(a) * 6.0 - 1, .2), (20 * S(k * 2), 15, k * 40), lo=True)
    m.ao_dist = 2.4; return m
def isle():   # 小浮島：斷拱、枯松
    m = Mesh(455); crag(m, 2.8, 3.4); R = m.rng
    m.tube([(-1.6, .4, 0), (-1.6, .4, 1.6), (-1.0, .4, 2.6), (0, .4, 3.0), (.8, .4, 2.75), (1.15, .4, 2.35)], [.34, .32, .30, .30, .28, .20], 7, col=white(), region='stone', sharp=35); ws(m, (.9, .9, .3), (-1.6, .4, .15)); pts = [Vector((1.0, -.5, 0)), Vector((1.3, -.7, .8)), Vector((1.1, -1.1, 1.5)), Vector((1.7, -1.3, 2.1)), Vector((2.2, -1.2, 2.3))]; m.tube(pts, lambda t: .16 * (1 - t) + .03, 6, col=BARK, region='bark')
    for q, e in enumerate((pts[2], pts[3], pts[4])): [leaf(m, e, (Cc(k / 7 * TAU), S(k / 7 * TAU), .15), (0, 0, 1), .85, .36, 'root', NEEDLE * 1.1, 0, 'fur', flut=.3, curve=-.1) for k in range(7)]
    for k in range(6): a = k * 1.1; ws(m, (.5, .4, .3), (Cc(a) * 1.7, S(a) * 1.6, .15), (15, 10, k * 47), lo=True)
    m.ao_dist = 1.2; return m
def wslab(seed=0):   # 碎落的白石
    m = Mesh(460 + seed); R = m.rng
    for k in range(7): a = R.uniform(0, TAU); r = 1.0 * math.sqrt(R.random()); s = R.uniform(.25, .75) * (1.1 - .4 * r); ws(m, (s * 1.5, s, s * .5), (Cc(a) * r, S(a) * r, s * .2), (R.uniform(-22, 22), R.uniform(-22, 22), R.uniform(0, 180)), lo=k > 3)
    if seed: m.lathe([(.32, -.6), (.34, .0), (.31, .6)], 10, center=(0, 0, 0), wob=.05, fn=lambda p, u, v: rot(90, 0, 40) @ Vector(p) + Vector((.3, .2, .34)), col=white(), region='stone')
    return m
def stairs():   # 橋頭石階與門闕（近端與遠端）
    m = Mesh(465); [ws(m, (24 - k * .4, 1.1, .32), (0, 2.2 + k * .95, .16 + k * .30)) for k in range(4)]
    for s in (-1, 1):
        ws(m, (3.4, 3.0, 1.3), (s * 8.6, 4.4, .9)); ws(m, (2.7, 2.4, 5.0 if s < 0 else 2.6), (s * 8.6, 4.4, 3.6 if s < 0 else 2.6), tp=(.90, .90)); [m.cloud((s * 8.6 + q * .7, 3.10, 3.0), .42, 1.3 * q, .09, lambda p: Vector((p.x, 0, p.y)), seg=10, sides=4, col=white(), region='stone') for q in (-1, 1)] if s < 0 else [ws(m, (.8, .7, .6), (s * 8.6 + S(k * 2) * 1.2, 4.2 + Cc(k * 3), 4.0 - .1 * k), (25 * S(k), 20, k * 50), lo=True) for k in range(4)]
    R2 = mix(P['slate'], P['ink'], .30) * .95; roof(m, 5.0, 4.4, 1.1, (-8.6, 4.4, 6.2), rot(0, 0, 0), 10, 7, .8, .14, col=R2); ws(m, (3.1, 2.8, .4), (-8.6, 4.4, 6.0)); m.ao_dist = 1.8; return m
def from_sculpt(m, s, tris, scale, T, at, col, region='stone', glow=None, uvk=.55):
    """雕塑高模→減面→頂點色（遮蔽烘進顏色），直接併進場景物件"""
    import sculpt as SC
    V, F, _ = SC.lowpoly(s, tris); N = SC.vnormals(V, F); r = np.random.default_rng(5); ao = np.zeros(len(V)); D = r.normal(size=(20, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True)
    for d in D:
        q = N * .9 + d; q /= np.linalg.norm(q, axis=1, keepdims=True) + 1e-6
        for h in (.03, .08, .18): ao += np.clip(s.field((V + q * h).astype(np.float32)) / h, 0, 1) / 60
    cav = np.clip(s.field((V + N * .035).astype(np.float32)) / .035, 0, 1); O = Vector(at); vs = [O + T @ (Vector(map(float, v)) * scale) for v in V]; ax = np.abs(N).argmax(1); uv = [(float(v[(1, 0, 0)[k]]) * uvk * scale, float(v[(2, 2, 1)[k]]) * uvk * scale) for v, k in zip(V, ax)]; it = iter(range(len(V))); ig = iter(range(len(V)))
    def cf(p, u): i = next(it); return np.asarray(col(V[i], N[i], ao[i], cav[i]))
    m.add(vs, [tuple(map(int, f)) for f in F], uv, col=cf, glow=(lambda p, u: glow(V[next(ig)])) if glow else 0, region=region, sharp=80, rep=(1, 1)); return V
def dragon():   # 斷落的石雕龍首：橋頭的螭首，枕在崩口邊，頸後是斷面；軍團靠近時眼睛與額珠亮起
    import sculpt as SC
    s = SC.Sculpt(77, .017); s.mats = dict(stone=None); K = dict(mat='stone'); R3 = SC.rot
    s.curve([(0, .16, .42), (.02, .55, .50), (.06, .95, .42), (.06, 1.32, .26), (.02, 1.60, .22)], [.27, .30, .32, .31, .29], k=.08, disp=lambda P, t: .020 * np.abs(np.sin(t * 34 + 3 * np.abs(np.arctan2(P[:, 0], P[:, 2] - .4)))) if t is not None else 0, **K)   # 頸、鱗
    for y, z in ((.30, .76), (.52, .86), (.75, .84), (.98, .76), (1.20, .64)): s.curve([(0, y - .08, z - .10), (0, y + .02, z + .04), (0, y + .17, z + .06)], [.075, .050, .010], flat=.55, up=(1, 0, 0), k=.03, **K)   # 背鰭
    s.ell((0, .02, .48), (.31, .34, .27), k=.05, **K); s.ell((0, -.34, .45), (.215, .36, .150), k=.08, **K); s.ell((0, -.64, .50), (.185, .115, .110), k=.05, **K); s.ell((.105, -.66, .53), (.085, .090, .075), k=.03, sym=True, **K); s.ell((.085, -.745, .545), (.034, .034, .028), op='s', k=.012, sym=True, **K)
    s.curve([(0, -.70, .60), (0, -.50, .62), (0, -.30, .66), (0, -.10, .74)], [.035, .050, .055, .05], k=.03, **K)   # 鼻樑
    for y in (-.56, -.47, -.38): s.curve([(.02, y, .60), (.12, y + .02, .585), (.18, y + .05, .53)], [.022, .026, .010], k=.012, sym=True, **K)
    s.ell((0, -.46, .315), (.185, .34, .055), op='s', k=.03, **K); s.ell((0, -.34, .175), (.175, .36, .075), k=.05, **K); s.ell((0, -.62, .190), (.115, .085, .070), k=.04, **K)   # 張口、下顎
    s.curve([(.17, -.70, .40), (.225, -.50, .375), (.235, -.28, .36), (.27, -.08, .33)], [.028, .036, .040, .02], k=.02, sym=True, **K); s.curve([(.10, -.68, .235), (.17, -.48, .235), (.20, -.22, .25)], [.022, .030, .02], k=.02, sym=True, **K)
    for x, y, L, w in ((.150, -.665, .155, .036), (.075, -.715, .080, .022), (.195, -.48, .075, .024), (.200, -.36, .070, .024)): s.curve([(x, y, .385), (x * 1.03, y - .012, .385 - L * .6), (x * .98, y, .385 - L)], [w, w * .7, .004], k=.008, sym=True, **K)
    for x, y, L, w in ((.115, -.655, .125, .030), (.165, -.42, .07, .022)): s.curve([(x, y, .235), (x * 1.02, y - .01, .235 + L * .6), (x, y, .235 + L)], [w, w * .7, .004], k=.008, sym=True, **K)
    s.curve([(.040, -.235, .640), (.140, -.285, .735), (.265, -.180, .780), (.370, .00, .800), (.440, .14, .900)], [.045, .078, .070, .045, .010], k=.025, sym=True, **K); s.ell((.180, -.235, .615), (.085, .075, .070), op='s', k=.015, sym=True, **K); s.ell((.172, -.205, .612), (.072, .066, .062), k=.006, sym=True, **K)   # 眉、眼
    s.curve([(.135, .10, .72), (.200, .36, .93), (.255, .68, 1.02), (.250, .98, 1.10), (.200, 1.20, 1.26)], [.078, .070, .055, .038, .008], k=.03, sym=True, disp=lambda P, t: .010 * np.sin(t * 60) * (t < .7) if t is not None else 0, **K); s.curve([(.225, .48, .97), (.380, .60, 1.08), (.450, .78, 1.20)], [.050, .036, .006], k=.02, sym=True, **K)   # 角
    s.ell((.375, .10, .62), (.060, .155, .085), R=R3(0, 25, -28), k=.03, sym=True, **K); s.ell((.390, .07, .63), (.028, .110, .050), R=R3(0, 25, -28), op='s', k=.012, sym=True, **K)
    s.spiral((.205, -.575, .455), .085, 1.3, .026, R3(0, 80, 0), 1.2, k=.012, sym=True, **K); s.spiral((.305, .02, .40), .125, 1.4, .034, R3(0, 82, -12), 2.2, k=.015, sym=True, **K)
    for j, (z0, n, L) in enumerate(((.52, 5, .50), (.30, 5, .46))):   # 鬃：往後外捲的火焰形
        for k in range(n):
            a = (k + .5 * (j % 2)) / n; y0 = .06 + .36 * a; o = .30 + .05 * S(a * 3.1); u = (.16 - .12 * a) * (1 if j == 0 else -.6)
            s.curve([(o - .05, y0, z0 + .10 * (1 - a) + u * .2), (o + .14, y0 + .10, z0 + .10 + u), (o + .25, y0 + .10 + L * .55, z0 + .06 + u * 1.5), (o + .20, y0 + .10 + L, z0 + .18 + u * 2)], [.058, .068, .046, .005], flat=.6, k=.018, sym=True, **K)
    for k in range(4): s.curve([(.05 + .045 * k, -.60 + .10 * k, .12), (.07 + .06 * k, -.62 + .12 * k, .02), (.10 + .07 * k, -.50 + .14 * k, -.05)], [.034, .030, .005], k=.015, sym=True, **K)   # 鬚髯
    s.ell((0, -.12, .800), (.062, .062, .062), k=.004, **K); m = Mesh(470); T = rot(9, -13, 0); SCL = 2.9; at = (0, 0, -.02)
    eye = np.array([.172, -.212, .612]); prl = np.array([0, -.12, .800])
    def gl(v): d = np.linalg.norm([abs(v[0]) - eye[0], v[1] - eye[1], v[2] - eye[2]]); return max(.95 * float(smooth(.066, .050, d)) * (v[1] < -.20), .95 * float(smooth(.075, .060, np.linalg.norm(v - prl))))
    def cf(v, n, ao, cav): w = WHITE * .92 * (.20 + .86 * ao ** 1.3) * (.45 + .55 * cav) * (.88 + .24 * noise.noise(Vector(map(float, v)) * 4)); w = mix(w, MOSS * .9, .55 * smooth(.55, .15, ao) + .35 * smooth(.1, .5, noise.noise(Vector(map(float, v)) * 2.3)) * max(0, n[2])); g = gl(v); return mix(w, mix(P['frost'], P['moon'], .8), g)
    from_sculpt(m, s, 3000, SCL, T, at, cf, glow=gl)
    for k in range(7): a = k * .9; ws(m, (.6 + .3 * S(k * 2), .5, .45), (.2 + Cc(a) * 1.1, 4.6 + S(a) * .7, .2 + .25 * (k % 2)), (20 * S(k * 3), 15, k * 50), lo=k > 3)
    m.ao_dist = .5; return m
def banner(k=0):   # 破幡：石柱上斜挑一根竿，長幡被風扯開，下緣撕爛
    m = Mesh(480 + k); H = 4.3; m.tube([(0, 0, 0), (.02, 0, H * .5), (.06, .02, H)], [.075, .06, .05], 6, col=ROT * 1.1, region='wood'); m.tube([(-.35, 0, H - .30), (.5, 0, H - .16), (1.15, 0, H - .22)], .040, 5, col=ROT * 1.1, region='wood'); m.blob(.12, (.06, .02, H + .08), 1, col=BRONZE, region='metal'); IND = mix(P['slate'], P['ink'], .30) * np.array([1.15, 1.0, .82]); nu, nv = 5, 16; L = 4.0 - .5 * k
    f = lambda u, v: Vector((.06 + 1.0 * u + .9 * v ** 1.4 * L * .28 + .07 * S(v * 9 + u * 2), -.12 - 1.25 * v ** 1.1 - .10 * S(v * 7 + 1), H - .26 - v * L * (.80 - .24 * v) + .10 * S(u * 5 + v * 6)))
    vs = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; uv = [(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; c = nu + 1; rag = [.80, .98, .86, .94, .76]; fs = [(j * c + i, j * c + i + 1, (j + 1) * c + i + 1, (j + 1) * c + i) for j in range(nv) for i in range(nu) if (j + .5) / nv < rag[(i + 2 * k) % 5] and (i, j) not in ((1, 9), (1, 10))]
    def cc(p, q): e = abs(q[0] - .5) * 2; r = math.hypot((q[0] - .5) * 1.0, (q[1] - .22) * L * .9); w = max(smooth(.70, .80, e), smooth(.05, .02, abs(r - .30)), smooth(.17, .13, r), smooth(.03, .015, abs(q[1] - .46)), smooth(.03, .015, abs(q[1] - .52))); return mix(IND * (1.0 - .35 * q[1]), P['moon'] * .62, .9 * w)
    m.add(vs, fs, uv, col=cc, flut=lambda p, q: min(1, q[1] * .85), region='cloth', sharp=60); return m
ALL = dict(toro=toro, torob=lambda: toro(True), yukimi=yukimi, buddha=buddha, dbell=bell, cedar=cedar, fern=fern, rock=rock, rockb=lambda: rock(1), gate=gate, pine=pine, pineb=lambda: pine(5, False), wall=wall, hall=hall, rubble=rubble, rubbleb=lambda: rubble(1), grass=grass, stele=stele, burner=burner, plamp=plamp, wlantern=wlantern, mpost=mpost, boat=boat, boatc=lambda: boat(True), lotus=lotus, lotusb=lambda: lotus(2), pads=pads, reed=reed, pavilion=pavilion, wreck=wreck, wgate=wgate, balu=balu, balub=lambda: balu(True), pillar=pillar, pillarb=lambda: pillar(True), palace=palace, isle=isle, wslab=wslab, wslabb=lambda: wslab(1), stairs=stairs, dragon=dragon, banner=banner, bannerb=lambda: banner(1))
