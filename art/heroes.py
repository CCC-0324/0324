# 召喚師與三個 Boss：骨架動畫。單位為公尺比例前的模型單位，面向 -Y，腳底 z=0。
import math
from mathutils import Vector, Euler, Matrix, noise
import numpy as np
from lib import *
from allies import S, Cc, sn, key, ease, eul
LAMP = P['lamp']; STRAW = mix(P['paper'], P['lamp'], .30) * .62; CLOAK = mix(P['night'], P['slate'], .75) * 1.25; LINING = mix(P['lamp'], P['ink'], .45) * .55; ROBE = mix(P['slate'], P['fog'], .35); GOLD = P['gold']; WOODD = mix(P['ink'], P['lamp'], .16) * 1.6; SKIN = mix(P['paper'], P['lamp'], .22) * .75; PALE = P['moon'] * .8

# ---------- 召喚師 ----------
CC, CR = 7, 3                      # 斗篷骨：7 縱列 × 3 節
CA0, CA1 = math.radians(-152), math.radians(152)
def cloak_r(v): return .215 + .40 * v ** 1.15
def cloak_z(v): return 1.27 - 1.10 * v
def cloak_pt(a, v, r=0.0):        # a=0 為正後方 (+Y)
    R = cloak_r(v) + r; bk = max(0, Cc(a)); return Vector((S(a) * R * 1.02, Cc(a) * R * .95 + .03 + (.05 + .20 * bk) * v * v, cloak_z(v) - .02 * bk * v))
def cloak_w(u, v):
    k = u * (CC - 1); k0 = min(CC - 2, int(k)); fk = k - k0; x = v * CR - .5; r0 = max(0, min(CR - 1, math.floor(x))); r1 = min(CR - 1, r0 + 1); fr = max(0, min(1, x - r0)) if x > 0 else 0; top = max(0, 1 - v / .16); w = {}
    for kk, a in ((k0, 1 - fk), (k0 + 1, fk)):
        for rr, b in ((r0, 1 - fr), (r1, fr)): n = f'c{kk}{rr}'; w[n] = w.get(n, 0) + a * b * (1 - top)
    w['chest'] = top; return dict(sorted(w.items(), key=lambda t: -t[1])[:4])
