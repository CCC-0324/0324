# 六種枯木傀儡的雕塑版外型：怨墨附身，球形關節，胸腔與裂縫透血朱。骨架與動作沿用 enemies.py。
import math, numpy as np
from sculpt import *
import mats as M
from lib import P as C, mix, hexc, leaf
from spirits import flick, look, S_, C_, folds
FC = {}
def model(name, **opt):
    def d(f): f.opt = dict(dict(tris=448, size=256), **opt); FC[name] = f; return f
    return d
RED = C['blood']; VIO = C['poison']; BONE = (.46, .44, .41); LAC = (.20, .026, .036); IRON = (.10, .11, .15)
def bk(c=(.060, .040, .046), hot=.95, seed=0, **k): return M.bark(c, hot, seed, **k)
def fmask(eyes, c=BONE, marks=None, seed=0): return M.mask(c, marks=marks, markc=(.42, .02, .04), eyes=eyes, seed=seed, gloss=.45, markg=.25)
def rag(c, hem=None, seed=0, z0=.05, z1=.35, pat=None, patc=(.55, .05, .08)):
    """破布：下緣燒成餘燼"""
    c = np.array(c)
    def q(P, N, ao, cav, t): n = noise(P, 5, 3, seed); f = noise(P, 11, 3, seed + 4, (1, 1, .22)); k = ss(z1, z0, P[:, 2]); a = c[None] * (.6 + .75 * n + .35 * (f - .5))[:, None] * (.5 + .5 * ao)[:, None]; a = a * (1 - .5 * ss(-.05, -.6, cav))[:, None] + (c * .8 + .01)[None] * ss(.12, .7, cav)[:, None]; g = k * ss(.46, .62, f) * .9; p = np.zeros(len(P)) if pat is None else pat(P); a = a * (1 - p)[:, None] + np.array([patc]) * p[:, None]; return dict(rgb=a, glow=cl(np.maximum(g, p * .22)), gloss=.12, h=.006 * (f - .5))
    q.reg = 'cloth'; return q
def scroll(seed=0):
    def q(P, N, ao, cav, t): n = noise(P, 9, 3, seed); a = np.array([[.29, .23, .21]]) * (.6 + .7 * n)[:, None] * (.5 + .5 * ao)[:, None]; b = ss(.10, .06, np.abs(t - .5)); a = a * (1 - b)[:, None] + np.array([[.36, .035, .06]]) * b[:, None]; e = ss(.04, .0, np.minimum(t, 1 - t)); a = a * (1 - .5 * e)[:, None]; return dict(rgb=a, glow=.0, gloss=.2, h=.004 * n)
    q.reg = 'talisman2'; return q
E_ = dict(k=.006)
def eye(s, c, r, R=None, bone='head', sym=False): s.ell(c, np.array(r) * 1.5, R=R, op='s', k=.012, mat='dark', sym=sym); s.ell((c[0], c[1] + r[1] * .55, c[2]), r, R=R, k=.003, mat='eye', bone=bone, sym=sym, kc=.003)
def legs2(s, w, h, x, sp, mat='bark', foot=1.):
    for sx, b in ((-1, 'legL'), (1, 'legR')):
        y = .03 * sx; s.curve([(sx * x, 0, h), (sx * (x + sp), -.05 + y, h * .52)], [w * 1.25, w * .95], k=.02, mat=mat, bone=b, smooth=False); s.ell((sx * (x + sp), -.055 + y, h * .50), (w * 1.25,) * 3, k=.008, mat='joint', bone=b); s.curve([(sx * (x + sp), -.05 + y, h * .5), (sx * (x + sp * .7), .02 + y, .07)], [w * .85, w * .95], k=.01, mat=mat, bone=b, smooth=False); s.curve([(sx * (x + sp * .7), .03 + y, .055), (sx * (x + sp * 1.0), -.06 * foot + y, .04), (sx * (x + sp * 1.25), -.15 * foot + y, .015)], [w * 1.1, w * 1.05, w * .25], .7, k=.02, mat=mat, bone=b)
