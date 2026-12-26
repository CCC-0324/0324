// 三選一卡片的肖像：在遊戲裡拍各族小型與大型 → assets/p{族}{0|1}.webp
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { ARGS } from './shot1.mjs'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ARGS }), p = await b.newPage({ viewport: { width: 360, height: 440 }, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log(String(e.stack).slice(0, 300)));
await p.goto(`file://${path.resolve(process.env.HTML || 'dist/index.html')}?shot=S10&q=2&debug=1`); await p.waitForFunction('window.__ready', null, { timeout: 60000 }); fs.mkdirSync('.tmp/port', { recursive: true }); await p.evaluate(() => { document.getElementById('ui').style.display = 'none'; });
const O = { 0: [{ yaw: .4, h: 1.25, d: 7.6 }, { yaw: .35, h: 1.55, d: 9.0, c: 2, t: .30 }], 1: [{ yaw: .5, h: 1.15, d: 7.2 }, { yaw: .55, h: 1.75, d: 9.6, c: 2, t: .34 }], 2: [{ yaw: .45, h: .85, d: 6.0 }, { yaw: .35, h: 1.22, d: 7.4, y: 1.5, my: 0, c: 2, t: .5 }], 3: [{ yaw: .55, h: 1.75, d: 7.8 }, { yaw: .45, h: 1.75, d: 7.2, up: 1.6, c: 1, t: .15 }], 4: [{ yaw: .35, h: 1.2, d: 6.4 }, { yaw: .3, h: 1.75, d: 9.0, c: 2, t: .15 }] };
for (let f = 0; f < 5; f++) for (let k = 0; k < 2; k++) { await p.evaluate(([f, k, o]) => window.__X.portrait(f, k, o), [f, k, O[f][k]]); await p.screenshot({ path: `.tmp/port/p${f}${k}.png` }); } await b.close();
execFileSync('.venv/bin/python', ['-c', `
from PIL import Image
o=Image.new('RGB',(1330,650))
for f in range(5):
  for k in range(2):
    im=Image.open(f'.tmp/port/p{f}{k}.png').convert('RGB').resize((300,367),Image.LANCZOS); im.save(f'assets/p{f}{k}.webp',quality=80,method=6); o.paste(im.resize((262,320)),(f*266,k*325))
o.save('.tmp/port/all.png')`]);