def summoner():
    m = Mesh(101)
    # 腿：綁腿與草鞋
    for sx, b in ((-1, 'L'), (1, 'R')):
        w = lambda p, b=b: {'shin' + b: smooth(.40, .30, p.z), 'leg' + b: 1 - smooth(.40, .30, p.z)}
        m.tube([(sx * .085, 0, .66), (sx * .095, -.02, .48), (sx * .10, -.01, .35), (sx * .105, .015, .20), (sx * .10, .0, .07)], [.095, .080, .062, .066, .045], 8, col=lambda p, uv: mix(CLOAK, ROBE, .5) if p.z > .36 else PALE * .55, region='cloth', bone=w, tone=.2)
        for z in (.30, .24, .18, .12): m.lathe([(.066, z), (.072, z + .012), (.066, z + .024)], 7, center=(sx * .103, .008, 0), squash=(1, 1.05), close=(False, False), col=PALE * .42, region='rope', bone='shin' + b)
        m.slab((.095, .23, .03), (sx * .103, -.035, .016), None, bevel=.4, lo=True, col=STRAW * .8, region='rope', bone='shin' + b); m.blob(.052, (sx * .103, -.055, .055), 0, (.9, 1.75, .75), col=PALE * .4, region='cloth', bone='shin' + b)
    # 身體：交領長衣、腰帶
    def robe(p, u, v): a = u * TAU; return Vector((p.x * (1 + .05 * S(a * 7 + 1) * (1 - v)), p.y * (.82 + .05 * S(a * 5) * (1 - v)), p.z))
    m.lathe([(.245, .40), (.215, .52), (.175, .66), (.150, .78), (.172, .92), (.200, 1.08), (.185, 1.20), (.10, 1.29)], 16, fn=robe, close=(False, True), col=lambda p, uv: ROBE * (.55 + .45 * smooth(.4, 1.0, p.z)), region='cloth', bone=lambda p: {'hip': smooth(.95, .78, p.z), 'chest': 1 - smooth(.95, .78, p.z)} if p.z > .5 else {'hip': .7, 'legL': .15 + .15 * (p.x < 0), 'legR': .15 + .15 * (p.x > 0)}, sharp=60)
    for sx in (-1, 1): m.tube([(sx * .10, -.09, 1.27), (sx * .03, -.165, 1.10), (-sx * .055, -.150, .90)], [.026, .030, .026], 4, flat=.4, col=PALE * .8, region='cloth', bone='chest')
    m.lathe([(.158, .74), (.176, .75), (.180, .80), (.176, .855), (.158, .865)], 14, squash=(1, .84), close=(False, False), col=mix(LAMP, P['ink'], .62), region='cloth', bone='hip'); m.lathe([(.183, .79), (.187, .80), (.183, .812)], 14, squash=(1, .84), close=(False, False), col=GOLD * .75, region='rope', bone='hip')
    # 腰間葫蘆與垂繩
    m.lathe([(.012, .0), (.052, .015), (.062, .055), (.030, .095), (.036, .115), (.042, .138), (.026, .165), (.012, .18)], 8, center=(-.185, -.07, .60), col=mix(STRAW, LAMP, .25), region='skin', bone='hip', sharp=60); m.tube([(-.17, -.10, .80), (-.20, -.11, .72), (-.185, -.07, .77)], .008, 3, col=LAMP * .5, region='rope', bone='hip')
    for k, dx in enumerate((-.02, .03)): m.tube([(.07 + dx, -.155, .79), (.075 + dx * 1.3, -.18, .62), (.07 + dx * 1.6, -.185, .47 - .03 * k)], [.012, .016, .022], 4, flat=.35, col=mix(LAMP, P['ink'], .5), region='cloth', flut=lambda p, uv: uv[1] * .7, bone='hip')
    # 頭：陰影裡的臉、蒙面布、兩點燈火映出的眼
    m.blob(.125, (0, -.02, 1.415), 2, (.88, .95, 1.08), col=lambda p, uv: SKIN * .75 if p.y < -.06 and p.z > 1.40 else P['ink'] * 2.4, region='skin', bone='head', sharp=70)
    def wrap(p, u, v): return Vector((p.x, p.y * 1.05 - .02 - .03 * v * (p.y < 0), p.z))
    m.lathe([(.105, 1.27), (.135, 1.31), (.132, 1.38), (.118, 1.415)], 12, fn=wrap, close=(False, False), col=mix(LAMP, P['ink'], .55), region='cloth', bone='head', sharp=60)
    for sx in (-1, 1): m.tube([(sx * .026, -.142, 1.440), (sx * .050, -.137, 1.446), (sx * .074, -.120, 1.440)], [.004, .010, .003], 4, col=P['paper'], glow=.92, bone='head')
    for a in (-.5, .1, .7, 2.6, 3.4, 4.1): m.tube([(Cc(a + 1.57) * .10, S(a + 1.57) * .10 - .0, 1.44), (Cc(a + 1.57) * .15, S(a + 1.57) * .14, 1.33), (Cc(a + 1.57) * .15, S(a + 1.57) * .16, 1.20)], [.03, .022, .004], 3, flat=.5, col=P['ink'] * 2.2, region='fur', flut=lambda p, uv: uv[1] * .6, bone='head')
    # 斗笠：弧面編紋、破邊、笠頂、墜符
    tilt = eul((9, -5, 0)); hc = Vector((0, -.015, 1.50))
    def hat(p, u, v): a = u * TAU; k = 1 - v; rr = 1 + .018 * Cc(a * 11) * k + (.05 * noise.noise(Vector((Cc(a) * 3, S(a) * 3, 2))) * (v < .1)); q = Vector((p.x * rr, p.y * rr, p.z + .018 * S(a * 2 + 1) * k - .010 * Cc(a * 22) * k * k)); return tilt @ q
    HP = [(.385, .0), (.345, .034), (.28, .080), (.205, .130), (.13, .190), (.065, .255), (.026, .300)]
    m.lathe(HP, 28, center=hc, fn=hat, close=(False, True), col=lambda p, uv: STRAW * (.62 + .42 * uv[1]) * (1 - .30 * (round(uv[1] * 6) % 2)), region='fur', bone='head', sharp=40)
    m.lathe([(.365, .008), (.24, .070), (.11, .140)], 14, center=hc, fn=hat, close=(False, True), col=mix(STRAW, LAMP, .5) * .5, region='fur', bone='head')
    m.lathe([(.386, -.010), (.396, .002), (.384, .013)], 28, center=hc, fn=hat, close=(False, False), col=WOODD * .9, region='wood', bone='head'); m.lathe([(.036, .290), (.044, .308), (.030, .332), (.010, .350)], 8, center=hc, fn=hat, col=LAMP * .30, region='cloth', bone='head')
    for a, L in ((2.55, .20), (3.6, .15), (.55, .17)):
        c = hc + tilt @ Vector((Cc(a) * .380, S(a) * .380, 0)); sd = Vector((-S(a), Cc(a), 0)) * .028; m.sheet(lambda u, v, c=c, sd=sd, L=L: c + sd * (u - .5) * 2 + Vector((.015 * S(v * 3 + a), .015 * Cc(v * 4), -L * v - .01)), 1, 3, col=P['paper'] * .85, region='talisman', flut=lambda p, uv: uv[1], bone='head')
    # 蓑衣披肩：三層草葉
    for lay, (n, z, r, L, wd) in enumerate(((17, 1.150, .262, .30, .125), (15, 1.215, .235, .28, .118), (13, 1.285, .185, .27, .108))):
        for k in range(n):
            a = -2.62 + 5.24 * (k + .5 * (lay % 2) * .9) / (n - 1 + .5) + .05 * S(k * 7.7 + lay); o = Vector((S(a), Cc(a) * .92, 0)); base = Vector((0, .02, z)) + o * r; d = o * (.78 + .12 * S(k * 3.1)) + Vector((0, 0, -1.05 + .12 * S(k * 5.3)))
            leaf(m, base, d, o + Vector((0, 0, .6)), L * (1 + .16 * S(k * 4.7 + lay)), wd, 'chest', STRAW * (.55 + .16 * lay + .10 * S(k * 2.9)), .0, 'feather', flut=.42, curve=-.16, ridge=.12)
    m.tube([Vector((S(a) * .135, Cc(a) * .125 + .0, 1.295 + .01 * S(a * 3))) for a in [k / 10 * TAU for k in range(11)]], .030, 5, col=mix(LAMP, P['ink'], .5), region='cloth', bone='chest', cap=False)
    # 長斗篷：外層夜色、下襬金紋、內裡燈橙；邊緣破損
    NU, NV = 36, 10
    def edge(u): return 1 + .055 * S(u * 23) + .045 * S(u * 51 + 1) - .07 * (abs(u - .33) < .02) - .05 * (abs(u - .71) < .02)
    def fold(u, v): return (.030 * S(u * TAU * 4.5 + .6) + .014 * S(u * TAU * 9 + 2)) * v
    ang = lambda u: lerp(CA0, CA1, u)
    def ccol(p, uv):
        v = 1 - uv[1]; return mix(CLOAK * (.7 + .5 * v), GOLD, .50 * smooth(.86, .93, v))
    outer = m.sheet(lambda u, v: cloak_pt(ang(u), (1 - v) * edge(u), fold(u, 1 - v)), NU, NV, col=ccol, glow=lambda p, uv: .16 if uv[1] < .16 else 0, region='cloth', bone='chest', sharp=70)
    inner = m.sheet(lambda u, v: cloak_pt(ang(1 - u), (1 - v) * edge(1 - u) * .985, fold(1 - u, 1 - v) - .016), 18, 6, col=lambda p, uv: LINING * (.7 + .4 * uv[1]), region='cloth', bone='chest', sharp=70)
    for rng, nu, nv, flip in ((outer, NU, NV, False), (inner, 18, 6, True)):
        for i, idx in enumerate(rng): j, k = divmod(i, nu + 1); u = k / nu; m.bw[idx] = cloak_w(1 - u if flip else u, 1 - j / nv)
    # 右臂持杖、左臂垂在斗篷前
    grip = Vector((.335, -.265, 1.02))
    m.tube([(.185, .0, 1.215), (.275, -.055, 1.115), (.315, -.150, 1.02), (.330, -.225, 1.015)], [.078, .085, .092, .105], 8, col=lambda p, uv: ROBE * .8 if uv[1] < .85 else mix(LAMP, P['ink'], .45), region='cloth', bone=lambda p: {'armR': smooth(-.10, -.02, p.y), 'foreR': 1 - smooth(-.10, -.02, p.y)}, cap=False, sharp=60)
    m.blob(.042, grip, 1, (.95, 1.1, 1.15), col=SKIN * .8, region='skin', bone='foreR'); [m.tube([grip + Vector((.03, -.02, z)), grip + Vector((.0, -.052, z)), grip + Vector((-.036, -.02, z - .004))], .013, 4, col=SKIN * .85, region='skin', bone='foreR') for z in (-.030, -.006, .018)]
    m.tube([(-.185, .0, 1.215), (-.255, -.03, 1.08), (-.235, -.13, .95), (-.175, -.20, .905)], [.078, .082, .088, .098], 8, col=lambda p, uv: ROBE * .8 if uv[1] < .85 else mix(LAMP, P['ink'], .45), region='cloth', bone=lambda p: {'armL': smooth(-.10, -.02, p.y), 'foreL': 1 - smooth(-.10, -.02, p.y)}, cap=False, sharp=60); m.blob(.040, (-.150, -.225, .895), 1, (1.2, 1, .8), col=SKIN * .8, region='skin', bone='foreL')
    # 長杖：老枝、節瘤、銅環、杖頭彎鉤
    gx, gy = grip.x, grip.y; st = [(gx + .03, gy + .02, .02), (gx + .01, gy + .01, .40), (gx - .005, gy, .75), (gx, gy, 1.02), (gx + .015, gy, 1.35), (gx - .01, gy + .02, 1.70), (gx + .02, gy + .015, 1.98), (gx + .045, gy - .04, 2.15), (gx + .03, gy - .17, 2.235), (gx + .0, gy - .30, 2.205), (gx - .01, gy - .35, 2.13)]
    m.tube(st, lambda t: .023 + .010 * abs(S(t * 19)) * (t > .2) - .011 * max(0, t - .75) * 2, 7, twist=2, col=lambda p, uv: WOODD * (1.0 + .5 * uv[1]), region='bark', bone='staff', tone=.3, sharp=45)
    for p0, d, r in (((gx + .02, gy + .01, 1.86), (.13, .05, .13), .013), ((gx, gy + .02, 1.62), (-.10, .04, .10), .011), ((gx + .05, gy - .06, 2.17), (.07, .12, .12), .012)): m.tube([Vector(p0), Vector(p0) + Vector(d) * .5 + Vector((0, 0, .03)), Vector(p0) + Vector(d)], [r, r * .7, .002], 4, col=WOODD * 1.4, region='bark', bone='staff')
    for z in (1.10, 1.13, 1.80): m.lathe([(.034, z), (.041, z + .010), (.034, z + .02)], 8, center=(gx + .005, gy + .005, 0), close=(False, False), col=GOLD * .7, region='metal', bone='staff')
    m.tube([Vector((gx + .02 + Cc(k / 10 * TAU) * .075, gy + .02, 1.90 + S(k / 10 * TAU) * .075)) for k in range(11)], .009, 4, cap=False, col=GOLD * .8, region='metal', bone='staff'); m.sheet(lambda u, v: Vector((gx + .10 + .035 * (u - .5) + .01 * S(v * 4), gy + .02 + .01 * v, 1.86 - .20 * v)), 1, 3, col=P['paper'] * .8, region='talisman', flut=lambda p, uv: uv[1], bone='staff')
    # 杖頭燈：六角紙燈、木框、瓦頂、火心、流蘇
    lx, ly, lz = gx + .20, gy - .33, 2.13; m.tube([(lx, ly, lz), (lx + .004, ly, lz - .05), (lx, ly, lz - .10)], .007, 4, col=GOLD * .7, region='metal', bone='lamp')
    t0 = lz - .16; hexr = lambda a: 1 / max(.866, Cc((a % (TAU / 6)) - TAU / 12))
    hx = lambda p, u, v: Vector((p.x * hexr(u * TAU) * .92, p.y * hexr(u * TAU) * .92, p.z))
    m.lathe([(.016, .075), (.045, .055), (.105, .02), (.150, -.012), (.146, -.026), (.085, -.018)], 12, center=(lx, ly, t0), fn=lambda p, u, v: Vector((p.x, p.y, p.z + (.030 * (abs((u * 6) % 1 - .5) * 2) ** 3 if .3 < v < .9 else 0))), col=WOODD * 1.2, region='tile', bone='lamp', sharp=30)
    m.lathe([(.074, -.02), (.096, -.06), (.103, -.13), (.096, -.20), (.072, -.245)], 12, center=(lx, ly, t0), fn=hx, close=(False, False), col=mix(P['paper'], LAMP, .55), glow=lambda p, uv: .80 + .20 * S(math.pi * uv[1]), region='paper', bone='lamp', sharp=60)
    for k in range(6): a = (k + .5) / 6 * TAU + TAU / 12; m.tube([(lx + Cc(a) * r, ly + S(a) * r, t0 + z) for r, z in ((.080, -.02), (.108, -.09), (.108, -.17), (.078, -.245))], .008, 3, col=WOODD, region='wood', bone='lamp', cap=False)
    m.lathe([(.088, -.24), (.094, -.255), (.070, -.285), (.02, -.30)], 6, center=(lx, ly, t0), start=TAU / 12, col=WOODD, region='wood', bone='lamp', close=(False, True)); m.tube([(lx, ly, t0 - .30), (lx, ly, t0 - .36), (lx, ly - .004, t0 - .47)], [.010, .024, .012], 5, col=LAMP * .55, region='fur', flut=lambda p, uv: uv[1] * .8, bone='lamp')
    # 長圍巾：兩條，隨風
    for k, (x, L, w) in enumerate(((-.05, 1.05, .050), (.05, .85, .042))):
        def sc(u, v, x=x, L=L, w=w, k=k): return Vector((x + (u - .5) * 2 * w * (1 + .4 * v) + .05 * S(v * 5 + k) * v, .15 + .10 * v + L * .12 * v, 1.28 - L * v * .86 + .02 * S(v * 9 + k * 2)))
        r = m.sheet(sc, 1, 8, col=lambda p, uv: mix(LAMP * .42, P['blood'], .22) * .8, region='fur', bone='chest')
        for i, idx in enumerate(r): v = (i // 2) / 8; x3 = v * 3; j = min(2, int(x3)); f = x3 - j; m.bw[idx] = {f's{j}': 1 - f * .5, (f's{min(2, j + 1)}' if j < 2 else 's2x'): f * .5} if v > 0 else {'chest': 1}
        for i, idx in enumerate(r): m.bw[idx] = {('s2' if kk == 's2x' else kk): vv for kk, vv in m.bw[idx].items() if vv > 0}; t = sum(m.bw[idx].values()); m.bw[idx] = {a: b / t for a, b in m.bw[idx].items()}
    B = dict(root=((0, 0, 0), None), hip=((0, 0, .68), 'root'), chest=((0, .01, .90), 'hip'), head=((0, 0, 1.30), 'chest'), armR=((.185, 0, 1.21), 'chest'), foreR=((.305, -.11, 1.04), 'armR'), armL=((-.185, 0, 1.21), 'chest'), foreL=((-.245, -.07, 1.0), 'armL'), legL=((-.085, 0, .66), 'hip'), shinL=((-.10, -.015, .36), 'legL'), legR=((.085, 0, .66), 'hip'), shinR=((.10, -.015, .36), 'legR'), staff=(tuple(grip), 'foreR'), lamp=((lx, ly, lz), 'staff'))
    for c in range(CC):
        a = lerp(CA0, CA1, c / (CC - 1))
        for r in range(CR): B[f'c{c}{r}'] = (tuple(cloak_pt(a, r / CR)), 'chest' if r == 0 else f'c{c}{r-1}')
    for r in range(3): B[f's{r}'] = ((0, .27 + .15 * r, 1.28 - .28 * r), 'chest' if r == 0 else f's{r-1}')
    from export import Rig
    rig = Rig(B)
    def base(): return dict(chest=dict(r=(6, 0, 0)), head=dict(r=(-4, 0, 0)), staff=dict(r=(0, 0, 0)))
    def idle(t): b = sn(t); return dict(hip=dict(t=(0, 0, -.012 + .010 * b), r=(0, 2.0 * sn(t, 1, .25), 0)), chest=dict(r=(5 + 1.5 * b, -1.5 * sn(t, 1, .25), 0)), head=dict(r=(-4 - 1.5 * b, 0, 5 * sn(t, 1, .15))), armR=dict(r=(-2 + 2 * b, 0, 0)), staff=dict(r=(-3 - 1 * b, 2 * sn(t, 1, .2), 0)), armL=dict(r=(3 * b, 0, 0)), legL=dict(r=(4, -5, 0)), legR=dict(r=(-6, 6, 0)), shinL=dict(r=(-3, 0, 0)), shinR=dict(r=(4, 0, 0)))
    def walk(t):
        s = sn(t); c = Cc(TAU * t); up = abs(sn(t, 1, .12)); kl = 60 * max(0, sn(t, 1, .30)); kr = 60 * max(0, -sn(t, 1, .30))
        return dict(hip=dict(t=(0, -.02, -.045 + .075 * up), r=(12, 4 * s, 9 * s)), chest=dict(r=(12 + 3 * up, -5 * s, -13 * s)), head=dict(r=(-16 - 3 * up, 0, 7 * s)), legL=dict(r=(-6 - 46 * s, 0, 0)), legR=dict(r=(-6 + 46 * s, 0, 0)), shinL=dict(r=(10 + kl, 0, 0)), shinR=dict(r=(10 + kr, 0, 0)), armR=dict(r=(-10 + 11 * s, 0, 0)), foreR=dict(r=(-4 - 5 * s, 0, 0)), staff=dict(r=(8 - 9 * s, 5 * c, 0)), armL=dict(r=(8 - 34 * s, 0, 0)), foreL=dict(r=(-12 - 14 * s, 0, 0)))
    def charge(t):  # 杖向前一指
        k = key(t, [(0, 0), (.22, -.6), (.42, 1), (.75, .9), (1, 0)]); u, s = max(0, k), max(0, -k); return dict(hip=dict(r=(8 * u, 0, -26 * s + 22 * u), t=(0, -.10 * u + .05 * s, -.06 * u)), chest=dict(r=(14 * u - 8 * s, 0, -20 * s + 16 * u)), head=dict(r=(-14 * u, 0, 20 * s - 26 * u)), armR=dict(r=(38 * s - 62 * u, 0, 0)), foreR=dict(r=(14 * s + 6 * u, 0, 0)), staff=dict(r=(-22 * s + 96 * u, 0, 0)), armL=dict(r=(50 * u - 20 * s, 0, 0)), legL=dict(r=(26 * u, 0, 0)), legR=dict(r=(-30 * u, 0, 0)), shinR=dict(r=(24 * u, 0, 0)))
    def sac(t):  # 舉杖、重重頓地
        k = key(t, [(0, 0), (.32, 1), (.46, -1), (.72, -.9), (1, 0)]); u, s = max(0, k), max(0, -k); return dict(hip=dict(t=(0, 0, .05 * u - .13 * s), r=(-6 * u + 6 * s, 0, 0)), chest=dict(r=(-16 * u + 16 * s, 0, 8 * u)), head=dict(r=(-14 * u + 6 * s, 0, 0)), armR=dict(r=(-58 * u + 10 * s, 0, 0), t=(0, 0, .12 * u)), staff=dict(r=(60 * u - 8 * s, 0, 0), t=(0, 0, .10 * u - .06 * s)), armL=dict(r=(-88 * u - 30 * s, -20 * u, 0)), legL=dict(r=(-10 - 22 * s, 0, 0)), legR=dict(r=(16 * s, 0, 0)), shinL=dict(r=(34 * s, 0, 0)), shinR=dict(r=(26 * s, 0, 0)))
    def hy(t):  # 浮起，雙臂展開
        b = sn(t); return dict(root=dict(t=(0, 0, .42 + .06 * b)), hip=dict(r=(-6, 3 * sn(t, 1, .2), 0)), chest=dict(r=(-14 + 3 * b, 0, 0)), head=dict(r=(-18, 0, 0)), armR=dict(r=(-60 + 4 * b, 22, 0)), staff=dict(r=(56 - 4 * b, -16, 0)), armL=dict(r=(-50, -58 + 5 * b, 0)), foreL=dict(r=(-20, 0, 0)), legL=dict(r=(14, -4, 0)), legR=dict(r=(-10, 4, 0)), shinL=dict(r=(26, 0, 0)), shinR=dict(r=(42, 0, 0)))
    def hit(t): k = key(t, [(0, 0), (.25, 1), (1, 0)]); return dict(hip=dict(t=(0, .08 * k, -.05 * k)), chest=dict(r=(-22 * k, 8 * k, 10 * k)), head=dict(r=(-14 * k, 0, 0)), armR=dict(r=(16 * k, 0, 0)), staff=dict(r=(-18 * k, 0, 0)), armL=dict(r=(-46 * k, -20 * k, 0)), legL=dict(r=(-14 * k, 0, 0)), legR=dict(r=(16 * k, 0, 0)))
    def die(t):  # 跪下、杖撐住、頭垂
        k = key(t, [(0, 0), (.25, .35), (.40, .35), (.75, 1), (1, 1)]); return dict(hip=dict(t=(0, .05 * k, -.36 * k), r=(12 * k, 0, 0)), chest=dict(r=(26 * k, 6 * k, 0)), head=dict(r=(26 * k, 0, 10 * k)), armR=dict(r=(-52 * k, 0, 0)), staff=dict(r=(18 * k, -6 * k, 0), t=(0, 0, .10 * k)), armL=dict(r=(20 * k, 0, 0)), legL=dict(r=(-84 * k, 0, 0)), shinL=dict(r=(92 * k, 0, 0)), legR=dict(r=(10 * k, 0, 0)), shinR=dict(r=(82 * k, 0, 0)))
    return m, rig, dict(idle=(16, 2.6, 1, idle), walk=(16, .60, 1, walk), charge=(14, .62, 0, charge), sac=(16, .72, 0, sac), hy=(12, 2.2, 1, hy), hit=(8, .34, 0, hit), die=(16, 1.5, 0, die))

# ---------- Boss 共用 ----------
INK = P['ink'] * 1.3; BARK = mix(P['ink'], P['slate'], .5) * 1.3; RED = P['blood']; VIO = P['poison']; STONE = mix(P['slate'], P['fog'], .55) * .95; STONED = mix(P['ink'], P['slate'], .8) * 1.1; TIMBER = mix(P['ink'], P['blood'], .22) * 1.5; TILE = mix(P['night'], P['slate'], .9) * 1.1; MOSS = mix(P['slate'], P['cyan'], .16) * .8; BONEC = mix(P['paper'], P['moon'], .35) * .82; BRONZE = mix(P['slate'], P['cyan'], .20) * .9
def rot(x, y, z): return Euler([math.radians(a) for a in (x, y, z)]).to_matrix()
def cone(m, base, tip, r, seg, bone, col, glow=0, region='skin', bend=(0, 0, 0)): b, t = Vector(base), Vector(tip); m.tube([b, b.lerp(t, .5) + Vector(bend), t], [r, r * .62, .002], seg, cap=False, col=col, glow=glow, region=region, bone=bone, sharp=40)

# ---------- 巨像：整座寺院殘骸拼成的人形 ----------
def colossus():
    m = Mesh(201); R = m.rng
    def st(size, c, r, bone, g=.55, col=STONE, reg='crack', bev=.18, tp=(.94, .94), j=.02, lo=False): m.slab(size, c, rot(*r), bevel=bev, taper=tp, jitter=j, lo=lo, col=lambda p, uv: mix(np.asarray(col) * (.8 + .3 * noise.noise(p * 2.3)), MOSS, .55 * smooth(.25, .75, noise.noise(p * 1.7 + Vector((3, 1, 0))) + (p.z > c[2]) * .35)), glow=g, region=reg, bone=bone, sharp=28)
    def beam(a, b, r, bone, col=TIMBER, g=.45, seg=7, reg='wood', bands=()):
        a, b = Vector(a), Vector(b); m.tube([a, a.lerp(b, .33), a.lerp(b, .7), b], [r, r * 1.03, r * .98, r * .93], seg, col=lambda p, uv: np.asarray(col) * (.75 + .4 * noise.noise(p * 4)), glow=g, region=reg, bone=bone, sharp=40)
        for t in bands: q = a.lerp(b, t); d = (b - a).normalized(); m.tube([q - d * .035, q + d * .035], r * 1.16, seg, col=BRONZE, region='metal', bone=bone, sharp=30)
    # 胸腔：立柱捆成的籠、中央一團怨火
    m.blob(.30, (0, -.02, 1.52), 1, (1.1, .8, 1.25), amp=.4, col=RED, glow=.95, region='flame', bone='chest')
    for k in range(9): a = k / 9 * TAU + .2; rr = .44 + .05 * S(k * 3); beam((Cc(a) * rr * .8, S(a) * rr * .62, 1.12 + .05 * S(k * 5)), (Cc(a + .12) * rr * 1.12, S(a + .12) * rr * .86, 1.98 + .10 * S(k * 2.3)), .062 + .016 * S(k * 7), 'chest', seg=6)
    for z, sc, r in ((1.30, .98, 4), (1.62, 1.16, -5)): m.tube([rot(0, r, 0) @ Vector((Cc(k / 14 * TAU) * .47 * sc, S(k / 14 * TAU) * .38 * sc, 0)) + Vector((0, 0, z + .02 * S(k * 3))) for k in range(15)], .042, 5, cap=False, col=mix(P['paper'], P['ink'], .55), region='rope', bone='chest')
    st((1.08, .74, .26), (0, .04, 2.02), (6, -4, 3), 'chest', .7); st((.70, .52, .20), (.05, .08, 2.22), (4, 5, 12), 'chest', .5); st((.62, .50, .30), (0, .02, 1.06), (0, 4, 8), 'hip', .7); st((.78, .58, .16), (0, .0, .90), (0, -3, -4), 'hip', .5)
    # 匾額：斷角、斜掛胸前，字已漫漶只剩裂痕
    m.slab((.74, .07, .34), (.03, -.50, 1.66), rot(-10, 9, 0), bevel=.3, col=TIMBER * 1.1, region='wood', bone='chest', glow=.2); m.slab((.62, .05, .23), (.03, -.535, 1.66), rot(-10, 9, 0), bevel=.2, lo=True, col=P['ink'] * 1.5, glow=.95, region='crack', bone='chest')
    for sx in (-1, 1): m.tube([(.03 + sx * .30, -.50, 1.80 - sx * .05), (sx * .26, -.42, 1.95), (sx * .22, -.30, 2.05)], .016, 4, col=mix(P['paper'], P['ink'], .5), region='rope', bone='chest')
    # 頭：石燈籠，火窗是眼
    hc = Vector((0, -.34, 2.30)); T9 = rot(16, -4, 6)
    def H(p): return hc + T9 @ Vector(p)
    m.lathe([(.10, -.16), (.17, -.13), (.17, -.07), (.12, -.04)], 6, fn=lambda p, u, v: H(p), col=STONE, glow=.3, region='stone', bone='head', sharp=30)
    for k in range(6): a = (k + .5) / 6 * TAU; q = Vector((Cc(a) * .155, S(a) * .155, .06)); m.tube([H(q + Vector((0, 0, -.11))), H(q + Vector((0, 0, .11)))], .030, 4, col=STONE * 1.1, region='stone', bone='head')
    m.lathe([(.11, -.05), (.135, .05), (.11, .17)], 6, fn=lambda p, u, v: H(p), col=mix(RED, P['paper'], .18), glow=1.0, region='flame', bone='head', close=(False, False))
    m.lathe([(.19, .155), (.34, .175), (.355, .205), (.24, .275), (.12, .345), (.05, .40), (.075, .44), (.055, .50), (.005, .54)], 12, fn=lambda p, u, v: H(Vector((p.x, p.y, p.z + (.075 * (abs((u * 6) % 1 - .5) * 2) ** 2.5 if .1 < v < .3 else 0)))), wob=.04, col=lambda p, uv: mix(STONE * 1.15, MOSS, .5 * smooth(.3, .6, uv[1])), glow=.35, region='stone', bone='head', sharp=32)
    for sx, z in ((-1, .05), (1, .10)): m.tube([H((sx * .32, .0, .20)), H((sx * .44, .03, .30 + z)), H((sx * .47, .05, .46 + z))], [.035, .028, .006], 5, col=STONE, region='stone', bone='head')
    # 左肩：塌落的翹簷屋角
    def roof(u, v): x = lerp(-.62, .50, u); y = lerp(-.62, .58, v); d = abs(x + .05) * .52 + max(0, abs(y) - .1) * .20; up = .26 * (abs(u - .5) * 2) ** 4 * (abs(v - .5) * 2) ** 3 + .05 * S(v * TAU * 5) * .35; return Vector((-.80, .03, 2.20)) + rot(0, -20, 8) @ Vector((x, y, .20 - d + up))
    m.sheet(roof, 12, 14, thick=.055, rep=(2, 2), col=lambda p, uv: mix(TILE * 1.35, MOSS, .5 * max(0, noise.noise(p * 2.5))), region='tile', bone='armL0', glow=.22, sharp=45)
    m.tube([roof(.51, v / 8) + Vector((0, 0, .045 + .05 * (abs(v / 8 - .5) * 2) ** 3)) for v in range(9)], [.075, .055, .05, .05, .05, .05, .05, .055, .08], 6, col=TILE * 1.6, region='tile', bone='armL0')
    for v in (0, 1): c = roof(.51, v) + Vector((0, -.05 if v == 0 else .05, .10)); m.cloud(c, .13, 1.2, .035, lambda q: Vector((0, q.x, q.y)), seg=9, col=TILE * 1.7, region='stone', bone='armL0')
    for k in range(6): v = (k + .5) / 6; beam(roof(.03, v) + Vector((.02, 0, -.07)), roof(.40, v) + Vector((0, 0, -.10)), .028, 'armL0', seg=4, g=.2)
    b0 = roof(.0, .04); m.tube([b0, b0 + Vector((0, 0, -.12))], .008, 3, col=BRONZE, region='metal', bone='bell'); m.lathe([(.02, 0), (.045, -.02), (.055, -.09), (.075, -.13)], 7, center=b0 + Vector((0, 0, -.12)), close=(False, False), col=BRONZE * 1.3, region='metal', bone='bell'); m.sheet(lambda u, v: b0 + Vector((.04 * (u - .5), 0, -.26 - .16 * v)), 1, 2, col=P['paper'] * .5, region='talisman', flut=lambda p, uv: uv[1], bone='bell')
    # 左臂：石柱與殿基，巨拳
    st((.44, .46, .40), (-.80, .02, 1.86), (0, 14, 0), 'armL0', .7); beam((-.82, .03, 1.78), (-.98, -.02, 1.22), .19, 'armL', STONE, .75, 9, 'crack', (.25, .8))
    st((.46, .48, .26), (-1.00, -.04, 1.13), (0, 8, 10), 'foreL', .8); beam((-1.0, -.05, 1.10), (-1.06, -.16, .72), .235, 'foreL', STONE * 1.05, .75, 9, 'crack', (.5,)); st((.56, .54, .22), (-1.06, -.18, .66), (-8, 0, -6), 'foreL', .6)
    fc = Vector((-1.07, -.24, .42)); st((.52, .50, .34), fc, (-10, 4, 0), 'fistL', .8)
    for k in range(4): st((.125, .22, .24), fc + Vector((-.20 + k * .135, -.27, -.03 - .02 * (k % 2))), (-14 + 4 * k, 0, 0), 'fistL', .5, STONE * 1.12, lo=True)
    st((.16, .24, .18), fc + Vector((.31, -.12, .02)), (0, 0, 24), 'fistL', .4, lo=True)
    # 右臂：斷樑、斗拱、椽爪
    st((.40, .42, .34), (.76, .02, 1.88), (0, -12, 6), 'armR0', .7); beam((.72, .16, 1.92), (1.02, .34, 2.62), .12, 'armR0', bands=(.35, .8)); beam((.80, .05, 1.95), (.92, -.10, 2.36), .085, 'armR0'); beam((.60, .24, 1.95), (.62, .52, 2.40), .075, 'armR0')
    beam((.80, 0, 1.80), (1.00, .02, 1.22), .135, 'armR', bands=(.18, .85)); beam((.90, .10, 1.78), (1.09, .10, 1.26), .075, 'armR')
    for k, (w, z) in enumerate(((.46, 1.24), (.36, 1.15), (.26, 1.06))): st((w, .17, .075), (1.03, 0, z), (0, 6, 0), 'foreR', .3, TIMBER * 1.15, 'wood', lo=True); st((.17, w, .075), (1.03, 0, z - .035), (0, 6, 0), 'foreR', .3, TIMBER * 1.05, 'wood', lo=True)
    for k in range(4): a = k / 4 * TAU; beam((1.04 + Cc(a) * .08, S(a) * .08 - .02, 1.05), (1.10 + Cc(a + .5) * .09, S(a + .5) * .09 - .12, .62), .06, 'foreR', seg=5)
    m.tube([Vector((1.075 + Cc(k / 8 * TAU) * .165, S(k / 8 * TAU) * .165 - .07, .82 + .015 * S(k * 2))) for k in range(9)], .035, 5, cap=False, col=mix(P['paper'], P['ink'], .5), region='rope', bone='foreR')
    for k, (dx, L) in enumerate(((-.15, .40), (-.05, .50), (.06, .46), (.16, .36))): p0 = Vector((1.10 + dx * .7, -.16, .60)); m.tube([p0, p0 + Vector((dx * .5, -.14, -.16)), p0 + Vector((dx * .6, -.10, -L))], [.052, .044, .012], 5, col=TIMBER * 1.2, glow=.5, region='wood', bone='fistR', sharp=35)
    # 腿：層疊柱礎與石階
    for sx, b in ((-1, 'L'), (1, 'R')):
        x = sx * .32; beam((x * .8, .02, .98), (x * 1.06, -.02, .56), .165, 'leg' + b, TIMBER, .5, 8, 'wood', (.3,)); st((.42, .42, .17), (x * 1.08, -.02, .54), (0, 0, sx * 14), 'leg' + b, .6); st((.40, .42, .17), (x * 1.12, 0, .37), (3, 0, -sx * 9), 'shin' + b, .8); st((.46, .50, .15), (x * 1.13, -.02, .22), (0, sx * 3, sx * 6), 'shin' + b, .6); st((.52, .72, .15), (x * 1.15, -.10, .075), (0, 0, sx * 5), 'shin' + b, .4, tp=(.92, .84))
        for k in range(3): st((.13, .16, .10), (x * 1.15 + (k - 1) * .155, -.50, .05), (0, 0, 6 * k), 'shin' + b, .2, lo=True)
    # 背：斷柱、破幡、枯草
    for (x, z, L, tx, r) in ((-.24, 2.02, .62, -.24, .072), (.10, 2.10, .84, .06, .085), (.36, 1.86, .50, .30, .06)): beam((x, .26, z), (x + tx, .26 + L * .5, z + L), r, 'chest', bands=(.75,))
    m.sheet(lambda u, v: Vector((.16 + .30 * (u - .5) * (1 - .3 * v), .60 + .10 * S(v * 4), 2.78 - .95 * v + .03 * S(u * 9))), 3, 7, col=lambda p, uv: mix(P['blood'] * .45, P['ink'], .4), region='cloth', flut=lambda p, uv: uv[1] * .9, bone='chest')
    for k in range(9): a = R.uniform(0, TAU); q = Vector((R.uniform(-.40, .40), R.uniform(-.1, .3), 2.18)); leaf(m, q, (Cc(a) * .5, S(a) * .5, 1), (Cc(a), S(a), 0), R.uniform(.12, .24), .05, 'chest', MOSS * .9, 0, 'moss', flut=.6)
    B = dict(root=((0, 0, 0), None), hip=((0, 0, 1.0), 'root'), chest=((0, .02, 1.18), 'hip'), head=((0, -.18, 2.16), 'chest'), armL0=((-.55, .04, 1.96), 'chest'), armL=((-.80, .02, 1.82), 'armL0'), foreL=((-.99, -.02, 1.20), 'armL'), fistL=((-1.06, -.18, .60), 'foreL'), bell=(tuple(b0), 'armL0'), armR0=((.55, .04, 1.92), 'chest'), armR=((.78, .02, 1.84), 'armR0'), foreR=((1.02, 0, 1.24), 'armR'), fistR=((1.10, -.13, .62), 'foreR'), legL=((-.26, .02, .98), 'hip'), shinL=((-.35, -.02, .46), 'legL'), legR=((.26, .02, .98), 'hip'), shinR=((.35, -.02, .46), 'legR'))
    from export import Rig
    def idle(t): b = sn(t); return dict(hip=dict(t=(0, 0, .015 * b)), chest=dict(r=(9 + 2.5 * b, 0, 1.5 * sn(t, 1, .2)), s=1 + .006 * b), head=dict(r=(-6 - 3 * b, 0, 9 * sn(t, 1, .1))), armL0=dict(r=(0, 2 * b, 0)), armL=dict(r=(-10 + 4 * b, -4, 0)), foreL=dict(r=(-14 - 3 * b, 0, 0)), armR=dict(r=(-8 - 4 * b, 5, 0)), foreR=dict(r=(-18 + 3 * b, 0, 0)), bell=dict(r=(8 * sn(t, 2), 0, 0)))
    def walk(t):
        s = sn(t); st_ = max(0, sn(t, 2, .60)) ** 3; return dict(hip=dict(t=(.05 * s, 0, .05 * abs(sn(t, 1, .1)) - .05 * st_), r=(0, -5 * s, 8 * s)), chest=dict(r=(13 + 4 * st_, 6 * s, -12 * s)), head=dict(r=(-10 - 5 * st_, 0, 8 * s)), legL=dict(r=(-30 * s, 0, 0), t=(0, 0, .10 * max(0, sn(t, 1, .25)))), shinL=dict(r=(26 * max(0, sn(t, 1, .30)), 0, 0)), legR=dict(r=(30 * s, 0, 0), t=(0, 0, .10 * max(0, -sn(t, 1, .25)))), shinR=dict(r=(26 * max(0, -sn(t, 1, .30)), 0, 0)), armL0=dict(r=(0, 4 * st_, 0)), armL=dict(r=(24 * s, -5, 0)), foreL=dict(r=(-18 - 8 * s, 0, 0)), armR=dict(r=(-26 * s, 6, 0)), foreR=dict(r=(-22 + 8 * s, 0, 0)), bell=dict(r=(26 * sn(t, 2, .3), 0, 0)))
    def slam(imp, q0=.0):  # 巨拳：慢慢舉過頭 → 頓一下 → 砸下 → 餘震
        def f(t): u = key(t, [(0, 0), (imp * .58, 1), (imp * .88, 1.06), (imp, -1), (imp + .12, -.93), (1, 0)]); a, s = max(0, u), max(0, -u); return dict(hip=dict(t=(0, .10 * a - .22 * s, -.04 * a - .20 * s), r=(-5 * a + 12 * s, 0, -16 * a + 14 * s)), chest=dict(r=(8 - 26 * a + 40 * s, 0, -20 * a + 22 * s)), head=dict(r=(8 * a - 26 * s, 0, 14 * a - 12 * s)), armL0=dict(r=(0, 16 * a, 0)), armL=dict(r=(-150 * a - 64 * s, -12 * a, 0)), foreL=dict(r=(-46 * a - 6 * s, 0, 0)), fistL=dict(r=(-10 * a + 16 * s, 0, 0)), armR=dict(r=(30 * a + 26 * s, 26 * a + 10 * s, 0)), foreR=dict(r=(-30, 0, 0)), legL=dict(r=(-26 * s + 6 * a, 0, 0)), shinL=dict(r=(30 * s, 0, 0)), legR=dict(r=(20 * s - 12 * a, 0, 0)), shinR=dict(r=(16 * a + 8 * s, 0, 0)), bell=dict(r=(-60 * s + 30 * a, 0, 0)))
        return f
    def stomp(t):  # 雙拳接震地：1.35 秒與 1.9 秒兩次
        a1 = slam(.54); p1 = a1(min(1, t)); k = key(t, [(.55, 0), (.66, 1), (.70, 1), (.76, -1), (.84, -.9), (1, 0)]) if t > .55 else 0; a, s = max(0, k), max(0, -k)
        q = {n: dict(v) for n, v in p1.items()}; f = lambda n, r: q.setdefault(n, {}).update(r=tuple(x + y for x, y in zip(q.get(n, {}).get('r', (0, 0, 0)), r))); f('armR', (-130 * a - 50 * s, 0, 0)); f('armL', (-70 * a, 0, 0)); f('chest', (-20 * a + 16 * s, 0, 0)); return q
    def hit(t): b = sn(t); return dict(hip=dict(t=(0, .10, -.12 + .02 * b)), chest=dict(r=(26 + 3 * b, 6 * b, 0)), head=dict(r=(16, 14 * b, 10 * b)), armL=dict(r=(-14, -6, 0)), foreL=dict(r=(-10, 0, 0)), armR=dict(r=(-12, 8, 0)), legL=dict(r=(-22, 0, 0)), shinL=dict(r=(30, 0, 0)), legR=dict(r=(8, 0, 0)), shinR=dict(r=(16, 0, 0)))
    def die(t): k = ease(min(1, t * 1.5)); return dict(hip=dict(t=(0, .05 * k, -.34 * k)), chest=dict(r=(9 + 22 * k, 0, 0)), head=dict(r=(30 * k, 0, 16 * k)), armL=dict(r=(-10, -8 * k, 0)), armR=dict(r=(-8, 10 * k, 0)), legL=dict(r=(-60 * k, 0, 0)), shinL=dict(r=(76 * k, 0, 0)), legR=dict(r=(-52 * k, 0, 0)), shinR=dict(r=(70 * k, 0, 0)))
    def rise(t):  # 由碎石堆站起：雙手撐地、頭先抬起來露出眼睛，再站直
        k = key(t, [(0, 1), (.30, .82), (.62, .20), (.78, -.10), (1, 0)]); r = key(t, [(.55, 0), (.76, 1), (.86, .9), (1, 0)]); return dict(root=dict(t=(0, 0, -.95 * max(0, k))), hip=dict(t=(0, 0, -.2 * max(0, k))), chest=dict(r=(9 + 40 * max(0, k) - 24 * r, 0, 14 * k)), head=dict(r=(-74 * max(0, k) - 24 * r, 0, -10 * max(0, k))), armL=dict(r=(-66 * k + 10 * r, -34 * r - 14 * max(0, k), 0)), foreL=dict(r=(-34 * k - 40 * r, 0, 0)), armR=dict(r=(-62 * k + 10 * r, 34 * r + 14 * max(0, k), 0)), foreR=dict(r=(-30 * k - 40 * r, 0, 0)), legL=dict(r=(-40 * max(0, k), 0, 0)), shinL=dict(r=(50 * max(0, k), 0, 0)), legR=dict(r=(-20 * max(0, k), 0, 0)), shinR=dict(r=(40 * max(0, k), 0, 0)))
    return m, Rig(B), dict(idle=(16, 3.2, 1, idle), walk=(20, 1.7, 1, walk), atk=(32, 2.0, 0, slam(.675)), alt=(40, 2.5, 0, stomp), hit=(12, 1.6, 1, hit), die=(16, 1.2, 0, die), rise=(24, 2.0, 0, rise))

# ---------- 分裂體：纏繞的樹根與面具 ----------
def splitter():
    m = Mesh(202); R = m.rng; O = Vector((0, 0, .98)); m.blob(.44, O, 2, (1.05, 1, .95), amp=.35, col=RED, glow=.95, region='flame', bone='core')
    def nz(p, s=0): return Vector((noise.noise(p * 1.9 + Vector((s, 0, 0))), noise.noise(p * 1.9 + Vector((0, s + 9, 0))), noise.noise(p * 1.9 + Vector((4, 0, s)))))
    for k in range(17):  # 樹根團
        ax = Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-.7, .7))).normalized(); e1 = ax.orthogonal().normalized(); e2 = ax.cross(e1); r0 = .50 + .13 * (k % 3) / 2; a0 = R.uniform(0, TAU); sp = R.uniform(3.4, 5.2); w = [.115, .085, .065][k % 3] * R.uniform(.9, 1.15); pts = []
        for j in range(15): t = j / 14; a = a0 + sp * t; q = (e1 * Cc(a) + e2 * S(a)) * (r0 + .10 * S(t * 9 + k)) + ax * (.34 * (t - .5) + .12 * S(t * 6 + k)); q = q + nz(q, k) * .16; pts.append(O + Vector((q.x * 1.06, q.y, q.z * .96)))
        m.tube(pts, lambda t, w=w: w * (.45 + .75 * S(math.pi * (.12 + .76 * t))) * (1 + .14 * S(t * 31)), 7 if w > .08 else 5, twist=3, cap=False, rep=(1, 2), col=lambda p, uv: BARK * (.7 + .55 * (p.z / 1.6)), glow=.62, region='bark', bone='core', tone=.35, sharp=45)
    LG = [(-2.62, 1.12, .0), (-1.98, 1.22, .1), (-1.16, 1.22, -.1), (-.52, 1.12, .05), (.42, 1.10, 0), (1.57, 1.22, .1), (2.72, 1.10, -.05)]; B = dict(root=((0, 0, 0), None), core=((0, 0, .95), 'root'))
    for k, (a, L, dz) in enumerate(LG):  # 根足：先拱起再插進地裡
        d = Vector((Cc(a), S(a), 0)); sd = Vector((-S(a), Cc(a), 0)); hip = O + d * .42 + Vector((0, 0, .02 + dz)); kn = O + d * (.62 * L + .12) + Vector((0, 0, .44 + dz)) + sd * .06 * S(k * 3); ft = d * (L + .26) + sd * .10 * Cc(k * 2); B[f'l{k}a'] = (tuple(hip), 'core'); B[f'l{k}b'] = (tuple(kn), f'l{k}a'); wa, wb = f'l{k}a', f'l{k}b'
        m.tube([hip - d * .16, hip + d * .06 + Vector((0, 0, .14)), hip.lerp(kn, .6) + Vector((0, 0, .10)), kn], [.115, .125, .10, .095], 7, twist=1.5, cap=False, col=BARK, glow=.5, region='bark', bone=wa, tone=.35, sharp=45)
        m.tube([kn - (kn - hip) * .10, kn + d * .10 + Vector((0, 0, -.06)), kn.lerp(ft, .5) + d * .13, kn.lerp(ft, .82) + d * .05, ft], [.085, .100, .072, .050, .012], 7, twist=2, cap=False, col=BARK * .9, glow=.5, region='bark', bone=wb, tone=.35, sharp=45)
        for q in (-1, 1): b0 = kn.lerp(ft, .72) + d * .08; m.tube([b0, b0 + sd * q * .13 + Vector((0, 0, -.10)), Vector((ft.x, ft.y, 0)) + sd * q * (.24 + .05 * S(k)) - d * .06], [.040, .028, .004], 4, cap=False, col=BARK * .85, glow=.3, region='bark', bone=wb, sharp=45)
        cone(m, kn + Vector((0, 0, .04)), kn + d * .04 + Vector((0, 0, .30 + .08 * S(k * 4))), .042, 4, wa, BARK * .9, .3, 'bark', sd * .04)
    # 樹冠般的斷枝角
    for k in range(7):
        a = k / 7 * TAU + .3; b0 = O + Vector((Cc(a) * .30, S(a) * .30, .46)); L = .50 + .20 * S(k * 2.7); tp = b0 + Vector((Cc(a) * .36, S(a) * .36, L)); md = b0.lerp(tp, .5) + Vector((-S(a), Cc(a), 0)) * .09; m.tube([b0, md, tp], [.062, .042, .006], 5, cap=False, twist=2, col=BARK * 1.1, glow=.4, region='bark', bone='crown', sharp=45)
        for q in (.45, .72): c0 = b0.lerp(tp, q) + (md - b0.lerp(tp, .5)) * (1 - abs(q - .5) * 2); cone(m, c0, c0 + Vector((Cc(a + 1.9 * (1 if q < .6 else -1)) * .20, S(a + 1.9 * (1 if q < .6 else -1)) * .20, .16)), .024, 3, 'crown', BARK, .3, 'bark')
    # 面具：八張，各自有骨頭（掉血時一張張脫落）
    MK = [(-1.57, .52, .42, 1), (-.62, .62, .31, 0), (-2.50, .58, .33, 2), (.30, .46, .31, 0), (2.85, .42, .30, 2), (1.25, .55, .31, 1), (2.05, .30, .28, 0), (-1.45, 1.10, .27, 2), (-2.05, -.10, .25, 0)]
    for k, (a, el, sz, ty) in enumerate(MK):
        n = Vector((Cc(a) * Cc(el), S(a) * Cc(el), S(el))); c = O + Vector((n.x * 1.06, n.y, n.z * .96)) * .80; sd = Vector((-S(a), Cc(a), 0)); sd = -sd if False else sd; upv = n.cross(sd); upv = upv if upv.z > 0 else -upv; roll = .35 * S(k * 2.6) if k else .06; s2 = sd * Cc(roll) + upv * S(roll); u2 = upv * Cc(roll) - sd * S(roll); bn = f'm{k}'; B[bn] = (tuple(c - n * .05), 'core'); br = [.10, -.16, .22][ty]
        def fc(u, v, z=0):  # 臉的高度場：額、眉骨、鼻、嘴、下巴
            x = (u - .5) * 2; y = (v - .5) * 2; w = .78 * (1 - .66 * max(0, -y) ** 2.4 - .52 * max(0, y) ** 3.4); r2 = min(1, x * x * .9 + y * y * .55); h = .34 * math.sqrt(max(0, 1.02 - r2)); h += .13 * math.exp(-(x * 5.2) ** 2) * smooth(.62, -.02, y) * smooth(-.36, -.16, y); h += .06 * math.exp(-((y - .34 - br * abs(x)) * 6.5) ** 2); h -= .11 * math.exp(-(((abs(x) - .40) * 4.2) ** 2 + ((y - .14 - br * (abs(x) - .4)) * 6) ** 2)); h -= [.05, .10, .13][ty] * math.exp(-((x * [2.6, 2.2, 1.5][ty]) ** 2 + ((y + .52 - [0, -.10, .16][ty] * x * x * 3) * [7, 5, 6][ty]) ** 2)); return c + (s2 * x * w + u2 * y + n * (h + z)) * sz
        crk = 1 if k % 3 == 1 else 0; col_ = [BONEC * 1.05, mix(BONEC, RED, .25), mix(BONEC, P['ink'], .28)][ty]
        m.sheet(fc, 9, 11, col=lambda p, uv, ty=ty, col_=col_: mix(col_, RED * .8, .75 * (ty != 1) * smooth(.10, .05, abs(uv[1] - .24 + .05 * abs(uv[0] - .5))) * (abs(uv[0] - .5) < .16) + .6 * (ty == 2) * smooth(.06, .02, abs(uv[1] - .72)) * (abs(uv[0] - .5) > .12)), glow=.16, region='skin', bone=bn, sharp=50)
        for sx in (-1, 1):  # 眼縫：深色凹槽，裡面有紅光
            ex = .5 + sx * .20; ey = .57 + br * .02; dr = br * .6 * sx; oc = [fc(ex + dx * .135, ey + dy * [.034, .050, .062][ty] + dr * dx * .10 * sx * sx, .012) for dx, dy in ((-1, 0), (-.5, 1), (.4, 1.1), (1, .2), (.4, -.8), (-.5, -.7))]; m.add(oc + [fc(ex, ey, .018)], [(6, i, (i + 1) % 6) for i in range(6)], None, col=RED, glow=lambda p, uv: 1.0, bone=bn); m.tube([fc(ex + dx * .13, ey + .045 + dr * dx * .10 * sx, .012) for dx in (-1, 0, 1)], [.004, .014, .004], 3, col=INK, bone=bn)
        mw = [.10, .13, .20][ty]; pts = [fc(.5 + dx * mw, .24 + [0, -.035, .05][ty] * dx * dx, .012) for dx in (-1, -.5, 0, .5, 1)]; m.tube(pts, [.006, .5 * sz * .07, sz * .05, .5 * sz * .07, .006], 4, flat=.5, col=INK * .8, glow=.0, bone=bn)
        if ty == 2:
            for q in range(5): p0 = fc(.5 + (q - 2) * .07, .245 + .010 * (q - 2) ** 2, .02); cone(m, p0, p0 - u2 * .055 * sz * 2, .012, 3, bn, P['paper'] * .8, 0, 'plain')
        if ty == 1: [m.tube([fc(.5 + sx * .20, .53, .012), fc(.5 + sx * .23, .42, .012), fc(.5 + sx * .21, .30, .012)], [.004, .011, .004], 3, col=RED * .8, glow=.5, bone=bn) for sx in (-1, 1)]
        for q in range(3): p0 = fc(.2 + .3 * q, .97, -.02); m.tube([p0, p0 + u2 * .10 + n * -.06, p0 - n * .16 + u2 * .04], .014, 3, cap=False, col=BARK, region='bark', bone=bn)
    B['crown'] = ((0, 0, 1.36), 'core')
    from export import Rig
    N = len(LG); ph = [0, .5, .15, .65, .3, .8, .45]
    def tw(k, amt): a = LG[k][0]; return (-S(a) * -amt, Cc(a) * -amt, 0)   # 繞水平切線軸抬腿：正值=抬起
    def L(d, k, lift, sweep=0, bend=0): a = LG[k][0]; d[f'l{k}a'] = dict(r=(S(a) * lift, -Cc(a) * lift, sweep)); d[f'l{k}b'] = dict(r=(-S(a) * bend, Cc(a) * bend, 0)); return d
    def mk(d, t, amt=1): [d.__setitem__(f'm{k}', dict(r=(4 * amt * sn(t, 1, k * .13), 5 * amt * sn(t, 1, k * .31), 7 * amt * sn(t, 1, k * .21)), s=1 + .03 * amt * sn(t, 2, k * .17))) for k in range(len(MK))]; return d
    def idle(t): d = dict(core=dict(t=(0, 0, .05 * sn(t)), r=(3 * sn(t, 1, .2), 3 * sn(t, 1, .45), 4 * sn(t, 1, .1)), s=1 + .02 * sn(t, 1, .1)), crown=dict(r=(4 * sn(t, 1, .4), 4 * sn(t, 1, .1), 0))); [L(d, k, 4 * sn(t, 1, ph[k]) - 3 * sn(t), 0, 5 * sn(t, 1, ph[k] + .2)) for k in range(N)]; return mk(d, t)
    def walk(t): d = dict(core=dict(t=(0, 0, .07 * sn(t, 2)), r=(10 + 4 * sn(t, 2, .2), 5 * sn(t), 7 * sn(t, 1, .2))), crown=dict(r=(-10 + 6 * sn(t, 2, .5), 6 * sn(t), 0))); [L(d, k, 30 * max(0, sn(t, 1, ph[k])), 20 * Cc(TAU * (t + ph[k])) * (1 if Cc(LG[k][0]) > 0 else -1), 16 * max(0, sn(t, 1, ph[k]))) for k in range(N)]; return mk(d, t, 1.4)
    def dash(t):  # 收縮蓄力 0.95 秒 → 翻滾衝撞
        w = key(t, [(0, 0), (.40, 1), (.58, 1.05), (.62, 0), (1, 0)]); g = key(t, [(.58, 0), (.66, 1), (.92, 1), (1, 0)]) if t > .58 else 0; spin = 720 * ease(max(0, min(1, (t - .60) / .38))); d = dict(core=dict(t=(0, .34 * w, -.20 * w + .10 * g), r=(-17 * w + spin, 0, 4 * w * sn(t, 18)), s=1 + .03 * w + .06 * g), crown=dict(r=(-8 * w, 0, 0), s=1 + .10 * w)); [L(d, k, (6 if LG[k][0] < -.3 and LG[k][0] > -2.8 else 34) * w + 46 * g, 0, (-16 if LG[k][0] < -.3 and LG[k][0] > -2.8 else 58) * w + 74 * g) for k in range(N)]; return mk(d, t * 3, 1 + 2 * w)
    def spike(t):  # 根足高舉後插地
        u = key(t, [(0, 0), (.20, 1), (.30, -1), (.80, -.9), (1, 0)]); a, s = max(0, u), max(0, -u); d = dict(core=dict(t=(0, 0, .30 * a - .24 * s), r=(0, 0, 10 * sn(t, 6) * s)), crown=dict(s=1 + .12 * s)); [L(d, k, 52 * a - 6 * s, 0, 30 * a + 10 * s) for k in range(N)]; return mk(d, t * 4, 1 + 1.5 * s)
    def hit(t): d = idle(t); d['core'] = dict(t=(0, 0, -.2), r=(0, 10 * sn(t), 0)); return d
    def die(t): k0 = ease(min(1, t * 1.4)); d = dict(core=dict(t=(0, 0, -.42 * k0), r=(8 * sn(t, 5) * (1 - k0), 12 * k0, 0), s=1 - .06 * k0)); [L(d, k, 20 * k0, 0, -24 * k0) for k in range(N)]; return mk(d, t * 5, 2 * (1 - k0))
    def rise(t): k0 = key(t, [(0, 1), (.5, .3), (.72, -.12), (1, 0)]); d = dict(root=dict(t=(0, 0, -1.7 * max(0, k0))), core=dict(r=(0, 0, 240 * max(0, k0)), s=1 + .10 * max(0, -k0) * 8), crown=dict(s=max(.2, 1 - max(0, k0)))); [L(d, k, 62 * max(0, k0) + 160 * max(0, -k0), 0, -30 * max(0, k0)) for k in range(N)]; return mk(d, t * 3, 2 * max(0, k0) + 1)
    return m, Rig(B), dict(idle=(16, 2.4, 1, idle), walk=(16, 1.0, 1, walk), atk=(32, 1.6, 0, dash), alt=(24, 1.5, 0, spike), hit=(12, 1.4, 1, hit), die=(16, 1.2, 0, die), rise=(24, 2.0, 0, rise))