def claws(s, h, d, L, w, bone, n=3, mat='bark', sp=.55):
    d = np.array(d, float); d /= np.linalg.norm(d); sd = np.cross(d, [0, 0, 1.]); sd /= np.linalg.norm(sd) + 1e-6
    for q in range(n): a = (q - (n - 1) / 2) * sp; e = d * C_(a) + sd * S_(a); s.curve([h, np.array(h) + e * L * .55 + [0, 0, .02], np.array(h) + e * L + [0, 0, -L * .25]], [w, w * .8, w * .08], k=.012, mat=mat, bone=bone)

@model('grunt')
def grunt():
    s = Sculpt(51, .0095); s.mats = dict(bark=bk(seed=2), joint=M.flat((.115, .068, .060), .35, var=.5), core=M.glowm((.8, .1, .05), 1., reg='flame'), dark=M.flat((.012, .008, .012), .3), eye=M.glowm((1, .6, .5), 1.), face=bk((.15, .115, .105), .9, 7, st=(4, 4, 1.6)))
    b = dict(mat='bark'); s.curve([(0, .02, .56), (.03, .05, .70), (-.02, .03, .88), (0, -.02, 1.08)], [.090, .078, .150, .085], k=.03, bone='torso', **b); s.ell((0, .02, .60), (.115, .095, .080), k=.04, bone='hip', **b)
    s.ell((-.005, -.10, .905), (.088, .090, .105), op='s', k=.02, mat='core')
    for z, x in ((.955, .0), (.885, .012), (.82, -.008)): s.curve([(-.135 + x, -.02, z + .015), (x, -.140, z - .012), (.135 + x, -.02, z + .01)], [.020, .024, .018], k=.010, bone='torso', **b)
    # 頭：劈開的木節，歪嘴，大小眼
    f = dict(mat='face', bone='head'); s.ell((.01, -.03, 1.25), (.165, .165, .175), R=rot(8, 10, 0), k=.03, **f); s.ell((.0, -.10, 1.155), (.115, .115, .075), k=.04, **f); s.curve([(-.10, -.190, 1.330), (.0, -.215, 1.300), (.13, -.170, 1.345)], [.030, .038, .028], k=.02, **f)
    s.box((.02, -.20, 1.150), (.17, .13, .030), R=rot(0, -10, 0), op='s', r=.006, k=.012, mat='core'); eye(s, (-.062, -.170, 1.250), (.042, .036, .038)); eye(s, (.082, -.165, 1.240), (.024, .026, .026))
    for p, w in (([(.07, .0, 1.36), (.17, .03, 1.48), (.20, .06, 1.66)], .050), ([(-.08, .0, 1.37), (-.15, .06, 1.48), (-.12, .13, 1.60)], .042), ([(.165, .03, 1.47), (.27, .02, 1.50), (.33, -.02, 1.60)], .028)): s.curve(p, [w, w * .7, w * .08], k=.02, mat='bark', bone='head')
    for sx, bn, L in ((-1, 'armL', .92), (1, 'armR', 1.12)):
        e = (sx * .285, .0, .84); h = (sx * .27, -.12, .84 - .24 * L); s.ell((sx * .165, 0, 1.03), (.060, .058, .058), k=.012, mat='joint', bone=bn); s.curve([(sx * .165, 0, 1.03), e], [.046, .040], k=.01, bone=bn, smooth=False, **b); s.ell(e, (.050,) * 3, k=.006, mat='joint', bone=bn); s.curve([e, h], [.036, .050], k=.01, bone=bn, smooth=False, **b); s.ell(h, (.052, .052, .060), k=.02, bone=bn, **b); claws(s, h, (sx * .1, -.55, -.75), .20, .026, bn)
    legs2(s, .045, .58, .09, .05); return s

