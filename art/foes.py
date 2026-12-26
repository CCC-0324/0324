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
HORN = (.50, .46, .40)
def oni(seed=0, c=(.40, .030, .040)):
    """朱漆鬼面：大塊平塗、稜邊磨亮、凹處積黑"""
    def q(P, N, ao, cav, t): n = noise(P, 4, 2, seed); a = np.array([c]) * (.75 + .5 * n)[:, None] * (.35 + .65 * ao)[:, None]; a = a * (1 - .7 * ss(-.05, -.5, cav))[:, None] + np.array([[.30, .09, .07]]) * (ss(.15, .7, cav) * .8)[:, None]; return dict(rgb=a, glow=0., gloss=.55, h=.003 * n)
    q.reg = 'wood'; return q
def horn(seed=0):
    def q(P, N, ao, cav, t): n = noise(P, 12, 2, seed); k = ss(.05, .42, t); a = lerp(np.array([[.17, .016, .022]]), np.array([[.026, .015, .021]]), k[:, None]) * (.7 + .5 * n)[:, None]; a = lerp(a, np.array([HORN]) * .8, ss(.90, .97, t)[:, None]); return dict(rgb=a, glow=0., gloss=.22, h=.004 * np.sin(t * 40))
    q.reg = 'plain'; return q
E_ = dict(k=.006)
def eye(s, c, r, R=None, bone='head', sym=False): s.ell(c, np.array(r) * 1.5, R=R, op='s', k=.012, mat='dark', sym=sym); s.ell((c[0], c[1] + r[1] * .55, c[2]), r, R=R, k=.003, mat='eye', bone=bone, sym=sym, kc=.003)
def legs2(s, w, h, x, sp, mat='bark', foot=1.):
    for sx, b in ((-1, 'legL'), (1, 'legR')):
        y = .03 * sx; s.curve([(sx * x, 0, h), (sx * (x + sp), -.05 + y, h * .52)], [w * 1.25, w * .95], k=.02, mat=mat, bone=b, smooth=False); s.ell((sx * (x + sp), -.055 + y, h * .50), (w * 1.25,) * 3, k=.008, mat='joint', bone=b); s.curve([(sx * (x + sp), -.05 + y, h * .5), (sx * (x + sp * .7), .02 + y, .07)], [w * .85, w * .95], k=.01, mat=mat, bone=b, smooth=False); s.curve([(sx * (x + sp * .7), .03 + y, .055), (sx * (x + sp * 1.0), -.06 * foot + y, .04), (sx * (x + sp * 1.25), -.15 * foot + y, .015)], [w * 1.1, w * 1.05, w * .25], .7, k=.02, mat=mat, bone=b)
def claws(s, h, d, L, w, bone, n=3, mat='bark', sp=.55):
    d = np.array(d, float); d /= np.linalg.norm(d); sd = np.cross(d, [0, 0, 1.]); sd /= np.linalg.norm(sd) + 1e-6
    for q in range(n): a = (q - (n - 1) / 2) * sp; e = d * C_(a) + sd * S_(a); s.curve([h, np.array(h) + e * L * .55 + [0, 0, .02], np.array(h) + e * L + [0, 0, -L * .25]], [w, w * .8, w * .08], k=.012, mat=mat, bone=bone)

@model('grunt', size=192)
def grunt():
    s = Sculpt(51, .0095); s.mats = dict(bark=bk((.040, .028, .034), .40, 2), joint=M.flat((.115, .068, .060), .35, var=.5), core=M.glowm((.8, .1, .05), 1., reg='flame'), dark=M.flat((.012, .008, .012), .3), eye=M.glowm((1, .6, .5), 1.), oni=oni(7), horn=horn(3), fang=M.flat((.62, .58, .50), .4), hair=M.fur((.21, .020, .028), (.030, .007, .011), seed=5, st=(1, .3, 1), gloss=.18))
    b = dict(mat='bark'); s.curve([(0, .02, .54), (.03, .05, .70), (-.02, .03, .88), (0, -.02, 1.06)], [.105, .100, .180, .100], k=.03, bone='torso', **b); s.ell((0, .02, .58), (.130, .110, .090), k=.04, bone='hip', **b)
    s.ell((-.005, -.13, .905), (.080, .080, .085), op='s', k=.02, mat='core')
    # 頭：一張大鬼面占滿正面，額上兩支長短角
    s.ell((.0, .03, 1.285), (.200, .180, .190), k=.03, mat='hair', bone='head'); s.curve([(0, .10, 1.42), (0, .20, 1.50), (.02, .30, 1.42)], [.070, .060, .006], k=.04, mat='hair', bone='head'); s.ell((0, .125, 1.445), (.055, .050, .040), k=.008, mat='oni', bone='head'); f = dict(mat='oni', bone='head'); s.ell((0, -.085, 1.265), (.190, .120, .200), R=rot(-8, 0, 0), k=.012, **f); s.ell((0, -.150, 1.165), (.130, .090, .085), k=.03, **f); s.ell((0, -.225, 1.235), (.045, .045, .040), k=.025, **f)
    for sx in (-1, 1): s.curve([(sx * .020, -.205, 1.300), (sx * .10, -.205, 1.345), (sx * .185, -.120, 1.400)], [.030, .038, .016], k=.015, **f); s.ell((sx * .115, -.165, 1.185), (.050, .040, .038), k=.025, **f)
    s.box((.0, -.225, 1.135), (.19, .13, .046), R=rot(0, -5, 0), op='s', r=.010, k=.010, mat='core'); eye(s, (-.080, -.185, 1.275), (.044, .034, .030), R=rot(0, -16, 0)); eye(s, (.080, -.185, 1.275), (.044, .034, .030), R=rot(0, 16, 0))
    for x, z, L in ((-.062, 1.115, .062), (.062, 1.115, .062)): s.curve([(x, -.225, z), (x, -.240, z + L)], [.020, .003], k=.004, mat='fang', bone='head', smooth=False)
    for p, w in (([(.095, -.06, 1.40), (.175, -.06, 1.52), (.190, -.02, 1.70)], .054), ([(-.095, -.06, 1.40), (-.165, -.05, 1.50), (-.200, .0, 1.62)], .050)): s.curve(p, [w, w * .72, w * .06], k=.012, mat='horn', bone='head')
    for sx, bn, L in ((-1, 'armL', .92), (1, 'armR', 1.12)):
        e = (sx * .295, .0, .84); h = (sx * .28, -.12, .84 - .24 * L); s.ell((sx * .175, 0, 1.02), (.075, .072, .070), k=.012, mat='joint', bone=bn); s.curve([(sx * .175, 0, 1.02), e], [.062, .052], k=.01, bone=bn, smooth=False, **b); s.ell(e, (.062,) * 3, k=.006, mat='joint', bone=bn); s.curve([e, h], [.050, .072], k=.01, bone=bn, smooth=False, **b); s.ell(h, (.074, .074, .078), k=.02, bone=bn, **b); claws(s, h, (sx * .1, -.55, -.75), .23, .036, bn, mat='horn')
    legs2(s, .064, .58, .10, .05); return s

