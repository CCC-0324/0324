# 把 Mesh + 骨架 + 動作輸出成自訂二進位。模型與動作貼圖同一支腳本、同一個頂點順序。
import math, json, struct, zlib
import numpy as np
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
CLIPS = ['idle', 'walk', 'atk', 'hit', 'die', 'rise']

class Rig:
    """bones: {name:(head, parent)}；姿勢以靜止時的世界軸表示，簡單又好寫"""
    def __init__(s, bones): s.names = list(bones); s.head = {k: Vector(v[0]) for k, v in bones.items()}; s.par = {k: v[1] for k, v in bones.items()}
    def pose(s, p):
        M = {}
        for n in s.names:
            r = p.get(n, {}); h = s.head[n]
            m = Matrix.Translation(Vector(r.get('t', (0, 0, 0)))) @ Matrix.Translation(h) @ Euler([math.radians(a) for a in r.get('r', (0, 0, 0))], 'XYZ').to_matrix().to_4x4()
            sc = r.get('s', 1); sc = (sc, sc, sc) if np.isscalar(sc) else sc; m = m @ Matrix.Diagonal((*sc, 1)) @ Matrix.Translation(-h)
            M[n] = (M[s.par[n]] @ m) if s.par[n] else m
        return np.array([np.array(M[n]) for n in s.names])

def finalize(mesh, ao_dist=0.55, ao_rays=28, ground=True):
    """依夾角拆法線，輸出算圖用頂點；回傳靜態資料"""
    V = [Vector(v) for v in mesh.v]; F = mesh.f; fn = []
    for f in F:
        n = Vector((0, 0, 0))
        for i in range(len(f)): a, b = V[f[i]], V[f[(i + 1) % len(f)]]; n += Vector(((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)))
        fn.append(n)
    # 位置相同的頂點共享平滑群組（縫線處法線才連續）
    key = {}; vid = [key.setdefault((round(v.x, 4), round(v.y, 4), round(v.z, 4)), len(key)) for v in V]; inc = {}
    for k, f in enumerate(F):
        for i in f: inc.setdefault(vid[i], []).append(k)
    out = {}; pos = []; nor = []; uv = []; src = []; idx = []; unit = [n.normalized() if n.length > 1e-12 else Vector((0, 0, 1)) for n in fn]
    for k, f in enumerate(F):
        if fn[k].length < 1e-10: continue
        c = math.cos(math.radians(mesh.sharp[k])); ids = []
        for j, i in enumerate(f):
            n = Vector((0, 0, 0))
            for q in set(inc[vid[i]]):
                if unit[q].dot(unit[k]) > c: n += fn[q]
            n = n.normalized() if n.length > 1e-12 else unit[k]; u = mesh.uv[k][j]; kk = (i, round(n.x, 1), round(n.y, 1), round(n.z, 1), round(u[0], 3), round(u[1], 3))
            if kk not in out: out[kk] = len(pos); pos.append(V[i]); nor.append(n); uv.append((u[0], u[1], mesh.mat[i])); src.append(i)
            ids.append(out[kk])
        for j in range(1, len(ids) - 1):
            t = (ids[0], ids[j], ids[j + 1])
            if len(set(t)) == 3: idx.extend(t)
    bvh = BVHTree.FromPolygons(V, F); ao = []; ga = (3 - 5 ** .5) * math.pi
    for p, n in zip(pos, nor):
        t = n.orthogonal().normalized(); b = n.cross(t); hit = 0
        for r in range(ao_rays):
            z = 1 - (r + .5) / ao_rays; q = math.sqrt(1 - z * z); a = r * ga; d = (t * math.cos(a) * q + b * math.sin(a) * q + n * z); h = bvh.ray_cast(p + n * .012 + d * .004, d, ao_dist)
            if h[0] is not None: hit += 1 - h[3] / ao_dist * .6
            elif ground and d.z < -.1 and p.z / -d.z < ao_dist: hit += .55
        ao.append(max(0, 1 - hit / ao_rays * 1.15))
    return dict(pos=pos, nor=nor, uv=uv, src=src, idx=idx, ao=ao)

def skin_arrays(mesh, rig, src):
    W = np.zeros((len(src), 4)); J = np.zeros((len(src), 4), int); nm = {n: i for i, n in enumerate(rig.names)}
    for a, i in enumerate(src):
        w = sorted(mesh.bw[i].items(), key=lambda t: -t[1])[:4]; t = sum(x for _, x in w)
        for b, (k, x) in enumerate(w): J[a, b] = nm[k]; W[a, b] = x / t
    return J, W

