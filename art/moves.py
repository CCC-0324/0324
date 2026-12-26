# 六種敵人的動作：關鍵姿勢表。姿勢 {骨頭: (rx, ry, rz[, tx, ty, tz[, s]])}，面向 -Y，rx 正 = 往前倒，ty 負 = 往前
import math
from allies import sn, key, ease
EASE = dict(io=ease, i=lambda t: t * t * t, o=lambda t: 1 - (1 - t) ** 3, l=lambda t: t)
Z = (0, 0, 0, 0, 0, 0, 1)
def full(p): p = tuple(p); return p + Z[len(p):]
def out(d):
    o = {}
    for k, v in d.items(): v = full(v); s = v[6]; o[k] = dict(r=v[:3], t=v[3:6], s=s)
    return o
def mixp(a, b, k): return {n: tuple((x + (y - x) * k) if not isinstance(x, tuple) and not isinstance(y, tuple) else tuple(p + (q - p) * k for p, q in zip(*(v if isinstance(v, tuple) else (v,) * 3 for v in (x, y)))) for x, y in zip(full(a.get(n, Z)), full(b.get(n, Z)))) for n in {**a, **b}}
def seq(*ks):
    """ks: (時間, 緩動, 姿勢)；緩動描述「到達」這個姿勢的方式：i 甩出去、o 急停、io 平順"""
    def f(t):
        for (a, _, p), (b, e, q) in zip(ks, ks[1:]):
            if t <= b + 1e-6: return out(mixp(p, q, EASE[e](max(0, (t - a) / (b - a)))))
        return out(ks[-1][2])
    return f
def plus(fn, g):
    """在姿勢上疊加抖動"""
    def f(t):
        d = fn(t)
        for n, v in g(t).items(): q = d.setdefault(n, dict(r=(0, 0, 0), t=(0, 0, 0), s=1)); v = full(v); q['r'] = tuple(x + y for x, y in zip(q['r'], v[:3])); q['t'] = tuple(x + y for x, y in zip(q['t'], v[3:6]))
        return d
    return f
P = lambda x: max(0, x)
def death(base, side=1):
    """被打飛：先後仰離地，背著地彈一下，四肢攤開"""
    a = dict(base); return seq((0, 'l', a), (.18, 'o', dict(root=(-26, 0, 8 * side, 0, .16, .20), torso=(-26, 0, 10 * side), head=(-34, 10, 0), armL=(-70, 50, 0), armR=(-80, -50, 0), legL=(-34, 0, 0), legR=(-14, 0, 0))), (.55, 'i', dict(root=(-88, 0, 16 * side, 0, .42, .07), torso=(6, 0, 12 * side), head=(26, 24 * side, 0), armL=(-40, 74, 0), armR=(-64, -66, 0), legL=(-30, 14, 0), legR=(-8, -18, 0))), (.72, 'o', dict(root=(-80, 0, 18 * side, 0, .46, .15), torso=(-6, 0, 14 * side), head=(-10, 24 * side, 0), armL=(-70, 78, 0), armR=(-90, -70, 0), legL=(-44, 14, 0), legR=(-20, -18, 0))), (1, 'i', dict(root=(-88, 0, 18 * side, 0, .48, .07), torso=(4, 0, 14 * side), head=(18, 30 * side, 0), armL=(-34, 80, 0), armR=(-60, -72, 0), legL=(-22, 18, 0), legR=(-4, -22, 0))))
def hurt(base):
    return seq((0, 'l', base), (.3, 'o', dict(root=(-10, 0, 10, 0, .16, .05), torso=(-34, 12, 16), head=(-30, 0, -14), armL=(-64, 44, 0), armR=(-40, -52, 0), legL=(-20, 0, 0), legR=(12, 0, 0))), (1, 'io', base))
def crawl(base):
    """從墨裡爬出來：先伸出兩隻手撐地，身體再拔起"""
    return seq((0, 'l', dict(root=(0, 0, 0, 0, 0, -1.05), torso=(30, 0, 20), armL=(-165, -14, 0), armR=(-120, 14, 0))), (.35, 'o', dict(root=(0, 0, 0, 0, 0, -.62), torso=(56, 0, -14), head=(-40, 0, 0), armL=(-120, 30, 0), armR=(-150, -20, 0))), (.72, 'o', dict(root=(0, 0, 0, 0, -.04, .10), torso=(-16, 0, 0), head=(-20, 0, 0), armL=(-40, 60, 0), armR=(-40, -60, 0), legL=(-30, 0, 0), legR=(10, 0, 0))), (1, 'io', base))

