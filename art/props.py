# 場景物件（靜態）。單位公尺，腳底 z=0。glow 由場景依「軍團是否靠近」調整。
import math, random
from mathutils import Vector, Euler, Matrix, noise
import numpy as np
from lib import *
S, Cc = math.sin, math.cos
def rot(x, y, z): return Euler([math.radians(a) for a in (x, y, z)]).to_matrix()
STONE = mix(P['slate'], P['fog'], .55) * .95; STONEL = mix(P['fog'], P['moon'], .30) * .85; MOSS = mix(P['slate'], P['cyan'], .20) * .75; TIMBER = mix(P['ink'], P['blood'], .20) * 1.4; WOODG = mix(P['slate'], P['paper'], .16) * .75; TILE = mix(P['night'], P['slate'], .85) * 1.25; BARK = mix(P['ink'], P['slate'], .65) * 1.2; DEAD = mix(P['slate'], P['gold'], .16) * .8; NEEDLE = mix(P['slate'], P['cyan'], .12) * .75; WHITE = mix(P['fog'], P['moon'], .62) * .95; PAPER = P['paper'] * .75; BRONZE = mix(P['slate'], P['cyan'], .22) * .85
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
def toro(broken=False):
    m = Mesh(301 + broken); hx = lambda k: lambda p, u, v: Vector((p.x, p.y, p.z + k * (abs((u * 6) % 1 - .5) * 2) ** 3)); sq = 6
    m.lathe([(.46, 0), (.48, .08), (.40, .16), (.30, .20), (.20, .28)], 12, wob=.05, col=mossy(STONE), region='stone', sharp=30); m.lathe([(.165, .26), (.145, .55), (.175, .62), (.145, .70), (.16, 1.02)], 9, wob=.04, col=mossy(STONE, .4), region='stone', sharp=35)
    if broken:   # 倒塌：火袋與笠滾落在旁
        T = rot(74, 10, 35); O = Vector((.55, -.35, .28)); L = lambda p, u=0, v=0: O + T @ p; m.lathe([(.17, 1.02), (.10, 1.10)], 7, wob=.2, col=STONE * 1.2, region='stone')
    else: O = Vector((0, 0, 1.0)); T = rot(3, -2, 0); L = lambda p, u=0, v=0: O + T @ p
    m.lathe([(.16, 0), (.33, .06), (.34, .13), (.24, .17)], 12, fn=lambda p, u, v: L(Vector(p)), wob=.03, col=mossy(STONE), region='stone', sharp=30)
    for k in range(6): a = (k + .5) / 6 * TAU; q = Vector((Cc(a) * .22, S(a) * .22, .32)); m.tube([L(q + Vector((0, 0, -.17))), L(q + Vector((0, 0, .17)))], .048, 4, col=mossy(STONE), region='stone')
    if not broken: m.lathe([(.05, .16), (.13, .20), (.15, .30), (.10, .42), (.02, .52)], 7, fn=lambda p, u, v: L(Vector(p)), wob=.15, col=P['frost'], glow=1, region='flame', close=(False, False))
    m.lathe([(.26, .47), (.52, .50), (.55, .55), (.36, .68), (.18, .78), (.09, .84), (.12, .92), (.08, 1.02), (.01, 1.10)], 12, fn=lambda p, u, v: L(Vector((p.x, p.y, p.z + (.10 * (abs((u * 6) % 1 - .5) * 2) ** 3 if .08 < v < .30 else 0)))), wob=.04, col=mossy(STONE * 1.1, .9), region='stone', sharp=32)
    for k in range(3): a = k * 2.2 + 1; st(m, (.16, .12, .09), (Cc(a) * .55, S(a) * .5, .04), (0, 0, k * 40), lo=True)
    return m
