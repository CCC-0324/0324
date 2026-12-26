# 召喚物五族：小型（1、2 階）與大型（3、4 階）。直徑約 1 單位，面向 -Y，腳底 z=0。
import math
from mathutils import Vector, Euler, Matrix
from lib import *
S, Cc = math.sin, math.cos
def sn(t, k=1, p=0): return S(TAU * (t * k + p))
def ease(t): return t * t * (3 - 2 * t)
def key(t, ks):
    """ks: [(t,v)...] 平滑內插"""
    for a, b in zip(ks, ks[1:]):
        if t <= b[0]: return lerp(a[1], b[1], ease(max(0, (t - a[0]) / (b[0] - a[0] + 1e-6))))
    return ks[-1][1]
PAPER = P['paper'] * .85; WOOD = mix(P['slate'], P['lamp'], .10) * 1.3; WOODL = mix(P['fog'], P['paper'], .35) * .8; DARK = P['ink'] * 2.2; WHITE = P['frost'] * .92; STONE = mix(P['fog'], P['moon'], .35) * .9; GOLD = P['gold']; TEALC = mix(P['slate'], P['cyan'], .25); MOSS = mix(P['slate'], P['cyan'], .16) * .9
def eul(r): return Euler([math.radians(a) for a in r]).to_matrix()

# ---------- 燈籠鬼 ----------
def tilt(clips, **b):
    """鏡頭從上往下看，讓模型固定往後仰，臉才露得出來。b: 骨頭=度數，或 (度數, 放大倍數)"""
    def wrap(fn):
        def g(t):
            d = {k: dict(v) for k, v in fn(t).items()}
            for k, a in b.items():
                a, m = a if isinstance(a, tuple) else (a, 1); q = d.setdefault(k, {}); r = q.get('r', (0, 0, 0)); q['r'] = (r[0] + a, r[1], r[2])
                if m != 1: v = q.get('s', 1); q['s'] = tuple(x * m for x in v) if isinstance(v, (tuple, list)) else v * m
            return d
        return g
    return {k: (*v[:3], wrap(v[3])) for k, v in clips.items()}

def lantern_s():
    m = Mesh(3); lean = Vector((.05, .02, 0)); prof = [(.17, .24), (.31, .29), (.41, .38), (.455, .50), (.465, .62), (.435, .75), (.37, .87), (.27, .96), (.17, 1.0)]
    seam = 4  # 嘴裂在第 4 圈：上半屬 top 骨，張口會掀開
    def hole(u, v):
        a = u * TAU; j = int(v * 8); fr = Cc(a + math.pi / 2)  # 正面
        if j == 4 and fr > .15: return True
        if j == 5 and .62 < fr and S(a * 2) > .2: return True
        return (j == 2 and -.95 < Cc(a - .5) < -.55) or (j == 6 and Cc(a - 2.6) > .93)
    def warpb(p, u, v): k = 1 + .07 * S(3 * u * TAU + 1) * S(v * 3.1); return Vector((p.x * k + .06 * (p.z - .5) ** 2 + .03 * S(p.z * 9), p.y * k, p.z + .035 * S(u * TAU + .8)))
    bn = lambda p: {'top': 1.0} if p.z > .655 else {'body': 1.0}
    m.lathe(prof, 14, rib=.022, ribn=8, fn=warpb, hole=hole, close=(False, False), region='paper', col=lambda p, uv: mix(PAPER, P['cyan'], .30) * (.62 + .3 * p.z) * (.42 if round(uv[1] * 8) % 2 else 1.0), glow=lambda p, uv: (.62 if round(uv[1] * 8) % 2 else 1.0) * (.16 + .50 * math.exp(-((p.z - .56) / .26) ** 2)), bone=bn, sharp=50)
    # 竹骨：橫圈露在破洞處，縱骨斷掉翹起
    for z, r, b in ((.42, .44, 'body'), (.76, .43, 'top')):
        m.tube([warpb(Vector((Cc(i / 9 * TAU) * r, S(i / 9 * TAU) * r, z)), i / 9, z) for i in range(10)], .015, 3, col=WOODL, region='wood', bone=b, cap=False)
    for a, b0, b1, o in ((-2.0, .62, .80, .10), (-1.2, .60, .78, .07), (.4, .3, .55, .06), (2.2, .72, .95, .09)):
        m.tube([(Cc(a) * (.45 + o * t), S(a) * (.45 + o * t), lerp(b0, b1, t)) for t in (0, .5, 1)], lambda t: .017 * (1 - t * .6), 3, col=WOODL, region='wood', bone='top' if b0 > .6 else 'body')
    # 嘴邊撕開的紙牙
    for k in range(7):
        a = -math.pi / 2 + (k - 3) * .27 + .04 * S(k * 5); up = k % 2; r = .47; z = .64 if up else .60; L = (.10 + .05 * S(k * 2.3)) * (-1 if up else 1); w = .055; c = Vector((Cc(a), S(a), 0)); sd = Vector((-S(a), Cc(a), 0))
        z = .755 if up else .60
        m.add([c * r + sd * w + Vector((0, 0, z)), c * r - sd * w + Vector((0, 0, z)), c * (r + .025) + Vector((0, 0, z + L)) + sd * .02], [(0, 1, 2)], [(0, 0), (1, 0), (.5, 1)], col=PAPER * 1.1, glow=.25, region='paper', bone='top' if up else 'body')
    # 燒穿的眼：一大一小，裡面是火
    for a, z, r, g in ((-1.95, .845, .085, 1), (-1.14, .87, .055, 1)):
        c = Vector((Cc(a) * .40, S(a) * .40, z)); sd = Vector((-S(a), Cc(a), 0)); up = Vector((0, 0, 1)) + Vector((Cc(a), S(a), 0)) * -.45; o = Vector((Cc(a), S(a), .35)) * .035
        m.add([c + o + sd * Cc(k / 8 * TAU) * r * (1.25 if k % 2 else 1) + up * S(k / 8 * TAU) * r * (.75 if k < 4 else 1.0) for k in range(8)] + [c + o * 1.4], [(8, k, (k + 1) % 8) for k in range(8)], None, col=WHITE, glow=g, bone='top')
        m.tube([c + o + sd * Cc(k / 7 * TAU) * r * 1.25 + up * S(k / 7 * TAU) * r * 1.02 for k in range(8)], .016, 3, col=DARK, bone='top', cap=False) if a < -1.5 else None
    # 內火
    m.lathe(flame_prof(.25, 1.04, 6), 6, center=(0, 0, .30), wob=.25, col=WHITE, glow=lambda p, uv: 1.0 - .22 * uv[1], flut=lambda p, uv: uv[1] * .5, region='flame', bone='flame', close=(True, False))
    # 上下木圈、提把、斷繩、流蘇
    for z, r, b, h in ((.20, .20, 'body', .07), (.985, .215, 'top', .085)): m.lathe([(r * .82, z), (r, z + h * .25), (r * 1.02, z + h * .7), (r * .80, z + h), (r * .74, z + h * .3)][:4 if b == 'body' else 5], 8, wob=.05, col=WOOD * 1.25, region='wood', bone=b, close=(b == 'body', False), fn=lambda p, u, v: Vector((p.x + .06 * (p.z - .5) ** 2, p.y, p.z + .02 * S(u * TAU))))
    m.tube([(-.13, 0, 1.05), (-.15, .01, 1.17), (-.05, .02, 1.27), (.09, .01, 1.24), (.16, 0, 1.12), (.14, 0, 1.05)], .021, 4, col=WOOD, region='rope', bone='hook')
    m.tube([(.05, .02, 1.26), (.14, .05, 1.36), (.26, .07, 1.33), (.33, .1, 1.22)], lambda t: .016 * (1 - .4 * t), 3, col=mix(P['cyan'], WHITE, .3) * .6, region='rope', flut=lambda p, uv: uv[1], bone='hook')
    m.tube([(0, -.02, .2), (.01, -.04, .12), (0, -.03, .05)], [.03, .045, .012], 5, col=TEALC, region='fur', flut=lambda p, uv: uv[1] * .8, bone='body')
    # 兩條小短腿：膝外翻、大腳
    for sx, b in ((-1, 'legL'), (1, 'legR')):
        m.tube([(sx * .13, 0, .27), (sx * .21, .02, .17), (sx * .17, -.01, .06)], [.055, .042, .05], 5, col=mix(WOOD, P['cyan'], .1), region='bark', bone=b)
        m.blob(.10, (sx * .18, -.045, .042), 0, (.85, 1.35, .5), amp=.2, cut=-.042, col=WOOD * .9, region='wood', bone=b)
    from export import Rig
    rig = Rig(dict(root=((0, 0, 0), None), body=((0, 0, .25), 'root'), top=((0, .30, .66), 'body'), flame=((0, 0, .32), 'body'), hook=((0, 0, 1.05), 'top'), legL=((-.13, 0, .27), 'body'), legR=((.13, 0, .27), 'body')))
    def idle(t): b = sn(t); return dict(body=dict(r=(2 * sn(t, 1, .1), 4 * b, 0), s=(1 - .02 * sn(t, 2), 1 - .02 * sn(t, 2), 1 + .035 * sn(t, 2))), top=dict(r=(-6 - 5 * max(0, sn(t, 1, .3)), 0, 3 * b)), flame=dict(s=(1, 1, 1 + .14 * sn(t, 3))), hook=dict(r=(8 * sn(t, 1, .2), 10 * sn(t, 1, .35), 0)))
    def walk(t):
        h = abs(sn(t, 1)); sq = 1 + .12 * (h - .45)
        return dict(root=dict(t=(0, 0, .13 * h)), body=dict(r=(9, 11 * sn(t), 7 * sn(t, 1, .25)), s=(2 - sq, 2 - sq, sq)), top=dict(r=(-7 - 9 * (1 - h), 0, 0)), legL=dict(r=(-42 * sn(t, 1, .05), 0, 0), t=(0, 0, .05 * max(0, sn(t)))), legR=dict(r=(42 * sn(t, 1, .05), 0, 0), t=(0, 0, .05 * max(0, -sn(t)))), hook=dict(r=(-22 * Cc(TAU * t * 2), 12 * sn(t), 0)), flame=dict(r=(-12, 0, 0), s=(1, 1, 1.12)))
    def atk(t):
        o = key(t, [(0, 0), (.26, 34), (.42, 58), (.55, -4), (.7, 6), (1, 0)]); ln = key(t, [(0, 0), (.26, -20), (.45, 34), (.6, 22), (1, 0)]); y = key(t, [(0, 0), (.26, .12), (.45, -.30), (.62, -.2), (1, 0)]); z = key(t, [(0, 0), (.26, -.05), (.4, .16), (.55, 0), (1, 0)]); q = key(t, [(0, 1), (.26, .84), (.42, 1.16), (.58, .88), (1, 1)])
        return dict(root=dict(t=(0, y, z)), body=dict(r=(ln, 0, 0), s=(1 / math.sqrt(q), 1 / math.sqrt(q), q)), top=dict(r=(-o, 0, 0)), legL=dict(r=(-ln * .9, 0, 0)), legR=dict(r=(-ln * .6, 0, 0)), hook=dict(r=(ln * 1.2, 0, 0)), flame=dict(s=1 + .35 * max(0, o / 58)))
    def hit(t): k = key(t, [(0, 0), (.3, 1), (1, 0)]); return dict(body=dict(r=(-24 * k, 9 * k, 0), s=(1 + .12 * k, 1 + .12 * k, 1 - .16 * k)), top=dict(r=(-20 * k, 0, 0)), hook=dict(r=(-30 * k, 0, 0)))
    def die(t): k = ease(t); return dict(body=dict(r=(-70 * k, 0, 0), s=1 - .5 * k, t=(0, 0, -.1 * k)), top=dict(r=(-60 * k, 0, 0)))
    def rise(t): z = key(t, [(0, -.25), (.4, .22), (.7, 0), (1, 0)]); q = key(t, [(0, .55), (.38, 1.28), (.65, .86), (.82, 1.05), (1, 1)]); return dict(root=dict(t=(0, 0, max(0, z))), body=dict(s=(1 / math.sqrt(q), 1 / math.sqrt(q), q), r=(key(t, [(0, 25), (.4, -14), (1, 0)]), 0, key(t, [(0, 60), (.5, -8), (1, 0)]))), top=dict(r=(key(t, [(0, 0), (.4, -46), (.7, -6), (1, 0)]), 0, 0)))
    return m, rig, tilt(dict(idle=(12, 1.8, 1, idle), walk=(12, .52, 1, walk), atk=(14, .46, 0, atk), hit=(5, .3, 0, hit), die=(5, .4, 0, die), rise=(10, .55, 0, rise)), body=-6, legL=6, legR=6)

