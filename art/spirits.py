# 召喚物的雕塑版外型。骨架與動作沿用 allies.py；每個函式回傳 Sculpt。
import math, numpy as np
from sculpt import *
import mats as M
from lib import P as C, mix, hexc, leaf
S_, C_ = math.sin, math.cos
SC = {}
def model(name, **opt):
    def d(f): f.opt = opt; SC[name] = f; return f
    return d
def look(d, up=(0, 0, 1)):
    """局部 z 朝 d 的旋轉矩陣"""
    d = np.array(d, float); d /= np.linalg.norm(d); u = np.array(up, float); x = np.cross(u, d); x = np.cross([0, 1, 0.01], d) if np.linalg.norm(x) < 1e-3 else x; x /= np.linalg.norm(x); return np.stack([x, np.cross(d, x), d], 1).astype(F32)
STONE = (.215, .262, .315)

def paw(s, c, w, l, h, mat, bone, sym=True, toes=3, claw=None, k=.02):
    """獸掌：掌墩＋趾，趾間有縫"""
    x, y, z = c; s.ell((x, y, z + h * .55), (w * .92, l * .85, h), k=k * 1.5, mat=mat, bone=bone, sym=sym)
    for i in range(toes):
        a = (i - (toes - 1) / 2); s.ell((x + a * w * .66, y - l * .72, z + h * .42), (w * .40, l * .46, h * .62), k=k * .55, mat=mat, bone=bone, sym=sym)
        if claw: s.curve([(x + a * w * .66, y - l * 1.02, z + h * .55), (x + a * w * .68, y - l * 1.28, z + h * .30), (x + a * w * .68, y - l * 1.36, z + .008)], [w * .13, w * .09, w * .02], k=.006, mat=claw, bone=bone, sym=sym)

def curlm(base):
    """渦卷：捲心發光，往外收回石頭"""
    def q(P, N, ao, cav, t): o = base(P, N, ao, cav, t); g = ss(.50, .92, t) * (.55 + .45 * ao); o['glow'] = np.maximum(o['glow'], g * .95); o['rgb'] = o['rgb'] * (1 - .6 * g)[:, None]; return o
    q.reg = base.reg; return q

class Big:
    """把一組零件以某點為中心放大：頭身比要改時不用逐一改座標"""
    def __init__(z, s, c, k): z.s, z.c, z.k = s, np.array(c, float), k
    def p(z, q): return tuple(z.c + (np.array(q, float) - z.c) * z.k)
    def ell(z, c, r, **k): z.s.ell(z.p(c), tuple(np.array(r) * z.k), **k)
    def curve(z, P, r, *a, **k): z.s.curve([z.p(q) for q in P], [q * z.k for q in r] if isinstance(r, list) else r * z.k, *a, **k)
    def spiral(z, c, r, t, w, *a, **k): z.s.spiral(z.p(c), r * z.k, t, w * z.k, *a, **{**k, 'rise': k.get('rise', 0) * z.k})
@model('lion_s', tris=796, size=256)
def lion_s():
    s = Sculpt(21, .0085); s.mats = dict(fire=M.fire(0, 0, .92, .34, axis=lambda P, t: cl(.10 + 1.25 * ss(.10, .58, P[:, 2])), seed=4), face=M.mask((.88, .90, .90), marks=lambda P: M.line(P, [(.16, .50), (.21, .545), (.25, .62)], .013, sym=True), markc=(.06, .26, .42), eyes=None, seed=3), tail=M.fire(0, 0, .80, .40, seed=6), stone=M.stone(mix(STONE, C['moon'], .10), cr=.95, cf=2.2, cw=.015, moss=.22, seed=3), mane=M.stone(mix(STONE, C['moon'], .20), cr=0, moss=.25, seed=8), mouth=M.glowm((.25, .9, .8), .95), curl=M.mask((.80, .86, .88), seed=5), eye=M.glowm((.9, 1, 1), 1.), ivory=M.flat((.80, .80, .72), .5, bump=.001), gold=M.gold(), cord=M.flat((.075, .10, .30), .2, var=.4, f=40, bump=.004, reg='rope'), dark=M.flat((.03, .04, .05), .5))
    st = dict(mat='fire'); fc = dict(mat='face')   # 和狐一樣兩塊分明：白臉白掌、青身青鬃，遠看先看到臉
    s.ell((0, .15, .37), (.295, .345, .275), k=.05, bone='body', **st); s.ell((0, -.05, .36), (.265, .20, .255), k=.09, bone='body', **st)
    for z, w in ((.30, .10), ): s.ell((.215, .30, z), (.13, .16, .17), k=.05, bone='body', sym=True, **st)  # 後臀
    # 頭：額高、口鼻寬。整顆放大兩成二：實際大小只有十幾個像素，先認臉
    h = Big(s, (0, -.10, .46), 1.22)
    h.ell((0, -.20, .635), (.285, .255, .255), k=.05, bone='head', **fc); h.ell((0, -.40, .585), (.185, .135, .115), k=.05, bone='head', **fc)
    h.ell((.092, -.475, .575), (.098, .075, .068), k=.03, bone='head', sym=True, **fc); h.ell((0, -.535, .648), (.088, .050, .050), k=.016, mat='dark', bone='head')
    h.ell((.042, -.578, .640), (.020, .022, .018), op='s', k=.010, mat='dark', sym=True)
    h.curve([(.030, -.420, .790), (.120, -.400, .845), (.225, -.325, .850), (.300, -.225, .930)], [.030, .048, .040, .012], k=.022, bone='head', sym=True, mat='tail')     # 眉
    h.ell((.120, -.415, .728), (.078, .056, .066), op='s', k=.012, mat='dark', sym=True); h.ell((.120, -.402, .724), (.064, .056, .054), k=.004, mat='eye', bone='head', sym=True, kc=.004)
    # 嘴：挖開、發光的喉嚨、四根牙、下顎
    h.ell((0, -.47, .492), (.150, .130, .050), op='s', k=.02, mat='mouth'); h.ell((0, -.385, .425), (.150, .150, .058), k=.018, mat='face', bone='jaw'); h.ell((0, -.505, .435), (.085, .045, .044), k=.03, mat='face', bone='jaw')
    h.curve([(.108, -.515, .535), (.110, -.530, .462)], [.024, .004], k=.006, mat='ivory', bone='head', sym=True, smooth=False); h.curve([(.070, -.515, .455), (.068, -.522, .518)], [.018, .004], k=.006, mat='ivory', bone='jaw', sym=True, smooth=False)
    h.ell((.268, -.115, .800), (.040, .075, .085), R=rot(20, 38, 25), k=.025, bone='head', sym=True, mat='face')
    # 捲雲鬃：大小錯落的渦卷包住後腦，頂上三個最大
    hc = np.array([0, -.16, .63]); cur = [((0, .22, 1.), .185, 1), ((.80, .20, .62), .150, 1), ((-.80, .16, .62), .155, -1), ((.95, .30, -.20), .130, -1), ((-.95, .30, -.18), .130, 1), ((.45, 1., .30), .160, -1), ((-.45, 1., .32), .160, 1), ((.0, .95, -.30), .130, 1)]
    for i, (d, r, sg) in enumerate(cur):
        d = np.array(d) / np.linalg.norm(d); R = look(d) @ rot(0, 0, i * 47); h.ell(hc + d * np.array([.262, .238, .235]), (r * 1.02, r * 1.02, .060), R=R, k=.022, mat='tail', bone='head'); h.spiral(hc + d * np.array([.292, .272, .268]), r * .82, 1.35 * sg, r * .30, R, a0=i * 1.3, rise=.022, k=.010, mat='curl', bone='head')
    # 腿與掌
    s.curve([(.190, -.09, .36), (.222, -.13, .22), (.212, -.145, .08)], [.115, .092, .100], k=.045, bone=('fl', 'fr'), sym=True, **st); paw(s, (.214, -.180, 0), .105, .120, .088, 'face', ('fl', 'fr'))
    s.curve([(.200, .33, .34), (.238, .37, .20), (.222, .345, .08)], [.120, .088, .092], k=.045, bone=('bl', 'br'), sym=True, **st); paw(s, (.224, .305, 0), .100, .115, .084, 'face', ('bl', 'br'))
    s.spiral((.300, .30, .36), .080, 1.3, .024, look((1, .12, .10)), a0=2.4, rise=.012, k=.014, mat='curl', bone='body'); s.spiral((-.300, .30, .36), .080, -1.3, .024, look((-1, .12, .10)), a0=.8, rise=.012, k=.014, mat='curl', bone='body')
    # 火焰狀尾
    s.curve([(0, .43, .42), (0, .55, .44), (.02, .60, .54)], [.055, .060, .050], k=.03, mat='tail', bone='tail'); s.spiral((.015, .575, .635), .098, 1.25, .040, rot(90, 0, 90), a0=-1.2, k=.018, mat='curl', bone='tail'); s.curve([(.02, .60, .58), (.03, .66, .74), (-.01, .60, .86)], [.052, .045, .006], k=.02, mat='tail', bone='tail'); s.curve([(0, .60, .56), (-.05, .71, .64), (-.04, .73, .75)], [.040, .034, .005], k=.02, mat='tail', bone='tail')
    # 頸繩與鈴
    s.curve([(.23 * S_(a), -.115 + .02 * C_(a) - .20 * C_(a) * .9, .425 - .045 * C_(a)) for a in np.linspace(-2.2, 2.2, 13)], .026, k=.008, mat='cord', bone='body'); s.ell((0, -.345, .335), (.058, .054, .054), k=.006, mat='gold', bone='body'); s.box((0, -.375, .312), (.080, .03, .014), op='s', r=.004, k=.004, mat='dark')
    s.dens = lambda V: V + np.stack([V[:, 0], V[:, 1] + .2, V[:, 2] - .6], 1) * (.35 * ss(-.05, -.30, V[:, 1]) * ss(.36, .5, V[:, 2]))[:, None]
    return s

WHITE = C['frost']; INK = C['ink']; CY = C['cyan']; BL = C['blue']; GO = C['gold']; PAPER = C['paper']; WOOD = np.array([.21, .125, .07]); WOODL = np.array([.38, .25, .135])
def flick(s, a, d, L, w, mat, bone, bend=(0, 0, .3), flat=.62, up=(0, 0, 1), k=.03, fl=.8, n=8, **o):
    """一條火舌：根粗、中段鼓、尖端收成一點，沿 bend 彎"""
    a, d, b = (np.array(v, float) for v in (a, d, bend)); d = d / np.linalg.norm(d); pts = [a + d * L * t + b * L * t * t for t in (0, .33, .66, 1)]
    return s.curve(pts, lambda t: w * (.72 + .55 * math.sin(math.pi * min(1, t * .8 + .1))) * (1 - t ** 2.2) + .003, flat, up=up, n=n, mat=mat, bone=bone, k=k, flut=lambda P, t: fl * t ** 1.3, **o)
def tail_bone(b0, b1, y0, y1): return lambda P: {b1: ss(y0, y1, P[:, 1]), b0: 1 - ss(y0, y1, P[:, 1])}

