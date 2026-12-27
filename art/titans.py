# 召喚師與三個 Boss 的雕塑版外型。骨架與動作沿用 heroes.py。
import math, numpy as np, random
from sculpt import *
import mats as M
import heroes as H
from mathutils import Vector
from lib import P as C, mix, hexc, leaf, lerp as LP, smooth
from spirits import flick, look, S_, C_, folds, bell, tile_eave
from foes import rag, bk, eye
TC = {}
def model(name, **opt):
    def d(f): f.opt = opt; TC[name] = f; return f
    return d
LAMP = np.array([1., .36, .055]); NIGHT = (.030, .044, .080); STRAWC = (.46, .29, .125); ROBEC = (.075, .125, .19); PALEC = (.50, .46, .38); RUST = (.30, .075, .022)
def curl(x, y, r=.4, turns=1.5, w=.16):
    """捲雲紋（單位格內），回傳 0..1"""
    d = np.hypot(x, y); an = np.arctan2(y, x); return ss(w, w * .55, np.abs(((d / r * turns - an / TAU) % 1) - .5) * 1.0 * r / turns * 2) * ss(r * 1.08, r * .98, d)

@model('summoner', tris=8400, size=592)   # 貼圖總量上限 60 MB：頭目輪流載入，只省得到一份
def summoner():
    s = Sculpt(101, .0075); m = s.x
    tilt = rot(-5, -5, 0); hc = np.array([0, .010, 1.555]); HI = np.linalg.inv(tilt).T
    def hl(P): return (P - hc.astype(F32)) @ np.asarray(tilt, F32)
    def straw(P, N, ao, cav, t):   # 斗笠：放射竹篾＋同心綑圈的編紋、日曬深淺、破口
        L = hl(P); a = np.arctan2(L[:, 1], L[:, 0]); r = np.hypot(L[:, 0], L[:, 1]); n = noise(P, 7, 3, 3); w1 = np.cos(a * 60); w2 = np.cos(r * 210); wv = np.maximum(w1 * .5 + .5, w2 * .5 + .5 - .25 * (w1 > 0)); f = noise(np.stack([a * 9, r * 2.2, 0 * a], 1), 3, 2, 5); c = np.array([STRAWC]) * (.42 + .55 * wv * .6 + .8 * (n - .5) + .55 * (f - .5) + .25)[:, None]; b = ss(.012, .007, np.abs(r - .30)) + ss(.010, .006, np.abs(r - .165)); c = c * (1 - .8 * np.minimum(b, 1))[:, None] + np.array([RUST]) * np.minimum(b, 1)[:, None] * .9; c = c * (.4 + .6 * ao)[:, None] * (1 - .5 * ss(-.05, -.6, cav))[:, None]; under = N @ np.asarray(tilt, F32)[:, 2] < -.05; c[under] *= .45; return dict(rgb=c, glow=0., gloss=.22, h=.004 * wv + .004 * np.minimum(b, 1))
    straw.reg = 'rope'
    robe = M.cloth(ROBEC, trim=(.60, .33, .09), trimf=lambda P, t: ss(.010, .005, np.abs(P[:, 2] - .455)) + ss(.006, .003, np.abs(P[:, 2] - .485)), seed=4); eyes = lambda P: M.line(P, [(.024, 1.436), (.050, 1.443), (.076, 1.434)], .0085, .003, True) * (P[:, 1] < -.05)
    lx, ly, lz = .535, -.595, 2.13; t0 = lz - .16
    def lpaper(P, N, ao, cav, t):   # 燈紙：彎月與雲的剪影
        x, y, z = P[:, 0] - lx, P[:, 1] - ly, P[:, 2] - (t0 - .13); a = np.arctan2(y, x); n = noise(P, 22, 3, 3); u = ((a / TAU * 6) % 1 - .5) * .10; mo = ss(.036, .031, np.hypot(u, z - .01)) * (1 - ss(.032, .027, np.hypot(u - .016, z - .02))); k = ss(.043, .036, np.abs(u)) * 1.; c = np.array([[.86, .56, .24]]) * (.75 + .4 * n)[:, None]; return dict(rgb=c * (1 - .85 * mo)[:, None], glow=cl((.70 + .5 * (n - .5) + .30 * np.exp(-(z / .07) ** 2)) * (.55 + .45 * k) * (1 - .8 * mo)), gloss=.2, h=.003 * n)
    lpaper.reg = 'paper'
    def face(P, N, ao, cav, t):   # 臉藏在斗笠的影子裡，只有一雙燈色的眼睛
        n = noise(P, 6, 3, 2); x, z = np.abs(P[:, 0]), P[:, 2]; fr = P[:, 1] < -.03; dn = ss(1.49, 1.38, z); c = np.array([[.010, .010, .014]]) * (.6 + .8 * n)[:, None] + np.array([[.020, .012, .009]]) * dn[:, None]
        ex, ez = x - .043, z - (1.452 + .10 * (x - .043)); r = np.hypot(ex / .024, ez / .0165); e = ss(1.05, .72, r) * fr; h = ss(2.6, 1.0, r) * fr; return dict(rgb=c * (1 - e)[:, None] + np.array([[1., .80, .45]]) * e[:, None], glow=cl(e + .10 * h), gloss=.02, h=.004 * n)
    face.reg = 'skin'
    def hand(P, N, ao, cav, t):   # 手：曬過的膚色，指縫是墨、指節微紅
        n = noise(P, 26, 2, 4); k = ss(-.02, -.30, cav); c = np.array([[.56, .325, .185]]) * (.80 + .34 * n)[:, None] * (.42 + .58 * ao)[:, None]; c = c * (1 + np.array([[.16, -.02, -.06]]) * ss(.05, .5, cav)[:, None]) * (1 - .72 * k)[:, None]; return dict(rgb=c, glow=0., gloss=.26, h=.002 * n)
    hand.reg = 'skin'
    s.mats = dict(face=face, robe=robe, straw=straw, skin=hand, guard=M.cloth((.030, .046, .085), trim=(.80, .46, .13), trimf=lambda P, t: ss(.006, .003, np.abs((P[:, 1] + .232) + .25 * (P[:, 2] - 1.02))) * (P[:, 0] > 0) + ss(.006, .003, np.abs(P[:, 2] - .925)) * (P[:, 0] < 0), seed=12), dark=M.flat((.012, .014, .022), .2), wrap=M.cloth(RUST, seed=6), leg=M.cloth((.055, .080, .120), seed=7), band=M.flat(PALEC, .1, var=.4, f=50, bump=.006, reg='rope'), sash=M.cloth((.36, .085, .020), trim=(.85, .47, .12), trimf=lambda P, t: ss(.007, .004, np.abs(P[:, 2] - .805)), seed=8), gold=M.gold(), wood=M.wood((.17, .095, .055), seed=9, st=(14, 14, 1.2), crackw=.4), gourd=M.flat((.48, .22, .055), .62, var=.35, f=8), hair=M.fur((.07, .08, .11), (.012, .012, .018), seed=7, st=(1, 1, .15), gloss=.5), paper=lpaper, tas=M.fur((.80, .36, .08), (.25, .07, .02), seed=5, st=(1, 1, .1)), tile=M.flat((.06, .085, .13), .5, var=.4))
    # 腿：綁腿、草鞋
    shin, sole = [], []
    for sx, b in ((-1, 'L'), (1, 'R')):
        W = lambda P, b=b: {'shin' + b: ss(.40, .30, P[:, 2]), 'leg' + b: 1 - ss(.40, .30, P[:, 2])}
        s.curve([(sx * .085, 0, .66), (sx * .097, -.02, .48), (sx * .10, -.01, .38)], [.100, .084, .058], k=.02, mat='leg', bone=W); i0 = len(m.v); m.tube([(sx * .10, -.01, .40), (sx * .104, .008, .30), (sx * .105, .020, .21), (sx * .101, .010, .12), (sx * .100, .0, .055)], [.090, .086, .077, .061, .057], 10, col=np.ones(3), region='cloth', bone=lambda p, b=b: {'shin' + b: smooth(.40, .30, p.z), 'leg' + b: 1 - smooth(.40, .30, p.z)}, sharp=70); m.tube([(sx * .100, .065, .062), (sx * .101, .010, .078), (sx * .103, -.070, .066), (sx * .105, -.150, .050), (sx * .106, -.185, .042)], [.030, .060, .060, .052, .022], 8, .80, up=(0, 0, 1), col=np.ones(3), region='cloth', bone='shin' + b, sharp=70); shin.append(range(i0, len(m.v)))
        i0 = len(m.v); m.slab((.150, .330, .036), (sx * .104, -.055, .018), None, bevel=.36, col=np.ones(3), region='rope', bone='shin' + b); m.tube([(sx * .040, -.010, .040), (sx * .075, -.075, .105), (sx * .103, -.105, .118), (sx * .135, -.075, .105), (sx * .168, -.010, .040)], .014, 4, col=np.ones(3), region='rope', bone='shin' + b, sharp=80); sole.append(range(i0, len(m.v)))
    # 長衣
    bb = lambda P: {'hip': ss(.95, .78, P[:, 2]) * ss(.44, .60, P[:, 2]) + .4 * ss(.60, .44, P[:, 2]), 'chest': 1 - ss(.95, .78, P[:, 2]), 'legL': .5 * ss(.62, .44, P[:, 2]) * (.3 + .7 * (P[:, 0] < 0)), 'legR': .5 * ss(.62, .44, P[:, 2]) * (.3 + .7 * (P[:, 0] > 0))}
    s.rev([(.20, .385), (.262, .40), (.228, .53), (.182, .67), (.158, .79), (.180, .93), (.205, 1.08), (.185, 1.20), (.09, 1.28)], warpf=lambda P: np.stack([P[:, 0], P[:, 1] / .84, P[:, 2]], 1), r=.008, k=.02, mat='robe', bone=bb, disp=folds(11, .026, .40, .75, 1.))
    for sx in (-1, 1): s.curve([(sx * .115, -.085, 1.27), (sx * .035, -.172, 1.10), (-sx * .060, -.158, .90)], [.030, .036, .030], .42, up=(0, -1, 0), k=.006, mat='band' if sx > 0 else 'wrap', bone='chest')
    s.rev([(.12, .735), (.183, .745), (.190, .80), (.183, .862), (.12, .87)], warpf=lambda P: np.stack([P[:, 0], P[:, 1] / .86, P[:, 2]], 1), r=.004, k=.006, mat='sash', bone='hip'); s.curve([(.196 * C_(a), .168 * S_(a), .803) for a in np.linspace(0, TAU, 19)], .0095, k=.003, mat='gold', bone='hip', smooth=False); s.ell((.02, -.176, .800), (.034, .020, .034), k=.006, mat='gold', bone='hip')
    s.rev([(.020, .0), (.056, .012), (.066, .055), (.034, .098), (.040, .118), (.046, .142), (.030, .168), (.013, .175), (.012, .195)], (-.205, -.085, .585), r=.003, k=.01, mat='gourd', bone='hip'); s.curve([(-.17, -.105, .80), (-.215, -.125, .72), (-.205, -.085, .685)], .009, k=.004, mat='wrap', bone='hip')
    # 頭
    s.ell((0, -.02, 1.425), (.118, .125, .140), k=.02, mat='face', bone='head'); s.ell((0, .015, 1.44), (.122, .120, .125), k=.01, mat='hair', bone='head'); s.curve([(0, -.140, 1.445), (0, -.158, 1.415), (0, -.146, 1.40)], [.010, .015, .009], k=.012, mat='face', bone='head')
    s.rev([(.08, 1.235), (.122, 1.250), (.150, 1.282), (.146, 1.330), (.128, 1.362), (.09, 1.370)], (0, -.015, 0), warpf=lambda P: np.stack([P[:, 0], P[:, 1] / 1.06 + .015, P[:, 2]], 1), r=.005, k=.006, mat='wrap', bone='head', disp=lambda P, t: .008 * np.sin(P[:, 2] * 90 + 3 * P[:, 0]))
    for a in (-.75, -.2, .35, 2.75, 3.35, 3.95): s.curve([(C_(a + 1.57) * .105, S_(a + 1.57) * .105, 1.45), (C_(a + 1.57) * .160, S_(a + 1.57) * .150, 1.33), (C_(a + 1.57) * .165, S_(a + 1.57) * .175, 1.18)], [.036, .028, .004], .5, k=.012, mat='hair', bone='head', flut=lambda P, t: .6 * t)
    # 斗笠
    def hd(P, t): L = hl(P); a = np.arctan2(L[:, 1], L[:, 0]); r = np.hypot(L[:, 0], L[:, 1]); return -.030 * ss(.30, .41, r) * ss(.60, .75, noise(np.stack([C_v(a), S_v(a), 0 * a], 1), 4, 2, 6))
    C_v, S_v = np.cos, np.sin
    s.rev([(.400, -.008), (.408, .008), (.350, .038), (.285, .078), (.210, .134), (.135, .208), (.074, .298), (.034, .385), (.020, .345), (.052, .245), (.120, .158), (.196, .088), (.272, .036), (.340, .000)], hc, R=tilt, r=.005, k=.004, mat='straw', bone='head', disp=hd); s.curve([hc + tilt @ np.array([.402 * C_(a), .402 * S_(a), .0]) for a in np.linspace(0, TAU, 33)], .0125, k=.004, mat='wood', bone='head', smooth=False); s.rev([(.046, .345), (.062, .366), (.050, .400), (.018, .440)], hc, R=tilt, r=.004, k=.006, mat='wrap', bone='head')
    # 頸巾
    s.curve([(S_(a) * .145, C_(a) * .135, 1.285 + .012 * S_(a * 3)) for a in np.linspace(0, TAU, 17)], .044, .8, k=.006, mat='wrap', bone='chest', smooth=False)
    # 臂
    grip = np.array([.335, -.265, 1.02]); aR = lambda P: {'armR': ss(-.10, -.02, P[:, 1]), 'foreR': 1 - ss(-.10, -.02, P[:, 1])}; aL = lambda P: {'armL': ss(-.10, -.02, P[:, 1]), 'foreL': 1 - ss(-.10, -.02, P[:, 1])}
    s.curve([(.185, .0, 1.215), (.275, -.055, 1.115), (.315, -.150, 1.02), (.328, -.215, 1.012)], [.082, .090, .092, .100], k=.02, mat='robe', bone=aR, disp=lambda P, t: .010 * np.sin(t * 26)); s.curve([(.327, -.205, 1.014), (.330, -.236, 1.014)], .104, k=.004, mat='sash', bone='foreR', smooth=False); s.curve([(.305, -.12, .985), (.325, -.18, .86), (.315, -.15, .74)], [.070, .075, .012], .45, up=(1, 0, 0), k=.04, mat='robe', bone='foreR', flut=lambda P, t: .6 * t)
    s.ell(grip + [.004, .030, 0], (.054, .046, .064), k=.010, mat='guard', bone='foreR')   # 手甲：蓋住手背，四指分明地扣住杖
    for z, r_ in ((-.054, .0150), (-.018, .0172), (.019, .0176), (.055, .0166)): s.curve([grip + [.050, .014, z], grip + [.058, -.030, z], grip + [.022, -.068, z - .002], grip + [-.026, -.066, z - .005], grip + [-.050, -.032, z - .007]], [r_ * 1.05, r_ * 1.12, r_, r_ * .98, r_ * .84], k=.0018, mat='skin', bone='foreR')
    s.curve([grip + [-.040, .026, .040], grip + [-.054, -.018, .066], grip + [-.030, -.058, .086], grip + [.004, -.070, .090]], [.020, .0185, .0165, .0135], k=.003, mat='skin', bone='foreR')
    s.curve([(-.185, .0, 1.215), (-.262, -.045, 1.085), (-.228, -.155, .975), (-.155, -.240, .940)], [.082, .088, .088, .094], k=.02, mat='robe', bone=aL, disp=lambda P, t: .010 * np.sin(t * 26 + 1)); s.curve([(-.168, -.226, .944), (-.146, -.250, .936)], .097, k=.004, mat='sash', bone='foreL', smooth=False); pc = np.array([-.082, -.330, .955])   # 空著的手結劍印：兩指豎起，其餘扣住
    s.curve([(-.158, -.236, .938), (-.116, -.286, .930), pc + [0, .004, -.008]], [.052, .044, .046], .85, k=.008, mat='guard', bone='foreL'); s.ell(pc + [0, 0, .012], (.050, .030, .050), k=.010, mat='skin', bone='foreL')
    r = m.sheet(lambda u, v: Vector(pc + [.010 + (u - .5) * .092 - .060 * v + .012 * S_(v * 3.2), -.034 - .110 * v - .016 * S_(v * 3.4 + .4), .070 + .195 * v]), 2, 5, col=C['paper'] * .95, region='talisman', flut=lambda p, uv: .5 * uv[1] ** 2, bone='foreL')   # 指間夾一張符：遠看也認得是召喚師
    for x, L, r_ in ((.030, .112, .0178), (-.012, .120, .0184)): s.curve([pc + [x, -.004, .040], pc + [x * .92 - .002, -.014, .040 + L * .52], pc + [x * .80 - .004, -.010, .040 + L]], [r_ * 1.08, r_, r_ * .78], k=.0018, mat='skin', bone='foreL')
    for x, r_ in ((-.040, .0165), (-.066, .0145)): s.curve([pc + [x * .86, .0, .044], pc + [x, -.036, .046], pc + [x * .92, -.050, .016], pc + [x * .80, -.034, -.004]], r_, k=.0018, mat='skin', bone='foreL')
    s.curve([pc + [.044, -.004, -.014], pc + [.036, -.044, .002], pc + [-.002, -.062, .012], pc + [-.030, -.064, .020]], [.021, .0185, .0165, .0130], k=.003, mat='skin', bone='foreL')
    # 杖：老枝、節瘤、銅環、彎鉤
    gx, gy = grip[0], grip[1]; st = [(gx + .03, gy + .02, .02), (gx + .01, gy + .01, .40), (gx - .005, gy, .75), (gx, gy, 1.02), (gx + .015, gy, 1.35), (gx - .012, gy + .02, 1.70), (gx + .022, gy + .015, 1.98), (gx + .060, gy - .04, 2.15), (gx + .105, gy - .15, 2.245), (gx + .175, gy - .275, 2.235), (gx + .200, gy - .33, 2.150)]
    pts = [np.array(p, float) for p in st]; cr = lambda a, b, c, d, u: .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3); fine = [cr(pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)], u) for i in range(len(pts) - 1) for u in (0, .5)] + [pts[-1]]; i0 = len(m.v); m.tube(fine, lambda t: .036 + .010 * abs(S_(t * 21)) * (t > .15) - .012 * max(0, t - .75) * 2, 8, twist=1.2, col=np.ones(3), region='bark', bone='staff', sharp=70); staff = range(i0, len(m.v))
    for p0, d, r in (((gx + .02, gy + .01, 1.86), (.15, .05, .15), .019), ((gx, gy + .02, 1.62), (-.12, .04, .12), .017), ((gx + .05, gy - .06, 2.17), (.08, .14, .14), .018), ((gx + .12, gy - .18, 2.245), (-.05, -.03, .12), .014)): p0 = np.array(p0); d = np.array(d); s.curve([p0, p0 + d * .5 + [0, 0, .03], p0 + d], [r, r * .7, .003], k=.012, mat='wood', bone='staff')
    for z in (1.10, 1.14, 1.80): s.rev([(.030, 0), (.047, .006), (.047, .020), (.030, .026)], (gx + .005, gy + .005, z), r=.003, k=.003, mat='gold', bone='staff')
    s.curve([(gx + .02 + C_(a) * .080, gy + .02, 1.90 + S_(a) * .080) for a in np.linspace(0, TAU, 17)], .0115, k=.003, mat='gold', bone='staff', smooth=False)
    for a in (-.9, -1.6, -2.3): c = np.array([gx + .02 + C_(a) * .080, gy + .02, 1.90 + S_(a) * .080]); s.curve([c + [C_(q) * .024, .006 * S_(q), -.022 + S_(q) * .024] for q in np.linspace(0, TAU, 9)], .0065, k=.002, mat='gold', bone='staff', smooth=False)
    s.curve([(gx + .012 * C_(a), gy + .012 * S_(a) + .004, 1.20 + .13 * a / 14) for a in np.linspace(0, 14, 30)], .030, .55, k=.004, mat='wrap', bone='staff', smooth=False)
    # 燈
    hexw = lambda P: (lambda a, r: np.stack([P[:, 0] * np.cos((a % (TAU / 6)) - TAU / 12) / .93, P[:, 1] * np.cos((a % (TAU / 6)) - TAU / 12) / .93, P[:, 2]], 1))(np.arctan2(P[:, 1], P[:, 0]), 0)
    K = 1.6; Z = lambda z: t0 + z * K   # 燈放大：俯視時要一眼看到
    m.tube([(lx, ly, lz + .035), (lx, ly, lz - .07), (lx, ly, lz - .20)], [.015, .013, .017], 5, col=np.array([.62, .36, .12]), region='rope', bone='lamp', sharp=80); m.tube([(lx + .046 * C_(a), ly, lz - .015 + .046 * S_(a)) for a in np.linspace(0, TAU, 9)], .013, 4, cap=False, col=np.array([.85, .55, .16]), region='metal', bone='lamp', sharp=80); tile_eave(s, (lx, ly, t0 + .012), .185, .055, .016, 'tile', 'lamp', 6, .040, TAU / 12, .036, k=.004); s.ell((lx, ly, t0 + .075), (.032, .032, .034), k=.008, mat='gold', bone='lamp')
    s.rev([(.080 * K, -.010 * K), (.116 * K, -.06 * K), (.128 * K, -.13 * K), (.116 * K, -.20 * K), (.080 * K, -.248 * K)], (lx, ly, t0), warpf=hexw, r=.004, k=.004, mat='paper', bone='lamp')
    for k in range(6): a = k / 6 * TAU; s.curve([(lx + C_(a) * r * K, ly + S_(a) * r * K, Z(z)) for r, z in ((.090, -.008), (.131, -.07), (.140, -.13), (.131, -.19), (.090, -.252))], .0125, k=.003, mat='wood', bone='lamp'); s.ell((lx + C_(a) * .196, ly + S_(a) * .196, t0 + .012), (.015, .015, .020), k=.004, mat='gold', bone='lamp')
    s.rev([(.05 * K, -.305 * K), (.082 * K, -.288 * K), (.104 * K, -.262 * K), (.096 * K, -.244 * K), (.06 * K, -.240 * K)], (lx, ly, t0), warpf=hexw, r=.004, k=.004, mat='wood', bone='lamp'); s.ell((lx, ly, Z(-.325)), (.030, .030, .030), k=.006, mat='gold', bone='lamp'); s.curve([(lx, ly, Z(-.34)), (lx, ly, Z(-.40)), (lx, ly - .004, Z(-.47))], [.016, .040, .028], k=.004, mat='tas', bone='lamp', flut=lambda P, t: .8 * t)
    # ---- 薄片：蓑衣、斗篷、圍巾、符紙（權重與舊版相同，貼圖另畫） ----
    def pstraw(P, N, U, ao): f = noise(np.stack([U[:, 0] * 16 + P[:, 0] * 3, U[:, 1] * .9, P[:, 2] * .6], 1), 1.6, 3, 4); k = ss(.30, .68, f); c = np.array([STRAWC]) * (.30 + .95 * k * (.55 + .45 * U[:, 1]) + .12 * U[:, 1])[:, None] * (.45 + .55 * ao)[:, None]; return dict(rgb=c, glow=0., gloss=.22, h=.012 * k)
    for lay, (n, z, r, L, wd) in enumerate(((17, 1.150, .262, .32, .135), (15, 1.215, .235, .29, .126), (13, 1.285, .185, .28, .116), (11, 1.315, .130, .22, .120))):
        for k in range(n):
            a = -2.62 + 5.24 * (k + .5 * (lay % 2) * .9) / (n - 1 + .5) + .05 * S_(k * 7.7 + lay); o = Vector((S_(a), C_(a) * .92, 0)); base = Vector((0, .02, z)) + o * r; d = o * (.78 + .12 * S_(k * 3.1)) + Vector((0, 0, -1.05 + .12 * S_(k * 5.3)))
            i0 = len(m.v); leaf(m, base, d, o + Vector((0, 0, .6)), L * (1 + .16 * S_(k * 4.7 + lay)), wd, 'chest', np.ones(3), .0, 'feather', flut=.42, curve=-.16, ridge=.12); s.paint.append((range(i0, len(m.v)), pstraw))
    NU, NV = 36, 10; edge = lambda u: 1 + .055 * S_(u * 23) + .045 * S_(u * 51 + 1) - .07 * (abs(u - .33) < .02) - .05 * (abs(u - .71) < .02); fold = lambda u, v: (.034 * S_(u * TAU * 4.5 + .6) + .016 * S_(u * TAU * 9 + 2)) * v; ang = lambda u: LP(H.CA0, H.CA1, u)
    outer = m.sheet(lambda u, v: H.cloak_pt(ang(u), (1 - v) * edge(u), fold(u, 1 - v)), NU, NV, region='cloth', bone='chest', sharp=70); inner = m.sheet(lambda u, v: H.cloak_pt(ang(1 - u), (1 - v) * edge(1 - u), fold(1 - u, 1 - v) - .022), NU, NV, region='cloth', bone='chest', sharp=70)
    for rng, nu, nv, flip in ((outer, NU, NV, False), (inner, NU, NV, True)):
        for i, idx in enumerate(rng): j, k = divmod(i, nu + 1); u = k / nu; m.bw[idx] = H.cloak_w(1 - u if flip else u, 1 - j / nv)
    def pcloak(P, N, U, ao):   # 夜色長斗篷：織紋、星點、金線捲雲與浪邊
        u, v = U[:, 0], U[:, 1]; n = noise(P, 5, 3, 3); w = noise(np.stack([u * 30, v * 9, 0 * u], 1), 8, 1, 2); c = lerp(np.array([[.060, .095, .165]]), np.array([[.020, .028, .055]]), ss(0, .75, v)[:, None]) * (.7 + .5 * n + .2 * (w - .5))[:, None] * (.45 + .55 * ao)[:, None]
        X = u * 5.2 * 2.4; g = np.zeros(len(P))
        for row, (vy, sc, off) in enumerate(((.165, 1.0, 0), (.285, .8, .5))): x = (X / sc + off) % 1 - .5; i = np.floor(X / sc + off); sg = np.where(i % 2 > 0, 1, -1); y = (v - vy) * 9.0 / sc; g = np.maximum(g, curl(x * sg, y, .40, 1.6, .075)); g = np.maximum(g, ss(.05, .03, np.abs(y + .36)) * ss(.5, .42, np.abs(x)))
        g = np.maximum(g, ss(.0065, .0035, np.abs(v - .045))); g = np.maximum(g, ss(.010, .006, np.abs(v - .075))); xx = (u - .5) * 2.35; yy = v - .47; ring = np.hypot(xx, yy); em = np.maximum(ss(.012, .007, np.abs(ring - .115)), ss(.088, .082, ring) * (1 - ss(.080, .074, np.hypot(xx - .030, yy - .030)))); g = np.maximum(g, em); st_ = vor(np.stack([u * 5.2, v * 2.2, 0 * u], 1), 6, 7); s0 = ss(.10, .04, st_[:, 0]) * (st_[:, 2] > .62) * ss(.30, .45, v); go = cl(g) * (.75 + .5 * noise(P, 30, 2, 8)); c = c * (1 - cl(g))[:, None] + np.array([[.95, .52, .12]]) * go[:, None] + np.array([[.45, .60, .80]]) * (s0 * .5)[:, None]; return dict(rgb=c, glow=.10 * em, gloss=.14 + .72 * cl(g), h=.003 * (w - .5) + .005 * cl(g))
    def plin(P, N, U, ao): n = noise(P, 6, 3, 5); return dict(rgb=np.array([[.34, .095, .022]]) * (.55 + .8 * n)[:, None] * (.45 + .55 * ao)[:, None], glow=0., gloss=.2, h=.004 * n)
    def shao(P): z = P[:, 2]; return (.58 + .42 * ss(.40, .30, z)) * (.66 + .34 * ss(.085, .17, z))   # 頂點算的遮蔽在大三角面上會變成扇形暗塊，綁腿改用解析值
    def pshin(P, N, U, ao): ao = shao(P); q = P[:, 2] * 19 + .55 * np.sin(np.arctan2(P[:, 1], P[:, 0] - np.sign(P[:, 0]) * .1)); e = np.abs((q % 1) - .5) * 2; n = noise(P, 9, 3, 4); k = P[:, 2] > .10; c = np.array([PALEC]) * (.50 + .50 * n)[:, None] * np.where(k, .52 + .48 * ss(1., .74, e), .8)[:, None] * (.4 + .6 * ao)[:, None]; return dict(rgb=c * .72, glow=0., gloss=.08, h=.010 * ss(1., .6, e) * k)
    def psole(P, N, U, ao): n = noise(P, 12, 3, 6); w = .5 + .5 * np.sin(P[:, 1] * 150); up = P[:, 2] > .045; c = np.array([STRAWC]) * (.45 + .5 * n + .3 * w)[:, None]; c[up] = np.array(RUST) * 1.1; return dict(rgb=c * (.45 + .55 * ao)[:, None], glow=0., gloss=.12, h=.008 * w)
    def pstaff(P, N, U, ao): a = U[:, 0] * TAU; f = noise(np.stack([np.cos(a) * 1.6, np.sin(a) * 1.6, P[:, 2] * 1.5], 1), 3.2, 4, 9); k = ss(.40, .62, f); w = noise(P, 14, 2, 3); c = np.array([[.175, .098, .055]]) * (.40 + 1.0 * k + .3 * (w - .5))[:, None] * (.5 + .5 * ao)[:, None]; return dict(rgb=c, glow=0., gloss=.30, h=.010 * k)
    s.paint += [(outer, pcloak), (inner, plin), (staff, pstaff)] + [(r, pshin) for r in shin] + [(r, psole) for r in sole]
    def pscarf(P, N, U, ao): v = U[:, 1]; n = noise(P, 7, 3, 6); b = ss(.012, .007, np.abs((v * 1.0) - .93)) + ss(.012, .007, np.abs(v - .89)) + ss(.05, .03, np.abs(U[:, 0] - .5) * -1 + .5); c = np.array([[.27, .040, .010]]) * (.5 + .8 * n)[:, None]; return dict(rgb=c * (1 - cl(b))[:, None] + np.array([[.62, .32, .08]]) * cl(b)[:, None], glow=0., gloss=.18, h=.004 * n)
    for k, (x, L, w) in enumerate(((-.05, 1.05, .058), (.05, .85, .050))):
        r = m.sheet(lambda u, v, x=x, L=L, w=w, k=k: Vector((x + (u - .5) * 2 * w * (1 + .4 * v) + .05 * S_(v * 5 + k) * v, .27 + .03 * k + .46 * v * L, 1.28 - L * v * .86 + .02 * S_(v * 9 + k * 2))), 2, 8, region='cloth', bone='chest'); s.paint.append((r, pscarf))
        for i, idx in enumerate(r):
            v = (i // 3) / 8; x3 = v * 3; j = min(2, int(x3)); f = x3 - j; q = {f's{j}': 1 - f * .5}; e = f's{min(2, j + 1)}'; q[e] = q.get(e, 0) + f * .5; m.bw[idx] = q if v > 0 else {'chest': 1}
    for k, (x, L) in enumerate(((.045, .40), (.105, .32))):   # 腰帶垂下的兩條帶尾
        r = m.sheet(lambda u, v, x=x, L=L, k=k: Vector((x + (u - .5) * (.052 + .022 * v) + .02 * S_(v * 3 + k * 2), -.186 - .075 * v ** .8 - .012 * k, .80 - L * v)), 2, 4, region='cloth', bone='hip', flut=lambda p, uv: uv[1] * .7); s.paint.append((r, pscarf))
    for a, L in ((2.55, .22), (3.6, .17), (.55, .19)):
        c = Vector(hc + tilt @ np.array([C_(a) * .392, S_(a) * .392, 0])); sd = Vector((-S_(a), C_(a), 0)) * .030; m.sheet(lambda u, v, c=c, sd=sd, L=L, a=a: c + sd * (u - .5) * 2 + Vector((.015 * S_(v * 3 + a), .015 * C_(v * 4), -L * v - .01)), 1, 3, col=C['paper'] * .85, region='talisman', flut=lambda p, uv: uv[1], bone='head')
    m.sheet(lambda u, v: Vector((gx + .10 + .042 * (u - .5) + .01 * S_(v * 4), gy + .02 + .01 * v, 1.86 - .22 * v)), 1, 3, col=C['paper'] * .8, region='talisman', flut=lambda p, uv: uv[1], bone='staff')
    def dens(V):
        W = V.astype(float).copy(); r = np.hypot(V[:, 0], V[:, 1]); W += np.stack([V[:, 0], V[:, 1], V[:, 2] - 1.45], 1) * (.22 * ss(1.24, 1.34, V[:, 2]) * ss(.50, .42, r))[:, None]
        for c, R, k in ((grip + [0, -.02, .01], .14, 1.4), (np.array([-.085, -.345, .97]), .14, 1.3), (np.array([.103, -.04, .06]), .17, .55), (np.array([-.103, -.04, .06]), .17, .55), (np.array([0, -.10, 1.44]), .12, .5)): d = V - c; W += d * (k * ss(R, R * .6, np.linalg.norm(d, axis=1)))[:, None]
        return W
    def post(P, N, ao, rgb, glow, gloss): k = (P[:, 2] < .41) & (P[:, 2] > .036) & (np.hypot(np.abs(P[:, 0]) - .102, np.maximum(0, np.abs(P[:, 1] + .02) - .14 * (P[:, 2] < .13))) < .10); ao[k] = np.maximum(ao[k], shao(P[k]))
    s.post = post; s.dens = dens; s.uvk = [(inner, .45)]
    return s

# ---------- 第一關：巨像 ----------
def lacq(seed=0, c=(.22, .028, .036), glowk=.9):
    """朱漆舊木：漆皮剝落露出木筋"""
    def q(P, N, ao, cav, t): n = noise(P, 3.4, 3, seed); w = noise(P, 6, 3, seed + 5, (3, 3, .5)); ch = ss(.50, .58, noise(P, 4.2, 4, seed + 9)); a = np.array([c]) * (.6 + .8 * n)[:, None]; b = np.array([[.105, .066, .050]]) * (.45 + 1.1 * w)[:, None]; a = a * (1 - ch)[:, None] + b * ch[:, None]; a = a * (.42 + .58 * ao)[:, None] * (1 - .55 * ss(-.05, -.6, cav))[:, None] + np.array([[.13, .055, .045]]) * ss(.12, .7, cav)[:, None]; k = crack(P, 2.6, .010, seed + 4, .2) * ss(.52, .66, noise(P, 1.8, 2, seed + 8)); return dict(rgb=a * (1 - .7 * k)[:, None], glow=k * glowk, gloss=.50 * (1 - ch) + .08, h=.007 * (w - .5) - .010 * ch - .014 * k)
    q.reg = 'wood'; return q
def bronze(seed=0, relief=None):
    """古銅：綠鏽往凹處積、稜邊磨亮"""
    def q(P, N, ao, cav, t): n = noise(P, 5, 3, seed); f = noise(P, 22, 2, seed + 3); r = relief(P) if relief else np.zeros(len(P)); g = cl(ss(.46, .62, n * .7 + f * .3) * .9 + ss(-.02, -.4, cav) + r * .5); a = np.array([[.34, .20, .085]]) * (.7 + .5 * f)[:, None] * (1 - g)[:, None] + np.array([[.075, .19, .165]]) * (.55 + .8 * f)[:, None] * g[:, None]; a = a * (.4 + .6 * ao)[:, None] + np.array([[.62, .42, .20]]) * (.6 * ss(.2, .8, cav) * (1 - r))[:, None]; k = crack(P, 2.0, .013, seed + 6, .2) * ss(.52, .60, noise(P, 1.5, 2, seed + 11)); return dict(rgb=a * (1 - .8 * k)[:, None], glow=k, gloss=.92 - .50 * g, h=-.010 * r + .003 * f - .016 * k)
    q.reg = 'metal'; return q
def glyphs(text, px=256):
    """匾上的字：直接用標題的毛筆字型算成灰階圖，每字一格橫排"""
    import glob, io; from fontTools.ttLib import TTFont; from PIL import Image, ImageDraw, ImageFont, ImageFilter
    im = Image.new('L', (px * len(text), px), 0); d = ImageDraw.Draw(im)
    for i, ch in enumerate(text):
        for f in sorted(glob.glob('node_modules/@fontsource/yuji-boku/files/*-400-normal*.woff2')):
            t = TTFont(f)
            if ord(ch) in t.getBestCmap(): t.flavor = None; b = io.BytesIO(); t.save(b); b.seek(0); d.text((px * (i + .5), px * .5), ch, font=ImageFont.truetype(b, int(px * .94)), fill=255, anchor='mm'); break
    return np.asarray(im.filter(ImageFilter.GaussianBlur(px / 90)), F32) / 255
def signboard(base, c, R, w, h, text, col_=(.95, .10, .07), glow=.95):
    """把字投影到匾面：c 匾心、R 匾的方向、w×h 字的範圍"""
    G = glyphs(text)
    def q(P, N, ao, cav, t):
        o = base(P, N, ao, cav, t); L = (P - np.asarray(c, F32)) @ np.asarray(R, F32); u = L[:, 0] / w + .5; v = .5 - L[:, 2] / h; f = (N @ np.asarray(R, F32))[:, 1] < -.5
        x = np.clip((u * G.shape[1]).astype(int), 0, G.shape[1] - 1); y = np.clip((v * G.shape[0]).astype(int), 0, G.shape[0] - 1); k = ss(.30, .62, G[y, x]) * (u > 0) * (u < 1) * (v > 0) * (v < 1) * f
        o['rgb'] = o['rgb'] * (1 - k)[:, None] + np.array([col_]) * k[:, None]; o['glow'] = np.maximum(o['glow'] * (1 - k), glow * k); return o
    q.reg = base.reg; return q
FST = (.078, .084, .104)
@model('colossus', tris=7900, size=576, split=True)
def colossus():
    s = Sculpt(201, .0125); R = random.Random(7); m = s.x
    bc = np.array([-1.07, -.22, .0])
    def relief(P): x, y, z = P[:, 0] - bc[0], P[:, 1] - bc[1], P[:, 2]; a = np.arctan2(y, x); q = np.maximum(ss(.012, .006, np.abs(z - .20)), ss(.012, .006, np.abs(z - .47))); q = np.maximum(q, ss(.010, .005, np.abs(np.abs(((a / TAU * 4) % 1) - .5) - .42) * .5) * (z > .2) * (z < .47)); u = ((a / TAU * 4) % 1 - .5) * 1.9; return np.maximum(q, curl(u, (z - .335) * 3.4, .36, 1.7, .08))
    s.mats = dict(stone=M.stone(FST, cr=.95, cf=2.1, cw=.017, moss=.26, seed=3, wear=.55), step=M.stone(mix(np.array(FST), np.array([.2, .2, .2]), .3), cr=.7, cf=1.8, cw=.016, moss=.34, seed=6, wear=.55), lacq=lacq(3), timb=M.wood((.115, .070, .050), glowc=.7, seed=4, st=(5, 5, .8)), tile=M.stone((.045, .055, .080), cr=.4, cf=2.0, cw=.012, moss=.26, seed=9, reg='tile', wear=.6), bronze=bronze(3, relief), rope=M.flat((.155, .115, .085), .1, var=.5, f=26, bump=.014, reg='rope'), core=M.fire(0, 0, 1., .8, seed=3, con=.5, axis=lambda P, t: 0 * t), dark=M.flat((.012, .008, .012), .3), plaq=lacq(9, (.030, .024, .030)), word=M.glowm((.6, .05, .05), .95), gold=M.gold(tarn=.9))
    def bl(c, sz, r, bone, mat='stone', bev=.022, tp=0., k=.012): s.box(c, sz, R=rot(*r), r=bev, taper=tp, k=k, mat=mat, bone=bone, disp=lambda P, t: .030 * (noise(P, 3.2, 2, int(abs(c[0]) * 50 + c[2] * 9)) - .5) + .010 * (vor(P, 5, 3)[:, 0] - .5))
    def beam(a, b, r, bone, mat='timb', bands=(), sm=False, d=.0):
        a, b = np.array(a, float), np.array(b, float); s.curve([a, (a + b) / 2, b], [r, r * 1.04, r * .94], k=.012, mat=mat, bone=bone, smooth=False)
        for t in bands: q = a + (b - a) * t; e = (b - a) / np.linalg.norm(b - a); s.curve([q - e * .035, q + e * .035], r * 1.18, k=.004, mat='bronze', bone=bone, smooth=False)
    def snap(a, b, r, bone, mat='timb', bands=(), seed=0):   # 折斷的樑：斷口是三根長短不一的尖茬，不是圓頭
        beam(a, b, r, bone, mat, bands); a, b = np.array(a, float), np.array(b, float); e = (b - a) / np.linalg.norm(b - a); u = np.cross(e, [0, 1, 0]); u /= np.linalg.norm(u); w = np.cross(e, u)
        for k, L in enumerate((.34, .20, .26)): q = u * C_(k * 2.1 + seed) + w * S_(k * 2.1 + seed); s.curve([b - e * .06 + q * r * .42, b + e * L * .45 + q * r * .62, b + e * L + q * r * .50], [r * .62, r * .40, .004], k=.012, mat=mat, bone=bone, smooth=False)
    # 胸腔：八根殘柱圍成的籠，裡面是怨火
    s.ell((0, -.02, 1.52), (.30, .23, .36), k=.02, mat='core', bone='chest', disp=lambda P, t: .12 * (noise(P, 5, 2, 4) - .5))
    for k in range(9): a = k / 9 * TAU + .2; rr = .46 + .05 * S_(k * 3); beam((C_(a) * rr * .8, S_(a) * rr * .64, 1.10 + .05 * S_(k * 5)), (C_(a + .12) * rr * 1.14, S_(a + .12) * rr * .88, 2.00 + .08 * S_(k * 2.3)), .070 + .018 * S_(k * 7), 'chest', 'lacq' if k % 3 else 'timb')
    for z, sc, r in ((1.28, 1.02, 4), (1.66, 1.18, -5)): s.curve([rot(0, r, 0) @ np.array([C_(a) * .49 * sc, S_(a) * .41 * sc, 0]) + [0, 0, z + .02 * S_(a * 3)] for a in np.linspace(0, TAU, 23)], .050, k=.006, mat='rope', bone='chest', smooth=False)
    bl((0, .04, 2.03), (1.34, .82, .27), (6, -4, 3), 'chest', 'step'); bl((.06, .09, 2.23), (.76, .56, .20), (4, 5, 12), 'chest'); bl((-.22, .18, 2.36), (.34, .36, .16), (10, -8, 30), 'chest', 'step'); bl((0, .02, 1.05), (.66, .54, .30), (0, 4, 8), 'hip', 'step'); bl((0, .0, .89), (.80, .60, .17), (0, -3, -4), 'hip')
    # 匾額
    pr = rot(-16, 7, 0); pc = np.array([.03, -.55, 1.62]); s.mats['plaq'] = signboard(lacq(9, (.020, .016, .020)), pc, pr, .74, .37, '荒寺'); s.box(pc, (.94, .085, .50), R=pr, r=.016, k=.006, mat='lacq', bone='chest'); s.box(pc + pr @ np.array([0, -.045, 0]), (.80, .04, .38), R=pr, r=.008, k=.004, mat='plaq', bone='chest'); s.box(pc + pr @ np.array([.45, 0, .25]), (.22, .3, .16), R=pr @ rot(0, 35, 0), op='s', r=.01, k=.01, mat='timb')
    for sx in (-1, 1): s.curve([(.03 + sx * .32, -.53, 1.84 - sx * .05), (sx * .28, -.45, 1.97), (sx * .24, -.33, 2.10)], .020, k=.006, mat='rope', bone='chest')
    # 頭：石燈籠
    hc = np.array([0, -.44, 2.42]); T9 = rot(-24, -4, 6); HS = 1.34; Hp = lambda p: hc + T9 @ (np.array(p, float) * HS)   # 往後仰：俯視時臉才看得到
    s.ell(Hp((0, -.01, .045)), (.160 * HS, .160 * HS, .105 * HS), k=.004, mat='core', bone='head'); s.rev([(a * HS, b * HS) for a, b in ((.12, -.18), (.200, -.15), (.205, -.10), (.150, -.05))], hc, R=T9, r=.010, k=.01, mat='stone', bone='head')
    for k in range(6): a = (k + .5) / 6 * TAU; s.curve([Hp((C_(a) * .165, S_(a) * .165, -.07)), Hp((C_(a) * .170, S_(a) * .170, .19))], .034 * HS, k=.012, mat='stone', bone='head', smooth=False)
    for a in (-1.57,): s.curve([Hp((-.15, -.150, .135)), Hp((0, -.200, .060)), Hp((.15, -.150, .145))], [.040, .052, .036], k=.012, mat='stone', bone='head'); s.curve([Hp((0, -.195, .07)), Hp((.004, -.215, -.02)), Hp((0, -.190, -.06))], [.030, .036, .030], k=.012, mat='stone', bone='head'); s.curve([Hp((-.12, -.155, -.040)), Hp((0, -.19, -.060)), Hp((.12, -.155, -.035))], [.034, .044, .034], k=.012, mat='stone', bone='head')
    lift = lambda P: (lambda a, r: np.stack([P[:, 0], P[:, 1], P[:, 2] - .10 * HS * np.maximum(0, np.cos((a) * 6)) ** 2.5 * (r / (.35 * HS)) ** 3], 1))(np.arctan2(P[:, 1], P[:, 0]), np.hypot(P[:, 0], P[:, 1]))
    s.rev([(a * HS, b * HS) for a, b in ((.12, .185), (.30, .175), (.325, .200), (.315, .230), (.225, .290), (.125, .350), (.060, .395), (.085, .430), (.070, .490), (.02, .550))], hc, R=T9, warpf=lift, r=.012, k=.01, mat='step', bone='head')
    for sx, z in ((-1, .06), (1, .16)): s.curve([Hp((sx * .26, .04, .25)), Hp((sx * .40, .06, .30 + z)), Hp((sx * .43, .09, .46 + z))], [.052, .042, .006], k=.02, mat='stone', bone='head')
    # 左肩：塌落的翹簷屋角，正脊、筒瓦、椽頭、渦卷脊獸
    rc = np.array([-.80, .03, 2.24]); RR = rot(0, -20, 8)
    def rw(Q): d = np.abs(Q[:, 0] + .05) * .50 + np.maximum(0, np.abs(Q[:, 1]) - .1) * .20; up = .28 * (np.abs(Q[:, 0] / 1.14) * 2) ** 4 * (np.abs(Q[:, 1] / 1.24) * 2) ** 3; return np.stack([Q[:, 0], Q[:, 1], Q[:, 2] - (.20 - d + up)], 1)
    ribd = lambda P, t: .020 * np.maximum(0, np.cos(((P - rc.astype(F32)) @ np.asarray(RR, F32))[:, 1] * TAU / .125)) ** 1.0
    s.ext([(-.57, -.62), (.52, -.62), (.52, .62), (-.57, .62)], .060, rc, RR, r=.014, warpf=rw, k=.01, mat='tile', bone='armL0', disp=ribd); rf = lambda x, y: rc + RR @ np.array([x, y, .20 - abs(x + .05) * .50 - max(0, abs(y) - .1) * .20 + .28 * (abs(x / 1.14) * 2) ** 4 * (abs(y / 1.24) * 2) ** 3])
    s.curve([rf(-.05, y) + [0, 0, .06 + .05 * (abs(y) / .6) ** 3] for y in np.linspace(-.62, .62, 9)], [.085, .066, .062, .060, .060, .060, .062, .066, .090], k=.010, mat='tile', bone='armL0')
    for sg in (-1, 1): c = rf(-.05, .60 * sg) + [0, 0, .20]; s.spiral(c, .140, 1.25 * sg, .046, look((-1, 0, .1)), a0=1.6 if sg > 0 else 1.4, rise=0, k=.02, mat='step', bone='armL0')
    for k in range(7): y = -.54 + k * .18; beam(rf(-.54, y) + [.02, 0, -.075], rf(-.12, y) + [0, 0, -.09], .034, 'armL0', 'lacq')
    b0 = rf(-.55, -.57) + [0, 0, -.03]; s.curve([b0, b0 + [0, 0, -.12]], .011, k=.004, mat='bronze', bone='bell', smooth=False); bell(s, b0 + [0, 0, -.21], .085, 'bell', mat='bronze')
    # 右肩：半片斷簷，斷口露出椽子
    r2 = np.array([.90, -.06, 2.12]); R2 = rot(6, 30, -12); rw2 = lambda Q: np.stack([Q[:, 0], Q[:, 1], Q[:, 2] - (.10 - .34 * np.maximum(0, Q[:, 0] + .1) + .16 * (np.abs(Q[:, 1] / .84) * 2) ** 4 * np.maximum(0, Q[:, 0] * 2) ** 2)], 1); rib2 = lambda P, t: .018 * np.maximum(0, np.cos(((P - r2.astype(F32)) @ np.asarray(R2, F32))[:, 1] * TAU / .125))
    s.ext([(-.30, -.42), (.40, -.42), (.40, .42), (-.12, .42), (-.26, .20), (-.16, .02), (-.34, -.14)], .058, r2, R2, r=.014, warpf=rw2, k=.01, mat='tile', bone='armR0', disp=rib2)
    for k in range(5): y = -.34 + k * .17; beam(r2 + R2 @ np.array([-.10, y, .02]), r2 + R2 @ np.array([.40, y, -.13]), .030, 'armR0', 'lacq')
    # 左臂：盤雲石柱 → 銅鐘巨拳
    bl((-.80, .02, 1.86), (.46, .48, .40), (0, 14, 0), 'armL0'); beam((-.82, .03, 1.78), (-.98, -.02, 1.20), .185, 'armL', 'stone', (.2, .85))
    s.curve([np.array([-.82, .03, 1.74]) + np.array([-.16, -.05, -.50]) * t + np.array([C_(t * 9), S_(t * 9), .15 * C_(t * 9)]) * .195 for t in np.linspace(0, 1, 17)], .036, k=.018, mat='step', bone='armL'); bl((-1.00, -.04, 1.12), (.48, .50, .24), (0, 8, 10), 'foreL', 'step'); beam((-1.0, -.05, 1.10), (-1.06, -.17, .74), .200, 'foreL', 'stone', (.5,)); s.curve([(-1.06 + C_(a) * .22, -.17 + S_(a) * .22, .80 + .01 * S_(a * 3)) for a in np.linspace(0, TAU, 15)], .038, k=.006, mat='rope', bone='foreL', smooth=False)
    s.rev([(.04, .74), (.16, .735), (.255, .69), (.300, .60), (.318, .40), (.345, .18), (.405, .06), (.415, .015), (.365, .010), (.31, .10), (.28, .30), (.24, .52), (.05, .60)], (-1.07, -.22, .0), R=rot(-4, 3, 0), r=.010, k=.008, mat='bronze', bone='fistL'); s.ell((-1.07, -.22, .30), (.22, .22, .22), k=.006, mat='core', bone='fistL'); s.box((-1.30, -.52, .10), (.16, .30, .34), R=rot(0, 28, 40), op='s', r=.01, k=.01, mat='bronze')
    for a in np.linspace(0, TAU, 13)[:-1]:
        for z, r in ((.565, .300), (.635, .275)): s.ell((-1.07 + C_(a) * r, -.22 + S_(a) * r, z), (.026, .026, .022), k=.008, mat='bronze', bone='fistL')
    # 右臂：斷樑、斗拱、椽爪
    bl((.76, .02, 1.88), (.42, .44, .35), (0, -12, 6), 'armR0', 'step'); snap((.72, .16, 1.92), (1.04, .34, 2.62), .125, 'armR0', 'lacq', (.35, .8), 1); snap((.82, .05, 1.95), (.97, -.12, 2.38), .092, 'armR0', seed=2); snap((.60, .24, 1.95), (.62, .54, 2.42), .082, 'armR0', 'lacq', seed=3)
    beam((.80, 0, 1.80), (1.00, .02, 1.22), .145, 'armR', 'lacq', (.18, .85)); beam((.90, .11, 1.80), (1.10, .10, 1.26), .085, 'armR'); beam((.74, -.10, 1.72), (.92, -.12, 1.28), .065, 'armR')
    for k, (w, z) in enumerate(((.52, 1.25), (.42, 1.14), (.32, 1.03))): s.box((1.03, 0, z), (w, .19, .085), R=rot(0, 6, 0), r=.014, k=.006, mat='lacq' if k % 2 else 'timb', bone='foreR'); s.box((1.03, 0, z - .035), (.19, w, .085), R=rot(0, 6, 0), r=.014, k=.006, mat='timb' if k % 2 else 'lacq', bone='foreR')
    for k in range(4): a = k / 4 * TAU + .4; beam((1.04 + C_(a) * .09, S_(a) * .09 - .02, 1.02), (1.10 + C_(a + .5) * .10, S_(a + .5) * .10 - .12, .62), .072, 'foreR', 'timb' if k % 2 else 'lacq')
    s.curve([(1.075 + C_(a) * .185, S_(a) * .185 - .07, .82 + .015 * S_(a * 2)) for a in np.linspace(0, TAU, 13)], .040, k=.006, mat='rope', bone='foreR', smooth=False)
    for dx, L in ((-.24, .50), (-.08, .64), (.08, .60), (.24, .48)): p0 = np.array([1.10 + dx * .7, -.16, .62]); s.curve([p0, p0 + [dx * .55, -.16, -.16], p0 + [dx * .65, -.11, -L]], [.066, .056, .010], k=.015, mat='timb', bone='fistR')
    s.curve([(1.24, -.06, .66), (1.36, -.14, .52), (1.33, -.20, .36)], [.056, .048, .008], k=.015, mat='timb', bone='fistR'); s.ell((1.10, -.14, .62), (.17, .14, .12), k=.03, mat='timb', bone='fistR')
    # 腿：柱、柱礎、石階
    for sx, b in ((-1, 'L'), (1, 'R')):
        x = sx * .32; beam((x * .8, .02, .98), (x * 1.06, -.02, .56), .170, 'leg' + b, 'lacq', (.3,)); s.rev([(.18, -.08), (.255, -.05), (.265, .03), (.20, .09)], (x * 1.08, -.02, .52), r=.014, k=.01, mat='stone', bone='leg' + b); bl((x * 1.12, 0, .37), (.42, .44, .17), (3, 0, -sx * 9), 'shin' + b, 'step'); bl((x * 1.13, -.02, .23), (.50, .54, .15), (0, sx * 3, sx * 6), 'shin' + b); bl((x * 1.15, -.10, .085), (.58, .78, .17), (0, 0, sx * 5), 'shin' + b, 'step')
        for k in range(3): s.box((x * 1.15 + (k - 1) * .175, -.53, .065), (.15, .20, .13), R=rot(0, 0, 6 * k), r=.03, k=.02, mat='stone', bone='shin' + b)
    # 腰：一圈塌掉的簷裙，前右角崩掉、露出椽子。俯視時剪影是一座歪掉的殿，不是積木
    wc = np.array([0, .02, 1.02]); WR = rot(5, -6, 9)
    def sq4(P): a = np.arctan2(P[:, 1], P[:, 0]); r = np.hypot(P[:, 0], P[:, 1]); mm = np.maximum(np.abs(np.cos(a)), np.abs(np.sin(a))); return np.stack([P[:, 0] * (mm / .80) ** .85, P[:, 1] * (mm / .80) ** .85, P[:, 2] - .17 * np.abs(np.sin(2 * a)) ** 4 * np.minimum(1.5, r / .66) ** 3], 1)
    def tl4(P, t): Q = (P - wc.astype(F32)) @ np.asarray(WR, F32); u = np.where(np.abs(Q[:, 0]) > np.abs(Q[:, 1]), Q[:, 1], Q[:, 0]); return .018 * np.maximum(0, np.cos(u * TAU / .125))
    s.rev([(.30, .18), (.40, .17), (.52, .04), (.63, -.10), (.63, -.155), (.50, -.05), (.30, .06)], wc, R=WR, warpf=sq4, r=.012, k=.012, mat='tile', bone='hip', disp=tl4)
    s.box((.52, -.52, .98), (.44, .40, .60), R=rot(0, 10, 34), op='s', r=.02, k=.01, mat='timb')
    for a in (-1.25, -.98, -.72, -.45, -.18): beam((C_(a) * .34, S_(a) * .34, 1.06), (C_(a) * (.66 + .06 * S_(a * 9)), S_(a) * (.66 + .06 * S_(a * 9)), .90 + .03 * S_(a * 5)), .036, 'hip', 'lacq')
    # 腳邊：斷柱、碎瓦、碎石一路拖著走
    for sx, b in ((-1, 'L'), (1, 'R')):
        x = sx * .37; beam((x + sx * .06, .30, .10), (x + sx * .12, .52, .70 if sx > 0 else .52), .072, 'shin' + b, 'lacq', (.7,)); beam((x - sx * .14, .30, .12), (x - sx * .10, .50, .44), .050, 'shin' + b)   # 只放腿後和正前方：貼到手會被融成一塊，手一舉就拉長
        for k in range(5): a = (.75, 1.35, 1.95, 2.5, .25)[k] + (0 if sx > 0 else .1); s.box((x + C_(a) * .20, .06 + S_(a) * .44, .10 + .07 * (k % 3)), (.20 - .02 * k, .15, .10 + .03 * (k % 2)), R=rot(k * 31, k * 47, k * 23), r=.018, k=.018, mat=('stone', 'tile', 'step')[k % 3], bone='shin' + b)
    # 背：斷柱
    for (x, z, L, tx, r, mt) in ((-.24, 2.02, .66, -.24, .080, 'lacq'), (.10, 2.10, .92, .06, .092, 'lacq'), (.38, 1.90, .56, .30, .068, 'timb')): snap((x, .28, z), (x + tx, .28 + L * .5, z + L), r, 'chest', mt, (.75,), x * 9)
    from allies import eul
    m.sheet(lambda u, v: Vector((.16 + .34 * (u - .5) * (1 - .3 * v), .62 + .10 * S_(v * 4), 2.86 - 1.0 * v + .03 * S_(u * 9))), 3, 7, region='cloth', flut=lambda p, uv: uv[1] * .9, bone='chest'); bn = range(len(m.v) - 32, len(m.v))
    def pban(P, N, U, ao): n = noise(P, 6, 3, 4); v = U[:, 1]; e = ss(.35, .45, np.abs(U[:, 0] - .5)); g = curl((U[:, 0] - .5) * .9, ((v * 3) % 1 - .5) * .9, .34, 1.6, .09); return dict(rgb=np.array([[.15, .014, .030]]) * (.5 + .9 * n)[:, None] * (1 - .6 * e)[:, None] + np.array([[.30, .20, .08]]) * (g * .6)[:, None], glow=0., gloss=.14, h=.004 * n)
    s.paint.append((bn, pban))
    for k in range(5): a = -1.1 + k * .55; z = 1.24; m.sheet(lambda u, v, a=a, k=k: Vector((S_(a) * (.52 + .02 * v) + C_(a) * (u - .5) * .12, -C_(a) * (.44 + .02 * v) + S_(a) * (u - .5) * .12, z - (.28 + .05 * S_(k * 3)) * v)), 1, 4, col=C['paper'] * .5, region='talisman', glow=.1, flut=lambda p, uv: uv[1], bone='chest')
    for k in range(16): a = R.uniform(0, TAU); q = Vector((R.uniform(-.45, .45), R.uniform(-.2, .35), 2.20)) if k < 9 else Vector(rf(R.uniform(-.4, .4), R.uniform(-.5, .5)) + [0, 0, .02]); leaf(m, q, (C_(a) * .5, S_(a) * .5, 1), (C_(a), S_(a), 0), R.uniform(.14, .30), .055, 'chest' if k < 9 else 'armL0', np.array([.06, .13, .07]), 0, 'moss', flut=.6)
    for k, (a, f, h) in dict(stone=(0.62, 2.6, 0.55), step=(0.62, 2.6, 0.55), lacq=(0.55, 3.0, 0.25), timb=(0.5, 3.2, 0.3), tile=(0.6, 3.4, 0.6), bronze=(0.45, 3.0, 0.3)).items(): s.mats[k] = M.cun(s.mats[k], a, f, seed=len(k), hi=h)   # 乾墨皴擦
    return s

# ---------- 第二關：分裂體 ----------
def noh(s, k, c, n, up, sz, ty, bone):
    """木刻面具：額、眉骨、鼻、顴、口都是雕出來的。ty 0 老翁 1 怨鬼（角與獠牙） 2 笑面"""
    n = np.array(n, float); n /= np.linalg.norm(n); up = np.array(up, float); up -= n * (up @ n); up /= np.linalg.norm(up); x = np.cross(up, n) * -1; x = np.cross(n, up) * -1; R = np.stack([x, n, up], 1); R = R if np.linalg.det(R) > 0 else np.stack([-x, n, up], 1); c = np.array(c, float); R32 = R.astype(F32); T = lambda p: c + R @ (np.array(p, float) * sz)
    nm = f'mk{k}'; dk = f'dk{k}'; loc = lambda P: ((P - c.astype(F32)) @ R32) / sz
    def E(p, r, a=(0, 0, 0), mat=nm, **o): s.ell(T(p), np.array(r) * sz, R=R @ rot(*a), mat=mat, bone=bone, **{**dict(k=.10 * sz), **o})
    X = lambda sx, p: (p[0] * sx, p[1], p[2])
    E((0, -.10, .05), (.60, .34, .80), k=.012); E((0, .0, -.40), (.42, .34, .42), k=.2 * sz)
    for sx in (-1, 1): E(X(sx, (.34, .20, -.05)), (.20, .16, .20)); E(X(sx, (.27, .20, .38)), (.26, .13, .13), (0, sx * [-10, 24, -20][ty], 0))
    s.curve([T((0, .18, .36)), T((0, .36, .10)), T((0, .46 if ty != 1 else .40, -.10))], [.065 * sz, .085 * sz, .115 * sz], k=.07 * sz, mat=nm, bone=bone)
    for sx in (-1, 1): E(X(sx, (.10, .36, -.12)), (.075, .07, .06), k=.05 * sz)
    for sx in (-1, 1): # 眼窩
        r = ((.165, .20, .050), (.155, .20, .072), (.170, .20, .046))[ty]; E(X(sx, (.265, .30, .185)), r, (0, sx * [12, 30, -14][ty], 0), mat=dk, op='s', k=.03 * sz); E(X(sx, (.265, .15, .185)), (r[0] * .86, .07, r[2] * .85), (0, sx * [12, 30, -14][ty], 0), mat='eye', k=.004, kc=.004)
    if ty == 0: E((0, .30, -.50), (.17, .22, .045), mat=dk, op='s', k=.03 * sz); E((0, .26, -.43), (.22, .10, .05)); E((0, .24, -.59), (.18, .10, .06))
    if ty == 1:
        E((0, .30, -.44), (.27, .22, .125), mat=dk, op='s', k=.03 * sz)
        for sx, z, L in ((-1, -.36, -.20), (1, -.36, -.20), (-.55, -.545, .13), (.55, -.545, .13)): s.curve([T((sx * .17, .20, z)), T((sx * .185, .27, z + L * .6)), T((sx * .17, .24, z + L))], [.040 * sz, .030 * sz, .003], k=.004, mat='tooth', bone=bone)
        for sx, L in ((-1, .62), (1, .46)): s.curve([T((sx * .30, .05, .62)), T((sx * .46, .10, .62 + L * .55)), T((sx * .38, .22, .62 + L))], [.105 * sz, .070 * sz, .005], k=.05 * sz, mat='horn', bone=bone)
    if ty == 2:
        s.curve([T((-.33, .14, -.26)), T((-.18, .27, -.42)), T((0, .30, -.47)), T((.18, .27, -.42)), T((.33, .14, -.26))], [.030 * sz, .075 * sz, .090 * sz, .075 * sz, .030 * sz], op='s', k=.03 * sz, mat=dk)
        for q in range(6): xx = (q - 2.5) * .085; s.curve([T((xx, .20, -.33 - .035 * (3 - abs(q - 2.5)))), T((xx, .21, -.43 - .03 * (3 - abs(q - 2.5))))], [.034 * sz, .024 * sz], k=.004, mat='tooth', bone=bone, smooth=False)
    base = M.mask([(.62, .58, .50), (.34, .028, .030), (.56, .52, .46)][ty], seed=k * 3, gloss=.26)
    def q(P, N, ao, cav, t):
        o = base(P, N, ao, cav, t); L = loc(P); f = L[:, 1] > .0; a = np.abs(L[:, 0]); g = o['glow']; ch = ss(.54, .60, noise(P, 7, 3, k)); ck = crack(P, 3.4, .016, k + 40, .3) * ss(.40, .55, noise(P, 2.6, 2, k + 7)); ch = np.maximum(ch, ck); o['h'] = o['h'] - .012 * ch; o['rgb'] = o['rgb'] * (1 - ch)[:, None] + np.array([[.085, .055, .045]]) * ch[:, None]; ink = np.zeros(len(P))
        if ty == 0: ink = np.maximum(M.line(np.stack([a, a, L[:, 2]], 1), [(.10, .40), (.26, .50), (.46, .42)], .045, .02), 0); ink = np.maximum(ink, M.line(np.stack([a, a, L[:, 2]], 1), [(.14, .62), (.0, .66)], .014, .012, smooth=False) + M.line(np.stack([a, a, L[:, 2]], 1), [(.18, .72), (.0, .76)], .014, .012, smooth=False))
        if ty == 1: ink = M.line(np.stack([a, a, L[:, 2]], 1), [(.10, .26), (.28, .44), (.48, .58)], .055, .02)
        if ty == 2: ink = np.maximum(ss(.075, .055, np.hypot(a - .24, L[:, 2] - .56)), 0); rd = ss(.12, .08, np.hypot(a - .40, L[:, 2] + .08)) * f; o['rgb'] = o['rgb'] * (1 - .8 * rd)[:, None] + np.array([[.42, .02, .03]]) * (.8 * rd)[:, None]
        lip = ss(.05, .03, np.abs(L[:, 2] + .50) - (.05 if ty == 0 else -.2)) * (a < .22) * (ty == 0) * f; tr = M.line(np.stack([a, a, L[:, 2]], 1), [(.27, .08), (.30, -.12), (.27, -.40)], .022, .012) * f * (k % 2 == 0); ink = ink * f; o['rgb'] = o['rgb'] * (1 - .93 * ink)[:, None]; r = np.maximum(tr, lip); o['rgb'] = o['rgb'] * (1 - r)[:, None] + np.array([[.45, .012, .025]]) * r[:, None]; ck = crack(P, 5.5 / sz * .3, .008, k + 40, .1) * ss(.50, .62, noise(P, 3 / sz * .3, 2, k + 9)); o['glow'] = np.maximum(g + .30 * tr, ck * .9); o['rgb'] = o['rgb'] * (1 - .7 * ck)[:, None]; back = L[:, 1] < -.16; o['rgb'][back] *= .35; o['h'] = o['h'] - .006 * ch - .010 * ck; return o
    q.reg = 'skin'; s.mats[nm] = q; s.mats[dk] = M.flat((.016, .008, .012), .3)

@model('splitter', tris=7900, size=576, split=True)
def splitter():
    s = Sculpt(202, .0115); R = random.Random(11); O = np.array([0, 0, .98])
    s.mats = dict(core=M.fire(0, 0, 1., .85, seed=3, con=.5, axis=lambda P, t: 0 * t), root=bk((.044, .031, .036), .95, 5, st=(4, 4, 1.6), hf=1.7), eye=M.glowm((1, .5, .4), 1.), tooth=M.flat((.42, .38, .30), .5, bump=.002), horn=bk((.10, .075, .065), .6, 9, st=(3, 3, 2)))
    s.ell(O, (.50, .47, .45), k=.02, mat='core', bone='core', disp=lambda P, t: .14 * (noise(P, 4, 2, 4) - .5)); kn_ = lambda P, t: .026 * (noise(P, 7, 2, 6) - .5) + .005 * np.sin(t * 44)
    for k in range(17):
        ax = np.array([R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-.7, .7)]); ax /= np.linalg.norm(ax); e1 = np.cross(ax, [.3, .1, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1); r0 = .52 + .13 * (k % 3) / 2; a0 = R.uniform(0, TAU); sp = R.uniform(3.4, 5.2); w = [.125, .092, .070][k % 3] * R.uniform(.9, 1.15); pts = []
        for j in range(13): t = j / 12; a = a0 + sp * t; q = (e1 * C_(a) + e2 * S_(a)) * (r0 + .10 * S_(t * 9 + k)) + ax * (.34 * (t - .5) + .12 * S_(t * 6 + k)); q = q + .10 * np.array([S_(q[1] * 5 + k), S_(q[2] * 5 + k * 2), S_(q[0] * 5 + k * 3)]); pts.append(O + q * [1.06, 1, .96])
        s.curve(pts, lambda t, w=w: w * (.40 + .78 * S_(math.pi * (.12 + .76 * t))), k=.018, mat='root', bone='core', n=22, disp=kn_)
    LG = [(-2.62, 1.12, .0), (-1.98, 1.22, .1), (-1.16, 1.22, -.1), (-.52, 1.12, .05), (.42, 1.10, 0), (1.57, 1.22, .1), (2.72, 1.10, -.05)]
    for k, (a, L, dz) in enumerate(LG):
        d = np.array([C_(a), S_(a), 0]); sd = np.array([-S_(a), C_(a), 0]); hip = O + d * .42 + [0, 0, .02 + dz]; kn = O + d * (.62 * L + .12) + [0, 0, .44 + dz] + sd * .06 * S_(k * 3); ft = d * (L + .26) + sd * .10 * C_(k * 2); wa, wb = f'l{k}a', f'l{k}b'
        s.curve([hip - d * .16, hip + d * .06 + [0, 0, .14], hip * .4 + kn * .6 + [0, 0, .10], kn], [.125, .140, .112, .110], k=.03, mat='root', bone=wa, disp=kn_); s.ell(kn, (.120, .120, .125), k=.03, mat='root', bone=wb); s.curve([kn, kn + d * .10 + [0, 0, -.06], (kn + ft) / 2 + d * .13, kn * .18 + ft * .82 + d * .05, ft], [.090, .112, .082, .058, .012], k=.02, mat='root', bone=wb, disp=kn_)
        for q in (-1, 1): b0 = kn * .28 + ft * .72 + d * .08; s.curve([b0, b0 + sd * q * .13 + [0, 0, -.10], np.array([ft[0], ft[1], 0]) + sd * q * (.26 + .05 * S_(k)) - d * .06], [.050, .036, .005], k=.02, mat='root', bone=wb)
        s.curve([kn + [0, 0, .04], kn + d * .02 + sd * .04 + [0, 0, .20], kn + d * .05 + [0, 0, .36 + .08 * S_(k * 4)]], [.060, .036, .004], k=.03, mat='root', bone=wa); s.curve([hip * .5 + kn * .5 + [0, 0, .16], hip * .45 + kn * .55 - sd * .10 + [0, 0, .34]], [.036, .004], k=.02, mat='root', bone=wa, smooth=False)
    for k in range(7):
        a = k / 7 * TAU + .3; b0 = O + [C_(a) * .30, S_(a) * .30, .46]; L = .54 + .22 * S_(k * 2.7); tp = b0 + [C_(a) * .38, S_(a) * .38, L]; md = (b0 + tp) / 2 + np.array([-S_(a), C_(a), 0]) * .10; s.curve([b0, md, tp], [.082, .054, .005], k=.03, mat='horn', bone='crown', disp=kn_)
        for q in (.45, .72): c0 = b0 * (1 - q) + tp * q + (md - (b0 + tp) / 2) * (1 - abs(q - .5) * 2); g = a + 1.9 * (1 if q < .6 else -1); s.curve([c0, c0 + [C_(g) * .12, S_(g) * .12, .07], c0 + [C_(g) * .20, S_(g) * .20, .22]], [.036, .024, .003], k=.015, mat='horn', bone='crown')
    MK = [(-1.57, .60, .60, 1), (-.50, .60, .40, 0), (-2.64, .56, .42, 2), (.42, .46, .36, 0), (2.95, .42, .35, 2), (1.25, .55, .31, 1), (2.05, .30, .28, 0), (-1.45, 1.10, .27, 2), (-2.05, -.10, .25, 0)]
    for k, (a, el, sz, ty) in enumerate(MK): s.cur = 1 + k; s.lw[1 + k] = 1.6; n = np.array([C_(a) * C_(el), S_(a) * C_(el), S_(el)]); c = O + n * [1.06, 1, .96] * .82; r = .35 * S_(k * 2.6) if k else .06; sd = np.array([-S_(a), C_(a), 0]); noh(s, k, c, n, np.array([0, 0, 1.]) + sd * r, sz * 1.04, ty, f'm{k}')
    for k, (a, f, h) in dict(root=(0.62, 3.0, 0.5), horn=(0.6, 3.4, 0.6)).items(): s.mats[k] = M.cun(s.mats[k], a, f, seed=len(k), hi=h)   # 乾墨皴擦
    return s

# ---------- 第三關：吞魂者 ----------
@model('devourer', tris=7900, size=576, split=True)
def devourer():
    s = Sculpt(203, .0125); R = random.Random(5); m = s.x; O = np.array([0, 0, .98])
    def hide(P, N, ao, cav, t):   # 皮：皺褶、疣、溼光
        n = noise(P, 3, 3, 3); v = vor(warp(P, .1, 3, 2), 9, 4); w = ss(.34, .10, v[:, 0]) * ss(.45, .65, noise(P, 2.2, 2, 8)); f = noise(P, 14, 2, 5, (1, 1, 2.2)); a = np.array([[.085, .038, .120]]) * (.55 + .9 * n)[:, None] * (.45 + .55 * ao)[:, None]; a = a + np.array([[.13, .055, .17]]) * (w * .6 + .7 * ss(.1, .7, cav))[:, None]; a = a * (1 - .55 * ss(-.05, -.6, cav))[:, None]; k = crack(P, 2.2, .012, 6, .25) * ss(.54, .68, noise(P, 1.6, 2, 9)); return dict(rgb=a, glow=k * .85, gloss=.55, h=.018 * w + .010 * (f - .5) + .010 * (n - .5) - .012 * k)
    hide.reg = 'skin'
    def belly(P, N, ao, cav, t):   # 半透的肚皮：前面薄、四周厚，分枝血管
        x, y, z = P[:, 0], P[:, 1], P[:, 2] - .92; th = ss(.95, .30, np.hypot(x * 1.0, z * 1.05)) * ss(-.15, -.55, y); q = warp(P, .22, 2.4, 3); v = vor(q, 3.0, 5); ve = ss(.11, .02, v[:, 1] - v[:, 0]) + .6 * ss(.09, .02, (lambda u: u[:, 1] - u[:, 0])(vor(q, 7.0, 9))); n = noise(P, 5, 3, 4); a = np.array([[.16, .055, .13]]) * (.6 + .7 * n)[:, None]; a = a * (1 - .75 * cl(ve))[:, None] * (.5 + .5 * ao)[:, None]; return dict(rgb=a, glow=cl(th), gloss=.18, h=.014 * cl(ve) + .006 * (n - .5))
    belly.reg = 'paper'
    s.mats = dict(hide=hide, belly=belly, bark=bk((.070, .045, .072), .9, 7, st=(3.2, 3.2, 1.6), pale=(.22, .16, .24)), gum=M.flat((.20, .026, .050), .66, var=.5, f=7, bump=.010), tooth=M.flat((.62, .55, .42), .55, bump=.003, var=.4), eye=M.glowm((.85, .6, 1.), 1.), throat=M.fire(0, 0, .0, .62, seed=3, con=.8, axis=lambda P, t: ss(.18, .56, np.hypot(P[:, 0], P[:, 1] - .05))), tongue=M.flat((.25, .036, .085), .72, var=.45, f=9, bump=.012), rope=M.flat((.30, .24, .18), .1, var=.5, f=26, bump=.014, reg='rope'), dark=M.flat((.03, .008, .03), .4), bone=M.flat((.44, .40, .36), .4, var=.4, bump=.004), claw=M.flat((.060, .045, .060), .8, bump=.003), gold=M.gold(tarn=.9))
    # 肚子：下垂、不對稱
    s.ell(O + [0, 0, -.05], (.985, .905, .80), k=.05, mat='hide', bone='belly', disp=lambda P, t: .07 * (noise(P, 1.8, 2, 3) - .5)); s.ell((.05, -.10, .66), (.90, .86, .56), k=.16, mat='hide', bone='belly'); s.ell((.02, -.26, .86), (.80, .76, .70), k=.06, mat='belly', bone='belly', kc=.05, disp=lambda P, t: .05 * (noise(P, 2.2, 2, 5) - .5))
    s.curve([(S_(a) * .82, -.02 - C_(a) * .83, 1.32 + .03 * S_(a * 5)) for a in np.linspace(-2.2, 2.2, 23)], lambda t: .105 + .02 * S_(t * 40), k=.05, mat='gum', bone='body')   # 下唇
    s.ell((0, .02, 1.66), (.76, .74, .40), op='s', k=.04, mat='gum'); s.ell((0, .02, 1.38), (.56, .55, .10), k=.02, mat='throat', bone='body'); s.ell((0, .06, 1.44), (.30, .29, .16), op='s', k=.06, mat='dark')
    # 上顎與頭丘（獨立一層，張嘴時不會黏住下唇）
    s.cur = 1; sk = lambda P, t: .10 * (noise(P, 2.6, 3, 7) - .5) + .035 * np.sin(np.hypot(P[:, 0], P[:, 2] - 1.6) * 30 + 2 * P[:, 0]) * ss(-.1, .4, P[:, 1])
    s.ell((0, .20, 1.74), (.86, .80, .46), k=.02, mat='bark', bone='jaw', disp=sk); s.ell((0, .02, 1.50), (.74, .74, .20), op='s', k=.03, mat='gum'); s.box((0, .2, 1.36), (2.4, 2.4, .20), op='s', r=.01, k=.05, mat='gum'); s.curve([(S_(a) * .82, .13 - C_(a) * .80, 1.66 + .035 * S_(a * 4)) for a in np.linspace(-2.0, 2.0, 21)], lambda t: .085 + .018 * S_(t * 37), k=.04, mat='gum', bone='jaw'); s.curve([(-.42, -.52, 1.92), (-.10, -.64, 2.02), (.24, -.60, 1.99), (.52, -.40, 1.96)], [.07, .10, .10, .06], k=.06, mat='bark', bone='jaw')
    for up in (0, 1):   # 亂牙
        s.cur = up
        n = 15 if up else 13
        for k in range(n):
            a = LP(-1.85, 1.85, (k + .5) / n) + .04 * S_(k * 5 + up); big = 1 + .85 * (k % 4 == 1) + .28 * S_(k * 3.3); r = .80 if up else .82; b0 = np.array([S_(a) * r, -C_(a) * r * (.97 if up else 1.0) + (.13 if up else -.02), 1.64 if up else 1.34]); L = (.30 if up else .27) * big; d = np.array([S_(a) * -.10 + .16 * S_(k * 2), C_(a) * .10 - .12, -1 if up else 1]); w = .070 * big ** .4; s.curve([b0 - d * .06, b0 + d * L * .5 + [S_(a) * .04, -C_(a) * .04, 0], b0 + d * L], [w, w * .72, .004], k=.012, mat='tooth', bone='jaw' if up else 'body')
    s.cur = 0
    for k in range(11): a = k / 11 * TAU + .2; q = np.array([S_(a) * .53, .02 - C_(a) * .52, 1.37]); L = .15 + .09 * S_(k * 2.9); s.curve([q - [0, 0, .05], q + [-S_(a) * .05, C_(a) * .05, L * .55], q + [-S_(a) * .17, C_(a) * .17, L]], [.050, .036, .004], k=.012, mat='tooth', bone='body')
    s.cur = 1
    for x, y, z, r in ((-.36, -.56, 1.85, .092), (-.12, -.655, 1.965, .058), (.20, -.63, 1.88, .118), (.46, -.44, 1.93, .054), (-.55, -.34, 1.93, .050), (.05, -.52, 2.09, .042), (.60, -.20, 1.86, .040)):   # 眼
        e = np.array([x, y, z]); s.ell(e, (r * 1.45, r * 1.2, r * 1.35), k=.04, mat='bark', bone='jaw'); s.ell(e + [0, -r * .75, 0], (r * 1.05, r * .9, r * .78), R=rot(0, 20 * S_(x * 9), 0), op='s', k=.012, mat='dark'); s.ell(e + [0, -r * .42, 0], (r * .84, r * .84, r * .84), k=.004, mat='eye', bone='jaw', kc=.004); s.curve([e + [-r * 1.3, -r * .75, r * .45], e + [0, -r * 1.3, r * .95], e + [r * 1.3, -r * .75, r * .40]], [r * .22, r * .40, r * .22], k=.012, mat='bark', bone='jaw')
    # 嘴角的皮肉：上下顎之間拉開的筋膜，張口時頭不會像飄在空中
    s.cur = 3; CK = lambda P: {'jaw': ss(1.38, 1.62, P[:, 2]), 'body': 1 - ss(1.38, 1.62, P[:, 2])}
    for sx in (-1, 1):
        for j, (y, w) in enumerate(((.34, .17), (.10, .13), (-.12, .085), (.56, .20))): s.curve([(sx * (.80 - .10 * (y > .5)), y - .02, 1.24), (sx * (.74 - .10 * (y > .5)), y + .04, 1.50), (sx * (.78 - .10 * (y > .5)), y + .08, 1.76)], [w, w * .62, w], k=.05, mat='gum' if j in (1, 2) else 'hide', bone=CK)
    # 舌
    s.cur = 2; TB = lambda P: {'t0': ss(-.85, -.45, P[:, 1]), 't1': (1 - ss(-.85, -.45, P[:, 1])) * ss(1.0, 1.25, P[:, 2]), 't2': (1 - ss(-.85, -.45, P[:, 1])) * (1 - ss(1.0, 1.25, P[:, 2]))}
    s.curve([(0, -.05, 1.46), (.04, -.48, 1.52), (.08, -.90, 1.44), (.02, -1.14, 1.18), (-.08, -1.22, .86), (.02, -1.18, .60)], [.20, .20, .165, .130, .095, .012], .42, up=(0, 0, 1), k=.02, n=22, mat='tongue', bone=TB, disp=lambda P, t: .014 * np.sin(t * 70) - .020 * ss(.03, .0, np.abs(P[:, 0] - .04)))
    s.cur = 1   # 背脊：骨刺，與被吞者留下的燈籠骨架
    for k in range(13): x = .66 * S_(k * 2.4) * (1 - k / 18); y = .28 + .055 * k; z = 2.12 - .060 * k - .24 * abs(x); L = .40 + .26 * S_(k * 1.7); s.curve([(x, y, z - .08), (x * 1.15, y + .10, z + L * .55), (x * 1.2 + .04 * S_(k), y + .28, z + L)], [.095, .062, .005], k=.04, mat='bone' if k % 4 == 1 else 'bark', bone='jaw')
    for (x, y, z, r) in ((-.42, .52, 1.95, .13), (.38, .66, 1.86, .10)):
        for a in np.linspace(0, math.pi, 5)[:-1]: s.curve([(x + C_(a) * C_(b) * r, y + S_(a) * C_(b) * r, z + r * .9 + S_(b) * r * 1.15) for b in np.linspace(0, TAU, 13)], .014, k=.004, mat='bone', bone='jaw', smooth=False)
    s.cur = 0   # 封印繩
    for q, (z, r, a0, a1) in enumerate(((1.18, 1.03, .62, TAU - .42 + 1.0), (.62, 1.03, -.30, TAU - 1.35))):
        ring = lambda a: np.array([C_(a - 1.2) * r * (1.0 if z < 1 else .97), S_(a - 1.2) * r * .945, z + .05 * S_(a * 2 + q)]); s.curve([ring(LP(a0, a1, k / 24)) for k in range(25)], .062, k=.012, mat='rope', bone='belly'); e = ring(a1); s.curve([e, e + [-.05, -.10, -.14], e + [.02, -.12, -.38]], [.062, .055, .020], k=.012, mat='rope', bone='belly', flut=lambda P, t: .6 * t)
        for k in range(6): a = LP(a0, a1, (k + .5) / 6 + .02 * S_(k * 3)); p0 = ring(a); o = np.array([C_(a - 1.2), S_(a - 1.2), 0]); sd = np.array([-o[1], o[0], 0]); m.sheet(lambda u, v, p0=p0, o=o, sd=sd, k=k: p0 + o * (.075 + .03 * v) + sd * (u - .5) * .17 + np.array([0, 0, -.03 - (.28 + .05 * S_(k)) * v]), 1, 4, col=C['paper'] * .55, region='talisman', glow=.08, flut=lambda p, uv: uv[1] * .7, bone='belly')
    # 長臂巨爪、短腿
    for sx, b in ((-1, 'L'), (1, 'R')):
        s.curve([(sx * .66, .12, 1.44), (sx * 1.02, .10, 1.60), (sx * 1.25, .02, 1.38), (sx * 1.33, -.04, 1.08)], [.22, .165, .115, .100], k=.05, mat='bark', bone='arm' + b, disp=lambda P, t: .025 * (noise(P, 6, 2, 3) - .5)); s.ell((sx * 1.33, -.03, 1.06), (.125, .125, .125), k=.02, mat='bark', bone='fore' + b); s.curve([(sx * 1.36, .02, 1.08), (sx * 1.44, .10, 1.20), (sx * 1.48, .12, 1.34)], [.055, .035, .004], k=.03, mat='bone', bone='fore' + b)
        s.curve([(sx * 1.33, -.03, 1.06), (sx * 1.37, -.14, .82), (sx * 1.31, -.30, .52), (sx * 1.26, -.38, .36)], [.095, .125, .088, .100], k=.02, mat='bark', bone='fore' + b, disp=lambda P, t: .025 * (noise(P, 6, 2, 5) - .5)); s.ell((sx * 1.25, -.42, .27), (.165, .185, .115), k=.04, mat='hide', bone='hand' + b); s.curve([(sx * 1.30 + C_(a) * .115, -.32 + S_(a) * .115, .50) for a in np.linspace(0, TAU, 11)], .026, k=.005, mat='gold', bone='fore' + b, smooth=False)
        for q in range(4): a = -.62 + q * .42; d = np.array([S_(a) * sx * 1.0, -C_(a), 0]); p = np.array([sx * 1.25, -.44, .27]) + d * .12; s.curve([p, p + d * .16 + [0, 0, .06], p + d * .27 + [0, 0, -.08]], [.066, .054, .046], k=.02, mat='hide', bone='hand' + b); s.curve([p + d * .25 + [0, 0, -.05], p + d * .37 + [0, 0, -.10], p + d * .42 + [0, 0, -.24]], [.044, .034, .003], k=.01, mat='claw', bone='hand' + b)
        s.curve([(sx * .46, .06, .52), (sx * .54, -.02, .28), (sx * .52, -.02, .10)], [.26, .20, .17], k=.08, mat='hide', bone='leg' + b); s.ell((sx * .53, -.12, .075), (.20, .25, .085), k=.04, mat='hide', bone='leg' + b)
        for q in range(3): s.curve([(sx * .53 + (q - 1) * .12, -.30, .07), (sx * .53 + (q - 1) * .135, -.40, .07), (sx * .53 + (q - 1) * .14, -.47, .012)], [.050, .040, .004], k=.012, mat='claw', bone='leg' + b)
    for k, (a, f, h) in dict(hide=(0.55, 2.6, 0.3), bark=(0.6, 3.0, 0.4), claw=(0.4, 4, 0.3)).items(): s.mats[k] = M.cun(s.mats[k], a, f, seed=len(k), hi=h)   # 乾墨皴擦
    return s
