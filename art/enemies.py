# 六種枯木傀儡：怨墨附身，裂縫透血朱。小怪直徑約 1（執行時依 r 縮放），面向 -Y。
import math
from mathutils import Vector, Euler, Matrix
from lib import *
from allies import S, Cc, sn, key, ease, eul
BARK = mix(P['ink'], P['slate'], .45) * 1.35; INK = P['ink'] * 1.2; RED = P['blood']; VIO = P['poison']; RAG = mix(P['ink'], P['poison'], .16) * 1.5; BONEW = mix(P['fog'], P['moon'], .55) * .8; STEEL = mix(P['slate'], P['moon'], .35)
def limb(m, pts, r, bone, seg=4, glow=.55, col=BARK, tw=.8): return m.tube(pts, r, seg, twist=tw, cap=False, col=col, glow=glow, region='bark', bone=bone, tone=.35, sharp=28)
def twig(m, a, b, r, bone, bend=(0, 0, 0)): a, b = Vector(a), Vector(b); return m.tube([a, (a + b) / 2 + Vector(bend), b], [r, r * .7, .002], 3, cap=False, col=BARK * .9, glow=.35, region='bark', bone=bone, sharp=30)
def eyes(m, pts, r, bone='head'):
    for p in pts: m.blob(r, p, 0, (1.2, .7, .8), col=RED, glow=1, bone=bone)
RIG = dict(root=((0, 0, 0), None), hip=((0, 0, .62), 'root'), torso=((0, 0, .68), 'hip'), head=((0, 0, 1.12), 'torso'), armL=((-.17, 0, 1.03), 'torso'), armR=((.17, 0, 1.03), 'torso'), legL=((-.09, 0, .60), 'hip'), legR=((.09, 0, .60), 'hip'))
def biped_clips(lean=16, stride=36, armA=(26, 0, -14), wdur=.62, bob=.05, atk=None, idle_y=0, hdur=.3):
    ax, ay, az = armA
    def base(k=1): return dict(torso=dict(r=(lean * k, 0, 0)), head=dict(r=(-lean * .6 * k, 0, 0)), armL=dict(r=(-ax, -ay, az)), armR=dict(r=(-ax, ay, -az)))
    def add(d, n, r=(0, 0, 0), t=None):
        o = d.setdefault(n, {}); a = o.get('r', (0, 0, 0)); o['r'] = tuple(x + y for x, y in zip(a, r));
        if t: o['t'] = tuple(x + y for x, y in zip(o.get('t', (0, 0, 0)), t))
        return d
    def idle(t): d = base(.7); add(d, 'torso', (3 * sn(t), 3 * sn(t, 1, .3), 0)); add(d, 'head', (0, 7 * sn(t, 1, .1), 14 * sn(t, 2, .2))); add(d, 'armL', (5 * sn(t, 1, .2), 0, 0)); add(d, 'armR', (5 * sn(t, 1, .5), 0, 0)); return d
    def walk(t):  # 傀儡步：一頓一頓，像被線扯
        q = t + .035 * sn(t, 2); d = base(); add(d, 'hip', (0, 6 * sn(q), 7 * sn(q)), (0, 0, bob * abs(sn(q)) - bob * .5)); add(d, 'torso', (4 * sn(q, 2), -9 * sn(q), -8 * sn(q))); add(d, 'head', (6 * sn(q, 2, .2), 10 * sn(q, 1, .1), 0)); add(d, 'legL', (stride * sn(q), 0, 0), (0, 0, .07 * max(0, sn(q, 1, .25)))); add(d, 'legR', (-stride * sn(q), 0, 0), (0, 0, .07 * max(0, -sn(q, 1, .25)))); add(d, 'armL', (-stride * .5 * sn(q), 0, 0)); add(d, 'armR', (stride * .5 * sn(q), 0, 0)); return d
    def datk(t): a = key(t, [(0, 0), (.45, 1), (.60, -1), (.75, -.8), (1, 0)]); u, s = max(0, a), max(0, -a); d = base(); add(d, 'torso', (-24 * u + 30 * s, 0, -18 * u + 22 * s)); add(d, 'head', (10 * u - 6 * s, 0, 0)); add(d, 'armR', (-112 * u + 6 * s, 0, 0)); add(d, 'armL', (-70 * u + 14 * s, 0, 0)); add(d, 'root', (0, 0, 0), (0, .08 * u - .20 * s, 0)); add(d, 'legL', (-14 * u - 20 * s, 0, 0)); add(d, 'legR', (18 * s, 0, 0)); return d
    def hit(t): k = key(t, [(0, 0), (.25, 1), (1, 0)]); d = base(1 - k); add(d, 'torso', (-34 * k, 10 * k, 12 * k)); add(d, 'head', (-26 * k, 0, 0)); add(d, 'armL', (30 * k, -40 * k, 0)); add(d, 'armR', (30 * k, 40 * k, 0)); add(d, 'root', (0, 0, 0), (0, .06 * k, 0)); return d
    def die(t):  # 向後仰倒，四肢散開
        k = key(t, [(0, 0), (.55, 1), (.72, .93), (1, 1)]); d = base(1 - k); add(d, 'root', (-84 * k, 0, 10 * k), (0, .22 * k, .10 * k + .16 * S(math.pi * min(1, t * 1.6)))); add(d, 'torso', (-8 * k, 0, 14 * k)); add(d, 'head', (22 * k, 24 * k, 0)); add(d, 'armL', (-30 * k, -62 * k, 0)); add(d, 'armR', (-50 * k, 48 * k, 0)); add(d, 'legL', (16 * k, -16 * k, 0)); add(d, 'legR', (-10 * k, 20 * k, 0)); return d
    def rise(t):  # 從墨裡爬出來
        k = key(t, [(0, 1), (.7, 0), (1, 0)]); d = base(); d['root'] = dict(t=(0, 0, -.9 * k), s=1 - .1 * k); add(d, 'torso', (40 * k, 0, 30 * k)); add(d, 'armL', (-90 * k, 0, 0)); add(d, 'armR', (-110 * k, 0, 0)); return d
    return dict(idle=(8, 1.8, 1, idle), walk=(12, wdur, 1, walk), atk=(12, .6, 0, atk(base, add) if atk else datk), hit=(5, hdur, 0, hit), die=(9, .55, 0, die), rise=(6, .5, 0, rise))