def arms2(s, mat='bark', w=1., L=(.92, 1.08)):
    for sx, bn, l in ((-1, 'armL', L[0]), (1, 'armR', L[1])):
        e = (sx * .285, .0, .84); h = (sx * .28, -.12, .84 - .24 * l); s.ell((sx * .175, 0, 1.02), (.070 * w,) * 3, k=.012, mat='joint', bone=bn); s.curve([(sx * .175, 0, 1.02), e], [.058 * w, .048 * w], k=.01, bone=bn, smooth=False, mat=mat); s.ell(e, (.058 * w,) * 3, k=.006, mat='joint', bone=bn); s.curve([e, h], [.046 * w, .066 * w], k=.01, bone=bn, smooth=False, mat=mat); s.ell(h, (.070 * w,) * 3, k=.02, bone=bn, mat=mat); claws(s, h, (sx * .1, -.55, -.75), .21, .034 * w, bn, mat='horn')

# 破傘鬼：半開的破油紙傘，一隻大眼、一條長舌。從上面看是一圈傘骨，和小鬼的圓頭分得開
@model('umbra', size=192)
def umbra():
    s = Sculpt(57, .0098); NR = 9
    def paper(P, N, ao, cav, t):
        a = np.arctan2(P[:, 1], P[:, 0]) + .17; q = np.abs(((a / (2 * np.pi) * NR) % 1) - .5) * 2; k = np.floor(a / (2 * np.pi) * NR) % 2; n = noise(P, 7, 3, 3); st = noise(P, 3, 2, 8); rib = ss(.80, .93, q); band = np.maximum(ss(.022, .010, np.abs(P[:, 2] - 1.20)), ss(.018, .008, np.abs(P[:, 2] - 1.55)))
        c = lerp(np.array([[.46, .026, .036]]), np.array([[.070, .012, .020]]), k[:, None]) * (.62 + .62 * n)[:, None]; c = lerp(c, np.array([[.030, .014, .018]]), (ss(.55, .75, st) * .7)[:, None]); c = lerp(c, np.array([[.022, .014, .018]]), np.maximum(rib, band * .9)[:, None]); c = c * (.5 + .5 * ao)[:, None]
        return dict(rgb=c, glow=0., gloss=.28, h=.010 * rib + .003 * n)
    s.mats = dict(bark=bk((.040, .028, .034), .40, 4), joint=M.flat((.115, .068, .060), .35, var=.5), paper=paper, inner=M.flat((.045, .012, .016), .1, var=.4), dark=M.flat((.012, .008, .012), .3), eye=M.glowm((1, .78, .55), 1.), pup=M.flat((.010, .006, .008), .7), horn=horn(5), oni=oni(4, (.50, .034, .046)), rope=M.flat((.30, .24, .20), .2, var=.5))
    b = dict(mat='bark'); s.curve([(0, .02, .54), (.02, .04, .72), (-.01, .02, .92), (0, 0, 1.12)], [.095, .085, .105, .060], k=.03, bone='torso', **b); s.ell((0, .02, .58), (.115, .100, .085), k=.04, bone='hip', **b)
    for z, r in ((.70, .092), (.76, .096), (.82, .100)): s.rev([(r, z - .018), (r + .020, z), (r, z + .018)], (0, .03, 0), r=.004, k=.006, mat='rope', bone='torso')
    T = rot(-13, 0, 0); f = dict(bone='head')
    def torn(P, t): a = np.arctan2(P[:, 1], P[:, 0]) + .17; q = np.abs(((a / (2 * np.pi) * NR) % 1) - .5) * 2; return .040 * (q ** 2 - .4) * ss(1.7, 1.15, P[:, 2]) - .11 * ss(1.24, 1.08, P[:, 2]) * ss(.45, .85, np.sin(a * 4 + 2.2) * .5 + .5)
    s.rev([(r, z - 1.1) for r, z in ((.018, 1.76), (.075, 1.68), (.225, 1.46), (.345, 1.25), (.415, 1.10), (.385, 1.095), (.300, 1.23), (.185, 1.42), (.02, 1.62))], (0, .02, 1.1), R=T, r=.010, k=.010, mat='paper', disp=torn, **f)
    s.ell((0, .01, 1.20), (.150, .150, .170), k=.02, mat='inner', **f); s.curve([(0, .13, 1.70), (.01, .17, 1.82), (.0, .20, 1.92)], [.034, .028, .008], k=.012, mat='horn', **f); s.rev([(.045, 1.735), (.075, 1.755), (.045, 1.785)], (0, .135, -.07), r=.004, k=.006, mat='rope', **f)
    s.ell((0, -.262, 1.330), (.125, .075, .112), R=rot(-26, 0, 0), k=.012, mat='dark', **f); s.ell((0, -.300, 1.336), (.098, .055, .086), R=rot(-26, 0, 0), k=.004, mat='eye', **f); s.ell((.012, -.350, 1.330), (.034, .024, .055), R=rot(-26, 0, 0), k=.003, mat='pup', **f)
    s.curve([(0, -.20, 1.12), (0, -.39, 1.06), (.02, -.45, .90), (.08, -.42, .70), (.05, -.50, .58)], [.050, .078, .072, .055, .012], .42, up=(0, 1, .3), k=.02, mat='oni', **f)
    arms2(s, w=.92); legs2(s, .058, .58, .10, .05); return s

