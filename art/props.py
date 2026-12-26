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
ALL = dict(toro=toro, torob=lambda: toro(True), gate=gate, pine=pine, pineb=lambda: pine(5, False), wall=wall, hall=hall, rubble=rubble, rubbleb=lambda: rubble(1), grass=grass, stele=stele, burner=burner)
