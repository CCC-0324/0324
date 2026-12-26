"""把多格鏡頭拼成一張：tools/seqsheet.py 標籤 S04 pad 欄數 裁切左 上 右 下(百分比) → .tmp/shots/標籤/S04_pad_seq.png"""
import sys, glob; from PIL import Image
tag, n, sz, col = sys.argv[1:5]; col = int(col); l, t, r, b = (int(x) / 100 for x in (sys.argv[5:9] or (0, 0, 100, 100)))
o = [Image.open(p).convert('RGB') for p in sorted(glob.glob(f'.tmp/shots/{tag}/{n}_{sz}_[0-9].png'))]; w, h = o[0].size; c = [i.crop((int(w * l), int(h * t), int(w * r), int(h * b))) for i in o]
W, H = c[0].size; s = Image.new('RGB', (W * col, H * ((len(c) + col - 1) // col))); [s.paste(i, (k % col * W, k // col * H)) for k, i in enumerate(c)]; s.thumbnail((1500, 1500)); s.save(f'.tmp/shots/{tag}/{n}_{sz}_seq.png'); print(s.size)