# 牛頭：一對大彎角、長吻、寬肩。從上面看是一道月牙
@model('oxhead', size=192)
def oxhead():
    s = Sculpt(58, .0100); hn = lambda P, N, ao, cav, t: dict(rgb=lerp(lerp(np.array([[.045, .018, .022]]), np.array([[.52, .42, .36]]), ss(.10, .46, t)[:, None]), np.array([[.030, .016, .020]]), ss(.80, .97, t)[:, None]) * (.65 + .6 * noise(P, 10, 2, 3))[:, None], glow=0., gloss=.45, h=.006 * np.sin(t * 60) * ss(.7, .2, t))
    s.mats = dict(bark=bk((.036, .026, .034), .40, 6), joint=M.flat((.100, .060, .055), .35, var=.5), core=M.glowm((.8, .1, .05), 1., reg='flame'), dark=M.flat((.012, .008, .012), .3), eye=M.glowm((1, .6, .5), 1.), oni=oni(9, (.36, .026, .036)), snout=oni(3, (.26, .040, .046)), bigh=hn, horn=horn(6), hair=M.fur((.060, .020, .028), (.016, .008, .012), seed=8, st=(1, .3, 1), gloss=.18), ring=M.flat((.42, .28, .12), .8, var=.4, bump=.004, reg='metal'))
    b = dict(mat='bark'); s.curve([(0, .03, .54), (.0, .08, .74), (0, .08, .94), (0, .0, 1.10)], [.125, .130, .215, .130], k=.04, bone='torso', **b); s.ell((0, .03, .58), (.145, .120, .095), k=.04, bone='hip', **b)
    s.ell((0, .10, 1.14), (.190, .150, .130), k=.04, mat='hair', bone='torso'); f = dict(mat='oni', bone='head')
    s.ell((0, -.06, 1.270), (.150, .165, .140), k=.02, **f); s.ell((0, -.235, 1.190), (.098, .125, .078), k=.045, mat='snout', bone='head'); s.ell((0, -.330, 1.180), (.088, .045, .060), k=.02, mat='snout', bone='head')
    for sx in (-1, 1):
        s.ell((sx * .042, -.375, 1.196), (.020, .020, .016), op='s', k=.006, mat='dark'); s.curve([(sx * .03, -.19, 1.335), (sx * .10, -.18, 1.355), (sx * .155, -.10, 1.345)], [.026, .034, .012], k=.012, **f); s.curve([(sx * .13, .0, 1.30), (sx * .24, .03, 1.27), (sx * .30, .0, 1.22)], [.040, .046, .008], .5, k=.012, mat='hair', bone='head')
        s.curve([(sx * .075, .0, 1.375), (sx * .24, .035, 1.435), (sx * .405, .02, 1.50), (sx * .455, -.06, 1.66), (sx * .355, -.14, 1.80)], [.066, .068, .058, .040, .006], k=.014, mat='bigh', bone='head')
    s.box((0, -.300, 1.118), (.13, .14, .030), R=rot(0, 0, 0), op='s', r=.008, k=.008, mat='core'); eye(s, (-.088, -.168, 1.290), (.036, .030, .026), R=rot(0, -24, 0)); eye(s, (.088, -.168, 1.290), (.036, .030, .026), R=rot(0, 24, 0))
    s.curve([(0, .06, 1.42), (0, .17, 1.38), (0, .24, 1.24), (.0, .22, 1.08)], [.060, .085, .075, .010], k=.03, mat='hair', bone='head'); s.curve([(-.035, -.375, 1.155), (0, -.400, 1.105), (.035, -.375, 1.155)], [.011, .013, .011], k=.004, mat='ring', bone='head')
    arms2(s, w=1.22, L=(1.0, 1.0)); legs2(s, .074, .58, .12, .06); return s

