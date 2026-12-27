# 距離場雕塑：高模用距離函式堆出來（平滑相接、挖、刻、位移），再減面、展 UV、把法線／遮蔽／裂縫／發光烘進貼圖。
# 座標：Blender 慣例，Z 向上，面向 -Y，腳底 z=0。所有函式吃 (N,3) float32。
import math, numpy as np
from numba import njit
from scipy import ndimage as ND
from lib import P as PALETTE, REG, mix, hexc, Mesh
TAU = math.tau
F32 = np.float32
GC = dict(flame=.035, paper=.18, talisman=.18)   # 光滑通道兼存材質類別，對應 src/render/baked.js
# ---------- 雜訊 ----------
@njit(fastmath=True, cache=True)
def _h(x, y, z, s):
    n = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffffff) / 16777215.0
@njit(fastmath=True, cache=True)
def _vn(P, f, s):
    n = P.shape[0]; o = np.empty(n, np.float32)
    for i in range(n):
        x, y, z = P[i, 0] * f + 100., P[i, 1] * f + 100., P[i, 2] * f + 100.; a, b, c = int(math.floor(x)), int(math.floor(y)), int(math.floor(z)); u, v, w = x - a, y - b, z - c; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); r = 0.
        for dz in range(2):
            wz = w if dz else 1 - w
            for dy in range(2):
                wy = v if dy else 1 - v; r += wz * wy * ((1 - u) * _h(a, b + dy, c + dz, s) + u * _h(a + 1, b + dy, c + dz, s))
        o[i] = r
    return o
def noise(P, f=4., oct=3, seed=0, st=(1, 1, 1)):
    P = np.asarray(P, F32) * np.array(st, F32); o = 0; a = 1; t = 0
    for k in range(oct): o = o + a * _vn(P, f * 2 ** k, seed + k * 17); t += a; a *= .5
    return o / t
@njit(fastmath=True, cache=True)
def _vor(P, f, s):
    n = P.shape[0]; o = np.empty((n, 3), np.float32)
    for i in range(n):
        x, y, z = P[i, 0] * f + 100., P[i, 1] * f + 100., P[i, 2] * f + 100.; a, b, c = int(math.floor(x)), int(math.floor(y)), int(math.floor(z)); d1 = 9.; d2 = 9.; q = 0.
        for dz in range(-1, 2):
            for dy in range(-1, 2):
                for dx in range(-1, 2):
                    A, B, C = a + dx, b + dy, c + dz; ex = A + _h(A, B, C, s) - x; ey = B + _h(A, B, C, s + 1) - y; ez = C + _h(A, B, C, s + 2) - z; d = ex * ex + ey * ey + ez * ez
                    if d < d1: d2 = d1; d1 = d; q = _h(A, B, C, s + 3)
                    elif d < d2: d2 = d
        o[i, 0] = math.sqrt(d1); o[i, 1] = math.sqrt(d2); o[i, 2] = q
    return o
def vor(P, f=4., seed=0): return _vor(np.asarray(P, F32), f, seed)   # F1, F2, 每格亂數
def warp(P, amt, f, seed=0): return np.asarray(P, F32) + amt * (np.stack([noise(P, f, 2, seed + k * 31) for k in range(3)], 1) - .5).astype(F32)
def cl(x, a=0., b=1.): return np.clip(x, a, b)
def ss(a, b, x): t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a * (1 - t) + b * t
def crack(P, f, w, seed=0, wa=.10): q = vor(warp(P, wa, 5, seed), f, seed); return 1 - ss(0, w * f, q[:, 1] - q[:, 0])
def rot(rx=0, ry=0, rz=0):
    a, b, c = (math.radians(v) for v in (rx, ry, rz)); X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]); Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]]); return (Z @ Y @ X).astype(F32)
# ---------- 基本形 ----------
@njit(fastmath=True, cache=True)
def _curve(P, A, R, S, U, fl):
    # A:(m,3) 折線點 R:(m,) 半徑 S,U:(m,3) 截面兩軸 fl: 截面壓扁
    n = P.shape[0]; m = A.shape[0]; o = np.empty((n, 2), np.float32)
    for i in range(n):
        bd = 1e9; bt = 0.
        for j in range(m - 1):
            ax, ay, az = A[j]; dx = A[j + 1, 0] - ax; dy = A[j + 1, 1] - ay; dz = A[j + 1, 2] - az; px = P[i, 0] - ax; py = P[i, 1] - ay; pz = P[i, 2] - az; l = dx * dx + dy * dy + dz * dz + 1e-12; t = (px * dx + py * dy + pz * dz) / l; t = 0. if t < 0. else 1. if t > 1. else t
            r = R[j] + (R[j + 1] - R[j]) * t; qx = px - dx * t; qy = py - dy * t; qz = pz - dz * t
            if fl == 1.: d = math.sqrt(qx * qx + qy * qy + qz * qz) - r
            else:
                sx = S[j, 0] + (S[j + 1, 0] - S[j, 0]) * t; sy = S[j, 1] + (S[j + 1, 1] - S[j, 1]) * t; sz = S[j, 2] + (S[j + 1, 2] - S[j, 2]) * t; ux = U[j, 0] + (U[j + 1, 0] - U[j, 0]) * t; uy = U[j, 1] + (U[j + 1, 1] - U[j, 1]) * t; uz = U[j, 2] + (U[j + 1, 2] - U[j, 2]) * t
                a = qx * sx + qy * sy + qz * sz; b = qx * ux + qy * uy + qz * uz; e2 = max(0., qx * qx + qy * qy + qz * qz - a * a - b * b); r = max(r, 1e-4); k0 = math.sqrt((a / r) ** 2 + (b / (r * fl)) ** 2 + e2 / (r * r)); k1 = math.sqrt((a / (r * r)) ** 2 + (b / (r * r * fl * fl)) ** 2 + e2 / (r ** 4)) + 1e-9; d = k0 * (k0 - 1.) / k1
            if d < bd: bd = d; bt = (j + t) / (m - 1)
        o[i, 0] = bd; o[i, 1] = bt
    return o