def lantern_l():
    m = Mesh(5)
    tiers = [(.20, .53, .42, 0, 'low'), (.70, .425, .34, .03, 'mid'), (1.13, .315, .28, -.02, 'cap')]  # 底高, 半徑, 高, 偏移
    for k, (z0, R, H, ox, b) in enumerate(tiers):
        seg = [14, 12, 10][k]; n = [6, 6, 5][k]; prof = [(R * (.50 + .50 * S(math.pi * (.10 + .78 * j / n)) ** .75), z0 + H * j / n) for j in range(n + 1)]; ph = k * 1.7
        def hole(u, v, k=k): fr = Cc(u * TAU + math.pi / 2); return (k == 0 and .38 < v < .62 and fr > .35) or (k == 1 and .55 < v < .72 and fr > .55 and abs(Cc(u * TAU)) > .22) or (Cc(u * TAU - ph * 2) > .93 and .3 < v < .7)
        m.lathe(prof, seg, center=(ox, 0, 0), rib=.03, ribn=seg // 2, wob=.03, hole=hole, close=(False, False), region='paper', col=lambda p, uv: mix(PAPER, P['gold'], .12) * (.75 + .3 * uv[1]), glow=lambda p, uv: (.62 if round(uv[1] * n) % 2 else 1.0) * (.22 + .44 * S(math.pi * uv[1])), bone=b, sharp=50)
        for j in (1, n - 1): m.lathe([(prof[j][0] * 1.05, prof[j][1] - .014), (prof[j][0] * 1.05, prof[j][1] + .014)], seg, center=(ox, 0, 0), col=WOODL, region='wood', bone=b, close=(False, False))
        m.lathe(flame_prof(R * .5, H * 1.05, 4), 5, center=(ox, 0, z0 + .03), wob=.2, col=WHITE, glow=.95, region='flame', bone=b, close=(True, False))
        # 屋簷：六角翹簷瓦頂
        zr = z0 + H; er = R * .92
        m.lathe([(R * .60, zr - .01), (er, zr + .015), (er * .99, zr + .045), (er * .62, zr + .10), (R * .52, zr + .13)], 12, center=(ox, 0, 0), region='tile', col=lambda p, uv, er=er: P['gold'] * .55 if math.hypot(p.x - ox, p.y) > er * .95 else mix(P['ink'], P['slate'], .8) * 1.5, bone=b, fn=lambda p, u, v, er=er: Vector((p.x, p.y, p.z + .10 * (max(0, Cc(u * TAU * 3)) ** 3) * (math.hypot(p.x, p.y) / er) ** 4)) , sharp=40)
        for q in range(6):
            a = q / 6 * TAU * 1.0 + (0 if True else 0)
            if q % 2: continue
            c = Vector((ox + Cc(a) * er * .98, S(a) * er * .98, zr + .11)); m.blob(.026, c, 0, (1, 1, 1.3), col=GOLD, glow=.75, bone=b); m.tube([c + Vector((0, 0, -.03)), c + Vector((Cc(a) * .02, S(a) * .02, -.13)), c + Vector((Cc(a) * .03, S(a) * .03, -.24 - .03 * k))], [.007, .024, .006], 3, col=mix(P['blood'] * 0 + P['gold'], WHITE, .1) * .8, region='fur', flut=lambda p, uv: uv[1], bone=b, glow=.15)
    # 底層裂口的獠牙、上層的兩眼
    for k in range(9):
        a = -math.pi / 2 + (k - 4) * .26; up = k % 2; c = Vector((Cc(a), S(a), 0)); sd = Vector((-S(a), Cc(a), 0)); z = .455 if up else .345; L = (.12 + .03 * S(k * 3)) * (-1 if up else .8); r = .52
        m.add([c * r + sd * .055 + Vector((0, 0, z)), c * r - sd * .055 + Vector((0, 0, z)), c * (r + .05) + Vector((0, 0, z + L)), c * (r - .03) + Vector((0, 0, z))], [(0, 1, 2), (1, 3, 2), (3, 0, 2)], [(0, 0), (1, 0), (.5, 1), (.5, 0)], col=PAPER * 1.15, glow=.3, region='paper', bone='jaw' if not up else 'low')
    for sx in (-1, 1): m.tube([(sx * .37 + .03, -.23, .985), (sx * .25 + .03, -.405, .955), (sx * .08 + .03, -.445, .90)], [.012, .03, .012], 4, flat=.5, col=DARK, bone='mid')
    # 頂飾：火焰寶珠
    m.lathe([(.06, 1.52), (.09, 1.55), (.05, 1.59), (.075, 1.65), (.045, 1.72), (.001, 1.84)], 8, center=(-.02, 0, 0), wob=.1, col=GOLD, glow=.8, region='metal', bone='cap')
    # 符紙：三長兩短，跟著擺
    for a, z, L, w, b in ((-1.15, .70, .44, .13, 'mid'), (-2.2, .68, .34, .11, 'mid'), (.6, .72, .40, .12, 'mid'), (2.5, .70, .36, .11, 'low'), (-1.65, 1.12, .27, .10, 'cap')):
        c = Vector((Cc(a), S(a), 0)); sd = Vector((-S(a), Cc(a), 0)); R0 = .54 if z < 1 else .42
        m.sheet(lambda u, v, c=c, sd=sd, R0=R0, z=z, L=L, w=w: c * (R0 + .05 * S(v * 2.6) + .015 * S(u * 3.1)) + sd * (u - .5) * w * (1 - .1 * v) + Vector((0, 0, z - L * v)), 2, 5, region='talisman', col=P['paper'], glow=.22, flut=lambda p, uv: uv[1] ** 1.4, bone=b)
    # 火尾與短足
    for q, (a, r) in enumerate(((.3, .2), (2.2, .22), (4.3, .2))): m.tube([(Cc(a) * r, S(a) * r, .22), (Cc(a) * r * 1.35, S(a) * r * 1.35, .12), (Cc(a) * r * 1.2, S(a) * r * 1.2, .02)], [.075, .055, .075], 5, cap=False, col=WOOD, region='bark', bone=['legL', 'legR', 'legB'][q]); m.blob(.085, (Cc(a) * r * 1.25, S(a) * r * 1.25 - .03, .035), 0, (1, 1.3, .5), cut=-.035, col=WOOD * .8, region='wood', bone=['legL', 'legR', 'legB'][q])
    m.lathe([(.24, .16), (.30, .19), (.29, .24)], 14, col=WOOD * 1.1, region='wood', bone='low')
    from export import Rig
    rig = Rig(dict(root=((0, 0, 0), None), low=((0, 0, .16), 'root'), jaw=((0, .2, .34), 'low'), mid=((0, 0, .70), 'low'), cap=((0, 0, 1.13), 'mid'), legL=((.2, .06, .22), 'root'), legR=((-.13, .18, .22), 'root'), legB=((-.08, -.18, .22), 'root')))
    def sway(t, a, k=1, p=0): return dict(low=dict(r=(a * .4 * sn(t, k, p), a * sn(t, k, p + .25), 0)), mid=dict(r=(a * .8 * sn(t, k, p - .12), -a * 1.3 * sn(t, k, p + .12), 6 * sn(t, k, p))), cap=dict(r=(a * 1.2 * sn(t, k, p - .24), a * 1.6 * sn(t, k, p), -10 * sn(t, k, p - .1))))
    def idle(t): return sway(t, 2.2)
    def walk(t): d = sway(t, 5.5); h = abs(sn(t)); d['root'] = dict(t=(0, 0, .05 * h)); d['legL'] = dict(r=(-26 * sn(t), 0, 0)); d['legR'] = dict(r=(26 * sn(t), 0, 0)); d['legB'] = dict(r=(26 * sn(t, 1, .33), 0, 0)); d['low']['r'] = (7, 5 * sn(t), 0); return d
    def atk(t):
        a = key(t, [(0, 0), (.28, -62), (.5, 170), (.72, 205), (1, 360 if False else 0)]) if False else key(t, [(0, 0), (.28, -58), (.52, 120), (.7, 100), (1, 0)]); l = key(t, [(0, 0), (.28, -12), (.5, 20), (1, 0)]); y = key(t, [(0, 0), (.28, .06), (.48, -.18), (1, 0)])
        return dict(root=dict(t=(0, y, 0)), low=dict(r=(l, 0, a * .45)), mid=dict(r=(l * .7, 0, a * .8)), cap=dict(r=(l * 1.1, 0, a * 1.1)))
    def hit(t): k = key(t, [(0, 0), (.3, 1), (1, 0)]); return dict(low=dict(r=(-9 * k, 0, 0)), mid=dict(r=(-13 * k, 5 * k, 0)), cap=dict(r=(-20 * k, -9 * k, 0)))
    def die(t): k = ease(t); return dict(low=dict(s=1 - .4 * k), mid=dict(r=(60 * k, 0, 0)), cap=dict(r=(40 * k, 60 * k, 0)))
    def rise(t):
        def dr(s, h): return key(t, [(0, h), (s, 0), (min(1, s + .12), .05), (min(1, s + .24), 0), (1.01, 0)])
        return dict(low=dict(t=(0, 0, dr(.35, .5)), s=key(t, [(0, .7), (.35, 1.06), (.5, 1), (1, 1)])), mid=dict(t=(0, 0, dr(.52, .5)), r=(0, 0, key(t, [(0, 90), (.55, 0), (1, 0)]))), cap=dict(t=(0, 0, dr(.68, .6)), r=(0, 0, key(t, [(0, -140), (.7, 0), (1, 0)]))))
    return m, rig, tilt(dict(idle=(12, 2.6, 1, idle), walk=(12, .8, 1, walk), atk=(14, .5, 0, atk), hit=(5, .3, 0, hit), die=(5, .4, 0, die), rise=(12, .75, 0, rise)), low=-3, mid=-3, cap=-3)

# ---------- 狐火 ----------
def fox_mask(m, xf, s, bone, dark, nu=12, nv=10):
    """狐面：額寬、顴收、吻前突，耳大小不一；用高度場雕出來"""
    def f(u, v):
        x = (u - .5) * 2; y = v; w = (.40 + .10 * S(math.pi * min(1, y * 1.15))) * (1 - .60 * max(0, .52 - y) / .52) ; X = x * w
        z = .20 * (1 - x * x) ** .6 * (1 - .25 * abs(y - .5)); z += .34 * math.exp(-((x * 1.9) ** 2) - ((y - .16) / .20) ** 2); z += .05 * math.exp(-((abs(x) - .55) / .22) ** 2 - ((y - .42) / .14) ** 2); z -= .07 * math.exp(-((abs(x) - .48) / .20) ** 2 - ((y - .62) / .09) ** 2)
        return xf(Vector((X, -z, y - .42)) * s)
    def c(p, uv):
        x = abs(uv[0] - .5) * 2; y = uv[1]; k = WHITE
        if .55 < y < .70 and .26 < x < .74: return P['ink']
        if y < .11 and x < .5: return P['ink'] * 1.5
        if y > .72 and x < .16: return P['blue'] * .9
        return mix(k, P['blue'], .35 * smooth(.6, 1, x))
    def g(p, uv):
        x = abs(uv[0] - .5) * 2; y = uv[1]; return 1. if .585 < y < .67 and .32 < x < .68 else .55 if y > .72 and x < .16 else .10
    m.sheet(f, nu, nv, region='skin', col=c, glow=g, bone=bone, sharp=70)
    for sx, h, tl in ((-1, .46, .10), (1, .39, -.03)):
        b = Vector((sx * .27, -.06, .44)); tip = b + Vector((sx * (.13 + tl), .05, h))
        vs = [b + Vector((-.14, -.03, 0)), b + Vector((.14, -.03, -.03 * sx)), b + Vector((0, .10, -.02)), tip, b + Vector((0, -.055, .02)), b.lerp(tip, .55) + Vector((-.085, -.02, 0)), b.lerp(tip, .55) + Vector((.085, -.02, 0))]
        m.add([xf(v * s) for v in vs], [(0, 4, 5), (4, 6, 5), (4, 1, 6), (5, 6, 3), (1, 2, 6), (6, 2, 3), (2, 0, 5), (2, 5, 3)], [(0, 0), (1, 0), (.5, 0), (.5, 1), (.5, .1), (.3, .5), (.7, .5)], col=lambda p, uv: WHITE if uv[1] < .6 else P['blue'], glow=lambda p, uv: .1 + .5 * (abs(uv[0] - .5) < .1 and uv[1] < .2), region='skin', bone=bone)

def fox_s():
    m = Mesh(11)
    fox_mask(m, lambda p: Vector((p.x, p.y - .16, p.z + .66)) , .92, 'head', True, 10, 9)
    # 火身：扭轉的焰體，外層魂色、內芯白
    def tw(p, u, v): a = v * 1.4; return Vector((p.x * Cc(a) - p.y * S(a) + .05 * S(v * 5), p.x * S(a) + p.y * Cc(a) + .16 * v * v, p.z))
    m.lathe([(.10, .06), (.25, .13), (.33, .26), (.31, .42), (.25, .58), (.27, .74), (.20, .92), (.09, 1.08), (.001, 1.26)], 9, center=(0, .10, 0), rib=.16, ribn=5, fn=tw, region='flame', col=mix(P['cyan'], P['blue'], .3), glow=lambda p, uv: .92 - .5 * uv[1], flut=lambda p, uv: .15 + .6 * uv[1] ** 2, bone=lambda p: {'body': 1 - smooth(.4, .8, p.z), 'head': smooth(.4, .8, p.z)}, close=(True, False))
    # 頸毛：一圈往後的焰舌
    for k in range(7):
        a = math.pi * (.02 + k / 6 * .96); d = Vector((Cc(a), S(a) * .5 + .2, 0)); b = Vector((Cc(a) * .30, .02 + S(a) * .12, .50 + .08 * S(a * 2)))
        m.tube([b, b + d * .14 + Vector((0, .05, -.05)), b + d * .27 + Vector((0, .12, .02 + .05 * S(k * 2))), b + d * .34 + Vector((0, .2, .14))], [.075, .08, .045, .003], 4, flat=.55, col=mix(P['blue'], P['cyan'], k % 2), glow=.62, flut=lambda p, uv: uv[1] * .9, region='flame', bone='head')
    # 火尾：S 形一束，尾尖分岔
    for dx, L, w, ph in ((0, 1.0, .13, 0), (.10, .78, .085, .6), (-.11, .7, .08, 1.2)):
        pts = [(dx * t * 2 + .07 * S(t * 5 + ph), .22 + .52 * t * L, .24 + .62 * L * t ** 1.5 + .05 * S(t * 6 + ph)) for t in [i / 6 for i in range(7)]]
        m.tube(pts, lambda t: w * (.55 + 1.1 * S(math.pi * min(1, t * .85 + .1))) * (1 - t ** 3) + .003, 5, flat=.8, col=lambda p, uv: mix(P['blue'], P['cyan'], uv[1]), glow=lambda p, uv: .55 + .42 * uv[1], flut=lambda p, uv: uv[1], region='flame', bone=lambda p: {'tail': smooth(.2, .45, p.y), 'body': 1 - smooth(.2, .45, p.y)})
    for sx, b in ((-1, 'legL'), (1, 'legR')): m.tube([(sx * .16, -.02, .24), (sx * .19, -.09, .12), (sx * .17, -.14, .01)], [.075, .06, .035], 4, col=P['cyan'], glow=.75, region='flame', bone=b, flut=.12)
    from export import Rig
    rig = Rig(dict(root=((0, 0, 0), None), body=((0, .05, .2), 'root'), head=((0, 0, .55), 'body'), tail=((0, .2, .28), 'body'), legL=((-.16, 0, .22), 'body'), legR=((.16, 0, .22), 'body')))
    def idle(t): return dict(root=dict(t=(0, 0, .04 + .04 * sn(t))), head=dict(r=(5 * sn(t, 1, .15), 9 * sn(t, 1, .5), 12 * sn(t, 1, .1))), tail=dict(r=(9 * sn(t, 2, .1), 0, 22 * sn(t))), body=dict(r=(3 * sn(t, 1, .3), 0, 0)))
    def walk(t): h = max(0, sn(t)); return dict(root=dict(t=(0, 0, .05 + .17 * h)), body=dict(r=(14 + 13 * sn(t, 1, .3), 0, 0)), head=dict(r=(-10 - 11 * sn(t, 1, .22), 5 * sn(t, 1), 0)), tail=dict(r=(-24 + 25 * sn(t, 1, .55), 0, 10 * sn(t, 1, .2))), legL=dict(r=(-48 * sn(t, 1, .2), 0, 0)), legR=dict(r=(-48 * sn(t, 1, .1), 0, 0)))
    def atk(t): a = key(t, [(0, 0), (.27, -30), (.45, 28), (.62, 12), (1, 0)]); z = key(t, [(0, 0), (.27, .10), (.45, .16), (.7, 0), (1, 0)]); return dict(root=dict(t=(0, key(t, [(0, 0), (.27, .10), (.45, -.10), (1, 0)]), z)), body=dict(r=(a * .6, 0, 0)), head=dict(r=(a, 0, 0), s=key(t, [(0, 1), (.27, .92), (.45, 1.14), (1, 1)])), tail=dict(r=(key(t, [(0, 0), (.27, 58), (.45, -26), (1, 0)]), 0, 0), s=key(t, [(0, 1), (.27, 1.25), (.5, .8), (1, 1)])))
    def hit(t): k = key(t, [(0, 0), (.3, 1), (1, 0)]); return dict(body=dict(r=(-26 * k, 0, 0)), head=dict(r=(-16 * k, 14 * k, 0)), tail=dict(r=(-30 * k, 0, 0)))
    def die(t): k = ease(t); return dict(body=dict(s=1 - .5 * k), head=dict(r=(40 * k, 0, 0)))
    def rise(t): q = key(t, [(0, .4), (.4, 1.3), (.7, .92), (1, 1)]); return dict(root=dict(t=(0, 0, key(t, [(0, 0), (.45, .3), (.8, .02), (1, .04)]))), body=dict(s=(1 / math.sqrt(q), 1 / math.sqrt(q), q), r=(0, 0, key(t, [(0, 300), (.55, 0), (1, 0)]))), tail=dict(s=key(t, [(0, .3), (.5, 1.3), (1, 1)])))
    return m, rig, dict(idle=(12, 1.7, 1, idle), walk=(12, .50, 1, walk), atk=(12, .44, 0, atk), hit=(5, .3, 0, hit), die=(5, .4, 0, die), rise=(10, .55, 0, rise))

def fox_l():
    m = Mesh(12); FUR = mix(WHITE, P['blue'], .16)
    # 修長身體：胸深腰細
    sp = [(0, -.36, .74), (0, -.24, .70), (0, -.08, .685), (0, .08, .70), (0, .22, .71), (0, .32, .67)]
    m.tube(sp, [.075, .145, .128, .092, .125, .07], 9, flat=1.25, col=lambda p, uv: mix(FUR, P['blue'], .35 * smooth(.62, .8, p.z)), glow=.07, region='fur', bone=lambda p: {'chest': 1 - smooth(-.1, .15, p.y), 'hip': smooth(-.1, .15, p.y)})
    m.tube([(0, -.30, .76), (0, -.40, .90), (0, -.46, 1.03)], [.115, .085, .075], 8, col=FUR, region='fur', glow=.08, bone=lambda p: {'chest': 1 - smooth(.78, .95, p.z), 'head': smooth(.78, .95, p.z)})
    fox_mask(m, lambda p: Vector((p.x, p.y * 1.25 - .47, p.z * .92 + 1.10)), .36, 'head', True)
    # 頸圈火鬃
    for k in range(9):
        a = -.35 + k / 8 * (math.pi + .7); b = Vector((Cc(a) * .10, -.36 + .05 * S(a), .90 + .09 * S(a))); d = Vector((Cc(a) * .5, .55, .12 + .6 * max(0, S(a)))); L = .24 + .08 * S(k * 2.4)
        m.tube([b, b + d * L * .5 + Vector((0, 0, .02)), b + d * L, b + d * L * 1.35 + Vector((0, 0, .07))], [.035, .048, .026, .002], 4, flat=.5, col=mix(P['cyan'], WHITE, .4), glow=.72, flut=lambda p, uv: uv[1] * .8, region='flame', bone='head')
    # 四肢：細長、腳踝帶火
    for sx, y, up, lo, z0 in ((-1, -.26, 'fl', 'fl2', .66), (1, -.26, 'fr', 'fr2', .66), (-1, .24, 'bl', 'bl2', .66), (1, .24, 'br', 'br2', .66)):
        bk = y > 0; kn = (sx * .085, y + (-.05 if bk else .035), .36); an = (sx * .08, y + (.09 if bk else -.0), .16); ft = (sx * .08, y - .02 + (.03 if bk else -.02), .025)
        m.tube([(sx * .075, y, z0), (sx * .095, y + (.02 if bk else 0), .52), kn, an, ft], [.075 if bk else .058, .062 if bk else .042,   .032, .021, .026], 5, col=lambda p, uv: mix(FUR, P['ink'], smooth(.55, .95, uv[1]) * .85), region='fur', glow=.05, bone=lambda p, up=up, lo=lo: {up: smooth(.30, .40, p.z), lo: 1 - smooth(.30, .40, p.z)})
        m.blob(.036, (ft[0], ft[1] - .025, .018), 0, (.9, 1.5, .55), col=P['ink'] * 1.5, bone=lo)
        for q in range(2): a = q * 2.6 + sx; m.tube([(ft[0], ft[1] + .01, .08), (ft[0] + .04 * Cc(a), ft[1] + .06, .13), (ft[0] + .05 * Cc(a), ft[1] + .13, .20)], [.022, .025, .002], 3, col=P['cyan'], glow=.85, flut=lambda p, uv: uv[1], region='flame', bone=lo)
    # 七條火尾，扇形展開，長短與弧度不同
    for k in range(7):
        a = (k - 3) / 3; L = 1.0 - .22 * abs(a) + .06 * S(k * 4); b = 'tail%d' % (k % 3)
        pts = [(a * (.05 + .62 * t ** 1.2) + .05 * S(t * 6 + k), .30 + .42 * t * L + .05 * t, .68 + L * (.72 * t ** 1.25) - .10 * S(t * 3.1) * (1 - abs(a) * .4) + .04 * S(t * 7 + k * 2)) for t in [i / 7 for i in range(8)]]
        m.tube(pts, lambda t: (.022 + .068 * S(math.pi * min(1, t * .80 + .06))) * (1 - t ** 4) + .001, 5, flat=.7, col=lambda p, uv: mix(FUR, P['cyan'], smooth(.3, .8, uv[1])), glow=lambda p, uv: .12 + .85 * smooth(.35, .9, uv[1]), flut=lambda p, uv: uv[1] ** 1.3, region='flame', bone=lambda p, b=b: {b: smooth(.28, .42, p.y), 'hip': 1 - smooth(.28, .42, p.y)})
    # 背脊火線、頸繩與鈴
    m.tube([(0, -.24, .865), (0, 0, .82), (0, .22, .865)], [.01, .018, .01], 4, col=P['cyan'], glow=.8, region='flame', bone=lambda p: {'chest': 1 - smooth(-.1, .15, p.y), 'hip': smooth(-.1, .15, p.y)})
    m.lathe([(.115, -.015), (.13, 0), (.115, .015)], 10, center=(0, -.36, .84), col=GOLD * .8, region='rope', bone='head', close=(False, False)); m.blob(.035, (0, -.49, .81), 1, col=GOLD, glow=.6, region='metal', bone='head')
    from export import Rig
    R = dict(root=((0, 0, 0), None), hip=((0, .2, .7), 'root'), chest=((0, .05, .7), 'hip'), head=((0, -.32, .82), 'chest')); 
    for k in range(3): R['tail%d' % k] = ((0, .3, .68), 'hip')
    for n, x, y, p in (('fl', -.08, -.26, 'chest'), ('fr', .08, -.26, 'chest'), ('bl', -.08, .24, 'hip'), ('br', .08, .24, 'hip')): R[n] = ((x, y, .64), p); R[n + '2'] = ((x, y, .36), n)
    rig = Rig(R)
    def tails(t, a, k=1): return {('tail%d' % i): dict(r=(a * .5 * sn(t, k, i * .21), 0, a * sn(t, k, i * .33))) for i in range(3)}
    def idle(t): return dict(chest=dict(r=(1.5 * sn(t), 0, 0)), head=dict(r=(4 * sn(t, 1, .2), 4 * sn(t, 1, .6), 10 * sn(t, 1, .1))), **tails(t, 9))
    def leg(t, p, a): s = sn(t, 1, p); return (a * s, 0, 0), (-abs(a) * .9 * max(0, sn(t, 1, p + .25)) * .9, 0, 0)
    def walk(t):
        d = dict(root=dict(t=(0, 0, .06 * max(0, sn(t, 1, .1)))), hip=dict(r=(9 * sn(t, 1, .05), 0, 0)), chest=dict(r=(-14 * sn(t, 1, .1), 0, 0)), head=dict(r=(9 * sn(t, 1, .1), 0, 0)), **tails(t, 12)); 
        for i in range(3): d['tail%d' % i]['r'] = (-26 + 10 * sn(t, 1, .4 + i * .1), 0, 9 * sn(t, 1, i * .33))
        for n, p in (('fl', .0), ('fr', .1), ('bl', .5), ('br', .6)): a, b = leg(t, p, 44); d[n] = dict(r=a); d[n + '2'] = dict(r=(-b[0] if n[0] == 'b' else b[0] * -1, 0, 0))
        return d
    def atk(t):
        k = key(t, [(0, 0), (.27, -1), (.45, 1), (.65, .5), (1, 0)]); d = dict(root=dict(t=(0, -.12 * max(0, k) + .07 * max(0, -k), .05 * max(0, k))), chest=dict(r=(-10 * max(0, -k) + 12 * max(0, k), 0, 0)), head=dict(r=(-22 * max(0, -k) + 24 * max(0, k), 0, 0)), fl=dict(r=(-26 * k, 0, 0)), fr=dict(r=(-18 * k, 0, 0)))
        for i in range(3): d['tail%d' % i] = dict(r=(32 * max(0, -k) - 34 * max(0, k) * -1 * .9, 0, (i - 1) * 16 * max(0, -k)), s=1 + .16 * max(0, k))
        return d
    def hit(t): k = key(t, [(0, 0), (.3, 1), (1, 0)]); return dict(hip=dict(r=(-7 * k, 0, 0)), head=dict(r=(-20 * k, 0, 15 * k)))
    def die(t): k = ease(t); return dict(root=dict(s=1 - .5 * k))
    def rise(t): d = tails(t, 20); d['root'] = dict(t=(0, 0, key(t, [(0, .1), (.35, .4), (.6, 0), (1, 0)])), s=key(t, [(0, .5), (.35, 1.1), (.6, .97), (1, 1)])); d['chest'] = dict(r=(key(t, [(0, 20), (.4, -20), (.7, 4), (1, 0)]), 0, 0)); d['head'] = dict(r=(key(t, [(0, 40), (.5, -20), (1, 0)]), 0, 0)); return d
    return m, rig, tilt(dict(idle=(12, 2.2, 1, idle), walk=(14, .56, 1, walk), atk=(12, .48, 0, atk), hit=(5, .3, 0, hit), die=(5, .4, 0, die), rise=(12, .7, 0, rise)), head=(-10, 1.16))

# ---------- 石獅 ----------
def lion_face(m, c, r, bone, big):
    x, y, z = c; k = r / .3
    m.slab((.40 * k, .22 * k, .20 * k), (x, y - .24 * k, z - .07 * k), taper=(.86, .8), bevel=.3, jitter=.008, lo=not big, col=STONE * 1.05, region='stone', bone=bone)                    # 吻
    m.slab((.15 * k, .10 * k, .10 * k), (x, y - .37 * k, z + .02 * k), taper=(.7, .7), bevel=.3, lo=True, col=STONE * .75, region='stone', bone=bone)                                          # 鼻
    m.slab((.34 * k, .20 * k, .085 * k), (x, y - .22 * k, z - .215 * k), taper=(1.1, 1.1), bevel=.3, lo=True, col=STONE * .85, region='stone', bone='jaw')                                      # 下顎
    for sx in (-1, 1):
        m.add([Vector((x + sx * .13 * k, y - .335 * k, z - .15 * k)), Vector((x + sx * .175 * k, y - .30 * k, z - .15 * k)), Vector((x + sx * .15 * k, y - .28 * k, z - .15 * k)), Vector((x + sx * .16 * k, y - .345 * k, z - .245 * k))], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], None, col=WHITE, glow=.25, bone=bone)
        m.blob(.048 * k, (x + sx * .145 * k, y - .235 * k, z + .115 * k), 0, (1.15, .8, .9), col=WHITE, glow=1, bone=bone)
        m.tube([(x + sx * .05 * k, y - .30 * k, z + .115 * k), (x + sx * .15 * k, y - .30 * k, z + .20 * k), (x + sx * .28 * k, y - .17 * k, z + .20 * k)], [.03 * k, .055 * k, .02 * k], 5 if big else 3, col=STONE * 1.15, region='stone', bone=bone)   # 眉