@model('shield')
def shield():
    s = Sculpt(52, .0105); R = rot(-6, 0, 0)
    def door(P, N, ao, cav, t):   # 朱漆門板：剝落、木紋、泥、刀痕
        n = noise(P, 5, 3, 3); w = noise(P, 7, 3, 5, (4, 1, .35)); ch = ss(.52, .60, noise(P, 6, 3, 9)); a = np.array([LAC]) * (.65 + .7 * n)[:, None]; b = np.array([[.115, .070, .052]]) * (.5 + w)[:, None]; a = a * (1 - ch)[:, None] + b * ch[:, None]; a = a * (.45 + .55 * ao)[:, None] * (1 - .55 * ss(-.05, -.6, cav))[:, None] + np.array([[.10, .035, .03]]) * ss(.12, .7, cav)[:, None]; k = crack(P, 3.4, .010, 4, .2) * ss(.46, .62, noise(P, 2.4, 2, 8)); return dict(rgb=a * (1 - .7 * k)[:, None], glow=k * .95, gloss=.42 * (1 - ch) + .1, h=.006 * (w - .5) - .008 * ch - .012 * k)
    door.reg = 'wood'; s.mats = dict(bark=bk(seed=3), joint=M.flat((.115, .068, .060), .35, var=.5), door=door, iron=M.flat((.13, .14, .18), .80, var=.5, bump=.004, reg='metal'), dark=M.flat((.012, .008, .012), .3), eye=M.glowm((1, .6, .5), 1.), paper=M.flat((.55, .50, .40), .1, glow=.12, reg='talisman2'), seal=M.flat((.45, .02, .05), .2, glow=.5))
    b = dict(mat='bark'); s.ell((0, .04, .56), (.19, .15, .13), k=.05, bone='hip', **b); s.curve([(0, .06, .56), (.02, .10, .74), (0, .04, .94)], [.17, .22, .20], k=.05, bone='torso', **b); s.ell((0, -.02, 1.10), (.19, .17, .14), k=.03, bone='head', **b); s.ell((0, -.13, 1.055), (.13, .09, .06), k=.03, bone='head', **b); eye(s, (.075, -.165, 1.125), (.036, .030, .024), sym=True)
    for sx in (-1, 1): s.curve([(sx * .12, .02, 1.18), (sx * .23, .04, 1.27), (sx * .25, .02, 1.42)], [.060, .046, .006], k=.02, bone='head', **b); s.ell((sx * .245, .04, .95), (.125, .12, .10), k=.03, bone=('armL', 'armR')[sx > 0], **b)
    D = dict(bone='armL')
    for k, (x, h, dz, z) in enumerate(((-.275, 1.10, .015, .60), (0, 1.22, 0, .64), (.275, .94, .010, .545))): s.box((x, -.44 + dz, z), (.262, .080, h), R=R @ rot(0, (k - 1) * 1.6, 0), r=.014, k=.006, mat='door', **D)
    s.box((.36, -.44, 1.10), (.22, .3, .22), R=rot(0, 38, 0), op='s', r=.01, k=.01, mat='door')
    from allies import eul
    for z, a in ((.30, -2), (.90, 2)): s.x.slab((.90, .050, .095), (0, -.50 + (z - .6) * -.10, z), eul((-6, a, 0)), bevel=.3, lo=True, jitter=.006, col=(.16, .17, .22), region='metal', bone='armL')
    for x in (-.29, 0, .29):
        for z in (.30, .90): s.ell((x, -.518 + (z - .6) * -.10, z), (.042, .042, .042), k=.006, mat='iron', **D)
    s.box((.01, -.500, .62), (.17, .016, .34), R=R @ rot(0, 6, 0), r=.004, k=.004, mat='paper', **D); s.ell((.0, -.508, .64), (.050, .012, .075), k=.002, mat='seal', **D)
    s.curve([(-.20, .02, .92), (-.37, -.12, .80), (-.24, -.36, .66)], [.085, .070, .062], k=.02, bone='armL', **b); s.curve([(.24, .02, .93), (.44, .04, .72)], [.090, .070], k=.02, bone='armR', smooth=False, **b); s.ell((.44, .03, .71), (.080,) * 3, k=.008, mat='joint', bone='armR'); s.curve([(.44, .03, .70), (.43, -.14, .50)], [.070, .105], k=.02, bone='armR', smooth=False, **b); claws(s, (.43, -.18, .46), (0, -.7, -.6), .15, .042, 'armR')
    legs2(s, .075, .50, .13, .05); return s