def fox_face(s, c, R, sc, bone, big):
    """狐面：寬額、尖吻、斜長的眼。局部座標：臉朝 -y，單位約 1"""
    T = lambda p: np.array(c) + R @ (np.array(p, float) * sc); E = lambda p, r, RR=None, **k: s.ell(T(p), np.array(r) * sc, R=(R if RR is None else R @ RR), mat='mask', bone=bone, **k)
    E((0, 0, .06), (.46, .30, .38), k=.05 * sc); E((.22, -.10, -.08), (.22, .19, .20), k=.10 * sc); E((-.22, -.10, -.08), (.22, .19, .20), k=.10 * sc)
    s.curve([T((0, -.14, -.04)), T((0, -.36, -.13)), T((0, -.56, -.19))], [.20 * sc, .125 * sc, .062 * sc], .86, up=R[:, 2], k=.09 * sc, mat='mask', bone=bone); s.ell(T((0, -.60, -.165)), np.array((.062, .050, .048)) * sc, k=.012 * sc, mat='dark', bone=bone)
    for sx, h, tl in ((-1, .60, .10), (1, .54, .02)):
        s.curve([T((sx * .27, .02, .28)), T((sx * (.36 + tl * .4), .04, .28 + h * .55)), T((sx * (.40 + tl), .09, .28 + h))], [.19 * sc, .125 * sc, .010 * sc], .42, up=R @ np.array([sx * .35, -1, 0]), k=.05 * sc, mat='mask', bone=bone); s.curve([T((sx * .28, -.09, .36)), T((sx * (.355 + tl * .4), -.05, .28 + h * .55)), T((sx * (.39 + tl), .02, .28 + h * .86))], [.095 * sc, .07 * sc, .006 * sc], .5, up=R @ np.array([sx * .35, -1, 0]), op='s', k=.02 * sc, mat='ear')
    RI = np.linalg.inv(R)
    def loc(P): return ((P - np.array(c, F32)) @ np.asarray(R, F32)) / sc
    def eyes(P): L = loc(P); return M.line(L, [(.085, -.035), (.20, .035), (.33, .135)], .040, .010, True) * (L[:, 1] < .02)
    def ink(P): L = loc(P); k = np.maximum(M.line(L, [(.055, -.065), (.19, .055), (.375, .185)], .068, .012, True), M.line(L, [(.30, -.06), (.24, -.17), (.13, -.235)], .016, .010, True)); k = np.maximum(k, M.line(L, [(0, -.27), (.10, -.245), (.17, -.20)], .012, .010, True)); return k * (L[:, 1] < .05)
    def blue(P):
        L = loc(P); k = np.maximum(M.line(L, [(0, .12), (.03, .22), (0, .40)], .040, .010), M.line(L, [(.075, .17), (.10, .25), (.07, .36)], .022, .010, True)); k = np.maximum(k, M.line(L, [(.26, -.13), (.38, -.10), (.45, .0)], .026, .010, True)); return np.maximum(k, M.line(L, [(.22, -.20), (.33, -.19), (.42, -.12)], .018, .010, True)) * (L[:, 1] < .10)
    base = M.mask((.80, .84, .86), marks=ink, markc=(.02, .02, .035), eyes=eyes, seed=4, gloss=.62)
    def mk(P, N, ao, cav, t):
        o = base(P, N, ao, cav, t); L = loc(P); k = blue(P) * (1 - o['glow']); o['rgb'] = o['rgb'] * (1 - k)[:, None] + np.array([[.05, .22, .70]]) * k[:, None]; o['glow'] = np.maximum(o['glow'], k * .42); e = ss(.50, .85, L[:, 2]); o['rgb'] = o['rgb'] * (1 - .8 * e)[:, None] + np.array([[.03, .07, .16]]) * .8 * e[:, None]; return o
    mk.reg = 'skin'; s.mats['mask'] = mk; s.mats['ear'] = M.flat((.05, .16, .42), .2, glow=.28); s.mats['dark'] = M.flat((.015, .012, .02), .8)

@model('fox_s', tris=796, size=256)
def fox_s():
    s = Sculpt(22, .009); FB = mix(BL, hexc('#0b2a66'), .55); s.mats = dict(fire=M.fire(0, 0, .95, .30, axis=lambda P, t: cl(ss(-.20, .34, P[:, 1]) * .7 + .35 * ss(.55, .05, P[:, 2])), seed=2), tail=M.fire(0, 0, .92, .50, seed=6), gold=M.gold(), cord=M.flat((.45, .08, .02), .2, var=.4, f=40, reg='rope'))
    f = dict(mat='fire')
    fox_face(s, (0, -.17, .69), rot(-16, 0, 0) @ rot(0, 5, 0), .80, 'head', False)
    # 火身：前胸鼓、腰收、像蓄勢的小獸
    B = lambda P: {'body': 1 - ss(.40, .62, P[:, 2]), 'head': ss(.40, .62, P[:, 2])}
    lick = lambda P, t: .045 * (noise(warp(P, .1, 4, 3), 4.2, 2, 5, (1.3, .55, 1.)) - .5)
    s.ell((0, .02, .36), (.235, .235, .235), k=.05, bone=B, disp=lick, **f); s.ell((0, .16, .30), (.205, .215, .190), k=.10, bone='body', disp=lick, **f); s.ell((0, -.02, .60), (.30, .20, .24), k=.08, bone='head', **f)
    for sx in (-1, 1): s.curve([(sx * .15, -.05, .26), (sx * .19, -.11, .13), (sx * .175, -.17, .035)], [.095, .070, .060], k=.04, bone='legL' if sx < 0 else 'legR', flut=.05, **f); s.ell((sx * .175, -.205, .035), (.062, .080, .040), k=.03, bone='legL' if sx < 0 else 'legR', **f); s.curve([(sx * .14, .20, .24), (sx * .19, .24, .12), (sx * .18, .20, .035)], [.10, .062, .050], k=.04, bone='body', **f)
    # 頰毛與背焰：往後掃的火舌，大小不一
    for (a, d, L, w) in (((.33, -.08, .62), (.75, .55, .10), .34, .085), ((.28, -.04, .46), (.70, .65, -.30), .30, .075), ((.27, .02, .82), (.45, .70, .55), .32, .075), ((-.33, -.08, .60), (-.80, .50, .02), .38, .090), ((-.27, -.02, .44), (-.65, .70, -.30), .26, .070), ((-.26, .02, .84), (-.40, .75, .60), .36, .080), ((0, .10, .90), (.12, .70, .75), .40, .095)): flick(s, a, d, L, w, 'tail', 'head', bend=(0, .10, .55), up=(0, 1, .3))
    # 大尾：S 形，根細腰粗，尾尖分三岔
    TB = tail_bone('body', 'tail', .22, .42); G = lambda t: .062 + .115 * math.sin(math.pi * min(1, t * .74 + .08)) * (1 - t ** 4)
    s.curve([(0, .26, .28), (.03, .50, .24), (.10, .70, .42), (.06, .66, .70), (-.05, .62, .88)], lambda t: G(t) * (1 - t ** 5) + .004, .85, n=16, mat='tail', bone=TB, k=.05, flut=lambda P, t: t ** 1.2)
    flick(s, (.12, .70, .50), (.50, .45, .55), .40, .070, 'tail', 'tail', bend=(-.35, 0, .45), up=(0, 1, .2), fl=1.); flick(s, (0, .66, .56), (-.75, .15, .55), .38, .066, 'tail', 'tail', bend=(.35, 0, .45), up=(0, 1, .2), fl=1.); flick(s, (.06, .74, .36), (.10, .95, .20), .30, .062, 'tail', 'tail', bend=(0, -.1, .6), fl=1.)
    s.curve([(.20 * S_(a), -.045 - .17 * C_(a), .475 + .035 * C_(a)) for a in np.linspace(-2.4, 2.4, 11)], .020, k=.006, mat='cord', bone='head'); s.ell((0, -.235, .455), (.046, .042, .044), k=.004, mat='gold', bone='head')
    s.dens = lambda V: V + np.stack([V[:, 0], V[:, 1] + .2, V[:, 2] - .70], 1) * (.30 * ss(.0, -.20, V[:, 1]) * ss(.45, .55, V[:, 2]))[:, None]
    return s

@model('fox_l', tris=1990, size=384)
def fox_l():
    s = Sculpt(23, .0085); FUR = (.62, .72, .80); inkleg = lambda P, N, ao, cav: 0.
    fr = M.fur(FUR, (.20, .30, .46), seed=3, st=(1, .25, .6)); legm = M.fur((.10, .13, .20), (.02, .03, .06), seed=5, st=(1, 1, .3), gloss=.4)
    def body(P, N, ao, cav, t):
        a = fr(P, N, ao, cav, t); b = legm(P, N, ao, cav, t); k = ss(.44, .26, P[:, 2]) * (P[:, 1] < .5); a['rgb'] = a['rgb'] * (1 - k)[:, None] + b['rgb'] * k[:, None]; m1 = M.line(P, [(-.30, .80), (-.10, .775), (.12, .790), (.30, .80)], .013, .006, ax=(1, 2)); q = 0
        for y, z, r in ((.20, .64, .075), (-.20, .63, .060)):   # 肩與臀的火焰渦紋
            d = np.hypot(P[:, 1] - y, P[:, 2] - z); an = np.arctan2(P[:, 2] - z, P[:, 1] - y); q = np.maximum(q, ss(.30, .12, np.abs(((d / r * 1.6 - an / TAU) % 1) - .5) * 2) * ss(r * 1.25, r * .9, d) * (np.abs(P[:, 0]) > .05))
        a['rgb'] = a['rgb'] * (1 - .8 * q)[:, None] + np.array([[.04, .20, .62]]) * (.8 * q)[:, None]; a['glow'] = cl(q * .60); return a
    body.reg = 'fur'; s.mats = dict(fur=body, fire=M.fire(0, 0, .95, .25, seed=2), tail=M.fire(0, 0, 1.0, .52, seed=6), gold=M.gold(), cord=M.flat((.45, .08, .02), .2, var=.4, f=40, reg='rope'))
    CH = lambda P: {'chest': 1 - ss(-.1, .15, P[:, 1]), 'hip': ss(-.1, .15, P[:, 1])}; f = dict(mat='fur')
    s.curve([(0, -.30, .72), (0, -.18, .69), (0, .0, .70), (0, .16, .72), (0, .29, .70)], [.115, .150, .112, .108, .125], .82, up=(0, 0, 1), k=.04, bone=CH, **f); s.ell((0, -.27, .68), (.105, .120, .150), k=.06, bone='chest', **f); s.ell((.062, .25, .66), (.090, .125, .140), k=.05, bone='hip', sym=True, **f); s.ell((.075, -.24, .70), (.060, .090, .120), k=.05, bone='chest', sym=True, **f)
    s.curve([(0, -.28, .76), (0, -.36, .88), (0, -.40, 1.01)], [.125, .095, .085], k=.05, bone=lambda P: {'chest': 1 - ss(.78, .95, P[:, 2]), 'head': ss(.78, .95, P[:, 2])}, **f)
    for k in range(9): a = (k - 4) * .42; flick(s, (.085 * S_(a), -.36 + .05 * (1 - C_(a)), .86 - .02 * (k % 2)), (.55 * S_(a), -.45 * C_(a), -.8), .15 + .04 * C_(a) + .02 * (k % 2), .036, 'fur', 'chest', bend=(0, .1, .1), up=(C_(a), S_(a), 0), k=.02, fl=.15)
    fox_face(s, (0, -.455, 1.10), rot(-8, 0, 0), .40, 'head', True); s.ell((0, -.40, 1.10), (.115, .085, .115), k=.03, mat='fur', bone='head')
    for sx, y, up, lo in ((-1, -.26, 'fl', 'fl2'), (1, -.26, 'fr', 'fr2'), (-1, .25, 'bl', 'bl2'), (1, .25, 'br', 'br2')):
        bk = y > 0; W = (lambda P, up=up, lo=lo: {up: ss(.30, .42, P[:, 2]), lo: 1 - ss(.30, .42, P[:, 2])}); dy = {-1: -.045, 1: .035}[sx] * (1 if bk else -1); y += dy
        s.curve([(sx * .072, y, .62), (sx * .090, y + (.0 if bk else .02), .48), (sx * .085, y + (-.055 if bk else .03), .36), (sx * .08, y + (.075 if bk else .0), .20), (sx * .08, y + (.02 if bk else -.01), .06)], [.082 if bk else .060, .070 if bk else .046, .043 if bk else .036, .025, .029], k=.03, bone=W, n=14, **f); paw(s, (sx * .08, y - .005 + (.02 if bk else -.01), 0), .046, .062, .040, 'fur', lo, sym=False, k=.012); s.curve([(sx * .08 + .034 * C_(a), y + (.055 if bk else -.004) + .034 * S_(a), .155) for a in np.linspace(0, TAU, 9)], .0085, k=.004, mat='gold', bone=lo, smooth=False)
        for q in range(2): flick(s, (sx * (.08 + .02 * q), y + .05, .08 + .07 * q), (sx * .3, .75, .45), .16 - .03 * q, .026, 'fire', lo, bend=(0, .1, .5), k=.012)
    # 頸圈火鬃：兩層
    for k in range(11):
        a = -.55 + k / 10 * (math.pi + 1.1); r = k % 2; b = (C_(a) * .085, -.33 + .03 * r, .93 + .085 * S_(a) - .06 * r); flick(s, b, (C_(a) * .75, .62, .10 + .55 * S_(a)), .24 + .07 * S_(k * 2.4) + .05 * r, .042, 'fire', 'head' if r == 0 else 'chest', bend=(0, .15, .45), up=(-S_(a), 0, C_(a)), k=.022)
    for k in range(5): flick(s, (0, -.18 + k * .10, .79 + .015 * (k % 2)), (0, .9, .5), .13 - .012 * k, .024, 'fire', 'chest' if k < 2 else 'hip', bend=(0, 0, .4), k=.012)
    # 七尾：扇形展開，長短、弧度、尖端捲向都不同
    for k in range(5):
        a = (k - 2) / 2; L = .92 - .20 * abs(a) + .10 * S_(k * 4); w = .066 + .010 * S_(k * 2.2); sg = -1 if k % 2 else 1; TB = (2, 2, 1, 0, 0)[k]; L *= 1 - .22 * a * a; pts = [(a * .05, .32, .70), (a * .32, .46 + .03 * abs(a), .72 + .03 * S_(k)), (a * .74, .60 + .06 * S_(k * 2), .68 + .34 * L), (a * 1.02 + .05 * sg, .64 + .05 * S_(k * 3), .74 + .72 * L), (a * 1.10 - .10 * a, .74, .80 + 1.0 * L)]
        s.curve(pts, lambda t, w=w: w * (.30 + .92 * math.sin(math.pi * min(1, t * .80 + .02)) ** 1.35) * (1 - t ** 5) + .003, .72, up=(0, 1, .4), n=15, k=.022, mat='tail', bone=lambda P, b='tail%d' % TB: {b: ss(.30, .46, P[:, 1]), 'hip': 1 - ss(.30, .46, P[:, 1])}, flut=lambda P, t: .9 * t ** 1.5); 
        if k in (0, 2, 4): p = pts[2]; flick(s, p, (a * .8 + .25 * sg, .35, .75), .30, .042, 'tail', 'tail%d' % TB, bend=(-.2 * sg, 0, .3), up=(0, 1, .3), k=.02, fl=.9)
    s.curve([(.108 * S_(a), -.325 - .10 * C_(a), .845 - .03 * C_(a)) for a in np.linspace(-math.pi, math.pi, 15)], .015, k=.004, mat='cord', bone='head', smooth=False); s.ell((0, -.445, .790), (.036, .034, .036), k=.004, mat='gold', bone='head'); s.box((0, -.476, .780), (.05, .03, .009), op='s', r=.003, k=.003, mat='dark')
    s.dens = lambda V: V + np.stack([V[:, 0], V[:, 1] + .45, V[:, 2] - 1.10], 1) * (.55 * ss(-.32, -.42, V[:, 1]) * ss(.95, 1.02, V[:, 2]))[:, None] + np.stack([V[:, 0], V[:, 1] * 0, V[:, 2] * 0], 1) * .0
    return s

