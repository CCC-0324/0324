# 拼圖：python tools/pair.py 輸出.jpg 圖1 圖2 …（等高橫排，最長邊 1600）
import sys
from PIL import Image
o, fs = sys.argv[1], sys.argv[2:]; ims = [Image.open(f).convert('RGB') for f in fs]; h = 1000; ims = [i.resize((i.width * h // i.height, h)) for i in ims]; w = sum(i.width for i in ims); im = Image.new('RGB', (w, h)); x = 0
for i in ims: im.paste(i, (x, 0)); x += i.width
if w > 1600: im = im.resize((1600, h * 1600 // w))
im.save(o, quality=88)