@njit(fastmath=True, cache=True)
def _poly(X, Y, V):
    n = X.shape[0]; m = V.shape[0]; o = np.empty(n, np.float32)
    for i in range(n):
        x = X[i]; y = Y[i]; d = 1e9; s = 1.; j = m - 1
        for k in range(m):
            ex = V[j, 0] - V[k, 0]; ey = V[j, 1] - V[k, 1]; wx = x - V[k, 0]; wy = y - V[k, 1]; t = (wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12); t = 0. if t < 0 else 1. if t > 1 else t; bx = wx - ex * t; by = wy - ey * t; d = min(d, bx * bx + by * by); c1 = y >= V[k, 1]; c2 = y < V[j, 1]; c3 = ex * wy > ey * wx
            if (c1 and c2 and c3) or (not c1 and not c2 and not c3): s = -s
            j = k
        o[i] = s * math.sqrt(d)
    return o
def catmull(pts, n=None):
    p = np.array(pts, float); m = len(p); n = n or (m - 1) * 5; o = []
    for q in np.linspace(0, m - 1, n + 1):
        i = min(int(q), m - 2); t = q - i; a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(m - 1, i + 2)]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o)
def frames(A, up):
    T = np.gradient(A, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; S = np.cross(T, np.array(up, float)); bad = np.linalg.norm(S, axis=1) < 1e-3; S[bad] = np.cross(T[bad], [0, 1, .01]); S /= np.linalg.norm(S, axis=1, keepdims=True) + 1e-9
    for i in range(1, len(S)):
        if S[i] @ S[i - 1] < 0: S[i] = -S[i]
    U = np.cross(S, T); return S.astype(F32), U.astype(F32)
class Prim:
    def __init__(s, fn, lo, hi, op, k, mat, bone, flut, kc, sym, disp, tag): s.fn = fn; s.lo = np.array(lo, F32); s.hi = np.array(hi, F32); s.op = op; s.k = k; s.mat = mat; s.bone = bone; s.flut = flut; s.kc = kc; s.sym = sym; s.disp = disp; s.tag = tag; s.t = None
class Sculpt:
    """mats: {名稱: fn(P,N,ao,cav)->dict(rgb, glow, gloss, h, reg)}"""
    def __init__(s, seed=1, res=.009): s.pr = []; s.seed = seed; s.res = res; s.mats = {}; s.x = Mesh(seed); s.bone_fn = None; s.post = None; s.dens = None; s.cur = 0; s.lw = {}; s.paint = []   # paint: [(頂點範圍, fn(P,N,U,ao)->dict)] 薄片零件的專用貼圖
    def add(s, fn, lo, hi, op='u', k=.03, mat='stone', bone='body', flut=0., kc=.012, sym=False, disp=None, tag=None):
        """sym: 左右鏡射（bone 可給 (左,右)）；disp(P,t)->位移量，正值長出來"""
        p = Prim(fn, lo, hi, op, k, mat, bone, flut, kc, sym, disp, tag); p.lay = s.cur; s.pr.append(p); return p   # s.cur：層。不同層各自成網格，互不相連（會分開動或脫落的零件）
    def ell(s, c, r, R=None, **k):
        c = np.array(c, F32); r = np.array(r if np.ndim(r) else (r,) * 3, F32); M = None if R is None else np.asarray(R, F32); e = float(max(r))
        ext = r if M is None else np.sqrt((M ** 2) @ (r ** 2))
        def f(P):
            Q = P - c; Q = Q if M is None else Q @ M; a = np.sqrt(((Q / r) ** 2).sum(1)); b = np.sqrt(((Q / (r * r)) ** 2).sum(1)) + 1e-9; return np.where(a < 1e-4, -min(r), a * (a - 1) / b).astype(F32)
        return s.add(f, c - ext, c + ext, **k)
    def curve(s, pts, rad, flat=1., up=(0, 0, 1), n=None, smooth=True, **k):
        """平滑折線管；rad 為常數、列表（沿線內插）或 fn(t)；flat<1 壓扁成帶狀"""
        A = catmull(pts, n) if smooth and len(pts) > 2 else np.array(pts, float); t = np.linspace(0, 1, len(A)); r = np.array([rad(x) for x in t]) if callable(rad) else np.interp(t, np.linspace(0, 1, len(rad)), rad) if np.ndim(rad) else np.full(len(A), rad); S, U = frames(A, up); A = A.astype(F32); r = r.astype(F32); h = float(r.max()); hold = {}
        def f(P): o = _curve(P, A, r, S, U, float(flat)); hold['t'] = o[:, 1]; return o[:, 0]
        p = s.add(f, A.min(0) - h, A.max(0) + h, **k); p.t = hold; return p
    def box(s, c, size, R=None, r=.01, taper=0., **k):
        c = np.array(c, F32); b = np.array(size, F32) / 2; M = None if R is None else np.asarray(R, F32); ext = b if M is None else np.abs(M) @ b
        def f(P):
            Q = P - c; Q = Q if M is None else Q @ M
            if taper: g = 1 - taper * (Q[:, 2] / b[2] * .5 + .5); Q = np.stack([Q[:, 0] / g, Q[:, 1] / g, Q[:, 2]], 1)
            q = np.abs(Q) - (b - r); return (np.sqrt((np.maximum(q, 0) ** 2).sum(1)) + np.minimum(q.max(1), 0) - r).astype(F32) * (1 - .4 * abs(taper))
        return s.add(f, c - ext * 1.05, c + ext * 1.05, **k)
    def rev(s, prof, c=(0, 0, 0), R=None, warpf=None, r=.0, **k):
        """旋轉體：prof 為封閉多邊形 [(半徑,高)...]，自動補軸線。warpf(P)->P 先扭曲空間"""
        V = np.array([(0, prof[0][1])] + list(prof) + [(0, prof[-1][1])], F32); c = np.array(c, F32); M = None if R is None else np.asarray(R, F32); e = float(max(abs(V[:, 0]).max(), abs(V[:, 1]).max())) + r + (.05 if warpf else 0); z0, z1 = V[:, 1].min(), V[:, 1].max(); rm = V[:, 0].max() + r + (.05 if warpf else 0); lo, hi = (np.array([-rm, -rm, z0 - r - .03]), np.array([rm, rm, z1 + r + .03])) if M is None else (np.full(3, -e * 1.42), np.full(3, e * 1.42))
        def f(P):
            Q = P - c; Q = Q if M is None else Q @ M; Q = Q if warpf is None else warpf(Q); return _poly(np.hypot(Q[:, 0], Q[:, 1]).astype(F32), Q[:, 2].astype(F32), V) - F32(r)
        return s.add(f, c + lo, c + hi, **k)
    def ext(s, poly, th, c, R, r=.006, bend=0., warpf=None, **k):
        """平面輪廓擠出：poly 在局部 xy，厚度沿局部 z；bend 沿 x 彎（z += bend*x²）"""
        V = np.array(poly, F32); c = np.array(c, F32); M = np.asarray(R, F32); rr = np.abs(V).max(0); b = np.array([rr[0], rr[1], th / 2 + abs(bend) * rr[0] ** 2 + .01]) + r; ex = np.abs(M) @ b
        def f(P):
            Q = (P - c) @ M; Q = Q if warpf is None else warpf(Q); z = Q[:, 2] - bend * Q[:, 0] ** 2; d = _poly(Q[:, 0].astype(F32), Q[:, 1].astype(F32), V) + r; w = np.abs(z) - th / 2 + r; return (np.minimum(np.maximum(d, w), 0) + np.hypot(np.maximum(d, 0), np.maximum(w, 0)) - r).astype(F32)
        return s.add(f, c - ex, c + ex, **k)
    def spiral(s, c, r0, turns, w, R, a0=0., rise=.0, flat=1., n=26, tail=None, **k):
        """捲雲紋：由外往內捲的管。tail=(dx,dy) 起點往外拖一段"""
        R = np.asarray(R, float); pts = []
        if tail: pts += [np.array([math.cos(a0) * r0 + tail[0] * q, math.sin(a0) * r0 + tail[1] * q, 0]) for q in (1, .5)]
        for j in range(n + 1): t = j / n; a = a0 + t * turns * TAU; q = r0 * (1 - .86 * t ** .85); pts.append(np.array([math.cos(a) * q, math.sin(a) * q, rise * math.sin(t * math.pi * .5)]))
        A = np.array(pts) @ R.T + np.array(c); return s.curve(A, (lambda t: w * (.35 + .75 * math.sin(math.pi * min(1, t * .92 + .10)) ** .6)) if not callable(w) else w, flat, up=R[:, 2], smooth=False, **k)
    # ---------- 取值 ----------
    def _one(s, p, P):
        Q = np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1) if p.sym else P; d = p.fn(Q)
        if p.disp is not None: d = d - np.asarray(p.disp(P, p.t['t'] if p.t else None), F32)
        return d
    def _bb(s, p):
        m = max(p.k, .02) + .03; lo = p.lo - m; hi = p.hi + m
        if p.sym: h = max(abs(lo[0]), abs(hi[0])); lo = lo.copy(); hi = hi.copy(); lo[0] = -h; hi[0] = h
        return lo, hi
    def field(s, P, full=False, lay=None):
        P = np.asarray(P, F32); n = len(P); D = np.full(n, 1., F32); mn = list(s.mats); bn = s.bones
        if full: W = np.zeros((n, len(mn)), F32); B = np.full((n, len(bn)), 1e-9, F32); FL = np.zeros(n, F32); TT = np.zeros(n, F32)
        for p in s.pr:
            lo, hi = s._bb(p); I = np.flatnonzero(((P >= lo) & (P <= hi)).all(1))
            if lay is not None: I = I[np.broadcast_to(lay, n)[I] == p.lay]
            if not len(I): continue
            Q = P[I]; d = s._one(p, Q); a = D[I]; k = p.k
            if p.op == 'u':
                h = np.maximum(k - np.abs(a - d), 0) / k; D[I] = np.minimum(a, d) - h * h * k * .25
                if full:
                    t = ss(-p.kc, p.kc, a - d); W[I] *= (1 - t)[:, None]; W[I, mn.index(p.mat)] += t; fl = p.flut(Q, p.t['t'] if p.t else None) if callable(p.flut) else p.flut; FL[I] = FL[I] * (1 - t) + fl * t
                    if p.t: TT[I] = TT[I] * (1 - t) + p.t['t'] * t
                    e = np.exp(-np.maximum(d, 0) / .022)
                    if callable(p.bone):
                        for b, w in p.bone(Q).items(): B[I, bn.index(b)] = np.maximum(B[I, bn.index(b)], e * w)
                    elif isinstance(p.bone, tuple):
                        r = ss(-.03, .03, Q[:, 0]); B[I, bn.index(p.bone[0])] = np.maximum(B[I, bn.index(p.bone[0])], e * (1 - r)); B[I, bn.index(p.bone[1])] = np.maximum(B[I, bn.index(p.bone[1])], e * r)
                    else: B[I, bn.index(p.bone)] = np.maximum(B[I, bn.index(p.bone)], e)
            else:   # 挖掉
                d = -d; h = np.maximum(k - np.abs(a - d), 0) / k; D[I] = np.maximum(a, d) + h * h * k * .25
                if full and p.mat: t = ss(-p.kc * 1.5, p.kc * .5, d - a); W[I] *= (1 - t)[:, None]; W[I, mn.index(p.mat)] += t
        if not full: return D
        W /= W.sum(1, keepdims=True) + 1e-6; return D, W, B, FL, TT
    @property
    def bones(s):
        o = []
        for p in s.pr:
            if p.op != 'u': continue
            for b in ([p.bone] if isinstance(p.bone, str) else p.bone if isinstance(p.bone, tuple) else p.bones if hasattr(p, 'bones') else list(p.bone(np.zeros((1, 3), F32)).keys())):
                if b not in o: o.append(b)
        return o
    def grid(s):
        us = [s._bb(p) for p in s.pr if p.op == 'u']; lo = np.min([a for a, _ in us], 0) + .02; hi = np.max([b for _, b in us], 0) - .02; r = s.res; n = np.ceil((hi - lo) / r).astype(int) + 1; ax = [(lo[i] + np.arange(n[i]) * r).astype(F32) for i in range(3)]; s.DL = []; A = np.full(n, 1., F32)
        for l in sorted({p.lay for p in s.pr}):
            b0 = [s._bb(p) for p in s.pr if p.op == 'u' and p.lay == l]; o0 = np.maximum(0, ((np.min([a for a, _ in b0], 0) - lo) / r).astype(int)); o1 = np.minimum(n, ((np.max([b for _, b in b0], 0) - lo) / r).astype(int) + 2); D = np.full(o1 - o0, 1., F32)
            for p in s.pr:
                if p.lay != l: continue
                a, b = s._bb(p); g0 = [min(o1[i], max(o0[i], int(max(0, (a[i] - lo[i]) / r)))) for i in range(3)]; g1 = [max(g0[i], min(o1[i], int((b[i] - lo[i]) / r) + 2)) for i in range(3)]; sl = tuple(slice(g0[i] - o0[i], g1[i] - o0[i]) for i in range(3)); sub = D[sl]
                if sub.size == 0: continue
                G = np.stack(np.meshgrid(*[ax[i][g0[i]:g1[i]] for i in range(3)], indexing='ij'), -1).reshape(-1, 3); d = s._one(p, G).reshape(sub.shape); k = p.k
                if p.op == 'u': h = np.maximum(k - np.abs(sub - d), 0) / k; D[sl] = np.minimum(sub, d) - h * h * k * .25
                else: d = -d; h = np.maximum(k - np.abs(sub - d), 0) / k; D[sl] = np.maximum(sub, d) + h * h * k * .25
            s.DL.append((l, o0, D)); sl = tuple(slice(o0[i], o1[i]) for i in range(3)); A[sl] = np.minimum(A[sl], D)
        s.lo = lo.astype(F32); ins = A < 0; s.E = (ND.distance_transform_edt(~ins) - ND.distance_transform_edt(ins)).astype(F32) * r
    def sampleE(s, P): q = ((P - s.lo) / s.res).T; return ND.map_coordinates(s.E, q, order=1, mode='nearest')
    def grad(s, P, e=.0022, lay=None):
        g = np.zeros_like(P)
        for k in ((1, -1, -1), (-1, -1, 1), (-1, 1, -1), (1, 1, 1)): k = np.array(k, F32); g += k * s.field(P + k * F32(e), lay=lay)[:, None]
        return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)