def torso(m, w=.13, h=(.60, 1.10), g=.6):
    z0, z1 = h; limb(m, [(0, .02, z0), (.03, .05, lerp(z0, z1, .35)), (-.03, .02, lerp(z0, z1, .7)), (0, -.02, z1)], [w * .75, w * .62, w * 1.15, w * .7], 'torso', 6, g)
def legs(m, w=.045, h=.62, x=.09, spread=.05):
    for sx, b in ((-1, 'legL'), (1, 'legR')): limb(m, [(sx * x, 0, h), (sx * (x + spread), -.05, h * .52), (sx * (x + spread * .6), .03, h * .18), (sx * (x + spread), -.05, .01)], [w * 1.3, w, w * .7, w * 1.2], b, 3, .4); twig(m, (sx * (x + spread * .8), -.0, .05), (sx * (x + spread * 1.6), -.16, .01), w * .7, b)

def grunt():
    m = Mesh(51); torso(m, .105, (.58, 1.08), .8); legs(m, .042)
    for k, z in enumerate((.80, .90, .99)): m.tube([(-.13, .0, z), (-.05, -.11, z - .02), (.07, -.11, z - .01), (.14, .01, z + .02)], .016, 3, cap=False, col=BARK * 1.2, glow=.2, region='bark', bone='torso')
    # 頭：劈開的樹節，單眼偏一邊，枝椏當角
    m.blob(.155, (.01, -.05, 1.24), 1, (.88, .95, 1.12), amp=.5, freq=1.8, col=BARK * 1.15, glow=.75, region='bark', bone='head', sharp=28); eyes(m, [(-.05, -.195, 1.25)], .046); eyes(m, [(.075, -.18, 1.21)], .022)
    twig(m, (.06, .0, 1.34), (.26, .06, 1.62), .035, 'head', (.05, 0, -.04)); twig(m, (-.07, 0, 1.34), (-.14, .10, 1.55), .03, 'head', (-.04, 0, 0)); twig(m, (.14, .03, 1.47), (.13, -.06, 1.63), .018, 'head')
    for sx, b, L in ((-1, 'armL', 1.0), (1, 'armR', 1.15)):
        e = (sx * .27, -.02, .82); h = (sx * .25, -.12, .58 / L); limb(m, [(sx * .10, 0, 1.03), (sx * .20, .02, .98), e, h], [.05, .036, .028, .036], b, 3, .45)
        for q in range(3): twig(m, h, (h[0] + (q - 1) * .07, h[1] - .10, h[2] - .13 + .03 * abs(q - 1)), .022, b)
    return m, dict(RIG), biped_clips(20, 40, (34, 0, -10), .56)