@model('caster')
def caster():
    s = Sculpt(53, .0105); pat = lambda P: np.maximum(ss(.010, .004, np.abs(P[:, 2] - .30 - .03 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 6))), ss(.010, .004, np.abs(P[:, 2] - .36 - .03 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 6)))) * .8
    ey = lambda P: np.maximum(M.line(P, [(.018, 1.600), (.055, 1.622)], .015, .005, True), M.disc(np.stack([P[:, 0], 0 * P[:, 1], P[:, 2]], 1), (0, 0, 1.715), .026, .008)) * (P[:, 1] < -.04); mk = lambda P: np.maximum(M.line(P, [(.03, 1.56), (.045, 1.49), (.02, 1.43)], .008, .005, True), M.line(P, [(0, 1.665), (0, 1.54)], .007, .004, smooth=False)) * (P[:, 1] < -.04)
    s.mats = dict(robe=rag((.080, .036, .135), seed=3, z0=.03, z1=.30, pat=pat), bark=bk(seed=4), mask=fmask(ey, marks=mk, seed=3), scr=scroll(4), rod=M.flat((.40, .04, .06), .6, glow=.25), hood=rag((.085, .045, .140), seed=6, z0=-1, z1=-.9), dark=M.flat((.012, .008, .016), .2))
    bb = lambda P: {'hip': 1 - ss(.6, .95, P[:, 2]), 'torso': ss(.6, .95, P[:, 2])}
    def hem(P, t): a = np.arctan2(P[:, 1], P[:, 0]); return folds(8, .040, .06, .95, .6)(P, t) - .10 * ss(.16, .04, P[:, 2]) * (np.sin(a * 5 + 1) * .5 + .5) ** 2
    s.rev([(.20, .02), (.275, .04), (.225, .28), (.155, .60), (.130, .92), (.165, 1.22), (.105, 1.40)], r=.012, k=.03, mat='robe', bone=bb, flut=lambda P, t: .5 * ss(.8, 0, P[:, 2]), disp=hem)
    s.curve([(0, .02, 1.36), (0, .03, 1.48), (0, .04, 1.62), (0, .10, 1.76), (.02, .22, 1.82)], [.125, .130, .135, .085, .010], k=.02, mat='hood', bone='head'); s.ell((0, -.10, 1.58), (.105, .09, .155), op='s', k=.02, mat='dark'); s.ell((0, -.055, 1.585), (.088, .060, .175), k=.006, mat='mask', bone='head'); s.curve([(0, -.10, 1.57), (0, -.150, 1.545), (0, -.120, 1.46)], [.020, .022, .012], k=.02, mat='mask', bone='head')
    for k, (x, z, a, L) in enumerate(((-.155, 1.24, 26, .66), (.02, 1.34, -7, .84), (.175, 1.20, -32, .58))):
        d = rot(0, a, 0) @ np.array([0, 0, 1.]); c = np.array([x, .205 + .02 * k, z]); s.curve([c - d * L / 2, c + d * L / 2], .066, k=.008, mat='scr', bone='torso', smooth=False); s.curve([c - d * (L / 2 + .07), c + d * (L / 2 + .07)], .026, k=.004, mat='rod', bone='torso', smooth=False)
    for sx, b in ((-1, 'armL'), (1, 'armR')): s.curve([(sx * .11, 0, 1.32), (sx * .24, -.06, 1.17), (sx * .27, -.20, 1.06)], [.070, .085, .110], .62, up=(0, 1, .5), k=.02, mat='robe', bone=b); s.curve([(sx * .24, -.10, 1.10), (sx * .30, -.16, .92), (sx * .27, -.12, .76)], [.075, .070, .006], .4, up=(0, 1, 0), k=.04, mat='robe', bone=b, flut=lambda P, t: t); claws(s, (sx * .27, -.25, 1.04), (sx * .1, -.9, .15), .15, .022, b, sp=.5)
    m = s.x; m.sheet(lambda u, v: np.array((.12 + (u - .5) * .16 + .03 * S_(v * 4), .27 + .10 * v, 1.12 - .80 * v)), 1, 4, region='talisman', col=(.42, .34, .32), glow=.5, flut=lambda p, uv: uv[1], bone='torso')
    return s