def bell(s, c, r, bone, R=None, fl=0., mat='gold'):
    """鈴：肩、腰、外撇口，下方開口與舌"""
    s.rev([(r * .22, r * .98), (r * .60, r * .84), (r * .74, r * .35), (r * .82, -r * .30), (r * 1.06, -r * .62), (r * 1.02, -r * .78), (r * .5, -r * .74)], c, R=R, r=r * .02, k=.004, mat=mat, bone=bone, flut=fl)
def folds(n, amp, z0, z1, ph=0., tw=0.):
    """衣褶：下深上淺"""
    def d(P, t): a = np.arctan2(P[:, 1], P[:, 0]) + tw * P[:, 2]; k = ss(z1, z0, P[:, 2]); return amp * k * (np.abs(np.sin(a * n / 2 + ph + .6 * np.sin(a * 2 + ph))) ** .7 - .55)
    return d

@model('bell_s', tris=796, size=256)
def bell_s():
    s = Sculpt(24, .009); z01 = lambda P: ss(.02, .62, P[:, 2])
    def rb(P, N, ao, cav, t):
        n = noise(P, 5, 3, 3); z = z01(P); a = lerp(np.array([[.03, .22, .34]]), np.array([[.36, .52, .68]]), ss(.05, .75, z)[:, None]) * (.62 + .38 * ao)[:, None] * (.88 + .25 * (n - .5))[:, None]; a = a * (1 - .42 * ss(-.05, -.6, cav))[:, None]; h = M.line(P, [(-.6, .235), (0, .20), (.6, .235)], .016, .006, smooth=False, taper=False) * (np.abs(P[:, 0]) < .34); a = a * (1 - .85 * h)[:, None] + np.array([[.05, .20, .55]]) * (.85 * h)[:, None]; g = (1 - ss(.0, .42, z)) * ss(.38, .62, noise(P, 7, 3, 5, (1, 1, .25))) * .8 + h * .30; return dict(rgb=a, glow=cl(g), gloss=.15, h=.003 * (n - .5))
    rb.reg = 'cloth'
    def sl(P, N, ao, cav, t): e = ss(.70, .95, t) * ss(1.01, .97, t); n = noise(P, 6, 2, 4); a = lerp(np.array([[.76, .84, .90]]), np.array([[.06, .30, .60]]), e[:, None]) * (.65 + .35 * ao)[:, None] * (.9 + .2 * n)[:, None]; a = a * (1 - .42 * ss(-.05, -.6, cav) - .5 * ss(.975, .995, t))[:, None]; b = ss(.60, .63, t) * ss(.70, .67, t); a = a * (1 - .7 * b)[:, None] + np.array([[.80, .48, .14]]) * (.7 * b)[:, None]; return dict(rgb=a, glow=e * .26, gloss=.15 + .5 * b, h=0. * t)
    sl.reg = 'cloth'; fc = (0, -.235, .80)
    eye = lambda P: np.maximum(M.line(P, [(.050, .772), (.095, .752), (.150, .782)], .013, .006, True), 0) * (P[:, 1] < -.08); blush = lambda P: np.maximum(M.disc(np.stack([np.abs(P[:, 0]), P[:, 1] * 0, P[:, 2]], 1), (.150, 0, .722), .022, .02) * .5, np.maximum(M.line(P, [(-.016, .705), (.0, .700), (.016, .705)], .007, .005), M.line(P, [(0, .835), (.0, .862), (0, .885)], .012, .005))) * (P[:, 1] < -.08)
    s.mats = dict(robe=rb, sleeve=sl, skin=M.mask((.84, .87, .88), marks=blush, markc=(.62, .07, .10), eyes=eye, seed=2, gloss=.35), hair=M.fur((.085, .11, .19), (.012, .014, .030), seed=7, st=(1, 1, .12), gloss=.62), gold=M.gold(), blue=M.cloth((.05, .16, .50), glow=0), pap=M.flat(PAPER * .9, .2, glow=.22, reg='talisman'), wood=M.wood(), mark=M.glowm((.4, .02, .02), .1))
    WP = lambda P: np.stack([P[:, 0] - .10 * np.sin((1 - cl(P[:, 2] / .6)) * 3.4) * (1 - cl(P[:, 2] / .6)) ** 2, P[:, 1] - .24 * (1 - cl(P[:, 2] / .6)) ** 2, P[:, 2]], 1)
    bb = lambda P: {'skirt': 1 - ss(.28, .5, P[:, 2]), 'body': ss(.28, .5, P[:, 2])}; fl = lambda P, t: (1 - ss(0, .55, P[:, 2])) * .7
    s.rev([(.012, .0), (.085, .09), (.185, .185), (.262, .275), (.268, .36), (.215, .47), (.165, .57), (.130, .63)], warpf=WP, r=.012, k=.03, mat='robe', bone=bb, flut=fl, disp=folds(9, .042, .10, .55, 1.)); s.curve([(.02, .20, .10), (.10, .30, .05), (.05, .42, .10)], [.055, .035, .004], k=.05, mat='robe', bone='skirt', flut=.7); s.curve([(-.05, .18, .12), (-.14, .30, .10), (-.20, .33, .20)], [.045, .03, .004], k=.05, mat='robe', bone='skirt', flut=.8)
    # 腰帶與後結
    s.curve([(.172 * C_(a), .172 * S_(a) + .012, .545 + .012 * S_(a * 2)) for a in np.linspace(0, TAU, 17)], .034, .55, up=(0, 0, 1), k=.006, mat='blue', bone='body', smooth=False)
    for sx in (-1, 1): s.ell((sx * .085, .225, .575), (.095, .035, .062), R=rot(0, sx * 22, 0), k=.02, mat='blue', bone='body'); s.curve([(sx * .03, .22, .54), (sx * .08, .28, .40), (sx * .06, .33, .26)], [.034, .038, .020], .35, up=(1, 0, 0), k=.01, mat='blue', bone='skirt', flut=.5)
    # 頭：大圓臉、齊瀏海、兩側垂髮、腦後長髮
    s.ell((0, -.015, .80), (.228, .222, .228), k=.02, mat='skin', bone='head'); H = dict(mat='hair', bone='head')
    s.ell((0, .045, .845), (.262, .245, .240), k=.02, **H); s.ell((0, -.30, .735), (.200, .17, .125), op='s', k=.03, mat='hair'); s.ell((0, -.012, .795), (.226, .222, .226), k=.004, mat='skin', bone='head', kc=.004)
    for x, z1, w in ((-.135, .850, .050), (-.062, .872, .046), (.012, .862, .048), (.082, .876, .044), (.148, .848, .048)): s.curve([(x * .8, -.13, 1.02), (x * 1.05, -.225, .93), (x * 1.08, -.232, z1)], [w * .9, w, w * .45], .55, up=(0, 1, .3), k=.012, **H)
    for sx, z in ((-1, .50), (1, .54)): s.curve([(sx * .20, -.07, .92), (sx * .250, -.11, .74), (sx * .215, -.13, z)], [.055, .058, .012], .7, up=(sx, -.4, 0), k=.015, mat='hair', bone='head', flut=lambda P, t: .5 * t)
    for x, y, z, w in ((-.17, .30, .30, .070), (-.06, .36, .20, .085), (.07, .37, .26, .085), (.18, .30, .36, .065)): s.curve([(x * .8, .20, .88), (x * 1.2, .30, .60), (x * 1.1, y, z)], [w * 1.2, w, .006], .55, up=(0, 1, 0), k=.035, mat='hair', bone='head', flut=lambda P, t: .8 * t ** 1.4)
    s.ext([(-.095, -.02), (.095, -.02), (.055, .10), (.0, .205), (-.045, .11)], .018, (.02, -.185, 1.045), rot(72, 0, 6), r=.004, k=.004, mat='pap', bone='head'); s.curve([(.245 * C_(a), .03 + .232 * S_(a), .985 - .035 * S_(a)) for a in np.linspace(-2.6, -.54, 9)], .013, k=.004, mat='blue', bone='head')
    # 長袖：袖口闊如喇叭，下緣垂墜
    for sx, b in ((-1, 'armL'), (1, 'armR')):
        s.curve([(sx * .12, -.02, .580), (sx * .25, -.07, .535), (sx * .37, -.12, .460), (sx * .43, -.15, .400)], [.062, .085, .118, .135], .52, up=(0, 1, .2), k=.02, mat='sleeve', bone=b, flut=lambda P, t: .5 * t ** 2); s.curve([(sx * .30, -.09, .47), (sx * .42, -.12, .32), (sx * .45, -.06, .14)], [.075, .080, .012], .40, up=(0, 1, 0), k=.05, mat='sleeve', bone=b, flut=lambda P, t: t ** 1.2)
    s.ell((.445, -.185, .455), (.036, .040, .038), k=.01, mat='skin', bone='armR'); s.curve([(.445, -.19, .43), (.475, -.235, .56), (.485, -.25, .64)], [.018, .016, .014], k=.005, mat='wood', bone='armR'); bell(s, (.488, -.255, .715), .092, 'armR')
    s.dens = lambda V: V + np.stack([V[:, 0], V[:, 1], V[:, 2] - .80], 1) * (.28 * ss(.0, -.12, V[:, 1]) * ss(.60, .66, V[:, 2]) * ss(.36, .28, np.abs(V[:, 0])))[:, None]
    return s

