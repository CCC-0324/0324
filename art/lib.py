# 造型工具庫：所有零件都由這裡長出來。每個頂點帶骨頭權重、顏色、自發光、AO、飄動量、圖集 UV。
import math, random
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

TAU = math.tau
# 圖集 4x4 格（art/atlas.py 產生）
REG = dict(paper=0, wood=1, stone=2, feather=3, cloth=4, bark=5, flame=6, metal=7, fur=8, talisman=9, moss=10, skin=11, tile=12, rope=13, crack=14, plain=15)

def hexc(h):
    h = h.lstrip('#'); c = np.array([int(h[i:i+2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

P = {k: hexc(v) for k, v in dict(night='#070B14', slate='#1B2735', fog='#2F4560', moon='#C9DAE8', cyan='#3FE0D0', blue='#3A8DFF', frost='#E6FBFF', gold='#FFC24A',
     ink='#120A12', blood='#C4243A', poison='#7A2BD6', lamp='#FF9A3D', paper='#EFE6D2', inkui='#14110F').items()}
def mix(a, b, t): return np.asarray(a) * (1 - t) + np.asarray(b) * t

class Mesh:
    """累積零件。bone 可為名字或 fn(p)->{bone:weight}"""
    def __init__(s, seed=1):
        s.v = []; s.f = []; s.uv = []; s.col = []; s.glow = []; s.flut = []; s.bw = []; s.mat = []; s.sharp = []; s.rng = random.Random(seed); s.seed = seed
    def add(s, verts, faces, uvs=None, col=(1, 1, 1), glow=0.0, flut=0.0, bone='root', region='plain', sharp=35, uvs_face=None, tone=0.0, rep=None):
        """verts: Nx3；faces: 索引；uvs: 每頂點 0..1（區域內）；col/glow/flut 可為常數或 fn(p,uv)；tone: 每頂點明度雜訊"""
        b = len(s.v); r = REG[region]
        for i, p in enumerate(verts):
            p = Vector(p); uv = uvs[i] if uvs is not None else (0.5, 0.5); s.v.append(p)
            c = np.array(col(p, uv) if callable(col) else col, dtype=float)
            if tone: c = c * (1 + tone * noise.noise(p * 3.1 + Vector((s.seed, 0, 0))))
            s.col.append(np.clip(c, 0, 1)); s.glow.append(float(np.clip(glow(p, uv) if callable(glow) else glow, 0, 1)))
            s.flut.append(float(np.clip(flut(p, uv) if callable(flut) else flut, 0, 1)))
            w = bone(p) if callable(bone) else {bone: 1.0}; t = sum(w.values()) or 1; s.bw.append({k: x / t for k, x in w.items() if x > 1e-4}); s.mat.append(r)
        tri = lambda x: 1 - abs((x % 2) - 1)
        for k, f in enumerate(faces):
            q = [uvs_face[k][j] for j in range(len(f))] if uvs_face and uvs_face[k] else [uvs[i] if uvs is not None else (0.5, 0.5) for i in f]
            if rep: q = [(tri(u * rep[0]), tri(v * rep[1])) for u, v in q]
            s.f.append(tuple(b + i for i in f)); s.uv.append(q); s.sharp.append(sharp)
        return range(b, len(s.v))
    def tris(s): return sum(len(f) - 2 for f in s.f)

    # ---- 基本造型 ----
    def lathe(s, prof, seg=12, center=(0, 0, 0), axis='z', wob=0.0, rib=0.0, ribn=0, squash=(1, 1), close=(True, True), arc=TAU, start=0.0, hole=None, fn=None, **k):
        """prof: [(r,h)...]；wob: 半徑雜訊；rib: 竹骨凹凸；hole(u,v)->bool 挖洞；fn(p,u,v)->p 變形"""
        vs = []; uv = []; full = abs(arc - TAU) < 1e-6; cols = seg + 1; n = len(prof); c = Vector(center); off = s.rng.random() * 50
        for j, (r, h) in enumerate(prof):
            for i in range(cols):
                a = start + arc * i / seg; ii = i % seg if full else i; rr = r
                if wob: rr *= 1 + wob * noise.noise(Vector((math.cos(a) * 1.7, math.sin(a) * 1.7, h * 2.3 + off)))
                if rib: rr *= 1 + rib * math.cos((ii / seg) * ribn * TAU)
                p = Vector((math.cos(a) * rr * squash[0], math.sin(a) * rr * squash[1], h))
                if fn: p = Vector(fn(p, i / seg, j / (n - 1)))
                if axis == 'y': p = Vector((p.x, p.z, -p.y))
                elif axis == 'x': p = Vector((p.z, p.x, p.y))
                vs.append(p + c); uv.append((i / seg, j / (n - 1)))
        fs = []
        for j in range(n - 1):
            for i in range(seg):
                if hole and hole((i + .5) / seg, (j + .5) / (n - 1)): continue
                a, b = j * cols + i, j * cols + i + 1; fs.append((a, b, b + cols, a + cols))
        uf = [None] * len(fs); disc = [(.5 + .48 * math.cos(TAU * i / seg), .5 + .48 * math.sin(TAU * i / seg)) for i in range(seg)]
        if full and close[0] and prof[0][0] > 1e-4: fs.append(tuple(reversed(range(0, seg)))); uf.append(disc[::-1])
        if full and close[1] and prof[-1][0] > 1e-4: fs.append(tuple((n - 1) * cols + i for i in range(seg))); uf.append(disc)
        return s.add(vs, fs, uv, uvs_face=uf, **k)
    def tube(s, pts, rad, seg=6, flat=1.0, twist=0.0, cap=True, up=(0, 0, 1), fn=None, **k):
        """沿折線的管，rad 為常數、列表或 fn(t)；flat 壓扁截面"""
        pts = [Vector(p) for p in pts]; n = len(pts); vs = []; uv = []; U = Vector(up)
        for j, p in enumerate(pts):
            t = j / (n - 1); d = (pts[min(n - 1, j + 1)] - pts[max(0, j - 1)]).normalized(); side = d.cross(U)
            if side.length < 1e-3: side = d.cross(Vector((0, 1, 0)))
            side.normalize(); nn = side.cross(d).normalized(); r = rad(t) if callable(rad) else rad[j] if isinstance(rad, (list, tuple)) else rad
            for i in range(seg + 1):
                a = TAU * i / seg + twist * t; q = p + side * math.cos(a) * r + nn * math.sin(a) * r * flat
                vs.append(Vector(fn(q, t, i / seg)) if fn else q); uv.append((i / seg, t))
        c = seg + 1; fs = [(j * c + i, j * c + i + 1, (j + 1) * c + i + 1, (j + 1) * c + i) for j in range(n - 1) for i in range(seg)]
        uf = [None] * len(fs)
        if cap: disc = [(.5 + .3 * math.cos(TAU * i / seg), .5 + .3 * math.sin(TAU * i / seg)) for i in range(seg)]; fs += [tuple(reversed(range(seg))), tuple((n - 1) * c + i for i in range(seg))]; uf += [disc[::-1], disc]
        return s.add(vs, fs, uv, uvs_face=uf, **k)
    def slab(s, size, center=(0, 0, 0), rot=None, bevel=0.12, taper=(1, 1), jitter=0.0, bend=0.0, fn=None, lo=False, **k):
        """倒角板塊：八邊形截面拉伸，上下可收分，頂點可抖動（石、木、瓦）"""
        sx, sy, sz = size; b = min(sx, sy) * bevel; hx, hy = sx / 2, sy / 2
        ring = [(-hx + b, -hy), (hx - b, -hy), (hx, -hy + b), (hx, hy - b), (hx - b, hy), (-hx + b, hy), (-hx, hy - b), (-hx, -hy + b)]
        if lo: ring = [(-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)]
        bz = min(sz * 0.3, b); lv = [(-sz / 2, 0.9, 0.9), (-sz / 2 + bz, 1, 1), (sz / 2 - bz, taper[0], taper[1]), (sz / 2, taper[0] * 0.9, taper[1] * 0.9)]
        if lo: q = 1 - bevel * 1.4; lv = [(-sz / 2, 1, 1), (sz / 2 - max(bz, sz * .2), taper[0], taper[1]), (sz / 2, taper[0] * q, taper[1] * q)]
        vs = []; uv = []; n = len(ring); L = len(lv) - 1
        for li, (z, tx, ty) in enumerate(lv):
            for i in range(n + 1):
                x, y = ring[i % n]; vs.append(Vector((x * tx, y * ty, z))); uv.append((i / n, li / L))
        c = n + 1; fs = [(j * c + i, j * c + i + 1, (j + 1) * c + i + 1, (j + 1) * c + i) for j in range(L) for i in range(n)]; fs += [tuple(reversed(range(n))), tuple(L * c + i for i in range(n))]
        jr = [Vector((s.rng.uniform(-1, 1), s.rng.uniform(-1, 1), s.rng.uniform(-1, 1))) * jitter for _ in range(n * (L + 1))]
        out = []
        for idx, p in enumerate(vs):
            j, i = divmod(idx, c); p = p + jr[j * n + i % n]
            if bend: p.y += bend * (p.x / hx) ** 2
            if fn: p = Vector(fn(p))
            if rot is not None: p = rot @ p
            out.append(p + Vector(center))
        M = max(sx, sy, sz); uf = []; ou, ov = s.rng.random(), s.rng.random()   # 每塊貼圖密度一致，位置錯開
        for f in fs[:-2]:
            a0, b0, c0, d0 = (vs[i] for i in f); w = min(1, max((b0 - a0).length, (c0 - d0).length) / M); h = min(1, max((d0 - a0).length, (c0 - b0).length) / M); u0 = (ou * 7.3 + f[0] * .37) % 1 * (1 - w); v0 = min(1 - h, max(0, (a0.z + sz / 2) / M * .98 + ov * max(0, 1 - sz / M))); uf.append([(u0, v0), (u0 + w, v0), (u0 + w, v0 + h), (u0, v0 + h)])
        for f in fs[-2:]: uf.append([(min(1, max(0, vs[i].x / M + .5)), min(1, max(0, vs[i].y / M + .5))) for i in f])
        return s.add(out, fs, uv, uvs_face=uf, **k)
    def blob(s, r, center=(0, 0, 0), sub=2, squash=(1, 1, 1), amp=0.0, freq=1.5, rot=None, fn=None, cut=None, **k):
        """球面起手的有機塊：雜訊、壓扁、fn 雕形。cut=z 以下壓平"""
        import bmesh, bpy
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=[6, 8, 10, 14, 18][sub], v_segments=[4, 5, 7, 9, 12][sub], radius=1); bm.verts.ensure_lookup_table()
        off = Vector((s.rng.random() * 30, 0, 0)); vs = []; uv = []
        for v in bm.verts:
            n = v.co.normalized(); q = 1 + amp * noise.noise(n * freq + off); p = Vector((n.x * r * squash[0] * q, n.y * r * squash[1] * q, n.z * r * squash[2] * q))
            if fn: p = Vector(fn(p, n))
            if cut is not None and p.z < cut: p.z = cut
            if rot is not None: p = rot @ p
            vs.append(p + Vector(center)); uv.append((math.atan2(n.y, n.x) / TAU + .5, n.z * .5 + .5))
        fs = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); uvf = []
        for f in fs:
            us = [uv[i][0] for i in f]; wrap = max(us) - min(us) > 0.5; uvf.append([((uv[i][0] + 1 if wrap and uv[i][0] < .5 else uv[i][0]) * .98 + .01 if not wrap else min(1, uv[i][0] + 1 if uv[i][0] < .5 else uv[i][0]), uv[i][1]) for i in f])
        return s.add(vs, fs, uv, uvs_face=uvf, **k)
    def sheet(s, fn, nu, nv, thick=0.0, **k):
        """fn(u,v)->p 的薄片；兩面都畫，thick>0 給厚度"""
        vs = [Vector(fn(i / nu, j / nv)) for j in range(nv + 1) for i in range(nu + 1)]; uv = [(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; c = nu + 1
        fs = [(j * c + i, j * c + i + 1, (j + 1) * c + i + 1, (j + 1) * c + i) for j in range(nv) for i in range(nu)]
        if thick <= 0: return s.add(vs, fs, uv, **k)  # 單位 shader 是雙面的，薄片不必做背面
        nrm = [Vector((0, 0, 0)) for _ in vs]
        for f in fs:
            n = (vs[f[1]] - vs[f[0]]).cross(vs[f[3]] - vs[f[0]])
            for i in f: nrm[i] += n
        m = len(vs); back = [p - (n.normalized() if n.length > 1e-9 else Vector((0, 0, 0))) * max(thick, 0.004) for p, n in zip(vs, nrm)]
        fs2 = [tuple(m + i for i in reversed(f)) for f in fs]
        return s.add(vs + back, fs + fs2, uv + uv, **k)
    def plate(s, outline, thick, xf, bevel=0.15, uvscale=None, **k):
        """平面輪廓擠出成有倒角的片（羽片、刀、瓦當、面具）。outline 為 [(x,y)]，xf(Vector)->p"""
        n = len(outline); cx = sum(p[0] for p in outline) / n; cy = sum(p[1] for p in outline) / n
        xs = [p[0] for p in outline]; ys = [p[1] for p in outline]; w = (max(xs) - min(xs)) or 1; h = (max(ys) - min(ys)) or 1
        def U(x, y): return ((x - min(xs)) / w, (y - min(ys)) / h)
        vs = []; uv = []
        for z, sc in ((thick / 2, 1 - bevel), (0, 1), (-thick / 2, 1 - bevel)):
            for x, y in outline: a, b = cx + (x - cx) * sc, cy + (y - cy) * sc; vs.append(xf(Vector((a, b, z)))); uv.append(U(a, b))
        vs += [xf(Vector((cx, cy, thick * .62))), xf(Vector((cx, cy, -thick * .62)))]; uv += [U(cx, cy)] * 2
        ccw = sum(outline[i][0] * outline[(i + 1) % n][1] - outline[(i + 1) % n][0] * outline[i][1] for i in range(n)) > 0
        fs = []
        for i in range(n):
            j = (i + 1) % n; q = [(3 * n, i, j), (i, n + i, n + j, j), (n + i, 2 * n + i, 2 * n + j, n + j), (3 * n + 1, 2 * n + j, 2 * n + i)]
            fs += q if ccw else [tuple(reversed(f)) for f in q]
        return s.add(vs, fs, uv, **k)
    def cloud(s, center, r, turns, w, xf, seg=14, sides=3, **k):
        """捲雲紋：螺旋扁條（獅鬃、雲、火）"""
        pts = []
        for j in range(seg + 1):
            t = j / seg; a = t * turns * TAU; q = r * (1 - t * 0.82); pts.append(xf(Vector((math.cos(a) * q, math.sin(a) * q, 0.12 * r * math.sin(t * math.pi)))) + Vector(center))
        return s.tube(pts, lambda t: w * (0.55 + 0.6 * math.sin(math.pi * min(1, t * 1.15 + .12))), sides, **k)

def leaf(m, base, d, up, L, w, bone, col, glow, region='feather', flut=.3, curve=0.0, ridge=.10, back=.0):
    """一片羽／葉／火舌：中脊隆起、左右不等寬，8 個三角形"""
    d = Vector(d).normalized(); up = Vector(up).normalized(); sd = d.cross(up).normalized(); up = sd.cross(d); b = Vector(base)
    q = lambda x, y, z: b + sd * x * w + d * y * L + up * (z * w + curve * y * y * L)
    vs = [q(-.14, 0, 0), q(.14, 0, 0), q(-.5, .42, -ridge), q(0, .40, ridge * 1.6), q(.42, .48, -ridge), q(-.36, .80, -ridge * .6), q(.02, .78, ridge), q(.27, .74, -ridge * .6), q(-.06 + back, 1, 0)]
    uv = [(.36, 0), (.64, 0), (0, .42), (.5, .4), (1, .48), (.12, .8), (.5, .78), (.86, .74), (.42, 1)]
    m.add(vs, [(0, 1, 3), (0, 3, 2), (1, 4, 3), (2, 3, 6, 5), (3, 4, 7, 6), (5, 6, 8), (6, 7, 8)], uv, col=col, glow=glow, flut=(lambda p, u: u[1] * flut), bone=bone, region=region, sharp=30)
def lerp(a, b, t): return a + (b - a) * t
def smooth(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def flame_prof(r, h, n=7, lean=0.0):
    return [(r * (math.sin(math.pi * min(1, (j / n) * .86 + .14)) ** 0.8) * (1 - (j / n) ** 2.2 * .92) if j < n else 0.001, h * j / n) for j in range(n + 1)]