@model('shield')
def shield():
    s = Sculpt(52, .0105); R = rot(-6, 0, 0)
    def door(P, N, ao, cav, t):   # 朱漆大盾：中央一張骨白鬼面，邊緣舊銅
        n = noise(P, 3, 2, 3); x, z = np.abs(P[:, 0]), P[:, 2] - .62; Q = np.stack([x, z], 1); L = lambda pts, w, sft=.010: M.line(np.stack([x, x * 0, z], 1), pts, w, sft, True)
        a = np.array([[.20, .016, .026]]) * (.75 + .5 * n)[:, None]; face = np.maximum(L([(.045, .17), (.16, .25), (.30, .40)], .046), L([(.02, .04), (.06, -.01), (.03, -.05)], .026)); mz = -.21 + .55 * x ** 2; jaw = ss(.105, .085, np.abs(z - mz)) * ss(.33, .30, x); tz = np.abs(((x * 11) % 1) - .5) * 2; tooth = jaw * (ss(.0, .02, np.abs(z - mz) - .085 * (1 - tz * .85))); gum = jaw * (1 - tooth)
        k = np.maximum(face, tooth) * (P[:, 1] < -.3); a = a * (1 - k)[:, None] + np.array([[.62, .56, .46]]) * (.8 + .3 * n)[:, None] * k[:, None]; a = a * (1 - .9 * gum * (P[:, 1] < -.3))[:, None]; e = ss(.085, .055, np.hypot((x - .155) / 1.5, z - .125)) * (P[:, 1] < -.3)
        a = a * (.45 + .55 * ao)[:, None]; return dict(rgb=a, glow=cl(e * 1.0), gloss=.40, h=.010 * k)
    door.reg = 'wood'; s.mats = dict(bark=bk((.036, .026, .032), .35, 3), horn=horn(4), brz=M.flat((.40, .25, .10), .80, var=.5, bump=.005, reg='metal'), joint=M.flat((.115, .068, .060), .35, var=.5), door=door, iron=M.flat((.13, .14, .18), .80, var=.5, bump=.004, reg='metal'), dark=M.flat((.012, .008, .012), .3), eye=M.glowm((1, .6, .5), 1.), paper=M.flat((.55, .50, .40), .1, glow=.12, reg='talisman2'), seal=M.flat((.45, .02, .05), .2, glow=.5))
    b = dict(mat='bark'); s.ell((0, .04, .56), (.19, .15, .13), k=.05, bone='hip', **b); s.curve([(0, .06, .56), (.02, .10, .74), (0, .04, .94)], [.17, .22, .20], k=.05, bone='torso', **b); s.ell((0, -.02, 1.10), (.19, .17, .14), k=.03, bone='head', **b); s.ell((0, -.13, 1.055), (.13, .09, .06), k=.03, bone='head', **b); eye(s, (.075, -.165, 1.125), (.036, .030, .024), sym=True)
    for sx in (-1, 1): s.curve([(sx * .12, .02, 1.18), (sx * .27, .04, 1.27), (sx * .31, .02, 1.50)], [.075, .060, .006], k=.02, bone='head', mat='horn'); s.ell((sx * .245, .04, .95), (.125, .12, .10), k=.03, bone=('armL', 'armR')[sx > 0], **b)
    D = dict(bone='armL')
    s.box((0, -.44, .63), (.86, .075, 1.12), R=R, r=.05, k=.006, mat='door', **D); s.ell((0, -.44, 1.17), (.26, .040, .13), R=R, k=.03, mat='door', **D)
    fr = [(-.43, .10), (-.45, .62), (-.42, 1.15), (-.20, 1.25), (0, 1.33), (.20, 1.25), (.42, 1.15), (.45, .62), (.43, .10), (0, .045), (-.43, .10)]; s.curve([(x, -.445 - (z - .6) * -.105, z) for x, z in fr], .052, k=.008, mat='brz', smooth=False, **D)
    for x, z in ((-.43, .10), (.43, .10), (-.42, 1.15), (.42, 1.15), (0, 1.33)): s.ell((x, -.475 - (z - .6) * -.105, z), (.070, .055, .070), k=.006, mat='brz', **D)
    s.curve([(-.20, .02, .92), (-.37, -.12, .80), (-.24, -.36, .66)], [.085, .070, .062], k=.02, bone='armL', **b); s.curve([(.24, .02, .93), (.44, .04, .72)], [.090, .070], k=.02, bone='armR', smooth=False, **b); s.ell((.44, .03, .71), (.080,) * 3, k=.008, mat='joint', bone='armR'); s.curve([(.44, .03, .70), (.43, -.14, .50)], [.070, .105], k=.02, bone='armR', smooth=False, **b); claws(s, (.43, -.18, .46), (0, -.7, -.6), .15, .042, 'armR')
    legs2(s, .075, .50, .13, .05); return s