def lion_s():
    m = Mesh(21); sc = lambda p, uv: STONE * (.75 + .35 * smooth(0, .8, p.z))
    m.blob(.36, (0, .12, .36), 2, (.95, 1.12, .86), amp=.16, freq=1.7, col=sc, glow=.60, region='crack', bone='body', sharp=32)
    m.blob(.325, (0, -.20, .60), 2, (1.05, .92, .95), amp=.10, freq=2.0, col=sc, glow=.60, region='crack', bone='head', sharp=32)
    lion_face(m, (0, -.26, .60), .30, 'head', False)
    for k in range(8):   # 捲雲鬃：大小錯落，不對稱
        a = -.5 + k / 7 * (math.pi + 1.0); r = .30 + .02 * S(k * 3); q = .135 + .03 * S(k * 2.2); sg = 1 if k % 2 else -1; M = eul((74, 0, 0))
        m.cloud((Cc(a) * r * 1.05, -.16 + .05 * S(k), .63 + S(a) * r), q, 1.15 * sg, .050, lambda p, a=a: Matrix.Rotation(a, 3, 'Y').inverted() @ (M @ p), seg=6, col=lambda p, uv: mix(STONE * 1.15, P['cyan'], .25 * uv[1]), glow=lambda p, uv: .10 + .25 * uv[1], region='stone', bone='head', cap=False)
    for sx, y, b in ((-1, -.16, 'fl'), (1, -.16, 'fr'), (-1, .34, 'bl'), (1, .34, 'br')):
        m.tube([(sx * .21, y, .34), (sx * .245, y - .01, .19), (sx * .235, y - .03, .05)], [.115, .10, .105], 5, cap=False, col=STONE * .85, region='stone', bone=b); m.slab((.21, .26, .10), (sx * .235, y - .075, .05), taper=(.8, .75), bevel=.3, jitter=.01, lo=True, col=STONE * .95, region='stone', bone=b)
    m.cloud((0, .50, .56), .19, 1.3, .062, lambda p: eul((90, 0, 90)) @ p, seg=7, col=STONE * 1.15, glow=.15, region='stone', bone='tail'); m.tube([(0, .42, .38), (0, .54, .42), (0, .56, .52)], .055, 3, cap=False, col=STONE, region='stone', bone='tail')
    m.blob(.21, (.05, .16, .60), 0, (1.1, 1.25, .34), amp=.5, freq=2.5, col=MOSS, region='moss', glow=.05, bone='body')
    from export import Rig
    rig = Rig(dict(root=((0, 0, 0), None), body=((0, .1, .3), 'root'), head=((0, -.08, .52), 'body'), jaw=((0, -.32, .42), 'head'), tail=((0, .42, .4), 'body'), fl=((-.21, -.16, .34), 'root'), fr=((.21, -.16, .34), 'root'), bl=((-.21, .34, .34), 'root'), br=((.21, .34, .34), 'root')))
    def idle(t): return dict(body=dict(s=(1 + .012 * sn(t), 1, 1 + .025 * sn(t))), head=dict(r=(3 * sn(t, 1, .2), 6 * sn(t, 1, .4), 7 * sn(t, 1, .1))), jaw=dict(r=(4 + 4 * sn(t, 2), 0, 0)), tail=dict(r=(0, 0, 14 * sn(t, 2))))
    def walk(t): h = abs(sn(t)); d = dict(root=dict(t=(0, 0, .09 * h)), body=dict(r=(4 * sn(t, 2), 9 * sn(t), 5 * sn(t))), head=dict(r=(-6 * sn(t, 2, .2), -8 * sn(t), 0)), tail=dict(r=(0, 0, 18 * sn(t))));  d.update({n: dict(r=(38 * sn(t, 1, p), 0, 0), t=(0, 0, .06 * max(0, sn(t, 1, p + .25)))) for n, p in (('fl', 0), ('br', 0), ('fr', .5), ('bl', .5))}); return d
    def atk(t): y = key(t, [(0, 0), (.27, .16), (.45, -.34), (.65, -.26), (1, 0)]); l = key(t, [(0, 0), (.27, -13), (.45, 22), (.6, 10), (1, 0)]); return dict(root=dict(t=(0, y, key(t, [(0, 0), (.27, 0), (.38, .12), (.5, 0), (1, 0)]))), body=dict(r=(l * .6, 0, 0)), head=dict(r=(l * 1.1, 0, 0)), jaw=dict(r=(key(t, [(0, 0), (.27, 24), (.5, 0), (1, 0)]), 0, 0)), fl=dict(r=(-l * 1.5, 0, 0)), fr=dict(r=(-l * 1.2, 0, 0)), bl=dict(r=(l, 0, 0)), br=dict(r=(l * 1.2, 0, 0)), tail=dict(r=(-l * 1.5, 0, 0)))
    def hit(t): k = key(t, [(0, 0), (.3, 1), (1, 0)]); return dict(root=dict(t=(0, .05 * k, 0)), body=dict(r=(-6 * k, 0, 0)), head=dict(r=(-12 * k, 12 * k, 0)))
    def die(t): k = ease(t); return dict(body=dict(s=1 - .3 * k, t=(0, 0, -.1 * k)), head=dict(r=(50 * k, 0, 0)))
    def rise(t): z = key(t, [(0, .7), (.42, 0), (.55, .07), (.7, 0), (1, 0)]); q = key(t, [(0, 1.1), (.4, 1.1), (.5, .78), (.72, 1.04), (1, 1)]); return dict(root=dict(t=(0, 0, z), s=(1 / math.sqrt(q), 1 / math.sqrt(q), q)), head=dict(r=(key(t, [(0, -20), (.45, 24), (.8, -8), (1, 0)]), 0, 0)))
    return m, rig, tilt(dict(idle=(12, 2.4, 1, idle), walk=(12, .62, 1, walk), atk=(12, .46, 0, atk), hit=(5, .3, 0, hit), die=(5, .4, 0, die), rise=(10, .55, 0, rise)), head=(-15, 1.10))

