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

@model('lion_s', tris=796, size=256)
def lion_s():
    s = Sculpt(21, .0085); s.mats = dict(stone=M.stone(STONE, cr=.95, cf=3.6, cw=.034, moss=.50, seed=3), mane=M.stone(mix(STONE, C['moon'], .18), cr=.35, cf=3.4, cw=.022, moss=.22, seed=8), mouth=M.glowm((.25, .9, .8), .95), eye=M.glowm((.9, 1, 1), 1.), ivory=M.flat((.80, .80, .72), .5, bump=.001), gold=M.gold(), cord=M.flat((.075, .10, .30), .2, var=.4, f=40, bump=.004, reg='rope'), dark=M.flat((.03, .04, .05), .5))
    st = dict(mat='stone')
    s.ell((0, .15, .37), (.295, .345, .275), k=.05, bone='body', **st); s.ell((0, -.05, .36), (.265, .20, .255), k=.09, bone='body', **st)
    for z, w in ((.30, .10), ): s.ell((.215, .30, z), (.13, .16, .17), k=.05, bone='body', sym=True, **st)  # 後臀
    # 頭：額高、口鼻寬
    s.ell((0, -.20, .635), (.285, .255, .255), k=.05, bone='head', **st); s.ell((0, -.40, .585), (.185, .135, .115), k=.05, bone='head', **st)
    s.ell((.092, -.475, .575), (.098, .075, .068), k=.03, bone='head', sym=True, **st); s.ell((0, -.535, .648), (.088, .050, .050), k=.016, mat='stone', bone='head')
    s.ell((.042, -.578, .640), (.020, .022, .018), op='s', k=.010, mat='dark', sym=True)
    s.curve([(.028, -.475, .705), (.120, -.480, .772), (.235, -.385, .775), (.300, -.285, .845)], [.040, .062, .046, .016], k=.022, bone='head', sym=True, mat='mane')     # 眉
    s.ell((.128, -.418, .690), (.066, .046, .058), op='s', k=.012, mat='dark', sym=True); s.ell((.128, -.400, .688), (.052, .046, .046), k=.004, mat='eye', bone='head', sym=True, kc=.004)
    # 嘴：挖開、發光的喉嚨、四根牙、下顎
    s.ell((0, -.47, .492), (.150, .130, .050), op='s', k=.02, mat='mouth'); s.ell((0, -.385, .425), (.150, .150, .058), k=.018, mat='stone', bone='jaw'); s.ell((0, -.505, .435), (.085, .045, .044), k=.03, mat='stone', bone='jaw')
    s.curve([(.108, -.515, .535), (.110, -.530, .462)], [.024, .004], k=.006, mat='ivory', bone='head', sym=True, smooth=False); s.curve([(.070, -.515, .455), (.068, -.522, .518)], [.018, .004], k=.006, mat='ivory', bone='jaw', sym=True, smooth=False)
    s.ell((.268, -.115, .800), (.040, .075, .085), R=rot(20, 38, 25), k=.025, bone='head', sym=True, mat='mane')
    # 捲雲鬃：大小錯落的渦卷包住後腦，頂上三個最大
    hc = np.array([0, -.16, .63]); cur = [((0, .10, 1.), .135, 1), ((.62, .16, .80), .118, 1), ((-.62, .12, .80), .125, -1), ((.98, .20, .22), .112, -1), ((-1., .22, .24), .108, 1), ((.90, .20, -.42), .096, 1), ((-.90, .22, -.40), .100, -1), ((.42, .95, .50), .118, -1), ((-.42, .95, .52), .112, 1), ((.05, 1., -.06), .105, 1), ((.60, .85, -.30), .095, 1), ((-.58, .85, -.30), .098, -1), ((0, -.42, .98), .082, -1)]
    for i, (d, r, sg) in enumerate(cur):
        d = np.array(d) / np.linalg.norm(d); R = look(d) @ rot(0, 0, i * 47); s.ell(hc + d * np.array([.262, .238, .235]), (r * 1.02, r * 1.02, .060), R=R, k=.022, mat='mane', bone='head'); s.spiral(hc + d * np.array([.292, .272, .268]), r * .82, 1.35 * sg, r * .30, R, a0=i * 1.3, rise=.022, k=.010, mat='mane', bone='head')
    # 腿與掌
    s.curve([(.190, -.09, .36), (.222, -.13, .22), (.212, -.145, .08)], [.115, .092, .100], k=.045, bone=('fl', 'fr'), sym=True, **st); paw(s, (.214, -.180, 0), .105, .120, .088, 'stone', ('fl', 'fr'))
    s.curve([(.200, .33, .34), (.238, .37, .20), (.222, .345, .08)], [.120, .088, .092], k=.045, bone=('bl', 'br'), sym=True, **st); paw(s, (.224, .305, 0), .100, .115, .084, 'stone', ('bl', 'br'))
    s.spiral((.300, .30, .36), .080, 1.3, .024, look((1, .12, .10)), a0=2.4, rise=.012, k=.014, mat='mane', bone='body'); s.spiral((-.300, .30, .36), .080, -1.3, .024, look((-1, .12, .10)), a0=.8, rise=.012, k=.014, mat='mane', bone='body')
    # 火焰狀尾
    s.curve([(0, .43, .42), (0, .55, .44), (.02, .60, .54)], [.055, .060, .050], k=.03, mat='stone', bone='tail'); s.spiral((.015, .575, .635), .098, 1.25, .040, rot(90, 0, 90), a0=-1.2, k=.018, mat='mane', bone='tail'); s.curve([(.02, .60, .58), (.03, .66, .74), (-.01, .60, .86)], [.052, .045, .006], k=.02, mat='mane', bone='tail'); s.curve([(0, .60, .56), (-.05, .71, .64), (-.04, .73, .75)], [.040, .034, .005], k=.02, mat='mane', bone='tail')
    # 頸繩與鈴
    s.curve([(.23 * S_(a), -.115 + .02 * C_(a) - .20 * C_(a) * .9, .425 - .045 * C_(a)) for a in np.linspace(-2.2, 2.2, 13)], .026, k=.008, mat='cord', bone='body'); s.ell((0, -.345, .335), (.058, .054, .054), k=.006, mat='gold', bone='body'); s.box((0, -.375, .312), (.080, .03, .014), op='s', r=.004, k=.004, mat='dark')
    s.dens = lambda V: V + np.stack([V[:, 0], V[:, 1] + .2, V[:, 2] - .6], 1) * (.35 * ss(-.05, -.30, V[:, 1]) * ss(.36, .5, V[:, 2]))[:, None]
    return s