def shield():
    m = Mesh(52); torso(m, .20, (.50, 1.02), .7); legs(m, .07, .54, .13, .07); m.blob(.17, (0, -.05, 1.12), 1, (1.15, .95, .8), amp=.4, col=BARK * 1.1, glow=.6, region='bark', bone='head', sharp=28); eyes(m, [(-.07, -.20, 1.14), (.07, -.20, 1.12)], .032)
    for sx in (-1, 1): twig(m, (sx * .12, .02, 1.2), (sx * .24, .03, 1.36), .045, 'head')
    # 拆下來的寺門：三塊厚板、橫閂、門釘、斷角
    for k, (x, h, dz) in enumerate(((-.27, 1.06, .02), (0, 1.16, 0), (.27, .92, -.05))): m.slab((.25, .085, h), (x, -.42 + .012 * (k % 2), .62 + dz), eul((-6, (k - 1) * 2.0, 0)), bevel=.25, taper=(.97 - .1 * (k == 2), .9), jitter=.012, lo=True, col=mix(P['ink'], P['blood'], .30) * 1.25, glow=.55, region='wood', bone='armL')
    for z in (.36, .88): m.slab((.84, .05, .10), (.0, -.485, z), eul((-6, 2 if z > .5 else -3, 0)), bevel=.3, lo=True, jitter=.008, col=STEEL * .8, region='metal', bone='armL')
    for x in (-.27, 0, .27):
        for z in (.36, .88): m.add([Vector((x + dx, -.51, z + dz)) for dx, dz in ((-.035, 0), (0, -.035), (.035, 0), (0, .035))] + [Vector((x, -.565, z))], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], None, col=BONEW, region='metal', bone='armL')
    limb(m, [(-.17, 0, .95), (-.34, -.12, .80), (-.22, -.34, .66)], [.075, .06, .05], 'armL', 4, .4); limb(m, [(.17, 0, .95), (.36, .02, .74), (.32, -.16, .52)], [.075, .06, .07], 'armR', 4, .4); limb(m, [(.33, -.06, .42), (.31, -.30, .66), (.30, -.44, .90)], [.045, .06, .10], 'armR', 4, .7)
    R = dict(RIG); R.update(torso=((0, 0, .55), 'hip'), head=((0, 0, 1.0), 'torso'), armL=((-.17, 0, .95), 'torso'), armR=((.17, 0, .95), 'torso'), legL=((-.13, 0, .52), 'hip'), legR=((.13, 0, .52), 'hip'), hip=((0, 0, .54), 'root'))
    def atk(base, add):
        def f(t): a = key(t, [(0, 0), (.45, 1), (.60, -1), (.75, -.8), (1, 0)]); u, s = max(0, a), max(0, -a); d = dict(torso=dict(r=(6 - 8 * u + 14 * s, 0, 0)), armL=dict(r=(0, 0, 0), t=(0, .10 * u - .22 * s, .05 * u)), armR=dict(r=(-110 * u + 10 * s, 0, 0)), root=dict(t=(0, .05 * u - .16 * s, 0)), legL=dict(r=(-22 * s, 0, 0)), legR=dict(r=(20 * s, 0, 0))); return d
        return f
    c = biped_clips(7, 24, (0, 0, 0), .85, .035, atk); return m, R, c