@model('assassin')
def assassin():
    s = Sculpt(54, .009); T = [(0, .30, .38), (.02, .12, .53), (-.01, -.10, .64), (0, -.26, .60)]
    def steel(P, N, ao, cav, t): n = noise(P, 7, 3, 4); a = np.array([[.32, .36, .44]]) * (.6 + .7 * n)[:, None]; e = ss(.2, .8, cav); k = ss(.55, .62, noise(P, 9, 3, 6)); a = a * (1 - .7 * k)[:, None] + np.array([[.20, .02, .035]]) * k[:, None] * .7 + e[:, None] * .4; return dict(rgb=a, glow=e * .7 + .15 * k, gloss=.82, h=.003 * n)
    steel.reg = 'metal'; ey = lambda P: M.line(P, [(.020, .640), (.060, .672)], .017, .005, True) * (P[:, 1] < -.30); mk = lambda P: M.line(P, [(.0, .70), (.0, .60)], .010, .005, smooth=False) * (P[:, 1] < -.30)
    s.mats = dict(bark=bk(seed=5), joint=M.flat((.115, .068, .060), .35, var=.5), mask=fmask(ey, marks=mk, seed=4), steel=steel, rag=M.cloth((.26, .012, .03), seed=3, glow=0), wrap=M.flat((.24, .20, .19), .1, var=.5, f=30, bump=.006), dark=M.flat((.012, .008, .012), .3))
    b = dict(mat='bark'); s.curve(T, [.080, .125, .150, .080], k=.03, bone=lambda P: {'torso': 1 - ss(.10, .25, P[:, 1]), 'hip': ss(.10, .25, P[:, 1])}, **b)
    for k in range(5): y = .22 - k * .095; z = .52 + .042 * k - .006 * k * k; s.curve([(0, y, z), (.01 * (-1) ** k, y + .07, z + .12), (0, y + .16, z + .19 - .01 * k)], [.044, .030, .003], k=.015, bone='torso', **b)
    s.ell((0, -.33, .665), (.105, .125, .100), k=.03, mat='rag', bone='head'); s.ell((0, -.395, .650), (.088, .090, .105), R=rot(-25, 0, 0), k=.006, mat='mask', bone='head'); s.curve([(0, -.45, .62), (0, -.52, .585), (0, -.555, .545)], [.045, .028, .004], k=.02, mat='mask', bone='head')
    for sx, L in ((-1, 1.), (1, .82)): s.curve([(sx * .05, -.24, .70), (sx * .13, .0, .84), (sx * .09, .20 * L, .88), (sx * .16, .42 * L, .80)], [.036, .044, .040, .006], .4, up=(0, 0, 1), k=.012, mat='rag', bone='head', flut=lambda P, t: t)
    for sx, bn, q in ((-1, 'armL', 1.), (1, 'armR', 1.12)):
        s.ell((sx * .155, -.15, .62), (.062,) * 3, k=.012, mat='joint', bone=bn); s.curve([(sx * .155, -.15, .62), (sx * .37, -.08, .60)], [.045, .038], k=.01, bone=bn, smooth=False, **b); s.ell((sx * .37, -.08, .60), (.048,) * 3, k=.006, mat='joint', bone=bn); s.curve([(sx * .37, -.08, .60), (sx * .39, -.32, .40)], [.036, .044], k=.01, bone=bn, smooth=False, **b); s.curve([(sx * .39, -.26, .43), (sx * .39, -.46, .37)], .026, k=.005, mat='wrap', bone=bn, smooth=False)
        d = np.array([sx * .10, -.96, .20]); d /= np.linalg.norm(d); x = np.array([sx * .86, .10, .34]); x -= d * (x @ d); x /= np.linalg.norm(x); z = np.cross(x, d); o = np.array([sx * .39, -.42, .37]); vs = []; uv = []
        for v, a_, b_, m_ in ((0, -.055, .060, 0), (.30, .0, .125, .06), (.60, .035, .115, .075)):
            for u, h in ((a_, 0), ((a_ + b_) / 2, .017), (b_, 0), ((a_ + b_) / 2, -.017)): vs.append(o + x * u + d * v * q + z * h); uv.append(((u + .06) / .19, v / .9))
        vs.append(o + x * .0 + d * .92 * q); uv.append((.4, 1)); fs = [(r * 4 + i, r * 4 + (i + 1) % 4, r * 4 + 4 + (i + 1) % 4, r * 4 + 4 + i) for r in range(2) for i in range(4)] + [(8 + i, 8 + (i + 1) % 4, 12) for i in range(4)]
        s.x.add(vs, fs, uv, col=lambda p, u: np.array([.34, .38, .46]), glow=lambda p, u: .75 * ss(.75, 1., u[0]), region='metal', bone=bn, sharp=25); s.ell((sx * .39, -.445, .375), (.060, .022, .034), k=.004, mat='joint', bone=bn)
    for sx, bn in ((-1, 'legL'), (1, 'legR')): s.curve([(sx * .10, .18, .42), (sx * .29, -.02, .37)], [.080, .056], k=.02, bone=bn, smooth=False, **b); s.ell((sx * .29, -.02, .37), (.058,) * 3, k=.006, mat='joint', bone=bn); s.curve([(sx * .29, -.02, .37), (sx * .25, .20, .14)], [.050, .036], k=.01, bone=bn, smooth=False, **b); s.curve([(sx * .25, .20, .14), (sx * .27, .12, .05), (sx * .29, -.02, .02)], [.036, .040, .010], k=.015, bone=bn, **b)
    return s