def tile_eave(s, c, R, r0, th, mat, bone, n=6, lift=.12, ph=0., drop=.09, k=.012):
    """翹簷瓦頂：n 個翹角，微微下垂再翹起"""
    def w(P): a = np.arctan2(P[:, 1], P[:, 0]); r = np.hypot(P[:, 0], P[:, 1]) / R; u = np.maximum(0, np.cos((a - ph) * n)) ** 3; return np.stack([P[:, 0], P[:, 1], P[:, 2] - lift * u * r ** 4], 1)
    s.rev([(r0 * .9, 0), (R * .70, -drop * .55), (R, -drop), (R, -drop + th), (R * .72, -drop * .3 + th * 1.4), (r0, drop * .55 + th), (r0 * .6, drop + th)], c, warpf=w, r=.008, k=k, mat=mat, bone=bone)
def eave_mat(cs, seed=0):
    """瓦：放射狀瓦壟、同心瓦片、金邊"""
    def q(P, N, ao, cav, t):
        a = np.arctan2(P[:, 1], P[:, 0]); r = np.hypot(P[:, 0], P[:, 1]); z = P[:, 2]; R = np.zeros(len(P)); 
        for z0, z1, rr in cs: R = np.where((z >= z0) & (z < z1), rr, R)
        R = np.maximum(R, .1); u = r / R; rib = .5 + .5 * np.cos(a * 24); sc = (u * 7) % 1; n = noise(P, 9, 3, seed); c = np.array([[.040, .062, .095]]) * (.7 + .7 * n + .5 * rib * ss(.4, .5, u))[:, None]; c = c * (1 - .5 * ss(.85, 1., sc))[:, None] * (.5 + .5 * ao)[:, None]; e = ss(.915, .945, u) * (1 - 0 * u); c = c * (1 - e)[:, None] + np.array([[.95, .52, .12]]) * (.65 + .5 * n)[:, None] * e[:, None]; return dict(rgb=c, glow=0., gloss=.45 + .42 * e, h=.012 * rib * ss(.35, .5, u) * (1 - e) - .006 * ss(.8, 1., sc) * (1 - e))
    q.reg = 'tile'; return q
def char(P, holes, w=.05):
    """燒焦的洞緣：回傳 (焦黑, 餘燼)"""
    d = np.full(len(P), 9.)
    for c, r in holes: Q = (P - np.array(c, F32)) / np.array(r, F32); d = np.minimum(d, (np.sqrt((Q ** 2).sum(1)) - 1) * min(r))
    n = (noise(P, 16, 2, 9) - .5) * .05; return ss(w, w * .15, d + n), ss(.020, .004, np.abs(d + n * .4))
def paper_mat(holes, ribz, zc, zr, glow=.8, seed=0, tint=(.80, .74, .60), glyph=None, stain=.8):
    base = M.paper(tint, glow, lambda P: ribz(P), seed, stain, 2, zc, zr)
    def q(P, N, ao, cav, t):
        o = base(P, N, ao, cav, t); k, e = char(P, holes); o['rgb'] = o['rgb'] * (1 - .90 * k)[:, None]; o['glow'] = o['glow'] * (1 - .85 * k)
        if glyph is not None: g = glyph(P); o['rgb'] = o['rgb'] * (1 - .92 * g)[:, None]; o['glow'] = o['glow'] * (1 - .80 * g)
        o['glow'] = np.maximum(o['glow'], e * .85); return o
    q.reg = 'paper'; return q
def ribs(zs, w=.010):
    def f(P):
        o = np.zeros(len(P))
        for z in zs: o = np.maximum(o, ss(w, w * .3, np.abs(P[:, 2] - z)))
        return o
    return f

@model('lantern_s', tris=796, size=256)
def lantern_s():
    s = Sculpt(31, .009); W = lambda P: np.stack([P[:, 0] - .07 * (P[:, 2] - .5) ** 2 - .025 * np.sin(P[:, 2] * 9), P[:, 1], P[:, 2] - .03 * np.sin(np.arctan2(P[:, 1], P[:, 0]) + .8)], 1)
    eL, eR, mo = (((-.170, -.375, .800), (.150, .16, .128)), ((.165, -.375, .812), (.138, .16, .116)), ((.0, -.43, .560), (.215, .20, .100)))   # 提燈小僧：墨眼窩、大白眼、一張墨口。條紋和同色的洞俯視像菜捲
    gl = lambda P: np.maximum(M.line(P, [(.055, .905), (.150, .955), (.270, .930)], .040, .010, True), M.line(P, [(.300, .660), (.345, .615), (.335, .550)], .016, .008, True)) * (P[:, 1] < -.05)
    pw = lambda P: np.clip((P[:, 2] - .24) / .76, 0, 1); BN = lambda P: {'top': ss(.60, .66, P[:, 2]), 'body': 1 - ss(.60, .66, P[:, 2])}
    s.mats = dict(paper=paper_mat([eL, eR, mo], (lambda P: np.maximum(ribs([.375, .905], .009)(P), ribs([.475, .575, .675, .775], .010)(P) * ss(-.02, .16, P[:, 1]))), .62, .60, 1., 3, (.88, .82, .68), glyph=gl, stain=.15), eye=M.glowm((.9, 1, 1), 1.), dark=M.flat((.010, .014, .022), .2), fire=M.fire(0, 0, 1., .85, seed=2, con=.5, axis=lambda P, t: 0 * t), flame=M.fire(0, 0, 1., .45, seed=3), wood=M.wood(WOOD, seed=2), bam=M.wood(WOODL, seed=4, crackw=.2), gold=M.gold(), cord=M.flat((.40, .07, .03), .2, var=.4, f=40, reg='rope'), tas=M.fur((.30, .75, .72), (.02, .16, .20), seed=5, st=(1, 1, .1)), tal=M.flat(PAPER * .9, .2, glow=.25, reg='talisman'))
    s.rev([(.17, .235), (.315, .29), (.418, .38), (.462, .50), (.470, .62), (.438, .75), (.372, .87), (.275, .955), (.17, 1.0)], warpf=W, r=.004, k=.02, mat='paper', bone=BN, disp=lambda P, t: .006 * np.cos((P[:, 2] - .24) * TAU / .19) ** 2 - .012 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 3 + 1) ** 2)
    for (c, r), R in ((eL, rot(0, -10, 0)), (eR, rot(0, 10, 0)), (mo, None)): s.ell(c, r, R=R, op='s', k=.015, mat='dark', kc=.008)
    for sx, z, r in ((-1, .795, .100), (1, .806, .090)): s.ell((sx * .152, -.335, z - .006), (r, .070, r * .86), k=.004, mat='eye', bone='top', kc=.004)   # 眼睛收在眼窩裡，不凸出輪廓
    for x, z, L, u in ((-.115, .632, .085, 1), (.0, .642, .060, 1), (.120, .632, .095, 1), (-.055, .490, .060, 0), (.070, .490, .070, 0)):   # 撕裂的紙牙
        y = -math.sqrt(max(.01, .455 ** 2 - x * x)); s.curve([(x, y + .012, z), (x + .01, y - .006, z - L * (1 if u else -1))], [.042, .003], .45, up=(x, y, 0), smooth=False, k=.010, mat='paper', bone='top' if u else 'body')
    flick(s, (.03, -.36, .530), (.15, -1, -.10), .30, .075, 'flame', 'flame', bend=(-.2, .1, -.9), k=.03, up=(0, 0, 1), fl=.6)   # 火舌
    s.rev([(.235, .0), (.262, .03), (.250, .075), (.205, .085)], (.02, 0, .955), R=rot(0, 7, 0), r=.008, k=.008, mat='gold', bone='top'); s.ell((.02, 0, 1.03), (.195, .195, .13), R=rot(0, 7, 0), op='s', k=.008, mat='fire', kc=.006); flick(s, (.02, .0, .90), (.05, .10, 1), .34, .085, 'flame', 'top', bend=(-.10, .05, .2), k=.03, up=(0, 1, 0), fl=.35); flick(s, (-.03, .03, .92), (-.45, .25, 1), .22, .055, 'flame', 'top', bend=(.2, 0, .2), k=.03, up=(0, 1, 0), fl=.35);   # 頂口敞開，火光往上透
    s.rev([(.13, 0), (.235, .02), (.225, .07), (.14, .09)], (.02, 0, .175), r=.008, k=.008, mat='wood', bone='body'); s.curve([(.248 * C_(a) + .02, .248 * S_(a), 1.005 - .03 * C_(a)) for a in np.linspace(0, TAU, 15)], .013, k=.003, mat='gold', bone='top', smooth=False)
    s.curve([(-.15, 0, 1.04), (-.19, .01, 1.17), (-.07, .02, 1.29), (.10, .01, 1.26), (.19, 0, 1.14), (.17, 0, 1.03)], .026, k=.006, mat='bam', bone='hook'); s.curve([(-.02, .02, 1.28), (.10, .06, 1.37), (.25, .10, 1.32), (.33, .14, 1.18), (.38, .20, 1.09)], [.018, .018, .024, .020, .005], k=.006, mat='cord', bone='hook', flut=lambda P, t: t)
    s.ell((.02, -.02, .165), (.042, .042, .036), k=.004, mat='gold', bone='body'); s.curve([(.02, -.02, .14), (.02, .00, .08), (.03, .03, .02)], [.030, .048, .030], k=.004, mat='tas', bone='body', flut=lambda P, t: t)
    for sx, b in ((-1, 'legL'), (1, 'legR')): # 外翻的膝、木屐
        s.curve([(sx * .14, 0, .25), (sx * .235, -.02, .17), (sx * .19, -.03, .085)], [.052, .046, .040], k=.02, mat='wood', bone=b); s.ell((sx * .19, -.06, .088), (.066, .095, .036), k=.02, mat='wood', bone=b); s.box((sx * .19, -.055, .052), (.135, .245, .026), r=.008, k=.004, mat='bam', bone=b)
        for y in (-.115, .02): s.box((sx * .19, y, .022), (.120, .034, .048), r=.004, k=.004, mat='wood', bone=b)
    return s

