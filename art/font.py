# 字型：只留用到的字，合併成一個檔。標題＝毛筆體 Yuji Boku（缺字用思源宋體 900 補），內文＝霞鶩文楷 700（都是 OFL）
import re, glob, os, sys, io
from fontTools.ttLib import TTFont
from fontTools import subset, merge
src = ''.join(open(f, encoding='utf8').read() for f in glob.glob('src/ui/*.js') + glob.glob('src/core/*.js') + glob.glob('data/*.json'))
src = re.sub(r'(?m)^\s*//.*$', '', src); src = re.sub(r'/\*.*?\*/', '', src, flags=re.S)
chars = {c for c in src if ord(c) > 0x2e7f or c in '·…—×％'} | set(map(chr, range(0x20, 0x7f)))
desc = ''.join(re.findall(r'"desc": "([^"]*)"', open('data/upgrades.json', encoding='utf8').read())); rest = re.sub(r'"desc": "[^"]*"', '', src); titles = {c for c in chars if ord(c) < 0x2e7f or c in rest}   # 說明文字不用毛筆字，不必打包兩份
def vertical(t):  # 補上直排度量：每個字佔一個全形，直排才不會撐開
    from fontTools.ttLib import newTable
    g = t['glyf']; up = t['head'].unitsPerEm; h = newTable('vhea'); h.tableVersion = 0x00011000; h.ascent = up // 2; h.descent = -(up // 2); h.lineGap = 0; h.advanceHeightMax = up; h.caretSlopeRise = 0; h.caretSlopeRun = 1; h.caretOffset = 0; h.reserved1 = h.reserved2 = h.reserved3 = h.reserved4 = 0; h.metricDataFormat = 0
    v = newTable('vmtx'); v.metrics = {}
    for n in t.getGlyphOrder():
        q = g[n]; ymax = getattr(q, 'yMax', int(up * .88)) if q.numberOfContours else int(up * .88); v.metrics[n] = (up, int(up * .88) - ymax)
    ts = [m[1] for m in v.metrics.values()]; h.minTopSideBearing = min(ts); h.minBottomSideBearing = 0; h.yMaxExtent = up; h.numberOfVMetrics = len(v.metrics); t['vmtx'] = v; t['vhea'] = h
ALT = {'吞': '呑', '鄉': '郷'}   # 毛筆字型沒有的字，用異體字的字形補
def build(pat, out, need):
    parts = []; left = set(need); fs = [f for p in ([pat] if isinstance(pat, str) else pat) for f in sorted(glob.glob(p))]
    for f in fs:
        t = TTFont(f)
        if 'yuji' in f:
            for tb in t['cmap'].tables:
                for c, v in ALT.items():
                    if tb.isUnicode() and ord(v) in tb.cmap and ord(c) not in tb.cmap: tb.cmap[ord(c)] = tb.cmap[ord(v)]
        cm = set(map(chr, t.getBestCmap())) & left
        if 'yuji' in f: cm = {c for c in cm if ord(c) > 0x2e7f}   # 毛筆的 1 像 7，數字與英文留給宋體
        if not cm: continue
        o = subset.Options(); o.layout_features = ['kern', 'vert', 'vrt2']; o.hinting = False; o.notdef_outline = True; o.name_IDs = [1, 2]; s = subset.Subsetter(o); s.populate(text=''.join(cm)); s.subset(t); t.flavor = None
        for tb in ('GSUB', 'GPOS', 'GDEF', 'VORG', 'BASE', 'STAT', 'vhea', 'vmtx'):
            if tb in t: del t[tb]
        p = f'.tmp/f{len(parts)}.ttf'; t.save(p); parts.append(p); left -= cm
    m = merge.Merger().merge(parts); vertical(m); m.flavor = 'woff2'; m.save(out); print(out, len(need) - len(left), '字', os.path.getsize(out), '缺', ''.join(sorted(left))[:40])
build(['node_modules/@fontsource/yuji-boku/files/*-400-normal*.woff2', 'node_modules/@fontsource/noto-serif-tc/files/*-900-normal*.woff2'], 'assets/font-title.woff2', titles)
build('node_modules/@fontsource/lxgw-wenkai-tc/files/*-700-normal*.woff2', 'assets/font-body.woff2', chars)