def gate():   # 倒塌的牌樓：右柱斷、橫樑斜掛、殘瓦
    m = Mesh(310)
    for sx, H in ((-1, 5.2), (1, 3.1)):
        x = sx * 4.4; st(m, (1.15, 1.5, .5), (x, 0, .25), (0, 0, 3 * sx)); st(m, (.9, 1.2, .5), (x, 0, .72), (0, 0, -3)); beam(m, (x, 0, .9), (x + .10 * sx, .05, H), .30, bands=(.08, .85) if sx < 0 else (.12,))
        for sy in (-1, 1): m.tube([(x, sy * .62, .95), (x, sy * .55, 1.5), (x, sy * .30, 2.0)], [.17, .13, .06], 5, col=mossy(STONE), region='stone')
    for k in range(5): a = k / 5 * TAU; m.tube([(4.5 + Cc(a) * .2, S(a) * .2, 3.0), (4.52 + Cc(a) * .22, S(a) * .22, 3.3 + .25 * S(k * 3))], [.10, .01], 4, col=TIMBER * 1.4, region='wood')
    beam(m, (-5.6, 0, 4.62), (-1.0, .02, 4.48), .21, bands=(.10, .3)); beam(m, (-5.2, 0, 3.72), (1.6, -.10, 3.05), .19, bands=(.12,)); beam(m, (-1.0, .02, 4.48), (2.9, -.35, 1.5), .20); beam(m, (3.0, -1.6, .20), (7.0, -.7, .24), .21, bands=(.4,))
    m.slab((1.7, .14, .85), (-1.3, -.12, 3.85), rot(-6, 13, 0), bevel=.3, col=TIMBER * 1.2, region='wood'); m.slab((1.42, .10, .60), (-1.3, -.18, 3.85), rot(-6, 13, 0), bevel=.2, lo=True, col=P['ink'] * 2.4, region='crack')
    for k in range(7): x = -5.2 + k * .62; st(m, (.34, .62, .16), (x, 0, 4.93), (0, 0, 0), TIMBER * 1.3, 'wood', lo=True, k=.2); st(m, (.20, .90, .14), (x, 0, 5.07), (0, 0, 0), TIMBER * 1.1, 'wood', lo=True, k=.2)
    roof(m, 5.8, 2.3, .85, (-3.7, 0, 5.15), rot(0, 2.5, 0), 12, 8, .55, cut=lambda u, v: u > .78 and S(v * 9) > -.3); roof(m, 2.6, 1.9, .6, (5.6, 1.5, .55), rot(24, -20, 35), 6, 6, .4, cut=lambda u, v: u < .3 and v > .6)
    R = random.Random(4)
    for k in range(16): a = R.uniform(0, TAU); r = R.uniform(.5, 2.4); st(m, (R.uniform(.2, .5), R.uniform(.2, .4), R.uniform(.12, .25)), (4.6 + Cc(a) * r, S(a) * r, .08), (R.uniform(-20, 20), R.uniform(-20, 20), R.uniform(0, 180)), TILE * 1.5 if k % 3 else STONE, 'stone', lo=True)
    m.tube([(-4.4, -.3, 3.5), (-3.4, -.5, 2.7), (-2.2, -.5, 3.1)], .05, 4, col=PAPER * .7, region='rope'); [m.sheet(lambda u, v, x=x, z=z: Vector((x + .22 * (u - .5), -.52, z - .55 * v)), 1, 4, col=PAPER, region='talisman', flut=lambda p, uv: uv[1]) for x, z in ((-3.9, 3.08), (-3.4, 2.7), (-2.9, 2.75), (-2.5, 2.92))]
    m.ao_dist = 1.4; return m