@model('lantern_l', tris=1990, size=384)
def lantern_l():
    s = Sculpt(32, .0095); T = [(.20, .54, .42, 0, 'low'), (.70, .43, .34, .03, 'mid'), (1.13, .32, .28, -.02, 'cap')]
    mo = ((.0, -.46, .405), (.40, .28, .092)); e1 = ((-.140, -.36, .862), (.122, .15, .092)); e2 = ((.205, -.35, .866), (.112, .14, .086)); H = [mo]
    # 正面掛一塊「鬼瓦」宣紙面具，微微朝上，壓在兩層瓦簷前面：粗眉、大眼、鼻都在上面，下層的大嘴接成同一張臉
    pc = np.array([0, -.555, .905], F32); pR = look((0, -.90, .44))
    def loc(P): Q = (P - pc) @ pR; return np.stack([Q[:, 0], 0 * Q[:, 0], Q[:, 1]], 1)
    def brow(P): Q = loc(P); k = np.maximum(M.line(Q, [(.040, .070), (.130, .150), (.300, .165)], .046, .010, True), M.line(Q, [(.235, -.030), (.285, -.075), (.270, -.150)], .017, .008, True)); return np.maximum(np.maximum(k, M.line(Q, [(.0, .215), (.0, .130)], .022, .008, smooth=False)), M.line(Q, [(.0, -.075), (.050, -.115), (.120, -.105)], .018, .008, True))
    rz = [z0 + h * q for z0, _, h, _, _ in T for q in (.22, .50, .78)]
    def gl(P): f = P[:, 1] < 0; return np.maximum(M.line(P, [(-.31, 1.010), (-.17, 1.025), (-.03, .950)], .034, .008) * f, M.line(P, [(.09, .950), (.23, 1.025), (.36, 1.010)], .034, .008) * f)
    s.mats = dict(paper=paper_mat(H, ribs(rz, .013), .66, 1.6, .95, 5, (.86, .77, .60), gl, .18), eave=eave_mat([(.40, .90, .54 * 1.03), (.90, 1.32, .43 * 1.05), (1.32, 1.9, .32 * 1.10)], 3), fire=M.fire(0, 0, 1., .85, seed=2, con=.45, axis=lambda P, t: 0 * t), flame=M.fire(0, 0, 1., .40, seed=3), wood=M.wood(WOOD, seed=2), gold=M.gold(), mask=M.mask((.92, .87, .74), marks=brow, markc=(.030, .024, .020), seed=6, gloss=.5), eye=M.glowm((.9, 1, 1), 1.), tooth=M.flat((.80, .76, .62), .5, bump=.002), tas=M.fur((.85, .52, .16), (.20, .07, .03), seed=5, st=(1, 1, .1)), dark=M.wood((.07, .05, .05), glowc=.8, seed=6))
    for i, (z0, R, h, ox, b) in enumerate(T):
        n = 9; pr = [(R * (.52 + .48 * math.sin(math.pi * (.10 + .78 * j / n)) ** .75), h * j / n) for j in range(n + 1)]; jw = (lambda P: {'low': ss(.36, .44, P[:, 2]) * 1., 'jaw': 1 - ss(.36, .44, P[:, 2])}) if i == 0 else b
        s.rev(pr, (ox, 0, z0), r=.004, k=.012, mat='paper', bone=jw, disp=lambda P, t, h=h, z0=z0, i=i: .013 * np.cos((P[:, 2] - z0) * math.pi * 7 / h) ** 2 - .010 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 4 + i) ** 2)
        tile_eave(s, (ox, 0, z0 + h + .015), R * (.97, .97, 1.02)[i], R * .52, .026, 'eave', b, 6, (.15, .13, .11)[i], 0.0, .075, k=.008)
        for q in range(6):
            a = q * TAU / 6; c = np.array([ox + C_(a) * R * 1.02, S_(a) * R * 1.02, z0 + h + .075]); s.ell(c + [0, 0, .010], (.028, .028, .034), k=.005, mat='gold', bone=b)
            if (q + i) % 2 == 0: L = .20 + .04 * S_(q * 3 + i); s.curve([c + [0, 0, -.01], c + [C_(a) * .015, S_(a) * .015, -L * .5], c + [C_(a) * .03, S_(a) * .03, -L]], [.007, .026, .017], k=.004, mat='tas', bone=b, flut=lambda P, t: t)
    for (c, r), R in ((mo, None),): s.ell(c, r, R=R, op='s', k=.015, mat='fire', kc=.008)
    for k in range(9):   # 獠牙
        x = (k - 4) * .083 + .010 * S_(k * 3); u = k % 2 == 0; y = -math.sqrt(.50 ** 2 - x * x); L = (.085 + .055 * (abs(k - 4) in (2, 3)) + .015 * S_(k * 5)); z = .475 if u else .335; s.curve([(x, y + .02, z), (x * 1.03, y - .022, z - L * .6 * (1 if u else -1)), (x * .98, y - .008, z - L * (1 if u else -1))], [.036, .024, .003], .7, up=(x, y, 0), k=.010, mat='tooth', bone='low' if u else 'jaw')
    flick(s, (.03, -.30, .365), (.10, -1, .02), .38, .085, 'flame', 'jaw', bend=(-.15, -.05, .75), k=.03, flat=.45, fl=.5)
    s.ell(pc, (.350, .275, .070), R=pR, k=.02, mat='mask', bone='mid')
    for sx in (-1, 1):   # 瓦角往外上翹、眼窩挖深、裡面是火
        at = lambda x, y, z=0.: pc + pR @ np.array([sx * x, y, z]); s.curve([at(.24, .16), at(.34, .23, .02), at(.40, .35, .06)], [.080, .052, .004], .6, k=.03, mat='mask', bone='mid'); s.ell(at(.145, .005, .060), (.098, .084, .060), R=pR, op='s', k=.010, mat='dark'); s.ell(at(.145, .000, .030), (.078, .066, .045), R=pR, k=.004, mat='eye', bone='mid', kc=.004)
    s.ell(pc + pR @ np.array([0, -.055, .060]), (.050, .062, .040), R=pR, k=.03, mat='mask', bone='mid')
    s.rev([(.085, 0), (.115, .03), (.06, .07), (.095, .11), (.075, .16)], (-.02, 0, 1.475), r=.006, k=.008, mat='gold', bone='cap'); s.ell((-.02, 0, 1.70), (.072, .072, .085), k=.01, mat='flame', bone='cap')
    for a, L, w in ((0, .30, .050), (2.2, .22, .042), (4.1, .24, .042)): flick(s, (-.02 + .03 * C_(a), .03 * S_(a), 1.70), (.55 * C_(a), .55 * S_(a) + .15, 1), L, w, 'flame', 'cap', bend=(-.25 * C_(a), .1, .3), up=(S_(a), C_(a), 0), k=.03)
    s.rev([(.24, 0), (.335, .03), (.325, .08), (.22, .10)], (0, 0, .145), r=.008, k=.008, mat='wood', bone='low')
    for q, (a, r) in enumerate(((.25, .2), (2.55, .23), (4.55, .21))):
        b = ['legL', 'legR', 'legB'][q]; d = np.array([C_(a), S_(a), 0]); s.curve([d * r + [0, 0, .20], d * r * 1.55 + [0, 0, .15], d * r * 1.45 + [0, 0, .05]], [.070, .062, .048], k=.02, mat='wood', bone=b); s.ell(d * r * 1.6 + [0, -.02, .035], (.085, .095, .040), k=.03, mat='wood', bone=b)
        for j in (-1, 0, 1): e = np.array([C_(a + j * .45), S_(a + j * .45), 0]); s.curve([d * r * 1.6 + e * .06 + [0, 0, .045], d * r * 1.6 + e * .135 + [0, 0, .040], d * r * 1.6 + e * .165 + [0, 0, .006]], [.026, .018, .003], k=.012, mat='gold', bone=b)
    m = s.x
    for a, z, L, w, b in ((-.42, .70, .40, .13, 'mid'), (-2.78, .68, .32, .12, 'mid'), (.55, .72, .38, .13, 'mid'), (2.5, .70, .36, .12, 'low'), (2.95, 1.13, .26, .10, 'cap'), (1.0, 1.14, .27, .10, 'cap')):
        c = np.array((C_(a), S_(a), 0)); sd = np.array((-S_(a), C_(a), 0)); R0 = .58 if z < 1 else .47; m.sheet(lambda u, v, c=c, sd=sd, R0=R0, z=z, L=L, w=w: c * (R0 + .05 * S_(v * 2.6) + .015 * S_(u * 3.1)) + sd * (u - .5) * w * (1 - .1 * v) + np.array((0, 0, z - L * v)), 2, 5, region='talisman', col=C['paper'], glow=.30, flut=lambda p, uv: uv[1] ** 1.4, bone=b)
    return s

def grit(f):   # 在上釉的臉上加石紋：細砂、鑿點、稜邊磨白
    def q(P, N, ao, cav, t):
        d = f(P, N, ao, cav, t); a = noise(P, 34, 2, 21); b = noise(P, 13, 3, 22); pit = ss(.60, .74, noise(P, 21, 2, 23)); d['rgb'] = d['rgb'] * (.74 + .34 * a + .26 * b)[:, None] * (1 - .42 * pit)[:, None]; d['h'] = d['h'] + .005 * (a - .5) - .006 * pit; return d
    q.__dict__.update(f.__dict__); return q
