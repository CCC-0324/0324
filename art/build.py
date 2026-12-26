# 重建模型：.venv/bin/python art/build.py [名稱篩選]。各模型用多行程平行輸出，結果固定。
import sys, os, json, struct, zlib, time, pickle
sys.path.insert(0, os.path.dirname(__file__)); sys.dont_write_bytecode = True
import multiprocessing as mp
def one(a):
    try: return build(a)
    except Exception: import traceback; print('失敗', a, traceback.format_exc()[-900:]); return a[1], None, None
def build(a):
    import bpy  # noqa: F401  提供 mathutils / bmesh
    kind, name = a; import export as X, lib, importlib
    mod = importlib.import_module(kind); pk = X.Pack(); r = mod.ALL[name]()
    if kind in ('allies', 'enemies'): X.vat(pk, name, r[0], r[1], r[2], **(r[3] if len(r) > 3 else {}))
    elif kind in ('heroes',): X.skinned(pk, name, r[0], r[1], r[2], ao_dist=.40, **(r[3] if len(r) > 3 else {}))
    else: X.static(pk, name, r, ao_dist=getattr(r, 'ao_dist', .9))
    return name, pk.h, bytes(pk.b)
if __name__ == '__main__':
    import re; t = time.time(); jobs = []; pat = sys.argv[1] if len(sys.argv) > 1 else ''
    here = os.path.dirname(os.path.abspath(__file__))
    for kind in ('allies', 'enemies', 'heroes', 'props'):
        f = os.path.join(here, kind + '.py')   # 主行程不載 bpy（會弄亂子行程的 sys.path），名單直接從原始碼讀
        if os.path.exists(f): jobs += [(kind, n) for n in re.findall(r'(\w+)=', re.search(r'^ALL = dict\((.*?)\)$', open(f, encoding='utf8').read(), re.S | re.M).group(1))]
    os.makedirs('.tmp/parts', exist_ok=True)
    todo = [j for j in jobs if any(q in j[1] for q in pat.split(',')) or not os.path.exists(f'.tmp/parts/{j[1]}.pkl')]
    bad = []
    with mp.get_context('spawn').Pool(4) as p:
        for name, h, b in p.imap_unordered(one, todo, 1):
            if h: pickle.dump((h, b), open(f'.tmp/parts/{name}.pkl', 'wb'))
            else: bad.append(name)
    if bad: sys.exit('建模失敗，models.bin 沒有更新：' + '、'.join(bad))
    from pack import Pack; pk = Pack()
    for kind, n in jobs:   # 固定順序合併
        h, b = pickle.load(open(f'.tmp/parts/{n}.pkl', 'rb')); base = pk.put(b)[0]
        def fix(o): return [o[0] + base, o[1]]
        m = h[n]
        for k in ('st', 'ix', 'pos', 'nor', 'ji', 'jw', 'bm'):
            if k in m: m[k] = fix(m[k])
        if m['k'] == 'skin':
            for c in m['clips'].values(): c[3] = fix(c[3])
        pk.h[n] = m
    import shutil, glob
    for _, n in jobs:   # 有烘焙貼圖的模型
        f, g = f'.tmp/parts/{n}.webp', f'assets/t_{n}.webp'
        if pk.h[n].get('tx'): shutil.copy(f, g)
        elif os.path.exists(g): os.remove(g)
    print('raw %d → %d bytes' % pk.save('assets/models.bin'), f'{time.time() - t:.1f}s')
    import subprocess; subprocess.run(['node', os.path.join(here, 'lod.mjs')], check=True)