@model('caster')
def caster():
    s = Sculpt(53, .0105); pat = lambda P: np.maximum(ss(.010, .004, np.abs(P[:, 2] - .30 - .03 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 6))), ss(.010, .004, np.abs(P[:, 2] - .36 - .03 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 6)))) * .8
    ey = lambda P: np.maximum(M.line(P, [(.018, 1.600), (.055, 1.622)], .015, .005, True), M.disc(np.stack([P[:, 0], 0 * P[:, 1], P[:, 2]], 1), (0, 0, 1.715), .026, .008)) * (P[:, 1] < -.04); mk = lambda P: np.maximum(M.line(P, [(.03, 1.56), (.045, 1.49), (.02, 1.43)], .008, .005, True), M.line(P, [(0, 1.665), (0, 1.54)], .007, .004, smooth=False)) * (P[:, 1] < -.04)
    s.mats = dict(robe=rag((.115, .016, .026), seed=3, z0=.03, z1=.30, pat=pat), bark=bk(seed=4), mask=fmask(ey, marks=mk, seed=3), scr=scroll(4), rod=M.flat((.40, .04, .06), .6, glow=.25), fire=M.fire(0, 0, 1., .55, seed=5, con=.6), brz=M.flat((.40, .25, .10), .80, var=.5, bump=.005, reg='metal'), coal=M.glowm((1, .4, .2), 1.), hood=rag((.060, .018, .026), seed=6, z0=-1, z1=-.9), dark=M.flat((.012, .008, .016), .2))
    bb = lambda P: {'hip': 1 - ss(.6, .95, P[:, 2]), 'torso': ss(.6, .95, P[:, 2])}
    def hem(P, t): a = np.arctan2(P[:, 1], P[:, 0]); return folds(8, .040, .06, .95, .6)(P, t) - .10 * ss(.16, .04, P[:, 2]) * (np.sin(a * 5 + 1) * .5 + .5) ** 2
    s.rev([(.20, .02), (.275, .04), (.225, .28), (.155, .60), (.130, .92), (.165, 1.22), (.105, 1.40)], r=.012, k=.03, mat='robe', bone=bb, flut=lambda P, t: .5 * ss(.8, 0, P[:, 2]), disp=hem)
    s.curve([(0, .02, 1.36), (0, .03, 1.48), (0, .04, 1.62), (0, .05, 1.76)], [.125, .130, .135, .095], k=.02, mat='hood', bone='head'); s.ell((0, -.10, 1.58), (.105, .09, .155), op='s', k=.02, mat='dark'); s.ell((0, -.055, 1.585), (.088, .060, .175), k=.006, mat='mask', bone='head'); s.curve([(0, -.10, 1.57), (0, -.150, 1.545), (0, -.120, 1.46)], [.020, .022, .012], k=.02, mat='mask', bone='head')
    s.rev([(.06, 1.78), (.15, 1.81), (.245, 1.90), (.262, 1.97), (.225, 1.965), (.12, 1.87)], (0, .04, 0), r=.008, k=.008, mat='brz', bone='head'); s.ell((0, .04, 1.90), (.205, .205, .050), k=.01, mat='coal', bone='head')
    for a, d, L, w in (((0, .04, 1.90), (.05, .10, 1), .62, .140), ((-.11, .02, 1.90), (-.45, .05, 1), .42, .095), ((.12, .06, 1.90), (.45, .15, 1), .46, .100), ((.02, .14, 1.90), (.05, .50, 1), .40, .090)): flick(s, a, d, L, w, 'fire', 'head', bend=(-d[0] * .5, .10, .3), k=.03, up=(0, 1, 0), fl=.8, flat=.75)
    for k, (x, z, a, L) in enumerate(((-.155, 1.24, 26, .66), (.02, 1.34, -7, .84), (.175, 1.20, -32, .58))):
        d = rot(0, a, 0) @ np.array([0, 0, 1.]); c = np.array([x, .205 + .02 * k, z]); s.curve([c - d * L / 2, c + d * L / 2], .066, k=.008, mat='scr', bone='torso', smooth=False); s.curve([c - d * (L / 2 + .07), c + d * (L / 2 + .07)], .026, k=.004, mat='rod', bone='torso', smooth=False)
    for sx, b in ((-1, 'armL'), (1, 'armR')): s.curve([(sx * .11, 0, 1.32), (sx * .24, -.06, 1.17), (sx * .27, -.20, 1.06)], [.070, .085, .110], .62, up=(0, 1, .5), k=.02, mat='robe', bone=b); s.curve([(sx * .24, -.10, 1.10), (sx * .30, -.16, .92), (sx * .27, -.12, .76)], [.075, .070, .006], .4, up=(0, 1, 0), k=.04, mat='robe', bone=b, flut=lambda P, t: t); claws(s, (sx * .27, -.25, 1.04), (sx * .1, -.9, .15), .15, .022, b, sp=.5)
    m = s.x; m.sheet(lambda u, v: np.array((.12 + (u - .5) * .16 + .03 * S_(v * 4), .27 + .10 * v, 1.12 - .80 * v)), 1, 4, region='talisman', col=(.42, .34, .32), glow=.5, flut=lambda p, uv: uv[1], bone='torso')
    return s