def caster():
    m = Mesh(53); R = dict(RIG); R.update(hip=((0, 0, .75), 'root'), torso=((0, 0, .8), 'hip'), head=((0, 0, 1.46), 'torso'), armL=((-.14, 0, 1.36), 'torso'), armR=((.14, 0, 1.36), 'torso'), legL=((-.07, 0, .7), 'hip'), legR=((.07, 0, .7), 'hip'))
    # 高瘦長袍，下擺撕裂
    m.lathe([(.26, .05), (.21, .30), (.145, .62), (.115, .95), (.15, 1.25), (.10, 1.42)], 8, rib=.12, ribn=4, fn=lambda p, u, v: Vector((p.x, p.y + .04 * S(v * 6), p.z + (.09 * S(u * TAU * 3) if v == 0 else 0))), col=lambda p, uv: RAG * (.7 + .6 * uv[1]), glow=lambda p, uv: .5 * (uv[1] < .1), flut=lambda p, uv: (1 - uv[1]) * .5, region='cloth', bone=lambda p: {'hip': 1 - smooth(.6, .95, p.z), 'torso': smooth(.6, .95, p.z)}, close=(False, True), sharp=50)
    # 頭：長面具，額上紅眼
    m.blob(.125, (0, 0, 1.58), 1, (.85, .95, 1.3), amp=.25, col=BARK, region='bark', glow=.4, bone='head', sharp=28)
    m.plate([(-.075, .30), (-.10, .16), (-.06, -.02), (0, -.12), (.055, 0), (.10, .17), (.07, .29)], .03, lambda p: Vector((p.x, -.115 + p.z * -1 + .4 * p.x * p.x * 4, 1.50 + p.y)), col=BONEW, glow=.05, region='skin', bone='head', sharp=20); eyes(m, [(0, -.145, 1.70)], .035); eyes(m, [(-.045, -.145, 1.60), (.045, -.145, 1.60)], .016)
    # 背著卷軸：三卷，高低交錯，紙尾垂下
    for k, (x, z, a, L) in enumerate(((-.13, 1.28, 24, .62), (.02, 1.36, -6, .78), (.15, 1.24, -30, .55))):
        M = eul((0, a, 0)); m.tube([M @ Vector((0, 0, -L / 2)) + Vector((x, .19, z)), M @ Vector((0, 0, L / 2)) + Vector((x, .19, z))], .055, 5, col=mix(P['paper'], VIO, .35) * .6, region='talisman', bone='torso', glow=.35)
        m.tube([M @ Vector((0, 0, L / 2)) + Vector((x, .19, z)), M @ Vector((0, 0, L / 2 + .07)) + Vector((x, .19, z))], .024, 3, col=RED * .8, glow=.3, bone='torso')
    m.sheet(lambda u, v: Vector((.10 + (u - .5) * .13 + .03 * S(v * 4), .24 + .10 * v, 1.12 - .75 * v)), 1, 4, region='talisman', col=mix(P['paper'], VIO, .3) * .6, glow=.6, flut=lambda p, uv: uv[1], bone='torso')
    for sx, b in ((-1, 'armL'), (1, 'armR')):
        limb(m, [(sx * .12, 0, 1.36), (sx * .26, -.04, 1.14), (sx * .24, -.24, 1.06)], [.045, .035, .025], b, 3, .4); m.sheet(lambda u, v, sx=sx: Vector((sx * (.15 + .11 * v), -.02 - .20 * v * v + S(u * TAU) * .05 * (.6 + v), 1.34 - .24 * v - .20 * v * max(0, -Cc(u * TAU)) + Cc(u * TAU) * .05 * (.6 + v))), 5, 2, region='cloth', col=RAG * 1.1, flut=lambda p, uv: uv[1] * .6, glow=lambda p, uv: .4 * (uv[1] > .8), bone=b)
        for q in range(2): twig(m, (sx * .24, -.24, 1.06), (sx * (.22 + q * .07), -.36, 1.12), .016, b)
    def atk(base, add):
        def f(t): u = key(t, [(0, 0), (.3, 1), (.8, 1.05), (.92, .2), (1, 0)]); return dict(torso=dict(r=(-6 * u, 0, 6 * sn(t, 2) * u)), head=dict(r=(-14 * u, 0, 0)), armL=dict(r=(-62 * u, -46 * u, 0)), armR=dict(r=(-62 * u, 46 * u, 0)), root=dict(t=(0, 0, .12 * u)))
        return f
    c = biped_clips(8, 14, (12, 0, 0), .9, .04, atk); c['atk'] = (12, 1.3, 0, c['atk'][3]); return m, R, c