# ---------- 低模 ----------
def vnormals(V, F):
    n = np.zeros_like(V); a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; fn = np.cross(b - a, c - a)
    for i in range(3):   # 角度加權
        p, q, r = V[F[:, i]], V[F[:, (i + 1) % 3]], V[F[:, (i + 2) % 3]]; u, v = q - p, r - p; an = np.arccos(np.clip((u * v).sum(1) / (np.linalg.norm(u, axis=1) * np.linalg.norm(v, axis=1) + 1e-12), -1, 1)); np.add.at(n, F[:, i], fn / (np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12) * an[:, None])
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def lowpoly(s, tris):
    """每層各自網格化、按面積分配面數；回傳 頂點、面、頂點所屬層"""
    from skimage.measure import marching_cubes; import fast_simplification as FS
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as CC
    s.grid(); raw = []
    for l, o0, D in s.DL:
        V, F, _, _ = marching_cubes(np.pad(D, 1, constant_values=1.), 0.); V = (V - 1 + o0) * s.res + s.lo
        n = len(V); g = coo_matrix((np.ones(len(F) * 3), (F.ravel(), F[:, [1, 2, 0]].ravel())), (n, n)); _, lb = CC(g, False); cnt = np.bincount(lb[F[:, 0]], minlength=lb.max() + 1); F = F[cnt[lb[F[:, 0]]] > 60]; raw.append((l, V.astype(F32), F))   # 丟掉碎屑
    s.DL = None; w = np.array([len(F) * s.lw.get(l, 1.) for l, _, F in raw]); w = w / w.sum(); s.hi_n = sum(len(F) for _, _, F in raw); VS, FS_, LS, nb = [], [], [], 0
    for (l, V, F), q in zip(raw, w):
        tg = max(40, int(tris * q)); W = s.dens(V).astype(F32) if s.dens is not None else V   # 重要的地方（臉）先放大再減面，留下比較多面
        pts, fs, col = FS.simplify(W, F.astype(np.int32), target_count=tg, agg=5, return_collapses=True)
        for ag in (7, 9, 11):
            if len(fs) > tg * 1.01: pts, fs = FS.simplify(np.asarray(pts, F32), np.asarray(fs, np.int32), target_count=tg, agg=ag)
        if s.dens is not None: # 用最近點對回原座標
            from scipy.spatial import cKDTree; _, ix = cKDTree(W).query(pts); pts = V[ix]
        V = np.asarray(pts, F32); F = np.asarray(fs); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        if (c * V[F[:, 0]]).sum() < 0: F = F[:, ::-1]
        for _ in range(3): d = s.field(V, lay=l); g = s.grad(V, .004, l); V = V - g * np.clip(d, -.012, .012)[:, None] * .8
        VS.append(V); FS_.append(F + nb); LS.append(np.full(len(V), l)); nb += len(V)
    return np.concatenate(VS), np.concatenate(FS_), np.concatenate(LS)
