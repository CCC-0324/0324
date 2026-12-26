"""各輪對照圖：把 .tmp/shots/h輪次/{S03,S07,S10}_pad.png 拼成 docs/shots/rounds/鏡頭.jpg（長邊 1600 內）"""
import glob, os
from PIL import Image, ImageDraw
os.makedirs('docs/shots/rounds', exist_ok=True); R = sorted(os.path.basename(p)[1:] for p in glob.glob('.tmp/shots/h[0-9][0-9]'))
for s in ('S03', 'S07', 'S10'):
    im = [(r, Image.open(f'.tmp/shots/h{r}/{s}_pad.png').convert('RGB')) for r in R if os.path.exists(f'.tmp/shots/h{r}/{s}_pad.png')]; W = 396; H = round(im[0][1].height * W / im[0][1].width); n = 4
    o = Image.new('RGB', (n * W + (n - 1) * 5, -(-len(im) // n) * (H + 21)), (16, 16, 18)); d = ImageDraw.Draw(o)
    for k, (r, i) in enumerate(im): x, y = k % n * (W + 5), k // n * (H + 21); o.paste(i.resize((W, H), Image.LANCZOS), (x, y + 18)); d.text((x + 4, y + 3), 'before round 1' if r == '00' else f'after round {int(r)}', fill=(230, 225, 210))
    o.save(f'docs/shots/rounds/{s}.jpg', quality=86); print(s, len(im), o.size)