def lion_l():
    m = Mesh(22); sc = lambda p, uv: STONE * (.62 + .45 * smooth(0, 1.1, p.z))
    m.tube([(0, .46, .50), (0, .30, .54), (0, .05, .58), (0, -.16, .66), (0, -.28, .72)], [.17, .26, .255, .31, .22], 11, flat=1.02, fn=lambda q, t, u: q * (1 + .035 * noise.noise(q * 5)), col=sc, region='crack', bone=lambda p: {'chest': 1 - smooth(-.05, .2, p.y), 'hip': smooth(-.05, .2, p.y)}, sharp=30)
    m.blob(.265, (0, -.40, .90), 2, (1.02, .95, .98), amp=.10, freq=2, col=sc, region='stone', bone='head', sharp=30); lion_face(m, (0, -.45, .90), .30, 'head', True)
    # 捲雲鬃三層：外大內小，尾端翹
    for ring, (n, r, q, yy, w) in enumerate(((7, .30, .16, -.30, .055), (8, .41, .19, -.18, .062), (4, .40, .18, -.03, .058))):
        for k in range(n):
            a = -.75 + (k + .5 * (ring % 2)) / (n - 1 + .5 * (ring % 2)) * (math.pi + 1.5); sg = 1 if (k + ring) % 2 else -1; M = eul((80 - ring * 14, 0, 0))
            m.cloud((Cc(a) * r * .92, yy + .03 * S(k * 2.7), .86 + S(a) * r * (.95 if ring < 2 else .8)), q * (1 + .18 * S(k * 3.3 + ring)), 1.25 * sg, w, lambda p, a=a, M=M: Matrix.Rotation(a, 3, 'Y').inverted() @ (M @ p), seg=7, col=lambda p, uv: mix(STONE * 1.2, P['gold'], .18 * uv[1]), glow=lambda p, uv: .05 + .30 * uv[1] ** 2, region='stone', bone='head' if ring < 2 else 'chest', cap=False)
    for sx, y, b, b2, bk in ((-1, -.24, 'fl', 'fl2', 0), (1, -.24, 'fr', 'fr2', 0), (-1, .36, 'bl', 'bl2', 1), (1, .36, 'br', 'br2', 1)):
        m.tube([(sx * .20, y, .56), (sx * .27, y + (.03 if bk else 0), .40), (sx * .265, y + (.05 if bk else .01), .24), (sx * .26, y, .08)], [.15, .135, .10, .115], 6, cap=False, col=sc, region='stone', bone=lambda p, b=b, b2=b2: {b: smooth(.22, .34, p.z), b2: 1 - smooth(.22, .34, p.z)})
        m.slab((.25, .29, .12), (sx * .26, y - .05, .06), taper=(.82, .78), bevel=.28, jitter=.01, lo=True, col=STONE * .95, region='stone', bone=b2)
        for q in range(2): m.slab((.07, .10, .07), (sx * .26 + (q - .5) * .10, y - .20, .035), bevel=.3, taper=(.7, .8), lo=True, col=STONE * .7, region='stone', bone=b2)
        m.cloud((sx * .33, y + .02, .42), .085, 1.1 * sx, .026, lambda p: eul((0, 90, 0)) @ p, seg=5, col=STONE * 1.2, glow=.18, region='stone', bone=b, cap=False)
    m.cloud((0, .70, .80), .23, 1.4, .07, lambda p: eul((90, 0, 90)) @ p, seg=8, col=STONE * 1.15, glow=.12, region='stone', bone='tail'); m.tube([(0, .50, .55), (0, .66, .56), (0, .76, .66)], .07, 4, cap=False, col=STONE, region='stone', bone='tail')
    # 背上長青苔、壓著殘瓦、草
    m.blob(.25, (.04, .20, .775), 1, (.95, 1.35, .22), amp=.6, freq=2.4, col=MOSS * 1.1, region='moss', glow=.04, bone='hip')
    for k, (x, y, rz, rx) in enumerate(((-.10, .10, 14, -18), (.05, .14, -8, -12), (.16, .24, 25, -26), (-.03, .28, -20, -6), (-.15, .27, 50, -30))): m.slab((.19, .23, .035), (x, y, .82 + .02 * (k % 3) - abs(x) * .3), eul((rx, x * 120, rz)), bend=-.03, bevel=.18, jitter=.006, lo=True, col=mix(P['slate'], P['blue'], .15) * 1.7, region='tile', bone='hip')
    for k in range(4): a = k * 1.7; x, y = .12 * Cc(a) + .02, .22 + .17 * S(a); m.tube([(x, y, .82), (x + .03 * Cc(a), y, .92), (x + .09 * Cc(a), y + .03, .99)], [.010, .008, .001], 3, col=mix(P['cyan'], P['slate'], .4), glow=.2, flut=lambda p, uv: uv[1], bone='hip')
    m.lathe([(.27, -.03), (.30, 0), (.27, .03)], 14, center=(0, -.22, .70), fn=lambda p, u, v: Vector((p.x, p.y * .55, p.z + p.y * .9)), col=GOLD * .7, region='rope', bone='chest', close=(False, False)); m.blob(.075, (0, -.52, .56), 1, col=GOLD, glow=.65, region='metal', bone='chest')
    from export import Rig
    rig = Rig(dict(root=((0, 0, 0), None), hip=((0, .3, .5), 'root'), chest=((0, .05, .55), 'hip'), head=((0, -.22, .78), 'chest'), jaw=((0, -.50, .72), 'head'), tail=((0, .5, .55), 'hip'), fl=((-.2, -.24, .56), 'chest'), fr=((.2, -.24, .56), 'chest'), bl=((-.2, .36, .56), 'hip'), br=((.2, .36, .56), 'hip'), fl2=((-.26, -.24, .28), 'fl'), fr2=((.26, -.24, .28), 'fr'), bl2=((-.26, .4, .28), 'bl'), br2=((.26, .4, .28), 'br')))
    def idle(t): return dict(chest=dict(s=1 + .012 * sn(t)), head=dict(r=(2.5 * sn(t, 1, .2), 0, 7 * sn(t, 1, .1))), jaw=dict(r=(5 + 5 * sn(t, 1, .3), 0, 0)), tail=dict(r=(0, 0, 10 * sn(t))))
    def walk(t):
        h = abs(sn(t)); d = dict(root=dict(t=(0, 0, .045 * h)), hip=dict(r=(0, 4 * sn(t), 5 * sn(t))), chest=dict(r=(0, -5 * sn(t), -7 * sn(t))), head=dict(r=(3 * sn(t, 2), 0, 4 * sn(t))), tail=dict(r=(0, 0, 12 * sn(t, 1, .2))))
        for n, p in (('fl', 0), ('br', .08), ('fr', .5), ('bl', .58)): d[n] = dict(r=(26 * sn(t, 1, p), 0, 0)); d[n + '2'] = dict(r=(max(0, sn(t, 1, p + .25)) * (34 if n[0] == 'b' else -34) * -1, 0, 0))
        return d
    def atk(t):
        k = key(t, [(0, 0), (.28, 1), (.46, -1), (.62, -.7), (1, 0)]); u = max(0, k); s = max(0, -k)
        return dict(root=dict(t=(0, .08 * u - .22 * s, 0)), hip=dict(r=(-13 * u + 5 * s, 0, 0)), chest=dict(r=(-15 * u + 10 * s, 0, 0)), head=dict(r=(-10 * u + 16 * s, 0, 0)), jaw=dict(r=(28 * u, 0, 0)), fl=dict(r=(-46 * u + 12 * s, 0, 0)), fr=dict(r=(-38 * u + 10 * s, 0, 0)), fl2=dict(r=(34 * u, 0, 0)), fr2=dict(r=(30 * u, 0, 0)), tail=dict(r=(-24 * s, 0, 0)))
    def hit(t): k = key(t, [(0, 0), (.3, 1), (1, 0)]); return dict(head=dict(r=(-8 * k, 0, 9 * k)))
    def die(t): k = ease(t); return dict(root=dict(s=1 - .4 * k))
    def rise(t): z = key(t, [(0, .9), (.42, 0), (.52, .06), (.66, 0), (1, 0)]); q = key(t, [(0, 1.05), (.4, 1.05), (.5, .86), (.72, 1.03), (1, 1)]); return dict(root=dict(t=(0, 0, z), s=(1 / math.sqrt(q), 1 / math.sqrt(q), q)), head=dict(r=(key(t, [(0, -14), (.46, 24), (.75, -14), (1, 0)]), 0, 0)), jaw=dict(r=(key(t, [(0, 0), (.6, 0), (.8, 30), (1, 4)]), 0, 0)))
    return m, rig, tilt(dict(idle=(12, 2.8, 1, idle), walk=(14, .95, 1, walk), atk=(12, .52, 0, atk), hit=(5, .3, 0, hit), die=(5, .4, 0, die), rise=(12, .75, 0, rise)), head=(-27, 1.24))   # 大獅：臉再抬高、頭再大，俯視才是一張獅臉