def assassin():
    m = Mesh(54); R = dict(RIG); R.update(hip=((0, .14, .42), 'root'), torso=((0, .10, .44), 'hip'), head=((0, -.28, .62), 'torso'), armL=((-.15, -.16, .60), 'torso'), armR=((.15, -.16, .60), 'torso'), legL=((-.11, .16, .42), 'hip'), legR=((.11, .16, .42), 'hip'))
    # 低伏：脊背弓起、脊刺
    limb(m, [(0, .26, .40), (.02, .08, .52), (-.01, -.12, .62), (0, -.27, .60)], [.07, .115, .13, .07], 'torso', 6, .8)
    for k in range(4): twig(m, (.01, .20 - k * .11, .53 + .035 * k), (.02 * (-1) ** k, .30 - k * .10, .72 + .05 * k - .02 * k * k), .034, 'torso')
    m.tube([(0, -.24, .64), (0, -.36, .65), (0, -.50, .57)], [.085, .09, .012], 5, flat=.8, col=BARK * 1.1, glow=.4, region='bark', bone='head', sharp=28); m.plate([(-.07, .1), (-.085, 0), (0, -.17), (.085, 0), (.06, .1)], .02, lambda p: Vector((p.x, -.40 + p.y * .75, .725 + p.y * .28 + p.z)), col=BONEW * .8, region='skin', bone='head', sharp=20); eyes(m, [(-.055, -.42, .705), (.055, -.42, .705)], .024)
    for sx in (-1, 1): m.tube([(sx * .05, -.26, .70), (sx * .10, -.10, .84), (sx * .07, .10, .90)], [.03, .024, .002], 3, cap=False, col=RED * .7, glow=.55, region='cloth', flut=lambda p, uv: uv[1], bone='head')
    for sx, b, s in ((-1, 'armL', 1), (1, 'armR', 1.15)):
        limb(m, [(sx * .12, -.16, .62), (sx * .34, -.10, .60), (sx * .36, -.32, .38)], [.05, .036, .03], b, 3, .45)
        bl = [(0, -.05), (.045, .05), (.075, .30), (.05, .56), (-.03, .74), (.0, .50), (.0, .25), (-.035, .05)]; m.plate([(x * 1.15, y * s) for x, y in bl], .02, lambda p, sx=sx: Vector((sx * (.36 + p.x * .9 + p.y * .10), -.34 - p.y * .80, .36 + p.y * .16 + p.z + p.x * .3)), col=STEEL * 1.3, glow=lambda p, uv: .75 * smooth(.6, .95, uv[0]), region='metal', bone=b, sharp=15)
    for sx, b in ((-1, 'legL'), (1, 'legR')): limb(m, [(sx * .10, .16, .44), (sx * .27, -.02, .36), (sx * .24, .20, .15), (sx * .27, .06, .01)], [.07, .05, .032, .035], b, 3, .4)
    def atk(base, add):
        def f(t): a = key(t, [(0, 0), (.42, 1), (.58, -1), (.75, -.8), (1, 0)]); u, s = max(0, a), max(0, -a); return dict(root=dict(t=(0, .14 * u - .34 * s, .04 * u + .10 * s)), torso=dict(r=(-10 * u + 10 * s, 0, 0)), armL=dict(r=(-60 * u + 12 * s, 0, 40 * u - 52 * s)), armR=dict(r=(-60 * u + 12 * s, 0, -40 * u + 52 * s)), head=dict(r=(-12 * u, 0, 0)))
        return f
    c = biped_clips(0, 52, (0, 0, 12), .36, .09, atk); return m, R, c