@model('assassin', size=192)
def assassin():
    s = Sculpt(54, .009); T = [(0, .30, .38), (.02, .12, .53), (-.01, -.10, .64), (0, -.26, .60)]
    def steel(P, N, ao, cav, t): n = noise(P, 7, 3, 4); a = np.array([[.32, .36, .44]]) * (.6 + .7 * n)[:, None]; e = ss(.2, .8, cav); k = ss(.55, .62, noise(P, 9, 3, 6)); a = a * (1 - .7 * k)[:, None] + np.array([[.20, .02, .035]]) * k[:, None] * .7 + e[:, None] * .4; return dict(rgb=a, glow=e * .7 + .15 * k, gloss=.82, h=.003 * n)
    steel.reg = 'metal'; ey = lambda P: M.line(P, [(.020, .640), (.060, .672)], .017, .005, True) * (P[:, 1] < -.30); mk = lambda P: M.line(P, [(.0, .70), (.0, .60)], .010, .005, smooth=False) * (P[:, 1] < -.30)
    s.mats = dict(bark=bk(seed=5), joint=M.flat((.115, .068, .060), .35, var=.5), mask=fmask(ey, marks=mk, seed=4), steel=steel, rag=M.cloth((.26, .012, .03), seed=3, glow=0), wrap=M.flat((.24, .20, .19), .1, var=.5, f=30, bump=.006), dark=M.flat((.012, .008, .012), .3))
    b = dict(mat='bark'); s.curve(T, [.080, .125, .150, .080], k=.03, bone=lambda P: {'torso': 1 - ss(.10, .25, P[:, 1]), 'hip': ss(.10, .25, P[:, 1])}, **b)
    for k in range(5): y = .22 - k * .095; z = .52 + .042 * k - .006 * k * k; s.curve([(0, y, z), (.01 * (-1) ** k, y + .07, z + .12), (0, y + .16, z + .19 - .01 * k)], [.044, .030, .003], k=.015, bone='torso', **b)
    s.ell((0, -.33, .665), (.105, .125, .100), k=.03, mat='rag', bone='head'); s.ell((0, -.395, .650), (.088, .090, .105), R=rot(-25, 0, 0), k=.006, mat='mask', bone='head'); s.curve([(0, -.45, .62), (0, -.52, .585), (0, -.555, .545)], [.045, .028, .004], k=.02, mat='mask', bone='head')
    for sx, L in ((-1, 1.), (1, .82)): s.curve([(sx * .05, -.24, .70), (sx * .13, .02, .86), (sx * .10, .30 * L, .92), (sx * .20, .70 * L, .80)], [.040, .062, .060, .008], .4, up=(0, 0, 1), k=.012, mat='rag', bone='head', flut=lambda P, t: t)
    for sx, bn, q in ((-1, 'armL', 1.), (1, 'armR', 1.12)):
        s.ell((sx * .155, -.15, .62), (.062,) * 3, k=.012, mat='joint', bone=bn); s.curve([(sx * .155, -.15, .62), (sx * .37, -.08, .60)], [.045, .038], k=.01, bone=bn, smooth=False, **b); s.ell((sx * .37, -.08, .60), (.048,) * 3, k=.006, mat='joint', bone=bn); s.curve([(sx * .37, -.08, .60), (sx * .39, -.32, .40)], [.036, .044], k=.01, bone=bn, smooth=False, **b); s.curve([(sx * .39, -.26, .43), (sx * .39, -.46, .37)], .026, k=.005, mat='wrap', bone=bn, smooth=False)
        d = np.array([sx * .10, -.96, .20]); d /= np.linalg.norm(d); x = np.array([sx * .86, .10, .34]); x -= d * (x @ d); x /= np.linalg.norm(x); z = np.cross(x, d); o = np.array([sx * .39, -.42, .37]); vs = []; uv = []
        for v, a_, b_, m_ in ((0, -.055, .060, 0), (.30, .0, .125, .06), (.60, .035, .115, .075)):
            for u, h in ((a_, 0), ((a_ + b_) / 2, .017), (b_, 0), ((a_ + b_) / 2, -.017)): vs.append(o + x * u * 1.45 + d * v * q * 1.32 + z * h); uv.append(((u + .06) / .19, v / .9))
        vs.append(o + x * .0 + d * .92 * q * 1.32); uv.append((.4, 1)); fs = [(r * 4 + i, r * 4 + (i + 1) % 4, r * 4 + 4 + (i + 1) % 4, r * 4 + 4 + i) for r in range(2) for i in range(4)] + [(8 + i, 8 + (i + 1) % 4, 12) for i in range(4)]
        s.x.add(vs, fs, uv, col=lambda p, u: np.array([.20, .21, .26]) + .22 * ss(.62, .9, u[0]), glow=lambda p, u: .85 * ss(.74, .96, u[0]), region='metal', bone=bn, sharp=25); s.ell((sx * .39, -.445, .375), (.060, .022, .034), k=.004, mat='joint', bone=bn)
    for sx, bn in ((-1, 'legL'), (1, 'legR')): s.curve([(sx * .10, .18, .42), (sx * .29, -.02, .37)], [.080, .056], k=.02, bone=bn, smooth=False, **b); s.ell((sx * .29, -.02, .37), (.058,) * 3, k=.006, mat='joint', bone=bn); s.curve([(sx * .29, -.02, .37), (sx * .25, .20, .14)], [.050, .036], k=.01, bone=bn, smooth=False, **b); s.curve([(sx * .25, .20, .14), (sx * .27, .12, .05), (sx * .29, -.02, .02)], [.036, .040, .010], k=.015, bone=bn, **b)
    return s