# ---------- 夜鴉 ----------
FEA = mix(P['night'], P['slate'], .75) * 1.6
def feather(m, base, d, up, L, w, bone, g=.5, col=None, thick=.012, curve=.0, flut=.3):
    leaf(m, base, d, up, L, w, bone, col if col is not None else FEA, lambda p, uv: g * max(smooth(.5, 1, uv[1]), .8 * smooth(.3, .5, abs(uv[0] - .5))), flut=flut, curve=curve)
def crow_s():
    m = Mesh(31)
    m.tube([(0, -.30, .02), (0, -.16, .03), (0, .04, 0), (0, .22, 0), (0, .34, .02)], [.035, .115, .135, .085, .02], 6, flat=.85, col=FEA, region='feather', bone='body')
    m.blob(.125, (0, -.30, .08), 1, (1, 1.05, .95), amp=.12, col=FEA * 1.1, region='feather', bone='head')
    m.tube([(0, -.38, .08), (.0, -.50, .07), (.005, -.60, .0)], [.055, .035, .003], 5, flat=.8, col=mix(P['slate'], GOLD, .35), region='metal', bone='head', glow=.1)
    for sx in (-1, 1): m.blob(.032, (sx * .075, -.375, .125), 0, col=WHITE, glow=1, bone='head')
    for k in range(3): m.tube([(0, -.26 + k * .05, .16), (.02 * (k - 1), -.18 + k * .06, .25 + .02 * k), (.03 * (k - 1), -.06 + k * .07, .27)], [.02, .022, .002], 3, col=FEA, glow=.35, flut=lambda p, uv: uv[1] * .6, bone='head')
    # 三角大翅：內翅一片、外翅四根主羽，翅緣發光
    for sx, w1, w2 in ((-1, 'wl', 'wl2'), (1, 'wr', 'wr2')):
        o = [(0, -.14), (.24, -.20), (.36, -.06), (.36, .20), (.20, .30), (.05, .24)]
        m.plate([(sx * x, y) for x, y in o], .035, lambda p: Vector((p.x + sx * .07, p.y, p.z + .02 + .05 * abs(p.x))), bevel=.12, region='feather', col=FEA, glow=lambda p, uv: .75 * smooth(.62, 1, uv[1]), bone=w1, sharp=25)
        for k in range(4): a = -.42 + k * .36; feather(m, (sx * .39, -.10 + k * .085, .045), (sx * Cc(a), S(a), .02), (0, 0, 1), .40 - .035 * k, .125, w2, g=1.0, flut=.12)
        m.tube([(sx * .08, -.15, .04), (sx * .30, -.21, .06), (sx * .43, -.13, .06), (sx * .74, -.29, .06)], [.022, .026, .022, .004], 4, col=P['cyan'], glow=.85, bone=lambda p, w1=w1, w2=w2: {w1: 1.} if abs(p.x) < .40 else {w2: 1.})
    for k in range(3): a = (k - 1) * .42; feather(m, (0, .26, 0), (S(a), Cc(a), .02), (0, 0, 1), .34, .13, 'tail', g=.7, flut=.2)
    for sx in (-1, 1): m.tube([(sx * .05, .06, -.09), (sx * .06, .10, -.17), (sx * .06, .02, -.20)], [.014, .012, .006], 3, col=GOLD * .5, bone='body')
    from export import Rig
    rig = Rig(dict(root=((0, 0, 0), None), body=((0, 0, 0), 'root'), head=((0, -.22, .05), 'body'), tail=((0, .24, 0), 'body'), wl=((-.08, 0, .03), 'body'), wr=((.08, 0, .03), 'body'), wl2=((-.40, 0, .045), 'wl'), wr2=((.40, 0, .045), 'wr')))
    def flap(t, a, k=1, off=0): u = a * sn(t, k) + off; v = a * .9 * sn(t, k, -.17) + off * .5; return dict(wl=dict(r=(0, u, 0)), wr=dict(r=(0, -u, 0)), wl2=dict(r=(0, v, 0)), wr2=dict(r=(0, -v, 0)))
    def idle(t): return dict(root=dict(t=(0, 0, -.05 * sn(t, 2, .1))), head=dict(r=(6 * sn(t, 1, .2), 0, 14 * sn(t))), tail=dict(r=(6 * sn(t, 2, .2), 0, 0)), **flap(t, 34, 2, 6))
    def walk(t): return dict(root=dict(t=(0, 0, -.07 * sn(t, 1, .1))), body=dict(r=(8, 0, 0)), head=dict(r=(-8, 0, 0)), tail=dict(r=(9 * sn(t, 1, .3), 0, 0)), **flap(t, 44, 1, 8))
    def atk(t):  # 收翅俯衝再張開
        c = key(t, [(0, 0), (.18, -.6), (.36, 1), (.68, 1), (.86, -.4), (1, 0)]); f = max(0, c); o = max(0, -c)
        return dict(body=dict(r=(34 * f - 30 * o, 0, 0)), head=dict(r=(-16 * f, 0, 0)), wl=dict(r=(0, 30 * o - 8 * f, 52 * f)), wr=dict(r=(0, -30 * o + 8 * f, -52 * f)), wl2=dict(r=(0, 40 * o, 30 * f)), wr2=dict(r=(0, -40 * o, -30 * f)), tail=dict(r=(-10 * f, 0, 0), s=1 - .2 * f))
    def hit(t): k = key(t, [(0, 0), (.3, 1), (1, 0)]); return dict(body=dict(r=(-28 * k, 24 * k, 0)), **flap(t, 0, 1, 34 * k))
    def die(t): k = ease(t); return dict(body=dict(r=(60 * k, 90 * k, 0), s=1 - .3 * k), **flap(t, 0, 1, 40 * k))
    def rise(t): return dict(root=dict(t=(0, 0, key(t, [(0, 0), (.5, .45), (1, .5)])), r=(0, 0, key(t, [(0, 240), (.7, 0), (1, 0)]))), **flap(t, 55, 3, 10))
    return m, rig, tilt(dict(idle=(14, .95, 1, idle), walk=(10, .34, 1, walk), atk=(14, .48, 0, atk), hit=(5, .3, 0, hit), die=(6, .4, 0, die), rise=(12, .55, 0, rise)), head=(-8, 1.22))

