# 縮圖總覽：sheet.py out.png 列高 圖...（長邊限制 1600）
import sys; from PIL import Image
out, h = sys.argv[1], int(sys.argv[2]); ims = [Image.open(f).convert('RGB') for f in sys.argv[3:]]; ims = [i.resize((max(1, round(i.width * h / i.height)), h), Image.LANCZOS) for i in ims]
rows = [[]]; x = 0
for i in ims:
    if x + i.width > 1600 and rows[-1]: rows.append([]); x = 0
    rows[-1].append(i); x += i.width + 6
W = max(sum(i.width + 6 for i in r) for r in rows); S = Image.new('RGB', (W, len(rows) * (h + 6)), (40, 40, 40)); y = 0
for r in rows:
    x = 0
    for i in r: S.paste(i, (x, y)); x += i.width + 6
    y += h + 6
S.save(out); print(out, S.size)