# ---------- 小鬼：三種跑法 ----------
def grunt():
    run = dict(torso=(34, 0, 0), head=(-26, 0, 0), armL=(-96, 24, 0), armR=(-62, -24, 0), legL=(-30, 0, 0), legR=(26, 0, 0))
    def idle(t): a = sn(t); return out(dict(root=(0, 0, 0, 0, 0, -.05 - .02 * a), torso=(28 + 4 * a, 0, 8 * sn(t, 1, .2)), head=(-20, 0, 20 * sn(t, 2, .1)), armL=(-74 - 14 * sn(t, 2), 26, 0), armR=(-98 + 14 * sn(t, 2, .25), -26, 0), legL=(-22, 6, 0), legR=(18, -6, 0)))
    def walk(t):   # 撲跑：上身壓低，兩爪一高一低往前撈
        s = sn(t); return out(dict(root=(0, 0, 0, 0, 0, .11 * abs(sn(t, 1, .12)) - .05), hip=(0, 6 * s, 12 * s), torso=(36 + 7 * sn(t, 2), 0, -24 * s), head=(-24 - 6 * sn(t, 2, .2), 0, 16 * s), armL=(-78 - 52 * s, 20, 0), armR=(-78 + 52 * s, -20, 0), legL=(54 * s, 0, 0, 0, 0, .10 * P(sn(t, 1, .25))), legR=(-54 * s, 0, 0, 0, 0, .10 * P(-sn(t, 1, .25)))))
    def howl(t):   # 高舉雙爪亂跳
        s = sn(t); return out(dict(root=(0, 0, 0, 0, 0, .17 * abs(s) - .04), hip=(0, 9 * s, 0), torso=(6 + 8 * sn(t, 2, .1), 9 * s, 10 * s), head=(-12 - 8 * sn(t, 2), 0, 14 * sn(t, 2, .3)), armL=(-152 + 24 * sn(t, 2, .1), -30 - 10 * s, 0), armR=(-152 - 24 * sn(t, 2, .1), 30 - 10 * s, 0), legL=(46 * s, 8, 0, 0, 0, .13 * P(sn(t, 1, .25))), legR=(-46 * s, -8, 0, 0, 0, .13 * P(-sn(t, 1, .25)))))
    def scut(t):   # 四肢著地爬
        s = sn(t); return out(dict(root=(0, 0, 0, 0, .06, -.17 + .05 * abs(sn(t, 1, .1))), hip=(0, 0, 14 * s), torso=(68, 0, -20 * s), head=(-50, 0, 14 * s), armL=(-78 - 44 * s, 26, 0, 0, 0, .06 * P(s)), armR=(-78 + 44 * s, -26, 0, 0, 0, .06 * P(-s)), legL=(-10 + 48 * s, 16, 0), legR=(-10 - 48 * s, -16, 0)))
    atk = seq((0, 'l', run), (.30, 'o', dict(root=(0, 0, -26, 0, .18, -.10), torso=(-14, 0, -20), head=(2, 0, 30), armL=(-150, -26, 0), armR=(-178, 30, 0), legL=(-30, 0, 0), legR=(30, 0, 0))), (.47, 'i', dict(root=(0, 0, 16, 0, -.40, .12), torso=(52, 0, 22), head=(-34, 0, -10), armL=(-54, 4, 0), armR=(-40, -4, 0), legL=(-52, 0, 0), legR=(46, 0, 0))), (.68, 'o', dict(root=(0, 0, 18, 0, -.46, -.10), torso=(54, 0, 24), head=(-40, 0, -14), armL=(-70, 10, 0), armR=(-58, -6, 0), legL=(-44, 0, 0), legR=(40, 0, 0))), (1, 'io', run))
    return dict(idle=(8, 1.5, 1, idle), walk=(12, .50, 1, walk), atk=(14, .60, 0, atk), hit=(6, .32, 0, hurt(run)), die=(10, .60, 0, death(run)), rise=(8, .55, 0, crawl(run)), walk2=(12, .66, 1, howl), walk3=(12, .44, 1, scut))