@njit(cache=True)
def _raster(uv, F, N):
    tri = np.full((N, N), -1, np.int32); ba = np.zeros((N, N, 3), np.float32)
    for f in range(F.shape[0]):
        ax, ay = uv[F[f, 0]]; bx, by = uv[F[f, 1]]; cx, cy = uv[F[f, 2]]; ax *= N; ay *= N; bx *= N; by *= N; cx *= N; cy *= N; d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(d) < 1e-9: continue
        x0 = max(0, int(min(ax, bx, cx)) - 1); x1 = min(N - 1, int(max(ax, bx, cx)) + 1); y0 = max(0, int(min(ay, by, cy)) - 1); y1 = min(N - 1, int(max(ay, by, cy)) + 1)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px = x + .5; py = y + .5; w1 = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / d; w2 = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / d; w0 = 1 - w1 - w2; m = min(w0, w1, w2); e = -.75 / max(1., math.sqrt(abs(d)))
                if m >= -1e-6 or (tri[y, x] < 0 and m > e): tri[y, x] = f; ba[y, x, 0] = w0; ba[y, x, 1] = w1; ba[y, x, 2] = w2
    return tri, ba
_atl = None
def atlas():
    global _atl
    if _atl is None: from PIL import Image; _atl = np.asarray(Image.open('.tmp/atlas.png').convert('RGB'), F32) / 255.
    return _atl