@model('bomber')
def bomber():
    s = Sculpt(55, .010); c0 = np.array([0, -.02, .62], F32)
    def belly(P, N, ao, cav, t):   # 鼓脹的樹瘤：薄處透紅、大裂縫
        n = noise(P, 4, 3, 3); q = warp(P, .16, 3, 2); v = vor(q, 1.9, 4); e = v[:, 1] - v[:, 0]; k = ss(.15, .05, e); f = ss(.50, .40, P[:, 2] * 0 + np.abs(P[:, 2] - .58)) * ss(.10, -.28, P[:, 1]); a = np.array([[.085, .034, .038]]) * (.6 + .8 * n)[:, None] * (.5 + .5 * ao)[:, None] + np.array([[.26, .02, .015]]) * (f * ss(.2, .6, e))[:, None] * .55; a = a * (1 - .75 * k)[:, None] + np.array([[.16, .12, .11]]) * (ss(.1, .7, cav) * .6)[:, None]; return dict(rgb=a, glow=cl(k * (.55 + .6 * f) + .10 * f), gloss=.34, h=-.030 * k + .010 * (n - .5) + .012 * ss(.15, .5, e))
    belly.reg = 'crack'; s.mats = dict(belly=belly, bark=bk(seed=6), joint=M.flat((.115, .068, .060), .35, var=.5), rope=M.flat((.24, .19, .15), .1, var=.5, f=34, bump=.010, reg='rope'), dark=M.flat((.012, .008, .012), .3), eye=M.glowm((1, .6, .5), 1.), mouth=M.glowm((1, .35, .15), 1., reg='flame'), fang=M.flat((.66, .60, .50), .5), horn=horn(5), fuse=M.fire(0, 0, 1., .9, seed=2, con=.3), tal=M.flat((.55, .50, .40), .1, glow=.12, reg='talisman2'))
    lump = lambda P, t: .055 * (noise(P, 3.2, 2, 5) - .5); s.ell(c0, (.425, .415, .390), k=.03, mat='belly', bone='torso', disp=lump); s.ell((.20, -.16, .80), (.17, .16, .15), k=.08, mat='belly', bone='torso'); s.ell((-.24, .10, .44), (.17, .18, .16), k=.08, mat='belly', bone='torso')
    s.ell((0, .0, .80), (.375, .360, .270), k=.08, mat='belly', bone='torso'); s.ell((0, -.40, .56), (.270, .160, .088), R=rot(0, 0, 0), op='s', k=.02, mat='mouth')
    for k in range(7): x = (k - 3) * .072; u = k % 2 == 0; y = -.02 - math.sqrt(max(.01, .415 ** 2 - x * x)) + .012; z = .56 + (.080 if u else -.080) * (1 - (x / .30) ** 2); L = .095 if u else .080; s.curve([(x, y, z), (x, y - .016, z - L * (1 if u else -1))], [.034, .003], k=.008, mat='fang', bone='torso', smooth=False)
    s.curve([(.422 * C_(a), -.02 + .412 * S_(a), .60 + .20 + .03 * S_(a * 2)) for a in np.linspace(0, TAU, 17)], .034, k=.008, mat='rope', bone='torso', smooth=False); s.curve([(.0, .02 + .40 * S_(a), .66 + .40 * C_(a)) for a in np.linspace(-.35, 2.9, 11)], .030, k=.008, mat='rope', bone='torso', smooth=False); s.ell((.0, -.40, .90), (.060, .045, .055), k=.01, mat='rope', bone='torso')
    b = dict(mat='bark'); s.ell((.03, -.10, 1.04), (.150, .145, .115), k=.04, bone='head', **b); s.ell((.02, -.19, .985), (.105, .070, .045), k=.03, bone='head', **b); eye(s, (-.035, -.225, 1.065), (.036, .030, .030)); eye(s, (.090, -.215, 1.050), (.026, .024, .022)); s.curve([(-.06, -.03, 1.12), (-.15, .02, 1.20), (-.17, .0, 1.31)], [.052, .036, .004], k=.015, bone='head', mat='horn')
    s.curve([(.03, -.04, 1.11), (.09, .02, 1.23), (.03, .05, 1.33), (.11, .06, 1.42)], [.034, .026, .024, .026], k=.008, mat='rope', bone='head'); flick(s, (.11, .06, 1.41), (.1, .15, 1), .34, .088, 'fuse', 'head', k=.015, fl=.8)
    for sx, bn in ((-1, 'armL'), (1, 'armR')): s.curve([(sx * .36, 0, .80), (sx * .55, -.05, .70)], [.066, .050], k=.02, bone=bn, smooth=False, **b); s.ell((sx * .55, -.05, .70), (.058,) * 3, k=.006, mat='joint', bone=bn); s.curve([(sx * .55, -.05, .70), (sx * .53, -.20, .54)], [.046, .062], k=.01, bone=bn, smooth=False, **b); claws(s, (sx * .53, -.22, .52), (0, -.7, -.6), .13, .032, bn)
    for sx, bn in ((-1, 'legL'), (1, 'legR')): s.curve([(sx * .17, 0, .34), (sx * .24, -.03, .18), (sx * .23, -.03, .06)], [.105, .080, .080], k=.03, bone=bn, **b); s.ell((sx * .235, -.09, .042), (.090, .125, .046), k=.03, bone=bn, **b)
    return s