# ---------- 盾鬼：肩頂著盾，一步一頓 ----------
def shield():
    B = dict(root=(0, 0, 0, 0, .04, -.07), torso=(22, 0, -10), head=(-14, 0, 14), armL=(-30, 0, 8, 0, 0, -.06), armR=(-34, -26, 0), legL=(-34, 0, 0), legR=(34, 0, 0))
    def idle(t): a = sn(t); d = dict(B); d['torso'] = (22 + 2.5 * a, 0, -10); d['head'] = (-14, 0, 14 + 12 * sn(t, 1, .3)); d['armR'] = (-34 + 5 * sn(t, 1, .2), -26, 0); return out(d)
    def walk(t):
        k = (t * 2) % 1; g = (int(t * 2) + ease(min(1, k / .58))) / 2; s = math.cos(g * math.tau); u = math.sin(math.pi * min(1, k / .58)); j = P(1 - abs(k - .66) / .10)   # 前 58% 跨步，之後頓住、盾砸地
        return out(dict(root=(0, 0, 0, 0, 0, -.08 + .06 * u - .035 * j), hip=(0, 5 * s, 6 * s), torso=(22 + 7 * u, 6 * s, -10 - 5 * s), head=(-14 - 5 * u + 8 * j, 0, 14), armL=(-30 - 6 * u, 0, 8, 0, -.03 * u, -.05 + .10 * u - .03 * j), armR=(-34 + 16 * s, -26, 0), legL=(-34 * s, 0, 0, 0, 0, .06 * u * (s < 0)), legR=(34 * s, 0, 0, 0, 0, .06 * u * (s > 0))))
    atk = seq((0, 'l', B), (.30, 'o', dict(root=(0, 0, -16, 0, .22, -.12), torso=(-4, 0, -26), head=(-6, 0, 30), armL=(-14, 0, 6, 0, .10, .02), armR=(30, -40, 0), legL=(-26, 0, 0), legR=(40, 0, 0))), (.47, 'i', dict(root=(0, 0, 6, 0, -.50, .04), torso=(30, 0, 8), head=(-26, 0, -6), armL=(-36, 0, 0, 0, -.30, .10), armR=(-60, -10, 0), legL=(-56, 0, 0), legR=(48, 0, 0))), (.70, 'o', dict(root=(0, 0, 6, 0, -.54, -.08), torso=(35, 0, 8), head=(-28, 0, -6), armL=(-40, 0, 0, 0, -.32, .10), armR=(-40, -10, 0), legL=(-52, 0, 0), legR=(50, 0, 0))), (1, 'io', B))
    return dict(idle=(8, 1.9, 1, idle), walk=(16, 1.0, 1, walk), atk=(14, .66, 0, atk), hit=(6, .3, 0, seq((0, 'l', B), (.3, 'o', dict(root=(-6, 0, 0, 0, .14, -.04), torso=(-6, 0, -18), head=(-24, 0, 20), armL=(-12, 0, 0, 0, .08, 0), armR=(20, -60, 0), legL=(-20, 0, 0), legR=(44, 0, 0))), (1, 'io', B))), die=(10, .66, 0, death(B, -1)), rise=(8, .6, 0, crawl(B)))