@model('lion_l', tris=1990, size=384)
def lion_l():
    s = Sculpt(33, .0095); BK = lambda P: ss(.66, .80, P[:, 2]) * ss(-.12, .0, P[:, 1])
    carve = lambda P: M.line(np.stack([P[:, 1], P[:, 1], P[:, 2]], 1), [(-.02, .50), (.10, .42), (.22, .50), (.34, .43)], .012, .006) * (np.abs(P[:, 0]) > .22)
    def lk(P):   # 獅面上的墨：粗眼眶、額上一筆、頰鬚三道、鼻樑到嘴角
        k = np.maximum(M.line(P, [(.045, .900), (.125, .985), (.235, .985)], .046, .008, True), M.line(P, [(.205, .900), (.270, .860), (.300, .780)], .026, .008, True)); k = np.maximum(k, np.maximum(M.line(P, [(.150, .815), (.215, .820), (.265, .800)], .011, .007, True), M.line(P, [(.160, .775), (.215, .765), (.250, .740)], .010, .007, True)))
        return np.maximum(k, M.line(P, [(.0, .825), (.055, .790), (.135, .800)], .012, .006, True)) * (P[:, 1] < -.30)
    s.mats = dict(stone=M.stone(mix(STONE, C['moon'], .0), cr=.95, cf=1.7, cw=.014, moss=.16, seed=3, carve=carve), face=grit(M.mask((.86, .80, .66), marks=lk, markc=(.030, .024, .020), seed=4, gloss=.30)), mane=M.stone(mix(STONE, C['moon'], .95), cr=0, moss=.0, seed=8, reg='fur'), tile=M.stone((.085, .125, .175), cr=0, moss=.45, seed=9, reg='tile'), mouth=M.flat((.035, .016, .016), .3), curl=curlm(M.stone(mix(STONE, C['moon'], .95), cr=0, moss=.0, seed=8, reg='fur')), eye=M.glowm((.9, 1, 1), 1.), ivory=M.flat((.80, .80, .72), .5, bump=.001), gold=M.gold(), cord=M.flat((.075, .10, .30), .2, var=.4, f=60, bump=.004, reg='rope'), dark=M.flat((.03, .04, .05), .5), core=M.fire(0, 0, 1., .7, seed=3, axis=lambda P, t: 0 * t))
    CH = lambda P: {'chest': 1 - ss(.08, .26, P[:, 1]), 'hip': ss(.08, .26, P[:, 1])}; st = dict(mat='stone')
    s.ell((0, -.08, .56), (.330, .340, .320), k=.05, bone='chest', **st); s.ell((0, .20, .53), (.290, .34, .270), k=.12, bone=CH, **st); s.ell((0, .38, .52), (.285, .22, .270), k=.10, bone='hip', **st); s.ell((0, -.30, .50), (.240, .17, .230), k=.08, bone='chest', **st)
    # 頭
    hd = dict(bone='head'); fc = dict(mat='face'); s.ell((0, -.36, .86), (.265, .255, .245), k=.06, **hd, **fc); s.ell((0, -.58, .80), (.185, .145, .110), k=.05, **hd, **fc); s.ell((.095, -.665, .795), (.100, .080, .068), k=.03, sym=True, **hd, **fc); s.ell((0, -.735, .868), (.092, .055, .052), k=.016, mat='dark', **hd); s.ell((.045, -.782, .858), (.022, .024, .020), op='s', k=.008, mat='dark', sym=True)
    s.curve([(.022, -.655, .955), (.095, -.650, 1.000), (.200, -.575, 1.060), (.300, -.450, 1.140), (.365, -.350, 1.290)], [.034, .056, .062, .044, .006], k=.018, sym=True, mat='mane', **hd); s.ell((.130, -.600, .922), (.092, .066, .062), R=rot(0, -24, 0), op='s', k=.010, mat='dark', sym=True); s.ell((.132, -.590, .918), (.066, .058, .034), R=rot(0, -24, 0), k=.004, mat='eye', sym=True, kc=.004, **hd)
    s.ell((0, -.655, .680), (.178, .170, .078), op='s', k=.014, mat='mouth'); s.ell((0, -.555, .590), (.168, .175, .056), k=.02, mat='face', bone='jaw'); s.ell((0, -.705, .598), (.092, .046, .046), k=.03, mat='face', bone='jaw')
    for (x, y, z, L, w, b, u) in ((.132, -.715, .750, .155, .034, 'head', -1), (.052, -.760, .742, .066, .021, 'head', -1), (.094, -.712, .632, .118, .029, 'jaw', 1), (.032, -.738, .630, .052, .018, 'jaw', 1)): s.curve([(x, y, z), (x * 1.04, y - .020, z + u * L * .6), (x * .98, y - .006, z + u * L)], [w, w * .7, .003], k=.006, mat='ivory', bone=b, sym=True)
    s.ell((.300, -.30, 1.07), (.042, .085, .125), R=rot(16, 40, 25), k=.025, sym=True, mat='mane', **hd)
    # 額頭：隆起、中間一個旋渦、兩旁往上梳的三撮，不是一塊空的碗
    s.ell((0, -.47, 1.045), (.165, .150, .085), R=rot(-32, 0, 0), k=.045, mat='mane', **hd); s.spiral((0, -.545, 1.100), .098, 1.25, .036, look((0, -.72, .70)), a0=1.2, rise=.030, n=22, k=.010, mat='curl', **hd)
    for x, L in ((0, .20), (.085, .17), (-.085, .17)): flick(s, (x, -.42, 1.10), (x * 2.2, .55, 1), L, .052, 'mane', 'head', bend=(0, .45, -.1), up=(0, 1, .1), fl=0, k=.022)
    # 鬃：十一個大卷，螺紋細、間隔深；再少就像戴耳機，再多從上面看是一團渦紋
    #，外圈伸出火焰狀的鬃尖；卷太多太碎時，從背後看像一顆核桃
    hc = np.array([0, -.28, .84]); cur = []
    for ring, (n, th, r) in enumerate(((1, .0, .205), (5, .98, .200), (5, 1.74, .178))):
        for j in range(n): ph = (j + .5 * (ring % 2)) / n * TAU + .2; d = np.array([math.sin(th) * C_(ph), math.cos(th) * .9 + .0, math.sin(th) * S_(ph)]); cur.append((d, r * (1 + .16 * S_(j * 2.7 + ring)), 1 if (j + ring) % 2 else -1))
    for j in range(9):   # 鬃尖：往外、往後甩
        ph = (j / 8) * 1.16 * math.pi - .08 * math.pi; q = np.array([C_(ph), .34, S_(ph)]); q /= np.linalg.norm(q); L = .30 + .07 * S_(j * 2.3); flick(s, hc + q * np.array([.27, .27, .26]), q + np.array([0, .55, .10]), L, .078, 'mane', 'head' if hc[2] + q[2] * .26 > .72 else 'chest', bend=(-q[0] * .25, .25, .35), up=(0, 1, .1), fl=0, k=.03)
    for i, (d, r, sg) in enumerate(cur):
        d = d / np.linalg.norm(d); p = hc + d * np.array([.285, .285, .275])
        if (p[1] < -.44 and p[2] < 1.) or p[2] < .52: continue
        R = look(d) @ rot(0, 0, i * 53); s.ell(p, (r * 1.0, r * 1.0, .085), R=R, k=.022, mat='mane', bone='head' if p[2] > .70 else 'chest'); s.spiral(p + d * .046, r * .84, 1.45 * sg, r * .27, R, a0=i * 1.3, rise=.036, n=26, k=.009, mat='curl', bone='head' if p[2] > .70 else 'chest')
    for k, (x, y, z, r) in enumerate(((0, -.60, .545, .062), (.085, -.55, .560, .052), (-.085, -.55, .555, .056), (.03, -.52, .490, .046))): s.spiral((x, y, z), r, 1.2 * (1 if k % 2 else -1), r * .36, look((x * 3, -1, -.3)), a0=k * 2., n=16, k=.012, mat='curl', bone='jaw')
    # 四肢：肩胯隆起、雲紋、大掌
    for sx, y, up, lo in ((-1, -.24, 'fl', 'fl2'), (1, -.24, 'fr', 'fr2'), (-1, .38, 'bl', 'bl2'), (1, .38, 'br', 'br2')):
        W = (lambda P, up=up, lo=lo: {up: ss(.22, .34, P[:, 2]), lo: 1 - ss(.22, .34, P[:, 2])}); y0 = y - (.05 if sx > 0 else -.03) * (1 if y < 0 else -.6); s.ell((sx * .235, y, .52), (.125, .165, .175), k=.06, bone=up, **st); s.curve([(sx * .245, y, .46), (sx * .275, y0 - .01, .28), (sx * .265, y0 - .02, .10)], [.128, .098, .108], k=.05, bone=W, **st); paw(s, (sx * .268, y0 - .055, 0), .125, .145, .100, 'stone', lo, sym=False, claw='ivory', k=.022); s.spiral((sx * .335, y + .01, .545), .105, 1.45 * sx, .027, look((sx, .10, .12)), a0=1.2 + sx, rise=.018, k=.012, mat='curl', bone=up); s.curve([(sx * (.265 + .118 * C_(a) * sx * sx), y0 - .02 + .118 * S_(a), .195) for a in np.linspace(0, TAU, 13)], .017, k=.006, mat='gold', bone=lo, smooth=False)
        flick(s, (sx * .30, y0 + .06, .20), (sx * .25, 1, .45), .16, .040, 'mane', lo, bend=(0, -.1, .7), fl=0, k=.015)
    # 尾：一大叢石焰
    s.curve([(0, .54, .58), (0, .66, .62), (0, .70, .74)], [.075, .080, .070], k=.03, mat='stone', bone='tail'); s.spiral((0, .70, .84), .125, 1.3, .050, rot(90, 0, 90), a0=-1.2, k=.02, mat='curl', bone='tail')
    for d, L, w in (((.10, .15, 1), .42, .070), ((.50, .20, .8), .30, .055), ((-.55, .25, .8), .34, .058), ((0, .8, .7), .28, .055)): flick(s, (0, .70, .84), d, L, w, 'mane', 'tail', bend=(-d[0] * .7, -.15, .3), up=(0, 1, .2), fl=0, k=.03)
    # 背上的殘瓦：一段正脊、斜插的筒瓦與瓦當
    for i in range(5): s.box((.02 * S_(i * 2), .02 + i * .105, .855 - .012 * i + .008 * S_(i * 3)), (.20 - .012 * i, .125, .050), R=rot(9 + 3 * S_(i * 4), 7 * S_(i * 1.7), 6 * S_(i * 2.3)), r=.010, k=.010, mat='tile', bone='chest' if i < 1 else CH if i < 3 else 'hip')
    for i, (x, y, z, a, b, L) in enumerate(((.17, .06, .81, 38, 12, .20), (.20, .20, .775, 42, -8, .18), (.18, .35, .76, 40, 14, .17), (-.18, .10, .80, -40, -10, .20), (-.20, .26, .77, -44, 8, .19), (-.165, .40, .755, -38, -14, .15), (.09, .47, .79, 15, 30, .16))):
        R = rot(b, a, 0); d = R @ np.array([1., 0, 0]) * (1 if x > 0 else -1); s.curve([np.array([x, y, z]) - d * L * .5, np.array([x, y, z]) + d * L * .5], .036, k=.010, mat='tile', bone='chest' if y < .1 else CH if y < .3 else 'hip', smooth=False); s.ell(np.array([x, y, z]) + d * L * .5, (.046, .046, .018), R=look(d), k=.006, mat='tile', bone='chest' if y < .1 else CH if y < .3 else 'hip')
    s.ell((.0, .22, .80), (.16, .06, .05), op='s', k=.02, mat='core')   # 脊上裂口：裡面是火
    s.curve([(.275 * S_(a), -.20 - .33 * C_(a), .60 - .09 * C_(a)) for a in np.linspace(-2.2, 2.2, 15)], .034, k=.008, mat='cord', bone='chest'); s.ell((0, -.565, .450), (.070, .064, .066), k=.006, mat='gold', bone='chest'); s.box((0, -.615, .430), (.10, .05, .016), op='s', r=.004, k=.004, mat='dark')
    s.dens = lambda V: V + np.stack([V[:, 0], V[:, 1] + .45, V[:, 2] - .85], 1) * (.30 * ss(-.36, -.55, V[:, 1]) * ss(.56, .66, V[:, 2]))[:, None]
    return s

FE = np.array([.024, .034, .070]); FEI = np.array([.026, .034, .082]); FEH = np.array([.10, .20, .32])
def wing_mat(tipf, seed=0, big=False):
    """羽：羽軸、羽枝細紋、覆羽魚鱗狀層疊；翅緣發光"""
    def q(P, N, ao, cav, t):
        x = np.abs(P[:, 0]); y = P[:, 1]; n = noise(P, 5, 3, seed); sc = 9. if big else 7.; row = np.floor((y + .3) * sc); u = (x * sc * .9 + .5 * (row % 2)) % 1 - .5; v = ((y + .3) * sc) % 1; d = np.hypot(u * 1.5, (v - .15) * .9); co = ss(.62, .50, d); e = ss(.40, .60, d) * co; k = ss(.13, .02, y + .22 * x - .01) * .0 + 1; tp = tipf(P); vane = .5 + .5 * np.sin((y * 1.0 - x * .55) * 84); a = FE[None] * (.9 + .9 * (n - .5))[:, None] + FEH[None] * (.06 * vane + .10 * co * (1 - v) + .02)[:, None]; a = a * (1 - .5 * e)[:, None] * (.5 + .5 * ao)[:, None]; a = a + FEH[None] * (.22 * ss(.1, .7, cav))[:, None]; g = tp * (.55 + .45 * vane) * (.7 + .5 * n); return dict(rgb=a, glow=cl(g), gloss=.52, h=.010 * co * (1 - v) + .0025 * vane)
    q.reg = 'feather'; return q

@model('crow_s', tris=796, size=256)
def crow_s():
    s = Sculpt(41, .0085); OUT = [(.05, -.10), (.16, -.185), (.30, -.215), (.44, -.17), (.60, -.27), (.90, -.36), (.70, -.165), (.92, -.12), (.68, -.03), (.82, .07), (.57, .075), (.66, .22), (.43, .16), (.44, .33), (.29, .22), (.22, .33), (.14, .21), (.05, .22)]
    LE = [(.05, -.10), (.16, -.185), (.30, -.215), (.44, -.17), (.60, -.27), (.90, -.36)]; from sculpt import _poly
    V = np.array(OUT, F32)
    def tip(P): d = -_poly(np.abs(P[:, 0]).astype(F32), P[:, 1].astype(F32), V); x = np.abs(P[:, 0]); return cl(ss(.050, .008, d) * ss(.34, .60, x + P[:, 1] * .6) * (np.abs(P[:, 0]) > .1) + ss(.60, .92, x) * .55)
    s.mats = dict(wing=wing_mat(tip, 3), body=M.fur((.095, .15, .23), (.018, .024, .045), seed=4, st=(1, .35, 1), gloss=.5), beak=M.flat((.42, .30, .14), .75, bump=.001), eye=M.glowm((.9, 1, 1), 1.), edge=M.fire(0, 0, .95, .8, seed=2, con=.4), crest=M.fire(0, 0, .25, 1., seed=5), leg=M.flat((.30, .21, .10), .5), dark=M.flat((.02, .02, .03), .6))
    tilt = lambda Q: np.stack([Q[:, 0], Q[:, 1], Q[:, 2] - .16 * Q[:, 0] ** 1 * 0 + .10 * np.abs(Q[:, 0]) ** 2], 1); WB = lambda P: {'wl': ss(-.03, -.09, P[:, 0]) * ss(-.46, -.36, P[:, 0]), 'wl2': ss(-.36, -.46, P[:, 0]), 'wr': ss(.03, .09, P[:, 0]) * ss(.46, .36, P[:, 0]), 'wr2': ss(.36, .46, P[:, 0]), 'body': ss(.10, .05, np.abs(P[:, 0]))}
    s.ext(OUT, .030, (0, 0, .045), rot(), r=.010, warpf=tilt, k=.02, sym=True, mat='wing', bone=WB); s.curve([(x, y + .012, .06 - .10 * x * x) for x, y in LE], [.040, .050, .046, .036, .024, .004], .7, k=.012, sym=True, mat='wing', bone=WB, smooth=False); s.curve([(x, y - .012, .082 - .10 * x * x) for x, y in LE], [.006, .014, .016, .014, .012, .003], k=.004, sym=True, mat='edge', bone=WB, smooth=False)
    s.curve([(0, -.27, .05), (0, -.12, .03), (0, .06, .005), (0, .22, .01), (0, .32, .02)], [.095, .140, .142, .095, .030], .92, k=.03, mat='body', bone='body', disp=lambda P, t: .010 * np.cos(P[:, 1] * 60) * ss(.3, .7, noise(P, 7, 1, 2)))
    s.ell((0, -.325, .095), (.128, .135, .120), k=.05, mat='body', bone='head'); s.curve([(0, -.42, .085), (0, -.52, .085), (.003, -.63, .015)], [.066, .046, .003], .9, k=.02, mat='beak', bone='head'); s.curve([(0, -.42, .052), (0, -.49, .040), (0, -.545, .012)], [.040, .026, .003], .8, k=.004, mat='beak', bone='head')
    s.curve([(.040, -.440, .155), (.085, -.415, .172), (.120, -.350, .165)], [.018, .024, .004], .7, k=.006, mat='dark', bone='head', sym=True); s.ell((.088, -.405, .128), (.034, .036, .026), k=.004, mat='eye', bone='head', sym=True, kc=.004)
    for x, L, w, dx in ((0, .30, .040, .05), (.05, .22, .032, .30), (-.05, .24, .034, -.25)): flick(s, (x, -.30, .185), (dx, .75, .75), L, w, 'crest', 'head', bend=(0, .5, -.2), up=(1, 0, 0), k=.025, fl=.7)
    for a, L in ((-.55, .30), (-.18, .38), (.20, .36), (.56, .31)): d = np.array([S_(a), C_(a), .0]); s.curve([d * .02 + [0, .24, .015], d * L * .6 + [0, .24, .02], d * L + [0, .24, .0]], [.040, .062, .010], .30, up=(0, 0, 1), k=.012, mat='wing', bone='tail', flut=lambda P, t: .3 * t)
    for sx in (-1, 1): s.curve([(sx * .05, .08, -.09), (sx * .065, .14, -.18), (sx * .065, .07, -.215)], [.024, .014, .008], k=.01, mat='leg', bone='body')
    return s