def static_block(mesh, d):
    n = len(d['pos']); uv = np.zeros((n, 2), np.uint16); col = np.zeros((n, 4), np.uint8); misc = np.zeros((n, 4), np.uint8)
    zs = [p.z for p in d['pos']]; z0, z1 = min(zs), max(zs)
    for a, i in enumerate(d['src']):
        u, v, r = d['uv'][a]; u = min(max(u, 0), 1) * .95 + .025; v = 1 - (min(max(v, 0), 1) * .95 + .025)
        uv[a] = (int(((r % 4) + u) / 4 * 65535), int(((r // 4) + v) / 4 * 65535)); c = np.clip(mesh.col[i], 0, 1); c = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
        col[a] = (*(c * 255).astype(int), int(mesh.glow[i] * 255)); misc[a] = (int(d['ao'][a] * 255), int(mesh.flut[i] * 255), r * 16, int((d['pos'][a].z - z0) / (z1 - z0 + 1e-6) * 255))
    return uv.tobytes() + col.tobytes() + misc.tobytes()

from pack import Pack

def vat(pack, name, mesh, rig, clips, scale=1.0, **kw):
    """逐格取樣成頂點貼圖：位置 half float（每格一列）、法線 rgb8"""
    d = finalize(mesh, **kw); J, W = skin_arrays(mesh, rig, d['src']); P = np.array([[*p, 1] for p in d['pos']]); Nn = np.array([list(n) for n in d['nor']]); n = len(P); frames = []; norms = []; meta = []; row = 0
    for cn in CLIPS:
        cnt, dur, loop, fn = clips[cn]
        for k in range(cnt):
            t = k / cnt if loop else k / (cnt - 1); M = rig.pose(fn(t)); MM = (M[J] * W[..., None, None]).sum(1); q = np.einsum('nij,nj->ni', MM, P)[:, :3] * scale; nn = np.einsum('nij,nj->ni', MM[:, :3, :3], Nn); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
            frames.append(np.stack([q[:, 0], q[:, 2], -q[:, 1], np.zeros(n)], 1)); norms.append(np.stack([nn[:, 0], nn[:, 2], -nn[:, 1], np.zeros(n)], 1))
        meta.append([row, cnt, dur, int(loop)]); row += cnt
    pos = np.array(frames, dtype=np.float16); nor = np.round(np.array(norms) * 127 + 128).clip(0, 255).astype(np.uint8)
    # 逐列差分，壓縮率好很多
    pu = pos.view(np.uint16)[..., :3].transpose(2, 0, 1).copy(); pd = pu.copy(); pd[:, 1:] = pu[:, 1:] - pu[:, :-1]; nu = nor[..., :3].transpose(2, 0, 1); nd = nu.copy(); nd[:, 1:] = nu[:, 1:] - nu[:, :-1]
    pb = pd.tobytes(); pb = np.frombuffer(pb, np.uint8).reshape(-1, 2).T.tobytes(); idx = np.array(d['idx'], np.uint16)
    pack.h[name] = dict(k='vat', nv=n, ni=len(idx), rows=row, clips=meta, st=pack.put(static_block(mesh, d)), ix=pack.put(idx.tobytes()), vp=pack.put(pb), vn=pack.put(nd.tobytes()), h=float(pos[..., 1].max()))
    print(f'{name:12s} 面 {len(idx)//3:5d} 頂點 {n:5d} 格 {row}')

def skinned(pack, name, mesh, rig, clips, fps=20, **kw):
    d = finalize(mesh, **kw); J, W = skin_arrays(mesh, rig, d['src']); n = len(d['pos']); pos = np.array([[p.x, p.z, -p.y] for p in d['pos']], np.float32); nor = np.array([[q.x, q.z, -q.y] for q in d['nor']]); nb = np.zeros((n, 4), np.int8); nb[:, :3] = np.round(nor * 127); idx = np.array(d['idx'], np.uint16); anim = {}
    def q3(e): r = Euler([math.radians(a) for a in e], 'XYZ').to_quaternion(); return (r.x, r.z, -r.y, r.w)
    for cn, (cnt, dur, loop, fn) in clips.items():
        A = np.zeros((cnt, len(rig.names), 8), np.float32)
        for k in range(cnt):
            p = fn(k / cnt if loop else k / (cnt - 1))
            for b, bn in enumerate(rig.names): r = p.get(bn, {}); t = r.get('t', (0, 0, 0)); sc = r.get('s', 1); sc = sc if np.isscalar(sc) else sum(sc) / 3; A[k, b] = (*q3(r.get('r', (0, 0, 0))), t[0], t[2], -t[1], sc)
        anim[cn] = [cnt, dur, int(loop), pack.put(A.tobytes())]
    pack.h[name] = dict(k='skin', nv=n, ni=len(idx), bones=[[bn, [rig.head[bn].x, rig.head[bn].z, -rig.head[bn].y], rig.names.index(rig.par[bn]) if rig.par[bn] else -1] for bn in rig.names], clips=anim, pos=pack.put(pos.tobytes()), nor=pack.put(nb.tobytes()), st=pack.put(static_block(mesh, d)), ix=pack.put(idx.tobytes()), ji=pack.put(J.astype(np.uint8).tobytes()), jw=pack.put(np.round(W * 255).astype(np.uint8).tobytes()))
    print(f'{name:12s} 面 {len(idx)//3:5d} 頂點 {n:5d} 骨 {len(rig.names)}')

def static(pack, name, mesh, **kw):
    d = finalize(mesh, **kw); n = len(d['pos']); pos = np.array([[p.x, p.z, -p.y] for p in d['pos']], np.float32); nb = np.zeros((n, 4), np.int8); nb[:, :3] = np.round(np.array([[q.x, q.z, -q.y] for q in d['nor']]) * 127); idx = np.array(d['idx'], np.uint32 if n > 65535 else np.uint16)
    pack.h[name] = dict(k='static', nv=n, ni=len(idx), i32=int(n > 65535), pos=pack.put(pos.tobytes()), nor=pack.put(nb.tobytes()), st=pack.put(static_block(mesh, d)), ix=pack.put(idx.tobytes())); print(f'{name:12s} 面 {len(idx)//3:5d} 頂點 {n:5d}')