@model('exorcist', size=192)
def exorcist():
    s = Sculpt(56, .0105); bb = lambda P: {'hip': 1 - ss(.5, .85, P[:, 2]), 'torso': ss(.5, .85, P[:, 2])}
    pat = lambda P: np.maximum(ss(.05, .03, np.abs(P[:, 0])) * (P[:, 1] < 0) * ss(1.2, 1.1, P[:, 2]), ss(.014, .006, np.abs(P[:, 2] - .20))) * .85
    def hem(P, t): a = np.arctan2(P[:, 1], P[:, 0]); return folds(8, .040, .05, .9, .2)(P, t) - .10 * ss(.16, .04, P[:, 2]) * (np.sin(a * 5 + 2) * .5 + .5) ** 2
    def petal(P, N, ao, cav, t):   # 蓮瓣：骨白底、中央一道紫火紋、磨亮的邊
        a = np.arctan2(P[:, 0], -P[:, 1] + .01); u = np.abs(((a / .72 + .5) % 1) - .5) * .72 * .2; z = P[:, 2] - 1.55; g = ss(.020, .008, np.abs(u - .028 * (1 - np.clip(z / .28, 0, 1)))) * ss(-.02, .04, z) * ss(.34, .24, z); c = np.array([[.60, .54, .62]]) * (.45 + .55 * ao)[:, None] * (1 - .75 * g)[:, None]; return dict(rgb=c + ss(.2, .8, cav)[:, None] * .2, glow=g, gloss=.6, h=-.006 * g)
    petal.reg = 'plain'; s.mats = dict(robe=rag((.130, .060, .190), seed=5, z0=.02, z1=.24, pat=pat, patc=(.24, .06, .42)), cape=rag((.095, .030, .175), seed=6, z0=-1, z1=-.9), rim=M.flat((.45, .30, .12), .8, var=.4, reg='metal'), petal=petal, hat=rag((.030, .020, .045), seed=7, z0=-1, z1=-.9, pat=lambda P: ss(.012, .006, np.abs(P[:, 2] - 1.475)) * 1., patc=(.70, .48, .14)), bark=bk(seed=8), wood=M.wood((.14, .085, .075), seed=4), dark=M.glowm((.6, .2, 1.), .8, reg='plain'), gem=M.fire(0, 0, 1., .9, seed=2, con=.3))
    s.rev([(.22, .02), (.305, .04), (.250, .26), (.180, .60), (.160, .90), (.200, 1.10), (.110, 1.24)], r=.012, k=.03, mat='robe', bone=bb, flut=lambda P, t: .4 * ss(.8, 0, P[:, 2]), disp=hem); s.rev([(.20, .96), (.285, .965), (.225, 1.10), (.120, 1.26), (.10, 1.10)], (0, 0, 0), warpf=lambda P: np.stack([P[:, 0] * .86, P[:, 1], P[:, 2] + .5 * P[:, 0] ** 2], 1), r=.010, k=.008, mat='cape', bone='torso', disp=folds(10, .028, .95, 1.22, 1.))
    s.ell((0, 0, 1.36), (.125, .125, .145), k=.02, mat='dark', bone='head'); s.ell((0, .02, 1.40), (.150, .145, .150), k=.02, mat='hat', bone='head'); s.ell((0, .03, 1.60), (.070, .070, .085), k=.02, mat='hat', bone='head'); s.curve([(.145 * S_(a), .01 - .145 * C_(a), 1.485) for a in np.linspace(0, TAU, 17)], .026, k=.006, mat='rim', bone='head', smooth=False)
    for k in range(5):   # 五佛冠：五片蓮瓣向外張開
        a = (k - 2) * .72; h = .245 - .030 * abs(k - 2); d = np.array([S_(a), -C_(a), 0]); c = d * .185 + [0, .01, 1.485 + h * .80]; s.ell(c, (.092, .022, h), R=rot(0, 0, math.degrees(a)) @ rot(16, 0, 0), k=.006, mat='petal', bone='head')
    for sx in (-1, 1): s.curve([(sx * .15, .04, 1.47), (sx * .27, .07, 1.36), (sx * .25, .10, 1.05), (sx * .31, .13, .74)], [.030, .046, .050, .012], .3, up=(0, 1, 0), k=.006, mat='cape', bone='head', flut=lambda P, t: t)
    s.curve([(.42, -.16, .02), (.40, -.17, 1.1), (.42, -.155, 2.38)], [.028, .031, .024], k=.006, mat='wood', bone='armR'); s.curve([(.18, -.15, 2.17), (.42, -.18, 2.25), (.67, -.15, 2.17)], [.012, .024, .012], k=.006, mat='wood', bone='armR'); s.ell((.42, -.155, 2.43), (.050, .050, .065), k=.006, mat='gem', bone='armR')
    s.curve([(.16, 0, 1.16), (.30, -.04, 1.02), (.40, -.15, 1.10)], [.075, .080, .095], .7, k=.02, mat='robe', bone='armR'); s.ell((.405, -.165, 1.11), (.050, .050, .056), k=.01, mat='bark', bone='armR'); s.curve([(-.16, 0, 1.16), (-.31, -.06, 1.02), (-.28, -.22, .98)], [.075, .085, .105], .7, k=.02, mat='robe', bone='armL'); s.curve([(-.29, -.12, 1.0), (-.34, -.14, .84), (-.30, -.10, .70)], [.070, .06, .006], .4, up=(0, 1, 0), k=.03, mat='robe', bone='armL', flut=lambda P, t: t); claws(s, (-.28, -.27, .99), (-.1, -.9, .2), .15, .022, 'armL', sp=.5)
    m = s.x; m.sheet(lambda u, v: np.array(((u - .5) * .15, -.160 - .030 * v, 1.46 - .34 * v)), 1, 3, region='talisman', col=(.80, .74, .66), glow=.55, flut=lambda p, uv: uv[1] * .5, bone='head')
    m.sheet(lambda u, v: np.array((.43 + (u - .5) * (.42 - .06 * v) + .03 * S_(v * 5), -.13 + .05 * S_(v * 4 + u), 2.16 - 1.22 * v + (.12 * abs(u - .5) * 2 if v > .95 else 0))), 2, 6, region='talisman', col=(.66, .60, .68), glow=.8, flut=lambda p, uv: uv[1] * .9, bone='armR')
    return s