@model('crow_l', tris=1990, size=384)
def crow_l():
    s = Sculpt(42, .0075); from sculpt import _poly
    OUT = [(.05, -.08), (.12, -.150), (.22, -.210), (.33, -.225), (.44, -.185), (.50, -.10), (.46, .02), (.36, .09), (.22, .12), (.10, .13), (.05, .12)]; LE = OUT[:5]; V = np.array(OUT, F32)
    def w3(P):
        x = P[:, 0]; o = {'body': ss(.10, .05, np.abs(x))}
        for sg, n in ((-1, 'l'), (1, 'r')): q = x * sg; o['w' + n] = ss(.03, .09, q) * ss(.24, .16, q); o['w%s2' % n] = ss(.16, .24, q) * ss(.41, .33, q); o['w%s3' % n] = ss(.33, .41, q)
        return o
    def bm(P, N, ao, cav, t):   # 身體：鱗狀羽＋胸前金紋
        a = np.arctan2(P[:, 0], P[:, 2] - .03); r = np.floor((P[:, 1] + .5) * 17); u = (a * 3.2 + .5 * (r % 2)) % 1 - .5; v = ((P[:, 1] + .5) * 17) % 1; d = np.hypot(u * 1.4, (v - .15) * .9); co = ss(.62, .48, d); e = ss(.36, .60, d) * co; n = noise(P, 6, 3, 4); c = FE[None] * (.9 + .8 * (n - .5))[:, None] + FEH[None] * (.30 * co * (1 - v) + .03)[:, None] + FEH[None] * (.5 * ss(.1, .7, cav))[:, None]; return dict(rgb=c * (1 - .55 * e)[:, None] * (.5 + .5 * ao)[:, None], glow=e * .10, gloss=.55, h=.009 * co * (1 - v))
    bm.reg = 'feather'
    s.mats = dict(wing=wing_mat(lambda P: np.zeros(len(P)), 3, True), body=bm, beak=M.flat((.10, .10, .13), .82, bump=.001), gold=M.gold(), eye=M.glowm((.9, 1, 1), 1.), edge=M.fire(0, 0, .95, .8, seed=2, con=.4), crest=M.fire(0, 0, .15, 1., seed=5), dark=M.flat((.02, .02, .03), .6), cord=M.flat((.45, .08, .02), .2, var=.4, f=60, reg='rope'), claw=M.flat((.62, .36, .10), .7, bump=.002))
    up = lambda Q: np.stack([Q[:, 0], Q[:, 1], Q[:, 2] - .05 * np.sin(np.abs(Q[:, 0]) * 6.)], 1); s.ext(OUT, .026, (0, 0, .055), rot(), r=.009, warpf=up, k=.02, sym=True, mat='wing', bone=w3); zl = lambda x: .072 + .05 * S_(x * 6)
    s.curve([(x, y + .010, zl(x)) for x, y in LE], [.042, .044, .036, .030, .012], .85, k=.012, sym=True, mat='wing', bone=w3, smooth=False); s.curve([(x, y - .010, zl(x) + .024) for x, y in LE], [.004, .011, .013, .011, .003], k=.004, sym=True, mat='edge', bone=w3, smooth=False); s.curve([(.335, -.215, .125), (.375, -.300, .135), (.385, -.350, .115)], [.022, .016, .002], k=.008, sym=True, mat='claw', bone=('wl2', 'wr2'))
    s.curve([(0, -.22, .06), (0, -.13, .035), (0, .0, .015), (0, .12, .02), (0, .24, .04)], [.085, .112, .118, .092, .035], .92, k=.03, mat='body', bone='body'); s.curve([(0, -.18, .065), (0, -.27, .115), (0, -.335, .140)], [.095, .080, .070], k=.03, mat='body', bone='head'); s.ell((0, -.355, .145), (.072, .080, .068), k=.03, mat='body', bone='head')
    s.curve([(0, -.41, .148), (0, -.49, .150), (0, -.575, .078)], [.042, .033, .002], .9, k=.012, mat='beak', bone='head'); s.curve([(0, -.41, .118), (0, -.475, .108), (0, -.52, .085)], [.028, .019, .002], .8, k=.003, mat='beak', bone='jaw'); s.curve([(0, -.405, .192), (0, -.455, .186), (0, -.49, .172)], [.016, .013, .003], k=.004, mat='gold', bone='head')
    s.ell((.052, -.385, .160), (.018, .021, .015), k=.003, mat='eye', bone='head', sym=True, kc=.003); s.curve([(.022, -.425, .186), (.055, -.395, .196), (.078, -.335, .194), (.080, -.28, .215)], [.010, .016, .012, .002], .7, k=.004, mat='gold', bone='head', sym=True)
    for i, (x, L, w, dx) in enumerate(((0, .30, .030, .05), (.035, .25, .026, .30), (-.035, .26, .026, -.32), (.055, .18, .022, .60), (-.055, .19, .022, -.62))): flick(s, (x, -.335 + .02 * abs(i), .200 - .004 * i), (dx, .85, .62), L, w, 'crest', 'head', bend=(0, .55, -.15), up=(1, 0, 0), k=.018, fl=.7)
    for k in range(9): a = -1.9 + k * .475; flick(s, (.075 * S_(a), -.225, .085 + .070 * C_(a)), (.5 * S_(a), .9, .35 * C_(a)), .15 + .03 * S_(k * 3), .030, 'body', 'head', bend=(.2 * S_(a), 0, .1), up=(S_(a), 0, C_(a)), k=.014, fl=.25, flat=.5)
    s.curve([(.098 * S_(a), -.205 - .02 * C_(a), .075 + .098 * C_(a)) for a in np.linspace(-math.pi, math.pi, 13)], .012, k=.003, mat='cord', bone='head', smooth=False); s.ell((0, -.245, -.035), (.026, .026, .028), k=.004, mat='gold', bone='head')
    for i, (x, y) in enumerate(((-.055, .06), (.055, .06), (0, .12))):   # 三足
        s.curve([(x, y, -.04), (x * 1.1, y + .055, -.125), (x * 1.1, y + .01, -.195)], [.036, .018, .012], k=.015, mat='claw', bone='legs')
        for q in (-1, 0, 1): d = np.array([S_(q * .55), -C_(q * .55), 0]); o = np.array([x * 1.1, y + .01, -.195]); s.curve([o, o + d * .045 + [0, 0, -.004], o + d * .078 + [0, 0, -.040]], [.012, .010, .001], k=.006, mat='claw', bone='legs')
    m = s.x; G1 = lambda g: (lambda p, uv: g * max(ss(.72, 1, uv[1]), .30 * ss(.40, .5, abs(uv[0] - .5)) * ss(.5, .8, uv[1])))
    for sx, w1, w2, w3_ in ((-1, 'wl', 'wl2', 'wl3'), (1, 'wr', 'wr2', 'wr3')):
        for k in range(8): a = -.86 + k * .235; leaf(m, (sx * (.455 - .010 * k), -.165 + .024 * k, .060 - .003 * k), (sx * C_(a), S_(a), .05), (0, 0, 1), .56 - .030 * abs(k - 2.5), .098, w3_ if k < 5 else w2, FEI, G1(.95), curve=.13, flut=.25)
        for k in range(6): a = .98 + k * .09; leaf(m, (sx * (.375 - .052 * k), -.02 + .014 * k, .050), (sx * C_(a), S_(a), 0), (0, 0, 1), .35 - .016 * k, .100, w2 if k < 4 else w1, FEI, G1(.60), curve=.08, flut=.15)
        for r, (n, x0, dx, y0, L, z) in enumerate(((6, .150, .060, -.045, .235, .088), (5, .150, .062, -.120, .175, .104))):   # 蓋住翅根的兩排覆羽
            for k in range(n): x = x0 + dx * k; a = 1.12 - .16 * k; leaf(m, (sx * x, y0 - .012 * k, z + .05 * S_(x * 6) - .02), (sx * C_(a), S_(a), -.02), (0, 0, 1), L, .092, w1 if x < .2 else w2 if x < .37 else w3_, FEI * (1.25 + .3 * r), G1(.55), curve=-.05, flut=.05)
    for k in range(7): a = (k - 3) * .20; leaf(m, (S_(a) * .03, .21, .035 - .004 * abs(k - 3)), (S_(a), C_(a), .05), (0, 0, 1), .46 - .035 * abs(k - 3), .092, 'tail', FEI, G1(.75), curve=-.06, flut=.3)
    s.dens = lambda V: V + np.stack([V[:, 0], V[:, 1] + .38, V[:, 2] - .15], 1) * (.7 * ss(-.27, -.35, V[:, 1]) * ss(.12, .09, np.abs(V[:, 0])))[:, None]
    return s