def bomber():
    m = Mesh(55); R = dict(RIG); R.update(hip=((0, 0, .34), 'root'), torso=((0, 0, .40), 'hip'), head=((0, -.06, .98), 'torso'), armL=((-.34, 0, .78), 'torso'), armR=((.34, 0, .78), 'torso'), legL=((-.17, 0, .34), 'hip'), legR=((.17, 0, .34), 'hip'))
    m.blob(.42, (0, -.02, .62), 2, (1.0, .98, .92), amp=.16, freq=2, col=lambda p, uv: mix(BARK * 1.15, RED, .22 * smooth(.3, .0, abs(p.z - .6)) * (p.y < 0)), glow=.62, region='crack', bone='torso', sharp=40)
    for a in (.4, 2.2, 3.9, 5.3): m.tube([(Cc(a + q * .35) * (.42 - .02 * q * q * .2), S(a + q * .35) * .41, .30 + .20 * q) for q in range(4)], [.02, .03, .026, .006], 3, cap=False, col=BARK * .8, region='bark', glow=.2, bone='torso')      # 勒住肚子的藤
    m.blob(.12, (.03, -.12, 1.03), 1, (1, 1, .85), amp=.35, col=BARK * 1.2, glow=.4, region='bark', bone='head', sharp=28); eyes(m, [(-.03, -.225, 1.05), (.07, -.215, 1.03)], .026)
    m.tube([(.02, -.04, 1.10), (.08, .02, 1.24), (.02, .06, 1.35), (.10, .08, 1.42)], [.026, .02, .016, .022], 3, col=mix(P['paper'], RED, .4) * .7, region='rope', bone='head'); m.blob(.05, (.10, .08, 1.45), 0, (1, 1, 1.5), col=P['blood'], glow=1, bone='head')   # 頭頂引信
    for sx, b in ((-1, 'armL'), (1, 'armR')): limb(m, [(sx * .34, 0, .80), (sx * .52, -.06, .70), (sx * .50, -.18, .54)], [.055, .04, .045], b, 3, .4); limb(m, [(sx * .17, 0, .36), (sx * .23, -.03, .18), (sx * .22, -.04, .01)], [.09, .07, .09], sx < 0 and 'legL' or 'legR', 4, .3)
    m.tube([(Cc(i / 8 * TAU) * .405, -.02 + S(i / 8 * TAU) * .40, .60 + .04 * S(i / 8 * TAU * 2)) for i in range(9)], .024, 3, cap=False, col=mix(P['paper'], P['ink'], .5), region='rope', bone='torso')
    def atk(base, add):
        def f(t): u = ease(t); w = 1 + .28 * u + .05 * sn(t, 5) * u; return dict(torso=dict(s=(w, w, w * .97), r=(3 * sn(t, 6) * u, 5 * sn(t, 5) * u, 0)), armL=dict(r=(0, -50 * u, 0)), armR=dict(r=(0, 50 * u, 0)), head=dict(r=(-20 * u, 0, 20 * sn(t, 4)), t=(0, 0, .10 * u)))
        return f
    c = biped_clips(4, 34, (0, 0, 0), .60, .06, atk); c['atk'] = (12, .8, 0, c['atk'][3]); return m, R, c

