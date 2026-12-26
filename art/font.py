# 字型：只留用到的字，合併成一個檔。標題＝思源宋體 900，內文＝霞鶩文楷 700（都是 OFL）
import re, glob, os, sys, io
from fontTools.ttLib import TTFont
from fontTools import subset, merge
src = ''.join(open(f, encoding='utf8').read() for f in glob.glob('src/ui/*.js') + glob.glob('src/core/*.js') + glob.glob('data/*.json'))
src = re.sub(r'(?m)^\s*//.*$', '', src); src = re.sub(r'/\*.*?\*/', '', src, flags=re.S)
chars = {c for c in src if ord(c) > 0x2e7f or c in '·…—×％'} | set(map(chr, range(0x20, 0x7f)))
def build(pat, out, need):
    parts = []; left = set(need)
    for f in sorted(glob.glob(pat)):
        t = TTFont(f); cm = set(map(chr, t.getBestCmap())) & left
        if not cm: continue
        o = subset.Options(); o.layout_features = ['kern', 'vert', 'vrt2']; o.hinting = False; o.notdef_outline = True; o.name_IDs = [1, 2]; s = subset.Subsetter(o); s.populate(text=''.join(cm)); s.subset(t); t.flavor = None
        for tb in ('GSUB', 'GPOS', 'GDEF', 'VORG', 'BASE', 'STAT', 'vhea', 'vmtx'):
            if tb in t: del t[tb]
        p = f'.tmp/f{len(parts)}.ttf'; t.save(p); parts.append(p); left -= cm
    m = merge.Merger().merge(parts); m.flavor = 'woff2'; m.save(out); print(out, len(need) - len(left), '字', os.path.getsize(out), '缺', ''.join(sorted(left))[:40])
build('node_modules/@fontsource/noto-serif-tc/files/*-900-normal*.woff2', 'assets/font-title.woff2', chars)
build('node_modules/@fontsource/lxgw-wenkai-tc/files/*-700-normal*.woff2', 'assets/font-body.woff2', chars)