@model('bomber')
def bomber():
    s = Sculpt(55, .010); c0 = np.array([0, -.02, .62], F32)
    def belly(P, N, ao, cav, t):   # 鼓脹的樹瘤：薄處透紅、大裂縫
        n = noise(P, 4, 3, 3); q = warp(P, .16, 3, 2); v = vor(q, 3.6, 4); e = v[:, 1] - v[:, 0]; k = ss(.17, .03, e); f = ss(.50, .40, P[:, 2] * 0 + np.abs(P[:, 2] - .58)) * ss(.10, -.28, P[:, 1]); a = np.array([[.085, .034, .038]]) * (.6 + .8 * n)[:, None] * (.5 + .5 * ao)[:, None] + np.array([[.26, .02, .015]]) * (f * ss(.2, .6, e))[:, None] * .55; a = a * (1 - .75 * k)[:, None] + np.array([[.16, .12, .11]]) * (ss(.1, .7, cav) * .6)[:, None]; return dict(rgb=a, glow=cl(k * (.55 + .6 * f) + .10 * f), gloss=.34, h=-.030 * k + .010 * (n - .5) + .012 * ss(.15, .5, e))
    belly.reg = 'crack'; s.mats = dict(belly=belly, bark=bk(seed=6), joint=M.flat((.115, .068, .060), .35, var=.5), rope=M.flat((.24, .19, .15), .1, var=.5, f=34, bump=.010, reg='rope'), dark=M.flat((.012, .008, .012), .3), eye=M.glowm((1, .6, .5), 1.), fuse=M.fire(0, 0, 1., .9, seed=2, con=.3), tal=M.flat((.55, .50, .40), .1, glow=.12, reg='talisman2'))
    lump = lambda P, t: .055 * (noise(P, 3.2, 2, 5) - .5); s.ell(c0, (.425, .415, .390), k=.03, mat='belly', bone='torso', disp=lump); s.ell((.20, -.16, .80), (.17, .16, .15), k=.08, mat='belly', bone='torso'); s.ell((-.24, .10, .44), (.17, .18, .16), k=.08, mat='belly', bone='torso')
    s.curve([(.422 * C_(a), -.02 + .412 * S_(a), .60 + .05 * S_(a * 2) + .03) for a in np.linspace(0, TAU, 17)], .034, k=.008, mat='rope', bone='torso', smooth=False); s.curve([(.13 + .06 * S_(a * 3), -.02 + .415 * S_(a), .62 + .395 * C_(a)) for a in np.linspace(0, TAU, 17)], .030, k=.008, mat='rope', bone='torso', smooth=False); s.ell((.12, -.44, .64), (.060, .045, .055), k=.01, mat='rope', bone='torso')
    b = dict(mat='bark'); s.ell((.03, -.10, 1.04), (.150, .145, .115), k=.04, bone='head', **b); s.ell((.02, -.19, .985), (.105, .070, .045), k=.03, bone='head', **b); eye(s, (-.035, -.225, 1.065), (.036, .030, .030)); eye(s, (.090, -.215, 1.050), (.026, .024, .022)); s.curve([(-.06, -.03, 1.12), (-.15, .02, 1.20), (-.17, .0, 1.31)], [.046, .030, .004], k=.015, bone='head', **b)
    s.curve([(.03, -.04, 1.11), (.09, .02, 1.23), (.03, .05, 1.33), (.11, .06, 1.42)], [.034, .026, .024, .026], k=.008, mat='rope', bone='head'); flick(s, (.11, .06, 1.41), (.1, .15, 1), .20, .058, 'fuse', 'head', k=.015, fl=.8)
    for sx, bn in ((-1, 'armL'), (1, 'armR')): s.curve([(sx * .36, 0, .80), (sx * .55, -.05, .70)], [.066, .050], k=.02, bone=bn, smooth=False, **b); s.ell((sx * .55, -.05, .70), (.058,) * 3, k=.006, mat='joint', bone=bn); s.curve([(sx * .55, -.05, .70), (sx * .53, -.20, .54)], [.046, .062], k=.01, bone=bn, smooth=False, **b); claws(s, (sx * .53, -.22, .52), (0, -.7, -.6), .13, .032, bn)
    for sx, bn in ((-1, 'legL'), (1, 'legR')): s.curve([(sx * .17, 0, .34), (sx * .24, -.03, .18), (sx * .23, -.03, .06)], [.105, .080, .080], k=.03, bone=bn, **b); s.ell((sx * .235, -.09, .042), (.090, .125, .046), k=.03, bone=bn, **b)
    return s