def exorcist():
    m = Mesh(56); R = dict(RIG); R.update(hip=((0, 0, .6), 'root'), torso=((0, 0, .7), 'hip'), head=((0, 0, 1.28), 'torso'), armL=((-.17, 0, 1.18), 'torso'), armR=((.17, 0, 1.18), 'torso'), legL=((-.09, 0, .5), 'hip'), legR=((.09, 0, .5), 'hip'))
    m.lathe([(.30, .04), (.25, .28), (.17, .62), (.15, .92), (.20, 1.14), (.10, 1.26)], 8, rib=.08, ribn=4, col=lambda p, uv: mix(BONEW * .55, VIO, .45 * (1 - uv[1])), glow=lambda p, uv: .6 * (uv[1] < .1), flut=lambda p, uv: (1 - uv[1]) * .4, region='cloth', bone=lambda p: {'hip': 1 - smooth(.5, .85, p.z), 'torso': smooth(.5, .85, p.z)}, close=(False, True), sharp=50)
    # 高尖冠 + 垂面白幕
    m.lathe([(.10, 1.30), (.13, 1.44), (.17, 1.50), (.09, 1.62), (.05, 1.86), (.001, 2.0)], 6, col=RAG * 1.2, region='cloth', glow=.1, bone='head'); m.sheet(lambda u, v: Vector((S((u - .5) * 2.4) * .155, -Cc((u - .5) * 2.4) * .155, 1.50 - .30 * v)), 4, 2, region='talisman', col=mix(P['paper'], VIO, .25) * .85, glow=.75, flut=lambda p, uv: uv[1] * .5, bone='head')
    # 長幡：桿、橫木、三段布、流蘇
    m.tube([(.40, -.16, .02), (.38, -.16, 1.1), (.40, -.15, 2.35)], [.024, .026, .018], 4, col=BARK * 1.3, region='wood', bone='armR'); m.tube([(.20, -.15, 2.20), (.40, -.17, 2.25), (.64, -.15, 2.20)], .017, 3, col=BARK * 1.4, region='wood', bone='armR'); m.blob(.045, (.40, -.15, 2.40), 0, (1, 1, 1.5), col=VIO, glow=1, bone='armR')
    m.sheet(lambda u, v: Vector((.42 + (u - .5) * (.36 - .06 * v) + .03 * S(v * 5), -.13 + .05 * S(v * 4 + u), 2.18 - 1.15 * v + (.10 * abs(u - .5) * 2 if v > .95 else 0))), 2, 6, region='talisman', col=mix(P['paper'], VIO, .45) * .7, glow=.85, flut=lambda p, uv: uv[1] * .9, bone='armR')
    limb(m, [(.15, 0, 1.18), (.30, -.04, 1.02), (.38, -.16, 1.10)], [.05, .04, .035], 'armR', 3, .3); limb(m, [(-.15, 0, 1.18), (-.30, -.05, 1.0), (-.24, -.24, 1.02)], [.05, .04, .03], 'armL', 3, .3)
    for q in range(3): twig(m, (-.24, -.24, 1.02), (-.30 + q * .07, -.36, 1.10), .016, 'armL')
    def atk(base, add):
        def f(t): u = key(t, [(0, 0), (.25, 1), (.85, 1.0), (.93, -.6), (1, 0)]); return dict(torso=dict(r=(-10 * u, 0, 0)), armR=dict(r=(-24 * u, 10 * u, 0), t=(0, -.04 * u, .16 * u)), armL=dict(r=(-60 * u, -30 * u, 0)), head=dict(r=(-10 * u, 0, 0)))
        return f
    c = biped_clips(5, 12, (0, 0, 0), .95, .03, atk); c['atk'] = (12, 1.8, 0, c['atk'][3]); return m, R, c

def _w(f):
    def g(): from export import Rig; m, r, c = f(); return m, Rig(r), c
    return g
ALL = dict(grunt=_w(grunt), umbra=_w(grunt), oxhead=_w(grunt), shield=_w(shield), caster=_w(caster), assassin=_w(assassin), bomber=_w(bomber), exorcist=_w(exorcist))
import foes
HEAD = dict(grunt=(-14, 1.22), umbra=(-8, 1.08), oxhead=(-16, 1.12), shield=(-12, 1.15), assassin=(-14, 1.15), caster=(-6, 1.05), exorcist=(-6, 1.05))   # 抬頭、頭放大：俯視時先看到臉
def _s(o, f):
    def g():
        from allies import tilt; import moves; r = o(); t = HEAD.get(f.__name__); c = moves.ALL[f.__name__](); return f(), r[1], tilt(c, head=t) if t else c, f.opt
    return g
for _n, _f in foes.FC.items(): ALL[_n] = _s(ALL[_n], _f)