# ---------- 投火者：後仰蓄力，手舉到腦後，再整個人甩出去 ----------
def caster():
    B = dict(torso=(14, 0, 0), head=(-8, 0, 0), armL=(-34, 10, 0), armR=(-62, -14, 0))
    def idle(t): a = sn(t); return out(dict(root=(0, 0, 0, 0, 0, .05 + .05 * a), hip=(-4 * a, 4 * sn(t, 1, .2), 0), torso=(14 + 4 * a, 0, 10 * sn(t, 1, .1)), head=(-8, 0, 16 * sn(t, 1, .3)), armL=(-40 + 10 * sn(t, 1, .1), 14, 0), armR=(-74 + 12 * sn(t, 1, .4), -14, 0)))
    def walk(t): s = sn(t); return out(dict(root=(0, 0, 0, 0, 0, .06 + .04 * sn(t, 2)), hip=(-14 + 5 * sn(t, 2, .2), 9 * s, 14 * s), torso=(24, -9 * s, -14 * s), head=(-16, 6 * s, 8 * s), armL=(-26 + 20 * s, 18, 0), armR=(-70 - 20 * s, -14, 0)))
    w = dict(root=(-14, 0, -20, 0, .14, .16), hip=(-6, 0, -8), torso=(-24, 0, -26), head=(8, 0, 38), armL=(-96, -6, 16), armR=(-196, 26, 0))
    thr = seq((0, 'l', B), (.16, 'io', dict(root=(4, 0, 0, 0, 0, -.06), torso=(28, 0, 14), head=(-4, 0, 0), armL=(-60, 0, 0), armR=(-30, 0, 0))), (.40, 'o', w), (.54, 'l', {**w, 'root': (-18, 0, -26, 0, .17, .18), 'armR': (-206, 26, 0)}), (.66, 'i', dict(root=(16, 0, 24, 0, -.34, .02), hip=(16, 0, 10), torso=(30, 0, 30), head=(-34, 0, -24), armL=(10, 40, 0), armR=(-50, -4, -10))), (.80, 'o', dict(root=(18, 0, 28, 0, -.36, -.02), hip=(20, 0, 12), torso=(35, 0, 34), head=(-34, 0, -26), armL=(20, 44, 0), armR=(-14, 6, -16))), (1, 'io', B))
    return dict(idle=(10, 2.0, 1, idle), walk=(12, .95, 1, walk), atk=(18, 1.3, 0, plus(thr, lambda t: dict(armR=(5 * sn(t, 9) * (.3 < t < .56), 0, 0), torso=(2 * sn(t, 11) * (.3 < t < .56), 0, 0)))), hit=(6, .32, 0, hurt(B)), die=(10, .62, 0, death(B)), rise=(8, .6, 0, seq((0, 'l', dict(root=(0, 0, -90, 0, 0, -1.7), armL=(-170, 0, 0), armR=(-170, 0, 0))), (.7, 'o', dict(root=(0, 0, 0, 0, 0, .16), torso=(-14, 0, 0), armL=(-60, 60, 0), armR=(-60, -60, 0))), (1, 'io', B))))
# ---------- 刺客：貼地竄行，雙刀張成 V ----------
def assassin():
    B = dict(armL=(8, 10, -26), armR=(8, -10, 26))
    def idle(t): a = sn(t); return out(dict(root=(0, 0, 6 * sn(t, 1, .1), 0, 0, -.03 + .015 * a), torso=(3 * a, 0, 0), head=(0, 0, 22 * sn(t, 1, .3)), armL=(6 + 6 * a, 10, -30 - 6 * a), armR=(6 - 6 * a, -10, 30 - 6 * a)))
    def walk(t): s = sn(t); c = sn(t, 1, .25); return out(dict(root=(0, 0, 0, 0, 0, .16 * P(s) - .04), hip=(-16 * s, 0, 0), torso=(20 * c, 0, 8 * s), head=(-16 * c - 6, 0, -8 * s), armL=(30 * s, 14, -44 - 12 * c), armR=(30 * s, -14, 44 + 12 * c), legL=(-62 * c, 8, 0), legR=(-62 * sn(t, 1, .17), -8, 0)))
    atk = seq((0, 'l', B), (.28, 'o', dict(root=(-8, 0, 0, 0, .28, -.10), torso=(-14, 0, 0), head=(8, 0, 0), armL=(-40, 20, -92), armR=(-40, -20, 92), legL=(-36, 0, 0), legR=(-36, 0, 0))), (.47, 'i', dict(root=(4, 0, 0, 0, -.62, .30), torso=(8, 0, 0), head=(-14, 0, 0), armL=(-10, 0, 16), armR=(-26, 0, -16), legL=(56, 10, 0), legR=(56, -10, 0))), (.72, 'o', dict(root=(4, 0, 0, 0, -.74, -.04), torso=(10, 0, 0), head=(-14, 0, 0), armL=(4, 10, 24), armR=(-4, -10, -24), legL=(10, 14, 0), legR=(-20, -14, 0))), (1, 'io', B))
    return dict(idle=(8, 1.4, 1, idle), walk=(12, .36, 1, walk), atk=(14, .60, 0, atk), hit=(6, .28, 0, seq((0, 'l', B), (.3, 'o', dict(root=(-22, 0, 20, 0, .18, .12), torso=(-20, 0, 14), head=(-24, 0, 0), armL=(-20, 40, -60), armR=(-20, -40, 60))), (1, 'io', B))), die=(10, .56, 0, seq((0, 'l', B), (.2, 'o', dict(root=(-34, 0, 20, 0, .20, .34), armL=(-50, 40, -60), armR=(-50, -40, 60), legL=(40, 0, 0), legR=(30, 0, 0))), (.6, 'i', dict(root=(0, 172, 30, 0, .40, .62), head=(24, 0, 20), armL=(30, 30, -80), armR=(10, -40, 70), legL=(-30, 0, 0), legR=(20, 0, 0))), (1, 'o', dict(root=(0, 178, 34, 0, .44, .60), head=(30, 0, 24), armL=(36, 34, -84), armR=(16, -44, 74), legL=(-36, 0, 0), legR=(26, 0, 0))))), rise=(6, .45, 0, seq((0, 'l', dict(root=(20, 0, 60, 0, .3, -.8), armL=(0, 0, -90), armR=(0, 0, 90))), (.7, 'o', dict(root=(-10, 0, 0, 0, 0, .14), armL=(0, 0, -70), armR=(0, 0, 70))), (1, 'io', B))))