@model('exorcist')
def exorcist():
    s = Sculpt(56, .0105); bb = lambda P: {'hip': 1 - ss(.5, .85, P[:, 2]), 'torso': ss(.5, .85, P[:, 2])}
    pat = lambda P: np.maximum(ss(.05, .03, np.abs(P[:, 0])) * (P[:, 1] < 0) * ss(1.2, 1.1, P[:, 2]), ss(.014, .006, np.abs(P[:, 2] - .20))) * .85
    def hem(P, t): a = np.arctan2(P[:, 1], P[:, 0]); return folds(8, .040, .05, .9, .2)(P, t) - .10 * ss(.16, .04, P[:, 2]) * (np.sin(a * 5 + 2) * .5 + .5) ** 2
    s.mats = dict(robe=rag((.20, .17, .24), seed=5, z0=.02, z1=.24, pat=pat, patc=(.24, .06, .42)), cape=rag((.095, .030, .175), seed=6, z0=-1, z1=-.9), hat=rag((.055, .030, .080), seed=7, z0=-1, z1=-.9, pat=lambda P: ss(.012, .006, np.abs(P[:, 2] - 1.475)) * 1., patc=(.42, .30, .10)), bark=bk(seed=8), wood=M.wood((.14, .085, .075), seed=4), dark=M.glowm((.6, .2, 1.), .8, reg='plain'), gem=M.fire(0, 0, 1., .9, seed=2, con=.3))
    s.rev([(.22, .02), (.305, .04), (.250, .26), (.180, .60), (.160, .90), (.200, 1.10), (.110, 1.24)], r=.012, k=.03, mat='robe', bone=bb, flut=lambda P, t: .4 * ss(.8, 0, P[:, 2]), disp=hem); s.rev([(.20, .96), (.285, .965), (.225, 1.10), (.120, 1.26), (.10, 1.10)], (0, 0, 0), warpf=lambda P: np.stack([P[:, 0] * .86, P[:, 1], P[:, 2] + .5 * P[:, 0] ** 2], 1), r=.010, k=.008, mat='cape', bone='torso', disp=folds(10, .028, .95, 1.22, 1.))
    s.ell((0, 0, 1.36), (.125, .125, .145), k=.02, mat='dark', bone='head'); s.rev([(.11, 1.435), (.215, 1.455), (.205, 1.50), (.135, 1.525), (.105, 1.70), (.075, 1.90), (.020, 2.06)], warpf=lambda P: np.stack([P[:, 0], P[:, 1] - .30 * np.maximum(0, P[:, 2] - 1.55) ** 2, P[:, 2]], 1), r=.012, k=.008, mat='hat', bone='head')
    s.curve([(.42, -.16, .02), (.40, -.17, 1.1), (.42, -.155, 2.38)], [.028, .031, .024], k=.006, mat='wood', bone='armR'); s.curve([(.18, -.15, 2.17), (.42, -.18, 2.25), (.67, -.15, 2.17)], [.012, .024, .012], k=.006, mat='wood', bone='armR'); s.ell((.42, -.155, 2.43), (.050, .050, .065), k=.006, mat='gem', bone='armR')
    s.curve([(.16, 0, 1.16), (.30, -.04, 1.02), (.40, -.15, 1.10)], [.075, .080, .095], .7, k=.02, mat='robe', bone='armR'); s.ell((.405, -.165, 1.11), (.050, .050, .056), k=.01, mat='bark', bone='armR'); s.curve([(-.16, 0, 1.16), (-.31, -.06, 1.02), (-.28, -.22, .98)], [.075, .085, .105], .7, k=.02, mat='robe', bone='armL'); s.curve([(-.29, -.12, 1.0), (-.34, -.14, .84), (-.30, -.10, .70)], [.070, .06, .006], .4, up=(0, 1, 0), k=.03, mat='robe', bone='armL', flut=lambda P, t: t); claws(s, (-.28, -.27, .99), (-.1, -.9, .2), .15, .022, 'armL', sp=.5)
    m = s.x; m.sheet(lambda u, v: np.array((S_((u - .5) * 2.4) * .165, -C_((u - .5) * 2.4) * .165, 1.47 - .32 * v)), 3, 2, region='talisman', col=(.62, .56, .60), glow=.55, flut=lambda p, uv: uv[1] * .5, bone='head')
    m.sheet(lambda u, v: np.array((.43 + (u - .5) * (.42 - .06 * v) + .03 * S_(v * 5), -.13 + .05 * S_(v * 4 + u), 2.16 - 1.22 * v + (.12 * abs(u - .5) * 2 if v > .95 else 0))), 2, 6, region='talisman', col=(.46, .26, .62), glow=.8, flut=lambda p, uv: uv[1] * .9, bone='armR')
    return s