# ---------- 吞魂者：大腹巨口，封繩早已掙斷 ----------
def devourer():
    m = Mesh(203); R = m.rng; HIDE = mix(P['ink'], P['poison'], .20) * 1.5; HIDEL = mix(P['ink'], P['poison'], .34) * 1.9; O = Vector((0, 0, .98))
    # 肚子：下垂、不對稱；前面是半透的皮（shader 另外畫出肚裡的光）
    def belly(p, n):
        sag = max(0, -n.z); fr = max(0, -n.y); q = Vector((p.x * (1 + .10 * sag), p.y * (1 + .12 * fr * (1 - abs(n.z))) - .07 * sag, p.z - .06 * sag + .025 * S(n.x * 5 + 1)))
        if n.z > .34: r = math.hypot(n.x, n.y) / .94; q.z = .36 - .62 * (1 - min(1, r) ** 2.2); q.x *= 1.02
        return q
    vs = m.blob(1.0, O, 4, (.98, .90, .84), amp=.07, freq=1.4, fn=belly, col=lambda p, uv: mix(P['blood'] * .35, P['ink'], .3) if uv[1] > .69 else mix(HIDE, HIDEL, smooth(.3, -.7, p.y) * smooth(1.55, .95, p.z)), glow=lambda p, uv: .0 if uv[1] > .69 else .50 * smooth(.05, -.55, p.y) * smooth(1.60, 1.05, p.z) * smooth(.12, .40, p.z), region='skin', bone='belly', sharp=80, rep=(3, 3))
    # 上顎與頭丘：整個掀開
    hc = Vector((0, .20, 1.62))
    def skull(p, n): return Vector((p.x, p.y - .10 * max(0, -n.y), p.z * (1 if n.z > 0 else .12) + .10 * math.exp(-(n.x * 3) ** 2) * max(0, n.z)))
    m.blob(.80, hc, 3, (1.02, .98, .60), amp=.16, freq=2.2, fn=skull, col=lambda p, uv: mix(HIDE * .85, BARK, .5 + .4 * noise.noise(p * 3)), glow=.45, region='bark', bone='jaw', sharp=60, rep=(2, 3))
    m.blob(.34, (0, .06, .90), 1, (1.1, 1.05, .35), amp=.2, col=VIO, glow=.80, region='flame', bone='body')   # 喉底的光
    m.lathe([(.74, 1.545), (.60, 1.60), (.40, 1.66), (.02, 1.70)], 16, center=(0, .16, 0), rib=.05, ribn=8, col=mix(P['blood'] * .5, VIO, .25), region='skin', bone='jaw', sharp=60)   # 上顎
    # 兩排亂牙
    for up in (0, 1):
        n = 17 if up else 15
        for k in range(n):
            a = lerp(-math.pi - .30, .30, (k + .5) / n) + .04 * S(k * 5 + up); big = 1 + .75 * (k % 4 == 1) + .25 * S(k * 3.3); r = (.80 if up else .86); b0 = Vector((Cc(a) * r * 1.0, S(a) * r * .95 + (.16 if up else .02), 1.60 if up else 1.34)); L = (.27 if up else .24) * big; d = Vector((-Cc(a) * .12 + .15 * S(k * 2), -S(a) * .10 - .10, -1 if up else 1)); cone(m, b0, b0 + d * L, .062 * (big ** .4), 5, 'jaw' if up else 'body', lambda p, uv: mix(P['paper'] * .95, P['ink'], .45 * (1 - uv[1]) ** 2), 0, 'plain', (Cc(a) * .03, S(a) * .03, 0))
    m.tube([(Cc(a) * .90, S(a) * .86 + .02, 1.33 + .02 * S(a * 9)) for a in [lerp(-math.pi - .5, .5, k / 20) for k in range(21)]], lambda t: .070 + .016 * S(t * 40), 6, col=mix(HIDEL, P['blood'], .30), glow=.15, region='skin', bone='body', cap=True); m.tube([(Cc(a) * .84, S(a) * .84 + .15, 1.63 + .02 * S(a * 7)) for a in [lerp(-math.pi - .4, .4, k / 18) for k in range(19)]], lambda t: .060 + .014 * S(t * 37), 6, col=mix(HIDEL, P['blood'], .30), region='skin', bone='jaw')
    # 眼：一堆大小不一，偏一邊
    for k, (x, y, z, r) in enumerate(((-.34, -.50, 1.86, .085), (-.12, -.56, 1.97, .055), (.20, -.55, 1.90, .105), (.44, -.38, 1.94, .050), (-.52, -.30, 1.96, .045), (.05, -.44, 2.08, .038))): m.blob(r, (x, y, z), 1, col=mix(VIO, P['frost'], .30), glow=1, bone='jaw'); m.tube([(x - r * 1.2, y - .02, z + r * .5), (x, y - r * .62, z + r * 1.05), (x + r * 1.2, y - .02, z + r * .45)], r * .34, 4, col=BARK * .8, region='bark', bone='jaw')
    # 舌
    m.tube([(0, -.10, 1.46), (.04, -.48, 1.50), (.08, -.86, 1.40), (.02, -1.10, 1.14), (-.08, -1.18, .84), (.02, -1.16, .60)], [.17, .16, .135, .105, .075, .012], 8, flat=.45, up=(1, 0, 0), col=lambda p, uv: mix(P['blood'] * .75, VIO, .35 + .4 * uv[1]), glow=.18, region='skin', bone=lambda p: {'t0': smooth(-.85, -.45, p.y), 't1': (1 - smooth(-.85, -.45, p.y)) * smooth(1.0, 1.25, p.z), 't2': (1 - smooth(-.85, -.45, p.y)) * (1 - smooth(1.0, 1.25, p.z))}, sharp=70)
    # 背脊：骨刺、殘幡、被吞者的燈骨架
    for k in range(11): x = .62 * S(k * 2.4) * (1 - k / 16); y = .30 + .055 * k; z = 2.10 - .055 * k - .20 * abs(x); L = .34 + .22 * S(k * 1.7); m.tube([(x, y, z - .05), (x * 1.15, y + .10, z + L * .55), (x * 1.2 + .04 * S(k), y + .26, z + L)], [.075, .05, .004], 5, cap=False, col=BARK * (1 + .2 * S(k)), glow=.4, region='bark', bone='jaw', sharp=40)
    # 封印繩：繞肚兩圈，垂紙符，前面斷開
    for q, (z, r, a0, a1) in enumerate(((1.20, 1.03, .62, TAU - .42 + 1.0), (.72, 1.04, -.30, TAU - 1.35))):
        ring = lambda a: Vector((Cc(a - 1.2) * r * (1.0 if z < 1 else .97), S(a - 1.2) * r * .93, z + .05 * S(a * 2 + q))); K = 26; m.tube([ring(lerp(a0, a1, k / K)) for k in range(K + 1)], .050, 6, col=mix(P['paper'], P['ink'], .42), region='rope', bone='belly'); e = ring(a1); m.tube([e, e + Vector((-.05, -.10, -.14)), e + Vector((.02, -.12, -.36))], [.05, .045, .02], 5, col=mix(P['paper'], P['ink'], .45), region='rope', flut=lambda p, uv: uv[1] * .6, bone='belly')
        for k in range(6): a = lerp(a0, a1, (k + .5) / 6 + .02 * S(k * 3)); p0 = ring(a); o = Vector((Cc(a - 1.2), S(a - 1.2), 0)); sd = Vector((-o.y, o.x, 0)); m.sheet(lambda u, v, p0=p0, o=o, sd=sd, k=k: p0 + o * (.055 + .03 * v) + sd * (u - .5) * .15 + Vector((0, 0, -.03 - (.26 + .05 * S(k)) * v)), 1, 4, col=P['paper'] * .62, region='talisman', flut=lambda p, uv: uv[1] * .7, bone='belly')
    # 長臂：瘦骨、巨爪
    for sx, b in ((-1, 'L'), (1, 'R')):
        m.tube([(sx * .72, .10, 1.50), (sx * 1.02, .10, 1.58), (sx * 1.24, .02, 1.36), (sx * 1.32, -.04, 1.08)], [.17, .135, .095, .085], 8, col=HIDE * 1.1, glow=.35, region='bark', bone='arm' + b, cap=False, tone=.3, sharp=50); m.blob(.105, (sx * 1.32, -.03, 1.06), 1, col=BARK, glow=.4, region='bark', bone='fore' + b)
        m.tube([(sx * 1.32, -.03, 1.08), (sx * 1.36, -.14, .82), (sx * 1.30, -.30, .52), (sx * 1.26, -.38, .36)], [.080, .100, .072, .085], 8, col=HIDE, glow=.35, region='bark', bone='fore' + b, cap=False, tone=.3, sharp=50); m.blob(.13, (sx * 1.25, -.42, .29), 1, (1.1, 1.2, .8), amp=.2, col=HIDE, region='bark', bone='hand' + b)
        for k in range(4): a = (k - 1.5) * .42; p0 = Vector((sx * 1.25 + S(a) * .11, -.50, .28)); d = Vector((S(a) * .8, -1, 0)).normalized(); m.tube([p0, p0 + d * .15 + Vector((0, 0, .07)), p0 + d * .27 + Vector((0, 0, -.05)), p0 + d * .33 + Vector((0, 0, -.24))], [.050, .044, .034, .003], 5, cap=False, col=lambda p, uv: mix(HIDE, P['paper'] * .6, smooth(.55, .9, uv[1])), region='bark', bone='hand' + b, sharp=45)
        # 短腿
        m.tube([(sx * .46, .06, .62), (sx * .62, -.04, .34), (sx * .58, -.02, .10)], [.27, .22, .17], 8, col=HIDE, glow=.3, region='bark', bone='leg' + b, cap=False, tone=.3, sharp=60); m.blob(.20, (sx * .60, -.12, .09), 1, (1.1, 1.45, .5), amp=.15, cut=-.09, col=HIDE * .9, region='bark', bone='leg' + b)
        for k in range(3): cone(m, (sx * .60 + (k - 1) * .13, -.34, .08), (sx * .60 + (k - 1) * .17, -.50, .01), .05, 4, 'leg' + b, P['paper'] * .5)
    B = dict(root=((0, 0, 0), None), body=((0, .05, .60), 'root'), belly=((0, .10, .80), 'body'), jaw=((0, .72, 1.50), 'body'), t0=((0, -.10, 1.46), 'body'), t1=((.06, -.70, 1.46), 't0'), t2=((0, -1.12, 1.10), 't1'))
    for sx, b in ((-1, 'L'), (1, 'R')): B['arm' + b] = ((sx * .74, .10, 1.50), 'body'); B['fore' + b] = ((sx * 1.32, -.03, 1.08), 'arm' + b); B['hand' + b] = ((sx * 1.26, -.38, .36), 'fore' + b); B['leg' + b] = ((sx * .46, .06, .60), 'root')
    from export import Rig
    def arms(d, sh=(0, 0), el=0, wr=0, asym=0): [d.update({'arm' + b: dict(r=(sh[0] + asym * sx, sh[1] * sx, 0)), 'fore' + b: dict(r=(el, 0, 0)), 'hand' + b: dict(r=(wr, 0, 0))}) for sx, b in ((-1, 'L'), (1, 'R'))]; return d
    def tong(d, a, t, w=1): d.update(t0=dict(r=(a, 6 * sn(t), 0)), t1=dict(r=(a * .7 + 8 * w * sn(t, 1, .2), 8 * sn(t, 1, .15), 0)), t2=dict(r=(a * .5 + 14 * w * sn(t, 1, .4), 12 * sn(t, 1, .3), 0))); return d
    def idle(t): b = sn(t); return tong(arms(dict(body=dict(r=(2 * b, 2 * sn(t, 1, .25), 0)), belly=dict(s=(1 + .025 * b, 1 + .025 * b, 1 - .02 * b)), jaw=dict(r=(-10 - 6 * b, 0, 0))), (3 * b, 2 * b), -6, 4 * b), 0, t)
    def walk(t): s = sn(t); q = abs(sn(t, 1, .05)); return tong(arms(dict(body=dict(t=(.07 * s, 0, .07 * q), r=(7, 9 * s, 8 * s)), belly=dict(s=(1 + .05 * (.5 - q), 1 + .05 * (.5 - q), 1 + .06 * (q - .5)), r=(0, -5 * sn(t, 1, .1), 0)), jaw=dict(r=(-12 - 9 * sn(t, 2, .3), 0, 0)), legL=dict(r=(-28 * s, 0, 0), t=(0, 0, .12 * max(0, sn(t, 1, .25)))), legR=dict(r=(28 * s, 0, 0), t=(0, 0, .12 * max(0, -sn(t, 1, .25))))), (-6, 0), -8 - 6 * s, 6, 26 * s), 0, t, 1.5)
    def atk(t):  # 雙臂高舉後連拍
        u = key(t, [(0, 0), (.42, 1), (.56, 1.05), (.63, -1), (.80, -.85), (1, 0)]); a, s = max(0, u), max(0, -u); return tong(arms(dict(body=dict(r=(-16 * a + 22 * s, 0, 0), t=(0, .10 * a - .16 * s, .10 * a - .08 * s)), belly=dict(s=(1 + .06 * s, 1 + .06 * s, 1 - .07 * s + .04 * a)), jaw=dict(r=(-36 * a - 8 * s, 0, 0)), legL=dict(r=(-12 * s, 0, 0)), legR=dict(r=(-12 * s, 0, 0))), (-138 * a - 40 * s, 12 * a), -30 * a - 8 * s, -20 * a + 20 * s), 22 * a, t, 1 + a)
    def inhale(t):  # 1 秒張開 → 猛吸 → 合上
        o = key(t, [(0, 0), (.30, .82), (.40, 1), (.86, 1.05), (.92, -.15), (1, 0)]); sh = o * .5 * sn(t, 14); g = key(t, [(.38, 0), (.86, 1), (1, .9)]) if t > .38 else 0; return tong(arms(dict(body=dict(r=(-10 * o + 12 * o * (t > .4), 0, sh), t=(0, -.10 * o, -.06 * o)), belly=dict(s=(1 + .13 * g - .05 * o * (t < .4), 1 + .13 * g, 1 + .07 * g)), jaw=dict(r=(-56 * o + sh * 3, 0, sh * 2)), legL=dict(r=(-8 * o, -8 * o, 0)), legR=dict(r=(-8 * o, 8 * o, 0))), (-26 * o, 40 * o), -34 * o, -10), 30 * o, t * 3, 1 + o)
    def hit(t): b = sn(t); return tong(arms(dict(body=dict(r=(-14 + 3 * b, 5 * b, 0), t=(0, .06, -.12)), belly=dict(s=(.90, .90, .92 + .02 * b)), jaw=dict(r=(-34 - 6 * b, 0, 9 * b))), (24, 26), -10, 20), 14, t, 1.6)
    def die(t): k = ease(min(1, t * 1.3)); return tong(arms(dict(body=dict(r=(-8 * k, 6 * sn(t, 5) * (1 - k), 0), t=(0, 0, -.12 * k)), belly=dict(s=1 + .22 * k), jaw=dict(r=(-60 * k, 0, 0))), (-40 * k, 50 * k), -30 * k, 0), 26 * k, t * 3, 2)
    def rise(t): k = key(t, [(0, 1), (.5, .35), (.72, -.10), (1, 0)]); r = key(t, [(.52, 0), (.74, 1), (.88, .9), (1, 0)]) if t > .52 else 0; q = max(0, k); return tong(arms(dict(root=dict(t=(0, 0, -2.1 * q)), body=dict(r=(-18 * r + 20 * q, 0, 0)), belly=dict(s=(1 + .06 * r, 1 + .06 * r, 1)), jaw=dict(r=(-54 * r, 0, 5 * r * sn(t, 9)))), (-120 * q - 20 * r, 46 * r), -30 * q - 20 * r, 0), 30 * r, t * 2, 1 + r)
    return m, Rig(B), dict(idle=(16, 2.8, 1, idle), walk=(20, 1.5, 1, walk), atk=(32, 1.9, 0, atk), alt=(36, 2.6, 0, inhale), hit=(12, 1.2, 1, hit), die=(16, 1.2, 0, die), rise=(24, 2.0, 0, rise))
ALL = dict(summoner=summoner, colossus=colossus, splitter=splitter, devourer=devourer)
def _t(o, n):
    def g(): import titans; r = o(); f = titans.TC[n]; return f(), r[1], r[2], f.opt
    return g
for _n in ('summoner', 'colossus', 'splitter', 'devourer'): ALL[_n] = _t(ALL[_n], _n)