# ---------- 自爆鬼：抱著肚子搖晃，越脹越大 ----------
def bomber():
    B = dict(torso=(10, 0, 0), armL=(-44, 10, 24), armR=(-44, -10, -24))
    def wob(a, b): return (a, a, b)
    def idle(t): a = sn(t); return out(dict(root=(0, 0, 0, 0, 0, .01), torso=(10 + 4 * a, 6 * sn(t, 1, .2), 0, 0, 0, 0, wob(1 + .03 * a, 1 - .04 * a)), head=(-8, 0, 18 * sn(t, 1, .3)), armL=(-44 + 6 * a, 10, 24), armR=(-44 + 6 * a, -10, -24)))
    def walk(t):   # 搖晃的水球：身體左右甩、落地壓扁
        s = sn(t); h = abs(s); q = 1 - h; return out(dict(root=(0, 13 * s, 0, .05 * s, 0, .13 * h), torso=(12 + 5 * sn(t, 2), 0, -9 * s, 0, 0, -.05 * q, wob(1 + .085 * q - .03, 1 - .13 * q + .05)), head=(-12 + 10 * q, -14 * s, 10 * sn(t, 1, .2), 0, 0, -.10 * q + .03), armL=(-40 - 26 * s, 26, 20), armR=(-40 + 26 * s, -26, -20), legL=(44 * sn(t, 1, .25), 0, 0, 0, 0, .10 * P(s)), legR=(-44 * sn(t, 1, .25), 0, 0, 0, 0, .10 * P(-s))))
    def atk(t):    # 壓縮 → 一下一下脹大、後仰、踮腳
        a = key(t, [(0, 0), (.16, 1), (.30, 0), (1, 0)]); u = ease(P((t - .16) / .84)); p = abs(sn(t * t, 5)) * u; w = 1 + .40 * u + .09 * p - .04 * a; return out(dict(root=(-10 * u, 5 * sn(t, 7) * u, 0, 0, 0, .09 * u + .03 * p - .08 * a), torso=(16 * a - 16 * u, 5 * sn(t, 6) * u, 0, 0, 0, 0, wob(w + .08 * a, w - .16 * a)), head=(20 * a - 34 * u, 0, 24 * sn(t, 5) * u, 0, 0, .28 * u - .08 * a), armL=(-44 + 10 * u, 10 + 74 * u + 10 * p, 24 - 24 * u, -.12 * u), armR=(-44 + 10 * u, -10 - 74 * u - 10 * p, -24 + 24 * u, .12 * u), legL=(-14 * u, 14 * u, 0), legR=(-14 * u, -14 * u, 0)))
    return dict(idle=(8, 1.3, 1, idle), walk=(14, .66, 1, walk), atk=(16, .8, 0, atk), hit=(6, .3, 0, seq((0, 'l', B), (.3, 'o', dict(root=(-14, 0, 8, 0, .12, .08), torso=(-10, 0, 0, 0, 0, 0, (1.12, .86, 1.04)), head=(-20, 0, 0), armL=(-60, 60, 0), armR=(-60, -60, 0))), (1, 'io', B))), die=(10, .6, 0, seq((0, 'l', B), (.2, 'o', dict(root=(-30, 0, 10, 0, .16, .24), torso=(0, 0, 0, 0, 0, 0, (.92, .92, 1.14)), armL=(-60, 70, 0), armR=(-60, -70, 0), legL=(-30, 0, 0), legR=(-30, 0, 0))), (.6, 'i', dict(root=(-92, 0, 14, 0, .30, .40), torso=(0, 0, 0, 0, 0, 0, (1.12, .80, 1.1)), head=(20, 20, 0), armL=(-40, 84, 0), armR=(-70, -80, 0), legL=(-20, 10, 0), legR=(-40, -10, 0))), (1, 'o', dict(root=(-88, 0, 16, 0, .32, .42), torso=(0, 0, 0, 0, 0, 0, (.96, .96, .96)), head=(20, 24, 0), armL=(-40, 84, 0), armR=(-70, -80, 0), legL=(-10, 14, 0), legR=(-30, -14, 0))))), rise=(8, .6, 0, seq((0, 'l', dict(root=(0, 0, 0, 0, 0, -1.2), torso=(0, 0, 0, 0, 0, 0, (.8, .8, 1.1)))), (.6, 'o', dict(root=(0, 0, 0, 0, 0, .14), torso=(0, 0, 0, 0, 0, 0, (.92, .92, 1.12)), armL=(-60, 70, 0), armR=(-60, -70, 0))), (.8, 'i', dict(torso=(10, 0, 0, 0, 0, -.05, (1.1, 1.1, .86)))), (1, 'io', B))))