def crow_l():
    m = Mesh(32)
    m.tube([(0, -.24, .06), (0, -.15, .04), (0, -.02, .02), (0, .12, .02), (0, .22, .04), (0, .28, .05)], [.05, .095, .115, .09, .05, .015], 8, flat=.9, col=FEA, region='feather', bone='body')
    m.tube([(0, -.20, .07), (0, -.28, .11), (0, -.34, .13), (0, -.40, .125)], [.075, .064, .066, .035], 7, col=FEA * 1.15, region='feather', bone='head')
    m.tube([(0, -.385, .135), (0, -.47, .13), (0, -.55, .075)], [.040, .028, .002], 6, flat=.9, col=mix(P['ink'], GOLD, .5), region='metal', bone='head', glow=.12); m.tube([(0, -.385, .11), (0, -.46, .10), (0, -.50, .08)], [.025, .017, .002], 4, flat=.6, col=P['ink'] * 2, bone='jaw')
    for sx in (-1, 1): m.blob(.018, (sx * .048, -.365, .152), 1, col=WHITE, glow=1, bone='head'); m.tube([(sx * .03, -.40, .172), (sx * .055, -.36, .180), (sx * .065, -.31, .168)], [.006, .012, .003], 4, col=GOLD, glow=.5, bone='head')
    for k in range(5): a = (k - 2) * .30; feather(m, (S(a) * .03, -.30 + .02 * abs(k - 2), .175), (S(a) * .7, .75, .66 - .1 * abs(k - 2)), (0, -1, 1), .17 - .02 * abs(k - 2), .045, 'head', g=.9, flut=.5)
    # 胸前與背上的覆羽
    for r in range(3):
        for k in range(3): x = (k - 1) * .065; feather(m, (x, -.12 + r * .085, .115 - .15 * x * x * 10 - r * .008), (x * 1.2, 1, .10), (0, 0, 1), .13, .075, 'body', g=.12, flut=.05)
    # 翅：骨臂 + 主羽 7、次羽 6、覆羽兩排
    for sx, w1, w2, w3 in ((-1, 'wl', 'wl2', 'wl3'), (1, 'wr', 'wr2', 'wr3')):
        m.tube([(sx * .07, -.10, .07), (sx * .18, -.17, .10), (sx * .30, -.20, .10), (sx * .40, -.17, .09), (sx * .47, -.20, .08)], [.035, .034, .026, .022, .008], 5, col=FEA * 1.2, region='feather', bone=lambda p, a=w1, b=w2, c=w3: {a: 1.} if abs(p.x) < .2 else {b: 1.} if abs(p.x) < .37 else {c: 1.})
        for k in range(7): a = -.78 + k * .245; feather(m, (sx * (.42 - .012 * k), -.18 + .028 * k, .078 - .003 * k), (sx * Cc(a), S(a), .03), (0, 0, 1), .50 - .028 * abs(k - 2.5), .090, w3 if k < 5 else w2, g=.95, curve=.10, flut=.25)
        for k in range(6): a = .95 + k * .10; feather(m, (sx * (.345 - .046 * k), -.09 + .012 * k, .070), (sx * Cc(a), S(a), 0), (0, 0, 1), .33 - .016 * k, .095, w2 if k < 4 else w1, g=.55, curve=.06, flut=.15)
        for k in range(7): a = .15 + k * .20; feather(m, (sx * (.42 - .05 * k), -.165 + .010 * k, .100), (sx * Cc(a), S(a), 0), (0, 0, 1), .19, .075, w3 if k < 1 else w2 if k < 5 else w1, g=.25, col=FEA * 1.25, flut=.05)
        m.tube([(sx * .09, -.125, .10), (sx * .20, -.195, .125), (sx * .31, -.222, .125), (sx * .47, -.215, .10)], [.006, .011, .010, .003], 4, col=GOLD, glow=.8, bone=lambda p, a=w1, b=w2, c=w3: {a: 1.} if abs(p.x) < .2 else {b: 1.} if abs(p.x) < .37 else {c: 1.})
    for k in range(7): a = (k - 3) * .20; feather(m, (S(a) * .03, .23, .04 - .004 * abs(k - 3)), (S(a), Cc(a), .05), (0, 0, 1), .42 - .03 * abs(k - 3), .085, 'tail', g=.7, curve=-.05, flut=.3)
    for sx in (-1, 1):
        m.tube([(sx * .05, .06, -.04), (sx * .06, .10, -.13), (sx * .06, .05, -.19)], [.028, .014, .010], 5, col=GOLD * .45, region='bark', bone='legs')
        for q in range(3): a = (q - 1) * .5; m.tube([(sx * .06, .05, -.19), (sx * .06 + S(a) * .05, .05 - Cc(a) * .05, -.21), (sx * .06 + S(a) * .07, .05 - Cc(a) * .08, -.235)], [.009, .008, .001], 3, col=GOLD * .6, bone='legs')
    m.sheet(lambda u, v: Vector(((u - .5) * .055 + .02, -.20 + .10 * v, -.02 - .19 * v)), 1, 4, region='talisman', col=P['paper'], glow=.25, flut=lambda p, uv: uv[1], bone='body')
    from export import Rig
    R = dict(root=((0, 0, 0), None), body=((0, 0, .03), 'root'), head=((0, -.20, .07), 'body'), jaw=((0, -.38, .11), 'head'), tail=((0, .22, .04), 'body'), legs=((0, .06, -.04), 'body'))
    for sx, a in ((-1, 'l'), (1, 'r')): R['w' + a] = ((sx * .07, -.08, .07), 'body'); R['w' + a + '2'] = ((sx * .20, -.17, .10), 'w' + a); R['w' + a + '3'] = ((sx * .38, -.18, .09), 'w' + a + '2')
    rig = Rig(R)
    def flap(t, a, k=1, off=0, sweep=0):
        d = {}
        for s, n in ((1, 'l'), (-1, 'r')):
            d['w' + n] = dict(r=(0, s * (a * sn(t, k) + off), s * sweep)); d['w' + n + '2'] = dict(r=(0, s * (a * .55 * sn(t, k, -.12) + off * .3), s * sweep * .6)); d['w' + n + '3'] = dict(r=(0, s * (a * .75 * sn(t, k, -.22)), s * sweep * .5))
        return d
    def idle(t): return dict(root=dict(t=(0, 0, -.035 * sn(t, 1, .08))), head=dict(r=(3 * sn(t, 1, .2), 0, 9 * sn(t))), tail=dict(r=(5 * sn(t, 1, .3), 0, 0)), legs=dict(r=(8 * sn(t), 0, 0)), **flap(t, 26, 1, 5))
    def walk(t): return dict(root=dict(t=(0, 0, -.05 * sn(t, 1, .08))), body=dict(r=(7, 0, 0)), legs=dict(r=(-35, 0, 0)), tail=dict(r=(6 * sn(t, 1, .3), 0, 0)), **flap(t, 34, 1, 6))
    def atk(t):
        c = key(t, [(0, 0), (.18, -.7), (.36, 1), (.68, 1), (.86, -.5), (1, 0)]); f = max(0, c); o = max(0, -c); d = flap(0, 0, 1, 34 * o - 6 * f, 36 * f); d.update(body=dict(r=(30 * f - 26 * o, 0, 0)), head=dict(r=(-14 * f, 0, 0)), jaw=dict(r=(26 * o, 0, 0)), legs=dict(r=(-50 * f, 0, 0)), tail=dict(s=1 - .25 * f)); return d
    def hit(t): k = key(t, [(0, 0), (.3, 1), (1, 0)]); return dict(body=dict(r=(-14 * k, 10 * k, 0)), **flap(0, 0, 1, 18 * k))
    def die(t): k = ease(t); return dict(root=dict(s=1 - .5 * k), **flap(0, 0, 1, 40 * k))
    def rise(t): return dict(root=dict(t=(0, 0, key(t, [(0, 0), (.5, .5), (1, .5)])), r=(0, 0, key(t, [(0, 200), (.7, 0), (1, 0)])), s=key(t, [(0, .5), (.5, 1.1), (1, 1)])), **flap(t, 40, 2, 10))
    return m, rig, tilt(dict(idle=(14, .85, 1, idle), walk=(12, .55, 1, walk), atk=(14, .52, 0, atk), hit=(5, .3, 0, hit), die=(6, .4, 0, die), rise=(12, .75, 0, rise)), head=(-8, 1.42))