@model('bell_l', tris=1990, size=384)
def bell_l():
    s = Sculpt(43, .0085); k1 = lambda P: 1 - cl(P[:, 2] / .76)
    WP = lambda P: np.stack([P[:, 0] - .07 * np.sin(k1(P) * 3.6) * k1(P) ** 2, P[:, 1] - .20 * k1(P) ** 2, P[:, 2]], 1); bb = lambda P: {'skirt': 1 - ss(.35, .62, P[:, 2]), 'body': ss(.35, .62, P[:, 2])}; fl = lambda P, t: (1 - ss(0, .7, P[:, 2])) * .6
    def robe(c0, c1, z0, z1, g, seed, pat=None):
        def q(P, N, ao, cav, t):
            n = noise(P, 5, 3, seed); z = ss(z0, z1, P[:, 2]); a = lerp(np.array([c1]), np.array([c0]), z[:, None]) * (.55 + .45 * ao)[:, None] * (.88 + .25 * (n - .5))[:, None]; a = a * (1 - .42 * ss(-.05, -.6, cav))[:, None]; gg = (1 - z) ** 2 * g * (.6 + .6 * n); go = np.zeros(len(P))
            if pat is not None: go = pat(P); a = a * (1 - go)[:, None] + np.array([[.95, .52, .12]]) * (.7 + .5 * n)[:, None] * go[:, None]; gg = gg * (1 - go) + .10 * go
            return dict(rgb=a, glow=cl(gg), gloss=.16 + .66 * go, h=.003 * (n - .5) + .003 * go)
        q.reg = 'cloth'; return q
    def seig(P): a = np.arctan2(P[:, 1], P[:, 0]); u = (a * 7 / math.pi) % 1 - .5; z = (P[:, 2] - .30) * 13; r = np.floor(z); v = z % 1; u = ((a * 7 / math.pi) + .5 * (r % 2)) % 1 - .5; d = np.hypot(u, v * .55); return np.maximum(ss(.05, .02, np.abs(d - .46)), ss(.05, .02, np.abs(d - .30))) * ss(.52, .46, P[:, 2]) * .85
    def slm(c0, c1, seed, band=True):
        def q(P, N, ao, cav, t): e = ss(.62, .96, t); n = noise(P, 6, 2, seed); a = lerp(np.array([c0]), np.array([c1]), e[:, None]) * (.6 + .4 * ao)[:, None] * (.9 + .2 * n)[:, None]; a = a * (1 - .45 * ss(-.05, -.6, cav) - .5 * ss(.985, .998, t))[:, None]; b = (ss(.70, .72, t) * ss(.78, .76, t) + ss(.81, .82, t) * ss(.845, .835, t)) if band else 0 * t; a = a * (1 - b)[:, None] + np.array([[.95, .52, .12]]) * b[:, None]; return dict(rgb=a, glow=e * (1 - b) * .72 * ss(1., .97, t), gloss=.15 + .7 * b, h=.004 * (n - .5))
        q.reg = 'cloth'; return q
    def cloud(P):
        a = np.arctan2(P[:, 1], P[:, 0]); o = ss(.010, .005, np.abs(P[:, 2] - .432)); r = np.hypot(P[:, 0], P[:, 1])
        for k in range(7): c = k / 7 * TAU + .3; z = .50 + .018 * (k % 2) * 2; da = (a - c + math.pi) % TAU - math.pi; x = da * r; y = P[:, 2] - z; d = np.hypot(x, y); an = np.arctan2(y, x); o = np.maximum(o, ss(.34, .20, np.abs(((d / .034 * 1.5 - an / TAU) % 1) - .5) * 2) * ss(.044, .034, d)); o = np.maximum(o, ss(.006, .003, np.abs(y + .034)) * ss(.085, .06, np.abs(x)))
        return o * .9
    W_ = (.76, .83, .89); B_ = (.055, .13, .36); C_y = (.08, .42, .50); eye = lambda P: M.line(P, [(.016, 1.064), (.042, 1.053), (.072, 1.070)], .0055, .003, True) * (P[:, 1] < -.05)
    mk = lambda P: np.maximum(np.maximum(M.line(P, [(-.013, 1.012), (0, 1.008), (.013, 1.012)], .006, .003), M.line(P, [(0, 1.100), (0, 1.125)], .009, .003, smooth=False)), .55 * M.disc(np.stack([np.abs(P[:, 0]), 0 * P[:, 1], P[:, 2]], 1), (.066, 0, 1.030), .010, .012)) * (P[:, 1] < -.05)
    s.mats = dict(r1=robe((.55, .70, .82), (.03, .20, .34), .05, .40, .55, 3), r2=robe(B_, (.03, .08, .22), .10, .60, .15, 4, seig), r3=robe(W_, (.26, .46, .66), .40, .66, .1, 5, cloud), s1=slm(W_, (.06, .30, .60), 6), s2=slm(B_, (.03, .20, .42), 7), s3=slm((.70, .78, .86), (.36, .50, .62), 8, False), skin=M.mask((.84, .87, .88), marks=mk, markc=(.62, .07, .10), eyes=eye, seed=2, gloss=.35), hair=M.fur((.085, .11, .19), (.012, .014, .030), seed=7, st=(1, 1, .12), gloss=.62), gold=M.gold(), sash=M.cloth((.05, .16, .50)), pearl=M.glowm((.8, .95, 1), .85), rope=M.fire(0, 0, .8, .8, seed=3, con=.5), bead=M.fire(0, 0, .3, 1., seed=4))
    s.rev([(.010, .0), (.07, .10), (.15, .20), (.205, .32), (.20, .44), (.165, .58), (.120, .72), (.115, .78)], warpf=WP, r=.010, k=.02, mat='r1', bone=bb, flut=fl, disp=folds(9, .042, .08, .55, 1.)); s.rev([(.150, .215), (.255, .240), (.262, .30), (.225, .45), (.170, .60), (.125, .74), (.10, .76), (.06, .45), (.12, .25)], warpf=WP, r=.010, k=.010, mat='r2', bone=bb, flut=fl, disp=folds(11, .036, .20, .62, .4)); s.rev([(.17, .405), (.262, .425), (.258, .47), (.205, .60), (.140, .74), (.10, .77), (.08, .55)], warpf=WP, r=.010, k=.010, mat='r3', bone=bb, flut=lambda P, t: .15, disp=folds(9, .036, .38, .70, 2.))
    s.curve([(.02, .19, .12), (.10, .30, .06), (.04, .42, .10)], [.05, .032, .004], k=.05, mat='r1', bone='skirt', flut=.7); s.curve([(-.05, .17, .14), (-.13, .30, .12), (-.20, .33, .22)], [.042, .028, .004], k=.05, mat='r1', bone='skirt', flut=.8)
    s.curve([(0, 0, .70), (0, -.012, .82), (0, .0, .92), (0, 0, .98)], [.115, .118, .060, .040], .78, up=(0, 1, 0), k=.02, mat='r3', bone='body'); s.curve([(.10, -.055, .92), (.045, -.108, .84), (-.03, -.120, .76)], [.022, .026, .022], .5, up=(0, -1, 0), k=.008, mat='r2', bone='body'); s.curve([(-.10, -.055, .92), (-.045, -.112, .84), (.03, -.124, .76)], [.022, .026, .022], .5, up=(0, -1, 0), k=.008, mat='r1', bone='body'); s.rev([(.125, 0), (.140, .02), (.137, .085), (.120, .10)], (0, 0, .695), r=.005, k=.006, mat='sash', bone='body'); s.curve([(.143 * C_(a), .143 * S_(a), .745) for a in np.linspace(0, TAU, 13)], .010, k=.003, mat='gold', bone='body', smooth=False)
    for sx in (-1, 1): s.ell((sx * .085, .155, .76), (.095, .032, .058), R=rot(0, sx * 25, 0), k=.02, mat='sash', bone='body'); s.curve([(sx * .03, .155, .73), (sx * .09, .22, .55), (sx * .06, .30, .33)], [.030, .038, .018], .35, up=(1, 0, 0), k=.01, mat='sash', bone='skirt', flut=.5)
    # 臉與髮
    H = dict(mat='hair', bone='head'); s.ell((0, -.012, 1.068), (.104, .106, .120), k=.02, mat='skin', bone='head'); s.ell((0, .030, 1.095), (.128, .118, .125), k=.02, **H); s.ell((0, -.155, 1.045), (.090, .085, .075), op='s', k=.015, mat='hair'); s.ell((0, -.010, 1.066), (.103, .106, .118), k=.003, mat='skin', bone='head', kc=.003)
    for sx in (-1, 1): s.curve([(sx * .015, -.105, 1.175), (sx * .070, -.105, 1.130), (sx * .100, -.070, 1.05), (sx * .112, -.065, .93), (sx * .105, -.085, .78)], [.026, .032, .028, .024, .004], .6, up=(sx * .4, -1, 0), k=.012, mat='hair', bone='head', flut=lambda P, t: .5 * t)
    s.ell((0, .055, 1.215), (.070, .060, .058), k=.02, **H); s.ell((.0, .12, 1.18), (.095, .045, .055), k=.02, **H)
    for x, y, z, w in ((-.13, .30, .40, .045), (-.05, .36, .28, .055), (.04, .37, .34, .055), (.13, .31, .24, .045), (0, .33, .50, .05)): s.curve([(x * .5, .11, 1.12), (x * .9, .20, .85), (x * 1.1, .27, .58), (x * 1.2, y, z)], [w * 1.1, w * 1.05, w * .85, .004], .5, up=(0, 1, 0), k=.022, mat='hair', bone='head', flut=lambda P, t: .8 * t ** 1.4)
    # 金冠：扇形七枝，左右簪長短不一，垂珠
    s.curve([(.112 * S_(a), .02 - .115 * C_(a), 1.165 + .012 * C_(a * 3)) for a in np.linspace(-1.7, 1.7, 11)], .014, k=.004, mat='gold', bone='head'); s.ell((0, -.112, 1.185), (.024, .016, .030), k=.005, mat='pearl', bone='head')
    for j in range(7):
        a = (j - 3) * .36; L = .27 - .032 * abs(j - 3) + .02 * S_(j * 3); p0 = np.array([S_(a) * .075, -.01, 1.19 + C_(a) * .02]); d = np.array([S_(a), .10, C_(a)]); s.curve([p0, p0 + d * L * .5 + [0, -.015, 0], p0 + d * L], [.009, .019, .006], .5, up=(0, 1, 0), k=.006, mat='gold', bone='head'); s.ell(p0 + d * (L + .008), (.019, .019, .021), k=.004, mat='pearl' if j % 2 else 'gold', bone='head')
    for sx, L, y in ((-1, .30, -.01), (1, .23, .02)):
        s.curve([(sx * .08, y, 1.20), (sx * .17, y, 1.235), (sx * .27, y, 1.215)], [.009, .010, .006], k=.004, mat='gold', bone='head')
        for q in range(3): x = sx * (.175 + q * .040); s.curve([(x, y, 1.225), (x * 1.01, y - .01, 1.225 - L * (.5 + .22 * q) * .5), (x * 1.02, y - .01, 1.225 - L * (.5 + .22 * q))], [.005, .008, .011], k=.003, mat='bead', bone='head', flut=lambda P, t: t)
    # 三重長袖
    for sx, b in ((-1, 'armL'), (1, 'armR')):
        for q, (r, L, dz, mt) in enumerate(((.052, .53, 0, 's1'), (.074, .45, -.015, 's2'), (.092, .36, -.03, 's3'))): s.curve([(sx * .09, -.015, .885), (sx * (.10 + L * .42), -.055, .850 + dz * .5), (sx * (.10 + L * .82), -.105, .800 + dz), (sx * (.10 + L), -.13, .755 + dz)], [.040 + .008 * q, r * .85, r * 1.15, r * 1.25], .55, up=(0, 1, .25), k=.006, mat=mt, bone=b, flut=lambda P, t: .4 * t ** 2); s.curve([(sx * (.10 + L * .66), -.08, .80 + dz), (sx * (.10 + L * .90), -.09, .62 + dz - .06 * q), (sx * (.10 + L * .84), -.03, .40 - .03 * q)], [r * .95, r * .95, .014], .34, up=(0, 1, 0), k=.03, mat=mt, bone=b, flut=lambda P, t: t ** 1.2)
    # 背後的光輪：立起來的雙環，六個鈴朝外
    rc = np.array([0, .24, 1.02]); n = 6
    for k in range(n):
        a = k / n * TAU + .26; d = np.array([C_(a), 0, S_(a)]); R = rot(0, math.degrees(math.atan2(-d[0], -d[2])), 0); s.curve([rc + d * .47, rc + d * .60], .016, k=.004, mat='gold', bone='ring', smooth=False); bell(s, tuple(rc + d * .665), .098, 'ring', R=R)
        q = a + TAU / 12; d = np.array([C_(q), 0, S_(q)]); s.ell(tuple(rc + d * .545), (.030, .022, .030), k=.004, mat='pearl', bone='ring')
    s.curve([rc + np.array([C_(a) * .50, 0, S_(a) * .50]) for a in np.linspace(0, TAU, 37)], .021, k=.004, mat='gold', bone='ring', smooth=False); s.curve([rc + np.array([C_(a) * .565, .0, S_(a) * .565]) for a in np.linspace(0, TAU, 37)], .010, k=.003, mat='rope', bone='ring', smooth=False)
    s.dens = lambda V: V + np.stack([V[:, 0], V[:, 1], V[:, 2] - 1.08], 1) * (.55 * ss(.93, 1.0, V[:, 2]) * ss(.2, .13, np.hypot(V[:, 0], V[:, 1])))[:, None]
    return s