def pine(seed=1, needles=True):
    m = Mesh(320 + seed); R = m.rng; pts = [Vector((0, 0, -.2))]; d = Vector((.25 * S(seed), .2, 1)).normalized()
    for k in range(9): d = (d + Vector((R.uniform(-.42, .42), R.uniform(-.42, .42), .14))).normalized(); pts.append(pts[-1] + d * (.82 - .03 * k))
    m.tube(pts, lambda t: .40 * (1 - t) ** .8 + .06, 8, twist=2, col=lambda p, uv: BARK * (.8 + .4 * uv[1]), region='bark', tone=.3, cap=False, rep=(1, 3), sharp=50)
    for k in range(5): a = k / 5 * TAU + .4; m.tube([Vector((Cc(a) * .2, S(a) * .2, .40)), Vector((Cc(a) * .55, S(a) * .55, .16)), Vector((Cc(a + .3) * 1.15, S(a + .3) * 1.15, -.05))], [.20, .13, .02], 5, cap=False, col=BARK, region='bark')
    for k in range(9):
        b = pts[3 + k * 6 // 9]; a = k * 2.4 + seed; L = 2.1 - .13 * k + .5 * R.random(); e = b + Vector((Cc(a) * L, S(a) * L, .5 + .5 * R.random())); md = b.lerp(e, .5) + Vector((0, 0, .30 * S(k * 2) + .1)); m.tube([b, md, e], [.13 - .008 * k, .08, .015], 5, cap=False, col=BARK * 1.1, region='bark')
        for q in (.55, .8): c = b.lerp(e, q); aa = a + (1 if q < .7 else -1) * 1.0; m.tube([c, c + Vector((Cc(aa) * .7, S(aa) * .7, .28))], [.04, .004], 3, cap=False, col=BARK, region='bark')
        if needles and k % 2 == 0:
            for q in range(9): an = q / 9 * TAU; leaf(m, e + Vector((Cc(an) * .1, S(an) * .1, .02)), (Cc(an), S(an), .20 + .15 * S(q * 3)), (0, 0, 1), 1.0 + .3 * S(q * 2.3), .42, 'root', NEEDLE * (.8 + .35 * R.random()), 0, 'fur', flut=.35, curve=-.12)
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
    for k in range(11): a = R.uniform(0, TAU); r = .20 * R.random(); L = R.uniform(.35, .75); w = R.uniform(.025, .045); b = Vector((Cc(a) * r, S(a) * r, 0)); d = Vector((Cc(a) * .55, S(a) * .55, 1)); s = Vector((-S(a), Cc(a), 0)) * w; c = mix(DEAD, NEEDLE, R.random()); m.add([b - s, b + s, b + d * L * .55 + s * .8, b + d * L * .55 - s * .8, b + d * L + Vector((Cc(a) * .22 * L, S(a) * .22 * L, -.12 * L))], [(0, 1, 2, 3), (3, 2, 4)], [(0, 0), (1, 0), (1, .5), (0, .5), (.5, 1)], col=lambda p, uv: np.asarray(c) * (.5 + .9 * uv[1]), flut=lambda p, uv: uv[1], region='fur')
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
DRIFT = mix(WOODG, P['fog'], .35) * 1.15; ROT = mix(P['ink'], P['slate'], .8) * 1.2; ALG = mix(MOSS, P['cyan'], .15); HULL = mix(P['ink'], P['slate'], .55) * 1.7
def wet(c, h=.35): return lambda p, uv: mix(np.asarray(c) * (.80 + .35 * noise.noise(p * 2.3)), ALG * .7, .75 * smooth(h, -.05, p.z + .15 * noise.noise(p * 3)))
def plk(m, a, b, w, t, col=DRIFT, roll=0, **k):   # 一塊板：沿 a→b
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; R = d.to_track_quat('X', 'Z').to_matrix() @ rot(roll, 0, 0); m.slab((L, w, t), (a + b) / 2, R, bevel=.12, taper=(.97, .92), jitter=.02, lo=True, col=wet(col), region='wood', sharp=30, **k)
def plamp():   # 歪木樁掛紙燈
    m = Mesh(401); pts = [(0, 0, -.3), (.05, .02, .9), (.02, .05, 1.8), (.14, .02, 2.55)]; m.tube(pts, lambda t: .13 - .04 * t, 7, twist=.6, col=wet(DRIFT, .5), region='bark', rep=(1, 2)); m.tube([(-.25, .05, 2.28), (.12, .02, 2.42), (.62, -.03, 2.50), (.82, -.05, 2.42)], [.05, .06, .045, .03], 5, col=wet(DRIFT), region='wood'); m.tube([(.10, .02, 1.85), (.34, 0, 2.15), (.50, -.02, 2.46)], .03, 4, col=ROT, region='wood')
    for z in (1.15, 1.23, 1.31): m.lathe([(.135, z - .035), (.16, z), (.135, z + .035)], 7, center=(.03, .03, 0), col=PAPER * .55, region='rope', close=(False, False))
    m.tube([(.15, .1, 1.2), (.30, .2, .85), (.22, .25, .45), (.35, .3, .1)], .022, 4, col=PAPER * .5, region='rope'); c = Vector((.76, -.05, 1.86)); m.tube([c + Vector((0, 0, .55)), c + Vector((0, 0, .30))], .012, 3, col=ROT, region='rope')
    m.lathe([(.10, .30), (.13, .27), (.13, .24)], 8, center=c, col=ROT, region='wood'); m.lathe([(.12, .25), (.215, .15), (.25, 0), (.215, -.16), (.12, -.26)], 10, center=c, rib=.03, ribn=5, wob=.05, close=(False, False), hole=lambda u, v: Cc(u * TAU - 1) > .88 and v < .5, col=lambda p, uv: PAPER * (.5 if round(uv[1] * 4) % 2 else 1), glow=lambda p, uv: .75 if round(uv[1] * 4) % 2 else 1, region='paper'); m.lathe([(.12, -.24), (.13, -.27), (.06, -.31)], 8, center=c, col=ROT, region='wood'); m.tube([c + Vector((0, 0, -.30)), c + Vector((.03, 0, -.42)), c + Vector((.05, .02, -.58))], [.012, .035, .006], 4, col=PAPER * .7, region='fur', flut=lambda p, uv: uv[1])
    m.sheet(lambda u, v: c + Vector((-.10 + .14 * (u - .5), -.24 - .03 * v, .02 - .42 * v)), 1, 4, col=P['paper'], glow=.12, region='talisman', flut=lambda p, uv: uv[1]); return m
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
        a = q * 2.4; r = .28 + .34 * math.sqrt(q); c = Vector((Cc(a) * r, S(a) * r, .035 + .006 * q)); rr = R.uniform(.22, .42); n = 11; g = R.uniform(0, TAU); vs = [c] + [c + Vector((Cc(g + .25 + i / n * 5.8) * rr, S(g + .25 + i / n * 5.8) * rr, .03 + .05 * max(0, S(i * 1.3 + q)))) for i in range(n + 1)]; m.add(vs, [(0, i + 1, i + 2) for i in range(n)], [(.5, 0)] + [(i / n, 1) for i in range(n + 1)], col=lambda p, uv, q=q: mix(ALG * 1.1, DEAD, .25 + .5 * (q % 3 == 0) * uv[1]) * (.7 + .4 * uv[1]), region='fur', sharp=60)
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
    m.tube([(-5.0, -.22, 3.6), (-2.6, -.34, 2.95), (0, -.36, 2.72), (2.6, -.32, 2.88), (5.0, -.22, 3.5)], [.09, .13, .15, .13, .09], 6, col=PAPER * .6, region='rope', rep=(1, 6))
    for x in (-3.8, -2.0, -.6, 1.1, 2.9, 4.1): z = 2.72 + .055 * x * x * .55; m.sheet(lambda u, v, x=x, z=z: Vector((x + .30 * (u - .5) + .05 * S(v * 4), -.40 - .05 * v, z - .75 * v)), 1, 4, col=PAPER * 1.1, region='talisman', flut=lambda p, uv: uv[1])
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
def rock(m, r, h, at=(0, 0, 0), seed=0):   # 浮島底：倒錐狀岩
    m.lathe([(r * .98, .0), (r * 1.04, -h * .08), (r * .86, -h * .26), (r * .62, -h * .48), (r * .40, -h * .70), (r * .16, -h * .90), (.02, -h)], 14, center=at, wob=.42, col=lambda p, uv: mix(STONE, WHITE * .6, .3 + .4 * noise.noise(p * .8)) * (1 - .35 * uv[1]), region='stone', sharp=30)
    m.lathe([(r * .98, 0), (r * .5, .06), (.01, .08)], 14, center=at, wob=.42, col=white(WHITE * .8, .6), region='stone', close=(False, False))
def palace():   # 浮空殿宇殘骸
    m = Mesh(450); rock(m, 8.4, 6); W2 = WHITE * .9
    ws(m, (12.5, 8.6, .9), (0, .6, .4)); ws(m, (11.2, 7.4, .7), (0, .8, 1.1)); [ws(m, (3.6, .5, .28), (0, -3.6 - .45 * k, 1.25 - .30 * k)) for k in range(4)]
    for k in range(6):
        for y in (-1.9, 3.3): x = -4.6 + k * 1.84; H = 3.6 if not (k > 3 and y < 0) else 1.6 + .5 * (k == 4); m.lathe([(.30, 1.4), (.32, 1.55), (.22, 1.65), (.20, 1.4 + H)], 8, center=(x, y, 0), col=mix(P['blood'] * .35, P['ink'], .3) * 1.1 + .02, region='wood', close=(False, True))
    m.slab((9.4, 4.2, 3.0), (-.2, 1.2, 2.9), rot(0, 0, 0), lo=True, bevel=.04, col=mix(P['ink'], P['slate'], .5) * 1.3, region='wood')
    for x in (-3.7, -1.85, 0, 1.85): m.slab((1.2, .08, 1.9), (x, -.95, 2.7), rot(0, 0, 0), lo=True, col=P['frost'] * .7, glow=.62, region='paper')
    R2 = mix(P['slate'], P['cyan'], .16) * 1.2; roof(m, 13.4, 8.6, 2.3, (-.2, .8, 5.0), rot(0, 2, 0), 14, 9, 1.5, .2, col=R2, cut=lambda u, v: u > .72 + .06 * S(v * 12) and v < .55); m.slab((7.8, 3.4, 1.1), (-.8, 1.0, 7.2), rot(0, 2, 0), lo=True, col=mix(P['ink'], P['slate'], .6) * 1.2, region='wood'); roof(m, 9.4, 5.6, 1.9, (-.8, 1.0, 7.7), rot(0, 2, 0), 12, 8, 1.2, .18, col=R2); [m.slab((.7, .07, .6), (-3.6 + k * 1.4, -.74, 7.2), rot(0, 2, 0), lo=True, col=P['frost'] * .6, glow=.55, region='paper') for k in range(5)]
    for k in range(9): a = k * 2.4; ws(m, (.8 + .4 * S(k), .6, .5), (Cc(a) * 7.0, S(a) * 6.0 - 1, .2), (20 * S(k * 2), 15, k * 40), lo=True)
    m.ao_dist = 2.4; return m
def isle():   # 小浮島：斷拱、枯松
    m = Mesh(455); rock(m, 2.8, 3.4); R = m.rng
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
    R2 = mix(P['slate'], P['cyan'], .16) * 1.2; roof(m, 5.0, 4.4, 1.1, (-8.6, 4.4, 6.2), rot(0, 0, 0), 10, 7, .8, .14, col=R2); ws(m, (3.1, 2.8, .4), (-8.6, 4.4, 6.0)); m.ao_dist = 1.8; return m
ALL = dict(toro=toro, torob=lambda: toro(True), gate=gate, pine=pine, pineb=lambda: pine(5, False), wall=wall, hall=hall, rubble=rubble, rubbleb=lambda: rubble(1), grass=grass, stele=stele, burner=burner, plamp=plamp, mpost=mpost, boat=boat, boatc=lambda: boat(True), lotus=lotus, lotusb=lambda: lotus(2), pads=pads, reed=reed, pavilion=pavilion, wreck=wreck, wgate=wgate, balu=balu, balub=lambda: balu(True), pillar=pillar, pillarb=lambda: pillar(True), palace=palace, isle=isle, wslab=wslab, wslabb=lambda: wslab(1), stairs=stairs)