# ---------- 鈴女 ----------
def bell_shape(m, c, r, bone, seg=8, g=.5, flut=0): m.lathe([(r * .25, r * .95), (r * .62, r * .75), (r * .74, r * .2), (r * .98, -r * .35), (r * 1.02, -r * .5), (r * .8, -r * .5)], seg, center=c, col=GOLD, glow=lambda p, uv: g * (.4 + .6 * (uv[1] > .5)), region='metal', bone=bone, close=(True, False), flut=flut)
def bell_s():
    m = Mesh(41); HAIR = P['ink'] * 1.3
    # 無腳白衣：下襬收成一縷煙
    def rob(p, u, v): k = 1 - v; return Vector((p.x + .10 * S(k * 3.4) * k * k, p.y + .22 * k * k, p.z + .03 * S(u * TAU * 3) * k))
    m.lathe([(.015, .02), (.10, .10), (.20, .20), (.27, .31), (.25, .43), (.19, .54), (.15, .61)], 12, rib=.10, ribn=6, fn=rob, region='cloth', col=lambda p, uv: mix(P['cyan'], WHITE, smooth(0, .6, uv[1])), glow=lambda p, uv: .62 - .48 * smooth(0, .6, uv[1]), flut=lambda p, uv: (1 - uv[1]) * .7, bone=lambda p: {'skirt': 1 - smooth(.28, .5, p.z), 'body': smooth(.28, .5, p.z)}, close=(False, True), sharp=60)
    m.blob(.235, (0, -.01, .80), 2, (1, .96, 1.0), amp=.04, col=WHITE, region='skin', glow=.06, bone='head')                                                             # 大頭
    # 頭髮：前髮剪齊、後髮長垂、額上白紙冠
    m.blob(.262, (0, .035, .835), 2, (1.0, .96, .95), amp=.05, fn=lambda p, n: Vector((p.x, max(p.y, -.12 - .5 * max(0, p.z)), p.z)), col=HAIR, region='fur', bone='head')
    for k in range(5): x = (k - 2) * .095; m.tube([(x, .20, .82), (x * 1.25, .27, .58), (x * 1.3 + .03 * S(k * 3), .34, .34 + .04 * (k % 2))], [.075, .06, .008], 4, flat=.5, col=HAIR, region='fur', flut=lambda p, uv: uv[1] * .7, bone='head')
    for sx in (-1, 1): m.tube([(sx * .205, -.09, .86), (sx * .235, -.12, .70), (sx * .20, -.14, .56)], [.04, .045, .012], 4, flat=.6, col=HAIR, region='fur', flut=lambda p, uv: uv[1] * .4, bone='head')
    m.plate([(-.09, 0), (.09, 0), (.0, .19)], .014, lambda p: Vector((p.x + .03, -.215 + .35 * p.y * .6 + p.z, 1.0 + p.y)), region='talisman', col=P['paper'], glow=.25, bone='head')
    for sx, h in ((-1, .026), (1, .020)): m.tube([(sx * .055, -.238, .775), (sx * .10, -.232, .762 + h * .4), (sx * .145, -.205, .785)], [.006, .016, .005], 4, col=P['blue'], glow=.95, bone='head')                                       # 瞇眼
    # 長袖：袖口闊、垂過衣襬
    for sx, b in ((-1, 'armL'), (1, 'armR')):
        m.sheet(lambda u, v, sx=sx: Vector((sx * (.13 + .30 * v + .02 * S(v * 5)), -.05 + (S(u * TAU) * (.055 + .09 * v)) - .10 * v, .56 - .12 * v + (Cc(u * TAU) * (.055 + .06 * v)) - (.30 * v * v * (1 if Cc(u * TAU) < 0 else .0)))), 8, 5, region='cloth', col=lambda p, uv: mix(WHITE, P['cyan'], .75 * smooth(.6, 1, uv[1])), glow=lambda p, uv: .08 + .45 * smooth(.75, 1, uv[1]), flut=lambda p, uv: uv[1] ** 2 * .8, bone=b, sharp=70)
    m.tube([(.42, -.17, .50), (.47, -.24, .56), (.50, -.28, .66)], [.02, .018, .012], 4, col=WOOD, region='wood', bone='armR'); bell_shape(m, (.51, -.29, .73), .085, 'armR', 8, .8)
    m.lathe([(.185, .50), (.20, .53), (.185, .57)], 12, col=P['blue'] * .8, region='cloth', glow=.15, bone='body', close=(False, False))
    from export import Rig
    rig = Rig(dict(root=((0, 0, 0), None), body=((0, 0, .5), 'root'), skirt=((0, 0, .45), 'body'), head=((0, 0, .62), 'body'), armL=((-.14, -.03, .56), 'body'), armR=((.14, -.03, .56), 'body')))
    def idle(t): return dict(root=dict(t=(0, 0, .10 + .05 * sn(t))), head=dict(r=(3 * sn(t, 1, .2), 7 * sn(t, 1, .1), 0)), skirt=dict(r=(-6 * sn(t, 1, .3), 5 * sn(t), 0)), armL=dict(r=(6 * sn(t, 1, .2), -8 - 6 * sn(t), 0)), armR=dict(r=(-14 + 8 * sn(t, 2), 8 + 5 * sn(t), 0)))
    def walk(t): return dict(root=dict(t=(0, 0, .13 + .05 * sn(t))), body=dict(r=(17, 5 * sn(t), 0)), skirt=dict(r=(-30 + 6 * sn(t, 1, .2), 6 * sn(t, 1, .1), 0)), head=dict(r=(-10, 0, 0)), armL=dict(r=(-24 + 7 * sn(t), -14, 24)), armR=dict(r=(-26 - 7 * sn(t), 14, -24)))
    def atk(t): a = key(t, [(0, 0), (.25, 1), (.45, -1), (.6, .5), (.75, -.4), (1, 0)]); return dict(root=dict(t=(0, 0, .10 + .06 * max(0, a)), r=(0, 0, key(t, [(0, 0), (.25, -30), (.5, 40), (1, 0)]))), body=dict(r=(-8 * a, 0, 0)), armR=dict(r=(-70 * abs(a), 30 * a, 0)), armL=dict(r=(0, -50 * abs(a), 0)), head=dict(r=(8 * a, 10 * a, 0)), skirt=dict(r=(0, 0, key(t, [(0, 0), (.3, 20), (.6, -30), (1, 0)]))))
    def hit(t): k = key(t, [(0, 0), (.3, 1), (1, 0)]); return dict(root=dict(t=(0, 0, .1)), body=dict(r=(-24 * k, 0, 0)), head=dict(r=(-14 * k, 8 * k, 0)))
    def die(t): k = ease(t); return dict(root=dict(s=1 - .5 * k), body=dict(r=(40 * k, 0, 0)))
    def rise(t): return dict(root=dict(t=(0, 0, key(t, [(0, -.1), (.5, .3), (1, .1)])), r=(0, 0, key(t, [(0, 400), (.75, 0), (1, 0)]))), armL=dict(r=(0, -key(t, [(0, 0), (.5, 60), (1, 8)]), 0)), armR=dict(r=(0, key(t, [(0, 0), (.5, 60), (1, 8)]), 0)))
    return m, rig, tilt(dict(idle=(12, 2.0, 1, idle), walk=(10, .8, 1, walk), atk=(14, .55, 0, atk), hit=(5, .3, 0, hit), die=(5, .4, 0, die), rise=(12, .6, 0, rise)), head=(-14, 1.0))

