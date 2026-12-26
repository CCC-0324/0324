# 縮圖總覽：grid.py 輸出 每列張數 圖…（長邊壓在 1600 以內，左上角標檔名）
import sys, os
from PIL import Image, ImageDraw
out, n = sys.argv[1], int(sys.argv[2]); fs = sys.argv[3:]; ims = [Image.open(f).convert('RGB') for f in fs]; n = min(n, len(ims)); rows = (len(ims) + n - 1) // n; ar = ims[0].height / ims[0].width; w = min(1600 / n, 1600 / rows / ar); h = w * ar; W, H = int(w), int(h)
o = Image.new('RGB', (W * n, H * rows), (24, 24, 24)); d = ImageDraw.Draw(o)
for i, im in enumerate(ims): x, y = i % n * W, i // n * H; o.paste(im.resize((W - 3, H - 3), Image.LANCZOS), (x, y)); d.rectangle((x, y + H - 15, x + 62, y + H - 4), fill=(0, 0, 0)); d.text((x + 3, y + H - 15), os.path.basename(fs[i]).replace('_phone', '').replace('_pad', '')[:-4], fill=(255, 255, 255))
o.save(out, quality=88); print(out, o.size)
