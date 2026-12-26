# 盲比圖：ab.py 輸出資料夾 舊標籤 新標籤 圖名,圖名…（如 S03_phone,S10_pad） → 每組一張「甲｜乙」，答案寫在 .tmp/ab_key.json（不要給評審看）
import sys, os, json, random
from PIL import Image, ImageDraw, ImageFont
out, old, new, names = sys.argv[1:5]; os.makedirs(out, exist_ok=True); key = {}; rnd = random.SystemRandom()
for f in os.listdir(out): os.remove(f'{out}/{f}')
for k, n in enumerate(names.split(',')):
    a, b = (Image.open(f'.tmp/shots/{t}/{n}.png').convert('RGB') for t in (old, new)); H = 1040 if a.height > a.width else 556
    if n.endswith('_seq') and a.width > a.height:  # 連續格上下疊：上＝甲、下＝乙
        flip = rnd.random() < .5; key[f'{k + 1}'] = {'圖': n, '新': '甲' if flip else '乙'}; a, b = (b, a) if flip else (a, b); o = Image.new('RGB', (a.width, a.height + b.height + 52), (20, 20, 20)); o.paste(a, (0, 26)); o.paste(b, (0, a.height + 52)); d = ImageDraw.Draw(o); d.text((6, 6), 'TOP = A', fill=(255, 255, 255)); d.text((6, a.height + 32), 'BOTTOM = B', fill=(255, 255, 255)); o.save(f'{out}/{k + 1}.jpg', quality=90); continue
    a, b = (i.resize((round(i.width * H / i.height), H), Image.LANCZOS) for i in (a, b)); flip = rnd.random() < .5; key[f'{k + 1}'] = {'圖': n, '新': '甲' if flip else '乙'}
    if flip: a, b = b, a
    o = Image.new('RGB', (a.width + b.width + 12, H + 26), (20, 20, 20)); o.paste(a, (0, 26)); o.paste(b, (a.width + 12, 26)); d = ImageDraw.Draw(o); ft = next((ImageFont.truetype(p, 18) for p in ('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',) if os.path.exists(p)), None)
    for x, t in ((6, 'LEFT = A (甲)' if ft else 'LEFT = A'), (a.width + 18, 'RIGHT = B (乙)' if ft else 'RIGHT = B')): d.text((x, 3), t, fill=(255, 255, 255), font=ft)
    if o.width > 1600: o = o.resize((1600, round(o.height * 1600 / o.width)), Image.LANCZOS)
    o.save(f'{out}/{k + 1}.jpg', quality=90)
json.dump(key, open('.tmp/ab_key.json', 'w'), ensure_ascii=False); print(len(key), '組')