# ---------- 退靈師：重心壓低、幡往前戳，另一手把靈體往回拖 ----------
def exorcist():
    B = dict(torso=(12, 0, -8), head=(-6, 0, 8), armL=(-66, 14, 0), armR=(6, 0, 0))
    def idle(t): a = sn(t); return out(dict(root=(0, 0, 0, 0, 0, .04 + .04 * a), torso=(12 + 3 * a, 0, -8 + 5 * sn(t, 1, .1)), head=(-6, 0, 8 + 12 * sn(t, 1, .3)), armL=(-66 + 10 * a, 14, 0), armR=(6 + 4 * sn(t, 1, .2), 4 * a, 0)))
    def walk(t): s = sn(t); return out(dict(root=(0, 0, 0, 0, 0, .05 + .04 * abs(s)), hip=(-12, 7 * s, 10 * s), torso=(22, -7 * s, -10 * s), head=(-14, 5 * s, 6 * s), armL=(-50 + 22 * s, 16, 0), armR=(14 - 14 * s, 5 * s, 0, 0, 0, .10 * P(s))))
    w = dict(root=(0, 0, -24, 0, .02, -.12), hip=(12, 0, 0), torso=(-14, 0, -8), head=(4, 0, 28), armL=(-104, -4, 10), armR=(50, -14, 0, 0, -.10, .22))
    ch = seq((0, 'l', B), (.17, 'o', dict(root=(0, 0, 26, 0, .14, .12), torso=(-28, 0, 14), head=(10, 0, -20), armL=(-150, -30, 0), armR=(-20, 12, 0, 0, .05, .50))), (.23, 'l', dict(root=(0, 0, 28, 0, .15, .13), torso=(-30, 0, 14), head=(10, 0, -20), armL=(-154, -30, 0), armR=(-22, 12, 0, 0, .05, .52))), (.31, 'i', w), (.84, 'l', {**w, 'torso': (-30, 0, -14), 'root': (0, 0, -40, 0, .20, -.12)}), (.92, 'i', dict(root=(-10, 0, -56, 0, .36, -.02), torso=(-38, 0, -34), head=(16, 0, 60), armL=(-30, 40, 0), armR=(-10, 8, 0, 0, .06, .50))), (1, 'io', B))
    pull = lambda t: P(sn(t, 5)) * (.34 < t < .86)
    return dict(idle=(10, 2.2, 1, idle), walk=(12, 1.0, 1, walk), atk=(24, 1.8, 0, plus(ch, lambda t: dict(armL=(38 * pull(t), 10 * pull(t), 0), torso=(-9 * pull(t), 0, -6 * pull(t)), root=(0, 0, 0, 0, .05 * pull(t), 0), armR=(3 * sn(t, 14) * (.26 < t < .86), 0, 0)))), hit=(6, .32, 0, hurt(B)), die=(10, .62, 0, death(B, -1)), rise=(8, .6, 0, seq((0, 'l', dict(root=(0, 0, 120, 0, 0, -1.8), armL=(-160, 0, 0))), (.7, 'o', dict(root=(0, 0, 0, 0, 0, .14), torso=(-12, 0, 0), armL=(-70, 50, 0), armR=(-10, 0, 0))), (1, 'io', B))))
ALL = dict(grunt=grunt, umbra=grunt, oxhead=grunt, shield=shield, caster=caster, assassin=assassin, bomber=bomber, exorcist=exorcist)