def bell_l():
    m = Mesh(42); HAIR = P['ink'] * 1.3
    def rob(p, u, v): k = 1 - v; return Vector((p.x + .07 * S(k * 3.6) * k * k, p.y + .20 * k * k, p.z + .035 * S(u * TAU * 4 + 1) * k))
    for (a, b, c0, g, w) in ((1.0, 0, WHITE, .10, 0), (1.18, .16, mix(P['blue'], WHITE, .25), .22, 1), (1.30, .30, mix(P['cyan'], WHITE, .1), .35, 2)):   # 三層裙，外短內長
        m.lathe([(.02 + b * .55, .02 + b), (.11 + b * .4, .12 + b * .9), (.20 * a, .26 + b * .65), (.215 * a, .42 + b * .3), (.165 * a, .60 + b * .1), (.115, .76)], 13, rib=.09, ribn=7 + w, fn=rob, region='cloth', col=lambda p, uv, c0=c0: mix(P['cyan'], c0, smooth(0, .4, uv[1])), glow=lambda p, uv, g=g: g + .4 * (1 - smooth(0, .4, uv[1])), flut=lambda p, uv: (1 - uv[1]) * .6, bone=lambda p: {'skirt': 1 - smooth(.35, .62, p.z), 'body': smooth(.35, .62, p.z)}, close=(False, False), sharp=60)
    m.tube([(0, 0, .72), (0, -.005, .84), (0, 0, .93), (0, 0, .97)], [.11, .125, .06, .045], 10, flat=.75, col=WHITE, region='cloth', bone='body')
    m.blob(.115, (0, -.01, 1.07), 2, (.92, .92, 1.08), col=WHITE, region='skin', glow=.05, bone='head'); m.blob(.13, (0, .025, 1.10), 2, (1, .95, 1.0), fn=lambda p, n: Vector((p.x, max(p.y, -.05 - .4 * max(0, p.z)), p.z)), col=HAIR, region='fur', bone='head')
    for sx in (-1, 1): m.tube([(sx * .022, -.116, 1.062), (sx * .045, -.112, 1.052), (sx * .068, -.098, 1.066)], [.003, .008, .003], 4, col=P['blue'], glow=1, bone='head')
    for k in range(7): x = (k - 3) * .042; m.tube([(x, .11, 1.10), (x * 1.5, .19, .84), (x * 2.0 + .02 * S(k * 2), .27, .55), (x * 2.1, .34, .32 + .05 * (k % 3))], [.035, .038, .032, .003], 4, flat=.5, col=HAIR, region='fur', flut=lambda p, uv: uv[1] * .8, bone='head')
    # 頭飾：扇形冠、垂珠、左右髮簪長短不一
    for k in range(7): a = (k - 3) * .36; L = .26 - .03 * abs(k - 3); m.tube([(S(a) * .09, .0, 1.17 + Cc(a) * .02), (S(a) * (.09 + L * .6), .01, 1.17 + Cc(a) * L * .75), (S(a) * (.09 + L * .95), .03, 1.17 + Cc(a) * L)], [.010, .015, .003], 4, col=GOLD, glow=.45, region='metal', bone='head'); m.blob(.021, (S(a) * (.09 + L * .97), .03, 1.18 + Cc(a) * L), 0, col=WHITE, glow=.9, bone='head')
    for sx, L in ((-1, .26), (1, .19)):
        m.tube([(sx * .10, -.03, 1.15), (sx * .24, -.02, 1.19)], .008, 4, col=GOLD, glow=.3, region='metal', bone='head')
        for q in range(3): m.tube([(sx * (.17 + q * .032), -.02, 1.17), (sx * (.175 + q * .032), -.03, 1.17 - L * (.6 + .2 * q))], [.004, .008], 3, col=P['cyan'], glow=.6, flut=lambda p, uv: uv[1], bone='head')
    # 四重長袖
    for sx, b in ((-1, 'armL'), (1, 'armR')):
        for q, (r, L, c0) in enumerate(((.038, .52, WHITE), (.062, .46, mix(P['blue'], WHITE, .3)), (.085, .38, mix(P['cyan'], WHITE, .15)))):
            m.sheet(lambda u, v, sx=sx, r=r, L=L: Vector((sx * (.11 + L * .82 * v), -.03 - .10 * v + S(u * TAU) * r * (.75 + .9 * v), .86 - .10 * v + .06 * S(v * 3) + Cc(u * TAU) * r * (.75 + .7 * v) - (.42 * v ** 2 * max(0, -Cc(u * TAU))))), 7, 4, region='cloth', col=lambda p, uv, c0=c0: mix(c0, P['cyan'], .6 * smooth(.7, 1, uv[1])), glow=lambda p, uv, q=q: .07 + .1 * q + .4 * smooth(.8, 1, uv[1]), flut=lambda p, uv: uv[1] ** 2 * .7, bone=b, sharp=70)
    # 帶與環身鈴鐺（ring 骨繞圈）
    m.lathe([(.135, .70), (.15, .73), (.14, .79)], 14, col=GOLD * .8, region='cloth', glow=.2, bone='body', close=(False, False))
    for k in range(8):
        a = k / 8 * TAU; r = .46; z = .62 + .10 * S(a * 2); bell_shape(m, (Cc(a) * r, S(a) * r, z), .052 if k % 2 else .068, 'ring', 5, .85); m.tube([(Cc(a) * r, S(a) * r, z + .05), (Cc(a) * r * 1.02, S(a) * r * 1.02, z + .10)], .006, 3, col=P['blood'] * 0 + GOLD, bone='ring')
    m.tube([(Cc(i / 24 * TAU) * .46, S(i / 24 * TAU) * .46, .72 + .10 * S(i / 24 * TAU * 2)) for i in range(0, 25, 2)], .008, 3, col=P['cyan'], glow=.7, region='rope', bone='ring', cap=False)
    from export import Rig
    rig = Rig(dict(root=((0, 0, 0), None), body=((0, 0, .7), 'root'), skirt=((0, 0, .6), 'body'), head=((0, 0, .95), 'body'), armL=((-.11, -.02, .88), 'body'), armR=((.11, -.02, .88), 'body'), ring=((0, .24, 1.02), 'body')))
    def idle(t): return dict(root=dict(t=(0, 0, .06 + .03 * sn(t))), ring=dict(r=(0, 60 * t, 0), t=(0, 0, .02 * sn(t, 1, .5))), head=dict(r=(2 * sn(t, 1, .2), 4 * sn(t, 1, .1), 0)), skirt=dict(r=(-3 * sn(t, 1, .3), 3 * sn(t), 0)), armL=dict(r=(4 * sn(t, 1, .2), -10 - 6 * sn(t), 0)), armR=dict(r=(4 * sn(t, 1, .4), 10 + 6 * sn(t, 1, .1), 0)))
    def walk(t): return dict(root=dict(t=(0, 0, .09 + .03 * sn(t))), ring=dict(r=(0, 60 * t, 0)), body=dict(r=(10, 0, 0)), skirt=dict(r=(-18 + 4 * sn(t), 3 * sn(t, 1, .2), 0)), head=dict(r=(-6, 0, 0)), armL=dict(r=(-10, -12, 26 + 5 * sn(t))), armR=dict(r=(-10, 12, -26 - 5 * sn(t))))
    def atk(t): a = key(t, [(0, 0), (.27, 1), (.46, -1), (.65, -.5), (1, 0)]); return dict(root=dict(t=(0, 0, .06 + .06 * abs(a)), r=(0, 0, key(t, [(0, 0), (.27, -40), (.55, 40), (1, 0)]))), ring=dict(r=(0, key(t, [(0, 0), (.27, -25), (.5, 60), (1, 60)]), 0), s=key(t, [(0, 1), (.27, .85), (.48, 1.3), (1, 1)])), armL=dict(r=(0, -10 + 62 * -abs(a), 0)), armR=dict(r=(0, 10 + 62 * abs(a), 0)), head=dict(r=(10 * a, 0, 0)))
    def hit(t): k = key(t, [(0, 0), (.3, 1), (1, 0)]); return dict(root=dict(t=(0, 0, .06)), body=dict(r=(-12 * k, 0, 0)))
    def die(t): k = ease(t); return dict(root=dict(s=1 - .5 * k))
    def rise(t): return dict(root=dict(t=(0, 0, key(t, [(0, -.1), (.5, .3), (1, .06)])), r=(0, 0, key(t, [(0, 380), (.75, 0), (1, 0)])), s=key(t, [(0, .5), (.5, 1.08), (1, 1)])), ring=dict(s=key(t, [(0, .2), (.6, 1.4), (1, 1)])))
    return m, rig, tilt(dict(idle=(14, 2.4, 1, idle), walk=(12, 1.2, 1, walk), atk=(14, .6, 0, atk), hit=(5, .3, 0, hit), die=(5, .4, 0, die), rise=(12, .75, 0, rise)), head=(-12, 1.22))

ALL = dict(lantern_s=lantern_s, lantern_l=lantern_l, fox_s=fox_s, fox_l=fox_l, lion_s=lion_s, lion_l=lion_l, crow_s=crow_s, crow_l=crow_l, bell_s=bell_s, bell_l=bell_l)
import spirits
HEAD_TILT = dict(lion_s=(-15, 1.10), lion_l=(-15, 1.12), crow_s=(-8, 1.22), crow_l=(-8, 1.42), bell_s=(-14, 1.0), bell_l=(-12, 1.22))
def atk_of(MV, n):
    c = MV.ATK[n](); h = HEAD_TILT.get(n); return tilt(dict(atk=c), head=h)['atk'] if h else c
def _wrap(o, f):
    def g():
        import moves_ally as MV; r = o(); q = f(); q = q if isinstance(q, tuple) else (q,)   # 外型換成雕塑版；骨架與動作可個別覆寫
        return q[0], q[1] if len(q) > 1 and q[1] else r[1], {**r[2], **(q[2] if len(q) > 2 else {}), 'atk': atk_of(MV, f.__name__), **({'rise': MV.rise_small(r[2]['rise'][3])} if f.__name__.endswith('_s') else {})}, f.opt
    return g
for _n, _f in spirits.SC.items(): ALL[_n] = _wrap(ALL[_n], _f)