def bake(s, name, tris, size, rig, out_dir='.tmp/parts', ss_=2, pad=3):
    """回傳與 export.finalize 相同欄位的低模，並寫出貼圖 {name}.webp：六格橫排 [底色RGB][法線x][法線y][AO][發光][光滑]"""
    import xatlas, export as X; from PIL import Image
    ex = X.finalize(s.x) if s.x.f else None; ne = len(ex['idx']) // 3 if ex else 0
    V, F, LY = lowpoly(s, tris - ne) if s.pr else (np.zeros((0, 3), F32), np.zeros((0, 3), int), np.zeros(0, int)); Nn = vnormals(V, F) if len(V) else V; ns = len(V); fs = len(F)
    if ex: EV = np.array([list(p) for p in ex['pos']], F32); EN = np.array([list(p) for p in ex['nor']], F32); EF = np.array(ex['idx'], int).reshape(-1, 3); V = np.concatenate([V, EV]); Nn = np.concatenate([Nn, EN]); F = np.concatenate([F, EF + ns])
    at = xatlas.Atlas(); q = V.copy(); f0 = F
    if s.dens is not None: q = s.dens(V).astype(F32)
    for r_, k_ in getattr(s, 'uvk', []):   # 大片素色（斗篷裡）少用一點貼圖
        hit = np.isin(np.array(ex['src']), np.fromiter(r_, int)); q[ns:][hit] *= k_
    at.add_mesh(q, F.astype(np.uint32), Nn.astype(F32)); co = xatlas.ChartOptions(); co.max_iterations = 3; co.normal_deviation_weight = 1.6; co.max_cost = 3.; po = xatlas.PackOptions(); po.resolution = size; po.padding = pad; po.bilinear = True; po.bruteForce = True; at.generate(co, po)
    vm, fi, uv = at[0]; w = h = 1   # 打包結果常常不是正方形；直接拉滿，不浪費那兩三成
    uv = uv.astype(F32); src = np.asarray(vm, int); fi = np.asarray(fi, int); V = V[src]; Nn = Nn[src]
    isS = src < ns; M = size * ss_; tri, ba = _raster(uv, fi, M); yy, xx = np.nonzero(tri >= 0); T = tri[yy, xx]; bb = ba[yy, xx]; ft = fi[T]
    pt = lambda A: (A[ft] * bb[..., None]).sum(1); Pp = pt(V).astype(F32); Ng = pt(Nn); Ng = (Ng / (np.linalg.norm(Ng, axis=1, keepdims=True) + 1e-9)).astype(F32); n = len(Pp); sd = isS[fi[T][:, 0]]
    rgb = np.zeros((n, 3), F32); glow = np.zeros(n, F32); gloss = np.zeros(n, F32); ao = np.ones(n, F32); Nh = Ng.copy()
    I = np.flatnonzero(sd)
    if len(I):
        P = Pp[I].copy(); G = Ng[I]; P0 = P.copy(); ly = LY[src[ft[I, 0]]]
        for k in range(5): d = s.field(P, lay=ly); P = P - G * np.clip(d, -.02, .02)[:, None] * .9; P = P0 + np.clip(P - P0, -.07, .07)
        Nx = s.grad(P, lay=ly); bad = (Nx * G).sum(1) < .05; Nx[bad] = G[bad]
        ref = np.where(np.abs(Nx[:, 2:3]) < .9, np.array([[0, 0, 1]], F32), np.array([[1, 0, 0]], F32)); Tt = np.cross(ref, Nx); Tt /= np.linalg.norm(Tt, axis=1, keepdims=True) + 1e-9; Bt = np.cross(Nx, Tt)
        occ = 0; tw = 0
        for a in range(9):   # 半球遮蔽：直接讀距離場
            if a: an = a * TAU / 8; dr = Nx * .55 + (Tt * math.cos(an) + Bt * math.sin(an)) * .83
            else: dr = Nx
            for hh, ww in ((.03, .30), (.07, .30), (.14, .25), (.26, .15)): q = P + dr * hh; dd = np.minimum(s.sampleE(q), q[:, 2] + .01); occ = occ + ww * np.clip(1 - dd / (hh * (.95 if a == 0 else .62)), 0, 1); tw += ww
        A = np.clip(1 - 1.25 * occ / tw, 0, 1); cav = 0
        for a in range(6): an = a * TAU / 6; cav = cav + s.sampleE(P + (Tt * math.cos(an) + Bt * math.sin(an)) * .02)
        cav = cav / 6 / .02; cav = np.clip(cav * 1.6, -1, 1)   # >0 凸稜，<0 凹溝
        _, W, _, _, TT = s.field(P, True, ly); eps = F32(.0024); H = [0, 0, 0]
        for mi, mn in enumerate(s.mats):
            J = np.flatnonzero(W[:, mi] > .004)
            if not len(J): continue
            fn = s.mats[mn]; o = fn(P[J], Nx[J], A[J], cav[J], TT[J]); wt = W[J, mi]; rgb[I[J]] += np.broadcast_to(np.asarray(o['rgb'], F32), (len(J), 3)) * wt[:, None]; glow[I[J]] += np.broadcast_to(o.get('glow', 0.), len(J)) * wt; gc = GC.get(getattr(fn, 'reg', 'plain')); gloss[I[J]] += (gc if gc else np.broadcast_to(.3 + .7 * np.asarray(o.get('gloss', .2)), len(J))) * wt
            if 'h' in o:
                for z, off in enumerate((None, Tt, Bt)):
                    q = o['h'] if off is None else fn(P[J] + off[J] * eps, Nx[J], A[J], cav[J], TT[J])['h']
                    if np.isscalar(H[z]): H[z] = np.zeros(len(I), F32)
                    H[z][J] += q * wt
        if not np.isscalar(H[0]): Nx = Nx - Tt * ((H[1] - H[0]) / eps)[:, None] - Bt * ((H[2] - H[0]) / eps)[:, None]; Nx /= np.linalg.norm(Nx, axis=1, keepdims=True) + 1e-9
        ao[I] = A; Nh[I] = Nx
    I = np.flatnonzero(~sd)
    if len(I):   # 薄片零件：由共用圖集取材質
        at_ = atlas(); eu = np.array([[u[0], u[1]] for u in ex['uv']], F32); er = np.array([u[2] for u in ex['uv']]); es = np.array(ex['src']); ec = np.array(s.x.col, F32)[es]; eg = np.array(s.x.glow, F32)[es]; ea = np.array(ex['ao'], F32); c = src[ft[I]] - ns; b = bb[I]
        U = (eu[c] * b[..., None]).sum(1); R = er[c[:, 0]]
        def smp(U): u = np.clip(U[:, 0], 0, 1) * .95 + .025; v = 1 - (np.clip(U[:, 1], 0, 1) * .95 + .025); px = ((R % 4) + u) / 4 * 1024 - .5; py = ((R // 4) + v) / 4 * 1024 - .5; return np.stack([ND.map_coordinates(at_[..., k], [py, px], order=1, mode='nearest') for k in range(3)], 1)
        a = smp(U); C = (ec[c] * b[..., None]).sum(1); g = (eg[c] * b).sum(1); rgb[I] = C * (.30 + 1.05 * a[:, :1]); paper = (R == 0) | (R == 6); glow[I] = np.where(paper, g * (.62 + .6 * a[:, 1]), g * (.25 + .95 * a[:, 1])); gloss[I] = np.where(R == 6, .035, np.where((R == 0) | (R == 9), .18, np.where(R == 7, .86, np.where(R == 11, .72, .45)))); ao[I] = np.clip((ea[c] * b).sum(1), 0, 1); own = np.full(len(s.x.v), -1)
        for i, (rg_, _) in enumerate(s.paint): own[list(rg_)] = i
        own = own[es[c[:, 0]]]; HP = np.zeros((3, len(I)), F32); du = F32(.006)
        for i, (_, fn) in enumerate(s.paint):
            J = np.flatnonzero(own == i)
            if not len(J): continue
            K = I[J]; o = fn(Pp[K], Ng[K], U[J], ao[K]); rgb[K] = o['rgb']; glow[K] = o.get('glow', 0.); gloss[K] = .3 + .7 * np.asarray(o.get('gloss', .2)); HP[0, J] = o['h']
            for z, off in ((1, (du, 0)), (2, (0, du))): HP[z, J] = fn(Pp[K], Ng[K], U[J] + np.array([off], F32), ao[K])['h']
        # 凹凸：沿貼圖兩軸取高度差
        tri3 = V[ft[I]]; e1 = tri3[:, 1] - tri3[:, 0]; e2 = tri3[:, 2] - tri3[:, 0]; u3 = eu[c]; d1 = u3[:, 1] - u3[:, 0]; d2 = u3[:, 2] - u3[:, 0]; dt = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; ok = np.abs(dt) > 1e-7; dt = np.where(ok, dt, 1); Pu = (e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / dt[:, None]; Pv = (e2 * d1[:, 0:1] - e1 * d2[:, 0:1]) / dt[:, None]; lu = np.linalg.norm(Pu, axis=1) + 1e-6; lv = np.linalg.norm(Pv, axis=1) + 1e-6; hu = smp(U + np.array([[du, 0]], F32))[:, 2] - a[:, 2]; hv = smp(U + np.array([[0, du]], F32))[:, 2] - a[:, 2]; pt_ = own >= 0; hu = np.where(pt_, (HP[1] - HP[0]) / .012, hu); hv = np.where(pt_, (HP[2] - HP[0]) / .012, hv); g_ = Pu / lu[:, None] * (hu * .012 / (du * lu))[:, None] + Pv / lv[:, None] * (hv * .012 / (du * lv))[:, None]; gl = np.linalg.norm(g_, axis=1, keepdims=True); g_ = g_ / np.maximum(1, gl / .9); q = Nh[I] - np.where(ok[:, None], g_, 0); Nh[I] = q / (np.linalg.norm(q, axis=1, keepdims=True) + 1e-9)
    if s.post: s.post(Pp, Nh, ao, rgb, glow, gloss)
    # 切線空間：和 shader 用同一條公式（由螢幕導數推出的框架）
    tv = V[ft]; tu = uv[ft]; e1 = tv[:, 1] - tv[:, 0]; e2 = tv[:, 2] - tv[:, 0]; d1 = tu[:, 1] - tu[:, 0]; d2 = tu[:, 2] - tu[:, 0]; c1 = np.cross(e2, Ng); c0 = np.cross(Ng, e1); sg = np.sign((np.cross(e1, e2) * Ng).sum(1))[:, None]; Tg = (c1 * d1[:, :1] + c0 * d2[:, :1]) * sg; Bg = (c1 * d1[:, 1:] + c0 * d2[:, 1:]) * sg; sc = 1 / np.sqrt(np.maximum(np.maximum((Tg ** 2).sum(1), (Bg ** 2).sum(1)), 1e-20))[:, None]; Mx = np.stack([Tg * sc, Bg * sc, Ng], 2); dt = np.linalg.det(Mx); Mx[np.abs(dt) < 1e-3] = np.eye(3); nt = np.linalg.solve(Mx, Nh[..., None])[..., 0]; nt[:, 2] = np.maximum(nt[:, 2], .12); nt /= np.linalg.norm(nt, axis=1, keepdims=True) + 1e-9
    enc = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
    ch = np.zeros((M, M, 8), F32); ch[yy, xx] = np.concatenate([enc(np.clip(rgb, 0, 1)), nt[:, :2] * .5 + .5, ao[:, None], np.clip(glow, 0, 1)[:, None], np.clip(gloss, 0, 1)[:, None]], 1)
    hole = tri < 0; ix = ND.distance_transform_edt(hole, return_distances=False, return_indices=True); ch = ch[ix[0], ix[1]]; ch = ch.reshape(size, ss_, size, ss_, 8).mean((1, 3)); im = np.concatenate([ch[..., :3]] + [np.repeat(ch[..., k:k + 1], 3, 2) for k in range(3, 8)], 1); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out_dir}/{name}.webp', quality=84, method=6)
    # 頂點資料
    nv = len(V); bn = rig.names; J = np.zeros((nv, 4), int); Wt = np.zeros((nv, 4)); reg = np.zeros(nv); fl = np.zeros(nv); vc = np.ones((nv, 3)) * .5; vg = np.zeros(nv); va = np.ones(nv); K = np.flatnonzero(isS)
    if len(K):
        _, W, B, FL, _ = s.field(V[K] - Nn[K] * .004, True, LY[src[K]]); lb = s.bones; Bf = np.zeros((len(K), len(bn)))
        for i, b in enumerate(lb): Bf[:, bn.index(b)] = B[:, i]
        if s.bone_fn: Bf = s.bone_fn(V[K], Bf, bn)
        Bf = Bf / Bf.max(1, keepdims=True); Bf[Bf < .06] = 0; o = np.argsort(-Bf, 1)[:, :4]; q = np.take_along_axis(Bf, o, 1); J[K] = o; Wt[K] = q / q.sum(1, keepdims=True); names = list(s.mats); rg = np.array([REG.get(getattr(s.mats[m], 'reg', 'plain'), 15) for m in names]); reg[K] = rg[W.argmax(1)]; fl[K] = FL; A = np.zeros(len(K)); va[K] = 1
    K = np.flatnonzero(~isS)
    if len(K):
        e = src[K] - ns; es = np.array(ex['src'])[e]; reg[K] = np.array([u[2] for u in ex['uv']])[e]; fl[K] = np.array(s.x.flut)[es]
        for a, i in zip(K, es):
            w = sorted(s.x.bw[i].items(), key=lambda t: -t[1])[:4]; t = sum(x for _, x in w)
            for b, (k, x) in enumerate(w): J[a, b] = bn.index(k); Wt[a, b] = x / t
    idx = fi.reshape(-1); print(f'{name:12s} 高模 {getattr(s, "hi_n", 0):6d} 低模 {len(idx) // 3:5d} 頂點 {nv:5d} UV 使用 {(tri >= 0).mean() * 100:.0f}% 薄片 {ne}')
    return dict(pos=V, nor=Nn, uv=uv, idx=idx, J=J, W=Wt, reg=reg, flut=fl)
